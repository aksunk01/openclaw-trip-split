import { useState } from 'react';
import { toast } from 'sonner';
import { Luggage, Plus } from 'lucide-react';
import { useDeleteTrip, useTrips } from '@/hooks/api/trips';
import type { Trip } from '@/lib/types';
import { TripCard } from '@/components/trips/TripCard';
import { EditTripDialog } from '@/components/trips/EditTripDialog';
import { ConfirmDeleteAlert } from '@/components/common/ConfirmDeleteAlert';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export function TripsPage({ onCreateTrip }: { onCreateTrip: () => void }) {
  const { data: trips, isLoading } = useTrips();
  const deleteTrip = useDeleteTrip();
  const [editTrip, setEditTrip] = useState<Trip | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Trip | null>(null);

  return (
    <div className="mx-auto max-w-5xl p-6 md:py-10">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Trips</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage your shared travel expenses</p>
        </div>
        <Button onClick={onCreateTrip}>
          <Plus className="size-4" /> New trip
        </Button>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      )}

      {!isLoading && trips?.length === 0 && (
        <EmptyState
          icon={Luggage}
          title="No trips yet"
          description="Create your first trip to start tracking shared expenses."
          action={
            <Button onClick={onCreateTrip} size="sm">
              <Plus className="size-4" /> New trip
            </Button>
          }
        />
      )}

      {!isLoading && trips && trips.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {trips.map((trip) => (
            <TripCard key={trip.id} trip={trip} onEdit={() => setEditTrip(trip)} onDelete={() => setDeleteTarget(trip)} />
          ))}
        </div>
      )}

      <EditTripDialog trip={editTrip} open={!!editTrip} onOpenChange={(v) => !v && setEditTrip(null)} />

      <ConfirmDeleteAlert
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.name}"?`}
        description="This permanently deletes the trip and all of its expenses, participants, and settlement history."
        loading={deleteTrip.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteTrip.mutateAsync(deleteTarget.id);
            toast.success('Trip deleted');
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Could not delete trip');
          } finally {
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
