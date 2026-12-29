/* The Blend Bar — Contact Form & FAQ Accordion */
(function () {
  'use strict';
  const { apiFetch, showToast } = window.BlendBar;

  const contactForm = document.getElementById('contact-form');
  const feedback = document.getElementById('contact-feedback');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      feedback.classList.add('hidden');
      const btn = document.getElementById('contact-submit');
      const payload = {
        name: contactForm.name.value.trim(),
        email: contactForm.email.value.trim(),
        phone: contactForm.phone.value.trim(),
        subject: contactForm.subject.value.trim(),
        message: contactForm.message.value.trim(),
      };
      if (payload.name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email) || payload.subject.length < 3 || payload.message.length < 10) {
        feedback.className = 'rounded-2xl border border-blush-300 bg-blush-50 px-4 py-3 text-sm text-cocoa-800';
        feedback.textContent = 'Please complete all required fields (message at least 10 characters).';
        feedback.classList.remove('hidden');
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Sending...';
      try {
        const res = await apiFetch('/api/contact', { method: 'POST', body: payload });
        feedback.className = 'rounded-2xl border border-sage-200 bg-sage-50 px-4 py-3 text-sm text-sage-500 font-medium';
        feedback.textContent = res.message;
        feedback.classList.remove('hidden');
        contactForm.reset();
        showToast('Message sent!');
      } catch (err) {
        feedback.className = 'rounded-2xl border border-blush-300 bg-blush-50 px-4 py-3 text-sm text-cocoa-800';
        feedback.textContent = err.message;
        feedback.classList.remove('hidden');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Send Message';
      }
    });
  }

  // FAQ Accordion
  document.querySelectorAll('[data-faq-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.card-surface');
      const body = card?.querySelector('.faq-body');
      const icon = btn.querySelector('.faq-icon');
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      body?.classList.toggle('hidden');
      icon?.classList.toggle('rotate-45');
    });
  });
})();
