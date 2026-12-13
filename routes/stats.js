const { cache } = require('../utils/cache');
const express = require('express');
const Opportunity = require('../models/Opportunity');

const router = express.Router();
const LIVE = ['confs.tech', 'gitnation', 'hackclub', 'ctftime', 'codeforces', 'opportunitydesk'];

router.get('/', cache(120), async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const open = { status: 'approved', $or: [{ deadline: null }, { deadline: { $gte: today } }] };
  const live = { ...open, source: { $in: LIVE } };

  const [total, liveCount, liveSources, categories, closing, latest] = await Promise.all([
    Opportunity.countDocuments(open),
    Opportunity.countDocuments(live),
    Opportunity.distinct('source', live),
    Opportunity.distinct('type', open),
    Opportunity.closingSoon(),
    Opportunity.findOne({ source: { $in: LIVE } }).sort({ createdAt: -1 }).select('createdAt'),
  ]);

  res.json({
    total,
    live: liveCount,
    liveSources: liveSources.length,
    categories: categories.length,
    closingSoon: closing.length,
    updated: latest ? latest.createdAt.toISOString() : null,
  });
});

module.exports = router;