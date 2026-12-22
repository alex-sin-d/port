// Illustrative OPL-style weekly ops pack. Every site, price and number here is invented:
// the real dashboards are under NDA. The maths is real, so the made-up numbers add up.

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = Array.from({ length: 17 }, (_, i) => 6 + i); // court slots 6 AM to 10 PM start
const SERIF = "'Young Serif', Georgia, serif", SANS = "'Hanken Grotesk', system-ui, sans-serif";
const C = { ink: '#21130b', paper: '#f4ead6', card: '#fbf6ea', line: 'rgba(33,19,11,.13)', muted: '#6b5a45', gold: '#c8902a', goldSoft: '#e8c27a', terra: '#b85a32', sage: '#3f7550', forest: '#2f5a3c' };

export const isPrime = (d, h) => (d < 5 ? h >= 17 && h < 22 : h >= 8 && h < 14);
export const inBlock = (d, h) => d >= 1 && d <= 3 && h >= 11 && h < 16; // Tue to Thu, 11 AM to 4 PM

export const SITES = [
  { id: '01', sport: 'Padel', courts: 6, U: 0.72, prime: 52, off: 38, real: 0.9 },
  { id: '02', sport: 'Pickleball', courts: 10, U: 0.8, prime: 30, off: 22, real: 0.86 },
  { id: '03', sport: 'Padel', courts: 4, U: 0.43, prime: 56, off: 40, real: 0.91 },
  { id: '04', sport: 'Pickleball', courts: 8, U: 0.48, prime: 34, off: 24, real: 0.84 },
  { id: '05', sport: 'Mixed', courts: 12, U: 0.63, prime: 44, off: 30, real: 0.88 },
  { id: '06', sport: 'Padel', courts: 5, U: 0.58, prime: 50, off: 36, real: 0.9 },
  { id: '07', sport: 'Pickleball', courts: 6, U: 0.69, prime: 30, off: 22, real: 0.87 },
  { id: '08', sport: 'Mixed', courts: 9, U: 0.53, prime: 40, off: 28, real: 0.86 }
];

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shape(d, h) {
  if (d < 5) { if (h < 9) return 0.5; if (h < 11) return 0.32; if (h < 16) return 0.15; if (h < 17) return 0.42; if (h < 22) return 0.95; return 0.5; }
  if (h < 8) return 0.3; if (h < 14) return 0.9; if (h < 18) return 0.6; if (h < 22) return 0.55; return 0.25;
}
// demand grid scaled so the weekly average equals the site's utilization
export function grid(site, scale = 1) {
  const r = rng(Number(site.id) * 7919), base = DAYS.map((_, d) => HOURS.map(h => Math.max(0.02, shape(d, h) + (r() - 0.5) * 0.12)));
  const at = k => base.map(row => row.map(v => Math.min(1, v * k)));
  const mean = g => g.flat().reduce((a, b) => a + b, 0) / (DAYS.length * HOURS.length);
  let lo = 0.1, hi = 4; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; mean(at(m)) < site.U * scale ? (lo = m) : (hi = m); }
  return at((lo + hi) / 2);
}
// weekly economics for a grid, with optional promo pricing in the target block
export function econ(site, g, discount = 0) {
  let booked = 0, rev = 0, list = 0;
  g.forEach((row, d) => row.forEach((u, i) => {
    const h = HOURS[i], hrs = u * site.courts, lp = isPrime(d, h) ? site.prime : site.off, p = lp * (inBlock(d, h) ? 1 - discount : 1);
    booked += hrs; list += hrs * lp; rev += hrs * p * site.real;
  }));
  const avail = site.courts * HOURS.length * DAYS.length;
  return { avail, booked, rev, U: booked / avail, price: rev / booked, listPrice: list / booked, realization: rev / list, revpach: rev / avail };
}
// the recommendation: fill the dead weekday block to a target at a discount
export function scenario(site, target = 0.45, discount = 0.15, cannib = 0) {
  const g0 = grid(site), g1 = g0.map((row, d) => row.map((u, i) => (inBlock(d, HOURS[i]) ? Math.max(u, target) : u)));
  let added = 0, existing = 0, blockU0 = 0, n = 0;
  g0.forEach((row, d) => row.forEach((u, i) => { if (inBlock(d, HOURS[i])) { added += (g1[d][i] - u) * site.courts; existing += u * site.courts; blockU0 += u; n++; } }));
  const promo = site.off * (1 - discount) * site.real;
  const gain = added * promo, discountCost = existing * site.off * discount * site.real;
  const cannibCost = added * cannib * (site.prime - site.off * (1 - discount)) * site.real;
  const net = gain - discountCost - cannibCost;
  const before = econ(site, g0), after = econ(site, g1, discount);
  // break-even fill: lowest block target where the week nets zero
  let be = null; for (let t = blockU0 / n; t <= 1.0001; t += 0.005) { let add = 0; g0.forEach((row, d) => row.forEach((u, i) => { if (inBlock(d, HOURS[i])) add += (Math.max(u, t) - u) * site.courts; })); if (add * promo - discountCost - add * cannib * (site.prime - site.off * (1 - discount)) * site.real >= 0) { be = t; break; } }
  return { g0, g1, added, existing, blockU0: blockU0 / n, gain, discountCost, cannibCost, net, annual: net * 52, before, after, breakEven: be };
}
// price / volume / mix bridge between two weeks (exact, sums to the change)
export function bridge(site, g0, g1, discount) {
  let H0 = 0, R0 = 0, H1 = 0, R1old = 0, R1 = 0;
  g0.forEach((row, d) => row.forEach((u, i) => { const h = HOURS[i], lp = isPrime(d, h) ? site.prime : site.off; H0 += u * site.courts; R0 += u * site.courts * lp * site.real; }));
  g1.forEach((row, d) => row.forEach((u, i) => { const h = HOURS[i], lp = isPrime(d, h) ? site.prime : site.off, hrs = u * site.courts; H1 += hrs; R1old += hrs * lp * site.real; R1 += hrs * lp * (inBlock(d, h) ? 1 - discount : 1) * site.real; }));
  const P0 = R0 / H0, volume = (H1 - H0) * P0, mix = R1old - H1 * P0, price = R1 - R1old;
  return { R0, R1, volume, mix, price };
}

const money = (v, dp = 0) => (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-CA', { minimumFractionDigits: dp, maximumFractionDigits: dp });
const signed = (v, dp = 0) => (v >= 0 ? '+' : '−') + '$' + Math.abs(v).toLocaleString('en-CA', { minimumFractionDigits: dp, maximumFractionDigits: dp });
const pct = (v, dp = 0) => (v * 100).toFixed(dp) + '%';
const pts = v => (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(1) + ' pts';
const heat = u => { const a = [246, 236, 214], b = [47, 90, 60], t = Math.max(0, Math.min(1, u)); return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`; };
const hr = h => (h === 12 ? '12p' : h > 12 ? h - 12 + 'p' : h + 'a');

function portfolio() {
  const rows = SITES.map(s => { const g = grid(s), e = econ(s, g), p = econ(s, grid(s, 1 - (rng(Number(s.id) * 31)() * 0.05 - 0.015))); return { s, e, p }; });
  const sum = (k, w) => rows.reduce((a, r) => a + r[w][k], 0);
  const cur = { booked: sum('booked', 'e'), rev: sum('rev', 'e'), avail: sum('avail', 'e') }, prev = { booked: sum('booked', 'p'), rev: sum('rev', 'p'), avail: sum('avail', 'p') };
  const med = a => { const s = [...a].sort((x, y) => x - y), m = s.length / 2; return (s[m - 1] + s[m]) / 2; };
  return { rows, cur, prev, medU: med(rows.map(r => r.e.U)), medP: med(rows.map(r => r.e.price)) };
}
const quad = (e, P) => (e.U >= P.medU ? (e.price >= P.medP ? 'Protect and expand' : 'Raise prime prices') : e.price >= P.medP ? 'Fill empty hours' : 'Fix the schedule');

export function mountOplDashboard(el) {
  const P = portfolio();
  const st = { tab: 0, site: '04', week: 'before', target: 0.45, discount: 0.15, cannib: 0.1 };
  el.innerHTML = '';
  const root = document.createElement('div'); root.className = 'oplx'; el.appendChild(root);
  const css = document.createElement('style');
  css.textContent = `
.oplx{--ink:${C.ink};color:var(--ink);font-family:${SANS};background:${C.paper};border-radius:6px;box-shadow:0 22px 48px rgba(0,0,0,.45);overflow:hidden}
.oplx *{box-sizing:border-box}
.oplx .bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 18px;padding:14px 18px;background:${C.ink};color:#f2e6cc}
.oplx .tabs{display:flex;flex-wrap:wrap;gap:6px}
.oplx .tab{min-height:38px;padding:0 14px;border:1px solid rgba(242,230,204,.3);border-radius:3px;background:transparent;color:#f2e6cc;font:600 12.5px/1 ${SANS};letter-spacing:.06em;cursor:pointer}
.oplx .tab[aria-pressed=true]{background:#f2e6cc;color:${C.ink};border-color:#f2e6cc}
.oplx .tab:hover{border-color:#f2e6cc}
.oplx .badge{padding:5px 8px;border-radius:2px;background:#d9a13b;color:${C.ink};font:700 10.5px/1 ${SANS};letter-spacing:.14em;text-transform:uppercase;white-space:nowrap}
.oplx .body{padding:18px}
.oplx .lab{font:600 10.5px/1.2 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${C.muted}}
.oplx .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.oplx .kpi{padding:12px 13px;border-radius:4px;background:${C.card};box-shadow:inset 0 0 0 1px ${C.line}}
.oplx .num{font:400 26px/1.05 ${SERIF};margin-top:7px}
.oplx .sub{margin-top:5px;font-size:12px;line-height:1.35;color:${C.muted}}
.oplx .up{color:${C.sage};font-weight:700}.oplx .dn{color:${C.terra};font-weight:700}
.oplx .two{display:flex;flex-wrap:wrap;gap:16px;margin-top:16px}
.oplx .panel{flex:1 1 340px;min-width:0;padding:14px;border-radius:4px;background:${C.card};box-shadow:inset 0 0 0 1px ${C.line}}
.oplx table{width:100%;border-collapse:collapse;font-size:12.5px}
.oplx th{text-align:left;font:600 10px/1.2 ${SANS};letter-spacing:.12em;text-transform:uppercase;color:${C.muted};padding:0 6px 7px 0}
.oplx td{padding:7px 6px 7px 0;border-top:1px solid ${C.line};white-space:nowrap}
.oplx tr.row{cursor:pointer}.oplx tr.row:hover td{background:rgba(200,144,42,.12)}
.oplx tr.sel td{background:rgba(200,144,42,.2)}
.oplx .tag{display:inline-block;padding:3px 6px;border-radius:2px;font-size:10.5px;font-weight:700;letter-spacing:.04em}
.oplx .seg{display:inline-flex;border:1px solid ${C.line};border-radius:3px;overflow:hidden}
.oplx .seg button{min-height:32px;padding:0 12px;border:0;background:transparent;font:600 12px/1 ${SANS};color:${C.ink};cursor:pointer}
.oplx .seg button[aria-pressed=true]{background:${C.ink};color:#f2e6cc}
.oplx select{min-height:34px;padding:0 8px;border:1px solid ${C.line};border-radius:3px;background:${C.card};font:600 13px ${SANS};color:${C.ink}}
.oplx .hm{display:grid;grid-template-columns:34px repeat(17,minmax(14px,1fr));gap:2px;font-size:10px}
.oplx .hm div{height:22px;border-radius:2px}
.oplx .hm .blk{box-shadow:inset 0 0 0 2px ${C.terra}}
.oplx .eq{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.oplx .eq .node{flex:1 1 120px;min-width:0}
.oplx .node{padding:10px 11px;border-radius:4px;background:#fff9ee;box-shadow:inset 0 0 0 1px ${C.line}}
.oplx .op{flex:none;font:400 22px ${SERIF};color:${C.muted}}
.oplx input[type=range]{width:100%;accent-color:${C.gold}}
.oplx .ctl{display:grid;gap:5px}
.oplx .ctl b{font:400 20px ${SERIF}}
.oplx .note{margin-top:12px;font-size:12px;line-height:1.45;color:${C.muted}}
@media (max-width:600px){.oplx .bench thead,.oplx .bench tbody{display:block}.oplx .bench tr{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,.75fr) minmax(0,.7fr) minmax(0,1fr) minmax(0,1fr) minmax(0,.95fr);align-items:baseline}.oplx .bench th,.oplx .bench td{padding-right:4px;font-size:11px}.oplx .bench th{font-size:8.5px;letter-spacing:.04em}.oplx .bench th:nth-child(n+2):nth-child(-n+6),.oplx .bench td:nth-child(n+2):nth-child(-n+6){text-align:right;padding:7px 0 7px 6px}.oplx .bench th:nth-child(n+2):nth-child(-n+6){padding-top:0}.oplx .bench th:nth-child(7){display:none}.oplx .bench td:nth-child(7){grid-column:1 / -1;padding-top:0;border-top:0}.oplx .bench tr.row{border-top:1px solid ${C.line}}.oplx .bench td:not(:nth-child(7)){border-top:0}.oplx .bench .panel{overflow-x:visible}}
@media (max-width:600px){.oplx .body{padding:12px}.oplx .num{font-size:22px}.oplx .hm{grid-template-columns:28px repeat(17,minmax(10px,1fr))}.oplx .hm div{height:16px}.oplx .op{display:none}}
`;
  root.appendChild(css);
  const view = document.createElement('div'); root.appendChild(view);

  const site = () => SITES.find(s => s.id === st.site);
  const delta = (a, b, f) => { const d = a - b; return `<span class="${d >= 0 ? 'up' : 'dn'}">${f(d)}</span>`; };

  function header() {
    const t = ['Portfolio', 'Site deep-dive', 'The recommendation'];
    return `<div class="bar"><div style="display:grid;gap:4px"><span style="font:400 19px/1.1 ${SERIF}">Weekly ops pack</span><span style="font-size:12px;color:#cdbf9f">8 sample sites · this week vs last week</span></div>
      <div class="tabs" role="tablist">${t.map((n, i) => `<button class="tab" data-tab="${i}" aria-pressed="${st.tab === i}">${n}</button>`).join('')}</div>
      <span class="badge">Illustrative data</span></div>`;
  }

  function tabPortfolio() {
    const c = P.cur, p = P.prev, U = c.booked / c.avail, Up = p.booked / p.avail, RP = c.rev / c.avail, RPp = p.rev / p.avail, PR = c.rev / c.booked, PRp = p.rev / p.booked;
    const idle = P.rows.reduce((a, r) => a + grid(r.s).reduce((x, row, d) => x + row.reduce((y, u, i) => y + (inBlock(d, HOURS[i]) ? (1 - u) * r.s.courts : 0), 0), 0), 0);
    const kpis = `<div class="kpis">
      <div class="kpi"><div class="lab">Utilization</div><div class="num">${pct(U, 1)}</div><div class="sub">${delta(U, Up, pts)} vs last week · booked ÷ available court-hours</div></div>
      <div class="kpi"><div class="lab">RevPACH</div><div class="num">${money(RP, 2)}</div><div class="sub">${delta(RP, RPp, v => signed(v, 2))} · revenue per available court-hour</div></div>
      <div class="kpi"><div class="lab">Realized price</div><div class="num">${money(PR, 2)}</div><div class="sub">${delta(PR, PRp, v => signed(v, 2))} · per booked hour, after discounts</div></div>
      <div class="kpi"><div class="lab">Weekly revenue</div><div class="num">${money(c.rev)}</div><div class="sub">${delta(c.rev, p.rev, v => signed(v))} vs last week</div></div>
      <div class="kpi"><div class="lab">Unsold midday hours</div><div class="num">${Math.round(idle).toLocaleString('en-CA')}</div><div class="sub">court-hours unsold, Tue to Thu, 11 AM to 4 PM</div></div></div>`;
    // 2x2: utilization vs realized price
    const W = 520, H = 300, pad = { l: 46, r: 14, t: 14, b: 38 }, x0 = 0.35, x1 = 0.9, y0 = 13, y1 = 52;
    const X = u => pad.l + ((u - x0) / (x1 - x0)) * (W - pad.l - pad.r), Y = v => H - pad.b - ((v - y0) / (y1 - y0)) * (H - pad.t - pad.b);
    const mx = X(P.medU), my = Y(P.medP);
    const qlab = (x, y, t, a) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="11" font-weight="700" fill="${C.muted}" letter-spacing=".08em">${t.toUpperCase()}</text>`;
    const dots = P.rows.map(r => { const sel = r.s.id === st.site, rr = 6 + r.s.courts * 0.9; return `<g data-site="${r.s.id}" style="cursor:pointer"><circle cx="${X(r.e.U)}" cy="${Y(r.e.price)}" r="${rr}" fill="${sel ? C.terra : C.gold}" fill-opacity="${sel ? 0.95 : 0.75}" stroke="${C.ink}" stroke-width="${sel ? 2 : 1}"/><text x="${X(r.e.U)}" y="${Y(r.e.price) + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${C.ink}">${r.s.id}</text></g>`; }).join('');
    const ticksX = [0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map(u => `<text x="${X(u)}" y="${H - pad.b + 16}" text-anchor="middle" font-size="10.5" fill="${C.muted}">${pct(u)}</text>`).join('');
    const ticksY = [20, 30, 40, 50].map(v => `<text x="${pad.l - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="10.5" fill="${C.muted}">$${v}</text>`).join('');
    const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Sites plotted by utilization and realized price, split into four quadrants at the portfolio medians" style="display:block;font-family:${SANS}">
      <rect x="${pad.l}" y="${pad.t}" width="${W - pad.l - pad.r}" height="${H - pad.t - pad.b}" fill="#fff9ee" stroke="${C.line}"/>
      <line x1="${mx}" y1="${pad.t}" x2="${mx}" y2="${H - pad.b}" stroke="${C.muted}" stroke-dasharray="4 4"/><line x1="${pad.l}" y1="${my}" x2="${W - pad.r}" y2="${my}" stroke="${C.muted}" stroke-dasharray="4 4"/>
      ${qlab(mx - 8, pad.t + 16, 'Fill empty hours', 'end')}${qlab(W - pad.r - 8, pad.t + 16, 'Protect and expand', 'end')}${qlab(mx - 8, H - pad.b - 10, 'Fix the schedule', 'end')}${qlab(W - pad.r - 8, H - pad.b - 10, 'Raise prime prices', 'end')}
      ${ticksX}${ticksY}<text x="${(W + pad.l) / 2}" y="${H - 4}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${C.muted}">UTILIZATION</text>
      <text transform="translate(12 ${(H - pad.b + pad.t) / 2}) rotate(-90)" text-anchor="middle" font-size="10.5" font-weight="700" fill="${C.muted}">REALIZED PRICE / HR</text>${dots}</svg>`;
    const table = `<table class="bench"><thead><tr><th>Site</th><th>Courts</th><th>Util.</th><th>Price</th><th>RevPACH</th><th>WoW</th><th>Play</th></tr></thead><tbody>${P.rows.map(r => `<tr class="row${r.s.id === st.site ? ' sel' : ''}" data-site="${r.s.id}"><td><b>${r.s.id}</b> ${r.s.sport}</td><td>${r.s.courts}</td><td>${pct(r.e.U)}</td><td>${money(r.e.price, 2)}</td><td>${money(r.e.revpach, 2)}</td><td>${delta(r.e.revpach, r.p.revpach, v => signed(v, 2))}</td><td><span class="tag" style="background:rgba(200,144,42,.18)">${quad(r.e, P)}</span></td></tr>`).join('')}</tbody></table>`;
    return `${kpis}<div class="two"><div class="panel" style="flex-basis:420px"><div class="lab" style="margin-bottom:8px">Where each site sits · split at the portfolio medians</div>${svg}<div class="note">Bubble size is court count. Click a site to open its deep-dive.</div></div>
      <div class="panel" style="overflow-x:auto"><div class="lab" style="margin-bottom:8px">Site benchmark</div>${table}</div></div>`;
  }

  function tabSite() {
    const s = site(), sc = scenario(s), g = st.week === 'before' ? sc.g0 : sc.g1, e0 = sc.before, e1 = sc.after, e = st.week === 'before' ? e0 : e1;
    const br = bridge(s, sc.g0, sc.g1, 0.15);
    const opts = SITES.map(x => `<option value="${x.id}"${x.id === st.site ? ' selected' : ''}>Site ${x.id} · ${x.sport} · ${x.courts} courts</option>`).join('');
    const head = `<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px"><select data-pick aria-label="Choose a site">${opts}</select>
      <div class="seg" role="group" aria-label="Week"><button data-week="before" aria-pressed="${st.week === 'before'}">Before</button><button data-week="after" aria-pressed="${st.week === 'after'}">After the change</button></div></div>`;
    const cells = DAYS.map((dn, d) => `<span style="align-self:center;font-weight:700;color:${C.muted}">${dn}</span>` + g[d].map((u, i) => `<div class="${inBlock(d, HOURS[i]) ? 'blk' : ''}" style="background:${heat(u)}" title="${dn} ${hr(HOURS[i])}: ${pct(u)} booked"></div>`).join('')).join('');
    const hm = `<div class="hm"><span></span>${HOURS.map(h => `<span style="text-align:center;color:${C.muted}">${h % 2 === 0 ? hr(h) : ''}</span>`).join('')}${cells}</div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin-top:10px;font-size:11.5px;color:${C.muted}"><span style="display:inline-flex;align-items:center;gap:6px">0%<span style="width:90px;height:9px;border-radius:2px;background:linear-gradient(90deg,${heat(0)},${heat(0.5)},${heat(1)})"></span>100% booked</span><span style="display:inline-flex;align-items:center;gap:6px"><span style="width:12px;height:12px;border-radius:2px;box-shadow:inset 0 0 0 2px ${C.terra}"></span>target block: Tue to Thu, 11 AM to 4 PM</span></div>`;
    const node = (lab, a, b, f) => `<div class="node"><div class="lab">${lab}</div><div class="num" style="font-size:21px">${f(st.week === 'before' ? a : b)}</div><div class="sub">${st.week === 'before' ? 'before' : delta(b, a, d => (f === pct ? pts(d) : signed(d, 2))) + ' vs before'}</div></div>`;
    const tree = `<div class="eq">${node('RevPACH', e0.revpach, e1.revpach, v => money(v, 2))}<span class="op">=</span>${node('Utilization', e0.U, e1.U, pct)}<span class="op">×</span>${node('Realized price', e0.price, e1.price, v => money(v, 2))}</div>
      <div class="sub" style="margin-top:10px">Realized price = ${money(e.listPrice, 2)} mix-weighted list price × ${pct(e.realization)} kept after discounts and refunds.</div>`;
    // price / volume / mix waterfall
    const steps = [['Before', br.R0, 'total'], ['Volume', br.volume], ['Mix', br.mix], ['Price', br.price], ['After', br.R1, 'total']];
    const W = 460, H = 210, pb = 30, top = 16, maxV = Math.max(br.R0, br.R1) * 1.08, minV = Math.min(br.R0, br.R1) * 0.86;
    const Y = v => top + (1 - (v - minV) / (maxV - minV)) * (H - top - pb), bw = 58, gap = (W - 20 - bw * 5) / 4;
    let run = br.R0;
    const bars = steps.map(([n, v, t], k) => { const x = 10 + k * (bw + gap); let y1, y2, col;
      if (t) { y1 = Y(v); y2 = Y(minV); col = C.ink; } else { const a = run, b = run + v; y1 = Y(Math.max(a, b)); y2 = Y(Math.min(a, b)); col = v >= 0 ? C.sage : C.terra; run = b; }
      const lab = t ? money(v) : signed(v);
      return `<rect x="${x}" y="${y1}" width="${bw}" height="${Math.max(2, y2 - y1)}" fill="${col}" rx="2"/><text x="${x + bw / 2}" y="${y1 - 5}" text-anchor="middle" font-size="11" font-weight="700" fill="${C.ink}">${lab}</text><text x="${x + bw / 2}" y="${H - 10}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${C.muted}">${n.toUpperCase()}</text>`; }).join('');
    const wf = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:560px" role="img" aria-label="Weekly revenue bridge from before to after, split into volume, mix and price effects">${bars}</svg>`;
    return `${head}<div class="two" style="margin-top:12px"><div class="panel"><div class="lab" style="margin-bottom:10px">Share of court-hours booked, by day and hour</div>${hm}</div></div>
      <div class="two" style="align-items:flex-start"><div class="panel"><div class="lab" style="margin-bottom:10px">What drives revenue · ${pct(e.U, 1)} of ${e.avail.toLocaleString('en-CA')} available court-hours a week</div>${tree}</div>
      <div class="panel"><div class="lab">Weekly revenue bridge · before to after</div><div style="display:block;font-family:${SANS}">${wf}</div><div class="note">Volume is the extra hours sold. Mix is the shift toward cheaper off-peak hours. Price is the promo discount, which also applies to hours that were already booked. The three add up exactly to the change.</div></div></div>`;
  }

  function calcOut() {
    const s = site(), r = scenario(s, st.target, st.discount, st.cannib);
    const be = r.breakEven == null ? 'not reachable at this discount' : pct(r.breakEven);
    return `<div class="kpis">
      <div class="kpi"><div class="lab">Net revenue a week</div><div class="num" style="color:${r.net >= 0 ? C.sage : C.terra}">${signed(r.net)}</div><div class="sub">${signed(r.annual)} a year if it holds</div></div>
      <div class="kpi"><div class="lab">Court-hours sold</div><div class="num">+${Math.round(r.added)}</div><div class="sub">a week, in the target block</div></div>
      <div class="kpi"><div class="lab">Site utilization</div><div class="num">${pct(r.after.U)}</div><div class="sub">from ${pct(r.before.U)} (${pts(r.after.U - r.before.U)})</div></div>
      <div class="kpi"><div class="lab">Break-even fill</div><div class="num">${be}</div><div class="sub">block fill where the discount pays for itself</div></div></div>
      <div class="panel" style="margin-top:12px"><div class="lab" style="margin-bottom:6px">Where the money comes from</div><table><tbody>
        <tr><td>New bookings at the promo price</td><td style="text-align:right" class="up">${signed(r.gain)}</td></tr>
        <tr><td>Discount given to people who already booked those hours</td><td style="text-align:right" class="dn">${signed(-r.discountCost)}</td></tr>
        <tr><td>Prime-time players who switch to the cheaper slot</td><td style="text-align:right" class="dn">${signed(-r.cannibCost)}</td></tr>
        <tr><td><b>Net change a week</b></td><td style="text-align:right"><b>${signed(r.net)}</b></td></tr></tbody></table></div>`;
  }

  function tabRec() {
    const s = site(), r0 = scenario(s);
    return `<div class="panel" style="background:#fff9ee"><div class="lab">The recommendation · Site ${s.id}</div>
      <div style="margin-top:8px;font:400 20px/1.3 ${SERIF}">Weekday afternoons sit at ${pct(r0.blockU0)} booked while evenings sell out. Fill Tue to Thu, 11 AM to 4 PM with a targeted off-peak promo and booking prompts to players who already play there.</div></div>
      <div class="two"><div class="panel" style="flex-basis:280px;display:grid;gap:16px;align-content:start"><div class="lab">Adjust the assumptions</div>
        <label class="ctl"><span class="sub" style="margin:0">Target fill in the block</span><b data-out="t">${pct(st.target)}</b><input type="range" data-k="target" min="${Math.ceil(r0.blockU0 * 100)}" max="75" step="1" value="${Math.round(st.target * 100)}"></label>
        <label class="ctl"><span class="sub" style="margin:0">Off-peak promo discount</span><b data-out="d">${pct(st.discount)}</b><input type="range" data-k="discount" min="0" max="30" step="1" value="${Math.round(st.discount * 100)}"></label>
        <label class="ctl"><span class="sub" style="margin:0">Share of new bookings that are prime players switching</span><b data-out="c">${pct(st.cannib)}</b><input type="range" data-k="cannib" min="0" max="40" step="1" value="${Math.round(st.cannib * 100)}"></label></div>
        <div style="flex:2 1 420px;min-width:0" data-calc>${calcOut()}</div></div>
      <div class="two"><div class="panel"><div class="lab" style="margin-bottom:6px">How I would test it</div><div style="font-size:13.5px;line-height:1.5">Run it at two sites against two matched control sites for six weeks. Track block utilization, RevPACH and prime bookings, and roll the discount back if prime bookings drop more than 5%.</div>
        <div class="note">Conservative on purpose: switching prime players are counted as lost revenue even though evenings run a waitlist and would likely refill.</div></div></div>`;
  }

  function render() {
    view.innerHTML = header() + `<div class="body">${st.tab === 0 ? tabPortfolio() : st.tab === 1 ? tabSite() : tabRec()}</div>`;
  }
  root.addEventListener('click', ev => {
    const t = ev.target.closest('[data-tab],[data-site],[data-week]'); if (!t || !root.contains(t)) return;
    if (t.dataset.tab != null) st.tab = Number(t.dataset.tab);
    else if (t.dataset.site) { st.site = t.dataset.site; st.tab = 1; st.week = 'before'; }
    else if (t.dataset.week) st.week = t.dataset.week;
    render();
  });
  root.addEventListener('change', ev => { if (ev.target.matches('[data-pick]')) { st.site = ev.target.value; render(); } });
  root.addEventListener('input', ev => {
    const k = ev.target.dataset && ev.target.dataset.k; if (!k) return;
    st[k] = Number(ev.target.value) / 100;
    const o = { target: 't', discount: 'd', cannib: 'c' }[k], out = root.querySelector(`[data-out="${o}"]`); if (out) out.textContent = pct(st[k]);
    const calc = root.querySelector('[data-calc]'); if (calc) calc.innerHTML = calcOut();
  });
  render();
  return { destroy() { el.innerHTML = ''; } };
}
