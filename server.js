'use strict';

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const session = require('express-session');

const env = require('./src/config/env');
const { getDb, closeDb } = require('./src/db/database');
const { seedDatabase } = require('./src/db/seed');
const SQLiteSessionStore = require('./src/db/session-store');
const { attachAuthLocals } = require('./src/middleware/auth');
const { apiLimiter } = require('./src/middleware/rateLimit');

const authRoutes = require('./src/routes/auth');
const catalogRoutes = require('./src/routes/catalog');
const cartRoutes = require('./src/routes/cart');
const orderRoutes = require('./src/routes/orders');
const blogRoutes = require('./src/routes/blog');
const formRoutes = require('./src/routes/forms');
const adminRoutes = require('./src/routes/admin');
const seoRoutes = require('./src/routes/seo');
const pageRoutes = require('./src/routes/pages');

// Initialize SQLite schema & idempotent seed automatically on launch
getDb();
seedDatabase();

const app = express();

// Trust Render's reverse proxy so secure cookies & rate-limiting use real client IP/HTTPS
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Security headers with carefully configured CSP for Google Fonts & local assets
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: env.isProduction ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
}));

app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Persistent SQLite-backed session store (survives restarts on Render)
app.use(session({
  name: 'tbb.sid',
  store: new SQLiteSessionStore(),
  secret: env.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  },
}));

// Static assets with fast browser caching
app.use(express.static(path.join(env.rootDir, 'public'), {
  maxAge: env.isProduction ? '7d' : '0',
  etag: true,
}));
// Serve persistent uploads directory (maps cleanly on Render persistent disk)
app.use('/uploads', express.static(env.uploadsDir, {
  maxAge: env.isProduction ? '7d' : '0',
}));

// Health check endpoint for Render
app.get('/healthz', (_req, res) => {
  res.json({ status: 'ok', service: env.brand.name, timestamp: new Date().toISOString() });
});

// Attach user/admin/cartCount locals to every request
app.use(attachAuthLocals);

// SEO routes (sitemap.xml & robots.txt)
app.use(seoRoutes);

// REST API routes
app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api', catalogRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api', formRoutes);
app.use('/api/admin', adminRoutes);

// API 404 fallback
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Server-rendered SEO-friendly HTML page routes
app.use(pageRoutes);

// Global error handler
app.use((err, req, res, _next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Uploaded file is too large. Maximum size is 4 MB.' });
  }
  if (err && err.message && err.message.includes('Only JPG, PNG, and WEBP')) {
    return res.status(400).json({ error: err.message });
  }
  console.error('[SERVER ERROR]', err);
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(500).json({ error: 'An unexpected server error occurred.' });
  }
  res.status(500).send('Something went wrong on our end. Please refresh and try again.');
});

const server = app.listen(env.port, () => {
  console.log(`\n  🍹 ${env.brand.name} is live at ${env.siteUrl}`);
  console.log(`  📦 SQLite database: ${env.dbPath}`);
  console.log(`  🛡️  Mode: ${env.isProduction ? 'production' : 'development'}\n`);
});

app.server = server;

function gracefulShutdown(signal) {
  console.log(`[SERVER] Received ${signal}. Closing cleanly...`);
  server.close(() => {
    closeDb();
    process.exit(0);
  });
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

module.exports = app;
