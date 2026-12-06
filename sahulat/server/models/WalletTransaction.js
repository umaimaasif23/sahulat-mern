const mongoose = require('mongoose');
module.exports = mongoose.model('WalletTransaction', new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['topup', 'payment', 'refund'], required: true },
  amount: { type: Number, required: true }, // signed: negative for payments
  balanceAfter: { type: Number, required: true },
  reference: { type: String, default: '' },
}, { timestamps: { createdAt: true, updatedAt: false } }));
