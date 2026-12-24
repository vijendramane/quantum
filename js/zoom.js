/* Scroll-driven dive from a grain of sand to a proton. */
{
  const box = Q.$('scale'), rows = [...Q.$('zoom-list').children].map(li => {
    const b = li.querySelector('b').textContent;
    return li.textContent.slice(b.length).trim();
  });
  /* size in metres, caption, and a drawing routine given a radius in pixels */
  const SIZES = [1e-3, 8e-5, 8e-6, 1e-7, 2e-9, 1e-10, 1.7e-15];
  /* scroll -> size: linger on each object, then rush to the next one */
  const SHARE = [1, 1, 1.3, 1.2, 1, 2], TOTAL = SHARE.reduce((s, v) => s + v);
  const sizeAt = pos => {
    let x = Q.clamp((pos - 0.03) / 0.9) * TOTAL, i = 0;
    while (i < 5 && x > SHARE[i]) x -= SHARE[i++];
    const t = Q.smooth(Q.clamp((x / SHARE[i] - 0.14) / 0.72));
    return Math.exp(Q.lerp(Math.log(SIZES[i]), Math.log(SIZES[i + 1]), t));
  };
  const rnd = (i, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

  const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  const draw = [
    /* sand: a rough crystal with a lit side and a shadow side */
    (g, R, p) => {
      const rim = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * 6.283, r = R * (0.84 + 0.2 * rnd(i)); return [Math.cos(a) * r, Math.sin(a) * r]; });
      const mid = [[-R * 0.3, -R * 0.26], [R * 0.32, -R * 0.36], [R * 0.4, R * 0.24], [-R * 0.16, R * 0.42]];
      poly(g, rim); g.fillStyle = Q.a(Q.mix(p.ground, p.light, 0.42)); g.fill();
      const faces = [[0, 9, 10, 11, 1], [0, 7, 8, 9], [0, 3, 6, 7], [3, 4, 5, 6], [3, 2, 2, 3, 4], [2, 0, 1, 2], [1, 11, 12, 0]];
      const at = i => rim[i];
      [[mid[0], mid[1], at(10), at(9)], [mid[0], at(9), at(8), at(7)], [mid[0], mid[3], at(5), at(6), at(7)], [mid[3], mid[2], at(2), at(3), at(4), at(5)], [mid[2], mid[1], at(12), at(0), at(1), at(2)], [mid[1], at(10), at(11), at(12)], mid]
        .forEach((f, i) => { poly(g, f); g.fillStyle = Q.a(Q.mix(p.deep, p.hot, [0.72, 0.6, 0.34, 0.16, 0.22, 0.5, 0.56][i])); g.fill(); });
    },
    /* hair: a scaled column running the height of the screen */
    (g, R, p, H) => {
      const gr = g.createLinearGradient(-R, 0, R, 0);
      [[0, 0.06], [0.28, 0.62], [0.42, 0.75], [0.7, 0.3], [1, 0.03]].forEach(([s, m]) => gr.addColorStop(s, Q.a(Q.mix(p.deep, p.light, m))));
      g.fillStyle = gr; g.fillRect(-R, -H, 2 * R, 2 * H);
      g.strokeStyle = Q.a(p.deep, 0.55); g.lineWidth = Math.max(1, R * 0.016);
      for (let y = -Math.ceil(H / R / 0.42); y < H / R / 0.42; y++) {
        g.beginPath();
        for (let i = 0; i <= 14; i++) { const x = -1 + i / 7; g.lineTo(x * R, (y * 0.42 + Math.sqrt(1 - x * x) * 0.2 + 0.05 * rnd(i, y)) * R); }
        g.stroke();
      }
    },
    /* red blood cell */
    (g, R, p) => {
      const gr = g.createRadialGradient(-R * 0.12, -R * 0.14, R * 0.05, 0, 0, R);
      [[0, 0.24], [0.35, 0.4], [0.66, 0.95], [0.86, 0.75], [1, 0.3]].forEach(([s, m]) => gr.addColorStop(s, Q.a(Q.mix(p.deep, p.light, m))));
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, R, R * 0.93, 0.3, 0, 7); g.fill();
      g.strokeStyle = Q.a(p.hot, 0.35); g.lineWidth = R * 0.02; g.beginPath(); g.ellipse(-R * 0.03, -R * 0.04, R * 0.8, R * 0.73, 0.3, 3.3, 5.2); g.stroke();
    },
    /* virus: a ball with club-shaped spikes */
    (g, R, p, H, t) => {
      const core = R * 0.72;
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * 6.283 + t * 0.05, x = Math.cos(a), y = Math.sin(a);
        Q.line(g, x * core * 0.95, y * core * 0.95, x * R * 0.92, y * R * 0.92, Q.mix(p.deep, p.light, 0.75), R * 0.035);
        Q.dot(g, x * R * 0.94, y * R * 0.94, R * 0.062, Q.mix(p.light, p.hot, 0.35));
      }
      const gr = g.createRadialGradient(-core * 0.35, -core * 0.4, core * 0.1, 0, 0, core);
      gr.addColorStop(0, Q.a(Q.mix(p.light, p.hot, 0.5))); gr.addColorStop(0.5, Q.a(Q.mix(p.deep, p.light, 0.72))); gr.addColorStop(1, Q.a(Q.mix(p.deep, p.light, 0.2)));
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, core, 0, 7); g.fill();
      for (let i = 0; i < 20; i++) {
        const a = rnd(i) * 6.283, r = Math.sqrt(rnd(i, 2)) * core * 0.86;
        Q.dot(g, Math.cos(a) * r, Math.sin(a) * r, core * 0.075, Q.mix(p.light, p.hot, 0.4), 0.85);
      }
    },
    /* DNA: two strands and their rungs, running the height of the screen */
    (g, R, p, H, t) => {
      const pitch = R * 3.4, n = Math.ceil(H / pitch * 20) + 4;
      for (const front of [false, true]) {
        for (let i = -n; i <= n; i++) {
          const y = i * pitch / 20, a = y / pitch * 6.283 + t * 0.35;
          if (i % 2 === 0 && !front) {
            const x = Math.cos(a) * R * 0.86;
            Q.line(g, -x, y, 0, y, Q.mix(p.deep, p.light, 0.7), R * 0.085);
            Q.line(g, 0, y, x, y, Q.mix(p.deep, p.hot, 0.6), R * 0.085);
          }
          for (const s of [0, Math.PI]) {
            const z = Math.sin(a + s);
            if (z > 0 !== front) continue;
            Q.dot(g, Math.cos(a + s) * R * 0.86, y, R * (0.155 + 0.03 * z), Q.mix(Q.mix(p.deep, p.light, 0.65), p.hot, 0.35 + 0.4 * z));
          }
        }
      }
    },
    /* atom: cloud, with a centre far too small to see */
    (g, R, p) => {
      Q.glow(g, 0, 0, R * 1.9, p.light, 0.85); Q.glow(g, 0, 0, R * 1.05, p.hot, 0.55);
      for (let i = 0; i < 320; i++) {
        const a = rnd(i) * 6.283, r = R * 0.22 * -Math.log(rnd(i, 3) * rnd(i, 5) + 1e-6) * 0.55;
        Q.dot(g, Math.cos(a) * r, Math.sin(a) * r, Math.max(0.6, R * 0.0055), p.hot, 0.55);
      }
    },
    /* proton: three quarks held together by a storm */
    (g, R, p, H, t) => {
      Q.glow(g, 0, 0, R * 1.5, p.light, 0.8);
      const gr = g.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.05, 0, 0, R);
      gr.addColorStop(0, Q.a(p.hot, 0.6)); gr.addColorStop(0.6, Q.a(p.light, 0.6)); gr.addColorStop(1, Q.a(p.light, 0.12));
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
      const q = [0, 1, 2].map(i => { const a = i * 2.094 + t * 0.7; return [Math.cos(a) * R * 0.46, Math.sin(a * 1.0 + 0.3 * Math.sin(t + i)) * R * 0.46]; });
      q.forEach((a, i) => {
        const b = q[(i + 1) % 3], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
        g.beginPath();
        for (let k = 0; k <= 60; k++) { const s = k / 60, o = Math.sin(s * 38 - t * 5) * R * 0.045 * Math.sin(Math.PI * s); g.lineTo(a[0] + dx * s - dy / L * o, a[1] + dy * s + dx / L * o); }
        g.strokeStyle = Q.a(p.hot, 0.75); g.lineWidth = R * 0.016; g.stroke();
      });
      q.forEach(a => { Q.glow(g, a[0], a[1], R * 0.32, p.hot, 0.9); Q.dot(g, a[0], a[1], R * 0.105, p.hot); });
    }
  ];

  const name = m => {
    const u = m >= 0.95e-3 ? [1e-3, 'mm'] : m >= 0.95e-6 ? [1e-6, 'µm'] : m >= 0.95e-10 ? [1e-9, 'nm'] : m >= 0.95e-12 ? [1e-12, 'pm'] : [1e-15, 'fm'];
    const v = m / u[0];
    return `${v >= 9.5 ? Math.round(v / 10 ** Math.floor(Math.log10(v) - 0.5)) * 10 ** Math.floor(Math.log10(v) - 0.5) | 0 : v.toFixed(1)} ${u[1]}`;
  };

  let pos = 0, last = -1;
  const target = () => { const r = box.getBoundingClientRect(); return Q.clamp(-r.top / (r.height - innerHeight)); };
  const sim = Q.sim('c-zoom', {
    draw(g, w, h) {
      const p = this.pal, to = target();
      pos = this.live ? pos + (to - pos) * 0.14 : to;
      if (Math.abs(to - pos) > 1e-4) this.dirty = true;
      /* the size that fills about half the screen height right now */
      const size = sizeAt(pos), S = Math.min(h * 0.27, w * 0.3);
      const cx = w > 900 ? w * 0.64 : w * 0.5, cy = w > 900 ? h * 0.5 : h * 0.36;
      g.save(); g.translate(cx, cy);
      /* rulers: a ring for each power of ten */
      for (let k = -16; k <= -1; k++) {
        const r = 10 ** k / size * S;
        if (r < 24 || r > w * 1.4) continue;
        const a = Q.clamp((r - 24) / 90) * Q.clamp(2.4 - r / w * 1.8) * 0.34;
        g.strokeStyle = Q.a(p.light, a); g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
      }
      SIZES.forEach((s, i) => {
        const R = s / size * S;
        const first = i === 0 ? 1 : S * 0.1;
        if (R < first || R > S * 3.4) return;
        g.globalAlpha = Q.clamp((R - first) / (S * 0.22)) * Q.clamp((3.4 - R / S) / 1.5);
        if (g.globalAlpha > 0.004) draw[i](g, R, p, h, Q.reduced ? 0 : this.t);
        g.globalAlpha = 1;
      });
      g.restore();
      const sizeText = name(size);
      Q.say('zoom-size', sizeText);
      let i = 0, best = 9;
      SIZES.forEach((s, k) => { const d = Math.abs(Math.log10(s / size)); if (d < best) { best = d; i = k; } });
      const gap = size < 1.5e-11 && size > 9e-15;
      if ((gap ? 99 : i) !== last) {
        last = gap ? 99 : i;
        Q.$('zoom-what').textContent = gap ? 'Still inside the atom. Keep going. There is nothing here but electron cloud.' : i === 6 ? 'A proton, the centre of a hydrogen atom, about a millionth of a nanometre across. Almost all of your weight is made of these and their cousins, neutrons.' : rows[i];
      }
    }
  });
  addEventListener('scroll', () => { sim.dirty = true; }, { passive: true });
}
