/* ============================================================
   NewYear 2027 — app.js
   Scene controller · personalization · typewriter · countdown ·
   share · Web Audio music.  Vanilla ES2020, no dependencies.
   Depends on window.Effects (js/effects.js) — every call guarded.
   ============================================================ */
(function () {
  'use strict';
  const titleCase = (s) => String(s).split(' ').map((w) => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(' ');

  /* ---------- tiny helpers ---------- */
  const $ = (id) => document.getElementById(id);
  const FX = () => (window.Effects && typeof window.Effects === 'object' ? window.Effects : null);
  const fx = (name, ...args) => {            // safe Effects call
    const e = FX();
    if (e && typeof e[name] === 'function') { try { return e[name](...args); } catch (_) { /* ignore */ } }
    return undefined;
  };
  const pad2 = (n) => String(n).padStart(2, '0');
  const setText = (el, text) => { if (el) el.textContent = text; };

  /* ---------- constants ---------- */
  const SCENE_IDS = ['scene-gift', 'scene-reveal', 'scene-wishes', 'scene-countdown'];
  const DEFAULT_TO = 'Beautiful Soul';
  const DEFAULT_FROM = 'Ali Hassan · Mr.Crystal';
  const TARGET = new Date(2027, 0, 1, 0, 0, 0);     // local midnight, 1 Jan 2027
  let demoNow = false;                               // ?demo=2027 forces the finale for preview
  const WISHES = [
    'May 2027 treat you as softly as you deserve 🌸',
    'Your smile is the only firework I need ✨',
    'New year, same magic in your eyes 💫',
    'May every dream you whisper come true 🌙',
    'You are the most beautiful beginning of my 2027 💝',
    'Twelve new months of you being wonderful 🌷',
    "Here's to laughter, love, and late-night stars 🌟",
    'Sparkle louder than the fireworks tonight 💖'
  ];

  /* ---------- shared state ---------- */
  const state = {
    scene: 0,
    to: DEFAULT_TO,
    from: DEFAULT_FROM,
    hasName: false,
    demo2027: false,
    opened: false,       // gift opened?
    is2027: false,       // countdown reached
    megaFired: false,    // megaBurst already shown
    musicOn: false, musicMuted: false,
  };

  /* =====================================================
     3. Personalization (?to=&from=)
     ===================================================== */
  function clean(value, fallback) {
    const v = (value || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    return v || fallback;
  }
  function applyName(name) {
    state.to = titleCase(clean(name, DEFAULT_TO));
    setText($('greet-name'), `Dear ${state.to},`);
    document.title = `A New Year surprise for ${state.to} 🎁`;
  }
  function personalize() {
    let params;
    try { params = new URLSearchParams(location.search); } catch (_) { params = new URLSearchParams(); }
    const toParam = clean(params.get('to'), '');
    state.hasName = !!toParam;                 // did the link already carry a name?
    state.from = DEFAULT_FROM;                 // 'from' is fixed — always Ali Hassan, never from the URL
    document.querySelectorAll('[data-from]').forEach((el) => { el.textContent = state.from; });
    applyName(toParam || DEFAULT_TO);
    // Quick name step: only ask when the link has no name baked in
    const ask = $('name-ask');
    if (ask) ask.hidden = state.hasName;
    state.demo2027 = /2027|finale|preview/i.test(params.get('demo') || '');
  }

  /* =====================================================
     1. Scene state machine
     ===================================================== */
  let scenes = [];
  let dots = [];

  function buildDots() {
    const wrap = $('scene-dots');
    if (!wrap) return;
    wrap.textContent = '';
    dots = scenes.map((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dot';
      b.setAttribute('aria-label', `Go to part ${i + 1}`);
      b.addEventListener('click', () => goTo(i));
      wrap.appendChild(b);
      return b;
    });
  }

  function goTo(index) {
    if (!scenes.length) return;
    const i = Math.max(0, Math.min(scenes.length - 1, index | 0));
    state.scene = i;
    scenes.forEach((sc, k) => {
      const on = k === i;
      sc.classList.toggle('is-active', on);
      sc.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    dots.forEach((d, k) => {
      d.classList.toggle('is-active', k === i);
      if (k === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
    });
    const btn = $('btn-next');
    if (btn) {
      btn.hidden = i === 0 || i === scenes.length - 1;
      btn.textContent = 'Continue ✨';
    }
    maybeMegaBurst();
    if (i === 1) typeLoop();        // wake typewriter if it was parked
  }
  const next = () => goTo(state.scene + 1);
  const prev = () => goTo(Math.max(1, state.scene - 1));   // never back into the gift

  function bindNav() {
    const btn = $('btn-next');
    if (btn) btn.addEventListener('click', next);

    // keyboard arrows (not while typing in an input)
    document.addEventListener('keydown', (e) => {
      if (state.scene < 1) return;
      const tag = (e.target && e.target.tagName) || '';
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
    });

    // horizontal swipe (>50px, more horizontal than vertical)
    let sx = 0, sy = 0, tracking = false;
    document.addEventListener('touchstart', (e) => {
      if (state.scene < 1 || !e.touches || !e.touches.length) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    document.addEventListener('touchend', (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
      // inside the horizontally-scrolling wish cards, only swipe scenes from the edges
      const target = e.target && e.target.closest ? e.target.closest('.wish-card') : null;
      if (target) return;
      if (dx < 0) next(); else prev();
    }, { passive: true });
  }

  /* =====================================================
     2. Gift scene
     ===================================================== */
  function openGift() {
    if (state.opened) return;
    // If the visitor typed their own name (unpersonalised link), use it now.
    if (!state.hasName) {
      const input = $('visitor-name');
      if (input && input.value.trim()) applyName(input.value);
    }
    state.opened = true;
    const box = $('gift-box');
    if (box) {
      box.classList.add('is-open');
      const r = box.getBoundingClientRect();
      fx('confetti', r.left + r.width / 2, r.top + r.height / 2);
    } else {
      fx('confetti', innerWidth / 2, innerHeight / 2);
    }
    try { if (navigator.vibrate) navigator.vibrate(30); } catch (_) { /* ignore */ }
    audio.unlock();                                   // gesture-gated audio
    if (!state.musicMuted) { state.musicOn = true; audio.start(); audio.render(); }
    setTimeout(() => {
      goTo(1);
      fx('startFireworks', 1);
      fx('startHearts');
      fx('sparkleTrail', true);
    }, 900);
  }
  function bindGift() {
    const scene = $('scene-gift');
    const box = $('gift-box');
    const onTap = (e) => { if (e && e.preventDefault && e.cancelable) e.preventDefault(); openGift(); };
    if (scene) scene.addEventListener('click', onTap);
    else if (box) box.addEventListener('click', onTap);
    if (box) box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') onTap(e); });
    // Typing a name must not open the gift; Enter in the field opens it.
    const ask = $('name-ask');
    if (ask) ask.addEventListener('click', (e) => e.stopPropagation());
    const input = $('visitor-name');
    if (input) input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); openGift(); } });
  }

  /* =====================================================
     4. Typewriter (#typewriter)
     ===================================================== */
  const tw = { i: 0, pos: 0, deleting: false, timer: 0, running: false };
  function typeLoop() {
    const el = $('typewriter');
    if (!el || tw.running) return;
    tw.running = true;
    const step = () => {
      if (state.scene !== 1) { tw.running = false; return; }   // park until scene active
      const text = WISHES[tw.i % WISHES.length];
      let delay;
      if (!tw.deleting) {
        tw.pos++;
        el.textContent = text.slice(0, tw.pos);
        if (tw.pos >= text.length) { tw.deleting = true; delay = 1800; } else delay = 45;
      } else {
        tw.pos--;
        el.textContent = text.slice(0, tw.pos);
        if (tw.pos <= 0) { tw.deleting = false; tw.i++; delay = 350; } else delay = 22;
      }
      tw.timer = setTimeout(step, delay);
    };
    step();
  }

  /* =====================================================
     5. Countdown → 2027-01-01 00:00 local
     ===================================================== */
  function reach2027() {
    if (state.is2027) return;
    state.is2027 = true;
    const sc = $('scene-countdown');
    if (sc) sc.classList.add('is-2027');
    setText($('cd-title'), "It's 2027!");
    ['cd-days', 'cd-hours', 'cd-mins', 'cd-secs'].forEach((id) => setText($(id), '00'));
    maybeMegaBurst();
    fx('startFireworks', 2.4);
    fx('startHearts');
  }
  function maybeMegaBurst() {
    if (state.is2027 && !state.megaFired && state.scene === 3) {
      state.megaFired = true;
      fx('megaBurst');
      try { if (navigator.vibrate) navigator.vibrate([40, 60, 80]); } catch (_) { /* ignore */ }
    }
  }
  function tickCountdown() {
    const diff = demoNow ? -1 : (TARGET.getTime() - Date.now());
    if (diff <= 0) { reach2027(); return; }
    const s = Math.floor(diff / 1000);
    setText($('cd-days'), pad2(Math.floor(s / 86400)));
    setText($('cd-hours'), pad2(Math.floor((s % 86400) / 3600)));
    setText($('cd-mins'), pad2(Math.floor((s % 3600) / 60)));
    const secs = $('cd-secs');
    setText(secs, pad2(s % 60));
    if (secs) { secs.classList.add('tick'); setTimeout(() => secs.classList.remove('tick'), 300); }
  }
  function startCountdown() {
    tickCountdown();
    setInterval(tickCountdown, 1000);
  }

  /* =====================================================
     7. Audio — Web Audio only (soft pad + pentatonic bells)
     ===================================================== */
  const audio = (() => {
    let ctx = null, master = null, nodes = [], timers = [], playing = false, stopTimer = 0, chordIdx = 0;
    let fileEl = null, useFile = false, fileRamp = 0;
    const AC = window.AudioContext || window.webkitAudioContext;
    const n2f = (m) => 440 * Math.pow(2, (m - 69) / 12);          // MIDI -> Hz
    // Dreamy progression: Cmaj7 - Am7 - Fmaj7 - G(add9)  (pad voicings, MIDI)
    const CHORDS = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 69]];
    // Melody pool per chord: chord tones + pentatonic colour, one octave up
    const MELODY = [[72, 76, 79, 83, 86], [69, 72, 76, 79, 84], [65, 69, 72, 76, 81], [67, 71, 74, 79, 81]];

    function unlock() {
      if (!AC) return null;
      try {
        if (!ctx) ctx = new AC();
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      } catch (_) { ctx = null; }
      return ctx;
    }
    const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };

    // ---- optional external song file: drop a track at MUSIC_FILE and it plays instead of the synth ----
    const MUSIC_FILE = 'assets/garden.mp4';
    function probeFile() {
      try {
        const a = new Audio();
        a.preload = 'auto'; a.loop = true; a.volume = 0;
        a.addEventListener('canplaythrough', () => { fileEl = a; useFile = true; }, { once: true });
        a.addEventListener('error', () => { useFile = false; fileEl = null; });
        a.src = MUSIC_FILE;
      } catch (_) { useFile = false; }
    }
    function fadeFile(to, ms, then) {
      if (!fileEl) { if (then) then(); return; }
      clearInterval(fileRamp);
      const from = fileEl.volume, steps = Math.max(1, Math.round(ms / 40)); let i = 0;
      fileRamp = setInterval(() => {
        i++; const v = from + (to - from) * (i / steps);
        try { fileEl.volume = Math.max(0, Math.min(1, v)); } catch (_) { /* ignore */ }
        if (i >= steps) { clearInterval(fileRamp); if (then) then(); }
      }, 40);
    }
    function startFile() {
      if (!fileEl) return;
      try { fileEl.volume = 0; const p = fileEl.play(); if (p && p.catch) p.catch(() => {}); } catch (_) { /* ignore */ }
      fadeFile(0.8, 600);
    }
    function stopFile() { fadeFile(0, 500, () => { try { fileEl.pause(); } catch (_) { /* ignore */ } }); }

    // Route to the file when present, otherwise the built-in synth
    function start() { if (useFile) { playing = true; startFile(); } else startSynth(); }
    function stop() { if (useFile) { playing = false; stopFile(); } else stopSynth(); }

    function startSynth() {
      if (playing || !unlock()) return;
      clearTimeout(stopTimer);
      playing = true;
      const t = ctx.currentTime;

      master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, t);
      master.gain.exponentialRampToValueAtTime(0.42, t + 1.2);           // audible on phone speakers
      const comp = ctx.createDynamicsCompressor();                        // keeps peaks polite
      comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = 0.01; comp.release.value = 0.25;
      master.connect(comp).connect(ctx.destination);

      // --- warm pad: 4 voices (triangle + detuned sine pairs) -> lowpass with slow LFO sweep
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 1400; filter.Q.value = 0.6;
      const padGain = ctx.createGain(); padGain.gain.value = 0.16;
      filter.connect(padGain).connect(master);
      const voices = CHORDS[0].map((m, i) => {
        const o1 = ctx.createOscillator(); o1.type = 'triangle'; o1.frequency.value = n2f(m); o1.detune.value = -5;
        const o2 = ctx.createOscillator(); o2.type = 'sine';     o2.frequency.value = n2f(m); o2.detune.value = 6;
        const g = ctx.createGain(); g.gain.value = i === 0 ? 0.9 : 0.7;
        o1.connect(g); o2.connect(g); g.connect(filter);
        o1.start(t); o2.start(t);
        nodes.push(o1, o2, g);
        return [o1, o2];
      });
      const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.07;
      const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 500;
      lfo.connect(lfoAmt).connect(filter.frequency); lfo.start(t);
      nodes.push(lfo, lfoAmt, filter, padGain, comp);

      // --- sparkle bus: bells through a feedback delay
      const bus = ctx.createGain(); bus.gain.value = 1;
      const delay = ctx.createDelay(1.0); delay.delayTime.value = 0.375;
      const fb = ctx.createGain(); fb.gain.value = 0.34;
      const wet = ctx.createGain(); wet.gain.value = 0.4;
      bus.connect(master); bus.connect(delay); delay.connect(fb).connect(delay); delay.connect(wet).connect(master);
      nodes.push(bus, delay, fb, wet);

      const bell = (midi, vel, dur) => {
        if (!playing || !ctx) return;
        const now = ctx.currentTime;
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = n2f(midi);
        const h = ctx.createOscillator(); h.type = 'sine'; h.frequency.value = n2f(midi) * 3;   // bell overtone
        const hg = ctx.createGain(); hg.gain.value = 0.18;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vel, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        o.connect(g); h.connect(hg).connect(g); g.connect(bus);
        o.start(now); h.start(now); o.stop(now + dur + 0.1); h.stop(now + dur + 0.1);
        o.onended = () => { try { o.disconnect(); h.disconnect(); hg.disconnect(); g.disconnect(); } catch (_) { /* ignore */ } };
      };

      // --- festive groove: soft kick + offbeat shaker (party feel) ---
      const perc = ctx.createGain(); perc.gain.value = 0.9; perc.connect(master);
      nodes.push(perc);
      const makeNoise = (dur) => { const b = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
      const kickHit = (now) => {
        const o = ctx.createOscillator(); o.type = 'sine'; const g = ctx.createGain();
        o.frequency.setValueAtTime(150, now); o.frequency.exponentialRampToValueAtTime(48, now + 0.12);
        g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.5, now + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        o.connect(g).connect(perc); o.start(now); o.stop(now + 0.2);
        o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (_) { /* ignore */ } };
      };
      const shakerHit = (now, vel) => {
        const srcN = ctx.createBufferSource(); srcN.buffer = makeNoise(0.05);
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000;
        const g = ctx.createGain(); g.gain.setValueAtTime(vel, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
        srcN.connect(hp).connect(g).connect(perc); srcN.start(now); srcN.stop(now + 0.08);
        srcN.onended = () => { try { srcN.disconnect(); hp.disconnect(); g.disconnect(); } catch (_) { /* ignore */ } };
      };
      const BEAT = 0.5;                                                   // ~120 BPM, upbeat
      const groove = () => {
        if (!playing || !ctx) return;
        const now = ctx.currentTime + 0.03;
        kickHit(now);
        shakerHit(now + BEAT / 2, 0.16);
        later(groove, BEAT * 1000);
      };
      later(groove, 250);

      // --- chord changes every 4s, glide the pad; melody follows the chord
      chordIdx = 0;
      const changeChord = () => {
        if (!playing || !ctx) return;
        chordIdx = (chordIdx + 1) % CHORDS.length;
        const now = ctx.currentTime;
        CHORDS[chordIdx].forEach((m, i) => voices[i].forEach((o) => {
          o.frequency.cancelScheduledValues(now);
          o.frequency.setValueAtTime(o.frequency.value, now);
          o.frequency.exponentialRampToValueAtTime(n2f(m), now + 0.9);
        }));
        bell(CHORDS[chordIdx][0] + 12, 0.22, 2.4);                       // soft root chime on each change
        later(changeChord, 4000);
      };
      later(changeChord, 4000);

      let step = 0;
      const melody = () => {
        if (!playing || !ctx) return;
        const pool = MELODY[chordIdx];
        if (Math.random() < 0.82) {                                       // occasional rests
          const leap = Math.random() < 0.6 ? (Math.random() < 0.5 ? 1 : -1) : Math.floor(Math.random() * pool.length) - step;
          step = Math.max(0, Math.min(pool.length - 1, step + leap));
          bell(pool[step], 0.3 + Math.random() * 0.12, 1.6 + Math.random() * 0.8);
        }
        later(melody, 420 + Math.random() * 520);
      };
      later(melody, 600);
    }

    function stopSynth() {
      if (!playing || !ctx || !master) return;
      playing = false;
      timers.forEach(clearTimeout); timers = [];
      const t = ctx.currentTime;
      const m = master, list = nodes;
      m.gain.cancelScheduledValues(t);
      m.gain.setValueAtTime(Math.max(m.gain.value, 0.0001), t);
      m.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);              // fade out
      stopTimer = setTimeout(() => {
        list.forEach((n) => { try { if (n.stop) n.stop(); n.disconnect(); } catch (_) { /* ignore */ } });
        try { m.disconnect(); } catch (_) { /* ignore */ }
      }, 800);
      master = null; nodes = [];
    }

    function render() {
      const btn = $('btn-music');
      if (!btn) return;
      btn.setAttribute('aria-pressed', state.musicOn ? 'true' : 'false');
      btn.textContent = state.musicOn ? '🔊 Music on' : '🔇 Music off';
    }

    function toggle() {
      state.musicOn = !state.musicOn;
      state.musicMuted = !state.musicOn;                                  // remember an explicit mute
      render();
      if (state.musicOn) { unlock(); start(); } else stop();
    }

    function bind() {
      probeFile();
      const btn = $('btn-music');
      if (btn) btn.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
      const autostart = () => { if (state.musicMuted || state.musicOn) return; state.musicOn = true; unlock(); start(); render(); };
      ['pointerdown', 'touchend', 'keydown', 'scroll'].forEach((ev) => document.addEventListener(ev, autostart, { once: true, passive: true }));
      render();
      document.addEventListener('visibilitychange', () => {   // be polite when tab hidden
        if (useFile && fileEl) {
          if (document.hidden) { try { fileEl.pause(); } catch (_) { /* ignore */ } }
          else if (state.musicOn) { try { const p = fileEl.play(); if (p && p.catch) p.catch(() => {}); } catch (_) { /* ignore */ } }
          return;
        }
        if (!ctx) return;
        if (document.hidden) { if (ctx.state === 'running') ctx.suspend().catch(() => {}); }
        else if (state.musicOn && ctx.state === 'suspended') ctx.resume().catch(() => {});
      });
      // Some phones need a second gesture to actually start audio: retry on the next touch/click
      const kick = () => {
        if (!state.musicOn) return;
        if (useFile && fileEl && fileEl.paused) { try { const p = fileEl.play(); if (p && p.catch) p.catch(() => {}); } catch (_) { /* ignore */ } }
        else if (!useFile && ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
      };
      document.addEventListener('touchend', kick, { passive: true });
      document.addEventListener('click', kick, { passive: true });
    }

    return { unlock, start, stop, toggle, bind, render, get playing() { return playing; } };
  })();

  /* =====================================================
     8. Init
     ===================================================== */
  // Robust mobile viewport height: dvh is good, but some in-app browsers (WhatsApp/
  // Instagram webviews) report it late, so we also set a --app-h pixel fallback.
  function setViewportVar() {
    try { document.documentElement.style.setProperty('--app-h', window.innerHeight + 'px'); } catch (_) { /* ignore */ }
  }

  function init() {
    setViewportVar();
    addEventListener('resize', setViewportVar, { passive: true });
    addEventListener('orientationchange', () => setTimeout(setViewportVar, 250), { passive: true });
    scenes = SCENE_IDS.map($).filter(Boolean);
    personalize();
    buildDots();
    bindNav();
    bindGift();
    audio.bind();

    // Effects canvases (idempotent if effects.js already self-initialised)
    const fw = $('fx-fireworks'), hearts = $('fx-hearts');
    if (fw || hearts) fx('init', { fireworksCanvas: fw, heartsCanvas: hearts });

    startCountdown();
    goTo(0);
    if (state.demo2027) {                             // preview the 2027 celebration immediately
      demoNow = true;
      goTo(3);
      fx('startFireworks', 2); fx('startHearts'); fx('sparkleTrail', true);
      reach2027();
    }
    document.documentElement.classList.add('is-loaded');
  }

  window.App = { goTo, next, prev, audio, state };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
