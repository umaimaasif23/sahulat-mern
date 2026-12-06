const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { applyWallet } = require('../services/wallet');
const { WELCOME_BONUS } = require('../config/constants');

const sign = (user) => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)); const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

exports.register = asyncHandler(async (req, res) => {
  const { name, email, phone = '', password, role = 'customer', inviteCode } = req.body;
  if (!name || name.trim().length < 2) throw new ApiError(400, 'Name must be at least 2 characters');
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new ApiError(400, 'Enter a valid email address');
  if (!password || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password))
    throw new ApiError(400, 'Password must be at least 8 characters with a letter and a number');
  if (!['customer', 'provider', 'admin'].includes(role)) throw new ApiError(400, 'Invalid role');
  // Admin sign-up only with the secret invite code from .env
  if (role === 'admin') {
    if (!process.env.ADMIN_INVITE_CODE || !inviteCode || !safeEqual(inviteCode, process.env.ADMIN_INVITE_CODE))
      throw new ApiError(403, 'Invalid admin invite code');
  }
  if (await User.findOne({ email: email.toLowerCase() })) throw new ApiError(409, 'An account with this email already exists');
  const user = await User.create({ name, email, phone, password, role });
  let fresh = user;
  if (role === 'customer') fresh = (await applyWallet(user._id, WELCOME_BONUS, 'topup', 'Welcome bonus (simulated)')) || user;
  res.status(201).json({ token: sign(fresh), user: fresh });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, 'Email and password are required');
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, 'Incorrect email or password');
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated');
  res.json({ token: sign(user), user });
});

exports.me = asyncHandler(async (req, res) => res.json({ user: req.user }));
