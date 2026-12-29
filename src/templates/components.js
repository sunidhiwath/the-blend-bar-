'use strict';

const { escapeHtml, escapeAttr, formatINR, formatDate } = require('../utils/format');

function renderProductCard(product) {
  const hasCompare = product.compare_price && Number(product.compare_price) > Number(product.price);
  const available = Boolean(product.is_available);

  const badge = !available
    ? '<span class="badge-pill bg-cream-200 text-cocoa-500">Sold Out</span>'
    : product.is_bestseller
      ? '<span class="badge-pill bg-honey-100 text-cocoa-700 border border-honey-200">Best Seller</span>'
      : product.is_featured
        ? '<span class="badge-pill bg-blush-100 text-cocoa-700 border border-blush-200">Featured</span>'
        : '';

  return `
  <article class="group card-surface overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
    <a href="/product/${escapeAttr(product.slug)}" class="relative block aspect-square overflow-hidden bg-cream-100">
      <img
        src="${escapeAttr(product.image_url)}"
        alt="${escapeAttr(product.image_alt || product.name)}"
        loading="lazy"
        width="400"
        height="400"
        class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${available ? '' : 'opacity-65 grayscale-[20%]'}"
      />
      ${badge ? `<div class="absolute top-3.5 left-3.5">${badge}</div>` : ''}
      ${product.volume ? `<span class="absolute bottom-3 right-3 rounded-full bg-cream-50/90 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-cocoa-600 backdrop-blur-sm">${escapeHtml(product.volume)}</span>` : ''}
    </a>
    <div class="flex flex-1 flex-col p-5">
      <a href="/category/${escapeAttr(product.category_slug || '')}" class="text-[11px] font-semibold uppercase tracking-[0.16em] text-cocoa-400 hover:text-cocoa-700 transition-colors">
        ${escapeHtml(product.category_name || '')}
      </a>
      <h3 class="mt-1.5 font-display text-xl font-semibold leading-snug text-cocoa-900 group-hover:text-cocoa-600 transition-colors">
        <a href="/product/${escapeAttr(product.slug)}">${escapeHtml(product.name)}</a>
      </h3>
      <p class="mt-2 line-clamp-2 text-xs leading-relaxed text-cocoa-500 flex-1">
        ${escapeHtml(product.short_description || product.description)}
      </p>
      <div class="mt-4 pt-4 border-t border-beige-100 flex items-center justify-between gap-2">
        <div class="flex items-baseline gap-2">
          <span class="text-base font-bold text-cocoa-900">${formatINR(product.price)}</span>
          ${hasCompare ? `<span class="text-xs text-cocoa-300 line-through">${formatINR(product.compare_price)}</span>` : ''}
        </div>
        ${available ? `
          <button
            type="button"
            data-add-to-cart="${product.id}"
            data-product-name="${escapeAttr(product.name)}"
            class="inline-flex items-center gap-1.5 rounded-full bg-cocoa-700 px-4 py-2 text-xs font-semibold text-cream-50 transition-all hover:bg-cocoa-800 active:scale-95"
          >
            <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
            <span>Add</span>
          </button>
        ` : `
          <span class="text-xs font-semibold text-cocoa-400">Unavailable</span>
        `}
      </div>
    </div>
  </article>`;
}

function renderBlogCard(post) {
  return `
  <article class="group card-surface overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
    <a href="/blog/${escapeAttr(post.slug)}" class="relative block aspect-[16/10] overflow-hidden bg-cream-100">
      <img
        src="${escapeAttr(post.featured_image)}"
        alt="${escapeAttr(post.image_alt || post.title)}"
        loading="lazy"
        width="640"
        height="400"
        class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
      />
      <span class="absolute top-3.5 left-3.5 badge-pill bg-cream-50/95 text-cocoa-700 backdrop-blur-sm">${escapeHtml(post.category)}</span>
    </a>
    <div class="flex flex-1 flex-col p-6">
      <div class="flex items-center gap-2 text-xs text-cocoa-400">
        <time datetime="${escapeAttr(post.published_at)}">${escapeHtml(formatDate(post.published_at))}</time>
        <span>•</span>
        <span>${escapeHtml(post.reading_time || '5 min read')}</span>
      </div>
      <h3 class="mt-2.5 font-display text-2xl font-semibold leading-snug text-cocoa-900 group-hover:text-cocoa-600 transition-colors">
        <a href="/blog/${escapeAttr(post.slug)}">${escapeHtml(post.title)}</a>
      </h3>
      <p class="mt-2.5 text-sm leading-relaxed text-cocoa-500 line-clamp-3 flex-1">
        ${escapeHtml(post.excerpt)}
      </p>
      <a href="/blog/${escapeAttr(post.slug)}" class="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-cocoa-700 hover:text-cocoa-900">
        <span>Read Article</span>
        <svg class="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"/></svg>
      </a>
    </div>
  </article>`;
}

function renderBreadcrumbs(items) {
  const list = items.map((item, idx) => {
    const isLast = idx === items.length - 1;
    if (isLast) {
      return `<li aria-current="page" class="text-cocoa-800 font-medium truncate max-w-[220px] sm:max-w-none">${escapeHtml(item.name)}</li>`;
    }
    return `
      <li class="inline-flex items-center gap-2">
        <a href="${escapeAttr(item.url)}" class="text-cocoa-400 hover:text-cocoa-700 transition-colors">${escapeHtml(item.name)}</a>
        <span class="text-beige-300" aria-hidden="true">/</span>
      </li>`;
  }).join('');

  return `<nav aria-label="Breadcrumb" class="mb-6"><ol class="flex flex-wrap items-center gap-2 text-xs">${list}</ol></nav>`;
}

function renderStars(rating = 5) {
  return Array.from({ length: rating }, () => `
    <svg class="h-4 w-4 text-honey-400 fill-current" viewBox="0 0 20 20" aria-hidden="true"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
  `).join('');
}

module.exports = {
  renderProductCard,
  renderBlogCard,
  renderBreadcrumbs,
  renderStars,
};
