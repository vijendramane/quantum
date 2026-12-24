/* Grover's search over 16 boxes, one reflection at a time. */
{
  const N = 16;
  let amp, from, goal = [], t = 1, prize, rounds, looked, busy = false, show = [], mean = 0;
  const sim = Q.sim('c-gro', {
    step(dt) {
      if (t < 1) { t = Math.min(1, t + dt * 1.75); show = from.map((v, i) => Q.lerp(v, goal[0][i], Q.smooth(t))); }
      else if (goal.length > 1) { from = goal.shift(); t = 0; }
      else if (busy) { busy = false; amp = goal[0]; show = amp; ready(); if (auto > 0) { auto--; amplify(); } }
    },
    draw(g, w, h) {
      const p = this.pal, small = w < 640, fs = small ? 12.5 : 17, base = h * 0.47, S = h * 0.36, gap = small ? 3 : 10, W = small ? w : w - 78, bw = (W - gap * (N - 1)) / N;
      const v = busy ? show : amp;
      for (let i = 0; i < N; i++) {
        const x = i * (bw + gap), H = v[i] * S, me = i === prize;
        if (me) { const gr = g.createLinearGradient(0, base - H, 0, base); gr.addColorStop(0, Q.a(p.hot)); gr.addColorStop(1, Q.a(p.light)); Q.glow(g, x + bw / 2, base - H / 2, Math.max(bw, Math.abs(H)) * 0.95, p.light, 0.38); g.fillStyle = gr; }
        else g.fillStyle = Q.a(p.light, 0.5);
        g.fillRect(x, H > 0 ? base - H : base, bw, Math.max(2, Math.abs(H)));
        /* the box itself */
        const by = h * 0.89, bh = Math.min(bw, h * 0.1), open = looked === i;
        g.fillStyle = Q.a(p.light, open ? 0.12 : 0.28); g.fillRect(x, by, bw, bh);
        g.fillStyle = Q.a(p.light, 0.75); open ? (g.save(), g.translate(x, by), g.rotate(-0.5), g.fillRect(0, -bh * 0.24, bw, bh * 0.22), g.restore()) : g.fillRect(x, by - bh * 0.06, bw, bh * 0.22);
        if (me && (open || looked < 0)) star(g, x + bw / 2, by + bh * 0.62, Math.min(bw, bh) * 0.3, p.hot, open ? 1 : 0.85);
        const pc = v[i] * v[i] * 100;
        if (!small || me) Q.text(g, (pc < 9.95 ? pc.toFixed(1) : Math.round(pc)) + '%', x + bw / 2, H > 0 ? base - H - 9 : base - 9, me ? p.hot : p.dim, { size: me ? fs + 3 : fs - 3, weight: me ? 800 : 500, align: 'center' });
      }
      Q.line(g, 0, base, W, base, p.ink, 2, 0.8);
      const m = v.reduce((a, b) => a + b, 0) / N * S;
      g.setLineDash([6, 7]); Q.line(g, 0, base - m, W, base - m, p.hot, 1.6, 0.8); g.setLineDash([]);
      Q.text(g, busy && goal.length > 1 ? "First, turn the prize's wave upside down" : busy ? 'Then mirror every wave about the average' : `${rounds} ${rounds === 1 ? 'step' : 'steps'} so far`, 0, small ? 14 : 20, p.ink, { size: small ? 15 : 20, weight: 700 });
      if (!small) Q.text(g, 'average', W + 12, base - m + 5, p.hot, { size: 16 });
    }
  });
  const star = (g, x, y, r, c, a) => { g.beginPath(); for (let i = 0; i < 10; i++) { const k = i % 2 ? r * 0.45 : r, t = i / 10 * 6.283 - 1.571; g.lineTo(x + Math.cos(t) * k, y + Math.sin(t) * k); } g.closePath(); g.fillStyle = Q.a(c, a); g.fill(); };
  const chance = () => amp[prize] ** 2 * 100;
  const ready = () => {
    const c = chance();
    Q.say('gr-say', rounds === 0 ? 'Every box is equally likely: 6.3% each. The star marks the prize for you. The computer never gets to see it.'
      : rounds < 3 ? `The chance of finding the prize is now ${c.toFixed(0)}%.` : rounds === 3 ? `Now ${c.toFixed(0)}%. This is the moment to look.` : c > 90 ? `Back up to ${c.toFixed(0)}%. The waves swing up and down.` : `Overshot. Down to ${c.toFixed(0)}%. One step too many makes it worse.`);
  };
  let auto = 0;                              /* steps still to come from "Amplify three times" */
  const amplify = () => {
    if (busy) finish();
    if (looked >= 0) hide(prize);
    const a = Phys.groverFlip(amp, prize), b = Phys.groverReflect(a);
    from = amp; goal = [a, b]; t = 0; busy = true; rounds++; sim.kick(2 + auto * 2);
  };
  const finish = () => { amp = goal[goal.length - 1]; goal = [amp]; busy = false; };
  const hide = at => { prize = at ?? (Math.random() * N | 0); amp = Phys.groverStart(N); show = amp; goal = [amp]; rounds = 0; looked = -1; busy = false; t = 1; ready(); sim.kick(0.3); };
  Q.click('gr-amp', () => { auto = 0; amplify(); });
  Q.click('gr-reset', () => { auto = 0; hide(); });
  Q.click('gr-look', () => {
    auto = 0;
    if (looked >= 0) hide(prize);
    if (busy) finish();
    const was = chance(); let r = Math.random(), i = 0;
    while (i < N - 1 && (r -= amp[i] ** 2) > 0) i++;
    looked = i; amp = amp.map((_, k) => +(k === i)); show = amp; sim.kick(0.3);
    Q.say('gr-say', i === prize ? `Found it, in box ${i + 1}. The chance was ${was.toFixed(0)}%. Looking ends the wave, so hide the prize again to have another go.` : `Box ${i + 1} is empty. The chance of finding the prize was only ${was.toFixed(0)}%. Amplify first, then look.`);
  });
  Q.actions['gr-three'] = () => { amplify(); auto = 2; sim.kick(6); };
  hide(10);
}
