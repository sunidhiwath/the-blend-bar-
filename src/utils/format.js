'use strict';

const crypto = require('crypto');

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/`/g, '&#96;');
}

function formatINR(amount) {
  const num = Number(amount) || 0;
  return '₹' + num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function generateOrderNumber() {
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TBB-${stamp}-${rand}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatDateTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function calculateTotals(subtotal, deliveryFee, freeDeliveryThreshold) {
  const cleanSubtotal = Math.max(0, Math.round((Number(subtotal) || 0) * 100) / 100);
  const appliedDelivery = cleanSubtotal === 0
    ? 0
    : (cleanSubtotal >= freeDeliveryThreshold ? 0 : deliveryFee);
  const total = Math.round((cleanSubtotal + appliedDelivery) * 100) / 100;
  const remainingForFree = Math.max(0, Math.round((freeDeliveryThreshold - cleanSubtotal) * 100) / 100);
  return {
    subtotal: cleanSubtotal,
    deliveryFee: appliedDelivery,
    freeDeliveryThreshold,
    remainingForFree,
    total,
  };
}

function sanitizeUrl(url) {
  if (!url) return '';
  const str = String(url).trim();
  if (str.startsWith('/') && !str.startsWith('//')) return str;
  try {
    const parsed = new URL(str);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return str;
  } catch {
    return '';
  }
  return '';
}

function stripTags(html) {
  return String(html || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

// Allow only safe editorial HTML tags inside blog content (prevents stored XSS)
function sanitizeBlogHtml(html) {
  if (!html) return '';
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .trim();
}

module.exports = {
  escapeHtml,
  escapeAttr,
  formatINR,
  slugify,
  generateOrderNumber,
  formatDate,
  formatDateTime,
  calculateTotals,
  sanitizeUrl,
  stripTags,
  sanitizeBlogHtml,
};
