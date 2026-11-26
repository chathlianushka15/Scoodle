const express = require('express');
const db = require('../utils/db');
const { authenticate, requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');
const router = express.Router();

const TYPES = ['hackathon', 'competition', 'webinar', 'conference', 'government', 'funding', 'scholarship'];
const MODES = ['online', 'offline', 'hybrid'];

// Sanitization: remove < > so nobody can inject HTML/scripts, and trim spaces
const clean = (s) => String(s).replace(/[<>]/g, '').trim();

// GET /api/opportunities  (public)
// Query params: type, cost, mode, q, sort, page, limit
router.get('/', async (req, res, next) => {
  try {
    const { type, cost, mode, q, sort, page = 1, limit = 10 } = req.query;
    let list = (await db.read('opportunities')).filter((o) => o.status === 'approved');

    // Filters
    if (type) list = list.filter((o) => o.type === type);
    if (cost) list = list.filter((o) => o.cost === cost);
    if (mode) list = list.filter((o) => o.mode === mode);

    // Search in title, organizer, description and tags
    if (q) {
      const term = q.toLowerCase();
      list = list.filter((o) =>
        [o.title, o.organizer, o.description, ...(o.tags || [])]
          .join(' ')
          .toLowerCase()
          .includes(term)
      );
    }

    // Sorting: "latest" or default (nearest deadline first, no-deadline last)
    if (sort === 'latest') {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else {
      list.sort((a, b) => {
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return new Date(a.deadline) - new Date(b.deadline);
      });
    }

    // Pagination
    const pageNum = Math.max(parseInt(page) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit) || 10, 1), 50);
    const total = list.length;
    const results = list.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    res.json({ total, page: pageNum, pages: Math.ceil(total / limitNum), results });
  } catch (err) {
    next(err);
  }
});

// GET /api/opportunities/closing-soon  (public): deadline within next 7 days
router.get('/closing-soon', async (req, res, next) => {
  try {
    const now = Date.now();
    const week = now + 7 * 24 * 60 * 60 * 1000;
    const list = (await db.read('opportunities'))
      .filter((o) => o.status === 'approved' && o.deadline)
      .filter((o) => {
        const d = new Date(o.deadline).getTime();
        return d >= now && d <= week;
      })
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
    res.json(list);
  } catch (err) {
    next(err);
  }
});

// GET /api/opportunities/pending  (admin only): submissions waiting for approval
router.get('/pending', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const list = (await db.read('opportunities')).filter((o) => o.status === 'pending');
    res.json(list);
  } catch (err) {
    next(err);
  }
});

// GET /api/opportunities/:id  (public)
router.get('/:id', async (req, res, next) => {
  try {
    const list = await db.read('opportunities');
    const item = list.find((o) => o.id === Number(req.params.id));
    if (!item || item.status !== 'approved') {
      return res.status(404).json({ error: 'Opportunity not found' });
    }
    res.json(item);
  } catch (err) {
    next(err);
  }
});

// POST /api/opportunities  (logged in)
// Student submissions are "pending", admin submissions are "approved"
router.post('/', authenticate, async (req, res, next) => {
  try {
const { title, type, organizer, description, mode, cost, deadline, link, tags,
  image, eligibility, ageMin, ageMax, countries, benefits, howToApply, selection } = req.body;
    // Validation
    if (!title || !type || !organizer) {
      return res.status(400).json({ error: 'title, type and organizer are required' });
    }
    if (!TYPES.includes(type)) {
      return res.status(400).json({ error: `type must be one of: ${TYPES.join(', ')}` });
    }
    if (mode && !MODES.includes(mode)) {
      return res.status(400).json({ error: `mode must be one of: ${MODES.join(', ')}` });
    }
    if (cost && !['free', 'paid'].includes(cost)) {
      return res.status(400).json({ error: 'cost must be free or paid' });
    }
    if (deadline && isNaN(new Date(deadline).getTime())) {
      return res.status(400).json({ error: 'deadline must be a valid date (YYYY-MM-DD)' });
    }

    const item = {
      id: Date.now(),
      title: clean(title),
      type,
      organizer: clean(organizer),
      description: description ? clean(description) : '',
      mode: mode || 'online',
      cost: cost || 'free',
      deadline: deadline || null,
      link: link ? clean(link) : '',
      tags: Array.isArray(tags) ? tags.map((t) => clean(t).toLowerCase()) : [],
            image: image ? clean(image) : '',
      eligibility: eligibility ? clean(eligibility) : '',
      ageMin: Number(ageMin) || null,
      ageMax: Number(ageMax) || null,
      countries: Array.isArray(countries) ? countries.map((c) => clean(c)) : ['India'],
      benefits: benefits ? clean(benefits) : '',
      howToApply: howToApply ? clean(howToApply) : '',
      selection: ['open', 'merit-based', 'application-based'].includes(selection) ? selection : 'open',
      status: req.user.role === 'admin' ? 'approved' : 'pending',
      submittedBy: req.user.id,
      source: 'manual',
      createdAt: new Date().toISOString(),
    };

    const list = await db.read('opportunities');
    list.push(item);
    await db.write('opportunities', list);

    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/opportunities/:id/approve  (admin only)
router.patch('/:id/approve', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const list = await db.read('opportunities');
    const item = list.find((o) => o.id === Number(req.params.id));
    if (!item) return res.status(404).json({ error: 'Opportunity not found' });

    item.status = 'approved';
    await db.write('opportunities', list);
    res.json(item);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/opportunities/:id  (admin only)
router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const list = await db.read('opportunities');
    const index = list.findIndex((o) => o.id === Number(req.params.id));
    if (index === -1) return res.status(404).json({ error: 'Opportunity not found' });

    list.splice(index, 1);
    await db.write('opportunities', list);
    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
});
// POST /api/opportunities/:id/poster  (admin only): upload a poster image
router.post('/:id/poster', authenticate, requireAdmin, upload.single('poster'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Attach an image in the "poster" field' });

    const list = await db.read('opportunities');
    const item = list.find((o) => o.id === Number(req.params.id));
    if (!item) return res.status(404).json({ error: 'Opportunity not found' });

    item.poster = `/uploads/${req.file.filename}`;
    await db.write('opportunities', list);
    res.json(item);
  } catch (err) {
    next(err);
  }
});
// PATCH /api/opportunities/:id/form  (admin only): attach or replace the application form
router.patch('/:id/form', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { questions } = req.body;
    if (!Array.isArray(questions) || questions.length > 10) {
      return res.status(400).json({ error: 'questions must be an array of at most 10' });
    }

    const cleaned = [];
    for (const [i, q] of questions.entries()) {
      if (!q.label || !['text', 'textarea', 'select'].includes(q.type)) {
        return res.status(400).json({ error: `Question ${i + 1} needs a label and a type (text, textarea or select)` });
      }
      if (q.type === 'select' && (!Array.isArray(q.options) || q.options.length < 2)) {
        return res.status(400).json({ error: `Question ${i + 1} needs at least 2 options` });
      }
      cleaned.push({
        id: 'q' + (i + 1),
        label: clean(q.label),
        type: q.type,
        required: !!q.required,
        options: q.type === 'select' ? q.options.map(clean) : [],
      });
    }

    const list = await db.read('opportunities');
    const item = list.find((o) => o.id === Number(req.params.id));
    if (!item) return res.status(404).json({ error: 'Opportunity not found' });

    item.form = { questions: cleaned }; // an empty array removes the form
    await db.write('opportunities', list);
    res.json(item);
  } catch (err) {
    next(err);
  }
});
module.exports = router;
