import type {
  DealCard,
  FlightSearchQuery,
  FlightSearchResponse,
  LocationOption,
  PriceAlert,
  TrendingDealsResponse,
  TripScope,
} from '../../shared/types.js';
import { buildAirlineBookingUrl, getAirlineSite } from '../../shared/airlines.js';
import { buildFallbackTrendingResponse, defaultLocations, fallbackDeals } from '../../shared/mock-data.js';
import { getRouteCache, listSnapshots, recordSnapshot, setRouteCache } from './data-store.js';

const AMADEUS_BASE_URL = process.env.AMADEUS_BASE_URL ?? 'https://test.api.amadeus.com';
const WORLD_AIRPORTS_DATASET_URL =
  'https://raw.githubusercontent.com/mwgg/Airports/master/airports.json';

let tokenCache: { token: string; expiresAt: number } | null = null;
let worldAirportsCache: LocationOption[] | null = null;
let worldAirportsCachePromise: Promise<LocationOption[]> | null = null;

function hasAmadeusCredentials() {
  return Boolean(process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET);
}

function addDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function parseDurationToMinutes(duration: string) {
  const hoursMatch = duration.match(/(\d+)H/);
  const minutesMatch = duration.match(/(\d+)M/);
  const hours = hoursMatch ? Number(hoursMatch[1]) : 0;
  const minutes = minutesMatch ? Number(minutesMatch[1]) : 0;
  return hours * 60 + minutes;
}

function buildBaseline(priceTotal: number, savingsPercent: number) {
  return Number((priceTotal / (1 - savingsPercent / 100)).toFixed(2));
}

async function getAccessToken() {
  if (tokenCache && tokenCache.expiresAt > Date.now()) {
    return tokenCache.token;
  }

  const payload = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: process.env.AMADEUS_CLIENT_ID ?? '',
    client_secret: process.env.AMADEUS_CLIENT_SECRET ?? '',
  });

  const response = await fetch(`${AMADEUS_BASE_URL}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: payload.toString(),
  });

  if (!response.ok) {
    throw new Error('Nao foi possivel autenticar na API da Amadeus.');
  }

  const data = (await response.json()) as { access_token: string; expires_in: number };
  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  };

  return tokenCache.token;
}

async function fetchAmadeusJson<TPayload>(endpoint: string, params: Record<string, string | number | boolean | undefined>) {
  const token = await getAccessToken();
  const url = new URL(`${AMADEUS_BASE_URL}${endpoint}`);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      url.searchParams.set(key, String(value));
    }
  });

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Falha ao consultar API externa: ${response.status}`);
  }

  return (await response.json()) as TPayload;
}

function lookupLocation(code: string) {
  return defaultLocations.find((location) => location.code === code);
}

function normalizeSearchTerm(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function getSearchTokens(value: string) {
  return normalizeSearchTerm(value)
    .split(/[\s,/()-]+/)
    .filter(Boolean);
}

function locationMatchesQuery(location: LocationOption, query: string) {
  const normalizedQuery = normalizeSearchTerm(query);

  if (!normalizedQuery) {
    return true;
  }

  const haystacks = [
    normalizeSearchTerm(location.code),
    normalizeSearchTerm(location.city),
    normalizeSearchTerm(location.country),
    normalizeSearchTerm(location.label),
  ];

  return haystacks.some((value) => value.includes(normalizedQuery));
}

function getLocationSearchScore(location: LocationOption, query: string) {
  const normalizedQuery = normalizeSearchTerm(query);
  const tokens = getSearchTokens(query);

  if (!normalizedQuery) {
    return 0;
  }

  const code = normalizeSearchTerm(location.code);
  const city = normalizeSearchTerm(location.city);
  const country = normalizeSearchTerm(location.country);
  const label = normalizeSearchTerm(location.label);
  const cityWords = city.split(/[\s,/()-]+/).filter(Boolean);
  const labelWords = label.split(/[\s,/()-]+/).filter(Boolean);
  const countryWords = country.split(/[\s,/()-]+/).filter(Boolean);
  const tokenCoverage = tokens.reduce((total, token) => {
    if ([code, city, country, label].some((value) => value.includes(token))) {
      return total + 1;
    }

    return total;
  }, 0);
  let score = 0;

  if (code === normalizedQuery) score += 1000;
  if (city === normalizedQuery) score += 900;
  if (country === normalizedQuery) score += 720;
  if (label === normalizedQuery) score += 860;
  if (city.startsWith(normalizedQuery)) score += 520;
  if (code.startsWith(normalizedQuery)) score += 500;
  if (country.startsWith(normalizedQuery)) score += 380;
  if (cityWords.some((word) => word.startsWith(normalizedQuery))) score += 260;
  if (labelWords.some((word) => word.startsWith(normalizedQuery))) score += 180;
  if (countryWords.some((word) => word.startsWith(normalizedQuery))) score += 160;
  if (city.includes(normalizedQuery)) score += 120;
  if (country.includes(normalizedQuery)) score += 110;
  if (label.includes(normalizedQuery)) score += 90;
  if (tokens.length > 1) score += tokenCoverage * 140;
  if (tokenCoverage === tokens.length && tokens.length > 1) score += 220;

  return score;
}

function sortLocationsByQueryMatch(locations: LocationOption[], query: string) {
  return [...locations].sort((left, right) => {
    const scoreDiff = getLocationSearchScore(right, query) - getLocationSearchScore(left, query);

    if (scoreDiff !== 0) {
      return scoreDiff;
    }

    const cityLengthDiff = left.city.length - right.city.length;
    if (cityLengthDiff !== 0) {
      return cityLengthDiff;
    }

    return left.label.localeCompare(right.label, 'pt-BR');
  });
}

function normalizeLocationResult(location: any): LocationOption | null {
  const code = String(
    location.iataCode ??
      location.address?.cityCode ??
      location.address?.airportCode ??
      '',
  ).toUpperCase();

  if (!code) {
    return null;
  }

  const countryCode = String(location.address?.countryCode ?? '').toUpperCase();
  const city = String(location.address?.cityName ?? location.name ?? code);
  const country = String(location.address?.countryName ?? countryCode ?? 'Destino');

  return {
    code,
    city,
    country,
    countryCode,
    scope: countryCode === 'BR' ? 'national' : 'international',
    label: `${code} · ${city}, ${country}`,
  };
}

async function getWorldAirportsDataset() {
  if (worldAirportsCache) {
    return worldAirportsCache;
  }

  if (worldAirportsCachePromise) {
    return worldAirportsCachePromise;
  }

  worldAirportsCachePromise = fetch(WORLD_AIRPORTS_DATASET_URL)
    .then(async (response) => {
      if (!response.ok) {
        throw new Error('Falha ao baixar base mundial de aeroportos.');
      }

      const raw = (await response.json()) as Record<string, any>;
      const normalized = Object.values(raw)
        .map((entry) => {
          const code = String(entry.iata ?? '').toUpperCase();
          if (!code || code.length !== 3) {
            return null;
          }

          const countryCode = String(entry.country ?? '').toUpperCase();
          const city = String(entry.city ?? entry.name ?? code);
          const country = countryCode || 'Destino';

          const location: LocationOption = {
            code,
            city,
            country,
            countryCode,
            scope: countryCode === 'BR' ? 'national' : 'international',
            label: `${code} · ${city}, ${country}`,
          };

          return location;
        })
        .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
        .filter((location, index, all) => all.findIndex((item) => item.code === location.code) === index);

      worldAirportsCache = normalized;
      return normalized;
    })
    .finally(() => {
      worldAirportsCachePromise = null;
    });

  return worldAirportsCachePromise;
}

async function searchLocationsInWorldDataset(query: string, scope?: TripScope) {
  const dataset = await getWorldAirportsDataset();

  return sortLocationsByQueryMatch(
    dataset.filter((location) => {
      if (scope === 'national' && location.countryCode !== 'BR') {
        return false;
      }

      if (scope === 'international' && location.countryCode === 'BR') {
        return false;
      }

      return locationMatchesQuery(location, query);
    }),
    query,
  )
    .slice(0, 12);
}

function normalizeOffer(offer: any, query: FlightSearchQuery): DealCard {
  const firstItinerary = offer.itineraries?.[0];
  const lastItinerary = offer.itineraries?.[offer.itineraries.length - 1];
  const segments = offer.itineraries?.flatMap((itinerary: any) => itinerary.segments ?? []) ?? [];
  const airlineCodes = [...new Set<string>(segments.map((segment: any) => String(segment.carrierCode ?? '')).filter(Boolean))];
  const origin = lookupLocation(query.originCode);
  const destination = lookupLocation(query.destinationCode);
  const priceTotal = Number(offer.price?.grandTotal ?? offer.price?.total ?? 0);
  const savingsPercent = Math.max(10, Math.min(38, Math.round((1 - priceTotal / (priceTotal * 1.22)) * 100)));
  const primaryAirline = getAirlineSite(airlineCodes[0]);
  const bookingLink = buildAirlineBookingUrl(airlineCodes[0], {
    originCode: query.originCode,
    destinationCode: query.destinationCode,
    departureDate: firstItinerary?.segments?.[0]?.departure?.at?.slice(0, 10) ?? query.departureDate,
    returnDate: lastItinerary?.segments?.[0]?.departure?.at?.slice(0, 10) ?? query.returnDate,
    adults: query.adults,
    travelClass: query.travelClass,
  });

  return {
    id: offer.id ?? `${query.originCode}-${query.destinationCode}-${priceTotal}`,
    scope: query.scope,
    originCode: query.originCode,
    destinationCode: query.destinationCode,
    originCity: origin?.city ?? query.originCode,
    destinationCity: destination?.city ?? query.destinationCode,
    destinationCountry: destination?.country ?? 'Exterior',
    departureDate: firstItinerary?.segments?.[0]?.departure?.at?.slice(0, 10) ?? query.departureDate,
    returnDate: lastItinerary?.segments?.[0]?.departure?.at?.slice(0, 10) ?? query.returnDate,
    airlineCodes,
    primaryAirlineName: primaryAirline?.name,
    bookingUrl: bookingLink?.url,
    durationMinutes: (offer.itineraries ?? []).reduce((total: number, itinerary: any) => {
      return total + parseDurationToMinutes(itinerary.duration ?? 'PT0M');
    }, 0),
    hasStopovers: segments.length > offer.itineraries.length,
    priceTotal,
    currency: offer.price?.currency ?? 'BRL',
    savingsPercent,
    lastUpdatedAt: new Date().toISOString(),
    source: 'amadeus',
  };
}

function buildSyntheticFallbackOffer(query: FlightSearchQuery, template: DealCard): DealCard {
  const origin = lookupLocation(query.originCode);
  const destination = lookupLocation(query.destinationCode);
  const primaryAirlineCode = template.airlineCodes[0];
  const bookingLink = buildAirlineBookingUrl(primaryAirlineCode, {
    originCode: query.originCode,
    destinationCode: query.destinationCode,
    departureDate: query.departureDate,
    returnDate: query.returnDate,
    adults: query.adults,
    travelClass: query.travelClass,
  });
  const priceAdjustment = template.scope === 'international' ? 110 : 35;

  return {
    ...template,
    id: `fallback-${query.originCode}-${query.destinationCode}`,
    scope: query.scope,
    originCode: query.originCode,
    destinationCode: query.destinationCode,
    originCity: origin?.city ?? query.originCode,
    destinationCity: destination?.city ?? query.destinationCode,
    destinationCountry: destination?.country ?? (query.scope === 'national' ? 'Brasil' : 'Exterior'),
    departureDate: query.departureDate,
    returnDate: query.returnDate,
    bookingUrl: bookingLink?.url ?? template.bookingUrl,
    priceTotal: query.maxPrice ? Math.min(template.priceTotal + priceAdjustment, query.maxPrice) : template.priceTotal + priceAdjustment,
    lastUpdatedAt: new Date().toISOString(),
    source: 'fallback',
  };
}

function responseMatchesQuery(response: FlightSearchResponse, query: FlightSearchQuery) {
  if (response.offers.length === 0) {
    return true;
  }

  return response.offers.every((offer) => offer.originCode === query.originCode && offer.destinationCode === query.destinationCode);
}

function fallbackSearch(query: FlightSearchQuery): FlightSearchResponse {
  const matching = fallbackDeals.filter((deal) => {
    return (
      deal.scope === query.scope &&
      deal.originCode === query.originCode &&
      deal.destinationCode === query.destinationCode &&
      (!query.maxPrice || deal.priceTotal <= query.maxPrice) &&
      (!query.nonStop || !deal.hasStopovers)
    );
  });

  const sameRouteScope = fallbackDeals.filter((deal) => deal.scope === query.scope);
  const sameOriginTemplate =
    sameRouteScope.find((deal) => deal.originCode === query.originCode && (!query.nonStop || !deal.hasStopovers)) ??
    sameRouteScope.find((deal) => !query.nonStop || !deal.hasStopovers);

  const offers = (matching.length > 0
    ? matching
    : sameOriginTemplate
      ? [buildSyntheticFallbackOffer(query, sameOriginTemplate)]
      : sameRouteScope)
    .slice(0, 6)
    .map((deal, index) => ({
      ...deal,
      id: `${deal.id}-${index}`,
      departureDate: query.departureDate || deal.departureDate,
      returnDate: query.returnDate || deal.returnDate,
    }));

  const comparedAveragePrice =
    offers.length > 0
      ? Math.round(offers.reduce((sum, offer) => sum + buildBaseline(offer.priceTotal, offer.savingsPercent), 0) / offers.length)
      : 0;

  return {
    offers,
    comparedAveragePrice,
    source: 'fallback',
  };
}

export async function searchLocations(query = '', scope?: TripScope) {
  const normalizedQuery = normalizeSearchTerm(query);

  const fallback = sortLocationsByQueryMatch(
    defaultLocations.filter((location) => {
      const scopeMatches = !scope || location.scope === scope || location.scope === 'both';
      const queryMatches = normalizedQuery.length === 0 || locationMatchesQuery(location, query);

      return scopeMatches && queryMatches;
    }),
    query,
  );

  if (normalizedQuery.length < 2 || !hasAmadeusCredentials()) {
    if (normalizedQuery.length >= 2) {
      try {
        const worldResults = await searchLocationsInWorldDataset(query, scope);
        return worldResults.length > 0 ? worldResults : fallback.slice(0, 12);
      } catch {
        return fallback.slice(0, 12);
      }
    }

    return fallback;
  }

  try {
    const response = await fetchAmadeusJson<{ data: any[] }>('/v1/reference-data/locations', {
      keyword: query.trim(),
      subType: 'AIRPORT,CITY',
      'page[limit]': 12,
      view: 'LIGHT',
    });

    const normalized = sortLocationsByQueryMatch(
      response.data
      .map((item) => normalizeLocationResult(item))
      .filter((item): item is LocationOption => Boolean(item))
      .filter((location) => {
        if (!scope) {
          return true;
        }

        return scope === 'national' ? location.countryCode === 'BR' : location.countryCode !== 'BR';
      })
      .filter((location, index, all) => all.findIndex((entry) => entry.code === location.code) === index),
      query,
    );

    if (normalized.length > 0) {
      return normalized;
    }

    const worldResults = await searchLocationsInWorldDataset(query, scope);
    return worldResults.length > 0 ? worldResults : fallback.slice(0, 12);
  } catch {
    try {
      const worldResults = await searchLocationsInWorldDataset(query, scope);
      return worldResults.length > 0 ? worldResults : fallback.slice(0, 12);
    } catch {
      return fallback.slice(0, 12);
    }
  }
}

export async function searchFlights(query: FlightSearchQuery): Promise<FlightSearchResponse> {
  const cached = getRouteCache<FlightSearchResponse>(query.originCode, query.destinationCode, query.scope);
  if (cached && responseMatchesQuery(cached, query)) {
    return cached;
  }

  if (!hasAmadeusCredentials()) {
    const fallback = fallbackSearch(query);
    setRouteCache(query.originCode, query.destinationCode, query.scope, fallback, 15);
    return fallback;
  }

  try {
    const data = await fetchAmadeusJson<{ data: any[] }>('/v2/shopping/flight-offers', {
      originLocationCode: query.originCode,
      destinationLocationCode: query.destinationCode,
      departureDate: query.departureDate,
      returnDate: query.returnDate,
      adults: query.adults,
      travelClass: query.travelClass ?? 'ECONOMY',
      nonStop: query.nonStop ?? false,
      maxPrice: query.maxPrice,
      currencyCode: 'BRL',
      max: 8,
    });

    const offers = data.data.map((offer) => normalizeOffer(offer, query)).sort((a, b) => a.priceTotal - b.priceTotal);
    const comparedAveragePrice =
      offers.length > 0
        ? Math.round(offers.reduce((sum, offer) => sum + buildBaseline(offer.priceTotal, offer.savingsPercent), 0) / offers.length)
        : 0;

    const response: FlightSearchResponse = {
      offers,
      comparedAveragePrice,
      source: 'amadeus',
    };

    setRouteCache(query.originCode, query.destinationCode, query.scope, response, 20);
    return response;
  } catch {
    const fallback = fallbackSearch(query);
    setRouteCache(query.originCode, query.destinationCode, query.scope, fallback, 15);
    return fallback;
  }
}

const trendingRouteMatrix: FlightSearchQuery[] = [
  { originCode: 'SSA', destinationCode: 'REC', departureDate: addDays(21), returnDate: addDays(27), adults: 1, scope: 'national' },
  { originCode: 'GRU', destinationCode: 'POA', departureDate: addDays(28), returnDate: addDays(33), adults: 1, scope: 'national' },
  { originCode: 'BSB', destinationCode: 'FOR', departureDate: addDays(24), returnDate: addDays(30), adults: 1, scope: 'national' },
  { originCode: 'GIG', destinationCode: 'EZE', departureDate: addDays(35), returnDate: addDays(40), adults: 1, scope: 'international' },
  { originCode: 'GRU', destinationCode: 'LIS', departureDate: addDays(42), returnDate: addDays(54), adults: 1, scope: 'international' },
  { originCode: 'CNF', destinationCode: 'MIA', departureDate: addDays(50), returnDate: addDays(60), adults: 1, scope: 'international' },
];

export async function getTrendingDeals(): Promise<TrendingDealsResponse> {
  if (!hasAmadeusCredentials()) {
    return buildFallbackTrendingResponse();
  }

  const collected = await Promise.all(trendingRouteMatrix.map((query) => searchFlights(query)));
  const offers = collected.flatMap((entry) => entry.offers.slice(0, 1));

  if (offers.length === 0 || offers.every((offer) => offer.source === 'fallback')) {
    return buildFallbackTrendingResponse();
  }

  return {
    updatedAt: new Date().toISOString(),
    national: offers.filter((offer) => offer.scope === 'national'),
    international: offers.filter((offer) => offer.scope === 'international'),
    trends: [
      { id: 'trending-national', label: 'Malha nacional', scope: 'national', percentDelta: -11, lowestPrice: Math.min(...offers.filter((deal) => deal.scope === 'national').map((deal) => deal.priceTotal)), currency: 'BRL', note: 'Promocoes concentradas em saidas de meio de semana' },
      { id: 'trending-international', label: 'Saidas do Brasil', scope: 'international', percentDelta: -8, lowestPrice: Math.min(...offers.filter((deal) => deal.scope === 'international').map((deal) => deal.priceTotal)), currency: 'BRL', note: 'Melhores faixas em rotas curtas e medias' },
    ],
    source: 'amadeus',
  };
}

export async function refreshAlertPrice(alert: PriceAlert) {
  const search = await searchFlights({
    originCode: alert.originCode,
    destinationCode: alert.destinationCode,
    departureDate: alert.departureDate ?? addDays(30),
    adults: 1,
    scope: alert.scope,
  });

  if (search.offers.length === 0) {
    return null;
  }

  const lowestPrice = search.offers[0].priceTotal;
  recordSnapshot(alert.id, lowestPrice, search.comparedAveragePrice, search.offers[0].currency);

  return {
    lowestPrice,
    comparedAveragePrice: search.comparedAveragePrice,
  };
}

export function getAlertTrend(alertId: string) {
  const snapshots = listSnapshots(alertId);
  return snapshots.slice(0, 6);
}
