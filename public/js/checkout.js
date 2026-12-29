/* The Blend Bar — Checkout & Order Confirmation */
(function () {
  'use strict';
  const { apiFetch, formatINR, escapeHtml, showToast, updateCartBadge } = window.BlendBar;
  const form = document.getElementById('checkout-form');
  const view = document.getElementById('checkout-view');
  const confirmation = document.getElementById('order-confirmation');
  const errorBox = document.getElementById('checkout-error');
  const summaryItems = document.getElementById('checkout-summary-items');
  if (!form || !summaryItems) return;

  async function loadSummary() {
    try {
      const cart = await apiFetch('/api/cart');
      updateCartBadge(cart.itemCount);
      if (!cart.items.length) {
        view.innerHTML = `
          <div class="lg:col-span-12 card-surface p-12 text-center space-y-4">
            <h2 class="font-display text-4xl font-semibold text-cocoa-900">Your cart is empty</h2>
            <p class="text-sm text-cocoa-500">Please add at least one product before proceeding to checkout.</p>
            <a href="/shop" class="btn-primary mt-2">Explore Menu</a>
          </div>`;
        return;
      }
      summaryItems.innerHTML = cart.items.map((item) => `
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" class="h-14 w-14 rounded-xl object-cover bg-cream-100 shrink-0" />
            <div class="min-w-0">
              <p class="text-sm font-semibold text-cocoa-900 truncate">${escapeHtml(item.name)}</p>
              <p class="text-xs text-cocoa-400">Qty ${item.quantity} × ${formatINR(item.price)}</p>
            </div>
          </div>
          <span class="text-sm font-semibold text-cocoa-900 shrink-0">${formatINR(item.lineTotal)}</span>
        </div>
      `).join('');
      document.getElementById('checkout-subtotal').textContent = formatINR(cart.subtotal);
      document.getElementById('checkout-delivery').textContent = cart.deliveryFee === 0 ? 'Free' : formatINR(cart.deliveryFee);
      document.getElementById('checkout-total').textContent = formatINR(cart.total);
    } catch {
      summaryItems.innerHTML = '<p class="text-xs text-cocoa-500">Could not load summary.</p>';
    }
  }

  loadSummary();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.add('hidden');
    const btn = document.getElementById('place-order-btn');

    const payload = {
      customerName: form.customerName.value.trim(),
      customerEmail: form.customerEmail.value.trim(),
      customerPhone: form.customerPhone.value.trim(),
      deliveryAddress: form.deliveryAddress.value.trim(),
      city: form.city.value.trim(),
      pincode: form.pincode.value.trim(),
      notes: form.notes.value.trim(),
      paymentMethod: 'COD',
    };

    if (payload.customerName.length < 2) {
      errorBox.textContent = 'Please enter your full name.';
      errorBox.classList.remove('hidden'); return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.customerEmail)) {
      errorBox.textContent = 'Please enter a valid email address.';
      errorBox.classList.remove('hidden'); return;
    }
    if (!/^[+]?[\d\s()-]{8,18}$/.test(payload.customerPhone)) {
      errorBox.textContent = 'Please enter a valid contact number.';
      errorBox.classList.remove('hidden'); return;
    }
    if (payload.deliveryAddress.length < 8) {
      errorBox.textContent = 'Please enter your complete street address and landmark.';
      errorBox.classList.remove('hidden'); return;
    }
    if (!/^\d{6}$/.test(payload.pincode)) {
      errorBox.textContent = 'Please enter a valid 6-digit pincode.';
      errorBox.classList.remove('hidden'); return;
    }

    btn.disabled = true;
    btn.textContent = 'Placing your order...';
    try {
      const res = await apiFetch('/api/orders', { method: 'POST', body: payload });
      const o = res.order;
      updateCartBadge(0);
      view.classList.add('hidden');
      confirmation.classList.remove('hidden');
      confirmation.innerHTML = `
        <div class="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-sage-100 text-sage-500">
          <svg class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5"/></svg>
        </div>
        <span class="eyebrow">Order Confirmed</span>
        <h2 class="mt-2 font-display text-4xl sm:text-5xl font-semibold text-cocoa-900">Thank You, ${escapeHtml(o.customerName)}!</h2>
        <p class="mt-3 text-sm text-cocoa-500">Your blends are queued for fresh preparation. Please keep <strong>${formatINR(o.total)}</strong> ready for Cash on Delivery.</p>
        <div class="mt-6 rounded-2xl bg-cream-100 border border-beige-200 p-5 text-left text-sm space-y-2">
          <div class="flex justify-between"><span class="text-cocoa-500">Order Number</span><strong class="text-cocoa-900">${escapeHtml(o.orderNumber)}</strong></div>
          <div class="flex justify-between"><span class="text-cocoa-500">Status</span><span class="badge-pill bg-honey-100 text-cocoa-800">${escapeHtml(o.status)}</span></div>
          <div class="flex justify-between"><span class="text-cocoa-500">Payment Method</span><strong>Cash on Delivery</strong></div>
          <div class="flex justify-between"><span class="text-cocoa-500">Delivering To</span><span class="text-right max-w-xs text-cocoa-800">${escapeHtml(o.deliveryAddress)}, ${escapeHtml(o.city)} - ${escapeHtml(o.pincode)}</span></div>
          <div class="pt-3 mt-2 border-t border-beige-200 flex justify-between font-bold text-base"><span>Final Bill</span><span>${formatINR(o.total)}</span></div>
        </div>
        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <a href="/orders" class="btn-primary">View My Orders</a>
          <a href="/shop" class="btn-secondary">Continue Shopping</a>
        </div>
      `;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('Order placed successfully!');
    } catch (err) {
      errorBox.textContent = err.message;
      errorBox.classList.remove('hidden');
      btn.disabled = false;
      btn.textContent = 'Place Order — Cash on Delivery';
    }
  });
})();
