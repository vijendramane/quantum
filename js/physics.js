/* Physics with no drawing in it. Everything here is plain maths, so it can be
   checked by `node --test` as well as used by the page. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Phys = api;
})(typeof self !== 'undefined' ? self : this, function () {
  const HC = 1239.842;          // eV nm: photon energy = HC / wavelength
  const RYDBERG = 13.5983;      // eV: hydrogen ground-state binding energy
  const H2M = 0.0380998;        // eV nm^2: hbar^2 / 2m for an electron
  const HBAR = 0.6582120;       // eV fs

  const photonEnergy = nm => HC / nm;
  const levelEnergy = n => -RYDBERG / (n * n);
  const jumpWavelength = (a, b) => HC / Math.abs(levelEnergy(a) - levelEnergy(b));

  /* ---- hydrogen wavefunctions (lengths in Bohr radii) ---- */
  const fact = n => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; };

  function laguerre(k, a, x) {
    let l0 = 1, l1 = 1 + a - x;
    if (k === 0) return l0;
    for (let i = 1; i < k; i++) {
      const l2 = ((2 * i + 1 + a - x) * l1 - (i + a) * l0) / (i + 1);
      l0 = l1; l1 = l2;
    }
    return l1;
  }

  function legendre(l, m, x) {
    let pmm = 1;
    if (m > 0) {
      const s = Math.sqrt(Math.max(0, 1 - x * x));
      let f = 1;
      for (let i = 1; i <= m; i++) { pmm *= f * s; f += 2; }
    }
    if (l === m) return pmm;
    let pm1 = x * (2 * m + 1) * pmm;
    for (let ll = m + 2; ll <= l; ll++) {
      const p = (x * (2 * ll - 1) * pm1 - (ll + m - 1) * pmm) / (ll - m);
      pmm = pm1; pm1 = p;
    }
    return pm1;
  }

  function radial(n, l) {
    const norm = Math.sqrt(Math.pow(2 / n, 3) * fact(n - l - 1) / (2 * n * fact(n + l)));
    return r => {
      const p = 2 * r / n;
      return norm * Math.exp(-p / 2) * Math.pow(p, l) * laguerre(n - l - 1, 2 * l + 1, p);
    };
  }

  /* Real-valued orbital: m > 0 uses cos(m phi), m < 0 uses sin(|m| phi). */
  function orbital(n, l, m) {
    const R = radial(n, l), am = Math.abs(m);
    const N = Math.sqrt((2 * l + 1) / (4 * Math.PI) * fact(l - am) / fact(l + am)) * (m ? Math.SQRT2 : 1);
    return (x, y, z) => {
      const r = Math.sqrt(x * x + y * y + z * z);
      const c = r > 1e-9 ? z / r : 1;
      const phi = m ? Math.atan2(y, x) : 0;
      const az = m > 0 ? Math.cos(m * phi) : m < 0 ? Math.sin(am * phi) : 1;
      return R(r) * N * legendre(l, am, c) * az;
    };
  }

  /* Radius of the sphere that holds the electron with the given probability. */
  function radiusHolding(n, l, prob) {
    const R = radial(n, l), dr = 0.02;
    let sum = 0;
    for (let r = dr / 2; r < 200; r += dr) {
      const v = R(r);
      sum += v * v * r * r * dr;
      if (sum >= prob) return r;
    }
    return 200;
  }

  /* ---- double slit ---- */
  /* Geometry is in arbitrary units: slits at v = +-d/2 on the line u = 0, screen at u = D. */
  function slitIntensity({ d, a, lambda, D, watched, n = 9 }) {
    const k = 2 * Math.PI / lambda;
    const wave = (centre, v) => {
      let re = 0, im = 0;
      for (let i = 0; i < n; i++) {
        const y = centre + a * ((i + 0.5) / n - 0.5);
        const r = Math.hypot(D, v - y);
        re += Math.cos(k * r) / Math.sqrt(r);
        im += Math.sin(k * r) / Math.sqrt(r);
      }
      return [re / n, im / n];
    };
    return v => {
      const [r1, i1] = wave(d / 2, v), [r2, i2] = wave(-d / 2, v);
      return watched
        ? r1 * r1 + i1 * i1 + r2 * r2 + i2 * i2
        : (r1 + r2) ** 2 + (i1 + i2) ** 2;
    };
  }

  /* ---- tunnelling ---- */
  /* Chance that an electron of energy E (eV) gets past a square barrier V (eV), w (nm). */
  function transmission(E, V, w) {
    if (Math.abs(E - V) < 1e-9) return 1 / (1 + E * w * w / (4 * H2M));
    if (E < V) {
      const s = Math.sinh(Math.sqrt((V - E) / H2M) * w);
      return 1 / (1 + V * V * s * s / (4 * E * (V - E)));
    }
    const s = Math.sin(Math.sqrt((E - V) / H2M) * w);
    return 1 / (1 + V * V * s * s / (4 * E * (E - V)));
  }

  /* Time-dependent Schroedinger equation on a line, stepped by Crank-Nicolson,
     which keeps the total probability at exactly 1 apart from rounding. */
  class Wave1D {
    constructor(length, n) {
      this.L = length; this.n = n; this.dx = length / (n - 1);
      for (const k of ['re', 'im', 'V', 'cr', 'ci', 'dr', 'di']) this[k] = new Float64Array(n);
      this.t = 0;
    }
    packet(x0, sigma, E) {
      const k = Math.sqrt(E / H2M);
      let s = 0;
      for (let i = 0; i < this.n; i++) {
        const x = i * this.dx, g = Math.exp(-((x - x0) ** 2) / (4 * sigma * sigma));
        this.re[i] = g * Math.cos(k * x); this.im[i] = g * Math.sin(k * x);
        s += g * g;
      }
      const f = 1 / Math.sqrt(s * this.dx);
      for (let i = 0; i < this.n; i++) { this.re[i] *= f; this.im[i] *= f; }
      this.t = 0;
    }
    barrier(x0, w, V) {
      for (let i = 0; i < this.n; i++) {
        /* share of this grid cell that the barrier covers, so width changes smoothly */
        const lo = Math.max(x0, (i - 0.5) * this.dx), hi = Math.min(x0 + w, (i + 0.5) * this.dx);
        this.V[i] = V * Math.max(0, hi - lo) / this.dx;
      }
    }
    step(dt) {
      const { n, re, im, V, cr, ci, dr, di } = this;
      const a = dt * H2M / (2 * HBAR * this.dx * this.dx);   // off-diagonal: -i a
      let br, bi, rr, ri, den, xr, xi;
      for (let i = 0; i < n; i++) {
        const v = dt * V[i] / (2 * HBAR), b = 2 * a + v;
        const lr = i ? re[i - 1] : 0, li = i ? im[i - 1] : 0;
        const ur = i < n - 1 ? re[i + 1] : 0, ui = i < n - 1 ? im[i + 1] : 0;
        /* right-hand side: (1 - i b) psi + i a (left + right) */
        rr = re[i] + b * im[i] - a * (li + ui);
        ri = im[i] - b * re[i] + a * (lr + ur);
        br = 1; bi = b;
        if (i) {
          /* eliminate the lower -i a entry */
          br += -a * ci[i - 1]; bi += a * cr[i - 1];
          rr += -a * di[i - 1]; ri += a * dr[i - 1];
        }
        den = br * br + bi * bi;
        /* c = (-i a) / (br + i bi) */
        cr[i] = -a * bi / den; ci[i] = -a * br / den;
        dr[i] = (rr * br + ri * bi) / den; di[i] = (ri * br - rr * bi) / den;
      }
      xr = re[n - 1] = dr[n - 1]; xi = im[n - 1] = di[n - 1];
      for (let i = n - 2; i >= 0; i--) {
        const r = dr[i] - (cr[i] * xr - ci[i] * xi), m = di[i] - (cr[i] * xi + ci[i] * xr);
        re[i] = xr = r; im[i] = xi = m;
      }
      this.t += dt;
    }
    probability(x0, x1) {
      let s = 0;
      const a = Math.max(0, Math.round(x0 / this.dx)), b = Math.min(this.n, Math.round(x1 / this.dx));
      for (let i = a; i < b; i++) s += this.re[i] ** 2 + this.im[i] ** 2;
      return s * this.dx;
    }
  }

  /* ---- entanglement ---- */
  /* Photon pairs that always agree when both filters sit at the same angle. */
  const agree = (a, b) => Math.cos((a - b) * Math.PI / 180) ** 2;
  function measurePair(a, b, rnd = Math.random) {
    const first = rnd() < 0.5;
    return [first, rnd() < agree(a, b) ? first : !first];
  }
  /* One round of the coordination game: win if answers match,
     except when both coins are heads, when they must differ. */
  function gameRound(quantum, rnd = Math.random) {
    const x = rnd() < 0.5, y = rnd() < 0.5;
    let same = true;                        // best plan without quantum help: always match
    if (quantum) {
      const [p, q] = measurePair(x ? 45 : 0, y ? -22.5 : 22.5, rnd);
      same = p === q;
    }
    return { x, y, same, win: same !== (x && y) };
  }

  /* ---- Grover search ---- */
  const groverStart = n => new Array(n).fill(1 / Math.sqrt(n));
  const groverFlip = (amp, k) => amp.map((v, i) => i === k ? -v : v);
  const groverReflect = amp => {
    const mean = amp.reduce((s, v) => s + v, 0) / amp.length;
    return amp.map(v => 2 * mean - v);
  };

  /* ---- filling seats ---- */
  const SEATS = [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6], ['4s', 2], ['3d', 10], ['4p', 6]];
  function configuration(Z) {
    const c = {};
    let left = Z;
    for (const [name, cap] of SEATS) { c[name] = Math.min(cap, left); left -= c[name]; }
    if (Z === 24 || Z === 29) { c['4s']--; c['3d']++; }   // chromium and copper borrow one
    return c;
  }

  /* ---- colour of a wavelength, as sRGB 0..1 ---- */
  /* No screen can show a true spectral colour, so this is a set of hand-placed
     anchors with straight lines between them. Outside the visible range it fades. */
  const HUES = [
    [250, 90, 60, 150], [370, 128, 70, 225], [405, 134, 44, 255], [434, 82, 44, 255], [450, 40, 78, 255],
    [486, 0, 200, 255], [500, 0, 240, 200], [532, 50, 255, 70], [555, 165, 255, 10], [575, 244, 238, 0],
    [589, 255, 196, 0], [610, 255, 122, 0], [633, 255, 66, 12], [656, 255, 28, 24], [700, 214, 4, 14],
    [780, 110, 0, 12]
  ];
  function wavelengthRGB(nm) {
    const x = Math.min(780, Math.max(250, nm));
    let i = 1;
    while (HUES[i][0] < x) i++;
    const a = HUES[i - 1], b = HUES[i], t = (x - a[0]) / (b[0] - a[0]);
    return [1, 2, 3].map(j => (a[j] + (b[j] - a[j]) * t) / 255);
  }

  return {
    HC, RYDBERG, H2M, HBAR, photonEnergy, levelEnergy, jumpWavelength, radial, orbital, radiusHolding,
    slitIntensity, transmission, Wave1D, agree, measurePair, gameRound,
    groverStart, groverFlip, groverReflect, SEATS, configuration, wavelengthRGB
  };
});
