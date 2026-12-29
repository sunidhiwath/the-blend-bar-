/* The Blend Bar — Global Storefront JS */
(function () {
  'use strict';

  function formatINR(amount) {
    const num = Number(amount) || 0;
    return '₹' + num.toLocaleString('en-IN', {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    });
  }

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `pointer-events-auto flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-medium shadow-lift transition-all duration-300 translate-y-2 opacity-0 ${
      type === 'error'
        ? 'border-blush-300 bg-blush-50 text-cocoa-900'
        : 'border-beige-200 bg-cocoa-800 text-cream-50'
    }`;
    toast.innerHTML = `<span class="flex-1">${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    requestAnimationFrame(() => {
      toast.classList.remove('translate-y-2', 'opacity-0');
    });
    setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  async function apiFetch(url, options = {}) {
    const opts = {
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json', ...(options.headers || {}) },
      ...options,
    };
    if (opts.body && typeof opts.body === 'object' && !(opts.body instanceof FormData)) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch(url, opts);
    let data = {};
    try { data = await res.json(); } catch { /* ignore empty */ }
    if (!res.ok) {
      const err = new Error(data.error || data.message || 'Request failed.');
      err.status = res.status;
      err.fieldErrors = data.fieldErrors || {};
      throw err;
    }
    return data;
  }

  // Expose tiny helper namespace for page scripts
  window.BlendBar = { formatINR, escapeHtml, showToast, apiFetch, updateCartBadge, refreshCartDrawer, openCartDrawer };

  // Header subtle shadow on scroll
  const header = document.getElementById('site-header');
  if (header) {
    window.addEventListener('scroll', () => {
      header.classList.toggle('shadow-card', window.scrollY > 24);
    }, { passive: true });
  }

  // Mobile Menu Toggle
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  if (mobileToggle && mobileMenu) {
    mobileToggle.addEventListener('click', () => {
      const expanded = mobileToggle.getAttribute('aria-expanded') === 'true';
      mobileToggle.setAttribute('aria-expanded', String(!expanded));
      mobileMenu.classList.toggle('hidden');
    });
  }

  // Scroll Reveal Animations (IntersectionObserver)
  const reveals = document.querySelectorAll('.reveal');
  if (reveals.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      }
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // Cart Badge & Drawer
  function updateCartBadge(count) {
    const badge = document.getElementById('nav-cart-count');
    if (badge) badge.textContent = String(Math.max(0, Number(count) || 0));
  }

  const drawer = document.getElementById('cart-drawer');
  const backdrop = document.getElementById('cart-drawer-backdrop');
  const drawerToggle = document.getElementById('cart-drawer-toggle');
  const drawerClose = document.getElementById('cart-drawer-close');

  function openCartDrawer() {
    if (!drawer || !backdrop) return;
    backdrop.classList.remove('hidden');
    drawer.classList.remove('translate-x-full');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    refreshCartDrawer();
  }

  function closeCartDrawer() {
    if (!drawer || !backdrop) return;
    backdrop.classList.add('hidden');
    drawer.classList.add('translate-x-full');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (drawerToggle) drawerToggle.addEventListener('click', openCartDrawer);
  if (drawerClose) drawerClose.addEventListener('click', closeCartDrawer);
  if (backdrop) backdrop.addEventListener('click', closeCartDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeCartDrawer();
      closeCookieModal();
    }
  });

  async function refreshCartDrawer() {
    const itemsEl = document.getElementById('cart-drawer-items');
    if (!itemsEl) return;
    try {
      const cart = await apiFetch('/api/cart');
      updateCartBadge(cart.itemCount);

      const banner = document.getElementById('cart-drawer-free-banner');
      if (banner) {
        if (cart.subtotal > 0 && cart.remainingForFree > 0) {
          banner.textContent = `Add ${formatINR(cart.remainingForFree)} more to unlock free chilled delivery!`;
          banner.classList.remove('hidden');
        } else if (cart.subtotal >= cart.freeDeliveryThreshold) {
          banner.textContent = 'You unlocked free chilled delivery!';
          banner.classList.remove('hidden');
        } else {
          banner.classList.add('hidden');
        }
      }

      document.getElementById('drawer-subtotal').textContent = formatINR(cart.subtotal);
      document.getElementById('drawer-delivery').textContent = cart.deliveryFee === 0 && cart.subtotal > 0 ? 'Free' : formatINR(cart.deliveryFee);
      document.getElementById('drawer-total').textContent = formatINR(cart.total);

      if (!cart.items.length) {
        itemsEl.innerHTML = `
          <div class="py-16 text-center space-y-3">
            <p class="font-display text-2xl text-cocoa-800">Your bag is empty</p>
            <p class="text-xs text-cocoa-400">Discover our handcrafted milkshakes, smoothies, and ice creams.</p>
            <a href="/shop" class="btn-primary py-2.5 text-xs mt-2">Explore Menu</a>
          </div>`;
        return;
      }

      itemsEl.innerHTML = cart.items.map((item) => `
        <div class="flex gap-3.5 rounded-2xl border border-beige-200/80 bg-white p-3">
          <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" class="h-16 w-16 rounded-xl object-cover bg-cream-100 shrink-0" />
          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-2">
              <a href="/product/${escapeHtml(item.slug)}" class="text-sm font-semibold text-cocoa-900 leading-tight line-clamp-1 hover:underline">${escapeHtml(item.name)}</a>
              <button type="button" data-drawer-remove="${item.id}" aria-label="Remove ${escapeHtml(item.name)}" class="text-cocoa-300 hover:text-cocoa-700 text-base leading-none">×</button>
            </div>
            <p class="text-xs text-cocoa-400 mt-0.5">${formatINR(item.price)} each</p>
            <div class="mt-2 flex items-center justify-between">
              <div class="inline-flex items-center rounded-full border border-beige-200 bg-cream-50">
                <button type="button" data-drawer-qty="${item.id}" data-qty="${item.quantity - 1}" class="px-2.5 py-0.5 text-xs font-bold text-cocoa-700 hover:bg-cream-200 rounded-l-full">−</button>
                <span class="px-2.5 text-xs font-semibold text-cocoa-900">${item.quantity}</span>
                <button type="button" data-drawer-qty="${item.id}" data-qty="${item.quantity + 1}" class="px-2.5 py-0.5 text-xs font-bold text-cocoa-700 hover:bg-cream-200 rounded-r-full">+</button>
              </div>
              <span class="text-xs font-bold text-cocoa-900">${formatINR(item.lineTotal)}</span>
            </div>
          </div>
        </div>
      `).join('');

      itemsEl.querySelectorAll('[data-drawer-qty]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-drawer-qty');
          const qty = Number(btn.getAttribute('data-qty'));
          try {
            await apiFetch(`/api/cart/items/${id}`, { method: 'PUT', body: { quantity: Math.max(0, qty) } });
            await refreshCartDrawer();
            document.dispatchEvent(new CustomEvent('blendbar:cart-updated'));
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      itemsEl.querySelectorAll('[data-drawer-remove]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-drawer-remove');
          try {
            await apiFetch(`/api/cart/items/${id}`, { method: 'DELETE' });
            await refreshCartDrawer();
            document.dispatchEvent(new CustomEvent('blendbar:cart-updated'));
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    } catch (err) {
      itemsEl.innerHTML = `<p class="py-10 text-center text-xs text-cocoa-500">Could not load cart.</p>`;
    }
  }

  // Global Add-to-Cart button delegation
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-add-to-cart]');
    if (!btn) return;
    const productId = Number(btn.getAttribute('data-add-to-cart'));
    const origHtml = btn.innerHTML;
    btn.disabled = true;
    try {
      const res = await apiFetch('/api/cart/items', {
        method: 'POST',
        body: { productId, quantity: 1 },
      });
      updateCartBadge(res.itemCount);
      showToast(res.message || 'Added to your bag!');
      document.dispatchEvent(new CustomEvent('blendbar:cart-updated'));
      btn.textContent = 'Added ✓';
      setTimeout(() => { btn.innerHTML = origHtml; btn.disabled = false; }, 1100);
    } catch (err) {
      showToast(err.message, 'error');
      btn.innerHTML = origHtml;
      btn.disabled = false;
    }
  });

  // Newsletter forms
  document.querySelectorAll('[data-newsletter-form]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = form.querySelector('input[name="email"]');
      const btn = form.querySelector('button[type="submit"]');
      if (!input || !input.value.trim()) return;
      btn.disabled = true;
      try {
        const res = await apiFetch('/api/newsletter', {
          method: 'POST',
          body: { email: input.value.trim(), source: 'homepage' },
        });
        showToast(res.message);
        form.reset();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
  });

  // Cookie Consent Banner & Modal
  const cookieBanner = document.getElementById('cookie-banner');
  const cookieModal = document.getElementById('cookie-modal');
  const cookieForm = document.getElementById('cookie-pref-form');

  function getSavedConsentCookie() {
    const match = document.cookie.match(/(?:^|;\s*)tbb_consent=([^;]+)/);
    if (!match) return null;
    try { return JSON.parse(decodeURIComponent(match[1])); } catch { return null; }
  }

  function applyConsent(prefs) {
    window.BlendBarConsent = prefs;
    // Non-essential scripts would only initialize conditionally here when consented.
    document.dispatchEvent(new CustomEvent('blendbar:consent-updated', { detail: prefs }));
  }

  function openCookieModal() {
    if (!cookieModal) return;
    const current = getSavedConsentCookie() || { functional: true, analytics: false, marketing: false };
    const f = document.getElementById('pref-functional');
    const a = document.getElementById('pref-analytics');
    const m = document.getElementById('pref-marketing');
    if (f) f.checked = Boolean(current.functional);
    if (a) a.checked = Boolean(current.analytics);
    if (m) m.checked = Boolean(current.marketing);
    cookieModal.classList.remove('hidden');
    cookieModal.classList.add('flex');
  }

  function closeCookieModal() {
    if (!cookieModal) return;
    cookieModal.classList.add('hidden');
    cookieModal.classList.remove('flex');
  }

  async function saveConsent(prefs) {
    try {
      const res = await apiFetch('/api/cookie-preferences', {
        method: 'POST',
        body: { essential: true, ...prefs },
      });
      applyConsent(res.preferences);
      if (cookieBanner) cookieBanner.classList.add('hidden');
      closeCookieModal();
      showToast('Cookie preferences saved.');
    } catch (err) {
      showToast('Could not save cookie preferences.', 'error');
    }
  }

  if (cookieBanner) {
    const saved = getSavedConsentCookie();
    if (!saved) {
      cookieBanner.classList.remove('hidden');
    } else {
      applyConsent(saved);
    }

    document.getElementById('cookie-accept-btn')?.addEventListener('click', () => {
      saveConsent({ functional: true, analytics: true, marketing: true });
    });
    document.getElementById('cookie-reject-btn')?.addEventListener('click', () => {
      saveConsent({ functional: false, analytics: false, marketing: false });
    });
    document.getElementById('cookie-manage-btn')?.addEventListener('click', openCookieModal);
    document.getElementById('cookie-modal-reject')?.addEventListener('click', () => {
      saveConsent({ functional: false, analytics: false, marketing: false });
    });
    document.getElementById('cookie-modal-close')?.addEventListener('click', closeCookieModal);
    document.getElementById('footer-cookie-settings')?.addEventListener('click', openCookieModal);

    if (cookieForm) {
      cookieForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveConsent({
          functional: Boolean(document.getElementById('pref-functional')?.checked),
          analytics: Boolean(document.getElementById('pref-analytics')?.checked),
          marketing: Boolean(document.getElementById('pref-marketing')?.checked),
        });
      });
    }
  }
})();
