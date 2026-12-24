/* Four readings of one measurement, the quiz, the timeline and the glossary. */
{
  const hue = nm => Q.a(Q.nm(nm));

  /* ---- four stories ---- */
  const VIEWS = {
    collapse(g, w, h, t, c, ink) {
      const m = h * 0.62, k = t < 0.5 ? 0 : Q.smooth((t - 0.5) / 0.05), s = Q.lerp(0.2, 0.012, k), x0 = Q.lerp(0.5, 0.68, k);
      wave(g, w, m, h * 0.42, x => Math.exp(-((x - x0) ** 2) / (2 * s * s)), t, c);
      if (k > 0.9) Q.dot(g, x0 * w, m, 9, ink);
    },
    branch(g, w, h, t, c, ink) {
      const k = Q.smooth((t - 0.3) / 0.4), x0 = 14;
      for (let i = 0; i < 5; i++) {
        const y = h / 2 + (i - 2) * h * 0.2, X = Q.lerp(w * 0.34, w - 16, k), col = Q.nm([656, 600, 540, 486, 420][i]);
        g.beginPath(); g.moveTo(w * 0.34, h / 2);
        for (let j = 1; j <= 40 * k; j++) { const s = j / 40; g.lineTo(Q.lerp(w * 0.34, w - 16, s), Q.lerp(h / 2, y, Q.smooth(s * 1.5))); }
        g.strokeStyle = Q.a(Q.mix(col, ink, 0.25)); g.lineWidth = 4; g.stroke();
        if (k > 0.02) Q.dot(g, X, Q.lerp(h / 2, y, Q.smooth(k * 1.5)), 8, ink);
      }
      Q.line(g, x0, h / 2, w * 0.34, h / 2, ink, 6); if (k <= 0.02) Q.dot(g, Q.lerp(x0, w * 0.34, Q.clamp(t / 0.3)), h / 2, 9, ink);
    },
    pilot(g, w, h, t, c, ink) {
      const m = h * 0.62, f = x => 0.62 * (0.35 + Math.abs(Math.sin(x * 9))) * Math.exp(-((x - 0.5) ** 2) / 0.08);
      wave(g, w, m, h * 0.46, f, t, c);
      const x = 0.12 + 0.56 * Q.smooth(t / 0.8) + 0.018 * Math.sin(t * 22);
      g.setLineDash([3, 6]); Q.line(g, w * 0.12, m, w * x, m, ink, 2, 0.7); g.setLineDash([]); Q.dot(g, w * x, m, 9, ink);
    },
    hits(g, w, h, t, c, ink) {
      const m = h * 0.62, hit = [0.36, 0.62, 0.8], at = [0.42, 0.7, 0.3]; let s = 0.2, x0 = 0.5, flash = 0;
      hit.forEach((k, i) => { if (t > k) { const d = t - k; s = Q.lerp(0.02, 0.2, Q.smooth(d / 0.24)); x0 = Q.lerp(at[i], 0.5, Q.smooth(d / 0.24)); flash = Q.clamp(1 - d * 14); } });
      wave(g, w, m, h * 0.42, x => Math.exp(-((x - x0) ** 2) / (2 * s * s)) * Math.min(1, 0.55 + 0.05 / s), t, c);
      if (flash) Q.dot(g, x0 * w, m, 26 * (1 - flash) + 6, ink, flash);
    }
  };
  const wave = (g, w, m, A, env, t, c) => {
    g.beginPath(); for (let i = 0; i <= 200; i++) { const x = i / 200; g.lineTo(x * w, m - A * env(x)); } g.lineTo(w, m); g.lineTo(0, m); g.closePath(); g.fillStyle = Q.a(c, 0.18); g.fill();
    g.beginPath(); for (let i = 0; i <= 260; i++) { const x = i / 260; g.lineTo(x * w, m - A * env(x) * (0.5 + 0.5 * Math.cos(x * 74 - t * 60))); } g.strokeStyle = Q.a(c); g.lineWidth = 2.6; g.stroke();
  };
  const tint = { collapse: 656, branch: 540, pilot: 470, hits: 415 };
  for (const el of document.querySelectorAll('[data-view]')) {
    const v = el.dataset.view;
    Q.sim(el, { draw(g, w, h) { const T = 5.2, t = Q.paused && !this.t ? 0.75 : (this.t % T) / T; VIEWS[v](g, w, h, t, Q.mix(Q.nm(tint[v]), [0, 0, 0], v === 'collapse' ? 0.06 : 0.12), this.pal.ink); } });
  }

  /* ---- quiz ---- */
  const QUIZ = [
    ['An electron circles the nucleus like a tiny planet.', false, 'That picture lasted from 1913 until about 1926. An electron in an atom is a cloud of possibilities, and in many shapes it has no circling motion at all.'],
    ['The Sun shines partly because particles get through barriers they could never climb.', true, 'Hydrogen nuclei in the Sun rarely have the energy to touch. Tunnelling lets a few of them fuse anyway.'],
    ['A measurement needs a person watching.', false, 'Any lasting trace counts. A detector, a camera or a stray air molecule does the job with nobody in the room.'],
    ['Entanglement can send messages faster than light.', false, 'Each side sees only random results. The link shows up when the two lists are compared, and that takes an ordinary message.'],
    ['Molecules made of about 2,000 atoms have been seen to interfere like waves.', true, 'It was done in Vienna in 2019. Nobody has yet found a size at which quantum rules stop.'],
    ['A quantum computer is quick because it tries every answer at once.', false, 'Reading it out gives only one answer. The skill is in making the wrong answers cancel before you look.'],
    ['Something can be perfectly still if you cool it enough.', false, 'Uncertainty forbids it. Even in its lowest state a trapped particle keeps some motion, which is why helium never freezes at normal pressure.']
  ];
  const box = Q.$('quiz-box'), NMS = [656, 620, 589, 540, 500, 470, 420]; let at = 0, marks = [];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const button = (text, solid, fn) => { const b = el('button', 'btn' + (solid ? ' solid' : ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const dots = () => { const d = el('div', 'dots'); QUIZ.forEach((_, i) => { const s = el('i', marks[i] === undefined ? '' : marks[i] ? 'ok' : 'no'); s.style.setProperty('--c', hue(NMS[i])); d.append(s); }); d.setAttribute('role', 'img'); d.setAttribute('aria-label', `${marks.length} of ${QUIZ.length} answered, ${marks.filter(Boolean).length} right`); return d; };
  const ask = focus => {
    box.replaceChildren();
    if (at >= QUIZ.length) {
      const n = marks.filter(Boolean).length, a = el('div', 'a'), best = Q.saved.quiz;
      if (n > best) Q.save({ quiz: n });
      box.append(el('p', 'q', `${n} out of ${QUIZ.length}.`));
      a.append(el('p', '', n === 7 ? 'Every one. You could explain this to someone else now, which is the best way to keep it.' : n > 4 ? 'You have a better grip on this than most headlines do.' : 'Quantum physics fools nearly everyone the first time. The chapters are still there.'));
      if (best && best !== n) a.append(el('p', '', n > best ? `That beats your ${best} from before.` : `Your best is still ${best}.`));
      a.append(button('Try again', true, () => { at = 0; marks = []; ask(true); })); box.append(a, dots()); if (focus) a.querySelector('button').focus({ preventScroll: true });
      return;
    }
    const [text, truth, why] = QUIZ[at], a = el('div', 'a'), row = el('div', 'row');
    const answer = v => {
      const ok = v === truth; marks[at] = ok; a.replaceChildren(el('p', 'verdict', `${ok ? 'Right' : 'Not quite'}. It's ${truth}.`), el('p', '', why));
      const next = button(at === QUIZ.length - 1 ? 'See your score' : 'Next statement', true, () => { at++; ask(true); }); a.append(next); next.focus({ preventScroll: true }); box.lastChild.replaceWith(dots());
    };
    row.append(button('True', true, () => answer(true)), button('False', true, () => answer(false)));
    a.append(row); box.append(el('p', 'q', text), a, dots()); if (focus) row.firstChild.focus({ preventScroll: true });
  };
  ask();

  /* ---- timeline ---- */
  const TL = [
    [1900, 'Max Planck explains the glow of hot objects by letting energy come only in lumps. He calls it an act of desperation.'],
    [1905, 'Albert Einstein says light itself is made of lumps, and explains the photoelectric effect.'],
    [1913, 'Niels Bohr puts electrons on fixed levels and gets hydrogen’s colours right.'],
    [1924, 'Louis de Broglie suggests that matter is wavy too. Three years later, electrons are seen to interfere.'],
    [1925, 'Werner Heisenberg writes the first full quantum theory. Wolfgang Pauli finds the rule that keeps electrons apart.'],
    [1926, 'Erwin Schrödinger finds the wave equation. Max Born realises that the wave gives probabilities.'],
    [1927, 'Heisenberg’s uncertainty principle: some pairs of facts can’t both be sharp.'],
    [1928, 'Paul Dirac joins quantum theory with relativity, and antimatter falls out of the maths.'],
    [1935, 'Einstein, Podolsky and Rosen question entanglement. Schrödinger replies with a cat.'],
    [1947, 'The transistor is built at Bell Labs. Quantum physics becomes an industry.'],
    [1960, 'Theodore Maiman switches on the first laser.'],
    [1964, 'John Bell shows how an experiment could settle Einstein’s doubts about entanglement.'],
    [1982, 'Alain Aspect’s team near Paris tests Bell’s idea with fast-switching filters. Entanglement wins.'],
    [1994, 'Peter Shor shows that a quantum computer could break widely used codes.'],
    [1995, 'Rubidium atoms are cooled until thousands of them share one wave, a Bose–Einstein condensate.'],
    [2015, 'Bell tests close the last major loopholes, in Delft, Vienna and Boulder.'],
    [2022, 'The Nobel Prize goes to Aspect, John Clauser and Anton Zeilinger for work on entangled photons.'],
    [2025, 'The Nobel Prize goes to John Clarke, Michel Devoret and John Martinis, who saw tunnelling in a circuit big enough to hold.']
  ];
  const tl = Q.$('tl');
  TL.forEach(([y, s], i) => { const li = el('li'); li.append(el('b', '', String(y)), el('p', '', s)); li.style.setProperty('--c', hue(700 - i / (TL.length - 1) * 295)); tl.append(li); });
  const slide = d => tl.scrollBy({ left: d * Math.max(260, tl.clientWidth * 0.7), behavior: Q.reduced ? 'auto' : 'smooth' });
  Q.click('tl-prev', () => slide(-1)); Q.click('tl-next', () => slide(1));
  const ends = () => { Q.$('tl-prev').disabled = tl.scrollLeft < 5; Q.$('tl-next').disabled = tl.scrollLeft > tl.scrollWidth - tl.clientWidth - 5; };
  tl.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends();

  /* ---- glossary, also used by the underlined words in the text ---- */
  const WORDS = {
    decoherence: ['Decoherence', 'What happens when a quantum thing leaks information to its surroundings. The blend it was in stops showing, and it looks ordinary.'],
    electronvolt: ['Electronvolt (eV)', 'A tiny unit of energy that suits atoms. A photon of visible light carries roughly 2 to 3 of them.'],
    energylevel: ['Energy level', 'One of the fixed amounts of energy an electron in an atom is allowed to have.'],
    entanglement: ['Entanglement', 'When two or more things share one wavefunction, so that they can’t be described separately, even far apart.'],
    interference: ['Interference', 'What waves do when they overlap: add up in some places and cancel in others.'],
    measurement: ['Measurement', 'Anything that leaves a lasting record of a quantum thing. No person is needed.'],
    nanometre: ['Nanometre (nm)', 'A billionth of a metre. About ten atoms side by side.'],
    orbital: ['Orbital', 'The shape of an electron’s wave around a nucleus. Each one has room for two electrons.'],
    photon: ['Photon', 'The smallest possible amount of light of a given colour. It can’t be split into a smaller piece of the same light.'],
    quantum: ['Quantum', 'The smallest lump that something comes in. Latin for “how much”.'],
    qubit: ['Qubit', 'The quantum version of a bit. It can be 0, 1 or any blend of the two until it is read.'],
    spin: ['Spin', 'A built-in property of particles that acts like a tiny magnet. For an electron, checking it gives only two answers: up or down.'],
    superposition: ['Superposition', 'A blend of two or more states at the same time. Measuring it gives just one of them.'],
    tunnelling: ['Tunnelling', 'Turning up on the far side of a barrier without having the energy to go over it.'],
    uncertainty: ['Uncertainty principle', 'The rule that certain pairs of facts, such as place and momentum, can’t both be exact.'],
    wavefunction: ['Wavefunction (ψ)', 'The wave that holds everything there is to know about a quantum thing. Its height squared gives the odds.']
  };
  for (const [k, [t, s]] of Object.entries(WORDS)) { const d = el('div'); d.id = 'w-' + k; d.append(el('dt', '', t), el('dd', '', s)); Q.$('gloss').append(d); }
  const pop = Q.$('pop');
  for (const b of document.querySelectorAll('.t')) {
    b.type = 'button';
    if (!pop.showPopover) { b.addEventListener('click', () => { location.hash = 'w-' + b.dataset.t; }); continue; }
    b.popoverTargetElement = pop;
    b.addEventListener('click', () => {
      const [t, s] = WORDS[b.dataset.t]; pop.replaceChildren(el('b', '', t), s);
      requestAnimationFrame(() => {
        const r = b.getBoundingClientRect(), W = pop.offsetWidth;
        pop.style.left = Q.clamp(r.left + r.width / 2 - W / 2, 16, document.documentElement.clientWidth - W - 16) + scrollX + 'px';
        pop.style.top = (r.bottom + pop.offsetHeight + 20 > innerHeight ? r.top - pop.offsetHeight - 10 : r.bottom + 10) + scrollY + 'px';
      });
    });
  }
}
