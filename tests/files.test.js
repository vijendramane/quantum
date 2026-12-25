/* Checks on the files themselves: nothing missing, nothing private, nothing stale. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), has = f => fs.existsSync(path.join(ROOT, f)), html = read('index.html');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);

test('every file the page asks for exists', () => {
  /* the link preview uses the site's full address; behind it is still a file in this folder */
  const home = html.match(/property="og:url" content="(https:\/\/[^"]+\/)"/)[1], preview = html.match(/property="og:image" content="([^"]+)"/)[1];
  assert.ok(preview.startsWith(home) && has(preview.slice(home.length)), preview); assert.ok(read('README.md').includes(home));
  const refs = [...html.replaceAll(home, '').matchAll(/(?:src|href|content)="([\w./-]+\.(?:js|css|svg|png|jpg|webmanifest))"/g)].map(m => m[1]), css = [...read('css/style.css').matchAll(/url\(\.\.\/([^)]+)\)/g)].map(m => m[1]), icons = JSON.parse(read('manifest.webmanifest')).icons.map(i => i.src);
  assert.ok(refs.length > 25); assert.deepEqual([...refs, ...css, ...icons].filter(f => !has(f)), []);
});
test('the offline list matches the page exactly', () => {
  const list = Function(read('sw.js').match(/const FILES = \[[\s\S]*?\];/)[0] + 'return FILES;')();
  assert.deepEqual(list.filter(f => f !== './' && !has(f)), []); assert.deepEqual(scripts.filter(f => !list.includes(f)), []); assert.deepEqual(list.filter(f => f.startsWith('js/')).sort(), fs.readdirSync(path.join(ROOT, 'js')).map(f => 'js/' + f).sort());
});
test('no email address or outside code in anything visitors receive', () => {
  for (const f of ['index.html', '404.html', 'sw.js', 'manifest.webmanifest', 'css/style.css', ...scripts]) { assert.doesNotMatch(read(f), /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, f); assert.doesNotMatch(read(f), /<script[^>]+src="https?:|@import|url\(["']?https?:/, f); }
});
test('each chapter has one question with three answers and a reply to each', () => {
  const Q = {}; Function('Q', read('js/checks.js'))(Q); const ids = [...html.matchAll(/<section class="ch[^"]*" id="(\w+)" data-nm="\d+"/g)].map(m => m[1]);
  assert.deepEqual(Object.keys(Q.CHECKS), ids); for (const c of Object.values(Q.CHECKS)) { assert.equal(c.opts.length, 3); assert.ok(c.opts[c.right]); assert.ok(c.opts.every(o => o.length === 2 && o[1].length > 20)); }
});
