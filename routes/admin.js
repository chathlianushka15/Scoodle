const { clearCache } = require('../utils/cache');
const express = require('express');
const User = require('../models/User');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const db = require('../utils/db');
const runIngest = require('../scripts/ingest');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, requireAdmin);

// The ingestion script writes JSON, so its results are copied into MongoDB afterwards
async function syncOpportunities() {
  const rows = await db.read('opportunities');
  if (!rows.length) return;
  const ops = rows.map((d) => ({
    replaceOne: {
      filter: { id: d.id },
      replacement: { ...d, createdAt: new Date(d.createdAt || Date.now()), updatedAt: new Date() },
      upsert: true,
    },
  }));
  await Opportunity.collection.bulkWrite(ops);
}

router.post('/ingest', async (req, res) => {
  const summary = await runIngest();
  await syncOpportunities();
  await clearCache();
  res.json({ message: 'Ingestion complete', summary });
});

// Count documents grouped by one field, with $group
const countBy = async (Model, field, match = {}) => {
  const rows = await Model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, n: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [r._id || 'unknown', r.n]));
};

router.get('/stats', async (req, res) => {
  const [users, total, approved, pending, closingSoon, byType, bySource, apps, byStatus] = await Promise.all([
    User.countDocuments(),
    Opportunity.countDocuments(),
    Opportunity.countDocuments({ status: 'approved' }),
    Opportunity.countDocuments({ status: 'pending' }),
    Opportunity.closingSoon(),
    countBy(Opportunity, 'type', { status: 'approved' }),
    countBy(Opportunity, 'source'),
    Application.countDocuments(),
    countBy(Application, 'status'),
  ]);

  res.json({
    users,
    opportunities: { total, approved, pending, closingSoon: closingSoon.length, byType, bySource },
    applications: { total: apps, byStatus },
  });
});

module.exports = router;