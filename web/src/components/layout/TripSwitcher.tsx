import { useEffect, useState } from 'react';
import { useMatch, useNavigate } from 'react-router-dom';
import { ChevronsUpDown, Luggage, Plus } from 'lucide-react';
import { useTrips } from '@/hooks/api/trips';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export function TripSwitcher({ onCreateTrip }: { onCreateTrip: () => void }) {
  const [open, setOpen] = useState(false);
  const { data: trips } = useTrips();
  const navigate = useNavigate();
  const match = useMatch('/trips/:tripId/*');
  const activeTrip = trips?.find((t) => String(t.id) === match?.params.tripId);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full justify-between" role="combobox">
          <span className="flex items-center gap-2 truncate">
            <Luggage className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{activeTrip?.name ?? 'Select a trip'}</span>
          </span>
          <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder="Search trips..." />
          <CommandList>
            <CommandEmpty>No trips found.</CommandEmpty>
            <CommandGroup heading="Trips">
              {trips?.map((trip) => (
                <CommandItem
                  key={trip.id}
                  value={trip.name}
                  onSelect={() => {
                    navigate(`/trips/${trip.id}/overview`);
                    setOpen(false);
                  }}
                >
                  {trip.name}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup>
              <CommandItem
                onSelect={() => {
                  setOpen(false);
                  onCreateTrip();
                }}
              >
                <Plus className="size-4" /> New trip
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
