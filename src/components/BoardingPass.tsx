import { Plane, Download } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { Booking, Passenger } from '@/lib/api';
import { formatDateTime, formatTime } from '@/lib/format';
import { Button } from '@/components/ui/button';

export function BoardingPass({ booking, passenger }: { booking: Booking; passenger: Passenger }) {
  const f = booking.flight;
  const boardingTime = new Date(new Date(f.departure).getTime() - 45 * 60000);

  const qrValue = JSON.stringify({
    pnr: booking.pnr, pax: `${passenger.firstName} ${passenger.lastName}`,
    flight: f.flightNumber, seat: passenger.seat, from: f.from, to: f.to,
  });

  return (
    <div>
      <div id="boarding-pass-print" className="overflow-hidden rounded-2xl border border-border/60 bg-white text-slate-900 shadow-xl dark:bg-slate-950 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between bg-gradient-to-r from-sky-600 to-indigo-600 px-5 py-3 text-white">
          <div className="flex items-center gap-2">
            <Plane className="h-5 w-5" />
            <span className="font-bold tracking-wide">AeroReserve</span>
          </div>
          <span className="text-xs font-semibold uppercase tracking-widest">Boarding Pass · {passenger.seatClass}</span>
        </div>

        <div className="flex">
          {/* Main section */}
          <div className="flex-1 p-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400">Passenger</p>
                <p className="font-bold">{passenger.firstName} {passenger.lastName}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400">PNR</p>
                <p className="font-bold tracking-widest">{booking.pnr}</p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <div>
                <p className="text-3xl font-extrabold">{f.from}</p>
                <p className="text-xs text-slate-500">{f.fromCity}</p>
              </div>
              <div className="flex flex-1 flex-col items-center">
                <Plane className="h-5 w-5 rotate-90 text-sky-500" />
                <div className="mt-1 h-px w-full bg-slate-300 dark:bg-slate-700" />
              </div>
              <div className="text-right">
                <p className="text-3xl font-extrabold">{f.to}</p>
                <p className="text-xs text-slate-500">{f.toCity}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 text-sm sm:grid-cols-4">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400">Flight</p>
                <p className="font-semibold">{f.flightNumber}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400">Date</p>
                <p className="font-semibold">{new Date(f.departure).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400">Boarding</p>
                <p className="font-semibold">{formatTime(boardingTime)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400">Departure</p>
                <p className="font-semibold">{formatTime(f.departure)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400">Gate</p>
                <p className="font-semibold">{f.gate}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400">Terminal</p>
                <p className="font-semibold">{f.terminal}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400">Group</p>
                <p className="font-semibold">{passenger.boardingGroup || '—'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400">Seq</p>
                <p className="font-semibold">{String((parseInt(passenger.seat || '1') || 1) * 3).padStart(3, '0')}</p>
              </div>
            </div>
          </div>

          {/* Stub */}
          <div className="flex w-40 flex-col items-center justify-center gap-2 border-l border-dashed border-slate-300 p-4 dark:border-slate-700">
            <QRCodeSVG value={qrValue} size={104} level="M" />
            <div className="text-center">
              <p className="text-[10px] uppercase tracking-widest text-slate-400">Seat</p>
              <p className="text-3xl font-extrabold text-sky-600 dark:text-sky-400">{passenger.seat}</p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 px-5 py-2 text-center text-[10px] text-slate-400 dark:border-slate-800">
          Please be at the gate 30 minutes before departure · {formatDateTime(f.departure)} · This is a simulated boarding pass
        </div>
      </div>

      <Button variant="outline" className="no-print mt-3 w-full" onClick={() => window.print()}>
        <Download className="mr-2 h-4 w-4" /> Download / Print boarding pass
      </Button>
    </div>
  );
}
