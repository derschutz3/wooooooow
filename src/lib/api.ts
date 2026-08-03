import type {
  AlertInput,
  AlertSnapshot,
  FlightSearchQuery,
  FlightSearchResponse,
  LocationOption,
  PriceAlert,
  TrendingDealsResponse,
} from '../../shared/types';

export interface AlertWithTrend extends PriceAlert {
  trend: AlertSnapshot[];
}

interface ApiResponse<TData> {
  success: boolean;
  data: TData;
  error?: string;
}

async function request<TData>(input: RequestInfo, init?: RequestInit): Promise<TData> {
  const response = await fetch(input, {
    credentials: 'same-origin',
    ...init,
  });
  const payload = (await response.json()) as ApiResponse<TData>;

  if (!response.ok || !payload.success) {
    throw new Error(payload.error ?? 'Falha ao carregar dados.');
  }

  return payload.data;
}

export function fetchTrendingDeals() {
  return request<TrendingDealsResponse>('/api/deals/trending');
}

export function fetchLocations(query: string, scope?: string) {
  const params = new URLSearchParams();

  if (query) {
    params.set('q', query);
  }

  if (scope) {
    params.set('scope', scope);
  }

  return request<LocationOption[]>(`/api/locations/search?${params.toString()}`);
}

export function searchFlights(query: FlightSearchQuery) {
  const params = new URLSearchParams();
  params.set('originCode', query.originCode);
  params.set('destinationCode', query.destinationCode);
  params.set('departureDate', query.departureDate);
  params.set('scope', query.scope);
  params.set('adults', String(query.adults));

  if (query.returnDate) {
    params.set('returnDate', query.returnDate);
  }

  if (query.travelClass) {
    params.set('travelClass', query.travelClass);
  }

  if (query.nonStop) {
    params.set('nonStop', 'true');
  }

  if (query.maxPrice) {
    params.set('maxPrice', String(query.maxPrice));
  }

  return request<FlightSearchResponse>(`/api/flights/search?${params.toString()}`);
}

export function fetchAlerts() {
  return request<AlertWithTrend[]>('/api/alerts');
}

export function createAlert(payload: AlertInput) {
  return request<AlertWithTrend>('/api/alerts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
}

export function updateAlert(alertId: string, payload: Partial<Pick<PriceAlert, 'isActive' | 'frequencyHours' | 'maxTargetPrice'>>) {
  return request<AlertWithTrend>(`/api/alerts/${alertId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
}

export function deleteAlert(alertId: string) {
  return request<{ success: boolean }>(`/api/alerts/${alertId}`, {
    method: 'DELETE',
  });
}
