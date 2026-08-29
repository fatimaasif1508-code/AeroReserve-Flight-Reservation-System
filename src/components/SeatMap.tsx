import { useMemo } from 'react';
import type { Seat } from '@/lib/api';
import { formatPKR } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const CLASS_COLORS: Record<string, string> = {
  first: 'border-violet-400/60 bg-violet-500/15 text-violet-300 hover:bg-violet-500/30',
  business: 'border-sky-400/60 bg-sky-500/15 text-sky-300 hover:bg-sky-500/30',
  economy: 'border-slate-400/40 bg-slate-500/10 text-slate-400 dark:text-slate-300 hover:bg-slate-500/25',
};

export function SeatMap({
  seats, selected, onToggle, maxSelect,
}: {
  seats: Seat[];
  selected: string[];
  onToggle: (seat: Seat) => void;
  maxSelect: number;
}) {
  const rows = useMemo(() => {
    const byRow = new Map<number, Seat[]>();
    for (const s of seats) {
      if (!byRow.has(s.row)) byRow.set(s.row, []);
      byRow.get(s.row)!.push(s);
    }
    return [...byRow.entries()].sort((a, b) => a[0] - b[0]);
  }, [seats]);

  const seatClassOf = (row: Seat[]) => row[0]?.class || 'economy';

  const renderSeat = (s: Seat) => {
    const isSelected = selected.includes(s.number);
    const disabled = s.booked || (!isSelected && selected.length >= maxSelect);
    return (
      <Tooltip key={s.number}>
        <TooltipTrigger asChild>
          <button
            type="button"
            disabled={disabled && !isSelected}
            onClick={() => !s.booked && onToggle(s)}
            className={cn(
              'seat',
              s.booked
                ? 'cursor-not-allowed border-slate-600/40 bg-slate-700/40 text-slate-600 line-through'
                : isSelected
                  ? 'border-emerald-400 bg-emerald-500 text-white shadow-lg shadow-emerald-500/40 scale-110'
                  : CLASS_COLORS[s.class],
              !s.booked && !isSelected && selected.length >= maxSelect && 'opacity-40 cursor-not-allowed'
            )}
          >
            {s.number}
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          <p className="font-semibold">Seat {s.number} · {s.class}</p>
          <p>{s.tags.join(', ') || 'standard'}</p>
          <p className="text-sky-400 font-semibold">{s.booked ? 'Already booked' : formatPKR(s.price)}</p>
        </TooltipContent>
      </Tooltip>
    );
  };

  return (
    <TooltipProvider>
      <div className="flex flex-col items-center">
        {/* Legend */}
        <div className="mb-4 flex flex-wrap justify-center gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-violet-500/40 border border-violet-400/60" /> First</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-sky-500/40 border border-sky-400/60" /> Business</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-slate-500/30 border border-slate-400/40" /> Economy</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-emerald-500 border border-emerald-400" /> Selected</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-slate-700/60 border border-slate-600/40" /> Booked</span>
        </div>

        {/* Fuselage */}
        <div className="relative w-full max-w-sm rounded-t-[80px] border border-border/60 bg-card/40 px-4 pb-8 pt-14">
          <div className="absolute left-1/2 top-4 -translate-x-1/2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Cockpit
          </div>
          <div className="space-y-1.5">
            {rows.map(([rowNum, rowSeats]) => {
              const cls = seatClassOf(rowSeats);
              const half = Math.ceil(rowSeats.length / 2);
              const left = rowSeats.slice(0, half);
              const right = rowSeats.slice(half);
              const showClassLabel = rowNum === Math.min(...rows.filter(([, r]) => seatClassOf(r) === cls).map(([n]) => n));
              return (
                <div key={rowNum}>
                  {showClassLabel && (
                    <div className={cn('py-1 text-center text-[10px] font-bold uppercase tracking-widest',
                      cls === 'first' ? 'text-violet-400' : cls === 'business' ? 'text-sky-400' : 'text-slate-400')}>
                      — {cls} —
                    </div>
                  )}
                  <div className="flex items-center justify-center gap-1.5">
                    {left.map(renderSeat)}
                    <span className="w-6 text-center text-[9px] text-muted-foreground">{rowNum}</span>
                    {right.map(renderSeat)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Live seat map — booked seats update in real time. Window & aisle seats carry a small preference premium; exit-row seats cost extra.
        </p>
      </div>
    </TooltipProvider>
  );
}
