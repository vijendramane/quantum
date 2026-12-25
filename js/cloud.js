/* Draws an electron cloud by marching rays through a 3D grid of the real
   hydrogen wavefunction. The grid has two channels, so the cloud can be a
   blend of two states that beat against each other in time. */
{
  const N = 88;
  const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p; gl_Position = vec4(p, 0., 1.); }`;

  const MARCH = `#version 300 es
precision highp float; precision highp sampler3D;
uniform sampler3D vol; uniform sampler2D prev;
uniform mat3 rot; uniform vec2 res, off, wt, ph; uniform vec4 spot;
uniform float zoom, seed, cut, ink, keep, steps, gain;
uniform vec3 cPos, cNeg, cHot, cDeep;
in vec2 uv; out vec4 o;

/* returns (|psi|, Re psi) at a point in the unit cube */
vec2 psi(vec3 q){
  vec2 v = texture(vol, q * .5 + .5).rg * wt;
  float re = v.r + v.g * ph.x, im = v.g * ph.y;
  float m = sqrt(re * re + im * im);
  if (spot.w > 0.) m *= mix(1., exp(-dot(q - spot.xyz, q - spot.xyz) * 26.), spot.w);
  return vec2(m, re);
}
float ign(vec2 c){ return fract(52.9829189 * fract(dot(c, vec2(.06711056, .00583715)))); }

void main(){
  vec2 q = uv * res / min(res.x, res.y * 1.15);
  q = (q - off) / zoom;
  vec3 ro = rot * vec3(0., 0., -3.6), rd = rot * normalize(vec3(q, 3.35));
  float b = dot(ro, rd), c = dot(ro, ro) - 1., h = b * b - c;
  vec4 acc = vec4(0.);
  if (h > 0.) {
    h = sqrt(h);
    float t0 = -b - h, t1 = -b + h;
    vec3 L = rot * normalize(vec3(-.55, .75, -.45));
    if (cut > 0.) {
      float side = dot(ro, vec3(1., 0., 0.));
      float tp = -ro.x / rd.x;
      vec3 e = ro + rd * t0;
      if (e.x * sign(side) > 0.) {
        t0 = tp > t0 ? min(tp, t1) : t1;
        vec3 s = ro + rd * t0;
        if (t0 < t1 && dot(s, s) < 1.) {
          vec2 v = psi(s);
          float a = smoothstep(.02, .55, v.x) * .96;
          vec3 col = mix(v.y > 0. ? cPos : cNeg, cHot, smoothstep(.35, 1.1, v.x) * .75);
          acc = vec4(col * a, a) * cut;
        }
      }
    }
    float dt = (t1 - t0) / steps, t = t0 + dt * fract(ign(gl_FragCoord.xy) + seed);
    for (float i = 0.; i < steps; i++) {
      if (acc.a > .985 || t > t1) break;
      vec3 s = ro + rd * t;
      vec2 v = psi(s);
      if (v.x > .012) {
        float d = min(v.x, 1.6);
        float back = min(psi(s + L * .07).x, 1.6);
        float lit = clamp(.42 + (d - back) * 3.1, 0., 1.);
        float a = 1. - exp(-pow(d, 2.) * gain * dt);
        vec3 col = mix(v.y > 0. ? cPos : cNeg, cPos, .12);
        if (ink > .5) {
          col = mix(cDeep, col, .25 + .75 * lit);
          col = mix(col, cHot, smoothstep(.55, 1.3, d) * .35);
        } else {
          col = mix(cDeep, col, .1 + 1.15 * lit);
          col = mix(col, cHot, smoothstep(.45, 1.35, d * (.3 + lit)));
        }
        acc += (1. - acc.a) * vec4(col * a, a);
      }
      t += dt;
    }
  }
  vec4 old = texture(prev, uv * .5 + .5);
  o = mix(acc, old, keep);
}`;

  const SHOW = `#version 300 es
precision highp float; uniform sampler2D img; uniform float ink; in vec2 uv; out vec4 o;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  vec4 c = texture(img, uv * .5 + .5);
  float g = hash(gl_FragCoord.xy) - .5;
  c.rgb += g * mix(.05, .07, ink) * c.a;
  if (ink < .5) c.a *= .8;            /* let some light add to the page behind */
  o = vec4(max(c.rgb, 0.), c.a);
}`;

  const PV = `#version 300 es
in vec4 p; uniform mat3 rot; uniform vec2 res, off; uniform float zoom, px, now; out float age;
void main(){
  vec3 v = p.xyz * rot; v.z += 3.6;
  vec2 q = v.xy / v.z * 3.35 * zoom + off;
  gl_Position = vec4(q * min(res.x, res.y * 1.15) / res, 0., 1.);
  age = now - p.w;
  gl_PointSize = age < 0. ? 0. : px * (3.4 / v.z) * (1. + 9. * exp(-age * 6.));
  if (age < 0.) gl_Position = vec4(9., 9., 9., 1.);
}`;
  const PF = `#version 300 es
precision highp float; uniform vec3 col; in float age; out vec4 o;
void main(){
  float r = length(gl_PointCoord - .5) * 2.;
  float a = (exp(-r * r * 7.) + .55 * smoothstep(.42, .2, r)) * step(r, 1.);
  o = vec4(col * a * (.62 + 1.2 * exp(-max(age, 0.) * 2.)), a * .35);
}`;

  function program(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  Q.program = program;

  const LOW = 0.21;   /* smallest share of the full resolution */
  class Cloud {
    constructor(canvas, { ink = false, gain = 6, pal, maxPoints = 6000 }) {
      Object.assign(this, { canvas, ink, gain, pal, maxPoints });
      this.data = new Float32Array(N * N * N * 2);
      this.L = [1, 1];
      this.wt = [1, 0]; this.phase = 0; this.cut = 0; this.spot = [0, 0, 0, 0];
      this.yaw = 0.6; this.pitch = 0.25; this.zoom = 1; this.off = [0, 0];
      this.points = new Float32Array(maxPoints * 4); this.np = 0; this.head = 0; this.dirtyPts = false;
      this.scale = 0.7; this.steps = 60; this.slow = 0; this.frames = 0; this.long = 0; this.heavy = 0; this.gap = 0;
      const gl = this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
      if (!gl) { this.g = canvas.getContext('2d'); return; }
      /* no graphics card, so the main processor draws everything: start at the lightest setting */
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '')) { this.scale = LOW; this.steps = 30; }
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
      canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.setup(); this.upload(); this.resize(); });
      this.setup();
    }
    setup() {
      const gl = this.gl;
      this.march = program(gl, VERT, MARCH); this.show = program(gl, VERT, SHOW); this.pts = program(gl, PV, PF);
      this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.pvao = gl.createVertexArray(); gl.bindVertexArray(this.pvao);
      this.pbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.points.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, this.tex);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
      this.buf = [0, 1].map(() => ({ t: gl.createTexture(), f: gl.createFramebuffer() }));
    }
    /* Fill channel ch with orbital (n, l, m) out to L Bohr radii. */
    set(ch, n, l, m, L) {
      const f = Phys.orbital(n, l, m), D = this.data, half = (N - 1) / 2;
      /* radius -> value table is inside orbital(); evaluate on the grid */
      const mags = [];
      let k = ch;
      for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, k += 2) {
        const X = (x - half) / half, Y = (y - half) / half, Z = (z - half) / half, r2 = X * X + Y * Y + Z * Z;
        /* fade the last few percent so the edge of the grid never shows */
        const v = r2 >= 1 ? 0 : f(X * L, Z * L, Y * L) * Math.min(1, (1 - r2) * 7);
        D[k] = v;
        if ((x + 3 * y + 7 * z) % 11 === 0 && r2 < 1) mags.push(Math.abs(v));
      }
      mags.sort((a, b) => a - b);
      const ref = 1 / mags[Math.floor(mags.length * 0.99)];
      for (k = ch; k < D.length; k += 2) D[k] *= ref;
      this.L[ch] = L;
      this.upload();
      this.cloudPts = null;
    }
    upload() {
      const gl = this.gl;
      if (!gl) return;
      gl.bindTexture(gl.TEXTURE_3D, this.tex);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RG16F, N, N, N, 0, gl.RG, gl.FLOAT, this.data);
    }
    /* Draw k positions at random from |psi|^2 as it is right now. */
    sample(k) {
      const D = this.data, [a, b] = this.wt, c = Math.cos(this.phase), s = Math.sin(this.phase);
      const cum = new Float64Array(N * N * N);
      let sum = 0;
      for (let i = 0, j = 0; i < cum.length; i++, j += 2) {
        const re = a * D[j] + b * D[j + 1] * c, im = b * D[j + 1] * s;
        cum[i] = sum += re * re + im * im;
      }
      const out = [], half = (N - 1) / 2;
      while (out.length < k) {
        const u = Math.random() * sum;
        let lo = 0, hi = cum.length - 1;
        while (lo < hi) { const m = (lo + hi) >> 1; cum[m] < u ? lo = m + 1 : hi = m; }
        const j = () => Math.random() - 0.5;
        out.push([(lo % N + j() - half) / half, ((lo / N | 0) % N + j() - half) / half, ((lo / N / N | 0) + j() - half) / half]);
      }
      return out;
    }
    addPoints(list, now, spread = 0) {
      for (const p of list) {
        this.points.set([...p, now + Math.random() * spread], this.head * 4);
        this.head = (this.head + 1) % this.maxPoints; this.np = Math.min(this.maxPoints, this.np + 1);
      }
      this.dirtyPts = true;
    }
    clearPoints() { this.np = this.head = 0; }
    rotation() {
      /* columns take view space to cloud space; the fixed tilt keeps symmetric shapes from looking still */
      const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      const mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
      const Rx = [[1, 0, 0], [0, cp, -sp], [0, sp, cp]], Ry = [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]];
      const t = 0.5, T = [[Math.cos(t), -Math.sin(t), 0], [Math.sin(t), Math.cos(t), 0], [0, 0, 1]];
      return mul(mul(T, Ry), Rx);
    }
    resize() {
      const gl = this.gl, c = this.canvas, d = Math.min(2, devicePixelRatio || 1);
      c.width = Math.round(c.clientWidth * d); c.height = Math.round(c.clientHeight * d);
      if (!gl) return;
      this.bw = Math.max(2, Math.round(c.clientWidth * this.scale)); this.bh = Math.max(2, Math.round(c.clientHeight * this.scale));
      for (const b of this.buf) {
        gl.bindTexture(gl.TEXTURE_2D, b.t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.bw, this.bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.bindFramebuffer(gl.FRAMEBUFFER, b.f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, b.t, 0);
      }
      this.fresh = true;
    }
    /* Drop resolution on slow graphics chips until frames keep up. If the lowest is still
       too much, draw less often, so the buttons beside the cloud stay quick. */
    watch(now) {
      const dt = now - (this.lastNow || now); this.lastNow = now;
      /* one long gap is the reader coming back to this part of the page; several in a row are a slow machine */
      this.long = dt > 400 ? this.long + 1 : 0;
      if (dt <= 0 || this.long === 1) return;
      this.slow = this.slow * 0.93 + Math.min(dt, 80) * 0.07;
      this.heavy = dt > 100 ? this.heavy + 1 : 0;
      if (!(this.heavy > 3 || ++this.frames > 45 && this.slow > 27)) return;
      this.heavy = this.frames = 0; this.slow = 16;
      if (this.scale > LOW) { this.scale = Math.max(LOW, this.scale * 0.74); this.steps = Math.max(30, this.steps - 9); this.resize(); }
      else this.gap = Math.min(250, this.gap + 60);
    }
    draw(now, live) {
      if (!this.gl) return this.flat();
      if (this.lost || !this.bw) return;
      if (live) {
        const t = performance.now(); this.watch(t);
        if (this.gap && !this.fresh && t - this.drawn < this.gap) return;
        this.drawn = t;
      }
      const gl = this.gl, P = this.pal, R = this.rotation().flat(), v3 = c => c.map(v => v / 255);
      const passes = live ? 1 : 10;
      gl.disable(gl.BLEND);
      gl.useProgram(this.march.p); gl.bindVertexArray(this.quad);
      let u = this.march.u;
      gl.uniform1i(u.vol, 0); gl.uniform1i(u.prev, 1);
      /* rows of R are what GLSL wants as columns of the transpose */
      gl.uniformMatrix3fv(u.rot, true, R);
      gl.uniform2f(u.res, this.bw, this.bh); gl.uniform2f(u.off, ...this.off);
      gl.uniform2f(u.wt, ...this.wt); gl.uniform2f(u.ph, Math.cos(this.phase), Math.sin(this.phase));
      gl.uniform4f(u.spot, ...this.spot);
      gl.uniform1f(u.zoom, this.zoom); gl.uniform1f(u.cut, this.cut); gl.uniform1f(u.ink, +this.ink);
      gl.uniform1f(u.steps, this.steps); gl.uniform1f(u.gain, this.gain);
      gl.uniform3fv(u.cPos, v3(P.pos)); gl.uniform3fv(u.cNeg, v3(P.neg)); gl.uniform3fv(u.cHot, v3(P.hot)); gl.uniform3fv(u.cDeep, v3(P.deep));
      gl.viewport(0, 0, this.bw, this.bh);
      for (let i = 0; i < passes; i++) {
        const [src, dst] = this.buf;
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, src.t);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, this.tex);
        gl.uniform1f(u.seed, (this.tick = (this.tick || 0) + 0.61803398875) % 1);
        gl.uniform1f(u.keep, this.fresh ? 0 : live ? 0.62 : i / (i + 1));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        this.fresh = false; this.buf.reverse();
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.useProgram(this.show.p); gl.bindTexture(gl.TEXTURE_2D, this.buf[0].t);
      gl.uniform1i(this.show.u.img, 0); gl.uniform1f(this.show.u.ink, +this.ink);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (this.np) {
        gl.useProgram(this.pts.p); gl.bindVertexArray(this.pvao); u = this.pts.u;
        if (this.dirtyPts) { gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.points); this.dirtyPts = false; }
        gl.uniformMatrix3fv(u.rot, true, R);
        gl.uniform2f(u.res, this.canvas.width, this.canvas.height); gl.uniform2f(u.off, ...this.off);
        gl.uniform1f(u.zoom, this.zoom); gl.uniform1f(u.now, now); gl.uniform1f(u.px, 4.6 * Math.min(2, devicePixelRatio || 1));
        gl.uniform3fv(u.col, v3(P.dot || P.hot));
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArrays(gl.POINTS, 0, this.np);
      }
    }
    /* Without WebGL 2: the same cloud as a few thousand sampled dots. */
    flat() {
      const g = this.g, w = this.canvas.width, h = this.canvas.height, R = this.rotation(), P = this.pal;
      if (!this.cloudPts) this.cloudPts = this.sample(3600);
      g.clearRect(0, 0, w, h);
      const S = Math.min(w, h * 1.15) / 2;
      const put = (p, r, c, a) => {
        const v = [0, 1, 2].map(j => R[0][j] * p[0] + R[1][j] * p[1] + R[2][j] * p[2]), k = 3.35 / (v[2] + 3.6) * this.zoom;
        g.fillStyle = Q.a(c, a); g.fillRect(w / 2 + (v[0] * k + this.off[0]) * S, h / 2 - (v[1] * k + this.off[1]) * S, r, r);
      };
      for (const p of this.cloudPts) put(p, 2.4, P.pos, 0.6);
      for (let i = 0; i < this.np; i++) put(this.points.subarray(i * 4, i * 4 + 3), 4, P.dot || P.hot, 1);
    }
  }
  Q.Cloud = Cloud;

  /* Drag sideways or press arrow keys to turn a cloud. */
  Q.turnable = (el, cloud, onTurn) => {
    let from = null;
    el.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; });
    el.addEventListener('pointermove', e => {
      if (!from) return;
      cloud.yaw -= (e.clientX - from[0]) * 0.008;
      cloud.pitch = Q.clamp(cloud.pitch - (e.clientY - from[1]) * 0.008, -1.4, 1.4);
      from = [e.clientX, e.clientY]; onTurn();
    });
    for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { from = null; el.style.cursor = ''; });
    el.addEventListener('keydown', e => {
      const d = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.15], ArrowDown: [0, -0.15] }[e.key];
      if (!d) return;
      e.preventDefault(); cloud.yaw += d[0]; cloud.pitch = Q.clamp(cloud.pitch + d[1], -1.4, 1.4); onTurn();
    });
    return { get held() { return !!from; } };
  };
}
