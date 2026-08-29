import { Router } from 'express';
import crypto from 'crypto';
import { Flight, Booking, Payment, Notification } from '../models.js';
import { authRequired } from '../middleware.js';
import { genPNR, buildSeatMap, dynamicPrice, taxesFor, refundFor } from '../utils.js';

const router = Router();

function bookingView(b) {
  const f = b.flight;
  const rf = b.returnFlight;
  const flightInfo = (fl) => fl && {
    id: fl._id, flightNumber: fl.flightNumber, airline: fl.airline,
    from: fl.from, to: fl.to, fromCity: fl.fromCity, toCity: fl.toCity,
    departure: fl.departure, arrival: fl.arrival, durationMin: fl.durationMin,
    status: fl.status, delayMin: fl.delayMin, terminal: fl.terminal, gate: fl.gate, aircraft: fl.aircraft,
  };
  return {
    id: b._id, pnr: b.pnr, tripType: b.tripType, cabinClass: b.cabinClass,
    passengers: b.passengers, returnSeats: b.returnSeats,
    subtotal: b.subtotal, baggageFee: b.baggageFee, extraBaggageKg: b.extraBaggageKg,
    taxes: b.taxes, discount: b.discount, totalAmount: b.totalAmount, currency: b.currency,
    status: b.status, paymentStatus: b.paymentStatus, refund: b.refund,
    checkedIn: b.checkedIn, checkedInAt: b.checkedInAt, createdAt: b.createdAt,
    flight: flightInfo(f), returnFlight: flightInfo(rf),
  };
}

/* --------------------------- Create booking ---------------------------- */
router.post('/bookings', authRequired, async (req, res) => {
  try {
    const { flightId, returnFlightId, passengers, returnSeats, cabinClass, extraBaggageKg = 0, payment } = req.body || {};
    if (!flightId || !Array.isArray(passengers) || passengers.length === 0)
      return res.status(400).json({ error: 'Flight and at least one passenger are required' });
    const flight = await Flight.findById(flightId);
    if (!flight) return res.status(404).json({ error: 'Flight not found' });
    if (flight.status === 'cancelled') return res.status(400).json({ error: 'This flight has been cancelled' });
    const returnFlight = returnFlightId ? await Flight.findById(returnFlightId) : null;
    if (returnFlightId && !returnFlight) return res.status(404).json({ error: 'Return flight not found' });

    // Validate & price seats atomically
    const seatMap = buildSeatMap(flight);
    const seatByNumber = Object.fromEntries(seatMap.map((s) => [s.number, s]));
    const chosen = passengers.map((p) => p.seat);
    if (new Set(chosen).size !== chosen.length) return res.status(400).json({ error: 'Duplicate seats selected' });
    for (const seatNo of chosen) {
      if (!seatByNumber[seatNo]) return res.status(400).json({ error: `Invalid seat ${seatNo}` });
      if (flight.seatsBooked.includes(seatNo)) return res.status(409).json({ error: `Seat ${seatNo} was just taken. Please pick another.` });
    }
    let returnSeatList = [];
    if (returnFlight) {
      const rMap = buildSeatMap(returnFlight);
      const rByNumber = Object.fromEntries(rMap.map((s) => [s.number, s]));
      returnSeatList = returnSeats || [];
      for (const seatNo of returnSeatList) {
        if (!rByNumber[seatNo]) return res.status(400).json({ error: `Invalid return seat ${seatNo}` });
        if (returnFlight.seatsBooked.includes(seatNo)) return res.status(409).json({ error: `Return seat ${seatNo} was just taken.` });
      }
    }

    let subtotal = 0;
    const pricedPassengers = passengers.map((p) => {
      const seat = seatByNumber[p.seat];
      const fare = dynamicPrice(flight, seat.class, seat);
      subtotal += fare;
      return { ...p, seatClass: seat.class, fare };
    });
    if (returnFlight) {
      const rMap = buildSeatMap(returnFlight);
      const rByNumber = Object.fromEntries(rMap.map((s) => [s.number, s]));
      for (const seatNo of returnSeatList) {
        const seat = rByNumber[seatNo];
        subtotal += dynamicPrice(returnFlight, seat.class, seat);
      }
    }

    const baggageFee = Math.max(0, Number(extraBaggageKg)) * 1500;
    const tierDiscount = req.user.loyaltyPoints >= 20000 ? 0.1 : req.user.loyaltyPoints >= 5000 ? 0.05 : 0;
    const discount = Math.round(subtotal * tierDiscount);
    const taxes = taxesFor(subtotal - discount);
    const totalAmount = subtotal - discount + taxes + baggageFee;

    // Payment simulation
    const method = payment?.method || 'card';
    if (method === 'wallet') {
      if (req.user.walletBalance < totalAmount)
        return res.status(400).json({ error: 'Insufficient wallet balance' });
      req.user.walletBalance -= totalAmount;
    }

    const booking = await Booking.create({
      pnr: genPNR(), user: req.user._id,
      flight: flight._id, returnFlight: returnFlight?._id,
      passengers: pricedPassengers, returnSeats: returnSeatList,
      tripType: returnFlight ? 'round-trip' : 'one-way',
      cabinClass: cabinClass || pricedPassengers[0]?.seatClass || 'economy',
      subtotal, baggageFee, extraBaggageKg: Number(extraBaggageKg) || 0,
      taxes, discount, totalAmount,
      paymentStatus: 'paid',
    });

    flight.seatsBooked.push(...chosen);
    await flight.save();
    if (returnFlight) {
      returnFlight.seatsBooked.push(...returnSeatList);
      await returnFlight.save();
    }

    await Payment.create({
      booking: booking._id, user: req.user._id, method, amount: totalAmount,
      cardLast4: method === 'card' ? (payment?.cardNumber || '4242424242424242').replace(/\s/g, '').slice(-4) : undefined,
      reference: crypto.randomUUID(),
    });

    req.user.loyaltyPoints += Math.floor(totalAmount / 100);
    await req.user.save();

    await Notification.create({
      user: req.user._id, type: 'booking', title: 'Booking confirmed',
      message: `Your booking ${booking.pnr} on flight ${flight.flightNumber} (${flight.fromCity} → ${flight.toCity}) is confirmed. Total: PKR ${totalAmount.toLocaleString()}.`,
    });

    const full = await Booking.findById(booking._id).populate('flight returnFlight');
    res.json({ booking: bookingView(full) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* ---------------------------- My bookings ------------------------------ */
router.get('/bookings/my', authRequired, async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id }).populate('flight returnFlight').sort('-createdAt');
  res.json({ bookings: bookings.map(bookingView) });
});

router.get('/bookings/:pnr', authRequired, async (req, res) => {
  const b = await Booking.findOne({ pnr: req.params.pnr.toUpperCase() }).populate('flight returnFlight');
  if (!b) return res.status(404).json({ error: 'Booking not found' });
  const isOwner = b.user?.toString() === req.user._id.toString();
  if (!isOwner && !['admin', 'staff'].includes(req.user.role)) return res.status(403).json({ error: 'Not allowed' });
  res.json({ booking: bookingView(b) });
});

/* --------------------- Cancellation & refund request ------------------- */
router.post('/bookings/:pnr/cancel', authRequired, async (req, res) => {
  const b = await Booking.findOne({ pnr: req.params.pnr.toUpperCase() }).populate('flight returnFlight');
  if (!b) return res.status(404).json({ error: 'Booking not found' });
  if (b.user?.toString() !== req.user._id.toString() && req.user.role !== 'admin')
    return res.status(403).json({ error: 'Not allowed' });
  if (b.status !== 'confirmed') return res.status(400).json({ error: 'Booking is not active' });

  const amount = refundFor(b, b.flight);
  b.status = 'cancelled';
  b.refund = { requestedAt: new Date(), amount, reason: req.body?.reason || '', status: 'pending' };
  b.paymentStatus = 'refund-pending';
  await b.save();

  // free the seats
  const flight = await Flight.findById(b.flight._id);
  if (flight) {
    flight.seatsBooked = flight.seatsBooked.filter((s) => !b.passengers.some((p) => p.seat === s));
    await flight.save();
  }
  if (b.returnFlight) {
    const rf = await Flight.findById(b.returnFlight._id);
    if (rf) {
      rf.seatsBooked = rf.seatsBooked.filter((s) => !(b.returnSeats || []).includes(s));
      await rf.save();
    }
  }

  await Notification.create({
    user: b.user, type: 'refund', title: 'Cancellation received',
    message: `Booking ${b.pnr} cancelled. Refund of PKR ${amount.toLocaleString()} is pending approval.`,
  });
  res.json({ booking: bookingView(await Booking.findById(b._id).populate('flight returnFlight')) });
});

/* ------------------------------- Check-in ------------------------------ */
router.post('/bookings/:pnr/checkin', authRequired, async (req, res) => {
  const b = await Booking.findOne({ pnr: req.params.pnr.toUpperCase() }).populate('flight returnFlight');
  if (!b) return res.status(404).json({ error: 'Booking not found' });
  if (b.user?.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'Not allowed' });
  if (b.status !== 'confirmed') return res.status(400).json({ error: 'Only confirmed bookings can be checked in' });
  if (b.flight.status === 'cancelled') return res.status(400).json({ error: 'Flight was cancelled' });
  const hours = (new Date(b.flight.departure).getTime() - Date.now()) / 3600000;
  if (hours > 48) return res.status(400).json({ error: 'Online check-in opens 48 hours before departure' });
  if (hours < -2) return res.status(400).json({ error: 'This flight has already departed' });

  b.checkedIn = true;
  b.checkedInAt = new Date();
  b.passengers = b.passengers.map((p, i) => ({ ...p.toObject?.() || p, checkedIn: true, boardingGroup: p.seatClass === 'first' ? 'A' : p.seatClass === 'business' ? 'B' : ['C', 'D', 'E'][i % 3] }));
  await b.save();
  await Notification.create({
    user: b.user, type: 'checkin', title: 'Check-in complete',
    message: `You are checked in for flight ${b.flight.flightNumber}. Your boarding pass is ready.`,
  });
  res.json({ booking: bookingView(await Booking.findById(b._id).populate('flight returnFlight')) });
});

/* --------------------------- Payment history --------------------------- */
router.get('/payments/my', authRequired, async (req, res) => {
  const payments = await Payment.find({ user: req.user._id }).populate({ path: 'booking', select: 'pnr' }).sort('-createdAt');
  res.json({
    payments: payments.map((p) => ({
      id: p._id, pnr: p.booking?.pnr, method: p.method, amount: p.amount,
      status: p.status, cardLast4: p.cardLast4, reference: p.reference, createdAt: p.createdAt,
    })),
  });
});

/* ----------------------------- Notifications --------------------------- */
router.get('/notifications', authRequired, async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id }).sort('-createdAt').limit(50);
  const unread = await Notification.countDocuments({ user: req.user._id, read: false });
  res.json({ notifications, unread });
});

router.put('/notifications/read', authRequired, async (req, res) => {
  await Notification.updateMany({ user: req.user._id }, { read: true });
  res.json({ ok: true });
});

export default router;
