const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../utils/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const TYPES = ['hackathon', 'competition', 'webinar', 'conference', 'government', 'funding', 'scholarship'];
const STREAMS = ['Engineering / Technology', 'Science', 'Commerce / Business', 'Arts / Humanities', 'Law', 'Medicine / Health', 'Design', 'Other'];
const YEARS = ['School (11-12)', '1st', '2nd', '3rd', '4th', '5th', 'Postgraduate', 'Other'];
const COMMON = ['12345678', '123456789', '1234567890', 'password', 'password1', 'password123', 'qwerty123',
  'qwertyuiop', '11111111', 'abcd1234', 'iloveyou', 'admin123', 'welcome1', 'letmein123'];

const clean = (s, n = 100) => String(s ?? '').replace(/[<>]/g, '').trim().slice(0, n);

// Password rules, checked on the server so the browser cannot bypass them
function passwordProblem(p) {
  if (p.length < 8) return 'Password must be at least 8 characters';
  if (!/[a-z]/.test(p) || !/[A-Z]/.test(p)) return 'Password needs both upper and lower case letters';
  if (!/\d/.test(p)) return 'Password needs at least one number';
  if (COMMON.includes(p.toLowerCase())) return 'That password is too common. Choose a different one';
  return null;
}

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, college, stream, yearOfStudy, country, age, lookingFor } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'name, email and password are required' });
    }
    const problem = passwordProblem(String(password));
    if (problem) return res.status(400).json({ error: problem });

    // Profile validation
    if (!college || !clean(college)) return res.status(400).json({ error: 'College is required' });
    if (!STREAMS.includes(stream)) return res.status(400).json({ error: 'Please choose your stream' });
    if (!YEARS.includes(yearOfStudy)) return res.status(400).json({ error: 'Please choose your year of study' });
    if (!country || !clean(country)) return res.status(400).json({ error: 'Country is required' });
    const ageNum = Number(age);
    if (!Number.isInteger(ageNum) || ageNum < 13 || ageNum > 70) {
      return res.status(400).json({ error: 'Age must be a number between 13 and 70' });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const users = await db.read('users');
    if (users.find((u) => u.email === cleanEmail)) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hashed = await bcrypt.hash(String(password), 10);

    const user = {
      id: Date.now(),
      name: clean(name),
      email: cleanEmail,
      password: hashed,
      role: 'student',
      // "What are you looking for?" becomes the starting interests for the For You feed
      interests: Array.isArray(lookingFor) ? [...new Set(lookingFor.filter((t) => TYPES.includes(t)))] : [],
      profile: {
        college: clean(college),
        stream,
        yearOfStudy,
        country: clean(country, 60),
        age: ageNum,
      },
      createdAt: new Date().toISOString(),
    };

    users.push(user);
    await db.write('users', users);
    res.status(201).json({ message: 'Registered successfully' });
  } catch (err) {
    next(err);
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
    const user = users.find((u) => u.email === String(email).toLowerCase().trim());

    // Same message for both cases so attackers can't tell which was wrong
    if (!user || !(await bcrypt.compare(String(password), user.password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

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
    res.json({
      id: user.id, name: user.name, email: user.email, role: user.role,
      interests: user.interests || [], profile: user.profile || {},
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;