// The full ballThrow machine in 3D: one simulated throw, caught, carried over and thrown back.
// It starts by itself once it is on screen, and the camera follows the ball. Dragging hands the camera to the visitor.
// assets/ballthrow-loop.glb.gz comes from funnel/blender/full_loop in the ballThrow repo. It is zipped because Vercel sends .glb files
// as they are: 1.1 MB instead of 2 MB. To swap the model: gzip -9 -n ballthrow-loop.glb, and update MODEL_BYTES.
// Coordinates are metres: y is up, the wall is at z = 0, the room is on the negative side, and +x is the viewer's left.

const MODEL = './assets/ballthrow-loop.glb.gz', MODEL_BYTES = 1088141;
const STILLS = { wide: './assets/ballthrow-loop-wide.webp', tall: './assets/ballthrow-loop-tall.webp' };

// The five parts of the loop. Times are seconds after the ball leaves the hand, from loop_sim.json.
const STEPS = [{ name: 'Throw', from: 0 }, { name: 'Catch', from: .47 }, { name: 'Carry', from: 1.35 }, { name: 'Drop', from: 3.62 }, { name: 'Return', from: 7.2 }];
const SAY = [
  [0, 'One throw from 18 ft'],
  [.54, 'The ball pushes its way in through the foam flaps'],
  [.617, 'The flaps close behind it and the foam stops it'],
  [.74, 'It stays stuck in the foam, with a sling underneath holding it up'],
  [1.35, 'The catcher carries it over to the return tower'],
  [3.85, 'The sling drops open'],
  [4.32, 'The ball falls into the tower'],
  [4.95, 'It settles into place at the bottom'],
  [7.2, 'Two wheels throw it back'],
];
// How fast each moment plays: 1 is real speed, and nothing is faster than that. In between the speed changes gradually.
// The ball is through the flaps in a twentieth of a second, and the drop takes under a second, so those two are slowed the most.
const PACE = [[0, .3], [.3, .24], [.42, .2], [.54, .085], [.572, .034], [.625, .034], [.67, .06], [.74, .085], [.85, .32], [1.3, .6], [1.75, 1], [3.3, 1], [3.75, .5], [3.94, .16], [4.35, .16], [4.9, .24], [5.2, .7], [5.5, 1], [7.5, 1], [7.74, .13], [7.96, .13], [8.15, .36], [8.7, .45]];
const paceAt = t => { const i = Math.max(1, PACE.findIndex(p => p[0] >= t)), [a, x] = PACE[i - 1], [b, y] = PACE[i]; return x * (y / x) ** Math.min(1, Math.max(0, (t - a) / (b - a))); };
const CLOCK = [0]; for (let i = 1; i <= 870; i++) CLOCK.push(CLOCK[i - 1] + .01 / paceAt((i - .5) / 100)); // seconds on screen at each hundredth of the loop, for the progress bar
const onScreen = t => CLOCK[Math.min(870, Math.round(t * 100))];
const GLIDE = 900; // ms from the parked catcher back to the start before another throw. Not simulated.
const NEAREST = .25, FARTHEST = 6.6;

const CSS = `
.bm{--ink:#f2e6cc;--soft:#cdbf9f;--line:rgba(242,230,204,.18);--hot:#c4673a;--gold:#e6b85a;color:var(--ink);font:400 15px/1.45 'Geist',system-ui,sans-serif}
.bm,.bm *{box-sizing:border-box}
.bm-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:26px 0 8px;font:600 11px/1.2 'Geist',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#cdbf9f}
.bm-frame{position:relative;width:100%;aspect-ratio:16/10;max-height:max(400px,calc(100vh - 230px));overflow:hidden;border-radius:4px;background:#b9a78a;box-shadow:0 0 0 1px var(--line)}
.bm-frame canvas,.bm-still{position:absolute;inset:0;display:block;width:100%;height:100%}
.bm-still{object-fit:cover;transition:opacity .35s ease;pointer-events:none}
.bm.is-live .bm-still{opacity:0}
.bm-frame canvas{cursor:grab;outline-offset:-3px}.bm-frame canvas:active{cursor:grabbing}.bm-frame canvas.on-machine{cursor:pointer}
.bm-load{position:absolute;left:0;bottom:0;height:3px;width:100%;transform:scaleX(0);transform-origin:left;background:var(--hot);transition:transform .2s linear,opacity .4s ease}
.bm.is-live .bm-load{opacity:0}
.bm button{font:inherit;color:inherit;cursor:pointer}
.bm button:focus-visible,.bm canvas:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.bm-again{position:absolute;left:50%;bottom:18px;min-height:48px;padding:0 24px;border:0;border-radius:3px;background:#f2e6cc;color:#21130b!important;font:600 16px/1 'Geist',system-ui,sans-serif!important;box-shadow:0 8px 24px rgba(20,13,9,.35);transform:translateX(-50%);transition:opacity .25s ease,transform .25s ease}
.bm-again[hidden]{display:block;visibility:hidden;opacity:0;transform:translate(-50%,8px)}
.bm-size{position:absolute;top:12px;right:12px;display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:3px;background:rgba(20,13,9,.62)}
.bm-size:hover{background:rgba(20,13,9,.82)}
.bm-size svg{width:20px;height:20px;fill:none;stroke:#f2e6cc;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.bm-tag{position:absolute;left:12px;top:12px;padding:5px 10px;border-radius:3px;background:rgba(20,13,9,.62);font-size:13px;line-height:1.3;pointer-events:none}
.bm-say{position:absolute;left:50%;bottom:16px;width:max-content;max-width:min(calc(100% - 24px),34em);margin:0;padding:9px 16px;border-radius:3px;background:rgba(20,13,9,.78);color:#f2e6cc;font-size:17px;line-height:1.35;text-align:center;text-wrap:balance;pointer-events:none;transform:translateX(-50%)}
.bm-say[hidden]{display:none}
.bm-steps{display:grid;grid-template-columns:.8fr 1.2fr .9fr 1.5fr 1fr;gap:6px;margin:10px 0 0;padding:0;list-style:none}
.bm-steps button{position:relative;width:100%;min-height:46px;padding:10px 0 0;border:0;background:none;text-align:left;color:var(--soft);font-weight:500}
.bm-steps button::before,.bm-steps i{content:"";position:absolute;left:0;top:0;width:100%;height:4px;border-radius:2px;background:var(--line)}
.bm-steps i{background:var(--hot);transform:scaleX(var(--p,0));transform-origin:left}
.bm-steps [aria-current]{color:var(--ink)}
@media (hover:hover){.bm-steps button:hover{color:var(--ink)}}
.bm-hint{margin:0;color:var(--soft);font-size:14px;text-wrap:pretty}
.bm.is-big{position:fixed;inset:0;z-index:1900;display:grid;grid-template-rows:minmax(0,1fr) auto auto;padding:env(safe-area-inset-top) max(14px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));background:#150e09}
.bm.is-big .bm-frame{aspect-ratio:auto;max-height:none;height:auto;margin-top:10px}
@media (max-width:759px){.bm-frame{aspect-ratio:4/5;max-height:none}.bm-steps{grid-template-columns:repeat(5,minmax(0,1fr))}.bm-steps button{font-size:14px}.bm-say{font-size:16px}}
@media (prefers-reduced-motion:reduce){.bm *{transition:none!important}}
`;
const ICON = { big: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', small: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>' };

// getModel is only for pages that can't serve a .glb file: it returns the file's bytes some other way
export function mountBallthrowModel(host, getModel = onBytes => download(MODEL, onBytes)) {
  if (!document.getElementById('bm-css')) { const st = document.createElement('style'); st.id = 'bm-css'; st.textContent = CSS; document.head.append(st); }
  const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  host.innerHTML = '<div class="bm-head"><span>The full design</span></div><div class="bm"></div>';
  const page = host; host = host.lastElementChild; // from here on, host is the viewer and page is its place on the page
  host.innerHTML = `<div class="bm-frame">
      <picture><source media="(max-width:759px)" srcset="${STILLS.tall}"><img class="bm-still" src="${STILLS.wide}" alt="The ballThrow machine on a closet wall: two rails, a round catcher and a clear return tower"></picture>
      <div class="bm-load"></div>
      <div class="bm-tag" hidden>Slow motion</div>
      <p class="bm-say" aria-live="polite" hidden></p>
      <button type="button" class="bm-again" hidden>Throw again</button>
      <button type="button" class="bm-size" aria-label="Open full screen"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON.big}</svg></button>
    </div>
    <ol class="bm-steps">${STEPS.map((s, i) => `<li><button type="button" data-step="${i}">${s.name}<i></i></button></li>`).join('')}</ol>
    <p class="bm-hint">Where it's headed: both axes, on my actual wall. ${touch ? 'Drag to look around, pinch to zoom, or tap a step to see it again.' : 'Drag to look around, or click a step to see it again.'}</p>`;
  const $ = q => host.querySelector(q), frame = $('.bm-frame'), again = $('.bm-again'), size = $('.bm-size'), say = $('.bm-say'), tag = $('.bm-tag'), bar = $('.bm-load');
  const steps = [...host.querySelectorAll('[data-step]')];
  const root = host.closest('[data-scroller]'); // in the portfolio the page scrolls inside this box
  let view = null, wanted = null, asked = false, seen = false, gone = false, step = -1, isBig = false;

  const onTime = (t, end) => { // the bar, the words and the tag follow the throw
    const now = STEPS.findLastIndex(s => t >= s.from), words = SAY.findLast(s => t >= s[0])[1];
    steps.forEach((b, i) => { const a = onScreen(STEPS[i].from), z = onScreen(STEPS[i + 1]?.from ?? end); b.style.setProperty('--p', Math.min(1, Math.max(0, (onScreen(t) - a) / (z - a)))); });
    if (now !== step) { step = now; steps.forEach((b, i) => i === now ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); }
    if (say.textContent !== words) say.textContent = words;
    tag.hidden = paceAt(t) >= .45; // only says something while it is slowed down
  };
  const load = () => {
    if (asked) return; asked = true;
    createView(frame, { getModel, calm, touch, onTime, onDone: done => { again.hidden = !done; say.hidden = done; if (done) tag.hidden = true; }, onBytes: n => { bar.style.transform = `scaleX(${Math.min(1, n / MODEL_BYTES)})`; } }).then(v => {
      if (gone) return v.dispose();
      view = v; host.classList.add('is-live');
      if (wanted !== null) run(wanted); else if (calm) { view.show(1.2); again.hidden = false; again.textContent = 'Play one throw'; } else if (seen && shown()) run(0);
    }).catch(e => { bar.style.opacity = 0; console.warn('3D model unavailable, showing the still', e); });
  };
  let first = true;
  const run = i => { // a step clicked before the model is ready plays as soon as it is
    if (!view) { wanted = i; load(); return; }
    wanted = null; again.hidden = true; again.textContent = 'Throw again'; view.play(STEPS[i].from);
    first = false;
  };
  again.addEventListener('click', () => run(0));
  steps.forEach((b, i) => b.addEventListener('click', () => run(i)));

  // full screen: the page it sits on is moved into place with a transform, and that would trap a fixed box, so the viewer moves to the body meanwhile
  const big = on => {
    isBig = on; page.style.minHeight = on ? page.offsetHeight + 'px' : ''; (on ? document.body : page).append(host);
    host.classList.toggle('is-big', on); size.setAttribute('aria-label', on ? 'Close full screen' : 'Open full screen');
    size.firstElementChild.innerHTML = on ? ICON.small : ICON.big; view?.setBig(on); size.focus({ preventScroll: true });
  };
  size.addEventListener('click', () => { load(); big(!isBig); });
  const onKey = e => { if (e.key === 'Escape' && isBig) { e.preventDefault(); e.stopPropagation(); big(false); } };
  document.addEventListener('keydown', onKey, true);

  const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); load(); } }, { root, rootMargin: '600px' });
  const shell = page.closest('[data-screen-label]'), shown = () => !shell || shell.style.opacity !== '0'; // a closed page stays in place, only see-through
  const inView = new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; if (!view || isBig || !shown()) return; if (!seen) view.pause(); else if (first && !calm) run(0); else view.resume(); }, { root, threshold: .5 });
  near.observe(page); inView.observe(page);
  const leaving = new MutationObserver(() => { if (!view) return; if (!shown()) view.pause(); else if (seen) view.resume(); });
  if (shell) leaving.observe(shell, { attributes: true, attributeFilter: ['style'] });
  const mo = new MutationObserver(() => { if (page.isConnected) return; gone = true; host.remove(); [mo, near, inView, leaving].forEach(o => o.disconnect()); document.removeEventListener('keydown', onKey, true); view?.dispose(); });
  mo.observe(document.body, { childList: true, subtree: true });
  return { get view() { return view; } };
}

async function download(url, onBytes) { // fetch with progress, so a slow connection shows a moving bar
  const res = await fetch(new URL(url, document.baseURI)); if (!res.ok) throw new Error('model ' + res.status);
  if (!res.body) return res.arrayBuffer();
  const parts = [], reader = res.body.getReader(); let n = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); onBytes(n += value.length); }
  const file = new Blob(parts), zipped = new Uint8Array(await file.slice(0, 2).arrayBuffer())[0] === 0x1f; // some servers unzip it on the way
  return zipped ? new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : file.arrayBuffer();
}

async function createView(frame, { getModel, calm, touch, onTime, onDone, onBytes }) {
  const [THREE, { GLTFLoader }, { OrbitControls }, { RoomEnvironment }, { MeshoptDecoder }, bytes] = await Promise.all([
    import('three'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/controls/OrbitControls.js'),
    import('three/addons/environments/RoomEnvironment.js'), import('three/addons/libs/meshopt_decoder.module.js'), getModel(onBytes)]);
  const V = (...a) => new THREE.Vector3(...a), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, ''), model = gltf.scene;

  const renderer = new THREE.WebGLRenderer({ antialias: true }), canvas = renderer.domElement;
  let ratio = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .82;
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; // shadows are redrawn only when something moves
  const scene = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(renderer), env = pmrem.fromScene(new RoomEnvironment(), .04).texture; pmrem.dispose();
  scene.environment = env; scene.environmentIntensity = .35; scene.background = new THREE.Color(0xb9a78a);

  const inRoom = o => { for (let n = o; n; n = n.parent) if (n.name.startsWith('room_')) return true; return false; };
  const nodes = []; let ball;
  for (const n of [0, 1, 2]) model.getObjectByName('ball_seam_' + n)?.removeFromParent(); // three thin black lines down the ball
  model.traverse(o => {
    nodes.push(o); if (o.name === 'Football') ball = o;
    if (!o.isMesh) return;
    const m = o.material;
    if (m.transmission > 0) m.transmission = 0; // three blade fuses. Real see-through glass makes three.js draw the whole scene a second time for them
    if (m.transparent) m.depthWrite = false;    // see through all of the tower's panels, not only the nearest
    o.castShadow = !inRoom(o) && !m.transparent; o.receiveShadow = !m.transparent;
  });
  scene.add(model, new THREE.HemisphereLight(0xfff3e2, 0x4a4036, 1.1));
  const lamp = new THREE.SpotLight(0xffe6c8, 38, 9, .95, .65, 1.6), side = touch ? 1024 : 2048;
  lamp.position.set(-.49, 2.66, -3.25); lamp.target.position.set(0, 1.7, 0);
  lamp.castShadow = true; lamp.shadow.mapSize.set(side, side); lamp.shadow.bias = -.0004; lamp.shadow.normalBias = .01;
  const fill = new THREE.DirectionalLight(0xffffff, .5); fill.position.set(-2, 3, -6);
  const inside = new THREE.SpotLight(0xfff2e0, 9, 3.2, .34, .8, 1.4); inside.position.set(-.35, 1.25, -1.75); inside.target.position.set(-1.16, .5, -.22); // lets the ball be followed inside the tower
  scene.add(lamp, lamp.target, fill, inside, inside.target);

  const mixer = new THREE.AnimationMixer(model), clip = new THREE.AnimationClip('loop', -1, gltf.animations.flatMap(a => a.tracks)), action = mixer.clipAction(clip), END = clip.duration;
  action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; action.play();
  let time = 0;
  const at = t => { if (!action.isRunning()) action.reset().play(); action.time = clamp(t, 0, END - 1e-4); mixer.update(0); time = action.time; renderer.shadowMap.needsUpdate = true; };
  const foam = makeFoam(THREE, model, ball, at, END), catcher = foam.pocket;
  const pose = () => nodes.map(o => ({ p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), m: o.morphTargetInfluences ? [...o.morphTargetInfluences] : null }));
  at(0); foam.update(0); const start = pose();

  // ---- camera: follows the throw until the visitor takes over
  const camera = new THREE.PerspectiveCamera(36, 1, .02, 60), controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableZoom: false, enablePan: false, rotateSpeed: .6, minPolarAngle: .55, maxPolarAngle: Math.PI * .56, minAzimuthAngle: Math.PI - 1.25, maxAzimuthAngle: 1.25 - Math.PI });
  const tall = () => camera.aspect < 1;
  const centre = V(), box = new THREE.Box3();
  const WIDE = () => tall() ? { pos: V(-.6, 1.5, -5.7), to: V(-.06, 1.34, 0), fov: 33 } : { pos: V(-.9, 1.6, -5.7), to: V(.02, 1.36, 0), fov: 50, min: 30 };
  const shot = t => {
    if (t > 8 || (t < .01 && !playing)) return WIDE();
    if (t < .36) return tall() ? { pos: V(-.3, 1.7, -5.9), to: V(.22, 1.85, 0), fov: 40 } : { pos: V(-.42, 1.66, -5.9), to: V(.2, 1.9, 0), fov: 54, min: 35 }; // from beside the thrower, so the ball is seen leaving
    model.updateMatrixWorld(true);
    if (t < 3.45) { // with the catcher: from the side as the ball pushes in, round to the front as the flaps close, then back a little to carry it
      box.setFromObject(catcher).getCenter(centre);
      const far = tall() ? (t < 1.3 ? .97 : 1.1) : 1, round = THREE.MathUtils.smoothstep(t, .596, .655), from = t < 1.3 ? V(-.72, .2, -.8).lerp(V(-.3, .32, -1), round) : V(-.35, .05, -2.1);
      return { pos: centre.clone().add(from.multiplyScalar(far)), to: centre.clone().add(t < 1.3 ? V(0, -.02, -.11) : V(-.12, -.15, 0)), fov: tall() ? (t < 1.3 ? 38 : 36) : 46 };
    }
    if (t < 4.3) return tall() ? { pos: V(-.42, 1.5, -1.95), to: V(-1.06, 1.33, -.25), fov: 38 } : { pos: V(-.42, 1.5, -1.9), to: V(-1.02, 1.36, -.25), fov: 52, min: 36 };
    const y = t < 7.2 ? clamp(ball.getWorldPosition(centre).y, .36, 1.35) : .42; // down the tower with the ball
    return { pos: V(-.5, y + .42, -1.9), to: V(-1.1, y, -.22), fov: tall() ? 34 : 48, min: 34 };
  };
  // fov is how wide the view is from left to right; min keeps enough height in a short, wide frame
  const upright = s => Math.max(s.min || 0, clamp(THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(s.fov / 2)) / camera.aspect)), 20, 66));
  const lens = f => { camera.fov = f; camera.updateProjectionMatrix(); };
  let follow = true, fov = 36, big = false;
  // tether: someone who turned the view mid-throw keeps their angle, and the view still travels with the ball
  let tether = null;
  const pull = k => { const to = shot(time).to, step = to.clone().sub(tether).multiplyScalar(k); tether.add(step); camera.position.add(step); controls.target.add(step); camera.position.y = clamp(camera.position.y, .08, 2.6); controls.update(); };
  const place = (s, k = 1) => { camera.position.lerp(s.pos, k); controls.target.lerp(s.to, k); fov = lerp(fov, upright(s), k); lens(fov); controls.update(); };

  // ---- running and drawing
  let raf = 0, last = 0, playing = false, glide = null, slowFrames = 0, frames = 0, dead = false, settleTill = 0;
  const draw = () => { if (!dead) renderer.render(scene, camera); };
  const wake = () => { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const tick = now => {
    raf = 0; const gap = now - last, dt = Math.min(.1, Math.max(0, gap) / 1000); last = now; let more = false;
    if (glide) {
      const u = Math.min(1, (now - glide.at) / GLIDE), e = u * u * (3 - 2 * u);
      nodes.forEach((o, i) => { const a = glide.from[i], b = start[i]; o.position.lerpVectors(a.p, b.p, e); o.quaternion.slerpQuaternions(a.q, b.q, e); o.scale.lerpVectors(a.s, b.s, e); if (a.m) o.morphTargetInfluences = a.m.map((v, k) => lerp(v, b.m[k], e)); });
      renderer.shadowMap.needsUpdate = true; more = true;
      if (follow) place(WIDE(), 1 - Math.exp(-dt * 4));
      foam.update(glide.time, e);
      if (u >= 1) { glide = null; ball.visible = true; at(0); foam.update(0); playing = true; }
    } else if (playing) {
      time = Math.min(END, time + dt * paceAt(time)); action.time = Math.min(time, END - 1e-4); mixer.update(0); foam.update(time); renderer.shadowMap.needsUpdate = true; onTime(time, END);
      if (time >= END) { playing = false; settleTill = now + 1600; onDone(true); }
      more = true;
      // too slow on this device: draw fewer pixels rather than stutter
      frames++; if (gap > 30) slowFrames++;
      if (frames >= 40) { if (slowFrames > 20 && ratio > 1) { ratio = Math.max(1, ratio - .5); renderer.setPixelRatio(ratio); resize(false); } frames = slowFrames = 0; }
    }
    if (follow && !glide) { place(shot(time), 1 - Math.exp(-dt * 3.2)); if (now < settleTill) more = true; }
    if (tether && playing) { if (time > 8 && !fingers.size && !press) { tether = null; follow = true; } else pull(1 - Math.exp(-dt * 3.2)); } // the throw back needs the whole room in view
    draw(); if (more && !raf) raf = requestAnimationFrame(tick);
  };
  const play = (from, keepView) => { // keepView: someone who turned or zoomed stays where they are
    if (!keepView) follow = true;
    tether = null; onDone(false); onTime(from, END); frames = slowFrames = 0;
    if (from > 0 || time < .01) { glide = null; ball.visible = true; at(from); foam.update(from); playing = true; if (follow && (from > 0 || calm)) place(shot(from)); }
    else { playing = false; glide = { from: pose(), at: performance.now(), time }; if (time > 1) ball.visible = false; } // don't drag the ball back through the tower
    wake();
  };

  // ---- pointer: drag turns, pinch or trackpad zooms toward the pointer, a click on the machine throws
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const hit = (x, y) => { const r = canvas.getBoundingClientRect(); ray.setFromCamera(ndc.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera); return ray.intersectObject(model, true).find(h => h.object.visible); };
  const onMachine = (x, y, near) => [[0, 0], [near, 0], [-near, 0], [0, near], [0, -near]].some(([a, b]) => { const h = hit(x + a, y + b); return h && !inRoom(h.object); });
  const takeOver = () => { if (follow) { follow = false; tether = playing ? shot(time).to.clone() : null; } };
  const aim = (x, y) => { const h = hit(x, y); if (!h) return; const f = camera.getWorldDirection(V()), d = h.point.clone().sub(camera.position).dot(f); if (d > NEAREST) controls.target.copy(camera.position).addScaledVector(f, Math.min(d, FARTHEST)); };
  const zoom = (factor, x, y) => {
    const r = canvas.getBoundingClientRect(), f = camera.getWorldDirection(V()), d = camera.position.distanceTo(controls.target), next = clamp(d / factor, NEAREST, FARTHEST);
    ray.setFromCamera(ndc.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera);
    camera.position.addScaledVector(ray.ray.direction, (d - next) / ray.ray.direction.dot(f)); camera.position.z = Math.min(camera.position.z, -.3); camera.position.y = clamp(camera.position.y, .08, 2.6);
    controls.target.copy(camera.position).addScaledVector(f, next); controls.update(); wake();
  };
  const fingers = new Map(), pinch = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) }; };
  let press = null, gapNow = 0, wheelAt = 0, hoverAt = 0;
  controls.addEventListener('change', wake);
  const on = (type, fn, o) => canvas.addEventListener(type, fn, o);
  on('wheel', e => { if (!big && !e.ctrlKey && !e.metaKey) return; e.preventDefault(); takeOver(); if (performance.now() - wheelAt > 200) aim(e.clientX, e.clientY); wheelAt = performance.now(); zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -30, 30) * .01), e.clientX, e.clientY); }, { passive: false }); // in the page a plain scroll still scrolls the page
  on('pointerdown', e => {
    if (e.pointerType === 'touch') { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) { takeOver(); const p = pinch(); aim(p.x, p.y); gapNow = p.gap; } }
    press = fingers.size < 2 && e.button === 0 ? { x: e.clientX, y: e.clientY, at: performance.now(), far: e.pointerType === 'mouse' ? 5 : 12 } : null;
  });
  on('pointermove', e => {
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > press.far) { press = null; takeOver(); }
    if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) { const p = pinch(); if (gapNow && p.gap) zoom(p.gap / gapNow, p.x, p.y); gapNow = p.gap; } }
    if (e.pointerType === 'mouse' && !e.buttons && !playing && performance.now() - hoverAt > 90) { hoverAt = performance.now(); canvas.classList.toggle('on-machine', onMachine(e.clientX, e.clientY, 0)); }
  });
  on('pointerup', e => { fingers.delete(e.pointerId); const click = press && performance.now() - press.at < 600; press = null; if (click && !playing && !glide && onMachine(e.clientX, e.clientY, e.pointerType === 'mouse' ? 3 : 12)) play(0, true); });
  on('pointercancel', e => { fingers.delete(e.pointerId); press = null; });
  const two = e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }; on('touchstart', two, { passive: false }); on('touchmove', two, { passive: false });
  const keys = { ArrowLeft: 1, ArrowRight: -1 };
  on('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(0, true); } else if (keys[e.key]) { e.preventDefault(); takeOver(); camera.position.sub(controls.target).applyAxisAngle(V(0, 1, 0), keys[e.key] * .12).add(controls.target); controls.update(); wake(); } });

  const resize = redraw => { const w = frame.clientWidth, h = frame.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; lens(fov); if (redraw !== false) { if (follow && !playing && !glide) place(shot(time)); draw(); } };
  const ro = new ResizeObserver(resize);
  canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', '3D model of the ballThrow machine. Press Enter to play one throw, arrow keys to turn it.');
  canvas.style.touchAction = 'pan-y'; // one finger up or down still scrolls the page
  camera.aspect = frame.clientWidth / frame.clientHeight; place(WIDE());
  renderer.shadowMap.needsUpdate = true;
  await renderer.compileAsync(scene, camera); // get every material ready first, so the throw doesn't stutter as it starts
  frame.prepend(canvas); ro.observe(frame); resize();
  return {
    play, pause() { cancelAnimationFrame(raf); raf = 0; }, resume: wake,
    show(t) { playing = false; glide = null; at(t); foam.update(t); onTime(t, END); place(shot(t)); draw(); },
    setBig(v) { big = v; canvas.style.touchAction = v ? 'none' : 'pan-y'; },
    stats: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, ratio, time, follow, playing, cam: camera.position.toArray().map(n => +n.toFixed(2)) }),
    dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); mixer.stopAllAction(); env.dispose(); model.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); },
  };
}

// ---- the foam, worked out from where the ball is, so the two always meet. The ball's path is the simulated one; how the foam gives way is drawn.
// The six flaps have the shape of lip_verts in funnel/blender/studio_look/foam_catcher.py. Each one bends only as far as the ball pushes it, and springs back behind it.
// Lengths are metres in the catcher's own axes, angles are radians. REST is how the flaps hang in loop_sim.json, [at the hoop, halfway] for each flap.
const REST = [[-.025, -.006], [.089, .019], [.142, .031], [.142, .031], [.089, .019], [-.025, -.006]];
const GIVE = .006, CURL = .55, SPRING = .018;        // how far the ball sinks into a flap, how much of the bend is halfway along it, seconds to spring back
const ROWS = 36, COLS = 28, LONG = .128, LEAN = .6632, MOUTH = [0, .34296, -.03473], TILT = [Math.cos(.08727), Math.sin(.08727)];
const ballRadius = s => .0845 * Math.cos(Math.PI * s / .285) ** .82; // s: along the ball from its middle; it ends at .1425

function flap(k, [a1, a2], step, out, o) { // writes one flap's points into out, from point o on
  const th = Math.PI * k / 5, c = Math.cos(th), s = Math.sin(th), cl = Math.cos(LEAN), sl = Math.sin(LEAN), pow = (x, p) => Math.sign(x) * Math.abs(x) ** p;
  const X0 = [-c * cl, sl, -s * cl], Z0 = [sl * c, c * c * cl + s * s * cl, sl * s], d = LONG * 1.04 / ROWS; let x = c * .17, y = 0, z = s * .17, q = o * 3;
  for (let i = 0; i <= ROWS; i++) {
    const u = i / ROWS, g = a1 * Math.min(1, u / .12) + a2 * Math.max(0, Math.min(1, (u - .36) / .28)), cg = Math.cos(g), sg = Math.sin(g);
    const X = [X0[0] * cg - Z0[0] * sg, X0[1] * cg - Z0[1] * sg, X0[2] * cg - Z0[2] * sg], Z = [X[1] * c, X[2] * -s - X[0] * c, X[1] * s]; // Z: through the flap's thickness
    if (i) { x += X[0] * d; y += X[1] * d; z += X[2] * d; }
    if (i % step) continue;
    const r = Math.max(.02, Math.hypot(x, z)), e = Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, (1 - u) / .16)) ** 2)), wide = Math.min(Math.PI * r * .0985, .053) * (.45 + .55 * e), thick = .015 * e * Math.min(1, u / .1 + .55);
    for (let j = 0; j < COLS; j += step) {
      const t = 2 * Math.PI * j / COLS, w = wide * pow(Math.cos(t), .45), h = thick * pow(Math.sin(t), .8), px = x - s * w + Z[0] * h, py = y + Z[1] * h, pz = z + c * w + Z[2] * h;
      out[q++] = MOUTH[0] - px; out[q++] = MOUTH[2] - TILT[1] * py + TILT[0] * pz; out[q++] = -MOUTH[1] + TILT[0] * py + TILT[1] * pz;
    }
  }
}
// The deepest any of the points sits inside the ball. With soft, they are also pressed out to its surface, rounding off over that distance.
function press(P, from, n, b, soft) {
  let deep = 0;
  for (let i = from * 3, end = (from + n) * 3; i < end; i += 3) {
    const x = P[i] - b.c.x, y = P[i + 1] - b.c.y, z = P[i + 2] - b.c.z, s = x * b.a.x + y * b.a.y + z * b.a.z; if (Math.abs(s) >= .1425) continue;
    const rx = x - s * b.a.x, ry = y - s * b.a.y, rz = z - s * b.a.z, r = Math.hypot(rx, ry, rz), R = ballRadius(s) + .0012, h = soft ? Math.max(0, soft - Math.abs(R - r)) / soft : 0; deep = Math.max(deep, R - r);
    if (!soft || r < 1e-5 || R - r <= -soft) continue;
    const k = (Math.max(r, R) + h * h * soft / 4) / r; P[i] = b.c.x + s * b.a.x + rx * k; P[i + 1] = b.c.y + s * b.a.y + ry * k; P[i + 2] = b.c.z + s * b.a.z + rz * k;
  }
  return deep;
}
function makeFoam(THREE, model, ball, at, END) {
  const catcher = model.getObjectByName('CATCHER'), part = n => { let m; model.getObjectByName(n).traverse(o => { if (o.isMesh) m = o; }); return m; }, oldFlaps = part('foam_lip'), oldPocket = part('foam_pocket');
  const inv = new THREE.Matrix4(), q = new THREE.Quaternion(), b = { c: new THREE.Vector3(), a: new THREE.Vector3() };
  const find = () => { model.updateMatrixWorld(true); inv.copy(catcher.matrixWorld).invert(); ball.getWorldPosition(b.c).applyMatrix4(inv); b.a.set(0, 1, 0).applyQuaternion(ball.getWorldQuaternion(q)).transformDirection(inv); return b; }; // the ball as the catcher sees it
  const mesh = (P, index, like) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(index); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, like.material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; catcher.add(m); return m;
  };
  at(0); find();
  // the pocket: the model's own shape before the ball is in it
  const src = oldPocket.geometry.attributes.position, rest = new Float32Array(src.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < src.count; i++) v.fromBufferAttribute(src, i).applyMatrix4(oldPocket.matrixWorld).applyMatrix4(inv).toArray(rest, i * 3);
  const pocket = mesh(rest.slice(), oldPocket.geometry.index.clone(), oldPocket);
  const PER = (ROWS + 1) * COLS, F = new Float32Array(6 * PER * 3), index = [];
  for (let k = 0; k < 6; k++) {
    flap(k, REST[k], 1, F, k * PER); const o = k * PER, tip = o + ROWS * COLS;
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) { const a = o + i * COLS + j, c = o + i * COLS + (j + 1) % COLS; index.push(a, c, c + COLS, a, c + COLS, a + COLS); }
    for (let j = 1; j < COLS - 1; j++) index.push(tip, tip + j, tip + j + 1, o, o + j + 1, o + j);
  }
  const flaps = mesh(F, index, oldFlaps);
  oldFlaps.material.color.multiplyScalar(1.45); // all the foam shares this: light enough to see it move
  for (const o of [oldFlaps, oldPocket]) { o.removeFromParent(); o.geometry.dispose(); }
  // one pass over the throw: how far each flap has to bend at each moment
  const few = new Float32Array(19 * 14 * 3), table = [], now = REST.map(() => 0);
  for (let t = .5; t < Math.min(END, 5); t += t > .56 && t < .8 ? 1 / 480 : 1 / 60) {
    at(t); find(); const near = b.c.distanceTo(pocket.geometry.boundingSphere.center) < .6, dt = table.length ? t - table.at(-1).t : 0;
    table.push({ t, bend: REST.map((_, k) => {
      const hits = x => { flap(k, [REST[k][0] + x, REST[k][1] + x * CURL], 2, few, 0); return press(few, 0, 266, b, 0) > GIVE; };
      const reach = way => { let x = 0; while (Math.abs(x) < 1.3 && hits(x)) x += way * .04; let lo = x - way * .04, hi = x; for (let n = 0; n < 6; n++) { const m = (lo + hi) / 2; if (hits(m)) lo = m; else hi = m; } return hi; };
      let need = 0; if (near && hits(0)) { const into = reach(-1), out = now[k] < -.02 || t < .6 ? 9 : reach(1); need = -into <= out ? into : out; }
      const back = now[k] * Math.exp(-dt / SPRING); return now[k] = Math.abs(need) >= Math.abs(back) ? need : back;
    }) });
  }
  const bendAt = t => { const i = table.findIndex(r => r.t > t); if (i < 1) return (i ? table.at(-1) : table[0]).bend; const a = table[i - 1], c = table[i], u = (t - a.t) / (c.t - a.t); return a.bend.map((x, k) => x + (c.bend[k] - x) * u); };
  let last = '';
  return {
    pocket, flaps, table,
    update(t, toRest = 0) { // toRest: 0 to 1, how far back to rest between throws
      const { c, a } = find(), bend = bendAt(t).map(x => x * (1 - toRest)), key = [c.x, c.y, c.z, a.x, a.y, a.z, ball.visible, ...bend].map(x => +(+x).toFixed(5)).join(); if (key === last) return; last = key; // riding along in the catcher, nothing changes
      const P = pocket.geometry.attributes.position, L = flaps.geometry.attributes.position; P.array.set(rest); for (let k = 0; k < 6; k++) flap(k, [REST[k][0] + bend[k], REST[k][1] + bend[k] * CURL], 1, L.array, k * PER);
      if (ball.visible) { press(P.array, 0, P.count, b, .012); press(L.array, 0, L.count, b, .006); }
      for (const m of [pocket, flaps]) { m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals(); }
    },
  };
}
