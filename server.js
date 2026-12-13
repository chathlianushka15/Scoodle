require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { logger, httpLogger } = require('./utils/logger');
const connectDB = require('./utils/connect');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());
app.use(httpLogger);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'Scoodle' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/opportunities', require('./routes/opportunities'));
app.use('/api/applications', require('./routes/applications'));
app.use('/api/feed', require('./routes/feed'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/responses', require('./routes/responses'));

// Frontend: serve the React build when it exists, otherwise the old classic site
const dist = path.join(__dirname, 'client', 'dist');
const hasBuild = fs.existsSync(path.join(dist, 'index.html'));
app.use(express.static(hasBuild ? dist : path.join(__dirname, 'public')));

if (hasBuild) {
  // React Router handles pages like /browse/hackathon in the browser, so any other
  // GET request must receive index.html (this is what makes refresh and deep links work)
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(dist, 'index.html'));
  });
}

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use(errorHandler);

process.on('unhandledRejection', (reason) => logger.error('Unhandled rejection', { reason: String(reason) }));
process.on('uncaughtException', (err) => { logger.error('Uncaught exception', { message: err.message, stack: err.stack }); process.exit(1); });

const PORT = process.env.PORT || 3000;

connectDB()
  .then(() => app.listen(PORT, () => logger.info(`Scoodle running on http://localhost:${PORT} (${hasBuild ? 'React build' : 'classic site'})`)))
  .catch((err) => { logger.error('Database connection failed', { message: err.message }); process.exit(1); });