import { Router } from 'express';
import { User, Booking, Flight, Payment, Notification } from '../models.js';
import { authRequired, roleRequired } from '../middleware.js';
import { publicUser } from '../middleware.js';

const router = Router();
router.use(authRequired, roleRequired('admin'));

/* ------------------------------ Analytics ------------------------------ */
router.get('/stats', async (_req, res) => {
  const [users, flights, bookings, payments] = await Promise.all([
    User.countDocuments(), Flight.countDocuments(), Booking.countDocuments(),
    Payment.find({ status: 'success' }),
  ]);
  const totalRevenue = payments.reduce((s, p) => s + p.amount, 0);
  const cancelled = await Booking.countDocuments({ status: 'cancelled' });

  // Revenue by month (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  const monthly = await Payment.aggregate([
    { $match: { status: 'success', createdAt: { $gte: sixMonthsAgo } } },
    { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, revenue: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { '_id.y': 1, '_id.m': 1 } },
  ]);
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const revenueByMonth = monthly.map((r) => ({ month: monthNames[r._id.m - 1], revenue: r.revenue, bookings: r.count }));

  // Bookings trend (last 14 days)
  const twoWeeksAgo = new Date(Date.now() - 13 * 86400000);
  twoWeeksAgo.setHours(0, 0, 0, 0);
  const trend = await Booking.aggregate([
    { $match: { createdAt: { $gte: twoWeeksAgo } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
    { $sort: { _id: 1 } },
  ]);
  const bookingsTrend = trend.map((t) => ({ date: t._id.slice(5), bookings: t.count, revenue: t.revenue }));

  // Popular routes
  const routes = await Booking.aggregate([
    { $lookup: { from: 'flights', localField: 'flight', foreignField: '_id', as: 'f' } },
    { $unwind: '$f' },
    { $group: { _id: { from: '$f.fromCity', to: '$f.toCity' }, bookings: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
    { $sort: { bookings: -1 } }, { $limit: 6 },
  ]);
  const popularRoutes = routes.map((r) => ({ route: `${r._id.from} → ${r._id.to}`, bookings: r.bookings, revenue: r.revenue }));

  // Occupancy of upcoming flights
  const upcoming = await Flight.find({ departure: { $gte: new Date() } }).limit(500);
  const occupancy = upcoming.length
    ? Math.round(upcoming.reduce((s, f) => s + (f.seatsBooked.length / f.totalSeats) * 100, 0) / upcoming.length)
    : 0;

  // Cabin class distribution
  const classDist = await Booking.aggregate([
    { $unwind: '$passengers' },
    { $group: { _id: '$passengers.seatClass', count: { $sum: 1 } } },
  ]);

  const refundsPending = await Booking.countDocuments({ 'refund.status': 'pending' });

  res.json({
    totals: { users, flights, bookings, totalRevenue, cancelled, occupancy, refundsPending },
    revenueByMonth, bookingsTrend, popularRoutes,
    classDistribution: classDist.map((c) => ({ name: c._id || 'economy', value: c.count })),
  });
});

/* --------------------------- User management --------------------------- */
router.get('/users', async (req, res) => {
  const { q } = req.query;
  const filter = q ? { $or: [{ name: new RegExp(q, 'i') }, { email: new RegExp(q, 'i') }] } : {};
  const users = await User.find(filter).sort('-createdAt').limit(200);
  res.json({ users: users.map(publicUser) });
});

router.put('/users/:id/role', async (req, res) => {
  const { role } = req.body || {};
  if (!['passenger', 'staff', 'admin'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.role = role;
  await user.save();
  res.json({ user: publicUser(user) });
});

router.delete('/users/:id', async (req, res) => {
  if (req.params.id === req.user._id.toString()) return res.status(400).json({ error: 'You cannot delete your own account' });
  await User.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

/* --------------------------- All bookings ------------------------------ */
router.get('/bookings', async (req, res) => {
  const { q, status } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (q) filter.pnr = new RegExp(q, 'i');
  const bookings = await Booking.find(filter).populate('flight', 'flightNumber fromCity toCity departure').populate('user', 'name email').sort('-createdAt').limit(300);
  res.json({
    bookings: bookings.map((b) => ({
      id: b._id, pnr: b.pnr, user: b.user ? { name: b.user.name, email: b.user.email } : null,
      flight: b.flight, totalAmount: b.totalAmount, status: b.status,
      paymentStatus: b.paymentStatus, refund: b.refund, passengers: b.passengers.length, createdAt: b.createdAt,
    })),
  });
});

/* --------------------------- Refund workflow --------------------------- */
router.get('/refunds', async (_req, res) => {
  const bookings = await Booking.find({ 'refund.status': { $in: ['pending', 'approved', 'rejected', 'processed'] } })
    .populate('flight', 'flightNumber fromCity toCity departure')
    .populate('user', 'name email')
    .sort('-refund.requestedAt').limit(100);
  res.json({
    refunds: bookings.map((b) => ({
      id: b._id, pnr: b.pnr, user: b.user, flight: b.flight, totalAmount: b.totalAmount,
      refund: b.refund, createdAt: b.createdAt,
    })),
  });
});

router.put('/refunds/:bookingId', async (req, res) => {
  const { action } = req.body || {}; // approve | reject
  const b = await Booking.findById(req.params.bookingId);
  if (!b || !b.refund || b.refund.status === 'none') return res.status(404).json({ error: 'Refund request not found' });
  if (action === 'approve') {
    b.refund.status = 'processed';
    b.refund.processedAt = new Date();
    b.paymentStatus = 'refunded';
    await Payment.updateMany({ booking: b._id }, { status: 'refunded' });
    const user = await User.findById(b.user);
    if (user) {
      user.walletBalance += b.refund.amount; // refund lands in the AeroReserve wallet
      await user.save();
    }
    await Notification.create({ user: b.user, type: 'refund', title: 'Refund processed', message: `Your refund of PKR ${b.refund.amount.toLocaleString()} for booking ${b.pnr} has been credited to your wallet.` });
  } else if (action === 'reject') {
    b.refund.status = 'rejected';
    b.refund.processedAt = new Date();
    b.status = 'confirmed';
    b.paymentStatus = 'paid';
    await Notification.create({ user: b.user, type: 'refund', title: 'Refund rejected', message: `Your refund request for booking ${b.pnr} was rejected. Your booking remains active.` });
  } else {
    return res.status(400).json({ error: 'Invalid action' });
  }
  await b.save();
  res.json({ ok: true });
});

export default router;
