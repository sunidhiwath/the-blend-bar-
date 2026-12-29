# The Blend Bar — Full-Stack E-Commerce Web Application

> **Blend. Sip. Repeat.**  
> A modern, minimal, SEO-first full-stack e-commerce web application for handcrafted milkshakes, smoothies, artisan ice creams, signature blends, and chilled desserts.

---

## Tech Stack

- **Frontend:** HTML5 (semantic, server-rendered for SEO), Tailwind CSS (compiled & minified), Vanilla JavaScript
- **Backend:** Node.js (`>=22.13.0`), Express.js, `express-session`, `helmet`, `compression`, `express-rate-limit`, `bcryptjs`, `zod`, `multer`
- **Database:** SQLite via Node.js native `node:sqlite` (`DatabaseSync` with WAL mode, foreign keys, automatic schema creation & idempotent seeding)
- **Deployment:** Ready for **Render** with persistent disk storage (`render.yaml` included)

---

## Key Features

### Customer Storefront (17 Complete Pages)
1. **Home** (`/`) — Hero, categories, featured blends, promo banner, best sellers, brand story, Why Choose Us, reviews, latest journal posts, newsletter
2. **About Us** (`/about`)
3. **Shop / All Products** (`/shop` + SEO category pages `/category/:slug`) — Live search, category filters, sorting
4. **Product Details** (`/product/:slug`) — Ingredients, serving size, quantity picker, JSON-LD `Product` schema, related products
5. **Shopping Cart** (`/cart` + global slide-out Cart Drawer) — Quantity controls, removal, automatic subtotal, free-delivery bar, final bill calculation
6. **Checkout** (`/checkout`) — Delivery form validation, Cash on Delivery (COD) placement, order confirmation
7. **Login** (`/login`) & **Register** (`/register`) — Full frontend + backend validation, bcrypt hashing, automatic guest-to-user cart merge
8. **My Account** (`/account`) — Edit profile & saved delivery address
9. **My Orders** (`/orders`) — Order history & live status badges
10. **Blog / Journal** (`/blog`) & **Blog Details** (`/blog/:slug`) — 5 original SEO-optimized posts with internal product/category links & `Article` JSON-LD
11. **Contact Us** (`/contact`) — Saved to SQLite, viewable in Admin
12. **FAQ** (`/faq`) — Accessible accordion + `FAQPage` JSON-LD
13. **Terms and Conditions** (`/terms-and-conditions`)
14. **Privacy Policy** (`/privacy-policy`) — GDPR-informed transparency & user rights
15. **Cookie Policy** (`/cookie-policy`) + persistent Cookie Consent Banner (**Accept All**, **Reject Non-Essential**, **Manage Preferences**)

### Admin Console (`/admin`)
- Protected server-side session authentication (credentials never exposed in frontend code)
- Default seeded credentials (change in production!):
  - **Email:** `admin@gmail.com`
  - **Password:** `admin@123`
- Dashboard KPIs, revenue summary, status breakdown & top-selling products
- Full CRUD for **Products** (with JPG/PNG/WEBP image upload), **Categories**, and **Blog Posts**
- **Customer Orders** management with live status updates (`Pending` → `Confirmed` → `Preparing` → `Out for Delivery` → `Delivered` / `Cancelled`)
- Registered **Users**, **Contact Messages**, and **Newsletter Subscribers** viewers

### SEO & Performance
- Server-side rendered semantic HTML5 with clean `<h1>`/`<h2>`/`<h3>` hierarchy
- Unique `<title>`, `<meta name="description">`, `<meta name="keywords">`, canonical URLs, Open Graph & Twitter metadata
- JSON-LD structured data: `Organization`, `WebSite`, `Product`, `BreadcrumbList`, `Article`, `FAQPage`
- Dynamic `/sitemap.xml` and `/robots.txt`
- Optimized local imagery (41–108 KB) and compiled minified CSS bundle

---

## Local Setup

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Copy environment config
cp .env.example .env

# 3. Build minified Tailwind CSS
npm run build

# 4. Run the server (auto-creates SQLite DB & seeds sample data)
npm start
```

Open [http://localhost:3000](http://localhost:3000) (Storefront) or [http://localhost:3000/admin](http://localhost:3000/admin) (Admin Console).

### Run Automated E2E Tests
```bash
npm test
```

---

## Deploy on Render (with Persistent SQLite Storage)

This project includes a ready-to-use [`render.yaml`](./render.yaml) Blueprint.

### Option A — Deploy via Blueprint (`render.yaml`)
1. Push this repository to GitHub or GitLab.
2. In the [Render Dashboard](https://dashboard.render.com), click **New + → Blueprint** and select your repository.
3. Render automatically provisions:
   - Node.js `22.16.0` Web Service (`buildCommand: npm install && npm run build`, `startCommand: npm start`)
   - Health check path: `/healthz`
   - Auto-generated `SESSION_SECRET`
   - **1 GB Persistent Disk** mounted at `/var/data` (`DB_PATH=/var/data/blendbar.db`, `UPLOADS_DIR=/var/data/uploads`)
4. When prompted, set:
   - `SITE_URL` → your Render URL (e.g. `https://the-blend-bar.onrender.com`)
   - `ADMIN_PASSWORD` → choose a strong production password
5. Deploy! On first launch, the app automatically initializes SQLite tables and seeds the admin account, 5 categories, 15 products, and 5 SEO blog posts.

### Option B — Manual Web Service Setup
- **Runtime:** Node (`NODE_VERSION=22.16.0`)
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Persistent Disk:** Mount Path `/var/data`, Size `1 GB`
- **Environment Variables:** Copy all keys from `.env.example`, setting `NODE_ENV=production`, `DB_PATH=/var/data/blendbar.db`, `UPLOADS_DIR=/var/data/uploads`, `SESSION_SECRET`, `SITE_URL`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.

> **Security Note:** Always override `ADMIN_PASSWORD` and `SESSION_SECRET` via Render environment variables before launching publicly. Note that persistent disks require a paid Render instance tier (Starter or higher).

---

## Security Highlights
- Password hashing via **bcrypt** (`bcryptjs`, cost factor 12)
- Persistent SQLite-backed `express-session` with `HttpOnly`, `SameSite=Lax`, and `Secure` cookies in production (`trust proxy` enabled)
- Parameterized SQLite queries everywhere (prevents SQL injection)
- Strict input validation using **Zod** on backend + native validation on frontend
- HTML sanitization for admin blog content and safe escaping in templates
- Helmet security headers with CSP and rate limiting on auth & form endpoints
- Zero credentials exposed in client-side source code
