import { STATUS_STYLES } from '@/lib/format';
import { cn } from '@/lib/utils';

export function StatusBadge({ status, delayMin, pulse = false }: { status: string; delayMin?: number; pulse?: boolean }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.scheduled;
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold', s.className)}>
      {(status === 'boarding' || pulse) && <span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-75" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" /></span>}
      {s.label}{status === 'delayed' && delayMin ? ` ${delayMin}m` : ''}
    </span>
  );
}
