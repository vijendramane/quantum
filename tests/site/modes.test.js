/* The page under unusual conditions: small screens, no motion, no WebGL, no JavaScript, no network. */
const { describe, test, before, after } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { available, start, ROOT } = require('./open.js');
const opts = { skip: !available && 'Playwright is not installed' };
let site;
const done = async p => { assert.deepEqual(p.errors, []); await p.context().close(); };
before(async () => { if (available) site = await start(); });
after(async () => { if (site) await site.stop(); });

describe('modes', { concurrency: 3 }, () => {
for (const [w, h] of [[1440, 900], [390, 844]]) test(`every control can be pressed without an error at ${w} px wide`, opts, async () => {
  const p = await site.open({ w, h, gl: false });
  const r = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); let n = 0;
    for (const s of document.querySelectorAll('main > section')) {
      s.scrollIntoView(); await wait(40);
      for (const e of s.querySelectorAll('input[type=range]')) for (const v of [e.min, e.max, (+e.min + +e.max) / 2]) { T.set(e.id, v); await wait(4); n++; }
      for (const e of s.querySelectorAll('input[type=radio],input[type=checkbox]')) { e.click(); await wait(4); n++; }
      for (const e of [...s.querySelectorAll('button')]) { e.click(); await wait(4); n++; }
    }
    const ids = [...document.querySelectorAll('[id]')].map(e => e.id);
    return { n, dead: Q.sims.filter(s => Object.hasOwn(s, 'frame')).map(s => s.el.id), dup: ids.filter((x, i) => ids.indexOf(x) !== i), anchors: [...document.querySelectorAll('a[href^="#"]')].filter(a => !document.getElementById(a.hash.slice(1))).map(a => a.hash), unnamed: [...document.querySelectorAll('button,a,input')].filter(e => !e.hidden && !([...e.childNodes].some(n => n.textContent.trim() && (n.nodeType === 3 || n.checkVisibility({ visibilityProperty: true }))) || e.closest('dialog,details:not([open])') || e.ariaLabel || [...(e.labels || [])].some(l => l.textContent.trim()))).map(e => e.outerHTML.slice(0, 80)) };
  });
  assert.ok(r.n > 180, `${r.n} controls`); assert.deepEqual([r.dead, r.dup, r.anchors, r.unnamed], [[], [], [], []]); await done(p);
});

test('nothing sticks out sideways on any screen, even with extra large text', opts, async () => {
  const p = await site.open({ still: true, at: '#quiz', init: 'localStorage.setItem("quantum.v1", JSON.stringify({ done: { quanta: 1, wave: 1 }, last: "uncertainty", maths: true }))' }), bad = []; await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
  for (const size of [0, 2]) for (const w of [320, 360, 390, 600, 761, 901, 1024, 1181, 1440, 1920]) {
    await p.setViewportSize({ width: w, height: 800 });
    bad.push(...await p.evaluate(async ([size, w]) => {
      Q.save({ size }); await new Promise(r => setTimeout(r, 40)); const out = [], over = (root, lim, tag) => { for (const e of root.querySelectorAll('h1,h2,h3,h4,p,button,a,label,output,input,dt,dd,li,summary')) { if (e.closest('.tl,.wave,.zoom-list,.strip,.skip,.pop') || !e.checkVisibility()) continue; const r = e.getBoundingClientRect(); if (r.width && (r.right > lim + 1 || r.left < -1)) out.push(`${tag} ${w}/${size}: ${e.tagName} ${e.textContent.slice(0, 40)}`); } };
      if (document.documentElement.scrollWidth > w) out.push(`page ${w}/${size} is ${document.documentElement.scrollWidth} wide`); over(document.body, w, 'page');
      for (const id of ['index', 'search', 'progress', 'settings']) { id === 'index' ? T.click('open-index') : Q.open(id); const d = document.getElementById(id); if (d.scrollWidth > d.clientWidth + 1) out.push(`${id} ${w}/${size} scrolls sideways`); over(d, w, id); d.close(); }
      const bar = [...document.querySelectorAll('.bar > *')].filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect()); bar.forEach((r, i) => { if (i && r.left < bar[i - 1].right - 1) out.push(`bar overlaps at ${w}/${size}`); });
      return out;
    }, [size, w]));
  }
  assert.deepEqual(bad, []); await done(p);
});

test('text and background always contrast well, in every chapter and every panel', opts, async () => {
  const p = await site.open({ still: true, at: '#quiz' });
  const low = await p.evaluate(() => {
    const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }, out = [];
    for (const nm of ['780', '700', '656', '633', '589', '555', '532', '500', '486', '450', '405', '370', 'all']) { const e = document.createElement('div'); e.dataset.nm = nm; document.body.append(e); const s = getComputedStyle(e), c = k => Q.rgb(s.getPropertyValue('--' + k).trim());
      for (const [f, b, min] of [['ink', 'ground', 7], ['dim', 'ground', 4.5], ['light', 'ground', nm === '780' ? 3 : 4.5], ['on', 'light', 4.5], ['ground', 'ink', 7], ['on', 'hot', 4.5]]) { const v = ratio(c(f), c(b)); if (v < min) out.push(`${nm}: ${f} on ${b} is ${v.toFixed(2)}`); } e.remove(); }
    return out;
  });
  assert.deepEqual(low, []); await done(p);
});

test('fingers: controls are big enough to tap on a phone', opts, async () => {
  const p = await site.open({ w: 390, h: 844, hasTouch: true, still: true, at: '#quiz' });
  const small = await p.evaluate(() => { const out = [], look = r => { for (const e of r.querySelectorAll('button,a,input,summary')) { if (!e.checkVisibility() || e.closest('.strip,.skip,p,dd,.idea,.ptable') || (e.type && /radio|checkbox/.test(e.type))) continue; const b = e.getBoundingClientRect(); if (b.width && b.height < 43.5) out.push(`${e.tagName} ${e.textContent.trim().slice(0, 30)} ${b.height.toFixed(0)}px`); } }; look(document.body); for (const id of ['progress', 'settings', 'search']) { Q.open(id); look(document.getElementById(id)); } return [...new Set(out)]; });
  assert.deepEqual(small, []); await done(p);
});

test('reduced motion: starts still, with finished pictures, and the reader can turn motion on for good', opts, async () => {
  const p = await site.open({ reducedMotion: 'reduce', at: '#tunnelling' }); assert.deepEqual(await p.evaluate(() => [Q.paused, T.say('motion')]), [true, 'Play motion']);
  assert.ok((await p.evaluate(() => T.draw('c-tun'))).includes('got through')); await p.click('#motion'); await p.reload(); assert.equal(await p.evaluate(() => Q.paused), false); await done(p);
});

test('a direct link to a chapter arrives there at once', opts, async () => {
  for (const id of ['computing', 'exclusion', 'words']) { const p = await site.open({ at: '#' + id, gl: false }); await p.waitForTimeout(150); const y = await p.evaluate(id => document.getElementById(id).getBoundingClientRect().top, id); assert.ok(Math.abs(y - 46) < 4 || id === 'words' && y < 700, `${id} is at ${y}`); await done(p); }
});

test('paused: nothing moves by itself, yet pressing a control still plays its answer', opts, async () => {
  const p = await site.open({ at: '#tunnelling' }); await p.evaluate(() => { Q.motion(false); document.getElementById('c-tun').scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(400);
  const t = () => p.evaluate(() => T.sim('c-tun').t), a = await t(); await p.waitForTimeout(500); assert.equal(await t(), a); await p.locator('#tu-fire').click(); await p.waitForTimeout(500); assert.ok(await t() > a); await done(p);
});

test('without WebGL the electron clouds become dots and the slits still work', opts, async () => {
  const p = await site.open({ gl: false, still: true });
  const n = await p.evaluate(() => { const k = document.createElement('canvas').getContext('2d'); k.canvas.width = 80; k.canvas.height = 60; return ['c-hero', 'c-orb', 'c-slit'].map(id => { T.draw(id); k.clearRect(0, 0, 80, 60); k.drawImage(document.getElementById(id), 0, 0, 80, 60); return [...k.getImageData(0, 0, 80, 60).data].filter((v, i) => i % 4 === 3 && v > 8).length; }); });
  for (const v of n) assert.ok(v > 100, `${n}`); await done(p);
});

test('opened straight from a folder, everything loads and there is nothing broken to press', opts, async () => {
  const p = await site.open({ at: 'file://' + path.join(ROOT, 'index.html'), still: true }); assert.equal(await p.locator('#share').count(), 0);
  await p.evaluate(() => { document.querySelectorAll('#check-quanta li button')[1].click(); document.querySelector('.foot a[href="#about"]').click(); }); assert.ok(await p.locator('#info-body #about').isVisible()); p.errors = p.errors.filter(e => !/manifest|CORS/i.test(e)); await done(p);
});

test('without JavaScript all the text, the footer and the small print are there, and no dead buttons', opts, async () => {
  const p = await site.open({ javaScriptEnabled: false }), text = await p.locator('body').innerText();
  for (const s of ['Turn on JavaScript', 'Energy comes in lumps', 'Computing with waves of maybe', '© 2026 Vijendra Mane', 'This site collects nothing about you', 'Terms of use']) assert.ok(text.includes(s), s);
  const dead = []; for (const b of await p.locator('button').all()) if (await b.isVisible()) dead.push(await b.innerText()); assert.deepEqual(dead.filter(t => !/^[\w -]{1,22}$/.test(t) || /Search|progress|Menu|Settings|Measure|Listen|Later|Earlier/.test(t)), []); await done(p);
});

test('inside another page: no share button, and the card appears as a picture to save', opts, async () => {
  /* 'allow', because Playwright's own blocker throws inside a sandboxed frame; the site doesn't register one there */
  const c = await site.browser.newContext({ serviceWorkers: 'allow' }), q = await c.newPage(), errs = []; q.on('pageerror', e => errs.push(e.message));
  await q.goto(site.url + '404.html'); await q.evaluate(() => { document.body.innerHTML = '<iframe id="f" src="index.html#quiz" sandbox="allow-scripts" style="width:1200px;height:700px"></iframe>'; });
  const f = await (await q.waitForSelector('#f')).contentFrame(); await f.waitForFunction(() => window.Q && Q.open && Q.paintCard); assert.equal(await f.locator('#share').count(), 0);
  await f.evaluate(() => { Q.paused = true; document.querySelectorAll('#check-quanta li button')[1].click(); Q.open('progress'); document.getElementById('card-save').click(); }); assert.match(await f.textContent('#card-out'), /press and hold/); assert.ok(await f.evaluate(() => document.querySelector('#card-out img').src.length > 5000)); assert.deepEqual(errs, []); await c.close();
});

test('offline: after one visit the site opens with no network', opts, async () => {
  const { start } = require('./open.js'), own = await start(), c = await own.browser.newContext({ serviceWorkers: 'allow' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  try {
    await p.goto(own.url + '#quiz'); await p.evaluate(async () => { Q.paused = true; await navigator.serviceWorker.ready; }); await p.waitForFunction(async () => (await (await caches.open('quantum-v1')).keys()).length > 25);
    await c.setOffline(true); await p.reload(); assert.match(await p.title(), /Quantum/); assert.equal(await p.evaluate(() => Q.sims.length > 10 && document.fonts.check('16px Atkinson')), true); assert.deepEqual(errs, []);
    await p.goto(own.url + '?from=elsewhere'); assert.match(await p.title(), /Quantum physics/);
  } finally { await c.close(); await own.stop(); }
});

test('printing leaves the words and drops the controls', opts, async () => {
  const p = await site.open({ still: true, at: '#quiz' }); await p.emulateMedia({ media: 'print' });
  const r = await p.evaluate(() => { const v = s => [...document.querySelectorAll(s)].some(e => e.checkVisibility()); return { gone: ['.bar', '.fig canvas', '.try', '.check', '.foot-grid', '#quiz', '.listen'].filter(v), kept: ['.ch h2', '.idea', '.prose p', '.gloss dd', '.foot-end p'].filter(s => !v(s)) }; }); assert.deepEqual(r, { gone: [], kept: [] }); await done(p);
});

test('the error page leads home', opts, async () => {
  const c = await site.browser.newContext(), p = await c.newPage(); await p.goto(site.url + '404.html'); assert.match(await p.textContent('h1'), /Not found/); await p.click('#home'); assert.match(await p.title(), /^Quantum physics, live$/); await c.close();
});
});

test('on a computer with no graphics card the opening still moves and its buttons answer', opts, async () => {
  const p = await site.open({});
  await p.waitForTimeout(1500);
  const frame = await p.evaluate(() => new Promise(done => {
    const d = []; let was = performance.now();
    const f = () => { const n = performance.now(); d.push(n - was); was = n; d.length < 25 ? requestAnimationFrame(f) : done(d.sort((a, b) => a - b)[12]); };
    requestAnimationFrame(f);
  }));
  assert.ok(frame < 200, `a frame takes ${Math.round(frame)} ms`);
  await p.click('#hero-one', { timeout: 4000 });
  assert.match(await p.textContent('#hero-say'), /^Found it/);
  assert.deepEqual(p.errors, []); await p.context().close();
});

test('the electron cloud gets lighter on slow machines, and only on slow machines', opts, async () => {
  const p = await site.open({ still: true, at: '#quiz' });
  const r = await p.evaluate(() => {
    const run = gaps => {
      const c = new Q.Cloud(document.createElement('canvas'), { pal: {} }); c.resize = () => {}; c.scale = 0.7; c.steps = 60;
      let t = 1000; c.watch(t); for (const g of gaps) c.watch(t += g);
      c.gl.getExtension('WEBGL_lose_context').loseContext(); return [c.scale, c.gap];
    };
    const n = (k, ms) => Array(k).fill(ms);
    return { smooth: run(n(600, 16)), away: run([...n(50, 16), 60000, ...n(50, 16), 5000, ...n(50, 16)]), hitch: run([...n(50, 16), 300, 300, ...n(200, 16)]), slow: run(n(300, 40)), crawl: run(n(30, 740)) };
  });
  for (const k of ['smooth', 'away', 'hitch']) assert.deepEqual(r[k], [0.7, 0], k);
  assert.ok(r.slow[0] < 0.4, `${r.slow}`); assert.ok(r.crawl[0] <= 0.21 && r.crawl[1] > 0, `${r.crawl}`);
  await p.context().close();
});

test('beside a visible scrollbar, panels stay on the page and nothing slides sideways', opts, async () => {
  for (const w of [390, 1280]) {
    const p = await site.open({ still: true, gl: false, w });
    const r = await p.evaluate(async () => {
      const bar = innerWidth - document.documentElement.clientWidth, left = {};
      for (const id of ['index', 'search', 'progress', 'settings']) { const d = document.getElementById(id); id === 'index' ? document.getElementById('open-index').click() : Q.open(id); d.getAnimations({ subtree: true }).forEach(a => a.finish()); left[id] = Math.round(d.getBoundingClientRect().left); d.close(); }
      scrollTo(300, 9000); return { bar, left, x: scrollX, stuck: Math.round(document.querySelector('.bar').getBoundingClientRect().top) };
    });
    assert.ok(r.bar > 0, 'this test needs a visible scrollbar'); assert.equal(r.x, 0); assert.equal(r.stuck, 0);
    for (const [id, x] of Object.entries(r.left)) assert.ok(x >= 0, `${id} starts at ${x} px in a ${w} px window`);
    await p.context().close();
  }
});
