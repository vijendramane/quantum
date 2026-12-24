/* Position and speed of one wave packet, drawn as a linked pair. */
{
  let sig = 0.1, spread = 0, free = false;
  const S0 = 0.0165, S1 = 0.235;            /* narrowest and widest, as a share of the canvas */
  const C = S0 * S1;                         /* product of the two drawn widths, always the same */
  const sim = Q.sim('c-unc', {
    step(dt) {
      if (free) { spread += dt; if (spread > 5) { free = false; } }
      else if (spread > 0) spread = Math.max(0, spread - dt * 9);
    },
    draw(g, w, h) {
      const p = this.pal, small = w < 640, fs = small ? 15 : 18, half = h / 2, A = h * 0.33, base1 = h * 0.43, base2 = h * 0.93;
      /* a packet that is let go widens at a rate set by its spread of speeds */
      const sp = C / sig, wide = Math.hypot(sig, sp * spread * 0.55), tall = Math.sqrt(S0 / sig) ** 0.55, a1 = A * tall * Math.sqrt(sig / wide);
      const k = 2 * Math.PI / 0.034, N = Math.round(w / 1.5);
      const hump = (f, base, fill) => {
        g.beginPath(); g.moveTo(0, base);
        for (let i = 0; i <= 300; i++) g.lineTo(i / 300 * w, base - f(i / 300));
        g.lineTo(w, base); g.closePath(); g.fillStyle = fill; g.fill();
      };
      const G = (x, s) => Math.exp(-((x - 0.5) ** 2) / (4 * s * s));
      Q.line(g, 0, base1, w, base1, p.light, 1.5, 0.6); Q.line(g, 0, base2, w, base2, p.light, 1.5, 0.6);
      let gr = g.createLinearGradient(0, base1 - A, 0, base1); gr.addColorStop(0, Q.a(p.light, 0.75)); gr.addColorStop(1, Q.a(p.light, 0.12));
      hump(x => a1 * G(x, wide) ** 2, base1, gr);
      /* the wave inside: fast ripples ahead, slow ones behind once it spreads */
      g.beginPath();
      const chirp = spread * spread ? (1 - (sig / wide) ** 2) / (4 * sig * wide) : 0;
      for (let i = 0; i <= N; i++) { const x = i / N, d = x - 0.5; g.lineTo(x * w, base1 - a1 * 0.5 * G(x, wide) * (1 + Math.cos(k * d + chirp * d * d * 1.6 - this.t * 5))); }
      g.strokeStyle = Q.a(p.hot); g.lineWidth = small ? 1.8 : 2.4; g.stroke();
      const tall2 = Math.sqrt(S0 / sp) ** 0.55, a2 = A * tall2;
      gr = g.createLinearGradient(0, base2 - A, 0, base2); gr.addColorStop(0, Q.a(p.hot, 0.95)); gr.addColorStop(1, Q.a(p.light, 0.35));
      hump(x => a2 * G(x, sp) ** 2, base2, gr);
      /* brackets show the spread of each */
      const bracket = (s, base, name) => {
        const a = w * (0.5 - s), b = w * (0.5 + s), y = base + (small ? 11 : 15);
        Q.line(g, a, y, b, y, p.hot, 3); Q.line(g, a, y - 6, a, y + 6, p.hot, 3); Q.line(g, b, y - 6, b, y + 6, p.hot, 3);
      };
      bracket(Math.min(0.49, wide), base1); bracket(Math.min(0.49, sp), base2);
      Q.text(g, 'Where it might be', 0, fs + 2, p.ink, { size: fs, weight: 700 });
      Q.text(g, 'How fast it might be going', 0, half + fs + 8, p.ink, { size: fs, weight: 700 });
      Q.text(g, 'slower', 0, base2 - 9, p.dim, { size: fs - 3 }); Q.text(g, 'faster', w, base2 - 9, p.dim, { size: fs - 3, align: 'right' });
    }
  });
  let level = 42;
  const tell = () => {
    Q.$('un-s-o').textContent = level > 80 ? 'very tightly' : level > 55 ? 'tightly' : level > 28 ? 'loosely' : 'hardly at all';
    Q.say('un-say', level > 70 ? 'You know where it is. Its speed could be almost anything.' : level < 30 ? 'You know how fast it is going. It could be almost anywhere.' : 'A bit of both, and neither is sharp.');
  };
  Q.range('un-s', (v, first) => { level = v; sig = S1 * (S0 / S1) ** (v / 100); free = false; spread = 0; tell(); first || sim.kick(2); });
  Q.click('un-go', () => { spread = 0.0001; free = true; sim.kick(5.2); Q.say('un-say', level > 55 ? 'So many possible speeds that it bursts apart.' : 'With nearly one speed, it hardly spreads at all.'); });

  let audio = null;
  Q.click('un-hear', () => {
    /* same trade in sound: a 440 Hz tone inside a bell-shaped envelope */
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return Q.say('un-say', 'This browser cannot play sound.');
    try {
      audio = audio || new AC(); audio.resume();
      const s = 0.0011 * (0.32 / 0.0011) ** (1 - level / 100), len = Math.min(2.6, s * 7) + 0.02, r = audio.sampleRate, b = audio.createBuffer(1, len * r, r), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) { const t = i / r - len / 2; d[i] = 0.5 * Math.exp(-t * t / (4 * s * s)) * Math.cos(2 * Math.PI * 440 * t); }
      const n = audio.createBufferSource(); n.buffer = b; n.connect(audio.destination); n.start();
      Q.say('un-say', level > 70 ? 'A click. You know exactly when it happened, but what note was it?' : level < 30 ? 'A clear note, the A that orchestras tune to. When exactly did it happen?' : 'A short blip. You can almost name the note, and almost say when.');
    } catch (e) { Q.say('un-say', 'Sound is blocked in this browser.'); }
  });
}
