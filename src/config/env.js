'use strict';

const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';

// Generate ephemeral fallback secret only in local dev if missing.
// In production on Render, SESSION_SECRET is auto-generated via render.yaml envVars.
const sessionSecret = process.env.SESSION_SECRET || (
  isProduction
    ? (() => {
        console.warn('[CONFIG] WARNING: SESSION_SECRET not set in production! Generating temporary secret.');
        return crypto.randomBytes(48).toString('hex');
      })()
    : 'dev-blend-bar-local-secret-change-in-production'
);

const rootDir = path.resolve(__dirname, '..', '..');
const rawDbPath = process.env.DB_PATH || './data/blendbar.db';
const dbPath = path.isAbsolute(rawDbPath) ? rawDbPath : path.resolve(rootDir, rawDbPath);

const rawUploadsDir = process.env.UPLOADS_DIR || './public/uploads';
const uploadsDir = path.isAbsolute(rawUploadsDir) ? rawUploadsDir : path.resolve(rootDir, rawUploadsDir);

const port = Number.parseInt(process.env.PORT, 10) || 3000;
const siteUrl = (process.env.SITE_URL || `http://localhost:${port}`).replace(/\/+$/, '');

const deliveryFee = Number.isFinite(Number(process.env.DELIVERY_FEE))
  ? Math.max(0, Number(process.env.DELIVERY_FEE))
  : 49;

const freeDeliveryThreshold = Number.isFinite(Number(process.env.FREE_DELIVERY_THRESHOLD))
  ? Math.max(0, Number(process.env.FREE_DELIVERY_THRESHOLD))
  : 499;

module.exports = {
  isProduction,
  port,
  rootDir,
  dbPath,
  uploadsDir,
  siteUrl,
  sessionSecret,
  adminSeed: {
    name: process.env.ADMIN_NAME || 'Blend Bar Admin',
    email: (process.env.ADMIN_EMAIL || 'admin@gmail.com').trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || 'admin@123',
  },
  deliveryFee,
  freeDeliveryThreshold,
  brand: {
    name: 'The Blend Bar',
    tagline: 'Blend. Sip. Repeat.',
    description: 'The Blend Bar is a modern beverage and dessert brand offering handcrafted milkshakes, smoothies, artisan ice creams and signature blended drinks.',
    email: 'hello@theblendbar.in',
    phone: '+91 98765 43210',
    address: '42 Courtyard Lane, Bandra West, Mumbai, Maharashtra 400050, India',
    hours: 'Daily: 10:00 AM – 11:30 PM IST',
  },
};
