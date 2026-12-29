'use strict';

const express = require('express');
const { getDb } = require('../db/database');

const router = express.Router();

router.get('/categories', (_req, res) => {
  const db = getDb();
  const categories = db.prepare(`
    SELECT c.id, c.name, c.slug, c.description, c.image_url, c.sort_order,
           COUNT(p.id) AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id AND p.is_available = 1
    GROUP BY c.id
    ORDER BY c.sort_order ASC, c.name ASC
  `).all();
  res.json({ categories });
});

router.get('/products', (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  const category = String(req.query.category || '').trim();
  const sort = String(req.query.sort || 'featured').trim();
  const featured = req.query.featured === '1';
  const bestseller = req.query.bestseller === '1';
  const availableOnly = req.query.available === '1';

  const clauses = [];
  const params = [];

  if (q) {
    const like = `%${q}%`;
    clauses.push('(p.name LIKE ? OR p.short_description LIKE ? OR p.description LIKE ? OR p.ingredients LIKE ? OR c.name LIKE ?)');
    params.push(like, like, like, like, like);
  }

  if (category && category !== 'all') {
    clauses.push('c.slug = ?');
    params.push(category);
  }

  if (featured) clauses.push('p.is_featured = 1');
  if (bestseller) clauses.push('p.is_bestseller = 1');
  if (availableOnly) clauses.push('p.is_available = 1');

  let orderBy = 'p.is_featured DESC, p.is_bestseller DESC, p.id ASC';
  if (sort === 'price_asc') orderBy = 'p.price ASC';
  else if (sort === 'price_desc') orderBy = 'p.price DESC';
  else if (sort === 'name_asc') orderBy = 'p.name ASC';
  else if (sort === 'newest') orderBy = 'p.created_at DESC, p.id DESC';

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const products = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    ${where}
    ORDER BY ${orderBy}
  `).all(...params);

  res.json({ products, count: products.length });
});

router.get('/products/:slug', (req, res) => {
  const db = getDb();
  const product = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.slug = ?
  `).get(req.params.slug);

  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const related = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.category_id = ? AND p.id != ? AND p.is_available = 1
    LIMIT 3
  `).all(product.category_id, product.id);

  res.json({ product, related });
});

module.exports = router;
