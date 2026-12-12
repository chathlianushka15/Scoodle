require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { logger, httpLogger } = require('./utils/logger');
const connectDB = require('./utils/connect');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());
app.use(httpLogger);
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'Scoodle' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/opportunities', require('./routes/opportunities'));
app.use('/api/applications', require('./routes/applications'));
app.use('/api/feed', require('./routes/feed'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/responses', require('./routes/responses'));

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use(errorHandler);

// Last-resort logging for anything that escapes
process.on('unhandledRejection', (reason) => logger.error('Unhandled rejection', { reason: String(reason) }));
process.on('uncaughtException', (err) => { logger.error('Uncaught exception', { message: err.message, stack: err.stack }); process.exit(1); });

const PORT = process.env.PORT || 3000;

connectDB()
  .then(() => app.listen(PORT, () => logger.info(`Scoodle running on http://localhost:${PORT}`)))
  .catch((err) => { logger.error('Database connection failed', { message: err.message }); process.exit(1); });