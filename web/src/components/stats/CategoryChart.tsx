import { Cell, Pie, PieChart } from 'recharts';
import { useTripStats } from '@/hooks/api/stats';
import { useTrip } from '@/hooks/api/trips';
import { categoryLabel, formatMoney } from '@/lib/format';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { EmptyState } from '@/components/common/EmptyState';
import { PieChart as PieChartIcon } from 'lucide-react';

const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];

export function CategoryChart({ tripId }: { tripId: string }) {
  const { data: stats } = useTripStats(tripId);
  const { data: trip } = useTrip(tripId);

  const data = (stats?.by_category ?? []).map((c, i) => ({
    name: categoryLabel(c.category),
    total: c.total,
    fill: COLORS[i % COLORS.length]
  }));

  const config: ChartConfig = Object.fromEntries(data.map((d, i) => [d.name, { label: d.name, color: COLORS[i % COLORS.length] }]));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
          Spend by Category
        </CardTitle>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <EmptyState icon={PieChartIcon} title="No spending yet" className="border-0 py-8" />
        ) : (
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <ChartContainer config={config} className="aspect-square h-44 w-44">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                <Pie data={data} dataKey="total" nameKey="name" innerRadius={45} outerRadius={70} strokeWidth={2}>
                  {data.map((d, i) => (
                    <Cell key={i} fill={d.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="flex-1 space-y-1.5">
              {data.map((d) => (
                <div key={d.name} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: d.fill }} />
                    {d.name}
                  </span>
                  <span className="font-medium">{formatMoney(d.total, trip?.currency)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
