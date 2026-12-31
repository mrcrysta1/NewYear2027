/* story.js — "Our Story", an Instagram-stories-style love journey that
   combines gift, photo chapters, a constellation heart, a 3·2·1 countdown
   and a New Year finale into ONE tap-through page.
   Name comes from the URL (no input is ever shown). Signed by Ali. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const clean = (v, fb) => { const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 40); return s || fb; };
  const fx = (m, ...a) => { try { if (window.Effects && typeof window.Effects[m] === 'function') window.Effects[m](...a); } catch (_) {} };
  const reduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } })();

  // Names from the URL — if present, we use them and never ask.
  let TO = 'Aleena';
  const FROM = 'Ali';
  (function readName() {
    let p; try { p = new URLSearchParams(location.search); } catch (_) { p = new URLSearchParams(); }
    TO = clean(p.get('to') || p.get('b') || p.get('name'), 'Aleena');
  })();

  // The story. Photo chapters use Aleena's pictures.
  const PHOTO = (n) => `assets/aleena-${n}.jpg`;
  function slides() {
    return [
      { type: 'cover', eyebrow: `for ${TO}`, title: 'Our Story', note: 'a little something I built for you — tap to begin 💌' },
      { type: 'text', title: 'Before the new year begins…', text: 'I wanted to tell you the whole story. Our story.' },
      { type: 'photo', photo: PHOTO(1), text: 'It started with you — just you, and that smile.' },
      { type: 'photo', photo: PHOTO(6), text: 'The first time I really saw you, the room went quiet.' },
      { type: 'photo', photo: PHOTO(3), text: 'You make getting dressed up look effortless. 🌸' },
      { type: 'photo', photo: PHOTO(4), text: 'Even behind a veil, your eyes said everything.' },
      { type: 'photo', photo: PHOTO(7), text: 'My favourite view, on any day of the year.' },
      { type: 'photo', photo: PHOTO(9), text: 'You turn ordinary moments into memories I keep. 💫' },
      { type: 'photo', photo: PHOTO(8), text: 'Soft, kind, and impossibly pretty. All of it, you.' },
      { type: 'photo', photo: PHOTO(10), text: 'That face. That laugh. My whole heart. 💖' },
      { type: 'photo', photo: PHOTO(2), text: 'Through every season, somehow it has always been you.' },
      { type: 'heart', text: 'Our love, written across the stars.' },
      { type: 'photo', photo: PHOTO(5), text: 'And now here we are, at the edge of a brand new year.' },
      { type: 'count' },
      { type: 'finale' }
    ];
  }

  const DUR = { cover: 0, text: 4200, photo: 4600, heart: 5200, count: 6200, finale: 0 };

  let data = [], els = [], bars = [], i = 0, timer = 0, started = false;

  function build() {
    const story = $('story'), barWrap = $('story-bars');
    if (!story) return;
    data = slides();
    story.innerHTML = ''; barWrap.innerHTML = ''; els = []; bars = [];
    data.forEach((s, idx) => {
      const sec = document.createElement('section');
      sec.className = 'slide slide-' + s.type;
      if (s.type === 'photo') {
        sec.style.setProperty('--img', `url("${s.photo}")`);
        sec.innerHTML = `<div class="slide-photo" style="background-image:var(--img)"></div><div class="slide-shade"></div><p class="slide-cap">${esc(s.text)}</p>`;
      } else if (s.type === 'cover') {
        sec.innerHTML = `<p class="eyebrow">${esc(s.eyebrow)}</p><h1 class="title-script shimmer">${esc(s.title)}</h1><p class="slide-note">${esc(s.note)}</p><span class="tap-pulse">tap ✨</span>`;
      } else if (s.type === 'text') {
        sec.innerHTML = `<h2 class="title-serif">${esc(s.title)}</h2><p class="slide-cap mid">${esc(s.text)}</p>`;
      } else if (s.type === 'heart') {
        sec.innerHTML = `<p class="gx-constellation top">${esc(TO)}</p><div class="story-heart"><span></span></div><p class="gx-constellation bot">${esc(FROM)}</p><p class="slide-cap mid under">${esc(s.text)}</p>`;
      } else if (s.type === 'count') {
        sec.innerHTML = `<div id="story-321" class="count321"></div><div id="story-flip" class="yearflip" hidden><div class="yf-card"><span class="yf-old">2026</span><span class="yf-new">2027</span></div></div>`;
      } else if (s.type === 'finale') {
        sec.innerHTML = `<p class="eyebrow">✦ ✦ ✦</p><h2 class="title-script shimmer big">Happy New Year</h2><p class="story-names">${esc(FROM)} &amp; ${esc(TO)} 💍</p><p class="slide-cap mid">Here's to 2027 — and a whole year of us. Forever. 💖</p><button id="story-replay" class="btn btn-ghost" type="button">Replay 🔁</button>`;
      }
      story.appendChild(sec); els.push(sec);

      const bar = document.createElement('div'); bar.className = 'story-bar'; const fillEl = document.createElement('i'); bar.appendChild(fillEl); barWrap.appendChild(bar); bars.push(fillEl);
    });
  }
  function esc(t) { return String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

  function setBars() {
    bars.forEach((f, k) => {
      f.style.transition = 'none';
      f.style.width = k < i ? '100%' : '0%';
    });
    const dur = DUR[data[i].type];
    if (dur > 0 && !reduce) { requestAnimationFrame(() => { const f = bars[i]; if (f) { f.style.transition = `width ${dur}ms linear`; f.style.width = '100%'; } }); }
    else if (bars[i]) bars[i].style.width = data[i].type === 'cover' || data[i].type === 'finale' ? '100%' : '0%';
  }

  function show(n) {
    i = Math.max(0, Math.min(data.length - 1, n));
    els.forEach((el, k) => el.classList.toggle('is-active', k === i));
    setBars();
    clearTimeout(timer);
    const s = data[i];
    if (s.type === 'count') runCountdown();
    if (s.type === 'heart') { fx('startHearts'); }
    if (s.type === 'finale') { fx('startFireworks', 2.2); fx('startHearts'); fx('megaBurst'); if (window.Jukebox) window.Jukebox.celebrate(); try { if (navigator.vibrate) navigator.vibrate([40, 60, 120]); } catch (_) {} }
    const dur = DUR[s.type];
    if (dur > 0) timer = setTimeout(next, dur);
  }
  function next() { if (i < data.length - 1) show(i + 1); }
  function prev() { show(i - 1); }

  function begin() {
    if (started) return; started = true;
    if (window.Jukebox) { window.Jukebox.unlock(); window.Jukebox.start(); }
    fx('startHearts'); fx('sparkleTrail', true);
    next();
  }

  function runCountdown() {
    const box = $('story-321'), flip = $('story-flip');
    if (!box) return; box.textContent = ''; if (flip) { flip.hidden = true; flip.classList.remove('go'); }
    let n = 3;
    const beat = () => {
      if (data[i].type !== 'count') return;      // user navigated away
      if (n > 0) {
        box.textContent = String(n); box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
        try { if (navigator.vibrate) navigator.vibrate(30); } catch (_) {}
        n--; setTimeout(beat, 1000);
      } else {
        box.textContent = '';
        if (flip) { flip.hidden = false; flip.classList.add('go'); }
        fx('burst', innerWidth / 2, innerHeight * 0.44, { count: 80 });
      }
    };
    beat();
  }

  function init() {
    build();
    if (window.Jukebox) window.Jukebox.bind();
    fx('init', { fireworksCanvas: $('fx-fireworks'), heartsCanvas: $('fx-hearts') });

    // Tap zones: right = next, left = back. The cover's first tap begins.
    const nextBtn = $('story-next'), prevBtn = $('story-prev');
    const onNext = () => { if (!started) { begin(); return; } next(); };
    if (nextBtn) nextBtn.addEventListener('click', onNext);
    if (prevBtn) prevBtn.addEventListener('click', () => { if (started) prev(); else begin(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === ' ') onNext(); else if (e.key === 'ArrowLeft') { if (started) prev(); } });

    document.addEventListener('click', (e) => {   // replay button
      if (e.target && e.target.id === 'story-replay') { started = false; i = 0; show(0); setTimeout(begin, 50); }
    });

    show(0);
    document.documentElement.classList.add('is-loaded');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
