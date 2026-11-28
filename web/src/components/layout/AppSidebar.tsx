import { NavLink, useMatch } from 'react-router-dom';
import { ArrowLeftRight, LayoutDashboard, Receipt, Scale, Wallet } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem
} from '@/components/ui/sidebar';
import { TripSwitcher } from './TripSwitcher';
import { ThemeToggle } from './ThemeToggle';

const tripNav = [
  { to: 'overview', label: 'Overview', icon: LayoutDashboard },
  { to: 'expenses', label: 'Expenses', icon: Receipt },
  { to: 'balances', label: 'Balances', icon: Scale },
  { to: 'settle', label: 'Settle Up', icon: ArrowLeftRight }
];

export function AppSidebar({ onCreateTrip }: { onCreateTrip: () => void }) {
  const match = useMatch('/trips/:tripId/*');
  const tripId = match?.params.tripId;

  return (
    <Sidebar>
      <SidebarHeader className="gap-3 p-3">
        <div className="flex items-center gap-2 px-1 pt-1">
          <div className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Wallet className="size-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight">TripSplit</span>
        </div>
        <TripSwitcher onCreateTrip={onCreateTrip} />
      </SidebarHeader>
      <SidebarContent>
        {tripId && (
          <SidebarGroup>
            <SidebarGroupLabel>This trip</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {tripNav.map((item) => (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton asChild>
                      <NavLink
                        to={`/trips/${tripId}/${item.to}`}
                        className={({ isActive }) => (isActive ? 'bg-sidebar-accent text-sidebar-accent-foreground' : '')}
                      >
                        <item.icon />
                        <span>{item.label}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter className="flex-row items-center justify-between px-3">
        <span className="text-xs text-muted-foreground">Local-first &amp; private</span>
        <ThemeToggle />
      </SidebarFooter>
    </Sidebar>
  );
}
