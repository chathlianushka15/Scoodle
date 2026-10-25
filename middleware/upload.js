const multer = require('multer');
const path = require('path');

// Where and how to save the file
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => {
    // Unique name so two files never overwrite each other
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

// Only allow images
const fileFilter = (req, file, cb) => {
  const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
  if (ok) return cb(null, true);
  const err = new Error('Only JPG, PNG or WEBP images are allowed');
  err.status = 400;
  cb(err);
};

// Max size 2 MB
module.exports = multer({ storage, fileFilter, limits: { fileSize: 2 * 1024 * 1024 } });