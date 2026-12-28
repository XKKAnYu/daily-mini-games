/**
 * 《巧手造物》V3 旗舰打样房 — 一号房 · 变色汽水室 (window.Room1Soda)
 * 零“凭空变出” · 零纯色圆柱假液体 · 零丑陋悬浮黑框文字：
 * - 双 Pass Schlick 菲涅尔刻度锥形瓶 + 冰镇汽水瓶（带冷凝水珠 uFrost）
 * - FluidMeniscusShader：凹弯月面 + 滴落环形涟漪 + 3 路同时下沉扩散羽流 + 倾斜晃荡
 * - 按住滴管瓶/按钮：玻璃滴管真实提起、移位、橡胶头捏扁、梨形液滴拉丝坠落
 * - 黄铜小药匙舀取白粉、倾倒微晶雨（柠檬酸入冰水，小苏打入木塞下可溶糯米纸悬斗，杜绝物理穿帮）
 * - 旋紧木塞后可直接在 3D 汽水瓶上左右拖拽摇晃（或长按摇匀），实时驱动黄铜气压表抖动攀升、弹塞喷冷雾、过量泡沫井喷
 */
(function (root) {
  'use strict';

  function phToHex(ph) {
    // Realistic anthocyanin scale: pH 2.5 crimson-rose -> pH 4.5 vibrant magenta -> pH 7.0 royal violet -> pH 8.3 baking-soda teal-blue -> pH 10.0 emerald-teal
    const stops = [
      [2.5, new THREE.Color(0xe61c62)],
      [4.6, new THREE.Color(0xf2428c)],
      [7.0, new THREE.Color(0x6b2ec4)],
      [8.4, new THREE.Color(0x169aa8)],
      [10.2, new THREE.Color(0x20bf7a)]
    ];
    for (let i = 0; i < stops.length - 1; i++) {
      if (ph <= stops[i + 1][0]) {
        const t = Math.max(0, Math.min(1, (ph - stops[i][0]) / (stops[i + 1][0] - stops[i][0])));
        return stops[i][1].clone().lerp(stops[i + 1][1], t);
      }
    }
    return stops[stops.length - 1][1].clone();
  }

  function createRoom1(benchGroup, sharedMats, hooks) {
    const S = window.CraftShaders;
    const g = new THREE.Group();
    benchGroup.add(g);

    const interactiveMeshes = []; // raycast targets for direct 3D manipulation

    // ---- 0. Subtle Background Apothecary Dressing (Test tube rack + amber shelf jars) ----
    const rackG = new THREE.Group();
    rackG.position.set(-0.78, 0, -0.26);
    rackG.rotation.y = 0.28;
    const rackBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.08), sharedMats.matWalnut);
    rackBase.position.y = 0.009; rackBase.castShadow = true; rackG.add(rackBase);
    const rackTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.08), sharedMats.matWalnut);
    rackTop.position.y = 0.13; rackG.add(rackTop);
    [-0.14, 0.14].forEach(function (px) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.13, 10), sharedMats.matWalnut);
      p.position.set(px, 0.07, 0); rackG.add(p);
    });
    const tubeCols = [0x9f45c4, 0x2299aa, 0xe84a7f, 0xd8a84e];
    for (let i = 0; i < 4; i++) {
      const tx = -0.09 + i * 0.06;
      const tMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.013, 0.013, 0.17, 14),
        new THREE.MeshPhysicalMaterial({ color: 0xeff9ff, transparent: true, opacity: 0.34, roughness: 0.08, depthWrite: false })
      );
      tMesh.position.set(tx, 0.095, 0); rackG.add(tMesh);
      const tLiq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0105, 0.0105, 0.065, 12),
        new THREE.MeshStandardMaterial({ color: tubeCols[i], transparent: true, opacity: 0.78, roughness: 0.15 })
      );
      tLiq.position.set(tx, 0.048, 0); rackG.add(tLiq);
    }
    g.add(rackG);

    // Back shelf amber apothecary bottles
    for (let i = 0; i < 4; i++) {
      const bx = -0.45 + i * 0.34;
      const b = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.046, 0.14 + (i % 2) * 0.03, 18),
        new THREE.MeshStandardMaterial({ color: 0x6b3a16, transparent: true, opacity: 0.85, roughness: 0.22 })
      );
      b.position.set(bx, 0.625, -0.96);
      g.add(b);
      const corkS = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.028, 12), new THREE.MeshStandardMaterial({ color: 0xb68250, roughness: 0.9 }));
      corkS.position.set(bx, 0.71 + (i % 2) * 0.015, -0.96);
      g.add(corkS);
    }

    // ---- 1. Left Midground: 500mL Graduated Erlenmeyer Flask + FluidMeniscusShader + Live Caustics ----
    const flaskPos = new THREE.Vector3(-0.30, 0, -0.02);
    const flaskG = new THREE.Group();
    flaskG.position.copy(flaskPos);
    g.add(flaskG);

    // Cork mat under flask
    const corkMatMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.148, 0.01, 28),
      new THREE.MeshStandardMaterial({ color: 0x9c7248, roughness: 0.92 })
    );
    corkMatMesh.position.y = 0.005; corkMatMesh.receiveShadow = true;
    flaskG.add(corkMatMesh);

    const flaskProfile = [
      new THREE.Vector2(0.001, 0.012),
      new THREE.Vector2(0.125, 0.012),
      new THREE.Vector2(0.135, 0.032),
      new THREE.Vector2(0.122, 0.075),
      new THREE.Vector2(0.042, 0.215),
      new THREE.Vector2(0.040, 0.285),
      new THREE.Vector2(0.048, 0.292),
      new THREE.Vector2(0.044, 0.296)
    ];
    const flaskGlass = S.createFresnelGlassGroup(flaskProfile, 40, 0xe8f6ff, true);
    flaskG.add(flaskGlass);

    const cabbageFluid = S.createInteractiveFluid({
      rBot: 0.124,
      rTop: 0.082,
      height: 0.122,
      color: 0x6b2ec4,
      opacity: 0.64
    });
    cabbageFluid.group.position.y = 0.014;
    flaskG.add(cabbageFluid.group);

    // Live colored glass caustic decal on walnut table to the right of left flask!
    const causticMatL = new THREE.MeshBasicMaterial({
      map: S.getCausticsTexture(),
      color: 0x8b46e8,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const causticL = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.22), causticMatL);
    causticL.rotation.x = -Math.PI / 2;
    causticL.position.set(0.16, 0.003, 0.08);
    flaskG.add(causticL);

    // Angled etched brass desk plaque
    const plaqueL = S.createBrassPlaque('紫甘蓝花青素', 0.20);
    plaqueL.position.set(0, 0.025, 0.20);
    flaskG.add(plaqueL);

    // ---- 2. Left Foreground: Two Interactive Amber Dropper Bottles (Vinegar & Baking Soda) + Animated Pipette ----
    const amberGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x7c3e10, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.88, clearcoat: 1.0
    });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1e1d20, roughness: 0.78 });

    function buildDropperBottle(x, z, tag, title, sub, accentHex, kind) {
      const bg = new THREE.Group();
      bg.position.set(x, 0, z);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.046, 0.115, 22), amberGlassMat);
      body.position.y = 0.058; body.castShadow = true; bg.add(body);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.044, 0.028, 22), amberGlassMat);
      sh.position.y = 0.129; bg.add(sh);
      const lbl = S.createCurvedBottleLabel(0.0455, 0.068, title, sub, accentHex);
      lbl.position.y = 0.058; bg.add(lbl);

      // Removable pipette cap assembly (lifts & animates to Erlenmeyer flask!)
      const pip = new THREE.Group();
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.022, 18), rubberMat);
      collar.position.y = 0.15; pip.add(collar);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 14), rubberMat);
      bulb.scale.set(0.95, 1.45, 0.95); bulb.position.y = 0.182; pip.add(bulb);
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0055, 0.0022, 0.105, 12),
        new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.55, roughness: 0.06 })
      );
      stem.position.y = 0.095; pip.add(stem);
      const innerLiq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.0018, 0.048, 10),
        new THREE.MeshBasicMaterial({ color: kind === 'vinegar' ? 0xf6c57a : 0xa5e6df, transparent: true, opacity: 0.85 })
      );
      innerLiq.position.y = 0.072; pip.add(innerLiq);
      bg.add(pip);

      // Generous invisible touch/click collider for direct 3D press-and-hold dripping
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 12), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.12;
      hit.userData = { interact: kind === 'vinegar' ? 'hold_vinegar' : 'hold_alkali' };
      bg.add(hit);
      interactiveMeshes.push(hit);

      g.add(bg);
      return { root: bg, pip: pip, bulb: bulb, restWorld: new THREE.Vector3(x, 0, z), kind: kind };
    }

    const vinegarBottle = buildDropperBottle(-0.62, 0.12, 'vinegar', '白醋', '酸 · H⁺', '#d93872', 'vinegar');
    const alkaliBottle = buildDropperBottle(-0.48, 0.20, 'alkali', '苏打液', '碱 · OH⁻', '#179b8c', 'alkali');

    // Swelling pear-shaped hanging drop & falling drops pool
    const pearGeo = new THREE.SphereGeometry(0.0075, 14, 14);
    pearGeo.scale(0.85, 1.42, 0.85);
    const hangingDrop = new THREE.Mesh(
      pearGeo,
      new THREE.MeshPhysicalMaterial({ color: 0xf4438b, roughness: 0.06, transparent: true, opacity: 0.92 })
    );
    hangingDrop.visible = false;
    g.add(hangingDrop);

    const fallingDrops = []; // { mesh, velY, kind, colorHex }

    // ---- 3. Front-Center: 3D Watercolor pH Reference Strip + Sliding Brass Pointer ----
    const phStripG = new THREE.Group();
    phStripG.position.set(-0.02, 0.004, 0.18);
    const phC = document.createElement('canvas');
    phC.width = 512; phC.height = 112;
    const pctx = phC.getContext('2d');
    pctx.fillStyle = '#f5ead2'; pctx.fillRect(0, 0, 512, 112);
    pctx.strokeStyle = '#9c7d52'; pctx.lineWidth = 4; pctx.strokeRect(4, 4, 504, 104);
    const swatches = [
      ['pH 3', '#e61c62'], ['pH 5', '#f2428c'], ['pH 7', '#6b2ec4'], ['pH 8.5', '#169aa8'], ['pH 10', '#20bf7a']
    ];
    swatches.forEach(function (sw, i) {
      const sx = 24 + i * 94;
      pctx.fillStyle = sw[1];
      pctx.fillRect(sx, 16, 78, 52);
      pctx.fillStyle = '#2d1e10';
      pctx.font = 'bold 20px sans-serif';
      pctx.textAlign = 'center';
      pctx.fillText(sw[0], sx + 39, 92);
    });
    const phTex = new THREE.CanvasTexture(phC);
    phTex.colorSpace = THREE.SRGBColorSpace;
    const phCard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.004, 0.068), new THREE.MeshStandardMaterial({ map: phTex, roughness: 0.85 }));
    phStripG.add(phCard);
    const phPointer = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.022, 4), sharedMats.matBrass);
    phPointer.rotation.x = Math.PI;
    phPointer.position.set(0, 0.016, -0.028);
    phStripG.add(phPointer);
    g.add(phStripG);

    // ---- 4. Right Hero: Chilled Glass Soda Bottle + Brass Pressure Gauge + Cork with Dry Rice-Paper Pouch ----
    const bottleHome = new THREE.Vector3(0.32, 0, 0.02);
    const bottlePivot = new THREE.Group();
    bottlePivot.position.copy(bottleHome);
    g.add(bottlePivot);

    const bottleProfile = [
      new THREE.Vector2(0.001, 0.004),
      new THREE.Vector2(0.105, 0.004),
      new THREE.Vector2(0.112, 0.025),
      new THREE.Vector2(0.112, 0.21),
      new THREE.Vector2(0.044, 0.29),
      new THREE.Vector2(0.042, 0.365),
      new THREE.Vector2(0.050, 0.372),
      new THREE.Vector2(0.044, 0.376)
    ];
    const sodaGlass = S.createFresnelGlassGroup(bottleProfile, 40, 0xdff5ff, false);
    bottlePivot.add(sodaGlass);

    // Chilled rose-amber soda fluid inside bottle (sloshes dynamically when shaken!)
    const sodaFluid = S.createInteractiveFluid({
      rBot: 0.104,
      rTop: 0.104,
      height: 0.185,
      color: 0xe38452,
      opacity: 0.78
    });
    sodaFluid.group.position.y = 0.008;
    bottlePivot.add(sodaFluid.group);

    // Bottom unreacted white powder mound (visual proof of Limiting Reagent!)
    const bottomMound = new THREE.Mesh(
      new THREE.ConeGeometry(0.072, 0.036, 20),
      new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.94 })
    );
    bottomMound.position.y = 0.016;
    bottomMound.scale.set(0.001, 0.001, 0.001);
    bottomMound.visible = false;
    bottlePivot.add(bottomMound);

    // Brass Neck Collar + Side-Mounted Precision Pressure Gauge (0.0 - 3.5 atm)
    const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.051, 0.051, 0.026, 24), sharedMats.matBrass);
    neckCollar.position.y = 0.325; bottlePivot.add(neckCollar);
    const gaugeStem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.095, 14), sharedMats.matBrass);
    gaugeStem.rotation.z = Math.PI / 2;
    gaugeStem.position.set(0.092, 0.325, 0); bottlePivot.add(gaugeStem);

    const gaugeHead = new THREE.Group();
    gaugeHead.position.set(0.145, 0.365, 0);
    const gCase = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.026, 28), sharedMats.matBrass);
    gCase.rotation.x = Math.PI / 2; gaugeHead.add(gCase);

    // Crisp dial texture (0.0 - 3.5 atm, green 1.4-2.4, red 2.7+)
    const gd = document.createElement('canvas');
    gd.width = 256; gd.height = 256;
    const gctx = gd.getContext('2d');
    gctx.fillStyle = '#faf2de'; gctx.beginPath(); gctx.arc(128, 128, 120, 0, Math.PI * 2); gctx.fill();
    // Green optimal arc & Red overflow arc
    gctx.lineWidth = 14;
    gctx.strokeStyle = '#22a666';
    gctx.beginPath(); gctx.arc(128, 128, 92, Math.PI * (0.75 + 1.5 * (1.4 / 3.5)), Math.PI * (0.75 + 1.5 * (2.4 / 3.5))); gctx.stroke();
    gctx.strokeStyle = '#d63031';
    gctx.beginPath(); gctx.arc(128, 128, 92, Math.PI * (0.75 + 1.5 * (2.7 / 3.5)), Math.PI * 2.25); gctx.stroke();
    gctx.fillStyle = '#23160c'; gctx.font = 'bold 24px sans-serif'; gctx.textAlign = 'center';
    [0, 1, 2, 3].forEach(function (v) {
      const a = Math.PI * (0.75 + 1.5 * (v / 3.5));
      gctx.fillText(String(v), 128 + Math.cos(a) * 66, 128 + Math.sin(a) * 66 + 8);
    });
    gctx.font = 'bold 18px sans-serif'; gctx.fillText('ATM', 128, 198);
    const dialTex = new THREE.CanvasTexture(gd);
    dialTex.colorSpace = THREE.SRGBColorSpace;
    const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.049, 28), new THREE.MeshBasicMaterial({ map: dialTex }));
    dialFace.position.z = 0.014; gaugeHead.add(dialFace);

    const gaugeNeedlePivot = new THREE.Group();
    gaugeNeedlePivot.position.z = 0.017;
    const gNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.040, 0.003), new THREE.MeshBasicMaterial({ color: 0xc92a2a }));
    gNeedle.position.y = 0.016;
    gaugeNeedlePivot.add(gNeedle);
    gaugeHead.add(gaugeNeedlePivot);
    bottlePivot.add(gaugeHead);

    // Tapered Cork + Translucent Dry Rice-Paper Soda Pouch underneath!
    const corkGroup = new THREE.Group();
    corkGroup.position.set(0, 0.455, 0); // starts lifted open above bottle neck so player can load powder!
    const corkMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.036, 0.068, 22),
      new THREE.MeshStandardMaterial({ color: 0xba8754, roughness: 0.90 })
    );
    corkMesh.castShadow = true;
    corkGroup.add(corkMesh);

    // Dry rice-paper pouch suspended right under cork holding baking soda (prevents premature fizz!)
    const pouchMat = new THREE.MeshPhysicalMaterial({
      color: 0xfffaf0, transparent: true, opacity: 0.72, roughness: 0.65, side: THREE.DoubleSide
    });
    const ricePouch = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.048, 16, 1, true), pouchMat);
    ricePouch.rotation.x = Math.PI;
    ricePouch.position.y = -0.056;
    corkGroup.add(ricePouch);
    const pouchFill = new THREE.Mesh(
      new THREE.SphereGeometry(0.020, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 })
    );
    pouchFill.scale.set(1, 0.6, 1);
    pouchFill.position.y = -0.054;
    pouchFill.visible = false;
    corkGroup.add(pouchFill);
    bottlePivot.add(corkGroup);

    // Direct 3D drag-to-shake hitbox on soda bottle!
    const bottleHit = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 16), new THREE.MeshBasicMaterial({ visible: false }));
    bottleHit.position.y = 0.21;
    bottleHit.userData = { interact: 'drag_bottle' };
    bottlePivot.add(bottleHit);
    interactiveMeshes.push(bottleHit);

    // Colored caustic patch under soda bottle
    const causticR = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.20),
      new THREE.MeshBasicMaterial({
        map: S.getCausticsTexture(), color: 0xf4a062, transparent: true, opacity: 0.46, depthWrite: false, blending: THREE.AdditiveBlending
      })
    );
    causticR.rotation.x = -Math.PI / 2;
    causticR.position.set(bottleHome.x + 0.16, 0.003, bottleHome.z + 0.08);
    g.add(causticR);

    const plaqueR = S.createBrassPlaque('冰镇中和汽水瓶', 0.22);
    plaqueR.position.set(bottleHome.x, 0.025, bottleHome.z + 0.20);
    g.add(plaqueR);

    // ---- 5. Right Powder Jars (Citric Acid & Baking Soda) + Animated Brass Micro-Scoop ----
    function buildPowderJar(x, z, title, sub, accentHex, interactId) {
      const jg = new THREE.Group();
      jg.position.set(x, 0, z);
      const jarGlass = S.createFresnelGlassGroup([
        new THREE.Vector2(0.001, 0.002), new THREE.Vector2(0.048, 0.002),
        new THREE.Vector2(0.050, 0.088), new THREE.Vector2(0.042, 0.105), new THREE.Vector2(0.046, 0.108)
      ], 24, 0xf2fbff, false);
      jg.add(jarGlass);
      const fill = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.044, 0.062, 18),
        new THREE.MeshStandardMaterial({ color: 0xfaf8f2, roughness: 0.94 })
      );
      fill.position.y = 0.034; jg.add(fill);
      const lbl = S.createCurvedBottleLabel(0.050, 0.054, title, sub, accentHex);
      lbl.position.y = 0.045; jg.add(lbl);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 12), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.07; hit.userData = { interact: interactId };
      jg.add(hit); interactiveMeshes.push(hit);
      g.add(jg);
      return { root: jg, pos: new THREE.Vector3(x, 0.12, z) };
    }
    const citricJar = buildPowderJar(0.62, 0.10, '柠檬酸', '酸晶', '#d97706', 'scoop_citric');
    const sodaJar = buildPowderJar(0.75, 0.20, '小苏打', '碳酸氢钠', '#0e7490', 'scoop_soda');

    // Animated Brass Micro-Scoop
    const scoopG = new THREE.Group();
    const scoopHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.15, 10), sharedMats.matBrass);
    scoopHandle.rotation.z = Math.PI / 2; scoopHandle.position.x = 0.075; scoopG.add(scoopHandle);
    const scoopBowl = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), sharedMats.matBrass);
    scoopG.add(scoopBowl);
    const scoopPowder = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96 }));
    scoopPowder.scale.set(1, 0.55, 1); scoopPowder.position.y = 0.004; scoopPowder.visible = false; scoopG.add(scoopPowder);
    const scoopHome = new THREE.Vector3(0.58, 0.022, 0.34);
    scoopG.position.copy(scoopHome);
    g.add(scoopG);

    // ---- 6. InstancedMesh Champagne Bubbles + Mist + Foam Particles (1 DrawCall Each!) ----
    const BUBBLE_COUNT = 140;
    const bubbleInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.0048, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff8e6, transparent: true, opacity: 0.78 }),
      BUBBLE_COUNT
    );
    bubbleInst.renderOrder = 9;
    bottlePivot.add(bubbleInst);
    const bubbleData = [];
    const dummy = new THREE.Object3D();
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      bubbleData.push({
        a: Math.random() * Math.PI * 2,
        r: Math.sqrt(Math.random()) * 0.094,
        y: 0.015 + Math.random() * 0.165,
        spd: 0.05 + Math.random() * 0.14,
        sz: 0.45 + Math.random() * 1.1
      });
    }

    // Soft mist & foam sprites pool
    const softSprites = [];
    function spawnMistOrFoam(posW, vel, colorHex, sz, maxLife, grav, opacity) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: S.getSoftParticleTexture(), color: colorHex, transparent: true, opacity: opacity || 0.7, depthWrite: false
      }));
      sp.position.copy(posW);
      sp.scale.setScalar(sz);
      sp.renderOrder = 15;
      g.add(sp);
      softSprites.push({ sp: sp, vel: vel.clone(), life: 0, maxLife: maxLife, grav: grav || 0, baseSz: sz, baseOp: opacity || 0.7 });
    }

    // ---- 7. Continuous Animation & Micro-Interaction State ----
    let holdDropKind = null; // 'vinegar' | 'alkali' | null
    let dropTimer = 0;
    let pipetteBlend = 0;
    let activePip = null;
    let scoopAnim = null; // { kind, t, dur }
    let corkY = 0.455;
    let corkVelY = 0;
    let corkSpin = 0;
    let corkX = 0;
    let gaugeAngle = 0;
    let gaugeVel = 0;
    let shakePhase = 0;
    let shakeEnergy = 0;
    let frostAmt = 0;
    let shakeHolding = false;

    function startHoldDrop(kind) {
      holdDropKind = kind;
      activePip = kind === 'vinegar' ? vinegarBottle : alkaliBottle;
      dropTimer = 0.24; // trigger first drop quickly after pipette arrives
    }
    function stopHoldDrop() {
      holdDropKind = null;
    }

    function playScoopAnim(kind) {
      scoopAnim = { kind: kind, t: 0, dur: 0.85, poured: false };
      scoopPowder.visible = true;
    }

    function addShakeImpulse(strength) {
      shakeEnergy = Math.min(1.6, shakeEnergy + strength);
    }

    function setShakeHold(active) {
      shakeHolding = !!active;
    }

    function resetVisuals() {
      corkY = 0.455; corkVelY = 0; corkSpin = 0; corkX = 0;
      corkGroup.position.set(0, corkY, 0);
      corkGroup.rotation.set(0, 0, 0);
      ricePouch.visible = true;
      pouchFill.visible = false;
      frostAmt = 0;
      sodaGlass.userData.frontMat.uniforms.uFrost.value = 0;
      sodaGlass.userData.backMat.uniforms.uFrost.value = 0;
      shakeEnergy = 0;
      cabbageFluid.uniforms.uBaseColor.value.setHex(0x6b2ec4);
      cabbageFluid.uniforms.uTargetColor.value.setHex(0x6b2ec4);
    }

    function spawnFallingDrop(kind) {
      const isAcid = (kind === 'vinegar');
      const colHex = isAcid ? 0xf63b86 : 0x16b8a6;
      const d = new THREE.Mesh(
        pearGeo,
        new THREE.MeshPhysicalMaterial({ color: colHex, roughness: 0.05, transparent: true, opacity: 0.94 })
      );
      d.position.set(flaskPos.x + (Math.random() - 0.5) * 0.012, 0.315, flaskPos.z + (Math.random() - 0.5) * 0.012);
      g.add(d);
      fallingDrops.push({ mesh: d, velY: -0.05, kind: kind, colHex: colHex });
    }

    function update(dt, st) {
      // 1. Pipette glide, rubber squeeze & continuous pear-drop dripping!
      if (holdDropKind && activePip) {
        pipetteBlend = Math.min(1, pipetteBlend + dt * 5.2);
      } else {
        pipetteBlend = Math.max(0, pipetteBlend - dt * 4.2);
      }
      if (activePip) {
        const rest = activePip.restWorld;
        const targetPos = new THREE.Vector3(flaskPos.x - rest.x, 0.275, flaskPos.z - rest.z);
        const smooth = pipetteBlend * pipetteBlend * (3 - 2 * pipetteBlend);
        activePip.pip.position.lerpVectors(new THREE.Vector3(0, 0, 0), targetPos, smooth);
        activePip.pip.rotation.z = -0.18 * smooth;

        if (holdDropKind && pipetteBlend > 0.88) {
          dropTimer += dt;
          // Rubber bulb gently squeezes inward as drop swells!
          const cycle = (dropTimer % 0.42) / 0.42;
          const squeeze = Math.sin(cycle * Math.PI);
          activePip.bulb.scale.set(0.95 - squeeze * 0.22, 1.45, 0.95 - squeeze * 0.22);
          hangingDrop.visible = true;
          hangingDrop.material.color.setHex(holdDropKind === 'vinegar' ? 0xf63b86 : 0x16b8a6);
          hangingDrop.position.set(flaskPos.x, 0.328 - cycle * 0.012, flaskPos.z);
          hangingDrop.scale.setScalar(0.35 + cycle * 0.78);
          if (dropTimer >= 0.42) {
            dropTimer = 0;
            spawnFallingDrop(holdDropKind);
          }
        } else {
          activePip.bulb.scale.set(0.95, 1.45, 0.95);
          hangingDrop.visible = false;
        }
      }

      // 2. Falling droplets -> splash ripples + sinking diffusion plume!
      const liquidSurfaceY = 0.136;
      for (let i = fallingDrops.length - 1; i >= 0; i--) {
        const fd = fallingDrops[i];
        fd.velY -= 2.8 * dt;
        fd.mesh.position.y += fd.velY * dt;
        if (fd.mesh.position.y <= liquidSurfaceY) {
          g.remove(fd.mesh);
          fallingDrops.splice(i, 1);
          // Notify engine one real droplet landed!
          if (hooks && hooks.onDropLanded) {
            const newSt = hooks.onDropLanded(fd.kind);
            const eqCol = phToHex(newSt ? newSt.ph : st.ph);
            cabbageFluid.triggerDropHit(fd.colHex, eqCol);
          }
        }
      }

      // 3. Update cabbage fluid shader, walnut caustics & 3D pH pointer
      const targetPhCol = phToHex(st.ph);
      cabbageFluid.uniforms.uTargetColor.value.copy(targetPhCol);
      cabbageFluid.update(dt);
      causticMatL.color.lerp(cabbageFluid.uniforms.uBaseColor.value, Math.min(1, dt * 4));
      const phNorm = Math.max(0, Math.min(1, (st.ph - 2.5) / 7.8));
      const targetPtrX = -0.11 + phNorm * 0.22;
      phPointer.position.x += (targetPtrX - phPointer.position.x) * Math.min(1, dt * 8);

      // 4. Brass micro-scoop powder pouring animation
      if (scoopAnim) {
        scoopAnim.t += dt;
        const u = Math.min(1, scoopAnim.t / scoopAnim.dur);
        const src = scoopAnim.kind === 'citric' ? citricJar.pos : sodaJar.pos;
        const dst = new THREE.Vector3(bottleHome.x, scoopAnim.kind === 'citric' ? 0.40 : 0.44, bottleHome.z);
        if (u < 0.45) {
          const k = u / 0.45;
          scoopG.position.lerpVectors(src, dst, k * k * (3 - 2 * k));
          scoopG.position.y += Math.sin(k * Math.PI) * 0.08;
          scoopG.rotation.z = 0;
        } else if (u < 0.72) {
          const k = (u - 0.45) / 0.27;
          scoopG.position.copy(dst);
          scoopG.rotation.z = -1.1 * Math.sin(k * Math.PI);
          if (!scoopAnim.poured && k > 0.25) {
            scoopAnim.poured = true;
            scoopPowder.visible = false;
            // Sparkling crystal powder shower!
            for (let p = 0; p < 18; p++) {
              spawnMistOrFoam(
                new THREE.Vector3(dst.x + (Math.random() - 0.5) * 0.018, dst.y - 0.01, dst.z + (Math.random() - 0.5) * 0.018),
                new THREE.Vector3((Math.random() - 0.5) * 0.04, -0.32 - Math.random() * 0.18, (Math.random() - 0.5) * 0.04),
                0xffffff, 0.014, 0.52, -1.6, 0.92
              );
            }
          }
        } else {
          const k = (u - 0.72) / 0.28;
          scoopG.position.lerpVectors(dst, scoopHome, k);
          scoopG.rotation.z = 0;
        }
        if (u >= 1) { scoopAnim = null; scoopG.position.copy(scoopHome); scoopG.rotation.z = 0; }
      }

      // 5. Cork sealing, rice-paper pouch fill, bottle shaking & liquid slosh!
      pouchFill.visible = (st.soda > 0) && !st.shaken;
      pouchFill.scale.setScalar(0.55 + Math.min(5, st.soda) * 0.14);
      ricePouch.visible = !st.shaken;

      // Visible unreacted bottom mound (citric before shaking, or excess imbalanced powder after shaking!)
      const excess = st.shaken ? Math.abs(st.citric - st.soda) : st.citric;
      if (excess > 0) {
        bottomMound.visible = true;
        const mScale = 0.45 + Math.min(5, excess) * 0.16;
        bottomMound.scale.lerp(new THREE.Vector3(mScale, mScale * 0.9, mScale), Math.min(1, dt * 6));
      } else {
        bottomMound.visible = false;
      }

      if (shakeHolding && st.sealed && !st.corkPopped && !st.foamOverflow) {
        shakeEnergy = Math.min(1.4, shakeEnergy + dt * 3.2);
        if (hooks && hooks.onShakeProgress) hooks.onShakeProgress(dt * 0.72);
      }

      if (shakeEnergy > 0.01) {
        shakePhase += dt * 22.0;
        const tilt = Math.sin(shakePhase) * 0.24 * Math.min(1, shakeEnergy);
        bottlePivot.rotation.z = tilt;
        bottlePivot.position.x = bottleHome.x + Math.sin(shakePhase) * 0.035 * Math.min(1, shakeEnergy);
        sodaFluid.uniforms.uTilt.value.set(-tilt * 0.55, Math.cos(shakePhase) * 0.04 * shakeEnergy);
        shakeEnergy = Math.max(0, shakeEnergy - dt * 1.9);
      } else {
        bottlePivot.rotation.z *= Math.max(0, 1 - dt * 10);
        bottlePivot.position.x += (bottleHome.x - bottlePivot.position.x) * Math.min(1, dt * 10);
        sodaFluid.uniforms.uTilt.value.multiplyScalar(Math.max(0, 1 - dt * 8));
      }
      sodaFluid.update(dt);

      // Cork motion (open / sealed / slight nudge / POPPED!)
      if (st.corkPopped || st.foamOverflow) {
        if (corkVelY === 0 && corkY < 0.42) {
          corkVelY = st.foamOverflow ? 3.2 : 2.55;
        }
        corkY += corkVelY * dt;
        corkVelY -= 6.8 * dt;
        corkX = Math.min(0.26, corkX + dt * 0.52);
        corkSpin += dt * 6.5;
        if (corkY < 0.036) { corkY = 0.036; corkVelY = Math.abs(corkVelY) * 0.28; if (corkVelY < 0.15) corkVelY = 0; }
        corkGroup.position.set(corkX, corkY, 0.04);
        corkGroup.rotation.z = corkSpin;

        // Cool adiabatic white mist rising from bottle neck on optimal POP!
        if (st.corkPopped && Math.random() < 0.45) {
          spawnMistOrFoam(
            new THREE.Vector3(bottleHome.x + (Math.random() - 0.5) * 0.03, 0.39, bottleHome.z + (Math.random() - 0.5) * 0.03),
            new THREE.Vector3((Math.random() - 0.5) * 0.06, 0.24 + Math.random() * 0.14, (Math.random() - 0.5) * 0.06),
            0xeff7ff, 0.075, 1.35, 0.04, 0.34
          );
        }
        // Thick foaming eruption fountain on overdose!
        if (st.foamOverflow && Math.random() < 0.72) {
          spawnMistOrFoam(
            new THREE.Vector3(bottleHome.x + (Math.random() - 0.5) * 0.03, 0.38, bottleHome.z + (Math.random() - 0.5) * 0.03),
            new THREE.Vector3((Math.random() - 0.5) * 0.46, 0.58 + Math.random() * 0.52, (Math.random() - 0.5) * 0.46),
            0xfffaf0, 0.055, 1.15, -2.0, 0.85
          );
        }
        // Chilled condensation micro-droplets bloom on bottle wall!
        if (st.corkPopped) {
          frostAmt = Math.min(1.0, frostAmt + dt * 0.45);
          sodaGlass.userData.frontMat.uniforms.uFrost.value = frostAmt;
          sodaGlass.userData.backMat.uniforms.uFrost.value = frostAmt * 0.5;
        }
      } else {
        const targetCorkY = st.sealed ? (st.pressure > 0.5 && st.pressure < 1.3 ? 0.392 : 0.378) : 0.465;
        corkY += (targetCorkY - corkY) * Math.min(1, dt * 10);
        corkGroup.position.set(0, corkY, 0);
        corkGroup.rotation.set(0, 0, 0);
      }

      // 6. Spring-damped Brass Pressure Gauge Needle!
      const pNorm = Math.min(1.05, (st.livePressure || st.pressure || 0) / 3.5);
      // 0 atm at +2.35 rad, 3.5 atm at -2.35 rad
      const targetAngle = 2.35 - pNorm * 4.70 + (shakeEnergy > 0.1 ? (Math.random() - 0.5) * 0.18 : 0);
      const acc = (targetAngle - gaugeAngle) * 58 - gaugeVel * 8.5;
      gaugeVel += acc * dt;
      gaugeAngle += gaugeVel * dt;
      gaugeNeedlePivot.rotation.z = gaugeAngle;

      // 7. InstancedMesh Champagne CO2 Bubbles inside Soda Bottle!
      const fizzIntensity = st.corkPopped ? 1.0 : (st.foamOverflow ? 1.4 : Math.min(1, (st.livePressure || st.pressure || 0) / 1.6));
      for (let i = 0; i < BUBBLE_COUNT; i++) {
        const b = bubbleData[i];
        const active = (i < Math.floor(BUBBLE_COUNT * Math.max(0.08, fizzIntensity)));
        if (!active) {
          dummy.scale.setScalar(0.0001);
        } else {
          b.y += b.spd * (0.25 + fizzIntensity * 1.4) * dt;
          if (b.y > 0.185) { b.y = 0.014; b.a = Math.random() * Math.PI * 2; }
          const spiral = b.a + b.y * 12;
          dummy.position.set(Math.cos(spiral) * b.r, b.y, Math.sin(spiral) * b.r);
          dummy.scale.setScalar(b.sz * (0.65 + fizzIntensity * 0.5));
        }
        dummy.updateMatrix();
        bubbleInst.setMatrixAt(i, dummy.matrix);
      }
      bubbleInst.instanceMatrix.needsUpdate = true;

      // 8. Update soft mist / foam sprites
      for (let i = softSprites.length - 1; i >= 0; i--) {
        const s = softSprites[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          g.remove(s.sp);
          s.sp.material.dispose();
          softSprites.splice(i, 1);
          continue;
        }
        s.vel.y += s.grav * dt;
        s.sp.position.addScaledVector(s.vel, dt);
        const k = s.life / s.maxLife;
        s.sp.scale.setScalar(s.baseSz * (0.7 + k * 1.6));
        s.sp.material.opacity = s.baseOp * (1 - k);
      }
    }

    return {
      group: g,
      interactiveMeshes: interactiveMeshes,
      startHoldDrop: startHoldDrop,
      stopHoldDrop: stopHoldDrop,
      playScoopAnim: playScoopAnim,
      addShakeImpulse: addShakeImpulse,
      setShakeHold: setShakeHold,
      resetVisuals: resetVisuals,
      triggerDemoState: function () {
        // Trigger a gorgeous live mid-plume + popped cork demo frame for instant verification!
        cabbageFluid.triggerDropHit(0xff2d82, phToHex(3.4));
        for (let step = 0; step < 18; step++) cabbageFluid.update(0.055);
        corkY = 0.48; corkVelY = 0.6; corkX = 0.05; corkSpin = 0.35;
        frostAmt = 0.90;
        sodaGlass.userData.frontMat.uniforms.uFrost.value = 0.90;
        for (let k = 0; k < 10; k++) {
          spawnMistOrFoam(
            new THREE.Vector3(bottleHome.x + (Math.random() - 0.5) * 0.04, 0.39 + k * 0.015, bottleHome.z),
            new THREE.Vector3(0, 0.12, 0), 0xeff7ff, 0.085, 2.0, 0.01, 0.38
          );
        }
      },
      update: update
    };
  }

  root.Room1Soda = {
    createRoom1: createRoom1,
    phToHex: phToHex
  };
})(window);
