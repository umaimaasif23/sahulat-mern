const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const ProviderProfile = require('../models/ProviderProfile');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// OWNERSHIP check: loads the booking and makes sure the current user may touch it.
// customer -> own booking, provider -> assigned booking (or open job matching their verified category), admin -> all
module.exports = asyncHandler(async (req, res, next) => {
  const id = req.params.id || req.params.bookingId;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid booking id');
  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  const u = req.user;
  let allowed = false;
  if (u.role === 'admin') allowed = true;
  else if (u.role === 'customer') allowed = String(booking.customer) === String(u._id);
  else if (u.role === 'provider') {
    if (booking.provider) allowed = String(booking.provider) === String(u._id);
    else if (booking.status === 'Requested') {
      const profile = await ProviderProfile.findOne({ user: u._id, status: 'verified' });
      allowed = !!profile && profile.category === booking.category &&
        (!booking.preferredProvider || String(booking.preferredProvider) === String(u._id));
    }
  }
  if (!allowed) throw new ApiError(403, 'You do not have access to this booking');
  req.booking = booking;
  next();
});
