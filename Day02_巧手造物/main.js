/**
 * 《巧手造物》V2 写实 3D 化学造物工作台主渲染与交互控制器
 * - 全屏 Three.js 写实胡桃木工坊 + 背后 3D 造物陈列架（每完成 1 关实物永久摆上架）
 * - 自动加载本机 RTX 5060 Ti Hunyuan3D-2.1 离线生成的 6 件真 3D PBR 模型（带丝滑程序化占位降级）
 * - 全 7 关实时物理/化学动画：酸碱连续变色、气泡喷塞、油水乳化、烧窑含氧烟雾/CO警报、
 *   慢冷蓝晶生长、金属焰色试烧 + 3D 三色烟花绽放、柠檬原电池电压表指针 + 电子流点灯、铁钉除锈镀红铜
 */
(function () {
  'use strict';

  const E = window.WorkshopEngine;
  const A = window.WorkshopAudio;
  const STORAGE_KEY = 'daily_day02_workshop_v2_done';

  // ---- DOM ----
  const canvas = document.getElementById('craft-canvas');
  const chapLabel = document.getElementById('chap-label');
  const stampBar = document.getElementById('stamp-bar');
  const goalPill = document.getElementById('goal-pill');
  const meterPills = document.getElementById('meter-pills');
  const feedbackBar = document.getElementById('feedback-bar');
  const feedbackText = document.getElementById('feedback-text');
  const controlsGrid = document.getElementById('controls-grid');
  const winPlaque = document.getElementById('win-plaque');
  const winTitle = document.getElementById('win-title');
  const winEq = document.getElementById('win-eq');
  const winWhy = document.getElementById('win-why');
  const winUse = document.getElementById('win-use');
  const btnWinNext = document.getElementById('btn-win-next');
  const btnWinPortal = document.getElementById('btn-win-portal');
  const galleryOverlay = document.getElementById('gallery-overlay');
  const galGrid = document.getElementById('gal-grid');
  const galProg = document.getElementById('gal-prog');

  // ---- Progress state ----
  let doneMap = {};
  try {
    doneMap = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
  } catch (e) { doneMap = {}; }

  function saveDone(stageId) {
    doneMap[String(stageId)] = true;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(doneMap)); } catch (e) {}
    try {
      const clearedArr = Object.keys(doneMap).filter(function (k) { return doneMap[k]; }).map(Number).sort(function (a, b) { return a - b; });
      localStorage.setItem('daily_day02_progress', JSON.stringify({ done: clearedArr.length, total: E.LEVELS.length }));
      const raw = localStorage.getItem('DAILY_GAMES_PROGRESS_V1');
      const all = raw ? JSON.parse(raw) : {};
      all.day02 = { cleared: clearedArr, lastStage: Math.min(E.LEVELS.length, stageId + 1) };
      localStorage.setItem('DAILY_GAMES_PROGRESS_V1', JSON.stringify(all));
    } catch (e) {}
  }

  let stageIdx = 0;
  let state = E.createStageState(1);
  let winShownForStage = false;
  let suppressAutoWin = false;
  let clockT = 0;

  // ---- Three.js Scene Setup ----
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const DAY_BG = new THREE.Color(0x2c2016);
  const NIGHT_BG = new THREE.Color(0x0b1022);
  scene.background = DAY_BG.clone();
  scene.fog = new THREE.FogExp2(0x281d14, 0.09);

  // Procedural Warm Studio Environment Map (makes glass, brass, copper & crystals gleam!)
  (function buildWarmStudioEnv() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x3a2a1d);
    const winPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 5),
      new THREE.MeshBasicMaterial({ color: 0xfff0cc, side: THREE.DoubleSide })
    );
    winPanel.position.set(-5, 3, 2);
    winPanel.lookAt(0, 0, 0);
    envScene.add(winPanel);
    const warmPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 4),
      new THREE.MeshBasicMaterial({ color: 0xffd28a, side: THREE.DoubleSide })
    );
    warmPanel.position.set(5, 4, 3);
    warmPanel.lookAt(0, 0, 0);
    envScene.add(warmPanel);
    const coolPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 3),
      new THREE.MeshBasicMaterial({ color: 0x8bb4e8, side: THREE.DoubleSide })
    );
    coolPanel.position.set(0, 6, -4);
    coolPanel.lookAt(0, 0, 0);
    envScene.add(coolPanel);
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
  })();

  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.05, 30);
  camera.position.set(0, 0.82, 1.55);

  const OrbitControlsCtor = window.OrbitControls || THREE.OrbitControls;
  const controls = new OrbitControlsCtor(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.target.set(0, 0.24, 0);
  controls.minDistance = 0.78;
  controls.maxDistance = 3.25;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minAzimuthAngle = -Math.PI * 0.46;
  controls.maxAzimuthAngle = Math.PI * 0.46;
  controls.enablePan = false;

  // ---- Warm Sunlit Studio Lights ----
  const hemiLight = new THREE.HemisphereLight(0xfff1d6, 0x3b2a1c, 0.78);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffdfb0, 2.25);
  sunLight.position.set(-2.2, 3.0, 1.8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 9;
  sunLight.shadow.camera.left = -1.8;
  sunLight.shadow.camera.right = 1.8;
  sunLight.shadow.camera.top = 1.6;
  sunLight.shadow.camera.bottom = -1.2;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x9ec5ff, 0.55);
  rimLight.position.set(2.0, 1.8, -1.6);
  scene.add(rimLight);

  const shelfSpot = new THREE.PointLight(0xffe0a3, 2.2, 4.5);
  shelfSpot.position.set(0, 0.82, -0.22);
  scene.add(shelfSpot);

  const wallFill = new THREE.PointLight(0xffcb80, 1.35, 5.0);
  wallFill.position.set(-0.9, 0.65, 0.2);
  scene.add(wallFill);

  const reactionLight = new THREE.PointLight(0xffa43b, 0, 2.6);
  reactionLight.position.set(0, 0.35, 0.12);
  scene.add(reactionLight);

  // ---- Shared PBR Textures & Materials ----
  const texLoader = new THREE.TextureLoader();
  function loadPbrTex(url, isColor, repX, repY) {
    const t = texLoader.load(url);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX || 2, repY || 1);
    return t;
  }

  const walnutDiff = loadPbrTex('assets/pbr/walnut_wood_diff.jpg', true, 3, 2);
  const walnutNor = loadPbrTex('assets/pbr/walnut_wood_nor.jpg', false, 3, 2);
  const walnutRough = loadPbrTex('assets/pbr/walnut_wood_rough.jpg', false, 3, 2);

  const matWalnut = new THREE.MeshStandardMaterial({
    map: walnutDiff,
    normalMap: walnutNor,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: walnutRough,
    roughness: 0.72,
    metalness: 0.05
  });

  const matDarkTimber = new THREE.MeshStandardMaterial({
    map: walnutDiff,
    color: 0xa07855,
    roughness: 0.82,
    metalness: 0.04
  });

  const matBrass = new THREE.MeshStandardMaterial({
    color: 0xd8a84e,
    metalness: 0.86,
    roughness: 0.26
  });

  const matCopper = new THREE.MeshStandardMaterial({
    color: 0xd97442,
    metalness: 0.88,
    roughness: 0.24
  });

  const matGlass = new THREE.MeshPhysicalMaterial({
    color: 0xf4fbff,
    transparent: true,
    opacity: 0.28,
    roughness: 0.06,
    metalness: 0.05,
    reflectivity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  // ---- Static Workshop Desk + Back Wall + 3D Display Shelf ----
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 1.45), matWalnut);
  desk.position.set(0, -0.05, 0.05);
  desk.receiveShadow = true;
  scene.add(desk);

  // Brass inlay trim along front edge of desk
  const deskTrim = new THREE.Mesh(new THREE.BoxGeometry(2.81, 0.014, 0.018), matBrass);
  deskTrim.position.set(0, -0.005, 0.775);
  scene.add(deskTrim);

  // Back timber wall (hides smoothly on Stage 5 night sky so fireworks shine!)
  const backWallGroup = new THREE.Group();
  const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 0.08), matDarkTimber);
  wallMesh.position.set(0, 0.95, -0.78);
  wallMesh.receiveShadow = true;
  backWallGroup.add(wallMesh);

  // Warm sunlit window gobo glow on left wall
  const goboCanvas = document.createElement('canvas');
  goboCanvas.width = 256; goboCanvas.height = 256;
  const gctx = goboCanvas.getContext('2d');
  const grd = gctx.createRadialGradient(90, 90, 12, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255, 224, 158, 0.34)');
  grd.addColorStop(0.55, 'rgba(255, 198, 120, 0.12)');
  grd.addColorStop(1, 'rgba(255, 198, 120, 0)');
  gctx.fillStyle = grd; gctx.fillRect(0, 0, 256, 256);
  const goboTex = new THREE.CanvasTexture(goboCanvas);
  const goboPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.15),
    new THREE.MeshBasicMaterial({ map: goboTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  goboPlane.rotation.x = -Math.PI / 2;
  goboPlane.position.set(-0.25, 0.002, 0.05);
  scene.add(goboPlane);

  // 3D "造物陈列架" Mounted on Back Wall (7 brass pedestals clearly framed below HUD!)
  const shelfPlank = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.032, 0.22), matWalnut);
  shelfPlank.position.set(0, 0.48, -0.64);
  shelfPlank.castShadow = true;
  shelfPlank.receiveShadow = true;
  backWallGroup.add(shelfPlank);

  const shelfRail = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.009, 0.012), matBrass);
  shelfRail.position.set(0, 0.502, -0.535);
  backWallGroup.add(shelfRail);

  const shelfTrophies = {};
  for (let i = 0; i < 7; i++) {
    const px = -0.72 + i * 0.24;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.014, 24), matBrass);
    pad.position.set(px, 0.503, -0.64);
    backWallGroup.add(pad);

    const slotHolder = new THREE.Group();
    slotHolder.position.set(px, 0.51, -0.64);
    backWallGroup.add(slotHolder);
    shelfTrophies[i + 1] = slotHolder;
  }
  scene.add(backWallGroup);

  // Starry night sky backdrop (visible only on Stage 5 fireworks)
  const nightSkyGroup = new THREE.Group();
  nightSkyGroup.visible = false;
  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 220; i++) {
    starPos.push((Math.random() - 0.5) * 8, 0.25 + Math.random() * 4.2, -1.8 - Math.random() * 4);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const starPts = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfef3c7, size: 0.032, transparent: true, opacity: 0.85 }));
  nightSkyGroup.add(starPts);
  scene.add(nightSkyGroup);

  // Floating golden dust motes
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(70 * 3);
  for (let i = 0; i < 70; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 2.2;
    dustPos[i * 3 + 1] = 0.08 + Math.random() * 0.95;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 1.1;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPts = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffe4aa, size: 0.012, transparent: true, opacity: 0.45 }));
  scene.add(dustPts);

  // ---- Hunyuan3D-2.1 Local GLB Asset Registry (Graceful Async Upgrade) ----
  const GLTFLoaderCtor = window.GLTFLoader || THREE.GLTFLoader;
  const gltfLoader = new GLTFLoaderCtor();
  const glbCache = {}; // key -> THREE.Group normalized to bottom-center & targetHeight
  const glbSlots = {}; // key -> Array<{ parent, scale, rotY, pos }>

  const GLB_SPECS = {
    alcohol_lamp:    { path: 'assets/models/d02_alcohol_lamp.glb',    height: 0.20 },
    clay_kiln:       { path: 'assets/models/d02_clay_kiln.glb',       height: 0.42 },
    blue_crystal:    { path: 'assets/models/d02_blue_crystal.glb',    height: 0.20 },
    fresh_lemon:     { path: 'assets/models/d02_fresh_lemon.glb',     height: 0.14 },
    handmade_soap:   { path: 'assets/models/d02_handmade_soap.glb',   height: 0.095 },
    firework_mortar: { path: 'assets/models/d02_firework_mortar.glb', height: 0.30 }
  };

  function normalizeModel(rootObj, targetHeight) {
    const wrap = new THREE.Group();
    rootObj.traverse(function (o) {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (o.material) {
          o.material.needsUpdate = true;
        }
      }
    });
    const box = new THREE.Box3().setFromObject(rootObj);
    const sz = new THREE.Vector3();
    const cen = new THREE.Vector3();
    box.getSize(sz);
    box.getCenter(cen);
    const sc = targetHeight / Math.max(0.001, sz.y);
    rootObj.scale.multiplyScalar(sc);
    rootObj.position.set(-cen.x * sc, -box.min.y * sc, -cen.z * sc);
    wrap.add(rootObj);
    return wrap;
  }

  function mountGlbInto(key, container, scaleMul, rotY, fallbackFn) {
    if (!glbSlots[key]) glbSlots[key] = [];
    const slot = { container: container, scaleMul: scaleMul || 1, rotY: rotY || 0, fallbackFn: fallbackFn };
    glbSlots[key].push(slot);
    if (glbCache[key]) {
      applyGlbToSlot(key, slot);
    } else if (fallbackFn) {
      while (container.children.length) container.remove(container.children[0]);
      container.add(fallbackFn());
    }
  }

  function applyGlbToSlot(key, slot) {
    if (!slot.container || !slot.container.parent) return;
    while (slot.container.children.length) slot.container.remove(slot.container.children[0]);
    const clone = glbCache[key].clone(true);
    clone.scale.setScalar(slot.scaleMul);
    clone.rotation.y = slot.rotY;
    slot.container.add(clone);
  }

  function preloadAllGlbs() {
    Object.keys(GLB_SPECS).forEach(function (key) {
      const spec = GLB_SPECS[key];
      gltfLoader.load(
        spec.path,
        function (gltf) {
          glbCache[key] = normalizeModel(gltf.scene, spec.height);
          (glbSlots[key] || []).forEach(function (slot) { applyGlbToSlot(key, slot); });
          rebuildShelfTrophies();
        },
        undefined,
        function () { /* keep crisp procedural fallback if GLB not yet generated */ }
      );
    });
  }

  // ---- Clean Procedural Fallbacks (also look handcrafted while GLB loads) ----
  function makeFallbackAlcoholLamp() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 0.11, 8), new THREE.MeshPhysicalMaterial({
      color: 0xd9a05b, transparent: true, opacity: 0.72, roughness: 0.12, metalness: 0.05
    }));
    base.position.y = 0.055; base.castShadow = true; g.add(base);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.026, 20), matBrass);
    collar.position.y = 0.123; g.add(collar);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.045, 16), matBrass);
    tube.position.y = 0.155; g.add(tube);
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.022, 10), new THREE.MeshStandardMaterial({ color: 0xe8dcc2, roughness: 0.9 }));
    wick.position.y = 0.185; g.add(wick);
    return g;
  }

  function makeFallbackKiln() {
    const g = new THREE.Group();
    const clayMat = new THREE.MeshStandardMaterial({ color: 0xb45f3c, roughness: 0.88, metalness: 0.02 });
    const pts = [new THREE.Vector2(0.18, 0), new THREE.Vector2(0.19, 0.12), new THREE.Vector2(0.15, 0.25), new THREE.Vector2(0.06, 0.33), new THREE.Vector2(0.055, 0.42)];
    const dome = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), clayMat);
    dome.castShadow = true; dome.receiveShadow = true; g.add(dome);
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, metalness: 0.75, roughness: 0.45 });
    [0.10, 0.20, 0.28].forEach(function (y, i) {
      const r = [0.192, 0.172, 0.118][i];
      const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.007, 8, 32), ironMat);
      band.rotation.x = Math.PI / 2; band.position.y = y; g.add(band);
    });
    return g;
  }

  function makeFallbackCrystal() {
    const g = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 1), new THREE.MeshStandardMaterial({ color: 0x2e353d, roughness: 0.9 }));
    rock.scale.set(1.2, 0.45, 1.1); rock.position.y = 0.025; g.add(rock);
    const cryMat = new THREE.MeshPhysicalMaterial({
      color: 0x1668ff, emissive: 0x08225a, emissiveIntensity: 0.45, roughness: 0.12, metalness: 0.1, clearcoat: 1.0
    });
    const specs = [
      [0, 0.09, 0, 0.026, 0.17, 0, 0],
      [-0.045, 0.07, 0.01, 0.02, 0.12, 0.15, 0.4],
      [0.048, 0.075, -0.01, 0.021, 0.13, -0.1, -0.38],
      [0.01, 0.06, 0.042, 0.018, 0.10, 0.45, -0.1],
      [-0.02, 0.065, -0.04, 0.018, 0.11, -0.4, 0.18]
    ];
    specs.forEach(function (s) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.002, s[3], s[4], 6), cryMat);
      p.position.set(s[0], s[1], s[2]); p.rotation.set(s[5], 0, s[6]); p.castShadow = true; g.add(p);
    });
    return g;
  }

  function makeFallbackLemon() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.068, 24, 18), new THREE.MeshStandardMaterial({ color: 0xf4cf24, roughness: 0.48 }));
    body.scale.set(1.32, 0.92, 0.92); body.position.y = 0.064; body.castShadow = true; g.add(body);
    return g;
  }

  function makeFallbackSoap() {
    const g = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.055, 0.105), new THREE.MeshStandardMaterial({ color: 0xdbe2c8, roughness: 0.52 }));
    bar.position.y = 0.028; bar.castShadow = true; g.add(bar);
    return g;
  }

  function makeFallbackMortar() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.032, 8), matWalnut);
    base.position.y = 0.016; g.add(base);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.25, 20), new THREE.MeshStandardMaterial({ color: 0xa62620, roughness: 0.45 }));
    tube.position.y = 0.155; tube.castShadow = true; g.add(tube);
    [0.09, 0.21].forEach(function (y) {
      const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 20), matBrass);
      hoop.position.y = y; g.add(hoop);
    });
    return g;
  }

  // ---- Build Mini Trophies on the Back 3D Display Shelf ----
  function makeTrophyMesh(stageId) {
    const g = new THREE.Group();
    if (stageId === 1) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.12, 16), matGlass);
      b.position.y = 0.06; g.add(b);
      const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0xff5a8a, roughness: 0.15 }));
      liq.position.y = 0.042; g.add(liq);
    } else if (stageId === 2) {
      const holder = new THREE.Group(); g.add(holder);
      mountGlbInto('handmade_soap', holder, 0.42, 0.3, makeFallbackSoap);
    } else if (stageId === 3) {
      const holder = new THREE.Group(); g.add(holder);
      mountGlbInto('clay_kiln', holder, 0.34, 0, makeFallbackKiln);
    } else if (stageId === 4) {
      const holder = new THREE.Group(); g.add(holder);
      mountGlbInto('blue_crystal', holder, 0.65, 0.2, makeFallbackCrystal);
    } else if (stageId === 5) {
      const holder = new THREE.Group(); g.add(holder);
      mountGlbInto('firework_mortar', holder, 0.48, 0, makeFallbackMortar);
    } else if (stageId === 6) {
      const holder = new THREE.Group(); g.add(holder);
      mountGlbInto('fresh_lemon', holder, 0.78, 0.2, makeFallbackLemon);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffe484, emissive: 0xffb830, emissiveIntensity: 1.5 }));
      bulb.position.set(0.04, 0.095, 0); g.add(bulb);
    } else if (stageId === 7) {
      const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.12, 12), matCopper);
      nail.rotation.z = 0.45; nail.position.y = 0.065; g.add(nail);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 14), matCopper);
      head.rotation.z = 0.45; head.position.set(-0.026, 0.118, 0); g.add(head);
    }
    return g;
  }

  function rebuildShelfTrophies() {
    for (let id = 1; id <= 7; id++) {
      const holder = shelfTrophies[id];
      while (holder.children.length) holder.remove(holder.children[0]);
      if (doneMap[String(id)]) {
        holder.add(makeTrophyMesh(id));
      }
    }
  }

  // ---- Reusable Glassware & Flame Helpers ----
  function makeErlenmeyerGlass(rBot, rTop, h) {
    const pts = [
      new THREE.Vector2(0.001, 0.002),
      new THREE.Vector2(rBot, 0.002),
      new THREE.Vector2(rBot * 1.03, h * 0.22),
      new THREE.Vector2(rTop, h * 0.72),
      new THREE.Vector2(rTop, h),
      new THREE.Vector2(rTop * 1.12, h)
    ];
    return new THREE.Mesh(new THREE.LatheGeometry(pts, 32), matGlass);
  }

  function makeBeakerGlass(r, h) {
    const pts = [
      new THREE.Vector2(0.001, 0.002),
      new THREE.Vector2(r, 0.002),
      new THREE.Vector2(r, h),
      new THREE.Vector2(r * 1.06, h)
    ];
    return new THREE.Mesh(new THREE.LatheGeometry(pts, 32), matGlass);
  }

  function makeFlameGroup() {
    const g = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.ConeGeometry(0.024, 0.088, 16),
      new THREE.MeshBasicMaterial({ color: 0xff9d2e, transparent: true, opacity: 0.88 })
    );
    outer.position.y = 0.044;
    const inner = new THREE.Mesh(
      new THREE.ConeGeometry(0.012, 0.052, 14),
      new THREE.MeshBasicMaterial({ color: 0xfff5c0, transparent: true, opacity: 0.95 })
    );
    inner.position.y = 0.028;
    g.add(outer, inner);
    g.userData = { outer: outer, inner: inner };
    return g;
  }

  function makeTripod(yTop, radius) {
    const g = new THREE.Group();
    const iron = new THREE.MeshStandardMaterial({ color: 0x352e2a, metalness: 0.72, roughness: 0.45 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.008, 10, 28), iron);
    ring.rotation.x = Math.PI / 2; ring.position.y = yTop; g.add(ring);
    // Wire mesh screen
    const gauze = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.95, radius * 0.95, 0.004, 20), new THREE.MeshStandardMaterial({ color: 0x6b6560, metalness: 0.5, roughness: 0.7 }));
    gauze.position.y = yTop - 0.002; g.add(gauze);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, yTop * 1.05, 10), iron);
      leg.position.set(Math.cos(a) * radius * 0.96, yTop * 0.5, Math.sin(a) * radius * 0.96);
      leg.rotation.z = Math.cos(a) * 0.14;
      leg.rotation.x = -Math.sin(a) * 0.14;
      leg.castShadow = true;
      g.add(leg);
    }
    return g;
  }

  function makeLabelSprite(text, bgHex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 72;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex || 'rgba(26, 18, 12, 0.88)';
    ctx.beginPath();
    ctx.roundRect(6, 6, 244, 60, 14);
    ctx.fill();
    ctx.strokeStyle = '#e6b85c';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff5e0';
    ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 37);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sp.scale.set(0.26, 0.073, 1);
    return sp;
  }

  function phToColor(ph) {
    // True anthocyanin spectrum: pH2 crimson -> pH4.5 rose-pink -> pH7 violet -> pH9 teal -> pH11 emerald-gold
    const stops = [
      [2.0, new THREE.Color(0xe61c5d)],
      [4.5, new THREE.Color(0xf4438b)],
      [7.0, new THREE.Color(0x6d32b8)],
      [9.0, new THREE.Color(0x14969e)],
      [11.0, new THREE.Color(0x28c76f)]
    ];
    for (let i = 0; i < stops.length - 1; i++) {
      if (ph <= stops[i + 1][0]) {
        const t = Math.max(0, Math.min(1, (ph - stops[i][0]) / (stops[i + 1][0] - stops[i][0])));
        return stops[i][1].clone().lerp(stops[i + 1][1], t);
      }
    }
    return stops[stops.length - 1][1].clone();
  }

  // ---- Active Stage 3D Container & Particle Pool ----
  const stageRoot = new THREE.Group();
  scene.add(stageRoot);
  let stageRig = {};
  let particles = []; // { mesh, vel, life, maxLife, grav }

  function clearParticles() {
    particles.forEach(function (p) { stageRoot.remove(p.mesh); });
    particles = [];
  }

  function spawnParticle(pos, vel, colorHex, radius, maxLife, grav) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 8, 8),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 })
    );
    m.position.copy(pos);
    stageRoot.add(m);
    particles.push({ mesh: m, vel: vel.clone(), life: 0, maxLife: maxLife, grav: grav || 0 });
  }

  // ---- Build 3D Apparatus per Stage ----
  function buildStage3D(stageId) {
    while (stageRoot.children.length) stageRoot.remove(stageRoot.children[0]);
    clearParticles();
    stageRig = {};
    reactionLight.intensity = 0;

    // Night sky mode ONLY for Stage 5 Fireworks!
    const isNight = (stageId === 5);
    scene.background.copy(isNight ? NIGHT_BG : DAY_BG);
    scene.fog.color.copy(isNight ? NIGHT_BG : DAY_BG);
    backWallGroup.visible = !isNight;
    nightSkyGroup.visible = isNight;
    sunLight.intensity = isNight ? 0.55 : 2.25;
    hemiLight.intensity = isNight ? 0.35 : 0.78;
    goboPlane.visible = !isNight;

    // Camera framing per stage (automatically widens FOV & pulls back on portrait phones!)
    const isPort = camera.aspect < 0.92;
    const mobPull = isPort ? Math.min(1.65, 1.05 / Math.max(0.45, camera.aspect)) : 1.0;
    camera.fov = isPort ? Math.min(58, 38 * (0.98 / Math.max(0.48, camera.aspect))) : 38;
    camera.updateProjectionMatrix();
    if (isNight) {
      camera.position.set(0, 0.68, 1.72 * mobPull);
      controls.target.set(0, 0.36, -0.05);
    } else {
      camera.position.set(0, 0.78, 1.46 * mobPull);
      controls.target.set(0, 0.22, -0.02);
    }

    // ---- STAGE 1: 变色秘水与汽水喷塞 ----
    if (stageId === 1) {
      // Left: Purple Cabbage Anthocyanin Flask
      const leftG = new THREE.Group();
      leftG.position.set(-0.34, 0, 0.04);
      leftG.add(makeErlenmeyerGlass(0.145, 0.042, 0.30));
      const liqMat = new THREE.MeshPhysicalMaterial({
        color: phToColor(7.0),
        emissive: phToColor(7.0),
        emissiveIntensity: 0.22,
        roughness: 0.12,
        transparent: true,
        opacity: 0.86
      });
      const liqMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.136, 0.135, 28), liqMat);
      liqMesh.position.y = 0.072;
      leftG.add(liqMesh);
      const lblL = makeLabelSprite('紫甘蓝花青素汁');
      lblL.position.set(0, 0.37, 0);
      leftG.add(lblL);
      stageRoot.add(leftG);

      // Right: Corked Glass Soda Bottle + Pressure Gauge
      const rightG = new THREE.Group();
      rightG.position.set(0.32, 0, 0.04);
      const bPts = [
        new THREE.Vector2(0.001, 0.002), new THREE.Vector2(0.11, 0.002),
        new THREE.Vector2(0.11, 0.20), new THREE.Vector2(0.042, 0.29),
        new THREE.Vector2(0.042, 0.37), new THREE.Vector2(0.049, 0.375)
      ];
      rightG.add(new THREE.Mesh(new THREE.LatheGeometry(bPts, 28), matGlass));
      const sodaMat = new THREE.MeshPhysicalMaterial({ color: 0xf7b955, roughness: 0.1, transparent: true, opacity: 0.75 });
      const sodaMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.102, 0.17, 24), sodaMat);
      sodaMesh.position.y = 0.09;
      rightG.add(sodaMesh);

      const cork = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.034, 0.065, 18),
        new THREE.MeshStandardMaterial({ color: 0xb98552, roughness: 0.85 })
      );
      cork.position.y = 0.385; cork.castShadow = true;
      rightG.add(cork);

      const lblR = makeLabelSprite('中和汽水瓶');
      lblR.position.set(0, 0.48, 0);
      rightG.add(lblR);
      stageRoot.add(rightG);

      stageRig = { liqMat: liqMat, cork: cork, corkY: 0.385, corkVel: 0, rightG: rightG, leftG: leftG };
    }

    // ---- STAGE 2: 古法草木灰造香皂 ----
    else if (stageId === 2) {
      const centerG = new THREE.Group();
      centerG.position.set(-0.12, 0, 0.05);

      const lampSlot = new THREE.Group();
      lampSlot.position.x = 0.024;
      centerG.add(lampSlot);
      mountGlbInto('alcohol_lamp', lampSlot, 1.0, 0.2, makeFallbackAlcoholLamp);

      const flame = makeFlameGroup();
      flame.position.set(0, 0.195, 0);
      flame.scale.setScalar(0.01);
      centerG.add(flame);

      centerG.add(makeTripod(0.27, 0.14));

      // Wide glass soap cauldron on tripod
      const potY = 0.275;
      const potGlass = makeBeakerGlass(0.145, 0.175);
      potGlass.position.y = potY;
      centerG.add(potGlass);

      const waterLayer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.136, 0.136, 0.07, 26),
        new THREE.MeshPhysicalMaterial({ color: 0xc5e4f5, transparent: true, opacity: 0.65, roughness: 0.1 })
      );
      waterLayer.position.y = potY + 0.038;
      centerG.add(waterLayer);

      const oilLayer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.137, 0.137, 0.045, 26),
        new THREE.MeshPhysicalMaterial({ color: 0xe6a825, transparent: true, opacity: 0.86, roughness: 0.15 })
      );
      oilLayer.position.y = potY + 0.095;
      centerG.add(oilLayer);

      // Glass stirring rod
      const stirGroup = new THREE.Group();
      stirGroup.position.set(0, potY + 0.16, 0);
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.007, 0.007, 0.26, 12),
        new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, roughness: 0.08 })
      );
      rod.position.set(0.045, 0.01, 0);
      rod.rotation.z = -0.22;
      stirGroup.add(rod);
      centerG.add(stirGroup);
      stageRoot.add(centerG);

      // Right wooden soap tray + Hunyuan3D Lotus Handmade Soap (appears when solved!)
      const trayG = new THREE.Group();
      trayG.position.set(0.42, 0, 0.10);
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.17), matWalnut);
      tray.position.y = 0.011; tray.receiveShadow = true; tray.castShadow = true;
      trayG.add(tray);

      const soapSlot = new THREE.Group();
      soapSlot.position.set(0, 0.024, 0);
      soapSlot.visible = false;
      trayG.add(soapSlot);
      mountGlbInto('handmade_soap', soapSlot, 0.62, -0.25, makeFallbackSoap);

      const lblTray = makeLabelSprite('脱模手工皂架');
      lblTray.position.set(0, 0.22, 0);
      trayG.add(lblTray);
      stageRoot.add(trayG);

      stageRig = { flame: flame, waterLayer: waterLayer, oilLayer: oilLayer, stirGroup: stirGroup, stirSpin: 0, soapSlot: soapSlot };
    }

    // ---- STAGE 3: 封窑炼炭与闷炉防毒 ----
    else if (stageId === 3) {
      const kilnG = new THREE.Group();
      kilnG.position.set(-0.08, 0, 0.02);

      const kilnSlot = new THREE.Group();
      kilnG.add(kilnSlot);
      mountGlbInto('clay_kiln', kilnSlot, 1.05, 0.15, makeFallbackKiln);

      // Sliding forged-iron air-damper gate with brass handle & frame in front of firebox
      const damper = new THREE.Group();
      const gatePlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.145, 0.125, 0.014),
        new THREE.MeshStandardMaterial({ color: 0x564b44, metalness: 0.72, roughness: 0.38 })
      );
      gatePlate.castShadow = true;
      damper.add(gatePlate);
      const gateBorder = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.014, 0.02), matBrass);
      gateBorder.position.y = 0.058; damper.add(gateBorder);
      const gateKnob = new THREE.Mesh(new THREE.SphereGeometry(0.015, 14, 14), matBrass);
      gateKnob.position.set(0, 0, 0.016); damper.add(gateKnob);
      damper.position.set(0.11, 0.078, 0.215);
      kilnG.add(damper);

      // Inner firebox glow
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xff6218, transparent: true, opacity: 0 })
      );
      glow.position.set(0, 0.09, 0.12);
      kilnG.add(glow);

      // Red CO alarm ring around chimney
      const coRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.09, 0.012, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0xff2828, transparent: true, opacity: 0 })
      );
      coRing.rotation.x = Math.PI / 2;
      coRing.position.set(0, 0.45, 0);
      kilnG.add(coRing);
      stageRoot.add(kilnG);

      // Right brass inspection tray showing outcome (raw wood / white ash / glossy black charcoal)
      const outTray = new THREE.Group();
      outTray.position.set(0.45, 0, 0.12);
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.022, 24), matBrass);
      dish.position.y = 0.011; dish.receiveShadow = true; outTray.add(dish);

      const resultMeshGroup = new THREE.Group();
      resultMeshGroup.position.y = 0.024;
      outTray.add(resultMeshGroup);

      const lblOut = makeLabelSprite('出窑产物盘');
      lblOut.position.set(0, 0.22, 0);
      outTray.add(lblOut);
      stageRoot.add(outTray);

      stageRig = { damper: damper, glow: glow, coRing: coRing, resultMeshGroup: resultMeshGroup, lastOutcome: '' };
      updateKilnResultDish('idle');
    }

    // ---- STAGE 4: 培育蓝宝石大晶簇 ----
    else if (stageId === 4) {
      const centerG = new THREE.Group();
      centerG.position.set(0, 0, 0.04);

      const lampSlot = new THREE.Group();
      lampSlot.position.x = 0.022;
      centerG.add(lampSlot);
      mountGlbInto('alcohol_lamp', lampSlot, 0.95, 0, makeFallbackAlcoholLamp);

      const flame = makeFlameGroup();
      flame.position.set(0, 0.185, 0);
      flame.scale.setScalar(0.01);
      centerG.add(flame);

      centerG.add(makeTripod(0.25, 0.13));

      const bY = 0.255;
      const beaker = makeBeakerGlass(0.135, 0.22);
      beaker.position.y = bY;
      centerG.add(beaker);

      const solMat = new THREE.MeshPhysicalMaterial({
        color: 0xd8ecff,
        transparent: true,
        opacity: 0.38,
        roughness: 0.08,
        depthWrite: false
      });
      const solMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.126, 0.126, 0.165, 26), solMat);
      solMesh.position.y = bY + 0.086;
      centerG.add(solMesh);

      // Undissolved blue grit mound at bottom
      const grit = new THREE.Mesh(
        new THREE.ConeGeometry(0.095, 0.036, 16),
        new THREE.MeshStandardMaterial({ color: 0x1a74e8, roughness: 0.92 })
      );
      grit.position.y = bY + 0.018;
      grit.visible = false;
      centerG.add(grit);

      // Ice bath ring (visible on quench failure)
      const iceRing = new THREE.Group();
      iceRing.position.y = bY + 0.04;
      iceRing.visible = false;
      const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.72, roughness: 0.1 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const cube = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.055), iceMat);
        cube.position.set(Math.cos(a) * 0.165, 0, Math.sin(a) * 0.165);
        cube.rotation.set(0.3, a, 0.2);
        iceRing.add(cube);
      }
      centerG.add(iceRing);

      // Suspended wooden rod + thread + growing Hunyuan3D Sapphire Crystal Cluster!
      const threadBar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.30, 10), matWalnut);
      threadBar.rotation.z = Math.PI / 2;
      threadBar.position.y = bY + 0.23;
      centerG.add(threadBar);

      const crystalSlot = new THREE.Group();
      crystalSlot.position.set(0, bY + 0.025, 0);
      crystalSlot.scale.setScalar(0.001);
      crystalSlot.visible = false;
      centerG.add(crystalSlot);
      mountGlbInto('blue_crystal', crystalSlot, 0.95, 0.3, makeFallbackCrystal);

      stageRoot.add(centerG);
      stageRig = { flame: flame, solMat: solMat, grit: grit, iceRing: iceRing, crystalSlot: crystalSlot, curCrystalScale: 0.001 };
    }

    // ---- STAGE 5: 调配三色节日烟花 ----
    else if (stageId === 5) {
      // Left: Alcohol Burner for live Flame Test
      const lampG = new THREE.Group();
      lampG.position.set(-0.42, 0, 0.12);
      const lampSlot = new THREE.Group();
      lampG.add(lampSlot);
      mountGlbInto('alcohol_lamp', lampSlot, 1.05, 0.2, makeFallbackAlcoholLamp);

      const flame = makeFlameGroup();
      flame.position.set(0, 0.205, 0);
      flame.scale.setScalar(1.35);
      lampG.add(flame);

      const lblBurner = makeLabelSprite('焰色试烧灯');
      lblBurner.position.set(0, 0.38, 0);
      lampG.add(lblBurner);
      stageRoot.add(lampG);

      // Center: 4 Salt Reagent Jars
      const saltOrder = ['Na', 'Cu', 'Sr', 'K'];
      const jarMeshes = {};
      saltOrder.forEach(function (id, idx) {
        const jg = new THREE.Group();
        jg.position.set(-0.18 + idx * 0.13, 0, 0.22);
        jg.add(makeBeakerGlass(0.042, 0.105));
        const pow = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.036, 0.055, 16),
          new THREE.MeshStandardMaterial({ color: 0xf4f4f6, roughness: 0.9 }) // intentionally white/colorless crystal salts!
        );
        pow.position.y = 0.03; jg.add(pow);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.025, 14), new THREE.MeshStandardMaterial({ color: 0xb68250, roughness: 0.85 }));
        cap.position.y = 0.11; jg.add(cap);
        const lb = makeLabelSprite(E.FLAME_SALTS[id].name);
        lb.scale.set(0.14, 0.04, 1);
        lb.position.set(0, 0.16, 0);
        jg.add(lb);
        stageRoot.add(jg);
        jarMeshes[id] = jg;
      });

      // Right: Hunyuan3D Vintage Firework Mortar + 3 chamber rings
      const mortarG = new THREE.Group();
      mortarG.position.set(0.45, 0, 0.04);
      const mortarSlot = new THREE.Group();
      mortarG.add(mortarSlot);
      mountGlbInto('firework_mortar', mortarSlot, 1.15, -0.3, makeFallbackMortar);

      const slotRings = [];
      [0.10, 0.18, 0.26].forEach(function (y) {
        const r = new THREE.Mesh(
          new THREE.TorusGeometry(0.088, 0.008, 8, 24),
          new THREE.MeshBasicMaterial({ color: 0x555555, transparent: true, opacity: 0.65 })
        );
        r.rotation.x = Math.PI / 2; r.position.y = y;
        mortarG.add(r);
        slotRings.push(r);
      });
      const lblM = makeLabelSprite('三仓礼花筒');
      lblM.position.set(0, 0.42, 0);
      mortarG.add(lblM);
      stageRoot.add(mortarG);

      stageRig = { flame: flame, slotRings: slotRings, lastLaunchSeq: 0, mortarPos: new THREE.Vector3(0.45, 0.34, 0.04) };
    }

    // ---- STAGE 6: 柠檬原电池点亮暖灯 ----
    else if (stageId === 6) {
      const lemonsGroup = new THREE.Group();
      lemonsGroup.position.set(-0.22, 0, 0.06);
      stageRoot.add(lemonsGroup);

      // Right: Analog Brass Voltmeter + Warm Glass Bulb
      const meterG = new THREE.Group();
      meterG.position.set(0.44, 0, -0.02);
      const caseBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.11), matWalnut);
      caseBox.position.y = 0.11; caseBox.castShadow = true; meterG.add(caseBox);
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.009, 10, 28), matBrass);
      bezel.position.set(0, 0.12, 0.058); meterG.add(bezel);

      // Dial texture 0.0V - 3.0V
      const dc = document.createElement('canvas');
      dc.width = 256; dc.height = 256;
      const dctx = dc.getContext('2d');
      dctx.fillStyle = '#fbf3de'; dctx.fillRect(0, 0, 256, 256);
      dctx.strokeStyle = '#3b2a1a'; dctx.lineWidth = 4;
      dctx.beginPath(); dctx.arc(128, 152, 92, Math.PI * 1.15, Math.PI * 1.85); dctx.stroke();
      // Green target arc >= 1.8V
      dctx.strokeStyle = '#1fa362'; dctx.lineWidth = 10;
      dctx.beginPath(); dctx.arc(128, 152, 82, Math.PI * (1.15 + 0.7 * (1.8 / 3.0)), Math.PI * 1.85); dctx.stroke();
      dctx.fillStyle = '#241910'; dctx.font = 'bold 22px sans-serif'; dctx.textAlign = 'center';
      ['0V', '1V', '2V', '3V'].forEach(function (t, i) {
        const ang = Math.PI * (1.15 + 0.7 * (i / 3));
        dctx.fillText(t, 128 + Math.cos(ang) * 62, 152 + Math.sin(ang) * 62 + 6);
      });
      dctx.fillStyle = '#8b2b1e'; dctx.font = 'bold 18px sans-serif';
      dctx.fillText('VOLT', 128, 210);
      const dialTex = new THREE.CanvasTexture(dc);
      dialTex.colorSpace = THREE.SRGBColorSpace;
      const dial = new THREE.Mesh(new THREE.CircleGeometry(0.078, 28), new THREE.MeshBasicMaterial({ map: dialTex }));
      dial.position.set(0, 0.12, 0.057); meterG.add(dial);

      // Rotating voltmeter needle
      const needlePivot = new THREE.Group();
      needlePivot.position.set(0, 0.095, 0.062);
      const needle = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.068, 0.004), new THREE.MeshBasicMaterial({ color: 0xc92a2a }));
      needle.position.y = 0.032;
      needlePivot.add(needle);
      meterG.add(needlePivot);
      stageRoot.add(meterG);

      // Warm Bulb framed clearly between lemons and voltmeter (matches cover art!)
      const bulbG = new THREE.Group();
      bulbG.position.set(0.16, 0, 0.18);
      const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.048, 22), matBrass);
      socket.position.y = 0.024; socket.castShadow = true; bulbG.add(socket);
      const bulbMat = new THREE.MeshPhysicalMaterial({
        color: 0xfff8e2, emissive: 0xffb326, emissiveIntensity: 0, transparent: true, opacity: 0.55, roughness: 0.08, clearcoat: 1.0
      });
      const bulbGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.052, 24, 18), bulbMat);
      bulbGlobe.scale.set(0.92, 1.15, 0.92);
      bulbGlobe.position.y = 0.098; bulbG.add(bulbGlobe);
      const bulbCore = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0035, 8, 16), new THREE.MeshBasicMaterial({ color: 0xfff8cc }));
      bulbCore.position.y = 0.096; bulbCore.visible = false; bulbG.add(bulbCore);
      stageRoot.add(bulbG);

      // Electron flow beads
      const wireBeads = [];
      for (let i = 0; i < 8; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe46b }));
        b.visible = false;
        stageRoot.add(b);
        wireBeads.push(b);
      }

      stageRig = { lemonsGroup: lemonsGroup, needlePivot: needlePivot, bulbMat: bulbMat, bulbCore: bulbCore, wireBeads: wireBeads, lastKey: '' };
      rebuildLemonCircuit();
    }

    // ---- STAGE 7: 生锈铁钉秒变玫瑰金铜钉 ----
    else if (stageId === 7) {
      const centerG = new THREE.Group();
      centerG.position.set(0, 0, 0.04);

      // Glass bath tank
      const tank = makeBeakerGlass(0.165, 0.24);
      centerG.add(tank);

      const bathMat = new THREE.MeshPhysicalMaterial({
        color: 0xd9f0ff,
        transparent: true,
        opacity: 0.42,
        roughness: 0.08,
        depthWrite: false
      });
      const bathLiq = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.156, 0.185, 28), bathMat);
      bathLiq.position.y = 0.095;
      centerG.add(bathLiq);

      // Brass lab stand + dipping arm
      const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.50, 14), matBrass);
      standPost.position.set(-0.24, 0.25, 0); standPost.castShadow = true; centerG.add(standPost);
      const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.16), matWalnut);
      standBase.position.set(-0.24, 0.01, 0); centerG.add(standBase);

      const armGroup = new THREE.Group();
      armGroup.position.set(0, 0.36, 0);
      const armBar = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.26, 10), matBrass);
      armBar.rotation.z = Math.PI / 2; armBar.position.set(-0.12, 0, 0);
      armGroup.add(armBar);

      // Detailed 3D Iron Nail suspended vertically
      const nailMat = new THREE.MeshStandardMaterial({ color: 0x8f441f, metalness: 0.22, roughness: 0.88 });
      const nailG = new THREE.Group();
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 18), nailMat);
      head.position.y = -0.02; nailG.add(head);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.012, 0.155, 16), nailMat);
      shaft.position.y = -0.10; shaft.castShadow = true; nailG.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.038, 16), nailMat);
      tip.rotation.x = Math.PI; tip.position.y = -0.195; nailG.add(tip);
      armGroup.add(nailG);

      centerG.add(armGroup);
      const lblBath = makeLabelSprite('清水玻璃缸');
      lblBath.position.set(0.28, 0.24, 0);
      centerG.add(lblBath);
      stageRoot.add(centerG);

      stageRig = { bathMat: bathMat, nailMat: nailMat, armGroup: armGroup, lblBath: lblBath, curArmY: 0.36, curShift: 0, lastBathLabel: 'water' };
    }
  }

  // ---- Stage 3 Dish Helper ----
  function updateKilnResultDish(outcome) {
    if (!stageRig.resultMeshGroup || stageRig.lastOutcome === outcome) return;
    stageRig.lastOutcome = outcome;
    const g = stageRig.resultMeshGroup;
    while (g.children.length) g.remove(g.children[0]);
    if (outcome === 'ash') {
      const mound = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.055, 18), new THREE.MeshStandardMaterial({ color: 0xd8d6d0, roughness: 0.98 }));
      mound.position.y = 0.025; g.add(mound);
    } else if (outcome === 'charcoal') {
      const charMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.38, roughness: 0.35 });
      for (let i = 0; i < 4; i++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.13, 8), charMat);
        log.rotation.z = Math.PI / 2;
        log.rotation.y = (i - 1.5) * 0.38;
        log.position.set(0, 0.022 + (i > 1 ? 0.025 : 0), (i % 2 - 0.5) * 0.04);
        log.castShadow = true;
        g.add(log);
      }
    } else {
      const woodColor = outcome === 'scorched' ? 0x3f2d21 : (outcome === 'co_danger' ? 0x2b2420 : 0x8b5e38);
      const woodMat = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.88 });
      for (let i = 0; i < 3; i++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.019, 0.125, 10), woodMat);
        log.rotation.z = Math.PI / 2;
        log.rotation.y = (i - 1) * 0.32;
        log.position.set(0, 0.02, (i - 1) * 0.032);
        g.add(log);
      }
    }
  }

  // ---- Stage 6 Lemon Battery Circuit Rebuilder ----
  function rebuildLemonCircuit() {
    if (!stageRig.lemonsGroup) return;
    const key = state.leftEl + '|' + state.rightEl + '|' + state.lemons;
    if (stageRig.lastKey === key) return;
    stageRig.lastKey = key;

    const g = stageRig.lemonsGroup;
    while (g.children.length) g.remove(g.children[0]);

    const L = E.ELECTRODES[state.leftEl];
    const R = E.ELECTRODES[state.rightEl];
    const lMat = new THREE.MeshStandardMaterial({ color: L.hex, metalness: L.conductive ? 0.84 : 0.05, roughness: L.conductive ? 0.25 : 0.72 });
    const rMat = new THREE.MeshStandardMaterial({ color: R.hex, metalness: R.conductive ? 0.84 : 0.05, roughness: R.conductive ? 0.25 : 0.72 });

    const count = state.lemons;
    const spacing = 0.24;
    const startX = -((count - 1) * spacing) * 0.5;

    for (let i = 0; i < count; i++) {
      const lx = startX + i * spacing;
      const cell = new THREE.Group();
      cell.position.set(lx, 0, 0);

      const lemonSlot = new THREE.Group();
      cell.add(lemonSlot);
      mountGlbInto('fresh_lemon', lemonSlot, 1.05, 0.15 * i, makeFallbackLemon);

      const pLeft = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.085, 0.036), lMat);
      pLeft.position.set(-0.042, 0.125, 0); pLeft.rotation.z = 0.14; pLeft.castShadow = true;
      cell.add(pLeft);

      const pRight = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.085, 0.036), rMat);
      pRight.position.set(0.042, 0.125, 0); pRight.rotation.z = -0.14; pRight.castShadow = true;
      cell.add(pRight);

      // Series jumper wire to next lemon
      if (i < count - 1) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.045, 0.165, 0),
          new THREE.Vector3(spacing * 0.5, 0.215, -0.02),
          new THREE.Vector3(spacing - 0.045, 0.165, 0)
        ]);
        const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.004, 8, false), matCopper);
        cell.add(wire);
      }
      g.add(cell);
    }

    // Outer leads from first & last lemon to bulb & voltmeter
    const leadA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(startX - 0.045, 0.165, 0),
      new THREE.Vector3(startX - 0.10, 0.08, 0.14),
      new THREE.Vector3(0.18, 0.02, 0.15),
      new THREE.Vector3(0.38, 0.03, 0.12)
    ]);
    const leadB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(startX + (count - 1) * spacing + 0.045, 0.165, 0),
      new THREE.Vector3(0.34, 0.17, -0.05),
      new THREE.Vector3(0.64, 0.11, -0.05)
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(leadA, 24, 0.004, 8, false), matCopper));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(leadB, 20, 0.004, 8, false), matCopper));
  }

  // ---- Stage 5 Firework 3-Ring Burst Spawner ----
  function triggerFireworkBurst(colorsHex) {
    const origin = new THREE.Vector3(0.35, 0.92, -0.35);
    const radii = [0.22, 0.40, 0.58];
    colorsHex.forEach(function (hex, ringIdx) {
      const spd = radii[ringIdx] * 1.45;
      const count = 22 + ringIdx * 10;
      for (let i = 0; i < count; i++) {
        const theta = (i / count) * Math.PI * 2;
        const phi = (Math.random() - 0.5) * 0.55;
        const vel = new THREE.Vector3(
          Math.cos(theta) * Math.cos(phi) * spd,
          Math.sin(theta) * Math.cos(phi) * spd * 0.9 + 0.15,
          Math.sin(phi) * spd * 0.6
        );
        spawnParticle(origin, vel, hex, 0.015, 1.45 + Math.random() * 0.35, -0.45);
      }
    });
  }

  // ---- UI Builders ----
  function renderStampBar() {
    stampBar.innerHTML = '';
    E.LEVELS.forEach(function (lvl, idx) {
      const btn = document.createElement('button');
      const isDone = !!doneMap[String(lvl.id)];
      btn.className = 'stamp-chip' + (idx === stageIdx ? ' active' : '') + (isDone ? ' done' : '');
      btn.innerHTML = '<i class="dot"></i><span>' + lvl.id + '. ' + lvl.title + '</span>';
      btn.addEventListener('click', function () { loadStage(idx); });
      stampBar.appendChild(btn);
    });
  }

  function renderGallery() {
    const doneCount = Object.keys(doneMap).filter(function (k) { return doneMap[k]; }).length;
    galProg.textContent = '已成器 ' + doneCount + ' / ' + E.LEVELS.length;
    galGrid.innerHTML = '';
    E.LEVELS.forEach(function (lvl, idx) {
      const isDone = !!doneMap[String(lvl.id)];
      const card = document.createElement('button');
      card.className = 'gal-card' + (idx === stageIdx ? ' active' : '') + (isDone ? ' done' : '');
      card.innerHTML =
        '<div class="gc-top"><span>第 ' + lvl.roman + ' 造</span><span>' + (isDone ? '已成器' : '待造物') + '</span></div>' +
        '<div class="gc-title">' + lvl.title + ' · ' + lvl.trophyName + '</div>' +
        '<div class="gc-sub">' + lvl.goalShort + '</div>';
      card.addEventListener('click', function () {
        galleryOverlay.classList.add('hidden');
        loadStage(idx);
      });
      galGrid.appendChild(card);
    });
  }

  function dispatch(action, payload) {
    const res = E.applyAction(state, action, payload);
    state = res.state;
    res.events.forEach(function (ev) { A.playEvent(ev); });

    // Trigger one-shot visual FX
    if (state.stageId === 1) {
      if (res.events.indexOf('pop') >= 0 && stageRig.cork) {
        stageRig.corkVel = 2.6;
        for (let i = 0; i < 26; i++) {
          spawnParticle(
            new THREE.Vector3(0.32, 0.36, 0.04),
            new THREE.Vector3((Math.random() - 0.5) * 0.45, 0.65 + Math.random() * 0.7, (Math.random() - 0.5) * 0.45),
            0xfff4d0, 0.011, 0.9, -1.4
          );
        }
      }
      if (res.events.indexOf('overflow') >= 0) {
        for (let i = 0; i < 42; i++) {
          spawnParticle(
            new THREE.Vector3(0.32, 0.37, 0.04),
            new THREE.Vector3((Math.random() - 0.5) * 0.75, 0.75 + Math.random() * 0.9, (Math.random() - 0.5) * 0.75),
            0xffffff, 0.018, 1.15, -2.1
          );
        }
      }
    } else if (state.stageId === 2) {
      if (res.events.indexOf('stir') >= 0 || res.events.indexOf('stir_fail') >= 0) {
        stageRig.stirSpin = 1.6;
      }
    } else if (state.stageId === 5) {
      if (res.events.indexOf('firework') >= 0 && state.lastLaunchColors) {
        triggerFireworkBurst(state.lastLaunchColors);
      }
    }

    if (state.solved && !winShownForStage) {
      winShownForStage = true;
      saveDone(state.stageId);
      rebuildShelfTrophies();
      renderStampBar();
      if (!suppressAutoWin) {
        setTimeout(showWinPlaque, 780);
      }
    }

    updateUI();
  }

  function showWinPlaque() {
    const lvl = E.LEVELS[stageIdx];
    winTitle.textContent = lvl.trophyName;
    winEq.textContent = lvl.equation;
    winWhy.innerHTML = '<strong>化学原理：</strong>' + lvl.why;
    winUse.innerHTML = '<strong>身边应用：</strong>' + lvl.use;
    const isLast = stageIdx >= E.LEVELS.length - 1;
    btnWinNext.classList.toggle('hidden', isLast);
    btnWinPortal.classList.toggle('hidden', !isLast);
    winPlaque.classList.remove('hidden');
  }

  function makeBtn(label, cls, onClick) {
    const b = document.createElement('button');
    b.className = 'cbtn ' + (cls || '');
    b.innerHTML = label;
    b.addEventListener('click', onClick);
    return b;
  }

  function makeGroup(title) {
    const g = document.createElement('div');
    g.className = 'ctrl-group';
    if (title) {
      const sp = document.createElement('span');
      sp.className = 'ctrl-label';
      sp.textContent = title;
      g.appendChild(sp);
    }
    return g;
  }

  function renderControls() {
    controlsGrid.innerHTML = '';

    if (state.stageId === 1) {
      const g1 = makeGroup('左瓶 · 紫甘蓝试色');
      g1.appendChild(makeBtn('<i class="swatch" style="background:#f4438b"></i>滴白醋(酸)', '', function () { dispatch('add_vinegar'); }));
      g1.appendChild(makeBtn('<i class="swatch" style="background:#28c76f"></i>加小苏打(碱)', '', function () { dispatch('add_baking_soda'); }));
      g1.appendChild(makeBtn('复原', '', function () { dispatch('reset_beaker'); }));
      controlsGrid.appendChild(g1);

      const g2 = makeGroup('右瓶 · 汽水配比');
      const sc1 = document.createElement('span'); sc1.className = 'step-counter';
      sc1.appendChild(makeBtn('-', '', function () { dispatch('set_citric', state.citric - 1); }));
      const n1 = document.createElement('span'); n1.className = 'sc-num'; n1.textContent = '酸 ' + state.citric;
      sc1.appendChild(n1);
      sc1.appendChild(makeBtn('+', '', function () { dispatch('set_citric', state.citric + 1); }));
      g2.appendChild(sc1);

      const sc2 = document.createElement('span'); sc2.className = 'step-counter';
      sc2.appendChild(makeBtn('-', '', function () { dispatch('set_soda', state.soda - 1); }));
      const n2 = document.createElement('span'); n2.className = 'sc-num'; n2.textContent = '碱 ' + state.soda;
      sc2.appendChild(n2);
      sc2.appendChild(makeBtn('+', '', function () { dispatch('set_soda', state.soda + 1); }));
      g2.appendChild(sc2);

      g2.appendChild(makeBtn('封塞摇匀产气', 'primary', function () { dispatch('shake_bottle'); }));
      controlsGrid.appendChild(g2);
    }

    else if (state.stageId === 2) {
      const g1 = makeGroup('草木灰碱液');
      const sc = document.createElement('span'); sc.className = 'step-counter';
      sc.appendChild(makeBtn('-', '', function () { dispatch('set_alkali', state.alkali - 1); }));
      const num = document.createElement('span'); num.className = 'sc-num'; num.textContent = state.alkali + ' 勺';
      sc.appendChild(num);
      sc.appendChild(makeBtn('+', '', function () { dispatch('set_alkali', state.alkali + 1); }));
      g1.appendChild(sc);
      controlsGrid.appendChild(g1);

      const g2 = makeGroup('酒精灯火力');
      const wrap = document.createElement('span'); wrap.className = 'cslider-wrap';
      const sl = document.createElement('input'); sl.type = 'range'; sl.className = 'cslider';
      sl.min = 25; sl.max = 100; sl.step = 5; sl.value = state.temp;
      const val = document.createElement('span'); val.className = 'cval'; val.textContent = state.temp + '°C';
      sl.addEventListener('input', function () { dispatch('set_temp', Number(sl.value)); });
      wrap.appendChild(sl); wrap.appendChild(val);
      g2.appendChild(wrap);
      controlsGrid.appendChild(g2);

      const g3 = makeGroup('皂化操作');
      g3.appendChild(makeBtn('搅拌乳化 (' + state.stir + '%)', 'primary', function () { dispatch('stir'); }));
      controlsGrid.appendChild(g3);
    }

    else if (state.stageId === 3) {
      const g1 = makeGroup('风门含氧量');
      const w1 = document.createElement('span'); w1.className = 'cslider-wrap';
      const sl1 = document.createElement('input'); sl1.type = 'range'; sl1.className = 'cslider';
      sl1.min = 0; sl1.max = 100; sl1.step = 5; sl1.value = state.oxygen;
      const v1 = document.createElement('span'); v1.className = 'cval'; v1.textContent = state.oxygen + '%';
      sl1.addEventListener('input', function () { dispatch('set_oxygen', Number(sl1.value)); });
      w1.appendChild(sl1); w1.appendChild(v1);
      g1.appendChild(w1);
      controlsGrid.appendChild(g1);

      const g2 = makeGroup('窑温火候');
      const w2 = document.createElement('span'); w2.className = 'cslider-wrap';
      const sl2 = document.createElement('input'); sl2.type = 'range'; sl2.className = 'cslider';
      sl2.min = 200; sl2.max = 650; sl2.step = 20; sl2.value = state.temp;
      const v2 = document.createElement('span'); v2.className = 'cval'; v2.textContent = state.temp + '°C';
      sl2.addEventListener('input', function () { dispatch('set_temp', Number(sl2.value)); });
      w2.appendChild(sl2); w2.appendChild(v2);
      g2.appendChild(w2);
      controlsGrid.appendChild(g2);

      const g3 = makeGroup('开烧检验');
      g3.appendChild(makeBtn('点火烧窑', 'primary', function () { dispatch('fire_kiln'); }));
      controlsGrid.appendChild(g3);
    }

    else if (state.stageId === 4) {
      const g1 = makeGroup('步骤 1 · 配热饱和蓝液');
      const w = document.createElement('span'); w.className = 'cslider-wrap';
      const sl = document.createElement('input'); sl.type = 'range'; sl.className = 'cslider';
      sl.min = 20; sl.max = 90; sl.step = 5; sl.value = state.temp;
      const v = document.createElement('span'); v.className = 'cval'; v.textContent = state.temp + '°C';
      sl.addEventListener('input', function () { dispatch('set_temp', Number(sl.value)); });
      w.appendChild(sl); w.appendChild(v);
      g1.appendChild(w);
      g1.appendChild(makeBtn('加硫酸铜蓝粉 (' + state.powder + '/5)', '', function () { dispatch('add_powder'); }));
      controlsGrid.appendChild(g1);

      const g2 = makeGroup('步骤 2 · 降温结晶法');
      g2.appendChild(makeBtn('冰水急冷', state.cooling === 'quench' ? 'danger' : '', function () { dispatch('cool_quench'); }));
      g2.appendChild(makeBtn('保温慢冷 + 悬晶种', 'primary', function () { dispatch('cool_slow'); }));
      controlsGrid.appendChild(g2);
    }

    else if (state.stageId === 5) {
      const g1 = makeGroup('① 火焰试色');
      ['Na', 'Cu', 'Sr', 'K'].forEach(function (id) {
        const s = E.FLAME_SALTS[id];
        const tested = !!state.testedSalts[id];
        const sw = tested ? '<i class="swatch" style="background:' + s.css + '"></i>' : '';
        g1.appendChild(makeBtn(sw + s.name, state.activeFlameSalt === id ? 'active' : '', function () {
          dispatch('test_salt', id);
        }));
      });
      controlsGrid.appendChild(g1);

      const g2 = makeGroup('② 装填三仓（绿→红→黄）');
      const slotNames = ['内圈', '中圈', '外圈'];
      const orderCycle = ['Cu', 'Sr', 'Na', 'K'];
      slotNames.forEach(function (sn, idx) {
        const cur = state.slots[idx];
        const sObj = cur ? E.FLAME_SALTS[cur] : null;
        const sw = sObj && state.testedSalts[cur] ? '<i class="swatch" style="background:' + sObj.css + '"></i>' : '';
        g2.appendChild(makeBtn(sn + '：' + sw + (sObj ? sObj.name : '点选'), cur ? 'active' : '', function () {
          const nextIdx = cur ? (orderCycle.indexOf(cur) + 1) % orderCycle.length : 0;
          dispatch('load_slot', { index: idx, saltId: orderCycle[nextIdx] });
        }));
      });
      g2.appendChild(makeBtn('点火升空', 'primary', function () { dispatch('launch'); }));
      controlsGrid.appendChild(g2);
    }

    else if (state.stageId === 6) {
      const g1 = makeGroup('左电极');
      ['Cu', 'Fe', 'Zn', 'Plastic'].forEach(function (id) {
        g1.appendChild(makeBtn(E.ELECTRODES[id].name, state.leftEl === id ? 'active' : '', function () { dispatch('set_left', id); }));
      });
      controlsGrid.appendChild(g1);

      const g2 = makeGroup('右电极');
      ['Cu', 'Fe', 'Zn', 'Plastic'].forEach(function (id) {
        g2.appendChild(makeBtn(E.ELECTRODES[id].name, state.rightEl === id ? 'active' : '', function () { dispatch('set_right', id); }));
      });
      controlsGrid.appendChild(g2);

      const g3 = makeGroup('串联节数');
      [1, 2, 3].forEach(function (n) {
        g3.appendChild(makeBtn(n + ' 颗柠檬', state.lemons === n ? 'primary' : '', function () { dispatch('set_lemons', n); }));
      });
      controlsGrid.appendChild(g3);
    }

    else if (state.stageId === 7) {
      const g1 = makeGroup('切换玻璃缸溶液');
      const baths = [
        ['water', '清水'],
        ['acid', '稀醋酸(酸洗)'],
        ['cuso4', '硫酸铜蓝液'],
        ['salt', '食盐水']
      ];
      baths.forEach(function (item) {
        g1.appendChild(makeBtn(item[1], state.bath === item[0] ? 'active' : '', function () { dispatch('select_bath', item[0]); }));
      });
      controlsGrid.appendChild(g1);

      const g2 = makeGroup('浸洗反应');
      g2.appendChild(makeBtn('浸入铁钉观察反应', 'primary', function () { dispatch('dip'); }));
      controlsGrid.appendChild(g2);
    }
  }

  function renderTelemetry() {
    const lvl = E.LEVELS[stageIdx];
    goalPill.textContent = '本关造物目标：' + lvl.goalShort;
    const pills = [];
    if (state.stageId === 1) {
      pills.push(['紫水 pH ' + state.ph.toFixed(1), state.sawAcid && state.sawBase ? 'good' : '']);
      pills.push(['酸红 ' + (state.sawAcid ? '已测' : '未测') + ' / 碱绿 ' + (state.sawBase ? '已测' : '未测'), state.sawAcid && state.sawBase ? 'good' : 'warn']);
      pills.push(['瓶内气压 ' + state.pressure.toFixed(2) + ' atm', state.corkPopped ? 'good' : (state.foamOverflow ? 'danger' : '')]);
    } else if (state.stageId === 2) {
      pills.push(['草木灰碱 ' + state.alkali + ' 勺', state.alkali >= 2 && state.alkali <= 3 ? 'good' : (state.alkali >= 4 ? 'danger' : '')]);
      pills.push(['锅温 ' + state.temp + '°C', state.temp >= 58 && state.temp <= 78 ? 'good' : (state.temp >= 90 ? 'danger' : '')]);
      pills.push(['皂化乳化 ' + state.stir + '%', state.solved ? 'good' : '']);
    } else if (state.stageId === 3) {
      pills.push(['风门含氧 ' + state.oxygen + '%', state.oxygen <= 15 ? 'good' : (state.oxygen < 60 ? 'danger' : 'warn')]);
      pills.push(['窑温 ' + state.temp + '°C', state.temp >= 480 ? 'good' : '']);
    } else if (state.stageId === 4) {
      pills.push(['水温 ' + state.temp + '°C', state.temp >= 78 ? 'good' : '']);
      pills.push(['已溶蓝粉 ' + state.dissolved.toFixed(1) + ' / ' + state.powder + ' 勺', state.saturatedHot ? 'good' : (state.powder > state.dissolved ? 'warn' : '')]);
    } else if (state.stageId === 5) {
      const tCount = Object.keys(state.testedSalts).length;
      pills.push(['已试烧盐类 ' + tCount + '/4', tCount >= 3 ? 'good' : '']);
      pills.push(['订单：翠绿 · 猩红 · 金黄', state.solved ? 'good' : 'warn']);
    } else if (state.stageId === 6) {
      pills.push(['单节电位差 ' + state.cellV.toFixed(2) + 'V', state.cellV >= 0.85 ? 'good' : (state.cellV === 0 ? 'warn' : '')]);
      pills.push(['总电压 ' + state.totalV.toFixed(2) + 'V / 需 1.80V', state.bulbLit ? 'good' : 'warn']);
    } else if (state.stageId === 7) {
      pills.push(['铁钉锈蚀度 ' + state.rust + '%', state.rust === 0 ? 'good' : 'warn']);
      pills.push(['红铜镀层 ' + state.copperPlate + '%', state.copperPlate >= 100 ? 'good' : '']);
    }
    meterPills.innerHTML = pills.map(function (p) {
      return '<span class="tele-metric ' + p[1] + '">' + p[0] + '</span>';
    }).join('');
  }

  function updateUI() {
    const lvl = E.LEVELS[stageIdx];
    chapLabel.textContent = (stageIdx + 1) + '/' + E.LEVELS.length + ' · ' + lvl.title;
    feedbackBar.className = 'feedback-bar ' + (state.mood || 'info');
    feedbackText.textContent = state.feedback;
    renderTelemetry();
    renderControls();
    if (state.stageId === 6) rebuildLemonCircuit();
    if (state.stageId === 3) updateKilnResultDish(state.outcome);
  }

  function loadStage(idx) {
    stageIdx = (idx + E.LEVELS.length) % E.LEVELS.length;
    state = E.createStageState(E.LEVELS[stageIdx].id);
    winShownForStage = false;
    winPlaque.classList.add('hidden');
    buildStage3D(state.stageId);
    renderStampBar();
    updateUI();
  }

  // ---- Per-Frame 3D Chemical Animation Loop ----
  function animateStage3D(dt) {
    // Dust drift
    const dp = dustPts.geometry.attributes.position.array;
    for (let i = 0; i < 70; i++) {
      dp[i * 3 + 1] += dt * 0.012;
      if (dp[i * 3 + 1] > 1.05) dp[i * 3 + 1] = 0.08;
    }
    dustPts.geometry.attributes.position.needsUpdate = true;

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        stageRoot.remove(p.mesh);
        particles.splice(i, 1);
        continue;
      }
      p.vel.y += p.grav * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const ratio = 1 - p.life / p.maxLife;
      p.mesh.material.opacity = ratio * 0.92;
      p.mesh.scale.setScalar(0.4 + ratio * 0.7);
    }

    // Stage-specific live 3D chemistry animations
    if (state.stageId === 1 && stageRig.liqMat) {
      const targetCol = phToColor(state.ph);
      stageRig.liqMat.color.lerp(targetCol, Math.min(1, dt * 6));
      stageRig.liqMat.emissive.lerp(targetCol, Math.min(1, dt * 6));
      if (state.corkPopped) {
        stageRig.corkY += stageRig.corkVel * dt;
        stageRig.corkVel -= 6.5 * dt;
        if (stageRig.corkY < 0.032) { stageRig.corkY = 0.032; stageRig.corkVel = 0; }
        stageRig.cork.position.y = stageRig.corkY;
        stageRig.cork.position.x = Math.min(0.24, stageRig.cork.position.x + dt * 0.55);
        stageRig.cork.rotation.z = Math.min(1.4, stageRig.cork.rotation.z + dt * 3.5);
        if (Math.random() < 0.35) {
          spawnParticle(new THREE.Vector3(0.32 + (Math.random() - 0.5) * 0.12, 0.04, 0.04 + (Math.random() - 0.5) * 0.12), new THREE.Vector3(0, 0.25, 0), 0xfff8dc, 0.008, 0.85, 0);
        }
      } else {
        stageRig.cork.position.set(0, 0.385, 0);
        stageRig.cork.rotation.z = 0;
      }
    }

    else if (state.stageId === 2 && stageRig.flame) {
      const fScale = state.temp <= 28 ? 0.001 : (0.55 + ((state.temp - 30) / 70) * 1.15);
      const flick = 1 + Math.sin(clockT * 18) * 0.08;
      stageRig.flame.scale.set(fScale * flick, fScale * (1 + Math.cos(clockT * 14) * 0.12), fScale * flick);
      reactionLight.intensity = state.temp > 30 ? fScale * 1.4 : 0;
      reactionLight.color.setHex(state.temp >= 90 ? 0xff4518 : 0xffa638);
      reactionLight.position.set(-0.12, 0.28, 0.12);

      // Oil & water emulsification blend
      const em = state.emulsified;
      const creamy = new THREE.Color(0xdbe2c8);
      const caustic = new THREE.Color(0xf2f2f2);
      const oilCol = new THREE.Color(0xe6a825).lerp(state.failedReason === 'caustic' ? caustic : creamy, em);
      const watCol = new THREE.Color(0xc5e4f5).lerp(state.failedReason === 'caustic' ? caustic : creamy, em);
      stageRig.oilLayer.material.color.lerp(oilCol, Math.min(1, dt * 5));
      stageRig.waterLayer.material.color.lerp(watCol, Math.min(1, dt * 5));
      stageRig.oilLayer.material.opacity = 0.86 + em * 0.14;
      stageRig.waterLayer.material.opacity = 0.65 + em * 0.35;

      if (stageRig.stirSpin > 0) {
        stageRig.stirGroup.rotation.y += dt * 7.5;
        stageRig.stirSpin = Math.max(0, stageRig.stirSpin - dt);
      }
      if (state.temp >= 90 && Math.random() < 0.35) {
        spawnParticle(new THREE.Vector3(-0.12 + (Math.random() - 0.5) * 0.16, 0.42, 0.05 + (Math.random() - 0.5) * 0.16), new THREE.Vector3(0, 0.32, 0), 0xfff5e0, 0.015, 0.65, -0.3);
      }
      stageRig.soapSlot.visible = !!state.solved;
    }

    else if (state.stageId === 3 && stageRig.damper) {
      // Damper slides open as oxygen increases (0% = closed at x=0, 100% = open at x=0.14)
      const targetX = (state.oxygen / 100) * 0.14;
      stageRig.damper.position.x += (targetX - stageRig.damper.position.x) * Math.min(1, dt * 8);
      const hot = state.temp >= 420 && state.firedCount > 0;
      stageRig.glow.material.opacity = hot ? (0.45 + Math.sin(clockT * 10) * 0.2) : 0;
      reactionLight.intensity = hot ? 1.8 : 0;
      reactionLight.color.setHex(state.outcome === 'co_danger' ? 0xff2222 : 0xff6b1c);
      reactionLight.position.set(-0.08, 0.18, 0.22);

      stageRig.coRing.material.opacity = state.outcome === 'co_danger' ? (0.45 + Math.abs(Math.sin(clockT * 7)) * 0.55) : 0;

      if (hot && Math.random() < 0.28) {
        const smokeCol = state.outcome === 'co_danger' ? 0x6b7f58 : (state.outcome === 'ash' ? 0xff8828 : 0xcbd5e1);
        spawnParticle(new THREE.Vector3(-0.08 + (Math.random() - 0.5) * 0.04, 0.46, 0.02), new THREE.Vector3((Math.random() - 0.5) * 0.08, 0.38, (Math.random() - 0.5) * 0.05), smokeCol, state.outcome === 'co_danger' ? 0.028 : 0.018, 1.3, 0.05);
      }
    }

    else if (state.stageId === 4 && stageRig.flame) {
      const fScale = state.temp <= 28 ? 0.001 : (0.5 + ((state.temp - 25) / 65) * 1.0);
      const flick = 1 + Math.sin(clockT * 17) * 0.08;
      stageRig.flame.scale.set(fScale * flick, fScale, fScale * flick);
      reactionLight.intensity = state.temp > 30 ? fScale * 1.2 : 0;
      reactionLight.color.setHex(0xffa43b);
      reactionLight.position.set(0, 0.22, 0.14);

      // Solution color deepens with dissolved copper sulfate (stays translucent so sapphire crystal shines clearly!)
      const rich = Math.min(1, state.dissolved / 4.2);
      const targetCol = new THREE.Color(0xdcf0ff).lerp(new THREE.Color(0x1668f0), rich);
      stageRig.solMat.color.lerp(targetCol, Math.min(1, dt * 5));
      stageRig.solMat.opacity = state.cooling === 'slow' ? 0.28 : (0.34 + rich * 0.24);

      stageRig.grit.visible = (state.powder > state.dissolved + 0.1) || state.cooling === 'quench';
      stageRig.grit.scale.setScalar(state.cooling === 'quench' ? 1.45 : Math.max(0.5, (state.powder - state.dissolved) * 0.5));
      stageRig.iceRing.visible = (state.cooling === 'quench');

      const targetCry = state.cooling === 'slow' ? 1.0 : 0.001;
      stageRig.curCrystalScale += (targetCry - stageRig.curCrystalScale) * Math.min(1, dt * 2.2);
      stageRig.crystalSlot.visible = stageRig.curCrystalScale > 0.02;
      stageRig.crystalSlot.scale.setScalar(stageRig.curCrystalScale);
      if (stageRig.crystalSlot.visible) stageRig.crystalSlot.rotation.y += dt * 0.45;
    }

    else if (state.stageId === 5 && stageRig.flame) {
      const salt = state.activeFlameSalt ? E.FLAME_SALTS[state.activeFlameSalt] : null;
      const colHex = salt ? salt.hex : 0xff9d2e;
      stageRig.flame.userData.outer.material.color.setHex(colHex);
      const flick = 1 + Math.sin(clockT * 20) * 0.1;
      stageRig.flame.scale.set(1.35 * flick, 1.45 * (1 + Math.cos(clockT * 15) * 0.12), 1.35 * flick);
      reactionLight.intensity = 2.4;
      reactionLight.color.setHex(colHex);
      reactionLight.position.set(-0.42, 0.30, 0.14);

      stageRig.slotRings.forEach(function (ring, idx) {
        const sid = state.slots[idx];
        ring.material.color.setHex(sid ? E.FLAME_SALTS[sid].hex : 0x555555);
      });
    }

    else if (state.stageId === 6 && stageRig.needlePivot) {
      const vNorm = Math.min(1, state.totalV / 3.0);
      // Needle sweeps from +0.95 rad (0V) to -0.95 rad (3.0V)
      const targetAngle = 0.95 - vNorm * 1.90;
      stageRig.needlePivot.rotation.z += (targetAngle - stageRig.needlePivot.rotation.z) * Math.min(1, dt * 7);

      const glowAmt = state.bulbLit ? 2.4 : Math.max(0, (state.totalV - 0.8) * 0.45);
      stageRig.bulbMat.emissiveIntensity += (glowAmt - stageRig.bulbMat.emissiveIntensity) * Math.min(1, dt * 6);
      stageRig.bulbCore.visible = state.bulbLit;
      reactionLight.intensity = state.bulbLit ? 2.8 : glowAmt * 0.5;
      reactionLight.color.setHex(0xffc966);
      reactionLight.position.set(0.16, 0.16, 0.20);

      // Electron flow beads when voltage > 0
      const activeFlow = state.totalV > 0.05;
      stageRig.wireBeads.forEach(function (b, idx) {
        b.visible = activeFlow;
        if (activeFlow) {
          const t = ((clockT * (0.4 + state.totalV * 0.35) + idx / stageRig.wireBeads.length) % 1);
          b.position.set(-0.42 + t * 0.86, 0.17 + Math.sin(t * Math.PI) * 0.06, 0.08 + Math.sin(t * Math.PI) * 0.10);
        }
      });
    }

    else if (state.stageId === 7 && stageRig.armGroup) {
      const targetY = state.dipped ? 0.215 : 0.365;
      stageRig.curArmY += (targetY - stageRig.curArmY) * Math.min(1, dt * 6);
      stageRig.armGroup.position.y = stageRig.curArmY;

      // Bath color + label update
      if (stageRig.lastBathLabel !== state.bath && stageRig.lblBath) {
        stageRig.lastBathLabel = state.bath;
        const bNames = { water: '清水玻璃缸', acid: '稀醋酸除锈液', cuso4: '硫酸铜蓝液', salt: '食盐水' };
        const parent = stageRig.lblBath.parent;
        const pos = stageRig.lblBath.position.clone();
        parent.remove(stageRig.lblBath);
        stageRig.lblBath = makeLabelSprite(bNames[state.bath] || '玻璃缸');
        stageRig.lblBath.position.copy(pos);
        parent.add(stageRig.lblBath);
      }
      const bathCols = { water: 0xdcf2ff, acid: 0xf9e8b8, salt: 0xcfdbe6, cuso4: 0x0f62e8 };
      let targetBath = new THREE.Color(bathCols[state.bath] || 0xdcf2ff);
      if (state.bath === 'cuso4') {
        stageRig.curShift += (state.solutionShift - stageRig.curShift) * Math.min(1, dt * 2.5);
        targetBath.lerp(new THREE.Color(0x2ad494), stageRig.curShift); // CuSO4 deep blue -> FeSO4 clear emerald-jade green!
      }
      stageRig.bathMat.color.lerp(targetBath, Math.min(1, dt * 5));
      stageRig.bathMat.opacity = state.bath === 'cuso4' ? 0.48 : 0.36;

      // Nail material transitions: Rust -> Clean Silver Iron -> Rose-Gold Copper!
      let targetNailCol = new THREE.Color(0x8f441f);
      let targetMetal = 0.22;
      let targetRough = 0.88;
      if (state.copperPlate >= 90) {
        targetNailCol.setHex(0xde7243);
        targetMetal = 0.90;
        targetRough = 0.22;
      } else if (state.rust === 0) {
        targetNailCol.setHex(0xb8c2cc);
        targetMetal = 0.86;
        targetRough = 0.26;
      }
      stageRig.nailMat.color.lerp(targetNailCol, Math.min(1, dt * 3));
      stageRig.nailMat.metalness += (targetMetal - stageRig.nailMat.metalness) * Math.min(1, dt * 3);
      stageRig.nailMat.roughness += (targetRough - stageRig.nailMat.roughness) * Math.min(1, dt * 3);

      // Reaction bubbles on acid derust or copper displacement
      if (state.dipped && (state.bath === 'acid' || (state.bath === 'cuso4' && state.rust === 0)) && Math.random() < 0.32) {
        spawnParticle(
          new THREE.Vector3((Math.random() - 0.5) * 0.05, 0.06 + Math.random() * 0.08, 0.04 + (Math.random() - 0.5) * 0.05),
          new THREE.Vector3(0, 0.22, 0),
          state.bath === 'acid' ? 0xfff8dc : 0xf4a678,
          0.007, 0.75, 0
        );
      }
    }
  }

  // ---- Resize & Main Render Loop ----
  function onResize() {
    const w = canvas.parentElement.clientWidth || window.innerWidth;
    const h = canvas.parentElement.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    const isPort = camera.aspect < 0.92;
    camera.fov = isPort ? Math.min(58, 38 * (0.98 / Math.max(0.48, camera.aspect))) : 38;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', onResize);
  onResize();

  let lastTs = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    clockT += dt;
    animateStage3D(dt);
    controls.update();
    renderer.render(scene, camera);
  }

  // ---- Global Button Wiring ----
  document.getElementById('btn-back-portal').addEventListener('click', function () {
    const u = new URL(window.location.href);
    const parts = u.pathname.split('/');
    parts.pop(); parts.pop();
    u.pathname = parts.join('/') + '/index.html';
    window.location.href = u.toString();
  });
  document.getElementById('btn-prev').addEventListener('click', function () { loadStage(stageIdx - 1); });
  document.getElementById('btn-next-nav').addEventListener('click', function () { loadStage(stageIdx + 1); });
  document.getElementById('btn-open-gallery').addEventListener('click', function () {
    renderGallery();
    galleryOverlay.classList.remove('hidden');
  });
  document.getElementById('btn-close-gallery').addEventListener('click', function () {
    galleryOverlay.classList.add('hidden');
  });
  galleryOverlay.addEventListener('click', function (e) {
    if (e.target === galleryOverlay) galleryOverlay.classList.add('hidden');
  });
  document.getElementById('btn-hint').addEventListener('click', function () {
    const lvl = E.LEVELS[stageIdx];
    feedbackBar.className = 'feedback-bar good';
    feedbackText.textContent = '原理提点：' + lvl.hint;
    A.playEvent('scoop');
  });
  document.getElementById('btn-reset').addEventListener('click', function () { loadStage(stageIdx); });
  document.getElementById('btn-mute').addEventListener('click', function () {
    const m = !A.isMuted();
    A.setMuted(m);
    this.style.opacity = m ? '0.45' : '1';
  });
  document.getElementById('btn-win-close').addEventListener('click', function () {
    winPlaque.classList.add('hidden');
  });
  document.getElementById('btn-win-replay').addEventListener('click', function () { loadStage(stageIdx); });
  btnWinNext.addEventListener('click', function () { loadStage(stageIdx + 1); });
  btnWinPortal.addEventListener('click', function () {
    document.getElementById('btn-back-portal').click();
  });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'r' || e.key === 'R') loadStage(stageIdx);
  });

  // Expose test hooks for automated visual & state verification
  window.__WORKSHOP__ = {
    loadStage: loadStage,
    dispatch: dispatch,
    getState: function () { return state; },
    getGlbLoaded: function () { return Object.keys(glbCache); }
  };

  // Boot!
  preloadAllGlbs();
  rebuildShelfTrophies();
  const params = new URLSearchParams(window.location.search);
  const hashStageMatch = (window.location.hash || '').match(/stage=(\d+)/);
  const rawStage = params.get('stage') || (hashStageMatch ? hashStageMatch[1] : '1');
  const initStage = Math.max(1, Math.min(E.LEVELS.length, parseInt(rawStage || '1', 10) || 1));
  loadStage(initStage - 1);
  if (params.get('demo') === '1') {
    suppressAutoWin = true;
    for (let i = 1; i <= 7; i++) doneMap[String(i)] = true;
    rebuildShelfTrophies();
    renderStampBar();
    if (initStage === 1) { dispatch('add_vinegar'); dispatch('add_vinegar'); dispatch('set_citric', 2); dispatch('set_soda', 2); dispatch('shake_bottle'); }
    if (initStage === 2) { dispatch('set_alkali', 2); dispatch('set_temp', 68); dispatch('stir'); dispatch('stir'); dispatch('stir'); }
    if (initStage === 3) { dispatch('set_oxygen', 5); dispatch('set_temp', 540); dispatch('fire_kiln'); }
    if (initStage === 4) { dispatch('set_temp', 85); for (let k = 0; k < 4; k++) dispatch('add_powder'); dispatch('cool_slow'); }
    if (initStage === 5) { dispatch('test_salt', 'Cu'); dispatch('load_slot', { index: 0, saltId: 'Cu' }); dispatch('load_slot', { index: 1, saltId: 'Sr' }); dispatch('load_slot', { index: 2, saltId: 'Na' }); dispatch('launch'); }
    if (initStage === 6) { dispatch('set_left', 'Cu'); dispatch('set_right', 'Zn'); dispatch('set_lemons', 2); }
    if (initStage === 7) { dispatch('select_bath', 'acid'); dispatch('dip'); dispatch('select_bath', 'cuso4'); dispatch('dip'); }
    winPlaque.classList.add('hidden');
    suppressAutoWin = false;
  }
  requestAnimationFrame(loop);
})();
