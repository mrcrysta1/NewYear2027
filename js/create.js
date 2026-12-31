/* create.js — builds a personalised surprise link and shares it.
   Lives on create.html only (the recipient flow never sees this form). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const DEFAULT_FROM = 'Ali Hassan · Mr.Crystal';
  const clean = (v, fallback) => {
    const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 40);
    return s || fallback;
  };

  // Target is the greeting page next to this one (works on any host / subpath).
  function basePath() {
    return location.origin + location.pathname.replace(/create(\.html?)?$/i, '');
  }
  function buildUrl(to, from) {
    const q = new URLSearchParams();
    if (to) q.set('to', to);
    if (from) q.set('from', from);
    const qs = q.toString();
    return basePath() + (qs ? `?${qs}` : '');
  }

  function init() {
    const nameIn = $('share-name'), fromIn = $('share-from'), link = $('share-link'), preview = $('btn-preview');
    const params = new URLSearchParams(location.search);
    if (fromIn && !fromIn.value) fromIn.value = clean(params.get('from'), DEFAULT_FROM);
    if (nameIn && !nameIn.value) nameIn.value = clean(params.get('to'), '') || '';

    const current = () => ({ to: clean(nameIn && nameIn.value, ''), from: clean(fromIn && fromIn.value, DEFAULT_FROM) });
    const update = () => {
      const c = current(); const url = buildUrl(c.to, c.from);
      if (link) link.textContent = url;
      if (preview) preview.href = url;
      return { ...c, url };
    };
    [nameIn, fromIn].forEach((el) => el && el.addEventListener('input', update));
    update();

    const message = (c) => `🎁 I made a little New Year surprise just for you, ${c.to || 'my dear'}… open it 💝 ${c.url}`;

    const wa = $('btn-whatsapp');
    if (wa) wa.addEventListener('click', () => {
      const c = update();
      window.open(`https://wa.me/?text=${encodeURIComponent(message(c))}`, '_blank', 'noopener');
    });

    const copy = $('btn-copy');
    if (copy) {
      const original = copy.textContent;
      copy.addEventListener('click', async () => {
        const c = update(); let ok = false;
        try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(c.url); ok = true; } } catch (_) { /* fallback below */ }
        if (!ok) {
          try {
            const ta = document.createElement('textarea');
            ta.value = c.url; ta.setAttribute('readonly', '');
            ta.style.cssText = 'position:fixed;opacity:0;left:-9999px';
            document.body.appendChild(ta); ta.select();
            ok = document.execCommand('copy'); document.body.removeChild(ta);
          } catch (_) { ok = false; }
        }
        copy.textContent = ok ? 'Copied 💖' : 'Copy failed 😔';
        setTimeout(() => { copy.textContent = original; }, 1600);
      });
    }

    const native = $('btn-share-native');
    if (native) {
      if (!navigator.share) native.hidden = true;
      else native.addEventListener('click', async () => {
        const c = update();
        try { await navigator.share({ title: 'A New Year surprise 🎁', text: message({ ...c, url: '' }).trim(), url: c.url }); } catch (_) { /* cancelled */ }
      });
    }

    // Gentle hearts in the background of the form page.
    try {
      if (window.Effects) { window.Effects.init({ heartsCanvas: $('fx-hearts') }); window.Effects.startHearts(); }
    } catch (_) { /* decorative only */ }
    document.documentElement.classList.add('is-loaded');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
