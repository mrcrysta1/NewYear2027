/* garden3d.js — "Our Garden of 2027", an original Three.js 3D garden.
   Walk through a night rose garden lit by lamps and string lights, past photo
   frames of your memories, to a finale where 2026 blooms into 2027.
   Inspired by the garden-walk concept; built from scratch, no external assets. */
(function () {
  'use strict';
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

  // names from URL
  let A = 'Ali', B = 'Aleena';
  const titleCase = (s) => String(s).split(' ').map((w) => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(' ');
  (function () { let p; try { p = new URLSearchParams(location.search); } catch (_) { p = new URLSearchParams(); } A = titleCase(clean(p.get('a'), 'Ali')); B = titleCase(clean(p.get('b') || p.get('to'), 'Aleena')); })();
  const PHOTOS = [1, 2, 3, 4, 6, 8].map((n) => `assets/g${n}.jpg`);
  const CAPTIONS = [
    'Walk with me. I promise not to push you in the flowers. 😏',
    'I grew this whole garden with snacks and memes. 🍟',
    'Best friends: we share food, secrets, and one brain cell. 🧠',
    "You're weird. I'm weird. That's why it works. 😎",
    'New year, same us. No plan, lots of fun. 🎉'
  ];
  let peeps = null, capIdx = -1, bars = [];
  let galleryBuilt = false;
  const COLLAGE_QUOTE = 'Because every picture has a story — and ours is the best one. 💛';
  const FRAMES_QUOTE = "Proof we've been causing happy chaos together all year. 😄";
  const FRAME_CAPS = ['us 💛', 'bestie', 'core memory', '✨', 'iconic', 'my fav'];

  function heartPoints(count) {
    const pts = []; let guard = 0;
    while (pts.length < count && guard < count * 60) { guard++; const u = Math.random() * 2.6 - 1.3, v = Math.random() * 2.5 - 1.1; if (Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v <= 0) pts.push({ u, v }); }
    return pts;
  }
  function buildGalleries() {
    if (galleryBuilt) return; galleryBuilt = true;
    // heart collage
    const cw = $('g3-collage-wrap');
    if (cw) {
      const col = document.createElement('div'); col.className = 'collage';
      const pts = heartPoints(MOBILE ? 16 : 26); pts.sort((a, b) => b.v - a.v);
      pts.forEach((pt, idx) => { const t = document.createElement('div'); t.className = 'collage-tile'; const x = 50 + pt.u * 33, y = 46 - pt.v * 32; const src = 'assets/g' + ((idx % 18) + 1) + '.jpg'; t.style.cssText = `left:${x}%;top:${y}%;--i:${idx};--rot:${(Math.random() * 14 - 7).toFixed(1)}deg;background-image:url("${src}")`; col.appendChild(t); });
      const q = document.createElement('p'); q.className = 'collage-quote'; q.textContent = COLLAGE_QUOTE;
      cw.appendChild(col); cw.appendChild(q);
    }
    // moving polaroid frames
    const fw = $('g3-frames-wrap'); const fq = $('g3-frames-quote'); if (fq) fq.textContent = FRAMES_QUOTE;
    if (fw) {
      const bank = [1, 6, 3, 9, 13, 8, 2, 12, 5, 17];
      const track = document.createElement('div'); track.className = 'frames-track';
      const row = document.createElement('div'); row.className = 'frames-row';
      const make = () => bank.forEach((nn, k) => { const po = document.createElement('div'); po.className = 'polaroid'; po.style.setProperty('--r', (k % 2 ? 4 : -4) + 'deg'); po.innerHTML = `<div class="po-photo" style="background-image:url('assets/g${nn}.jpg')"></div><span class="po-cap">${FRAME_CAPS[k % FRAME_CAPS.length]}</span>`; row.appendChild(po); });
      make(); track.appendChild(row); fw.appendChild(track); dragScroll(track);
    }
  }

  function esc(t) { return String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function bigFirst(nm) { const e = esc(nm); return e ? '<span class="cap">' + e.charAt(0) + '</span>' + e.slice(1) : e; }
  function setNames() {
    const label = `${A} & ${B}`;
    const n = $('g3-names'); if (n) n.innerHTML = bigFirst(A) + ' &amp; ' + bigFirst(B);
    const f = $('g3-finale-names'); if (f) f.innerHTML = bigFirst(A) + ' &amp; ' + bigFirst(B) + ' 🎉';
    document.title = `Our Garden of 2027 — ${label} 🌹`;
  }

  if (!window.THREE) {
    setNames();
    const load = $('g3-load'); if (load) load.textContent = 'This garden needs 3D graphics (WebGL) — try another browser. 🌱';
    // still let music + overlays work minimally
    if (window.Jukebox) window.Jukebox.bind();
    return;
  }

  const THREE = window.THREE;
  const MOBILE = (typeof innerWidth !== 'undefined') && innerWidth < 760;
  let FGEO = null, FMATS = null;
  let renderer, scene, camera, clock, raf = 0;
  let petals, flowers = [], frames = [], lampLights = [], bigYear = null;
  let state = 'intro';      // intro -> walking -> countdown -> finale
  let walkT = 0;
  const WALK_DUR = 11;      // seconds to walk the garden
  let yaw = 0, pitch = 0, dragYaw = 0, dragPitch = 0;

  // ---- helpers ----
  function gradTexture(stops) {
    const c = document.createElement('canvas'); c.width = 16; c.height = 256; const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 256); stops.forEach((s) => grd.addColorStop(s[0], s[1]));
    g.fillStyle = grd; g.fillRect(0, 0, 16, 256);
    const t = new THREE.CanvasTexture(c); return t;
  }
  function textTexture(text, color, font) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
    g.clearRect(0, 0, 1024, 256);
    g.font = font || '160px "Great Vibes", cursive'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = color; g.shadowBlur = 40; g.fillStyle = '#fff';
    g.fillText(text, 512, 135); g.fillText(text, 512, 135);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  const PINKS = [0xff5c8a, 0xff8fb1, 0xffffff, 0xffd36e, 0xd63d6e, 0xff3b6e];

  function flowerMats() {
    if (!FGEO) { FGEO = new THREE.IcosahedronGeometry(0.22, 0); FMATS = PINKS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, emissive: c, emissiveIntensity: .22, flatShading: true })); }
    return FMATS;
  }
  function flowerCluster(x, z, n, spread) {
    const mats = flowerMats(); const grp = new THREE.Group();
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(FGEO, mats[(Math.random() * mats.length) | 0]);
      m.position.set(x + (Math.random() - .5) * spread, 0.2 + Math.random() * 0.5, z + (Math.random() - .5) * spread);
      m.scale.setScalar(0.7 + Math.random() * 0.75);
      grp.add(m); flowers.push(m);
    }
    return grp;
  }

  function lampPost(x, z) {
    const grp = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3, 8), new THREE.MeshStandardMaterial({ color: 0x20141f, metalness: .4, roughness: .6 }));
    pole.position.set(x, 1.5, z); grp.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffe6a8, emissive: 0xffcf7a, emissiveIntensity: 1.4 }));
    bulb.position.set(x, 3.05, z); grp.add(bulb);
    if (lampLights.length < 5) { const pl = new THREE.PointLight(0xffcf8a, 1.1, 10, 2); pl.position.set(x, 3, z); grp.add(pl); lampLights.push(pl); }
    return grp;
  }

  function stringLights(x1, z1, x2, z2, h) {
    const grp = new THREE.Group(); const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps; const x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t;
      const sag = Math.sin(t * Math.PI) * 0.5;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xffe08a, emissiveIntensity: 1.6 }));
      b.position.set(x, h - sag, z); grp.add(b);
    }
    return grp;
  }

  function roseArch(z) {
    const grp = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.2, 0, z), new THREE.Vector3(-2.2, 2.6, z), new THREE.Vector3(-1.1, 3.7, z),
      new THREE.Vector3(0, 3.95, z), new THREE.Vector3(1.1, 3.7, z), new THREE.Vector3(2.2, 2.6, z), new THREE.Vector3(2.2, 0, z)
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.12, 8, false), new THREE.MeshStandardMaterial({ color: 0x3a5a3a, roughness: .8 }));
    grp.add(tube);
    const pts = curve.getPoints(60);
    pts.forEach((p) => {
      if (Math.random() < (MOBILE ? 0.6 : 0.85)) {
        const col = PINKS[(Math.random() * 4) | 0];
        const f = new THREE.Mesh(flowerMats() && FGEO, FMATS[(Math.random() * FMATS.length) | 0]); f.scale.setScalar(0.7 + Math.random() * 0.5);
        f.position.set(p.x + (Math.random() - .5) * .35, p.y + (Math.random() - .5) * .35, p.z + (Math.random() - .5) * .35);
        grp.add(f); flowers.push(f);
      }
    });
    return grp;
  }

  function photoFrame(x, z, url, face, label) {
    const grp = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 6), new THREE.MeshStandardMaterial({ color: 0x241427 }));
    pole.position.set(x, 1.05, z); grp.add(pole);
    const border = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.6, 0.06), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x552033, emissiveIntensity: .15 }));
    border.position.set(x, 2.4, z); grp.add(border);
    const tex = new THREE.TextureLoader().load(url);
    tex.colorSpace = THREE.SRGBColorSpace || undefined;
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.4), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    photo.position.set(x, 2.45, z + (face > 0 ? 0.04 : -0.04)); photo.rotation.y = face > 0 ? 0 : Math.PI;
    grp.add(photo); frames.push(grp);
    if (label) {
      const lt = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshBasicMaterial({ map: textTexture(label, '#ffd36e', 'bold 72px Poppins, sans-serif'), transparent: true }));
      lt.position.set(x, 1.52, z + (face > 0 ? 0.05 : -0.05)); lt.rotation.y = face > 0 ? 0 : Math.PI; grp.add(lt);
    }
    grp.rotation.y = face > 0 ? -0.35 * Math.sign(x) : Math.PI + 0.35 * Math.sign(x);
    return grp;
  }

  function makeCharacter(opts) {
    const g = new THREE.Group(); const skin = 0xf2c9a0;
    const legMat = new THREE.MeshStandardMaterial({ color: opts.legs });
    const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.7, 6), legMat); l1.position.set(-0.11, 0.35, 0);
    const l2 = l1.clone(); l2.position.x = 0.11; g.add(l1, l2); g.userData.legs = [l1, l2];
    let body;
    if (opts.dress) { body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 12), new THREE.MeshStandardMaterial({ color: opts.body, flatShading: true })); body.position.y = 1.02; }
    else { body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.85, 8), new THREE.MeshStandardMaterial({ color: opts.body })); body.position.y = 1.1; }
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), new THREE.MeshStandardMaterial({ color: skin })); head.position.y = 1.72; g.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: 0x241509 })); hair.position.y = 1.76; g.add(hair);
    if (opts.longHair) { const back = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.13, 0.55, 8), new THREE.MeshStandardMaterial({ color: 0x241509 })); back.position.set(0, 1.5, -0.12); g.add(back); }
    const armMat = new THREE.MeshStandardMaterial({ color: opts.body });
    const a1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 6), armMat); a1.position.set(-0.36, 1.18, 0); a1.rotation.z = 0.35;
    const a2 = a1.clone(); a2.position.x = 0.36; a2.rotation.z = -0.35; g.add(a1, a2); g.userData.arms = [a1, a2];
    return g;
  }
  function buildBars() {
    const wrap = $('g3-bars'); if (!wrap) return; wrap.innerHTML = ''; bars = [];
    for (let i = 0; i < 5; i++) { const b = document.createElement('div'); b.className = 'story-bar'; const f = document.createElement('i'); b.appendChild(f); wrap.appendChild(b); bars.push(f); }
  }
  function setCaption(idx) { const el = $('g3-caption'); if (!el) return; el.textContent = CAPTIONS[idx] || ''; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }

  function flowerNumber(text, cz) {
    const grp = new THREE.Group();
    const cw = 256, ch = 100; const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#fff'; g.font = 'bold 92px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cw / 2, ch / 2 + 4);
    const data = g.getImageData(0, 0, cw, ch).data; const scale = 0.065, step = MOBILE ? 5 : 3;
    for (let y = 0; y < ch; y += step) for (let x = 0; x < cw; x += step) {
      if (data[(y * cw + x) * 4] > 128 && Math.random() < 0.8) {
        const col = PINKS[(Math.random() * 4) | 0];
        const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12 + Math.random() * 0.06, 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .4, flatShading: true }));
        f.position.set((x - cw / 2) * scale, (ch / 2 - y) * scale + 4.6, cz + (Math.random() - .5) * 0.4); grp.add(f);
      }
    }
    return grp;
  }
  function pathTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#6b5a7a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 4;
    for (let i = 0; i <= 256; i += 42) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 34); return t;
  }
  function build() {
    const host = $('gl');
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MOBILE ? 1.3 : 1.7));
    renderer.setSize(innerWidth, innerHeight);
    if (renderer.outputColorSpace !== undefined) renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.background = gradTexture([[0, '#0a0620'], [0.55, '#2a0f4a'], [1, '#5a1b5e']]);
    scene.fog = new THREE.Fog(0x2a0f3e, 10, 42);

    camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 200);
    camera.position.set(0, 1.6, 15);

    scene.add(new THREE.AmbientLight(0x6a5a8a, 0.9));
    const moon = new THREE.DirectionalLight(0xbfcaff, 0.7); moon.position.set(-6, 12, 6); scene.add(moon);

    // moon disc + stars
    const md = new THREE.Mesh(new THREE.SphereGeometry(2, 20, 20), new THREE.MeshBasicMaterial({ color: 0xfff4de }));
    md.position.set(-12, 16, -30); scene.add(md);
    const sg = new THREE.BufferGeometry(); const sp = [];
    for (let i = 0; i < 400; i++) sp.push((Math.random() - .5) * 120, Math.random() * 50 + 6, -10 - Math.random() * 70);
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, sizeAttenuation: true })));

    // ground + path
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 120), new THREE.MeshStandardMaterial({ color: 0x163a22, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; scene.add(ground);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 120), new THREE.MeshStandardMaterial({ color: 0xffffff, map: pathTexture(), roughness: .9 }));
    path.rotation.x = -Math.PI / 2; path.position.y = 0.02; scene.add(path);

    // arches
    scene.add(roseArch(2)); scene.add(roseArch(-6)); scene.add(roseArch(-14));

    // flower beds, lamps, string lights, frames along the path
    const bedStep = MOBILE ? 3 : 2, bedN = MOBILE ? 6 : 10;
    for (let z = 12; z > -22; z -= bedStep) {
      scene.add(flowerCluster(-3 - Math.random(), z, bedN, 2.6));
      scene.add(flowerCluster(3 + Math.random(), z, bedN, 2.6));
      if (!MOBILE && Math.random() < 0.5) scene.add(flowerCluster((Math.random() - .5) * 2, z, 4, 1.4));
    }
    const lampZ = [10, 4, -2, -8, -14];
    lampZ.forEach((z, i) => { scene.add(lampPost(-2.4, z)); scene.add(lampPost(2.4, z)); if (i < lampZ.length - 1) { scene.add(stringLights(-2.4, z, -2.4, lampZ[i + 1], 3)); scene.add(stringLights(2.4, z, 2.4, lampZ[i + 1], 3)); } });
    const frameSrc = ['assets/ali.jpeg', 'assets/g1.jpg', 'assets/g6.jpg', 'assets/g3.jpg', 'assets/g9.jpg', 'assets/g13.jpg', 'assets/g8.jpg', 'assets/g16.jpg'];
    const frameLbl = ['us 🤝', 'chai break ☕', 'the trip ✈️', 'that laugh 😂', 'core memory ✨', 'bestie 💛', 'iconic', 'golden hour'];
    const frameZ = [11, 7, 3, -1, -5, -9, -12, -15];
    frameZ.forEach((z, i) => { const left = i % 2 === 0; photoFrame(left ? -3.1 : 3.1, z, frameSrc[i % frameSrc.length], left ? 1 : -1, frameLbl[i % frameLbl.length]); });

    // two friends — a girl and a boy — who walk ahead of you
    peeps = new THREE.Group();
    const girl = makeCharacter({ dress: true, body: 0xff5c8a, legs: 0xf2c9a0, longHair: true }); girl.position.x = -0.55;
    const boy = makeCharacter({ dress: false, body: 0x3b6bd6, legs: 0x22305a, longHair: false }); boy.position.x = 0.55;
    peeps.add(girl, boy); peeps.position.set(0, 0, 9); scene.add(peeps);
    scene._girl = girl; scene._boy = boy;

    // name in the sky over the first arch
    const nameSprite = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: textTexture(B, '#ff8fb1'), transparent: true }));
    nameSprite.position.set(0, 4.6, 1.5); scene.add(nameSprite);
    const yr = new THREE.Mesh(new THREE.PlaneGeometry(3, 1), new THREE.MeshBasicMaterial({ map: textTexture('2026', '#ffd36e', 'bold 150px "Playfair Display", serif'), transparent: true }));
    yr.position.set(0, 3.5, 1.5); scene.add(yr); yr.userData.isYear = true; scene._yr = yr;

    // giant 2027 for the finale (hidden until then)
    bigYear = flowerNumber('2027', -22); bigYear.visible = false; scene.add(bigYear);

    // petals
    const pg = new THREE.BufferGeometry(); const pp = [];
    for (let i = 0; i < 300; i++) pp.push((Math.random() - .5) * 40, Math.random() * 18, (Math.random() - .5) * 60 - 6);
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
    petals = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffd1dc, size: 0.14, transparent: true, opacity: .85, sizeAttenuation: true }));
    scene.add(petals);

    addEventListener('resize', onResize, { passive: true });
    bindDrag();
    buildBars();
    clock = new THREE.Clock();
    loop();
    const load = $('g3-load'); if (load) load.classList.add('gone');
  }

  function onResize() { if (!renderer) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); }

  function bindDrag() {
    const el = renderer.domElement; let down = false, px = 0, py = 0;
    const start = (x, y) => { down = true; px = x; py = y; };
    const move = (x, y) => { if (!down) return; dragYaw += (x - px) * 0.004; dragPitch += (y - py) * 0.003; dragPitch = Math.max(-0.5, Math.min(0.5, dragPitch)); dragYaw = Math.max(-0.9, Math.min(0.9, dragYaw)); px = x; py = y; };
    const end = () => { down = false; };
    el.addEventListener('pointerdown', (e) => start(e.clientX, e.clientY));
    addEventListener('pointermove', (e) => move(e.clientX, e.clientY), { passive: true });
    addEventListener('pointerup', end);
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    // petals fall
    if (petals) { const pos = petals.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { let y = pos.getY(i) - dt * (0.5 + (i % 5) * 0.1); let x = pos.getX(i) + Math.sin(t + i) * 0.003; if (y < 0) y = 16; pos.setY(i, y); pos.setX(i, x); } pos.needsUpdate = true; }
    // flowers gently sway
    const fa = Math.min(flowers.length, 240); for (let i = 0; i < fa; i++) flowers[i].rotation.z = Math.sin(t * 1.3 + i) * 0.12;
    // frames billboard slightly toward camera
    // walking: move the camera along the path
    if (state === 'walking') {
      walkT += dt / WALK_DUR;
      const p = Math.min(1, walkT);
      const z = 15 - p * 28;            // 15 -> -13
      camera.position.z = z;
      camera.position.y = 1.6 + Math.sin(t * 1.6) * 0.05;
      camera.position.x = Math.sin(p * Math.PI * 2) * 0.5;
      // friends walk a few steps ahead
      if (peeps) {
        peeps.position.z = z - 5; peeps.position.x = Math.sin(p * Math.PI * 2) * 0.4; peeps.rotation.y = 0;
        [scene._girl, scene._boy].forEach((c, k) => { if (!c) return; const sw = Math.sin(t * 7 + k) * 0.5; if (c.userData.legs) { c.userData.legs[0].rotation.x = sw; c.userData.legs[1].rotation.x = -sw; } c.position.y = Math.abs(Math.sin(t * 7 + k)) * 0.06; });
      }
      // progress bars + funny captions
      for (let k = 0; k < bars.length; k++) bars[k].style.width = Math.max(0, Math.min(1, p * 5 - k)) * 100 + '%';
      const ci = Math.min(CAPTIONS.length - 1, Math.floor(p * CAPTIONS.length));
      if (ci !== capIdx) { capIdx = ci; setCaption(ci); }
      if (p >= 1) { startGallery(); }
    }
    // look direction
    const ly = yaw + dragYaw, lp = pitch + dragPitch;
    const tx = camera.position.x + Math.sin(ly) * 6;
    const tz = camera.position.z - Math.cos(ly) * 6;
    const ty = camera.position.y + lp * 6 - 0.2;
    camera.lookAt(tx, ty, tz);
    renderer.render(scene, camera);
  }

  // ---- flow ----
  function overlay(id, on) { const el = $(id); if (el) el.classList.toggle('is-on', on); }
  function startWalk() {
    if (state !== 'intro') return; state = 'walking'; walkT = 0;
    overlay('g3-intro', false);
    if (window.Jukebox) { window.Jukebox.unlock(); window.Jukebox.start(); }
  }
  function startGallery() {
    if (state !== 'walking') return; state = 'gallery1';
    buildGalleries();
    const cap = $('g3-caption'); if (cap) cap.classList.remove('show');
    overlay('g3-collage', true); fx('startHearts');
  }
  function startCountdown() {
    if (state === 'countdown' || state === 'finale') return; state = 'countdown';
    overlay('g3-count', true);
    const box = $('g3-321'); let n = 3;
    const beat = () => {
      if (n > 0) { box.textContent = String(n); box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); try { if (navigator.vibrate) navigator.vibrate(30); } catch (_) {} n--; setTimeout(beat, 1000); }
      else { overlay('g3-count', false); bloom(); }
    };
    beat();
  }
  function bloom() {
    state = 'finale';
    // warm the sky, reveal the giant 2027
    scene.background = gradTexture([[0, '#3a1140'], [0.5, '#8a2b5e'], [1, '#ffb27a']]);
    scene.fog.color.set(0x8a2b5e);
    if (bigYear) bigYear.visible = true;
    if (scene._yr) scene._yr.visible = false;
    const cap = $('g3-caption'); if (cap) cap.classList.remove('show');
    if (peeps) {
      peeps.position.set(0, 0, camera.position.z - 5); peeps.rotation.y = Math.PI;
      [scene._girl, scene._boy].forEach((c) => { if (c && c.userData.arms) { c.userData.arms[0].rotation.z = 2.3; c.userData.arms[1].rotation.z = -2.3; } if (c && c.userData.legs) { c.userData.legs[0].rotation.x = 0; c.userData.legs[1].rotation.x = 0; } });
    }
    fx('init', { fireworksCanvas: $('fx-fireworks') });
    fx('startFireworks', 2.4); fx('megaBurst');
    if (window.Jukebox) window.Jukebox.celebrate();
    try { if (navigator.vibrate) navigator.vibrate([40, 60, 120]); } catch (_) {}
    overlay('g3-finale', true);
  }
  function replay() {
    overlay('g3-finale', false); overlay('g3-collage', false); overlay('g3-frames', false);
    scene.background = gradTexture([[0, '#0a0620'], [0.55, '#2a0f4a'], [1, '#5a1b5e']]);
    scene.fog.color.set(0x2a0f3e);
    if (bigYear) bigYear.visible = false; if (scene._yr) scene._yr.visible = true;
    fx('stopFireworks');
    camera.position.set(0, 1.6, 15); dragYaw = 0; dragPitch = 0;
    if (peeps) { peeps.position.set(0, 0, 9); peeps.rotation.y = 0; [scene._girl, scene._boy].forEach((c) => { if (c && c.userData.arms) { c.userData.arms[0].rotation.z = 0.35; c.userData.arms[1].rotation.z = -0.35; } }); }
    capIdx = -1; const cap = $('g3-caption'); if (cap) { cap.classList.remove('show'); cap.textContent = ''; }
    state = 'walking'; walkT = 0;
  }

  function init() {
    setNames();
    if (window.Jukebox) window.Jukebox.bind();
    try { build(); } catch (e) { const load = $('g3-load'); if (load) load.textContent = 'Could not start the 3D garden on this device. 🌱'; return; }
    // start the music on the very first touch anywhere, so it begins fast
    const kickMusic = () => { try { if (window.Jukebox) { window.Jukebox.unlock(); window.Jukebox.start(); } } catch (_) {} };
    ['pointerdown', 'touchstart', 'click'].forEach((ev) => document.addEventListener(ev, kickMusic, { once: true, passive: true }));
    const s = $('g3-start'); if (s) s.addEventListener('click', startWalk);
    const r = $('g3-replay'); if (r) r.addEventListener('click', replay);
    const gc = $('g3-collage'); if (gc) gc.addEventListener('click', () => { if (state === 'gallery1') { state = 'gallery2'; overlay('g3-collage', false); overlay('g3-frames', true); } });
    const gfrCont = document.querySelector('#g3-frames .g3-cont'); if (gfrCont) gfrCont.addEventListener('click', () => { if (state === 'gallery2') { overlay('g3-frames', false); startCountdown(); } });
    document.documentElement.classList.add('is-loaded');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
