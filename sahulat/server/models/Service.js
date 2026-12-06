const mongoose = require('mongoose');
const { CATEGORIES } = require('../config/constants');
const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  category: { type: String, enum: CATEGORIES, required: true },
  type: { type: String, enum: ['home', 'health'], required: true },
  description: { type: String, default: '' },
  basePrice: { type: Number, required: true, min: 0 },
  durationMins: { type: Number, default: 60 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
module.exports = mongoose.model('Service', serviceSchema);
