/* letter.js — surprise New Year envelope letter.
   Tap the envelope -> seal pops, flap opens, the wish types out. */
(function () {
  'use strict';
  const titleCase = (s) => String(s).split(' ').map((w) => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(' ');
  const $ = (id) => document.getElementById(id);
  const clean = (v, fb) => { const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 40); return s || fb; };
  const fx = (m, ...a) => { try { if (window.Effects && typeof window.Effects[m] === 'function') window.Effects[m](...a); } catch (_) {} };
  const reduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } })();

  const WISH = "As this year quietly turns into 2027, I wanted you to be the very first wish I make. Thank you for being my favourite part of every ordinary day. Here's to a brand new year of us — may it be soft, bright, and full of love. Happy New Year. 💖";

  let to = 'You', opened = false;

  function personalize() {
    let p; try { p = new URLSearchParams(location.search); } catch (_) { p = new URLSearchParams(); }
    to = titleCase(clean(p.get('to') || p.get('b'), 'You'));
    const g = $('greet'); if (g) g.textContent = `Dear ${to},`;
    document.title = `A New Year letter for ${to} 💌`;
    document.querySelectorAll('[data-from]').forEach((el) => { el.textContent = 'Ali Hassan'; });
  }

  function typeOut(el, text, done) {
    if (!el) return; if (reduce) { el.textContent = text; if (done) done(); return; }
    let i = 0;
    const step = () => { el.textContent = text.slice(0, i); i++; if (i <= text.length) setTimeout(step, 28); else if (done) done(); };
    step();
  }

  function open() {
    if (opened) return; opened = true;
    const env = $('env'), hint = $('tap-hint'), msg = $('letter-msg');
    if (env) env.classList.add('open');
    if (hint) hint.style.opacity = '0';
    try { if (navigator.vibrate) navigator.vibrate(40); } catch (_) {}
    if (window.Jukebox) { window.Jukebox.unlock(); window.Jukebox.start(); }
    fx('startHearts');
    setTimeout(() => {
      if (msg) { msg.hidden = false; requestAnimationFrame(() => msg.classList.add('show')); }
      typeOut($('wish-text'), WISH);
    }, 1100);
  }

  function init() {
    personalize();
    if (window.Jukebox) window.Jukebox.bind();
    fx('init', { heartsCanvas: $('fx-hearts') });
    const env = $('env');
    if (env) {
      env.addEventListener('click', open);
      env.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    }
    document.documentElement.classList.add('is-loaded');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
