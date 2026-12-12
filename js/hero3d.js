// Hero 3D scene: a floating apple, dumbbell, broccoli, leaves and berries.
// Three.js (~170 KB gzipped) loads only when the hero is about to be seen, and never on slow
// connections or with data saver on: those visitors get a still picture of the same scene.
// The scene renders only while it is on screen.
const host = document.getElementById('hero3d');
const canvas = host && host.querySelector('canvas');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let THREE, RoomEnvironment;

function showStill() {
  if (!host) return;
  host.classList.add('no-3d');
  const img = host.querySelector('.still');
  if (img && !img.getAttribute('src')) { img.src = 'img/hero-still.webp'; img.hidden = false; }
}

function build() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 9.5);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xa7f3d0, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-3, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x6ee7b7, 1.4);
  rim.position.set(4, -2, -3);
  scene.add(rim);

  const world = new THREE.Group();
  scene.add(world);
  const items = [];
  const add = (obj, pos, scale, opts = {}) => {
    obj.position.set(...pos);
    obj.scale.setScalar(scale);
    if (opts.rot) obj.rotation.set(...opts.rot);
    world.add(obj);
    items.push({
      obj, scale, baseX: pos[0], baseY0: pos[1], baseY: pos[1],
      amp: opts.amp ?? 0.12, speed: opts.speed ?? 0.9, phase: Math.random() * Math.PI * 2,
      spin: opts.spin ?? [0.15, 0.25, 0],
      k: 1, h: 1, sx: 1, sy: 1, jump: 0   // intro scale, hover scale, squash/stretch, jump height (animated by GSAP)
    });
  };

  // --- leaf shape (used on the apple and as floating leaves)
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.28, 0.16, 0.36, 0.58, 0, 0.95);
  leafShape.bezierCurveTo(-0.36, 0.58, -0.28, 0.16, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 18 });
  leafGeo.center();
  const leafMats = [0x10b981, 0x059669, 0x34d399].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }));

  // --- apple (lathe profile)
  const apple = new THREE.Group();
  const prof = new THREE.SplineCurve([[0, -0.8], [0.22, -0.86], [0.52, -0.8], [0.8, -0.56], [0.95, -0.16], [0.96, 0.24], [0.84, 0.6], [0.62, 0.82], [0.36, 0.86], [0.16, 0.78], [0, 0.66]]
    .map(([x, y]) => new THREE.Vector2(x, y))).getPoints(64);
  const appleBody = new THREE.Mesh(new THREE.LatheGeometry(prof, 64),
    new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.25 }));
  apple.add(appleBody);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.38, 10), new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.8 }));
  stem.position.set(0.03, 0.82, 0);
  stem.rotation.z = -0.25;
  apple.add(stem);
  const appleLeaf = new THREE.Mesh(leafGeo, leafMats[0]);
  appleLeaf.scale.setScalar(0.55);
  appleLeaf.position.set(0.26, 0.92, 0.02);
  appleLeaf.rotation.set(0.3, 0.2, -1.1);
  apple.add(appleLeaf);
  add(apple, [-1.0, 0.75, 0.3], 0.95, { spin: [0.05, 0.35, 0.03], amp: 0.14, speed: 0.8 });

  // --- dumbbell
  const bell = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xd6dde4, metalness: 0.9, roughness: 0.22 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.3, 20), metal);
  handle.rotation.z = Math.PI / 2;
  bell.add(handle);
  for (const s of [-1, 1]) {
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.42, 6), rubber);
    head.rotation.z = Math.PI / 2;
    head.position.x = s * 0.68;
    bell.add(head);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.395, 0.395, 0.07, 6), accent);
    band.rotation.z = Math.PI / 2;
    band.position.x = s * 0.5;
    bell.add(band);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 24), metal);
    cap.rotation.z = Math.PI / 2;
    cap.position.x = s * 0.905;
    bell.add(cap);
  }
  add(bell, [1.35, -0.75, 0.4], 1.0, { rot: [0.4, 0.5, -0.45], spin: [0.12, 0.2, 0.05], amp: 0.1, speed: 0.7 });

  // --- broccoli
  const broc = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x9fd27a, roughness: 0.7 });
  const bStem = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.75, 14), stemMat);
  bStem.position.y = -0.1;
  broc.add(bStem);
  const floretMats = [0x15803d, 0x16a34a, 0x166534].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true }));
  [[0, 0.58, 0, 0.32], [0.27, 0.46, 0.06, 0.25], [-0.27, 0.47, 0.03, 0.26], [0.1, 0.44, 0.27, 0.23], [-0.12, 0.47, -0.25, 0.24], [0.21, 0.42, -0.21, 0.21], [-0.23, 0.4, 0.21, 0.21]]
    .forEach(([x, y, z, r], i) => {
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), floretMats[i % 3]);
      f.position.set(x, y, z);
      broc.add(f);
    });
  add(broc, [1.3, 1.2, -0.5], 1.0, { rot: [0.1, 0, -0.3], spin: [0.04, 0.3, 0.02], amp: 0.13, speed: 0.95 });

  // --- floating leaves
  [[-1.85, -1.05, 0.2, 0.75], [2.0, -0.05, -0.3, 0.6], [-0.15, 2.0, -0.7, 0.55], [-2.0, 1.75, -0.9, 0.5]].forEach(([x, y, z, s], i) => {
    const leaf = new THREE.Mesh(leafGeo, leafMats[i % 3]);
    add(leaf, [x, y, z], s, { rot: [0.6, i, i * 1.3], spin: [0.3, 0.5, 0.2], amp: 0.18, speed: 0.6 + i * 0.1 });
  });

  // --- berries
  const berryMats = [0x6ee7b7, 0x34d399, 0xa7f3d0].map(c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 1 }));
  const berryGeo = new THREE.SphereGeometry(0.13, 24, 16);
  [[-0.25, -0.35, 0.9], [0.15, 0.35, -0.9], [-1.7, 0.05, -0.5], [1.75, 0.75, 0.6], [0.05, -1.95, -0.3], [-0.95, -1.7, 0.5], [0.6, 1.95, 0.2]].forEach((p, i) => {
    add(new THREE.Mesh(berryGeo, berryMats[i % 3]), p, 0.7 + (i % 3) * 0.25, { spin: [0, 0, 0], amp: 0.2, speed: 0.7 + i * 0.08 });
  });

  // --- sizing
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const aspect = w / h, wide = aspect > 1.25;   // phones and tablets: short, wide frame above the headline
    camera.aspect = aspect;
    camera.position.z = aspect < 1 ? 9.5 / aspect : wide ? 7.9 : 9.5;
    camera.updateProjectionMatrix();
    for (const it of items) {
      it.obj.position.x = it.baseX * (wide ? 1.45 : 1);
      it.baseY = it.baseY0 + (wide ? 0.2 : 0);
      it.obj.position.y = it.baseY;
    }
    if (!running) renderer.render(scene, camera);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  // --- pointer parallax
  const target = { x: 0, y: 0 };
  window.addEventListener('pointermove', e => {
    target.x = (e.clientX / window.innerWidth - 0.5) * 2;
    target.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  // --- loop (only while visible)
  const clock = new THREE.Clock();
  let running = false, raf = 0, visible = true, placeTip = null;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    for (const it of items) {
      it.obj.position.y = it.baseY + Math.sin(t * it.speed + it.phase) * it.amp + it.jump;
      const s = it.scale * it.k * it.h;
      it.obj.scale.set(s * it.sx, s * it.sy, s * it.sx);
      it.obj.rotation.x += it.spin[0] * dt;
      it.obj.rotation.y += it.spin[1] * dt;
      it.obj.rotation.z += it.spin[2] * dt;
    }
    const scrollTilt = Math.min(window.scrollY / 900, 1) * 0.35;
    world.rotation.y += (target.x * 0.3 - world.rotation.y) * 0.05;
    world.rotation.x += (target.y * 0.18 + scrollTilt - world.rotation.x) * 0.05;
    if (placeTip) placeTip();
    renderer.render(scene, camera);
  };
  const start = () => { if (running || reduce) return; running = true; clock.getDelta(); frame(); };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  const sync = () => (visible && !document.hidden ? start() : stop());

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { rootMargin: '80px' }).observe(host);
  document.addEventListener('visibilitychange', sync);

  resize();
  host.classList.add('ready');

  // --- GSAP pop-in
  const gsap = window.gsap;
  if (gsap && !reduce) {
    items.forEach((it, i) => {
      it.k = 0.001;
      gsap.to(it, { k: 1, duration: 1.5, delay: 0.15 + i * 0.06, ease: 'elastic.out(1, 0.55)' });
    });
  } else {
    renderer.render(scene, camera);
  }

  // --- interaction: hover (mouse) or tap an object: it jumps, spins and shows a label
  const tip = document.createElement('div');
  tip.className = 'tip3d';
  tip.innerHTML = '<div class="tip3d-in"><b></b><span></span></div>';
  host.appendChild(tip);
  const tipIn = tip.firstChild, tipB = tip.querySelector('b'), tipS = tip.querySelector('span');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const INFO = new Map([
    [apple, { title: 'Nutrition', text: 'Plans built on your numbers', up: 1.05 }],
    [broc, { title: 'Home food', text: 'Meals from your own kitchen', up: 1.1 }],
    [bell, { title: 'Fitness', text: 'Coaching that fits your routine', up: 0.8 }]
  ]);
  const targets = [...INFO.keys()];
  const itemOf = obj => items.find(it => it.obj === obj);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmp = new THREE.Vector3();
  let tipFor = null, tipTimer = 0, hovered = null, played = false, below = false;

  const pick = e => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    let o = ray.intersectObjects(targets, true)[0]?.object;
    while (o && !INFO.has(o)) o = o.parent;
    return o ? itemOf(o) : null;
  };
  // where an object is on screen, in px from the hero art's top-left: its centre and the top of its label anchor
  const where = it => {
    const w = host.clientWidth, h = host.clientHeight, up = INFO.get(it.obj).up * it.scale;
    it.obj.getWorldPosition(tmp).project(camera);
    const x = (tmp.x + 1) / 2 * w, y = (1 - tmp.y) / 2 * h;
    it.obj.getWorldPosition(tmp); tmp.y += up; tmp.project(camera);
    const top = (1 - tmp.y) / 2 * h;
    return { x, y, top, perUnit: (y - top) / up, w, h };
  };
  // free space above the hero art inside the hero section (which clips): lots on desktop, a few px on phones
  const hero = host.closest('.hero') || host.parentElement;
  const gapAbove = () => host.getBoundingClientRect().top - hero.getBoundingClientRect().top;
  placeTip = () => {
    if (!tipFor) return;
    const p = where(tipFor), half = tipIn.offsetWidth / 2 + 6;
    const x = Math.min(p.w - half, Math.max(half, p.x));   // keep the label inside the hero art
    const y = below ? Math.min(p.h - tipIn.offsetHeight - 16, p.y + (p.y - p.top) * 0.8)
      : Math.max(tipIn.offsetHeight + 14 - gapAbove(), p.top);
    tip.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  };
  const hideTip = () => { tip.classList.remove('show'); tipFor = null; };
  const showTip = (it, text, ms) => {
    const info = INFO.get(it.obj);
    tipB.textContent = info.title;
    tipS.textContent = text || info.text;
    tipFor = it;
    below = where(it).top + gapAbove() < tipIn.offsetHeight + 16;   // no room above it (phones): label goes underneath
    tip.classList.toggle('below', below);
    placeTip();
    tip.classList.add('show');
    clearTimeout(tipTimer);
    if (ms) tipTimer = setTimeout(hideTip, ms);
  };
  const poke = (it, text, ms = 2600) => {
    showTip(it, text, hovered === it ? 0 : ms);
    if (!gsap || reduce) return;
    gsap.killTweensOf(it, 'jump,sx,sy');
    const p = where(it), room = (p.top + (it.jump - 0.12) * p.perUnit) / p.perUnit - it.amp;   // jump only as high as the frame allows
    gsap.timeline()
      .to(it, { jump: Math.min(0.6, Math.max(0.15, room)), sx: 0.9, sy: 1.14, duration: 0.28, ease: 'power2.out' })
      .to(it, { jump: 0, sx: 1, sy: 1, duration: 0.95, ease: 'bounce.out' });
    gsap.to(it.obj.rotation, { y: '+=' + Math.PI * 2, duration: 1.1, ease: 'power3.inOut' });
  };
  const setHover = it => {
    if (it === hovered) return;
    if (hovered && gsap) gsap.to(hovered, { h: 1, duration: 0.35, ease: 'power2.out' });
    hovered = it;
    canvas.style.cursor = it ? 'pointer' : '';
    if (!it) { hideTip(); return; }
    played = true;
    if (gsap && !reduce) gsap.to(it, { h: 1.12, duration: 0.35, ease: 'back.out(2)' });
    showTip(it);
  };
  if (fine) {
    canvas.addEventListener('pointermove', e => setHover(pick(e)));
    canvas.addEventListener('pointerleave', () => setHover(null));
  }
  let down = null;   // a tap is a short press that didn't move (so scrolling past the hero never triggers it)
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointercancel', () => { down = null; });
  canvas.addEventListener('pointerup', e => {
    if (!down) return;
    const tap = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12 && performance.now() - down.t < 600;
    down = null;
    const it = tap && pick(e);
    if (it) { played = true; poke(it); }
  });
  // once, if nobody has played yet: the apple hops and explains what to do
  setTimeout(() => {
    if (played || !visible || document.hidden) return;
    poke(itemOf(apple), (fine ? 'Click' : 'Tap') + ' the apple, broccoli or dumbbell', 3800);
  }, 4200);

  sync();
}

const conn = navigator.connection;
const slow = !!conn && (conn.saveData === true || /2g|3g/.test(conn.effectiveType || ''));
if (host && canvas) {
  if (slow) showStill();
  else {
    const io = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      try {
        [THREE, { RoomEnvironment }] = await Promise.all([
          import('three'),
          import('three/addons/environments/RoomEnvironment.js')
        ]);
        build();
      } catch (err) {
        console.warn('3D scene unavailable, showing the still picture:', err);
        showStill();
      }
    }, { rootMargin: '200px' });
    io.observe(host);
  }
}
