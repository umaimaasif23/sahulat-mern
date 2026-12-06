const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, default: 'info' }, // new_job | status | payment | provider | info
  title: { type: String, required: true },
  message: { type: String, default: '' },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
  isRead: { type: Boolean, default: false },
}, { timestamps: true });
schema.index({ user: 1, isRead: 1, createdAt: -1 });
module.exports = mongoose.model('Notification', schema);
