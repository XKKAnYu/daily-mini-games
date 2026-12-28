/**
 * 《巷口焕新铺》— 3D 解压旧物修复与鉴宝主控 (Three.js + UV 实时擦拭 Shader + 混元 3D PBR 模型)
 */
(function () {
  'use strict';

  const E = window.RestoreEngine;
  const A = window.RestoreAudio;
  const S = window.RestoreShaders;
  const Q = window.RestoreAntiques;
  const H = window.RestoreShopScene;

  const STORAGE_KEY = 'daily_day02_restore_v1_done';
  let doneMap = {};
  try { doneMap = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (e) { doneMap = {}; }

  function calcTotalRevenue() {
    let sum = 0;
    E.LEVELS.forEach(function (l) {
      if (doneMap[String(l.id)]) sum += Number(doneMap[String(l.id)].earned || l.targetPrice);
    });
    return sum;
  }

  function saveDone(lvl, earned, stars) {
    doneMap[String(lvl.id)] = { earned: earned, stars: stars };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(doneMap)); } catch (e) {}
    try {
      const doneCount = Object.keys(doneMap).length;
      localStorage.setItem('daily_day02_progress', JSON.stringify({ done: doneCount, total: E.LEVELS.length }));
    } catch (e) {}
  }

  // ---- DOM ----
  const canvas = document.getElementById('craft-canvas');
  const chapLabel = document.getElementById('chap-label');
  const walletPill = document.getElementById('wallet-pill');
  const custName = document.getElementById('cust-name');
  const custSub = document.getElementById('cust-sub');
  const appVal = document.getElementById('app-val');
  const appBarFill = document.getElementById('app-bar-fill');
  const appMeta = document.getElementById('app-meta');
  const feedbackBar = document.getElementById('feedback-bar');
  const feedbackText = document.getElementById('feedback-text');
  const toolsRack = document.getElementById('tools-rack');
  const dealActions = document.getElementById('deal-actions');
  const winPlaque = document.getElementById('win-plaque');
  const winStamp = document.getElementById('win-stamp');
  const winTitle = document.getElementById('win-title');
  const winStars = document.getElementById('win-stars');
  const winPriceJump = document.getElementById('win-price-jump');
  const winProfit = document.getElementById('win-profit');
  const winWhy = document.getElementById('win-why');
  const winUse = document.getElementById('win-use');
  const btnWinNext = document.getElementById('btn-win-next');
  const btnWinPortal = document.getElementById('btn-win-portal');
  const galleryOverlay = document.getElementById('gallery-overlay');
  const galGrid = document.getElementById('gal-grid');
  const galProg = document.getElementById('gal-prog');

  // ---- Three.js Sunlit Old-Street Shop Renderer ----
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe6dccb);
  scene.fog = new THREE.FogExp2(0xe6dccb, 0.04);

  // High-Contrast Bright Studio PMREM (Makes Polished Brass, Copper & Mirror Silver BLAZE!)
  (function buildStudioEnv() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0xcabaa0);
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), new THREE.MeshBasicMaterial({ color: 0xfffaf0, side: THREE.DoubleSide }));
    p1.position.set(-5.5, 3.8, 3.0); p1.lookAt(0, 0, 0); envScene.add(p1);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), new THREE.MeshBasicMaterial({ color: 0xffe4ad, side: THREE.DoubleSide }));
    p2.position.set(5.5, 4.2, 2.8); p2.lookAt(0, 0, 0); envScene.add(p2);
    const p3 = new THREE.Mesh(new THREE.PlaneGeometry(9, 4), new THREE.MeshBasicMaterial({ color: 0xe6f2ff, side: THREE.DoubleSide }));
    p3.position.set(0, 6.5, -4.0); p3.lookAt(0, 0, 0); envScene.add(p3);
    const p4 = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshBasicMaterial({ color: 0xa4845e, side: THREE.DoubleSide }));
    p4.position.set(0, -4.0, 2.0); p4.lookAt(0, 0, 0); envScene.add(p4);
    scene.environment = pmrem.fromScene(envScene, 0.035).texture;
    pmrem.dispose();
  })();

  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.05, 30);
  const OrbitControlsCtor = window.OrbitControls || THREE.OrbitControls;
  const controls = new OrbitControlsCtor(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 0.52;
  controls.maxDistance = 1.65;
  controls.minPolarAngle = 0.22;
  controls.maxPolarAngle = Math.PI * 0.47;

  // Warm Afternoon Sunlit Lighting (2048px crisp shadows!)
  scene.add(new THREE.HemisphereLight(0xfffaf0, 0x9e7d58, 1.35));
  const sunLight = new THREE.DirectionalLight(0xfff0d0, 2.45);
  sunLight.position.set(-3.2, 4.2, 2.4);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 12;
  sunLight.shadow.camera.left = -2.2; sunLight.shadow.camera.right = 2.2;
  sunLight.shadow.camera.top = 2.2; sunLight.shadow.camera.bottom = -2.2;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xdceeff, 0.65);
  rimLight.position.set(3.2, 2.8, -2.5);
  scene.add(rimLight);

  // Build Old-Street Restoration Shop
  const shop = H.createShopScene(scene);

  // Hero Stage Anchor right on center of green velvet mat!
  const heroStage = new THREE.Group();
  heroStage.position.set(0, 0.009, 0.04);
  scene.add(heroStage);

  // ---- Load Optimized Self-Contained Hunyuan 3D GLBs ----
  const GLTFLoaderCtor = window.GLTFLoader || THREE.GLTFLoader;
  const gltfLoader = new GLTFLoaderCtor();
  const glbCache = {};
  const GLB_LIST = [
    { key: 'copper_kettle', path: 'assets/models/02_copper_kettle_web.glb', h: 0.34, onReady: 'reload_kettle' },
    { key: 'brass_mirror',  path: 'assets/models/03_brass_mirror_web.glb',  h: 0.38, onReady: 'reload_mirror' },
    { key: 'edison_lamp',   path: 'assets/models/04_edison_lamp_web.glb',   h: 0.44, mount: 'lamp' },
    { key: 'magnifier',     path: 'assets/models/06_vintage_magnifier_web.glb', h: 0.14, mount: 'magnifier' },
    { key: 'storybook',     path: 'assets/models/09_vintage_storybook_web.glb', h: 0.15, mount: 'book' }
  ];

  let stageIdx = 0;
  let state = E.createStageState(1);
  let activeAntique = null;
  let winShownForStage = false;
  let suppressAutoWin = false;
  let bathAnim = { active: false, t: 0, zone: 'main' };
  let magnetAnim = { active: false, t: 0 };

  GLB_LIST.forEach(function (spec) {
    gltfLoader.load(spec.path, function (gltf) {
      glbCache[spec.key] = Q.normalizeGroup(gltf.scene, spec.h);
      if (spec.mount && shop.propAnchors[spec.mount]) {
        const c = glbCache[spec.key].clone(true);
        if (spec.mount === 'magnifier') { c.rotation.y = 0.55; }
        if (spec.mount === 'book') { c.rotation.y = -0.38; }
        if (spec.mount === 'lamp') { c.rotation.y = 0.32; }
        shop.propAnchors[spec.mount].add(c);
      }
      if (spec.onReady === 'reload_kettle' && state.key === 'kettle') {
        rebuildHeroAntique(true);
      }
      if (spec.onReady === 'reload_mirror' && state.key === 'mirror') {
        rebuildHeroAntique(true);
      }
      refreshTrophyShelf();
    }, undefined, function () {});
  });

  // ---- Live 3D Particle FX (Fizz Bubbles, Soap Suds, Myth Foam Volcano, Gold Sparkles, Corrosion Smoke!) ----
  const particles = [];
  function spawnBurst(posW, count, colHex, sz, spread, upVel, grav, life) {
    for (let i = 0; i < count; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: S.getSoftParticleTexture(), color: colHex, transparent: true, opacity: 0.88, depthWrite: false
      }));
      sp.position.copy(posW).add(new THREE.Vector3((Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.04));
      const sc = sz * (0.65 + Math.random() * 0.85);
      sp.scale.setScalar(sc);
      sp.renderOrder = 16;
      scene.add(sp);
      particles.push({
        sp: sp,
        vel: new THREE.Vector3((Math.random() - 0.5) * spread, upVel * (0.5 + Math.random() * 0.8), (Math.random() - 0.5) * spread),
        grav: grav || 0,
        life: 0,
        maxLife: (life || 0.7) * (0.7 + Math.random() * 0.5),
        baseSz: sc
      });
    }
  }

  function refreshTrophyShelf() {
    E.LEVELS.forEach(function (lvl) {
      const slot = shop.trophySlots[lvl.id];
      if (!slot) return;
      while (slot.children.length) slot.remove(slot.children[0]);
      if (!doneMap[String(lvl.id)]) return;
      // Place gleaming miniature golden/copper trophy!
      const tMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.045, 1),
        new THREE.MeshStandardMaterial({ color: lvl.isScam ? 0xef4444 : 0xf4c552, metalness: 0.92, roughness: 0.16 })
      );
      tMesh.position.y = 0.055;
      slot.add(tMesh);
    });
  }

  function rebuildHeroAntique(preserveMask) {
    const oldCleanPct = preserveMask ? state.cleanPct : 0;
    while (heroStage.children.length) heroStage.remove(heroStage.children[0]);
    activeAntique = Q.createAntique(state.key, glbCache);
    if (activeAntique) {
      heroStage.add(activeAntique.group);
      if (preserveMask && oldCleanPct > 0 && activeAntique.masks.main) {
        activeAntique.masks.main.fillClean(oldCleanPct / 100);
      }
    }
    shop.basin.visible = (state.key === 'bangle');
    shop.heroShadow.visible = !shop.basin.visible;
    if (state.key === 'bangle' && activeAntique) {
      activeAntique.group.position.y = 0.07;
    }
  }

  function resetCameraForStage() {
    const mobPull = (camera.aspect < 0.85) ? Math.min(1.52, 0.90 / Math.max(0.45, camera.aspect)) : 1.0;
    camera.position.set(0.04 * mobPull, 0.44 * mobPull, 1.08 * mobPull);
    controls.target.set(0, 0.17, 0.02);
    controls.update();
  }

  // ---- Direct 3D Raycast UV Scrubbing (Touch Antique = Scrub! Touch Empty Space = 360° Orbit!) ----
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let isScrubbing = false;
  let lastScrubPos = null;
  let lastDispatchTs = 0;

  function setPointer(ev) {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
  }

  function handleAntiqueHit(hit, isClick) {
    if (!activeAntique || state.solved || state.ruined) return;
    const zone = hit.object.userData.scrubZone || 'main';
    const mask = hit.object.userData.scrubMask || activeAntique.masks.main;
    const tool = state.activeTool;
    const now = performance.now();

    // Instant one-tap tools (Foil Galvanic Bath, Magnet, Myth Foam Volcano, Corrosive NaOH!)
    if (tool === 'foil_bath') {
      if (!isClick && now - lastDispatchTs < 600) return;
      lastDispatchTs = now;
      if (state.key === 'bangle' || (state.key === 'musicbox' && zone === 'silver')) {
        shop.basin.visible = true;
        bathAnim = { active: true, t: 0, zone: state.key === 'musicbox' ? 'silver' : 'main' };
        dispatch('interact', { amount: 100, zone: zone });
        spawnBurst(hit.point, 26, 0xe8fbff, 0.032, 0.25, 0.32, 0.08, 1.1);
      } else {
        dispatch('interact', { amount: 10, zone: zone });
      }
      return;
    }

    if (tool === 'magnet') {
      if (!isClick && now - lastDispatchTs < 600) return;
      lastDispatchTs = now;
      if (state.key === 'buddha' && activeAntique.magnet) {
        activeAntique.magnet.visible = true;
        magnetAnim = { active: true, t: 0 };
      }
      dispatch('interact', { amount: 10, zone: zone });
      spawnBurst(hit.point, 18, 0xffe066, 0.036, 0.45, 0.22, -0.4, 0.55);
      return;
    }

    if (tool === 'vinegar_soda_mix') {
      if (!isClick && now - lastDispatchTs < 700) return;
      lastDispatchTs = now;
      // Giant dramatic USELESS white foam volcano!
      spawnBurst(hit.point, 42, 0xffffff, 0.068, 0.52, 0.55, -0.9, 1.35);
      dispatch('interact', { amount: 0, zone: zone });
      return;
    }

    if (tool === 'hot_water') {
      if (!isClick && now - lastDispatchTs < 500) return;
      lastDispatchTs = now;
      spawnBurst(hit.point, 18, 0xd8f3ff, 0.035, 0.28, 0.22, -0.5, 0.75);
      dispatch('interact', { amount: 0, zone: zone });
      return;
    }

    // Continuous finger/mouse UV-scrubbing!
    if (lastScrubPos && hit.point.distanceTo(lastScrubPos) < 0.008 && !isClick) return;
    lastScrubPos = hit.point.clone();

    // Determine whether this tool cleans, oils, damages, or does nothing on this item/zone!
    const isValidClean =
      (state.key === 'kettle' && tool === 'vinegar') ||
      (state.key === 'wok' && (tool === 'degreaser' || tool === 'soap')) ||
      (state.key === 'mirror' && tool === 'vinegar_salt') ||
      (state.key === 'camera' && tool === 'soap') ||
      (state.key === 'buddha' && (tool === 'soap' || tool === 'vinegar_salt')) ||
      (state.key === 'musicbox' && ((zone === 'copper' && tool === 'vinegar_salt') || (zone === 'aluminum' && tool === 'soap')));

    const isOilStep = (state.key === 'wok' && tool === 'cooking_oil' && state.cleanPct >= 80);
    const isDamage =
      (tool === 'steel_wool') ||
      (tool === 'degreaser' && (state.key === 'camera' || (state.key === 'musicbox' && zone === 'aluminum')));

    if (isValidClean && hit.uv && mask) {
      const pct = mask.paintAtUV(hit.uv.x, hit.uv.y, 0.105, 'clean', 0.68);
      // Sparkling fizz / soapy suds + golden gleam right under fingertip!
      const fxCol = (tool === 'vinegar' || tool === 'vinegar_salt') ? 0xf6fbff : 0xe4fff2;
      spawnBurst(hit.point, 5, fxCol, 0.024, 0.16, 0.18, 0.06, 0.55);
      if (Math.random() < 0.45) spawnBurst(hit.point, 2, 0xffe488, 0.028, 0.18, 0.22, 0, 0.42);
      if (now - lastDispatchTs > 85 || isClick) {
        lastDispatchTs = now;
        dispatch('interact', { amount: 9, absolutePct: state.key === 'musicbox' ? null : pct, zone: zone });
      }
    } else if (isOilStep) {
      spawnBurst(hit.point, 4, 0xffd36e, 0.024, 0.15, 0.12, 0, 0.48);
      if (now - lastDispatchTs > 90 || isClick) {
        lastDispatchTs = now;
        dispatch('interact', { amount: 14, zone: zone });
      }
    } else if (isDamage) {
      if (hit.uv && mask) mask.paintAtUV(hit.uv.x, hit.uv.y, 0.09, 'damage', 0.85);
      if (tool === 'degreaser') {
        if (mask) mask.fillDamage(0.75);
        spawnBurst(hit.point, 28, 0xd8dce2, 0.048, 0.32, 0.42, 0.08, 1.2);
      } else {
        spawnBurst(hit.point, 8, 0xfff0b0, 0.022, 0.35, 0.22, -0.6, 0.45);
      }
      if (now - lastDispatchTs > 260 || isClick) {
        lastDispatchTs = now;
        dispatch('interact', { amount: 10, zone: zone });
      }
    } else {
      // Harmless ineffective tool (squeaky slip!)
      spawnBurst(hit.point, 3, 0xffffff, 0.020, 0.12, 0.10, -0.2, 0.35);
      if (now - lastDispatchTs > 420 || isClick) {
        lastDispatchTs = now;
        dispatch('interact', { amount: 0, zone: zone });
      }
    }
  }

  canvas.addEventListener('pointerdown', function (ev) {
    if (!activeAntique) return;
    setPointer(ev);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(activeAntique.hitMeshes, false);
    if (hits.length > 0) {
      isScrubbing = true;
      lastScrubPos = null;
      controls.enabled = false;
      handleAntiqueHit(hits[0], true);
    }
  });

  window.addEventListener('pointermove', function (ev) {
    if (!isScrubbing || !activeAntique) return;
    setPointer(ev);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(activeAntique.hitMeshes, false);
    if (hits.length > 0) handleAntiqueHit(hits[0], false);
  });

  window.addEventListener('pointerup', function () {
    if (isScrubbing) {
      isScrubbing = false;
      lastScrubPos = null;
      controls.enabled = true;
    }
  });

  // ---- Dispatch & UI Rendering ----
  function dispatch(action, payload) {
    const res = E.applyAction(state, action, payload);
    state = res.state;
    res.events.forEach(function (ev) { A.playEvent(ev); });

    // Sync oil sheen uniform on Cast-Iron Wok!
    if (state.key === 'wok' && activeAntique) {
      activeAntique.uniformsList.forEach(function (u) { u.uOilSeal.value = state.oilPct / 100; });
    }
    // Sync Stage 6 patina reveal tint
    if (state.key === 'buddha' && activeAntique && state.mudCleaned && !state.patinaExposed) {
      activeAntique.uniformsList.forEach(function (u) {
        u.uGrimeColA.value.setHex(0x3f846b);
        u.uGrimeColB.value.setHex(0x285a48);
      });
    }

    if (state.solved && !winShownForStage) {
      winShownForStage = true;
      const lvl = E.LEVELS[stageIdx];
      saveDone(lvl, state.currentValue, state.stars);
      refreshTrophyShelf();
      spawnBurst(new THREE.Vector3(0, 0.25, 0.04), 32, 0xffe066, 0.042, 0.65, 0.55, -0.45, 1.3);
      if (!suppressAutoWin) setTimeout(showWinPlaque, 700);
    }
    updateUI();
  }

  function showWinPlaque() {
    const lvl = E.LEVELS[stageIdx];
    winStamp.textContent = lvl.isScam ? '打假成功' : '焕新成交';
    winTitle.textContent = lvl.trophyName;
    winStars.textContent = '★'.repeat(state.stars) + '☆'.repeat(Math.max(0, 3 - state.stars));
    winPriceJump.textContent = lvl.isScam
      ? '躲过 ¥50,000 假古董骗局！'
      : ('身价跃迁：¥' + lvl.basePrice + ' → ¥' + state.currentValue.toLocaleString());
    winProfit.textContent = '本单入账 +¥' + state.currentValue.toLocaleString();
    winWhy.innerHTML = '<strong>为什么这样修？</strong>' + lvl.receiptRule;
    winUse.innerHTML = '<strong>家里真能用：</strong>' + lvl.receiptTip;
    const isLast = stageIdx >= E.LEVELS.length - 1;
    btnWinNext.classList.toggle('hidden', isLast);
    btnWinPortal.classList.toggle('hidden', !isLast);
    winPlaque.classList.remove('hidden');
  }

  function updateUI() {
    const lvl = E.LEVELS[stageIdx];
    chapLabel.textContent = lvl.id + '/7 · ' + lvl.itemName;
    walletPill.textContent = '营收 ¥' + calcTotalRevenue().toLocaleString();
    custName.textContent = lvl.customer;
    custSub.textContent = lvl.isScam
      ? '别急着买！洗泥验锈 + 磁铁吸芯，找齐铁证就拍桌打假！'
      : (lvl.mode === 'bath' ? '选对生活法宝点击银镯（拖空白处可 360° 观察雕花）' : '直接按住 3D 老物件来回擦拭 · 拖空白处 360° 旋转检查死角');

    appVal.textContent = (state.currentValue < 0 ? '-¥' + Math.abs(state.currentValue).toLocaleString() : '¥' + state.currentValue.toLocaleString());
    appVal.className = 'app-val' + (state.ruined || state.damagePct >= 25 ? ' danger' : '');

    const barPct = lvl.needsOilSeal
      ? Math.round(state.cleanPct * 0.72 + state.oilPct * 0.28)
      : (lvl.isScam ? Math.min(100, (state.mudCleaned ? 35 : 0) + (state.patinaExposed ? 35 : 0) + (state.magnetSnapped ? 30 : 0)) : Math.round(state.cleanPct));
    appBarFill.style.width = barPct + '%';
    if (lvl.isScam) {
      appMeta.textContent = '假货铁证 ' + ((state.patinaExposed ? 1 : 0) + (state.magnetSnapped ? 1 : 0)) + ' / 2';
    } else if (lvl.key === 'musicbox') {
      appMeta.textContent = '铜' + Math.round(state.zones.copper) + '% · 银' + Math.round(state.zones.silver) + '% · 铝' + Math.round(state.zones.aluminum) + '%';
    } else if (lvl.needsOilSeal && state.cleanPct >= 88) {
      appMeta.textContent = '净锅完成 · 护锅油 ' + Math.round(state.oilPct) + '%';
    } else {
      appMeta.textContent = '焕新度 ' + Math.round(state.cleanPct) + '%' + (state.damagePct > 0 ? ' · 损伤' + Math.round(state.damagePct) + '%' : '');
    }

    feedbackBar.className = 'feedback-bar ' + (state.mood || 'info');
    feedbackText.textContent = state.feedback;

    // Render 4 Everyday Supermarket Tools
    toolsRack.innerHTML = '';
    lvl.tools.forEach(function (tid) {
      const t = E.TOOLS[tid];
      const b = document.createElement('button');
      b.className = 'tool-card' + (state.activeTool === tid ? ' active' : '');
      b.innerHTML = '<i class="tool-dot" style="background:' + t.color + '"></i><span class="tool-txt"><span class="tool-name">' + t.name + '</span><span class="tool-tag">' + t.tag + '</span></span>';
      b.addEventListener('click', function () { dispatch('select_tool', tid); });
      toolsRack.appendChild(b);
    });

    // Render Deal / Expose Scam Actions
    dealActions.innerHTML = '';
    if (lvl.isScam) {
      const bBuy = document.createElement('button');
      bBuy.className = 'deal-btn sub';
      bBuy.textContent = '花 5 万收下';
      bBuy.addEventListener('click', function () { dispatch('sell'); });
      dealActions.appendChild(bBuy);

      const bExpose = document.createElement('button');
      const ready = state.magnetSnapped || (state.mudCleaned && state.patinaExposed);
      bExpose.className = 'deal-btn scam-expose' + (ready ? ' ready' : '');
      bExpose.textContent = '拍桌打假！';
      bExpose.addEventListener('click', function () { dispatch('expose_scam'); });
      dealActions.appendChild(bExpose);
    } else {
      const bSell = document.createElement('button');
      const ready = !state.ruined && state.cleanPct >= 88 && (!lvl.needsOilSeal || state.oilPct >= 80);
      bSell.className = 'deal-btn' + (ready ? ' ready' : '');
      bSell.textContent = ready ? ('成交收钱 ¥' + state.currentValue.toLocaleString()) : '验收出货';
      bSell.addEventListener('click', function () { dispatch('sell'); });
      dealActions.appendChild(bSell);
    }
  }

  function renderGallery() {
    const doneCount = Object.keys(doneMap).length;
    galProg.textContent = '已完成 ' + doneCount + ' / ' + E.LEVELS.length + ' 单 · 总营收 ¥' + calcTotalRevenue().toLocaleString();
    galGrid.innerHTML = '';
    E.LEVELS.forEach(function (lvl, idx) {
      const rec = doneMap[String(lvl.id)];
      const card = document.createElement('button');
      card.className = 'gal-card' + (idx === stageIdx ? ' active' : '') + (rec ? ' done' : '');
      card.innerHTML =
        '<div class="gc-top"><span>第 ' + lvl.id + ' 单 · ' + lvl.customer + '</span><span>' + (rec ? ('★'.repeat(rec.stars || 3)) : '待修复') + '</span></div>' +
        '<div class="gc-title">' + lvl.itemName + '</div>' +
        '<div class="gc-sub">' + (lvl.isScam ? '鉴宝识假 · 赏金 ¥6,600' : ('¥' + lvl.basePrice + ' → ¥' + lvl.targetPrice.toLocaleString())) + '</div>';
      card.addEventListener('click', function () { galleryOverlay.classList.add('hidden'); loadStage(idx); });
      galGrid.appendChild(card);
    });
  }

  function loadStage(idx) {
    stageIdx = (idx + E.LEVELS.length) % E.LEVELS.length;
    state = E.createStageState(E.LEVELS[stageIdx].id);
    winShownForStage = false;
    winPlaque.classList.add('hidden');
    bathAnim = { active: false, t: 0, zone: 'main' };
    magnetAnim = { active: false, t: 0 };
    rebuildHeroAntique(false);
    resetCameraForStage();
    updateUI();
  }

  // ---- Main Render & Animation Loop ----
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
  let tClock = 0;

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    tClock += dt;

    shop.updateAmbient(tClock);

    // Animate Foil + Hot Saltwater Galvanic Silver Restoration!
    if (bathAnim.active && activeAntique) {
      bathAnim.t += dt;
      const u = Math.min(1, bathAnim.t / 2.2);
      const targets = (bathAnim.zone === 'silver' && activeAntique.zoneUniforms)
        ? activeAntique.zoneUniforms.silver
        : activeAntique.uniformsList;
      targets.forEach(function (un) { un.uAutoClean.value = u; });
      if (state.key === 'bangle') {
        // Dip cleanly into foil basin then lift back gleaming mirror-silver!
        const dip = u < 0.7 ? Math.sin((u / 0.7) * Math.PI) : 0;
        activeAntique.group.position.y = 0.07 - dip * 0.055;
      }
      if (u < 0.85 && Math.random() < 0.55) {
        spawnBurst(new THREE.Vector3((Math.random() - 0.5) * 0.22, 0.09, 0.04 + (Math.random() - 0.5) * 0.22), 2, 0xe8fbff, 0.022, 0.08, 0.22, 0.02, 0.65);
      }
      if (u >= 1) bathAnim.active = false;
    }

    // Animate Magnet Snapping onto Fake Gold Vase!
    if (magnetAnim.active && activeAntique && activeAntique.magnet) {
      magnetAnim.t = Math.min(1, magnetAnim.t + dt * 4.5);
      const k = 1 - Math.pow(1 - magnetAnim.t, 3);
      activeAntique.magnet.position.x = 0.38 + (0.182 - 0.38) * k;
      if (magnetAnim.t >= 1) magnetAnim.active = false;
    }

    // Music box key spins cheerfully when restored!
    if (state.key === 'musicbox' && activeAntique && activeAntique.windKey && state.cleanPct >= 95) {
      activeAntique.windKey.rotation.x += dt * 3.8;
    }

    // Update 3D particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        scene.remove(p.sp);
        p.sp.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      p.vel.y += p.grav * dt;
      p.sp.position.addScaledVector(p.vel, dt);
      const k = p.life / p.maxLife;
      p.sp.scale.setScalar(p.baseSz * (0.75 + k * 1.1));
      p.sp.material.opacity = 0.88 * (1 - k);
    }

    controls.update();
    renderer.render(scene, camera);
  }

  // ---- Global UI Wiring ----
  document.getElementById('btn-back-portal').addEventListener('click', function () {
    const u = new URL(window.location.href);
    const parts = u.pathname.split('/');
    parts.pop(); parts.pop();
    u.pathname = parts.join('/') + '/index.html';
    window.location.href = u.toString();
  });
  document.getElementById('btn-prev').addEventListener('click', function () { loadStage(stageIdx - 1); });
  document.getElementById('btn-next-nav').addEventListener('click', function () { loadStage(stageIdx + 1); });
  document.getElementById('btn-open-gallery').addEventListener('click', function () { renderGallery(); galleryOverlay.classList.remove('hidden'); });
  document.getElementById('btn-close-gallery').addEventListener('click', function () { galleryOverlay.classList.add('hidden'); });
  galleryOverlay.addEventListener('click', function (e) { if (e.target === galleryOverlay) galleryOverlay.classList.add('hidden'); });
  document.getElementById('btn-hint').addEventListener('click', function () {
    const lvl = E.LEVELS[stageIdx];
    feedbackBar.className = 'feedback-bar good';
    feedbackText.textContent = '老师傅口诀：' + lvl.hint;
    A.playEvent('pick');
  });
  document.getElementById('btn-reset').addEventListener('click', function () { loadStage(stageIdx); });
  document.getElementById('btn-mute').addEventListener('click', function () {
    const m = !A.isMuted(); A.setMuted(m); this.style.opacity = m ? '0.45' : '1';
  });
  document.getElementById('btn-win-close').addEventListener('click', function () { winPlaque.classList.add('hidden'); });
  document.getElementById('btn-win-replay').addEventListener('click', function () { loadStage(stageIdx); });
  btnWinNext.addEventListener('click', function () { loadStage(stageIdx + 1); });
  btnWinPortal.addEventListener('click', function () { document.getElementById('btn-back-portal').click(); });

  // ---- Boot & Optional Screenshot Demo Hooks ----
  const params = new URLSearchParams(window.location.search);
  const initStage = Math.max(1, Math.min(E.LEVELS.length, parseInt(params.get('stage') || '1', 10) || 1));
  loadStage(initStage - 1);
  refreshTrophyShelf();

  // Support half-scrubbed & gleaming-restored showcase captures for instant visual inspection!
  if (params.get('half') === '1') {
    setTimeout(function () {
      if (!activeAntique || !activeAntique.masks.main) return;
      for (let i = 0; i < 16; i++) {
        activeAntique.masks.main.paintAtUV(0.25 + (i % 4) * 0.10, 0.35 + Math.floor(i / 4) * 0.10, 0.11, 'clean', 0.9);
      }
      dispatch('interact', { amount: 54, absolutePct: 54 });
      spawnBurst(new THREE.Vector3(0.02, 0.18, 0.15), 14, 0xf6fbff, 0.026, 0.18, 0.15, 0, 1.5);
    }, 650);
  } else if (params.get('clean') === '1') {
    setTimeout(function () {
      if (!activeAntique) return;
      Object.keys(activeAntique.masks).forEach(function (k) { activeAntique.masks[k].fillClean(1.0); });
      suppressAutoWin = true;
      dispatch('interact', { amount: 100, absolutePct: 100 });
      suppressAutoWin = false;
    }, 650);
  } else if (params.get('magnet') === '1' && state.key === 'buddha') {
    setTimeout(function () {
      dispatch('select_tool', 'soap');
      dispatch('interact', { amount: 55 });
      dispatch('select_tool', 'vinegar_salt');
      dispatch('interact', { amount: 85 });
      if (activeAntique && activeAntique.masks.main) activeAntique.masks.main.fillClean(0.85);
      dispatch('select_tool', 'magnet');
      if (activeAntique && activeAntique.magnet) { activeAntique.magnet.visible = true; activeAntique.magnet.position.x = 0.182; }
      dispatch('interact', { amount: 10 });
    }, 450);
  }

  requestAnimationFrame(loop);
})();
