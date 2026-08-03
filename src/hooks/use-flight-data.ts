import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AlertInput, FlightSearchQuery, LocationOption, PriceAlert } from '../../shared/types';
import { createAlert, deleteAlert, fetchAlerts, fetchLocations, fetchTrendingDeals, searchFlights, updateAlert } from '@/lib/api';

export function useTrendingDeals() {
  return useQuery({
    queryKey: ['trending-deals'],
    queryFn: fetchTrendingDeals,
    staleTime: 1000 * 60 * 10,
  });
}

export function useLocations(scope?: string, query = '') {
  return useQuery<LocationOption[]>({
    queryKey: ['locations', scope, query],
    queryFn: () => fetchLocations(query, scope),
    staleTime: 1000 * 60 * 60,
  });
}

export function useFlightSearch(query: FlightSearchQuery | null) {
  return useQuery({
    queryKey: ['flight-search', query],
    queryFn: () => searchFlights(query as FlightSearchQuery),
    enabled: Boolean(query),
    staleTime: 1000 * 60 * 5,
  });
}

export function useAlerts() {
  return useQuery({
    queryKey: ['alerts'],
    queryFn: fetchAlerts,
    staleTime: 1000 * 60,
  });
}

export function useCreateAlert() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AlertInput) => createAlert(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
  });
}

export function useUpdateAlert() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ alertId, payload }: { alertId: string; payload: Partial<Pick<PriceAlert, 'isActive' | 'frequencyHours' | 'maxTargetPrice'>> }) =>
      updateAlert(alertId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
  });
}

export function useDeleteAlert() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (alertId: string) => deleteAlert(alertId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
  });
}
