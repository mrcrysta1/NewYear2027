/* story.js — "Our Story", a tap-through journey for a best friend.
   Photos appear as a HEART-SHAPED COLLAGE and as MOVING POLAROID FRAMES
   (not full-screen), with loving + funny best-friend quotes, a countdown,
   and a New Year finale. Name comes from the URL (no input shown). */
(function () {
  'use strict';
  const titleCase = (s) => String(s).split(' ').map((w) => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(' ');
  const $ = (id) => document.getElementById(id);
  const clean = (v, fb) => { const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 40); return s || fb; };
  const fx = (m, ...a) => { try { if (window.Effects && typeof window.Effects[m] === 'function') window.Effects[m](...a); } catch (_) {} };
  function dragScroll(el) {
    if (!el) return; let down = false, sx = 0, sl = 0;
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; down = true; sx = e.clientX; sl = el.scrollLeft; el.style.cursor = 'grabbing'; });
    el.addEventListener('pointermove', (e) => { if (!down) return; el.scrollLeft = sl - (e.clientX - sx); });
    const up = () => { down = false; el.style.cursor = 'grab'; };
    el.addEventListener('pointerup', up); el.addEventListener('pointerleave', up);
  }
  const reduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } })();

  let TO = 'Aleena';
  const FROM = 'Ali';
  (function () { let p; try { p = new URLSearchParams(location.search); } catch (_) { p = new URLSearchParams(); } TO = titleCase(clean(p.get('to') || p.get('b') || p.get('name'), 'Aleena')); })();

  const N_PHOTOS = 18;
  const PHOTO = (n) => `assets/g${((n - 1) % N_PHOTOS) + 1}.jpg`;

  // Loving + funny best-friend quotes (my own).
  const QUOTES_LOVE = [
    'Some people look their whole life for a friend like you. I got lucky early. 💛',
    "You're the best friend the world accidentally got right. 💛",
    'Every memory worth keeping somehow has you in it.',
    'Distance means nothing when someone means everything. 🌙'
  ];
  const QUOTES_FUN = [
    "We'll be the troublemakers in the nursing home one day. 😎",
    "Best friend: the one who laughs at your dumb jokes louder than you do. 😂",
    "If lost, please return to your bestie — she keeps the other half of my brain. 🧠",
    "Thanks for replying 'same' every time I say I'm hungry at 2am. 🍟"
  ];

  function slides() {
    return [
      { type: 'cover', eyebrow: `for ${TO}`, title: 'Our Story', note: 'a little something I built for you — tap to begin 💌' },
      { type: 'text', title: '', text: 'Because every picture has a story to tell. 💛' },
      { type: 'collage', quote: `…and my favourite story is you, ${TO}.` },
      { type: 'frames', bank: [1, 6, 3, 9, 7, 8], quote: QUOTES_LOVE[0] },
      { type: 'quote', kind: 'fun', text: QUOTES_FUN[0] },
      { type: 'frames', bank: [13, 4, 10, 2, 12, 17], quote: QUOTES_LOVE[1] },
      { type: 'quote', kind: 'love', text: QUOTES_LOVE[2] },
      { type: 'quote', kind: 'fun', text: QUOTES_FUN[1] },
      { type: 'frames', bank: [5, 11, 15, 14, 16, 18], quote: QUOTES_FUN[2] },
      { type: 'quote', kind: 'love', text: QUOTES_LOVE[3] },
      { type: 'heart', text: 'Here is to us — and every story still to come.' },
      { type: 'count' },
      { type: 'finale' }
    ];
  }

  const DUR = { cover: 0, text: 4200, collage: 6000, frames: 0, quote: 4200, heart: 5000, count: 6200, finale: 0 };
  let data = [], els = [], bars = [], i = 0, timer = 0, started = false;

  function esc(t) { return String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

  // points inside a heart, weighted nicely, for the collage
  function heartPoints(count) {
    const pts = []; let guard = 0;
    while (pts.length < count && guard < count * 60) {
      guard++;
      const u = Math.random() * 2.6 - 1.3, v = Math.random() * 2.5 - 1.1;
      if (Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v <= 0) pts.push({ u, v });
    }
    return pts;
  }

  function buildCollage() {
    const wrap = document.createElement('div'); wrap.className = 'collage';
    const pts = heartPoints(reduce ? 16 : 26);
    pts.sort((a, b) => (b.v) - (a.v));           // top-down reveal
    pts.forEach((p, idx) => {
      const t = document.createElement('div'); t.className = 'collage-tile';
      const x = 50 + p.u * 33, y = 46 - p.v * 32;
      const rot = (Math.random() * 14 - 7).toFixed(1);
      t.style.cssText = `left:${x}%;top:${y}%;--i:${idx};--rot:${rot}deg;background-image:url("${PHOTO(idx + 1)}")`;
      wrap.appendChild(t);
    });
    return wrap;
  }

  function buildFrames(bank) {
    const row = document.createElement('div'); row.className = 'frames-row';
    const make = () => bank.forEach((n, k) => {
      const po = document.createElement('div'); po.className = 'polaroid'; po.style.setProperty('--r', (k % 2 ? 4 : -4) + 'deg');
      po.innerHTML = `<div class="po-photo" style="background-image:url('${PHOTO(n)}')"></div><span class="po-cap">${['us 💛', 'bestie', 'core memory', '✨', 'forever', 'my fav'][k % 6]}</span>`;
      row.appendChild(po);
    });
    make(); make();
    const track = document.createElement('div'); track.className = 'frames-track'; track.appendChild(row); dragScroll(track);
    let px = 0, moved = 0;
    track.addEventListener('pointerdown', (e) => { px = e.clientX; moved = 0; });
    track.addEventListener('pointermove', (e) => { moved = Math.max(moved, Math.abs(e.clientX - px)); });
    track.addEventListener('pointerup', () => { if (moved < 8) next(); });
    return track;
  }

  function build() {
    const story = $('story'), barWrap = $('story-bars');
    if (!story) return;
    data = slides(); story.innerHTML = ''; barWrap.innerHTML = ''; els = []; bars = [];
    data.forEach((s) => {
      const sec = document.createElement('section'); sec.className = 'slide slide-' + s.type;
      if (s.type === 'cover') sec.innerHTML = `<p class="eyebrow">${esc(s.eyebrow)}</p><h1 class="title-script shimmer">${esc(s.title)}</h1><p class="slide-note">${esc(s.note)}</p><span class="tap-pulse">tap ✨</span>`;
      else if (s.type === 'text') sec.innerHTML = `<p class="slide-cap mid big-quote">${esc(s.text)}</p>`;
      else if (s.type === 'collage') { sec.appendChild(buildCollage()); const q = document.createElement('p'); q.className = 'collage-quote'; q.textContent = s.quote; sec.appendChild(q); }
      else if (s.type === 'frames') { const q = document.createElement('p'); q.className = 'frames-quote'; q.textContent = s.quote; sec.appendChild(q); sec.appendChild(buildFrames(s.bank)); const h = document.createElement('p'); h.className = 'swipe-hintline'; h.textContent = 'swipe photos • tap to continue →'; sec.appendChild(h); }
      else if (s.type === 'quote') sec.innerHTML = `<div class="bigquote ${s.kind}"><span class="q-mark">${s.kind === 'fun' ? '😄' : '💗'}</span><p>${esc(s.text)}</p></div>`;
      else if (s.type === 'heart') sec.innerHTML = `<p class="gx-constellation top">${esc(TO)}</p><div class="story-heart"><span></span></div><p class="gx-constellation bot">${esc(FROM)}</p><p class="slide-cap mid under">${esc(s.text)}</p>`;
      else if (s.type === 'count') sec.innerHTML = `<div id="story-321" class="count321"></div><div id="story-flip" class="yearflip" hidden><div class="yf-card"><span class="yf-old">2026</span><span class="yf-new">2027</span></div></div>`;
      else if (s.type === 'finale') sec.innerHTML = `<p class="eyebrow">✦ ✦ ✦</p><h2 class="title-script shimmer big">Happy New Year</h2><p class="story-names">${esc(FROM)} &amp; ${esc(TO)} 💛</p><p class="slide-cap mid">Here's to 2027 — same best friend, brand new year. 🥂</p><button id="story-replay" class="btn btn-ghost" type="button">Replay 🔁</button>`;
      story.appendChild(sec); els.push(sec);
      const bar = document.createElement('div'); bar.className = 'story-bar'; const f = document.createElement('i'); bar.appendChild(f); barWrap.appendChild(bar); bars.push(f);
    });
  }

  function setBars() {
    bars.forEach((f, k) => { f.style.transition = 'none'; f.style.width = k < i ? '100%' : '0%'; });
    const dur = DUR[data[i].type];
    if (dur > 0 && !reduce) requestAnimationFrame(() => { const f = bars[i]; if (f) { f.style.transition = `width ${dur}ms linear`; f.style.width = '100%'; } });
    else if (bars[i]) bars[i].style.width = (data[i].type === 'cover' || data[i].type === 'finale') ? '100%' : '0%';
  }

  function show(n) {
    i = Math.max(0, Math.min(data.length - 1, n));
    els.forEach((el, k) => el.classList.toggle('is-active', k === i));
    setBars(); clearTimeout(timer);
    const s = data[i];
    const nx = document.getElementById('story-next'), pv = document.getElementById('story-prev');
    const navOff = (s.type === 'frames' || s.type === 'finale');   // let finger-swipe reach the slider on frames slides
    if (nx) nx.style.pointerEvents = navOff ? 'none' : '';
    if (pv) pv.style.pointerEvents = navOff ? 'none' : '';
    if (s.type === 'count') runCountdown();
    if (s.type === 'heart' || s.type === 'collage') fx('startHearts');
    if (s.type === 'finale') { fx('startFireworks', 2.2); fx('startHearts'); fx('megaBurst'); if (window.Jukebox) window.Jukebox.celebrate(); try { if (navigator.vibrate) navigator.vibrate([40, 60, 120]); } catch (_) {} }
    const dur = DUR[s.type]; if (dur > 0) timer = setTimeout(next, dur);
  }
  function next() { if (i < data.length - 1) show(i + 1); }
  function prev() { show(i - 1); }
  function begin() { if (started) return; started = true; if (window.Jukebox) { window.Jukebox.unlock(); window.Jukebox.start(); } fx('startHearts'); fx('sparkleTrail', true); next(); }

  function runCountdown() {
    const box = $('story-321'), flip = $('story-flip'); if (!box) return;
    box.textContent = ''; if (flip) { flip.hidden = true; flip.classList.remove('go'); }
    let n = 3;
    const beat = () => {
      if (data[i].type !== 'count') return;
      if (n > 0) { box.textContent = String(n); box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); try { if (navigator.vibrate) navigator.vibrate(30); } catch (_) {} n--; setTimeout(beat, 1000); }
      else { box.textContent = ''; if (flip) { flip.hidden = false; flip.classList.add('go'); } fx('burst', innerWidth / 2, innerHeight * 0.44, { count: 80 }); }
    };
    beat();
  }

  function init() {
    build();
    if (window.Jukebox) window.Jukebox.bind();
    fx('init', { fireworksCanvas: $('fx-fireworks'), heartsCanvas: $('fx-hearts') });
    const nextBtn = $('story-next'), prevBtn = $('story-prev');
    const onNext = () => { if (!started) { begin(); return; } next(); };
    if (nextBtn) nextBtn.addEventListener('click', onNext);
    if (prevBtn) prevBtn.addEventListener('click', () => { if (started) prev(); else begin(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === ' ') onNext(); else if (e.key === 'ArrowLeft') { if (started) prev(); } });
    document.addEventListener('click', (e) => { if (e.target && e.target.id === 'story-replay') { started = false; i = 0; show(0); setTimeout(begin, 50); } });
    show(0);
    document.documentElement.classList.add('is-loaded');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
