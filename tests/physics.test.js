const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/physics.js');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} got ${a}, expected ${b} +- ${tol}`);

test('hydrogen jumps give the four visible lines', () => {
  for (const [n, nm] of [[3, 656.3], [4, 486.1], [5, 434.0], [6, 410.2]]) near(P.jumpWavelength(n, 2), nm, 0.5, `n=${n}`);
  near(P.jumpWavelength(2, 1), 121.6, 0.2);
});

test('every orbital on the page holds exactly one electron', () => {
  for (const [n, l] of [[1, 0], [2, 0], [2, 1], [3, 0], [3, 1], [3, 2], [4, 0], [4, 1], [4, 2], [4, 3]]) {
    const R = P.radial(n, l);
    let s = 0;
    for (let r = 0.005; r < 120; r += 0.01) s += R(r) ** 2 * r * r * 0.01;
    near(s, 1, 1e-3, `radial ${n}${l}`);
  }
});

test('angular parts are normalised and orthogonal', () => {
  const states = [[2, 1, 0], [2, 1, 1], [3, 2, 0], [3, 2, 1], [3, 2, 2], [4, 3, 0], [4, 3, 2], [4, 3, -3]];
  const shell = (a, b) => {
    const fa = P.orbital(...a), fb = P.orbital(...b), r = 4;
    let s = 0;
    for (let i = 0; i < 200; i++) for (let j = 0; j < 200; j++) {
      const c = -1 + (i + 0.5) / 100, ph = (j + 0.5) * Math.PI / 100, q = Math.sqrt(1 - c * c);
      s += fa(r * q * Math.cos(ph), r * q * Math.sin(ph), r * c) * fb(r * q * Math.cos(ph), r * q * Math.sin(ph), r * c);
    }
    return s * (1 / 100) * (Math.PI / 100);
  };
  for (const a of states) near(shell(a, a) / P.radial(a[0], a[1])(4) ** 2, 1, 2e-3, a.join());
  near(shell(states[2], states[4]), 0, 1e-6);
  near(shell(states[5], states[2]), 0, 1e-6);
});

test('double slit: dark bands appear, and vanish when watched', () => {
  const g = { d: 0.5, a: 0.06, lambda: 0.09, D: 2 };
  const open = P.slitIntensity(g), seen = P.slitIntensity({ ...g, watched: true });
  const dark = Math.tan(Math.asin(g.lambda / (2 * g.d))) * g.D;
  assert.ok(open(dark) < 0.03 * open(0));
  assert.ok(seen(dark) > 0.8 * seen(0));
  near(open(0), 2 * seen(0), 0.05 * open(0));
});

test('wave solver conserves probability and matches the textbook barrier', () => {
  const E = 5, V = 8, w = 0.15, s = new P.Wave1D(30, 3000);
  s.barrier(15, w, V);
  s.packet(8, 1.6, E);
  for (let i = 0; i < 1700; i++) s.step(0.006);
  near(s.probability(0, 30), 1, 1e-6);
  const got = s.probability(15 + w, 30);
  let want = 0, norm = 0;                      // average the plane-wave answer over the packet's energies
  const k0 = Math.sqrt(E / P.H2M), sk = 1 / (2 * 1.6);
  for (let q = -4; q <= 4; q += 0.05) { const g = Math.exp(-q * q / 2); want += g * P.transmission((k0 + q * sk) ** 2 * P.H2M, V, w); norm += g; }
  near(got, want / norm, 0.02);
});

test('entangled pairs: fair coins alone, correlated together, 85% in the game', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let a = 0, same = 0, q = 0, c = 0; const N = 60000;
  for (let i = 0; i < N; i++) {
    const [x, y] = P.measurePair(0, 30, rnd); a += x; same += x === y;
    q += P.gameRound(true, rnd).win; c += P.gameRound(false, rnd).win;
  }
  near(a / N, 0.5, 0.01); near(same / N, 0.75, 0.01);
  near(q / N, Math.cos(Math.PI / 8) ** 2, 0.01); near(c / N, 0.75, 0.01);
});

test('Grover on 16 boxes peaks at three rounds', () => {
  let amp = P.groverStart(16); const p = [];
  for (let i = 0; i < 4; i++) { amp = P.groverReflect(P.groverFlip(amp, 5)); p.push(amp[5] ** 2); }
  near(p[0], 0.473, 0.001); near(p[1], 0.908, 0.001); near(p[2], 0.961, 0.001); assert.ok(p[3] < p[2]);
});

test('seat filling', () => {
  assert.equal(P.configuration(10)['2p'], 6);
  assert.deepEqual([P.configuration(24)['4s'], P.configuration(24)['3d']], [1, 5]);
  assert.equal(Object.values(P.configuration(29)).reduce((s, v) => s + v), 29);
});

test('colours land in the right part of the spectrum', () => {
  const [r1, , b1] = P.wavelengthRGB(656), [r2, , b2] = P.wavelengthRGB(450), g = P.wavelengthRGB(532);
  assert.ok(r1 > 0.9 && b1 < 0.2); assert.ok(b2 > 0.9 && r2 < 0.5); assert.ok(g[1] > 0.9 && g[0] < 0.6);
});
