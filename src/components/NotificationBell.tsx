import { useEffect, useState, useCallback } from 'react';
import { Bell, CheckCheck, PlaneTakeoff, AlertTriangle, TicketCheck, Info, RefreshCcw, DoorOpen } from 'lucide-react';
import { api } from '@/lib/api';
import type { AppNotification } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';

const ICONS: Record<string, any> = {
  booking: TicketCheck, delay: AlertTriangle, cancellation: AlertTriangle,
  gate: DoorOpen, refund: RefreshCcw, checkin: PlaneTakeoff, reminder: Info, general: Info,
};

const COLORS: Record<string, string> = {
  booking: 'text-emerald-400 bg-emerald-500/15', delay: 'text-amber-400 bg-amber-500/15',
  cancellation: 'text-rose-400 bg-rose-500/15', gate: 'text-sky-400 bg-sky-500/15',
  refund: 'text-indigo-400 bg-indigo-500/15', checkin: 'text-teal-400 bg-teal-500/15',
  reminder: 'text-slate-400 bg-slate-500/15', general: 'text-slate-400 bg-slate-500/15',
};

export function NotificationBell() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const data = await api.get('/notifications');
      setNotifications(data.notifications);
      setUnread(data.unread);
    } catch { /* ignore */ }
  }, [user]);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  const markAllRead = async () => {
    await api.put('/notifications/read');
    setUnread(0);
    setNotifications((n) => n.map((x) => ({ ...x, read: true })));
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h4 className="text-sm font-semibold">Notifications</h4>
          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={markAllRead} disabled={unread === 0}>
            <CheckCheck className="mr-1 h-3 w-3" /> Mark all read
          </Button>
        </div>
        <ScrollArea className="h-80">
          {notifications.length === 0 ? (
            <div className="flex h-40 flex-col items-center justify-center text-sm text-muted-foreground">
              <Bell className="mb-2 h-6 w-6 opacity-40" /> No notifications yet
            </div>
          ) : (
            notifications.map((n) => {
              const Icon = ICONS[n.type] || Info;
              return (
                <div key={n._id} className={`flex gap-3 border-b px-4 py-3 last:border-0 ${n.read ? 'opacity-60' : ''}`}>
                  <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${COLORS[n.type] || COLORS.general}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-tight">{n.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{n.message}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground/70">{new Date(n.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              );
            })
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
