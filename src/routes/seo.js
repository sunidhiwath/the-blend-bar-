'use strict';

const express = require('express');
const env = require('../config/env');
const { getDb } = require('../db/database');

const router = express.Router();

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

router.get('/robots.txt', (_req, res) => {
  res.type('text/plain');
  res.send([
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /account',
    'Disallow: /orders',
    'Disallow: /checkout',
    '',
    `Sitemap: ${env.siteUrl}/sitemap.xml`,
    '',
  ].join('\n'));
});

router.get('/sitemap.xml', (_req, res) => {
  const db = getDb();
  const staticPages = [
    { loc: '/', changefreq: 'daily', priority: '1.0' },
    { loc: '/shop', changefreq: 'daily', priority: '0.9' },
    { loc: '/blog', changefreq: 'weekly', priority: '0.9' },
    { loc: '/about', changefreq: 'monthly', priority: '0.7' },
    { loc: '/contact', changefreq: 'monthly', priority: '0.7' },
    { loc: '/faq', changefreq: 'monthly', priority: '0.6' },
    { loc: '/terms-and-conditions', changefreq: 'yearly', priority: '0.3' },
    { loc: '/privacy-policy', changefreq: 'yearly', priority: '0.3' },
    { loc: '/cookie-policy', changefreq: 'yearly', priority: '0.3' },
  ];

  const categories = db.prepare('SELECT slug, created_at FROM categories ORDER BY sort_order ASC').all();
  const products = db.prepare('SELECT slug, updated_at FROM products ORDER BY id ASC').all();
  const posts = db.prepare('SELECT slug, updated_at, published_at FROM blog_posts WHERE is_published = 1 ORDER BY published_at DESC').all();

  const today = new Date().toISOString().split('T')[0];
  const entries = [];

  for (const page of staticPages) {
    entries.push(`  <url>
    <loc>${escapeXml(env.siteUrl + page.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`);
  }

  for (const cat of categories) {
    const mod = (cat.created_at || today).slice(0, 10);
    entries.push(`  <url>
    <loc>${escapeXml(`${env.siteUrl}/category/${cat.slug}`)}</loc>
    <lastmod>${mod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`);
  }

  for (const prod of products) {
    const mod = (prod.updated_at || today).slice(0, 10);
    entries.push(`  <url>
    <loc>${escapeXml(`${env.siteUrl}/product/${prod.slug}`)}</loc>
    <lastmod>${mod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`);
  }

  for (const post of posts) {
    const mod = (post.updated_at || post.published_at || today).slice(0, 10);
    entries.push(`  <url>
    <loc>${escapeXml(`${env.siteUrl}/blog/${post.slug}`)}</loc>
    <lastmod>${mod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>`;

  res.type('application/xml');
  res.send(xml);
});

module.exports = router;
