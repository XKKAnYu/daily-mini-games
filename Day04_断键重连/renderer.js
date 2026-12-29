/**
 * 《断键重连：万物分子局》— 瑞士图谱级双屏 Canvas2D 实时渲染器（桌面横屏 + 手机竖屏自适应）
 * - 左/上：黄铜边框象牙微观分子盘（陶瓷釉面原子、零例外化合价空槽、水果忍者活化火花、催化剂热垫）
 * - 右/下：6 套编辑插画级现实物性实时窗（随分子拓扑与键能 ΔH 秒级动态响应）
 */
(function (root) {
  'use strict';

  const E = root.BondEngine;

  function rr(ctx, x, y, w, h, r) {
    const cr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + cr, y);
    ctx.arcTo(x + w, y, x + w, y + h, cr);
    ctx.arcTo(x + w, y + h, x, y + h, cr);
    ctx.arcTo(x, y + h, x, y, cr);
    ctx.arcTo(x, y, x + w, y, cr);
    ctx.closePath();
  }

  function drawAutoPill(ctx, cx, cy, text, bgFill, strokeCol, textCol, fontSpec) {
    ctx.save();
    ctx.font = fontSpec || '800 11px "PingFang SC", "Microsoft YaHei", sans-serif';
    const w = Math.ceil(ctx.measureText(text).width) + 20;
    const h = 23;
    rr(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
    ctx.fillStyle = bgFill; ctx.fill();
    if (strokeCol) { ctx.strokeStyle = strokeCol; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.fillStyle = textCol;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
  }

  // 计算桌面横排 / 手机竖排双布局几何
  function computeLayout(W, H) {
    const topSafe = 60;
    const botSafe = 54;
    const availH = Math.max(300, H - topSafe - botSafe);
    const portrait = W < 820;

    if (portrait) {
      const dishH = Math.min(availH * 0.58, W - 20);
      const R = Math.max(115, Math.min(dishH * 0.46, (W - 34) * 0.46));
      const cx = W * 0.5;
      const cy = topSafe + R + 12;
      const fx = 12;
      const fy = cy + R + 18;
      const fw = W - 24;
      const fh = Math.max(150, H - botSafe - fy - 6);
      return { portrait: true, cx: cx, cy: cy, R: R, scale: R / 245, fx: fx, fy: fy, fw: fw, fh: fh };
    }

    const leftW = W * 0.54;
    const R = Math.max(175, Math.min(266, (leftW - 56) * 0.5, (availH - 24) * 0.5));
    const cx = Math.max(R + 28, leftW * 0.5);
    const cy = topSafe + availH * 0.5;
    const fx = Math.max(cx + R + 36, W * 0.545);
    const fy = topSafe + 8;
    const fw = Math.max(320, W - fx - 24);
    const fh = availH - 16;
    return { portrait: false, cx: cx, cy: cy, R: R, scale: R / 245, fx: fx, fy: fy, fw: fw, fh: fh };
  }

  function worldToScreen(lay, wx, wy) {
    return { x: lay.cx + wx * lay.scale, y: lay.cy + wy * lay.scale };
  }

  function screenToWorld(lay, sx, sy) {
    return { x: (sx - lay.cx) / lay.scale, y: (sy - lay.cy) / lay.scale };
  }

  // ---- 1. 暖阳书案背景 + 午后斜窗 Gobo 光影 ----
  function drawBackground(ctx, W, H) {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#f6efe2');
    bg.addColorStop(0.55, '#efe5d2');
    bg.addColorStop(1, '#e5d6ba');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(138, 114, 86, 0.14)';
    for (let x = 24; x < W; x += 28) {
      for (let y = 24; y < H; y += 28) ctx.fillRect(x, y, 1.5, 1.5);
    }

    ctx.save();
    ctx.translate(W * 0.12, -H * 0.12);
    ctx.rotate(0.28);
    ctx.fillStyle = 'rgba(255, 241, 204, 0.34)';
    ctx.fillRect(0, 0, W * 0.42, H * 0.56);
    ctx.fillRect(W * 0.47, 0, W * 0.45, H * 0.56);
    ctx.fillRect(0, H * 0.62, W * 0.42, H * 0.56);
    ctx.fillRect(W * 0.47, H * 0.62, W * 0.45, H * 0.56);
    ctx.fillStyle = 'rgba(128, 108, 134, 0.07)';
    ctx.fillRect(W * 0.42, -40, W * 0.05, H * 1.3);
    ctx.fillRect(-40, H * 0.56, W * 1.2, H * 0.06);
    ctx.restore();
  }

  // ---- 2. 左侧/上方：黄铜边框象牙微观分子盘 ----
  function drawMicroscopeStage(ctx, lay, state, analysis, ui) {
    const cx = lay.cx, cy = lay.cy, R = lay.R, sc = lay.scale;
    const lvl = E.LEVELS[state.stageId - 1];
    const t = ui.clock || 0;

    // 柔和薰衣草褐落地影
    ctx.beginPath(); ctx.arc(cx + 5, cy + 10, R + 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(72, 54, 68, 0.14)'; ctx.fill();

    // 拉丝黄铜外圈
    const brassG = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    brassG.addColorStop(0, '#ebd08c'); brassG.addColorStop(0.5, '#c49442'); brassG.addColorStop(1, '#8c6122');
    ctx.beginPath(); ctx.arc(cx, cy, R + 9, 0, Math.PI * 2);
    ctx.fillStyle = brassG; ctx.fill();
    ctx.strokeStyle = '#6c4918'; ctx.lineWidth = 2; ctx.stroke();

    // 象牙镜盘裁切域
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
    const lensG = ctx.createRadialGradient(cx - R * 0.22, cy - R * 0.25, R * 0.08, cx, cy, R);
    lensG.addColorStop(0, '#fffdf8'); lensG.addColorStop(0.76, '#f7f0e2'); lensG.addColorStop(1, '#e8dcc6');
    ctx.fillStyle = lensG; ctx.fill();
    ctx.clip();

    // 精密刻度网
    ctx.strokeStyle = 'rgba(164, 138, 106, 0.16)'; ctx.lineWidth = 1;
    [0.32, 0.62, 0.88].forEach(function (k) {
      ctx.beginPath(); ctx.arc(cx, cy, R * k, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();

    // 第 5/6 关：黄铜催化剂热垫
    if (lvl.hasCatalyst && lvl.catalystZone) {
      const cz = lvl.catalystZone;
      const p = worldToScreen(lay, cz.x, cz.y);
      const cr = cz.r * sc;
      // 检查是否有任意键进入热垫以点亮光晕
      let activeCat = false;
      state.bonds.forEach(function (b) {
        const nA = state.atoms.find(function (z) { return z.id === b.a; });
        const nB = state.atoms.find(function (z) { return z.id === b.b; });
        if (nA && nB && b.o >= 2 && E.isOnCatalyst(state, nA, nB)) activeCat = true;
      });
      const pulse = 0.5 + 0.5 * Math.sin(t * 4);
      const cg = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, cr);
      cg.addColorStop(0, activeCat ? 'rgba(245, 166, 35, 0.42)' : 'rgba(204, 152, 66, 0.22)');
      cg.addColorStop(1, 'rgba(204, 152, 66, 0.02)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(p.x, p.y, cr, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = activeCat ? '#d97706' : 'rgba(168, 114, 34, 0.65)';
      ctx.lineWidth = activeCat ? 2.4 + pulse : 1.8;
      ctx.beginPath(); ctx.arc(p.x, p.y, cr - 3, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = activeCat ? '#9a4f0a' : '#855c24';
      ctx.font = '800 ' + Math.max(10, Math.round(11 * sc)) + 'px "PingFang SC",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ ' + cz.label + (activeCat ? ' · 已激活可切' : ' · 拖入降门槛'), p.x, p.y + cr - 12 * sc);
    }

    // 氛围局部光晕（乙醇 -OH 氢键光晕 / 氯气毒云光晕 / 燃烧放热光晕）
    if (lvl.id === 2 && analysis.counts.ETHANOL) {
      const oA = state.atoms.find(function (a) { return a.el === 'O'; });
      if (oA) {
        const op = worldToScreen(lay, oA.x, oA.y);
        const pg = ctx.createRadialGradient(op.x, op.y, 8, op.x, op.y, 76 * sc);
        pg.addColorStop(0, 'rgba(74, 152, 184, 0.30)'); pg.addColorStop(1, 'rgba(74, 152, 184, 0)');
        ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(op.x, op.y, 76 * sc, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (lvl.id === 3 && analysis.counts.Cl2) {
      state.bonds.forEach(function (b) {
        const nA = state.atoms.find(function (z) { return z.id === b.a; });
        const nB = state.atoms.find(function (z) { return z.id === b.b; });
        if (nA && nB && nA.el === 'Cl' && nB.el === 'Cl') {
          const mp = worldToScreen(lay, (nA.x + nB.x) * 0.5, (nA.y + nB.y) * 0.5);
          const tg = ctx.createRadialGradient(mp.x, mp.y, 12, mp.x, mp.y, 115 * sc);
          tg.addColorStop(0, 'rgba(154, 196, 62, 0.44)'); tg.addColorStop(1, 'rgba(154, 196, 62, 0)');
          ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(mp.x, mp.y, 115 * sc, 0, Math.PI * 2); ctx.fill();
        }
      });
    }

    // 绘制全部化学键（单/双/三键）
    state.bonds.forEach(function (b) {
      const a = state.atoms.find(function (x) { return x.id === b.a; });
      const c = state.atoms.find(function (x) { return x.id === b.b; });
      if (!a || !c) return;
      const p1 = worldToScreen(lay, a.x, a.y);
      const p2 = worldToScreen(lay, c.x, c.y);
      const dx = p2.x - p1.x, dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const sep = (b.o === 3 ? 7.5 : 5.5) * sc;
      const offsets = b.o === 3 ? [-sep, 0, sep] : (b.o === 2 ? [-sep, sep] : [0]);

      const isDangerCl = (a.el === 'Cl' && c.el === 'Cl');
      const isPolarOH = (lvl.id === 2 && ((a.el === 'O' && c.el === 'H') || (a.el === 'H' && c.el === 'O')));
      const isN3 = (b.o === 3 && a.el === 'N' && c.el === 'N');

      offsets.forEach(function (off) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p1.x + nx * off, p1.y + ny * off);
        ctx.lineTo(p2.x + nx * off, p2.y + ny * off);
        ctx.lineCap = 'round';
        ctx.strokeStyle = isDangerCl ? '#6e2318' : (isN3 ? '#1e3a5f' : '#4a382b');
        ctx.lineWidth = (b.o === 1 ? 8.0 : 6.2) * sc;
        ctx.stroke();
        ctx.strokeStyle = isDangerCl ? '#d94b38' : (isN3 ? '#60a5fa' : (isPolarOH ? '#4697b8' : (b.fresh ? '#dfa042' : '#8d8072')));
        ctx.lineWidth = (b.o === 1 ? 4.2 : 3.2) * sc;
        ctx.stroke();
        ctx.restore();
      });
    });

    // 拖拽时的贪心磁吸预览虚线 + 放热预览
    if (ui.snapPreview) {
      const sp = ui.snapPreview;
      const p1 = worldToScreen(lay, sp.a.x, sp.a.y);
      const p2 = worldToScreen(lay, sp.b.x, sp.b.y);
      ctx.save();
      ctx.setLineDash([5, 4]); ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      ctx.restore();
      drawAutoPill(ctx, (p1.x + p2.x) * 0.5, (p1.y + p2.y) * 0.5 - 24, '松手成键 -' + sp.released + ' kJ', 'rgba(255,249,235,0.96)', '#c6822a', '#7a4810');
    }

    // 绘制陶瓷釉面原子球：满键光滑闭合！只有未饱和原子才亮起脉冲暖金空槽！
    const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);
    state.atoms.forEach(function (a) {
      const spec = E.ELEMENTS[a.el];
      const p = worldToScreen(lay, a.x, a.y);
      const r = spec.r * sc;
      const free = E.freeSlots(state, a.id);

      ctx.save();
      ctx.beginPath(); ctx.arc(p.x + 2.5, p.y + 4.5, r + 1, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(66, 48, 56, 0.20)'; ctx.fill();

      // 仅对未饱和原子绘制脉冲暖金空槽
      if (free > 0) {
        let bx = 0, by = 0;
        state.bonds.forEach(function (b) {
          if (b.a === a.id || b.b === a.id) {
            const other = state.atoms.find(function (z) { return z.id === (b.a === a.id ? b.b : b.a); });
            if (other) {
              const d = Math.hypot(other.x - a.x, other.y - a.y) || 1;
              bx += (other.x - a.x) / d; by += (other.y - a.y) / d;
            }
          }
        });
        const baseAng = (bx !== 0 || by !== 0) ? Math.atan2(-by, -bx) : (a.el === 'A' ? (a.x < 0 ? 0 : Math.PI) : -Math.PI * 0.5);
        for (let i = 0; i < free; i++) {
          const ang = baseAng + (i - (free - 1) / 2) * 0.72;
          const sx = p.x + Math.cos(ang) * (r + 4 * sc);
          const sy = p.y + Math.sin(ang) * (r + 4 * sc);
          ctx.beginPath(); ctx.arc(sx, sy, (8 + pulse * 3) * sc, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(240, 146, 42, ' + (0.20 + pulse * 0.16).toFixed(2) + ')'; ctx.fill();
          ctx.beginPath(); ctx.arc(sx, sy, 5.2 * sc, 0, Math.PI * 2);
          ctx.fillStyle = '#f7be48'; ctx.fill();
          ctx.strokeStyle = '#9c4312'; ctx.lineWidth = 1.5; ctx.stroke();
        }
      }

      // 陶瓷釉面球体
      const g = ctx.createRadialGradient(p.x - r * 0.34, p.y - r * 0.36, r * 0.12, p.x, p.y, r);
      g.addColorStop(0, spec.colA); g.addColorStop(1, spec.colB);
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = (ui.dragAtomId === a.id) ? '#f59e0b' : spec.rim;
      ctx.lineWidth = (ui.dragAtomId === a.id) ? 3.2 : 2.1;
      ctx.stroke();

      // 釉面高光
      ctx.beginPath(); ctx.ellipse(p.x - r * 0.32, p.y - r * 0.36, r * 0.25, r * 0.14, -0.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.38)'; ctx.fill();

      // 元素符号与化合价手数
      ctx.fillStyle = spec.text;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const big = spec.r >= 22;
      ctx.font = '900 ' + Math.max(11, Math.round((big ? 16 : 12.5) * sc)) + 'px Georgia, serif';
      ctx.fillText(a.el === 'A' ? '锚' : a.el, p.x, p.y - (big ? 3.5 * sc : 0));
      if (big && sc >= 0.72) {
        ctx.font = '700 ' + Math.max(8, Math.round(9 * sc)) + 'px "PingFang SC",sans-serif';
        ctx.globalAlpha = 0.86;
        ctx.fillText(spec.name + '·' + spec.val + '手', p.x, p.y + 11 * sc);
      }
      ctx.restore();
    });

    // 实时活化火花刀轨迹
    if (ui.sliceTrail && ui.sliceTrail.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.shadowColor = '#fde047'; ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(ui.sliceTrail[0].x, ui.sliceTrail[0].y);
      for (let i = 1; i < ui.sliceTrail.length; i++) ctx.lineTo(ui.sliceTrail[i].x, ui.sliceTrail[i].y);
      ctx.stroke();
      ctx.restore();
    }

    // 粒子火花 & 漂浮键能小字
    (ui.particles || []).forEach(function (pt) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.col;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    (ui.floaters || []).forEach(function (fl) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life / fl.maxLife * 1.4));
      drawAutoPill(ctx, fl.x, fl.y, fl.text, fl.bg, fl.bd, fl.tc, '800 10.5px "PingFang SC",sans-serif');
      ctx.restore();
    });

    // 底部极淡操作提示刻字
    ctx.fillStyle = 'rgba(116, 92, 68, 0.72)';
    ctx.font = '700 ' + Math.max(9.5, Math.round(10.5 * sc)) + 'px "PingFang SC",sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('按球拖拽自动成键 · 划过空白切开化学键', cx, cy + R - 32 * sc);
    ctx.restore();

    // 桌面端连接微观盘与右侧物性窗的黄铜虚线
    if (!lay.portrait) {
      ctx.save();
      ctx.strokeStyle = '#b8883c'; ctx.lineWidth = 2.2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(cx + R + 10, cy); ctx.lineTo(lay.fx, cy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#c49442';
      ctx.beginPath(); ctx.arc(cx + R + 10, cy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(lay.fx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // ---- 3. 右侧/下方：6 套活态生活绘本物性窗（实时响应分子拓扑与键能！） ----
  function drawMacroFrame(ctx, lay, state, analysis, ui) {
    const fx = lay.fx, fy = lay.fy, fw = lay.fw, fh = lay.fh;
    const lvl = E.LEVELS[state.stageId - 1];
    const t = ui.clock || 0;

    ctx.save();
    ctx.shadowColor = 'rgba(68, 50, 62, 0.16)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
    rr(ctx, fx, fy, fw, fh, 20);
    ctx.fillStyle = '#fbf6ec'; ctx.fill();
    ctx.restore();
    rr(ctx, fx, fy, fw, fh, 20);
    ctx.strokeStyle = '#c8ae88'; ctx.lineWidth = 2; ctx.stroke();

    ctx.save();
    const pad = lay.portrait ? 7 : 10;
    rr(ctx, fx + pad, fy + pad, fw - pad * 2, fh - pad * 2, 14);
    ctx.clip();

    const ix = fx + pad, iy = fy + pad, iw = fw - pad * 2, ih = fh - pad * 2;

    if (lvl.macro === 'peroxide_fizz') drawPeroxideScene(ctx, ix, iy, iw, ih, state, analysis, t);
    else if (lvl.macro === 'alcohol_lamp') drawAlcoholLampScene(ctx, ix, iy, iw, ih, state, analysis, t);
    else if (lvl.macro === 'bathroom_alert') drawBathroomScene(ctx, ix, iy, iw, ih, state, analysis, t);
    else if (lvl.macro === 'stove_kettle') drawStoveKettleScene(ctx, ix, iy, iw, ih, state, analysis, t);
    else if (lvl.macro === 'wheat_field') drawWheatFieldScene(ctx, ix, iy, iw, ih, state, analysis, t);
    else drawClingFilmScene(ctx, ix, iy, iw, ih, state, analysis, t);

    ctx.restore();
  }

  // Scene 1: 伤口白泡泡 (2 H2O2 -> 2 H2O + O2↑)
  function drawPeroxideScene(ctx, ix, iy, iw, ih, state, analysis, t) {
    const tableY = iy + ih * 0.68;
    const wg = ctx.createLinearGradient(ix, iy, ix, tableY);
    wg.addColorStop(0, '#f5ecda'); wg.addColorStop(1, '#e6d6bc');
    ctx.fillStyle = wg; ctx.fillRect(ix, iy, iw, tableY - iy);
    const dg = ctx.createLinearGradient(ix, tableY, ix, iy + ih);
    dg.addColorStop(0, '#c89b6a'); dg.addColorStop(1, '#a07244');
    ctx.fillStyle = dg; ctx.fillRect(ix, tableY, iw, iy + ih - tableY);

    const o2Done = (analysis.counts.O2 || 0) >= 1;
    const h2oCnt = analysis.counts.H2O || 0;
    const prog = Math.min(1, (o2Done ? 0.5 : 0) + Math.min(2, h2oCnt) * 0.25);

    const bx = ix + iw * 0.5, by = tableY + 12;
    // 复古陶瓷药碟 + 棕色双氧水瓶
    ctx.fillStyle = 'rgba(66,44,28,0.22)';
    ctx.beginPath(); ctx.ellipse(bx, by + 12, Math.min(115, iw * 0.34), 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(bx, by, Math.min(112, iw * 0.33), 26, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf8'; ctx.fill(); ctx.strokeStyle = '#8b7760'; ctx.lineWidth = 2.2; ctx.stroke();

    // 淡蓝清澈水池
    ctx.beginPath(); ctx.ellipse(bx, by + 2, Math.min(82, iw * 0.24), 15, 0, 0, Math.PI * 2);
    ctx.fillStyle = prog > 0.4 ? '#bae6fd' : '#e2e8f0'; ctx.fill();

    // 纯氧白泡泡（随 O2 和 H2O 进度暴涨！）
    const nBub = Math.round(6 + prog * 26);
    for (let i = 0; i < nBub; i++) {
      const ang = (i * 1.9 + t * 0.8);
      const lift = ((t * (28 + (i % 4) * 10) + i * 21) % (ih * 0.48)) * (0.25 + prog * 0.85);
      const px = bx + Math.sin(ang) * (16 + (i % 5) * 14);
      const py = by - 8 - lift;
      const br = 4 + (i % 4) * 3.2 * (0.6 + prog * 0.5);
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.45 + prog * 0.45) + ')';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(px, py, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    drawAutoPill(ctx, ix + iw * 0.5, iy + 26,
      state.solved ? '纯氧白泡涌现 · 2 H₂O + O₂↑ 达成！' : ('脆弱 O—O 仅 146 kJ · 已成水 ' + h2oCnt + '/2，氧 ' + (o2Done ? 1 : 0) + '/1'),
      state.solved ? '#1f7a58' : 'rgba(252,247,238,0.94)', state.solved ? '#14533c' : '#c8ae88', state.solved ? '#fff' : '#4a3524');

    ctx.fillStyle = '#332418'; ctx.font = '800 12px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(state.solved ? '断脆弱过氧键 → 稳水 + 纯氧杀菌白泡！' : '划断红-红 O—O 键，重组成 2 H₂O + O=O', ix + iw * 0.5, iy + ih - 18);
  }

  // Scene 2: 装不住的酒精灯 (DME -24°C -> Ethanol +78°C)
  function drawAlcoholLampScene(ctx, ix, iy, iw, ih, state, analysis, t) {
    const isEth = !!(analysis.counts.ETHANOL);
    const tableY = iy + ih * 0.69;
    const wallG = ctx.createLinearGradient(ix, iy, ix, tableY);
    wallG.addColorStop(0, '#f4e8d2'); wallG.addColorStop(1, '#e8d4b4');
    ctx.fillStyle = wallG; ctx.fillRect(ix, iy, iw, tableY - iy);
    const deskG = ctx.createLinearGradient(ix, tableY, ix, iy + ih);
    deskG.addColorStop(0, '#c69562'); deskG.addColorStop(1, '#9e6d3e');
    ctx.fillStyle = deskG; ctx.fillRect(ix, tableY, iw, iy + ih - tableY);

    const lx = ix + iw * (iw > 380 ? 0.42 : 0.38), ly = tableY + 18;
    const sc = Math.min(1, ih / 380);

    // 酒精灯瓶身
    ctx.save(); ctx.translate(lx, ly); ctx.scale(sc, sc);
    if (isEth) {
      const tg = ctx.createRadialGradient(0, -4, 16, 0, -4, 120);
      tg.addColorStop(0, 'rgba(255,212,120,0.44)'); tg.addColorStop(1, 'rgba(255,212,120,0)');
      ctx.fillStyle = tg; ctx.beginPath(); ctx.ellipse(0, 2, 114, 28, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(66,40,26,0.24)'; ctx.beginPath(); ctx.ellipse(0, 4, 72, 14, 0, 0, Math.PI * 2); ctx.fill();

    function lampPath() {
      ctx.beginPath();
      ctx.moveTo(-66, -10); ctx.quadraticCurveTo(-72, -100, -22, -116);
      ctx.lineTo(22, -116); ctx.quadraticCurveTo(72, -100, 66, -10);
      ctx.quadraticCurveTo(0, 6, -66, -10); ctx.closePath();
    }
    lampPath(); ctx.fillStyle = 'rgba(255,253,248,0.68)'; ctx.fill();

    ctx.save(); lampPath(); ctx.clip();
    if (isEth) {
      const liqG = ctx.createLinearGradient(0, -74, 0, 6);
      liqG.addColorStop(0, '#9bd6e6'); liqG.addColorStop(0.75, '#59a2ba'); liqG.addColorStop(1, '#3f7f98');
      ctx.fillStyle = liqG; ctx.fillRect(-80, -70, 160, 88);
      ctx.fillStyle = 'rgba(238,252,255,0.72)'; ctx.beginPath(); ctx.ellipse(0, -70, 60, 8, 0, 0, Math.PI * 2); ctx.fill();
    }
    // 编织棉芯
    ctx.strokeStyle = '#f5ecdc'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -120); ctx.quadraticCurveTo(3, -60, -10, -14); ctx.stroke();
    ctx.restore();

    lampPath(); ctx.strokeStyle = '#5a4838'; ctx.lineWidth = 2.4; ctx.stroke();
    // 黄铜灯口
    rr(ctx, -23, -134, 46, 19, 5); ctx.fillStyle = '#c89238'; ctx.fill(); ctx.strokeStyle = '#6a4814'; ctx.lineWidth = 2; ctx.stroke();
    rr(ctx, -8, -146, 16, 12, 3); ctx.fillStyle = '#c89238'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2e8d4'; ctx.fillRect(-4, -158, 8, 13);

    if (isEth) {
      // 乙醇液态点燃蓝金火焰！
      const sway = Math.sin(t * 7) * 3;
      ctx.beginPath(); ctx.moveTo(sway, -228); ctx.quadraticCurveTo(22, -180, 0, -154); ctx.quadraticCurveTo(-22, -180, sway, -228);
      ctx.fillStyle = '#f5a836'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(sway * 0.5, -206); ctx.quadraticCurveTo(12, -178, 0, -156); ctx.quadraticCurveTo(-12, -178, sway * 0.5, -206);
      ctx.fillStyle = '#48a8e2'; ctx.fill();
    } else {
      // 二甲醚汽化逃逸灰白雾！
      for (let i = 0; i < 5; i++) {
        const up = ((t * 36 + i * 28) % 130);
        ctx.fillStyle = 'rgba(130,122,140,' + (0.30 * (1 - up / 130)).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(Math.sin(t * 2 + i) * 14, -162 - up, 12 + up * 0.14, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();

    // 右侧：25°C 室温线沸点对比温度计
    const tw = Math.min(108, iw * 0.30), th = Math.min(230, ih - 56);
    const tx = ix + iw - tw - 12, ty = iy + 18;
    rr(ctx, tx, ty, tw, th, 12);
    ctx.fillStyle = 'rgba(252,247,238,0.95)'; ctx.fill(); ctx.strokeStyle = '#c8ae88'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#473425'; ctx.font = '800 10.5px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('沸点标尺', tx + tw * 0.5, ty + 16);

    const bx = tx + 20, by0 = ty + 30, bh = th - 58;
    const yOf = function (deg) { return by0 + bh - ((deg + 40) / 140) * (bh - 10); };
    rr(ctx, bx - 5, by0, 10, bh, 5); ctx.fillStyle = '#ece2d0'; ctx.fill(); ctx.strokeStyle = '#9c8468'; ctx.lineWidth = 1.2; ctx.stroke();
    const curDeg = isEth ? 78 : -24;
    const yCur = yOf(curDeg);
    rr(ctx, bx - 3, yCur, 6, by0 + bh - yCur + 4, 3); ctx.fillStyle = isEth ? '#d95838' : '#64748b'; ctx.fill();
    ctx.beginPath(); ctx.arc(bx, by0 + bh + 5, 8.5, 0, Math.PI * 2); ctx.fillStyle = isEth ? '#d95838' : '#64748b'; ctx.fill();

    // 25°C 室温基准虚线
    const yRoom = yOf(25);
    ctx.strokeStyle = '#4888a8'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(tx + 6, yRoom); ctx.lineTo(tx + tw - 6, yRoom); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#266684'; ctx.font = '800 9px "PingFang SC",sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('25°C室温', tx + tw - 6, yRoom - 4);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1f7056'; ctx.fillText('+78°C 液', bx + 9, yOf(78) + 4);
    ctx.fillStyle = '#b83c2c'; ctx.fillText('-24°C 气', bx + 9, yOf(-24) + 4);

    ctx.fillStyle = isEth ? '#1d6e54' : '#8c3123';
    ctx.font = '900 12px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(isEth ? '乙醇 CH₃-CH₂-OH（+78°C 液态点燃！）' : '原态二甲醚（-24°C 室温全汽化逃逸！）', ix + iw * 0.5, iy + ih - 16);
  }

  // Scene 3: 浴室毒气拆弹 (2 HCl + NaClO -> H2O + NaCl + Cl2↑)
  function drawBathroomScene(ctx, ix, iy, iw, ih, state, analysis, t) {
    const counterY = iy + ih * 0.66;
    const wG = ctx.createLinearGradient(ix, iy, ix, counterY);
    wG.addColorStop(0, '#e5ece8'); wG.addColorStop(1, '#cfdcd6');
    ctx.fillStyle = wG; ctx.fillRect(ix, iy, iw, counterY - iy);
    ctx.strokeStyle = 'rgba(255,255,255,0.48)'; ctx.lineWidth = 1.2;
    for (let x = ix; x < ix + iw; x += 40) { ctx.beginPath(); ctx.moveTo(x, iy); ctx.lineTo(x, counterY); ctx.stroke(); }
    for (let y = iy; y < counterY; y += 40) { ctx.beginPath(); ctx.moveTo(ix, y); ctx.lineTo(ix + iw, y); ctx.stroke(); }

    ctx.fillStyle = '#e5eae7'; ctx.fillRect(ix, counterY, iw, 44);
    ctx.fillStyle = '#9db0a8'; ctx.fillRect(ix, counterY + 44, iw, iy + ih - counterY - 44);

    const bx = ix + iw * 0.5, by = counterY + 18;
    const hasCl2 = !!(analysis.counts.Cl2);
    const sc = Math.min(1, iw / 460);

    // 瓷盆 + 左右双瓶
    ctx.save(); ctx.translate(bx, by); ctx.scale(sc, sc);
    ctx.beginPath(); ctx.ellipse(0, -4, 102, 30, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf8'; ctx.fill(); ctx.strokeStyle = '#687670'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -2, 78, 19, 0, 0, Math.PI * 2);
    ctx.fillStyle = hasCl2 ? '#bfd878' : '#d8e8e2'; ctx.fill();

    // 左：蓝瓶洁厕灵 HCl
    ctx.save(); ctx.translate(-132, -36); ctx.rotate(0.36);
    rr(ctx, -20, -34, 40, 74, 10); ctx.fillStyle = '#367bb8'; ctx.fill(); ctx.strokeStyle = '#1e466b'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 10px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('洁厕灵', 0, -2); ctx.fillText('HCl', 0, 14);
    ctx.restore();

    // 右：白瓶 84 液 NaClO
    ctx.save(); ctx.translate(132, -36); ctx.rotate(-0.36);
    rr(ctx, -20, -34, 40, 74, 10); ctx.fillStyle = '#f8f4ea'; ctx.fill(); ctx.strokeStyle = '#6c6258'; ctx.lineWidth = 2; ctx.stroke();
    rr(ctx, -10, -46, 20, 14, 3); ctx.fillStyle = '#d44b38'; ctx.fill();
    ctx.fillStyle = '#2d4036'; ctx.font = '900 10px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('84液', 0, -2); ctx.fillText('NaClO', 0, 14);
    ctx.restore();

    // 若拼出 Cl2：黄绿剧毒氯气云翻腾！
    if (hasCl2) {
      const clG = ctx.createRadialGradient(0, -108, 14, 0, -108, 138);
      clG.addColorStop(0, 'rgba(176, 218, 56, 0.80)');
      clG.addColorStop(0.55, 'rgba(128, 168, 44, 0.42)');
      clG.addColorStop(1, 'rgba(128, 168, 44, 0)');
      ctx.fillStyle = clG; ctx.beginPath(); ctx.arc(0, -108, 138, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 6; i++) {
        const oy = -70 - ((t * 28 + i * 24) % 95);
        const ox = Math.sin(t * 2 + i * 1.4) * 34;
        ctx.fillStyle = 'rgba(170, 214, 58, 0.46)';
        ctx.beginPath(); ctx.arc(ox, oy, 22 + (i % 3) * 8, 0, Math.PI * 2); ctx.fill();
      }
      drawAutoPill(ctx, 0, -112, 'Cl₂ 剧毒黄绿气体逸出！', 'rgba(84,110,26,0.92)', '#d8f078', '#fbffe8');
    }
    ctx.restore();

    drawAutoPill(ctx, ix + iw * 0.5, iy + 26,
      hasCl2 ? '警报：洁厕灵 + 84 混倒必然释放氯气 Cl₂↑' : '凑出水(H₂O)与食盐(NaCl)，看看剩下 2 颗氯去哪',
      hasCl2 ? '#c43b2c' : 'rgba(252,247,238,0.95)', hasCl2 ? '#8c2216' : '#9db0a8', hasCl2 ? '#fff' : '#2d4036');

    ctx.fillStyle = '#24332c'; ctx.font = '800 11.5px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('7 颗原子守恒：H₂O + NaCl + Cl₂↑ 严禁混倒！', ix + iw * 0.5, iy + ih - 16);
  }

  // Scene 4: 灶火的能量差价 (CH4 + 2 O2 -> CO2 + 2 H2O, ΔH = -802 kJ)
  function drawStoveKettleScene(ctx, ix, iy, iw, ih, state, analysis, t) {
    const stoveY = iy + ih * 0.67;
    const wallG = ctx.createLinearGradient(ix, iy, ix, stoveY);
    wallG.addColorStop(0, '#f4e7cf'); wallG.addColorStop(1, '#e7d0af');
    ctx.fillStyle = wallG; ctx.fillRect(ix, iy, iw, stoveY - iy);
    ctx.fillStyle = '#4f4944'; ctx.fillRect(ix, stoveY, iw, 46);
    ctx.fillStyle = '#332e2b'; ctx.fillRect(ix, stoveY + 46, iw, iy + ih - stoveY - 46);

    const co2 = analysis.counts.CO2 || 0;
    const h2o = analysis.counts.H2O || 0;
    const heatProg = Math.min(1, co2 * 0.5 + Math.min(2, h2o) * 0.25);

    const kx = ix + iw * 0.36, ky = stoveY + 14;
    const sc = Math.min(1, ih / 390);
    ctx.save(); ctx.translate(kx, ky); ctx.scale(sc, sc);

    // 炉火（随放热进度燃起蓝金烈焰！）
    if (heatProg > 0.1) {
      for (let i = -3; i <= 3; i++) {
        const fx0 = i * 20;
        const fh = (18 + heatProg * 20) + Math.sin(t * 11 + i) * 3;
        ctx.beginPath(); ctx.moveTo(fx0, -fh); ctx.quadraticCurveTo(fx0 + 10, -6, fx0, 2); ctx.quadraticCurveTo(fx0 - 10, -6, fx0, -fh);
        ctx.fillStyle = '#3da6e8'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(fx0, -fh * 0.6); ctx.quadraticCurveTo(fx0 + 5, -4, fx0, 1); ctx.quadraticCurveTo(fx0 - 5, -4, fx0, -fh * 0.6);
        ctx.fillStyle = '#ffdf88'; ctx.fill();
      }
    }
    // 蒸汽
    if (heatProg > 0.4) {
      for (let i = 0; i < 4; i++) {
        const up = ((t * 32 + i * 26) % 90);
        ctx.fillStyle = 'rgba(255,252,246,' + (0.68 * (1 - up / 90)).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(-90 - up * 0.18, -118 - up, 12 + up * 0.16, 0, Math.PI * 2); ctx.fill();
      }
    }
    // 紫铜壶
    ctx.strokeStyle = '#5c2d14'; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-50, -56); ctx.quadraticCurveTo(-84, -74, -86, -108); ctx.stroke();
    ctx.strokeStyle = '#d67c46'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-50, -56); ctx.quadraticCurveTo(-84, -74, -86, -108); ctx.stroke();
    const kg = ctx.createRadialGradient(-22, -74, 10, 0, -56, 80);
    kg.addColorStop(0, '#f7be8a'); kg.addColorStop(0.55, '#d47642'); kg.addColorStop(1, '#8c3e1b');
    ctx.beginPath(); ctx.ellipse(0, -56, 68, 48, 0, 0, Math.PI * 2);
    ctx.fillStyle = kg; ctx.fill(); ctx.strokeStyle = '#562912'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -100, 38, 12, 0, 0, Math.PI * 2); ctx.fillStyle = '#e08b54'; ctx.fill(); ctx.stroke();
    ctx.restore();

    // 右侧：3 阶真实键能阶梯卡
    const ew = Math.min(156, iw * 0.40), eh = Math.min(238, ih - 54);
    const ex = ix + iw - ew - 10, ey = iy + 14;
    rr(ctx, ex, ey, ew, eh, 12);
    ctx.fillStyle = 'rgba(252,247,238,0.96)'; ctx.fill(); ctx.strokeStyle = '#c8ae88'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#473425'; ctx.font = '800 11px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('实时键能阶梯', ex + ew * 0.5, ey + 18);

    const dH = state.netDeltaH;
    ctx.font = '800 10.5px ui-monospace,monospace';
    ctx.fillStyle = '#b56a16'; ctx.fillText('断键吸热 +' + state.brokenEnergy + ' kJ', ex + ew * 0.5, ey + 56);
    ctx.fillStyle = '#1d664a'; ctx.fillText('成键放热 -' + state.formedEnergy + ' kJ', ex + ew * 0.5, ey + 84);
    rr(ctx, ex + 10, ey + eh - 44, ew - 20, 30, 8);
    ctx.fillStyle = dH < -200 ? '#fcebe6' : '#f1ebe0'; ctx.fill();
    ctx.strokeStyle = dH < -200 ? '#df8a7c' : '#cbb69b'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = dH < -200 ? '#b82c1c' : '#5b4534';
    ctx.font = '900 11px ui-monospace,monospace';
    ctx.fillText('ΔH = ' + (dH > 0 ? '+' : '') + dH + ' kJ', ex + ew * 0.5, ey + eh - 28);

    ctx.fillStyle = '#f9efe0'; ctx.font = '800 11.5px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(state.solved ? '净放热 -802 kJ/mol · 沸水滚滚！' : '成键放热远超断键吸热，差价就是火焰！', ix + iw * 0.5, iy + ih - 16);
  }

  // Scene 5: 空气里的铁锁链 (N2 + 3 H2 -> 2 NH3)
  function drawWheatFieldScene(ctx, ix, iy, iw, ih, state, analysis, t) {
    const nh3 = analysis.counts.NH3 || 0;
    const prog = Math.min(1, nh3 / 2);
    const horY = iy + ih * 0.46;

    // 天空渐青朗
    const sg = ctx.createLinearGradient(ix, iy, ix, horY);
    sg.addColorStop(0, prog > 0.5 ? '#7cc4e8' : '#d8ccb2');
    sg.addColorStop(1, prog > 0.5 ? '#dbeeff' : '#efe3cc');
    ctx.fillStyle = sg; ctx.fillRect(ix, iy, iw, horY - iy);

    // 阶梯农田（枯黄干裂 -> 肥沃翠绿麦浪！）
    const fg = ctx.createLinearGradient(ix, horY, ix, iy + ih);
    fg.addColorStop(0, prog >= 1 ? '#5cb368' : (prog > 0 ? '#a8b058' : '#c6a468'));
    fg.addColorStop(1, prog >= 1 ? '#2d7a46' : (prog > 0 ? '#6e843c' : '#927244'));
    ctx.fillStyle = fg; ctx.fillRect(ix, horY, iw, iy + ih - horY);

    // 随风起伏的麦穗
    const stalks = 18;
    for (let i = 0; i < stalks; i++) {
      const sx = ix + 18 + (iw - 36) * (i / (stalks - 1));
      const baseY = horY + 34 + (i % 3) * 28;
      const hStalk = (22 + prog * 48);
      const sway = Math.sin(t * 3 + i * 0.5) * (4 + prog * 6);
      ctx.strokeStyle = prog >= 1 ? '#1e5e32' : '#7a5c32'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx, baseY); ctx.quadraticCurveTo(sx + sway * 0.5, baseY - hStalk * 0.5, sx + sway, baseY - hStalk); ctx.stroke();
      if (prog > 0.3) {
        ctx.fillStyle = prog >= 1 ? '#f5c451' : '#b89b52';
        ctx.beginPath(); ctx.ellipse(sx + sway, baseY - hStalk, 4.5, 9, 0.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    drawAutoPill(ctx, ix + iw * 0.5, iy + 26,
      state.solved ? '合成氨 2 NH₃ 达成 · 枯田焕发绿麦浪！' : ('N≡N 三键 945 kJ · 已合成 NH₃ ' + nh3 + ' / 2'),
      state.solved ? '#1f7a58' : 'rgba(252,247,238,0.94)', state.solved ? '#14533c' : '#b8883c', state.solved ? '#fff' : '#4a3524');

    ctx.fillStyle = '#fff9ee'; ctx.font = '800 11.5px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('哈伯法固氮：铁触媒撬开氮气三键，养活半个地球！', ix + iw * 0.5, iy + ih - 16);
  }

  // Scene 6: 气体织成保鲜膜 (3 CH2=CH2 -> [锚]-(CH2)6-[锚])
  function drawClingFilmScene(ctx, ix, iy, iw, ih, state, analysis, t) {
    const tableY = iy + ih * 0.68;
    ctx.fillStyle = '#f3e9d6'; ctx.fillRect(ix, iy, iw, tableY - iy);
    ctx.fillStyle = '#be8e5c'; ctx.fillRect(ix, tableY, iw, iy + ih - tableY);

    const done = !!(analysis.counts.PE6_ANCHORED);
    const openDoubles = 3 - state.bonds.filter(function (b) { return b.o === 2; }).length;
    const prog = done ? 1 : Math.min(0.85, openDoubles * 0.25);

    const bx = ix + iw * 0.5, by = tableY + 8;
    const bw = Math.min(132, iw * 0.36);

    // 瓷果盘 + 新鲜草莓柑橘
    ctx.fillStyle = '#fffdf8'; ctx.strokeStyle = '#6c5a48'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(bx, by, bw, 32, 0, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    [[-34, -8, '#e11d48'], [0, -14, '#f97316'], [34, -8, '#e11d48'], [-16, -2, '#f59e0b'], [18, -2, '#dc2626']].forEach(function (f) {
      ctx.fillStyle = f[2]; ctx.beginPath(); ctx.arc(bx + f[0], by + f[1], 16, 0, Math.PI * 2); ctx.fill();
    });

    if (done) {
      // 紧绷晶莹的聚乙烯保鲜膜封住整个碗口！
      const fg = ctx.createLinearGradient(bx - bw, by - 36, bx + bw, by + 6);
      fg.addColorStop(0, 'rgba(224,242,254,0.45)'); fg.addColorStop(0.5, 'rgba(255,255,255,0.72)'); fg.addColorStop(1, 'rgba(186,230,253,0.45)');
      ctx.fillStyle = fg; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(bx, by - 14, bw + 6, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      // 尚未聚合的乙烯气体飘散泡泡
      for (let i = 0; i < 6; i++) {
        const up = ((t * 30 + i * 24) % 90);
        ctx.strokeStyle = 'rgba(100,116,139,0.55)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(bx + Math.sin(i * 1.7 + t) * 48, by - 28 - up, 8, 0, Math.PI * 2); ctx.stroke();
      }
    }

    drawAutoPill(ctx, ix + iw * 0.5, iy + 26,
      done ? '聚乙烯长链薄膜封口 · 锁鲜成功！' : ('已撬开双键 ' + Math.max(0, openDoubles) + '/3 · 连向左右链锚'),
      done ? '#1f7a58' : 'rgba(252,247,238,0.94)', done ? '#14533c' : '#c8ae88', done ? '#fff' : '#4a3524');

    ctx.fillStyle = '#332418'; ctx.font = '800 11.5px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('撬开乙烯 C=C 双键一弦，小气体首尾拉手织成柔性塑料膜！', ix + iw * 0.5, iy + ih - 16);
  }

  function renderFrame(ctx, W, H, state, analysis, ui) {
    const lay = computeLayout(W, H);
    drawBackground(ctx, W, H);
    drawMicroscopeStage(ctx, lay, state, analysis, ui);
    drawMacroFrame(ctx, lay, state, analysis, ui);
    return lay;
  }

  root.BondRenderer = {
    computeLayout: computeLayout,
    worldToScreen: worldToScreen,
    screenToWorld: screenToWorld,
    renderFrame: renderFrame
  };
})(typeof window !== 'undefined' ? window : global);
