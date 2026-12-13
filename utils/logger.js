const winston = require('winston');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');

// logs/ folder is created automatically
const logDir = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

// Structured logging: every line in the files is a JSON object with a timestamp and a level
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'http', // error, warn, info, http, debug...
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: path.join(logDir, 'error.log'), level: 'error' }),
    new winston.transports.File({ filename: path.join(logDir, 'combined.log') }),
    new winston.transports.Console({
      format: winston.format.combine(winston.format.colorize(), winston.format.simple()),
    }),
  ],
});

// Morgan writes one line per API request, and sends it through Winston
const httpLogger = morgan(':method :url :status :res[content-length] - :response-time ms', {
  stream: { write: (msg) => logger.http(msg.trim()) },
  skip: (req) => !req.originalUrl.startsWith('/api'), // ignore static files
});

module.exports = { logger, httpLogger };