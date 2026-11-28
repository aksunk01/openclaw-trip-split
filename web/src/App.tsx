import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { CreateTripDialog } from '@/components/trips/CreateTripDialog';
import { TripsPage } from '@/pages/TripsPage';
import { TripDetailPage } from '@/pages/TripDetailPage';

function App() {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <BrowserRouter>
      <SidebarProvider>
        <AppSidebar onCreateTrip={() => setCreateOpen(true)} />
        <SidebarInset>
          <div className="flex items-center gap-2 border-b px-4 py-2 md:hidden">
            <SidebarTrigger />
          </div>
          <Routes>
            <Route path="/" element={<TripsPage onCreateTrip={() => setCreateOpen(true)} />} />
            <Route path="/trips/:tripId/*" element={<TripDetailPage />} />
          </Routes>
        </SidebarInset>
      </SidebarProvider>
      <CreateTripDialog open={createOpen} onOpenChange={setCreateOpen} />
    </BrowserRouter>
  );
}

export default App;
