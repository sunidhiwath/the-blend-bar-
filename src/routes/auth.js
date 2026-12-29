'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb } = require('../db/database');
const { authLimiter } = require('../middleware/rateLimit');
const { requireUser, mergeGuestCart } = require('../middleware/auth');
const {
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  formatZodErrors,
} = require('../utils/validation');

const router = express.Router();

router.post('/register', authLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(formatZodErrors(parsed.error));
  }

  const { fullName, email, phone, address, password } = parsed.data;
  const db = getDb();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({
      error: 'An account with this email address already exists.',
      fieldErrors: { email: 'Email is already registered.' },
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const previousSessionId = req.sessionID;

  const result = db.prepare(`
    INSERT INTO users (full_name, email, phone, address, password_hash)
    VALUES (?, ?, ?, ?, ?)
  `).run(fullName, email, phone, address, passwordHash);

  const userId = Number(result.lastInsertRowid);
  mergeGuestCart(previousSessionId, userId);

  req.session.regenerate((err) => {
    if (err) {
      return res.status(500).json({ error: 'Could not initialize session.' });
    }
    req.session.userId = userId;
    req.session.save(() => {
      return res.status(201).json({
        message: 'Welcome to The Blend Bar! Your account is ready.',
        user: { id: userId, fullName, email, phone, address },
      });
    });
  });
});

router.post('/login', authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(formatZodErrors(parsed.error));
  }

  const { email, password } = parsed.data;
  const db = getDb();

  const user = db.prepare(
    'SELECT id, full_name, email, phone, address, password_hash FROM users WHERE email = ?'
  ).get(email);

  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const previousSessionId = req.sessionID;
  mergeGuestCart(previousSessionId, user.id);

  req.session.regenerate((err) => {
    if (err) {
      return res.status(500).json({ error: 'Could not create session.' });
    }
    req.session.userId = user.id;
    req.session.save(() => {
      return res.json({
        message: 'Logged in successfully.',
        user: {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          phone: user.phone,
          address: user.address,
        },
      });
    });
  });
});

router.post('/logout', (req, res) => {
  if (!req.session) return res.json({ message: 'Logged out.' });
  delete req.session.userId;
  req.session.save(() => {
    res.json({ message: 'You have been logged out safely.' });
  });
});

router.get('/me', (req, res) => {
  if (!req.user) return res.json({ authenticated: false, user: null });
  return res.json({
    authenticated: true,
    user: {
      id: req.user.id,
      fullName: req.user.full_name,
      email: req.user.email,
      phone: req.user.phone,
      address: req.user.address,
      createdAt: req.user.created_at,
    },
  });
});

router.put('/profile', requireUser, (req, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(formatZodErrors(parsed.error));
  }

  const { fullName, phone, address } = parsed.data;
  const db = getDb();
  db.prepare(`
    UPDATE users
    SET full_name = ?, phone = ?, address = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(fullName, phone, address, req.user.id);

  return res.json({
    message: 'Profile updated successfully.',
    user: {
      id: req.user.id,
      fullName,
      email: req.user.email,
      phone,
      address,
    },
  });
});

module.exports = router;
