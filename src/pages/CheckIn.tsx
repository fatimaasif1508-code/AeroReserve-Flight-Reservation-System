import { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'framer-motion';
import { TicketCheck, Search, PlaneTakeoff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { BoardingPass } from '@/components/BoardingPass';
import { StatusBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import type { Booking } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { formatDateTime } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function CheckIn() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [pnr, setPnr] = useState('');
  const [booking, setBooking] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);

  const lookup = async () => {
    if (!pnr.trim()) return;
    setBusy(true);
    setBooking(null);
    try {
      const d = await api.get(`/bookings/${pnr.trim().toUpperCase()}`);
      setBooking(d.booking);
    } catch (e: any) {
      toast.error(e.message);
    } finally { setBusy(false); }
  };

  const doCheckIn = async () => {
    if (!booking) return;
    setCheckingIn(true);
    try {
      const d = await api.post(`/bookings/${booking.pnr}/checkin`);
      setBooking(d.booking);
      toast.success('Check-in complete — boarding passes are ready!');
    } catch (e: any) {
      toast.error(e.message);
    } finally { setCheckingIn(false); }
  };

  if (!user) {
    return (
      <div className="min-h-screen"><Navbar />
        <div className="mx-auto flex max-w-md flex-col items-center px-4 py-32 text-center">
          <TicketCheck className="mb-4 h-10 w-10 text-sky-400" />
          <h1 className="text-xl font-bold">Sign in to check in</h1>
          <p className="mt-1 text-sm text-muted-foreground">Online check-in requires your AeroReserve account.</p>
          <Button className="mt-6 bg-sky-500 text-white" onClick={() => navigate('/auth')}>Sign in</Button>
        </div>
      </div>
    );
  }

  const hoursToDeparture = booking ? (new Date(booking.flight.departure).getTime() - Date.now()) / 3600000 : 0;

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="mx-auto max-w-3xl px-4 py-10">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="flex items-center gap-2 text-2xl font-bold"><PlaneTakeoff className="h-6 w-6 text-sky-400" /> Online check-in</h1>
          <p className="mt-1 text-sm text-muted-foreground">Check in opens 48 hours before departure. Enter your 6-character booking reference (PNR).</p>

          <div className="glass mt-6 rounded-2xl p-5">
            <Label>Booking reference (PNR)</Label>
            <div className="mt-1.5 flex gap-2">
              <Input
                value={pnr} onChange={(e) => setPnr(e.target.value.toUpperCase())} maxLength={6}
                placeholder="e.g. X7K2PQ" className="h-12 text-lg font-bold tracking-[0.4em] uppercase"
                onKeyDown={(e) => e.key === 'Enter' && lookup()}
              />
              <Button className="h-12 bg-sky-500 text-white hover:bg-sky-600" onClick={lookup} disabled={busy || pnr.length !== 6}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Find your PNR in My Trips or your booking confirmation.</p>
          </div>

          {booking && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-6 space-y-5">
              <div className="glass rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold">{booking.flight.fromCity} → {booking.flight.toCity}</p>
                    <p className="text-sm text-muted-foreground">
                      {booking.flight.flightNumber} · {formatDateTime(booking.flight.departure)} · Gate {booking.flight.gate} · Terminal {booking.flight.terminal}
                    </p>
                    <p className="mt-1 text-sm">
                      {booking.passengers.map((p) => `${p.firstName} ${p.lastName} (${p.seat})`).join(', ')}
                    </p>
                  </div>
                  <StatusBadge status={booking.flight.status} delayMin={booking.flight.delayMin} />
                </div>

                {!booking.checkedIn && booking.status === 'confirmed' && (
                  <div className="mt-4">
                    {hoursToDeparture > 48 ? (
                      <p className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-400">
                        Check-in opens 48 hours before departure ({Math.floor(hoursToDeparture)}h to go). Come back later!
                      </p>
                    ) : booking.flight.status === 'cancelled' ? (
                      <p className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-400">This flight was cancelled. Please check My Trips for refund options.</p>
                    ) : (
                      <Button className="bg-emerald-500 text-white hover:bg-emerald-600" onClick={doCheckIn} disabled={checkingIn}>
                        {checkingIn ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <TicketCheck className="mr-2 h-4 w-4" />}
                        Check in all {booking.passengers.length} passenger{booking.passengers.length > 1 ? 's' : ''}
                      </Button>
                    )}
                  </div>
                )}
                {booking.checkedIn && (
                  <p className="mt-4 rounded-lg bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-400">
                    ✓ Checked in {booking.checkedInAt ? `on ${formatDateTime(booking.checkedInAt)}` : ''} — your boarding passes are below.
                  </p>
                )}
              </div>

              {booking.checkedIn && booking.passengers.map((p, i) => (
                <BoardingPass key={i} booking={booking} passenger={p} />
              ))}
            </motion.div>
          )}
        </motion.div>
      </div>
      <Footer />
    </div>
  );
}
