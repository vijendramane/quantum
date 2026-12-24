/* Does each simulation do what the text beside it says? Second half: uncertainty to the glossary. */
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { available, start } = require('./open.js'), Phys = require('../../js/physics.js');
const opts = { skip: !available && 'Playwright is not installed' };
let site, page;
before(async () => { if (available) { site = await start(); page = await site.open({ still: true, at: '#uncertainty' }); } });
after(async () => { if (site) { assert.deepEqual(page.errors, []); await site.stop(); } });

test('uncertainty: the words follow the slider, and the sound is a click or a 440 Hz note', opts, async () => {
  const r = await page.evaluate(() => {
    const made = [], create = AudioContext.prototype.createBuffer; let played = 0; const go = AudioBufferSourceNode.prototype.start;
    AudioContext.prototype.createBuffer = function (...a) { const b = create.apply(this, a); made.push(b); return b; };
    AudioBufferSourceNode.prototype.start = function (...a) { played++; return go.apply(this, a); };
    const out = [8, 42, 95].map(v => {
      T.set('un-s', v); T.run('c-unc', 0.2); const before = T.say('un-say'), word = T.say('un-s-o'); T.click('un-hear'); const b = made.at(-1), d = b.getChannelData(0), top = d.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
      let first = d.findIndex(x => Math.abs(x) > top / 2), last = d.length - 1; while (Math.abs(d[last]) < top / 2) last--;
      let cross = 0; for (let i = first + 1; i <= last; i++) if (d[i - 1] < 0 !== d[i] < 0) cross++;
      const heard = T.say('un-say'); T.click('un-go'); return { v, before, word, heard, loud: (last - first) / b.sampleRate, hz: cross / 2 / ((last - first) / b.sampleRate), go: T.say('un-say') };
    });
    return { out, played };
  });
  const [note, mid, click] = r.out; assert.equal(r.played, 3);
  assert.match(note.before, /how fast it is going/); assert.match(click.before, /where it is/); assert.match(mid.before, /A bit of both/);
  assert.match(note.heard, /clear note/); assert.match(click.heard, /^A click/); assert.match(note.go, /hardly spreads/); assert.match(click.go, /bursts apart/);
  assert.ok(note.loud > 0.4 && click.loud < 0.01, `${note.loud} s and ${click.loud} s`); assert.ok(Math.abs(note.hz - 440) < 6, `${note.hz} Hz`);
});

test('tunnelling: the wave on screen gives the odds the caption promises', opts, async () => {
  const pc = s => s.startsWith('<') ? 0 : parseFloat(s) / 100;
  for (const [V, w] of [[6, 0.06], [7, 0.15], [8, 0.1], [9, 0.2], [10, 0.45], [12, 0.5]]) {
    const { t, say, v, k } = await page.evaluate(([V, w]) => { T.set('tu-v', V); T.set('tu-w', w); const t = T.run('c-tun', 5.2, 1 / 30); return { t, say: T.say('tu-say'), v: T.say('tu-v-o'), k: T.say('tu-w-o') }; }, [V, w]);
    const i = t.indexOf('got through'), through = pc(t[i - 1]), back = pc(t[t.indexOf('bounced back') - 1]);
    const said = /About (\d+) in 100/.test(say) ? RegExp.$1 / 100 : 1 / +/About 1 in ([\d,]+)/.exec(say)[1].replace(',', '');
    assert.ok(i > 0, `nothing written at ${V}, ${w}: ${t}`); assert.equal(v, V.toFixed(1) + ' eV'); assert.equal(k, w.toFixed(2) + ' nm');
    assert.ok(Math.abs(through - said) < 0.02 + said * 0.12, `${V} eV, ${w} nm: drew ${through}, said ${said}`); assert.ok(Math.abs(through + back - 1) < 0.011);
  }
});

test('seats: the right electrons in the right places for all 36 elements', opts, async () => {
  const rows = await page.evaluate(() => { T.draw('c-pauli'); return [...document.querySelectorAll('#pt button')].map((b, i) => { b.click(); const t = T.run('c-pauli', 0.1); return { z: i + 1, name: b.getAttribute('aria-label').split(', ')[1], on: b.getAttribute('aria-pressed'), out: T.say('pa-z-o'), say: T.say('pa-say'), cfg: t.at(-1), title: t.at(-2) }; }); });
  assert.equal(rows.length, 36);
  const sup = '⁰¹²³⁴⁵⁶⁷⁸⁹', num = s => +[...s].map(c => sup.indexOf(c)).join('');
  for (const r of rows) {
    assert.equal(r.on, 'true'); assert.equal(r.out, `${r.z}, ${r.name.toLowerCase()}`); assert.equal(r.title, r.name); assert.ok(r.say.startsWith(r.name));
    const c = Object.fromEntries(r.cfg.split(' ').map(p => [p.slice(0, 2), num(p.slice(2))])); assert.equal(Object.values(c).reduce((a, b) => a + b), r.z, r.cfg);
    const top = Math.max(...Object.keys(c).map(k => +k[0])), outer = (c[top + 's'] || 0) + (c[top + 'p'] || 0), m = /: (\d+) electrons in the outer/.exec(r.say); if (m) assert.equal(+m[1], outer, r.say);
  }
  const at = z => rows[z - 1]; assert.match(at(10).say, /every seat in the shell is taken/); assert.match(at(11).say, /one lonely electron/); assert.match(at(17).say, /one seat short/); assert.equal(at(24).cfg, '1s² 2s² 2p⁶ 3s² 3p⁶ 4s¹ 3d⁵'); assert.equal(at(29).cfg, '1s² 2s² 2p⁶ 3s² 3p⁶ 4s¹ 3d¹⁰');
  const off = await page.evaluate(() => { T.set('pa-off', true); const t = T.run('c-pauli', 0.5), s = T.say('pa-say'); T.set('pa-off', false); return [s, t.includes('No atoms'), T.say('pa-say')]; });
  assert.match(off[0], /^Rule off/); assert.ok(off[1]); assert.doesNotMatch(off[2], /Rule off/);
});

test('laser: nothing without power, no beam when weak, more power means more light, and a steady caption', opts, async () => {
  /* a new page: the beam is already there when the reader arrives, and warming up is quick */
  const p = await site.open({ still: true, gl: false, at: '#quiz' });
  const [say, ms, kept] = await p.evaluate(() => {
    const L = T.sim('c-laser'), warm = L.resize; let ms = 0;
    L.was = null; const t = performance.now(); warm.call(L); ms = performance.now() - t; T.run('c-laser', 1);
    const before = L.out; L.w *= 0.7; L.resize(); T.run('c-laser', 1); return [T.say('la-say'), ms, L.out > before * 0.4];
  });
  assert.match(say, /faint beam/); assert.ok(ms < 400, `warming up took ${ms} ms`); assert.ok(kept, 'the beam went out when the window changed size'); assert.deepEqual(p.errors, []); await p.context().close();
  const r = await page.evaluate(() => { T.draw('c-laser'); return [0, 10, 60, 100].map(p => {
    T.set('la-p', p); T.run('c-laser', 40, 1 / 30); let sum = 0; const said = new Set();
    for (let i = 0; i < 60; i++) { T.run('c-laser', 1, 1 / 30); sum += T.sim('c-laser').out / 60; said.add(T.say('la-say')); }
    return { said: [...said], sum, label: T.say('la-p-o') };
  }); });
  const want = [/^No power, no light/, /No beam yet/, /faint beam/, /This is laser light/];
  r.forEach((x, i) => { assert.equal(x.said.length, 1, `the caption flickers: ${x.said.join(' / ')}`); assert.match(x.said[0], want[i]); });
  assert.ok(r[0].sum < 0.5 && r[1].sum < 1.5, `${r.map(x => x.sum)}`); assert.ok(r[3].sum > r[2].sum * 1.4, `${r.map(x => x.sum)}`); assert.equal(r[3].label, '100%');
});

test('entanglement: fair coins on each side, and agreement follows the angle', opts, async () => {
  const angles = [[0, 0], [30, 30], [-90, 90], [0, 90], [0, 45], [0, 30], [-20, 40], [15, -10]];
  const rows = await page.evaluate(angles => { T.draw('c-ent'); return angles.map(([a, b]) => { T.set('en-a', a); T.set('en-b', b); const fresh = T.say('en-ta'); for (let i = 0; i < 8; i++) T.click('en-lots'); return { a, b, fresh, A: T.say('en-ta'), B: T.say('en-tb'), same: T.say('en-ts'), say: T.say('en-say') }; }); }, angles);
  for (const r of rows) {
    const want = Math.cos((r.a - r.b) * Math.PI / 180) ** 2 * 100; assert.equal(r.fresh, '–');
    for (const c of [r.A, r.B]) assert.ok(Math.abs(parseInt(c) - 50) <= 3, JSON.stringify(r)); assert.ok(Math.abs(parseInt(r.same) - want) <= 3, JSON.stringify(r));
    const m = /about (\d+)%/.exec(r.say); if (m) assert.ok(Math.abs(m[1] - want) < 1, r.say);
  }
  assert.equal(rows[1].same, '100%'); assert.equal(rows[3].same, '0%'); assert.match(rows[1].say, /always match/); assert.match(rows[3].say, /never match/); assert.match(rows[4].say, /nothing to do with/);
  const one = await page.evaluate(() => { T.set('en-a', 0); T.set('en-b', 0); let ok = true, n = 0; for (let i = 0; i < 80; i++) { const t = T.run('c-ent', 0.5).filter(s => /^(passed|blocked)$/.test(s)); if (t.length === 2) { n++; ok &&= t[0] === t[1]; } } return [ok, n, T.say('en-ts')]; });
  assert.deepEqual([one[0], one[2]], [true, '100%']); assert.ok(one[1] > 40);
});

test('the game: no plan stays above 75%, entangled pairs reach about 85%', opts, async () => {
  const r = await page.evaluate(() => { T.click('ga-reset'); const zero = T.say('ga-say'), blank = T.draw('c-game').find(t => /rounds/.test(t)); for (let i = 0; i < 20; i++) T.click('ga-run'); const t = T.run('c-game', 30); return { zero, blank, say: T.say('ga-say'), n: t.find(s => /rounds/.test(s)) }; });
  assert.match(r.zero, /^Two teams/); assert.equal(r.blank, 'rounds played: 0'); assert.equal(r.n, 'rounds played: 6000');
  const [, plan, pairs] = /best plan (\d+)%, entangled pairs (\d+)%/.exec(r.say); assert.ok(Math.abs(plan - 75) <= 2, r.say); assert.ok(Math.abs(pairs - 85) <= 2, r.say); assert.match(r.say, /After 6000 rounds/);
});

test('search: 47%, 91%, 96%, then worse, and looking stops everything', opts, async () => {
  const r = await page.evaluate(() => {
    T.draw('c-gro'); T.click('gr-reset'); const out = [T.say('gr-say')]; for (let i = 0; i < 4; i++) { T.click('gr-amp'); T.run('c-gro', 2); out.push(T.say('gr-say')); }
    let won = 0, early = 0; for (let i = 0; i < 80; i++) { T.click('gr-reset'); Q.apply('!gr-three'); T.run('c-gro', 6); if (i === 0) out.push(T.say('gr-say')); T.click('gr-look'); won += /^Found it/.test(T.say('gr-say')); T.click('gr-reset'); T.click('gr-look'); early += /^Found it/.test(T.say('gr-say')); }
    T.click('gr-reset'); Q.apply('!gr-three'); T.run('c-gro', 0.4); T.click('gr-look'); const cut = T.say('gr-say'); T.run('c-gro', 6); return { out, won, early, same: cut === T.say('gr-say'), cut };
  });
  assert.match(r.out[0], /6\.3% each/); assert.match(r.out[1], /47%/); assert.match(r.out[2], /91%/); assert.match(r.out[3], /96%.*moment to look/); assert.match(r.out[4], /Overshot\. Down to 58%/); assert.match(r.out[5], /96%/);
  assert.ok(r.won >= 68, `${r.won} of 80 after three steps`); assert.ok(r.early <= 16, `${r.early} of 80 straight away`); assert.ok(r.same, 'the search carried on after looking');
});

test('every "Try this" button does what it says', opts, async () => {
  const expect = {
    'Red light, full brightness': ['ph-say', /No electrons leave/], 'Blue light, barely on': ['ph-say', /Electrons fly out|crawl out/], 'Ultraviolet on zinc': ['ph-say', /Enough|Just enough/],
    'Drop from level 3 to 2': ['at-say', /Fell from level 3 to 2.*656 nm, red/], 'Drop from level 2 to 1': ['at-say', /Fell from level 2 to 1.*ultraviolet/], 'Line hydrogen up against neon': ['c-atom', /Neon, for comparison/],
    'Start slowly': ['sl-say', /Screen cleared|dots? so far/], 'Watch the slits': ['sl-say', /^Watched/], 'Move the slits apart': ['sl-say', /^Not watched: stripes/],
    'Look for the empty places': ['bx-say', /^3 places to find it, and 2 spots/], 'Mix two levels': ['bx-say', /blend of two levels/],
    'Pin it down hard, then listen': ['un-say', /^A click/], 'Let it spread, then listen': ['un-say', /^A clear note/], 'Pin it down and let go': ['un-say', /bursts apart/],
    'A thin, low wall': ['tu-say', /About [6-9]\d in 100/], 'A thick, high wall': ['tu-say', /About 1 in [\d,]{4,}/],
    'Fill up neon': ['pa-say', /^Neon: every seat/], 'Add one more': ['pa-say', /^Sodium: one lonely/], 'Switch the rule off': ['pa-say', /^Rule off/],
    'Same angle': ['en-ts', /^100%$/], 'Right angles': ['en-ts', /^0%$/], 'Halfway, 45° apart': ['en-ts', /^(4[5-9]|5[0-5])%$/],
    'Look straight away': ['gr-say', /The chance was 6%|only 6%/], 'Amplify three times': ['gr-say', /96%/]
  };
  const names = await page.evaluate(() => [...document.querySelectorAll('.try [data-set]')].map(b => b.textContent.trim())); assert.deepEqual([...names].sort(), Object.keys(expect).sort());
  for (const name of names) {
    const [where] = expect[name], got = await page.evaluate(async ([name, where]) => {
      const b = [...document.querySelectorAll('.try [data-set]')].find(b => b.textContent.trim() === name); b.click();
      const id = b.closest('.ch').querySelector('.fig canvas:not([aria-hidden])').id; T.run(id, 5); if (id === 'c-slit') { await new Promise(r => setTimeout(r, 720)); T.run(id, 0.3); }
      return where.startsWith('c-') ? T.draw(where).join(' | ') : T.say(where);
    }, [name, where]);
    assert.match(got, expect[name][1], name);
  }
});

test('the four stories, the timeline and the word bubbles work', opts, async () => {
  const drawn = await page.evaluate(() => [...document.querySelectorAll('[data-view]')].map(c => { const s = Q.sims.find(s => s.el === c), look = t => { s.on = true; if (!s.w) s.size(); s.t = t; s.dirty = true; s.frame(0); return c.toDataURL(); }; return new Set([0.4, 2, 3.4, 4.6].map(look)).size; }));
  assert.deepEqual(drawn, [4, 4, 4, 4]);
  const tl = await page.evaluate(async () => { const e = document.getElementById('tl'), P = document.getElementById('tl-prev'), N = document.getElementById('tl-next'), wait = () => new Promise(r => setTimeout(r, 500)), years = [...e.querySelectorAll('b')].map(b => +b.textContent); e.scrollIntoView(); const a = [P.disabled, N.disabled]; N.click(); await wait(); const mid = [e.scrollLeft > 100, P.disabled]; for (let i = 0; i < 12 && !N.disabled; i++) { N.click(); await wait(); } const end = N.disabled; P.click(); await wait(); return { years, a, mid, end, back: N.disabled }; });
  assert.deepEqual(tl.years, [...tl.years].sort((a, b) => a - b)); assert.deepEqual([tl.a, tl.mid, tl.end, tl.back], [[true, false], [true, false], true, false]);
  for (const b of await page.locator('.t').all()) {
    await b.scrollIntoViewIfNeeded(); if (!await b.isVisible()) await b.evaluate(e => { e.closest('details').open = true; });
    await b.click(); await page.waitForTimeout(60);
    const p = await page.evaluate(k => { const p = document.getElementById('pop'), r = p.getBoundingClientRect(); return { open: p.matches(':popover-open'), word: p.querySelector('b')?.textContent, want: document.querySelector('#w-' + k + ' dt').textContent, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; }, await b.getAttribute('data-t'));
    assert.ok(p.open && p.inside && p.word === p.want, JSON.stringify(p)); await page.keyboard.press('Escape');
  }
});

test('the quiz: all right scores 7, all wrong scores 0, and the best score is kept', opts, async () => {
  const play = right => page.evaluate(right => {
    const truth = [false, true, false, false, true, false, false], b = document.getElementById('quiz-box'), press = t => [...b.querySelectorAll('button')].find(x => x.textContent === t).click(), said = [];
    if (/Try again/.test(b.textContent)) press('Try again');
    truth.forEach((v, i) => { press(v === right ? 'True' : 'False'); said.push(b.querySelector('.verdict').textContent); press(i < 6 ? 'Next statement' : 'See your score'); });
    return { said, end: b.querySelector('.q').textContent, text: b.textContent, best: Q.saved.quiz };
  }, right);
  const good = await play(true); assert.ok(good.said.every(s => /^Right\./.test(s))); assert.equal(good.end, '7 out of 7.'); assert.equal(good.best, 7);
  const bad = await play(false); assert.ok(bad.said.every(s => /^Not quite\./.test(s))); assert.equal(bad.end, '0 out of 7.'); assert.match(bad.text, /best is still 7/); assert.equal(bad.best, 7);
});
