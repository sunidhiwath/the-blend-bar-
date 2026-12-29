'use strict';

const { getDb } = require('../db/database');

function attachAuthLocals(req, res, next) {
  const db = getDb();
  res.locals.user = null;
  res.locals.admin = null;
  res.locals.cartCount = 0;

  try {
    if (req.session && req.session.userId) {
      const user = db.prepare(
        'SELECT id, full_name, email, phone, address, created_at FROM users WHERE id = ?'
      ).get(req.session.userId);
      if (user) {
        req.user = user;
        res.locals.user = user;
      } else {
        delete req.session.userId;
      }
    }

    if (req.session && req.session.adminId) {
      const admin = db.prepare(
        'SELECT id, name, email, role FROM admins WHERE id = ?'
      ).get(req.session.adminId);
      if (admin) {
        req.admin = admin;
        res.locals.admin = admin;
      } else {
        delete req.session.adminId;
      }
    }

    if (req.user) {
      const row = db.prepare(
        'SELECT COALESCE(SUM(quantity), 0) AS total FROM cart_items WHERE user_id = ?'
      ).get(req.user.id);
      res.locals.cartCount = row ? row.total : 0;
    } else if (req.sessionID) {
      const row = db.prepare(
        'SELECT COALESCE(SUM(quantity), 0) AS total FROM cart_items WHERE user_id IS NULL AND session_id = ?'
      ).get(req.sessionID);
      res.locals.cartCount = row ? row.total : 0;
    }
  } catch (err) {
    console.error('[AUTH] Failed to attach locals:', err.message);
  }

  next();
}

function requireUser(req, res, next) {
  if (!req.user) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ error: 'Please log in to continue.' });
    }
    return res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.admin) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ error: 'Admin authentication required.' });
    }
    return res.redirect('/admin');
  }
  return next();
}

function mergeGuestCart(sessionId, userId) {
  if (!sessionId || !userId) return;
  const db = getDb();
  const guestItems = db.prepare(
    'SELECT id, product_id, quantity FROM cart_items WHERE user_id IS NULL AND session_id = ?'
  ).all(sessionId);

  for (const item of guestItems) {
    const existing = db.prepare(
      'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?'
    ).get(userId, item.product_id);

    if (existing) {
      const newQty = Math.min(25, existing.quantity + item.quantity);
      db.prepare('UPDATE cart_items SET quantity = ?, updated_at = datetime(\'now\') WHERE id = ?')
        .run(newQty, existing.id);
      db.prepare('DELETE FROM cart_items WHERE id = ?').run(item.id);
    } else {
      db.prepare(
        'UPDATE cart_items SET user_id = ?, session_id = NULL, updated_at = datetime(\'now\') WHERE id = ?'
      ).run(userId, item.id);
    }
  }
}

module.exports = {
  attachAuthLocals,
  requireUser,
  requireAdmin,
  mergeGuestCart,
};
