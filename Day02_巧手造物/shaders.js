/**
 * 《巷口焕新铺》— 路线 1 风格化暖光实时 UV 擦拭着色器 + 柔和手绘质感贴图库
 * 升级要点：
 *  - 擦拭遮罩降为 256x256 + 33ms 上传节流（手机端稳 60fps）
 *  - 统一 Albedo 洗脏暖调覆写（提亮混元暗角 + 柔化油腻对比 + 暖杏色域统一）
 *  - uClean 控制“哑光厚垢(roughness 0.86, metalness 0.16) → 丝绒暖金/古银(roughness 0.26, metalness 0.82)” + 4% 微细颗粒
 *  - 低饱和松墨绿亚麻修缮垫 + 柔和暖蜂蜜橡木桌面 + 暖紫棕接触阴影（彻底告别死黑影与塑料高光）
 */
(function (root) {
  'use strict';

  function makeSeededRand(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  const GRIME_PRESETS = {
    limescale: { colA: 0xe6dfd0, colB: 0xc8bda5, wetCol: 0xfff8e6, rough: 0.92, metal: 0.08 },
    grease:    { colA: 0x2b221b, colB: 0x443326, wetCol: 0x5c4228, rough: 0.84, metal: 0.06 },
    verdigris: { colA: 0x4b8772, colB: 0x336052, wetCol: 0x62b898, rough: 0.90, metal: 0.08 },
    tarnish:   { colA: 0x35313b, colB: 0x4c4654, wetCol: 0x828894, rough: 0.86, metal: 0.16 },
    scam_mud:  { colA: 0x765e44, colB: 0x564331, wetCol: 0x4b8772, rough: 0.92, metal: 0.06 }
  };

  // ---- 1. Dynamic UV-Space Scrubbing Mask Controller (256x256 + 33ms Upload Throttle) ----
  function createScrubMask(presetKey) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;

    let lastUploadTs = 0;
    let dirtyPending = false;

    function markDirty(forceNow) {
      const now = performance.now();
      if (forceNow || now - lastUploadTs >= 33) {
        tex.needsUpdate = true;
        lastUploadTs = now;
        dirtyPending = false;
      } else {
        dirtyPending = true;
      }
    }

    function flush() {
      if (dirtyPending && performance.now() - lastUploadTs >= 33) {
        tex.needsUpdate = true;
        lastUploadTs = performance.now();
        dirtyPending = false;
      }
    }

    // Fast O(1) 24x24 grid tracker
    const G = 24;
    const grid = new Uint8Array(G * G);
    let activeCells = G * G;
    let validMask = null;

    function initFromGeometry(geometries) {
      validMask = new Uint8Array(G * G);
      let count = 0;
      (geometries || []).forEach(function (geo) {
        const uv = geo && geo.attributes && geo.attributes.uv;
        if (!uv) return;
        for (let i = 0; i < uv.count; i++) {
          let u = uv.getX(i) % 1; if (u < 0) u += 1;
          let v = uv.getY(i) % 1; if (v < 0) v += 1;
          const gx = Math.min(G - 1, Math.floor(u * G));
          const gy = Math.min(G - 1, Math.floor(v * G));
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nx = Math.max(0, Math.min(G - 1, gx + dx));
              const ny = Math.max(0, Math.min(G - 1, gy + dy));
              const idx = ny * G + nx;
              if (!validMask[idx]) { validMask[idx] = 1; count++; }
            }
          }
        }
      });
      activeCells = Math.max(12, count);
    }

    function paintAtUV(u, v, radiusUv, channel, strength) {
      let uu = u % 1; if (uu < 0) uu += 1;
      let vv = v % 1; if (vv < 0) vv += 1;
      const cx = uu * size;
      const cy = (1 - vv) * size;
      const rPx = (radiusUv || 0.115) * size;

      const offs = [0];
      if (cx < rPx) offs.push(size);
      if (cx > size - rPx) offs.push(-size);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const isDmg = (channel === 'damage');
      const alpha = Math.min(1, strength || 0.62);
      offs.forEach(function (ox) {
        const g = ctx.createRadialGradient(cx + ox, cy, rPx * 0.16, cx + ox, cy, rPx);
        if (isDmg) {
          g.addColorStop(0, 'rgba(0, 255, 0, ' + alpha + ')');
          g.addColorStop(0.65, 'rgba(0, 220, 0, ' + (alpha * 0.55) + ')');
          g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          g.addColorStop(0, 'rgba(255, 0, 0, ' + alpha + ')');
          g.addColorStop(0.62, 'rgba(255, 0, 0, ' + (alpha * 0.72) + ')');
          g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx + ox, cy, rPx, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
      markDirty(false);

      if (!isDmg) {
        const gx0 = Math.floor(uu * G);
        const gy0 = Math.floor(vv * G);
        const rCells = Math.max(1, Math.ceil((radiusUv || 0.115) * G));
        for (let dy = -rCells; dy <= rCells; dy++) {
          for (let dx = -rCells; dx <= rCells; dx++) {
            if (dx * dx + dy * dy > rCells * rCells + 1) continue;
            const nx = (gx0 + dx + G) % G;
            const ny = Math.max(0, Math.min(G - 1, gy0 + dy));
            const idx = ny * G + nx;
            grid[idx] = Math.min(255, grid[idx] + Math.round(alpha * 195));
          }
        }
      }
      return getCleanPct();
    }

    function fillClean(amount01) {
      const v = Math.round(Math.max(0, Math.min(1, amount01)) * 255);
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgb(' + v + ', 0, 0)';
      ctx.fillRect(0, 0, size, size);
      ctx.restore();
      markDirty(true);
      grid.fill(v);
    }

    function fillDamage(amount01) {
      const v = Math.round(Math.max(0, Math.min(1, amount01)) * 255);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(0, ' + v + ', 0, 0.85)';
      ctx.fillRect(0, 0, size, size);
      ctx.restore();
      markDirty(true);
    }

    function getCleanPct() {
      let sum = 0;
      for (let i = 0; i < G * G; i++) {
        if (!validMask || validMask[i]) sum += (grid[i] >= 120 ? 1 : grid[i] / 120);
      }
      return Math.min(100, Math.round((sum / activeCells) * 100));
    }

    function reset() {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, size, size);
      markDirty(true);
      grid.fill(0);
    }

    return {
      texture: tex,
      preset: GRIME_PRESETS[presetKey] || GRIME_PRESETS.limescale,
      initFromGeometry: initFromGeometry,
      paintAtUV: paintAtUV,
      fillClean: fillClean,
      fillDamage: fillDamage,
      getCleanPct: getCleanPct,
      flush: flush,
      reset: reset
    };
  }

  // ---- 2. Unified Stylized Warm Wash + Grime-to-Velvet-Metal Shader ----
  function patchMaterialWithGrime(mat, scrubMask, opts) {
    const o = opts || {};
    const p = scrubMask.preset;
    const uniforms = {
      uCleanMask:  { value: scrubMask.texture },
      uGrimeColA:  { value: new THREE.Color(o.colA !== undefined ? o.colA : p.colA) },
      uGrimeColB:  { value: new THREE.Color(o.colB !== undefined ? o.colB : p.colB) },
      uGrimeRough: { value: o.rough !== undefined ? o.rough : 0.86 },
      uCleanRough: { value: o.cleanRough !== undefined ? o.cleanRough : 0.26 },
      uCleanMetal: { value: o.cleanMetal !== undefined ? o.cleanMetal : 0.82 },
      uOilSeal:    { value: 0.0 },
      uAutoClean:  { value: 0.0 }
    };

    mat.onBeforeCompile = function (shader) {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vRestoreUv;\nvarying vec3 vRestorePos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRestoreUv = uv;\nvRestorePos = position;');

      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', [
          '#include <common>',
          'uniform sampler2D uCleanMask;',
          'uniform vec3 uGrimeColA;',
          'uniform vec3 uGrimeColB;',
          'uniform float uGrimeRough;',
          'uniform float uCleanRough;',
          'uniform float uCleanMetal;',
          'uniform float uOilSeal;',
          'uniform float uAutoClean;',
          'varying vec2 vRestoreUv;',
          'varying vec3 vRestorePos;',
          'float rHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float rNoise(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(rHash(i),rHash(i+vec2(1,0)),f.x), mix(rHash(i+vec2(0,1)),rHash(i+vec2(1,1)),f.x), f.y); }',
          'float rFbm(vec2 p){ return 0.5*rNoise(p) + 0.3*rNoise(p*2.3) + 0.2*rNoise(p*5.1); }'
        ].join('\n'))
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          '// Unified Stylized Albedo Wash (lifts dark AI shadows & unifies into warm apricot gamut)',
          'vec3 wBase = pow(max(diffuseColor.rgb, vec3(0.0001)), vec3(0.88));',
          'wBase = mix(vec3(0.5), wBase, 0.78);',
          'wBase = mix(wBase * vec3(1.06, 1.00, 0.90), vec3(0.98, 0.91, 0.80), 0.06);',
          'vec4 rMask = texture2D(uCleanMask, vRestoreUv);',
          'float rPat = rFbm(vRestoreUv * 18.0 + vRestorePos.xy * 6.0);',
          'float rGrain = (rNoise(vRestoreUv * 88.0) - 0.5) * 0.04;',
          'float rCleanRaw = max(rMask.r, uAutoClean);',
          'float rClean = smoothstep(0.15, 0.78, rCleanRaw + (rPat - 0.5) * 0.26);',
          'float rDmg = clamp(rMask.g * 1.35, 0.0, 1.0);',
          'vec3 rGrimeCol = mix(uGrimeColB, uGrimeColA, smoothstep(0.22, 0.78, rPat)) + rGrain;',
          'diffuseColor.rgb = mix(rGrimeCol, wBase + rGrain * 0.65, rClean);',
          '// Oil-seal warm seasoned sheen on cast-iron wok',
          'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.80, uOilSeal * 0.52);',
          '// Scratches or dark alkali corrosion pits',
          'vec3 rDmgCol = mix(vec3(0.20, 0.19, 0.22), vec3(0.82, 0.80, 0.78), step(0.62, rNoise(vRestoreUv * 72.0)));',
          'diffuseColor.rgb = mix(diffuseColor.rgb, rDmgCol, rDmg * 0.82);'
        ].join('\n'))
        .replace('#include <roughnessmap_fragment>', [
          '#include <roughnessmap_fragment>',
          'float rMicro = (rNoise(vRestoreUv * 92.0) - 0.5) * 0.04;',
          'roughnessFactor = clamp(mix(uGrimeRough, max(0.20, uCleanRough - uOilSeal * 0.05), smoothstep(0.15, 0.95, rClean)) + rMicro, 0.18, 0.96);',
          'roughnessFactor = mix(roughnessFactor, 0.93, rDmg);'
        ].join('\n'))
        .replace('#include <metalnessmap_fragment>', [
          '#include <metalnessmap_fragment>',
          'metalnessFactor = mix(0.16, uCleanMetal, rClean);',
          'metalnessFactor = mix(metalnessFactor, 0.14, rDmg);'
        ].join('\n'));
    };
    mat.customProgramCacheKey = function () { return 'restore_stylized_v2_' + (o.key || 'std'); };
    mat.needsUpdate = true;
    mat.userData.restoreUniforms = uniforms;
    return uniforms;
  }

  // ---- 3. Warm Cozy Matte Tabletop Textures (Honey Maple Oak, Pine-Ink Linen Mat, Lavender-Warm Contact Shadow) ----
  let _oakCache = null;
  function getOakTextures() {
    if (_oakCache) return _oakCache;
    const w = 512, h = 512;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const b = document.createElement('canvas'); b.width = w; b.height = h;
    const bctx = b.getContext('2d');
    const rand = makeSeededRand(4201);
    const planks = 5, ph = h / planks;
    // Soft sunlit apricot-honey wood palette (Assemble with Care warmth!)
    const tones = ['#d5b48c', '#cfa97e', '#dab992', '#cba579', '#d2af85'];
    for (let p = 0; p < planks; p++) {
      const y0 = p * ph;
      ctx.fillStyle = tones[p % tones.length]; ctx.fillRect(0, y0, w, ph + 1);
      bctx.fillStyle = '#808080'; bctx.fillRect(0, y0, w, ph + 1);
      for (let i = 0; i < 42; i++) {
        const gy = y0 + rand() * ph, dark = rand() > 0.45, wave = (rand() - 0.5) * 5;
        ctx.strokeStyle = dark ? ('rgba(128,88,52,' + (0.04 + rand() * 0.08).toFixed(3) + ')') : ('rgba(252,235,208,' + (0.06 + rand() * 0.08).toFixed(3) + ')');
        ctx.lineWidth = 1.0 + rand() * 2.2;
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.bezierCurveTo(w * 0.33, gy + wave, w * 0.66, gy - wave, w, gy); ctx.stroke();
        bctx.strokeStyle = dark ? 'rgba(60,60,60,0.14)' : 'rgba(200,200,200,0.12)';
        bctx.beginPath(); bctx.moveTo(0, gy); bctx.bezierCurveTo(w * 0.33, gy + wave, w * 0.66, gy - wave, w, gy); bctx.stroke();
      }
      // Subtle soft plank seam (no harsh dark lines)
      ctx.fillStyle = 'rgba(116,78,48,0.22)'; ctx.fillRect(0, y0, w, 1.5);
      bctx.fillStyle = '#484848'; bctx.fillRect(0, y0, w, 2);
    }
    const diff = new THREE.CanvasTexture(c); diff.colorSpace = THREE.SRGBColorSpace; diff.wrapS = diff.wrapT = THREE.RepeatWrapping;
    const bump = new THREE.CanvasTexture(b); bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    _oakCache = { map: diff, bumpMap: bump };
    return _oakCache;
  }

  let _velvetTex = null;
  function getVelvetMatTexture() {
    if (_velvetTex) return _velvetTex;
    const c = document.createElement('canvas'); c.width = 512; c.height = 384;
    const ctx = c.getContext('2d');
    const rand = makeSeededRand(7721);
    // Low-saturation matte Pine-Ink Linen (#3A524B) — refined, cozy, zero billiard-green harshness!
    const g = ctx.createRadialGradient(256, 192, 24, 256, 192, 290);
    g.addColorStop(0, '#466159');
    g.addColorStop(0.78, '#3a524b');
    g.addColorStop(1, '#2f433d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 384);

    // Subtle woven linen warp & weft lines
    ctx.strokeStyle = 'rgba(245, 236, 218, 0.032)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 512; x += 4) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 384); ctx.stroke(); }
    for (let y = 0; y < 384; y += 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }

    // Hand-stitched warm antique linen border (#E4D3B3)
    ctx.strokeStyle = 'rgba(228, 211, 179, 0.68)'; ctx.lineWidth = 3; ctx.strokeRect(18, 18, 476, 348);
    ctx.strokeStyle = 'rgba(228, 211, 179, 0.36)'; ctx.lineWidth = 1.5; ctx.setLineDash([7, 6]);
    ctx.strokeRect(27, 27, 458, 330); ctx.setLineDash([]);

    // Gentle fabric grain speckles
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,248,235,0.035)' : 'rgba(30,22,28,0.04)';
      ctx.fillRect(rand() * 512, rand() * 384, 2, 2);
    }
    _velvetTex = new THREE.CanvasTexture(c); _velvetTex.colorSpace = THREE.SRGBColorSpace;
    return _velvetTex;
  }

  let _contactShadowTex = null;
  function createContactShadow(rx, rz, opacity) {
    if (!_contactShadowTex) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128;
      const ctx = c.getContext('2d');
      // Warm plum-brown ambient shadow (NEVER dead muddy black!)
      const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      g.addColorStop(0.0, 'rgba(64, 46, 58, 0.46)');
      g.addColorStop(0.55, 'rgba(64, 46, 58, 0.20)');
      g.addColorStop(1.0, 'rgba(64, 46, 58, 0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
      _contactShadowTex = new THREE.CanvasTexture(c);
    }
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry((rx || 0.2) * 2.2, (rz || rx || 0.2) * 2.2),
      new THREE.MeshBasicMaterial({ map: _contactShadowTex, transparent: true, opacity: opacity || 0.72, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2; m.position.y = 0.002; m.renderOrder = 2;
    return m;
  }

  let _softPartTex = null;
  function getSoftParticleTexture() {
    if (_softPartTex) return _softPartTex;
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0, 'rgba(255,252,244,0.96)');
    g.addColorStop(0.4, 'rgba(255,250,240,0.52)');
    g.addColorStop(1, 'rgba(255,250,240,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    _softPartTex = new THREE.CanvasTexture(c);
    return _softPartTex;
  }

  let _foilTex = null;
  function getFoilTexture() {
    if (_foilTex) return _foilTex;
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const rand = makeSeededRand(5501);
    ctx.fillStyle = '#cdd3da'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 180; i++) {
      const x = rand() * 256, y = rand() * 256, r = 8 + rand() * 26;
      const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      g.addColorStop(0, 'rgba(255,252,245,0.55)');
      g.addColorStop(0.5, 'rgba(136,144,156,0.22)');
      g.addColorStop(1, 'rgba(245,248,252,0.45)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill();
    }
    _foilTex = new THREE.CanvasTexture(c); _foilTex.colorSpace = THREE.SRGBColorSpace;
    return _foilTex;
  }

  root.RestoreShaders = {
    GRIME_PRESETS: GRIME_PRESETS,
    createScrubMask: createScrubMask,
    patchMaterialWithGrime: patchMaterialWithGrime,
    getOakTextures: getOakTextures,
    getVelvetMatTexture: getVelvetMatTexture,
    createContactShadow: createContactShadow,
    getSoftParticleTexture: getSoftParticleTexture,
    getFoilTexture: getFoilTexture
  };
})(window);
