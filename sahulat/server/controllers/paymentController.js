const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { applyWallet } = require('../services/wallet');
const { notify } = require('../services/notify');

// Pay a booking from the wallet. Safe to retry: same Idempotency-Key never charges twice.
exports.pay = asyncHandler(async (req, res) => {
  const key = req.get('Idempotency-Key');
  if (!key || key.length < 8 || key.length > 100) throw new ApiError(400, 'Idempotency-Key header is required (8-100 characters)');
  const { bookingId } = req.body;
  if (!mongoose.isValidObjectId(bookingId)) throw new ApiError(400, 'Invalid booking id');

  const replay = async (payment) => {
    const u = await User.findById(req.user._id);
    return res.status(200).json({ payment, balance: u.walletBalance, replayed: true });
  };

  const existing = await Payment.findOne({ customer: req.user._id, idempotencyKey: key });
  if (existing) {
    if (String(existing.booking) !== String(bookingId)) throw new ApiError(422, 'This Idempotency-Key was already used for a different booking');
    return replay(existing);
  }

  const booking = await Booking.findById(bookingId);
  if (!booking || String(booking.customer) !== String(req.user._id)) throw new ApiError(403, 'You can only pay for your own bookings');
  if (booking.status === 'Cancelled') throw new ApiError(400, 'A cancelled booking cannot be paid');
  if (booking.paymentStatus !== 'Unpaid') throw new ApiError(409, 'This booking is already paid');

  let payment;
  try {
    payment = await Payment.create({
      booking: booking._id, customer: req.user._id, provider: booking.provider, amount: booking.price,
      idempotencyKey: key, receiptNo: `RC-${booking.trackingNo}`, status: 'Pending',
    });
  } catch (e) {
    if (e.code === 11000) { // concurrent retry or double click
      const again = await Payment.findOne({ customer: req.user._id, idempotencyKey: key });
      if (again) return replay(again);
      throw new ApiError(409, 'This booking is already paid');
    }
    throw e;
  }

  const user = await applyWallet(req.user._id, -booking.price, 'payment', booking.trackingNo);
  if (!user) {
    await Payment.deleteOne({ _id: payment._id });
    throw new ApiError(402, 'Insufficient wallet balance. Top up your wallet and try again.');
  }
  payment.status = 'Paid';
  payment.paidAt = new Date();
  await payment.save();
  booking.paymentStatus = 'Paid';
  await booking.save();

  await notify(req.user._id, { type: 'payment', title: 'Payment received', booking: booking._id, message: `Rs. ${booking.price} paid for ${booking.trackingNo}.` });
  if (booking.provider) await notify(booking.provider, { type: 'payment', title: 'Customer paid', booking: booking._id, message: `${booking.trackingNo} has been paid.` });
  res.status(201).json({ payment, balance: user.walletBalance });
});

exports.receipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({ booking: req.booking._id });
  if (!payment) throw new ApiError(404, 'No payment found for this booking yet');
  const booking = await Booking.findById(req.booking._id).populate('customer', 'name email phone').populate('provider', 'name');
  res.json({ payment, booking });
});
