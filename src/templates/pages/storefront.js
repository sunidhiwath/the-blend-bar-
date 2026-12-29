'use strict';

const env = require('../../config/env');
const { escapeHtml, escapeAttr, formatINR } = require('../../utils/format');
const { renderProductCard, renderBlogCard, renderBreadcrumbs, renderStars } = require('../components');

function renderHomePage({ categories, featuredProducts, bestsellers, latestBlogs }) {
  const categoryCards = categories.map((cat) => `
    <a href="/category/${escapeAttr(cat.slug)}" class="group relative overflow-hidden rounded-3xl border border-beige-200 bg-white p-3 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div class="aspect-square overflow-hidden rounded-2xl bg-cream-100">
        <img src="${escapeAttr(cat.image_url)}" alt="${escapeAttr(cat.name)} — The Blend Bar" loading="lazy" width="320" height="320" class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      </div>
      <div class="pt-3.5 pb-1.5 text-center">
        <h3 class="font-display text-xl font-semibold text-cocoa-900 group-hover:text-cocoa-600 transition-colors">${escapeHtml(cat.name)}</h3>
        <p class="mt-0.5 text-[11px] font-medium uppercase tracking-[0.14em] text-cocoa-400">${cat.product_count || 0} Blends</p>
      </div>
    </a>
  `).join('');

  const featuredHtml = featuredProducts.slice(0, 4).map(renderProductCard).join('');
  const bestsellersHtml = bestsellers.slice(0, 4).map(renderProductCard).join('');
  const blogsHtml = latestBlogs.slice(0, 3).map(renderBlogCard).join('');

  const reviews = [
    { name: 'Meera Kulkarni', role: 'Verified Customer', quote: 'The Pistachio Cardamom Cloud tastes like a boutique Parisian dessert bar met Indian nostalgia. Delivered cold and thick in 35 minutes!' },
    { name: 'Arjun Deshmukh', role: 'Mumbai', quote: 'Hands down the richest Belgian Dark Chocolate Milkshake in town — deeply chocolaty without being overly sweet. Our weekend ritual now.' },
    { name: 'Neha Sharma', role: 'Verified Customer', quote: 'Finally a dessert shop that puts as much care into packaging and real fruit smoothies as it does into indulgent shakes. The Mango Sunrise is pure joy.' },
  ];

  const reviewsHtml = reviews.map((r) => `
    <figure class="card-surface p-7 flex flex-col justify-between reveal">
      <div>
        <div class="flex gap-1 mb-4" aria-label="5 out of 5 stars">${renderStars(5)}</div>
        <blockquote class="text-sm leading-relaxed text-cocoa-600">“${escapeHtml(r.quote)}”</blockquote>
      </div>
      <figcaption class="mt-6 pt-4 border-t border-beige-100 flex items-center gap-3">
        <span class="flex h-10 w-10 items-center justify-center rounded-full bg-cream-200 font-display text-lg font-semibold text-cocoa-700">${escapeHtml(r.name.charAt(0))}</span>
        <div>
          <p class="text-sm font-semibold text-cocoa-900">${escapeHtml(r.name)}</p>
          <p class="text-xs text-cocoa-400">${escapeHtml(r.role)}</p>
        </div>
      </figcaption>
    </figure>
  `).join('');

  return `
  <!-- Hero Section -->
  <section class="relative overflow-hidden bg-gradient-to-b from-cream-100 via-cream-50 to-cream-50 pt-10 pb-16 sm:pt-14 sm:pb-24">
    <div class="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blush-100/60 blur-3xl"></div>
    <div class="pointer-events-none absolute top-16 -right-24 h-96 w-96 rounded-full bg-sage-100/60 blur-3xl"></div>

    <div class="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="grid items-center gap-12 lg:grid-cols-12">
        <div class="lg:col-span-6 space-y-6 animate-fade-up">
          <span class="inline-flex items-center gap-2 rounded-full border border-beige-200 bg-white/80 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-cocoa-500 shadow-sm">
            <span class="h-1.5 w-1.5 rounded-full bg-honey-400"></span>
            Handcrafted Fresh Daily
          </span>
          <h1 class="font-display text-5xl sm:text-6xl lg:text-7xl font-semibold leading-[1.06] text-cocoa-900">
            Velvety Blends, <br />
            <span class="italic font-medium text-cocoa-500">Crafted to Soothe.</span>
          </h1>
          <p class="max-w-lg text-base sm:text-lg leading-relaxed text-cocoa-500">
            Discover modern artisan milkshakes, vibrant fruit smoothies, slow-churned ice creams, and signature dessert jars delivered chilled to your doorstep.
          </p>
          <p class="font-display text-2xl italic text-cocoa-700">Blend. Sip. Repeat.</p>
          <div class="flex flex-wrap items-center gap-4 pt-2">
            <a href="/shop" class="btn-primary px-8 py-4 text-sm">
              <span>Shop Now</span>
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"/></svg>
            </a>
            <a href="/category/signature-blends" class="btn-secondary px-7 py-4 text-sm">Explore Signature Blends</a>
          </div>
          <div class="grid grid-cols-3 gap-6 max-w-md pt-6 border-t border-beige-200/80">
            <div>
              <p class="font-display text-2xl font-semibold text-cocoa-900">15+</p>
              <p class="text-xs text-cocoa-400">Artisan Blends</p>
            </div>
            <div>
              <p class="font-display text-2xl font-semibold text-cocoa-900">100%</p>
              <p class="text-xs text-cocoa-400">Real Ingredients</p>
            </div>
            <div>
              <p class="font-display text-2xl font-semibold text-cocoa-900">COD</p>
              <p class="text-xs text-cocoa-400">Pay at Doorstep</p>
            </div>
          </div>
        </div>

        <div class="lg:col-span-6 relative animate-fade-in">
          <div class="relative overflow-hidden rounded-4xl border border-beige-200/80 bg-cream-200 p-2.5 shadow-soft">
            <img
              src="/images/hero-banner.jpg"
              alt="Lineup of handcrafted Belgian chocolate, vanilla caramel, strawberry blush, and pistachio milkshakes at The Blend Bar"
              width="1344"
              height="756"
              fetchpriority="high"
              class="aspect-[16/10] w-full rounded-[1.5rem] object-cover"
            />
          </div>
          <!-- Floating Aesthetic Card -->
          <div class="hidden sm:flex items-center gap-3.5 absolute -bottom-6 -left-6 rounded-3xl border border-beige-200 bg-white/95 p-4 shadow-lift backdrop-blur-md animate-float-slow">
            <img src="/images/blend-pistachio.jpg" alt="Pistachio Cardamom Cloud" width="56" height="56" class="h-14 w-14 rounded-2xl object-cover" />
            <div>
              <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-cocoa-400">Most Loved</p>
              <p class="font-display text-lg font-semibold text-cocoa-900 leading-tight">Pistachio Cardamom Cloud</p>
              <p class="text-xs font-semibold text-cocoa-600">₹319 • <a href="/product/pistachio-cardamom-cloud" class="underline hover:text-cocoa-900">Order now</a></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Popular Categories -->
  <section class="py-16 sm:py-20">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 reveal">
        <div>
          <span class="eyebrow">Curated Collections</span>
          <h2 class="mt-2 font-display text-4xl sm:text-5xl font-semibold text-cocoa-900">Shop by Category</h2>
        </div>
        <a href="/shop" class="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-cocoa-600 hover:text-cocoa-900">
          View Full Menu <span aria-hidden="true">→</span>
        </a>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6 reveal">
        ${categoryCards}
      </div>
    </div>
  </section>

  <!-- Featured Products -->
  <section class="py-16 sm:py-20 bg-cream-100/60 border-y border-beige-200/60">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="text-center max-w-2xl mx-auto mb-12 reveal">
        <span class="eyebrow">Handpicked Creations</span>
        <h2 class="mt-2 font-display text-4xl sm:text-5xl font-semibold text-cocoa-900">Featured Blends</h2>
        <p class="mt-3 text-sm sm:text-base text-cocoa-500">Crafted in small batches using single-origin Belgian cocoa, whole Madagascar vanilla pods, real orchard fruits, and roasted nuts.</p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 reveal">
        ${featuredHtml}
      </div>
    </div>
  </section>

  <!-- Promotional Banner -->
  <section class="py-16 sm:py-20">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="relative overflow-hidden rounded-4xl bg-cocoa-800 text-cream-50 p-8 sm:p-12 lg:p-16 shadow-soft reveal">
        <div class="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-honey-400/15 blur-3xl"></div>
        <div class="grid items-center gap-10 lg:grid-cols-12">
          <div class="lg:col-span-7 space-y-5">
            <span class="badge-pill bg-honey-200/20 text-honey-200 border border-honey-200/30">House Special Offer</span>
            <h2 class="font-display text-4xl sm:text-5xl font-semibold leading-tight text-cream-50">
              Free Chilled Delivery on Orders Above ₹${env.freeDeliveryThreshold}
            </h2>
            <p class="text-sm sm:text-base text-beige-200 max-w-xl leading-relaxed">
              Build your dream tasting flight — mix any two signature milkshakes with a scoop of artisan gelato and unlock complimentary insulated doorstep delivery. Simple Cash on Delivery checkout.
            </p>
            <div class="flex flex-wrap gap-3 pt-2">
              <a href="/shop" class="inline-flex items-center gap-2 rounded-full bg-cream-50 px-7 py-3.5 text-sm font-semibold text-cocoa-900 hover:bg-honey-100 transition-colors">Order Your Flight</a>
              <a href="/category/desserts" class="inline-flex items-center gap-2 rounded-full border border-beige-300/40 px-7 py-3.5 text-sm font-semibold text-cream-100 hover:bg-white/10 transition-colors">Pair With Desserts</a>
            </div>
          </div>
          <div class="lg:col-span-5 grid grid-cols-2 gap-3">
            <img src="/images/milkshake-caramel.jpg" alt="Salted caramel biscuit milkshake" loading="lazy" width="260" height="260" class="aspect-square rounded-3xl object-cover border border-white/10" />
            <img src="/images/icecream-strawberry.jpg" alt="Strawberry rose cream ice cream" loading="lazy" width="260" height="260" class="aspect-square rounded-3xl object-cover border border-white/10 mt-6" />
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Best Sellers -->
  <section class="py-12 sm:py-16">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 reveal">
        <div>
          <span class="eyebrow">Crowd Favourites</span>
          <h2 class="mt-2 font-display text-4xl sm:text-5xl font-semibold text-cocoa-900">Best-Selling Products</h2>
        </div>
        <a href="/shop?sort=featured" class="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-cocoa-600 hover:text-cocoa-900">
          Shop All Best Sellers <span aria-hidden="true">→</span>
        </a>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 reveal">
        ${bestsellersHtml}
      </div>
    </div>
  </section>

  <!-- About the Brand -->
  <section class="py-16 sm:py-24 bg-beige-100/50 border-y border-beige-200/70">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="grid items-center gap-12 lg:grid-cols-12">
        <div class="lg:col-span-6 reveal">
          <div class="grid grid-cols-2 gap-4">
            <img src="/images/milkshake-chocolate.jpg" alt="Belgian dark chocolate milkshake crafted at The Blend Bar" loading="lazy" width="320" height="320" class="aspect-[4/5] w-full rounded-3xl object-cover shadow-card" />
            <img src="/images/icecream-hazelnut.jpg" alt="Small-batch roasted hazelnut gelato in a ceramic bowl" loading="lazy" width="320" height="320" class="aspect-[4/5] w-full rounded-3xl object-cover shadow-card mt-8" />
          </div>
        </div>
        <div class="lg:col-span-6 space-y-6 reveal">
          <span class="eyebrow">Our Philosophy</span>
          <h2 class="font-display text-4xl sm:text-5xl font-semibold leading-tight text-cocoa-900">
            Made Slow. Poured Cold. Shared Slowly.
          </h2>
          <p class="text-base leading-relaxed text-cocoa-500">
            Born from a love of quiet cafés and uncompromising dessert craft, <strong>The Blend Bar</strong> reimagines everyday milkshakes, smoothies, and ice creams with minimalist elegance. We replace artificial syrups and overly sweet shortcuts with toasted nut pralines, real orchard fruit, cold-brewed Indian Arabica, and small-batch dairy gelato.
          </p>
          <p class="text-base leading-relaxed text-cocoa-500">
            Every blend is spun fresh when your order lands and sealed inside chilled insulated packaging so the texture arriving at your home feels just like sitting across our marble counter.
          </p>
          <div class="pt-2">
            <a href="/about" class="btn-secondary">Read Our Story</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Why Choose Us -->
  <section class="py-16 sm:py-20">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="text-center max-w-xl mx-auto mb-12 reveal">
        <span class="eyebrow">The Blend Bar Promise</span>
        <h2 class="mt-2 font-display text-4xl sm:text-5xl font-semibold text-cocoa-900">Why Choose Us</h2>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        ${[
          { bg: 'bg-blush-50', title: 'Real Ingredients Only', desc: 'Single-origin 70% cocoa, whole vanilla pods, Alphonso mangoes, and roasted hazelnuts — never artificial syrups.' },
          { bg: 'bg-sage-50', title: 'Blended Fresh to Order', desc: 'Every shake and smoothie is spun moments before dispatch so texture stays velvety, frosted, and vibrant.' },
          { bg: 'bg-honey-100/60', title: 'Insulated Cold Delivery', desc: 'Eco-friendly chilled sleeves protect scoops and cream crowns right to your doorstep.' },
          { bg: 'bg-cream-200/70', title: 'Easy Cash on Delivery', desc: 'Zero payment friction — order online in seconds and pay comfortably when your blends arrive.' },
        ].map((item) => `
          <div class="rounded-3xl border border-beige-200/70 ${item.bg} p-7 reveal">
            <h3 class="font-display text-2xl font-semibold text-cocoa-900">${escapeHtml(item.title)}</h3>
            <p class="mt-2.5 text-sm leading-relaxed text-cocoa-500">${escapeHtml(item.desc)}</p>
          </div>
        `).join('')}
      </div>
    </div>
  </section>

  <!-- Customer Reviews -->
  <section class="py-16 sm:py-20 bg-cream-100/50 border-y border-beige-200/60">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="text-center max-w-xl mx-auto mb-12 reveal">
        <span class="eyebrow">Guest Notes</span>
        <h2 class="mt-2 font-display text-4xl sm:text-5xl font-semibold text-cocoa-900">Loved by Dessert Seekers</h2>
      </div>
      <div class="grid gap-6 md:grid-cols-3">
        ${reviewsHtml}
      </div>
    </div>
  </section>

  <!-- Latest Blog Posts -->
  <section class="py-16 sm:py-20">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 reveal">
        <div>
          <span class="eyebrow">From The Journal</span>
          <h2 class="mt-2 font-display text-4xl sm:text-5xl font-semibold text-cocoa-900">Stories, Guides &amp; Recipes</h2>
        </div>
        <a href="/blog" class="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-cocoa-600 hover:text-cocoa-900">
          Read All Articles <span aria-hidden="true">→</span>
        </a>
      </div>
      <div class="grid gap-6 md:grid-cols-3 reveal">
        ${blogsHtml}
      </div>
    </div>
  </section>

  <!-- Newsletter Section -->
  <section class="py-10 sm:py-16">
    <div class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
      <div class="rounded-4xl border border-beige-200 bg-gradient-to-br from-cream-100 via-blush-50/70 to-cream-200/60 p-8 sm:p-12 text-center shadow-soft reveal">
        <span class="eyebrow">Sweet Dispatches</span>
        <h2 class="mt-2 font-display text-3xl sm:text-5xl font-semibold text-cocoa-900">Join The Blend Bar Table</h2>
        <p class="mt-3 max-w-lg mx-auto text-sm sm:text-base text-cocoa-500">
          Receive seasonal flavour drops, homemade shake recipes, and quiet subscriber-only treats straight to your inbox.
        </p>
        <form data-newsletter-form class="mt-7 mx-auto flex flex-col sm:flex-row gap-3 max-w-md">
          <label for="home-newsletter-email" class="sr-only">Email address</label>
          <input type="email" id="home-newsletter-email" name="email" required placeholder="you@example.com" class="input-field bg-white flex-1" />
          <button type="submit" class="btn-primary px-7 shrink-0">Subscribe</button>
        </form>
        <p class="mt-3 text-[11px] text-cocoa-400">No spam ever. Unsubscribe anytime. See our <a href="/privacy-policy" class="underline">Privacy Policy</a>.</p>
      </div>
    </div>
  </section>`;
}

function renderAboutPage({ categories }) {
  return `
  <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
    ${renderBreadcrumbs([{ name: 'Home', url: '/' }, { name: 'About Us', url: '/about' }])}
    <div class="grid items-center gap-12 lg:grid-cols-12">
      <div class="lg:col-span-6 space-y-5">
        <span class="eyebrow">Our Story</span>
        <h1 class="font-display text-5xl sm:text-6xl font-semibold leading-tight text-cocoa-900">Crafting Calm Indulgence, One Blend at a Time.</h1>
        <p class="text-base leading-relaxed text-cocoa-500">
          The Blend Bar began with a simple idea: milkshakes, smoothies, and ice creams deserve the same craft, restraint, and beauty as specialty coffee and fine patisserie.
        </p>
        <p class="text-base leading-relaxed text-cocoa-500">
          Instead of piling glasses with fluorescent syrups and excess sugar, we start with honest pantry staples — 70% single-origin dark chocolate, whole Madagascar vanilla pods, slow-roasted hazelnut praline, Alphonso mango puree, and organic rosewater — then balance texture until every sip feels effortless.
        </p>
        <p class="font-display text-2xl italic text-cocoa-700 pt-2">Blend. Sip. Repeat.</p>
      </div>
      <div class="lg:col-span-6">
        <div class="overflow-hidden rounded-4xl border border-beige-200 bg-cream-100 p-2.5 shadow-soft">
          <img src="/images/hero-banner.jpg" alt="Signature line of handcrafted milkshakes and smoothies by The Blend Bar" width="1344" height="756" class="aspect-[16/10] w-full rounded-[1.5rem] object-cover" />
        </div>
      </div>
    </div>

    <div class="mt-20 grid gap-6 md:grid-cols-3">
      ${[
        { num: '01', title: 'Honest Sourcing', body: 'We partner with thoughtful dairy producers, spice growers, and seasonal fruit orchards across India so flavour leads naturally.' },
        { num: '02', title: 'Small-Batch Craft', body: 'Gelato bases are rested overnight and spun in small batches for dense, velvety creaminess without heavy artificial stabilizers.' },
        { num: '03', title: 'Mindful Minimalism', body: 'From our warm ceramic-inspired colour palette to eco-conscious chilled delivery sleeves, every touchpoint stays calm and clutter-free.' },
      ].map((v) => `
        <div class="card-surface p-8">
          <span class="font-display text-4xl font-semibold text-beige-300">${v.num}</span>
          <h2 class="mt-3 font-display text-2xl font-semibold text-cocoa-900">${v.title}</h2>
          <p class="mt-2.5 text-sm leading-relaxed text-cocoa-500">${v.body}</p>
        </div>
      `).join('')}
    </div>

    <div class="mt-20 rounded-4xl bg-cream-100 border border-beige-200 p-8 sm:p-12">
      <h2 class="font-display text-3xl sm:text-4xl font-semibold text-cocoa-900 text-center">Explore Our Five Signature Collections</h2>
      <div class="mt-8 flex flex-wrap justify-center gap-3">
        ${categories.map((c) => `<a href="/category/${escapeAttr(c.slug)}" class="btn-secondary">${escapeHtml(c.name)}</a>`).join('')}
      </div>
    </div>
  </section>`;
}

function renderShopPage({ categories, products, activeCategory = 'all', searchQuery = '', sort = 'featured', categoryObj = null }) {
  const title = categoryObj ? categoryObj.name : 'All Blends & Desserts';
  const subtitle = categoryObj
    ? categoryObj.description
    : 'Explore handcrafted milkshakes, fresh fruit smoothies, small-batch ice creams, signature blends, and chilled dessert jars.';

  const chips = [
    { slug: 'all', name: 'All Products', href: '/shop' },
    ...categories.map((c) => ({ slug: c.slug, name: c.name, href: `/category/${c.slug}` })),
  ];

  const chipsHtml = chips.map((c) => `
    <a href="${escapeAttr(c.href)}" data-category-chip="${escapeAttr(c.slug)}" class="shrink-0 rounded-full px-5 py-2.5 text-xs font-semibold tracking-wide transition-all ${
      activeCategory === c.slug
        ? 'bg-cocoa-700 text-cream-50 shadow-sm'
        : 'border border-beige-200 bg-white text-cocoa-600 hover:border-cocoa-300 hover:bg-cream-100'
    }">${escapeHtml(c.name)}</a>
  `).join('');

  const breadcrumbs = [{ name: 'Home', url: '/' }, { name: 'Shop', url: '/shop' }];
  if (categoryObj) breadcrumbs.push({ name: categoryObj.name, url: `/category/${categoryObj.slug}` });

  const productGridHtml = products.length
    ? products.map(renderProductCard).join('')
    : `<div class="col-span-full py-20 text-center card-surface">
        <p class="font-display text-3xl text-cocoa-800">No blends matched your search</p>
        <p class="mt-2 text-sm text-cocoa-500">Try clearing your search filter or exploring another delicious category.</p>
        <a href="/shop" class="btn-primary mt-6">View All Products</a>
      </div>`;

  return `
  <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
    ${renderBreadcrumbs(breadcrumbs)}
    <div class="mb-10 max-w-2xl">
      <span class="eyebrow">The Blend Bar Menu</span>
      <h1 class="mt-2 font-display text-5xl sm:text-6xl font-semibold text-cocoa-900">${escapeHtml(title)}</h1>
      <p class="mt-3 text-base text-cocoa-500 leading-relaxed">${escapeHtml(subtitle)}</p>
    </div>

    <!-- Search, Filter & Sort Controls -->
    <div class="mb-8 space-y-5">
      <div class="flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div class="relative flex-1 max-w-md">
          <label for="search-input" class="sr-only">Search products</label>
          <svg class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-cocoa-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0Z"/></svg>
          <input
            type="search"
            id="search-input"
            value="${escapeAttr(searchQuery)}"
            placeholder="Search milkshakes, matcha, gelato, mango..."
            class="input-field pl-11 bg-white"
            data-initial-category="${escapeAttr(activeCategory)}"
          />
        </div>
        <div class="flex items-center gap-3">
          <span id="product-count" class="text-xs font-medium text-cocoa-400 whitespace-nowrap">${products.length} item${products.length === 1 ? '' : 's'}</span>
          <label for="sort-select" class="sr-only">Sort products</label>
          <select id="sort-select" class="input-field w-auto bg-white py-2.5 pr-9 text-xs font-medium">
            <option value="featured" ${sort === 'featured' ? 'selected' : ''}>Sort: Featured</option>
            <option value="price_asc" ${sort === 'price_asc' ? 'selected' : ''}>Price: Low to High</option>
            <option value="price_desc" ${sort === 'price_desc' ? 'selected' : ''}>Price: High to Low</option>
            <option value="name_asc" ${sort === 'name_asc' ? 'selected' : ''}>Name: A to Z</option>
          </select>
        </div>
      </div>

      <div class="flex gap-2.5 overflow-x-auto pb-2" role="tablist" aria-label="Product categories">
        ${chipsHtml}
      </div>
    </div>

    <!-- Products Grid -->
    <div id="products-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      ${productGridHtml}
    </div>
  </section>`;
}

function renderProductDetailPage({ product, relatedProducts, relatedBlogs }) {
  const hasCompare = product.compare_price && Number(product.compare_price) > Number(product.price);
  const available = Boolean(product.is_available);

  return `
  <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
    ${renderBreadcrumbs([
      { name: 'Home', url: '/' },
      { name: 'Shop', url: '/shop' },
      { name: product.category_name, url: `/category/${product.category_slug}` },
      { name: product.name, url: `/product/${product.slug}` },
    ])}

    <div class="grid gap-10 lg:grid-cols-12 items-start">
      <!-- Image -->
      <div class="lg:col-span-6">
        <div class="overflow-hidden rounded-4xl border border-beige-200 bg-cream-100 p-3 shadow-soft">
          <img
            src="${escapeAttr(product.image_url)}"
            alt="${escapeAttr(product.image_alt || product.name)}"
            width="720"
            height="720"
            class="aspect-square w-full rounded-[1.5rem] object-cover"
          />
        </div>
      </div>

      <!-- Details -->
      <div class="lg:col-span-6 space-y-6 lg:pt-2">
        <div class="flex flex-wrap items-center gap-2.5">
          <a href="/category/${escapeAttr(product.category_slug)}" class="badge-pill bg-cream-200 text-cocoa-700 hover:bg-beige-200 transition-colors">${escapeHtml(product.category_name)}</a>
          ${available
            ? '<span class="badge-pill bg-sage-100 text-sage-500">In Stock • Ready to Blend</span>'
            : '<span class="badge-pill bg-blush-100 text-cocoa-700">Currently Sold Out</span>'}
          ${product.is_bestseller ? '<span class="badge-pill bg-honey-100 text-cocoa-700">Best Seller</span>' : ''}
        </div>

        <h1 class="font-display text-4xl sm:text-5xl font-semibold leading-tight text-cocoa-900">${escapeHtml(product.name)}</h1>

        <div class="flex items-baseline gap-3">
          <span class="text-3xl font-bold text-cocoa-900">${formatINR(product.price)}</span>
          ${hasCompare ? `<span class="text-lg text-cocoa-300 line-through">${formatINR(product.compare_price)}</span>` : ''}
          <span class="text-xs text-cocoa-400">Inclusive of all taxes • ${escapeHtml(product.volume || '350 ml')}</span>
        </div>

        <p class="text-base leading-relaxed text-cocoa-600">${escapeHtml(product.description)}</p>

        ${product.ingredients ? `
          <div class="rounded-3xl border border-beige-200 bg-cream-100/70 p-5">
            <h2 class="font-sans text-xs font-bold uppercase tracking-[0.16em] text-cocoa-700">Key Ingredients</h2>
            <p class="mt-2 text-sm leading-relaxed text-cocoa-500">${escapeHtml(product.ingredients)}</p>
          </div>
        ` : ''}

        <!-- Quantity & Add to Cart -->
        ${available ? `
          <div class="flex flex-col sm:flex-row gap-3 pt-2">
            <div class="inline-flex items-center justify-between rounded-full border border-beige-300 bg-white px-2 py-1.5 w-36">
              <button type="button" id="detail-qty-minus" aria-label="Decrease quantity" class="h-9 w-9 rounded-full text-cocoa-700 hover:bg-cream-200 font-semibold">−</button>
              <input type="number" id="detail-qty-input" value="1" min="1" max="25" aria-label="Quantity" class="w-10 bg-transparent text-center text-sm font-semibold text-cocoa-900 focus:outline-none" />
              <button type="button" id="detail-qty-plus" aria-label="Increase quantity" class="h-9 w-9 rounded-full text-cocoa-700 hover:bg-cream-200 font-semibold">+</button>
            </div>
            <button
              type="button"
              id="detail-add-to-cart"
              data-product-id="${product.id}"
              data-product-name="${escapeAttr(product.name)}"
              class="btn-primary flex-1 py-4 text-sm"
            >
              Add to Bag — ${formatINR(product.price)}
            </button>
          </div>
        ` : `
          <div class="rounded-2xl border border-beige-200 bg-cream-100 p-4 text-sm text-cocoa-600">
            This item is temporarily unavailable. Check back shortly or explore our similar blends below.
          </div>
        `}

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-beige-200 text-xs text-cocoa-500">
          <div class="rounded-2xl bg-white border border-beige-200/70 p-3.5 text-center">
            <p class="font-semibold text-cocoa-800">Freshly Spun</p>
            <p class="mt-0.5 text-[11px]">Made on order</p>
          </div>
          <div class="rounded-2xl bg-white border border-beige-200/70 p-3.5 text-center">
            <p class="font-semibold text-cocoa-800">Free Delivery</p>
            <p class="mt-0.5 text-[11px]">Above ₹${env.freeDeliveryThreshold}</p>
          </div>
          <div class="rounded-2xl bg-white border border-beige-200/70 p-3.5 text-center col-span-2 sm:col-span-1">
            <p class="font-semibold text-cocoa-800">Cash on Delivery</p>
            <p class="mt-0.5 text-[11px]">Pay at doorstep</p>
          </div>
        </div>
      </div>
    </div>

    ${relatedProducts.length ? `
      <div class="mt-24">
        <div class="flex items-end justify-between mb-8">
          <div>
            <span class="eyebrow">You Might Also Love</span>
            <h2 class="mt-1 font-display text-3xl sm:text-4xl font-semibold text-cocoa-900">More From ${escapeHtml(product.category_name)}</h2>
          </div>
          <a href="/category/${escapeAttr(product.category_slug)}" class="text-xs font-semibold uppercase tracking-[0.14em] text-cocoa-600 hover:text-cocoa-900">View all →</a>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          ${relatedProducts.map(renderProductCard).join('')}
        </div>
      </div>
    ` : ''}

    ${relatedBlogs.length ? `
      <div class="mt-20 pt-14 border-t border-beige-200">
        <h2 class="font-display text-3xl font-semibold text-cocoa-900 mb-6">From Our Journal</h2>
        <div class="grid gap-6 md:grid-cols-2">
          ${relatedBlogs.map(renderBlogCard).join('')}
        </div>
      </div>
    ` : ''}
  </section>`;
}

module.exports = {
  renderHomePage,
  renderAboutPage,
  renderShopPage,
  renderProductDetailPage,
};
