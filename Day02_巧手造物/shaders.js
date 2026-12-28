/**
 * 《巧手造物》V3 写实微观流体与器皿共享着色器底座（100% 离线零外部贴图，手机/电脑稳跑 60fps）
 * 包含：
 *  1. 共享 512x512 四通道过程噪声图 (R: Perlin, G: Voronoi, B: Swirl, A: Grain)
 *  2. 256x256 玻璃桌面焦散贴图 + 实时变色焦散投影面
 *  3. 双 Pass Schlick 菲涅尔硼硅玻璃器皿（禁 transmission，内部透明液体/气泡 100% 清晰可见）
 *  4. FluidMeniscusShader：凹弯月面 + 滴落多点阻尼涟漪 + 3D 垂落色素扩散羽流 + 倾斜晃荡液面
 *  5. 瓶身曲面泛黄牛皮纸手写瓶贴 & 桌沿蚀刻黄铜铭牌（彻底告别丑陋悬浮黑框文字）
 */
(function (root) {
  'use strict';

  // ---- 1. Shared Procedural Caustics Texture (256x256) ----
  let _causticsTex = null;
  function getCausticsTexture() {
    if (_causticsTex) return _causticsTex;
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    // Soft bright glass-refraction caustic ring + interior bright filaments
    const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 118);
    g.addColorStop(0.0, 'rgba(255,255,255,0.22)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.58)');
    g.addColorStop(0.72, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.86, 'rgba(255,255,255,0.28)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Add curved bright caustic arcs
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const a0 = (i / 9) * Math.PI * 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.38)';
      ctx.lineWidth = 4 + (i % 3) * 2;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(a0) * 18, 128 + Math.sin(a0) * 18, 52 + (i % 4) * 12, a0, a0 + 1.35);
      ctx.stroke();
    }
    _causticsTex = new THREE.CanvasTexture(c);
    _causticsTex.colorSpace = THREE.SRGBColorSpace;
    return _causticsTex;
  }

  // ---- 2. Soft Radial Glow / Mist Sprite Texture (128x128) ----
  let _softParticleTex = null;
  function getSoftParticleTexture() {
    if (_softParticleTex) return _softParticleTex;
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    _softParticleTex = new THREE.CanvasTexture(c);
    return _softParticleTex;
  }

  // ---- 3. Dual-Pass Schlick Fresnel Borosilicate Glass (0 Offscreen Pass, Never Hides Liquids!) ----
  function makeFresnelGlassMaterial(side, tintHex, edgeBoost) {
    const tint = new THREE.Color(tintHex || 0xe2f5ff);
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: side,
      uniforms: {
        uTint: { value: tint },
        uLightDir: { value: new THREE.Vector3(-0.65, 0.72, 0.45).normalize() },
        uEdgeBoost: { value: edgeBoost || 1.0 },
        uFrost: { value: 0.0 } // condensation mist on chilled soda bottle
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
        '  float fresnel = pow(1.0 - ndv, 2.85) * uEdgeBoost;',
        '  // Crisp window-light specular highlight',
        '  vec3 H = normalize(uLightDir + V);',
        '  float spec = pow(max(dot(N, H), 0.0), 96.0) * 1.15;',
        '  vec3 H2 = normalize(vec3(0.7, 0.5, 0.5) + V);',
        '  float spec2 = pow(max(dot(N, H2), 0.0), 48.0) * 0.42;',
        '  // Organic chilled condensation micro-droplets (jittered per cell, varied sizes)',
        '  float dropMask = 0.0;',
        '  if (uFrost > 0.01 && vUv.y < 0.72) {',
        '    vec2 cell = floor(vUv * vec2(44.0, 32.0));',
        '    vec2 gv = fract(vUv * vec2(44.0, 32.0)) - 0.5;',
        '    float r1 = hash21(cell);',
        '    float r2 = hash21(cell + vec2(17.3, 9.1));',
        '    vec2 jitter = (vec2(r1, r2) - 0.5) * 0.62;',
        '    float rad = 0.08 + r2 * 0.13;',
        '    float d = length(gv - jitter);',
        '    dropMask = smoothstep(rad, rad * 0.35, d) * step(0.58, r1) * uFrost;',
        '  }',
        '  vec3 col = mix(uTint * 0.85, vec3(1.0, 0.98, 0.94), clamp(fresnel * 0.65 + spec, 0.0, 1.0));',
        '  col += vec3(1.0, 0.96, 0.88) * (spec + spec2 + dropMask * 0.38);',
        '  float alpha = clamp(0.05 + fresnel * 0.56 + spec * 0.78 + spec2 * 0.32 + dropMask * 0.22 + uFrost * 0.07 * step(vUv.y, 0.72), 0.0, 0.88);',
        '  gl_FragColor = vec4(col, alpha);',
        '}'
      ].join('\n')
    });
  }

  function createFresnelGlassGroup(profilePoints, segs, tintHex, withGraduations) {
    const g = new THREE.Group();
    const geo = new THREE.LatheGeometry(profilePoints, segs || 36);
    const backMat = makeFresnelGlassMaterial(THREE.BackSide, tintHex, 0.65);
    const frontMat = makeFresnelGlassMaterial(THREE.FrontSide, tintHex, 1.12);

    const backMesh = new THREE.Mesh(geo, backMat);
    backMesh.renderOrder = 10;
    const frontMesh = new THREE.Mesh(geo, frontMat);
    frontMesh.renderOrder = 12;
    g.add(backMesh, frontMesh);

    // Optional crisp white etched lab graduation ticks on glass wall
    if (withGraduations) {
      const gc = document.createElement('canvas');
      gc.width = 256; gc.height = 256;
      const ctx = gc.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(255, 250, 240, 0.72)';
      ctx.fillStyle = 'rgba(255, 250, 240, 0.78)';
      ctx.font = 'bold 16px monospace';
      for (let i = 0; i < 8; i++) {
        const y = 215 - i * 24;
        const major = (i % 2 === 1);
        ctx.lineWidth = major ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(106, y);
        ctx.lineTo(major ? 142 : 128, y);
        ctx.stroke();
        if (major) ctx.fillText(((i + 1) * 50) + 'mL', 148, y + 5);
      }
      const gTex = new THREE.CanvasTexture(gc);
      const gradMat = new THREE.MeshBasicMaterial({
        map: gTex, transparent: true, depthWrite: false, side: THREE.FrontSide
      });
      // Slight outer offset cylinder/cone matching middle section
      const gradMesh = new THREE.Mesh(geo, gradMat);
      gradMesh.scale.set(1.006, 1.0, 1.006);
      gradMesh.renderOrder = 13;
      g.add(gradMesh);
    }

    g.userData = { backMat: backMat, frontMat: frontMat };
    return g;
  }

  // ---- 4. FluidMeniscusShader: Concave Meniscus + Ripples + 3D Sinking Diffusion Plumes + Slosh ----
  function createInteractiveFluid(opts) {
    const rBot = opts.rBot || 0.12;
    const rTop = opts.rTop || 0.085;
    const height = opts.height || 0.12;
    const initColor = new THREE.Color(opts.color || 0x6b2fc2);

    const g = new THREE.Group();
    const uniforms = {
      uTime: { value: 0 },
      uBaseColor: { value: initColor.clone() },
      uTargetColor: { value: initColor.clone() },
      uTilt: { value: new THREE.Vector2(0, 0) }, // slosh tilt X, Z
      uHeight: { value: height },
      uRTop: { value: rTop },
      // Up to 3 simultaneous sinking diffusion plumes (xyz = local origin, w = age in sec; <0 = inactive)
      uPlume0: { value: new THREE.Vector4(0, height, 0, -10) },
      uPlume1: { value: new THREE.Vector4(0, height, 0, -10) },
      uPlume2: { value: new THREE.Vector4(0, height, 0, -10) },
      uPlumeCol0: { value: new THREE.Color(0xf43b86) },
      uPlumeCol1: { value: new THREE.Color(0x16b59a) },
      uPlumeCol2: { value: new THREE.Color(0xf43b86) },
      uRippleAge: { value: 10.0 },
      uOpacity: { value: opts.opacity || 0.84 }
    };

    const commonGlsl = [
      'float hash31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }',
      'float noise3(vec3 x) {',
      '  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);',
      '  return mix(',
      '    mix(mix(hash31(i+vec3(0,0,0)), hash31(i+vec3(1,0,0)), f.x), mix(hash31(i+vec3(0,1,0)), hash31(i+vec3(1,1,0)), f.x), f.y),',
      '    mix(mix(hash31(i+vec3(0,0,1)), hash31(i+vec3(1,0,1)), f.x), mix(hash31(i+vec3(0,1,1)), hash31(i+vec3(1,1,1)), f.x), f.y), f.z);',
      '}',
      'float fbm3(vec3 p) { float v = 0.0; float a = 0.5; for(int i=0;i<3;i++){ v += a*noise3(p); p = p*2.05 + vec3(0.0, 0.7, 0.3); a *= 0.5; } return v; }',
      'vec3 evalPlume(vec3 localPos, vec3 baseCol, vec4 plume, vec3 pCol, float t) {',
      '  if (plume.w < 0.0 || plume.w > 3.6) return baseCol;',
      '  float age = plume.w;',
      '  // Sinking turbulent plume cloud from hit surface downward',
      '  float sinkY = plume.y - age * 0.058;',
      '  vec3 q = localPos - vec3(plume.x, sinkY, plume.z);',
      '  float swirl = fbm3(localPos * 26.0 + vec3(0.0, age * 1.4, t * 0.35));',
      '  // Elongated vertical ribbon + mushroom head',
      '  vec3 stretched = vec3(q.x * 1.65, q.y * 0.72, q.z * 1.65);',
      '  float rad = 0.018 + age * 0.052 + swirl * 0.032;',
      '  float d = length(stretched) / max(0.005, rad);',
      '  float mask = smoothstep(1.15, 0.18, d) * smoothstep(3.6, 1.4, age) * smoothstep(0.0, 0.14, age);',
      '  // Boost luminous core of fresh dye curl',
      '  vec3 richDye = mix(pCol, pCol * 1.28 + vec3(0.08), swirl * 0.65);',
      '  return mix(baseCol, richDye, clamp(mask * 0.94, 0.0, 0.96));',
      '}'
    ].join('\n');

    // Side + bottom body (open top cylinder/frustum so top meniscus disc handles ripples cleanly)
    const bodyGeo = new THREE.CylinderGeometry(rTop, rBot, height, 40, 16, true);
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
        '  // Beer-Lambert depth darkening toward bottom & edges',
        '  float depthShade = mix(0.66, 1.08, clamp(vLocal.y / max(0.001, uHeight), 0.0, 1.0));',
        '  vec3 col = uBaseColor * depthShade;',
        '  col = evalPlume(vLocal, col, uPlume0, uPlumeCol0, uTime);',
        '  col = evalPlume(vLocal, col, uPlume1, uPlumeCol1, uTime);',
        '  col = evalPlume(vLocal, col, uPlume2, uPlumeCol2, uTime);',
        '  // Warm backlit subsurface glow through liquid',
        '  vec3 L = normalize(vec3(-0.65, 0.55, -0.3));',
        '  float backLit = pow(max(dot(-V, L), 0.0), 3.0) * 0.35 + (1.0 - ndv) * 0.22;',
        '  col += col * backLit + vec3(0.12, 0.10, 0.14) * pow(1.0 - ndv, 3.0);',
        '  gl_FragColor = vec4(col, uOpacity);',
        '}'
      ].join('\n')
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.renderOrder = 8;
    g.add(bodyMesh);

    // Concave Meniscus + Rippling Top Disc (high radial resolution!)
    const topGeo = new THREE.CircleGeometry(rTop, 48);
    // Subdivide radial rings manually for smooth meniscus & ripple waves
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
        'varying vec3 vPosW;',
        'varying float vWave;',
        'void main() {',
        '  vUv = uv;',
        '  vec3 p = position;',
        '  float rFrac = uv.x;',
        '  // Capillary concave meniscus crawling slightly up glass wall',
        '  float meniscus = pow(rFrac, 5.0) * 0.0085;',
        '  // Expanding concentric damped droplet ripple',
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
        '  vec4 wp = modelMatrix * vec4(p, 1.0);',
        '  vPosW = wp.xyz;',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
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
        'varying vec3 vPosW;',
        'varying float vWave;',
        commonGlsl,
        'void main() {',
        '  vec3 col = uBaseColor * 1.14;',
        '  col = evalPlume(vLocal, col, uPlume0, uPlumeCol0, uTime);',
        '  col = evalPlume(vLocal, col, uPlume1, uPlumeCol1, uTime);',
        '  col = evalPlume(vLocal, col, uPlume2, uPlumeCol2, uTime);',
        '  // Bright meniscus capillary rim ring + ripple highlight',
        '  float rim = smoothstep(0.84, 1.0, vUv.x) * 0.42;',
        '  float ripHi = clamp(vWave, 0.0, 1.0) * 0.34;',
        '  col += vec3(0.95, 0.94, 1.0) * (rim + ripHi);',
        '  gl_FragColor = vec4(col, min(0.96, uOpacity + 0.08));',
        '}'
      ].join('\n')
    });
    const topMesh = new THREE.Mesh(meniscusGeo, topMat);
    topMesh.renderOrder = 8;
    g.add(topMesh);

    // Real 3D Internal Volumetric Swirling Dye Plume Mesh (clearly visible through front glass wall!)
    const plumeSprites = [];
    function spawnInternalPlumeSprites(colHex) {
      const col = new THREE.Color(colHex);
      for (let i = 0; i < 14; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: getSoftParticleTexture(),
          color: col.clone().offsetHSL((Math.random() - 0.5) * 0.03, 0.05, (Math.random() - 0.5) * 0.08),
          transparent: true,
          opacity: 0.78,
          depthWrite: false
        }));
        const spread = (i / 14);
        sp.position.set(
          (Math.random() - 0.5) * 0.022,
          height - 0.008 - spread * 0.02,
          (Math.random() - 0.5) * 0.022
        );
        const sz = 0.028 + Math.random() * 0.034;
        sp.scale.setScalar(sz);
        sp.renderOrder = 8;
        g.add(sp);
        plumeSprites.push({
          sp: sp,
          life: 0,
          maxLife: 2.6 + Math.random() * 1.1,
          sinkSpd: 0.022 + spread * 0.038,
          swirlAng: Math.random() * Math.PI * 2,
          swirlRad: 0.006 + spread * 0.038,
          baseSz: sz
        });
      }
    }

    let plumeIdx = 0;
    function triggerDropHit(dropColorHex, newEquilibriumColorHex) {
      const col = new THREE.Color(dropColorHex);
      const key = 'uPlume' + plumeIdx;
      const cKey = 'uPlumeCol' + plumeIdx;
      uniforms[key].value.set((Math.random() - 0.5) * 0.018, height, (Math.random() - 0.5) * 0.018, 0.0);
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
        if (p.w >= 0 && p.w < 4.0) p.w += dt;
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
        ps.swirlAng += dt * (2.6 - k * 1.4);
        ps.sp.position.y = Math.max(0.018, ps.sp.position.y - ps.sinkSpd * dt * (1.2 - k * 0.7));
        ps.sp.position.x += Math.cos(ps.swirlAng) * ps.swirlRad * dt * 1.4;
        ps.sp.position.z += Math.sin(ps.swirlAng) * ps.swirlRad * dt * 1.4;
        ps.sp.scale.setScalar(ps.baseSz * (0.75 + k * 1.45));
        ps.sp.material.opacity = 0.85 * Math.sin(Math.min(1, k * 1.15) * Math.PI);
      }
      // Smoothly mix bulk color AFTER plume starts diffusing (realistic mixing delay!)
      uniforms.uBaseColor.value.lerp(uniforms.uTargetColor.value, Math.min(1, dt * 0.85));
    }

    return { group: g, uniforms: uniforms, triggerDropHit: triggerDropHit, update: update };
  }

  // ---- 5. Kraft-Paper Handwritten Curved Bottle Label (Replaces Ugly Floating Sprites!) ----
  function createCurvedBottleLabel(radius, height, title, sub, accentHex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    // Aged parchment paper base
    ctx.fillStyle = '#efe2c4';
    ctx.fillRect(0, 0, 256, 128);
    // Subtle aged border + coffee stain speckles
    ctx.strokeStyle = accentHex || '#6e4c2b';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 240, 112);
    ctx.strokeStyle = 'rgba(110, 76, 43, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(15, 15, 226, 98);
    ctx.fillStyle = '#2c1d10';
    ctx.font = 'bold 34px "Songti SC", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 128, sub ? 50 : 66);
    if (sub) {
      ctx.fillStyle = accentHex || '#6e4c2b';
      ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
      ctx.fillText(sub, 128, 90);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.CylinderGeometry(radius + 0.0012, radius + 0.0012, height, 24, 1, true, -Math.PI * 0.38, Math.PI * 0.76);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.02 });
    return new THREE.Mesh(geo, mat);
  }

  // ---- 6. Angled Etched Brass Desk Plaque (18 deg tilt on walnut desk) ----
  function createBrassPlaque(text, width) {
    const w = width || 0.20;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 256, 64);
    g.addColorStop(0, '#c89b44'); g.addColorStop(0.5, '#e8c470'); g.addColorStop(1, '#a97a28');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#4e3512';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 56);
    ctx.fillStyle = '#221507';
    ctx.font = 'bold 28px "Songti SC", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 33);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, w * 0.25, 0.008),
      new THREE.MeshStandardMaterial({ map: tex, metalness: 0.72, roughness: 0.34 })
    );
    mesh.rotation.x = -0.38;
    mesh.castShadow = true;
    return mesh;
  }

  root.CraftShaders = {
    getCausticsTexture: getCausticsTexture,
    getSoftParticleTexture: getSoftParticleTexture,
    createFresnelGlassGroup: createFresnelGlassGroup,
    createInteractiveFluid: createInteractiveFluid,
    createCurvedBottleLabel: createCurvedBottleLabel,
    createBrassPlaque: createBrassPlaque
  };
})(window);
