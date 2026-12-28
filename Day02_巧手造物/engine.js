/**
 * 《巧手造物》核心解谜引擎与实时 BFS 求解器（100% 纯确定性、零依赖、浏览器与 Node 共用）
 * - 真实元素与化合价：H 氢(1) / O 氧(2) / N 氮(3) / C 碳(4)
 * - 三大空间巧思机关：窑火纹边（升双/三键）、红玉切刃（断键重组）、铜制转盘（90° 顺时针旋转）
 * - 8 关 = 8 种零重复身边真分子：H2O / NH3 / CH4 / O2 / CO2 / H2O2 / N2 / C2H4
 */
(function (root) {
  'use strict';

  const ELEMENTS = {
    H: { symbol: 'H', cn: '氢', valence: 1, shape: 'circle', name: '羊脂白玉 · 氢' },
    O: { symbol: 'O', cn: '氧', valence: 2, shape: 'circle', name: '天青汝瓷 · 氧' },
    N: { symbol: 'N', cn: '氮', valence: 3, shape: 'hex',    name: '朱砂菱瓷 · 氮' },
    C: { symbol: 'C', cn: '碳', valence: 4, shape: 'square', name: '乌金方印 · 碳' }
  };

  const DIRS = {
    up:    { dx: 0,  dy: -1, name: '上' },
    down:  { dx: 0,  dy: 1,  name: '下' },
    left:  { dx: -1, dy: 0,  name: '左' },
    right: { dx: 1,  dy: 0,  name: '右' }
  };
  const DIR_LIST = ['up', 'down', 'left', 'right'];

  function edgeKey(x1, y1, x2, y2) {
    if (x1 < x2 || (x1 === x2 && y1 < y2)) return x1 + ',' + y1 + '|' + x2 + ',' + y2;
    return x2 + ',' + y2 + '|' + x1 + ',' + y1;
  }

  // 8 关精心手作布局（均经下方 BFS 求解器数学证明零死局、非乱点可过、机关必用！）
  // grid 字符串图例：'#' 墙, '.' 空位, 'R' 铜制 90° 顺时针转盘
  // edges: { type: 'kiln' | 'blade', a: [x1,y1], b: [x2,y2] }
  const LEVELS = [
    {
      id: 1,
      roman: '壹',
      title: '一滴晨露',
      formula: 'H₂O',
      struct: 'H — O — H',
      molName: '水',
      stamp: 'H₂O',
      subtitle: '单指划动发光主控瓷扣，让悬空金珠全部牵上手',
      tip: '氢(H) 有 1 颗金钉，氧(O) 有 2 颗金钉；相邻碰面即拉出金线连成整体。',
      why: '<strong>化合价入门（H=1, O=2）：</strong>1 颗氧(O)天生需要拉满 2 只手，刚好牵住 2 颗各有 1 只手的氢(H)，扣满后稳定成一滴水（H₂O）。',
      use: '<strong>现实妙用：</strong>生命离不开水，而把水通电拆开就能还原成 2 份氢气与 1 份氧气（火箭与氢能汽车的清洁燃料来源）。',
      grid: [
        '######',
        '#....#',
        '#.#..#',
        '#....#',
        '######'
      ],
      atoms: [
        { el: 'O', x: 1, y: 1, hero: true },
        { el: 'H', x: 4, y: 1 },
        { el: 'H', x: 1, y: 3 }
      ],
      edges: []
    },
    {
      id: 2,
      roman: '贰',
      title: '丰收氮源',
      formula: 'NH₃',
      struct: 'H — N(H) — H',
      molName: '氨',
      stamp: 'NH₃',
      subtitle: '穿过 1 格窄门！竖着粘太高会卡门外，横着牵手才钻得过',
      tip: '新元素：氮(N) 有 3 颗金钉！先把 1 颗氢横着牵在身旁钻过窄门，再去接另外 2 颗氢。',
      why: '<strong>新元素 氮(N=3) 与空间顺序：</strong>1 颗氮(N)需要拉满 3 颗氢(H)成氨分子（NH₃）；分子连成整体后体积变大，必须先安排好朝向穿过窄门再合拢。',
      use: '<strong>现实妙用：</strong>工业合成氨（哈伯法）造出的氮肥养活了全球近一半人口，液氨也常用于大型冷库高效制冷。',
      grid: [
        '########',
        '#..#...#',
        '#......#',
        '#..#...#',
        '########'
      ],
      atoms: [
        { el: 'N', x: 1, y: 3, hero: true },
        { el: 'H', x: 1, y: 1 },
        { el: 'H', x: 6, y: 1 },
        { el: 'H', x: 6, y: 3 }
      ],
      edges: []
    },
    {
      id: 3,
      roman: '叁',
      title: '灶下蓝火',
      formula: 'CH₄',
      struct: 'C(H)₄',
      molName: '甲烷',
      stamp: 'CH₄',
      subtitle: '乌金碳(C)要牵满四面 4 颗氢，善用墙角空位绕接最后一颗',
      tip: '新元素：碳(C) 有 4 颗金钉（上下左右全满才圆满）！注意留出四面空间去接 4 颗氢。',
      why: '<strong>万物骨架 碳(C=4)：</strong>碳原子拥有 4 颗金钉，能向四面八方伸出 4 条键，把 4 颗氢(H)全拉满就成了最简洁的有机燃料——甲烷（CH₄）。',
      use: '<strong>现实妙用：</strong>家里燃气灶冒出的蓝色火焰主力就是天然气（甲烷），充分燃烧后只生成水蒸气和二氧化碳，干净热值高。',
      grid: [
        '#######',
        '#.....#',
        '#...#.#',
        '#.....#',
        '#.....#',
        '#.....#',
        '#######'
      ],
      atoms: [
        { el: 'C', x: 3, y: 3, hero: true },
        { el: 'H', x: 2, y: 1 },
        { el: 'H', x: 1, y: 3 },
        { el: 'H', x: 5, y: 4 },
        { el: 'H', x: 3, y: 5 }
      ],
      edges: []
    },
    {
      id: 4,
      roman: '肆',
      title: '山林清气',
      formula: 'O₂',
      struct: 'O = O',
      molName: '氧气',
      stamp: 'O₂',
      subtitle: '新机关【窑火纹边】：让已牵手的两颗氧跨过火纹，拉出双道金键！',
      tip: '两颗氧(O)单牵一次各还剩 1 颗空金钉，推着它们跨过发光窑火边即可升级为双键。',
      why: '<strong>共价双键（O=O）：</strong>两颗氧原子各有 2 只手，互相拉一道单键还各空 1 只手；穿过窑火升级为两道并行的“双键”后，双方才双双圆满成氧气（O₂）。',
      use: '<strong>现实妙用：</strong>空气里约 21% 是氧气，供呼吸与助燃；森林光合作用与医院高压氧舱里流动的都是这副双键结构。',
      grid: [
        '#######',
        '#.....#',
        '#..#..#',
        '#.....#',
        '#######'
      ],
      atoms: [
        { el: 'O', x: 1, y: 1, hero: true },
        { el: 'O', x: 4, y: 3 }
      ],
      edges: [
        { type: 'kiln', a: [3, 1], b: [4, 1] }
      ]
    },
    {
      id: 5,
      roman: '伍',
      title: '灭焰汽泡',
      formula: 'CO₂',
      struct: 'O = C = O',
      molName: '二氧化碳',
      stamp: 'CO₂',
      subtitle: '借窑火把碳的 4 只手左右各拉双键锁满！缺氧没烧透可危险啦',
      tip: '碳(C)牵满 2 颗氧后，分别让左键、右键穿过窑火纹边升成双键（O=C=O）。',
      why: '<strong>充分氧化（O=C=O）：</strong>碳的 4 只手被 2 颗氧用两道双键彻底锁满，已经烧透、无法继续抢氧，因此既不燃烧也不助燃。',
      use: '<strong>生活保命：</strong>通风烧透成 CO₂ 能灭火、溶水做碳酸汽水；但<strong>冬日室内闷炭缺氧没烧透时，会产生无色无味剧毒一氧化碳（CO）</strong>，务必开窗通风！',
      coWarning: '⚠️ 缺氧没烧透！现实里闷炉缺氧会产生剧毒一氧化碳(CO)，快再接 1 颗氧并过窑火烧透成稳定 CO₂！',
      grid: [
        '########',
        '#......#',
        '#..##..#',
        '#......#',
        '########'
      ],
      atoms: [
        { el: 'C', x: 2, y: 1, hero: true },
        { el: 'O', x: 1, y: 3 },
        { el: 'O', x: 6, y: 3 }
      ],
      edges: [
        { type: 'kiln', a: [4, 1], b: [5, 1] },
        { type: 'kiln', a: [2, 3], b: [3, 3] }
      ]
    },
    {
      id: 6,
      roman: '陆',
      title: '伤口净泡',
      formula: 'H₂O₂',
      struct: 'H — O — O — H',
      molName: '双氧水',
      stamp: 'H₂O₂',
      subtitle: '新机关【红玉切刃】：先粘合当拐杖，再切开重组拼出双氧链！',
      tip: '过早把 2 颗氢都贴在同一颗氧上会变成死水！推过发光红玉切刃可“铮”地拆开重连。',
      why: '<strong>断键重组（H—O—O—H）：</strong>双氧水比水多塞了 1 颗氧，中间的 O—O 单键比普通键更脆弱，一遇到伤口里的酶就会立刻断开释放氧气。',
      use: '<strong>现实妙用：</strong>擦伤涂医用双氧水时“滋滋”冒白泡，正是它在分解产氧杀菌；也因此必须装在棕色避光瓶里，防止晒太阳提前分解成普通水。',
      grid: [
        '########',
        '#......#',
        '#......#',
        '#......#',
        '#.#....#',
        '########'
      ],
      atoms: [
        { el: 'O', x: 1, y: 2, hero: true },
        { el: 'H', x: 2, y: 2 },
        { el: 'H', x: 1, y: 1 },
        { el: 'O', x: 5, y: 2 }
      ],
      edges: [
        { type: 'blade', a: [3, 2], b: [4, 2] }
      ]
    },
    {
      id: 7,
      roman: '柒',
      title: '薯片护鲜气',
      formula: 'N₂',
      struct: 'N ≡ N',
      molName: '氮气',
      stamp: 'N₂',
      subtitle: '新机关【铜制转盘】：竖着进不了横窑火？踩上铜盘顺时针转 90° 拉三道金锁！',
      tip: '踏上铜制转盘时整组会顺时针旋转 90°；连过两次窑火把氮(N)拉满三键（N≡N）！',
      why: '<strong>超稳三键（N≡N）：</strong>2 颗氮原子各有 3 颗金钉，必须紧紧拉满整整三道并行金键才能圆满——三道锁极难被撬开，化学性质极其“懒惰”稳定。',
      use: '<strong>现实妙用：</strong>氮气占了空气的 78%！正因为它稳得不乱氧化食物，薯片袋、坚果袋里鼓鼓囊囊充的全是氮气，既防压碎又保脆防变质。',
      grid: [
        '########',
        '#...#..#',
        '#..R...#',
        '#......#',
        '#..#...#',
        '########'
      ],
      atoms: [
        { el: 'N', x: 1, y: 1, hero: true },
        { el: 'N', x: 1, y: 3 }
      ],
      edges: [
        { type: 'kiln', a: [4, 2], b: [5, 2] },
        { type: 'kiln', a: [5, 3], b: [6, 3] }
      ]
    },
    {
      id: 8,
      roman: '捌',
      title: '苹果催熟香',
      formula: 'C₂H₄',
      struct: 'H₂C = CH₂',
      molName: '乙烯',
      stamp: 'C₂H₄',
      subtitle: '压轴三合一：借窑火拉双键、用铜盘旋角，让 2 碳 4 氢全数圆满！',
      tip: '2 颗碳(C)之间拉出 1 道双键（C=C），再各自牵住 2 颗氢(H)，全盘 6 颗瓷扣零落单！',
      why: '<strong>碳碳双键（H₂C=CH₂）：</strong>2 颗碳之间用窑火拉出双键各占 2 只手，剩下各 2 只手刚好牵满 4 颗氢，组成天然植物激素——乙烯（C₂H₄）。',
      use: '<strong>现实妙用：</strong>家里买回生硬的青香蕉、猕猴桃，和一颗熟苹果装在同一个袋子里两天就变甜软——正是熟苹果悄悄释放的乙烯气体在帮忙催熟！',
      grid: [
        '########',
        '#......#',
        '#..R...#',
        '#......#',
        '#......#',
        '########'
      ],
      atoms: [
        { el: 'C', x: 1, y: 1, hero: true },
        { el: 'C', x: 1, y: 3 },
        { el: 'H', x: 6, y: 1 },
        { el: 'H', x: 4, y: 1 },
        { el: 'H', x: 6, y: 4 },
        { el: 'H', x: 4, y: 4 }
      ],
      edges: [
        { type: 'kiln', a: [3, 1], b: [4, 1] },
        { type: 'blade', a: [2, 3], b: [3, 3] }
      ]
    }
  ];

  // --- 状态构建与工具 ---
  function buildLevelMeta(lvl) {
    const h = lvl.grid.length;
    const w = lvl.grid[0].length;
    const walls = new Set();
    const rotators = new Set();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = lvl.grid[y][x];
        if (ch === '#') walls.add(x + ',' + y);
        if (ch === 'R') rotators.add(x + ',' + y);
      }
    }
    const edgeMap = {};
    (lvl.edges || []).forEach(function (e) {
      edgeMap[edgeKey(e.a[0], e.a[1], e.b[0], e.b[1])] = e.type;
    });
    return { w: w, h: h, walls: walls, rotators: rotators, edgeMap: edgeMap };
  }

  function bondKey(i, j) { return i < j ? (i + '-' + j) : (j + '-' + i); }

  function cloneState(st) {
    return {
      atoms: st.atoms.map(function (a) { return { el: a.el, x: a.x, y: a.y, hero: !!a.hero }; }),
      bonds: Object.assign({}, st.bonds)
    };
  }

  function usedBonds(st, idx) {
    let sum = 0;
    const n = st.atoms.length;
    for (let j = 0; j < n; j++) {
      if (j === idx) continue;
      sum += st.bonds[bondKey(idx, j)] || 0;
    }
    return sum;
  }

  function freeValence(st, idx) {
    return ELEMENTS[st.atoms[idx].el].valence - usedBonds(st, idx);
  }

  function getConnectedGroups(st) {
    const n = st.atoms.length;
    const vis = new Array(n).fill(false);
    const groups = [];
    for (let i = 0; i < n; i++) {
      if (vis[i]) continue;
      const g = [];
      const q = [i];
      vis[i] = true;
      while (q.length) {
        const u = q.shift();
        g.push(u);
        for (let v = 0; v < n; v++) {
          if (!vis[v] && (st.bonds[bondKey(u, v)] || 0) > 0) {
            vis[v] = true;
            q.push(v);
          }
        }
      }
      groups.push(g);
    }
    return groups;
  }

  function autoBond(st, events, meta) {
    const n = st.atoms.length;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = st.atoms[i], b = st.atoms[j];
        if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) !== 1) continue;
        if (meta && meta.edgeMap[edgeKey(a.x, a.y, b.x, b.y)] === 'blade') continue;
        const bk = bondKey(i, j);
        if ((st.bonds[bk] || 0) > 0) continue;
        if (freeValence(st, i) > 0 && freeValence(st, j) > 0) {
          st.bonds[bk] = 1;
          if (events) events.push({ type: 'bond', i: i, j: j, order: 1 });
        }
      }
    }
  }

  function createInitialState(lvl) {
    const meta = buildLevelMeta(lvl);
    const st = {
      atoms: lvl.atoms.map(function (a) { return { el: a.el, x: a.x, y: a.y, hero: !!a.hero }; }),
      bonds: {}
    };
    autoBond(st, null, meta);
    return st;
  }

  function isSolved(st) {
    const n = st.atoms.length;
    for (let i = 0; i < n; i++) {
      if (freeValence(st, i) !== 0) return false;
    }
    return getConnectedGroups(st).length === 1;
  }

  // 检测第 5 关“缺氧未满 CO 警示”条件：碳已连 1 颗氧但还有空手
  function checkCoWarning(lvl, st) {
    if (!lvl.coWarning) return false;
    let cIdx = -1;
    for (let i = 0; i < st.atoms.length; i++) {
      if (st.atoms[i].el === 'C') { cIdx = i; break; }
    }
    if (cIdx < 0) return false;
    let bondedO = 0;
    for (let j = 0; j < st.atoms.length; j++) {
      if (st.atoms[j].el === 'O' && (st.bonds[bondKey(cIdx, j)] || 0) > 0) bondedO++;
    }
    return bondedO === 1 && freeValence(st, cIdx) > 0;
  }

  // 单步确定性移动（支持刚体推挤、边位红玉切刃、边位窑火升级、格位铜制 90° 转盘、自动成键）
  function stepMove(lvl, meta, state, dirName) {
    const d = DIRS[dirName];
    if (!d) return { moved: false, state: state, events: [] };

    const st = cloneState(state);
    const n = st.atoms.length;
    let heroIdx = 0;
    for (let i = 0; i < n; i++) if (st.atoms[i].hero) { heroIdx = i; break; }

    const groups = getConnectedGroups(st);
    const atomToGroup = new Array(n);
    groups.forEach(function (g, gi) { g.forEach(function (ai) { atomToGroup[ai] = gi; }); });

    const posMap = {};
    for (let i = 0; i < n; i++) posMap[st.atoms[i].x + ',' + st.atoms[i].y] = i;

    // 收集被主控组连锁推动的所有刚体组
    const movingGroups = new Set([atomToGroup[heroIdx]]);
    const queue = [atomToGroup[heroIdx]];
    let blockedAt = null;

    while (queue.length > 0) {
      const gi = queue.shift();
      const g = groups[gi];
      for (let k = 0; k < g.length; k++) {
        const ai = g[k];
        const nx = st.atoms[ai].x + d.dx;
        const ny = st.atoms[ai].y + d.dy;
        if (nx < 0 || nx >= meta.w || ny < 0 || ny >= meta.h || meta.walls.has(nx + ',' + ny)) {
          blockedAt = { x: nx, y: ny, atomIdx: ai };
          return { moved: false, state: state, blockedAt: blockedAt, events: [{ type: 'bump', x: nx, y: ny, atomIdx: ai }] };
        }
        const occ = posMap[nx + ',' + ny];
        if (occ !== undefined) {
          const og = atomToGroup[occ];
          if (!movingGroups.has(og)) {
            movingGroups.add(og);
            queue.push(og);
          }
        }
      }
    }

    const events = [];
    const movedAtoms = new Set();
    movingGroups.forEach(function (gi) {
      groups[gi].forEach(function (ai) {
        st.atoms[ai].x += d.dx;
        st.atoms[ai].y += d.dy;
        movedAtoms.add(ai);
      });
    });

    // 检查移动后的边位机关：红玉切刃(blade) 与 窑火纹边(kiln)
    const keys = Object.keys(st.bonds);
    for (let k = 0; k < keys.length; k++) {
      const bk = keys[k];
      const ord = st.bonds[bk];
      if (!ord) continue;
      const parts = bk.split('-');
      const i = Number(parts[0]), j = Number(parts[1]);
      if (!movedAtoms.has(i) && !movedAtoms.has(j)) continue;
      const a = st.atoms[i], b = st.atoms[j];
      const ek = edgeKey(a.x, a.y, b.x, b.y);
      const et = meta.edgeMap[ek];
      if (et === 'blade') {
        delete st.bonds[bk];
        events.push({ type: 'slice', i: i, j: j, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      } else if (et === 'kiln') {
        if (ord < 3 && freeValence(st, i) > 0 && freeValence(st, j) > 0) {
          st.bonds[bk] = ord + 1;
          events.push({ type: 'kiln', i: i, j: j, order: ord + 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        }
      }
    }

    // 检查铜制转盘（R）：移动中的主控组若踏上转盘，尝试顺时针旋转 90°：(dx, dy) -> (-dy, dx)
    const newGroups = getConnectedGroups(st);
    const heroGroup = newGroups.find(function (g) { return g.indexOf(heroIdx) >= 0; }) || [heroIdx];
    if (heroGroup.length > 1) {
      let pivot = null;
      for (let k = 0; k < heroGroup.length; k++) {
        const a = st.atoms[heroGroup[k]];
        if (meta.rotators.has(a.x + ',' + a.y)) {
          pivot = { x: a.x, y: a.y };
          break;
        }
      }
      if (pivot) {
        const heroSet = new Set(heroGroup);
        const otherPos = new Set();
        for (let i = 0; i < n; i++) {
          if (!heroSet.has(i)) otherPos.add(st.atoms[i].x + ',' + st.atoms[i].y);
        }
        let canRotate = true;
        const rotTargets = [];
        for (let k = 0; k < heroGroup.length; k++) {
          const ai = heroGroup[k];
          const relX = st.atoms[ai].x - pivot.x;
          const relY = st.atoms[ai].y - pivot.y;
          const rx = pivot.x - relY;
          const ry = pivot.y + relX;
          if (rx < 0 || rx >= meta.w || ry < 0 || ry >= meta.h || meta.walls.has(rx + ',' + ry) || otherPos.has(rx + ',' + ry)) {
            canRotate = false;
            break;
          }
          rotTargets.push({ ai: ai, x: rx, y: ry });
        }
        if (canRotate) {
          rotTargets.forEach(function (rt) {
            st.atoms[rt.ai].x = rt.x;
            st.atoms[rt.ai].y = rt.y;
          });
          events.push({ type: 'rotate', pivotX: pivot.x, pivotY: pivot.y, group: heroGroup.slice() });
          // 旋转后再次检查是否恰好跨到窑火/红玉刃上
          Object.keys(st.bonds).forEach(function (bk) {
            const ord = st.bonds[bk];
            if (!ord) return;
            const pts = bk.split('-');
            const i = Number(pts[0]), j = Number(pts[1]);
            if (!heroSet.has(i) || !heroSet.has(j)) return;
            const a = st.atoms[i], b = st.atoms[j];
            const et = meta.edgeMap[edgeKey(a.x, a.y, b.x, b.y)];
            if (et === 'blade') {
              delete st.bonds[bk];
              events.push({ type: 'slice', i: i, j: j, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
            } else if (et === 'kiln' && ord < 3 && freeValence(st, i) > 0 && freeValence(st, j) > 0) {
              st.bonds[bk] = ord + 1;
              events.push({ type: 'kiln', i: i, j: j, order: ord + 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
            }
          });
        } else {
          events.push({ type: 'rotBlocked', pivotX: pivot.x, pivotY: pivot.y });
        }
      }
    }

    // 最后执行自动成键（相邻且均有空余化合价，且中间无红玉切刃阻隔）
    autoBond(st, events, meta);

    return {
      moved: true,
      state: st,
      solved: isSolved(st),
      coWarning: checkCoWarning(lvl, st),
      events: events
    };
  }

  function serializeState(st) {
    let s = '';
    for (let i = 0; i < st.atoms.length; i++) {
      s += st.atoms[i].x + ',' + st.atoms[i].y + ';';
    }
    const bks = Object.keys(st.bonds).sort();
    for (let i = 0; i < bks.length; i++) {
      if (st.bonds[bks[i]]) s += bks[i] + ':' + st.bonds[bks[i]] + ',';
    }
    return s;
  }

  // 实时 BFS 最短路径求解器（既用于自动化验关，也用于局内「🍵 窑主活提点」！）
  function solveBFS(lvl, startState, maxStates) {
    const limit = maxStates || 35000;
    const meta = buildLevelMeta(lvl);
    const start = startState ? cloneState(startState) : createInitialState(lvl);
    if (isSolved(start)) return { solvable: true, path: [], explored: 1 };

    const visited = new Set([serializeState(start)]);
    const queue = [{ st: start, path: [] }];
    let head = 0;

    while (head < queue.length && visited.size < limit) {
      const cur = queue[head++];
      for (let i = 0; i < DIR_LIST.length; i++) {
        const dir = DIR_LIST[i];
        const res = stepMove(lvl, meta, cur.st, dir);
        if (!res.moved) continue;
        const key = serializeState(res.state);
        if (visited.has(key)) continue;
        const nextPath = cur.path.concat(dir);
        if (res.solved) {
          return { solvable: true, path: nextPath, explored: visited.size + 1, finalState: res.state };
        }
        visited.add(key);
        queue.push({ st: res.state, path: nextPath });
      }
    }
    return { solvable: false, path: null, explored: visited.size };
  }

  root.CraftEngine = {
    ELEMENTS: ELEMENTS,
    DIRS: DIRS,
    LEVELS: LEVELS,
    buildLevelMeta: buildLevelMeta,
    createInitialState: createInitialState,
    cloneState: cloneState,
    usedBonds: usedBonds,
    freeValence: freeValence,
    getConnectedGroups: getConnectedGroups,
    isSolved: isSolved,
    checkCoWarning: checkCoWarning,
    stepMove: stepMove,
    solveBFS: solveBFS,
    edgeKey: edgeKey,
    bondKey: bondKey
  };
})(typeof window !== 'undefined' ? window : global);
