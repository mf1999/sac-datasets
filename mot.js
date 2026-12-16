// MOT example clips: one stage that plays the seven clips in turn.
// Markup: seven <figure class="clip"> with native controls (the no-JavaScript list), a .kinds list and a .ctl row.
// html.js (set in <head>) switches the CSS to the stage; this script drives it.
// - Only the current clip loads (metadata first). Past half of a clip, the next one loads its metadata.
// - A clip ends -> the next kind plays (after the 7th, the 1st). A visitor pause stops that.
// - Playback runs only while the stage is on screen and the tab is visible; it resumes there only if it was playing.
// - Reduced motion: nothing starts on its own and the swap has no fade. After the visitor presses play,
//   the clips advance at their end like above, because the visitor started the playback.
function initStage() {
  const stage = document.querySelector('.stage');
  if (!stage) return;
  const figs = [...stage.querySelectorAll('.clip')];
  const tabs = [...document.querySelectorAll('.kinds button')];
  const scrub = stage.querySelector('.scrub');
  const count = stage.querySelector('.count');
  const [prevBtn, toggleBtn, nextBtn] = ['.prev', '.toggle', '.next'].map((s) => stage.querySelector(s));
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const icon = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICON = { pause: icon('<path d="M9 5v14M15 5v14"/>'), play: icon('<path d="M8 5l11 7-11 7z"/>') };

  const clips = figs.map((fig) => {
    const video = fig.querySelector('video');
    video.controls = false;
    video.loop = false;
    return { fig, video, kind: fig.querySelector('.kind b').textContent.trim() };
  });
  const n = clips.length;
  let cur = 0;
  let want = !still.matches; // the clip should play (when on screen and visible)
  let onScreen = false;
  let dragging = false, resumeAfterDrag = false;
  let raf = 0;

  const v = () => clips[cur].video;
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  function drawTime() {
    const video = v();
    const d = video.duration || 0, t = video.currentTime || 0;
    if (!dragging) scrub.value = d ? Math.round((t / d) * 1000) : 0;
    scrub.style.setProperty('--p', `${scrub.value / 10}%`);
    scrub.setAttribute('aria-valuetext', `${Math.floor(t)} of ${Math.round(d)} seconds`);
    count.firstChild.textContent = `Clip ${cur + 1} of ${n} · `;
    count.querySelector('.time').textContent = d ? `${fmt(t)} / ${fmt(d)}` : fmt(t);
    // past half: the next clip loads its metadata, so the swap shows its poster and starts without a gap
    const next = clips[(cur + 1) % n].video;
    if (d && t > d / 2 && next.preload === 'none') next.preload = 'metadata';
  }
  const loop = () => { drawTime(); raf = v().paused ? 0 : requestAnimationFrame(loop); };

  function drawButtons() {
    const playing = !v().paused;
    toggleBtn.innerHTML = playing ? ICON.pause : ICON.play;
    toggleBtn.ariaLabel = toggleBtn.title = `${playing ? 'Pause' : 'Play'} clip: ${clips[cur].kind}`;
    prevBtn.ariaLabel = prevBtn.title = `Previous clip: ${clips[(cur - 1 + n) % n].kind}`;
    nextBtn.ariaLabel = nextBtn.title = `Next clip: ${clips[(cur + 1) % n].kind}`;
    scrub.ariaLabel = `Position in clip: ${clips[cur].kind}`;
  }

  function sync() {
    const video = v();
    if (want && onScreen && !document.hidden && !dragging) {
      if (video.paused) video.play().catch(() => drawButtons());
    } else if (!video.paused) video.pause();
    drawButtons();
    drawTime();
  }

  function show(i) {
    const old = v();
    cur = (i + n) % n;
    if (old !== v()) { old.pause(); old.currentTime = 0; }
    clips.forEach((c, k) => {
      c.fig.classList.toggle('on', k === cur);
      c.fig.toggleAttribute('inert', k !== cur);
    });
    tabs.forEach((t, k) => (k === cur ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
    // keep the selected chip in view in the scrolling chip row, without scrolling the page
    const tab = tabs[cur], row = tab.parentElement;
    if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: tab.offsetLeft - row.offsetLeft - 28, behavior: still.matches ? 'auto' : 'smooth' });
    if (v().preload === 'none') v().preload = 'metadata';
    v().currentTime = 0;
    sync();
  }

  for (const c of clips) {
    const { video } = c;
    video.addEventListener('play', () => { if (video === v()) { drawButtons(); if (!raf) raf = requestAnimationFrame(loop); } });
    video.addEventListener('pause', () => { if (video === v()) { drawButtons(); drawTime(); } });
    video.addEventListener('loadedmetadata', () => { if (video === v()) drawTime(); });
    video.addEventListener('seeked', () => { if (video === v()) drawTime(); });
    video.addEventListener('ended', () => { if (video === v() && want) show(cur + 1); });
  }

  toggleBtn.addEventListener('click', () => { want = v().paused; sync(); });
  prevBtn.addEventListener('click', () => show(cur - 1));
  nextBtn.addEventListener('click', () => show(cur + 1));
  tabs.forEach((t, k) => t.addEventListener('click', () => show(k)));

  // time bar: seek while dragging; a pointer drag pauses the clip and resumes it on release if it was playing
  const seek = () => {
    const d = v().duration;
    if (d) v().currentTime = (scrub.value / 1000) * d;
    else if (v().preload === 'none') v().preload = 'metadata';
    scrub.style.setProperty('--p', `${scrub.value / 10}%`);
  };
  scrub.addEventListener('pointerdown', () => {
    dragging = true; resumeAfterDrag = !v().paused;
    if (resumeAfterDrag) v().pause();
  });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    if (resumeAfterDrag) sync();
  };
  scrub.addEventListener('pointerup', release);
  scrub.addEventListener('pointercancel', release);
  scrub.addEventListener('change', release);
  scrub.addEventListener('input', seek);

  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }, { threshold: 0.5 }).observe(stage);
  document.addEventListener('visibilitychange', sync);
  still.addEventListener('change', sync);
  show(0);
}

initStage();
