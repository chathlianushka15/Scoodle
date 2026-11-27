const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const TYPES = ['hackathon', 'competition', 'webinar', 'conference', 'government', 'funding', 'scholarship'];
const COMMON = ['12345678', '123456789', '1234567890', 'password', 'password1', 'password123', 'qwerty123',
  'qwertyuiop', '11111111', 'abcd1234', 'iloveyou', 'admin123', 'welcome1', 'letmein123'];
const clean = (s, n = 100) => String(s ?? '').replace(/[<>]/g, '').trim().slice(0, n);

// Express 5 forwards errors from async handlers to the error middleware automatically

router.post('/register', async (req, res) => {
  const { name, email, password, college, stream, yearOfStudy, country, age, lookingFor } = req.body;
  if (!name || !email || !password) throw new AppError('name, email and password are required');

  const p = String(password);
  if (p.length < 8) throw new AppError('Password must be at least 8 characters');
  if (!/[a-z]/.test(p) || !/[A-Z]/.test(p)) throw new AppError('Password needs both upper and lower case letters');
  if (!/\d/.test(p)) throw new AppError('Password needs at least one number');
  if (COMMON.includes(p.toLowerCase())) throw new AppError('That password is too common. Choose a different one');

  if (!clean(college)) throw new AppError('College is required');
  if (!clean(country)) throw new AppError('Country is required');
  const ageNum = Number(age);
  if (!Number.isInteger(ageNum) || ageNum < 13 || ageNum > 70) throw new AppError('Age must be a number between 13 and 70');

  const cleanEmail = String(email).toLowerCase().trim();
  if (await User.exists({ email: cleanEmail })) throw new AppError('Email already registered', 409);

  // The model hashes the password (pre-save hook) and validates stream and year (enum)
  await User.create({
    name: clean(name),
    email: cleanEmail,
    password: p,
    interests: Array.isArray(lookingFor) ? [...new Set(lookingFor.filter((t) => TYPES.includes(t)))] : [],
    profile: { college: clean(college), stream, yearOfStudy, country: clean(country, 60), age: ageNum },
  });
  res.status(201).json({ message: 'Registered successfully' });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError('email and password are required');

  // select('+password') because the model hides the password by default
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user || !(await user.comparePassword(String(password)))) throw new AppError('Invalid email or password', 401);

  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

router.get('/me', authenticate, async (req, res) => {
  const user = await User.findOne({ id: req.user.id });
  if (!user) throw new AppError('User not found', 404);
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role, interests: user.interests, profile: user.profile });
});

module.exports = router;