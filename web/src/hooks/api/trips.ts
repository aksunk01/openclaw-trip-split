import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Trip } from '@/lib/types';

export const tripsKey = ['trips'] as const;

export function useTrips() {
  return useQuery({ queryKey: tripsKey, queryFn: () => api.get<Trip[]>('/trips') });
}

export function useTrip(id: string | number) {
  return useQuery({
    queryKey: ['trip', String(id)],
    queryFn: () => api.get<Trip>(`/trips/${id}`),
    enabled: !!id
  });
}

export function useCreateTrip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; currency?: string }) => api.post<{ id: number }>('/trips', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: tripsKey })
  });
}

export function useUpdateTrip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number; name?: string; currency?: string; archived?: boolean }) =>
      api.put<{ success: true }>(`/trips/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: tripsKey })
  });
}

export function useDeleteTrip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.del<{ success: true }>(`/trips/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: tripsKey })
  });
}
