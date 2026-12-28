/**
 * 《巧手造物》V3 — 7 房间 3D 写实造物实验小屋 + 一号房旗舰微观打样主控
 * - 完整 7 间独立实验房通过中央红毯日光走廊相连，支持【小屋全景】鸟瞰点房与穿门丝滑移动！
 * - 一号房（变色汽水室）全套 V3 精雕实装：双 Pass 菲涅尔玻璃 + 弯月面涟漪扩散羽流 + 桌面焦散 +
 *   按住滴管滴液 + 药匙倒粉 + 糯米纸悬斗 + 3D 直接拖拽摇瓶 + 弹簧阻尼黄铜气压表 + 弹塞冷雾水珠。
 * - 二~七号房已全部就位在各自独立 3D 房间内（搭载本机 5060 Ti 混元 3D 模型），支持移动进房预览体验。
 */
(function () {
  'use strict';

  const E = window.WorkshopEngine;
  const A = window.WorkshopAudio;
  const S = window.CraftShaders;
  const H = window.CraftHouse;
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
  const btnOverview = document.getElementById('btn-house-overview');
  const overviewLbl = document.getElementById('overview-lbl');
  const orbitHint = document.querySelector('.orbit-hint');
  const dockEl = document.querySelector('.workbench-dock');

  let doneMap = {};
  try { doneMap = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (e) { doneMap = {}; }

  function saveDone(stageId) {
    doneMap[String(stageId)] = true;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(doneMap)); } catch (e) {}
    try {
      const doneCount = Object.keys(doneMap).filter(function (k) { return doneMap[k]; }).length;
      localStorage.setItem('daily_day02_progress', JSON.stringify({ done: doneCount, total: E.LEVELS.length }));
    } catch (e) {}
  }

  let stageIdx = 0;
  let state = E.createStageState(1);
  let winShownForStage = false;
  let suppressAutoWin = false;
  let inOverview = false;
  let clockT = 0;

  // ---- Three.js Renderer & Scene ----
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const DAY_BG = new THREE.Color(0xdfd4c2);
  const NIGHT_BG = new THREE.Color(0x0e152b);
  scene.background = DAY_BG.clone();
  scene.fog = new THREE.FogExp2(0xdfd4c2, 0.015);

  // Bright Sunlit Artisan Studio PMREM Environment Map (Crisp Glass & Satin Brass Reflections!)
  (function buildWarmStudioEnv() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0xd2c3ac);
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), new THREE.MeshBasicMaterial({ color: 0xfff9e8, side: THREE.DoubleSide }));
    p1.position.set(-6, 3.5, 2.5); p1.lookAt(0, 0, 0); envScene.add(p1);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), new THREE.MeshBasicMaterial({ color: 0xffe4b5, side: THREE.DoubleSide }));
    p2.position.set(6, 4, 3); p2.lookAt(0, 0, 0); envScene.add(p2);
    const p3 = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({ color: 0xdceeff, side: THREE.DoubleSide }));
    p3.position.set(0, 7, -4); p3.lookAt(0, 0, 0); envScene.add(p3);
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
  })();

  const camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.05, 45);
  const OrbitControlsCtor = window.OrbitControls || THREE.OrbitControls;
  const controls = new OrbitControlsCtor(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;

  // ---- Bright Morning Sunlit Workshop Lighting ----
  const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0xb89670, 1.38);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff0d2, 2.35);
  sunLight.position.set(-7.0, 6.2, 3.2);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 22;
  sunLight.shadow.camera.left = -5.8;
  sunLight.shadow.camera.right = 5.8;
  sunLight.shadow.camera.top = 5.2;
  sunLight.shadow.camera.bottom = -5.2;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0xffe8cc, 0.58);
  fillLight.position.set(5.5, 4.5, 4.0);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xd4e8ff, 0.45);
  rimLight.position.set(4.0, 5.0, -5.5);
  scene.add(rimLight);

  // ---- Shared Walnut & Brass PBR Materials ----
  const texLoader = new THREE.TextureLoader();
  function loadTex(url, isColor, rx, ry) {
    const t = texLoader.load(url);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx || 3, ry || 2);
    return t;
  }
  const walnutDiff = loadTex('assets/pbr/walnut_wood_diff.jpg', true, 3, 2);
  const walnutNor = loadTex('assets/pbr/walnut_wood_nor.jpg', false, 3, 2);
  const walnutRough = loadTex('assets/pbr/walnut_wood_rough.jpg', false, 3, 2);

  const sharedMats = {
    walnutDiff: walnutDiff,
    matWalnut: new THREE.MeshStandardMaterial({
      map: walnutDiff, normalMap: walnutNor, normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: walnutRough, roughness: 0.72, metalness: 0.05
    }),
    matBrass: new THREE.MeshStandardMaterial({ color: 0xd8a84e, metalness: 0.86, roughness: 0.26 }),
    matCopper: new THREE.MeshStandardMaterial({ color: 0xd97442, metalness: 0.88, roughness: 0.24 })
  };

  // ---- Build the 7-Room 3D Craft Lab House! ----
  const house = H.createHouse(scene, sharedMats);

  // Starry Night Sky over South-West Terrace (Room 5)
  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 200; i++) {
    starPos.push(-3.0 + (Math.random() - 0.5) * 9, 0.8 + Math.random() * 4.5, 4.2 + Math.random() * 4.5);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const starPts = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfef3c7, size: 0.045, transparent: true, opacity: 0.9 }));
  scene.add(starPts);

  // ---- Local Hunyuan3D-2.1 GLB Loader (for Rooms 2-6 hero props inside the house!) ----
  const GLTFLoaderCtor = window.GLTFLoader || THREE.GLTFLoader;
  const gltfLoader = new GLTFLoaderCtor();
  const glbCache = {};
  const glbSlots = {};
  const GLB_SPECS = {
    alcohol_lamp:    { path: 'assets/models/d02_alcohol_lamp.glb',    height: 0.20 },
    clay_kiln:       { path: 'assets/models/d02_clay_kiln.glb',       height: 0.42 },
    blue_crystal:    { path: 'assets/models/d02_blue_crystal.glb',    height: 0.22 },
    fresh_lemon:     { path: 'assets/models/d02_fresh_lemon.glb',     height: 0.14 },
    handmade_soap:   { path: 'assets/models/d02_handmade_soap.glb',   height: 0.09 },
    firework_mortar: { path: 'assets/models/d02_firework_mortar.glb', height: 0.30 }
  };

  function normalizeModel(rootObj, targetHeight) {
    const wrap = new THREE.Group();
    rootObj.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const box = new THREE.Box3().setFromObject(rootObj);
    const sz = new THREE.Vector3(), cen = new THREE.Vector3();
    box.getSize(sz); box.getCenter(cen);
    const sc = targetHeight / Math.max(0.001, sz.y);
    rootObj.scale.multiplyScalar(sc);
    rootObj.position.set(-cen.x * sc, -box.min.y * sc, -cen.z * sc);
    wrap.add(rootObj);
    return wrap;
  }

  function mountGlb(key, container, scaleMul, rotY) {
    if (!glbSlots[key]) glbSlots[key] = [];
    const slot = { container: container, scaleMul: scaleMul || 1, rotY: rotY || 0 };
    glbSlots[key].push(slot);
    if (glbCache[key]) applySlot(key, slot);
  }
  function applySlot(key, slot) {
    while (slot.container.children.length) slot.container.remove(slot.container.children[0]);
    const c = glbCache[key].clone(true);
    c.scale.setScalar(slot.scaleMul);
    c.rotation.y = slot.rotY;
    slot.container.add(c);
  }
  Object.keys(GLB_SPECS).forEach(function (k) {
    gltfLoader.load(GLB_SPECS[k].path, function (gltf) {
      glbCache[k] = normalizeModel(gltf.scene, GLB_SPECS[k].height);
      (glbSlots[k] || []).forEach(function (sl) { applySlot(k, sl); });
    }, undefined, function () {});
  });

  // ---- Build Room 1 (Full V3 Micro-Craft Flagship!) inside House Room 1 ----
  const room1 = window.Room1Soda.createRoom1(house.anchors[1].benchGroup, sharedMats, {
    onDropLanded: function (kind) {
      if (state.stageId !== 1) return state;
      dispatch(kind === 'vinegar' ? 'drop_vinegar' : 'drop_alkali');
      return state;
    },
    onShakeProgress: function (delta) {
      if (state.stageId !== 1) return;
      dispatch('shake_step', delta);
    }
  });

  // ---- Populate Stations 2-7 with rich artisan props inside the unified sunlit loft ----
  const roomRigs = {};
  (function populateOtherRooms() {
    const matOak = sharedMats.matOakTop || sharedMats.matWalnut;
    const matWood = sharedMats.matBeam || sharedMats.matWalnut;
    const matAmber = new THREE.MeshPhysicalMaterial({ color: 0x7c3e12, roughness: 0.14, transparent: true, opacity: 0.88, clearcoat: 0.9 });

    // Station 2: Soap Counter (Alcohol Lamp + Glass Cauldron + Handmade Soap + Oil Pitcher + Herb Jars)
    const b2 = house.anchors[2].benchGroup;
    const l2 = new THREE.Group(); l2.position.set(-0.22, 0, 0.04); b2.add(l2);
    mountGlb('alcohol_lamp', l2, 1.0, 0.2);
    const tripod2 = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 8, 22), sharedMats.matBrass);
    tripod2.rotation.x = Math.PI / 2; tripod2.position.set(-0.22, 0.23, 0.04); b2.add(tripod2);
    [0, 2.1, 4.2].forEach(function (a) {
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.23, 8), sharedMats.matBrass);
      lg.position.set(-0.22 + Math.cos(a) * 0.105, 0.115, 0.04 + Math.sin(a) * 0.105); b2.add(lg);
    });
    const pot2 = S.createFresnelGlassGroup([
      new THREE.Vector2(0.001, 0.002), new THREE.Vector2(0.125, 0.002), new THREE.Vector2(0.125, 0.155), new THREE.Vector2(0.135, 0.16)
    ], 28, 0xeef9ff, false);
    pot2.position.set(-0.22, 0.235, 0.04); b2.add(pot2);
    const potLiq2 = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.09, 24), new THREE.MeshStandardMaterial({ color: 0xe6bb58, roughness: 0.22 }));
    potLiq2.position.set(-0.22, 0.285, 0.04); b2.add(potLiq2);
    const tray2 = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.022, 0.20), matOak);
    tray2.position.set(0.34, 0.011, 0.08); tray2.castShadow = true; b2.add(tray2);
    const s2 = new THREE.Group(); s2.position.set(0.34, 0.022, 0.08); b2.add(s2);
    mountGlb('handmade_soap', s2, 0.90, -0.25);
    const oilJar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.16, 18), matAmber);
    oilJar2.position.set(-0.66, 0.08, -0.06); b2.add(oilJar2);
    roomRigs[2] = { potLiq: potLiq2, soap: s2 };

    // Station 3: Stone Hearth Charcoal Kiln + Stacked Birch Logs + Brass Charcoal Dish
    const b3 = house.anchors[3].benchGroup;
    const k3 = new THREE.Group(); k3.position.set(-0.12, 0, -0.02); b3.add(k3);
    mountGlb('clay_kiln', k3, 1.08, 0.12);
    // Birch firewood log stack next to kiln
    [[0.46, 0.032, -0.06], [0.54, 0.032, -0.06], [0.50, 0.082, -0.06]].forEach(function (lp) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0xb9966e, roughness: 0.9 }));
      log.rotation.x = Math.PI / 2; log.position.set(lp[0], lp[1], lp[2]); log.castShadow = true; b3.add(log);
    });
    const dish3 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.10, 0.024, 22), sharedMats.matBrass);
    dish3.position.set(0.45, 0.012, 0.22); b3.add(dish3);
    roomRigs[3] = { kiln: k3 };

    // Station 4: East Window Sapphire Crystal Bench
    const b4 = house.anchors[4].benchGroup;
    const l4 = new THREE.Group(); l4.position.set(0.02, 0, 0.04); b4.add(l4);
    mountGlb('alcohol_lamp', l4, 0.95, 0);
    const beaker4 = S.createFresnelGlassGroup([
      new THREE.Vector2(0.001, 0.002), new THREE.Vector2(0.13, 0.002), new THREE.Vector2(0.13, 0.21), new THREE.Vector2(0.14, 0.215)
    ], 28, 0xeef9ff, true);
    beaker4.position.set(0, 0.24, 0.04); b4.add(beaker4);
    const cry4 = new THREE.Group(); cry4.position.set(0, 0.26, 0.04); b4.add(cry4);
    mountGlb('blue_crystal', cry4, 0.88, 0.2);
    [-0.45, 0.45].forEach(function (jx, idx) {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.11, 16), new THREE.MeshStandardMaterial({ color: idx ? 0x1e6ef0 : 0x2a88f2, transparent: true, opacity: 0.72 }));
      jar.position.set(jx, 0.055, 0.10); b4.add(jar);
    });
    roomRigs[4] = { cry: cry4 };

    // Station 5: Starry Firework Balcony Counter
    const b5 = house.anchors[5].benchGroup;
    const l5 = new THREE.Group(); l5.position.set(-0.36, 0, 0.08); b5.add(l5);
    mountGlb('alcohol_lamp', l5, 1.0, 0.2);
    const m5 = new THREE.Group(); m5.position.set(0.36, 0, 0.04); b5.add(m5);
    mountGlb('firework_mortar', m5, 1.12, -0.25);
    [0xffbe24, 0x1ee882, 0xff2f4a, 0xc57bff].forEach(function (col, i) {
      const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.030, 0.09, 14), matAmber);
      sb.position.set(-0.14 + i * 0.09, 0.045, -0.14); b5.add(sb);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.015, 12), new THREE.MeshStandardMaterial({ color: col }));
      cap.position.set(-0.14 + i * 0.09, 0.098, -0.14); b5.add(cap);
    });
    roomRigs[5] = { mortar: m5 };

    // Station 6: Lemon Voltaic Corner
    const b6 = house.anchors[6].benchGroup;
    [-0.36, -0.12, 0.12].forEach(function (lx, idx) {
      const lm = new THREE.Group(); lm.position.set(lx, 0, 0.06); b6.add(lm);
      mountGlb('fresh_lemon', lm, 1.05, idx * 0.25);
    });
    const vm6 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.19, 0.11), matWood);
    vm6.position.set(0.46, 0.095, -0.02); vm6.castShadow = true; b6.add(vm6);
    const bulb6 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 12), new THREE.MeshPhysicalMaterial({ color: 0xfff3c8, transparent: true, opacity: 0.72, roughness: 0.1 }));
    bulb6.position.set(0.46, 0.24, -0.02); b6.add(bulb6);
    roomRigs[6] = {};

    // Station 7: Central Artisan Island — Copper Displacement Tank
    const b7 = house.anchors[7].benchGroup;
    const tank7 = S.createFresnelGlassGroup([
      new THREE.Vector2(0.001, 0.002), new THREE.Vector2(0.14, 0.002), new THREE.Vector2(0.14, 0.21), new THREE.Vector2(0.15, 0.215)
    ], 28, 0xdff5ff, true);
    tank7.position.set(0.05, 0, 0.02); b7.add(tank7);
    const liq7 = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0x1a6cf2, transparent: true, opacity: 0.64, depthWrite: false }));
    liq7.position.set(0.05, 0.075, 0.02); b7.add(liq7);
    const stand7 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.42, 14), sharedMats.matBrass);
    stand7.position.set(-0.22, 0.21, 0.02); b7.add(stand7);
    const arm7 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.28, 10), sharedMats.matBrass);
    arm7.rotation.z = Math.PI / 2; arm7.position.set(-0.08, 0.36, 0.02); b7.add(arm7);
    const nail7 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.003, 0.14, 10), sharedMats.matCopper);
    nail7.position.set(0.05, 0.18, 0.02); b7.add(nail7);
    const acidFlask7 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.14, 18), matAmber);
    acidFlask7.position.set(0.38, 0.07, 0.08); b7.add(acidFlask7);
    roomRigs[7] = { liq: liq7 };
  })();

  // ---- Smooth Multi-Room Walk-Through Camera Transition ----
  let camAnim = null; // { ptsPos, ptsTgt, t, dur }

  function getRoomCameraPose(roomId) {
    const a = house.anchors[roomId];
    const mobPull = (camera.aspect < 0.85) ? Math.min(1.65, 0.90 / Math.max(0.45, camera.aspect)) : 1.0;
    const offset = a.camPos.clone().sub(a.camTarget).multiplyScalar(mobPull);
    return { pos: a.camTarget.clone().add(offset), tgt: a.camTarget.clone() };
  }

  function travelToRoom(targetRoomId, instant) {
    const fromRoomId = state ? state.stageId : 1;
    const dst = getRoomCameraPose(targetRoomId);
    inOverview = false;
    overviewLbl.textContent = '全屋全景';
    btnOverview.classList.remove('active');
    dockEl.classList.remove('hidden');
    if (orbitHint) orbitHint.textContent = targetRoomId === 1
      ? '直接按住左滴瓶滴液 · 封塞后直接拖右瓶摇晃 · 空白处拖转视角'
      : '拖拽画面 360° 环视工坊 · 点右上【全屋全景】可一览 7 座实验台';

    // Night atmosphere ONLY inside Room 5 terrace
    const isNight = (targetRoomId === 5);
    starPts.visible = isNight;
    house.setOverviewCutaway(false);
    scene.background.copy(isNight ? NIGHT_BG : DAY_BG);
    scene.fog.color.copy(isNight ? NIGHT_BG : DAY_BG);
    sunLight.intensity = isNight ? 0.55 : 2.05;

    // Tune OrbitControls tightly to this room's workbench
    controls.minDistance = 0.65;
    controls.maxDistance = 2.35;
    controls.minPolarAngle = 0.20;
    controls.maxPolarAngle = Math.PI * 0.48;

    if (instant) {
      camAnim = null;
      camera.position.copy(dst.pos);
      controls.target.copy(dst.tgt);
      controls.update();
      return;
    }

    // Build smooth corridor walk-through spline!
    const curPos = camera.position.clone();
    const curTgt = controls.target.clone();
    const wpA = house.anchors[fromRoomId] ? house.anchors[fromRoomId].corridorWaypt.clone() : curPos.clone();
    const wpB = house.anchors[targetRoomId].corridorWaypt.clone();
    const midPos = curPos.clone().lerp(dst.pos, 0.5);
    midPos.y = Math.max(midPos.y, 1.35);

    const ptsPos = (fromRoomId !== targetRoomId && curPos.distanceTo(dst.pos) > 1.8)
      ? [curPos, wpA.clone().setY(1.15), wpB.clone().setY(1.15), dst.pos]
      : [curPos, midPos, dst.pos];
    const ptsTgt = [curTgt, curTgt.clone().lerp(dst.tgt, 0.5).setY(0.25), dst.tgt];

    camAnim = {
      curvePos: new THREE.CatmullRomCurve3(ptsPos),
      curveTgt: new THREE.CatmullRomCurve3(ptsTgt),
      t: 0,
      dur: fromRoomId === targetRoomId ? 0.75 : 1.35
    };
  }

  function enterHouseOverview(instant) {
    inOverview = true;
    overviewLbl.textContent = '回当前台';
    btnOverview.classList.add('active');
    dockEl.classList.add('hidden');
    winPlaque.classList.add('hidden');
    starPts.visible = false;
    house.setOverviewCutaway(true);
    scene.background.copy(DAY_BG);
    scene.fog.color.copy(DAY_BG);
    sunLight.intensity = 2.05;
    if (orbitHint) orbitHint.textContent = '全屋全景模式：直接点击任意实验台即可平滑走过去做实验！';

    controls.minDistance = 4.5;
    controls.maxDistance = 16.0;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.44;

    const mobMul = (camera.aspect < 0.85) ? 1.45 : 1.0;
    const dstPos = house.overviewCamPos.clone().multiplyScalar(mobMul);
    const dstTgt = house.overviewCamTarget.clone();

    if (instant) {
      camAnim = null;
      camera.position.copy(dstPos);
      controls.target.copy(dstTgt);
      controls.update();
      return;
    }
    camAnim = {
      curvePos: new THREE.CatmullRomCurve3([camera.position.clone(), dstPos]),
      curveTgt: new THREE.CatmullRomCurve3([controls.target.clone(), dstTgt]),
      t: 0,
      dur: 0.95
    };
  }

  // ---- Direct 3D Raycast Interaction (Drops / Powder Jars / Drag-to-Shake / Overview Room Click!) ----
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let activeDragMode = null; // 'hold_vinegar' | 'hold_alkali' | 'drag_bottle'
  let lastPointerX = 0;

  function setPointerNdc(ev) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  }

  canvas.addEventListener('pointerdown', function (ev) {
    if (camAnim) return;
    setPointerNdc(ev);
    raycaster.setFromCamera(pointer, camera);

    // 1. In House Overview: click any room to walk right into it!
    if (inOverview) {
      const hits = raycaster.intersectObjects(house.clickTargets, false);
      if (hits.length > 0 && hits[0].object.userData.pickRoomId) {
        const rid = hits[0].object.userData.pickRoomId;
        A.playEvent('slide');
        loadStage(rid - 1, false);
        return;
      }
      return;
    }

    // 2. In Room 1: direct 3D press-and-hold droppers, powder scoop jars, and drag-to-shake soda bottle!
    if (state.stageId === 1) {
      const hits = raycaster.intersectObjects(room1.interactiveMeshes, false);
      if (hits.length > 0) {
        const act = hits[0].object.userData.interact;
        if (act === 'hold_vinegar' || act === 'hold_alkali') {
          activeDragMode = act;
          controls.enabled = false;
          room1.startHoldDrop(act === 'hold_vinegar' ? 'vinegar' : 'alkali');
        } else if (act === 'scoop_citric') {
          dispatch('set_citric', Math.min(5, state.citric + 1));
          room1.playScoopAnim('citric');
        } else if (act === 'scoop_soda') {
          dispatch('set_soda', Math.min(5, state.soda + 1));
          room1.playScoopAnim('soda');
        } else if (act === 'drag_bottle') {
          if (!state.sealed) {
            dispatch('seal_cork');
          }
          activeDragMode = 'drag_bottle';
          lastPointerX = ev.clientX;
          controls.enabled = false;
        }
      }
    }
  });

  window.addEventListener('pointermove', function (ev) {
    if (activeDragMode === 'drag_bottle' && state.stageId === 1) {
      const dx = Math.abs(ev.clientX - lastPointerX);
      lastPointerX = ev.clientX;
      if (dx > 2) {
        room1.addShakeImpulse(Math.min(0.6, dx * 0.022));
        dispatch('shake_step', Math.min(0.18, dx * 0.0045));
      }
    }
  });

  window.addEventListener('pointerup', function () {
    if (activeDragMode) {
      if (activeDragMode === 'hold_vinegar' || activeDragMode === 'hold_alkali') {
        room1.stopHoldDrop();
      }
      activeDragMode = null;
      controls.enabled = true;
    }
  });

  // ---- UI Rendering & Stage Dispatch ----
  function renderStampBar() {
    stampBar.innerHTML = '';
    E.LEVELS.forEach(function (lvl, idx) {
      const rm = H.ROOMS[idx];
      const btn = document.createElement('button');
      const isDone = !!doneMap[String(lvl.id)];
      btn.className = 'stamp-chip' + (idx === stageIdx && !inOverview ? ' active' : '') + (isDone ? ' done' : '');
      btn.innerHTML = '<i class="dot"></i><span>' + rm.id + '·' + rm.short + (rm.v3Ready ? ' ★' : '') + '</span>';
      btn.addEventListener('click', function () { loadStage(idx, false); });
      stampBar.appendChild(btn);
    });
  }

  function renderGallery() {
    const doneCount = Object.keys(doneMap).filter(function (k) { return doneMap[k]; }).length;
    galProg.textContent = '已成器 ' + doneCount + ' / ' + E.LEVELS.length;
    galGrid.innerHTML = '';
    E.LEVELS.forEach(function (lvl, idx) {
      const rm = H.ROOMS[idx];
      const isDone = !!doneMap[String(lvl.id)];
      const card = document.createElement('button');
      card.className = 'gal-card' + (idx === stageIdx ? ' active' : '') + (isDone ? ' done' : '');
      card.innerHTML =
        '<div class="gc-top"><span>' + rm.name + '</span><span>' + (rm.v3Ready ? 'V3 精雕打样' : (isDone ? '已成器' : '小屋预展')) + '</span></div>' +
        '<div class="gc-title">' + lvl.title + ' · ' + lvl.trophyName + '</div>' +
        '<div class="gc-sub">' + lvl.goalShort + '</div>';
      card.addEventListener('click', function () {
        galleryOverlay.classList.add('hidden');
        loadStage(idx, false);
      });
      galGrid.appendChild(card);
    });
  }

  function dispatch(action, payload) {
    const res = E.applyAction(state, action, payload);
    state = res.state;
    res.events.forEach(function (ev) { A.playEvent(ev); });

    if (state.solved && !winShownForStage) {
      winShownForStage = true;
      saveDone(state.stageId);
      renderStampBar();
      if (!suppressAutoWin) setTimeout(showWinPlaque, 950);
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
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }
  function makeHoldBtn(label, cls, onDown, onUp) {
    const b = document.createElement('button');
    b.className = 'cbtn ' + (cls || '');
    b.innerHTML = label;
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); onDown(); });
    b.addEventListener('pointerup', onUp);
    b.addEventListener('pointerleave', onUp);
    b.addEventListener('pointercancel', onUp);
    return b;
  }
  function makeGroup(title) {
    const g = document.createElement('div');
    g.className = 'ctrl-group';
    if (title) {
      const sp = document.createElement('span');
      sp.className = 'ctrl-label'; sp.textContent = title; g.appendChild(sp);
    }
    return g;
  }

  function renderControls() {
    controlsGrid.innerHTML = '';

    if (state.stageId === 1) {
      const g1 = makeGroup('左瓶（无色试剂）');
      g1.appendChild(makeHoldBtn('<i class="swatch" style="background:rgba(242,248,255,0.88)"></i>滴白醋(酸)', '',
        function () { room1.startHoldDrop('vinegar'); },
        function () { room1.stopHoldDrop(); }
      ));
      g1.appendChild(makeHoldBtn('<i class="swatch" style="background:rgba(242,248,255,0.88)"></i>滴小苏打水(弱碱)', '',
        function () { room1.startHoldDrop('alkali'); },
        function () { room1.stopHoldDrop(); }
      ));
      g1.appendChild(makeBtn('换原汁', '', function () { dispatch('reset_beaker'); }));
      controlsGrid.appendChild(g1);

      const g2 = makeGroup('右瓶');
      const sc1 = document.createElement('span'); sc1.className = 'step-counter';
      sc1.appendChild(makeBtn('-', '', function () { dispatch('set_citric', state.citric - 1); }));
      const n1 = document.createElement('span'); n1.className = 'sc-num'; n1.textContent = '酸 ' + state.citric;
      sc1.appendChild(n1);
      sc1.appendChild(makeBtn('+', '', function () { dispatch('set_citric', state.citric + 1); room1.playScoopAnim('citric'); }));
      g2.appendChild(sc1);

      const sc2 = document.createElement('span'); sc2.className = 'step-counter';
      sc2.appendChild(makeBtn('-', '', function () { dispatch('set_soda', state.soda - 1); }));
      const n2 = document.createElement('span'); n2.className = 'sc-num'; n2.textContent = '碱 ' + state.soda;
      sc2.appendChild(n2);
      sc2.appendChild(makeBtn('+', '', function () { dispatch('set_soda', state.soda + 1); room1.playScoopAnim('soda'); }));
      g2.appendChild(sc2);

      if (!state.sealed) {
        g2.appendChild(makeBtn('① 旋紧木塞', 'primary', function () { dispatch('seal_cork'); }));
      } else {
        g2.appendChild(makeHoldBtn('② 按住摇匀 / 拖瓶摇', 'primary',
          function () { room1.setShakeHold(true); },
          function () { room1.setShakeHold(false); }
        ));
      }
      controlsGrid.appendChild(g2);
    } else {
      // Rooms 2-7 preview inside their own dedicated house rooms while awaiting V3 micro-craft polish
      const rm = H.ROOMS[stageIdx];
      const gInfo = makeGroup(rm.name + '（V3 逐台精雕排期中）');
      gInfo.appendChild(makeBtn('回到 1 号台体验 V3 流体打样', 'primary', function () { loadStage(0, false); }));
      gInfo.appendChild(makeBtn('打开全屋全景', '', function () { enterHouseOverview(false); }));
      controlsGrid.appendChild(gInfo);
    }
  }

  function renderTelemetry() {
    const lvl = E.LEVELS[stageIdx];
    const rm = H.ROOMS[stageIdx];
    goalPill.textContent = rm.name + ' · ' + lvl.goalShort;
    const pills = [];
    if (state.stageId === 1) {
      pills.push(['紫水 pH ' + state.ph.toFixed(1), state.sawAcid && state.sawBase ? 'good' : '']);
      pills.push(['酸红:' + (state.sawAcid ? '已测' : '未') + ' / 弱碱青蓝:' + (state.sawBase ? '已测' : '未'), state.sawAcid && state.sawBase ? 'good' : 'warn']);
      pills.push(['气压 ' + (state.livePressure || state.pressure || 0).toFixed(2) + ' atm', state.corkPopped ? 'good' : (state.foamOverflow ? 'danger' : '')]);
    } else {
      pills.push(['小屋实景已就位', 'good']);
      pills.push(['待你验收一号房后按同水准精雕', 'warn']);
    }
    meterPills.innerHTML = pills.map(function (p) { return '<span class="tele-metric ' + p[1] + '">' + p[0] + '</span>'; }).join('');
  }

  function updateUI() {
    const rm = H.ROOMS[stageIdx];
    chapLabel.textContent = (stageIdx + 1) + '/7 · ' + rm.short;
    feedbackBar.className = 'feedback-bar ' + (state.mood || 'info');
    feedbackText.textContent = state.stageId === 1
      ? state.feedback
      : ('当前位于工坊【' + rm.name + '】！先验完 1 号台《变色汽水》的 V3 精细流体打样，过关后立刻按同水准精雕全屋其余 6 座实验台！');
    renderTelemetry();
    renderControls();
  }

  function loadStage(idx, instant) {
    stageIdx = (idx + E.LEVELS.length) % E.LEVELS.length;
    state = E.createStageState(E.LEVELS[stageIdx].id);
    winShownForStage = false;
    winPlaque.classList.add('hidden');
    if (state.stageId === 1) room1.resetVisuals();
    travelToRoom(state.stageId, !!instant);
    renderStampBar();
    updateUI();
  }

  // ---- Resize & Main Loop ----
  function onResize() {
    const w = canvas.parentElement.clientWidth || window.innerWidth;
    const h = canvas.parentElement.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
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

    // Smooth corridor walk-through camera glide
    if (camAnim) {
      camAnim.t += dt;
      const raw = Math.min(1, camAnim.t / camAnim.dur);
      const u = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      camera.position.copy(camAnim.curvePos.getPoint(u));
      controls.target.copy(camAnim.curveTgt.getPoint(u));
      if (raw >= 1) camAnim = null;
    }

    // Update Room 1 flagship physics & fluids continuously
    room1.update(dt, state.stageId === 1 ? state : E.createStageState(1));
    if (house.updateAmbient) house.updateAmbient(clockT);

    // Gentle idle life in other rooms
    if (roomRigs[4] && roomRigs[4].cry) roomRigs[4].cry.rotation.y += dt * 0.35;

    controls.update();
    renderer.render(scene, camera);
  }

  // ---- Global Buttons ----
  document.getElementById('btn-back-portal').addEventListener('click', function () {
    const u = new URL(window.location.href);
    const parts = u.pathname.split('/');
    parts.pop(); parts.pop();
    u.pathname = parts.join('/') + '/index.html';
    window.location.href = u.toString();
  });
  document.getElementById('btn-prev').addEventListener('click', function () { loadStage(stageIdx - 1, false); });
  document.getElementById('btn-next-nav').addEventListener('click', function () { loadStage(stageIdx + 1, false); });
  btnOverview.addEventListener('click', function () {
    if (inOverview) travelToRoom(state.stageId, false);
    else enterHouseOverview(false);
  });
  document.getElementById('btn-open-gallery').addEventListener('click', function () {
    renderGallery(); galleryOverlay.classList.remove('hidden');
  });
  document.getElementById('btn-close-gallery').addEventListener('click', function () {
    galleryOverlay.classList.add('hidden');
  });
  galleryOverlay.addEventListener('click', function (e) { if (e.target === galleryOverlay) galleryOverlay.classList.add('hidden'); });
  document.getElementById('btn-hint').addEventListener('click', function () {
    const lvl = E.LEVELS[stageIdx];
    feedbackBar.className = 'feedback-bar good';
    feedbackText.textContent = '工艺提示：' + lvl.hint;
    A.playEvent('scoop');
  });
  document.getElementById('btn-reset').addEventListener('click', function () { loadStage(stageIdx, true); });
  document.getElementById('btn-mute').addEventListener('click', function () {
    const m = !A.isMuted(); A.setMuted(m); this.style.opacity = m ? '0.45' : '1';
  });
  document.getElementById('btn-win-close').addEventListener('click', function () { winPlaque.classList.add('hidden'); });
  document.getElementById('btn-win-replay').addEventListener('click', function () { loadStage(stageIdx, true); });
  btnWinNext.addEventListener('click', function () { loadStage(stageIdx + 1, false); });
  btnWinPortal.addEventListener('click', function () { document.getElementById('btn-back-portal').click(); });

  window.__WORKSHOP__ = {
    loadStage: loadStage,
    enterHouseOverview: enterHouseOverview,
    dispatch: dispatch,
    room1: room1,
    getState: function () { return state; }
  };

  // Boot!
  const params = new URLSearchParams(window.location.search);
  const initStage = Math.max(1, Math.min(E.LEVELS.length, parseInt(params.get('stage') || '1', 10) || 1));
  loadStage(initStage - 1, true);
  if (params.get('overview') === '1') {
    enterHouseOverview(true);
  } else if (params.get('demo') === '1' && initStage === 1) {
    suppressAutoWin = true;
    dispatch('add_vinegar'); dispatch('add_vinegar');
    dispatch('set_citric', 2); dispatch('set_soda', 2);
    dispatch('seal_cork'); dispatch('shake_bottle');
    room1.triggerDemoState();
    winPlaque.classList.add('hidden');
    suppressAutoWin = false;
  } else if (params.get('plume') === '1' && initStage === 1) {
    suppressAutoWin = true;
    room1.startHoldDrop('vinegar');
    dispatch('drop_vinegar');
    room1.triggerDemoState();
    suppressAutoWin = false;
  }
  requestAnimationFrame(loop);
})();
