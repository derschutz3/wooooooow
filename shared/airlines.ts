interface AirlineDirectoryEntry {
  name: string;
  url: string;
  bookingBaseUrl?: string;
}

export interface AirlineBookingContext {
  originCode: string;
  destinationCode: string;
  departureDate: string;
  returnDate?: string;
  adults?: number;
  travelClass?: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS';
}

const airlineDirectory: Record<string, AirlineDirectoryEntry> = {
  AA: {
    name: 'American Airlines',
    url: 'https://www.aa.com/homePage.do?locale=pt_BR',
    bookingBaseUrl: 'https://www.aa.com/booking/search/find-flights',
  },
  AR: {
    name: 'Aerolineas Argentinas',
    url: 'https://www.aerolineas.com.ar/pt-br',
    bookingBaseUrl: 'https://www.aerolineas.com.ar/pt-br/reservas',
  },
  AZU: {
    name: 'Azul',
    url: 'https://www.voeazul.com.br/br/pt/home',
    bookingBaseUrl: 'https://interline.voeazul.com.br/Sell/Search?culture=pt-BR',
  },
  G3: {
    name: 'GOL',
    url: 'https://www.voegol.com.br/',
    bookingBaseUrl: 'https://b2c.voegol.com.br/compra',
  },
  LA: {
    name: 'LATAM',
    url: 'https://www.latamairlines.com/br/pt',
    bookingBaseUrl: 'https://www.latamairlines.com/br/pt/oferta-voos',
  },
  LATAM: {
    name: 'LATAM',
    url: 'https://www.latamairlines.com/br/pt',
    bookingBaseUrl: 'https://www.latamairlines.com/br/pt/oferta-voos',
  },
  TP: {
    name: 'TAP Air Portugal',
    url: 'https://www.flytap.com/pt-br',
    bookingBaseUrl: 'https://www.flytap.com/pt-br/reservar-voos',
  },
};

export function getAirlineSite(airlineCode?: string) {
  if (!airlineCode) {
    return null;
  }

  return airlineDirectory[airlineCode.toUpperCase()] ?? null;
}

function mapTravelClass(value?: AirlineBookingContext['travelClass']) {
  switch (value) {
    case 'BUSINESS':
      return 'Business';
    case 'PREMIUM_ECONOMY':
      return 'PremiumEconomy';
    default:
      return 'Economy';
  }
}

function buildAaBookingUrl(ctx: AirlineBookingContext) {
  const url = new URL('https://www.aa.com/booking/search/find-flights');
  url.searchParams.set('tripType', ctx.returnDate ? 'roundTrip' : 'oneWay');
  url.searchParams.set(
    'segments',
    ctx.returnDate
      ? `${ctx.originCode}-${ctx.destinationCode}-${ctx.departureDate},${ctx.destinationCode}-${ctx.originCode}-${ctx.returnDate}`
      : `${ctx.originCode}-${ctx.destinationCode}-${ctx.departureDate}`,
  );
  url.searchParams.set('passengers', String(ctx.adults ?? 1));
  return url.toString();
}

function buildLatamBookingUrl(ctx: AirlineBookingContext) {
  const url = new URL('https://www.latamairlines.com/br/pt/oferta-voos');
  url.searchParams.set('origin', ctx.originCode);
  url.searchParams.set('destination', ctx.destinationCode);
  url.searchParams.set('outbound', `${ctx.departureDate}T00:00:00.000Z`);
  url.searchParams.set('inbound', ctx.returnDate ? `${ctx.returnDate}T00:00:00.000Z` : 'null');
  url.searchParams.set('adt', String(ctx.adults ?? 1));
  url.searchParams.set('chd', '0');
  url.searchParams.set('inf', '0');
  url.searchParams.set('cabin', mapTravelClass(ctx.travelClass));
  url.searchParams.set('trip', ctx.returnDate ? 'RT' : 'OW');
  url.searchParams.set('redemption', 'false');
  url.searchParams.set('sort', 'PRICE,asc');
  return url.toString();
}

function buildGolBookingUrl(ctx: AirlineBookingContext) {
  return 'https://b2c.voegol.com.br/compra';
}

function buildAzulBookingUrl(ctx: AirlineBookingContext) {
  const url = new URL('https://interline.voeazul.com.br/Sell/Search');
  url.searchParams.set('culture', 'pt-BR');
  url.searchParams.set('tripType', ctx.returnDate ? 'roundtrip' : 'oneway');
  url.searchParams.set('origin', ctx.originCode);
  url.searchParams.set('destination', ctx.destinationCode);
  url.searchParams.set('departureDate', ctx.departureDate);
  if (ctx.returnDate) {
    url.searchParams.set('returnDate', ctx.returnDate);
  }
  url.searchParams.set('pax', String(ctx.adults ?? 1));
  return url.toString();
}

function buildTapBookingUrl(ctx: AirlineBookingContext) {
  const url = new URL('https://www.flytap.com/pt-br/reservar-voos');
  url.searchParams.set('origin', ctx.originCode);
  url.searchParams.set('destination', ctx.destinationCode);
  url.searchParams.set('departure', ctx.departureDate);
  if (ctx.returnDate) {
    url.searchParams.set('return', ctx.returnDate);
  }
  url.searchParams.set('adults', String(ctx.adults ?? 1));
  return url.toString();
}

function buildAerolineasBookingUrl(ctx: AirlineBookingContext) {
  const url = new URL('https://www.aerolineas.com.ar/pt-br/reservas');
  url.searchParams.set('from', ctx.originCode);
  url.searchParams.set('to', ctx.destinationCode);
  url.searchParams.set('departureDate', ctx.departureDate);
  if (ctx.returnDate) {
    url.searchParams.set('returnDate', ctx.returnDate);
  }
  url.searchParams.set('adults', String(ctx.adults ?? 1));
  return url.toString();
}

export function buildAirlineBookingUrl(airlineCode: string | undefined, ctx: AirlineBookingContext) {
  const site = getAirlineSite(airlineCode);

  if (!site || !airlineCode) {
    return null;
  }

  switch (airlineCode.toUpperCase()) {
    case 'AA':
      return {
        name: site.name,
        url: buildAaBookingUrl(ctx),
      };
    case 'LA':
    case 'LATAM':
      return {
        name: site.name,
        url: buildLatamBookingUrl(ctx),
      };
    case 'G3':
      return {
        name: site.name,
        url: buildGolBookingUrl(ctx),
      };
    case 'AZU':
      return {
        name: site.name,
        url: buildAzulBookingUrl(ctx),
      };
    case 'TP':
      return {
        name: site.name,
        url: buildTapBookingUrl(ctx),
      };
    case 'AR':
      return {
        name: site.name,
        url: buildAerolineasBookingUrl(ctx),
      };
    default:
      return {
        name: site.name,
        url: site.bookingBaseUrl ?? site.url,
      };
  }
}
