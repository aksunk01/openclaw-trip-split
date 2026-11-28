import { useState } from 'react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Pencil, Plus, Receipt as ReceiptIcon, Trash2 } from 'lucide-react';
import { useDeleteTransactions, useTransactions } from '@/hooks/api/transactions';
import { useTrip } from '@/hooks/api/trips';
import { categoryLabel, formatMoney } from '@/lib/format';
import type { Transaction } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDeleteAlert } from '@/components/common/ConfirmDeleteAlert';
import { ExpenseSheet } from './ExpenseSheet';

export function TransactionTable({ tripId }: { tripId: string }) {
  const { data: transactions, isLoading } = useTransactions(tripId);
  const { data: trip } = useTrip(tripId);
  const deleteTransactions = useDeleteTransactions(tripId);

  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [editTarget, setEditTarget] = useState<Transaction | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [deleteIds, setDeleteIds] = useState<number[] | null>(null);

  function toggle(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (!transactions) return;
    setSelected((prev) => (prev.size === transactions.length ? new Set() : new Set(transactions.map((t) => t.id))));
  }

  async function handleDelete() {
    if (!deleteIds) return;
    try {
      await deleteTransactions.mutateAsync(deleteIds);
      toast.success(deleteIds.length > 1 ? `${deleteIds.length} expenses deleted` : 'Expense deleted');
      setSelected(new Set());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete expense(s)');
    } finally {
      setDeleteIds(null);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-14 rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Transaction History</h3>
        <Button
          size="sm"
          onClick={() => {
            setEditTarget(null);
            setSheetOpen(true);
          }}
        >
          <Plus className="size-4" /> Add Expense
        </Button>
      </div>

      {transactions?.length === 0 ? (
        <EmptyState icon={ReceiptIcon} title="No expenses yet" description="Add the first expense for this trip." />
      ) : (
        <div className="overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={!!transactions?.length && selected.size === transactions.length}
                    onCheckedChange={toggleAll}
                  />
                </TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Paid by</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions?.map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell>
                    <Checkbox checked={selected.has(tx.id)} onCheckedChange={() => toggle(tx.id)} />
                  </TableCell>
                  <TableCell className="max-w-56 truncate font-medium">{tx.description}</TableCell>
                  <TableCell className="text-muted-foreground">{tx.owner_name}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{categoryLabel(tx.category)}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {tx.occurred_at ? format(new Date(tx.occurred_at), 'MMM d') : '—'}
                  </TableCell>
                  <TableCell className="text-right font-semibold">{formatMoney(tx.amount, trip?.currency)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        onClick={() => {
                          setEditTarget(tx);
                          setSheetOpen(true);
                        }}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="size-7" onClick={() => setDeleteIds([tx.id])}>
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {selected.size > 0 && (
        <div className="sticky bottom-4 flex items-center justify-between rounded-xl border bg-card p-3 shadow-lg">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <Button variant="destructive" size="sm" onClick={() => setDeleteIds(Array.from(selected))}>
            <Trash2 className="size-4" /> Delete selected
          </Button>
        </div>
      )}

      <ExpenseSheet tripId={tripId} transaction={editTarget} open={sheetOpen} onOpenChange={setSheetOpen} />

      <ConfirmDeleteAlert
        open={!!deleteIds}
        onOpenChange={(v) => !v && setDeleteIds(null)}
        title={deleteIds && deleteIds.length > 1 ? `Delete ${deleteIds.length} expenses?` : 'Delete this expense?'}
        description="This cannot be undone."
        loading={deleteTransactions.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
