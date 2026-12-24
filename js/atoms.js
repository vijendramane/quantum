/* Hydrogen's ladder. Every fall sends out one photon, which leaves a line on the spectrum below. */
{
  const LINES = {
    H: ['Hydrogen', [[656.3, 1], [486.1, 0.8], [434, 0.6], [410.2, 0.45]]],
    He: ['Helium', [[706.5, 0.35], [667.8, 0.6], [587.6, 1], [501.6, 0.65], [492.2, 0.4], [471.3, 0.35], [447.1, 0.65]]],
    Ne: ['Neon', [[703.2, 0.6], [692.9, 0.5], [667.8, 0.55], [659.9, 0.55], [650.7, 0.75], [640.2, 1], [638.3, 0.7], [633.4, 0.7], [626.6, 0.65], [621.7, 0.5], [616.4, 0.6], [614.3, 0.8], [609.6, 0.65], [607.4, 0.6], [603, 0.45], [594.5, 0.6], [588.2, 0.6], [585.2, 0.95], [540, 0.4]]],
    Na: ['Sodium', [[615.4, 0.3], [589.6, 1], [589, 1], [568.8, 0.4], [498.3, 0.25]]],
    Hg: ['Mercury', [[579.1, 0.75], [577, 0.75], [546.1, 1], [491.6, 0.25], [435.8, 0.9], [404.7, 0.6]]]
  };
  let at = 2, from = 2, move = 1, queue = [], flights = [], burnt = { 656.3: 0.7, 486.1: 0.4 }, compare = 'H', idle = 0, hold = 0;

  const seen = nm => nm > 380 && nm < 750;
  const jump = (to, idle) => {
    from = at; at = to; move = 0;
    const nm = Phys.jumpWavelength(from, to), down = to < from;
    if (down) {
      flights.push({ nm, t: 0, from, to, out: true });
      Q.say('at-say', `Fell from level ${from} to ${to}. Out came one photon of ${nm.toFixed(0)} nm, ${seen(nm) ? colour(nm) : nm < 380 ? 'ultraviolet, too energetic to see' : 'infrared, too weak to see'}.`, idle);
    } else {
      flights.push({ nm, t: 0, from, to, out: false });
      Q.say('at-say', `Climbed from level ${from} to ${to} by swallowing a ${nm.toFixed(0)} nm photon.`, idle);
    }
    mark();
  };
  const colour = nm => nm > 620 ? 'red' : nm > 590 ? 'orange' : nm > 560 ? 'yellow' : nm > 500 ? 'green' : nm > 470 ? 'blue-green' : nm > 425 ? 'deep violet-blue' : 'violet';
  const btns = [...document.querySelectorAll('[data-level]')];
  const mark = () => btns.forEach(b => b.setAttribute('aria-pressed', +b.dataset.level === at));

  const sim = Q.sim('c-atom', {
    geo() {
      const { w, h } = this, small = w < 640;
      const strip = { x: small ? 0 : w * 0.02, w: small ? w : w * 0.96, h: small ? 40 : 54, y: h - (small ? 132 : 168) };
      const top = h * 0.05, bottom = strip.y - (small ? 46 : 62);
      return { small, strip, x0: small ? 34 : w * 0.06, x1: small ? w * 0.72 : w * 0.8, y: n => top + (bottom - top) * (1 / n - 1 / 7.5) / (1 - 1 / 7.5) };
    },
    sx(nm) { const s = this.geo().strip; return s.x + (750 - nm) / 370 * s.w; },
    step(dt) {
      if (move < 1) move = Math.min(1, move + dt * 3.4);
      hold -= dt; idle += dt;
      if (move >= 1 && queue.length && idle > 0.75) { idle = 0; const q = queue.shift(); if (q !== at) jump(q); }
      else if (!queue.length && hold < 0 && idle > 1.5 && !Q.paused) {
        idle = 0;
        jump(at <= 2 && (at === 1 || Math.random() < 0.75) ? 3 + (Math.random() * 4 | 0) : at > 2 ? (Math.random() < 0.8 ? 2 : 1) : 1, true);
      }
      flights = flights.filter(f => {
        f.t += dt * (f.out ? 0.85 : 2.2);
        if (f.t >= 1 && f.out && seen(f.nm)) { const k = f.nm.toFixed(1); burnt[k] = Math.min(1, (burnt[k] || 0) + 0.4); f.flash = 1; }
        return f.t < 1;
      });
    },
    draw(g, w, h) {
      const G = this.geo(), { strip: s, small } = G, p = this.pal, fs = small ? 13.5 : 16;
      /* levels */
      for (let n = 1; n <= 6; n++) {
        const y = G.y(n), on = n === at;
        Q.line(g, G.x0, y, G.x1, y, on ? p.hot : p.light, on ? 3.5 : 2, on ? 1 : 0.62);
        const tight = n > 4;
        Q.text(g, tight && small && n === 5 ? '' : String(n), G.x0 - 13, y + 5, p.ink, { size: tight ? fs - 2 : fs, align: 'right' });
        if (n < 5) Q.text(g, Phys.levelEnergy(n).toFixed(1) + ' eV', G.x1 + 12, y + 5, p.dim, { size: fs - 1, weight: 500 });
      }
      Q.text(g, small ? 'free' : w < 1240 ? 'free above here' : 'above here the electron is free', G.x1 + 12, G.y(6) - 6, p.dim, { size: fs - 1, weight: 500 });
      /* electron, drawn as a cloud that widens as it climbs */
      const e = Q.smooth(move), ex = Q.lerp(G.x0, G.x1, 0.42), ey = Q.lerp(G.y(from), G.y(at), e), size = Q.lerp(from, at, e);
      if (move < 1) Q.line(g, ex, G.y(from), ex, ey, p.hot, 2, 0.5 * (1 - e));
      Q.glow(g, ex, ey, 26 + size * 8, p.light, 0.8); Q.glow(g, ex, ey, 20, p.hot, 1); Q.dot(g, ex, ey, 6.5, [255, 255, 255]);
      /* spectrum strips */
      const row = (y, H, lines, label) => {
        g.fillStyle = '#000'; g.fillRect(s.x, y, s.w, H);
        for (const [nm, a] of lines) {
          const x = this.sx(nm), c = Q.nm(nm);
          g.fillStyle = Q.a(c, a * 0.32); g.fillRect(x - 7, y, 14, H);
          g.fillStyle = Q.a(Q.mix(c, [255, 255, 255], 0.2 * a), Math.min(1, 0.3 + a)); g.fillRect(x - 1.5, y, 3, H);
        }
        Q.text(g, label, s.x + (small ? 8 : 0), y - 9, p.ink, { size: fs - 1 });
      };
      row(s.y, s.h, Object.entries(burnt).map(([k, v]) => [+k, v]), 'What this atom has sent out');
      const [name, lines] = LINES[compare];
      row(s.y + s.h + 34, small ? 26 : 34, lines, compare === 'H' ? 'Hydrogen, as measured in a lab' : `${name}, for comparison`);
      /* photons */
      for (const f of flights) {
        const y0 = (G.y(f.from) + G.y(f.to)) / 2, c = seen(f.nm) ? Q.mix(Q.nm(f.nm), [255, 255, 255], 0.2) : p.ink;
        const x0 = ex + 18, wl = Q.clamp(f.nm / 28, 6, 26);
        let X, Y;
        if (f.out && seen(f.nm)) { X = this.sx(f.nm); Y = s.y + 4; } else if (f.out) { X = w + 60; Y = y0 - 30; } else { X = ex; Y = y0; }
        const sx = f.out ? x0 : -30, sy = y0, L = Math.hypot(X - sx, Y - sy), dx = (X - sx) / L, dy = (Y - sy) / L;
        Q.photon(g, sx + (X - sx) * f.t, sy + (Y - sy) * f.t, dx, dy, c, { len: 58, wl, amp: 8, w: 2.6 });
        if (f.out && f.t > 0.12 && f.t < 0.8) Q.text(g, `${f.nm.toFixed(0)} nm`, sx + (X - sx) * f.t + 14, sy + (Y - sy) * f.t - 14, p.ink, { size: fs });
      }
    }
  });
  const send = (...q) => { hold = 7; queue.push(...q); idle = 9; sim.kick(2 + q.length * 1.8); };
  const only = (...q) => {
    queue = [];
    if (q.length === 1 && q[0] === at) { hold = 7; return Q.say('at-say', `The electron is already on level ${at}.`); }
    send(...q);
  };
  for (const b of btns) b.addEventListener('click', () => only(+b.dataset.level));
  /* "Try this" buttons press several levels in one go: the first press clears the queue, the rest join it */
  let pressed = -1e4;
  for (let n = 1; n < 7; n++) Q.actions['lvl' + n] = () => { const now = performance.now(); if (now - pressed > 50) queue = []; pressed = now; send(n); };
  sim.el.addEventListener('click', e => {
    const G = sim.geo(), y = e.offsetY;
    if (y > G.strip.y - 20) return;
    only([1, 2, 3, 4, 5, 6].reduce((b, n) => Math.abs(G.y(n) - y) < Math.abs(G.y(b) - y) ? n : b));
  });
  Q.click('at-zap', () => {
    const q = [4 + (Math.random() * 3 | 0)];
    let n = q[0];
    while (n > 1) { n = n > 2 && Math.random() < 0.55 ? 2 : 1 + (Math.random() * (n - 1) | 0); q.push(n); }
    only(...q);
  });
  Q.radio('at-el', (v, first) => { compare = v; first || sim.kick(1); });
  mark();
}
