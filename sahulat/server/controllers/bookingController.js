const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const BookingStatusHistory = require('../models/BookingStatusHistory');
const Service = require('../models/Service');
const ProviderProfile = require('../models/ProviderProfile');
const Payment = require('../models/Payment');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { notify, notifyMany } = require('../services/notify');
const { nextTrackingNo, addHistory } = require('../services/bookingService');
const { applyWallet } = require('../services/wallet');
const { AREAS, STATUSES, FLOW } = require('../config/constants');

exports.create = asyncHandler(async (req, res) => {
  const { serviceId, area, address, scheduledAt, notes = '', preferredProvider } = req.body;
  if (!mongoose.isValidObjectId(serviceId)) throw new ApiError(400, 'Choose a service');
  const service = await Service.findOne({ _id: serviceId, isActive: true });
  if (!service) throw new ApiError(404, 'Service not found');
  if (!AREAS.includes(area)) throw new ApiError(400, 'Choose a valid area');
  if (!address || address.trim().length < 8) throw new ApiError(400, 'Enter a complete address (at least 8 characters)');
  const when = new Date(scheduledAt);
  if (Number.isNaN(when.getTime()) || when.getTime() < Date.now() + 5 * 60 * 1000)
    throw new ApiError(400, 'Choose a date and time in the future');

  let preferred = null;
  if (preferredProvider) {
    if (!mongoose.isValidObjectId(preferredProvider)) throw new ApiError(400, 'Invalid provider');
    const p = await ProviderProfile.findOne({ user: preferredProvider, status: 'verified', category: service.category });
    if (!p) throw new ApiError(400, 'That provider is not verified for this service');
    preferred = p.user;
  }

  const booking = await Booking.create({
    trackingNo: await nextTrackingNo(), customer: req.user._id, preferredProvider: preferred,
    service: service._id, serviceName: service.name, category: service.category,
    area, address: address.trim(), scheduledAt: when, notes, price: service.basePrice,
  });
  await addHistory(booking, 'Requested', req.user, 'Booking created');

  // New-job alert for matching verified providers
  const filter = { status: 'verified', category: service.category };
  if (preferred) filter.user = preferred;
  const matches = await ProviderProfile.find(filter).select('user');
  await notifyMany(matches.map((m) => m.user), {
    type: 'new_job', title: 'New job available', booking: booking._id,
    message: `${service.name} in ${area} - Rs. ${service.basePrice} (${booking.trackingNo})`,
  });
  await notify(req.user._id, {
    type: 'status', title: 'Booking placed', booking: booking._id,
    message: `${booking.trackingNo} is waiting for a provider to accept.`,
  });
  res.status(201).json({ booking });
});

exports.list = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'customer') filter.customer = req.user._id;
  else if (req.user.role === 'provider') filter.provider = req.user._id;
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const bookings = await Booking.find(filter).sort({ createdAt: -1 }).limit(200)
    .populate('provider', 'name').populate('customer', 'name');
  res.json({ bookings });
});

// Open jobs for a verified provider (address hidden until accepted)
exports.available = asyncHandler(async (req, res) => {
  const profile = await ProviderProfile.findOne({ user: req.user._id, status: 'verified' });
  if (!profile) return res.json({ bookings: [], verified: false });
  const bookings = await Booking.find({
    status: 'Requested', provider: null, category: profile.category,
    $or: [{ preferredProvider: null }, { preferredProvider: req.user._id }],
  }).sort({ createdAt: -1 }).limit(50).select('-address -notes');
  res.json({ bookings, verified: true });
});

exports.getOne = asyncHandler(async (req, res) => {
  const b = await Booking.findById(req.booking._id).populate('customer', 'name phone').populate('provider', 'name phone');
  const history = await BookingStatusHistory.find({ booking: b._id }).sort({ createdAt: 1 }).populate('changedBy', 'name');
  const payment = await Payment.findOne({ booking: b._id });
  let providerVerified = false;
  if (b.provider) providerVerified = !!(await ProviderProfile.exists({ user: b.provider._id, status: 'verified' }));
  const out = b.toObject();
  if (req.user.role === 'provider' && !b.provider) { // not accepted yet: hide private details
    out.address = 'Shared after you accept the job';
    out.customer = { name: out.customer.name };
    delete out.notes;
  }
  res.json({ booking: out, history, payment, providerVerified });
});

exports.changeStatus = asyncHandler(async (req, res) => {
  const { status: next, note = '' } = req.body;
  const b = req.booking;
  const u = req.user;
  if (!STATUSES.includes(next)) throw new ApiError(400, 'Invalid status');
  if (!FLOW[b.status].includes(next)) throw new ApiError(400, `A booking cannot move from "${b.status}" to "${next}"`);

  if (u.role === 'customer' && !(next === 'Cancelled' && ['Requested', 'Accepted'].includes(b.status)))
    throw new ApiError(403, 'You can only cancel a booking before the provider is on the way');
  if (u.role === 'provider' && !b.provider && next !== 'Accepted')
    throw new ApiError(403, 'Accept the job first');

  const claim = u.role === 'provider' && next === 'Accepted';
  const filter = { _id: b._id, status: b.status };
  const update = { status: next };
  if (claim) { filter.provider = null; update.provider = u._id; }
  const updated = await Booking.findOneAndUpdate(filter, update, { new: true });
  if (!updated) throw new ApiError(409, 'This booking was just updated by someone else. Refresh and try again.');
  await addHistory(updated, next, u, String(note).slice(0, 300));

  // Refund wallet payment on cancellation
  if (next === 'Cancelled' && updated.paymentStatus === 'Paid') {
    const pay = await Payment.findOneAndUpdate({ booking: updated._id, status: 'Paid' }, { status: 'Refunded' });
    if (pay) {
      await applyWallet(updated.customer, pay.amount, 'refund', updated.trackingNo);
      updated.paymentStatus = 'Refunded';
      await updated.save();
    }
  }

  const ref = { booking: updated._id };
  if (u.role !== 'customer') {
    await notify(updated.customer, { ...ref, type: 'status', title: `Booking ${next}`, message: `${updated.trackingNo} (${updated.serviceName}) is now ${next}.` });
  }
  if (updated.provider && String(updated.provider) !== String(u._id)) {
    await notify(updated.provider, { ...ref, type: 'status', title: `Booking ${next}`, message: `${updated.trackingNo} (${updated.serviceName}) is now ${next}.` });
  }
  res.json({ booking: updated });
});
