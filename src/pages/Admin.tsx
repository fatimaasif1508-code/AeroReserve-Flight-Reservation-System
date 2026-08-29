import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Plane, Users, TicketCheck, RefreshCcw, Plus, Search, Loader2,
  DollarSign, TrendingUp, Ban, Pencil, CalendarDays, Trash2, ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Navbar } from '@/components/layout/Navbar';
import { StatusBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import type { FlightSummary, UserProfile } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useAirports } from '@/hooks/useAirports';
import { formatPKR, formatTime, todayStr } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

const COLORS = ['#38bdf8', '#818cf8', '#34d399', '#fbbf24', '#fb7185', '#a78bfa'];

interface Stats {
  totals: { users: number; flights: number; bookings: number; totalRevenue: number; cancelled: number; occupancy: number; refundsPending: number };
  revenueByMonth: { month: string; revenue: number; bookings: number }[];
  bookingsTrend: { date: string; bookings: number; revenue: number }[];
  popularRoutes: { route: string; bookings: number; revenue: number }[];
  classDistribution: { name: string; value: number }[];
}

const FLIGHT_STATUSES = ['scheduled', 'on-time', 'boarding', 'delayed', 'departed', 'landed', 'cancelled'];

export default function Admin() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { airports } = useAirports();

  const [stats, setStats] = useState<Stats | null>(null);
  const [flights, setFlights] = useState<FlightSummary[]>([]);
  const [flightDate, setFlightDate] = useState(todayStr());
  const [flightQuery, setFlightQuery] = useState('');
  const [loadingFlights, setLoadingFlights] = useState(false);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [userQuery, setUserQuery] = useState('');
  const [bookings, setBookings] = useState<any[]>([]);
  const [bookingQuery, setBookingQuery] = useState('');
  const [refunds, setRefunds] = useState<any[]>([]);

  const [addOpen, setAddOpen] = useState(false);
  const [editFlight, setEditFlight] = useState<FlightSummary | null>(null);
  const [newFlight, setNewFlight] = useState({ flightNumber: '', airline: 'AeroReserve', from: 'KHI', to: 'DXB', date: todayStr(1), time: '09:00', durationMin: 130, baseFare: 50000, gate: 'A1', terminal: 'T1' });
  const [editForm, setEditForm] = useState({ status: '', gate: '', terminal: '', delayMin: 0, departure: '', baseFare: 0 });
  const [busy, setBusy] = useState(false);

  const isAdmin = user?.role === 'admin';

  const loadStats = useCallback(() => api.get('/admin/stats').then(setStats).catch((e) => toast.error(e.message)), []);

  const loadFlights = useCallback(async () => {
    setLoadingFlights(true);
    try {
      const d = await api.get(`/admin/flights?date=${flightDate}${flightQuery ? `&q=${flightQuery}` : ''}`);
      setFlights(d.flights);
    } catch (e: any) { toast.error(e.message); } finally { setLoadingFlights(false); }
  }, [flightDate, flightQuery]);

  const loadUsers = useCallback(async () => {
    try { const d = await api.get(`/admin/users${userQuery ? `?q=${userQuery}` : ''}`); setUsers(d.users); } catch { /* */ }
  }, [userQuery]);

  const loadBookings = useCallback(async () => {
    try { const d = await api.get(`/admin/bookings${bookingQuery ? `?q=${bookingQuery}` : ''}`); setBookings(d.bookings); } catch { /* */ }
  }, [bookingQuery]);

  const loadRefunds = useCallback(async () => {
    try { const d = await api.get('/admin/refunds'); setRefunds(d.refunds); } catch { /* */ }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!isAdmin) { navigate(!user ? '/auth' : user.role === 'staff' ? '/staff' : '/dashboard'); return; }
    loadStats(); loadFlights(); loadUsers(); loadBookings(); loadRefunds();
  }, [authLoading, isAdmin]);

  useEffect(() => { if (isAdmin) loadFlights(); }, [flightDate, flightQuery]);
  useEffect(() => { if (isAdmin) loadUsers(); }, [userQuery]);
  useEffect(() => { if (isAdmin) loadBookings(); }, [bookingQuery]);

  if (!isAdmin) return null;

  const addFlight = async () => {
    setBusy(true);
    try {
      await api.post('/admin/flights', {
        ...newFlight,
        departure: new Date(`${newFlight.date}T${newFlight.time}:00`).toISOString(),
      });
      toast.success(`Flight ${newFlight.flightNumber} added`);
      setAddOpen(false);
      setNewFlight({ ...newFlight, flightNumber: '' });
      loadFlights(); loadStats();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const openEdit = (f: FlightSummary) => {
    setEditFlight(f);
    const d = new Date(f.departure);
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setEditForm({ status: f.status, gate: f.gate, terminal: f.terminal, delayMin: f.delayMin, departure: local, baseFare: f.baseFare.economy });
  };

  const saveEdit = async () => {
    if (!editFlight) return;
    setBusy(true);
    try {
      await api.put(`/admin/flights/${editFlight.id}`, {
        status: editForm.status, gate: editForm.gate, terminal: editForm.terminal,
        delayMin: editForm.delayMin, departure: new Date(editForm.departure).toISOString(), baseFare: editForm.baseFare,
      });
      toast.success('Flight updated — booked passengers were notified');
      setEditFlight(null);
      loadFlights(); loadStats();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const cancelFlight = async (f: FlightSummary) => {
    try {
      await api.post(`/admin/flights/${f.id}/cancel`);
      toast.success(`Flight ${f.flightNumber} cancelled — passengers notified for full refunds`);
      loadFlights(); loadStats();
    } catch (e: any) { toast.error(e.message); }
  };

  const processRefund = async (id: string, action: 'approve' | 'reject') => {
    try {
      await api.put(`/admin/refunds/${id}`, { action });
      toast.success(action === 'approve' ? 'Refund processed to passenger wallet' : 'Refund rejected');
      loadRefunds(); loadStats();
    } catch (e: any) { toast.error(e.message); }
  };

  const changeRole = async (u: UserProfile, role: string) => {
    try {
      await api.put(`/admin/users/${u.id}/role`, { role });
      toast.success(`${u.name} is now ${role}`);
      loadUsers();
    } catch (e: any) { toast.error(e.message); }
  };

  const deleteUser = async (u: UserProfile) => {
    try { await api.del(`/admin/users/${u.id}`); toast.success('User removed'); loadUsers(); } catch (e: any) { toast.error(e.message); }
  };

  // Schedule calendar data (current month)
  const calendarDays = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear(), month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => {
      const date = new Date(year, month, i + 1);
      const str = `${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
      return { date, str, day: i + 1, isToday: str === todayStr() };
    });
  }, []);

  const statCard = (Icon: any, label: string, value: string | number, color: string) => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-4">
      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${color}`}><Icon className="h-4 w-4" /></span>
      <p className="mt-2 text-xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </motion.div>
  );

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-6">
          <h1 className="flex items-center gap-2 text-2xl font-bold"><ShieldCheck className="h-6 w-6 text-sky-400" /> Admin dashboard</h1>
          <p className="text-sm text-muted-foreground">Airline operations, analytics and management.</p>
        </div>

        <Tabs defaultValue="analytics">
          <TabsList className="mb-6 flex h-auto w-full flex-wrap justify-start">
            <TabsTrigger value="analytics"><LayoutDashboard className="mr-1 h-3.5 w-3.5" /> Analytics</TabsTrigger>
            <TabsTrigger value="flights"><Plane className="mr-1 h-3.5 w-3.5" /> Flights</TabsTrigger>
            <TabsTrigger value="schedule"><CalendarDays className="mr-1 h-3.5 w-3.5" /> Schedule</TabsTrigger>
            <TabsTrigger value="bookings"><TicketCheck className="mr-1 h-3.5 w-3.5" /> Bookings</TabsTrigger>
            <TabsTrigger value="refunds"><RefreshCcw className="mr-1 h-3.5 w-3.5" /> Refunds {stats?.totals.refundsPending ? `(${stats.totals.refundsPending})` : ''}</TabsTrigger>
            <TabsTrigger value="users"><Users className="mr-1 h-3.5 w-3.5" /> Users</TabsTrigger>
          </TabsList>

          {/* Analytics */}
          <TabsContent value="analytics">
            {!stats ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {statCard(DollarSign, 'Total revenue', formatPKR(stats.totals.totalRevenue), 'text-emerald-400 bg-emerald-500/15')}
                  {statCard(TicketCheck, 'Total bookings', stats.totals.bookings, 'text-sky-400 bg-sky-500/15')}
                  {statCard(TrendingUp, 'Avg occupancy (upcoming)', `${stats.totals.occupancy}%`, 'text-indigo-400 bg-indigo-500/15')}
                  {statCard(Users, 'Registered users', stats.totals.users, 'text-amber-400 bg-amber-500/15')}
                </div>

                <div className="mt-6 grid gap-4 lg:grid-cols-2">
                  <div className="glass rounded-2xl p-5">
                    <h3 className="mb-4 font-semibold">Monthly revenue</h3>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={stats.revenueByMonth}>
                        <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => (v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : `${Math.round(v / 1000)}K`)} />
                        <Tooltip formatter={(v: any) => formatPKR(Number(v))} contentStyle={{ background: 'hsl(222 44% 10%)', border: '1px solid hsl(217 33% 20%)', borderRadius: 12, fontSize: 12 }} />
                        <Bar dataKey="revenue" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="glass rounded-2xl p-5">
                    <h3 className="mb-4 font-semibold">Bookings trend (14 days)</h3>
                    <ResponsiveContainer width="100%" height={240}>
                      <AreaChart data={stats.bookingsTrend}>
                        <defs>
                          <linearGradient id="bk" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.4} />
                            <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                        <Tooltip contentStyle={{ background: 'hsl(222 44% 10%)', border: '1px solid hsl(217 33% 20%)', borderRadius: 12, fontSize: 12 }} />
                        <Area dataKey="bookings" stroke="#38bdf8" fill="url(#bk)" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="glass rounded-2xl p-5">
                    <h3 className="mb-4 font-semibold">Popular routes</h3>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={stats.popularRoutes} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
                        <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                        <YAxis type="category" dataKey="route" width={130} tick={{ fontSize: 10 }} />
                        <Tooltip contentStyle={{ background: 'hsl(222 44% 10%)', border: '1px solid hsl(217 33% 20%)', borderRadius: 12, fontSize: 12 }} />
                        <Bar dataKey="bookings" fill="#818cf8" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="glass rounded-2xl p-5">
                    <h3 className="mb-4 font-semibold">Cabin class distribution</h3>
                    <ResponsiveContainer width="100%" height={240}>
                      <PieChart>
                        <Pie data={stats.classDistribution} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={4}>
                          {stats.classDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Legend />
                        <Tooltip contentStyle={{ background: 'hsl(222 44% 10%)', border: '1px solid hsl(217 33% 20%)', borderRadius: 12, fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            )}
          </TabsContent>

          {/* Flights */}
          <TabsContent value="flights">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Input type="date" value={flightDate} onChange={(e) => setFlightDate(e.target.value)} className="w-40" />
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" placeholder="Flight # or city…" value={flightQuery} onChange={(e) => setFlightQuery(e.target.value)} />
              </div>
              <Button className="ml-auto bg-sky-500 text-white hover:bg-sky-600" onClick={() => setAddOpen(true)}>
                <Plus className="mr-1 h-4 w-4" /> Add flight
              </Button>
            </div>

            {loadingFlights ? (
              <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
            ) : (
              <div className="glass overflow-hidden rounded-2xl">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-sm">
                    <thead className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th className="p-3">Flight</th><th className="p-3">Route</th><th className="p-3">Departure</th>
                        <th className="p-3">Gate</th><th className="p-3">Occupancy</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {flights.map((f) => (
                        <tr key={f.id} className="border-b border-border/40 last:border-0">
                          <td className="p-3"><p className="font-semibold">{f.flightNumber}</p><p className="text-xs text-muted-foreground">{f.airline}</p></td>
                          <td className="p-3">{f.fromCity} → {f.toCity}</td>
                          <td className="p-3">{formatTime(f.departure)}</td>
                          <td className="p-3">{f.terminal} / {f.gate}</td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-sky-400" style={{ width: `${f.occupancy}%` }} /></div>
                              <span className="text-xs">{f.occupancy}%</span>
                            </div>
                          </td>
                          <td className="p-3"><StatusBadge status={f.status} delayMin={f.delayMin} /></td>
                          <td className="p-3">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(f)}><Pencil className="h-3.5 w-3.5" /></Button>
                              {f.status !== 'cancelled' && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-400" onClick={() => cancelFlight(f)}><Ban className="h-3.5 w-3.5" /></Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {flights.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No flights on this date.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Schedule calendar */}
          <TabsContent value="schedule">
            <div className="glass rounded-2xl p-5">
              <h3 className="mb-4 font-semibold">
                {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} — flight schedule
              </h3>
              <div className="grid grid-cols-7 gap-1.5">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="pb-1 text-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{d}</div>
                ))}
                {Array.from({ length: calendarDays[0].date.getDay() }).map((_, i) => <div key={`e${i}`} />)}
                {calendarDays.map((d) => (
                  <button
                    key={d.str} type="button"
                    onClick={() => { setFlightDate(d.str); toast.info(`Showing flights for ${d.str} — switch to the Flights tab`); }}
                    className={`flex h-14 flex-col items-center justify-center rounded-lg border text-sm transition-colors hover:border-sky-400/60 ${
                      d.str === flightDate ? 'border-sky-400 bg-sky-500/15 font-bold text-sky-400' : 'border-border/50'
                    } ${d.isToday ? 'ring-1 ring-emerald-400/60' : ''}`}
                  >
                    <span>{d.day}</span>
                    <span className="text-[9px] text-muted-foreground">{d.isToday ? 'today' : ''}</span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">Click a day to load its flights in the Flights tab. Routes run across 38 city pairs with up to 2 daily rotations.</p>
            </div>
          </TabsContent>

          {/* Bookings */}
          <TabsContent value="bookings">
            <div className="relative mb-4 sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search by PNR…" value={bookingQuery} onChange={(e) => setBookingQuery(e.target.value)} />
            </div>
            <div className="glass overflow-hidden rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                  <thead className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr><th className="p-3">PNR</th><th className="p-3">Passenger</th><th className="p-3">Flight</th><th className="p-3">Pax</th><th className="p-3 text-right">Amount</th><th className="p-3">Status</th></tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b.id} className="border-b border-border/40 last:border-0">
                        <td className="p-3 font-bold text-sky-400">{b.pnr}</td>
                        <td className="p-3">{b.user?.name || '—'}<p className="text-xs text-muted-foreground">{b.user?.email}</p></td>
                        <td className="p-3">{b.flight?.flightNumber} · {b.flight?.fromCity} → {b.flight?.toCity}</td>
                        <td className="p-3">{b.passengers}</td>
                        <td className="p-3 text-right font-semibold">{formatPKR(b.totalAmount)}</td>
                        <td className="p-3">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${b.status === 'confirmed' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}`}>{b.status}</span>
                        </td>
                      </tr>
                    ))}
                    {bookings.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No bookings found.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          {/* Refunds */}
          <TabsContent value="refunds">
            {refunds.length === 0 ? (
              <div className="glass rounded-2xl p-10 text-center text-sm text-muted-foreground">
                <RefreshCcw className="mx-auto mb-2 h-8 w-8 opacity-40" /> No refund requests.
              </div>
            ) : (
              <div className="space-y-3">
                {refunds.map((r) => (
                  <div key={r.id} className="glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
                    <div>
                      <p className="font-semibold">PNR {r.pnr} · {r.flight?.fromCity} → {r.flight?.toCity}</p>
                      <p className="text-xs text-muted-foreground">
                        {r.user?.name} ({r.user?.email}) · requested {r.refund.requestedAt ? new Date(r.refund.requestedAt).toLocaleString() : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="font-bold text-sky-400">{formatPKR(r.refund.amount)}</p>
                      {r.refund.status === 'pending' ? (
                        <div className="flex gap-2">
                          <Button size="sm" className="bg-emerald-500 text-white hover:bg-emerald-600" onClick={() => processRefund(r.id, 'approve')}>Approve</Button>
                          <Button size="sm" variant="outline" className="text-rose-400" onClick={() => processRefund(r.id, 'reject')}>Reject</Button>
                        </div>
                      ) : (
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${r.refund.status === 'processed' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}`}>
                          {r.refund.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Users */}
          <TabsContent value="users">
            <div className="relative mb-4 sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search name or email…" value={userQuery} onChange={(e) => setUserQuery(e.target.value)} />
            </div>
            <div className="glass overflow-hidden rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                  <thead className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr><th className="p-3">User</th><th className="p-3">Tier</th><th className="p-3">Points</th><th className="p-3">Verified</th><th className="p-3">Role</th><th className="p-3 text-right">Actions</th></tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} className="border-b border-border/40 last:border-0">
                        <td className="p-3"><p className="font-semibold">{u.name}</p><p className="text-xs text-muted-foreground">{u.email}</p></td>
                        <td className="p-3">{u.tier}</td>
                        <td className="p-3">{u.loyaltyPoints.toLocaleString()}</td>
                        <td className="p-3">{u.verified ? '✓' : '—'}</td>
                        <td className="p-3">
                          <Select value={u.role} onValueChange={(role) => changeRole(u, role)} disabled={u.id === user?.id}>
                            <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="passenger">passenger</SelectItem>
                              <SelectItem value="staff">staff</SelectItem>
                              <SelectItem value="admin">admin</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="p-3 text-right">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-400" disabled={u.id === user?.id} onClick={() => deleteUser(u)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add flight dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add a new flight</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Flight number</Label><Input placeholder="AR101" value={newFlight.flightNumber} onChange={(e) => setNewFlight({ ...newFlight, flightNumber: e.target.value.toUpperCase() })} /></div>
            <div className="space-y-1.5"><Label>Airline</Label>
              <Select value={newFlight.airline} onValueChange={(v) => setNewFlight({ ...newFlight, airline: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{['AeroReserve', 'SkyWings', 'CloudJet', 'NordAir'].map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>From</Label>
              <Select value={newFlight.from} onValueChange={(v) => setNewFlight({ ...newFlight, from: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{airports.map((a) => <SelectItem key={a.code} value={a.code}>{a.city} ({a.code})</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>To</Label>
              <Select value={newFlight.to} onValueChange={(v) => setNewFlight({ ...newFlight, to: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{airports.map((a) => <SelectItem key={a.code} value={a.code}>{a.city} ({a.code})</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Date</Label><Input type="date" value={newFlight.date} onChange={(e) => setNewFlight({ ...newFlight, date: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Departure time</Label><Input type="time" value={newFlight.time} onChange={(e) => setNewFlight({ ...newFlight, time: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Duration (min)</Label><Input type="number" value={newFlight.durationMin} onChange={(e) => setNewFlight({ ...newFlight, durationMin: Number(e.target.value) })} /></div>
            <div className="space-y-1.5"><Label>Base economy fare (PKR)</Label><Input type="number" value={newFlight.baseFare} onChange={(e) => setNewFlight({ ...newFlight, baseFare: Number(e.target.value) })} /></div>
            <div className="space-y-1.5"><Label>Terminal</Label><Input value={newFlight.terminal} onChange={(e) => setNewFlight({ ...newFlight, terminal: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Gate</Label><Input value={newFlight.gate} onChange={(e) => setNewFlight({ ...newFlight, gate: e.target.value })} /></div>
          </div>
          <Button className="mt-4 w-full bg-sky-500 text-white hover:bg-sky-600" disabled={!newFlight.flightNumber || busy} onClick={addFlight}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />} Add flight
          </Button>
        </DialogContent>
      </Dialog>

      {/* Edit flight dialog */}
      <Dialog open={!!editFlight} onOpenChange={() => setEditFlight(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit {editFlight?.flightNumber}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Status</Label>
              <Select value={editForm.status} onValueChange={(v) => setEditForm({ ...editForm, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{FLIGHT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Delay (minutes)</Label><Input type="number" value={editForm.delayMin} onChange={(e) => setEditForm({ ...editForm, delayMin: Number(e.target.value) })} /></div>
            <div className="space-y-1.5"><Label>Gate</Label><Input value={editForm.gate} onChange={(e) => setEditForm({ ...editForm, gate: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Terminal</Label><Input value={editForm.terminal} onChange={(e) => setEditForm({ ...editForm, terminal: e.target.value })} /></div>
            <div className="space-y-1.5 col-span-2"><Label>Departure</Label><Input type="datetime-local" value={editForm.departure} onChange={(e) => setEditForm({ ...editForm, departure: e.target.value })} /></div>
            <div className="space-y-1.5 col-span-2"><Label>Base economy fare (PKR)</Label><Input type="number" value={editForm.baseFare} onChange={(e) => setEditForm({ ...editForm, baseFare: Number(e.target.value) })} /></div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Status and gate changes automatically notify all booked passengers.</p>
          <Button className="mt-3 w-full bg-sky-500 text-white hover:bg-sky-600" disabled={busy} onClick={saveEdit}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Pencil className="mr-2 h-4 w-4" />} Save changes
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
