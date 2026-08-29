import bcrypt from 'bcryptjs';
import { User, Airport, Aircraft, Flight, Booking, Payment, Notification } from './models.js';
import { seededRand } from './utils.js';

const AIRPORTS = [
  { code: 'KHI', name: 'Jinnah International Airport', city: 'Karachi', country: 'Pakistan', lat: 24.9, lng: 67.16 },
  { code: 'LHE', name: 'Allama Iqbal International Airport', city: 'Lahore', country: 'Pakistan', lat: 31.52, lng: 74.4 },
  { code: 'ISB', name: 'Islamabad International Airport', city: 'Islamabad', country: 'Pakistan', lat: 33.55, lng: 72.83 },
  { code: 'PEW', name: 'Bacha Khan International Airport', city: 'Peshawar', country: 'Pakistan', lat: 33.99, lng: 71.51 },
  { code: 'DXB', name: 'Dubai International Airport', city: 'Dubai', country: 'UAE', lat: 25.25, lng: 55.36 },
  { code: 'AUH', name: 'Zayed International Airport', city: 'Abu Dhabi', country: 'UAE', lat: 24.43, lng: 54.65 },
  { code: 'DOH', name: 'Hamad International Airport', city: 'Doha', country: 'Qatar', lat: 25.27, lng: 51.61 },
  { code: 'JED', name: 'King Abdulaziz International Airport', city: 'Jeddah', country: 'Saudi Arabia', lat: 21.68, lng: 39.16 },
  { code: 'RUH', name: 'King Khalid International Airport', city: 'Riyadh', country: 'Saudi Arabia', lat: 24.96, lng: 46.7 },
  { code: 'IST', name: 'Istanbul Airport', city: 'Istanbul', country: 'Türkiye', lat: 41.26, lng: 28.74 },
  { code: 'LHR', name: 'Heathrow Airport', city: 'London', country: 'United Kingdom', lat: 51.47, lng: -0.45 },
  { code: 'MAN', name: 'Manchester Airport', city: 'Manchester', country: 'United Kingdom', lat: 53.35, lng: -2.27 },
  { code: 'JFK', name: 'John F. Kennedy International Airport', city: 'New York', country: 'USA', lat: 40.64, lng: -73.78 },
  { code: 'YYZ', name: 'Toronto Pearson International Airport', city: 'Toronto', country: 'Canada', lat: 43.68, lng: -79.63 },
  { code: 'BKK', name: 'Suvarnabhumi Airport', city: 'Bangkok', country: 'Thailand', lat: 13.69, lng: 100.75 },
  { code: 'KUL', name: 'Kuala Lumpur International Airport', city: 'Kuala Lumpur', country: 'Malaysia', lat: 2.75, lng: 101.71 },
  { code: 'SIN', name: 'Changi Airport', city: 'Singapore', country: 'Singapore', lat: 1.36, lng: 103.99 },
  { code: 'MCT', name: 'Muscat International Airport', city: 'Muscat', country: 'Oman', lat: 23.59, lng: 58.28 },
];

const AIRCRAFT = [
  {
    model: 'Boeing 777-300ER',
    registration: 'AP-BGJ',
    config: {
      first: { rows: [1, 2], letters: ['A', 'B', 'E', 'F'] },
      business: { rows: [3, 4, 5, 6], letters: ['A', 'B', 'C', 'D', 'E', 'F'] },
      economy: { rows: Array.from({ length: 30 }, (_, i) => i + 7), letters: ['A', 'B', 'C', 'D', 'E', 'F'] },
    },
    exitRows: [16, 17, 30],
  },
  {
    model: 'Airbus A320neo',
    registration: 'AP-BLV',
    config: {
      first: { rows: [], letters: [] },
      business: { rows: [1, 2, 3], letters: ['A', 'B', 'C', 'D', 'E', 'F'] },
      economy: { rows: Array.from({ length: 26 }, (_, i) => i + 4), letters: ['A', 'B', 'C', 'D', 'E', 'F'] },
    },
    exitRows: [12, 13],
  },
  {
    model: 'Boeing 787-9 Dreamliner',
    registration: 'AP-BXA',
    config: {
      first: { rows: [1], letters: ['A', 'B', 'E', 'F'] },
      business: { rows: [2, 3, 4], letters: ['A', 'B', 'C', 'D', 'E', 'F'] },
      economy: { rows: Array.from({ length: 28 }, (_, i) => i + 5), letters: ['A', 'B', 'C', 'D', 'E', 'F'] },
    },
    exitRows: [15, 27],
  },
];

const AIRLINES = [
  { name: 'AeroReserve', prefix: 'AR' },
  { name: 'SkyWings', prefix: 'SW' },
  { name: 'CloudJet', prefix: 'CJ' },
  { name: 'NordAir', prefix: 'NA' },
];

// [from, to, durationMin, economyBase, popularity 0-1]
const ROUTES = [
  ['KHI', 'LHE', 105, 22000, 0.95], ['LHE', 'KHI', 105, 22000, 0.95],
  ['KHI', 'ISB', 115, 26000, 0.9], ['ISB', 'KHI', 115, 26000, 0.9],
  ['LHE', 'ISB', 60, 16000, 0.8], ['ISB', 'LHE', 60, 16000, 0.8],
  ['KHI', 'DXB', 130, 58000, 0.95], ['DXB', 'KHI', 125, 58000, 0.95],
  ['LHE', 'DXB', 190, 68000, 0.85], ['DXB', 'LHE', 185, 68000, 0.85],
  ['ISB', 'DXB', 200, 72000, 0.8], ['DXB', 'ISB', 195, 72000, 0.8],
  ['KHI', 'DOH', 165, 64000, 0.7], ['DOH', 'KHI', 160, 64000, 0.7],
  ['KHI', 'JED', 240, 88000, 0.85], ['JED', 'KHI', 235, 88000, 0.85],
  ['LHE', 'JED', 270, 95000, 0.8], ['JED', 'LHE', 265, 95000, 0.8],
  ['ISB', 'IST', 330, 118000, 0.7], ['IST', 'ISB', 320, 118000, 0.7],
  ['KHI', 'IST', 360, 124000, 0.65], ['IST', 'KHI', 350, 124000, 0.65],
  ['LHE', 'LHR', 490, 185000, 0.85], ['LHR', 'LHE', 475, 185000, 0.85],
  ['ISB', 'LHR', 500, 192000, 0.9], ['LHR', 'ISB', 485, 192000, 0.9],
  ['KHI', 'LHR', 510, 198000, 0.8], ['LHR', 'KHI', 495, 198000, 0.8],
  ['ISB', 'MAN', 510, 188000, 0.6], ['MAN', 'ISB', 495, 188000, 0.6],
  ['ISB', 'YYZ', 820, 285000, 0.7], ['YYZ', 'ISB', 800, 285000, 0.7],
  ['LHE', 'JFK', 860, 312000, 0.6], ['JFK', 'LHE', 840, 312000, 0.6],
  ['KHI', 'BKK', 280, 92000, 0.7], ['BKK', 'KHI', 275, 92000, 0.7],
  ['ISB', 'KUL', 350, 108000, 0.6], ['KUL', 'ISB', 345, 108000, 0.6],
  ['KHI', 'SIN', 330, 115000, 0.55], ['SIN', 'KHI', 325, 115000, 0.55],
  ['KHI', 'MCT', 95, 38000, 0.5], ['MCT', 'KHI', 90, 38000, 0.5],
  ['LHE', 'AUH', 195, 70000, 0.55], ['AUH', 'LHE', 190, 70000, 0.55],
  ['ISB', 'RUH', 235, 92000, 0.6], ['RUH', 'ISB', 230, 92000, 0.6],
  ['PEW', 'DXB', 190, 66000, 0.6], ['DXB', 'PEW', 185, 66000, 0.6],
];

const AMENITY_POOL = ['WiFi', 'In-flight meals', 'Entertainment', 'USB power', 'Extra legroom', 'Priority boarding'];

function totalSeats(config) {
  return (
    config.first.rows.length * config.first.letters.length +
    config.business.rows.length * config.business.letters.length +
    config.economy.rows.length * config.economy.letters.length
  );
}

export async function seedIfEmpty() {
  const userCount = await User.countDocuments();
  if (userCount > 0) {
    console.log('[seed] database already seeded');
    return;
  }
  console.log('[seed] seeding database…');

  // Airports
  await Airport.insertMany(
    AIRPORTS.map((a) => ({
      ...a,
      terminals: ['T1', 'T2'],
      gates: Array.from({ length: 12 }, (_, i) => `${String.fromCharCode(65 + (i % 4))}${i + 1}`),
    }))
  );
  const airportByCode = Object.fromEntries(AIRPORTS.map((a) => [a.code, a]));

  // Aircraft
  await Aircraft.insertMany(AIRCRAFT);

  // Users
  const hash = (p) => bcrypt.hashSync(p, 10);
  await User.create([
    { name: 'Admin User', email: 'admin@aeroreserve.com', passwordHash: hash('admin123'), role: 'admin', verified: true, loyaltyPoints: 0 },
    { name: 'Sara Staff', email: 'staff@aeroreserve.com', passwordHash: hash('staff123'), role: 'staff', verified: true },
    { name: 'Ali Passenger', email: 'passenger@aeroreserve.com', passwordHash: hash('passenger123'), role: 'passenger', verified: true, loyaltyPoints: 6200, walletBalance: 15000, favoriteDestinations: ['Dubai', 'Istanbul', 'London'] },
  ]);

  // Flights for the next 60 days
  const flights = [];
  const now = new Date();
  for (let day = 0; day < 60; day++) {
    const date = new Date(now);
    date.setDate(now.getDate() + day);
    for (const [from, to, dur, base, popularity] of ROUTES) {
      const rand = seededRand(`${from}-${to}-${date.toISOString().slice(0, 10)}`);
      const perDay = popularity > 0.75 ? 2 : 1;
      for (let k = 0; k < perDay; k++) {
        if (popularity < 0.6 && rand() < 0.35) continue; // less frequent on quiet routes
        const airline = AIRLINES[Math.floor(rand() * AIRLINES.length)];
        const aircraft = AIRCRAFT[Math.floor(rand() * AIRCRAFT.length)];
        const depHour = k === 0 ? Math.floor(6 + rand() * 10) : Math.floor(16 + rand() * 6);
        const depMin = [0, 15, 30, 45][Math.floor(rand() * 4)];
        const departure = new Date(date);
        departure.setHours(depHour, depMin, 0, 0);
        const arrival = new Date(departure.getTime() + dur * 60000);
        const flightNumber = `${airline.prefix}${100 + Math.floor(rand() * 880)}`;

        // pre-book some seats deterministically
        const seats = [];
        const cfg = aircraft.config;
        for (const cls of ['first', 'business', 'economy']) {
          for (const row of cfg[cls].rows) for (const l of cfg[cls].letters) seats.push(`${row}${l}`);
        }
        const bookedRatio = day === 0 ? 0.55 + rand() * 0.3 : rand() * rand() * 0.75;
        const seatsBooked = seats.filter(() => rand() < bookedRatio);

        let status = 'scheduled';
        let delayMin = 0;
        if (day === 0) {
          const r = rand();
          const depTime = departure.getTime();
          if (depTime < now.getTime()) status = arrival.getTime() < now.getTime() ? 'landed' : 'departed';
          else if (r < 0.2) status = 'boarding';
          else if (r < 0.38) { status = 'delayed'; delayMin = [15, 25, 40, 55, 70][Math.floor(rand() * 5)]; }
          else status = 'on-time';
        }
        const amenities = AMENITY_POOL.filter(() => rand() < 0.45);
        flights.push({
          flightNumber, airline: airline.name, from, to,
          fromCity: airportByCode[from].city, toCity: airportByCode[to].city,
          departure, arrival, durationMin: dur, aircraft: aircraft.model,
          stops: dur > 600 ? 1 : 0, stopCity: dur > 600 ? 'DXB' : undefined,
          baseFare: { economy: base, business: Math.round(base * 2.2), first: Math.round(base * 3.5) },
          seatsBooked, totalSeats: totalSeats(cfg), status, delayMin,
          terminal: `T${1 + Math.floor(rand() * 2)}`,
          gate: `${String.fromCharCode(65 + Math.floor(rand() * 4))}${1 + Math.floor(rand() * 12)}`,
          amenities, demandIndex: 0.92 + rand() * 0.25,
          seatConfig: { ...cfg, exitRows: aircraft.exitRows },
        });
      }
    }
  }
  await Flight.insertMany(flights);
  console.log(`[seed] created ${flights.length} flights`);
  console.log('[seed] done');
}

export async function notifyUser(userId, type, title, message) {
  await Notification.create({ user: userId, type, title, message });
}

export { Payment, Booking };
