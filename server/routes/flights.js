import { Router } from 'express';
import { Flight, Airport, Booking } from '../models.js';
import { buildSeatMap, dynamicPrice, weatherFor } from '../utils.js';
import { authRequired, roleRequired } from '../middleware.js';
import { notifyFlightBookedUsers } from './helpers.js';

const router = Router();

router.get('/airports', async (_req, res) => {
  const airports = await Airport.find().sort('city');
  res.json({ airports });
});

function flightSummary(f, cabinClass = 'economy') {
  const price = dynamicPrice(f, cabinClass);
  const remaining = f.totalSeats - (f.seatsBooked?.length || 0);
  return {
    id: f._id, flightNumber: f.flightNumber, airline: f.airline,
    from: f.from, to: f.to, fromCity: f.fromCity, toCity: f.toCity,
    departure: f.departure, arrival: f.arrival, durationMin: f.durationMin,
    aircraft: f.aircraft, stops: f.stops, stopCity: f.stopCity,
    price, status: f.status, delayMin: f.delayMin, terminal: f.terminal, gate: f.gate,
    amenities: f.amenities, seatsRemaining: remaining, totalSeats: f.totalSeats,
    occupancy: Math.round(((f.seatsBooked?.length || 0) / f.totalSeats) * 100),
    baseFare: f.baseFare,
  };
}

router.get('/flights/search', async (req, res) => {
  const { from, to, date, cabinClass = 'economy' } = req.query;
  if (!from || !to || !date) return res.status(400).json({ error: 'from, to and date are required' });
  const start = new Date(`${date}T00:00:00`);
  const end = new Date(`${date}T23:59:59.999`);
  const flights = await Flight.find({ from, to, departure: { $gte: start, $lte: end }, status: { $ne: 'cancelled' } }).sort('departure');
  res.json({
    flights: flights.map((f) => flightSummary(f, cabinClass)),
    weather: weatherFor((flights[0]?.toCity) || to, start),
  });
});

router.get('/flights/status-board', async (_req, res) => {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date(); end.setHours(23, 59, 59, 999);
  const flights = await Flight.find({ departure: { $gte: start, $lte: end } }).sort('departure').limit(120);
  res.json({ flights: flights.map((f) => flightSummary(f)) });
});

router.get('/flights/:id', async (req, res) => {
  const f = await Flight.findById(req.params.id);
  if (!f) return res.status(404).json({ error: 'Flight not found' });
  const seats = buildSeatMap(f).map((s) => ({
    ...s,
    booked: f.seatsBooked.includes(s.number),
    price: dynamicPrice(f, s.class, s),
  }));
  res.json({ flight: flightSummary(f), seats });
});

/* ------------------------------ Admin CRUD ----------------------------- */
router.get('/admin/flights', authRequired, roleRequired('admin', 'staff'), async (req, res) => {
  const { date, q, status } = req.query;
  const filter = {};
  if (date) {
    const start = new Date(`${date}T00:00:00`);
    const end = new Date(`${date}T23:59:59.999`);
    filter.departure = { $gte: start, $lte: end };
  }
  if (status) filter.status = status;
  if (q) filter.$or = [
    { flightNumber: new RegExp(q, 'i') },
    { fromCity: new RegExp(q, 'i') },
    { toCity: new RegExp(q, 'i') },
  ];
  const flights = await Flight.find(filter).sort('departure').limit(300);
  res.json({ flights: flights.map((f) => flightSummary(f)) });
});

router.post('/admin/flights', authRequired, roleRequired('admin'), async (req, res) => {
  try {
    const b = req.body || {};
    const template = await Flight.findOne({ from: b.from, to: b.to });
    const seatConfig = template?.seatConfig || {
      first: { rows: [], letters: [] },
      business: { rows: [1, 2, 3], letters: ['A', 'B', 'C', 'D', 'E', 'F'] },
      economy: { rows: Array.from({ length: 26 }, (_, i) => i + 4), letters: ['A', 'B', 'C', 'D', 'E', 'F'] },
      exitRows: [12, 13],
    };
    const totalSeats = template?.totalSeats || 174;
    const fromA = await Airport.findOne({ code: b.from });
    const toA = await Airport.findOne({ code: b.to });
    if (!fromA || !toA) return res.status(400).json({ error: 'Unknown airport code' });
    const departure = new Date(b.departure);
    const durationMin = Number(b.durationMin) || template?.durationMin || 120;
    const flight = await Flight.create({
      flightNumber: b.flightNumber, airline: b.airline || 'AeroReserve',
      from: b.from, to: b.to, fromCity: fromA.city, toCity: toA.city,
      departure, arrival: new Date(departure.getTime() + durationMin * 60000),
      durationMin, aircraft: b.aircraft || 'Airbus A320neo',
      baseFare: { economy: Number(b.baseFare) || 25000, business: Math.round((Number(b.baseFare) || 25000) * 2.2), first: Math.round((Number(b.baseFare) || 25000) * 3.5) },
      seatsBooked: [], totalSeats, status: 'scheduled',
      terminal: b.terminal || 'T1', gate: b.gate || 'A1',
      amenities: b.amenities || ['WiFi', 'In-flight meals'],
      demandIndex: 1, seatConfig,
    });
    res.json({ flight: flightSummary(flight) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.put('/admin/flights/:id', authRequired, roleRequired('admin', 'staff'), async (req, res) => {
  const f = await Flight.findById(req.params.id);
  if (!f) return res.status(404).json({ error: 'Flight not found' });
  const b = req.body || {};
  const oldGate = f.gate;
  const oldStatus = f.status;
  for (const key of ['flightNumber', 'airline', 'terminal', 'gate', 'status', 'aircraft']) {
    if (b[key] !== undefined) f[key] = b[key];
  }
  if (b.delayMin !== undefined) f.delayMin = Number(b.delayMin);
  if (b.departure) {
    f.departure = new Date(b.departure);
    f.arrival = new Date(f.departure.getTime() + f.durationMin * 60000);
  }
  if (b.baseFare) {
    const base = Number(b.baseFare);
    f.baseFare = { economy: base, business: Math.round(base * 2.2), first: Math.round(base * 3.5) };
  }
  await f.save();
  if (oldGate !== f.gate) await notifyFlightBookedUsers(f._id, 'gate', 'Gate change', `Flight ${f.flightNumber} now departs from gate ${f.gate}.`);
  if (oldStatus !== f.status) {
    const type = f.status === 'cancelled' ? 'cancellation' : f.status === 'delayed' ? 'delay' : 'general';
    await notifyFlightBookedUsers(f._id, type, `Flight ${f.status}`, `Flight ${f.flightNumber} status updated to ${f.status}${f.status === 'delayed' ? ` (${f.delayMin} min)` : ''}.`);
  }
  res.json({ flight: flightSummary(f) });
});

router.post('/admin/flights/:id/cancel', authRequired, roleRequired('admin'), async (req, res) => {
  const f = await Flight.findById(req.params.id);
  if (!f) return res.status(404).json({ error: 'Flight not found' });
  f.status = 'cancelled';
  await f.save();
  await notifyFlightBookedUsers(f._id, 'cancellation', 'Flight cancelled', `Flight ${f.flightNumber} (${f.fromCity} → ${f.toCity}) has been cancelled. You are eligible for a full refund.`);
  res.json({ flight: flightSummary(f) });
});

export { flightSummary };
export default router;
