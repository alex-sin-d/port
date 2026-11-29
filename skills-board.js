// Technical skills as a circuit board: a custom carrier board built around the Raspberry Pi Pico 2 W
// that runs Ballthrow. Every clickable part is one skill. Board units are 0.1 mm (1000 x 700 = 100 x 70 mm).

const SANS = "'Hanken Grotesk', system-ui, sans-serif", SERIF = "'Young Serif', Georgia, serif";
const SILK = '#ece2c8', ETCH = '#a6a29a';
const PAD0 = 258.7, PITCH = 25.4, PY0 = 245, PY1 = 455;
const padX = i => PAD0 + i * PITCH;
let P = false; // true while drawing the portrait (phone) layout

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f = n => Math.round(n * 100) / 100;
const R = (x, y, w, h, a = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" ${a}/>`;
const Ci = (cx, cy, r, a = '') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" ${a}/>`;

// text that stays upright when the board is turned for phones
function T(cx, cy, s, size, o = {}) {
  const maxW = P ? (o.wp ?? o.w) : o.w, cw = o.cw ?? 0.66;
  const sz = maxW ? Math.min(size, maxW / Math.max(1, s.length * cw)) : size;
  const rot = P ? ` transform="rotate(-90 ${f(cx)} ${f(cy)})"` : '';
  return `<text x="${f(cx)}" y="${f(cy)}" font-size="${f(sz)}" fill="${o.fill || SILK}" font-weight="${o.wt || 700}" letter-spacing="${o.ls ?? 0.6}" text-anchor="middle" dominant-baseline="central" font-family="${o.ff || SANS}"${rot}>${esc(s)}</text>`;
}
// laser etching on a chip: a big first line and small lines under it
function etch(cx, cy, lines, w, wp, size = 13, fill = ETCH) {
  const sizes = lines.map((_, i) => (i ? size * 0.6 : size)), gap = 4;
  let off = -(sizes.reduce((a, b) => a + b, 0) + gap * (lines.length - 1)) / 2, o = '';
  lines.forEach((s, i) => { const c = off + sizes[i] / 2; off += sizes[i] + gap; o += T(P ? cx + c : cx, P ? cy : cy + c, s, sizes[i], { w, wp, fill, wt: i ? 600 : 800, ls: i ? 0.8 : 1.4, cw: 0.72 }); });
  return o;
}

// ---------- parts ----------
const land = (x, y, w, h) => R(x, y, w, h, 'fill="url(#gGold)" rx="1"');
function chipBody(x, y, w, h, rx = 3) { return R(x, y, w, h, `rx="${rx}" fill="url(#gChip)"`) + R(x + 1.5, y + 1.5, w - 3, h - 3, `rx="${Math.max(1, rx - 1)}" fill="none" stroke="rgba(255,255,255,.07)"`); }
const dimple = (x, y, r) => Ci(x, y, r, 'fill="#0c0b0a" stroke="rgba(255,255,255,.09)"');
function qfp(x, y, s, n) { // gull-wing pins on four sides
  let o = ''; const L = 11, m = s * 0.15, st = (s - 2 * m) / (n - 1), pw = Math.min(4.2, st * 0.55);
  for (let i = 0; i < n; i++) {
    const p = m + i * st;
    o += land(x + p - pw / 2 - 0.9, y - L - 1.5, pw + 1.8, L + 3) + R(x + p - pw / 2, y - L, pw, L, 'fill="url(#gTin)"');
    o += land(x + p - pw / 2 - 0.9, y + s - 1.5, pw + 1.8, L + 3) + R(x + p - pw / 2, y + s, pw, L, 'fill="url(#gTin)"');
    o += land(x - L - 1.5, y + p - pw / 2 - 0.9, L + 3, pw + 1.8) + R(x - L, y + p - pw / 2, L, pw, 'fill="url(#gTin)"');
    o += land(x + s - 1.5, y + p - pw / 2 - 0.9, L + 3, pw + 1.8) + R(x + s, y + p - pw / 2, L, pw, 'fill="url(#gTin)"');
  }
  return o + chipBody(x, y, s, s) + dimple(x + s * 0.13, y + s * 0.13, s * 0.04);
}
function qfn(x, y, s, n = 15) { // leadless: pads peek out at the edges
  let o = ''; const m = s * 0.1, st = (s - 2 * m) / (n - 1);
  for (let i = 0; i < n; i++) { const p = m + i * st; o += land(x + p - 1.6, y - 3, 3.2, 6) + land(x + p - 1.6, y + s - 3, 3.2, 6) + land(x - 3, y + p - 1.6, 6, 3.2) + land(x + s - 3, y + p - 1.6, 6, 3.2); }
  return o + chipBody(x, y, s, s, 2) + dimple(x + 7, y + 7, 2.6);
}
function tsop(x, y, w, h, n) { // pins along the top and bottom edges
  let o = ''; const m = w * 0.08, st = (w - 2 * m) / (n - 1);
  for (let i = 0; i < n; i++) { const p = m + i * st; o += land(x + p - 2.6, y - 7, 5.2, 9) + R(x + p - 2, y - 6, 4, 6, 'fill="url(#gTin)"') + land(x + p - 2.6, y + h - 2, 5.2, 9) + R(x + p - 2, y + h, 4, 6, 'fill="url(#gTin)"'); }
  return o + chipBody(x, y, w, h, 2) + dimple(x + 7, y + 7, 2.4);
}
function passive(x, y, rot, type) { // 0603 resistor or capacitor, centred on x,y
  const w = rot ? 8 : 16, h = rot ? 16 : 8, bx = x - w / 2, by = y - h / 2, body = type === 'C' ? '#b48a58' : '#1c1b1a';
  let o = land(bx - 1, by - 1, w + 2, h + 2) + R(bx, by, w, h, `fill="${body}" rx="1.2"`);
  return o + (rot ? R(bx, by, w, 3.2, 'fill="url(#gTin)"') + R(bx, by + h - 3.2, w, 3.2, 'fill="url(#gTin)"') : R(bx, by, 3.2, h, 'fill="url(#gTin)"') + R(bx + w - 3.2, by, 3.2, h, 'fill="url(#gTin)"'));
}
function header(x, y, cols, rows) { // black housing, gold square pins
  let o = R(x, y, cols * 25.4, rows * 25.4, 'rx="2" fill="#1b1a19"') + R(x + 1.5, y + 1.5, cols * 25.4 - 3, rows * 25.4 - 3, 'rx="1.5" fill="none" stroke="rgba(255,255,255,.06)"');
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const cx = x + 12.7 + c * 25.4, cy = y + 12.7 + r * 25.4; o += R(cx - 4.2, cy - 4.2, 8.4, 8.4, 'fill="url(#gGold)" rx=".8"') + R(cx - 4.2, cy - 4.2, 8.4, 2.6, 'fill="rgba(255,255,255,.35)"'); }
  return o;
}

function drawPico() {
  const X = 245, Y = 245, W = 510, H = 210; let o = '';
  for (let i = 0; i < 20; i++) { const x = padX(i); o += land(x - 7, Y - 12, 14, 17) + land(x - 7, Y + H - 5, 14, 17); }
  o += `<g filter="url(#fShBig)">${R(X, Y, W, H, 'rx="5" fill="url(#gPico)"')}</g>` + R(X + 1.5, Y + 1.5, W - 3, H - 3, 'rx="4" fill="none" stroke="rgba(255,255,255,.09)"');
  // internal copper under the Pico's own mask
  const ic = 'fill="none" stroke="#3e8455" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  o += `<path d="M290 300 L330 300 L345 285 L410 285" ${ic}/><path d="M290 395 L380 395 L400 375 L418 375" ${ic}/><path d="M568 300 L600 300" ${ic}/><path d="M568 400 L600 400" ${ic}/>`;
  for (let i = 0; i < 20; i++) {
    const x = padX(i);
    o += land(x - 5, Y, 10, 12) + `<path d="M${f(x - 5)} ${Y} A5 5 0 0 0 ${f(x + 5)} ${Y} Z" fill="url(#gTin)"/>` + `<ellipse cx="${f(x)}" cy="${Y - 4}" rx="5.5" ry="3.4" fill="url(#gTin)"/>`;
    o += land(x - 5, Y + H - 12, 10, 12) + `<path d="M${f(x - 5)} ${Y + H} A5 5 0 0 1 ${f(x + 5)} ${Y + H} Z" fill="url(#gTin)"/>` + `<ellipse cx="${f(x)}" cy="${Y + H + 4}" rx="5.5" ry="3.4" fill="url(#gTin)"/>`;
  }
  // micro-USB, regulator, BOOTSEL, crystal
  o += R(250, 312, 14, 7, 'fill="url(#gTin)"') + R(250, 381, 14, 7, 'fill="url(#gTin)"') + R(230, 318, 60, 64, 'rx="3" fill="url(#gMetal)"') + R(230, 328, 8, 44, 'rx="2" fill="#2b2e31"') + R(244, 324, 40, 52, 'rx="2" fill="none" stroke="rgba(0,0,0,.16)"');
  o += R(318, 334, 28, 28, 'rx="4" fill="#262423"') + R(321, 337, 22, 22, 'rx="3" fill="none" stroke="rgba(255,255,255,.07)"') + chipBody(356, 340, 22, 16, 2);
  o += R(312, 262, 34, 34, 'rx="3" fill="#2a2725"') + Ci(329, 279, 11, 'fill="url(#gBtn)"') + T(329, 305, 'BOOTSEL', 6.5, { fill: '#f6f2e8', w: 46, wp: 40, ls: 0.4 });
  o += R(380, 264, 30, 16, 'rx="7" fill="url(#gMetal)"');
  // flash, wireless can and antenna
  o += tsop(522, 332, 46, 34, 4) + etch(545, 349, ['4MB'], 36, 30, 8);
  o += R(600, 286, 104, 128, 'rx="3" fill="url(#gMetal)"') + R(605, 291, 94, 118, 'rx="2" fill="none" stroke="rgba(0,0,0,.18)"');
  for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) o += Ci(616 + a * 24, 300 + b * 100, 1.6, 'fill="rgba(0,0,0,.28)"');
  o += etch(652, 350, ['CYW43439', 'WI-FI · BT 5.2'], 88, 104, 11, '#575b60');
  o += `<path d="M716 296 L744 296 L744 310 L716 310 L716 324 L744 324 L744 338 L716 338 L716 352 L744 352 L744 366 L716 366 L716 380 L744 380 L744 394 L716 394 L716 404" fill="none" stroke="#4f9264" stroke-width="3"/>`;
  o += passive(408, 324, 1, 'C') + passive(408, 350, 1, 'C') + passive(408, 376, 1, 'C') + passive(440, 400, 0, 'C') + passive(466, 400, 0, 'C') + passive(500, 296, 0, 'R');
  o += T(258.7, 266, '1', 8, { fill: '#f6f2e8' }) + T(258.7, 434, '40', 8, { fill: '#f6f2e8' }) + T(560, 432, 'Pico 2 W', 16, { fill: '#f6f2e8', wt: 800, ls: 0.3, w: 130, wp: 150, cw: 0.55 });
  return o;
}
function drawZif() {
  let o = R(520, 62, 120, 120, 'rx="5" fill="url(#gZif)"') + R(526, 68, 102, 108, 'rx="3" fill="none" stroke="rgba(0,0,0,.13)"');
  for (let i = 0; i < 10; i++) { o += Ci(531 + i * 9.6, 72, 1.6, 'fill="rgba(50,36,22,.5)"') + Ci(531 + i * 9.6, 172, 1.6, 'fill="rgba(50,36,22,.5)"') + Ci(528, 80 + i * 9.4, 1.6, 'fill="rgba(50,36,22,.5)"') + Ci(626, 80 + i * 9.4, 1.6, 'fill="rgba(50,36,22,.5)"'); }
  o += R(636, 68, 9, 108, 'rx="3" fill="url(#gMetal)"') + R(630, 56, 16, 16, 'rx="5" fill="url(#gZif)"') + R(630, 56, 16, 16, 'rx="5" fill="none" stroke="rgba(0,0,0,.15)"');
  o += R(542, 84, 76, 76, 'rx="3" fill="#2c3a2c"') + R(546, 88, 4, 2.2, 'fill="url(#gGold)"') + R(610, 152, 4, 2.2, 'fill="url(#gGold)"') + R(553, 95, 54, 54, 'rx="4" fill="url(#gMetal)"');
  return o + etch(580, 122, ['ML', 'MODEL V0'], 44, 44, 18, '#4d5156');
}
function drawDip() {
  let o = R(380, 70, 90, 110, 'rx="4" fill="#1c1a19"') + R(384, 74, 82, 102, 'rx="3" fill="none" stroke="rgba(255,255,255,.06)"');
  for (let k = 0; k < 4; k++) { const y = 87.3 + k * 25.4; o += land(385, y - 4, 9, 8) + land(456, y - 4, 9, 8) + R(391, y - 3, 11, 6, 'fill="url(#gTin)"') + R(448, y - 3, 11, 6, 'fill="url(#gTin)"'); }
  return o + chipBody(401, 78, 48, 94, 3) + Ci(425, 78, 6, 'fill="#121110"') + etch(425, 128, ['C', 'ASX·C08'], 40, 48, 32);
}
function drawGps() {
  let o = R(780, 228, 125, 125, 'rx="4" fill="url(#gMod)"') + R(783, 231, 119, 119, 'rx="3" fill="none" stroke="rgba(255,255,255,.08)"');
  for (let i = 0; i < 6; i++) o += `<path d="M${f(788 + i * 20)} 353 A4 4 0 0 1 ${f(796 + i * 20)} 353 Z" fill="url(#gTin)"/>`;
  o += R(796, 236, 92, 92, 'rx="4" fill="url(#gCer)"') + R(809, 249, 66, 66, 'rx="2" fill="url(#gMetal)"') + Ci(850, 290, 5, 'fill="#8a7a5a"') + Ci(850, 290, 2.4, 'fill="url(#gTin)"');
  return o + T(842, 341, 'U9  MAPBOX', 10, { w: 110, wp: 110, fill: '#f0eadc' });
}
function drawUsbc() {
  let o = land(16, 382, 18, 12) + land(46, 382, 18, 12) + land(16, 466, 18, 12) + land(46, 466, 18, 12);
  o += R(18, 384, 14, 9, 'fill="url(#gTin)"') + R(48, 384, 14, 9, 'fill="url(#gTin)"') + R(18, 467, 14, 9, 'fill="url(#gTin)"') + R(48, 467, 14, 9, 'fill="url(#gTin)"');
  o += R(-8, 392, 84, 76, 'rx="9" fill="url(#gMetal)"') + R(-3, 398, 74, 64, 'rx="7" fill="none" stroke="rgba(0,0,0,.18)"') + R(-8, 410, 10, 40, 'rx="4" fill="#2a2d30"');
  return o + T(76, 492, 'J1  NEXT.JS · REACT', 12.5, { w: 150, wp: 104 });
}
function drawHdmi() {
  let o = land(940, 226, 16, 10) + land(940, 388, 16, 10) + R(934, 232, 74, 160, 'rx="5" fill="url(#gMetal)"') + R(939, 238, 64, 148, 'rx="4" fill="none" stroke="rgba(0,0,0,.18)"');
  o += `<path d="M1008 262 L996 268 L996 356 L1008 362 Z" fill="#2a2d30"/>`;
  return o + T(921, 220, 'J7  FIGMA · FRAMER', 12.5, { w: 156, wp: 150 });
}
function drawLeds() {
  let o = tsop(782, 418, 40, 22, 4) + etch(802, 429, ['DRV'], 30, 18, 8);
  [834, 870, 906].forEach((x, i) => { o += R(x, 414, 30, 30, 'rx="3" fill="#efece4"') + R(x + 2, 416, 26, 26, 'rx="2" fill="none" stroke="rgba(0,0,0,.1)"') + Ci(x + 15, 429, 11, `class="lens l${i}" fill="#f9f6ee" stroke="rgba(0,0,0,.08)"`) + Ci(x + 11, 426, 1.8, 'fill="#d24a3a"') + Ci(x + 15, 432, 1.8, 'fill="#3aa35a"') + Ci(x + 19, 426, 1.8, 'fill="#3a6ad2"'); });
  return o + T(856, 462, 'D1–3  HTML · CSS · TAILWIND · GSAP', 11, { w: 236, wp: 110 });
}
function drawDriver(x, y) {
  let o = R(x, y, 80, 110, 'rx="3" fill="url(#gDrv)"') + R(x + 2, y + 2, 76, 106, 'rx="2" fill="none" stroke="rgba(255,255,255,.08)"');
  for (let k = 0; k < 8; k++) o += Ci(x + 8, y + 13 + k * 12.3, 3, 'fill="url(#gGold)"') + Ci(x + 72, y + 13 + k * 12.3, 3, 'fill="url(#gGold)"');
  o += R(x + 15, y + 22, 50, 64, 'rx="2" fill="url(#gHeat)"');
  for (let k = 0; k < 7; k++) o += R(x + 19 + k * 6.6, y + 24, 2.4, 60, 'fill="rgba(40,44,48,.35)"');
  return o;
}
function drawSteppers() { return drawDriver(75, 520) + drawDriver(170, 520) + T(162, 654, 'M2 M3  STEPPERS · BELTS', 12, { w: 190, wp: 120 }); }
function drawPower() {
  let o = land(294, 538, 8, 22) + land(330, 538, 8, 22) + R(296, 540, 40, 18, 'rx="2" fill="#d27a2a"') + R(296, 540, 6, 18, 'fill="url(#gTin)"') + R(330, 540, 6, 18, 'fill="url(#gTin)"');
  o += land(302, 563, 36, 8) + R(304, 564, 32, 6, 'fill="url(#gTin)"') + chipBody(300, 570, 40, 24, 2) + [306, 318, 330].map(x => R(x - 2, 594, 4, 8, 'fill="url(#gTin)"')).join('');
  o += R(282, 604, 80, 48, 'rx="3" fill="url(#gTerm)"') + R(286, 608, 72, 40, 'rx="2" fill="none" stroke="rgba(255,255,255,.12)"');
  [302, 342].forEach(x => { o += Ci(x, 624, 12, 'fill="url(#gMetal)"') + R(x - 9, 622.5, 18, 3, 'fill="rgba(0,0,0,.4)"') + R(x - 9, 646, 18, 6, 'fill="#17364a"'); });
  return o + T(322, 670, 'J6  +24 V · GND', 11, { w: 110, wp: 90 });
}
function drawBreakout() {
  let o = R(510, 535, 92, 70, 'rx="4" fill="url(#gBrk)"') + R(512, 537, 88, 66, 'rx="3" fill="none" stroke="rgba(255,255,255,.12)"');
  o += Ci(518, 543, 3.4, 'fill="url(#gGold)"') + Ci(594, 543, 3.4, 'fill="url(#gGold)"') + land(541, 533, 8, 6) + land(557, 533, 8, 6);
  for (let k = 0; k < 6; k++) o += Ci(523 + k * 13.2, 595, 3.6, 'fill="url(#gGold)"') + Ci(523 + k * 13.2, 595, 1.5, 'fill="#3a1a10"');
  return o + chipBody(543, 556, 26, 26, 2) + T(556, 569, 'IMU', 7, { fill: ETCH, w: 22, wp: 22 }) + T(556, 547, 'KALMAN FILTER', 7, { fill: '#f6e9dc', w: 80, wp: 60 });
}
function drawFpc() {
  let o = R(654, 632, 84, 98, 'fill="url(#gKap)"') + R(654, 632, 84, 14, 'fill="rgba(90,50,10,.35)"');
  for (let k = 0; k < 9; k++) o += R(660 + k * 9, 646, 2, 84, 'fill="rgba(150,80,20,.55)"');
  o += R(640, 608, 112, 24, 'rx="2" fill="#1b1a19"') + R(640, 626, 112, 7, 'rx="1" fill="#d8c8a2"');
  for (let k = 0; k < 14; k++) o += R(646 + k * 7.6, 604, 3, 6, 'fill="url(#gTin)"');
  return o + T(696, 684, 'OPENCV', 12, { fill: '#5a3410', w: 76, wp: 80 }) + T(624, 620, 'J5', 10, {});
}
function drawTps() {
  let o = '';
  [800, 826, 852, 878].forEach((x, i) => [545, 575].forEach((y, j) => { o += Ci(x, y, 7.5, 'fill="url(#gGold)"') + Ci(x - 2, y - 2, 2.2, 'fill="rgba(255,255,255,.45)"') + T(x, y + 13, 'TP' + (1 + i + j * 4), 6, { w: 22, wp: 22 }); }));
  return o + T(838, 604, 'TP1–TP83', 11, { w: 110, wp: 80 });
}
function drawTitle() {
  let o = R(772, 616, 168, 52, 'fill="none" stroke="#ece2c8" stroke-width="1.4"') + `<path d="M772 634 L940 634" stroke="#ece2c8" stroke-width="1"/>`;
  return o + T(856, 625, 'AS-1 · TECHNICAL SKILLS', 10, { w: 160, wp: 46 }) + T(856, 646, 'REV 2026 · A. SINDHWANI', 8.5, { w: 160, wp: 46 }) + T(856, 659, 'DESIGNED IN FUSION 360', 8.5, { w: 160, wp: 46 });
}
function drawStandoff() {
  let o = Ci(36, 664, 27, 'fill="url(#gFil)"');
  for (let r = 18; r <= 26; r += 2.6) o += Ci(36, 664, r, 'fill="none" stroke="rgba(60,20,8,.25)" stroke-width=".8"');
  return o + Ci(36, 664, 15, 'fill="url(#gGold)"') + Ci(36, 664, 9, 'fill="#120c08"') + T(120, 684, 'H4  3D-PRINTED', 11, { w: 120, wp: 70 });
}

// ---------- skills ----------
const PROJ = {
  ballthrow: { name: 'Ballthrow', go: 'ftmotion' }, usc: { name: 'Western USC', go: 'usc' }, opl: { name: 'OPL Tour', go: 'opl' },
  cases: { name: 'Case Competitions', go: 'cases' }, course: { name: 'Coursework' }, design: { name: 'Design' }
};
const SWITCHES = [
  ['ballthrow', ['pico', 'ml', 'opencv', 'kalman', 'matlab', 'mcp', 'steppers', 'power', 'print', 'fusion', 'excel', 'discovery', 'fin', 'gtm']],
  ['usc', ['next', 'mapbox', 'web', 'tp', 'discovery', 'present']],
  ['opl', ['sql', 'excel', 'powerbi', 'python', 'pricing', 'kpi', 'present']],
  ['cases', ['excel', 'fin', 'sens', 'credit', 'kpi', 'gtm', 'present']],
  ['course', ['python', 'java', 'c', 'git', 'linux', 'fin']],
  ['design', ['figma', 'web', 'next']]
];
const ZONES = [['core', 'Core'], ['compute', 'Compute'], ['data', 'Data'], ['web', 'Web and I/O'], ['sense', 'Vision and sensing'], ['motion', 'Motion and power'], ['tools', 'Design and tools'], ['biz', 'Analysis and strategy']];

const PODS = [
  { id: 'pico', zone: 'core', ref: 'M1', part: 'Raspberry Pi Pico 2 W', skill: 'Raspberry Pi Pico 2W', status: 'done', rect: [226, 230, 534, 240], led: [300, 428], draw: drawPico,
    used: [['ballthrow', 'The controller in Ballthrow. It drives the steppers, takes moves from the vision system and already runs the one-axis prototype.']] },
  { id: 'python', zone: 'core', ref: 'U1', part: 'RP2350 microcontroller', skill: 'Python', status: 'done', rect: [410, 305, 90, 90], led: [506, 318], draw: () => qfn(420, 315, 70) + etch(455, 350, ['PYTHON', 'RP2350'], 58, 58, 12.5),
    used: [['opl', 'Cleaning and checking booking and payment exports before they went into the weekly reports.'], ['course', 'Programming and data work across my CS courses.']] },
  { id: 'java', zone: 'compute', ref: 'U2', part: 'Main processor', skill: 'Java', status: 'done', rect: [70, 58, 126, 126], led: [200, 66], draw: () => qfp(88, 76, 90, 14) + etch(133, 121, ['JAVA', 'ASX·J17'], 74, 74, 17) + T(96, 50, 'U2', 10, {}),
    used: [['course', 'CS 1027 (Computer Science Fundamentals II) and CS 2210 (Data Structures and Algorithms): object-oriented programming, data structures and algorithms, all in Java.']] },
  { id: 'mcp', zone: 'web', ref: 'U3', part: 'USB bridge chip', skill: 'MCP server and Claude skills', status: 'build', rect: [220, 63, 116, 116], led: [342, 68], draw: () => qfp(238, 81, 80, 12) + etch(278, 121, ['MCP', 'BALLTHROW'], 68, 68, 11) + T(246, 55, 'U3', 10, {}),
    used: [['ballthrow', "In the build now. A small MCP server I'm writing so Claude can read Ballthrow's real throw logs, parts costs and accelerator milestones, plus three skills for the jobs I keep doing by hand: the weekly test report, the accelerator update and a red-team check. Claude Code writes the first draft, but I review every result and restructure it from there, because on data this complex I've learned Claude gets things wrong, so nothing goes out until I've checked it."]] },
  { id: 'c', zone: 'compute', ref: 'U4', part: '8-pin chip in a socket', skill: 'C', status: 'build', rect: [374, 64, 102, 122], led: [494, 70], draw: () => drawDip() + T(392, 58, 'U4', 10, {}),
    used: [['course', "Learning it this term in CS 2211 (Software Tools and Systems Programming): labs in C on Western's Linux servers. Still in progress."]] },
  { id: 'ml', zone: 'compute', ref: 'U5', part: 'Accelerator chip in a socket', skill: 'Machine learning', status: 'build', rect: [514, 50, 138, 138], led: [662, 72], draw: () => drawZif() + T(532, 47, 'U5', 10, {}),
    used: [['ballthrow', 'Training a model to correct the physics-based catch predictions. In the build now, and learning as I go.']] },
  { id: 'sql', zone: 'data', ref: 'U6', part: 'Memory controller', skill: 'SQL', status: 'done', rect: [682, 66, 112, 112], led: [800, 74], draw: () => qfp(700, 84, 76, 12) + etch(738, 122, ['SQL', 'ASX·Q12'], 64, 64, 17) + T(700, 186, 'U6', 10, {}),
    used: [['opl', 'Joining bookings, open hours and payments on court and time slot, so utilization was real, not an estimate.']] },
  { id: 'excel', zone: 'data', ref: 'U7', part: 'Memory chip', skill: 'Excel and Google Sheets', status: 'done', rect: [812, 54, 136, 70], led: [948, 66], draw: () => tsop(820, 66, 120, 46, 10) + etch(880, 89, ['EXCEL', 'SHEETS'], 100, 40, 14) + T(964, 92, 'U7', 10, {}),
    used: [['opl', 'Weekly reports across 35 facilities.'], ['ballthrow', 'The unit economics and venue payback models.'], ['cases', 'The budgets and sensitivity tables behind our pitches.']] },
  { id: 'powerbi', zone: 'data', ref: 'U8', part: 'Memory chip', skill: 'Power BI', status: 'done', rect: [812, 122, 136, 70], led: [948, 136], draw: () => tsop(820, 134, 120, 46, 10) + etch(880, 157, ['POWER BI', 'DASHBOARDS'], 100, 40, 13) + T(964, 160, 'U8', 10, {}),
    used: [['opl', 'Dashboards benchmarking 35 facilities on utilization, pricing and scheduling.']] },
  { id: 'next', zone: 'web', ref: 'J1', part: 'USB-C port', skill: 'Next.js and React', status: 'done', rect: [-12, 378, 96, 124], led: [92, 390], draw: drawUsbc,
    used: [['usc', 'The app prototype the USC now uses as the reference build for its official student app.'], ['design', 'My own portfolio site.']] },
  { id: 'mapbox', zone: 'web', ref: 'U9', part: 'GPS module', skill: 'Mapbox', status: 'done', rect: [774, 222, 137, 137], led: [918, 238], draw: drawGps,
    used: [['usc', 'The 3D campus map, with 169 events mapped to the exact building and room.']] },
  { id: 'web', zone: 'web', ref: 'D1–3', part: 'RGB LEDs and driver', skill: 'HTML/CSS, Tailwind, GSAP', status: 'done', rect: [774, 404, 176, 66], led: [952, 422], draw: drawLeds,
    used: [['usc', "The app's interface."], ['design', 'My portfolio site: layout in Tailwind and scroll animation in GSAP.']] },
  { id: 'opencv', zone: 'sense', ref: 'J5', part: 'Camera connector', skill: 'OpenCV', status: 'build', rect: [612, 598, 148, 136], led: [762, 600], draw: drawFpc,
    used: [['ballthrow', "The camera software that tracks the ball in flight. It's the step I'm on now, and I'm learning as I go."]] },
  { id: 'kalman', zone: 'sense', ref: 'U10', part: 'Motion sensor on a breakout board', skill: 'Kalman filtering', status: 'build', rect: [504, 529, 104, 82], led: [612, 534], draw: drawBreakout,
    used: [['ballthrow', 'Predicting where the ball will land from the first few frames, so the catcher gets a head start. In the build now.']] },
  { id: 'matlab', zone: 'sense', ref: 'U11', part: 'Precision signal chip', skill: 'MATLAB Simscape', status: 'build', rect: [384, 550, 98, 56], led: [488, 556], draw: () => tsop(405, 562, 70, 36, 8) + etch(440, 580, ['MATLAB', 'SIMSCAPE'], 60, 30, 11) + T(392, 584, 'U11', 9, {}),
    used: [['ballthrow', 'Used it to check the catch and speed maths before sizing the drivetrain. Still learning it as I go.']] },
  { id: 'steppers', zone: 'motion', ref: 'M2–M3', part: 'Stepper drivers with heatsinks', skill: 'Closed-loop steppers and belt drives', status: 'done', rect: [70, 514, 186, 148], led: [262, 520], draw: drawSteppers,
    used: [['ballthrow', 'The belt-driven gantry on V-Slot rails. The one-axis prototype already moves on command.']] },
  { id: 'power', zone: 'motion', ref: 'J6', part: '24 V terminal and fuse', skill: 'Power distribution', status: 'done', rect: [278, 532, 92, 148], led: [374, 538], draw: drawPower,
    used: [['ballthrow', 'The fused 24 V system that feeds the motors and the controller.']] },
  { id: 'print', zone: 'motion', ref: 'H4', part: '3D-printed standoff', skill: '3D printing', status: 'done', rect: [4, 632, 64, 64], led: [72, 640], draw: drawStandoff,
    used: [['ballthrow', 'Printed parts for the prototype.']] },
  { id: 'fusion', zone: 'tools', ref: 'TB1', part: 'Board title block', skill: 'Fusion 360', status: 'done', rect: [768, 612, 176, 60], led: [952, 616], draw: drawTitle,
    used: [['ballthrow', 'Designed the gantry in Fusion 360, all 21 design drawings.']] },
  { id: 'figma', zone: 'tools', ref: 'J7', part: 'Display connector', skill: 'Figma and Framer', status: 'done', rect: [842, 210, 168, 186], led: [972, 404], draw: drawHdmi,
    used: [['design', 'Interface mockups in Figma, and the Echoes designathon prototype in Framer.']] },
  { id: 'git', zone: 'tools', ref: 'J2', part: 'Debug header', skill: 'Git', status: 'done', rect: [130, 232, 60, 158], led: [196, 244], draw: () => header(134, 236, 2, 5) + T(159, 380, 'J2  GIT', 12, { w: 70, wp: 60 }),
    used: [['course', 'Version control for my CS 2211 (Software Tools and Systems Programming) labs and my own builds.']] },
  { id: 'linux', zone: 'tools', ref: 'J3', part: 'Serial header', skill: 'Linux and the command line', status: 'done', rect: [14, 294, 114, 60], led: [128, 322], draw: () => header(20, 300, 4, 1) + T(71, 344, 'J3  LINUX · CLI', 11.5, { w: 110, wp: 56 }),
    used: [['course', "CS 2211 (Software Tools and Systems Programming): compiling, debugging and moving files over ssh and sftp on Western's Linux servers."]] },
  { id: 'tp', zone: 'tools', ref: 'TP1–83', part: 'Test points', skill: 'Automated testing', status: 'done', rect: [784, 529, 112, 82], led: [900, 532], draw: drawTps,
    used: [['usc', '83 automated tests that check every event resolves to the right building and room.']] }
  ,
  { id: 'discovery', zone: 'biz', mod: 1, ref: 'MK1', part: 'Microphone', skill: 'Customer discovery', status: 'done', hx: 37, hy: 37, top: -37, pdx: 0, draw: mic, lab: 'CUSTOMER DISCOVERY',
    used: [['ballthrow', '19 interviews with players and home golf-sim owners that moved the target market.'], ['usc', 'Built the orientation app around what about 35 students told me.']] },
  { id: 'fin', zone: 'biz', mod: 1, ref: 'U13', part: 'Main processor', skill: 'Accounting and budgeting', status: 'done', hx: 57, hy: 57, top: -57, pdx: 0, draw: finChip, lab: 'ACCOUNTING · BUDGETS',
    used: [['cases', 'Our $426K pilot budget for Pitch the Future, which came in $74K under the $500K cap.'], ['ballthrow', 'The budget for Ballthrow, which I built in Excel.'], ['course', 'BUS 2257 (Accounting and Business Analysis) this term: preparing an income statement, a statement of changes in equity and a balance sheet, then using them in case-style questions.']] },
  { id: 'sens', zone: 'biz', mod: 1, ref: 'SW1', part: 'DIP switch bank', skill: 'Sensitivity testing', status: 'done', hx: 52, hy: 31, top: -31, pdx: 0, draw: dipBank, lab: 'SENSITIVITY TESTING',
    used: [['cases', "Showed Pitch the Future's budget still held if build hours ran a third over plan, and stress-tested TD's debt coverage if rent doubled."]] },
  { id: 'pricing', zone: 'biz', mod: 1, ref: 'RV1', part: 'Trimmer potentiometer', skill: 'Pricing analysis', status: 'done', hx: 34, hy: 34, top: -34, pdx: 0, draw: trimmer, lab: 'PRICING ANALYSIS',
    used: [['opl', 'Pricing windows and court allocation for padel and pickleball facilities, presented to the owners.']] },
  { id: 'credit', zone: 'biz', mod: 1, ref: 'U14', part: 'Protection chip', skill: 'Credit analysis', status: 'done', hx: 47, hy: 47, top: -34, pdx: 30, draw: creditChip, lab: 'CREDIT ANALYSIS',
    used: [['cases', 'A $1.65M credit package for TD: each facility tied to the risk it covers, covenants as early warnings and a debt coverage stress test.']] },
  { id: 'kpi', zone: 'biz', mod: 1, ref: 'DS1', part: 'OLED display', skill: 'KPI design', status: 'done', hx: 59, hy: 45, top: -45, pdx: 0, draw: oled, lab: 'KPI DESIGN',
    used: [['opl', 'The weekly KPI pack: utilization, revenue per court-hour, schedule gaps and waitlist pressure.'], ['cases', 'Success metrics for Pitch the Future: late check-ins, room-ready accuracy and overtime.']] },
  { id: 'gtm', zone: 'biz', mod: 1, ref: 'U12', part: 'Radio module', skill: 'Go-to-market strategy', status: 'done', hx: 51, hy: 35, top: -35, pdx: 0, draw: radio, lab: 'GO-TO-MARKET',
    used: [['ballthrow', 'Moved the beachhead from quarterbacks to households that already own a golf sim, plus venues.'], ['cases', "Duolingo Episodes' free teaser into Max, and how TD wins the client from its current bank."]] },
  { id: 'present', zone: 'biz', mod: 1, ref: 'LS1', part: 'Speaker', skill: 'Client presentations', status: 'done', hx: 37, hy: 37, top: -37, pdx: 0, draw: speaker, lab: 'CLIENT PRESENTATIONS',
    used: [['opl', 'Presented pricing, court allocation and programming changes to facility owners.'], ['cases', 'Pitched in all three competitions, including the top 3 final at Pitch the Future.'], ['usc', 'Pitched my prototype to the USC, which brought me onto the app.']] }
];
const BY = Object.fromEntries(PODS.map(p => [p.id, p]));

// ---------- copper ----------
// a bus from Pico pads to a part, laid out so no two traces in it cross
function bus(pod, side, pads, pins, pinY, d0, w = 5, gap = 8) {
  const edge = side < 0 ? PY0 : PY1, xs = pads.map(padX), n = pads.length, left = pins[0] < xs[0];
  return xs.map((x, k) => { const order = left ? k : n - 1 - k, lane = edge + side * (d0 + order * gap); return { pod, w, pts: [[x, edge + side * 9], [x, lane], [pins[k], lane], [pins[k], pinY]] }; });
}
const TRACES = [
  ...bus('java', -1, [0, 1], [118, 132], 178, 39), ...bus('mcp', -1, [3, 4], [296, 310], 173, 19), ...bus('c', -1, [7, 8], [418, 432], 180, 15),
  ...bus('ml', -1, [11, 12], [570, 584], 182, 13), ...bus('sql', -1, [15, 16], [728, 742], 172, 39),
  { pod: 'mapbox', w: 5, pts: [[715.9, 236], [715.9, 214], [806, 214], [806, 228]] }, { pod: 'mapbox', w: 5, pts: [[741.3, 236], [741.3, 222], [790, 222], [790, 228]] },
  ...bus('steppers', 1, [0, 1, 2], [150, 214, 234], 520, 17), ...bus('power', 1, [4, 5], [306, 326], 538, 41, 9, 9), ...bus('matlab', 1, [7, 8], [430, 446], 556, 17),
  ...bus('kalman', 1, [10, 11], [545, 561], 535, 17), ...bus('opencv', 1, [13, 14, 15], [668, 686, 704], 608, 33), ...bus('tp', 1, [17, 18], [800, 826], 538, 21),
  { pod: 'excel', w: 4, pts: [[788, 98], [820, 98]] }, { pod: 'excel', w: 4, pts: [[788, 108], [820, 108]] },
  { pod: 'powerbi', w: 4, pts: [[788, 140], [820, 140]] }, { pod: 'powerbi', w: 4, pts: [[788, 150], [820, 150]] },
  { pod: 'git', w: 5, via: 1, pts: [[216, 274.1], [185, 274.1]] }, { pod: 'git', w: 5, via: 1, pts: [[216, 299.5], [185, 299.5]] }, { pod: 'git', w: 5, via: 1, pts: [[216, 324.9], [185, 324.9]] },
  { pod: 'linux', w: 5, via: 1, pts: [[216, 220], [83.5, 220], [83.5, 300]] }, { pod: 'linux', w: 5, via: 1, pts: [[228, 230], [108.9, 230], [108.9, 300]] },
  { pod: 'next', w: 5, via: 1, pts: [[216, 420], [76, 420]] }, { pod: 'next', w: 5, via: 1, pts: [[216, 440], [76, 440]] },
  { pod: 'figma', w: 5, via: 1, pts: [[768, 384], [916, 384], [916, 300], [934, 300]] }, { pod: 'figma', w: 5, via: 1, pts: [[778, 396], [926, 396], [926, 320], [934, 320]] },
  { pod: 'web', w: 4, via: 1, pts: [[766, 426], [782, 426]] }, { pod: 'web', w: 4, pts: [[822, 429], [834, 429]] }, { pod: 'web', w: 4, pts: [[864, 429], [870, 429]] }, { pod: 'web', w: 4, pts: [[900, 429], [906, 429]] },
  { pod: 'python', w: 3, pts: [[490, 341], [522, 341]] }, { pod: 'python', w: 3, pts: [[490, 357], [522, 357]] }, { pod: 'python', w: 3, pts: [[490, 377], [600, 377]] }
];
const STUBS = [[5, -1], [9, -1], [14, -1], [3, 1], [6, 1], [9, 1], [16, 1]];
const SERIES = [[200, 274.1], [200, 299.5], [200, 324.9], [150, 420], [150, 440]];

function chamfer(pts, r = 10) {
  const p = pts.filter((q, i) => i === 0 || q[0] !== pts[i - 1][0] || q[1] !== pts[i - 1][1]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], [cx, cy] = p[i + 1], l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by), c = Math.min(r, l1 / 2, l2 / 2);
    d += ` L${f(bx - (bx - ax) / l1 * c)} ${f(by - (by - ay) / l1 * c)} L${f(bx + (cx - bx) / l2 * c)} ${f(by + (cy - by) / l2 * c)}`;
  }
  const z = p[p.length - 1]; return d + ` L${f(z[0])} ${f(z[1])}`;
}
const via = (x, y) => Ci(x, y, 5.5, 'fill="url(#gGold)"') + Ci(x, y, 2.4, 'fill="#14231a"');

const DEFS = `<defs>
<linearGradient id="gBoard" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f5f3f"/><stop offset=".55" stop-color="#28543a"/><stop offset="1" stop-color="#1f4630"/></linearGradient>
<linearGradient id="gGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1d58c"/><stop offset=".5" stop-color="#c8962e"/><stop offset="1" stop-color="#e5c06a"/></linearGradient>
<linearGradient id="gTin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f3f4"/><stop offset=".5" stop-color="#a9adb2"/><stop offset="1" stop-color="#dfe1e3"/></linearGradient>
<linearGradient id="gChip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d2a28"/><stop offset="1" stop-color="#151413"/></linearGradient>
<linearGradient id="gMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eceef0"/><stop offset=".45" stop-color="#b3b7bc"/><stop offset=".7" stop-color="#d6d9dc"/><stop offset="1" stop-color="#9da2a7"/></linearGradient>
<linearGradient id="gPico" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#367a4c"/><stop offset="1" stop-color="#265c3b"/></linearGradient>
<linearGradient id="gHeat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2e5e8"/><stop offset="1" stop-color="#8f9499"/></linearGradient>
<linearGradient id="gDrv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b3f82"/><stop offset="1" stop-color="#2f2759"/></linearGradient>
<linearGradient id="gBrk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c25c3c"/><stop offset="1" stop-color="#94402a"/></linearGradient>
<linearGradient id="gKap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d99434"/><stop offset=".8" stop-color="#c47b1f"/><stop offset="1" stop-color="#c47b1f" stop-opacity="0"/></linearGradient>
<linearGradient id="gTerm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f84ab"/><stop offset="1" stop-color="#245a7c"/></linearGradient>
<linearGradient id="gCer" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2d2ad"/><stop offset="1" stop-color="#bca67c"/></linearGradient>
<linearGradient id="gMod" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a4e6e"/><stop offset="1" stop-color="#1c374f"/></linearGradient>
<linearGradient id="gZif" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#efe4c8"/><stop offset="1" stop-color="#cbbb93"/></linearGradient>
<linearGradient id="gBlack" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#262422"/><stop offset="1" stop-color="#121110"/></linearGradient>
<linearGradient id="gRib" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9da2a7"/><stop offset=".5" stop-color="#c3c7cb"/><stop offset="1" stop-color="#9da2a7"/></linearGradient>
<linearGradient id="gDip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4523a"/><stop offset="1" stop-color="#97391f"/></linearGradient>
<linearGradient id="gFil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d87a4a"/><stop offset="1" stop-color="#a24f28"/></linearGradient>
<radialGradient id="gBtn" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfc9bb"/></radialGradient>
<radialGradient id="gSheen" cx=".25" cy=".15" r="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".1"/><stop offset=".6" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
<filter id="fBlur" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="fSh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="2.5" stdDeviation="2" flood-color="#000" flood-opacity=".45"/></filter>
<filter id="fShBig" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#000" flood-opacity=".5"/></filter>
<filter id="fGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="fNoise" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .5 0 0 0 -.18"/></filter>
<clipPath id="cpBoard"><rect x="0" y="0" width="1000" height="700" rx="22"/></clipPath>
</defs>`;

function boardSVG(portrait, boot) {
  P = portrait;
  const vb = portrait ? '-60 -30 790 1060' : '-30 -30 1060 790', geo = portrait ? ' transform="translate(700 0) rotate(90)"' : '';
  let s = `<svg viewBox="${vb}" class="${boot ? 'boot' : ''}" role="group" aria-label="A circuit board where every part is one of Alex's technical skills">${DEFS}<g${geo}>`;
  s += R(10, 24, 1000, 700, 'rx="22" fill="#000" opacity=".6" filter="url(#fBlur)"');
  s += R(0, 0, 1000, 700, 'rx="22" fill="url(#gBoard)"') + R(0, 0, 1000, 700, 'clip-path="url(#cpBoard)" filter="url(#fNoise)" opacity=".55"') + R(0, 0, 1000, 700, 'rx="22" fill="url(#gSheen)"');
  s += R(1.5, 1.5, 997, 697, 'rx="21" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="2"') + R(0, 0, 1000, 700, 'rx="22" fill="none" stroke="#12301e" stroke-width="3"');
  // stitching vias round the edge
  let vias = '';
  for (let x = 70; x <= 930; x += 40) vias += via(x, 10);
  for (let x = 70; x <= 930; x += 40) if ((x < 640 || x > 750) && (x < 56 || x > 190) && (x < 456 || x > 612)) vias += via(x, 690);
  for (let y = 70; y <= 630; y += 40) { if (y < 376 || y > 480) vias += via(10, y); if (y < 216 || y > 404) vias += via(990, y); }
  s += `<g opacity=".85">${vias}</g>`;
  // mounting holes
  [[36, 36], [964, 36], [964, 664]].forEach(([x, y]) => { s += Ci(x, y, 15, 'fill="url(#gGold)"') + Ci(x, y, 9, 'fill="#120c08"'); });
  // legend and board name in silkscreen
  s += legendLed(88, 24, 'done') + T(176, 24, 'USED IN FINISHED WORK', 10, { w: 160, wp: 56 }) + legendLed(272, 24, 'build') + T(380, 24, 'IN PROGRESS, LEARNING AS I GO', 10, { w: 200, wp: 56 }) + T(830, 24, 'AS-1  ·  ALEX SINDHWANI', 10, { w: 180, wp: 56 });
  // copper under the mask
  let base = '', lit = '', pulse = '';
  TRACES.forEach((t, i) => {
    const d = chamfer(t.pts), delay = 0.35 + (PODS.findIndex(p => p.id === t.pod)) * 0.05;
    base += `<path d="${d}" fill="none" stroke="#3a7250" stroke-width="${t.w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#4b8963" stroke-width="${f(t.w * 0.35)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    lit += `<path class="tr-lit" data-pod="${t.pod}" d="${d}" fill="none" stroke="#f3c766" stroke-width="${t.w + 0.8}" stroke-linecap="round" stroke-linejoin="round" filter="url(#fGlow)"/>`;
    pulse += `<path class="pulse" pathLength="1" style="--d:${delay.toFixed(2)}s" d="${d}" fill="none" stroke="#ffe3a0" stroke-width="${t.w + 1.5}" stroke-linecap="round"/>`;
    if (t.via) base += via(t.pts[0][0], t.pts[0][1]);
  });
  STUBS.forEach(([i, side]) => { const x = padX(i), y0 = side < 0 ? 236 : 464, y1 = side < 0 ? 226 : 476; base += `<path d="M${f(x)} ${y0} L${f(x)} ${y1}" stroke="#3a7250" stroke-width="5" stroke-linecap="round"/>` + via(x, y1); });
  s += base + lit + (boot ? pulse : '');
  // passives that are just there to make it a real board
  let dec = '';
  [[198, 90, 1, 'C'], [198, 114, 1, 'C'], [198, 138, 1, 'R'], [198, 162, 1, 'C'], [342, 96, 1, 'C'], [342, 122, 1, 'C'], [342, 148, 1, 'R'], [494, 96, 1, 'C'], [494, 122, 1, 'R'], [494, 148, 1, 'C'],
   [662, 96, 1, 'C'], [662, 122, 1, 'C'], [662, 148, 1, 'R'], [838, 40, 0, 'C'], [862, 40, 0, 'C'], [886, 40, 0, 'R'], [432, 626, 0, 'R'], [456, 626, 0, 'R'], [480, 626, 0, 'R'],
   [522, 624, 0, 'C'], [546, 624, 0, 'C'], [920, 556, 1, 'R'], [920, 582, 1, 'C'], [604, 166, 0, 'C']].forEach(([x, y, r, t]) => { dec += passive(x, y, r, t); });
  SERIES.forEach(([x, y]) => { dec += passive(x, y, 0, 'R'); });
  dec += Ci(392, 640, 20, 'fill="url(#gMetal)"') + `<path d="M392 620 A20 20 0 0 0 378 654" fill="none" stroke="#2b3a6a" stroke-width="6"/>` + `<path d="M384 640 L400 640 M392 632 L392 648" stroke="rgba(0,0,0,.25)" stroke-width="1.4"/>` + Ci(392, 640, 23, 'fill="none" stroke="#ece2c8" stroke-width="1.2"') + T(362, 622, '+', 10, {});
  s += `<g filter="url(#fSh)">${dec}</g>`;
  // the skills
  s += idc(462, 642, !portrait, 'down') + T(436, 672, 'J8  TO AS-2', 10, { w: 76, wp: 60 });
  PODS.forEach((p, i) => {
    if (p.mod) return;
    const [x, y, w, h] = p.rect, d = (0.9 + i * 0.05).toFixed(2), [lx, ly] = p.led;
    s += `<g class="pod" data-pod="${p.id}" tabindex="0" role="button" aria-pressed="false" aria-label="${esc(p.skill)}. ${p.status === 'done' ? 'Used in finished work' : 'In progress, learning as I go'}">`;
    s += R(x, y, w, h, 'fill="rgba(0,0,0,0)" class="hit"');
    s += `<g filter="${p.id === 'pico' ? 'none' : 'url(#fSh)'}">${p.draw()}</g>`;
    s += R(x, y, w, h, 'rx="8" class="ring" fill="rgba(243,199,102,.07)" stroke="#f3c766" stroke-width="2"');
    s += `<g class="st ${p.status}" style="--d:${d}s">${Ci(lx, ly, 10, `class="glow" fill="${p.status === 'done' ? '#7dff9a' : '#ffb43a'}" opacity=".5" filter="url(#fGlow)"`)}${R(lx - 6, ly - 3.5, 12, 7, `rx="1.5" fill="${p.status === 'done' ? '#b9ffc8' : '#ffd590'}"`)}</g>`;
    s += '</g>';
  });
  return s + '</g></svg>';
}
function legendLed(x, y, status) { return `<g class="st ${status} legend">${Ci(x, y, 8, `class="glow" fill="${status === 'done' ? '#7dff9a' : '#ffb43a'}" opacity=".5" filter="url(#fGlow)"`)}${R(x - 6, y - 3.5, 12, 7, `rx="1.5" fill="${status === 'done' ? '#b9ffc8' : '#ffd590'}"`)}</g>`; }


// ---------- the analysis and strategy module (AS-2) ----------
function idc(x, y, plugged, dir) { // shrouded 2x5 header, with a ribbon plugged in when there's room for it
  let o = R(x, y, 143, 52, 'rx="3" fill="#1b1a19"') + R(x + 4, y + 4, 135, 44, 'rx="2" fill="#0f0e0d"') + R(x + 60, dir === 'down' ? y : y + 46, 23, 6, 'fill="#1b1a19"');
  if (!plugged) { for (let c = 0; c < 5; c++) for (let r = 0; r < 2; r++) o += R(x + 21 + c * 25.4 - 4, y + 13 + r * 25.4 - 4, 8, 8, 'fill="url(#gGold)" rx=".8"'); return o; }
  const ry0 = dir === 'down' ? y + 42 : y - 60, rh = dir === 'down' ? 76 : 70;
  o += R(x + 11, ry0, 120, rh, 'fill="url(#gRib)"');
  for (let k = 1; k < 10; k++) o += R(x + 11 + k * 12 - 0.6, ry0, 1.2, rh, 'fill="rgba(60,64,68,.35)"');
  o += R(x + 11, ry0, 5, rh, 'fill="#b8402e"');
  return o + R(x + 4, y + 8, 135, 34, 'rx="2" fill="#7d8186"') + R(x + 8, y + 12, 127, 26, 'rx="1.5" fill="none" stroke="rgba(0,0,0,.2)"');
}
function mic() { let o = Ci(0, 0, 36, 'fill="url(#gMetal)"') + Ci(0, 0, 31, 'fill="#191817"'); for (let x = -24; x <= 24; x += 6) for (let y = -24; y <= 24; y += 6) if (x * x + y * y < 640) o += Ci(x, y, 1.5, 'fill="#34312e"'); return o + Ci(-11, -13, 9, 'fill="rgba(255,255,255,.05)"'); }
function finChip() { return qfp(-46, -46, 92, 14) + etch(0, 0, ['ACCOUNTING', 'BUDGETS'], 78, 78, 14); }
function dipBank() {
  let o = '';
  for (let k = 0; k < 8; k++) { const x = -44 + k * 11.5; o += R(x + 1.5, -31, 5, 7, 'fill="url(#gTin)"') + R(x + 1.5, 24, 5, 7, 'fill="url(#gTin)"'); }
  o += R(-52, -24, 104, 48, 'rx="3" fill="url(#gDip)"') + T(-41, -18, 'ON', 6, { fill: '#f6efe4' });
  [1, 0, 1, 1, 0, 1, 0, 0].forEach((on, k) => { const x = -44 + k * 11.5; o += R(x, -13, 8, 26, 'rx="1.5" fill="#3a0e08"') + R(x + 1, on ? -12 : 0, 6, 12, 'rx="1" fill="#f4efe4"') + T(x + 4, 18.5, String(k + 1), 5.5, { fill: '#f6efe4' }); });
  return o;
}
function trimmer() { return R(-6, 30, 12, 6, 'fill="url(#gTin)"') + R(-30, 30, 12, 6, 'fill="url(#gTin)"') + R(18, 30, 12, 6, 'fill="url(#gTin)"') + R(-32, -32, 64, 64, 'rx="5" fill="url(#gTerm)"') + Ci(0, -2, 19, 'fill="url(#gGold)"') + `<rect x="-15" y="-4.5" width="30" height="5" fill="rgba(70,45,10,.6)" transform="rotate(35 0 -2)"/>` + T(0, 24, '103', 6.5, { fill: '#eaf2f8' }); }
function creditChip() { return R(-46, -46, 92, 92, 'rx="6" fill="none" stroke="#ece2c8" stroke-width="1.2" stroke-dasharray="5 4"') + qfn(-34, -34, 68) + etch(0, 0, ['CREDIT', 'ASX·CR3'], 56, 56, 13); }
function oled() {
  let o = '';
  for (let k = 0; k < 4; k++) o += R(-22 + k * 14 - 4, -45, 8, 8, 'fill="url(#gGold)" rx=".8"');
  o += R(-58, -36, 116, 80, 'rx="3" fill="#173252"') + [[-53, -31], [53, -31], [-53, 39], [53, 39]].map(([x, y]) => Ci(x, y, 2.6, 'fill="url(#gGold)"')).join('') + R(-52, -26, 104, 58, 'rx="2" fill="#07090a"');
  o += `<g class="oled">${T(-30, -15, 'UTIL', 7, { fill: '#9fe6ff', ls: 1 })}${T(-6, 6, '75%', 22, { fill: '#9fe6ff', wt: 800, ls: 0, cw: 0.6 })}${R(26, 4, 6, 14, 'fill="#9fe6ff" opacity=".5"')}${R(34, -2, 6, 20, 'fill="#9fe6ff" opacity=".75"')}${R(42, -8, 6, 26, 'fill="#9fe6ff"')}</g>`;
  return o + R(-52, -26, 104, 14, 'rx="2" fill="rgba(255,255,255,.04)"');
}
function radio() {
  let o = R(-51, -35, 102, 70, 'rx="3" fill="#1f3a2a"');
  for (let k = 0; k < 6; k++) o += `<path d="M${-40 + k * 14} 35 A4 4 0 0 1 ${-32 + k * 14} 35 Z" fill="url(#gTin)"/>`;
  o += R(-45, -29, 60, 56, 'rx="2" fill="url(#gMetal)"') + R(-41, -25, 52, 48, 'rx="1.5" fill="none" stroke="rgba(0,0,0,.16)"') + etch(-15, -1, ['GTM', 'RF-01'], 46, 46, 12, '#565a5f');
  return o + R(22, -8, 24, 14, 'rx="1.5" fill="#efece4"') + R(22, -8, 4, 14, 'fill="url(#gTin)"') + R(42, -8, 4, 14, 'fill="url(#gTin)"');
}
function speaker() {
  let o = Ci(0, 0, 36, 'fill="#1b1a19"') + Ci(0, 0, 35, 'fill="none" stroke="rgba(255,255,255,.1)"') + Ci(0, 0, 25, 'fill="#242220"');
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; o += Ci(Math.cos(a) * 15, Math.sin(a) * 15, 2.2, 'fill="#0c0b0b"'); }
  return o + Ci(0, 0, 4, 'fill="#0c0b0b"') + T(28, -30, '+', 9, {});
}

function moduleSVG(portrait, boot) {
  P = false; // the module is laid out for each shape rather than turned
  const W = portrait ? 700 : 1000, H = portrait ? 470 : 280, vb = portrait ? '-60 -10 790 500' : '-30 -40 1060 350';
  const mods = PODS.filter(p => p.mod);
  const cells = mods.map((p, i) => portrait ? [87.5 + (i % 4) * 175, i < 4 ? 160 : 342] : [62.5 + i * 125, 150]);
  let s = `<svg viewBox="${vb}" class="${boot ? 'boot' : ''}" role="group" aria-label="An expansion module where every part is one of Alex's analysis and strategy skills">`;
  s += R(10, 22, W, H, 'rx="18" fill="#000" opacity=".6" filter="url(#fBlur)"') + R(0, 0, W, H, 'rx="18" fill="url(#gBlack)"') + R(1.5, 1.5, W - 3, H - 3, 'rx="17" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="2"');
  [[24, 24], [W - 24, 24], [24, H - 24], [W - 24, H - 24]].forEach(([x, y]) => { s += Ci(x, y, 15, 'fill="url(#gGold)"') + Ci(x, y, 9, 'fill="#120c08"'); });
  s += T(portrait ? 160 : 190, 24, 'AS-2 · ANALYSIS AND STRATEGY', 11, { w: 260 }) + T(W - (portrait ? 140 : 180), 24, 'J1 FROM AS-1 J8', 9, { w: 160 });
  // copper: a bus off the connector in landscape, short via drops in portrait
  const cx0 = portrait ? W / 2 - 71.5 : 462, pads = Array.from({ length: 8 }, (_, i) => cx0 + 21 + i * 14.3);
  let tr = [];
  if (!portrait) {
    const pins = mods.map((p, i) => cells[i][0] + p.pdx);
    mods.forEach((p, i) => { const left = i < 4, order = left ? i : 7 - i, lane = 54 + order * 8, pinY = cells[i][1] + p.top; tr.push({ pod: p.id, pts: [[pads[i], 50], [pads[i], lane], [pins[i], lane], [pins[i], pinY]] }); });
  } else {
    mods.forEach((p, i) => { const x = cells[i][0] + p.pdx, y = cells[i][1] + p.top; tr.push({ pod: p.id, via: 1, pts: [[x, y - 20], [x, y]] }); });
  }
  let base = '', lit = '', pulse = '';
  tr.forEach((t, i) => {
    const d = chamfer(t.pts);
    base += `<path d="${d}" fill="none" stroke="#2b2826" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#38342f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    lit += `<path class="tr-lit" data-pod="${t.pod}" d="${d}" fill="none" stroke="#f3c766" stroke-width="5.8" stroke-linecap="round" stroke-linejoin="round" filter="url(#fGlow)"/>`;
    pulse += `<path class="pulse" pathLength="1" style="--d:${(1.6 + i * 0.06).toFixed(2)}s" d="${d}" fill="none" stroke="#ffe3a0" stroke-width="6.5" stroke-linecap="round"/>`;
    if (t.via) base += via(t.pts[0][0], t.pts[0][1]);
  });
  s += base + lit + (boot ? pulse : '') + idc(cx0, portrait ? 36 : -2, !portrait, 'up');
  mods.forEach((p, i) => {
    const [cx, cy] = cells[i], w = Math.max(2 * p.hx + 16, portrait ? 166 : 120), x = cx - w / 2, y = cy - p.hy - 8, h = p.hy + 8 + 84, d = (2.2 + i * 0.06).toFixed(2), lx = cx + p.hx + 6, ly = cy - p.hy - 4;
    s += `<g class="pod" data-pod="${p.id}" tabindex="0" role="button" aria-pressed="false" aria-label="${esc(p.skill)}. Used in finished work">`;
    s += R(x, y, w, h, 'fill="rgba(0,0,0,0)" class="hit"') + `<g filter="url(#fSh)" transform="translate(${cx} ${cy})">${p.draw()}</g>`;
    s += T(cx, cy + 62, p.ref, 9, {}) + T(cx, cy + 77, p.lab, 11, { w: portrait ? 160 : 116 });
    s += R(x, y, w, h, 'rx="8" class="ring" fill="rgba(243,199,102,.07)" stroke="#f3c766" stroke-width="2"');
    s += `<g class="st ${p.status}" style="--d:${d}s">${Ci(lx, ly, 10, 'class="glow" fill="#7dff9a" opacity=".5" filter="url(#fGlow)"')}${R(lx - 6, ly - 3.5, 12, 7, 'rx="1.5" fill="#b9ffc8"')}</g></g>`;
  });
  return s + '</svg>';
}

// ---------- page around the board ----------
const CSS = `
.skb{color:#f2e6cc;font-family:${SANS}}
.skb *{box-sizing:border-box}
.skb .sw{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin-bottom:16px}
.skb .sw-lab{margin-right:4px;font-weight:600;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#cdbf9f}
.skb .sw button{display:inline-flex;align-items:center;gap:9px;min-height:40px;padding:0 13px 0 9px;border:1px solid rgba(242,230,204,.25);border-radius:4px;background:rgba(242,230,204,.04);color:#f2e6cc;font:600 13px/1 ${SANS};cursor:pointer}
.skb .sw button:hover{border-color:rgba(242,230,204,.6)}
.skb .trk{position:relative;flex:none;width:28px;height:15px;border-radius:8px;background:#3a2e26;box-shadow:inset 0 0 0 1px rgba(242,230,204,.25);transition:background .2s}
.skb .trk::after{content:'';position:absolute;top:2.5px;left:3px;width:10px;height:10px;border-radius:50%;background:#cdbf9f;transition:transform .2s,background .2s}
.skb .sw button[aria-pressed=true]{border-color:#d9a13b}
.skb .sw button[aria-pressed=true] .trk{background:#d9a13b}
.skb .sw button[aria-pressed=true] .trk::after{transform:translateX(12px);background:#21130b}
.skb .main{display:flex;flex-wrap:wrap;gap:22px;align-items:flex-start}
.skb .wrap{flex:1 1 640px;min-width:0;perspective:1600px}
.skb .tilt{position:relative;transition:transform .3s ease}
.skb .tilt svg{display:block;width:100%;height:auto;overflow:visible}
.skb .sheen{position:absolute;pointer-events:none;border-radius:2.5%;mix-blend-mode:soft-light;opacity:0;transition:opacity .3s}
.skb .pod{cursor:pointer;outline:none}
.skb .pod .ring{opacity:0;transition:opacity .2s}
.skb .pod:hover .ring,.skb .pod:focus-visible .ring,.skb .pod.sel .ring,.skb .pod.lit .ring{opacity:1}
.skb .pod.sel .ring{stroke-width:3.2;fill:rgba(243,199,102,.12)}
.skb .pod{transition:opacity .3s}
.skb .pod.dim{opacity:.3}
.skb .oled{opacity:.5;transition:opacity .25s}
.skb .pod:hover .oled,.skb .pod.sel .oled,.skb .pod.lit .oled{opacity:1;filter:url(#fGlow)}
.skb svg+svg{margin-top:-1px}
.skb .tr-lit{opacity:0;transition:opacity .25s}
.skb .tr-lit.on{opacity:1}
.skb .pod[data-pod=web]:hover .lens,.skb .pod[data-pod=web].sel .lens,.skb .pod[data-pod=web].lit .lens{filter:url(#fGlow)}
.skb .pod[data-pod=web]:hover .l0,.skb .pod[data-pod=web].sel .l0,.skb .pod[data-pod=web].lit .l0{fill:#ff8a7a}
.skb .pod[data-pod=web]:hover .l1,.skb .pod[data-pod=web].sel .l1,.skb .pod[data-pod=web].lit .l1{fill:#8cf0a6}
.skb .pod[data-pod=web]:hover .l2,.skb .pod[data-pod=web].sel .l2,.skb .pod[data-pod=web].lit .l2{fill:#8fb4ff}
.skb .st.build .glow{animation:skAmb 2.8s ease-in-out infinite}
@keyframes skAmb{0%,100%{opacity:.25}50%{opacity:.85}}
.skb svg.boot .pod .st{animation:skOn .5s ease-out both;animation-delay:var(--d)}
@keyframes skOn{from{opacity:0}to{opacity:1}}
.skb .pulse{stroke-dasharray:.14 2;stroke-dashoffset:.14}
.skb svg.boot .pulse{animation:skPulse 1s ease-in-out both;animation-delay:var(--d)}
@keyframes skPulse{from{stroke-dashoffset:.14}to{stroke-dashoffset:-1}}
.skb .card{flex:0 1 330px;min-width:270px;align-self:stretch}
.skb .skc{position:sticky;top:96px;overflow:hidden;border-radius:4px;background:#f4ead6;color:#21130b;box-shadow:0 18px 38px rgba(0,0,0,.45)}
.skb .skc-top{display:flex;justify-content:space-between;gap:10px;padding:10px 14px;background:#21130b;color:#f2e6cc;font:700 10.5px/1 ${SANS};letter-spacing:.16em;text-transform:uppercase}
.skb .skc-body{padding:16px 16px 18px}
.skb .skc-part{font-weight:600;font-size:11px;line-height:1.3;letter-spacing:.12em;text-transform:uppercase;color:#6b5a45}
.skb .skc-name{margin-top:6px;font:400 27px/1.08 ${SERIF}}
.skb .skc-st{display:inline-flex;align-items:center;gap:8px;margin-top:12px;padding:7px 10px;border-radius:3px;background:#21130b;color:#f2e6cc;font:600 12.5px/1.2 ${SANS}}
.skb .skc-st i{flex:none;width:9px;height:9px;border-radius:50%}
.skb .skc-lab{margin-top:16px;font-weight:600;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#6b5a45}
.skb .skc ul{display:grid;gap:11px;margin:8px 0 0;padding:0;list-style:none}
.skb .skc li{display:grid;gap:3px;font-size:14px;line-height:1.45}
.skb .skc p{margin:10px 0 0;font-size:14px;line-height:1.5}
.skb .skc .go,.skb .skc .chip{padding:0;border:0;background:none;color:#21130b;font:700 14px/1.3 ${SANS};text-align:left;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;cursor:pointer}
.skb .skc .go:hover,.skb .skc .chip:hover{color:#9a4a26}
.skb .skc .chips{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px}
.skb .skc .chip{font-weight:600;font-size:13.5px}
.skb .skc .stats{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:14px;font-weight:600;font-size:12.5px;color:#6b5a45}
.skb .skc .stats span{display:inline-flex;align-items:center;gap:6px}
.skb .skc .stats i{width:8px;height:8px;border-radius:50%}
.skb .bom{margin-top:26px;padding-top:14px;border-top:1px solid rgba(242,230,204,.2)}
.skb .bom-h{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 16px;font-weight:600;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#cdbf9f}
.skb .bom-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:14px 26px;margin-top:12px}
.skb .bom-z{display:grid;align-content:start;gap:2px}
.skb .bom-zl{margin-bottom:4px;font:400 16px/1.2 ${SERIF};color:#e6b85a}
.skb .bom button{display:grid;grid-template-columns:62px minmax(0,1fr) 10px;align-items:center;gap:10px;min-height:32px;padding:4px 6px;border:0;border-radius:3px;background:none;color:#f2e6cc;font:500 13.5px/1.25 ${SANS};text-align:left;cursor:pointer}
.skb .bom button:hover,.skb .bom button.on{background:rgba(242,230,204,.08)}
.skb .bom .ref{font-weight:700;font-size:11px;letter-spacing:.08em;color:#cdbf9f}
.skb .bom i{width:8px;height:8px;border-radius:50%}
.skb .done-c{background:#5fd07a;box-shadow:0 0 6px #5fd07a}
.skb .build-c{background:#ffb43a;box-shadow:0 0 6px #ffb43a}
@media (max-width:700px){.skb .card{flex-basis:100%;min-width:0}.skb .skc{position:static}}
@media (prefers-reduced-motion:reduce){.skb .pulse{display:none}.skb .st.build .glow{animation:none;opacity:.7}.skb svg.boot .pod .st{animation:none}.skb .tilt{transition:none}}
`;

const STATUS = { done: ['done-c', 'Used in finished work'], build: ['build-c', 'In progress, learning as I go'] };
const nDone = PODS.filter(p => p.status === 'done').length, nBuild = PODS.length - nDone;

function cardDefault() {
  return `<div class="skc"><div class="skc-top"><span>Datasheet</span><span>AS-1</span></div><div class="skc-body">
    <div class="skc-part">Pick a part</div><div class="skc-name">Every part is a skill</div>
    <p>Tap any part to see where I've used it. The main board holds the technical tools, and the black module plugged into it holds analysis and strategy. A green light means I've used it in finished work. Amber means I'm using it right now and still learning, in Ballthrow or this term's courses.</p>
    <p>Or switch on a project above to light up everything it runs on.</p>
    <div class="stats"><span>${PODS.length} parts</span><span><i class="done-c"></i>${nDone} green</span><span><i class="build-c"></i>${nBuild} amber</span></div></div></div>`;
}
function cardPod(p) {
  const [cls, label] = STATUS[p.status];
  const items = p.used.map(([k, t]) => { const pr = PROJ[k]; return `<li>${pr.go ? `<button class="go" data-go="${pr.go}">${esc(pr.name)} →</button>` : `<b>${esc(pr.name)}</b>`}<span>${esc(t)}</span></li>`; }).join('');
  return `<div class="skc"><div class="skc-top"><span>Datasheet</span><span>${esc(p.ref)}</span></div><div class="skc-body">
    <div class="skc-part">${esc(p.part)}</div><div class="skc-name">${esc(p.skill)}</div>
    <div class="skc-st"><i class="${cls}"></i>${label}</div>
    <div class="skc-lab">Where I've used it</div><ul>${items}</ul></div></div>`;
}
function cardProj(key) {
  const [, ids] = SWITCHES.find(s => s[0] === key), pr = PROJ[key];
  const chips = ids.map(id => `<button class="chip" data-pod="${id}">${esc(BY[id].skill)}</button>`).join('');
  const amber = ids.filter(id => BY[id].status === 'build').length;
  return `<div class="skc"><div class="skc-top"><span>Project</span><span>${ids.length} parts</span></div><div class="skc-body">
    <div class="skc-part">Lit up on the board</div><div class="skc-name">${esc(pr.name)}</div>
    <p>${esc(pr.name)} runs on ${ids.length} of these parts${amber ? `, ${amber} of them still in progress` : ''}. Tap one for the details.</p>
    <div class="chips">${chips}</div>${pr.go ? `<p><button class="go" data-go="${pr.go}">Open the ${esc(pr.name)} page →</button></p>` : ''}</div></div>`;
}
function bom() {
  return `<div class="bom"><div class="bom-h"><span>Bill of materials</span><span>${PODS.length} parts · ${nDone} green · ${nBuild} amber</span></div><div class="bom-g">${ZONES.map(([z, name]) => `<div class="bom-z"><div class="bom-zl">${name}</div>${PODS.filter(p => p.zone === z).map(p => `<button data-pod="${p.id}"><span class="ref">${esc(p.ref)}</span><span>${esc(p.skill)}</span><i class="${STATUS[p.status][0]}"></i></button>`).join('')}</div>`).join('')}</div></div>`;
}

export function mountSkillsBoard(el, opts = {}) {
  const st = { sel: null, proj: null, hov: null, portrait: null };
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  el.innerHTML = `<div class="skb"><style>${CSS}</style>
    <div class="sw" role="group" aria-label="Light up a project"><span class="sw-lab">Light up a project</span>${SWITCHES.map(([k]) => `<button data-proj="${k}" aria-pressed="false"><span class="trk" aria-hidden="true"></span>${esc(PROJ[k].name)}</button>`).join('')}</div>
    <div class="main"><div class="wrap"><div class="tilt"><div class="board"></div><div class="sheen"></div></div></div><aside class="card" aria-live="polite"></aside></div>${bom()}</div>`;
  const root = el.firstElementChild, wrap = root.querySelector('.wrap'), tilt = root.querySelector('.tilt'), holder = root.querySelector('.board'), sheen = root.querySelector('.sheen'), card = root.querySelector('.card');
  let booted = false;

  function draw() {
    const portrait = wrap.clientWidth < 600;
    if (portrait === st.portrait) return; st.portrait = portrait;
    holder.innerHTML = boardSVG(portrait, !booted && !reduce) + moduleSVG(portrait, !booted && !reduce); booted = true;
    // keep the light sheen on the board itself
    Object.assign(sheen.style, portrait ? { left: `${(30 / 790) * 100}%`, top: `${(30 / 1060) * 100}%`, width: `${(700 / 790) * 100}%`, height: `${(1000 / 1060) * 100}%` } : { left: `${(30 / 1060) * 100}%`, top: `${(30 / 790) * 100}%`, width: `${(1000 / 1060) * 100}%`, height: `${(700 / 790) * 100}%` });
    apply();
  }
  function traces() {
    const lit = new Set(st.proj ? SWITCHES.find(s => s[0] === st.proj)[1] : []);
    if (st.sel) lit.add(st.sel); if (st.hov) lit.add(st.hov);
    holder.querySelectorAll('.tr-lit').forEach(t => t.classList.toggle('on', lit.has(t.dataset.pod)));
  }
  function apply() {
    const proj = st.proj ? new Set(SWITCHES.find(s => s[0] === st.proj)[1]) : null;
    holder.querySelectorAll('.pod').forEach(g => {
      const id = g.dataset.pod; g.classList.toggle('sel', id === st.sel); g.classList.toggle('lit', !!proj && proj.has(id));
      g.classList.toggle('dim', !!proj && !proj.has(id) && id !== st.sel); g.setAttribute('aria-pressed', id === st.sel ? 'true' : 'false');
    });
    root.querySelectorAll('[data-proj]').forEach(b => b.setAttribute('aria-pressed', b.dataset.proj === st.proj ? 'true' : 'false'));
    root.querySelectorAll('.bom [data-pod]').forEach(b => b.classList.toggle('on', b.dataset.pod === st.sel));
    card.innerHTML = st.sel ? cardPod(BY[st.sel]) : st.proj ? cardProj(st.proj) : cardDefault();
    traces();
  }
  function pick(id, fromList) {
    st.sel = st.sel === id && !fromList ? null : id; apply();
    if (fromList && card.getBoundingClientRect().top > window.innerHeight * 0.6) card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
  }
  root.addEventListener('click', e => {
    const go = e.target.closest('[data-go]'); if (go) { opts.onGo && opts.onGo(go.dataset.go); return; }
    const pr = e.target.closest('[data-proj]'); if (pr) { st.proj = st.proj === pr.dataset.proj ? null : pr.dataset.proj; st.sel = null; apply(); return; }
    const pd = e.target.closest('[data-pod]'); if (pd) pick(pd.dataset.pod, !pd.classList.contains('pod'));
  });
  root.addEventListener('keydown', e => { const pd = e.target.closest && e.target.closest('.pod'); if (pd && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(pd.dataset.pod, false); } });
  holder.addEventListener('pointerover', e => { const pd = e.target.closest('.pod'); const id = pd ? pd.dataset.pod : null; if (id !== st.hov) { st.hov = id; traces(); } });
  holder.addEventListener('pointerleave', () => { st.hov = null; traces(); });
  if (fine && !reduce) {
    wrap.addEventListener('pointermove', e => {
      const r = wrap.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      tilt.style.transform = `rotateX(${((0.5 - py) * 4).toFixed(2)}deg) rotateY(${((px - 0.5) * 5).toFixed(2)}deg)`;
      sheen.style.opacity = '1'; sheen.style.background = `radial-gradient(circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255,248,230,.55), rgba(255,248,230,0) 42%)`;
    });
    wrap.addEventListener('pointerleave', () => { tilt.style.transform = ''; sheen.style.opacity = '0'; });
  }
  const ro = new ResizeObserver(draw); ro.observe(wrap); draw();
  return { destroy() { ro.disconnect(); el.innerHTML = ''; } };
}
