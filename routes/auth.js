const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../utils/db');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'name, email and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const users = await db.read('users');

    // Reject duplicate emails
    if (users.find((u) => u.email === cleanEmail)) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Password hashing: never store the plain password
    const hashed = await bcrypt.hash(password, 10);

    const user = {
      id: Date.now(),
      name: name.trim(),
      email: cleanEmail,
      password: hashed,
      role: 'student',
      interests: [],
      createdAt: new Date().toISOString(),
    };

    users.push(user);
    await db.write('users', users);

    res.status(201).json({ message: 'Registered successfully' });
  } catch (err) {
    next(err); // passes the error to errorHandler
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }

    const users = await db.read('users');
    const user = users.find((u) => u.email === email.toLowerCase().trim());

    // Same message for both cases so attackers can't tell which was wrong
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // JWT: stores id and role, signed with our secret, expires in 7 days
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me  (protected route)
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const users = await db.read('users');
    const user = users.find((u) => u.id === req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, interests: user.interests });
  } catch (err) {
    next(err);
  }
});

module.exports = router;