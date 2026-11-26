const express = require('express');
const db = require('../utils/db');

const router = express.Router();

// Sources that are fetched automatically (not hand-written sample data)
const LIVE = ['confs.tech', 'gitnation', 'hackclub', 'ctftime', 'codeforces', 'opportunitydesk'];

// GET /api/stats  (public): numbers for the home page strip
router.get('/', async (req, res, next) => {
  try {
    const now = Date.now();
    const week = now + 7 * 24 * 60 * 60 * 1000;

    // Approved and not expired
    const open = (await db.read('opportunities')).filter(
      (o) => o.status === 'approved' && (!o.deadline || new Date(o.deadline).getTime() >= now)
    );

    const live = open.filter((o) => LIVE.includes(o.source));
    const liveSources = [...new Set(live.map((o) => o.source))];
    const categories = [...new Set(open.map((o) => o.type))];
    const closingSoon = open.filter((o) => {
      if (!o.deadline) return false;
      const d = new Date(o.deadline).getTime();
      return d >= now && d <= week;
    });

    // Most recent time a live source added something
    const updated = live.reduce((latest, o) => (o.createdAt > latest ? o.createdAt : latest), '');

    res.json({
      total: open.length,
      live: live.length,
      liveSources: liveSources.length,
      categories: categories.length,
      closingSoon: closingSoon.length,
      updated: updated || null,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;