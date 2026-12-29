/**
 * 《巷口焕新铺》— 路线 1 暖阳俯拍风格化工作台 (window.RestoreShopScene)
 * 对标《Assemble with Care（用心组装）》桌面摄影构图：
 *  - 彻底删除塌网爱迪生台灯、光秃米白空墙与悬空木块！
 *  - 全幅暖蜂蜜橡木工作台 + 零开销世界坐标 XZ 午后窗格斜阳投影 (Window Gobo) + 松墨绿亚麻修缮垫
 *  - 左侧：手捏哑光粗陶茶杯 + 折好的亚麻擦拭布 + 风格化洗色后的复古放大镜/记账本
 *  - 右侧：胡桃木实体工具托盘（随每关动态陈列 4 件风格化 3D 生活法宝，点击与底部纸签双向联动！）
 *  - 陶釉镶铜原电池热盐水盆（告别亮橙塑料盆！）
 */
(function (root) {
  'use strict';

  function makeMatte(hex, rough, metal) {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: rough !== undefined ? rough : 0.84,
      metalness: metal !== undefined ? metal : 0.0
    });
    return m;
  }

  /**
   * Build chunky, matte, Assemble-with-Care-style 3D everyday tool miniatures for the right-side Walnut Tray!
   * Zero transparent glass or thin wires — pure tactile ceramic, wood, cloth, and matte metal silhouettes.
   */
  function buildToolProp(toolId) {
    const g = new THREE.Group();
    g.userData.toolId = toolId;

    if (toolId === 'vinegar' || toolId === 'vinegar_salt' || toolId === 'cooking_oil') {
      // Chunky matte ceramic/amber cruet bottle with cork stopper & warm cream paper label
      const col = toolId === 'cooking_oil' ? 0xd8a246 : (toolId === 'vinegar_salt' ? 0xc28a4e : 0xb57c4c);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.068, 20), makeMatte(col, 0.76));
      body.position.y = 0.034; g.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.018, 0.022, 16), makeMatte(col, 0.76));
      neck.position.y = 0.076; g.add(neck);
      const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.009, 0.014, 14), makeMatte(0xc9a374, 0.90));
      cork.position.y = 0.092; g.add(cork);
      const lbl = new THREE.Mesh(new THREE.CylinderGeometry(0.0265, 0.0278, 0.026, 20, 1, true), makeMatte(0xf6efe2, 0.92));
      lbl.position.y = 0.034; g.add(lbl);
      if (toolId === 'vinegar_salt') {
        // Tiny wooden salt saucer nestled beside the bottle!
        const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.015, 0.012, 16), makeMatte(0x8e623f, 0.84));
        dish.position.set(0.032, 0.006, 0.014); g.add(dish);
        const salt = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.012, 14), makeMatte(0xf7f2e8, 0.94));
        salt.position.set(0.032, 0.014, 0.014); g.add(salt);
      }
    } else if (toolId === 'soap') {
      // Cozy sage-green ceramic pump bottle + chunky warm yellow sponge
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.027, 0.062, 20), makeMatte(0x6e9c84, 0.80));
      bot.position.set(-0.01, 0.031, 0); g.add(bot);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.016, 16), makeMatte(0xf4ede0, 0.84));
      cap.position.set(-0.01, 0.068, 0); g.add(cap);
      const sponge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.028), makeMatte(0xe8c468, 0.94));
      sponge.position.set(0.024, 0.009, 0.016); sponge.rotation.y = 0.35; g.add(sponge);
    } else if (toolId === 'degreaser') {
      // Squat matte ochre-orange industrial bottle with dark warning collar
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.066, 18), makeMatte(0xc9693b, 0.80));
      bot.position.y = 0.033; g.add(bot);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0268, 0.0278, 0.016, 18), makeMatte(0x3a2d28, 0.86));
      band.position.y = 0.038; g.add(band);
      const noz = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.018), makeMatte(0x4a3d38, 0.84));
      noz.position.set(0.005, 0.074, 0); g.add(noz);
    } else if (toolId === 'steel_wool') {
      // Sculpted chunky matte charcoal-steel wool pad resting in a small ceramic saucer
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.010, 20), makeMatte(0xe7dfd1, 0.84));
      saucer.position.y = 0.005; g.add(saucer);
      const pad = new THREE.Mesh(new THREE.DodecahedronGeometry(0.025, 1), makeMatte(0x7c828a, 0.72, 0.45));
      pad.scale.set(1.1, 0.72, 1.0); pad.position.y = 0.022; g.add(pad);
    } else if (toolId === 'vinegar_soda_mix') {
      // Matte cream mixing bowl overflowing with chunky stylized foam puffs
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.026, 20), makeMatte(0xdccbb2, 0.84));
      bowl.position.y = 0.013; g.add(bowl);
      [[0, 0.028, 0, 0.018], [-0.014, 0.026, 0.008, 0.013], [0.014, 0.027, -0.006, 0.014]].forEach(function (f) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(f[3], 12, 10), makeMatte(0xf9f5ec, 0.94));
        puff.position.set(f[0], f[1], f[2]); g.add(puff);
      });
    } else if (toolId === 'hot_water') {
      // Cozy matte celadon ceramic hot-water pitcher
      const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.030, 0.062, 20), makeMatte(0x88a8b2, 0.80));
      jug.position.y = 0.031; g.add(jug);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0045, 8, 16, Math.PI), makeMatte(0x88a8b2, 0.80));
      handle.rotation.z = -Math.PI / 2; handle.position.set(0.025, 0.034, 0); g.add(handle);
    } else if (toolId === 'foil_bath') {
      // Chunky satin aluminum foil roll + little wooden salt bowl
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.068, 18), makeMatte(0xcbd1d8, 0.44, 0.68));
      roll.rotation.z = Math.PI / 2; roll.rotation.y = 0.25; roll.position.set(0, 0.016, 0); g.add(roll);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.071, 12), makeMatte(0xa6815c, 0.88));
      core.rotation.z = Math.PI / 2; core.rotation.y = 0.25; core.position.set(0, 0.016, 0); g.add(core);
    } else if (toolId === 'magnet') {
      // Matte vintage terracotta-red horseshoe magnet with brushed steel poles
      const redM = makeMatte(0xc4493b, 0.78);
      const tipM = makeMatte(0xcbd2da, 0.38, 0.72);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 10, 20, Math.PI), redM);
      arch.rotation.x = Math.PI / 2; arch.position.y = 0.008; g.add(arch);
      [-0.022, 0.022].forEach(function (mx) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.022, 10), redM);
        arm.rotation.x = Math.PI / 2; arm.position.set(mx, 0.008, 0.011); g.add(arm);
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0072, 0.011, 10), tipM);
        tip.rotation.x = Math.PI / 2; tip.position.set(mx, 0.008, 0.027); g.add(tip);
      });
    } else {
      const box = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.05, 16), makeMatte(0xd4a45a, 0.82));
      box.position.y = 0.025; g.add(box);
    }

    g.traverse(function (o) {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.userData.toolId = toolId;
      }
    });
    return g;
  }

  function createShopScene(scene) {
    const S = window.RestoreShaders;
    const R = window.StylizedTabletopRig;
    const shop = new THREE.Group();
    scene.add(shop);

    const oak = S.getOakTextures();
    oak.map.repeat.set(2.4, 1.8);
    oak.bumpMap.repeat.set(2.4, 1.8);

    // ---- 1. Expansive Sunlit Honey-Oak Workbench (Zero Empty Back Walls Visible at 52° Elevation!) ----
    const matCounter = new THREE.MeshStandardMaterial({
      map: oak.map,
      bumpMap: oak.bumpMap,
      bumpScale: 0.006,
      color: 0xe6cda9,
      roughness: 0.82,
      metalness: 0.0
    });
    R.patchWorldGobo(matCounter, { key: 'counter', scale: 0.90, angle: 0.42, offX: 0.48, offZ: 0.44, strength: 0.72 });

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 3.8), matCounter);
    counterTop.position.set(0, -0.06, 0);
    counterTop.receiveShadow = true;
    shop.add(counterTop);

    // ---- 2. Matte Pine-Ink Linen Restoration Mat (with Diagonal Sunlit Window Gobo!) ----
    const matLinen = new THREE.MeshStandardMaterial({
      map: S.getVelvetMatTexture(),
      roughness: 0.90,
      metalness: 0.0
    });
    R.patchWorldGobo(matLinen, { key: 'mat', scale: 0.90, angle: 0.42, offX: 0.48, offZ: 0.44, strength: 0.62 });

    const matMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.008, 0.50), matLinen);
    matMesh.position.set(-0.04, 0.004, 0.03);
    matMesh.receiveShadow = true;
    shop.add(matMesh);

    // Warm lavender-brown contact shadow under central hero antique
    const heroShadow = S.createContactShadow(0.21, 0.21, 0.72);
    heroShadow.position.set(-0.04, 0.0095, 0.03);
    shop.add(heroShadow);

    // ---- 3. Cozy Handcrafted Left-Corner Tabletop Props (Assemble with Care Vibe! Zero Broken Lamp!) ----
    // 3a. Speckled Oat-Cream Stoneware Oolong Tea Mug + Visible Glossy Tea Surface (upper-left)
    const mugG = new THREE.Group();
    mugG.position.set(-0.46, 0, -0.18);
    const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.060, 0.008, 24), makeMatte(0x9e724a, 0.88));
    coaster.position.y = 0.004; coaster.receiveShadow = true; mugG.add(coaster);
    // Open-top stoneware cup wall + warm dark inner rim + gleaming amber tea disk on top!
    const mugWall = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.041, 0.084, 24, 1, true), makeMatte(0xe6d8c3, 0.82));
    mugWall.position.y = 0.048; mugWall.castShadow = true; mugWall.receiveShadow = true; mugG.add(mugWall);
    const mugInside = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.038, 0.082, 24, 1, true), makeMatte(0xcabca6, 0.85));
    mugInside.material.side = THREE.BackSide; mugInside.position.y = 0.048; mugG.add(mugInside);
    const mugRim = new THREE.Mesh(new THREE.TorusGeometry(0.0425, 0.0038, 8, 24), makeMatte(0x9a7656, 0.78));
    mugRim.rotation.x = Math.PI / 2; mugRim.position.y = 0.090; mugG.add(mugRim);
    const mugTea = new THREE.Mesh(new THREE.CircleGeometry(0.0405, 24), makeMatte(0x7c3b18, 0.24));
    mugTea.rotation.x = -Math.PI / 2; mugTea.position.y = 0.081; mugG.add(mugTea);
    const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0065, 10, 18, Math.PI), makeMatte(0xe6d8c3, 0.82));
    mugHandle.rotation.z = -Math.PI / 2; mugHandle.position.set(0.043, 0.050, 0); mugHandle.castShadow = true; mugG.add(mugHandle);
    mugG.rotation.y = 0.42;
    shop.add(mugG);

    // 3b. Folded Soft Cream Linen Polishing Cloth (lower-left corner)
    const clothG = new THREE.Group();
    clothG.position.set(-0.50, 0.006, 0.19);
    clothG.rotation.y = 0.22;
    const clothBase = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.010, 0.16), makeMatte(0xe5d7bf, 0.94));
    clothBase.castShadow = true; clothBase.receiveShadow = true; clothG.add(clothBase);
    const clothFold = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.008, 0.095), makeMatte(0xdccbb0, 0.94));
    clothFold.position.set(0.004, 0.008, 0.028); clothFold.castShadow = true; clothG.add(clothFold);
    shop.add(clothG);

    // 3c. Clean Hunyuan Atmospheric Props (Magnifier resting neatly ON the cloth + Ledger Book above!)
    const propAnchors = {
      magnifier: new THREE.Group(),
      book: new THREE.Group()
    };
    propAnchors.magnifier.position.set(-0.49, 0.016, 0.16);
    propAnchors.book.position.set(-0.49, 0.002, -0.02);
    shop.add(propAnchors.magnifier, propAnchors.book);

    // ---- 4. Right-Side Carved Walnut Tool Tray (Holds Live Interactive 3D Tools Synced with Paper Tags!) ----
    const trayG = new THREE.Group();
    trayG.position.set(0.43, 0, 0.03);
    const matWalnut = new THREE.MeshStandardMaterial({
      map: oak.map, color: 0x7c5438, roughness: 0.84, metalness: 0.0
    });
    R.patchWorldGobo(matWalnut, { key: 'tray', scale: 0.90, angle: 0.42, offX: 0.48, offZ: 0.44, strength: 0.56 });

    const trayBase = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.014, 0.48), matWalnut);
    trayBase.position.y = 0.007; trayBase.castShadow = true; trayBase.receiveShadow = true; trayG.add(trayBase);
    const rimL = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.024, 0.48), matWalnut); rimL.position.set(-0.081, 0.014, 0); trayG.add(rimL);
    const rimR = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.024, 0.48), matWalnut); rimR.position.set(0.081, 0.014, 0); trayG.add(rimR);
    const rimT = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.024, 0.013), matWalnut); rimT.position.set(0, 0.014, -0.233); trayG.add(rimT);
    const rimB = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.024, 0.013), matWalnut); rimB.position.set(0, 0.014, 0.233); trayG.add(rimB);
    // Warm parchment-felt tray liner (with window Gobo!)
    const matLiner = makeMatte(0xdfd0b6, 0.92);
    R.patchWorldGobo(matLiner, { key: 'liner', scale: 0.90, angle: 0.42, offX: 0.48, offZ: 0.44, strength: 0.58 });
    const trayLiner = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.004, 0.452), matLiner);
    trayLiner.position.y = 0.015; trayLiner.receiveShadow = true; trayG.add(trayLiner);

    const trayToolSlots = new THREE.Group();
    trayG.add(trayToolSlots);
    shop.add(trayG);

    // Selection glow ring on tray
    const trayHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.038, 0.050, 28),
      new THREE.MeshBasicMaterial({ color: 0xe6b14c, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    );
    trayHalo.rotation.x = -Math.PI / 2;
    trayHalo.position.set(0, 0.019, 0);
    trayHalo.visible = false;
    trayG.add(trayHalo);

    let toolEntries = [];
    let activeToolId = null;

    function setTrayTools(toolIds, selectedId) {
      while (trayToolSlots.children.length) trayToolSlots.remove(trayToolSlots.children[0]);
      toolEntries = [];
      const count = toolIds.length;
      for (let i = 0; i < count; i++) {
        const tid = toolIds[i];
        const z = -0.155 + (count > 1 ? (i / (count - 1)) * 0.31 : 0);
        const prop = buildToolProp(tid);
        prop.position.set(0, 0.017, z);
        trayToolSlots.add(prop);
        toolEntries.push({ id: tid, group: prop, baseY: 0.017, z: z, hop: 0 });
      }
      highlightTool(selectedId, false);
    }

    function highlightTool(toolId, triggerHop) {
      activeToolId = toolId;
      trayHalo.visible = false;
      toolEntries.forEach(function (e) {
        if (e.id === toolId) {
          trayHalo.position.z = e.z;
          trayHalo.visible = true;
          if (triggerHop) e.hop = 1.0;
        }
      });
    }

    function getToolHitMeshes() {
      const list = [];
      toolEntries.forEach(function (e) {
        e.group.traverse(function (o) { if (o.isMesh) list.push(o); });
      });
      return list;
    }

    // ---- 5. Matte Stoneware & Brushed-Brass Galvanic Silver Bath Basin (Zero Plastic Orange!) ----
    const basinG = new THREE.Group();
    basinG.position.set(-0.04, 0.008, 0.03);
    basinG.visible = false;
    const glazeMat = new THREE.MeshStandardMaterial({ color: 0xb68b6c, roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide });
    const brassRimMat = new THREE.MeshStandardMaterial({ color: 0xd6b064, metalness: 0.76, roughness: 0.32 });
    const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(0.212, 0.170, 0.105, 36, 1, true), glazeMat);
    basinWall.position.y = 0.0525; basinWall.castShadow = true; basinWall.receiveShadow = true; basinG.add(basinWall);
    const basinRim = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.0085, 10, 36), brassRimMat);
    basinRim.rotation.x = Math.PI / 2; basinRim.position.y = 0.105; basinG.add(basinRim);
    const foilBottom = new THREE.Mesh(
      new THREE.CircleGeometry(0.172, 32),
      new THREE.MeshStandardMaterial({ map: S.getFoilTexture(), metalness: 0.80, roughness: 0.30 })
    );
    foilBottom.rotation.x = -Math.PI / 2; foilBottom.position.y = 0.012; basinG.add(foilBottom);
    const hotWater = new THREE.Mesh(
      new THREE.CylinderGeometry(0.200, 0.172, 0.068, 32),
      new THREE.MeshStandardMaterial({ color: 0xdcf0f5, transparent: true, opacity: 0.40, roughness: 0.18, depthWrite: false })
    );
    hotWater.position.y = 0.044; basinG.add(hotWater);
    shop.add(basinG);

    // ---- 6. Gentle Sunlit Dust Motes Drifting Diagonally Across Sunbeam ----
    const mCount = 38;
    const mPos = new Float32Array(mCount * 3);
    for (let i = 0; i < mCount; i++) {
      mPos[i * 3 + 0] = (Math.random() - 0.5) * 1.8;
      mPos[i * 3 + 1] = 0.06 + Math.random() * 0.75;
      mPos[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
    }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    const motes = new THREE.Points(mGeo, new THREE.PointsMaterial({
      map: S.getSoftParticleTexture(), color: 0xfff3d1, size: 0.020, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    shop.add(motes);

    return {
      root: shop,
      propAnchors: propAnchors,
      trayGroup: trayG,
      basin: basinG,
      heroShadow: heroShadow,
      setTrayTools: setTrayTools,
      highlightTool: highlightTool,
      getToolHitMeshes: getToolHitMeshes,
      updateAmbient: function (t, dt) {
        motes.position.y = Math.sin(t * 0.45) * 0.022;
        motes.position.x = Math.cos(t * 0.32) * 0.016;
        // Animate gentle playful hop on selected 3D tool on tray!
        toolEntries.forEach(function (e) {
          const isSel = (e.id === activeToolId);
          if (e.hop > 0) e.hop = Math.max(0, e.hop - (dt || 0.016) * 3.8);
          const hopY = Math.sin(e.hop * Math.PI) * 0.026;
          const hoverY = isSel ? (0.008 + Math.sin(t * 3.2) * 0.0025) : 0;
          e.group.position.y = e.baseY + hoverY + hopY;
        });
        if (trayHalo.visible) {
          const sc = 1.0 + Math.sin(t * 3.6) * 0.06;
          trayHalo.scale.set(sc, sc, 1);
        }
      }
    };
  }

  root.RestoreShopScene = {
    createShopScene: createShopScene
  };
})(window);
