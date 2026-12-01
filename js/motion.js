/**
 * Smart Cable Services — Gallery Mode Motion System (js/motion.js)
 * ──────────────────────────────────────────────────────────────────
 * REDUCED MOTION MANIFEST (prefers-reduced-motion: reduce):
 *   1. Lenis smooth scroll          -> Disabled; native instant/OS scrolling used.
 *   2. Custom dot/label cursor      -> Disabled; native OS cursor preserved.
 *   3. Film-grain noise overlay     -> Hidden & animation stopped (CSS).
 *   4. Cross-page View Transitions  -> Instant swap (all vt animations: none).
 *   5. Session preloader            -> Skipped entirely on initial render.
 *   6. Hero choreography & window   -> Static full visibility; highlighter scaleX(1);
 *                                      no scroll window scrub or odometer roll.
 *   7. Heading line-mask reveals    -> Simple opacity fade (0 -> 1), no translation.
 *   8. Image clip-path reveals      -> Simple opacity fade (0 -> 1), no scale/clip.
 *   9. Magnetic pull & label-roll   -> Disabled; static labels & zero pull.
 *  10. Brands opposing marquee      -> Static wrapped grid of 18 brands; clones hidden.
 *  11. Features stacking cards      -> Static vertical cards; SVG icons pre-drawn.
 *  12. App 3D tilt & levitation     -> Static centered mockup; ticker static & centered.
 *  13. Canvas Paper <-> Ink morph   -> Disabled; static theme background tokens.
 *  14. Mobile menu circular clip    -> Simple fast opacity fade.
 *  15. Footer wordmark char rise    -> Static full wordmark immediately visible.
 *  16. Channel Flip filtering       -> Instant show/hide without layout tweening.
 *  17. Tactile :active press scale  -> Disabled (transform: none).
 * ──────────────────────────────────────────────────────────────────
 */

const THEME_STORAGE_KEY = 'smartcable-theme';
const PRELOADER_SESSION_KEY = 'smartcable-preloader-seen';
const MAX_MAGNETIC_PULL = 8;

let initialized = false;
let lenisInstance = null;
let cursorInitialized = false;
let themeBound = false;
let navbarMotionBound = false;
let heroFlowBound = false;
let brandsMarqueeBound = false;
let featuresStoryBound = false;
let appShowcaseBound = false;
let footerMotionBound = false;
let trustIconsBound = false;
let visibilityBound = false;
let resizeBound = false;
let brandsVisible = true;
let tabHidden = false;

export function isReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function isFinePointer() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: fine)').matches
  );
}

function hasGSAP() {
  return typeof window !== 'undefined' && typeof window.gsap !== 'undefined';
}

function registerPlugins() {
  if (!hasGSAP()) return;
  const { gsap, ScrollTrigger, SplitText, Flip } = window;
  const plugins = [ScrollTrigger, SplitText, Flip].filter(Boolean);
  if (plugins.length) {
    gsap.registerPlugin(...plugins);
  }
}

/* ── Theme Management (Light / Dark) ── */
export function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'dark' || theme === 'light') {
    root.setAttribute('data-theme', theme);
  }
  const toggles = document.querySelectorAll('[data-theme-toggle]');
  const isDark = getEffectiveTheme() === 'dark';
  if (isDark) {
    root.style.setProperty('--canvas-morph', '0');
  } else if (initialized) {
    initCanvasMorph();
  }
  toggles.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(isDark));
    btn.setAttribute(
      'aria-label',
      isDark ? 'Switch to light gallery mode' : 'Switch to dark gallery mode'
    );
  });
}

export function getEffectiveTheme() {
  const explicit = document.documentElement.getAttribute('data-theme');
  if (explicit === 'dark' || explicit === 'light') return explicit;
  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

export function initTheme() {
  let saved = null;
  try {
    saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    saved = null;
  }

  if (saved === 'dark' || saved === 'light') {
    applyTheme(saved);
  } else {
    applyTheme(getEffectiveTheme());
  }

  if (!themeBound) {
    themeBound = true;
    document.addEventListener('click', (event) => {
      const toggle = event.target.closest('[data-theme-toggle]');
      if (!toggle) return;
      const next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        /* ignore storage restrictions */
      }
    });

    if (typeof window.matchMedia === 'function') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      const onSystemChange = (e) => {
        try {
          if (window.localStorage.getItem(THEME_STORAGE_KEY)) return;
        } catch {
          /* ignore */
        }
        applyTheme(e.matches ? 'dark' : 'light');
      };
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', onSystemChange);
      }
    }
  }
}

/* ── Lenis + ScrollTrigger Sync ── */
function initLenis() {
  if (isReducedMotion() || lenisInstance || typeof window.Lenis !== 'function') {
    return null;
  }

  const lenis = new window.Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.2,
  });

  lenisInstance = lenis;
  window.__smartcableLenis = lenis;

  if (hasGSAP() && window.ScrollTrigger) {
    lenis.on('scroll', window.ScrollTrigger.update);
    window.gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    window.gsap.ticker.lagSmoothing(0);
  } else {
    const raf = (time) => {
      lenis.raf(time);
      window.requestAnimationFrame(raf);
    };
    window.requestAnimationFrame(raf);
  }

  return lenis;
}

/* ── Reveal Lines (SplitText line-mask reveal) ── */
export function revealLines(el) {
  if (!el || el.dataset.linesBound === 'true') return;
  el.dataset.linesBound = 'true';

  if (!hasGSAP()) return;
  const { gsap, ScrollTrigger, SplitText } = window;

  if (isReducedMotion()) {
    gsap.fromTo(
      el,
      { opacity: 0 },
      {
        opacity: 1,
        duration: 0.45,
        ease: 'power2.out',
        clearProps: 'opacity',
        scrollTrigger: ScrollTrigger
          ? { trigger: el, start: 'top 90%', once: true }
          : undefined,
      }
    );
    return;
  }

  if (SplitText && typeof SplitText.create === 'function') {
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'line-mask',
      autoSplit: true,
      onSplit(self) {
        return gsap.from(self.lines, {
          yPercent: 108,
          opacity: 0,
          duration: 0.85,
          stagger: 0.08,
          ease: 'power4.out',
          clearProps: 'transform,opacity',
          scrollTrigger: ScrollTrigger
            ? {
                trigger: el,
                start: 'top 88%',
                once: true,
              }
            : undefined,
        });
      },
    });
  } else {
    gsap.from(el, {
      y: 28,
      opacity: 0,
      duration: 0.85,
      ease: 'power4.out',
      clearProps: 'transform,opacity',
      scrollTrigger: ScrollTrigger
        ? { trigger: el, start: 'top 88%', once: true }
        : undefined,
    });
  }
}

/* ── Reveal Image (clip-path inset + scale 1.15 -> 1) ── */
export function revealImage(el) {
  if (!el || el.dataset.imageBound === 'true') return;
  el.dataset.imageBound = 'true';

  if (!hasGSAP()) return;
  const { gsap, ScrollTrigger } = window;
  const img = el.tagName === 'IMG' ? el : el.querySelector('img');
  const radius = el.dataset.revealRadius || '28px';

  if (isReducedMotion()) {
    gsap.fromTo(
      el,
      { opacity: 0 },
      {
        opacity: 1,
        duration: 0.45,
        ease: 'power2.out',
        clearProps: 'opacity',
        scrollTrigger: ScrollTrigger
          ? { trigger: el, start: 'top 88%', once: true }
          : undefined,
      }
    );
    return;
  }

  const tl = gsap.timeline({
    scrollTrigger: ScrollTrigger
      ? {
          trigger: el,
          start: 'top 88%',
          once: true,
        }
      : undefined,
  });

  tl.fromTo(
    el,
    { clipPath: `inset(14% 0% 14% 0% round ${radius})` },
    {
      clipPath: `inset(0% 0% 0% 0% round ${radius})`,
      duration: 0.9,
      ease: 'power4.out',
      clearProps: 'clipPath',
    },
    0
  );

  if (img) {
    tl.fromTo(
      img,
      { scale: 1.15 },
      {
        scale: 1,
        duration: 0.9,
        ease: 'power4.out',
        clearProps: 'transform',
      },
      0
    );
  }
}

/* ── Label-Roll Markup Helper ── */
function prepareLabelRoll(el) {
  if (!el || el.dataset.labelRollReady === 'true') return;
  if (el.querySelector('.btn__label')) {
    el.dataset.labelRollReady = 'true';
    return;
  }

  const textNodes = Array.from(el.childNodes).filter(
    (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 0
  );

  if (textNodes.length !== 1) return;

  const textNode = textNodes[0];
  const labelText = textNode.textContent.trim();
  if (!labelText) return;

  const wrapper = document.createElement('span');
  wrapper.className = 'btn__label';

  const primary = document.createElement('span');
  primary.className = 'btn__text';
  primary.textContent = labelText;

  const clone = document.createElement('span');
  clone.className = 'btn__text btn__text--clone';
  clone.setAttribute('aria-hidden', 'true');
  clone.textContent = labelText;

  wrapper.append(primary, clone);
  el.replaceChild(wrapper, textNode);
  el.dataset.labelRollReady = 'true';
}

/* ── Magnetic Pull (max 8px) + Label Roll ── */
export function magnetic(el) {
  if (!el) return;
  prepareLabelRoll(el);

  if (el.dataset.magneticBound === 'true') return;
  el.dataset.magneticBound = 'true';

  if (isReducedMotion() || !isFinePointer()) return;

  const maxPull = Math.min(
    Number(el.dataset.magneticStrength) || MAX_MAGNETIC_PULL,
    MAX_MAGNETIC_PULL
  );

  let moveX = null;
  let moveY = null;

  if (hasGSAP()) {
    moveX = window.gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' });
    moveY = window.gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' });
  }

  const onMove = (e) => {
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    const tx = Math.max(-maxPull, Math.min(maxPull, relX * 2 * maxPull));
    const ty = Math.max(-maxPull, Math.min(maxPull, relY * 2 * maxPull));

    if (moveX && moveY) {
      moveX(tx);
      moveY(ty);
    } else {
      el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
    }
  };

  const onLeave = () => {
    if (moveX && moveY) {
      moveX(0);
      moveY(0);
    } else {
      el.style.transform = 'translate3d(0, 0, 0)';
    }
  };

  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerleave', onLeave);
}

/* ── Numeric Counter Animation ── */
export function counter(el, target) {
  if (!el || el.dataset.counterBound === 'true') return;
  el.dataset.counterBound = 'true';

  const parsedTarget =
    typeof target === 'number' ? target : parseFloat(el.dataset.counter || target);
  if (Number.isNaN(parsedTarget)) return;

  const prefix = el.dataset.prefix || '';
  const suffix = el.dataset.suffix || '';
  const decimals = Number(el.dataset.decimals) || 0;

  const format = (val) => {
    const num = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toString();
    return `${prefix}${num}${suffix}`;
  };

  if (isReducedMotion() || !hasGSAP()) {
    el.textContent = format(parsedTarget);
    return;
  }

  const { gsap, ScrollTrigger } = window;
  const state = { val: 0 };

  gsap.to(state, {
    val: parsedTarget,
    duration: 1.1,
    ease: 'power3.out',
    onUpdate: () => {
      el.textContent = format(state.val);
    },
    onComplete: () => {
      el.textContent = format(parsedTarget);
    },
    scrollTrigger: ScrollTrigger
      ? {
          trigger: el,
          start: 'top 90%',
          once: true,
        }
      : undefined,
  });
}

/* ── Custom Cursor (pointer: fine only) ── */
export function initCursor() {
  if (cursorInitialized || isReducedMotion() || !isFinePointer()) return;
  cursorInitialized = true;

  const cursor = document.createElement('div');
  cursor.className = 'gallery-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cursor);
  document.documentElement.classList.add('has-custom-cursor');

  let setX = (v) => {
    cursor.style.left = `${v}px`;
  };
  let setY = (v) => {
    cursor.style.top = `${v}px`;
  };

  if (hasGSAP()) {
    setX = window.gsap.quickTo(cursor, 'x', { duration: 0.16, ease: 'power3.out' });
    setY = window.gsap.quickTo(cursor, 'y', { duration: 0.16, ease: 'power3.out' });
    cursor.style.transform = 'translate3d(-50%, -50%, 0)';
  }

  let visible = false;

  document.addEventListener(
    'pointermove',
    (e) => {
      if (!visible) {
        visible = true;
        cursor.classList.add('is-visible');
      }
      setX(e.clientX);
      setY(e.clientY);
    },
    { passive: true }
  );

  document.addEventListener('pointerleave', () => {
    visible = false;
    cursor.classList.remove('is-visible', 'is-labeled');
    cursor.textContent = '';
  });

  document.addEventListener('pointerover', (e) => {
    const target = e.target.closest('[data-cursor]');
    if (!target) return;
    const label = (target.getAttribute('data-cursor') || '').trim();
    if (label) {
      cursor.textContent = label;
      cursor.classList.add('is-labeled');
    }
  });

  document.addEventListener('pointerout', (e) => {
    const target = e.target.closest('[data-cursor]');
    if (!target) return;
    const related = e.relatedTarget ? e.relatedTarget.closest('[data-cursor]') : null;
    if (related === target) return;
    if (related) {
      const nextLabel = (related.getAttribute('data-cursor') || '').trim();
      cursor.textContent = nextLabel;
      cursor.classList.toggle('is-labeled', Boolean(nextLabel));
    } else {
      cursor.classList.remove('is-labeled');
      cursor.textContent = '';
    }
  });
}

/* ── Navbar Scroll Progress & Sliding Volt Indicator ── */
export function initNavbarMotion() {
  const progressEl = document.getElementById('navbar-progress');
  const navWrap = document.querySelector('.navbar__nav-wrap');
  const navList = document.getElementById('navbar-nav');
  const indicator = document.getElementById('navbar-indicator');

  const updateProgress = () => {
    if (!progressEl) return;
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    progressEl.style.setProperty('--scroll-progress', progress.toFixed(4));
  };

  const positionIndicator = () => {
    if (!navWrap || !navList || !indicator) return;
    const active = navList.querySelector('.navbar__link--active');
    if (!active || active.classList.contains('navbar__link--highlight')) {
      indicator.classList.remove('is-visible');
      return;
    }
    const w = active.offsetWidth;
    if (!w) {
      indicator.classList.remove('is-visible');
      return;
    }
    const x = active.offsetLeft;
    indicator.style.width = `${w}px`;
    indicator.style.transform = `translate3d(${x}px, 0, 0)`;
    indicator.classList.add('is-visible');
  };

  if (!navbarMotionBound) {
    navbarMotionBound = true;

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateProgress();
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => {
      updateProgress();
      positionIndicator();
    });

    document.addEventListener('click', (e) => {
      const link = e.target.closest('.navbar__link');
      if (!link) return;
      window.requestAnimationFrame(positionIndicator);
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(positionIndicator).catch(() => {});
    }
  }

  if (navList && navList.dataset.indicatorObserved !== 'true') {
    navList.dataset.indicatorObserved = 'true';
    const mo = new MutationObserver(() => {
      positionIndicator();
    });
    mo.observe(navList, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  updateProgress();
  window.requestAnimationFrame(positionIndicator);
}

/* ── Scan & Bind Motion Targets (safe to re-run after partial injection) ── */
export function refreshBindings() {
  initNavbarMotion();
  document.querySelectorAll('[data-reveal-lines]').forEach((el) => revealLines(el));
  document.querySelectorAll('[data-reveal-image]').forEach((el) => revealImage(el));
  document.querySelectorAll('[data-magnetic], .btn').forEach((el) => magnetic(el));
  document.querySelectorAll('[data-counter]').forEach((el) => {
    counter(el, el.dataset.counter);
  });

  if (hasGSAP() && window.ScrollTrigger) {
    window.ScrollTrigger.refresh();
  }
}

/* ── Odometer Digit Columns ── */
function prepareOdometers() {
  const els = document.querySelectorAll('[data-odometer]');
  if (!els.length) return;

  els.forEach((el) => {
    if (el.dataset.odometerReady === 'true') return;
    el.dataset.odometerReady = 'true';
    const raw = (el.dataset.odometer || el.textContent || '0').trim();
    if (isReducedMotion()) {
      el.textContent = raw;
      return;
    }

    el.setAttribute('aria-label', raw);
    el.textContent = '';

    Array.from(raw).forEach((ch) => {
      if (!/\d/.test(ch)) {
        const span = document.createElement('span');
        span.textContent = ch;
        el.appendChild(span);
        return;
      }

      const digitBox = document.createElement('span');
      digitBox.className = 'odometer__digit';
      digitBox.setAttribute('aria-hidden', 'true');

      const track = document.createElement('span');
      track.className = 'odometer__track';
      track.dataset.targetDigit = ch;

      for (let d = 0; d <= 9; d++) {
        const cell = document.createElement('span');
        cell.textContent = String(d);
        track.appendChild(cell);
      }

      digitBox.appendChild(track);
      el.appendChild(digitBox);
    });
  });
}

function runOdometers() {
  const tracks = document.querySelectorAll('.odometer__track');
  tracks.forEach((track, idx) => {
    const target = Number(track.dataset.targetDigit || 0);
    window.requestAnimationFrame(() => {
      track.style.transitionDelay = `${idx * 90}ms`;
      track.style.transform = `translate3d(0, ${-target}em, 0)`;
    });
  });
}

/* ── Hero Scroll-Driven Window Expansion ── */
function initHeroWindowScroll() {
  if (isReducedMotion() || !hasGSAP() || !window.ScrollTrigger) return;
  const stage = document.getElementById('hero-stage');
  const win = document.getElementById('hero-window');
  const img = document.getElementById('hero-img');
  if (!stage || !win) return;

  const { gsap, ScrollTrigger } = window;
  ['hero-window-inset', 'hero-window-scale'].forEach((id) => {
    const existing = ScrollTrigger.getById(id);
    if (existing) existing.kill();
  });

  const gutterPx = () => {
    const container = document.querySelector('.hero__container');
    if (container) {
      const pad = parseFloat(window.getComputedStyle(container).paddingLeft);
      if (!Number.isNaN(pad) && pad > 0) return `${pad}px`;
    }
    return '24px';
  };

  gsap.fromTo(
    win,
    {
      '--window-inset': gutterPx,
      '--window-radius': '28px',
    },
    {
      '--window-inset': '0px',
      '--window-radius': '0px',
      ease: 'none',
      scrollTrigger: {
        id: 'hero-window-inset',
        trigger: stage,
        start: 'top 80%',
        end: 'top 15%',
        scrub: true,
        invalidateOnRefresh: true,
        onToggle: (self) => win.classList.toggle('is-animating', self.isActive),
      },
    }
  );

  if (img) {
    gsap.fromTo(
      img,
      { scale: 1.08 },
      {
        scale: 1,
        ease: 'none',
        immediateRender: false,
        scrollTrigger: {
          id: 'hero-window-scale',
          trigger: stage,
          start: 'top 85%',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
  }
}

/* ── Hero Load Choreography ── */
function runHeroIntro() {
  const hero = document.getElementById('hero');
  if (!hero) return;

  prepareOdometers();

  if (isReducedMotion() || !hasGSAP()) {
    runOdometers();
    return;
  }

  const { gsap } = window;
  const eyebrow = document.getElementById('hero-eyebrow');
  const lines = hero.querySelectorAll('#hero-title .hero__line');
  const highlighter = document.getElementById('hero-highlighter');
  const desc = document.getElementById('hero-description');
  const ctaCol = document.getElementById('hero-cta-col');
  const win = document.getElementById('hero-window');
  const img = document.getElementById('hero-img');
  const stats = document.getElementById('hero-stats');

  const tl = gsap.timeline({
    defaults: { ease: 'power4.out' },
    onComplete: () => {
      initHeroWindowScroll();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    },
  });

  if (eyebrow) {
    tl.fromTo(
      eyebrow,
      { y: 14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, clearProps: 'transform,opacity' },
      0
    );
  }

  if (lines.length) {
    tl.fromTo(
      lines,
      { yPercent: 108, opacity: 0 },
      {
        yPercent: 0,
        opacity: 1,
        duration: 0.85,
        stagger: 0.08,
        clearProps: 'transform,opacity',
      },
      0
    );
  }

  if (highlighter) {
    tl.fromTo(
      highlighter,
      { scaleX: 0 },
      { scaleX: 1, duration: 0.65, ease: 'power3.out' },
      0.5
    );
  }

  if (desc) {
    tl.fromTo(
      desc,
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.65, clearProps: 'transform,opacity' },
      0.6
    );
  }

  if (ctaCol) {
    tl.fromTo(
      ctaCol,
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.65, clearProps: 'transform,opacity' },
      0.7
    );
  }

  if (win) {
    tl.fromTo(
      win,
      { clipPath: 'inset(14% var(--window-inset) 14% var(--window-inset) round var(--window-radius))', opacity: 0.6 },
      {
        clipPath: 'inset(0% var(--window-inset) 0% var(--window-inset) round var(--window-radius))',
        opacity: 1,
        duration: 0.9,
        clearProps: 'clipPath,opacity',
      },
      0.8
    );
  }

  if (img) {
    tl.fromTo(
      img,
      { scale: 1.15 },
      { scale: 1.08, duration: 0.95 },
      0.8
    );
  }

  if (stats) {
    tl.fromTo(
      stats,
      { y: 18, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, clearProps: 'transform,opacity' },
      1.0
    );
    tl.call(() => runOdometers(), null, 1.0);
  } else {
    tl.call(() => runOdometers(), null, 1.0);
  }
}

/* ── Session Preloader (<= 1.6s total, once per session) ── */
function initPreloaderAndHero() {
  if (heroFlowBound) return;
  heroFlowBound = true;

  const preloader = document.getElementById('preloader');
  const counterEl = document.getElementById('preloader-counter');

  let alreadySeen = false;
  try {
    alreadySeen = window.sessionStorage.getItem(PRELOADER_SESSION_KEY) === '1';
  } catch {
    alreadySeen = true;
  }

  if (!preloader || alreadySeen || isReducedMotion() || !hasGSAP()) {
    if (preloader) preloader.remove();
    document.documentElement.classList.add('preloader-skip');
    runHeroIntro();
    return;
  }

  try {
    window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
  } catch {
    /* ignore storage errors */
  }

  const { gsap } = window;
  const state = { pct: 0 };
  let heroTriggered = false;

  const tl = gsap.timeline({
    onComplete: () => {
      preloader.remove();
    },
  });

  tl.to(state, {
    pct: 100,
    duration: 0.95,
    ease: 'power2.inOut',
    onUpdate: () => {
      const val = Math.round(state.pct);
      if (counterEl) counterEl.textContent = String(val).padStart(3, '0');
      preloader.style.setProperty('--preloader-progress', (state.pct / 100).toFixed(4));
    },
  });

  tl.to(
    preloader,
    {
      clipPath: 'inset(0% 0% 100% 0%)',
      duration: 0.6,
      ease: 'power4.inOut',
      onStart: () => {
        if (!heroTriggered) {
          heroTriggered = true;
          runHeroIntro();
        }
      },
    },
    0.98
  );
}

/* ── Velocity-Reactive Opposing Brands Marquee ── */
export function initBrandsMarquee() {
  if (brandsMarqueeBound || isReducedMotion()) return;
  const rows = Array.from(document.querySelectorAll('[data-marquee-row]'));
  if (!rows.length) return;
  brandsMarqueeBound = true;

  const tracks = rows
    .map((row) => {
      const track = row.querySelector('.channels__marquee');
      if (!track) return null;

      /* Ensure seamless clone if components.js hasn't run yet */
      if (track.dataset.cloned !== 'true') {
        track.dataset.cloned = 'true';
        const originals = Array.from(track.children);
        originals.forEach((child) => {
          const clone = child.cloneNode(true);
          clone.classList.add('is-clone');
          clone.setAttribute('aria-hidden', 'true');
          track.appendChild(clone);
        });
      }

      const dir = Number(track.dataset.marqueeDir) || -1;
      const state = {
        row,
        track,
        dir,
        halfWidth: Math.max(1, track.scrollWidth / 2),
        x: dir > 0 ? -Math.max(1, track.scrollWidth / 2) : 0,
        hovered: false,
        pauseFactor: 1,
      };

      row.addEventListener('pointerover', (e) => {
        if (e.target.closest('.channel-logo')) state.hovered = true;
      });
      row.addEventListener('pointerout', (e) => {
        if (!e.target.closest('.channel-logo')) return;
        const related = e.relatedTarget ? e.relatedTarget.closest('.channel-logo') : null;
        if (!related || !row.contains(related)) state.hovered = false;
      });

      return state;
    })
    .filter(Boolean);

  if (!tracks.length) return;

  const measure = () => {
    tracks.forEach((t) => {
      const hw = t.track.scrollWidth / 2;
      if (hw > 10) t.halfWidth = hw;
    });
  };

  window.addEventListener('resize', measure);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measure).catch(() => {});
  }

  let lastScrollY = window.scrollY;
  let smoothVelocity = 0;
  let lastTime = performance.now();
  const BASE_PX_PER_SEC = 52;

  const tick = (nowMs) => {
    if (tabHidden || !brandsVisible) {
      lastTime = nowMs;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTime) / 1000));
    lastTime = nowMs;

    let rawVel = 0;
    if (window.__smartcableLenis && typeof window.__smartcableLenis.velocity === 'number') {
      rawVel = window.__smartcableLenis.velocity;
    } else {
      const dy = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      rawVel = dy * 0.45;
    }

    smoothVelocity += (rawVel - smoothVelocity) * 0.1;
    const speedBoost = 1 + Math.min(Math.abs(smoothVelocity) * 0.14, 4.5);
    const targetSkew = Math.max(-5, Math.min(5, smoothVelocity * 0.22));

    tracks.forEach((t) => {
      const targetPause = t.hovered ? 0 : 1;
      t.pauseFactor += (targetPause - t.pauseFactor) * 0.12;

      const step = BASE_PX_PER_SEC * dt * speedBoost * t.pauseFactor * t.dir;
      t.x += step;

      if (t.x <= -t.halfWidth) t.x += t.halfWidth;
      if (t.x >= 0) t.x -= t.halfWidth;

      const skew = targetSkew * t.dir * t.pauseFactor;
      t.track.style.transform = `translate3d(${t.x.toFixed(2)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
    });
  };

  if (hasGSAP()) {
    window.gsap.ticker.add((time) => tick(time * 1000));
  } else {
    const loop = (now) => {
      tick(now);
      window.requestAnimationFrame(loop);
    };
    window.requestAnimationFrame(loop);
  }
}

/* ── Sticky Stacking-Cards Story (#features) ── */
export function initFeaturesStory() {
  if (featuresStoryBound) return;
  const stack = document.getElementById('features-stack');
  if (!stack) return;
  featuresStoryBound = true;

  const cards = Array.from(stack.querySelectorAll('.feature-card'));
  const counterEl = document.getElementById('features-counter-current');
  if (!cards.length) return;

  if (isReducedMotion() || !hasGSAP() || !window.ScrollTrigger) {
    return;
  }

  const { gsap, ScrollTrigger } = window;

  const prepareStrokes = (card) => {
    const shapes = card.querySelectorAll(
      '.feature-card__icon-svg path, .feature-card__icon-svg circle, .feature-card__icon-svg rect, .feature-card__icon-svg polygon, .feature-card__icon-svg polyline, .feature-card__icon-svg line'
    );
    shapes.forEach((shape) => {
      try {
        const len = typeof shape.getTotalLength === 'function' ? shape.getTotalLength() : 0;
        if (len > 0) {
          shape.style.strokeDasharray = `${len}`;
          shape.style.strokeDashoffset = `${len}`;
        }
      } catch {
        /* ignore non-measurable SVG primitives */
      }
    });
    return shapes;
  };

  const cardShapes = cards.map((card) => prepareStrokes(card));

  const drawIcon = (idx) => {
    const card = cards[idx];
    const shapes = cardShapes[idx];
    if (!card || !shapes || !shapes.length || card.dataset.iconDrawn === 'true') return;
    card.dataset.iconDrawn = 'true';
    gsap.to(shapes, {
      strokeDashoffset: 0,
      duration: 0.9,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'strokeDasharray,strokeDashoffset',
    });
  };

  const setActiveCounter = (idx) => {
    if (!counterEl) return;
    counterEl.textContent = String(idx + 1).padStart(2, '0');
  };

  const mm = gsap.matchMedia();

  /* Desktop: sticky physical stack + counter sync + icon draw-in */
  mm.add('(min-width: 1024px)', () => {
    cards.forEach((card, idx) => {
      ScrollTrigger.create({
        trigger: card,
        start: 'top 55%',
        end: 'bottom 45%',
        onEnter: () => {
          setActiveCounter(idx);
          drawIcon(idx);
        },
        onEnterBack: () => {
          setActiveCounter(idx);
          drawIcon(idx);
        },
      });

      const nextCard = cards[idx + 1];
      if (nextCard) {
        gsap.to(card, {
          scale: 0.94,
          opacity: 0.72,
          ease: 'none',
          scrollTrigger: {
            trigger: nextCard,
            start: 'top 82%',
            end: 'top 25%',
            scrub: true,
          },
        });
      }
    });
  });

  /* Mobile: simple vertical list with fade-up + icon draw-in (no pinning) */
  mm.add('(max-width: 1023px)', () => {
    cards.forEach((card, idx) => {
      gsap.fromTo(
        card,
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          ease: 'power4.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: card,
            start: 'top 85%',
            once: true,
            onEnter: () => {
              setActiveCounter(idx);
              drawIcon(idx);
            },
          },
        }
      );
    });
  });
}

/* ── Mobile App Volt Showcase (#app) ── */
export function initAppShowcase() {
  if (appShowcaseBound) return;
  const appEl = document.getElementById('app');
  if (!appEl) return;
  appShowcaseBound = true;

  const stage = document.getElementById('app-stage');
  const enter = document.getElementById('app-enter');
  const tilt = document.getElementById('app-tilt');
  const watermark = document.getElementById('app-watermark');

  if (isReducedMotion() || !hasGSAP()) {
    return;
  }

  const { gsap, ScrollTrigger } = window;

  /* 1. Phone scroll entrance: rotate(-12deg) -> 0 + translateY -> start levitation */
  if (enter && stage) {
    gsap.fromTo(
      enter,
      { rotate: -12, y: 64, opacity: 0 },
      {
        rotate: 0,
        y: 0,
        opacity: 1,
        duration: 1.0,
        ease: 'power4.out',
        clearProps: 'transform,opacity',
        scrollTrigger: ScrollTrigger
          ? {
              trigger: appEl,
              start: 'top 72%',
              once: true,
            }
          : undefined,
        onComplete: () => {
          stage.classList.add('is-floating');
        },
      }
    );
  }

  /* 2. Outlined "APP" watermark slower vertical parallax */
  if (watermark && ScrollTrigger) {
    gsap.fromTo(
      watermark,
      { yPercent: -16 },
      {
        yPercent: 18,
        ease: 'none',
        scrollTrigger: {
          trigger: appEl,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
  }

  /* 3. Pointer 3D tilt (pointer: fine only, max 8deg) */
  if (tilt && isFinePointer()) {
    const MAX_TILT = 8;
    const rotX = gsap.quickTo(tilt, 'rotateX', { duration: 0.45, ease: 'power3.out' });
    const rotY = gsap.quickTo(tilt, 'rotateY', { duration: 0.45, ease: 'power3.out' });

    appEl.addEventListener('pointermove', (e) => {
      const rect = appEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      rotY(Math.max(-MAX_TILT, Math.min(MAX_TILT, nx * MAX_TILT)));
      rotX(Math.max(-MAX_TILT, Math.min(MAX_TILT, -ny * MAX_TILT)));
    });

    appEl.addEventListener('pointerleave', () => {
      rotX(0);
      rotY(0);
    });
  }
}

/* ── Footer Giant Wordmark Letter Rise & Back-to-Top ── */
export function initFooterMotion() {
  const footer = document.getElementById('main-footer');
  if (!footer || footerMotionBound) return;
  footerMotionBound = true;

  const backTop = document.getElementById('footer-back-top');
  if (backTop) {
    backTop.addEventListener('click', () => {
      if (window.__smartcableLenis && typeof window.__smartcableLenis.scrollTo === 'function') {
        window.__smartcableLenis.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: isReducedMotion() ? 'auto' : 'smooth' });
      }
    });
  }

  const wordmark = document.getElementById('footer-wordmark');
  if (!wordmark || isReducedMotion() || !hasGSAP()) return;

  const text = (wordmark.textContent || '').trim();
  if (!text) return;

  wordmark.textContent = '';
  const chars = [];
  Array.from(text).forEach((ch) => {
    const mask = document.createElement('span');
    mask.className = 'footer__char-mask';
    const span = document.createElement('span');
    span.className = 'footer__char';
    span.textContent = ch === ' ' ? '\u00A0' : ch;
    mask.appendChild(span);
    wordmark.appendChild(mask);
    chars.push(span);
  });

  const { gsap, ScrollTrigger } = window;
  gsap.fromTo(
    chars,
    { yPercent: 112, opacity: 0 },
    {
      yPercent: 0,
      opacity: 1,
      duration: 0.8,
      stagger: 0.025,
      ease: 'power4.out',
      clearProps: 'transform,opacity',
      scrollTrigger: ScrollTrigger
        ? {
            trigger: wordmark,
            start: 'top 92%',
            once: true,
          }
        : undefined,
    }
  );
}

/* ── Subscribe Page Trust Icon Stroke Draw-In ── */
export function initSubscribeTrustIcons() {
  if (trustIconsBound) return;
  const trust = document.getElementById('sub-trust');
  if (!trust) return;
  trustIconsBound = true;

  if (isReducedMotion() || !hasGSAP()) return;

  const { gsap } = window;
  const shapes = Array.from(
    trust.querySelectorAll('.trust-item__svg path, .trust-item__svg circle, .trust-item__svg polygon, .trust-item__svg polyline')
  );
  if (!shapes.length) return;

  shapes.forEach((shape) => {
    try {
      const len = typeof shape.getTotalLength === 'function' ? shape.getTotalLength() : 0;
      if (len > 0) {
        shape.style.strokeDasharray = `${len}`;
        shape.style.strokeDashoffset = `${len}`;
      }
    } catch {
      /* ignore non-measurable primitives */
    }
  });

  gsap.to(shapes, {
    strokeDashoffset: 0,
    duration: 0.9,
    stagger: 0.1,
    delay: 0.2,
    ease: 'power3.out',
    clearProps: 'strokeDasharray,strokeDashoffset',
  });
}

/* ── Canvas Paper <-> Ink Smooth Morph on Scroll ── */
export function initCanvasMorph() {
  if (isReducedMotion() || !hasGSAP() || !window.ScrollTrigger) return;
  const { ScrollTrigger } = window;
  const root = document.documentElement;

  /* Kill existing morph triggers cleanly before rebuilding */
  ScrollTrigger.getAll().forEach((st) => {
    if (st.vars && typeof st.vars.id === 'string' && st.vars.id.indexOf('canvas-morph-') === 0) {
      st.kill();
    }
  });

  if (getEffectiveTheme() === 'dark') {
    root.style.setProperty('--canvas-morph', '0');
    return;
  }

  const inkTargets = Array.from(document.querySelectorAll('#brands, .contact-panel, #main-footer'));
  if (!inkTargets.length) return;

  const weights = new Array(inkTargets.length).fill(0);
  const applyMaxWeight = () => {
    if (getEffectiveTheme() === 'dark') {
      root.style.setProperty('--canvas-morph', '0');
      return;
    }
    const val = Math.max(0, Math.min(1, Math.max(...weights)));
    root.style.setProperty('--canvas-morph', val.toFixed(3));
  };

  inkTargets.forEach((el, idx) => {
    ScrollTrigger.create({
      id: `canvas-morph-${idx}`,
      trigger: el,
      start: 'top 85%',
      end: 'bottom 15%',
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        /* Smooth ramp in (0..0.22), full hold (0.22..0.78), smooth ramp out (0.78..1) */
        let w = 1;
        if (p < 0.22) w = p / 0.22;
        else if (p > 0.78) w = (1 - p) / 0.22;
        weights[idx] = Math.max(0, Math.min(1, w));
        applyMaxWeight();
      },
      onLeave: () => {
        weights[idx] = 0;
        applyMaxWeight();
      },
      onLeaveBack: () => {
        weights[idx] = 0;
        applyMaxWeight();
      },
    });
  });
}

/* ── Offscreen & Hidden-Tab Pausing Controller ── */
function initVisibilityController() {
  if (visibilityBound) return;
  visibilityBound = true;

  const syncTabState = () => {
    tabHidden = Boolean(document.hidden);
    document.documentElement.classList.toggle('is-tab-hidden', tabHidden);
    if (lenisInstance) {
      if (tabHidden && typeof lenisInstance.stop === 'function') lenisInstance.stop();
      else if (!tabHidden && typeof lenisInstance.start === 'function') lenisInstance.start();
    }
  };

  document.addEventListener('visibilitychange', syncTabState);
  syncTabState();

  if (typeof window.IntersectionObserver === 'function') {
    const io = new window.IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target.id === 'brands') {
            brandsVisible = entry.isIntersecting;
          } else if (entry.target.id === 'app') {
            entry.target.classList.toggle('is-offscreen', !entry.isIntersecting);
          }
        });
      },
      { threshold: 0 }
    );

    const observeTargets = () => {
      const brandsEl = document.getElementById('brands');
      const appEl = document.getElementById('app');
      if (brandsEl && brandsEl.dataset.visObserved !== 'true') {
        brandsEl.dataset.visObserved = 'true';
        io.observe(brandsEl);
      }
      if (appEl && appEl.dataset.visObserved !== 'true') {
        appEl.dataset.visObserved = 'true';
        io.observe(appEl);
      }
    };

    observeTargets();
    document.addEventListener('smartcable:components-ready', observeTargets);
  }
}

/* ── Clean Resize Handler (Kills & Rebuilds ScrollTriggers) ── */
function initResizeCleanup() {
  if (resizeBound) return;
  resizeBound = true;

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      initHeroWindowScroll();
      initCanvasMorph();
      if (hasGSAP() && window.ScrollTrigger) {
        window.ScrollTrigger.refresh();
      }
    }, 180);
  });
}

/* ── Main Entry Point (called after components load) ── */
export function init() {
  initTheme();

  if (!initialized) {
    initialized = true;
    document.documentElement.classList.add('motion-ready');
    registerPlugins();
    initLenis();
    initCursor();
    initVisibilityController();
    initPreloaderAndHero();
    initBrandsMarquee();
    initFeaturesStory();
    initAppShowcase();
    initFooterMotion();
    initSubscribeTrustIcons();
    initCanvasMorph();
    initResizeCleanup();

    /* Re-scan whenever dynamic navbar/footer partials finish mounting */
    document.addEventListener('smartcable:components-ready', () => {
      initTheme();
      initBrandsMarquee();
      initFeaturesStory();
      initAppShowcase();
      initFooterMotion();
      initSubscribeTrustIcons();
      initCanvasMorph();
      refreshBindings();
    });
  }

  refreshBindings();
}

export default {
  init,
  initTheme,
  initCursor,
  refreshBindings,
  revealLines,
  revealImage,
  magnetic,
  counter,
  isReducedMotion,
};
