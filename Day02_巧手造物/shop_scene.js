/**
 * 《巷口焕新铺》— 午后暖阳老街旧物修复铺 3D 实景环境 (window.RestoreShopScene)
 * 彻底零实验室味：
 * - 蜂蜜橡木老柜台 + 墨绿绒布鎏金古董修缮垫 + 混元 3D 爱迪生暖光台灯/复古放大镜/账本
 * - 午后斜射格子窗暖阳 + 墙面陈列架（每修好一件老物件就陈列上去闪耀金光！）
 * - 专用【锡纸热盐水还原铜盆】（第 4 关发黑银镯 / 第 7 关银雕环自动滑出，冒出原电池气泡！）
 */
(function (root) {
  'use strict';

  function createWindowSkyTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#fff7de'); g.addColorStop(0.55, '#ffedc2'); g.addColorStop(1, '#c5d1a0');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    // Warm sycamore foliage bokeh outside old street window
    [[48, 200, 56], [135, 220, 62], [210, 195, 50]].forEach(function (s) {
      const rg = ctx.createRadialGradient(s[0], s[1], 4, s[0], s[1], s[2]);
      rg.addColorStop(0, 'rgba(130, 158, 92, 0.48)'); rg.addColorStop(1, 'rgba(130, 158, 92, 0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(s[0], s[1], s[2], 0, Math.PI * 2); ctx.fill();
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function createShopSignTex() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3c2514'; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#d9ac56'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, 496, 112);
    ctx.strokeStyle = 'rgba(217,172,86,0.45)'; ctx.lineWidth = 2; ctx.strokeRect(18, 18, 476, 92);
    ctx.fillStyle = '#fce7b2'; ctx.font = 'bold 46px "Songti SC", "SimSun", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('巷 口 焕 新 铺', 256, 56);
    ctx.fillStyle = '#d8b46d'; ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
    ctx.fillText('修 旧 如 新 · 识 真 辨 伪', 256, 98);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function createShopScene(scene) {
    const S = window.RestoreShaders;
    const shop = new THREE.Group();
    scene.add(shop);

    const oak = S.getOakTextures();
    const matCounter = new THREE.MeshPhysicalMaterial({
      map: oak.map, bumpMap: oak.bumpMap, bumpScale: 0.014,
      color: 0xd8bd9c, roughness: 0.46, metalness: 0.04, clearcoat: 0.22, clearcoatRoughness: 0.40
    });
    const matWoodDark = new THREE.MeshStandardMaterial({ map: oak.map, color: 0x765132, roughness: 0.78 });
    const matPlaster = new THREE.MeshStandardMaterial({ map: S.getPlasterTexture(), color: 0xf6efe3, roughness: 0.90 });
    const matBrass = new THREE.MeshStandardMaterial({ color: 0xdfb254, metalness: 0.88, roughness: 0.24 });

    // ---- 1. Warm Weathered Honey-Oak Restoration Counter (y = 0) ----
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 1.55), matCounter);
    counterTop.position.set(0, -0.06, 0);
    counterTop.receiveShadow = true;
    shop.add(counterTop);

    const counterFront = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.9, 1.42), matWoodDark);
    counterFront.position.set(0, -0.56, 0);
    shop.add(counterFront);

    // Forest-Green Velvet Jeweler's Restoration Mat right at center!
    const matVelvet = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.008, 0.68),
      new THREE.MeshStandardMaterial({ map: S.getVelvetMatTexture(), roughness: 0.92 })
    );
    matVelvet.position.set(0, 0.004, 0.04);
    matVelvet.receiveShadow = true;
    shop.add(matVelvet);

    // Contact AO shadow under central antique
    const heroShadow = S.createContactShadow(0.24, 0.24, 0.72);
    heroShadow.position.set(0, 0.0095, 0.04);
    shop.add(heroShadow);

    // ---- 2. Sunlit Cream Plaster Back Wall + Shop Plaque + Trophy Shelf + Sunlit Left Window ----
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.6, 0.16), matPlaster);
    backWall.position.set(0, 1.15, -1.35);
    backWall.receiveShadow = true;
    shop.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.6, 4.2), matPlaster);
    leftWall.position.set(-2.35, 1.15, 0.2);
    leftWall.receiveShadow = true;
    shop.add(leftWall);

    // Sunlit multi-pane street window on the left wall
    const winG = new THREE.Group();
    winG.position.set(-2.25, 0.92, -0.25);
    winG.rotation.y = Math.PI / 2;
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), new THREE.MeshBasicMaterial({ map: createWindowSkyTex() }));
    winG.add(winPane);
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.07, 0.10), matWoodDark); fTop.position.y = 0.70;
    const fBot = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.18), matCounter); fBot.position.set(0, -0.70, 0.04);
    const fL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.4, 0.10), matWoodDark); fL.position.x = -0.70;
    const fR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.4, 0.10), matWoodDark); fR.position.x = 0.70;
    const mV = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.35, 0.04), matWoodDark);
    const mH = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.03, 0.04), matWoodDark);
    winG.add(fTop, fBot, fL, fR, mV, mH);
    shop.add(winG);

    // Carved Wooden Shop Signboard & Floating Oak Trophy Display Shelf framed cleanly behind hero antique!
    const signMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.23, 0.04),
      new THREE.MeshStandardMaterial({ map: createShopSignTex(), roughness: 0.62 })
    );
    signMesh.position.set(0, 0.84, -1.24);
    shop.add(signMesh);

    const shelfBoard = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.045, 0.26), matCounter);
    shelfBoard.position.set(0, 0.44, -1.08);
    shelfBoard.receiveShadow = true; shelfBoard.castShadow = true;
    shop.add(shelfBoard);
    [-0.92, 0.92].forEach(function (bx) {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.20), matWoodDark);
      br.position.set(bx, 0.35, -1.10); shop.add(br);
    });

    // 7 small glowing brass trophy pedestals on the back wall shelf!
    const trophySlots = {};
    for (let i = 1; i <= 7; i++) {
      const tx = -0.90 + (i - 1) * 0.30;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.020, 18), matWoodDark);
      ped.position.set(tx, 0.472, -1.08); shop.add(ped);
      const slot = new THREE.Group();
      slot.position.set(tx, 0.484, -1.08);
      shop.add(slot);
      trophySlots[i] = slot;
    }

    // ---- 3. Hunyuan 3D Atmospheric Counter Props Framed Right Beside the Velvet Mat! ----
    const propAnchors = {
      lamp: new THREE.Group(),
      magnifier: new THREE.Group(),
      book: new THREE.Group()
    };
    propAnchors.lamp.position.set(-0.56, 0, -0.22);
    propAnchors.magnifier.position.set(-0.46, 0.005, 0.16);
    propAnchors.book.position.set(0.56, 0, -0.16);
    shop.add(propAnchors.lamp, propAnchors.magnifier, propAnchors.book);

    const deskLampLight = new THREE.PointLight(0xffd78a, 1.35, 3.0);
    deskLampLight.position.set(-0.48, 0.42, -0.12);
    shop.add(deskLampLight);

    // ---- 4. 3D Foil-Lined Hot Water Galvanic Silver Bath Basin (Slides in for Level 4 & Level 7!) ----
    const basinG = new THREE.Group();
    basinG.position.set(0, 0.008, 0.04);
    basinG.visible = false;
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd4743e, metalness: 0.86, roughness: 0.28, side: THREE.DoubleSide });
    const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.22, 0.13, 36, 1, true), copperMat);
    basinWall.position.y = 0.065; basinWall.castShadow = true; basinG.add(basinWall);
    const basinRim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.011, 10, 36), matBrass);
    basinRim.rotation.x = Math.PI / 2; basinRim.position.y = 0.13; basinG.add(basinRim);
    // Crinkled Shiny Kitchen Aluminum Foil Lining Bottom of Basin!
    const foilBottom = new THREE.Mesh(
      new THREE.CircleGeometry(0.222, 32),
      new THREE.MeshStandardMaterial({ map: S.getFoilTexture(), metalness: 0.92, roughness: 0.24 })
    );
    foilBottom.rotation.x = -Math.PI / 2; foilBottom.position.y = 0.014; basinG.add(foilBottom);
    // Hot translucent saltwater surface
    const hotWater = new THREE.Mesh(
      new THREE.CylinderGeometry(0.255, 0.22, 0.088, 32),
      new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.42, roughness: 0.06, depthWrite: false })
    );
    hotWater.position.y = 0.056; basinG.add(hotWater);
    shop.add(basinG);

    // ---- 5. Floating Sunlit Dust Motes ----
    const mCount = 55;
    const mPos = new Float32Array(mCount * 3);
    for (let i = 0; i < mCount; i++) {
      mPos[i * 3 + 0] = (Math.random() - 0.5) * 3.4;
      mPos[i * 3 + 1] = 0.08 + Math.random() * 1.4;
      mPos[i * 3 + 2] = -0.9 + Math.random() * 1.8;
    }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    const motes = new THREE.Points(mGeo, new THREE.PointsMaterial({
      map: S.getSoftParticleTexture(), color: 0xfff5d6, size: 0.026, transparent: true, opacity: 0.46, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    shop.add(motes);

    return {
      root: shop,
      propAnchors: propAnchors,
      trophySlots: trophySlots,
      basin: basinG,
      heroShadow: heroShadow,
      updateAmbient: function (t) {
        motes.position.y = Math.sin(t * 0.45) * 0.03;
      }
    };
  }

  root.RestoreShopScene = {
    createShopScene: createShopScene
  };
})(window);
