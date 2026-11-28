import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ReceiptScanResult } from '@/lib/types';

export function useScanReceipt(tripId: string | number) {
  return useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append('receipt', file);
      return api.post<ReceiptScanResult>(`/trips/${tripId}/receipts/scan`, formData);
    }
  });
}
