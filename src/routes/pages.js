'use strict';

const express = require('express');
const env = require('../config/env');
const { getDb } = require('../db/database');
const { requireUser } = require('../middleware/auth');
const { renderLayout } = require('../templates/layout');
const {
  organizationSchema,
  websiteSchema,
  breadcrumbSchema,
  productSchema,
  articleSchema,
  faqSchema,
} = require('../templates/seo-meta');
const {
  renderHomePage,
  renderAboutPage,
  renderShopPage,
  renderProductDetailPage,
} = require('../templates/pages/storefront');
const {
  renderCartPage,
  renderCheckoutPage,
  renderLoginPage,
  renderRegisterPage,
  renderAccountPage,
  renderOrdersPage,
} = require('../templates/pages/commerce');
const {
  renderBlogListPage,
  renderBlogDetailPage,
  renderContactPage,
  renderFaqPage,
  renderLegalPage,
  FAQ_ITEMS,
} = require('../templates/pages/content');
const { renderAdminPage } = require('../templates/pages/admin');

const router = express.Router();

function getCategories(db) {
  return db.prepare(`
    SELECT c.*, COUNT(p.id) AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id AND p.is_available = 1
    GROUP BY c.id
    ORDER BY c.sort_order ASC, c.name ASC
  `).all();
}

// 1. Home
router.get('/', (req, res) => {
  const db = getDb();
  const categories = getCategories(db);
  const featuredProducts = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p INNER JOIN categories c ON c.id = p.category_id
    WHERE p.is_featured = 1 AND p.is_available = 1
    ORDER BY p.id ASC LIMIT 4
  `).all();
  const bestsellers = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p INNER JOIN categories c ON c.id = p.category_id
    WHERE p.is_bestseller = 1 AND p.is_available = 1
    ORDER BY p.id ASC LIMIT 4
  `).all();
  const latestBlogs = db.prepare(`
    SELECT * FROM blog_posts WHERE is_published = 1
    ORDER BY published_at DESC LIMIT 3
  `).all();

  const html = renderLayout({
    currentPath: '/',
    locals: res.locals,
    seo: {
      title: 'The Blend Bar — Artisan Milkshakes, Smoothies, Ice Creams & Dessert Delivery',
      description: 'Order handcrafted Belgian chocolate milkshakes, fresh fruit smoothies, roasted hazelnut gelato, signature blends, and chilled desserts online. Blend. Sip. Repeat.',
      keywords: 'milkshakes online, smoothies delivery, artisan ice cream, dessert shop, signature blended drinks, The Blend Bar',
      canonicalPath: '/',
      image: '/images/hero-banner.jpg',
      jsonLd: [organizationSchema(), websiteSchema()],
    },
    content: renderHomePage({ categories, featuredProducts, bestsellers, latestBlogs }),
  });
  res.send(html);
});

// 2. About Us
router.get('/about', (_req, res) => {
  const db = getDb();
  const categories = getCategories(db);
  res.send(renderLayout({
    currentPath: '/about',
    locals: res.locals,
    seo: {
      title: 'About Us — The Blend Bar | Handcrafted Milkshakes & Artisan Desserts',
      description: 'Learn how The Blend Bar crafts minimalist, small-batch milkshakes, fresh fruit smoothies, and Italian-style gelato using real single-origin ingredients.',
      keywords: 'about The Blend Bar, artisan milkshake bar, craft ice cream story, dessert delivery brand',
      canonicalPath: '/about',
      jsonLd: [organizationSchema(), breadcrumbSchema([{ name: 'Home', url: '/' }, { name: 'About Us', url: '/about' }])],
    },
    content: renderAboutPage({ categories }),
  }));
});

// 3. Shop / All Products
router.get('/shop', (req, res) => {
  const db = getDb();
  const categories = getCategories(db);
  const q = String(req.query.q || '').trim();
  const cat = String(req.query.category || 'all').trim();
  const sort = String(req.query.sort || 'featured').trim();

  const clauses = [];
  const params = [];
  let categoryObj = null;

  if (q) {
    const like = `%${q}%`;
    clauses.push('(p.name LIKE ? OR p.short_description LIKE ? OR p.description LIKE ? OR p.ingredients LIKE ?)');
    params.push(like, like, like, like);
  }
  if (cat && cat !== 'all') {
    categoryObj = categories.find((c) => c.slug === cat) || null;
    if (categoryObj) {
      clauses.push('p.category_id = ?');
      params.push(categoryObj.id);
    }
  }

  let orderBy = 'p.is_featured DESC, p.is_bestseller DESC, p.id ASC';
  if (sort === 'price_asc') orderBy = 'p.price ASC';
  else if (sort === 'price_desc') orderBy = 'p.price DESC';
  else if (sort === 'name_asc') orderBy = 'p.name ASC';

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const products = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p INNER JOIN categories c ON c.id = p.category_id
    ${where}
    ORDER BY ${orderBy}
  `).all(...params);

  res.send(renderLayout({
    currentPath: '/shop',
    locals: res.locals,
    scripts: ['/js/shop.js'],
    seo: {
      title: categoryObj
        ? `${categoryObj.name} — Order Online | The Blend Bar`
        : 'Shop All Milkshakes, Smoothies, Ice Creams & Desserts | The Blend Bar',
      description: categoryObj
        ? categoryObj.description
        : 'Browse our complete menu of handcrafted milkshakes, smoothies, slow-churned ice creams, signature blends, and chilled dessert jars. Cash on Delivery available.',
      keywords: 'order milkshakes, buy smoothies online, artisan gelato menu, dessert jars delivery',
      canonicalPath: categoryObj ? `/category/${categoryObj.slug}` : '/shop',
      jsonLd: [breadcrumbSchema([{ name: 'Home', url: '/' }, { name: 'Shop', url: '/shop' }])],
    },
    content: renderShopPage({ categories, products, activeCategory: categoryObj ? categoryObj.slug : 'all', searchQuery: q, sort, categoryObj }),
  }));
});

// SEO Category URLs: /category/:slug
router.get('/category/:slug', (req, res, next) => {
  const db = getDb();
  const categories = getCategories(db);
  const categoryObj = categories.find((c) => c.slug === req.params.slug);
  if (!categoryObj) return next();

  const sort = String(req.query.sort || 'featured').trim();
  let orderBy = 'p.is_featured DESC, p.is_bestseller DESC, p.id ASC';
  if (sort === 'price_asc') orderBy = 'p.price ASC';
  else if (sort === 'price_desc') orderBy = 'p.price DESC';
  else if (sort === 'name_asc') orderBy = 'p.name ASC';

  const products = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p INNER JOIN categories c ON c.id = p.category_id
    WHERE p.category_id = ?
    ORDER BY ${orderBy}
  `).all(categoryObj.id);

  res.send(renderLayout({
    currentPath: `/category/${categoryObj.slug}`,
    locals: res.locals,
    scripts: ['/js/shop.js'],
    seo: {
      title: `${categoryObj.name} — Handcrafted ${categoryObj.name} Delivery | The Blend Bar`,
      description: `${categoryObj.description} Order fresh ${categoryObj.name.toLowerCase()} online from The Blend Bar with Cash on Delivery.`,
      keywords: `${categoryObj.name.toLowerCase()}, order ${categoryObj.name.toLowerCase()} online, dessert delivery, The Blend Bar`,
      canonicalPath: `/category/${categoryObj.slug}`,
      image: categoryObj.image_url || '/images/hero-banner.jpg',
      jsonLd: [breadcrumbSchema([
        { name: 'Home', url: '/' },
        { name: 'Shop', url: '/shop' },
        { name: categoryObj.name, url: `/category/${categoryObj.slug}` },
      ])],
    },
    content: renderShopPage({ categories, products, activeCategory: categoryObj.slug, sort, categoryObj }),
  }));
});

// 4. Product Details
router.get('/product/:slug', (req, res, next) => {
  const db = getDb();
  const product = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p INNER JOIN categories c ON c.id = p.category_id
    WHERE p.slug = ?
  `).get(req.params.slug);
  if (!product) return next();

  const relatedProducts = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p INNER JOIN categories c ON c.id = p.category_id
    WHERE p.category_id = ? AND p.id != ? AND p.is_available = 1
    LIMIT 3
  `).all(product.category_id, product.id);

  const relatedBlogs = db.prepare(`
    SELECT * FROM blog_posts WHERE is_published = 1
    ORDER BY published_at DESC LIMIT 2
  `).all();

  res.send(renderLayout({
    currentPath: `/product/${product.slug}`,
    locals: res.locals,
    scripts: ['/js/shop.js'],
    seo: {
      title: product.meta_title || `${product.name} | The Blend Bar`,
      description: product.meta_description || product.short_description || product.description.slice(0, 155),
      keywords: `${product.name.toLowerCase()}, ${product.category_name.toLowerCase()}, order desserts online, The Blend Bar`,
      canonicalPath: `/product/${product.slug}`,
      image: product.image_url,
      ogType: 'product',
      jsonLd: [
        productSchema(product),
        breadcrumbSchema([
          { name: 'Home', url: '/' },
          { name: 'Shop', url: '/shop' },
          { name: product.category_name, url: `/category/${product.category_slug}` },
          { name: product.name, url: `/product/${product.slug}` },
        ]),
      ],
    },
    content: renderProductDetailPage({ product, relatedProducts, relatedBlogs }),
  }));
});

// 5. Shopping Cart
router.get('/cart', (_req, res) => {
  res.send(renderLayout({
    currentPath: '/cart',
    locals: res.locals,
    scripts: ['/js/cart.js'],
    seo: {
      title: 'Shopping Cart — The Blend Bar',
      description: 'Review your handcrafted milkshakes, smoothies, and ice creams before checkout.',
      canonicalPath: '/cart',
      noindex: true,
    },
    content: renderCartPage(),
  }));
});

// 6. Checkout
router.get('/checkout', (_req, res) => {
  res.send(renderLayout({
    currentPath: '/checkout',
    locals: res.locals,
    scripts: ['/js/checkout.js'],
    seo: {
      title: 'Checkout (Cash on Delivery) — The Blend Bar',
      description: 'Enter your delivery details and complete your order safely with Cash on Delivery.',
      canonicalPath: '/checkout',
      noindex: true,
    },
    content: renderCheckoutPage({ user: res.locals.user }),
  }));
});

// 7. Login
router.get('/login', (req, res) => {
  if (req.user) return res.redirect('/account');
  const nextRaw = String(req.query.next || '/account');
  const safeNext = nextRaw.startsWith('/') && !nextRaw.startsWith('//') ? nextRaw : '/account';
  res.send(renderLayout({
    currentPath: '/login',
    locals: res.locals,
    scripts: ['/js/auth.js'],
    seo: {
      title: 'Sign In — The Blend Bar',
      description: 'Sign in to your Blend Bar account to manage delivery addresses and view order history.',
      canonicalPath: '/login',
      noindex: true,
    },
    content: renderLoginPage({ nextUrl: safeNext }),
  }));
});

// 8. Register
router.get('/register', (req, res) => {
  if (req.user) return res.redirect('/account');
  res.send(renderLayout({
    currentPath: '/register',
    locals: res.locals,
    scripts: ['/js/auth.js'],
    seo: {
      title: 'Create Account — The Blend Bar',
      description: 'Join The Blend Bar for faster ordering, saved delivery addresses, and order tracking.',
      canonicalPath: '/register',
      noindex: true,
    },
    content: renderRegisterPage(),
  }));
});

// 9. My Account
router.get('/account', requireUser, (_req, res) => {
  res.send(renderLayout({
    currentPath: '/account',
    locals: res.locals,
    scripts: ['/js/account.js'],
    seo: {
      title: 'My Account — The Blend Bar',
      description: 'Manage your profile and delivery address at The Blend Bar.',
      canonicalPath: '/account',
      noindex: true,
    },
    content: renderAccountPage({ user: res.locals.user }),
  }));
});

// 10. My Orders
router.get('/orders', requireUser, (req, res) => {
  const db = getDb();
  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC').all(req.user.id);
  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const enriched = orders.map((o) => ({ ...o, items: getItems.all(o.id) }));

  res.send(renderLayout({
    currentPath: '/orders',
    locals: res.locals,
    seo: {
      title: 'My Orders — The Blend Bar',
      description: 'Track your order history and live delivery status at The Blend Bar.',
      canonicalPath: '/orders',
      noindex: true,
    },
    content: renderOrdersPage({ orders: enriched }),
  }));
});

// 11. Blog Listing
router.get('/blog', (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  const cat = String(req.query.category || 'all').trim();

  const clauses = ['is_published = 1'];
  const params = [];
  if (q) {
    const like = `%${q}%`;
    clauses.push('(title LIKE ? OR excerpt LIKE ? OR keywords LIKE ?)');
    params.push(like, like, like);
  }
  if (cat && cat !== 'all') {
    clauses.push('category = ?');
    params.push(cat);
  }

  const posts = db.prepare(`SELECT * FROM blog_posts WHERE ${clauses.join(' AND ')} ORDER BY published_at DESC`).all(...params);
  const categories = db.prepare('SELECT DISTINCT category FROM blog_posts WHERE is_published = 1 ORDER BY category ASC').all().map((r) => r.category);

  res.send(renderLayout({
    currentPath: '/blog',
    locals: res.locals,
    scripts: ['/js/blog.js'],
    seo: {
      title: 'Journal & Recipes — Milkshake Guides, Smoothie Ideas & Ice Cream Stories | The Blend Bar',
      description: 'Read expert recipes, milkshake vs smoothie comparisons, summer smoothie ideas, and dessert guides from The Blend Bar Journal.',
      keywords: 'milkshake recipes, smoothie ideas for summer, milkshake vs smoothie, ice cream blog, dessert journal',
      canonicalPath: '/blog',
      jsonLd: [breadcrumbSchema([{ name: 'Home', url: '/' }, { name: 'Journal', url: '/blog' }])],
    },
    content: renderBlogListPage({ posts, categories, activeCategory: cat, searchQuery: q }),
  }));
});

// 12. Blog Details
router.get('/blog/:slug', (req, res, next) => {
  const db = getDb();
  const post = db.prepare('SELECT * FROM blog_posts WHERE slug = ? AND is_published = 1').get(req.params.slug);
  if (!post) return next();

  const morePosts = db.prepare('SELECT * FROM blog_posts WHERE is_published = 1 AND id != ? ORDER BY published_at DESC LIMIT 2').all(post.id);
  const featuredProducts = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p INNER JOIN categories c ON c.id = p.category_id
    WHERE p.is_featured = 1 AND p.is_available = 1
    LIMIT 3
  `).all();

  res.send(renderLayout({
    currentPath: `/blog/${post.slug}`,
    locals: res.locals,
    scripts: ['/js/blog.js'],
    seo: {
      title: post.meta_title || `${post.title} | The Blend Bar`,
      description: post.meta_description || post.excerpt,
      keywords: post.keywords || 'milkshakes, smoothies, ice creams, dessert recipes',
      canonicalPath: `/blog/${post.slug}`,
      image: post.featured_image,
      ogType: 'article',
      jsonLd: [
        articleSchema(post),
        breadcrumbSchema([
          { name: 'Home', url: '/' },
          { name: 'Journal', url: '/blog' },
          { name: post.title, url: `/blog/${post.slug}` },
        ]),
      ],
    },
    content: renderBlogDetailPage({ post, morePosts, featuredProducts }),
  }));
});

// 13. Contact Us
router.get('/contact', (_req, res) => {
  res.send(renderLayout({
    currentPath: '/contact',
    locals: res.locals,
    scripts: ['/js/contact.js'],
    seo: {
      title: 'Contact Us — The Blend Bar | Customer Support & Catering',
      description: 'Get in touch with The Blend Bar for delivery assistance, party orders, custom dessert catering, or flavour feedback.',
      keywords: 'contact The Blend Bar, dessert delivery support, milkshake catering',
      canonicalPath: '/contact',
      jsonLd: [organizationSchema(), breadcrumbSchema([{ name: 'Home', url: '/' }, { name: 'Contact Us', url: '/contact' }])],
    },
    content: renderContactPage(),
  }));
});

// 14. FAQ
router.get('/faq', (_req, res) => {
  res.send(renderLayout({
    currentPath: '/faq',
    locals: res.locals,
    scripts: ['/js/contact.js'],
    seo: {
      title: 'Frequently Asked Questions — The Blend Bar',
      description: 'Answers about Cash on Delivery, free delivery thresholds, chilled insulated packaging, ingredients, allergens, and ordering online.',
      keywords: 'blend bar faq, milkshake delivery questions, dessert delivery COD',
      canonicalPath: '/faq',
      jsonLd: [faqSchema(FAQ_ITEMS), breadcrumbSchema([{ name: 'Home', url: '/' }, { name: 'FAQ', url: '/faq' }])],
    },
    content: renderFaqPage(),
  }));
});

// 15. Terms and Conditions
router.get('/terms-and-conditions', (_req, res) => {
  res.send(renderLayout({
    currentPath: '/terms-and-conditions',
    locals: res.locals,
    seo: {
      title: 'Terms and Conditions — The Blend Bar',
      description: 'Read The Blend Bar Terms and Conditions covering online orders, Cash on Delivery, pricing, cancellations, and website usage.',
      canonicalPath: '/terms-and-conditions',
    },
    content: renderLegalPage({
      slug: 'terms-and-conditions',
      eyebrow: 'Legal Information',
      title: 'Terms and Conditions',
      updated: 'December 2026',
      htmlBody: `
        <p>Welcome to <strong>The Blend Bar</strong>. By browsing or placing an order on this website, you agree to the following terms governing our products, services, and digital storefront.</p>
        <h2>1. Ordering &amp; Availability</h2>
        <p>All milkshakes, smoothies, ice creams, signature blends, and desserts are subject to daily ingredient availability. We reserve the right to limit quantities or mark items temporarily out of stock without prior notice. Prices are displayed in Indian Rupees (INR / ₹) and include applicable taxes unless stated otherwise.</p>
        <h2>2. Payment — Cash on Delivery</h2>
        <p>Orders placed through our website are payable via Cash on Delivery (COD). Please ensure the exact bill amount (including any applicable delivery fee) is available upon delivery. We do not collect card, UPI, or bank credentials through this website.</p>
        <h2>3. Delivery &amp; Handling</h2>
        <p>Standard delivery fees apply below the free delivery threshold shown during checkout. Because handcrafted beverages and frozen desserts are temperature-sensitive, we recommend enjoying them promptly upon arrival or refrigerating them briefly.</p>
        <h2>4. Cancellations &amp; Refunds</h2>
        <p>Freshly blended items begin preparation quickly after order confirmation. If you need to modify or cancel an order, please contact us immediately at <a href="mailto:${env.brand.email}">${env.brand.email}</a> or ${env.brand.phone}. If an item arrives damaged or incorrect, reach out within 2 hours of delivery with order details for prompt assistance.</p>
        <h2>5. Allergen Notice</h2>
        <p>Our kitchen handles dairy, tree nuts (including pistachio and hazelnut), wheat/gluten biscuits, cocoa, and soy products. While key ingredients are listed on each product page, we cannot guarantee zero trace cross-contact.</p>
        <h2>6. User Accounts &amp; Conduct</h2>
        <p>You are responsible for maintaining the confidentiality of your account password and providing accurate contact and delivery details. Misuse of the platform, unauthorized scraping, or attempted interference with website security is strictly prohibited.</p>
        <h2>7. Intellectual Property</h2>
        <p>Brand identity, logo artwork, original photography, product descriptions, and journal articles published on The Blend Bar belong to The Blend Bar and may not be reproduced commercially without permission.</p>
        <h2>8. Updates to These Terms</h2>
        <p>We may revise these terms periodically to reflect operational changes. Continued use of the site after updates constitutes acceptance of the revised terms.</p>
      `,
    }),
  }));
});

// 16. Privacy Policy (GDPR-informed transparency)
router.get('/privacy-policy', (_req, res) => {
  res.send(renderLayout({
    currentPath: '/privacy-policy',
    locals: res.locals,
    seo: {
      title: 'Privacy Policy & Data Protection — The Blend Bar',
      description: 'Understand how The Blend Bar collects, stores, secures, and uses personal data, along with your privacy rights and contact information.',
      canonicalPath: '/privacy-policy',
    },
    content: renderLegalPage({
      slug: 'privacy-policy',
      eyebrow: 'Privacy & Data Rights',
      title: 'Privacy Policy',
      updated: 'December 2026',
      htmlBody: `
        <p>At <strong>The Blend Bar</strong>, we respect your privacy and believe in being clear and transparent about what personal information we collect, why we need it, and how you stay in control. This policy describes our current practices and is intended to inform visitors of their rights — it does not constitute formal certification of compliance with any specific regulatory body.</p>
        <h2>1. Information We Collect</h2>
        <ul>
          <li><strong>Account Information:</strong> Full name, email address, contact number, default delivery address, and a securely hashed password (encrypted with bcrypt; plain-text passwords are never stored).</li>
          <li><strong>Order Details:</strong> Products ordered, quantities, delivery address, pincode, optional delivery notes, and order status.</li>
          <li><strong>Communication &amp; Newsletter:</strong> Messages sent via our contact form and email addresses voluntarily submitted to our newsletter.</li>
          <li><strong>Cookie Preferences:</strong> Essential session cookies and your saved consent choices for optional cookie categories.</li>
        </ul>
        <h2>2. How We Use Your Information</h2>
        <ul>
          <li>To prepare, fulfill, and deliver your Cash on Delivery orders accurately.</li>
          <li>To authenticate your account and display your personal order history.</li>
          <li>To respond to customer support questions, catering inquiries, or feedback.</li>
          <li>To send seasonal updates only if you explicitly subscribe to our newsletter.</li>
        </ul>
        <h2>3. Data Storage &amp; Security Measures</h2>
        <p>Data is stored in a restricted server-side SQLite database with parameterized queries to protect against injection attacks, bcrypt password hashing, rate-limited authentication endpoints, and HTTP-only session cookies. We do not sell, rent, or trade personal data to third-party advertisers.</p>
        <h2>4. Data Retention</h2>
        <p>We retain account and order records only as long as necessary to provide customer service, manage order history, and satisfy applicable accounting or record-keeping obligations. You may request deletion of your account data at any time.</p>
        <h2>5. Your Rights (GDPR-Informed Principles)</h2>
        <p>Depending on applicable data protection laws in your jurisdiction, you may request to:</p>
        <ul>
          <li><strong>Access</strong> a copy of the personal data we hold about you.</li>
          <li><strong>Rectify</strong> inaccurate or outdated contact or address details (also editable directly under <a href="/account">My Account</a>).</li>
          <li><strong>Erase</strong> your account and associated personal details where legally permissible.</li>
          <li><strong>Withdraw Consent</strong> for optional cookies (via Cookie Settings in the footer) or newsletter emails.</li>
          <li><strong>Data Portability &amp; Objection</strong> by contacting our support team.</li>
        </ul>
        <h2>6. Contact Us About Privacy</h2>
        <p>To exercise any privacy right or ask a question about your data, email us at <a href="mailto:${env.brand.email}">${env.brand.email}</a> or write to ${env.brand.address}.</p>
      `,
    }),
  }));
});

// 17. Cookie Policy
router.get('/cookie-policy', (_req, res) => {
  res.send(renderLayout({
    currentPath: '/cookie-policy',
    locals: res.locals,
    seo: {
      title: 'Cookie Policy — The Blend Bar',
      description: 'Learn how The Blend Bar uses essential, functional, analytics, and marketing cookies and how to manage or withdraw your consent preferences.',
      canonicalPath: '/cookie-policy',
    },
    content: renderLegalPage({
      slug: 'cookie-policy',
      eyebrow: 'Cookie Transparency',
      title: 'Cookie Policy',
      updated: 'December 2026',
      htmlBody: `
        <p>Cookies are small text files stored in your browser when you visit a website. They help websites remember your shopping cart, keep your login session secure, and honor your privacy choices.</p>
        <h2>Categories of Cookies We Use</h2>
        <ul>
          <li><strong>Strictly Essential Cookies (Always Active):</strong> Required for core functionality including session security, cart persistence, login authentication, and recording your cookie preferences (<code>tbb_vid</code>, <code>tbb_consent</code>, session ID).</li>
          <li><strong>Functional Cookies (Optional):</strong> Remember helpful preferences such as interface choices across repeat visits.</li>
          <li><strong>Analytics Cookies (Optional — Off by Default):</strong> Would help understand aggregate page traffic and popular products. No non-essential analytics scripts load before you grant consent.</li>
          <li><strong>Marketing Cookies (Optional — Off by Default):</strong> Used only if you explicitly opt in to personalized seasonal offers.</li>
        </ul>
        <h2>Managing Your Preferences</h2>
        <p>When you first visit The Blend Bar, our cookie consent banner lets you choose <strong>Accept All</strong>, <strong>Reject Non-Essential</strong>, or <strong>Manage Preferences</strong>. You can update or withdraw your choices at any time by clicking <em>Cookie Settings</em> in the website footer.</p>
        <p>You can also clear or block cookies directly through your browser settings, though disabling strictly essential cookies may prevent login and shopping cart features from working properly.</p>
        <h2>Questions?</h2>
        <p>Contact us at <a href="mailto:${env.brand.email}">${env.brand.email}</a> with any questions about our cookie practices.</p>
      `,
    }),
  }));
});

// Admin Portal
router.get('/admin', (_req, res) => {
  res.send(renderLayout({
    currentPath: '/admin',
    locals: res.locals,
    scripts: ['/js/admin.js'],
    hideChrome: true,
    seo: {
      title: 'Admin Dashboard — The Blend Bar',
      description: 'Protected administration console for The Blend Bar.',
      canonicalPath: '/admin',
      noindex: true,
    },
    content: renderAdminPage({ admin: res.locals.admin }),
  }));
});

// 404 Handler
router.use((_req, res) => {
  res.status(404).send(renderLayout({
    currentPath: '/404',
    locals: res.locals,
    seo: {
      title: 'Page Not Found — The Blend Bar',
      description: 'The page you are looking for could not be found.',
      noindex: true,
    },
    content: `
      <section class="mx-auto max-w-2xl px-4 py-24 text-center">
        <p class="font-display text-8xl font-semibold text-beige-300">404</p>
        <h1 class="mt-2 font-display text-4xl sm:text-5xl font-semibold text-cocoa-900">Looks like this blend spilled.</h1>
        <p class="mt-4 text-sm sm:text-base text-cocoa-500">We couldn't find the page you requested. Head back to the menu to explore our handcrafted shakes, smoothies, and desserts.</p>
        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <a href="/" class="btn-primary">Go Home</a>
          <a href="/shop" class="btn-secondary">Browse Menu</a>
        </div>
      </section>
    `,
  }));
});

module.exports = router;
