/* Pairs of photons, two filters, and the game no ordinary team can win as often. */
{
  let a = 0, b = 0, pairs = [], due = 0.6, n = 0, na = 0, nb = 0, same = 0, lamp = [null, null];
  const wrap = d => { d = Math.abs(d) % 180; return d > 90 ? 180 - d : d; };
  const count = r => { n++; na += r[0]; nb += r[1]; same += r[0] === r[1]; };
  const show = () => {
    const pc = v => n ? Math.round(v / n * 100) + '%' : '–';
    Q.$('en-ta').textContent = pc(na); Q.$('en-tb').textContent = pc(nb); Q.$('en-ts').textContent = pc(same);
  };
  const sim = Q.sim('c-ent', {
    geo() { const { w, h } = this; return { y: h * 0.47, ax: w * 0.2, bx: w * 0.8, R: Math.min(h * 0.27, w * 0.115) }; },
    step(dt) {
      const G = this.geo();
      due -= dt;
      if (due < 0) { due = 0.85; pairs.push({ t: 0, r: Phys.measurePair(a, b), done: false }); }
      pairs = pairs.filter(p => {
        p.t += dt * 0.62;
        if (p.t > 0.7 && !p.done) { p.done = true; count(p.r); show(); lamp = [{ ok: p.r[0], t: 1 }, { ok: p.r[1], t: 1 }]; }
        return p.t < 1.15;
      });
      for (const l of lamp) if (l) l.t = Math.max(0, l.t - dt * 1.3);
    },
    draw(g, w, h) {
      const G = this.geo(), p = this.pal, small = w < 640, fs = small ? 14 : 18, cx = w / 2;
      Q.line(g, 0, G.y, w, G.y, p.light, 1.5, 0.35);
      /* what joins them, drawn faint: one shared wave, not a signal */
      for (const q of pairs) {
        const d = Math.min(q.t / 0.7, 1) * (cx - G.ax), fade = q.done ? Q.clamp(1 - (q.t - 0.7) * 9) : 1;
        if (fade > 0) {
          g.beginPath();
          for (let i = 0; i <= 160; i++) { const x = cx - d + i / 160 * 2 * d; g.lineTo(x, G.y + Math.sin((x - cx) * 0.05) * Math.sin(this.t * 6) * 13 * Math.sin(Math.PI * i / 160)); }
          g.strokeStyle = Q.a(p.light, 0.5 * fade); g.lineWidth = 2; g.stroke();
        }
      }
      /* source crystal */
      const s = small ? 13 : 22; Q.glow(g, cx, G.y, s * 3.6, p.light, 0.65 + 0.35 * Q.clamp(1 - due * 0));
      g.beginPath(); g.moveTo(cx, G.y - s * 1.35); g.lineTo(cx + s, G.y); g.lineTo(cx, G.y + s * 1.35); g.lineTo(cx - s, G.y); g.closePath(); g.fillStyle = Q.a(p.hot); g.fill();
      g.beginPath(); g.moveTo(cx, G.y - s * 1.35); g.lineTo(cx + s, G.y); g.lineTo(cx, G.y + s * 0.2); g.closePath(); g.fillStyle = Q.a(p.light, 0.8); g.fill();
      [[G.ax, a, 'Asha', lamp[0], -1], [G.bx, b, 'Ben', lamp[1], 1]].forEach(([x, ang, name, l, side]) => {
        const R = G.R, hit = l && l.t > 0 ? l.t : 0;
        if (hit) Q.glow(g, x, G.y, R * 2.1, l.ok ? p.hot : p.deep, hit * (l.ok ? 0.8 : 0.9));
        g.fillStyle = Q.a(Q.mix(p.deep, p.light, hit && l.ok ? 0.35 * hit : 0.08)); g.beginPath(); g.arc(x, G.y, R, 0, 7); g.fill();
        /* the filter's slots, turned to its angle */
        g.save(); g.beginPath(); g.arc(x, G.y, R - 4, 0, 7); g.clip(); g.translate(x, G.y); g.rotate(ang * Math.PI / 180);
        for (let k = -7; k <= 7; k++) Q.line(g, k * R / 6.2, -R, k * R / 6.2, R, p.light, 1.7, 0.75);
        g.restore();
        const dx = Math.sin(ang * Math.PI / 180), dy = -Math.cos(ang * Math.PI / 180);
        Q.line(g, x - dx * R, G.y - dy * R, x + dx * R * 1.16, G.y + dy * R * 1.16, p.hot, 4); Q.dot(g, x + dx * R * 1.16, G.y + dy * R * 1.16, small ? 6 : 9, p.hot);
        g.strokeStyle = Q.a(p.hot); g.lineWidth = 3; g.beginPath(); g.arc(x, G.y, R, 0, 7); g.stroke();
        Q.text(g, name, x, G.y + R + fs + (small ? 16 : 24), p.ink, { size: fs + 3, weight: 700, align: 'center' });
        if (l) Q.text(g, l.ok ? 'passed' : 'blocked', x, G.y + R + fs * 2 + (small ? 22 : 32), p.hot, { size: fs, align: 'center', a: 0.35 + 0.65 * l.t });
      });
      for (const q of pairs) {
        for (const [side, ok, X] of [[-1, q.r[0], G.ax], [1, q.r[1], G.bx]]) {
          if (q.done && !ok) continue;
          const x = q.t <= 0.7 ? cx + side * (cx - G.ax) * q.t / 0.7 : X + side * (q.t - 0.7) / 0.45 * (w * 0.24);
          Q.photon(g, x, G.y, side, 0, p.hot, { len: small ? 34 : 56, wl: 10, amp: small ? 6 : 9, w: small ? 2 : 2.8 });
        }
      }
      const diff = wrap(a - b);
      Q.text(g, `${diff}° apart`, cx, G.y + G.R + fs + (small ? 16 : 24), p.dim, { size: fs, align: 'center' });
    }
  });
  const change = () => {
    n = na = nb = same = 0; lamp = [null, null]; pairs = []; due = 0.1; show();
    const d = wrap(a - b);
    Q.$('en-a-o').textContent = a + '°'; Q.$('en-b-o').textContent = b + '°';
    Q.say('en-say', d === 0 ? 'Same angle. Two coin tosses that always match.' : d === 90 ? 'Right angles. Two coin tosses that never match.' : d === 45 ? 'Halfway. The two results have nothing to do with each other.' : `${d}° apart. They should agree about ${Math.round(Phys.agree(a, b) * 100)}% of the time.`);
    sim.kick(6);
  };
  Q.range('en-a', (v, f) => { a = v; f || change(); });
  Q.range('en-b', (v, f) => { b = v; f || change(); });
  Q.click('en-lots', () => { for (let i = 0; i < 1000; i++) count(Phys.measurePair(a, b)); show(); sim.kick(2); });
  change();

  /* ---- the game ---- */
  let play = [], left = 0, wins = [0, 0];
  const game = Q.sim('c-game', {
    step() {
      for (let i = 0; i < 4 && left > 0; i++, left--) {
        wins[0] += Phys.gameRound(false).win; wins[1] += Phys.gameRound(true).win;
        play.push([wins[0] / (play.length + 1), wins[1] / (play.length + 1)]);
        if (left === 1) tell();
      }
    },
    draw(g, w, h) {
      const p = this.pal, small = w < 520, fs = small ? 14 : 17, x0 = small ? 44 : 58, x1 = w - 4, y0 = h - 40, y1 = 18, lo = 0.5, hi = 1;
      const y = v => y0 - (Q.clamp(v, lo, hi) - lo) / (hi - lo) * (y0 - y1), N = Math.max(300, play.length), x = i => x0 + i / N * (x1 - x0);
      for (const v of [0.5, 0.6, 0.7, 0.8, 0.9, 1]) { Q.line(g, x0, y(v), x1, y(v), p.light, 1, 0.22); Q.text(g, v * 100 + '%', x0 - 9, y(v) + 5, p.dim, { size: fs - 2, align: 'right', weight: 500 }); }
      g.fillStyle = Q.a(p.light, 0.13); g.fillRect(x0, y(1), x1 - x0, y(0.75) - y(1));
      g.setLineDash([7, 6]); Q.line(g, x0, y(0.75), x1, y(0.75), p.ink, 2.5); g.setLineDash([]);
      Q.text(g, small ? 'long-run limit, any plan' : 'long-run limit for any plan: 75%', x0 + (x1 - x0) * 0.3, y0 - 12, p.ink, { size: fs });
      { const X = x0 + (x1 - x0) * 0.3 + 14; Q.line(g, X, y0 - 12 - fs - 2, X, y(0.75) + 4, p.ink, 1.5, 0.6); }
      Q.text(g, 'rounds played: ' + play.length, x1, h - 10, p.dim, { size: fs - 1, align: 'right', weight: 500 });
      if (!play.length) return;
      for (const k of [0, 1]) {
        g.beginPath(); play.forEach((v, i) => g.lineTo(x(i + 1), y(v[k])));
        g.strokeStyle = Q.a(k ? p.hot : p.light, k ? 1 : 0.85); g.lineWidth = k ? 5 : 3; g.lineJoin = 'round'; g.stroke();
        const last = play[play.length - 1][k], X = x(play.length); Q.dot(g, X, y(last), k ? 7 : 5, k ? p.hot : p.light);
        if (play.length > 40) Q.text(g, `${k ? 'with entangled pairs' : 'best plan'}: ${Math.round(last * 100)}%`, Math.max(X - 8, x0 + 190), k ? y(last) - 26 : Math.max(y(last), y(0.75)) + 34, k ? p.hot : p.light, { size: fs + 2, weight: 700, align: 'right' });
      }
    }
  });
  const tell = () => { const [c, q] = wins.map(v => Math.round(v / play.length * 100)); Q.say('ga-say', `After ${play.length} rounds: best plan ${c}%, entangled pairs ${q}%.${play.length < 700 ? ' Play more rounds to iron out the luck.' : ' Luck has evened out, and the gap stays.'}`); };
  const run = () => { left += 300; game.kick(3); Q.say('ga-say', 'Playing…'); };
  Q.click('ga-run', run);
  Q.click('ga-reset', () => { play = []; wins = [0, 0]; left = 0; game.kick(0.2); Q.say('ga-say', 'Two teams, same referee. Ready when you are.'); });
  /* open with a game already under way */
  for (let i = 0; i < 600; i++) { wins[0] += Phys.gameRound(false).win; wins[1] += Phys.gameRound(true).win; play.push([wins[0] / (i + 1), wins[1] / (i + 1)]); }
  tell();
}
