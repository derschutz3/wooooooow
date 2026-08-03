import { create } from 'zustand';
import type { FlightSearchQuery, TripScope } from '../../shared/types';

interface FlightStore {
  scope: TripScope;
  searchDraft: FlightSearchQuery;
  setScope: (scope: TripScope) => void;
  updateDraft: (patch: Partial<FlightSearchQuery>) => void;
  resetDraft: () => void;
}

const initialDraft: FlightSearchQuery = {
  originCode: 'GRU',
  destinationCode: 'LIS',
  departureDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  returnDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  adults: 1,
  travelClass: 'ECONOMY',
  nonStop: false,
  scope: 'international',
};

export const useFlightStore = create<FlightStore>((set) => ({
  scope: 'international',
  searchDraft: initialDraft,
  setScope: (scope) =>
    set((state) => ({
      scope,
      searchDraft: {
        ...state.searchDraft,
        scope,
        originCode: state.searchDraft.originCode || 'GRU',
      },
    })),
  updateDraft: (patch) =>
    set((state) => ({
      searchDraft: {
        ...state.searchDraft,
        ...patch,
      },
    })),
  resetDraft: () =>
    set({
      searchDraft: initialDraft,
      scope: initialDraft.scope,
    }),
}));
