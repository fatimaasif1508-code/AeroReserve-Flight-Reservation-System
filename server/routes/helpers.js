import { Booking, Notification } from '../models.js';

export async function notifyFlightBookedUsers(flightId, type, title, message) {
  const bookings = await Booking.find({ flight: flightId, status: 'confirmed' });
  const seen = new Set();
  for (const b of bookings) {
    const uid = b.user?.toString();
    if (!uid || seen.has(uid)) continue;
    seen.add(uid);
    await Notification.create({ user: b.user, type, title, message });
  }
}
