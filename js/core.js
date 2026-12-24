/* Shared helpers: colours, the animation loop, glow sprites and form binding. */
const Q = window.Q = {};
{
  Q.$ = id => document.getElementById(id);
  Q.clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  Q.lerp = (a, b, t) => a + (b - a) * t;
  Q.smooth = t => { t = Q.clamp(t); return t * t * (3 - 2 * t); };
  Q.gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  Q.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');
  /* shown inside another page, where saving files and sharing the address don't work */
  Q.framed = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

  /* ---- what this device remembers ----
     Kept in the reader's own browser and nowhere else. Reading is defensive,
     because storage can be blocked, full, or edited by hand. */
  const KEY = 'quantum.v1', KINDS = { done: 'object', quiz: 'number', name: 'string', last: 'string', size: 'number', motion: 'boolean', maths: 'boolean', keys: 'boolean' };
  const read = () => {
    const out = { done: {}, quiz: 0, name: '', last: '', size: 0, maths: false, keys: true };
    try {
      const got = JSON.parse(localStorage.getItem(KEY)) || {};
      for (const [k, kind] of Object.entries(KINDS)) if (typeof got[k] === kind && got[k] !== null) out[k] = got[k];
    } catch (e) { /* start fresh */ }
    return out;
  };
  Q.saved = read();
  Q.save = patch => {
    Object.assign(Q.saved, patch);
    try { localStorage.setItem(KEY, JSON.stringify(Q.saved)); } catch (e) { /* lasts until the page closes */ }
    dispatchEvent(new Event('saved'));
  };
  /* another tab of the same site changed something */
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) { Q.saved = read(); dispatchEvent(new Event('saved')); } });

  Q.paused = Q.saved.motion === undefined ? Q.reduced : !Q.saved.motion;

  /* ---- colour ---- */
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  probe.canvas.width = probe.canvas.height = 1;
  Q.rgb = css => {
    probe.clearRect(0, 0, 1, 1); probe.fillStyle = css; probe.fillRect(0, 0, 1, 1);
    return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  Q.a = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  Q.mix = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
  Q.nm = nm => Phys.wavelengthRGB(nm).map(v => v * 255);
  Q.palette = el => {
    const s = getComputedStyle(el), p = {};
    for (const k of ['ground', 'deep', 'ink', 'dim', 'light', 'hot']) p[k] = Q.rgb(s.getPropertyValue('--' + k).trim());
    return p;
  };

  /* Soft round glow, drawn once per colour and reused. */
  const sprites = new Map();
  Q.glow = (g, x, y, r, c, a = 1) => {
    const key = c.map(v => v | 0).join();
    let s = sprites.get(key);
    if (!s) {
      s = document.createElement('canvas'); s.width = s.height = 64;
      const k = s.getContext('2d'), gr = k.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, Q.a(c, 1)); gr.addColorStop(0.18, Q.a(c, 0.72));
      gr.addColorStop(0.42, Q.a(c, 0.2)); gr.addColorStop(1, Q.a(c, 0));
      k.fillStyle = gr; k.fillRect(0, 0, 64, 64);
      if (sprites.size > 200) sprites.clear();
      sprites.set(key, s);
    }
    const o = g.globalAlpha;
    g.globalAlpha = o * a; g.drawImage(s, x - r, y - r, 2 * r, 2 * r); g.globalAlpha = o;
  };
  Q.dot = (g, x, y, r, c, a = 1) => { g.fillStyle = Q.a(c, a); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  Q.line = (g, x0, y0, x1, y1, c, w = 1, a = 1) => {
    g.strokeStyle = Q.a(c, a); g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  /* A short wave packet travelling along (dx, dy): how photons are drawn everywhere. */
  Q.photon = (g, x, y, dx, dy, c, { len = 46, wl = 9, amp = 6, w = 2.4, a = 1 } = {}) => {
    const px = -dy, py = dx;
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, s = (t - 1) * len, e = Math.sin(Math.PI * t) ** 1.4 * amp * Math.sin(2 * Math.PI * s / wl);
      const X = x + dx * s + px * e, Y = y + dy * s + py * e;
      i ? g.lineTo(X, Y) : g.moveTo(X, Y);
    }
    g.strokeStyle = Q.a(c, a * 0.28); g.lineWidth = w * 3.4; g.stroke();
    g.strokeStyle = Q.a(c, a); g.lineWidth = w; g.stroke();
  };
  Q.text = (g, s, x, y, c, { size = 15, weight = 600, align = 'left', a = 1, base = 'alphabetic', face = 'Atkinson, Verdana, sans-serif' } = {}) => {
    g.font = `${weight} ${size}px ${face}`; g.textAlign = align; g.textBaseline = base;
    g.fillStyle = Q.a(c, a); g.fillText(s, x, y);
  };

  /* ---- animation loop ----
     One requestAnimationFrame for the page. A sim runs only while it is on
     screen. When motion is paused it runs only for a few seconds after the
     reader does something to it. */
  const sims = [];
  Q.sims = sims;
  class Sim {
    constructor(canvas, spec) {
      Object.assign(this, spec);
      this.el = typeof canvas === 'string' ? Q.$(canvas) : canvas;
      if (!this.raw) this.g = this.el.getContext('2d');
      this.w = this.h = 0; this.on = false; this.dirty = true; this.until = 0; this.t = 0;
      this.maxDpr = spec.maxDpr || 2;
      sims.push(this);
      new ResizeObserver(() => this.size()).observe(this.el);
      new IntersectionObserver(e => { this.on = e[e.length - 1].isIntersecting; if (this.on) this.dirty = true; }, { rootMargin: '80px' }).observe(this.el);
    }
    size() {
      const w = this.el.clientWidth, h = this.el.clientHeight;
      if (!w || !h) return;
      this.dpr = Math.min(this.maxDpr, devicePixelRatio || 1);
      this.w = w; this.h = h;
      if (!this.raw) {
        this.el.width = Math.round(w * this.dpr); this.el.height = Math.round(h * this.dpr);
      }
      if (!this.pal) this.pal = Q.palette(this.el);
      this.resize && this.resize();
      this.dirty = true;
    }
    kick(sec = 4) { this.until = performance.now() + sec * 1000; this.dirty = true; }
    get live() { return !Q.paused || performance.now() < this.until; }
    frame(dt) {
      if (!this.on || !this.w) return;
      const live = this.live;
      if (live) { this.t += dt; this.step && this.step(dt); }
      if (live || this.dirty) {
        this.dirty = false;
        if (this.g) { this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.g.clearRect(0, 0, this.w, this.h); }
        this.draw(this.g, this.w, this.h);
      }
    }
  }
  Q.sim = (canvas, spec) => new Sim(canvas, spec);
  let last = 0;
  const loop = now => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    for (const s of sims) {
      try { s.frame(dt); } catch (err) { console.error(err); s.frame = () => {}; }
    }
    requestAnimationFrame(loop);
  };
  Q.start = () => requestAnimationFrame(loop);

  /* ---- small DOM builder ---- */
  Q.el = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) k in e ? e[k] = v : e.setAttribute(k, v);
    e.append(...kids);
    return e;
  };

  /* ---- forms ---- */
  const fill = el => el.style.setProperty('--p', (el.value - el.min) / (el.max - el.min) * 100 + '%');
  Q.range = (id, fn) => {
    const el = Q.$(id), run = first => { fill(el); fn(+el.value, first === true); };
    el.addEventListener('input', run); run(true);
    return el;
  };
  Q.radio = (name, fn) => {
    const all = [...document.querySelectorAll(`input[name="${name}"]`)];
    for (const el of all) el.addEventListener('change', () => el.checked && fn(el.value));
    fn((all.find(e => e.checked) || all[0]).value, true);
  };
  Q.check = (id, fn) => { const el = Q.$(id); el.addEventListener('change', () => fn(el.checked)); fn(el.checked, true); };
  Q.click = (id, fn) => Q.$(id).addEventListener('click', fn);

  /* Text for the live region under a figure: only touch the page when it changes. */
  /* quiet: the figure moved by itself, so a screen reader shouldn't be interrupted. */
  Q.say = (id, text, quiet) => {
    const el = Q.$(id);
    if (el.textContent === text) return;
    el.setAttribute('aria-live', quiet ? 'off' : 'polite');
    el.textContent = text;
  };

  /* Named actions that "Try this" buttons may call as !name. */
  Q.actions = {};
  Q.apply = script => {
    for (const part of script.split(';')) {
      if (part[0] === '!') {
        const k = part.slice(1);
        Q.actions[k] ? Q.actions[k]() : Q.$(k).click();
        continue;
      }
      const [k, v] = part.split('='), el = Q.$(k);
      if (!el) {
        const r = document.querySelector(`input[name="${k}"][value="${v}"]`);
        if (!r.checked) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
      } else if (el.type === 'checkbox') {
        if (el.checked !== (v === '1')) { el.checked = v === '1'; el.dispatchEvent(new Event('change', { bubbles: true })); }
      } else { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }
    }
  };
}
