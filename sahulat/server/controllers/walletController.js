const WalletTransaction = require('../models/WalletTransaction');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { applyWallet } = require('../services/wallet');

exports.get = asyncHandler(async (req, res) => {
  const transactions = await WalletTransaction.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ balance: req.user.walletBalance, transactions });
});
exports.topup = asyncHandler(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!Number.isInteger(amount) || amount < 100 || amount > 50000) throw new ApiError(400, 'Top-up must be a whole amount between Rs. 100 and Rs. 50,000');
  const user = await applyWallet(req.user._id, amount, 'topup', 'Simulated top-up');
  res.status(201).json({ balance: user.walletBalance });
});
