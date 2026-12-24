/* Everything a site needs around the physics: panels, search, settings, shortcuts, reading aloud, sharing. */
{
  const $ = Q.$, E = Q.el, root = document.documentElement;

  /* ---- panels ---- */
  const sheets = [...document.querySelectorAll('dialog')];
  const shut = () => sheets.forEach(d => d.open && d.close());
  const setHash = h => { try { history.replaceState(null, '', h || location.pathname + location.search); } catch (e) { /* not allowed on file:// in some browsers */ } };
  Q.open = id => {
    const d = $(id);
    if (d.open) return;
    shut();
    /* a panel takes on the light of the chapter you are in */
    d.dataset.nm = Q.here().el.dataset.nm;
    d.showModal(); d.scrollTop = 0;
    if (id === 'search') { $('search-q').value = ''; find(); $('search-q').focus(); }
    if (id === 'progress') Q.paintCard();
  };
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]'), c = e.target.closest('[data-close]');
    if (o) Q.open(o.dataset.open);
    if (c) c.closest('dialog').close();
    /* a click on the dimmed page closes the panel */
    if (e.target.matches('dialog.sheet')) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); }
  });
  for (const d of sheets) d.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && !PAGES[a.hash.slice(1)]) d.close(); });

  /* ---- small print: each article has its own address, such as #privacy ---- */
  const store = $('pages'), body = $('info-body'), info = $('info');
  const PAGES = Object.fromEntries([...store.children].map(a => [a.id, a]));
  const page = id => {
    if (body.firstChild) store.append(body.firstChild);
    body.append(PAGES[id]);
    info.setAttribute('aria-label', PAGES[id].querySelector('h2').textContent);
    Q.open('info'); info.scrollTop = 0; setHash('#' + id);
  };
  info.addEventListener('close', () => { if (body.firstChild) store.append(body.firstChild); if (PAGES[location.hash.slice(1)]) setHash(''); });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || !PAGES[a.hash.slice(1)]) return;
    e.preventDefault(); page(a.hash.slice(1));
  });
  const arrive = () => { const id = location.hash.slice(1); if (PAGES[id]) page(id); };
  addEventListener('hashchange', arrive);

  /* ---- search ---- */
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'");
  const words = n => n.textContent.replace(/\s+/g, ' ').trim();
  const items = [];
  const put = (kind, title, text, go, rank) => items.push({ kind, title, text, go, rank, t: plain(title), x: plain(text) });
  const jump = el => () => { el.scrollIntoView({ behavior: 'auto', block: 'start' }); el.classList.remove('found-it'); void el.offsetWidth; el.classList.add('found-it'); };
  for (const s of Q.stops) if (s.id !== 'top') put('Chapter', s.name, words(s.el.querySelector('.idea')), () => { location.hash = s.id; }, 0);
  for (const s of document.querySelectorAll('[data-minor]')) put('Section', s.dataset.minor, '', () => { location.hash = s.id; }, 0);
  for (const h of document.querySelectorAll('.fig h3, .orb h3, .views h3, .view-grid h4')) put('Section', words(h), '', jump(h), 1);
  for (const b of document.querySelectorAll('.try [data-set]')) put('Experiment', words(b), words(b.parentElement).slice(words(b).length).trim(), () => {
    b.closest('.ch').querySelector('.fig').scrollIntoView({ behavior: 'auto', block: 'start' }); requestAnimationFrame(() => b.click());
  }, 1);
  for (const d of $('gloss').children) put('Word', words(d.firstChild), words(d.lastChild), jump(d), 1);
  for (const li of $('tl').children) put('Year', words(li.firstChild), words(li.lastChild), () => { $('timeline').scrollIntoView({ behavior: 'auto' }); $('tl').scrollTo({ left: li.offsetLeft - $('tl').offsetLeft - 20, behavior: 'auto' }); jumpMark(li); }, 2);
  for (const d of document.querySelectorAll('.uses > div')) put('Everyday use', words(d.firstElementChild), d.lastElementChild.firstChild.textContent.trim(), jump(d), 2);
  for (const [id, a] of Object.entries(PAGES)) put('Page', words(a.querySelector('h2')), [...a.querySelectorAll('p, dd')].map(words).join(' '), () => page(id), 3);
  for (const p of document.querySelectorAll('.prose p, .side > p:not(.say), details p:not(.eq)')) put('In the text', p.closest('.ch').dataset.name, words(p), () => { const d = p.closest('details'); if (d) d.open = true; jump(p)(); }, 4);
  const jumpMark = el => { el.classList.remove('found-it'); void el.offsetWidth; el.classList.add('found-it'); };

  const out = $('search-list');
  const snip = (it, q) => {
    const i = it.x.indexOf(q[0]);
    if (it.text.length < 130) return it.text;
    const from = i < 60 ? 0 : it.text.lastIndexOf(' ', i - 60) + 1, rest = it.text.slice(from);
    return (from ? '… ' : '') + (rest.length <= 150 ? rest : rest.slice(0, rest.lastIndexOf(' ', 140)) + ' …');
  };
  const find = () => {
    const q = plain($('search-q').value).split(/\s+/).filter(Boolean);
    const score = it => {
      let s = 0;
      for (const w of q) {
        const at = it.t.indexOf(w), starts = at === 0 || (at > 0 && /\W/.test(it.t[at - 1]));
        if (starts) s += at === 0 ? 0 : 1; else if (at > 0) s += 3; else if (it.x.includes(w)) s += 6; else return Infinity;
      }
      return s + it.rank;
    };
    const hits = q.length ? items.map((it, i) => [score(it), i, it]).filter(h => h[0] < Infinity).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(h => h[2]).slice(0, 24) : items.filter(it => it.kind === 'Chapter');
    out.replaceChildren(...hits.map(it => {
      const b = E('button', { type: 'button' }, E('small', { textContent: it.kind }), E('b', { textContent: it.title }));
      if (it.text) b.append(E('span', { textContent: q.length ? snip(it, q) : it.text }));
      b.addEventListener('click', () => { $('search').close(); it.go(); });
      return E('li', {}, b);
    }));
    $('search-n').textContent = !q.length ? '' : hits.length ? `${hits.length === 24 ? 'The best 24 matches' : hits.length + (hits.length === 1 ? ' match' : ' matches')}` : 'Nothing found. Try a shorter word, such as “light” or “atom”.';
  };
  $('search-q').addEventListener('input', find);
  $('search').addEventListener('keydown', e => {
    const all = [$('search-q'), ...out.querySelectorAll('button')], i = all.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (i < 0) return; e.preventDefault(); all[Q.clamp(i + (e.key === 'ArrowDown' ? 1 : -1), 0, all.length - 1)].focus(); }
    if (e.key === 'Enter' && i === 0) { e.preventDefault(); if ($('search-q').value.trim() && all[1]) all[1].click(); }
  });

  /* ---- settings ---- */
  const sizes = [...document.querySelectorAll('[name=set-size]')], maths = document.querySelectorAll('.ch details');
  const apply = () => {
    const s = Q.saved, size = Q.clamp(s.size | 0, 0, 2);
    root.dataset.size = size; sizes[size].checked = true;
    $('set-motion').checked = !Q.paused; $('set-maths').checked = s.maths; $('set-keys').checked = s.keys;
  };
  for (const r of sizes) r.addEventListener('change', () => Q.save({ size: +r.value }));
  $('set-motion').addEventListener('change', e => Q.motion(e.target.checked));
  $('set-maths').addEventListener('change', e => { maths.forEach(d => { d.open = e.target.checked; }); Q.save({ maths: e.target.checked }); });
  $('set-keys').addEventListener('change', e => Q.save({ keys: e.target.checked }));
  addEventListener('saved', apply);
  apply(); if (Q.saved.maths) maths.forEach(d => { d.open = true; });

  /* ---- shortcuts ---- */
  const places = [...document.querySelectorAll('[data-name], [data-minor]')].filter(s => s.id !== 'scale');
  const step = d => {
    const y = 60;
    let i = 0; places.forEach((s, k) => { if (s.getBoundingClientRect().top <= y) i = k; });
    const to = places[Q.clamp(i + d, 0, places.length - 1)];
    to.id === 'hero' ? scrollTo({ top: 0 }) : to.scrollIntoView();
  };
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); return Q.open('search'); }
    if (!Q.saved.keys || e.ctrlKey || e.metaKey || e.altKey || e.repeat || sheets.some(d => d.open)) return;
    if (e.target.closest?.('input:not([type=range],[type=radio],[type=checkbox]), textarea, [contenteditable]')) return;
    const act = { '/': () => Q.open('search'), '?': () => page('shortcuts'), n: () => step(1), p: () => step(-1), m: () => Q.motion(Q.paused) }[e.key];
    if (act) { e.preventDefault(); act(); }
  });

  /* ---- carry on where you stopped ---- */
  const last = Q.stops.find(s => s.id === Q.saved.last);
  if (last && Q.CHECKS[last.id]) { const a = $('resume'); a.href = '#' + last.id; a.textContent = 'Carry on: ' + last.name; a.hidden = false; }

  /* ---- share and copy ---- */
  Q.copy = async text => {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* older browsers and http:// */ }
    const t = E('textarea', { value: text }); t.style.cssText = 'position:fixed;opacity:0';
    (document.querySelector('dialog[open]') || document.body).append(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* blocked */ }
    t.remove(); return ok;
  };
  const share = $('share');
  /* inside another page or opened from a disk, the address isn't one worth sharing */
  if (Q.framed || !location.protocol.startsWith('http')) share.remove();
  else share.addEventListener('click', async () => {
    const url = location.origin + location.pathname;
    if (navigator.share) { try { await navigator.share({ title: document.title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    share.textContent = await Q.copy(url) ? 'Link copied' : url;
    setTimeout(() => { share.textContent = 'Share this site'; }, 2600);
  });

  /* ---- reading aloud ---- */
  const synth = window.speechSynthesis;
  if (synth && window.SpeechSynthesisUtterance) {
    let now = null, run = 0;
    const voice = () => {
      const v = synth.getVoices().filter(v => /^en\b/i.test(v.lang));
      return v.find(v => v.default && v.localService) || v.find(v => v.localService) || v[0];
    };
    const stop = () => { run++; synth.cancel(); document.querySelectorAll('.reading').forEach(p => p.classList.remove('reading')); if (now) now.textContent = 'Listen'; now = null; };
    const read = b => {
      const ch = b.closest('.ch'), mine = ++run, queue = [];
      for (const p of ch.querySelectorAll('.head h2, .idea, .prose p')) for (const s of words(p).match(/[^.!?]+[.!?”’)]*\s*/g) || []) queue.push([p, s.trim()]);
      now = b; b.textContent = 'Stop reading';
      const next = () => {
        if (mine !== run) return;
        document.querySelectorAll('.reading').forEach(p => p.classList.remove('reading'));
        const item = queue.shift();
        if (!item) return stop();
        const [p, s] = item; p.classList.add('reading');
        const u = new SpeechSynthesisUtterance(s), v = voice(); if (v) u.voice = v; u.lang = v ? v.lang : 'en'; u.rate = 0.98;
        u.onend = next; u.onerror = () => { if (mine === run) stop(); };
        synth.speak(u);
      };
      next();
    };
    const add = () => {
      if (!voice() || document.querySelector('.listen')) return;
      for (const s of Q.stops) {
        if (!Q.CHECKS[s.id]) continue;
        const b = E('button', { type: 'button', className: 'listen', textContent: 'Listen' });
        b.addEventListener('click', () => { const again = now === b; stop(); if (!again) read(b); });
        s.el.querySelector('.head').append(b);
      }
    };
    add(); synth.addEventListener?.('voiceschanged', add);
    addEventListener('pagehide', stop);
  }

  /* ---- odds and ends ---- */
  const settle = () => setTimeout(() => root.classList.add('settled'), 300);
  document.readyState === 'complete' ? settle() : addEventListener('load', settle);
  $('year').textContent = Math.max(2026, new Date().getFullYear());
  arrive();
  if (!Q.framed && window.isSecureContext && location.protocol.startsWith('http') && navigator.serviceWorker) navigator.serviceWorker.register('sw.js').catch(() => {});
}
