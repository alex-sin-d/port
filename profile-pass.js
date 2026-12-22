// Profile: the boarding pass. Clicking it on the bed (or Profile in the menu) lifts it toward the camera,
// then the full pass pops in over a dimmed, blurred page and flips to show experience on the back.
// Timings and curves follow the reference: overlay 0.45s, pop-in 0.8s spring staggered 80ms,
// flip 1s ease-in-out with a small mid-turn lift.

const PHOTO = 'assets/alex-headshot.jpg';
const FIELDS = [
  ['Passenger', 'Sindhwani / Alex'],
  ['Class', 'CS + Ivey HBA (AEO)'],
  ['From', 'Saskatoon · YXE'],
  ['To', 'London, ON · YXU'],
  ['Gate', 'Western University'],
  ['Boarding', 'Summer 2027 internships'],
  ['Connections', 'LinkedIn', 'https://www.linkedin.com/in/alex-sindhwani-a6b690382/'],
  ['Carry-on', 'GitHub', 'https://github.com/alex-sin-d']
];
const ABOUT = [
  "I'm a second-year Computer Science student at Western with AEO status at Ivey. I've always enjoyed building things, but over time I've become just as interested in figuring out what's worth building, who it's for, and how to turn it into a business.",
  "I've always started things, from a mobile detailing business in Saskatoon to now developing my own hardware venture, ballThrow.",
  "For Summer 2027, I'm looking for somewhere I can bring technical thinking to business problems, take real ownership of something, learn from good people and have a really fun time doing it :)"
];
const EXP = [
  { org: 'Western Accelerator', when: 'Winter 2027 cohort', role: 'ballThrow, founder', text: 'A golf sim, but for football. Working toward a first automatic catch by February.', go: 'ftmotion', link: 'ballThrow' },
  { org: 'Western AI', when: 'Sep 2026 to now', role: 'Sponsorship Lead', text: "Leading sponsorship outreach for DataQuest 2026, Western AI's flagship hackathon, and helping coordinate the event." },
  { org: 'Western USC', when: 'Apr 2026 to now', role: 'Product Manager Intern', text: "My independently built orientation app became the reference build for the USC's student app initiative. I review feature implementations from 247 Labs and run student focus groups.", go: 'usc', link: 'Western USC' },
  { org: 'OPL Tour', when: 'Jan 2026 to Aug 2026', role: 'Product Analyst', text: 'Co-developed a commercial analytics system for 35 padel and pickleball facilities, presenting pricing, court allocation and programming recommendations directly to facility owners.', go: 'opl', link: 'OPL Tour' },
  { org: 'Tech for Social Impact', when: 'Sept 2025 to Aug 2026', role: 'Director of Finance', text: 'Managed sponsorship outreach and follow-ups for a student club that builds free software for nonprofits, maintaining partner relationships and keeping the executive team informed on funding progress.' },
  { org: 'Sin Mobile Car Detailing', when: 'May 2023 to Feb 2025', role: 'Founder and operator', text: 'Founded a mobile detailing business in Saskatoon that earned $12,000 profit per season across 90+ vehicle details. Tiered pricing and Excel cost tracking kept material costs under 25% of revenue.' }
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const PLANE = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M21 15.2v-1.7l-8-5V3.3c0-.8-.7-1.5-1.5-1.5S10 2.5 10 3.3v5.2l-8 5v1.7l8-2.5v5l-2 1.5V20l3.5-1 3.5 1v-1.8l-2-1.5v-5z" transform="rotate(90 12 12)"/></svg>';

// bars generated from the name, so the code is the same every visit
function barcode(seed, n) {
  let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const out = [];
  for (let i = 0; i < n; i++) { h = (h * 1103515245 + 12345) >>> 0; out.push(1 + (h >>> 28) % 4); }
  return out;
}
const bars = (cls, n) => `<div class="${cls}" aria-hidden="true">${barcode('SINDHWANI ALEX YXE YXU', n).map((w, i) => `<i style="flex:${w} 0 0;${i % 2 ? 'background:transparent' : ''}"></i>`).join('')}</div>`;

const CSS = `
.pp { --spring: cubic-bezier(.34,1.56,.64,1); --soft: cubic-bezier(.22,1,.36,1); --inout: cubic-bezier(.65,0,.35,1);
  --ink: #21130b; --paper: #f2e6cc; --stub: #ead9b4; --rust: #c4673a; --brown: #7a4a2c; }
.pp-bars { display: flex; gap: 0; width: 100%; }
.pp-bars i { display: block; background: var(--ink); }

.pp-overlay { position: fixed; inset: 0; z-index: 1000; background: rgba(0,0,0,.656); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
  opacity: 0; visibility: hidden; transition: opacity .45s var(--soft), visibility 0s linear .45s; font-family: 'Hanken Grotesk', sans-serif; color: var(--ink); }
.pp-overlay.is-active { opacity: 1; visibility: visible; transition: opacity .45s var(--soft), visibility 0s; }
.pp-dialog { position: absolute; inset: 0; display: grid; place-items: center; padding: 64px 16px 60px; overflow-y: auto; }
.pp-stage { position: relative; width: min(900px, 100%); }
.pp-pop { animation: none; }
.pp-overlay.is-active .pp-pop { animation: ppPop .8s var(--spring) both; animation-delay: calc(var(--d, 0) * 80ms + 100ms); }
@keyframes ppPop { 0% { opacity: 0; translate: 0 34px; scale: .94; } 45% { opacity: 1; } 100% { opacity: 1; translate: 0 0; scale: 1; } }
.pp-close { position: absolute; top: -54px; right: -6px; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%;
  background: none; color: #f2e6cc; cursor: pointer; transition: transform .45s var(--spring), color .3s; }
.pp-close:hover { color: #d9a13b; transform: rotate(90deg) scale(1.08); }
.pp-card { position: relative; height: min(624px, 86vh); perspective: 2200px; }
.pp-inner { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform 1s var(--inout); }
.pp-overlay.is-flipped .pp-inner { transform: rotateY(180deg); }
.pp-card.is-turning .pp-inner { animation: ppLift 1s var(--inout); }
@keyframes ppLift { 50% { scale: .94; } }
.pp-face { position: absolute; inset: 0; overflow: hidden; border-radius: 22px; background: var(--paper); box-shadow: 0 30px 60px rgba(0,0,0,.22);
  -webkit-backface-visibility: hidden; backface-visibility: hidden; }
.pp-back { transform: rotateY(180deg); display: grid; grid-template-rows: auto minmax(0,1fr); }
.pp-band { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 78px; padding: 0 30px; background: var(--rust); color: #fff7e8; }
.pp-band h3 { margin: 0; font: 400 clamp(26px, 4vw, 36px)/1 'Young Serif', serif; letter-spacing: -.005em; }
.pp-route { display: inline-flex; align-items: center; gap: 9px; font-weight: 700; font-size: 14px; letter-spacing: .18em; }
.pp-front { display: grid; grid-template-columns: minmax(0,1fr) 196px; }
.pp-main { display: grid; grid-template-rows: auto minmax(0,1fr); min-width: 0; }
.pp-body { display: grid; grid-template-columns: 196px minmax(0,1fr); gap: 22px 30px; align-content: safe center; overflow-y: auto; padding: 28px 32px; }
.pp-photo { width: 196px; height: 252px; border-radius: 8px; object-fit: cover; background: #d9c8a3; filter: sepia(.14) saturate(.92) contrast(1.03);
  box-shadow: 0 0 0 1px rgba(33,19,11,.12), 0 6px 14px rgba(33,19,11,.18); }
.pp-fwrap { display: grid; gap: 24px; align-content: start; min-width: 0; }
.pp-fields { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 24px 26px; align-content: start; margin: 0; }
.pp-fields div { min-width: 0; }
.pp-fields dt { font-weight: 600; font-size: 10.5px; letter-spacing: .16em; text-transform: uppercase; color: var(--brown); }
.pp-fields dd { margin: 4px 0 0; font-weight: 600; font-size: 16.5px; line-height: 1.25; }
.pp-link { color: var(--ink); text-decoration: underline; text-decoration-color: var(--rust); text-decoration-thickness: 2px; text-underline-offset: 6px; transition: color .3s; }
.pp-link:hover { color: var(--rust); }
.pp-link span { display: inline-block; transition: transform .35s var(--spring); }
.pp-link:hover span { transform: translate(2px,-2px); }
.pp-about { grid-column: 1 / -1; display: grid; gap: 8px; margin: 0; font-size: 16px; line-height: 1.55; color: #3b2a1c; text-wrap: pretty; }
.pp-about p { margin: 0; }
.pp-stub { position: relative; display: grid; align-content: space-between; gap: 14px; padding: 26px 22px 22px; border-left: 2px dashed rgba(33,19,11,.3); background: var(--stub); }
.pp-stub::before, .pp-stub::after { content: ''; position: absolute; left: -13px; width: 24px; height: 24px; border-radius: 50%; background: #120c08; }
.pp-stub::before { top: -12px; } .pp-stub::after { bottom: -12px; }
.pp-stub-k { font-weight: 600; font-size: 10px; letter-spacing: .16em; text-transform: uppercase; color: var(--brown); }
.pp-stub-route { margin-top: 6px; font: 400 22px/1.1 'Young Serif', serif; white-space: nowrap; }
.pp-stub-name { margin-top: 10px; font-weight: 600; font-size: 13px; line-height: 1.35; }
.pp-stub .pp-bars { height: 70px; }
.pp-flip { justify-self: start; padding: 6px 0; border: 0; background: none; color: var(--ink); font: 600 15px/1.2 'Hanken Grotesk', sans-serif; cursor: pointer;
  text-decoration: underline; text-decoration-color: var(--rust); text-decoration-thickness: 2px; text-underline-offset: 6px; transition: color .3s; }
.pp-flip:hover { color: var(--rust); }
.pp-list { overflow-y: auto; padding: 4px 30px 8px; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: rgba(33,19,11,.3) transparent; }
.pp-row { display: grid; grid-template-columns: 190px minmax(0,1fr); gap: 6px 26px; padding: 10px 0; border-bottom: 1px solid rgba(33,19,11,.14); }
.pp-row:last-child { border-bottom: 0; }
.pp-org { font-weight: 700; font-size: 15px; line-height: 1.3; }
.pp-when { margin-top: 4px; font-size: 13px; color: var(--brown); }
.pp-role { font-weight: 700; font-size: 15px; line-height: 1.3; }
.pp-rolel { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 2px 14px; }
.pp-text { margin: 3px 0 0; font-size: 13.5px; line-height: 1.45; color: #3b2a1c; text-wrap: pretty; }
.pp-go { flex: none; padding: 2px 0; border: 0; background: none; color: var(--rust); font: 600 13.5px/1.2 'Hanken Grotesk', sans-serif; cursor: pointer;
  text-decoration: underline; text-underline-offset: 4px; }
.pp-go:hover { color: var(--ink); }
.pp-backbtn { position: absolute; left: 4px; bottom: -48px; display: inline-flex; align-items: center; gap: 8px; padding: 8px 4px; border: 0; background: none;
  color: #f2e6cc; font: 600 17px/1 'Hanken Grotesk', sans-serif; cursor: pointer;
  opacity: 0; visibility: hidden; transform: translateX(-8px); transition: opacity .3s var(--soft), transform .4s var(--soft), visibility 0s linear .4s; }
.pp-overlay.is-flipped .pp-backbtn { opacity: 1; visibility: visible; transform: none; transition: opacity .5s var(--soft) .55s, transform .6s var(--spring) .55s, visibility 0s; }
.pp-backbtn:hover { color: #d9a13b; }

@media (max-width: 759px) {
  /* the pass fills the phone: 10px margins, full dynamic height, clear of notches and the home bar */
  .pp-dialog { padding: calc(10px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left)); place-items: start stretch; overflow: hidden; }
  .pp-stage { width: 100%; }
  .pp-card { height: calc(100vh - 20px); height: calc(100dvh - 20px - env(safe-area-inset-top) - env(safe-area-inset-bottom)); }
  .pp-band { position: sticky; top: 0; z-index: 2; min-height: 62px; padding: 0 64px 0 18px; }
  .pp-back .pp-band { padding-right: 140px; }
  .pp-band .pp-route { display: none; }
  /* the whole front scrolls as one piece, stub last, so nothing is cut at the tear line */
  .pp-front { display: block; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
  .pp-main { display: block; }
  .pp-body { grid-template-columns: 112px minmax(0,1fr); grid-template-areas: "photo fields" "links fields" "about about"; gap: 14px 16px; align-content: start; overflow: visible; padding: 18px; }
  .pp-fwrap { display: contents; }
  .pp-photo { grid-area: photo; width: 112px; height: 144px; }
  .pp-fields { grid-area: fields; grid-template-columns: 1fr; gap: 9px; }
  .pp-fields.pp-links { grid-area: links; align-self: start; margin-top: 2px; }
  .pp-fields dt { letter-spacing: .12em; }
  .pp-fields dd { font-size: 14.5px; }
  .pp-link { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; margin: -12px 0 -10px; text-underline-offset: 4px; }
  .pp-about { grid-area: about; font-size: 14.5px; }
  .pp-stub { grid-template-columns: minmax(0,1fr) 120px; align-items: end; gap: 10px 16px; padding: 16px 18px 18px; border-left: 0; border-top: 2px dashed rgba(33,19,11,.3); }
  .pp-stub::before, .pp-stub::after { top: -13px; left: auto; bottom: auto; }
  .pp-stub::before { left: -12px; } .pp-stub::after { right: -12px; }
  .pp-stub-route { font-size: 20px; }
  .pp-stub .pp-bars { height: 44px; grid-column: 2; grid-row: 1 / span 2; align-self: center; }
  .pp-flip { grid-column: 1; min-height: 44px; }
  .pp-list { padding: 4px 18px 18px; }
  .pp-row { grid-template-columns: 1fr; gap: 4px; }
  .pp-go { min-height: 44px; }
  /* close and back live in the band, so they stay on screen and never sit over the text */
  .pp-close { top: 9px; right: 8px; z-index: 5; color: #fff7e8; }
  .pp-close:hover { color: #21130b; }
  .pp-backbtn { top: 9px; right: 56px; left: auto; bottom: auto; z-index: 5; height: 44px; padding: 0 10px; color: #fff7e8; font-size: 16px; }
  .pp-backbtn:hover { color: #21130b; }
}
@media (prefers-reduced-motion: reduce) {
  .pp-link span { transition: none; }
  .pp-link:hover span { transform: none; }
  .pp-inner, .pp-overlay, .pp-backbtn { transition-duration: .01s !important; transition-delay: 0s !important; }
  .pp-overlay.is-active .pp-pop, .pp-card.is-turning .pp-inner { animation: none; }
}`;

function ensureCss() {
  if (document.getElementById('pp-css')) return;
  const s = document.createElement('style'); s.id = 'pp-css'; s.textContent = CSS; document.head.appendChild(s);
}

const photoUrl = () => new URL(PHOTO, document.baseURI).href;

function overlayHtml() {
  const field = ([k, v, href]) => `<div><dt>${esc(k)}</dt><dd>${href ? `<a class="pp-link" href="${esc(href)}" target="_blank" rel="noopener">${esc(v)} <span aria-hidden="true">↗</span></a>` : esc(v)}</dd></div>`;
  const fields = FIELDS.filter(f => !f[2]).map(field).join(''), links = FIELDS.filter(f => f[2]).map(field).join('');
  const rows = EXP.map(e => `<div class="pp-row">
      <div><div class="pp-org">${esc(e.org)}</div><div class="pp-when">${esc(e.when)}</div></div>
      <div><div class="pp-rolel"><span class="pp-role">${esc(e.role)}</span>${e.go ? `<button type="button" class="pp-go" data-go="${e.go}" aria-label="Open the ${esc(e.link)} page">Open page →</button>` : ''}</div><p class="pp-text">${esc(e.text)}</p></div>
    </div>`).join('');
  return `<div class="pp-dialog">
    <div class="pp-stage">
      <button type="button" class="pp-close pp-pop" style="--d:2" aria-label="Close the boarding pass"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>
      <div class="pp-card pp-pop" style="--d:0" role="dialog" aria-modal="true" aria-label="Alex Sindhwani, boarding pass">
        <div class="pp-inner">
          <section class="pp-face pp-front" aria-label="Profile">
            <div class="pp-main">
              <div class="pp-band"><h3>Boarding pass</h3><span class="pp-route">YXE ${PLANE} YXU</span></div>
              <div class="pp-body">
                <img class="pp-photo" src="${photoUrl()}" alt="Alex Sindhwani" />
                <div class="pp-fwrap"><dl class="pp-fields">${fields}</dl><dl class="pp-fields pp-links">${links}</dl></div>
                <div class="pp-about">${ABOUT.map(a => `<p>${esc(a)}</p>`).join('')}</div>
              </div>
            </div>
            <div class="pp-stub">
              <div><div class="pp-stub-k">Boarding pass</div><div class="pp-stub-route">YXE → YXU</div><div class="pp-stub-name">Alex Sindhwani<br />Boarding · Summer 2027</div></div>
              ${bars('pp-bars', 34)}
              <button type="button" class="pp-flip" data-flip="exp">view experience →</button>
            </div>
          </section>
          <section class="pp-face pp-back" aria-label="Experience" aria-hidden="true">
            <div class="pp-band"><h3>Experience</h3><span class="pp-route">YXE ${PLANE} YXU</span></div>
            <div class="pp-list">${rows}</div>
          </section>
        </div>
      </div>
      <button type="button" class="pp-backbtn" data-flip="front"><span aria-hidden="true">←</span> back</button>
    </div>
  </div>`;
}

let current = null;

// opts: delay (ms before the pass pops in, so the 3D pass can lift first), onClose(), onGo(id)
export function openProfilePass(opts = {}) {
  if (current) return current;
  ensureCss();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ov = document.createElement('div'); ov.className = 'pp pp-overlay'; ov.innerHTML = overlayHtml();
  const card = ov.querySelector('.pp-card');
  let closed = false;

  function flip(toBack) {
    card.classList.remove('is-turning'); void card.offsetWidth; card.classList.add('is-turning');
    ov.classList.toggle('is-flipped', toBack);
    ov.querySelector('.pp-front').setAttribute('aria-hidden', String(toBack));
    ov.querySelector('.pp-back').setAttribute('aria-hidden', String(!toBack));
    setTimeout(() => { if (!closed) (toBack ? ov.querySelector('.pp-backbtn') : ov.querySelector('.pp-flip')).focus({ preventScroll: true }); }, reduce ? 0 : 600);
  }
  // capture phase on window, so Escape closes only the pass and not anything behind it
  function onKey(e) { if (e.key === 'Escape' && !document.querySelector('.lb.is-open')) { e.preventDefault(); e.stopImmediatePropagation(); close(); } }
  function close(goTo) {
    if (closed) return; closed = true; current = null;
    window.removeEventListener('keydown', onKey, true);
    ov.classList.remove('is-active');
    setTimeout(() => ov.remove(), goTo || reduce ? 0 : 460);
    if (goTo) opts.onGo && opts.onGo(goTo); else opts.onClose && opts.onClose();
  }
  ov.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('.pp-close') || t.classList.contains('pp-dialog') || t === ov) { close(); return; }
    const f = t.closest('[data-flip]'); if (f) { flip(f.dataset.flip === 'exp'); return; }
    const g = t.closest('[data-go]'); if (g) close(g.dataset.go);
  });
  card.addEventListener('animationend', e => { if (e.animationName === 'ppLift') card.classList.remove('is-turning'); });
  window.addEventListener('keydown', onKey, true);
  document.body.appendChild(ov);
  setTimeout(() => {
    if (closed) return;
    void ov.offsetWidth; ov.classList.add('is-active');
    setTimeout(() => { if (!closed) ov.querySelector('.pp-flip').focus({ preventScroll: true }); }, reduce ? 0 : 700);
  }, reduce ? 0 : (opts.delay ?? 0));
  current = { close: () => close(), flip: () => flip(true) };
  return current;
}
