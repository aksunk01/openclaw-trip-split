import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Loader2, Sparkles, Upload } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useTags } from '@/hooks/api/tags';
import { useCreateTransaction, useUpdateTransaction } from '@/hooks/api/transactions';
import { useScanReceipt } from '@/hooks/api/receipts';
import { CATEGORIES, formatMoney } from '@/lib/format';
import type { ReceiptScanResult, SplitType, Transaction } from '@/lib/types';
import { cn } from '@/lib/utils';

type FormState = {
  description: string;
  amount: string;
  category: string;
  owner_tag_id: string;
  occurred_at: string;
  split_type: SplitType;
};

const emptyForm: FormState = {
  description: '',
  amount: '',
  category: 'other',
  owner_tag_id: '',
  occurred_at: new Date().toISOString().slice(0, 10),
  split_type: 'equal'
};

export function ExpenseSheet({
  tripId,
  transaction,
  open,
  onOpenChange
}: {
  tripId: string;
  transaction: Transaction | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { data: tags } = useTags(tripId);
  const createTx = useCreateTransaction(tripId);
  const updateTx = useUpdateTransaction(tripId);
  const scanReceipt = useScanReceipt(tripId);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, watch, setValue, reset } = useForm<FormState>({
    defaultValues: emptyForm
  });

  const [splitWith, setSplitWith] = useState<Set<number>>(new Set());
  const [splitValues, setSplitValues] = useState<Record<number, string>>({});
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [scanResult, setScanResult] = useState<ReceiptScanResult | null>(null);
  const [lowConfidenceFields, setLowConfidenceFields] = useState<Set<string>>(new Set());

  const splitType = watch('split_type');
  const amount = Number(watch('amount')) || 0;

  useEffect(() => {
    if (!open) return;
    if (transaction) {
      reset({
        description: transaction.description,
        amount: String(transaction.amount),
        category: transaction.category,
        owner_tag_id: String(transaction.owner_tag_id),
        occurred_at: transaction.occurred_at?.slice(0, 10) ?? emptyForm.occurred_at,
        split_type: transaction.split_type
      });
      setSplitWith(new Set(transaction.splits.map((s) => s.id)));
      setSplitValues(
        Object.fromEntries(transaction.splits.map((s) => [s.id, s.value !== null ? String(s.value) : '']))
      );
    } else {
      reset(emptyForm);
      setSplitWith(new Set(tags?.map((t) => t.id) ?? []));
      setSplitValues({});
    }
    setReceiptFile(null);
    setScanResult(null);
    setLowConfidenceFields(new Set());
  }, [open, transaction, tags, reset]);

  function toggleSplit(id: number) {
    setSplitWith((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleScan() {
    if (!receiptFile) return;
    try {
      const result = await scanReceipt.mutateAsync(receiptFile);
      setScanResult(result);
      const low = new Set<string>();

      if (!watch('description') && result.merchant) setValue('description', result.merchant);
      else if (result.confidence === 'low') low.add('description');

      if (!watch('amount') && result.total) setValue('amount', String(result.total));
      else if (result.confidence === 'low' || !result.total) low.add('amount');

      if (result.date) setValue('occurred_at', result.date);

      setLowConfidenceFields(low);
      toast.success('Filled in from receipt — review before saving');
    } catch {
      toast.error("Couldn't read that receipt, enter details manually");
    }
  }

  async function onSubmit(values: FormState) {
    const splitIds = Array.from(splitWith);
    if (!splitIds.length) {
      toast.error('Select at least one person to split with.');
      return;
    }

    if (values.split_type !== 'equal') {
      const total = splitIds.reduce((sum, id) => sum + (Number(splitValues[id]) || 0), 0);
      const target = values.split_type === 'percentage' ? 100 : Number(values.amount);
      if (Math.abs(total - target) > 0.01) {
        toast.error(
          values.split_type === 'percentage'
            ? `Percentages must add up to 100% (currently ${total.toFixed(1)}%).`
            : `Split amounts must add up to ${formatMoney(target)} (currently ${formatMoney(total)}).`
        );
        return;
      }
    }

    const formData = new FormData();
    formData.set('description', values.description);
    formData.set('amount', values.amount);
    formData.set('owner_tag_id', values.owner_tag_id);
    formData.set('category', values.category);
    formData.set('split_type', values.split_type);
    formData.set('occurred_at', values.occurred_at);
    formData.set(
      'split_tags',
      JSON.stringify(
        splitIds.map((id) =>
          values.split_type === 'equal' ? id : { tag_id: id, value: Number(splitValues[id]) || 0 }
        )
      )
    );
    if (receiptFile) formData.set('receipt', receiptFile);

    try {
      if (transaction) {
        await updateTx.mutateAsync({ id: transaction.id, formData });
        toast.success('Expense updated');
      } else {
        await createTx.mutateAsync(formData);
        toast.success('Expense added');
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save expense');
    }
  }

  const pending = createTx.isPending || updateTx.isPending;
  const splitTotal = Array.from(splitWith).reduce((sum, id) => sum + (Number(splitValues[id]) || 0), 0);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{transaction ? 'Edit Expense' : 'Add Expense'}</SheetTitle>
          <SheetDescription>Enter the transaction details below.</SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5 px-4">
          <div className="space-y-1.5">
            <Label>Receipt</Label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1 justify-start text-muted-foreground"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="size-4" />
                {receiptFile ? receiptFile.name : 'Upload a photo'}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  setReceiptFile(e.target.files?.[0] ?? null);
                  setScanResult(null);
                }}
              />
              {receiptFile && (
                <Button type="button" variant="secondary" disabled={scanReceipt.isPending} onClick={handleScan}>
                  {scanReceipt.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                  {scanReceipt.isPending ? 'Scanning…' : 'Autofill'}
                </Button>
              )}
            </div>
            {scanResult && scanResult.line_items.length > 0 && (
              <Accordion type="single" collapsible>
                <AccordionItem value="items">
                  <AccordionTrigger className="text-xs text-muted-foreground">
                    See {scanResult.line_items.length} items from receipt
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-1 text-xs text-muted-foreground">
                      {scanResult.line_items.map((item, i) => (
                        <div key={i} className="flex justify-between">
                          <span>{item.description}</span>
                          <span>{formatMoney(item.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <Input placeholder="Dinner, Gas, Hotel..." {...register('description', { required: true })} />
            {lowConfidenceFields.has('description') && (
              <p className="text-xs text-amber-600">Couldn't read this clearly from the receipt — double check.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Amount</Label>
            <Input type="number" step="0.01" placeholder="0.00" {...register('amount', { required: true })} />
            {lowConfidenceFields.has('amount') && (
              <p className="text-xs text-amber-600">Couldn't read this clearly from the receipt — double check.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={watch('category')} onValueChange={(v) => setValue('category', v)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Paid by</Label>
            <Select value={watch('owner_tag_id')} onValueChange={(v) => setValue('owner_tag_id', v)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Who paid?" />
              </SelectTrigger>
              <SelectContent>
                {tags?.map((t) => (
                  <SelectItem key={t.id} value={String(t.id)}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Split</Label>
            <Tabs value={splitType} onValueChange={(v) => setValue('split_type', v as SplitType)}>
              <TabsList className="w-full">
                <TabsTrigger value="equal">Equal</TabsTrigger>
                <TabsTrigger value="exact">Exact</TabsTrigger>
                <TabsTrigger value="percentage">Percent</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border bg-muted/30 p-2">
              {tags?.map((tag) => (
                <div key={tag.id} className="flex items-center gap-2 rounded px-1.5 py-1">
                  <Checkbox checked={splitWith.has(tag.id)} onCheckedChange={() => toggleSplit(tag.id)} id={`split-${tag.id}`} />
                  <Label htmlFor={`split-${tag.id}`} className="flex-1 text-sm font-normal">
                    {tag.name}
                  </Label>
                  {splitType !== 'equal' && splitWith.has(tag.id) && (
                    <Input
                      type="number"
                      step="0.01"
                      className="h-7 w-20"
                      value={splitValues[tag.id] ?? ''}
                      onChange={(e) => setSplitValues((prev) => ({ ...prev, [tag.id]: e.target.value }))}
                    />
                  )}
                </div>
              ))}
            </div>

            {splitType !== 'equal' && (
              <p
                className={cn(
                  'text-xs',
                  Math.abs(splitTotal - (splitType === 'percentage' ? 100 : amount)) > 0.01
                    ? 'text-destructive'
                    : 'text-muted-foreground'
                )}
              >
                {splitType === 'percentage'
                  ? `${splitTotal.toFixed(1)}% of 100%`
                  : `${formatMoney(splitTotal)} of ${formatMoney(amount)}`}
              </p>
            )}
          </div>

          <SheetFooter className="mt-2 flex-row justify-end gap-2 px-0">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              Save Expense
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
