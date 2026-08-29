import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Radar, Search, RefreshCcw } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { StatusBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import type { FlightSummary } from '@/lib/api';
import { formatTime } from '@/lib/format';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export default function FlightStatus() {
  const [flights, setFlights] = useState<FlightSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const load = async () => {
    try {
      const d = await api.get('/flights/status-board');
      setFlights(d.flights);
      setLastUpdated(new Date());
    } catch { /* ignore */ } finally { setLoading(false); }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, []);

  const filtered = useMemo(() => {
    if (!q.trim()) return flights;
    const s = q.toLowerCase();
    return flights.filter((f) =>
      f.flightNumber.toLowerCase().includes(s) || f.fromCity.toLowerCase().includes(s) || f.toCity.toLowerCase().includes(s)
    );
  }, [flights, q]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const f of flights) c[f.status] = (c[f.status] || 0) + 1;
    return c;
  }, [flights]);

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold"><Radar className="h-6 w-6 text-sky-400" /> Live flight status</h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
              <span className="relative flex h-2 w-2"><span className="absolute h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative h-2 w-2 rounded-full bg-emerald-400" /></span>
              Auto-refreshes every 15s · updated {lastUpdated.toLocaleTimeString()}
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search flight # or city…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>

        {/* Status summary chips */}
        <div className="mt-5 flex flex-wrap gap-2">
          {Object.entries(counts).map(([status, n]) => (
            <div key={status} className="glass flex items-center gap-2 rounded-full px-3 py-1.5">
              <StatusBadge status={status} />
              <span className="text-sm font-bold">{n}</span>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((f, i) => (
              <motion.div
                key={f.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.5) }}
                className={`glass rounded-2xl p-4 ${f.status === 'boarding' ? 'ring-1 ring-sky-400/50' : f.status === 'delayed' ? 'ring-1 ring-amber-400/50' : f.status === 'cancelled' ? 'opacity-70 ring-1 ring-rose-400/50' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold">{f.flightNumber}</p>
                    <p className="text-xs text-muted-foreground">{f.airline}</p>
                  </div>
                  <StatusBadge status={f.status} delayMin={f.delayMin} pulse />
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="text-lg font-bold">{f.from}</p>
                    <p className="text-[11px] text-muted-foreground">{formatTime(f.departure)}</p>
                  </div>
                  <div className="relative mx-2 flex-1">
                    <div className="h-px w-full bg-border" />
                    <motion.span
                      className="absolute top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-sky-400"
                      animate={{ left: f.status === 'landed' ? '95%' : f.status === 'departed' ? '60%' : f.status === 'boarding' ? '15%' : '5%' }}
                      transition={{ duration: 1 }}
                    />
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold">{f.to}</p>
                    <p className="text-[11px] text-muted-foreground">{formatTime(f.arrival)}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2 text-xs text-muted-foreground">
                  <span>{f.fromCity} → {f.toCity}</span>
                  <span className="flex items-center gap-1"><RefreshCcw className="h-3 w-3" /> Gate {f.gate} · {f.terminal}</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
        {!loading && filtered.length === 0 && (
          <p className="mt-16 text-center text-muted-foreground">No flights match "{q}" today.</p>
        )}
      </div>
      <Footer />
    </div>
  );
}
