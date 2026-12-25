// The full ballThrow design in 3D, above the clips on the ballThrow page. Drag to look around, press the button to replay the throw.
// assets/ballthrow-model.glb is exported from the Blender room scene in the ballThrow repo (funnel/blender/room_scene).
// It holds one simulated throw as an animation. The still picture shows until the model is ready, and stays if 3D can't load.
// Coordinates are metres: y is up, the wall is at z = 0 and the room is on the negative side.

const MODEL = './assets/ballthrow-model.glb', STILL = './assets/ballthrow-model.webp';
const SPEED = .3; // the real throw takes 1.4 seconds, too quick to follow
const CSS = `
.bm-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:26px 0 8px;font:600 11px/1.2 'Hanken Grotesk',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#cdbf9f}
.bm-box{position:relative;aspect-ratio:16 / 10;max-height:74vh;width:100%;margin:0 auto;overflow:hidden;border-radius:4px;background:#2a1b12;box-shadow:0 0 0 1px rgba(242,230,204,.16)}
.bm-still,.bm-box canvas{position:absolute;inset:0;display:block;width:100%;height:100%}
.bm-still{object-fit:cover;pointer-events:none;transition:opacity .4s ease}
.bm-box canvas{cursor:grab}.bm-box canvas:active{cursor:grabbing}
.bm-box.is-live .bm-still{opacity:0}
.bm-foot{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin:8px 0 0}
.bm-foot p{margin:0;font:500 18px/1.1 'Caveat',cursive;color:#cdbf9f}
.bm-play{flex:none;min-height:44px;margin:-13px 0 -10px;padding:0;border:0;background:none;color:#f2e6cc;font:500 14px/1.3 'Hanken Grotesk',sans-serif;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px;cursor:pointer}
.bm-play:hover{color:#d9a13b}.bm-play:focus-visible{outline:2px solid #d9a13b;outline-offset:2px}
@media (prefers-reduced-motion:reduce){.bm-still{transition:none}}
`;

export function mountBallthrowModel(host) {
  if (!document.getElementById('bm-css')) { const st = document.createElement('style'); st.id = 'bm-css'; st.textContent = CSS; document.head.append(st); }
  host.innerHTML = `<div class="bm-head"><span>The full design</span><span>Simulated throw</span></div>
    <div class="bm-box"><div class="bm-still"></div></div>
    <div class="bm-foot"><p>Where it's headed: both axes, on my actual wall</p><button type="button" class="bm-play" hidden>Replay</button></div>`;
  const box = host.querySelector('.bm-box'), still = host.querySelector('.bm-still'), btn = host.querySelector('.bm-play');
  still.style.background = `center / cover url("${STILL}")`; // a background, so the photo viewer leaves it alone
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = host.closest('[data-scroller]'); // the page scrolls inside this box, not the window
  let view = null, started = false, seen = false, played = false, gone = false;
  const firstPlay = () => { if (view && seen && !played && !calm) { played = true; view.play(); } };

  const near = new IntersectionObserver(es => {
    if (started || !es.some(e => e.isIntersecting)) return;
    started = true; near.disconnect();
    createView(box).then(v => {
      if (gone) { v.dispose(); return; }
      view = v; box.classList.add('is-live'); btn.hidden = false; firstPlay();
    }).catch(() => {}); // no WebGL or no connection: the still stays
  }, { root, rootMargin: '200px' });
  const inView = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen) firstPlay(); else if (view) view.stop(); }, { root, threshold: .5 });
  near.observe(box); inView.observe(box);
  btn.addEventListener('click', () => { played = true; view.play(); });

  // free the graphics memory once the page that holds the model goes away
  const mo = new MutationObserver(() => { if (host.isConnected) return; gone = true; mo.disconnect(); near.disconnect(); inView.disconnect(); if (view) view.dispose(); });
  mo.observe(document.body, { childList: true, subtree: true });
}

async function createView(box) {
  const [THREE, { GLTFLoader }, { OrbitControls }, { RoomEnvironment }, { MeshoptDecoder }] = await Promise.all([
    import('three'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/controls/OrbitControls.js'),
    import('three/addons/environments/RoomEnvironment.js'), import('three/addons/libs/meshopt_decoder.module.js')]);
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL(MODEL, document.baseURI).href);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setClearColor(0x2a1b12, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .62; renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer), env = pmrem.fromScene(new RoomEnvironment(), .04).texture; pmrem.dispose();
  scene.environment = env; scene.environmentIntensity = .35;

  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const room = /^(Floor|Ceiling|Wall_|BB_|B?Casing|Closet_|Bedroom_|Win)/;
    o.castShadow = !room.test(o.name) && !room.test(o.parent.name); o.receiveShadow = true;
  });
  scene.add(gltf.scene, new THREE.HemisphereLight(0xfff3e2, 0x4a4036, 1.1));
  const lamp = new THREE.SpotLight(0xffe6c8, 38, 9, .95, .65, 1.6); // the room's ceiling light
  lamp.position.set(-.49, 2.66, -3.25); lamp.target.position.set(0, 1.7, 0);
  lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -.0004; lamp.shadow.normalBias = .01;
  const fill = new THREE.DirectionalLight(0xffffff, .5); fill.position.set(-2, 3, -6);
  scene.add(lamp, lamp.target, fill);

  const mixer = new THREE.AnimationMixer(gltf.scene);
  const action = mixer.clipAction(new THREE.AnimationClip('throw', -1, gltf.animations.flatMap(a => a.tracks)));
  action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true;

  const camera = new THREE.PerspectiveCamera(32, 1, .02, 60); camera.position.set(-.55, 1.62, -5.6);
  const el = renderer.domElement, controls = new OrbitControls(camera, el);
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', '3D model of the full ballThrow machine on a closet wall, catching a simulated throw');
  controls.target.set(.05, 1.78, -.1);
  Object.assign(controls, { enablePan: false, enableZoom: false, minPolarAngle: .55, maxPolarAngle: Math.PI * .62, minAzimuthAngle: Math.PI - .7, maxAzimuthAngle: .7 - Math.PI }); // stays on the room side of the wall
  el.style.touchAction = 'pan-y'; // a finger moving up or down still scrolls the page

  let raf = 0, last = 0;
  const render = () => renderer.render(scene, camera);
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const tick = now => {
    mixer.update(Math.min(.25, Math.max(0, now - last) / 1000) * SPEED); // the first frame can be stamped before play() ran; going back in time would end the throw
    last = now; render();
    raf = action.isRunning() ? requestAnimationFrame(tick) : 0;
  };
  const play = () => { stop(); action.reset().play(); last = performance.now(); raf = requestAnimationFrame(tick); };
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(18.5)) / camera.aspect)); // the whole width of the machine always fits
    camera.updateProjectionMatrix(); render();
  };
  // before the first play, show the end of the throw: the ball in the catcher, like the still
  action.play(); mixer.setTime(action.getClip().duration);
  controls.update(); controls.addEventListener('change', render);
  const ro = new ResizeObserver(size); ro.observe(box); size();
  box.prepend(el);
  return { play, stop, dispose() {
    stop(); ro.disconnect(); controls.dispose(); mixer.stopAllAction(); env.dispose();
    gltf.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    renderer.dispose(); renderer.forceContextLoss(); el.remove();
  } };
}
