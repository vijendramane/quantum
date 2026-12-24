/* Electrons filling seats from the bottom up, and the periodic table that results. */
{
  const EL = 'H Hydrogen,He Helium,Li Lithium,Be Beryllium,B Boron,C Carbon,N Nitrogen,O Oxygen,F Fluorine,Ne Neon,Na Sodium,Mg Magnesium,Al Aluminium,Si Silicon,P Phosphorus,S Sulfur,Cl Chlorine,Ar Argon,K Potassium,Ca Calcium,Sc Scandium,Ti Titanium,V Vanadium,Cr Chromium,Mn Manganese,Fe Iron,Co Cobalt,Ni Nickel,Cu Copper,Zn Zinc,Ga Gallium,Ge Germanium,As Arsenic,Se Selenium,Br Bromine,Kr Krypton'.split(',').map(s => s.split(' '));
  const place = z => z === 1 ? [1, 1] : z === 2 ? [1, 18] : z <= 10 ? [2, z <= 4 ? z - 2 : z + 8] : z <= 18 ? [3, z <= 12 ? z - 10 : z] : [4, z - 18];
  const NOBLE = { 2: 'helium', 10: 'neon', 18: 'argon', 36: 'krypton' }, ALK = [3, 11, 19];
  /* column of each orbital on the drawing, and its height on the energy scale */
  const ROWS = [['1s', 1, 0], ['2s', 1, 1], ['2p', 3, 1.42], ['3s', 1, 2.3], ['3p', 3, 2.72], ['4s', 1, 3.5], ['3d', 5, 3.72], ['4p', 3, 4.2]];
  let Z = 10, off = false, balls = [];

  const sim = Q.sim('c-pauli', {
    geo() {
      const { w, h } = this, small = w < 640, bw = Math.min(58, small ? w / 16.4 : w / 13.4), gap = bw * 0.22;
      const xs = { s: w * (small ? 0.135 : 0.12), p: w * (small ? 0.34 : 0.32), d: w * (small ? 0.625 : 0.64) }, y = e => h - 34 - e * (h - 34 - bw - 6) / 4.2;
      return { small, bw, gap, xs, y };
    },
    seats() {
      /* order within a shell: one arrow in each box first, then pair them up */
      const G = this.geo(), c = Phys.configuration(Z), out = [];
      for (const [name, n, e] of ROWS) {
        for (let i = 0; i < c[name]; i++) {
          const box = i % n, up = i < n;
          out.push({ x: G.xs[name[1]] + box * (G.bw + G.gap) + G.bw * (up ? 0.31 : 0.69), y: G.y(e) - G.bw / 2, up });
        }
      }
      return out;
    },
    aim() {
      const G = this.geo(), s = this.seats();
      while (balls.length < Z) balls.push({ x: this.w * (0.3 + 0.5 * Math.random()), y: -40 - Math.random() * 160, vx: 0, vy: 0 });
      balls.length = Z;
      balls.forEach((b, i) => {
        if (off) {
          const r = G.bw * 0.115 * Math.sqrt(i), a = i * 2.4;
          b.tx = G.xs.s + G.bw / 2 + Math.cos(a) * r; b.ty = G.y(0) - G.bw / 2 + Math.sin(a) * r; b.up = i % 2 === 0;
        } else { b.tx = s[i].x; b.ty = s[i].y; b.up = s[i].up; }
      });
    },
    resize() { this.aim(); for (const b of balls) { b.x = b.tx; b.y = b.ty; } },
    step(dt) {
      const k = 70, c = 11.5;
      for (const b of balls) { b.vx += ((b.tx - b.x) * k - b.vx * c) * dt; b.vy += ((b.ty - b.y) * k - b.vy * c) * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    },
    draw(g, w, h) {
      const G = this.geo(), p = this.pal, fs = G.small ? 13.5 : 16, c = Phys.configuration(Z);
      if (!balls.length) return;
      for (const [name, n, e] of ROWS) {
        const x = G.xs[name[1]], y = G.y(e), lit = off ? name === '1s' : c[name] > 0;
        for (let i = 0; i < n; i++) {
          const X = x + i * (G.bw + G.gap);
          g.fillStyle = Q.a(p.light, lit ? 0.17 : 0.05); g.fillRect(X, y - G.bw, G.bw, G.bw);
          Q.line(g, X, y, X + G.bw, y, p.light, 3, lit ? 1 : 0.4);
        }
        Q.text(g, name, x - 9, y - G.bw / 2 + 5, p.ink, { size: fs, align: 'right', a: lit ? 1 : 0.6, weight: 700 });
      }
      const ax = 12; Q.line(g, ax, h - 30, ax, 14, p.dim, 2, 0.7); Q.line(g, ax, 13, ax - 5, 23, p.dim, 2, 0.7); Q.line(g, ax, 13, ax + 5, 23, p.dim, 2, 0.7);
      Q.text(g, 'energy', ax + 14, 24, p.dim, { size: fs - 1 });
      const s = G.bw * 0.34;
      for (const b of balls) {
        Q.glow(g, b.x, b.y, G.bw * 0.5, p.light, 0.55);
        const d = b.up ? -1 : 1;
        Q.line(g, b.x, b.y - d * s, b.x, b.y + d * s, p.hot, G.small ? 2.4 : 4);
        g.beginPath(); g.moveTo(b.x, b.y + d * (s + 4)); g.lineTo(b.x - s * 0.42, b.y + d * s * 0.35); g.lineTo(b.x + s * 0.42, b.y + d * s * 0.35); g.fillStyle = Q.a(p.hot); g.fill();
      }
      if (!G.small) {
        const f = 'Anybody, sans-serif';
        Q.text(g, off ? 'No atoms' : EL[Z - 1][1], w, h - 74, p.ink, { size: 44, weight: 780, align: 'right', face: f });
        Q.text(g, off ? `${Z} electrons in one heap` : Object.entries(c).filter(([, v]) => v).map(([k, v]) => k + (v === 10 ? '¹⁰' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[v])).join(' '), w, h - 38, p.dim, { size: 21, align: 'right', weight: 500 });
      }
    }
  });
  const cells = EL.map(([s, name], i) => {
    const b = document.createElement('button'), [r, c] = place(i + 1);
    b.type = 'button'; b.textContent = s; b.setAttribute('aria-label', `${s}, ${name}`); b.title = name; b.style.gridArea = `${r}/${c}`;
    b.addEventListener('click', () => { const r = Q.$('pa-z'); r.value = i + 1; r.dispatchEvent(new Event('input', { bubbles: true })); });
    Q.$('pt').append(b); return b;
  });
  const outer = () => { const [, c] = place(Z); return c <= 2 ? c : c - 10; };
  const update = () => {
    cells.forEach((b, i) => { b.className = i + 1 === Z ? 'now' : i + 1 < Z ? 'in' : ''; b.setAttribute('aria-pressed', i + 1 === Z); });
    Q.$('pt').classList.toggle('dead', off);
    const name = EL[Z - 1][1], [, col] = place(Z);
    Q.$('pa-z-o').textContent = `${Z}, ${name.toLowerCase()}`;
    Q.say('pa-say', off ? 'Rule off. Every electron drops to the lowest seat, every atom acts the same, and the table means nothing.'
      : NOBLE[Z] ? `${name}: every seat in the shell is taken, so it hardly reacts with anything.`
      : ALK.includes(Z) ? `${name}: one lonely electron in a new shell. It gives it away at the first chance.`
      : Z === 1 ? 'Hydrogen: one electron, one empty seat beside it. It bonds with almost anything.'
      : Z === 30 ? 'Zinc: the five d boxes inside are now full.'
      : col > 2 && col < 13 ? `${name}: filling the five d boxes inside. Metals like this are good at sharing electrons.`
      : col === 17 ? `${name}: one seat short of full, and desperate to fill it.`
      : `${name}: ${outer()} electrons in the outer shell. They decide how it bonds.`);
    if (sim.w) sim.aim(); sim.kick(2.2);
  };
  Q.range('pa-z', (v, f) => { Z = v; f || update(); });
  Q.check('pa-off', (v, f) => { off = v; f || update(); });
  update();
}
