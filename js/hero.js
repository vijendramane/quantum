/* The opening: one electron in a blend of two hydrogen states, and a button that measures it. */
{
  const el = Q.$('c-hero');
  const p = Q.palette(el);
  const cloud = new Q.Cloud(el, { gain: 17, pal: { pos: p.light, neg: Q.rgb('oklch(.6 .24 8)'), hot: Q.rgb('oklch(.95 .06 60)'), deep: Q.rgb('oklch(.24 .11 18)'), dot: [255, 236, 214] } });
  const L = Phys.radiusHolding(4, 3, 0.988) * 1.02;
  cloud.set(0, 4, 3, 2, L);
  cloud.set(1, 3, 2, 0, L * 0.86);
  cloud.wt = [0.88, 0.62];

  let count = 0, hit = null, back = 0;
  const sim = Q.sim(el, {
    raw: true,
    resize() {
      const wide = this.w > 900;
      cloud.off = wide ? [0.0, 0.13] : [0, 0.12];
      cloud.zoom = wide ? 1.12 : 1.12;
      cloud.resize();
    },
    step(dt) {
      if (!turn.held) cloud.yaw += dt * 0.13;
      cloud.phase += dt * 0.9;
      if (hit) {
        back += dt;
        /* snap to the point, hold, then let the wave spread out again */
        const a = back < 0.12 ? back / 0.12 : back < 0.75 ? 1 : 1 - Q.smooth((back - 0.75) / 1.3);
        cloud.spot = [...hit, Q.clamp(a)];
        if (back > 2.05) { hit = null; cloud.spot = [0, 0, 0, 0]; }
      }
    },
    draw() { cloud.draw(this.t, this.live); }
  });
  const turn = Q.turnable(el, cloud, () => { sim.dirty = true; });

  Q.click('hero-one', () => {
    const [at] = cloud.sample(1);
    hit = at; back = 0; count++;
    cloud.addPoints([at], sim.t);
    sim.kick(3);
    const r = Math.hypot(...at) * L * 0.0529;
    Q.say('hero-say', `Found it, ${r.toFixed(2)} nm from the centre. ${count === 1 ? 'Measure again and it will be somewhere else.' : `That makes ${count.toLocaleString('en')} measurements, all different.`}`);
  });
  Q.click('hero-many', () => {
    count += 500; hit = null; cloud.spot = [0, 0, 0, 0];
    cloud.addPoints(cloud.sample(500), sim.t, 1.6);
    sim.kick(4);
    Q.say('hero-say', `${count.toLocaleString('en')} measurements. Each one lands at random, yet together they draw the cloud.`);
  });

  /* The title is a wave: the width of each letter rises and falls as it passes. */
  const h1 = document.querySelector('.wave'), word = h1.textContent;
  h1.innerHTML = [...word].map(c => `<span aria-hidden="true">${c}</span>`).join('');
  const letters = [...h1.children];
  let em = 0;
  const set = t => letters.forEach((s, i) => {
    const v = Math.sin(t * 1.15 - i * 1.05) * 0.5 + 0.5;
    s.style.fontStretch = (52 + 96 * v).toFixed(1) + '%';
    s.style.fontWeight = (640 + 240 * v) | 0;
  });
  const fit = () => {
    /* average the width over one pass of the wave so the word fills the page without overflowing */
    h1.style.fontSize = '100px';
    let w = 0;
    for (let k = 0; k < 8; k++) { set(k * Math.PI / 4 / 1.15); w = Math.max(w, letters.reduce((s, l) => s + l.offsetWidth, 0)); }
    const cs = getComputedStyle(h1.parentElement), room = h1.parentElement.clientWidth - parseFloat(cs.paddingLeft) * 1.3;
    em = room / w * 100 / 0.985;
    h1.style.fontSize = em + 'px';
    set(sim.t);
  };
  fit();
  document.fonts.ready.then(fit);
  addEventListener('resize', fit);
  const step = sim.step;
  sim.step = function (dt) { step.call(this, dt); set(this.t); };
}
