/**
 * 《巷口焕新铺》— 路线 1 暖阳俯拍风格化 3D 主控
 *  - 52° 俯拍微距镜头（FOV 34°），彻底裁掉空墙与悬空木块，全屏暖阳窗格 Gobo 工作台
 *  - 64 槽零 GC 粒子对象池 + 256px/33ms 擦拭节流 + 手机 1024px 阴影，双端稳 60fps
 *  - 全部 7 件老物件 GLB 自动加载 + 桌边 3D 实体道具与底部 ≤56px 米白纸签双向联动
 */
(function () {
  'use strict';

  const E = window.RestoreEngine;
  const A = window.RestoreAudio;
  const S = window.RestoreShaders;
  const Q = window.RestoreAntiques;
  const H = window.RestoreShopScene;
  const R = window.StylizedTabletopRig;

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
      const clearedArr = Object.keys(doneMap).map(Number).filter(Boolean).sort(function (a, b) { return a - b; });
      const raw = localStorage.getItem('DAILY_GAMES_PROGRESS_V1');
      const all = raw ? JSON.parse(raw) : {};
      all.day02 = { cleared: clearedArr, lastStage: Math.min(E.LEVELS.length, lvl.id + 1) };
      localStorage.setItem('DAILY_GAMES_PROGRESS_V1', JSON.stringify(all));
    } catch (e) {}
  }

  // Compact <=4-char paper-tag labels for crystal-clear mobile & desktop recognition!
  const SHORT_TOOL_LABELS = {
    vinegar:          '白醋',
    vinegar_salt:     '白醋+盐',
    soap:             '洗洁精',
    degreaser:        '强碱油净',
    steel_wool:       '钢丝球',
    cooking_oil:      '护锅油',
    vinegar_soda_mix: '醋+苏打',
    hot_water:        '一盆热水',
    foil_bath:        '锡纸盐浴',
    magnet:           '强磁铁'
  };

  // ---- DOM ----
  const canvas = document.getElementById('craft-canvas');
  const chapLabel = document.getElementById('chap-label');
  const custName = document.getElementById('cust-name');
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

  // ---- Three.js Route 1 Stylized Tabletop Renderer ----
  const isMobile = window.innerWidth <= 720 || ('ontouchstart' in window);
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdccbb2);

  // Warm low-glare studio environment + dual-temperature apricot/lavender lighting!
  scene.environment = R.createWarmStudioEnv(renderer);
  R.setupWarmLighting(scene, isMobile);

  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.05, 18);
  const OrbitControlsCtor = window.OrbitControls || THREE.OrbitControls;
  const controls = new OrbitControlsCtor(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 0.56;
  controls.maxDistance = 1.38;
  // Clamp polar angle so player can inspect 360° smoothly without ever dipping below the tabletop or seeing empty horizon!
  controls.minPolarAngle = 0.24;
  controls.maxPolarAngle = 1.06;

  // Build Route 1 Sunlit Macro Tabletop Shop
  const shop = H.createShopScene(scene);

  // Hero Stage Anchor centered on pine-ink linen mat
  const heroStage = new THREE.Group();
  heroStage.position.set(-0.04, 0.009, 0.03);
  scene.add(heroStage);

  // 64-slot Zero-GC Pooled Particle FX
  const particlePool = R.createParticlePool(scene, S.getSoftParticleTexture(), 64);

  // ---- Load All 7 Sculpted Antiques + Clean Counter Props (Zero Broken Edison Lamp!) ----
  const GLTFLoaderCtor = window.GLTFLoader || THREE.GLTFLoader;
  const gltfLoader = new GLTFLoaderCtor();
  const glbCache = {};
  const GLB_LIST = [
    { key: 'copper_kettle',  path: 'assets/models/02_copper_kettle_web.glb',      h: 0.30, reloadKey: 'kettle' },
    { key: 'iron_wok',       path: 'assets/models/r02_iron_wok_web.glb',          h: 0.38, reloadKey: 'wok' },
    { key: 'brass_mirror',   path: 'assets/models/03_brass_mirror_web.glb',       h: 0.33, reloadKey: 'mirror' },
    { key: 'silver_bangle',  path: 'assets/models/r02_silver_bangle_web.glb',     h: 0.23, reloadKey: 'bangle' },
    { key: 'vintage_camera', path: 'assets/models/r02_vintage_camera_web.glb',    h: 0.28, reloadKey: 'camera' },
    { key: 'ornate_vase',    path: 'assets/models/r02_ornate_vase_web.glb',       h: 0.29, reloadKey: 'buddha' },
    { key: 'music_box',      path: 'assets/models/r02_music_box_web.glb',         h: 0.29, reloadKey: 'musicbox' },
    { key: 'magnifier',      path: 'assets/models/06_vintage_magnifier_web.glb',  h: 0.12, mount: 'magnifier' },
    { key: 'storybook',      path: 'assets/models/09_vintage_storybook_web.glb',  h: 0.13, mount: 'book' }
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
        // Apply unified warm matte stylized wash to atmospheric side props!
        c.traverse(function (o) {
          if (o.isMesh && o.material && o.material.isMeshStandardMaterial) {
            o.material = o.material.clone();
            R.patchStylizedWash(o.material, { key: 'prop_' + spec.mount, nonMetal: spec.mount === 'book' });
          }
        });
        if (spec.mount === 'magnifier') { c.rotation.y = 0.62; }
        if (spec.mount === 'book') { c.rotation.y = 0.28; }
        shop.propAnchors[spec.mount].add(c);
      }
      if (spec.reloadKey && state.key === spec.reloadKey) {
        rebuildHeroAntique(true);
      }
    }, undefined, function () {});
  });

  function rebuildHeroAntique(preserveMask) {
    const oldCleanPct = preserveMask ? state.cleanPct : 0;
    while (heroStage.children.length) heroStage.remove(heroStage.children[0]);
    activeAntique = Q.createAntique(state.key, glbCache);
    if (activeAntique) {
      heroStage.add(activeAntique.group);
      if (preserveMask) {
        if (oldCleanPct > 0 && activeAntique.masks.main) {
          activeAntique.masks.main.fillClean(oldCleanPct / 100);
        }
        if (state.key === 'musicbox' && state.zones) {
          ['copper', 'silver', 'aluminum'].forEach(function (zk) {
            if (activeAntique.masks[zk] && state.zones[zk] > 0) {
              activeAntique.masks[zk].fillClean(state.zones[zk] / 100);
            }
          });
        }
        if (state.key === 'buddha' && activeAntique.magnet && state.magnetSnapped) {
          activeAntique.magnet.visible = true;
          activeAntique.magnet.position.set(0.148, 0.16, 0.03);
        }
      }
    }
    shop.basin.visible = (state.key === 'bangle');
    shop.heroShadow.visible = !shop.basin.visible;
    if (state.key === 'bangle' && activeAntique) {
      activeAntique.group.position.y = 0.068;
    }
  }

  function resetCameraForStage() {
    const portrait = (camera.aspect < 0.85);
    if (portrait) {
      const pull = Math.min(1.72, 1.05 / Math.max(0.46, camera.aspect));
      camera.position.set(-0.04, 0.78 * pull, 0.74 * pull);
      controls.target.set(-0.04, 0.11, 0.03);
    } else {
      // ~48-50° sunlit macro tabletop framing: full tea mug + linen mat + full walnut 3D tool tray!
      camera.position.set(0.01, 0.80, 0.78);
      controls.target.set(0.00, 0.08, 0.02);
    }
    controls.update();
  }

  // ---- Direct 3D Raycast: Click Tray Tool = Pick Tool | Drag Antique = Scrub | Drag Table = 360° Orbit ----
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

    if (tool === 'foil_bath') {
      if (!isClick && now - lastDispatchTs < 600) return;
      lastDispatchTs = now;
      if (state.key === 'bangle' || (state.key === 'musicbox' && zone === 'silver')) {
        shop.basin.visible = true;
        bathAnim = { active: true, t: 0, zone: state.key === 'musicbox' ? 'silver' : 'main' };
        dispatch('interact', { amount: 100, zone: zone });
        particlePool.spawnBurst(hit.point, 20, 0xe8fbff, 0.028, 0.22, 0.28, 0.06, 0.95);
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
      particlePool.spawnBurst(hit.point, 16, 0xffe066, 0.032, 0.40, 0.20, -0.35, 0.50);
      return;
    }

    if (tool === 'vinegar_soda_mix') {
      if (!isClick && now - lastDispatchTs < 700) return;
      lastDispatchTs = now;
      particlePool.spawnBurst(hit.point, 32, 0xfcf8ef, 0.062, 0.48, 0.50, -0.85, 1.2);
      dispatch('interact', { amount: 0, zone: zone });
      return;
    }

    if (tool === 'hot_water') {
      if (!isClick && now - lastDispatchTs < 500) return;
      lastDispatchTs = now;
      particlePool.spawnBurst(hit.point, 14, 0xd8f3ff, 0.032, 0.24, 0.20, -0.45, 0.70);
      dispatch('interact', { amount: 0, zone: zone });
      return;
    }

    if (lastScrubPos && hit.point.distanceTo(lastScrubPos) < 0.008 && !isClick) return;
    lastScrubPos = hit.point.clone();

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
      const pct = mask.paintAtUV(hit.uv.x, hit.uv.y, 0.125, 'clean', 0.72);
      const fxCol = (tool === 'vinegar' || tool === 'vinegar_salt') ? 0xf6fbff : 0xe4fff2;
      particlePool.spawnBurst(hit.point, 4, fxCol, 0.022, 0.15, 0.16, 0.05, 0.48);
      if (Math.random() < 0.45) particlePool.spawnBurst(hit.point, 2, 0xffe488, 0.024, 0.16, 0.20, 0, 0.40);
      if (now - lastDispatchTs > 85 || isClick) {
        lastDispatchTs = now;
        dispatch('interact', { amount: 9, absolutePct: state.key === 'musicbox' ? null : pct, zone: zone });
      }
    } else if (isOilStep) {
      particlePool.spawnBurst(hit.point, 3, 0xffd36e, 0.022, 0.14, 0.12, 0, 0.44);
      if (now - lastDispatchTs > 90 || isClick) {
        lastDispatchTs = now;
        dispatch('interact', { amount: 14, zone: zone });
      }
    } else if (isDamage) {
      if (hit.uv && mask) mask.paintAtUV(hit.uv.x, hit.uv.y, 0.10, 'damage', 0.85);
      if (tool === 'degreaser') {
        if (mask) mask.fillDamage(0.75);
        particlePool.spawnBurst(hit.point, 22, 0xd8dce2, 0.044, 0.28, 0.36, 0.06, 1.05);
      } else {
        particlePool.spawnBurst(hit.point, 7, 0xfff0b0, 0.020, 0.32, 0.20, -0.55, 0.40);
      }
      if (now - lastDispatchTs > 260 || isClick) {
        lastDispatchTs = now;
        dispatch('interact', { amount: 10, zone: zone });
      }
    } else {
      particlePool.spawnBurst(hit.point, 3, 0xffffff, 0.018, 0.11, 0.09, -0.18, 0.32);
      if (now - lastDispatchTs > 420 || isClick) {
        lastDispatchTs = now;
        dispatch('interact', { amount: 0, zone: zone });
      }
    }
  }

  canvas.addEventListener('pointerdown', function (ev) {
    setPointer(ev);
    raycaster.setFromCamera(pointer, camera);

    // 1. Check direct click on right-side 3D Walnut Tray tools first!
    const trayHits = raycaster.intersectObjects(shop.getToolHitMeshes(), false);
    if (trayHits.length > 0 && trayHits[0].object.userData.toolId) {
      dispatch('select_tool', trayHits[0].object.userData.toolId);
      return;
    }

    // 2. Check drag/scrub on central 3D hero antique
    if (!activeAntique) return;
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

  // ---- Dispatch & Paper-Tag UI Sync ----
  function dispatch(action, payload) {
    const res = E.applyAction(state, action, payload);
    state = res.state;
    res.events.forEach(function (ev) {
      A.playEvent(ev);
      if (window.FoilTarot) {
        if (ev === 'myth_foam') window.FoilTarot.showSlap('0% 去锈 · 酸碱互废！', 'danger');
        else if (ev === 'corrode') window.FoilTarot.showSlap('强碱蚀铝 · 机身起麻！', 'danger');
        else if (ev === 'scratch') window.FoilTarot.showSlap('钢丝刮花 · 贬值扣钱！', 'danger');
        else if (ev === 'alarm') window.FoilTarot.showSlap('血亏 ¥50,000 · 中计了！', 'danger');
        else if (ev === 'slam') window.FoilTarot.showSlap('铁证如山 · 当场打假！', 'gold');
        else if (ev === 'splash') window.FoilTarot.showSlap('清水无效 · 缺铝负极！', 'warn');
        else if (ev === 'squeak') window.FoilTarot.showSlap('0% 去垢 · 试剂不对症！', 'warn');
      }
    });

    if (action === 'select_tool') {
      shop.highlightTool(state.activeTool, true);
    }
    if (state.key === 'wok' && activeAntique) {
      activeAntique.uniformsList.forEach(function (u) { u.uOilSeal.value = state.oilPct / 100; });
    }
    if (state.key === 'buddha' && activeAntique && state.mudCleaned && !state.patinaExposed) {
      activeAntique.uniformsList.forEach(function (u) {
        u.uGrimeColA.value.setHex(0x4b8772);
        u.uGrimeColB.value.setHex(0x325e4f);
      });
    }

    if (state.solved && !winShownForStage) {
      winShownForStage = true;
      const lvl = E.LEVELS[stageIdx];
      saveDone(lvl, state.currentValue, state.stars);
      particlePool.spawnBurst(new THREE.Vector3(-0.04, 0.24, 0.03), 26, 0xffe066, 0.038, 0.56, 0.48, -0.40, 1.15);
      if (!suppressAutoWin) setTimeout(showWinPlaque, 700);
    }
    updateUI();
  }

  function showWinPlaque() {
    const lvl = E.LEVELS[stageIdx];
    const isLast = stageIdx >= E.LEVELS.length - 1;
    if (window.FoilTarot) {
      winPlaque.classList.add('hidden');
      const starTxt = '★'.repeat(state.stars) + '☆'.repeat(Math.max(0, 3 - state.stars));
      const subTxt = lvl.isScam
        ? ('打假赏金 +¥' + state.currentValue.toLocaleString() + ' · ' + starTxt)
        : ('身价 ¥' + lvl.basePrice + ' → ¥' + state.currentValue.toLocaleString() + ' · ' + starTxt);
      window.FoilTarot.showWinDrop({
        gameId: 'day02',
        stageId: lvl.id,
        subtitle: subTxt,
        isLast: isLast,
        replayLabel: '再擦一遍',
        nextLabel: '下一位客人 →',
        portalLabel: '全 7 单圆满 · 回展馆 →',
        onReplay: function () { loadStage(stageIdx); },
        onNext: function () { loadStage(stageIdx + 1); },
        onPortal: function () { document.getElementById('btn-back-portal').click(); }
      });
      return;
    }
    winStamp.textContent = lvl.isScam ? '打假成功' : '焕新成交';
    winTitle.textContent = lvl.trophyName;
    winStars.textContent = '★'.repeat(state.stars) + '☆'.repeat(Math.max(0, 3 - state.stars));
    winPriceJump.textContent = lvl.isScam
      ? '躲过 ¥50,000 假古董骗局！'
      : ('身价跃迁：¥' + lvl.basePrice + ' → ¥' + state.currentValue.toLocaleString());
    winProfit.textContent = '本单入账 +¥' + state.currentValue.toLocaleString();
    winWhy.innerHTML = '<strong>为什么这样修？</strong>' + lvl.receiptRule;
    winUse.innerHTML = '<strong>家里真能用：</strong>' + lvl.receiptTip;
    btnWinNext.classList.toggle('hidden', isLast);
    btnWinPortal.classList.toggle('hidden', !isLast);
    winPlaque.classList.remove('hidden');
  }

  function updateUI() {
    const lvl = E.LEVELS[stageIdx];
    chapLabel.textContent = lvl.id + '/7 · ' + lvl.itemName;
    custName.textContent = lvl.customer;

    appVal.textContent = (state.currentValue < 0 ? '-¥' + Math.abs(state.currentValue).toLocaleString() : '¥' + state.currentValue.toLocaleString());
    appVal.className = 'app-val' + (state.ruined || state.damagePct >= 25 ? ' danger' : '');

    const barPct = lvl.needsOilSeal
      ? Math.round(state.cleanPct * 0.72 + state.oilPct * 0.28)
      : (lvl.isScam ? Math.min(100, (state.mudCleaned ? 35 : 0) + (state.patinaExposed ? 35 : 0) + (state.magnetSnapped ? 30 : 0)) : Math.round(state.cleanPct));
    appBarFill.style.width = barPct + '%';
    if (lvl.isScam) {
      appMeta.textContent = '铁证 ' + ((state.patinaExposed ? 1 : 0) + (state.magnetSnapped ? 1 : 0)) + '/2';
    } else if (lvl.key === 'musicbox') {
      appMeta.textContent = '铜' + Math.round(state.zones.copper) + ' 银' + Math.round(state.zones.silver) + ' 铝' + Math.round(state.zones.aluminum);
    } else if (lvl.needsOilSeal && state.cleanPct >= 88) {
      appMeta.textContent = '油膜 ' + Math.round(state.oilPct) + '%';
    } else {
      appMeta.textContent = Math.round(state.cleanPct) + '%' + (state.damagePct > 0 ? ' 伤' + Math.round(state.damagePct) + '%' : '');
    }

    feedbackBar.className = 'whisper-slip ' + (state.mood || 'info');
    feedbackText.textContent = state.feedback;

    // Render 4 Slim Paper-Tag Tools (<=4 chars, synced bidirectionally with 3D tray props!)
    toolsRack.innerHTML = '';
    lvl.tools.forEach(function (tid) {
      const t = E.TOOLS[tid];
      const b = document.createElement('button');
      b.className = 'tool-tag-btn' + (state.activeTool === tid ? ' active' : '');
      b.title = t.name + ' · ' + t.tag;
      b.innerHTML = '<i class="tool-dot" style="background:' + t.color + '"></i><span>' + (SHORT_TOOL_LABELS[tid] || t.name) + '</span>';
      b.addEventListener('click', function () { dispatch('select_tool', tid); });
      toolsRack.appendChild(b);
    });

    // Render Deal / Expose Scam Actions
    dealActions.innerHTML = '';
    if (lvl.isScam) {
      const bBuy = document.createElement('button');
      bBuy.className = 'deal-btn sub';
      bBuy.textContent = '5万收下';
      bBuy.addEventListener('click', function () { dispatch('sell'); });
      dealActions.appendChild(bBuy);

      const bExpose = document.createElement('button');
      const ready = state.magnetSnapped || (state.mudCleaned && state.patinaExposed);
      bExpose.className = 'deal-btn scam-expose' + (ready ? ' ready' : '');
      bExpose.textContent = '拍桌打假';
      bExpose.addEventListener('click', function () { dispatch('expose_scam'); });
      dealActions.appendChild(bExpose);
    } else {
      const bSell = document.createElement('button');
      const ready = !state.ruined && state.cleanPct >= 88 && (!lvl.needsOilSeal || state.oilPct >= 80);
      bSell.className = 'deal-btn' + (ready ? ' ready' : '');
      bSell.textContent = ready ? ('成交 ¥' + state.currentValue.toLocaleString()) : '验收出货';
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
    const lvl = E.LEVELS[stageIdx];
    state = E.createStageState(lvl.id);
    winShownForStage = false;
    winPlaque.classList.add('hidden');
    if (window.FoilTarot) window.FoilTarot.hideWinDrop();
    bathAnim = { active: false, t: 0, zone: 'main' };
    magnetAnim = { active: false, t: 0 };
    shop.setTrayTools(lvl.tools, state.activeTool);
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

    shop.updateAmbient(tClock, dt);

    // Flush throttled 256px scrub masks cleanly
    if (activeAntique && activeAntique.masks) {
      Object.keys(activeAntique.masks).forEach(function (k) {
        if (activeAntique.masks[k].flush) activeAntique.masks[k].flush();
      });
    }

    if (bathAnim.active && activeAntique) {
      bathAnim.t += dt;
      const u = Math.min(1, bathAnim.t / 2.2);
      const targets = (bathAnim.zone === 'silver' && activeAntique.zoneUniforms)
        ? activeAntique.zoneUniforms.silver
        : activeAntique.uniformsList;
      targets.forEach(function (un) { un.uAutoClean.value = u; });
      if (state.key === 'bangle') {
        const dip = u < 0.7 ? Math.sin((u / 0.7) * Math.PI) : 0;
        activeAntique.group.position.y = 0.068 - dip * 0.052;
      }
      if (u < 0.85 && Math.random() < 0.50) {
        particlePool.spawnBurst(new THREE.Vector3(-0.04 + (Math.random() - 0.5) * 0.20, 0.08, 0.03 + (Math.random() - 0.5) * 0.20), 2, 0xe8fbff, 0.020, 0.07, 0.20, 0.02, 0.60);
      }
      if (u >= 1) bathAnim.active = false;
    }

    if (magnetAnim.active && activeAntique && activeAntique.magnet) {
      magnetAnim.t = Math.min(1, magnetAnim.t + dt * 4.5);
      const k = 1 - Math.pow(1 - magnetAnim.t, 3);
      activeAntique.magnet.position.set(0.36 + (0.148 - 0.36) * k, 0.16, 0.03);
      if (magnetAnim.t >= 1) magnetAnim.active = false;
    }

    if (state.key === 'musicbox' && activeAntique && state.cleanPct >= 95) {
      if (activeAntique.windKey) activeAntique.windKey.rotation.x += dt * 3.8;
      else activeAntique.group.rotation.y += dt * 0.42;
    }

    particlePool.update(dt);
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
    feedbackBar.className = 'whisper-slip good';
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

  // ---- Boot & Showcase Hooks ----
  const params = new URLSearchParams(window.location.search);
  const hashMatch = (window.location.hash || '').match(/stage=(\d+)/);
  const rawStage = params.get('stage') || (hashMatch ? hashMatch[1] : '1');
  const initStage = Math.max(1, Math.min(E.LEVELS.length, parseInt(rawStage || '1', 10) || 1));
  loadStage(initStage - 1);

  if (params.get('half') === '1') {
    setTimeout(function () {
      if (!activeAntique || !activeAntique.masks.main) return;
      for (let i = 0; i < 16; i++) {
        activeAntique.masks.main.paintAtUV(0.25 + (i % 4) * 0.10, 0.35 + Math.floor(i / 4) * 0.10, 0.12, 'clean', 0.92);
      }
      if (activeAntique.masks.main.flush) activeAntique.masks.main.flush();
      dispatch('interact', { amount: 54, absolutePct: 54 });
      particlePool.spawnBurst(new THREE.Vector3(-0.02, 0.16, 0.12), 12, 0xf6fbff, 0.024, 0.16, 0.14, 0, 1.4);
    }, 650);
  } else if (params.get('clean') === '1') {
    setTimeout(function () {
      if (!activeAntique) return;
      suppressAutoWin = true;
      if (state.key === 'musicbox') {
        dispatch('select_tool', 'vinegar_salt'); dispatch('interact', { amount: 100, zone: 'copper' });
        dispatch('select_tool', 'foil_bath'); dispatch('interact', { amount: 100, zone: 'silver' });
        dispatch('select_tool', 'soap'); dispatch('interact', { amount: 100, zone: 'aluminum' });
        Object.keys(activeAntique.masks).forEach(function (k) { activeAntique.masks[k].fillClean(1.0); });
        if (activeAntique.zoneUniforms && activeAntique.zoneUniforms.silver) {
          activeAntique.zoneUniforms.silver.forEach(function (u) { u.uAutoClean.value = 1.0; });
        }
      } else {
        Object.keys(activeAntique.masks).forEach(function (k) { activeAntique.masks[k].fillClean(1.0); });
        dispatch('interact', { amount: 100, absolutePct: 100 });
      }
      suppressAutoWin = false;
    }, 900);
  } else if (params.get('magnet') === '1' && state.key === 'buddha') {
    setTimeout(function () {
      dispatch('select_tool', 'soap');
      dispatch('interact', { amount: 55 });
      dispatch('select_tool', 'vinegar_salt');
      dispatch('interact', { amount: 85 });
      if (activeAntique && activeAntique.masks.main) activeAntique.masks.main.fillClean(0.85);
      dispatch('select_tool', 'magnet');
      dispatch('interact', { amount: 10 });
      if (activeAntique && activeAntique.magnet) { activeAntique.magnet.visible = true; activeAntique.magnet.position.set(0.148, 0.16, 0.03); }
    }, 900);
  } else if (params.get('cover') === '1') {
    // Clean cover-capture mode: gleaming restored copper kettle in afternoon sunbeams, zero HUD!
    document.querySelector('.hud-top').style.display = 'none';
    document.querySelector('.whisper-slip').style.display = 'none';
    document.querySelector('.paper-dock').style.display = 'none';
    setTimeout(function () {
      suppressAutoWin = true;
      dispatch('interact', { amount: 100, absolutePct: 100 });
      if (activeAntique && activeAntique.masks.main) activeAntique.masks.main.fillClean(1.0);
      suppressAutoWin = false;
    }, 950);
  }

  requestAnimationFrame(loop);
})();
