// MOT clips: each <figure class="clip"> holds one muted looping <video>. A clip plays only while it is on screen
// and the tab is visible. Under prefers-reduced-motion it waits for the play button. Each clip has a visible
// play/pause button (WCAG 2.2.2) at the right end of the caption line; a press sets the intent of that clip, and the intent survives scrolling away.
function initClips() {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const icon = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICON = { pause: icon('<path d="M9 5v14M15 5v14"/>'), play: icon('<path d="M8 5l11 7-11 7z"/>') };
  const clips = [];

  for (const fig of document.querySelectorAll('.clip')) {
    const video = fig.querySelector('video');
    const kind = fig.querySelector('.kind b')?.textContent.trim() || 'clip';
    video.controls = false; // the markup keeps native controls for visitors without JavaScript
    const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'play' });
    fig.querySelector('.kind').append(btn); // outside the picture: boxes can reach every corner of a clip
    // intent: null follows the motion setting, true or false is the visitor's choice
    const clip = { video, btn, kind, intent: null, onScreen: false };
    btn.addEventListener('click', () => { clip.intent = video.paused; sync(clip); });
    clips.push(clip);
  }
  if (!clips.length) return;

  function draw(clip) {
    const on = !clip.video.paused;
    clip.btn.innerHTML = on ? ICON.pause : ICON.play;
    clip.btn.ariaLabel = clip.btn.title = `${on ? 'Pause' : 'Play'} clip: ${clip.kind}`;
  }

  function sync(clip) {
    const want = clip.intent ?? !still.matches;
    const { video } = clip;
    if (want && clip.onScreen && !document.hidden) {
      if (video.paused) video.play().catch(() => draw(clip)); // a missing file or a blocked play leaves the play icon
    } else if (!video.paused) video.pause();
    draw(clip);
  }

  for (const clip of clips) {
    clip.video.addEventListener('play', () => draw(clip));
    clip.video.addEventListener('pause', () => draw(clip));
    draw(clip);
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const clip = clips.find((c) => c.video === e.target);
      clip.onScreen = e.isIntersecting;
      sync(clip);
    }
  }, { threshold: 0.5 });
  for (const clip of clips) io.observe(clip.video);
  const all = () => clips.forEach(sync);
  document.addEventListener('visibilitychange', all);
  still.addEventListener('change', all);
}

initClips();
