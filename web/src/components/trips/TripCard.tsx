import { Link } from 'react-router-dom';
import { ArrowRight, MoreHorizontal, Pencil, Trash2, Users } from 'lucide-react';
import type { Trip } from '@/lib/types';
import { formatMoney } from '@/lib/format';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';

export function TripCard({
  trip,
  onEdit,
  onDelete
}: {
  trip: Trip;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <Card className="group relative gap-3 p-5">
      <div className="absolute top-3 right-3 opacity-0 transition-opacity group-hover:opacity-100 [@media(hover:none)]:opacity-100">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-7">
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onEdit}>
              <Pencil className="size-4" /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={onDelete}>
              <Trash2 className="size-4" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Link to={`/trips/${trip.id}/overview`} className="flex flex-col gap-4">
        <div className="flex items-center justify-between pr-8">
          <h3 className="truncate text-base font-semibold tracking-tight">{trip.name}</h3>
        </div>
        <div className="flex items-baseline justify-between">
          <div>
            <p className="text-2xl font-semibold tracking-tight">
              {formatMoney(trip.total_spent, trip.currency)}
            </p>
            <p className="text-xs text-muted-foreground">
              {trip.transaction_count} {trip.transaction_count === 1 ? 'expense' : 'expenses'}
            </p>
          </div>
          <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Users className="size-3.5" />
          <span>
            {trip.participant_count} {trip.participant_count === 1 ? 'participant' : 'participants'}
          </span>
        </div>
      </Link>
    </Card>
  );
}
