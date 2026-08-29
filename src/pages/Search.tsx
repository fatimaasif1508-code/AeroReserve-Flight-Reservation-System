import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router';
import { motion } from 'framer-motion';
import { Filter, GitCompareArrows, ArrowRight, Plane, X } from 'lucide-react';
import { toast } from 'sonner';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { SearchWidget } from '@/components/SearchWidget';
import { FlightCard } from '@/components/FlightCard';
import { WeatherCard } from '@/components/WeatherCard';
import { api } from '@/lib/api';
import type { FlightSummary, Weather } from '@/lib/api';
import { formatPKR, formatDuration, formatTime } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';

interface Filters {
  maxPrice: number; airlines: string[]; nonStopOnly: boolean;
  maxDuration: number; depSlots: string[];
}

const DEP_SLOTS = [
  { id: 'morning', label: 'Morning (6–12)', test: (h: number) => h >= 6 && h < 12 },
  { id: 'afternoon', label: 'Afternoon (12–18)', test: (h: number) => h >= 12 && h < 18 },
  { id: 'evening', label: 'Evening (18–24)', test: (h: number) => h >= 18 && h < 24 },
  { id: 'night', label: 'Night (0–6)', test: (h: number) => h < 6 },
];

function FlightList({
  flights, loading, selectedId, onSelect, compareList, onCompare,
}: {
  flights: FlightSummary[]; loading: boolean; selectedId?: string;
  onSelect: (f: FlightSummary) => void;
  compareList: FlightSummary[]; onCompare: (f: FlightSummary) => void;
}) {
  if (loading) {
    return <div className="space-y-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-44 w-full rounded-2xl" />)}</div>;
  }
  if (flights.length === 0) {
    return (
      <div className="glass flex flex-col items-center rounded-2xl py-16 text-center">
        <Plane className="mb-3 h-10 w-10 text-muted-foreground/40" />
        <p className="font-semibold">No flights match your filters</p>
        <p className="text-sm text-muted-foreground">Try adjusting the filters or choosing another date.</p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {flights.map((f) => (
        <FlightCard
          key={f.id} flight={f} selected={f.id === selectedId}
          onSelect={onSelect} compareMode
          comparing={compareList.some((c) => c.id === f.id)} onCompare={onCompare}
        />
      ))}
    </div>
  );
}

export default function Search() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const from = params.get('from') || 'KHI';
  const to = params.get('to') || 'DXB';
  const date = params.get('date') || new Date().toISOString().slice(0, 10);
  const returnDate = params.get('returnDate') || '';
  const passengers = Number(params.get('passengers') || 1);
  const cabinClass = params.get('cabinClass') || 'economy';
  const tripType = (params.get('tripType') || 'one-way') as 'one-way' | 'round-trip';

  const [outbound, setOutbound] = useState<FlightSummary[]>([]);
  const [returnFlights, setReturnFlights] = useState<FlightSummary[]>([]);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingReturn, setLoadingReturn] = useState(false);
  const [selectedOutbound, setSelectedOutbound] = useState<FlightSummary | null>(null);
  const [selectedReturn, setSelectedReturn] = useState<FlightSummary | null>(null);
  const [activeLeg, setActiveLeg] = useState<'outbound' | 'return'>('outbound');
  const [sort, setSort] = useState('price');
  const [filters, setFilters] = useState<Filters>({ maxPrice: 400000, airlines: [], nonStopOnly: false, maxDuration: 900, depSlots: [] });
  const [compareList, setCompareList] = useState<FlightSummary[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    setSelectedOutbound(null);
    api.get(`/flights/search?from=${from}&to=${to}&date=${date}&cabinClass=${cabinClass}`)
      .then((d) => { setOutbound(d.flights); setWeather(d.weather); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [from, to, date, cabinClass]);

  useEffect(() => {
    if (tripType !== 'round-trip' || !returnDate) return;
    setLoadingReturn(true);
    setSelectedReturn(null);
    api.get(`/flights/search?from=${to}&to=${from}&date=${returnDate}&cabinClass=${cabinClass}`)
      .then((d) => setReturnFlights(d.flights))
      .catch((e) => toast.error(e.message))
      .finally(() => setLoadingReturn(false));
  }, [tripType, returnDate, from, to, cabinClass]);

  const allAirlines = useMemo(() => [...new Set(outbound.map((f) => f.airline))], [outbound]);

  const applyFilters = (list: FlightSummary[]) => {
    let out = [...list];
    out = out.filter((f) => f.price <= filters.maxPrice && f.durationMin <= filters.maxDuration);
    if (filters.airlines.length) out = out.filter((f) => filters.airlines.includes(f.airline));
    if (filters.nonStopOnly) out = out.filter((f) => f.stops === 0);
    if (filters.depSlots.length) {
      out = out.filter((f) => {
        const h = new Date(f.departure).getHours();
        return filters.depSlots.some((slot) => DEP_SLOTS.find((s) => s.id === slot)?.test(h));
      });
    }
    out.sort((a, b) => {
      if (sort === 'price') return a.price - b.price;
      if (sort === 'duration') return a.durationMin - b.durationMin;
      if (sort === 'departure') return new Date(a.departure).getTime() - new Date(b.departure).getTime();
      return 0;
    });
    return out;
  };

  const filteredOutbound = useMemo(() => applyFilters(outbound), [outbound, filters, sort]);
  const filteredReturn = useMemo(() => applyFilters(returnFlights), [returnFlights, filters, sort]);

  const toggleCompare = (f: FlightSummary) => {
    setCompareList((prev) => {
      if (prev.some((c) => c.id === f.id)) return prev.filter((c) => c.id !== f.id);
      if (prev.length >= 3) { toast.error('You can compare up to 3 flights'); return prev; }
      return [...prev, f];
    });
  };

  const proceed = () => {
    if (!selectedOutbound) { toast.error('Please select a flight first'); return; }
    if (tripType === 'round-trip' && !selectedReturn) { toast.error('Please select your return flight'); return; }
    if (!user) {
      toast.info('Sign in to complete your booking');
      navigate(`/auth?redirect=/search`);
      // stash the search so the user can continue after login
      sessionStorage.setItem('pendingBooking', JSON.stringify({ flightId: selectedOutbound.id, returnFlightId: selectedReturn?.id, passengers, cabinClass }));
      return;
    }
    const q = new URLSearchParams({
      flightId: selectedOutbound.id,
      passengers: String(passengers),
      cabinClass,
      ...(selectedReturn ? { returnFlightId: selectedReturn.id } : {}),
    });
    navigate(`/booking?${q.toString()}`);
  };

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <h4 className="mb-3 text-sm font-semibold">Max price</h4>
        <Slider value={[filters.maxPrice]} min={10000} max={400000} step={5000} onValueChange={([v]) => setFilters({ ...filters, maxPrice: v })} />
        <p className="mt-1 text-xs text-muted-foreground">Up to {formatPKR(filters.maxPrice)}</p>
      </div>
      <div>
        <h4 className="mb-3 text-sm font-semibold">Max duration</h4>
        <Slider value={[filters.maxDuration]} min={60} max={900} step={30} onValueChange={([v]) => setFilters({ ...filters, maxDuration: v })} />
        <p className="mt-1 text-xs text-muted-foreground">Up to {formatDuration(filters.maxDuration)}</p>
      </div>
      <div>
        <h4 className="mb-2 text-sm font-semibold">Airlines</h4>
        <div className="space-y-2">
          {allAirlines.map((a) => (
            <label key={a} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={filters.airlines.includes(a)}
                onCheckedChange={(c) =>
                  setFilters({ ...filters, airlines: c ? [...filters.airlines, a] : filters.airlines.filter((x) => x !== a) })
                }
              />
              {a}
            </label>
          ))}
        </div>
      </div>
      <div>
        <h4 className="mb-2 text-sm font-semibold">Stops</h4>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={filters.nonStopOnly} onCheckedChange={(c) => setFilters({ ...filters, nonStopOnly: !!c })} />
          Non-stop only
        </label>
      </div>
      <div>
        <h4 className="mb-2 text-sm font-semibold">Departure time</h4>
        <div className="space-y-2">
          {DEP_SLOTS.map((s) => (
            <Label key={s.id} className="flex items-center gap-2 text-sm font-normal">
              <Checkbox
                checked={filters.depSlots.includes(s.id)}
                onCheckedChange={(c) =>
                  setFilters({ ...filters, depSlots: c ? [...filters.depSlots, s.id] : filters.depSlots.filter((x) => x !== s.id) })
                }
              />
              {s.label}
            </Label>
          ))}
        </div>
      </div>
    </div>
  );

  const totalPrice = (selectedOutbound?.price || 0) + (selectedReturn?.price || 0);

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-6">
        <SearchWidget compact initial={{ from, to, date, returnDate, passengers, cabinClass, tripType }} />

        <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Filters (desktop) */}
          <aside className="hidden lg:block">
            <div className="glass sticky top-20 rounded-2xl p-5">
              <h3 className="mb-4 flex items-center gap-2 font-semibold"><Filter className="h-4 w-4 text-sky-400" /> Filters</h3>
              {filterPanel}
            </div>
          </aside>

          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-lg font-bold">
                  {activeLeg === 'outbound' ? `${from} → ${to}` : `${to} → ${from} (return)`}
                </h1>
                <p className="text-xs text-muted-foreground">
                  {activeLeg === 'outbound' ? filteredOutbound.length : filteredReturn.length} flights · {passengers} passenger{passengers > 1 ? 's' : ''} · {cabinClass}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm" className="lg:hidden"><Filter className="mr-1 h-4 w-4" /> Filters</Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-72 overflow-y-auto">{filterPanel}</SheetContent>
                </Sheet>
                <Button variant="outline" size="sm" disabled={compareList.length < 2} onClick={() => setCompareOpen(true)}>
                  <GitCompareArrows className="mr-1 h-4 w-4" /> Compare ({compareList.length})
                </Button>
                <Select value={sort} onValueChange={setSort}>
                  <SelectTrigger className="h-9 w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="price">Cheapest first</SelectItem>
                    <SelectItem value="duration">Shortest first</SelectItem>
                    <SelectItem value="departure">Earliest first</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Leg tabs for round-trip */}
            {tripType === 'round-trip' && (
              <div className="mb-4 grid grid-cols-2 gap-2">
                <button
                  type="button" onClick={() => setActiveLeg('outbound')}
                  className={`rounded-xl border p-3 text-left text-sm transition-colors ${activeLeg === 'outbound' ? 'border-sky-400 bg-sky-500/10' : 'border-border/60 glass'}`}
                >
                  <p className="font-semibold">1. Outbound · {from} → {to}</p>
                  <p className="text-xs text-muted-foreground">{selectedOutbound ? `${selectedOutbound.flightNumber} · ${formatTime(selectedOutbound.departure)}` : 'Select a flight'}</p>
                </button>
                <button
                  type="button" onClick={() => setActiveLeg('return')}
                  className={`rounded-xl border p-3 text-left text-sm transition-colors ${activeLeg === 'return' ? 'border-sky-400 bg-sky-500/10' : 'border-border/60 glass'}`}
                >
                  <p className="font-semibold">2. Return · {to} → {from}</p>
                  <p className="text-xs text-muted-foreground">{selectedReturn ? `${selectedReturn.flightNumber} · ${formatTime(selectedReturn.departure)}` : 'Select a flight'}</p>
                </button>
              </div>
            )}

            {activeLeg === 'outbound' ? (
              <FlightList
                flights={filteredOutbound} loading={loading}
                selectedId={selectedOutbound?.id}
                onSelect={(f) => {
                  setSelectedOutbound(f);
                  if (tripType === 'round-trip') setActiveLeg('return');
                }}
                compareList={compareList} onCompare={toggleCompare}
              />
            ) : (
              <FlightList
                flights={filteredReturn} loading={loadingReturn}
                selectedId={selectedReturn?.id}
                onSelect={setSelectedReturn}
                compareList={compareList} onCompare={toggleCompare}
              />
            )}
          </div>
        </div>
      </div>

      {/* Sticky booking bar */}
      {selectedOutbound && (
        <motion.div initial={{ y: 80 }} animate={{ y: 0 }} className="sticky bottom-0 z-40 border-t border-border/60 glass">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="text-sm">
              <p className="font-semibold">
                {selectedOutbound.flightNumber}{selectedReturn ? ` + ${selectedReturn.flightNumber}` : ''}
              </p>
              <p className="text-xs text-muted-foreground">
                {passengers} passenger{passengers > 1 ? 's' : ''} · est. total <span className="font-semibold text-sky-400">{formatPKR(totalPrice * passengers)}</span> before taxes
              </p>
            </div>
            <Button className="bg-sky-500 text-white hover:bg-sky-600" onClick={proceed}>
              Continue to seats <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </motion.div>
      )}

      {/* Compare dialog */}
      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader><DialogTitle>Flight comparison</DialogTitle></DialogHeader>
          <div className="grid gap-4 overflow-x-auto sm:grid-cols-3">
            {compareList.map((f) => (
              <div key={f.id} className="glass relative rounded-2xl p-4">
                <Button variant="ghost" size="icon" className="absolute right-2 top-2 h-6 w-6" onClick={() => toggleCompare(f)}>
                  <X className="h-3 w-3" />
                </Button>
                <p className="font-semibold">{f.airline}</p>
                <p className="text-xs text-muted-foreground">{f.flightNumber}</p>
                <div className="mt-3 space-y-2 text-sm">
                  <p className="text-2xl font-bold text-sky-400">{formatPKR(f.price)}</p>
                  <p>🕐 {formatTime(f.departure)} → {formatTime(f.arrival)}</p>
                  <p>⏱️ {formatDuration(f.durationMin)} · {f.stops === 0 ? 'Non-stop' : `1 stop`}</p>
                  <p>✈️ {f.aircraft}</p>
                  <p>💺 {f.seatsRemaining} seats left</p>
                  <p className="text-xs text-muted-foreground">{f.amenities.join(' · ') || 'Basic fare'}</p>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <div className="mx-auto max-w-7xl px-4 pb-8">
        {weather && <div className="mt-6 max-w-sm"><WeatherCard weather={weather} /></div>}
      </div>
      <Footer />
    </div>
  );
}
