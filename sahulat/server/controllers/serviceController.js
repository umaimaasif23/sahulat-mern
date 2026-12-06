const Service = require('../models/Service');
const asyncHandler = require('../utils/asyncHandler');
exports.list = asyncHandler(async (req, res) => {
  const services = await Service.find({ isActive: true }).sort({ type: 1, name: 1 });
  res.json({ services });
});
