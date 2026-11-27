const express = require('express');
const Application = require('../models/Application');
const Opportunity = require('../models/Opportunity');
const AppError = require('../utils/AppError');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const STATUSES = ['saved', 'applied', 'shortlisted', 'rejected'];

router.use(authenticate);

router.post('/', async (req, res) => {
  const { opportunityId, status = 'saved' } = req.body;
  if (!opportunityId) throw new AppError('opportunityId is required');
  if (!STATUSES.includes(status)) throw new AppError(`status must be one of: ${STATUSES.join(', ')}`);

  const opp = await Opportunity.findOne({ id: Number(opportunityId), status: 'approved' });
  if (!opp) throw new AppError('Opportunity not found', 404);
  if (await Application.exists({ userId: req.user.id, opportunityId: opp.id })) {
    throw new AppError('Already in your tracker', 409);
  }
  res.status(201).json(await Application.create({ userId: req.user.id, opportunityId: opp.id, status }));
});

// GET /me: populate() joins each record with its opportunity (referencing)
router.get('/me', async (req, res) => {
  const filter = { userId: req.user.id };
  if (req.query.status) filter.status = String(req.query.status);

  const apps = await Application.find(filter).populate('opportunity');
  res.json(apps.map((a) => {
    const o = a.opportunity;
    const daysLeft = o && o.deadline ? Math.ceil((new Date(o.deadline) - Date.now()) / 86400000) : null;
    return { ...a.toJSON(), opportunity: o ? o.toJSON() : null, daysLeft };
  }));
});

router.patch('/:id', async (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) throw new AppError(`status must be one of: ${STATUSES.join(', ')}`);

  const record = await Application.findOne({ id: Number(req.params.id) });
  if (!record) throw new AppError('Record not found', 404);
  if (record.userId !== req.user.id) throw new AppError('Not your record', 403);

  record.status = status;
  await record.save();
  res.json(record);
});

router.delete('/:id', async (req, res) => {
  const record = await Application.findOne({ id: Number(req.params.id) });
  if (!record) throw new AppError('Record not found', 404);
  if (record.userId !== req.user.id) throw new AppError('Not your record', 403);
  await record.deleteOne();
  res.json({ message: 'Removed from tracker' });
});

module.exports = router;