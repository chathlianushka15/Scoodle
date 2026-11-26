const express = require('express');
const db = require('../utils/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const clean = (s) => String(s ?? '').replace(/[<>]/g, '').trim().slice(0, 1000);

// POST /api/responses  body: { opportunityId, answers: { q1: "...", q2: "..." } }
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { opportunityId, answers } = req.body;
    if (!opportunityId || !answers || typeof answers !== 'object' || Array.isArray(answers)) {
      return res.status(400).json({ error: 'opportunityId and answers are required' });
    }

    const opps = await db.read('opportunities');
    const opp = opps.find((o) => o.id === Number(opportunityId) && o.status === 'approved');
    if (!opp) return res.status(404).json({ error: 'Opportunity not found' });

    const questions = (opp.form && opp.form.questions) || [];
    if (!questions.length) return res.status(400).json({ error: 'This opportunity has no application form' });

    // Validate each answer against its question
    const saved = {};
    for (const q of questions) {
      const value = clean(answers[q.id]);
      if (q.required && !value) return res.status(400).json({ error: `"${q.label}" is required` });
      if (value && q.type === 'select' && !q.options.includes(value)) {
        return res.status(400).json({ error: `"${q.label}" must be one of: ${q.options.join(', ')}` });
      }
      saved[q.id] = value;
    }

    // One response per user per opportunity
    const all = await db.read('responses');
    if (all.find((r) => r.userId === req.user.id && r.opportunityId === opp.id)) {
      return res.status(409).json({ error: 'You have already applied' });
    }

    const record = {
      id: Date.now(),
      opportunityId: opp.id,
      userId: req.user.id,
      answers: saved,
      createdAt: new Date().toISOString(),
    };
    all.push(record);
    await db.write('responses', all);

    // Also mark it as "applied" in the student's tracker
    const apps = await db.read('applications');
    const existing = apps.find((a) => a.userId === req.user.id && a.opportunityId === opp.id);
    if (existing) {
      existing.status = 'applied';
      existing.updatedAt = new Date().toISOString();
    } else {
      apps.push({
        id: Date.now() + 1,
        userId: req.user.id,
        opportunityId: opp.id,
        status: 'applied',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    await db.write('applications', apps);

    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
});

// GET /api/responses/mine  (logged in): my own applications
router.get('/mine', authenticate, async (req, res, next) => {
  try {
    const all = (await db.read('responses')).filter((r) => r.userId === req.user.id);
    const opps = await db.read('opportunities');
    res.json(all.map((r) => {
      const o = opps.find((x) => x.id === r.opportunityId);
      return { ...r, opportunityTitle: o ? o.title : '(deleted)' };
    }));
  } catch (err) {
    next(err);
  }
});

// GET /api/responses/opportunity/:id  (admin only): all responses to one form
router.get('/opportunity/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const opps = await db.read('opportunities');
    const opp = opps.find((o) => o.id === id);
    if (!opp) return res.status(404).json({ error: 'Opportunity not found' });

    const users = await db.read('users');
    const list = (await db.read('responses'))
      .filter((r) => r.opportunityId === id)
      .map((r) => {
        const u = users.find((x) => x.id === r.userId);
        return { ...r, applicant: u ? { name: u.name, email: u.email } : null };
      });

    res.json({ title: opp.title, questions: (opp.form && opp.form.questions) || [], responses: list });
  } catch (err) {
    next(err);
  }
});

module.exports = router;