/* The cat in the box, and a qubit on its sphere. */
{
  /* ---- cat ---- */
  const svg = Q.$('cat');
  const css = getComputedStyle(svg), c = k => css.getPropertyValue('--' + k).trim();
  const awake = `
    <path d="M262 326c-14-46-8-92 14-124-10-22-12-52-8-76 14 6 28 16 38 28 12-3 26-3 38 0 10-12 24-22 38-28 4 24 2 54-8 76 26 34 34 82 22 124z"/>
    <path d="M392 322c34 4 62-12 62-42 0-22-18-30-30-22" fill="none" stroke-width="17" stroke-linecap="round"/>
    <g class="eyes"><ellipse cx="303" cy="186" rx="10" ry="12"/><ellipse cx="347" cy="186" rx="10" ry="12"/><rect x="301" y="177" width="4" height="18" rx="2"/><rect x="345" y="177" width="4" height="18" rx="2"/></g>
    <path class="line" d="M319 204h12l-6 7zM325 211v6M325 217c-4 6-11 6-14 2M325 217c4 6 11 6 14 2M286 204l-30-6M286 211l-30 4M364 204l30-6M364 211l30 4M301 326v-34M349 326v-34"/>`;
  const asleep = `
    <path d="M196 326c-14-44 18-92 86-98 44-4 82 6 110 30 6-12 16-20 28-24 4 10 6 18 5 27 9 3 17 8 22 14 9-3 18-4 28-3-1 12-6 22-14 30 5 15-4 24-24 24z"/>
    <path d="M204 318c30 14 90 14 150 6" fill="none" stroke-width="19" stroke-linecap="round"/>
    <path class="line" d="M404 292c4 5 11 5 15 0M436 296c4 5 11 5 15 0M425 304l4 4 4-4M262 252c-18 8-28 24-28 42M326 300c10-10 26-14 40-10"/>`;
  svg.insertAdjacentHTML('beforeend', `
    <style>
      #cat .cat-a,#cat .cat-b{fill:${c('deep')};stroke:${c('deep')};transition:opacity .35s}
      #cat .eyes ellipse{fill:${c('light')};stroke:none}#cat .eyes rect{fill:${c('deep')};stroke:none}
      #cat .line{fill:none;stroke:${c('light')};stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
      #cat .lid{transform-box:fill-box;transform-origin:0% 100%;transition:transform .55s cubic-bezier(.3,1.3,.5,1)}
      #cat.open .lid{transform:translate(-26px,-22px) rotate(-58deg)}
      #cat .z{font:800 40px Anybody,sans-serif;fill:${c('hot')};opacity:0;transition:opacity .4s}
      #cat.open.b .z{opacity:1}
      #cat .q{animation:qa 2.6s ease-in-out infinite}#cat .cat-b.q{animation-name:qb}
      @keyframes qa{0%,100%{opacity:.72;transform:translateX(-5px)}50%{opacity:.2;transform:translateX(5px)}}
      @keyframes qb{0%,100%{opacity:.2;transform:translateX(5px)}50%{opacity:.72;transform:translateX(-5px)}}
      #cat.still .q{animation-play-state:paused;opacity:.45}
    </style>
    <path d="M150 96h340v240H150z" fill="${c('light')}" opacity=".92"/>
    <path d="M150 96h340v240H150z" fill="none" stroke="${c('hot')}" stroke-width="5"/>
    <g class="cat-a q">${awake}</g><g class="cat-b q">${asleep}</g>
    <g><path d="M128 336h384v34a8 8 0 0 1-8 8H136a8 8 0 0 1-8-8z" fill="${c('hot')}"/><path d="M128 336h384v12H128z" fill="${c('deep')}" opacity=".25"/></g>
    <g class="lid"><rect x="132" y="68" width="376" height="32" rx="4" fill="${c('hot')}"/><rect x="132" y="90" width="376" height="10" fill="${c('deep')}" opacity=".25"/></g>
    <g><text class="z" x="458" y="236">z</text><text class="z" x="490" y="196" style="font-size:54px;transition-delay:.15s">z</text><text class="z" x="534" y="146" style="font-size:72px;transition-delay:.3s">Z</text></g>`);
  const A = svg.querySelector('.cat-a'), B = svg.querySelector('.cat-b');
  let open = false, tally = [0, 0];
  const shut = () => {
    open = false; svg.classList.remove('open', 'b');
    for (const k of [A, B]) { k.classList.add('q'); k.style.opacity = ''; }
    Q.$('cat-open').textContent = 'Open the box';
    Q.$('cat-t').textContent = 'A closed box with a cat that is both awake and asleep';
    Q.say('cat-say', 'Box closed. On paper, the cat is awake and asleep.');
  };
  const score = () => `So far: ${tally[0]} awake, ${tally[1]} asleep.`;
  Q.click('cat-open', () => {
    if (open) return shut();
    open = true;
    const b = Math.random() < 0.5; tally[+b]++;
    for (const k of [A, B]) k.classList.remove('q');
    A.style.opacity = b ? 0 : 1; B.style.opacity = b ? 1 : 0;
    svg.classList.add('open'); svg.classList.toggle('b', b);
    Q.$('cat-open').textContent = 'Close it and wait an hour';
    Q.$('cat-t').textContent = `An open box with a cat that is ${b ? 'asleep' : 'awake'}`;
    Q.say('cat-say', `${b ? 'Asleep.' : 'Awake.'} One plain answer, never a blur. ${score()}`);
  });
  Q.click('cat-ten', () => {
    for (let i = 0; i < 100; i++) tally[+(Math.random() < 0.5)]++;
    Q.say('cat-say', `One hundred boxes, one hundred plain answers. ${score()}`);
  });
  Q.catMotion = () => svg.classList.toggle('still', Q.paused);

  /* ---- qubit ---- */
  let th = Math.PI / 2, ph = 0.6, goal = null, view = 0.42, hist = null, snap = 0;
  /* the arrow may still be swinging, but the state has already changed */
  const p0 = () => Math.cos((goal ? goal[0] : th) / 2) ** 2;
  const sim = Q.sim('c-bloch', {
    step(dt) {
      if (goal) {
        const k = 1 - Math.exp(-dt * 11);
        th += (goal[0] - th) * k; ph += (goal[1] - ph) * k;
        if (Math.abs(goal[0] - th) + Math.abs(goal[1] - ph) < 0.006) { [th, ph] = goal; goal = null; }
      } else if (!held && th > 0.05 && th < 3.09) ph += dt * 0.25;     /* free precession */
      snap = Math.max(0, snap - dt * 1.6);
    },
    proj(x, y, z) {
      /* z is up; look from slightly above */
      const c = Math.cos(view), s = Math.sin(view), R = Math.min(this.w, this.h) * 0.36;
      return [this.w / 2 + x * R, this.h / 2 - (z * c + y * s) * R, y * c - z * s];
    },
    draw(g, w, h) {
      const p = this.pal, R = Math.min(w, h) * 0.36, cx = w / 2, cy = h / 2;
      const gr = g.createRadialGradient(cx - R * 0.35, cy - R * 0.45, R * 0.05, cx, cy, R);
      gr.addColorStop(0, Q.a(p.light, 0.34)); gr.addColorStop(0.7, Q.a(p.light, 0.1)); gr.addColorStop(1, Q.a(p.light, 0.24));
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      g.strokeStyle = Q.a(p.light, 0.9); g.lineWidth = 2; g.stroke();
      const ring = (f, a, lw = 1.3) => {
        for (let i = 0; i < 72; i++) {
          const A = this.proj(...f(i / 72 * 6.2832)), B = this.proj(...f((i + 1) / 72 * 6.2832));
          Q.line(g, A[0], A[1], B[0], B[1], p.light, lw, A[2] > 0 ? a * 0.3 : a);
        }
      };
      for (const t of [0.6, 1.05, 2.09, 2.54]) ring(a => [Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)], 0.32);
      for (let k = 0; k < 4; k++) ring(a => [Math.sin(a) * Math.cos(k * 0.785), Math.sin(a) * Math.sin(k * 0.785), Math.cos(a)], 0.26);
      ring(a => [Math.cos(a), Math.sin(a), 0], 0.95, 2.4);
      const top = this.proj(0, 0, 1), bot = this.proj(0, 0, -1), o = this.proj(0, 0, 0);
      Q.line(g, top[0], top[1], bot[0], bot[1], p.ink, 1.5, 0.5);
      const v = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)], q = this.proj(...v);
      const foot = this.proj(0, 0, v[2]);
      g.setLineDash([4, 6]); Q.line(g, q[0], q[1], foot[0], foot[1], p.hot, 2, 0.8); g.setLineDash([]);
      Q.dot(g, foot[0], foot[1], 5, p.hot);
      Q.line(g, o[0], o[1], q[0], q[1], p.hot, 7);
      Q.glow(g, q[0], q[1], 46 + 70 * snap, p.light, 0.9); Q.dot(g, q[0], q[1], 14, p.hot);
      const f = 'Anybody, sans-serif', S = Math.max(22, R * 0.17);
      Q.text(g, '0', top[0], cy - R - 13, p.ink, { size: S, weight: 800, align: 'center', face: f });
      Q.text(g, '1', bot[0], cy + R + S + 2, p.ink, { size: S, weight: 800, align: 'center', face: f });
      if (hist) {
        const bw = Math.min(54, w * 0.09), H = h * 0.42, y = h * 0.72;
        [[hist[0], '0', w * 0.02], [hist[1], '1', w * 0.98 - bw]].forEach(([k, s, x]) => {
          const n = k / 100 * H; g.fillStyle = Q.a(p.light, 0.95); g.fillRect(x, y - n, bw, n);
          Q.line(g, x, y, x + bw, y, p.ink, 2);
          Q.text(g, String(k), x + bw / 2, y - n - 9, p.ink, { size: 19, weight: 700, align: 'center' });
          Q.text(g, 'read ' + s, x + bw / 2, y + 22, p.dim, { size: 14, align: 'center' });
        });
      }
    }
  });
  const odds = () => {
    const a = Math.round(p0() * 100), el = Q.$('bl-odds');
    el.style.setProperty('--w', a + '%'); el.classList.toggle('low', a < 20); el.classList.toggle('high', a > 82);
    Q.$('bl-p0').textContent = `0: ${a}%`; Q.$('bl-p1').textContent = `1: ${100 - a}%`;
  };
  const tell = () => { const a = Math.round(p0() * 100); Q.say('bl-say', a > 98 ? 'Pure 0. You will read 0 every time.' : a < 2 ? 'Pure 1. You will read 1 every time.' : a > 45 && a < 55 ? 'Even blend. A measurement is a fair coin toss.' : `Leaning towards ${a > 50 ? 0 : 1}, but not certain.`); };
  let held = false;
  const drag = e => {
    /* point the arrow at the spot on the near side of the sphere under the pointer */
    const R = Math.min(sim.w, sim.h) * 0.36;
    let x = (e.offsetX - sim.w / 2) / R, u = -(e.offsetY - sim.h / 2) / R;
    const m = Math.hypot(x, u); if (m > 1) { x /= m; u /= m; }
    const d = -Math.sqrt(Math.max(0, 1 - x * x - u * u)), c = Math.cos(view), s = Math.sin(view);
    const y = u * s + d * c, z = u * c - d * s;
    th = Math.acos(Q.clamp(z, -1, 1)); ph = Math.atan2(y, x); goal = null; hist = null; odds(); tell(); sim.dirty = true;
  };
  const el = sim.el;
  el.addEventListener('pointerdown', e => { held = true; el.setPointerCapture(e.pointerId); drag(e); });
  el.addEventListener('pointermove', e => held && drag(e));
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { held = false; });
  el.addEventListener('keydown', e => {
    const d = { ArrowUp: [-0.1, 0], ArrowDown: [0.1, 0], ArrowLeft: [0, -0.15], ArrowRight: [0, 0.15] }[e.key];
    if (!d) return;
    e.preventDefault(); goal = null; hist = null; th = Q.clamp(th + d[0], 0, Math.PI); ph += d[1]; odds(); tell(); sim.dirty = true;
  });
  const go = (t, f) => { ph = f + Math.atan2(Math.sin(ph - f), Math.cos(ph - f)); goal = [t, f]; odds(); sim.kick(1.6); };
  Q.click('bl-meas', () => {
    const was = Math.round(p0() * 100), one = Math.random() > p0();
    hist = null; snap = 1; go(one ? Math.PI : 0, ph);
    Q.say('bl-say', `You read ${+one}. The chance of that was ${one ? 100 - was : was}%, and the arrow now points there. Measure again: you will get ${+one} every time.`);
  });
  Q.click('bl-many', () => {
    const p = p0(); let z = 0;
    for (let i = 0; i < 100; i++) z += Math.random() < p;
    hist = [z, 100 - z]; sim.kick(1);
    Q.say('bl-say', `Prepared the same blend 100 times. Read 0 ${z} times and 1 ${100 - z} times.`);
  });
  for (const b of document.querySelectorAll('[data-bl]')) b.addEventListener('click', () => {
    const [t] = b.dataset.bl.split(',').map(Number); hist = null; go(t * Math.PI / 180, 0.6);
    Q.say('bl-say', t === 90 ? 'Even blend. A measurement is a fair coin toss.' : `Pure ${t ? 1 : 0}. You will read ${t ? 1 : 0} every time.`);
  });
  odds();
}
