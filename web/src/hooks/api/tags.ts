import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Tag } from '@/lib/types';

export function tagsKey(tripId: string | number) {
  return ['tags', String(tripId)] as const;
}

export function useTags(tripId: string | number) {
  return useQuery({
    queryKey: tagsKey(tripId),
    queryFn: () => api.get<Tag[]>(`/trips/${tripId}/tags`),
    enabled: !!tripId
  });
}

function invalidateTrip(qc: ReturnType<typeof useQueryClient>, tripId: string | number) {
  qc.invalidateQueries({ queryKey: tagsKey(tripId) });
  qc.invalidateQueries({ queryKey: ['transactions', String(tripId)] });
  qc.invalidateQueries({ queryKey: ['balances', String(tripId)] });
  qc.invalidateQueries({ queryKey: ['settlements', String(tripId)] });
}

export function useAddTag(tripId: string | number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.post<{ id: number }>(`/trips/${tripId}/tags`, { name }),
    onSuccess: () => invalidateTrip(qc, tripId)
  });
}

export function useUpdateTag(tripId: string | number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) => api.put<{ success: true }>(`/tags/${id}`, { name }),
    onSuccess: () => invalidateTrip(qc, tripId)
  });
}

export function useDeleteTag(tripId: string | number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.del<{ success: true }>(`/tags/${id}`),
    onSuccess: () => invalidateTrip(qc, tripId)
  });
}
