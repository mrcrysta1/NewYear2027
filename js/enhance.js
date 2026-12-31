/* enhance.js — futuristic 3D interactions layered on top of app.js.
   All optional and defensive: if an element or API is missing, it no-ops.
   Honours prefers-reduced-motion. */
(function () {
  'use strict';
  const reduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } })();
  const fine = (() => { try { return matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (_) { return false; } })();
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- 3D coverflow for the wish cards ---------- */
  function coverflow() {
    const cards = $('wish-cards');
    if (!cards || reduce) return;
    const items = Array.prototype.slice.call(cards.querySelectorAll('.wish-card'));
    if (!items.length) return;

    let ticking = false;
    const update = () => {
      ticking = false;
      const box = cards.getBoundingClientRect();
      const mid = box.left + box.width / 2;
      items.forEach((card) => {
        const r = card.getBoundingClientRect();
        const c = r.left + r.width / 2;
        const d = clamp((c - mid) / box.width, -1, 1);       // -1 (left) .. 1 (right)
        const a = Math.abs(d);
        const rotateY = -d * 42;
        const scale = 1 - a * 0.22;
        const z = -a * 160;
        card.style.transform = `perspective(1200px) translateZ(${z}px) rotateY(${rotateY}deg) scale(${scale})`;
        card.style.opacity = String(1 - a * 0.45);
        card.style.zIndex = String(100 - Math.round(a * 100));
      });
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    cards.addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll, { passive: true });

    // Recompute when the wishes scene becomes visible (after the 3D transition settles).
    const scene = $('scene-wishes');
    if (scene && 'MutationObserver' in window) {
      new MutationObserver(() => {
        if (scene.classList.contains('is-active')) [60, 320, 720].forEach((t) => setTimeout(update, t));
      }).observe(scene, { attributes: true, attributeFilter: ['class'] });
    }
    setTimeout(update, 400);
  }

  /* ---------- Pointer / device-tilt parallax on the reveal scene ---------- */
  function parallax() {
    if (reduce) return;
    const year = document.querySelector('#scene-reveal .year');
    const title = document.querySelector('#scene-reveal .title-script');
    if (!year && !title) return;
    const apply = (nx, ny) => {                              // nx, ny in -1..1
      const rx = clamp(ny, -1, 1) * -6;
      const ry = clamp(nx, -1, 1) * 10;
      if (year) year.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(${nx * 10}px, ${ny * 6}px, 0)`;
      if (title) title.style.transform = `translate3d(${nx * 16}px, ${ny * 8}px, 0)`;
    };
    if (fine) {
      addEventListener('pointermove', (e) => {
        apply((e.clientX / innerWidth - 0.5) * 2, (e.clientY / innerHeight - 0.5) * 2);
      }, { passive: true });
    } else if (window.DeviceOrientationEvent) {
      addEventListener('deviceorientation', (e) => {
        if (e.gamma == null || e.beta == null) return;
        apply(clamp(e.gamma / 30, -1, 1), clamp((e.beta - 40) / 30, -1, 1));
      }, { passive: true });
    }
  }

  /* ---------- Magnetic primary button (desktop only) ---------- */
  function magnetic() {
    if (reduce || !fine) return;
    const btn = $('btn-next');
    if (!btn) return;
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * 0.18}px, ${(e.clientY - (r.top + r.height / 2)) * 0.28}px)`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
  }

  function init() { coverflow(); parallax(); magnetic(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
