'use strict';

const { escapeHtml } = require('../../utils/format');

function renderAdminPage({ admin }) {
  if (!admin) {
    return `
    <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-cream-100 via-cream-50 to-beige-100 px-4 py-12">
      <div class="w-full max-w-md card-surface p-8 sm:p-10">
        <div class="text-center mb-8">
          <a href="/" class="inline-block mb-4">
            <img src="/images/logo.svg" alt="The Blend Bar" class="h-12 w-auto mx-auto" />
          </a>
          <span class="eyebrow">Restricted Portal</span>
          <h1 class="mt-1 font-display text-4xl font-semibold text-cocoa-900">Admin Sign In</h1>
          <p class="mt-1.5 text-xs text-cocoa-500">Manage products, categories, orders, customers, and blog content.</p>
        </div>
        <div id="admin-login-error" class="hidden mb-4 rounded-2xl border border-blush-300 bg-blush-50 px-4 py-3 text-xs text-cocoa-800"></div>
        <form id="admin-login-form" class="space-y-4">
          <div>
            <label for="admin-email" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Admin Email</label>
            <input type="email" id="admin-email" name="email" required autocomplete="username" placeholder="Enter admin email" class="input-field" />
          </div>
          <div>
            <label for="admin-password" class="block text-xs font-semibold uppercase tracking-wider text-cocoa-600 mb-1.5">Password</label>
            <input type="password" id="admin-password" name="password" required autocomplete="current-password" placeholder="Enter password" class="input-field" />
          </div>
          <button type="submit" id="admin-login-btn" class="btn-primary w-full py-3.5 mt-2">Sign In to Dashboard</button>
        </form>
        <p class="mt-6 text-center text-xs text-cocoa-400">
          <a href="/" class="hover:text-cocoa-700 underline underline-offset-2">← Return to Storefront</a>
        </p>
      </div>
    </div>`;
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'orders', label: 'Orders' },
    { id: 'products', label: 'Products' },
    { id: 'categories', label: 'Categories' },
    { id: 'blogs', label: 'Blog Posts' },
    { id: 'users', label: 'Customers' },
    { id: 'messages', label: 'Messages' },
    { id: 'subscribers', label: 'Subscribers' },
  ];

  return `
  <div id="admin-app" class="min-h-screen flex flex-col lg:flex-row bg-cream-100/60">
    <!-- Sidebar -->
    <aside class="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-beige-200 bg-white flex flex-col">
      <div class="p-5 flex items-center justify-between lg:block border-b border-beige-100">
        <a href="/" class="inline-block">
          <img src="/images/logo.svg" alt="The Blend Bar" class="h-10 w-auto" />
        </a>
        <span class="badge-pill bg-cream-200 text-cocoa-700 lg:mt-2">Admin Console</span>
      </div>
      <nav id="admin-nav" aria-label="Admin sections" class="flex lg:flex-col gap-1 p-3 overflow-x-auto lg:overflow-visible flex-1">
        ${tabs.map((t, i) => `
          <button type="button" data-admin-tab="${t.id}" class="shrink-0 text-left rounded-2xl px-4 py-2.5 text-sm font-medium transition-all ${
            i === 0 ? 'bg-cocoa-700 text-cream-50 shadow-sm' : 'text-cocoa-600 hover:bg-cream-100'
          }">${t.label}</button>
        `).join('')}
      </nav>
      <div class="p-4 border-t border-beige-100 flex lg:flex-col gap-2">
        <a href="/" class="btn-secondary py-2 text-xs text-center">View Storefront</a>
        <button type="button" id="admin-logout-btn" class="btn-soft py-2 text-xs">Sign Out</button>
      </div>
    </aside>

    <!-- Main Content -->
    <div class="flex-1 min-w-0 p-5 sm:p-8 lg:p-10">
      <div class="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 id="admin-view-title" class="font-display text-4xl font-semibold text-cocoa-900">Dashboard Overview</h1>
          <p class="text-xs text-cocoa-500 mt-1">Signed in as <strong id="admin-display-email">${escapeHtml(admin.email)}</strong></p>
        </div>
        <div id="admin-header-action"></div>
      </div>

      <div id="admin-panel" class="space-y-6">
        <div class="card-surface p-10 text-center text-sm text-cocoa-400">Loading dashboard data...</div>
      </div>
    </div>
  </div>

  <!-- Admin Modal -->
  <div id="admin-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-cocoa-900/50 p-4 backdrop-blur-sm">
    <div class="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-beige-200 bg-cream-50 p-6 sm:p-8 shadow-2xl">
      <div class="flex items-center justify-between gap-4 mb-5 pb-4 border-b border-beige-200">
        <h2 id="admin-modal-title" class="font-display text-3xl font-semibold text-cocoa-900">Edit</h2>
        <button type="button" id="admin-modal-close" class="h-9 w-9 rounded-full border border-beige-200 bg-white text-cocoa-600 hover:bg-cream-200">×</button>
      </div>
      <div id="admin-modal-body"></div>
    </div>
  </div>`;
}

module.exports = { renderAdminPage };
