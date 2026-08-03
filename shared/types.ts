export type TripScope = 'national' | 'international';

export interface LocationOption {
  code: string;
  city: string;
  country: string;
  countryCode: string;
  scope: TripScope | 'both';
  label: string;
}

export interface DealCard {
  id: string;
  scope: TripScope;
  originCode: string;
  destinationCode: string;
  originCity: string;
  destinationCity: string;
  destinationCountry: string;
  departureDate: string;
  returnDate?: string;
  airlineCodes: string[];
  primaryAirlineName?: string;
  bookingUrl?: string;
  durationMinutes: number;
  hasStopovers: boolean;
  priceTotal: number;
  currency: string;
  savingsPercent: number;
  lastUpdatedAt: string;
  source: 'amadeus' | 'fallback';
}

export interface TrendSummary {
  id: string;
  label: string;
  scope: TripScope;
  percentDelta: number;
  lowestPrice: number;
  currency: string;
  note: string;
}

export interface TrendingDealsResponse {
  updatedAt: string;
  national: DealCard[];
  international: DealCard[];
  trends: TrendSummary[];
  source: 'amadeus' | 'fallback';
}

export interface FlightSearchQuery {
  originCode: string;
  destinationCode: string;
  departureDate: string;
  returnDate?: string;
  adults: number;
  travelClass?: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS';
  nonStop?: boolean;
  maxPrice?: number;
  scope: TripScope;
}

export interface FlightSearchResponse {
  offers: DealCard[];
  comparedAveragePrice: number;
  source: 'amadeus' | 'fallback';
}

export interface PriceAlert {
  id: string;
  originCode: string;
  destinationCode: string;
  originLabel: string;
  destinationLabel: string;
  departureDate?: string;
  maxTargetPrice: number;
  scope: TripScope;
  frequencyHours: number;
  isActive: boolean;
  lastLowestPrice?: number;
  lastCheckedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AlertSnapshot {
  id: string;
  alertId: string;
  lowestPrice: number;
  averagePrice: number;
  currency: string;
  checkedAt: string;
}

export interface AlertInput {
  originCode: string;
  destinationCode: string;
  originLabel: string;
  destinationLabel: string;
  departureDate?: string;
  maxTargetPrice: number;
  scope: TripScope;
  frequencyHours: number;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}
