const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true }, // one payment per booking
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  amount: { type: Number, required: true, min: 0 },
  method: { type: String, default: 'wallet' },
  idempotencyKey: { type: String, required: true },
  receiptNo: { type: String, required: true },
  status: { type: String, enum: ['Pending', 'Paid', 'Refunded'], default: 'Pending' },
  paidAt: Date,
}, { timestamps: true });
// Same key from the same customer can never create a second payment
schema.index({ customer: 1, idempotencyKey: 1 }, { unique: true });
module.exports = mongoose.model('Payment', schema);
