/**
 * 《断键重连：万物分子局》— 60fps 交互主控（按球拖拽自动成键 + 划过空白切开化学键 + 催化剂热垫 + 箔金牌联动）
 */
(function () {
  'use strict';

  const E = window.BondEngine;
  const R = window.BondRenderer;
  const A = window.BondAudio;
  const STORAGE_KEY = 'daily_day02_bond_done';

  let doneMap = {};
  try { doneMap = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (e) { doneMap = {}; }

  function saveDone(stageId) {
    doneMap[String(stageId)] = true;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(doneMap)); } catch (e) {}
    try {
      const clearedArr = Object.keys(doneMap).filter(function (k) { return doneMap[k]; }).map(Number).sort(function (a, b) { return a - b; });
      const raw = localStorage.getItem('DAILY_GAMES_PROGRESS_V1');
      const all = raw ? JSON.parse(raw) : {};
      all.day02 = { cleared: clearedArr, lastStage: Math.min(E.LEVELS.length, stageId + 1) };
      localStorage.setItem('DAILY_GAMES_PROGRESS_V1', JSON.stringify(all));
    } catch (e) {}
  }

  const canvas = document.getElementById('bond-canvas');
  const ctx = canvas.getContext('2d');
  const chapLabel = document.getElementById('chap-label');
  const bsLeft = document.getElementById('bs-left');
  const bsMid = document.getElementById('bs-mid');
  const bsRight = document.getElementById('bs-right');
  const galOverlay = document.getElementById('gal-overlay');
  const galGrid = document.getElementById('gal-grid');
  const galProg = document.getElementById('gal-prog');

  let stageIdx = 0;
  let state = null;
  let analysis = null;
  let undoStack = [];
  let winShown = false;
  let curLayout = null;

  const ui = {
    clock: 0,
    dragAtomId: null,
    dragCompIds: [],
    dragStartWorld: { x: 0, y: 0 },
    dragInitPos: {},
    isSlicing: false,
    sliceTrail: [],
    snapPreview: null,
    particles: [],
    floaters: []
  };

  function pushUndo() {
    undoStack.push(JSON.stringify(state));
    if (undoStack.length > 24) undoStack.shift();
  }

  function spawnSparks(sx, sy, col, n) {
    for (let i = 0; i < (n || 12); i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 145;
      ui.particles.push({
        x: sx, y: sy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        r: 2.2 + Math.random() * 2.8, col: col || '#f59e0b',
        life: 0.48 + Math.random() * 0.25, maxLife: 0.72
      });
    }
  }

  function spawnFloater(sx, sy, text, bg, bd, tc) {
    ui.floaters.push({ x: sx, y: sy, vy: -34, text: text, bg: bg, bd: bd, tc: tc, life: 1.15, maxLife: 1.15 });
  }

  function refreshHUD() {
    const lvl = E.LEVELS[stageIdx];
    chapLabel.textContent = lvl.id + '/' + E.LEVELS.length + ' · ' + lvl.title + ' ▾';
    bsLeft.textContent = lvl.goalText;
    const dH = state.netDeltaH;
    bsMid.textContent = '净焓变 ΔH = ' + (dH > 0 ? '+' : '') + dH + ' kJ/mol';
    bsRight.textContent = analysis.unsaturated === 0
      ? (state.solved ? '反应达成 ✓' : '满键 · 尚非目标产物')
      : ('剩余孤键：' + analysis.unsaturated);
    bsRight.className = 'bs-right' + (analysis.unsaturated > 0 ? ' warn' : '');
  }

  function checkSolved() {
    analysis = E.recomputeMetrics(state);
    refreshHUD();
    if (state.solved && !winShown) {
      winShown = true;
      const lvl = E.LEVELS[stageIdx];
      saveDone(lvl.id);
      A.playWin();
      if (curLayout) spawnSparks(curLayout.cx, curLayout.cy, '#f5c451', 28);
      setTimeout(function () {
        if (window.FoilTarot) {
          window.FoilTarot.showWinDrop({
            gameId: 'day02',
            stageId: lvl.id,
            subtitle: '第' + lvl.roman + '关 · ' + lvl.subtitle + ' · ΔH ' + (state.netDeltaH > 0 ? '+' : '') + state.netDeltaH + ' kJ',
            isLast: stageIdx >= E.LEVELS.length - 1,
            replayLabel: '再玩一次',
            nextLabel: '下一关 →',
            portalLabel: '全 6 关圆满 · 回展馆 →',
            onReplay: function () { loadStage(stageIdx); },
            onNext: function () { loadStage(stageIdx + 1); },
            onPortal: function () { goPortal(); }
          });
        }
      }, 650);
    }
  }

  function loadStage(idx) {
    stageIdx = ((idx % E.LEVELS.length) + E.LEVELS.length) % E.LEVELS.length;
    state = E.createStageState(E.LEVELS[stageIdx].id);
    analysis = E.analyzeMolecules(state);
    undoStack = [];
    winShown = false;
    ui.dragAtomId = null;
    ui.snapPreview = null;
    ui.sliceTrail = [];
    if (window.FoilTarot) window.FoilTarot.hideWinDrop();
    galOverlay.classList.add('hidden');
    refreshHUD();
  }

  function goPortal() {
    const u = new URL(window.location.href);
    const parts = u.pathname.split('/');
    parts.pop(); parts.pop();
    u.pathname = parts.join('/') + '/index.html';
    window.location.href = u.toString();
  }

  // ---- 查找与原子相邻的整个分子团（按住单球时若满键可顺带轻拖整团，缺键单球优先自由拉出！） ----
  function getConnectedIds(startId) {
    const visited = {};
    const q = [startId];
    visited[startId] = true;
    while (q.length) {
      const u = q.shift();
      state.bonds.forEach(function (b) {
        if (b.a === u && !visited[b.b]) { visited[b.b] = true; q.push(b.b); }
        if (b.b === u && !visited[b.a]) { visited[b.a] = true; q.push(b.a); }
      });
    }
    return Object.keys(visited).map(Number);
  }

  // 线段与线段相交测试（水果忍者切键精准判定）
  function segIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
    function ccw(ax, ay, bx, by, cx, cy) { return (cy - ay) * (bx - ax) > (by - ay) * (cx - ax); }
    return (ccw(x1, y1, x3, y3, x4, y4) !== ccw(x2, y2, x3, y3, x4, y4)) &&
           (ccw(x1, y1, x2, y2, x3, y3) !== ccw(x1, y1, x2, y2, x4, y4));
  }

  function clampToDish(atom) {
    if (atom.fixed) return;
    const maxR = 212;
    const d = Math.hypot(atom.x, atom.y);
    if (d > maxR) {
      atom.x = (atom.x / d) * maxR;
      atom.y = (atom.y / d) * maxR;
    }
  }

  function findBestSnapPartner(dragAtom) {
    if (!dragAtom || E.freeSlots(state, dragAtom.id) <= 0) return null;
    let best = null, bestD = 92;
    state.atoms.forEach(function (other) {
      if (other.id === dragAtom.id) return;
      if (dragAtom.el === 'A' && other.el === 'A') return;
      if (E.freeSlots(state, other.id) <= 0) return;
      const existing = state.bonds.find(function (b) {
        return (b.a === dragAtom.id && b.b === other.id) || (b.a === other.id && b.b === dragAtom.id);
      });
      if (existing && existing.o >= 3) return;
      const d = Math.hypot(dragAtom.x - other.x, dragAtom.y - other.y);
      if (d < bestD) {
        bestD = d;
        const curO = existing ? existing.o : 0;
        const add = Math.min(E.freeSlots(state, dragAtom.id), E.freeSlots(state, other.id), 3 - curO);
        const rel = E.bondEnthalpy(dragAtom.el, other.el, curO + add) - (curO > 0 ? E.bondEnthalpy(dragAtom.el, other.el, curO) : 0);
        best = { a: dragAtom, b: other, released: Math.max(80, rel) };
      }
    });
    return best;
  }

  // ---- 指针手势（点击/拖拽原子 + 划过空白切键） ----
  let lastBounceTs = 0;

  canvas.addEventListener('pointerdown', function (ev) {
    if (!curLayout || !state) return;
    const sx = ev.clientX, sy = ev.clientY;
    const wPos = R.screenToWorld(curLayout, sx, sy);

    // 只在圆盘内响应交互
    if (Math.hypot(sx - curLayout.cx, sy - curLayout.cy) > curLayout.R + 14) return;

    // 1) 优先命中可拖动原子球
    let hitAtom = null;
    for (let i = state.atoms.length - 1; i >= 0; i--) {
      const a = state.atoms[i];
      if (a.fixed) continue;
      const hitR = E.ELEMENTS[a.el].r + 9;
      if (Math.hypot(wPos.x - a.x, wPos.y - a.y) <= hitR) {
        hitAtom = a; break;
      }
    }

    if (hitAtom) {
      pushUndo();
      A.playPick();
      ui.dragAtomId = hitAtom.id;
      ui.dragStartWorld = { x: wPos.x, y: wPos.y };
      // 若整个连通分子都不含固定锚，且该原子已满键或正在搬运整个分子团（如 N2 搬到催化剂热垫），则整团轻移！
      const comp = getConnectedIds(hitAtom.id);
      const hasFixed = comp.some(function (id) {
        const at = state.atoms.find(function (z) { return z.id === id; });
        return at && at.fixed;
      });
      const moveWhole = !hasFixed && (E.freeSlots(state, hitAtom.id) === 0 || comp.length <= 6);
      ui.dragCompIds = moveWhole ? comp : [hitAtom.id];
      ui.dragInitPos = {};
      ui.dragCompIds.forEach(function (id) {
        const at = state.atoms.find(function (z) { return z.id === id; });
        if (at) ui.dragInitPos[id] = { x: at.x, y: at.y };
      });
      return;
    }

    // 2) 空白处起手 → 水果忍者活化火花刀！
    ui.isSlicing = true;
    ui.sliceTrail = [{ x: sx, y: sy }];
  });

  window.addEventListener('pointermove', function (ev) {
    if (!curLayout || !state) return;
    const sx = ev.clientX, sy = ev.clientY;

    if (ui.dragAtomId !== null) {
      const wPos = R.screenToWorld(curLayout, sx, sy);
      const dx = wPos.x - ui.dragStartWorld.x;
      const dy = wPos.y - ui.dragStartWorld.y;
      ui.dragCompIds.forEach(function (id) {
        const at = state.atoms.find(function (z) { return z.id === id; });
        const init = ui.dragInitPos[id];
        if (at && init && !at.fixed) {
          at.x = init.x + dx;
          at.y = init.y + dy;
          clampToDish(at);
        }
      });
      // 查找拖动团中所有带空槽原子最近的吸附伙伴
      let best = null;
      for (let i = 0; i < ui.dragCompIds.length; i++) {
        const at = state.atoms.find(function (z) { return z.id === ui.dragCompIds[i]; });
        const cand = findBestSnapPartner(at);
        if (cand && ui.dragCompIds.indexOf(cand.b.id) < 0) {
          best = cand; break;
        }
      }
      // 也允许团内原子自己连（如第 2 关 C—C）
      if (!best) {
        const mainA = state.atoms.find(function (z) { return z.id === ui.dragAtomId; });
        best = findBestSnapPartner(mainA);
      }
      ui.snapPreview = best;
      return;
    }

    if (ui.isSlicing) {
      const prev = ui.sliceTrail[ui.sliceTrail.length - 1];
      ui.sliceTrail.push({ x: sx, y: sy });
      if (ui.sliceTrail.length > 14) ui.sliceTrail.shift();
      if (!prev || Math.hypot(sx - prev.x, sy - prev.y) < 4) return;

      for (let bi = state.bonds.length - 1; bi >= 0; bi--) {
        const b = state.bonds[bi];
        const nA = state.atoms.find(function (z) { return z.id === b.a; });
        const nB = state.atoms.find(function (z) { return z.id === b.b; });
        if (!nA || !nB) continue;
        const p1 = R.worldToScreen(curLayout, nA.x, nA.y);
        const p2 = R.worldToScreen(curLayout, nB.x, nB.y);
        if (segIntersect(prev.x, prev.y, sx, sy, p1.x, p1.y, p2.x, p2.y)) {
          pushUndo();
          const res = E.sliceBond(state, bi);
          const mx = (p1.x + p2.x) * 0.5, my = (p1.y + p2.y) * 0.5;
          if (res.ok) {
            A.playSlice();
            spawnSparks(mx, my, '#f59e0b', 14);
            spawnFloater(mx, my - 14, '断键 +' + res.absorbed + ' kJ', 'rgba(255,249,235,0.95)', '#d97706', '#8c4f10');
            // 切开后两颗原子轻柔弹开一点避免误重吸
            const vx = nB.x - nA.x, vy = nB.y - nA.y, d = Math.hypot(vx, vy) || 1;
            if (!nA.fixed) { nA.x -= (vx / d) * 14; nA.y -= (vy / d) * 14; clampToDish(nA); }
            if (!nB.fixed) { nB.x += (vx / d) * 14; nB.y += (vy / d) * 14; clampToDish(nB); }
            checkSolved();
          } else if (res.slap) {
            undoStack.pop();
            const now = performance.now();
            if (now - lastBounceTs > 500) {
              lastBounceTs = now;
              A.playBounce();
              spawnSparks(mx, my, '#60a5fa', 16);
              if (window.FoilTarot) window.FoilTarot.showSlap(res.slap, 'warn');
            }
          }
          break;
        }
      }
    }
  });

  window.addEventListener('pointerup', function () {
    if (ui.dragAtomId !== null) {
      if (ui.snapPreview) {
        const sp = ui.snapPreview;
        const res = E.tryConnect(state, sp.a.id, sp.b.id);
        if (res.ok) {
          A.playSnap(res.newOrder);
          const p1 = R.worldToScreen(curLayout, sp.a.x, sp.a.y);
          const p2 = R.worldToScreen(curLayout, sp.b.x, sp.b.y);
          const mx = (p1.x + p2.x) * 0.5, my = (p1.y + p2.y) * 0.5;
          spawnSparks(mx, my, '#10b981', 14);
          spawnFloater(mx, my - 14, '成键 -' + res.released + ' kJ', 'rgba(236,253,245,0.96)', '#10b981', '#065f46');
          checkSolved();
        }
      } else {
        // 检查整个拖拽团是否有任何靠近其他未饱和原子的机会
        for (let i = 0; i < ui.dragCompIds.length; i++) {
          const at = state.atoms.find(function (z) { return z.id === ui.dragCompIds[i]; });
          const cand = findBestSnapPartner(at);
          if (cand) {
            const res = E.tryConnect(state, cand.a.id, cand.b.id);
            if (res.ok) { A.playSnap(res.newOrder); checkSolved(); break; }
          }
        }
      }
      ui.dragAtomId = null;
      ui.dragCompIds = [];
      ui.snapPreview = null;
    }
    ui.isSlicing = false;
    ui.sliceTrail = [];
  });

  // ---- 温和弹簧排斥物理（防止原子堆叠重叠，同时保持化学键舒展清晰） ----
  function stepRelax(dt) {
    if (!state) return;
    const atoms = state.atoms;
    // 1) 键长弹簧松弛（理想键长 84）
    state.bonds.forEach(function (b) {
      const a = atoms.find(function (z) { return z.id === b.a; });
      const c = atoms.find(function (z) { return z.id === b.b; });
      if (!a || !c) return;
      const dx = c.x - a.x, dy = c.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const target = (a.el === 'H' || c.el === 'H') ? 68 : 86;
      const diff = (d - target) * Math.min(0.22, dt * 6);
      const ux = dx / d, uy = dy / d;
      if (!a.fixed && ui.dragAtomId !== a.id) { a.x += ux * diff * 0.5; a.y += uy * diff * 0.5; clampToDish(a); }
      if (!c.fixed && ui.dragAtomId !== c.id) { c.x -= ux * diff * 0.5; c.y -= uy * diff * 0.5; clampToDish(c); }
    });
    // 2) 非重叠软斥力
    for (let i = 0; i < atoms.length; i++) {
      for (let j = i + 1; j < atoms.length; j++) {
        const a = atoms[i], c = atoms[j];
        const minD = E.ELEMENTS[a.el].r + E.ELEMENTS[c.el].r + 14;
        const dx = c.x - a.x, dy = c.y - a.y;
        const d = Math.hypot(dx, dy) || 0.1;
        if (d < minD) {
          const push = (minD - d) * 0.14;
          const ux = dx / d, uy = dy / d;
          if (!a.fixed && ui.dragAtomId !== a.id) { a.x -= ux * push; a.y -= uy * push; clampToDish(a); }
          if (!c.fixed && ui.dragAtomId !== c.id) { c.x += ux * push; c.y += uy * push; clampToDish(c); }
        }
      }
    }
  }

  // ---- 顶部按钮与选关图录 ----
  function renderGallery() {
    const doneCnt = Object.keys(doneMap).filter(function (k) { return doneMap[k]; }).length;
    galProg.textContent = '已通关 ' + doneCnt + ' / ' + E.LEVELS.length + ' 关';
    galGrid.innerHTML = '';
    E.LEVELS.forEach(function (lvl, idx) {
      const done = !!doneMap[String(lvl.id)];
      const card = document.createElement('button');
      card.className = 'gal-card' + (idx === stageIdx ? ' active' : '') + (done ? ' done' : '');
      card.innerHTML =
        '<div class="gc-top"><span>第 ' + lvl.roman + ' 关</span>' + (done ? '<span class="gc-done">已集箔金牌 ✓</span>' : '<span>待拆解</span>') + '</div>' +
        '<div class="gc-title">' + lvl.title + '</div>' +
        '<div class="gc-sub">' + lvl.subtitle + '</div>';
      card.onclick = function () { A.playPick(); loadStage(idx); };
      galGrid.appendChild(card);
    });
  }

  document.getElementById('btn-back-portal').onclick = goPortal;
  document.getElementById('btn-prev').onclick = function () { A.playPick(); loadStage(stageIdx - 1); };
  document.getElementById('btn-next').onclick = function () { A.playPick(); loadStage(stageIdx + 1); };
  document.getElementById('btn-open-gallery').onclick = function () { A.playPick(); renderGallery(); galOverlay.classList.remove('hidden'); };
  document.getElementById('btn-close-gallery').onclick = function () { galOverlay.classList.add('hidden'); };
  galOverlay.addEventListener('click', function (ev) { if (ev.target === galOverlay) galOverlay.classList.add('hidden'); });
  document.getElementById('btn-undo').onclick = function () {
    if (!undoStack.length) return;
    state = JSON.parse(undoStack.pop());
    analysis = E.analyzeMolecules(state);
    winShown = false;
    A.playPick();
    refreshHUD();
  };
  document.getElementById('btn-hint').onclick = function () {
    A.playPick();
    const lvl = E.LEVELS[stageIdx];
    if (window.FoilTarot) window.FoilTarot.showSlap(lvl.goalText, 'gold');
    bsLeft.textContent = lvl.hint;
  };
  document.getElementById('btn-reset').onclick = function () { A.playPick(); loadStage(stageIdx); };
  document.getElementById('btn-mute').onclick = function () {
    const m = !A.isMuted(); A.setMuted(m); this.style.opacity = m ? '0.45' : '1';
  };
  window.addEventListener('keydown', function (e) {
    if (e.key === 'r' || e.key === 'R') loadStage(stageIdx);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') document.getElementById('btn-undo').click();
  });

  // ---- 自适应高清 Canvas 60fps 主循环 ----
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  let lastTs = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    ui.clock += dt;

    stepRelax(dt);

    for (let i = ui.particles.length - 1; i >= 0; i--) {
      const p = ui.particles[i];
      p.life -= dt;
      if (p.life <= 0) { ui.particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94;
    }
    for (let i = ui.floaters.length - 1; i >= 0; i--) {
      const f = ui.floaters[i];
      f.life -= dt;
      if (f.life <= 0) { ui.floaters.splice(i, 1); continue; }
      f.y += f.vy * dt;
    }

    if (state) {
      curLayout = R.renderFrame(ctx, window.innerWidth, window.innerHeight, state, analysis, ui);
    }
  }

  const params = new URLSearchParams(window.location.search);
  const hashMatch = (window.location.hash || '').match(/stage=(\d+)/);
  const rawS = params.get('stage') || (hashMatch ? hashMatch[1] : '1');
  const initS = Math.max(1, Math.min(E.LEVELS.length, parseInt(rawS || '1', 10) || 1));
  loadStage(initS - 1);
  requestAnimationFrame(loop);
})();
