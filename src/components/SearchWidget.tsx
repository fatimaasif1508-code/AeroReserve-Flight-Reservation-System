import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeftRight, CalendarDays, MapPin, Search, Users } from 'lucide-react';
import { useAirports } from '@/hooks/useAirports';
import { todayStr } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { motion } from 'framer-motion';

export interface SearchParams {
  from: string; to: string; date: string; returnDate: string;
  passengers: number; cabinClass: string; tripType: 'one-way' | 'round-trip';
}

export function SearchWidget({ compact = false, initial }: { compact?: boolean; initial?: Partial<SearchParams> }) {
  const { airports } = useAirports();
  const navigate = useNavigate();
  const [tripType, setTripType] = useState<'one-way' | 'round-trip'>(initial?.tripType || 'one-way');
  const [from, setFrom] = useState(initial?.from || 'KHI');
  const [to, setTo] = useState(initial?.to || 'DXB');
  const [date, setDate] = useState(initial?.date || todayStr(1));
  const [returnDate, setReturnDate] = useState(initial?.returnDate || todayStr(4));
  const [passengers, setPassengers] = useState(initial?.passengers || 1);
  const [cabinClass, setCabinClass] = useState(initial?.cabinClass || 'economy');

  const swap = () => { setFrom(to); setTo(from); };

  const submit = () => {
    const q = new URLSearchParams({
      from, to, date, passengers: String(passengers), cabinClass, tripType,
      ...(tripType === 'round-trip' ? { returnDate } : {}),
    });
    navigate(`/search?${q.toString()}`);
  };

  const airportOptions = airports.map((a) => (
    <SelectItem key={a.code} value={a.code}>
      {a.city} ({a.code}) — {a.country}
    </SelectItem>
  ));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
      className={`glass w-full rounded-2xl p-4 shadow-2xl shadow-sky-500/10 sm:p-6 ${compact ? '' : 'max-w-4xl'}`}
    >
      <Tabs value={tripType} onValueChange={(v) => setTripType(v as any)}>
        <TabsList className="grid w-64 grid-cols-2">
          <TabsTrigger value="one-way">One-way</TabsTrigger>
          <TabsTrigger value="round-trip">Round-trip</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_1fr]">
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" /> From</Label>
          <Select value={from} onValueChange={setFrom}>
            <SelectTrigger className="h-12"><SelectValue placeholder="Departure city" /></SelectTrigger>
            <SelectContent>{airportOptions}</SelectContent>
          </Select>
        </div>
        <div className="hidden items-end pb-1 md:flex">
          <Button type="button" variant="outline" size="icon" className="h-10 w-10 rounded-full" onClick={swap} aria-label="Swap cities">
            <ArrowLeftRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" /> To</Label>
          <Select value={to} onValueChange={setTo}>
            <SelectTrigger className="h-12"><SelectValue placeholder="Destination city" /></SelectTrigger>
            <SelectContent>{airportOptions}</SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1 text-xs text-muted-foreground"><CalendarDays className="h-3 w-3" /> Departure</Label>
          <Input type="date" min={todayStr()} value={date} onChange={(e) => setDate(e.target.value)} className="h-12" />
        </div>
        {tripType === 'round-trip' && (
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1 text-xs text-muted-foreground"><CalendarDays className="h-3 w-3" /> Return</Label>
            <Input type="date" min={date} value={returnDate} onChange={(e) => setReturnDate(e.target.value)} className="h-12" />
          </div>
        )}
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1 text-xs text-muted-foreground"><Users className="h-3 w-3" /> Passengers</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-12 w-full justify-start font-normal">
                {passengers} passenger{passengers > 1 ? 's' : ''}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56">
              <div className="flex items-center justify-between">
                <span className="text-sm">Passengers</span>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setPassengers(Math.max(1, passengers - 1))}>-</Button>
                  <span className="w-6 text-center font-semibold">{passengers}</span>
                  <Button size="sm" variant="outline" onClick={() => setPassengers(Math.min(6, passengers + 1))}>+</Button>
                </div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Up to 6 passengers per booking.</p>
            </PopoverContent>
          </Popover>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Cabin class</Label>
          <Select value={cabinClass} onValueChange={setCabinClass}>
            <SelectTrigger className="h-12"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="economy">Economy</SelectItem>
              <SelectItem value="business">Business</SelectItem>
              <SelectItem value="first">First Class</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button
        onClick={submit}
        className="mt-4 h-12 w-full bg-gradient-to-r from-sky-500 to-indigo-500 text-base font-semibold text-white shadow-lg shadow-sky-500/25 hover:from-sky-600 hover:to-indigo-600"
      >
        <Search className="mr-2 h-4 w-4" /> Search flights
      </Button>
    </motion.div>
  );
}
