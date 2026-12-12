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
      spin: opts.spin ?? [0.15, 0.25, 0]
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
  let running = false, raf = 0, visible = true;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    for (const it of items) {
      it.obj.position.y = it.baseY + Math.sin(t * it.speed + it.phase) * it.amp;
      it.obj.rotation.x += it.spin[0] * dt;
      it.obj.rotation.y += it.spin[1] * dt;
      it.obj.rotation.z += it.spin[2] * dt;
    }
    const scrollTilt = Math.min(window.scrollY / 900, 1) * 0.35;
    world.rotation.y += (target.x * 0.3 - world.rotation.y) * 0.05;
    world.rotation.x += (target.y * 0.18 + scrollTilt - world.rotation.x) * 0.05;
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
      it.obj.scale.setScalar(0.001);
      gsap.to(it.obj.scale, { x: it.scale, y: it.scale, z: it.scale, duration: 1.5, delay: 0.15 + i * 0.06, ease: 'elastic.out(1, 0.55)' });
    });
  } else {
    renderer.render(scene, camera);
  }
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
