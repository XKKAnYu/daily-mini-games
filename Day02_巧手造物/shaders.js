/**
 * 《巧手造物》V3.5 写实工坊材质与微观流体着色器底座（100% 离线过程生成，手机/电脑稳跑 60fps）
 * 包含：
 *  1. 过程高精 PBR 贴图库：暖蜂蜜橡木实木板(diff+bump)、暖米白石灰抹泥墙(diff+bump)、
 *     宽板橡木地板、手工编织几何地毯、天然多孔软木(diff+bump)、复古石砖壁炉墙
 *  2. 256x256 玻璃桌面焦散贴图 + 流体水墨旋涡羽流纹理 + 柔和冷雾纹理
 *  3. 影棚级双 Pass Schlick 菲涅尔硼硅玻璃（带窗光竖条高光反射 + 厚底折光环 + 结露水珠）
 *  4. FluidMeniscusShader：凹弯月面 + 滴落阻尼涟漪 + 3D 垂落旋涡水墨羽流 + 倾斜晃荡
 *  5. 曲面泛黄牛皮纸手写瓶贴 & 精致薄型桌沿蚀刻黄铜铭牌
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

  // ---- 1. Procedural Honey-Oak Butcher-Block Wood (Diffuse + Bump) ----
  let _oakCache = null;
  function getOakTextures() {
    if (_oakCache) return _oakCache;
    const w = 512, h = 512;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const b = document.createElement('canvas'); b.width = w; b.height = h;
    const bctx = b.getContext('2d');
    const rand = makeSeededRand(4201);

    // 6 natural butcher-block oak planks horizontally
    const planks = 6;
    const ph = h / planks;
    const tones = ['#b58b5c', '#a97e50', '#bc9364', '#9f7549', '#b18758', '#a67b4d'];
    for (let p = 0; p < planks; p++) {
      const y0 = p * ph;
      ctx.fillStyle = tones[p % tones.length];
      ctx.fillRect(0, y0, w, ph + 1);
      bctx.fillStyle = '#808080';
      bctx.fillRect(0, y0, w, ph + 1);

      // Subtle warm longitudinal grain fibers
      for (let i = 0; i < 65; i++) {
        const gy = y0 + rand() * ph;
        const dark = rand() > 0.45;
        ctx.strokeStyle = dark
          ? ('rgba(76, 46, 20, ' + (0.06 + rand() * 0.14).toFixed(3) + ')')
          : ('rgba(235, 206, 165, ' + (0.05 + rand() * 0.10).toFixed(3) + ')');
        ctx.lineWidth = 0.8 + rand() * 2.2;
        ctx.beginPath();
        const wave = (rand() - 0.5) * 6;
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(w * 0.33, gy + wave, w * 0.66, gy - wave, w, gy);
        ctx.stroke();

        bctx.strokeStyle = dark ? 'rgba(40,40,40,0.22)' : 'rgba(210,210,210,0.16)';
        bctx.lineWidth = 1.2;
        bctx.beginPath();
        bctx.moveTo(0, gy);
        bctx.bezierCurveTo(w * 0.33, gy + wave, w * 0.66, gy - wave, w, gy);
        bctx.stroke();
      }

      // Occasional organic wood knot
      if (rand() > 0.45) {
        const kx = 50 + rand() * (w - 100);
        const ky = y0 + ph * (0.28 + rand() * 0.44);
        const kg = ctx.createRadialGradient(kx, ky, 1, kx, ky, 14);
        kg.addColorStop(0, 'rgba(72, 42, 18, 0.45)');
        kg.addColorStop(0.6, 'rgba(96, 60, 28, 0.18)');
        kg.addColorStop(1, 'rgba(96, 60, 28, 0)');
        ctx.fillStyle = kg;
        ctx.beginPath();
        ctx.ellipse(kx, ky, 16, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Plank seam groove
      ctx.fillStyle = 'rgba(54, 32, 14, 0.42)';
      ctx.fillRect(0, y0, w, 2);
      ctx.fillStyle = 'rgba(240, 215, 180, 0.14)';
      ctx.fillRect(0, y0 + 2, w, 1.5);
      bctx.fillStyle = '#202020';
      bctx.fillRect(0, y0, w, 2.5);
    }

    const diff = new THREE.CanvasTexture(c);
    diff.colorSpace = THREE.SRGBColorSpace;
    diff.wrapS = diff.wrapT = THREE.RepeatWrapping;
    const bump = new THREE.CanvasTexture(b);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    _oakCache = { map: diff, bumpMap: bump };
    return _oakCache;
  }

  // ---- 2. Sunlit Cream Lime-Plaster Wall (Diffuse + Bump) ----
  let _plasterCache = null;
  function getPlasterTextures() {
    if (_plasterCache) return _plasterCache;
    const w = 512, h = 512;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const b = document.createElement('canvas'); b.width = w; b.height = h;
    const bctx = b.getContext('2d');
    const rand = makeSeededRand(9917);

    // Warm sunlit parchment-cream plaster gradient (slightly warmer lower down)
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#eee6d8');
    g.addColorStop(0.65, '#e5dac7');
    g.addColorStop(1, '#d8cab4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, w, h);

    // Soft Venetian trowel clouds
    for (let i = 0; i < 160; i++) {
      const x = rand() * w, y = rand() * h;
      const r = 18 + rand() * 58;
      const warm = rand() > 0.5;
      const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
      rg.addColorStop(0, warm ? 'rgba(255, 250, 240, 0.14)' : 'rgba(176, 154, 126, 0.12)');
      rg.addColorStop(1, 'rgba(220, 206, 185, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();

      const bg = bctx.createRadialGradient(x, y, 2, x, y, r * 0.7);
      bg.addColorStop(0, warm ? 'rgba(170,170,170,0.18)' : 'rgba(90,90,90,0.18)');
      bg.addColorStop(1, 'rgba(128,128,128,0)');
      bctx.fillStyle = bg;
      bctx.beginPath(); bctx.arc(x, y, r * 0.7, 0, Math.PI * 2); bctx.fill();
    }
    // Fine plaster sand speckles
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(130,112,90,0.06)' : 'rgba(255,252,245,0.08)';
      ctx.fillRect(rand() * w, rand() * h, 1.8, 1.8);
    }

    const diff = new THREE.CanvasTexture(c);
    diff.colorSpace = THREE.SRGBColorSpace;
    diff.wrapS = diff.wrapT = THREE.RepeatWrapping;
    const bump = new THREE.CanvasTexture(b);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    _plasterCache = { map: diff, bumpMap: bump };
    return _plasterCache;
  }

  // ---- 3. Warm Wide-Plank Oak Flooring ----
  let _floorTex = null;
  function getFloorTexture() {
    if (_floorTex) return _floorTex;
    const w = 512, h = 512;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const rand = makeSeededRand(7331);
    const rows = 8;
    const rh = h / rows;
    const cols = ['#c59f72', '#bd9568', '#cca87b', '#b58d60', '#c29c70'];
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const splitX = ((r % 2) * 180 + Math.floor(rand() * 140)) % w;
      ctx.fillStyle = cols[r % cols.length];
      ctx.fillRect(0, y, splitX, rh + 1);
      ctx.fillStyle = cols[(r + 2) % cols.length];
      ctx.fillRect(splitX, y, w - splitX, rh + 1);
      for (let i = 0; i < 38; i++) {
        ctx.strokeStyle = rand() > 0.45 ? 'rgba(92,58,28,0.10)' : 'rgba(246,224,190,0.09)';
        ctx.lineWidth = 1 + rand() * 1.6;
        const gy = y + rand() * rh;
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy + (rand() - 0.5) * 3); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(72, 46, 22, 0.38)';
      ctx.fillRect(0, y, w, 2);
      ctx.fillRect(splitX, y, 2, rh);
    }
    _floorTex = new THREE.CanvasTexture(c);
    _floorTex.colorSpace = THREE.SRGBColorSpace;
    _floorTex.wrapS = _floorTex.wrapT = THREE.RepeatWrapping;
    _floorTex.repeat.set(4, 3);
    return _floorTex;
  }

  // ---- 4. Woven Natural Kilim Workshop Rug ----
  let _rugTex = null;
  function getRugTexture() {
    if (_rugTex) return _rugTex;
    const w = 512, h = 384;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const rand = makeSeededRand(5521);

    // Warm oatmeal linen base
    ctx.fillStyle = '#dfd1b8';
    ctx.fillRect(0, 0, w, h);

    // Outer terracotta & indigo woven borders
    ctx.strokeStyle = '#9e4d34'; ctx.lineWidth = 22;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.strokeStyle = '#c88c4b'; ctx.lineWidth = 6;
    ctx.strokeRect(38, 38, w - 76, h - 76);
    ctx.strokeStyle = '#47595e'; ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, w - 96, h - 96);

    // Center diamond medallion motifs
    const centers = [[140, 192], [256, 192], [372, 192]];
    centers.forEach(function (pt, idx) {
      const rx = idx === 1 ? 58 : 38;
      const ry = idx === 1 ? 74 : 48;
      ctx.fillStyle = idx === 1 ? '#b2583c' : '#c68a4d';
      ctx.beginPath();
      ctx.moveTo(pt[0], pt[1] - ry); ctx.lineTo(pt[0] + rx, pt[1]);
      ctx.lineTo(pt[0], pt[1] + ry); ctx.lineTo(pt[0] - rx, pt[1]);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#e7dac2';
      ctx.beginPath();
      ctx.moveTo(pt[0], pt[1] - ry * 0.52); ctx.lineTo(pt[0] + rx * 0.52, pt[1]);
      ctx.lineTo(pt[0], pt[1] + ry * 0.52); ctx.lineTo(pt[0] - rx * 0.52, pt[1]);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#3d5156';
      ctx.beginPath();
      ctx.moveTo(pt[0], pt[1] - ry * 0.24); ctx.lineTo(pt[0] + rx * 0.24, pt[1]);
      ctx.lineTo(pt[0], pt[1] + ry * 0.24); ctx.lineTo(pt[0] - rx * 0.24, pt[1]);
      ctx.closePath(); ctx.fill();
    });

    // Woven thread crosshatch texture
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = (y % 6 === 0) ? 'rgba(65,45,25,0.06)' : 'rgba(255,250,238,0.07)';
      ctx.fillRect(0, y, w, 1.5);
    }
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(85,55,30,0.08)' : 'rgba(255,248,232,0.08)';
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    _rugTex = new THREE.CanvasTexture(c);
    _rugTex.colorSpace = THREE.SRGBColorSpace;
    return _rugTex;
  }

  // ---- 5. Natural Porous Cork Bark (Diffuse + Bump) ----
  let _corkCache = null;
  function getCorkTextures() {
    if (_corkCache) return _corkCache;
    const w = 256, h = 256;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const b = document.createElement('canvas'); b.width = w; b.height = h;
    const bctx = b.getContext('2d');
    const rand = makeSeededRand(3141);

    ctx.fillStyle = '#c89e6c';
    ctx.fillRect(0, 0, w, h);
    bctx.fillStyle = '#909090';
    bctx.fillRect(0, 0, w, h);

    // Cork granules
    for (let i = 0; i < 700; i++) {
      const x = rand() * w, y = rand() * h;
      const r = 1.5 + rand() * 4.5;
      const v = rand();
      ctx.fillStyle = v > 0.66 ? '#d9b584' : (v > 0.33 ? '#b88956' : '#9c6e3f');
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r * 0.85, rand() * 3, 0, Math.PI * 2); ctx.fill();
    }
    // Natural dark cork pores / lenticels
    for (let i = 0; i < 240; i++) {
      const x = rand() * w, y = rand() * h;
      const rw = 2 + rand() * 7;
      const rh = 1 + rand() * 2.5;
      ctx.fillStyle = 'rgba(72, 44, 20, ' + (0.35 + rand() * 0.45).toFixed(2) + ')';
      ctx.beginPath(); ctx.ellipse(x, y, rw, rh, (rand() - 0.5) * 0.5, 0, Math.PI * 2); ctx.fill();
      bctx.fillStyle = '#222222';
      bctx.beginPath(); bctx.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2); bctx.fill();
    }
    const diff = new THREE.CanvasTexture(c);
    diff.colorSpace = THREE.SRGBColorSpace;
    diff.wrapS = diff.wrapT = THREE.RepeatWrapping;
    const bump = new THREE.CanvasTexture(b);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    _corkCache = { map: diff, bumpMap: bump };
    return _corkCache;
  }

  // ---- 6. Warm Stone Brick Hearth Texture ----
  let _stoneTex = null;
  function getStoneBrickTexture() {
    if (_stoneTex) return _stoneTex;
    const w = 256, h = 256;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const rand = makeSeededRand(8821);
    ctx.fillStyle = '#b9afa1'; // warm lime mortar
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const bh = h / rows;
    const bw = 64;
    const shades = ['#9f9282', '#ab9d8c', '#8f8375', '#a69684', '#978a7a'];
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let x = -bw; x < w + bw; x += bw) {
        ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
        ctx.fillRect(x + off + 2, r * bh + 2, bw - 4, bh - 4);
      }
    }
    _stoneTex = new THREE.CanvasTexture(c);
    _stoneTex.colorSpace = THREE.SRGBColorSpace;
    _stoneTex.wrapS = _stoneTex.wrapT = THREE.RepeatWrapping;
    _stoneTex.repeat.set(2, 2.5);
    return _stoneTex;
  }

  // ---- 7b. Soft Contact AO Shadow Decal (Eliminates "Floating 3D Object" Look!) ----
  let _contactShadowTex = null;
  function getContactShadowTexture() {
    if (_contactShadowTex) return _contactShadowTex;
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    g.addColorStop(0.0, 'rgba(32, 18, 6, 0.56)');
    g.addColorStop(0.55, 'rgba(32, 18, 6, 0.28)');
    g.addColorStop(0.85, 'rgba(32, 18, 6, 0.07)');
    g.addColorStop(1.0, 'rgba(32, 18, 6, 0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    _contactShadowTex = new THREE.CanvasTexture(c);
    return _contactShadowTex;
  }

  function createContactShadow(rx, rz, opacity) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry((rx || 0.14) * 2.2, (rz || rx || 0.14) * 2.2),
      new THREE.MeshBasicMaterial({
        map: getContactShadowTexture(), transparent: true, opacity: opacity || 0.72, depthWrite: false
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.0012;
    m.renderOrder = 2;
    return m;
  }

  // ---- 7c. Warm Sunlit Window-Pane Floor Projection Patch ----
  let _sunPatchTex = null;
  function getSunPatchTexture() {
    if (_sunPatchTex) return _sunPatchTex;
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, 'rgba(255, 245, 206, 0.42)');
    g.addColorStop(0.65, 'rgba(255, 236, 182, 0.22)');
    g.addColorStop(1, 'rgba(255, 236, 182, 0)');
    ctx.fillStyle = g;
    // 2x3 sunlit window-pane rectangles with soft mullion gaps!
    const cols = [18, 134], rows = [16, 96, 176];
    rows.forEach(function (ry) {
      cols.forEach(function (rx) {
        ctx.fillRect(rx, ry, 102, 66);
      });
    });
    _sunPatchTex = new THREE.CanvasTexture(c);
    return _sunPatchTex;
  }

  // ---- 7. Shared Procedural Caustics Texture (256x256) ----
  let _causticsTex = null;
  function getCausticsTexture() {
    if (_causticsTex) return _causticsTex;
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 118);
    g.addColorStop(0.0, 'rgba(255,255,255,0.20)');
    g.addColorStop(0.50, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.88, 'rgba(255,255,255,0.22)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 3.5 + (i % 3) * 1.8;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(a0) * 16, 128 + Math.sin(a0) * 16, 54 + (i % 4) * 10, a0, a0 + 1.25);
      ctx.stroke();
    }
    _causticsTex = new THREE.CanvasTexture(c);
    _causticsTex.colorSpace = THREE.SRGBColorSpace;
    return _causticsTex;
  }

  // ---- 8. Soft Radial Mist & Billowing Ink-Curl Plume Textures ----
  let _softParticleTex = null;
  function getSoftParticleTexture() {
    if (_softParticleTex) return _softParticleTex;
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.50)');
    g.addColorStop(0.70, 'rgba(255,255,255,0.14)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    _softParticleTex = new THREE.CanvasTexture(c);
    return _softParticleTex;
  }

  // Organic mushroom-vortex curling ink ribbon texture (NOT a polka dot!)
  let _dyeCurlTex = null;
  function getDyeCurlTexture() {
    if (_dyeCurlTex) return _dyeCurlTex;
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);

    // Layered ruffled vortex cloud lobes
    const lobes = [
      [64, 72, 34, 0.85], [44, 66, 22, 0.72], [84, 66, 22, 0.72],
      [52, 82, 20, 0.65], [76, 82, 20, 0.65], [64, 42, 16, 0.78],
      [64, 24, 9, 0.68], [56, 56, 18, 0.85], [72, 56, 18, 0.85]
    ];
    lobes.forEach(function (l) {
      const rg = ctx.createRadialGradient(l[0], l[1], 1, l[0], l[1], l[2]);
      rg.addColorStop(0, 'rgba(255,255,255,' + l[3] + ')');
      rg.addColorStop(0.6, 'rgba(255,255,255,' + (l[3] * 0.45) + ')');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(l[0], l[1], l[2], 0, Math.PI * 2); ctx.fill();
    });

    // Wispy curled filaments
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64, 14); ctx.bezierCurveTo(60, 40, 42, 56, 36, 72);
    ctx.moveTo(64, 14); ctx.bezierCurveTo(68, 42, 86, 56, 92, 72);
    ctx.stroke();

    _dyeCurlTex = new THREE.CanvasTexture(c);
    return _dyeCurlTex;
  }

  // ---- 9. Studio-Grade Dual-Pass Schlick Fresnel Borosilicate Glass ----
  function makeFresnelGlassMaterial(side, tintHex, edgeBoost) {
    const tint = new THREE.Color(tintHex || 0xeaf6ff);
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: side,
      uniforms: {
        uTint: { value: tint },
        uLightDir: { value: new THREE.Vector3(-0.76, 0.56, 0.34).normalize() },
        uEdgeBoost: { value: edgeBoost || 1.0 },
        uFrost: { value: 0.0 }
      },
      vertexShader: [
        'varying vec3 vNormalW;',
        'varying vec3 vPosW;',
        'varying vec2 vUv;',
        'void main() {',
        '  vUv = uv;',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vPosW = wp.xyz;',
        '  vNormalW = normalize(mat3(modelMatrix) * normal);',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uTint;',
        'uniform vec3 uLightDir;',
        'uniform float uEdgeBoost;',
        'uniform float uFrost;',
        'varying vec3 vNormalW;',
        'varying vec3 vPosW;',
        'varying vec2 vUv;',
        'float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
        'void main() {',
        '  vec3 N = normalize(vNormalW);',
        '  if (!gl_FrontFacing) N = -N;',
        '  vec3 V = normalize(cameraPosition - vPosW);',
        '  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);',
        '  // Crisp glass rim Fresnel',
        '  float fresnel = pow(1.0 - ndv, 3.1) * uEdgeBoost;',
        '  // Studio softbox window vertical reflection streak (left window key + right bounce)',
        '  vec3 R = reflect(-V, N);',
        '  float winL = smoothstep(0.68, 0.96, dot(normalize(vec3(R.x, R.y * 0.45, R.z)), normalize(vec3(-0.78, 0.32, 0.54))));',
        '  float winR = smoothstep(0.76, 0.98, dot(normalize(vec3(R.x, R.y * 0.50, R.z)), normalize(vec3(0.76, 0.25, 0.58))));',
        '  vec3 H = normalize(uLightDir + V);',
        '  float spec = pow(max(dot(N, H), 0.0), 140.0) * 1.45;',
        '  // Thick refracted glass base band near bottom rim',
        '  float baseRing = smoothstep(0.11, 0.02, vUv.y) * (0.28 + fresnel * 0.45);',
        '  // Organic chilled condensation micro-droplets',
        '  float dropMask = 0.0;',
        '  if (uFrost > 0.01 && vUv.y < 0.72) {',
        '    vec2 cell = floor(vUv * vec2(56.0, 42.0));',
        '    vec2 gv = fract(vUv * vec2(56.0, 42.0)) - 0.5;',
        '    float r1 = hash21(cell);',
        '    float r2 = hash21(cell + vec2(17.3, 9.1));',
        '    vec2 jitter = (vec2(r1, r2) - 0.5) * 0.65;',
        '    float rad = 0.07 + r2 * 0.13;',
        '    float d = length(gv - jitter);',
        '    dropMask = smoothstep(rad, rad * 0.3, d) * step(0.54, r1) * uFrost;',
        '  }',
        '  vec3 col = mix(uTint * 0.92, vec3(1.0, 0.99, 0.96), clamp(fresnel * 0.75 + winL * 0.8 + spec, 0.0, 1.0));',
        '  col += vec3(1.0, 0.98, 0.92) * (spec + winL * 0.62 + winR * 0.32 + baseRing * 0.45 + dropMask * 0.42);',
        '  float alpha = clamp(0.03 + fresnel * 0.62 + winL * 0.44 + winR * 0.22 + spec * 0.85 + baseRing * 0.36 + dropMask * 0.26 + uFrost * 0.06 * step(vUv.y, 0.72), 0.0, 0.92);',
        '  gl_FragColor = vec4(col, alpha);',
        '}'
      ].join('\n')
    });
  }

  function createFresnelGlassGroup(profilePoints, segs, tintHex, withGraduations) {
    const g = new THREE.Group();
    const geo = new THREE.LatheGeometry(profilePoints, segs || 44);
    const backMat = makeFresnelGlassMaterial(THREE.BackSide, tintHex, 0.62);
    const frontMat = makeFresnelGlassMaterial(THREE.FrontSide, tintHex, 1.18);

    const backMesh = new THREE.Mesh(geo, backMat);
    backMesh.renderOrder = 10;
    const frontMesh = new THREE.Mesh(geo, frontMat);
    frontMesh.renderOrder = 12;
    g.add(backMesh, frontMesh);

    if (withGraduations) {
      const gc = document.createElement('canvas');
      gc.width = 256; gc.height = 256;
      const ctx = gc.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(255, 253, 248, 0.78)';
      ctx.fillStyle = 'rgba(255, 253, 248, 0.82)';
      ctx.font = 'bold 14px monospace';
      for (let i = 0; i < 8; i++) {
        const y = 216 - i * 22;
        const major = (i % 2 === 1);
        ctx.lineWidth = major ? 2.6 : 1.8;
        ctx.beginPath();
        ctx.moveTo(110, y);
        ctx.lineTo(major ? 140 : 126, y);
        ctx.stroke();
        if (major) ctx.fillText(((i + 1) * 50) + '', 145, y + 4);
      }
      const gTex = new THREE.CanvasTexture(gc);
      const gradMat = new THREE.MeshBasicMaterial({
        map: gTex, transparent: true, depthWrite: false, side: THREE.FrontSide
      });
      const gradMesh = new THREE.Mesh(geo, gradMat);
      gradMesh.scale.set(1.005, 1.0, 1.005);
      gradMesh.renderOrder = 13;
      g.add(gradMesh);
    }

    g.userData = { backMat: backMat, frontMat: frontMat };
    return g;
  }

  // ---- 10. FluidMeniscusShader: Rich Backlit Liquid + Concave Meniscus + Billowing Ink-Curl Plumes ----
  function createInteractiveFluid(opts) {
    const rBot = opts.rBot || 0.12;
    const rTop = opts.rTop || 0.085;
    const height = opts.height || 0.12;
    const initColor = new THREE.Color(opts.color || 0x5c22b8);

    const g = new THREE.Group();
    const uniforms = {
      uTime: { value: 0 },
      uBaseColor: { value: initColor.clone() },
      uTargetColor: { value: initColor.clone() },
      uTilt: { value: new THREE.Vector2(0, 0) },
      uHeight: { value: height },
      uRTop: { value: rTop },
      uPlume0: { value: new THREE.Vector4(0, height, 0, -10) },
      uPlume1: { value: new THREE.Vector4(0, height, 0, -10) },
      uPlume2: { value: new THREE.Vector4(0, height, 0, -10) },
      uPlumeCol0: { value: new THREE.Color(0xf43b86) },
      uPlumeCol1: { value: new THREE.Color(0x16b59a) },
      uPlumeCol2: { value: new THREE.Color(0xf43b86) },
      uRippleAge: { value: 10.0 },
      uOpacity: { value: opts.opacity || 0.78 }
    };

    const commonGlsl = [
      'float hash31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }',
      'float noise3(vec3 x) {',
      '  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);',
      '  return mix(',
      '    mix(mix(hash31(i+vec3(0,0,0)), hash31(i+vec3(1,0,0)), f.x), mix(hash31(i+vec3(0,1,0)), hash31(i+vec3(1,1,0)), f.x), f.y),',
      '    mix(mix(hash31(i+vec3(0,0,1)), hash31(i+vec3(1,0,1)), f.x), mix(hash31(i+vec3(0,1,1)), hash31(i+vec3(1,1,1)), f.x), f.y), f.z);',
      '}',
      'float fbm3(vec3 p) { float v = 0.0; float a = 0.5; for(int i=0;i<3;i++){ v += a*noise3(p); p = p*2.1 + vec3(0.0, 0.7, 0.3); a *= 0.5; } return v; }',
      'vec3 evalPlume(vec3 localPos, vec3 baseCol, vec4 plume, vec3 pCol, float t) {',
      '  if (plume.w < 0.0 || plume.w > 3.8) return baseCol;',
      '  float age = plume.w;',
      '  float sinkY = plume.y - age * 0.052;',
      '  vec3 q = localPos - vec3(plume.x, sinkY, plume.z);',
      '  float swirl = fbm3(localPos * 32.0 + vec3(0.0, age * 1.5, t * 0.35));',
      '  vec3 stretched = vec3(q.x * 1.75, q.y * 0.68, q.z * 1.75);',
      '  float rad = 0.014 + age * 0.044 + swirl * 0.026;',
      '  float d = length(stretched) / max(0.005, rad);',
      '  float mask = smoothstep(1.12, 0.16, d) * smoothstep(3.8, 1.5, age) * smoothstep(0.0, 0.12, age);',
      '  vec3 richDye = mix(pCol, pCol * 1.32 + vec3(0.10), swirl * 0.72);',
      '  return mix(baseCol, richDye, clamp(mask * 0.92, 0.0, 0.95));',
      '}'
    ].join('\n');

    const bodyGeo = new THREE.CylinderGeometry(rTop, rBot, height, 44, 16, true);
    bodyGeo.translate(0, height * 0.5, 0);
    const bodyMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      uniforms: uniforms,
      vertexShader: [
        'uniform vec2 uTilt;',
        'uniform float uHeight;',
        'varying vec3 vLocal;',
        'varying vec3 vNormalW;',
        'varying vec3 vPosW;',
        'void main() {',
        '  vec3 p = position;',
        '  float topFactor = clamp(p.y / max(0.001, uHeight), 0.0, 1.0);',
        '  p.y += (p.x * uTilt.x + p.z * uTilt.y) * topFactor;',
        '  vLocal = p;',
        '  vec4 wp = modelMatrix * vec4(p, 1.0);',
        '  vPosW = wp.xyz;',
        '  vNormalW = normalize(mat3(modelMatrix) * normal);',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform vec3 uBaseColor;',
        'uniform vec4 uPlume0; uniform vec4 uPlume1; uniform vec4 uPlume2;',
        'uniform vec3 uPlumeCol0; uniform vec3 uPlumeCol1; uniform vec3 uPlumeCol2;',
        'uniform float uHeight;',
        'uniform float uOpacity;',
        'varying vec3 vLocal;',
        'varying vec3 vNormalW;',
        'varying vec3 vPosW;',
        commonGlsl,
        'void main() {',
        '  vec3 N = normalize(vNormalW);',
        '  vec3 V = normalize(cameraPosition - vPosW);',
        '  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);',
        '  // Jewel-like Beer-Lambert vertical depth + glowing translucent core',
        '  float yFrac = clamp(vLocal.y / max(0.001, uHeight), 0.0, 1.0);',
        '  float depthShade = mix(0.58, 1.15, yFrac);',
        '  vec3 col = uBaseColor * depthShade;',
        '  col = evalPlume(vLocal, col, uPlume0, uPlumeCol0, uTime);',
        '  col = evalPlume(vLocal, col, uPlume1, uPlumeCol1, uTime);',
        '  col = evalPlume(vLocal, col, uPlume2, uPlumeCol2, uTime);',
        '  // Warm golden window backlighting through liquid core',
        '  vec3 L = normalize(vec3(-0.78, 0.45, -0.25));',
        '  float backLit = pow(max(dot(-V, L), 0.0), 2.5) * 0.45 + pow(ndv, 1.6) * 0.24;',
        '  col += col * backLit + vec3(0.18, 0.14, 0.16) * pow(1.0 - ndv, 3.2);',
        '  // Slight dark refraction rim at outer liquid edge for depth',
        '  float edgeDark = mix(0.76, 1.0, smoothstep(0.0, 0.35, ndv));',
        '  gl_FragColor = vec4(col * edgeDark, mix(uOpacity + 0.12, uOpacity, ndv));',
        '}'
      ].join('\n')
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.renderOrder = 8;
    g.add(bodyMesh);

    // Concave Meniscus + Rippling Top Disc
    const rings = 22, segs = 48;
    const posArr = [], uvArr = [], idxArr = [];
    for (let r = 0; r <= rings; r++) {
      const frac = r / rings;
      const rad = frac * rTop;
      for (let s = 0; s <= segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        posArr.push(Math.cos(ang) * rad, height, Math.sin(ang) * rad);
        uvArr.push(frac, s / segs);
      }
    }
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < segs; s++) {
        const a = r * (segs + 1) + s;
        const b = a + (segs + 1);
        idxArr.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const meniscusGeo = new THREE.BufferGeometry();
    meniscusGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    meniscusGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    meniscusGeo.setIndex(idxArr);
    meniscusGeo.computeVertexNormals();

    const topMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
      uniforms: uniforms,
      vertexShader: [
        'uniform float uTime;',
        'uniform vec2 uTilt;',
        'uniform float uRippleAge;',
        'uniform float uRTop;',
        'varying vec3 vLocal;',
        'varying vec2 vUv;',
        'varying float vWave;',
        'void main() {',
        '  vUv = uv;',
        '  vec3 p = position;',
        '  float rFrac = uv.x;',
        '  float meniscus = pow(rFrac, 5.0) * 0.0085;',
        '  float wave = 0.0;',
        '  if (uRippleAge < 2.2) {',
        '    float dist = rFrac * uRTop;',
        '    float front = uRippleAge * 0.14;',
        '    float env = exp(-uRippleAge * 2.1) * exp(-abs(dist - front) * 42.0);',
        '    wave = sin((dist - front) * 190.0) * 0.0042 * env;',
        '  }',
        '  p.y += meniscus + wave + (p.x * uTilt.x + p.z * uTilt.y);',
        '  vWave = wave * 240.0;',
        '  vLocal = p;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform vec3 uBaseColor;',
        'uniform vec4 uPlume0; uniform vec4 uPlume1; uniform vec4 uPlume2;',
        'uniform vec3 uPlumeCol0; uniform vec3 uPlumeCol1; uniform vec3 uPlumeCol2;',
        'uniform float uOpacity;',
        'varying vec3 vLocal;',
        'varying vec2 vUv;',
        'varying float vWave;',
        commonGlsl,
        'void main() {',
        '  vec3 col = uBaseColor * 1.18;',
        '  col = evalPlume(vLocal, col, uPlume0, uPlumeCol0, uTime);',
        '  col = evalPlume(vLocal, col, uPlume1, uPlumeCol1, uTime);',
        '  col = evalPlume(vLocal, col, uPlume2, uPlumeCol2, uTime);',
        '  float rim = smoothstep(0.84, 1.0, vUv.x) * 0.52;',
        '  float ripHi = clamp(vWave, 0.0, 1.0) * 0.38;',
        '  col += vec3(1.0, 0.98, 0.96) * (rim + ripHi);',
        '  gl_FragColor = vec4(col, min(0.95, uOpacity + 0.10));',
        '}'
      ].join('\n')
    });
    const topMesh = new THREE.Mesh(meniscusGeo, topMat);
    topMesh.renderOrder = 8;
    g.add(topMesh);

    // Sculpted Billowing Ink-Curl Plumes inside liquid (uses organic mushroom-vortex dye texture!)
    const plumeSprites = [];
    function spawnInternalPlumeSprites(colHex) {
      const col = new THREE.Color(colHex);
      // 1 central vertical mushroom vortex + 4 trailing curling ribbon wisps
      for (let i = 0; i < 6; i++) {
        const isHead = (i < 2);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: getDyeCurlTexture(),
          color: col.clone().offsetHSL((Math.random() - 0.5) * 0.025, 0.08, isHead ? 0.08 : -0.04),
          transparent: true,
          opacity: isHead ? 0.92 : 0.72,
          depthWrite: false
        }));
        sp.material.rotation = (Math.random() - 0.5) * 0.45;
        sp.position.set(
          (Math.random() - 0.5) * (isHead ? 0.008 : 0.018),
          height - 0.012 - i * 0.009,
          (Math.random() - 0.5) * (isHead ? 0.008 : 0.018)
        );
        const sx = isHead ? 0.054 : 0.034 + Math.random() * 0.022;
        const sy = isHead ? 0.064 : 0.044 + Math.random() * 0.026;
        sp.scale.set(sx, sy, 1);
        sp.renderOrder = 8;
        g.add(sp);
        plumeSprites.push({
          sp: sp,
          life: 0,
          maxLife: 2.8 + Math.random() * 0.9,
          sinkSpd: isHead ? 0.030 : (0.018 + i * 0.004),
          swirlAng: Math.random() * Math.PI * 2,
          swirlRad: isHead ? 0.006 : 0.016,
          baseSx: sx,
          baseSy: sy
        });
      }
    }

    let plumeIdx = 0;
    function triggerDropHit(dropColorHex, newEquilibriumColorHex) {
      const col = new THREE.Color(dropColorHex);
      const key = 'uPlume' + plumeIdx;
      const cKey = 'uPlumeCol' + plumeIdx;
      uniforms[key].value.set((Math.random() - 0.5) * 0.012, height, (Math.random() - 0.5) * 0.012, 0.0);
      uniforms[cKey].value.copy(col);
      plumeIdx = (plumeIdx + 1) % 3;
      uniforms.uRippleAge.value = 0.0;
      spawnInternalPlumeSprites(dropColorHex);
      if (newEquilibriumColorHex !== undefined) {
        uniforms.uTargetColor.value.set(newEquilibriumColorHex);
      }
    }

    function update(dt) {
      uniforms.uTime.value += dt;
      uniforms.uRippleAge.value += dt;
      for (let i = 0; i < 3; i++) {
        const p = uniforms['uPlume' + i].value;
        if (p.w >= 0 && p.w < 4.2) p.w += dt;
      }
      for (let i = plumeSprites.length - 1; i >= 0; i--) {
        const ps = plumeSprites[i];
        ps.life += dt;
        if (ps.life >= ps.maxLife) {
          g.remove(ps.sp);
          ps.sp.material.dispose();
          plumeSprites.splice(i, 1);
          continue;
        }
        const k = ps.life / ps.maxLife;
        ps.swirlAng += dt * (2.2 - k * 1.1);
        ps.sp.position.y = Math.max(0.022, ps.sp.position.y - ps.sinkSpd * dt * (1.2 - k * 0.72));
        ps.sp.position.x += Math.cos(ps.swirlAng) * ps.swirlRad * dt;
        ps.sp.position.z += Math.sin(ps.swirlAng) * ps.swirlRad * dt;
        ps.sp.scale.set(ps.baseSx * (0.85 + k * 1.35), ps.baseSy * (0.9 + k * 0.95), 1);
        ps.sp.material.opacity = 0.90 * Math.sin(Math.min(1, k * 1.1) * Math.PI);
      }
      uniforms.uBaseColor.value.lerp(uniforms.uTargetColor.value, Math.min(1, dt * 0.85));
    }

    return { group: g, uniforms: uniforms, triggerDropHit: triggerDropHit, update: update };
  }

  // ---- 11. Kraft-Paper Handwritten Curved Bottle Label ----
  function createCurvedBottleLabel(radius, height, title, sub, accentHex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f4ead3';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = accentHex || '#7a542d';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 240, 112);
    ctx.strokeStyle = 'rgba(122, 84, 45, 0.32)';
    ctx.lineWidth = 2;
    ctx.strokeRect(15, 15, 226, 98);
    ctx.fillStyle = '#2a1c0f';
    ctx.font = 'bold 34px "Songti SC", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 128, sub ? 50 : 66);
    if (sub) {
      ctx.fillStyle = accentHex || '#7a542d';
      ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
      ctx.fillText(sub, 128, 90);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.CylinderGeometry(radius + 0.0012, radius + 0.0012, height, 24, 1, true, -Math.PI * 0.36, Math.PI * 0.72);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0.02 });
    return new THREE.Mesh(geo, mat);
  }

  // ---- 12. Slim Low-Profile Etched Brass Desk Plaque ----
  function createBrassPlaque(text, width) {
    const w = width || 0.16;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 56;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 256, 56);
    g.addColorStop(0, '#c89e4c'); g.addColorStop(0.5, '#ebd08a'); g.addColorStop(1, '#aa7d2e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 56);
    ctx.strokeStyle = '#5a3d14';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, 250, 50);
    ctx.fillStyle = '#251708';
    ctx.font = 'bold 24px "Songti SC", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 29);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, w * 0.22, 0.005),
      new THREE.MeshStandardMaterial({ map: tex, metalness: 0.74, roughness: 0.32 })
    );
    mesh.rotation.x = -0.58;
    mesh.castShadow = true;
    return mesh;
  }

  root.CraftShaders = {
    getOakTextures: getOakTextures,
    getPlasterTextures: getPlasterTextures,
    getFloorTexture: getFloorTexture,
    getRugTexture: getRugTexture,
    getCorkTextures: getCorkTextures,
    getStoneBrickTexture: getStoneBrickTexture,
    getContactShadowTexture: getContactShadowTexture,
    createContactShadow: createContactShadow,
    getSunPatchTexture: getSunPatchTexture,
    getCausticsTexture: getCausticsTexture,
    getSoftParticleTexture: getSoftParticleTexture,
    getDyeCurlTexture: getDyeCurlTexture,
    createFresnelGlassGroup: createFresnelGlassGroup,
    createInteractiveFluid: createInteractiveFluid,
    createCurvedBottleLabel: createCurvedBottleLabel,
    createBrassPlaque: createBrassPlaque
  };
})(window);
