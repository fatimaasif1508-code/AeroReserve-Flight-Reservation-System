export function formatPKR(amount: number) {
  return `PKR ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function formatTime(iso: string | Date) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export function formatDate(iso: string | Date) {
  return new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatDateTime(iso: string | Date) {
  return `${formatDate(iso)}, ${formatTime(iso)}`;
}

export function formatDuration(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function todayStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function cityOf(code: string, airports: { code: string; city: string }[]) {
  return airports.find((a) => a.code === code)?.city || code;
}

export const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  scheduled: { label: 'Scheduled', className: 'bg-slate-500/15 text-slate-400 border-slate-500/30' },
  'on-time': { label: 'On Time', className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  boarding: { label: 'Boarding', className: 'bg-sky-500/15 text-sky-400 border-sky-500/30' },
  delayed: { label: 'Delayed', className: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  departed: { label: 'Departed', className: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30' },
  landed: { label: 'Landed', className: 'bg-teal-500/15 text-teal-400 border-teal-500/30' },
  cancelled: { label: 'Cancelled', className: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
};
