const mongoose = require('mongoose');
const { STATUSES } = require('../config/constants');

// Append-only audit log. Updates and deletes are blocked at the schema level.
const schema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
  status: { type: String, enum: STATUSES, required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['customer', 'provider', 'admin'], required: true },
  note: { type: String, default: '', maxlength: 300 },
}, { timestamps: { createdAt: true, updatedAt: false } });

const BLOCKED = ['updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndReplace', 'replaceOne',
  'deleteOne', 'deleteMany', 'findOneAndDelete', 'findOneAndRemove'];
schema.pre(BLOCKED, { document: false, query: true }, function () {
  throw new Error('Status history is read-only and cannot be edited or deleted');
});
schema.pre('deleteOne', { document: true, query: false }, function () {
  throw new Error('Status history is read-only and cannot be edited or deleted');
});
schema.pre('save', function () {
  if (!this.isNew) throw new Error('Status history is read-only and cannot be edited');
});

module.exports = mongoose.model('BookingStatusHistory', schema);
