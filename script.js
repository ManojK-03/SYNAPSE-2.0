/* =====================================================================
   SYNAPSE — script.js (vanilla JS, no dependencies)
   1 Helpers   2 Theme   3 Images   4 Navigation   5 Reveal & counters
   6 Hero text 7 Neural canvas   8 Spotlight   9 Cursor   10 Forms & misc
   ===================================================================== */
(() => {
  'use strict';

  /* ---------- 1. HELPERS ---------- */
  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduceMotion = motionQuery.matches;
  const onMotionChange = (e) => {
    reduceMotion = e.matches;
    document.dispatchEvent(new CustomEvent('synapse:motion'));
  };
  motionQuery.addEventListener ? motionQuery.addEventListener('change', onMotionChange) : motionQuery.addListener(onMotionChange);

  const rafThrottle = (fn) => {
    let queued = false;
    return (...args) => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; fn(...args); });
    };
  };

  /* ---------- 2. THEME ---------- */
  const THEME_KEY = 'synapse-theme';
  const themeBtn = $('#themeToggle');
  const metaTheme = $('meta[name="theme-color"]');
  const logo = $('#siteLogo');
  const logoDarkSrc = logo ? logo.getAttribute('src') : '';
  const logoLightSrc = logo ? (logo.dataset.lightSrc || '') : '';

  function swapLogo(theme) {
    if (!logo || !logoLightSrc) return;
    const next = theme === 'light' ? logoLightSrc : logoDarkSrc;
    if (logo.getAttribute('src') !== next) logo.setAttribute('src', next);
  }

  function applyTheme(theme, { animate = true, persist = true } = {}) {
    if (animate && !reduceMotion) {
      root.classList.add('theme-switching');
      clearTimeout(applyTheme.timer);
      applyTheme.timer = setTimeout(() => root.classList.remove('theme-switching'), 600);
    }
    root.setAttribute('data-theme', theme);
    if (persist) { try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* storage unavailable */ } }
    if (metaTheme) metaTheme.setAttribute('content', theme === 'light' ? '#F3F5F9' : '#08090D');
    if (themeBtn) themeBtn.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    swapLogo(theme);
    document.dispatchEvent(new CustomEvent('synapse:theme', { detail: theme }));
  }

  const currentTheme = () => (root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
  applyTheme(currentTheme(), { animate: false, persist: false });

  if (themeBtn) themeBtn.addEventListener('click', () => applyTheme(currentTheme() === 'light' ? 'dark' : 'light'));

  // Keep multiple open tabs in sync
  window.addEventListener('storage', (e) => {
    if (e.key === THEME_KEY && (e.newValue === 'light' || e.newValue === 'dark')) applyTheme(e.newValue, { persist: false });
  });

  /* ---------- 3. IMAGE FALLBACKS (logo, avatars, project previews) ---------- */
  function bindImage(img) {
    const slot = img.closest('.brand-logo');
    const ok = () => { img.removeAttribute('data-state'); if (slot) slot.classList.remove('is-placeholder'); };
    const fail = () => { img.setAttribute('data-state', 'error'); if (slot) slot.classList.add('is-placeholder'); };
    img.addEventListener('load', ok);
    img.addEventListener('error', fail);
    if (img.complete) (img.naturalWidth > 0 ? ok : fail)();
  }
  $$('img').forEach(bindImage);

  /* ---------- 4. NAVIGATION ---------- */
  const nav = $('#nav');
  const burger = $('#navToggle');
  const menu = $('#navMenu');
  const progress = $('.scroll-progress span');
  const backTop = $('#backTop');

  const onScroll = rafThrottle(() => {
    const y = window.scrollY;
    if (nav) nav.classList.toggle('is-scrolled', y > 12);
    if (backTop) backTop.classList.toggle('is-visible', y > 700);
    if (progress) {
      const max = root.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    }
  });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    if (!menu || !burger) return;
    menu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    root.classList.toggle('menu-open', open);
  }
  if (burger) burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  if (menu) menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && burger && burger.getAttribute('aria-expanded') === 'true') { setMenu(false); burger.focus(); }
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 900) setMenu(false); });

  // Smooth anchors are handled by CSS; just ignore empty "#" placeholder links.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href="#"]');
    if (a) e.preventDefault();
  });

  if (backTop) backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

  // Scrollspy
  const navLinks = $$('.nav-links a');
  const spySections = $$('main section[id]');
  if ('IntersectionObserver' in window && navLinks.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach((a) => {
          const active = a.getAttribute('href') === `#${id}`;
          a.classList.toggle('is-active', active);
          if (active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    spySections.forEach((s) => spy.observe(s));
  }

  /* ---------- 5. REVEAL & COUNTERS ---------- */
  $$('[data-stagger]').forEach((group) => {
    const cols = parseInt(group.dataset.stagger, 10) || 4;
    Array.from(group.children).forEach((child, i) => child.style.setProperty('--d', i % cols));
  });

  const revealTargets = $$('.reveal, [data-stagger] > *');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
  }

  function countUp(el) {
    const end = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    if (Number.isNaN(end)) return;
    if (reduceMotion) { el.textContent = end + suffix; return; }
    const start = performance.now();
    const dur = 1500;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(end * eased) + (t === 1 ? suffix : '');
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  const counters = $$('[data-count]');
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { countUp(entry.target); obs.unobserve(entry.target); } });
    }, { threshold: 0.6 });
    counters.forEach((c) => cio.observe(c));
  }

  /* ---------- 6. HERO TEXT & TICKER ---------- */
  const typedEl = $('#typed');
  if (typedEl) {
    const words = (typedEl.dataset.words || '').split('|').filter(Boolean);
    if (words.length > 1 && !reduceMotion) {
      let w = 0, c = words[0].length, deleting = true;
      const tick = () => {
        if (reduceMotion) { typedEl.textContent = words[0]; return; }
        const word = words[w];
        c += deleting ? -1 : 1;
        typedEl.textContent = word.slice(0, c);
        let delay = deleting ? 28 : 60;
        if (!deleting && c === word.length) { deleting = true; delay = 1800; }
        else if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; delay = 320; }
        setTimeout(tick, delay);
      };
      setTimeout(tick, 2200);
    }
  }

  const marqueeInner = $('.marquee-inner');
  if (marqueeInner && marqueeInner.firstElementChild) {
    const clone = marqueeInner.firstElementChild.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    marqueeInner.appendChild(clone);
  }

  /* ---------- 7. NEURAL NETWORK CANVAS ---------- */
  class NeuralField {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.o = Object.assign({ density: 15000, min: 26, max: 95, link: 150, speed: 14, pointerRadius: 170 }, opts);
      this.nodes = [];
      this.pulses = [];
      this.pointer = { x: 0, y: 0, active: false };
      this.running = false;
      this.visible = false;
      this.last = 0;
      this.spawn = 0.4;
      this.loop = this.loop.bind(this);
      this.readColors();
      this.resize();

      if ('ResizeObserver' in window) new ResizeObserver(rafThrottle(() => this.resize())).observe(canvas);
      else window.addEventListener('resize', rafThrottle(() => this.resize()));

      const host = canvas.closest('section') || canvas.parentElement;
      host.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const r = canvas.getBoundingClientRect();
        this.pointer.x = e.clientX - r.left;
        this.pointer.y = e.clientY - r.top;
        this.pointer.active = true;
      }, { passive: true });
      host.addEventListener('pointerleave', () => { this.pointer.active = false; });

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.sync(); }).observe(canvas);
      } else { this.visible = true; }

      document.addEventListener('visibilitychange', () => this.sync());
      document.addEventListener('synapse:motion', () => this.sync());
      document.addEventListener('synapse:theme', () => { this.readColors(); if (!this.running) this.draw(); });
      this.sync();
    }

    readColors() {
      const cs = getComputedStyle(root);
      this.col = {
        node: cs.getPropertyValue('--node-rgb').trim() || '140,170,255',
        link: cs.getPropertyValue('--link-rgb').trim() || '110,140,255',
        pulse: cs.getPropertyValue('--pulse-rgb').trim() || '53,214,232',
      };
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = rect.width;
      this.h = rect.height;
      this.canvas.width = Math.round(this.w * dpr);
      this.canvas.height = Math.round(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.link = this.w < 640 ? this.o.link * 0.72 : this.o.link;

      const target = Math.max(this.o.min, Math.min(this.o.max, Math.round((this.w * this.h) / this.o.density)));
      while (this.nodes.length < target) this.nodes.push(this.makeNode());
      this.nodes.length = Math.min(this.nodes.length, target);
      this.nodes.forEach((n) => { n.x = Math.min(n.x, this.w); n.y = Math.min(n.y, this.h); });
      this.pulses = [];
      if (!this.running) this.draw();
    }

    makeNode() {
      const a = Math.random() * Math.PI * 2;
      const s = this.o.speed * (0.4 + Math.random() * 0.9);
      return { x: Math.random() * this.w, y: Math.random() * this.h, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 1 + Math.random() * 1.3, flash: 0 };
    }

    fire(node, hops = 3, from = null) {
      if (this.pulses.length > 14) return;
      const L2 = this.link * this.link;
      const near = [];
      for (const n of this.nodes) {
        if (n === node || n === from) continue;
        const dx = n.x - node.x, dy = n.y - node.y;
        if (dx * dx + dy * dy < L2) near.push(n);
      }
      if (!near.length) return;
      const to = near[(Math.random() * near.length) | 0];
      const dist = Math.hypot(to.x - node.x, to.y - node.y);
      this.pulses.push({ a: node, b: to, t: 0, dur: Math.max(0.25, dist / (150 + Math.random() * 80)), hops });
    }

    update(dt) {
      const { w, h, pointer: p } = this;
      const R = this.o.pointerRadius;
      for (const n of this.nodes) {
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        if (n.x < 0) { n.x = 0; n.vx = Math.abs(n.vx); } else if (n.x > w) { n.x = w; n.vx = -Math.abs(n.vx); }
        if (n.y < 0) { n.y = 0; n.vy = Math.abs(n.vy); } else if (n.y > h) { n.y = h; n.vy = -Math.abs(n.vy); }
        n.flash = Math.max(0, n.flash - dt * 1.8);
        if (p.active) { // gentle pull toward the pointer
          const dx = p.x - n.x, dy = p.y - n.y, d = Math.hypot(dx, dy);
          if (d < R && d > 1) { const f = (1 - d / R) * 20 * dt; n.x += (dx / d) * f; n.y += (dy / d) * f; }
        }
      }

      this.spawn -= dt;
      if (this.spawn <= 0 && this.nodes.length) {
        this.spawn = 0.45 + Math.random() * 0.8;
        this.fire(this.nodes[(Math.random() * this.nodes.length) | 0]);
      }

      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const pl = this.pulses[i];
        pl.t += dt / pl.dur;
        if (pl.t >= 1) {
          pl.b.flash = 1;
          this.pulses.splice(i, 1);
          if (pl.hops > 0 && Math.random() < 0.72) this.fire(pl.b, pl.hops - 1, pl.a);
        }
      }
    }

    draw() {
      const { ctx, w, h, nodes, col, pointer: p } = this;
      if (!w) return;
      ctx.clearRect(0, 0, w, h);
      const L = this.link, L2 = L * L;

      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 > L2) continue;
          ctx.strokeStyle = `rgba(${col.link},${((1 - Math.sqrt(d2) / L) * 0.34).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }

      if (p.active && !reduceMotion) { // pointer "connects" to nearby nodes
        const R = this.o.pointerRadius;
        for (const n of nodes) {
          const d = Math.hypot(n.x - p.x, n.y - p.y);
          if (d > R) continue;
          ctx.strokeStyle = `rgba(${col.pulse},${((1 - d / R) * 0.6).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(n.x, n.y); ctx.stroke();
        }
      }

      for (const n of nodes) {
        ctx.fillStyle = `rgba(${col.node},${(0.5 + n.flash * 0.5).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + n.flash * 2.2, 0, 6.2832); ctx.fill();
        if (n.flash > 0.05) {
          ctx.fillStyle = `rgba(${col.pulse},${(n.flash * 0.16).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(n.x, n.y, 12 + n.flash * 6, 0, 6.2832); ctx.fill();
        }
      }

      for (const pl of this.pulses) {
        const tx = pl.b.x - pl.a.x, ty = pl.b.y - pl.a.y, len = Math.hypot(tx, ty) || 1;
        const x = pl.a.x + tx * pl.t, y = pl.a.y + ty * pl.t;
        const tail = Math.min(18, len * pl.t);
        ctx.strokeStyle = `rgba(${col.pulse},.55)`;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x - (tx / len) * tail, y - (ty / len) * tail); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = `rgb(${col.pulse})`;
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.2832); ctx.fill();
      }
    }

    loop(now) {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
      this.last = now;
      this.update(dt);
      this.draw();
      this.raf = requestAnimationFrame(this.loop);
    }

    sync() {
      const shouldRun = this.visible && !document.hidden && !reduceMotion;
      if (shouldRun && !this.running) {
        this.running = true;
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.loop);
      } else if (!shouldRun) {
        this.running = false;
        cancelAnimationFrame(this.raf);
        this.pulses = [];
        this.draw();
      }
    }
  }

  const heroCanvas = $('#heroCanvas');
  if (heroCanvas && heroCanvas.getContext) new NeuralField(heroCanvas, { density: 15500, max: 95, link: 150 });
  const joinCanvas = $('#joinCanvas');
  if (joinCanvas && joinCanvas.getContext) new NeuralField(joinCanvas, { density: 11000, min: 18, max: 55, link: 120, speed: 10, pointerRadius: 140 });

  // Pause the About diagram's SMIL pulses for reduced motion
  const networkSvg = $('.network');
  const syncSvgMotion = () => {
    if (networkSvg && networkSvg.pauseAnimations) { reduceMotion ? networkSvg.pauseAnimations() : networkSvg.unpauseAnimations(); }
  };
  syncSvgMotion();
  document.addEventListener('synapse:motion', syncSvgMotion);

  /* ---------- 8. CARD SPOTLIGHT ---------- */
  $$('.spot').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  });

  /* ---------- 9. PIXEL CURSOR ---------- */
  (function initCursor() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return; // touch devices keep the native cursor

    const core = document.createElement('div');
    const frame = document.createElement('div');
    const trail = document.createElement('canvas');
    core.className = 'cursor-core';
    frame.className = 'cursor-frame';
    trail.className = 'cursor-trail';
    [core, frame, trail].forEach((el) => el.setAttribute('aria-hidden', 'true'));
    document.body.append(trail, frame, core);
    root.classList.add('has-cursor');

    const INTERACTIVE = 'a[href], button, summary, select, [role="button"], label[for], input[type="submit"], input[type="checkbox"], input[type="radio"], [data-cursor="hover"]';
    const TEXT = 'textarea, input:not([type]), input[type="text"], input[type="email"], input[type="search"], input[type="url"], input[type="tel"], input[type="number"]';

    let mx = -100, my = -100, fx = -100, fy = -100, seen = false, frameRaf = 0;

    const placeCore = () => { core.style.transform = `translate3d(${Math.round(mx)}px,${Math.round(my)}px,0)`; };
    const frameLoop = () => {
      const k = reduceMotion ? 1 : 0.2;
      fx += (mx - fx) * k;
      fy += (my - fy) * k;
      frame.style.transform = `translate3d(${Math.round(fx)}px,${Math.round(fy)}px,0)`;
      frameRaf = (Math.abs(mx - fx) > 0.4 || Math.abs(my - fy) > 0.4) ? requestAnimationFrame(frameLoop) : 0;
    };

    /* Pixel trail: a low-res canvas scaled up with crisp edges, so every particle is a square "pixel" */
    const PX = 4;
    const tctx = trail.getContext('2d');
    let tw = 0, th = 0, particles = [], trailRaf = 0, trailLast = 0, palette = ['#367BFF', '#8B5CF6', '#35D6E8'];
    let lastSpawnX = -999, lastSpawnY = -999;

    const sizeTrail = () => {
      tw = Math.ceil(window.innerWidth / PX);
      th = Math.ceil(window.innerHeight / PX);
      trail.width = tw; trail.height = th;
      trail.style.width = `${tw * PX}px`;
      trail.style.height = `${th * PX}px`;
    };
    const readPalette = () => {
      const cs = getComputedStyle(root);
      palette = ['--blue', '--violet', '--cyan'].map((v) => cs.getPropertyValue(v).trim() || '#367BFF');
    };
    sizeTrail(); readPalette();
    window.addEventListener('resize', rafThrottle(sizeTrail));
    document.addEventListener('synapse:theme', readPalette);

    const trailLoop = (now) => {
      const dt = now - trailLast; trailLast = now;
      tctx.clearRect(0, 0, tw, th);
      particles = particles.filter((p) => {
        p.life += dt;
        if (p.life >= p.max) return false;
        const k = 1 - p.life / p.max;
        tctx.globalAlpha = k * k * 0.85;
        tctx.fillStyle = palette[p.c];
        tctx.fillRect(p.x, p.y, 1, 1);
        return true;
      });
      tctx.globalAlpha = 1;
      trailRaf = particles.length ? requestAnimationFrame(trailLoop) : 0;
    };
    const spawn = (x, y) => {
      if (reduceMotion) return;
      if (Math.hypot(x - lastSpawnX, y - lastSpawnY) < 7) return;
      lastSpawnX = x; lastSpawnY = y;
      const jitter = () => ((Math.random() * 3) | 0) - 1;
      particles.push({ x: Math.floor(x / PX) + jitter(), y: Math.floor(y / PX) + jitter(), life: 0, max: 420 + Math.random() * 360, c: (Math.random() * 3) | 0 });
      if (particles.length > 70) particles.shift();
      if (!trailRaf) { trailLast = performance.now(); trailRaf = requestAnimationFrame(trailLoop); }
    };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      mx = e.clientX; my = e.clientY;
      if (!seen) { seen = true; fx = mx; fy = my; }
      root.classList.add('cursor-on');
      placeCore();
      if (!frameRaf) frameRaf = requestAnimationFrame(frameLoop);
      spawn(mx, my);
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const isText = !!t.closest(TEXT);
      root.classList.toggle('cursor-text', isText);
      root.classList.toggle('cursor-hover', !isText && !!t.closest(INTERACTIVE));
    });
    document.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') root.classList.add('cursor-down'); });
    document.addEventListener('pointerup', () => root.classList.remove('cursor-down'));
    document.addEventListener('pointercancel', () => root.classList.remove('cursor-down'));
    document.documentElement.addEventListener('mouseleave', () => root.classList.remove('cursor-on'));
    document.documentElement.addEventListener('mouseenter', () => { if (seen) root.classList.add('cursor-on'); });
    window.addEventListener('blur', () => root.classList.remove('cursor-down'));
  })();

  /* ---------- 10. FORMS & MISC ---------- */
  const form = $('#contactForm');
  const status = $('#formStatus');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const data = new FormData(form);
      const to = form.dataset.mailto || '';
      const subject = `[SYNAPSE] ${data.get('topic')} — ${data.get('name')}`;
      const body = `${data.get('message')}\n\n— ${data.get('name')} (${data.get('email')})`;
      window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      if (status) status.textContent = 'Opening your email app…';
    });
  }

  // "Join the Club" pre-selects the matching topic in the contact form
  $$('[data-topic]').forEach((el) => {
    el.addEventListener('click', () => {
      const select = $('#cf-topic');
      if (select) select.value = el.dataset.topic;
    });
  });

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
