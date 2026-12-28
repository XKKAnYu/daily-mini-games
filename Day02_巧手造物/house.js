/**
 * 《巧手造物》V3.5 — 阳光暖米白手艺大工坊（统一单屋全景 + 内嵌实木橱柜 + 窗光丁达尔光束）
 * 彻底告别昏暗木盒与 7 张孤立课桌：
 * - 暖米白石灰抹泥墙 + 蜂蜜橡木宽板地板 + 编织基利姆地毯 + 暖木顶梁
 * - 北墙通长嵌入式实木造物橱柜（抽屉 + 黄铜拉手 + 墙面浮空药柜架 + 墙挂黄铜冷凝管 + 石砖炭窑壁炉）
 * - 西侧双扇高窗与金色丁达尔斜射阳光（正照 1 号台《变色汽水》，完美对齐立绘构图！）
 * - 东侧冷光天窗（照亮 4 号台蓝晶）+ 中央独立实木岛台（7 号台镀铜）+ 南侧露台（5/6 号台）
 * - 全 7 造一屋环绕，支持丝滑穿行与【全屋全景】一键点台直达！
 */
(function (root) {
  'use strict';

  // 7 造在一间完整阳光大工坊内的建筑级排布（北墙连柜 1-2-3 / 东窗柜 4 / 南露台 5-6 / 中央岛台 7）
  const ROOMS = [
    { id: 1, name: '西窗调色台 · 变色汽水', short: '变色汽水', x: -2.35, z: -2.35, rotY: 0,           lampHex: 0xffe4b5, isNight: false, v3Ready: true,  camLocal: [ 0.06, 0.44, 1.38], tgtLocal: [-0.01, 0.14, -0.02] },
    { id: 2, name: '北柜熬皂台 · 古法香皂', short: '古法香皂', x:  0.00, z: -2.35, rotY: 0,           lampHex: 0xffd9a0, isNight: false, v3Ready: false, camLocal: [ 0.00, 0.56, 1.28], tgtLocal: [0.00, 0.16, -0.02] },
    { id: 3, name: '石炉炼炭区 · 封窑炼炭', short: '封窑炼炭', x:  2.42, z: -2.35, rotY: 0,           lampHex: 0xffab6e, isNight: false, v3Ready: false, camLocal: [ 0.00, 0.58, 1.32], tgtLocal: [0.00, 0.18, -0.02] },
    { id: 4, name: '东窗静养台 · 培育蓝晶', short: '培育蓝晶', x:  3.48, z:  0.15, rotY: -Math.PI/2,  lampHex: 0xd8f0ff, isNight: false, v3Ready: false, camLocal: [ 0.00, 0.56, 1.26], tgtLocal: [0.00, 0.18, -0.02] },
    { id: 5, name: '露台观星门 · 焰色烟花', short: '焰色烟花', x:  1.55, z:  2.28, rotY: Math.PI,     lampHex: 0xffd68c, isNight: true,  v3Ready: false, camLocal: [ 0.00, 0.56, 1.30], tgtLocal: [0.00, 0.18, -0.02] },
    { id: 6, name: '南角电学台 · 柠檬点灯', short: '柠檬点灯', x: -1.75, z:  2.28, rotY: Math.PI,     lampHex: 0xffe8a8, isNight: false, v3Ready: false, camLocal: [ 0.00, 0.56, 1.26], tgtLocal: [0.00, 0.16, -0.02] },
    { id: 7, name: '中央工艺岛 · 铁钉镀铜', short: '铁钉镀铜', x: -0.15, z:  0.15, rotY: 0,           lampHex: 0xffe6bc, isNight: false, v3Ready: false, camLocal: [ 0.00, 0.56, 1.26], tgtLocal: [0.00, 0.18, -0.02] }
  ];

  function createWindowSkyTexture(isCool) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    if (isCool) {
      g.addColorStop(0, '#c8e4fa'); g.addColorStop(0.55, '#eef8ff'); g.addColorStop(1, '#dcebd4');
    } else {
      g.addColorStop(0, '#fff7dc'); g.addColorStop(0.52, '#fff0c4'); g.addColorStop(0.82, '#e6dfb8'); g.addColorStop(1, '#b5c294');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    // Soft out-of-focus sunlit courtyard tree bokeh at bottom of window
    const spots = [[42, 212, 48], [118, 224, 58], [198, 210, 52], [235, 195, 38]];
    spots.forEach(function (s) {
      const rg = ctx.createRadialGradient(s[0], s[1], 4, s[0], s[1], s[2]);
      rg.addColorStop(0, isCool ? 'rgba(130, 175, 145, 0.42)' : 'rgba(148, 172, 112, 0.45)');
      rg.addColorStop(1, 'rgba(148, 172, 112, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(s[0], s[1], s[2], 0, Math.PI * 2); ctx.fill();
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createWallChartTexture(title, accent) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 320;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f3e8d2'; ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#7e5a34'; ctx.lineWidth = 10; ctx.strokeRect(6, 6, 244, 308);
    ctx.strokeStyle = 'rgba(126,90,52,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(18, 18, 220, 284);
    ctx.fillStyle = '#3c2918'; ctx.font = 'bold 20px "Songti SC", serif'; ctx.textAlign = 'center';
    ctx.fillText(title, 128, 52);
    // Delicate alembic & pH circle illustration
    ctx.strokeStyle = accent || '#8c4c28'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(128, 148, 48, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(92, 148); ctx.lineTo(164, 148); ctx.moveTo(128, 110); ctx.lineTo(128, 186); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = 'rgba(72, 52, 34, 0.35)';
      ctx.fillRect(46, 224 + i * 16, 164 - (i % 2) * 32, 4);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function createHouse(scene, sharedMats) {
    const S = window.CraftShaders;
    const houseRoot = new THREE.Group();
    scene.add(houseRoot);

    const oakTex = S.getOakTextures();
    const plasterTex = S.getPlasterTextures();
    const floorTex = S.getFloorTexture();
    const rugTex = S.getRugTexture();
    const stoneTex = S.getStoneBrickTexture();

    // Rich sunlit workshop materials
    const matFloor = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.03 });
    const matPlaster = new THREE.MeshStandardMaterial({
      map: plasterTex.map, bumpMap: plasterTex.bumpMap, bumpScale: 0.008,
      color: 0xf4ece0, roughness: 0.90, metalness: 0.01
    });
    const matOakTop = new THREE.MeshPhysicalMaterial({
      map: oakTex.map, bumpMap: oakTex.bumpMap, bumpScale: 0.014,
      color: 0xd9be9e, roughness: 0.46, metalness: 0.04, clearcoat: 0.22, clearcoatRoughness: 0.42
    });
    const matCabinet = new THREE.MeshStandardMaterial({
      map: oakTex.map, bumpMap: oakTex.bumpMap, bumpScale: 0.010,
      color: 0xa6825c, roughness: 0.68, metalness: 0.04
    });
    const matBeam = new THREE.MeshStandardMaterial({
      map: oakTex.map, color: 0x765334, roughness: 0.78, metalness: 0.03
    });
    const matStone = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92, metalness: 0.02 });
    const matDrawerInset = new THREE.MeshStandardMaterial({ color: 0x8d6945, roughness: 0.72 });

    // Expose warm honey oak to Room 1 & other stations so props match the tabletop!
    sharedMats.matOakTop = matOakTop;
    sharedMats.matCabinet = matCabinet;
    sharedMats.matBeam = matBeam;

    // ---- 1. Warm Wide-Plank Oak Floor (8.8m x 6.6m) + Woven Kilim Rug ----
    const floor = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.14, 6.6), matFloor);
    floor.position.set(0, -0.82, 0.05);
    floor.receiveShadow = true;
    houseRoot.add(floor);

    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.014, 2.65),
      new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.94 })
    );
    rug.position.set(-0.15, -0.742, 0.25);
    rug.receiveShadow = true;
    houseRoot.add(rug);

    // Golden Sunlit Window-Pane Light Projections cast across the oak floor!
    const sunPatchMat = new THREE.MeshBasicMaterial({
      map: S.getSunPatchTexture(), transparent: true, opacity: 0.68, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const sunPatch1 = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.85), sunPatchMat);
    sunPatch1.rotation.x = -Math.PI / 2;
    sunPatch1.rotation.z = -0.18;
    sunPatch1.position.set(-2.55, -0.732, -0.95);
    houseRoot.add(sunPatch1);

    const sunPatch2 = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.55), sunPatchMat);
    sunPatch2.rotation.x = -Math.PI / 2;
    sunPatch2.rotation.z = -0.15;
    sunPatch2.position.set(-2.55, -0.732, 0.95);
    houseRoot.add(sunPatch2);

    // ---- 2. Sunlit Cream Plaster Walls + Timber Framing + Stone Kiln Hearth ----
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.05, 0.16), matPlaster);
    northWall.position.set(0, 0.76, -3.18);
    northWall.receiveShadow = true;
    houseRoot.add(northWall);

    // Baseboard & dado molding along North wall
    const baseN = new THREE.Mesh(new THREE.BoxGeometry(8.76, 0.14, 0.04), matBeam);
    baseN.position.set(0, -0.68, -3.09);
    houseRoot.add(baseN);

    // West Sunlit Plaster Wall
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.05, 6.6), matPlaster);
    westWall.position.set(-4.32, 0.76, 0.05);
    westWall.receiveShadow = true;
    houseRoot.add(westWall);

    // East Sunlit Plaster Wall
    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.05, 6.6), matPlaster);
    eastWall.position.set(4.32, 0.76, 0.05);
    eastWall.receiveShadow = true;
    houseRoot.add(eastWall);

    // Corner Structural Oak Posts
    [[-4.22, -3.08], [4.22, -3.08], [-4.22, 3.22], [4.22, 3.22]].forEach(function (c) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.05, 0.16), matBeam);
      post.position.set(c[0], 0.76, c[1]);
      post.castShadow = true;
      houseRoot.add(post);
    });

    // North-East Stone Brick Hearth & Chimney Alcove (behind Station 3 Kiln!)
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.35, 3.0, 0.28), matStone);
    hearth.position.set(2.45, 0.74, -3.02);
    hearth.receiveShadow = true;
    houseRoot.add(hearth);
    const hearthMantel = new THREE.Mesh(new THREE.BoxGeometry(2.50, 0.09, 0.36), matBeam);
    hearthMantel.position.set(2.45, 1.15, -2.96);
    hearthMantel.castShadow = true;
    houseRoot.add(hearthMantel);

    // Hearth mantel decor: antique brass oil lantern + stacked leather kiln logbooks + ceramic vase
    const mVase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.078, 0.22, 16), new THREE.MeshStandardMaterial({ color: 0x3b635c, roughness: 0.38 }));
    mVase.position.set(1.78, 1.30, -2.92); houseRoot.add(mVase);
    const mLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.19, 12), sharedMats.matBrass);
    mLantern.position.set(3.05, 1.29, -2.92); houseRoot.add(mLantern);
    const mGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.10, 12), new THREE.MeshBasicMaterial({ color: 0xffdf94 }));
    mGlass.position.set(3.05, 1.29, -2.92); houseRoot.add(mGlass);

    // ---- 4b. Lived-In Craft Workshop Furnishings (Stools, Tall Apothecary Bookcase, Potted Herbs, Wall Sconces, Brass Balance) ----
    const matTerracotta = new THREE.MeshStandardMaterial({ color: 0xb96844, roughness: 0.84 });
    const matLeaf1 = new THREE.MeshStandardMaterial({ color: 0x4b7844, roughness: 0.72 });
    const matLeaf2 = new THREE.MeshStandardMaterial({ color: 0x628e50, roughness: 0.68 });

    function addPottedHerb(x, y, z, scale) {
      const pg = new THREE.Group();
      pg.position.set(x, y, z);
      pg.scale.setScalar(scale || 1.0);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.052, 0.12, 16), matTerracotta);
      pot.position.y = 0.06; pot.castShadow = true; pg.add(pot);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.078, 0.022, 16), matTerracotta);
      rim.position.y = 0.115; pg.add(rim);
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.070, 0.070, 0.01, 14), new THREE.MeshStandardMaterial({ color: 0x45301f, roughness: 0.96 }));
      soil.position.y = 0.118; pg.add(soil);
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.042 + (i % 3) * 0.014, 0), i % 2 ? matLeaf1 : matLeaf2);
        leaf.position.set(Math.cos(ang) * 0.042, 0.16 + (i % 3) * 0.032, Math.sin(ang) * 0.042);
        leaf.scale.set(1.1, 1.35, 0.9);
        leaf.castShadow = true;
        pg.add(leaf);
      }
      houseRoot.add(pg);
    }
    // Sunlit potted rosemary & botanical herbs on West window sills and floor corner!
    addPottedHerb(-4.10, 0.12, -2.25, 0.95);
    addPottedHerb(-4.10, 0.18,  0.35, 0.90);
    addPottedHerb(-3.82, -0.75, -0.75, 1.65); // Tall potted studio fig/herb plant between West windows!
    addPottedHerb( 3.82, -0.75, -1.35, 1.45); // East corner botanical plant!

    // Handcrafted Oak Workshop Stools (gives human scale & cozy atelier atmosphere!)
    function addCraftStool(x, z, rotY) {
      const sg = new THREE.Group();
      sg.position.set(x, -0.75, z);
      sg.rotation.y = rotY || 0;
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.19, 0.045, 22), matOakTop);
      seat.position.y = 0.52; seat.castShadow = true; seat.receiveShadow = true; sg.add(seat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 20), sharedMats.matBrass);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.18; sg.add(ring);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.53, 10), matBeam);
        leg.position.set(Math.cos(a) * 0.145, 0.26, Math.sin(a) * 0.145);
        leg.rotation.z = Math.cos(a) * 0.08;
        leg.rotation.x = -Math.sin(a) * 0.08;
        leg.castShadow = true;
        sg.add(leg);
      }
      const sh = S.createContactShadow(0.24, 0.24, 0.55);
      sh.position.y = 0.005; sg.add(sh);
      houseRoot.add(sg);
    }
    addCraftStool(-1.42,  0.22, 0.3);  // Beside Central Island (West side)
    addCraftStool( 1.08, -0.45, -0.4); // Beside Central Island (North-East side)
    addCraftStool(-0.95, -1.42, 0.2);  // Tucked near North Counter

    // Tall Vintage Apothecary Bookshelf & Reagent Cabinet along South-West Wall (-3.95, z=1.95)
    (function buildTallApothecaryCabinet() {
      const cg = new THREE.Group();
      cg.position.set(-3.98, -0.75, 1.85);
      cg.rotation.y = Math.PI / 2;
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.95, 0.05), matBeam);
      back.position.set(0, 0.975, -0.18); cg.add(back);
      [-0.56, 0.56].forEach(function (sx) {
        const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.95, 0.38), matCabinet);
        side.position.set(sx, 0.975, 0); side.castShadow = true; cg.add(side);
      });
      [0.06, 0.52, 0.98, 1.44, 1.93].forEach(function (sy, idx) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.045, 0.39), matOakTop);
        sh.position.set(0, sy, 0); sh.castShadow = true; sh.receiveShadow = true; cg.add(sh);
        if (idx > 0 && idx < 4) {
          // Books & apothecary jars on each shelf!
          const bookCols = [0x8b3e2b, 0x385c4f, 0x2e4a6b, 0x9b6e32, 0x6b3a50];
          for (let b = 0; b < 5; b++) {
            const bk = new THREE.Mesh(
              new THREE.BoxGeometry(0.055, 0.22 + (b % 3) * 0.035, 0.22),
              new THREE.MeshStandardMaterial({ color: bookCols[(b + idx) % bookCols.length], roughness: 0.82 })
            );
            bk.position.set(-0.42 + b * 0.068, sy + 0.13, 0); cg.add(bk);
          }
          // Glowing apothecary jars on right half of shelf
          for (let j = 0; j < 3; j++) {
            const jar = new THREE.Mesh(
              new THREE.CylinderGeometry(0.048, 0.052, 0.18, 14),
              new THREE.MeshPhysicalMaterial({ color: j === 1 ? 0x2a889e : 0x7c3e12, roughness: 0.15, transparent: true, opacity: 0.82 })
            );
            jar.position.set(0.08 + j * 0.16, sy + 0.11, 0.02); cg.add(jar);
          }
        }
      });
      houseRoot.add(cg);
    })();

    // Warm Brass Wall Sconces with Frosted Glass Globes on North & East Plaster Walls
    function addWallSconce(x, y, z, rotY) {
      const sc = new THREE.Group();
      sc.position.set(x, y, z); sc.rotation.y = rotY;
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 16), sharedMats.matBrass);
      plate.rotation.x = Math.PI / 2; sc.add(plate);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.11, 8), sharedMats.matBrass);
      arm.rotation.x = Math.PI / 2; arm.position.z = 0.055; sc.add(arm);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), new THREE.MeshBasicMaterial({ color: 0xfff2c6 }));
      globe.position.set(0, 0.045, 0.105); sc.add(globe);
      houseRoot.add(sc);
    }
    addWallSconce(-1.12, 1.48, -3.09, 0);
    addWallSconce( 1.12, 1.48, -3.09, 0);
    addWallSconce( 4.22, 1.45, -1.65, -Math.PI / 2);

    // Antique Brass Balance Scale resting between Station 1 & Station 2 on the North Counter!
    (function buildBrassBalance() {
      const bg = new THREE.Group();
      bg.position.set(-1.16, 0, -2.55);
      bg.rotation.y = 0.25;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.022, 20), matBeam);
      base.position.y = 0.011; bg.add(base);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.26, 12), sharedMats.matBrass);
      col.position.y = 0.14; bg.add(col);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.010, 0.012), sharedMats.matBrass);
      beam.position.y = 0.26; bg.add(beam);
      [-0.11, 0.11].forEach(function (px) {
        const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.13, 6), sharedMats.matBrass);
        wire.position.set(px, 0.195, 0); bg.add(wire);
        const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.012, 16), sharedMats.matBrass);
        pan.position.set(px, 0.125, 0); bg.add(pan);
      });
      bg.add(S.createContactShadow(0.11, 0.11, 0.6));
      houseRoot.add(bg);
    })();

    // ---- 3. Tall Recessed Multi-Pane Sunlit Windows + Soft Volumetric Sunbeams ----
    const warmSkyTex = createWindowSkyTexture(false);
    const coolSkyTex = createWindowSkyTexture(true);

    function addCraftWindow(x, y, z, rotY, w, h, isCool, withSunbeam) {
      const wg = new THREE.Group();
      wg.position.set(x, y, z);
      wg.rotation.y = rotY;
      // Outer recessed timber casing
      const frameT = 0.065;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(w + frameT * 2, frameT, 0.14), matBeam);
      topBar.position.y = h * 0.5 + frameT * 0.5;
      const botSill = new THREE.Mesh(new THREE.BoxGeometry(w + frameT * 3.2, frameT * 1.1, 0.22), matOakTop);
      botSill.position.set(0, -h * 0.5 - frameT * 0.5, 0.04);
      botSill.receiveShadow = true;
      const leftBar = new THREE.Mesh(new THREE.BoxGeometry(frameT, h, 0.14), matBeam);
      leftBar.position.x = -w * 0.5 - frameT * 0.5;
      const rightBar = new THREE.Mesh(new THREE.BoxGeometry(frameT, h, 0.14), matBeam);
      rightBar.position.x = w * 0.5 + frameT * 0.5;
      wg.add(topBar, botSill, leftBar, rightBar);

      // Sunlit sky & courtyard pane
      const pane = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: isCool ? coolSkyTex : warmSkyTex })
      );
      pane.position.z = -0.02;
      wg.add(pane);

      // Multi-pane wooden mullions (2x3 panes, matching concept art!)
      const mV = new THREE.Mesh(new THREE.BoxGeometry(0.032, h, 0.05), matBeam);
      mV.position.z = 0.015; wg.add(mV);
      [-h * 0.18, h * 0.18].forEach(function (my) {
        const mH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.030, 0.05), matBeam);
        mH.position.set(0, my, 0.015); wg.add(mH);
      });

      // Soft angled volumetric golden sunbeam shaft entering the room!
      if (withSunbeam) {
        const sc = document.createElement('canvas'); sc.width = 128; sc.height = 128;
        const sctx = sc.getContext('2d');
        const sg = sctx.createLinearGradient(0, 0, 128, 128);
        sg.addColorStop(0, 'rgba(255, 240, 198, 0.24)');
        sg.addColorStop(0.55, 'rgba(255, 232, 180, 0.10)');
        sg.addColorStop(1, 'rgba(255, 232, 180, 0)');
        sctx.fillStyle = sg; sctx.fillRect(0, 0, 128, 128);
        const sTex = new THREE.CanvasTexture(sc);
        const beam = new THREE.Mesh(
          new THREE.PlaneGeometry(w * 1.15, 2.2),
          new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
        );
        beam.position.set(0.25, -0.35, 1.05);
        beam.rotation.x = -0.58;
        beam.rotation.y = 0.24;
        wg.add(beam);
      }

      houseRoot.add(wg);
    }

    // Hero West Window (casts warm morning light across Station 1 from left!)
    addCraftWindow(-4.21, 0.88, -1.95, Math.PI / 2, 1.45, 1.55, false, true);
    // Second West Window
    addCraftWindow(-4.21, 0.88, 0.55, Math.PI / 2, 1.25, 1.35, false, false);
    // East Cool Crystal Skylight Window behind Station 4
    addCraftWindow(4.21, 0.88, 0.15, -Math.PI / 2, 1.45, 1.45, true, false);

    // ---- 4. North Wall Floating Apothecary Shelves, Copper Wall Piping & Framed Charts ----
    // Directly behind Stations 1 & 2 — creates rich layered studio depth matching the concept art!
    const shelfMat = matOakTop;
    const amberGlass = new THREE.MeshPhysicalMaterial({ color: 0x7c3e12, roughness: 0.15, transparent: true, opacity: 0.86, clearcoat: 0.8 });
    const clearGlass = new THREE.MeshPhysicalMaterial({ color: 0xeef8ff, roughness: 0.10, transparent: true, opacity: 0.42, clearcoat: 1.0 });
    const corkMat = new THREE.MeshStandardMaterial({ map: S.getCorkTextures().map, roughness: 0.90 });

    function addApothecaryShelf(x, y, z, width) {
      const shG = new THREE.Group();
      shG.position.set(x, y, z);
      const board = new THREE.Mesh(new THREE.BoxGeometry(width, 0.04, 0.24), shelfMat);
      board.castShadow = true; board.receiveShadow = true; shG.add(board);
      // Wrought-iron brackets
      [-width * 0.38, width * 0.38].forEach(function (bx) {
        const br = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.18), matBeam);
        br.position.set(bx, -0.09, -0.02); shG.add(br);
      });
      // Populate with varied apothecary jars, round flasks, herb bottles & leather books
      const count = Math.floor(width / 0.24);
      for (let i = 0; i < count; i++) {
        const px = -width * 0.44 + i * (width * 0.88 / Math.max(1, count - 1));
        const kind = (i + Math.round(y * 10)) % 4;
        if (kind === 0) {
          const j = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.13, 14), amberGlass);
          j.position.set(px, 0.085, 0.02); shG.add(j);
          const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.017, 0.025, 10), corkMat);
          ck.position.set(px, 0.16, 0.02); shG.add(ck);
        } else if (kind === 1) {
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 12), clearGlass);
          fl.position.set(px, 0.065, 0.01); shG.add(fl);
          const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.075, 10), clearGlass);
          nk.position.set(px, 0.125, 0.01); shG.add(nk);
          const liq = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x3b8c7e : 0xa5486e, roughness: 0.2 }));
          liq.scale.set(1, 0.65, 1); liq.position.set(px, 0.052, 0.01); shG.add(liq);
        } else if (kind === 2) {
          // Stacked vintage craft books
          const bk1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.15), new THREE.MeshStandardMaterial({ color: 0x7b3f28, roughness: 0.85 }));
          bk1.position.set(px, 0.035, 0.0); shG.add(bk1);
          const bk2 = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.028, 0.14), new THREE.MeshStandardMaterial({ color: 0x3e584e, roughness: 0.85 }));
          bk2.position.set(px + 0.008, 0.064, 0.0); bk2.rotation.y = 0.15; shG.add(bk2);
        } else {
          const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.10, 14), clearGlass);
          jar.position.set(px, 0.07, 0.02); shG.add(jar);
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.018, 12), sharedMats.matBrass);
          cap.position.set(px, 0.125, 0.02); shG.add(cap);
        }
      }
      houseRoot.add(shG);
    }

    // Two-tier floating shelves behind Station 1 & Station 2 (framed cleanly right behind Station 1 glassware!)
    addApothecaryShelf(-2.25, 0.50, -2.96, 2.15);
    addApothecaryShelf(-2.25, 0.92, -2.96, 2.05);
    addApothecaryShelf( 0.05, 0.62, -2.96, 1.95);

    // Decorative Copper Distillation Wall Tubing behind Station 1-2
    const pipeH = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 3.6, 12), sharedMats.matCopper);
    pipeH.rotation.z = Math.PI / 2;
    pipeH.position.set(-1.35, 0.30, -3.05);
    houseRoot.add(pipeH);
    [-2.85, -1.65, -0.45].forEach(function (px) {
      const joint = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.045, 12), sharedMats.matBrass);
      joint.rotation.z = Math.PI / 2;
      joint.position.set(px, 0.30, -3.05);
      houseRoot.add(joint);
    });
    const pipeV = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.65, 12), sharedMats.matCopper);
    pipeV.position.set(-1.65, 0.62, -3.05);
    houseRoot.add(pipeV);

    // Framed Botanical & Alchemy Wall Charts
    const chart1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.64, 0.02),
      new THREE.MeshStandardMaterial({ map: createWallChartTexture('酸碱谱志', '#9b355c'), roughness: 0.8 })
    );
    chart1.position.set(-0.95, 1.24, -3.08);
    houseRoot.add(chart1);

    const chart2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.64, 0.02),
      new THREE.MeshStandardMaterial({ map: createWallChartTexture('晶簇图谱', '#24689c'), roughness: 0.8 })
    );
    chart2.position.set(4.21, 1.28, -1.35);
    chart2.rotation.y = -Math.PI / 2;
    houseRoot.add(chart2);

    // ---- 5. South Cutaway Wall + Overhead Beams (auto-hide in Overview!) ----
    const southCutaway = new THREE.Group();
    const southLowWall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.55, 0.16), matPlaster);
    southLowWall.position.set(-2.1, 0.02, 3.30);
    southCutaway.add(southLowWall);
    const terraceBalustrade = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.84, 0.18), matStone);
    terraceBalustrade.position.set(2.25, -0.34, 3.30);
    southCutaway.add(terraceBalustrade);
    houseRoot.add(southCutaway);

    const roofBeams = new THREE.Group();
    [-2.6, -0.8, 1.0, 2.8].forEach(function (bx) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 6.6), matBeam);
      b.position.set(bx, 2.22, 0.05);
      roofBeams.add(b);
    });
    // 2 Warm Hanging Brass Studio Pendant Lamps
    [-1.4, 1.4].forEach(function (lx) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.56, 8), sharedMats.matBrass);
      rod.position.set(lx, 1.94, -0.3);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.13, 22, 1, true), sharedMats.matBrass);
      shade.position.set(lx, 1.64, -0.3);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfff0c4 }));
      bulb.position.set(lx, 1.58, -0.3);
      roofBeams.add(rod, shade, bulb);
    });
    houseRoot.add(roofBeams);

    // ---- 6. Built-In Butcher-Block Cabinetry + Central Island (7 Stations Integrated Seamlessly!) ----
    function buildCabinetryUnit(w, d, isIsland) {
      const cg = new THREE.Group();
      // Thick beveled honey-oak butcher-block top (surface exactly at y = 0)
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.075, d), matOakTop);
      top.position.set(0, -0.0375, 0);
      top.receiveShadow = true; top.castShadow = true;
      cg.add(top);

      if (isIsland) {
        // Artisan open-shelf butcher-block island with sturdy turned oak legs & lower slatted shelf!
        const apron = new THREE.Mesh(new THREE.BoxGeometry(w - 0.10, 0.15, d - 0.10), matCabinet);
        apron.position.set(0, -0.15, 0); apron.castShadow = true; cg.add(apron);
        // 2 front drawers with brass cup pulls
        [-w * 0.23, w * 0.23].forEach(function (dx) {
          const dr = new THREE.Mesh(new THREE.BoxGeometry(w * 0.40, 0.11, 0.02), matDrawerInset);
          dr.position.set(dx, -0.15, (d - 0.08) * 0.5); cg.add(dr);
          const pull = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 14, Math.PI), sharedMats.matBrass);
          pull.rotation.z = Math.PI; pull.position.set(dx, -0.15, (d - 0.06) * 0.5); cg.add(pull);
        });
        [[-w * 0.44, -d * 0.42], [w * 0.44, -d * 0.42], [-w * 0.44, d * 0.42], [w * 0.44, d * 0.42]].forEach(function (c) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.68, 0.085), matBeam);
          leg.position.set(c[0], -0.41, c[1]); leg.castShadow = true; cg.add(leg);
        });
        const lowShelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.14, 0.035, d - 0.14), matCabinet);
        lowShelf.position.set(0, -0.58, 0); lowShelf.receiveShadow = true; cg.add(lowShelf);
      } else {
        // Built-in artisan workshop cabinet body with recessed drawers & brass cup pulls!
        const body = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.67, d - 0.06), matCabinet);
        body.position.set(0, -0.41, -0.01);
        body.castShadow = true; body.receiveShadow = true;
        cg.add(body);
        // Recessed dark toe-kick at floor
        const kick = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.08, d - 0.12), matBeam);
        kick.position.set(0, -0.71, -0.02); cg.add(kick);
        // 3 columns × 2 rows of wooden workshop drawers on front face
        const cols = 3;
        const dw = (w - 0.20) / cols;
        for (let ci = 0; ci < cols; ci++) {
          const dx = -w * 0.5 + 0.10 + dw * (ci + 0.5);
          [-0.17, -0.44].forEach(function (dy, rIdx) {
            const dh = rIdx === 0 ? 0.14 : 0.34;
            const face = new THREE.Mesh(new THREE.BoxGeometry(dw - 0.04, dh, 0.022), matDrawerInset);
            face.position.set(dx, dy, (d - 0.06) * 0.5); cg.add(face);
            const pull = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0055, 8, 14, Math.PI), sharedMats.matBrass);
            pull.rotation.z = Math.PI;
            pull.position.set(dx, dy + (rIdx === 0 ? 0 : 0.06), (d - 0.04) * 0.5);
            cg.add(pull);
          });
        }
      }
      return cg;
    }

    // Fill counter bridge joints along North Wall so Stations 1-2-3 form ONE continuous built-in workbench!
    const northBridgeTop = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.073, 1.06), matOakTop);
    northBridgeTop.position.set(0.02, -0.0385, -2.35);
    northBridgeTop.receiveShadow = true;
    houseRoot.add(northBridgeTop);

    const roomAnchors = {};
    const clickTargets = [];

    ROOMS.forEach(function (rm) {
      const benchGroup = new THREE.Group();
      benchGroup.position.set(rm.x, 0, rm.z);
      benchGroup.rotation.y = rm.rotY;
      houseRoot.add(benchGroup);

      const isIsland = (rm.id === 7);
      const w = isIsland ? 1.85 : (rm.id <= 3 ? 2.25 : 2.05);
      const d = isIsland ? 1.05 : 1.08;
      benchGroup.add(buildCabinetryUnit(w, d, isIsland));

      // Clean architectural warm-parchment & brass badge (only shown in 【全屋全景】!)
      const signCanvas = document.createElement('canvas');
      signCanvas.width = 256; signCanvas.height = 64;
      const sctx = signCanvas.getContext('2d');
      sctx.fillStyle = rm.v3Ready ? 'rgba(46, 30, 14, 0.94)' : 'rgba(54, 42, 30, 0.88)';
      sctx.beginPath(); sctx.roundRect(4, 4, 248, 56, 12); sctx.fill();
      sctx.strokeStyle = rm.v3Ready ? '#f5cb6e' : '#cbb289';
      sctx.lineWidth = 4;
      sctx.stroke();
      sctx.fillStyle = rm.v3Ready ? '#fff7e0' : '#f4e8d2';
      sctx.font = 'bold 25px "Microsoft YaHei", sans-serif';
      sctx.textAlign = 'center'; sctx.textBaseline = 'middle';
      sctx.fillText(rm.id + ' · ' + rm.short + (rm.v3Ready ? ' ★' : ''), 128, 33);
      const signTex = new THREE.CanvasTexture(signCanvas);
      signTex.colorSpace = THREE.SRGBColorSpace;
      const signMesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
      signMesh.scale.set(0.92, 0.23, 1);
      signMesh.position.set(0, 0.66, 0);
      signMesh.visible = false;
      benchGroup.add(signMesh);

      // Clickable hitbox for Overview click-to-move
      const pickBox = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.1, 0.95, d + 0.2),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      pickBox.position.set(0, 0.15, 0);
      pickBox.userData = { pickRoomId: rm.id };
      benchGroup.add(pickBox);
      clickTargets.push(pickBox);

      // Subtle warm task lamp light
      const rmLight = new THREE.PointLight(rm.lampHex, rm.id === 1 ? 1.15 : 0.65, 3.8);
      rmLight.position.set(0, 1.05, 0.22);
      benchGroup.add(rmLight);

      const localCam = new THREE.Vector3(rm.camLocal[0], rm.camLocal[1], rm.camLocal[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), rm.rotY);
      const localTgt = new THREE.Vector3(rm.tgtLocal[0], rm.tgtLocal[1], rm.tgtLocal[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), rm.rotY);
      const worldBase = new THREE.Vector3(rm.x, 0, rm.z);

      roomAnchors[rm.id] = {
        room: rm,
        benchGroup: benchGroup,
        signMesh: signMesh,
        light: rmLight,
        camPos: worldBase.clone().add(localCam),
        camTarget: worldBase.clone().add(localTgt),
        corridorWaypt: new THREE.Vector3(rm.x * 0.35, 0.95, rm.z * 0.35)
      };
    });

    // ---- 7. Drifting Sunlit Dust Motes in Air (Adds Instant Warm Cinematic Depth!) ----
    const moteCount = 90;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3 + 0] = (Math.random() - 0.5) * 7.2;
      motePos[i * 3 + 1] = 0.05 + Math.random() * 1.85;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 5.2;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const motePts = new THREE.Points(moteGeo, new THREE.PointsMaterial({
      map: S.getSoftParticleTexture(), color: 0xfff5d6, size: 0.032, transparent: true, opacity: 0.48, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    houseRoot.add(motePts);

    return {
      root: houseRoot,
      ROOMS: ROOMS,
      anchors: roomAnchors,
      clickTargets: clickTargets,
      updateAmbient: function (t) {
        motePts.position.y = Math.sin(t * 0.4) * 0.04;
        motePts.rotation.y = Math.sin(t * 0.15) * 0.03;
      },
      setOverviewCutaway: function (isOv) {
        southCutaway.visible = !isOv;
        roofBeams.visible = !isOv;
        Object.keys(roomAnchors).forEach(function (k) {
          roomAnchors[k].signMesh.visible = isOv;
        });
      },
      overviewCamPos: new THREE.Vector3(0, 5.8, 6.2),
      overviewCamTarget: new THREE.Vector3(0, -0.1, -0.05)
    };
  }

  root.CraftHouse = {
    ROOMS: ROOMS,
    createHouse: createHouse
  };
})(window);
