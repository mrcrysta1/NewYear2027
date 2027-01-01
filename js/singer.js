/* singer.js — plays only the shared song; starts on first touch; toggle button. */
(function () {
  'use strict';
  const audio = document.getElementById('s-audio');
  const btn = document.getElementById('s-music');
  let on = false, kicked = false;

  function render() { if (btn) { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.textContent = on ? '🔊 Music on' : '🎵 Music'; } const _eq = document.getElementById('s-eq'); if (_eq) _eq.classList.toggle('paused', !on); }
  function play() { if (!audio) return; try { audio.volume = 0; const p = audio.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {} fade(1, 400); on = true; render(); }
  function pause() { fade(0, 300, () => { try { audio.pause(); } catch (_) {} }); on = false; render(); }
  let ramp = 0;
  function fade(to, ms, then) {
    if (!audio) { if (then) then(); return; }
    clearInterval(ramp); const from = audio.volume, steps = Math.max(1, Math.round(ms / 40)); let i = 0;
    ramp = setInterval(() => { i++; try { audio.volume = Math.max(0, Math.min(1, from + (to - from) * (i / steps))); } catch (_) {} if (i >= steps) { clearInterval(ramp); if (then) then(); } }, 40);
  }
  function toggle() { if (on) pause(); else play(); }
  function firstGesture() { if (kicked || on) return; kicked = true; play(); }

  // floating music notes
  const notesHost = document.getElementById('s-notes');
  const NOTES = ['♪', '♫', '🎵', '🎶', '🎼'];
  function spawnNote() { if (!notesHost || document.hidden) return; const nt = document.createElement('span'); nt.className = 's-note'; nt.textContent = NOTES[(Math.random() * NOTES.length) | 0]; nt.style.left = (8 + Math.random() * 84) + '%'; nt.style.setProperty('--x', (Math.random() * 80 - 40) + 'px'); nt.style.setProperty('--d', (5.5 + Math.random() * 4) + 's'); nt.style.fontSize = (16 + Math.random() * 18) + 'px'; notesHost.appendChild(nt); setTimeout(() => nt.remove(), 10000); }
  setInterval(() => { if (on) spawnNote(); }, 650);

  // 3D tilt the photo toward the pointer
  const frame = document.querySelector('.s-stage');
  if (frame) {
    addEventListener('pointermove', (e) => { const r = frame.getBoundingClientRect(); const dx = (e.clientX - (r.left + r.width / 2)) / r.width; const dy = (e.clientY - (r.top + r.height / 2)) / r.height; frame.style.animation = 'none'; frame.style.transform = `rotateY(${dx * 16}deg) rotateX(${-dy * 12}deg) translateY(-2px)`; }, { passive: true });
    addEventListener('pointerleave', () => { frame.style.animation = ''; frame.style.transform = ''; }, { passive: true });
  }

  if (btn) btn.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
  ['pointerdown', 'touchend', 'keydown', 'scroll'].forEach((ev) => document.addEventListener(ev, firstGesture, { once: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!audio) return; if (document.hidden) { try { audio.pause(); } catch (_) {} } else if (on) { try { audio.play(); } catch (_) {} } });
  // drag-to-scroll the buddy cards (mouse); touch uses native swipe
  (function () {
    const el = document.getElementById('s-cards'); if (!el) return;
    let down = false, sx = 0, sl = 0;
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; down = true; sx = e.clientX; sl = el.scrollLeft; el.style.cursor = 'grabbing'; });
    el.addEventListener('pointermove', (e) => { if (!down) return; el.scrollLeft = sl - (e.clientX - sx); });
    const up = () => { down = false; el.style.cursor = 'grab'; };
    el.addEventListener('pointerup', up); el.addEventListener('pointerleave', up);
  })();

  render();
})();
