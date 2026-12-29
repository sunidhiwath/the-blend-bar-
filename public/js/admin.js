/* The Blend Bar — Complete Admin Dashboard Controller */
(function () {
  'use strict';
  const { apiFetch, formatINR, escapeHtml, showToast } = window.BlendBar;

  // --- ADMIN LOGIN VIEW ---
  const loginForm = document.getElementById('admin-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('admin-login-error');
      const btn = document.getElementById('admin-login-btn');
      errEl.classList.add('hidden');
      btn.disabled = true;
      btn.textContent = 'Verifying...';
      try {
        await apiFetch('/api/admin/login', {
          method: 'POST',
          body: {
            email: loginForm.email.value.trim(),
            password: loginForm.password.value,
          },
        });
        window.location.reload();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
        btn.disabled = false;
        btn.textContent = 'Sign In to Dashboard';
      }
    });
    return;
  }

  // --- ADMIN DASHBOARD VIEW ---
  const app = document.getElementById('admin-app');
  if (!app) return;

  const panel = document.getElementById('admin-panel');
  const titleEl = document.getElementById('admin-view-title');
  const actionEl = document.getElementById('admin-header-action');
  const modal = document.getElementById('admin-modal');
  const modalTitle = document.getElementById('admin-modal-title');
  const modalBody = document.getElementById('admin-modal-body');

  let cachedCategories = [];
  let currentTab = 'overview';

  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeModal() {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    modalBody.innerHTML = '';
  }

  document.getElementById('admin-modal-close')?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  document.getElementById('admin-logout-btn')?.addEventListener('click', async () => {
    await apiFetch('/api/admin/logout', { method: 'POST' });
    window.location.reload();
  });

  function setActiveNav(tab) {
    currentTab = tab;
    document.querySelectorAll('[data-admin-tab]').forEach((b) => {
      const active = b.getAttribute('data-admin-tab') === tab;
      b.className = `shrink-0 text-left rounded-2xl px-4 py-2.5 text-sm font-medium transition-all ${
        active ? 'bg-cocoa-700 text-cream-50 shadow-sm' : 'text-cocoa-600 hover:bg-cream-100'
      }`;
    });
  }

  function statusClass(status) {
    const map = {
      Delivered: 'bg-sage-100 text-sage-500',
      'Out for Delivery': 'bg-honey-100 text-cocoa-800',
      Preparing: 'bg-cream-200 text-cocoa-700',
      Confirmed: 'bg-cream-200 text-cocoa-700',
      Cancelled: 'bg-blush-100 text-cocoa-700',
      Pending: 'bg-beige-100 text-cocoa-700',
    };
    return map[status] || 'bg-beige-100 text-cocoa-700';
  }

  function formatDate(str) {
    if (!str) return '';
    const d = new Date(str);
    return Number.isNaN(d.getTime()) ? str : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  async function ensureCategories() {
    const res = await apiFetch('/api/admin/categories');
    cachedCategories = res.categories || [];
    return cachedCategories;
  }

  async function uploadFileHelper(fileInput, targetUrlInput) {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await apiFetch('/api/admin/upload', { method: 'POST', body: fd });
      targetUrlInput.value = res.url;
      showToast('Image uploaded!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // --- TAB: OVERVIEW ---
  async function loadOverview() {
    titleEl.textContent = 'Dashboard Overview';
    actionEl.innerHTML = `<button type="button" id="refresh-overview" class="btn-secondary py-2 px-5 text-xs">Refresh Stats</button>`;
    document.getElementById('refresh-overview')?.addEventListener('click', loadOverview);
    const data = await apiFetch('/api/admin/stats');
    const s = data.stats;

    const statCards = [
      { label: 'Total Revenue', value: formatINR(s.totalRevenue), sub: `Delivered: ${formatINR(s.deliveredRevenue)}`, bg: 'bg-white' },
      { label: 'Total Orders', value: s.totalOrders, sub: `${s.pendingOrders} active / ${s.deliveredOrders} delivered`, bg: 'bg-white' },
      { label: 'Registered Users', value: s.totalUsers, sub: `${s.totalSubscribers} newsletter subscribers`, bg: 'bg-white' },
      { label: 'Catalog & Journal', value: `${s.totalProducts} Items`, sub: `${s.totalCategories} categories • ${s.totalBlogs} blogs`, bg: 'bg-white' },
    ];

    const maxRev = Math.max(1, ...(data.statusBreakdown || []).map((x) => Number(x.revenue) || 0));
    const breakdownHtml = (data.statusBreakdown || []).length
      ? data.statusBreakdown.map((b) => `
          <div class="space-y-1">
            <div class="flex justify-between text-xs">
              <span class="font-medium text-cocoa-700">${escapeHtml(b.status)} (${b.count})</span>
              <span class="font-semibold text-cocoa-900">${formatINR(b.revenue)}</span>
            </div>
            <div class="h-2 rounded-full bg-cream-200 overflow-hidden">
              <div class="h-full rounded-full bg-cocoa-600" style="width:${Math.max(4, Math.round((Number(b.revenue) / maxRev) * 100))}%"></div>
            </div>
          </div>`).join('')
      : '<p class="text-xs text-cocoa-400">No orders placed yet. Status revenue breakdown will appear here.</p>';

    const recentHtml = (data.recentOrders || []).length
      ? data.recentOrders.map((o) => `
          <tr class="border-b border-beige-100 last:border-b-0 text-sm">
            <td class="py-3 pr-3 font-semibold text-cocoa-900">${escapeHtml(o.order_number)}</td>
            <td class="py-3 pr-3 text-cocoa-600">${escapeHtml(o.customer_name)}</td>
            <td class="py-3 pr-3"><span class="badge-pill ${statusClass(o.status)}">${escapeHtml(o.status)}</span></td>
            <td class="py-3 text-right font-semibold text-cocoa-900">${formatINR(o.total)}</td>
          </tr>`).join('')
      : '<tr><td colspan="4" class="py-6 text-center text-xs text-cocoa-400">No orders yet.</td></tr>';

    const topHtml = (data.topProducts || []).length
      ? data.topProducts.map((p) => `
          <div class="flex items-center justify-between py-2.5 border-b border-beige-100 last:border-b-0 text-sm">
            <div>
              <p class="font-semibold text-cocoa-900">${escapeHtml(p.product_name)}</p>
              <p class="text-xs text-cocoa-400">${p.units_sold} sold</p>
            </div>
            <span class="font-semibold text-cocoa-800">${formatINR(p.revenue)}</span>
          </div>`).join('')
      : '<p class="text-xs text-cocoa-400">Top-selling products will appear once orders arrive.</p>';

    panel.innerHTML = `
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        ${statCards.map((c) => `
          <div class="card-surface p-6 ${c.bg}">
            <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-cocoa-400">${escapeHtml(c.label)}</p>
            <p class="mt-2 font-display text-4xl font-semibold text-cocoa-900">${escapeHtml(c.value)}</p>
            <p class="mt-1 text-xs text-cocoa-500">${escapeHtml(c.sub)}</p>
          </div>`).join('')}
      </div>

      ${s.unreadMessages > 0 ? `<div class="rounded-2xl border border-honey-200 bg-honey-100/70 px-5 py-3 text-xs font-medium text-cocoa-800">You have <strong>${s.unreadMessages}</strong> new contact message(s) waiting in the Messages tab.</div>` : ''}

      <div class="grid gap-6 lg:grid-cols-12">
        <div class="lg:col-span-7 card-surface p-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-display text-2xl font-semibold text-cocoa-900">Recent Orders</h2>
            <button type="button" data-jump="orders" class="text-xs font-semibold text-cocoa-600 underline">Manage all</button>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left">
              <thead><tr class="text-[11px] uppercase tracking-wider text-cocoa-400 border-b border-beige-200">
                <th class="pb-2 pr-3">Order #</th><th class="pb-2 pr-3">Customer</th><th class="pb-2 pr-3">Status</th><th class="pb-2 text-right">Total</th>
              </tr></thead>
              <tbody>${recentHtml}</tbody>
            </table>
          </div>
        </div>
        <div class="lg:col-span-5 space-y-6">
          <div class="card-surface p-6">
            <h2 class="font-display text-2xl font-semibold text-cocoa-900 mb-4">Revenue by Status</h2>
            <div class="space-y-3.5">${breakdownHtml}</div>
          </div>
          <div class="card-surface p-6">
            <h2 class="font-display text-2xl font-semibold text-cocoa-900 mb-3">Top Sellers</h2>
            ${topHtml}
          </div>
        </div>
      </div>`;

    panel.querySelector('[data-jump="orders"]')?.addEventListener('click', () => switchTab('orders'));
  }

  // --- TAB: ORDERS ---
  async function loadOrders(statusFilter = 'all') {
    titleEl.textContent = 'Customer Orders';
    actionEl.innerHTML = `
      <select id="admin-order-filter" class="input-field w-auto py-2 text-xs bg-white">
        <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
        ${['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'].map((st) => `<option value="${st}" ${statusFilter === st ? 'selected' : ''}>${st}</option>`).join('')}
      </select>`;
    document.getElementById('admin-order-filter')?.addEventListener('change', (e) => loadOrders(e.target.value));

    const { orders } = await apiFetch(`/api/admin/orders?status=${encodeURIComponent(statusFilter)}`);
    if (!orders.length) {
      panel.innerHTML = '<div class="card-surface p-12 text-center text-sm text-cocoa-400">No orders found for this filter.</div>';
      return;
    }

    panel.innerHTML = `<div class="space-y-4">${orders.map((o) => `
      <article class="card-surface p-6">
        <div class="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-beige-100">
          <div>
            <p class="font-bold text-cocoa-900">${escapeHtml(o.order_number)} <span class="ml-2 text-xs font-normal text-cocoa-400">${formatDate(o.created_at)}</span></p>
            <p class="text-xs text-cocoa-600 mt-1">${escapeHtml(o.customer_name)} • ${escapeHtml(o.customer_phone)} • ${escapeHtml(o.customer_email)}</p>
            <p class="text-xs text-cocoa-400 mt-0.5">${escapeHtml(o.delivery_address)}, ${escapeHtml(o.city)} - ${escapeHtml(o.pincode)}</p>
          </div>
          <div class="flex items-center gap-3">
            <select data-order-status="${o.id}" class="input-field w-auto py-1.5 text-xs bg-cream-50 font-semibold">
              ${['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'].map((st) => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
            <span class="text-lg font-bold text-cocoa-900">${formatINR(o.total)}</span>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          ${(o.items || []).map((i) => `<span class="rounded-full bg-cream-100 border border-beige-200 px-3 py-1 text-xs text-cocoa-700">${i.quantity}× ${escapeHtml(i.product_name)} (${formatINR(i.line_total)})</span>`).join('')}
        </div>
      </article>`).join('')}</div>`;

    panel.querySelectorAll('[data-order-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          await apiFetch(`/api/admin/orders/${sel.getAttribute('data-order-status')}/status`, {
            method: 'PUT',
            body: { status: sel.value },
          });
          showToast(`Order marked as ${sel.value}.`);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  // --- TAB: PRODUCTS ---
  async function loadProducts() {
    titleEl.textContent = 'Manage Products';
    actionEl.innerHTML = `<button type="button" id="add-product-btn" class="btn-primary py-2.5 px-5 text-xs">+ Add Product</button>`;
    await ensureCategories();
    const { products } = await apiFetch('/api/admin/products');

    document.getElementById('add-product-btn')?.addEventListener('click', () => openProductModal(null));

    panel.innerHTML = `
      <div class="card-surface overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-cream-100/70 border-b border-beige-200 text-[11px] uppercase tracking-wider text-cocoa-500">
              <tr>
                <th class="py-3.5 px-5">Product</th>
                <th class="py-3.5 px-3">Category</th>
                <th class="py-3.5 px-3">Price</th>
                <th class="py-3.5 px-3">Status</th>
                <th class="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-beige-100">
              ${products.map((p) => `
                <tr>
                  <td class="py-3 px-5">
                    <div class="flex items-center gap-3">
                      <img src="${escapeHtml(p.image_url)}" alt="" class="h-11 w-11 rounded-xl object-cover bg-cream-100 shrink-0" />
                      <div>
                        <p class="font-semibold text-cocoa-900">${escapeHtml(p.name)}</p>
                        <p class="text-[11px] text-cocoa-400">${escapeHtml(p.slug)}</p>
                      </div>
                    </div>
                  </td>
                  <td class="py-3 px-3 text-xs text-cocoa-600">${escapeHtml(p.category_name)}</td>
                  <td class="py-3 px-3 font-semibold text-cocoa-900">${formatINR(p.price)}</td>
                  <td class="py-3 px-3">
                    <span class="badge-pill ${p.is_available ? 'bg-sage-100 text-sage-500' : 'bg-blush-100 text-cocoa-700'}">${p.is_available ? 'In Stock' : 'Sold Out'}</span>
                  </td>
                  <td class="py-3 px-5 text-right whitespace-nowrap space-x-2">
                    <button type="button" data-edit-product='${p.id}' class="btn-soft py-1.5 px-3 text-[11px]">Edit</button>
                    <button type="button" data-delete-product='${p.id}' class="rounded-full bg-blush-50 border border-blush-200 px-3 py-1.5 text-[11px] font-semibold text-cocoa-700 hover:bg-blush-100">Delete</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;

    panel.querySelectorAll('[data-edit-product]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = products.find((x) => x.id === Number(btn.getAttribute('data-edit-product')));
        if (prod) openProductModal(prod);
      });
    });

    panel.querySelectorAll('[data-delete-product]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this product permanently?')) return;
        try {
          await apiFetch(`/api/admin/products/${btn.getAttribute('data-delete-product')}`, { method: 'DELETE' });
          showToast('Product deleted.');
          loadProducts();
        } catch (err) { showToast(err.message, 'error'); }
      });
    });
  }

  function openProductModal(prod) {
    const isEdit = Boolean(prod);
    openModal(isEdit ? 'Edit Product' : 'Add New Product', `
      <form id="admin-product-form" class="space-y-4">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-xs font-semibold text-cocoa-600 mb-1">Product Name *</label>
            <input name="name" required value="${escapeHtml(prod?.name || '')}" class="input-field bg-white" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-cocoa-600 mb-1">Category *</label>
            <select name="categoryId" required class="input-field bg-white">
              ${cachedCategories.map((c) => `<option value="${c.id}" ${prod?.category_id === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-cocoa-600 mb-1">Price (INR ₹) *</label>
            <input name="price" type="number" step="0.01" min="1" required value="${prod?.price ?? ''}" class="input-field bg-white" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-cocoa-600 mb-1">Compare Price (Optional)</label>
            <input name="comparePrice" type="number" step="0.01" value="${prod?.compare_price ?? ''}" class="input-field bg-white" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-cocoa-600 mb-1">Volume / Serving</label>
            <input name="volume" value="${escapeHtml(prod?.volume || '350 ml')}" class="input-field bg-white" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-cocoa-600 mb-1">Image URL *</label>
            <input id="prod-image-url" name="imageUrl" required value="${escapeHtml(prod?.image_url || '/images/milkshake-chocolate.jpg')}" class="input-field bg-white" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-cocoa-600 mb-1">Or Upload Image (JPG/PNG/WEBP)</label>
          <input id="prod-image-file" type="file" accept=".jpg,.jpeg,.png,.webp" class="text-xs text-cocoa-600" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-cocoa-600 mb-1">Short Description</label>
          <input name="shortDescription" value="${escapeHtml(prod?.short_description || '')}" class="input-field bg-white" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-cocoa-600 mb-1">Full Description *</label>
          <textarea name="description" rows="3" required class="input-field bg-white">${escapeHtml(prod?.description || '')}</textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold text-cocoa-600 mb-1">Ingredients</label>
          <input name="ingredients" value="${escapeHtml(prod?.ingredients || '')}" class="input-field bg-white" />
        </div>
        <div class="flex flex-wrap gap-5 pt-1 text-xs font-medium text-cocoa-700">
          <label class="flex items-center gap-2"><input type="checkbox" name="isAvailable" ${prod ? (prod.is_available ? 'checked' : '') : 'checked'} class="accent-cocoa-700" /> Available</label>
          <label class="flex items-center gap-2"><input type="checkbox" name="isFeatured" ${prod?.is_featured ? 'checked' : ''} class="accent-cocoa-700" /> Featured</label>
          <label class="flex items-center gap-2"><input type="checkbox" name="isBestseller" ${prod?.is_bestseller ? 'checked' : ''} class="accent-cocoa-700" /> Best Seller</label>
        </div>
        <div class="flex justify-end gap-2 pt-3">
          <button type="button" id="cancel-modal" class="btn-secondary py-2.5 text-xs">Cancel</button>
          <button type="submit" class="btn-primary py-2.5 px-7 text-xs">${isEdit ? 'Save Changes' : 'Add Product'}</button>
        </div>
      </form>`);

    document.getElementById('cancel-modal')?.addEventListener('click', closeModal);
    document.getElementById('prod-image-file')?.addEventListener('change', (e) => uploadFileHelper(e.target, document.getElementById('prod-image-url')));

    document.getElementById('admin-product-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const body = {
        name: f.name.value.trim(),
        categoryId: Number(f.categoryId.value),
        price: Number(f.price.value),
        comparePrice: f.comparePrice.value ? Number(f.comparePrice.value) : null,
        volume: f.volume.value.trim(),
        imageUrl: f.imageUrl.value.trim(),
        shortDescription: f.shortDescription.value.trim(),
        description: f.description.value.trim(),
        ingredients: f.ingredients.value.trim(),
        isAvailable: f.isAvailable.checked,
        isFeatured: f.isFeatured.checked,
        isBestseller: f.isBestseller.checked,
      };
      try {
        await apiFetch(isEdit ? `/api/admin/products/${prod.id}` : '/api/admin/products', {
          method: isEdit ? 'PUT' : 'POST',
          body,
        });
        showToast(isEdit ? 'Product updated.' : 'Product added.');
        closeModal();
        loadProducts();
      } catch (err) { showToast(err.message, 'error'); }
    });
  }

  // --- TAB: CATEGORIES ---
  async function loadCategories() {
    titleEl.textContent = 'Product Categories';
    actionEl.innerHTML = `<button type="button" id="add-cat-btn" class="btn-primary py-2.5 px-5 text-xs">+ Add Category</button>`;
    const categories = await ensureCategories();
    document.getElementById('add-cat-btn')?.addEventListener('click', () => openCategoryModal(null));

    panel.innerHTML = `<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${categories.map((c) => `
      <div class="card-surface p-5 flex flex-col justify-between gap-4">
        <div class="flex items-start gap-3">
          ${c.image_url ? `<img src="${escapeHtml(c.image_url)}" alt="" class="h-14 w-14 rounded-2xl object-cover bg-cream-100 shrink-0" />` : ''}
          <div>
            <h3 class="font-display text-2xl font-semibold text-cocoa-900">${escapeHtml(c.name)}</h3>
            <p class="text-[11px] text-cocoa-400">/${escapeHtml(c.slug)} • ${c.product_count} products</p>
            <p class="text-xs text-cocoa-500 mt-1 line-clamp-2">${escapeHtml(c.description)}</p>
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-3 border-t border-beige-100">
          <button type="button" data-edit-cat="${c.id}" class="btn-soft py-1.5 px-3 text-[11px]">Edit</button>
          <button type="button" data-del-cat="${c.id}" class="rounded-full bg-blush-50 border border-blush-200 px-3 py-1.5 text-[11px] font-semibold text-cocoa-700">Delete</button>
        </div>
      </div>`).join('')}</div>`;

    panel.querySelectorAll('[data-edit-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = categories.find((x) => x.id === Number(btn.getAttribute('data-edit-cat')));
        if (cat) openCategoryModal(cat);
      });
    });
    panel.querySelectorAll('[data-del-cat]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this category?')) return;
        try {
          await apiFetch(`/api/admin/categories/${btn.getAttribute('data-del-cat')}`, { method: 'DELETE' });
          showToast('Category deleted.');
          loadCategories();
        } catch (err) { showToast(err.message, 'error'); }
      });
    });
  }

  function openCategoryModal(cat) {
    const isEdit = Boolean(cat);
    openModal(isEdit ? 'Edit Category' : 'Add Category', `
      <form id="admin-cat-form" class="space-y-4">
        <div><label class="block text-xs font-semibold text-cocoa-600 mb-1">Category Name *</label><input name="name" required value="${escapeHtml(cat?.name || '')}" class="input-field bg-white" /></div>
        <div><label class="block text-xs font-semibold text-cocoa-600 mb-1">Description</label><textarea name="description" rows="2" class="input-field bg-white">${escapeHtml(cat?.description || '')}</textarea></div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div><label class="block text-xs font-semibold text-cocoa-600 mb-1">Image URL</label><input name="imageUrl" value="${escapeHtml(cat?.image_url || '')}" class="input-field bg-white" /></div>
          <div><label class="block text-xs font-semibold text-cocoa-600 mb-1">Sort Order</label><input name="sortOrder" type="number" value="${cat?.sort_order ?? 0}" class="input-field bg-white" /></div>
        </div>
        <div class="flex justify-end gap-2 pt-3">
          <button type="submit" class="btn-primary py-2.5 px-7 text-xs">${isEdit ? 'Save Category' : 'Create Category'}</button>
        </div>
      </form>`);
    document.getElementById('admin-cat-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      try {
        await apiFetch(isEdit ? `/api/admin/categories/${cat.id}` : '/api/admin/categories', {
          method: isEdit ? 'PUT' : 'POST',
          body: { name: f.name.value.trim(), description: f.description.value.trim(), imageUrl: f.imageUrl.value.trim(), sortOrder: Number(f.sortOrder.value) || 0 },
        });
        showToast(isEdit ? 'Category updated.' : 'Category created.');
        closeModal();
        loadCategories();
      } catch (err) { showToast(err.message, 'error'); }
    });
  }

  // --- TAB: BLOGS ---
  async function loadBlogs() {
    titleEl.textContent = 'Manage Blog Posts';
    actionEl.innerHTML = `<button type="button" id="add-blog-btn" class="btn-primary py-2.5 px-5 text-xs">+ New Blog Post</button>`;
    const { posts } = await apiFetch('/api/admin/blogs');
    document.getElementById('add-blog-btn')?.addEventListener('click', () => openBlogModal(null));

    panel.innerHTML = `<div class="space-y-4">${posts.map((p) => `
      <article class="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-4 min-w-0">
          <img src="${escapeHtml(p.featured_image)}" alt="" class="h-16 w-24 rounded-xl object-cover bg-cream-100 shrink-0" />
          <div class="min-w-0">
            <h3 class="font-display text-2xl font-semibold text-cocoa-900 truncate">${escapeHtml(p.title)}</h3>
            <p class="text-xs text-cocoa-400">${escapeHtml(p.category)} • ${formatDate(p.published_at)} • ${p.is_published ? 'Published' : 'Draft'}</p>
          </div>
        </div>
        <div class="flex gap-2 shrink-0">
          <a href="/blog/${escapeHtml(p.slug)}" target="_blank" class="btn-secondary py-1.5 px-3 text-[11px]">View</a>
          <button type="button" data-edit-blog="${p.id}" class="btn-soft py-1.5 px-3 text-[11px]">Edit</button>
          <button type="button" data-del-blog="${p.id}" class="rounded-full bg-blush-50 border border-blush-200 px-3 py-1.5 text-[11px] font-semibold text-cocoa-700">Delete</button>
        </div>
      </article>`).join('')}</div>`;

    panel.querySelectorAll('[data-edit-blog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const post = posts.find((x) => x.id === Number(btn.getAttribute('data-edit-blog')));
        if (post) openBlogModal(post);
      });
    });
    panel.querySelectorAll('[data-del-blog]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this blog post permanently?')) return;
        try {
          await apiFetch(`/api/admin/blogs/${btn.getAttribute('data-del-blog')}`, { method: 'DELETE' });
          showToast('Blog post deleted.');
          loadBlogs();
        } catch (err) { showToast(err.message, 'error'); }
      });
    });
  }

  function openBlogModal(post) {
    const isEdit = Boolean(post);
    openModal(isEdit ? 'Edit Blog Post' : 'Create Blog Post', `
      <form id="admin-blog-form" class="space-y-4">
        <div><label class="block text-xs font-semibold text-cocoa-600 mb-1">Title *</label><input name="title" required value="${escapeHtml(post?.title || '')}" class="input-field bg-white" /></div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div><label class="block text-xs font-semibold text-cocoa-600 mb-1">Author</label><input name="author" value="${escapeHtml(post?.author || 'The Blend Bar Editorial')}" class="input-field bg-white" /></div>
          <div><label class="block text-xs font-semibold text-cocoa-600 mb-1">Category</label><input name="category" value="${escapeHtml(post?.category || 'Guides')}" class="input-field bg-white" /></div>
          <div><label class="block text-xs font-semibold text-cocoa-600 mb-1">Featured Image URL *</label><input name="featuredImage" required value="${escapeHtml(post?.featured_image || '/images/hero-banner.jpg')}" class="input-field bg-white" /></div>
          <div><label class="block text-xs font-semibold text-cocoa-600 mb-1">Reading Time</label><input name="readingTime" value="${escapeHtml(post?.reading_time || '5 min read')}" class="input-field bg-white" /></div>
        </div>
        <div><label class="block text-xs font-semibold text-cocoa-600 mb-1">Keywords (comma-separated)</label><input name="keywords" value="${escapeHtml(post?.keywords || '')}" class="input-field bg-white" /></div>
        <div><label class="block text-xs font-semibold text-cocoa-600 mb-1">Excerpt / Meta Description *</label><textarea name="excerpt" rows="2" required class="input-field bg-white">${escapeHtml(post?.excerpt || '')}</textarea></div>
        <div><label class="block text-xs font-semibold text-cocoa-600 mb-1">Article Content (HTML supported) *</label><textarea name="content" rows="8" required class="input-field bg-white font-mono text-xs">${escapeHtml(post?.content || '')}</textarea></div>
        <label class="flex items-center gap-2 text-xs font-medium text-cocoa-700"><input type="checkbox" name="isPublished" ${post ? (post.is_published ? 'checked' : '') : 'checked'} class="accent-cocoa-700" /> Published</label>
        <div class="flex justify-end pt-2"><button type="submit" class="btn-primary py-2.5 px-7 text-xs">${isEdit ? 'Save Post' : 'Publish Post'}</button></div>
      </form>`);
    document.getElementById('admin-blog-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      try {
        await apiFetch(isEdit ? `/api/admin/blogs/${post.id}` : '/api/admin/blogs', {
          method: isEdit ? 'PUT' : 'POST',
          body: {
            title: f.title.value.trim(),
            author: f.author.value.trim(),
            category: f.category.value.trim(),
            featuredImage: f.featuredImage.value.trim(),
            readingTime: f.readingTime.value.trim(),
            keywords: f.keywords.value.trim(),
            excerpt: f.excerpt.value.trim(),
            metaDescription: f.excerpt.value.trim().slice(0, 160),
            content: f.content.value.trim(),
            isPublished: f.isPublished.checked,
          },
        });
        showToast(isEdit ? 'Blog updated.' : 'Blog published.');
        closeModal();
        loadBlogs();
      } catch (err) { showToast(err.message, 'error'); }
    });
  }

  // --- TAB: USERS ---
  async function loadUsers() {
    titleEl.textContent = 'Registered Customers';
    actionEl.innerHTML = '';
    const { users } = await apiFetch('/api/admin/users');
    panel.innerHTML = `
      <div class="card-surface overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-cream-100/70 border-b border-beige-200 text-[11px] uppercase tracking-wider text-cocoa-500">
              <tr><th class="py-3.5 px-5">Customer</th><th class="py-3.5 px-3">Phone</th><th class="py-3.5 px-3">Orders</th><th class="py-3.5 px-3">Total Spent</th><th class="py-3.5 px-5">Joined</th></tr>
            </thead>
            <tbody class="divide-y divide-beige-100">
              ${users.length ? users.map((u) => `
                <tr>
                  <td class="py-3 px-5"><p class="font-semibold text-cocoa-900">${escapeHtml(u.full_name)}</p><p class="text-xs text-cocoa-400">${escapeHtml(u.email)}</p></td>
                  <td class="py-3 px-3 text-xs text-cocoa-600">${escapeHtml(u.phone)}</td>
                  <td class="py-3 px-3 text-xs font-semibold">${u.order_count}</td>
                  <td class="py-3 px-3 text-xs font-semibold">${formatINR(u.total_spent)}</td>
                  <td class="py-3 px-5 text-xs text-cocoa-400">${formatDate(u.created_at)}</td>
                </tr>`).join('') : '<tr><td colspan="5" class="py-10 text-center text-xs text-cocoa-400">No customers registered yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  // --- TAB: MESSAGES ---
  async function loadMessages() {
    titleEl.textContent = 'Contact Messages';
    actionEl.innerHTML = '';
    const { messages } = await apiFetch('/api/admin/messages');
    if (!messages.length) {
      panel.innerHTML = '<div class="card-surface p-12 text-center text-sm text-cocoa-400">No messages received yet.</div>';
      return;
    }
    panel.innerHTML = `<div class="space-y-4">${messages.map((m) => `
      <div class="card-surface p-6">
        <div class="flex flex-wrap justify-between gap-3 mb-2">
          <div>
            <h3 class="font-semibold text-cocoa-900">${escapeHtml(m.subject)}</h3>
            <p class="text-xs text-cocoa-400">From ${escapeHtml(m.name)} (${escapeHtml(m.email)}) • ${formatDate(m.created_at)}</p>
          </div>
          <select data-msg-status="${m.id}" class="input-field w-auto py-1 text-xs bg-cream-50">
            ${['New', 'Read', 'Replied'].map((st) => `<option value="${st}" ${m.status === st ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </div>
        <p class="text-sm text-cocoa-600 leading-relaxed">${escapeHtml(m.message)}</p>
      </div>`).join('')}</div>`;
    panel.querySelectorAll('[data-msg-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        await apiFetch(`/api/admin/messages/${sel.getAttribute('data-msg-status')}/status`, { method: 'PUT', body: { status: sel.value } });
        showToast('Message status updated.');
      });
    });
  }

  // --- TAB: SUBSCRIBERS ---
  async function loadSubscribers() {
    titleEl.textContent = 'Newsletter Subscribers';
    actionEl.innerHTML = '';
    const { subscribers } = await apiFetch('/api/admin/subscribers');
    panel.innerHTML = `
      <div class="card-surface overflow-hidden">
        <table class="w-full text-left text-sm">
          <thead class="bg-cream-100/70 border-b border-beige-200 text-[11px] uppercase tracking-wider text-cocoa-500">
            <tr><th class="py-3.5 px-5">Email</th><th class="py-3.5 px-3">Source</th><th class="py-3.5 px-5">Subscribed</th></tr>
          </thead>
          <tbody class="divide-y divide-beige-100">
            ${subscribers.length ? subscribers.map((s) => `
              <tr>
                <td class="py-3 px-5 font-medium text-cocoa-900">${escapeHtml(s.email)}</td>
                <td class="py-3 px-3 text-xs text-cocoa-500">${escapeHtml(s.source)}</td>
                <td class="py-3 px-5 text-xs text-cocoa-400">${formatDate(s.subscribed_at)}</td>
              </tr>`).join('') : '<tr><td colspan="3" class="py-10 text-center text-xs text-cocoa-400">No subscribers yet.</td></tr>'}
          </tbody>
        </table>
      </div>`;
  }

  const loaders = {
    overview: loadOverview,
    orders: loadOrders,
    products: loadProducts,
    categories: loadCategories,
    blogs: loadBlogs,
    users: loadUsers,
    messages: loadMessages,
    subscribers: loadSubscribers,
  };

  async function switchTab(tab) {
    setActiveNav(tab);
    panel.innerHTML = '<div class="card-surface p-10 text-center text-sm text-cocoa-400">Loading...</div>';
    try {
      await loaders[tab]();
    } catch (err) {
      if (err.status === 401) window.location.reload();
      else panel.innerHTML = `<div class="card-surface p-8 text-center text-sm text-blush-400">${escapeHtml(err.message)}</div>`;
    }
  }

  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-admin-tab')));
  });

  switchTab('overview');
})();
