/* ============================================================
   NewYear 2027 — app.js
   Scene controller · personalization · typewriter · countdown ·
   share · Web Audio music.  Vanilla ES2020, no dependencies.
   Depends on window.Effects (js/effects.js) — every call guarded.
   ============================================================ */
(function () {
  'use strict';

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
  const SCENE_IDS = ['scene-gift', 'scene-reveal', 'scene-wishes', 'scene-countdown', 'scene-share'];
  const DEFAULT_TO = 'Beautiful Soul';
  const DEFAULT_FROM = 'Ali Hassan · Mr.Crystal';
  const TARGET = new Date(2027, 0, 1, 0, 0, 0);     // local midnight, 1 Jan 2027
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
    opened: false,       // gift opened?
    is2027: false,       // countdown reached
    megaFired: false,    // megaBurst already shown
    musicOn: false
  };

  /* =====================================================
     3. Personalization (?to=&from=)
     ===================================================== */
  function clean(value, fallback) {
    const v = (value || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    return v || fallback;
  }
  function personalize() {
    let params;
    try { params = new URLSearchParams(location.search); } catch (_) { params = new URLSearchParams(); }
    state.to = clean(params.get('to'), DEFAULT_TO);
    state.from = clean(params.get('from'), DEFAULT_FROM);
    setText($('greet-name'), `Dear ${state.to},`);
    document.querySelectorAll('[data-from]').forEach((el) => { el.textContent = state.from; });
    document.title = `A New Year surprise for ${state.to} 🎁`;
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
      btn.textContent = i === 3 ? 'One more thing 💌' : 'Continue ✨';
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
    setTimeout(() => {
      goTo(1);
      fx('startFireworks', 1);
      fx('startHearts');
      fx('sparkleTrail', true);
      if (state.musicOn) audio.start();
    }, 900);
  }
  function bindGift() {
    const scene = $('scene-gift');
    const box = $('gift-box');
    const onTap = (e) => { if (e && e.preventDefault && e.cancelable) e.preventDefault(); openGift(); };
    if (scene) scene.addEventListener('click', onTap);
    else if (box) box.addEventListener('click', onTap);
    if (box) box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') onTap(e); });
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
    setText($('cd-title'), "It's 2027! 🎆");
    ['cd-days', 'cd-hours', 'cd-mins', 'cd-secs'].forEach((id) => setText($(id), '00'));
    maybeMegaBurst();
  }
  function maybeMegaBurst() {
    if (state.is2027 && !state.megaFired && state.scene === 3) {
      state.megaFired = true;
      fx('megaBurst');
      try { if (navigator.vibrate) navigator.vibrate([40, 60, 80]); } catch (_) { /* ignore */ }
    }
  }
  function tickCountdown() {
    const diff = TARGET.getTime() - Date.now();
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
     6. Share scene
     ===================================================== */
  function buildShareUrl(to, from) {
    const base = location.origin + location.pathname;
    const q = new URLSearchParams();
    if (to) q.set('to', to);
    if (from) q.set('from', from);
    const qs = q.toString();
    return qs ? `${base}?${qs}` : base;
  }
  function bindShare() {
    const nameIn = $('share-name');
    const fromIn = $('share-from');
    const link = $('share-link');
    if (fromIn && !fromIn.value) fromIn.value = state.from;

    const current = () => ({
      to: clean(nameIn && nameIn.value, ''),
      from: clean(fromIn && fromIn.value, state.from)
    });
    const update = () => { const c = current(); setText(link, buildShareUrl(c.to, c.from)); return c; };
    [nameIn, fromIn].forEach((el) => el && el.addEventListener('input', update));
    update();

    const wa = $('btn-whatsapp');
    if (wa) wa.addEventListener('click', () => {
      const c = update();
      const url = buildShareUrl(c.to, c.from);
      const msg = `🎁 I made a little New Year surprise just for you, ${c.to || 'my dear'}… open it 💝 ${url}`;
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    });

    const copy = $('btn-copy');
    if (copy) {
      const original = copy.textContent;
      copy.addEventListener('click', async () => {
        const c = update();
        const url = buildShareUrl(c.to, c.from);
        let ok = false;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(url); ok = true; }
        } catch (_) { /* fall through */ }
        if (!ok) {                                   // legacy fallback
          try {
            const ta = document.createElement('textarea');
            ta.value = url; ta.setAttribute('readonly', '');
            ta.style.cssText = 'position:fixed;opacity:0;left:-9999px';
            document.body.appendChild(ta); ta.select();
            ok = document.execCommand('copy');
            document.body.removeChild(ta);
          } catch (_) { ok = false; }
        }
        copy.textContent = ok ? 'Copied 💖' : 'Copy failed 😔';
        setTimeout(() => { copy.textContent = original; }, 1600);
      });
    }

    const native = $('btn-share-native');
    if (native) {
      if (!navigator.share) native.hidden = true;
      else native.addEventListener('click', async () => {
        const c = update();
        try {
          await navigator.share({
            title: 'A New Year surprise 🎁',
            text: `🎁 I made a little New Year surprise just for you, ${c.to || 'my dear'}… open it 💝`,
            url: buildShareUrl(c.to, c.from)
          });
        } catch (_) { /* user cancelled */ }
      });
    }
  }

  /* =====================================================
     7. Audio — Web Audio only (soft pad + pentatonic bells)
     ===================================================== */
  const audio = (() => {
    let ctx = null, master = null, nodes = [], bellTimer = 0, playing = false, stopTimer = 0;
    const AC = window.AudioContext || window.webkitAudioContext;
    // C major pentatonic, C5..A6
    const BELLS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21].map((s) => 523.25 * Math.pow(2, s / 12));

    function unlock() {
      if (!AC) return null;
      try {
        if (!ctx) ctx = new AC();
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      } catch (_) { ctx = null; }
      return ctx;
    }

    function start() {
      if (playing || !unlock()) return;
      clearTimeout(stopTimer);
      playing = true;
      const t = ctx.currentTime;

      master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, t);
      master.gain.exponentialRampToValueAtTime(0.18, t + 0.6);     // fade in
      master.connect(ctx.destination);

      // --- pad: two detuned oscillators → lowpass (LFO-swept) → gain
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 520; filter.Q.value = 0.7;
      const padGain = ctx.createGain(); padGain.gain.value = 0.32;
      filter.connect(padGain).connect(master);

      const oscA = ctx.createOscillator(); oscA.type = 'sine'; oscA.frequency.value = 130.81; oscA.detune.value = -6;      // C3
      const oscB = ctx.createOscillator(); oscB.type = 'triangle'; oscB.frequency.value = 196.0; oscB.detune.value = 6;    // G3
      const oscBGain = ctx.createGain(); oscBGain.gain.value = 0.45;
      oscA.connect(filter); oscB.connect(oscBGain).connect(filter);

      const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.08;
      const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 260;
      lfo.connect(lfoAmt).connect(filter.frequency);
      [oscA, oscB, lfo].forEach((o) => o.start(t));
      nodes = [oscA, oscB, lfo, oscBGain, lfoAmt, filter, padGain];

      // --- bell bus with light feedback delay
      const bellBus = ctx.createGain(); bellBus.gain.value = 0.9;
      const delay = ctx.createDelay(1.0); delay.delayTime.value = 0.42;
      const feedback = ctx.createGain(); feedback.gain.value = 0.32;
      const wet = ctx.createGain(); wet.gain.value = 0.35;
      bellBus.connect(master);
      bellBus.connect(delay); delay.connect(feedback).connect(delay); delay.connect(wet).connect(master);
      nodes.push(bellBus, delay, feedback, wet);

      const bell = () => {
        if (!playing || !ctx) return;
        const now = ctx.currentTime;
        const o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.value = BELLS[Math.floor(Math.random() * BELLS.length)];
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.22, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);   // fast exponential decay
        o.connect(g).connect(bellBus);
        o.start(now); o.stop(now + 1.5);
        o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (_) { /* ignore */ } };
        bellTimer = setTimeout(bell, 600 + Math.random() * 800);
      };
      bellTimer = setTimeout(bell, 400);
    }

    function stop() {
      if (!playing || !ctx || !master) return;
      playing = false;
      clearTimeout(bellTimer);
      const t = ctx.currentTime;
      const m = master, list = nodes;
      m.gain.cancelScheduledValues(t);
      m.gain.setValueAtTime(Math.max(m.gain.value, 0.0001), t);
      m.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);      // fade out
      stopTimer = setTimeout(() => {
        list.forEach((n) => { try { if (n.stop) n.stop(); n.disconnect(); } catch (_) { /* ignore */ } });
        try { m.disconnect(); } catch (_) { /* ignore */ }
      }, 700);
      master = null; nodes = [];
    }

    function render() {
      const btn = $('btn-music');
      if (!btn) return;
      btn.setAttribute('aria-pressed', state.musicOn ? 'true' : 'false');
      btn.textContent = state.musicOn ? '🔇 Mute' : '🎵 Music';
    }

    function toggle() {
      state.musicOn = !state.musicOn;
      render();
      if (state.musicOn) { unlock(); start(); } else stop();
    }

    function bind() {
      const btn = $('btn-music');
      if (btn) btn.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
      render();
      document.addEventListener('visibilitychange', () => {   // be polite when tab hidden
        if (!ctx) return;
        if (document.hidden) { if (ctx.state === 'running') ctx.suspend().catch(() => {}); }
        else if (state.musicOn && ctx.state === 'suspended') ctx.resume().catch(() => {});
      });
    }

    return { unlock, start, stop, toggle, bind, get playing() { return playing; } };
  })();

  /* =====================================================
     8. Init
     ===================================================== */
  function init() {
    scenes = SCENE_IDS.map($).filter(Boolean);
    personalize();
    buildDots();
    bindNav();
    bindGift();
    bindShare();
    audio.bind();

    // Effects canvases (idempotent if effects.js already self-initialised)
    const fw = $('fx-fireworks'), hearts = $('fx-hearts');
    if (fw || hearts) fx('init', { fireworksCanvas: fw, heartsCanvas: hearts });

    startCountdown();
    goTo(0);
    document.documentElement.classList.add('is-loaded');
  }

  window.App = { goTo, next, prev, audio, state };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
