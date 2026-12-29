'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb } = require('../db/database');
const { requireAdmin } = require('../middleware/auth');
const { adminAuthLimiter } = require('../middleware/rateLimit');
const { uploadImage } = require('../middleware/upload');
const { slugify, sanitizeBlogHtml, sanitizeUrl } = require('../utils/format');
const {
  loginSchema,
  categorySchema,
  productSchema,
  blogSchema,
  orderStatusSchema,
  formatZodErrors,
} = require('../utils/validation');

const router = express.Router();

// Admin Auth
router.post('/login', adminAuthLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(formatZodErrors(parsed.error));
  }

  const { email, password } = parsed.data;
  const db = getDb();
  const admin = db.prepare('SELECT id, name, email, role, password_hash FROM admins WHERE email = ?').get(email);
  if (!admin) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }

  const valid = await bcrypt.compare(password, admin.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }

  db.prepare('UPDATE admins SET last_login_at = datetime(\'now\') WHERE id = ?').run(admin.id);

  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: 'Could not establish admin session.' });
    req.session.adminId = admin.id;
    req.session.save(() => {
      res.json({
        message: 'Admin sign-in successful.',
        admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
      });
    });
  });
});

router.post('/logout', (req, res) => {
  if (!req.session) return res.json({ message: 'Signed out.' });
  delete req.session.adminId;
  req.session.save(() => res.json({ message: 'Admin signed out.' }));
});

router.get('/me', (req, res) => {
  if (!req.admin) return res.json({ authenticated: false, admin: null });
  res.json({ authenticated: true, admin: req.admin });
});

// All routes below require authenticated admin
router.use(requireAdmin);

// Image upload
router.post('/upload', uploadImage.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Please select a JPG, PNG, or WEBP image file.' });
  }
  res.status(201).json({
    url: `/uploads/${req.file.filename}`,
    filename: req.file.filename,
  });
});

// Dashboard overview stats & revenue summaries
router.get('/stats', (_req, res) => {
  const db = getDb();
  const totalOrders = db.prepare('SELECT COUNT(*) AS c FROM orders').get().c;
  const pendingOrders = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status IN ('Pending','Confirmed','Preparing')").get().c;
  const deliveredOrders = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status = 'Delivered'").get().c;
  const totalRevenue = db.prepare("SELECT COALESCE(SUM(total), 0) AS s FROM orders WHERE status != 'Cancelled'").get().s;
  const deliveredRevenue = db.prepare("SELECT COALESCE(SUM(total), 0) AS s FROM orders WHERE status = 'Delivered'").get().s;
  const totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  const totalProducts = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
  const totalCategories = db.prepare('SELECT COUNT(*) AS c FROM categories').get().c;
  const totalBlogs = db.prepare('SELECT COUNT(*) AS c FROM blog_posts').get().c;
  const totalSubscribers = db.prepare('SELECT COUNT(*) AS c FROM newsletter_subscribers').get().c;
  const unreadMessages = db.prepare("SELECT COUNT(*) AS c FROM contact_messages WHERE status = 'New'").get().c;

  const statusBreakdown = db.prepare(`
    SELECT status, COUNT(*) AS count, COALESCE(SUM(total), 0) AS revenue
    FROM orders
    GROUP BY status
  `).all();

  const topProducts = db.prepare(`
    SELECT oi.product_name, SUM(oi.quantity) AS units_sold, SUM(oi.line_total) AS revenue
    FROM order_items oi
    INNER JOIN orders o ON o.id = oi.order_id
    WHERE o.status != 'Cancelled'
    GROUP BY oi.product_name
    ORDER BY revenue DESC
    LIMIT 5
  `).all();

  const recentOrders = db.prepare(`
    SELECT id, order_number, customer_name, total, status, created_at
    FROM orders
    ORDER BY created_at DESC, id DESC
    LIMIT 6
  `).all();

  const monthlyRevenue = db.prepare(`
    SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
    FROM orders
    WHERE status != 'Cancelled'
    GROUP BY substr(created_at, 1, 7)
    ORDER BY month DESC
    LIMIT 6
  `).all().reverse();

  res.json({
    stats: {
      totalOrders,
      pendingOrders,
      deliveredOrders,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      deliveredRevenue: Math.round(deliveredRevenue * 100) / 100,
      totalUsers,
      totalProducts,
      totalCategories,
      totalBlogs,
      totalSubscribers,
      unreadMessages,
    },
    statusBreakdown,
    topProducts,
    recentOrders,
    monthlyRevenue,
  });
});

// --- CATEGORIES CRUD ---
router.get('/categories', (_req, res) => {
  const db = getDb();
  const categories = db.prepare(`
    SELECT c.*, COUNT(p.id) AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id
    ORDER BY c.sort_order ASC, c.id ASC
  `).all();
  res.json({ categories });
});

router.post('/categories', (req, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(formatZodErrors(parsed.error));
  const data = parsed.data;
  const slug = slugify(data.slug || data.name);
  if (!slug) return res.status(400).json({ error: 'Invalid category name.' });

  const db = getDb();
  try {
    const r = db.prepare(`
      INSERT INTO categories (name, slug, description, image_url, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `).run(data.name, slug, data.description, sanitizeUrl(data.imageUrl), data.sortOrder);
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(r.lastInsertRowid);
    res.status(201).json({ message: 'Category created.', category });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'A category with that name or slug already exists.' });
    }
    throw err;
  }
});

router.put('/categories/:id', (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(formatZodErrors(parsed.error));
  const data = parsed.data;
  const slug = slugify(data.slug || data.name);

  const db = getDb();
  try {
    const r = db.prepare(`
      UPDATE categories SET name = ?, slug = ?, description = ?, image_url = ?, sort_order = ?
      WHERE id = ?
    `).run(data.name, slug, data.description, sanitizeUrl(data.imageUrl), data.sortOrder, id);
    if (r.changes === 0) return res.status(404).json({ error: 'Category not found.' });
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    res.json({ message: 'Category updated.', category });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Another category already uses this name or slug.' });
    }
    throw err;
  }
});

router.delete('/categories/:id', (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const db = getDb();
  const count = db.prepare('SELECT COUNT(*) AS c FROM products WHERE category_id = ?').get(id).c;
  if (count > 0) {
    return res.status(400).json({ error: `Cannot delete category with ${count} linked product(s). Move or delete those products first.` });
  }
  const r = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  if (r.changes === 0) return res.status(404).json({ error: 'Category not found.' });
  res.json({ message: 'Category deleted.' });
});

// --- PRODUCTS CRUD ---
router.get('/products', (_req, res) => {
  const db = getDb();
  const products = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    ORDER BY p.id DESC
  `).all();
  res.json({ products });
});

router.post('/products', (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(formatZodErrors(parsed.error));
  const data = parsed.data;
  const slug = slugify(data.slug || data.name);
  const db = getDb();

  const cat = db.prepare('SELECT id FROM categories WHERE id = ?').get(data.categoryId);
  if (!cat) return res.status(400).json({ error: 'Selected category does not exist.' });

  const comparePrice = (data.comparePrice === '' || data.comparePrice === null || data.comparePrice === undefined)
    ? null
    : Number(data.comparePrice);

  try {
    const r = db.prepare(`
      INSERT INTO products (
        category_id, name, slug, short_description, description, price, compare_price,
        image_url, image_alt, volume, ingredients, is_available, is_featured, is_bestseller,
        meta_title, meta_description
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.categoryId,
      data.name,
      slug,
      data.shortDescription || data.description.slice(0, 140),
      data.description,
      data.price,
      comparePrice,
      sanitizeUrl(data.imageUrl) || '/images/milkshake-chocolate.jpg',
      data.imageAlt || `${data.name} by The Blend Bar`,
      data.volume || '350 ml',
      data.ingredients || '',
      data.isAvailable ? 1 : 0,
      data.isFeatured ? 1 : 0,
      data.isBestseller ? 1 : 0,
      data.metaTitle || `${data.name} | The Blend Bar`,
      data.metaDescription || data.description.slice(0, 155)
    );
    const product = db.prepare('SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?').get(r.lastInsertRowid);
    res.status(201).json({ message: 'Product added.', product });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'A product with this slug already exists.' });
    }
    throw err;
  }
});

router.put('/products/:id', (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(formatZodErrors(parsed.error));
  const data = parsed.data;
  const slug = slugify(data.slug || data.name);
  const db = getDb();

  const comparePrice = (data.comparePrice === '' || data.comparePrice === null || data.comparePrice === undefined)
    ? null
    : Number(data.comparePrice);

  try {
    const r = db.prepare(`
      UPDATE products SET
        category_id = ?, name = ?, slug = ?, short_description = ?, description = ?,
        price = ?, compare_price = ?, image_url = ?, image_alt = ?, volume = ?, ingredients = ?,
        is_available = ?, is_featured = ?, is_bestseller = ?, meta_title = ?, meta_description = ?,
        updated_at = datetime('now')
      WHERE id = ?
    `).run(
      data.categoryId,
      data.name,
      slug,
      data.shortDescription || data.description.slice(0, 140),
      data.description,
      data.price,
      comparePrice,
      sanitizeUrl(data.imageUrl) || '/images/milkshake-chocolate.jpg',
      data.imageAlt || `${data.name} by The Blend Bar`,
      data.volume || '350 ml',
      data.ingredients || '',
      data.isAvailable ? 1 : 0,
      data.isFeatured ? 1 : 0,
      data.isBestseller ? 1 : 0,
      data.metaTitle || `${data.name} | The Blend Bar`,
      data.metaDescription || data.description.slice(0, 155),
      id
    );
    if (r.changes === 0) return res.status(404).json({ error: 'Product not found.' });
    const product = db.prepare('SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?').get(id);
    res.json({ message: 'Product updated.', product });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Another product already uses this slug.' });
    }
    throw err;
  }
});

router.delete('/products/:id', (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const db = getDb();
  const r = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (r.changes === 0) return res.status(404).json({ error: 'Product not found.' });
  res.json({ message: 'Product deleted.' });
});

// --- ORDERS MANAGEMENT ---
router.get('/orders', (req, res) => {
  const db = getDb();
  const status = String(req.query.status || '').trim();
  const orders = status && status !== 'all'
    ? db.prepare('SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC, id DESC').all(status)
    : db.prepare('SELECT * FROM orders ORDER BY created_at DESC, id DESC').all();

  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  res.json({ orders: orders.map((o) => ({ ...o, items: getItems.all(o.id) })) });
});

router.put('/orders/:id/status', (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const parsed = orderStatusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(formatZodErrors(parsed.error));

  const db = getDb();
  const r = db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(parsed.data.status, id);
  if (r.changes === 0) return res.status(404).json({ error: 'Order not found.' });
  res.json({ message: `Order status updated to ${parsed.data.status}.`, status: parsed.data.status });
});

// --- REGISTERED USERS ---
router.get('/users', (_req, res) => {
  const db = getDb();
  const users = db.prepare(`
    SELECT u.id, u.full_name, u.email, u.phone, u.address, u.created_at,
           COUNT(o.id) AS order_count,
           COALESCE(SUM(CASE WHEN o.status != 'Cancelled' THEN o.total ELSE 0 END), 0) AS total_spent
    FROM users u
    LEFT JOIN orders o ON o.user_id = u.id
    GROUP BY u.id
    ORDER BY u.created_at DESC
  `).all();
  res.json({ users });
});

// --- BLOG POSTS CRUD ---
router.get('/blogs', (_req, res) => {
  const db = getDb();
  const posts = db.prepare('SELECT * FROM blog_posts ORDER BY published_at DESC, id DESC').all();
  res.json({ posts });
});

router.post('/blogs', (req, res) => {
  const parsed = blogSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(formatZodErrors(parsed.error));
  const data = parsed.data;
  const slug = slugify(data.slug || data.title);
  const db = getDb();

  try {
    const r = db.prepare(`
      INSERT INTO blog_posts (
        title, slug, excerpt, content, featured_image, image_alt, author,
        category, keywords, meta_title, meta_description, reading_time, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.title,
      slug,
      data.excerpt,
      sanitizeBlogHtml(data.content),
      sanitizeUrl(data.featuredImage) || '/images/hero-banner.jpg',
      data.imageAlt || data.title,
      data.author,
      data.category,
      data.keywords || '',
      data.metaTitle || `${data.title} | The Blend Bar`,
      data.metaDescription || data.excerpt.slice(0, 160),
      data.readingTime || '5 min read',
      data.isPublished ? 1 : 0
    );
    const post = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(r.lastInsertRowid);
    res.status(201).json({ message: 'Blog post published.', post });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'A blog post with this slug already exists.' });
    }
    throw err;
  }
});

router.put('/blogs/:id', (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const parsed = blogSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(formatZodErrors(parsed.error));
  const data = parsed.data;
  const slug = slugify(data.slug || data.title);
  const db = getDb();

  try {
    const r = db.prepare(`
      UPDATE blog_posts SET
        title = ?, slug = ?, excerpt = ?, content = ?, featured_image = ?, image_alt = ?,
        author = ?, category = ?, keywords = ?, meta_title = ?, meta_description = ?,
        reading_time = ?, is_published = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(
      data.title,
      slug,
      data.excerpt,
      sanitizeBlogHtml(data.content),
      sanitizeUrl(data.featuredImage) || '/images/hero-banner.jpg',
      data.imageAlt || data.title,
      data.author,
      data.category,
      data.keywords || '',
      data.metaTitle || `${data.title} | The Blend Bar`,
      data.metaDescription || data.excerpt.slice(0, 160),
      data.readingTime || '5 min read',
      data.isPublished ? 1 : 0,
      id
    );
    if (r.changes === 0) return res.status(404).json({ error: 'Blog post not found.' });
    const post = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(id);
    res.json({ message: 'Blog post updated.', post });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Another blog post already uses this slug.' });
    }
    throw err;
  }
});

router.delete('/blogs/:id', (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const db = getDb();
  const r = db.prepare('DELETE FROM blog_posts WHERE id = ?').run(id);
  if (r.changes === 0) return res.status(404).json({ error: 'Blog post not found.' });
  res.json({ message: 'Blog post deleted.' });
});

// --- MESSAGES & SUBSCRIBERS ---
router.get('/messages', (_req, res) => {
  const db = getDb();
  const messages = db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC, id DESC').all();
  res.json({ messages });
});

router.put('/messages/:id/status', (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const status = String(req.body.status || '');
  if (!['New', 'Read', 'Replied'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  const db = getDb();
  db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(status, id);
  res.json({ message: 'Message updated.' });
});

router.get('/subscribers', (_req, res) => {
  const db = getDb();
  const subscribers = db.prepare('SELECT * FROM newsletter_subscribers ORDER BY subscribed_at DESC').all();
  res.json({ subscribers });
});

module.exports = router;
