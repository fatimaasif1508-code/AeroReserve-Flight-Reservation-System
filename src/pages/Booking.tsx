import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Armchair, UserRound, CreditCard, CheckCircle2, ArrowLeft, ArrowRight, Loader2,
  Wallet, Smartphone, Luggage, TicketCheck, Crown, Download, Copy,
} from 'lucide-react';
import { toast } from 'sonner';
import { Navbar } from '@/components/layout/Navbar';
import { SeatMap } from '@/components/SeatMap';
import { StatusBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import type { FlightSummary, Seat, Passenger } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { formatPKR, formatDateTime, formatTime, formatDuration } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';

const STEPS = [
  { id: 1, label: 'Seats', icon: Armchair },
  { id: 2, label: 'Passengers', icon: UserRound },
  { id: 3, label: 'Payment', icon: CreditCard },
  { id: 4, label: 'Confirmed', icon: CheckCircle2 },
];

const emptyPassenger: Passenger = { firstName: '', lastName: '', passport: '', dob: '', nationality: 'Pakistani' };

export default function Booking() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const flightId = params.get('flightId') || '';
  const returnFlightId = params.get('returnFlightId') || '';
  const passengerCount = Number(params.get('passengers') || 1);

  const [step, setStep] = useState(1);
  const [flight, setFlight] = useState<FlightSummary | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [retFlight, setRetFlight] = useState<FlightSummary | null>(null);
  const [retSeats, setRetSeats] = useState<Seat[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [selectedRetSeats, setSelectedRetSeats] = useState<string[]>([]);
  const [passengers, setPassengers] = useState<Passenger[]>(Array.from({ length: passengerCount }, () => ({ ...emptyPassenger })));
  const [extraBaggageKg, setExtraBaggageKg] = useState(0);
  const [method, setMethod] = useState<'card' | 'wallet' | 'jazzcash' | 'easypaisa'>('card');
  const [card, setCard] = useState({ number: '', name: '', expiry: '', cvv: '' });
  const [mobile, setMobile] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<any>(null);
  const [loadingSeats, setLoadingSeats] = useState(true);

  // Load flight + live seat map, poll for real-time updates
  useEffect(() => {
    if (!flightId) return;
    let alive = true;
    const load = async (initial = false) => {
      try {
        if (initial) setLoadingSeats(true);
        const d = await api.get(`/flights/${flightId}`);
        if (!alive) return;
        setFlight(d.flight);
        setSeats(d.seats);
        if (returnFlightId) {
          const r = await api.get(`/flights/${returnFlightId}`);
          if (!alive) return;
          setRetFlight(r.flight);
          setRetSeats(r.seats);
        }
      } catch (e: any) {
        toast.error(e.message);
      } finally {
        if (alive) setLoadingSeats(false);
      }
    };
    load(true);
    const t = setInterval(() => step === 1 && load(), 5000);
    return () => { alive = false; clearInterval(t); };
  }, [flightId, returnFlightId, step]);

  const seatByNumber = useMemo(() => Object.fromEntries(seats.map((s) => [s.number, s])), [seats]);
  const retSeatByNumber = useMemo(() => Object.fromEntries(retSeats.map((s) => [s.number, s])), [retSeats]);

  const subtotal = useMemo(() => {
    const out = selectedSeats.reduce((s, n) => s + (seatByNumber[n]?.price || 0), 0);
    const ret = selectedRetSeats.reduce((s, n) => s + (retSeatByNumber[n]?.price || 0), 0);
    return out + ret;
  }, [selectedSeats, selectedRetSeats, seatByNumber, retSeatByNumber]);

  const tierDiscount = user && user.loyaltyPoints >= 20000 ? 0.1 : user && user.loyaltyPoints >= 5000 ? 0.05 : 0;
  const discount = Math.round(subtotal * tierDiscount);
  const taxes = Math.round((subtotal - discount) * 0.14);
  const baggageFee = extraBaggageKg * 1500;
  const total = subtotal - discount + taxes + baggageFee;

  const toggleSeat = (s: Seat, ret = false) => {
    const [list, setList] = ret ? [selectedRetSeats, setSelectedRetSeats] : [selectedSeats, setSelectedSeats] as const;
    if (list.includes(s.number)) setList(list.filter((n) => n !== s.number) as any);
    else if (list.length < passengerCount) setList([...list, s.number] as any);
    else toast.info(`You can select ${passengerCount} seat${passengerCount > 1 ? 's' : ''}`);
  };

  const seatsReady = selectedSeats.length === passengerCount && (!retFlight || selectedRetSeats.length === passengerCount);
  const detailsReady = passengers.every((p) => p.firstName && p.lastName && p.passport && p.dob);

  const applySavedPassenger = (idx: number, sp: Passenger) => {
    setPassengers((prev) => prev.map((p, i) => (i === idx ? { ...p, ...sp } : p)));
  };

  const pay = async () => {
    setBusy(true);
    try {
      const payload = {
        flightId,
        returnFlightId: returnFlightId || undefined,
        passengers: passengers.map((p, i) => ({ ...p, seat: selectedSeats[i] })),
        returnSeats: selectedRetSeats.length ? selectedRetSeats : undefined,
        cabinClass: seatByNumber[selectedSeats[0]]?.class || 'economy',
        extraBaggageKg,
        payment: { method, cardNumber: card.number },
      };
      const d = await api.post('/bookings', payload);
      setConfirmed(d.booking);
      setStep(4);
      toast.success('Booking confirmed!');
    } catch (e: any) {
      toast.error(e.message);
      if (e.message.includes('just taken')) setStep(1);
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen"><Navbar />
        <div className="mx-auto flex max-w-md flex-col items-center px-4 py-32 text-center">
          <UserRound className="mb-4 h-10 w-10 text-sky-400" />
          <h1 className="text-xl font-bold">Sign in to book</h1>
          <p className="mt-1 text-sm text-muted-foreground">You need an account to reserve seats and manage bookings.</p>
          <Button className="mt-6 bg-sky-500 text-white" onClick={() => navigate('/auth')}>Sign in / Create account</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="mx-auto max-w-6xl px-4 py-6">
        <Link to="/search" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-sky-400">
          <ArrowLeft className="h-4 w-4" /> Back to search
        </Link>

        {/* Stepper */}
        <div className="mb-8 flex items-center justify-center gap-1 sm:gap-2">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center">
              <div className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold sm:px-4 sm:text-sm ${
                step === s.id ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/30' : step > s.id ? 'bg-emerald-500/15 text-emerald-400' : 'bg-secondary text-muted-foreground'
              }`}>
                <s.icon className="h-3.5 w-3.5" /> {s.label}
              </div>
              {i < STEPS.length - 1 && <div className="mx-1 h-px w-4 bg-border sm:w-8" />}
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div>
            <AnimatePresence mode="wait">
              {/* STEP 1: Seats */}
              {step === 1 && (
                <motion.div key="seats" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  {loadingSeats ? <Skeleton className="h-[480px] w-full rounded-2xl" /> : (
                    <div className="glass rounded-2xl p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <div>
                          <h2 className="font-bold">Choose your seats — {flight?.fromCity} → {flight?.toCity}</h2>
                          <p className="text-xs text-muted-foreground">
                            {flight?.flightNumber} · {flight && formatDateTime(flight.departure)} · {flight?.aircraft}
                          </p>
                        </div>
                        <span className="rounded-full bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-400">
                          {selectedSeats.length}/{passengerCount} selected
                        </span>
                      </div>
                      <SeatMap seats={seats} selected={selectedSeats} onToggle={(s) => toggleSeat(s)} maxSelect={passengerCount} />
                    </div>
                  )}

                  {retFlight && (
                    <div className="glass mt-6 rounded-2xl p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <div>
                          <h2 className="font-bold">Return seats — {retFlight.toCity} → {retFlight.fromCity}</h2>
                          <p className="text-xs text-muted-foreground">
                            {retFlight.flightNumber} · {formatDateTime(retFlight.departure)} · {retFlight.aircraft}
                          </p>
                        </div>
                        <span className="rounded-full bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-400">
                          {selectedRetSeats.length}/{passengerCount} selected
                        </span>
                      </div>
                      <SeatMap seats={retSeats} selected={selectedRetSeats} onToggle={(s) => toggleSeat(s, true)} maxSelect={passengerCount} />
                    </div>
                  )}
                </motion.div>
              )}

              {/* STEP 2: Passenger details */}
              {step === 2 && (
                <motion.div key="details" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                  {passengers.map((p, i) => (
                    <div key={i} className="glass rounded-2xl p-5">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold">
                          Passenger {i + 1} · Seat <span className="text-sky-400">{selectedSeats[i]}</span>
                          <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-[10px] uppercase">{seatByNumber[selectedSeats[i]]?.class}</span>
                        </h3>
                        {(user.savedPassengers?.length || 0) > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {user.savedPassengers.map((sp, j) => (
                              <Button key={j} type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={() => applySavedPassenger(i, sp)}>
                                Use {sp.firstName}
                              </Button>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label>First name</Label>
                          <Input value={p.firstName} onChange={(e) => setPassengers(passengers.map((x, xi) => xi === i ? { ...x, firstName: e.target.value } : x))} placeholder="Ali" />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Last name</Label>
                          <Input value={p.lastName} onChange={(e) => setPassengers(passengers.map((x, xi) => xi === i ? { ...x, lastName: e.target.value } : x))} placeholder="Khan" />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Passport / CNIC</Label>
                          <Input value={p.passport} onChange={(e) => setPassengers(passengers.map((x, xi) => xi === i ? { ...x, passport: e.target.value } : x))} placeholder="AB1234567" />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Date of birth</Label>
                          <Input type="date" value={p.dob} onChange={(e) => setPassengers(passengers.map((x, xi) => xi === i ? { ...x, dob: e.target.value } : x))} />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Nationality</Label>
                          <Input value={p.nationality} onChange={(e) => setPassengers(passengers.map((x, xi) => xi === i ? { ...x, nationality: e.target.value } : x))} />
                        </div>
                      </div>
                    </div>
                  ))}

                  <div className="glass rounded-2xl p-5">
                    <h3 className="mb-1 flex items-center gap-2 font-semibold"><Luggage className="h-4 w-4 text-sky-400" /> Extra baggage</h3>
                    <p className="mb-3 text-xs text-muted-foreground">20 kg per passenger is included. Add extra at PKR 1,500/kg.</p>
                    <div className="flex items-center gap-3">
                      <Button type="button" variant="outline" onClick={() => setExtraBaggageKg(Math.max(0, extraBaggageKg - 5))}>-5 kg</Button>
                      <span className="w-20 text-center font-bold">{extraBaggageKg} kg</span>
                      <Button type="button" variant="outline" onClick={() => setExtraBaggageKg(Math.min(60, extraBaggageKg + 5))}>+5 kg</Button>
                      {baggageFee > 0 && <span className="text-sm text-sky-400">+{formatPKR(baggageFee)}</span>}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* STEP 3: Payment */}
              {step === 3 && (
                <motion.div key="payment" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="glass rounded-2xl p-5">
                  <h2 className="mb-4 font-bold">Payment method</h2>
                  <RadioGroup value={method} onValueChange={(v) => setMethod(v as any)} className="grid gap-3 sm:grid-cols-2">
                    {[
                      { id: 'card', label: 'Credit / Debit card', icon: CreditCard, note: 'Visa, Mastercard' },
                      { id: 'wallet', label: 'AeroReserve wallet', icon: Wallet, note: `Balance: ${formatPKR(user.walletBalance)}` },
                      { id: 'jazzcash', label: 'JazzCash', icon: Smartphone, note: 'Mobile wallet (simulated)' },
                      { id: 'easypaisa', label: 'EasyPaisa', icon: Smartphone, note: 'Mobile wallet (simulated)' },
                    ].map((m) => (
                      <Label key={m.id} htmlFor={m.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors ${method === m.id ? 'border-sky-400 bg-sky-500/10' : 'border-border/60'}`}>
                        <RadioGroupItem value={m.id} id={m.id} />
                        <m.icon className="h-5 w-5 text-sky-400" />
                        <span>
                          <span className="block text-sm font-semibold">{m.label}</span>
                          <span className="block text-xs text-muted-foreground">{m.note}</span>
                        </span>
                      </Label>
                    ))}
                  </RadioGroup>

                  {method === 'card' && (
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label>Card number</Label>
                        <Input value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value })} placeholder="4242 4242 4242 4242" maxLength={19} />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label>Name on card</Label>
                        <Input value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} placeholder="ALI KHAN" />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Expiry</Label>
                        <Input value={card.expiry} onChange={(e) => setCard({ ...card, expiry: e.target.value })} placeholder="MM/YY" maxLength={5} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>CVV</Label>
                        <Input type="password" value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value })} placeholder="•••" maxLength={4} />
                      </div>
                      <p className="text-xs text-muted-foreground sm:col-span-2">This is a simulated payment — no real charge is made.</p>
                    </div>
                  )}
                  {(method === 'jazzcash' || method === 'easypaisa') && (
                    <div className="mt-5 space-y-1.5">
                      <Label>Mobile account number</Label>
                      <Input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="03XX-XXXXXXX" />
                      <p className="text-xs text-muted-foreground">You will receive a payment prompt on your phone (simulated).</p>
                    </div>
                  )}
                  {method === 'wallet' && user.walletBalance < total && (
                    <p className="mt-3 rounded-lg bg-rose-500/10 p-3 text-sm text-rose-400">
                      Insufficient wallet balance. Refunds and top-ups land here — please choose another method.
                    </p>
                  )}
                </motion.div>
              )}

              {/* STEP 4: Confirmation */}
              {step === 4 && confirmed && (
                <motion.div key="confirmed" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass rounded-2xl p-8 text-center">
                  <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15">
                    <TicketCheck className="h-8 w-8 text-emerald-400" />
                  </span>
                  <h2 className="mt-4 text-2xl font-bold">Booking confirmed!</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Your e-ticket has been issued. Present the PNR at the airport or check in online.</p>
                  <div className="mx-auto mt-5 flex w-fit items-center gap-3 rounded-2xl border border-dashed border-sky-400/50 bg-sky-500/5 px-6 py-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Booking reference (PNR)</p>
                      <p className="text-3xl font-extrabold tracking-widest text-sky-400">{confirmed.pnr}</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => { navigator.clipboard.writeText(confirmed.pnr); toast.success('PNR copied'); }}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="mt-6 grid gap-2 text-left sm:grid-cols-2">
                    <div className="rounded-xl bg-secondary/50 p-3 text-sm">
                      <p className="text-xs text-muted-foreground">Flight</p>
                      <p className="font-semibold">{confirmed.flight.flightNumber} · {confirmed.flight.fromCity} → {confirmed.flight.toCity}</p>
                      <p className="text-xs">{formatDateTime(confirmed.flight.departure)} · Gate {confirmed.flight.gate}</p>
                    </div>
                    <div className="rounded-xl bg-secondary/50 p-3 text-sm">
                      <p className="text-xs text-muted-foreground">Passengers & seats</p>
                      <p className="font-semibold">{confirmed.passengers.map((p: any) => `${p.firstName} (${p.seat})`).join(', ')}</p>
                      <p className="text-xs">Paid {formatPKR(confirmed.totalAmount)}</p>
                    </div>
                  </div>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Button className="bg-sky-500 text-white hover:bg-sky-600" onClick={() => navigate('/check-in')}>
                      Check in online
                    </Button>
                    {user?.role === 'passenger' && (
                      <Button variant="outline" onClick={() => navigate('/dashboard?tab=trips')}>
                        <Download className="mr-1 h-4 w-4" /> View in My Trips
                      </Button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Nav buttons */}
            {step < 4 && (
              <div className="mt-6 flex justify-between">
                <Button variant="outline" disabled={step === 1} onClick={() => setStep(step - 1)}>
                  <ArrowLeft className="mr-1 h-4 w-4" /> Back
                </Button>
                {step === 1 && (
                  <Button className="bg-sky-500 text-white hover:bg-sky-600" disabled={!seatsReady} onClick={() => setStep(2)}>
                    Continue <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                )}
                {step === 2 && (
                  <Button className="bg-sky-500 text-white hover:bg-sky-600" disabled={!detailsReady} onClick={() => setStep(3)}>
                    Continue to payment <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                )}
                {step === 3 && (
                  <Button
                    className="bg-emerald-500 text-white hover:bg-emerald-600"
                    disabled={busy || (method === 'card' && (!card.number || !card.name || !card.expiry || !card.cvv)) || ((method === 'jazzcash' || method === 'easypaisa') && !mobile) || (method === 'wallet' && user.walletBalance < total)}
                    onClick={pay}
                  >
                    {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CreditCard className="mr-2 h-4 w-4" />}
                    Pay {formatPKR(total)}
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Fare summary sidebar */}
          {step < 4 && (
            <aside>
              <div className="glass sticky top-20 rounded-2xl p-5">
                <h3 className="mb-3 font-semibold">Fare summary</h3>
                {flight && (
                  <div className="mb-3 rounded-xl bg-secondary/50 p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold">{flight.fromCity} → {flight.toCity}</p>
                      <StatusBadge status={flight.status} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{flight.flightNumber} · {formatDateTime(flight.departure)}</p>
                    <p className="text-xs text-muted-foreground">{formatTime(flight.departure)} – {formatTime(flight.arrival)} · {formatDuration(flight.durationMin)}</p>
                    {retFlight && (
                      <>
                        <Separator className="my-2" />
                        <p className="font-semibold">{retFlight.fromCity} → {retFlight.toCity} <span className="text-[10px] text-muted-foreground">(return)</span></p>
                        <p className="text-xs text-muted-foreground">{retFlight.flightNumber} · {formatDateTime(retFlight.departure)}</p>
                      </>
                    )}
                  </div>
                )}
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Seats ({selectedSeats.length + selectedRetSeats.length})</span><span>{formatPKR(subtotal)}</span></div>
                  {selectedSeats.length > 0 && (
                    <p className="text-[11px] text-muted-foreground">{selectedSeats.join(', ')}{selectedRetSeats.length ? ` + return ${selectedRetSeats.join(', ')}` : ''}</p>
                  )}
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span className="flex items-center gap-1"><Crown className="h-3 w-3" /> {user.tier} discount ({tierDiscount * 100}%)</span>
                      <span>-{formatPKR(discount)}</span>
                    </div>
                  )}
                  {baggageFee > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Extra baggage ({extraBaggageKg} kg)</span><span>{formatPKR(baggageFee)}</span></div>}
                  <div className="flex justify-between"><span className="text-muted-foreground">Taxes & fees (14%)</span><span>{formatPKR(taxes)}</span></div>
                  <Separator className="my-2" />
                  <div className="flex justify-between text-base font-bold"><span>Total</span><span className="text-sky-400">{formatPKR(total)}</span></div>
                  <p className="text-[11px] text-muted-foreground">You'll earn {Math.floor(total / 100).toLocaleString()} loyalty points</p>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
