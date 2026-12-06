const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const ProviderProfile = require('../models/ProviderProfile');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { notify, notifyMany } = require('../services/notify');
const cloud = require('../utils/cloudinary');
const { uploadDir } = require('../middleware/upload');
const { CATEGORIES, AREAS } = require('../config/constants');

const removeFiles = (files = []) => files.forEach((f) => fs.unlink(f.path, () => {}));

// Provider applies (or re-applies after rejection) with documents
exports.apply = asyncHandler(async (req, res) => {
  const files = req.files || [];
  try {
    const { category, area, bio = '', experienceYears = 0 } = req.body;
    if (!CATEGORIES.includes(category)) throw new ApiError(400, 'Choose a valid service category');
    if (!AREAS.includes(area)) throw new ApiError(400, 'Choose a valid area');
    const exp = Number(experienceYears);
    if (Number.isNaN(exp) || exp < 0 || exp > 60) throw new ApiError(400, 'Experience must be between 0 and 60 years');

    let profile = await ProviderProfile.findOne({ user: req.user._id });
    if (profile && profile.status === 'verified') throw new ApiError(400, 'You are already verified');
    if (!profile && files.length === 0) throw new ApiError(400, 'Upload at least one document (CNIC, certificate or licence)');

    const labels = [].concat(req.body.labels || []);
    const docs = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const doc = { label: labels[i] || 'Document', originalName: f.originalname, mimeType: f.mimetype };
      if (cloud.enabled) doc.url = await cloud.uploadToCloud(f.path);
      else doc.filename = f.filename;
      docs.push(doc);
    }
    if (!profile) profile = new ProviderProfile({ user: req.user._id });
    Object.assign(profile, { category, area, bio, experienceYears: exp, status: 'pending', rejectionReason: '' });
    if (docs.length) profile.documents = docs;
    await profile.save();

    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    await notifyMany(admins.map((a) => a._id), {
      type: 'provider', title: 'New provider application', message: `${req.user.name} applied as ${category} provider.`,
    });
    res.status(201).json({ profile });
  } catch (err) {
    removeFiles(files);
    throw err;
  }
});

exports.myProfile = asyncHandler(async (req, res) => {
  const profile = await ProviderProfile.findOne({ user: req.user._id });
  res.json({ profile });
});

// Directory of verified providers (no documents exposed)
exports.listVerified = asyncHandler(async (req, res) => {
  const filter = { status: 'verified' };
  if (req.query.category && CATEGORIES.includes(req.query.category)) filter.category = req.query.category;
  if (req.query.area && AREAS.includes(req.query.area)) filter.area = req.query.area;
  const profiles = await ProviderProfile.find(filter).populate('user', 'name').select('-documents').sort({ experienceYears: -1 });
  res.json({
    providers: profiles.map((p) => ({
      id: p.user._id, name: p.user.name, category: p.category, area: p.area, bio: p.bio,
      experienceYears: p.experienceYears, verified: true,
    })),
  });
});

exports.adminList = asyncHandler(async (req, res) => {
  const filter = {};
  if (['pending', 'verified', 'rejected'].includes(req.query.status)) filter.status = req.query.status;
  const profiles = await ProviderProfile.find(filter).populate('user', 'name email phone isActive').sort({ createdAt: -1 });
  res.json({ profiles });
});

const review = (status) => asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid id');
  const profile = await ProviderProfile.findById(req.params.id);
  if (!profile) throw new ApiError(404, 'Application not found');
  const reason = (req.body.reason || '').trim();
  if (status === 'rejected' && reason.length < 5) throw new ApiError(400, 'Give a reason (at least 5 characters) when rejecting');
  profile.status = status;
  profile.rejectionReason = status === 'rejected' ? reason : '';
  profile.reviewedBy = req.user._id;
  profile.reviewedAt = new Date();
  await profile.save();
  await notify(profile.user, status === 'verified'
    ? { type: 'provider', title: 'You are verified', message: 'Your documents were approved. You can now accept jobs.' }
    : { type: 'provider', title: 'Application rejected', message: reason });
  res.json({ profile });
});
exports.verify = review('verified');
exports.reject = review('rejected');

// Protected document download: admin or the owner only
exports.downloadDocument = asyncHandler(async (req, res) => {
  const filename = path.basename(req.params.filename);
  const profile = await ProviderProfile.findOne({ 'documents.filename': filename });
  if (!profile) throw new ApiError(404, 'File not found');
  const isOwner = String(profile.user) === String(req.user._id);
  if (req.user.role !== 'admin' && !isOwner) throw new ApiError(403, 'You cannot view this document');
  const full = path.join(uploadDir, filename);
  if (!fs.existsSync(full)) throw new ApiError(404, 'File not found');
  res.sendFile(full);
});
