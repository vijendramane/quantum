/* Double slit. The ripples are a shader, the dots are drawn at random from the
   pattern the same waves predict on the screen. */
{
  const LAMBDA = 0.088, SLIT = 0.1, KEEP = 9000;
  let d = 0.5, watched = false, rate = '60', dots = [], due = 0, bins = new Float32Array(96), cdf = null, pulse = -0.6, flash = [], seeded = false;

  const glc = Q.$('c-slit-gl'), gl = glc.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  const FS = `#version 300 es
precision highp float;
uniform vec2 res; uniform float t, d, bar, scr, unit, watched, pulse, tall; uniform vec3 cLight, cHot, cDeep; in vec2 uv; out vec4 o;
const float K = 6.2831853 / ${LAMBDA}; const int N = 5;
void main(){
  vec2 px = (uv * .5 + .5) * res;
  float u = tall > .5 ? (res.y - px.y) : px.x, v = tall > .5 ? px.x - res.x * .5 : px.y - res.y * .5;
  u = (u - bar) / unit; v /= unit;
  float D = (scr - bar) / unit;
  if (u > D) { o = vec4(0.); return; }
  float w = K * .42 * t, I, R;
  if (u < 0.) {
    float env = pulse > -5. ? exp(-pow((u - pulse) / .2, 2.)) * 1.5 : .55;
    env *= exp(-pow(v / .95, 4.));
    float c = cos(K * u - w); I = env * env; R = env * env * c * step(0., c);
  } else {
    vec2 s1 = vec2(0.), s2 = vec2(0.);
    for (int i = 0; i < N; i++) {
      float off = ${SLIT.toFixed(3)} * ((float(i) + .5) / float(N) - .5);
      for (int k = 0; k < 2; k++) {
        float r = length(vec2(u, v - (k == 0 ? d : -d) * .5 - off)) + .02;
        float a = 1. / sqrt(r + .12);
        if (pulse > -5.) a *= 1.35 * exp(-pow((r - pulse) / .2, 2.));
        vec2 e = a * vec2(cos(K * r - w), sin(K * r - w)) / float(N);
        if (k == 0) s1 += e; else s2 += e;
      }
    }
    if (watched > .5) { I = (dot(s1, s1) + dot(s2, s2)) * .62; R = (s1.x * abs(s1.x) * step(0., s1.x) + s2.x * abs(s2.x) * step(0., s2.x)) * .7; }
    else { vec2 s = s1 + s2; I = dot(s, s) * .42; R = s.x * s.x * step(0., s.x) * .5; }
  }
  float b = .2 * I + 1.05 * R;
  vec3 col = mix(cDeep, cLight, smoothstep(0., .55, b)); col = mix(col, cHot, smoothstep(.5, 1.7, b));
  float a = clamp(b * 1.25, 0., 1.);
  o = vec4(col * a, a);
}`;
  let prog = null;
  if (gl) {
    prog = Q.program(gl, `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p; gl_Position = vec4(p, 0., 1.); }`, FS);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  const plate = document.createElement('canvas'), pg = plate.getContext('2d');
  const sim = Q.sim('c-slit', {
    geo() {
      const { w, h } = this, tall = w < 720;
      const U = tall ? h : w, V = tall ? w : h;
      return { tall, U, V, unit: V / 2, bar: U * (tall ? 0.2 : 0.23), scr: U * (tall ? 0.68 : 0.72) };
    },
    resize() {
      const c = Math.min(1.25, this.dpr);
      if (gl) { glc.width = Math.round(this.w * c); glc.height = Math.round(this.h * c); }
      const G = this.geo();
      plate.width = Math.round((G.tall ? this.w : this.w - G.scr) * this.dpr); plate.height = Math.round((G.tall ? this.h - G.scr : this.h) * this.dpr);
      rebuild(); redraw();
      if (!seeded) { seeded = true; for (let i = 0; i < 260; i++) land(false); tell(true); }
    },
    step(dt) {
      if (rate === '4') {
        const D = (this.geo().scr - this.geo().bar) / this.geo().unit;
        pulse += dt * 1.9;
        if (pulse > D) { land(true); pulse = -this.geo().bar / this.geo().unit - 0.25; }
      } else {
        due += dt * +rate;
        let n = 0;
        while (due >= 1) { due--; if (n++ < 60) land(n < 8); }
      }
      flash = flash.filter(f => (f.t += dt) < 0.5);
    },
    draw(g, w, h) {
      const G = this.geo(), p = this.pal, { tall, unit, bar, scr } = G;
      if (gl && !gl.isContextLost()) {
        const s = glc.width / w, u = prog.u, v3 = c => c.map(v => v / 255);
        gl.viewport(0, 0, glc.width, glc.height); gl.useProgram(prog.p);
        gl.uniform2f(u.res, glc.width, glc.height); gl.uniform1f(u.t, this.t * 1.1); gl.uniform1f(u.d, d);
        gl.uniform1f(u.bar, bar * s); gl.uniform1f(u.scr, scr * s); gl.uniform1f(u.unit, unit * s); gl.uniform1f(u.tall, +tall);
        gl.uniform1f(u.watched, +watched); gl.uniform1f(u.pulse, rate === '4' ? pulse : -9);
        gl.uniform3fv(u.cLight, v3(p.light)); gl.uniform3fv(u.cHot, v3(p.hot)); gl.uniform3fv(u.cDeep, v3(p.ground));
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      /* everything below is drawn in (along, across) coordinates */
      const rect = (u, v, du, dv, c, a = 1) => { g.fillStyle = Q.a(c, a); tall ? g.fillRect(v, u, dv, du) : g.fillRect(u, v, du, dv); };
      const V = G.V, mid = V / 2, half = SLIT * unit / 2 + 3, off = d * unit / 2, T = 11;
      rect(bar - T / 2, 0, T, mid - off - half, p.hot);
      rect(bar - T / 2, mid - off + half, T, 2 * off - 2 * half, p.hot);
      rect(bar - T / 2, mid + off + half, T, V, p.hot);
      if (watched) for (const s of [-1, 1]) {
        const v = mid + s * off, blink = 0.75 + 0.25 * Math.sin(this.t * 5);
        const [x, y] = tall ? [v, bar + 24] : [bar + 24, v];
        Q.glow(g, x, y, 34, [255, 255, 255], blink);
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, 13, 8, 0, 0, 7); g.fill(); Q.dot(g, x, y, 5, p.deep);
      }
      /* the screen, turned to face us */
      rect(scr, 0, G.U - scr, V, p.deep); rect(scr - 3, 0, 3, V, p.hot);
      if (plate.width && plate.height) tall ? g.drawImage(plate, 0, scr, w, h - scr) : g.drawImage(plate, scr, 0, w - scr, h);
      for (const f of flash) {
        const [x, y] = tall ? [f.v, scr + f.u] : [scr + f.u, f.v];
        Q.glow(g, x, y, 26 * (1 - f.t), p.hot, 1 - f.t * 2);
      }
      /* how many landed where */
      let top = 1; for (const b of bins) top = Math.max(top, b);
      const deep = (G.U - scr) * 0.34;
      g.beginPath();
      bins.forEach((b, i) => { const v = (i + 0.5) / bins.length * V, u = G.U - b / top * deep; tall ? g.lineTo(v, u) : g.lineTo(u, v); });
      tall ? (g.lineTo(V, G.U), g.lineTo(0, G.U)) : (g.lineTo(G.U, V), g.lineTo(G.U, 0));
      g.closePath(); g.fillStyle = Q.a(p.light, 0.5); g.fill();
      const fs = tall ? 13.5 : 16, pad = tall ? 8 : 20;
      const tag = (s, x, y, al = 'left') => { g.font = `600 ${fs}px Atkinson, Verdana, sans-serif`; const m = g.measureText(s).width + 14; g.fillStyle = Q.a(p.deep, 0.72); g.fillRect(al === 'left' ? x - 7 : x - m + 7, y - fs - 3, m, fs + 12); Q.text(g, s, x, y, p.ink, { size: fs, align: al }); };
      if (tall) { tag('particles in', 14, 28); tag('two slits', 14, bar + 32); tag('the screen, seen face on', 14, scr + 28); }
      else { tag('particles in', this.w * 0.044, h - pad); tag('two slits', bar + 18, h - pad); tag('the screen, seen face on', scr + 18, h - pad); }
    }
  });

  const rebuild = () => {
    const G = sim.geo(), f = Phys.slitIntensity({ d, a: SLIT, lambda: LAMBDA, D: (G.scr - G.bar) / G.unit, watched });
    cdf = new Float64Array(600);
    let s = 0;
    for (let i = 0; i < 600; i++) cdf[i] = s += f((i + 0.5) / 300 - 1);
    for (let i = 0; i < 600; i++) cdf[i] /= s;
  };
  const mark = ([v, u]) => {
    const G = sim.geo(), r = Math.max(1.1, 1.5 * sim.dpr);
    pg.fillStyle = Q.a(sim.pal.hot, 0.82);
    const a = v, b = 0.04 + u * 0.6;
    pg.beginPath(); G.tall ? pg.arc(a * plate.width, b * plate.height, r, 0, 7) : pg.arc(b * plate.width, a * plate.height, r, 0, 7); pg.fill();
  };
  const redraw = () => { pg.clearRect(0, 0, plate.width, plate.height); dots.forEach(mark); };
  const land = show => {
    const r = Math.random(); let lo = 0, hi = 599;
    while (lo < hi) { const m = (lo + hi) >> 1; cdf[m] < r ? lo = m + 1 : hi = m; }
    const dot = [(lo + Math.random()) / 600, Math.random()];
    dots.push(dot); mark(dot); bins[Math.min(95, dot[0] * 96 | 0)]++;
    if (dots.length > KEEP) { const old = dots.splice(0, KEEP / 3); for (const o of old) bins[Math.min(95, o[0] * 96 | 0)]--; redraw(); }
    if (show) { const G = sim.geo(); flash.push({ v: dot[0] * G.V, u: (0.04 + dot[1] * 0.6) * (G.U - G.scr), t: 0 }); }
    tell();
  };
  let told = 0;
  const tell = force => {
    const now = performance.now();
    if (!force && now - told < 700) return;
    told = now;
    const n = dots.length.toLocaleString('en');
    Q.say('sl-say', !dots.length ? 'Screen cleared.' : dots.length < 80 ? `${n} ${n === '1' ? 'dot' : 'dots'} so far. No pattern you would bet on yet.`
      : watched ? 'Watched: two plain humps that blur into one. No stripes.' : 'Not watched: stripes. Each particle went through both slits as a wave.', !force && dots.length < 80);
  };
  const clear = () => { dots = []; bins.fill(0); flash = []; due = 0; pg.clearRect(0, 0, plate.width, plate.height); tell(true); sim.kick(6); };
  Q.check('sl-watch', (v, first) => { watched = v; if (!first) { rebuild(); clear(); } });
  Q.radio('sl-rate', (v, first) => { rate = v; if (v === '4') pulse = -0.7; first || sim.kick(6); });
  Q.range('sl-d', (v, first) => { d = v; Q.$('sl-d-o').textContent = v < 0.4 ? 'narrow' : v < 0.62 ? 'medium' : 'wide'; if (!first) { rebuild(); clear(); } });
  Q.click('sl-clear', clear);
}
