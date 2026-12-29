/* The Blend Bar — Full Shopping Cart Page */
(function () {
  'use strict';
  const { apiFetch, formatINR, escapeHtml, showToast, updateCartBadge } = window.BlendBar;
  const container = document.getElementById('cart-page-container');
  if (!container) return;

  async function renderCart() {
    try {
      const cart = await apiFetch('/api/cart');
      updateCartBadge(cart.itemCount);

      if (!cart.items.length) {
        container.innerHTML = `
          <div class="lg:col-span-12 card-surface p-14 text-center space-y-4">
            <h2 class="font-display text-4xl font-semibold text-cocoa-900">Your cart is waiting for something sweet</h2>
            <p class="text-sm text-cocoa-500 max-w-md mx-auto">Add a velvety milkshake, bright fruit smoothie, or scoop of artisan gelato to begin your order.</p>
            <a href="/shop" class="btn-primary mt-2">Browse All Products</a>
          </div>`;
        return;
      }

      const itemsHtml = cart.items.map((item) => `
        <div class="flex flex-col sm:flex-row sm:items-center gap-4 p-5 border-b border-beige-100 last:border-b-0">
          <a href="/product/${escapeHtml(item.slug)}" class="shrink-0">
            <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" class="h-24 w-24 rounded-2xl object-cover bg-cream-100" />
          </a>
          <div class="flex-1 min-w-0">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-cocoa-400">${escapeHtml(item.category_name)}</p>
            <a href="/product/${escapeHtml(item.slug)}" class="font-display text-2xl font-semibold text-cocoa-900 hover:underline">${escapeHtml(item.name)}</a>
            <p class="text-xs text-cocoa-500 mt-0.5">${formatINR(item.price)} • ${escapeHtml(item.volume || '')}</p>
            ${!item.is_available ? '<p class="text-xs font-semibold text-blush-400 mt-1">Out of stock — please remove before checkout.</p>' : ''}
          </div>
          <div class="flex items-center justify-between sm:justify-end gap-5">
            <div class="inline-flex items-center rounded-full border border-beige-200 bg-cream-50">
              <button type="button" data-cart-qty="${item.id}" data-qty="${item.quantity - 1}" aria-label="Decrease quantity" class="h-9 w-9 rounded-l-full font-bold text-cocoa-700 hover:bg-cream-200">−</button>
              <span class="w-9 text-center text-sm font-semibold text-cocoa-900">${item.quantity}</span>
              <button type="button" data-cart-qty="${item.id}" data-qty="${item.quantity + 1}" aria-label="Increase quantity" class="h-9 w-9 rounded-r-full font-bold text-cocoa-700 hover:bg-cream-200">+</button>
            </div>
            <div class="text-right min-w-[78px]">
              <p class="text-base font-bold text-cocoa-900">${formatINR(item.lineTotal)}</p>
              <button type="button" data-cart-remove="${item.id}" class="text-xs text-cocoa-400 hover:text-cocoa-800 underline mt-1">Remove</button>
            </div>
          </div>
        </div>
      `).join('');

      container.innerHTML = `
        <div class="lg:col-span-8 card-surface overflow-hidden">
          <div class="flex items-center justify-between px-6 py-4 bg-cream-100/70 border-b border-beige-200">
            <span class="text-xs font-semibold uppercase tracking-wider text-cocoa-600">${cart.itemCount} Item${cart.itemCount === 1 ? '' : 's'} in Bag</span>
            <button type="button" id="clear-cart-btn" class="text-xs font-medium text-cocoa-400 hover:text-cocoa-800 underline">Clear Cart</button>
          </div>
          ${itemsHtml}
        </div>

        <aside class="lg:col-span-4 card-surface p-6 sm:p-7 space-y-5 lg:sticky lg:top-28">
          <h2 class="font-display text-3xl font-semibold text-cocoa-900">Bill Summary</h2>
          ${cart.remainingForFree > 0
            ? `<div class="rounded-2xl bg-honey-100/70 border border-honey-200 px-4 py-3 text-xs text-cocoa-700">Add <strong>${formatINR(cart.remainingForFree)}</strong> more for <strong>Free Delivery</strong>!</div>`
            : `<div class="rounded-2xl bg-sage-100 border border-sage-200 px-4 py-3 text-xs text-sage-500 font-medium">You unlocked Free Chilled Delivery!</div>`
          }
          <div class="space-y-3 text-sm pt-1">
            <div class="flex justify-between text-cocoa-500"><span>Subtotal</span><span class="font-semibold text-cocoa-800">${formatINR(cart.subtotal)}</span></div>
            <div class="flex justify-between text-cocoa-500"><span>Delivery Charge</span><span class="font-semibold text-cocoa-800">${cart.deliveryFee === 0 ? 'Free' : formatINR(cart.deliveryFee)}</span></div>
            <div class="flex justify-between pt-3 border-t border-beige-200 text-lg font-bold text-cocoa-900"><span>Final Bill</span><span>${formatINR(cart.total)}</span></div>
          </div>
          <a href="/checkout" class="btn-primary w-full py-4 text-sm">Proceed to Checkout (COD)</a>
          <p class="text-[11px] text-center text-cocoa-400">Cash on Delivery available • Freshly blended on order</p>
        </aside>
      `;

      container.querySelectorAll('[data-cart-qty]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await apiFetch(`/api/cart/items/${btn.getAttribute('data-cart-qty')}`, {
              method: 'PUT',
              body: { quantity: Math.max(0, Number(btn.getAttribute('data-qty'))) },
            });
            await renderCart();
          } catch (err) { showToast(err.message, 'error'); }
        });
      });

      container.querySelectorAll('[data-cart-remove]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await apiFetch(`/api/cart/items/${btn.getAttribute('data-cart-remove')}`, { method: 'DELETE' });
            showToast('Item removed from cart.');
            await renderCart();
          } catch (err) { showToast(err.message, 'error'); }
        });
      });

      document.getElementById('clear-cart-btn')?.addEventListener('click', async () => {
        try {
          await apiFetch('/api/cart', { method: 'DELETE' });
          await renderCart();
        } catch (err) { showToast(err.message, 'error'); }
      });
    } catch (err) {
      container.innerHTML = `<div class="lg:col-span-12 card-surface p-10 text-center text-sm text-cocoa-500">Could not load your cart. Please refresh the page.</div>`;
    }
  }

  renderCart();
  document.addEventListener('blendbar:cart-updated', renderCart);
})();
