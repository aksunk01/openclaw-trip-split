import { CircleDollarSign, Receipt, Users } from 'lucide-react';
import { useTripStats } from '@/hooks/api/stats';
import { useTags } from '@/hooks/api/tags';
import { useTrip } from '@/hooks/api/trips';
import { formatMoney } from '@/lib/format';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function Tile({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <Card className="gap-2 p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4" />
        <span className="text-xs font-medium tracking-wide uppercase">{label}</span>
      </div>
      <p className="text-xl font-semibold tracking-tight">{value}</p>
    </Card>
  );
}

export function StatsRow({ tripId }: { tripId: string }) {
  const { data: stats, isLoading } = useTripStats(tripId);
  const { data: tags } = useTags(tripId);
  const { data: trip } = useTrip(tripId);

  if (isLoading || !stats) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Tile icon={CircleDollarSign} label="Total Spent" value={formatMoney(stats.total_spent, trip?.currency)} />
      <Tile icon={Receipt} label="Expenses" value={String(stats.transaction_count)} />
      <Tile icon={Users} label="Participants" value={String(tags?.length ?? 0)} />
    </div>
  );
}
