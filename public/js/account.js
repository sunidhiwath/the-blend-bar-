/* The Blend Bar — Account Profile & Logout */
(function () {
  'use strict';
  const { apiFetch, showToast } = window.BlendBar;

  const form = document.getElementById('profile-form');
  const feedback = document.getElementById('profile-feedback');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      feedback.classList.add('hidden');
      const payload = {
        fullName: form.fullName.value.trim(),
        phone: form.phone.value.trim(),
        address: form.address.value.trim(),
      };
      try {
        const res = await apiFetch('/api/auth/profile', { method: 'PUT', body: payload });
        feedback.className = 'mb-4 rounded-2xl border border-sage-200 bg-sage-50 px-4 py-3 text-xs text-sage-500 font-medium';
        feedback.textContent = res.message;
        feedback.classList.remove('hidden');
        showToast('Profile saved.');
      } catch (err) {
        feedback.className = 'mb-4 rounded-2xl border border-blush-300 bg-blush-50 px-4 py-3 text-xs text-cocoa-800';
        feedback.textContent = err.message;
        feedback.classList.remove('hidden');
      }
    });
  }

  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/';
    } catch {
      showToast('Could not log out. Please try again.', 'error');
    }
  });
})();
