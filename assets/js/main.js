(() => {
  'use strict';

  const WA_NUMBER = '966566121354';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* ---------- WhatsApp links ---------- */
  document.querySelectorAll('[data-wa]').forEach((a) => {
    const msg = a.getAttribute('data-wa') || '';
    a.href = `https://wa.me/${WA_NUMBER}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`;
    a.target = '_blank';
    a.rel = 'noopener';
  });

  /* ---------- Year ---------- */
  const y = document.getElementById('year');
  if (y) y.textContent = Math.max(2026, new Date().getFullYear());

  /* ---------- Page load intro ---------- */
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-loaded')));

  /* ---------- Smooth scroll (Lenis, if available) ---------- */
  let lenis = null;
  if (!reduceMotion && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

  /* ---------- Header + nav ---------- */
  const header = document.getElementById('header');
  const nav = document.getElementById('nav');
  const menuBtn = document.getElementById('menuBtn');
  const fab = document.querySelector('.fab');

  const closeMenu = () => { nav.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); };
  menuBtn.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  });

  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      closeMenu();
      if (lenis) lenis.scrollTo(target, { offset: -72 });
      else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  /* ---------- Scroll-linked: header state, fab, parallax ---------- */
  const parallax = [...document.querySelectorAll('.contract img')];
  let ticking = false;
  const onScroll = () => {
    const sy = window.scrollY;
    header.classList.toggle('is-scrolled', sy > 12);
    fab.classList.toggle('is-visible', sy > window.innerHeight * 0.6);
    if (!reduceMotion) {
      const vh = window.innerHeight;
      parallax.forEach((img) => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const p = (r.top + r.height / 2 - vh / 2) / vh; // -1..1
        img.style.setProperty('--py', `${(-p * 6 - 6).toFixed(2)}%`);
      });
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- Active nav link ---------- */
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);
  const navObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === `#${en.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => navObs.observe(s));

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('.reveal:not(.hero .reveal)');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Counters ---------- */
  const counters = document.querySelectorAll('[data-count]');
  const countObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      const end = +el.dataset.count;
      countObs.unobserve(el);
      if (reduceMotion) { el.textContent = end; return; }
      const dur = 1600;
      const t0 = performance.now();
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const e = 1 - Math.pow(1 - k, 4);
        el.textContent = Math.round(end * e);
        if (k < 1) requestAnimationFrame(tick);
      };
      el.textContent = '0';
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  counters.forEach((c) => countObs.observe(c));

  /* ---------- Videos: play only when visible ---------- */
  const vids = document.querySelectorAll('video[data-autoplay], .hero__video');
  const vObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting) { const p = v.play(); if (p) p.catch(() => {}); }
      else v.pause();
    });
  }, { threshold: 0.25 });
  vids.forEach((v) => vObs.observe(v));

  /* ---------- Sound toggles ---------- */
  const ICON_MUTED = '<path d="M11 5 6 9H3v6h3l5 4V5zM23 9l-6 6m0-6 6 6"/>';
  const ICON_SOUND = '<path d="M11 5 6 9H3v6h3l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>';
  document.querySelectorAll('[data-sound]').forEach((btn) => {
    const v = btn.parentElement.querySelector('video');
    btn.addEventListener('click', () => {
      // mute all others first
      document.querySelectorAll('[data-sound]').forEach((b) => {
        const ov = b.parentElement.querySelector('video');
        if (ov !== v) { ov.muted = true; b.querySelector('svg').innerHTML = ICON_MUTED; b.setAttribute('aria-label', 'تشغيل الصوت'); }
      });
      v.muted = !v.muted;
      if (!v.muted) v.play().catch(() => {});
      btn.querySelector('svg').innerHTML = v.muted ? ICON_MUTED : ICON_SOUND;
      btn.setAttribute('aria-label', v.muted ? 'تشغيل الصوت' : 'كتم الصوت');
    });
  });

  /* ---------- FAQ: one open at a time ---------- */
  const faqs = document.querySelectorAll('.faq details');
  faqs.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) faqs.forEach((o) => { if (o !== d) o.open = false; });
  }));
})();
