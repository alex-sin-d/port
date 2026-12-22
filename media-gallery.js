// A row of photos and videos read from a plain list (see ballthrow-media.js).
// Phones: full width, swipe sideways with the next item peeking in. Desktop: a row of three, scrolling sideways if there are more.
// Videos are muted and looped, load nothing until needed, play only while on screen, and a tap pauses or plays them.
// With prefers-reduced-motion they never start on their own.

const CSS = `
.mg{display:grid;grid-auto-flow:column;grid-auto-columns:calc((100% - 24px) / 3);gap:12px;margin:14px 0 4px;padding:0 0 8px;overflow-x:auto;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;scrollbar-width:thin}
.mg-item{position:relative;display:grid;gap:7px;margin:0;scroll-snap-align:start;min-width:0}
.mg-media{display:block;width:100%;aspect-ratio:4 / 5;object-fit:cover;border-radius:4px;background:#2a1b12;box-shadow:0 0 0 1px rgba(242,230,204,.16),0 10px 22px rgba(0,0,0,.35)}
.mg-item figcaption{font:500 18px/1.1 'Caveat',cursive;color:#cdbf9f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mg-play{position:absolute;inset:0 0 auto 0;aspect-ratio:4 / 5;width:100%;display:grid;place-items:end start;padding:10px;border:0;background:none;cursor:pointer;color:#f2e6cc}
.mg-play span{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:rgba(20,13,9,.62);font-size:15px;opacity:0;transition:opacity .25s}
.mg-play[data-state="paused"] span,.mg-play:focus-visible span{opacity:1}
.mg-play:focus-visible{outline:2px solid #d9a13b;outline-offset:-2px;border-radius:4px}
@media (max-width:759px){.mg{grid-auto-columns:82%;margin:16px 0 4px}}
@media (prefers-reduced-motion:reduce){.mg-play span{transition:none}}
`;

export function mountMediaGallery(host, items) {
  host.replaceChildren();
  const list = (Array.isArray(items) ? items : []).filter(i => i && i.file);
  if (!list.length) return; // nothing to show: no gallery, no placeholders
  if (!document.getElementById('mg-css')) { const st = document.createElement('style'); st.id = 'mg-css'; st.textContent = CSS; document.head.append(st); }
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const row = document.createElement('div'); row.className = 'mg'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'ballThrow photos and videos');
  const vids = [];
  for (const it of list) {
    const fig = document.createElement('figure'); fig.className = 'mg-item';
    let media;
    if (it.type === 'video') {
      media = document.createElement('video');
      Object.assign(media, { muted: true, loop: true, playsInline: true, preload: 'none' });
      media.setAttribute('muted', ''); media.setAttribute('playsinline', ''); media.setAttribute('preload', 'none'); media.setAttribute('loop', '');
      if (it.poster) media.poster = it.poster;
      if (it.alt) media.setAttribute('aria-label', it.alt);
      const src = document.createElement('source'); src.src = it.file; src.type = /\.webm$/i.test(it.file) ? 'video/webm' : 'video/mp4'; media.append(src);
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mg-play';
      btn.innerHTML = '<span aria-hidden="true"></span>';
      const v = { el: media, btn, userPaused: calm, seen: false };
      const sync = () => { const playing = !media.paused; btn.dataset.state = playing ? 'playing' : 'paused'; btn.firstChild.textContent = playing ? '❚❚' : '▶'; btn.setAttribute('aria-label', (playing ? 'Pause video: ' : 'Play video: ') + (it.caption || it.alt || '')); };
      media.addEventListener('play', sync); media.addEventListener('pause', sync); sync();
      btn.addEventListener('click', () => { if (media.paused) { v.userPaused = false; media.play().catch(() => {}); } else { v.userPaused = true; media.pause(); } });
      vids.push(v); fig.append(media, btn);
    } else {
      media = document.createElement('img');
      Object.assign(media, { src: it.file, alt: it.alt || '', loading: 'lazy', decoding: 'async' });
      fig.append(media);
    }
    media.classList.add('mg-media');
    if (it.caption) { const c = document.createElement('figcaption'); c.textContent = it.caption; fig.append(c); }
    row.append(fig);
  }
  host.append(row);
  if (!vids.length || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      const v = vids.find(x => x.el === e.target); if (!v) continue;
      v.seen = e.intersectionRatio >= .6;
      if (v.seen && !v.userPaused) v.el.play().catch(() => {}); else if (!v.seen) v.el.pause();
    }
  }, { threshold: [0, .6] });
  vids.forEach(v => io.observe(v.el));
  // stop watching once the page that holds the gallery goes away
  const mo = new MutationObserver(() => { if (!host.isConnected) { io.disconnect(); mo.disconnect(); vids.forEach(v => v.el.pause()); } });
  mo.observe(document.body, { childList: true, subtree: true });
}
