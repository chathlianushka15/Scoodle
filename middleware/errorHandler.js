module.exports = (err, req, res, next) => {
  console.error(err.message);
  // Multer's "file too large" error
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File too large (max 2 MB)' });
  }
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
};