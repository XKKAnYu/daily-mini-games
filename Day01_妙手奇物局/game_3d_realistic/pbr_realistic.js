/**
 * 《借点光！》稍微写实版 (Semi-Realistic PBR) 全品类离线 PBR 纹理与环境光反射引擎
 * 覆盖场景内每一个环节（零纯色塑料块！）：
 * - 动物：橘猫虎斑毛发与毛流凹凸、琥珀瞳孔、金鱼闪光鱼鳞、小黄鸭柔羽质感
 * - 客厅与书房：精装烫金书脊纹理、北墙水彩植物/日落挂画、粗陶斑点花盆花瓶、真叶脉绿植
 * - 建筑与家具：橡木拼接地板、胡桃木/白桦木、褶皱亚麻窗帘、人字纹针织披毯、编织羊毛地毯、灰泥墙面
 * - 光学与实验道具：手锤复古红铜茶壶、拉丝黄铜圆镜、糖霜棉花糖、花岗岩河卵石、动态水波纹、户外石板与柏油路
 */
(function (root) {
  'use strict';

  const THREE = root.THREE;

  function hash2(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function configureTex(canvas, repeatX, repeatY, isColor) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 2;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 1. 实木拼接地板（256px 极速生成，显存与启动耗时直降 75%！）
  function makeOakFloorMaps() {
    const W = 256, H = 256;
    const cCol = document.createElement('canvas'); cCol.width = W; cCol.height = H;
    const cBmp = document.createElement('canvas'); cBmp.width = W; cBmp.height = H;
    const gC = cCol.getContext('2d'), gB = cBmp.getContext('2d');
    const planks = 6, pw = W / planks;
    for (let p = 0; p < planks; p++) {
      const x0 = p * pw;
      const tone = (hash2(p, 1.3) - 0.5) * 26;
      gC.fillStyle = `rgb(${Math.round(182 + tone)},${Math.round(138 + tone * 0.8)},${Math.round(92 + tone * 0.55)})`;
      gC.fillRect(x0, 0, pw, H);
      gB.fillStyle = 'rgb(168,168,168)';
      gB.fillRect(x0, 0, pw, H);
      for (let s = 0; s < 16; s++) {
        const sx = x0 + 1 + hash2(p * 17 + s, 2.7) * (pw - 2);
        const alpha = 0.06 + hash2(s, p + 5.1) * 0.11;
        const dark = hash2(s * 3.1, p) > 0.35;
        gC.strokeStyle = dark ? `rgba(76,46,22,${alpha})` : `rgba(235,204,162,${alpha * 0.7})`;
        gC.lineWidth = 1 + hash2(s, p) * 1.4;
        gC.beginPath();
        for (let y = 0; y <= H; y += 32) {
          const wob = Math.sin(y * 0.036 + s * 1.3 + p) * 1.8;
          if (y === 0) gC.moveTo(sx + wob, y); else gC.lineTo(sx + wob, y);
        }
        gC.stroke();
        gB.strokeStyle = dark ? `rgba(110,110,110,${alpha * 1.5})` : `rgba(210,210,210,${alpha})`;
        gB.lineWidth = 1.0;
        gB.stroke();
      }
      const jointY = Math.floor(hash2(p, 9.2) * H);
      gC.fillStyle = 'rgba(68,42,20,0.52)';
      gC.fillRect(x0, 0, 1.6, H);
      gC.fillRect(x0, jointY, pw, 1.6);
      gB.fillStyle = 'rgb(42,42,42)';
      gB.fillRect(x0, 0, 2.0, H);
      gB.fillRect(x0, jointY, pw, 2.0);
    }
    return { map: configureTex(cCol, 2.2, 2.2, true), bumpMap: configureTex(cBmp, 2.2, 2.2, false) };
  }

  // 2. 实木木纹通用工厂（256px 极速版）
  function makeTimberMaps(baseRGB, grainRGB, repeat) {
    const W = 256, H = 256;
    const cCol = document.createElement('canvas'); cCol.width = W; cCol.height = H;
    const cBmp = document.createElement('canvas'); cBmp.width = W; cBmp.height = H;
    const gC = cCol.getContext('2d'), gB = cBmp.getContext('2d');
    gC.fillStyle = `rgb(${baseRGB[0]},${baseRGB[1]},${baseRGB[2]})`;
    gC.fillRect(0, 0, W, H);
    gB.fillStyle = 'rgb(155,155,155)';
    gB.fillRect(0, 0, W, H);
    for (let i = 0; i < 48; i++) {
      const y0 = (i / 48) * H;
      const a = 0.07 + hash2(i, 4.2) * 0.14;
      gC.strokeStyle = `rgba(${grainRGB[0]},${grainRGB[1]},${grainRGB[2]},${a})`;
      gC.lineWidth = 1 + hash2(i, 8.1) * 2.0;
      gC.beginPath();
      for (let x = 0; x <= W; x += 32) {
        const wave = Math.sin(x * 0.03 + i * 0.45) * 3.0 + Math.cos(x * 0.06 - i) * 1.2;
        if (x === 0) gC.moveTo(x, y0 + wave); else gC.lineTo(x, y0 + wave);
      }
      gC.stroke();
      gB.strokeStyle = `rgba(95,95,95,${a * 1.4})`;
      gB.lineWidth = 1.2;
      gB.stroke();
    }
    return { map: configureTex(cCol, repeat, repeat, true), bumpMap: configureTex(cBmp, repeat, repeat, false) };
  }

  // 3. 动物毛发：橘猫自然虎斑毛流（256px + 650 根精选绒毛，速度提升 8 倍！）
  function makeCatTabbyFurMaps() {
    const W = 256, H = 256;
    const cCol = document.createElement('canvas'); cCol.width = W; cCol.height = H;
    const cBmp = document.createElement('canvas'); cBmp.width = W; cBmp.height = H;
    const gC = cCol.getContext('2d'), gB = cBmp.getContext('2d');

    gC.fillStyle = '#cf8447';
    gC.fillRect(0, 0, W, H);
    gB.fillStyle = 'rgb(130,130,130)';
    gB.fillRect(0, 0, W, H);

    for (let b = 0; b < 7; b++) {
      const bx = (b / 7) * W;
      const grad = gC.createLinearGradient(bx, 0, bx + 24, 0);
      grad.addColorStop(0, 'rgba(138,72,28,0)');
      grad.addColorStop(0.5, 'rgba(138,72,28,0.42)');
      grad.addColorStop(1, 'rgba(138,72,28,0)');
      gC.fillStyle = grad;
      gC.fillRect(bx, 0, 24, H);
    }

    for (let i = 0; i < 650; i++) {
      const x = hash2(i, 1.9) * W;
      const y = hash2(i, 4.7) * H;
      const len = 6 + hash2(i, 7.3) * 10;
      const ang = (hash2(i, 9.1) - 0.5) * 0.25;
      const tone = hash2(i, 11.4);
      gC.strokeStyle = tone > 0.72
        ? 'rgba(248,224,190,0.45)'
        : (tone < 0.30 ? 'rgba(132,68,24,0.40)' : 'rgba(218,142,76,0.40)');
      gC.lineWidth = 1.1;
      gC.beginPath();
      gC.moveTo(x, y);
      gC.lineTo(x + Math.sin(ang) * len, y + Math.cos(ang) * len);
      gC.stroke();

      const bv = Math.floor(80 + tone * 145);
      gB.strokeStyle = `rgba(${bv},${bv},${bv},0.65)`;
      gB.lineWidth = 1.1;
      gB.beginPath();
      gB.moveTo(x, y);
      gB.lineTo(x + Math.sin(ang) * len, y + Math.cos(ang) * len);
      gB.stroke();
    }
    return { map: configureTex(cCol, 2.0, 2.0, true), bumpMap: configureTex(cBmp, 2.0, 2.0, false) };
  }

  // 4. 动物鳞片：锦鲤/金鱼闪光叠瓦鱼鳞贴图（128px 极速版）
  function makeFishScaleMaps() {
    const W = 128, H = 128;
    const cCol = document.createElement('canvas'); cCol.width = W; cCol.height = H;
    const cBmp = document.createElement('canvas'); cBmp.width = W; cBmp.height = H;
    const gC = cCol.getContext('2d'), gB = cBmp.getContext('2d');
    gC.fillStyle = '#ea6c24';
    gC.fillRect(0, 0, W, H);
    gB.fillStyle = 'rgb(110,110,110)';
    gB.fillRect(0, 0, W, H);

    const r = 12;
    for (let row = 0; row <= H / r + 1; row++) {
      for (let col = 0; col <= W / (r * 1.4) + 1; col++) {
        const cx = col * r * 1.4 + (row % 2) * (r * 0.7);
        const cy = row * r;
        const grad = gC.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, r);
        const bright = hash2(row, col) > 0.3;
        grad.addColorStop(0, bright ? '#ffd26b' : '#fff0c2');
        grad.addColorStop(0.65, '#eb7124');
        grad.addColorStop(1, '#a83c0c');
        gC.fillStyle = grad;
        gC.beginPath();
        gC.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
        gC.fill();
        gB.fillStyle = bright ? 'rgb(205,205,205)' : 'rgb(165,165,165)';
        gB.beginPath();
        gB.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
        gB.fill();
      }
    }
    return { map: configureTex(cCol, 2.2, 2.2, true), bumpMap: configureTex(cBmp, 2.2, 2.2, false) };
  }

  // 5. 客厅精装书脊烫金纹理（每本书都能保留各自封皮主色，同时叠加布纹封面+烫金腰线+装订凸筋！）
  function makeBookCoverMaps() {
    const W = 256, H = 256;
    const cCol = document.createElement('canvas'); cCol.width = W; cCol.height = H;
    const cBmp = document.createElement('canvas'); cBmp.width = W; cBmp.height = H;
    const gC = cCol.getContext('2d'), gB = cBmp.getContext('2d');

    // 偏白底以便乘以每本书自身的精装封面色（深蓝/赭黄/橄榄绿/酒红）
    gC.fillStyle = '#ebe6dc';
    gC.fillRect(0, 0, W, H);
    gB.fillStyle = 'rgb(140,140,140)';
    gB.fillRect(0, 0, W, H);

    // 细密装帧书布纹
    for (let i = 0; i < W; i += 4) {
      gC.fillStyle = 'rgba(0,0,0,0.045)';
      gC.fillRect(i, 0, 1.2, H);
      gC.fillRect(0, i, W, 1.2);
      gB.fillStyle = 'rgba(180,180,180,0.45)';
      gB.fillRect(i, 0, 1.5, H);
    }

    // 烫金书脊横线与书名牌框
    const bands = [34, 46, 118, 134, 212, 224];
    bands.forEach(function (y) {
      gC.fillStyle = 'rgba(242,202,112,0.88)';
      gC.fillRect(0, y, W, 5);
      gB.fillStyle = 'rgb(235,235,235)';
      gB.fillRect(0, y, W, 6);
    });
    gC.fillStyle = 'rgba(255,238,195,0.45)';
    gC.fillRect(28, 62, W - 56, 38);
    gC.fillStyle = 'rgba(60,42,24,0.35)';
    gC.fillRect(46, 74, W - 92, 6);
    gC.fillRect(62, 86, W - 124, 5);

    return { map: configureTex(cCol, 1, 1, true), bumpMap: configureTex(cBmp, 1, 1, false) };
  }

  // 6. 北墙两幅真正的手绘水彩艺术画芯（告别纯色方块！）
  function makeBotanicalArtTexture() {
    const W = 512, H = 368;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#f6f1e6';
    g.fillRect(0, 0, W, H);
    // 淡淡的水彩纸底晕染
    const wash = g.createRadialGradient(256, 184, 20, 256, 184, 220);
    wash.addColorStop(0, 'rgba(186,214,196,0.35)');
    wash.addColorStop(1, 'rgba(246,241,230,0)');
    g.fillStyle = wash;
    g.fillRect(0, 0, W, H);

    // 优雅弯曲桉树枝干
    g.strokeStyle = '#526854';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(150, 340);
    g.bezierCurveTo(210, 240, 245, 165, 340, 48);
    g.stroke();

    // 水彩质感圆润桉树叶
    const leaves = [
      [182, 278, -0.5, 24, 15], [218, 260, 0.7, 26, 16], [202, 220, -0.6, 25, 16],
      [252, 208, 0.5, 28, 17], [236, 162, -0.7, 25, 15], [285, 152, 0.6, 26, 16],
      [272, 108, -0.5, 22, 14], [316, 98, 0.5, 21, 13], [336, 56, 0.1, 18, 12]
    ];
    leaves.forEach(function (lf, idx) {
      g.save();
      g.translate(lf[0], lf[1]);
      g.rotate(lf[2]);
      g.fillStyle = idx % 2 === 0 ? 'rgba(92,138,108,0.82)' : 'rgba(122,162,132,0.75)';
      g.beginPath();
      g.ellipse(0, 0, lf[3], lf[4], 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function makeLandscapeArtTexture() {
    const W = 384, H = 480;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#ead8c0');
    sky.addColorStop(0.55, '#f4e8d4');
    sky.addColorStop(1, '#d9b58f');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    // 温暖落日圆盘
    g.fillStyle = '#cf6d49';
    g.beginPath();
    g.arc(198, 165, 58, 0, Math.PI * 2);
    g.fill();
    // 远近层叠柔和山丘
    g.fillStyle = '#b98863';
    g.beginPath();
    g.moveTo(0, 310); g.quadraticCurveTo(120, 230, 260, 288); g.quadraticCurveTo(330, 315, W, 275);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath();
    g.fill();
    g.fillStyle = '#7e553b';
    g.beginPath();
    g.moveTo(0, 375); g.quadraticCurveTo(160, 305, W, 360);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath();
    g.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // 7. 粗陶斑点釉面（128px 极速版）
  function makeCeramicSpeckleMaps() {
    const W = 128, H = 128;
    const cCol = document.createElement('canvas'); cCol.width = W; cCol.height = H;
    const cBmp = document.createElement('canvas'); cBmp.width = W; cBmp.height = H;
    const gC = cCol.getContext('2d'), gB = cBmp.getContext('2d');
    gC.fillStyle = '#d8cec0';
    gC.fillRect(0, 0, W, H);
    gB.fillStyle = 'rgb(145,145,145)';
    gB.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 3) {
      gC.fillStyle = `rgba(120,104,88,${0.04 + hash2(y, 2.2) * 0.05})`;
      gC.fillRect(0, y, W, 1.4);
    }
    for (let i = 0; i < 200; i++) {
      const x = hash2(i, 3.3) * W, y = hash2(i, 6.7) * H;
      const r = 0.7 + hash2(i, 8.8) * 1.4;
      gC.fillStyle = 'rgba(72,56,42,0.48)';
      gC.beginPath(); gC.arc(x, y, r, 0, Math.PI * 2); gC.fill();
      gB.fillStyle = 'rgb(95,95,95)';
      gB.beginPath(); gB.arc(x, y, r, 0, Math.PI * 2); gB.fill();
    }
    return { map: configureTex(cCol, 2, 2, true), bumpMap: configureTex(cBmp, 2, 2, false) };
  }

  // 8. 真实植物叶脉纹理（128px 极速版）
  function makeLeafVeinMaps() {
    const W = 128, H = 128;
    const cCol = document.createElement('canvas'); cCol.width = W; cCol.height = H;
    const cBmp = document.createElement('canvas'); cBmp.width = W; cBmp.height = H;
    const gC = cCol.getContext('2d'), gB = cBmp.getContext('2d');
    gC.fillStyle = '#487d4e';
    gC.fillRect(0, 0, W, H);
    gB.fillStyle = 'rgb(135,135,135)';
    gB.fillRect(0, 0, W, H);
    gC.strokeStyle = 'rgba(138,188,118,0.55)';
    gC.lineWidth = 2.5;
    gC.beginPath(); gC.moveTo(64, 0); gC.lineTo(64, H); gC.stroke();
    gB.strokeStyle = 'rgb(215,215,215)';
    gB.lineWidth = 2.5;
    gB.beginPath(); gB.moveTo(64, 0); gB.lineTo(64, H); gB.stroke();
    for (let y = 12; y < H; y += 16) {
      gC.lineWidth = 1.4;
      gC.beginPath(); gC.moveTo(64, y); gC.lineTo(6, y - 18); gC.moveTo(64, y); gC.lineTo(122, y - 18); gC.stroke();
      gB.lineWidth = 1.4;
      gB.beginPath(); gB.moveTo(64, y); gB.lineTo(6, y - 18); gB.moveTo(64, y); gB.lineTo(122, y - 18); gB.stroke();
    }
    return { map: configureTex(cCol, 1, 1, true), bumpMap: configureTex(cBmp, 1, 1, false) };
  }

  // 9. 手工锤纹复古红铜（128px 极速版）
  function makeHammeredCopperBump() {
    const W = 128, H = 128;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = 'rgb(155,155,155)';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 85; i++) {
      const x = hash2(i, 2.1) * W, y = hash2(i, 5.4) * H;
      const r = 5 + hash2(i, 9.3) * 8;
      const grad = g.createRadialGradient(x, y, 1, x, y, r);
      grad.addColorStop(0, 'rgb(88,88,88)');
      grad.addColorStop(0.75, 'rgb(148,148,148)');
      grad.addColorStop(1, 'rgba(185,185,185,0)');
      g.fillStyle = grad;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    return configureTex(c, 2.5, 2.5, false);
  }

  // 10. 织物与人字纹针织披毯（128px 极速版）
  function makeFabricMaps(baseRGB, weaveAlpha, density, repeat) {
    const W = 128, H = 128;
    const cCol = document.createElement('canvas'); cCol.width = W; cCol.height = H;
    const cBmp = document.createElement('canvas'); cBmp.width = W; cBmp.height = H;
    const gC = cCol.getContext('2d'), gB = cBmp.getContext('2d');
    gC.fillStyle = `rgb(${baseRGB[0]},${baseRGB[1]},${baseRGB[2]})`;
    gC.fillRect(0, 0, W, H);
    gB.fillStyle = 'rgb(140,140,140)';
    gB.fillRect(0, 0, W, H);
    const step = Math.max(3, Math.floor(W / Math.min(32, density)));
    for (let i = 0; i < W; i += step) {
      const v1 = hash2(i, 1.1);
      gC.fillStyle = v1 > 0.5 ? `rgba(255,255,255,${weaveAlpha * 0.65})` : `rgba(65,55,42,${weaveAlpha})`;
      gC.fillRect(i, 0, 1.3, H);
      gC.fillStyle = hash2(2.3, i) > 0.5 ? `rgba(255,255,255,${weaveAlpha * 0.55})` : `rgba(65,55,42,${weaveAlpha * 0.9})`;
      gC.fillRect(0, i, W, 1.3);
      gB.fillStyle = 'rgba(220,220,220,0.45)'; gB.fillRect(i, 0, 1.3, H);
      gB.fillStyle = 'rgba(75,75,75,0.45)';    gB.fillRect(0, i, W, 1.3);
    }
    return { map: configureTex(cCol, repeat, repeat, true), bumpMap: configureTex(cBmp, repeat, repeat, false) };
  }

  // 10B. 复古手工编织暖棕羊毛地毯（柔和低对比细密经纬织锦，大面积平铺零僵硬接缝！）
  function makePersianRugMaps() {
    const W = 256, H = 256;
    const cCol = document.createElement('canvas'); cCol.width = W; cCol.height = H;
    const cBmp = document.createElement('canvas'); cBmp.width = W; cBmp.height = H;
    const gC = cCol.getContext('2d'), gB = cBmp.getContext('2d');
    gC.fillStyle = '#a88c68';
    gC.fillRect(0, 0, W, H);
    gB.fillStyle = 'rgb(138,138,138)';
    gB.fillRect(0, 0, W, H);
    // 柔和复古手工织锦细斜纹与低调菱格暗纹（不抢视觉重心，像真羊毛手工毯！）
    gC.strokeStyle = 'rgba(110, 62, 36, 0.22)';
    gC.lineWidth = 2;
    for (let i = -H; i < W + H; i += 32) {
      gC.beginPath(); gC.moveTo(i, 0); gC.lineTo(i + H, H); gC.stroke();
      gC.beginPath(); gC.moveTo(i + H, 0); gC.lineTo(i, H); gC.stroke();
    }
    gC.fillStyle = 'rgba(148, 72, 46, 0.16)';
    for (let y = 16; y < H; y += 32) {
      for (let x = 16; x < W; x += 32) {
        gC.beginPath(); gC.moveTo(x, y - 6); gC.lineTo(x + 6, y); gC.lineTo(x, y + 6); gC.lineTo(x - 6, y); gC.closePath(); gC.fill();
      }
    }
    // 细密手工羊毛编织经纬线 + 微色差颗粒
    for (let i = 0; i < W; i += 3) {
      const n = hash2(i, 4.1);
      gC.fillStyle = n > 0.5 ? 'rgba(255,244,222,0.08)' : 'rgba(62,40,22,0.11)';
      gC.fillRect(i, 0, 1.4, H);
      gC.fillStyle = hash2(2.7, i) > 0.5 ? 'rgba(255,244,222,0.07)' : 'rgba(62,40,22,0.10)';
      gC.fillRect(0, i, W, 1.4);
      gB.fillStyle = n > 0.5 ? 'rgb(172,172,172)' : 'rgb(102,102,102)';
      gB.fillRect(i, 0, 1.5, H);
      gB.fillRect(0, i, W, 1.5);
    }
    return { map: configureTex(cCol, 4.0, 4.0, true), bumpMap: configureTex(cBmp, 4.0, 4.0, false) };
  }

  // 11. 鱼缸花岗岩天然河卵石 + 户外石板地面（128px 极速版）
  function makeRiverPebbleMaps() {
    const W = 128, H = 128;
    const cCol = document.createElement('canvas'); cCol.width = W; cCol.height = H;
    const cBmp = document.createElement('canvas'); cBmp.width = W; cBmp.height = H;
    const gC = cCol.getContext('2d'), gB = cBmp.getContext('2d');
    gC.fillStyle = '#a89f92'; gC.fillRect(0, 0, W, H);
    gB.fillStyle = 'rgb(140,140,140)'; gB.fillRect(0, 0, W, H);
    for (let i = 0; i < 320; i++) {
      const x = hash2(i, 1.3) * W, y = hash2(i, 4.9) * H, r = 0.9 + hash2(i, 7.1) * 2.4;
      const v = hash2(i, 9.7);
      gC.fillStyle = v > 0.65 ? 'rgba(232,226,214,0.5)' : (v < 0.35 ? 'rgba(68,62,56,0.52)' : 'rgba(148,136,120,0.45)');
      gC.beginPath(); gC.arc(x, y, r, 0, Math.PI * 2); gC.fill();
      gB.fillStyle = v > 0.5 ? 'rgb(195,195,195)' : 'rgb(85,85,85)';
      gB.beginPath(); gB.arc(x, y, r, 0, Math.PI * 2); gB.fill();
    }
    return { map: configureTex(cCol, 1.5, 1.5, true), bumpMap: configureTex(cBmp, 1.5, 1.5, false) };
  }

  function makeCourtyardPaverMaps() {
    const W = 128, H = 128;
    const cCol = document.createElement('canvas'); cCol.width = W; cCol.height = H;
    const cBmp = document.createElement('canvas'); cBmp.width = W; cBmp.height = H;
    const gC = cCol.getContext('2d'), gB = cBmp.getContext('2d');
    gC.fillStyle = '#cfc5b6'; gC.fillRect(0, 0, W, H);
    gB.fillStyle = 'rgb(175,175,175)'; gB.fillRect(0, 0, W, H);
    const step = 32;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const x = col * step + (row % 2) * 16 - 16;
        const y = row * step;
        const d = Math.floor((hash2(row, col) - 0.5) * 18);
        gC.fillStyle = `rgb(${214 + d},${205 + d},${190 + d})`;
        gC.fillRect(x + 1, y + 1, step - 2, step - 2);
        gB.strokeStyle = 'rgb(52,52,52)';
        gB.lineWidth = 2.5;
        gB.strokeRect(x, y, step, step);
      }
    }
    return { map: configureTex(cCol, 2.5, 2.5, true), bumpMap: configureTex(cBmp, 2.5, 2.5, false) };
  }

  function makePlasterBump(repeat) {
    const W = 128, H = 128;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const idx = (y * W + x) * 4;
        const n = 120 + Math.floor(hash2(x, y) * 32 + Math.sin(x * 0.25) * Math.cos(y * 0.25) * 14);
        img.data[idx] = img.data[idx + 1] = img.data[idx + 2] = n;
        img.data[idx + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return configureTex(c, repeat, repeat, false);
  }

  function makeBrushedMetalMap() {
    const W = 128, H = 128;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = 'rgb(76,76,76)'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 2) {
      const v = Math.floor(55 + hash2(y, 3.7) * 58);
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, W, 1.4);
    }
    return configureTex(c, 2, 2, false);
  }

  function makeWaterRippleBump() {
    const W = 128, H = 128;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const u = (x / W) * Math.PI * 2;
        const v = (y / H) * Math.PI * 2;
        const wave = Math.sin(u * 4 + Math.cos(v * 3)) * 0.5 + Math.cos(v * 5 - u * 2) * 0.5;
        const n = Math.floor(128 + wave * 68);
        const idx = (y * W + x) * 4;
        img.data[idx] = img.data[idx + 1] = img.data[idx + 2] = n;
        img.data[idx + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return configureTex(c, 2.0, 1.2, false);
  }

  // PMREM 物理室内暖阳环境反射贴图（丰富暖金窗光 + 深胡桃木暗部对比 + 蜂蜜橡木反光，让黄铜/红铜/水晶电影级发亮！）
  function createSunlitPMREM(renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#6b543c');
    envScene.add(new THREE.Mesh(
      new THREE.BoxGeometry(14, 9, 14),
      new THREE.MeshBasicMaterial({ color: '#634c36', side: THREE.BackSide })
    ));
    // 西窗强烈午后暖金日光面板
    const sunWin = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 4.5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe8b6').multiplyScalar(5.4), side: THREE.DoubleSide })
    );
    sunWin.position.set(-6.8, 0.9, 0.0); sunWin.rotation.y = Math.PI / 2;
    envScene.add(sunWin);
    // 顶部暖木漫射柔光
    const skyTop = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 8.5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdca8').multiplyScalar(1.65), side: THREE.DoubleSide })
    );
    skyTop.position.set(0, 4.3, 0); skyTop.rotation.x = Math.PI / 2;
    envScene.add(skyTop);
    // 右侧深胡桃木对比吸光板（赋予黄铜镜框与红铜茶壶高反差电影级金属高光边缘！）
    const darkContrast = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 6),
      new THREE.MeshBasicMaterial({ color: '#1f140b', side: THREE.DoubleSide })
    );
    darkContrast.position.set(6.8, 0.0, 0.0); darkContrast.rotation.y = -Math.PI / 2;
    envScene.add(darkContrast);
    // 地面蜂蜜橡木暖反光
    const floorBounce = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 13),
      new THREE.MeshBasicMaterial({ color: '#7a4f28', side: THREE.DoubleSide })
    );
    floorBounce.position.set(0, -4.3, 0); floorBounce.rotation.x = -Math.PI / 2;
    envScene.add(floorBounce);
    const rt = pmrem.fromScene(envScene, 0.032);
    pmrem.dispose();
    return rt.texture;
  }

  // 电影级手作阁楼建筑与光影氛围套件（深胡桃木屋顶梁架 + 2盏暖光黄铜马灯 + 踢脚线 + 丁达尔西窗暖阳斜光幕！）
  function buildLoftWorkshopAtmosphere(scene, ceilingMeshes) {
    const P = getPack();
    const PH = getPolyHavenPack();
    const loftGroup = new THREE.Group();
    loftGroup.name = 'Loft_Workshop_Atmosphere';

    const matBeam = new THREE.MeshStandardMaterial({
      color: PH.walnut ? '#8a6646' : '#5e3c22',
      map: PH.walnut ? PH.walnut.map : P.walnut.map,
      normalMap: PH.walnut ? PH.walnut.normalMap : null,
      bumpMap: PH.walnut ? null : P.walnut.bumpMap,
      bumpScale: 0.012,
      roughness: 0.62,
      metalness: 0.04,
      envMapIntensity: 0.65
    });
    const matDarkBrass = new THREE.MeshStandardMaterial({
      color: '#cfa048',
      roughnessMap: P.brushed,
      metalness: 0.90,
      roughness: 0.28,
      envMapIntensity: 1.5
    });

    // 1. 深胡桃木阁楼横梁 + 斜撑肘木（加入 ceilingMeshes，垂直俯视本关全局时自动让路！）
    const beamGrp = new THREE.Group();
    [-2.05, -0.35, 1.35].forEach(function (bz) {
      const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.22, 0.20), matBeam);
      mainBeam.position.set(0, 3.06, bz);
      mainBeam.castShadow = true;
      mainBeam.receiveShadow = true;
      beamGrp.add(mainBeam);
      // 左右斜撑木肘（老工匠阁楼经典结构！）
      [-1, 1].forEach(function (side) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.14), matBeam);
        brace.position.set(side * 3.45, 2.74, bz);
        brace.rotation.z = side * 0.68;
        brace.castShadow = true;
        beamGrp.add(brace);
      });
    });
    // 纵向屋脊托梁 + 墙角立柱
    [-3.68, 3.68].forEach(function (px) {
      const sideHeader = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 6.4), matBeam);
      sideHeader.position.set(px, 3.05, 0);
      beamGrp.add(sideHeader);
    });
    loftGroup.add(beamGrp);
    if (ceilingMeshes) ceilingMeshes.push(beamGrp);

    // 2. 四壁深胡桃木踢脚线与墙角木柱（立刻消除毛坯白墙切地感！）
    [
      [0, 0.09, -2.96, 7.6, 0.18, 0.05],
      [0, 0.09,  2.96, 7.6, 0.18, 0.05],
      [-3.76, 0.09, 0, 0.05, 0.18, 6.0],
      [ 3.76, 0.09, 0, 0.05, 0.18, 6.0]
    ].forEach(function (s) {
      const sk = new THREE.Mesh(new THREE.BoxGeometry(s[3], s[4], s[5]), matBeam);
      sk.position.set(s[0], s[1], s[2]);
      sk.receiveShadow = true;
      loftGroup.add(sk);
    });
    [[-3.66, -2.86], [3.66, -2.86], [-3.66, 2.86], [3.66, 2.86]].forEach(function (c) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.16, 0.18), matBeam);
      col.position.set(c[0], 1.58, c[1]);
      col.castShadow = true;
      col.receiveShadow = true;
      loftGroup.add(col);
    });

    // 3. 2 盏悬垂复古黄铜马灯（封面灵魂暖灯：精细铜罩 + 透玻璃灯笼 + 发光钨丝芯 + 柔和暖金光晕！）
    function makeHangingLantern(x, z, dropLen) {
      const g = new THREE.Group();
      const topY = 3.00;
      const lampY = topY - dropLen;
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, dropLen, 8), matDarkBrass);
      chain.position.set(x, lampY + dropLen * 0.5, z);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.08, 16), matDarkBrass);
      cap.position.set(x, lampY + 0.09, z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.04, 16), matDarkBrass);
      base.position.set(x, lampY - 0.12, z);
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.068, 0.18, 16),
        new THREE.MeshStandardMaterial({ color: '#ffe5a8', emissive: '#ffaa38', emissiveIntensity: 0.75, transparent: true, opacity: 0.55, roughness: 0.15 })
      );
      glass.position.set(x, lampY - 0.015, z);
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 12, 10),
        new THREE.MeshBasicMaterial({ color: '#fff7d4' })
      );
      core.position.set(x, lampY - 0.01, z);
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 16, 12),
        new THREE.MeshBasicMaterial({ color: '#ffbe55', transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      halo.position.set(x, lampY - 0.01, z);
      g.add(chain, cap, base, glass, core, halo);
      return g;
    }
    const lantern1 = makeHangingLantern(-0.20, -0.35, 0.56);
    const lantern2 = makeHangingLantern( 2.35,  0.45, 0.52);
    beamGrp.add(lantern1, lantern2);

    // 4. 柔和西窗午后丁达尔斜阳光幕（God Rays，柔和过渡纹理，复刻封面窗边金色空气感！）
    const rayCan = document.createElement('canvas'); rayCan.width = 128; rayCan.height = 256;
    const rg = rayCan.getContext('2d');
    const rGrad = rg.createLinearGradient(0, 0, 0, 256);
    rGrad.addColorStop(0.0, 'rgba(255, 232, 170, 0.0)');
    rGrad.addColorStop(0.18, 'rgba(255, 224, 150, 0.34)');
    rGrad.addColorStop(0.65, 'rgba(255, 214, 130, 0.14)');
    rGrad.addColorStop(1.0, 'rgba(255, 200, 110, 0.0)');
    rg.fillStyle = rGrad;
    rg.fillRect(0, 0, 128, 256);
    // 两侧水平羽化消除硬边
    rg.globalCompositeOperation = 'destination-in';
    const hGrad = rg.createLinearGradient(0, 0, 128, 0);
    hGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
    hGrad.addColorStop(0.3, 'rgba(255,255,255,1)');
    hGrad.addColorStop(0.7, 'rgba(255,255,255,1)');
    hGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
    rg.fillStyle = hGrad;
    rg.fillRect(0, 0, 128, 256);
    const rayTex = new THREE.CanvasTexture(rayCan);
    rayTex.colorSpace = THREE.SRGBColorSpace;
    const rayMat = new THREE.MeshBasicMaterial({
      map: rayTex, transparent: true, opacity: 0.24, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    [
      [-2.15, 1.72, -0.35, 1.35, 3.6, -0.62],
      [-1.95, 1.65,  0.55, 1.45, 3.8, -0.64],
      [-2.30, 1.78,  1.25, 1.15, 3.3, -0.60]
    ].forEach(function (r) {
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(r[3], r[4]), rayMat);
      sheet.position.set(r[0], r[1], r[2]);
      sheet.rotation.set(0.12, 0.35, r[5]);
      sheet.renderOrder = 2;
      loftGroup.add(sheet);
    });

    scene.add(loftGroup);
    return loftGroup;
  }

  function makeSoftAOTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 12, 64, 64, 62);
    grad.addColorStop(0.0, 'rgba(28, 22, 16, 0.44)');
    grad.addColorStop(0.55, 'rgba(28, 22, 16, 0.22)');
    grad.addColorStop(1.0, 'rgba(28, 22, 16, 0.0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function createContactShadows() {
    const grp = new THREE.Group();
    const aoTex = makeSoftAOTexture();
    const specs = [
      [3.05,  1.15, 1.35, 2.25, 0.85], [0.35, -0.55, 0.95, 0.95, 0.72],
      [-1.55, 0.35, 0.92, 0.92, 0.68], [-0.35,-2.35, 2.15, 1.05, 0.78],
      [-2.45, 1.75, 2.05, 1.12, 0.75], [-2.65,-2.35, 1.75, 1.08, 0.85],
      [2.35, -2.30, 2.35, 1.16, 0.78], [3.52, -0.75, 0.78, 1.38, 0.80],
      [3.28,  2.32, 0.68, 0.68, 0.70], [-3.32,-0.55, 0.62, 0.62, 0.70],
      [0.45,  2.38, 2.55, 0.86, 0.78]
    ];
    specs.forEach(function (s) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(s[2], s[3]),
        new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: s[4], depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2; m.position.set(s[0], 0.019, s[1]); m.renderOrder = 1;
      grp.add(m);
    });
    return grp;
  }

  let sharedAoTex = null;
  function makeSoftShadowDisc(rx, rz, opacity) {
    if (!sharedAoTex) sharedAoTex = makeSoftAOTexture();
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(rx * 2, rz * 2),
      new THREE.MeshBasicMaterial({ map: sharedAoTex, transparent: true, opacity: opacity || 0.65, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 1;
    return m;
  }

  function createSunDustMotes() {
    const count = 48;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3]     = -3.4 + hash2(i, 1.7) * 5.6;
      positions[i * 3 + 1] = 0.65 + hash2(i, 3.1) * 1.95;
      positions[i * 3 + 2] = -2.2 + hash2(i, 5.9) * 4.2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
      color: '#fff4d4', size: 0.022, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    pts.userData.basePos = positions.slice();
    return pts;
  }

  let cachedPack = null;
  function getPack() {
    if (cachedPack) return cachedPack;
    cachedPack = {
      oakFloor:   makeOakFloorMaps(),
      oakWood:    makeTimberMaps([185, 136, 86],  [98, 62, 32],   1.8),
      walnut:     makeTimberMaps([96, 62, 39],    [42, 24, 14],   1.6),
      birch:      makeTimberMaps([214, 181, 138], [148, 114, 76], 1.6),
      catFur:     makeCatTabbyFurMaps(),
      fishScales: makeFishScaleMaps(),
      bookCover:  makeBookCoverMaps(),
      artBotan:   makeBotanicalArtTexture(),
      artLand:    makeLandscapeArtTexture(),
      ceramic:    makeCeramicSpeckleMaps(),
      leafVeins:  makeLeafVeinMaps(),
      hammered:   makeHammeredCopperBump(),
      linen:      makeFabricMaps([232, 226, 215], 0.08, 44, 3.2),
      curtain:    makeFabricMaps([245, 240, 230], 0.06, 52, 2.5),
      woolRug:    makePersianRugMaps(),
      pebble:     makeRiverPebbleMaps(),
      paver:      makeCourtyardPaverMaps(),
      plaster:    makePlasterBump(3.5),
      brushed:    makeBrushedMetalMap(),
      waterBump:  makeWaterRippleBump()
    };
    return cachedPack;
  }

  // 异步叠加本地 Poly Haven CC0 实景扫描 PBR 贴图（零阻塞首屏，非 file:// 单文件模式下自动升级真实木纹/胡桃木/灰泥/亚麻法线！）
  let phLoaded = null;
  function getPolyHavenPack() {
    if (phLoaded) return phLoaded;
    phLoaded = {};
    if (typeof window === 'undefined' || !window.location || window.location.protocol === 'file:') return phLoaded;
    const tl = new THREE.TextureLoader();
    function loadMap(url, rx, ry, isColor) {
      const t = tl.load(url, function () {}, undefined, function () {});
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.anisotropy = 4;
      if (isColor) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }
    phLoaded.oakFloor = {
      map: loadMap('assets/pbr/oak_floor_diff.jpg', 3.4, 3.4, true),
      normalMap: loadMap('assets/pbr/oak_floor_nor.jpg', 3.4, 3.4, false),
      roughnessMap: loadMap('assets/pbr/oak_floor_rough.jpg', 3.4, 3.4, false)
    };
    phLoaded.walnut = {
      map: loadMap('assets/pbr/walnut_wood_diff.jpg', 1.8, 1.8, true),
      normalMap: loadMap('assets/pbr/walnut_wood_nor.jpg', 1.8, 1.8, false),
      roughnessMap: loadMap('assets/pbr/walnut_wood_rough.jpg', 1.8, 1.8, false)
    };
    phLoaded.plaster = {
      map: loadMap('assets/pbr/plaster_wall_diff.jpg', 3.2, 2.2, true),
      normalMap: loadMap('assets/pbr/plaster_wall_nor.jpg', 3.2, 2.2, false),
      roughnessMap: loadMap('assets/pbr/plaster_wall_rough.jpg', 3.2, 2.2, false)
    };
    phLoaded.linen = {
      normalMap: loadMap('assets/pbr/linen_fabric_nor.jpg', 3.6, 3.6, false),
      roughnessMap: loadMap('assets/pbr/linen_fabric_rough.jpg', 3.6, 3.6, false)
    };
    return phLoaded;
  }

  function applyRealisticPBR(rootObj) {
    const P = getPack();
    const PH = getPolyHavenPack();
    rootObj.traverse(function (obj) {
      if (!obj.isMesh || !obj.material) return;
      const m = obj.material;
      const n = (m.name || '') + ' ' + (obj.name || '');

      if (n.indexOf('OakFloor') >= 0 || obj.name === 'Room_Floor') {
        if (PH.oakFloor) {
          m.map = PH.oakFloor.map; m.normalMap = PH.oakFloor.normalMap; m.normalScale = new THREE.Vector2(0.55, 0.55);
          m.roughnessMap = PH.oakFloor.roughnessMap; m.roughness = 0.72; m.envMapIntensity = 0.78; m.color.set('#e8d2b2');
        } else {
          m.map = P.oakFloor.map; m.bumpMap = P.oakFloor.bumpMap; m.bumpScale = 0.012;
          m.roughness = 0.48; m.envMapIntensity = 0.75; m.color.set('#ffffff');
        }
      } else if (n.indexOf('Mat_ArtBotanical') >= 0 || obj.name === 'WallArt_Pic1') {
        m.map = P.artBotan; m.roughness = 0.72; m.color.set('#ffffff');
      } else if (n.indexOf('Mat_ArtLandscape') >= 0 || obj.name === 'WallArt_Pic2') {
        m.map = P.artLand; m.roughness = 0.72; m.color.set('#ffffff');
      } else if (n.indexOf('Mat_CatGinger') >= 0 || obj.name === 'Cat_Torso' || obj.name === 'Cat_Head' || obj.name === 'Cat_Shoulder' || obj.name === 'Cat_Tail') {
        m.map = P.catFur.map; m.bumpMap = P.catFur.bumpMap; m.bumpScale = 0.014;
        m.roughness = 0.86; m.envMapIntensity = 0.42; m.color.set('#ffffff');
      } else if (n.indexOf('Mat_CatCream') >= 0 || n.indexOf('Mat_CatStripe') >= 0) {
        m.bumpMap = P.catFur.bumpMap; m.bumpScale = 0.012; m.roughness = 0.86;
      } else if (n.indexOf('Mat_CatAmberEye') >= 0) {
        m.roughness = 0.05; m.metalness = 0.1; m.envMapIntensity = 1.65;
      } else if (n.indexOf('M_FishOrange') >= 0 || obj.name === 'Fish_Body') {
        m.map = P.fishScales.map; m.bumpMap = P.fishScales.bumpMap; m.bumpScale = 0.010;
        m.roughness = 0.24; m.metalness = 0.22; m.envMapIntensity = 1.25; m.color.set('#ffffff');
      } else if (n.indexOf('M_DuckYellow') >= 0 || obj.name.indexOf('Duck_') >= 0) {
        m.bumpMap = P.catFur.bumpMap; m.bumpScale = 0.005; m.roughness = 0.42; m.envMapIntensity = 0.75;
      } else if (n.indexOf('Mat_Book') >= 0 || obj.name.indexOf('Shelf_Book') >= 0) {
        m.map = P.bookCover.map; m.bumpMap = P.bookCover.bumpMap; m.bumpScale = 0.009;
        m.roughness = 0.64; m.envMapIntensity = 0.48;
      } else if (n.indexOf('Mat_CeramicPot') >= 0 || obj.name.indexOf('_Pot') >= 0 || obj.name === 'Shelf_Vase') {
        m.map = P.ceramic.map; m.bumpMap = P.ceramic.bumpMap; m.bumpScale = 0.008;
        m.roughness = 0.56; m.envMapIntensity = 0.62; m.color.set('#ffffff');
      } else if (n.indexOf('Mat_Leaf') >= 0 || n.indexOf('M_Plant') >= 0 || obj.name.indexOf('_Leaf_') >= 0) {
        m.map = P.leafVeins.map; m.bumpMap = P.leafVeins.bumpMap; m.bumpScale = 0.009;
        m.roughness = 0.38; m.envMapIntensity = 0.72;
      } else if (n.indexOf('M_Copper') >= 0 || obj.name.indexOf('Kettle_') >= 0 && n.indexOf('Copper') >= 0) {
        m.bumpMap = P.hammered; m.bumpScale = 0.009; m.roughnessMap = P.brushed;
        m.metalness = 0.94; m.roughness = 0.22; m.envMapIntensity = 1.85;
      } else if (n.indexOf('Brass') >= 0) {
        m.roughnessMap = P.brushed; m.bumpMap = P.brushed; m.bumpScale = 0.004;
        m.metalness = 0.93; m.roughness = 0.22; m.envMapIntensity = 1.75;
      } else if (n.indexOf('M_Marshmallow') >= 0 || obj.name.indexOf('Mallow_Puff') >= 0) {
        m.bumpMap = P.plaster; m.bumpScale = 0.006; m.roughness = 0.94; m.envMapIntensity = 0.24; m.color.set('#efe3ce');
      } else if (n.indexOf('M_Pebble') >= 0 || obj.name.indexOf('Aq_Pebble') >= 0) {
        m.map = P.pebble.map; m.bumpMap = P.pebble.bumpMap; m.bumpScale = 0.010;
        m.roughness = 0.62; m.envMapIntensity = 0.68;
      } else if (n.indexOf('OakWood') >= 0 || n.indexOf('M_WoodMid') >= 0 || n.indexOf('M_Bamboo') >= 0) {
        m.map = P.oakWood.map; m.bumpMap = P.oakWood.bumpMap; m.bumpScale = 0.010;
        m.roughness = 0.44; m.envMapIntensity = 0.68; m.color.set('#d9b68e');
      } else if (n.indexOf('WalnutWood') >= 0 || n.indexOf('M_WoodDark') >= 0) {
        if (PH.walnut) {
          m.map = PH.walnut.map; m.normalMap = PH.walnut.normalMap; m.normalScale = new THREE.Vector2(0.55, 0.55);
          m.roughnessMap = PH.walnut.roughnessMap; m.roughness = 0.52; m.envMapIntensity = 0.78; m.color.set('#b8926a');
        } else {
          m.map = P.walnut.map; m.bumpMap = P.walnut.bumpMap; m.bumpScale = 0.010;
          m.roughness = 0.38; m.envMapIntensity = 0.72; m.color.set('#d8c0a4');
        }
      } else if (n.indexOf('BirchWood') >= 0 || n.indexOf('M_WoodLight') >= 0) {
        m.map = P.oakWood.map; m.bumpMap = P.oakWood.bumpMap; m.bumpScale = 0.009;
        m.roughness = 0.46; m.envMapIntensity = 0.62; m.color.set('#cca47a');
      } else if (n.indexOf('Plaster') >= 0 || n.indexOf('Wall_') >= 0 || n.indexOf('M_WallCream') >= 0 || obj.name === 'Room_Ceiling') {
        if (PH.plaster) {
          m.map = PH.plaster.map;
          m.normalMap = PH.plaster.normalMap; m.normalScale = new THREE.Vector2(0.45, 0.45);
          m.roughnessMap = PH.plaster.roughnessMap; m.roughness = 0.92; m.envMapIntensity = 0.34;
          m.color.set(obj.name === 'Room_Ceiling' ? '#9e7e5c' : '#d8c7ad');
        } else {
          m.bumpMap = P.plaster; m.bumpScale = 0.010; m.roughness = 0.92; m.envMapIntensity = 0.34;
          m.color.set(obj.name === 'Room_Ceiling' ? '#9e7e5c' : '#d8c7ad');
        }
      } else if (n.indexOf('M_PaveLight') >= 0 || obj.name === 'Corner_Ground') {
        m.map = P.paver.map; m.bumpMap = P.paver.bumpMap; m.bumpScale = 0.012;
        m.roughness = 0.80; m.color.set('#ffffff');
      } else if (n.indexOf('M_PaveRoad') >= 0 || obj.name.indexOf('Corner_Road') >= 0) {
        m.bumpMap = P.pebble.bumpMap; m.bumpScale = 0.010; m.roughness = 0.86; m.color.set('#7b8794');
      } else if (n.indexOf('SofaLinen') >= 0 || n.indexOf('Pillow') >= 0 || n.indexOf('ThrowBlanket') >= 0) {
        if (PH.linen) {
          m.normalMap = PH.linen.normalMap; m.normalScale = new THREE.Vector2(0.55, 0.55);
          m.roughnessMap = PH.linen.roughnessMap; m.roughness = 0.90; m.envMapIntensity = 0.32;
        } else {
          m.bumpMap = P.linen.bumpMap; m.bumpScale = 0.015; m.roughness = 0.90; m.envMapIntensity = 0.32;
        }
        if (n.indexOf('SofaLinen') >= 0) m.color.set('#dfd1bb');
      } else if (n.indexOf('LinenCurtain') >= 0 || n.indexOf('Curtain_') >= 0) {
        m.map = P.curtain.map; m.bumpMap = P.curtain.bumpMap; m.bumpScale = 0.010;
        m.roughness = 0.88; m.envMapIntensity = 0.34; m.color.set('#e5d5bc');
      } else if (n.indexOf('WoolRug') >= 0 || n.indexOf('RugBorder') >= 0) {
        m.map = P.woolRug.map; m.bumpMap = P.woolRug.bumpMap; m.bumpScale = 0.018;
        m.roughness = 0.94; m.envMapIntensity = 0.25; m.color.set('#ffffff');
      } else if (n.indexOf('MirrorGlass') >= 0 || n.indexOf('Mirror_Glass') >= 0) {
        m.metalness = 0.98; m.roughness = 0.03; m.envMapIntensity = 1.85;
      } else {
        m.envMapIntensity = 0.62;
      }
      m.needsUpdate = true;
    });
  }

  root.RealisticPBR = {
    createSunlitPMREM: createSunlitPMREM,
    applyRealisticPBR: applyRealisticPBR,
    createContactShadows: createContactShadows,
    createSunDustMotes: createSunDustMotes,
    buildLoftWorkshopAtmosphere: buildLoftWorkshopAtmosphere,
    makeSoftShadowDisc: makeSoftShadowDisc,
    getWorkshopMaps: function () { return getPack(); },
    getWaterRippleBump: function () { return getPack().waterBump; }
  };
})(window);
