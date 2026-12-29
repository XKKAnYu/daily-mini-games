/**
 * StylizedTabletopRig — 《每天一个小游》通用暖阳俯拍风格化 3D 底盘 (window.StylizedTabletopRig)
 * 沉淀自双智能体路线 1 规范（可直接复用于 Day 02《巷口焕新铺》与 Day 01《妙手奇物局》）：
 *  1. 零开销世界坐标 XZ 窗格斜阳投影 (Window Gobo Shader)：暖杏金(#FFE0A3) × 冷薰衣草紫灰(#8E87A8)
 *  2. 混元 AI 贴图统一洗脏暖调覆写 (patchStylizedWash)：提亮脏暗角 + 柔化油腻对比 + 灭塑料高光
 *  3. 暖调无眩光 Studio PMREM 环境贴图（保留丝绒暖金/古银反光，绝无死黑反射块）
 *  4. 64 槽零 GC 粒子对象池 (createParticlePool)，手机端稳 60fps
 */
(function (root) {
  'use strict';

  const PALETTE = {
    sunApricot: 0xffe0a3,
    skyLavender: 0xa69ec0,
    woodBounce: 0xc99d74,
    rimCool: 0xbcb6dc,
    shadowTint: new THREE.Color(0.64, 0.56, 0.70), // Unmistakable warm-lavender shade!
    warmSunTint: new THREE.Color(1.18, 1.08, 0.90) // Radiant sunlit apricot windowpane!
  };

  let _goboTex = null;

  /**
   * 256x256 crisp-yet-soft afternoon mullion windowpane Gobo texture (Assemble with Care signature!).
   */
  function getWindowGoboTexture() {
    if (_goboTex) return _goboTex;
    const S = 256;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, S, S);

    ctx.save();
    ctx.filter = 'blur(4px)';
    ctx.fillStyle = '#ffffff';
    // 2x2 generous sunlit windowpanes separated by bold warm wooden mullion cross!
    const pad = 16;
    const bar = 28;
    const pw = (S - pad * 2 - bar) * 0.5;
    const ph = (S - pad * 2 - bar) * 0.5;
    ctx.fillRect(pad, pad, pw, ph);
    ctx.fillRect(pad + pw + bar, pad, pw, ph);
    ctx.fillRect(pad, pad + ph + bar, pw, ph);
    ctx.fillRect(pad + pw + bar, pad + ph + bar, pw, ph);
    ctx.restore();

    _goboTex = new THREE.CanvasTexture(c);
    _goboTex.wrapS = _goboTex.wrapT = THREE.RepeatWrapping;
    _goboTex.minFilter = THREE.LinearFilter;
    _goboTex.magFilter = THREE.LinearFilter;
    return _goboTex;
  }

  /**
   * Inject zero-cost World-XZ diagonal Window Gobo light & lavender-warm shadow tint into any surface material.
   * Uses both diffuse shade modulation AND subtle sunlit emissive warmth so afternoon sunbeams glow vividly!
   */
  function patchWorldGobo(mat, opts) {
    if (!mat) return null;
    mat.userData = mat.userData || {};
    if (mat.userData.__goboPatched) return mat.userData.__goboUniforms || null;
    mat.userData.__goboPatched = true;
    const o = opts || {};
    const uniforms = {
      uGoboTex:      { value: getWindowGoboTexture() },
      uGoboScale:    { value: o.scale !== undefined ? o.scale : 0.78 },
      uGoboAngle:    { value: o.angle !== undefined ? o.angle : 0.36 },
      uGoboOffset:   { value: new THREE.Vector2(o.offX !== undefined ? o.offX : 0.48, o.offZ !== undefined ? o.offZ : 0.50) },
      uGoboStrength: { value: o.strength !== undefined ? o.strength : 0.85 },
      uGoboShadow:   { value: PALETTE.shadowTint.clone() },
      uGoboSun:      { value: PALETTE.warmSunTint.clone() }
    };
    mat.userData.__goboUniforms = uniforms;

    const prevCompile = mat.onBeforeCompile;
    mat.onBeforeCompile = function (shader, renderer) {
      if (prevCompile) prevCompile(shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGoboWorldPos;')
        .replace('#include <project_vertex>', 'vGoboWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>');

      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', [
          '#include <common>',
          'uniform sampler2D uGoboTex;',
          'uniform float uGoboScale;',
          'uniform float uGoboAngle;',
          'uniform vec2 uGoboOffset;',
          'uniform float uGoboStrength;',
          'uniform vec3 uGoboShadow;',
          'uniform vec3 uGoboSun;',
          'varying vec3 vGoboWorldPos;'
        ].join('\n'))
        .replace('#include <map_fragment>', [
          '#include <map_fragment>',
          'float gC = cos(uGoboAngle), gS = sin(uGoboAngle);',
          'vec2 gCoord = (vGoboWorldPos.xz + vec2(vGoboWorldPos.y * 0.45, vGoboWorldPos.y * 0.30)) * uGoboScale;',
          'vec2 gUv = vec2(gCoord.x * gC - gCoord.y * gS, gCoord.x * gS + gCoord.y * gC) + uGoboOffset;',
          'float gMask = texture2D(uGoboTex, gUv).r;',
          'vec3 gLightMod = mix(uGoboShadow, uGoboSun, gMask);',
          'diffuseColor.rgb *= mix(vec3(1.0), gLightMod, uGoboStrength);'
        ].join('\n'))
        .replace('#include <emissivemap_fragment>', [
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance += vec3(0.065, 0.042, 0.010) * gMask * uGoboStrength;'
        ].join('\n'));
    };
    mat.customProgramCacheKey = function () { return 'stylized_gobo_v2_' + (o.key || 'std'); };
    mat.needsUpdate = true;
    return uniforms;
  }

  /**
   * Inject unified Stylized Albedo Wash into non-scrubbed props (wooden tray, ceramic tools, Hunyuan props)
   * so every model shares the exact same warm-apricot matte harmony (zero plastic sheen, zero muddy darks).
   */
  function patchStylizedWash(mat, opts) {
    if (!mat) return;
    mat.userData = mat.userData || {};
    if (mat.userData.__washPatched || mat.userData.__goboPatched) return;
    mat.userData.__washPatched = true;
    const o = opts || {};
    if (o.forceMatte !== false) {
      mat.roughness = Math.max(o.minRough || 0.76, Math.min(o.maxRough || 0.92, mat.roughness || 0.82));
      if (o.nonMetal) mat.metalness = 0.0;
    }
    mat.onBeforeCompile = function (shader) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', [
        '#include <color_fragment>',
        'vec3 wCol = pow(max(diffuseColor.rgb, vec3(0.0001)), vec3(0.88));',
        'wCol = mix(vec3(0.5), wCol, 0.80);',
        'diffuseColor.rgb = mix(wCol * vec3(1.06, 1.00, 0.90), vec3(0.98, 0.91, 0.80), 0.06);'
      ].join('\n'));
    };
    mat.customProgramCacheKey = function () { return 'stylized_wash_v1_' + (o.key || 'std'); };
    mat.needsUpdate = true;
  }

  /**
   * Build warm, creamy, low-glare studio PMREM so polished bronze/silver gleams silky-warm
   * (never harsh chrome or black floor-patch reflections).
   */
  function createWarmStudioEnv(renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0xdccbb4);

    // Main sunlit apricot window card (upper left)
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(11, 8), new THREE.MeshBasicMaterial({ color: 0xfff3d8, side: THREE.DoubleSide }));
    p1.position.set(-5.2, 4.4, 2.8); p1.lookAt(0, 0, 0); envScene.add(p1);

    // Warm cream fill bounce card (right)
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshBasicMaterial({ color: 0xf9e3be, side: THREE.DoubleSide }));
    p2.position.set(5.4, 3.6, 2.5); p2.lookAt(0, 0, 0); envScene.add(p2);

    // Soft lavender-blue skylight card (back-top for cool-warm rim harmony!)
    const p3 = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), new THREE.MeshBasicMaterial({ color: 0xd8d4ec, side: THREE.DoubleSide }));
    p3.position.set(0.4, 6.2, -4.5); p3.lookAt(0, 0, 0); envScene.add(p3);

    // Warm honey-wood floor bounce card (zero black under-reflection!)
    const p4 = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), new THREE.MeshBasicMaterial({ color: 0xc29e76, side: THREE.DoubleSide }));
    p4.position.set(0, -4.2, 1.0); p4.lookAt(0, 0, 0); envScene.add(p4);

    const tex = pmrem.fromScene(envScene, 0.045).texture;
    pmrem.dispose();
    return tex;
  }

  /**
   * Configure warm sunlit tabletop dual-temperature lighting with mobile-friendly shadow map.
   */
  function setupWarmLighting(scene, isMobile) {
    const hemi = new THREE.HemisphereLight(0xf6ecdf, 0x9b828e, 1.25);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(PALETTE.sunApricot, 2.25);
    sun.position.set(-2.6, 4.4, 2.0);
    sun.castShadow = true;
    const smSize = isMobile ? 1024 : 1536;
    sun.shadow.mapSize.set(smSize, smSize);
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 10.5;
    sun.shadow.camera.left = -1.35; sun.shadow.camera.right = 1.35;
    sun.shadow.camera.top = 1.35; sun.shadow.camera.bottom = -1.35;
    sun.shadow.bias = -0.0005;
    sun.shadow.radius = 3.2;
    scene.add(sun);

    // Cool lavender back-right rim light for Assemble-with-Care silhouette separation!
    const rim = new THREE.DirectionalLight(PALETTE.rimCool, 0.72);
    rim.position.set(2.8, 2.4, -2.4);
    scene.add(rim);

    return { hemi: hemi, sun: sun, rim: rim };
  }

  /**
   * 64-slot Zero-GC Pooled Sprite Particle System (eliminates mobile GC jank during scrubbing!)
   */
  function createParticlePool(scene, softTex, capacity) {
    const cap = capacity || 64;
    const pool = [];
    let cursor = 0;

    for (let i = 0; i < cap; i++) {
      const mat = new THREE.SpriteMaterial({
        map: softTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      sp.renderOrder = 16;
      scene.add(sp);
      pool.push({
        sp: sp,
        vel: new THREE.Vector3(),
        grav: 0,
        life: 0,
        maxLife: 0.6,
        baseSz: 0.025,
        active: false
      });
    }

    function spawnBurst(posW, count, colHex, sz, spread, upVel, grav, life) {
      const n = Math.min(count, cap);
      for (let i = 0; i < n; i++) {
        const p = pool[cursor];
        cursor = (cursor + 1) % cap;
        p.active = true;
        p.life = 0;
        p.maxLife = (life || 0.65) * (0.72 + Math.random() * 0.48);
        p.grav = grav || 0;
        p.baseSz = sz * (0.68 + Math.random() * 0.78);
        p.vel.set(
          (Math.random() - 0.5) * spread,
          upVel * (0.55 + Math.random() * 0.75),
          (Math.random() - 0.5) * spread
        );
        p.sp.position.copy(posW).add(new THREE.Vector3(
          (Math.random() - 0.5) * 0.036,
          (Math.random() - 0.5) * 0.036,
          (Math.random() - 0.5) * 0.036
        ));
        p.sp.material.color.setHex(colHex);
        p.sp.material.opacity = 0.88;
        p.sp.scale.setScalar(p.baseSz);
        p.sp.visible = true;
      }
    }

    function update(dt) {
      for (let i = 0; i < cap; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          p.sp.visible = false;
          continue;
        }
        p.vel.y += p.grav * dt;
        p.sp.position.addScaledVector(p.vel, dt);
        const k = p.life / p.maxLife;
        p.sp.scale.setScalar(p.baseSz * (0.78 + k * 0.95));
        p.sp.material.opacity = 0.86 * (1 - k);
      }
    }

    return { spawnBurst: spawnBurst, update: update };
  }

  root.StylizedTabletopRig = {
    PALETTE: PALETTE,
    getWindowGoboTexture: getWindowGoboTexture,
    patchWorldGobo: patchWorldGobo,
    patchStylizedWash: patchStylizedWash,
    createWarmStudioEnv: createWarmStudioEnv,
    setupWarmLighting: setupWarmLighting,
    createParticlePool: createParticlePool
  };
})(window);
