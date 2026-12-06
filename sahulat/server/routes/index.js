const express = require('express');
const rateLimit = require('express-rate-limit');
const { protect, authorize } = require('../middleware/auth');
const bookingAccess = require('../middleware/bookingAccess');
const upload = require('../middleware/upload');
const auth = require('../controllers/authController');
const services = require('../controllers/serviceController');
const providers = require('../controllers/providerController');
const bookings = require('../controllers/bookingController');
const notifications = require('../controllers/notificationController');
const wallet = require('../controllers/walletController');
const payments = require('../controllers/paymentController');
const admin = require('../controllers/adminController');
const pub = require('../controllers/publicController');

const router = express.Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts. Try again in a few minutes.' } });

router.get('/health', (req, res) => res.json({ ok: true }));

// Auth
router.post('/auth/register', authLimiter, auth.register);
router.post('/auth/login', authLimiter, auth.login);
router.get('/auth/me', protect, auth.me);

// Services + public tracking
router.get('/services', services.list);
router.get('/public/track/:trackingNo', pub.track);

// Providers
router.get('/providers', protect, providers.listVerified);
router.get('/providers/me', protect, authorize('provider'), providers.myProfile);
router.post('/providers/apply', protect, authorize('provider'), upload.array('documents', 5), providers.apply);
router.get('/providers/documents/:filename', protect, providers.downloadDocument);
router.get('/providers/admin/all', protect, authorize('admin'), providers.adminList);
router.patch('/providers/:id/verify', protect, authorize('admin'), providers.verify);
router.patch('/providers/:id/reject', protect, authorize('admin'), providers.reject);

// Bookings
router.post('/bookings', protect, authorize('customer'), bookings.create);
router.get('/bookings', protect, bookings.list);
router.get('/bookings/available', protect, authorize('provider'), bookings.available);
router.get('/bookings/:id', protect, bookingAccess, bookings.getOne);
router.patch('/bookings/:id/status', protect, bookingAccess, bookings.changeStatus);

// Notifications
router.get('/notifications', protect, notifications.list);
router.get('/notifications/unread-count', protect, notifications.unreadCount);
router.patch('/notifications/read-all', protect, notifications.markAllRead);
router.patch('/notifications/:id/read', protect, notifications.markRead);

// Wallet + payments
router.get('/wallet', protect, authorize('customer'), wallet.get);
router.post('/wallet/topup', protect, authorize('customer'), wallet.topup);
router.post('/payments/pay', protect, authorize('customer'), payments.pay);
router.get('/payments/receipt/:bookingId', protect, bookingAccess, payments.receipt);

// Admin
router.get('/admin/stats', protect, authorize('admin'), admin.stats);
router.get('/admin/bookings', protect, authorize('admin'), admin.bookings);
router.get('/admin/users', protect, authorize('admin'), admin.users);
router.patch('/admin/users/:id/active', protect, authorize('admin'), admin.setActive);

module.exports = router;
