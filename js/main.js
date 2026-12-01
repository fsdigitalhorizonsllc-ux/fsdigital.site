/**
 * SmartCable – Dynamic Mobile Menu Logic
 * ─────────────────────────────────────────────────────
 * Uses Event Delegation attached to the document to handle
 * the mobile hamburger menu toggle, accommodating dynamic navbar loading.
 */

(function () {
  'use strict';

  function setClipOrigin(toggleButton, mobileMenu) {
    if (!toggleButton || !mobileMenu) return;
    var rect = toggleButton.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    mobileMenu.style.setProperty('--toggle-x', cx + 'px');
    mobileMenu.style.setProperty('--toggle-y', cy + 'px');
  }

  function closeMobileMenu() {
    var mobileMenu = document.getElementById('navbar-mobile');
    var toggleButton = document.getElementById('navbar-toggle');
    if (mobileMenu && toggleButton) {
      mobileMenu.classList.remove('open', 'active');
      mobileMenu.setAttribute('aria-hidden', 'true');
      toggleButton.classList.remove('active');
      toggleButton.setAttribute('aria-expanded', 'false');
      toggleButton.setAttribute('aria-label', 'Open Menu');
      document.body.style.overflow = '';
    }
  }

  // Listen for click events on the entire document
  document.addEventListener('click', function (event) {
    // 1. Hamburger toggle click handling
    var toggleButton = event.target.closest('#navbar-toggle');
    if (toggleButton) {
      var mobileMenu = document.getElementById('navbar-mobile');
      if (mobileMenu) {
        setClipOrigin(toggleButton, mobileMenu);
        var isOpen = mobileMenu.classList.toggle('open');
        toggleButton.classList.toggle('active', isOpen);
        toggleButton.setAttribute('aria-expanded', String(isOpen));
        toggleButton.setAttribute('aria-label', isOpen ? 'Close Menu' : 'Open Menu');

        mobileMenu.classList.toggle('active', isOpen);
        mobileMenu.setAttribute('aria-hidden', String(!isOpen));

        document.body.style.overflow = isOpen ? 'hidden' : '';
      }
      return;
    }

    // 2. Close menu when a mobile nav link or mobile CTA is clicked
    var mobileLink = event.target.closest('.navbar__mobile-link, #mobile-navbar-cta');
    if (mobileLink) {
      closeMobileMenu();
    }
  });

  // 3. Close menu on Escape
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      var mobileMenu = document.getElementById('navbar-mobile');
      if (mobileMenu && mobileMenu.classList.contains('open')) {
        closeMobileMenu();
        var toggleButton = document.getElementById('navbar-toggle');
        if (toggleButton) toggleButton.focus();
      }
    }
  });
})();
