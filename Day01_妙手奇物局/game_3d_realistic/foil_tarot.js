/**
 * 《每天一个小游戏》共享「一秒打脸印章 + 2:3 箔金塔罗藏品牌」模块
 * - 零外部依赖、零跨目录相对路径、零外链，支持大厅总牌库与各游戏局内无缝复用
 * - 自动融合 DAILY_GAMES_PROGRESS_V1 与各游独立存档键，实时同步已解锁箔金牌
 */
(function (root) {
  'use strict';

  const PROGRESS_KEY = 'DAILY_GAMES_PROGRESS_V1';

  const PALETTES = {
    day01: { bg1: '#0b1d36', bg2: '#091324', accent: '#38bdf8', glow: 'rgba(56,189,248,0.28)', tag: '物理之光', sealChar: '光' },
    day02: { bg1: '#0c211b', bg2: '#14110b', accent: '#f59e0b', glow: 'rgba(245,158,11,0.26)', tag: '器物之化', sealChar: '化' },
    day03: { bg1: '#0c2422', bg2: '#0b151a', accent: '#2dd4bf', glow: 'rgba(45,212,191,0.26)', tag: '宋画之力', sealChar: '力' },
    day04: { bg1: '#261414', bg2: '#140c10', accent: '#fb7185', glow: 'rgba(251,113,133,0.26)', tag: '分子之键', sealChar: '键' }
  };

  const GAME_META = {
    day01: { name: '妙手奇物局', day: 'DAY 01', playUrl: './Day01_妙手奇物局/game_3d_realistic/index.html', accent: '#38bdf8' },
    day02: { name: '巷口焕新铺', day: 'DAY 02', playUrl: './Day02_巧手造物/index.html', accent: '#f59e0b' },
    day03: { name: '虹桥无钉',   day: 'DAY 03', playUrl: './Day03_虹桥无钉/index.html', accent: '#2dd4bf' },
    day04: { name: '断键重连',   day: 'DAY 04', playUrl: './Day04_断键重连/index.html', accent: '#fb7185' }
  };

  const CARDS = [
    // ================= DAY 01 · 妙手奇物局 (8 张) =================
    {
      id: 'day01_1', gameId: 'day01', stageId: 1, no: 'NO.01',
      title: '折 镜 暖 阳', maxim: '镜转一度 · 光线翻倍偏两度', seal: '采光借光',
      lifeTip: '背阴北向房间想晒进午后暖阳，在窗边摆一面大落地镜按入射角等于反射角微调，就能把自然光折进屋里。',
      art: 'd1_mirror'
    },
    {
      id: 'day01_2', gameId: 'day01', stageId: 2, no: 'NO.02',
      title: '三 镜 聚 热', maxim: '多路光束叠一点 · 暖光煮沸茶', seal: '光热电站',
      lifeTip: '沙漠里的塔式光热发电站正是用上千面定日镜把阳光齐齐反射到中央吸热塔，把水烧成高压蒸汽驱动发电机。',
      art: 'd1_kettle'
    },
    {
      id: 'day01_3', gameId: 'day01', stageId: 3, no: 'NO.03',
      title: '凸 镜 燃 点', maxim: '平行光缩一粒 · 焦点瞬破百', seal: '夏日防燃',
      lifeTip: '夏天千万别把透明矿泉水瓶或水晶球留在汽车中控台，阳光经凸面汇聚成焦点，几分钟就能烤焦座椅引发自燃。',
      art: 'd1_lens'
    },
    {
      id: 'day01_4', gameId: 'day01', stageId: 4, no: 'NO.04',
      title: '水 深 三 成', maxim: '眼见浅一尺 · 脚踩深三成', seal: '野泳防险',
      lifeTip: '清澈河水因折射率 n=1.333 会把水底视觉抬浅约 1/4，看着只到腰的水坑实则没胸，野外绝不能凭眼估水深。',
      art: 'd1_snell'
    },
    {
      id: 'day01_5', gameId: 'day01', stageId: 5, no: 'NO.05',
      title: '矫 正 焦 距', maxim: '近视靠凹散 · 老花借凸聚', seal: '科学配镜',
      lifeTip: '近视眼成像落在视网膜前，需要中间薄的凹透镜把光线先微散；老花眼成像落在视网膜后，需要中间厚的凸透镜帮着会聚。',
      art: 'd1_glasses'
    },
    {
      id: 'day01_6', gameId: 'day01', stageId: 6, no: 'NO.06',
      title: '凸 面 广 角', maxim: '曲面发散收全景 · 盲区一镜清', seal: '行车安全',
      lifeTip: '小区拐角大橙镜和汽车右后视镜都采用凸面镜，牺牲一点物象大小，换来远超平面镜的超大视野，提前预警盲区来车。',
      art: 'd1_convex'
    },
    {
      id: 'day01_7', gameId: 'day01', stageId: 7, no: 'NO.07',
      title: '磁 动 生 电', maxim: '快穿密线圈 · 涡流慢阻磁', seal: '无线供电',
      lifeTip: '手机无线充电、电磁炉加热、高铁无接触涡流制动和发电机，底层全是法拉第电磁感应与楞次定律的隔空能量传递。',
      art: 'd1_em'
    },
    {
      id: 'day01_8', gameId: 'day01', stageId: 8, no: 'NO.08',
      title: '同 频 共 振', maxim: '加水降固有 · 踩准频率震碎杯', seal: '建筑避震',
      lifeTip: '部队过桥必须便步走、高楼顶部装阻尼摆，都是为了错开固有频率防止共振放大；而医院体外碎石正是利用精准共振。',
      art: 'd1_res'
    },

    // ================= DAY 02 · 巷口焕新铺 (7 张) =================
    {
      id: 'day02_1', gameId: 'day02', stageId: 1, no: 'NO.09',
      title: '酸 溶 水 垢', maxim: '碳酸钙怕弱酸 · 半碗白醋亮壶底', seal: '除垢妙招',
      lifeTip: '家里烧水壶结满灰白硬水垢，别用钢丝球死刮，倒半碗食用白醋加清水煮沸静置，碳酸钙立刻起泡溶解。',
      art: 'd2_kettle'
    },
    {
      id: 'day02_2', gameId: 'day02', stageId: 2, no: 'NO.10',
      title: '油 膜 隔 氧', maxim: '碱乳化除黑油 · 净铁涂油不返锈', seal: '养锅铁律',
      lifeTip: '顽固油垢靠碱与表面活性剂乳化，而洗净的铸铁锅烘干后趁微热薄刷一层食用油，就能隔绝水氧长久黑亮不生锈。',
      art: 'd2_wok'
    },
    {
      id: 'day02_3', gameId: 'day02', stageId: 3, no: 'NO.11',
      title: '酸 碱 互 废', maxim: '醋遇小苏打 · 冒泡全是戏', seal: '厨房打假',
      lifeTip: '白醋混小苏打会当场酸碱中和成无效盐水，去水垢铜绿要单用酸（醋+盐），去油污要单用碱，切忌混用。',
      art: 'd2_mirror'
    },
    {
      id: 'day02_4', gameId: 'day02', stageId: 4, no: 'NO.12',
      title: '铝 银 换 颜', maxim: '锡纸热盐成电池 · 黑银无损回雪亮', seal: '无损洗银',
      lifeTip: '发黑的银项链别用牙膏硬搓磨损雕花：碗底铺张厨房锡纸加盐和开水泡 3 分钟，铝充当负极直接把硫化银还原成纯银。',
      art: 'd2_silver'
    },
    {
      id: 'day02_5', gameId: 'day02', stageId: 5, no: 'NO.13',
      title: '强 碱 蚀 铝', maxim: '两性铝怕强碱 · 重油污净毁铝壳', seal: '防坑必看',
      lifeTip: '油烟机铝滤网、铝合金锅和金属机壳千万别喷强碱型重油污净，氢氧化钠会剧烈啃蚀氧化铝膜导致发黑起麻坑。',
      art: 'd2_alu'
    },
    {
      id: 'day02_6', gameId: 'day02', stageId: 6, no: 'NO.14',
      title: '真 金 不 磁', maxim: '不生铜绿不吸磁 · 一贴现原形', seal: '鉴宝防骗',
      lifeTip: '真金化学性质极稳、绝不生绿锈也不被磁铁吸引；遇上包泥高仿“古董金器”，先洗泥看铜绿、再贴磁铁测铁芯。',
      art: 'd2_scam'
    },
    {
      id: 'day02_7', gameId: 'day02', stageId: 7, no: 'NO.15',
      title: '因 材 施 治', maxim: '铜酸银电铝中性 · 分区方见真功夫', seal: '器物养护',
      lifeTip: '复合材质老物件不能一瓶通擦：铜绿用酸盐、黑银用铝箔原电池、铝件只用中性洗洁精，看懂材质才不毁器。',
      art: 'd2_box'
    },

    // ================= DAY 03 · 虹桥无钉 (6 张) =================
    {
      id: 'day03_1', gameId: 'day03', stageId: 1, no: 'NO.16',
      title: '斜 撑 卸 力', maxim: '平梁易拉断 · 斜撑把重导两岸', seal: '结构入门',
      lifeTip: '书架托板、空调外机支架底下那根 45° 斜撑，能把悬空弯矩转化为轴向压力导进墙体，承重瞬间翻倍。',
      art: 'd3_strut'
    },
    {
      id: 'day03_2', gameId: 'day03', stageId: 2, no: 'NO.17',
      title: '化 拉 为 压', maxim: '桥腹起拱让舟行 · 压应力扛万斤', seal: '拱桥奇观',
      lifeTip: '木材与石料耐压不耐拉：赵州桥与宋代拱桥把桥身向上弯成拱，让整座桥以受压为主，桥下还能留出通航大净空。',
      art: 'd3_arch'
    },
    {
      id: 'day03_3', gameId: 'day03', stageId: 3, no: 'NO.18',
      title: '三 角 锁 形', maxim: '四边一压歪 · 三角稳如山', seal: '桁架铁律',
      lifeTip: '从自行车车架、塔吊长臂到跨江铁路钢桥，全部由一个个三角形桁架拼接锁死，用最省材料换来最高刚度。',
      art: 'd3_truss'
    },
    {
      id: 'day03_4', gameId: 'day03', stageId: 4, no: 'NO.19',
      title: '高 塔 悬 索', maxim: '细绳只承拉 · 轻索吊千斤', seal: '斜拉大桥',
      lifeTip: '现代大跨度斜拉桥把沉重桥面交由细高强钢索斜拉到高塔顶端，绳索发挥极致抗拉优势，造价与自重大幅降低。',
      art: 'd3_cable'
    },
    {
      id: 'day03_5', gameId: 'day03', stageId: 5, no: 'NO.20',
      title: '刚 柔 抗 风', maxim: '绳怕上掀松 · 刚木压阵定峡风', seal: '抗风工程',
      lifeTip: '绳索只受拉不受压，遇峡谷向上风掀会瞬间松弛失稳；大跨桥必须把柔索与刚性桁架结合，才能顶住台风颤振。',
      art: 'd3_wind'
    },
    {
      id: 'day03_6', gameId: 'day03', stageId: 6, no: 'NO.21',
      title: '无 钉 虹 桥', maxim: '双拱相贯不用钉 · 越压越紧锁汴河', seal: '宋代绝艺',
      lifeTip: '《清明上河图》中的汴水虹桥靠错落编木互相压紧形成自锁拱，桥上车马越重、木榫咬合越牢，是力学与工艺的巅峰。',
      art: 'd3_hongqiao'
    },

    // ================= DAY 04 · 断键重连：万物分子局 (6 张) =================
    {
      id: 'day04_1', gameId: 'day04', stageId: 1, no: 'NO.22',
      title: '脆 键 生 氧', maxim: '过氧单键一触断 · 化作清水与白泡', seal: '伤口杀菌',
      lifeTip: '医用双氧水里脆弱的 O—O 键仅 146 kJ/mol，一遇伤口过氧化氢酶便迅速分解成水和纯氧白泡，温和杀灭厌氧菌。',
      art: 'd4_peroxide'
    },
    {
      id: 'day04_2', gameId: 'day04', stageId: 2, no: 'NO.23',
      title: '异 构 沸 点', maxim: '九子同身换搭法 · 氢键锁液升百度', seal: '同分异构',
      lifeTip: '二甲醚（-24°C 气体）和酒精（+78°C 液体）一模一样 9 颗原子，只因酒精末端多出 -OH 氢键钩，室温才能乖乖待在瓶里。',
      art: 'd4_isomer'
    },
    {
      id: 'day04_3', gameId: 'day04', stageId: 3, no: 'NO.24',
      title: '守 恒 警 报', maxim: '水盐凑齐余双氯 · 洁厕八四莫混倒', seal: '浴室保命',
      lifeTip: '原子绝不会凭空消失：洁厕灵（HCl）混 84 液（NaClO）凑出水与食盐后，剩余氯原子必然成对变黄绿剧毒氯气 Cl₂↑。',
      art: 'd4_chlorine'
    },
    {
      id: 'day04_4', gameId: 'day04', stageId: 4, no: 'NO.25',
      title: '键 能 差 价', maxim: '新键更稳甩余热 · 燃气灶火真账本', seal: '燃烧本质',
      lifeTip: '燃气燃烧放热不是把原子烧没了，而是生成超稳 C=O 与 O—H 新键放出的热量远超断旧键成本，净赚 802 kJ/mol 差价。',
      art: 'd4_combustion'
    },
    {
      id: 'day04_5', gameId: 'day04', stageId: 5, no: 'NO.26',
      title: '催 化 破 锁', maxim: '九百千焦三键硬 · 铁垫降垒化春肥', seal: '哈伯固氮',
      lifeTip: '空气里 78% 都是氮气，但 N≡N 三键高达 945 kJ/mol 极难拆开；哈伯法靠铁触媒降低门槛合成氨肥，养活了近半个地球。',
      art: 'd4_haber'
    },
    {
      id: 'day04_6', gameId: 'day04', stageId: 6, no: 'NO.27',
      title: '链 织 薄 膜', maxim: '撬开双键一根弦 · 气态小卒织成膜', seal: '加聚塑料',
      lifeTip: '家里透明柔软的食品保鲜膜（聚乙烯 PE），正是催化剂撬开气态乙烯 C=C 双键的一弦，让小分子首尾拉手织成的超长碳链。',
      art: 'd4_polymer'
    }
  ];

  const CARD_BY_KEY = {};
  CARDS.forEach(function (c) { CARD_BY_KEY[c.gameId + '_' + c.stageId] = c; });

  // ================= 统一读取三游进度 =================
  function readUnlockedSet() {
    const unlocked = new Set();
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (raw) {
        const all = JSON.parse(raw) || {};
        Object.keys(all).forEach(function (gid) {
          const arr = all[gid] && Array.isArray(all[gid].cleared) ? all[gid].cleared : [];
          arr.forEach(function (s) { unlocked.add(gid + '_' + Number(s)); });
        });
      }
    } catch (e) {}

    // 兼容 Day 02 现役与旧键
    ['daily_day02_restore_v1_done', 'daily_day02_workshop_v2_done'].forEach(function (k) {
      try {
        const r = localStorage.getItem(k);
        if (r) {
          const m = JSON.parse(r) || {};
          Object.keys(m).forEach(function (id) { if (m[id]) unlocked.add('day02_' + Number(id)); });
        }
      } catch (e) {}
    });

    // 兼容 Day 03 & Day 04 独立键
    [['daily_day03_hongqiao_done', 'day03'], ['daily_day04_bond_done', 'day04']].forEach(function (pair) {
      try {
        const r = localStorage.getItem(pair[0]);
        if (r) {
          const m = JSON.parse(r) || {};
          Object.keys(m).forEach(function (id) { if (m[id]) unlocked.add(pair[1] + '_' + Number(id)); });
        }
      } catch (e) {}
    });

    return unlocked;
  }

  function getStats() {
    const u = readUnlockedSet();
    const byGame = { day01: 0, day02: 0, day03: 0, day04: 0 };
    CARDS.forEach(function (c) {
      if (u.has(c.id)) byGame[c.gameId] = (byGame[c.gameId] || 0) + 1;
    });
    return { unlocked: u.size, total: CARDS.length, byGame: byGame, set: u };
  }

  // ================= 21 张定制原理插画渲染器 (420×620 高清 2:3 箔金塔罗) =================
  function rr(c, x, y, w, h, r) {
    const cr = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + cr, y);
    c.lineTo(x + w - cr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + cr);
    c.lineTo(x + w, y + h - cr);
    c.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
    c.lineTo(x + cr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - cr);
    c.lineTo(x, y + cr);
    c.quadraticCurveTo(x, y, x + cr, y);
    c.closePath();
  }

  function drawKoiMini(c, x, y, sc, alpha) {
    c.save(); c.translate(x, y); c.scale(sc, sc); c.globalAlpha = alpha;
    c.fillStyle = '#fb923c';
    c.beginPath(); c.moveTo(-24, 0); c.lineTo(-44, -14); c.lineTo(-38, 0); c.lineTo(-44, 14); c.closePath(); c.fill();
    const g = c.createLinearGradient(-26, -12, 28, 12);
    g.addColorStop(0, '#f97316'); g.addColorStop(0.55, '#fbbf24'); g.addColorStop(1, '#fff7ed');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 28, 12.5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#0f172a'; c.beginPath(); c.arc(17, -2.5, 2.8, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function drawCardArt(c, art, x, y, w, h) {
    const cx = x + w / 2, cy = y + h / 2;
    c.save();

    if (art === 'd1_mirror') {
      const bg = c.createLinearGradient(x, y, x, y + h);
      bg.addColorStop(0, '#0a172c'); bg.addColorStop(1, '#122640');
      c.fillStyle = bg; c.fillRect(x, y, w, h);
      // 太阳
      c.fillStyle = '#fde047'; c.shadowColor = '#f59e0b'; c.shadowBlur = 22;
      c.beginPath(); c.arc(x + 56, y + 66, 22, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
      // 入射与反射光束
      const mx = cx, my = y + h * 0.68;
      c.strokeStyle = '#fde047'; c.lineWidth = 4; c.shadowColor = '#fbbf24'; c.shadowBlur = 12;
      c.beginPath(); c.moveTo(x + 68, y + 78); c.lineTo(mx, my); c.lineTo(x + w - 54, y + 86); c.stroke();
      c.shadowBlur = 0;
      // 法线与等角弧
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.setLineDash([5, 5]); c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(mx, my); c.lineTo(mx, my - 135); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#38bdf8'; c.lineWidth = 2;
      c.beginPath(); c.arc(mx, my, 46, -Math.PI * 0.78, -Math.PI * 0.5); c.stroke();
      c.beginPath(); c.arc(mx, my, 52, -Math.PI * 0.5, -Math.PI * 0.22); c.stroke();
      // 黄铜镜面
      c.strokeStyle = '#f5d07a'; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(mx - 66, my + 4); c.lineTo(mx + 66, my + 4); c.stroke();
      c.strokeStyle = '#38bdf8'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(mx - 58, my); c.lineTo(mx + 58, my); c.stroke();
      // 暖猫剪影光团
      c.fillStyle = 'rgba(251,191,36,0.22)'; c.beginPath(); c.arc(x + w - 54, y + 86, 32, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fb923c'; c.beginPath(); c.arc(x + w - 54, y + 90, 18, 0, Math.PI * 2); c.fill();
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
      c.fillText('θi = θr  ·  Δφ = 2Δθ', cx, y + h - 22);
    }
    else if (art === 'd1_kettle') {
      c.fillStyle = '#0c182c'; c.fillRect(x, y, w, h);
      const kx = cx, ky = y + h * 0.36;
      // 三路汇聚金光
      [[x + 48, y + h - 68], [cx, y + h - 50], [x + w - 48, y + h - 68]].forEach(function (p) {
        c.strokeStyle = '#f5d07a'; c.lineWidth = 6; c.beginPath(); c.moveTo(p[0] - 26, p[1]); c.lineTo(p[0] + 26, p[1]); c.stroke();
        c.strokeStyle = 'rgba(253,224,71,0.88)'; c.lineWidth = 3; c.shadowColor = '#f59e0b'; c.shadowBlur = 10;
        c.beginPath(); c.moveTo(p[0], p[1] - 4); c.lineTo(kx, ky + 16); c.stroke(); c.shadowBlur = 0;
      });
      // 红铜茶壶与沸汽
      const kg = c.createRadialGradient(kx - 14, ky - 8, 8, kx, ky + 8, 52);
      kg.addColorStop(0, '#fdba74'); kg.addColorStop(0.55, '#c2410c'); kg.addColorStop(1, '#7c2d12');
      c.fillStyle = kg; c.beginPath(); c.ellipse(kx, ky + 12, 46, 34, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#f5d07a'; c.lineWidth = 4; c.beginPath(); c.arc(kx, ky - 14, 24, Math.PI, 0); c.stroke();
      // 蒸汽波
      c.strokeStyle = 'rgba(224,242,254,0.75)'; c.lineWidth = 2.5;
      [-16, 0, 16].forEach(function (dx) {
        c.beginPath(); c.moveTo(kx + dx, ky - 34); c.quadraticCurveTo(kx + dx - 8, ky - 56, kx + dx + 4, ky - 78); c.stroke();
      });
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
      c.fillText('3 × 光束叠加 → 100°C', cx, y + h - 18);
    }
    else if (art === 'd1_lens') {
      c.fillStyle = '#091528'; c.fillRect(x, y, w, h);
      const lx = x + w * 0.46, fx = x + w * 0.80;
      // 平行光入射 -> 聚焦
      [-64, -32, 0, 32, 64].forEach(function (dy) {
        c.strokeStyle = '#fde047'; c.lineWidth = 2.6; c.shadowColor = '#f59e0b'; c.shadowBlur = 8;
        c.beginPath(); c.moveTo(x + 22, cy + dy); c.lineTo(lx, cy + dy); c.lineTo(fx, cy); c.stroke();
        c.shadowBlur = 0;
      });
      // 凸透镜
      const lg = c.createLinearGradient(lx - 18, cy, lx + 18, cy);
      lg.addColorStop(0, 'rgba(56,189,248,0.22)'); lg.addColorStop(0.5, 'rgba(224,242,254,0.62)'); lg.addColorStop(1, 'rgba(56,189,248,0.22)');
      c.fillStyle = lg; c.strokeStyle = '#7dd3fc'; c.lineWidth = 3;
      c.beginPath(); c.ellipse(lx, cy, 18, 92, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      // 炽热焦点
      c.fillStyle = '#fffbeb'; c.shadowColor = '#f97316'; c.shadowBlur = 24;
      c.beginPath(); c.arc(fx, cy, 11, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
      c.fillText('焦点 F · 能量密度 ×100', cx, y + h - 22);
    }
    else if (art === 'd1_snell') {
      const wy = y + h * 0.42;
      const sg = c.createLinearGradient(0, y, 0, wy);
      sg.addColorStop(0, '#071120'); sg.addColorStop(1, '#122c4a');
      c.fillStyle = sg; c.fillRect(x, y, w, wy - y);
      const wg = c.createLinearGradient(0, wy, 0, y + h);
      wg.addColorStop(0, '#0e4c6f'); wg.addColorStop(0.55, '#072a42'); wg.addColorStop(1, '#041220');
      c.fillStyle = wg; c.fillRect(x, wy, w, y + h - wy);
      c.strokeStyle = 'rgba(245,208,122,0.22)'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(cx, wy, 120, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = '#7dd3fc'; c.lineWidth = 2.5;
      c.beginPath();
      for (let px = x; px <= x + w; px += 8) {
        const py = wy + Math.sin(px * 0.06) * 3;
        if (px === x) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.stroke();
      const eye = { x: x + w * 0.24, y: y + h * 0.18 }, hit = { x: x + w * 0.48, y: wy };
      const vf = { x: x + w * 0.70, y: wy + h * 0.18 }, rf = { x: x + w * 0.70, y: wy + h * 0.42 };
      c.strokeStyle = '#f5d07a'; c.lineWidth = 2.4;
      c.beginPath(); c.ellipse(eye.x, eye.y, 24, 12, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#38bdf8'; c.beginPath(); c.arc(eye.x, eye.y, 7.5, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#fb7185'; c.setLineDash([6, 5]); c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(hit.x, hit.y); c.lineTo(vf.x, vf.y); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#38bdf8'; c.lineWidth = 3.4; c.shadowColor = '#38bdf8'; c.shadowBlur = 12;
      c.beginPath(); c.moveTo(rf.x, rf.y); c.lineTo(hit.x, hit.y); c.lineTo(eye.x, eye.y); c.stroke(); c.shadowBlur = 0;
      drawKoiMini(c, vf.x, vf.y, 0.85, 0.40);
      drawKoiMini(c, rf.x, rf.y, 1.02, 1.0);
      c.font = '900 14px ui-monospace,monospace'; c.textAlign = 'left';
      c.fillStyle = '#fda4af'; c.fillText('1.0m 虚像', x + 18, vf.y + 4);
      c.fillStyle = '#34d399'; c.fillText('1.33m 真鱼', x + 18, rf.y + 4);
      c.fillStyle = '#fde68a'; c.textAlign = 'center'; c.fillText('n = 1.333', cx, y + h - 18);
    }
    else if (art === 'd1_glasses') {
      c.fillStyle = '#091528'; c.fillRect(x, y, w, h);
      // 上：凹透镜散光（近视）；下：凸透镜聚光（老花）
      const rows = [
        { ry: y + h * 0.30, label: '近视 · 凹透镜', col: '#38bdf8', concave: true },
        { ry: y + h * 0.70, label: '老花 · 凸透镜', col: '#fbbf24', concave: false }
      ];
      rows.forEach(function (row) {
        const lx = x + w * 0.40, retX = x + w * 0.82;
        c.strokeStyle = row.col; c.lineWidth = 2.2;
        [-26, 0, 26].forEach(function (dy) {
          c.beginPath(); c.moveTo(x + 26, row.ry + dy); c.lineTo(lx, row.ry + dy);
          c.lineTo(retX, row.ry); c.stroke();
        });
        c.fillStyle = 'rgba(224,242,254,0.28)'; c.strokeStyle = row.col; c.lineWidth = 2.5;
        c.beginPath();
        if (row.concave) {
          c.moveTo(lx - 12, row.ry - 42); c.lineTo(lx + 12, row.ry - 42);
          c.quadraticCurveTo(lx + 3, row.ry, lx + 12, row.ry + 42);
          c.lineTo(lx - 12, row.ry + 42); c.quadraticCurveTo(lx - 3, row.ry, lx - 12, row.ry - 42);
        } else {
          c.ellipse(lx, row.ry, 12, 42, 0, 0, Math.PI * 2);
        }
        c.fill(); c.stroke();
        // 视网膜弧
        c.strokeStyle = '#34d399'; c.lineWidth = 4;
        c.beginPath(); c.arc(retX - 36, row.ry, 36, -0.75, 0.75); c.stroke();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(retX, row.ry, 5, 0, Math.PI * 2); c.fill();
        c.font = '800 14px "PingFang SC",sans-serif'; c.fillStyle = row.col; c.textAlign = 'left';
        c.fillText(row.label, x + 22, row.ry - 50);
      });
    }
    else if (art === 'd1_convex') {
      c.fillStyle = '#091528'; c.fillRect(x, y, w, h);
      const mx = x + w * 0.24, my = cy;
      // 广角扇形视域
      const fg = c.createRadialGradient(mx, my, 12, mx, my, 240);
      fg.addColorStop(0, 'rgba(251,146,60,0.42)'); fg.addColorStop(1, 'rgba(56,189,248,0.04)');
      c.fillStyle = fg;
      c.beginPath(); c.moveTo(mx, my); c.arc(mx, my, 230, -0.72, 0.72); c.closePath(); c.fill();
      // 3 条广角反射射线
      [-0.55, 0, 0.55].forEach(function (ang) {
        c.strokeStyle = '#fbbf24'; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(mx + 14, my); c.lineTo(mx + Math.cos(ang) * 215, my + Math.sin(ang) * 215); c.stroke();
        c.fillStyle = '#38bdf8'; c.beginPath(); c.arc(mx + Math.cos(ang) * 200, my + Math.sin(ang) * 200, 9, 0, Math.PI * 2); c.fill();
      });
      // 橙色凸面镜弧
      c.strokeStyle = '#f97316'; c.lineWidth = 10; c.lineCap = 'round';
      c.beginPath(); c.arc(mx - 42, my, 62, -0.82, 0.82); c.stroke();
      c.strokeStyle = '#e0f2fe'; c.lineWidth = 3.5;
      c.beginPath(); c.arc(mx - 38, my, 62, -0.74, 0.74); c.stroke();
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
      c.fillText('FOV 150° · 盲区全收', cx, y + h - 22);
    }
    else if (art === 'd1_em') {
      c.fillStyle = '#091528'; c.fillRect(x, y, w, h);
      // 磁感线椭圆
      c.strokeStyle = 'rgba(56,189,248,0.34)'; c.lineWidth = 1.8;
      for (let r = 1; r <= 3; r++) {
        c.beginPath(); c.ellipse(cx, cy, 48 + r * 30, 26 + r * 24, 0, 0, Math.PI * 2); c.stroke();
      }
      // 红铜线圈
      for (let i = -3; i <= 3; i++) {
        c.strokeStyle = '#f59e0b'; c.lineWidth = 5;
        c.beginPath(); c.ellipse(cx + i * 16, cy, 12, 62, 0, 0, Math.PI * 2); c.stroke();
      }
      // 穿梭红蓝磁铁
      rr(c, cx - 56, cy - 16, 56, 32, 6); c.fillStyle = '#ef4444'; c.fill();
      rr(c, cx, cy - 16, 56, 32, 6); c.fillStyle = '#2563eb'; c.fill();
      c.fillStyle = '#fff'; c.font = '900 16px ui-monospace,monospace'; c.textAlign = 'center';
      c.fillText('N', cx - 28, cy + 6); c.fillText('S', cx + 28, cy + 6);
      // 顶部点亮灯泡
      c.fillStyle = '#fde047'; c.shadowColor = '#fde047'; c.shadowBlur = 24;
      c.beginPath(); c.arc(cx, y + 62, 20, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde68a';
      c.fillText('ε = -N · dΦ/dt', cx, y + h - 22);
    }
    else if (art === 'd1_res') {
      c.fillStyle = '#091528'; c.fillRect(x, y, w, h);
      // 同心声波弧
      for (let i = 1; i <= 4; i++) {
        c.strokeStyle = 'rgba(56,189,248,' + (0.85 - i * 0.16) + ')'; c.lineWidth = 3;
        c.beginPath(); c.arc(x + 36, cy - 10, i * 32, -0.65, 0.65); c.stroke();
      }
      // 共振高脚杯 + 裂纹火花
      const gx = cx + 48, gy = cy - 10;
      c.strokeStyle = '#e0f2fe'; c.lineWidth = 3.5; c.fillStyle = 'rgba(186,230,253,0.16)';
      c.beginPath(); c.moveTo(gx - 38, gy - 62); c.quadraticCurveTo(gx - 42, gy + 12, gx, gy + 24);
      c.quadraticCurveTo(gx + 42, gy + 12, gx + 38, gy - 62); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(gx, gy + 24); c.lineTo(gx, gy + 88); c.moveTo(gx - 30, gy + 88); c.lineTo(gx + 30, gy + 88); c.stroke();
      // 裂纹闪电
      c.strokeStyle = '#fde047'; c.lineWidth = 3; c.shadowColor = '#f59e0b'; c.shadowBlur = 12;
      c.beginPath(); c.moveTo(gx - 10, gy - 58); c.lineTo(gx + 6, gy - 30); c.lineTo(gx - 6, gy - 10); c.lineTo(gx + 14, gy + 12); c.stroke();
      c.shadowBlur = 0;
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
      c.fillText('f = f₀ (587 Hz) · 振幅峰值', cx, y + h - 22);
    }
    // ================= DAY 02 ARTWORKS =================
    else if (art === 'd2_kettle') {
      c.fillStyle = '#18120c'; c.fillRect(x, y, w, h);
      const g = c.createRadialGradient(cx - 20, cy - 12, 12, cx, cy + 12, 92);
      g.addColorStop(0, '#fed7aa'); g.addColorStop(0.5, '#c2410c'); g.addColorStop(1, '#431407');
      c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy + 18, 84, 62, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#f5d07a'; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy - 28, 42, Math.PI, 0); c.stroke();
      // 右半灰白水垢气泡消融
      c.fillStyle = 'rgba(241,245,249,0.75)';
      [[-28, -28, 7], [-10, -48, 5], [14, -36, 9], [32, -52, 6], [6, -68, 4]].forEach(function (b) {
        c.beginPath(); c.arc(cx + b[0], cy + b[1], b[2], 0, Math.PI * 2); c.fill();
      });
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
      c.fillText('CaCO₃ + 2H⁺ → CO₂↑ + H₂O', cx, y + h - 22);
    }
    else if (art === 'd2_wok') {
      c.fillStyle = '#17110c'; c.fillRect(x, y, w, h);
      // 铁锅弧底 + 金色护油膜隔离 O2 / H2O
      c.strokeStyle = '#64748b'; c.lineWidth = 14; c.lineCap = 'round';
      c.beginPath(); c.arc(cx, cy - 28, 102, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke();
      c.strokeStyle = '#f59e0b'; c.lineWidth = 6; c.shadowColor = '#f59e0b'; c.shadowBlur = 14;
      c.beginPath(); c.arc(cx, cy - 36, 94, 0.28 * Math.PI, 0.72 * Math.PI); c.stroke(); c.shadowBlur = 0;
      // 弹开的水分子与氧分子
      c.fillStyle = '#38bdf8'; c.font = '900 15px ui-monospace,monospace'; c.textAlign = 'center';
      c.fillText('O₂ ↗    H₂O ↗', cx, cy - 28);
      c.fillStyle = '#fde68a'; c.fillText('薄油封釉 · 隔绝空气防生锈', cx, y + h - 22);
    }
    else if (art === 'd2_mirror') {
      const R = 112;
      c.fillStyle = '#0d221c'; c.fillRect(x, y, w, h);
      c.save();
      c.beginPath(); c.moveTo(cx + 20, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h); c.lineTo(cx - 20, y + h); c.closePath();
      c.fillStyle = '#24180b'; c.fill(); c.restore();
      c.save(); c.beginPath(); c.arc(cx, cy - 4, R, 0, Math.PI * 2); c.clip();
      const g = c.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      g.addColorStop(0, '#fef08a'); g.addColorStop(0.45, '#f59e0b'); g.addColorStop(0.75, '#fffbeb'); g.addColorStop(1, '#b45309');
      c.fillStyle = g; c.fillRect(cx - R, cy - R - 4, R * 2, R * 2);
      c.strokeStyle = 'rgba(120,53,15,0.45)'; c.lineWidth = 4;
      c.beginPath(); c.arc(cx, cy - 4, R * 0.72, 0, Math.PI * 2); c.stroke();
      c.save();
      c.beginPath(); c.moveTo(x, y); c.lineTo(cx + 20, y); c.lineTo(cx - 20, y + h); c.lineTo(x, y + h); c.closePath(); c.clip();
      const rg = c.createRadialGradient(cx - 32, cy - 24, 10, cx, cy, R);
      rg.addColorStop(0, '#5eead4'); rg.addColorStop(0.42, '#2a755f'); rg.addColorStop(1, '#12332a');
      c.fillStyle = rg; c.fillRect(cx - R, cy - R - 4, R * 2, R * 2);
      c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 2;
      [[cx - 52, cy - 40, 14], [cx - 30, cy - 66, 10], [cx - 66, cy + 12, 12]].forEach(function (b) {
        c.beginPath(); c.arc(b[0], b[1], b[2], 0, Math.PI * 2); c.stroke();
      });
      c.restore(); c.restore();
      c.strokeStyle = '#f5d07a'; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy - 4, R, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = '#fffbeb'; c.lineWidth = 3; c.shadowColor = '#f59e0b'; c.shadowBlur = 12;
      c.beginPath(); c.moveTo(cx + 20, y + 18); c.lineTo(cx - 20, y + h - 18); c.stroke(); c.shadowBlur = 0;
      c.font = '900 14px "PingFang SC",sans-serif';
      c.textAlign = 'left'; c.fillStyle = '#fda4af'; c.fillText('× 醋+苏打 0%', x + 16, y + 34);
      c.textAlign = 'right'; c.fillStyle = '#fde047'; c.fillText('✦ 醋+盐 ¥4,200', x + w - 16, y + h - 22);
    }
    else if (art === 'd2_silver') {
      c.fillStyle = '#0d1a24'; c.fillRect(x, y, w, h);
      // 铝箔底盆
      c.fillStyle = 'rgba(203,213,225,0.22)'; c.strokeStyle = '#cbd5e1'; c.lineWidth = 3;
      rr(c, x + 32, cy + 28, w - 64, 56, 18); c.fill(); c.stroke();
      // 雪亮银镯
      c.strokeStyle = '#f8fafc'; c.lineWidth = 14; c.shadowColor = '#38bdf8'; c.shadowBlur = 18;
      c.beginPath(); c.ellipse(cx, cy - 12, 66, 46, -0.15, 0, Math.PI * 2); c.stroke(); c.shadowBlur = 0;
      // 电子流箭头 Al -> Ag
      c.strokeStyle = '#fde047'; c.lineWidth = 3; c.setLineDash([5, 4]);
      c.beginPath(); c.moveTo(cx - 48, cy + 46); c.quadraticCurveTo(cx, cy + 10, cx + 38, cy - 2); c.stroke(); c.setLineDash([]);
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
      c.fillText('Al → e⁻ → Ag₂S 还原纯银', cx, y + h - 20);
    }
    else if (art === 'd2_alu') {
      c.fillStyle = '#1b1111'; c.fillRect(x, y, w, h);
      // 复古双反相机剪影
      c.fillStyle = '#334155'; c.strokeStyle = '#cbd5e1'; c.lineWidth = 3;
      rr(c, cx - 58, cy - 76, 116, 142, 14); c.fill(); c.stroke();
      c.strokeStyle = '#94a3b8'; c.lineWidth = 4;
      c.beginPath(); c.arc(cx, cy - 26, 26, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(cx, cy + 32, 26, 0, Math.PI * 2); c.stroke();
      // 红叉警示 NaOH
      c.strokeStyle = '#ef4444'; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x + 48, y + 54); c.lineTo(x + 92, y + 98); c.moveTo(x + 92, y + 54); c.lineTo(x + 48, y + 98); c.stroke();
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fca5a5'; c.textAlign = 'center';
      c.fillText('× NaOH 蚀铝 · ✦ 中性洗洁精', cx, y + h - 22);
    }
    else if (art === 'd2_scam') {
      c.fillStyle = '#1a140c'; c.fillRect(x, y, w, h);
      // 宝瓶轮廓（金皮下露出铁芯）
      c.fillStyle = '#b45309'; c.strokeStyle = '#fde047'; c.lineWidth = 3;
      c.beginPath(); c.ellipse(cx - 24, cy + 16, 54, 76, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#475569'; c.beginPath(); c.ellipse(cx - 24, cy + 16, 30, 48, 0, 0, Math.PI * 2); c.fill();
      // U 形强力磁铁吸住
      c.strokeStyle = '#ef4444'; c.lineWidth = 14; c.lineCap = 'butt';
      c.beginPath(); c.arc(cx + 62, cy + 10, 32, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
      c.strokeStyle = '#fde047'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(cx + 22, cy - 4); c.lineTo(cx + 42, cy - 12); c.moveTo(cx + 22, cy + 24); c.lineTo(cx + 42, cy + 32); c.stroke();
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
      c.fillText('啪！吸磁铁芯 · 当场打假', cx, y + h - 22);
    }
    else if (art === 'd2_box') {
      c.fillStyle = '#14130f'; c.fillRect(x, y, w, h);
      // 三层分材八音盒（顶铜 / 中银 / 底铝）
      const tiers = [
        { y0: cy - 84, hh: 46, col: '#d97706', txt: '青铜 · 醋+盐' },
        { y0: cy - 28, hh: 46, col: '#e2e8f0', txt: '纯银 · 锡纸浴' },
        { y0: cy + 28, hh: 46, col: '#38bdf8', txt: '铝座 · 洗洁精' }
      ];
      tiers.forEach(function (t) {
        c.fillStyle = 'rgba(255,255,255,0.06)'; c.strokeStyle = t.col; c.lineWidth = 2.6;
        rr(c, cx - 102, t.y0, 204, t.hh, 10); c.fill(); c.stroke();
        c.fillStyle = t.col; c.font = '900 16px "PingFang SC",sans-serif'; c.textAlign = 'center';
        c.fillText(t.txt, cx, t.y0 + 29);
      });
      c.font = '900 14px ui-monospace,monospace'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
      c.fillText('三材分区 · 精准施治', cx, y + h - 20);
    }
    // ================= DAY 03 ARTWORKS =================
    else if (art === 'd3_strut') {
      c.fillStyle = '#0c1d1f'; c.fillRect(x, y, w, h);
      const yDeck = cy - 10, lx = x + 36, rx = x + w - 36;
      c.strokeStyle = '#f5d07a'; c.lineWidth = 7; c.beginPath(); c.moveTo(lx, yDeck); c.lineTo(rx, yDeck); c.stroke();
      c.strokeStyle = '#2dd4bf'; c.lineWidth = 6; c.shadowColor = '#2dd4bf'; c.shadowBlur = 12;
      c.beginPath(); c.moveTo(lx, yDeck + 68); c.lineTo(cx, yDeck); c.lineTo(rx, yDeck + 68); c.stroke(); c.shadowBlur = 0;
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#6ee7b7'; c.textAlign = 'center';
      c.fillText('斜撑传力 · 弯矩减半', cx, y + h - 22);
    }
    else if (art === 'd3_arch') {
      const sky = c.createLinearGradient(0, y, 0, y + h);
      sky.addColorStop(0, '#132a29'); sky.addColorStop(1, '#071418');
      c.fillStyle = sky; c.fillRect(x, y, w, h);
      const y1 = y + h * 0.24;
      c.strokeStyle = '#ef4444'; c.lineWidth = 5.5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x + 36, y1); c.lineTo(cx - 6, y1 + 30); c.moveTo(x + w - 36, y1); c.lineTo(cx + 6, y1 + 30); c.stroke();
      c.fillStyle = '#fca5a5'; c.font = '900 14px ui-monospace,monospace'; c.textAlign = 'center';
      c.fillText('× 平桥拉断 138%', cx, y1 - 12);
      const y2 = y + h * 0.66, lx = x + 36, rx = x + w - 36, d1 = x + w * 0.36, d2 = x + w * 0.64;
      c.strokeStyle = '#f5d07a'; c.lineWidth = 6; c.shadowColor = '#2dd4bf'; c.shadowBlur = 12;
      c.beginPath(); c.moveTo(lx, y2); c.lineTo(rx, y2); c.stroke();
      c.strokeStyle = '#2dd4bf'; c.lineWidth = 5;
      [[lx, y2 + 46, d1, y2], [d1, y2, cx, y2 + 24], [cx, y2 + 24, d2, y2], [d2, y2, rx, y2 + 46], [lx, y2 + 46, cx, y2 + 24], [cx, y2 + 24, rx, y2 + 46]].forEach(function (s) {
        c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); c.stroke();
      });
      c.shadowBlur = 0;
      c.fillStyle = '#6ee7b7'; c.fillText('✦ 起拱稳过 28%', cx, y2 - 18);
    }
    else if (art === 'd3_truss') {
      c.fillStyle = '#0b1c1f'; c.fillRect(x, y, w, h);
      const yB = cy + 28, yT = cy - 42, lx = x + 36, rx = x + w - 36, step = (rx - lx) / 3;
      c.strokeStyle = '#f5d07a'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(lx, yB); c.lineTo(rx, yB); c.moveTo(lx + step * 0.5, yT); c.lineTo(rx - step * 0.5, yT); c.stroke();
      c.strokeStyle = '#2dd4bf'; c.lineWidth = 5; c.shadowColor = '#2dd4bf'; c.shadowBlur = 10;
      for (let i = 0; i < 3; i++) {
        const x0 = lx + i * step, xm = x0 + step * 0.5, x1 = x0 + step;
        c.beginPath(); c.moveTo(x0, yB); c.lineTo(xm, yT); c.lineTo(x1, yB); c.stroke();
      }
      c.shadowBlur = 0;
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#6ee7b7'; c.textAlign = 'center';
      c.fillText('几何不变体系 · △△△', cx, y + h - 22);
    }
    else if (art === 'd3_cable') {
      c.fillStyle = '#0b1b1e'; c.fillRect(x, y, w, h);
      const yD = cy + 44, lx = x + 32, rx = x + w - 32, tx = cx, ty = y + 48;
      // 中央古塔
      c.fillStyle = '#92400e'; c.strokeStyle = '#f5d07a'; c.lineWidth = 3;
      rr(c, tx - 14, ty, 28, yD - ty + 28, 4); c.fill(); c.stroke();
      // 麻绳斜拉索
      c.strokeStyle = '#fde68a'; c.lineWidth = 2.8; c.shadowColor = '#f59e0b'; c.shadowBlur = 8;
      [-115, -62, 62, 115].forEach(function (dx) {
        c.beginPath(); c.moveTo(tx, ty + 16); c.lineTo(tx + dx, yD); c.stroke();
      });
      c.shadowBlur = 0;
      c.strokeStyle = '#2dd4bf'; c.lineWidth = 7; c.beginPath(); c.moveTo(lx, yD); c.lineTo(rx, yD); c.stroke();
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
      c.fillText('悬索纯拉 · 轻省跨大江', cx, y + h - 22);
    }
    else if (art === 'd3_wind') {
      c.fillStyle = '#0a191e'; c.fillRect(x, y, w, h);
      // 峡风丝带
      c.strokeStyle = 'rgba(125,211,252,0.7)'; c.lineWidth = 3;
      [-48, 0, 48].forEach(function (dy) {
        c.beginPath(); c.moveTo(x + 24, cy + dy); c.bezierCurveTo(cx - 40, cy + dy - 26, cx + 40, cy + dy + 26, x + w - 24, cy + dy - 10); c.stroke();
      });
      // 上索下木刚柔混合
      const yD = cy + 36, lx = x + 36, rx = x + w - 36;
      c.strokeStyle = '#fde68a'; c.lineWidth = 2.8;
      c.beginPath(); c.moveTo(lx, y + 62); c.lineTo(cx, yD); c.lineTo(rx, y + 62); c.stroke();
      c.strokeStyle = '#2dd4bf'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(lx, yD); c.lineTo(rx, yD); c.moveTo(lx, yD + 44); c.lineTo(cx, yD); c.lineTo(rx, yD + 44); c.stroke();
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#6ee7b7'; c.textAlign = 'center';
      c.fillText('索抗重 · 木抗风掀', cx, y + h - 22);
    }
    else if (art === 'd3_hongqiao') {
      // d3_hongqiao: 终极编木虹桥双拱互锁
      const sky = c.createLinearGradient(0, y, 0, y + h);
      sky.addColorStop(0, '#132a29'); sky.addColorStop(1, '#071418');
      c.fillStyle = sky; c.fillRect(x, y, w, h);
      const yB = cy + 54, lx = x + 34, rx = x + w - 34;
      c.strokeStyle = '#f5d07a'; c.lineWidth = 7; c.shadowColor = '#f59e0b'; c.shadowBlur = 16;
      c.beginPath(); c.moveTo(lx, yB); c.quadraticCurveTo(cx, cy - 86, rx, yB); c.stroke();
      c.strokeStyle = '#2dd4bf'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(lx + 16, yB + 14); c.quadraticCurveTo(cx, cy - 58, rx - 16, yB + 14); c.stroke();
      for (let i = 1; i <= 5; i++) {
        const u = i / 6;
        const px = lx + (rx - lx) * u;
        const py = yB - Math.sin(u * Math.PI) * 70;
        c.fillStyle = '#fde047'; c.beginPath(); c.arc(px, py, 5.5, 0, Math.PI * 2); c.fill();
      }
      c.shadowBlur = 0;
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
      c.fillText('汴水虹桥 · 越压越紧', cx, y + h - 22);
    }
    // ================= DAY 04 ARTWORKS =================
    else if (art === 'd4_peroxide') {
      c.fillStyle = '#1b1014'; c.fillRect(x, y, w, h);
      // 划断 O-O 单键火花 + 升腾纯氧白泡
      c.strokeStyle = '#ef4444'; c.lineWidth = 5; c.setLineDash([7, 6]);
      c.beginPath(); c.moveTo(cx - 56, cy); c.lineTo(cx + 56, cy); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#fde047'; c.lineWidth = 4; c.shadowColor = '#f59e0b'; c.shadowBlur = 14;
      c.beginPath(); c.moveTo(cx - 20, cy - 54); c.lineTo(cx + 22, cy + 52); c.stroke(); c.shadowBlur = 0;
      [[cx - 64, cy, 26, '#e3674f', 'O'], [cx + 64, cy, 26, '#e3674f', 'O'], [cx - 110, cy + 44, 16, '#f8fafc', 'H'], [cx + 110, cy + 44, 16, '#f8fafc', 'H']].forEach(function (a) {
        c.fillStyle = a[3]; c.beginPath(); c.arc(a[0], a[1], a[2], 0, Math.PI * 2); c.fill();
        c.fillStyle = a[3] === '#f8fafc' ? '#1e293b' : '#fff'; c.font = '900 16px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(a[4], a[0], a[1]);
      });
      c.textBaseline = 'alphabetic';
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
      c.fillText('O—O 仅 146 kJ → 2 H₂O + O₂↑', cx, y + h - 20);
    }
    else if (art === 'd4_isomer') {
      c.fillStyle = '#1a1116'; c.fillRect(x, y, w, h);
      // C-C-O-H 乙醇骨架 + 蓝氢键光晕
      c.fillStyle = 'rgba(56,189,248,0.22)'; c.beginPath(); c.arc(cx + 72, cy, 56, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#f5d07a'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(cx - 88, cy); c.lineTo(cx - 14, cy); c.lineTo(cx + 58, cy); c.lineTo(cx + 104, cy - 32); c.stroke();
      [[cx - 88, cy, 24, '#475569', 'C'], [cx - 14, cy, 24, '#475569', 'C'], [cx + 58, cy, 22, '#e3674f', 'O'], [cx + 104, cy - 32, 15, '#f8fafc', 'H']].forEach(function (a) {
        c.fillStyle = a[3]; c.beginPath(); c.arc(a[0], a[1], a[2], 0, Math.PI * 2); c.fill();
        c.fillStyle = a[3] === '#f8fafc' ? '#1e293b' : '#fff'; c.font = '900 15px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(a[4], a[0], a[1]);
      });
      c.textBaseline = 'alphabetic';
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#38bdf8'; c.textAlign = 'center';
      c.fillText('-24°C 气 → +78°C 液（-OH 氢键）', cx, y + h - 20);
    }
    else if (art === 'd4_chlorine') {
      c.fillStyle = '#141d10'; c.fillRect(x, y, w, h);
      const tg = c.createRadialGradient(cx, cy - 10, 14, cx, cy - 10, 128);
      tg.addColorStop(0, 'rgba(163,230,53,0.46)'); tg.addColorStop(1, 'rgba(163,230,53,0)');
      c.fillStyle = tg; c.beginPath(); c.arc(cx, cy - 10, 128, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#ef4444'; c.lineWidth = 7;
      c.beginPath(); c.moveTo(cx - 56, cy - 10); c.lineTo(cx + 56, cy - 10); c.stroke();
      [[cx - 58, cy - 10], [cx + 58, cy - 10]].forEach(function (p) {
        c.fillStyle = '#65a30d'; c.strokeStyle = '#d9f99d'; c.lineWidth = 2.5;
        c.beginPath(); c.arc(p[0], p[1], 32, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#fff'; c.font = '900 18px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Cl', p[0], p[1]);
      });
      c.textBaseline = 'alphabetic';
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#bef264'; c.textAlign = 'center';
      c.fillText('Cl—Cl 氯气 · 严禁混倒！', cx, y + h - 20);
    }
    else if (art === 'd4_combustion') {
      c.fillStyle = '#1e110c'; c.fillRect(x, y, w, h);
      // O=C=O 超稳双键释放金焰
      const fg = c.createRadialGradient(cx, cy - 16, 12, cx, cy - 16, 130);
      fg.addColorStop(0, 'rgba(245,158,11,0.45)'); fg.addColorStop(1, 'rgba(245,158,11,0)');
      c.fillStyle = fg; c.beginPath(); c.arc(cx, cy - 16, 130, 0, Math.PI * 2); c.fill();
      [-7, 7].forEach(function (dy) {
        c.strokeStyle = '#fde047'; c.lineWidth = 4.5;
        c.beginPath(); c.moveTo(cx - 96, cy - 16 + dy); c.lineTo(cx + 96, cy - 16 + dy); c.stroke();
      });
      [[cx - 96, cy - 16, 26, '#e3674f', 'O'], [cx, cy - 16, 28, '#475569', 'C'], [cx + 96, cy - 16, 26, '#e3674f', 'O']].forEach(function (a) {
        c.fillStyle = a[3]; c.beginPath(); c.arc(a[0], a[1], a[2], 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff'; c.font = '900 17px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(a[4], a[0], a[1]);
      });
      c.textBaseline = 'alphabetic';
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde047'; c.textAlign = 'center';
      c.fillText('ΔH = -802 kJ/mol · 放热沸茶', cx, y + h - 20);
    }
    else if (art === 'd4_haber') {
      c.fillStyle = '#111a26'; c.fillRect(x, y, w, h);
      // 黄铜催化剂圆环 + N≡N 三键被撬开
      c.strokeStyle = '#f59e0b'; c.lineWidth = 3; c.setLineDash([6, 4]);
      c.beginPath(); c.arc(cx, cy - 8, 96, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      [-10, 0, 10].forEach(function (dy) {
        c.strokeStyle = '#60a5fa'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(cx - 56, cy - 8 + dy); c.lineTo(cx + 56, cy - 8 + dy); c.stroke();
      });
      [[cx - 60, cy - 8], [cx + 60, cy - 8]].forEach(function (p) {
        c.fillStyle = '#2563eb'; c.beginPath(); c.arc(p[0], p[1], 28, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff'; c.font = '900 18px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', p[0], p[1]);
      });
      c.textBaseline = 'alphabetic';
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#93c5fd'; c.textAlign = 'center';
      c.fillText('N≡N (945 kJ) → 铁触媒 → 2 NH₃', cx, y + h - 20);
    }
    else {
      // d4_polymer: 聚乙烯锯齿长链薄膜
      c.fillStyle = '#161420'; c.fillRect(x, y, w, h);
      const pts = [[cx - 125, cy + 16], [cx - 75, cy - 22], [cx - 25, cy + 16], [cx + 25, cy - 22], [cx + 75, cy + 16], [cx + 125, cy - 22]];
      c.strokeStyle = '#38bdf8'; c.lineWidth = 6; c.shadowColor = '#38bdf8'; c.shadowBlur = 12;
      c.beginPath(); pts.forEach(function (p, i) { if (i === 0) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); }); c.stroke(); c.shadowBlur = 0;
      pts.forEach(function (p) {
        c.fillStyle = '#475569'; c.strokeStyle = '#f5d07a'; c.lineWidth = 2;
        c.beginPath(); c.arc(p[0], p[1], 16, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#fff'; c.font = '900 12px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('C', p[0], p[1]);
      });
      c.textBaseline = 'alphabetic';
      c.font = '900 15px ui-monospace,monospace'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
      c.fillText('n CH₂=CH₂ → -[CH₂-CH₂]-n', cx, y + h - 20);
    }

    c.restore();
  }

  function renderTarotCanvas(canvas, card) {
    const W = 420, H = 620;
    canvas.width = W; canvas.height = H;
    const c = canvas.getContext('2d');
    const pal = PALETTES[card.gameId] || PALETTES.day01;

    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, pal.bg1);
    bg.addColorStop(0.55, pal.bg2);
    bg.addColorStop(1, '#07090f');
    c.fillStyle = bg;
    rr(c, 0, 0, W, H, 22); c.fill();

    const halo = c.createRadialGradient(W * 0.5, H * 0.38, 16, W * 0.5, H * 0.38, W * 0.62);
    halo.addColorStop(0, pal.glow); halo.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = halo; c.fillRect(0, 0, W, H);

    // 星尘
    c.fillStyle = 'rgba(255, 244, 214, 0.20)';
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 97 + card.stageId * 31) % (W - 36)) + 18;
      const sy = ((i * 157 + card.stageId * 19) % (H - 36)) + 18;
      c.beginPath(); c.arc(sx, sy, (i % 3 === 0) ? 1.5 : 0.9, 0, Math.PI * 2); c.fill();
    }

    // 箔金双层框
    const foil = c.createLinearGradient(0, 0, W, H);
    foil.addColorStop(0, '#fae09e'); foil.addColorStop(0.35, pal.accent);
    foil.addColorStop(0.68, '#f5c768'); foil.addColorStop(1, '#a96e20');
    c.strokeStyle = foil; c.lineWidth = 3.5; rr(c, 12, 12, W - 24, H - 24, 16); c.stroke();
    c.strokeStyle = 'rgba(245, 208, 122, 0.42)'; c.lineWidth = 1.2; rr(c, 20, 20, W - 40, H - 40, 12); c.stroke();

    // 四角星饰
    [[26, 26], [W - 26, 26], [26, H - 26], [W - 26, H - 26]].forEach(function (pt) {
      c.fillStyle = '#f5d07a';
      c.beginPath();
      c.moveTo(pt[0], pt[1] - 6); c.lineTo(pt[0] + 6, pt[1]);
      c.lineTo(pt[0], pt[1] + 6); c.lineTo(pt[0] - 6, pt[1]);
      c.closePath(); c.fill();
    });

    // 顶部编号
    c.fillStyle = '#f5d07a';
    c.font = '800 14px ui-monospace,monospace';
    c.textAlign = 'center';
    c.fillText('✦  ' + card.no + ' · ' + pal.tag + '  ✦', W / 2, 48);

    // 70% 主画框
    const artX = 30, artY = 66, artW = W - 60, artH = 384;
    c.save();
    rr(c, artX, artY, artW, artH, 14);
    c.fillStyle = 'rgba(5, 8, 14, 0.62)'; c.fill();
    c.strokeStyle = 'rgba(245, 208, 122, 0.35)'; c.lineWidth = 1.5; c.stroke();
    c.clip();
    drawCardArt(c, card.art, artX, artY, artW, artH);
    c.restore();

    // 底部烫金 4 字牌名 + ≤10 字金句 + 印章
    c.strokeStyle = 'rgba(245, 208, 122, 0.42)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(54, 468); c.lineTo(W - 54, 468); c.stroke();

    c.fillStyle = '#fff7e4';
    c.font = '900 34px "Songti SC","STSong","SimSun",Georgia,serif';
    c.textAlign = 'center';
    c.fillText(card.title, W / 2, 514);

    c.fillStyle = pal.accent;
    c.font = '800 16.5px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText(card.maxim, W / 2, 550);

    c.fillStyle = 'rgba(245, 208, 122, 0.72)';
    c.font = '700 12px "PingFang SC",sans-serif';
    c.fillText('—  ' + card.seal + '  —', W / 2, 584);
  }

  // ================= 样式注入（独立命名空间 .ft-*，零污染） =================
  function ensureStyles() {
    if (document.getElementById('ft-tarot-styles')) return;
    const st = document.createElement('style');
    st.id = 'ft-tarot-styles';
    st.textContent = [
      '.ft-slap-wrap{position:fixed;left:50%;top:36%;transform:translate(-50%,-50%);z-index:9990;pointer-events:none;display:flex;flex-direction:column;align-items:center;}',
      '.ft-slap{padding:11px 24px;border-radius:12px;background:rgba(10,12,18,0.90);border:3px solid #ef4444;color:#fecaca;font-family:"PingFang SC","Microsoft YaHei",sans-serif;font-size:20px;font-weight:900;letter-spacing:1.2px;box-shadow:0 16px 40px rgba(0,0,0,0.55);transform:rotate(-5deg) scale(1.25);opacity:0;transition:transform 0.22s cubic-bezier(.2,1.2,.4,1),opacity 0.22s ease;white-space:nowrap;}',
      '.ft-slap.show{transform:rotate(-4deg) scale(1);opacity:1;}',
      '.ft-slap.warn{border-color:#f59e0b;color:#fde68a;}',
      '.ft-slap.good{border-color:#10b981;color:#a7f3d0;}',
      '.ft-slap.gold{border-color:#f5c451;color:#fef08a;}',
      '@media(max-width:640px){.ft-slap{font-size:16px;padding:9px 18px;}}',

      '.ft-backdrop{position:fixed;inset:0;z-index:9980;background:rgba(6,9,15,0.82);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:14px;animation:ftFadeIn 0.22s ease;}',
      '@keyframes ftFadeIn{from{opacity:0}to{opacity:1}}',
      '.ft-drop-panel{position:relative;width:min(94vw,400px);display:flex;flex-direction:column;align-items:center;gap:12px;font-family:"PingFang SC","Microsoft YaHei",sans-serif;}',
      '.ft-drop-kicker{font-size:12px;font-weight:900;letter-spacing:1.4px;color:#fde68a;background:rgba(245,196,81,0.14);border:1px solid rgba(245,196,81,0.5);padding:5px 14px;border-radius:999px;}',
      '.ft-drop-sub{font-size:12.5px;color:#cbd5e1;text-align:center;line-height:1.4;}',

      '.ft-slot{position:relative;width:min(76vw,296px);aspect-ratio:420/620;perspective:1200px;cursor:pointer;user-select:none;}',
      '.ft-inner{position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform 0.62s cubic-bezier(0.22,0.88,0.32,1);}',
      '.ft-slot.flipped .ft-inner{transform:rotateY(180deg);}',
      '.ft-face{position:absolute;inset:0;border-radius:18px;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 22px 54px rgba(0,0,0,0.72);}',
      '.ft-front{background:#0c111a;transition:transform 0.14s ease-out;}',
      '.ft-front canvas{width:100%;height:100%;display:block;}',
      '.ft-sheen{position:absolute;inset:0;pointer-events:none;background:linear-gradient(118deg,rgba(255,255,255,0) 22%,rgba(255,240,195,0.16) 44%,rgba(255,255,255,0.32) 50%,rgba(125,211,252,0.14) 56%,rgba(255,255,255,0) 76%);mix-blend-mode:screen;opacity:0.46;transition:opacity 0.2s;}',
      '.ft-slot:hover .ft-sheen{opacity:0.86;}',

      '.ft-back{transform:rotateY(180deg);background:radial-gradient(circle at 50% 28%,#1c2436 0%,#0b0f18 100%);border:2px solid rgba(245,208,122,0.65);padding:22px 18px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;color:#f5f2ea;}',
      '.ft-back-code{font-family:ui-monospace,monospace;font-size:12px;font-weight:800;letter-spacing:2px;color:#f5d07a;}',
      '.ft-back-seal{width:52px;height:52px;border-radius:50%;border:1.5px solid #f5d07a;display:grid;place-items:center;font-family:"Songti SC","STSong",Georgia,serif;font-size:22px;font-weight:900;color:#f5d07a;background:rgba(245,208,122,0.08);margin:0 auto;}',
      '.ft-back-title{font-family:"Songti SC","STSong",Georgia,serif;font-size:22px;font-weight:900;letter-spacing:3px;color:#fff7e4;margin-top:10px;}',
      '.ft-back-tip{font-size:13.5px;line-height:1.68;color:#dbe3f0;margin-top:10px;}',
      '.ft-dl-btn{width:100%;padding:10px 12px;border-radius:11px;border:none;background:linear-gradient(135deg,#f5d07a,#d07e24);color:#160e04;font-size:13px;font-weight:900;cursor:pointer;}',
      '.ft-dl-btn:hover{filter:brightness(1.08);}',
      '.ft-flip-note{font-size:11.5px;color:#94a3b8;}',

      '.ft-drop-actions{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;width:100%;}',
      '.ft-btn-main{padding:10px 20px;border-radius:12px;border:none;background:linear-gradient(135deg,#fde047,#f59e0b);color:#161006;font-size:13.5px;font-weight:900;cursor:pointer;box-shadow:0 8px 22px rgba(245,158,11,0.34);}',
      '.ft-btn-sub{padding:10px 15px;border-radius:12px;border:1px solid rgba(255,255,255,0.22);background:rgba(255,255,255,0.08);color:#f1f5f9;font-size:13px;font-weight:800;cursor:pointer;}',
      '.ft-btn-sub:hover,.ft-btn-main:hover{filter:brightness(1.07);}',

      /* 大厅总牌库弹窗 */
      '.ft-deck-modal{width:min(96vw,1060px);max-height:90dvh;background:#0b1019;border:1.5px solid rgba(245,196,81,0.44);border-radius:22px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 28px 72px rgba(0,0,0,0.75);font-family:"PingFang SC","Microsoft YaHei",sans-serif;color:#f7f8fc;}',
      '.ft-deck-head{padding:16px 20px;border-bottom:1px solid rgba(255,255,255,0.10);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:linear-gradient(180deg,#131a29,#0b1019);}',
      '.ft-deck-head h2{font-family:"Songti SC","STSong",Georgia,serif;font-size:20px;font-weight:900;letter-spacing:1.6px;color:#fff7e4;margin:0;}',
      '.ft-deck-tabs{display:flex;gap:6px;flex-wrap:wrap;}',
      '.ft-tab{padding:6px 13px;border-radius:999px;border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.05);color:#9aa5ba;font-size:12px;font-weight:800;cursor:pointer;}',
      '.ft-tab.active{background:rgba(245,196,81,0.18);border-color:#f5c451;color:#fde68a;}',
      '.ft-close{width:34px;height:34px;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.08);color:#fff;font-size:15px;font-weight:900;cursor:pointer;}',
      '.ft-deck-grid{padding:18px 20px 24px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:18px;}',
      '.ft-deck-grid .ft-slot{width:100%;}',
      '.ft-locked{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:18px;text-align:center;background:radial-gradient(circle at 50% 35%,#151c2c 0%,#090d16 100%);border:1.5px dashed rgba(245,196,81,0.32);border-radius:18px;aspect-ratio:420/620;cursor:pointer;color:#9aa5ba;transition:border-color 0.16s,transform 0.16s;}',
      '.ft-locked:hover{border-color:#f5c451;transform:translateY(-3px);color:#fde68a;}',
      '.ft-locked-no{font-family:ui-monospace,monospace;font-size:12px;font-weight:800;color:rgba(245,196,81,0.68);}',
      '.ft-locked-orb{width:54px;height:54px;border-radius:50%;border:1.5px solid rgba(245,196,81,0.38);display:grid;place-items:center;font-family:"Songti SC","STSong",Georgia,serif;font-size:22px;color:rgba(245,196,81,0.72);background:rgba(245,196,81,0.05);}',
      '.ft-locked-name{font-size:13px;font-weight:800;color:#cbd5e1;}',
      '.ft-locked-go{font-size:11.5px;color:#f5c451;font-weight:800;}',
      '@media(max-width:640px){.ft-deck-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:14px;}.ft-slot{width:min(74vw,264px);}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  // ================= 创建单张可翻面可存图的 2:3 箔金塔罗牌 DOM =================
  function createTarotSlot(card, opts) {
    const pal = PALETTES[card.gameId] || PALETTES.day01;
    const slot = document.createElement('div');
    slot.className = 'ft-slot';

    const inner = document.createElement('div');
    inner.className = 'ft-inner';

    const front = document.createElement('div');
    front.className = 'ft-face ft-front';
    const cv = document.createElement('canvas');
    renderTarotCanvas(cv, card);
    const sheen = document.createElement('div');
    sheen.className = 'ft-sheen';
    front.appendChild(cv);
    front.appendChild(sheen);

    const back = document.createElement('div');
    back.className = 'ft-face ft-back';
    back.innerHTML =
      '<div class="ft-back-code">✦ ' + card.no + ' · ' + pal.tag + ' ✦</div>' +
      '<div>' +
        '<div class="ft-back-seal">' + pal.sealChar + '</div>' +
        '<div class="ft-back-title">' + card.title + '</div>' +
        '<p class="ft-back-tip">' + card.lifeTip + '</p>' +
      '</div>' +
      '<div style="width:100%;display:flex;flex-direction:column;gap:6px;">' +
        '<button type="button" class="ft-dl-btn">保存高清箔金牌 PNG</button>' +
        '<span class="ft-flip-note">点击卡片翻回正面</span>' +
      '</div>';

    back.querySelector('.ft-dl-btn').addEventListener('click', function (ev) {
      ev.stopPropagation();
      const a = document.createElement('a');
      a.download = 'qwu_foil_' + card.id + '.png';
      a.href = cv.toDataURL('image/png');
      a.click();
    });

    inner.appendChild(front);
    inner.appendChild(back);
    slot.appendChild(inner);

    slot.addEventListener('mousemove', function (e) {
      if (slot.classList.contains('flipped')) return;
      const r = slot.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      front.style.transform = 'rotateY(' + (px * 13).toFixed(1) + 'deg) rotateX(' + (-py * 13).toFixed(1) + 'deg)';
    });
    slot.addEventListener('mouseleave', function () { front.style.transform = ''; });
    slot.addEventListener('click', function (e) {
      if (e.target.closest('.ft-dl-btn')) return;
      slot.classList.toggle('flipped');
      if (opts && opts.onFlip) opts.onFlip(slot.classList.contains('flipped'));
    });

    return slot;
  }

  // ================= 局内 1 秒极简打脸印章 =================
  let slapTimer = null;
  function showSlap(text, tone) {
    ensureStyles();
    let wrap = document.getElementById('ft-slap-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'ft-slap-wrap';
      wrap.className = 'ft-slap-wrap';
      document.body.appendChild(wrap);
    }
    wrap.innerHTML = '';
    const el = document.createElement('div');
    el.className = 'ft-slap ' + (tone || 'danger');
    el.textContent = text;
    wrap.appendChild(el);
    void el.offsetWidth;
    el.classList.add('show');
    if (slapTimer) clearTimeout(slapTimer);
    slapTimer = setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { if (wrap.contains(el)) wrap.removeChild(el); }, 240);
    }, 2000);
  }

  // ================= 局内过关掉落 2:3 箔金绝活牌 =================
  function hideWinDrop() {
    const old = document.getElementById('ft-win-backdrop');
    if (old) old.remove();
  }

  function showWinDrop(opts) {
    ensureStyles();
    hideWinDrop();
    const card = CARD_BY_KEY[opts.gameId + '_' + opts.stageId];
    if (!card) return;
    const stats = getStats();

    const bd = document.createElement('div');
    bd.id = 'ft-win-backdrop';
    bd.className = 'ft-backdrop';

    const panel = document.createElement('div');
    panel.className = 'ft-drop-panel';

    const kicker = document.createElement('div');
    kicker.className = 'ft-drop-kicker';
    kicker.textContent = '✦ 解锁奇物箔金牌 · 已收藏 ' + stats.unlocked + ' / ' + stats.total;
    panel.appendChild(kicker);

    if (opts.subtitle) {
      const sub = document.createElement('div');
      sub.className = 'ft-drop-sub';
      sub.textContent = opts.subtitle;
      panel.appendChild(sub);
    }

    const slot = createTarotSlot(card);
    panel.appendChild(slot);

    const hint = document.createElement('div');
    hint.className = 'ft-flip-note';
    hint.textContent = '点击牌面翻背看 1 句生活妙用与存图';
    panel.appendChild(hint);

    const acts = document.createElement('div');
    acts.className = 'ft-drop-actions';

    const bClose = document.createElement('button');
    bClose.type = 'button'; bClose.className = 'ft-btn-sub'; bClose.textContent = '收起赏景';
    bClose.onclick = function () { hideWinDrop(); if (opts.onClose) opts.onClose(); };
    acts.appendChild(bClose);

    if (opts.onReplay) {
      const bRep = document.createElement('button');
      bRep.type = 'button'; bRep.className = 'ft-btn-sub'; bRep.textContent = opts.replayLabel || '再玩一次';
      bRep.onclick = function () { hideWinDrop(); opts.onReplay(); };
      acts.appendChild(bRep);
    }

    if (!opts.isLast && opts.onNext) {
      const bNext = document.createElement('button');
      bNext.type = 'button'; bNext.className = 'ft-btn-main'; bNext.textContent = opts.nextLabel || '下一关 →';
      bNext.onclick = function () { hideWinDrop(); opts.onNext(); };
      acts.appendChild(bNext);
    } else if (opts.onPortal) {
      const bPor = document.createElement('button');
      bPor.type = 'button'; bPor.className = 'ft-btn-main'; bPor.textContent = opts.portalLabel || '全关收官 · 回展馆 →';
      bPor.onclick = function () { hideWinDrop(); opts.onPortal(); };
      acts.appendChild(bPor);
    }

    panel.appendChild(acts);
    bd.appendChild(panel);
    bd.addEventListener('click', function (ev) {
      if (ev.target === bd) { hideWinDrop(); if (opts.onClose) opts.onClose(); }
    });
    document.body.appendChild(bd);
  }

  // ================= 大厅全站 21 张箔金塔罗牌库弹窗 =================
  function openDeckModal(opts) {
    ensureStyles();
    const prev = document.getElementById('ft-deck-backdrop');
    if (prev) prev.remove();

    const stats = getStats();
    let filter = (opts && opts.filter) || 'all';

    const bd = document.createElement('div');
    bd.id = 'ft-deck-backdrop';
    bd.className = 'ft-backdrop';

    const modal = document.createElement('div');
    modal.className = 'ft-deck-modal';

    const head = document.createElement('div');
    head.className = 'ft-deck-head';
    head.innerHTML =
      '<div><h2>✦ 奇物箔金牌库 · ' + stats.unlocked + ' / ' + stats.total + '</h2></div>' +
      '<div class="ft-deck-tabs">' +
        '<button type="button" class="ft-tab" data-f="all">全部 (' + stats.unlocked + '/' + stats.total + ')</button>' +
        '<button type="button" class="ft-tab" data-f="day01">妙手奇物局 (' + stats.byGame.day01 + '/8)</button>' +
        '<button type="button" class="ft-tab" data-f="day02">巷口焕新铺 (' + stats.byGame.day02 + '/7)</button>' +
        '<button type="button" class="ft-tab" data-f="day03">虹桥无钉 (' + stats.byGame.day03 + '/6)</button>' +
        '<button type="button" class="ft-tab" data-f="day04">断键重连 (' + (stats.byGame.day04 || 0) + '/6)</button>' +
      '</div>' +
      '<button type="button" class="ft-close" aria-label="关闭">✕</button>';

    const grid = document.createElement('div');
    grid.className = 'ft-deck-grid';

    function renderGrid() {
      head.querySelectorAll('.ft-tab').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-f') === filter);
      });
      grid.innerHTML = '';
      const list = CARDS.filter(function (c) { return filter === 'all' || c.gameId === filter; });
      list.forEach(function (card) {
        if (stats.set.has(card.id) || (opts && opts.previewAll)) {
          grid.appendChild(createTarotSlot(card));
        } else {
          const gm = GAME_META[card.gameId];
          const pal = PALETTES[card.gameId];
          const lk = document.createElement('div');
          lk.className = 'ft-locked';
          lk.innerHTML =
            '<span class="ft-locked-no">' + card.no + ' · ' + gm.day + '</span>' +
            '<div class="ft-locked-orb">' + pal.sealChar + '</div>' +
            '<div class="ft-locked-name">' + gm.name + ' · 第 ' + card.stageId + ' 关</div>' +
            '<span class="ft-locked-go">通关即可解锁 ▶</span>';
          lk.onclick = function () {
            if (gm && gm.playUrl) {
              const sep = card.gameId === 'day02' ? '?stage=' : '#stage=';
              window.location.href = encodeURI(gm.playUrl) + sep + card.stageId;
            }
          };
          grid.appendChild(lk);
        }
      });
    }

    head.querySelectorAll('.ft-tab').forEach(function (b) {
      b.onclick = function () { filter = b.getAttribute('data-f'); renderGrid(); };
    });
    head.querySelector('.ft-close').onclick = function () { bd.remove(); };
    bd.addEventListener('click', function (ev) { if (ev.target === bd) bd.remove(); });

    modal.appendChild(head);
    modal.appendChild(grid);
    bd.appendChild(modal);
    document.body.appendChild(bd);
    renderGrid();
  }

  root.FoilTarot = {
    CARDS: CARDS,
    getCard: function (gameId, stageId) { return CARD_BY_KEY[gameId + '_' + stageId] || null; },
    readUnlockedSet: readUnlockedSet,
    getStats: getStats,
    renderTarotCanvas: renderTarotCanvas,
    showSlap: showSlap,
    showWinDrop: showWinDrop,
    hideWinDrop: hideWinDrop,
    openDeckModal: openDeckModal
  };
})(typeof window !== 'undefined' ? window : global);
