const express = require('express');
const db = require('../utils/db');
const runIngest = require('../scripts/ingest');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Every route in this file needs a logged-in admin
router.use(authenticate, requireAdmin);

// POST /api/admin/ingest: runs the aggregation script and returns its summary
router.post('/ingest', async (req, res, next) => {
  try {
    const summary = await runIngest();
    res.json({ message: 'Ingestion complete', summary });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/stats: numbers for the admin dashboard
router.get('/stats', async (req, res, next) => {
  try {
    const users = await db.read('users');
    const opps = await db.read('opportunities');
    const apps = await db.read('applications');

    // Helper: count items by a field, e.g. { hackathon: 3, webinar: 2 }
    const countBy = (arr, field) =>
      arr.reduce((acc, item) => {
        const key = item[field] || 'unknown';
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {});

    const approved = opps.filter((o) => o.status === 'approved');
    const now = Date.now();
    const week = now + 7 * 24 * 60 * 60 * 1000;
    const closingSoon = approved.filter((o) => {
      if (!o.deadline) return false;
      const d = new Date(o.deadline).getTime();
      return d >= now && d <= week;
    });

    res.json({
      users: users.length,
      opportunities: {
        total: opps.length,
        approved: approved.length,
        pending: opps.filter((o) => o.status === 'pending').length,
        closingSoon: closingSoon.length,
        byType: countBy(approved, 'type'),
        bySource: countBy(opps, 'source'),
      },
      applications: {
        total: apps.length,
        byStatus: countBy(apps, 'status'),
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;