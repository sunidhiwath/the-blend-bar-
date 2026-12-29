'use strict';

const crypto = require('crypto');
const express = require('express');
const { getDb } = require('../db/database');
const { formLimiter } = require('../middleware/rateLimit');
const {
  contactSchema,
  newsletterSchema,
  cookiePrefSchema,
  formatZodErrors,
} = require('../utils/validation');

const router = express.Router();

router.post('/contact', formLimiter, (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(formatZodErrors(parsed.error));
  }

  const { name, email, phone, subject, message } = parsed.data;
  const db = getDb();
  db.prepare(`
    INSERT INTO contact_messages (name, email, phone, subject, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, email, phone || '', subject, message);

  res.status(201).json({
    message: 'Thank you for reaching out! Our team will get back to you within 24 hours.',
  });
});

router.post('/newsletter', formLimiter, (req, res) => {
  const parsed = newsletterSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(formatZodErrors(parsed.error));
  }

  const { email } = parsed.data;
  const source = String(req.body.source || 'footer').slice(0, 40);
  const db = getDb();

  const existing = db.prepare('SELECT id FROM newsletter_subscribers WHERE email = ?').get(email);
  if (existing) {
    return res.json({ message: 'You are already subscribed to The Blend Bar newsletter!' });
  }

  db.prepare('INSERT INTO newsletter_subscribers (email, source) VALUES (?, ?)').run(email, source);
  res.status(201).json({
    message: 'Welcome to our table! Enjoy sweet updates, seasonal flavours & exclusive drops.',
  });
});

router.get('/cookie-preferences', (req, res) => {
  const visitorId = req.cookies && req.cookies.tbb_vid;
  if (!visitorId) {
    return res.json({ saved: false, preferences: null });
  }
  const db = getDb();
  const row = db.prepare('SELECT essential, functional, analytics, marketing, updated_at FROM cookie_preferences WHERE visitor_id = ?').get(visitorId);
  if (!row) return res.json({ saved: false, preferences: null });

  return res.json({
    saved: true,
    preferences: {
      essential: Boolean(row.essential),
      functional: Boolean(row.functional),
      analytics: Boolean(row.analytics),
      marketing: Boolean(row.marketing),
      updatedAt: row.updated_at,
    },
  });
});

router.post('/cookie-preferences', (req, res) => {
  const parsed = cookiePrefSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(formatZodErrors(parsed.error));
  }

  const { functional, analytics, marketing } = parsed.data;
  let visitorId = req.cookies && req.cookies.tbb_vid;
  if (!visitorId || !/^[a-f0-9]{32}$/.test(visitorId)) {
    visitorId = crypto.randomBytes(16).toString('hex');
  }

  const db = getDb();
  db.prepare(`
    INSERT INTO cookie_preferences (visitor_id, essential, functional, analytics, marketing, updated_at)
    VALUES (?, 1, ?, ?, ?, datetime('now'))
    ON CONFLICT(visitor_id) DO UPDATE SET
      functional = excluded.functional,
      analytics = excluded.analytics,
      marketing = excluded.marketing,
      updated_at = datetime('now')
  `).run(visitorId, functional ? 1 : 0, analytics ? 1 : 0, marketing ? 1 : 0);

  const isProd = process.env.NODE_ENV === 'production';
  res.cookie('tbb_vid', visitorId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 365 * 24 * 60 * 60 * 1000,
  });

  res.cookie('tbb_consent', JSON.stringify({ essential: true, functional, analytics, marketing }), {
    httpOnly: false,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 365 * 24 * 60 * 60 * 1000,
  });

  res.json({
    message: 'Cookie preferences saved.',
    preferences: { essential: true, functional, analytics, marketing },
  });
});

module.exports = router;
