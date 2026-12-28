/**
 * 《巷口焕新铺》— 7 件英雄级 3D 老物件工厂 (window.RestoreAntiques)
 * 结合本机混元 3D 优化 PBR 模型（紫铜壶、青铜镜）与高精程序化多组件 3D 雕刻器物
 * （铸铁老锅、雕花纯银镯、复古铝壳双反相机、高仿铁芯宝瓶、三材古董八音盒），
 * 全部挂载动态 512x512 UV 脏污剥离 Shader，支持 360° 自由拖转 + 指尖实时擦出镜面金属光泽！
 */
(function (root) {
  'use strict';

  function normalizeGroup(obj, targetHeight) {
    const wrap = new THREE.Group();
    obj.traverse(function (o) {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    const box = new THREE.Box3().setFromObject(obj);
    const sz = new THREE.Vector3(), cen = new THREE.Vector3();
    box.getSize(sz); box.getCenter(cen);
    const maxDim = Math.max(0.001, Math.max(sz.y, sz.x * 0.85, sz.z * 0.85));
    const sc = targetHeight / maxDim;
    obj.scale.multiplyScalar(sc);
    obj.position.set(-cen.x * sc, -box.min.y * sc, -cen.z * sc);
    wrap.add(obj);
    return wrap;
  }

  function applyMaskToObject(obj, scrubMask, opts) {
    const S = window.RestoreShaders;
    const geos = [];
    const uniformsList = [];
    const hitMeshes = [];
    obj.traverse(function (o) {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      if (o.geometry) geos.push(o.geometry);
      const origMat = Array.isArray(o.material) ? o.material[0] : o.material;
      const mat = origMat && origMat.isMeshStandardMaterial ? origMat.clone() : new THREE.MeshStandardMaterial({
        color: (opts && opts.baseColor) || 0xd4a45a,
        roughness: 0.22,
        metalness: 0.88
      });
      if (opts && opts.boostTint) mat.color.multiply(new THREE.Color(opts.boostTint));
      const u = S.patchMaterialWithGrime(mat, scrubMask, opts);
      o.material = mat;
      o.userData.scrubZone = (opts && opts.zone) || 'main';
      o.userData.scrubMask = scrubMask;
      uniformsList.push(u);
      hitMeshes.push(o);
    });
    scrubMask.initFromGeometry(geos);
    return { uniformsList: uniformsList, hitMeshes: hitMeshes };
  }

  // ---- Procedural High-Detail Antiques (Clean Non-Overlapping UVs, Gleaming PBR Metals!) ----

  function buildCastIronWok(scrubMask) {
    const g = new THREE.Group();
    const profile = [
      new THREE.Vector2(0.001, 0.004),
      new THREE.Vector2(0.075, 0.004),
      new THREE.Vector2(0.145, 0.025),
      new THREE.Vector2(0.195, 0.068),
      new THREE.Vector2(0.215, 0.115),
      new THREE.Vector2(0.224, 0.122),
      new THREE.Vector2(0.210, 0.125),
      new THREE.Vector2(0.190, 0.074),
      new THREE.Vector2(0.140, 0.032),
      new THREE.Vector2(0.070, 0.012),
      new THREE.Vector2(0.001, 0.012)
    ];
    const wokGeo = new THREE.LatheGeometry(profile, 48);
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b3f46, roughness: 0.28, metalness: 0.85 });
    const wokMesh = new THREE.Mesh(wokGeo, ironMat);
    g.add(wokMesh);

    // Riveted oak handle + helper ear ring (non-scrubbed accent parts)
    const oakTex = window.RestoreShaders.getOakTextures();
    const handleMat = new THREE.MeshStandardMaterial({ map: oakTex.map, color: 0x8e5d34, roughness: 0.72 });
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.018, 0.06), new THREE.MeshStandardMaterial({ color: 0x454952, metalness: 0.85, roughness: 0.3 }));
    neck.position.set(0.23, 0.128, 0); neck.rotation.z = 0.25; g.add(neck);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.021, 0.22, 16), handleMat);
    handle.rotation.z = Math.PI / 2 - 0.26;
    handle.position.set(0.34, 0.158, 0); handle.castShadow = true; g.add(handle);
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 10, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0x484d56, metalness: 0.86, roughness: 0.28 }));
    ear.rotation.z = Math.PI / 2; ear.position.set(-0.22, 0.12, 0); g.add(ear);

    const res = applyMaskToObject(wokMesh, scrubMask, {
      key: 'wok', cleanRough: 0.26, cleanMetal: 0.84, colA: 0x16110d, colB: 0x2c2016, rough: 0.82
    });
    g.rotation.x = 0.28; // tilted slightly toward player so inside bowl is super fun to scrub!
    g.position.y = 0.05;
    return { group: g, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
  }

  function buildSilverBangle(scrubMask) {
    const g = new THREE.Group();
    const silverBody = new THREE.Group();
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xf2f6fa, roughness: 0.12, metalness: 0.96 });

    // Main sculpted heirloom bangle hoop
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.024, 24, 64), silverMat);
    silverBody.add(hoop);
    // Double twisted filigree ropes along outer rim
    const braid1 = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.006, 12, 64), silverMat);
    braid1.position.z = 0.009; silverBody.add(braid1);
    const braid2 = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.006, 12, 64), silverMat);
    braid2.position.z = -0.009; silverBody.add(braid2);
    // Carved lotus relief beads around outer circumference
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), silverMat);
      bead.scale.set(1.2, 0.8, 1.3);
      bead.position.set(Math.cos(a) * 0.168, Math.sin(a) * 0.168, 0);
      silverBody.add(bead);
    }
    // Ornate lotus clasp medallion at top
    const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.030, 16), silverMat);
    clasp.rotation.x = Math.PI / 2; clasp.position.set(0, 0.162, 0); silverBody.add(clasp);

    // Tilt on a display stand angle so player sees the carved silver filigree gleaming!
    silverBody.rotation.x = -0.62;
    silverBody.position.y = 0.14;
    g.add(silverBody);

    const res = applyMaskToObject(silverBody, scrubMask, {
      key: 'silver', cleanRough: 0.10, cleanMetal: 0.96, colA: 0x222026, colB: 0x38343d, rough: 0.88
    });
    return { group: g, innerBody: silverBody, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
  }

  function buildAluminumCamera(scrubMask) {
    const g = new THREE.Group();
    const alumGroup = new THREE.Group();
    const alumMat = new THREE.MeshStandardMaterial({ color: 0xe6ecf2, roughness: 0.22, metalness: 0.90 });

    // Main vintage twin-lens brushed-aluminum chassis
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.29, 0.17), alumMat);
    body.position.y = 0.15; alumGroup.add(body);
    // Top viewfinder hood
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.075, 0.15), alumMat);
    hood.position.set(0, 0.325, 0); alumGroup.add(hood);
    // Side film advance & focus knobs
    const knob1 = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.032, 20), alumMat);
    knob1.rotation.z = Math.PI / 2; knob1.position.set(0.135, 0.19, 0.01); alumGroup.add(knob1);
    const knob2 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.028, 20), alumMat);
    knob2.rotation.z = Math.PI / 2; knob2.position.set(-0.132, 0.22, 0.01); alumGroup.add(knob2);
    // Twin aluminum lens bezels
    [0.21, 0.10].forEach(function (ly) {
      const bz = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.042, 28), alumMat);
      bz.rotation.x = Math.PI / 2; bz.position.set(0, ly, 0.10); alumGroup.add(bz);
    });
    g.add(alumGroup);

    // Non-scrubbed accent details: classic black leatherette grip strips + coated blue-violet camera glass lenses!
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x221f1e, roughness: 0.85, metalness: 0.05 });
    const gripL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.174), leatherMat);
    gripL.position.set(-0.095, 0.145, 0); g.add(gripL);
    const gripR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.174), leatherMat);
    gripR.position.set(0.095, 0.145, 0); g.add(gripR);

    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x243b68, roughness: 0.04, metalness: 0.2, clearcoat: 1.0 });
    [0.21, 0.10].forEach(function (ly) {
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45), glassMat);
      lens.rotation.x = Math.PI / 2; lens.position.set(0, ly, 0.106); g.add(lens);
    });

    const res = applyMaskToObject(alumGroup, scrubMask, {
      key: 'camera', cleanRough: 0.20, cleanMetal: 0.90, colA: 0x3b3328, colB: 0x221d17, rough: 0.88
    });
    return { group: g, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
  }

  function buildScamVase(scrubMask) {
    const g = new THREE.Group();
    const vaseG = new THREE.Group();
    // Under the mud & green patina sits cheap reddish-copper plating over an iron core (NOT real 24K gold!)
    const fakeMat = new THREE.MeshStandardMaterial({ color: 0xd68446, roughness: 0.22, metalness: 0.88 });
    const profile = [
      new THREE.Vector2(0.001, 0.002),
      new THREE.Vector2(0.088, 0.002),
      new THREE.Vector2(0.072, 0.045),
      new THREE.Vector2(0.132, 0.155),
      new THREE.Vector2(0.126, 0.235),
      new THREE.Vector2(0.058, 0.295),
      new THREE.Vector2(0.056, 0.365),
      new THREE.Vector2(0.082, 0.392),
      new THREE.Vector2(0.070, 0.398),
      new THREE.Vector2(0.045, 0.365)
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 44), fakeMat);
    vaseG.add(body);
    // Dual ornamental dragon-ring side handles
    [-1, 1].forEach(function (side) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 10, 22), fakeMat);
      ring.position.set(side * 0.128, 0.245, 0); vaseG.add(ring);
      const lug = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), fakeMat);
      lug.position.set(side * 0.118, 0.268, 0); vaseG.add(lug);
    });
    g.add(vaseG);

    // 3D Red-and-Silver Horseshoe Magnet that flies in & SNAPS onto the vase when player tests it!
    const magG = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.35, metalness: 0.2 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.25, metalness: 0.88 });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 12, 24, Math.PI), redMat);
    arch.rotation.z = -Math.PI / 2; magG.add(arch);
    [-0.042, 0.042].forEach(function (my) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.042, 12), redMat);
      arm.rotation.z = Math.PI / 2; arm.position.set(-0.021, my, 0); magG.add(arm);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0122, 0.0122, 0.022, 12), tipMat);
      tip.rotation.z = Math.PI / 2; tip.position.set(-0.052, my, 0); magG.add(tip);
    });
    magG.position.set(0.38, 0.20, 0.02);
    magG.visible = false;
    g.add(magG);

    const res = applyMaskToObject(vaseG, scrubMask, {
      key: 'scam', cleanRough: 0.22, cleanMetal: 0.86, colA: 0x5c4932, colB: 0x3b7a62, rough: 0.94
    });
    return { group: g, magnet: magG, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
  }

  function buildCompositeMusicBox(masks) {
    // 3 separate scrubbable material zones: copper dome + silver filigree ring + aluminum base!
    const g = new THREE.Group();
    const uniformsList = [];
    const hitMeshes = [];

    // Zone 1: Aluminum Stepped Base (clean with gentle soap; degreaser ruins!)
    const alumG = new THREE.Group();
    const alumMat = new THREE.MeshStandardMaterial({ color: 0xe4ebf2, roughness: 0.20, metalness: 0.90 });
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.180, 0.065, 36), alumMat);
    base1.position.y = 0.0325; alumG.add(base1);
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.162, 0.045, 36), alumMat);
    base2.position.y = 0.085; alumG.add(base2);
    g.add(alumG);
    const rA = applyMaskToObject(alumG, masks.aluminum, {
      key: 'mb_alum', zone: 'aluminum', cleanRough: 0.20, cleanMetal: 0.90, colA: 0x2c2219, colB: 0x453528, rough: 0.88
    });

    // Zone 2: Carved Silver Filigree Ring (restore via foil_bath!)
    const silvG = new THREE.Group();
    const silvMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.10, metalness: 0.96 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.142, 0.078, 36), silvMat);
    band.position.y = 0.145; silvG.add(band);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 0), silvMat);
      gem.position.set(Math.cos(a) * 0.144, 0.145, Math.sin(a) * 0.144);
      silvG.add(gem);
    }
    g.add(silvG);
    const rS = applyMaskToObject(silvG, masks.silver, {
      key: 'mb_silv', zone: 'silver', cleanRough: 0.10, cleanMetal: 0.96, colA: 0x201e24, colB: 0x36323c, rough: 0.88
    });

    // Zone 3: Ornate Bronze/Copper Domed Lid (clean with vinegar_salt!)
    const coppG = new THREE.Group();
    const coppMat = new THREE.MeshStandardMaterial({ color: 0xe29848, roughness: 0.16, metalness: 0.92 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.138, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), coppMat);
    dome.position.y = 0.184; coppG.add(dome);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 16), coppMat);
    finial.position.y = 0.345; coppG.add(finial);
    g.add(coppG);
    const rC = applyMaskToObject(coppG, masks.copper, {
      key: 'mb_copp', zone: 'copper', cleanRough: 0.15, cleanMetal: 0.92, colA: 0x3f846b, colB: 0x265445, rough: 0.95
    });

    // Brass winding key on the right side (spins cheerfully once restored!)
    const keyG = new THREE.Group();
    const kMat = new THREE.MeshStandardMaterial({ color: 0xdfb254, metalness: 0.88, roughness: 0.24 });
    const kStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 10), kMat);
    kStem.rotation.z = Math.PI / 2; kStem.position.x = 0.03; keyG.add(kStem);
    const kBow = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 18), kMat);
    kBow.position.set(0.065, 0, 0); keyG.add(kBow);
    keyG.position.set(0.145, 0.055, 0);
    g.add(keyG);

    uniformsList.push.apply(uniformsList, rA.uniformsList.concat(rS.uniformsList, rC.uniformsList));
    hitMeshes.push.apply(hitMeshes, rA.hitMeshes.concat(rS.hitMeshes, rC.hitMeshes));
    return {
      group: g,
      windKey: keyG,
      zoneUniforms: { aluminum: rA.uniformsList, silver: rS.uniformsList, copper: rC.uniformsList },
      uniformsList: uniformsList,
      hitMeshes: hitMeshes
    };
  }

  // ---- Main Antique Builder (Async GLB for Kettle & Bronze Mirror, Instant for Sculpted Antiques) ----
  function createAntique(levelKey, glbCache) {
    const S = window.RestoreShaders;

    if (levelKey === 'kettle') {
      const mask = S.createScrubMask('limescale');
      const rootG = new THREE.Group();
      let res = { uniformsList: [], hitMeshes: [] };
      if (glbCache.copper_kettle) {
        const clone = glbCache.copper_kettle.clone(true);
        rootG.add(clone);
        res = applyMaskToObject(clone, mask, {
          key: 'kettle', cleanRough: 0.16, cleanMetal: 0.92, colA: 0xe8e2d2, colB: 0xc2b89e, rough: 0.96
        });
      } else {
        // Fallback sculpted copper kettle until GLB loads
        const kBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 32, 24), new THREE.MeshStandardMaterial({ color: 0xd97442, roughness: 0.16, metalness: 0.92 }));
        kBody.scale.set(1.1, 0.85, 1.1); kBody.position.y = 0.14; rootG.add(kBody);
        res = applyMaskToObject(kBody, mask, { key: 'kettle_fb', cleanRough: 0.16, cleanMetal: 0.92 });
      }
      return { group: rootG, masks: { main: mask }, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
    }

    if (levelKey === 'wok') {
      const mask = S.createScrubMask('grease');
      const built = buildCastIronWok(mask);
      return { group: built.group, masks: { main: mask }, uniformsList: built.uniformsList, hitMeshes: built.hitMeshes };
    }

    if (levelKey === 'mirror') {
      const mask = S.createScrubMask('verdigris');
      const rootG = new THREE.Group();
      let res = { uniformsList: [], hitMeshes: [] };
      if (glbCache.brass_mirror) {
        const clone = glbCache.brass_mirror.clone(true);
        rootG.add(clone);
        res = applyMaskToObject(clone, mask, {
          key: 'mirror', cleanRough: 0.14, cleanMetal: 0.94, colA: 0x3e866c, colB: 0x245243, rough: 0.95
        });
      } else {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.025, 36), new THREE.MeshStandardMaterial({ color: 0xe2b354, roughness: 0.14, metalness: 0.94 }));
        disc.rotation.x = Math.PI / 2; disc.position.y = 0.19; rootG.add(disc);
        res = applyMaskToObject(disc, mask, { key: 'mirror_fb', cleanRough: 0.14, cleanMetal: 0.94 });
      }
      return { group: rootG, masks: { main: mask }, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
    }

    if (levelKey === 'bangle') {
      const mask = S.createScrubMask('tarnish');
      const built = buildSilverBangle(mask);
      return { group: built.group, innerBody: built.innerBody, masks: { main: mask }, uniformsList: built.uniformsList, hitMeshes: built.hitMeshes };
    }

    if (levelKey === 'camera') {
      const mask = S.createScrubMask('grease');
      const built = buildAluminumCamera(mask);
      return { group: built.group, masks: { main: mask }, uniformsList: built.uniformsList, hitMeshes: built.hitMeshes };
    }

    if (levelKey === 'buddha') {
      const mask = S.createScrubMask('scam_mud');
      const built = buildScamVase(mask);
      return { group: built.group, magnet: built.magnet, masks: { main: mask }, uniformsList: built.uniformsList, hitMeshes: built.hitMeshes };
    }

    if (levelKey === 'musicbox') {
      const masks = {
        copper:   S.createScrubMask('verdigris'),
        silver:   S.createScrubMask('tarnish'),
        aluminum: S.createScrubMask('grease')
      };
      const built = buildCompositeMusicBox(masks);
      return {
        group: built.group,
        windKey: built.windKey,
        zoneUniforms: built.zoneUniforms,
        masks: masks,
        uniformsList: built.uniformsList,
        hitMeshes: built.hitMeshes
      };
    }

    return null;
  }

  root.RestoreAntiques = {
    normalizeGroup: normalizeGroup,
    createAntique: createAntique
  };
})(window);
