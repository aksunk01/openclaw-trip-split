import { toast } from 'sonner';
import { ArrowRight, CheckCircle2, PartyPopper } from 'lucide-react';
import { format } from 'date-fns';
import { useConfirmSettlement, useSettlementHistory, useSettlementSuggestions } from '@/hooks/api/settlements';
import { useTrip } from '@/hooks/api/trips';
import { formatMoney, initials } from '@/lib/format';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function SettleUpView({ tripId }: { tripId: string }) {
  const { data: trip } = useTrip(tripId);
  const { data: suggestions, isLoading } = useSettlementSuggestions(tripId);
  const { data: history } = useSettlementHistory(tripId);
  const confirm = useConfirmSettlement(tripId);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            Suggested transfers
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {isLoading && [...Array(2)].map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}

          {!isLoading && suggestions?.length === 0 && (
            <EmptyState icon={PartyPopper} title="Everyone's settled up" description="No outstanding transfers for this trip." />
          )}

          {suggestions?.map((s, i) => (
            <div key={i} className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <Avatar className="size-8">
                  <AvatarFallback className="text-xs">{initials(s.from.name)}</AvatarFallback>
                </Avatar>
                <span className="text-sm font-medium">{s.from.name}</span>
                <ArrowRight className="size-4 text-muted-foreground" />
                <Avatar className="size-8">
                  <AvatarFallback className="text-xs">{initials(s.to.name)}</AvatarFallback>
                </Avatar>
                <span className="text-sm font-medium">{s.to.name}</span>
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <span className="text-base font-semibold">{formatMoney(s.amount, trip?.currency)}</span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={confirm.isPending}
                  onClick={async () => {
                    try {
                      await confirm.mutateAsync({ from_tag_id: s.from.id, to_tag_id: s.to.id, amount: s.amount });
                      toast.success(`Marked ${formatMoney(s.amount, trip?.currency)} as settled`);
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Could not confirm settlement');
                    }
                  }}
                >
                  <CheckCircle2 className="size-4" /> Mark as settled
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {!!history?.length && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
              Settlement history
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell>{h.from.name}</TableCell>
                    <TableCell>{h.to.name}</TableCell>
                    <TableCell>{formatMoney(h.amount, trip?.currency)}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {format(new Date(h.settled_at), 'MMM d, yyyy')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
