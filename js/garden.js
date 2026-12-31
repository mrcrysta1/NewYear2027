/* garden.js — "Our Garden of 2027" couples experience.
   Original build inspired by the garden/countdown concept; standalone page.
   Scenes: intro -> garden (hanging photos) -> 3·2·1 -> 2026 flips to 2027. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const clean = (v, fb) => { const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 40); return s || fb; };
  const reduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } })();
  const fx = (m, ...a) => { try { if (window.Effects && typeof window.Effects[m] === 'function') window.Effects[m](...a); } catch (_) { /* ignore */ } };

  const DEFAULT_A = 'Ali Hassan';
  // Photos that hang in the flowers. Drop these files in assets/ to personalise;
  // any that are missing fall back to a flower heart, so nothing ever looks broken.
  const PHOTOS = ['assets/ali.jpeg', 'assets/aleena-1.jpg', 'assets/aleena-2.jpg', 'assets/aleena-3.jpg', 'assets/aleena-4.jpg'];
  const BLOOMS = ['🌸', '🌷', '🌹', '🌺', '💐'];
  const CAPTIONS = [
    'I planted a whole year here, just for us. 🌱',
    'Every flower is a day I wanted to spend with you. 🌷',
    'Our photos are hanging in the blossoms. 📷',
    'Walk slower. Stay a little longer. 🌙',
    'In this garden, it is always about to be forever. 💫',
    'Three… two… one… our new year begins. ✨'
  ];

  let names = { a: DEFAULT_A, b: 'You' };

  function personalize() {
    let p; try { p = new URLSearchParams(location.search); } catch (_) { p = new URLSearchParams(); }
    names.a = clean(p.get('a'), DEFAULT_A);
    names.b = clean(p.get('b') || p.get('to'), 'You');
    const label = `${names.a} & ${names.b}`;
    const n1 = $('g-names'); if (n1) n1.textContent = label;
    const n2 = $('g-final-names'); if (n2) n2.textContent = `${label} 💍`;
    document.title = `Our Garden of 2027 — ${label} 🌹`;
  }

  /* ---------- hanging photo frames ---------- */
  function buildFrames() {
    const wrap = $('g-frames');
    if (!wrap) return;
    const layout = [            // x position, vine length %, sway delay
      { x: 14, len: 16, d: 0 },
      { x: 38, len: 26, d: 0.6 },
      { x: 62, len: 12, d: 1.2 },
      { x: 84, len: 22, d: 0.3 },
      { x: 50, len: 36, d: 0.9 }
    ];
    layout.forEach((pos, i) => {
      const hang = document.createElement('div');
      hang.className = 'hang';
      hang.style.cssText = `left:${pos.x}%;--len:${pos.len}%;--d:${pos.d}s`;
      const vine = document.createElement('span'); vine.className = 'vine';
      const frame = document.createElement('div'); frame.className = 'frame';
      const img = document.createElement('img');
      img.alt = ''; img.loading = 'lazy';
      img.addEventListener('error', () => { frame.classList.add('no-img'); frame.setAttribute('data-bloom', BLOOMS[i % BLOOMS.length]); });
      img.src = PHOTOS[i % PHOTOS.length];
      const bud = document.createElement('span'); bud.className = 'bud'; bud.textContent = BLOOMS[i % BLOOMS.length];
      frame.appendChild(img);
      hang.appendChild(vine); hang.appendChild(frame); hang.appendChild(bud);
      wrap.appendChild(hang);
    });
  }

  function buildFlowerbed() {
    const bed = document.querySelector('.flowerbed');
    if (!bed) return;
    const row = Array.from('🌷🌹🌸🌺🌼💐🌷🌸🌹🌺🌼🌷🌸🌹');  // Array.from keeps emoji code points whole
    row.forEach((flower, i) => {
      const f = document.createElement('span');
      f.className = 'flower'; f.textContent = flower;
      f.style.cssText = `--i:${i};--delay:${(i % 5) * 0.3}s`;
      bed.appendChild(f);
    });
  }

  function buildFireflies() {
    const host = document.querySelector('.fireflies');
    if (!host || reduce) return;
    const count = innerWidth < 600 ? 14 : 24;
    for (let i = 0; i < count; i++) {
      const f = document.createElement('span');
      f.style.cssText = `left:${Math.random() * 100}%;top:${20 + Math.random() * 70}%;--t:${6 + Math.random() * 8}s;--dl:${Math.random() * 6}s;--mx:${(Math.random() * 40 - 20)}px;--my:${-(20 + Math.random() * 40)}px`;
      host.appendChild(f);
    }
  }

  /* ---------- captions cycle (garden scene) ---------- */
  let capTimer = 0, capI = 0;
  function cycleCaptions(on) {
    const el = $('g-caption');
    if (!el) return;
    clearInterval(capTimer);
    if (!on) return;
    const show = () => { el.style.opacity = '0'; setTimeout(() => { el.textContent = CAPTIONS[capI % CAPTIONS.length]; el.style.opacity = '1'; capI++; }, 400); };
    show();
    capTimer = setInterval(show, 3600);
  }

  /* ---------- scene navigation ---------- */
  const scenes = ['g-intro', 'g-garden', 'g-count'];
  function goTo(id) {
    scenes.forEach((s) => { const el = $(s); if (el) el.classList.toggle('is-active', s === id); });
    cycleCaptions(id === 'g-garden');
  }

  /* ---------- countdown sequence ---------- */
  function runCountdown() {
    const box = $('g-321'), flip = $('g-flip'), fin = $('g-final');
    if (!box) return;
    let n = 3;
    const beat = () => {
      if (n > 0) {
        box.textContent = String(n);
        box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
        try { if (navigator.vibrate) navigator.vibrate(30); } catch (_) { /* ignore */ }
        audio.chime(n);
        n--; setTimeout(beat, 1000);
      } else {
        box.textContent = '';
        if (flip) { flip.hidden = false; flip.classList.add('go'); }
        fx('startFireworks', 2.4); fx('startHearts'); fx('megaBurst');
        try { if (navigator.vibrate) navigator.vibrate([40, 60, 120]); } catch (_) { /* ignore */ }
        audio.celebrate();
        setTimeout(() => { if (fin) { fin.hidden = false; fin.classList.add('show'); } }, 1600);
      }
    };
    beat();
  }

  /* ---------- compact audio (pad + bells, optional song file) ---------- */
  const audio = (() => {
    let ctx = null, master = null, nodes = [], timer = 0, playing = false;
    let fileEl = null, useFile = false, ramp = 0;
    const AC = window.AudioContext || window.webkitAudioContext;
    const n2f = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const MUSIC_FILE = 'assets/song.mp3';
    const PENTA = [60, 62, 64, 67, 69, 72, 74, 76, 79];

    function probe() {
      try {
        const a = new Audio(); a.preload = 'auto'; a.loop = true; a.volume = 0;
        a.addEventListener('canplaythrough', () => { fileEl = a; useFile = true; }, { once: true });
        a.addEventListener('error', () => { useFile = false; });
        a.src = MUSIC_FILE;
      } catch (_) { useFile = false; }
    }
    function unlock() { if (!AC) return null; try { if (!ctx) ctx = new AC(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); } catch (_) { ctx = null; } return ctx; }

    function fadeFile(to, ms, then) {
      if (!fileEl) { if (then) then(); return; }
      clearInterval(ramp); const from = fileEl.volume, steps = Math.max(1, Math.round(ms / 40)); let i = 0;
      ramp = setInterval(() => { i++; try { fileEl.volume = Math.max(0, Math.min(1, from + (to - from) * (i / steps))); } catch (_) {} if (i >= steps) { clearInterval(ramp); if (then) then(); } }, 40);
    }
    function startSynth() {
      if (!unlock()) return;
      const t = ctx.currentTime;
      master = ctx.createGain(); master.gain.setValueAtTime(0.0001, t); master.gain.exponentialRampToValueAtTime(0.32, t + 1.0); master.connect(ctx.destination);
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 1100;
      const pg = ctx.createGain(); pg.gain.value = 0.2; filter.connect(pg).connect(master);
      [55, 59, 62].forEach((m) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = n2f(m); o.connect(filter); o.start(t); nodes.push(o); });
      const bus = ctx.createGain(); bus.gain.value = 0.9; bus.connect(master);
      const delay = ctx.createDelay(1); delay.delayTime.value = 0.38; const fb = ctx.createGain(); fb.gain.value = 0.3;
      bus.connect(delay); delay.connect(fb).connect(delay); delay.connect(master); nodes.push(filter, pg, bus, delay, fb);
      const note = () => {
        if (!playing || !ctx) return;
        const now = ctx.currentTime; const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = n2f(PENTA[Math.floor(Math.random() * PENTA.length)]);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.2, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);
        o.connect(g).connect(bus); o.start(now); o.stop(now + 1.4); o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (_) {} };
        timer = setTimeout(note, 500 + Math.random() * 600);
      };
      timer = setTimeout(note, 300);
    }
    function stopSynth() {
      if (!ctx || !master) return; clearTimeout(timer); const t = ctx.currentTime, m = master, list = nodes;
      m.gain.cancelScheduledValues(t); m.gain.setValueAtTime(Math.max(m.gain.value, 0.0001), t); m.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      setTimeout(() => { list.forEach((n) => { try { if (n.stop) n.stop(); n.disconnect(); } catch (_) {} }); try { m.disconnect(); } catch (_) {} }, 700);
      master = null; nodes = [];
    }
    function start() { if (playing) return; playing = true; if (useFile && fileEl) { try { fileEl.volume = 0; const p = fileEl.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {} fadeFile(0.8, 600); } else startSynth(); }
    function stop() { if (!playing) return; playing = false; if (useFile && fileEl) fadeFile(0, 500, () => { try { fileEl.pause(); } catch (_) {} }); else stopSynth(); }

    // one-shot sounds for the 3·2·1 and the celebration (always synth)
    function chime(step) {
      if (!unlock()) return; const now = ctx.currentTime; const base = 60 + (3 - step) * 4;
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = n2f(base);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.3, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
      o.connect(g).connect(ctx.destination); o.start(now); o.stop(now + 0.7); o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (_) {} };
    }
    function celebrate() {
      if (!unlock()) return; const now = ctx.currentTime;
      [72, 76, 79, 84].forEach((m, i) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = n2f(m); const g = ctx.createGain(); const s = now + i * 0.08; g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(0.25, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 1.6); o.connect(g).connect(ctx.destination); o.start(s); o.stop(s + 1.7); o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (_) {} }; });
      if (!playing) { playing = true; if (useFile && fileEl) { try { const p = fileEl.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {} fadeFile(0.8, 800); } else startSynth(); }
    }
    function render() { const b = $('btn-music'); if (!b) return; b.setAttribute('aria-pressed', playing ? 'true' : 'false'); b.textContent = playing ? '🔊 Music on' : '🎵 Music'; }
    function toggle() { if (playing) stop(); else { unlock(); start(); } render(); }
    function bind() {
      probe();
      const b = $('btn-music'); if (b) b.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
      document.addEventListener('visibilitychange', () => { if (useFile && fileEl) { if (document.hidden) { try { fileEl.pause(); } catch (_) {} } else if (playing) { try { fileEl.play(); } catch (_) {} } } else if (ctx) { if (document.hidden && ctx.state === 'running') ctx.suspend().catch(() => {}); else if (playing && ctx.state === 'suspended') ctx.resume().catch(() => {}); } });
      render();
    }
    return { bind, toggle, start, unlock, chime, celebrate, render, get playing() { return playing; } };
  })();

  /* ---------- init ---------- */
  function init() {
    personalize();
    buildFrames();
    buildFlowerbed();
    buildFireflies();
    audio.bind();
    fx('init', { fireworksCanvas: $('fx-fireworks'), heartsCanvas: $('fx-hearts') });
    fx('sparkleTrail', true);

    const enter = $('g-enter');
    if (enter) enter.addEventListener('click', () => {
      goTo('g-garden');
      fx('startHearts');
      audio.unlock(); audio.start(); audio.render();
    });
    const begin = $('g-begin');
    if (begin) begin.addEventListener('click', () => { goTo('g-count'); runCountdown(); });

    document.documentElement.classList.add('is-loaded');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
