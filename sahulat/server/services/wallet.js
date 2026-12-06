const User = require('../models/User');
const WalletTransaction = require('../models/WalletTransaction');

// Atomically changes a wallet balance. Returns updated user, or null if funds are insufficient.
exports.applyWallet = async (userId, delta, type, reference = '') => {
  const filter = delta < 0 ? { _id: userId, walletBalance: { $gte: -delta } } : { _id: userId };
  const user = await User.findOneAndUpdate(filter, { $inc: { walletBalance: delta } }, { new: true });
  if (!user) return null;
  await WalletTransaction.create({ user: userId, type, amount: delta, balanceAfter: user.walletBalance, reference });
  return user;
};
