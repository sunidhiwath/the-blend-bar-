'use strict';

const express = require('express');
const { getDb, runInTransaction } = require('../db/database');
const env = require('../config/env');
const { requireUser } = require('../middleware/auth');
const { calculateTotals, generateOrderNumber } = require('../utils/format');
const { orderCreateSchema, formatZodErrors } = require('../utils/validation');

const router = express.Router();

// Place order (Cash on Delivery) — works for logged-in users and supports guests too
router.post('/', (req, res) => {
  const parsed = orderCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(formatZodErrors(parsed.error));
  }

  const data = parsed.data;
  const userId = req.user ? req.user.id : null;

  try {
    const order = runInTransaction((db) => {
      const cartItems = userId
        ? db.prepare(`
            SELECT ci.id, ci.product_id, ci.quantity,
                   p.name, p.price, p.image_url, p.is_available
            FROM cart_items ci
            INNER JOIN products p ON p.id = ci.product_id
            WHERE ci.user_id = ?
          `).all(userId)
        : db.prepare(`
            SELECT ci.id, ci.product_id, ci.quantity,
                   p.name, p.price, p.image_url, p.is_available
            FROM cart_items ci
            INNER JOIN products p ON p.id = ci.product_id
            WHERE ci.user_id IS NULL AND ci.session_id = ?
          `).all(req.sessionID);

      if (!cartItems.length) {
        const err = new Error('Your cart is empty. Please add items before checking out.');
        err.status = 400;
        throw err;
      }

      const unavailable = cartItems.find((i) => !i.is_available);
      if (unavailable) {
        const err = new Error(`${unavailable.name} is currently out of stock. Please remove it from your cart.`);
        err.status = 400;
        throw err;
      }

      const rawSubtotal = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const totals = calculateTotals(rawSubtotal, env.deliveryFee, env.freeDeliveryThreshold);
      const orderNumber = generateOrderNumber();

      const insertOrder = db.prepare(`
        INSERT INTO orders (
          order_number, user_id, customer_name, customer_email, customer_phone,
          delivery_address, city, pincode, notes, payment_method, status,
          subtotal, delivery_fee, total
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'COD', 'Pending', ?, ?, ?)
      `).run(
        orderNumber,
        userId,
        data.customerName,
        data.customerEmail,
        data.customerPhone,
        data.deliveryAddress,
        data.city,
        data.pincode,
        data.notes || '',
        totals.subtotal,
        totals.deliveryFee,
        totals.total
      );

      const orderId = Number(insertOrder.lastInsertRowid);
      const insertItem = db.prepare(`
        INSERT INTO order_items (
          order_id, product_id, product_name, product_image, unit_price, quantity, line_total
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      const items = [];
      for (const item of cartItems) {
        const lineTotal = Math.round(item.price * item.quantity * 100) / 100;
        insertItem.run(orderId, item.product_id, item.name, item.image_url, item.price, item.quantity, lineTotal);
        items.push({
          productId: item.product_id,
          productName: item.name,
          productImage: item.image_url,
          unitPrice: item.price,
          quantity: item.quantity,
          lineTotal,
        });
      }

      if (userId) {
        db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(userId);
      } else {
        db.prepare('DELETE FROM cart_items WHERE user_id IS NULL AND session_id = ?').run(req.sessionID);
      }

      return {
        id: orderId,
        orderNumber,
        status: 'Pending',
        paymentMethod: 'COD',
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone,
        deliveryAddress: data.deliveryAddress,
        city: data.city,
        pincode: data.pincode,
        ...totals,
        items,
      };
    });

    // Store last guest order number in session so confirmation page can display it securely
    req.session.lastOrderNumber = order.orderNumber;
    req.session.save(() => {
      res.status(201).json({
        message: 'Order placed successfully with Cash on Delivery!',
        order,
      });
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    console.error('[ORDER] Placement failed:', err);
    return res.status(500).json({ error: 'Unable to place your order right now. Please try again.' });
  }
});

// Logged-in user's order history
router.get('/', requireUser, (req, res) => {
  const db = getDb();
  const orders = db.prepare(`
    SELECT * FROM orders
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
  `).all(req.user.id);

  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const fullOrders = orders.map((o) => ({ ...o, items: getItems.all(o.id) }));
  res.json({ orders: fullOrders });
});

router.get('/:orderNumber', (req, res) => {
  const db = getDb();
  const order = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(req.params.orderNumber);
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  const isOwner = req.user && order.user_id === req.user.id;
  const isGuestSessionOwner = req.session && req.session.lastOrderNumber === order.order_number;
  const isAdmin = Boolean(req.admin);

  if (!isOwner && !isGuestSessionOwner && !isAdmin) {
    return res.status(403).json({ error: 'You are not authorized to view this order.' });
  }

  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.json({ order: { ...order, items } });
});

module.exports = router;
