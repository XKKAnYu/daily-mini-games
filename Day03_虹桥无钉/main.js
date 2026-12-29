/**
 * 《虹桥无钉》宋画青绿低模 3D 渲染与交互主控（「路线 2」纯低模硬边 + EdgesGeometry 折痕线 + 宋画四色 + 朱砂受力线）
 */
(function () {
  'use strict';

  const E = window.HongqiaoEngine;
  const A = window.HongqiaoAudio;
  const STORAGE_KEY = 'daily_day03_hongqiao_done';

  // ---- 宋画四色色板（宣纸米黄 / 青绿石青 / 赭石楠木 / 墨线朱砂） ----
  const PAL = {
    skyTop: 0xf4e8ce,
    fog: 0xeadec6,
    ink: 0x2b231d,
    mtnFar: 0x89ab9c,
    mtnMid: 0x4b7d6e,
    mtnNear: 0x355e54,
    ochreRock: 0xa47d54,
    grassMoss: 0x628b59,
    river: 0x45807d,
    stone: 0x918978,
    stoneDark: 0x6e675a,
    deck: 0xb9854e,
    timber: 0x8f592e,
    rope: 0xd9c292,
    cinnabar: 0xd43822,
    amber: 0xe69a32,
    jadeNode: 0x2c9c75,
    gold: 0xe8b548
  };

  // ---- DOM ----
  const canvas = document.getElementById('bridge-canvas');
  const chapLabel = document.getElementById('chap-label');
  const pillBudget = document.getElementById('pill-budget');
  const txtBudget = document.getElementById('txt-budget');
  const pillStress = document.getElementById('pill-stress');
  const txtStress = document.getElementById('txt-stress');
  const pillWind = document.getElementById('pill-wind');
  const txtWind = document.getElementById('txt-wind');
  const toastEl = document.getElementById('toast-msg');
  const btnMatDeck = document.getElementById('btn-mat-deck');
  const btnMatTimber = document.getElementById('btn-mat-timber');
  const btnMatRope = document.getElementById('btn-mat-rope');
  const btnErase = document.getElementById('btn-erase');
  const btnUndo = document.getElementById('btn-undo');
  const btnRun = document.getElementById('btn-run');
  const txtRun = document.getElementById('txt-run');
  const btnStress = document.getElementById('btn-stress');
  const winPlaque = document.getElementById('win-plaque');
  const winTitle = document.getElementById('win-title');
  const wsStress = document.getElementById('ws-stress');
  const wsCost = document.getElementById('ws-cost');
  const winWhy = document.getElementById('win-why');
  const winUse = document.getElementById('win-use');
  const btnWinNext = document.getElementById('btn-win-next');
  const btnWinPortal = document.getElementById('btn-win-portal');
  const galleryOverlay = document.getElementById('gallery-overlay');
  const galGrid = document.getElementById('gal-grid');
  const galProg = document.getElementById('gal-prog');

  // ---- 状态 ----
  let doneMap = {};
  try { doneMap = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (e) { doneMap = {}; }

  function saveDone(stageId) {
    doneMap[String(stageId)] = true;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(doneMap)); } catch (e) {}
    try {
      const clearedArr = Object.keys(doneMap).filter(function (k) { return doneMap[k]; }).map(Number).sort(function (a, b) { return a - b; });
      const raw = localStorage.getItem('DAILY_GAMES_PROGRESS_V1');
      const all = raw ? JSON.parse(raw) : {};
      all.day03 = { cleared: clearedArr, lastStage: Math.min(E.LEVELS.length, stageId + 1) };
      localStorage.setItem('DAILY_GAMES_PROGRESS_V1', JSON.stringify(all));
    } catch (e) {}
  }

  let stageIdx = 0;
  let stageData = null;
  let edges = [];
  let undoStack = [];
  let activeTool = 'timber'; // 'deck' | 'timber' | 'rope' | 'erase'
  let showStressLines = true;
  let simState = null;       // null = build mode, object = running/collapsed/won
  let selectedNodeId = null;
  let hoveredNodeId = null;
  let toastTimer = null;

  // ---- 1. Three.js 宋画青绿低模场景初始化 ----
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PAL.skyTop);
  scene.fog = new THREE.FogExp2(PAL.fog, 0.0155);

  // 宣纸青绿渐变天空穹顶（纯程序化 CanvasTexture，零外部依赖）
  (function buildSongSkyBackdrop() {
    const c = document.createElement('canvas'); c.width = 32; c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0.0, '#efe1c2');
    gr.addColorStop(0.42, '#f7edd6');
    gr.addColorStop(0.70, '#e3e4cf');
    gr.addColorStop(1.0, '#c8d8cc');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(68, 24, 16),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
    );
    scene.add(dome);
  })();

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.2, 140);
  camera.position.set(0.6, 4.4, 14.2);

  const OrbitCtor = window.OrbitControls || THREE.OrbitControls;
  const controls = new OrbitCtor(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.target.set(0, 0.35, 0);
  controls.minDistance = 7.5;
  controls.maxDistance = 26;
  controls.minPolarAngle = 0.45;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minAzimuthAngle = -Math.PI * 0.32;
  controls.maxAzimuthAngle = Math.PI * 0.32;
  controls.enablePan = false;

  // 宋画双色温自然光（暖杏金斜阳 + 青绿天光漫射）
  const hemiLight = new THREE.HemisphereLight(0xf6f0de, 0x62735f, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe6b3, 1.85);
  sunLight.position.set(14, 19, 12);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 55;
  sunLight.shadow.camera.left = -16;
  sunLight.shadow.camera.right = 16;
  sunLight.shadow.camera.top = 14;
  sunLight.shadow.camera.bottom = -12;
  sunLight.shadow.bias = -0.0006;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x88b8ac, 0.55);
  rimLight.position.set(-14, 9, -10);
  scene.add(rimLight);

  // ---- 2. 硬边低模 + EdgesGeometry 墨线折痕辅助工具 ----
  const inkLineMat = new THREE.LineBasicMaterial({ color: PAL.ink, transparent: true, opacity: 0.42 });
  const inkSubtleMat = new THREE.LineBasicMaterial({ color: PAL.ink, transparent: true, opacity: 0.22 });

  function makeFlatMat(hex, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color: hex,
      flatShading: true,
      roughness: 0.84,
      metalness: 0.04
    }, opts || {}));
  }

  function addInkMesh(parent, geo, mat, opts) {
    const o = opts || {};
    const m = new THREE.Mesh(geo, mat);
    if (o.pos) m.position.set(o.pos[0], o.pos[1], o.pos[2]);
    if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    if (o.scale) m.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    m.castShadow = o.castShadow !== false;
    m.receiveShadow = o.receiveShadow !== false;
    if (o.edge !== false) {
      const eGeo = new THREE.EdgesGeometry(geo, o.threshold || 24);
      const lines = new THREE.LineSegments(eGeo, o.subtleEdge ? inkSubtleMat : inkLineMat);
      m.add(lines);
    }
    parent.add(m);
    return m;
  }

  // ---- 3. 宋画青绿远山、碧江、竹筏（常驻山水长卷） ----
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // 3.1 碧江水波（可动态起伏的切面低模水面）
  const riverGeo = new THREE.PlaneGeometry(76, 48, 34, 22);
  riverGeo.rotateX(-Math.PI / 2);
  const riverBaseY = new Float32Array(riverGeo.attributes.position.count);
  for (let i = 0; i < riverBaseY.length; i++) {
    const vx = riverGeo.attributes.position.getX(i);
    const vz = riverGeo.attributes.position.getZ(i);
    riverBaseY[i] = Math.sin(vx * 0.42) * 0.06 + Math.cos(vz * 0.55) * 0.05;
    riverGeo.attributes.position.setY(i, riverBaseY[i]);
  }
  riverGeo.computeVertexNormals();
  const riverMesh = new THREE.Mesh(
    riverGeo,
    makeFlatMat(PAL.river, { roughness: 0.28, metalness: 0.12 })
  );
  riverMesh.position.set(0, -2.55, -2);
  riverMesh.receiveShadow = true;
  worldGroup.add(riverMesh);

  // 3.2 青绿叠嶂远山（多层错落宋画峰峦 + 羽化云霭，彻底告别生硬矩形云片！）
  (function buildSongMountains() {
    const mGroup = new THREE.Group();
    const layers = [
      { z: -30, color: PAL.mtnFar, peaks: [[-28, 10.5, 16], [-15, 13.5, 15], [-3, 9.8, 15], [9, 14.2, 16], [22, 11.2, 15], [33, 9.5, 14]] },
      { z: -20, color: PAL.mtnMid, peaks: [[-23, 8.2, 13], [-11, 9.6, 12], [1, 7.6, 12], [13, 10.2, 13], [26, 8.5, 12]] },
      { z: -11.5, color: PAL.mtnNear, peaks: [[-19, 6.0, 9.5], [-13.5, 4.4, 7.5], [14.5, 4.8, 8.0], [20, 6.6, 9.5]] }
    ];
    layers.forEach(function (ly, li) {
      const mat = makeFlatMat(ly.color, { roughness: 0.92 });
      ly.peaks.forEach(function (pk, pi) {
        const g = new THREE.ConeGeometry(pk[2] * 0.62, pk[1], 7 + (pi % 2));
        const pos = g.attributes.position;
        for (let k = 0; k < pos.count; k++) {
          const y = pos.getY(k);
          if (y < pk[1] * 0.35) {
            pos.setX(k, pos.getX(k) * (0.86 + ((k * 13 + pi * 5) % 5) * 0.08));
            pos.setZ(k, pos.getZ(k) * (0.88 + ((k * 7 + li * 3) % 4) * 0.07));
          }
        }
        g.computeVertexNormals();
        addInkMesh(mGroup, g, mat, {
          pos: [pk[0], -2.6 + pk[1] * 0.44, ly.z + (pi % 2) * 1.6],
          rot: [0, pi * 0.9 + li * 0.6, 0],
          castShadow: false,
          receiveShadow: false,
          subtleEdge: true,
          threshold: 30
        });
      });
    });

    // 柔边羽化宣纸山岚云霭贴图（零矩形硬边！）
    const mc = document.createElement('canvas'); mc.width = 256; mc.height = 96;
    const mg = mc.getContext('2d');
    const gr = mg.createRadialGradient(128, 48, 8, 128, 48, 118);
    gr.addColorStop(0.0, 'rgba(247, 239, 224, 0.62)');
    gr.addColorStop(0.55, 'rgba(247, 239, 224, 0.24)');
    gr.addColorStop(1.0, 'rgba(247, 239, 224, 0.0)');
    mg.fillStyle = gr; mg.fillRect(0, 0, 256, 96);
    const mistTex = new THREE.CanvasTexture(mc);
    mistTex.colorSpace = THREE.SRGBColorSpace;
    const mistMat = new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    [[-13, 1.9, -21, 22, 4.2], [11, 2.5, -23, 24, 4.6], [0, 1.1, -15, 20, 3.6]].forEach(function (ms) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(ms[3], ms[4]), mistMat);
      p.position.set(ms[0], ms[1], ms[2]);
      mGroup.add(p);
    });
    worldGroup.add(mGroup);
  })();

  // 3.3 江心慢行竹筏（2 艘动态穿梭于桥下净空区，直观演示为何不能江心打墩！）
  const rafts = [];
  (function buildBambooRafts() {
    const matBam = makeFlatMat(0xb59153, { roughness: 0.78 });
    const matCrate = makeFlatMat(0x8a5b32, { roughness: 0.82 });
    const matHat = makeFlatMat(0xd9be7a, { roughness: 0.72 });
    const matRobe = makeFlatMat(0x3a645a, { roughness: 0.85 });
    for (let r = 0; r < 2; r++) {
      const rg = new THREE.Group();
      for (let b = -2; b <= 2; b++) {
        addInkMesh(rg, new THREE.CylinderGeometry(0.065, 0.065, 1.85, 6), matBam, {
          pos: [b * 0.14, 0, 0], rot: [Math.PI / 2, 0, 0], castShadow: false, subtleEdge: true
        });
      }
      addInkMesh(rg, new THREE.BoxGeometry(0.45, 0.28, 0.48), matCrate, { pos: [0, 0.18, 0.18], castShadow: false });
      // 船夫斗笠剪影
      addInkMesh(rg, new THREE.CylinderGeometry(0.09, 0.14, 0.38, 6), matRobe, { pos: [0.06, 0.24, -0.45], castShadow: false });
      addInkMesh(rg, new THREE.ConeGeometry(0.24, 0.14, 7), matHat, { pos: [0.06, 0.49, -0.45], castShadow: false });
      rg.position.set(r === 0 ? -0.35 : 0.75, -2.44, r === 0 ? 5.5 : -6.5);
      worldGroup.add(rg);
      rafts.push({ grp: rg, speed: r === 0 ? -0.58 : 0.46, baseX: rg.position.x, phase: r * 3.1 });
    }
  })();

  // ---- 4. 随关卡动态生成的两岸石台、古松、古塔锚点与净空区 ----
  const stageEnvGroup = new THREE.Group();
  scene.add(stageEnvGroup);

  function buildPineTree(parent, x, y, z, s) {
    const tg = new THREE.Group();
    tg.position.set(x, y, z);
    tg.scale.setScalar(s || 1);
    const matTrunk = makeFlatMat(0x6c482b);
    const matPine1 = makeFlatMat(0x3a6a53);
    const matPine2 = makeFlatMat(0x4c8266);
    addInkMesh(tg, new THREE.CylinderGeometry(0.08, 0.16, 1.35, 6), matTrunk, { pos: [0, 0.65, 0], rot: [0, 0, 0.12] });
    addInkMesh(tg, new THREE.DodecahedronGeometry(0.62, 0), matPine1, { pos: [-0.25, 1.35, 0.08], scale: [1.3, 0.58, 1.1] });
    addInkMesh(tg, new THREE.DodecahedronGeometry(0.54, 0), matPine2, { pos: [0.32, 1.65, -0.06], scale: [1.25, 0.55, 1.05] });
    addInkMesh(tg, new THREE.DodecahedronGeometry(0.45, 0), matPine1, { pos: [0.05, 1.98, 0.04], scale: [1.15, 0.52, 1.0] });
    parent.add(tg);
  }

  function buildSongPagoda(parent, x, baseY, anchorX, anchorY) {
    const pg = new THREE.Group();
    pg.position.set(x, baseY, 0);
    const matStone = makeFlatMat(0x8c8473);
    const matRoof = makeFlatMat(0x455854);
    const matWood = makeFlatMat(0x7c4e29);
    const matGold = makeFlatMat(PAL.gold, { roughness: 0.35, metalness: 0.65 });

    // 石基台
    addInkMesh(pg, new THREE.CylinderGeometry(1.12, 1.28, 0.45, 8), matStone, { pos: [0, 0.22, 0] });
    const floors = 4;
    let curY = 0.45;
    for (let f = 0; f < floors; f++) {
      const r = 0.92 - f * 0.13;
      const h = 0.72 - f * 0.04;
      addInkMesh(pg, new THREE.CylinderGeometry(r * 0.94, r, h, 8), matStone, { pos: [0, curY + h * 0.5, 0] });
      addInkMesh(pg, new THREE.ConeGeometry(r * 1.42, 0.28, 8), matRoof, { pos: [0, curY + h + 0.10, 0] });
      curY += h + 0.18;
    }
    addInkMesh(pg, new THREE.BoxGeometry(0.36, 0.52, 0.12), matWood, { pos: [0, 0.72, 0.90] });
    addInkMesh(pg, new THREE.CylinderGeometry(0.04, 0.12, 0.65, 6), matGold, { pos: [0, curY + 0.32, 0] });

    // 精确落于物理锚点 (anchorX, anchorY) 的双侧黄铜悬索锚环与挑臂（严丝合缝零悬空！）
    const localAX = anchorX - x;
    const localAY = anchorY - baseY;
    const armLen = Math.max(0.2, Math.abs(localAX));
    addInkMesh(pg, new THREE.BoxGeometry(armLen, 0.12, 1.66), matWood, { pos: [localAX * 0.5, localAY, 0] });
    [-HALF_W, HALF_W].forEach(function (rz) {
      addInkMesh(pg, new THREE.TorusGeometry(0.14, 0.04, 6, 10), matGold, { pos: [localAX, localAY, rz], rot: [0, Math.PI / 2, 0] });
    });
    parent.add(pg);
  }

  function buildWinch(parent, x, y, z) {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const mW = makeFlatMat(0x88532a);
    const mR = makeFlatMat(PAL.rope);
    addInkMesh(wg, new THREE.BoxGeometry(0.66, 0.08, 0.52), mW, { pos: [0, 0.04, 0] });
    addInkMesh(wg, new THREE.BoxGeometry(0.08, 0.44, 0.08), mW, { pos: [-0.26, 0.26, 0] });
    addInkMesh(wg, new THREE.BoxGeometry(0.08, 0.44, 0.08), mW, { pos: [0.26, 0.26, 0] });
    addInkMesh(wg, new THREE.CylinderGeometry(0.14, 0.14, 0.44, 8), mR, { pos: [0, 0.34, 0], rot: [0, 0, Math.PI / 2] });
    parent.add(wg);
  }

  function rebuildStageEnvironment(sd) {
    while (stageEnvGroup.children.length > 0) stageEnvGroup.remove(stageEnvGroup.children[0]);
    const lvl = sd.level;
    const half = lvl.span / 2;

    const matStone = makeFlatMat(PAL.stone);
    const matStoneDark = makeFlatMat(PAL.stoneDark);
    const matRock = makeFlatMat(PAL.ochreRock);
    const matGrass = makeFlatMat(PAL.grassMoss);
    const matRoad = makeFlatMat(0xb8ab93);
    const matLog = makeFlatMat(0x8b572d);

    [-1, 1].forEach(function (side) {
      const bankX = side * (half + 4.2);
      const edgeX = side * half;
      // 河岸大崖体 + 青草台地
      addInkMesh(stageEnvGroup, new THREE.BoxGeometry(8.4, 2.7, 7.6), matRock, { pos: [bankX, -1.55, 0] });
      addInkMesh(stageEnvGroup, new THREE.BoxGeometry(8.6, 0.34, 7.8), matGrass, { pos: [bankX, -0.14, 0] });
      // 石板引道（与桥面 y=0 严丝合缝对接！）
      addInkMesh(stageEnvGroup, new THREE.BoxGeometry(8.4, 0.12, 1.95), matRoad, { pos: [bankX, -0.02, 0] });

      // 岸边石砌桥台与下部拱脚石座 + 崖壁切面岩块（打破平直方块感！）
      addInkMesh(stageEnvGroup, new THREE.BoxGeometry(0.95, 2.5, 2.35), matStone, { pos: [edgeX + side * 0.42, -1.25, 0] });
      addInkMesh(stageEnvGroup, new THREE.BoxGeometry(0.42, 0.42, 2.1), matStoneDark, { pos: [edgeX - side * 0.04, -1.65, 0] });
      addInkMesh(stageEnvGroup, new THREE.DodecahedronGeometry(0.85, 0), matStone, { pos: [edgeX + side * 0.95, -1.95, 3.6], scale: [1.3, 0.85, 1.0] });
      addInkMesh(stageEnvGroup, new THREE.DodecahedronGeometry(0.65, 0), matStoneDark, { pos: [edgeX + side * 2.4, -2.05, 3.9], scale: [1.5, 0.72, 0.9] });
      addInkMesh(stageEnvGroup, new THREE.DodecahedronGeometry(0.75, 0), matRock, { pos: [edgeX + side * 1.1, -1.85, -3.5], scale: [1.4, 0.9, 1.0] });

      // 岸边松树与备料圆木堆
      buildPineTree(stageEnvGroup, edgeX + side * 2.4, 0.02, -2.5, 1.05);
      buildPineTree(stageEnvGroup, edgeX + side * 4.5, 0.02, 2.2, 0.88);
      for (let k = 0; k < 3; k++) {
        addInkMesh(stageEnvGroup, new THREE.CylinderGeometry(0.08, 0.08, 1.25, 6), matLog, {
          pos: [edgeX + side * 1.65, 0.10 + (k === 2 ? 0.13 : 0), 1.65 + (k === 2 ? 0.08 : k * 0.17)],
          rot: [0, 0.18 * side, Math.PI / 2]
        });
      }
    });

    // 左岸古石塔 + 绞盘（第 4/5/6 关，锚环精确对接物理坐标 TL！）
    if (lvl.hasPagodaLeft) {
      const ta = sd.nodeMap['TL'];
      buildSongPagoda(stageEnvGroup, -half - 1.55, 0.02, ta ? ta.x : -half - 0.5, ta ? ta.y : 3.5);
      buildWinch(stageEnvGroup, -half - 0.95, 0.02, 1.55);
    }
    // 右岸石锚塔亭（第 5/6 关，锚环精确对接物理坐标 TR！）
    if (lvl.hasCliffRight) {
      const tr = sd.nodeMap['TR'];
      buildSongPagoda(stageEnvGroup, half + 1.55, 0.02, tr ? tr.x : half + 0.5, tr ? tr.y : 3.5);
    }

    // 江心通航净空提示框（有净空限制的关卡清晰绘出半透青玉界碑框）
    if (lvl.clearance) {
      const clr = lvl.clearance;
      const cw = clr.xMax - clr.xMin;
      const ch = clr.yMax - (-2.50);
      const cy = -2.50 + ch * 0.5;
      const boxGeo = new THREE.BoxGeometry(cw, ch, 2.0);
      const clrFill = new THREE.Mesh(
        boxGeo,
        new THREE.MeshBasicMaterial({ color: 0x3fa38d, transparent: true, opacity: 0.11, depthWrite: false })
      );
      clrFill.position.set((clr.xMin + clr.xMax) * 0.5, cy, 0);
      const clrEdge = new THREE.LineSegments(
        new THREE.EdgesGeometry(boxGeo),
        new THREE.LineBasicMaterial({ color: 0x1d7564, transparent: true, opacity: 0.55 })
      );
      clrFill.add(clrEdge);
      stageEnvGroup.add(clrFill);
    }

    // 调整相机适配当前跨度与竖屏手机 FOV
    applyCameraFraming(lvl.span);
  }

  function applyCameraFraming(span) {
    const w = canvas.parentElement.clientWidth || window.innerWidth;
    const h = canvas.parentElement.clientHeight || window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    const isPort = camera.aspect < 0.95;
    camera.fov = isPort ? Math.min(58, 36 * (1.02 / Math.max(0.46, camera.aspect))) : 36;
    const dist = (span <= 6 ? 12.6 : (span <= 8 ? 14.4 : (span <= 10 ? 16.4 : 18.6))) * (isPort ? 1.18 : 1.0);
    camera.position.set(0.4, 3.8 + span * 0.08, dist);
    controls.target.set(0, 0.35, 0);
    camera.updateProjectionMatrix();
    controls.update();
  }

  // ---- 5. 交互节点、3D 实体桥梁构件与朱砂受力线 ----
  const nodesGroup = new THREE.Group();
  const bridgeGroup = new THREE.Group();
  const fxGroup = new THREE.Group();
  scene.add(nodesGroup, bridgeGroup, fxGroup);

  const nodeMeshes = {};     // id -> { group, visual, hitMesh, basePos }
  let memberObjects = [];    // [{ edgeIdx, edge, grp, parts:[mesh], stressLine, stressMat }]
  let previewBeam = null;

  function rebuildNodes3D(sd) {
    while (nodesGroup.children.length > 0) nodesGroup.remove(nodesGroup.children[0]);
    for (const k in nodeMeshes) delete nodeMeshes[k];

    // 纤细精致的木榫/锚环点位（告别悬浮粗木棒感！未连线时轻巧半透，连上梁后实心锁紧！）
    const dotGeo = new THREE.SphereGeometry(0.115, 10, 8);
    const pinRingGeo = new THREE.TorusGeometry(0.17, 0.026, 6, 16);
    const hitGeo = new THREE.SphereGeometry(0.46, 10, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    sd.nodes.forEach(function (n) {
      const g = new THREE.Group();
      g.position.set(n.x, n.y, 0);
      const col = n.kind === 'tower' ? PAL.gold : (n.fixed ? 0x625c50 : 0xdec497);
      const mat = makeFlatMat(col, { roughness: 0.48, transparent: true, opacity: 0.92, emissive: 0x000000, emissiveIntensity: 0 });
      const vis = new THREE.Group();
      const sF = new THREE.Mesh(dotGeo, mat); sF.position.z = HALF_W;
      const sB = new THREE.Mesh(dotGeo, mat); sB.position.z = -HALF_W;
      const rF = new THREE.Mesh(pinRingGeo, mat); rF.position.z = HALF_W + 0.04;
      vis.add(sF, sB, rF);
      g.add(vis);

      const hit = new THREE.Mesh(hitGeo, hitMat);
      hit.userData.nodeId = n.id;
      g.add(hit);
      nodesGroup.add(g);

      nodeMeshes[n.id] = { grp: g, vis: vis, mat: mat, hit: hit, node: n };
    });

    const pGeo = new THREE.CylinderGeometry(0.055, 0.055, 1, 6);
    const pMat = new THREE.MeshBasicMaterial({ color: PAL.jadeNode, transparent: true, opacity: 0.78 });
    previewBeam = new THREE.Mesh(pGeo, pMat);
    previewBeam.visible = false;
    nodesGroup.add(previewBeam);
  }

  function updateNodeHighlights() {
    if (!stageData) return;
    const hideAll = !!simState;
    const usedSet = new Set();
    edges.forEach(function (e) { usedSet.add(e.a); usedSet.add(e.b); });
    Object.keys(nodeMeshes).forEach(function (id) {
      const item = nodeMeshes[id];
      item.grp.visible = !hideAll;
      if (hideAll) return;
      const n = item.node;
      const isUsed = usedSet.has(id);
      let col = n.kind === 'tower' ? PAL.gold : (n.fixed ? 0xd9a848 : (isUsed ? 0x9c6232 : 0x45807d));
      let em = 0x000000, emI = 0, sc = isUsed ? 1.0 : 0.88, op = isUsed ? 0.95 : 0.62;

      if (id === selectedNodeId) {
        col = PAL.cinnabar; em = PAL.cinnabar; emI = 0.6; sc = 1.28; op = 1.0;
      } else if (selectedNodeId && activeTool !== 'erase') {
        const chk = E.canConnect(stageData, selectedNodeId, id, activeTool, edges);
        if (chk.ok) {
          col = PAL.jadeNode; em = 0x228b67; emI = (id === hoveredNodeId ? 0.65 : 0.38);
          sc = (id === hoveredNodeId ? 1.24 : 1.10); op = 1.0;
        }
      } else if (id === hoveredNodeId && activeTool !== 'erase') {
        col = 0xf4c55c; em = 0xd69624; emI = 0.45; sc = 1.22; op = 1.0;
      }
      item.mat.color.setHex(col);
      item.mat.emissive.setHex(em);
      item.mat.emissiveIntensity = emI;
      item.mat.opacity = op;
      item.vis.scale.set(sc, sc, 1);
    });
  }

  // 把两坐标点 (ax, ay) -> (bx, by) 定位一根单位长度(沿 Y 轴) 的 3D 构件
  function orientUnitMesh(mesh, ax, ay, bx, by, z) {
    const dx = bx - ax, dy = by - ay;
    const len = Math.max(0.01, Math.hypot(dx, dy));
    mesh.position.set((ax + bx) * 0.5, (ay + by) * 0.5, z || 0);
    mesh.rotation.set(0, 0, Math.atan2(dy, dx) - Math.PI / 2);
    mesh.scale.set(1, len, 1);
  }

  const HALF_W = 0.78; // 桥梁半宽（前后双侧对称立体木构！）
  const unitBoxGeo = new THREE.BoxGeometry(0.14, 1, 0.14);
  const unitDeckGeo = new THREE.BoxGeometry(0.14, 1, 1.72);
  const unitRopeGeo = new THREE.CylinderGeometry(0.042, 0.042, 1, 6);
  const unitRailGeo = new THREE.BoxGeometry(0.06, 1, 0.06);
  const unitStressGeo = new THREE.BoxGeometry(0.075, 1, 0.075);

  function rebuildBridgeMeshes() {
    while (bridgeGroup.children.length > 0) bridgeGroup.remove(bridgeGroup.children[0]);
    memberObjects = [];
    if (!stageData) return;

    edges.forEach(function (e, idx) {
      const nA = stageData.nodeMap[e.a], nB = stageData.nodeMap[e.b];
      if (!nA || !nB) return;
      const g = new THREE.Group();
      const baseHex = e.mat === 'deck' ? PAL.deck : (e.mat === 'rope' ? PAL.rope : PAL.timber);
      const mat = makeFlatMat(baseHex, { roughness: e.mat === 'rope' ? 0.92 : 0.78 });
      const parts = [];

      if (e.mat === 'deck') {
        // 实心木桥面板 + 两侧宋式木护栏扶手
        const mainPlank = addInkMesh(g, unitDeckGeo, mat, {});
        mainPlank.userData.edgeIdx = idx;
        parts.push({ mesh: mainPlank, z: 0, yOff: -0.04 });

        const railMat = makeFlatMat(0x7c4b25);
        [-HALF_W - 0.02, HALF_W + 0.02].forEach(function (rz) {
          const rail = addInkMesh(g, unitRailGeo, railMat, { castShadow: false });
          rail.userData.edgeIdx = idx;
          parts.push({ mesh: rail, z: rz, yOff: 0.34 });
        });
      } else if (e.mat === 'rope') {
        // 前后双股粗麻悬索
        [-HALF_W, HALF_W].forEach(function (rz) {
          const rp = addInkMesh(g, unitRopeGeo, mat, { edge: false });
          rp.userData.edgeIdx = idx;
          parts.push({ mesh: rp, z: rz, yOff: 0 });
        });
      } else {
        // 前后双侧穿插杉木主梁 + 跨中横穿木栓
        [-HALF_W, HALF_W].forEach(function (rz) {
          const bm = addInkMesh(g, unitBoxGeo, mat, {});
          bm.userData.edgeIdx = idx;
          parts.push({ mesh: bm, z: rz, yOff: 0 });
        });
      }

      // 朱砂受力线高亮条（浮于前侧 z = +HALF_W + 0.12，实时随应力百分比亮起朱砂红！）
      const sMat = new THREE.MeshBasicMaterial({ color: PAL.cinnabar, transparent: true, opacity: 0.0 });
      const sBar = new THREE.Mesh(unitStressGeo, sMat);
      sBar.visible = false;
      g.add(sBar);

      bridgeGroup.add(g);
      const obj = { edgeIdx: idx, edge: e, grp: g, mat: mat, baseHex: baseHex, parts: parts, sBar: sBar, sMat: sMat, snapped: false };
      memberObjects.push(obj);
      positionMemberObj(obj, nA.x, nA.y, nB.x, nB.y);
    });
  }

  function positionMemberObj(obj, ax, ay, bx, by) {
    obj.parts.forEach(function (p) {
      orientUnitMesh(p.mesh, ax, ay + p.yOff, bx, by + p.yOff, p.z);
    });
    orientUnitMesh(obj.sBar, ax, ay, bx, by, HALF_W + 0.12);
  }

  // ---- 6. 满载西瓜木车（Hero Cart） ----
  const cartGroup = new THREE.Group();
  scene.add(cartGroup);
  const cartWheels = [];
  const cartMelons = [];

  (function buildWatermelonCart() {
    const mWood = makeFlatMat(0x8e5628);
    const mWheel = makeFlatMat(0x633a1b);
    const mIron = makeFlatMat(0x3a3632, { metalness: 0.55, roughness: 0.45 });
    const mMelon = makeFlatMat(0x2f7d46, { roughness: 0.52 });
    const mMelonDark = makeFlatMat(0x1f5630, { roughness: 0.55 });

    // 车厢底板与四面木栏
    addInkMesh(cartGroup, new THREE.BoxGeometry(1.38, 0.10, 0.96), mWood, { pos: [0, 0.34, 0] });
    addInkMesh(cartGroup, new THREE.BoxGeometry(1.38, 0.34, 0.08), mWood, { pos: [0, 0.54, 0.46] });
    addInkMesh(cartGroup, new THREE.BoxGeometry(1.38, 0.34, 0.08), mWood, { pos: [0, 0.54, -0.46] });
    addInkMesh(cartGroup, new THREE.BoxGeometry(0.08, 0.34, 0.96), mWood, { pos: [-0.66, 0.54, 0] });
    addInkMesh(cartGroup, new THREE.BoxGeometry(0.08, 0.34, 0.96), mWood, { pos: [0.66, 0.54, 0] });

    // 4 只带轮辐的大木车轮
    [[-0.48, 0.52], [0.48, 0.52], [-0.48, -0.52], [0.48, -0.52]].forEach(function (wp) {
      const wg = new THREE.Group();
      wg.position.set(wp[0], 0.28, wp[1]);
      const rim = new THREE.CylinderGeometry(0.28, 0.28, 0.09, 10);
      rim.rotateX(Math.PI / 2);
      addInkMesh(wg, rim, mWheel, {});
      addInkMesh(wg, new THREE.BoxGeometry(0.46, 0.05, 0.11), mIron, { castShadow: false });
      addInkMesh(wg, new THREE.BoxGeometry(0.05, 0.46, 0.11), mIron, { castShadow: false });
      cartGroup.add(wg);
      cartWheels.push(wg);
    });

    // 7 颗饱满大绿西瓜叠成金字塔！
    const melonPts = [
      [-0.34, 0.56, -0.18], [0.02, 0.56, -0.20], [0.36, 0.56, -0.15],
      [-0.24, 0.56, 0.20],  [0.18, 0.56, 0.18],
      [-0.12, 0.80, 0.00],  [0.20, 0.80, -0.02]
    ];
    melonPts.forEach(function (mp, i) {
      const mg = new THREE.Mesh(new THREE.DodecahedronGeometry(0.20, 1), i % 2 === 0 ? mMelon : mMelonDark);
      mg.scale.set(1.12, 0.94, 0.98);
      mg.position.set(mp[0], mp[1], mp[2]);
      mg.castShadow = true;
      mg.add(new THREE.LineSegments(new THREE.EdgesGeometry(mg.geometry, 32), inkSubtleMat));
      cartGroup.add(mg);
      cartMelons.push({ mesh: mg, basePos: new THREE.Vector3(mp[0], mp[1], mp[2]) });
    });
  })();

  function resetCartToStart() {
    const half = stageData ? stageData.level.span / 2 : 3;
    const heavyScale = (stageData && stageData.level.cartWeight >= 55) ? 1.14 : 1.0;
    cartGroup.scale.setScalar(heavyScale);
    cartGroup.position.set(-half - 1.35, 0.04, 0);
    cartGroup.rotation.set(0, 0, 0);
    cartMelons.forEach(function (cm) {
      cm.mesh.position.copy(cm.basePos);
      cm.mesh.rotation.set(0, 0, 0);
    });
  }

  // ---- 7. 粒子/碎片/水花/江风特效池（轻量零 GC） ----
  const particles = [];
  function spawnBurst(x, y, z, colorHex, count, speed) {
    const g = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    const m = makeFlatMat(colorHex);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(x, y, z);
      fxGroup.add(mesh);
      particles.push({
        mesh: mesh,
        vx: (Math.random() - 0.5) * speed,
        vy: Math.random() * speed * 0.85 + 0.8,
        vz: (Math.random() - 0.5) * speed * 0.6,
        life: 1.0 + Math.random() * 0.6,
        gravity: 9.2
      });
    }
  }

  // 江风流动丝带（第 5/6 关启用）
  const windLines = [];
  (function buildWindRibbons() {
    const wm = new THREE.MeshBasicMaterial({ color: 0xf7f2e4, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.055), wm);
      m.position.set(-8 + i * 3.2, -0.8 + (i % 3) * 1.15, 1.35 + (i % 2) * 0.5);
      m.visible = false;
      scene.add(m);
      windLines.push({ mesh: m, phase: i * 1.15, baseY: m.position.y });
    }
  })();

  // ---- 8. UI 刷新与辅助 ----
  function showToast(msg, kind, persist) {
    toastEl.textContent = msg;
    toastEl.className = 'toast-msg' + (kind ? (' ' + kind) : '');
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    if (!persist) {
      toastTimer = setTimeout(function () { toastEl.classList.add('hidden'); }, 3600);
    }
  }

  function updateTelemetryUI(stressRatio) {
    if (!stageData) return;
    const lvl = stageData.level;
    const cost = E.computeTotalCost(stageData.nodeMap, edges);
    txtBudget.textContent = '工料 ' + cost + ' / ' + lvl.budget + ' 贯';
    pillBudget.className = 'tele-pill' + (cost > lvl.budget ? ' danger' : (cost > lvl.budget * 0.88 ? ' warn' : ''));

    const pct = Math.round((stressRatio || 0) * 100);
    txtStress.textContent = '峰值受力 ' + pct + '%';
    pillStress.className = 'tele-pill' + (pct >= 95 ? ' danger' : (pct >= 68 ? ' warn' : ''));

    if (lvl.windAmp > 0) {
      pillWind.classList.remove('hidden');
      txtWind.textContent = '峡谷强风 · 抗掀考验';
    } else {
      pillWind.classList.add('hidden');
    }
  }

  function setTool(tool) {
    if (simState) stopSimulation();
    activeTool = tool;
    selectedNodeId = null;
    if (previewBeam) previewBeam.visible = false;
    [btnMatDeck, btnMatTimber, btnMatRope].forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-mat') === tool);
    });
    btnErase.classList.toggle('active', tool === 'erase');
    canvas.style.cursor = tool === 'erase' ? 'not-allowed' : 'crosshair';
    updateNodeHighlights();
  }

  function pushUndo() {
    undoStack.push(edges.map(function (e) { return { a: e.a, b: e.b, mat: e.mat }; }));
    if (undoStack.length > 40) undoStack.shift();
  }

  function addEdge(idA, idB, matId) {
    const chk = E.canConnect(stageData, idA, idB, matId, edges);
    if (!chk.ok) {
      A.playError();
      showToast(chk.reason, 'danger');
      return false;
    }
    pushUndo();
    edges.push({ a: idA, b: idB, mat: matId });
    A.playPlace(matId);
    rebuildBridgeMeshes();
    updateTelemetryUI(0);
    updateNodeHighlights();
    return true;
  }

  function removeEdge(edgeIdx) {
    if (edgeIdx < 0 || edgeIdx >= edges.length) return;
    pushUndo();
    edges.splice(edgeIdx, 1);
    A.playRemove();
    rebuildBridgeMeshes();
    updateTelemetryUI(0);
    updateNodeHighlights();
  }

  // ---- 9. 放车过桥仿真与实时朱砂受力演化 ----
  function startSimulation() {
    if (simState) { stopSimulation(); return; }
    selectedNodeId = null;
    if (previewBeam) previewBeam.visible = false;
    winPlaque.classList.add('hidden');

    const result = E.simulateFullCrossing(stageData.level.id, edges);
    if (result.failStep === -1 && !result.passed) {
      A.playError();
      showToast(result.reason, 'danger', true);
      updateTelemetryUI(0);
      return;
    }

    simState = {
      result: result,
      elapsed: 0,
      duration: 4.4,
      phase: 'crossing', // 'crossing' | 'collapsed' | 'won'
      collapseT: 0,
      lastTickS: -1
    };
    btnRun.classList.add('running');
    txtRun.textContent = '停止改桥';
    updateNodeHighlights();
    showToast('西瓜车上桥试压！观察朱砂受力线与桥体形变…', '', false);
  }

  function stopSimulation() {
    simState = null;
    btnRun.classList.remove('running');
    txtRun.textContent = '放车过桥';
    // 复原桥梁几何与颜色
    rebuildBridgeMeshes();
    resetCartToStart();
    updateTelemetryUI(0);
    updateNodeHighlights();
  }

  function sampleDeckHeight(dispMap, x) {
    const half = stageData.level.span / 2;
    const cols = Math.round(stageData.level.span / 2);
    if (x <= -half || x >= half) return 0;
    const local = (x + half) / 2.0;
    const seg = Math.max(0, Math.min(cols - 1, Math.floor(local)));
    const frac = Math.max(0, Math.min(1, local - seg));
    const dL = dispMap['D' + seg] ? dispMap['D' + seg].dy : 0;
    const dR = dispMap['D' + (seg + 1)] ? dispMap['D' + (seg + 1)].dy : 0;
    return (dL * (1 - frac) + dR * frac) * 1.45;
  }

  const tmpColBase = new THREE.Color();
  const tmpColAmber = new THREE.Color(PAL.amber);
  const tmpColRed = new THREE.Color(PAL.cinnabar);

  function tickSimulation(dt) {
    if (!simState || !stageData) return;
    const res = simState.result;
    const frames = res.frames;
    if (!frames || frames.length === 0) return;

    if (simState.phase === 'crossing') {
      simState.elapsed += dt;
      const maxProgress = res.passed ? 1.0 : Math.max(0.04, res.failT);
      const prog = Math.min(maxProgress, simState.elapsed / simState.duration);
      const fFloat = (prog / maxProgress) * (frames.length - 1);
      const f0 = Math.min(frames.length - 1, Math.floor(fFloat));
      const f1 = Math.min(frames.length - 1, f0 + 1);
      const alpha = fFloat - f0;
      const fr0 = frames[f0], fr1 = frames[f1];

      // 1) 插值节点弹性位移 (dx, dy)
      const dispMap = {};
      fr0.res.displacements.forEach(function (d0, idx) {
        const d1 = fr1.res.displacements[idx] || d0;
        dispMap[d0.id] = {
          dx: (d0.dx + (d1.dx - d0.dx) * alpha) * 1.45,
          dy: (d0.dy + (d1.dy - d0.dy) * alpha) * 1.45
        };
      });

      // 2) 更新每根 3D 构件实时形变 + 朱砂受力变色 + 受力线
      const mfMap0 = {}, mfMap1 = {};
      fr0.res.memberForces.forEach(function (m) { mfMap0[m.edgeIdx] = m; });
      fr1.res.memberForces.forEach(function (m) { mfMap1[m.edgeIdx] = m; });

      let curMaxStress = 0;
      memberObjects.forEach(function (obj) {
        const nA = stageData.nodeMap[obj.edge.a], nB = stageData.nodeMap[obj.edge.b];
        if (!nA || !nB) return;
        const dA = dispMap[nA.id] || { dx: 0, dy: 0 };
        const dB = dispMap[nB.id] || { dx: 0, dy: 0 };
        positionMemberObj(obj, nA.x + dA.dx, nA.y + dA.dy, nB.x + dB.dx, nB.y + dB.dy);

        const m0 = mfMap0[obj.edgeIdx], m1 = mfMap1[obj.edgeIdx];
        const ratio = m0 ? (m0.ratio + ((m1 ? m1.ratio : m0.ratio) - m0.ratio) * alpha) : 0;
        if (ratio > curMaxStress) curMaxStress = ratio;

        tmpColBase.setHex(obj.baseHex);
        if (showStressLines && ratio > 0.18) {
          const tCol = Math.min(1, (ratio - 0.18) / 0.78);
          if (tCol < 0.5) tmpColBase.lerp(tmpColAmber, tCol * 2);
          else tmpColBase.copy(tmpColAmber).lerp(tmpColRed, (tCol - 0.5) * 2);
          obj.sBar.visible = ratio > 0.30;
          obj.sMat.opacity = Math.min(0.92, (ratio - 0.25) * 1.15);
          obj.sMat.color.setHex(ratio > 0.65 ? PAL.cinnabar : PAL.amber);
        } else {
          obj.sBar.visible = false;
        }
        obj.mat.color.copy(tmpColBase);
      });

      // 3) 驱动满载西瓜车沿变形后的桥面平滑驶过
      const cartX = fr0.cartX + (fr1.cartX - fr0.cartX) * alpha;
      const yL = sampleDeckHeight(dispMap, cartX - 0.48);
      const yR = sampleDeckHeight(dispMap, cartX + 0.48);
      cartGroup.position.set(cartX, (yL + yR) * 0.5 + 0.04, 0);
      cartGroup.rotation.z = Math.atan2(yR - yL, 0.96);
      cartWheels.forEach(function (w) { w.rotation.z -= dt * 7.2; });

      const stepAudio = Math.floor(simState.elapsed * 5);
      if (stepAudio !== simState.lastTickS) {
        simState.lastTickS = stepAudio;
        A.playCartTick();
      }
      updateTelemetryUI(curMaxStress);

      // 4) 抵达终点或触碰断裂帧！
      if (prog >= maxProgress - 1e-4) {
        if (res.passed) {
          simState.phase = 'won';
          A.playWinChime();
          const half = stageData.level.span / 2;
          spawnBurst(half + 1.0, 1.2, 0, PAL.gold, 26, 5.2);
          spawnBurst(half + 1.0, 1.4, 0, PAL.cinnabar, 18, 4.8);
          saveDone(stageData.level.id);
          openWinPlaque(res);
        } else {
          simState.phase = 'collapsed';
          simState.collapseT = 0;
          A.playSnapAndSplash();
          // 崩断最危险那根杆件并飞溅木屑
          if (res.worstMember) {
            const bad = memberObjects.find(function (o) { return o.edgeIdx === res.worstMember.edgeIdx; });
            if (bad) {
              bad.grp.visible = false;
              const nA = stageData.nodeMap[bad.edge.a], nB = stageData.nodeMap[bad.edge.b];
              if (nA && nB) spawnBurst((nA.x + nB.x) * 0.5, (nA.y + nB.y) * 0.5, 0, PAL.cinnabar, 22, 4.5);
            }
          }
          updateTelemetryUI(res.maxStress);
          if (window.FoilTarot) {
            const pct = Math.max(100, Math.round((res.maxStress || 1.2) * 100));
            const slap = (res.reason && res.reason.indexOf('风') >= 0)
              ? '风掀失稳 · 加刚性木撑！'
              : ('拉断 ' + pct + '% · 加斜撑起拱！');
            window.FoilTarot.showSlap(slap, 'danger');
          }
          showToast('桥体承压崩断：' + res.reason, 'danger', true);
        }
      }
    } else if (simState.phase === 'collapsed') {
      simState.collapseT += dt;
      // 西瓜车倾斜滑坠入碧江，西瓜滚落溅起水花！
      if (cartGroup.position.y > -2.35) {
        cartGroup.position.y -= dt * (1.8 + simState.collapseT * 5.2);
        cartGroup.rotation.z -= dt * 1.45;
      } else if (!simState.splashed) {
        simState.splashed = true;
        spawnBurst(cartGroup.position.x, -2.4, 0, 0xf2f7f5, 24, 3.8);
      }
      cartMelons.forEach(function (cm, i) {
        cm.mesh.position.x += (i - 3) * dt * 0.45;
        cm.mesh.position.y += (1.1 - simState.collapseT * 3.5) * dt;
        cm.mesh.rotation.x += dt * 3.0;
      });
    } else if (simState.phase === 'won') {
      const half = stageData.level.span / 2;
      if (cartGroup.position.x < half + 2.2) {
        cartGroup.position.x += dt * 2.2;
        cartGroup.position.y = THREE.MathUtils.lerp(cartGroup.position.y, 0.04, dt * 6);
        cartGroup.rotation.z = THREE.MathUtils.lerp(cartGroup.rotation.z, 0, dt * 6);
        cartWheels.forEach(function (w) { w.rotation.z -= dt * 6.5; });
      }
    }
  }

  function openWinPlaque(res) {
    const lvl = stageData.level;
    const isLast = stageIdx >= E.LEVELS.length - 1;
    if (window.FoilTarot) {
      winPlaque.classList.add('hidden');
      window.FoilTarot.showWinDrop({
        gameId: 'day03',
        stageId: lvl.id,
        subtitle: '第' + lvl.roman + '卷 · 峰值受力 ' + Math.round(res.maxStress * 100) + '% · 工料 ' + res.cost + '/' + res.budget + ' 贯',
        isLast: isLast,
        replayLabel: '继续改良',
        nextLabel: '下一卷 →',
        portalLabel: '六卷圆满 · 回展馆 →',
        onReplay: function () { stopSimulation(); },
        onNext: function () { A.playClick(); loadStage(stageIdx + 1); },
        onPortal: function () { document.getElementById('btn-back-portal').click(); }
      });
      return;
    }
    winTitle.textContent = lvl.roman + ' · ' + lvl.name;
    wsStress.textContent = '峰值受力 ' + Math.round(res.maxStress * 100) + '%';
    wsCost.textContent = '耗费工料 ' + res.cost + ' / ' + res.budget + ' 贯';
    winWhy.innerHTML = '<strong>【结构原理】</strong>' + lvl.why;
    winUse.innerHTML = '<strong>【古今应用】</strong>' + lvl.use;
    btnWinNext.classList.toggle('hidden', isLast);
    btnWinPortal.classList.toggle('hidden', !isLast);
    winPlaque.classList.remove('hidden');
  }

  // ---- 10. 射线拾取：极简点选连线 + 拖拽连线 + 右键拆除 ----
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const buildPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const planeHit = new THREE.Vector3();
  let dragBuildFrom = null;

  function setPointerFromEvent(ev) {
    const r = canvas.getBoundingClientRect();
    pointerNDC.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    pointerNDC.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
  }

  function pickNode(ev) {
    setPointerFromEvent(ev);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(Object.values(nodeMeshes).map(function (it) { return it.hit; }), false);
    return hits.length > 0 ? hits[0].object.userData.nodeId : null;
  }

  function pickEdgeIdx(ev) {
    setPointerFromEvent(ev);
    raycaster.setFromCamera(pointerNDC, camera);
    const allMeshes = [];
    memberObjects.forEach(function (o) { o.parts.forEach(function (p) { allMeshes.push(p.mesh); }); });
    const hits = raycaster.intersectObjects(allMeshes, false);
    return hits.length > 0 ? hits[0].object.userData.edgeIdx : -1;
  }

  function updatePreviewBeam(fromId, ev, snapToId) {
    if (!previewBeam || !fromId || activeTool === 'erase' || simState) {
      if (previewBeam) previewBeam.visible = false;
      return;
    }
    const nA = stageData.nodeMap[fromId];
    if (!nA) return;
    let bx = nA.x, by = nA.y;
    let valid = true;
    if (snapToId && snapToId !== fromId && stageData.nodeMap[snapToId]) {
      bx = stageData.nodeMap[snapToId].x;
      by = stageData.nodeMap[snapToId].y;
      valid = E.canConnect(stageData, fromId, snapToId, activeTool, edges).ok;
    } else if (ev) {
      setPointerFromEvent(ev);
      raycaster.setFromCamera(pointerNDC, camera);
      if (raycaster.ray.intersectPlane(buildPlane, planeHit)) {
        bx = planeHit.x; by = planeHit.y;
        const m = E.MATERIALS[activeTool];
        valid = m && Math.hypot(bx - nA.x, by - nA.y) <= m.maxLen;
      }
    }
    if (Math.hypot(bx - nA.x, by - nA.y) < 0.15) {
      previewBeam.visible = false;
      return;
    }
    previewBeam.visible = true;
    previewBeam.material.color.setHex(valid ? PAL.jadeNode : PAL.cinnabar);
    orientUnitMesh(previewBeam, nA.x, nA.y, bx, by, HALF_W + 0.06);
  }

  canvas.addEventListener('contextmenu', function (ev) {
    ev.preventDefault();
    if (simState) return;
    const eIdx = pickEdgeIdx(ev);
    if (eIdx >= 0) removeEdge(eIdx);
  });

  canvas.addEventListener('pointerdown', function (ev) {
    if (ev.button === 2 || simState) return;
    if (activeTool === 'erase') {
      const eIdx = pickEdgeIdx(ev);
      if (eIdx >= 0) removeEdge(eIdx);
      return;
    }
    const nid = pickNode(ev);
    if (nid) {
      controls.enabled = false;
      if (selectedNodeId && selectedNodeId !== nid) {
        const ok = addEdge(selectedNodeId, nid, activeTool);
        selectedNodeId = ok ? nid : null;
        dragBuildFrom = null;
        if (previewBeam) previewBeam.visible = false;
        updateNodeHighlights();
      } else {
        selectedNodeId = nid;
        dragBuildFrom = nid;
        A.playClick();
        updateNodeHighlights();
      }
    } else {
      selectedNodeId = null;
      dragBuildFrom = null;
      if (previewBeam) previewBeam.visible = false;
      updateNodeHighlights();
    }
  });

  canvas.addEventListener('pointermove', function (ev) {
    if (simState) return;
    const nid = pickNode(ev);
    if (nid !== hoveredNodeId) {
      hoveredNodeId = nid;
      updateNodeHighlights();
    }
    if (selectedNodeId && activeTool !== 'erase') {
      updatePreviewBeam(selectedNodeId, ev, nid);
    }
  });

  window.addEventListener('pointerup', function (ev) {
    controls.enabled = true;
    if (dragBuildFrom && !simState) {
      const nid = pickNode(ev);
      if (nid && nid !== dragBuildFrom) {
        addEdge(dragBuildFrom, nid, activeTool);
        selectedNodeId = null;
        if (previewBeam) previewBeam.visible = false;
        updateNodeHighlights();
      }
      dragBuildFrom = null;
    }
  });

  // ---- 11. 载入关卡 & 图录弹窗 ----
  function loadStage(idx) {
    if (simState) stopSimulation();
    stageIdx = ((idx % E.LEVELS.length) + E.LEVELS.length) % E.LEVELS.length;
    const lvl = E.LEVELS[stageIdx];
    stageData = E.getStageData(lvl.id);
    edges = lvl.presetEdges.map(function (e) { return { a: e.a, b: e.b, mat: e.mat }; });
    undoStack = [];
    selectedNodeId = null;
    hoveredNodeId = null;
    winPlaque.classList.add('hidden');
    galleryOverlay.classList.add('hidden');
    if (window.FoilTarot) window.FoilTarot.hideWinDrop();

    chapLabel.textContent = lvl.id + '/' + E.LEVELS.length + ' · ' + lvl.name;
    btnMatRope.classList.toggle('locked', lvl.allowedMats.indexOf('rope') < 0);
    if (activeTool === 'rope' && lvl.allowedMats.indexOf('rope') < 0) setTool('timber');
    else setTool(lvl.allowedMats.indexOf('rope') >= 0 ? 'rope' : 'timber');

    rebuildStageEnvironment(stageData);
    rebuildNodes3D(stageData);
    rebuildBridgeMeshes();
    resetCartToStart();
    updateTelemetryUI(0);
    updateNodeHighlights();
    showToast('第 ' + lvl.id + ' 卷 · ' + lvl.subtitle + ' — 点选或拖拽木榫节点搭桥！', '', false);
  }

  function renderGallery() {
    const doneCount = Object.keys(doneMap).filter(function (k) { return doneMap[k]; }).length;
    galProg.textContent = '已落成 ' + doneCount + ' / ' + E.LEVELS.length + ' 卷';
    galGrid.innerHTML = '';
    E.LEVELS.forEach(function (lvl, idx) {
      const isDone = !!doneMap[String(lvl.id)];
      const card = document.createElement('button');
      card.className = 'gal-card' + (idx === stageIdx ? ' active' : '') + (isDone ? ' done' : '');
      card.innerHTML =
        '<div class="gc-top"><span>第 ' + lvl.roman + ' 卷 · 跨度 ' + lvl.span + 'm</span>' + (isDone ? '<span class="gc-done">已落成</span>' : '<span>限 ' + lvl.budget + ' 贯</span>') + '</div>' +
        '<div class="gc-title">' + lvl.name + '</div>' +
        '<div class="gc-sub">' + lvl.subtitle + '</div>';
      card.onclick = function () { A.playClick(); loadStage(idx); };
      galGrid.appendChild(card);
    });
  }

  // ---- 12. 全部按钮绑定 ----
  [btnMatDeck, btnMatTimber, btnMatRope].forEach(function (b) {
    b.addEventListener('click', function () {
      A.playClick();
      setTool(b.getAttribute('data-mat'));
    });
  });
  btnErase.addEventListener('click', function () { A.playClick(); setTool('erase'); });
  btnUndo.addEventListener('click', function () {
    if (simState) stopSimulation();
    if (undoStack.length === 0) return;
    edges = undoStack.pop();
    A.playRemove();
    rebuildBridgeMeshes();
    updateTelemetryUI(0);
    updateNodeHighlights();
  });
  btnRun.addEventListener('click', startSimulation);

  btnStress.addEventListener('click', function () {
    showStressLines = !showStressLines;
    btnStress.classList.toggle('active', showStressLines);
    A.playClick();
  });
  document.getElementById('btn-hint').addEventListener('click', function () {
    A.playClick();
    showToast('构桥提点：' + stageData.level.hint, 'good', true);
  });
  document.getElementById('btn-blueprint').addEventListener('click', function () {
    if (simState) stopSimulation();
    pushUndo();
    edges = stageData.level.refSolution.map(function (e) { return { a: e.a, b: e.b, mat: e.mat }; });
    A.playPlace('timber');
    rebuildBridgeMeshes();
    updateTelemetryUI(0);
    updateNodeHighlights();
    showToast('已载入参考虹桥构造，点击「放车过桥」观察受力分布，也可自行拆改优化！', 'good', false);
  });
  document.getElementById('btn-reset').addEventListener('click', function () { A.playRemove(); loadStage(stageIdx); });
  document.getElementById('btn-mute').addEventListener('click', function () {
    const m = !A.isMuted();
    A.setMuted(m);
    this.style.opacity = m ? '0.45' : '1';
  });

  document.getElementById('btn-prev').addEventListener('click', function () { A.playClick(); loadStage(stageIdx - 1); });
  document.getElementById('btn-next').addEventListener('click', function () { A.playClick(); loadStage(stageIdx + 1); });
  document.getElementById('btn-open-gallery').addEventListener('click', function () { A.playClick(); renderGallery(); galleryOverlay.classList.remove('hidden'); });
  document.getElementById('btn-close-gallery').addEventListener('click', function () { galleryOverlay.classList.add('hidden'); });
  galleryOverlay.addEventListener('click', function (e) { if (e.target === galleryOverlay) galleryOverlay.classList.add('hidden'); });

  document.getElementById('btn-win-close').addEventListener('click', function () { winPlaque.classList.add('hidden'); });
  document.getElementById('btn-win-replay').addEventListener('click', function () { winPlaque.classList.add('hidden'); stopSimulation(); });
  btnWinNext.addEventListener('click', function () { A.playClick(); loadStage(stageIdx + 1); });
  document.getElementById('btn-back-portal').addEventListener('click', function () {
    const u = new URL(window.location.href);
    const parts = u.pathname.split('/');
    parts.pop(); parts.pop();
    u.pathname = parts.join('/') + '/index.html';
    window.location.href = u.toString();
  });
  btnWinPortal.addEventListener('click', function () { document.getElementById('btn-back-portal').click(); });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'r' || e.key === 'R') loadStage(stageIdx);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') btnUndo.click();
    if (e.key === ' ') { e.preventDefault(); startSimulation(); }
  });

  // ---- 13. 自适应尺寸与 60fps 宋画主渲染循环 ----
  function onResize() {
    const w = canvas.parentElement.clientWidth || window.innerWidth;
    const h = canvas.parentElement.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    if (stageData) applyCameraFraming(stageData.level.span);
  }
  window.addEventListener('resize', onResize);

  let clockT = 0;
  let lastTs = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    clockT += dt;

    // 碧江水波轻荡
    const rPos = riverGeo.attributes.position;
    for (let i = 0; i < riverBaseY.length; i++) {
      rPos.setY(i, riverBaseY[i] + Math.sin(clockT * 1.4 + i * 0.45) * 0.045);
    }
    rPos.needsUpdate = true;

    // 江心竹筏慢行
    rafts.forEach(function (rf) {
      rf.grp.position.z += rf.speed * dt;
      if (rf.grp.position.z < -11) rf.grp.position.z = 11;
      if (rf.grp.position.z > 11) rf.grp.position.z = -11;
      rf.grp.position.y = -2.44 + Math.sin(clockT * 2.0 + rf.phase) * 0.03;
      rf.grp.rotation.z = Math.sin(clockT * 1.5 + rf.phase) * 0.04;
    });

    // 第 5/6 关峡谷江风丝带
    const hasWind = stageData && stageData.level.windAmp > 0;
    windLines.forEach(function (wl) {
      wl.mesh.visible = hasWind;
      if (hasWind) {
        wl.mesh.position.x += dt * 6.5;
        if (wl.mesh.position.x > 11) wl.mesh.position.x = -11;
        wl.mesh.position.y = wl.baseY + Math.sin(clockT * 3.2 + wl.phase) * 0.25;
      }
    });

    // 粒子物理
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        fxGroup.remove(p.mesh);
        particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 5;
      p.mesh.rotation.y += dt * 4;
      p.mesh.scale.setScalar(Math.max(0.01, p.life));
    }

    tickSimulation(dt);
    controls.update();
    renderer.render(scene, camera);
  }

  // 暴露验收钩子（支持自动化视觉截屏与力学演示）
  window.__HONGQIAO__ = {
    loadStage: loadStage,
    loadRef: function () { document.getElementById('btn-blueprint').click(); },
    run: startSimulation,
    getEdges: function () { return edges; }
  };

  // 启动（支持 #stage=N 和 ?stage=N 以及 ?demo=1 自动载入参考虹桥并放车展示！）
  onResize();
  const params = new URLSearchParams(window.location.search);
  const hashMatch = (window.location.hash || '').match(/stage=(\d+)/);
  const rawS = params.get('stage') || (hashMatch ? hashMatch[1] : '1');
  const initStage = Math.max(1, Math.min(E.LEVELS.length, parseInt(rawS || '1', 10) || 1));
  loadStage(initStage - 1);

  if (params.get('demo') === '1') {
    edges = stageData.level.refSolution.map(function (e) { return { a: e.a, b: e.b, mat: e.mat }; });
    rebuildBridgeMeshes();
    updateTelemetryUI(0);
    if (params.get('run') === '1') {
      startSimulation();
      if (simState) simState.elapsed = 1.9; // 直接定格在西瓜车行至跨中、朱砂受力线最醒目的瞬间！
    }
    if (params.get('cover') === '1') {
      document.querySelectorAll('.hud-top, .tele-strip, .craft-dock, .toast-msg, .win-plaque').forEach(function (el) { el.style.display = 'none'; });
      camera.position.set(-4.2, 4.4, 14.8);
      controls.target.set(0.2, 0.55, 0);
      camera.fov = 34;
      camera.updateProjectionMatrix();
      controls.update();
    }
  }
  requestAnimationFrame(loop);
})();
