import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'framer-motion';
import {
  Plane, Armchair, QrCode, TrendingUp, ShieldCheck, BellRing, LineChart, Globe2,
  ArrowRight, TicketCheck, CloudSun, Sparkles,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { SearchWidget } from '@/components/SearchWidget';
import { StatusBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import type { FlightSummary } from '@/lib/api';
import { formatTime, formatPKR } from '@/lib/format';
import { Button } from '@/components/ui/button';

const DESTINATIONS = [
  { city: 'Dubai', code: 'DXB', from: 'KHI', price: 58000, emoji: '🏙️', blurb: 'Skyline, shopping & desert safaris' },
  { city: 'Istanbul', code: 'IST', from: 'ISB', price: 118000, emoji: '🕌', blurb: 'Where two continents meet' },
  { city: 'London', code: 'LHR', from: 'LHE', price: 185000, emoji: '🎡', blurb: 'The classic European getaway' },
  { city: 'Jeddah', code: 'JED', from: 'KHI', price: 88000, emoji: '🕋', blurb: 'Gateway for Umrah pilgrims' },
  { city: 'Bangkok', code: 'BKK', from: 'KHI', price: 92000, emoji: '🏝️', blurb: 'Street food & tropical beaches' },
  { city: 'New York', code: 'JFK', from: 'LHE', price: 312000, emoji: '🗽', blurb: 'The city that never sleeps' },
];

const FEATURES = [
  { icon: Armchair, title: 'Interactive seat maps', desc: 'Pick window, aisle or exit-row seats from a live aircraft map with per-seat pricing.' },
  { icon: QrCode, title: 'QR boarding passes', desc: 'Check in online and download a digital boarding pass with a scannable QR code.' },
  { icon: TrendingUp, title: 'Dynamic pricing', desc: 'Fares respond to demand, seat availability and how close you book to departure.' },
  { icon: BellRing, title: 'Real-time alerts', desc: 'Gate changes, delays and cancellations land instantly in your notification feed.' },
  { icon: LineChart, title: 'Ops analytics', desc: 'Admins get revenue charts, booking trends, popular routes and occupancy rates.' },
  { icon: ShieldCheck, title: 'Refund workflow', desc: 'Cancel a ticket, track your refund status, and receive credit in your wallet.' },
];

export default function Home() {
  const navigate = useNavigate();
  const [board, setBoard] = useState<FlightSummary[]>([]);

  useEffect(() => {
    const load = () => api.get('/flights/status-board').then((d) => setBoard(d.flights.slice(0, 8))).catch(() => {});
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  const go = (from: string, to: string) => {
    const d = new Date(); d.setDate(d.getDate() + 1);
    navigate(`/search?from=${from}&to=${to}&date=${d.toISOString().slice(0, 10)}&passengers=1&cabinClass=economy&tripType=one-way`);
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Hero */}
      <section className="hero-sky relative overflow-hidden">
        <motion.div
          aria-hidden
          initial={{ x: -120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 1.4, ease: 'easeOut' }}
          className="pointer-events-none absolute right-[8%] top-16 hidden lg:block"
        >
          <Plane className="h-40 w-40 rotate-12 text-sky-400/25" strokeWidth={1} />
        </motion.div>
        <div className="mx-auto flex max-w-7xl flex-col items-center px-4 pb-20 pt-16 text-center sm:pt-24">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-4 inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-4 py-1.5 text-xs font-medium text-sky-400">
            <Sparkles className="h-3.5 w-3.5" /> Smart Airline Reservation & Flight Management Platform
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            Book flights the <span className="text-gradient">modern</span> way
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-4 max-w-xl text-muted-foreground sm:text-lg">
            Search 4,000+ flights, pick your exact seat, pay in seconds, and check in online with a QR boarding pass.
          </motion.p>
          <div className="mt-10 flex w-full justify-center">
            <SearchWidget />
          </div>
        </div>
      </section>

      {/* Live departures ticker */}
      <section className="border-y border-border/60 bg-card/40 py-4">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            <span className="relative flex h-2 w-2"><span className="absolute h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative h-2 w-2 rounded-full bg-emerald-400" /></span>
            Live departures today
            <Button variant="link" size="sm" className="ml-auto h-auto p-0 text-xs text-sky-400" onClick={() => navigate('/flight-status')}>
              View full board <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {board.length === 0 && <p className="text-sm text-muted-foreground">Loading live board…</p>}
            {board.map((f) => (
              <div key={f.id} className="glass flex min-w-[220px] items-center justify-between gap-3 rounded-xl px-3 py-2">
                <div>
                  <p className="text-sm font-semibold">{f.fromCity} → {f.toCity}</p>
                  <p className="text-[11px] text-muted-foreground">{f.flightNumber} · {formatTime(f.departure)} · Gate {f.gate}</p>
                </div>
                <StatusBadge status={f.status} delayMin={f.delayMin} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular destinations */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Trending destinations</h2>
            <p className="mt-1 text-sm text-muted-foreground">Hand-picked routes with the best dynamic fares this week.</p>
          </div>
          <Globe2 className="hidden h-8 w-8 text-sky-400/50 sm:block" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DESTINATIONS.map((d, i) => (
            <motion.button
              key={d.code} type="button" onClick={() => go(d.from, d.code)}
              initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
              className="glass group relative overflow-hidden rounded-2xl p-5 text-left transition-transform hover:-translate-y-1"
            >
              <div className="absolute -right-4 -top-4 text-7xl opacity-20 transition-opacity group-hover:opacity-40">{d.emoji}</div>
              <p className="text-lg font-bold">{d.city}</p>
              <p className="text-xs text-muted-foreground">{d.blurb}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-sky-400">from {formatPKR(d.price)}</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground transition-colors group-hover:text-sky-400">
                  Book now <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-border/60 bg-card/30 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="text-center text-2xl font-bold sm:text-3xl">Everything a modern airline needs</h2>
          <p className="mx-auto mt-2 max-w-xl text-center text-sm text-muted-foreground">
            AeroReserve covers the full journey — search, booking, payment, check-in, boarding, refunds and airline operations.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
                className="glass rounded-2xl p-5"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/20 to-indigo-500/20 text-sky-400">
                  <f.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="glass relative overflow-hidden rounded-3xl p-8 text-center sm:p-12">
          <TicketCheck className="mx-auto h-10 w-10 text-sky-400" />
          <h2 className="mt-4 text-2xl font-bold sm:text-3xl">Ready for takeoff?</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Create a free account to earn loyalty points on every booking and unlock Gold & Platinum discounts.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button className="bg-sky-500 text-white hover:bg-sky-600" onClick={() => navigate('/auth?mode=register')}>Create account</Button>
            <Button variant="outline" onClick={() => navigate('/search')}>
              <CloudSun className="mr-2 h-4 w-4" /> Explore flights
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
