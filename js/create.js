/* create.js — builds personalised surprise links (single + batch).
   'from' is fixed to Ali Hassan and never goes in the URL; only the name (to) varies.
   Lives on create.html only; the recipient flow never shows this. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const clean = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 40);

  // Target is the greeting page next to this one (works on any host / subpath).
  function basePath() {
    return location.origin + location.pathname.replace(/create(\.html?)?$/i, '');
  }
  function buildUrl(to) {
    const name = clean(to);
    return basePath() + (name ? `?to=${encodeURIComponent(name)}` : '');
  }
  function waMessage(to, url) {
    return `🎁 I made a little New Year surprise just for you, ${clean(to) || 'my dear'}… open it 💝 ${url}`;
  }
  async function copyText(text) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; } } catch (_) { /* fallback */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;left:-9999px';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); document.body.removeChild(ta); return ok;
    } catch (_) { return false; }
  }
  function flash(btn, msg) {
    if (!btn) return; const original = btn.dataset.label || btn.textContent;
    btn.dataset.label = original; btn.textContent = msg;
    setTimeout(() => { btn.textContent = btn.dataset.label; }, 1600);
  }

  /* ---------- Tabs ---------- */
  function bindTabs() {
    const tabOne = $('tab-one'), tabMany = $('tab-many'), panelOne = $('panel-one'), panelMany = $('panel-many');
    const show = (many) => {
      if (panelOne) panelOne.hidden = many;
      if (panelMany) panelMany.hidden = !many;
      if (tabOne) { tabOne.classList.toggle('is-active', !many); tabOne.setAttribute('aria-selected', String(!many)); }
      if (tabMany) { tabMany.classList.toggle('is-active', many); tabMany.setAttribute('aria-selected', String(many)); }
    };
    if (tabOne) tabOne.addEventListener('click', () => show(false));
    if (tabMany) tabMany.addEventListener('click', () => show(true));
  }

  /* ---------- Single link ---------- */
  function bindSingle() {
    const nameIn = $('share-name'), link = $('share-link'), preview = $('btn-preview');
    const params = new URLSearchParams(location.search);
    if (nameIn && !nameIn.value) { const pre = clean(params.get('to')); if (pre) nameIn.value = pre; }

    const update = () => {
      const to = clean(nameIn && nameIn.value);
      const url = buildUrl(to);
      if (link) link.textContent = url;
      if (preview) preview.href = url;
      return { to, url };
    };
    if (nameIn) nameIn.addEventListener('input', update);
    update();

    const wa = $('btn-whatsapp');
    if (wa) wa.addEventListener('click', () => {
      const c = update();
      window.open(`https://wa.me/?text=${encodeURIComponent(waMessage(c.to, c.url))}`, '_blank', 'noopener');
    });
    const copy = $('btn-copy');
    if (copy) copy.addEventListener('click', async () => {
      const c = update(); flash(copy, (await copyText(c.url)) ? 'Copied 💖' : 'Copy failed 😔');
    });
    const native = $('btn-share-native');
    if (native) {
      if (!navigator.share) native.hidden = true;
      else native.addEventListener('click', async () => {
        const c = update();
        try { await navigator.share({ title: 'A New Year surprise 🎁', text: waMessage(c.to, '').trim(), url: c.url }); } catch (_) { /* cancelled */ }
      });
    }
  }

  /* ---------- Batch links ---------- */
  function bindBatch() {
    const area = $('batch-names'), out = $('batch-out'), gen = $('btn-generate'), copyAll = $('btn-copy-all');
    if (!gen || !out) return;
    let lastLinks = [];

    const render = () => {
      const names = (area ? area.value : '').split('\n').map(clean).filter(Boolean);
      // de-duplicate while preserving order
      const seen = new Set(); const unique = names.filter((n) => (seen.has(n.toLowerCase()) ? false : seen.add(n.toLowerCase())));
      out.innerHTML = '';
      lastLinks = [];
      if (!unique.length) { out.innerHTML = '<p class="batch-empty">Add at least one name above.</p>'; if (copyAll) copyAll.hidden = true; return; }
      unique.forEach((name) => {
        const url = buildUrl(name);
        lastLinks.push(`${name}: ${url}`);
        const row = document.createElement('div');
        row.className = 'batch-row';
        const head = document.createElement('div'); head.className = 'batch-head';
        const who = document.createElement('span'); who.className = 'batch-name'; who.textContent = name;
        const lnk = document.createElement('span'); lnk.className = 'batch-url'; lnk.textContent = url;
        head.appendChild(who); head.appendChild(lnk);
        const acts = document.createElement('div'); acts.className = 'batch-acts';
        const wa = document.createElement('button'); wa.type = 'button'; wa.className = 'btn btn-wa btn-sm'; wa.textContent = '💬 WhatsApp';
        wa.addEventListener('click', () => window.open(`https://wa.me/?text=${encodeURIComponent(waMessage(name, url))}`, '_blank', 'noopener'));
        const cp = document.createElement('button'); cp.type = 'button'; cp.className = 'btn btn-ghost btn-sm'; cp.textContent = '🔗 Copy';
        cp.addEventListener('click', async () => flash(cp, (await copyText(url)) ? 'Copied 💖' : 'Failed'));
        acts.appendChild(wa); acts.appendChild(cp);
        row.appendChild(head); row.appendChild(acts);
        out.appendChild(row);
      });
      if (copyAll) copyAll.hidden = false;
    };

    gen.addEventListener('click', render);
    if (copyAll) copyAll.addEventListener('click', async () => flash(copyAll, (await copyText(lastLinks.join('\n'))) ? 'All copied 💖' : 'Failed'));
  }

  /* ---------- Experience links pick up the typed name ---------- */
  function bindExperiences() {
    const nameIn = $('share-name');
    const enc = (v) => encodeURIComponent(clean(v));
    const update = () => {
      const n = clean(nameIn && nameIn.value);
      const q = n ? '?to=' + enc(n) : '';
      const couple = n ? '?a=' + encodeURIComponent('Ali Hassan') + '&b=' + enc(n) : '';
      const set = (id, base, qs) => { const e = $(id); if (e) e.href = base + qs; };
      set('exp-story', 'story.html', q);
      set('exp-classic', './', q);
      set('exp-letter', 'letter.html', q);
      set('exp-garden', 'garden.html', couple);
      set('exp-galaxy', 'galaxy.html', couple);
      set('exp-forher', 'forher.html', couple);
    };
    if (nameIn) nameIn.addEventListener('input', update);
    update();
  }

  function init() {
    bindTabs();
    bindSingle();
    bindBatch();
    bindExperiences();
    try { if (window.Effects) { window.Effects.init({ heartsCanvas: $('fx-hearts') }); window.Effects.startHearts(); } } catch (_) { /* decorative */ }
    document.documentElement.classList.add('is-loaded');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
