const mongoose = require('mongoose');
const { CATEGORIES, AREAS } = require('../config/constants');

const docSchema = new mongoose.Schema({
  label: { type: String, default: 'Document' },
  originalName: String,
  filename: String, // set when stored on local disk
  url: String,      // set when stored on Cloudinary
  mimeType: String,
}, { _id: true });

const providerSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  category: { type: String, enum: CATEGORIES, required: true, index: true },
  area: { type: String, enum: AREAS, required: true },
  bio: { type: String, maxlength: 500, default: '' },
  experienceYears: { type: Number, min: 0, max: 60, default: 0 },
  documents: [docSchema],
  status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending', index: true },
  rejectionReason: { type: String, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: Date,
}, { timestamps: true });

module.exports = mongoose.model('ProviderProfile', providerSchema);
