import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { TripStats } from '@/lib/types';

export function useTripStats(tripId: string | number) {
  return useQuery({
    queryKey: ['stats', String(tripId)],
    queryFn: () => api.get<TripStats>(`/trips/${tripId}/stats`),
    enabled: !!tripId
  });
}
