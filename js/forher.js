/* forher.js — "For You" made-with-code love page.
   Tap the heart: bursts hearts and reveals a new reason each time. */
(function () {
  'use strict';
  const titleCase = (s) => String(s).split(' ').map((w) => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(' ');
  const $ = (id) => document.getElementById(id);
  const clean = (v, fb) => { const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 40); return s || fb; };
  const fx = (m, ...a) => { try { if (window.Effects && typeof window.Effects[m] === 'function') window.Effects[m](...a); } catch (_) {} };

  const REASONS = [
    'The way your eyes smile before your mouth does. 😊',
    'You make even a boring Tuesday feel like a date. 🌷',
    'Your voice is my favourite sound in the world. 🎧',
    'You are kind in the small, quiet ways nobody sees. 🤍',
    'Every plan sounds better when it has you in it. ✨',
    'You turn my worst days soft just by showing up. ☁️',
    'I love who I become when I am around you. 💫',
    'A hundred lifetimes, and I would pick you in all of them. 💖'
  ];
  let i = 0, started = false;

  function personalize() {
    let p; try { p = new URLSearchParams(location.search); } catch (_) { p = new URLSearchParams(); }
    const a = titleCase(clean(p.get('a'), 'Ali Hassan'));
    const b = titleCase(clean(p.get('b') || p.get('to'), 'You'));
    const n = $('fh-names'); if (n) n.textContent = `${a} & ${b}`;
    document.title = `For ${b} 💖`;
  }

  function tap() {
    if (!started) { started = true; if (window.Jukebox) { window.Jukebox.unlock(); window.Jukebox.start(); } fx('startHearts'); }
    const heart = $('heart');
    if (heart) { heart.classList.remove('beat'); void heart.offsetWidth; heart.classList.add('beat'); const r = heart.getBoundingClientRect(); fx('burst', r.left + r.width / 2, r.top + r.height / 2, { count: 26, colors: ['#ff5c8a', '#ffd1dc', '#ffd36e', '#b185db'] }); }
    try { if (navigator.vibrate) navigator.vibrate(20); } catch (_) {}
    const reason = $('reason');
    if (reason) {
      reason.style.opacity = '0';
      setTimeout(() => {
        if (i < REASONS.length) { reason.textContent = REASONS[i]; i++; }
        else { reason.textContent = '…and a hundred more I ran out of room to code. 💖'; }
        reason.style.opacity = '1';
        const count = $('heart-count');
        if (count) count.textContent = i < REASONS.length ? String(i) : '∞';
      }, 200);
    }
  }

  function init() {
    personalize();
    if (window.Jukebox) window.Jukebox.bind();
    fx('init', { heartsCanvas: $('fx-hearts') });
    fx('sparkleTrail', true);
    const heart = $('heart');
    if (heart) heart.addEventListener('click', tap);
    document.documentElement.classList.add('is-loaded');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
