'use strict';

const express = require('express');
const { getDb } = require('../db/database');
const env = require('../config/env');
const { calculateTotals } = require('../utils/format');
const { cartAddSchema, cartUpdateSchema, formatZodErrors } = require('../utils/validation');

const router = express.Router();

function getOwner(req) {
  if (req.user) return { column: 'user_id', value: req.user.id };
  // Touch session so express-session sets cookie for guests
  req.session.hasCart = true;
  return { column: 'session_id', value: req.sessionID };
}

function fetchCartSummary(req) {
  const db = getDb();
  const isUser = Boolean(req.user);

  const items = isUser
    ? db.prepare(`
        SELECT ci.id, ci.product_id, ci.quantity,
               p.name, p.slug, p.price, p.image_url, p.image_alt, p.volume, p.is_available,
               c.name AS category_name, c.slug AS category_slug
        FROM cart_items ci
        INNER JOIN products p ON p.id = ci.product_id
        INNER JOIN categories c ON c.id = p.category_id
        WHERE ci.user_id = ?
        ORDER BY ci.id DESC
      `).all(req.user.id)
    : db.prepare(`
        SELECT ci.id, ci.product_id, ci.quantity,
               p.name, p.slug, p.price, p.image_url, p.image_alt, p.volume, p.is_available,
               c.name AS category_name, c.slug AS category_slug
        FROM cart_items ci
        INNER JOIN products p ON p.id = ci.product_id
        INNER JOIN categories c ON c.id = p.category_id
        WHERE ci.user_id IS NULL AND ci.session_id = ?
        ORDER BY ci.id DESC
      `).all(req.sessionID);

  const enriched = items.map((item) => ({
    ...item,
    lineTotal: Math.round(item.price * item.quantity * 100) / 100,
  }));

  const rawSubtotal = enriched.reduce((sum, i) => sum + (i.is_available ? i.lineTotal : 0), 0);
  const itemCount = enriched.reduce((sum, i) => sum + i.quantity, 0);
  const totals = calculateTotals(rawSubtotal, env.deliveryFee, env.freeDeliveryThreshold);

  return {
    items: enriched,
    itemCount,
    ...totals,
  };
}

router.get('/', (req, res) => {
  res.json(fetchCartSummary(req));
});

router.post('/items', (req, res) => {
  const parsed = cartAddSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(formatZodErrors(parsed.error));
  }

  const { productId, quantity } = parsed.data;
  const db = getDb();
  const product = db.prepare('SELECT id, name, is_available FROM products WHERE id = ?').get(productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  if (!product.is_available) {
    return res.status(400).json({ error: 'This item is currently out of stock.' });
  }

  const owner = getOwner(req);
  const existing = owner.column === 'user_id'
    ? db.prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?').get(owner.value, productId)
    : db.prepare('SELECT id, quantity FROM cart_items WHERE user_id IS NULL AND session_id = ? AND product_id = ?').get(owner.value, productId);

  if (existing) {
    const newQty = Math.min(25, existing.quantity + quantity);
    db.prepare('UPDATE cart_items SET quantity = ?, updated_at = datetime(\'now\') WHERE id = ?').run(newQty, existing.id);
  } else if (owner.column === 'user_id') {
    db.prepare('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)').run(owner.value, productId, quantity);
  } else {
    db.prepare('INSERT INTO cart_items (session_id, product_id, quantity) VALUES (?, ?, ?)').run(owner.value, productId, quantity);
  }

  req.session.save(() => {
    const summary = fetchCartSummary(req);
    return res.status(201).json({
      message: `${product.name} added to your cart.`,
      ...summary,
    });
  });
});

router.put('/items/:id', (req, res) => {
  const itemId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    return res.status(400).json({ error: 'Invalid cart item.' });
  }

  const parsed = cartUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(formatZodErrors(parsed.error));
  }

  const db = getDb();
  const owner = req.user
    ? db.prepare('SELECT id FROM cart_items WHERE id = ? AND user_id = ?').get(itemId, req.user.id)
    : db.prepare('SELECT id FROM cart_items WHERE id = ? AND user_id IS NULL AND session_id = ?').get(itemId, req.sessionID);

  if (!owner) {
    return res.status(404).json({ error: 'Cart item not found.' });
  }

  if (parsed.data.quantity === 0) {
    db.prepare('DELETE FROM cart_items WHERE id = ?').run(itemId);
  } else {
    db.prepare('UPDATE cart_items SET quantity = ?, updated_at = datetime(\'now\') WHERE id = ?').run(parsed.data.quantity, itemId);
  }

  return res.json(fetchCartSummary(req));
});

router.delete('/items/:id', (req, res) => {
  const itemId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    return res.status(400).json({ error: 'Invalid cart item.' });
  }

  const db = getDb();
  const result = req.user
    ? db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(itemId, req.user.id)
    : db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id IS NULL AND session_id = ?').run(itemId, req.sessionID);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'Cart item not found.' });
  }

  return res.json(fetchCartSummary(req));
});

router.delete('/', (req, res) => {
  const db = getDb();
  if (req.user) {
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
  } else {
    db.prepare('DELETE FROM cart_items WHERE user_id IS NULL AND session_id = ?').run(req.sessionID);
  }
  return res.json(fetchCartSummary(req));
});

module.exports = router;
module.exports.fetchCartSummary = fetchCartSummary;
