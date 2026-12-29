/**
 * 《巷口焕新铺》— 全 7 件 3D 雕刻老物件工厂 (window.RestoreAntiques)
 * 路线 1 全面升级：
 *  - 全部 7 位客人均支持本地 0 积分混元 3D 雕刻 PBR 模型（零塑料几何体混搭！）：
 *      1. 紫铜茶壶 (02_copper_kettle_web.glb)
 *      2. 铸铁老锅 (r02_iron_wok_web.glb)
 *      3. 祖传青铜镜 (03_brass_mirror_web.glb)
 *      4. 雕花银手镯 (r02_silver_bangle_web.glb)
 *      5. 铝壳双反相机 (r02_vintage_camera_web.glb)
 *      6. 雕花假金宝瓶 (r02_ornate_vase_web.glb) + 复古哑光漆红蹄形磁铁
 *      7. 三材古董八音盒 (r02_music_box_web.glb) — 自动按 Y 轴高度拆分为【铝座 / 银环 / 铜顶】3 独立擦拭区！
 *  - 所有器物统一挂载洗脏暖调 + 哑光污垢→丝绒金属反差 Shader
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
        roughness: 0.28,
        metalness: 0.82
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

  /**
   * Split a single normalized sculpted music-box GLB into 3 independent Y-tier sub-meshes:
   *   - aluminum base (yNorm < 0.34)
   *   - silver filigree middle band (0.34 <= yNorm < 0.65)
   *   - copper ornate dome top (yNorm >= 0.65)
   * Preserves 100% original sculpted normals, UVs, and textures while giving each tier its own independent scrubZone!
   */
  function splitMusicBoxGlbByTiers(sourceGroup, masks) {
    const outGroup = new THREE.Group();
    const box = new THREE.Box3().setFromObject(sourceGroup);
    const minY = box.min.y;
    const spanY = Math.max(0.001, box.max.y - box.min.y);

    sourceGroup.updateMatrixWorld(true);
    const tiers = {
      aluminum: { pos: [], nor: [], uv: [], mat: null },
      silver:   { pos: [], nor: [], uv: [], mat: null },
      copper:   { pos: [], nor: [], uv: [], mat: null }
    };

    const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
    const n0 = new THREE.Vector3(), n1 = new THREE.Vector3(), n2 = new THREE.Vector3();
    const normalMat = new THREE.Matrix3();

    sourceGroup.traverse(function (o) {
      if (!o.isMesh || !o.geometry) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      const posAttr = geo.attributes.position;
      const norAttr = geo.attributes.normal;
      const uvAttr = geo.attributes.uv;
      if (!posAttr) return;
      const origMat = Array.isArray(o.material) ? o.material[0] : o.material;
      ['aluminum', 'silver', 'copper'].forEach(function (k) { if (!tiers[k].mat) tiers[k].mat = origMat; });

      normalMat.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < posAttr.count; i += 3) {
        v0.fromBufferAttribute(posAttr, i).applyMatrix4(o.matrixWorld);
        v1.fromBufferAttribute(posAttr, i + 1).applyMatrix4(o.matrixWorld);
        v2.fromBufferAttribute(posAttr, i + 2).applyMatrix4(o.matrixWorld);
        const cy = ((v0.y + v1.y + v2.y) / 3 - minY) / spanY;
        const bucket = cy < 0.34 ? tiers.aluminum : (cy < 0.65 ? tiers.silver : tiers.copper);
        bucket.pos.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);

        if (norAttr) {
          n0.fromBufferAttribute(norAttr, i).applyMatrix3(normalMat).normalize();
          n1.fromBufferAttribute(norAttr, i + 1).applyMatrix3(normalMat).normalize();
          n2.fromBufferAttribute(norAttr, i + 2).applyMatrix3(normalMat).normalize();
          bucket.nor.push(n0.x, n0.y, n0.z, n1.x, n1.y, n1.z, n2.x, n2.y, n2.z);
        }
        if (uvAttr) {
          bucket.uv.push(
            uvAttr.getX(i), uvAttr.getY(i),
            uvAttr.getX(i + 1), uvAttr.getY(i + 1),
            uvAttr.getX(i + 2), uvAttr.getY(i + 2)
          );
        }
      }
    });

    const zoneCfg = {
      aluminum: { key: 'mb_glb_alum', zone: 'aluminum', cleanRough: 0.28, cleanMetal: 0.80, colA: 0x352b22, colB: 0x4e3e30, rough: 0.88 },
      silver:   { key: 'mb_glb_silv', zone: 'silver',   cleanRough: 0.22, cleanMetal: 0.86, colA: 0x33303a, colB: 0x4b4654, rough: 0.88 },
      copper:   { key: 'mb_glb_copp', zone: 'copper',   cleanRough: 0.24, cleanMetal: 0.84, colA: 0x4b8772, colB: 0x325e4f, rough: 0.90 }
    };

    const uniformsList = [];
    const hitMeshes = [];
    const zoneUniforms = { aluminum: [], silver: [], copper: [] };

    ['aluminum', 'silver', 'copper'].forEach(function (k) {
      const b = tiers[k];
      if (b.pos.length === 0) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      if (b.nor.length === b.pos.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      else g.computeVertexNormals();
      if (b.uv.length === (b.pos.length / 3) * 2) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      const m = new THREE.Mesh(g, b.mat ? b.mat.clone() : new THREE.MeshStandardMaterial({ color: 0xd8c4a0 }));
      outGroup.add(m);
      const res = applyMaskToObject(m, masks[k], zoneCfg[k]);
      zoneUniforms[k] = res.uniformsList;
      uniformsList.push.apply(uniformsList, res.uniformsList);
      hitMeshes.push.apply(hitMeshes, res.hitMeshes);
    });

    return { group: outGroup, windKey: null, zoneUniforms: zoneUniforms, uniformsList: uniformsList, hitMeshes: hitMeshes };
  }

  function buildWindingKey() {
    const keyG = new THREE.Group();
    const kMat = new THREE.MeshStandardMaterial({ color: 0xd9ad58, metalness: 0.78, roughness: 0.30 });
    const kStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.056, 12), kMat);
    kStem.rotation.z = Math.PI / 2; kStem.position.x = 0.028; keyG.add(kStem);
    const kBow = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.006, 8, 18), kMat);
    kBow.position.set(0.060, 0, 0); keyG.add(kBow);
    return keyG;
  }

  function buildVintageMagnet() {
    // Matte painted vintage terracotta-red horseshoe magnet (zero harsh plastic sheen!)
    const magG = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc2483a, roughness: 0.78, metalness: 0.04 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xcfd6de, roughness: 0.34, metalness: 0.76 });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.040, 0.0115, 12, 24, Math.PI), redMat);
    arch.rotation.z = -Math.PI / 2; magG.add(arch);
    [-0.040, 0.040].forEach(function (my) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.040, 12), redMat);
      arm.rotation.z = Math.PI / 2; arm.position.set(-0.020, my, 0); magG.add(arm);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0118, 0.0118, 0.020, 12), tipMat);
      tip.rotation.z = Math.PI / 2; tip.position.set(-0.050, my, 0); magG.add(tip);
    });
    magG.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    magG.position.set(0.36, 0.19, 0.02);
    magG.visible = false;
    return magG;
  }

  // ---- Fallback Builders (Only shown briefly before GLB finishes loading) ----
  function buildFallbackWok(mask) {
    const g = new THREE.Group();
    const profile = [
      new THREE.Vector2(0.001, 0.004), new THREE.Vector2(0.075, 0.004),
      new THREE.Vector2(0.145, 0.025), new THREE.Vector2(0.195, 0.068),
      new THREE.Vector2(0.215, 0.115), new THREE.Vector2(0.224, 0.122),
      new THREE.Vector2(0.210, 0.125), new THREE.Vector2(0.190, 0.074),
      new THREE.Vector2(0.140, 0.032), new THREE.Vector2(0.070, 0.012), new THREE.Vector2(0.001, 0.012)
    ];
    const wokMesh = new THREE.Mesh(new THREE.LatheGeometry(profile, 44), new THREE.MeshStandardMaterial({ color: 0x454952, roughness: 0.34, metalness: 0.78 }));
    g.add(wokMesh);
    const res = applyMaskToObject(wokMesh, mask, { key: 'wok_fb', cleanRough: 0.30, cleanMetal: 0.78, colA: 0x261d17, colB: 0x3b2c20, rough: 0.86 });
    g.rotation.x = 0.24; g.position.y = 0.04;
    return { group: g, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
  }

  function buildFallbackBangle(mask) {
    const g = new THREE.Group();
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.026, 20, 56), new THREE.MeshStandardMaterial({ color: 0xedf1f6, roughness: 0.24, metalness: 0.86 }));
    hoop.rotation.x = -0.62; hoop.position.y = 0.14; g.add(hoop);
    const res = applyMaskToObject(hoop, mask, { key: 'silver_fb', cleanRough: 0.22, cleanMetal: 0.86, colA: 0x33303a, colB: 0x4b4654, rough: 0.88 });
    return { group: g, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
  }

  function buildFallbackCamera(mask) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.27, 0.16), new THREE.MeshStandardMaterial({ color: 0xe2e7ee, roughness: 0.28, metalness: 0.80 }));
    body.position.y = 0.14; g.add(body);
    const res = applyMaskToObject(body, mask, { key: 'cam_fb', cleanRough: 0.26, cleanMetal: 0.82, colA: 0x3f362c, colB: 0x2a231c, rough: 0.88 });
    return { group: g, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
  }

  function buildFallbackVase(mask) {
    const g = new THREE.Group();
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.34, 32), new THREE.MeshStandardMaterial({ color: 0xd6894b, roughness: 0.28, metalness: 0.82 }));
    vase.position.y = 0.17; g.add(vase);
    const mag = buildVintageMagnet(); g.add(mag);
    const res = applyMaskToObject(vase, mask, { key: 'scam_fb', cleanRough: 0.26, cleanMetal: 0.82, colA: 0x6e583e, colB: 0x4b8772, rough: 0.92 });
    return { group: g, magnet: mag, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
  }

  function buildFallbackMusicBox(masks) {
    const g = new THREE.Group();
    const bA = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.17, 0.09, 32), new THREE.MeshStandardMaterial({ color: 0xe2e7ee })); bA.position.y = 0.045; g.add(bA);
    const bS = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.14, 0.08, 32), new THREE.MeshStandardMaterial({ color: 0xf0f4f8 })); bS.position.y = 0.13; g.add(bS);
    const bC = new THREE.Mesh(new THREE.SphereGeometry(0.135, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshStandardMaterial({ color: 0xdc954c })); bC.position.y = 0.17; g.add(bC);
    const rA = applyMaskToObject(bA, masks.aluminum, { key: 'mb_fb_a', zone: 'aluminum', cleanRough: 0.28, cleanMetal: 0.80, colA: 0x352b22, colB: 0x4e3e30, rough: 0.88 });
    const rS = applyMaskToObject(bS, masks.silver,   { key: 'mb_fb_s', zone: 'silver',   cleanRough: 0.22, cleanMetal: 0.86, colA: 0x33303a, colB: 0x4b4654, rough: 0.88 });
    const rC = applyMaskToObject(bC, masks.copper,   { key: 'mb_fb_c', zone: 'copper',   cleanRough: 0.24, cleanMetal: 0.84, colA: 0x4b8772, colB: 0x325e4f, rough: 0.90 });
    const keyG = buildWindingKey(); keyG.position.set(0.14, 0.055, 0); g.add(keyG);
    return {
      group: g, windKey: keyG,
      zoneUniforms: { aluminum: rA.uniformsList, silver: rS.uniformsList, copper: rC.uniformsList },
      uniformsList: rA.uniformsList.concat(rS.uniformsList, rC.uniformsList),
      hitMeshes: rA.hitMeshes.concat(rS.hitMeshes, rC.hitMeshes)
    };
  }

  // ---- Main 7-Antique Builder (All 7 GLB-First!) ----
  function createAntique(levelKey, glbCache) {
    const S = window.RestoreShaders;

    if (levelKey === 'kettle') {
      const mask = S.createScrubMask('limescale');
      const rootG = new THREE.Group();
      let res;
      if (glbCache.copper_kettle) {
        const clone = glbCache.copper_kettle.clone(true);
        rootG.add(clone);
        res = applyMaskToObject(clone, mask, { key: 'kettle', cleanRough: 0.25, cleanMetal: 0.82, colA: 0xe6dfd0, colB: 0xc6bba3, rough: 0.92 });
      } else {
        const kBody = new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 22), new THREE.MeshStandardMaterial({ color: 0xd47a4a }));
        kBody.scale.set(1.1, 0.85, 1.1); kBody.position.y = 0.13; rootG.add(kBody);
        res = applyMaskToObject(kBody, mask, { key: 'kettle_fb', cleanRough: 0.26, cleanMetal: 0.82 });
      }
      return { group: rootG, masks: { main: mask }, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
    }

    if (levelKey === 'wok') {
      const mask = S.createScrubMask('grease');
      if (glbCache.iron_wok) {
        const rootG = new THREE.Group();
        const clone = glbCache.iron_wok.clone(true);
        clone.rotation.set(0.10, 0.92, 0);
        clone.position.y = 0.045;
        rootG.add(clone);
        const res = applyMaskToObject(clone, mask, { key: 'wok', cleanRough: 0.30, cleanMetal: 0.78, colA: 0x261d17, colB: 0x3b2c20, rough: 0.88 });
        return { group: rootG, masks: { main: mask }, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
      }
      const built = buildFallbackWok(mask);
      return { group: built.group, masks: { main: mask }, uniformsList: built.uniformsList, hitMeshes: built.hitMeshes };
    }

    if (levelKey === 'mirror') {
      const mask = S.createScrubMask('verdigris');
      const rootG = new THREE.Group();
      let res;
      if (glbCache.brass_mirror) {
        const clone = glbCache.brass_mirror.clone(true);
        rootG.add(clone);
        res = applyMaskToObject(clone, mask, { key: 'mirror', cleanRough: 0.24, cleanMetal: 0.84, colA: 0x4b8772, colB: 0x325e4f, rough: 0.90 });
      } else {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.024, 32), new THREE.MeshStandardMaterial({ color: 0xdeb25a }));
        disc.rotation.x = Math.PI / 2; disc.position.y = 0.18; rootG.add(disc);
        res = applyMaskToObject(disc, mask, { key: 'mirror_fb', cleanRough: 0.24, cleanMetal: 0.84 });
      }
      return { group: rootG, masks: { main: mask }, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
    }

    if (levelKey === 'bangle') {
      const mask = S.createScrubMask('tarnish');
      if (glbCache.silver_bangle) {
        const rootG = new THREE.Group();
        const clone = glbCache.silver_bangle.clone(true);
        clone.rotation.set(-0.22, 0.72, 0);
        rootG.add(clone);
        const res = applyMaskToObject(clone, mask, { key: 'silver', cleanRough: 0.22, cleanMetal: 0.86, colA: 0x33303a, colB: 0x4b4654, rough: 0.88 });
        return { group: rootG, masks: { main: mask }, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
      }
      const built = buildFallbackBangle(mask);
      return { group: built.group, masks: { main: mask }, uniformsList: built.uniformsList, hitMeshes: built.hitMeshes };
    }

    if (levelKey === 'camera') {
      const mask = S.createScrubMask('grease');
      if (glbCache.vintage_camera) {
        const rootG = new THREE.Group();
        const clone = glbCache.vintage_camera.clone(true);
        clone.rotation.y = -0.36;
        rootG.add(clone);
        const res = applyMaskToObject(clone, mask, { key: 'camera', cleanRough: 0.26, cleanMetal: 0.82, colA: 0x3f362c, colB: 0x2a231c, rough: 0.88 });
        return { group: rootG, masks: { main: mask }, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
      }
      const built = buildFallbackCamera(mask);
      return { group: built.group, masks: { main: mask }, uniformsList: built.uniformsList, hitMeshes: built.hitMeshes };
    }

    if (levelKey === 'buddha') {
      const mask = S.createScrubMask('scam_mud');
      if (glbCache.ornate_vase) {
        const rootG = new THREE.Group();
        const clone = glbCache.ornate_vase.clone(true);
        rootG.add(clone);
        const mag = buildVintageMagnet();
        rootG.add(mag);
        const res = applyMaskToObject(clone, mask, { key: 'scam', cleanRough: 0.26, cleanMetal: 0.82, colA: 0x6e583e, colB: 0x4b8772, rough: 0.92 });
        return { group: rootG, magnet: mag, masks: { main: mask }, uniformsList: res.uniformsList, hitMeshes: res.hitMeshes };
      }
      const built = buildFallbackVase(mask);
      return { group: built.group, magnet: built.magnet, masks: { main: mask }, uniformsList: built.uniformsList, hitMeshes: built.hitMeshes };
    }

    if (levelKey === 'musicbox') {
      const masks = {
        copper:   S.createScrubMask('verdigris'),
        silver:   S.createScrubMask('tarnish'),
        aluminum: S.createScrubMask('grease')
      };
      if (glbCache.music_box) {
        const clone = glbCache.music_box.clone(true);
        clone.rotation.y = 0.65; // Show sculpted brass winding key nicely on the front-right!
        const built = splitMusicBoxGlbByTiers(clone, masks);
        return {
          group: built.group,
          windKey: built.windKey,
          zoneUniforms: built.zoneUniforms,
          masks: masks,
          uniformsList: built.uniformsList,
          hitMeshes: built.hitMeshes
        };
      }
      const fb = buildFallbackMusicBox(masks);
      return {
        group: fb.group,
        windKey: fb.windKey,
        zoneUniforms: fb.zoneUniforms,
        masks: masks,
        uniformsList: fb.uniformsList,
        hitMeshes: fb.hitMeshes
      };
    }

    return null;
  }

  root.RestoreAntiques = {
    normalizeGroup: normalizeGroup,
    createAntique: createAntique
  };
})(window);
