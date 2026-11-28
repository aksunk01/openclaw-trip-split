import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { Tag } from '@/lib/types';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDeleteTag } from '@/hooks/api/tags';
import { useTransactions, useDeleteTransactions, useUpdateTransaction } from '@/hooks/api/transactions';

export function DeleteParticipantDialog({
  tripId,
  tags,
  target,
  onOpenChange
}: {
  tripId: string;
  tags: Tag[];
  target: Tag | null;
  onOpenChange: (v: boolean) => void;
}) {
  const { data: transactions } = useTransactions(tripId);
  const deleteTag = useDeleteTag(tripId);
  const deleteTransactions = useDeleteTransactions(tripId);
  const updateTransaction = useUpdateTransaction(tripId);
  const [mode, setMode] = useState<'delete' | 'transfer'>('transfer');
  const [transferTo, setTransferTo] = useState<string>('');

  const ownedTxs = useMemo(
    () => (target ? transactions?.filter((t) => t.owner_tag_id === target.id) ?? [] : []),
    [transactions, target]
  );
  const otherTags = tags.filter((t) => t.id !== target?.id);
  const isOwner = ownedTxs.length > 0;
  const [pending, setPending] = useState(false);

  async function handleConfirm() {
    if (!target) return;
    setPending(true);
    try {
      if (isOwner && mode === 'transfer') {
        if (!transferTo) {
          toast.error('Pick who should take over these expenses.');
          setPending(false);
          return;
        }
        for (const tx of ownedTxs) {
          const formData = new FormData();
          formData.set('amount', String(tx.amount));
          formData.set('description', tx.description);
          formData.set('owner_tag_id', transferTo);
          formData.set('category', tx.category);
          formData.set('split_type', tx.split_type);
          formData.set(
            'split_tags',
            JSON.stringify(tx.splits.map((s) => ({ tag_id: s.id, value: s.value })))
          );
          await updateTransaction.mutateAsync({ id: tx.id, formData });
        }
      } else if (isOwner && mode === 'delete') {
        await deleteTransactions.mutateAsync(ownedTxs.map((t) => t.id));
      }
      await deleteTag.mutateAsync(target.id);
      toast.success(`${target.name} removed`);
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not remove participant');
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={!!target} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {target?.name}?</DialogTitle>
          <DialogDescription>
            {isOwner
              ? `${target?.name} paid for ${ownedTxs.length} expense${ownedTxs.length === 1 ? '' : 's'}. Choose what happens to them.`
              : 'This person has no expenses tied to them and can be removed safely.'}
          </DialogDescription>
        </DialogHeader>

        {isOwner && (
          <RadioGroup value={mode} onValueChange={(v) => setMode(v as 'delete' | 'transfer')} className="gap-3">
            <div className="flex items-start gap-2">
              <RadioGroupItem value="transfer" id="mode-transfer" disabled={otherTags.length === 0} />
              <div className="grid gap-2">
                <Label htmlFor="mode-transfer">Reassign their expenses to</Label>
                <Select value={transferTo} onValueChange={setTransferTo} disabled={otherTags.length === 0}>
                  <SelectTrigger className="w-56">
                    <SelectValue placeholder="Choose a participant" />
                  </SelectTrigger>
                  <SelectContent>
                    {otherTags.map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="delete" id="mode-delete" />
              <Label htmlFor="mode-delete">Delete their expenses too</Label>
            </div>
          </RadioGroup>
        )}

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="destructive" disabled={pending} onClick={handleConfirm}>
            Remove participant
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
