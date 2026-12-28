/**
 * 《巧手造物》2.5D/3D 景泰蓝珐琅黄铜胡桃木棋盘渲染器与交互主控
 * - 100% 纯静态 Canvas 2D 精雕质感 + 零外链 + 目录自包含 + 全屏单指轻划 + 实盘 BFS 活提点
 */
(function () {
  'use strict';

  const E = window.CraftEngine;
  const Audio = window.CraftAudio;
  const PROGRESS_KEY = 'DAILY_GAMES_PROGRESS_V1';

  // DOM
  const canvas = document.getElementById('craft-canvas');
  const ctx = canvas.getContext('2d');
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

  // 状态
  let currentIdx = 0;
  let meta = null;
  let state = null;
  let history = [];
  let steps = 0;
  let won = false;
  let hintDir = null;
  let hintTimer = 0;
  const clearedSet = new Set();

  // 丝滑动画插值与粒子
  let anim = null;      // { fromAtoms, toAtoms, t, dur, rotPivot, rotGroup }
  let bump = null;      // { dx, dy, t, dur, x, y }
  let winGlow = 0;
  const sparks = [];
  const dust = [];
  for (let i = 0; i < 28; i++) {
    dust.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 1.8, ph: Math.random() * 6.28, sp: 0.25 + Math.random() * 0.45 });
  }

  // 跨页进度同步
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

  function spawnSparks(gx, gy, color, count) {
    for (let i = 0; i < (count || 14); i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 0.8 + Math.random() * 2.6;
      sparks.push({ x: gx, y: gy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.0, col: color || '#fde047', r: 2 + Math.random() * 2.6 });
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
    state.atoms.forEach(function (a) { spawnSparks(a.x, a.y, '#fde047', 12); });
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
      spawnSparks(bump.x, bump.y, '#fb7185', 8);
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
        spawnSparks((a.x + b.x) / 2, (a.y + b.y) / 2, '#fde68a', 12);
        if (Audio) Audio.playBond(totalBonds);
        playedSpecial = true;
      } else if (ev.type === 'kiln') {
        spawnSparks(ev.x, ev.y, '#fb923c', 18);
        if (Audio) Audio.playKiln(ev.order);
        playedSpecial = true;
      } else if (ev.type === 'slice') {
        spawnSparks(ev.x, ev.y, '#f43f5e', 16);
        if (Audio) Audio.playSlice();
        playedSpecial = true;
      } else if (ev.type === 'rotate') {
        rotEv = ev;
        spawnSparks(ev.pivotX, ev.pivotY, '#facc15', 14);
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
      rotPivot: rotEv ? { x: rotEv.pivotX, y: rotEv.pivotY } : null,
      rotGroup: rotEv ? new Set(rotEv.group) : null
    };
    state = res.state;

    if (res.coWarning) {
      updateHud(lvl.coWarning, true);
    } else {
      updateHud(lvl.tip, false);
    }

    if (res.solved) {
      triggerWin();
    }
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
      rotPivot: null,
      rotGroup: null
    };
    state = prev;
    hintDir = null;
    hintTimer = 0;
    const lvl = E.LEVELS[currentIdx];
    updateHud(E.checkCoWarning(lvl, state) ? lvl.coWarning : lvl.subtitle, E.checkCoWarning(lvl, state));
    if (Audio) Audio.playSlide();
  }

  function requestLiveHint() {
    if (won) return;
    const lvl = E.LEVELS[currentIdx];
    const res = E.solveBFS(lvl, state, 25000);
    if (res.solvable && res.path.length > 0) {
      hintDir = res.path[0];
      hintTimer = 4.2;
      const dn = E.DIRS[hintDir].name;
      updateHud('窑主活提点：试着向【' + dn + '】轻划一步（剩余约 ' + res.path.length + ' 步可成器）', false);
      if (Audio) Audio.playBond(2);
    } else {
      hintDir = null;
      updateHud('此局已入死角！轻点右上角【撤销】退回一两步试试别的方向', true);
      if (Audio) Audio.playBump();
    }
  }

  // --- 交互绑定（键盘 + 全屏单指滑动 + 轻触方向键 + 顶部按钮） ---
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
  });

  let ptrStart = null;
  boardWrap.addEventListener('pointerdown', function (ev) {
    ptrStart = { x: ev.clientX, y: ev.clientY, moved: false };
  });
  boardWrap.addEventListener('pointermove', function (ev) {
    if (!ptrStart) return;
    const dx = ev.clientX - ptrStart.x;
    const dy = ev.clientY - ptrStart.y;
    const thresh = 26;
    if (Math.hypot(dx, dy) >= thresh) {
      const dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      doMove(dir);
      // 连续滑动支持：重置起点实现丝滑连滑！
      ptrStart.x = ev.clientX;
      ptrStart.y = ev.clientY;
      ptrStart.moved = true;
    }
  });
  window.addEventListener('pointerup', function () { ptrStart = null; });
  window.addEventListener('pointercancel', function () { ptrStart = null; });

  document.querySelectorAll('.dkey').forEach(function (b) {
    b.onclick = function () { doMove(b.getAttribute('data-dir')); };
  });

  document.getElementById('btn-back-portal').onclick = goPortalHall;
  btnWinPortal.onclick = goPortalHall;
  document.getElementById('btn-prev').onclick = function () { loadLevel(currentIdx - 1); };
  document.getElementById('btn-next-nav').onclick = function () { loadLevel(currentIdx + 1); };
  document.getElementById('btn-undo').onclick = doUndo;
  document.getElementById('btn-reset').onclick = function () { loadLevel(currentIdx); };
  document.getElementById('btn-hint').onclick = requestLiveHint;
  document.getElementById('btn-win-replay').onclick = function () { loadLevel(currentIdx); };
  btnWinNext.onclick = function () { loadLevel(currentIdx + 1); };
  document.getElementById('btn-mute').onclick = function () {
    if (!Audio) return;
    Audio.setMuted(!Audio.isMuted());
    this.style.opacity = Audio.isMuted() ? '0.45' : '1';
  };
  document.getElementById('btn-open-gallery').onclick = function () {
    renderGallery();
    galleryOverlay.classList.remove('hidden');
  };
  document.getElementById('btn-close-gallery').onclick = function () {
    galleryOverlay.classList.add('hidden');
  };
  galleryOverlay.addEventListener('click', function (ev) {
    if (ev.target === galleryOverlay) galleryOverlay.classList.add('hidden');
  });

  // --- 2.5D/3D 景泰蓝珐琅黄铜胡桃木棋盘高精绘制 ---
  let cw = 800, ch = 560, dpr = 1;
  function resizeCanvas() {
    const r = boardWrap.getBoundingClientRect();
    cw = Math.max(280, Math.floor(r.width));
    ch = Math.max(240, Math.floor(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(cw * dpr);
    canvas.height = Math.floor(ch * dpr);
  }
  window.addEventListener('resize', resizeCanvas);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resizeCanvas).observe(boardWrap);
  resizeCanvas();

  function roundRectPath(c, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function hexPath(c, cx, cy, r) {
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }

  function drawBoard(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    // 漂浮金色日光微尘（背景完全透明，让宣纸暖阳桌底无缝贯通整屏！）
    dust.forEach(function (d) {
      const x = ((d.x + Math.sin(t * d.sp + d.ph) * 0.03) % 1 + 1) % 1 * cw;
      const y = ((d.y + Math.cos(t * d.sp * 0.8 + d.ph) * 0.025) % 1 + 1) % 1 * ch;
      ctx.fillStyle = 'rgba(255, 246, 212, ' + (0.28 + Math.sin(t * 2 + d.ph) * 0.18).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(x, y, d.r, 0, Math.PI * 2);
      ctx.fill();
    });

    if (!meta || !state) return;

    const pad = Math.min(cw, ch) < 420 ? 14 : 26;
    const cell = Math.floor(Math.min((cw - pad * 2 - 28) / meta.w, (ch - pad * 2 - 28) / meta.h, 82));
    const boardW = cell * meta.w;
    const boardH = cell * meta.h;
    const ox = Math.floor((cw - boardW) / 2);
    const oy = Math.floor((ch - boardH) / 2);
    const framePad = Math.max(11, Math.round(cell * 0.22));

    // 1. 手工胡桃木厚边框与柔和桌影
    ctx.save();
    ctx.shadowColor = 'rgba(42, 24, 8, 0.42)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    roundRectPath(ctx, ox - framePad, oy - framePad, boardW + framePad * 2, boardH + framePad * 2 + 7, 18);
    ctx.fillStyle = '#2d1c10';
    ctx.fill();
    ctx.restore();

    // 顶面胡桃木木纹板底
    const woodGrad = ctx.createLinearGradient(ox - framePad, oy - framePad, ox + boardW + framePad, oy + boardH + framePad);
    woodGrad.addColorStop(0, '#6a462b');
    woodGrad.addColorStop(0.5, '#54351e');
    woodGrad.addColorStop(1, '#3d2514');
    roundRectPath(ctx, ox - framePad, oy - framePad, boardW + framePad * 2, boardH + framePad * 2, 17);
    ctx.fillStyle = woodGrad;
    ctx.fill();

    // 细密拉丝黄铜外框镶线
    ctx.strokeStyle = 'rgba(234, 192, 112, 0.72)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 2. 雕刻格子凹槽与立体胡桃木墙块
    for (let y = 0; y < meta.h; y++) {
      for (let x = 0; x < meta.w; x++) {
        const px = ox + x * cell;
        const py = oy + y * cell;
        const key = x + ',' + y;
        if (meta.walls.has(key)) {
          // 凸起胡桃木墙块（带顶高光与底厚阴影）
          roundRectPath(ctx, px + 2, py + 2, cell - 4, cell - 4, 8);
          const wg = ctx.createLinearGradient(px, py, px, py + cell);
          wg.addColorStop(0, '#785033');
          wg.addColorStop(1, '#442a17');
          ctx.fillStyle = wg;
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 228, 182, 0.16)';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          // 下凹木格槽
          roundRectPath(ctx, px + 3, py + 3, cell - 6, cell - 6, 8);
          const cg = ctx.createLinearGradient(px, py, px, py + cell);
          cg.addColorStop(0, '#2e1d11');
          cg.addColorStop(1, '#462d1b');
          ctx.fillStyle = cg;
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 224, 170, 0.08)';
          ctx.lineWidth = 1;
          ctx.stroke();

          // 格位机关③：铜制 90° 顺时针转盘
          if (meta.rotators.has(key)) {
            const cx = px + cell * 0.5;
            const cy = py + cell * 0.5;
            const rr = cell * 0.36;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(t * 0.45);
            const rg = ctx.createRadialGradient(-rr * 0.3, -rr * 0.3, 2, 0, 0, rr);
            rg.addColorStop(0, '#fae09e');
            rg.addColorStop(0.65, '#c88c32');
            rg.addColorStop(1, '#754a12');
            ctx.beginPath();
            ctx.arc(0, 0, rr, 0, Math.PI * 2);
            ctx.fillStyle = rg;
            ctx.fill();
            ctx.strokeStyle = '#fff0c2';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            // 顺时针铜弧箭头
            ctx.beginPath();
            ctx.arc(0, 0, rr * 0.58, -0.8, 1.45 * Math.PI);
            ctx.strokeStyle = '#331e08';
            ctx.lineWidth = 2.4;
            ctx.stroke();
            ctx.fillStyle = '#331e08';
            ctx.beginPath();
            ctx.moveTo(rr * 0.58 + 5, -rr * 0.48);
            ctx.lineTo(rr * 0.58 - 4, -rr * 0.38);
            ctx.lineTo(rr * 0.58 + 2, -rr * 0.24);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
      }
    }

    // 3. 边位机关① 窑火纹边(kiln) 与 ② 红玉切刃(blade)
    const lvl = E.LEVELS[currentIdx];
    (lvl.edges || []).forEach(function (e) {
      const ax = ox + (e.a[0] + 0.5) * cell, ay = oy + (e.a[1] + 0.5) * cell;
      const bx = ox + (e.b[0] + 0.5) * cell, by = oy + (e.b[1] + 0.5) * cell;
      const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5;
      const horiz = (e.a[1] === e.b[1]); // 两个左右相邻格，边是竖直的
      const halfLen = cell * 0.39;

      ctx.save();
      if (e.type === 'kiln') {
        const pulse = 0.72 + Math.sin(t * 5.2) * 0.28;
        ctx.shadowColor = 'rgba(255, 130, 28, ' + pulse.toFixed(2) + ')';
        ctx.shadowBlur = 16;
        ctx.strokeStyle = '#ff922b';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (horiz) { ctx.moveTo(mx, my - halfLen); ctx.lineTo(mx, my + halfLen); }
        else { ctx.moveTo(mx - halfLen, my); ctx.lineTo(mx + halfLen, my); }
        ctx.stroke();
        ctx.strokeStyle = '#fff0b3';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        // 中央“+”火纹印
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#5c1f06';
        ctx.beginPath(); ctx.arc(mx, my, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = '#fff5cc'; ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('+', mx, my + 0.5);
      } else if (e.type === 'blade') {
        ctx.shadowColor = 'rgba(225, 29, 72, 0.65)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#be123c';
        ctx.beginPath();
        if (horiz) {
          ctx.moveTo(mx, my - halfLen - 3);
          ctx.lineTo(mx + 5, my);
          ctx.lineTo(mx, my + halfLen + 3);
          ctx.lineTo(mx - 5, my);
        } else {
          ctx.moveTo(mx - halfLen - 3, my);
          ctx.lineTo(mx, my + 5);
          ctx.lineTo(mx + halfLen + 3, my);
          ctx.lineTo(mx, my - 5);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
    });

    // 计算每个瓷扣当前渲染坐标（支持平滑滑动 + 90° 旋转弧线 + 撞墙弹性回弹）
    let ease = 1;
    if (anim) {
      const p = Math.min(1, anim.t / anim.dur);
      ease = 1 - Math.pow(1 - p, 3);
    }
    let bOffX = 0, bOffY = 0;
    if (bump) {
      const p = Math.min(1, bump.t / bump.dur);
      const wave = Math.sin(p * Math.PI) * 0.16;
      bOffX = bump.dx * wave * cell;
      bOffY = bump.dy * wave * cell;
    }

    const heroGroups = E.getConnectedGroups(state);
    const heroGroupSet = new Set(heroGroups.find(function (g) {
      return g.some(function (i) { return state.atoms[i].hero; });
    }) || [0]);

    const coords = state.atoms.map(function (a, i) {
      let gx = a.x, gy = a.y;
      if (anim) {
        const fa = anim.fromAtoms[i], ta = anim.toAtoms[i];
        gx = fa.x + (ta.x - fa.x) * ease;
        gy = fa.y + (ta.y - fa.y) * ease;
      }
      let sx = ox + (gx + 0.5) * cell;
      let sy = oy + (gy + 0.5) * cell;
      if (bump && heroGroupSet.has(i)) {
        sx += bOffX;
        sy += bOffY;
      }
      return { x: sx, y: sy };
    });

    // 4. 金缮流金连键杆（1 / 2 / 3 道并行金属拉丝金线）
    Object.keys(state.bonds).forEach(function (bk) {
      const ord = state.bonds[bk];
      if (!ord) return;
      const parts = bk.split('-');
      const i = Number(parts[0]), j = Number(parts[1]);
      const p1 = coords[i], p2 = coords[j];
      const dx = p2.x - p1.x, dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const offsets = ord === 1 ? [0] : (ord === 2 ? [-6.2, 6.2] : [-9.5, 0, 9.5]);

      offsets.forEach(function (off) {
        const x1 = p1.x + nx * off, y1 = p1.y + ny * off;
        const x2 = p2.x + nx * off, y2 = p2.y + ny * off;
        // 阴影底座
        ctx.strokeStyle = 'rgba(30, 16, 4, 0.65)';
        ctx.lineWidth = 7.5;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x1, y1 + 3); ctx.lineTo(x2, y2 + 3); ctx.stroke();
        // 金缮主杆
        const bg = ctx.createLinearGradient(x1, y1, x2, y2);
        bg.addColorStop(0, '#d89b32');
        bg.addColorStop(0.5, '#fff0b0');
        bg.addColorStop(1, '#c48322');
        ctx.strokeStyle = bg;
        ctx.lineWidth = 5.2;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      });
    });

    // 5. 景泰蓝珐琅黄铜立体元素瓷扣（H 氢 / O 氧 / N 氮 / C 碳）
    const rBase = cell * 0.38;
    state.atoms.forEach(function (a, i) {
      const p = coords[i];
      const free = E.freeValence(state, i);
      const isFull = (free === 0);
      const info = E.ELEMENTS[a.el];

      ctx.save();
      // 主控瓷扣呼吸金环
      if (a.hero && !won) {
        const pulse = 1 + Math.sin(t * 3.8) * 0.08;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rBase * 1.24 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 满扣窑变玉光晕
      if (isFull) {
        ctx.shadowColor = won ? 'rgba(253, 224, 71, 0.85)' : 'rgba(251, 191, 36, 0.45)';
        ctx.shadowBlur = won ? 22 : 12;
      } else {
        ctx.shadowColor = 'rgba(18, 10, 4, 0.52)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 6;
      }

      // 3D 底部拉丝黄铜厚度层
      const drawTileShape = function (cx, cy, rad) {
        if (a.el === 'C') roundRectPath(ctx, cx - rad * 0.94, cy - rad * 0.94, rad * 1.88, rad * 1.88, rad * 0.34);
        else if (a.el === 'N') hexPath(ctx, cx, cy, rad * 1.04);
        else { ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); }
      };

      drawTileShape(p.x, p.y + 4.5, rBase);
      ctx.fillStyle = '#7d5218';
      ctx.fill();

      // 瓷扣釉面本体
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      drawTileShape(p.x, p.y, rBase);
      const g = ctx.createRadialGradient(p.x - rBase * 0.32, p.y - rBase * 0.35, rBase * 0.1, p.x, p.y, rBase * 1.12);
      if (a.el === 'H') {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.65, '#f2eadb');
        g.addColorStop(1, '#c8baa0');
      } else if (a.el === 'O') {
        g.addColorStop(0, '#c8f3fc');
        g.addColorStop(0.58, '#4ba8c4');
        g.addColorStop(1, '#1d5d73');
      } else if (a.el === 'N') {
        g.addColorStop(0, '#fca68d');
        g.addColorStop(0.6, '#c43e2c');
        g.addColorStop(1, '#6f1911');
      } else {
        g.addColorStop(0, '#5a524c');
        g.addColorStop(0.55, '#26211e');
        g.addColorStop(1, '#0f0c0a');
      }
      ctx.fillStyle = g;
      ctx.fill();

      // 天青 O 氧瓷扣细腻冰裂纹装饰
      if (a.el === 'O') {
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(p.x - rBase, p.y - rBase * 0.2);
        ctx.lineTo(p.x - rBase * 0.2, p.y + rBase * 0.1);
        ctx.lineTo(p.x + rBase * 0.4, p.y - rBase * 0.5);
        ctx.moveTo(p.x - rBase * 0.2, p.y + rBase * 0.1);
        ctx.lineTo(p.x + rBase * 0.5, p.y + rBase * 0.7);
        ctx.stroke();
        ctx.restore();
      }

      // 拉丝黄铜高光镶边
      drawTileShape(p.x, p.y, rBase);
      const rimGrad = ctx.createLinearGradient(p.x - rBase, p.y - rBase, p.x + rBase, p.y + rBase);
      rimGrad.addColorStop(0, '#fff3c4');
      rimGrad.addColorStop(0.5, '#d99e34');
      rimGrad.addColorStop(1, '#8c5a14');
      ctx.strokeStyle = isFull ? '#fde68a' : rimGrad;
      ctx.lineWidth = isFull ? 3.4 : 2.8;
      ctx.stroke();

      // 釉面左上高光月牙
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.ellipse(p.x - rBase * 0.28, p.y - rBase * 0.34, rBase * 0.32, rBase * 0.16, -0.5, 0, Math.PI * 2);
      ctx.fill();

      // 清晰优雅的双标文字（英文符号 + 中文元素名，12–60 岁零门槛秒记！）
      const txtCol = a.el === 'H' ? '#4a3216' : (a.el === 'C' ? '#fde68a' : '#fffdf6');
      ctx.fillStyle = txtCol;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 ' + Math.round(rBase * 0.74) + 'px Georgia, serif';
      ctx.fillText(info.symbol, p.x, p.y - rBase * 0.14);
      ctx.font = '800 ' + Math.round(rBase * 0.44) + 'px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = a.el === 'H' ? '#7a5528' : 'rgba(255, 248, 228, 0.92)';
      ctx.fillText(info.cn, p.x, p.y + rBase * 0.44);

      // 悬空呼吸发光金珠（剩几个空扣就绕边漂浮几颗亮金珠！全扣满自动消散泛玉光！）
      if (free > 0) {
        for (let k = 0; k < free; k++) {
          const ang = t * 1.45 + (k * Math.PI * 2) / free - Math.PI / 2;
          const bx = p.x + Math.cos(ang) * (rBase + 7.5);
          const by = p.y + Math.sin(ang) * (rBase + 7.5);
          ctx.beginPath();
          ctx.arc(bx, by, 4.4, 0, Math.PI * 2);
          ctx.fillStyle = '#fde047';
          ctx.fill();
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
      ctx.restore();
    });

    // 6. 实盘 BFS 活提点淡金水墨箭头（仅提示下一步方向）
    if (hintDir && hintTimer > 0) {
      let heroIdx = 0;
      for (let i = 0; i < state.atoms.length; i++) if (state.atoms[i].hero) { heroIdx = i; break; }
      const hp = coords[heroIdx];
      const d = E.DIRS[hintDir];
      const bob = Math.sin(t * 7) * 6;
      const ax = hp.x + d.dx * (rBase + 22 + bob);
      const ay = hp.y + d.dy * (rBase + 22 + bob);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(Math.atan2(d.dy, d.dx));
      ctx.shadowColor = 'rgba(253, 224, 71, 0.9)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(-9, -9);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-9, 9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // 7. 碰撞火花与窑变流光粒子
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      const sx = ox + (s.x + 0.5) * cell;
      const sy = oy + (s.y + 0.5) * cell;
      ctx.fillStyle = s.col;
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.beginPath();
      ctx.arc(sx, sy, s.r * s.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  let lastTs = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    const t = now / 1000;

    if (anim) {
      anim.t += dt;
      if (anim.t >= anim.dur) anim = null;
    }
    if (bump) {
      bump.t += dt;
      if (bump.t >= bump.dur) bump = null;
    }
    if (hintTimer > 0) {
      hintTimer = Math.max(0, hintTimer - dt);
      if (hintTimer === 0) hintDir = null;
    }
    if (won && winGlow < 1) winGlow = Math.min(1, winGlow + dt * 2.2);

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.92;
      s.vy *= 0.92;
      s.life -= dt * 2.2;
      if (s.life <= 0) sparks.splice(i, 1);
    }

    drawBoard(t);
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
  requestAnimationFrame(loop);
})();
