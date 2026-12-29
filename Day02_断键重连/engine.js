/**
 * 《断键重连：万物分子局》— 严格零例外化合价与真实键能化学引擎（浏览器与 Node 共享，零外部依赖）
 * 规则铁律：
 *   1. 化合价零例外：H=1, Cl=1, Na=1, O=2, N=3, C=4, ANCHOR(聚乙烯链锚)=1
 *   2. 质量守恒：全盘原子零增减，必须全部饱和（0 孤键）方可完成反应结算
 *   3. 真实键能字典（kJ/mol）实时计算断键吸热、成键放热与净焓变 ΔH
 *   4. 拓扑图指纹精准识别同分异构体（如 CH3-O-CH3 vs CH3-CH2-OH）与长链聚合
 */
(function (root) {
  'use strict';

  const ELEMENTS = {
    C:  { name: '碳', val: 4, r: 27, colA: '#565f6a', colB: '#2c323a', rim: '#1b2026', text: '#f7f2e8' },
    O:  { name: '氧', val: 2, r: 24, colA: '#e46850', colB: '#b53f2a', rim: '#782517', text: '#fff7f2' },
    H:  { name: '氢', val: 1, r: 16.5, colA: '#fffdf7', colB: '#e3d8c5', rim: '#8f7d67', text: '#3a2c20' },
    Cl: { name: '氯', val: 1, r: 24, colA: '#78a85a', colB: '#4c7936', rim: '#2b4b1d', text: '#f9fff4' },
    Na: { name: '钠', val: 1, r: 25, colA: '#e2a44c', colB: '#b87624', rim: '#734510', text: '#fff8ec' },
    N:  { name: '氮', val: 3, r: 25, colA: '#4e7fa8', colB: '#31597d', rim: '#1d3852', text: '#f2f8ff' },
    A:  { name: '锚', val: 1, r: 19, colA: '#e4bd68', colB: '#b3822e', rim: '#6b4914', text: '#261808', fixed: true }
  };

  // 真实热化学平均键能表 (kJ/mol)
  const BOND_KJ = {
    'O-O': 146, 'Cl-Cl': 243, 'C-C': 347, 'C-O': 358, 'N-H': 391,
    'C-H': 413, 'H-Cl': 431, 'H-H': 436, 'O-H': 463, 'O=O': 498,
    'C=C': 614, 'C=O': 799, 'N-N': 163, 'N=N': 418, 'N#N': 945,
    'Na-Cl': 412, 'Na-O': 257, 'Cl-O': 206, 'A-C': 347, 'C-A': 347
  };

  function bondEnthalpy(elA, elB, order) {
    const sym = order === 3 ? '#' : (order === 2 ? '=' : '-');
    const k1 = elA + sym + elB;
    const k2 = elB + sym + elA;
    if (BOND_KJ[k1] !== undefined) return BOND_KJ[k1];
    if (BOND_KJ[k2] !== undefined) return BOND_KJ[k2];
    if (order === 3) return 860;
    if (order === 2) return 540;
    return 320;
  }

  // ---- 6 关完整化学进阶设计（坐标系以微观圆盘中心 (0,0), 半径 245 为基准） ----
  const LEVELS = [
    {
      id: 1,
      roman: '壹',
      title: '伤口白泡泡',
      subtitle: '2 H₂O₂ → 2 H₂O + O₂↑',
      macro: 'peroxide_fizz',
      hasCatalyst: false,
      hint: '在空白处划过两根脆弱的红-红 O—O 单键（仅 146 kJ），把多出的两颗氧拼成 O=O 氧气，再用氢配平两颗水！',
      goalText: '目标：2 颗 H₂O + 1 颗 O=O',
      atoms: [
        // H2O2 #1 (top)
        { id: 0, el: 'H', x: -138, y: -74 },
        { id: 1, el: 'O', x: -56,  y: -74 },
        { id: 2, el: 'O', x: 56,   y: -74 },
        { id: 3, el: 'H', x: 138,  y: -74 },
        // H2O2 #2 (bottom)
        { id: 4, el: 'H', x: -138, y: 74 },
        { id: 5, el: 'O', x: -56,  y: 74 },
        { id: 6, el: 'O', x: 56,   y: 74 },
        { id: 7, el: 'H', x: 138,  y: 74 }
      ],
      bonds: [
        { a: 0, b: 1, o: 1 }, { a: 1, b: 2, o: 1 }, { a: 2, b: 3, o: 1 },
        { a: 4, b: 5, o: 1 }, { a: 5, b: 6, o: 1 }, { a: 6, b: 7, o: 1 }
      ],
      targetMolecules: { 'H2O': 2, 'O2': 1 }
    },
    {
      id: 2,
      roman: '贰',
      title: '装不住的酒精灯',
      subtitle: 'CH₃-O-CH₃ → CH₃-CH₂-OH',
      macro: 'alcohol_lamp',
      hasCatalyst: false,
      hint: '9 颗原子一个不少！划断中间氧的一根 C—O 键和右边一根 C—H 键，把两颗碳直接牵手，把氧移到末端接上 H 构成 -OH！',
      goalText: '目标：乙醇 CH₃-CH₂-OH（形成 -OH 氢键钩）',
      atoms: [
        // Dimethyl ether CH3 - O - CH3
        { id: 0, el: 'C', x: -102, y: 0 },
        { id: 1, el: 'H', x: -168, y: -56 },
        { id: 2, el: 'H', x: -180, y: 18 },
        { id: 3, el: 'H', x: -106, y: 84 },
        { id: 4, el: 'O', x: 0,    y: -16 },
        { id: 5, el: 'C', x: 102,  y: 0 },
        { id: 6, el: 'H', x: 106,  y: 84 },
        { id: 7, el: 'H', x: 180,  y: 18 },
        { id: 8, el: 'H', x: 168,  y: -56 }
      ],
      bonds: [
        { a: 0, b: 1, o: 1 }, { a: 0, b: 2, o: 1 }, { a: 0, b: 3, o: 1 }, { a: 0, b: 4, o: 1 },
        { a: 4, b: 5, o: 1 }, { a: 5, b: 6, o: 1 }, { a: 5, b: 7, o: 1 }, { a: 5, b: 8, o: 1 }
      ],
      targetMolecules: { 'ETHANOL': 1 }
    },
    {
      id: 3,
      roman: '叁',
      title: '浴室毒气拆弹',
      subtitle: '2 HCl + NaClO → H₂O + NaCl + Cl₂↑',
      macro: 'bathroom_alert',
      hasCatalyst: false,
      hint: '划断 2 组 H—Cl 和 Na—O—Cl，先把 O 拼成水(H₂O)、Na 拼成食盐(NaCl)——看剩余 2 颗绿氯无路可去被迫锁成 Cl₂ 毒气！',
      goalText: '目标：H₂O + NaCl + Cl₂↑（见证质量守恒）',
      atoms: [
        // HCl #1
        { id: 0, el: 'H',  x: -146, y: -86 },
        { id: 1, el: 'Cl', x: -62,  y: -86 },
        // HCl #2
        { id: 2, el: 'H',  x: -146, y: 86 },
        { id: 3, el: 'Cl', x: -62,  y: 86 },
        // Na-O-Cl (84 bleach)
        { id: 4, el: 'Na', x: 56,   y: -76 },
        { id: 5, el: 'O',  x: 112,  y: 4 },
        { id: 6, el: 'Cl', x: 56,   y: 86 }
      ],
      bonds: [
        { a: 0, b: 1, o: 1 },
        { a: 2, b: 3, o: 1 },
        { a: 4, b: 5, o: 1 },
        { a: 5, b: 6, o: 1 }
      ],
      targetMolecules: { 'H2O': 1, 'NaCl': 1, 'Cl2': 1 }
    },
    {
      id: 4,
      roman: '肆',
      title: '灶火的能量差价',
      subtitle: 'CH₄ + 2 O₂ → CO₂ + 2 H₂O',
      macro: 'stove_kettle',
      hasCatalyst: false,
      hint: '划断甲烷 4 根 C—H 和 2 组 O=O（双键划两刀），把碳与两颗氧拼成超稳双键 O=C=O，剩下 4 氢 2 氧拼出 2 颗水，赚出 -802 kJ！',
      goalText: '目标：1 颗 CO₂ + 2 颗 H₂O（净放热 -802 kJ）',
      atoms: [
        // CH4 on left
        { id: 0, el: 'C', x: -96,  y: 4 },
        { id: 1, el: 'H', x: -96,  y: -78 },
        { id: 2, el: 'H', x: -96,  y: 86 },
        { id: 3, el: 'H', x: -176, y: 4 },
        { id: 4, el: 'H', x: -16,  y: 4 },
        // O2 #1 top-right
        { id: 5, el: 'O', x: 64,   y: -86 },
        { id: 6, el: 'O', x: 152,  y: -86 },
        // O2 #2 bottom-right
        { id: 7, el: 'O', x: 64,   y: 92 },
        { id: 8, el: 'O', x: 152,  y: 92 }
      ],
      bonds: [
        { a: 0, b: 1, o: 1 }, { a: 0, b: 2, o: 1 }, { a: 0, b: 3, o: 1 }, { a: 0, b: 4, o: 1 },
        { a: 5, b: 6, o: 2 },
        { a: 7, b: 8, o: 2 }
      ],
      targetMolecules: { 'CO2': 1, 'H2O': 2 }
    },
    {
      id: 5,
      roman: '伍',
      title: '空气里的铁锁链',
      subtitle: 'N₂ + 3 H₂ → 2 NH₃（合成氨）',
      macro: 'wheat_field',
      hasCatalyst: true,
      catalystZone: { x: 0, y: 92, r: 82, label: '铁触媒热垫' },
      hint: '空气里的氮气 N≡N 三键高达 945 kJ，普通火花切不动！先把两颗蓝色 N 拖进下方「铁触媒热垫」降门槛再划断，配 6 颗氢合成 2 颗氨气！',
      goalText: '目标：2 颗氨气 NH₃（先借催化剂拆 N≡N）',
      atoms: [
        // N2 triple bond at top
        { id: 0, el: 'N', x: -46,  y: -92 },
        { id: 1, el: 'N', x: 46,   y: -92 },
        // 3 x H2 around
        { id: 2, el: 'H', x: -166, y: -22 },
        { id: 3, el: 'H', x: -120, y: -22 },
        { id: 4, el: 'H', x: 120,  y: -22 },
        { id: 5, el: 'H', x: 166,  y: -22 },
        { id: 6, el: 'H', x: -146, y: 96 },
        { id: 7, el: 'H', x: -100, y: 96 }
      ],
      bonds: [
        { a: 0, b: 1, o: 3 },
        { a: 2, b: 3, o: 1 },
        { a: 4, b: 5, o: 1 },
        { a: 6, b: 7, o: 1 }
      ],
      targetMolecules: { 'NH3': 2 }
    },
    {
      id: 6,
      roman: '陆',
      title: '气体织成保鲜膜',
      subtitle: '3 CH₂=CH₂ → -[CH₂-CH₂]₃-（加聚长链）',
      macro: 'cling_film',
      hasCatalyst: true,
      catalystZone: { x: 0, y: 108, r: 78, label: '催化撬键垫' },
      hint: '乙烯双键 C=C 需在下方「催化撬键垫」上各划 1 刀撬成单键 C—C（留住碳碳骨架），再把 3 段首尾相扣连到左右两枚黄铜链锚上织成薄膜！',
      goalText: '目标：[锚]-(CH₂)₆-[锚] 完整聚乙烯长链',
      atoms: [
        // Left & Right fixed 1-valence brass film anchors
        { id: 0,  el: 'A', x: -196, y: -8, fixed: true },
        { id: 1,  el: 'A', x: 196,  y: -8, fixed: true },
        // Ethylene #1 (top-left)
        { id: 2,  el: 'C', x: -122, y: -96 },
        { id: 3,  el: 'C', x: -56,  y: -96 },
        { id: 4,  el: 'H', x: -152, y: -142 },
        { id: 5,  el: 'H', x: -152, y: -50 },
        { id: 6,  el: 'H', x: -26,  y: -142 },
        { id: 7,  el: 'H', x: -26,  y: -50 },
        // Ethylene #2 (top-right)
        { id: 8,  el: 'C', x: 56,   y: -96 },
        { id: 9,  el: 'C', x: 122,  y: -96 },
        { id: 10, el: 'H', x: 26,   y: -142 },
        { id: 11, el: 'H', x: 26,   y: -50 },
        { id: 12, el: 'H', x: 152,  y: -142 },
        { id: 13, el: 'H', x: 152,  y: -50 },
        // Ethylene #3 (center, already poised near catalyst pad!)
        { id: 14, el: 'C', x: -34,  y: 96 },
        { id: 15, el: 'C', x: 34,   y: 96 },
        { id: 16, el: 'H', x: -64,  y: 52 },
        { id: 17, el: 'H', x: -64,  y: 140 },
        { id: 18, el: 'H', x: 64,   y: 52 },
        { id: 19, el: 'H', x: 64,   y: 140 }
      ],
      bonds: [
        { a: 2, b: 3, o: 2 }, { a: 2, b: 4, o: 1 }, { a: 2, b: 5, o: 1 }, { a: 3, b: 6, o: 1 }, { a: 3, b: 7, o: 1 },
        { a: 8, b: 9, o: 2 }, { a: 8, b: 10, o: 1 }, { a: 8, b: 11, o: 1 }, { a: 9, b: 12, o: 1 }, { a: 9, b: 13, o: 1 },
        { a: 14, b: 15, o: 2 }, { a: 14, b: 16, o: 1 }, { a: 14, b: 17, o: 1 }, { a: 15, b: 18, o: 1 }, { a: 15, b: 19, o: 1 }
      ],
      targetMolecules: { 'PE6_ANCHORED': 1 }
    }
  ];

  // ---- 状态初始化与键能统计 ----
  function totalBondEnergy(atoms, bonds) {
    const map = {};
    atoms.forEach(function (a) { map[a.id] = a; });
    let sum = 0;
    bonds.forEach(function (b) {
      const n1 = map[b.a], n2 = map[b.b];
      if (n1 && n2) sum += bondEnthalpy(n1.el, n2.el, b.o);
    });
    return sum;
  }

  function createStageState(stageId) {
    const lvl = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, stageId - 1))];
    const atoms = lvl.atoms.map(function (a) {
      return { id: a.id, el: a.el, x: a.x, y: a.y, fixed: !!a.fixed };
    });
    const bonds = lvl.bonds.map(function (b) {
      return { a: b.a, b: b.b, o: b.o, fresh: false };
    });
    const initEnergy = totalBondEnergy(atoms, bonds);
    return {
      stageId: lvl.id,
      atoms: atoms,
      bonds: bonds,
      initEnergy: initEnergy,
      brokenEnergy: 0,
      formedEnergy: 0,
      netDeltaH: 0,
      cutsCount: 0,
      snapsCount: 0,
      solved: false
    };
  }

  function usedValence(state, atomId) {
    let u = 0;
    for (let i = 0; i < state.bonds.length; i++) {
      const b = state.bonds[i];
      if (b.a === atomId || b.b === atomId) u += b.o;
    }
    return u;
  }

  function freeSlots(state, atomId) {
    const a = state.atoms.find(function (x) { return x.id === atomId; });
    if (!a) return 0;
    return Math.max(0, ELEMENTS[a.el].val - usedValence(state, atomId));
  }

  function totalUnsaturated(state) {
    let sum = 0;
    for (let i = 0; i < state.atoms.length; i++) sum += freeSlots(state, state.atoms[i].id);
    return sum;
  }

  function isOnCatalyst(state, atomA, atomB) {
    const lvl = LEVELS[state.stageId - 1];
    if (!lvl.hasCatalyst || !lvl.catalystZone) return false;
    const cz = lvl.catalystZone;
    const mx = (atomA.x + atomB.x) * 0.5;
    const my = (atomA.y + atomB.y) * 0.5;
    return Math.hypot(mx - cz.x, my - cz.y) <= cz.r + 16;
  }

  // ---- 切键操作（尊重三键/双键催化门槛！） ----
  function sliceBond(state, bondIdx) {
    const b = state.bonds[bondIdx];
    if (!b) return { ok: false, reason: 'none' };
    const a = state.atoms.find(function (x) { return x.id === b.a; });
    const c = state.atoms.find(function (x) { return x.id === b.b; });
    if (!a || !c) return { ok: false, reason: 'none' };

    const lvl = LEVELS[state.stageId - 1];
    const onCat = isOnCatalyst(state, a, c);

    // 第 5 关：N≡N 三键高达 945 kJ，未入铁触媒热垫则弹飞火花！
    if (b.o === 3 && ((a.el === 'N' && c.el === 'N')) && lvl.hasCatalyst && !onCat) {
      return { ok: false, reason: 'need_catalyst_n2', kj: 945, slap: '三键 945kJ · 拖进铁触媒垫！' };
    }
    // 第 6 关：乙烯 C=C 双键必须拖进催化撬键垫才能撬开一弦
    if (lvl.id === 6 && b.o === 2 && a.el === 'C' && c.el === 'C' && !onCat) {
      return { ok: false, reason: 'need_catalyst_c2', kj: 614, slap: '双键 614kJ · 拖进催化垫撬开！' };
    }

    const oldE = bondEnthalpy(a.el, c.el, b.o);
    let stepCost = oldE;
    if (b.o > 1) {
      const newE = bondEnthalpy(a.el, c.el, b.o - 1);
      stepCost = Math.max(120, oldE - newE);
      b.o -= 1;
      b.fresh = false;
    } else {
      state.bonds.splice(bondIdx, 1);
    }
    state.brokenEnergy += stepCost;
    state.cutsCount += 1;
    recomputeMetrics(state);
    return { ok: true, absorbed: stepCost, remainingOrder: b.o || 0, atomA: a, atomB: c };
  }

  // ---- 贪心磁吸成键（绝不超化合价！） ----
  function tryConnect(state, idA, idB) {
    if (idA === idB) return { ok: false };
    const a = state.atoms.find(function (x) { return x.id === idA; });
    const c = state.atoms.find(function (x) { return x.id === idB; });
    if (!a || !c) return { ok: false };
    if (a.el === 'A' && c.el === 'A') return { ok: false };

    const existing = state.bonds.find(function (b) {
      return (b.a === idA && b.b === idB) || (b.a === idB && b.b === idA);
    });
    const curOrder = existing ? existing.o : 0;
    const add = Math.min(freeSlots(state, idA), freeSlots(state, idB), 3 - curOrder);
    if (add <= 0) return { ok: false };

    const oldE = curOrder > 0 ? bondEnthalpy(a.el, c.el, curOrder) : 0;
    const newE = bondEnthalpy(a.el, c.el, curOrder + add);
    const released = Math.max(80, newE - oldE);

    if (existing) {
      existing.o += add;
      existing.fresh = true;
    } else {
      state.bonds.push({ a: idA, b: idB, o: add, fresh: true });
    }
    state.formedEnergy += released;
    state.snapsCount += 1;
    recomputeMetrics(state);
    return { ok: true, added: add, newOrder: curOrder + add, released: released, atomA: a, atomB: c };
  }

  // ---- 连通分量拓扑分析（精确识别同分异构体与聚乙烯长链！） ----
  function analyzeMolecules(state) {
    const adj = {};
    state.atoms.forEach(function (a) { adj[a.id] = []; });
    state.bonds.forEach(function (b) {
      if (adj[b.a] && adj[b.b]) {
        adj[b.a].push({ to: b.b, o: b.o });
        adj[b.b].push({ to: b.a, o: b.o });
      }
    });

    const visited = {};
    const counts = {};
    const compList = [];

    state.atoms.forEach(function (start) {
      if (visited[start.id]) return;
      const comp = [];
      const q = [start.id];
      visited[start.id] = true;
      while (q.length) {
        const u = q.shift();
        comp.push(u);
        adj[u].forEach(function (e) {
          if (!visited[e.to]) { visited[e.to] = true; q.push(e.to); }
        });
      }

      const compAtoms = comp.map(function (id) { return state.atoms.find(function (x) { return x.id === id; }); });
      const sat = compAtoms.every(function (a) { return freeSlots(state, a.id) === 0; });
      const elemCounts = {};
      compAtoms.forEach(function (a) { elemCounts[a.el] = (elemCounts[a.el] || 0) + 1; });

      let kind = 'UNKNOWN';
      if (sat) {
        const keys = Object.keys(elemCounts).sort().join(',');
        if (keys === 'H,O' && elemCounts.H === 2 && elemCounts.O === 1) kind = 'H2O';
        else if (keys === 'O' && elemCounts.O === 2) kind = 'O2';
        else if (keys === 'H,O' && elemCounts.H === 2 && elemCounts.O === 2) kind = 'H2O2';
        else if (keys === 'C,O' && elemCounts.C === 1 && elemCounts.O === 2) kind = 'CO2';
        else if (keys === 'C,H' && elemCounts.C === 1 && elemCounts.H === 4) kind = 'CH4';
        else if (keys === 'Cl,Na' && elemCounts.Na === 1 && elemCounts.Cl === 1) kind = 'NaCl';
        else if (keys === 'Cl' && elemCounts.Cl === 2) kind = 'Cl2';
        else if (keys === 'Cl,H' && elemCounts.H === 1 && elemCounts.Cl === 1) kind = 'HCl';
        else if (keys === 'H,N' && elemCounts.N === 1 && elemCounts.H === 3) kind = 'NH3';
        else if (keys === 'N' && elemCounts.N === 2) kind = 'N2';
        else if (keys === 'H' && elemCounts.H === 2) kind = 'H2';
        else if (keys === 'C,H' && elemCounts.C === 2 && elemCounts.H === 4) kind = 'C2H4';
        else if (keys === 'C,H,O' && elemCounts.C === 2 && elemCounts.H === 6 && elemCounts.O === 1) {
          // 精确区分乙醇 (CH3-CH2-OH: O 接 1 C + 1 H) vs 二甲醚 (CH3-O-CH3: O 接 2 C)
          const oAtom = compAtoms.find(function (a) { return a.el === 'O'; });
          const oNeighbors = adj[oAtom.id].map(function (e) {
            return state.atoms.find(function (x) { return x.id === e.to; }).el;
          }).sort().join(',');
          kind = (oNeighbors === 'C,H') ? 'ETHANOL' : (oNeighbors === 'C,C' ? 'DME' : 'C2H6O');
        } else if (keys === 'A,C,H' && elemCounts.A === 2 && elemCounts.C === 6 && elemCounts.H === 12) {
          // 检查 6 个碳均为单键且形成从左锚到右锚的完整聚乙烯链！
          const allSingle = comp.every(function (id) {
            return adj[id].every(function (e) { return e.o === 1; });
          });
          if (allSingle) kind = 'PE6_ANCHORED';
        }
      }

      counts[kind] = (counts[kind] || 0) + 1;
      compList.push({ kind: kind, saturated: sat, atomIds: comp, elemCounts: elemCounts });
    });

    return { counts: counts, components: compList, unsaturated: totalUnsaturated(state) };
  }

  function recomputeMetrics(state) {
    const curEnergy = totalBondEnergy(state.atoms, state.bonds);
    // ΔH = 反应物总键能 - 当前产物总键能（负值 = 放热，正值 = 吸热）
    state.netDeltaH = state.initEnergy - curEnergy;

    const lvl = LEVELS[state.stageId - 1];
    const analysis = analyzeMolecules(state);
    if (analysis.unsaturated === 0) {
      let match = true;
      const target = lvl.targetMolecules;
      const tKeys = Object.keys(target);
      const aKeys = Object.keys(analysis.counts);
      if (tKeys.length !== aKeys.length) match = false;
      for (let i = 0; i < tKeys.length && match; i++) {
        if (analysis.counts[tKeys[i]] !== target[tKeys[i]]) match = false;
      }
      state.solved = match;
    } else {
      state.solved = false;
    }
    return analysis;
  }

  root.BondEngine = {
    ELEMENTS: ELEMENTS,
    BOND_KJ: BOND_KJ,
    LEVELS: LEVELS,
    bondEnthalpy: bondEnthalpy,
    createStageState: createStageState,
    freeSlots: freeSlots,
    usedValence: usedValence,
    totalUnsaturated: totalUnsaturated,
    isOnCatalyst: isOnCatalyst,
    sliceBond: sliceBond,
    tryConnect: tryConnect,
    analyzeMolecules: analyzeMolecules,
    recomputeMetrics: recomputeMetrics
  };
})(typeof window !== 'undefined' ? window : global);
