/* The Blend Bar — Login & Register Validation */
(function () {
  'use strict';
  const { apiFetch, showToast } = window.BlendBar;
  const errBox = document.getElementById('auth-error');

  function showError(msg) {
    if (!errBox) return;
    errBox.textContent = msg;
    errBox.classList.remove('hidden');
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox?.classList.add('hidden');
      const email = loginForm.email.value.trim();
      const password = loginForm.password.value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return showError('Please enter a valid email address.');
      }
      if (!password) {
        return showError('Please enter your password.');
      }
      const btn = document.getElementById('login-submit');
      btn.disabled = true;
      btn.textContent = 'Signing in...';
      try {
        await apiFetch('/api/auth/login', { method: 'POST', body: { email, password } });
        const nextUrl = loginForm.getAttribute('data-next') || '/account';
        window.location.href = nextUrl.startsWith('/') ? nextUrl : '/account';
      } catch (err) {
        showError(err.message);
        btn.disabled = false;
        btn.textContent = 'Sign In';
      }
    });
  }

  const regForm = document.getElementById('register-form');
  if (regForm) {
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox?.classList.add('hidden');
      const payload = {
        fullName: regForm.fullName.value.trim(),
        email: regForm.email.value.trim(),
        phone: regForm.phone.value.trim(),
        address: regForm.address.value.trim(),
        password: regForm.password.value,
      };

      if (payload.fullName.length < 2) return showError('Full name must be at least 2 characters.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) return showError('Please enter a valid email address.');
      if (!/^[+]?[\d\s()-]{8,18}$/.test(payload.phone)) return showError('Please enter a valid contact number.');
      if (payload.address.length < 8) return showError('Please provide your complete delivery address.');
      if (payload.password.length < 8 || !/[A-Za-z]/.test(payload.password) || !/\d/.test(payload.password)) {
        return showError('Password must be at least 8 characters and include both letters and numbers.');
      }

      const btn = document.getElementById('register-submit');
      btn.disabled = true;
      btn.textContent = 'Creating account...';
      try {
        await apiFetch('/api/auth/register', { method: 'POST', body: payload });
        showToast('Account created! Welcome to The Blend Bar.');
        setTimeout(() => { window.location.href = '/account'; }, 400);
      } catch (err) {
        showError(err.message);
        btn.disabled = false;
        btn.textContent = 'Create Account';
      }
    });
  }
})();
