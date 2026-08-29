import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from 'react-router';
import { motion } from 'framer-motion';
import { Radar, BadgeCheck, DoorOpen, Users, Plane, CheckCircle2, Loader2, ScanLine } from 'lucide-react';
import { toast } from 'sonner';
import { Navbar } from '@/components/layout/Navbar';
import { StatusBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import type { FlightSummary } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { formatTime } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

interface ManifestPax {
  pnr: string; name: string; seat: string; seatClass: string; passport: string;
  checkedIn: boolean; boarded: boolean; verified: boolean; boardingGroup?: string; bookedBy: string;
}

const FLIGHT_STATUSES = ['scheduled', 'on-time', 'boarding', 'delayed', 'departed', 'landed', 'cancelled'];

export default function Staff() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [flights, setFlights] = useState<FlightSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<FlightSummary | null>(null);
  const [manifest, setManifest] = useState<ManifestPax[]>([]);
  const [loadingManifest, setLoadingManifest] = useState(false);
  const [scanPnr, setScanPnr] = useState('');
  const [scanSeat, setScanSeat] = useState('');
  const [selectedDate, setSelectedDate] = useState("");
  const [busy, setBusy] = useState(false);

  const isStaff = user?.role === 'staff' || user?.role === 'admin';
console.log("User:", user);
console.log("Role:", user?.role);
console.log("isStaff:", isStaff);
console.log("Loading:", authLoading);
  const loadFlights = useCallback(async () => {

  try {

    setLoading(true);

    const url = selectedDate
      ? `/staff/flights?date=${selectedDate}`
      : "/staff/flights";

    const d = await api.get(url);

console.log("API Response:", d);
console.log("Flights received:", d.flights?.length);

setFlights(d.flights || []);

  } catch (e: any) {

    toast.error(e.message);

  } finally {

    setLoading(false);

  }

}, [selectedDate]);
  const loadManifest = useCallback(async (f: FlightSummary) => {
    setLoadingManifest(true);
    try {
      const d = await api.get(`/staff/flight/${f.id}/manifest`);
      setManifest(d.passengers);
    } catch (e: any) { toast.error(e.message); } finally { setLoadingManifest(false); }
  }, []);

  useEffect(() => {

    if (authLoading) return;

    if (!isStaff) {

        navigate(user ? "/dashboard" : "/auth");

        return;

    }

    loadFlights();

    const t = setInterval(loadFlights, 30000);

    return () => clearInterval(t);

}, [authLoading, isStaff, loadFlights]);useEffect(() => { if (selected) loadManifest(selected); }, [selected]);

  const verify = async (pnr: string, seat: string) => {
    setBusy(true);
    try {
      const d = await api.post('/staff/verify', { pnr, seat });
      toast.success(`Verified ${d.passenger.name} (seat ${seat})`);
      if (selected) loadManifest(selected);
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const board = async (pnr: string, seat: string) => {
    setBusy(true);
    try {
      await api.post('/staff/board', { pnr, seat });
      toast.success(`Seat ${seat} boarded`);
      if (selected) loadManifest(selected);
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const updateStatus = async (status: string) => {
    if (!selected) return;
    try {
      await api.put(`/admin/flights/${selected.id}`, { status });
      toast.success(`Flight ${selected.flightNumber} → ${status}. Passengers notified.`);
      setSelected({ ...selected, status: status as any });
      loadFlights();
    } catch (e: any) { toast.error(e.message); }
  };

  const groups = useMemo(() => {
    const g: Record<string, ManifestPax[]> = {};
    for (const p of manifest) {
      const key = p.boardingGroup || '—';
      if (!g[key]) g[key] = [];
      g[key].push(p);
    }
    return Object.entries(g).sort(([a], [b]) => a.localeCompare(b));
  }, [manifest]);
console.log("Loading:", loading);
console.log("Flights state:", flights.length);
console.log(JSON.stringify(flights[0], null, 2));
  const stats = useMemo(() => ({
  total: manifest.length,
  checkedIn: manifest.filter((p) => p.checkedIn).length,
  verified: manifest.filter((p) => p.verified).length,
  boarded: manifest.filter((p) => p.boarded).length,
}), [manifest]);

console.log("Flights state:", flights.length);
console.log(flights);

if (authLoading) {
  return (
    <div className="p-10 text-center">
      Loading...
    </div>
  );
}

if (!isStaff) {
  return (
    <div className="p-10 text-center">
      Not Staff
    </div>
  );
}

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="flex items-center gap-2 text-2xl font-bold"><Radar className="h-6 w-6 text-sky-400" /> Staff operations</h1>
        <p className="text-sm text-muted-foreground">Passenger verification, boarding management and flight updates.</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
          {/* Today's flights */}
          <div>
            <div className="mb-3">

  <h2 className="flex items-center gap-2 font-semibold">

    <Plane className="h-4 w-4 text-sky-400" />

    Flights ({flights.length})

  </h2>

  <div className="mt-3 flex items-center gap-2">

    <Input
      type="date"
      value={selectedDate}
      onChange={(e) => setSelectedDate(e.target.value)}
      className="w-48"
    />

    <Button
      variant="outline"
      onClick={() => setSelectedDate("")}
    >
      Show Upcoming
    </Button>

  </div>

</div>
            <div className="space-y-2">
  {loading && [1, 2, 3].map((i) => (
    <Skeleton key={i} className="h-20 rounded-xl" />
  ))}

  {!loading &&
    flights.map((f) => (
      <button
        key={f.id}
        type="button"
        onClick={() => setSelected(f)}
        className={`glass w-full rounded-xl p-3 text-left transition-colors ${
          selected?.id === f.id
            ? "ring-2 ring-sky-400"
            : "hover:border-sky-400/40"
        }`}
      >
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold">
            {f.flightNumber} · {f.from} → {f.to}
          </p>

          <StatusBadge
            status={f.status}
            delayMin={f.delayMin}
          />
        </div>

        <p className="mt-1 text-xs text-muted-foreground">
          {formatTime(f.departure)}
          {" · "}
          Gate {f.gate}
          {" · "}
          {f.seatsRemaining}/{f.totalSeats} seats free
        </p>
      </button>
    ))}
</div>
          </div>

          {/* Flight detail / manifest */}
          <div>
            {!selected ? (
              <div className="glass flex h-64 flex-col items-center justify-center rounded-2xl text-muted-foreground">
                <DoorOpen className="mb-2 h-8 w-8 opacity-40" />
                Select a flight to manage boarding
              </div>
            ) : (
              <motion.div key={selected.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                <div className="glass rounded-2xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold">{selected.flightNumber} · {selected.from} → {selected.to}</h2>
                      <p className="text-xs text-muted-foreground">{formatTime(selected.departure)} · Gate {selected.gate} · {selected.aircraft}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={selected.status} delayMin={selected.delayMin} />
                      <Select value={selected.status} onValueChange={updateStatus}>
                        <SelectTrigger className="h-8 w-36"><SelectValue placeholder="Update status" /></SelectTrigger>
                        <SelectContent>{FLIGHT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                    {[
                      { label: 'Booked', value: stats.total },
                      { label: 'Checked in', value: stats.checkedIn },
                      { label: 'Verified', value: stats.verified },
                      { label: 'Boarded', value: stats.boarded },
                    ].map((s) => (
                      <div key={s.label} className="rounded-xl bg-secondary/60 p-2">
                        <p className="text-lg font-bold">{s.value}</p>
                        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{s.label}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Scan / verify */}
                <div className="glass rounded-2xl p-5">
                  <h3 className="mb-3 flex items-center gap-2 font-semibold"><ScanLine className="h-4 w-4 text-sky-400" /> Scan boarding pass / verify passenger</h3>
                  <div className="flex flex-wrap gap-2">
                    <Input placeholder="PNR" value={scanPnr} onChange={(e) => setScanPnr(e.target.value.toUpperCase())} maxLength={6} className="w-32 uppercase" />
                    <Input placeholder="Seat e.g. 12A" value={scanSeat} onChange={(e) => setScanSeat(e.target.value.toUpperCase())} className="w-28 uppercase" />
                    <Button variant="outline" disabled={scanPnr.length !== 6 || !scanSeat || busy} onClick={() => verify(scanPnr, scanSeat)}>
                      <BadgeCheck className="mr-1 h-4 w-4" /> Verify
                    </Button>
                    <Button className="bg-emerald-500 text-white hover:bg-emerald-600" disabled={scanPnr.length !== 6 || !scanSeat || busy} onClick={() => board(scanPnr, scanSeat)}>
                      {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-1 h-4 w-4" />} Board
                    </Button>
                  </div>
                </div>

                {/* Manifest */}
                <div className="glass rounded-2xl p-5">
                  <h3 className="mb-3 flex items-center gap-2 font-semibold"><Users className="h-4 w-4 text-sky-400" /> Passenger manifest</h3>
                  {loadingManifest ? (
                    <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 rounded-lg" />)}</div>
                  ) : manifest.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No active bookings on this flight yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-sm">
                        <thead className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                          <tr><th className="p-2">Seat</th><th className="p-2">Passenger</th><th className="p-2">PNR</th><th className="p-2">Group</th><th className="p-2">Check-in</th><th className="p-2">Verified</th><th className="p-2">Boarded</th><th className="p-2 text-right">Actions</th></tr>
                        </thead>
                        <tbody>
                          {manifest.map((p, i) => (
                            <tr key={`${p.pnr}-${p.seat}-${i}`} className="border-b border-border/40 last:border-0">
                              <td className="p-2 font-bold text-sky-400">{p.seat}</td>
                              <td className="p-2">{p.name}<p className="text-[10px] text-muted-foreground">{p.passport}</p></td>
                              <td className="p-2 font-mono text-xs">{p.pnr}</td>
                              <td className="p-2">{p.boardingGroup || '—'}</td>
                              <td className="p-2">{p.checkedIn ? '✓' : '—'}</td>
                              <td className="p-2">{p.verified ? <BadgeCheck className="h-4 w-4 text-emerald-400" /> : '—'}</td>
                              <td className="p-2">{p.boarded ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : '—'}</td>
                              <td className="p-2">
                                <div className="flex justify-end gap-1">
                                  {!p.verified && <Button size="sm" variant="ghost" className="h-7 text-xs" disabled={busy} onClick={() => verify(p.pnr, p.seat)}>Verify</Button>}
                                  {p.checkedIn && !p.boarded && <Button size="sm" variant="ghost" className="h-7 text-xs text-emerald-400" disabled={busy} onClick={() => board(p.pnr, p.seat)}>Board</Button>}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Boarding queue by group */}
                {groups.length > 0 && (
                  <div className="glass rounded-2xl p-5">
                    <h3 className="mb-3 font-semibold">Boarding queue</h3>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {groups.map(([group, pax]) => (
                        <div key={group} className="rounded-xl border border-border/60 p-3">
                          <p className="mb-2 text-sm font-bold">Group {group} <span className="text-xs font-normal text-muted-foreground">({pax.filter((p) => p.boarded).length}/{pax.length} boarded)</span></p>
                          <div className="space-y-1">
                            {pax.slice(0, 8).map((p, i) => (
                              <div key={i} className={`flex justify-between rounded-lg px-2 py-1 text-xs ${p.boarded ? 'bg-emerald-500/10 text-emerald-400' : 'bg-secondary/60'}`}>
                                <span>{p.seat}</span><span className="truncate pl-2">{p.name}</span>
                              </div>
                            ))}
                            {pax.length > 8 && <p className="text-[10px] text-muted-foreground">+{pax.length - 8} more</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
