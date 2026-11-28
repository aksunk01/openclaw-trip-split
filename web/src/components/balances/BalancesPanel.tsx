import { useMemo, useState } from 'react';
import { ChevronDown, TrendingDown, TrendingUp } from 'lucide-react';
import { useBalances } from '@/hooks/api/settlements';
import { useTransactions } from '@/hooks/api/transactions';
import { useTrip } from '@/hooks/api/trips';
import { formatMoney } from '@/lib/format';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function BalancesPanel({ tripId }: { tripId: string }) {
  const { data: balances, isLoading } = useBalances(tripId);
  const { data: transactions } = useTransactions(tripId);
  const { data: trip } = useTrip(tripId);
  const [openId, setOpenId] = useState<number | null>(null);

  const debtDetails = useMemo(() => {
    if (!transactions) return {};
    const result: Record<number, Record<string, { total: number; items: { desc: string; share: number }[] }>> = {};
    for (const tx of transactions) {
      for (const split of tx.splits) {
        if (split.id === tx.owner_tag_id) continue;
        const share =
          tx.split_type === 'exact'
            ? Number(split.value)
            : tx.split_type === 'percentage'
              ? (tx.amount * Number(split.value)) / 100
              : tx.amount / tx.splits.length;
        result[split.id] ??= {};
        result[split.id][tx.owner_name] ??= { total: 0, items: [] };
        result[split.id][tx.owner_name].total += share;
        result[split.id][tx.owner_name].items.push({ desc: tx.description, share });
      }
    }
    return result;
  }, [transactions]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
          Net Balances
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading && [...Array(3)].map((_, i) => <Skeleton key={i} className="h-11 rounded-lg" />)}

        {!isLoading && balances?.length === 0 && <p className="text-sm text-muted-foreground">Add participants to see balances.</p>}

        {balances?.map((b) => {
          const owedTo = debtDetails[b.id] ?? {};
          const owners = Object.keys(owedTo);
          const isOpen = openId === b.id;
          return (
            <Collapsible key={b.id} open={isOpen} onOpenChange={(v) => setOpenId(v ? b.id : null)}>
              <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors hover:bg-muted/50">
                <span className="text-sm font-medium">{b.name}</span>
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      'flex items-center gap-1 text-sm font-semibold',
                      b.balance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                    )}
                  >
                    {b.balance >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                    {formatMoney(Math.abs(b.balance), trip?.currency)}
                  </span>
                  <ChevronDown className={cn('size-4 text-muted-foreground transition-transform', isOpen && 'rotate-180')} />
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent className="rounded-b-lg border border-t-0 bg-muted/30 px-3 py-2">
                {owners.length === 0 ? (
                  <p className="py-1 text-center text-xs text-muted-foreground italic">No debts for this person</p>
                ) : (
                  owners.map((owner) => (
                    <div key={owner} className="mb-2 last:mb-0">
                      <div className="flex items-center justify-between border-b py-1">
                        <span className="text-[11px] font-bold tracking-tight uppercase">Owed to {owner}</span>
                        <span className="text-[11px] font-bold">
                          {formatMoney(owedTo[owner].total, trip?.currency)} total
                        </span>
                      </div>
                      {owedTo[owner].items.map((item, i) => (
                        <div key={i} className="flex justify-between py-1 text-[11px] text-muted-foreground">
                          <span>{item.desc}</span>
                          <span className="font-medium">{formatMoney(item.share, trip?.currency)}</span>
                        </div>
                      ))}
                    </div>
                  ))
                )}
              </CollapsibleContent>
            </Collapsible>
          );
        })}
      </CardContent>
    </Card>
  );
}
