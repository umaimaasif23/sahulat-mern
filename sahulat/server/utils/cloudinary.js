const fs = require('fs');
let cloudinary = null;
const enabled = !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
if (enabled) {
  cloudinary = require('cloudinary').v2;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}
// Uploads a local file to Cloudinary and removes the local copy. Returns the secure URL.
async function uploadToCloud(filePath) {
  const result = await cloudinary.uploader.upload(filePath, { folder: 'sahulat/providers', resource_type: 'auto' });
  fs.unlink(filePath, () => {});
  return result.secure_url;
}
module.exports = { enabled, uploadToCloud };
