'use strict';

/**
 * Comprehensive End-to-End Automated Test Suite for The Blend Bar
 * Tests: SSR pages, SEO metadata, JSON-LD, sitemap.xml, robots.txt,
 *        User Auth (bcrypt, validation, session), Cart, COD Checkout,
 *        Orders, Admin Auth & CRUD (products, categories, blogs, orders),
 *        Contact Form, Newsletter, Cookie Consent, Security guards.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');

// Isolate test database in temp directory so we never pollute production/dev data
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'blendbar-test-'));
process.env.DB_PATH = path.join(tmpDir, 'test.db');
process.env.UPLOADS_DIR = path.join(tmpDir, 'uploads');
process.env.PORT = '0'; // Ephemeral free port
process.env.NODE_ENV = 'test';
process.env.SITE_URL = 'https://blendbar.example.com';

const app = require('../server');

class CookieJar {
  constructor() { this.cookies = new Map(); }
  store(res) {
    const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const line of raw) {
      const part = line.split(';')[0];
      const idx = part.indexOf('=');
      if (idx > 0) this.cookies.set(part.slice(0, idx).trim(), part.slice(idx + 1).trim());
    }
  }
  header() {
    return Array.from(this.cookies.entries()).map(([k, v]) => `${k}=${v}`).join('; ');
  }
}

async function req(baseUrl, jar, urlPath, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (jar && jar.header()) headers.Cookie = jar.header();
  let body = opts.body;
  if (body && typeof body === 'object') {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method: opts.method || 'GET',
    headers,
    body,
    redirect: opts.redirect || 'manual',
  });
  if (jar) jar.store(res);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML or XML */ }
  return { status: res.status, text, json, headers: res.headers };
}

async function run() {
  // Wait for server listen socket
  const server = app.server;
  if (!server.listening) {
    await new Promise((resolve) => server.once('listening', resolve));
  }
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  let passed = 0;

  async function test(name, fn) {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  }

  console.log(`\nRunning The Blend Bar E2E QA suite against ${baseUrl}...\n`);

  const guestJar = new CookieJar();
  const userJar = new CookieJar();
  const adminJar = new CookieJar();

  try {
    // 1. Health check
    await test('Health check /healthz responds 200 ok', async () => {
      const r = await req(baseUrl, null, '/healthz');
      assert.strictEqual(r.status, 200);
      assert.strictEqual(r.json.status, 'ok');
    });

    // 2. All 17 website pages + category + product + blog routes render cleanly with SEO metadata
    const publicPages = [
      '/', '/about', '/shop', '/blog', '/contact', '/faq',
      '/terms-and-conditions', '/privacy-policy', '/cookie-policy',
      '/cart', '/checkout', '/login', '/register',
      '/category/milkshakes', '/category/smoothies', '/category/ice-creams',
      '/category/signature-blends', '/category/desserts',
      '/product/belgian-dark-chocolate-milkshake',
      '/blog/top-10-milkshake-flavours-every-dessert-lover-should-try',
      '/blog/milkshakes-vs-smoothies-whats-the-difference',
      '/blog/how-to-make-the-perfect-chocolate-milkshake-at-home',
      '/blog/7-refreshing-smoothie-ideas-for-summer',
      '/blog/why-ice-cream-is-everyones-favourite-dessert',
    ];

    await test(`All ${publicPages.length} pages return 200 with canonical, meta description & H1`, async () => {
      for (const p of publicPages) {
        const r = await req(baseUrl, null, p);
        assert.strictEqual(r.status, 200, `Expected 200 on ${p}, got ${r.status}`);
        assert(r.text.includes('<title>'), `Missing <title> on ${p}`);
        assert(r.text.includes('name="description"'), `Missing meta description on ${p}`);
        assert(r.text.includes('rel="canonical"'), `Missing canonical link on ${p}`);
        assert(r.text.includes('<h1'), `Missing <h1> on ${p}`);
        assert(r.text.includes('property="og:title"'), `Missing Open Graph on ${p}`);
      }
    });

    // 3. Structured Data JSON-LD validation
    await test('JSON-LD schemas present (Organization, Product, Article, BreadcrumbList, FAQPage)', async () => {
      const home = await req(baseUrl, null, '/');
      assert(home.text.includes('"@type":"Organization"'));
      assert(home.text.includes('"@type":"WebSite"'));

      const prod = await req(baseUrl, null, '/product/pistachio-cardamom-cloud');
      assert(prod.text.includes('"@type":"Product"'));
      assert(prod.text.includes('"@type":"BreadcrumbList"'));

      const blog = await req(baseUrl, null, '/blog/top-10-milkshake-flavours-every-dessert-lover-should-try');
      assert(blog.text.includes('"@type":"Article"'));

      const faq = await req(baseUrl, null, '/faq');
      assert(faq.text.includes('"@type":"FAQPage"'));
    });

    // 4. sitemap.xml & robots.txt
    await test('sitemap.xml & robots.txt valid and list products/blogs/categories', async () => {
      const sm = await req(baseUrl, null, '/sitemap.xml');
      assert.strictEqual(sm.status, 200);
      assert(sm.headers.get('content-type').includes('xml'));
      assert(sm.text.includes('<urlset'));
      assert(sm.text.includes('/category/milkshakes'));
      assert(sm.text.includes('/product/belgian-dark-chocolate-milkshake'));
      assert(sm.text.includes('/blog/7-refreshing-smoothie-ideas-for-summer'));

      const rb = await req(baseUrl, null, '/robots.txt');
      assert.strictEqual(rb.status, 200);
      assert(rb.text.includes('User-agent: *'));
      assert(rb.text.includes('Allow: /'));
      assert(rb.text.includes('Sitemap: https://blendbar.example.com/sitemap.xml'));
    });

    // 5. Catalog search & category filtering
    await test('Product search, category filter & sorting work accurately', async () => {
      const all = await req(baseUrl, null, '/api/products');
      assert.strictEqual(all.json.count, 15);

      const search = await req(baseUrl, null, '/api/products?q=pistachio');
      assert(search.json.products.some((p) => p.slug === 'pistachio-cardamom-cloud'));

      const cat = await req(baseUrl, null, '/api/products?category=smoothies');
      assert.strictEqual(cat.json.count, 3);

      const sorted = await req(baseUrl, null, '/api/products?sort=price_asc');
      assert(sorted.json.products[0].price <= sorted.json.products[sorted.json.products.length - 1].price);
    });

    // 6. Unauthorized protection
    await test('Admin API & user-specific routes reject unauthenticated access', async () => {
      const r1 = await req(baseUrl, null, '/api/admin/stats');
      assert.strictEqual(r1.status, 401);
      const r2 = await req(baseUrl, null, '/api/orders');
      assert.strictEqual(r2.status, 401);
      const r3 = await req(baseUrl, null, '/account');
      assert.strictEqual(r3.status, 302);
    });

    // 7. No admin password exposed in frontend HTML
    await test('Admin credentials are never exposed in /admin or storefront HTML', async () => {
      const adm = await req(baseUrl, null, '/admin');
      assert.strictEqual(adm.status, 200);
      assert(!adm.text.includes('admin@123'), 'Admin password must not appear in HTML!');
      assert(!adm.text.includes('admin@gmail.com'), 'Admin email should not be prefilled in HTML!');
    });

    // 8. Guest cart -> Register -> Cart merge
    await test('Guest cart adds items, validates, and merges upon registration', async () => {
      const products = (await req(baseUrl, null, '/api/products')).json.products;
      const shake = products.find((p) => p.slug === 'belgian-dark-chocolate-milkshake');
      const add = await req(baseUrl, guestJar, '/api/cart/items', {
        method: 'POST',
        body: { productId: shake.id, quantity: 2 },
      });
      assert.strictEqual(add.status, 201);
      assert.strictEqual(add.json.itemCount, 2);
      assert.strictEqual(add.json.subtotal, shake.price * 2);
      assert.strictEqual(add.json.deliveryFee, 49); // 498 < 499!

      // Register with invalid password rejected
      const badReg = await req(baseUrl, guestJar, '/api/auth/register', {
        method: 'POST',
        body: { fullName: 'Test User', email: 'qa@example.com', phone: '9876543210', address: '12 Palm Road, Bandra', password: 'short' },
      });
      assert.strictEqual(badReg.status, 400);

      // Register properly (guestJar carries session so cart merges!)
      const reg = await req(baseUrl, guestJar, '/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Aarav Patel',
          email: 'aarav.qa@example.com',
          phone: '+91 98765 43210',
          address: '14 Sea View Apartments, Bandra West',
          password: 'BlendBar2026',
        },
      });
      assert.strictEqual(reg.status, 201);

      const cartAfter = await req(baseUrl, guestJar, '/api/cart');
      assert.strictEqual(cartAfter.json.itemCount, 2, 'Guest cart should merge into new user account');
    });

    // 9. Update cart quantity -> Free delivery threshold -> Checkout COD
    let placedOrderNumber = '';
    await test('Cart quantity update triggers free delivery and COD checkout creates order', async () => {
      const cart1 = await req(baseUrl, guestJar, '/api/cart');
      const itemId = cart1.json.items[0].id;
      const upd = await req(baseUrl, guestJar, `/api/cart/items/${itemId}`, {
        method: 'PUT',
        body: { quantity: 3 },
      });
      assert.strictEqual(upd.json.deliveryFee, 0, 'Subtotal >= 499 should get free delivery');

      const orderRes = await req(baseUrl, guestJar, '/api/orders', {
        method: 'POST',
        body: {
          customerName: 'Aarav Patel',
          customerEmail: 'aarav.qa@example.com',
          customerPhone: '+91 98765 43210',
          deliveryAddress: '14 Sea View Apartments, Bandra West',
          city: 'Mumbai',
          pincode: '400050',
          paymentMethod: 'COD',
        },
      });
      assert.strictEqual(orderRes.status, 201);
      assert.strictEqual(orderRes.json.order.paymentMethod, 'COD');
      assert.strictEqual(orderRes.json.order.deliveryFee, 0);
      placedOrderNumber = orderRes.json.order.orderNumber;

      // Cart should now be empty
      const cartAfter = await req(baseUrl, guestJar, '/api/cart');
      assert.strictEqual(cartAfter.json.itemCount, 0);

      // Order history accessible to user
      const hist = await req(baseUrl, guestJar, '/api/orders');
      assert.strictEqual(hist.status, 200);
      assert(hist.json.orders.some((o) => o.order_number === placedOrderNumber));
    });

    // 10. User profile update, logout & login with bcrypt
    await test('User profile edit, logout, and bcrypt login work cleanly', async () => {
      const upd = await req(baseUrl, guestJar, '/api/auth/profile', {
        method: 'PUT',
        body: { fullName: 'Aarav K. Patel', phone: '+91 98765 11111', address: '22 Hill Road, Bandra West' },
      });
      assert.strictEqual(upd.status, 200);

      await req(baseUrl, guestJar, '/api/auth/logout', { method: 'POST' });
      const meAfter = await req(baseUrl, guestJar, '/api/auth/me');
      assert.strictEqual(meAfter.json.authenticated, false);

      const badLogin = await req(baseUrl, userJar, '/api/auth/login', {
        method: 'POST',
        body: { email: 'aarav.qa@example.com', password: 'WrongPassword1' },
      });
      assert.strictEqual(badLogin.status, 401);

      const login = await req(baseUrl, userJar, '/api/auth/login', {
        method: 'POST',
        body: { email: 'aarav.qa@example.com', password: 'BlendBar2026' },
      });
      assert.strictEqual(login.status, 200);
      assert.strictEqual(login.json.user.fullName, 'Aarav K. Patel');
    });

    // 11. Contact form, Newsletter, Cookie Preferences
    await test('Contact form, newsletter subscription & cookie preferences persist', async () => {
      const c = await req(baseUrl, null, '/api/contact', {
        method: 'POST',
        body: { name: 'Rhea', email: 'rhea@example.com', subject: 'Event catering', message: 'Would love 40 signature shakes for Saturday!' },
      });
      assert.strictEqual(c.status, 201);

      const n = await req(baseUrl, null, '/api/newsletter', {
        method: 'POST',
        body: { email: 'fan@example.com' },
      });
      assert.strictEqual(n.status, 201);

      const prefJar = new CookieJar();
      const ck = await req(baseUrl, prefJar, '/api/cookie-preferences', {
        method: 'POST',
        body: { essential: true, functional: true, analytics: false, marketing: false },
      });
      assert.strictEqual(ck.status, 200);
      assert.strictEqual(ck.json.preferences.analytics, false);

      const ckGet = await req(baseUrl, prefJar, '/api/cookie-preferences');
      assert.strictEqual(ckGet.json.saved, true);
      assert.strictEqual(ckGet.json.preferences.marketing, false);
    });

    // 12. Admin login & full CRUD (products, categories, orders status, blogs, stats)
    await test('Admin login, stats, order status update, product/category/blog CRUD succeed', async () => {
      const badAdm = await req(baseUrl, adminJar, '/api/admin/login', {
        method: 'POST',
        body: { email: 'admin@gmail.com', password: 'wrong' },
      });
      assert.strictEqual(badAdm.status, 401);

      const admLogin = await req(baseUrl, adminJar, '/api/admin/login', {
        method: 'POST',
        body: { email: 'admin@gmail.com', password: 'admin@123' },
      });
      assert.strictEqual(admLogin.status, 200);

      const stats = await req(baseUrl, adminJar, '/api/admin/stats');
      assert.strictEqual(stats.status, 200);
      assert.strictEqual(stats.json.stats.totalOrders, 1);
      assert.strictEqual(stats.json.stats.totalUsers, 1);
      assert(stats.json.stats.totalRevenue > 0);
      assert.strictEqual(stats.json.stats.unreadMessages, 1);
      assert.strictEqual(stats.json.stats.totalSubscribers, 1);

      // Update order status
      const orders = (await req(baseUrl, adminJar, '/api/admin/orders')).json.orders;
      const orderId = orders[0].id;
      const stUpd = await req(baseUrl, adminJar, `/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        body: { status: 'Delivered' },
      });
      assert.strictEqual(stUpd.status, 200);

      // Create & delete category
      const catCreate = await req(baseUrl, adminJar, '/api/admin/categories', {
        method: 'POST',
        body: { name: 'Seasonal Specials', description: 'Limited edition blends' },
      });
      assert.strictEqual(catCreate.status, 201);
      const newCatId = catCreate.json.category.id;

      // Create, update & delete product
      const prodCreate = await req(baseUrl, adminJar, '/api/admin/products', {
        method: 'POST',
        body: {
          name: 'Saffron Almond Royal Shake',
          categoryId: newCatId,
          price: 349,
          description: 'Rich roasted almond milk blended with Kashmiri saffron strands and cream gelato.',
          imageUrl: '/images/milkshake-vanilla.jpg',
          isAvailable: true,
        },
      });
      assert.strictEqual(prodCreate.status, 201);
      const newProdId = prodCreate.json.product.id;

      const prodUpd = await req(baseUrl, adminJar, `/api/admin/products/${newProdId}`, {
        method: 'PUT',
        body: {
          name: 'Saffron Almond Royal Shake',
          categoryId: newCatId,
          price: 329,
          description: 'Updated rich roasted almond milk blended with Kashmiri saffron strands and cream gelato.',
          imageUrl: '/images/milkshake-vanilla.jpg',
          isAvailable: true,
        },
      });
      assert.strictEqual(prodUpd.status, 200);
      assert.strictEqual(prodUpd.json.product.price, 329);

      const prodDel = await req(baseUrl, adminJar, `/api/admin/products/${newProdId}`, { method: 'DELETE' });
      assert.strictEqual(prodDel.status, 200);

      const catDel = await req(baseUrl, adminJar, `/api/admin/categories/${newCatId}`, { method: 'DELETE' });
      assert.strictEqual(catDel.status, 200);

      // Create & delete blog post
      const blogCreate = await req(baseUrl, adminJar, '/api/admin/blogs', {
        method: 'POST',
        body: {
          title: 'Testing Blog SEO Pipeline',
          excerpt: 'A short informative excerpt validating admin blog publishing.',
          content: '<p>Full original article body testing HTML sanitization and publishing flow safely.</p>',
          featuredImage: '/images/hero-banner.jpg',
          isPublished: true,
        },
      });
      assert.strictEqual(blogCreate.status, 201);
      const blogDel = await req(baseUrl, adminJar, `/api/admin/blogs/${blogCreate.json.post.id}`, { method: 'DELETE' });
      assert.strictEqual(blogDel.status, 200);
    });

    // 13. SQL Injection safety check
    await test('Parameterized queries safely neutralize SQL injection inputs', async () => {
      const sqli = await req(baseUrl, null, `/api/products?q=${encodeURIComponent("' OR 1=1 --")}`);
      assert.strictEqual(sqli.status, 200);
      assert.strictEqual(sqli.json.count, 0);
    });

    console.log(`\n🎉 ALL ${passed} E2E TESTS PASSED SUCCESSFULLY!\n`);
  } finally {
    server.close();
    const { closeDb } = require('../src/db/database');
    closeDb();
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

run().catch((err) => {
  console.error('\n❌ TEST FAILED:', err);
  process.exit(1);
});
