import { Plane, Wifi, UtensilsCrossed, Tv, Zap, Armchair, Crown, GitCompareArrows } from 'lucide-react';
import type { FlightSummary } from '@/lib/api';
import { formatPKR, formatTime, formatDuration, formatDate } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';

const AMENITY_ICONS: Record<string, any> = {
  WiFi: Wifi, 'In-flight meals': UtensilsCrossed, Entertainment: Tv,
  'USB power': Zap, 'Extra legroom': Armchair, 'Priority boarding': Crown,
};

export function FlightCard({
  flight, onSelect, selected, selectable = true, compareMode = false, onCompare, comparing = false,
}: {
  flight: FlightSummary;
  onSelect?: (f: FlightSummary) => void;
  selected?: boolean;
  selectable?: boolean;
  compareMode?: boolean;
  onCompare?: (f: FlightSummary) => void;
  comparing?: boolean;
}) {
  const lowSeats = flight.seatsRemaining < Math.max(10, flight.totalSeats * 0.12);
  return (
    <motion.div
      layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className={`glass rounded-2xl p-4 transition-shadow hover:shadow-xl hover:shadow-sky-500/10 sm:p-5 ${
        selected ? 'ring-2 ring-sky-400' : ''
      } ${comparing ? 'ring-2 ring-indigo-400' : ''}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/20 to-indigo-500/20 text-sky-400">
            <Plane className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold">{flight.airline}</p>
            <p className="text-xs text-muted-foreground">{flight.flightNumber} · {flight.aircraft}</p>
          </div>
        </div>
        <StatusBadge status={flight.status} delayMin={flight.delayMin} pulse />
      </div>

      <div className="mt-4 flex items-center gap-2 sm:gap-4">
        <div className="w-20">
          <p className="text-xl font-bold sm:text-2xl">{formatTime(flight.departure)}</p>
          <p className="text-xs text-muted-foreground">{flight.from} · {formatDate(flight.departure)}</p>
        </div>
        <div className="flex flex-1 flex-col items-center">
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{formatDuration(flight.durationMin)}</span>
          <div className="relative my-1 w-full">
            <div className="h-px w-full bg-gradient-to-r from-sky-500/20 via-sky-400/70 to-sky-500/20" />
            <Plane className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rotate-90 text-sky-400" />
          </div>
          <span className="text-[10px] text-muted-foreground">
            {flight.stops === 0 ? 'Non-stop' : `1 stop via ${flight.stopCity}`}
          </span>
        </div>
        <div className="w-20 text-right">
          <p className="text-xl font-bold sm:text-2xl">{formatTime(flight.arrival)}</p>
          <p className="text-xs text-muted-foreground">{flight.to} · {formatDate(flight.arrival)}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {flight.amenities.slice(0, 4).map((a) => {
          const Icon = AMENITY_ICONS[a];
          return Icon ? (
            <span key={a} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
              <Icon className="h-3 w-3" /> {a}
            </span>
          ) : null;
        })}
        {lowSeats && flight.status !== 'cancelled' && (
          <span className="inline-flex items-center rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-400">
            Only {flight.seatsRemaining} seats left
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
        <div>
          <p className="text-xs text-muted-foreground">From</p>
          <p className="text-xl font-bold text-sky-400">{formatPKR(flight.price)}</p>
          <p className="text-[10px] text-muted-foreground">per passenger · dynamic fare</p>
        </div>
        <div className="flex items-center gap-2">
          {compareMode && (
            <Button variant={comparing ? 'default' : 'outline'} size="sm" onClick={() => onCompare?.(flight)}>
              <GitCompareArrows className="mr-1 h-3.5 w-3.5" /> {comparing ? 'Added' : 'Compare'}
            </Button>
          )}
          {selectable && (
            <Button
              size="sm"
              className="bg-sky-500 text-white hover:bg-sky-600"
              disabled={flight.status === 'cancelled' || flight.seatsRemaining === 0}
              onClick={() => onSelect?.(flight)}
            >
              {selected ? 'Selected' : 'Select'}
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
