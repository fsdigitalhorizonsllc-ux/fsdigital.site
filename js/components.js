/**
 * SmartCable – Component Loader & Interactive Scripts
 * ─────────────────────────────────────────────────────
 * • Loads /components/navbar.html  → #navbar-placeholder
 * • Loads /components/footer.html  → #footer-placeholder
 * • Initialises navbar scroll, hamburger, active-link, scroll animations
 */

(function () {
  'use strict';

  /* ── Component Loader ── */
  async function loadComponent(id, path) {
    var el = document.getElementById(id);
    if (!el) return;
    try {
      var res = await fetch(path);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      el.innerHTML = await res.text();
    } catch (err) {
      console.warn('[SmartCable] Could not load ' + path + ':', err);
    }
  }

  /* ── Bootstrap ── */
  async function init() {
    await Promise.all([
      loadComponent('navbar-placeholder', 'components/navbar.html'),
      loadComponent('footer-placeholder', 'components/footer.html'),
    ]);

    initNavbar();
    initScrollAnimations();
    initSmoothScroll();
    initChannelMarquee();
    initFaqAccordion();
    initFilterTabs();
    initProductSearchAndSort();
    initChannelSearch();
    initComparisonToggle();
    initRechargeBar();
    initProductBuyButtons();
    initQuickView();
    initTestimonialCarousel();
    initContactInteractions();
    initImageFallbacks();

    document.dispatchEvent(new CustomEvent('smartcable:components-ready'));
  }

  /* ══════════════════════════════════════════════
     NAVBAR
     ══════════════════════════════════════════════ */
  function initNavbar() {
    var navbar = document.getElementById('main-navbar');
    var toggle = document.getElementById('navbar-toggle');
    var mobile = document.getElementById('navbar-mobile');

    if (!navbar) return;

    /* ── Determine if we are on a page with a hero (index) ── */
    var hasHero = !!document.querySelector('.hero');

    /* On interior pages (no hero), start navbar solid immediately */
    if (!hasHero) {
      navbar.classList.add('navbar--scrolled');
      navbar.classList.remove('navbar--transparent');
    }

    /* ── Scroll handler ── */
    var ticking = false;
    function onScroll() {
      if (!ticking) {
        requestAnimationFrame(function () {
          if (hasHero) {
            if (window.scrollY > 60) {
              navbar.classList.add('navbar--scrolled');
              navbar.classList.remove('navbar--transparent');
            } else {
              navbar.classList.remove('navbar--scrolled');
              navbar.classList.add('navbar--transparent');
            }
          }
          ticking = false;
        });
        ticking = true;
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ── Hamburger toggle handled in js/main.js via event delegation ── */

    /* ── Active link based on current page ── */
    var currentPage = window.location.pathname.split('/').pop() || 'index.html';
    var navLinks = document.querySelectorAll('.navbar__link');
    navLinks.forEach(function (link) {
      link.classList.remove('navbar__link--active');
      var href = link.getAttribute('href') || '';
      if (href === currentPage || (currentPage === '' && href === 'index.html')) {
        link.classList.add('navbar__link--active');
      }
    });

    /* Also for mobile links */
    var mobileLinks = document.querySelectorAll('.navbar__mobile-link');
    mobileLinks.forEach(function (link) {
      link.classList.remove('navbar__mobile-link--active');
      var href = link.getAttribute('href') || '';
      if (href === currentPage || (currentPage === '' && href === 'index.html')) {
        link.classList.add('navbar__mobile-link--active');
      }
    });

    /* ── Scroll-based active (only on SPA with section anchors) ── */
    if (hasHero) {
      var sections = document.querySelectorAll('section[id]');
      function updateActiveLink() {
        var scrollY = window.scrollY + 120;
        sections.forEach(function (section) {
          var top = section.offsetTop;
          var height = section.offsetHeight;
          var id = section.getAttribute('id');
          if (scrollY >= top && scrollY < top + height) {
            navLinks.forEach(function (link) {
              link.classList.remove('navbar__link--active');
              if (link.getAttribute('href') === '#' + id) {
                link.classList.add('navbar__link--active');
              }
            });
          }
        });
      }
      window.addEventListener('scroll', updateActiveLink, { passive: true });
      updateActiveLink();
    }
  }

  /* ══════════════════════════════════════════════
     SCROLL ANIMATIONS (IntersectionObserver)
     ══════════════════════════════════════════════ */
  function initScrollAnimations() {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    document.querySelectorAll('.animate-on-scroll').forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ══════════════════════════════════════════════
     SMOOTH SCROLL (anchor links)
     ══════════════════════════════════════════════ */
  function initSmoothScroll() {
    document.addEventListener('click', function (e) {
      var link = e.target.closest('a[href^="#"]');
      if (!link) return;
      var id = link.getAttribute('href');
      if (id.length < 2) return;
      var target = null;
      try {
        target = document.querySelector(id);
      } catch (err) {
        target = null;
      }
      if (target) {
        e.preventDefault();
        var offset = 80;
        if (window.__smartcableLenis && typeof window.__smartcableLenis.scrollTo === 'function') {
          window.__smartcableLenis.scrollTo(target, { offset: -offset });
        } else {
          var y = target.getBoundingClientRect().top + window.pageYOffset - offset;
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      } else {
        var page = window.location.pathname.split('/').pop() || 'index.html';
        if (page !== 'index.html' && page !== '') {
          e.preventDefault();
          window.location.href = 'index.html' + id;
        }
      }
    });
  }

  /* ══════════════════════════════════════════════
     CHANNEL MARQUEE (duplicate children for seamless loop)
     ══════════════════════════════════════════════ */
  function initChannelMarquee() {
    var marquees = document.querySelectorAll('.channels__marquee');
    if (!marquees.length) return;
    marquees.forEach(function (marquee) {
      if (marquee.dataset.cloned === 'true') return;
      marquee.dataset.cloned = 'true';
      var children = Array.from(marquee.children);
      children.forEach(function (child) {
        var clone = child.cloneNode(true);
        clone.classList.add('is-clone');
        clone.setAttribute('aria-hidden', 'true');
        marquee.appendChild(clone);
      });
    });
  }

  /* ══════════════════════════════════════════════
     FAQ ACCORDION (support.html — grid-template-rows 0fr -> 1fr)
     ══════════════════════════════════════════════ */
  function initFaqAccordion() {
    var items = document.querySelectorAll('.faq__item');
    if (!items.length) return;

    items.forEach(function (item) {
      var header = item.querySelector('.faq__question');
      if (!header) return;
      header.setAttribute('role', 'button');
      header.setAttribute('tabindex', '0');
      header.setAttribute('aria-expanded', item.classList.contains('faq__item--open') ? 'true' : 'false');

      function toggleItem() {
        var isOpen = item.classList.contains('faq__item--open');

        items.forEach(function (i) {
          i.classList.remove('faq__item--open');
          var q = i.querySelector('.faq__question');
          if (q) q.setAttribute('aria-expanded', 'false');
        });

        if (!isOpen) {
          item.classList.add('faq__item--open');
          header.setAttribute('aria-expanded', 'true');
        }
      }

      header.addEventListener('click', toggleItem);
      header.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleItem();
        }
      });
    });
  }

  /* ══════════════════════════════════════════════
     FILTER TABS, SEARCH & SORT (products + channels)
     ══════════════════════════════════════════════ */
  function parseProductPrice(card) {
    var txt = (card.querySelector('.product-card__price') || {}).textContent || '0';
    var num = parseFloat(txt.replace(/[^0-9.]/g, ''));
    return Number.isNaN(num) ? 0 : num;
  }

  function applyContainerFilters(container) {
    if (!container) return;
    var activeFilter = container.dataset.activeFilter || 'all';
    var searchQuery = (container.dataset.searchQuery || '').toLowerCase().trim();
    var sortMode = container.dataset.sortMode || 'featured';
    var items = Array.from(container.querySelectorAll('[data-category]'));
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canFlip = !reduced && typeof window.Flip !== 'undefined' && typeof window.gsap !== 'undefined' && container.id === 'channel-grid';

    /* Store original DOM order once for 'featured' reset */
    if (container.id === 'products-grid' && !container.dataset.orderIndexed) {
      container.dataset.orderIndexed = 'true';
      items.forEach(function (item, idx) {
        item.dataset.origOrder = String(idx);
      });
    }

    if (container.id === 'products-grid') {
      items.sort(function (a, b) {
        if (sortMode === 'price-asc') return parseProductPrice(a) - parseProductPrice(b);
        if (sortMode === 'price-desc') return parseProductPrice(b) - parseProductPrice(a);
        if (sortMode === 'name-asc') {
          var na = ((a.querySelector('.product-card__name') || {}).textContent || '').trim().toLowerCase();
          var nb = ((b.querySelector('.product-card__name') || {}).textContent || '').trim().toLowerCase();
          return na.localeCompare(nb);
        }
        return Number(a.dataset.origOrder || 0) - Number(b.dataset.origOrder || 0);
      });
      items.forEach(function (item) { container.appendChild(item); });
    }

    var state = canFlip ? window.Flip.getState(items) : null;
    var visibleCount = 0;

    items.forEach(function (item) {
      var matchesCat = activeFilter === 'all' || item.dataset.category === activeFilter;
      var matchesSearch = true;
      if (searchQuery) {
        if (container.id === 'products-grid') {
          var pName = ((item.querySelector('.product-card__name') || {}).textContent || '').toLowerCase();
          var pBrand = ((item.querySelector('.product-card__brand') || {}).textContent || '').toLowerCase();
          var pCat = ((item.querySelector('.product-card__cat-tag') || {}).textContent || '').toLowerCase();
          matchesSearch = pName.indexOf(searchQuery) !== -1 || pBrand.indexOf(searchQuery) !== -1 || pCat.indexOf(searchQuery) !== -1;
        } else {
          var chName = (item.dataset.channelName || '').toLowerCase();
          matchesSearch = chName.indexOf(searchQuery) !== -1;
        }
      }
      var show = matchesCat && matchesSearch;
      item.style.display = show ? '' : 'none';
      if (show) visibleCount++;
    });

    if (container.id === 'products-grid') {
      var countEl = document.getElementById('products-count');
      if (countEl) {
        countEl.textContent = 'Showing ' + visibleCount + ' of ' + items.length + ' products';
      }
    }

    if (canFlip && state) {
      window.Flip.from(state, {
        duration: 0.45,
        ease: 'power3.out',
        stagger: 0.015,
        simple: true,
        absolute: true,
        onEnter: function (els) {
          return window.gsap.fromTo(els, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power3.out' });
        },
        onLeave: function (els) {
          return window.gsap.to(els, { opacity: 0, scale: 0.92, duration: 0.25 });
        },
      });
    }

    if (typeof window.ScrollTrigger !== 'undefined') {
      window.ScrollTrigger.refresh();
    }
  }

  function initFilterTabs() {
    var tabGroups = document.querySelectorAll('[data-filter-group]');
    tabGroups.forEach(function (group) {
      var tabs = group.querySelectorAll('[data-filter]');
      var targetId = group.dataset.filterGroup;
      var container = document.getElementById(targetId);
      if (!container) return;

      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          tabs.forEach(function (t) {
            t.classList.remove('filter-tab--active');
            if (t.getAttribute('role') === 'tab') t.setAttribute('aria-selected', 'false');
          });
          tab.classList.add('filter-tab--active');
          if (tab.getAttribute('role') === 'tab') tab.setAttribute('aria-selected', 'true');
          container.dataset.activeFilter = tab.dataset.filter || 'all';
          applyContainerFilters(container);
        });
      });
    });
  }

  function initProductSearchAndSort() {
    var grid = document.getElementById('products-grid');
    if (!grid) return;
    var searchEl = document.getElementById('product-search');
    var sortEl = document.getElementById('product-sort');

    if (searchEl) {
      searchEl.addEventListener('input', function () {
        grid.dataset.searchQuery = searchEl.value || '';
        applyContainerFilters(grid);
      });
    }
    if (sortEl) {
      sortEl.addEventListener('change', function () {
        grid.dataset.sortMode = sortEl.value || 'featured';
        applyContainerFilters(grid);
      });
    }
  }

  /* ══════════════════════════════════════════════
     CHANNEL SEARCH (channels.html)
     ══════════════════════════════════════════════ */
  function initChannelSearch() {
    var searchInput = document.getElementById('channel-search');
    if (!searchInput) return;
    var grid = document.getElementById('channel-grid');
    if (!grid) return;

    searchInput.addEventListener('input', function () {
      grid.dataset.searchQuery = searchInput.value || '';
      applyContainerFilters(grid);
    });
  }

  /* ══════════════════════════════════════════════
     COMPARISON TABLE TOGGLE (packages.html — clip-path open)
     ══════════════════════════════════════════════ */
  function initComparisonToggle() {
    var btn = document.getElementById('toggle-comparison');
    var table = document.getElementById('comparison-section');
    if (!btn || !table) return;
    btn.setAttribute('aria-expanded', table.classList.contains('is-open') ? 'true' : 'false');
    btn.addEventListener('click', function () {
      var isOpen = table.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(isOpen));
      var labelTexts = btn.querySelectorAll('.btn__text');
      var nextLabel = isOpen ? 'Hide Comparison' : 'Compare All Plans';
      if (labelTexts.length) {
        labelTexts.forEach(function (t) { t.textContent = nextLabel; });
      } else {
        btn.textContent = nextLabel;
      }
      if (isOpen) {
        if (window.__smartcableLenis && typeof window.__smartcableLenis.scrollTo === 'function') {
          window.__smartcableLenis.scrollTo(table, { offset: -80 });
        } else {
          table.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });
  }

  /* ══════════════════════════════════════════════
     RECHARGE BAR LOGIC (legacy – graceful no-op)
     ══════════════════════════════════════════════ */
  function initRechargeBar() {
    var inputEl = document.getElementById('recharge-input');
    var btnEl = document.getElementById('recharge-btn');
    if (!inputEl || !btnEl) return;

    function handleProceed() {
      var val = inputEl.value.trim();
      if (!val) { inputEl.focus(); return; }
      window.location.href = 'subscribe.html?recharge_val=' + encodeURIComponent(val);
    }

    btnEl.addEventListener('click', handleProceed);
    inputEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { handleProceed(); }
    });
  }

  /* ══════════════════════════════════════════════
     PRODUCT BUY BUTTONS, QUICK VIEW & TESTIMONIAL CAROUSEL
     ══════════════════════════════════════════════ */
  function selectProductFromCard(card, triggerBtn) {
    var chip = document.getElementById('selected-product-chip');
    var chipThumb = document.getElementById('selected-product-thumb');
    var chipName = document.getElementById('selected-product-name');
    var chipPrice = document.getElementById('selected-product-price');

    var name = card ? (card.querySelector('.product-card__name') || {}).textContent || 'Product' : 'Product';
    var price = card ? (card.querySelector('.product-card__price') || {}).textContent || '' : '';
    var imgEl = card ? card.querySelector('.product-card__img') : null;
    var imgSrc = imgEl ? imgEl.getAttribute('src') || '' : '';
    name = name.trim();
    price = price.trim();

    /* Flash button state */
    if (triggerBtn) {
      var labelTexts = triggerBtn.querySelectorAll('.btn__text');
      if (labelTexts.length) {
        var origText = labelTexts[0].textContent;
        labelTexts.forEach(function (span) { span.textContent = '\u2713 Selected!'; });
        setTimeout(function () {
          labelTexts.forEach(function (span) { span.textContent = origText; });
        }, 2000);
      } else {
        var orig = triggerBtn.textContent;
        triggerBtn.textContent = '\u2713 Selected!';
        setTimeout(function () {
          triggerBtn.textContent = orig;
        }, 2000);
      }
    }

    /* Show dismissible Selected Product chip */
    if (chip) {
      if (chipThumb) {
        chipThumb.src = imgSrc;
        chipThumb.alt = name;
      }
      if (chipName) chipName.textContent = name;
      if (chipPrice) chipPrice.textContent = price;
      chip.classList.remove('u-hidden');
    }

    /* Pre-fill Contact Form */
    var subjectInput = document.getElementById('contact-subject');
    var messageInput = document.getElementById('contact-message');
    var nameInput = document.getElementById('contact-name');

    if (subjectInput) {
      subjectInput.value = 'Interested in purchasing: ' + name;
      subjectInput.dispatchEvent(new Event('input', { bubbles: true }));
      var subjGroup = subjectInput.closest('.form-group');
      if (subjGroup) {
        subjGroup.classList.remove('is-invalid');
        var subjErr = subjGroup.querySelector('.form-error');
        if (subjErr) subjErr.textContent = '';
      }
    }
    if (messageInput) {
      messageInput.value = 'Hi, I am interested in purchasing the ' + name + (price ? ' (' + price + ')' : '') + '. Please provide ordering and delivery details.';
      messageInput.dispatchEvent(new Event('input', { bubbles: true }));
      var msgGroup = messageInput.closest('.form-group');
      if (msgGroup) {
        msgGroup.classList.remove('is-invalid');
        var msgErr = msgGroup.querySelector('.form-error');
        if (msgErr) msgErr.textContent = '';
      }
    }

    /* Smooth scroll to contact section */
    var contactSection = document.getElementById('contact');
    if (contactSection) {
      var offset = 80;
      if (window.__smartcableLenis && typeof window.__smartcableLenis.scrollTo === 'function') {
        window.__smartcableLenis.scrollTo(contactSection, { offset: -offset });
      } else {
        var y = contactSection.getBoundingClientRect().top + window.pageYOffset - offset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
      setTimeout(function () {
        if (nameInput && !nameInput.value) {
          nameInput.focus();
        } else if (messageInput) {
          messageInput.focus();
        }
      }, 700);
    }
  }

  function initProductBuyButtons() {
    var grid = document.getElementById('products-grid');
    if (!grid) return;

    var chip = document.getElementById('selected-product-chip');
    var chipDismiss = document.getElementById('selected-product-dismiss');

    if (chipDismiss && chip) {
      chipDismiss.addEventListener('click', function () {
        chip.classList.add('u-hidden');
      });
    }

    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('.product-card__btn');
      if (!btn) return;
      e.preventDefault();
      var card = btn.closest('.product-card');
      selectProductFromCard(card, btn);
    });
  }

  function initQuickView() {
    var sheet = document.getElementById('quick-view-sheet');
    var grid = document.getElementById('products-grid');
    if (!sheet || !grid) return;

    var backdrop = document.getElementById('qv-backdrop');
    var closeBtn = document.getElementById('qv-close');
    var qvImg = document.getElementById('qv-img');
    var qvCat = document.getElementById('qv-cat');
    var qvBrand = document.getElementById('qv-brand');
    var qvTitle = document.getElementById('qv-title');
    var qvPrice = document.getElementById('qv-price');
    var qvBuyBtn = document.getElementById('qv-buy-btn');
    var activeCard = null;
    var lastOpener = null;

    /* Make product image stages keyboard focusable for Quick View */
    grid.querySelectorAll('.product-card__image-wrap').forEach(function (wrap) {
      var card = wrap.closest('.product-card');
      var name = card ? ((card.querySelector('.product-card__name') || {}).textContent || 'Product').trim() : 'Product';
      wrap.setAttribute('role', 'button');
      wrap.setAttribute('tabindex', '0');
      wrap.setAttribute('aria-label', 'Quick view ' + name);
    });

    function openSheet(card, opener) {
      if (!card) return;
      activeCard = card;
      lastOpener = opener || card;
      var img = card.querySelector('.product-card__img');
      if (qvImg && img) {
        qvImg.src = img.getAttribute('src') || '';
        qvImg.alt = img.getAttribute('alt') || '';
      }
      if (qvCat) qvCat.textContent = ((card.querySelector('.product-card__cat-tag') || {}).textContent || '').trim();
      if (qvBrand) qvBrand.textContent = ((card.querySelector('.product-card__brand') || {}).textContent || '').trim();
      if (qvTitle) qvTitle.textContent = ((card.querySelector('.product-card__name') || {}).textContent || '').trim();
      if (qvPrice) qvPrice.textContent = ((card.querySelector('.product-card__price') || {}).textContent || '').trim();

      sheet.hidden = false;
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeSheet() {
      if (sheet.hidden) return;
      sheet.hidden = true;
      document.body.style.overflow = '';
      if (lastOpener && typeof lastOpener.focus === 'function') {
        lastOpener.focus();
      }
    }

    grid.addEventListener('click', function (e) {
      if (e.target.closest('.product-card__btn')) return;
      var trigger = e.target.closest('.product-card__image-wrap, .product-card__name');
      if (!trigger) return;
      openSheet(trigger.closest('.product-card'), trigger);
    });

    grid.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var trigger = e.target.closest('.product-card__image-wrap');
      if (!trigger) return;
      e.preventDefault();
      openSheet(trigger.closest('.product-card'), trigger);
    });

    if (closeBtn) closeBtn.addEventListener('click', closeSheet);
    if (backdrop) backdrop.addEventListener('click', closeSheet);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !sheet.hidden) {
        closeSheet();
      }
    });

    if (qvBuyBtn) {
      qvBuyBtn.addEventListener('click', function () {
        var card = activeCard;
        closeSheet();
        if (card) selectProductFromCard(card, card.querySelector('.product-card__btn'));
      });
    }
  }

  function initTestimonialCarousel() {
    var section = document.getElementById('testimonials');
    if (!section) return;
    var slides = Array.from(section.querySelectorAll('.testimonial-card'));
    var dots = Array.from(section.querySelectorAll('.testimonials__dot'));
    var prevBtn = document.getElementById('testimonial-prev');
    var nextBtn = document.getElementById('testimonial-next');
    var counterEl = document.getElementById('testimonial-counter');
    if (!slides.length) return;

    var current = 0;

    function showSlide(idx) {
      current = (idx + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        s.classList.toggle('is-active', i === current);
      });
      dots.forEach(function (d, i) {
        d.classList.toggle('is-active', i === current);
        d.setAttribute('aria-selected', String(i === current));
      });
      if (counterEl) {
        counterEl.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
      }
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { showSlide(current - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { showSlide(current + 1); });

    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        showSlide(Number(dot.dataset.slide || 0));
      });
    });

    section.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') showSlide(current - 1);
      else if (e.key === 'ArrowRight') showSlide(current + 1);
    });

    showSlide(0);
  }

  /* ══════════════════════════════════════════════
     CONTACT INTERACTIONS (Copy Toast + Inline Validation + Submit State)
     ══════════════════════════════════════════════ */
  function initContactInteractions() {
    var copyTimer = null;

    function showCopyToast(label) {
      var toast = document.getElementById('copy-toast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'copy-toast';
        toast.className = 'copy-toast';
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        document.body.appendChild(toast);
      }
      toast.textContent = 'Copied — ' + label;
      window.requestAnimationFrame(function () {
        toast.classList.add('is-visible');
      });
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        toast.classList.remove('is-visible');
      }, 2200);
    }

    document.addEventListener('click', function (e) {
      var copyBtn = e.target.closest('[data-copy]');
      if (!copyBtn) return;
      e.preventDefault();
      e.stopPropagation();
      var value = copyBtn.getAttribute('data-copy') || '';
      if (!value) return;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(
          function () { showCopyToast(value); },
          function () { showCopyToast(value); }
        );
      } else {
        var ta = document.createElement('textarea');
        ta.value = value;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (err) {}
        ta.remove();
        showCopyToast(value);
      }
    });

    var form = document.getElementById('support-form');
    if (!form) return;

    var fields = Array.from(form.querySelectorAll('.form-input'));

    function validateField(input) {
      var group = input.closest('.form-group');
      var errorEl = group ? group.querySelector('.form-error') : null;
      var val = input.value.trim();
      var message = '';

      if (input.hasAttribute('required') && !val) {
        message = 'This field is required.';
      } else if (input.type === 'email' && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        message = 'Please enter a valid email address.';
      }

      if (group) {
        if (message) {
          group.classList.remove('is-invalid');
          void group.offsetWidth;
          group.classList.add('is-invalid');
        } else {
          group.classList.remove('is-invalid');
        }
      }
      if (errorEl) errorEl.textContent = message;
      return !message;
    }

    fields.forEach(function (field) {
      field.addEventListener('blur', function () {
        validateField(field);
      });
      field.addEventListener('input', function () {
        var group = field.closest('.form-group');
        if (group && group.classList.contains('is-invalid')) {
          validateField(field);
        }
      });
    });

    form.addEventListener('submit', function (e) {
      var firstInvalid = null;
      fields.forEach(function (field) {
        var ok = validateField(field);
        if (!ok && !firstInvalid) firstInvalid = field;
      });

      if (firstInvalid) {
        e.preventDefault();
        firstInvalid.focus();
        return;
      }

      var submitBtn = document.getElementById('contact-submit');
      if (submitBtn && !submitBtn.dataset.submitting) {
        e.preventDefault();
        submitBtn.dataset.submitting = 'true';
        submitBtn.classList.add('is-loading');
        var texts = submitBtn.querySelectorAll('.btn__text');
        texts.forEach(function (t) { t.textContent = 'Sending...'; });

        setTimeout(function () {
          submitBtn.classList.remove('is-loading');
          submitBtn.classList.add('is-sent');
          texts.forEach(function (t) { t.textContent = 'Sent!'; });
          setTimeout(function () {
            form.submit();
          }, 260);
        }, 380);
      }
    });
  }

  /* ══════════════════════════════════════════════
     IMAGE FALLBACKS (Gracefully handle offline / broken CDN links)
     ══════════════════════════════════════════════ */
  function initImageFallbacks() {
    var imgs = document.querySelectorAll('.product-card__img');
    imgs.forEach(function (img) {
      img.addEventListener('error', function () {
        var card = img.closest('.product-card');
        var name = card ? (card.querySelector('.product-card__name') || {}).textContent || 'Product' : 'Product';
        name = name.trim();
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
          '<rect width="400" height="300" fill="#EAE8E1"/>' +
          '<circle cx="200" cy="126" r="40" fill="none" stroke="#0E0E11" stroke-width="1.5" opacity="0.35"/>' +
          '<path d="M186 126h28M200 112v28" stroke="#0E0E11" stroke-width="1.5" stroke-linecap="round"/>' +
          '<text x="200" y="206" font-family="sans-serif" font-size="14" font-weight="bold" fill="#0E0E11" text-anchor="middle">' +
          name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') +
          '</text>' +
          '<text x="200" y="230" font-family="monospace" font-size="11" fill="#5B5B63" text-anchor="middle">SMART CABLE SERVICES</text>' +
          '</svg>';
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        img.classList.add('product-card__img--fallback');
      });
    });
  }

  /* ══════════════════════════════════════════════
     COUNTER ANIMATION (exported global)
     ══════════════════════════════════════════════ */
  window.animateCounter = function (el, target, duration) {
    duration = duration || 2000;
    var startTime = null;
    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / duration, 1);
      var value = Math.floor(progress * target);
      el.textContent = value + (el.dataset.suffix || '');
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = target + (el.dataset.suffix || '');
      }
    }
    requestAnimationFrame(step);
  };

  /* ── Fire ── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
