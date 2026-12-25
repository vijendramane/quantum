/* Shared by the browser tests: a small file server, one Chromium, and helpers that
   run a simulation forward in time so a test doesn't have to wait for it. */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };

let playwright = null;
try { playwright = require('playwright'); } catch (e) { /* the tests skip themselves */ }

/* runs in the page before anything else */
const helpers = () => {
  const texts = new WeakMap(), P = CanvasRenderingContext2D.prototype, { fillText, clearRect, arc } = P;
  window.__plate = [];
  P.clearRect = function (...a) { texts.set(this.canvas, []); if (!this.canvas.isConnected && this.canvas.width > 64) window.__plate = []; return clearRect.apply(this, a); };
  P.fillText = function (s, ...a) { const t = texts.get(this.canvas) || []; t.push(String(s)); texts.set(this.canvas, t); return fillText.call(this, s, ...a); };
  /* dots on the double-slit screen are stamped on a canvas that isn't on the page */
  P.arc = function (x, y, ...a) { if (!this.canvas.isConnected && this.canvas.width > 64) window.__plate.push([x / this.canvas.width, y / this.canvas.height]); return arc.call(this, x, y, ...a); };
  window.T = {
    sim: id => Q.sims.find(s => s.el.id === id),
    texts: id => texts.get(document.getElementById(id)) || [],
    draw(id) { const s = T.sim(id); s.on = true; if (!s.w) s.size(); s.dirty = true; s.frame(0); return T.texts(id); },
    /* move one simulation forward by some seconds, then draw it once */
    run(id, sec, dt = 1 / 60) { const s = T.sim(id); s.on = true; if (!s.w) s.size(); for (let t = 0; t < sec; t += dt) { s.t += dt; s.step(dt); } return T.draw(id); },
    set(id, v) { const e = document.getElementById(id); if (e.type === 'checkbox') { if (e.checked !== v) e.click(); } else { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } },
    pick(name, v) { document.querySelector(`input[name="${name}"][value="${v}"]`).click(); },
    click: id => document.getElementById(id).click(),
    say: id => document.getElementById(id).textContent
  };
};

exports.available = !!playwright;
exports.ROOT = ROOT;
exports.start = async () => {
  const server = http.createServer((q, r) => {
    const name = decodeURIComponent(new URL(q.url, 'http://x').pathname), file = path.join(ROOT, name.endsWith('/') ? name + 'index.html' : name);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'text/plain', 'cache-control': 'no-store' }); fs.createReadStream(file).pipe(r);
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await playwright.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'], args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async ({ at = '', w = 1280, h = 800, init = [], still = false, context = null, gl = true, ...more } = {}) => {
    const c = context || await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', ...more }), page = await c.newPage();
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.stack.slice(0, 400)));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 300)); });
    if (more.javaScriptEnabled !== false) {
      await page.addInitScript(helpers);
      if (!gl) await page.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === 'webgl2' ? null : o.call(this, t, ...a); }; });
      for (const f of [].concat(init)) await page.addInitScript(f);
    }
    await page.goto(/^\w+:/.test(at) ? at : url + at);
    if (more.javaScriptEnabled !== false) await page.evaluate(still => { document.documentElement.style.scrollBehavior = 'auto'; if (still) Q.paused = true; }, still);
    return page;
  };
  return { url, browser, open, stop: async () => { await browser.close(); server.closeAllConnections(); server.close(); } };
};
