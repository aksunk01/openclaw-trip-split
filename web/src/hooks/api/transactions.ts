import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Transaction } from '@/lib/types';

function txKey(tripId: string | number) {
  return ['transactions', String(tripId)] as const;
}

function invalidateTrip(qc: ReturnType<typeof useQueryClient>, tripId: string | number) {
  qc.invalidateQueries({ queryKey: txKey(tripId) });
  qc.invalidateQueries({ queryKey: ['balances', String(tripId)] });
  qc.invalidateQueries({ queryKey: ['settlements', String(tripId)] });
  qc.invalidateQueries({ queryKey: ['stats', String(tripId)] });
  qc.invalidateQueries({ queryKey: ['trips'] });
}

export function useTransactions(tripId: string | number) {
  return useQuery({
    queryKey: txKey(tripId),
    queryFn: () => api.get<Transaction[]>(`/trips/${tripId}/transactions`),
    enabled: !!tripId
  });
}

export function useCreateTransaction(tripId: string | number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) => api.post<{ id: number }>(`/trips/${tripId}/transactions`, formData),
    onSuccess: () => invalidateTrip(qc, tripId)
  });
}

export function useUpdateTransaction(tripId: string | number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, formData }: { id: number; formData: FormData }) =>
      api.put<{ success: true }>(`/trips/${tripId}/transactions/${id}`, formData),
    onSuccess: () => invalidateTrip(qc, tripId)
  });
}

export function useDeleteTransactions(tripId: string | number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: number[]) => api.del<{ success: true }>(`/trips/${tripId}/transactions`, { ids }),
    onSuccess: () => invalidateTrip(qc, tripId)
  });
}
