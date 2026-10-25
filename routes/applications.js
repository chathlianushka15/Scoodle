const express = require('express');
const db = require('../utils/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const STATUSES = ['saved', 'applied', 'shortlisted', 'rejected'];

// Every route in this file needs a logged-in user
router.use(authenticate);

// POST /api/applications   body: { opportunityId, status? }
router.post('/', async (req, res, next) => {
  try {
    const { opportunityId, status = 'saved' } = req.body;

    if (!opportunityId) {
      return res.status(400).json({ error: 'opportunityId is required' });
    }
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` });
    }

    // The opportunity must exist and be approved
    const opps = await db.read('opportunities');
    const opp = opps.find((o) => o.id === Number(opportunityId) && o.status === 'approved');
    if (!opp) return res.status(404).json({ error: 'Opportunity not found' });

    const apps = await db.read('applications');

    // One record per user per opportunity
    if (apps.find((a) => a.userId === req.user.id && a.opportunityId === opp.id)) {
      return res.status(409).json({ error: 'Already in your tracker' });
    }

    const record = {
      id: Date.now(),
      userId: req.user.id,
      opportunityId: opp.id,
      status,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    apps.push(record);
    await db.write('applications', apps);
    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
});

// GET /api/applications/me   optional query: ?status=applied
router.get('/me', async (req, res, next) => {
  try {
    const { status } = req.query;
    const apps = await db.read('applications');
    const opps = await db.read('opportunities');

    let mine = apps.filter((a) => a.userId === req.user.id);
    if (status) mine = mine.filter((a) => a.status === status);

    // Attach the opportunity details and days left to each record
    const result = mine.map((a) => {
      const opp = opps.find((o) => o.id === a.opportunityId) || null;
      const daysLeft = opp && opp.deadline
        ? Math.ceil((new Date(opp.deadline) - Date.now()) / (24 * 60 * 60 * 1000))
        : null;
      return { ...a, opportunity: opp, daysLeft };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/applications/:id   body: { status }
router.patch('/:id', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` });
    }

    const apps = await db.read('applications');
    const record = apps.find((a) => a.id === Number(req.params.id));

    if (!record) return res.status(404).json({ error: 'Record not found' });
    // Ownership check: users can only change their own records
    if (record.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not your record' });
    }

    record.status = status;
    record.updatedAt = new Date().toISOString();
    await db.write('applications', apps);
    res.json(record);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/applications/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const apps = await db.read('applications');
    const index = apps.findIndex((a) => a.id === Number(req.params.id));

    if (index === -1) return res.status(404).json({ error: 'Record not found' });
    if (apps[index].userId !== req.user.id) {
      return res.status(403).json({ error: 'Not your record' });
    }

    apps.splice(index, 1);
    await db.write('applications', apps);
    res.json({ message: 'Removed from tracker' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;