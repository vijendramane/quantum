/* A particle in a box, then the full three-dimensional orbitals, both in ink on sodium yellow. */
{
  let n = 2, show = 'wave', mix = false, grains = [];
  const amp = (x, t) => {
    /* state n, or an equal blend of n and n + 1; energies go as n squared */
    const a = Math.sin(n * Math.PI * x), w = 0.55;
    if (!mix) { const p = n * n * w * t; return [a * Math.cos(p), -a * Math.sin(p)]; }
    const b = Math.sin((n + 1) * Math.PI * x), p = n * n * w * t, q = (n + 1) ** 2 * w * t, r = Math.SQRT1_2;
    return [r * (a * Math.cos(p) + b * Math.cos(q)), -r * (a * Math.sin(p) + b * Math.sin(q))];
  };
  const dens = (x, t) => { const [r, i] = amp(x, t); return r * r + i * i; };
  const pick = t => { for (;;) { const x = Math.random(); if (Math.random() * 2 < dens(x, t)) return x; } };

  const box = Q.sim('c-box', {
    clock: 0,
    step(dt) {
      this.clock += dt / Math.max(1, (mix ? 2 * n + 1 : n * n) / 5);
      if (!grains.length) this.seed();
      if (show === 'prob') for (const k of grains) if ((k.life -= dt) < 0) { k.x = pick(this.clock); k.y = Math.random(); k.life = 0.25 + Math.random() * 0.9; }
    },
    seed() { grains = Array.from({ length: 1500 }, () => ({ x: pick(this.clock), y: Math.random(), life: Math.random() })); },
    draw(g, w, h) {
      const p = this.pal, small = w < 640, wall = small ? 12 : 22, x0 = wall, x1 = w * (small ? 0.76 : 0.8), W = x1 - x0, mid = h * 0.5, A = h * 0.36, t = this.clock;
      if (!grains.length) this.seed();
      /* walls */
      g.fillStyle = Q.a(p.ink); g.fillRect(0, 0, wall, h); g.fillRect(x1, 0, wall, h); g.fillRect(0, h - 6, x1 + wall, 6);
      const N = 240, curve = f => { g.beginPath(); for (let i = 0; i <= N; i++) { const x = i / N; g.lineTo(x0 + x * W, f(x)); } };
      if (show === 'wave') {
        /* the outline the wave swings between, then the wave itself */
        for (const s of [1, -1]) { curve(x => mid + s * A * Math.sqrt(dens(x, t))); g.strokeStyle = Q.a(p.ink, 0.35); g.lineWidth = 1.5; g.setLineDash([5, 6]); g.stroke(); g.setLineDash([]); }
        Q.line(g, x0, mid, x1, mid, p.ink, 1.5, 0.5);
        const f = x => mid - A * amp(x, t)[0];
        curve(f); g.lineTo(x1, mid); g.lineTo(x0, mid); g.closePath(); g.fillStyle = Q.a(p.light, 0.22); g.fill();
        curve(f); g.strokeStyle = Q.a(p.ink); g.lineWidth = small ? 5 : 8; g.lineJoin = 'round'; g.stroke();
      } else {
        for (const k of grains) Q.dot(g, x0 + k.x * W, 8 + k.y * (h - 22), small ? 1.7 : 2.5, p.ink, Math.min(1, k.life * 5));
        curve(x => h - 6 - (h - 40) * dens(x, t) / (mix ? 2 : 1.06)); g.strokeStyle = Q.a(p.light); g.lineWidth = small ? 4 : 6; g.stroke();
        for (let k = 1; k < n && !mix; k++) {
          const x = x0 + k / n * W;
          g.strokeStyle = Q.a(p.light); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, 10); g.lineTo(x, h * 0.16); g.stroke();
          if (k === 1) { g.fillStyle = Q.a(p.ground); g.fillRect(x + 4, 8, small ? 84 : 142, 28); Q.text(g, small ? 'never here' : 'never found here', x + 10, 27, p.light, { size: small ? 14 : 17, weight: 700 }); }
        }
      }
      /* the ladder of energies this makes */
      const lx = x1 + wall + (small ? 12 : 34), lw = w - lx - (small ? 18 : 30), y = k => h - 14 - (h - 60) * k * k / 64;
      for (let k = 1; k <= 8; k++) {
        const on = k === n || (mix && k === n + 1);
        Q.line(g, lx, y(k), lx + lw, y(k), on ? p.light : p.ink, on ? 7 : 2.5, on ? 1 : 0.6);
        Q.text(g, String(k), lx + lw + 8, y(k) + 5, p.ink, { size: small ? 12 : 15, weight: on ? 800 : 500 });
      }
      Q.text(g, 'energy', lx, small ? 14 : 18, p.ink, { size: small ? 13 : 16 });
    }
  });
  const tell = () => {
    Q.$('bx-n-o').textContent = mix ? `${n} and ${n + 1}` : n;
    Q.say('bx-say', mix ? 'A blend of two levels. The cloud moves, because the two waves drift in and out of step.'
      : show === 'prob' ? (n === 1 ? 'Most likely in the middle, never at the walls.' : `${n} places to find it, and ${n - 1} ${n === 2 ? 'spot' : 'spots'} between them where it never turns up.`)
      : `${n} ${n === 1 ? 'hump fits' : 'humps fit'} between the walls. Nothing in between is allowed.`);
    grains = []; box.kick(5);
  };
  Q.range('bx-n', (v, f) => { n = v; f || tell(); });
  Q.radio('bx-show', (v, f) => { show = v; f || tell(); });
  Q.check('bx-mix', (v, f) => { mix = v; f || tell(); });
  tell();

  /* ---- orbitals ---- */
  const LIST = [
    ['1s', 1, 0, 0, 'The simplest shape there is: a ball. This is hydrogen at rest, and the inner pair in every other atom.'],
    ['2s', 2, 0, 0, 'A ball inside a shell, with an empty gap between them. Cut it open to see.'],
    ['2p', 2, 1, 0, 'Two lobes and an empty plane between. Carbon uses these to hold your body together.'],
    ['3s', 3, 0, 0, 'Three layers, like an onion. Sodium keeps its lonely outer electron here.'],
    ['3p', 3, 1, 0, 'Lobes within lobes. Chlorine, silicon and phosphorus fill these.'],
    ['3d z²', 3, 2, 0, 'Two lobes and a ring, all one electron.'],
    ['3d xy', 3, 2, -2, 'A four-leaf clover. Iron and copper owe their chemistry, and iron its magnetism, to 3d shapes.'],
    ['4d xz', 4, 2, 1, 'The clover again, with a second one nested inside it.'],
    ['4f z³', 4, 3, 0, 'Lobes and two rings. Shapes like this fill up in the rare earths used in strong magnets.'],
    ['4f xyz', 4, 3, -2, 'Eight lobes pointing to the corners of a cube.']
  ];
  const el = Q.$('c-orb');
  const cloud = new Q.Cloud(el, { ink: true, gain: 15, pal: { pos: Q.rgb('oklch(.36 .1 40)'), neg: Q.rgb('oklch(.55 .21 34)'), hot: Q.rgb('oklch(.86 .15 78)'), deep: Q.rgb('oklch(.17 .06 45)') } });
  let ch = 0, blend = 1, now = -1, baked = false;
  const load = (c, i) => { const [, a, l, m] = LIST[i]; cloud.set(c, a, l, m, Phys.radiusHolding(a, l, a === 1 ? 0.99 : 0.985) * 1.06); };
  const sim = Q.sim(el, {
    raw: true,
    resize() { cloud.zoom = 0.96; cloud.resize(); if (!baked) { baked = true; choose(5, true); } },
    step(dt) {
      if (!turn.held) cloud.yaw += dt * 0.22;
      if (blend < 1) { blend = Math.min(1, blend + dt * 1.5); cloud.phase += dt * 5 * (1 - blend); }
      this.weights();
    },
    weights() { const b = Q.smooth(blend), a = Math.sqrt(1 - b * b); cloud.wt = ch ? [a, b] : [b, a]; if (blend >= 1) cloud.phase = 0; },
    draw() { cloud.draw(this.t, this.live); }
  });
  const turn = Q.turnable(el, cloud, () => { sim.dirty = true; });
  const names = LIST.map(([name], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.addEventListener('click', () => choose(i)); Q.$('ob-pick').append(b); return b; });
  function choose(i, first) {
    if (i === now) return;
    now = i;
    if (first) { load(0, i); ch = 0; blend = 1; } else { ch = 1 - ch; load(ch, i); blend = Q.paused ? 1 : 0; }
    cloud.phase = 0; sim.weights();
    names.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    if (!first) sim.kick(2.5);
    Q.say('ob-say', LIST[i][4]);
  }
  names[5].setAttribute('aria-pressed', true);
  Q.check('ob-cut', (v, f) => { cloud.cut = +v; f || sim.kick(1); });
}
