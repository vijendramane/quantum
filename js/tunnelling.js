/* Solves the time-dependent Schroedinger equation for an electron hitting a wall. */
{
  const LEN = 14, N = 1400, X0 = 3.4, WALL = 7, E = 5, SIG = 0.62, DT = 0.0062, SPEED = 1.5, END = 6.1;
  const wave = new Phys.Wave1D(LEN, N);
  let V = 7, w = 0.15, done = 0, out = 0, wait = 0;
  /* the chance shown in the text: averaged over the packet's spread of energies */
  const odds = () => {
    const k0 = Math.sqrt(E / Phys.H2M), sk = 1 / (2 * SIG); let s = 0, n = 0;
    for (let q = -3.5; q <= 3.5; q += 0.05) { const g = Math.exp(-q * q / 2), k = k0 + q * sk; s += g * Phys.transmission(k * k * Phys.H2M, V, w); n += g; }
    return s / n;
  };
  const fire = () => { wave.packet(X0, SIG, E); wave.barrier(WALL, w, V); done = 0; wait = 0; };
  const sim = Q.sim('c-tun', {
    step(dt) {
      if (wave.t < END) { let n = Math.max(1, Math.round(dt * SPEED / DT)); n = Math.min(n, 14); while (n--) wave.step(DT); }
      else if ((wait += dt) > 1.6 && !Q.paused) fire();
    },
    draw(g, W, h) {
      const p = this.pal, small = W < 640, fs = small ? 14 : 17, base = h * 0.72, sx = W / LEN, A = h * 0.52, step = Math.max(1, Math.floor(N / W));
      const peak = 1 / (SIG * Math.sqrt(2 * Math.PI));
      /* the wall, as tall as its energy; the dashed line is the electron's own energy */
      const top = v => base - v / 12.6 * (base - h * 0.06), wx = WALL * sx, ww = Math.max(3, w * sx);
      const gr = g.createLinearGradient(0, top(V), 0, base); gr.addColorStop(0, Q.a(p.light, 0.95)); gr.addColorStop(1, Q.a(p.light, 0.5));
      g.fillStyle = gr; g.fillRect(wx, top(V), ww, base - top(V));
      g.setLineDash([3, 8]); Q.line(g, 0, top(E), W, top(E), p.dim, 1.6, 0.65); g.setLineDash([]);
      /* the wave, filled by probability with the ripples inside */
      const path = f => { g.beginPath(); g.moveTo(0, base); for (let i = 0; i < N; i += step) g.lineTo(i * wave.dx * sx, base - f(i)); g.lineTo(W, base); };
      const P = i => (wave.re[i] ** 2 + wave.im[i] ** 2) / peak;
      path(i => A * Math.min(1.9, P(i)) * 0.62); g.closePath(); g.fillStyle = Q.a(p.hot, 0.3); g.fill();
      g.beginPath(); for (let i = 0; i < N; i += step) g.lineTo(i * wave.dx * sx, base - A * Math.min(1.9, P(i)) * 0.62); g.strokeStyle = Q.a(p.hot); g.lineWidth = 3; g.stroke();
      g.beginPath(); for (let i = 0; i < N; i += step) g.lineTo(i * wave.dx * sx, base - A * 0.3 * wave.re[i] / Math.sqrt(peak) - A * 0.31 * Math.min(1.9, P(i))); g.strokeStyle = Q.a(p.light, 0.95); g.lineWidth = 1.6; g.stroke();
      Q.line(g, 0, base, W, base, p.ink, 3);
      /* a marble with the same energy, which never makes it */
      const lane = h * 0.89, v = 2 * Math.sqrt(Phys.H2M * E) / Phys.HBAR, r = small ? 9 : 13, hit = WALL * sx - r;
      let x = (X0 + v * wave.t) * sx; if (x > hit) x = 2 * hit - x;
      g.fillStyle = Q.a(p.light); g.fillRect(wx, h * 0.795, ww, h * 0.15);
      Q.line(g, 0, lane + r, W, lane + r, p.ink, 1.5, 0.55);
      const mg = g.createRadialGradient(x - r * 0.35, lane - r * 0.4, 1, x, lane, r); mg.addColorStop(0, '#fff'); mg.addColorStop(1, Q.a(p.light)); g.fillStyle = mg; g.beginPath(); g.arc(x, lane, r, 0, 7); g.fill();
      const pad = small ? 14 : W * 0.044;
      Q.text(g, small ? 'its energy' : "the electron's energy", pad, top(E) - 9, p.ink, { size: fs - 1 });
      Q.text(g, small ? 'electron' : 'an electron, as a wave', pad, base + fs + 7, p.ink, { size: fs });
      Q.text(g, small ? 'marble' : 'a marble, for comparison', pad, lane + r + fs + 5, p.ink, { size: fs });
      Q.text(g, 'the wall', wx + ww + 12, top(V) + fs, p.ink, { size: fs });
      if (wave.t > END * 0.8) {
        const a = Q.clamp((wave.t / END - 0.8) * 6), T = wave.probability(WALL + w, LEN), f = 'Anybody, sans-serif', S = small ? 26 : 46;
        Q.text(g, pct(1 - T), W * 0.25, h * 0.16 + (small ? 6 : 0), p.hot, { size: S, weight: 800, align: 'center', a, face: f });
        Q.text(g, 'bounced back', W * 0.25, h * 0.16 + fs + (small ? 14 : 12), p.ink, { size: fs, align: 'center', a });
        Q.text(g, pct(T), W * 0.78, h * 0.16 + (small ? 6 : 0), p.hot, { size: S, weight: 800, align: 'center', a, face: f });
        Q.text(g, 'got through', W * 0.78, h * 0.16 + fs + (small ? 14 : 12), p.ink, { size: fs, align: 'center', a });
      }
    }
  });
  const pct = v => v > 0.995 && v < 1 ? (v * 100).toFixed(1) + '%' : v < 0.0005 ? '<0.1%' : v < 0.1 ? (v * 100).toFixed(1) + '%' : Math.round(v * 100) + '%';
  const tell = () => {
    const T = odds();
    Q.$('tu-v-o').textContent = V.toFixed(1) + ' eV'; Q.$('tu-w-o').textContent = w.toFixed(2) + ' nm';
    Q.say('tu-say', T > 0.45 ? `About ${Math.round(T * 100)} in 100 electrons get through. The marble: none, ever.` : `About 1 in ${T > 0.09 ? (1 / T).toFixed(0) : Math.round(1 / T).toLocaleString('en')} electrons gets through. The marble: none, ever.`);
  };
  const change = () => { tell(); fire(); sim.kick(5.5); };
  Q.range('tu-v', (v, f) => { V = v; f || change(); });
  Q.range('tu-w', (v, f) => { w = v; f || change(); });
  Q.click('tu-fire', () => { fire(); sim.kick(5.5); });
  tell(); fire();
  if (Q.reduced) while (wave.t < END * 0.99) wave.step(DT);   /* a finished picture for readers who prefer no motion */
}
