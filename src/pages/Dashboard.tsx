import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { motion } from 'framer-motion';
import {
  Plane, TicketCheck, Crown, Wallet, RefreshCcw, UserRound, CreditCard, XCircle,
  QrCode, Plus, Trash2, Heart, CalendarClock, Star, TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { StatusBadge } from '@/components/StatusBadge';
import { BoardingPass } from '@/components/BoardingPass';
import { api } from '@/lib/api';
import type { Booking } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { formatDateTime, formatPKR } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';

interface PaymentRow {
  id: string; pnr?: string; method: string; amount: number; status: string; cardLast4?: string; reference: string; createdAt: string;
}

const REFUND_STEPS = ['pending', 'processed'];

export default function Dashboard() {
  const { user, refresh, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'overview';

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [boardingPass, setBoardingPass] = useState<Booking | null>(null);
  const [newPax, setNewPax] = useState({ firstName: '', lastName: '', passport: '', dob: '', nationality: 'Pakistani' });
  const [newFav, setNewFav] = useState('');
  const [profileForm, setProfileForm] = useState({ name: '', phone: '', password: '' });

  // Passenger dashboard requirement: signed in AND role === 'passenger'.
  // Staff/admin have their own dedicated dashboards with different requirements
  // (see Staff.tsx / Admin.tsx), so they're redirected there instead.
  const isPassenger = user?.role === 'passenger';

  const load = useCallback(async () => {
    try {
      const [b, p] = await Promise.all([api.get('/bookings/my'), api.get('/payments/my')]);
      setBookings(b.bookings);
      setPayments(p.payments);
    } catch (e: any) { toast.error(e.message); } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate('/auth'); return; }
    if (!isPassenger) { navigate(user.role === 'admin' ? '/admin' : '/staff'); return; }
  }, [authLoading, user, isPassenger, navigate]);

  useEffect(() => { if (isPassenger) { load(); setProfileForm({ name: user!.name, phone: user!.phone || '', password: '' }); } }, [isPassenger, user, load]);

  const upcoming = useMemo(
    () => bookings.filter((b) => b.status === 'confirmed' && new Date(b.flight.departure) > new Date()).sort((a, b) => +new Date(a.flight.departure) - +new Date(b.flight.departure)),
    [bookings]
  );
  const past = useMemo(
    () => bookings.filter((b) => !upcoming.includes(b)).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)),
    [bookings, upcoming]
  );
  const refunds = useMemo(() => bookings.filter((b) => b.refund?.status && b.refund.status !== 'none'), [bookings]);

  if (authLoading || !user || !isPassenger) return null;

  const cancelBooking = async (b: Booking) => {
    try {
      await api.post(`/bookings/${b.pnr}/cancel`);
      toast.success('Booking cancelled — refund request submitted');
      load(); refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const saveProfile = async () => {
    try {
      await api.put('/auth/me', { name: profileForm.name, phone: profileForm.phone, password: profileForm.password || undefined });
      toast.success('Profile updated');
      setProfileForm({ ...profileForm, password: '' });
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };

  const addSavedPassenger = async () => {
    if (!newPax.firstName || !newPax.lastName || !newPax.passport) { toast.error('Fill name and passport'); return; }
    await api.put('/auth/me', { savedPassengers: [...(user.savedPassengers || []), newPax] });
    setNewPax({ firstName: '', lastName: '', passport: '', dob: '', nationality: 'Pakistani' });
    refresh();
    toast.success('Passenger saved');
  };

  const removeSavedPassenger = async (idx: number) => {
    await api.put('/auth/me', { savedPassengers: user.savedPassengers.filter((_, i) => i !== idx) });
    refresh();
  };

  const addFavorite = async () => {
    if (!newFav.trim()) return;
    await api.put('/auth/me', { favoriteDestinations: [...new Set([...(user.favoriteDestinations || []), newFav.trim()])] });
    setNewFav('');
    refresh();
  };

  const removeFavorite = async (f: string) => {
    await api.put('/auth/me', { favoriteDestinations: user.favoriteDestinations.filter((x) => x !== f) });
    refresh();
  };

  const tierProgress = user.tier === 'Platinum' ? 100 : user.tier === 'Gold' ? Math.min(100, ((user.loyaltyPoints - 5000) / 15000) * 100) : Math.min(100, (user.loyaltyPoints / 5000) * 100);

  const bookingCard = (b: Booking) => (
    <motion.div key={b.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-bold">{b.flight.fromCity} → {b.flight.toCity}</p>
            {b.returnFlight && <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-400">Round-trip</span>}
          </div>
          <p className="text-xs text-muted-foreground">
            {b.flight.flightNumber} · {formatDateTime(b.flight.departure)} · PNR <b className="text-sky-400">{b.pnr}</b>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {b.passengers.map((p) => `${p.firstName} ${p.lastName} (${p.seat})`).join(', ')}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <StatusBadge status={b.flight.status} delayMin={b.flight.delayMin} />
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
            b.status === 'confirmed' ? 'bg-emerald-500/15 text-emerald-400' : b.status === 'cancelled' ? 'bg-rose-500/15 text-rose-400' : 'bg-slate-500/15 text-slate-400'
          }`}>{b.status}</span>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
        <p className="text-sm font-semibold">{formatPKR(b.totalAmount)} <span className="text-xs font-normal text-muted-foreground">· {b.paymentStatus}</span></p>
        <div className="flex flex-wrap gap-2">
          {b.checkedIn && b.status === 'confirmed' && (
            <Button size="sm" variant="outline" onClick={() => setBoardingPass(b)}>
              <QrCode className="mr-1 h-3.5 w-3.5" /> Boarding pass
            </Button>
          )}
          {!b.checkedIn && b.status === 'confirmed' && b.flight.status !== 'cancelled' && (
            <Button size="sm" variant="outline" onClick={() => navigate('/check-in')}>
              <TicketCheck className="mr-1 h-3.5 w-3.5" /> Check in
            </Button>
          )}
          {b.status === 'confirmed' && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="outline" className="text-rose-400 hover:text-rose-400">
                  <XCircle className="mr-1 h-3.5 w-3.5" /> Cancel
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel booking {b.pnr}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Your refund is calculated by the fare rules (up to 90% back, 100% if the airline cancelled). The request goes to the airline for approval and the credit lands in your AeroReserve wallet.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep booking</AlertDialogCancel>
                  <AlertDialogAction className="bg-rose-500 hover:bg-rose-600" onClick={() => cancelBooking(b)}>Cancel & request refund</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>
      {b.refund && b.refund.status !== 'none' && (
        <div className="mt-2 rounded-lg bg-secondary/60 p-2 text-xs">
          Refund {b.refund.status}: {formatPKR(b.refund.amount || 0)}
        </div>
      )}
    </motion.div>
  );

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Welcome, {user.name.split(' ')[0]} 👋</h1>
            <p className="text-sm text-muted-foreground">Manage your trips, refunds, loyalty points and profile.</p>
          </div>
          <Button className="bg-sky-500 text-white hover:bg-sky-600" onClick={() => navigate('/search')}>
            <Plane className="mr-2 h-4 w-4" /> Book a new flight
          </Button>
        </div>

        <Tabs value={tab} onValueChange={(v) => setParams({ tab: v })}>
          <TabsList className="mb-6 flex h-auto w-full flex-wrap justify-start">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="trips">My Trips ({bookings.length})</TabsTrigger>
            <TabsTrigger value="refunds">Refunds ({refunds.length})</TabsTrigger>
            <TabsTrigger value="loyalty">Loyalty & Wallet</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: Plane, label: 'Total bookings', value: bookings.length, color: 'text-sky-400 bg-sky-500/15' },
                { icon: CalendarClock, label: 'Upcoming trips', value: upcoming.length, color: 'text-emerald-400 bg-emerald-500/15' },
                { icon: Star, label: 'Loyalty points', value: user.loyaltyPoints.toLocaleString(), color: 'text-amber-400 bg-amber-500/15' },
                { icon: Wallet, label: 'Wallet balance', value: formatPKR(user.walletBalance), color: 'text-indigo-400 bg-indigo-500/15' },
              ].map((s) => (
                <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-4">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${s.color}`}><s.icon className="h-4 w-4" /></span>
                  <p className="mt-2 text-2xl font-bold">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </motion.div>
              ))}
            </div>

            <h2 className="mb-3 mt-8 font-semibold">Next flight</h2>
            {loading ? <Skeleton className="h-32 rounded-2xl" /> : upcoming[0] ? bookingCard(upcoming[0]) : (
              <div className="glass rounded-2xl p-8 text-center text-sm text-muted-foreground">
                No upcoming trips — time to plan your next adventure!
              </div>
            )}
          </TabsContent>

          {/* My Trips */}
          <TabsContent value="trips" className="space-y-6">
            <div>
              <h2 className="mb-3 font-semibold">Upcoming ({upcoming.length})</h2>
              <div className="space-y-3">{upcoming.map(bookingCard)}</div>
              {!loading && upcoming.length === 0 && <p className="text-sm text-muted-foreground">No upcoming bookings.</p>}
            </div>
            <div>
              <h2 className="mb-3 font-semibold">History ({past.length})</h2>
              <div className="space-y-3">{past.map(bookingCard)}</div>
            </div>
          </TabsContent>

          {/* Refunds */}
          <TabsContent value="refunds">
            {refunds.length === 0 ? (
              <div className="glass rounded-2xl p-10 text-center text-sm text-muted-foreground">
                <RefreshCcw className="mx-auto mb-2 h-8 w-8 opacity-40" /> No refund requests yet.
              </div>
            ) : (
              <div className="space-y-3">
                {refunds.map((b) => {
                  const stepIdx = b.refund.status === 'pending' ? 0 : 1;
                  return (
                    <div key={b.id} className="glass rounded-2xl p-4">
                      <div className="flex flex-wrap justify-between gap-2">
                        <div>
                          <p className="font-semibold">PNR {b.pnr} · {b.flight.fromCity} → {b.flight.toCity}</p>
                          <p className="text-xs text-muted-foreground">Requested {b.refund.requestedAt ? formatDateTime(b.refund.requestedAt) : ''}</p>
                        </div>
                        <p className="text-lg font-bold text-sky-400">{formatPKR(b.refund.amount || 0)}</p>
                      </div>
                      <div className="mt-4 flex items-center gap-2">
                        {REFUND_STEPS.map((s, i) => (
                          <div key={s} className="flex flex-1 items-center gap-2">
                            <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                              b.refund.status === 'rejected' ? 'bg-rose-500/20 text-rose-400' : i <= stepIdx ? 'bg-emerald-500/20 text-emerald-400' : 'bg-secondary text-muted-foreground'
                            }`}>{i + 1}</span>
                            <span className="text-xs capitalize">{s}</span>
                            {i < REFUND_STEPS.length - 1 && <div className="h-px flex-1 bg-border" />}
                          </div>
                        ))}
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                          b.refund.status === 'processed' ? 'bg-emerald-500/15 text-emerald-400'
                          : b.refund.status === 'rejected' ? 'bg-rose-500/15 text-rose-400'
                          : 'bg-amber-500/15 text-amber-400'
                        }`}>{b.refund.status}</span>
                      </div>
                      {b.refund.status === 'processed' && <p className="mt-2 text-xs text-emerald-400">Credited to your AeroReserve wallet.</p>}
                      {b.refund.status === 'rejected' && <p className="mt-2 text-xs text-rose-400">The airline rejected this request — your booking remains active.</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Loyalty */}
          <TabsContent value="loyalty" className="grid gap-4 lg:grid-cols-2">
            <div className="glass rounded-2xl p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/30 to-amber-600/30 text-amber-400">
                  <Crown className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-lg font-bold">{user.tier} member</p>
                  <p className="text-xs text-muted-foreground">{user.loyaltyPoints.toLocaleString()} points</p>
                </div>
              </div>
              <div className="mt-5">
                <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                  <span>{user.tier}</span>
                  <span>{user.tier === 'Silver' ? 'Gold at 5,000' : user.tier === 'Gold' ? 'Platinum at 20,000' : 'Top tier reached'}</span>
                </div>
                <Progress value={tierProgress} className="h-2" />
              </div>
              <Separator className="my-4" />
              <div className="space-y-2 text-sm">
                <p className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-emerald-400" /> Earn 1 point per PKR 100 spent</p>
                <p className="flex items-center gap-2"><Crown className="h-4 w-4 text-amber-400" /> Gold: 5% fare discount · Platinum: 10%</p>
                <p className="flex items-center gap-2"><Star className="h-4 w-4 text-sky-400" /> Frequent-flyer badges on your profile</p>
              </div>
            </div>
            <div className="glass rounded-2xl p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-400">
                  <Wallet className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-lg font-bold">{formatPKR(user.walletBalance)}</p>
                  <p className="text-xs text-muted-foreground">Wallet balance</p>
                </div>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                Refunds land in your wallet instantly once approved, and you can pay for bookings directly from it.
              </p>
              <Separator className="my-4" />
              <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Heart className="h-4 w-4 text-rose-400" /> Favorite destinations</h4>
              <div className="flex flex-wrap gap-2">
                {(user.favoriteDestinations || []).map((f) => (
                  <span key={f} className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs">
                    {f}
                    <button type="button" onClick={() => removeFavorite(f)} className="text-muted-foreground hover:text-rose-400"><Trash2 className="h-3 w-3" /></button>
                  </span>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <Input placeholder="Add a city e.g. Dubai" value={newFav} onChange={(e) => setNewFav(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addFavorite()} />
                <Button variant="outline" onClick={addFavorite}><Plus className="h-4 w-4" /></Button>
              </div>
            </div>
          </TabsContent>

          {/* Payments */}
          <TabsContent value="payments">
            {payments.length === 0 ? (
              <div className="glass rounded-2xl p-10 text-center text-sm text-muted-foreground">
                <CreditCard className="mx-auto mb-2 h-8 w-8 opacity-40" /> No payments yet.
              </div>
            ) : (
              <div className="glass overflow-hidden rounded-2xl">
                <table className="w-full text-sm">
                  <thead className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="p-3">Date</th><th className="p-3">PNR</th><th className="p-3">Method</th>
                      <th className="p-3">Reference</th><th className="p-3 text-right">Amount</th><th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id} className="border-b border-border/40 last:border-0">
                        <td className="p-3">{formatDateTime(p.createdAt)}</td>
                        <td className="p-3 font-semibold text-sky-400">{p.pnr || '—'}</td>
                        <td className="p-3 capitalize">{p.method}{p.cardLast4 ? ` ··${p.cardLast4}` : ''}</td>
                        <td className="p-3 text-xs text-muted-foreground">{p.reference.slice(0, 8)}…</td>
                        <td className="p-3 text-right font-semibold">{formatPKR(p.amount)}</td>
                        <td className="p-3">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${p.status === 'success' ? 'bg-emerald-500/15 text-emerald-400' : p.status === 'refunded' ? 'bg-indigo-500/15 text-indigo-400' : 'bg-rose-500/15 text-rose-400'}`}>
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          {/* Profile */}
          <TabsContent value="profile" className="grid gap-4 lg:grid-cols-2">
            <div className="glass rounded-2xl p-6">
              <h3 className="mb-4 flex items-center gap-2 font-semibold"><UserRound className="h-4 w-4 text-sky-400" /> Account details</h3>
              <div className="space-y-3">
                <div className="space-y-1.5"><Label>Full name</Label><Input value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Email</Label><Input value={user.email} disabled /></div>
                <div className="space-y-1.5"><Label>Phone</Label><Input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="+92 300 1234567" /></div>
                <div className="space-y-1.5"><Label>New password (leave blank to keep)</Label><Input type="password" value={profileForm.password} onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })} /></div>
                <Button className="bg-sky-500 text-white hover:bg-sky-600" onClick={saveProfile}>Save changes</Button>
                {!user.verified && <p className="text-xs text-amber-400">Your email is not verified yet — check your inbox for the code.</p>}
              </div>
            </div>
            <div className="glass rounded-2xl p-6">
              <h3 className="mb-4 font-semibold">Saved passengers</h3>
              <div className="space-y-2">
                {(user.savedPassengers || []).map((p, i) => (
                  <div key={i} className="flex items-center justify-between rounded-xl bg-secondary/60 px-3 py-2 text-sm">
                    <span>{p.firstName} {p.lastName} · <span className="text-muted-foreground">{p.passport}</span></span>
                    <button type="button" onClick={() => removeSavedPassenger(i)} className="text-muted-foreground hover:text-rose-400"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
                {(user.savedPassengers || []).length === 0 && <p className="text-sm text-muted-foreground">Save frequent travelers to autofill booking forms.</p>}
              </div>
              <Separator className="my-4" />
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="First name" value={newPax.firstName} onChange={(e) => setNewPax({ ...newPax, firstName: e.target.value })} />
                <Input placeholder="Last name" value={newPax.lastName} onChange={(e) => setNewPax({ ...newPax, lastName: e.target.value })} />
                <Input placeholder="Passport / CNIC" value={newPax.passport} onChange={(e) => setNewPax({ ...newPax, passport: e.target.value })} />
                <Input type="date" value={newPax.dob} onChange={(e) => setNewPax({ ...newPax, dob: e.target.value })} />
              </div>
              <Button variant="outline" className="mt-3" onClick={addSavedPassenger}><Plus className="mr-1 h-4 w-4" /> Save passenger</Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Boarding pass dialog */}
      <Dialog open={!!boardingPass} onOpenChange={() => setBoardingPass(null)}>
        <DialogContent className="max-w-2xl overflow-y-auto max-h-[90vh]">
          <DialogHeader><DialogTitle>Boarding passes — {boardingPass?.pnr}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            {boardingPass?.passengers.map((p, i) => <BoardingPass key={i} booking={boardingPass} passenger={p} />)}
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
