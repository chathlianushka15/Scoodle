const { logger } = require('../utils/logger');

module.exports = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Server error';

  if (err.code === 'LIMIT_FILE_SIZE') {
    status = 400; message = 'File too large (max 2 MB)';
  } else if (err.name === 'ValidationError') {
    status = 400; message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.code === 11000) {
    status = 409; message = 'Already exists: ' + Object.keys(err.keyValue || {}).join(', ');
  } else if (err.name === 'CastError') {
    status = 400; message = `Invalid ${err.path}`;
  }

  // Server faults are "error", client mistakes are "warn"
  logger.log(status >= 500 ? 'error' : 'warn', message, {
    status,
    method: req.method,
    url: req.originalUrl,
    stack: status >= 500 ? err.stack : undefined,
  });

  res.status(status).json({ error: message });
};