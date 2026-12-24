/* A laser: excited atoms, two mirrors, and photons that copy themselves. */
{
  let power = 0.6, atoms = [], photons = [], beam = [], out = 0, avg = 0, stage = 0;
  const MAX = 240, PUMP = 30;
  const sim = Q.sim('c-laser', {
    geo() { const { w, h } = this, x0 = w * 0.04, x1 = w * 0.7; return { x0, x1, y0: h * 0.2, y1: h * 0.8 }; },
    resize() {
      const G = this.geo(), n = Math.round(Q.clamp((G.x1 - G.x0) * (G.y1 - G.y0) / 3000, 36, 110));
      atoms = Array.from({ length: n }, (_, i) => ({ x: G.x0 + 24 + (G.x1 - G.x0 - 48) * ((i * 0.618034) % 1), y: G.y0 + 16 + (G.y1 - G.y0 - 32) * (i + 0.5) / n, on: Math.random() < 0.25, f: 0 }));
      if (this.was) {
        /* same light, new size */
        const [w, h] = this.was;
        for (const p of [...photons, ...beam]) { p.x *= this.w / w; p.y *= this.h / h; }
      } else if (!Q.reduced) for (let i = 0; i < 1000; i++) this.step(1 / 30);      /* already running when it first comes into view */
      this.was = [this.w, this.h];
    },
    step(dt) {
      /* pumping is shared among the atoms, so the beam starts at the same power on a phone and on a big screen */
      const G = this.geo(), v = this.w * 0.42, pump = dt * power * power * PUMP / atoms.length;
      for (const a of atoms) {
        a.f = Math.max(0, a.f - dt * 5);
        if (!a.on && Math.random() < pump) a.on = true;
        else if (a.on && Math.random() < dt * 0.17 && photons.length < MAX) {
          /* falls by itself: photon leaves in a random direction */
          a.on = false; a.f = 1;
          const t = Math.random() < 0.16 ? (Math.random() < 0.5 ? 0 : Math.PI) : Math.random() * 6.283;
          photons.push({ x: a.x, y: a.y, c: Math.cos(t), s: Math.sin(t), axis: Math.abs(Math.sin(t)) < 1e-6 });
        }
      }
      const born = [];
      photons = photons.filter(p => {
        const x = p.x; p.x += p.c * v * dt; p.y += p.s * v * dt;
        if (p.axis) {
          for (const a of atoms) if (a.on && Math.abs(a.y - p.y) < 13 && (a.x - x) * (a.x - p.x) <= 0 && Math.random() < 0.75 && photons.length + born.length < MAX) {
            /* set off by a passing photon: a perfect copy, going the same way */
            a.on = false; a.f = 1; born.push({ x: p.x - p.c * (20 + Math.random() * 90), y: Q.clamp(p.y + (Math.random() - 0.5) * 110, G.y0 + 10, G.y1 - 10), c: p.c, s: 0, axis: true });
          }
          if (p.x < G.x0) { p.x = G.x0; p.c = 1; }
          if (p.x > G.x1) {
            if (Math.random() < 0.2) { beam.push({ x: p.x, y: p.y }); out += 1; return false; }
            if (Math.random() < 0.05) return false;
            p.x = G.x1; p.c = -1;
          }
          return true;
        }
        return p.x > -20 && p.x < this.w + 20 && p.y > -20 && p.y < this.h + 20;
      });
      photons.push(...born);
      beam = beam.filter(b => (b.x += v * dt) < this.w + 40);
      out *= Math.exp(-dt * 0.8); this.out = out;
      /* the caption follows the average, and needs a clear change before it switches */
      this.avg = avg += (out - avg) * Math.min(1, dt / 2.5);
      if (stage < 2 && avg > UP[stage]) stage++; else if (stage > 0 && avg < UP[stage - 1] * 0.62) stage--;
      if ((this.told = (this.told || 0) + dt) > 0.8) { this.told = 0; tell(); }
    },
    draw(g, w, h) {
      const G = this.geo(), p = this.pal, small = w < 640, fs = small ? 14 : 17, H = G.y1 - G.y0, s = Q.clamp(out / 22);
      g.fillStyle = Q.a(p.deep, 0.75); g.fillRect(G.x0, G.y0, G.x1 - G.x0, H);
      /* the beam */
      const gr = g.createLinearGradient(0, G.y0, 0, G.y1); [[0, 0], [0.2, 0.55], [0.5, 1], [0.8, 0.55], [1, 0]].forEach(([k, a]) => gr.addColorStop(k, Q.a(p.hot, a * 0.72 * s)));
      g.fillStyle = gr; g.fillRect(G.x1, G.y0, w - G.x1, H);
      g.globalAlpha = 0.35; g.fillRect(G.x0, G.y0, G.x1 - G.x0, H); g.globalAlpha = 1;
      const r = small ? 5 : 8;
      for (const a of atoms) {
        if (a.f > 0) Q.glow(g, a.x, a.y, r * 4.5, p.hot, a.f);
        if (a.on) { Q.glow(g, a.x, a.y, r * 2.6, p.light, 0.75); Q.dot(g, a.x, a.y, r, p.light); }
        else { g.strokeStyle = Q.a(p.light, 0.7); g.lineWidth = 1.6; g.beginPath(); g.arc(a.x, a.y, r * 0.72, 0, 7); g.stroke(); }
      }
      const o = { len: small ? 24 : 34, wl: 8, amp: small ? 3 : 4.5, w: 2 };
      for (const q of photons) Q.photon(g, q.x, q.y, q.c, q.s, p.hot, { ...o, a: q.axis ? 0.95 : 0.6 });
      for (const b of beam) Q.photon(g, b.x, b.y, 1, 0, p.hot, o);
      g.fillStyle = Q.a(p.hot); g.fillRect(G.x0 - (small ? 7 : 12), G.y0 - 14, small ? 7 : 12, H + 28);
      g.fillStyle = Q.a(p.hot, 0.55); g.fillRect(G.x1, G.y0 - 14, small ? 5 : 8, H + 28);
      Q.text(g, 'mirror', G.x0 - (small ? 7 : 12), G.y1 + 14 + fs + 6, p.ink, { size: fs });
      Q.text(g, small ? 'leaky mirror' : 'mirror that leaks a little', G.x1 + 8, G.y1 + 14 + fs + 6, p.ink, { size: fs, align: small ? 'center' : 'right' });
      Q.text(g, 'the beam', w - (small ? 0 : 6), G.y0 - 12, p.ink, { size: fs, align: 'right' });
      if (!small) Q.text(g, 'filled: excited atom.  ring: resting atom', G.x0, G.y0 - 24, p.dim, { size: fs - 2, weight: 500 });
    }
  });
  const UP = [4.5, 16];
  const tell = () => Q.say('la-say', power < 0.03 ? 'No power, no light.' : stage === 0 ? 'A few atoms glow in all directions. No beam yet.' : stage === 1 ? 'Copies are starting to win. A faint beam leaks out.' : 'The photons march in step. This is laser light: one colour, one direction.');
  Q.range('la-p', (v, f) => { power = v / 100; Q.$('la-p-o').textContent = v + '%'; f || sim.kick(6); });
}
