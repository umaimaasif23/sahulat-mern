const Counter = require('../models/Counter');
const BookingStatusHistory = require('../models/BookingStatusHistory');

// SH-2026-0001 style number, atomic counter per year
exports.nextTrackingNo = async (year = new Date().getFullYear()) => {
  const c = await Counter.findOneAndUpdate({ _id: `booking-${year}` }, { $inc: { seq: 1 } }, { new: true, upsert: true });
  return `SH-${year}-${String(c.seq).padStart(4, '0')}`;
};
exports.addHistory = (booking, status, user, note = '') =>
  BookingStatusHistory.create({ booking: booking._id || booking, status, changedBy: user._id || user, role: user.role, note });
