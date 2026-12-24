/* The question at the end of each chapter, and the "My progress" panel that collects them. */
{
  const $ = Q.$, E = Q.el;
  const chapters = Q.stops.filter(s => Q.CHECKS[s.id]);
  const has = id => Q.saved.done[id] === 1;
  const count = () => chapters.filter(s => has(s.id)).length;

  /* ---- questions ---- */
  const draws = [];
  chapters.forEach((s, i) => {
    const { ask, right, opts } = Q.CHECKS[s.id], next = Q.stops[Q.stops.indexOf(s) + 1];
    const line = E('i', { className: 'check-line' }), say = E('p', { className: 'check-say' }), list = E('ul');
    say.setAttribute('aria-live', 'polite');
    const onward = E('a', { className: 'btn', href: '#' + next.id, textContent: 'Next: ' + next.name, hidden: true });
    const qid = 'q-' + s.id;
    const box = E('section', { className: 'check', id: 'check-' + s.id }, line,
      E('div', { className: 'check-q' }, E('h3', { textContent: 'Quick check' }), E('p', { id: qid, textContent: ask })),
      E('div', { className: 'check-a' }, list, say, onward));
    box.setAttribute('aria-labelledby', qid);
    const btns = opts.map(([text, why], k) => {
      const b = E('button', { type: 'button', textContent: text });
      b.addEventListener('click', () => {
        if (has(s.id)) return;
        if (k === right) Q.save({ done: { ...Q.saved.done, [s.id]: 1 } });
        else { b.classList.add('no'); b.setAttribute('aria-disabled', true); say.textContent = 'Not that one. ' + why; }
      });
      list.append(E('li', {}, b));
      return b;
    });
    let was = null;
    draws.push(() => {
      const done = has(s.id);
      if (done === was) return;
      was = done;
      box.classList.toggle('done', done);
      btns.forEach((b, k) => {
        b.classList.remove('no');
        b.classList.toggle('yes', done && k === right);
        done ? b.setAttribute('aria-disabled', true) : b.removeAttribute('aria-disabled');
      });
      say.textContent = done ? 'Right. ' + opts[right][1] : '';
      onward.hidden = !done;
    });
    s.el.append(box);
  });

  /* ---- a spectrum with one line per chapter ---- */
  const spectrum = host => {
    host.classList.add('spec');
    const at = nm => (720 - nm) / (720 - 355) * 100;
    const bars = chapters.map(s => { const i = E('i'); i.style.left = at(s.nm) + '%'; i.style.setProperty('--c', s.c); host.append(i); return [s, i]; });
    host.setAttribute('role', 'img');
    return () => {
      bars.forEach(([s, i]) => i.classList.toggle('won', has(s.id)));
      host.setAttribute('aria-label', `Your spectrum: ${count()} of ${chapters.length} lines lit`);
    };
  };
  draws.push(spectrum($('mine')), spectrum($('foot-lines')));

  /* ---- the panel ---- */
  const rows = chapters.map(s => {
    const mark = E('span'), a = E('a', { href: '#' + s.id }, E('span', { textContent: s.name }), mark);
    a.style.setProperty('--c', s.c);
    $('mine-list').append(E('li', {}, a));
    return [s, mark, a];
  });
  draws.push(() => {
    const n = count(), all = n === chapters.length;
    rows.forEach(([s, m, a]) => { m.textContent = has(s.id) ? 'lit' : 'not yet'; a.classList.toggle('won', has(s.id)); a.href = has(s.id) ? '#' + s.id : '#check-' + s.id; });
    $('mine-n').textContent = `${all ? 'All eleven lines are lit' : `${n} of ${chapters.length} lines lit`}. ${Q.saved.quiz ? `Your best at True or false is ${Q.saved.quiz} out of 7.` : 'You haven’t finished True or false yet.'}`;
    $('bar-progress').textContent = n ? `My progress ${n}/${chapters.length}` : 'My progress';
    for (const s of chapters) { s.link.classList.toggle('done', has(s.id)); s.item.classList.toggle('done', has(s.id)); }
    $('code-mine').textContent = code();
  });

  /* ---- a short code that carries progress to another device ----
     Q1-<chapters as a number>-<quiz score>-<check letter> */
  const LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const sum = t => LET[[...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % LET.length];
  const code = () => {
    const bits = chapters.reduce((b, s, i) => b | (has(s.id) ? 1 << i : 0), 0);
    const t = `Q1-${bits.toString(36).toUpperCase()}-${Q.saved.quiz}`;
    return `${t}-${sum(t)}`;
  };
  const decode = text => {
    const m = /^Q1-([0-9A-Z]{1,3})-([0-7])-([A-Z])$/.exec(text.toUpperCase().replace(/\s/g, ''));
    if (!m || sum(`Q1-${m[1]}-${m[2]}`) !== m[3]) return null;
    const bits = parseInt(m[1], 36);
    return bits < 1 << chapters.length ? { bits, quiz: +m[2] } : null;
  };
  Q.click('code-copy', () => Q.copy(code()).then(ok => { $('code-say').textContent = ok ? 'Copied.' : 'Your browser blocked copying. Select the code above and copy it yourself.'; }));
  const add = () => {
    const text = $('code-in').value.trim(), got = decode(text);
    if (!got) { $('code-say').textContent = text ? 'That code doesn’t look right. Check for a missing letter.' : 'Paste a code first.'; return; }
    const before = count(), done = { ...Q.saved.done };
    chapters.forEach((s, i) => { if (got.bits >> i & 1) done[s.id] = 1; });
    Q.save({ done, quiz: Math.max(Q.saved.quiz, got.quiz) });
    $('code-in').value = '';
    const more = count() - before;
    $('code-say').textContent = more ? `Added. ${more} more ${more === 1 ? 'line' : 'lines'} lit.` : 'Added. You already had all of those chapters.';
  };
  Q.click('code-add', add);
  $('code-in').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });

  /* ---- start again: asks once before deleting ---- */
  let sure = false;
  const calm = () => { sure = false; $('wipe').textContent = 'Delete my progress'; $('wipe-say').textContent = ''; };
  Q.click('wipe', () => {
    if (!sure) { sure = true; $('wipe').textContent = 'Yes, delete it'; $('wipe-say').textContent = 'This clears your chapters, quiz score and name from this device. It can’t be undone.'; return; }
    $('my-name').value = '';
    Q.save({ done: {}, quiz: 0, name: '', last: '' });
    calm(); $('wipe-say').textContent = 'Deleted.'; $('card-out').replaceChildren();
  });
  $('progress').addEventListener('close', () => { calm(); $('code-say').textContent = ''; $('card-out').replaceChildren(); });

  /* ---- the card ---- */
  const card = $('card');
  const paint = () => {
    const g = card.getContext('2d'), W = 1200, H = 630, n = count(), all = n === chapters.length, f = 'Anybody, "Arial Black", sans-serif';
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const top = 0, h = 330, x = nm => 60 + (720 - nm) / (720 - 355) * (W - 120);
    for (const s of chapters) {
      const c = Q.mix(Q.nm(s.nm), [255, 255, 255], 0.1), X = x(s.nm), lit = has(s.id);
      if (lit) {
        const gr = g.createLinearGradient(X - 46, 0, X + 46, 0);
        gr.addColorStop(0, Q.a(c, 0)); gr.addColorStop(0.5, Q.a(c, 0.6)); gr.addColorStop(1, Q.a(c, 0));
        g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(X - 46, top, 92, h); g.globalCompositeOperation = 'source-over';
      }
      g.fillStyle = Q.a(lit ? Q.mix(c, [255, 255, 255], 0.35) : c, lit ? 1 : 0.35); g.fillRect(X - (lit ? 4 : 1.5), top, lit ? 8 : 3, h);
    }
    const name = Q.saved.name.trim(), line = all ? 'read the whole spectrum' : `${n} of ${chapters.length} chapters of the spectrum`;
    let size = 92;
    const big = name || 'Quantum physics, live';
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = '#fff';
    do { g.font = `800 ${size}px ${f}`; size -= 4; } while (g.measureText(big).width > W - 120 && size > 24);
    g.fillText(big, 58, 452);
    g.font = '600 36px Atkinson, Verdana, sans-serif'; g.fillStyle = '#d9d4de';
    g.fillText(line[0].toUpperCase() + line.slice(1) + (Q.saved.quiz ? `. True or false: ${Q.saved.quiz} out of 7.` : '.'), 60, 516);
    if (name) { g.font = '600 28px Atkinson, Verdana, sans-serif'; g.fillStyle = '#a9a2b3'; g.fillText('Quantum physics, live', 60, 574); }
    card.setAttribute('aria-label', `Your card. ${big}. ${line}.`);
  };
  $('my-name').value = Q.saved.name;
  $('my-name').addEventListener('input', e => Q.save({ name: e.target.value.slice(0, 40) }));
  Q.click('card-save', () => {
    paint();
    const url = card.toDataURL('image/png'), out = $('card-out');
    const img = E('img', { src: url, alt: card.getAttribute('aria-label') });
    if (Q.framed) return out.replaceChildren(E('p', { textContent: 'Right-click the picture below, or press and hold it, to save it.' }), img);
    const a = E('a', { href: url, download: 'quantum-card.png' });
    document.body.append(a); a.click(); a.remove();
    out.replaceChildren(E('p', { textContent: 'Saved. If nothing happened, right-click the picture below, or press and hold it.' }), img);
  });
  draws.push(() => { if ($('progress').open) paint(); });
  Q.paintCard = () => document.fonts.load('800 60px Anybody').then(paint, paint);

  const draw = () => {
    for (const d of draws) d();
    if ($('my-name') !== document.activeElement) $('my-name').value = Q.saved.name;
  };
  addEventListener('saved', draw);
  draw();
}
