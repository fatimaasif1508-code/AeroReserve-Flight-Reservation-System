import mongoose from 'mongoose';

const { Schema, model } = mongoose;

/* ------------------------------- User ---------------------------------- */
const savedPassengerSchema = new Schema(
  {
    firstName: String,
    lastName: String,
    passport: String,
    dob: String,
    nationality: String,
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['passenger', 'staff', 'admin'], default: 'passenger' },
    phone: String,
    verified: { type: Boolean, default: false },
    verifyCode: String,
    resetCode: String,
    loyaltyPoints: { type: Number, default: 0 },
    walletBalance: { type: Number, default: 0 },
    savedPassengers: [savedPassengerSchema],
    favoriteDestinations: [String],
    lastLoginAt: Date,
  },
  { timestamps: true }
);
userSchema.methods.tier = function () {
  if (this.loyaltyPoints >= 20000) return 'Platinum';
  if (this.loyaltyPoints >= 5000) return 'Gold';
  return 'Silver';
};

/* ------------------------------ Airport -------------------------------- */
const airportSchema = new Schema({
  code: { type: String, unique: true },
  name: String,
  city: String,
  country: String,
  terminals: [String],
  gates: [String],
  lat: Number,
  lng: Number,
});

/* ------------------------------ Aircraft ------------------------------- */
const aircraftSchema = new Schema({
  model: String,
  registration: String,
  config: {
    first: { rows: [Number], letters: [String] },
    business: { rows: [Number], letters: [String] },
    economy: { rows: [Number], letters: [String] },
  },
});

/* ------------------------------- Flight -------------------------------- */
const flightSchema = new Schema(
  {
    flightNumber: { type: String, index: true },
    airline: String,
    airlineLogo: String,
    from: { type: String, index: true },
    to: { type: String, index: true },
    fromCity: String,
    toCity: String,
    departure: { type: Date, index: true },
    arrival: Date,
    durationMin: Number,
    aircraft: String,
    stops: { type: Number, default: 0 },
    stopCity: String,
    baseFare: { economy: Number, business: Number, first: Number },
    seatsBooked: { type: [String], default: [] },
    totalSeats: Number,
    status: {
      type: String,
      enum: ['scheduled', 'on-time', 'boarding', 'delayed', 'departed', 'landed', 'cancelled'],
      default: 'scheduled',
    },
    delayMin: { type: Number, default: 0 },
    terminal: String,
    gate: String,
    amenities: [String],
    demandIndex: { type: Number, default: 1 },
    seatConfig: Schema.Types.Mixed,
  },
  { timestamps: true }
);
flightSchema.index({ from: 1, to: 1, departure: 1 });

/* ------------------------------ Booking -------------------------------- */
const passengerSchema = new Schema(
  {
    firstName: String,
    lastName: String,
    passport: String,
    dob: String,
    nationality: String,
    seat: String,
    seatClass: String,
    fare: Number,
    checkedIn: { type: Boolean, default: false },
    boarded: { type: Boolean, default: false },
    boardingGroup: String,
    verified: { type: Boolean, default: false },
  },
  { _id: false }
);

const bookingSchema = new Schema(
  {
    pnr: { type: String, unique: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    flight: { type: Schema.Types.ObjectId, ref: 'Flight' },
    returnFlight: { type: Schema.Types.ObjectId, ref: 'Flight' },
    passengers: [passengerSchema],
    returnSeats: [String],
    tripType: { type: String, enum: ['one-way', 'round-trip'], default: 'one-way' },
    cabinClass: String,
    subtotal: Number,
    baggageFee: { type: Number, default: 0 },
    extraBaggageKg: { type: Number, default: 0 },
    taxes: Number,
    discount: { type: Number, default: 0 },
    totalAmount: Number,
    currency: { type: String, default: 'PKR' },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled', 'completed'],
      default: 'confirmed',
      index: true,
    },
    paymentStatus: { type: String, enum: ['paid', 'refunded', 'refund-pending', 'unpaid'], default: 'unpaid' },
    refund: {
      requestedAt: Date,
      amount: Number,
      reason: String,
      status: { type: String, enum: ['none', 'pending', 'approved', 'rejected', 'processed'], default: 'none' },
      processedAt: Date,
    },
    checkedIn: { type: Boolean, default: false },
    checkedInAt: Date,
  },
  { timestamps: true }
);

/* ------------------------------ Payment -------------------------------- */
const paymentSchema = new Schema(
  {
    booking: { type: Schema.Types.ObjectId, ref: 'Booking' },
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    method: { type: String, enum: ['card', 'wallet', 'jazzcash', 'easypaisa'] },
    amount: Number,
    currency: { type: String, default: 'PKR' },
    status: { type: String, enum: ['success', 'refunded', 'failed'], default: 'success' },
    cardLast4: String,
    reference: String,
  },
  { timestamps: true }
);

/* ---------------------------- Notification ----------------------------- */
const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    type: { type: String, enum: ['booking', 'delay', 'gate', 'cancellation', 'reminder', 'refund', 'checkin', 'general'], default: 'general' },
    title: String,
    message: String,
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const User = model('User', userSchema);
export const Airport = model('Airport', airportSchema);
export const Aircraft = model('Aircraft', aircraftSchema);
export const Flight = model('Flight', flightSchema);
export const Booking = model('Booking', bookingSchema);
export const Payment = model('Payment', paymentSchema);
export const Notification = model('Notification', notificationSchema);
