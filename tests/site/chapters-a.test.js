/* Does each simulation do what the text beside it says? First half: the opening to superposition. */
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { available, start } = require('./open.js'), Phys = require('../../js/physics.js');
const opts = { skip: !available && 'Playwright is not installed' };
let site, page;
before(async () => { if (available) { site = await start(); page = await site.open({ still: true }); } });
after(async () => { if (site) { assert.deepEqual(page.errors, []); await site.stop(); } });

test('opening: measuring finds the electron somewhere new each time, and the count adds up', opts, async () => {
  const said = await page.evaluate(() => { const out = []; for (const id of ['hero-one', 'hero-one', 'hero-one', 'hero-many']) { T.click(id); out.push(T.say('hero-say')); } return out; });
  const r = said.slice(0, 3).map(s => +/([\d.]+) nm from the centre/.exec(s)[1]);
  assert.equal(new Set(said).size, 4);
  for (const v of r) assert.ok(v > 0 && v < 3, `${v} nm is not inside the atom`);
  assert.match(said[2], /3 measurements/); assert.match(said[3], /^503 measurements/);
});

test('zoom: sizes only shrink, and all seven objects and the empty gap appear in order', opts, async () => {
  const seen = await page.evaluate(() => {
    const box = document.getElementById('scale'), out = [];
    for (let i = 0; i <= 120; i++) { scrollTo(0, box.offsetTop + (box.offsetHeight - innerHeight) * i / 120); T.draw('c-zoom'); out.push([T.say('zoom-size'), T.say('zoom-what')]); }
    return out;
  });
  const unit = { mm: 1e-3, 'µm': 1e-6, nm: 1e-9, pm: 1e-12, fm: 1e-15 }, m = seen.map(([s]) => { const [v, u] = s.split(' '); return v * unit[u]; });
  assert.ok(Math.abs(m[0] - 1e-3) < 1e-4, seen[0][0]); assert.ok(m.at(-1) < 2e-15, seen.at(-1)[0]);
  m.forEach((v, i) => i && assert.ok(v <= m[i - 1] * 1.0001, `${seen[i - 1][0]} then ${seen[i][0]}`));
  const order = seen.map(s => s[1]).filter((s, i, a) => s !== a[i - 1]);
  assert.deepEqual(order.map(s => /sand|hair|blood|virus|DNA|One atom|Still inside|proton/i.exec(s)?.[0].toLowerCase()), ['sand', 'hair', 'blood', 'virus', 'dna', 'one atom', 'still inside', 'proton']);
});

test('photoelectric effect: electrons leave exactly when one photon carries enough, at any brightness', opts, async () => {
  const rows = await page.evaluate(() => {
    const s = T.sim('c-photo'), out = []; T.draw('c-photo');
    for (const [metal, W] of [['sodium', 2.3], ['calcium', 2.87], ['zinc', 4.3]]) for (let nm = 250; nm <= 750; nm += 50) for (const lum of [5, 100]) {
      T.pick('ph-metal', metal); T.set('ph-nm', nm); T.set('ph-lum', lum); s.resize();
      let flew = false; for (let k = 0; k < 70 && !flew; k++) flew = T.run('c-photo', 0.15, 1 / 30).includes('electron');
      out.push({ metal, nm, lum, flew, should: 1239.84 / nm > W, say: T.say('ph-say'), e: T.say('ph-e') });
    }
    return out;
  });
  for (const r of rows) {
    assert.equal(r.flew, r.should, JSON.stringify(r));
    assert.equal(!/No electrons leave/.test(r.say), r.should, JSON.stringify(r));
    assert.ok(Math.abs(parseFloat(r.e) - 1239.84 / r.nm) < 0.006, JSON.stringify(r));
  }
});

test('atoms: every jump between levels gives the right photon, and a new press replaces the old one', opts, async () => {
  const jumps = await page.evaluate(() => {
    const b = n => document.querySelector(`[data-level="${n}"]`), out = []; T.draw('c-atom');
    for (let f = 1; f <= 6; f++) for (let t = 1; t <= 6; t++) if (f !== t) { b(f).click(); T.run('c-atom', 3); b(t).click(); T.run('c-atom', 3); out.push([f, t, T.say('at-say'), b(t).getAttribute('aria-pressed')]); }
    return out;
  });
  for (const [f, t, say, on] of jumps) {
    const nm = 1 / (1.09678e7 * Math.abs(1 / t ** 2 - 1 / f ** 2)) * 1e9;
    assert.equal(on, 'true'); assert.match(say, f > t ? /^Fell/ : /^Climbed/);
    assert.ok(Math.abs(+/(\d+) nm/.exec(say)[1] - nm) < 0.6 + nm * 0.001, `${say} (expected ${nm.toFixed(0)})`);
    if (f > t) assert.equal(/ultraviolet/.test(say) ? 'uv' : /infrared/.test(say) ? 'ir' : 'seen', nm < 380 ? 'uv' : nm > 750 ? 'ir' : 'seen', say);
  }
  const quick = await page.evaluate(() => { const b = n => document.querySelector(`[data-level="${n}"]`); for (const n of [5, 3, 6, 4]) b(n).click(); T.run('c-atom', 1.2); const a = b(4).getAttribute('aria-pressed'); T.run('c-atom', 4); b(4).click(); const again = T.say('at-say'); T.click('at-zap'); T.run('c-atom', 6); return [a, again, b(1).getAttribute('aria-pressed')]; });
  assert.deepEqual(quick, ['true', 'The electron is already on level 4.', 'true']);
  const names = await page.evaluate(() => ['H', 'He', 'Ne', 'Na', 'Hg'].map(e => { T.pick('at-el', e); return T.draw('c-atom').find(t => /comparison|lab/.test(t)); }));
  assert.deepEqual(names.map(n => n.split(',')[0]), ['Hydrogen', 'Helium', 'Neon', 'Sodium', 'Mercury']);
});

test('double slit: stripes when unwatched, none when watched, closer stripes for wider gaps', opts, async () => {
  const get = (watch, d) => page.evaluate(async ([watch, d]) => {
    T.draw('c-slit'); T.pick('sl-rate', 700); T.set('sl-d', d); T.set('sl-watch', watch); T.click('sl-clear'); __plate = []; T.run('c-slit', 11);
    const bins = Array(48).fill(0); for (const [, y] of __plate) bins[Math.min(47, y * 48 | 0)]++;
    const n = __plate.length; await new Promise(r => setTimeout(r, 720)); T.run('c-slit', 0.1);      /* the caption updates at most every 0.7 s */
    return { n, bins, say: T.say('sl-say') };
  }, [watch, d]);
  /* chi-square per bin: about 1 when the dots follow the prediction, whatever the counting noise */
  const misfit = (bins, o) => {
    const f = Phys.slitIntensity(o), t = bins.map((_, i) => { let s = 0; for (let k = 0; k < 20; k++) s += f((i + (k + 0.5) / 20) / 24 - 1); return s; });
    const n = bins.reduce((x, y) => x + y), m = t.reduce((x, y) => x + y);
    return bins.reduce((s, v, i) => s + (v - t[i] / m * n) ** 2 / (t[i] / m * n), 0) / (bins.length - 1);
  };
  const geo = await page.evaluate(() => { const G = T.sim('c-slit').geo(); return (G.scr - G.bar) / G.unit; });
  const peaks = b => { const s = b.map((v, i) => (b[i - 1] || 0) + 2 * v + (b[i + 1] || 0)), top = Math.max(...s); let n = 0, up = true, ref = 0; for (const v of [...s, 0]) { if (up) { ref = Math.max(ref, v); if (v < ref - top * 0.12) { n++; up = false; ref = v; } } else { ref = Math.min(ref, v); if (v > ref + top * 0.12) { up = true; ref = v; } } } return n; };
  const free = await get(false, 0.5), seen = await get(true, 0.5), wide = await get(false, 0.78), o = { a: 0.1, lambda: 0.088, D: geo };
  for (const r of [free, seen, wide]) assert.ok(r.n > 5000, `${r.n} dots`);
  const fits = [misfit(free.bins, { ...o, d: 0.5, watched: false }), misfit(seen.bins, { ...o, d: 0.5, watched: true }), misfit(wide.bins, { ...o, d: 0.78, watched: false })];
  for (const v of fits) assert.ok(v < 2.6, `misfit ${fits}`);
  assert.ok(misfit(seen.bins, { ...o, d: 0.5, watched: false }) > 10, 'the watched dots still follow the striped pattern');
  assert.ok(peaks(free.bins) >= 5, `${peaks(free.bins)} stripes`); assert.ok(peaks(seen.bins) <= 2, `${peaks(seen.bins)} humps while watched`); assert.ok(peaks(wide.bins) > peaks(free.bins), `${peaks(wide.bins)} vs ${peaks(free.bins)}`);
  assert.match(free.say, /^Not watched: stripes/); assert.match(seen.say, /^Watched: .*No stripes/);
});

test('double slit: a cleared screen stays clear when the window changes size', opts, async () => {
  const n = await page.evaluate(() => { const s = T.sim('c-slit'); T.click('sl-clear'); s.until = 0; __plate = []; s.resize(); return [__plate.length, T.say('sl-say')]; });
  assert.deepEqual(n, [0, 'Screen cleared.']);
  const slow = await page.evaluate(() => { T.pick('sl-rate', 4); __plate = []; const n = []; for (let i = 0; i < 6; i++) { T.run('c-slit', 1); n.push(__plate.length); } return n; });
  assert.ok(slow.at(-1) >= 1 && slow.at(-1) <= 8, `one by one gave ${slow}`);
});

test('particle in a box: humps, empty places and the energy ladder match the level', opts, async () => {
  const rows = await page.evaluate(() => { const out = []; for (let n = 1; n <= 7; n++) for (const mode of ['wave', 'prob', 'mix']) { T.set('bx-mix', mode === 'mix'); T.pick('bx-show', mode === 'wave' ? 'wave' : 'prob'); T.set('bx-n', n); T.sim('c-box').seed(); out.push([n, mode, T.say('bx-say'), T.say('bx-n-o'), T.run('c-box', 0.5).filter(t => /never/.test(t)).length]); } return out; });
  for (const [n, mode, say, label, never] of rows) {
    if (mode === 'wave') assert.match(say, new RegExp(`^${n} humps? fits?`));
    if (mode === 'prob') { assert.match(say, n === 1 ? /^Most likely in the middle/ : new RegExp(`^${n} places to find it, and ${n - 1} spots?`)); assert.equal(never, n === 1 ? 0 : 1); }
    if (mode === 'mix') { assert.equal(label, `${n} and ${n + 1}`); assert.match(say, /blend of two levels/); } else assert.equal(label, String(n));
  }
});

test('orbitals: all ten draw, all look different, and turning or cutting changes the picture', opts, async () => {
  const shots = await page.evaluate(() => {
    const s = T.sim('c-orb'), el = s.el; el.style.cssText = 'width:180px;height:150px'; s.size();      /* small, because a test machine draws this without a graphics card */
    const k = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); k.canvas.width = 64; k.canvas.height = 48;
    T.draw('c-orb');
    const look = () => { for (let i = 0; i < 3; i++) { s.dirty = true; s.on = true; s.frame(0); } k.clearRect(0, 0, 64, 48); k.drawImage(el, 0, 0, 64, 48); return [...k.getImageData(0, 0, 64, 48).data].filter((_, i) => i % 4 === 3); };
    const btns = [...document.querySelectorAll('#ob-pick button')], out = btns.map(b => { b.click(); s.until = 0; return { name: b.textContent, on: b.getAttribute('aria-pressed'), say: T.say('ob-say'), px: look() }; });
    btns[2].click(); s.until = 0; const a = look(); el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true })); for (let i = 0; i < 4; i++) el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true })); const b = look(); T.set('ob-cut', true); s.until = 0; const c = look(); T.set('ob-cut', false);
    return { out, a, b, c };
  });
  const diff = (p, q) => p.reduce((s, v, i) => s + Math.abs(v - q[i]), 0) / p.length;
  assert.equal(shots.out.length, 10); assert.equal(new Set(shots.out.map(o => o.say)).size, 10);
  for (const o of shots.out) { assert.equal(o.on, 'true'); assert.ok(o.px.filter(v => v > 40).length > 60, `${o.name} looks blank`); }
  shots.out.forEach((o, i) => shots.out.slice(0, i).forEach(q => assert.ok(diff(o.px, q.px) > 0.8, `${o.name} looks like ${q.name}`)));
  assert.ok(diff(shots.a, shots.b) > 1, 'arrow keys did not turn it'); assert.ok(diff(shots.b, shots.c) > 0.5, 'cutting it open changed nothing');
});

test('the cat: always one plain answer, both answers turn up, and the tally is right', opts, async () => {
  const r = await page.evaluate(() => {
    const out = [], svg = document.getElementById('cat'), op = k => getComputedStyle(svg.querySelector(k)).opacity;
    svg.insertAdjacentHTML('beforeend', '<style>#cat *{transition:none!important;animation:none!important}</style>');
    for (let i = 0; i < 40; i++) { T.click('cat-open'); out.push([T.say('cat-say'), op('.cat-a'), op('.cat-b'), svg.classList.contains('open')]); T.click('cat-open'); }
    const shut = [T.say('cat-say'), svg.classList.contains('open')]; T.click('cat-ten'); return { out, shut, ten: T.say('cat-say') };
  });
  let awake = 0, asleep = 0;
  for (const [say, a, b, open] of r.out) { const up = say.startsWith('Awake'); up ? awake++ : asleep++; assert.ok(open); assert.deepEqual([a, b], up ? ['1', '0'] : ['0', '1']); assert.match(say, new RegExp(`${awake} awake, ${asleep} asleep`)); }
  assert.ok(awake && asleep); assert.deepEqual(r.shut, ['Box closed. On paper, the cat is awake and asleep.', false]);
  const [, x, y] = /(\d+) awake, (\d+) asleep/.exec(r.ten); assert.equal(+x + +y, 140);
});

test('the qubit: repeat readings always agree, even when pressed quickly', opts, async () => {
  const r = await page.evaluate(() => {
    const read = () => { T.click('bl-meas'); return +/You read (\d)/.exec(T.say('bl-say'))[1]; }, aim = d => document.querySelector(`[data-bl="${d},0"]`).click(), out = { pairs: [], zero: [], one: [], odds: [] };
    T.draw('c-bloch');
    for (let i = 0; i < 60; i++) { aim(90); T.run('c-bloch', 1); const a = read(), b = read(); T.run('c-bloch', 0.05); const c = read(); T.run('c-bloch', 1.5); out.pairs.push([a, b, c, read()]); }
    for (let i = 0; i < 12; i++) { aim(0); out.zero.push(read()); aim(180); out.one.push(read()); }
    for (const d of [0, 90, 180]) { aim(d); out.odds.push([T.say('bl-p0'), T.say('bl-p1')]); T.click('bl-many'); out.odds.push(T.say('bl-say')); }
    return out;
  });
  for (const p of r.pairs) assert.equal(new Set(p).size, 1, `readings ${p}`);
  const ones = r.pairs.filter(p => p[0]).length; assert.ok(ones > 12 && ones < 48, `${ones} ones in 60`);
  assert.ok(r.zero.every(v => v === 0) && r.one.every(v => v === 1));
  assert.deepEqual([r.odds[0], r.odds[2], r.odds[4]], [['0: 100%', '1: 0%'], ['0: 50%', '1: 50%'], ['0: 0%', '1: 100%']]);
  assert.match(r.odds[1], /Read 0 100 times and 1 0 times/); assert.match(r.odds[5], /Read 0 0 times and 1 100 times/);
  const [, z, o] = /Read 0 (\d+) times and 1 (\d+) times/.exec(r.odds[3]); assert.equal(+z + +o, 100); assert.ok(z > 25 && z < 75);
});

test('the qubit: dragging and arrow keys move the arrow', opts, async () => {
  await page.evaluate(() => { document.querySelector('[data-bl="90,0"]').click(); document.getElementById('c-bloch').scrollIntoView({ block: 'center' }); T.run('c-bloch', 1.5); T.sim('c-bloch').until = 0; });
  const b = await page.locator('#c-bloch').boundingBox(), odds = () => page.evaluate(() => parseInt(T.say('bl-p0').slice(3)));
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 - b.width * 0.34, { steps: 4 }); await page.mouse.up();
  const top = await odds(); assert.ok(top > 90, `${top}% at the top`);
  await page.locator('#c-bloch').focus(); for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowDown');
  assert.equal(await odds(), 0);
});
