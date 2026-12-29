'use strict';

const env = require('../../config/env');
const { escapeHtml, escapeAttr, formatDate, sanitizeBlogHtml } = require('../../utils/format');
const { renderBlogCard, renderProductCard, renderBreadcrumbs } = require('../components');

function renderBlogListPage({ posts, categories, activeCategory = 'all', searchQuery = '' }) {
  const chips = ['all', ...categories].map((cat) => {
    const label = cat === 'all' ? 'All Articles' : cat;
    const isActive = activeCategory === cat;
    return `<a href="${cat === 'all' ? '/blog' : `/blog?category=${encodeURIComponent(cat)}`}" class="shrink-0 rounded-full px-5 py-2 text-xs font-semibold transition-all ${
      isActive ? 'bg-cocoa-700 text-cream-50' : 'border border-beige-200 bg-white text-cocoa-600 hover:bg-cream-100'
    }">${escapeHtml(label)}</a>`;
  }).join('');

  return `
  <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
    ${renderBreadcrumbs([{ name: 'Home', url: '/' }, { name: 'Journal', url: '/blog' }])}
    <div class="max-w-2xl mb-10">
      <span class="eyebrow">The Blend Bar Journal</span>
      <h1 class="mt-2 font-display text-5xl sm:text-6xl font-semibold text-cocoa-900">Flavour Guides &amp; Recipes</h1>
      <p class="mt-3 text-base text-cocoa-500 leading-relaxed">Stories, milkshake recipes, summer smoothie ideas, and craft notes straight from our dessert bar kitchen.</p>
    </div>

    <div class="mb-8 flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
      <div class="flex gap-2 overflow-x-auto pb-1">${chips}</div>
      <form action="/blog" method="get" class="relative w-full sm:w-64">
        <label for="blog-search" class="sr-only">Search articles</label>
        <input type="search" id="blog-search" name="q" value="${escapeAttr(searchQuery)}" placeholder="Search articles..." class="input-field bg-white py-2.5 text-xs" />
      </form>
    </div>

    <div class="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
      ${posts.length ? posts.map(renderBlogCard).join('') : `<p class="col-span-full py-16 text-center text-cocoa-500">No articles matched your query.</p>`}
    </div>
  </section>`;
}

function renderBlogDetailPage({ post, morePosts, featuredProducts }) {
  return `
  <div id="reading-progress" class="fixed top-0 left-0 h-[3px] w-0 bg-cocoa-600 z-50 transition-all duration-100"></div>
  <article class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
    ${renderBreadcrumbs([
      { name: 'Home', url: '/' },
      { name: 'Journal', url: '/blog' },
      { name: post.title, url: `/blog/${post.slug}` },
    ])}

    <header class="text-center space-y-5 mb-10">
      <span class="badge-pill bg-cream-200 text-cocoa-700">${escapeHtml(post.category)}</span>
      <h1 class="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.1] text-cocoa-900">${escapeHtml(post.title)}</h1>
      <p class="text-base sm:text-lg text-cocoa-500 max-w-2xl mx-auto leading-relaxed">${escapeHtml(post.excerpt)}</p>
      <div class="flex flex-wrap items-center justify-center gap-3 text-xs text-cocoa-400">
        <span>By <strong class="text-cocoa-700">${escapeHtml(post.author)}</strong></span>
        <span>•</span>
        <time datetime="${escapeAttr(post.published_at)}">${escapeHtml(formatDate(post.published_at))}</time>
        <span>•</span>
        <span>${escapeHtml(post.reading_time || '5 min read')}</span>
      </div>
    </header>

    <div class="overflow-hidden rounded-4xl border border-beige-200 bg-cream-100 p-2 shadow-soft mb-12">
      <img
        src="${escapeAttr(post.featured_image)}"
        alt="${escapeAttr(post.image_alt || post.title)}"
        width="1200"
        height="675"
        class="aspect-[16/9] w-full rounded-[1.5rem] object-cover"
      />
    </div>

    <div class="article-prose max-w-none">
      ${sanitizeBlogHtml(post.content)}
    </div>

    ${featuredProducts.length ? `
      <section class="mt-16 pt-12 border-t border-beige-200">
        <h2 class="font-display text-3xl font-semibold text-cocoa-900 mb-6">Shop Featured Blends</h2>
        <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          ${featuredProducts.slice(0, 3).map(renderProductCard).join('')}
        </div>
      </section>
    ` : ''}

    ${morePosts.length ? `
      <section class="mt-16 pt-12 border-t border-beige-200">
        <h2 class="font-display text-3xl font-semibold text-cocoa-900 mb-6">Continue Reading</h2>
        <div class="grid gap-6 md:grid-cols-2">
          ${morePosts.slice(0, 2).map(renderBlogCard).join('')}
        </div>
      </section>
    ` : ''}
  </article>`;
}

function renderContactPage() {
  return `
  <section class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
    ${renderBreadcrumbs([{ name: 'Home', url: '/' }, { name: 'Contact Us', url: '/contact' }])}
    <div class="max-w-2xl mb-12">
      <span class="eyebrow">Say Hello</span>
      <h1 class="mt-2 font-display text-5xl sm:text-6xl font-semibold text-cocoa-900">Contact Us</h1>
      <p class="mt-3 text-base text-cocoa-500">Questions about an order, custom party trays, flavour requests, or catering? Send us a note — we reply within 24 hours.</p>
    </div>

    <div class="grid gap-10 lg:grid-cols-12">
      <form id="contact-form" class="lg:col-span-7 card-surface p-6 sm:p-8 space-y-5" novalidate>
        <div id="contact-feedback" class="hidden rounded-2xl px-4 py-3 text-sm"></div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="c-name" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Your Name *</label>
            <input type="text" id="c-name" name="name" required placeholder="Rhea Kapoor" class="input-field" />
          </div>
          <div>
            <label for="c-email" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Email Address *</label>
            <input type="email" id="c-email" name="email" required placeholder="you@example.com" class="input-field" />
          </div>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="c-phone" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Phone (Optional)</label>
            <input type="tel" id="c-phone" name="phone" placeholder="+91 98765 43210" class="input-field" />
          </div>
          <div>
            <label for="c-subject" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Subject *</label>
            <input type="text" id="c-subject" name="subject" required placeholder="Order inquiry / Catering" class="input-field" />
          </div>
        </div>
        <div>
          <label for="c-message" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Message *</label>
          <textarea id="c-message" name="message" rows="5" required placeholder="Tell us how we can help..." class="input-field"></textarea>
        </div>
        <button type="submit" id="contact-submit" class="btn-primary py-3.5 px-8">Send Message</button>
      </form>

      <aside class="lg:col-span-5 space-y-5">
        <div class="card-surface p-7 space-y-5 bg-cream-100/70">
          <h2 class="font-display text-2xl font-semibold text-cocoa-900">Visit The Bar</h2>
          <div class="space-y-4 text-sm text-cocoa-600">
            <div>
              <p class="text-[11px] font-bold uppercase tracking-wider text-cocoa-400">Address</p>
              <p class="mt-1">${escapeHtml(env.brand.address)}</p>
            </div>
            <div>
              <p class="text-[11px] font-bold uppercase tracking-wider text-cocoa-400">Email</p>
              <p class="mt-1"><a href="mailto:${escapeAttr(env.brand.email)}" class="underline hover:text-cocoa-900">${escapeHtml(env.brand.email)}</a></p>
            </div>
            <div>
              <p class="text-[11px] font-bold uppercase tracking-wider text-cocoa-400">Phone</p>
              <p class="mt-1"><a href="tel:${escapeAttr(env.brand.phone.replace(/\s+/g, ''))}" class="hover:text-cocoa-900">${escapeHtml(env.brand.phone)}</a></p>
            </div>
            <div>
              <p class="text-[11px] font-bold uppercase tracking-wider text-cocoa-400">Hours</p>
              <p class="mt-1">${escapeHtml(env.brand.hours)}</p>
            </div>
          </div>
        </div>
        <div class="card-surface p-6 text-xs text-cocoa-500">
          Looking for quick answers about delivery fees, allergens, or Cash on Delivery? Visit our <a href="/faq" class="underline font-semibold text-cocoa-800">Frequently Asked Questions</a>.
        </div>
      </aside>
    </div>
  </section>`;
}

const FAQ_ITEMS = [
  { q: 'What payment methods do you accept?', a: 'We currently offer simple, zero-hassle Cash on Delivery (COD) for all orders placed through The Blend Bar website. You pay only when your chilled order reaches your doorstep.' },
  { q: 'How much is the delivery charge?', a: `Orders of ₹${env.freeDeliveryThreshold} or more qualify for Free Delivery. Orders below ₹${env.freeDeliveryThreshold} carry a flat ₹${env.deliveryFee} insulated chilled delivery fee.` },
  { q: 'How do milkshakes and ice creams stay cold during delivery?', a: 'Every drink is spun fresh to order, sealed tightly with tamper-evident lids, and packed inside insulated thermal sleeves designed to maintain silky cold texture during transit.' },
  { q: 'Do your smoothies contain added refined sugar or artificial syrups?', a: 'No artificial syrups or dyes. Our smoothies rely on ripe whole fruits (such as Alphonso mango and orchard berries), Greek yogurt, oat milk, and light wildflower honey where balanced sweetness is needed.' },
  { q: 'Do I need an account to place an order?', a: 'No — you can check out as a guest, or create a free account to save your delivery address, keep your cart synced across visits, and track your full order history.' },
  { q: 'How can I update or cancel my order?', a: 'Because blends are prepared fresh, please reach out to us by phone or email immediately after placing your order if you need to adjust items or delivery details.' },
  { q: 'Are allergen ingredients listed clearly?', a: 'Yes, every product page highlights key ingredients. If you have severe nut, dairy, or gluten allergies, please note that our kitchen handles dairy, tree nuts, wheat biscuits, and cocoa.' },
];

function renderFaqPage() {
  return `
  <section class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
    ${renderBreadcrumbs([{ name: 'Home', url: '/' }, { name: 'FAQ', url: '/faq' }])}
    <div class="text-center mb-12">
      <span class="eyebrow">Need Help?</span>
      <h1 class="mt-2 font-display text-5xl font-semibold text-cocoa-900">Frequently Asked Questions</h1>
      <p class="mt-3 text-base text-cocoa-500">Everything you need to know about our handcrafted blends, delivery, and Cash on Delivery checkout.</p>
    </div>

    <div class="space-y-3" data-faq-list>
      ${FAQ_ITEMS.map((item, i) => `
        <div class="card-surface overflow-hidden">
          <button type="button" data-faq-toggle="${i}" aria-expanded="${i === 0 ? 'true' : 'false'}" class="w-full flex items-center justify-between gap-4 px-6 py-5 text-left font-sans text-sm sm:text-base font-semibold text-cocoa-900 hover:bg-cream-50 transition-colors">
            <span>${escapeHtml(item.q)}</span>
            <span class="faq-icon text-xl text-cocoa-400 transition-transform duration-200 ${i === 0 ? 'rotate-45' : ''}">+</span>
          </button>
          <div class="faq-body px-6 pb-5 text-sm leading-relaxed text-cocoa-500 ${i === 0 ? '' : 'hidden'}">
            ${escapeHtml(item.a)}
          </div>
        </div>
      `).join('')}
    </div>

    <div class="mt-14 text-center card-surface p-8 bg-cream-100/70">
      <h2 class="font-display text-3xl font-semibold text-cocoa-900">Still have a question?</h2>
      <p class="mt-2 text-sm text-cocoa-500">Our team is happy to help with orders, events, or flavour recommendations.</p>
      <a href="/contact" class="btn-primary mt-5">Contact Us</a>
    </div>
  </section>`;
}

function renderLegalPage({ title, eyebrow, updated, htmlBody, slug }) {
  return `
  <article class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
    ${renderBreadcrumbs([{ name: 'Home', url: '/' }, { name: title, url: `/${slug}` }])}
    <header class="mb-10 pb-8 border-b border-beige-200">
      <span class="eyebrow">${escapeHtml(eyebrow)}</span>
      <h1 class="mt-2 font-display text-4xl sm:text-5xl font-semibold text-cocoa-900">${escapeHtml(title)}</h1>
      <p class="mt-2 text-xs text-cocoa-400">Last updated: ${escapeHtml(updated)}</p>
    </header>
    <div class="article-prose max-w-none">
      ${htmlBody}
    </div>
  </article>`;
}

module.exports = {
  renderBlogListPage,
  renderBlogDetailPage,
  renderContactPage,
  renderFaqPage,
  renderLegalPage,
  FAQ_ITEMS,
};
