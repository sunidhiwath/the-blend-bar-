'use strict';

const env = require('../config/env');
const { escapeHtml, escapeAttr } = require('../utils/format');
const { buildHeadMeta } = require('./seo-meta');

function renderLayout({ seo = {}, content = '', currentPath = '/', locals = {}, scripts = [], hideChrome = false }) {
  const user = locals.user || null;
  const cartCount = Number(locals.cartCount || 0);
  const headMeta = buildHeadMeta(seo);

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/shop', label: 'Shop' },
    { href: '/about', label: 'About' },
    { href: '/blog', label: 'Journal' },
    { href: '/contact', label: 'Contact' },
  ];

  const isActive = (href) => {
    if (href === '/') return currentPath === '/';
    return currentPath === href || currentPath.startsWith(`${href}/`) || (href === '/shop' && (currentPath.startsWith('/category/') || currentPath.startsWith('/product/')));
  };

  const navHtml = navLinks.map((link) => `
    <a href="${link.href}" class="relative py-1 text-sm font-medium transition-colors duration-200 ${
      isActive(link.href)
        ? 'text-cocoa-800 after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:w-full after:bg-cocoa-600'
        : 'text-cocoa-500 hover:text-cocoa-800'
    }">${escapeHtml(link.label)}</a>
  `).join('');

  const mobileNavHtml = navLinks.map((link) => `
    <a href="${link.href}" class="block rounded-2xl px-4 py-3 text-base font-medium transition-colors ${
      isActive(link.href) ? 'bg-cream-200 text-cocoa-900' : 'text-cocoa-600 hover:bg-cream-100'
    }">${escapeHtml(link.label)}</a>
  `).join('');

  const scriptTags = scripts.map((src) => `<script src="${escapeAttr(src)}" defer></script>`).join('\n  ');

  const headerHtml = hideChrome ? '' : `
  <!-- Announcement Bar -->
  <div class="bg-cocoa-800 text-cream-100 text-center text-xs tracking-wide py-2 px-4">
    <span>Free chilled delivery on orders above ₹${env.freeDeliveryThreshold}</span>
    <span class="mx-2 text-beige-400">•</span>
    <a href="/shop" class="underline underline-offset-2 hover:text-honey-200 transition-colors">Blend. Sip. Repeat.</a>
  </div>

  <!-- Navigation Header -->
  <header id="site-header" class="sticky top-0 z-40 border-b border-beige-200/70 bg-cream-50/90 backdrop-blur-md transition-shadow duration-300">
    <div class="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-20">
      <!-- Brand Logo -->
      <a href="/" class="flex items-center shrink-0 focus:outline-none" aria-label="The Blend Bar — Home">
        <img src="/images/logo.svg" alt="The Blend Bar — Blend. Sip. Repeat." class="h-12 w-auto" width="195" height="48" />
      </a>

      <!-- Desktop Navigation -->
      <nav aria-label="Primary navigation" class="hidden md:flex items-center gap-8">
        ${navHtml}
      </nav>

      <!-- Actions -->
      <div class="flex items-center gap-2 sm:gap-3">
        <!-- Quick Search Toggle -->
        <a href="/shop#search-input" aria-label="Search products" class="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full text-cocoa-600 hover:bg-cream-200 hover:text-cocoa-900 transition-colors">
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0Z"/></svg>
        </a>

        <!-- Account -->
        ${user ? `
          <a href="/account" class="hidden sm:inline-flex items-center gap-2 rounded-full border border-beige-200 bg-white px-4 py-2 text-xs font-semibold text-cocoa-700 hover:border-cocoa-300 hover:bg-cream-100 transition-all" aria-label="My Account">
            <span class="flex h-6 w-6 items-center justify-center rounded-full bg-cream-200 text-cocoa-700 text-[11px] font-bold">${escapeHtml((user.full_name || 'U').charAt(0).toUpperCase())}</span>
            <span>${escapeHtml((user.full_name || 'Account').split(' ')[0])}</span>
          </a>
        ` : `
          <a href="/login" class="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-beige-200 bg-white px-4 py-2 text-xs font-semibold text-cocoa-700 hover:border-cocoa-300 hover:bg-cream-100 transition-all">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.25a7.5 7.5 0 0 1 15 0"/></svg>
            <span>Sign In</span>
          </a>
        `}

        <!-- Cart Button -->
        <button type="button" id="cart-drawer-toggle" aria-label="Open shopping cart" class="relative inline-flex items-center gap-2 rounded-full bg-cocoa-700 px-4 py-2.5 text-xs font-semibold text-cream-50 hover:bg-cocoa-800 transition-all shadow-sm">
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"/></svg>
          <span class="hidden sm:inline">Cart</span>
          <span id="nav-cart-count" class="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-cream-50 px-1.5 text-[11px] font-bold text-cocoa-800">${cartCount}</span>
        </button>

        <!-- Mobile Menu Button -->
        <button type="button" id="mobile-menu-toggle" aria-label="Toggle menu" aria-expanded="false" class="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-full border border-beige-200 bg-white text-cocoa-700">
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"/></svg>
        </button>
      </div>
    </div>

    <!-- Mobile Menu Drawer -->
    <div id="mobile-menu" class="hidden md:hidden border-t border-beige-200/70 bg-cream-50 px-4 pb-5 pt-3 shadow-soft">
      <nav aria-label="Mobile navigation" class="space-y-1">
        ${mobileNavHtml}
      </nav>
      <div class="mt-4 pt-4 border-t border-beige-200 flex gap-2">
        ${user ? `
          <a href="/account" class="btn-secondary flex-1 py-2.5 text-xs">My Account</a>
          <a href="/orders" class="btn-primary flex-1 py-2.5 text-xs">My Orders</a>
        ` : `
          <a href="/login" class="btn-secondary flex-1 py-2.5 text-xs">Sign In</a>
          <a href="/register" class="btn-primary flex-1 py-2.5 text-xs">Create Account</a>
        `}
      </div>
    </div>
  </header>`;

  const footerHtml = hideChrome ? '' : `
  <!-- Footer -->
  <footer class="mt-24 border-t border-beige-200 bg-cream-200/70 text-cocoa-700">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
      <div class="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
        <!-- Brand Column -->
        <div class="lg:col-span-1 space-y-4">
          <a href="/" class="inline-block">
            <img src="/images/logo.svg" alt="The Blend Bar logo" class="h-12 w-auto" width="195" height="48" />
          </a>
          <p class="text-sm leading-relaxed text-cocoa-500 max-w-xs">
            Handcrafted artisan milkshakes, bright fruit smoothies, slow-churned ice creams, and indulgent dessert jars — blended fresh to order.
          </p>
          <p class="font-display italic text-lg text-cocoa-700">Blend. Sip. Repeat.</p>
          <div class="flex items-center gap-3 pt-1">
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram" class="inline-flex h-9 w-9 items-center justify-center rounded-full border border-beige-300 bg-cream-50 text-cocoa-600 hover:bg-cocoa-700 hover:text-cream-50 hover:border-cocoa-700 transition-all">
              <svg class="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069ZM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0Zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881Z"/></svg>
            </a>
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook" class="inline-flex h-9 w-9 items-center justify-center rounded-full border border-beige-300 bg-cream-50 text-cocoa-600 hover:bg-cocoa-700 hover:text-cream-50 hover:border-cocoa-700 transition-all">
              <svg class="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0Z"/></svg>
            </a>
            <a href="https://pinterest.com" target="_blank" rel="noopener noreferrer" aria-label="Pinterest" class="inline-flex h-9 w-9 items-center justify-center rounded-full border border-beige-300 bg-cream-50 text-cocoa-600 hover:bg-cocoa-700 hover:text-cream-50 hover:border-cocoa-700 transition-all">
              <svg class="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12 0-6.628-5.373-12-12-12Z"/></svg>
            </a>
          </div>
        </div>

        <!-- Shop Column -->
        <div>
          <h3 class="font-sans text-xs font-bold uppercase tracking-[0.18em] text-cocoa-800 mb-4">Explore Menu</h3>
          <ul class="space-y-2.5 text-sm text-cocoa-500">
            <li><a href="/shop" class="hover:text-cocoa-900 transition-colors">All Products</a></li>
            <li><a href="/category/milkshakes" class="hover:text-cocoa-900 transition-colors">Milkshakes</a></li>
            <li><a href="/category/smoothies" class="hover:text-cocoa-900 transition-colors">Smoothies</a></li>
            <li><a href="/category/ice-creams" class="hover:text-cocoa-900 transition-colors">Ice Creams</a></li>
            <li><a href="/category/signature-blends" class="hover:text-cocoa-900 transition-colors">Signature Blends</a></li>
            <li><a href="/category/desserts" class="hover:text-cocoa-900 transition-colors">Desserts</a></li>
          </ul>
        </div>

        <!-- Brand & Support -->
        <div>
          <h3 class="font-sans text-xs font-bold uppercase tracking-[0.18em] text-cocoa-800 mb-4">Company &amp; Help</h3>
          <ul class="space-y-2.5 text-sm text-cocoa-500">
            <li><a href="/about" class="hover:text-cocoa-900 transition-colors">About Us</a></li>
            <li><a href="/blog" class="hover:text-cocoa-900 transition-colors">Journal &amp; Recipes</a></li>
            <li><a href="/faq" class="hover:text-cocoa-900 transition-colors">FAQ</a></li>
            <li><a href="/contact" class="hover:text-cocoa-900 transition-colors">Contact Us</a></li>
            <li><a href="/orders" class="hover:text-cocoa-900 transition-colors">Track My Orders</a></li>
            <li><a href="/admin" class="hover:text-cocoa-900 transition-colors">Admin Portal</a></li>
          </ul>
        </div>

        <!-- Contact & Legal -->
        <div class="space-y-4">
          <h3 class="font-sans text-xs font-bold uppercase tracking-[0.18em] text-cocoa-800 mb-4">Visit &amp; Policies</h3>
          <div class="space-y-2 text-sm text-cocoa-500">
            <p>${escapeHtml(env.brand.address)}</p>
            <p><a href="mailto:${escapeAttr(env.brand.email)}" class="hover:text-cocoa-900">${escapeHtml(env.brand.email)}</a></p>
            <p><a href="tel:${escapeAttr(env.brand.phone.replace(/\s+/g, ''))}" class="hover:text-cocoa-900">${escapeHtml(env.brand.phone)}</a></p>
            <p class="text-xs text-cocoa-400">${escapeHtml(env.brand.hours)}</p>
          </div>
          <div class="flex flex-wrap gap-x-4 gap-y-1.5 pt-2 text-xs text-cocoa-500">
            <a href="/privacy-policy" class="hover:text-cocoa-900 underline-offset-2 hover:underline">Privacy</a>
            <a href="/terms-and-conditions" class="hover:text-cocoa-900 underline-offset-2 hover:underline">Terms</a>
            <a href="/cookie-policy" class="hover:text-cocoa-900 underline-offset-2 hover:underline">Cookies</a>
            <button type="button" id="footer-cookie-settings" class="hover:text-cocoa-900 underline underline-offset-2">Cookie Settings</button>
          </div>
        </div>
      </div>

      <div class="mt-12 pt-6 border-t border-beige-300/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-cocoa-400">
        <p>&copy; ${new Date().getFullYear()} ${escapeHtml(env.brand.name)}. All rights reserved.</p>
        <p>Crafted with care • Cash on Delivery Available • <a href="/sitemap.xml" class="hover:text-cocoa-700 underline underline-offset-2">Sitemap</a></p>
      </div>
    </div>
  </footer>

  <!-- Slide-out Cart Drawer -->
  <div id="cart-drawer-backdrop" class="fixed inset-0 z-50 hidden bg-cocoa-900/40 backdrop-blur-sm transition-opacity" aria-hidden="true"></div>
  <aside id="cart-drawer" class="fixed top-0 right-0 z-50 flex h-full w-full max-w-md translate-x-full flex-col bg-cream-50 shadow-2xl transition-transform duration-300 ease-out" aria-label="Shopping Cart Drawer" aria-hidden="true">
    <div class="flex items-center justify-between border-b border-beige-200 px-6 py-5">
      <div>
        <h2 class="font-display text-2xl font-semibold text-cocoa-900">Your Blend Bag</h2>
        <p class="text-xs text-cocoa-400" id="drawer-subtitle">Freshly blended to order</p>
      </div>
      <button type="button" id="cart-drawer-close" aria-label="Close cart" class="inline-flex h-9 w-9 items-center justify-center rounded-full border border-beige-200 bg-white text-cocoa-600 hover:bg-cream-200">
        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
      </button>
    </div>
    <div id="cart-drawer-free-banner" class="hidden bg-sage-100 px-6 py-2.5 text-xs font-medium text-sage-500 border-b border-sage-200"></div>
    <div id="cart-drawer-items" class="flex-1 overflow-y-auto px-6 py-4 space-y-4">
      <div class="py-16 text-center text-sm text-cocoa-400">Loading your bag...</div>
    </div>
    <div id="cart-drawer-footer" class="border-t border-beige-200 bg-white px-6 py-5 space-y-4">
      <div class="space-y-1.5 text-sm">
        <div class="flex justify-between text-cocoa-500"><span>Subtotal</span><span id="drawer-subtotal">₹0</span></div>
        <div class="flex justify-between text-cocoa-500"><span>Delivery</span><span id="drawer-delivery">₹0</span></div>
        <div class="flex justify-between pt-2 border-t border-beige-100 font-semibold text-cocoa-900 text-base"><span>Total</span><span id="drawer-total">₹0</span></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <a href="/cart" class="btn-secondary py-3 text-xs">View Full Cart</a>
        <a href="/checkout" class="btn-primary py-3 text-xs">Checkout (COD)</a>
      </div>
    </div>
  </aside>

  <!-- Cookie Consent Banner -->
  <div id="cookie-banner" class="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-4xl hidden rounded-3xl border border-beige-200 bg-white/95 p-5 sm:p-6 shadow-lift backdrop-blur-md" role="dialog" aria-labelledby="cookie-banner-title">
    <div class="flex flex-col lg:flex-row lg:items-center gap-4">
      <div class="flex-1 space-y-1">
        <h3 id="cookie-banner-title" class="font-sans text-sm font-bold text-cocoa-900">Your Privacy &amp; Cookie Choices</h3>
        <p class="text-xs leading-relaxed text-cocoa-500">
          We use essential cookies to keep your cart, login, and checkout secure. Optional functional, analytics, and marketing cookies remain disabled until you choose to enable them. Read our <a href="/cookie-policy" class="underline text-cocoa-700 font-medium">Cookie Policy</a> and <a href="/privacy-policy" class="underline text-cocoa-700 font-medium">Privacy Policy</a>.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <button type="button" id="cookie-manage-btn" class="btn-soft py-2.5 text-[11px]">Manage Preferences</button>
        <button type="button" id="cookie-reject-btn" class="btn-secondary px-5 py-2.5 text-xs">Reject Non-Essential</button>
        <button type="button" id="cookie-accept-btn" class="btn-primary px-5 py-2.5 text-xs">Accept All</button>
      </div>
    </div>
  </div>

  <!-- Cookie Preferences Modal -->
  <div id="cookie-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-cocoa-900/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="cookie-modal-title">
    <div class="w-full max-w-lg rounded-3xl border border-beige-200 bg-cream-50 p-6 sm:p-8 shadow-2xl">
      <div class="flex items-start justify-between gap-4 mb-5">
        <div>
          <h2 id="cookie-modal-title" class="font-display text-2xl font-semibold text-cocoa-900">Cookie Preferences</h2>
          <p class="text-xs text-cocoa-500 mt-1">Control which optional cookies The Blend Bar may store in your browser.</p>
        </div>
        <button type="button" id="cookie-modal-close" aria-label="Close preferences" class="h-8 w-8 rounded-full border border-beige-200 bg-white text-cocoa-600 hover:bg-cream-200 flex items-center justify-center">×</button>
      </div>

      <form id="cookie-pref-form" class="space-y-3">
        <label class="flex items-start justify-between gap-4 rounded-2xl border border-beige-200 bg-white p-4">
          <div>
            <span class="block text-sm font-semibold text-cocoa-800">Strictly Essential</span>
            <span class="block text-xs text-cocoa-500 mt-0.5">Required for authentication, cart persistence, security, and saving these choices.</span>
          </div>
          <span class="badge-pill bg-sage-100 text-sage-500 shrink-0">Always On</span>
        </label>
        <label class="flex items-start justify-between gap-4 rounded-2xl border border-beige-200 bg-white p-4 cursor-pointer">
          <div>
            <span class="block text-sm font-semibold text-cocoa-800">Functional</span>
            <span class="block text-xs text-cocoa-500 mt-0.5">Remembers preferred filters and convenience settings across visits.</span>
          </div>
          <input type="checkbox" name="functional" id="pref-functional" class="mt-1 h-5 w-5 rounded border-beige-300 text-cocoa-700 accent-cocoa-700" checked />
        </label>
        <label class="flex items-start justify-between gap-4 rounded-2xl border border-beige-200 bg-white p-4 cursor-pointer">
          <div>
            <span class="block text-sm font-semibold text-cocoa-800">Analytics</span>
            <span class="block text-xs text-cocoa-500 mt-0.5">Helps us understand which blends and recipes visitors enjoy most (opt-in only).</span>
          </div>
          <input type="checkbox" name="analytics" id="pref-analytics" class="mt-1 h-5 w-5 rounded border-beige-300 text-cocoa-700 accent-cocoa-700" />
        </label>
        <label class="flex items-start justify-between gap-4 rounded-2xl border border-beige-200 bg-white p-4 cursor-pointer">
          <div>
            <span class="block text-sm font-semibold text-cocoa-800">Marketing</span>
            <span class="block text-xs text-cocoa-500 mt-0.5">Used only if you consent to personalized seasonal promotions.</span>
          </div>
          <input type="checkbox" name="marketing" id="pref-marketing" class="mt-1 h-5 w-5 rounded border-beige-300 text-cocoa-700 accent-cocoa-700" />
        </label>
        <div class="flex flex-wrap justify-end gap-2 pt-4">
          <button type="button" id="cookie-modal-reject" class="btn-secondary px-5 py-2.5 text-xs">Reject Non-Essential</button>
          <button type="submit" class="btn-primary px-6 py-2.5 text-xs">Save My Preferences</button>
        </div>
      </form>
    </div>
  </div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${headMeta}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/styles.css" />
</head>
<body class="min-h-screen flex flex-col bg-cream-50 text-cocoa-800">
  <a href="#main-content" class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-cocoa-800 focus:px-4 focus:py-2 focus:text-xs focus:text-cream-50">Skip to main content</a>
  ${headerHtml}

  <main id="main-content" class="flex-1">
    ${content}
  </main>

  ${footerHtml}

  <!-- Toast Container -->
  <div id="toast-container" aria-live="polite" class="fixed top-24 right-4 z-[60] flex flex-col gap-2.5 pointer-events-none max-w-sm w-full px-2"></div>

  <script src="/js/main.js" defer></script>
  ${scriptTags}
</body>
</html>`;
}

module.exports = { renderLayout };
