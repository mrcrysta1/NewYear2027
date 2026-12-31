/* ============================================================================
   effects.js — Canvas FX engine for "NewYear 2027 · A Surprise For You"
   Exposes window.Effects (contract: DESIGN.md §5). Vanilla ES2020, no deps.

   Layers
     fireworksCanvas  rockets, bursts, confetti, sparkle trail  (additive glow)
     heartsCanvas     soft floating hearts                       (normal blend)

   A single requestAnimationFrame loop drives both layers. It stops itself when
   nothing is animating (battery) and pauses while the tab is hidden. Every
   public method is a safe no-op when init() was not called or a canvas is
   missing. Coordinates passed in are CSS pixels.
   ============================================================================ */
(function () {
  'use strict';

  /* ---------- palette & tuning ---------- */
  const ROSE = '#ff5c8a', BLUSH = '#ffd1dc', GOLD = '#ffd36e', VIOLET = '#b185db';
  const WHITE = '#ffffff', MINT = '#9ef0d1';
  const PALETTE = [ROSE, BLUSH, GOLD, VIOLET, WHITE];
  const CONFETTI_COLORS = PALETTE.concat(MINT);
  const HEART_COLORS = [ROSE, BLUSH, WHITE, VIOLET];
  const MAX_DPR = 2;             // cap device pixel ratio for fill-rate on phones
  const MOBILE_W = 768;          // below this width counts are trimmed a little
  const FRAME_MS = 1000 / 60;    // physics constants are tuned in 60fps frame units
  const G_PARTICLE = 0.06;       // gravity, px / frame^2
  const G_ROCKET = 0.18;
  const G_CONFETTI = 0.05;
  const SPARKLE_LIFE = 500;      // ms a pointer sparkle lives
  const SPARKLE_GAP = 30;        // ms throttle between pointer sparkles
  const TWO_PI = Math.PI * 2;

  /* ---------- state ---------- */
  let fw = null;                 // fireworks layer { canvas, ctx, w, h }
  let hc = null;                 // hearts layer
  let dpr = 1;
  let reduced = false;           // prefers-reduced-motion: reduce
  let inited = false;

  const rockets = [], particles = [], confettiBits = [], sparkles = [], hearts = [];
  let fireworksOn = false, intensity = 1, launchTimer = 0;
  let heartsOn = false;
  let trailOn = false, lastSparkleAt = 0;
  let rafId = 0, lastT = 0;
  let megaTimers = [];
  let resizeTimer = 0;

  /* ---------- helpers ---------- */
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const isMobile = () => (fw ? fw.w : window.innerWidth) < MOBILE_W;
  const hasFx = () => !!(fw && fw.ctx);
  const hasHearts = () => !!(hc && hc.ctx);

  /** Count multiplier: reduced motion -60%, small screens -25%. */
  function scaled(n) {
    const k = (reduced ? 0.4 : 1) * (isMobile() ? 0.75 : 1);
    return Math.max(4, Math.round(n * k));
  }

  /** Swap-remove: O(1) deletion where order does not matter. */
  function drop(arr, i) { arr[i] = arr[arr.length - 1]; arr.pop(); }

  function resolveCanvas(ref) {
    const el = typeof ref === 'string' ? document.getElementById(ref) : ref;
    if (!el || typeof el.getContext !== 'function') return null;
    const ctx = el.getContext('2d', { alpha: true });
    return ctx ? { canvas: el, ctx, w: 0, h: 0 } : null;
  }

  function sizeLayer(L) {
    if (!L) return;
    L.w = window.innerWidth;
    L.h = window.innerHeight;
    L.canvas.width = Math.round(L.w * dpr);
    L.canvas.height = Math.round(L.h * dpr);
    L.canvas.style.width = L.w + 'px';
    L.canvas.style.height = L.h + 'px';
    L.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // draw in CSS px from here on
  }

  function resizeAll() {
    dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    sizeLayer(fw);
    sizeLayer(hc);
  }

  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resizeAll, 150);
  }

  function clearLayer(L) {
    if (!L || !L.ctx) return;
    L.ctx.globalCompositeOperation = 'source-over';
    L.ctx.globalAlpha = 1;
    L.ctx.clearRect(0, 0, L.w, L.h);
  }

  /* ---------- main loop ---------- */
  function anythingActive() {
    return fireworksOn || heartsOn || rockets.length > 0 || particles.length > 0 ||
      confettiBits.length > 0 || sparkles.length > 0 || hearts.length > 0;
  }

  function ensureLoop() {
    if (rafId || document.hidden || !anythingActive()) return;
    lastT = 0;
    rafId = requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function frame(now) {
    rafId = 0;
    // dt in 60fps frame units; capped so a long stall never catapults particles
    const dt = lastT ? Math.min((now - lastT) / FRAME_MS, 3) : 1;
    lastT = now;
    if (hasFx()) stepFireworksLayer(dt, now);
    if (hasHearts()) stepHeartsLayer(dt);
    if (anythingActive()) {
      rafId = requestAnimationFrame(frame);
    } else {
      clearLayer(fw);
      clearLayer(hc);
    }
  }

  /* ---------- fireworks layer ---------- */
  function stepFireworksLayer(dt, now) {
    const ctx = fw.ctx;
    clearLayer(fw);
    if (fireworksOn) {
      launchTimer -= dt * FRAME_MS;
      if (launchTimer <= 0) {
        launchRocket();
        launchTimer = nextLaunchDelay();
      }
    }
    ctx.globalCompositeOperation = 'lighter'; // additive glow for light-emitting bits
    stepRockets(dt, ctx);
    stepParticles(dt, ctx);
    stepSparkles(now, ctx);
    ctx.globalCompositeOperation = 'source-over'; // confetti is paper, not light
    stepConfetti(dt, ctx);
    ctx.globalAlpha = 1;
  }

  function nextLaunchDelay() {
    const base = (900 / intensity) * (isMobile() ? 1.3 : 1);
    return base * rand(0.5, 1.4);
  }

  function launchRocket() {
    const x = rand(fw.w * 0.15, fw.w * 0.85);
    const apexY = rand(fw.h * 0.12, fw.h * 0.45);
    // launch speed chosen so the rocket stalls (and explodes) right at apexY
    const vy = -Math.sqrt(2 * G_ROCKET * (fw.h - apexY));
    rockets.push({ x, y: fw.h + 4, vx: rand(-0.6, 0.6), vy, color: pick(PALETTE), heart: Math.random() < 0.3 });
  }

  function stepRockets(dt, ctx) {
    // shadowBlur only here: a handful of rocket heads, never hundreds of particles
    ctx.shadowBlur = 10;
    ctx.fillStyle = WHITE;
    ctx.globalAlpha = 1;
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.vy += G_ROCKET * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      // trailing spark
      particles.push({ x: r.x, y: r.y, vx: rand(-0.4, 0.4), vy: rand(0.5, 1.5), size: 1.3,
        color: GOLD, life: 0.6, decay: 0.05, g: 0.02, f: 0.98 });
      if (r.vy >= -0.8) { // apex reached
        explode(r.x, r.y, { count: rand(60, 120), heart: r.heart,
          colors: [r.color, Math.random() < 0.5 ? WHITE : pick(PALETTE)] });
        drop(rockets, i);
        continue;
      }
      ctx.shadowColor = r.color;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2, 0, TWO_PI);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  /**
   * Core explosion. opts: { count, colors, heart, speed }. x, y in CSS px.
   * Heart bursts place particles along the classic parametric heart; velocity
   * proportional to the curve radius keeps the shape intact as it expands.
   */
  function explode(x, y, opts) {
    const o = opts || {};
    const n = scaled(o.count || 90);
    const colors = Array.isArray(o.colors) && o.colors.length ? o.colors : [pick(PALETTE), WHITE];
    const speed = o.speed || rand(4, 7);
    for (let i = 0; i < n; i++) {
      let vx, vy;
      if (o.heart) {
        const t = (i / n) * TWO_PI;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const s = speed * 0.06 * rand(0.92, 1.05); // 17 * 0.06 ≈ 1 → outer edge moves at ~speed
        vx = hx * s;
        vy = hy * s;
      } else {
        const a = Math.random() * TWO_PI, v = speed * (0.25 + Math.random() * 0.75);
        vx = Math.cos(a) * v;
        vy = Math.sin(a) * v;
      }
      particles.push({ x, y, vx, vy, size: rand(1.4, 2.8), color: pick(colors),
        life: 1, decay: rand(0.010, 0.020), g: G_PARTICLE, f: 0.955 });
    }
  }

  function stepParticles(dt, ctx) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.f;                       // friction (per-frame approximation)
      p.vy = p.vy * p.f + p.g * dt;      // friction + gravity
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0 || p.y > fw.h + 10) { drop(particles, i); continue; }
      ctx.globalAlpha = Math.min(1, p.life) * (0.75 + Math.random() * 0.25); // twinkle
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TWO_PI);
      ctx.fill();
    }
  }

  /* ---------- confetti ---------- */
  function spawnConfetti(x, y, count) {
    const n = scaled(count);
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI, 0), v = rand(3, 11); // upward hemisphere
      confettiBits.push({ x, y, vx: Math.cos(a) * v * rand(0.6, 1), vy: Math.sin(a) * v,
        w: rand(5, 9), h: rand(8, 14), color: pick(CONFETTI_COLORS),
        rot: rand(0, TWO_PI), rotV: rand(-0.2, 0.2), wob: rand(0, TWO_PI), wobV: rand(0.08, 0.2),
        life: 1, decay: rand(0.004, 0.008) });
    }
  }

  function stepConfetti(dt, ctx) {
    for (let i = confettiBits.length - 1; i >= 0; i--) {
      const c = confettiBits[i];
      c.vy = Math.min(c.vy + G_CONFETTI * dt, 3.5); // terminal velocity → paper-like drift
      c.vx *= 0.985;
      c.wob += c.wobV * dt;
      c.rot += c.rotV * dt;
      c.x += (c.vx + Math.sin(c.wob) * 1.2) * dt;    // side-to-side flutter
      c.y += c.vy * dt;
      c.life -= c.decay * dt;
      if (c.life <= 0 || c.y > fw.h + 20) { drop(confettiBits, i); continue; }
      ctx.globalAlpha = Math.min(1, c.life * 1.5);
      ctx.fillStyle = c.color;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.scale(1, Math.max(0.15, Math.abs(Math.cos(c.wob)))); // tumbling foreshortening
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
  }

  /* ---------- pointer sparkles ---------- */
  function starPath(ctx, x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = (i & 1) ? r * 0.35 : r;
      const a = rot + i * (Math.PI / 4);
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function spawnSparkle(x, y) {
    sparkles.push({ x: x + rand(-6, 6), y: y + rand(-6, 6), r: rand(3, 7), rot: rand(0, Math.PI),
      color: Math.random() < 0.5 ? WHITE : pick([GOLD, BLUSH, ROSE]), born: performance.now() });
  }

  function stepSparkles(now, ctx) {
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      const k = (now - s.born) / SPARKLE_LIFE; // 0 → 1 over its life
      if (k >= 1) { drop(sparkles, i); continue; }
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = s.color;
      starPath(ctx, s.x, s.y - k * 8, s.r * (1 - k * 0.5), s.rot + k);
      ctx.fill();
    }
  }

  function onPointerMove(e) {
    if (!hasFx()) return;
    const now = performance.now();
    if (now - lastSparkleAt < SPARKLE_GAP) return;
    lastSparkleAt = now;
    spawnSparkle(e.clientX, e.clientY);
    ensureLoop();
  }

  /* ---------- hearts layer ---------- */
  function targetHeartCount() {
    return Math.round((hc.w < MOBILE_W ? 18 : 30) * (reduced ? 0.4 : 1));
  }

  /** fromBottom=false scatters the heart anywhere on screen (initial fill). */
  function makeHeart(fromBottom) {
    const size = rand(10, 28);
    return {
      bx: rand(0, hc.w), y: fromBottom ? hc.h + size * 1.5 : rand(0, hc.h), size,
      alpha: rand(0.25, 0.7), vy: rand(0.25, 0.7) * (size / 18), // bigger = closer = faster
      sway: rand(10, 30), swayV: rand(0.008, 0.02), phase: rand(0, TWO_PI),
      color: pick(HEART_COLORS), fade: 1
    };
  }

  /** Bezier heart; (x, y) is the top-centre notch, spans x±s/2 and y..y+s. */
  function heartPath(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s / 4);
    ctx.bezierCurveTo(x, y, x - s / 2, y, x - s / 2, y + s / 4);
    ctx.bezierCurveTo(x - s / 2, y + s / 2, x, y + s * 0.75, x, y + s);
    ctx.bezierCurveTo(x, y + s * 0.75, x + s / 2, y + s / 2, x + s / 2, y + s / 4);
    ctx.bezierCurveTo(x + s / 2, y, x, y, x, y + s / 4);
    ctx.closePath();
  }

  function stepHeartsLayer(dt) {
    const ctx = hc.ctx;
    clearLayer(hc);
    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i];
      h.phase += h.swayV * dt;
      h.y -= h.vy * dt;
      if (!heartsOn) h.fade -= 0.012 * dt;               // stopHearts(): fade out gracefully
      if (h.fade <= 0) { drop(hearts, i); continue; }
      if (h.y < -h.size * 1.5) {                          // floated off the top
        if (heartsOn) Object.assign(h, makeHeart(true)); else { drop(hearts, i); continue; }
      }
      ctx.globalAlpha = h.alpha * h.fade;
      ctx.fillStyle = h.color;
      heartPath(ctx, h.bx + Math.sin(h.phase) * h.sway, h.y, h.size);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- public API ---------- */

  /** init({ fireworksCanvas, heartsCanvas }) — elements or ids. Safe to call again. */
  function init(opts) {
    const o = opts || {};
    fw = resolveCanvas(o.fireworksCanvas);
    hc = resolveCanvas(o.heartsCanvas);
    if (!inited) {
      inited = true;
      const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
      if (mq) {
        reduced = mq.matches;
        const onMq = (e) => { reduced = e.matches; if (reduced) sparkleTrail(false); };
        if (mq.addEventListener) mq.addEventListener('change', onMq); else mq.addListener(onMq);
      }
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('orientationchange', onResize, { passive: true });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopLoop(); else ensureLoop();
      });
    }
    resizeAll();
    return Effects;
  }

  /** Continuous rocket launches. intensity 1 ≈ one rocket / 0.9s; clamped 0.1–5. */
  function startFireworks(level) {
    if (!hasFx()) return;
    intensity = clamp(Number(level) || 1, 0.1, 5);
    fireworksOn = true;
    launchTimer = 0; // first rocket on the next frame
    ensureLoop();
  }

  /** Stops new launches; in-flight rockets and sparks finish naturally. */
  function stopFireworks() { fireworksOn = false; }

  /** Single explosion at CSS px. opts: { count=90, colors=[..], heart=false }. */
  function burst(x, y, opts) {
    if (!hasFx()) return;
    const o = opts || {};
    explode(Number.isFinite(x) ? x : fw.w / 2, Number.isFinite(y) ? y : fw.h / 2,
      { count: o.count, colors: o.colors, heart: !!o.heart, speed: o.speed });
    ensureLoop();
  }

  /** The 2027 moment: 6–8 big staggered bursts across the screen over ~1.5s + confetti. */
  function megaBurst() {
    if (!hasFx()) return;
    megaTimers.forEach(clearTimeout);
    megaTimers = [];
    const n = 6 + ((Math.random() * 3) | 0); // 6, 7 or 8
    const w = fw.w, h = fw.h;
    for (let i = 0; i < n; i++) {
      const delay = i * (1500 / (n - 1)) + rand(0, 80);
      megaTimers.push(setTimeout(() => {
        const x = w * (0.1 + 0.8 * (i / (n - 1))) + rand(-w * 0.05, w * 0.05);
        explode(x, rand(h * 0.18, h * 0.5), { count: 150, heart: i % 2 === 1, speed: rand(6, 9),
          colors: i % 2 === 1 ? [ROSE, BLUSH, WHITE] : [GOLD, WHITE, pick(PALETTE)] });
        ensureLoop();
      }, delay));
    }
    spawnConfetti(w / 2, h * 0.35, 120);
    megaTimers.push(setTimeout(() => { spawnConfetti(w / 2, h * 0.3, 120); ensureLoop(); }, 750));
    ensureLoop();
  }

  /** Soft translucent hearts drifting upward (18 on mobile, 30 on desktop). */
  function startHearts() {
    if (!hasHearts()) return;
    heartsOn = true;
    hearts.forEach((h) => { h.fade = 1; });
    const target = targetHeartCount();
    while (hearts.length < target) hearts.push(makeHeart(false));
    ensureLoop();
  }

  /** Hearts fade out over ~1.5s, then the layer clears and stops drawing. */
  function stopHearts() { heartsOn = false; }

  /** 120 fluttering confetti rectangles from (x, y) in CSS px — the gift-open burst. */
  function confetti(x, y) {
    if (!hasFx()) return;
    spawnConfetti(Number.isFinite(x) ? x : fw.w / 2, Number.isFinite(y) ? y : fw.h / 2, 120);
    ensureLoop();
  }

  /** Pointer sparkle trail on/off. Forced off under prefers-reduced-motion. */
  function sparkleTrail(enabled) {
    const want = !!enabled && !reduced;
    if (want === trailOn) return;
    trailOn = want;
    if (want) window.addEventListener('pointermove', onPointerMove, { passive: true });
    else window.removeEventListener('pointermove', onPointerMove);
  }

  const Effects = {
    init, startFireworks, stopFireworks, burst, megaBurst,
    startHearts, stopHearts, confetti, sparkleTrail
  };
  window.Effects = Effects;
})();
