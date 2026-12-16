// Sample gallery: samples.json holds {file, class, pid, recorded_at}. One tile per pid, filters per class,
// and a views panel with every crop of the selected pid.
// ROOT (site.js) is the site root: samples.json and the crops in it are resolved against it.
const pad = (pid) => String(pid).padStart(6, '0');
const fileName = (path) => path.split('/').pop();
// "2023-08-02T12:57:00.12+02:00" -> "2023-08-02 12:57:00" (camera clock, CEST)
const stamp = (t) => (t ? t.slice(0, 19).replace('T', ' ') : '');

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function initGallery() {
  const filters = document.querySelector('.filters');
  const tiles = document.querySelector('.tiles');
  const views = document.querySelector('.views');

  let samples;
  try {
    const res = await fetch(new URL('samples.json', ROOT));
    if (!res.ok) throw new Error(res.status);
    samples = (await res.json()).map((s) => ({ ...s, file: new URL(s.file, ROOT).href }));
  } catch {
    views.replaceChildren(el('p', { className: 'error', textContent:
      'The samples did not load. Open the page through a web server (for example "python3 -m http.server"), then reload.' }));
    return;
  }

  const byPid = new Map();
  for (const s of samples) {
    if (!byPid.has(s.pid)) byPid.set(s.pid, []);
    byPid.get(s.pid).push(s);
  }
  const classes = [...new Set(samples.map((s) => s.class))];

  // The views panel plays one sequence: every view of every vessel of the selected class, vessel after vessel.
  // Autoplay and the arrows step through it; a tile jumps to the first view of its vessel.
  const STEP_MS = 2500; // keep equal to the .progress animation duration in styles.css
  const icon = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICON = { prev: icon('<path d="M15 5l-7 7 7 7"/>'), next: icon('<path d="M9 5l7 7-7 7"/>'),
    back: icon('<path d="M18 5l-7 7 7 7M6 5v14"/>'), skip: icon('<path d="M6 5l7 7-7 7M18 5v14"/>'),
    pause: icon('<path d="M9 5v14M15 5v14"/>'), play: icon('<path d="M8 5l11 7-11 7z"/>') };
  let seq = [], pids = [], pos = 0, timer = 0, onScreen = false;
  let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const title = el('h3');
  const sub = el('p', { className: 'sub' });
  const main = el('img', { alt: '' });
  const counter = el('p', { className: 'count' });
  const btn = (label, html, onclick) => Object.assign(el('button', { type: 'button', ariaLabel: label, title: label, onclick }), { innerHTML: html });
  const prev = btn('Previous view', ICON.prev, () => show(pos - 1));
  const next = btn('Next view', ICON.next, () => show(pos + 1));
  const toggle = btn('', '', () => { playing = !playing; sync(); });
  // skip: the first view of the previous or the next vessel
  const vessel = (d) => {
    const k = (pids.indexOf(seq[pos].pid) + d + pids.length) % pids.length;
    show(seq.findIndex((s) => s.pid === pids[k]));
  };
  const back = btn('Previous vessel', ICON.back, () => vessel(-1));
  const skip = btn('Next vessel', ICON.skip, () => vessel(1));
  const bar = el('span');
  const file = el('p', { className: 'file' });
  views.replaceChildren(title, sub, el('div', { className: 'main' }, main),
    el('div', { className: 'progress', ariaHidden: 'true' }, bar),
    el('div', { className: 'ctrl' }, counter, el('div', { className: 'btns' }, back, prev, toggle, next, skip)), file);

  function sync() {
    toggle.innerHTML = playing ? ICON.pause : ICON.play;
    toggle.ariaLabel = toggle.title = playing ? 'Pause slideshow' : 'Play slideshow';
    views.ariaLive = playing ? 'off' : 'polite'; // no announcement on every automatic step
    clearTimeout(timer);
    bar.classList.remove('run');
    if (playing && onScreen && !document.hidden && seq.length > 1) {
      timer = setTimeout(() => show(pos + 1), STEP_MS);
      void bar.offsetWidth; // restart the fill animation from zero
      bar.classList.add('run');
    }
  }

  function show(p) {
    pos = (p + seq.length) % seq.length;
    const { pid, i } = seq[pos];
    const list = byPid.get(pid);
    title.textContent = `pid ${pad(pid)}`;
    sub.textContent = `${list[0].class} · vessel ${pids.indexOf(pid) + 1} of ${pids.length}`;
    main.src = list[i].file;
    main.alt = `${list[0].class}, pid ${pad(pid)}, view ${i + 1} of ${list.length}`;
    counter.textContent = `View ${i + 1} of ${list.length}`;
    file.textContent = `${stamp(list[i].recorded_at)} CEST · ${fileName(list[i].file)}`;
    for (const t of tiles.querySelectorAll('.tile')) t.ariaPressed = String(Number(t.dataset.pid) === pid);
    const { pid: np, i: ni } = seq[(pos + 1) % seq.length];
    new Image().src = byPid.get(np)[ni].file; // preload, so the next step does not flash
    sync();
  }

  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(views);
  document.addEventListener('visibilitychange', sync);

  function render(cls) {
    pids = [...byPid.keys()].filter((pid) => !cls || byPid.get(pid)[0].class === cls);
    seq = pids.flatMap((pid) => byPid.get(pid).map((_, i) => ({ pid, i })));
    tiles.replaceChildren(...pids.map((pid) => {
      const list = byPid.get(pid);
      const cover = list[Math.floor(list.length / 2)];
      const btn = el('button', { type: 'button', className: 'tile', ariaPressed: 'false', onclick: () => {
        show(seq.findIndex((s) => s.pid === pid));
        if (window.matchMedia('(max-width: 960px)').matches) views.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } },
        el('span', { className: 'frame' }, el('img', { src: cover.file, alt: `${cover.class}, pid ${pad(pid)}`, loading: 'lazy' })),
        el('span', { className: 'cap' }, el('b', { textContent: cover.class }), el('span', { textContent: pad(pid) })));
      btn.dataset.pid = pid;
      return el('li', {}, btn);
    }));
    for (const b of filters.children) b.ariaPressed = String(b.dataset.cls === (cls || ''));
    show(0);
  }

  const count = (cls) => new Set(samples.filter((s) => !cls || s.class === cls).map((s) => s.pid)).size;
  filters.replaceChildren(...['', ...classes].map((cls) => {
    const b = el('button', { type: 'button', className: 'btn', onclick: () => render(cls) },
      cls || 'All', el('span', { textContent: count(cls) }));
    b.dataset.cls = cls;
    return b;
  }));
  render('motorboat');
}

initGallery();
