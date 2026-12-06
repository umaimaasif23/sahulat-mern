const mongoose = require('mongoose');
const { CATEGORIES, AREAS, STATUSES } = require('../config/constants');

const bookingSchema = new mongoose.Schema({
  trackingNo: { type: String, unique: true, required: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  preferredProvider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  serviceName: { type: String, required: true },
  category: { type: String, enum: CATEGORIES, required: true, index: true },
  area: { type: String, enum: AREAS, required: true, index: true },
  address: { type: String, required: true, trim: true, minlength: 8, maxlength: 250 },
  scheduledAt: { type: Date, required: true },
  notes: { type: String, maxlength: 500, default: '' },
  price: { type: Number, required: true, min: 0 },
  status: { type: String, enum: STATUSES, default: 'Requested', index: true },
  paymentStatus: { type: String, enum: ['Unpaid', 'Paid', 'Refunded'], default: 'Unpaid' },
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);
