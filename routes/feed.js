const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../utils/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Optional auth: if a valid token is sent, set req.user. If not, continue as a visitor.
function optionalAuth(req, res, next) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    } catch (err) {
      // bad token: treat as a visitor
    }
  }
  next();
}

// GET /api/feed/tags  (public): all tags in use, so the frontend can show interest chips
router.get('/tags', async (req, res, next) => {
  try {
    const list = (await db.read('opportunities')).filter((o) => o.status === 'approved');
    const tags = [...new Set(list.flatMap((o) => o.tags || []))].sort();
    res.json(tags);
  } catch (err) {
    next(err);
  }
});

// PUT /api/feed/interests  (logged in)   body: { interests: ["ai", "business"] }
router.put('/interests', authenticate, async (req, res, next) => {
  try {
    const { interests } = req.body;
    if (!Array.isArray(interests)) {
      return res.status(400).json({ error: 'interests must be an array' });
    }

    const users = await db.read('users');
    const user = users.find((u) => u.id === req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Sanitize: lowercase, strip < >, trim, remove empty and duplicate values
    user.interests = [
      ...new Set(
        interests.map((i) => String(i).replace(/[<>]/g, '').trim().toLowerCase()).filter(Boolean)
      ),
    ];
    await db.write('users', users);
    res.json({ interests: user.interests });
  } catch (err) {
    next(err);
  }
});

// GET /api/feed  (public, but personalised if logged in)
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const now = Date.now();

    // Only approved opportunities whose deadline has not passed
    let list = (await db.read('opportunities')).filter(
      (o) => o.status === 'approved' && (!o.deadline || new Date(o.deadline).getTime() >= now)
    );

    let interests = [];
    if (req.user) {
      const users = await db.read('users');
      const user = users.find((u) => u.id === req.user.id);
      interests = user ? user.interests : [];
    }

    // Score each opportunity: +2 per matching tag, +1 if the type matches an interest
    list = list.map((o) => {
      const matches = (o.tags || []).filter((t) => interests.includes(t));
      const score = matches.length * 2 + (interests.includes(o.type) ? 1 : 0);
      return { ...o, score, matchedInterests: matches };
    });

    // Highest score first, then nearest deadline (no deadline goes last)
    list.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return new Date(a.deadline) - new Date(b.deadline);
    });

    res.json({
      personalised: interests.length > 0,
      total: list.length,
      results: list.slice(0, 30),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;