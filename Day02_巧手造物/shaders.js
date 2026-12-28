/**
 * 《巷口焕新铺》— 3D 实时 UV 擦拭脏污剥离 PBR 着色器 + 暖阳老木质感贴图库
 * 核心魔法：
 *  - 为每件 3D 老物件绑定一张动态 512x512 Canvas 遮罩贴图（R = 已擦净度 0..1，G = 刮花/碱蚀损伤 0..1）
 *  - 通过 MeshStandardMaterial.onBeforeCompile 实时注入：
 *      R=0：高粗糙(0.95)、零金属度(0.03)的斑驳厚重污垢（灰白水垢/黑焦油垢/孔雀铜绿/黑硫化银/做旧泥）
 *      R=1：低粗糙(0.14)、高金属度(0.92)的炫目镜面 PBR 原生光泽（随手指划过沿锯齿噪点边缘实时蜕皮！）
 *      G>0：刺眼钢丝划痕或强碱啃蚀黑麻坑！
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
    limescale: { colA: 0xe6e0cf, colB: 0xc2b89e, wetCol: 0xfff8e6, rough: 0.96, metal: 0.02 },
    grease:    { colA: 0x1d1611, colB: 0x352518, wetCol: 0x5c4228, rough: 0.72, metal: 0.04 },
    verdigris: { colA: 0x3f846b, colB: 0x265445, wetCol: 0x62b898, rough: 0.95, metal: 0.03 },
    tarnish:   { colA: 0x232127, colB: 0x3a363f, wetCol: 0x828894, rough: 0.86, metal: 0.14 },
    scam_mud:  { colA: 0x695238, colB: 0x453524, wetCol: 0x3f8268, rough: 0.96, metal: 0.02 }
  };

  // ---- 1. Dynamic UV-Space Scrubbing Mask Controller (512x512 CanvasTexture) ----
  function createScrubMask(presetKey) {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d');
    // Start 100% dirty (R=0, G=0, B=0)
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;

    // Fast grid tracker (24x24 cells) to compute clean percentage in O(1) without getImageData stall!
    const G = 24;
    const grid = new Uint8Array(G * G);
    let activeCells = G * G;
    let validMask = null; // optional UV occupancy mask from mesh triangles!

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
          // Mark 3x3 neighborhood around vertices to cover triangle interiors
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
      const cy = (1 - vv) * size; // Three.js CanvasTexture flipY = true
      const rPx = (radiusUv || 0.085) * size;

      // Paint across wrap boundaries so seams never break!
      const offs = [0];
      if (cx < rPx) offs.push(size);
      if (cx > size - rPx) offs.push(-size);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const isDmg = (channel === 'damage');
      const alpha = Math.min(1, strength || 0.55);
      offs.forEach(function (ox) {
        const g = ctx.createRadialGradient(cx + ox, cy, rPx * 0.15, cx + ox, cy, rPx);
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
      tex.needsUpdate = true;

      if (!isDmg) {
        const gx0 = Math.floor(uu * G);
        const gy0 = Math.floor(vv * G);
        const rCells = Math.max(1, Math.ceil((radiusUv || 0.085) * G));
        for (let dy = -rCells; dy <= rCells; dy++) {
          for (let dx = -rCells; dx <= rCells; dx++) {
            if (dx * dx + dy * dy > rCells * rCells + 1) continue;
            const nx = (gx0 + dx + G) % G;
            const ny = Math.max(0, Math.min(G - 1, gy0 + dy));
            const idx = ny * G + nx;
            grid[idx] = Math.min(255, grid[idx] + Math.round(alpha * 185));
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
      tex.needsUpdate = true;
      grid.fill(v);
    }

    function fillDamage(amount01) {
      const v = Math.round(Math.max(0, Math.min(1, amount01)) * 255);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(0, ' + v + ', 0, 0.85)';
      ctx.fillRect(0, 0, size, size);
      ctx.restore();
      tex.needsUpdate = true;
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
      tex.needsUpdate = true;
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
      reset: reset
    };
  }

  // ---- 2. Inject Real-Time Grime-to-Mirror Restoration Shader into ANY MeshStandardMaterial ----
  function patchMaterialWithGrime(mat, scrubMask, opts) {
    const o = opts || {};
    const p = scrubMask.preset;
    const uniforms = {
      uCleanMask:  { value: scrubMask.texture },
      uGrimeColA:  { value: new THREE.Color(o.colA !== undefined ? o.colA : p.colA) },
      uGrimeColB:  { value: new THREE.Color(o.colB !== undefined ? o.colB : p.colB) },
      uGrimeRough: { value: o.rough !== undefined ? o.rough : p.rough },
      uCleanRough: { value: o.cleanRough !== undefined ? o.cleanRough : 0.16 },
      uCleanMetal: { value: o.cleanMetal !== undefined ? o.cleanMetal : 0.90 },
      uOilSeal:    { value: 0.0 },
      uAutoClean:  { value: 0.0 } // for galvanic silver bath global animation 0..1!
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
          'vec4 rMask = texture2D(uCleanMask, vRestoreUv);',
          'float rPat = rFbm(vRestoreUv * 18.0 + vRestorePos.xy * 6.0);',
          'float rCleanRaw = max(rMask.r, uAutoClean);',
          '// Organic ragged flake peeling transition instead of blurry airbrush!',
          'float rClean = smoothstep(0.18, 0.72, rCleanRaw + (rPat - 0.5) * 0.28);',
          'float rDmg = clamp(rMask.g * 1.35, 0.0, 1.0);',
          'vec3 rGrimeCol = mix(uGrimeColB, uGrimeColA, smoothstep(0.22, 0.78, rPat));',
          '// Apply grime over clean base diffuse color',
          'diffuseColor.rgb = mix(rGrimeCol, diffuseColor.rgb, rClean);',
          '// Oil-seal warm dark lustrous sheen on iron wok',
          'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.78, uOilSeal * 0.55);',
          '// Damage: scratches or dark alkali corrosion pits',
          'vec3 rDmgCol = mix(vec3(0.14, 0.15, 0.17), vec3(0.82, 0.82, 0.84), step(0.62, rNoise(vRestoreUv * 72.0)));',
          'diffuseColor.rgb = mix(diffuseColor.rgb, rDmgCol, rDmg * 0.82);'
        ].join('\n'))
        .replace('#include <roughnessmap_fragment>', [
          '#include <roughnessmap_fragment>',
          'roughnessFactor = mix(uGrimeRough, max(0.08, uCleanRough - uOilSeal * 0.06), rClean);',
          'roughnessFactor = mix(roughnessFactor, 0.94, rDmg);'
        ].join('\n'))
        .replace('#include <metalnessmap_fragment>', [
          '#include <metalnessmap_fragment>',
          'metalnessFactor = mix(0.03, uCleanMetal, rClean);',
          'metalnessFactor = mix(metalnessFactor, 0.15, rDmg);'
        ].join('\n'));
    };
    mat.customProgramCacheKey = function () { return 'restore_pbr_v1_' + (o.key || 'std'); };
    mat.needsUpdate = true;
    mat.userData.restoreUniforms = uniforms;
    return uniforms;
  }

  // ---- 3. Procedural Warm Shop Textures (Oak Counter, Cream Plaster, Velvet Mat, Contact AO, Soft Particle) ----
  let _oakCache = null;
  function getOakTextures() {
    if (_oakCache) return _oakCache;
    const w = 512, h = 512;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const b = document.createElement('canvas'); b.width = w; b.height = h;
    const bctx = b.getContext('2d');
    const rand = makeSeededRand(4201);
    const planks = 6, ph = h / planks;
    const tones = ['#b58b5c', '#a97e50', '#bc9364', '#9f7549', '#b18758', '#a67b4d'];
    for (let p = 0; p < planks; p++) {
      const y0 = p * ph;
      ctx.fillStyle = tones[p % tones.length]; ctx.fillRect(0, y0, w, ph + 1);
      bctx.fillStyle = '#808080'; bctx.fillRect(0, y0, w, ph + 1);
      for (let i = 0; i < 60; i++) {
        const gy = y0 + rand() * ph, dark = rand() > 0.45, wave = (rand() - 0.5) * 6;
        ctx.strokeStyle = dark ? ('rgba(76,46,20,' + (0.06 + rand() * 0.13).toFixed(3) + ')') : ('rgba(235,206,165,' + (0.05 + rand() * 0.09).toFixed(3) + ')');
        ctx.lineWidth = 0.8 + rand() * 2.0;
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.bezierCurveTo(w * 0.33, gy + wave, w * 0.66, gy - wave, w, gy); ctx.stroke();
        bctx.strokeStyle = dark ? 'rgba(40,40,40,0.22)' : 'rgba(210,210,210,0.16)';
        bctx.beginPath(); bctx.moveTo(0, gy); bctx.bezierCurveTo(w * 0.33, gy + wave, w * 0.66, gy - wave, w, gy); bctx.stroke();
      }
      ctx.fillStyle = 'rgba(54,32,14,0.42)'; ctx.fillRect(0, y0, w, 2);
      bctx.fillStyle = '#222'; bctx.fillRect(0, y0, w, 2.5);
    }
    const diff = new THREE.CanvasTexture(c); diff.colorSpace = THREE.SRGBColorSpace; diff.wrapS = diff.wrapT = THREE.RepeatWrapping;
    const bump = new THREE.CanvasTexture(b); bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    _oakCache = { map: diff, bumpMap: bump };
    return _oakCache;
  }

  let _plasterTex = null;
  function getPlasterTexture() {
    if (_plasterTex) return _plasterTex;
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    const rand = makeSeededRand(9917);
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#f0e8da'); g.addColorStop(0.7, '#e6dbc8'); g.addColorStop(1, '#d8c9b2');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 140; i++) {
      const x = rand() * 512, y = rand() * 512, r = 18 + rand() * 52;
      const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
      rg.addColorStop(0, rand() > 0.5 ? 'rgba(255,250,240,0.14)' : 'rgba(176,154,126,0.12)');
      rg.addColorStop(1, 'rgba(220,206,185,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    _plasterTex = new THREE.CanvasTexture(c); _plasterTex.colorSpace = THREE.SRGBColorSpace;
    return _plasterTex;
  }

  let _velvetTex = null;
  function getVelvetMatTexture() {
    if (_velvetTex) return _velvetTex;
    const c = document.createElement('canvas'); c.width = 512; c.height = 384;
    const ctx = c.getContext('2d');
    const rand = makeSeededRand(7721);
    const g = ctx.createRadialGradient(256, 192, 20, 256, 192, 270);
    g.addColorStop(0, '#2c5a46'); g.addColorStop(0.85, '#1f4535'); g.addColorStop(1, '#163327');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 384);
    // Double stitched antique gold border!
    ctx.strokeStyle = '#d4a652'; ctx.lineWidth = 4; ctx.strokeRect(18, 18, 476, 348);
    ctx.strokeStyle = 'rgba(212, 166, 82, 0.45)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
    ctx.strokeRect(28, 28, 456, 328); ctx.setLineDash([]);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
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
      const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
      g.addColorStop(0.0, 'rgba(18, 10, 4, 0.62)');
      g.addColorStop(0.55, 'rgba(18, 10, 4, 0.28)');
      g.addColorStop(1.0, 'rgba(18, 10, 4, 0)');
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
    g.addColorStop(0, 'rgba(255,255,255,0.96)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.52)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    _softPartTex = new THREE.CanvasTexture(c);
    return _softPartTex;
  }

  // Crinkled metallic kitchen aluminum foil texture for Silver Galvanic Bath!
  let _foilTex = null;
  function getFoilTexture() {
    if (_foilTex) return _foilTex;
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const rand = makeSeededRand(5501);
    ctx.fillStyle = '#c8d0d8'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 180; i++) {
      const x = rand() * 256, y = rand() * 256, r = 8 + rand() * 26;
      const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      g.addColorStop(0, 'rgba(255,255,255,0.55)');
      g.addColorStop(0.5, 'rgba(130,142,155,0.25)');
      g.addColorStop(1, 'rgba(245,250,255,0.45)');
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
    getPlasterTexture: getPlasterTexture,
    getVelvetMatTexture: getVelvetMatTexture,
    createContactShadow: createContactShadow,
    getSoftParticleTexture: getSoftParticleTexture,
    getFoilTexture: getFoilTexture
  };
})(window);
