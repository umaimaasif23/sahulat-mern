const Booking = require('../models/Booking');
const BookingStatusHistory = require('../models/BookingStatusHistory');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// Public tracking page: limited info only (no address, phone, price or names)
exports.track = asyncHandler(async (req, res) => {
  const b = await Booking.findOne({ trackingNo: String(req.params.trackingNo).toUpperCase() });
  if (!b) throw new ApiError(404, 'No booking found with this tracking number');
  const history = await BookingStatusHistory.find({ booking: b._id }).sort({ createdAt: 1 }).select('status createdAt');
  res.json({
    booking: { trackingNo: b.trackingNo, serviceName: b.serviceName, category: b.category, area: b.area, status: b.status, scheduledAt: b.scheduledAt },
    history: history.map((h) => ({ status: h.status, at: h.createdAt })),
  });
});
