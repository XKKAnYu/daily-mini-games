/**
 * 《妙手奇物局》3D 写实物理全 8 关第一人称版 (Three.js + Blender 5.3)
 * 光学篇（1–6）：
 * - 第 1 关《暖猫 38°C》：单面平面镜不聚光，温柔暖阳 38°C
 * - 第 2 关《烧茶 100°C》：三面镜子叠光烧开铜茶壶，沸腾喷汽（敦煌光热电站原理）
 * - 第 3 关《烤糖 260°C》：双凸放大镜 5 道光聚焦瞬间飙破 240°C 烤成金黄焦糖
 * - 第 4 关《捞金鱼》：桌面阳光玻璃鱼缸，斯涅尔折射定律 (n=1.333) 虚像变浅 vs 真鱼更深
 * - 第 5 关《配眼镜》：真实 3D 镜内高清/镜外模糊！近视凹透镜(小明) + 老花凸透镜(爷爷)
 * - 第 6 关《拐角镜》：阳光小区 L 型盲区 + 实时反射镜面！平面镜最多看 2/3 vs 橙色凸面镜一次看齐 3/3
 * 硬核物理进阶篇（7–8，永久共存于扩建大客厅南墙奇物长台）：
 * - 第 7 关《隔空来电》：电磁学 · 红铜管楞次涡流缓降 + 法拉第电磁感应 |ε|=N|dΦ/dt| 交流发电
 * - 第 8 关《震碎酒杯》：声学共振 · 3D 克拉尼驻波沙画 + 受迫振子共振峰 + 水晶高脚杯共振碎裂
 */
(function () {
  'use strict';

  const THREE = window.THREE;
  const GLTFLoader = window.GLTFLoader;
  const Audio = window.LightAudio;

  // DOM 引用
  const appRoot = document.querySelector('.app-3d');
  const wrap = document.getElementById('viewport-wrap');
  const loadingMask = document.getElementById('loading-mask');
  const stageSub = document.getElementById('stage-sub');
  const statusChip = document.getElementById('status-chip');
  const btnChipNext = document.getElementById('btn-chip-next');
  const tempPill = document.getElementById('temp-pill');
  const tempIco = document.getElementById('temp-ico');
  const tempVal = document.getElementById('temp-val');
  const tempGoal = document.getElementById('temp-goal');
  const heatLabel = document.getElementById('heat-label');
  const heatTargetTxt = document.getElementById('heat-target-txt');
  const heatFill = document.getElementById('heat-fill');
  const mirrorSelector = document.getElementById('mirror-selector');
  const lensSelector = document.getElementById('lens-selector');
  const cornerSelector = document.getElementById('corner-selector');
  const s7TurnsSelector = document.getElementById('s7-turns-selector');
  const s7TubeSelector = document.getElementById('s7-tube-selector');
  const s8WaterSelector = document.getElementById('s8-water-selector');
  const sliderLbl = document.getElementById('slider-lbl');
  const slider = document.getElementById('main-slider');
  const btnLeft = document.getElementById('btn-left');
  const btnRight = document.getElementById('btn-right');
  const btnCast = document.getElementById('btn-cast');
  const btnNextPatient = document.getElementById('btn-next-patient');
  const btnS7Drop = document.getElementById('btn-s7-drop');
  const btnViewFp = document.getElementById('btn-view-fp');
  const btnViewStage = document.getElementById('btn-view-stage');
  const btnViewPano = document.getElementById('btn-view-pano');
  const s5BlurVignette = document.getElementById('s5-blur-vignette');
  const btnTheory = document.getElementById('btn-theory');
  const theoryTxt = document.getElementById('theory-txt');
  const winCard = document.getElementById('win-card');
  const winStamp = document.getElementById('win-stamp');
  const winTitle = document.getElementById('win-title');
  const winWhy = document.getElementById('win-why');
  const winUse = document.getElementById('win-use');
  const btnNextStage = document.getElementById('btn-next-stage');
  const btnWinPortal = document.getElementById('btn-win-portal');
  const btnFoldWin = document.getElementById('btn-fold-win');
  const chapLabel = document.getElementById('chap-label');
  const viewMenuLbl = document.getElementById('view-menu-lbl');
  const viewPopover = document.getElementById('view-popover');
  const morePopover = document.getElementById('more-popover');
  const btnMobTheory = document.getElementById('btn-mob-theory');
  const btnMobMute = document.getElementById('btn-mob-mute');
  const mapOverlay = document.getElementById('map-overlay');
  const mapProgTxt = document.getElementById('map-prog-txt');
  const mapBarFill = document.getElementById('map-bar-fill');
  const mapSelZone = document.getElementById('map-sel-zone');
  const mapSelTitle = document.getElementById('map-sel-title');
  const mapSelDesc = document.getElementById('map-sel-desc');
  const btnMapEnter = document.getElementById('btn-map-enter');
  const mapLeaderLine = document.getElementById('map-leader-line');
  const mapLeaderEnd = document.getElementById('map-leader-end');
  const mapCallout = document.getElementById('map-callout');
  const mapCalloutNum = document.getElementById('map-callout-num');
  const mapCalloutTxt = document.getElementById('map-callout-txt');
  const stageFadeCurtain = document.getElementById('stage-fade-curtain');
  const s7ModeTabs = document.getElementById('s7-mode-tabs');
  const sliderRow = document.getElementById('slider-row');
  const controlDock = document.getElementById('control-dock');
  let s7UiMode = 'gen';
  let mapPreviewStage = 1;
  let prevViewBeforeMap = 'fp';
  let mapOpenedFromIndoor = false;

  const CHAPTER_INFO = {
    1: { roman: '壹', short: '暖猫', zone: '阳光客厅西窗区', title: '壹 · 暖猫晒阳', desc: '转动桌面黄铜圆镜，将午后阳光温柔映向沙发上的小橘猫。' },
    2: { roman: '贰', short: '烧茶', zone: '阳光客厅中台', title: '贰 · 三镜沸茶', desc: '调准三面黄铜镜将阳光叠照到红铜茶壶，突破 100°C 沸腾喷汽。' },
    3: { roman: '叁', short: '烤糖', zone: '阳光客厅手作台', title: '叁 · 凸镜烤糖', desc: '前后移动双凸放大镜对准焦距，瞬间把棉花糖烤成 260°C 金黄焦糖。' },
    4: { roman: '肆', short: '捞鱼', zone: '阳光客厅西窗鱼缸', title: '肆 · 玻璃鱼缸捞锦鲤', desc: '阳光穿过水面发生折射，眼睛看到的鱼影比真鱼浅得多——瞄准真实水深下网！' },
    5: { roman: '伍', short: '配镜', zone: '阳光客厅北墙书桌', title: '伍 · 街坊配镜', desc: '亲手选凹凸镜片与度数，分别帮近视小明和老花爷爷找回 100% 高清世界。' },
    6: { roman: '陆', short: '拐角', zone: '门外阳光巷口', title: '陆 · 拐角广角镜', desc: '对比普通平面镜与广角凸面镜，在 L 型盲区一次看齐三路来车与路障。' },
    7: { roman: '柒', short: '来电', zone: '南墙奇物长台', title: '柒 · 铜管隔空来电', desc: '试看红铜管磁铁慢落，再选 300 匝铜线圈来回推拉强磁铁点亮钨丝灯。' },
    8: { roman: '捌', short: '震杯', zone: '南墙奇物长台', title: '捌 · 金沙震碎高脚杯', desc: '扫频点亮 360 粒克拉尼金沙驻波花纹，命中水晶杯固有频率将其震碎。' }
  };

  const PROGRESS_KEY = 'DAILY_GAMES_PROGRESS_V1';
  function loadSavedProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (!raw) return;
      const obj = JSON.parse(raw);
      if (obj && obj.day01 && Array.isArray(obj.day01.cleared)) {
        obj.day01.cleared.forEach(function (id) { clearedStages.add(Number(id)); });
      }
    } catch (e) {}
  }
  function saveProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      const obj = raw ? JSON.parse(raw) : {};
      obj.day01 = {
        cleared: Array.from(clearedStages).sort(function (a, b) { return a - b; }),
        lastStage: currentStage,
        total: 8,
        updatedAt: Date.now()
      };
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(obj));
    } catch (e) {}
  }
  function goPortalHall() {
    saveProgress();
    try {
      const u = new URL(window.location.href);
      const parts = u.pathname.split('/');
      if (parts.length >= 4) {
        parts.splice(parts.length - 3, 3, 'index.html');
        u.pathname = parts.join('/');
        u.hash = '';
        u.search = '';
        window.location.href = u.toString();
        return;
      }
    } catch (e) {}
    if (window.history.length > 1) window.history.back();
  }
  function refreshMapUI(previewId) {
    const id = previewId || currentStage;
    mapPreviewStage = id;
    const ci = CHAPTER_INFO[id] || CHAPTER_INFO[1];
    if (mapSelZone) mapSelZone.textContent = ci.zone + ' · 第 ' + id + ' / 8 章';
    if (mapSelTitle) mapSelTitle.textContent = ci.title + (clearedStages.has(id) ? '（已解）' : '');
    if (mapSelDesc) mapSelDesc.textContent = ci.desc;
    if (mapProgTxt) mapProgTxt.textContent = '已集齐 ' + clearedStages.size + ' / 8 印章';
    if (mapBarFill) mapBarFill.style.width = ((clearedStages.size / 8) * 100).toFixed(1) + '%';

    let activePin = null;
    document.querySelectorAll('.stage-tab').forEach(function (b) {
      const sid = Number(b.getAttribute('data-stage'));
      b.classList.toggle('active', sid === currentStage);
      b.classList.toggle('previewing', sid === id);
      b.classList.toggle('cleared', clearedStages.has(sid));
      if (sid === id) activePin = b;
    });
    document.querySelectorAll('.map-dir-item').forEach(function (d) {
      const sid = Number(d.getAttribute('data-stage'));
      d.classList.toggle('active', sid === currentStage);
      d.classList.toggle('previewing', sid === id);
      d.classList.toggle('cleared', clearedStages.has(sid));
    });

    // 桌面端单条激活态 45° SVG 黄铜牵引线与浮标（按象限自动翻转绝不裁切！）
    if (activePin && mapLeaderLine && mapLeaderEnd && mapCallout) {
      const px = parseFloat(activePin.getAttribute('data-x') || '50');
      const py = parseFloat(activePin.getAttribute('data-y') || '50');
      const goLeft = px > 54;
      const goUp = py > 46;
      const dx1 = goLeft ? -5.5 : 5.5;
      const dy1 = goUp ? -5.5 : 5.5;
      const dx2 = goLeft ? -9.5 : 9.5;
      const x1 = px + dx1;
      const y1 = Math.max(8, Math.min(92, py + dy1));
      const x2 = Math.max(13, Math.min(87, x1 + dx2));
      // SVG viewBox 为 100 x 84.21（严格匹配 1140:960 紧裁放大沙盘！）
      const sy0 = py * 0.8421, sy1 = y1 * 0.8421;
      mapLeaderLine.setAttribute('points', px.toFixed(2) + ',' + sy0.toFixed(2) + ' ' + x1.toFixed(2) + ',' + sy1.toFixed(2) + ' ' + x2.toFixed(2) + ',' + sy1.toFixed(2));
      mapLeaderEnd.setAttribute('cx', x2.toFixed(2));
      mapLeaderEnd.setAttribute('cy', sy1.toFixed(2));
      mapCallout.style.left = x2.toFixed(2) + '%';
      mapCallout.style.top = (y1 - (goUp ? 4.2 : -4.2)).toFixed(2) + '%';
      if (mapCalloutNum) mapCalloutNum.textContent = ci.roman;
      if (mapCalloutTxt) mapCalloutTxt.textContent = ci.title.replace(/^[^\·]+\·\s*/, '');
    }
  }
  function applyS7ModeUI() {
    if (currentStage !== 7) {
      if (s7ModeTabs) s7ModeTabs.classList.add('hidden');
      if (sliderRow) sliderRow.classList.remove('hidden');
      return;
    }
    if (s7ModeTabs) {
      s7ModeTabs.classList.remove('hidden');
      s7ModeTabs.querySelectorAll('.seg-tab').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-s7mode') === s7UiMode);
      });
    }
    const isDrop = (s7UiMode === 'drop');
    if (s7TubeSelector) s7TubeSelector.classList.toggle('hidden', !isDrop);
    if (btnS7Drop) btnS7Drop.classList.toggle('hidden', !isDrop);
    if (s7TurnsSelector) s7TurnsSelector.classList.toggle('hidden', isDrop);
    if (sliderRow) sliderRow.classList.toggle('hidden', isDrop);
  }

  // 1. 渲染器与场景（去除发灰雾气，保持通透清晰的写实光影层次！）
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cbe7fa');

  const initW = Math.max(320, wrap.clientWidth || 960);
  const initH = Math.max(240, wrap.clientHeight || 560);
  const camera = new THREE.PerspectiveCamera(56, initW / initH, 0.06, 45);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  // 关键：第 3 参数传 false，绝不写死内联 style.width/height，始终由 CSS 100% 铺满视口、彻底杜绝 0px 白屏/留边！
  renderer.setSize(initW, initH, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // 静态家具阴影按需烘焙，彻底消除每帧 60 次重复渲染 4 万面阴影卡顿！
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  wrap.appendChild(renderer.domElement);

  // 挂载路线 1 暖阳风格化 Studio PMREM + 家具接触阴影 AO + 午后微尘粒子 + 阁楼胡桃木梁！
  const PBR = window.RealisticPBR;
  const RIG = window.StylizedTabletopRig;
  if (RIG && RIG.createWarmStudioEnv) {
    scene.environment = RIG.createWarmStudioEnv(renderer);
  } else if (PBR) {
    scene.environment = PBR.createSunlitPMREM(renderer);
  }
  const contactShadowGroup = PBR ? PBR.createContactShadows() : null;
  if (contactShadowGroup) scene.add(contactShadowGroup);
  const dustMotes = PBR ? PBR.createSunDustMotes() : null;
  if (dustMotes) scene.add(dustMotes);
  let loftAtmosphereGroup = null;

  // 2. 路线 1 暖杏金 (#FFE0A3) × 冷薰衣草紫灰 (#BCB6DC) 双色温斜阳箱庭布光！
  scene.add(new THREE.HemisphereLight('#f6ecdf', '#8b7486', 0.84));

  const windowSun = new THREE.DirectionalLight('#ffe0a3', 2.48);
  windowSun.position.set(-6.8, 5.1, 2.6);
  windowSun.target.position.set(0.4, 0.8, -0.6);
  windowSun.castShadow = true;
  const isMobShadow = window.innerWidth <= 680;
  windowSun.shadow.mapSize.set(isMobShadow ? 1024 : 1536, isMobShadow ? 1024 : 1536);
  windowSun.shadow.radius = 3.2;
  windowSun.shadow.camera.near = 0.5;
  windowSun.shadow.camera.far = 22;
  windowSun.shadow.camera.left = -6.5;
  windowSun.shadow.camera.right = 6.5;
  windowSun.shadow.camera.top = 6.5;
  windowSun.shadow.camera.bottom = -6.5;
  windowSun.shadow.bias = -0.0004;
  windowSun.shadow.normalBias = 0.020;
  scene.add(windowSun, windowSun.target);

  // 冷薰衣草紫灰轮廓补光（与 Day 02《巷口焕新铺》视觉语言 100% 统一！）
  const coolRimLight = new THREE.DirectionalLight('#bcb6dc', 0.72);
  coolRimLight.position.set(5.6, 3.8, -3.4);
  scene.add(coolRimLight);

  const roomSoft = new THREE.PointLight('#ffdda2', 0.68, 13.5, 1.45);
  roomSoft.position.set(0.5, 2.55, 0.1);
  scene.add(roomSoft);

  const bounceLight = new THREE.PointLight('#ffd86b', 0, 4.2, 1.4);
  scene.add(bounceLight);

  // 3. 通用 3D 光束 / 柔和光斑 / Canvas 纹理工具
  function makeSoftSpotTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0.0, 'rgba(255, 250, 210, 0.95)');
    grad.addColorStop(0.42, 'rgba(255, 224, 120, 0.50)');
    grad.addColorStop(1.0, 'rgba(255, 200, 90, 0.0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const softSpotTex = makeSoftSpotTexture();

  // 柔和丁达尔空气光束纹理（两头渐隐+边缘柔散，彻底告别刺眼死白大粗棍！）
  function makeSoftBeamTexture() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0.0, 'rgba(255, 240, 185, 0.15)');
    gr.addColorStop(0.12, 'rgba(255, 244, 200, 0.92)');
    gr.addColorStop(0.88, 'rgba(255, 236, 175, 0.88)');
    gr.addColorStop(1.0, 'rgba(255, 224, 140, 0.12)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const softBeamTex = makeSoftBeamTexture();

  function makeBeam(radius, colorHex, opacity, additive) {
    const geo = new THREE.CylinderGeometry(radius * 1.12, radius * 0.96, 1, 20, 1, true);
    let mat;
    if (additive === false) {
      mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: opacity,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide
      });
    } else {
      // 柔和丁达尔体积光束着色器：圆柱边缘菲涅耳羽化 + 两端柔隐，彻底告别方块/硬边粗棍！
      mat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(colorHex) },
          uOpacity: { value: opacity }
        },
        vertexShader: [
          'varying vec2 vUv;',
          'varying vec3 vNormalV;',
          'varying vec3 vViewDir;',
          'void main() {',
          '  vUv = uv;',
          '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
          '  vNormalV = normalize(normalMatrix * normal);',
          '  vViewDir = normalize(-mvPos.xyz);',
          '  gl_Position = projectionMatrix * mvPos;',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform vec3 uColor;',
          'uniform float uOpacity;',
          'varying vec2 vUv;',
          'varying vec3 vNormalV;',
          'varying vec3 vViewDir;',
          'void main() {',
          '  float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.75);',
          '  float endFade = smoothstep(0.0, 0.10, vUv.y) * smoothstep(1.0, 0.88, vUv.y);',
          '  float a = uOpacity * edge * (0.28 + 0.72 * endFade);',
          '  gl_FragColor = vec4(uColor, a);',
          '}'
        ].join('\n'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      });
    }
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 2;
    return m;
  }

  function placeBeam(mesh, p1, p2) {
    const diff = new THREE.Vector3().subVectors(p2, p1);
    const len = diff.length();
    if (len < 0.001) { mesh.visible = false; return; }
    mesh.visible = true;
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.scale.set(1, len, 1);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.clone().normalize());
  }

  function makeSpotMesh(radius) {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 32),
      new THREE.MeshBasicMaterial({
        map: softSpotTex,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      })
    );
    m.renderOrder = 3;
    return m;
  }

  // 第 5 关支持实时光学虚焦模糊的视力墙与故事书动态 CanvasTexture（只模糊文字画面，3D 光路始终高清！）
  const s5BoardCanvas = document.createElement('canvas');
  s5BoardCanvas.width = 1024; s5BoardCanvas.height = 608;
  const s5BoardTex = new THREE.CanvasTexture(s5BoardCanvas);
  s5BoardTex.colorSpace = THREE.SRGBColorSpace;
  s5BoardTex.anisotropy = 4;

  function renderVisionBoardCanvas(blurPx) {
    const g = s5BoardCanvas.getContext('2d');
    g.save();
    g.filter = 'none';
    // 复古羊皮纸底色 + 双线暗铜画框，彻底对齐整屋工坊画风与古董书！
    g.fillStyle = '#f4ead2';
    g.fillRect(0, 0, s5BoardCanvas.width, s5BoardCanvas.height);
    g.strokeStyle = '#7c5024';
    g.lineWidth = 10;
    g.strokeRect(18, 18, s5BoardCanvas.width - 36, s5BoardCanvas.height - 36);
    g.strokeStyle = '#c59246';
    g.lineWidth = 3;
    g.strokeRect(32, 32, s5BoardCanvas.width - 64, s5BoardCanvas.height - 64);

    g.filter = blurPx > 0.2 ? ('blur(' + blurPx.toFixed(1) + 'px)') : 'none';
    g.fillStyle = '#7c2d12';
    g.font = 'bold 44px "Songti SC", "SimSun", Georgia, serif';
    g.textAlign = 'center';
    g.fillText('妙手奇物局 · 光学验光视力板', 512, 96);

    g.fillStyle = '#1f160e';
    g.font = '900 112px Consolas, monospace';
    g.fillText('E   Ш   ∃   m', 512, 234);

    g.fillStyle = '#1e3a5f';
    g.font = 'bold 54px Georgia, serif';
    g.fillText('3  8  5  2  9  6', 512, 344);

    g.fillStyle = '#14532d';
    g.font = 'bold 38px "Songti SC", "SimSun", serif';
    g.fillText('暖阳照橘猫 · 室温恰逢 38°C', 512, 444);

    g.fillStyle = '#5c4632';
    g.font = 'bold 28px "Microsoft YaHei", sans-serif';
    g.fillText('焦点精准落上弧形视网膜，字迹即刻恢复 100% 清晰', 512, 524);
    g.restore();
    s5BoardTex.needsUpdate = true;
  }
  renderVisionBoardCanvas(0);

  const s5BookCanvas = document.createElement('canvas');
  s5BookCanvas.width = 768; s5BookCanvas.height = 512;
  const s5BookTex = new THREE.CanvasTexture(s5BookCanvas);
  s5BookTex.colorSpace = THREE.SRGBColorSpace;
  s5BookTex.anisotropy = 4;

  function renderStoryBookCanvas(blurPx) {
    const g = s5BookCanvas.getContext('2d');
    g.save();
    g.filter = 'none';
    // 复古泛黄羊皮纸底色 + 中缝书脊自然阴影，与古董皮面书本融为一体！
    g.fillStyle = '#f2e5c8';
    g.fillRect(0, 0, s5BookCanvas.width, s5BookCanvas.height);
    const spineGrad = g.createLinearGradient(340, 0, 428, 0);
    spineGrad.addColorStop(0.0, 'rgba(92, 62, 32, 0.0)');
    spineGrad.addColorStop(0.46, 'rgba(72, 46, 22, 0.24)');
    spineGrad.addColorStop(0.50, 'rgba(54, 34, 16, 0.38)');
    spineGrad.addColorStop(0.54, 'rgba(72, 46, 22, 0.24)');
    spineGrad.addColorStop(1.0, 'rgba(92, 62, 32, 0.0)');
    g.fillStyle = spineGrad;
    g.fillRect(340, 0, 88, s5BookCanvas.height);
    // 左右双页复古细墨线框
    g.strokeStyle = 'rgba(136, 92, 46, 0.55)';
    g.lineWidth = 4;
    g.strokeRect(20, 20, 344, s5BookCanvas.height - 40);
    g.strokeRect(404, 20, 344, s5BookCanvas.height - 40);

    g.filter = blurPx > 0.2 ? ('blur(' + blurPx.toFixed(1) + 'px)') : 'none';
    g.fillStyle = '#7c2d12';
    g.font = 'bold 34px "Songti SC", "SimSun", Georgia, serif';
    g.textAlign = 'center';
    g.fillText('《今日暖阳报》', 192, 86);
    g.fillStyle = '#2c1e12';
    g.font = 'bold 25px "Microsoft YaHei", sans-serif';
    g.fillText('午后晴暖 · 24°C', 192, 152);
    g.fillText('三镜沸茶 · 100°C', 192, 212);
    g.fillText('凸镜烤糖 · 260°C', 192, 272);
    g.fillStyle = '#1e40af';
    g.font = 'bold 22px "Microsoft YaHei", sans-serif';
    g.fillText('爷爷的老花镜', 192, 354);
    g.fillText('中间厚 · 边缘薄', 192, 396);

    g.fillStyle = '#14532d';
    g.font = 'bold 32px "Songti SC", "SimSun", Georgia, serif';
    g.fillText('光学手记', 576, 86);
    g.fillStyle = '#2c1e12';
    g.font = 'bold 24px "Microsoft YaHei", sans-serif';
    g.fillText('看近处总爱把书', 576, 162);
    g.fillText('拿远一点才清楚？', 576, 208);
    g.fillText('戴上凸透镜帮忙', 576, 272);
    g.fillText('把光线提前聚拢！', 576, 318);
    g.fillStyle = '#b45309';
    g.font = 'bold 28px "Microsoft YaHei", sans-serif';
    g.fillText('字迹清晰 100%', 576, 404);
    g.restore();
    s5BookTex.needsUpdate = true;
  }
  renderStoryBookCanvas(0);

  // 复古胡桃木暗漆 × 蚀刻黄金天文量角仪盘（与古董旋压黄铜圆镜浑然一体！）
  function makeProtractorDialTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    const cx = 256, cy = 256, R = 236;
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, R, 0, Math.PI, false);
    g.closePath();
    const bgGrad = g.createRadialGradient(cx, cy, 24, cx, cy, R);
    bgGrad.addColorStop(0.0, 'rgba(42, 28, 16, 0.84)');
    bgGrad.addColorStop(0.82, 'rgba(30, 20, 12, 0.82)');
    bgGrad.addColorStop(1.0, 'rgba(56, 38, 20, 0.90)');
    g.fillStyle = bgGrad;
    g.fill();
    // 双层拉丝黄铜外弧框
    g.lineWidth = 10;
    g.strokeStyle = 'rgba(222, 174, 84, 0.95)';
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, R - 18, 0, Math.PI, false);
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(222, 174, 84, 0.45)';
    g.stroke();
    for (let deg = -90; deg <= 90; deg += 5) {
      const a = Math.PI / 2 + (deg * Math.PI / 180);
      const major = deg % 30 === 0;
      const mid = deg % 15 === 0;
      const rIn = major ? R - 34 : (mid ? R - 22 : R - 14);
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
      g.lineTo(cx + Math.cos(a) * (R - 5), cy + Math.sin(a) * (R - 5));
      g.lineWidth = major ? 3.5 : (mid ? 2.0 : 1.2);
      g.strokeStyle = deg === 0 ? '#fde68a' : 'rgba(235, 192, 108, 0.82)';
      g.stroke();
      if (major && Math.abs(deg) < 90) {
        g.save();
        g.fillStyle = '#f6d594';
        g.font = 'bold 17px Georgia, serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(Math.abs(deg) + '°', cx + Math.cos(a) * (R - 52), cy + Math.sin(a) * (R - 52));
        g.restore();
      }
    }
    g.setLineDash([10, 7]);
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx, cy + R - 10);
    g.lineWidth = 3.5;
    g.strokeStyle = 'rgba(253, 224, 138, 0.85)';
    g.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const dialPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.92),
    new THREE.MeshBasicMaterial({ map: makeProtractorDialTexture(), transparent: true, depthWrite: false })
  );
  dialPlate.rotation.x = -Math.PI / 2;
  dialPlate.renderOrder = 2;

  const DESK_FAN_SEGS = 20;
  const DESK_FAN_R = 0.40;
  function makeDeskFan(colorHex) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DESK_FAN_SEGS * 9), 3));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: colorHex, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide
    }));
    m.position.y = 0.004;
    m.renderOrder = 3;
    return m;
  }
  const deskProtractorGroup = new THREE.Group();
  const deskFanIn = makeDeskFan('#f5b942');
  const deskFanOut = makeDeskFan('#6ee7b7');
  deskProtractorGroup.add(dialPlate, deskFanIn, deskFanOut);
  scene.add(deskProtractorGroup);

  function updateDeskFan(mesh, startRad, endRad) {
    const pos = mesh.geometry.attributes.position.array;
    const span = endRad - startRad;
    if (Math.abs(span) < 0.01) { mesh.visible = false; return; }
    mesh.visible = true;
    for (let i = 0; i < DESK_FAN_SEGS; i++) {
      const a0 = startRad + (i / DESK_FAN_SEGS) * span;
      const a1 = startRad + ((i + 1) / DESK_FAN_SEGS) * span;
      const idx = i * 9;
      pos[idx] = 0; pos[idx + 1] = 0; pos[idx + 2] = 0;
      pos[idx + 3] = Math.sin(a0) * DESK_FAN_R; pos[idx + 4] = 0; pos[idx + 5] = Math.cos(a0) * DESK_FAN_R;
      pos[idx + 6] = Math.sin(a1) * DESK_FAN_R; pos[idx + 7] = 0; pos[idx + 8] = Math.cos(a1) * DESK_FAN_R;
    }
    mesh.geometry.attributes.position.needsUpdate = true;
  }

  // 4. 全 6 关共享的动态光束（细腻空气散射光柱，暖金通透绝不遮挡黄铜器物！）
  const stage1Beams = {
    inO: makeBeam(0.068, '#ffcf6b', 0.12), inC: makeBeam(0.022, '#fff0b8', 0.32),
    outO: makeBeam(0.072, '#ffcf6b', 0.15), outC: makeBeam(0.024, '#fff2c2', 0.36),
    spot: makeSpotMesh(0.36)
  };
  scene.add(stage1Beams.inO, stage1Beams.inC, stage1Beams.outO, stage1Beams.outC, stage1Beams.spot);

  const stage2Beams = [0, 1, 2].map(function () {
    const b = {
      inO: makeBeam(0.048, '#ffcf6b', 0.11), inC: makeBeam(0.018, '#fff0b8', 0.28),
      outO: makeBeam(0.052, '#ffcf6b', 0.14), outC: makeBeam(0.020, '#fff2c2', 0.34),
      spot: makeSpotMesh(0.26)
    };
    scene.add(b.inO, b.inC, b.outO, b.outC, b.spot);
    return b;
  });

  const stage3Beams = [0, 1, 2, 3, 4].map(function () {
    const b = {
      inC: makeBeam(0.010, '#ffe680', 0.56),
      outC: makeBeam(0.0095, '#ffd056', 0.66)
    };
    scene.add(b.inC, b.outC);
    return b;
  });
  const stage3FocusDot = new THREE.Group();
  const s3Core = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#fff8d6', transparent: true, opacity: 0.96 })
  );
  const s3Flare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: softSpotTex, color: '#ffb84d', transparent: true, opacity: 0.92,
      depthWrite: false, blending: THREE.AdditiveBlending
    })
  );
  s3Flare.scale.set(0.14, 0.14, 1);
  stage3FocusDot.add(s3Core, s3Flare);
  scene.add(stage3FocusDot);

  // 第 4 关：折射光线 + 瞄准光环 + 水面折射点标记
  const s4RayWater = makeBeam(0.009, '#fb923c', 0.85, false); // 真鱼 -> 水面折点
  const s4RayAir = makeBeam(0.009, '#0284c7', 0.85, false);   // 水面折点 -> 眼睛
  const s4RayGhost = makeBeam(0.006, '#facc15', 0.55, false); // 虚像延长线
  const s4SurfNormal = makeBeam(0.004, '#94a3b8', 0.60, false);
  const s4AimRing = new THREE.Mesh(
    new THREE.RingGeometry(0.055, 0.072, 28),
    new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
  );
  const s4AimLine = makeBeam(0.005, '#ef4444', 0.55, false);
  const s4RealRing = new THREE.Mesh(
    new THREE.RingGeometry(0.068, 0.086, 28),
    new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
  );
  scene.add(s4RayWater, s4RayAir, s4RayGhost, s4SurfNormal, s4AimRing, s4AimLine, s4RealRing);

  // 第 5 关：维多利亚胡桃木×旋压黄铜精工光学验光台（双导轨 + 铜准直灯 + 铜卡座剖面透镜 + 铜环剖面眼球 + 体积黄金光路！）
  const S5_BENCH_Z = -2.26;
  const S5_AXIS_Y = 0.965;
  const S5_SRC_X = 1.54;
  const S5_TRIAL_X = 1.90;
  const S5_CORNEA_X = 2.22;
  const S5_RETINA_X = 2.58;
  const S5_RAY_DYS = [-0.068, -0.034, 0, 0.034, 0.068];

  const s5BenchGroup = new THREE.Group();
  s5BenchGroup.visible = false;
  scene.add(s5BenchGroup);

  const s5Maps = (PBR && PBR.getWorkshopMaps) ? PBR.getWorkshopMaps() : null;
  const s5MatWalnut = new THREE.MeshStandardMaterial({
    color: s5Maps ? '#ffffff' : '#5e3c22',
    map: s5Maps ? s5Maps.walnut.map : null,
    bumpMap: s5Maps ? s5Maps.walnut.bumpMap : null,
    bumpScale: 0.008, roughness: 0.42, metalness: 0.04, envMapIntensity: 0.78
  });
  const s5MatBrass = new THREE.MeshStandardMaterial({
    color: '#d8a648',
    roughnessMap: s5Maps ? s5Maps.brushed : null,
    bumpMap: s5Maps ? s5Maps.brushed : null,
    bumpScale: 0.004, metalness: 0.92, roughness: 0.24, envMapIntensity: 1.65
  });
  const s5MatDarkBrass = new THREE.MeshStandardMaterial({
    color: '#6e5028',
    roughnessMap: s5Maps ? s5Maps.brushed : null,
    metalness: 0.86, roughness: 0.36, envMapIntensity: 1.25
  });
  const s5MatVelvet = new THREE.MeshStandardMaterial({
    color: '#231a14', roughness: 0.90, metalness: 0.05, side: THREE.BackSide
  });

  // 1. 胡桃木倒角底座 + 4 枚黄铜圆脚 + 双精工黄铜滑轨 + 正面蚀刻毫米黄铜刻度铭牌
  const s5BaseRail = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.026, 0.25), s5MatWalnut);
  s5BaseRail.position.set(2.08, 0.778, S5_BENCH_Z);
  s5BaseRail.castShadow = true;
  s5BaseRail.receiveShadow = true;
  s5BenchGroup.add(s5BaseRail);

  const s5BaseLip = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.008, 0.27), s5MatDarkBrass);
  s5BaseLip.position.set(2.08, 0.764, S5_BENCH_Z);
  s5BenchGroup.add(s5BaseLip);

  [-0.56, 0.56].forEach(function (fx) {
    [-0.10, 0.10].forEach(function (fz) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), s5MatBrass);
      foot.position.set(2.08 + fx, 0.762, S5_BENCH_Z + fz);
      s5BenchGroup.add(foot);
    });
  });

  // 双精工黄铜光学导轨 + 左右固定铜端座
  [-0.044, 0.044].forEach(function (rz) {
    const railBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 1.12, 14), s5MatBrass);
    railBar.rotation.z = Math.PI / 2;
    railBar.position.set(2.08, 0.806, S5_BENCH_Z + rz);
    railBar.castShadow = true;
    s5BenchGroup.add(railBar);
  });
  [-0.56, 0.56].forEach(function (ex) {
    const endBlk = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.032, 0.13), s5MatDarkBrass);
    endBlk.position.set(2.08 + ex, 0.806, S5_BENCH_Z);
    s5BenchGroup.add(endBlk);
  });

  // 正面复古蚀刻黄铜标尺条
  const scaleCan = document.createElement('canvas'); scaleCan.width = 512; scaleCan.height = 48;
  const sg = scaleCan.getContext('2d');
  sg.fillStyle = '#241910'; sg.fillRect(0, 0, 512, 48);
  sg.strokeStyle = '#d8a648'; sg.lineWidth = 3; sg.strokeRect(2, 2, 508, 44);
  sg.fillStyle = '#f2cc78'; sg.font = 'bold 14px Consolas, monospace'; sg.textAlign = 'center';
  for (let t = 0; t <= 40; t++) {
    const tx = 20 + t * 11.8;
    const major = (t % 5 === 0);
    sg.fillRect(tx, 6, major ? 2 : 1, major ? 16 : 9);
    if (major && t % 10 === 0) sg.fillText((t * 5) + 'mm', tx, 38);
  }
  const s5ScaleTex = new THREE.CanvasTexture(scaleCan); s5ScaleTex.colorSpace = THREE.SRGBColorSpace;
  const s5ScalePlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.10, 0.022),
    new THREE.MeshBasicMaterial({ map: s5ScaleTex })
  );
  s5ScalePlaque.position.set(2.08, 0.779, S5_BENCH_Z + 0.126);
  s5BenchGroup.add(s5ScalePlaque);

  // 2. 左侧微型复古黄铜准直光源灯筒（5 道平行光束由此射出，告别凭空浮光！）
  const s5LampGrp = new THREE.Group();
  s5LampGrp.position.set(S5_SRC_X - 0.06, 0.792, S5_BENCH_Z);
  const lampFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.044, 0.024, 22), s5MatBrass);
  lampFoot.position.y = 0.012;
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.15, 16), s5MatDarkBrass);
  lampStem.position.y = 0.095;
  const lampBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.12, 24), s5MatDarkBrass);
  lampBarrel.rotation.z = Math.PI / 2;
  lampBarrel.position.set(0.0, S5_AXIS_Y - 0.792, 0);
  const lampRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.007, 12, 28), s5MatBrass);
  lampRing.rotation.y = Math.PI / 2;
  lampRing.position.set(0.06, S5_AXIS_Y - 0.792, 0);
  const lampGlow = new THREE.Mesh(
    new THREE.CircleGeometry(0.052, 24),
    new THREE.MeshBasicMaterial({ color: '#ffebb3' })
  );
  lampGlow.rotation.y = Math.PI / 2;
  lampGlow.position.set(0.061, S5_AXIS_Y - 0.792, 0);
  const lampKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 16), s5MatBrass);
  lampKnob.rotation.x = Math.PI / 2;
  lampKnob.position.set(0, S5_AXIS_Y - 0.792, 0.062);
  s5LampGrp.add(lampFoot, lampStem, lampBarrel, lampRing, lampGlow, lampKnob);
  s5BenchGroup.add(s5LampGrp);

  // 3. 精工黄铜卡座 3D 试戴镜片侧剖面（高透光学水晶玻璃 + 车床旋压铜座 + 滚花锁紧旋钮 + 上下黄铜弧形镜爪！）
  function makeProfileLensMesh(kind, tintHex) {
    const sh = new THREE.Shape();
    const H = 0.098;
    if (kind === 'concave') {
      sh.moveTo(-0.022, -H);
      sh.lineTo(0.022, -H);
      sh.quadraticCurveTo(0.004, 0, 0.022, H);
      sh.lineTo(-0.022, H);
      sh.quadraticCurveTo(-0.004, 0, -0.022, -H);
    } else if (kind === 'convex') {
      sh.moveTo(0, -H);
      sh.quadraticCurveTo(0.036, 0, 0, H);
      sh.quadraticCurveTo(-0.036, 0, 0, -H);
    } else {
      sh.moveTo(-0.009, -H);
      sh.lineTo(0.009, -H);
      sh.lineTo(0.009, H);
      sh.lineTo(-0.009, H);
      sh.closePath();
    }
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: 0.078, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 3
    });
    geo.translate(0, 0, -0.039);
    const mat = new THREE.MeshStandardMaterial({
      color: tintHex, transparent: true, opacity: 0.56, roughness: 0.06, metalness: 0.14, envMapIntensity: 1.95
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(S5_TRIAL_X, S5_AXIS_Y, S5_BENCH_Z);
    // 上下精致黄铜镜片夹爪 + 车床阶梯底座 + 滑轨鞍座 + 滚花锁紧螺母
    const jawBot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.014, 0.088), s5MatBrass);
    jawBot.position.set(0, -H - 0.005, 0);
    const jawTop = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.010, 0.086), s5MatBrass);
    jawTop.position.set(0, H + 0.004, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.014, 0.056, 16), s5MatBrass);
    stem.position.set(0, -H - 0.038, 0);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.024, 0.014, 18), s5MatDarkBrass);
    collar.position.set(0, -H - 0.062, 0);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.020, 0.112), s5MatDarkBrass);
    saddle.position.set(0, -H - 0.072, 0);
    const thumbScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.018, 14), s5MatBrass);
    thumbScrew.rotation.x = Math.PI / 2;
    thumbScrew.position.set(0, -H - 0.070, 0.064);
    m.add(jawBot, jawTop, stem, collar, saddle, thumbScrew);
    return m;
  }

  const s5ProfileLenses = {
    concave: makeProfileLensMesh('concave', '#cce6ff'),
    flat:    makeProfileLensMesh('flat',    '#edf6ff'),
    convex:  makeProfileLensMesh('convex',  '#fff2cf')
  };
  s5BenchGroup.add(s5ProfileLenses.concave, s5ProfileLenses.flat, s5ProfileLenses.convex);

  // 4. 眼球晶状体（带精细黄铜虹膜环）
  const s5CorneaMesh = makeProfileLensMesh('convex', '#d8f1ff');
  s5CorneaMesh.position.set(S5_CORNEA_X, S5_AXIS_Y, S5_BENCH_Z);
  s5CorneaMesh.scale.set(0.82, 0.84, 0.85);
  s5BenchGroup.add(s5CorneaMesh);

  // 5. 博物馆级黄铜子午环剖面眼球仪（外层象牙釉 + 内层暗绒反衬光路 + 精工黄铜赤道剖面框 + 阶梯铜底座！）
  const s5EyeChamber = new THREE.Group();
  s5EyeChamber.position.set(2.40, S5_AXIS_Y, S5_BENCH_Z);
  const s5EyeballShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.185, 32, 22, Math.PI, Math.PI),
    new THREE.MeshStandardMaterial({
      color: '#ebe0cc', roughness: 0.34, metalness: 0.08, envMapIntensity: 0.95, side: THREE.FrontSide
    })
  );
  const s5EyeballInner = new THREE.Mesh(
    new THREE.SphereGeometry(0.181, 32, 22, Math.PI, Math.PI),
    s5MatVelvet
  );
  // 剖面开口处一圈精致拉丝黄铜子午环 + 底座支架
  const s5MeridianRing = new THREE.Mesh(new THREE.TorusGeometry(0.184, 0.0085, 14, 42), s5MatBrass);
  const s5EyeCradle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.042, 0.030, 20), s5MatBrass);
  s5EyeCradle.position.set(0, -0.175, 0);
  const s5EyeSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.020, 0.12), s5MatDarkBrass);
  s5EyeSaddle.position.set(0, -0.182, 0);
  s5EyeChamber.add(s5EyeballShell, s5EyeballInner, s5MeridianRing, s5EyeCradle, s5EyeSaddle);
  s5BenchGroup.add(s5EyeChamber);

  // 弯曲弧形发光视网膜屏（贴合眼球后壁弧度 + 上下黄铜铆钉扣，对焦 100% 时化作翠绿金芒！）
  const s5RetinaMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24', emissive: '#f59e0b', emissiveIntensity: 0.55, roughness: 0.28, metalness: 0.18, side: THREE.DoubleSide
  });
  const s5RetinaMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.172, 0.172, 0.072, 24, 1, true, Math.PI * 0.22, Math.PI * 0.56),
    s5RetinaMat
  );
  s5RetinaMesh.rotation.x = Math.PI / 2;
  s5RetinaMesh.position.set(2.405, S5_AXIS_Y, S5_BENCH_Z);
  s5BenchGroup.add(s5RetinaMesh);

  // 5 道柔光体积黄金成像光路（菲涅耳体积着色器，彻底告别死板塑料黄橙色粗棍！）
  const s5Rays = S5_RAY_DYS.map(function () {
    const r = {
      seg1: makeBeam(0.006, '#ffe994', 0.72),
      seg2: makeBeam(0.006, '#ffd260', 0.76),
      seg3: makeBeam(0.006, '#ff9d3b', 0.82)
    };
    s5BenchGroup.add(r.seg1, r.seg2, r.seg3);
    return r;
  });
  const s5FocusDot = new THREE.Group();
  const s5FocusCoreMat = new THREE.MeshBasicMaterial({ color: '#ff5233' });
  const s5FocusCore = new THREE.Mesh(new THREE.SphereGeometry(0.013, 16, 12), s5FocusCoreMat);
  const s5FocusHaloMat = new THREE.SpriteMaterial({
    map: softSpotTex, color: '#ff6b4a', transparent: true, opacity: 0.92,
    depthWrite: false, blending: THREE.AdditiveBlending
  });
  const s5FocusHalo = new THREE.Sprite(s5FocusHaloMat);
  s5FocusHalo.scale.set(0.095, 0.095, 1);
  s5FocusDot.add(s5FocusCore, s5FocusHalo);
  s5BenchGroup.add(s5FocusDot);

  // 第 6 关：5 道拐角盲区视线光束 + 3 个盲区目标发现光环 + 实时反射 RenderTarget
  const s6SightIn = makeBeam(0.026, '#38bdf8', 0.45, false);
  const s6SightFans = [0, 1, 2, 3, 4].map(function () {
    const b = makeBeam(0.024, '#22c55e', 0.40, false);
    scene.add(b);
    return b;
  });
  scene.add(s6SightIn);

  const s6TargetRings = [0, 1, 2].map(function () {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.38, 0.48, 32),
      new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    scene.add(m);
    return m;
  });

  // 实时反射镜面渲染目标（让玩家在 3D 路镜里亲眼看到平面镜窄视野 vs 凸面镜广角视野！）
  const s6MirrorRT = new THREE.WebGLRenderTarget(256, 256, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter
  });
  s6MirrorRT.texture.colorSpace = THREE.SRGBColorSpace;
  s6MirrorRT.texture.wrapS = THREE.RepeatWrapping;
  s6MirrorRT.texture.repeat.x = -1; // 真实左右镜像翻转！
  s6MirrorRT.texture.offset.x = 1;
  const s6MirrorCam = new THREE.PerspectiveCamera(26, 1.32, 0.25, 16);

  const s6FlatScreenMat = new THREE.MeshBasicMaterial({ map: s6MirrorRT.texture });
  const s6FlatScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.58), s6FlatScreenMat);
  const s6ConvScreenMat = new THREE.MeshBasicMaterial({ map: s6MirrorRT.texture });
  const s6ConvScreen = new THREE.Mesh(new THREE.CircleGeometry(0.44, 36), s6ConvScreenMat);

  // 第 6 关外围暖阳草地托底（高角俯瞰整个 L 型小院时四周全是温暖阳光绿地，绝无虚空穿帮！）
  const s6OuterLawn = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 44),
    new THREE.MeshStandardMaterial({ color: '#9be7a8', roughness: 0.92 })
  );
  s6OuterLawn.rotation.x = -Math.PI / 2;
  s6OuterLawn.position.set(0.5, -0.14, -0.5);
  s6OuterLawn.receiveShadow = true;
  s6OuterLawn.visible = false;
  scene.add(s6OuterLawn);

  // 通用柔光粒子池（第1关金星、第2关壶嘴柔雾蒸汽、第3关焦糖热气、第4关水花气泡、第6关星光）
  const fxGroup = new THREE.Group();
  const fxParticles = [];
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: softSpotTex, color: '#ffffff', transparent: true, opacity: 0.72, depthWrite: false
      })
    );
    p.scale.setScalar(0.08);
    p.visible = false;
    fxGroup.add(p);
    fxParticles.push({ mesh: p, phase: i * 0.48 });
  }
  scene.add(fxGroup);

  // 强化 3D 立体感的手持验光镜片组（用真实双面凸起/深挖凹陷 LatheGeometry 玻璃体 + 边缘高光厚环 + 切镜 3D 侧转展示！）
  function buildSculpted3DLens(kind) {
    const grp = new THREE.Group();
    const R = 0.145;
    // 黄铜外框与木柄
    const rimDepth = kind === 'concave' ? 0.062 : (kind === 'convex' ? 0.018 : 0.022);
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(R + 0.014, R + 0.014, rimDepth, 40, 1, true),
      new THREE.MeshStandardMaterial({ color: '#e0ac4c', metalness: 0.90, roughness: 0.22, side: THREE.DoubleSide })
    );
    rim.rotation.x = Math.PI / 2;
    grp.add(rim);

    const ringFront = new THREE.Mesh(
      new THREE.TorusGeometry(R + 0.008, 0.011, 14, 40),
      new THREE.MeshStandardMaterial({ color: '#f5c76b', metalness: 0.92, roughness: 0.20 })
    );
    ringFront.position.z = rimDepth * 0.45;
    const ringBack = ringFront.clone();
    ringBack.position.z = -rimDepth * 0.45;
    grp.add(ringFront, ringBack);

    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.015, 0.18, 16),
      new THREE.MeshStandardMaterial({ color: '#7a4d2c', roughness: 0.45 })
    );
    handle.position.set(0.16, -0.15, 0);
    handle.rotation.z = 0.72;
    grp.add(handle);

    // 真实旋转曲面镜片玻璃体（LatheGeometry 绕 Y 轴旋转后转至 Z 轴，曲率对比高达 7 倍，3D 立体感拉满！）
    const pts = [];
    const steps = 16;
    const cThick = kind === 'convex' ? 0.076 : (kind === 'concave' ? 0.008 : 0.014);
    const eThick = kind === 'concave' ? 0.058 : (kind === 'convex' ? 0.010 : 0.014);
    function halfZ(rn) { return 0.5 * (cThick * (1 - rn * rn) + eThick * rn * rn); }
    for (let i = 0; i <= steps; i++) {
      const rn = i / steps;
      pts.push(new THREE.Vector2(Math.max(0.0005, rn * R), halfZ(rn)));
    }
    for (let i = steps; i >= 0; i--) {
      const rn = i / steps;
      pts.push(new THREE.Vector2(Math.max(0.0005, rn * R), -halfZ(rn)));
    }
    const glassGeo = new THREE.LatheGeometry(pts, 40);
    glassGeo.rotateX(Math.PI / 2);
    const glassCol = kind === 'concave' ? '#c4b5fd' : (kind === 'convex' ? '#7dd3fc' : '#e2e8f0');
    const glassMat = new THREE.MeshStandardMaterial({
      color: glassCol,
      transparent: true,
      opacity: kind === 'flat' ? 0.24 : 0.40,
      roughness: 0.05,
      metalness: 0.14,
      envMapIntensity: 1.85,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    grp.add(glassMesh);

    // 镜面曲率高光等高环（让正面看也能立刻感知中间鼓出 vs 四周加厚凹陷！）
    if (kind === 'concave') {
      // 凹透镜：外缘一圈明显的厚玻璃亮白折射圈
      const thickRimRing = new THREE.Mesh(
        new THREE.RingGeometry(R * 0.78, R * 0.98, 40),
        new THREE.MeshBasicMaterial({ color: '#ddd6fe', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
      );
      thickRimRing.position.z = eThick * 0.48;
      grp.add(thickRimRing);
    } else if (kind === 'convex') {
      // 凸透镜：中心饱满鼓起的柔亮弧形高光点
      const domeGlint = new THREE.Mesh(
        new THREE.CircleGeometry(R * 0.36, 28),
        new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
      );
      domeGlint.position.set(-0.03, 0.035, cThick * 0.46);
      grp.add(domeGlint);
    }

    grp.visible = false;
    scene.add(grp);
    return grp;
  }

  const s5HandLenses = {
    concave: buildSculpted3DLens('concave'),
    flat: buildSculpted3DLens('flat'),
    convex: buildSculpted3DLens('convex')
  };
  let s5LensTiltAnim = 0; // 切换镜片时触发 0.7s 侧转展示，让人亲眼看清厚边凹陷 vs 饱满凸起！

  // 5. 全部 8 关配置与物理参数（1–5 光学区 + 7–8 南墙电磁/声学奇物长台永久共存于同一大客厅！）
  const ROOM_PANORAMA_EYE = new THREE.Vector3(0.0, 3.06, 2.62);
  const ROOM_PANORAMA_LOOK = new THREE.Vector3(0.0, 0.86, -0.75);
  const ROOM_PANORAMA_SOUTH_EYE = new THREE.Vector3(0.45, 3.04, -2.35);
  const ROOM_PANORAMA_SOUTH_LOOK = new THREE.Vector3(0.45, 0.96, 1.85);

  const STAGE_META = {
    1: {
      sub: '第 1 关 · 叫醒瞌睡橘猫（单面镜暖阳：最高约 39°C）',
      goalTemp: 38,
      status: '拖镜子或拉滑杆照暖橘猫 · 空白处拖拽可环顾',
      winTitle: '暖阳入怀！小橘猫晒到暖洋洋的 38°C 阳光',
      why: '<b>为什么只有 38°C 左右：</b>普通平面镜只给阳光拐弯、<b>不聚光</b>，还损耗约 10% 反射能量，所以照在身上就跟直接晒太阳一样暖和（35–42°C），绝不会烫伤小猫！',
      use: '<b>现实里怎么用：</b>家里北向房间借光、调汽车后视镜都靠平面镜“入射角 = 反射角”；想把温度升更高，去下一关试试多面镜子叠光吧！',
      fpEye: new THREE.Vector3(-1.88, 2.34, 2.58),
      fpYaw: -0.74, fpPitch: -0.50,
      stageEye: new THREE.Vector3(0.45, 4.45, 1.35),
      stageLook: new THREE.Vector3(0.45, 0.85, 0.65),
      stageFov: 54, stageHideCeiling: true,
      topEye: ROOM_PANORAMA_EYE,
      topLook: ROOM_PANORAMA_LOOK,
      fov: 54, topFov: 78
    },
    2: {
      sub: '第 2 关 · 三镜叠光烧开茶壶（1镜44°C → 2镜76°C → 3镜100°C沸腾！）',
      goalTemp: 100,
      status: '1 面镜子烧不开水！点击 1/2/3 号镜分别转动，把 3 道阳光叠到红铜茶壶上冲破 100°C',
      winTitle: '茶沸生烟！3 倍阳光叠光冲破 100°C 沸腾',
      why: '<b>为什么 1 镜停在 44°C、3 镜就能冲上 100°C：</b>每增加 1 面平面镜对准同一点，单位面积接受到的太阳辐射功率就叠加 1 倍！散热追不上吸热，水温便一路冲破沸点！',
      use: '<b>现实里的超级工程：</b>我国<b>甘肃敦煌超级镜子发电站</b>就是用 1.2 万面普通平面镜同时对准中央高塔叠光，把塔顶熔盐加热到 <b>565°C</b> 来日夜发电！',
      fpEye: new THREE.Vector3(-0.26, 2.30, 1.62),
      fpYaw: -0.04, fpPitch: -0.54,
      stageEye: new THREE.Vector3(-0.35, 4.25, -0.75),
      stageLook: new THREE.Vector3(-0.35, 0.75, -1.35),
      stageFov: 52, stageHideCeiling: true,
      topEye: ROOM_PANORAMA_EYE,
      topLook: ROOM_PANORAMA_LOOK,
      fov: 54, topFov: 78
    },
    3: {
      sub: '第 3 关 · 放大镜聚光烤棉花糖（离焦仅 45°C → 焦距点瞬间飙破 240°C！）',
      goalTemp: 240,
      status: '按住窗边手工桌上的放大镜（或拉滑杆）左右移动，把 5 道光聚成一点飙破 240°C',
      winTitle: '金黄焦糖！放大镜焦点瞬间突破 240°C',
      why: '<b>为什么同样是阳光，聚成一点就能飙到 260°C+：</b>双凸透镜把一整片阳光的能量压缩进极小焦斑，单位面积能量密度暴增数百上千倍；稍微离焦光斑散开，温度立刻跌回 45°C！',
      use: '<b>现实里的保命避坑：</b>夏天烈日下，<b>千万别把透明矿泉水瓶、老花镜、水晶球留在汽车中控台或窗台</b>——一旦焦距正好落在座椅上，几分钟就会飙破 250°C 引燃！',
      fpEye: new THREE.Vector3(-2.26, 1.96, 2.66),
      fpYaw: 0.12, fpPitch: -0.58,
      stageEye: new THREE.Vector3(-2.42, 1.14, 2.72),
      stageLook: new THREE.Vector3(-2.42, 1.10, 1.75),
      stageFov: 56, stageHideCeiling: false,
      topEye: ROOM_PANORAMA_EYE,
      topLook: ROOM_PANORAMA_LOOK,
      fov: 54, topFov: 78
    },
    4: {
      sub: '第 4 关 · 玻璃鱼缸捞金鱼（光的折射 · 水折射率 n = 1.333）',
      status: '拖动滑杆调好红色瞄准圈的下网深度，再点【下网一捞！】把鱼缸里的小金鱼稳稳捞起',
      winTitle: '稳稳入网！你识破了水面折射的“变浅错觉”',
      why: '<b>为什么鱼看起来比实际更浅：</b>水里的光斜着穿出水面进入空气时，会偏离法线发生<b>折射（斯涅尔定律 n₁sinθ₁ = n₂sinθ₂，水 n ≈ 1.333）</b>。大脑习惯按直线往回推，所以看到的是抬高约 1/3 的“虚像”，真鱼其实藏在更深处！',
      use: '<b>现实里的防溺水常识：</b>清澈见底的溪水、泳池、海滩，<b>实际水深永远比你肉眼看起来深约 1/3</b>！所以野游下水千万别凭眼看觉得浅就贸然踩下去！',
      fpEye: new THREE.Vector3(-2.55, 2.04, -0.82),
      fpYaw: 0.04, fpPitch: -0.54,
      stageEye: new THREE.Vector3(-2.55, 1.08, -1.02),
      stageLook: new THREE.Vector3(-2.55, 1.05, -2.35),
      stageFov: 44, stageHideCeiling: false,
      topEye: ROOM_PANORAMA_EYE,
      topLook: ROOM_PANORAMA_LOOK,
      fov: 48, topFov: 78
    },
    5: {
      sub: '第 5 关 · 找回高清世界（仅镜片内变清晰，镜外保持模糊；点【本关全局】看 3D 眼球光路！）',
      status: '第 1 位【小明 · 近视眼】：透过手中镜片看远处视力墙——只有镜片里面会变清，镜外保持模糊',
      winTitle: '明眸如新！近视凹 )(、老花凸 () 一眼记牢',
      why: '<b>为什么只有镜片里面变清晰、镜外依然模糊：</b>手持单片镜只改变穿过镜片的那束光线！近视眼戴“中间薄、边缘厚”的<b>凹透镜 )(</b>把焦点推回视网膜；老花眼戴“中间鼓、边缘薄”的<b>凸透镜 ()</b>把焦点拉回视网膜！（点顶栏【本关全局】可平视看清桌上 3D 眼球完整光路！）',
      use: '<b>现实里一摸就懂：</b>以后拿起身边的眼镜，手指轻捏镜片：<b>边缘比中间厚、看字略微缩小的是近视镜（凹透镜）；中间鼓出、看字明显放大的是老花镜（凸透镜）</b>！',
      fpEye: new THREE.Vector3(2.35, 1.50, -0.58),
      fpYaw: 0.0, fpPitch: -0.05,
      stageEye: new THREE.Vector3(2.08, 1.03, -1.26),
      stageLook: new THREE.Vector3(2.08, 1.00, -2.26),
      stageFov: 40, stageHideCeiling: false,
      topEye: ROOM_PANORAMA_EYE,
      topLook: ROOM_PANORAMA_LOOK,
      fov: 54, topFov: 78
    },
    6: {
      sub: '第 6 关 · 拐角盲区大救援（户外阳光小区 · 普通平面镜 vs 橙色凸面镜）',
      status: '前方转角墙挡住了右侧小巷！先转普通平面镜试试能看到几个目标，再换【橙色凸面镜】对比',
      winTitle: '视野全开！3/3 盲区目标一眼尽收眼底',
      why: '<b>为什么普通平面镜最多只能看 2 个，凸面镜却能 3 个全看见：</b>平面镜表面平直、各处法线平行，视野张角很窄（约 21°）；而<b>凸面镜向外鼓起</b>，不同位置的法线像扇子一样朝四面张开，把宽达 76°+ 的盲区景象一次性缩进镜子里！',
      use: '<b>现实里的保命设计：</b>地库坡道、小区窄巷的橙色圆镜、以及汽车右侧后视镜全都是<b>凸面镜</b>！记住它的副作用：画面会略微缩小，所以<b>镜子里看着还挺远的车，其实比你感觉的更近</b>！',
      fpEye: new THREE.Vector3(-1.20, 1.52, 2.95),
      fpYaw: 0.20, fpPitch: 0.02,
      stageEye: new THREE.Vector3(0.25, 8.80, 0.30),
      stageLook: new THREE.Vector3(0.25, 0.40, -0.45),
      stageFov: 56, stageHideCeiling: false,
      topEye: new THREE.Vector3(-0.45, 7.60, 3.25),
      topLook: new THREE.Vector3(0.45, 0.35, -0.75),
      fov: 52, topFov: 64
    },
    7: {
      sub: '第 7 关 · 隔空来电（电磁学 · 铜管涡流缓降 + 法拉第电磁感应 |ε|=N|dΦ/dt|）',
      status: '可切【① 铜管慢落】看强磁铁缓降，或选 300 匝线圈来回推拉强磁铁让电压飙破 6.0V 点亮爱迪生灯',
      winTitle: '钨丝流金！你亲手点亮了法拉第交流发电机',
      why: '<b>为什么磁铁停在线圈里电压=0、一动就发交流电：</b>根据<b>法拉第电磁感应定律 |ε| = N·|dΦ/dt|</b>，只有当穿过线圈的磁通量<b>发生变化</b>时才会产生感应电动势！匝数 N 越多（300匝）、推拉切割越快，电压越高；来回推拉方向反转，指针正负摆动就是<b>交流电（AC）</b>！左侧红铜管虽不吸磁，但磁铁下落激起环形<b>涡流</b>产生向上阻力（楞次定律），让它像慢动作一样悬降！',
      use: '<b>现实里的超级科技：</b>三峡水电站与风力发电机就是靠转动磁铁切割巨型线圈发电；高铁与过山车的<b>无接触涡流刹车</b>（没刹车片磨损）靠的就是红铜管同款楞次定律；手机无线充电与电磁炉也全靠电磁感应！',
      fpEye: new THREE.Vector3(-0.13, 1.74, 0.94),
      fpYaw: Math.PI, fpPitch: -0.44,
      stageEye: new THREE.Vector3(-0.13, 1.06, 1.12),
      stageLook: new THREE.Vector3(-0.13, 1.04, 2.38),
      stageFov: 44, stageHideCeiling: false,
      topEye: ROOM_PANORAMA_SOUTH_EYE,
      topLook: ROOM_PANORAMA_SOUTH_LOOK,
      fov: 50, topFov: 76
    },
    8: {
      sub: '第 8 关 · 震碎高脚杯（声学共振 · 克拉尼驻波沙画 + 受迫共振峰）',
      status: '慢慢滑动下方【调节声频】扫频，观察右侧沙盘花纹与高脚杯口抖动，命中固有频率震碎水晶杯',
      winTitle: '声震玉碎！精准共振震碎水晶高脚杯',
      why: '<b>为什么大声乱叫震不碎，对准单一频率却能震碎：</b>每个物体都有自己的<b>固有频率 f₀</b>（空杯 587Hz，加半杯水增大质量 m 后 f₀ = (1/2π)√(k/m) 降到 440Hz）。当外界声波频率恰好等于 f₀ 时发生<b>共振</b>，每一次振动都顺着节拍叠加能量，振幅瞬间飙升数十倍突破玻璃极限！右侧沙盘的几何图案就是金属板上的<b>克拉尼驻波节线</b>。',
      use: '<b>现实里的生死与前沿应用：</b>军队过桥要“便步走”防共振垮桥（1940年塔科马大桥就是被风振垮的）；台北 101 大楼顶层挂着 660 吨大钢球就是为了抵消台风共振；医院<b>核磁共振（MRI）</b>和微波炉加热水分子用的都是精准共振原理！',
      fpEye: new THREE.Vector3(1.03, 1.74, 0.98),
      fpYaw: Math.PI, fpPitch: -0.44,
      stageEye: new THREE.Vector3(1.03, 1.04, 1.14),
      stageLook: new THREE.Vector3(1.03, 1.01, 2.38),
      stageFov: 42, stageHideCeiling: false,
      topEye: ROOM_PANORAMA_SOUTH_EYE,
      topLook: ROOM_PANORAMA_SOUTH_LOOK,
      fov: 48, topFov: 76
    }
  };

  // 第 1–4 关扩建大客厅五大独立功能区精确坐标（互不重叠，全屋全景一览无余！）
  const S1_MIRROR_CENTER = new THREE.Vector3(-1.55, 1.18, 0.35);
  const S1_CAT_CENTER = new THREE.Vector3(2.75, 0.72, 1.15);
  const S1_SUN = (function () {
    const lOut = Math.hypot(S1_CAT_CENTER.x - S1_MIRROR_CENTER.x, S1_CAT_CENTER.z - S1_MIRROR_CENTER.z);
    const slope = (S1_CAT_CENTER.y - S1_MIRROR_CENTER.y) / lOut;
    const sunX = -3.85, sunZ = 1.75;
    const lIn = Math.hypot(sunX - S1_MIRROR_CENTER.x, sunZ - S1_MIRROR_CENTER.z);
    return new THREE.Vector3(sunX, S1_MIRROR_CENTER.y - lIn * slope, sunZ);
  })();

  const S2_KETTLE_POS = new THREE.Vector3(0.35, 0.0, -0.55);
  const S2_KETTLE_TARGET = new THREE.Vector3(0.35, 0.58, -0.55);
  const S2_MIRROR_XS = [-0.95, -0.35, 0.25];
  const S2_MIRROR_Z = -2.35;
  const S2_MIRROR_CY = 1.06;

  function makeCalibratedSunForMirror(mx, mz, my, target) {
    const lOut = Math.hypot(target.x - mx, target.z - mz);
    const slope = (target.y - my) / Math.max(0.2, lOut);
    const sunX = -3.85;
    const sunZ = -0.25;
    const lIn = Math.hypot(sunX - mx, sunZ - mz);
    return new THREE.Vector3(sunX, my - lIn * slope, sunZ);
  }
  const S2_SUNS = S2_MIRROR_XS.map(function (mx) {
    return makeCalibratedSunForMirror(mx, S2_MIRROR_Z, S2_MIRROR_CY, S2_KETTLE_TARGET);
  });

  const S3_DESK_Y = 0.76;
  const S3_AXIS_Y = 1.12;
  const S3_AXIS_Z = 1.75;
  const S3_MALLOW_X = -1.90;
  const S3_FOCAL = 0.44;
  const S3_LENS_MIN_X = -3.02;
  const S3_LENS_MAX_X = -2.08;
  const S3_RAY_OFFSETS = [[0, 0], [0, 0.058], [0, -0.058], [0.058, 0], [-0.058, 0]];

  // 第 4 关西北鱼缸区斯涅尔折射精确坐标 (n_water = 1.333)
  const S4_AQ_POS = new THREE.Vector3(-2.65, 0.76, -2.35);
  const S4_WATER_Y = 1.18;
  const S4_REAL_DEPTH = 0.29;
  const S4_REAL_FISH_X = -2.26;
  const S4_REAL_FISH_Z = -2.35;
  const S4_EYE_REF = new THREE.Vector3(-2.92, 1.56, -2.35);
  const S4_N_WATER = 1.333;

  function solveSnellRefraction(eyeX, eyeY, fishX, fishY, waterY, nWater) {
    let lo = Math.min(eyeX, fishX);
    let hi = Math.max(eyeX, fishX);
    for (let i = 0; i < 42; i++) {
      const mid = (lo + hi) * 0.5;
      const sin1 = (mid - eyeX) / Math.hypot(mid - eyeX, eyeY - waterY);
      const sin2 = (fishX - mid) / Math.hypot(fishX - mid, waterY - fishY);
      if (sin1 - nWater * sin2 < 0) lo = mid; else hi = mid;
    }
    const surfX = (lo + hi) * 0.5;
    // 用空气直线延伸至真鱼正上方求视觉虚像深度（准确反映人眼直视错觉抬高！）
    const slopeAir = (waterY - eyeY) / Math.max(1e-4, surfX - eyeX);
    const appY = waterY + slopeAir * (fishX - surfX);
    const appDepth = waterY - appY;
    return {
      surfX: surfX,
      appX: fishX,
      appY: appY,
      appDepth: appDepth
    };
  }
  const S4_SNELL = solveSnellRefraction(
    S4_EYE_REF.x, S4_EYE_REF.y,
    S4_REAL_FISH_X, S4_WATER_Y - S4_REAL_DEPTH,
    S4_WATER_Y, S4_N_WATER
  );
  const S4_NET_REST = new THREE.Vector3(-2.86, 1.36, -2.35);

  // 第 6 关拐角精确坐标
  const S6_MIRROR_POS = new THREE.Vector3(-2.15, 1.78, -2.15);
  const S6_TARGETS_POS = [
    new THREE.Vector3(2.40, 0.0, -2.25), // 0: 小黄鸭 (91.3°)
    new THREE.Vector3(2.20, 0.0, -1.05), // 1: 小红滑板车 (75.8°)
    new THREE.Vector3(1.45, 0.0, -0.05)  // 2: 橙白路锥 (59.7°)
  ];
  const S6_TARGET_NAMES = ['小黄鸭', '滑板车', '安全锥'];
  const S6_EYE_POS = new THREE.Vector3(-1.20, 1.52, 2.95);

  // 6. 运行时对象与状态
  let currentStage = 1;
  let clearedStages = new Set();
  let roomRoot = null;
  let roomMirrorMain = null;
  let catRoot = null;
  let catBaseY = 0.54;
  let deskPropsDecor = [];
  let s2Mirrors = [];
  let s2Angles = [-34, -28, -36];
  let s2ActiveIdx = 0;
  let s2HitFlags = [false, false, false];
  let kettleRoot = null;
  let kettleBodyObj = null;
  let magnifierRoot = null;
  let mallowRoot = null;
  let mallowPuffMats = [];

  // 第 4–6 关 3D 对象引用
  let s4AqRoot = null;
  let s4WeedBlades = [];
  let s4RealFish = null;
  let s4AppFish = null;
  let s4RealFishMats = [];
  let s4NetRoot = null;
  let s4AimDepth = 0.17; // 初始 17cm（接近虚像深度，引导玩家第一次直观体验折射错觉！）
  let s4HasMissed = false;
  let s4Caught = false;
  let s4CastPhase = 0;   // 0=待命, >0 正在下网动画
  let s4CastActive = false;
  let s4CastTargetY = 1.0;
  let s4SplashTimer = 0;

  let s5BoardRoot = null;
  let s5BookRoot = null;
  let s5BookPageOverlay = null;
  let s5Lenses = { concave: null, flat: null, convex: null };
  let s5Patient = 0;         // 0=小明(近视), 1=爷爷(老花)
  let s5Patient0Done = false;
  let s5LensType = 'flat';   // 'concave' | 'flat' | 'convex'
  let s5Power = 200;         // 100..400 度
  let s5Clarity = 0;

  let s6CornerRoot = null;
  let s6FlatMirror = null;
  let s6ConvexMirror = null;
  let s6Targets = [null, null, null];
  let s6MirrorType = 'flat'; // 'flat' | 'convex'
  let s6Angle = 36;          // 镜面朝向角（deg，约 43° 正对小巷中心）
  let s6Spotted = [false, false, false];

  let occluders = [];
  let kettleOccluders = [];
  let ceilingMeshes = [];
  let mirrorClickMeshes = [];

  // 镜面支持全 360° 无死角连续旋转（背面自动物理遮光绝不穿帮！）
  const S1_MIN_DEG = -180, S1_MAX_DEG = 180;
  const S2_MIN_DEG = -180, S2_MAX_DEG = 180;
  const S6_MIN_DEG = -10,  S6_MAX_DEG = 95;

  let showTheory = true;
  let viewMode = 'fp'; // 'fp' (自由第一视角) | 'stage' (本关 2D 感全局/剖面) | 'pano' (全屋全景)
  let fpYaw = -0.78;
  let fpPitch = -0.22;
  // 自由第一人称漫步坐标（不再钉死在一个点！支持 WASD/方向键/滚轮自由走动 + 360° 环顾）
  const freeFpPos = new THREE.Vector3(-2.05, 1.66, 2.52);
  const moveKeys = { w: false, a: false, s: false, d: false };

  let s1Angle = -38;
  let s1SmoothAngle = -38;
  let s1Hit = false;
  let s2SmoothAngles = [-46, -54, -62];
  let s3LensX = -2.92;
  let s3FocusQuality = 0;
  let s3IsFocused = false;
  let s6SmoothAngle = 24;

  let curTemp = 22.0;
  let won = false;
  let lastBeepCount = 0;

  // 挂载南墙 2.42m 写实物理实验长台（第 7 电磁 / 第 8 声学永久共存于大客厅南墙！）
  const southBench = window.PhysicsExtra
    ? window.PhysicsExtra.createSouthPhysicsBench(scene, PBR, Audio, function (stNum) {
        if (currentStage === stNum && !won) triggerWin();
      }, function (stNum, extSt) {
        if (currentStage === stNum) renderTelemetryUI(extSt);
      })
    : null;
  if (southBench) {
    southBench.dragMeshes.s7Magnet.traverse(function (c) {
      if (c.isMesh) mirrorClickMeshes.push({ mesh: c, stage: 7, idx: 0 });
    });
  }

  // 7. 加载三套离线 GLB + 12 件混元 3D 3.6 封面级高精度 PBR 道具
  const loader = new GLTFLoader();
  let loadedCount = 0;
  const hunyuanScenes = {};
  const hasHunyuanPack = !!(window.HUNYUAN_PROPS_B64 && Object.keys(window.HUNYUAN_PROPS_B64).length > 0);
  const expectedLoads = hasHunyuanPack ? 4 : 3;

  function decodeB64(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function prepHunyuanMesh(rootObj, envBoost, washOpts) {
    rootObj.traverse(function (c) {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
        if (c.material) {
          c.material.envMapIntensity = envBoost || 0.95;
          if (c.name.indexOf('Mirror_Glass') >= 0) {
            c.material.metalness = 0.96;
            c.material.roughness = 0.04;
            c.material.color = new THREE.Color('#eef8ff');
            c.material.envMapIntensity = 1.9;
          } else if (c.name.indexOf('Mag_ConvexGlass') >= 0) {
            c.material.transparent = true;
            c.material.opacity = 0.34;
            c.material.roughness = 0.05;
            c.material.metalness = 0.08;
            c.material.color = new THREE.Color('#d8f1ff');
            c.material.depthWrite = false;
            c.castShadow = false;
          } else if (RIG && RIG.patchStylizedWash && !(washOpts && washOpts.skipWash)) {
            RIG.patchStylizedWash(c.material, Object.assign({ forceMatte: true, minRough: 0.62, maxRough: 0.88, key: 'd1_hy' }, washOpts || {}));
          }
        }
      }
    });
  }

  function mountHunyuanHeroProps() {
    if (!hasHunyuanPack) return;

    // 1. 第 1 关暖杏色胡桃木布艺沙发（替换旧低模 Sofa_*，并纳入光束射线检测！）
    if (hunyuanScenes.sofa && roomRoot) {
      roomRoot.traverse(function (o) {
        if (o.isMesh && o.name.indexOf('Sofa_') === 0) o.visible = false;
      });
      const sofa = hunyuanScenes.sofa;
      sofa.name = 'Hunyuan_Loft_Sofa';
      prepHunyuanMesh(sofa, 0.92);
      sofa.position.set(3.02, 0.0, 1.15);
      sofa.rotation.y = -Math.PI / 2;
      sofa.scale.set(1.16, 1.0, 1.06);
      roomRoot.add(sofa);
      sofa.traverse(function (c) { if (c.isMesh) occluders.push(c); });
    }

    // 2. 第 1 关毛绒蜷睡橘猫（严丝合缝蜷卧在布艺沙发中央坐垫上！）
    if (hunyuanScenes.cat && catRoot) {
      catRoot.children.forEach(function (ch) { ch.visible = false; });
      const cat = hunyuanScenes.cat;
      cat.name = 'Hunyuan_GingerCat';
      prepHunyuanMesh(cat, 0.88);
      cat.rotation.y = -0.35;
      cat.scale.setScalar(1.06);
      catRoot.add(cat);
      catRoot.position.set(2.86, 0.445, 1.15);
      catBaseY = 0.445;
      cat.traverse(function (c) { if (c.isMesh) occluders.push(c); });
    }

    // 3. 第 1 & 第 2 关古董旋压做旧黄铜圆镜（缩放 0.94 使镜心精准对齐 1.18m，第 2 关 3 面镜自动克隆继承！）
    if (hunyuanScenes.mirror && roomMirrorMain) {
      roomMirrorMain.children.forEach(function (ch) { ch.visible = false; });
      const mir = hunyuanScenes.mirror;
      mir.name = 'Hunyuan_BrassMirror';
      prepHunyuanMesh(mir, 1.42);
      mir.scale.setScalar(0.94);
      roomMirrorMain.add(mir);
      mirrorClickMeshes = mirrorClickMeshes.filter(function (item) { return item.stage !== 1; });
      mir.traverse(function (c) {
        if (c.isMesh) mirrorClickMeshes.push({ mesh: c, stage: 1, idx: 0 });
      });
    }

    // 4. 第 2 关手打锤纹红铜茶壶（保留下方胡桃木圆茶几，仅替换茶壶本体并更新遮挡检测！）
    if (hunyuanScenes.kettle && kettleRoot) {
      kettleRoot.children.forEach(function (ch) {
        if (ch.name.indexOf('KettleTable') < 0) ch.visible = false;
      });
      const kt = hunyuanScenes.kettle;
      kt.name = 'Hunyuan_CopperKettle';
      prepHunyuanMesh(kt, 1.45);
      kt.position.set(0, 0.418, 0);
      kt.rotation.y = 0.28;
      kt.scale.setScalar(1.12);
      kettleRoot.add(kt);
      kettleBodyObj = kt;
      kettleOccluders = [];
      kettleRoot.traverse(function (c) {
        if (c.isMesh && c.visible) kettleOccluders.push(c);
      });
    }

    // 5. 第 3 关胡桃木手柄单环黄铜双凸放大镜（精准对齐 S3_AXIS_Y=1.12m 光轴中心！）
    if (hunyuanScenes.magnifier && magnifierRoot) {
      magnifierRoot.children.forEach(function (ch) { ch.visible = false; });
      const mag = hunyuanScenes.magnifier;
      mag.name = 'Hunyuan_Magnifier';
      prepHunyuanMesh(mag, 1.25);
      mag.rotation.y = Math.PI / 2;
      mag.scale.setScalar(0.835);
      magnifierRoot.add(mag);
      mirrorClickMeshes = mirrorClickMeshes.filter(function (item) { return item.stage !== 3; });
      mag.traverse(function (c) {
        if (c.isMesh) mirrorClickMeshes.push({ mesh: c, stage: 3, idx: 0 });
      });
    }

    // 6. 第 4 关写实金鱼（同步刷新真鱼与斯涅尔折射虚像金鱼！）
    if (hunyuanScenes.goldfish && s4RealFish) {
      s4RealFish.children.forEach(function (ch) { ch.visible = false; });
      const gf = hunyuanScenes.goldfish;
      gf.name = 'Hunyuan_Goldfish';
      prepHunyuanMesh(gf, 1.25);
      gf.position.set(0, -0.062, 0);
      gf.scale.setScalar(1.06);
      s4RealFish.add(gf);
      s4RealFishMats = [];
      gf.traverse(function (c) {
        if (c.isMesh && c.material) {
          c.material = c.material.clone();
          c.material.transparent = true;
          s4RealFishMats.push(c.material);
        }
      });
      if (s4AppFish) {
        scene.remove(s4AppFish);
        s4AppFish = s4RealFish.clone(true);
        s4AppFish.name = 'Stage4_ApparentFish';
        s4AppFish.position.set(S4_SNELL.appX, S4_SNELL.appY, S4_REAL_FISH_Z);
        s4AppFish.traverse(function (c) {
          if (c.isMesh && c.material) {
            c.material = c.material.clone();
            c.material.transparent = true;
            c.material.opacity = 0.90;
          }
        });
        s4AppFish.visible = false;
        scene.add(s4AppFish);
      }
    }

    // 7. 第 5 关复古精装摊开故事书（用双拱曲面网格贴合书页弧度，彻底消除平板穿模！）
    if (hunyuanScenes.book && s5BookRoot) {
      s5BookRoot.children.forEach(function (ch) {
        if (ch !== s5BookPageOverlay) ch.visible = false;
      });
      const bk = hunyuanScenes.book;
      bk.name = 'Hunyuan_StoryBook';
      prepHunyuanMesh(bk, 0.95);
      bk.scale.setScalar(1.04);
      s5BookRoot.add(bk);
      if (s5BookPageOverlay) {
        // 构造双页自然拱起的 3D 书页曲面，完整贴覆于古董精装书页上方 4mm 处，零穿模！
        const curvedGeo = new THREE.PlaneGeometry(0.415, 0.278, 28, 4);
        const pos = curvedGeo.attributes.position;
        for (let vi = 0; vi < pos.count; vi++) {
          const lx = pos.getX(vi);
          const u = Math.min(1, Math.abs(lx) / 0.2075);
          // 中缝略低，左右书页柔和隆起，完整包住古董书最大高度 0.078m
          const archZ = 0.015 * Math.sin(u * Math.PI);
          pos.setZ(vi, archZ);
        }
        curvedGeo.computeVertexNormals();
        s5BookPageOverlay.geometry.dispose();
        s5BookPageOverlay.geometry = curvedGeo;
        s5BookPageOverlay.position.set(0, 0.080, 0.004);
        s5BookPageOverlay.scale.set(1, 1, 1);
      }
    }

    // 8. 第 6 关户外盲区写实手工小黄鸭 + 复古樱桃红滑板车
    if (hunyuanScenes.duck && s6Targets[0]) {
      s6Targets[0].children.forEach(function (ch) { ch.visible = false; });
      const dk = hunyuanScenes.duck;
      dk.name = 'Hunyuan_Duck';
      prepHunyuanMesh(dk, 1.05);
      dk.scale.setScalar(1.06);
      s6Targets[0].add(dk);
    }
    if (hunyuanScenes.scooter && s6Targets[1]) {
      s6Targets[1].children.forEach(function (ch) { ch.visible = false; });
      const sc = hunyuanScenes.scooter;
      sc.name = 'Hunyuan_Scooter';
      prepHunyuanMesh(sc, 1.25);
      s6Targets[1].add(sc);
    }

    // 9. 第 7 & 第 8 关南墙奇物长台：实心黄铜灯 + 维多利亚铜线圈座 + 复古胡桃木黄铜号角音箱
    if (southBench && southBench.applyHunyuanProps) {
      southBench.applyHunyuanProps({
        lamp: hunyuanScenes.lamp,
        coil: hunyuanScenes.coil,
        speaker: hunyuanScenes.speaker
      });
    }

    // 9B. 第 3 关烤棉花糖架（替换纯白大塑料球 Mallow_Puff*，保留受热烤焦变色与焦糖粒子！）
    if (hunyuanScenes.mallow && mallowRoot) {
      mallowRoot.children.forEach(function (ch) { ch.visible = false; });
      const ml = hunyuanScenes.mallow;
      ml.name = 'Hunyuan_MarshmallowStand';
      prepHunyuanMesh(ml, 0.86, { nonMetal: true, minRough: 0.78, maxRough: 0.94, key: 'd1_mallow' });
      ml.scale.setScalar(1.08);
      ml.rotation.y = -Math.PI / 2;
      mallowRoot.add(ml);
      mallowPuffMats = [];
      ml.traverse(function (c) {
        if (c.isMesh && c.material) {
          c.material = c.material.clone();
          mallowPuffMats.push(c.material);
        }
      });
    }

    // 9C. 东墙复古胡桃木精装书架（替换橙色毛坯方块 Shelf_*，100% 统一暖阳手作质感！）
    if (hunyuanScenes.bookcase && roomRoot) {
      roomRoot.traverse(function (o) {
        if (o.isMesh && o.name.indexOf('Shelf_') === 0) o.visible = false;
      });
      const bc = hunyuanScenes.bookcase;
      bc.name = 'Hunyuan_VintageBookcase';
      prepHunyuanMesh(bc, 0.78, { nonMetal: true, minRough: 0.78, maxRough: 0.92, key: 'd1_bookcase' });
      bc.position.set(3.48, 0.0, -0.75);
      bc.rotation.y = -Math.PI / 2;
      bc.scale.setScalar(0.96);
      roomRoot.add(bc);
      bc.traverse(function (c) { if (c.isMesh) occluders.push(c); });
    }

    // 9D. 北墙书桌复古实心黄铜台灯（替换旧圆锥 StudyLamp_*，彻底消灭所有简陋低模灯！）
    if (hunyuanScenes.lamp && roomRoot) {
      roomRoot.traverse(function (o) {
        if (o.isMesh && o.name.indexOf('StudyLamp_') === 0) o.visible = false;
      });
      const sl = hunyuanScenes.lamp.clone(true);
      sl.name = 'Hunyuan_StudyDeskLamp';
      prepHunyuanMesh(sl, 1.15, { forceMatte: false, minRough: 0.30, maxRough: 0.56, key: 'd1_studylamp' });
      sl.position.set(3.16, 0.773, -2.56);
      sl.rotation.y = -0.55;
      sl.scale.setScalar(0.92);
      roomRoot.add(sl);
    }

    // 10. 全面精修所有室内外剩余薄弱造景（西窗外立体梧桐树与暖云晴空 + 鱼缸摇曳水草与编织渔网 + 第 6 关欧式红陶花丛/砖石壁灯小院 + 棉花糖黄铜座！）
    if (PBR) {
      if (PBR.upgradeOutdoorWindowView) PBR.upgradeOutdoorWindowView(roomRoot);
      if (PBR.upgradeAquariumAndNet) s4WeedBlades = PBR.upgradeAquariumAndNet(s4AqRoot, s4NetRoot) || [];
      if (PBR.upgradeStage6Courtyard) PBR.upgradeStage6Courtyard(s6CornerRoot);
      if (PBR.upgradeMarshmallowAndLamp) PBR.upgradeMarshmallowAndLamp(hunyuanScenes.mallow ? null : mallowRoot, roomRoot);
    }
  }

  function finishAssetLoad() {
    loadedCount++;
    if (loadedCount < expectedLoads) return;

    mountHunyuanHeroProps();

    if (roomMirrorMain) {
      for (let i = 0; i < 3; i++) {
        const clone = roomMirrorMain.clone(true);
        clone.name = 'Stage2_Mirror_' + i;
        clone.scale.setScalar(0.72);
        clone.position.set(S2_MIRROR_XS[i], S3_DESK_Y, S2_MIRROR_Z);
        clone.visible = false;
        clone.traverse(function (o) {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
            mirrorClickMeshes.push({ mesh: o, stage: 2, idx: i });
          }
        });
        scene.add(clone);
        s2Mirrors.push(clone);
      }
    }

    // 预设书房实验台默认显示平光镜，避免开局三片剖面重叠
    s5ProfileLenses.concave.visible = false;
    s5ProfileLenses.convex.visible = false;
    s5ProfileLenses.flat.visible = true;
    s5Rays.forEach(function (r) { r.seg1.visible = r.seg2.visible = r.seg3.visible = false; });
    s5FocusDot.visible = false;

    syncViewportSize();
    loadSavedProgress();
    let initStage = 1;
    let openMapOnBoot = false;
    try {
      const h = (window.location.search || '') + ' ' + (window.location.hash || '');
      const sm = h.match(/stage=(\d+)/);
      if (sm) {
        const parsed = Number(sm[1]);
        if (parsed >= 1 && parsed <= 8) initStage = parsed;
      }
      if (h.indexOf('map=1') >= 0) openMapOnBoot = true;
      if (h.indexOf('cover=1') >= 0) {
        document.body.classList.add('cover-mode');
        showTheory = false;
        deskProtractorGroup.visible = false;
      }
    } catch (e) {}
    camera.position.copy(STAGE_META[initStage].fpEye);
    loadStage(initStage);
    camera.position.copy(freeFpPos);
    smoothLook.set(
      freeFpPos.x - Math.sin(fpYaw) * Math.cos(fpPitch) * 2.5,
      freeFpPos.y + Math.sin(fpPitch) * 2.5,
      freeFpPos.z - Math.cos(fpYaw) * Math.cos(fpPitch) * 2.5
    );
    camera.lookAt(smoothLook);
    if (openMapOnBoot && mapOverlay) {
      refreshMapUI(initStage);
      mapOverlay.classList.remove('hidden');
    }
    // 关键预热：在撤下加载遮罩前预先编译全部 WebGL 着色器 + 烘焙首帧阴影，彻底消灭“开局第一次滑动巨卡、后面才流畅”！
    renderer.shadowMap.needsUpdate = true;
    renderer.compile(scene, camera);
    renderer.render(scene, camera);
    loadingMask.classList.add('hidden');
  }

  // 分帧异步解析三套 GLB，防止主线程一次性卡死白屏！
  setTimeout(function () {
    // 加载 1：写实大客厅（挂载高清离线 PBR 橡木/胡桃木/亚麻/灰泥/拉丝金属多通道贴图！）
    loader.parse(decodeB64(window.ROOM_STAGE01_GLB_B64), '', function (gltf) {
    roomRoot = gltf.scene;
    if (PBR) PBR.applyRealisticPBR(roomRoot);
    scene.add(roomRoot);
    if (PBR && PBR.buildLoftWorkshopAtmosphere && !loftAtmosphereGroup) {
      loftAtmosphereGroup = PBR.buildLoftWorkshopAtmosphere(scene, ceilingMeshes);
    }
    roomRoot.traverse(function (obj) {
      if (obj.isMesh) {
        obj.castShadow = obj.name !== 'Outside_SkyBackdrop';
        obj.receiveShadow = true;
        if (obj.name.indexOf('Mirror_Glass') >= 0 && obj.material) {
          obj.material.metalness = 0.94;
          obj.material.roughness = 0.05;
          obj.material.color = new THREE.Color('#eaf7ff');
        }
        let p = obj;
        let isMirror = false;
        while (p) {
          if (p.name === 'Hero_RoomMirror_Root') { isMirror = true; break; }
          p = p.parent;
        }
        if (isMirror) {
          mirrorClickMeshes.push({ mesh: obj, stage: 1, idx: 0 });
        } else if (obj.name !== 'Outside_SkyBackdrop' && obj.name.indexOf('Outside_Tree') < 0) {
          occluders.push(obj);
        }
      }
      if (obj.name === 'Room_Ceiling' || obj.name.indexOf('Ceiling_Beam') >= 0) {
        ceilingMeshes.push(obj);
      }
      if (obj.name === 'Hero_RoomMirror_Root') roomMirrorMain = obj;
      if (obj.name === 'Hero_RoomCat_Root') { catRoot = obj; catBaseY = obj.position.y; }
      if (obj.name === 'Desk_Book1' || obj.name === 'Desk_Book2' || obj.name === 'Desk_Mug') {
        deskPropsDecor.push(obj);
      }
    });
    finishAssetLoad();
    });
  }, 0);

  setTimeout(function () {
    // 加载 2：第 2/3 关道具（挂载拉丝红铜/黄铜/木纹 PBR 材质！）
    loader.parse(decodeB64(window.PROPS23_GLB_B64), '', function (gltf) {
    const root = gltf.scene;
    if (PBR) PBR.applyRealisticPBR(root);
    scene.add(root);
    root.traverse(function (obj) {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.name.indexOf('Mallow_Puff') >= 0 && obj.material) {
          obj.material = obj.material.clone();
          mallowPuffMats.push(obj.material);
        }
        if (obj.name.indexOf('Mag_ConvexGlass') >= 0 && obj.material) {
          obj.material.transparent = true;
          obj.material.opacity = 0.42;
          obj.material.color = new THREE.Color('#bae6fd');
        }
      }
      if (obj.name === 'Prop_TeaKettle_Root') {
        kettleRoot = obj;
        kettleRoot.position.copy(S2_KETTLE_POS);
        kettleRoot.visible = false;
        kettleRoot.traverse(function (c) {
          if (c.isMesh) kettleOccluders.push(c);
        });
      }
      if (obj.name === 'Prop_Magnifier_Root') {
        magnifierRoot = obj;
        magnifierRoot.position.set(s3LensX, S3_DESK_Y, S3_AXIS_Z);
        magnifierRoot.visible = false;
        magnifierRoot.traverse(function (c) {
          if (c.isMesh) mirrorClickMeshes.push({ mesh: c, stage: 3, idx: 0 });
        });
      }
      if (obj.name === 'Prop_Marshmallow_Root') {
        mallowRoot = obj;
        mallowRoot.position.set(S3_MALLOW_X, S3_DESK_Y, S3_AXIS_Z);
        mallowRoot.visible = false;
      }
    });
    finishAssetLoad();
    });
  }, 20);

  setTimeout(function () {
    // 加载 3：第 4/5/6 关全套 3D 道具与封闭拐角小院
    loader.parse(decodeB64(window.PROPS46_GLB_B64), '', function (gltf) {
    const root = gltf.scene;
    if (PBR) PBR.applyRealisticPBR(root);
    scene.add(root);
    root.traverse(function (obj) {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        // 鱼缸透明玻璃与清爽透明水体调优（统一用 MeshStandardMaterial 避免昂贵 clearcoat 着色器编译卡顿！）
        if (obj.name.indexOf('Aq_Glass') >= 0 && obj.material) {
          obj.material = new THREE.MeshStandardMaterial({
            color: '#e0f4ff', transparent: true, opacity: 0.16, roughness: 0.06, metalness: 0.12, envMapIntensity: 1.6, depthWrite: false
          });
          obj.castShadow = false;
        }
        if (obj.name === 'Aq_WaterVolume' && obj.material) {
          const waterBump = PBR && PBR.getWaterRippleBump ? PBR.getWaterRippleBump() : null;
          obj.material = new THREE.MeshStandardMaterial({
            color: '#4db8e8', transparent: true, opacity: 0.24, roughness: 0.08, metalness: 0.10,
            bumpMap: waterBump, bumpScale: 0.008, envMapIntensity: 1.5, depthWrite: false
          });
          obj.castShadow = false;
        }
        if (obj.name === 'Net_Pocket' && obj.material) {
          obj.material.transparent = true;
          obj.material.opacity = 0.55;
        }
        // 视力墙清晰画布贴图
        if (obj.name === 'VisionBoard_Face') {
          obj.material = new THREE.MeshStandardMaterial({ map: s5BoardTex, roughness: 0.7 });
        }
        // 验光镜片清透通透材质
        if (obj.name.indexOf('Prop_Lens') >= 0 && obj.name.indexOf('_Glass') >= 0 && obj.material) {
          obj.material.transparent = true;
          obj.material.opacity = 0.24;
          obj.material.depthWrite = false;
          obj.castShadow = false;
        }
      }

      if (obj.name === 'Prop_Aquarium_Root') {
        s4AqRoot = obj;
        s4AqRoot.position.copy(S4_AQ_POS);
        s4AqRoot.visible = false;
      }
      if (obj.name === 'Prop_Goldfish_Root') {
        s4RealFish = obj;
        s4RealFish.position.set(S4_REAL_FISH_X, S4_WATER_Y - S4_REAL_DEPTH, S4_REAL_FISH_Z);
        s4RealFish.visible = false;
        s4RealFish.traverse(function (c) {
          if (c.isMesh && c.material) {
            c.material = c.material.clone();
            c.material.transparent = true;
            s4RealFishMats.push(c.material);
          }
        });
      }
      if (obj.name === 'Prop_FishNet_Root') {
        s4NetRoot = obj;
        s4NetRoot.position.copy(S4_NET_REST);
        s4NetRoot.visible = false;
      }
      if (obj.name === 'Prop_VisionBoard_Root') {
        s5BoardRoot = obj;
        s5BoardRoot.position.set(2.35, 1.68, -2.92);
        // 用带标准正向 UV 的 PlaneGeometry 贴在画板正面
        const boardOverlay = new THREE.Mesh(
          new THREE.PlaneGeometry(1.12, 0.66),
          new THREE.MeshBasicMaterial({ map: s5BoardTex })
        );
        boardOverlay.position.set(0, 0, 0.015);
        s5BoardRoot.add(boardOverlay);
        s5BoardRoot.visible = false;
      }
      if (obj.name === 'Prop_StoryBook_Root') {
        s5BookRoot = obj;
        s5BookRoot.position.set(3.02, 0.77, -2.18);
        s5BookRoot.rotation.set(0.48, -0.25, 0);
        // 在书页表面贴上清晰暖阳报平面
        const pageOverlay = new THREE.Mesh(
          new THREE.PlaneGeometry(0.43, 0.29),
          new THREE.MeshBasicMaterial({ map: s5BookTex })
        );
        pageOverlay.rotation.x = -Math.PI / 2;
        pageOverlay.position.set(0, 0.036, 0);
        s5BookRoot.add(pageOverlay);
        s5BookPageOverlay = pageOverlay;
        s5BookRoot.visible = false;
      }
      if (obj.name === 'Prop_LensConcave_Root') { s5Lenses.concave = obj; obj.visible = false; }
      if (obj.name === 'Prop_LensFlat_Root') { s5Lenses.flat = obj; obj.visible = false; }
      if (obj.name === 'Prop_LensConvex_Root') { s5Lenses.convex = obj; obj.visible = false; }

      if (obj.name === 'Prop_CornerStreet_Root') {
        s6CornerRoot = obj;
        // 将拐角立柱略微退至路镜背面 10cm，彻底杜绝立柱穿模遮挡镜面！
        s6CornerRoot.traverse(function (c) {
          if (c.name === 'Corner_PostPole' || c.name === 'Corner_PostBase') {
            c.position.x -= 0.09;
            c.position.z -= 0.09;
          }
        });
        obj.visible = false;
      }
      if (obj.name === 'Prop_TargetDuck_Root') {
        s6Targets[0] = obj; obj.position.copy(S6_TARGETS_POS[0]); obj.rotation.y = 0.2; obj.visible = false;
      }
      if (obj.name === 'Prop_TargetScooter_Root') {
        s6Targets[1] = obj; obj.position.copy(S6_TARGETS_POS[1]); obj.rotation.y = 0.45; obj.visible = false;
      }
      if (obj.name === 'Prop_TargetCone_Root') {
        s6Targets[2] = obj; obj.position.copy(S6_TARGETS_POS[2]); obj.visible = false;
      }
      if (obj.name === 'Prop_CornerFlatMirror_Root') {
        s6FlatMirror = obj;
        s6FlatMirror.position.copy(S6_MIRROR_POS);
        s6FlatScreen.position.set(0, 0, 0.012);
        s6FlatMirror.add(s6FlatScreen);
        s6FlatMirror.traverse(function (c) {
          if (c.isMesh) mirrorClickMeshes.push({ mesh: c, stage: 6, idx: 0 });
        });
        s6FlatMirror.visible = false;
      }
      if (obj.name === 'Prop_CornerConvexMirror_Root') {
        s6ConvexMirror = obj;
        s6ConvexMirror.position.copy(S6_MIRROR_POS);
        s6ConvScreen.position.set(0, 0, 0.068);
        s6ConvexMirror.add(s6ConvScreen);
        s6ConvexMirror.traverse(function (c) {
          if (c.isMesh) mirrorClickMeshes.push({ mesh: c, stage: 6, idx: 1 });
        });
        s6ConvexMirror.visible = false;
      }
    });

    // 克隆出第 4 关高亮虚像金鱼（浮在斯涅尔折射视觉浅层！）
    if (s4RealFish) {
      s4AppFish = s4RealFish.clone(true);
      s4AppFish.name = 'Stage4_ApparentFish';
      s4AppFish.position.set(S4_SNELL.appX, S4_SNELL.appY, S4_REAL_FISH_Z);
      s4AppFish.traverse(function (c) {
        if (c.isMesh && c.material) {
          c.material = c.material.clone();
          c.material.transparent = true;
          c.material.opacity = 0.92;
        }
      });
      s4AppFish.visible = false;
      scene.add(s4AppFish);
    }

    finishAssetLoad();
    });
  }, 40);

  if (hasHunyuanPack) {
    setTimeout(function () {
      const entries = Object.entries(window.HUNYUAN_PROPS_B64);
      let rem = entries.length;
      if (rem === 0) { finishAssetLoad(); return; }
      entries.forEach(function (kv) {
        const key = kv[0], b64 = kv[1];
        try {
          loader.parse(decodeB64(b64), '', function (gltf) {
            if (RIG && RIG.patchStylizedWash && key !== 'goldfish') {
              const isMetalProp = (key === 'kettle' || key === 'mirror' || key === 'magnifier' || key === 'coil' || key === 'lamp');
              gltf.scene.traverse(function (o) {
                if (!o.isMesh || !o.material) return;
                const mn = (o.name || '') + ' ' + (o.material.name || '');
                if (mn.indexOf('Glass') >= 0 || mn.indexOf('Lens') >= 0 || o.material.transparent) return;
                RIG.patchStylizedWash(o.material, {
                  forceMatte: !isMetalProp,
                  nonMetal: !isMetalProp,
                  minRough: isMetalProp ? 0.28 : 0.78,
                  maxRough: isMetalProp ? 0.52 : 0.92,
                  key: 'hy_' + key
                });
              });
            }
            hunyuanScenes[key] = gltf.scene;
            if (--rem === 0) finishAssetLoad();
          }, function () {
            if (--rem === 0) finishAssetLoad();
          });
        } catch (e) {
          if (--rem === 0) finishAssetLoad();
        }
      });
    }, 55);
  }

  // 8. 切换关卡（全 8 关统一调度）
  function setAllBeamsHidden() {
    [stage1Beams.inO, stage1Beams.inC, stage1Beams.outO, stage1Beams.outC, stage1Beams.spot].forEach(function (m) { m.visible = false; });
    stage2Beams.forEach(function (b) {
      b.inO.visible = b.inC.visible = b.outO.visible = b.outC.visible = b.spot.visible = false;
    });
    stage3Beams.forEach(function (b) { b.inC.visible = b.outC.visible = false; });
    stage3FocusDot.visible = false;
    [s4RayWater, s4RayAir, s4RayGhost, s4SurfNormal, s4AimRing, s4AimLine, s4RealRing].forEach(function (m) { m.visible = false; });
    s6SightIn.visible = false;
    s6SightFans.forEach(function (b) { b.visible = false; });
    s6TargetRings.forEach(function (r) { r.visible = false; });
    fxParticles.forEach(function (p) { p.mesh.visible = false; });
  }

  function setViewMode(mode, silentAudio) {
    viewMode = mode;
    btnViewFp.classList.toggle('active', mode === 'fp');
    btnViewStage.classList.toggle('active', mode === 'stage');
    btnViewPano.classList.toggle('active', mode === 'pano');
    btnViewPano.classList.toggle('hidden', currentStage === 6);
    if (viewMenuLbl) {
      const isMob = window.innerWidth <= 680;
      viewMenuLbl.textContent = isMob ? '视角' : (mode === 'fp' ? '箱庭视角' : (mode === 'stage' ? '本关全局' : '全屋全景'));
    }
    if (viewPopover) viewPopover.classList.add('hidden');

    // 仅在【本关全局】需要垂直顶视俯瞰的关卡（第 1、2 关）临时隐去天花板/横梁，其他视角保持完整封闭屋顶！
    const hideCeil = (mode === 'stage' && !!STAGE_META[currentStage].stageHideCeiling);
    ceilingMeshes.forEach(function (m) { m.visible = !hideCeil; });

    if (currentStage === 4) updateStage4Optics();
    if (currentStage === 5) updateStage5Optics();
    if (currentStage === 6) updateStage6Optics();
    if (!silentAudio && Audio) Audio.playPop(mode === 'fp' ? 420 : (mode === 'stage' ? 520 : 580));
  }

  function loadStage(st) {
    const prevWasOutdoor = (currentStage === 6);
    if (Audio && Audio.stopResonanceTone) Audio.stopResonanceTone();
    currentStage = st;
    const meta = STAGE_META[st];
    won = false;
    curTemp = 22.0;
    lastBeepCount = 0;
    fpYaw = meta.fpYaw;
    fpPitch = meta.fpPitch;
    freeFpPos.copy(meta.fpEye);
    // 手机竖屏开局保持在南墙内侧 (z <= 2.68) 并微拓视场，让黄铜圆镜与沙发橘猫同时稳稳入画且绝不穿墙！
    if (st === 1 && wrap.clientWidth < wrap.clientHeight) {
      freeFpPos.set(-2.22, 1.72, 2.66);
      fpYaw = -0.88;
      fpPitch = -0.22;
    }
    // 同在扩建大客厅 1~5 / 7~9 关切换时镜头丝滑漫步滑过去；仅进出户外第 6 关才瞬间切换！
    if (prevWasOutdoor || st === 6) {
      camera.position.copy(meta.fpEye);
      smoothLook.set(
        meta.fpEye.x - Math.sin(meta.fpYaw) * Math.cos(meta.fpPitch) * 2.5,
        meta.fpEye.y + Math.sin(meta.fpPitch) * 2.5,
        meta.fpEye.z - Math.cos(meta.fpYaw) * Math.cos(meta.fpPitch) * 2.5
      );
    }
    renderer.domElement.style.filter = '';
    if (s5BlurVignette) s5BlurVignette.classList.add('hidden');
    setViewMode('fp', true);

    document.querySelectorAll('.stage-tab').forEach(function (b) {
      const id = Number(b.getAttribute('data-stage'));
      b.classList.toggle('active', id === st);
      b.classList.toggle('cleared', clearedStages.has(id));
      if (id === st && b.scrollIntoView && window.innerWidth <= 680) {
        try { b.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); } catch (e) {}
      }
    });

    stageSub.textContent = meta.sub;
    const ci = CHAPTER_INFO[st] || CHAPTER_INFO[1];
    if (chapLabel) chapLabel.textContent = st + '/8 · ' + ci.short + (clearedStages.has(st) ? ' ✓' : '');
    statusChip.textContent = (st === 1 && window.innerWidth <= 680)
      ? '拖镜子或拉黄铜滑轨照暖橘猫'
      : meta.status;
    winCard.classList.add('hidden');
    winCard.classList.remove('folded');
    if (window.FoilTarot) window.FoilTarot.hideWinDrop();
    if (btnFoldWin) btnFoldWin.textContent = '▾ 收起赏景';
    if (controlDock) controlDock.classList.remove('hidden');
    if (appRoot) appRoot.classList.remove('stage-won');
    if (btnChipNext) btnChipNext.classList.add('hidden');
    if (mapOverlay) mapOverlay.classList.add('hidden');
    refreshMapUI(st);
    saveProgress();
    syncViewportSize();
    setAllBeamsHidden();

    // 室内 8 大关卡（1–5 光学 + 7–9 电磁/声学/风洞）永久共存于同一扩建阳光大客厅！仅第 6 关户外才隐藏室内
    const isIndoor = (st !== 6);
    if (roomRoot) roomRoot.visible = isIndoor;
    if (loftAtmosphereGroup) loftAtmosphereGroup.visible = isIndoor;
    if (contactShadowGroup) contactShadowGroup.visible = isIndoor;
    if (dustMotes) dustMotes.visible = isIndoor;
    if (southBench) southBench.root.visible = isIndoor;
    if (roomMirrorMain) roomMirrorMain.visible = isIndoor;
    if (catRoot) catRoot.visible = isIndoor;
    s2Mirrors.forEach(function (m) { m.visible = isIndoor; });
    if (kettleRoot) kettleRoot.visible = isIndoor;
    if (magnifierRoot) magnifierRoot.visible = isIndoor;
    if (mallowRoot) mallowRoot.visible = isIndoor;
    if (s4AqRoot) s4AqRoot.visible = isIndoor;
    if (s4RealFish) s4RealFish.visible = isIndoor;
    if (s4AppFish) s4AppFish.visible = isIndoor;
    if (s4NetRoot) s4NetRoot.visible = isIndoor;
    if (s5BoardRoot) s5BoardRoot.visible = isIndoor;
    if (s5BookRoot) s5BookRoot.visible = isIndoor;
    s5BenchGroup.visible = isIndoor;
    Object.keys(s5Lenses).forEach(function (k) { if (s5Lenses[k]) s5Lenses[k].visible = false; });
    Object.keys(s5HandLenses).forEach(function (k) { s5HandLenses[k].visible = false; });
    if (s6CornerRoot) s6CornerRoot.visible = (st === 6);
    s6OuterLawn.visible = (st === 6);
    s6Targets.forEach(function (t) { if (t) t.visible = (st === 6); });
    if (s6FlatMirror) s6FlatMirror.visible = false;
    if (s6ConvexMirror) s6ConvexMirror.visible = false;

    deskProtractorGroup.visible = (st === 1 && showTheory);
    const hideTheory = (st === 2 || st === 3 || st === 5 || st === 8);
    btnTheory.classList.toggle('ghost-hide', hideTheory);
    const tName = st === 1 ? '桌面刻盘' : (st === 4 ? '折射光路' : (st === 6 ? '视野射线' : '磁感线'));
    if (theoryTxt) theoryTxt.textContent = tName + ':' + (showTheory ? '开' : '关');
    if (btnMobTheory) {
      btnMobTheory.classList.toggle('hidden', hideTheory);
      btnMobTheory.textContent = tName + '：' + (showTheory ? '开' : '关');
    }
    if (scene.fog) scene.fog.density = (st === 6) ? 0.008 : 0.015;

    mallowPuffMats.forEach(function (m) { m.color.set('#fff9ee'); });

    // 控制条显隐复位
    mirrorSelector.classList.toggle('hidden', st !== 2);
    lensSelector.classList.toggle('hidden', st !== 5);
    cornerSelector.classList.toggle('hidden', st !== 6);
    if (s7TurnsSelector) s7TurnsSelector.classList.toggle('hidden', st !== 7);
    if (s7TubeSelector) s7TubeSelector.classList.toggle('hidden', st !== 7);
    if (s8WaterSelector) s8WaterSelector.classList.toggle('hidden', st !== 8);
    btnCast.classList.toggle('hidden', st !== 4);
    btnNextPatient.classList.add('hidden');
    if (btnS7Drop) btnS7Drop.classList.toggle('hidden', st !== 7);
    heatFill.classList.toggle('cool-fill', st >= 4);
    if (st === 7) s7UiMode = 'gen';
    applyS7ModeUI();

    if (st === 1) {
      s1Angle = -38;
      s1SmoothAngle = -38;
      slider.min = S1_MIN_DEG; slider.max = S1_MAX_DEG; slider.step = 0.1; slider.value = s1Angle;
      sliderLbl.textContent = '转动圆镜';
      btnLeft.textContent = '−'; btnRight.textContent = '+';
      if (roomMirrorMain) deskProtractorGroup.position.set(roomMirrorMain.position.x, roomMirrorMain.position.y + 0.006, roomMirrorMain.position.z);
      updateStage1Optics();
    } else if (st === 2) {
      s2Angles = [-46, -54, -62];
      s2SmoothAngles = [-46, -54, -62];
      s2ActiveIdx = 0;
      slider.min = S2_MIN_DEG; slider.max = S2_MAX_DEG; slider.step = 0.1; slider.value = s2Angles[0];
      btnLeft.textContent = '−'; btnRight.textContent = '+';
      refreshStage2SelectorUI();
      updateStage2Optics();
    } else if (st === 3) {
      s3LensX = -2.92;
      slider.min = S3_LENS_MIN_X; slider.max = S3_LENS_MAX_X; slider.step = 0.003; slider.value = s3LensX;
      sliderLbl.textContent = '移动放大镜';
      btnLeft.textContent = '−'; btnRight.textContent = '+';
      updateStage3Optics();
    } else if (st === 4) {
      s4AimDepth = 0.17;
      s4HasMissed = false;
      s4Caught = false;
      s4CastActive = false;
      s4CastPhase = 0;
      s4SplashTimer = 0;
      if (s4NetRoot) s4NetRoot.position.copy(S4_NET_REST);
      slider.min = 0.10; slider.max = 0.35; slider.step = 0.004; slider.value = s4AimDepth;
      sliderLbl.textContent = '下网深度';
      btnLeft.textContent = '−'; btnRight.textContent = '+';
      updateStage4Optics();
    } else if (st === 5) {
      s5Patient = 0;
      s5Patient0Done = false;
      s5LensType = 'flat';
      s5Power = 200;
      slider.min = 100; slider.max = 400; slider.step = 25; slider.value = s5Power;
      sliderLbl.textContent = '镜片度数';
      btnLeft.textContent = '−'; btnRight.textContent = '+';
      refreshStage5SelectorUI();
      updateStage5Optics();
    } else if (st === 6) {
      s6MirrorType = 'flat';
      s6Angle = 24;
      s6SmoothAngle = 24;
      slider.min = S6_MIN_DEG; slider.max = S6_MAX_DEG; slider.step = 0.1; slider.value = s6Angle;
      sliderLbl.textContent = '转动路镜';
      btnLeft.textContent = '−'; btnRight.textContent = '+';
      refreshStage6SelectorUI();
      updateStage6Optics();
    } else if (st === 7 && southBench) {
      southBench.resetStage(7);
      slider.min = -0.22; slider.max = 0.22; slider.step = 0.004; slider.value = southBench.state.s7MagX;
      sliderLbl.textContent = '推拉强磁铁';
      btnLeft.textContent = '−'; btnRight.textContent = '+';
      refreshExtraSelectorsUI();
    } else if (st === 8 && southBench) {
      southBench.resetStage(8);
      slider.min = 260; slider.max = 760; slider.step = 1; slider.value = southBench.state.s8Freq;
      sliderLbl.textContent = '调节声频 (Hz)';
      btnLeft.textContent = '−'; btnRight.textContent = '+';
      refreshExtraSelectorsUI();
    }

    renderTelemetryUI(southBench ? southBench.state : null);
    renderer.shadowMap.needsUpdate = true;
  }

  function refreshExtraSelectorsUI() {
    if (!southBench) return;
    const es = southBench.state;
    if (s7TurnsSelector) {
      s7TurnsSelector.querySelectorAll('.sel-btn').forEach(function (b) {
        b.classList.toggle('active', Number(b.getAttribute('data-turns')) === es.s7Turns);
      });
    }
    if (s7TubeSelector) {
      s7TubeSelector.querySelectorAll('.sel-btn').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-tube') === es.s7Tube);
      });
    }
    if (s8WaterSelector) {
      s8WaterSelector.querySelectorAll('.sel-btn').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-water') === es.s8Water);
      });
    }
  }

  function refreshStage2SelectorUI() {
    mirrorSelector.querySelectorAll('.sel-btn').forEach(function (b) {
      const idx = Number(b.getAttribute('data-mid'));
      b.classList.toggle('active', idx === s2ActiveIdx);
      b.classList.toggle('lit', s2HitFlags[idx]);
      b.textContent = (idx + 1) + '号镜' + (s2HitFlags[idx] ? '✓' : '');
    });
    sliderLbl.textContent = (s2ActiveIdx + 1) + '号镜角度';
    slider.value = s2Angles[s2ActiveIdx];
  }

  function refreshStage5SelectorUI() {
    lensSelector.querySelectorAll('.sel-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-lens') === s5LensType);
    });
  }

  function refreshStage6SelectorUI() {
    cornerSelector.querySelectorAll('.sel-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-cm') === s6MirrorType);
    });
  }

  // 9. 全 6 关真实 3D 光学解算
  const raycaster = new THREE.Raycaster();

  function distPointToSeg(p, a, b) {
    const ab = new THREE.Vector3().subVectors(b, a);
    const ap = new THREE.Vector3().subVectors(p, a);
    const l2 = ab.lengthSq();
    if (l2 < 1e-6) return p.distanceTo(a);
    const t = THREE.MathUtils.clamp(ap.dot(ab) / l2, 0, 1);
    return p.distanceTo(a.clone().addScaledVector(ab, t));
  }

  function solveMirrorBeam(mirrorObj, mirrorCenter, sunPos, targetPos, hitRadius, beamPack, useProtractor, extraOccluders) {
    mirrorObj.updateMatrixWorld(true);
    const worldQ = new THREE.Quaternion();
    mirrorObj.getWorldQuaternion(worldQ);
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(worldQ).normalize();
    const hitPt = mirrorCenter.clone().addScaledVector(normal, 0.025);
    const inDir = new THREE.Vector3().subVectors(hitPt, sunPos).normalize();

    placeBeam(beamPack.inO, sunPos, hitPt);
    placeBeam(beamPack.inC, sunPos, hitPt);
    if (useProtractor) deskProtractorGroup.rotation.y = mirrorObj.rotation.y;

    const dDotN = inDir.dot(normal);
    if (dDotN >= -0.02) {
      beamPack.outO.visible = beamPack.outC.visible = beamPack.spot.visible = false;
      if (useProtractor) deskFanIn.visible = deskFanOut.visible = false;
      return { hit: false, endPt: hitPt };
    }

    const refDir = inDir.clone().addScaledVector(normal, -2 * dDotN).normalize();
    if (useProtractor) {
      const invQ = worldQ.clone().invert();
      const localToSun = inDir.clone().negate().applyQuaternion(invQ);
      const localInAngle = Math.atan2(localToSun.x, localToSun.z);
      updateDeskFan(deskFanIn, 0, localInAngle);
      updateDeskFan(deskFanOut, 0, -localInAngle);
    }

    // 真实全场景逐面射线求交（包含茶壶本体网格，绝不吸附瞬移，光斑丝滑贴着家具与物体表面移动！）
    raycaster.set(hitPt, refDir);
    raycaster.far = 9.0;
    const targetsToCast = extraOccluders && extraOccluders.length > 0 ? occluders.concat(extraOccluders) : occluders;
    const hits = raycaster.intersectObjects(targetsToCast, false);
    let endPt = hitPt.clone().addScaledVector(refDir, 4.2);
    let hitNormal = new THREE.Vector3(0, 1, 0);
    if (hits.length > 0) {
      endPt = hits[0].point.clone();
      if (hits[0].face) {
        hitNormal = hits[0].face.normal.clone().transformDirection(hits[0].object.matrixWorld).normalize();
      }
    }

    const dToTgt = distPointToSeg(targetPos, hitPt, endPt);
    const isHit = dToTgt <= hitRadius;

    placeBeam(beamPack.outO, hitPt, endPt);
    placeBeam(beamPack.outC, hitPt, endPt);
    beamPack.spot.visible = true;
    beamPack.spot.position.copy(endPt).addScaledVector(hitNormal, 0.016);
    beamPack.spot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), hitNormal);
    return { hit: isHit, endPt: endPt, hitNormal: hitNormal };
  }

  function updateStage1Optics() {
    if (!roomMirrorMain) return;
    roomMirrorMain.rotation.set(0, THREE.MathUtils.degToRad(s1SmoothAngle), 0);
    const res = solveMirrorBeam(roomMirrorMain, S1_MIRROR_CENTER, S1_SUN, S1_CAT_CENTER, 0.44, stage1Beams, true, null);
    s1Hit = res.hit;
    bounceLight.position.copy(res.endPt).add(new THREE.Vector3(0, 0.2, 0));
    bounceLight.intensity = stage1Beams.outO.visible ? 3.0 : 0;
    if (s1Hit && lastBeepCount === 0 && Audio) Audio.playFocusDing();
    lastBeepCount = s1Hit ? 1 : 0;
  }

  function updateStage2Optics() {
    let hitCount = 0;
    for (let i = 0; i < 3; i++) {
      const m = s2Mirrors[i];
      if (!m) continue;
      m.rotation.set(0, THREE.MathUtils.degToRad(s2SmoothAngles[i]), 0);
      const center = new THREE.Vector3(S2_MIRROR_XS[i], S2_MIRROR_CY, S2_MIRROR_Z);
      const res = solveMirrorBeam(m, center, S2_SUNS[i], S2_KETTLE_TARGET, 0.28, stage2Beams[i], false, kettleOccluders);
      s2HitFlags[i] = res.hit;
      if (res.hit) hitCount++;
    }
    bounceLight.position.copy(S2_KETTLE_TARGET).add(new THREE.Vector3(0, 0.25, 0));
    bounceLight.intensity = hitCount * 1.4;
    if (hitCount > lastBeepCount && Audio) Audio.playFocusDing();
    lastBeepCount = hitCount;
    refreshStage2SelectorUI();
  }

  function updateStage3Optics() {
    if (!magnifierRoot) return;
    magnifierRoot.position.set(s3LensX, S3_DESK_Y, S3_AXIS_Z);
    const focusX = s3LensX + S3_FOCAL;
    const focusPt = new THREE.Vector3(focusX, S3_AXIS_Y, S3_AXIS_Z);
    const defocus = Math.abs(focusX - S3_MALLOW_X);
    s3FocusQuality = THREE.MathUtils.clamp(1 - defocus / 0.14, 0, 1);
    s3IsFocused = defocus <= 0.055;

    for (let i = 0; i < S3_RAY_OFFSETS.length; i++) {
      const dz = S3_RAY_OFFSETS[i][0];
      const dy = S3_RAY_OFFSETS[i][1];
      const srcPt = new THREE.Vector3(-3.75, S3_AXIS_Y + dy, S3_AXIS_Z + dz);
      const lensPt = new THREE.Vector3(s3LensX, S3_AXIS_Y + dy, S3_AXIS_Z + dz);
      const outDir = new THREE.Vector3().subVectors(focusPt, lensPt).normalize();
      // 光线精准止于棉花糖前端受热表面（约半径 4.8cm），绝不穿模透射到糖块背后！
      const stopX = S3_MALLOW_X - 0.048;
      const tToMallow = Math.max(0.05, (stopX - lensPt.x) / Math.max(0.1, outDir.x));
      const endPt = lensPt.clone().addScaledVector(outDir, tToMallow);
      placeBeam(stage3Beams[i].inC, srcPt, lensPt);
      placeBeam(stage3Beams[i].outC, lensPt, endPt);
    }

    stage3FocusDot.visible = true;
    stage3FocusDot.position.copy(focusPt);
    stage3FocusDot.scale.setScalar(s3IsFocused ? 1.45 : 0.85);
    bounceLight.position.set(S3_MALLOW_X - 0.08, S3_AXIS_Y, S3_AXIS_Z + 0.12);
    bounceLight.intensity = 1.0 + s3FocusQuality * 3.8;

    if (s3IsFocused && lastBeepCount === 0 && Audio) Audio.playFocusDing();
    lastBeepCount = s3IsFocused ? 1 : 0;
  }

  function updateStage4Optics() {
    const aimY = S4_WATER_Y - s4AimDepth;
    const aimPt = new THREE.Vector3(S4_REAL_FISH_X, aimY, S4_REAL_FISH_Z + 0.02);
    s4AimRing.visible = !s4Caught;
    s4AimRing.position.copy(aimPt);
    placeBeam(s4AimLine, new THREE.Vector3(S4_REAL_FISH_X, S4_WATER_Y + 0.02, S4_REAL_FISH_Z + 0.02), aimPt);
    s4AimLine.visible = !s4Caught;

    // 真鱼透明度：未试捞前微微藏在水光里，第一次捞偏或捞中后彻底显形！
    const revealReal = s4HasMissed || s4Caught;
    s4RealFishMats.forEach(function (m) { m.opacity = revealReal ? 1.0 : 0.18; });
    s4RealRing.visible = revealReal;
    s4RealRing.position.set(S4_REAL_FISH_X, S4_WATER_Y - S4_REAL_DEPTH, S4_REAL_FISH_Z + 0.03);

    // 折射光路（勾选原理线且已显形，或切本关2D剖面全局/全屋全景时显示！）
    const showRays = showTheory && (revealReal || viewMode !== 'fp');
    const surfPt = new THREE.Vector3(S4_SNELL.surfX, S4_WATER_Y, S4_REAL_FISH_Z);
    const realPt = new THREE.Vector3(S4_REAL_FISH_X, S4_WATER_Y - S4_REAL_DEPTH, S4_REAL_FISH_Z);
    const appPt = new THREE.Vector3(S4_SNELL.appX, S4_SNELL.appY, S4_REAL_FISH_Z);
    if (showRays) {
      placeBeam(s4RayWater, realPt, surfPt);
      placeBeam(s4RayAir, surfPt, S4_EYE_REF);
      placeBeam(s4RayGhost, surfPt, appPt);
      placeBeam(s4SurfNormal, new THREE.Vector3(S4_SNELL.surfX, S4_WATER_Y - 0.18, S4_REAL_FISH_Z),
        new THREE.Vector3(S4_SNELL.surfX, S4_WATER_Y + 0.18, S4_REAL_FISH_Z));
    } else {
      s4RayWater.visible = s4RayAir.visible = s4RayGhost.visible = s4SurfNormal.visible = false;
    }
    bounceLight.intensity = 0;
  }

  function castFishNet() {
    if (currentStage !== 4 || s4CastActive || s4Caught) return;
    s4CastActive = true;
    s4CastPhase = 0.001;
    s4CastTargetY = S4_WATER_Y - s4AimDepth;
    if (Audio) Audio.playPop(320);
  }

  function updateStage5Optics() {
    // 维多利亚精工验光台全视角常驻展示（与黄铜镜/放大镜/古董书同级质感，实时同步光路！）
    s5BenchGroup.visible = (currentStage !== 6);
    Object.keys(s5ProfileLenses).forEach(function (k) {
      s5ProfileLenses[k].visible = (k === s5LensType);
    });
    const thickScale = 0.75 + ((s5Power - 100) / 300) * 0.75;
    s5ProfileLenses[s5LensType].scale.set(thickScale, 1.0, 1.0);

    // 眼前立体雕刻 3D 验光镜片：只在【第一人称视角】出现；切【全屋全景】时彻底隐藏，绝不浮在半空挡房间！
    Object.keys(s5HandLenses).forEach(function (k) {
      s5HandLenses[k].visible = (currentStage === 5 && viewMode === 'fp' && k === s5LensType);
    });

    const eyeErr = s5Patient === 0 ? 250 : -250; // 小明近视+250，爷爷老花-250
    const lensCorr = s5LensType === 'concave' ? -s5Power : (s5LensType === 'convex' ? s5Power : 0);
    const signedErr = eyeErr + lensCorr;
    const residual = Math.abs(signedErr);
    s5Clarity = Math.round(THREE.MathUtils.clamp((1 - residual / 380) * 100, 0, 100));

    // 严格要求 100%（residual === 0，即精准对焦 250°）才算看清过关！
    const isSharp = (residual === 0);

    // 计算真实 3D 眼球内 5 道光路与红/绿焦点球位置
    const focusX = S5_RETINA_X - signedErr * 0.00050;
    const trialDeflect = s5LensType === 'concave' ? (s5Power / 250) * 0.24
      : (s5LensType === 'convex' ? -(s5Power / 250) * 0.24 : 0);

    for (let i = 0; i < S5_RAY_DYS.length; i++) {
      const dy0 = S5_RAY_DYS[i];
      const dyCornea = dy0 * (1 + trialDeflect);
      const p0 = new THREE.Vector3(S5_SRC_X, S5_AXIS_Y + dy0, S5_BENCH_Z);
      const p1 = new THREE.Vector3(S5_TRIAL_X, S5_AXIS_Y + dy0, S5_BENCH_Z);
      const p2 = new THREE.Vector3(S5_CORNEA_X, S5_AXIS_Y + dyCornea, S5_BENCH_Z);
      const pFocus = new THREE.Vector3(focusX, S5_AXIS_Y, S5_BENCH_Z);
      const endX = Math.max(S5_RETINA_X + 0.02, focusX + 0.02);
      const tExt = (endX - S5_CORNEA_X) / Math.max(0.05, focusX - S5_CORNEA_X);
      const pEnd = p2.clone().lerp(pFocus, Math.min(1.6, tExt));
      placeBeam(s5Rays[i].seg1, p0, p1);
      placeBeam(s5Rays[i].seg2, p1, p2);
      placeBeam(s5Rays[i].seg3, p2, pEnd);
    }

    s5FocusDot.visible = true;
    s5FocusDot.position.set(focusX, S5_AXIS_Y, S5_BENCH_Z);
    s5FocusCoreMat.color.set(isSharp ? '#4ade80' : '#ff5533');
    s5FocusHaloMat.color.set(isSharp ? '#22c55e' : '#ff7b47');
    s5FocusDot.scale.setScalar(isSharp ? 1.45 : 1.0);
    s5RetinaMat.color.set(isSharp ? '#22c55e' : '#fbbf24');
    s5RetinaMat.emissive.set(isSharp ? '#16a34a' : '#f59e0b');

    // 第 5 关真实光学逻辑：
    // - 镜片圆框外部（裸眼区域）在第一人称时【始终保持近视/老花模糊】（通过 s5-blur-vignette 径向挖孔实现！）
    // - 仅镜片圆框内部随所选镜片与度数实时由模糊变 100% 高清！
    // - 切【本关全局】或【全屋全景】时自动撤去模糊层，高清查看桌上 3D 眼球完整光路！
    const inFpMode = (currentStage === 5 && viewMode === 'fp');
    if (s5BlurVignette) s5BlurVignette.classList.toggle('hidden', !inFpMode);
    const innerBlurPx = (!inFpMode || isSharp) ? 0 : Math.min(10.5, Math.max(1.2, residual * 0.025));
    renderer.domElement.style.filter = innerBlurPx > 0.1 ? ('blur(' + innerBlurPx.toFixed(1) + 'px)') : '';
    bounceLight.intensity = 0;

    if (s5Patient === 0) {
      if (isSharp) {
        if (!s5Patient0Done) {
          s5Patient0Done = true;
          if (Audio) Audio.playFocusDing();
        }
        statusChip.textContent = '清晰度 100%！凹透镜已将小明近视焦点精准推回视网膜，点下方按钮继续帮爷爷配镜。';
        btnNextPatient.classList.remove('hidden');
      } else if (s5LensType === 'convex') {
        statusChip.textContent = '凸透镜让近视眼焦点更靠前、画面更模糊了，换【凹透镜】试试。';
        btnNextPatient.classList.add('hidden');
      } else if (s5LensType === 'concave' && residual <= 50) {
        statusChip.textContent = '非常接近（清晰度 ' + s5Clarity + '%），微调滑杆度数到 100% 完全清晰。';
        btnNextPatient.classList.add('hidden');
      } else {
        statusChip.textContent = '第 1 位【小明 · 近视眼】：选对镜片并调好度数，让清晰度达到 100%。';
        btnNextPatient.classList.add('hidden');
      }
    } else {
      if (isSharp) {
        if (!won) triggerWin();
      } else if (s5LensType === 'concave') {
        statusChip.textContent = '凹透镜让老花眼焦点更靠后、书页更模糊了，换【凸透镜】试试。';
      } else if (s5LensType === 'convex' && residual <= 50) {
        statusChip.textContent = '非常接近（清晰度 ' + s5Clarity + '%），微调滑杆度数到 100% 完全清晰。';
      } else {
        statusChip.textContent = '第 2 位【爷爷 · 老花眼】：看近处书本模糊，选对镜片调到 100% 清晰。';
      }
    }
  }

  function updateStage6Optics() {
    if (!s6FlatMirror || !s6ConvexMirror) return;
    s6FlatMirror.visible = (s6MirrorType === 'flat');
    s6ConvexMirror.visible = (s6MirrorType === 'convex');

    const activeMirror = s6MirrorType === 'flat' ? s6FlatMirror : s6ConvexMirror;
    const alphaRad = THREE.MathUtils.degToRad(s6SmoothAngle);
    activeMirror.rotation.set(0, alphaRad, 0);

    // 计算入射视线（从玩家骑行位到拐角镜）水平方位角
    const toEyeX = S6_EYE_POS.x - S6_MIRROR_POS.x;
    const toEyeZ = S6_EYE_POS.z - S6_MIRROR_POS.z;
    const eyeAz = Math.atan2(toEyeX, toEyeZ); // ~ +10.35°
    // 镜面法线朝向 alphaRad，按反射定律中心反射视线方位角 beta = 2 * alpha - eyeAz
    const betaRad = 2 * alphaRad - eyeAz;

    // 真实光学张角：普通平面镜半角 10.5°（总 21°，数学上最多看 2/3）；橙色凸面镜半角 38°（总 76°，轻松 3/3 全收！）
    const halfFovDeg = s6MirrorType === 'flat' ? 10.5 : 38.0;
    const halfFovRad = THREE.MathUtils.degToRad(halfFovDeg);

    let count = 0;
    for (let i = 0; i < 3; i++) {
      const tp = S6_TARGETS_POS[i];
      const tAz = Math.atan2(tp.x - S6_MIRROR_POS.x, tp.z - S6_MIRROR_POS.z);
      let diff = tAz - betaRad;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const seen = Math.abs(diff) <= halfFovRad;
      s6Spotted[i] = seen;
      if (seen) count++;
      s6TargetRings[i].visible = seen;
      s6TargetRings[i].position.set(tp.x, 0.05, tp.z);
    }

    // 更新实时反射镜面相机朝向与真实视场角！
    s6MirrorCam.position.copy(S6_MIRROR_POS);
    s6MirrorCam.fov = s6MirrorType === 'flat' ? 23 : 74;
    s6MirrorCam.aspect = s6MirrorType === 'flat' ? 1.35 : 1.0;
    s6MirrorCam.updateProjectionMatrix();
    const lookDist = 4.6;
    s6MirrorCam.lookAt(
      S6_MIRROR_POS.x + Math.sin(betaRad) * lookDist,
      0.52,
      S6_MIRROR_POS.z + Math.cos(betaRad) * lookDist
    );

    // 3D 视野扇形光束（开原理线或切本关全局/全景时显示！）
    const showFans = showTheory || viewMode !== 'fp';
    if (showFans) {
      const eyeStart = new THREE.Vector3(S6_EYE_POS.x, 1.38, S6_EYE_POS.z - 0.35);
      placeBeam(s6SightIn, eyeStart, S6_MIRROR_POS);
      for (let k = 0; k < 5; k++) {
        const frac = (k / 4) * 2 - 1; // -1 .. +1
        const rayAz = betaRad + frac * halfFovRad;
        const endPt = new THREE.Vector3(
          S6_MIRROR_POS.x + Math.sin(rayAz) * 5.0,
          0.45,
          S6_MIRROR_POS.z + Math.cos(rayAz) * 5.0
        );
        placeBeam(s6SightFans[k], S6_MIRROR_POS, endPt);
        s6SightFans[k].material.color.set(s6MirrorType === 'convex' ? '#22c55e' : '#38bdf8');
      }
    } else {
      s6SightIn.visible = false;
      s6SightFans.forEach(function (b) { b.visible = false; });
    }

    if (count > lastBeepCount && Audio) Audio.playFocusDing();
    lastBeepCount = count;

    if (s6MirrorType === 'flat' && !won) {
      statusChip.textContent = count >= 2
        ? '普通平面镜视野太窄，最多只能看到 2/3 个目标！快切换【橙色凸面镜】试试'
        : '拖动滑杆转普通平面镜，观察镜子里能同时看到几个盲区目标';
    } else if (s6MirrorType === 'convex' && !won) {
      if (count === 3) {
        triggerWin();
      } else {
        statusChip.textContent = '凸面镜视野超宽！微调角度让 3 个盲区目标同时出现在镜子里';
      }
    }
    bounceLight.intensity = 0;
  }

  // 10. 顶栏与底部进度条实时遥测刷新（带脏值缓存，避免 60fps 重复写 DOM 触发重排卡顿！）
  let lastUiKey = '';
  function renderTelemetryUI(extSt) {
    let pillCls = '';
    let ico = '', val = '', goal = '', hLbl = '', hTgt = '', fillW = '';

    if (currentStage <= 3) {
      const meta = STAGE_META[currentStage];
      ico = '';
      val = curTemp.toFixed(1) + '°C';
      goal = '/ ' + meta.goalTemp + '°C';
      hTgt = '目标 ' + meta.goalTemp + '°C';
      if (curTemp >= 140) pillCls = 'blazing';
      else if (curTemp >= 68) pillCls = 'hot';
      else if (curTemp >= 30) pillCls = 'warm';

      const pct = THREE.MathUtils.clamp(((curTemp - 22) / (meta.goalTemp - 22)) * 100, 0, 100);
      fillW = pct.toFixed(1) + '%';

      if (currentStage === 1) {
        hLbl = s1Hit
          ? '橘猫正在晒暖阳：' + curTemp.toFixed(1) + '°C（1面镜最高约 39.5°C）'
          : '阴影沙发室温：' + curTemp.toFixed(1) + '°C';
      } else if (currentStage === 2) {
        const cnt = s2HitFlags.filter(Boolean).length;
        const cap = cnt === 0 ? 22 : (cnt === 1 ? 44 : (cnt === 2 ? 76 : 108));
        hLbl = '已叠照 ' + cnt + '/3 面镜 · 水温 ' + curTemp.toFixed(1) + '°C' +
          (cnt < 3 ? '（当前上限仅 ' + cap + '°C）' : '（3倍太阳冲向沸腾！）');
      } else {
        hLbl = s3IsFocused
          ? '焦斑正中棉花糖！温度狂飙 ' + curTemp.toFixed(1) + '°C'
          : '离焦散光：' + curTemp.toFixed(1) + '°C（滑到焦点才飙破 240°C）';
      }
      const key = currentStage + '|' + pillCls + '|' + val + '|' + hLbl + '|' + fillW;
      if (key === lastUiKey) return;
      lastUiKey = key;
      tempPill.className = 'tele-metric temp-pill' + (pillCls ? ' ' + pillCls : '');
      tempIco.textContent = ico;
      tempVal.textContent = val;
      tempGoal.textContent = goal;
      heatTargetTxt.textContent = hTgt;
      heatLabel.textContent = hLbl;
      heatFill.style.width = fillW;
      return;
    }

    lastUiKey = '';
    tempPill.classList.remove('warm', 'hot', 'blazing', 'cool', 'good');
    if (currentStage === 4) {
      const cm = Math.round(s4AimDepth * 100);
      const appCm = Math.round(S4_SNELL.appDepth * 100);
      tempIco.textContent = '';
      tempVal.textContent = cm + ' cm';
      tempGoal.textContent = '· n=1.33';
      tempPill.classList.add(s4Caught ? 'good' : 'cool');
      heatLabel.textContent = s4HasMissed
        ? '虚像看着像 ' + appCm + 'cm 浅，真鱼藏在更深处！当前瞄准 ' + cm + 'cm'
        : '视觉鱼影位置约 ' + appCm + 'cm 深 · 当前红圈瞄准 ' + cm + 'cm';
      heatTargetTxt.textContent = s4Caught ? '已捞中 ✓' : '点下网一捞';
      heatFill.style.width = THREE.MathUtils.clamp(((s4AimDepth - 0.10) / 0.25) * 100, 0, 100).toFixed(1) + '%';
    } else if (currentStage === 5) {
      tempIco.textContent = '';
      tempVal.textContent = s5Clarity + '%';
      tempGoal.textContent = s5Patient === 0 ? '· 小明(近视)' : '· 爷爷(老花)';
      tempPill.classList.add(s5Clarity === 100 ? 'good' : 'cool');
      const lensName = s5LensType === 'concave' ? '凹透镜(-' + s5Power + '°)' : (s5LensType === 'convex' ? '凸透镜(+' + s5Power + '°)' : '平光镜(0°)');
      heatLabel.textContent = (s5Patient === 0 ? '小明看远墙' : '爷爷看近书') + ' · 当前佩戴：' + lensName;
      heatTargetTxt.textContent = '清晰度 ' + s5Clarity + '%';
      heatFill.style.width = s5Clarity + '%';
    } else if (currentStage === 6) {
      const cnt = s6Spotted.filter(Boolean).length;
      const list = S6_TARGET_NAMES.map(function (n, idx) { return (s6Spotted[idx] ? '✓' : '○') + n; }).join(' ');
      tempIco.textContent = '';
      tempVal.textContent = cnt + ' / 3';
      tempGoal.textContent = s6MirrorType === 'flat' ? '· 平面镜 21°' : '· 凸面镜 76°';
      tempPill.classList.add(cnt === 3 ? 'good' : 'warm');
      heatLabel.textContent = list;
      heatTargetTxt.textContent = cnt + '/3 目标';
      heatFill.style.width = ((cnt / 3) * 100).toFixed(1) + '%';
    } else if (currentStage === 7 && extSt) {
      const absV = Math.abs(extSt.s7DisplayVolt);
      tempIco.textContent = '';
      tempVal.textContent = (extSt.s7DisplayVolt >= 0 ? '+' : '') + extSt.s7DisplayVolt.toFixed(1) + 'V';
      tempGoal.textContent = '/ 6.0V';
      tempPill.classList.add(absV >= 6.0 ? 'good' : (absV >= 2.0 ? 'warm' : 'cool'));
      const tubeInfo = extSt.s7Dropping
        ? ('落管下落中 ' + extSt.s7DropTime.toFixed(2) + 's')
        : (extSt.s7LastDropDur > 0 ? ('上次落管用时 ' + extSt.s7LastDropDur.toFixed(2) + 's') : '可切铜管慢落试涡流');
      heatLabel.textContent = '线圈 ' + extSt.s7Turns + '匝 · 峰值 ' + extSt.s7PeakVolt.toFixed(1) + 'V · ' + tubeInfo;
      heatTargetTxt.textContent = '灯泡点亮 ' + Math.round(extSt.s7Charge) + '%';
      heatFill.style.width = extSt.s7Charge.toFixed(1) + '%';
      if (!won) {
        if (extSt.s7Turns < 300) {
          statusChip.textContent = '第 1 步：点下方【300匝·双层】增加线圈匝数（当前 ' + extSt.s7Turns + ' 匝冲不破 6V）';
        } else if (extSt.s7Charge > 0) {
          statusChip.textContent = '亮起来啦（点亮 ' + Math.round(extSt.s7Charge) + '%）！继续左右来回拖【推拉强磁铁】';
        } else {
          statusChip.textContent = '第 2 步：左右快速来回推拉【强磁铁】穿过铜线圈，冲破 6.0V 点亮爱迪生灯';
        }
      }
    } else if (currentStage === 8 && extSt) {
      const pct = Math.round(extSt.s8Amp * 100);
      tempIco.textContent = '';
      tempVal.textContent = extSt.s8Freq + ' Hz';
      tempGoal.textContent = '· 共振 ' + pct + '%';
      tempPill.classList.add(extSt.s8Shattered || pct >= 90 ? 'good' : (pct >= 45 ? 'warm' : 'cool'));
      heatLabel.textContent = (extSt.s8Water === 'empty' ? '空水晶杯' : '半杯水(降频)') +
        ' · 振幅 ' + pct + '% · 蓄能 ' + Math.round(extSt.s8Stress) + '%';
      heatTargetTxt.textContent = extSt.s8Shattered ? '已震碎 ✓' : ('破杯进度 ' + Math.round(extSt.s8Stress) + '%');
      heatFill.style.width = Math.max(pct * 0.25, extSt.s8Stress).toFixed(1) + '%';
      if (!won && !extSt.s8Shattered) {
        if (pct >= 94) {
          statusChip.textContent = '命中固有频率！保持不动，高脚杯正在剧烈共振即将震碎';
        } else if (pct >= 45) {
          statusChip.textContent = '接近共振峰（振幅 ' + pct + '%）！一点点微调频率看杯口抖动变大';
        } else {
          statusChip.textContent = '偏离固有频率，高脚杯纹丝不动！左右扫频寻找最强共振点';
        }
      }
    }
  }

  function triggerWin() {
    if (won) return;
    won = true;
    clearedStages.add(currentStage);
    saveProgress();
    const meta = STAGE_META[currentStage];
    const ci = CHAPTER_INFO[currentStage] || CHAPTER_INFO[1];
    if (winStamp) winStamp.textContent = '第' + ci.roman + '章 · 已解';
    winTitle.textContent = meta.winTitle.replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '');
    winWhy.innerHTML = meta.why;
    winUse.innerHTML = meta.use;
    btnNextStage.classList.toggle('hidden', currentStage >= 8);
    if (btnWinPortal) btnWinPortal.classList.toggle('hidden', currentStage < 8);
    if (currentStage < 8) {
      const nxt = CHAPTER_INFO[currentStage + 1];
      btnNextStage.textContent = '第' + nxt.roman + '章 · ' + nxt.short + ' →';
    }
    if (btnChipNext) btnChipNext.classList.add('hidden');
    if (controlDock) controlDock.classList.add('hidden');
    if (window.FoilTarot) {
      winCard.classList.add('hidden');
      const nxt = currentStage < 8 ? CHAPTER_INFO[currentStage + 1] : null;
      window.FoilTarot.showWinDrop({
        gameId: 'day01',
        stageId: currentStage,
        subtitle: '第' + ci.roman + '章 · ' + ci.short + ' · 通关达成',
        isLast: currentStage >= 8,
        nextLabel: nxt ? ('第' + nxt.roman + '章 · ' + nxt.short + ' →') : '下一章 →',
        portalLabel: '全章收官 · 回展馆 →',
        onReplay: function () { loadStage(currentStage); },
        onNext: function () { loadStage(currentStage + 1); },
        onPortal: function () { goPortalHall(); }
      });
    } else {
      winCard.classList.remove('hidden', 'folded');
      if (btnFoldWin) btnFoldWin.textContent = '▾ 收起赏景';
    }
    if (appRoot) appRoot.classList.add('stage-won');
    if (chapLabel) chapLabel.textContent = currentStage + '/8 · ' + ci.short + ' ✓';
    statusChip.textContent = currentStage < 8
      ? '第 ' + currentStage + ' 章已解 · 阅完下方奇物铭牌即可前往下一章'
      : '全 8 章大满贯 · 随时可点顶栏地图重温或返回展馆';
    refreshMapUI(currentStage);
    if (Audio) Audio.playWin();
  }

  // 11. 指针直觉拖拽（拖镜子/拖放大镜/上下拖渔网深度；空白处柔和环顾）
  let dragMode = null;
  let dragStartX = 0, dragStartY = 0, startA = 0, startB = 0;
  const ptrRay = new THREE.Raycaster();

  function getNdc(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    return new THREE.Vector2(
      ((ev.clientX - r.left) / r.width) * 2 - 1,
      -((ev.clientY - r.top) / r.height) * 2 + 1
    );
  }

  renderer.domElement.addEventListener('pointerdown', function (ev) {
    dragStartX = ev.clientX;
    dragStartY = ev.clientY;

    if (currentStage === 4) {
      dragMode = 'control';
      startA = s4AimDepth;
      renderer.domElement.style.cursor = 'ns-resize';
      return;
    }

    const activeMeshes = mirrorClickMeshes.filter(function (x) { return x.stage === currentStage; });
    ptrRay.setFromCamera(getNdc(ev), camera);
    const hits = ptrRay.intersectObjects(activeMeshes.map(function (x) { return x.mesh; }), false);

    if (hits.length > 0) {
      const hitObj = activeMeshes.find(function (x) { return x.mesh === hits[0].object; });
      if (currentStage === 2 && hitObj) {
        s2ActiveIdx = hitObj.idx;
        refreshStage2SelectorUI();
      }
      dragMode = 'control';
      startA = currentStage === 1 ? s1Angle
        : (currentStage === 2 ? s2Angles[s2ActiveIdx]
          : (currentStage === 3 ? s3LensX
            : (currentStage === 6 ? s6Angle
              : (currentStage === 7 && southBench ? southBench.state.s7MagX : 0))));
      renderer.domElement.style.cursor = 'ew-resize';
      if (Audio) Audio.playPop(420);
    } else if (viewMode === 'fp') {
      dragMode = 'look';
      startA = fpYaw;
      startB = fpPitch;
      renderer.domElement.style.cursor = 'grabbing';
    }
  });

  function applySliderValue(val) {
    if (currentStage === 1) {
      s1Angle = THREE.MathUtils.clamp(val, S1_MIN_DEG, S1_MAX_DEG);
      slider.value = s1Angle;
    } else if (currentStage === 2) {
      s2Angles[s2ActiveIdx] = THREE.MathUtils.clamp(val, S2_MIN_DEG, S2_MAX_DEG);
      slider.value = s2Angles[s2ActiveIdx];
    } else if (currentStage === 3) {
      s3LensX = THREE.MathUtils.clamp(val, S3_LENS_MIN_X, S3_LENS_MAX_X);
      slider.value = s3LensX;
      updateStage3Optics();
    } else if (currentStage === 4) {
      s4AimDepth = THREE.MathUtils.clamp(val, 0.10, 0.35);
      slider.value = s4AimDepth;
      updateStage4Optics();
    } else if (currentStage === 5) {
      s5Power = Math.round(THREE.MathUtils.clamp(val, 100, 400) / 25) * 25;
      slider.value = s5Power;
      updateStage5Optics();
    } else if (currentStage === 6) {
      s6Angle = THREE.MathUtils.clamp(val, S6_MIN_DEG, S6_MAX_DEG);
      slider.value = s6Angle;
    } else if (currentStage === 7 && southBench) {
      southBench.setS7MagX(val);
      slider.value = southBench.state.s7MagX;
    } else if (currentStage === 8 && southBench) {
      southBench.setS8Freq(val, true);
      slider.value = southBench.state.s8Freq;
    }
    renderTelemetryUI(southBench ? southBench.state : null);
  }

  window.addEventListener('pointermove', function (ev) {
    if (!dragMode) return;
    const dx = ev.clientX - dragStartX;
    const dy = ev.clientY - dragStartY;
    if (dragMode === 'control') {
      if (currentStage === 3) applySliderValue(startA + dx * 0.0020);
      else if (currentStage === 4) applySliderValue(startA + dy * 0.0011);
      else if (currentStage === 7) applySliderValue(startA + dx * 0.0024);
      else applySliderValue(startA + dx * 0.14);
    } else if (dragMode === 'look') {
      // 360° 自由环顾整个房间（取消左右锁死！仅上下限幅防翻转）
      fpYaw = startA - dx * 0.0036;
      fpPitch = THREE.MathUtils.clamp(startB - dy * 0.0028, -1.18, 0.92);
    }
  });

  // WASD / 方向键自由走动 + 滚轮前后移动（全屋安全边界碰撞，绝不穿墙到虚空！）
  function clampFreePos() {
    if (currentStage === 6) {
      freeFpPos.x = THREE.MathUtils.clamp(freeFpPos.x, -2.95, 0.05);
      freeFpPos.z = THREE.MathUtils.clamp(freeFpPos.z, -1.65, 4.65);
    } else {
      freeFpPos.x = THREE.MathUtils.clamp(freeFpPos.x, -3.45, 3.45);
      freeFpPos.z = THREE.MathUtils.clamp(freeFpPos.z, -2.55, 2.62);
    }
  }

  window.addEventListener('keydown', function (ev) {
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
    const k = ev.key.toLowerCase();
    if (k === 'w' || ev.key === 'ArrowUp') moveKeys.w = true;
    if (k === 's' || ev.key === 'ArrowDown') moveKeys.s = true;
    if (k === 'a' || ev.key === 'ArrowLeft') moveKeys.a = true;
    if (k === 'd' || ev.key === 'ArrowRight') moveKeys.d = true;
    if (k === 'r') recenterToStage();
  });
  window.addEventListener('keyup', function (ev) {
    const k = ev.key.toLowerCase();
    if (k === 'w' || ev.key === 'ArrowUp') moveKeys.w = false;
    if (k === 's' || ev.key === 'ArrowDown') moveKeys.s = false;
    if (k === 'a' || ev.key === 'ArrowLeft') moveKeys.a = false;
    if (k === 'd' || ev.key === 'ArrowRight') moveKeys.d = false;
  });

  renderer.domElement.addEventListener('wheel', function (ev) {
    if (viewMode !== 'fp') return;
    ev.preventDefault();
    const step = ev.deltaY < 0 ? 0.28 : -0.28;
    freeFpPos.x -= Math.sin(fpYaw) * step;
    freeFpPos.z -= Math.cos(fpYaw) * step;
    clampFreePos();
  }, { passive: false });

  // 手机端双指捏合手势：张开往前漫步、捏拢往后退（无键盘也能自由在屋内走动！）
  let pinchDist = 0;
  renderer.domElement.addEventListener('touchstart', function (ev) {
    if (ev.touches && ev.touches.length === 2) {
      dragMode = null;
      const dx = ev.touches[0].clientX - ev.touches[1].clientX;
      const dy = ev.touches[0].clientY - ev.touches[1].clientY;
      pinchDist = Math.hypot(dx, dy);
    }
  }, { passive: true });
  renderer.domElement.addEventListener('touchmove', function (ev) {
    if (viewMode !== 'fp' || !ev.touches || ev.touches.length !== 2) return;
    ev.preventDefault();
    const dx = ev.touches[0].clientX - ev.touches[1].clientX;
    const dy = ev.touches[0].clientY - ev.touches[1].clientY;
    const curDist = Math.hypot(dx, dy);
    if (pinchDist > 0) {
      const step = (curDist - pinchDist) * 0.0085;
      freeFpPos.x -= Math.sin(fpYaw) * step;
      freeFpPos.z -= Math.cos(fpYaw) * step;
      clampFreePos();
    }
    pinchDist = curDist;
  }, { passive: false });
  renderer.domElement.addEventListener('touchend', function (ev) {
    if (!ev.touches || ev.touches.length < 2) pinchDist = 0;
  }, { passive: true });

  function recenterToStage() {
    const meta = STAGE_META[currentStage];
    const targetEye = (currentStage === 5 && s5Patient === 1) ? s5GrandpaEye : meta.fpEye;
    freeFpPos.copy(targetEye);
    fpYaw = (currentStage === 5 && s5Patient === 1) ? -0.34 : meta.fpYaw;
    fpPitch = (currentStage === 5 && s5Patient === 1) ? -0.46 : meta.fpPitch;
    setViewMode('fp', true);
    if (Audio) Audio.playPop(460);
  }
  const btnRecenter = document.getElementById('btn-recenter');
  if (btnRecenter) btnRecenter.onclick = recenterToStage;

  btnViewFp.onclick = function () { setViewMode('fp', false); };
  btnViewStage.onclick = function () { setViewMode('stage', false); };
  btnViewPano.onclick = function () { setViewMode('pano', false); };

  window.addEventListener('pointerup', function () {
    dragMode = null;
    renderer.domElement.style.cursor = 'grab';
  });

  // 12. 全部按钮事件绑定
  slider.addEventListener('input', function () {
    applySliderValue(parseFloat(slider.value));
  });

  let holdId = null;
  function bindHold(btn, sign) {
    const stepFn = function () {
      const cur = parseFloat(slider.value);
      const delta = currentStage === 3 ? (sign * 0.010)
        : (currentStage === 4 ? (sign * 0.006)
          : (currentStage === 5 ? (sign * 25)
            : (currentStage === 7 ? (sign * 0.026)
              : (currentStage === 8 ? (sign * 1) : (sign * 0.40)))));
      applySliderValue(cur + delta);
    };
    btn.onpointerdown = function (ev) {
      ev.preventDefault();
      if (Audio) Audio.playPop(400);
      stepFn();
      if (holdId) clearInterval(holdId);
      holdId = setInterval(stepFn, currentStage === 5 ? 140 : 45);
    };
    const stop = function () { if (holdId) { clearInterval(holdId); holdId = null; } };
    btn.onpointerup = stop; btn.onpointerleave = stop; btn.onpointercancel = stop;
  }
  bindHold(btnLeft, -1);
  bindHold(btnRight, 1);

  // 第 7/8/9 关专属按钮绑定
  if (s7TurnsSelector && southBench) {
    s7TurnsSelector.querySelectorAll('.sel-btn').forEach(function (b) {
      b.onclick = function () {
        southBench.setS7Turns(Number(b.getAttribute('data-turns')));
        refreshExtraSelectorsUI();
        if (Audio) Audio.playPop(480);
      };
    });
  }
  if (s7TubeSelector && southBench) {
    s7TubeSelector.querySelectorAll('.sel-btn').forEach(function (b) {
      b.onclick = function () {
        southBench.setS7Tube(b.getAttribute('data-tube'));
        refreshExtraSelectorsUI();
      };
    });
  }
  if (btnS7Drop && southBench) {
    btnS7Drop.onclick = function () { southBench.dropS7Magnet(); };
  }
  if (s8WaterSelector && southBench) {
    s8WaterSelector.querySelectorAll('.sel-btn').forEach(function (b) {
      b.onclick = function () {
        southBench.setS8Water(b.getAttribute('data-water'));
        refreshExtraSelectorsUI();
      };
    });
  }

  // 暗金满幅立体沙盘 + 章回名录交互 + 轻 3D 一镜到底俯冲进关
  function openMapModal() {
    if (!mapOverlay) return;
    prevViewBeforeMap = viewMode;
    mapOpenedFromIndoor = (currentStage !== 6);
    refreshMapUI(currentStage);
    mapOverlay.classList.remove('closing');
    mapOverlay.classList.remove('hidden');
    // 打开沙盘时背后室内 3D 阁楼静默拉升至高位全景，为进关俯冲蓄势！
    if (mapOpenedFromIndoor && viewMode !== 'pano') {
      setViewMode('pano', true);
    }
    if (Audio) Audio.playPop(440);
  }

  function closeMapModal(restoreView) {
    if (!mapOverlay || mapOverlay.classList.contains('hidden')) return;
    mapOverlay.classList.add('closing');
    if (restoreView && mapOpenedFromIndoor && prevViewBeforeMap !== viewMode) {
      setViewMode(prevViewBeforeMap, true);
    }
    setTimeout(function () {
      mapOverlay.classList.add('hidden');
      mapOverlay.classList.remove('closing');
    }, 210);
  }

  function enterStageFromMap(sid) {
    if (Audio) Audio.playPop(500);
    const crossOutdoor = (sid === 6 || currentStage === 6);
    if (crossOutdoor && stageFadeCurtain) {
      // 进出室外第 6 关走 #1a120b 暖暗金转场，绝不闪白！
      stageFadeCurtain.classList.add('show');
      closeMapModal(false);
      setTimeout(function () {
        loadStage(sid);
        setTimeout(function () { stageFadeCurtain.classList.remove('show'); }, 80);
      }, 170);
    } else {
      // 室内关卡：弹层 210ms 淡出 + 相机直接从高位全景丝滑俯冲飞进第一视角（一镜到底）！
      closeMapModal(false);
      loadStage(sid);
    }
  }

  document.querySelectorAll('.stage-tab').forEach(function (b) {
    const sid = Number(b.getAttribute('data-stage'));
    b.addEventListener('pointerenter', function () { refreshMapUI(sid); });
    b.onclick = function () {
      if (window.innerWidth <= 680) {
        refreshMapUI(sid);
        if (Audio) Audio.playPop(400);
      } else {
        enterStageFromMap(sid);
      }
    };
  });
  document.querySelectorAll('.map-dir-item').forEach(function (d) {
    const sid = Number(d.getAttribute('data-stage'));
    d.addEventListener('pointerenter', function () { refreshMapUI(sid); });
    d.onclick = function () { enterStageFromMap(sid); };
  });
  if (btnMapEnter) {
    btnMapEnter.onclick = function () { enterStageFromMap(mapPreviewStage); };
  }
  const btnOpenMap = document.getElementById('btn-open-map');
  const btnCloseMap = document.getElementById('btn-close-map');
  if (btnOpenMap && mapOverlay) {
    btnOpenMap.onclick = openMapModal;
  }
  if (btnCloseMap && mapOverlay) {
    btnCloseMap.onclick = function () { closeMapModal(true); };
    mapOverlay.addEventListener('click', function (ev) {
      if (ev.target === mapOverlay) closeMapModal(true);
    });
  }
  const btnPrevStage = document.getElementById('btn-prev-stage');
  const btnNextNav = document.getElementById('btn-next-nav');
  if (btnPrevStage) btnPrevStage.onclick = function () { if (Audio) Audio.playPop(420); loadStage(currentStage > 1 ? currentStage - 1 : 8); };
  if (btnNextNav) btnNextNav.onclick = function () { if (Audio) Audio.playPop(480); loadStage(currentStage < 8 ? currentStage + 1 : 1); };

  const btnBackPortal = document.getElementById('btn-back-portal');
  if (btnBackPortal) btnBackPortal.onclick = goPortalHall;
  if (btnWinPortal) btnWinPortal.onclick = goPortalHall;

  // 第 7 关紧凑双段切换（① 铜管慢落 / ② 推磁发电）
  if (s7ModeTabs) {
    s7ModeTabs.querySelectorAll('.seg-tab').forEach(function (b) {
      b.onclick = function () {
        s7UiMode = b.getAttribute('data-s7mode') || 'gen';
        applyS7ModeUI();
        if (Audio) Audio.playPop(460);
      };
    });
  }

  // 视角与手机端更多设置浮层
  const btnViewMenu = document.getElementById('btn-view-menu');
  const btnMoreMenu = document.getElementById('btn-more-menu');
  if (btnViewMenu && viewPopover) {
    btnViewMenu.onclick = function (ev) {
      ev.stopPropagation();
      if (morePopover) morePopover.classList.add('hidden');
      viewPopover.classList.toggle('hidden');
    };
  }
  if (btnMoreMenu && morePopover) {
    btnMoreMenu.onclick = function (ev) {
      ev.stopPropagation();
      if (viewPopover) viewPopover.classList.add('hidden');
      morePopover.classList.toggle('hidden');
    };
  }
  window.addEventListener('click', function (ev) {
    if (viewPopover && !viewPopover.contains(ev.target) && ev.target !== btnViewMenu) viewPopover.classList.add('hidden');
    if (morePopover && !morePopover.contains(ev.target) && ev.target !== btnMoreMenu) morePopover.classList.add('hidden');
  });

  if (btnFoldWin) {
    btnFoldWin.onclick = function () {
      const folded = winCard.classList.toggle('folded');
      btnFoldWin.textContent = folded ? '▴ 展开铭牌' : '▾ 收起赏景';
      if (btnChipNext) btnChipNext.classList.toggle('hidden', !folded || currentStage >= 8);
    };
  }

  mirrorSelector.querySelectorAll('.sel-btn').forEach(function (b) {
    b.onclick = function () {
      s2ActiveIdx = Number(b.getAttribute('data-mid'));
      if (Audio) Audio.playPop(440);
      refreshStage2SelectorUI();
    };
  });

  lensSelector.querySelectorAll('.sel-btn').forEach(function (b) {
    b.onclick = function () {
      s5LensType = b.getAttribute('data-lens');
      s5LensTiltAnim = 1.0; // 触发 3D 侧转展示，亲眼看清凹透镜厚边挖空 vs 凸透镜饱满鼓起！
      if (Audio) Audio.playPop(480);
      refreshStage5SelectorUI();
      updateStage5Optics();
      renderTelemetryUI();
    };
  });

  cornerSelector.querySelectorAll('.sel-btn').forEach(function (b) {
    b.onclick = function () {
      s6MirrorType = b.getAttribute('data-cm');
      if (Audio) Audio.playPop(s6MirrorType === 'convex' ? 560 : 420);
      refreshStage6SelectorUI();
      updateStage6Optics();
      renderTelemetryUI();
    };
  });

  btnCast.onclick = castFishNet;

  btnNextPatient.onclick = function () {
    if (currentStage !== 5) return;
    s5Patient = 1;
    s5LensType = 'flat';
    s5Power = 200;
    slider.value = s5Power;
    freeFpPos.copy(s5GrandpaEye);
    fpYaw = -0.34;
    fpPitch = -0.46;
    btnNextPatient.classList.add('hidden');
    if (Audio) Audio.playPop(540);
    refreshStage5SelectorUI();
    updateStage5Optics();
    renderTelemetryUI();
  };

  function toggleTheory() {
    showTheory = !showTheory;
    if (currentStage === 1) deskProtractorGroup.visible = showTheory;
    if (currentStage === 4) updateStage4Optics();
    if (currentStage === 6) updateStage6Optics();
    const tName = currentStage === 1 ? '桌面刻盘'
      : (currentStage === 4 ? '折射光路' : (currentStage === 6 ? '视野射线' : '磁感线'));
    if (theoryTxt) theoryTxt.textContent = tName + ':' + (showTheory ? '开' : '关');
    if (btnMobTheory) btnMobTheory.textContent = tName + '：' + (showTheory ? '开' : '关');
    btnTheory.classList.toggle('active', showTheory);
    if (morePopover) morePopover.classList.add('hidden');
    if (Audio) Audio.playPop(showTheory ? 520 : 340);
  }
  btnTheory.onclick = toggleTheory;
  if (btnMobTheory) btnMobTheory.onclick = toggleTheory;

  function toggleMute() {
    if (!Audio) return;
    Audio.setMuted(!Audio.isMuted());
    const muted = Audio.isMuted();
    const muteBtn = document.getElementById('btn-mute');
    if (muteBtn) muteBtn.style.opacity = muted ? '0.45' : '1';
    if (btnMobMute) btnMobMute.textContent = '音效：' + (muted ? '关' : '开');
    if (morePopover) morePopover.classList.add('hidden');
  }
  document.getElementById('btn-mute').onclick = toggleMute;
  if (btnMobMute) btnMobMute.onclick = toggleMute;

  function resetCurrent() {
    if (Audio) Audio.playPop(340);
    if (morePopover) morePopover.classList.add('hidden');
    loadStage(currentStage);
  }
  document.getElementById('btn-reset').onclick = resetCurrent;
  const btnMobReset = document.getElementById('btn-mob-reset');
  if (btnMobReset) btnMobReset.onclick = resetCurrent;
  document.getElementById('btn-replay').onclick = function () {
    if (Audio) Audio.playPop(340);
    loadStage(currentStage);
  };
  function goNextStage() {
    if (Audio) Audio.playPop(520);
    if (currentStage < 8) loadStage(currentStage + 1);
  }
  btnNextStage.onclick = goNextStage;
  if (btnChipNext) btnChipNext.onclick = goNextStage;

  function syncViewportSize() {
    const w = Math.max(100, wrap.clientWidth);
    const h = Math.max(100, wrap.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', syncViewportSize);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(syncViewportSize).observe(wrap);
  }
  requestAnimationFrame(syncViewportSize);

  // 13. 60fps 主循环：机位平滑插值 + 温度/捞鱼/配镜/实时反射镜渲染
  const clock = new THREE.Clock();
  const fpTarget = new THREE.Vector3();
  const curLook = new THREE.Vector3();
  const smoothLook = new THREE.Vector3(-0.35, 1.0, -0.5);
  const curEye = new THREE.Vector3();
  const s5ProjCenter = new THREE.Vector3();
  const s5ProjEdge = new THREE.Vector3();
  const rawMallowCol = new THREE.Color('#fff9ee');
  const roastMallowCol = new THREE.Color('#c8762c');
  const s5GrandpaEye = new THREE.Vector3(2.68, 1.32, -1.32);

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    const meta = STAGE_META[currentStage];

    // 13.1 三视角丝滑切换：自由漫步(fp) | 本关 2D 感全局(stage) | 全屋全景(pano)
    if (viewMode === 'fp') {
      const speed = 2.45 * dt;
      const fwdX = -Math.sin(fpYaw), fwdZ = -Math.cos(fpYaw);
      const rgtX = Math.cos(fpYaw),  rgtZ = -Math.sin(fpYaw);
      if (moveKeys.w) { freeFpPos.x += fwdX * speed; freeFpPos.z += fwdZ * speed; }
      if (moveKeys.s) { freeFpPos.x -= fwdX * speed; freeFpPos.z -= fwdZ * speed; }
      if (moveKeys.d) { freeFpPos.x += rgtX * speed; freeFpPos.z += rgtZ * speed; }
      if (moveKeys.a) { freeFpPos.x -= rgtX * speed; freeFpPos.z -= rgtZ * speed; }
      clampFreePos();
    }
    fpTarget.set(
      freeFpPos.x - Math.sin(fpYaw) * Math.cos(fpPitch) * 2.5,
      freeFpPos.y + Math.sin(fpPitch) * 2.5,
      freeFpPos.z - Math.cos(fpYaw) * Math.cos(fpPitch) * 2.5
    );

    let desiredEye = freeFpPos;
    let desiredLook = fpTarget;
    let desiredFov = meta.fov || 56;
    if (viewMode === 'stage') {
      desiredEye = meta.stageEye;
      desiredLook = meta.stageLook;
      desiredFov = meta.stageFov || 54;
    } else if (viewMode === 'pano') {
      desiredEye = meta.topEye;
      desiredLook = meta.topLook;
      desiredFov = meta.topFov || 78;
    } else if (currentStage === 5) {
      // 第 5 关第一人称真实光学缩放感：凸透镜放大(FOV收窄-10°)、凹透镜微缩(FOV放宽+7°)
      const lensZoomDelta = s5LensType === 'convex'
        ? -10 * (s5Power / 250)
        : (s5LensType === 'concave' ? 7 * (s5Power / 250) : 0);
      desiredFov = THREE.MathUtils.clamp((meta.fov || 54) + lensZoomDelta, 34, 68);
    }

    // 手机竖屏 FOV 自适应：当画布高大于宽（aspect < 1.15）时自动平滑加宽垂直张角，保证全 8 关左右道具完整入画不裁切！
    if (camera.aspect < 1.15) {
      const boost = THREE.MathUtils.clamp(1.36 / Math.max(0.55, camera.aspect), 1.0, 1.56);
      desiredFov = THREE.MathUtils.clamp(
        THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(desiredFov) * 0.5) * boost)),
        46, 86
      );
    }

    const camK = Math.min(1, dt * 8.5);
    camera.position.lerp(desiredEye, camK);
    smoothLook.lerp(desiredLook, camK);
    if (Math.abs(camera.fov - desiredFov) > 0.05) {
      camera.fov += (desiredFov - camera.fov) * camK;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(smoothLook);

    // 13.15 镜面丝滑阻尼插值（彻底消除瞬移/飞过去的手感！）
    const smoothK = Math.min(1, dt * 16);
    if (currentStage === 1 && Math.abs(s1Angle - s1SmoothAngle) > 0.01) {
      s1SmoothAngle += (s1Angle - s1SmoothAngle) * smoothK;
      updateStage1Optics();
      if ((Math.floor(t * 10) !== Math.floor((t - dt) * 10))) renderer.shadowMap.needsUpdate = true;
    } else if (currentStage === 2) {
      let moved = false;
      for (let i = 0; i < 3; i++) {
        if (Math.abs(s2Angles[i] - s2SmoothAngles[i]) > 0.01) {
          s2SmoothAngles[i] += (s2Angles[i] - s2SmoothAngles[i]) * smoothK;
          moved = true;
        }
      }
      if (moved) {
        updateStage2Optics();
        if ((Math.floor(t * 10) !== Math.floor((t - dt) * 10))) renderer.shadowMap.needsUpdate = true;
      }
    } else if (currentStage === 6 && Math.abs(s6Angle - s6SmoothAngle) > 0.01) {
      s6SmoothAngle += (s6Angle - s6SmoothAngle) * smoothK;
      updateStage6Optics();
    }

    // 13.2 第 1–3 关真实牛顿热平衡温度演化
    if (currentStage <= 3) {
      let eqTemp = 22.0;
      let rate = 1.1;
      if (currentStage === 1) {
        eqTemp = s1Hit ? 39.8 : 22.0;
        rate = s1Hit ? 1.85 : 0.9;
      } else if (currentStage === 2) {
        const cnt = s2HitFlags.filter(Boolean).length;
        eqTemp = cnt === 0 ? 22.0 : (cnt === 1 ? 44.0 : (cnt === 2 ? 76.0 : 112.0));
        rate = cnt === 3 ? 1.15 : 1.0;
      } else {
        eqTemp = s3IsFocused ? (265.0 + s3FocusQuality * 30) : (22.0 + s3FocusQuality * 26);
        rate = s3IsFocused ? 1.35 : 1.2;
      }
      curTemp += (eqTemp - curTemp) * Math.min(1, dt * rate);
      if (!won && curTemp >= meta.goalTemp) triggerWin();
      renderTelemetryUI();
    }

    // 13.3 第 4 关金鱼悠闲游动 + 柔韧水草轻摆 + 捞鱼网俯冲水花动画
    if (s4WeedBlades.length > 0 && currentStage !== 6) {
      for (let wi = 0; wi < s4WeedBlades.length; wi++) {
        const wb = s4WeedBlades[wi];
        wb.rotation.z = (wb.userData.baseRotZ || 0) + Math.sin(t * 1.8 + (wb.userData.phase || 0)) * 0.08;
      }
    }
    if (currentStage === 4) {
      const bob = Math.sin(t * 2.8) * 0.012;
      if (s4AppFish) {
        s4AppFish.position.set(S4_SNELL.appX + Math.sin(t * 1.6) * 0.018, S4_SNELL.appY + bob, S4_REAL_FISH_Z);
        s4AppFish.rotation.y = Math.sin(t * 5.0) * 0.12;
      }
      if (s4RealFish && !s4Caught) {
        s4RealFish.position.set(S4_REAL_FISH_X + Math.sin(t * 1.6) * 0.018, S4_WATER_Y - S4_REAL_DEPTH + bob, S4_REAL_FISH_Z);
        s4RealFish.rotation.y = Math.sin(t * 5.0) * 0.12;
      }
      if (s4CastActive && s4NetRoot) {
        s4CastPhase += dt * 2.1;
        const plungeEnd = new THREE.Vector3(S4_REAL_FISH_X, s4CastTargetY, S4_REAL_FISH_Z);
        if (s4CastPhase < 0.5) {
          const p = s4CastPhase / 0.5;
          const ease = 1 - Math.pow(1 - p, 3);
          s4NetRoot.position.lerpVectors(S4_NET_REST, plungeEnd, ease);
        } else if (s4CastPhase < 0.9) {
          s4NetRoot.position.copy(plungeEnd);
          if (s4SplashTimer <= 0) {
            s4SplashTimer = 0.75;
            const err = Math.abs(s4AimDepth - S4_REAL_DEPTH);
            if (err <= 0.048) {
              s4Caught = true;
              s4CastActive = false;
              updateStage4Optics();
              renderTelemetryUI();
              triggerWin();
            } else {
              s4HasMissed = true;
              if (Audio) Audio.playPop(210);
              if (window.FoilTarot) {
                window.FoilTarot.showSlap(s4AimDepth < S4_REAL_DEPTH ? '扑空！真鱼深 1/3' : '偏深！微微上调', 'danger');
              }
              statusChip.textContent = s4AimDepth < S4_REAL_DEPTH
                ? '💦 哎呀，网从真鱼头顶掠过啦！水面折射让鱼看起来变浅，把深度调更深一点再捞！'
                : '💦 哎呀，下网稍微太深了一点，往上微微调浅一点对准真鱼吧！';
              updateStage4Optics();
              renderTelemetryUI();
            }
          }
        } else if (s4CastPhase < 1.35) {
          const p = (s4CastPhase - 0.9) / 0.45;
          s4NetRoot.position.lerpVectors(plungeEnd, S4_NET_REST, p);
        } else {
          s4NetRoot.position.copy(S4_NET_REST);
          s4CastActive = false;
          s4CastPhase = 0;
        }
      }
      if (s4Caught && s4RealFish && s4NetRoot) {
        s4RealFish.position.set(s4NetRoot.position.x, s4NetRoot.position.y + 0.02 + Math.abs(Math.sin(t * 6)) * 0.02, S4_REAL_FISH_Z);
      }
      if (s4SplashTimer > 0) s4SplashTimer = Math.max(0, s4SplashTimer - dt);
    }

    // 13.4 第 5 关：第一人称举起立体雕刻 3D 凹凸平镜片（切镜自动侧转 58° 展示厚边凹陷 vs 饱满凸起，再丝滑正对眼前！）
    if (currentStage === 5) {
      if (s5FocusDot) {
        const p = 1 + Math.sin(t * 5.0) * 0.12;
        s5FocusDot.scale.setScalar(p);
      }
      if (s5LensTiltAnim > 0) s5LensTiltAnim = Math.max(0, s5LensTiltAnim - dt * 1.45);
      const activeLens = s5HandLenses[s5LensType];
      if (activeLens && viewMode === 'fp') {
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
        activeLens.position.copy(camera.position).addScaledVector(forward, 0.44).addScaledVector(up, -0.045);
        activeLens.quaternion.copy(camera.quaternion);
        // 切镜侧转展示：sin(π * anim) 优雅侧转 58°，清楚秀出 3D 凹凸截面厚薄再回正！
        const showcaseYaw = Math.sin(s5LensTiltAnim * Math.PI) * 1.02;
        const subtleIdle = (s5LensType === 'flat' ? 0 : 0.14);
        activeLens.rotateY(showcaseYaw + subtleIdle);
        const s = 0.85 + ((s5Power - 100) / 300) * 0.16;
        activeLens.scale.setScalar(s);

        // 实时把 3D 镜片圆框中心与半径投影到屏幕像素，精准挖空 s5-blur-vignette：
        // 做到【只有镜片玻璃里面变高清，镜片外围世界始终保持近视/老花模糊！】
        if (s5BlurVignette) {
          camera.updateMatrixWorld();
          s5ProjCenter.copy(activeLens.position).project(camera);
          const rightVec = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
          s5ProjEdge.copy(activeLens.position).addScaledVector(rightVec, 0.138 * s).project(camera);
          const w = wrap.clientWidth, h = wrap.clientHeight;
          const cx = (s5ProjCenter.x * 0.5 + 0.5) * w;
          const cy = (-s5ProjCenter.y * 0.5 + 0.5) * h;
          const ex = (s5ProjEdge.x * 0.5 + 0.5) * w;
          const ey = (-s5ProjEdge.y * 0.5 + 0.5) * h;
          // 侧转展示时水平宽度略收窄，用 cos(showcaseYaw) 真实贴合镜框轮廓！
          const rad = Math.max(24, Math.hypot(ex - cx, ey - cy) * Math.max(0.45, Math.cos(showcaseYaw)));
          const maskStr = `radial-gradient(circle at ${cx.toFixed(1)}px ${cy.toFixed(1)}px, transparent 0px, transparent ${(rad - 2).toFixed(1)}px, black ${(rad + 4).toFixed(1)}px)`;
          s5BlurVignette.style.maskImage = maskStr;
          s5BlurVignette.style.webkitMaskImage = maskStr;
        }
      }
    }

    // 13.5 第 1/2/3/6 关角色道具动态动画
    if (currentStage === 1 && catRoot) {
      const happy = s1Hit || won;
      const b = 1 + Math.sin(t * (happy ? 6 : 2.2)) * (happy ? 0.04 : 0.018);
      catRoot.scale.set(1, b, 1);
      catRoot.position.y = catBaseY + (happy ? Math.abs(Math.sin(t * 5)) * 0.035 : 0);
    }
    if (currentStage === 2 && kettleBodyObj) {
      // 只让茶壶本体随沸腾轻微抖动跳盖，下方胡桃木茶几纹丝不动！
      const boil = curTemp >= 90 ? Math.min(1, (curTemp - 90) / 10) : 0;
      kettleBodyObj.rotation.z = boil > 0 ? Math.sin(t * 32) * 0.038 * boil : 0;
      kettleBodyObj.position.y = 0.418 + (boil > 0 ? Math.abs(Math.sin(t * 26)) * 0.006 * boil : 0);
    } else if (kettleBodyObj) {
      kettleBodyObj.rotation.z = 0;
      kettleBodyObj.position.y = 0.418;
    }
    if (currentStage === 3 && mallowPuffMats.length > 0) {
      const roastT = THREE.MathUtils.clamp((curTemp - 60) / 190, 0, 1);
      mallowPuffMats.forEach(function (m) { m.color.copy(rawMallowCol).lerp(roastMallowCol, roastT); });
    }
    if (currentStage === 6) {
      if (s6Targets[0]) s6Targets[0].position.y = Math.abs(Math.sin(t * 3.2)) * (s6Spotted[0] ? 0.06 : 0.015);
      for (let i = 0; i < 3; i++) {
        if (s6TargetRings[i].visible) {
          const pulse = 1 + Math.sin(t * 5 + i) * 0.08;
          s6TargetRings[i].scale.set(pulse, pulse, 1);
        }
      }
    }

    // 13.6 粒子效果
    let fxOrigin = null;
    let fxColor = '#fbbf24';
    let fxShow = false;
    if (currentStage === 1 && (s1Hit || won)) {
      fxOrigin = S1_CAT_CENTER; fxColor = '#fbbf24'; fxShow = true;
    } else if (currentStage === 2 && curTemp >= 70) {
      // 蒸汽精准从红铜茶壶嘴口喷涌而出，随气流柔和扩散上升！
      fxOrigin = new THREE.Vector3(S2_KETTLE_POS.x - 0.145, 0.625, S2_KETTLE_POS.z + 0.045);
      fxColor = '#f8f4ea'; fxShow = true;
    } else if (currentStage === 3 && curTemp >= 110) {
      fxOrigin = new THREE.Vector3(S3_MALLOW_X, S3_AXIS_Y + 0.06, S3_AXIS_Z);
      fxColor = '#fff3d1'; fxShow = true;
    } else if (currentStage === 4 && (s4SplashTimer > 0 || s4Caught)) {
      fxOrigin = new THREE.Vector3(S4_REAL_FISH_X, S4_WATER_Y, S4_REAL_FISH_Z);
      fxColor = '#bae6fd'; fxShow = true;
    }

    fxParticles.forEach(function (item, idx) {
      item.mesh.visible = fxShow;
      if (fxShow && fxOrigin) {
        item.mesh.material.color.set(fxColor);
        const prog = (t * (currentStage === 2 ? 1.25 : 1.05) + item.phase) % 1.25;
        const ang = idx * 1.1 + t * 1.6;
        const spread = currentStage === 2 ? 0.075 : 0.16;
        const spoutDriftX = currentStage === 2 ? (-0.09 * prog) : 0;
        item.mesh.position.set(
          fxOrigin.x + spoutDriftX + Math.cos(ang) * spread * prog,
          fxOrigin.y + prog * (currentStage === 2 ? 0.48 : 0.36),
          fxOrigin.z + Math.sin(ang) * spread * prog
        );
        const sc = currentStage === 2 ? (0.07 + prog * 0.16) : Math.max(0.03, (1 - prog / 1.25) * 0.12);
        item.mesh.scale.setScalar(sc);
        item.mesh.material.opacity = Math.max(0, (1 - prog / 1.25) * (currentStage === 2 ? 0.58 : 0.78));
      }
    });

    // 13.65 第 7/8/9 关南墙硬核物理装置实时演化（电磁涡流+感应 / 声学共振+克拉尼沙画 / 桌面风洞伯努利升力）
    if (southBench && currentStage !== 6) {
      southBench.tick(dt, t, currentStage, showTheory, won);
    }

    // 13.7 第 6 关先离屏渲染真实路镜反射画面，再渲染主视角！
    if (currentStage === 6 && s6FlatMirror && s6ConvexMirror) {
      const prevFlat = s6FlatMirror.visible;
      const prevConv = s6ConvexMirror.visible;
      const prevIn = s6SightIn.visible;
      const prevFans = s6SightFans.map(function (b) { return b.visible; });
      s6FlatMirror.visible = false;
      s6ConvexMirror.visible = false;
      s6SightIn.visible = false;
      s6SightFans.forEach(function (b) { b.visible = false; });

      renderer.setRenderTarget(s6MirrorRT);
      renderer.render(scene, s6MirrorCam);
      renderer.setRenderTarget(null);

      s6FlatMirror.visible = prevFlat;
      s6ConvexMirror.visible = prevConv;
      s6SightIn.visible = prevIn;
      s6SightFans.forEach(function (b, idx) { b.visible = prevFans[idx]; });
    }

    // 午后阳光微尘轻柔漂浮 + 鱼缸水面微涟漪流动
    if (PBR && PBR.getWaterRippleBump) {
      const wb = PBR.getWaterRippleBump();
      wb.offset.x = (t * 0.04) % 1;
      wb.offset.y = (t * 0.025) % 1;
    }
    if (dustMotes && dustMotes.visible) {
      const posArr = dustMotes.geometry.attributes.position.array;
      const base = dustMotes.userData.basePos;
      for (let i = 0; i < posArr.length; i += 3) {
        posArr[i]     = base[i]     + Math.sin(t * 0.45 + i) * 0.08;
        posArr[i + 1] = base[i + 1] + Math.cos(t * 0.35 + i * 0.7) * 0.06;
        posArr[i + 2] = base[i + 2] + Math.sin(t * 0.30 + i * 1.1) * 0.08;
      }
      dustMotes.geometry.attributes.position.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }

  animate();
})();
