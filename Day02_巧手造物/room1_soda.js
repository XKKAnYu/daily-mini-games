/**
 * 《巧手造物》V3.5 旗舰工位 — 1 号台 · 西窗调色台《变色汽水》(window.Room1Soda)
 * 严格对齐精修立绘构图与材质质感：
 * - 影棚级双 Pass Schlick 菲涅尔硼硅锥形瓶 & 冰镇汽水瓶（带窗光竖条反光、厚底折光环、细密冷凝水珠）
 * - FluidMeniscusShader + 水墨旋涡羽流（告别散点，呈现真实下沉翻涌的玫红/青蓝羽流）
 * - 精密车削黄铜气压表总成（瓶颈黄铜箍 + 六角螺母 + 侧向气阀旋钮 + 凹陷表盘 + 玻璃表镜）
 * - 天然多孔软木塞（Canvas 过程软木树皮贴图 + 凹凸法线）+ 底部干态糯米纸小苏打悬斗
 * - 240 粒细密香槟微泡 InstancedMesh + 细长冷雾卷流 + 桌面彩色焦散 + 水彩 pH 试纸条 + 复古黄铜药匙
 */
(function (root) {
  'use strict';

  function phToHex(ph) {
    // Scientifically accurate anthocyanin scale for white vinegar (pH ~2.5) to baking soda water (max pH ~8.5)
    const stops = [
      [2.5, new THREE.Color(0xd9185c)], // White vinegar acid: cherry crimson-rose
      [4.5, new THREE.Color(0xe03a84)], // Weak acid: vibrant magenta
      [7.0, new THREE.Color(0x5b20b8)], // Neutral purple cabbage juice: royal violet
      [8.0, new THREE.Color(0x1a7ec2)], // Mild alkali: cerulean sapphire blue
      [8.5, new THREE.Color(0x1494b4)]  // Saturated baking soda (NaHCO3 max pH ~8.5): peacock blue-teal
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

    const interactiveMeshes = [];
    const corkTex = S.getCorkTextures();
    const matCork = new THREE.MeshStandardMaterial({
      map: corkTex.map, bumpMap: corkTex.bumpMap, bumpScale: 0.015,
      roughness: 0.92, metalness: 0.01
    });
    const matOak = sharedMats.matOakTop || sharedMats.matWalnut;
    const matDarkWood = sharedMats.matBeam || sharedMats.matWalnut;

    // ---- 0. Artisan Background Dressing on Counter (Oak Test-Tube Rack + Brass Retort Stand) ----
    const rackG = new THREE.Group();
    rackG.position.set(-0.62, 0, -0.22);
    rackG.rotation.y = 0.32;
    const rackBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.016, 0.072), matOak);
    rackBase.position.y = 0.008; rackBase.castShadow = true; rackBase.receiveShadow = true; rackG.add(rackBase);
    const rackMid = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.012, 0.068), matOak);
    rackMid.position.y = 0.115; rackG.add(rackMid);
    [-0.125, 0.125].forEach(function (px) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.135, 0.064), matOak);
      p.position.set(px, 0.072, 0); rackG.add(p);
    });
    for (let i = 0; i < 4; i++) {
      const tx = -0.082 + i * 0.055;
      const tMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.165, 16),
        new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.36, roughness: 0.06, clearcoat: 1.0, depthWrite: false })
      );
      tMesh.position.set(tx, 0.092, 0); rackG.add(tMesh);
      const tCork = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.010, 0.022, 12), matCork);
      tCork.position.set(tx, 0.178, 0); rackG.add(tCork);
    }
    g.add(rackG);

    // Subtle brass retort ring-stand + glass bulb flask in back-center depth (matches concept art background!)
    const standG = new THREE.Group();
    standG.position.set(0.02, 0, -0.34);
    const sBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 0.10), matDarkWood);
    sBase.position.y = 0.007; standG.add(sBase);
    const sRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.36, 10), sharedMats.matBrass);
    sRod.position.set(-0.045, 0.185, 0); standG.add(sRod);
    const sRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0035, 8, 20), sharedMats.matBrass);
    sRing.rotation.x = Math.PI / 2; sRing.position.set(0.01, 0.14, 0); standG.add(sRing);
    const sArm = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.055, 8), sharedMats.matBrass);
    sArm.rotation.z = Math.PI / 2; sArm.position.set(-0.02, 0.14, 0); standG.add(sArm);
    const bgFlask = S.createFresnelGlassGroup([
      new THREE.Vector2(0.001, 0.002), new THREE.Vector2(0.044, 0.002),
      new THREE.Vector2(0.052, 0.035), new THREE.Vector2(0.018, 0.105), new THREE.Vector2(0.020, 0.145)
    ], 22, 0xf0f8ff, false);
    bgFlask.position.set(0.01, 0.142, 0); standG.add(bgFlask);
    g.add(standG);

    // ---- 1. Left Hero: 500mL Graduated Borosilicate Erlenmeyer Flask + Live Caustics ----
    const flaskPos = new THREE.Vector3(-0.22, 0, -0.01);
    const flaskG = new THREE.Group();
    flaskG.position.copy(flaskPos);
    g.add(flaskG);

    const flaskProfile = [
      new THREE.Vector2(0.001, 0.002),
      new THREE.Vector2(0.108, 0.002),
      new THREE.Vector2(0.118, 0.018),
      new THREE.Vector2(0.110, 0.055),
      new THREE.Vector2(0.036, 0.195),
      new THREE.Vector2(0.034, 0.258),
      new THREE.Vector2(0.043, 0.264),
      new THREE.Vector2(0.038, 0.269)
    ];
    const flaskGlass = S.createFresnelGlassGroup(flaskProfile, 44, 0xeaf6ff, true);
    flaskG.add(flaskGlass);
    flaskG.add(S.createContactShadow(0.125, 0.125, 0.68));

    const cabbageFluid = S.createInteractiveFluid({
      rBot: 0.110,
      rTop: 0.072,
      height: 0.106,
      color: 0x5b20b8,
      opacity: 0.72
    });
    cabbageFluid.group.position.y = 0.006;
    flaskG.add(cabbageFluid.group);

    // Warm violet/magenta sun-refracted glass caustic cast to the right onto honey-oak tabletop!
    const causticMatL = new THREE.MeshBasicMaterial({
      map: S.getCausticsTexture(),
      color: 0x8d48ec,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const causticL = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.19), causticMatL);
    causticL.rotation.x = -Math.PI / 2;
    causticL.position.set(0.14, 0.002, 0.06);
    flaskG.add(causticL);

    // ---- 2. Left Foreground: Interactive Amber Dropper Bottles (Vinegar & Baking Soda) ----
    const amberGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x7a3b0e, roughness: 0.10, metalness: 0.04, transparent: true, opacity: 0.90, clearcoat: 1.0, clearcoatRoughness: 0.06
    });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1b1a1d, roughness: 0.80 });

    function buildDropperBottle(x, z, title, sub, accentHex, kind) {
      const bg = new THREE.Group();
      bg.position.set(x, 0, z);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.095, 24), amberGlassMat);
      body.position.y = 0.048; body.castShadow = true; bg.add(body);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.036, 0.024, 24), amberGlassMat);
      sh.position.y = 0.107; bg.add(sh);
      const lbl = S.createCurvedBottleLabel(0.0375, 0.056, title, sub, accentHex);
      lbl.position.y = 0.048; bg.add(lbl);

      // Removable graceful glass pipette cap assembly (tilts diagonally over flask when held!)
      const pip = new THREE.Group();
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.018, 20), rubberMat);
      collar.position.y = 0.125; pip.add(collar);
      // Ribbed collar detail
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.0185, 0.0022, 8, 20), rubberMat);
      rib.rotation.x = Math.PI / 2; rib.position.y = 0.125; pip.add(rib);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 16, 14), rubberMat);
      bulb.scale.set(0.92, 1.48, 0.92); bulb.position.y = 0.152; pip.add(bulb);
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0048, 0.0018, 0.098, 12),
        new THREE.MeshPhysicalMaterial({ color: 0xf6fbff, transparent: true, opacity: 0.56, roughness: 0.05, clearcoat: 1.0 })
      );
      stem.position.y = 0.076; pip.add(stem);
      // Scientifically accurate COLORLESS clear liquid inside pipette (both white vinegar & baking soda water are colorless!)
      const innerLiq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0036, 0.0014, 0.046, 10),
        new THREE.MeshPhysicalMaterial({ color: 0xf4faff, transparent: true, opacity: 0.48, roughness: 0.04, clearcoat: 1.0 })
      );
      innerLiq.position.y = 0.054; pip.add(innerLiq);
      bg.add(pip);
      bg.add(S.createContactShadow(0.046, 0.046, 0.62));

      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 12), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.11;
      hit.userData = { interact: kind === 'vinegar' ? 'hold_vinegar' : 'hold_alkali' };
      bg.add(hit);
      interactiveMeshes.push(hit);

      g.add(bg);
      return { root: bg, pip: pip, bulb: bulb, restWorld: new THREE.Vector3(x, 0, z), kind: kind };
    }

    const vinegarBottle = buildDropperBottle(-0.48, 0.14, '白醋', '无色·酸', '#a8345c', 'vinegar');
    const alkaliBottle = buildDropperBottle(-0.37, 0.22, '小苏打水', '无色·弱碱', '#167596', 'alkali');

    // Scientifically accurate COLORLESS crystal-clear water droplet material (zero fake pink/green dye in mid-air!)
    const clearDropMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4faff, roughness: 0.03, metalness: 0.05, transparent: true, opacity: 0.68, clearcoat: 1.0, clearcoatRoughness: 0.02
    });
    const pearGeo = new THREE.SphereGeometry(0.0062, 14, 14);
    pearGeo.scale(0.82, 1.46, 0.82);
    const hangingDrop = new THREE.Mesh(pearGeo, clearDropMat);
    hangingDrop.visible = false;
    g.add(hangingDrop);

    const fallingDrops = [];

    // ---- 3. Front-Center: Hand-Painted Accurate Watercolor pH Strip (pH 2.5 .. 8.5) + Brass Pointer ----
    const phStripG = new THREE.Group();
    phStripG.position.set(-0.04, 0.0025, 0.15);
    phStripG.rotation.y = 0.08;
    const phC = document.createElement('canvas');
    phC.width = 512; phC.height = 112;
    const pctx = phC.getContext('2d');
    pctx.fillStyle = '#f6edd9'; pctx.fillRect(0, 0, 512, 112);
    pctx.strokeStyle = 'rgba(130, 104, 70, 0.35)'; pctx.lineWidth = 3; pctx.strokeRect(3, 3, 506, 106);
    const swatches = [
      ['2.5', '#d9185c'], ['4.5', '#e03a84'], ['7.0', '#6a38c4'], ['8.0', '#1a7ec2'], ['8.5', '#1494b4']
    ];
    swatches.forEach(function (sw, i) {
      const sx = 24 + i * 94;
      pctx.fillStyle = sw[1];
      pctx.globalAlpha = 0.86;
      pctx.fillRect(sx, 16, 76, 54);
      pctx.globalAlpha = 1.0;
      pctx.fillStyle = '#473422';
      pctx.font = 'bold 20px Georgia, serif';
      pctx.textAlign = 'center';
      pctx.fillText('pH ' + sw[0], sx + 38, 94);
    });
    const phTex = new THREE.CanvasTexture(phC);
    phTex.colorSpace = THREE.SRGBColorSpace;
    const phCard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.003, 0.056), new THREE.MeshStandardMaterial({ map: phTex, roughness: 0.88 }));
    phCard.receiveShadow = true;
    phStripG.add(phCard);
    const phPointer = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.018, 4), sharedMats.matBrass);
    phPointer.rotation.x = Math.PI;
    phPointer.position.set(0, 0.014, -0.024);
    phStripG.add(phPointer);
    g.add(phStripG);

    // ---- 4. Right Hero: Chilled Glass Soda Bottle + Machined Brass Gauge + Natural Porous Cork ----
    const bottleHome = new THREE.Vector3(0.21, 0, 0.02);
    const bottlePivot = new THREE.Group();
    bottlePivot.position.copy(bottleHome);
    g.add(bottlePivot);

    const bottleProfile = [
      new THREE.Vector2(0.001, 0.002),
      new THREE.Vector2(0.095, 0.002),
      new THREE.Vector2(0.104, 0.022),
      new THREE.Vector2(0.104, 0.205),
      new THREE.Vector2(0.039, 0.278),
      new THREE.Vector2(0.037, 0.345),
      new THREE.Vector2(0.044, 0.352),
      new THREE.Vector2(0.044, 0.360),
      new THREE.Vector2(0.038, 0.363)
    ];
    const sodaGlass = S.createFresnelGlassGroup(bottleProfile, 44, 0xe4f6ff, false);
    bottlePivot.add(sodaGlass);
    bottlePivot.add(S.createContactShadow(0.118, 0.118, 0.72));

    // Warm backlit rose-amber soda fluid inside bottle
    const sodaFluid = S.createInteractiveFluid({
      rBot: 0.097,
      rTop: 0.097,
      height: 0.185,
      color: 0xd96b48,
      opacity: 0.78
    });
    sodaFluid.group.position.y = 0.007;
    bottlePivot.add(sodaFluid.group);

    // Bottom unreacted white powder mound (Limiting Reagent visual proof)
    const bottomMound = new THREE.Mesh(
      new THREE.ConeGeometry(0.064, 0.032, 20),
      new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.94 })
    );
    bottomMound.position.y = 0.015;
    bottomMound.scale.set(0.001, 0.001, 0.001);
    bottomMound.visible = false;
    bottlePivot.add(bottomMound);

    // ---- Machined Multi-Part Brass Pressure Gauge Assembly (matches concept art!) ----
    const brassCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0455, 0.0465, 0.030, 28), sharedMats.matBrass);
    brassCollar.position.y = 0.308; brassCollar.castShadow = true; bottlePivot.add(brassCollar);
    // Upper/lower chamfered brass collar rims
    [0.323, 0.293].forEach(function (ry) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0455, 0.0028, 8, 28), sharedMats.matBrass);
      ring.rotation.x = Math.PI / 2; ring.position.y = ry; bottlePivot.add(ring);
    });
    // Tiny front brass rivets on collar
    [-0.018, 0.018].forEach(function (rx) {
      const riv = new THREE.Mesh(new THREE.SphereGeometry(0.0038, 10, 8), sharedMats.matBrass);
      riv.position.set(rx, 0.308, 0.046); bottlePivot.add(riv);
    });
    // Hex union nut + lateral brass pressure tube + knurled right-hand pressure valve wheel!
    const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.018, 6), sharedMats.matBrass);
    hexNut.rotation.z = Math.PI / 2; hexNut.position.set(0.056, 0.308, 0); bottlePivot.add(hexNut);
    const gaugePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.108, 16), sharedMats.matBrass);
    gaugePipe.rotation.z = Math.PI / 2; gaugePipe.position.set(0.112, 0.308, 0); bottlePivot.add(gaugePipe);
    const teeBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.032, 14), sharedMats.matBrass);
    teeBlock.position.set(0.118, 0.322, 0); bottlePivot.add(teeBlock);
    // Knurled brass pressure-release valve wheel on right tip!
    const valveWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.011, 20), sharedMats.matBrass);
    valveWheel.rotation.z = Math.PI / 2; valveWheel.position.set(0.168, 0.308, 0); bottlePivot.add(valveWheel);
    const valveHub = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.016, 12), sharedMats.matCopper);
    valveHub.rotation.z = Math.PI / 2; valveHub.position.set(0.172, 0.308, 0); bottlePivot.add(valveHub);

    // Precision Round Brass Pressure Gauge sitting cleanly atop T-junction
    const gaugeHead = new THREE.Group();
    gaugeHead.position.set(0.118, 0.388, 0);
    const gCase = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.049, 0.024, 32), sharedMats.matBrass);
    gCase.rotation.x = Math.PI / 2; gCase.castShadow = true; gaugeHead.add(gCase);
    const gBezel = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.0045, 10, 32), sharedMats.matBrass);
    gBezel.position.z = 0.012; gaugeHead.add(gBezel);

    // Crisp vintage cream dial face with fine radial ticks
    const gd = document.createElement('canvas'); gd.width = 256; gd.height = 256;
    const gctx = gd.getContext('2d');
    const rg = gctx.createRadialGradient(128, 128, 12, 128, 128, 122);
    rg.addColorStop(0, '#fffaf0'); rg.addColorStop(0.85, '#f4e7cb'); rg.addColorStop(1, '#dac69c');
    gctx.fillStyle = rg; gctx.beginPath(); gctx.arc(128, 128, 122, 0, Math.PI * 2); gctx.fill();
    gctx.lineWidth = 11;
    gctx.strokeStyle = '#259e62';
    gctx.beginPath(); gctx.arc(128, 128, 94, Math.PI * (0.75 + 1.5 * (1.4 / 3.5)), Math.PI * (0.75 + 1.5 * (2.4 / 3.5))); gctx.stroke();
    gctx.strokeStyle = '#c9322c';
    gctx.beginPath(); gctx.arc(128, 128, 94, Math.PI * (0.75 + 1.5 * (2.7 / 3.5)), Math.PI * 2.25); gctx.stroke();
    // Fine tick marks
    for (let t = 0; t <= 14; t++) {
      const a = Math.PI * (0.75 + 1.5 * (t / 14));
      const major = (t % 2 === 0);
      gctx.strokeStyle = '#2e2012'; gctx.lineWidth = major ? 3.5 : 2;
      gctx.beginPath();
      gctx.moveTo(128 + Math.cos(a) * (major ? 78 : 84), 128 + Math.sin(a) * (major ? 78 : 84));
      gctx.lineTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102);
      gctx.stroke();
    }
    gctx.fillStyle = '#26180c'; gctx.font = 'bold 22px Georgia, serif'; gctx.textAlign = 'center';
    [0, 1, 2, 3].forEach(function (v) {
      const a = Math.PI * (0.75 + 1.5 * (v / 3.5));
      gctx.fillText(String(v), 128 + Math.cos(a) * 60, 128 + Math.sin(a) * 60 + 7);
    });
    gctx.font = 'bold 16px sans-serif'; gctx.fillText('ATM', 128, 198);
    const dialTex = new THREE.CanvasTexture(gd);
    dialTex.colorSpace = THREE.SRGBColorSpace;
    const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.044, 32), new THREE.MeshBasicMaterial({ map: dialTex }));
    dialFace.position.z = 0.0125; gaugeHead.add(dialFace);

    const gaugeNeedlePivot = new THREE.Group();
    gaugeNeedlePivot.position.z = 0.015;
    const gNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.0038, 0.036, 0.002), new THREE.MeshBasicMaterial({ color: 0xb82424 }));
    gNeedle.position.y = 0.014;
    const gPin = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.004, 12), sharedMats.matBrass);
    gPin.rotation.x = Math.PI / 2;
    gaugeNeedlePivot.add(gNeedle, gPin);
    gaugeHead.add(gaugeNeedlePivot);

    // Glossy glass crystal cover over gauge face
    const gCrystal = new THREE.Mesh(
      new THREE.CircleGeometry(0.045, 28),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.04, clearcoat: 1.0, depthWrite: false })
    );
    gCrystal.position.z = 0.017; gaugeHead.add(gCrystal);
    bottlePivot.add(gaugeHead);

    // ---- Tapered Natural Porous Cork + Translucent Dry Rice-Paper Soda Pouch ----
    const corkGroup = new THREE.Group();
    corkGroup.position.set(0, 0.435, 0);
    const corkProfile = [
      new THREE.Vector2(0.001, -0.032),
      new THREE.Vector2(0.029, -0.032),
      new THREE.Vector2(0.032, -0.027),
      new THREE.Vector2(0.039,  0.027),
      new THREE.Vector2(0.035,  0.033),
      new THREE.Vector2(0.001,  0.033)
    ];
    const corkMesh = new THREE.Mesh(new THREE.LatheGeometry(corkProfile, 26), matCork);
    corkMesh.castShadow = true;
    corkGroup.add(corkMesh);

    const pouchMat = new THREE.MeshPhysicalMaterial({
      color: 0xfffaf0, transparent: true, opacity: 0.68, roughness: 0.65, side: THREE.DoubleSide
    });
    const ricePouch = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.044, 16, 1, true), pouchMat);
    ricePouch.rotation.x = Math.PI;
    ricePouch.position.y = -0.052;
    corkGroup.add(ricePouch);
    const pouchFill = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 })
    );
    pouchFill.scale.set(1, 0.6, 1);
    pouchFill.position.y = -0.050;
    pouchFill.visible = false;
    corkGroup.add(pouchFill);
    bottlePivot.add(corkGroup);

    const bottleHit = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.40, 16), new THREE.MeshBasicMaterial({ visible: false }));
    bottleHit.position.y = 0.20;
    bottleHit.userData = { interact: 'drag_bottle' };
    bottlePivot.add(bottleHit);
    interactiveMeshes.push(bottleHit);

    // Warm rose-gold glass caustic cast to the right of soda bottle
    const causticR = new THREE.Mesh(
      new THREE.PlaneGeometry(0.25, 0.17),
      new THREE.MeshBasicMaterial({
        map: S.getCausticsTexture(), color: 0xf49866, transparent: true, opacity: 0.36, depthWrite: false, blending: THREE.AdditiveBlending
      })
    );
    causticR.rotation.x = -Math.PI / 2;
    causticR.position.set(bottleHome.x + 0.13, 0.002, bottleHome.z + 0.06);
    g.add(causticR);

    // ---- 5. Right Powder Jars (Citric Acid & Baking Soda) + Antique Brass Micro-Scoop ----
    function buildPowderJar(x, z, title, sub, accentHex, interactId) {
      const jg = new THREE.Group();
      jg.position.set(x, 0, z);
      const jarGlass = S.createFresnelGlassGroup([
        new THREE.Vector2(0.001, 0.002), new THREE.Vector2(0.040, 0.002),
        new THREE.Vector2(0.042, 0.075), new THREE.Vector2(0.034, 0.088), new THREE.Vector2(0.038, 0.092)
      ], 26, 0xf2fbff, false);
      jg.add(jarGlass);
      const fill = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.052, 18),
        new THREE.MeshStandardMaterial({ color: 0xfaf8f2, roughness: 0.94 })
      );
      fill.position.y = 0.028; jg.add(fill);
      const lbl = S.createCurvedBottleLabel(0.0425, 0.046, title, sub, accentHex);
      lbl.position.y = 0.038; jg.add(lbl);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 12), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.06; hit.userData = { interact: interactId };
      jg.add(hit); interactiveMeshes.push(hit);
      jg.add(S.createContactShadow(0.048, 0.048, 0.58));
      g.add(jg);
      return { root: jg, pos: new THREE.Vector3(x, 0.11, z) };
    }
    const citricJar = buildPowderJar(0.45, 0.12, '柠檬酸', '白色酸晶', '#b86408', 'scoop_citric');
    const sodaJar = buildPowderJar(0.56, 0.21, '小苏打', '白色碱粉', '#0d6f8a', 'scoop_soda');

    // Tactile Open Vintage Craft Lab Notebook at back-right edge of Station 1!
    (function buildLabNotebook() {
      const ng = new THREE.Group();
      ng.position.set(0.62, 0.008, -0.22);
      ng.rotation.y = -0.32;
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.008, 0.17), new THREE.MeshStandardMaterial({ color: 0x5c361e, roughness: 0.84 }));
      cover.castShadow = true; ng.add(cover);
      const pgL = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.011, 0.156), new THREE.MeshStandardMaterial({ color: 0xf4ead4, roughness: 0.9 }));
      pgL.position.set(-0.056, 0.004, 0); ng.add(pgL);
      const pgR = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.011, 0.156), new THREE.MeshStandardMaterial({ color: 0xf2e6cd, roughness: 0.9 }));
      pgR.position.set(0.056, 0.004, 0); ng.add(pgR);
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.002, 0.14, 8), sharedMats.matBrass);
      pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.25; pen.position.set(0.02, 0.014, 0.03); ng.add(pen);
      g.add(ng);
    })();

    // Antique Brass Micro-Scoop resting gracefully angled on the honey-oak desk!
    const scoopG = new THREE.Group();
    const scoopHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.135, 10), sharedMats.matBrass);
    scoopHandle.rotation.z = Math.PI / 2; scoopHandle.position.x = 0.068; scoopG.add(scoopHandle);
    const scoopBowl = new THREE.Mesh(new THREE.SphereGeometry(0.015, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), sharedMats.matBrass);
    scoopG.add(scoopBowl);
    const scoopPowder = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96 }));
    scoopPowder.scale.set(1, 0.55, 1); scoopPowder.position.y = 0.003; scoopPowder.visible = false; scoopG.add(scoopPowder);
    const scoopHome = new THREE.Vector3(-0.32, 0.014, 0.26);
    scoopG.position.copy(scoopHome);
    scoopG.rotation.y = 0.35;
    g.add(scoopG);

    // ---- 6. 240 Fine Sparkling Champagne Micro-Bubbles (Crisp & Delicate, NOT Snowballs!) ----
    const BUBBLE_COUNT = 240;
    const bubbleInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.0019, 7, 7),
      new THREE.MeshBasicMaterial({ color: 0xfff8ec, transparent: true, opacity: 0.86 }),
      BUBBLE_COUNT
    );
    bubbleInst.renderOrder = 9;
    bottlePivot.add(bubbleInst);
    const bubbleData = [];
    const dummy = new THREE.Object3D();
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      bubbleData.push({
        a: Math.random() * Math.PI * 2,
        r: Math.sqrt(Math.random()) * 0.088,
        y: 0.012 + Math.random() * 0.172,
        spd: 0.035 + Math.random() * 0.13,
        sz: 0.45 + Math.random() * 1.15
      });
    }

    const softSprites = [];
    function spawnMistOrFoam(posW, vel, colorHex, sz, maxLife, grav, opacity) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: S.getSoftParticleTexture(), color: colorHex, transparent: true, opacity: opacity || 0.55, depthWrite: false
      }));
      sp.position.copy(posW);
      sp.scale.set(sz * 0.85, sz * 1.25, 1);
      sp.renderOrder = 15;
      g.add(sp);
      softSprites.push({ sp: sp, vel: vel.clone(), life: 0, maxLife: maxLife, grav: grav || 0, baseSz: sz, baseOp: opacity || 0.55 });
    }

    // ---- 7. Micro-Interaction & Physics Loop ----
    let holdDropKind = null;
    let dropTimer = 0;
    let pipetteBlend = 0;
    let activePip = null;
    let scoopAnim = null;
    let corkY = 0.435;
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
      dropTimer = 0.24;
    }
    function stopHoldDrop() { holdDropKind = null; }
    function playScoopAnim(kind) { scoopAnim = { kind: kind, t: 0, dur: 0.85, poured: false }; scoopPowder.visible = true; }
    function addShakeImpulse(strength) { shakeEnergy = Math.min(1.6, shakeEnergy + strength); }
    function setShakeHold(active) { shakeHolding = !!active; }

    function resetVisuals() {
      corkY = 0.435; corkVelY = 0; corkSpin = 0; corkX = 0;
      corkGroup.position.set(0, corkY, 0);
      corkGroup.rotation.set(0, 0, 0);
      ricePouch.visible = true;
      pouchFill.visible = false;
      frostAmt = 0;
      sodaGlass.userData.frontMat.uniforms.uFrost.value = 0;
      sodaGlass.userData.backMat.uniforms.uFrost.value = 0;
      shakeEnergy = 0;
      cabbageFluid.uniforms.uBaseColor.value.setHex(0x5b20b8);
      cabbageFluid.uniforms.uTargetColor.value.setHex(0x5b20b8);
    }

    function spawnFallingDrop(kind) {
      const isAcid = (kind === 'vinegar');
      // Plume color ONLY manifests AFTER the colorless water droplet touches purple cabbage anthocyanin!
      const reactionColHex = isAcid ? 0xe62064 : 0x1494b4;
      const d = new THREE.Mesh(pearGeo, clearDropMat);
      d.position.set(flaskPos.x + (Math.random() - 0.5) * 0.008, 0.285, flaskPos.z + (Math.random() - 0.5) * 0.008);
      g.add(d);
      fallingDrops.push({ mesh: d, velY: -0.05, kind: kind, colHex: reactionColHex });
    }

    function update(dt, st) {
      // 1. Pipette diagonal artisan glide & drop release
      if (holdDropKind && activePip) {
        pipetteBlend = Math.min(1, pipetteBlend + dt * 5.2);
      } else {
        pipetteBlend = Math.max(0, pipetteBlend - dt * 4.2);
      }
      if (activePip) {
        const rest = activePip.restWorld;
        // Graceful 26-deg angled studio pose matching concept art!
        const targetPos = new THREE.Vector3(flaskPos.x - rest.x - 0.025, 0.255, flaskPos.z - rest.z);
        const smooth = pipetteBlend * pipetteBlend * (3 - 2 * pipetteBlend);
        activePip.pip.position.lerpVectors(new THREE.Vector3(0, 0, 0), targetPos, smooth);
        activePip.pip.rotation.z = -0.34 * smooth;

        if (holdDropKind && pipetteBlend > 0.88) {
          dropTimer += dt;
          const cycle = (dropTimer % 0.42) / 0.42;
          const squeeze = Math.sin(cycle * Math.PI);
          activePip.bulb.scale.set(0.92 - squeeze * 0.22, 1.48, 0.92 - squeeze * 0.22);
          hangingDrop.visible = true;
          hangingDrop.position.set(flaskPos.x, 0.294 - cycle * 0.011, flaskPos.z);
          hangingDrop.scale.setScalar(0.35 + cycle * 0.78);
          if (dropTimer >= 0.42) {
            dropTimer = 0;
            spawnFallingDrop(holdDropKind);
          }
        } else {
          activePip.bulb.scale.set(0.92, 1.48, 0.92);
          hangingDrop.visible = false;
        }
      }

      // 2. Falling drops -> ripples + billowing vortex ink plume!
      const liquidSurfaceY = 0.112;
      for (let i = fallingDrops.length - 1; i >= 0; i--) {
        const fd = fallingDrops[i];
        fd.velY -= 2.8 * dt;
        fd.mesh.position.y += fd.velY * dt;
        if (fd.mesh.position.y <= liquidSurfaceY) {
          g.remove(fd.mesh);
          fallingDrops.splice(i, 1);
          if (hooks && hooks.onDropLanded) {
            const newSt = hooks.onDropLanded(fd.kind);
            const eqCol = phToHex(newSt ? newSt.ph : st.ph);
            cabbageFluid.triggerDropHit(fd.colHex, eqCol);
          }
        }
      }

      // 3. Fluid, caustics & accurate pH 2.5..8.5 pointer
      const targetPhCol = phToHex(st.ph);
      cabbageFluid.uniforms.uTargetColor.value.copy(targetPhCol);
      cabbageFluid.update(dt);
      causticMatL.color.lerp(cabbageFluid.uniforms.uBaseColor.value, Math.min(1, dt * 4));
      const phNorm = Math.max(0, Math.min(1, (st.ph - 2.5) / 6.0));
      const targetPtrX = -0.095 + phNorm * 0.19;
      phPointer.position.x += (targetPtrX - phPointer.position.x) * Math.min(1, dt * 8);

      // 4. Brass micro-scoop powder pouring
      if (scoopAnim) {
        scoopAnim.t += dt;
        const u = Math.min(1, scoopAnim.t / scoopAnim.dur);
        const src = scoopAnim.kind === 'citric' ? citricJar.pos : sodaJar.pos;
        const dst = new THREE.Vector3(bottleHome.x, scoopAnim.kind === 'citric' ? 0.38 : 0.42, bottleHome.z);
        if (u < 0.45) {
          const k = u / 0.45;
          scoopG.position.lerpVectors(src, dst, k * k * (3 - 2 * k));
          scoopG.position.y += Math.sin(k * Math.PI) * 0.07;
          scoopG.rotation.z = 0;
        } else if (u < 0.72) {
          const k = (u - 0.45) / 0.27;
          scoopG.position.copy(dst);
          scoopG.rotation.z = -1.1 * Math.sin(k * Math.PI);
          if (!scoopAnim.poured && k > 0.25) {
            scoopAnim.poured = true;
            scoopPowder.visible = false;
            for (let p = 0; p < 18; p++) {
              spawnMistOrFoam(
                new THREE.Vector3(dst.x + (Math.random() - 0.5) * 0.016, dst.y - 0.01, dst.z + (Math.random() - 0.5) * 0.016),
                new THREE.Vector3((Math.random() - 0.5) * 0.04, -0.32 - Math.random() * 0.18, (Math.random() - 0.5) * 0.04),
                0xffffff, 0.012, 0.50, -1.6, 0.90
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

      // 5. Cork, rice pouch, bottom limiting-reagent mound & shake slosh
      pouchFill.visible = (st.soda > 0) && !st.shaken;
      pouchFill.scale.setScalar(0.55 + Math.min(5, st.soda) * 0.14);
      ricePouch.visible = !st.shaken;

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
        const tilt = Math.sin(shakePhase) * 0.22 * Math.min(1, shakeEnergy);
        bottlePivot.rotation.z = tilt;
        bottlePivot.position.x = bottleHome.x + Math.sin(shakePhase) * 0.032 * Math.min(1, shakeEnergy);
        sodaFluid.uniforms.uTilt.value.set(-tilt * 0.55, Math.cos(shakePhase) * 0.04 * shakeEnergy);
        shakeEnergy = Math.max(0, shakeEnergy - dt * 1.9);
      } else {
        bottlePivot.rotation.z *= Math.max(0, 1 - dt * 10);
        bottlePivot.position.x += (bottleHome.x - bottlePivot.position.x) * Math.min(1, dt * 10);
        sodaFluid.uniforms.uTilt.value.multiplyScalar(Math.max(0, 1 - dt * 8));
      }
      sodaFluid.update(dt);

      if (st.corkPopped || st.foamOverflow) {
        if (corkVelY === 0 && corkY < 0.40) corkVelY = st.foamOverflow ? 3.1 : 2.45;
        corkY += corkVelY * dt;
        corkVelY -= 6.8 * dt;
        // Fly UP and slightly LEFT away from right-mounted pressure gauge!
        corkX = Math.max(-0.18, corkX - dt * 0.36);
        corkSpin += dt * 5.8;
        if (corkY < 0.034) { corkY = 0.034; corkVelY = Math.abs(corkVelY) * 0.26; if (corkVelY < 0.14) corkVelY = 0; }
        corkGroup.position.set(corkX, corkY, 0.04);
        corkGroup.rotation.z = corkSpin;

        if (st.corkPopped && Math.random() < 0.42) {
          spawnMistOrFoam(
            new THREE.Vector3(bottleHome.x + (Math.random() - 0.5) * 0.025, 0.37, bottleHome.z + (Math.random() - 0.5) * 0.025),
            new THREE.Vector3((Math.random() - 0.5) * 0.045, 0.22 + Math.random() * 0.12, (Math.random() - 0.5) * 0.045),
            0xf4f9ff, 0.058, 1.35, 0.03, 0.26
          );
        }
        if (st.foamOverflow && Math.random() < 0.72) {
          spawnMistOrFoam(
            new THREE.Vector3(bottleHome.x + (Math.random() - 0.5) * 0.025, 0.36, bottleHome.z + (Math.random() - 0.5) * 0.025),
            new THREE.Vector3((Math.random() - 0.5) * 0.42, 0.55 + Math.random() * 0.48, (Math.random() - 0.5) * 0.42),
            0xfffaf0, 0.046, 1.15, -2.0, 0.82
          );
        }
        if (st.corkPopped) {
          frostAmt = Math.min(1.0, frostAmt + dt * 0.45);
          sodaGlass.userData.frontMat.uniforms.uFrost.value = frostAmt;
          sodaGlass.userData.backMat.uniforms.uFrost.value = frostAmt * 0.5;
        }
      } else {
        const targetCorkY = st.sealed ? (st.pressure > 0.5 && st.pressure < 1.3 ? 0.376 : 0.362) : 0.445;
        corkY += (targetCorkY - corkY) * Math.min(1, dt * 10);
        corkGroup.position.set(0, corkY, 0);
        corkGroup.rotation.set(0, 0, 0);
      }

      // 6. Spring-damped gauge needle
      const pNorm = Math.min(1.05, (st.livePressure || st.pressure || 0) / 3.5);
      const targetAngle = 2.35 - pNorm * 4.70 + (shakeEnergy > 0.1 ? (Math.random() - 0.5) * 0.18 : 0);
      const acc = (targetAngle - gaugeAngle) * 58 - gaugeVel * 8.5;
      gaugeVel += acc * dt;
      gaugeAngle += gaugeVel * dt;
      gaugeNeedlePivot.rotation.z = gaugeAngle;

      // 7. Fine sparkling champagne bubbles
      const fizzIntensity = st.corkPopped ? 1.0 : (st.foamOverflow ? 1.4 : Math.min(1, (st.livePressure || st.pressure || 0) / 1.6));
      for (let i = 0; i < BUBBLE_COUNT; i++) {
        const b = bubbleData[i];
        const active = (i < Math.floor(BUBBLE_COUNT * Math.max(0.14, fizzIntensity)));
        if (!active) {
          dummy.scale.setScalar(0.0001);
        } else {
          b.y += b.spd * (0.28 + fizzIntensity * 1.35) * dt;
          if (b.y > 0.184) { b.y = 0.012; b.a = Math.random() * Math.PI * 2; }
          const spiral = b.a + b.y * 14;
          dummy.position.set(Math.cos(spiral) * b.r, b.y, Math.sin(spiral) * b.r);
          dummy.scale.setScalar(b.sz * (0.72 + fizzIntensity * 0.45));
        }
        dummy.updateMatrix();
        bubbleInst.setMatrixAt(i, dummy.matrix);
      }
      bubbleInst.instanceMatrix.needsUpdate = true;

      // 8. Soft mist & foam sprites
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
        s.sp.scale.set(s.baseSz * (0.7 + k * 1.45), s.baseSz * (1.0 + k * 1.75), 1);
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
        // Keep base purple-violet rich so the billowing curling magenta plume contrasts vividly!
        cabbageFluid.uniforms.uBaseColor.value.setHex(0x5b20b8);
        cabbageFluid.triggerDropHit(0xf22878, new THREE.Color(0x6c24a8));
        for (let step = 0; step < 10; step++) cabbageFluid.update(0.055);
        corkY = 0.455; corkVelY = 0.45; corkX = -0.045; corkSpin = 0.32;
        frostAmt = 0.85;
        sodaGlass.userData.frontMat.uniforms.uFrost.value = 0.85;
        for (let k = 0; k < 8; k++) {
          spawnMistOrFoam(
            new THREE.Vector3(bottleHome.x + (Math.random() - 0.5) * 0.025, 0.37 + k * 0.014, bottleHome.z),
            new THREE.Vector3(0, 0.08, 0), 0xf6fbff, 0.056, 2.0, 0.01, 0.28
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
