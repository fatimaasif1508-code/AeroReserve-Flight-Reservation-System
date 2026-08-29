const TOKEN_KEY = 'aeroreserve_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(options.headers as any) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`/api${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

export const api = {
  get: <T = any>(path: string) => request<T>(path),
  post: <T = any>(path: string, body?: any) => request<T>(path, { method: 'POST', body: JSON.stringify(body ?? {}) }),
  put: <T = any>(path: string, body?: any) => request<T>(path, { method: 'PUT', body: JSON.stringify(body ?? {}) }),
  del: <T = any>(path: string) => request<T>(path, { method: 'DELETE' }),
};

/* -------------------------------- Types -------------------------------- */
export interface Airport {
  _id: string; code: string; name: string; city: string; country: string;
  terminals: string[]; gates: string[]; lat: number; lng: number;
}

export interface FlightSummary {
  id: string; flightNumber: string; airline: string;
  from: string; to: string; fromCity: string; toCity: string;
  departure: string; arrival: string; durationMin: number;
  aircraft: string; stops: number; stopCity?: string;
  price: number; status: FlightStatus; delayMin: number;
  terminal: string; gate: string; amenities: string[];
  seatsRemaining: number; totalSeats: number; occupancy: number;
  baseFare: { economy: number; business: number; first: number };
}

export type FlightStatus = 'scheduled' | 'on-time' | 'boarding' | 'delayed' | 'departed' | 'landed' | 'cancelled';

export interface Seat {
  number: string; row: number; letter: string;
  class: 'economy' | 'business' | 'first';
  priceAdj: number; tags: string[]; booked: boolean; price: number;
}

export interface Passenger {
  firstName: string; lastName: string; passport: string; dob: string; nationality: string;
  seat?: string; seatClass?: string; fare?: number;
  checkedIn?: boolean; boarded?: boolean; verified?: boolean; boardingGroup?: string;
}

export interface Booking {
  id: string; pnr: string; tripType: 'one-way' | 'round-trip'; cabinClass: string;
  passengers: Passenger[]; returnSeats: string[];
  subtotal: number; baggageFee: number; extraBaggageKg: number;
  taxes: number; discount: number; totalAmount: number; currency: string;
  status: 'confirmed' | 'cancelled' | 'completed';
  paymentStatus: 'paid' | 'refunded' | 'refund-pending' | 'unpaid';
  refund: { requestedAt?: string; amount?: number; reason?: string; status: 'none' | 'pending' | 'approved' | 'rejected' | 'processed'; processedAt?: string };
  checkedIn: boolean; checkedInAt?: string; createdAt: string;
  flight: FlightSummary; returnFlight?: FlightSummary | null;
}

export interface UserProfile {
  id: string; name: string; email: string; role: 'passenger' | 'staff' | 'admin';
  phone: string; verified: boolean; loyaltyPoints: number; tier: string;
  walletBalance: number; savedPassengers: Passenger[]; favoriteDestinations: string[]; createdAt: string;
}

export interface AppNotification {
  _id: string; type: string; title: string; message: string; read: boolean; createdAt: string;
}

export interface Weather {
  city: string; temp: number; condition: string; humidity: number; wind: number; alert: string | null;
}
