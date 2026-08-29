import crypto from 'crypto';
import jwt from 'jsonwebtoken';

export const JWT_SECRET = process.env.JWT_SECRET || 'aeroreserve-dev-secret-change-me';

export function signToken(user) {
  return jwt.sign({ id: user._id.toString(), role: user.role, name: user.name, email: user.email }, JWT_SECRET, {
    expiresIn: '7d',
  });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

export function genPNR() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let p = '';
  for (let i = 0; i < 6; i++) p += chars[crypto.randomInt(chars.length)];
  return p;
}

export function genCode() {
  return String(crypto.randomInt(100000, 999999));
}

/* --------------------------- Seat map helpers -------------------------- */
export const CLASS_MULTIPLIER = { economy: 1, business: 2.2, first: 3.5 };

// Deterministic pseudo-random from a string seed
export function seededRand(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h = Math.imul(h ^ (h >>> 13), 3266489917);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

export function buildSeatMap(flight) {
  const cfg = flight.seatConfig;
  const seats = [];
  const exitRows = cfg.exitRows || [];
  for (const cls of ['first', 'business', 'economy']) {
    const section = cfg[cls];
    if (!section || !section.rows.length) continue;
    for (const row of section.rows) {
      for (const letter of section.letters) {
        const number = `${row}${letter}`;
        let priceAdj = 1;
        const tags = [];
        if (letter === 'A' || letter === 'F') { priceAdj += 0.04; tags.push('window'); }
        if (letter === 'C' || letter === 'D') { priceAdj += 0.02; tags.push('aisle'); }
        if (exitRows.includes(row)) { priceAdj += 0.12; tags.push('exit-row'); }
        if (cls === 'economy' && row === section.rows[0]) { priceAdj += 0.08; tags.push('front'); }
        seats.push({ number, row, letter, class: cls, priceAdj, tags });
      }
    }
  }
  return seats;
}

/* ------------------------- Dynamic pricing engine ---------------------- */
export function dynamicPrice(flight, cabinClass, seat) {
  const base = flight.baseFare[cabinClass] || flight.baseFare.economy;
  const total = flight.totalSeats || 170;
  const bookedRatio = (flight.seatsBooked?.length || 0) / total;
  let availabilityFactor = 0.92;
  if (bookedRatio >= 0.85) availabilityFactor = 1.45;
  else if (bookedRatio >= 0.7) availabilityFactor = 1.28;
  else if (bookedRatio >= 0.5) availabilityFactor = 1.12;
  else if (bookedRatio >= 0.3) availabilityFactor = 1.0;

  const daysOut = Math.max(0, (new Date(flight.departure).getTime() - Date.now()) / 86400000);
  let timeFactor = 0.95;
  if (daysOut <= 2) timeFactor = 1.5;
  else if (daysOut <= 5) timeFactor = 1.3;
  else if (daysOut <= 10) timeFactor = 1.15;
  else if (daysOut <= 21) timeFactor = 1.05;

  const demand = flight.demandIndex || 1;
  const seatAdj = seat?.priceAdj || 1;
  return Math.round((base * availabilityFactor * timeFactor * demand * seatAdj) / 100) * 100;
}

export function taxesFor(subtotal) {
  return Math.round(subtotal * 0.14);
}

/* ------------------------------ Weather -------------------------------- */
const CONDITIONS = ['Sunny', 'Partly Cloudy', 'Cloudy', 'Light Rain', 'Thunderstorms', 'Clear', 'Windy', 'Haze'];
export function weatherFor(city, date = new Date()) {
  const rand = seededRand(city.toLowerCase() + date.toISOString().slice(0, 10));
  const temp = Math.round(8 + rand() * 28);
  const condition = CONDITIONS[Math.floor(rand() * CONDITIONS.length)];
  const humidity = Math.round(30 + rand() * 55);
  const wind = Math.round(4 + rand() * 30);
  const alert = condition === 'Thunderstorms' ? 'Weather advisory: possible delays due to thunderstorms.' : null;
  return { city, temp, condition, humidity, wind, alert };
}

/* --------------------------- Refund calculation ------------------------ */
export function refundFor(booking, flight) {
  const hoursToDeparture = (new Date(flight.departure).getTime() - Date.now()) / 3600000;
  let pct = 0.5;
  if (flight.status === 'cancelled') pct = 1;
  else if (hoursToDeparture > 72) pct = 0.9;
  else if (hoursToDeparture > 24) pct = 0.75;
  else if (hoursToDeparture > 6) pct = 0.5;
  else pct = 0.25;
  return Math.round(booking.totalAmount * pct);
}

export function formatFlightNumber(n) {
  return n;
}
