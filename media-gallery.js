// A row of vertical 9:16 photos and videos read from a plain list (see ballthrow-media.js).
// Phones: swipe sideways, about 1.3 tiles showing. Desktop: four across, scrolling sideways if there are more.
// Videos are muted and looped, load nothing until they are close to the screen, and play only while on it.
// A tap opens the video full screen with controls, in the same dark viewer the photos use (styles in lightbox.js).
// With prefers-reduced-motion the tiles show a still frame and never start on their own.

const NEAR = '200px'; // how close to the screen a tile gets before its video loads
const CSS = `
.mg-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:18px 0 0;font:600 11px/1.2 'Hanken Grotesk',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#cdbf9f}
.mg-note{display:grid;gap:4px;margin:10px 0 4px;padding:9px 0 0;border-top:1px solid rgba(242,230,204,.2)}
.mg-note p{margin:0;max-width:84ch;font-size:14px;line-height:1.48;text-wrap:pretty}
.mg-note .mg-head{margin:0}
.mg{display:grid;grid-auto-flow:column;grid-auto-columns:calc((100% - 36px) / 4);align-items:start;gap:12px;margin:8px -2px 4px;padding:2px 2px 8px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:0 2px;overscroll-behavior-x:contain;scrollbar-width:thin}
.mg-item{display:grid;gap:8px;margin:0;scroll-snap-align:start;min-width:0}
.mg-open{display:block;width:100%;margin:0;padding:0;border:0;border-radius:4px;background:none;cursor:zoom-in}
.mg-media{display:block;width:100%;aspect-ratio:9 / 16;object-fit:cover;border-radius:4px;background:#2a1b12;box-shadow:0 0 0 1px rgba(242,230,204,.16);transition:box-shadow .25s ease}
.mg-open video{pointer-events:none}
.mg-open:hover .mg-media{box-shadow:0 0 0 1px rgba(217,161,59,.75)}
.mg-open:focus-visible{outline:2px solid #d9a13b;outline-offset:-2px}
.mg-item figcaption{font:500 18px/1.1 'Caveat',cursive;color:#cdbf9f;text-wrap:balance}
.mg-view{width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0}
.mg-view::backdrop{background:none}
.mg-view video{display:block;aspect-ratio:9 / 16;height:min(100dvh - 116px - env(safe-area-inset-top) - env(safe-area-inset-bottom), (100vw - 24px) * 16 / 9);border-radius:3px;background:#2a1b12;touch-action:auto}
@media (max-width:759px){.mg{grid-auto-columns:calc((100% + 4px) / 1.3);margin:8px -16px 4px;padding:2px 16px 8px;scroll-padding:0 16px;scrollbar-width:none}.mg::-webkit-scrollbar{display:none}}
@media (prefers-reduced-motion:reduce){.mg-media{transition:none}}
`;

function makeVideo() {
  const el = document.createElement('video');
  el.muted = true; // the attribute alone does not mute a video made in script
  for (const a of ['muted', 'loop', 'playsinline']) el.setAttribute(a, '');
  const src = document.createElement('source'); src.type = 'video/mp4'; el.append(src);
  return { el, src };
}

// A <dialog> keeps focus inside, closes on Escape and gives focus back to the tile it came from.
function openViewer(it, onClose) {
  const box = document.createElement('dialog'); box.className = 'lb is-open mg-view'; box.setAttribute('aria-label', it.caption || 'Video, full screen');
  box.innerHTML = '<div class="lb-stage"></div><button type="button" class="lb-close" autofocus aria-label="Close full-screen video">×</button><p class="lb-cap"></p>';
  const stage = box.querySelector('.lb-stage'), { el, src } = makeVideo();
  el.controls = true; src.src = it.file; stage.append(el);
  box.querySelector('.lb-cap').textContent = it.caption || '';
  box.querySelector('.lb-close').addEventListener('click', () => box.close());
  stage.addEventListener('click', e => { if (e.target === stage) box.close(); });
  box.addEventListener('close', () => { el.pause(); box.remove(); onClose(); });
  document.body.append(box); box.showModal();
  el.play().catch(() => {}); // the controls are there if the browser says no
}

export function mountMediaGallery(host, items) {
  host.replaceChildren();
  const list = (Array.isArray(items) ? items : []).filter(i => i && i.file);
  if (!list.length) return; // nothing to show: no gallery, no placeholders
  if (!document.getElementById('mg-css')) { const st = document.createElement('style'); st.id = 'mg-css'; st.textContent = CSS; document.head.append(st); }
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const row = document.createElement('div'); row.className = 'mg'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'ballThrow photos and videos');
  const page = host.closest('[data-screen-label]');
  const vids = []; let viewing = false;

  const load = v => {
    if (v.src.src) return;
    if (calm) v.el.preload = 'metadata'; // enough for the still frame
    v.src.src = v.src.dataset.src; v.el.load();
  };
  // near: within reach of the screen. left: was on screen and scrolled off it.
  const sync = v => {
    const pageShown = !page || page.style.opacity !== '0'; // a closed page stays in place, only see-through
    if (v.near && !v.left && pageShown && !viewing && !calm) {
      if (v.el.paused) v.el.play().catch(e => { if (e.name === 'NotAllowedError') v.el.preload = 'metadata'; }); // autoplay refused (low power mode): keep a still frame
    } else v.el.pause();
  };
  const syncAll = () => vids.forEach(sync);

  for (const it of list) {
    const fig = document.createElement('figure'); fig.className = 'mg-item';
    let media;
    if (it.type === 'video') {
      const { el, src } = makeVideo(); media = el;
      el.setAttribute('preload', 'none');
      src.dataset.src = it.file + '#t=0.1'; // starts on a real frame, not a black box
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mg-open'; btn.setAttribute('aria-label', 'Open full screen: ' + (it.caption || 'video'));
      btn.addEventListener('click', () => { viewing = true; syncAll(); openViewer(it, () => { viewing = false; syncAll(); }); });
      btn.append(el); fig.append(btn);
      vids.push({ el, src, near: false, seen: false, left: false });
    } else {
      media = document.createElement('img');
      Object.assign(media, { src: it.file, alt: it.alt || '', loading: 'lazy', decoding: 'async' });
      fig.append(media);
    }
    media.classList.add('mg-media');
    if (it.caption) { const c = document.createElement('figcaption'); c.textContent = it.caption; fig.append(c); }
    row.append(fig);
  }
  // the clips are only some of the work: say so, in the same style as "The build" bar
  const head = document.createElement('div'); head.className = 'mg-head'; head.innerHTML = '<span>Early sessions</span><span>A few of many</span>';
  // where the build is now, since the clips are older
  const note = document.createElement('div'); note.className = 'mg-note';
  note.innerHTML = `<div class="mg-head">Since these clips</div><p>These clips are already behind the build. The camera is tracking the ball now, and I'm tuning a Kalman filter to get a more accurate picture of where it's headed. The first axis of the full design is running, with a pillow on it to hit a real football. Next video: catching one.</p>`;
  host.append(head, row, note);
  if (!vids.length) return;

  // The page scrolls inside its own box, not the window, so that box is the root: margins measured from the window would not reach past its edge.
  // scrollMargin does the same for the sideways swipe (sideways only, or the two would add up); browsers without it load a tile as it starts to show.
  const root = host.closest('[data-scroller]');
  const watch = (opts, fn) => { const io = new IntersectionObserver(es => es.forEach(e => { const v = vids.find(x => x.el === e.target); fn(v, e.isIntersecting); sync(v); }), { root, ...opts }); vids.forEach(v => io.observe(v.el)); return io; };
  const nearIO = watch({ rootMargin: NEAR, scrollMargin: '0px ' + NEAR }, (v, on) => { v.near = on; if (on) load(v); else v.seen = v.left = false; });
  const viewIO = watch({}, (v, on) => { if (on) v.seen = true; v.left = v.seen && !on; });
  const pageMO = new MutationObserver(syncAll); if (page) pageMO.observe(page, { attributes: true, attributeFilter: ['style'] });
  // stop watching once the page that holds the gallery goes away
  const mo = new MutationObserver(() => { if (!host.isConnected) { [nearIO, viewIO, pageMO, mo].forEach(o => o.disconnect()); vids.forEach(v => v.el.pause()); } });
  mo.observe(document.body, { childList: true, subtree: true });
}
