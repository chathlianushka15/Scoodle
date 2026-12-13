const { cache, clearCache } = require('../utils/cache');
const express = require('express');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const AppError = require('../utils/AppError');
const { authenticate, requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();
// Invalidate the cache after every successful change to opportunities
router.use((req, res, next) => {
  if (req.method !== 'GET') res.on('finish', () => { if (res.statusCode < 400) clearCache(); });
  next();
});
const MODES = ['online', 'offline', 'hybrid'];
const clean = (s) => String(s ?? '').replace(/[<>]/g, '').trim();
const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/opportunities  (public): filters, search, sort, pagination
router.get('/', cache(60), async (req, res) => {
  const { type, cost, mode, selection, q, sort, page = 1, limit = 10 } = req.query;
  const filter = { status: 'approved' };
  if (type) filter.type = String(type);
  if (cost) filter.cost = String(cost);
  if (mode) filter.mode = String(mode);
  if (selection) filter.selection = selection === 'open' ? { $in: ['open', null] } : String(selection);
  if (q) {
    const rx = new RegExp(escapeRx(String(q)), 'i');
    filter.$or = [{ title: rx }, { organizer: rx }, { description: rx }, { tags: rx }];
  }

  const pageNum = Math.max(parseInt(page) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit) || 10, 1), 50);
  const total = await Opportunity.countDocuments(filter);

  // Aggregation pipeline: nearest deadline first, listings without a deadline last
  const order = sort === 'latest' ? { createdAt: -1 } : { noDeadline: 1, deadline: 1 };
  const results = await Opportunity.aggregate([
    { $match: filter },
    { $addFields: { noDeadline: { $cond: [{ $ifNull: ['$deadline', false] }, 0, 1] } } },
    { $sort: order },
    { $skip: (pageNum - 1) * limitNum },
    { $limit: limitNum },
    { $project: { _id: 0, __v: 0, noDeadline: 0 } },
  ]);

  res.json({ total, page: pageNum, pages: Math.ceil(total / limitNum), results });
});

// GET /api/opportunities/closing-soon  (uses the static method on the model)
router.get('/closing-soon', cache(60), async (req, res) => {
    res.json(await Opportunity.closingSoon());
});

// GET /api/opportunities/pending  (admin)
router.get('/pending', authenticate, requireAdmin, async (req, res) => {
  res.json(await Opportunity.find({ status: 'pending' }));
});

// GET /api/opportunities/:id  (public)
router.get('/:id', async (req, res) => {
  const item = await Opportunity.findOne({ id: Number(req.params.id), status: 'approved' });
  if (!item) throw new AppError('Opportunity not found', 404);
  res.json(item);
});

// POST /api/opportunities  (logged in): students create "pending", admins "approved"
router.post('/', authenticate, async (req, res) => {
  const b = req.body;
  if (!b.title || !b.type || !b.organizer) throw new AppError('title, type and organizer are required');
  if (b.mode && !MODES.includes(b.mode)) throw new AppError(`mode must be one of: ${MODES.join(', ')}`);
  if (b.cost && !['free', 'paid'].includes(b.cost)) throw new AppError('cost must be free or paid');
  if (b.deadline && isNaN(new Date(b.deadline).getTime())) throw new AppError('deadline must be a valid date (YYYY-MM-DD)');

  // The schema validates type (enum), title (required) and the deadline format
  const item = await Opportunity.create({
    title: clean(b.title),
    type: b.type,
    organizer: clean(b.organizer),
    description: clean(b.description),
    mode: b.mode || 'online',
    cost: b.cost || 'free',
    deadline: b.deadline || null,
    link: clean(b.link),
    tags: Array.isArray(b.tags) ? b.tags.map((t) => clean(t).toLowerCase()) : [],
    image: clean(b.image),
    eligibility: clean(b.eligibility),
    ageMin: Number(b.ageMin) || null,
    ageMax: Number(b.ageMax) || null,
    countries: Array.isArray(b.countries) ? b.countries.map(clean) : ['India'],
    benefits: clean(b.benefits),
    howToApply: clean(b.howToApply),
    selection: b.selection,
    status: req.user.role === 'admin' ? 'approved' : 'pending',
    submittedBy: req.user.id,
    source: 'manual',
  });
  res.status(201).json(item);
});

// PATCH /api/opportunities/:id/approve  (admin)
router.patch('/:id/approve', authenticate, requireAdmin, async (req, res) => {
  const item = await Opportunity.findOneAndUpdate({ id: Number(req.params.id) }, { status: 'approved' }, { new: true });
  if (!item) throw new AppError('Opportunity not found', 404);
  res.json(item);
});

// PATCH /api/opportunities/:id/form  (admin): attach or replace the embedded application form
router.patch('/:id/form', authenticate, requireAdmin, async (req, res) => {
  const { questions } = req.body;
  if (!Array.isArray(questions) || questions.length > 10) throw new AppError('questions must be an array of at most 10');

  const cleaned = questions.map((q, i) => {
    if (!q.label || !['text', 'textarea', 'select'].includes(q.type)) throw new AppError(`Question ${i + 1} needs a label and a type`);
    if (q.type === 'select' && (!Array.isArray(q.options) || q.options.length < 2)) throw new AppError(`Question ${i + 1} needs at least 2 options`);
    return { id: 'q' + (i + 1), label: clean(q.label), type: q.type, required: !!q.required, options: q.type === 'select' ? q.options.map(clean) : [] };
  });

  const item = await Opportunity.findOneAndUpdate({ id: Number(req.params.id) }, { form: { questions: cleaned } }, { new: true });
  if (!item) throw new AppError('Opportunity not found', 404);
  res.json(item);
});

// DELETE /api/opportunities/:id  (admin): also removes tracker records that point to it
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  const item = await Opportunity.findOneAndDelete({ id: Number(req.params.id) });
  if (!item) throw new AppError('Opportunity not found', 404);
  await Application.deleteMany({ opportunityId: item.id });
  res.json({ message: 'Deleted' });
});

// POST /api/opportunities/:id/poster  (admin): upload a poster image
router.post('/:id/poster', authenticate, requireAdmin, upload.single('poster'), async (req, res) => {
  if (!req.file) throw new AppError('Attach an image in the "poster" field');
  const item = await Opportunity.findOneAndUpdate({ id: Number(req.params.id) }, { poster: `/uploads/${req.file.filename}` }, { new: true });
  if (!item) throw new AppError('Opportunity not found', 404);
  res.json(item);
});

module.exports = router;