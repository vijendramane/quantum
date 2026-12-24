/* Questions, progress, search, settings, shortcuts, pages, sharing and reading aloud. */
const { describe, test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { available, start } = require('./open.js');
const opts = { skip: !available && 'Playwright is not installed' };
let site;
const IDS = ['quanta', 'atoms', 'slits', 'wave', 'superposition', 'uncertainty', 'tunnelling', 'exclusion', 'everyday', 'entanglement', 'computing'];
/* none of this needs the 3D clouds, which are slow to draw without a graphics card */
const fresh = more => site.open({ still: true, at: '#quiz', gl: false, ...more });
const done = async p => { assert.deepEqual(p.errors, []); await p.context().close(); };
const openNow = p => p.evaluate(() => [...document.querySelectorAll('dialog[open]')].map(d => d.id).join());
before(async () => { if (available) site = await start(); });
after(async () => { if (site) await site.stop(); });

describe('features', { concurrency: 3 }, () => {
test('questions: wrong answers explain, right answers light the line, and it survives a reload', opts, async () => {
  const p = await fresh();
  const r = await p.evaluate(ids => ids.map((id, i) => {
    const box = document.getElementById('check-' + id), b = [...box.querySelectorAll('li button')], { right, opts } = Q.CHECKS[id], say = () => box.querySelector('.check-say').textContent, next = box.querySelector('a');
    const wrong = b.map((x, k) => { if (k === right) return null; x.click(); return say() === 'Not that one. ' + opts[k][1] && next.hidden && !box.classList.contains('done') && x.classList.contains('no'); }).filter(v => v !== null);
    b[right].click(); const ok = say() === 'Right. ' + opts[right][1] && !next.hidden && box.classList.contains('done') && b[right].classList.contains('yes') && !b.some(x => x.classList.contains('no'));
    b[(right + 1) % 3].click();       /* pressing another option afterwards changes nothing */
    return { id, n: b.length, wrong, ok, held: say().startsWith('Right.'), next: next.getAttribute('href'), bar: document.getElementById('bar-progress').textContent };
  }), IDS);
  r.forEach((x, i) => assert.deepEqual(x, { id: IDS[i], n: 3, wrong: [true, true], ok: true, held: true, next: '#' + (IDS[i + 1] || 'unknown'), bar: `My progress ${i + 1}/11` }));
  await p.reload();
  const again = await p.evaluate(() => [document.querySelectorAll('.check.done').length, document.querySelectorAll('#foot-lines .won').length, document.querySelectorAll('.strip a.done').length, document.getElementById('mine-n').textContent]);
  assert.deepEqual(again.slice(0, 3), [11, 11, 11]); assert.match(again[3], /^All eleven lines are lit/);
  await done(p);
});

test('progress: the card, the code for another device, and deleting', opts, async () => {
  const a = await fresh(), look = p => p.evaluate(() => ({ lit: Object.keys(Q.saved.done).sort(), quiz: Q.saved.quiz }));
  await a.evaluate(() => { for (const id of ['quanta', 'slits', 'computing']) document.querySelectorAll(`#check-${id} li button`)[Q.CHECKS[id].right].click(); Q.save({ quiz: 5 }); });
  await a.click('#bar-progress'); assert.equal(await openNow(a), 'progress');
  const card = () => a.evaluate(() => document.getElementById('card').toDataURL().length + document.getElementById('card').getAttribute('aria-label')), plain = await (await a.waitForTimeout(150), card());
  await a.fill('#my-name', '<img src=x onerror=boom()>'); await a.waitForTimeout(100); assert.notEqual(await card(), plain);
  const [file] = await Promise.all([a.waitForEvent('download'), a.click('#card-save')]); assert.equal(file.suggestedFilename(), 'quantum-card.png');
  const png = require('node:fs').readFileSync(await file.path()); assert.equal(png.readUInt32BE(16), 1200); assert.equal(png.readUInt32BE(20), 630); assert.ok(await a.locator('#card-out img').isVisible());
  const code = await a.textContent('#code-mine'); assert.match(code, /^Q1-[0-9A-Z]+-5-[A-Z]$/);

  const b = await fresh(); await b.evaluate(() => { document.querySelectorAll('#check-atoms li button')[Q.CHECKS.atoms.right].click(); Q.save({ quiz: 3 }); });
  await b.click('#bar-progress'); const tryCode = async c => { await b.fill('#code-in', c); await b.click('#code-add'); return b.textContent('#code-say'); };
  for (const bad of ['hello', code.slice(0, -1), code.slice(0, -1) + (code.at(-1) === 'A' ? 'B' : 'A'), 'Q1-ZZZ-9-A', '<b>x</b>']) assert.match(await tryCode(bad), /doesn’t look right/, bad);
  assert.match(await tryCode(''), /Paste a code first/); assert.deepEqual(await look(b), { lit: ['atoms'], quiz: 3 });
  assert.equal(await tryCode(' ' + code.toLowerCase() + ' '), 'Added. 3 more lines lit.'); assert.deepEqual(await look(b), { lit: ['atoms', 'computing', 'quanta', 'slits'], quiz: 5 });
  assert.match(await tryCode(code), /already had all/);

  await b.click('#wipe'); assert.match(await b.textContent('#wipe-say'), /can’t be undone/); await b.keyboard.press('Escape'); assert.equal((await look(b)).lit.length, 4);
  await b.click('#bar-progress'); assert.equal(await b.textContent('#wipe'), 'Delete my progress'); await b.click('#wipe'); await b.click('#wipe'); assert.deepEqual(await look(b), { lit: [], quiz: 0 }); assert.equal(await b.textContent('#wipe-say'), 'Deleted.');
  await b.reload(); assert.deepEqual(await look(b), { lit: [], quiz: 0 }); assert.equal(await b.evaluate(() => document.querySelectorAll('.check.done').length), 0);
  await a.reload(); assert.equal(await a.inputValue('#my-name'), '<img src=x onerror=boom()>');
  await done(a); await done(b);
});

test('memory: two tabs agree, and damaged or blocked storage does no harm', opts, async () => {
  const a = await fresh(), b = await fresh({ context: a.context() });
  await a.evaluate(() => document.querySelectorAll('#check-wave li button')[Q.CHECKS.wave.right].click()); await b.waitForFunction(() => document.querySelector('#check-wave').classList.contains('done'), null, { timeout: 3000 });
  assert.deepEqual(b.errors, []); await done(a);
  for (const junk of ['not json', 'null', '[]', '{"done":null,"quiz":"7","size":99,"last":"nowhere","name":5,"motion":"x"}', '{"done":{"quanta":"yes","evil":1},"last":"constructor"}']) {
    const p = await fresh({ init: `localStorage.setItem('quantum.v1', ${JSON.stringify(junk)})` }); assert.equal(await p.textContent('#bar-progress'), 'My progress', junk); await done(p);
  }
  const p = await fresh({ init: () => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }) });
  await p.evaluate(() => document.querySelectorAll('#check-wave li button')[Q.CHECKS.wave.right].click()); assert.equal(await p.textContent('#bar-progress'), 'My progress 1/11'); await done(p);
});

test('search: finds chapters, words, years, experiments and pages, and takes you there', opts, async () => {
  const p = await fresh(), top = async q => { await p.fill('#search-q', q); return p.evaluate(() => { const b = document.querySelector('#search-list button'); return b ? [b.querySelector('small').textContent, b.querySelector('b').textContent].join(': ') : document.getElementById('search-n').textContent; }); };
  await p.keyboard.press('/'); assert.equal(await openNow(p), 'search'); assert.equal(await p.locator('#search-list li').count(), 11 + 1); assert.equal(await p.inputValue('#search-q'), '');
  for (const [q, want] of [['photon', 'Word: Photon'], ['1964', 'Year: 1964'], ['privacy', 'Page: Privacy'], ['TUNNELLING', 'Word: Tunnelling'], ['schrodinger', 'Section: Schrödinger\'s cat, the gentle version'], ['zinc', 'Experiment: Ultraviolet on zinc'], ['quiz', null], ['before breakfast', 'Chapter: Before breakfast'], ['gps', 'Everyday use: The map'], ['true false', 'Section: True or false']]) { const got = await top(q); want ? assert.equal(got, want, q) : assert.doesNotMatch(got, /undefined/); }
  assert.match(await top('zzzz'), /^Nothing found/); assert.match(await top('<b>'), /^Nothing found/);
  await top('light on zinc'); await p.fill('#search-q', 'zinc'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  assert.equal(await openNow(p), ''); assert.deepEqual(await p.evaluate(() => [document.querySelector('[name=ph-metal]:checked').value, T.say('ph-nm-o'), Math.abs(document.querySelector('#quanta .fig').getBoundingClientRect().top) < innerHeight / 2]), ['zinc', '260 nm, ultraviolet', true]);
  await p.keyboard.press('Control+k'); await p.fill('#search-q', '1995'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  assert.ok(await p.evaluate(() => { const li = [...document.querySelectorAll('#tl li')].find(l => /1995/.test(l.textContent)), r = li.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top < innerHeight && r.bottom > 0; }), 'the year is on screen');
  /* every result opens without trouble */
  const all = await p.evaluate(async () => { let n = 0; for (const q of ['a', 'e', 'quantum', 'light', 'electron', 'wave', 'one', '19']) { Q.open('search'); const i = document.getElementById('search-q'); i.value = q; i.dispatchEvent(new Event('input')); const m = document.querySelectorAll('#search-list button').length; for (let k = 0; k < m; k++) { Q.open('search'); i.value = q; i.dispatchEvent(new Event('input')); document.querySelectorAll('#search-list button')[k].click(); n++; await new Promise(r => setTimeout(r, 0)); document.querySelectorAll('dialog[open]').forEach(d => d.close()); } } return n; });
  assert.ok(all > 100); await done(p);
});

test('settings: text size, motion, maths and shortcuts all apply and are remembered', opts, async () => {
  const p = await fresh(), state = () => p.evaluate(() => ({ px: parseFloat(getComputedStyle(document.querySelector('.idea')).fontSize), maths: [...document.querySelectorAll('.ch details')].map(d => +d.open).join(''), motion: !Q.paused, bar: document.getElementById('motion').textContent }));
  await p.evaluate(() => Q.motion(true)); const a = await state(); await p.locator('.foot [data-open=settings]').click(); assert.equal(await openNow(p), 'settings');
  await p.locator('label:has([name=set-size][value="2"])').click(); await p.locator('#set-maths').click(); await p.locator('#set-motion').click(); const b = await state();
  assert.ok(b.px > a.px * 1.1); assert.match(b.maths, /^1+$/); assert.match(a.maths, /^0+$/); assert.deepEqual([a.motion, a.bar, b.motion, b.bar], [true, 'Pause motion', false, 'Play motion']);
  await p.locator('#set-keys').click(); await p.keyboard.press('Escape'); await p.keyboard.press('/'); assert.equal(await openNow(p), '', 'shortcuts are off'); await p.keyboard.press('Control+k'); assert.equal(await openNow(p), 'search'); await p.keyboard.press('Escape');
  await p.reload(); assert.deepEqual(await state(), b); assert.deepEqual(await p.evaluate(() => [document.querySelector('[name=set-size]:checked').value, document.getElementById('set-maths').checked, document.getElementById('set-motion').checked, document.getElementById('set-keys').checked]), ['2', true, false, false]);
  await p.evaluate(() => document.getElementById('motion').click()); assert.equal(await p.evaluate(() => document.getElementById('set-motion').checked), true);
  await done(p);
});

test('shortcuts: n, p, m and ? work, but never while typing', opts, async () => {
  const p = await fresh({ at: '#computing' }), here = () => p.evaluate(() => [...document.querySelectorAll('[data-name],[data-minor]')].filter(s => s.getBoundingClientRect().top <= 60).at(-1).id);
  await p.waitForTimeout(200); const path = [await here()]; for (const k of 'nnnnnppppp') { await p.keyboard.press(k); await p.waitForTimeout(60); path.push(await here()); }
  assert.deepEqual(path, ['computing', 'unknown', 'quiz', 'timeline', 'words', 'words', 'timeline', 'quiz', 'unknown', 'computing', 'entanglement']);
  const was = await p.evaluate(() => Q.paused); await p.keyboard.press('m'); assert.equal(await p.evaluate(() => Q.paused), !was); await p.keyboard.press('m');
  await p.keyboard.press('?'); assert.equal(await openNow(p), 'info'); assert.match(await p.textContent('#info-body'), /Keyboard shortcuts/); await p.keyboard.press('Escape');
  await p.click('#bar-progress'); await p.fill('#my-name', ''); await p.type('#my-name', 'n/m?p'); assert.equal(await p.inputValue('#my-name'), 'n/m?p'); assert.equal(await openNow(p), 'progress'); await done(p);
});

test('panels: one at a time, Esc, Close and clicking outside all shut them, and focus goes back', opts, async () => {
  const p = await fresh();
  for (const how of ['Escape', 'button', 'outside']) {
    await p.click('.bar [data-open=search]'); assert.equal(await openNow(p), 'search');
    how === 'Escape' ? await p.keyboard.press('Escape') : how === 'button' ? await p.click('#search [data-close]') : await p.mouse.click(40, 400);
    assert.equal(await openNow(p), '', how); assert.equal(await p.evaluate(() => document.activeElement.dataset.open), 'search', how);
  }
  await p.click('#open-index'); await p.click('#index [data-open=progress]'); assert.equal(await openNow(p), 'progress'); await p.click('#progress .mine-list li:nth-child(4) a'); await p.waitForTimeout(150); assert.equal(await openNow(p), '');
  assert.ok(await p.evaluate(() => Math.abs(document.getElementById('check-wave').getBoundingClientRect().top) < 120), 'an unlit line leads to its question');
  await p.click('#open-index'); await p.click('#index-list a[href="#tunnelling"]'); await p.waitForTimeout(150); assert.equal(await openNow(p), ''); assert.ok(await p.evaluate(() => Math.abs(document.getElementById('tunnelling').getBoundingClientRect().top - 46) < 4)); await done(p);
});

test('pages: every footer page opens by click and by address, and closing tidies up', opts, async () => {
  const p = await fresh({ at: '' });
  for (const id of ['about', 'contact', 'privacy', 'terms', 'accessibility', 'credits', 'shortcuts']) {
    await p.locator(`.foot a[href="#${id}"]`).click(); assert.equal(await openNow(p), 'info'); assert.equal(await p.evaluate(() => location.hash), '#' + id); assert.ok(await p.locator(`#info-body #${id} h2`).isVisible());
    await p.click('#info [data-close]'); await p.waitForTimeout(30); assert.equal(await p.evaluate(() => location.hash + document.getElementById('info-body').childElementCount + document.getElementById('pages').childElementCount), '07', id);
  }
  await p.evaluate(() => { location.hash = 'terms'; }); await p.waitForTimeout(100); assert.equal(await openNow(p), 'info'); await done(p);
  const q = await fresh({ at: '#privacy' }); assert.equal(await openNow(q), 'info'); assert.match(await q.textContent('#info-body h2'), /Privacy/); await done(q);
});

test('footer: the owner, the year and every link', opts, async () => {
  const p = await fresh(), f = await p.evaluate(() => ({ end: document.querySelector('.foot-end p').textContent, bad: [...document.querySelectorAll('.foot a')].filter(a => a.getAttribute('href')[0] === '#' ? !document.getElementById(a.hash.slice(1)) : a.protocol !== 'https:').map(a => a.href), chapters: document.querySelectorAll('.foot .two a').length, last: document.querySelector('.foot').getBoundingClientRect().bottom + scrollY >= document.documentElement.scrollHeight - 1 }));
  assert.equal(f.end, `© ${Math.max(2026, new Date().getFullYear())} Vijendra Mane. All rights reserved.`); assert.deepEqual([f.bad, f.chapters, f.last], [[], 11, true]);
  await p.locator('.foot .btn[href="#top"]').click(); await p.waitForTimeout(150); assert.equal(await p.evaluate(() => scrollY), 0); await done(p);
});

test('carrying on: a returning reader gets a link to the last chapter', opts, async () => {
  const p = await fresh({ at: '' }); assert.equal(await p.locator('#resume').isVisible(), false);
  await p.evaluate(() => document.getElementById('exclusion').scrollIntoView()); await p.waitForFunction(() => Q.saved.last === 'exclusion', null, { timeout: 5000 }); await p.goto(site.url);
  assert.equal(await p.textContent('#resume'), 'Carry on: No two share a seat'); await p.click('#resume');
    /* a smooth scroll, so wait until it has arrived and stayed */
    await p.waitForFunction(() => { const y = document.getElementById('exclusion').getBoundingClientRect().top, same = window.__y === y; window.__y = y; return same && Math.abs(y - 46) < 4; }, null, { polling: 150, timeout: 8000 }); await done(p);
});

test('sharing: uses the device’s own sheet, else copies the address, else shows it', opts, async () => {
  const run = async init => { const p = await fresh({ init }); await p.locator('#share').click(); await p.waitForTimeout(60); const r = [await p.textContent('#share'), await p.evaluate(() => window.__got)]; await done(p); return r; };
  assert.deepEqual(await run(() => { navigator.share = async d => { window.__got = d.url; }; }), ['Share this site', site.url]);
  assert.deepEqual(await run(() => { Object.defineProperty(navigator, 'share', { value: undefined }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.__got = t; } } }); }), ['Link copied', site.url]);
  assert.equal((await run(() => { Object.defineProperty(navigator, 'share', { value: undefined }); Object.defineProperty(navigator, 'clipboard', { value: undefined }); Document.prototype.execCommand = () => false; }))[0], site.url);
});

test('reading aloud: every sentence in order, highlighted, and it can be stopped', opts, async () => {
  const fake = voices => `window.__said = []; const L = new EventTarget(); let cur = null; Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => ${JSON.stringify(voices)}, speak(u) { __said.push(u.text); cur = u; }, cancel() { cur = null; }, addEventListener: L.addEventListener.bind(L) } }); window.__end = () => { const u = cur; cur = null; u && u.onend(); }; window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };`;
  const none = await fresh({ init: fake([]) }); assert.equal(await none.locator('.listen').count(), 0); await done(none);
  const p = await fresh({ init: fake([{ lang: 'de-DE', localService: true }, { lang: 'en-GB', localService: true }]) }); assert.equal(await p.locator('.listen').count(), 11);
  const r = await p.evaluate(() => { const ch = document.getElementById('atoms'), b = ch.querySelector('.listen'), lit = []; b.click(); const on = b.textContent; let i = 0; while (b.textContent !== 'Listen' && i++ < 200) { lit.push(document.querySelectorAll('.reading').length); __end(); } const want = [...ch.querySelectorAll('.head h2, .idea, .prose p')].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' '), said = __said.join(' '); __said.length = 0; b.click(); const c = document.querySelector('#slits .listen'); c.click(); const moved = [b.textContent, c.textContent, document.querySelector('.reading').closest('.ch').id]; c.click(); return { on, lit: [...new Set(lit)], same: said === want, n: i, moved, off: [c.textContent, document.querySelectorAll('.reading').length] }; });
  assert.equal(r.on, 'Stop reading'); assert.deepEqual(r.lit, [1]); assert.ok(r.same, 'words were skipped'); assert.ok(r.n > 10); assert.deepEqual(r.moved, ['Listen', 'Stop reading', 'slits']); assert.deepEqual(r.off, ['Listen', 0]); await done(p);
});
});
