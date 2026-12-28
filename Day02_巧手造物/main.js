/**
 * 《巧手造物》3D 微距实木胡桃木 × 景泰蓝珐琅黄铜棋盘引擎 (Three.js PBR)
 * - 1:1 对标工作室封面质感：手抄宣纸桌面 + 午后窗棂斑驳投影 + Poly Haven 真实胡桃木倒角棋盘
 * - 立体厚壁拉丝黄铜 × 哥窑冰裂青瓷(O)/甜白瓷(H)/朱砂六棱瓷(N)/乌金黑漆方扣(C) + 3D 熔金连键 + 炽热窑火缝 + 红玛瑙玉刃
 * - 100% 离线目录自包含 · 全屏单指轻划 + 键盘 + 方向键 + 实盘 BFS 活提点 + 跨页进度同步
 */
(function () {
  'use strict';

  const THREE = window.THREE;
  const E = window.CraftEngine;
  const Audio = window.CraftAudio;
  const PROGRESS_KEY = 'DAILY_GAMES_PROGRESS_V1';

  // DOM 引用
  const canvas = document.getElementById('craft-canvas');
  const boardWrap = document.getElementById('board-wrap');
  const chapLabel = document.getElementById('chap-label');
  const stampBar = document.getElementById('stamp-bar');
  const statusBar = document.getElementById('status-bar');
  const statusText = document.getElementById('status-text');
  const stepPill = document.getElementById('step-pill');
  const winPlaque = document.getElementById('win-plaque');
  const winStamp = document.getElementById('win-stamp');
  const winTitle = document.getElementById('win-title');
  const winStars = document.getElementById('win-stars');
  const winStruct = document.getElementById('win-struct');
  const winWhy = document.getElementById('win-why');
  const winUse = document.getElementById('win-use');
  const btnWinNext = document.getElementById('btn-win-next');
  const btnWinPortal = document.getElementById('btn-win-portal');
  const galleryOverlay = document.getElementById('gallery-overlay');
  const galProg = document.getElementById('gal-prog');
  const galGrid = document.getElementById('gal-grid');

  // 预计算每关 BFS 最短步数作为 3 星巧手基准
  const PAR_STEPS = {};
  E.LEVELS.forEach(function (lvl) {
    const r = E.solveBFS(lvl, null, 25000);
    PAR_STEPS[lvl.id] = (r && r.solvable) ? r.path.length : 10;
  });

  // 游戏核心状态
  let currentIdx = 0;
  let meta = null;
  let state = null;
  let history = [];
  let steps = 0;
  let won = false;
  let hintDir = null;
  let hintTimer = 0;
  const clearedSet = new Set();

  // 动画状态
  let anim = null;
  let bump = null;
  let winGlow = 0;
  let ptrTiltX = 0, ptrTiltY = 0, curTiltX = 0, curTiltY = 0;

  // =========================================================================
  // 1. Three.js 工作室微距 PBR 场景、PMREM 金属环境反射、暖阳与宣纸窗棂光影
  // =========================================================================
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.00;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dbd0b8');

  const camera = new THREE.PerspectiveCamera(34, 1.5, 0.2, 60);
  const camBasePos = new THREE.Vector3(0.42, 7.6, 5.4);
  const camTarget = new THREE.Vector3(0, 0.08, 0.16);

  function hash2(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  // 工作室级暖阳微距 PMREM（高反差明暗摄影棚：左上暖金主窗 + 顶柔光箱 + 右下深木暗板，赋予黄铜与瓷釉真实锐利反光！）
  function createCraftStudioPMREM() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const env = new THREE.Scene();
    env.background = new THREE.Color('#5a4632');
    env.add(new THREE.Mesh(
      new THREE.BoxGeometry(16, 12, 16),
      new THREE.MeshBasicMaterial({ color: '#473626', side: THREE.BackSide })
    ));
    // 左上强烈午后暖金太阳窗面板
    const sunPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(7.5, 5.5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffefc8').multiplyScalar(5.2), side: THREE.DoubleSide })
    );
    sunPanel.position.set(-6.5, 3.4, -2.0);
    sunPanel.lookAt(0, 0, 0);
    env.add(sunPanel);
    // 顶部柔和暖白反光箱
    const topBox = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 9),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4de').multiplyScalar(1.9), side: THREE.DoubleSide })
    );
    topBox.position.set(0, 5.8, 0);
    topBox.rotation.x = Math.PI / 2;
    env.add(topBox);
    // 右侧深胡桃暗反差条（令黄金圆边呈现明显亮暗过渡！）
    const darkStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 6),
      new THREE.MeshBasicMaterial({ color: '#1a1109', side: THREE.DoubleSide })
    );
    darkStrip.position.set(7.2, 0.8, 1.5);
    darkStrip.lookAt(0, 0, 0);
    env.add(darkStrip);
    // 前下方暖宣纸漫反射回光
    const warmBounce = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 12),
      new THREE.MeshBasicMaterial({ color: '#d8c39e', side: THREE.DoubleSide })
    );
    warmBounce.position.set(0, -5.5, 0);
    warmBounce.rotation.x = -Math.PI / 2;
    env.add(warmBounce);
    const rt = pmrem.fromScene(env, 0.03);
    pmrem.dispose();
    return rt.texture;
  }
  scene.environment = createCraftStudioPMREM();

  // 灯光系统：温暖半球底光 + 左上斜射黄金主太阳光（带 1024 软阴影）+ 柔和暖金边缘补光
  scene.add(new THREE.HemisphereLight('#fff2da', '#63462c', 0.56));

  const sunLight = new THREE.DirectionalLight('#ffdaa2', 2.25);
  sunLight.position.set(-7.2, 9.6, -3.2);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 26;
  sunLight.shadow.camera.left = -7.2;
  sunLight.shadow.camera.right = 7.2;
  sunLight.shadow.camera.top = 7.2;
  sunLight.shadow.camera.bottom = -7.2;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.02;
  sunLight.shadow.radius = 2.6;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#ffe8c4', 0.72);
  rimLight.position.set(6.5, 5.2, 6.8);
  scene.add(rimLight);

  // 固定全局窑火暖光（永不增删光源，彻底避免 Three.js 切关重编着色器卡顿！）
  const kilnPointLight = new THREE.PointLight('#ff6d14', 0, 2.6, 1.5);
  kilnPointLight.position.set(0, 0.5, 0);
  scene.add(kilnPointLight);

  // =========================================================================
  // 2. 高精程序纹理 + Poly Haven 真实胡桃木 PBR 材质
  // =========================================================================
  function makeRicePaperTextures() {
    const W = 512, H = 512;
    const cC = document.createElement('canvas'); cC.width = W; cC.height = H;
    const cB = document.createElement('canvas'); cB.width = W; cB.height = H;
    const gC = cC.getContext('2d'), gB = cB.getContext('2d');
    gC.fillStyle = '#e8dcc4';
    gC.fillRect(0, 0, W, H);
    gB.fillStyle = 'rgb(132,132,132)';
    gB.fillRect(0, 0, W, H);

    // 宣纸柔和云纹纸浆底晕
    for (let i = 0; i < 65; i++) {
      const x = hash2(i, 1.1) * W, y = hash2(i, 2.3) * H, r = 28 + hash2(i, 3.7) * 75;
      const g = gC.createRadialGradient(x, y, 2, x, y, r);
      const warm = hash2(i, 5.9) > 0.45;
      g.addColorStop(0, warm ? 'rgba(218,198,162,0.18)' : 'rgba(255,248,232,0.22)');
      g.addColorStop(1, 'rgba(232,220,196,0)');
      gC.fillStyle = g;
      gC.beginPath(); gC.arc(x, y, r, 0, Math.PI * 2); gC.fill();
    }
    // 细腻植物长纤维丝
    for (let i = 0; i < 950; i++) {
      const x = hash2(i, 7.1) * W, y = hash2(i, 8.9) * H;
      const len = 8 + hash2(i, 4.4) * 26;
      const ang = hash2(i, 6.2) * Math.PI * 2;
      const bright = hash2(i, 9.5) > 0.48;
      gC.strokeStyle = bright ? 'rgba(255,250,238,0.34)' : 'rgba(168,142,102,0.18)';
      gC.lineWidth = 0.8 + hash2(i, 2.8) * 0.8;
      gC.beginPath();
      gC.moveTo(x, y);
      gC.quadraticCurveTo(x + Math.cos(ang + 0.3) * len * 0.5, y + Math.sin(ang + 0.3) * len * 0.5, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      gC.stroke();
      gB.strokeStyle = bright ? 'rgba(175,175,175,0.45)' : 'rgba(95,95,95,0.40)';
      gB.lineWidth = 1.0;
      gB.stroke();
    }
    const map = new THREE.CanvasTexture(cC);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(4.5, 4.5);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const bump = new THREE.CanvasTexture(cB);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(4.5, 4.5);
    return { map: map, bump: bump };
  }

  function makeFallbackWalnut() {
    const W = 512, H = 512;
    const cC = document.createElement('canvas'); cC.width = W; cC.height = H;
    const cB = document.createElement('canvas'); cB.width = W; cB.height = H;
    const gC = cC.getContext('2d'), gB = cB.getContext('2d');
    gC.fillStyle = '#5c3c24';
    gC.fillRect(0, 0, W, H);
    gB.fillStyle = 'rgb(142,142,142)';
    gB.fillRect(0, 0, W, H);
    for (let i = 0; i < 120; i++) {
      const y0 = (i / 120) * H;
      const a = 0.08 + hash2(i, 3.1) * 0.22;
      const dark = hash2(i, 7.7) > 0.32;
      gC.strokeStyle = dark ? ('rgba(28,15,7,' + a.toFixed(2) + ')') : ('rgba(138,94,54,' + (a * 0.7).toFixed(2) + ')');
      gC.lineWidth = 1.2 + hash2(i, 5.2) * 3.0;
      gC.beginPath();
      for (let x = 0; x <= W; x += 24) {
        const w = Math.sin(x * 0.018 + i * 0.35) * 7 + Math.cos(x * 0.042 - i * 0.8) * 2.5;
        if (x === 0) gC.moveTo(x, y0 + w); else gC.lineTo(x, y0 + w);
      }
      gC.stroke();
      gB.strokeStyle = dark ? 'rgba(90,90,90,0.45)' : 'rgba(182,182,182,0.35)';
      gB.lineWidth = 1.6;
      gB.stroke();
    }
    const map = new THREE.CanvasTexture(cC);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1.4, 1.4);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const bump = new THREE.CanvasTexture(cB);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(1.4, 1.4);
    return { map: map, bump: bump };
  }

  function makeBrushedMetalTexture() {
    const W = 256, H = 256;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = 'rgb(72,72,72)';
    g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 2) {
      const v = Math.floor(48 + hash2(y, 4.7) * 58);
      g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      g.fillRect(0, y, W, 1.4);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    return t;
  }

  function makeSoftShadowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 16, 64, 64, 62);
    gr.addColorStop(0, 'rgba(20, 11, 4, 0.56)');
    gr.addColorStop(0.65, 'rgba(20, 11, 4, 0.24)');
    gr.addColorStop(1, 'rgba(20, 11, 4, 0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  // 封面级 512px 景泰蓝瓷扣顶面贴图（哥窑天青冰裂纹 O / 甜白象牙瓷 H / 朱砂玛瑙 N / 乌金黑漆 C）
  function makeTileFaceTexture(el) {
    const W = 512, H = 512;
    const cC = document.createElement('canvas'); cC.width = W; cC.height = H;
    const cB = document.createElement('canvas'); cB.width = W; cB.height = H;
    const g = cC.getContext('2d'), b = cB.getContext('2d');
    const cx = W * 0.5, cy = H * 0.5;
    b.fillStyle = 'rgb(128,128,128)';
    b.fillRect(0, 0, W, H);

    if (el === 'H') {
      const gr = g.createRadialGradient(cx - 65, cy - 75, 22, cx, cy, 265);
      gr.addColorStop(0, '#f5ecd8');
      gr.addColorStop(0.58, '#e5d8bc');
      gr.addColorStop(0.88, '#cbb996');
      gr.addColorStop(1, '#ae9973');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      // 细腻内金环
      g.strokeStyle = 'rgba(154, 108, 36, 0.72)';
      g.lineWidth = 8;
      g.beginPath(); g.arc(cx, cy, 206, 0, Math.PI * 2); g.stroke();
    } else if (el === 'O') {
      // 封面同款宋代哥窑天青冰裂纹釉（沉稳高对比，清晰呈现冰裂开片与烫金字母！）
      const gr = g.createRadialGradient(cx - 55, cy - 68, 25, cx, cy, 265);
      gr.addColorStop(0, '#9cd0c9');
      gr.addColorStop(0.52, '#5c9d96');
      gr.addColorStop(0.86, '#3b746f');
      gr.addColorStop(1, '#27524f');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);

      // 多层精细哥窑金丝铁线冰裂开片网
      const pts = [];
      for (let i = 0; i < 36; i++) {
        pts.push([35 + hash2(i, 1.7) * 442, 35 + hash2(i, 4.9) * 442]);
      }
      g.strokeStyle = 'rgba(246, 255, 252, 0.42)';
      g.lineWidth = 2.0;
      b.strokeStyle = 'rgb(88,88,88)';
      b.lineWidth = 2.4;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
          if (d < 108) {
            const mx = (pts[i][0] + pts[j][0]) * 0.5 + (hash2(i, j) - 0.5) * 18;
            const my = (pts[i][1] + pts[j][1]) * 0.5 + (hash2(j, i) - 0.5) * 18;
            g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.quadraticCurveTo(mx, my, pts[j][0], pts[j][1]); g.stroke();
            b.beginPath(); b.moveTo(pts[i][0], pts[i][1]); b.quadraticCurveTo(mx, my, pts[j][0], pts[j][1]); b.stroke();
          }
        }
      }
      g.strokeStyle = 'rgba(72, 108, 104, 0.28)';
      g.lineWidth = 1.2;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
          if (d < 92) {
            g.beginPath(); g.moveTo(pts[i][0] + 1.5, pts[i][1] + 1.5); g.lineTo(pts[j][0] + 1.5, pts[j][1] + 1.5); g.stroke();
          }
        }
      }
      g.strokeStyle = 'rgba(232, 198, 118, 0.70)';
      g.lineWidth = 8;
      g.beginPath(); g.arc(cx, cy, 206, 0, Math.PI * 2); g.stroke();
    } else if (el === 'N') {
      const gr = g.createRadialGradient(cx - 58, cy - 68, 22, cx, cy, 265);
      gr.addColorStop(0, '#df745c');
      gr.addColorStop(0.55, '#ad3625');
      gr.addColorStop(0.9, '#7a1f14');
      gr.addColorStop(1, '#54120a');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      // 微细腻金粉斑点
      for (let i = 0; i < 90; i++) {
        g.fillStyle = 'rgba(255, 224, 152, 0.16)';
        g.beginPath();
        g.arc(hash2(i, 3.1) * W, hash2(i, 7.2) * H, 1.5 + hash2(i, 9.1) * 2.5, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      // 封面同款乌金黑漆方扣！
      const gr = g.createRadialGradient(cx - 72, cy - 82, 18, cx, cy, 295);
      gr.addColorStop(0, '#443e39');
      gr.addColorStop(0.42, '#1d1917');
      gr.addColorStop(0.85, '#0e0c0a');
      gr.addColorStop(1, '#070605');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      // 精致双线嵌金方框
      g.strokeStyle = 'rgba(235, 194, 108, 0.78)';
      g.lineWidth = 7;
      g.strokeRect(42, 42, W - 84, H - 84);
    }

    // 浮雕烫金元素符号 + 中文元素名（12-60 岁一眼认清，又保持封面古雅质感！）
    const info = E.ELEMENTS[el];
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    b.textAlign = 'center';
    b.textBaseline = 'middle';

    const symY = cy - 36;
    const cnY = cy + 104;

    // 浮雕压底暗影
    g.fillStyle = el === 'H' ? 'rgba(54, 30, 6, 0.42)' : 'rgba(16, 10, 4, 0.62)';
    g.font = '900 202px Georgia, "Times New Roman", serif';
    g.fillText(info.symbol, cx + 4, symY + 6);
    g.font = '800 84px "Songti SC", "Microsoft YaHei", serif';
    g.fillText(info.cn, cx + 3, cnY + 4);

    // 拉丝烫金字面渐变（强化明暗辨识度，绝不在高光下发白消失！）
    const txtGrad = g.createLinearGradient(cx - 80, symY - 90, cx + 80, cnY + 50);
    if (el === 'H') {
      txtGrad.addColorStop(0, '#78480c');
      txtGrad.addColorStop(0.45, '#b57b22');
      txtGrad.addColorStop(1, '#543006');
    } else if (el === 'O') {
      txtGrad.addColorStop(0, '#fff4cf');
      txtGrad.addColorStop(0.5, '#e8bc5e');
      txtGrad.addColorStop(1, '#9c6816');
    } else {
      txtGrad.addColorStop(0, '#fff7d8');
      txtGrad.addColorStop(0.48, '#f0c25d');
      txtGrad.addColorStop(1, '#b57b1f');
    }
    g.fillStyle = txtGrad;
    g.font = '900 202px Georgia, "Times New Roman", serif';
    g.fillText(info.symbol, cx, symY);
    g.strokeStyle = el === 'H' ? 'rgba(64,34,6,0.72)' : 'rgba(42,24,4,0.68)';
    g.lineWidth = el === 'H' ? 5 : 6;
    g.strokeText(info.symbol, cx, symY);

    g.fillStyle = el === 'H' ? '#5e380a' : '#fff0c2';
    g.font = '800 84px "Songti SC", "Microsoft YaHei", serif';
    g.fillText(info.cn, cx, cnY);
    g.strokeStyle = 'rgba(42,24,4,0.45)';
    g.lineWidth = 2.5;
    g.strokeText(info.cn, cx, cnY);

    // 浮雕 Bump 高起文字
    b.fillStyle = 'rgb(245,245,245)';
    b.font = '900 202px Georgia, "Times New Roman", serif';
    b.fillText(info.symbol, cx, symY);
    b.font = '800 84px "Songti SC", "Microsoft YaHei", serif';
    b.fillText(info.cn, cx, cnY);

    const map = new THREE.CanvasTexture(cC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const bump = new THREE.CanvasTexture(cB);
    bump.anisotropy = 4;
    return { map: map, bump: bump };
  }

  // 青铜旋转盘表面雕花贴图
  function makeTurntableTexture() {
    const W = 256, H = 256;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(110, 100, 12, 128, 128, 128);
    gr.addColorStop(0, '#f0c66c');
    gr.addColorStop(0.65, '#a87424');
    gr.addColorStop(1, '#5c3c0e');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(42, 24, 6, 0.72)';
    g.lineWidth = 8;
    g.beginPath(); g.arc(128, 128, 96, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 14;
    g.lineCap = 'round';
    g.beginPath(); g.arc(128, 128, 60, -Math.PI * 0.65, Math.PI * 0.92); g.stroke();
    g.fillStyle = '#2a1806';
    g.beginPath();
    g.moveTo(128 + 60 * Math.cos(-Math.PI * 0.65) + 22, 128 + 60 * Math.sin(-Math.PI * 0.65) - 6);
    g.lineTo(128 + 60 * Math.cos(-Math.PI * 0.65) - 10, 128 + 60 * Math.sin(-Math.PI * 0.65) - 24);
    g.lineTo(128 + 60 * Math.cos(-Math.PI * 0.65) - 10, 128 + 60 * Math.sin(-Math.PI * 0.65) + 18);
    g.closePath();
    g.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // 炽热炭火余烬纹理（窑火缝专用！）
  function makeEmberTexture() {
    const W = 256, H = 64;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#240b03';
    g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#4a1204');
    gr.addColorStop(0.5, '#ff6d14');
    gr.addColorStop(1, '#4a1204');
    g.fillStyle = gr;
    g.fillRect(6, 10, W - 12, H - 20);
    for (let i = 0; i < 42; i++) {
      const x = 10 + hash2(i, 1.3) * (W - 20);
      const y = 14 + hash2(i, 3.7) * (H - 28);
      const r = 3 + hash2(i, 6.1) * 7;
      g.fillStyle = hash2(i, 8.9) > 0.4 ? '#fff1a8' : '#ff9824';
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const riceTex = makeRicePaperTextures();
  const fallbackWalnut = makeFallbackWalnut();
  const brushedMap = makeBrushedMetalTexture();
  const shadowDiscTex = makeSoftShadowTexture();
  const turntableTex = makeTurntableTexture();
  const emberTex = makeEmberTexture();

  // 材质库
  const matRicePaper = new THREE.MeshStandardMaterial({
    map: riceTex.map,
    bumpMap: riceTex.bump,
    bumpScale: 0.008,
    roughness: 0.90,
    metalness: 0.0,
    envMapIntensity: 0.32
  });

  const matWalnutFrame = new THREE.MeshStandardMaterial({
    color: '#c8a684',
    map: fallbackWalnut.map,
    bumpMap: fallbackWalnut.bump,
    bumpScale: 0.012,
    roughness: 0.44,
    metalness: 0.04,
    envMapIntensity: 0.78
  });

  const matWalnutCell = new THREE.MeshStandardMaterial({
    color: '#bc9672',
    map: fallbackWalnut.map,
    bumpMap: fallbackWalnut.bump,
    bumpScale: 0.011,
    roughness: 0.46,
    metalness: 0.04,
    envMapIntensity: 0.74
  });

  const matWalnutWall = new THREE.MeshStandardMaterial({
    color: '#8e6847',
    map: fallbackWalnut.map,
    bumpMap: fallbackWalnut.bump,
    bumpScale: 0.014,
    roughness: 0.42,
    metalness: 0.04,
    envMapIntensity: 0.80
  });

  const matWalnutGroove = new THREE.MeshStandardMaterial({
    color: '#2a1a0e',
    roughness: 0.78,
    metalness: 0.02,
    envMapIntensity: 0.25
  });

  // 异步无缝升级 Poly Haven CC0 实景扫描胡桃木三通道 PBR 贴图！
  if (typeof window !== 'undefined' && window.location && window.location.protocol !== 'file:') {
    const tl = new THREE.TextureLoader();
    const loadPH = function (url, rx, ry, isColor) {
      const t = tl.load(url, function () {}, undefined, function () {});
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.anisotropy = 4;
      if (isColor) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const wDiff = loadPH('assets/pbr/walnut_wood_diff.jpg', 1.6, 1.6, true);
    const wNor = loadPH('assets/pbr/walnut_wood_nor.jpg', 1.6, 1.6, false);
    const wRough = loadPH('assets/pbr/walnut_wood_rough.jpg', 1.6, 1.6, false);
    [matWalnutFrame, matWalnutCell, matWalnutWall].forEach(function (m) {
      m.map = wDiff;
      m.normalMap = wNor;
      m.normalScale = new THREE.Vector2(0.55, 0.55);
      m.roughnessMap = wRough;
      m.bumpMap = null;
      m.needsUpdate = true;
    });
  }

  const matBrass = new THREE.MeshStandardMaterial({
    color: '#e5b85c',
    roughnessMap: brushedMap,
    bumpMap: brushedMap,
    bumpScale: 0.004,
    metalness: 0.94,
    roughness: 0.22,
    envMapIntensity: 1.85
  });

  const matBrassFull = new THREE.MeshStandardMaterial({
    color: '#ffe292',
    emissive: '#784808',
    emissiveIntensity: 0.35,
    roughnessMap: brushedMap,
    metalness: 0.95,
    roughness: 0.16,
    envMapIntensity: 2.0
  });

  const matGoldBead = new THREE.MeshStandardMaterial({
    color: '#ffd966',
    emissive: '#b8680a',
    emissiveIntensity: 0.55,
    metalness: 0.96,
    roughness: 0.14,
    envMapIntensity: 2.1
  });

  const matGoldRod = new THREE.MeshStandardMaterial({
    color: '#f2c864',
    roughnessMap: brushedMap,
    metalness: 0.95,
    roughness: 0.18,
    envMapIntensity: 1.95
  });

  const matBladeJade = new THREE.MeshStandardMaterial({
    color: '#c41e2e',
    emissive: '#6e0d16',
    emissiveIntensity: 0.38,
    roughness: 0.14,
    metalness: 0.10,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 1.7
  });

  const matTurntable = new THREE.MeshStandardMaterial({
    map: turntableTex,
    roughnessMap: brushedMap,
    metalness: 0.84,
    roughness: 0.28,
    envMapIntensity: 1.45
  });

  const tileFaceMats = {};
  ['H', 'O', 'N', 'C'].forEach(function (el) {
    const tex = makeTileFaceTexture(el);
    tileFaceMats[el] = new THREE.MeshStandardMaterial({
      map: tex.map,
      bumpMap: tex.bump,
      bumpScale: 0.010,
      roughness: el === 'C' ? 0.14 : 0.28,
      metalness: el === 'C' ? 0.22 : 0.08,
      envMapIntensity: el === 'C' ? 1.55 : 0.92
    });
  });

  // =========================================================================
  // 3. 宣纸桌面 + 柔和散景午后窗格光影层（无任何穿帮遮挡物，1:1 复刻封面斑驳暖阳！）+ 悬浮浮尘
  // =========================================================================
  const tablePlane = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), matRicePaper);
  tablePlane.rotation.x = -Math.PI / 2;
  tablePlane.position.y = 0;
  tablePlane.receiveShadow = true;
  scene.add(tablePlane);

  // 柔和羽化的午后窗棂斑驳阴影投影贴图（完美落在宣纸桌面上，绝无穿帮黑条！）
  (function addSoftWindowShadowOverlay() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 512, 512);
    // 左上角与右下角自然落下的柔和窗格散景暗影
    g.save();
    g.filter = 'blur(18px)';
    g.fillStyle = 'rgba(72, 46, 22, 0.22)';
    g.rotate(-0.42);
    g.fillRect(-120, 40, 760, 42);
    g.fillRect(-120, 190, 760, 34);
    g.fillRect(-120, 440, 760, 48);
    g.fillRect(30, -140, 44, 780);
    g.fillRect(460, -140, 52, 780);
    g.restore();
    // 右上角柔和暖阳高光斜光带
    const sunGrad = g.createLinearGradient(0, 0, 512, 512);
    sunGrad.addColorStop(0.0, 'rgba(255, 244, 210, 0.22)');
    sunGrad.addColorStop(0.45, 'rgba(255, 240, 196, 0.08)');
    sunGrad.addColorStop(1.0, 'rgba(92, 62, 32, 0.14)');
    g.fillStyle = sunGrad;
    g.fillRect(0, 0, 512, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const ov = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, depthWrite: false })
    );
    ov.rotation.x = -Math.PI / 2;
    ov.position.y = 0.002;
    scene.add(ov);
  })();

  // 午后漂浮暖金微尘粒子
  const dustCount = 34;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (hash2(i, 1.9) - 0.5) * 9.5;
    dustPos[i * 3 + 1] = 0.4 + hash2(i, 3.7) * 2.4;
    dustPos[i * 3 + 2] = (hash2(i, 6.3) - 0.5) * 7.5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: '#fff3ce',
    size: 0.055,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  scene.add(dustPoints);

  // =========================================================================
  // 4. 3D 棋盘、景泰蓝瓷扣、连键、机关、火花粒子与 BFS 3D 发光金箭构建器
  // =========================================================================
  const CELL = 1.0;
  const BOARD_H = 0.24;     // 实木棋盘基础厚度
  const TILE_BASE_Y = 0.30; // 瓷扣底座落在凹槽之上的高度

  const levelRoot = new THREE.Group();
  scene.add(levelRoot);

  let atomMeshes = [];   // 每个原子的 3D 组 { group, rimMesh, heroRing, beadsGroup, beads: [] }
  let bondGroup = new THREE.Group();
  let fxGroup = new THREE.Group();
  let kilnLights = [];
  let kilnEmbers = [];
  let rotDiscMap = {};   // "x,y" -> mesh
  let hintArrow = null;
  const sparks3d = [];

  function makeRoundedRectShape(w, h, r) {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  function makeHexShape(rad) {
    const s = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) s.moveTo(px, py); else s.lineTo(px, py);
    }
    s.closePath();
    return s;
  }

  function makeExtrudedBevelBlock(shape, depth, bevelSize, bevelThick) {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: bevelSize,
      bevelThickness: bevelThick
    });
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  function gridToWorld(gx, gy) {
    const wx = (gx - (meta.w - 1) * 0.5) * CELL;
    const wz = (gy - (meta.h - 1) * 0.5) * CELL;
    return { x: wx, z: wz };
  }

  // 构建一整枚封面级 3D 景泰蓝瓷扣
  function buildAtomTile3D(atom) {
    const grp = new THREE.Group();
    const el = atom.el;
    let rimMesh = null;

    // 底部贴槽柔和阴影片
    const ao = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 0.96),
      new THREE.MeshBasicMaterial({ map: shadowDiscTex, transparent: true, opacity: 0.72, depthWrite: false })
    );
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.004;
    grp.add(ao);

    if (el === 'C') {
      // 封面同款：厚壁圆角拉丝黄铜方框 + 乌金黑漆凸面清漆瓷扣！
      const rimGeo = makeExtrudedBevelBlock(makeRoundedRectShape(0.76, 0.76, 0.13), 0.14, 0.025, 0.025);
      rimMesh = new THREE.Mesh(rimGeo, matBrass);
      rimMesh.position.y = 0.02;
      rimMesh.castShadow = true;
      rimMesh.receiveShadow = true;
      grp.add(rimMesh);

      const faceMesh = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.66), tileFaceMats.C);
      faceMesh.position.y = 0.185;
      faceMesh.castShadow = true;
      faceMesh.receiveShadow = true;
      // 用高精顶面贴图铺在方形平面上确保字母不旋转错位
      const topCap = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.65), tileFaceMats.C);
      topCap.rotation.x = -Math.PI / 2;
      topCap.position.y = 0.207;
      grp.add(faceMesh, topCap);
    } else if (el === 'N') {
      // 六棱厚壁拉丝黄铜框 + 朱砂玛瑙釉面
      const rimGeo = makeExtrudedBevelBlock(makeHexShape(0.42), 0.14, 0.022, 0.022);
      rimMesh = new THREE.Mesh(rimGeo, matBrass);
      rimMesh.position.y = 0.02;
      rimMesh.castShadow = true;
      rimMesh.receiveShadow = true;
      grp.add(rimMesh);

      const capGeo = new THREE.CylinderGeometry(0.36, 0.37, 0.04, 6);
      const cap = new THREE.Mesh(capGeo, tileFaceMats.N);
      cap.position.y = 0.185;
      cap.rotation.y = Math.PI / 6;
      grp.add(cap);
      const topPlane = new THREE.Mesh(new THREE.CircleGeometry(0.35, 6), tileFaceMats.N);
      topPlane.rotation.x = -Math.PI / 2;
      topPlane.rotation.z = Math.PI / 6;
      topPlane.position.y = 0.207;
      grp.add(topPlane);
    } else {
      // H（甜白象牙瓷）与 O（哥窑天青冰裂青瓷）：封面同款厚实车削双圈拉丝黄铜圆盘！
      const rad = el === 'O' ? 0.42 : 0.40;
      const bodyGeo = new THREE.CylinderGeometry(rad, rad * 1.03, 0.15, 36);
      rimMesh = new THREE.Mesh(bodyGeo, matBrass);
      rimMesh.position.y = 0.085;
      rimMesh.castShadow = true;
      rimMesh.receiveShadow = true;
      grp.add(rimMesh);

      // 顶部圆润拉丝黄铜唇边环（高光最抓眼的一圈！）
      const lip = new THREE.Mesh(new THREE.TorusGeometry(rad - 0.018, 0.028, 12, 36), matBrass);
      lip.rotation.x = Math.PI / 2;
      lip.position.y = 0.165;
      lip.castShadow = true;
      grp.add(lip);

      // 微鼓清漆瓷釉顶面
      const glaze = new THREE.Mesh(new THREE.CylinderGeometry(rad - 0.032, rad - 0.028, 0.036, 36), tileFaceMats[el]);
      glaze.position.y = 0.165;
      glaze.receiveShadow = true;
      grp.add(glaze);
      const faceDisc = new THREE.Mesh(new THREE.CircleGeometry(rad - 0.035, 36), tileFaceMats[el]);
      faceDisc.rotation.x = -Math.PI / 2;
      faceDisc.position.y = 0.185;
      grp.add(faceDisc);
    }

    // 主控瓷扣底部柔和金色呼吸光环
    let heroRing = null;
    if (atom.hero) {
      heroRing = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.495, 36),
        new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
      );
      heroRing.rotation.x = -Math.PI / 2;
      heroRing.position.y = 0.015;
      grp.add(heroRing);
    }

    // 悬空轨道纯金小珠容器（最多 4 颗，根据剩余自由键实时显示！）
    const beadsGroup = new THREE.Group();
    const beads = [];
    const beadGeo = new THREE.SphereGeometry(0.058, 16, 16);
    for (let k = 0; k < 4; k++) {
      const bm = new THREE.Mesh(beadGeo, matGoldBead);
      bm.castShadow = true;
      bm.visible = false;
      beadsGroup.add(bm);
      beads.push(bm);
    }
    grp.add(beadsGroup);

    return { group: grp, rimMesh: rimMesh, heroRing: heroRing, beads: beads, el: el };
  }

  // 构建 3D 活提点发光金箭
  function buildHintArrow3D() {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.28, 12), matGoldBead);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.x = -0.10;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 14), matGoldBead);
    head.rotation.z = -Math.PI / 2;
    head.position.x = 0.14;
    g.add(shaft, head);
    g.visible = false;
    return g;
  }

  function rebuildLevelScene() {
    while (levelRoot.children.length > 0) levelRoot.remove(levelRoot.children[0]);
    atomMeshes = [];
    kilnLights = [];
    kilnEmbers = [];
    rotDiscMap = {};
    sparks3d.length = 0;

    const lvl = E.LEVELS[currentIdx];
    const bw = meta.w * CELL;
    const bh = meta.h * CELL;
    const framePad = 0.46;

    // 1. 棋盘落桌柔和接触大阴影
    const boardShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(bw + framePad * 2 + 1.1, bh + framePad * 2 + 1.1),
      new THREE.MeshBasicMaterial({ map: shadowDiscTex, transparent: true, opacity: 0.72, depthWrite: false })
    );
    boardShadow.rotation.x = -Math.PI / 2;
    boardShadow.position.set(0.08, 0.003, 0.12);
    levelRoot.add(boardShadow);

    // 2. 厚实精雕圆角胡桃木实木棋盘大底座（封面级倒角边缘！）
    const baseGeo = makeExtrudedBevelBlock(
      makeRoundedRectShape(bw + framePad * 2, bh + framePad * 2, 0.26),
      BOARD_H - 0.04, 0.055, 0.045
    );
    const baseMesh = new THREE.Mesh(baseGeo, matWalnutFrame);
    baseMesh.position.y = 0.04;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    levelRoot.add(baseMesh);

    // 内槽深暗胡桃底板（透出格与格之间锋利深邃的木缝暗沟！）
    const groovePlate = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.04, 0.04, bh + 0.04), matWalnutGroove);
    groovePlate.position.y = BOARD_H + 0.01;
    groovePlate.receiveShadow = true;
    levelRoot.add(groovePlate);

    // 3. 逐格精雕独立倒角胡桃木方块（通路低槽 vs 边界/障碍高木块，棱角高光如封面！）
    const openCellGeo = makeExtrudedBevelBlock(makeRoundedRectShape(0.84, 0.84, 0.05), 0.05, 0.032, 0.025);
    const wallCellGeo = makeExtrudedBevelBlock(makeRoundedRectShape(0.85, 0.85, 0.05), 0.14, 0.034, 0.028);

    for (let y = 0; y < meta.h; y++) {
      for (let x = 0; x < meta.w; x++) {
        const ch = lvl.grid[y][x];
        const pos = gridToWorld(x, y);
        if (ch === '#') {
          const wMesh = new THREE.Mesh(wallCellGeo, matWalnutWall);
          wMesh.position.set(pos.x, BOARD_H + 0.015, pos.z);
          wMesh.castShadow = true;
          wMesh.receiveShadow = true;
          levelRoot.add(wMesh);
        } else {
          const cMesh = new THREE.Mesh(openCellGeo, matWalnutCell);
          cMesh.position.set(pos.x, BOARD_H + 0.012, pos.z);
          cMesh.receiveShadow = true;
          cMesh.castShadow = true;
          levelRoot.add(cMesh);

          // 旋转青铜机关盘
          if (ch === 'R') {
            const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.40, 0.045, 32), matTurntable);
            disc.position.set(pos.x, BOARD_H + 0.095, pos.z);
            disc.receiveShadow = true;
            disc.castShadow = true;
            levelRoot.add(disc);
            rotDiscMap[x + ',' + y] = disc;
          }
        }
      }
    }

    // 4. 边位立体机关：封面同款① 炽热窑火炭缝(kiln) ② 半透明朱砂红玛瑙玉刃(blade)
    (lvl.edges || []).forEach(function (e) {
      const pa = gridToWorld(e.a[0], e.a[1]);
      const pb = gridToWorld(e.b[0], e.b[1]);
      const mx = (pa.x + pb.x) * 0.5;
      const mz = (pa.z + pb.z) * 0.5;
      const isHorizEdge = (e.a[1] === e.b[1]); // 两个左右相邻格，缝是沿 Z 轴的

      if (e.type === 'kiln') {
        // 嵌在木缝深处的发光炭火槽 + 暖橘发光外晕
        const emberMat = new THREE.MeshBasicMaterial({ map: emberTex, color: '#ffad4d' });
        const emberBar = new THREE.Mesh(new THREE.BoxGeometry(isHorizEdge ? 0.11 : 0.78, 0.06, isHorizEdge ? 0.78 : 0.11), emberMat);
        emberBar.position.set(mx, BOARD_H + 0.068, mz);
        levelRoot.add(emberBar);
        const emberHalo = new THREE.Mesh(
          new THREE.PlaneGeometry(isHorizEdge ? 0.42 : 0.92, isHorizEdge ? 0.92 : 0.42),
          new THREE.MeshBasicMaterial({ color: '#ff6a14', transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending })
        );
        emberHalo.rotation.x = -Math.PI / 2;
        emberHalo.position.set(mx, BOARD_H + 0.105, mz);
        levelRoot.add(emberHalo);
        kilnEmbers.push({ mesh: emberBar, halo: emberHalo, x: mx, z: mz, horiz: isHorizEdge });
      } else if (e.type === 'blade') {
        // 封面同款：嵌在木槽里高出格面的半透明朱砂红玛瑙长薄玉刃！
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(isHorizEdge ? 0.085 : 0.78, 0.24, isHorizEdge ? 0.78 : 0.085),
          matBladeJade
        );
        blade.position.set(mx, BOARD_H + 0.18, mz);
        blade.castShadow = true;
        blade.receiveShadow = true;
        levelRoot.add(blade);
        // 玉刃底部微红光带
        const rim = new THREE.Mesh(
          new THREE.BoxGeometry(isHorizEdge ? 0.12 : 0.80, 0.03, isHorizEdge ? 0.80 : 0.12),
          new THREE.MeshBasicMaterial({ color: '#e11d48', transparent: true, opacity: 0.45 })
        );
        rim.position.set(mx, BOARD_H + 0.065, mz);
        levelRoot.add(rim);
      }
    });

    // 5. 3D 瓷扣实例
    state.atoms.forEach(function (a) {
      const obj = buildAtomTile3D(a);
      const p = gridToWorld(a.x, a.y);
      obj.group.position.set(p.x, TILE_BASE_Y, p.z);
      levelRoot.add(obj.group);
      atomMeshes.push(obj);
    });

    // 6. 3D 熔金连键容器、特效火花容器、活提点金箭
    bondGroup = new THREE.Group();
    fxGroup = new THREE.Group();
    hintArrow = buildHintArrow3D();
    levelRoot.add(bondGroup, fxGroup, hintArrow);

    if (kilnEmbers.length > 0) {
      let sx = 0, sz = 0;
      kilnEmbers.forEach(function (ke) { sx += ke.x; sz += ke.z; });
      kilnPointLight.position.set(sx / kilnEmbers.length, BOARD_H + 0.30, sz / kilnEmbers.length);
      kilnPointLight.intensity = 1.6;
    } else {
      kilnPointLight.intensity = 0;
    }

    fitCameraToBoard();
    renderer.shadowMap.needsUpdate = true;
  }

  // 根据棋盘宽高 & 桌面/手机视口比例精密计算最佳微距机位（完整展现 3D 立体角，同时绝不裁切或被 HUD 遮挡！）
  function fitCameraToBoard() {
    const w = Math.max(320, boardWrap.clientWidth || window.innerWidth);
    const h = Math.max(240, boardWrap.clientHeight || window.innerHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    if (!meta) return;
    const bw = meta.w * CELL + 1.35;
    const bh = meta.h * CELL + 1.35;
    const vFovRad = (camera.fov * Math.PI) / 180;
    const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * camera.aspect);

    const isMobile = w < 680;
    // 微距饱满构图：放大棋盘细节（能清晰欣赏冰裂纹与拉丝黄铜倒角！），同时稳避顶部/底部 HUD
    const vertFill = isMobile ? 0.62 : 0.68;
    const horizFill = isMobile ? 0.90 : 0.84;
    const dH = (bh * 0.56) / (Math.tan(vFovRad / 2) * vertFill);
    const dW = (bw * 0.52) / (Math.tan(hFovRad / 2) * horizFill);
    const dist = Math.max(dH, dW, 5.8);

    // 封面同款黄金斜俯角（约 40° 倾斜 + 极轻微偏角呈现右侧倒角厚木边！）
    const elev = isMobile ? 1.08 : 0.94; // 弧度：手机略高俯角易看清格位，电脑约 54° 电影微距感拉满！
    camTarget.set(0, 0.16, isMobile ? -0.18 : -0.16);
    camBasePos.set(
      dist * 0.08,
      Math.sin(elev) * dist + 0.25,
      Math.cos(elev) * dist + camTarget.z
    );
    camera.position.copy(camBasePos);
    camera.lookAt(camTarget);
  }

  window.addEventListener('resize', fitCameraToBoard);

  // =========================================================================
  // 5. 跨页进度同步、HUD、关内交互（完整保留全部学习与零死锁机制！）
  // =========================================================================
  function loadProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (!raw) return;
      const obj = JSON.parse(raw);
      if (obj && obj.day02 && Array.isArray(obj.day02.cleared)) {
        obj.day02.cleared.forEach(function (id) { clearedSet.add(Number(id)); });
      }
    } catch (e) {}
  }

  function saveProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      const obj = raw ? JSON.parse(raw) : {};
      obj.day02 = {
        cleared: Array.from(clearedSet).sort(function (a, b) { return a - b; }),
        lastStage: E.LEVELS[currentIdx].id,
        total: E.LEVELS.length,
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
      if (parts.length >= 3) {
        parts.splice(parts.length - 2, 2, 'index.html');
        u.pathname = parts.join('/');
        u.hash = '';
        u.search = '';
        window.location.href = u.toString();
        return;
      }
    } catch (e) {}
    if (window.history.length > 1) window.history.back();
  }

  const sparkGeo = new THREE.SphereGeometry(0.034, 8, 8);
  function spawnSparksGrid(gx, gy, colorHex, count) {
    const p = gridToWorld(gx, gy);
    for (let i = 0; i < (count || 12); i++) {
      const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: colorHex || '#fde047', transparent: true, opacity: 1 }));
      m.position.set(p.x, TILE_BASE_Y + 0.16, p.z);
      const a = Math.random() * Math.PI * 2;
      const sp = 0.7 + Math.random() * 1.9;
      fxGroup.add(m);
      sparks3d.push({
        mesh: m,
        vx: Math.cos(a) * sp,
        vy: 1.2 + Math.random() * 1.8,
        vz: Math.sin(a) * sp,
        life: 1.0
      });
    }
  }

  function renderStampBar() {
    stampBar.innerHTML = '';
    E.LEVELS.forEach(function (lvl, idx) {
      const b = document.createElement('button');
      b.className = 'stamp-chip' + (idx === currentIdx ? ' active' : '') + (clearedSet.has(lvl.id) ? ' cleared' : '');
      b.innerHTML = '<span class="sf">' + lvl.stamp + '</span><span class="sn">' + lvl.molName + '</span>';
      b.title = '第 ' + lvl.id + ' 关 · ' + lvl.title + '（' + lvl.formula + '）';
      b.onclick = function () { loadLevel(idx); };
      stampBar.appendChild(b);
    });
  }

  function renderGallery() {
    galProg.textContent = '已成器 ' + clearedSet.size + ' / ' + E.LEVELS.length;
    galGrid.innerHTML = '';
    E.LEVELS.forEach(function (lvl, idx) {
      const done = clearedSet.has(lvl.id);
      const card = document.createElement('button');
      card.className = 'gal-card' + (idx === currentIdx ? ' active' : '');
      card.innerHTML =
        '<div class="gal-card-top">' +
          '<span class="gal-card-title">' + lvl.roman + ' · ' + lvl.title + '</span>' +
          '<span class="gal-seal' + (done ? ' done' : '') + '">' + (done ? '已成器 ✓' : ('第 ' + lvl.id + ' 关')) + '</span>' +
        '</div>' +
        '<div class="gal-formula">' + lvl.molName + ' · ' + lvl.formula + '（' + lvl.struct + '）</div>' +
        '<div class="gal-desc">' + lvl.tip + '</div>';
      card.onclick = function () {
        galleryOverlay.classList.add('hidden');
        loadLevel(idx);
      };
      galGrid.appendChild(card);
    });
  }

  function updateHud(customMsg, isWarn) {
    const lvl = E.LEVELS[currentIdx];
    chapLabel.textContent = lvl.id + '/' + E.LEVELS.length + ' · ' + lvl.title + (clearedSet.has(lvl.id) ? ' ✓' : '');
    stepPill.textContent = steps + ' 步 · 巧手 ' + PAR_STEPS[lvl.id];
    statusText.textContent = customMsg || lvl.subtitle;
    statusBar.classList.toggle('warn', !!isWarn);
  }

  function loadLevel(idx) {
    currentIdx = ((idx % E.LEVELS.length) + E.LEVELS.length) % E.LEVELS.length;
    const lvl = E.LEVELS[currentIdx];
    meta = E.buildLevelMeta(lvl);
    state = E.createInitialState(lvl);
    history = [];
    steps = 0;
    won = false;
    anim = null;
    bump = null;
    hintDir = null;
    hintTimer = 0;
    winGlow = 0;
    winPlaque.classList.add('hidden');
    rebuildLevelScene();
    renderStampBar();
    updateHud(lvl.subtitle, false);
    saveProgress();
  }

  function triggerWin() {
    if (won) return;
    won = true;
    winGlow = 0.01;
    const lvl = E.LEVELS[currentIdx];
    clearedSet.add(lvl.id);
    saveProgress();
    renderStampBar();

    const par = PAR_STEPS[lvl.id];
    const starCount = steps <= par + 2 ? 3 : (steps <= par + 7 ? 2 : 1);
    winStamp.textContent = '第' + lvl.roman + '关 · 窑变成器';
    winTitle.textContent = lvl.title + ' · ' + lvl.molName;
    winStars.textContent = '★'.repeat(starCount) + '☆'.repeat(3 - starCount);
    winStruct.textContent = lvl.molName + '  ·  ' + lvl.formula + '  （ ' + lvl.struct + ' ）';
    winWhy.innerHTML = lvl.why;
    winUse.innerHTML = lvl.use;

    const isLast = currentIdx >= E.LEVELS.length - 1;
    btnWinNext.classList.toggle('hidden', isLast);
    btnWinPortal.classList.toggle('hidden', !isLast);
    if (!isLast) {
      const nxt = E.LEVELS[currentIdx + 1];
      btnWinNext.textContent = '第' + nxt.roman + '关 · ' + nxt.title + ' →';
    }
    updateHud('窑变成器！' + lvl.molName + '（' + lvl.formula + '）已收入造物手账', false);
    state.atoms.forEach(function (a) { spawnSparksGrid(a.x, a.y, '#fde047', 12); });
    if (Audio) Audio.playWin();
    setTimeout(function () {
      if (won) winPlaque.classList.remove('hidden');
    }, 520);
  }

  function doMove(dirName) {
    if (won) return;
    const lvl = E.LEVELS[currentIdx];
    const prev = E.cloneState(state);
    const res = E.stepMove(lvl, meta, state, dirName);
    if (!res.moved) {
      const d = E.DIRS[dirName];
      bump = {
        dx: d.dx, dy: d.dy, t: 0, dur: 0.16,
        x: res.blockedAt ? res.blockedAt.x - d.dx * 0.45 : state.atoms[0].x,
        y: res.blockedAt ? res.blockedAt.y - d.dy * 0.45 : state.atoms[0].y
      };
      spawnSparksGrid(bump.x, bump.y, '#fb7185', 8);
      if (Audio) Audio.playBump();
      return;
    }

    history.push(prev);
    steps++;
    hintDir = null;
    hintTimer = 0;

    let rotEv = null;
    let totalBonds = 0;
    Object.keys(res.state.bonds).forEach(function (k) { totalBonds += res.state.bonds[k] || 0; });

    let playedSpecial = false;
    res.events.forEach(function (ev) {
      if (ev.type === 'bond') {
        const a = res.state.atoms[ev.i], b = res.state.atoms[ev.j];
        spawnSparksGrid((a.x + b.x) / 2, (a.y + b.y) / 2, '#fde68a', 10);
        if (Audio) Audio.playBond(totalBonds);
        playedSpecial = true;
      } else if (ev.type === 'kiln') {
        spawnSparksGrid(ev.x, ev.y, '#ff8c24', 16);
        if (Audio) Audio.playKiln(ev.order);
        playedSpecial = true;
      } else if (ev.type === 'slice') {
        spawnSparksGrid(ev.x, ev.y, '#f43f5e', 14);
        if (Audio) Audio.playSlice();
        playedSpecial = true;
      } else if (ev.type === 'rotate') {
        rotEv = ev;
        spawnSparksGrid(ev.pivotX, ev.pivotY, '#facc15', 14);
        if (Audio) Audio.playRotate();
        playedSpecial = true;
      }
    });
    if (!playedSpecial && Audio) Audio.playSlide();

    anim = {
      fromAtoms: prev.atoms.map(function (a) { return { x: a.x, y: a.y }; }),
      toAtoms: res.state.atoms.map(function (a) { return { x: a.x, y: a.y }; }),
      t: 0,
      dur: rotEv ? 0.22 : 0.14,
      rotPivot: rotEv ? { x: rotEv.pivotX, y: rotEv.pivotY } : null
    };
    state = res.state;

    if (res.coWarning) updateHud(lvl.coWarning, true);
    else updateHud(lvl.tip, false);

    if (res.solved) triggerWin();
  }

  function doUndo() {
    if (!history.length) return;
    if (won) {
      won = false;
      winPlaque.classList.add('hidden');
    }
    const prev = history.pop();
    steps = Math.max(0, steps - 1);
    anim = {
      fromAtoms: state.atoms.map(function (a) { return { x: a.x, y: a.y }; }),
      toAtoms: prev.atoms.map(function (a) { return { x: a.x, y: a.y }; }),
      t: 0,
      dur: 0.13,
      rotPivot: null
    };
    state = prev;
    hintDir = null;
    hintTimer = 0;
    const lvl = E.LEVELS[currentIdx];
    const isCo = E.checkCoWarning(lvl, state);
    updateHud(isCo ? lvl.coWarning : lvl.subtitle, isCo);
    if (Audio) Audio.playSlide();
  }

  function requestLiveHint() {
    if (won) return;
    const lvl = E.LEVELS[currentIdx];
    const res = E.solveBFS(lvl, state, 25000);
    if (res.solvable && res.path.length > 0) {
      hintDir = res.path[0];
      hintTimer = 4.5;
      const dn = E.DIRS[hintDir].name;
      updateHud('窑主活提点：试着向【' + dn + '】轻划一步（剩余约 ' + res.path.length + ' 步可成器）', false);
      if (Audio) Audio.playBond(2);
    } else {
      hintDir = null;
      updateHud('此局已入死角！轻点右上角【撤销】退回一两步试试别的方向', true);
      if (Audio) Audio.playBump();
    }
  }

  // 键盘 + 全屏单指滑动 + 鼠标微视差 + 按钮事件
  window.addEventListener('keydown', function (ev) {
    if (!galleryOverlay.classList.contains('hidden')) {
      if (ev.key === 'Escape') galleryOverlay.classList.add('hidden');
      return;
    }
    const k = ev.key.toLowerCase();
    if (k === 'arrowup' || k === 'w') { ev.preventDefault(); doMove('up'); }
    else if (k === 'arrowdown' || k === 's') { ev.preventDefault(); doMove('down'); }
    else if (k === 'arrowleft' || k === 'a') { ev.preventDefault(); doMove('left'); }
    else if (k === 'arrowright' || k === 'd') { ev.preventDefault(); doMove('right'); }
    else if (k === 'z' || k === 'backspace') { ev.preventDefault(); doUndo(); }
    else if (k === 'r') { ev.preventDefault(); loadLevel(currentIdx); }
    else if (k === 'h') { ev.preventDefault(); requestLiveHint(); }
    else if (k === 'enter' && won && currentIdx < E.LEVELS.length - 1) { loadLevel(currentIdx + 1); }
  });

  let dragStart = null;
  let dragMoved = false;
  boardWrap.addEventListener('pointerdown', function (ev) {
    if (ev.button && ev.button !== 0) return;
    dragStart = { x: ev.clientX, y: ev.clientY };
    dragMoved = false;
    try { boardWrap.setPointerCapture(ev.pointerId); } catch (e) {}
  });

  boardWrap.addEventListener('pointermove', function (ev) {
    // 细微手持微视差，转动眼神就能看到黄铜与青瓷釉面的真实高光移动！
    const nx = (ev.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (ev.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    ptrTiltX = nx * 0.24;
    ptrTiltY = ny * 0.14;

    if (!dragStart || dragMoved) return;
    const dx = ev.clientX - dragStart.x;
    const dy = ev.clientY - dragStart.y;
    if (Math.hypot(dx, dy) >= 24) {
      dragMoved = true;
      if (Math.abs(dx) > Math.abs(dy)) doMove(dx > 0 ? 'right' : 'left');
      else doMove(dy > 0 ? 'down' : 'up');
      dragStart = { x: ev.clientX, y: ev.clientY };
      setTimeout(function () { dragMoved = false; }, 140);
    }
  });

  boardWrap.addEventListener('pointerup', function () { dragStart = null; dragMoved = false; });
  boardWrap.addEventListener('pointercancel', function () { dragStart = null; dragMoved = false; });

  document.querySelectorAll('.dkey').forEach(function (btn) {
    btn.addEventListener('click', function () { doMove(btn.getAttribute('data-dir')); });
  });

  document.getElementById('btn-back-portal').addEventListener('click', goPortalHall);
  document.getElementById('btn-prev').addEventListener('click', function () { loadLevel(currentIdx - 1); });
  document.getElementById('btn-next-nav').addEventListener('click', function () { loadLevel(currentIdx + 1); });
  document.getElementById('btn-open-gallery').addEventListener('click', function () {
    renderGallery();
    galleryOverlay.classList.remove('hidden');
  });
  document.getElementById('btn-close-gallery').addEventListener('click', function () { galleryOverlay.classList.add('hidden'); });
  galleryOverlay.addEventListener('click', function (ev) {
    if (ev.target === galleryOverlay) galleryOverlay.classList.add('hidden');
  });
  document.getElementById('btn-hint').addEventListener('click', requestLiveHint);
  document.getElementById('btn-undo').addEventListener('click', doUndo);
  document.getElementById('btn-reset').addEventListener('click', function () { loadLevel(currentIdx); if (Audio) Audio.playSlide(); });
  document.getElementById('btn-mute').addEventListener('click', function () {
    if (!Audio) return;
    const m = Audio.toggleMute();
    this.style.opacity = m ? '0.48' : '1';
  });
  document.getElementById('btn-win-replay').addEventListener('click', function () { loadLevel(currentIdx); });
  btnWinNext.addEventListener('click', function () { loadLevel(currentIdx + 1); });
  btnWinPortal.addEventListener('click', goPortalHall);

  // =========================================================================
  // 6. 3D 实时动画帧循环（流畅瓷扣滑移 + 熔金连键杆 + 轨道金珠 + 窑火呼吸火星）
  // =========================================================================
  const rodGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 14);
  const rivetGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.045, 14);
  const upAxis = new THREE.Vector3(0, 1, 0);

  function sync3DBonds(worldPosArr) {
    while (bondGroup.children.length > 0) bondGroup.remove(bondGroup.children[0]);
    Object.keys(state.bonds).forEach(function (bk) {
      const ord = state.bonds[bk];
      if (!ord) return;
      const parts = bk.split('-');
      const p1 = worldPosArr[Number(parts[0])];
      const p2 = worldPosArr[Number(parts[1])];
      const dx = p2.x - p1.x, dz = p2.z - p1.z;
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len, nz = dx / len;
      const offs = ord === 1 ? [0] : (ord === 2 ? [-0.115, 0.115] : [-0.165, 0, 0.165]);
      const dirVec = new THREE.Vector3(dx, 0, dz).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(upAxis, dirVec);

      offs.forEach(function (off) {
        const mx = (p1.x + p2.x) * 0.5 + nx * off;
        const mz = (p1.z + p2.z) * 0.5 + nz * off;
        const rod = new THREE.Mesh(rodGeo, matGoldRod);
        rod.position.set(mx, TILE_BASE_Y + 0.095, mz);
        rod.scale.set(1, Math.max(0.18, len - 0.52), 1);
        rod.quaternion.copy(quat);
        rod.castShadow = true;
        bondGroup.add(rod);

        // 封面级拉丝黄铜小铆环卡在瓷扣侧沿！
        [-1, 1].forEach(function (s) {
          const rv = new THREE.Mesh(rivetGeo, matBrass);
          rv.position.set(mx + dirVec.x * s * 0.16, TILE_BASE_Y + 0.095, mz + dirVec.z * s * 0.16);
          rv.quaternion.copy(quat);
          bondGroup.add(rv);
        });
      });
    });
  }

  let lastTs = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    const t = now / 1000;

    let shadowDirty = false;
    if (anim) {
      anim.t += dt;
      shadowDirty = true;
      if (anim.t >= anim.dur) anim = null;
    }
    if (bump) {
      bump.t += dt;
      shadowDirty = true;
      if (bump.t >= bump.dur) bump = null;
    }
    if (hintTimer > 0) {
      hintTimer = Math.max(0, hintTimer - dt);
      if (hintTimer === 0) hintDir = null;
    }
    if (won && winGlow < 1) winGlow = Math.min(1, winGlow + dt * 2.2);

    // 丝滑微视差
    curTiltX += (ptrTiltX - curTiltX) * Math.min(1, dt * 6);
    curTiltY += (ptrTiltY - curTiltY) * Math.min(1, dt * 6);
    camera.position.set(camBasePos.x + curTiltX, camBasePos.y - curTiltY * 0.4, camBasePos.z + curTiltY);
    camera.lookAt(camTarget);

    // 计算每个瓷扣当前世界坐标
    let ease = 1;
    if (anim) {
      const p = Math.min(1, anim.t / anim.dur);
      ease = 1 - Math.pow(1 - p, 3);
    }
    let bOffX = 0, bOffZ = 0;
    if (bump) {
      const p = Math.min(1, bump.t / bump.dur);
      const wave = Math.sin(p * Math.PI) * 0.15;
      bOffX = bump.dx * wave;
      bOffZ = bump.dy * wave;
    }

    const heroGroups = E.getConnectedGroups(state);
    const heroSet = new Set(heroGroups.find(function (g) {
      return g.some(function (i) { return state.atoms[i].hero; });
    }) || [0]);

    const worldPosArr = [];
    state.atoms.forEach(function (a, i) {
      let gx = a.x, gy = a.y;
      if (anim) {
        const fa = anim.fromAtoms[i], ta = anim.toAtoms[i];
        gx = fa.x + (ta.x - fa.x) * ease;
        gy = fa.y + (ta.y - fa.y) * ease;
      }
      const p = gridToWorld(gx, gy);
      if (bump && heroSet.has(i)) {
        p.x += bOffX;
        p.z += bOffZ;
      }
      worldPosArr.push(p);

      const obj = atomMeshes[i];
      if (!obj) return;
      const lift = won ? (0.04 + Math.sin(t * 3.5 + i) * 0.015) : 0;
      obj.group.position.set(p.x, TILE_BASE_Y + lift, p.z);

      const free = E.freeValence(state, i);
      const isFull = (free === 0);
      if (obj.rimMesh) {
        obj.rimMesh.material = isFull ? matBrassFull : matBrass;
      }
      if (obj.heroRing) {
        obj.heroRing.visible = !won;
        const sc = 1 + Math.sin(t * 3.8) * 0.05;
        obj.heroRing.scale.set(sc, sc, 1);
      }

      // 悬空纯金小珠环绕轨道（像封面 H 瓷扣上方那颗 3D 亮金珠！）
      for (let k = 0; k < 4; k++) {
        const bm = obj.beads[k];
        if (k < free) {
          bm.visible = true;
          const ang = t * 1.45 + (k * Math.PI * 2) / free - Math.PI / 2;
          const rad = obj.el === 'C' ? 0.50 : 0.48;
          bm.position.set(
            Math.cos(ang) * rad,
            0.13 + Math.sin(t * 3.2 + k) * 0.025,
            Math.sin(ang) * rad
          );
        } else {
          bm.visible = false;
        }
      }
    });

    // 同步 3D 熔金双/三连键杆
    sync3DBonds(worldPosArr);

    // 旋转青铜转盘微动
    if (anim && anim.rotPivot) {
      const key = anim.rotPivot.x + ',' + anim.rotPivot.y;
      if (rotDiscMap[key]) rotDiscMap[key].rotation.y = -ease * (Math.PI / 2);
    }

    // 窑火呼吸光影 + 间歇微小升腾火星
    if (kilnEmbers.length > 0) {
      kilnPointLight.intensity = 1.35 + Math.sin(t * 7.5) * 0.35 + Math.cos(t * 12.2) * 0.14;
      kilnEmbers.forEach(function (ke, idx) {
        if (ke.halo) ke.halo.material.opacity = 0.24 + Math.sin(t * 6.5 + idx) * 0.10;
      });
    }
    if (kilnEmbers.length > 0 && Math.random() < 0.22) {
      const ke = kilnEmbers[Math.floor(Math.random() * kilnEmbers.length)];
      const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: '#ffad33', transparent: true, opacity: 0.9 }));
      m.scale.setScalar(0.55);
      m.position.set(
        ke.x + (ke.horiz ? (Math.random() - 0.5) * 0.08 : (Math.random() - 0.5) * 0.65),
        BOARD_H + 0.10,
        ke.z + (ke.horiz ? (Math.random() - 0.5) * 0.65 : (Math.random() - 0.5) * 0.08)
      );
      fxGroup.add(m);
      sparks3d.push({ mesh: m, vx: (Math.random() - 0.5) * 0.2, vy: 0.65 + Math.random() * 0.55, vz: (Math.random() - 0.5) * 0.2, life: 0.85 });
    }

    // 活提点 3D 发光金箭
    if (hintArrow) {
      if (hintDir && hintTimer > 0) {
        let hi = 0;
        for (let i = 0; i < state.atoms.length; i++) if (state.atoms[i].hero) { hi = i; break; }
        const hp = worldPosArr[hi];
        const d = E.DIRS[hintDir];
        const bob = Math.sin(t * 7.2) * 0.08;
        hintArrow.visible = true;
        hintArrow.position.set(hp.x + d.dx * (0.64 + bob), TILE_BASE_Y + 0.26, hp.z + d.dy * (0.64 + bob));
        hintArrow.rotation.y = Math.atan2(-d.dy, d.dx);
      } else {
        hintArrow.visible = false;
      }
    }

    // 更新 3D 火花粒子
    for (let i = sparks3d.length - 1; i >= 0; i--) {
      const s = sparks3d[i];
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.vy -= 2.4 * dt;
      s.life -= dt * 1.65;
      s.mesh.material.opacity = Math.max(0, s.life);
      s.mesh.scale.setScalar(Math.max(0.05, s.life));
      if (s.life <= 0) {
        fxGroup.remove(s.mesh);
        s.mesh.material.dispose();
        sparks3d.splice(i, 1);
      }
    }

    // 浮尘微动
    dustPoints.rotation.y = t * 0.025;

    if (shadowDirty) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }

  // 启动并读取 URL Hash (#stage=N)
  loadProgress();
  let startIdx = 0;
  try {
    const m = (window.location.hash || '').match(/stage=(\d+)/);
    if (m) {
      const n = Number(m[1]);
      if (n >= 1 && n <= E.LEVELS.length) startIdx = n - 1;
    }
  } catch (e) {}
  loadLevel(startIdx);
  requestAnimationFrame(animate);
})();
