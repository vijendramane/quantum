/* Photoelectric effect: photons arrive one by one, and only their colour decides
   whether an electron can leave. */
{
  const METALS = { sodium: ['Sodium', 2.3], calcium: ['Calcium', 2.87], zinc: ['Zinc', 4.3] };
  let nm = 480, lum = 0.6, metal = 'sodium', photons = [], electrons = [], bumps = [], due = 0, col = [255, 255, 255];

  const sim = Q.sim('c-photo', {
    resize() {
      this.top = this.h * 0.7;
      const gap = Math.max(30, this.w / 24);
      this.atoms = [];
      for (let r = 0; r < 4; r++) for (let x = (r % 2) * gap / 2 - gap / 2; x < this.w + gap; x += gap) this.atoms.push({ x, y: this.top + gap * 0.42 + r * gap * 0.86, r: gap * 0.36, hit: 0 });
      this.gap = gap;
      photons = []; electrons = [];
      /* start mid-flow */
      if (!Q.reduced) for (let i = 0; i < 90; i++) this.step(1 / 30);
    },
    step(dt) {
      const { w, h, top } = this, E = Phys.photonEnergy(nm), K = E - METALS[metal][1];
      const dx = 0.5, dy = 0.866;
      due += dt * (0.8 + 24 * lum);
      while (due > 1) {
        due--;
        const x = w * (0.36 + 0.38 * Math.random());
        photons.push({ x: x - dx / dy * (top + 60), y: -60 });
      }
      const v = h * 1.05;
      photons = photons.filter(p => {
        p.x += dx * v * dt; p.y += dy * v * dt;
        if (p.y < top) return true;
        const a = this.atoms.reduce((b, c) => c.y < top + this.gap * 0.6 && Math.abs(c.x - p.x) < Math.abs(b.x - p.x) ? c : b);
        a.hit = 1;
        if (K > 0 && Math.random() < 0.75) {
          const s = h * (0.2 + 0.36 * Math.sqrt(K)), ang = (Math.random() - 0.35) * 1.3;
          electrons.push({ x: a.x, y: top, vx: Math.sin(ang) * s, vy: -Math.cos(ang) * s, trail: [] });
        }
        return false;
      });
      electrons = electrons.filter(e => {
        e.trail.push([e.x, e.y]); if (e.trail.length > 12) e.trail.shift();
        e.x += e.vx * dt; e.y += e.vy * dt;
        return e.y > -30 && e.x > -30 && e.x < w + 30;
      });
      for (const a of this.atoms) a.hit = Math.max(0, a.hit - dt * 3.4);
    },
    draw(g, w, h) {
      const { top, pal: p } = this;
      /* beam */
      const slope = 0.5 / 0.866, x0 = w * 0.34, x1 = w * 0.76;
      const gr = g.createLinearGradient(0, 0, 0, top);
      gr.addColorStop(0, Q.a(col, 0.05 + 0.5 * lum)); gr.addColorStop(1, Q.a(col, 0.03 + 0.26 * lum));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - slope * top, 0); g.lineTo(x1 - slope * top, 0); g.lineTo(x1, top); g.lineTo(x0, top); g.fill();
      /* metal */
      g.fillStyle = Q.a(p.deep); g.fillRect(0, top, w, h - top);
      g.fillStyle = Q.a(col, 0.35 + 0.5 * lum); g.fillRect(x0, top, x1 - x0, 3);
      for (const a of this.atoms) {
        const j = a.hit * 3, x = a.x + (Math.random() - 0.5) * j, y = a.y + (Math.random() - 0.5) * j;
        Q.dot(g, x, y, a.r, Q.mix(p.ground, p.light, 0.24 + 0.1 * a.hit));
        Q.dot(g, x - a.r * 0.25, y - a.r * 0.28, a.r * 0.5, Q.mix(p.ground, p.light, 0.42 + 0.3 * a.hit), 0.8);
        if (a.hit > 0.02) Q.glow(g, x, y, a.r * 3, col, a.hit * 0.65);
      }
      const wl = 5 + nm / 750 * 15;
      for (const q of photons) Q.photon(g, q.x, q.y, 0.5, 0.866, Q.mix(col, [255, 255, 255], 0.35), { len: 54, wl, amp: 7 });
      for (const e of electrons) {
        e.trail.forEach(([x, y], i) => Q.dot(g, x, y, 1 + i * 0.22, p.hot, i / 30));
        Q.glow(g, e.x, e.y, 17, p.hot, 0.8); Q.dot(g, e.x, e.y, 4.6, [255, 255, 255]);
      }
      const s = w < 520 ? 14 : 16;
      Q.text(g, METALS[metal][0], w - 18, h - 16, p.ink, { size: s, align: 'right' });
      if (electrons.length) {
        const e = electrons.find(k => k.y < top * 0.75 && k.y > 40 && k.x < w - 110 && k.x > 10);
        if (e) Q.text(g, 'electron', e.x + 13, e.y + 5, p.ink, { size: s - 1, a: 0.9 });
      }
    }
  });

  const update = () => {
    const E = Phys.photonEnergy(nm), [name, W] = METALS[metal], K = E - W;
    col = Q.nm(nm);
    if (nm < 380) col = Q.mix(col, [255, 255, 255], 0.12);
    Q.$('ph-nm-o').textContent = `${nm} nm${nm < 380 ? ', ultraviolet' : ''}`;
    Q.$('ph-lum-o').textContent = Math.round(lum * 100) + '%';
    Q.$('ph-e').textContent = E.toFixed(2) + ' eV'; Q.$('ph-w').textContent = W.toFixed(2) + ' eV';
    Q.$('ph-wl').textContent = name + ' holds on with';
    Q.$('ph-ebar').style.cssText = `--w:${E / 5 * 100}%;--c:${Q.a(Q.mix(col, [255, 255, 255], 0.2))}`;
    Q.$('ph-wbar').style.cssText = `--w:${W / 5 * 100}%`;
    Q.say('ph-say', K <= 0 ? `Not enough. No electrons leave, however bright you make it.`
      : K < 0.35 ? 'Just enough. Electrons crawl out.'
      : K < 1.2 ? 'Enough, with some to spare. Electrons fly out.' : 'Far more than enough. Electrons shoot out.');
    sim.kick(5);
  };
  Q.range('ph-nm', (v, first) => { nm = v; first || update(); });
  Q.range('ph-lum', (v, first) => { lum = v / 100; first || update(); });
  Q.radio('ph-metal', (v, first) => { metal = v; first || update(); });
  update();
}
