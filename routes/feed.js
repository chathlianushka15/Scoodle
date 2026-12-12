const { cache } = require('../utils/cache');
const express = require('express');
const jwt = require('jsonwebtoken');
const Opportunity = require('../models/Opportunity');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Optional auth: sets req.user when a valid token is sent, never blocks
function optionalAuth(req, res, next) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    try { req.user = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET); } catch (e) { /* visitor */ }
  }
  next();
}

router.get('/tags', cache(300), async (req, res) => {
  const tags = await Opportunity.distinct('tags', { status: 'approved' });
  res.json(tags.filter(Boolean).sort());
});

router.put('/interests', authenticate, async (req, res) => {
  const { interests } = req.body;
  if (!Array.isArray(interests)) throw new AppError('interests must be an array');
  const cleaned = [...new Set(interests.map((i) => String(i).replace(/[<>]/g, '').trim().toLowerCase()).filter(Boolean))];

  const user = await User.findOneAndUpdate({ id: req.user.id }, { interests: cleaned }, { new: true });
  if (!user) throw new AppError('User not found', 404);
  res.json({ interests: user.interests });
});

// For You feed: ranking is computed inside MongoDB with an aggregation pipeline
router.get('/', optionalAuth, async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  let interests = [];
  if (req.user) {
    const user = await User.findOne({ id: req.user.id });
    interests = user ? user.interests : [];
  }

  const results = await Opportunity.aggregate([
    { $match: { status: 'approved', $or: [{ deadline: null }, { deadline: { $gte: today } }] } },
    { $addFields: { matchedInterests: { $setIntersection: [{ $ifNull: ['$tags', []] }, { $literal: interests }] } } },
    {
      $addFields: {
        score: {
          $add: [
            { $multiply: [{ $size: '$matchedInterests' }, 2] },          // +2 per matching tag
            { $cond: [{ $in: ['$type', { $literal: interests }] }, 1, 0] }, // +1 if the type matches
          ],
        },
        noDeadline: { $cond: [{ $ifNull: ['$deadline', false] }, 0, 1] },
      },
    },
    { $sort: { score: -1, noDeadline: 1, deadline: 1 } },
    { $limit: 30 },
    { $project: { _id: 0, __v: 0, noDeadline: 0 } },
  ]);

  res.json({ personalised: interests.length > 0, total: results.length, results });
});

module.exports = router;