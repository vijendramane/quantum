/* The bar at the top is a spectrum. Chapters are lines on it, and the marker shows where you are. */
{
  const stops = [...document.querySelectorAll('[data-name]')].map(el => {
    const all = el.dataset.nm === 'all', nm = all ? 350 : +el.dataset.nm;
    return { el, nm, all, name: el.dataset.name, c: all ? '#fff' : Q.a(Q.mix(Q.nm(nm), [255, 255, 255], 0.08)) };
  });
  const minor = [...document.querySelectorAll('[data-minor]')].map(el => ({ el, name: el.dataset.minor }));
  const A = 780, B = 350, at = nm => (A - nm) / (A - B) * 100;

  const strip = Q.$('strip'), list = Q.$('index-list'), out = Q.$('strip-nm'), read = document.createElement('b');
  out.replaceChildren(read);
  for (const s of stops) {
    const id = s.el.id === 'hero' ? 'top' : s.el.id, label = s.all ? 'white' : s.nm + ' nm';
    const a = document.createElement('a'); a.href = '#' + id; a.style.left = at(s.nm) + '%'; a.style.setProperty('--c', s.c);
    const t = document.createElement('span'); t.textContent = `${s.name}, ${label}`; a.setAttribute('aria-label', t.textContent); a.append(t); strip.append(a); s.link = a; s.id = id;
    const li = document.createElement('li'), b = document.createElement('a'); b.href = '#' + id; b.style.setProperty('--c', s.c);
    for (const v of [label, s.name]) { const e = document.createElement('span'); e.textContent = v; b.append(e); }
    li.append(b); list.append(li); s.item = b;
  }
  for (const m of minor.filter(m => m.el.id !== 'scale')) {
    const li = document.createElement('li'), b = document.createElement('a'); b.href = '#' + m.el.id; b.style.setProperty('--c', 'rgb(255 255 255/.35)');
    const e = document.createElement('span'), f = document.createElement('span'); f.textContent = m.name; b.append(e, f); li.append(b); list.append(li);
  }

  let tops = [], width = 0, tick = false, here = 0;
  const measure = () => { tops = stops.map(s => s.el.getBoundingClientRect().top + scrollY); width = strip.clientWidth; place(); };
  const place = () => {
    tick = false;
    const y = scrollY + innerHeight * 0.4;
    let i = 0; while (i < stops.length - 1 && y >= tops[i + 1]) i++;
    const end = i < stops.length - 1 ? tops[i + 1] : tops[i] + 1, f = i < stops.length - 1 ? Q.clamp((y - tops[i]) / (end - tops[i])) : 0;
    const nm = i < stops.length - 1 ? Q.lerp(stops[i].nm, stops[i + 1].nm, f) : stops[i].nm;
    /* readout sits right of the marker, and flips to the left near the far end */
    const x = at(nm) / 100 * width, flip = width - x < 74;
    out.style.transform = `translateX(${x}px)`;
    out.classList.toggle('flip', flip);
    read.textContent = i === stops.length - 1 ? 'white' : Math.round(nm) + ' nm';
    stops.forEach((s, k) => s.link.classList.toggle('on', k === i));
    if (i !== here) {
      here = i;
      if (Q.CHECKS[stops[i].id]) Q.save({ last: stops[i].id });      /* so the reader can carry on next time */
    }
    stops.forEach((s, k) => k === i ? s.link.setAttribute('aria-current', 'true') : s.link.removeAttribute('aria-current'));
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(place); } }, { passive: true });
  new ResizeObserver(measure).observe(document.body);
  measure();

  Q.stops = stops;
  Q.here = () => { place(); return stops[here]; };

  const dlg = Q.$('index');
  Q.click('open-index', () => dlg.showModal());
  Q.click('close-index', () => dlg.close());
  list.addEventListener('click', e => { if (e.target.closest('a')) dlg.close(); });

  const btn = Q.$('motion');
  const paint = () => { btn.textContent = Q.paused ? 'Play motion' : 'Pause motion'; btn.setAttribute('aria-pressed', Q.paused); btn.setAttribute('aria-label', Q.paused ? 'Play motion' : 'Pause motion'); Q.catMotion(); };
  Q.motion = on => {
    Q.paused = !on;
    for (const s of Q.sims) { s.until = 0; s.dirty = true; }
    paint(); Q.save({ motion: on });
  };
  btn.addEventListener('click', () => Q.motion(Q.paused));
  paint();

  for (const b of document.querySelectorAll('[data-set]')) b.addEventListener('click', () => {
    Q.apply(b.dataset.set);
    /* bring the figure into view if it has scrolled away */
    const fig = b.closest('.ch').querySelector('.fig'), r = fig.getBoundingClientRect();
    if (r.top < 0 || r.top > innerHeight * 0.5) scrollTo({ top: r.top + scrollY - 66, behavior: Q.reduced ? 'auto' : 'smooth' });
  });
  Q.start();
}
