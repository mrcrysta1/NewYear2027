/* galaxy.js — "Our Galaxy" love story.
   Original build inspired by the hold-to-reveal galaxy concept (weblivites):
   hold -> stars fill a glowing heart -> names as constellations (split above/below)
   -> explore a galaxy of dated memories -> "Forever?" with a runaway No button. */
(function () {
  'use strict';
  const titleCase = (s) => String(s).split(' ').map((w) => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(' ');
  const $ = (id) => document.getElementById(id);
  const clean = (v, fb) => { const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 40); return s || fb; };
  const reduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } })();
  const fx = (m, ...a) => { try { if (window.Effects && typeof window.Effects[m] === 'function') window.Effects[m](...a); } catch (_) {} };

  let names = { a: 'Ananya', b: 'Arjun' };
  // Each star in the galaxy holds a dated memory with a short story.
  const MEMORIES = [
    { title: 'The first hello', date: 'June 2019', story: 'A rainy evening, one borrowed umbrella, and a conversation that never really ended.', photo: 'assets/g1.jpg' },
    { title: 'Our song', date: 'Oct 2020', story: 'You played it once and it has belonged to us ever since. 🎧', photo: 'assets/g5.jpg' },
    { title: 'That trip', date: 'Aug 2021', story: 'We got completely lost and somehow it became the best day of the year.', photo: 'assets/g3.jpg' },
    { title: 'Little mornings', date: 'every day', story: 'Coffee, your sleepy voice, and nowhere else I would rather be. ☕', photo: 'assets/g2.jpg' },
    { title: 'You believed in me', date: 'Mar 2023', story: 'When I could not see it, you held the picture of who I could become.', photo: 'assets/g4.jpg' },
    { title: 'Right now', date: '2027', story: 'A thousand stars, and you still outshine every single one. ✨' }
  ];

  /* ---------------- starfield + filled heart ---------------- */
  const sky = (() => {
    const cvs = $('sky'); if (!cvs) return { toHeart() {}, disperse() {} };
    const ctx = cvs.getContext('2d');
    let w = 0, h = 0, dpr = 1, stars = [], raf = 0, mode = 'float', hx = 0, hy = 0, hr = 0;
    const HEART_N = reduce ? 200 : 460;
    const inHeart = (u, v) => Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v <= 0;  // implicit heart (v up)

    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      cvs.width = w * dpr; cvs.height = h * dpr; cvs.style.width = w + 'px'; cvs.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function build() {
      stars = [];
      const total = reduce ? 220 : 480;
      hx = w / 2; hy = h * 0.44; hr = Math.min(w, h) * 0.30;
      for (let i = 0; i < total; i++) {
        const bx = Math.random() * w, by = Math.random() * h;
        const s = { x: bx, y: by, bx, by, r: Math.random() * 1.5 + 0.4, a: Math.random() * 0.6 + 0.2, tw: Math.random() * 6.28, heart: false, tx: bx, ty: by, core: false };
        if (i < HEART_N) {
          let u, v, tries = 0;
          do { u = Math.random() * 2.6 - 1.3; v = Math.random() * 2.6 - 1.15; tries++; } while (!inHeart(u, v) && tries < 40);
          s.tx = hx + u * hr * 0.72;
          s.ty = hy - v * hr * 0.72;
          s.heart = true;
          s.core = (u * u + v * v) < 0.5;                 // brighter toward the centre
          s.r = s.core ? Math.random() * 1.8 + 1 : Math.random() * 1.3 + 0.5;
        }
        stars.push(s);
      }
    }
    function loop() {
      raf = requestAnimationFrame(loop);
      ctx.clearRect(0, 0, w, h);
      if (mode === 'heart') {                              // soft glow behind the heart
        const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr * 1.2);
        g.addColorStop(0, 'rgba(255,120,170,.28)'); g.addColorStop(0.5, 'rgba(255,92,138,.12)'); g.addColorStop(1, 'rgba(255,92,138,0)');
        ctx.fillStyle = g; ctx.fillRect(hx - hr * 1.3, hy - hr * 1.3, hr * 2.6, hr * 2.6);
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const s of stars) {
        if (mode === 'heart' && s.heart) { s.x += (s.tx - s.x) * 0.07; s.y += (s.ty - s.y) * 0.07; }
        else { s.x += (s.bx - s.x) * 0.04; s.y += (s.by - s.y) * 0.04; }
        s.tw += 0.03;
        const tw = 0.6 + Math.sin(s.tw) * 0.4;
        const bright = (mode === 'heart' && s.heart);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * (bright ? (s.core ? 1.8 : 1.3) : 1), 0, 7);
        if (bright) ctx.fillStyle = s.core ? `rgba(255,235,245,${0.9 * tw})` : `rgba(255,150,190,${s.a * tw + 0.3})`;
        else ctx.fillStyle = `rgba(255,255,255,${s.a * tw})`;
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    function start() { if (!raf) loop(); }
    addEventListener('resize', () => { size(); build(); }, { passive: true });
    size(); build(); start();
    return { toHeart() { mode = 'heart'; }, disperse() { mode = 'float'; } };
  })();

  /* ---------------- scenes ---------------- */
  const SCENES = ['gx-hold', 'gx-heart', 'gx-explore-scene', 'gx-forever'];
  function goTo(id) { SCENES.forEach((s) => { const el = $(s); if (el) el.classList.toggle('is-active', s === id); }); }

  function personalize() {
    let p; try { p = new URLSearchParams(location.search); } catch (_) { p = new URLSearchParams(); }
    names.a = titleCase(clean(p.get('a'), 'Ananya'));
    names.b = titleCase(clean(p.get('b') || p.get('to'), 'Arjun'));
    const top = $('gx-name-top'); if (top) top.textContent = names.a;
    const bot = $('gx-name-bottom'); if (bot) bot.textContent = names.b;
    const fn = $('gx-forever-names'); if (fn) fn.textContent = `${names.a} & ${names.b}`;
    document.title = `A Galaxy for ${names.b} 🌌`;
  }

  /* ---------------- hold to begin ---------------- */
  function bindHold() {
    const hold = $('hold'), arc = $('hold-arc');
    if (!hold) return;
    const C = 2 * Math.PI * 54;
    if (arc) { arc.style.strokeDasharray = String(C); arc.style.strokeDashoffset = String(C); }
    let t0 = 0, raf = 0, done = false, holding = false; const DUR = 1100;
    const tick = () => {
      if (!holding || done) return;
      const p = Math.min(1, (performance.now() - t0) / DUR);
      if (arc) arc.style.strokeDashoffset = String(C * (1 - p));
      if (p >= 1) { finish(); return; }
      raf = requestAnimationFrame(tick);
    };
    const finish = () => {
      if (done) return; done = true; holding = false; cancelAnimationFrame(raf);
      sky.toHeart(); fx('startHearts'); audio.unlock(); audio.start(); audio.render();
      try { if (navigator.vibrate) navigator.vibrate(60); } catch (_) {}
      setTimeout(() => goTo('gx-heart'), 1500);
    };
    const begin = (e) => {
      if (done || holding) return;
      if (e && e.cancelable) e.preventDefault();
      // Capture the pointer so a small finger drift off the circle does not cancel it
      try { if (e && e.pointerId != null && hold.setPointerCapture) hold.setPointerCapture(e.pointerId); } catch (_) {}
      holding = true; t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    };
    const cancel = () => { if (done) return; holding = false; cancelAnimationFrame(raf); if (arc) arc.style.strokeDashoffset = String(C); };
    // Pointer (modern), with touch + mouse fallbacks; the holding flag stops double-starts
    hold.addEventListener('pointerdown', begin);
    hold.addEventListener('pointerup', cancel);
    hold.addEventListener('pointercancel', cancel);
    hold.addEventListener('touchstart', begin, { passive: false });
    hold.addEventListener('touchend', cancel);
    hold.addEventListener('touchcancel', cancel);
    hold.addEventListener('mousedown', begin);
    hold.addEventListener('mouseup', cancel);
    hold.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !holding) { t0 = performance.now(); holding = true; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); } });
    hold.addEventListener('keyup', cancel);
  }

  /* ---------------- explore memories ---------------- */
  function buildStars() {
    const host = $('gx-stars'); if (!host) return;
    const spots = [[16, 24], [74, 20], [38, 42], [84, 52], [24, 66], [62, 72]];
    MEMORIES.forEach((m, i) => {
      const pos = spots[i % spots.length];
      const wrap = document.createElement('div');
      wrap.className = 'gx-planet'; wrap.style.cssText = `left:${pos[0]}%;top:${pos[1]}%;--d:${(i % 4) * 0.4}s`;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'gx-star'; b.setAttribute('aria-label', 'Open a memory: ' + m.title);
      b.addEventListener('click', () => openCard(m, b));
      const label = document.createElement('span'); label.className = 'gx-star-date'; label.textContent = m.date;
      wrap.appendChild(b); wrap.appendChild(label);
      host.appendChild(wrap);
    });
  }
  function openCard(m, star) {
    const card = $('gx-card'), body = $('gx-card-body'); if (!card || !body) return;
    body.innerHTML = '';
    if (m.photo) { const img = document.createElement('img'); img.className = 'gx-card-photo'; img.alt = ''; img.loading = 'lazy'; img.addEventListener('error', () => img.remove()); img.src = m.photo; body.appendChild(img); }
    const dt = document.createElement('p'); dt.className = 'gx-card-date'; dt.textContent = m.date; body.appendChild(dt);
    const h = document.createElement('h3'); h.className = 'gx-card-title'; h.textContent = m.title; body.appendChild(h);
    const p = document.createElement('p'); p.className = 'gx-card-reason'; p.textContent = m.story; body.appendChild(p);
    card.hidden = false; requestAnimationFrame(() => card.classList.add('show'));
    if (star) star.classList.add('seen');
    fx('startHearts');
  }
  function closeCard() { const card = $('gx-card'); if (!card) return; card.classList.remove('show'); setTimeout(() => { card.hidden = true; }, 300); }

  /* ---------------- forever (runaway No) ---------------- */
  function bindForever() {
    const yes = $('gx-yes'), no = $('gx-no'), done = $('gx-forever-done');
    if (no) {
      let dodges = 0;
      const flee = (e) => {
        if (e && e.cancelable) e.preventDefault();
        dodges++; no.style.position = 'fixed'; const pad = 70;
        no.style.left = (pad + Math.random() * (innerWidth - pad * 2 - no.offsetWidth)) + 'px';
        no.style.top = (pad + Math.random() * (innerHeight - pad * 2 - no.offsetHeight)) + 'px';
        if (dodges === 2) no.textContent = 'No?';
        if (dodges === 3) no.textContent = 'please 🙈';
        if (dodges >= 4) no.textContent = "you can't 💘";
      };
      no.addEventListener('pointerenter', flee);
      no.addEventListener('pointerdown', flee);
      no.addEventListener('touchstart', flee, { passive: false });
    }
    if (yes) yes.addEventListener('click', () => {
      fx('megaBurst'); fx('startFireworks', 2.2); fx('startHearts');
      try { if (navigator.vibrate) navigator.vibrate([40, 60, 120]); } catch (_) {}
      audio.celebrate();
      const actions = document.querySelector('.forever-actions'); if (actions) actions.style.display = 'none';
      if (no) no.style.display = 'none';
      if (done) { done.hidden = false; requestAnimationFrame(() => done.classList.add('show')); }
    });
  }

  /* ---------------- compact audio ---------------- */
  const audio = (() => {
    let ctx = null, master = null, nodes = [], timer = 0, playing = false;
    let fileEl = null, useFile = false, ramp = 0;
    const AC = window.AudioContext || window.webkitAudioContext;
    const n2f = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const PENTA = [57, 60, 62, 64, 67, 69, 72, 74];
    function probe() { try { const a = new Audio(); a.preload = 'auto'; a.loop = true; a.volume = 0; a.addEventListener('canplaythrough', () => { fileEl = a; useFile = true; }, { once: true }); a.addEventListener('error', () => { useFile = false; }); a.src = 'assets/garden.mp4'; } catch (_) {} }
    function unlock() { if (!AC) return null; try { if (!ctx) ctx = new AC(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); } catch (_) { ctx = null; } return ctx; }
    function fade(to, ms, then) { if (!fileEl) { if (then) then(); return; } clearInterval(ramp); const from = fileEl.volume, st = Math.max(1, Math.round(ms / 40)); let i = 0; ramp = setInterval(() => { i++; try { fileEl.volume = Math.max(0, Math.min(1, from + (to - from) * (i / st))); } catch (_) {} if (i >= st) { clearInterval(ramp); if (then) then(); } }, 40); }
    function startSynth() {
      if (!unlock()) return; const t = ctx.currentTime;
      master = ctx.createGain(); master.gain.setValueAtTime(0.0001, t); master.gain.exponentialRampToValueAtTime(0.3, t + 1.2); master.connect(ctx.destination);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const pg = ctx.createGain(); pg.gain.value = 0.22; f.connect(pg).connect(master);
      [43, 50, 55].forEach((m) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = n2f(m); o.connect(f); o.start(t); nodes.push(o); });
      const bus = ctx.createGain(); bus.gain.value = 0.9; bus.connect(master); const d = ctx.createDelay(1); d.delayTime.value = 0.45; const fb = ctx.createGain(); fb.gain.value = 0.32; bus.connect(d); d.connect(fb).connect(d); d.connect(master); nodes.push(f, pg, bus, d, fb);
      const note = () => { if (!playing || !ctx) return; const now = ctx.currentTime; const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = n2f(PENTA[Math.floor(Math.random() * PENTA.length)]); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.18, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + 1.6); o.connect(g).connect(bus); o.start(now); o.stop(now + 1.7); o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (_) {} }; timer = setTimeout(note, 650 + Math.random() * 700); };
      timer = setTimeout(note, 400);
    }
    function stopSynth() { if (!ctx || !master) return; clearTimeout(timer); const t = ctx.currentTime, m = master, list = nodes; m.gain.cancelScheduledValues(t); m.gain.setValueAtTime(Math.max(m.gain.value, 0.0001), t); m.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); setTimeout(() => { list.forEach((n) => { try { if (n.stop) n.stop(); n.disconnect(); } catch (_) {} }); try { m.disconnect(); } catch (_) {} }, 700); master = null; nodes = []; }
    function start() { if (playing) return; playing = true; if (useFile && fileEl) { try { fileEl.volume = 0; const p = fileEl.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {} fade(0.8, 700); } else startSynth(); }
    function stop() { if (!playing) return; playing = false; if (useFile && fileEl) fade(0, 500, () => { try { fileEl.pause(); } catch (_) {} }); else stopSynth(); }
    function celebrate() { if (!unlock()) return; const now = ctx.currentTime; [72, 76, 79, 84].forEach((m, i) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = n2f(m); const g = ctx.createGain(); const s = now + i * 0.08; g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(0.25, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 1.6); o.connect(g).connect(ctx.destination); o.start(s); o.stop(s + 1.7); o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (_) {} }; }); if (!playing) start(); }
    function render() { const b = $('btn-music'); if (!b) return; b.setAttribute('aria-pressed', playing ? 'true' : 'false'); b.textContent = playing ? '🔊 Music on' : '🎵 Music'; }
    function toggle() { if (playing) stop(); else { unlock(); start(); } render(); }
    let kicked = false;
    function bind() { probe(); const b = $('btn-music'); if (b) b.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
      const kick = () => { if (kicked || playing) return; kicked = true; unlock(); start(); render(); };
      ['pointerdown', 'touchend', 'keydown', 'scroll'].forEach((ev) => document.addEventListener(ev, kick, { once: true, passive: true })); document.addEventListener('visibilitychange', () => { if (useFile && fileEl) { if (document.hidden) { try { fileEl.pause(); } catch (_) {} } else if (playing) { try { fileEl.play(); } catch (_) {} } } else if (ctx) { if (document.hidden && ctx.state === 'running') ctx.suspend().catch(() => {}); else if (playing && ctx.state === 'suspended') ctx.resume().catch(() => {}); } }); render(); }
    return { bind, unlock, start, celebrate, render, get playing() { return playing; } };
  })();

  function init() {
    personalize();
    bindHold();
    buildStars();
    bindForever();
    audio.bind();
    fx('init', { fireworksCanvas: $('fx-fireworks'), heartsCanvas: $('fx-hearts') });
    fx('sparkleTrail', true);
    const exp = $('gx-explore'); if (exp) exp.addEventListener('click', () => { sky.disperse(); goTo('gx-explore-scene'); });
    const fin = $('gx-final-btn'); if (fin) fin.addEventListener('click', () => goTo('gx-forever'));
    const cc = $('gx-card-close'); if (cc) cc.addEventListener('click', closeCard);
    const card = $('gx-card'); if (card) card.addEventListener('click', (e) => { if (e.target === card) closeCard(); });
    document.documentElement.classList.add('is-loaded');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
