/* jukebox.js — tiny shared Web Audio soundtrack for the simpler pages.
   Exposes window.Jukebox: bind(), start(), stop(), celebrate(), toggle(), render().
   Uses assets/song.mp3 if present, else a gentle synth. Button id: #btn-music. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  let ctx = null, master = null, nodes = [], timer = 0, playing = false;
  let fileEl = null, useFile = false, ramp = 0;
  const AC = window.AudioContext || window.webkitAudioContext;
  const n2f = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const PENTA = [57, 60, 62, 64, 67, 69, 72, 74, 76];

  function probe() { try { const a = new Audio(); a.preload = 'auto'; a.loop = true; a.volume = 0; a.addEventListener('canplaythrough', () => { fileEl = a; useFile = true; }, { once: true }); a.addEventListener('error', () => { useFile = false; }); a.src = 'assets/garden.mp4'; } catch (_) {} }
  function unlock() { if (!AC) return null; try { if (!ctx) ctx = new AC(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); } catch (_) { ctx = null; } return ctx; }
  function fade(to, ms, then) { if (!fileEl) { if (then) then(); return; } clearInterval(ramp); const from = fileEl.volume, st = Math.max(1, Math.round(ms / 40)); let i = 0; ramp = setInterval(() => { i++; try { fileEl.volume = Math.max(0, Math.min(1, from + (to - from) * (i / st))); } catch (_) {} if (i >= st) { clearInterval(ramp); if (then) then(); } }, 40); }

  function startSynth() {
    if (!unlock()) return; const t = ctx.currentTime;
    master = ctx.createGain(); master.gain.setValueAtTime(0.0001, t); master.gain.exponentialRampToValueAtTime(0.3, t + 1.2); master.connect(ctx.destination);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1000; const pg = ctx.createGain(); pg.gain.value = 0.2; f.connect(pg).connect(master);
    [48, 55, 60].forEach((m) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = n2f(m); o.connect(f); o.start(t); nodes.push(o); });
    const bus = ctx.createGain(); bus.gain.value = 0.9; bus.connect(master); const d = ctx.createDelay(1); d.delayTime.value = 0.4; const fb = ctx.createGain(); fb.gain.value = 0.3; bus.connect(d); d.connect(fb).connect(d); d.connect(master); nodes.push(f, pg, bus, d, fb);
    const note = () => { if (!playing || !ctx) return; const now = ctx.currentTime; const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = n2f(PENTA[Math.floor(Math.random() * PENTA.length)]); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.18, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + 1.5); o.connect(g).connect(bus); o.start(now); o.stop(now + 1.6); o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (_) {} }; timer = setTimeout(note, 600 + Math.random() * 650); };
    timer = setTimeout(note, 400);
  }
  function stopSynth() { if (!ctx || !master) return; clearTimeout(timer); const t = ctx.currentTime, m = master, list = nodes; m.gain.cancelScheduledValues(t); m.gain.setValueAtTime(Math.max(m.gain.value, 0.0001), t); m.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); setTimeout(() => { list.forEach((n) => { try { if (n.stop) n.stop(); n.disconnect(); } catch (_) {} }); try { m.disconnect(); } catch (_) {} }, 700); master = null; nodes = []; }
  function start() { if (playing) return; playing = true; if (useFile && fileEl) { try { fileEl.volume = 0; const p = fileEl.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {} fade(1.0, 300); } else startSynth(); render(); }
  function stop() { if (!playing) return; playing = false; if (useFile && fileEl) fade(0, 500, () => { try { fileEl.pause(); } catch (_) {} }); else stopSynth(); render(); }
  function celebrate() { if (!unlock()) return; const now = ctx.currentTime; [72, 76, 79, 84].forEach((m, i) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = n2f(m); const g = ctx.createGain(); const s = now + i * 0.08; g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(0.25, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 1.6); o.connect(g).connect(ctx.destination); o.start(s); o.stop(s + 1.7); o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (_) {} }; }); if (!playing) start(); }
  function render() { const b = $('btn-music'); if (!b) return; b.setAttribute('aria-pressed', playing ? 'true' : 'false'); b.textContent = playing ? '🔊 Music on' : '🎵 Music'; }
  function toggle() { if (playing) stop(); else { unlock(); start(); } }
  let kicked = false;
  function firstGestureStart() { if (kicked || playing) return; kicked = true; unlock(); start(); }
  function bind() { probe(); const b = $('btn-music'); if (b) b.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
    ['pointerdown', 'touchend', 'keydown', 'scroll'].forEach((ev) => document.addEventListener(ev, firstGestureStart, { once: true, passive: true })); document.addEventListener('visibilitychange', () => { if (useFile && fileEl) { if (document.hidden) { try { fileEl.pause(); } catch (_) {} } else if (playing) { try { fileEl.play(); } catch (_) {} } } else if (ctx) { if (document.hidden && ctx.state === 'running') ctx.suspend().catch(() => {}); else if (playing && ctx.state === 'suspended') ctx.resume().catch(() => {}); } }); render(); }

  window.Jukebox = { bind, unlock, start, stop, celebrate, toggle, render, get playing() { return playing; } };
})();
