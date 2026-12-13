const Redis = require('ioredis');
const { logger } = require('./logger');

// The cache is optional: without REDIS_URL, or when Redis is down, requests just skip it
let client = null;
if (process.env.REDIS_URL) {
  client = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    retryStrategy: (times) => (times > 3 ? null : 500),
  });
  client.on('ready', () => logger.info('Redis connected'));
  client.on('error', (e) => logger.warn('Redis problem: ' + e.message));
}

const ready = () => client && client.status === 'ready';

// Cache-aside: answer from Redis on a HIT, otherwise run the route and store the answer (MISS)
const cache = (ttl = 60) => async (req, res, next) => {
  if (req.method !== 'GET' || !ready()) {
    res.set('X-Cache', 'BYPASS');
    return next();
  }
  const key = 'scoodle:' + req.originalUrl;
  try {
    const hit = await client.get(key);
    if (hit) {
      res.set('X-Cache', 'HIT');
      return res.type('json').send(hit);
    }
  } catch (e) { /* fall through to the database */ }

  res.set('X-Cache', 'MISS');
  const send = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode === 200 && ready()) client.set(key, JSON.stringify(body), 'EX', ttl).catch(() => {});
    return send(body);
  };
  next();
};

// Invalidation: delete every cached answer after any change to the data
async function clearCache() {
  if (!ready()) return;
  try {
    for await (const keys of client.scanStream({ match: 'scoodle:*', count: 100 })) {
      if (keys.length) await client.del(keys);
    }
    logger.info('Cache cleared');
  } catch (e) { logger.warn('Cache clear failed: ' + e.message); }
}

module.exports = { cache, clearCache };