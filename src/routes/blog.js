'use strict';

const express = require('express');
const { getDb } = require('../db/database');

const router = express.Router();

router.get('/', (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  const category = String(req.query.category || '').trim();

  const clauses = ['is_published = 1'];
  const params = [];

  if (q) {
    const like = `%${q}%`;
    clauses.push('(title LIKE ? OR excerpt LIKE ? OR keywords LIKE ?)');
    params.push(like, like, like);
  }
  if (category && category !== 'all') {
    clauses.push('category = ?');
    params.push(category);
  }

  const posts = db.prepare(`
    SELECT id, title, slug, excerpt, featured_image, image_alt, author,
           category, keywords, reading_time, published_at, updated_at
    FROM blog_posts
    WHERE ${clauses.join(' AND ')}
    ORDER BY published_at DESC, id DESC
  `).all(...params);

  res.json({ posts });
});

router.get('/:slug', (req, res) => {
  const db = getDb();
  const post = db.prepare('SELECT * FROM blog_posts WHERE slug = ? AND is_published = 1').get(req.params.slug);
  if (!post) {
    return res.status(404).json({ error: 'Blog post not found.' });
  }
  res.json({ post });
});

module.exports = router;
