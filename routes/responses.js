const express = require('express');
const Response = require('../models/Response');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const AppError = require('../utils/AppError');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
const clean = (s) => String(s ?? '').replace(/[<>]/g, '').trim().slice(0, 1000);

router.post('/', authenticate, async (req, res) => {
  const { opportunityId, answers } = req.body;
  if (!opportunityId || !answers || typeof answers !== 'object' || Array.isArray(answers)) {
    throw new AppError('opportunityId and answers are required');
  }

  const opp = await Opportunity.findOne({ id: Number(opportunityId), status: 'approved' });
  if (!opp) throw new AppError('Opportunity not found', 404);
  const questions = (opp.form && opp.form.questions) || [];
  if (!questions.length) throw new AppError('This opportunity has no application form');

  const saved = {};
  for (const q of questions) {
    const value = clean(answers[q.id]);
    if (q.required && !value) throw new AppError(`"${q.label}" is required`);
    if (value && q.type === 'select' && !q.options.includes(value)) {
      throw new AppError(`"${q.label}" must be one of: ${q.options.join(', ')}`);
    }
    saved[q.id] = value;
  }

  if (await Response.exists({ userId: req.user.id, opportunityId: opp.id })) {
    throw new AppError('You have already applied', 409);
  }
  const record = await Response.create({ opportunityId: opp.id, userId: req.user.id, answers: saved });

  // Mark it as "applied" in the tracker (create the record if it does not exist)
  await Application.findOneAndUpdate(
    { userId: req.user.id, opportunityId: opp.id },
    { status: 'applied' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.status(201).json(record);
});

router.get('/mine', authenticate, async (req, res) => {
  const list = await Response.find({ userId: req.user.id }).populate({ path: 'opportunity', select: 'title id' });
  res.json(list.map((r) => ({ ...r.toJSON(), opportunityTitle: r.opportunity ? r.opportunity.title : '(deleted)' })));
});

router.get('/opportunity/:id', authenticate, requireAdmin, async (req, res) => {
  const opp = await Opportunity.findOne({ id: Number(req.params.id) });
  if (!opp) throw new AppError('Opportunity not found', 404);

  const list = await Response.find({ opportunityId: opp.id }).populate({ path: 'applicant', select: 'name email id' });
  res.json({
    title: opp.title,
    questions: (opp.form && opp.form.questions) || [],
    responses: list.map((r) => ({
      ...r.toJSON(),
      applicant: r.applicant ? { name: r.applicant.name, email: r.applicant.email } : null,
    })),
  });
});

module.exports = router;