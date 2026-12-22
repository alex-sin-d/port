import * as THREE from 'https://unpkg.com/three@0.184.0/build/three.module.js';

const C = { bg: 0x140d09, walnut: 0x3a2416, leather: 0x7a4a2c, caramel: 0x9c6b3e, forest: 0x2f5a3c, sage: 0x86a67c, cream: 0xf2e6cc, bone: 0xcdbf9f, ochre: 0xd9a13b, terra: 0xc4673a, plate: 0x241812, ink: 0x120c08, shell: 0x221c18, purple: 0x5b2d82, manila: 0xe6cf98 };
const W = 5, D = 5, BT = 1.06, FOV = 32, TANH = Math.tan((FOV / 2) * Math.PI / 180), LH = .02, TOTAL = 51, NB = 48, FEED = .26, TRAVEL = .42;
const OBJ = [
  { id: 'ftmotion', name: 'ballThrow', x: -1.25, z: -.95 }, { id: 'usc', name: 'Western USC', x: 0, z: -.95 }, { id: 'cases', name: 'Case Competitions', x: 1.4, z: -.95 },
  { id: 'profile', name: 'Profile', x: -1.4, z: .95 }, { id: 'opl', name: 'OPL Tour', sub: 'Product Analyst', x: 0, z: .95 }, { id: 'skills', name: 'Technical Skills', x: 1.4, z: .95 }
];
const PORTRAIT = { ftmotion: [-.98, -1.42], usc: [.98, -1.42], opl: [-.98, -.1], cases: [.98, -.1], profile: [-.98, 1.22], skills: [.98, 1.22] };
const PHONE = { w: 3.75, tz: -.9, el: 1.2 }; // phone home view: bed width in frame, aim point, tilt
const FOCUS = { usc: { el: .84, d: 5.2 }, ftmotion: { el: .6, d: 5.6, az: .3 }, cases: { el: .95, d: 5.2 }, profile: { el: 1.02, d: 5.4, az: .1 }, opl: { el: .88, d: 5.6 }, skills: { el: 1.0, d: 5.0 } };
const SERIF = '"Young Serif", serif', SANS = '"Hanken Grotesk", sans-serif';
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = t => Math.max(0, Math.min(1, t));
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .82, metalness: 0, ...o });

function rbox(w, h, d, r = .06) {
  const b = Math.min(r, d * .45, w * .45, h * .45), sw = w - 2 * b, sh = h - 2 * b, rc = Math.max(.001, Math.min(r, sw / 2 - .001, sh / 2 - .001));
  const s = new THREE.Shape(), x = -sw / 2, y = -sh / 2;
  s.moveTo(x + rc, y); s.lineTo(x + sw - rc, y); s.quadraticCurveTo(x + sw, y, x + sw, y + rc); s.lineTo(x + sw, y + sh - rc); s.quadraticCurveTo(x + sw, y + sh, x + sw - rc, y + sh);
  s.lineTo(x + rc, y + sh); s.quadraticCurveTo(x, y + sh, x, y + sh - rc); s.lineTo(x, y + rc); s.quadraticCurveTo(x, y, x + rc, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 });
  g.center(); return g;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1, r2, h, s = 28, open = false) => new THREE.CylinderGeometry(r1, r2, h, s, 1, open);
function add(p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; p.add(m); return m;
}
function flat(p, map, w, d, x, y, z) { const m = add(p, new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map, roughness: .7 }), x, y, z, -Math.PI / 2); m.castShadow = false; return m; }
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const sp = (g, v) => { if ('letterSpacing' in g) g.letterSpacing = v; };
// print-layer ridges on vertical faces, in world Y
function layered(m) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLY;').replace('#include <project_vertex>', '#include <project_vertex>\nvLY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLY;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.86 + 0.14 * smoothstep(0.1, 0.45, abs(fract(vLY * 50.0) - 0.5) * 2.0);');
  };
  return m;
}

// ---- stickers. Your real ones live in project/stickers/ as transparent PNGs, each already cut out with its own white border.
// type sets what it's printed on: 'vinyl' (gloss, catches the light) or 'paper' (matte). peel lifts one edge off the surface.
// Every sticker gets light handling marks (hairline scratches, a couple of scuffs) and a white back, seen through the glass when the door opens.
const STK = 1024, SK = STK / 256, VINYL = '#fbf9f4';
const STICKERS = {
  western: { type: 'vinyl', file: 'stickers/western.png' },
  prairies: { type: 'paper', file: 'stickers/prairies.png', peel: { a: -.94, f: .5, r: .035 } },
  critter: { type: 'vinyl', file: 'stickers/claude-critter.png' },
  yc: { type: 'paper', file: 'stickers/yc.png' },
  shipit: { type: 'vinyl', file: 'stickers/shipit-squirrel.png' },
  f1: { type: 'vinyl', file: 'stickers/f1-mclaren.png' },
  // the name tag on the base is drawn here
  me: { type: 'vinyl', peel: { a: 2.53, f: .47, r: .03 }, draw(g) {
    const P = new Path2D(); P.roundRect(18, 56, 220, 144, 10);
    g.fillStyle = VINYL; g.fill(P);
    g.save(); g.clip(P); g.fillStyle = '#c4673a'; g.fillRect(0, 0, 256, 108); g.fillRect(0, 186, 256, 20); g.restore();
    g.fillStyle = VINYL; g.font = '800 30px ' + SANS; sp(g, '3px'); g.fillText('HELLO', 129.5, 77); sp(g, '0px'); g.font = '600 11px ' + SANS; g.fillText('my name is', 128, 98);
    g.fillStyle = '#23304f'; g.font = '700 64px "Caveat", cursive'; g.save(); g.translate(124, 148); g.rotate(-.05); g.fillText('Alex', 0, 0); g.restore();
    wear(g, P, 53, .7);
  } }
};
function rng(seed) { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function stickerCanvas(draw) {
  const c = document.createElement('canvas'); c.width = c.height = STK; const g = c.getContext('2d');
  g.scale(SK, SK); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round'; draw(g); return c;
}
function wear(g, P, seed, k = 1) {
  const r = rng(seed); g.save(); g.clip(P);
  for (let i = 0; i < 16 * k; i++) {
    const x = 26 + r() * 204, y = 26 + r() * 204, a = r() * Math.PI, l = 6 + r() * 34;
    g.strokeStyle = `rgba(255,255,255,${.12 + r() * .2})`; g.lineWidth = .25 + r() * .35; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 3 * k; i++) {
    const x = 40 + r() * 176, y = 40 + r() * 176, rr = 8 + r() * 18, q = g.createRadialGradient(x, y, 0, x, y, rr);
    q.addColorStop(0, 'rgba(255,255,255,.08)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  g.restore();
}
// a sticker image, fitted to the square it's printed in, with the same handling marks
function imageSticker(img, seed) {
  return stickerCanvas(g => {
    const k = 240 / Math.max(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
    g.drawImage(img, 128 - w / 2, 128 - h / 2, w, h);
    const R = new Path2D(); R.rect(0, 0, 256, 256); g.globalCompositeOperation = 'source-atop'; wear(g, R, seed, .8); g.globalCompositeOperation = 'source-over';
  });
}
// curl the plane past a fold line, so an edge lifts off the surface
function peelGeo(s, pl) {
  const geo = new THREE.PlaneGeometry(s, s, 72, 72);
  if (pl) {
    const pos = geo.attributes.position, dx = Math.cos(pl.a), dy = Math.sin(pl.a), F = pl.f * s, R = pl.r * s;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), e = x * dx + y * dy; if (e <= F) continue;
      const th = (e - F) / R, sh = F + R * Math.sin(th) - e; pos.setXYZ(i, x + dx * sh, y + dy * sh, R * (1 - Math.cos(th)));
    }
    geo.computeVertexNormals();
  }
  return geo;
}
function woodTex() {
  const t = tex(512, 512, g => {
    g.fillStyle = '#3f2717'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${i % 2 ? '20,10,4' : '120,80,50'},${.04 + Math.random() * .07})`; g.lineWidth = 1 + Math.random() * 2; const y = Math.random() * 512; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + Math.random() * 8 - 4, 340, y + Math.random() * 8 - 4, 512, y); g.stroke(); }
    g.fillStyle = 'rgba(20,10,4,.45)'; for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 512, 2);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); return t;
}
const plateTex = () => tex(512, 512, g => {
  g.fillStyle = '#241812'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(242,230,204,.07)'; g.lineWidth = 1;
  for (let x = 32; x < 512; x += 32) { g.beginPath(); g.moveTo(x, 14); g.lineTo(x, 498); g.moveTo(14, x); g.lineTo(498, x); g.stroke(); }
  g.strokeStyle = 'rgba(242,230,204,.26)'; g.lineWidth = 3; g.strokeRect(14, 14, 484, 484);
});
const LABEL_Y = sub => sub ? 112 : 50, LABEL_H = sub => sub ? 150 : 96; // a job title sits above the name, so the name stays in line with the others
const labelTex = (name, sub) => tex(512, LABEL_H(sub), g => {
  if (sub) { g.fillStyle = '#e6b85a'; g.font = '600 30px ' + SANS; sp(g, '4px'); g.fillText(sub.toUpperCase(), 256, 54); sp(g, '0px'); }
  g.fillStyle = '#f2e6cc'; g.font = '400 46px ' + SERIF; g.fillText(name, 256, LABEL_Y(sub));
});
const passTex = () => tex(640, 256, g => {
  g.fillStyle = '#f2e6cc'; g.fillRect(0, 0, 640, 256); g.fillStyle = '#c4673a'; g.fillRect(0, 0, 640, 54);
  g.textAlign = 'left'; g.fillStyle = '#fff7e8'; g.font = '700 22px ' + SANS; sp(g, '5px'); g.fillText('BOARDING PASS', 26, 29); sp(g, '0px');
  g.fillStyle = '#7a4a2c'; g.font = '700 15px ' + SANS; g.fillText('FROM', 26, 86); g.fillText('TO', 250, 86); g.fillText('PASSENGER', 26, 196);
  g.fillStyle = '#21130b'; g.font = '400 46px ' + SERIF; g.fillText('YXE', 26, 126); g.fillText('YXU', 250, 126);
  g.font = '600 16px ' + SANS; g.fillText('Saskatoon', 27, 160); g.fillText('London, ON', 251, 160); g.font = '700 22px ' + SANS; g.fillText('SINDHWANI / ALEX', 26, 226);
  g.strokeStyle = '#21130b'; g.lineWidth = 3; g.beginPath(); g.moveTo(150, 128); g.lineTo(204, 128); g.moveTo(194, 120); g.lineTo(204, 128); g.lineTo(194, 136); g.stroke();
  g.setLineDash([8, 8]); g.beginPath(); g.moveTo(470, 62); g.lineTo(470, 250); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#21130b'; let x = 496; [6, 3, 9, 3, 5, 8, 3, 6, 4, 9, 3, 5].forEach((w, i) => { if (i % 2 === 0) g.fillRect(x, 84, w, 140); x += w + 3; });
});
const tagTex = () => tex(320, 120, g => { g.fillStyle = '#f2e6cc'; g.fillRect(0, 0, 320, 120); g.strokeStyle = '#3a2416'; g.lineWidth = 4; g.strokeRect(10, 10, 300, 100); g.fillStyle = '#21130b'; g.font = '400 50px ' + SERIF; g.fillText('OPL Tour', 160, 64); });

// the desk plaque that stands in front of the ballThrow print
const plaqueTex = () => tex(640, 272, g => {
  g.fillStyle = '#f2e6cc'; g.fillRect(0, 0, 640, 272);
  g.strokeStyle = '#5b2d82'; g.lineWidth = 12; g.strokeRect(10, 10, 620, 252); g.lineWidth = 2; g.strokeRect(26, 26, 588, 220);
  g.fillStyle = '#4a3828'; g.font = '800 31px ' + SANS; sp(g, '5px'); g.fillText('FUNDED THROUGH', 322, 70);
  g.fillStyle = '#5b2d82'; g.font = '400 50px ' + SERIF; sp(g, '0px'); g.fillText('Western Accelerator', 320, 132, 560);
  g.fillStyle = '#d9a13b'; g.fillRect(270, 166, 100, 3);
  g.fillStyle = '#4a3828'; g.font = '800 29px ' + SANS; sp(g, '4px'); g.fillText('WINTER 2027 COHORT', 322, 208, 560); sp(g, '0px');
});
function buildPlaque(map) {
  const g = new THREE.Group(), face = new THREE.Group();
  add(g, rbox(.86, .06, .28, .025), M(C.walnut), 0, .03, 0);
  face.position.set(0, .055, -.03); face.rotation.x = -.55; g.add(face);
  add(face, rbox(.82, .36, .04, .015), M(C.walnut), 0, .18, 0);
  add(face, new THREE.PlaneGeometry(.78, .33), new THREE.MeshStandardMaterial({ map, roughness: .62 }), 0, .18, .021).castShadow = false;
  return g;
}

function buildBadge(T) {
  const g = new THREE.Group(), piv = new THREE.Group(); g.add(piv);
  // a round medallion: gold rim, purple core, the USC seal on its face
  const disc = (r, d) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r, 0, Math.PI * 2, false); const q = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 3, curveSegments: 72 }); q.translate(0, 0, -d / 2); return q; };
  add(piv, disc(.5, .05), M(C.ochre, { roughness: .55 }));
  add(piv, disc(.46, .09), M(C.purple), 0, 0, .03);
  const faceM = new THREE.MeshStandardMaterial({ map: T.usc, color: 0xd2d2d2, roughness: .6, emissive: 0xffffff, emissiveMap: T.usc, emissiveIntensity: 0 });
  add(piv, new THREE.CircleGeometry(.445, 96), faceM, 0, 0, .098).castShadow = false;
  add(g, rbox(.46, .3, .3, .04), M(C.walnut), 0, .14, -.26, .2);
  piv.position.set(0, .46, .1);
  return { g, update(o, t) {
    piv.rotation.x = -1.0 + .05 * o.hov + .2 * o.foc; piv.position.y = .46 + .14 * o.hov + .08 * o.foc;
    piv.rotation.y = Math.sin(t * 2.1) * .14 * o.hov + Math.sin(t * .8) * .06 * o.foc; piv.rotation.z = Math.sin(t * 1.6 + 1) * .04 * o.hov;
    faceM.emissiveIntensity = .22 * o.hov + .08 * o.foc;
  } };
}
function buildFT(fil, cream, dark) {
  const g = new THREE.Group();
  add(g, rbox(1.2, .1, .82, .04), fil, 0, .05, 0);
  [-.5, .5].forEach(x => { add(g, box(.1, .9, .1), fil, x, .55, -.25); add(g, box(.16, .08, .3), fil, x, .14, -.2); });
  add(g, box(1.0, .08, .08), cream, 0, .4, -.25); add(g, box(1.1, .1, .12), fil, 0, .95, -.25);
  add(g, box(.24, .18, .2), dark, .12, .4, -.2); add(g, box(.06, .06, .3), dark, .12, .44, 0);
  add(g, new THREE.TorusGeometry(.2, .03, 10, 36), cream, .12, .5, .2, Math.PI / 2);
  add(g, cyl(.2, .09, .3, 12, true), cream, .12, .35, .2);
  const ball = add(g, new THREE.SphereGeometry(.1, 20, 14), dark, -.32, .19, .2, 0, .5, 0); ball.scale.set(1.6, 1, 1);
  add(g, box(.02, .012, .1), cream, -.32, .29, .2, 0, .5 + Math.PI / 2, 0);
  return g;
}
// nozzle path for one layer: [x, z, extruding] in FT-local coords, visiting only geometry that exists at height h
function layerPath(h) {
  const P = [], sq = (cx, cz, r) => P.push([cx - r, cz - r, 0], [cx + r, cz - r, 1], [cx + r, cz + r, 1], [cx - r, cz + r, 1], [cx - r, cz - r, 1]);
  const circ = (cx, cz, r) => { for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, i ? 1 : 0]); } };
  sq(-.5, -.25, .04);
  if ((h > .36 && h < .44) || h > .9) P.push([-.5, -.25, 0], [.5, -.25, 1]);
  sq(.5, -.25, .04);
  if (h > .31 && h < .49) P.push([.12, -.28, 0], [.12, 0, 1]);
  if (h > .2 && h < .53) circ(.12, .2, .09 + (Math.min(h, .5) - .2) / .3 * .11);
  if (h < .29) circ(-.32, .2, .1);
  return P;
}
function buildTrophy() {
  const g = new THREE.Group(), roll = new THREE.Group(), lay = new THREE.Group(), tr = new THREE.Group(); g.add(roll); roll.add(lay); lay.add(tr);
  const oc = M(C.ochre, { roughness: .6 }), wa = M(C.walnut), cr = M(C.cream);
  add(tr, rbox(.5, .5, .14, .04), wa, 0, .07, 0, Math.PI / 2); add(tr, box(.26, .06, .02), cr, 0, .07, .255);
  const pts = [[0, 0], [.2, 0], [.2, .05], [.09, .1], [.06, .24], [.06, .34], [.16, .42], [.3, .62], [.35, .9], [.31, .9], [.26, .64], [0, .5]].map(p => new THREE.Vector2(p[0], p[1]));
  add(tr, new THREE.LatheGeometry(pts, 40), oc, 0, .14, 0);
  [-1, 1].forEach(s => add(tr, new THREE.TorusGeometry(.13, .032, 10, 24, Math.PI), oc, s * .34, .84, 0, 0, 0, -s * Math.PI / 2));
  tr.rotation.y = Math.PI / 2; tr.position.y = -.53; lay.rotation.z = -Math.PI / 2 + .09; roll.position.y = .32; g.rotation.y = .3;
  return { g, update(o, t) { const a = Math.sin(t * 2.6) * .22 * o.hov + Math.sin(t * 1.1) * .08 * o.foc; roll.rotation.x = a; roll.position.z = .33 * a; roll.position.y = .32 + .04 * o.hov; } };
}
function buildPass(T) { // Profile: the boarding pass on its own. It lifts on hover and rises toward the camera when picked up
  const g = new THREE.Group(), cr = M(C.cream);
  const bp = new THREE.Group(); bp.position.set(0, .012, .08); bp.rotation.y = -.14; g.add(bp);
  add(bp, box(1.3, .016, .52), cr); flat(bp, T.pass, 1.3, .52, 0, .0095, 0);
  return { g, update(o) { bp.position.y = .012 + .06 * o.hov + .3 * o.foc; bp.rotation.x = .1 * o.hov + .42 * o.foc; bp.rotation.z = -.05 * o.foc; } };
}
function buildCase(T) {
  const g = new THREE.Group(), le = M(C.caramel), dk = M(C.walnut), oc = M(C.ochre), cr = M(C.cream), ma = M(C.manila);
  add(g, rbox(1.04, .2, .7, .05), le, 0, .1, 0); [-.36, .36].forEach(x => add(g, box(.07, .204, .704), dk, x, .1, 0));
  add(g, box(.92, .02, .58), cr, 0, .2, 0); add(g, box(.84, .016, .5), ma, -.02, .214, .01, 0, .06, 0); add(g, box(.22, .016, .08), ma, -.28, .214, -.27, 0, .06, 0);
  add(g, box(.8, .014, .46), cr, .03, .228, .02, 0, -.08, 0);
  [[-.1, -.06, .4], [-.14, .02, .32], [-.1, .1, .4]].forEach(([x, z, w]) => add(g, box(w, .006, .022), dk, x, .237, z, 0, -.08, 0));
  add(g, new THREE.TorusGeometry(.13, .03, 10, 24, Math.PI), dk, 0, .1, .35, Math.PI / 2);
  const lid = new THREE.Group(); lid.position.set(0, .2, -.35); g.add(lid);
  add(lid, rbox(1.04, .13, .7, .05), le, 0, .065, .35); [-.36, .36].forEach(x => add(lid, box(.07, .134, .704), dk, x, .065, .35));
  [-.3, .3].forEach(x => add(lid, rbox(.11, .1, .05, .02), oc, x, .04, .71));
  add(lid, box(.96, .01, .62), cr, 0, -.003, .35); flat(lid, T.tag, .36, .135, 0, .1315, .42);
  g.rotation.y = -.16;
  return { g, update(o) { lid.rotation.x = -(.42 * o.hov + 1.78 * o.foc); } };
}
function buildPCB() {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const fo = M(C.forest), dk = M(C.ink, { roughness: .6 }), cr = M(C.cream), oc = M(C.ochre), chipM = M(C.ink, { roughness: .6, emissive: C.ochre, emissiveIntensity: 0 });
  const leds = [C.terra, C.ochre, C.sage].map(c => M(c, { emissive: c, emissiveIntensity: .25 }));
  add(b, box(1.08, .08, .82), fo, 0, .1, 0);
  [[-.48, -.35], [.48, -.35], [-.48, .35], [.48, .35]].forEach(([x, z]) => add(b, cyl(.035, .035, .07, 12), cr, x, .03, z));
  add(b, box(.32, .1, .32), chipM, -.1, .19, -.02); add(b, cyl(.03, .03, .02, 12), cr, -.2, .245, -.12);
  for (let i = 0; i < 5; i++) { const o = -.12 + i * .06; [[o - .1, -.21], [o - .1, .17]].forEach(([x, z]) => add(b, box(.025, .03, .06), cr, x, .155, z)); [[-.29, o - .02], [.09, o - .02]].forEach(([x, z]) => add(b, box(.06, .03, .025), cr, x, .155, z)); }
  [[.26, -.24, .3, .02], [.4, -.1, .02, .3], [-.36, .25, .26, .02], [.1, .3, .02, .14], [.25, .12, .32, .02]].forEach(([x, z, w, d]) => add(b, box(w, .012, d), oc, x, .146, z));
  [[.32, .27], [.42, .27]].forEach(([x, z]) => add(b, cyl(.06, .06, .2, 20), cr, x, .24, z));
  add(b, box(.16, .09, .1), dk, .34, .185, -.26);
  leds.forEach((m, i) => add(b, box(.06, .04, .06), m, -.44 + i * .1, .16, -.31));
  for (let i = 0; i < 6; i++) add(b, box(.05, .014, .1), oc, -.42 + i * .085, .147, .35);
  g.rotation.y = .12;
  return { g, update(o, t) {
    const e = Math.max(o.hov, o.foc * .75); b.rotation.x = .38 * e; b.position.y = .17 * e;
    leds.forEach((m, i) => { m.emissiveIntensity = .25 + e * 1.8 * Math.max(0, Math.sin(t * 6 - i * 1.3)); }); chipM.emissiveIntensity = .12 * e * (1 + Math.sin(t * 3));
  } };
}
function buildBonsai() {
  const g = new THREE.Group(), pot = M(C.leather), tr = M(0x5a3a24), f1 = M(C.forest, { flatShading: true }), f2 = M(0x3f7350, { flatShading: true });
  add(g, cyl(.95, .75, .5, 8), pot, 0, .3, 0); add(g, cyl(1.02, 1.02, .1, 8), pot, 0, .58, 0); add(g, cyl(.88, .88, .04, 8), M(0x1a110b), 0, .625, 0);
  [[-.5, -.4], [.5, -.4], [-.5, .4], [.5, .4]].forEach(([x, z]) => add(g, box(.2, .08, .2), pot, x, .03, z));
  const seg = (r1, r2, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1; add(g, cyl(r1, r2, Math.hypot(dx, dy) + .06, 10), tr, (x1 + x2) / 2, (y1 + y2) / 2, 0, 0, 0, -Math.atan2(dx, dy)); };
  seg(.14, .2, 0, .62, .25, 1.3); seg(.11, .14, .25, 1.3, -.2, 1.95); seg(.08, .11, -.2, 1.95, .1, 2.5); seg(.06, .09, .2, 1.4, .85, 1.75);
  const pad = (x, y, z, r, m) => add(g, new THREE.IcosahedronGeometry(r, 1), m, x, y, z).scale.set(1, .5, 1);
  pad(.1, 2.65, 0, .62, f1); pad(-.55, 2.15, .15, .5, f2); pad(.95, 1.9, -.05, .5, f1); pad(.5, 2.35, -.3, .4, f2); pad(-.2, 2.92, .2, .34, f2);
  return g;
}

export async function createPrinterScene(host, root, cb = {}, opts = {}) {
  for (let i = 0; i < 16; i++) {
    try { await Promise.all([document.fonts.load('400 46px "Young Serif"'), document.fonts.load('800 40px "Hanken Grotesk"'), document.fonts.load('700 40px "Caveat"')]); } catch (e) {}
    if (document.fonts.check('400 46px "Young Serif"') && document.fonts.check('800 40px "Hanken Grotesk"') && document.fonts.check('700 40px "Caveat"')) break;
    await new Promise(r => setTimeout(r, 150));
  }
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.localClippingEnabled = true;
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;outline:none'; host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.bg); scene.fog = new THREE.Fog(C.bg, 26, 62);
  const camera = new THREE.PerspectiveCamera(FOV, 1, .5, 120);
  scene.add(new THREE.HemisphereLight(0xfff1d6, 0x2a1a10, 1.35));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.position.set(5, 13, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xffe6c4, 1.1); rim.position.set(-8, 6, -6); scene.add(rim);
  const glow = new THREE.PointLight(0xffe0ad, 18, 10, 1.5); glow.position.set(0, 3.8, .6); scene.add(glow);
  add(scene, new THREE.PlaneGeometry(90, 90), M(0xffffff, { map: woodTex(), roughness: .9 }), 0, 0, 0, -Math.PI / 2).castShadow = false;

  const shell = M(opts.shell || C.shell, { roughness: .74 }), shellDeep = M(0x15100c), creamM = M(C.cream), boneM = M(C.bone), walnutM = M(C.walnut), inkM = M(C.ink, { roughness: .5 });
  const filM = M(opts.filament || C.terra, { roughness: .7 });
  const printer = new THREE.Group(); scene.add(printer);
  add(printer, rbox(W + .1, D + .34, .7, .14), shell, 0, .35, .1, Math.PI / 2);
  add(printer, box(W + .16, .05, D + .4), boneM, 0, .7, .1);
  [[-2.1, -2.0], [2.1, -2.0], [-2.1, 2.2], [2.1, 2.2]].forEach(([x, z]) => add(printer, cyl(.22, .22, .1, 20), inkM, x, 0, z));
  [-1, 1].forEach(s => add(printer, rbox(D, 3.5, .22, .05), shell, s * (W / 2 - .11), 2.45, 0, 0, Math.PI / 2));
  add(printer, box(W - .44, 3.5, .22), shell, 0, 2.45, -(D / 2 - .11));
  add(printer, box(W - .44, .02, D - .22), shellDeep, 0, .75, .11);
  const topLight = add(printer, box(3.2, .08, .05), M(C.cream, { emissive: 0xffe0ad, emissiveIntensity: 1.2 }), 0, 3.95, -(D / 2 - .25));
  add(printer, box(3.5, .16, 3.5), boneM, 0, .86, 0); add(printer, rbox(4, 4, .12, .1), M(C.plate), 0, 1.0, 0, Math.PI / 2);
  add(printer, new THREE.PlaneGeometry(3.9, 3.9), M(0xffffff, { map: plateTex(), roughness: .95 }), 0, BT + .002, 0, -Math.PI / 2).castShadow = false;
  [[-1.5, -1.5], [1.5, -1.5], [0, 1.5]].forEach(([x, z]) => add(printer, cyl(.07, .07, .3, 12), boneM, x, .8, z));
  add(printer, rbox(1.2, .44, .08, .04), inkM, 1.45, .37, D / 2 + .27);
  add(printer, box(.7, .05, .02), M(C.cream, { emissive: C.cream, emissiveIntensity: .5 }), 1.3, .3, D / 2 + .312);
  add(printer, box(.44, .05, .02), M(C.terra, { emissive: C.terra, emissiveIntensity: .7 }), 1.17, .3, D / 2 + .314);
  add(printer, box(.3, .04, .02), M(C.bone, { emissive: C.bone, emissiveIntensity: .4 }), 1.1, .45, D / 2 + .312);
  // sticker materials: a soft room reflection only they see, so gloss vinyl catches light the way a real sticker does
  const stickerEnv = (() => {
    const t = tex(1024, 512, g => {
      const sky = g.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, '#3a2c22'); sky.addColorStop(.47, '#1e150f'); sky.addColorStop(.53, '#120c08'); sky.addColorStop(1, '#080504');
      g.fillStyle = sky; g.fillRect(0, 0, 1024, 512);
      const soft = (x, y, w, h, c, a) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.25, c); q.addColorStop(.75, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x, y, w, h); };
      soft(770, 196, 210, 128, '#fff2da', 1); soft(600, 150, 110, 210, '#ffe2bb', .7); soft(380, 120, 120, 150, '#ffe4bf', .6); soft(80, 130, 130, 100, '#e6edff', .55);
      g.globalAlpha = 1;
    });
    t.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); return env;
  })();
  const ctex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const silhouette = cv => { const c = document.createElement('canvas'); c.width = c.height = STK; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, STK, STK); return c; };
  const stickerFront = (type, cv) => type === 'paper'
    ? new THREE.MeshStandardMaterial({ map: ctex(cv), envMap: stickerEnv, roughness: .94, alphaTest: .5, envMapIntensity: .35 })
    : new THREE.MeshPhysicalMaterial({ map: ctex(cv), envMap: stickerEnv, alphaTest: .5, roughness: .4, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: 2.6 });
  const stickerBack = (type, cv) => new THREE.MeshStandardMaterial({ map: ctex(silhouette(cv)), color: type === 'paper' ? 0xefebe2 : 0xe4e2dc, roughness: .85, alphaTest: .5, side: THREE.BackSide });
  function dress(m, type, cv) {
    m.material.dispose(); m.material = stickerFront(type, cv);
    const b = new THREE.Mesh(m.geometry, stickerBack(type, cv)); b.renderOrder = 2; m.add(b); m.visible = true;
  }
  let stickerSeed = 70;
  const stick = (par, kind, s, [x, y, z], [rx, ry, rz]) => {
    const spec = STICKERS[kind], m = add(par, peelGeo(s, spec.peel), new THREE.MeshBasicMaterial(), x, y, z, rx, ry, rz), seed = stickerSeed += 7;
    m.castShadow = !!spec.peel; m.renderOrder = 2; m.visible = false;
    if (spec.draw) { dress(m, spec.type, stickerCanvas(g => spec.draw(g))); return; }
    const img = new Image(); img.onload = () => { if (img.naturalWidth) dress(m, spec.type, imageSticker(img, seed)); };
    img.src = new URL(spec.file, import.meta.url).href;
  };
  // on the body: name tag and the F1 car along the base like bumper stickers; YC and the squirrel on the right side panel
  stick(printer, 'me', .8, [-1.72, .36, D / 2 + .282], [0, 0, -.06]);
  stick(printer, 'f1', 1.45, [-.3, .36, D / 2 + .284], [0, 0, .02]);
  stick(printer, 'yc', 1.3, [W / 2 + .008, 2.95, 1.15], [0, Math.PI / 2, .04]);
  stick(printer, 'shipit', 1.5, [W / 2 + .008, 1.55, .25], [0, Math.PI / 2, -.06]);
  const lidMat = shell.clone(); lidMat.transparent = true;
  const lid = add(printer, rbox(W + .1, D + .34, .3, .14), lidMat, 0, 4.35, .1, Math.PI / 2); lid.castShadow = false;
  // door
  const door = new THREE.Group(); door.position.set(-W / 2 + .02, 0, D / 2 + .1); printer.add(door);
  const DW = W - .04, glassM = new THREE.MeshStandardMaterial({ color: 0xeaf0d8, transparent: true, opacity: .13, roughness: .15, depthWrite: false });
  add(door, rbox(DW, .32, .16, .06), shell, DW / 2, .86, 0); add(door, rbox(DW, .32, .16, .06), shell, DW / 2, 4.04, 0);
  add(door, rbox(.32, 3.5, .16, .06), shell, .16, 2.45, 0); add(door, rbox(.32, 3.5, .16, .06), shell, DW - .16, 2.45, 0);
  add(door, box(DW - .5, 3.0, .04), glassM, DW / 2, 2.45, 0).castShadow = false;
  const handle = add(door, rbox(.16, 1.0, .16, .06), creamM, DW - .16, 2.5, .15);
  [.9, 4.0].forEach(y => add(door, cyl(.07, .07, .3, 12), creamM, 0, y, 0));
  // on the glass, kept to the edges so the bed stays in view
  stick(door, 'western', 1.15, [1.05, 3.3, .035], [0, 0, -.07]); stick(door, 'prairies', 1.2, [1.0, 1.8, .035], [0, 0, .05]);
  stick(door, 'critter', .6, [4.3, 3.6, .035], [0, 0, .12]);
  // motion system: rails + X-rods ride up with the print; head traces the layer
  const rig = new THREE.Group(); printer.add(rig);
  [-1, 1].forEach(s => add(rig, box(.1, .14, 4.3), walnutM, s * 2.22, 2.32, 0));
  const gantry = new THREE.Group(); rig.add(gantry);
  const rods = [-.13, .13].map(z => add(gantry, cyl(.055, .055, 4.4, 12), boneM, 0, 2.32, z, 0, 0, Math.PI / 2));
  const head = new THREE.Group(); gantry.add(head);
  add(head, rbox(.46, .66, .6, .09), creamM, 0, 2.28, 0); add(head, cyl(.17, .17, .04, 24), walnutM, 0, 2.3, .3, Math.PI / 2); add(head, cyl(.06, .06, .05, 12), creamM, 0, 2.3, .31, Math.PI / 2);
  const fan = new THREE.Group(); fan.position.set(0, 2.3, .325); head.add(fan); [0, Math.PI / 2].forEach(a => add(fan, box(.28, .05, .02), creamM, 0, 0, 0, 0, 0, a));
  add(head, box(.22, .2, .22), walnutM, 0, 1.87, 0);
  const nozM = M(C.ochre, { emissive: 0xff8a3a, emissiveIntensity: .5 }); add(head, new THREE.ConeGeometry(.07, .16, 16), nozM, 0, 1.75, 0, Math.PI);
  // spool (left) + filament strand, bonsai (right)
  const spool = new THREE.Group(); spool.position.set(-5.0, 1.0, 1.7); spool.rotation.y = .9; scene.add(spool);
  [-.36, .36].forEach(z => add(spool, cyl(1.0, 1.0, .08, 40), creamM, 0, 0, z, Math.PI / 2));
  add(spool, cyl(.8, .8, .64, 40), filM, 0, 0, 0, Math.PI / 2); add(spool, cyl(.28, .28, .82, 24), walnutM, 0, 0, 0, Math.PI / 2);
  const hub = new THREE.Group(); spool.add(hub); [0, 1, 2].forEach(i => add(hub, box(.9, .12, .84), walnutM, 0, 0, 0, 0, 0, i * Math.PI / 3));
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-5.0, 1.85, 1.7), new THREE.Vector3(-4.4, 3.3, .7), new THREE.Vector3(-3.3, 4.5, -1.0), new THREE.Vector3(-2.1, 4.3, -2.3)]);
  add(scene, new THREE.TubeGeometry(curve, 28, .03, 6), filM);
  const bonsai = buildBonsai(); bonsai.position.set(4.9, 0, .5); bonsai.rotation.y = -.5; bonsai.scale.setScalar(1.12); scene.add(bonsai);

  // printed objects
  const usc = new THREE.TextureLoader().load(new URL('assets/usc-logo.png', import.meta.url).href); usc.colorSpace = THREE.SRGBColorSpace; usc.anisotropy = 8;
  const T = { usc, pass: passTex(), tag: tagTex() };
  const solidPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), ghostPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const fm = (c, o = {}) => layered(M(c, { clippingPlanes: [solidPlane], clipShadows: true, side: THREE.DoubleSide, ...o }));
  const ftFil = fm(opts.filament || C.terra, { roughness: .7 }), ftCream = fm(C.cream), ftDark = fm(C.walnut);
  const ghostM = new THREE.MeshStandardMaterial({ color: C.cream, transparent: true, opacity: .12, depthWrite: false, clippingPlanes: [ghostPlane] });
  const ftG = new THREE.Group(), gh = buildFT(ghostM, ghostM, ghostM); gh.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = false; });
  const beadM = M(opts.filament || C.terra, { emissive: 0xff9a5a, emissiveIntensity: .55, roughness: .6 });
  const beads = new THREE.InstancedMesh(cyl(.03, .03, .018, 8), beadM, NB); beads.frustumCulled = false;
  const dummy = new THREE.Object3D(), clearBeads = () => { dummy.scale.setScalar(0); dummy.updateMatrix(); for (let i = 0; i < NB; i++) beads.setMatrixAt(i, dummy.matrix); beads.instanceMatrix.needsUpdate = true; };
  clearBeads(); ftG.add(buildFT(ftFil, ftCream, ftDark), gh, beads);
  const plaque = buildPlaque(plaqueTex()); ftG.add(plaque);
  const builders = { ftmotion: () => ({ g: ftG, update() {} }), usc: buildBadge, cases: buildTrophy, opl: buildCase, profile: buildPass, skills: buildPCB };
  const hitM = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), hits = [];
  const objs = OBJ.map(o => {
    const grp = new THREE.Group(), mark = new THREE.Group(), built = builders[o.id](T); printer.add(grp, mark); grp.add(built.g);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.4, LABEL_H(o.sub) / 512 * 1.4), new THREE.MeshBasicMaterial({ map: labelTex(o.name, o.sub), transparent: true, depthWrite: false, opacity: 0 })); lab.rotation.x = -Math.PI / 2; lab.position.z = -(LABEL_Y(o.sub) - LABEL_H(o.sub) / 2 - 2) * 1.4 / 512; mark.add(lab); // the name lands where every other name sits
    const ul = new THREE.Mesh(new THREE.PlaneGeometry(.6, .012), new THREE.MeshBasicMaterial({ color: C.cream, transparent: true, depthWrite: false, opacity: 0 })); ul.rotation.x = -Math.PI / 2; ul.position.z = .15; mark.add(ul);
    const hit = new THREE.Mesh(box(1.3, 1.0, 1.5), hitM); hit.position.set(0, .5, .2); hit.userData.id = o.id; grp.add(hit); hits.push(hit);
    return { ...o, lx: o.x, lz: o.z, grp, mark, lab, ul, update: built.update, hov: 0, foc: 0, hint: root.querySelector(`[data-obj-hint="${o.id}"]`), hintAt: new THREE.Vector3() };
  });
  const tagEl = root.querySelector('[data-open-tag]');

  // state; calm = the viewer asked their system for less motion, so the camera ignores the mouse
  const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let w = 1, h = 1, aspect = 1, p = 0, dir = 0, dur = opts.duration || 3, focusId = null, hot = null, forced = null, opened = false, firedOpened = false, hintsOn = opts.hints !== false;
  let inset = { r: 0, b: 0 }, vs = { x: 0, y: 0 }, mouse = { x: 0, y: 0 }, cur = null, raf = 0, paused = false, last = performance.now(), labelsOn = 0, portrait = null;
  let layer = 19, ph = layer * LH, phs = ph, path = layerPath(ph), pi = 0, pf = 0, hx = path[0][0], hz = path[0][1], bi = 0, lbx = 9, lbz = 9;
  const poseLanding = () => { const d = Math.max(4.5 / .46 / 2 / TANH, 8 / .9 / 2 / (TANH * aspect)); return { tx: 0, ty: 2.25 + .05 * d * TANH * (aspect < .8 ? .6 : 1), tz: 0, az: .56, el: .2, d }; };
  // on a phone the camera comes in until the six objects and their names fill about 90% of the width; the walls, top light and table fall outside
  const phone = () => portrait && w < 760;
  const poseBed = () => phone() ? { tx: 0, ty: 1.15, tz: PHONE.tz, az: 0, el: PHONE.el, d: PHONE.w / 2 / (TANH * aspect) } : { tx: 0, ty: 1.15, tz: .12, az: 0, el: 1.13, d: Math.max(5.3 / 2 / TANH, (portrait ? 5.4 : 5.6) / 2 / (TANH * aspect)) };
  const poseFocus = (o, t) => { const f = FOCUS[o.id]; return { tx: o.x, ty: 1.35, tz: o.z, az: o.x * .1 + (f.az || 0) + (f.orbit ? Math.sin(t * .32) * f.orbit : 0), el: f.el, d: f.d * (aspect < .8 ? 1.45 : 1) }; };
  const mix = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
  function layout() {
    const pt = aspect < .8; if (pt === portrait) return; portrait = pt; const sc = pt ? .88 : 1;
    rods.forEach(r => { r.scale.y = pt ? 2.05 / 4.4 : 1; r.position.x = pt ? -2.2 + 2.05 / 2 : 0; }); // tall bed: the X-rods reach in from the left wall only as far as the head travels, clear of the USC coin
    plaque.position.set(pt ? .98 : .34, 0, pt ? .05 : .62); plaque.rotation.y = pt ? -.32 : -.1; // beside the print when the bed is tall, in front of it when wide
    objs.forEach(o => { o.x = pt ? PORTRAIT[o.id][0] : o.lx; o.z = pt ? PORTRAIT[o.id][1] : o.lz; o.grp.position.set(o.x, BT, o.z); o.grp.scale.setScalar(sc); o.mark.position.set(o.x, BT + .008, o.z + (pt ? .62 : .78)); o.mark.scale.setScalar(pt ? .9 : 1); o.hintAt.set(o.x, BT + .02, o.z + (pt ? .86 : 1.07)); });
  }
  function resize() { w = host.clientWidth || 1; h = host.clientHeight || 1; aspect = w / h; renderer.setSize(w, h, false); camera.aspect = aspect; layout(); topLight.visible = !phone(); } // the phone view crops the top light out
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  const v = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function place(el, pt, on, rot, tf) {
    v.copy(pt).project(camera);
    el.style.transform = `translate(${((v.x * .5 + .5) * w).toFixed(1)}px,${((-v.y * .5 + .5) * h).toFixed(1)}px) translate(-50%,${tf}) rotate(${rot}deg)`;
    el.style.opacity = on;
  }
  function pick(e) { const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); const i = ray.intersectObjects(hits, false)[0]; return i ? i.object.userData.id : null; }
  const el = renderer.domElement;
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); mouse.x = (e.clientX - r.left) / r.width * 2 - 1; mouse.y = (e.clientY - r.top) / r.height * 2 - 1; if (opened) { hot = e.pointerType === 'touch' ? null : pick(e); el.style.cursor = hot ? 'pointer' : 'default'; } else el.style.cursor = 'pointer'; });
  el.addEventListener('pointerleave', () => { mouse.x = mouse.y = 0; hot = null; });
  el.addEventListener('click', e => { if (!opened) { api.open(); return; } cb.onSelect && cb.onSelect(pick(e)); });

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
    if (dir) { p = clamp01(p + dir * dt / (dir > 0 ? dur : 1.6)); if (p === 1 && !firedOpened) { firedOpened = true; cb.onOpened && cb.onOpened(); } if (p === 0 || p === 1) dir = 0; }
    door.rotation.y = -1.95 * ease(clamp01(p / .42));
    const lk = clamp01((p - .22) / .33); lidMat.opacity = 1 - lk; lid.position.y = 4.35 + lk * .7; lid.visible = lk < 1;
    const fo = focusId && objs.find(o => o.id === focusId);
    let target = mix(poseLanding(), poseBed(), ease(clamp01((p - .14) / .86)));
    if (fo && p > .9) target = poseFocus(fo, t);
    const par = calm ? 0 : fo ? .03 : (p < .5 ? .09 : .05); target.az += mouse.x * par; target.el -= mouse.y * par * .4;
    if (!cur) cur = target; else cur = mix(cur, target, 1 - Math.exp(-dt * (dir ? 14 : 5)));
    const ce = Math.cos(cur.el); camera.position.set(cur.tx + cur.d * Math.sin(cur.az) * ce, cur.ty + cur.d * Math.sin(cur.el), cur.tz + cur.d * Math.cos(cur.az) * ce); camera.lookAt(cur.tx, cur.ty, cur.tz);
    const k2 = 1 - Math.exp(-dt * 6); vs.x += ((fo ? inset.r / 2 : 0) - vs.x) * k2; vs.y += ((fo ? inset.b / 2 : 0) - vs.y) * k2;
    camera.setViewOffset(w, h, vs.x, vs.y, w, h); camera.updateMatrixWorld();
    // objects: hover + focus response, plate labels, margin notes
    const kh = 1 - Math.exp(-dt * 9), kf = 1 - Math.exp(-dt * 5), hotNow = opened && p > .9 ? (forced || hot) : null;
    labelsOn += ((p > .8 ? 1 : 0) - labelsOn) * (1 - Math.exp(-dt * 8));
    objs.forEach(o => {
      o.hov += (((o.id === hotNow && o.id !== focusId) ? 1 : 0) - o.hov) * kh; o.foc += ((o.id === focusId ? 1 : 0) - o.foc) * kf;
      o.update(o, t);
      const e = Math.max(o.hov, o.foc);
      o.lab.material.opacity = labelsOn * (w < 760 ? 1 : .58 + .42 * e); // on a phone the names stay at full strength so they read against the bed o.ul.scale.x = Math.max(.001, e); o.ul.material.opacity = labelsOn * e;
      if (!o.hint || !o.hint.isConnected) o.hint = root.querySelector(`[data-obj-hint="${o.id}"]`); // the page can re-render a note, so find it again rather than keep a stale one
      if (o.hint) place(o.hint, o.hintAt, hintsOn ? (o.hov * (1 - o.foc)).toFixed(2) : 0, -5, '-50%');
    });
    // FT Motion: the nozzle walks the current layer, lays a bead trail, then the rig steps up one layer
    // constant feed rate along one continuous polyline: every layer starts with a travel move from where the last one ended, so the head never teleports
    const ft = objs[0], sc = ft.grp.scale.x; let tl = dt, guard = 0;
    while (tl > 0 && guard++ < 40) {
      const a = path[pi], b = path[pi + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-4, spd = b[2] ? FEED : TRAVEL, need = L * (1 - pf) / spd;
      if (tl < need) { pf += tl * spd / L; tl = 0; } else {
        tl -= need; pf = 0;
        if (++pi >= path.length - 1) { const e = path[path.length - 1]; if (++layer > TOTAL) { layer = 15; clearBeads(); } ph = layer * LH; path = [[e[0], e[1], 0], ...layerPath(ph)]; pi = 0; cb.onPrint && cb.onPrint(layer, TOTAL); }
      }
    }
    const a = path[pi], b = path[pi + 1], kk = 1 - Math.exp(-dt * 10);
    hx += (a[0] + (b[0] - a[0]) * pf - hx) * kk; hz += (a[1] + (b[1] - a[1]) * pf - hz) * kk;
    hx = Math.max(-.62, Math.min(.62, hx)); hz = Math.max(-.42, Math.min(.42, hz)); phs += (ph - phs) * (1 - Math.exp(-dt * 3));
    head.position.x = ft.x + hx * sc; gantry.position.z = ft.z + hz * sc; rig.position.y = BT + phs * sc - 1.655;
    solidPlane.constant = BT + phs * sc; ghostPlane.constant = -solidPlane.constant;
    ghostM.opacity = .12 + .2 * ft.hov + .14 * ft.foc; nozM.emissiveIntensity = .5 + .3 * Math.sin(t * 5); fan.rotation.z = (fan.rotation.z + dt * 4.5) % (Math.PI * 2); hub.rotation.z = (hub.rotation.z - dt * .1) % (Math.PI * 2);
    if (b[2] && Math.abs(phs - ph) < .012 && Math.hypot(hx - lbx, hz - lbz) > .035) { dummy.position.set(hx, ph - .004, hz); dummy.scale.setScalar(1); dummy.updateMatrix(); beads.setMatrixAt(bi, dummy.matrix); beads.instanceMatrix.needsUpdate = true; bi = (bi + 1) % NB; lbx = hx; lbz = hz; }
    if (tagEl) { handle.getWorldPosition(v); v.y -= .1; v.x += .1; const on = 1 - clamp01(p * 6); place(tagEl, v.clone(), on.toFixed(2), -4, '0'); tagEl.style.pointerEvents = on > .5 ? 'auto' : 'none'; }
    renderer.render(scene, camera);
  }
  const api = {
    open() { if (opened) return; opened = true; firedOpened = false; dir = 1; el.style.cursor = 'default'; cb.onOpenStart && cb.onOpenStart(); },
    close() { if (!opened) return; opened = false; focusId = null; hot = forced = null; dir = -1; cb.onClosed && cb.onClosed(); },
    focus(id) { focusId = id; },
    hover(id) { forced = id; },
    where(id) { const o = objs.find(q => q.id === id); if (!o) return null; o.grp.getWorldPosition(v); v.y += .05; v.project(camera); return { x: (v.x * .5 + .5) * w, y: (-v.y * .5 + .5) * h }; }, // screen point of an object, for tests
    nozzle() { return { x: head.position.x, z: gantry.position.z, y: rig.position.y, layer }; },
    setInset(r, b) { inset = { r, b }; },
    setShell(c) { shell.color.set(c); lidMat.color.set(c); },
    setFilament(c) { filM.color.set(c); ftFil.color.set(c); beadM.color.set(c); },
    setDuration(s) { dur = s; },
    // a full-screen page covers the scene: stop drawing until it closes, then pick up where it left off
    pause(on) { if (on === paused) return; paused = on; if (on) { cancelAnimationFrame(raf); raf = 0; } else { last = performance.now(); raf = requestAnimationFrame(frame); } },
    paused() { return paused; },
    setHints(on) { hintsOn = on; },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); el.remove(); }
  };
  rig.position.y = BT + ph - 1.655; cb.onPrint && cb.onPrint(layer, TOTAL);
  raf = requestAnimationFrame(frame);
  return api;
}
