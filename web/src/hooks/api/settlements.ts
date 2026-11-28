import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Balance, SettlementRecord, SettlementSuggestion } from '@/lib/types';

export function useBalances(tripId: string | number) {
  return useQuery({
    queryKey: ['balances', String(tripId)],
    queryFn: () => api.get<Balance[]>(`/trips/${tripId}/balances`),
    enabled: !!tripId
  });
}

export function useSettlementSuggestions(tripId: string | number) {
  return useQuery({
    queryKey: ['settlements', String(tripId)],
    queryFn: () => api.get<SettlementSuggestion[]>(`/trips/${tripId}/settlements`),
    enabled: !!tripId
  });
}

export function useSettlementHistory(tripId: string | number) {
  return useQuery({
    queryKey: ['settlements-history', String(tripId)],
    queryFn: () => api.get<SettlementRecord[]>(`/trips/${tripId}/settlements/history`),
    enabled: !!tripId
  });
}

export function useConfirmSettlement(tripId: string | number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { from_tag_id: number; to_tag_id: number; amount: number }) =>
      api.post<{ id: number }>(`/trips/${tripId}/settlements`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['balances', String(tripId)] });
      qc.invalidateQueries({ queryKey: ['settlements', String(tripId)] });
      qc.invalidateQueries({ queryKey: ['settlements-history', String(tripId)] });
    }
  });
}
