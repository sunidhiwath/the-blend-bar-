/* The Blend Bar — Shop & Product Detail JS */
(function () {
  'use strict';
  const { apiFetch, formatINR, escapeHtml, showToast, updateCartBadge } = window.BlendBar;

  // Live Shop Search & Sort
  const searchInput = document.getElementById('search-input');
  const sortSelect = document.getElementById('sort-select');
  const grid = document.getElementById('products-grid');
  const countEl = document.getElementById('product-count');

  function renderCard(p) {
    const hasCompare = p.compare_price && Number(p.compare_price) > Number(p.price);
    const available = Boolean(p.is_available);
    const badge = !available
      ? '<span class="badge-pill bg-cream-200 text-cocoa-500">Sold Out</span>'
      : p.is_bestseller
        ? '<span class="badge-pill bg-honey-100 text-cocoa-700 border border-honey-200">Best Seller</span>'
        : p.is_featured
          ? '<span class="badge-pill bg-blush-100 text-cocoa-700 border border-blush-200">Featured</span>'
          : '';
    return `
      <article class="group card-surface overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
        <a href="/product/${escapeHtml(p.slug)}" class="relative block aspect-square overflow-hidden bg-cream-100">
          <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.image_alt || p.name)}" loading="lazy" class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${available ? '' : 'opacity-65 grayscale-[20%]'}" />
          ${badge ? `<div class="absolute top-3.5 left-3.5">${badge}</div>` : ''}
          ${p.volume ? `<span class="absolute bottom-3 right-3 rounded-full bg-cream-50/90 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-cocoa-600">${escapeHtml(p.volume)}</span>` : ''}
        </a>
        <div class="flex flex-1 flex-col p-5">
          <a href="/category/${escapeHtml(p.category_slug || '')}" class="text-[11px] font-semibold uppercase tracking-[0.16em] text-cocoa-400 hover:text-cocoa-700">${escapeHtml(p.category_name || '')}</a>
          <h3 class="mt-1.5 font-display text-xl font-semibold leading-snug text-cocoa-900 group-hover:text-cocoa-600 transition-colors">
            <a href="/product/${escapeHtml(p.slug)}">${escapeHtml(p.name)}</a>
          </h3>
          <p class="mt-2 line-clamp-2 text-xs leading-relaxed text-cocoa-500 flex-1">${escapeHtml(p.short_description || p.description)}</p>
          <div class="mt-4 pt-4 border-t border-beige-100 flex items-center justify-between gap-2">
            <div class="flex items-baseline gap-2">
              <span class="text-base font-bold text-cocoa-900">${formatINR(p.price)}</span>
              ${hasCompare ? `<span class="text-xs text-cocoa-300 line-through">${formatINR(p.compare_price)}</span>` : ''}
            </div>
            ${available ? `
              <button type="button" data-add-to-cart="${p.id}" data-product-name="${escapeHtml(p.name)}" class="inline-flex items-center gap-1.5 rounded-full bg-cocoa-700 px-4 py-2 text-xs font-semibold text-cream-50 hover:bg-cocoa-800 active:scale-95 transition-all">
                <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
                <span>Add</span>
              </button>` : '<span class="text-xs font-semibold text-cocoa-400">Unavailable</span>'}
          </div>
        </div>
      </article>`;
  }

  if (searchInput && grid) {
    let debounceTimer;
    const activeCat = searchInput.getAttribute('data-initial-category') || 'all';

    async function loadFiltered() {
      const q = searchInput.value.trim();
      const sort = sortSelect ? sortSelect.value : 'featured';
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (activeCat && activeCat !== 'all') params.set('category', activeCat);
      if (sort) params.set('sort', sort);
      try {
        const res = await apiFetch(`/api/products?${params.toString()}`);
        if (countEl) countEl.textContent = `${res.count} item${res.count === 1 ? '' : 's'}`;
        if (!res.products.length) {
          grid.innerHTML = `
            <div class="col-span-full py-20 text-center card-surface">
              <p class="font-display text-3xl text-cocoa-800">No blends matched your search</p>
              <p class="mt-2 text-sm text-cocoa-500">Try a different keyword or browse all categories.</p>
              <a href="/shop" class="btn-primary mt-6">View All Products</a>
            </div>`;
        } else {
          grid.innerHTML = res.products.map(renderCard).join('');
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    }

    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(loadFiltered, 260);
    });
    if (sortSelect) sortSelect.addEventListener('change', loadFiltered);
  }

  // Product Detail Quantity & Add-to-Cart
  const qtyInput = document.getElementById('detail-qty-input');
  const minusBtn = document.getElementById('detail-qty-minus');
  const plusBtn = document.getElementById('detail-qty-plus');
  const detailAddBtn = document.getElementById('detail-add-to-cart');

  if (qtyInput && minusBtn && plusBtn) {
    minusBtn.addEventListener('click', () => {
      qtyInput.value = String(Math.max(1, (Number(qtyInput.value) || 1) - 1));
    });
    plusBtn.addEventListener('click', () => {
      qtyInput.value = String(Math.min(25, (Number(qtyInput.value) || 1) + 1));
    });
  }

  if (detailAddBtn && qtyInput) {
    detailAddBtn.addEventListener('click', async () => {
      const productId = Number(detailAddBtn.getAttribute('data-product-id'));
      const quantity = Math.max(1, Math.min(25, Number(qtyInput.value) || 1));
      const orig = detailAddBtn.textContent;
      detailAddBtn.disabled = true;
      try {
        const res = await apiFetch('/api/cart/items', { method: 'POST', body: { productId, quantity } });
        updateCartBadge(res.itemCount);
        showToast(res.message || 'Added to your bag!');
        window.BlendBar.openCartDrawer();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        detailAddBtn.textContent = orig;
        detailAddBtn.disabled = false;
      }
    });
  }
})();
