import { NavLink, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { useTrip } from '@/hooks/api/trips';
import { ParticipantsPanel } from '@/components/participants/ParticipantsPanel';
import { BalancesPanel } from '@/components/balances/BalancesPanel';
import { TransactionTable } from '@/components/transactions/TransactionTable';
import { SettleUpView } from '@/components/settle/SettleUpView';
import { StatsRow } from '@/components/stats/StatsRow';
import { CategoryChart } from '@/components/stats/CategoryChart';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';

function OverviewTab({ tripId }: { tripId: string }) {
  return (
    <div className="space-y-6">
      <StatsRow tripId={tripId} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ParticipantsPanel tripId={tripId} />
        <CategoryChart tripId={tripId} />
      </div>
    </div>
  );
}

export function TripDetailPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const { data: trip, isLoading } = useTrip(tripId!);
  const location = useLocation();

  if (!tripId) return null;

  const tabs = [
    { to: 'overview', label: 'Overview' },
    { to: 'expenses', label: 'Expenses' },
    { to: 'balances', label: 'Balances' },
    { to: 'settle', label: 'Settle Up' }
  ];

  return (
    <div className="mx-auto max-w-5xl p-6 md:py-10">
      {isLoading ? (
        <Skeleton className="mb-6 h-9 w-56" />
      ) : (
        <h1 className="mb-6 text-2xl font-semibold tracking-tight">{trip?.name}</h1>
      )}

      <Tabs value={location.pathname.split('/').pop()} className="mb-6">
        <TabsList>
          {tabs.map((t) => (
            <TabsTrigger key={t.to} value={t.to} asChild>
              <NavLink to={`/trips/${tripId}/${t.to}`}>{t.label}</NavLink>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Routes>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<OverviewTab tripId={tripId} />} />
        <Route path="expenses" element={<TransactionTable tripId={tripId} />} />
        <Route path="balances" element={<BalancesPanel tripId={tripId} />} />
        <Route path="settle" element={<SettleUpView tripId={tripId} />} />
      </Routes>
    </div>
  );
}
