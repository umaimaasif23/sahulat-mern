const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { STATUSES, CATEGORIES, AREAS } = require('../config/constants');

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.stats = asyncHandler(async (req, res) => {
  const group = (field) => Booking.aggregate([{ $group: { _id: `$${field}`, count: { $sum: 1 } } }, { $sort: { count: -1 } }]);
  const since = new Date(); since.setDate(since.getDate() - 13); since.setHours(0, 0, 0, 0);
  const [byStatus, byCategory, byArea, revenueAgg, revenueByDay, totalBookings, users, pendingProviders, recent] = await Promise.all([
    group('status'), group('category'), group('area'),
    Payment.aggregate([{ $match: { status: 'Paid' } }, { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $match: { status: 'Paid', paidAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt' } }, total: { $sum: '$amount' } } },
      { $sort: { _id: 1 } },
    ]),
    Booking.countDocuments(),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    ProviderProfile.countDocuments({ status: 'pending' }),
    Booking.find().sort({ createdAt: -1 }).limit(6).populate('customer', 'name'),
  ]);
  res.json({
    totalBookings, pendingProviders,
    revenue: revenueAgg[0]?.total || 0, paidCount: revenueAgg[0]?.count || 0,
    byStatus, byCategory, byArea, revenueByDay,
    users: Object.fromEntries(users.map((u) => [u._id, u.count])),
    recent,
  });
});

exports.bookings = asyncHandler(async (req, res) => {
  const { q, status, category, area, from, to } = req.query;
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Number(req.query.limit) || 10, 1000);
  const filter = {};
  if (STATUSES.includes(status)) filter.status = status;
  if (CATEGORIES.includes(category)) filter.category = category;
  if (AREAS.includes(area)) filter.area = area;
  if (from || to) {
    filter.createdAt = {};
    if (from && !Number.isNaN(new Date(from))) filter.createdAt.$gte = new Date(from);
    if (to && !Number.isNaN(new Date(to))) { const d = new Date(to); d.setHours(23, 59, 59, 999); filter.createdAt.$lte = d; }
    if (!Object.keys(filter.createdAt).length) delete filter.createdAt;
  }
  if (q && q.trim()) {
    const rx = new RegExp(esc(q.trim().slice(0, 50)), 'i');
    const people = await User.find({ $or: [{ name: rx }, { email: rx }] }).select('_id').limit(100);
    const ids = people.map((p) => p._id);
    filter.$or = [{ trackingNo: rx }, { serviceName: rx }, { customer: { $in: ids } }, { provider: { $in: ids } }];
  }
  const [total, bookings] = await Promise.all([
    Booking.countDocuments(filter),
    Booking.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
      .populate('customer', 'name email').populate('provider', 'name'),
  ]);
  res.json({ bookings, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
});

exports.users = asyncHandler(async (req, res) => {
  const filter = {};
  if (['customer', 'provider', 'admin'].includes(req.query.role)) filter.role = req.query.role;
  if (req.query.q && req.query.q.trim()) {
    const rx = new RegExp(esc(req.query.q.trim().slice(0, 50)), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({ users });
});

exports.setActive = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid id');
  if (String(req.params.id) === String(req.user._id)) throw new ApiError(400, 'You cannot deactivate your own account');
  const user = await User.findByIdAndUpdate(req.params.id, { isActive: !!req.body.isActive }, { new: true });
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ user });
});
