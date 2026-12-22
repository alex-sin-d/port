// Tap or click any photo or screenshot on a page (or the boarding pass photo) to see it full screen.
// Pinch or double-tap to zoom on a phone, drag to look around when zoomed, wheel to zoom on desktop.
// The close button is always in the top corner; Escape, or a tap on the dark area, closes it too.
// Images inside a link or a button keep doing what they already do (contact icons, the USC phone that flips).

const SCOPE = '[data-screen-label="Presentation"] img, img.pp-photo';
const CSS = `
.lb{position:fixed;inset:0;z-index:2000;display:none;background:rgba(12,8,5,.95);touch-action:none;-webkit-user-select:none;user-select:none}
.lb.is-open{display:block}
.lb-stage{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;padding:calc(64px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) calc(52px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left))}
.lb-img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;border-radius:3px;transform-origin:0 0;will-change:transform;cursor:zoom-in;box-shadow:0 14px 40px rgba(0,0,0,.5)}
.lb.is-zoomed .lb-img{cursor:grab}
.lb-close{position:absolute;top:calc(10px + env(safe-area-inset-top));right:calc(10px + env(safe-area-inset-right));z-index:2;display:grid;place-items:center;width:48px;height:48px;padding:0;border:1px solid rgba(242,230,204,.35);border-radius:50%;background:rgba(20,13,9,.7);color:#f2e6cc;font:400 30px/1 'Hanken Grotesk',sans-serif;cursor:pointer}
.lb-close:hover{background:#d9a13b;color:#21130b}
.lb-close:focus-visible{outline:2px solid #d9a13b;outline-offset:3px}
.lb-cap{position:absolute;left:0;right:0;bottom:0;padding:10px 18px calc(14px + env(safe-area-inset-bottom));color:#cdbf9f;font:500 13.5px/1.4 'Hanken Grotesk',sans-serif;text-align:center;pointer-events:none;overflow-wrap:anywhere}
[data-screen-label="Presentation"] img[data-zoomable],.pp-photo[data-zoomable]{cursor:zoom-in}
`;

let lb, img, cap, closeBtn, lastFocus, state = { s: 1, x: 0, y: 0 };

function zoomable(el) {
  if (!el || !el.matches) return null;
  const t = el.closest(SCOPE);
  if (!t) return null;
  const pic = t.tagName === 'IMG' ? t : t.querySelector('img');
  if (!pic || pic.closest('.lb')) return null;
  if (pic.closest('a, button')) return null;
  return pic;
}

function apply() {
  img.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.s})`;
  lb.classList.toggle('is-zoomed', state.s > 1.01);
}
// keep the zoomed image covering its box: no dragging it off into the dark
function clamp() {
  const w = img.offsetWidth, h = img.offsetHeight, s = state.s;
  if (s <= 1) { state = { s: 1, x: 0, y: 0 }; return; }
  const minX = w - w * s, minY = h - h * s;
  state.x = Math.min(0, Math.max(minX, state.x)); state.y = Math.min(0, Math.max(minY, state.y));
}
// zoom to scale s around a point (cx, cy) given in screen pixels
function zoomAt(s, cx, cy) {
  const r = img.getBoundingClientRect();
  const ox = r.left - state.x, oy = r.top - state.y; // where the unscaled image sits
  const px = (cx - ox - state.x) / state.s, py = (cy - oy - state.y) / state.s; // image point under the finger
  s = Math.min(5, Math.max(1, s));
  state.x = cx - ox - px * s; state.y = cy - oy - py * s; state.s = s;
  clamp(); apply();
}

function open(pic) {
  lastFocus = document.activeElement;
  img.src = pic.currentSrc || pic.src; img.alt = pic.alt || '';
  cap.textContent = pic.alt || ''; cap.hidden = !pic.alt;
  state = { s: 1, x: 0, y: 0 }; apply();
  lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false');
  closeBtn.focus({ preventScroll: true });
}
function close() {
  if (!lb.classList.contains('is-open')) return;
  lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); img.removeAttribute('src');
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}

function mark(root) { // make each photo reachable by keyboard and say what a tap does
  root.querySelectorAll('[data-screen-label="Presentation"] img:not([data-zoomable]), img.pp-photo:not([data-zoomable])').forEach(el => {
    if (el.closest('a, button')) return;
    el.dataset.zoomable = '1'; el.tabIndex = 0; el.setAttribute('role', 'button');
    el.setAttribute('aria-label', 'View full screen' + (el.alt ? ': ' + el.alt : ''));
  });
}

export function installLightbox() {
  if (lb) return;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Photo, full screen'); lb.setAttribute('aria-hidden', 'true');
  lb.innerHTML = '<div class="lb-stage"><img class="lb-img" alt="" draggable="false"></div><button type="button" class="lb-close" aria-label="Close full-screen photo">×</button><p class="lb-cap"></p>';
  document.body.append(lb);
  img = lb.querySelector('.lb-img'); cap = lb.querySelector('.lb-cap'); closeBtn = lb.querySelector('.lb-close');

  document.addEventListener('click', e => { const pic = zoomable(e.target); if (pic && !lb.classList.contains('is-open')) { e.preventDefault(); e.stopPropagation(); open(pic); } }, true);
  document.addEventListener('keydown', e => {
    if (lb.classList.contains('is-open')) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
      else if (e.key === 'Tab') { e.preventDefault(); closeBtn.focus(); } // the close button is the only control
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.zoomable) { e.preventDefault(); open(e.target); }
  }, true);
  closeBtn.addEventListener('click', close);

  // pointer gestures: one finger drags when zoomed, two fingers pinch, a double tap toggles zoom, a tap on the dark area closes
  const pts = new Map(); let pinch = null, drag = null, lastTap = 0, moved = false;
  const stage = lb.querySelector('.lb-stage');
  stage.addEventListener('pointerdown', e => {
    stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = false;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: state.s }; drag = null; }
    else if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, sx: state.x, sy: state.y };
  });
  stage.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; moved = true; zoomAt(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2); }
    else if (drag && state.s > 1) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; state.x = drag.sx + dx; state.y = drag.sy + dy; clamp(); apply(); }
    else if (drag && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 8) moved = true;
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (pts.size === 1) { const [p] = [...pts.values()]; drag = { x: p.x, y: p.y, sx: state.x, sy: state.y }; return; }
    drag = null; if (moved || e.type === 'pointercancel') return;
    const now = performance.now(), onImg = e.target === img;
    if (onImg && now - lastTap < 320) { zoomAt(state.s > 1.01 ? 1 : 2.5, e.clientX, e.clientY); lastTap = 0; return; }
    lastTap = now;
    if (!onImg && state.s <= 1.01) close();
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', e => { e.preventDefault(); zoomAt(state.s * Math.exp(-e.deltaY / 300), e.clientX, e.clientY); }, { passive: false });
  window.addEventListener('resize', () => { if (lb.classList.contains('is-open')) { clamp(); apply(); } });

  mark(document);
  let q = 0; new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; mark(document); }); }).observe(document.body, { childList: true, subtree: true });
}
