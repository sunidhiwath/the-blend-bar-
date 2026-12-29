'use strict';

const env = require('../../config/env');
const { escapeHtml, escapeAttr, formatINR, formatDateTime } = require('../../utils/format');
const { renderBreadcrumbs } = require('../components');

function renderCartPage() {
  return `
  <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
    ${renderBreadcrumbs([{ name: 'Home', url: '/' }, { name: 'Shopping Cart', url: '/cart' }])}
    <div class="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div>
        <span class="eyebrow">Your Order</span>
        <h1 class="mt-2 font-display text-5xl font-semibold text-cocoa-900">Shopping Cart</h1>
      </div>
      <a href="/shop" class="text-xs font-semibold uppercase tracking-[0.14em] text-cocoa-600 hover:text-cocoa-900">← Continue Shopping</a>
    </div>

    <div id="cart-page-container" class="grid gap-8 lg:grid-cols-12">
      <div class="lg:col-span-8 card-surface p-10 text-center text-sm text-cocoa-400">
        Loading your cart...
      </div>
    </div>
  </section>`;
}

function renderCheckoutPage({ user }) {
  return `
  <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
    ${renderBreadcrumbs([{ name: 'Home', url: '/' }, { name: 'Cart', url: '/cart' }, { name: 'Checkout', url: '/checkout' }])}
    <div class="mb-10">
      <span class="eyebrow">Almost Yours</span>
      <h1 class="mt-2 font-display text-5xl font-semibold text-cocoa-900">Checkout</h1>
      <p class="mt-2 text-sm text-cocoa-500">Enter your delivery details below. Pay comfortably with Cash on Delivery when your chilled blends arrive.</p>
    </div>

    <div id="checkout-view" class="grid gap-8 lg:grid-cols-12 items-start">
      <form id="checkout-form" class="lg:col-span-7 card-surface p-6 sm:p-8 space-y-6" novalidate>
        <div>
          <h2 class="font-display text-2xl font-semibold text-cocoa-900">Delivery Details</h2>
          ${!user ? `<p class="mt-1 text-xs text-cocoa-500">Have an account? <a href="/login?next=/checkout" class="underline font-semibold text-cocoa-700">Sign in</a> to auto-fill details and save this order to your history.</p>` : ''}
        </div>

        <div id="checkout-error" class="hidden rounded-2xl border border-blush-300 bg-blush-50 px-4 py-3 text-sm text-cocoa-800"></div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label for="customerName" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Full Name *</label>
            <input type="text" id="customerName" name="customerName" required value="${escapeAttr(user ? user.full_name : '')}" placeholder="e.g. Ananya Sharma" class="input-field" />
          </div>
          <div>
            <label for="customerEmail" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Email Address *</label>
            <input type="email" id="customerEmail" name="customerEmail" required value="${escapeAttr(user ? user.email : '')}" placeholder="you@example.com" class="input-field" />
          </div>
          <div>
            <label for="customerPhone" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Contact Number *</label>
            <input type="tel" id="customerPhone" name="customerPhone" required value="${escapeAttr(user ? user.phone : '')}" placeholder="+91 98765 43210" class="input-field" />
          </div>
          <div class="sm:col-span-2">
            <label for="deliveryAddress" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Street Address &amp; Landmark *</label>
            <textarea id="deliveryAddress" name="deliveryAddress" rows="3" required placeholder="Flat / House No., Building, Street, Area" class="input-field">${escapeHtml(user ? user.address : '')}</textarea>
          </div>
          <div>
            <label for="city" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">City *</label>
            <input type="text" id="city" name="city" required value="Mumbai" class="input-field" />
          </div>
          <div>
            <label for="pincode" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Pincode *</label>
            <input type="text" id="pincode" name="pincode" required pattern="\\d{6}" maxlength="6" placeholder="400050" class="input-field" />
          </div>
          <div class="sm:col-span-2">
            <label for="notes" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Delivery Notes (Optional)</label>
            <input type="text" id="notes" name="notes" maxlength="300" placeholder="e.g. Ring bell twice, include extra napkins" class="input-field" />
          </div>
        </div>

        <div class="pt-4 border-t border-beige-200">
          <h2 class="font-display text-2xl font-semibold text-cocoa-900 mb-3">Payment Method</h2>
          <label class="flex items-start gap-4 rounded-2xl border-2 border-cocoa-600 bg-cream-100/70 p-4 cursor-pointer">
            <input type="radio" name="paymentMethod" value="COD" checked class="mt-1 h-4 w-4 accent-cocoa-700" />
            <div>
              <span class="block text-sm font-bold text-cocoa-900">Cash on Delivery (COD)</span>
              <span class="block text-xs text-cocoa-500 mt-0.5">Pay in cash upon delivery when your freshly blended order reaches your doorstep.</span>
            </div>
          </label>
        </div>

        <button type="submit" id="place-order-btn" class="btn-primary w-full py-4 text-sm">
          Place Order — Cash on Delivery
        </button>
      </form>

      <aside class="lg:col-span-5 card-surface p-6 sm:p-8 lg:sticky lg:top-28">
        <h2 class="font-display text-2xl font-semibold text-cocoa-900 mb-5">Order Summary</h2>
        <div id="checkout-summary-items" class="space-y-4 max-h-80 overflow-y-auto pr-1">
          <p class="text-sm text-cocoa-400">Loading order summary...</p>
        </div>
        <div class="mt-6 pt-5 border-t border-beige-200 space-y-2.5 text-sm">
          <div class="flex justify-between text-cocoa-500"><span>Subtotal</span><span id="checkout-subtotal">₹0</span></div>
          <div class="flex justify-between text-cocoa-500"><span>Delivery Charge</span><span id="checkout-delivery">₹0</span></div>
          <div class="flex justify-between pt-3 border-t border-beige-100 text-lg font-bold text-cocoa-900"><span>Final Bill</span><span id="checkout-total">₹0</span></div>
        </div>
        <p class="mt-4 text-[11px] text-cocoa-400">Free delivery applies automatically on orders of ₹${env.freeDeliveryThreshold} or more. Standard delivery charge is ₹${env.deliveryFee}.</p>
      </aside>
    </div>

    <!-- Order Confirmation Panel (revealed after successful order placement) -->
    <div id="order-confirmation" class="hidden mx-auto max-w-2xl card-surface p-8 sm:p-12 text-center"></div>
  </section>`;
}

function renderLoginPage({ nextUrl = '/account' }) {
  return `
  <section class="mx-auto max-w-md px-4 sm:px-6 py-16 sm:py-24">
    <div class="card-surface p-8 sm:p-10">
      <div class="text-center mb-8">
        <span class="eyebrow">Welcome Back</span>
        <h1 class="mt-2 font-display text-4xl font-semibold text-cocoa-900">Sign In</h1>
        <p class="mt-2 text-sm text-cocoa-500">Access your profile, saved address, and order history.</p>
      </div>
      <div id="auth-error" class="hidden mb-5 rounded-2xl border border-blush-300 bg-blush-50 px-4 py-3 text-xs text-cocoa-800"></div>
      <form id="login-form" data-next="${escapeAttr(nextUrl)}" class="space-y-4" novalidate>
        <div>
          <label for="login-email" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Email Address</label>
          <input type="email" id="login-email" name="email" required autocomplete="email" placeholder="you@example.com" class="input-field" />
        </div>
        <div>
          <label for="login-password" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Password</label>
          <input type="password" id="login-password" name="password" required autocomplete="current-password" placeholder="Enter your password" class="input-field" />
        </div>
        <button type="submit" id="login-submit" class="btn-primary w-full py-3.5 mt-2">Sign In</button>
      </form>
      <p class="mt-6 text-center text-xs text-cocoa-500">
        New to The Blend Bar? <a href="/register" class="font-semibold text-cocoa-800 underline underline-offset-2">Create an account</a>
      </p>
    </div>
  </section>`;
}

function renderRegisterPage() {
  return `
  <section class="mx-auto max-w-lg px-4 sm:px-6 py-14 sm:py-20">
    <div class="card-surface p-8 sm:p-10">
      <div class="text-center mb-8">
        <span class="eyebrow">Join The Blend Bar</span>
        <h1 class="mt-2 font-display text-4xl font-semibold text-cocoa-900">Create Your Account</h1>
        <p class="mt-2 text-sm text-cocoa-500">Save your delivery address, track orders, and enjoy effortless checkout.</p>
      </div>
      <div id="auth-error" class="hidden mb-5 rounded-2xl border border-blush-300 bg-blush-50 px-4 py-3 text-xs text-cocoa-800"></div>
      <form id="register-form" class="space-y-4" novalidate>
        <div>
          <label for="reg-name" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Full Name *</label>
          <input type="text" id="reg-name" name="fullName" required autocomplete="name" placeholder="Ananya Sharma" class="input-field" />
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="reg-email" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Email Address *</label>
            <input type="email" id="reg-email" name="email" required autocomplete="email" placeholder="you@example.com" class="input-field" />
          </div>
          <div>
            <label for="reg-phone" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Contact Number *</label>
            <input type="tel" id="reg-phone" name="phone" required autocomplete="tel" placeholder="+91 98765 43210" class="input-field" />
          </div>
        </div>
        <div>
          <label for="reg-address" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Delivery Address *</label>
          <textarea id="reg-address" name="address" rows="2" required autocomplete="street-address" placeholder="Flat / House No., Street, Landmark, City" class="input-field"></textarea>
        </div>
        <div>
          <label for="reg-password" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Password *</label>
          <input type="password" id="reg-password" name="password" required minlength="8" autocomplete="new-password" placeholder="At least 8 characters with letters & numbers" class="input-field" />
          <p class="mt-1 text-[11px] text-cocoa-400">Minimum 8 characters, including at least one letter and one number.</p>
        </div>
        <button type="submit" id="register-submit" class="btn-primary w-full py-3.5 mt-2">Create Account</button>
      </form>
      <p class="mt-6 text-center text-xs text-cocoa-500">
        Already have an account? <a href="/login" class="font-semibold text-cocoa-800 underline underline-offset-2">Sign in</a>
      </p>
    </div>
  </section>`;
}

function renderAccountPage({ user }) {
  return `
  <section class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
    ${renderBreadcrumbs([{ name: 'Home', url: '/' }, { name: 'My Account', url: '/account' }])}
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
      <div>
        <span class="eyebrow">Member Profile</span>
        <h1 class="mt-2 font-display text-5xl font-semibold text-cocoa-900">Hello, ${escapeHtml((user.full_name || '').split(' ')[0])}</h1>
        <p class="mt-1 text-sm text-cocoa-500">${escapeHtml(user.email)}</p>
      </div>
      <div class="flex gap-3">
        <a href="/orders" class="btn-secondary py-2.5 text-xs">My Orders</a>
        <button type="button" id="logout-btn" class="btn-soft py-2.5 text-xs">Log Out</button>
      </div>
    </div>

    <div class="grid gap-8 lg:grid-cols-12">
      <div class="lg:col-span-7 card-surface p-6 sm:p-8">
        <h2 class="font-display text-2xl font-semibold text-cocoa-900 mb-5">Personal Details &amp; Delivery Address</h2>
        <div id="profile-feedback" class="hidden mb-4 rounded-2xl px-4 py-3 text-xs"></div>
        <form id="profile-form" class="space-y-4">
          <div>
            <label for="prof-name" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Full Name</label>
            <input type="text" id="prof-name" name="fullName" required value="${escapeAttr(user.full_name)}" class="input-field" />
          </div>
          <div>
            <label for="prof-email" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Email Address</label>
            <input type="email" id="prof-email" value="${escapeAttr(user.email)}" disabled class="input-field bg-cream-100 text-cocoa-400 cursor-not-allowed" />
          </div>
          <div>
            <label for="prof-phone" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Contact Number</label>
            <input type="tel" id="prof-phone" name="phone" required value="${escapeAttr(user.phone)}" class="input-field" />
          </div>
          <div>
            <label for="prof-address" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Default Delivery Address</label>
            <textarea id="prof-address" name="address" rows="3" required class="input-field">${escapeHtml(user.address)}</textarea>
          </div>
          <button type="submit" class="btn-primary py-3 px-7">Save Changes</button>
        </form>
      </div>

      <aside class="lg:col-span-5 space-y-5">
        <div class="card-surface p-6 bg-cream-100/70">
          <h3 class="font-display text-2xl font-semibold text-cocoa-900">Quick Shortcuts</h3>
          <ul class="mt-4 space-y-2.5 text-sm">
            <li><a href="/orders" class="flex items-center justify-between rounded-2xl bg-white border border-beige-200 px-4 py-3 hover:border-cocoa-300 transition-colors"><span>View Order History</span><span>→</span></a></li>
            <li><a href="/cart" class="flex items-center justify-between rounded-2xl bg-white border border-beige-200 px-4 py-3 hover:border-cocoa-300 transition-colors"><span>Open Shopping Cart</span><span>→</span></a></li>
            <li><a href="/shop" class="flex items-center justify-between rounded-2xl bg-white border border-beige-200 px-4 py-3 hover:border-cocoa-300 transition-colors"><span>Browse New Blends</span><span>→</span></a></li>
          </ul>
        </div>
        <div class="card-surface p-6 text-xs text-cocoa-500 leading-relaxed">
          <p class="font-semibold text-cocoa-800 mb-1">Privacy &amp; Your Data</p>
          <p>Your personal information is stored securely and used solely to fulfill orders and support your account. Read our <a href="/privacy-policy" class="underline text-cocoa-700">Privacy Policy</a> or email <a href="mailto:${escapeAttr(env.brand.email)}" class="underline text-cocoa-700">${escapeHtml(env.brand.email)}</a> to request data export or deletion.</p>
        </div>
      </aside>
    </div>
  </section>`;
}

function statusPillClass(status) {
  switch (status) {
    case 'Delivered': return 'bg-sage-100 text-sage-500';
    case 'Out for Delivery': return 'bg-honey-100 text-cocoa-800';
    case 'Preparing':
    case 'Confirmed': return 'bg-cream-200 text-cocoa-700';
    case 'Cancelled': return 'bg-blush-100 text-cocoa-700';
    default: return 'bg-beige-100 text-cocoa-700';
  }
}

function renderOrdersPage({ orders }) {
  const ordersHtml = orders.length
    ? orders.map((order) => `
      <article class="card-surface p-6 sm:p-7">
        <div class="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-beige-100">
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-cocoa-400">Order #${escapeHtml(order.order_number)}</p>
            <p class="mt-1 text-xs text-cocoa-500">${escapeHtml(formatDateTime(order.created_at))}</p>
          </div>
          <div class="flex items-center gap-3">
            <span class="badge-pill ${statusPillClass(order.status)}">${escapeHtml(order.status)}</span>
            <span class="text-lg font-bold text-cocoa-900">${formatINR(order.total)}</span>
          </div>
        </div>
        <div class="mt-4 divide-y divide-beige-100">
          ${(order.items || []).map((item) => `
            <div class="py-3 flex items-center justify-between gap-4">
              <div class="flex items-center gap-3 min-w-0">
                <img src="${escapeAttr(item.product_image || '/images/milkshake-chocolate.jpg')}" alt="${escapeAttr(item.product_name)}" class="h-12 w-12 rounded-xl object-cover bg-cream-100 shrink-0" />
                <div class="min-w-0">
                  <p class="text-sm font-semibold text-cocoa-900 truncate">${escapeHtml(item.product_name)}</p>
                  <p class="text-xs text-cocoa-400">${item.quantity} × ${formatINR(item.unit_price)}</p>
                </div>
              </div>
              <span class="text-sm font-semibold text-cocoa-800 shrink-0">${formatINR(item.line_total)}</span>
            </div>
          `).join('')}
        </div>
        <div class="mt-4 pt-4 border-t border-beige-100 flex flex-wrap justify-between gap-3 text-xs text-cocoa-500">
          <span>Delivering to: <strong class="text-cocoa-700">${escapeHtml(order.delivery_address)}, ${escapeHtml(order.city)} - ${escapeHtml(order.pincode)}</strong></span>
          <span>Payment: <strong class="text-cocoa-700">Cash on Delivery</strong> • Delivery: ${order.delivery_fee === 0 ? 'Free' : formatINR(order.delivery_fee)}</span>
        </div>
      </article>
    `).join('')
    : `<div class="card-surface p-12 text-center">
        <p class="font-display text-3xl text-cocoa-900">No orders placed yet</p>
        <p class="mt-2 text-sm text-cocoa-500">Explore our handcrafted milkshakes, smoothies, and artisan ice creams to place your first order.</p>
        <a href="/shop" class="btn-primary mt-6">Explore Menu</a>
      </div>`;

  return `
  <section class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
    ${renderBreadcrumbs([{ name: 'Home', url: '/' }, { name: 'My Account', url: '/account' }, { name: 'My Orders', url: '/orders' }])}
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
      <div>
        <span class="eyebrow">Order History</span>
        <h1 class="mt-2 font-display text-5xl font-semibold text-cocoa-900">My Orders</h1>
      </div>
      <a href="/shop" class="btn-primary py-2.5 text-xs">Order Again</a>
    </div>
    <div class="space-y-5">
      ${ordersHtml}
    </div>
  </section>`;
}

module.exports = {
  renderCartPage,
  renderCheckoutPage,
  renderLoginPage,
  renderRegisterPage,
  renderAccountPage,
  renderOrdersPage,
};
