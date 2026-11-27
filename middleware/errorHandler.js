module.exports = (err, req, res, next) => {
  console.error(err.message);
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'File too large (max 2 MB)' });
  // Mongoose validation error: collect every field message
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: Object.values(err.errors).map((e) => e.message).join(', ') });
  }
  // MongoDB duplicate key (unique index)
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Already exists: ' + Object.keys(err.keyValue || {}).join(', ') });
  }
  // Bad id or value type
  if (err.name === 'CastError') return res.status(400).json({ error: `Invalid ${err.path}` });
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
};