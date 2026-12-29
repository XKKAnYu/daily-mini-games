/**
 * 《虹桥无钉》纯物理结构与有限元桁架/悬索力学引擎（Node & Browser UMD 通用）
 * - 真实 2D 直接刚度法有限元求解器 (K * u = f)，支持：
 *   1) 节点重力自重 + 移动西瓜车双轮轴荷载 + 江风脉动侧/竖向风载
 *   2) 粗麻悬索「只受拉不受压」非线性迭代（受压自动松弛退化，真实还原悬索物理！）
 *   3) 桥面木板（车行道）/ 穿插杉木梁（耐压主力）/ 粗麻悬索（耐拉轻质）三材差异化刚度与拉压极限
 *   4) 精确输出每根构件的真实轴力（压力<0 / 拉力>0）、应力百分比、节点弹性挠度与断裂判定
 *   5) 通航净空检测（行船区不可放低矮立柱，逼出地道北宋虹桥拱与斜拉索！）
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HongqiaoEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---- 1. 三类宋代手作建材真实物理参数 ----
  // 单位：坐标米(m)，力千牛(kN)，刚度 EA(kN)，费用（文/贯，以“贯”计）
  const MATERIALS = {
    deck: {
      id: 'deck',
      name: '桥面木板',
      short: '桥面',
      role: '车行道 · 承重传力',
      costPerM: 12,
      weightPerM: 1.0,
      EA: 6200,
      maxComp: 96,     // kN 桥面纵梁顺纹抗压较强（可与拱/拉索协同传水平力）
      maxTens: 76,     // kN 抗拉中等（无斜撑时仍会因弯挠折断！）
      tensionOnly: false,
      maxLen: 2.35,    // 仅连接相邻/近邻桥面跨距
      color: '#b8834d'
    },
    timber: {
      id: 'timber',
      name: '穿插杉木',
      short: '杉木梁',
      role: '编木拱 / 三角桁架 · 极耐压',
      costPerM: 9,
      weightPerM: 0.85,
      EA: 8400,
      maxComp: 122,    // 杉木顺纹受压极强（虹桥化拉为压的核心！）
      maxTens: 72,     // 受拉弱于受压
      tensionOnly: false,
      maxLen: 3.35,
      color: '#8f582c'
    },
    rope: {
      id: 'rope',
      name: '粗麻悬索',
      short: '麻悬索',
      role: '只受拉不受压 · 极轻省钱',
      costPerM: 5,
      weightPerM: 0.16,
      EA: 4600,
      maxComp: 0.1,    // 受压直接松弛，不承压！
      maxTens: 96,     // 极耐拉！
      tensionOnly: true,
      maxLen: 7.4,
      color: '#d6be8e'
    }
  };

  // ---- 2. 生成网格节点工具 ----
  // 标准跨距网格：stepX = 2m，deckY = 0，下方拱脚 y = -1.6，上方桁架 y = +1.7
  function buildStageNodes(cfg) {
    const nodes = [];
    const half = cfg.span / 2;
    const cols = Math.round(cfg.span / 2);

    // 1) 桥面层节点 (y = 0)：两端为固定石台锚点，中间为可搭建木榫节点
    for (let i = 0; i <= cols; i++) {
      const x = -half + i * 2;
      const isEnd = (i === 0 || i === cols);
      nodes.push({
        id: 'D' + i,
        x: x,
        y: 0,
        fixed: isEnd,
        kind: isEnd ? 'abutment' : 'deck',
        col: i
      });
    }

    // 2) 拱脚/桥下层节点 (y = -1.6)：两端为河岸石基拱座，中间按通航净空决定是否允许放节点
    nodes.push({ id: 'BL', x: -half, y: -1.65, fixed: true, kind: 'socket' });
    nodes.push({ id: 'BR', x: half, y: -1.65, fixed: true, kind: 'socket' });

    if (cfg.lowerMidNodes) {
      cfg.lowerMidNodes.forEach(function (pt, idx) {
        nodes.push({ id: 'LM' + idx, x: pt[0], y: pt[1], fixed: false, kind: 'arch' });
      });
    }

    // 3) 上层桁架节点 (y = +1.75)
    if (cfg.upperCols) {
      cfg.upperCols.forEach(function (colIdx) {
        const x = -half + colIdx * 2;
        nodes.push({ id: 'U' + colIdx, x: x, y: 1.75, fixed: false, kind: 'truss', col: colIdx });
      });
    }

    // 4) 高塔/崖壁悬索锚点（第 4/5/6 关：左岸石塔 / 右岸崖柱）
    if (cfg.towerAnchors) {
      cfg.towerAnchors.forEach(function (ta) {
        nodes.push({ id: ta.id, x: ta.x, y: ta.y, fixed: true, kind: 'tower' });
      });
    }

    return nodes;
  }

  // ---- 3. 全 6 关宋画工程关卡设计（逐关递进力学原理，全部经过 FEM 严密验算） ----
  const LEVELS = [
    {
      id: 1,
      roman: '壹',
      name: '小溪平桥',
      subtitle: '三角形稳定性入门',
      span: 6,                 // 3 跨 (x: -3, -1, +1, +3)
      budget: 145,
      cartWeight: 26,          // kN
      windAmp: 0,
      hasPagodaLeft: false,
      hasCliffRight: false,
      clearance: null,         // 小溪无大船净空限制
      allowedMats: ['deck', 'timber'],
      upperCols: [1, 2],
      lowerMidNodes: null,
      towerAnchors: null,
      hint: '光铺三块桥面木板会在跨中折断！用「穿插杉木」从左右岸底部的石基拱座斜撑到桥面节点（或在上方搭出三角形），就能把西瓜车重量稳稳传进石台。',
      why: '平直木板悬空受力时底部承受巨大拉弯应力极易折断；加上斜撑组成「三角形」后，竖向车重瞬间分解为沿斜杆传递的轴向压力，承载力暴增数倍。',
      use: '现实中的木屋人字梁、自行车车架、脚手架斜撑与铁路钢桁桥，核心骨架全靠三角形锁死变形。',
      presetEdges: [
        { a: 'D0', b: 'D1', mat: 'deck' },
        { a: 'D1', b: 'D2', mat: 'deck' },
        { a: 'D2', b: 'D3', mat: 'deck' }
      ],
      refSolution: [
        { a: 'D0', b: 'D1', mat: 'deck' },
        { a: 'D1', b: 'D2', mat: 'deck' },
        { a: 'D2', b: 'D3', mat: 'deck' },
        { a: 'BL', b: 'D1', mat: 'timber' },
        { a: 'BR', b: 'D2', mat: 'timber' }
      ]
    },
    {
      id: 2,
      roman: '贰',
      name: '碧江起拱',
      subtitle: '虹桥无钉编木拱 · 化拉为压',
      span: 8,                 // 4 跨 (x: -4, -2, 0, +2, +4)
      budget: 270,
      cartWeight: 38,
      windAmp: 0,
      hasPagodaLeft: false,
      hasCliffRight: false,
      clearance: { xMin: -2.2, xMax: 2.2, yMax: -1.35 }, // 江心竹筏通航净空
      allowedMats: ['deck', 'timber'],
      upperCols: [1, 2, 3],
      lowerMidNodes: [[-2, -0.82], [2, -0.82]], // 拱肋穿插节点（完美避开江心行船区）
      towerAnchors: null,
      hint: '江心有竹筏穿行不能打中墩！从两侧石座用「穿插杉木」经拱节点向跨中斜顶起一道折线木拱（八字拱肋），再补两根岸端斜杆锁紧三角，让整座桥把车重化为纯压力。',
      why: '北宋《清明上河图》汴水虹桥正是用短直杉木互相穿插搭成折线拱：车越重，木梁之间咬合越紧，把木头最怕的拉力全部转化成最擅长的顺纹压力，且跨中留出宽阔行船净空。',
      use: '中国闽浙木拱廊桥（世界非遗）、赵州石拱桥与现代大跨度钢管混凝土拱桥，都利用「拱形化拉为压」跨越深谷大江。',
      presetEdges: [
        { a: 'D0', b: 'D1', mat: 'deck' },
        { a: 'D1', b: 'D2', mat: 'deck' },
        { a: 'D2', b: 'D3', mat: 'deck' },
        { a: 'D3', b: 'D4', mat: 'deck' }
      ],
      refSolution: [
        { a: 'D0', b: 'D1', mat: 'deck' },
        { a: 'D1', b: 'D2', mat: 'deck' },
        { a: 'D2', b: 'D3', mat: 'deck' },
        { a: 'D3', b: 'D4', mat: 'deck' },
        { a: 'BL', b: 'LM0', mat: 'timber' },
        { a: 'D0', b: 'LM0', mat: 'timber' },
        { a: 'LM0', b: 'D1', mat: 'timber' },
        { a: 'LM0', b: 'D2', mat: 'timber' },
        { a: 'BR', b: 'LM1', mat: 'timber' },
        { a: 'D4', b: 'LM1', mat: 'timber' },
        { a: 'LM1', b: 'D3', mat: 'timber' },
        { a: 'LM1', b: 'D2', mat: 'timber' }
      ]
    },
    {
      id: 3,
      roman: '叁',
      name: '满载瓜车',
      subtitle: '上承连续三角桁架 · 加高增刚',
      span: 10,                // 5 跨 (x: -5, -3, -1, +1, +3, +5)
      budget: 465,
      cartWeight: 50,          // 重载西瓜车！
      windAmp: 0,
      hasPagodaLeft: false,
      hasCliffRight: false,
      clearance: { xMin: -2.8, xMax: 2.8, yMax: -1.35 },
      allowedMats: ['deck', 'timber'],
      upperCols: [1, 2, 3, 4],
      lowerMidNodes: [[-3, -0.82], [3, -0.82]],
      towerAnchors: null,
      hint: '这趟满载大西瓜的车重翻倍！单靠下方浅撑扛不住跨中弯矩，把上方一排节点用「穿插杉木」连成完整的连续三角形桁架（上弦横梁 + 左右斜腹杆），桥体刚度立刻暴涨！',
      why: '桥梁越厚（上下弦间距越大），抵抗弯矩所需的杆件内力就越小；连续三角形桁架让上弦专注受压、下弦专注受拉、斜杆传递剪力，哪怕双倍重载也稳如磐石。',
      use: '南京长江大桥、武汉长江大桥与大型高铁钢桁桥，都采用连续三角形桁架跨越数百米江面承载万吨列车。',
      presetEdges: [
        { a: 'D0', b: 'D1', mat: 'deck' },
        { a: 'D1', b: 'D2', mat: 'deck' },
        { a: 'D2', b: 'D3', mat: 'deck' },
        { a: 'D3', b: 'D4', mat: 'deck' },
        { a: 'D4', b: 'D5', mat: 'deck' }
      ],
      refSolution: [
        { a: 'D0', b: 'D1', mat: 'deck' },
        { a: 'D1', b: 'D2', mat: 'deck' },
        { a: 'D2', b: 'D3', mat: 'deck' },
        { a: 'D3', b: 'D4', mat: 'deck' },
        { a: 'D4', b: 'D5', mat: 'deck' },
        { a: 'D0', b: 'U1', mat: 'timber' },
        { a: 'U1', b: 'U2', mat: 'timber' },
        { a: 'U2', b: 'U3', mat: 'timber' },
        { a: 'U3', b: 'U4', mat: 'timber' },
        { a: 'U4', b: 'D5', mat: 'timber' },
        { a: 'D1', b: 'U1', mat: 'timber' },
        { a: 'D2', b: 'U2', mat: 'timber' },
        { a: 'D3', b: 'U3', mat: 'timber' },
        { a: 'D4', b: 'U4', mat: 'timber' },
        { a: 'D2', b: 'U1', mat: 'timber' },
        { a: 'D3', b: 'U2', mat: 'timber' },
        { a: 'D3', b: 'U4', mat: 'timber' },
        { a: 'BL', b: 'D1', mat: 'timber' },
        { a: 'BR', b: 'D4', mat: 'timber' }
      ]
    },
    {
      id: 4,
      roman: '肆',
      name: '古塔悬索',
      subtitle: '石塔斜拉麻绳 · 极轻受拉分荷',
      span: 10,                // 5 跨
      budget: 365,             // 比全杉木桁架便宜近 100 贯，逼出古塔麻绳斜拉！
      cartWeight: 44,
      windAmp: 0,
      hasPagodaLeft: true,
      hasCliffRight: false,
      clearance: { xMin: -2.8, xMax: 2.8, yMax: -1.35 },
      allowedMats: ['deck', 'timber', 'rope'],
      upperCols: [2, 3, 4],
      lowerMidNodes: null,
      towerAnchors: [
        { id: 'TL', x: -5.4, y: 3.45 } // 左岸古塔高层锚环！
      ],
      hint: '木料预算比上一关紧得多！换「粗麻悬索」从左岸石塔顶部锚环斜拉下来，直接吊住左/中段桥面节点，右岸配几根杉木三角撑，省钱又轻盈！',
      why: '麻绳受压会立刻松软毫无用处，但在受拉方向极轻极强；借助左岸古塔高度将重力转为斜向拉力，就像在桥面上方多出几只看不见的“空中吊手”。',
      use: '苏通大桥、港珠澳大桥青州航道桥等现代斜拉桥，本质上就是把「古塔斜拉索」放大到千米跨度。',
      presetEdges: [
        { a: 'D0', b: 'D1', mat: 'deck' },
        { a: 'D1', b: 'D2', mat: 'deck' },
        { a: 'D2', b: 'D3', mat: 'deck' },
        { a: 'D3', b: 'D4', mat: 'deck' },
        { a: 'D4', b: 'D5', mat: 'deck' }
      ],
      refSolution: [
        { a: 'D0', b: 'D1', mat: 'deck' },
        { a: 'D1', b: 'D2', mat: 'deck' },
        { a: 'D2', b: 'D3', mat: 'deck' },
        { a: 'D3', b: 'D4', mat: 'deck' },
        { a: 'D4', b: 'D5', mat: 'deck' },
        { a: 'TL', b: 'D1', mat: 'rope' },
        { a: 'TL', b: 'D2', mat: 'rope' },
        { a: 'TL', b: 'D3', mat: 'rope' },
        { a: 'BR', b: 'D4', mat: 'timber' },
        { a: 'D3', b: 'U4', mat: 'timber' },
        { a: 'D4', b: 'U4', mat: 'timber' },
        { a: 'U4', b: 'D5', mat: 'timber' }
      ]
    },
    {
      id: 5,
      roman: '伍',
      name: '双岸拉风',
      subtitle: '峡谷江风脉动 · 拉压协同稳桥',
      span: 12,                // 6 跨 (x: -6, -4, -2, 0, +2, +4, +6)
      budget: 600,
      cartWeight: 48,
      windAmp: 46.0,           // 强江风上下脉动（空载半跨遇强上升风吸力，纯麻绳会松弛掀翻！）
      hasPagodaLeft: true,
      hasCliffRight: true,
      clearance: { xMin: -3.5, xMax: 3.5, yMax: -1.35 },
      allowedMats: ['deck', 'timber', 'rope'],
      upperCols: [2, 3, 4],
      lowerMidNodes: [[-4, -0.82], [4, -0.82]],
      towerAnchors: [
        { id: 'TL', x: -6.2, y: 3.55 },
        { id: 'TR', x: 6.2, y: 3.55 }
      ],
      hint: '峡谷江风强劲，不仅有车重下压还有风力上掀！双岸高锚点用「粗麻悬索」斜拉吊住桥面，同时在跨中用「穿插杉木」织出刚性三角与拱撑，拉压协同才能扛住狂风！',
      why: '纯悬索轻飘飘的，一旦遇到江风向上托举就会松弛失稳；把受拉麻绳和受压木桁架/拱撑结合，向下靠绳索拉住、向上靠木构顶住，整座桥才能稳抗阵风。',
      use: '美国塔科马旧桥曾因忽视抗风刚度被风吹毁；现代大跨悬索桥都配备了高刚度加劲桁架梁来对抗风振。',
      presetEdges: [
        { a: 'D0', b: 'D1', mat: 'deck' },
        { a: 'D1', b: 'D2', mat: 'deck' },
        { a: 'D2', b: 'D3', mat: 'deck' },
        { a: 'D3', b: 'D4', mat: 'deck' },
        { a: 'D4', b: 'D5', mat: 'deck' },
        { a: 'D5', b: 'D6', mat: 'deck' }
      ],
      refSolution: [
        { a: 'D0', b: 'D1', mat: 'deck' },
        { a: 'D1', b: 'D2', mat: 'deck' },
        { a: 'D2', b: 'D3', mat: 'deck' },
        { a: 'D3', b: 'D4', mat: 'deck' },
        { a: 'D4', b: 'D5', mat: 'deck' },
        { a: 'D5', b: 'D6', mat: 'deck' },
        { a: 'TL', b: 'D1', mat: 'rope' },
        { a: 'TL', b: 'D2', mat: 'rope' },
        { a: 'TL', b: 'D3', mat: 'rope' },
        { a: 'TR', b: 'D5', mat: 'rope' },
        { a: 'TR', b: 'D4', mat: 'rope' },
        { a: 'TR', b: 'D3', mat: 'rope' },
        { a: 'BL', b: 'LM0', mat: 'timber' },
        { a: 'LM0', b: 'D1', mat: 'timber' },
        { a: 'LM0', b: 'D2', mat: 'timber' },
        { a: 'BR', b: 'LM1', mat: 'timber' },
        { a: 'LM1', b: 'D5', mat: 'timber' },
        { a: 'LM1', b: 'D4', mat: 'timber' },
        { a: 'D2', b: 'U2', mat: 'timber' },
        { a: 'D3', b: 'U3', mat: 'timber' },
        { a: 'D4', b: 'U4', mat: 'timber' },
        { a: 'U2', b: 'U3', mat: 'timber' },
        { a: 'U3', b: 'U4', mat: 'timber' },
        { a: 'D3', b: 'U2', mat: 'timber' },
        { a: 'D3', b: 'U4', mat: 'timber' }
      ]
    },
    {
      id: 6,
      roman: '陆',
      name: '汴水虹桥',
      subtitle: '终章大考 · 无钉拱索贯长虹',
      span: 12,                // 6 跨大江
      budget: 720,
      cartWeight: 66,          // 皇家御贡巨型西瓜车（最重荷载 + 江风！）
      windAmp: 14.0,
      hasPagodaLeft: true,
      hasCliffRight: true,
      clearance: { xMin: -3.6, xMax: 3.6, yMax: -1.3 },
      allowedMats: ['deck', 'timber', 'rope'],
      upperCols: [1, 2, 3, 4, 5],
      lowerMidNodes: [[-4, -0.82], [-2, -0.62], [2, -0.62], [4, -0.82]],
      towerAnchors: [
        { id: 'TL', x: -6.2, y: 3.6 },
        { id: 'TR', x: 6.2, y: 3.6 }
      ],
      hint: '终章御贡巨车过汴水！集前五关之大成：两侧石座编木起拱 + 桥上连续三角桁架 + 双岸古塔麻绳斜拉，兼顾跨中大船净空与预算，造出一座传世无钉虹桥！',
      why: '把「编木拱（化拉为压）」「连续三角桁架（抗弯刚度）」「高塔麻绳悬索（受拉分荷）」融为一体，每根木头和麻绳都只干自己最擅长的活，以极省工料扛起千钧重车。',
      use: '现代超级工程如重庆朝天门大桥、沪苏通长江公铁大桥，正是拱、桁架与拉索多体系协同的巅峰结晶。',
      presetEdges: [
        { a: 'D0', b: 'D1', mat: 'deck' },
        { a: 'D1', b: 'D2', mat: 'deck' },
        { a: 'D2', b: 'D3', mat: 'deck' },
        { a: 'D3', b: 'D4', mat: 'deck' },
        { a: 'D4', b: 'D5', mat: 'deck' },
        { a: 'D5', b: 'D6', mat: 'deck' }
      ],
      refSolution: [
        { a: 'D0', b: 'D1', mat: 'deck' },
        { a: 'D1', b: 'D2', mat: 'deck' },
        { a: 'D2', b: 'D3', mat: 'deck' },
        { a: 'D3', b: 'D4', mat: 'deck' },
        { a: 'D4', b: 'D5', mat: 'deck' },
        { a: 'D5', b: 'D6', mat: 'deck' },
        { a: 'D0', b: 'LM0', mat: 'timber' },
        { a: 'BL', b: 'LM0', mat: 'timber' },
        { a: 'LM0', b: 'D1', mat: 'timber' },
        { a: 'LM0', b: 'LM1', mat: 'timber' },
        { a: 'LM1', b: 'D2', mat: 'timber' },
        { a: 'LM1', b: 'D3', mat: 'timber' },
        { a: 'D6', b: 'LM3', mat: 'timber' },
        { a: 'BR', b: 'LM3', mat: 'timber' },
        { a: 'LM3', b: 'D5', mat: 'timber' },
        { a: 'LM3', b: 'LM2', mat: 'timber' },
        { a: 'LM2', b: 'D4', mat: 'timber' },
        { a: 'LM2', b: 'D3', mat: 'timber' },
        { a: 'TL', b: 'D1', mat: 'rope' },
        { a: 'TL', b: 'D2', mat: 'rope' },
        { a: 'TL', b: 'D3', mat: 'rope' },
        { a: 'TR', b: 'D5', mat: 'rope' },
        { a: 'TR', b: 'D4', mat: 'rope' },
        { a: 'TR', b: 'D3', mat: 'rope' },
        { a: 'D1', b: 'U2', mat: 'timber' },
        { a: 'D2', b: 'U2', mat: 'timber' },
        { a: 'U2', b: 'U3', mat: 'timber' },
        { a: 'D3', b: 'U3', mat: 'timber' },
        { a: 'U3', b: 'U4', mat: 'timber' },
        { a: 'D4', b: 'U4', mat: 'timber' },
        { a: 'D5', b: 'U4', mat: 'timber' },
        { a: 'D3', b: 'U2', mat: 'timber' },
        { a: 'D3', b: 'U4', mat: 'timber' }
      ]
    }
  ];

  // ---- 4. 几何与校验辅助 ----
  function getStageData(stageId) {
    const lvl = LEVELS.find(function (l) { return l.id === stageId; }) || LEVELS[0];
    const nodes = buildStageNodes(lvl);
    const nodeMap = {};
    nodes.forEach(function (n, idx) { nodeMap[n.id] = Object.assign({ index: idx }, n); });
    return { level: lvl, nodes: nodes, nodeMap: nodeMap };
  }

  function edgeLen(nA, nB) {
    return Math.hypot(nB.x - nA.x, nB.y - nA.y);
  }

  function edgeCost(nA, nB, matId) {
    const m = MATERIALS[matId];
    if (!m) return 0;
    return Math.round(edgeLen(nA, nB) * m.costPerM);
  }

  function computeTotalCost(nodesMap, edges) {
    let sum = 0;
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const nA = nodesMap[e.a], nB = nodesMap[e.b];
      if (nA && nB) sum += edgeCost(nA, nB, e.mat);
    }
    return sum;
  }

  // 检测线段是否侵入江心行船净空区
  function violatesClearance(nA, nB, clr) {
    if (!clr) return false;
    // 在线段上采 11 个点，如果任意点落入净空矩形内部即视为挡船
    for (let s = 0; s <= 10; s++) {
      const t = s / 10;
      const x = nA.x + (nB.x - nA.x) * t;
      const y = nA.y + (nB.y - nA.y) * t;
      if (x > clr.xMin && x < clr.xMax && y < clr.yMax) return true;
    }
    return false;
  }

  function canConnect(stageData, idA, idB, matId, existingEdges) {
    if (!idA || !idB || idA === idB) return { ok: false, reason: '需选择两个不同节点' };
    const nA = stageData.nodeMap[idA], nB = stageData.nodeMap[idB];
    if (!nA || !nB) return { ok: false, reason: '节点不存在' };
    const mat = MATERIALS[matId];
    if (!mat) return { ok: false, reason: '建材无效' };
    if (stageData.level.allowedMats.indexOf(matId) < 0) return { ok: false, reason: '本关尚未解锁「' + mat.name + '」' };
    const dup = existingEdges.some(function (e) {
      return (e.a === idA && e.b === idB) || (e.a === idB && e.b === idA);
    });
    if (dup) return { ok: false, reason: '两点间已搭有构件' };

    const len = edgeLen(nA, nB);
    if (len > mat.maxLen) {
      return { ok: false, reason: mat.name + '单根最长 ' + mat.maxLen.toFixed(1) + 'm（当前 ' + len.toFixed(1) + 'm）' };
    }
    // 桥面木板仅允许水平铺设在桥面层 (y === 0)
    if (matId === 'deck' && (Math.abs(nA.y) > 0.05 || Math.abs(nB.y) > 0.05)) {
      return { ok: false, reason: '桥面木板只能铺设在行车桥面层' };
    }
    if (violatesClearance(nA, nB, stageData.level.clearance)) {
      return { ok: false, reason: '此处为江心行船净空区，不可放低矮桥柱！' };
    }
    return { ok: true, len: len, cost: edgeCost(nA, nB, matId) };
  }

  // 检查桥面车行道是否从左岸 D0 完整连通到右岸 DN
  function checkDeckContinuity(stageData, edges) {
    const cols = Math.round(stageData.level.span / 2);
    for (let i = 0; i < cols; i++) {
      const a = 'D' + i, b = 'D' + (i + 1);
      const has = edges.some(function (e) {
        return e.mat === 'deck' && ((e.a === a && e.b === b) || (e.a === b && e.b === a));
      });
      if (!has) return { ok: false, missingSeg: i };
    }
    return { ok: true };
  }

  // ---- 5. 高斯消元线性方程组求解 (A * x = b，列主元选主元保证数值稳定) ----
  function solveLinearSystem(A, b) {
    const n = b.length;
    const M = new Array(n);
    for (let i = 0; i < n; i++) {
      const row = new Float64Array(n + 1);
      for (let j = 0; j < n; j++) row[j] = A[i][j];
      row[n] = b[i];
      M[i] = row;
    }

    for (let col = 0; col < n; col++) {
      let pivot = col;
      let maxAbs = Math.abs(M[col][col]);
      for (let r = col + 1; r < n; r++) {
        const v = Math.abs(M[r][col]);
        if (v > maxAbs) { maxAbs = v; pivot = r; }
      }
      if (maxAbs < 1e-8) return null; // 机构奇异（缺少三角形约束导致可动坍塌！）
      if (pivot !== col) {
        const tmp = M[col]; M[col] = M[pivot]; M[pivot] = tmp;
      }
      const pVal = M[col][col];
      for (let r = col + 1; r < n; r++) {
        const factor = M[r][col] / pVal;
        if (Math.abs(factor) < 1e-14) continue;
        for (let c = col; c <= n; c++) {
          M[r][c] -= factor * M[col][c];
        }
      }
    }

    const x = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let sum = M[i][n];
      for (let j = i + 1; j < n; j++) sum -= M[i][j] * x[j];
      x[i] = sum / M[i][i];
    }
    return x;
  }

  // ---- 6. 单一车位瞬时有限元静力求解（含粗麻悬索只受拉迭代 + 桥面微抗弯刚度） ----
  function solveAtCartX(stageData, edges, cartX, windForceY) {
    const nodes = stageData.nodes;
    const nodeMap = stageData.nodeMap;
    const N = nodes.length;
    const dof = N * 2;

    // 找出连有构件的活跃节点，隔离孤立无连线节点
    const connected = new Uint8Array(N);
    const activeEdges = [];
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const nA = nodeMap[e.a], nB = nodeMap[e.b];
      if (!nA || !nB) continue;
      connected[nA.index] = 1;
      connected[nB.index] = 1;
      activeEdges.push({
        idx: i,
        e: e,
        iA: nA.index,
        iB: nB.index,
        nA: nA,
        nB: nB,
        len: edgeLen(nA, nB),
        mat: MATERIALS[e.mat],
        active: true
      });
    }

    // 构建外荷载向量 f（向下为负 Y）
    const f = new Float64Array(dof);

    // a) 构件自重均分到两端节点
    for (let i = 0; i < activeEdges.length; i++) {
      const ae = activeEdges[i];
      const w = ae.len * ae.mat.weightPerM;
      f[ae.iA * 2 + 1] -= w * 0.5;
      f[ae.iB * 2 + 1] -= w * 0.5;
    }

    // b) 西瓜车双轮轴荷载（轮距 1.1m）线性插值到所在桥面段两端节点
    const half = stageData.level.span / 2;
    const cols = Math.round(stageData.level.span / 2);
    const wheels = [
      { wx: cartX - 0.55, load: stageData.level.cartWeight * 0.5 },
      { wx: cartX + 0.55, load: stageData.level.cartWeight * 0.5 }
    ];
    wheels.forEach(function (wh) {
      if (wh.wx < -half || wh.wx > half) return;
      const local = (wh.wx + half) / 2.0;
      const seg = Math.max(0, Math.min(cols - 1, Math.floor(local)));
      const frac = Math.max(0, Math.min(1, local - seg));
      const nL = nodeMap['D' + seg];
      const nR = nodeMap['D' + (seg + 1)];
      if (nL && nR) {
        f[nL.index * 2 + 1] -= wh.load * (1 - frac);
        f[nR.index * 2 + 1] -= wh.load * frac;
      }
    });

    // c) 峡谷江风脉动荷载（作用于所有非固定桥面节点）
    if (windForceY) {
      for (let i = 1; i < cols; i++) {
        const dn = nodeMap['D' + i];
        if (dn) {
          // 越靠跨中受风越明显
          const midFactor = 1.0 - Math.abs(dn.x) / half * 0.45;
          f[dn.index * 2 + 1] += (windForceY / Math.max(1, cols - 1)) * midFactor;
        }
      }
    }

    // 非线性只受拉麻绳迭代（最多 4 轮）
    let u = null;
    for (let iter = 0; iter < 4; iter++) {
      const K = new Array(dof);
      for (let r = 0; r < dof; r++) K[r] = new Float64Array(dof);

      // 组装桁架单元刚度矩阵
      for (let i = 0; i < activeEdges.length; i++) {
        const ae = activeEdges[i];
        if (!ae.active) continue;
        const dx = ae.nB.x - ae.nA.x;
        const dy = ae.nB.y - ae.nA.y;
        const L = ae.len;
        const c = dx / L, s = dy / L;
        const k = ae.mat.EA / L;

        // 给水平桥面木板一点点微小剪切/抗弯刚度（防止仅搭一条直桥面时矩阵直接零奇异，而是呈现出真实大幅下挠并超限折断！）
        const kBend = (ae.e.mat === 'deck') ? 16.0 : 0.0;

        const kxx = k * c * c + kBend * s * s;
        const kyy = k * s * s + kBend * c * c;
        const kxy = (k - kBend) * c * s;

        const a0 = ae.iA * 2, a1 = a0 + 1;
        const b0 = ae.iB * 2, b1 = b0 + 1;

        K[a0][a0] += kxx; K[a0][a1] += kxy; K[a0][b0] -= kxx; K[a0][b1] -= kxy;
        K[a1][a0] += kxy; K[a1][a1] += kyy; K[a1][b0] -= kxy; K[a1][b1] -= kyy;
        K[b0][a0] -= kxx; K[b0][a1] -= kxy; K[b0][b0] += kxx; K[b0][b1] += kxy;
        K[b1][a0] -= kxy; K[b1][a1] -= kyy; K[b1][b0] += kxy; K[b1][b1] += kyy;
      }

      // 微小正则化（防止悬空单杆机构矩阵完全奇异，同时让无支撑节点大幅下沉被判定失稳！）
      for (let nIdx = 0; nIdx < N; nIdx++) {
        if (!nodes[nIdx].fixed && connected[nIdx]) {
          K[nIdx * 2][nIdx * 2] += 0.35;
          K[nIdx * 2 + 1][nIdx * 2 + 1] += 0.35;
        }
      }

      // 施加支座固定边界条件 + 未连接孤立节点置零
      const rhs = new Float64Array(f);
      for (let nIdx = 0; nIdx < N; nIdx++) {
        if (nodes[nIdx].fixed || !connected[nIdx]) {
          const d0 = nIdx * 2, d1 = d0 + 1;
          for (let j = 0; j < dof; j++) {
            K[d0][j] = 0; K[j][d0] = 0;
            K[d1][j] = 0; K[j][d1] = 0;
          }
          K[d0][d0] = 1; rhs[d0] = 0;
          K[d1][d1] = 1; rhs[d1] = 0;
        }
      }

      u = solveLinearSystem(K, rhs);
      if (!u) {
        return { collapsed: true, reason: '桥体缺少三角形斜撑，结构失稳坍塌！', memberForces: [], displacements: [], maxStress: 9.99 };
      }

      // 检查粗麻悬索是否受压（伸长量 < 0 则本轮松弛退出受力，重新求解！）
      let changed = false;
      for (let i = 0; i < activeEdges.length; i++) {
        const ae = activeEdges[i];
        if (!ae.mat.tensionOnly || !ae.active) continue;
        const c = (ae.nB.x - ae.nA.x) / ae.len;
        const s = (ae.nB.y - ae.nA.y) / ae.len;
        const dux = u[ae.iB * 2] - u[ae.iA * 2];
        const duy = u[ae.iB * 2 + 1] - u[ae.iA * 2 + 1];
        const elong = dux * c + duy * s;
        if (elong < -1e-5) {
          ae.active = false;
          changed = true;
        }
      }
      if (!changed) break;
    }

    // 计算每根构件真实轴力、受拉/受压状态与应力比
    const memberForces = [];
    let maxStress = 0;
    let worstMember = null;
    let maxSag = 0;
    let maxUplift = 0;

    const displacements = [];
    for (let nIdx = 0; nIdx < N; nIdx++) {
      const dx = u[nIdx * 2], dy = u[nIdx * 2 + 1];
      displacements.push({ id: nodes[nIdx].id, dx: dx, dy: dy });
      if (nodes[nIdx].kind === 'deck') {
        if (-dy > maxSag) maxSag = -dy;
        if (dy > maxUplift) maxUplift = dy;
      }
    }

    for (let i = 0; i < activeEdges.length; i++) {
      const ae = activeEdges[i];
      const dx = ae.nB.x - ae.nA.x;
      const dy = ae.nB.y - ae.nA.y;
      const L = ae.len;
      const c = dx / L, s = dy / L;
      const dux = u[ae.iB * 2] - u[ae.iA * 2];
      const duy = u[ae.iB * 2 + 1] - u[ae.iA * 2 + 1];
      const elong = dux * c + duy * s;
      const axialForce = ae.active ? (ae.mat.EA / L) * elong : 0; // >0 受拉，<0 受压

      // 桥面木板附加微弯矩折算应力（仅对无支撑大挠度桥面木板生效！）
      let bendPenalty = 0;
      if (ae.e.mat === 'deck') {
        const perpDefl = Math.abs(-dux * s + duy * c);
        bendPenalty = perpDefl * 2.25; // 若相邻节点高差 > 0.44m，木板直接弯断！
      }

      let ratio = 0;
      if (axialForce >= 0) {
        ratio = axialForce / ae.mat.maxTens + bendPenalty;
      } else {
        ratio = Math.abs(axialForce) / ae.mat.maxComp + bendPenalty;
      }

      const info = {
        edgeIdx: ae.idx,
        a: ae.e.a,
        b: ae.e.b,
        mat: ae.e.mat,
        force: axialForce,
        state: !ae.active ? 'slack' : (axialForce >= 0.4 ? 'tension' : (axialForce <= -0.4 ? 'compression' : 'idle')),
        ratio: ratio
      };
      memberForces.push(info);
      if (ratio > maxStress) {
        maxStress = ratio;
        worstMember = info;
      }
    }

    // 坍塌判定：任意杆件应力 > 100%，或桥面剧烈下沉 > 0.55m / 风掀 > 0.55m
    let collapsed = false;
    let reason = '';
    if (maxStress > 1.0) {
      collapsed = true;
      const mName = MATERIALS[worstMember.mat].name;
      if (worstMember.mat === 'deck') {
        reason = '桥面木板承受过大弯拉应力崩断！需要用杉木斜撑或麻绳悬索托住跨中。';
      } else if (worstMember.mat === 'rope') {
        reason = '粗麻悬索拉力超限崩断！可加配木拱或三角桁架分担车重。';
      } else if (worstMember.state === 'tension') {
        reason = mName + '受拉超限崩断！杉木擅受压不擅受拉，改搭拱形或用麻绳承拉。';
      } else {
        reason = mName + '受压过载折断！可加高三角形桁架深度或增加拱肋分荷。';
      }
    } else if (maxSag > 0.55) {
      collapsed = true;
      reason = '桥面下沉幅度过大（>' + Math.round(maxSag * 100) + 'cm），缺少稳固的三角形或拱形支撑！';
    } else if (maxUplift > 0.32) {
      collapsed = true;
      reason = '江风把桥面掀翻失稳！纯麻绳受压松弛，需配杉木桁架/拱撑提供抗掀刚度。';
    }

    return {
      collapsed: collapsed,
      reason: reason,
      memberForces: memberForces,
      displacements: displacements,
      maxStress: maxStress,
      worstMember: worstMember,
      maxSag: maxSag
    };
  }

  // ---- 7. 全程过桥静力扫描验证（用于通关判定与 Node 自动化验关） ----
  function simulateFullCrossing(stageId, edges) {
    const sd = getStageData(stageId);
    const lvl = sd.level;

    // 1. 预算检查
    const totalCost = computeTotalCost(sd.nodeMap, edges);
    if (totalCost > lvl.budget) {
      return {
        passed: false,
        cost: totalCost,
        budget: lvl.budget,
        failStep: -1,
        maxStress: 0,
        reason: '木料工钱超支（已用 ' + totalCost + ' 贯 / 限额 ' + lvl.budget + ' 贯），精简冗余杆件后再放车！',
        frames: []
      };
    }

    // 2. 桥面连通检查
    const cont = checkDeckContinuity(sd, edges);
    if (!cont.ok) {
      return {
        passed: false,
        cost: totalCost,
        budget: lvl.budget,
        failStep: -1,
        maxStress: 0,
        reason: '桥面木板尚未铺通，请先用「桥面木板」连贯铺满两岸行车通道！',
        frames: []
      };
    }

    // 3. 净空检查
    for (let i = 0; i < edges.length; i++) {
      const nA = sd.nodeMap[edges[i].a], nB = sd.nodeMap[edges[i].b];
      if (nA && nB && violatesClearance(nA, nB, lvl.clearance)) {
        return {
          passed: false,
          cost: totalCost,
          budget: lvl.budget,
          failStep: -1,
          maxStress: 0,
          reason: '有低矮杆件挡住了江心行船净空区！',
          frames: []
        };
      }
    }

    // 4. 沿桥面采 25 帧移动西瓜车（同步测试阵风上掀与下压双极值！）
    const half = lvl.span / 2;
    const steps = 24;
    const frames = [];
    let peakStress = 0;
    let failFrame = null;

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = -half - 0.3 + (lvl.span + 0.6) * t;
      // 脉动阵风：随过桥进度正弦波动（测试正风压 + 负风吸）
      const windY = lvl.windAmp > 0 ? Math.sin(t * Math.PI * 3.0) * lvl.windAmp : 0;
      const res = solveAtCartX(sd, edges, cx, windY);
      frames.push({ t: t, cartX: cx, windY: windY, res: res });
      if (res.maxStress > peakStress) peakStress = res.maxStress;
      if (res.collapsed && !failFrame) {
        failFrame = { step: s, t: t, cartX: cx, reason: res.reason, worstMember: res.worstMember };
        break;
      }
    }

    if (failFrame) {
      return {
        passed: false,
        cost: totalCost,
        budget: lvl.budget,
        failStep: failFrame.step,
        failT: failFrame.t,
        failCartX: failFrame.cartX,
        maxStress: peakStress,
        reason: failFrame.reason,
        worstMember: failFrame.worstMember,
        frames: frames
      };
    }

    return {
      passed: true,
      cost: totalCost,
      budget: lvl.budget,
      failStep: -1,
      maxStress: peakStress,
      reason: '西瓜车稳稳驶过虹桥！最大受力 ' + Math.round(peakStress * 100) + '%，共用工料 ' + totalCost + '/' + lvl.budget + ' 贯。',
      frames: frames
    };
  }

  return {
    MATERIALS: MATERIALS,
    LEVELS: LEVELS,
    getStageData: getStageData,
    edgeLen: edgeLen,
    edgeCost: edgeCost,
    computeTotalCost: computeTotalCost,
    canConnect: canConnect,
    checkDeckContinuity: checkDeckContinuity,
    solveAtCartX: solveAtCartX,
    simulateFullCrossing: simulateFullCrossing
  };
});
