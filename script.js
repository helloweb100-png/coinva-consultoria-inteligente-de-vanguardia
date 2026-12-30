/* ==========================================================================
   COINVA · script.js — sin librerías externas (todo propio: JS, canvas, SVG)
   ========================================================================== */

/* Número de WhatsApp (único lugar). Vacío = se ocultan botón y envío. */
const WHATSAPP_NUMBER = "525585717326";

window.__coinva = true;

(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const waLink = (t) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t)}`;
  const DEFAULT_MSG = 'Hola COINVA, vi su página y quiero que revisen mi caso fiscal.';
  const raf = requestAnimationFrame;

  /* ---------- WhatsApp ---------- */
  function initWA() {
    if (!WHATSAPP_NUMBER) { root.classList.add('no-wa'); return; }
    $$('[data-wa]').forEach((a) => {
      a.href = waLink(a.dataset.waText || DEFAULT_MSG);
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* ---------- Cargador ---------- */
  let readyDone = false;
  function ready() {
    if (readyDone) return;
    readyDone = true;
    root.classList.add('is-ready');
    setTimeout(revealGeo, 200);
  }
  function initLoader() {
    const l = $('#loader');
    if (!l) { ready(); return; }
    const pct = $('#loaderPct'), st = $('#loaderStatus');
    const msgs = ['Verificando cumplimiento…', 'Cruzando información…', 'Listo para atenderte'];
    const dur = reduce ? 300 : 1600;
    let done = false, t0 = null;
    const finish = () => {
      if (done) return;
      done = true;
      l.classList.add('is-split');
      ready();
      setTimeout(() => l.remove(), reduce ? 50 : 700);
    };
    const tick = (now) => {
      if (done) return;
      if (t0 === null) t0 = now;
      const k = clamp((now - t0) / dur);
      pct.textContent = String(Math.round(k * 100)).padStart(2, '0');
      const i = k < .34 ? 0 : k < .7 ? 1 : 2;
      if (st.textContent !== msgs[i]) st.textContent = msgs[i];
      if (k < 1) raf(tick); else finish();
    };
    raf(tick);
    setTimeout(finish, 2300); // red de seguridad
  }

  /* ---------- Reveal + respaldo por geometría ---------- */
  const revealEls = $$('[data-reveal]');
  $$('[data-stagger]').forEach((p) => [...p.children].forEach((c, i) => c.style.setProperty('--d', i * 80)));
  const countEls = $$('[data-count]');
  const counted = new WeakSet();
  function countUp(el) {
    if (counted.has(el)) return;
    counted.add(el);
    const end = +el.dataset.count;
    if (reduce) { el.textContent = end; return; }
    const t0 = performance.now(), D = 1400;
    const step = (now) => {
      const k = clamp((now - t0) / D);
      const e = k === 1 ? 1 : 1 - Math.pow(2, -10 * k);
      el.textContent = Math.round(end * e);
      if (k < 1) raf(step); else el.textContent = end;
    };
    raf(step);
  }
  function revealGeo() {
    const vh = innerHeight;
    revealEls.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * .95 && r.bottom > 0) el.classList.add('is-in');
    });
    countEls.forEach((el) => {
      if (counted.has(el)) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * .95 && r.bottom > 0) countUp(el);
    });
  }
  function initReveal() {
    if (!('IntersectionObserver' in window)) { revealEls.forEach((e) => e.classList.add('is-in')); return; }
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: .01, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach((e) => io.observe(e));
    const io2 = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { countUp(e.target); io2.unobserve(e.target); } });
    }, { threshold: .3 });
    countEls.forEach((e) => io2.observe(e));
    setTimeout(revealGeo, 2000);
  }

  /* ---------- Marquesinas ---------- */
  function initMarquee() {
    $$('.marquee__track').forEach((t) => {
      const g = t.firstElementChild;
      if (!g) return;
      const c = g.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      t.appendChild(c);
    });
  }

  /* ---------- Manifiesto: palabras ---------- */
  let mfWords = [];
  function splitWords(h) {
    const words = [];
    const walk = (node, cls) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.append(' '); return; }
            const s = document.createElement('span');
            s.className = ('mf-w ' + cls).trim();
            s.textContent = t;
            words.push(s);
            frag.append(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) {
          walk(n, ((n.className || '') + ' ' + cls).trim());
        }
      });
    };
    walk(h, '');
    $$('b', h).forEach((b) => b.replaceWith(...b.childNodes));
    return words;
  }
  function initManifesto() {
    const h = $('.mf-text');
    if (!h || reduce) return;
    mfWords = splitWords(h);
  }
  function manifestoUpdate(p) {
    const n = mfWords.length;
    if (n) {
      const q = clamp(p / .8) * (n + 4);
      mfWords.forEach((w, i) => {
        const v = clamp((q - i) / 4);
        w.style.opacity = (.16 + .84 * v).toFixed(3);
        if (w.classList.contains('u')) w.style.setProperty('--v', v.toFixed(3));
        if (w.classList.contains('kw')) w.classList.toggle('on', v > .9);
      });
    }
    const cta = $('.mf-cta');
    if (cta) cta.classList.toggle('is-on', p > .85 || reduce);
    const path = $('#mfPath'), dia = $('#mfDia');
    if (path && dia) {
      const k = clamp(p / .9);
      path.style.strokeDashoffset = (1 - k).toFixed(4);
      const L = path.getTotalLength();
      const pt = path.getPointAtLength(L * k);
      dia.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
    }
  }

  /* ---------- Hero: red de nodos (canvas) ---------- */
  const paused = new Map();
  function watchVisible(el, key) {
    paused.set(key, true);
    if (!('IntersectionObserver' in window)) { paused.set(key, false); return; }
    new IntersectionObserver((es) => es.forEach((e) => paused.set(key, !e.isIntersecting))).observe(el);
  }
  function initNet() {
    const c = $('#netCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const host = c.closest('.hero');
    let w = 0, h = 0, dpr = 1, nodes = [], pulses = [], last = 0;
    const mouse = { x: -999, y: -999 };
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = innerWidth < 760 ? 40 : 80;
      pulses = [];
      nodes =Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, s: 2.2 + Math.random() * 2
      }));
    }
    function draw(now) {
      ctx.clearRect(0, 0, w, h);
      for (const n of nodes) {
        const dx = mouse.x - n.x, dy = mouse.y - n.y, d = Math.hypot(dx, dy);
        if (d < 180 && d > 1) { n.vx += dx / d * .012; n.vy += dy / d * .012; }
        const sp = Math.hypot(n.vx, n.vy);
        if (sp > .6) { n.vx *= .6 / sp; n.vy *= .6 / sp; }
        n.x += n.vx; n.y += n.vy;
        if (n.x < -10) n.x = w + 10; else if (n.x > w + 10) n.x = -10;
        if (n.y < -10) n.y = h + 10; else if (n.y > h + 10) n.y = -10;
      }
      const links = [];
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 140) {
            ctx.strokeStyle = `rgba(30,91,198,${((1 - d / 140) * .32).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            links.push([i, j]);
          }
        }
      }
      if (now - last > 700 && links.length && pulses.length < 8) {
        last = now;
        const l = links[(Math.random() * links.length) | 0];
        pulses.push({ a: l[0], b: l[1], t: 0 });
      }
      pulses = pulses.filter((p) => p.t < 1);
      for (const p of pulses) {
        p.t += .018;
        const a = nodes[p.a], b = nodes[p.b];
        if (!a || !b) { p.t = 1; continue; }
        const x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 14);
        g.addColorStop(0, 'rgba(76,134,230,.95)'); g.addColorStop(1, 'rgba(76,134,230,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill();
      }
      for (const n of nodes) {
        ctx.fillStyle = 'rgba(30,91,198,.8)';
        ctx.beginPath();
        ctx.moveTo(n.x, n.y - n.s); ctx.lineTo(n.x + n.s, n.y); ctx.lineTo(n.x, n.y + n.s); ctx.lineTo(n.x - n.s, n.y);
        ctx.closePath(); ctx.fill();
      }
    }
    size();
    if (reduce) { draw(0); addEventListener('resize', () => { size(); draw(0); }); return; }
    watchVisible(host, 'net');
    addEventListener('resize', size);
    host.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    host.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    const loop = (now) => {
      if (!paused.get('net') && !document.hidden) draw(now);
      raf(loop);
    };
    raf(loop);
  }

  /* ---------- Hero: rotador y escena isométrica ---------- */
  function initRotator() {
    const el = $('.rot');
    if (!el) return;
    const words = el.dataset.words.split('|');
    el.textContent = '';
    const items = words.map((t, i) => {
      const s = document.createElement('span');
      s.className = 'rot__i' + (i === 0 ? ' is-on' : '');
      s.textContent = t;
      el.appendChild(s);
      return s;
    });
    if (reduce) return;
    let cur = 0;
    setInterval(() => {
      const prev = items[cur];
      cur = (cur + 1) % items.length;
      prev.classList.remove('is-on'); prev.classList.add('is-out');
      items[cur].classList.add('is-on');
      setTimeout(() => prev.classList.remove('is-out'), 650);
    }, 2200);
  }
  function initIso() {
    const iso = $('#iso'), hero = $('.hero');
    if (!iso || !fine || reduce) return;
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
      iso.style.setProperty('--tz', (nx * 12).toFixed(2) + 'deg');
      iso.style.setProperty('--tx', (-ny * 12).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', () => { iso.style.setProperty('--tz', '0deg'); iso.style.setProperty('--tx', '0deg'); });
  }

  /* ---------- Vanguardia: octaedro 3D propio ---------- */
  let scrollVel = 0;
  function initVang() {
    const c = $('#vgCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const chips = $$('#orbit li');
    const ringEl = $('.vang__ring');
    let w = 0, h = 0, dpr = 1, ay = 0, ax = .45, vel = 0;
    const V = [[1, 0, 0], [-1, 0, 0], [0, 1.35, 0], [0, -1.35, 0], [0, 0, 1], [0, 0, -1]];
    const E = [];
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if ((i >> 1) !== (j >> 1)) E.push([i, j]);
    const P = Array.from({ length: 140 }, () => {
      const u = Math.random() * 2 - 1, th = Math.random() * 6.283, r = 1.7 + Math.random() * 1.6, s = Math.sqrt(1 - u * u);
      return [r * s * Math.cos(th), r * u, r * s * Math.sin(th)];
    });
    const rot = (p, a, b) => {
      let [x, y, z] = p;
      const c1 = Math.cos(b), s1 = Math.sin(b);
      [x, z] = [x * c1 + z * s1, -x * s1 + z * c1];
      const c2 = Math.cos(a), s2 = Math.sin(a);
      [y, z] = [y * c2 - z * s2, y * s2 + z * c2];
      return [x, y, z];
    };
    const D = 5;
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function octa(S, a, b, scale, alpha) {
      const pts = V.map((v) => {
        const r = rot([v[0] * scale, v[1] * scale, v[2] * scale], a, b);
        const k = D / (D + r[2]);
        return [w / 2 + r[0] * S * k, h / 2 + r[1] * S * k, r[2]];
      });
      E.forEach(([i, j]) => {
        const p = pts[i], q = pts[j];
        const g = ctx.createLinearGradient(p[0], p[1], q[0], q[1]);
        g.addColorStop(0, `rgba(76,134,230,${alpha})`); g.addColorStop(1, `rgba(140,180,255,${alpha})`);
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
      });
      pts.forEach((p) => {
        const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 12);
        g.addColorStop(0, `rgba(180,210,255,${alpha})`); g.addColorStop(1, 'rgba(76,134,230,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], 12, 0, 7); ctx.fill();
      });
    }
    let t = 0;
    function draw() {
      ctx.clearRect(0, 0, w, h);
      const S = Math.min(w, h) * .2;
      P.forEach((p) => {
        const r = rot(p, ax * .5, ay * .4);
        const k = D / (D + r[2]);
        const a = clamp(.15 + (1 - (r[2] + 3.3) / 6.6) * .6);
        ctx.fillStyle = `rgba(150,190,255,${a.toFixed(2)})`;
        ctx.fillRect(w / 2 + r[0] * S * k, h / 2 + r[1] * S * k, 1.6, 1.6);
      });
      octa(S, ax, ay, 1, .95);
      octa(S, -ax * .8, -ay * 1.3, .5, .7);
      // chips en órbita (elipse del anillo CSS)
      const rx = (ringEl ? ringEl.clientWidth : 400) / 2, ry = rx * .342;
      chips.forEach((el, i) => {
        const a = t * .5 + i * 6.283 / chips.length;
        const x = Math.cos(a) * rx, y = Math.sin(a) * ry, z = Math.sin(a);
        el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(.82 + .22 * z).toFixed(3)})`;
        el.style.opacity = (.55 + .45 * (z * .5 + .5)).toFixed(2);
        el.style.zIndex = z > 0 ? 2 : 0;
      });
    }
    size();
    addEventListener('resize', () => { size(); if (reduce) draw(); });
    if (reduce) { draw(); return; }
    watchVisible(c, 'vg');
    let prev = performance.now();
    const loop = (now) => {
      if (!paused.get('vg') && !document.hidden) {
        const dt = Math.min(50, now - prev) / 16.7;
        vel += (scrollVel - vel) * .08;
        const sp = (.006 + Math.min(vel, 60) * .0016) * dt;
        ay += sp; ax += sp * .55; t += .012 * dt;
        draw();
      }
      prev = now;
      raf(loop);
    };
    raf(loop);
  }

  /* ---------- Diagnóstico ---------- */
  function initDx() {
    const sec = $('#diagnostico');
    const chips = $$('.dx__chip'), panels = $$('.dx__panel'), cta = $('#dxCta');
    if (!sec || !chips.length) return;
    sec.classList.add('dx--on');
    function setActive(i) {
      chips.forEach((c, k) => { c.classList.toggle('is-active', k === i); c.setAttribute('aria-pressed', k === i); });
      panels.forEach((p, k) => p.classList.toggle('is-active', k === i));
      const name = panels[i].dataset.chip;
      const msg = `Hola COINVA, mi situación: ${name}. Quiero que me orienten.`;
      cta.dataset.waText = msg;
      if (WHATSAPP_NUMBER) cta.href = waLink(msg);
    }
    chips.forEach((c, i) => c.addEventListener('click', () => setActive(i)));
    setActive(0);
  }

  /* ---------- FAQ (acordeón animado) ---------- */
  function initFaq() {
    $$('.faq__item').forEach((d) => {
      const s = $('summary', d);
      s.addEventListener('click', (e) => {
        e.preventDefault();
        if (d.classList.contains('is-open')) {
          d.classList.remove('is-open');
          setTimeout(() => d.removeAttribute('open'), 400);
        } else {
          d.setAttribute('open', '');
          raf(() => raf(() => d.classList.add('is-open')));
        }
      });
    });
  }

  /* ---------- Formulario → WhatsApp ---------- */
  function initForm() {
    const f = $('#waForm'), st = $('#formStatus');
    if (!f) return;
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!WHATSAPP_NUMBER) return;
      if (!f.checkValidity()) {
        f.reportValidity();
        st.textContent = 'Revisa los campos marcados para continuar.';
        return;
      }
      const d = new FormData(f);
      const nombre = (d.get('nombre') || '').toString().trim();
      const serv = (d.get('servicio') || '').toString();
      const msg = (d.get('mensaje') || '').toString().trim();
      const tel = (d.get('tel') || '').toString().trim();
      let txt = `Hola COINVA, soy ${nombre}. Necesito ayuda con: ${serv}.`;
      if (msg) txt += ` ${msg}`;
      if (tel) txt += ` Mi teléfono: ${tel}`;
      st.textContent = 'Abriendo WhatsApp con tu mensaje…';
      const win = window.open(waLink(txt), '_blank', 'noopener');
      if (!win) location.href = waLink(txt);
    });
  }

  /* ---------- Menú móvil ---------- */
  function initMenu() {
    const b = $('.burger'), m = $('#menu');
    if (!b || !m) return;
    const set = (open) => {
      root.classList.toggle('menu-open', open);
      b.setAttribute('aria-expanded', open);
      b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      m.setAttribute('aria-hidden', !open);
    };
    b.addEventListener('click', () => set(!root.classList.contains('menu-open')));
    $$('a', m).forEach((a) => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    matchMedia('(min-width:1024px)').addEventListener('change', (q) => { if (q.matches) set(false); });
  }

  /* ---------- Cursor: spotlight, tilt, botones magnéticos ---------- */
  function initPointer() {
    if (!fine || reduce) return;
    $$('.spot').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
        if (el.classList.contains('tilt')) {
          const nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
          el.style.setProperty('--ry', (nx * 12).toFixed(2) + 'deg');
          el.style.setProperty('--rx', (-ny * 12).toFixed(2) + 'deg');
        }
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
    $$('.btn--mag').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const x = clamp((e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1) * 8;
        const y = clamp((e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1) * 8;
        b.style.setProperty('--tx', x.toFixed(1) + 'px'); b.style.setProperty('--ty', y.toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
    });
  }

  /* ---------- Motor de escena (scroll) ---------- */
  const scenes = $$('[data-scene]').map((el) => ({ el, pin: el.hasAttribute('data-pin'), p: -1 }));
  const handlers = {
    inicio(p, el) { const iso = $('#iso'); if (iso) iso.style.setProperty('--sz', (p * 18).toFixed(1) + 'deg'); },
    'desde-adentro': manifestoUpdate,
    trayectoria(p, el) {
      $$('.rail__node', el).forEach((n, i) => n.classList.toggle('lit', p > .25 + i * .13));
    },
    metodo(p, el) {
      const track = $('#mTrack');
      if (track) {
        const view = track.parentElement;
        const max = Math.max(0, track.scrollWidth - view.clientWidth);
        el.style.setProperty('--max', max + 'px');
      }
      const bs = $$('.metodo__rail b', el);
      const now = Math.round(p * (bs.length - 1));
      bs.forEach((b, i) => { b.classList.toggle('on', p >= i / (bs.length - 1) - .02); b.classList.toggle('now', i === now); });
    },
    'por-que'(p, el) { el.style.setProperty('--sw', clamp((p - .1) / .7).toFixed(4)); },
    expediente(p, el) {
      const on = p > .6 || reduce;
      $('.exp__copy', el).classList.toggle('is-on', on);
    }
  };
  const idxLinks = $$('.sidx a');
  const idxSecs = idxLinks.map((a) => $('#' + a.dataset.sec));
  const header = $('#header');
  let lastY = scrollY, ticking = false, cards = [];

  function update() {
    ticking = false;
    const vh = innerHeight, sy = scrollY;
    root.style.setProperty('--scroll', (sy / Math.max(1, root.scrollHeight - vh)).toFixed(4));
    header.classList.toggle('is-compact', sy > 40);
    scrollVel = Math.abs(sy - lastY); lastY = sy;

    scenes.forEach((s) => {
      const r = s.el.getBoundingClientRect();
      const d = r.height - vh;
      const p = (s.pin && d > 10) ? clamp(-r.top / d) : clamp((vh - r.top) / (r.height + vh));
      if (Math.abs(p - s.p) > .0004 || s.p < 0) {
        s.p = p;
        s.el.style.setProperty('--p', p.toFixed(4));
        const fn = handlers[s.el.id];
        if (fn) fn(p, s.el);
      }
    });

    cards.forEach((c, i) => {
      const inner = c.firstElementChild;
      const nxt = cards[i + 1];
      if (!nxt) return;
      const top = parseFloat(getComputedStyle(c).top) || 84;
      const nr = nxt.getBoundingClientRect(), cr = c.getBoundingClientRect();
      const p = clamp(1 - (nr.top - top) / Math.max(200, cr.height * .9));
      inner.style.setProperty('--sp', p.toFixed(3));
    });

    let active = 0;
    idxSecs.forEach((sec, i) => { if (sec && sec.getBoundingClientRect().top <= vh * .45) active = i; });
    idxLinks.forEach((a, i) => a.classList.toggle('is-active', i === active));

    revealGeo();
  }
  function onScroll() { if (!ticking) { ticking = true; raf(update); } }

  /* ---------- Arranque ---------- */
  function init() {
    initWA();
    initLoader();
    initMarquee();
    initManifesto();
    initRotator();
    initIso();
    initNet();
    initVang();
    initDx();
    initFaq();
    initForm();
    initMenu();
    initPointer();
    initReveal();
    cards = $$('.scard');
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', () => { scenes.forEach((s) => (s.p = -1)); onScroll(); });
    addEventListener('load', () => { scenes.forEach((s) => (s.p = -1)); onScroll(); setTimeout(onScroll, 2000); });
    update();
    setTimeout(revealGeo, 2000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
