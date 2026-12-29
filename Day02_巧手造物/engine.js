/**
 * 《巷口焕新铺》— 纯确定性核心玩法与严谨生活化学判定引擎（零依赖，浏览器与 Node 共用）
 * 彻底告别化学实验室！7 位街坊/奸商上门委托翻新旧物，统一手势：
 *   选超市日用品 -> 手指直接在 3D 老物件上擦拭/浸泡/吸磁 -> 看脏垢层实时剥落、身价暴涨成交或拍桌打假！
 */
(function (root) {
  'use strict';

  const TOOLS = {
    vinegar:          { id: 'vinegar',          name: '白醋',       tag: '酸溶水垢',   color: '#e8d8b0', tip: '厨房食用白醋（pH≈2.5）' },
    soap:             { id: 'soap',             name: '温和洗洁精', tag: '温和去油',   color: '#7ed6b0', tip: '中性表面活性剂，不伤铝与娇嫩表面' },
    degreaser:        { id: 'degreaser',        name: '强力重油污净', tag: '含强碱NaOH', color: '#f59e0b', tip: '强碱性厨房除油王（严禁碰铝！）' },
    cooking_oil:      { id: 'cooking_oil',      name: '食用油',     tag: '涂油封釉',   color: '#e5a93c', tip: '在净铁表面涂薄油隔绝空气防返锈' },
    vinegar_salt:     { id: 'vinegar_salt',     name: '白醋+食盐',  tag: '剥离铜绿',   color: '#d4c8a2', tip: '酸与氯离子协同溶解碱式碳酸铜绿锈' },
    vinegar_soda_mix: { id: 'vinegar_soda_mix', name: '醋混小苏打', tag: '网红偏方?',  color: '#f8fafc', tip: '短视频爆火的“双倍去污神招”？' },
    steel_wool:       { id: 'steel_wool',       name: '钢丝球',     tag: '暴力硬搓',   color: '#94a3b8', tip: '硬质金属丝，专治顽固但极易刮花软金属' },
    hot_water:        { id: 'hot_water',        name: '一盆热水',   tag: '清水浸泡',   color: '#bae6fd', tip: '滚烫白开水（无锡纸/无电解质）' },
    foil_bath:        { id: 'foil_bath',        name: '锡纸热盐盆', tag: '原电池洗银', color: '#cbd5e1', tip: '厨房铝箔纸 + 热水 + 盐/小苏打（无损还原黑银）' },
    magnet:           { id: 'magnet',           name: '强力磁铁',   tag: '鉴铁探芯',   color: '#ef4444', tip: '真金、纯铜、纯铝均不被磁铁吸引' }
  };

  const LEVELS = [
    {
      id: 1,
      key: 'kettle',
      customer: '茶馆王大爷',
      itemName: '十年老水垢紫铜壶',
      trophyName: '镜面紫铜茶壶',
      quote: '“小老板帮帮忙！这把老紫铜壶结满灰白厚水垢，我拿洗洁精死搓半小时纹丝不动，能救活不？”',
      basePrice: 40,
      targetPrice: 1680,
      tools: ['soap', 'vinegar_soda_mix', 'vinegar', 'steel_wool'],
      defaultTool: 'soap',
      grimeType: 'limescale', // chalky white CaCO3
      mode: 'scrub',
      needsOilSeal: false,
      isScam: false,
      hint: '水垢主要是碳酸钙，选【白醋】后直接在 3D 茶壶上划动擦拭（拖空白处可 360° 旋转检查背面）！',
      receiptRule: '白醋里的醋酸能把不溶于水的碳酸钙水垢（CaCO₃）分解成可溶盐和二氧化碳气泡，轻轻一擦就露紫铜本色！',
      receiptTip: '家里烧水壶结厚垢不用买昂贵除垢剂，倒半碗白醋加水泡一泡立马亮如新。'
    },
    {
      id: 2,
      key: 'wok',
      customer: '面馆张大厨',
      itemName: '焦油黑垢老铁锅',
      trophyName: '油亮防锈老铁锅',
      quote: '“后厨这口传家铁锅糊满十年黑油垢，洗完我还怕明早又生锈！你给洗透再上层护锅油呗！”',
      basePrice: 30,
      targetPrice: 980,
      tools: ['vinegar', 'soap', 'degreaser', 'cooking_oil'],
      defaultTool: 'vinegar',
      grimeType: 'grease',
      mode: 'scrub_then_oil',
      needsOilSeal: true,
      isScam: false,
      hint: '油垢不怕酸！先选【强力重油污净】或【温和洗洁精】把锅面黑油搓干净，再选【食用油】均匀涂一层防锈封釉！',
      receiptRule: '强碱与表面活性剂能把顽固油脂乳化/皂化分解，而洗净的纯铁暴露在潮湿空气中极易氧化返锈，抹一层薄食用油正好隔绝水与氧气！',
      receiptTip: '刚开锅或洗净的铸铁锅，烘干后薄刷一层食用油就能长久黑亮不生锈。'
    },
    {
      id: 3,
      key: 'mirror',
      customer: '胡同李奶奶',
      itemName: '绿锈祖传青铜镜',
      trophyName: '鎏金雕花青铜镜',
      quote: '“箱底翻出个老祖宗留下的青铜圆镜，满身绿锈照不出人影啦！听说网上教白醋混小苏打特好用，真的假的？”',
      basePrice: 80,
      targetPrice: 4200,
      tools: ['vinegar_soda_mix', 'soap', 'vinegar_salt', 'steel_wool'],
      defaultTool: 'vinegar_soda_mix',
      grimeType: 'verdigris',
      mode: 'scrub',
      needsOilSeal: false,
      isScam: false,
      hint: '千万别信【醋混小苏打】——酸碱混合会互相中和失效！选【白醋+食盐】在 3D 铜镜正反面擦拭，绿锈立刻脱落！',
      receiptRule: '铜绿是碱式碳酸铜，白醋中的酸与食盐里的氯离子协同络合能快速剥离铜绿；而把白醋和小苏打混一起只会酸碱中和变成无效盐水，冒大泡全是演戏！',
      receiptTip: '全网爆火的“白醋+小苏打混用万能清洁法”是经典化学伪科普，酸和碱要分开对症用才有效！'
    },
    {
      id: 4,
      key: 'bangle',
      customer: '绣娘小芳',
      itemName: '发黑祖传雕花银镯',
      trophyName: '雪亮雕花纯银镯',
      quote: '“奶奶留的雕花银手镯放太久发黑得像铁圈！雕花可娇贵了，千万别拿硬刷子给我刮花了呀！”',
      basePrice: 120,
      targetPrice: 3600,
      tools: ['hot_water', 'soap', 'steel_wool', 'foil_bath'],
      defaultTool: 'hot_water',
      grimeType: 'tarnish',
      mode: 'bath',
      needsOilSeal: false,
      isScam: false,
      hint: '千万别用钢丝球硬搓（会刮花扣钱）！选【锡纸热盐盆】点一下银镯放进盆里，铝箔纸与热盐水构成原电池，3 秒无损还原本色！',
      receiptRule: '银饰发黑是表面生成了硫化银（Ag₂S）。把银镯紧贴铝箔纸放进热盐/小苏打水中，更活泼的铝会充当负极把电子送给硫化银，把黑垢无损还原成雪亮纯银！',
      receiptTip: '家里发黑的银项链、银戒指，碗底铺张厨房锡纸加一勺盐和开水泡 3 分钟就能无损回春，一克银都不损耗！'
    },
    {
      id: 5,
      key: 'camera',
      customer: '老摄影师周叔',
      itemName: '复古铝壳双反相机',
      trophyName: '银光复古铝壳相机',
      quote: '“这台老铝合金胶片机外壳沾满陈年油灰，刚才看你用那瓶强力重油污净洗铁锅贼快，能给我喷两下不？”',
      basePrice: 200,
      targetPrice: 5800,
      tools: ['vinegar', 'degreaser', 'soap', 'steel_wool'],
      defaultTool: 'vinegar',
      grimeType: 'grease',
      mode: 'scrub',
      needsOilSeal: false,
      isScam: false,
      hint: '【高能防坑】绝对不能用强力重油污净（含强碱 NaOH，会把铝合金直接腐蚀发黑起麻点）！选【温和洗洁精】轻柔擦净机身！',
      receiptRule: '铝是典型的两性金属，表面虽然有氧化铝保护膜，但一遇到强碱（氢氧化钠 NaOH）就会剧烈反应生成偏铝酸钠并放出氢气，瞬间把光亮铝壳啃出黑斑麻坑！',
      receiptTip: '血泪厨房防坑：油烟机铝滤网、铝合金锅具和金属机身千万别喷强碱型重油污净，必须用中性洗洁精！'
    },
    {
      id: 6,
      key: 'buddha',
      customer: '神秘钱老板',
      itemName: '“传世纯金宝瓶”',
      trophyName: '识破高仿铁芯骗局',
      quote: '“小兄弟发财机会来了！刚出土的传世纯金宝瓶，表面只是沾了泥巴，算你友情价 5 万块，敢收不？”',
      basePrice: 50000,
      targetPrice: 6600,
      tools: ['soap', 'steel_wool', 'vinegar_salt', 'magnet'],
      defaultTool: 'soap',
      grimeType: 'scam_mud',
      mode: 'scam',
      needsOilSeal: false,
      isScam: true,
      hint: '先用【温和洗洁精】擦掉表层泥巴露馅（居然有绿锈！），再用【白醋+食盐】擦掉铜绿露红铜底，最后点【强力磁铁】吸瓶身——发现实锤立刻【拍桌打假】！',
      receiptRule: '真金化学性质极其稳定，绝不会生绿锈，也绝不会被磁铁吸住！骗子用废铁铸芯、外层镀铜涂泥做旧，一擦铜绿+一贴磁铁立刻原形毕露！',
      receiptTip: '民间鉴宝三道铁律：真金不生铜绿、不被磁铁吸、密度极高（19.3 g/cm³，远沉于铁和铜）。'
    },
    {
      id: 7,
      key: 'musicbox',
      customer: '藏家林先生',
      itemName: '三材古董八音盒',
      trophyName: '华彩传世八音盒',
      quote: '“这件镇馆八音盒最棘手——顶盖是生了绿锈的青铜、雕环是发黑纯银、底座是沾油的精铸铝，全靠你分区妙手回春！”',
      basePrice: 500,
      targetPrice: 18800,
      tools: ['soap', 'degreaser', 'vinegar_salt', 'foil_bath'],
      defaultTool: 'soap',
      grimeType: 'composite',
      mode: 'composite',
      needsOilSeal: false,
      isScam: false,
      hint: '分区对症下药：① 【白醋+食盐】擦青铜顶盖；② 【锡纸热盐盆】点银雕花环无损还原；③ 【温和洗洁精】擦铝合金底座（千万别拿重油污净碰铝座）！',
      receiptRule: '不同金属脾气天差地别：铜绿靠酸盐溶解、银黑靠铝箔原电池无损还原、铝件怕强碱只能用中性表面活性剂温和去油——因材施治才是真功夫！',
      receiptTip: '恭喜毕业！你已经掌握了居家清洁、金属防腐、厨房避坑与古玩防骗的全套硬核生活化学！'
    }
  ];

  function createStageState(stageId) {
    const lvl = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, stageId - 1))];
    return {
      stageId: lvl.id,
      key: lvl.key,
      activeTool: lvl.defaultTool || lvl.tools[0],
      cleanPct: 0,           // 0..100 overall clean progress
      oilPct: 0,             // 0..100 oil seal progress (Level 2)
      damagePct: 0,          // 0..100 scratches or alkali corrosion
      bathDone: false,       // Level 4 & Level 7 silver galvanic bath completed
      // Level 6 Scam clues
      mudCleaned: false,
      patinaExposed: false,
      magnetSnapped: false,
      scamExposed: false,
      scamFailed: false,
      // Level 7 Composite zone progress
      zones: { copper: 0, silver: 0, aluminum: 0 },
      mythTriggered: false,
      ruined: false,
      solved: false,
      stars: 3,
      currentValue: lvl.basePrice,
      feedback: lvl.quote,
      mood: 'info'
    };
  }

  function calcStars(s) {
    if (s.ruined || s.scamFailed) return 0;
    if (s.damagePct >= 20) return 1;
    if (s.damagePct >= 6 || s.mythTriggered) return 2;
    return 3;
  }

  function recomputeValue(s, lvl) {
    if (lvl.isScam) {
      s.currentValue = s.scamExposed ? lvl.targetPrice : (s.scamFailed ? -50000 : lvl.basePrice);
      return;
    }
    const progress = lvl.needsOilSeal
      ? (s.cleanPct * 0.72 + s.oilPct * 0.28) / 100
      : (s.cleanPct / 100);
    const raw = lvl.basePrice + (lvl.targetPrice - lvl.basePrice) * Math.max(0, Math.min(1, progress));
    const dmgPenalty = Math.max(0.12, 1 - s.damagePct * 0.016);
    s.currentValue = Math.round(raw * dmgPenalty);
    s.stars = calcStars(s);
  }

  /**
   * Pure interaction evaluator:
   * - action = 'select_tool', payload = toolId
   * - action = 'interact', payload = { amount: 0..100 (or delta), zone: 'main'|'copper'|'silver'|'aluminum' }
   * - action = 'sell' (try to hand over item or trigger deal)
   * - action = 'expose_scam' (Level 6 slam desk!)
   */
  function applyAction(st, action, payload) {
    const s = JSON.parse(JSON.stringify(st));
    const lvl = LEVELS[s.stageId - 1];
    const events = [];

    if (action === 'select_tool') {
      if (TOOLS[payload]) {
        s.activeTool = payload;
        s.feedback = '已拿起【' + TOOLS[payload].name + '】— ' + TOOLS[payload].tip;
        s.mood = 'info';
        events.push('pick');
      }
      return { state: s, events: events };
    }

    if (action === 'expose_scam' && lvl.isScam) {
      if (s.magnetSnapped || (s.mudCleaned && s.patinaExposed)) {
        s.scamExposed = true;
        s.solved = true;
        s.stars = s.magnetSnapped && s.patinaExposed ? 3 : 2;
        recomputeValue(s, lvl);
        s.feedback = '啪！铁证如山！钱老板脸色煞白落荒而逃，街坊鼓掌叫好，反诈赏金 ¥6,600 到账！';
        s.mood = 'win';
        events.push('slam', 'win');
      } else {
        s.feedback = '还缺铁证！先洗掉泥巴看看有没有铜绿露底，再用【强力磁铁】吸一下测铁芯！';
        s.mood = 'warn';
        events.push('bump');
      }
      return { state: s, events: events };
    }

    if (action === 'sell') {
      if (lvl.isScam) {
        s.scamFailed = true;
        s.ruined = true;
        recomputeValue(s, lvl);
        s.feedback = '血亏 ¥50,000！回家一擦全是废铁镀铜，钱老板早跑没影啦！点右上角重来，拆穿他！';
        s.mood = 'danger';
        events.push('alarm');
        return { state: s, events: events };
      }
      if (s.ruined) {
        s.feedback = '宝贝已经被弄坏了，客人拒收！点右上角【重做】再来一次吧。';
        s.mood = 'danger';
        events.push('bump');
        return { state: s, events: events };
      }
      if (lvl.needsOilSeal && s.cleanPct >= 88 && s.oilPct < 80) {
        s.feedback = '锅洗干净了，但张大厨提醒：纯铁裸露明天就生锈！再选【食用油】涂一层护锅油吧！';
        s.mood = 'warn';
        events.push('bump');
        return { state: s, events: events };
      }
      if (s.cleanPct >= 88) {
        s.solved = true;
        recomputeValue(s, lvl);
        s.feedback = '成交！' + lvl.customer + '乐得合不拢嘴，' + lvl.trophyName + '卖出 ¥' + s.currentValue.toLocaleString() + ' 高价！';
        s.mood = 'win';
        events.push('cash', 'win');
      } else {
        s.feedback = '还有不少脏污死角（当前焕新度 ' + Math.round(s.cleanPct) + '%，需达到 88% 以上），拖空白处转转背面继续擦！';
        s.mood = 'warn';
        events.push('bump');
      }
      return { state: s, events: events };
    }

    if (action === 'interact') {
      const tool = s.activeTool;
      const amt = Math.max(1, Number((payload && payload.amount) || 12));
      const zone = (payload && payload.zone) || 'main';
      const absolutePct = payload && typeof payload.absolutePct === 'number' ? payload.absolutePct : null;

      // ---- Global Viral Myth Buster: Vinegar + Baking Soda Mixed ----
      if (tool === 'vinegar_soda_mix') {
        s.mythTriggered = true;
        s.feedback = '噗嗤白沫漫天——泡沫一消，污垢纹丝不动！酸碱一混早中和成无效盐水演戏呢，别信短视频偏方！';
        s.mood = 'warn';
        events.push('myth_foam');
        recomputeValue(s, lvl);
        return { state: s, events: events };
      }

      // ---- Level 1: Copper Kettle (Limescale CaCO3) ----
      if (lvl.key === 'kettle') {
        if (tool === 'vinegar') {
          s.cleanPct = absolutePct !== null ? Math.max(s.cleanPct, absolutePct) : Math.min(100, s.cleanPct + amt);
          s.feedback = s.cleanPct >= 88
            ? '滋啦冒泡！厚水垢彻底溶净，紫铜壶镜面反光！点【成交收钱】让王大爷惊掉下巴！'
            : '白醋“滋啦”冒泡正在溶解碳酸钙水垢（焕新 ' + Math.round(s.cleanPct) + '%），转一转把壶嘴背面也擦亮！';
          s.mood = 'good';
          events.push('fizz_scrub');
        } else if (tool === 'soap') {
          s.feedback = '洗洁精只在白水垢上打滑！王大爷直乐：“洗洁精专去油，拿碳酸钙水垢没辙呀！”换瓶酸的试试！';
          s.mood = 'warn';
          events.push('squeak');
        } else if (tool === 'steel_wool') {
          s.damagePct = Math.min(100, s.damagePct + 14);
          s.cleanPct = Math.min(100, s.cleanPct + amt * 0.25);
          s.feedback = '刺啦！钢丝球把软紫铜壶身刮出好几道深划痕，身价暴跌！快换【白醋】温和溶垢！';
          s.mood = 'danger';
          events.push('scratch');
        }
      }

      // ---- Level 2: Cast-Iron Wok (Thick Grease + Oil Seal) ----
      else if (lvl.key === 'wok') {
        if (tool === 'degreaser' || tool === 'soap') {
          const speed = tool === 'degreaser' ? 1.25 : 0.95;
          s.cleanPct = absolutePct !== null ? Math.max(s.cleanPct, absolutePct) : Math.min(100, s.cleanPct + amt * speed);
          s.feedback = s.cleanPct >= 88
            ? '厚黑油垢洗得一干二净！趁热换【食用油】给铁锅抹一层护锅油防生锈！'
            : (tool === 'degreaser' ? '强力重油污碱液迅速皂化瓦解黑油垢' : '洗洁精正在乳化黑油垢') + '（' + Math.round(s.cleanPct) + '%）！';
          s.mood = 'good';
          events.push('soap_scrub');
        } else if (tool === 'vinegar') {
          s.feedback = '白醋滑溜溜滚落了！油垢怕碱和表面活性剂，白醋根本化不开黑油！换【重油污净】或【洗洁精】！';
          s.mood = 'warn';
          events.push('squeak');
        } else if (tool === 'cooking_oil') {
          if (s.cleanPct < 80) {
            s.feedback = '黑油垢还没洗干净呢，往脏垢上抹油只会更糊手！先去油再涂护锅油！';
            s.mood = 'warn';
            events.push('bump');
          } else {
            s.oilPct = Math.min(100, s.oilPct + amt * 1.4);
            s.feedback = s.oilPct >= 85
              ? '乌黑油亮！薄油层彻底隔绝空气水分防返锈，点【成交收钱】交货给张大厨！'
              : '正在给净铁锅薄涂护锅油封釉（' + Math.round(s.oilPct) + '%）……';
            s.mood = 'good';
            events.push('oil_gloss');
          }
        }
      }

      // ---- Level 3: Bronze Mirror (Verdigris Patina) ----
      else if (lvl.key === 'mirror') {
        if (tool === 'vinegar_salt') {
          s.cleanPct = absolutePct !== null ? Math.max(s.cleanPct, absolutePct) : Math.min(100, s.cleanPct + amt);
          s.feedback = s.cleanPct >= 88
            ? '耀眼夺目！绿锈尽褪，祖传青铜镜重现鎏金寒光！点【成交收钱】！'
            : '白醋+食盐协同剥离碱式碳酸铜绿锈（' + Math.round(s.cleanPct) + '%），别忘了转到背面擦雕花！';
          s.mood = 'good';
          events.push('fizz_scrub');
        } else if (tool === 'soap') {
          s.feedback = '洗洁精对付不了矿物质铜绿锈层！换成【白醋+食盐】试试！';
          s.mood = 'warn';
          events.push('squeak');
        } else if (tool === 'steel_wool') {
          s.damagePct = Math.min(100, s.damagePct + 16);
          s.feedback = '刺啦！钢丝球把镜面和古代雕花磨毛了！李奶奶急得直跺脚，快换【白醋+食盐】！';
          s.mood = 'danger';
          events.push('scratch');
        }
      }

      // ---- Level 4: Silver Bangle (Galvanic Aluminum Foil + Hot Saltwater Restoration) ----
      else if (lvl.key === 'bangle') {
        if (tool === 'foil_bath') {
          s.bathDone = true;
          s.cleanPct = 100;
          s.feedback = '奇迹还原！铝箔纸与热盐水构成原电池，硫化银黑垢 3 秒无损褪尽，雕花毫发无伤、银光闪耀！点【成交收钱】！';
          s.mood = 'good';
          events.push('galvanic_bath');
        } else if (tool === 'hot_water') {
          s.feedback = '光拿清水泡毫无变化！硫化银不溶于水——必须垫上【厨房锡纸+热盐水】让铝充当负极还原它！';
          s.mood = 'warn';
          events.push('splash');
        } else if (tool === 'steel_wool') {
          s.damagePct = Math.min(100, s.damagePct + 26);
          if (s.damagePct >= 50) s.ruined = true;
          s.feedback = '完蛋！纯银极软，钢丝球一搓雕花全花、直接刮损贬值！快换【锡纸热盐盆】免搓无损还原！';
          s.mood = 'danger';
          events.push('scratch');
        } else if (tool === 'soap') {
          s.feedback = '黑色不是油渍，是银氧化生成的硫化银（Ag₂S），洗洁精洗不掉！试试【锡纸热盐盆】！';
          s.mood = 'warn';
          events.push('squeak');
        }
      }

      // ---- Level 5: Vintage Aluminum Twin-Lens Camera (Amphoteric Aluminum vs Strong NaOH Trap!) ----
      else if (lvl.key === 'camera') {
        if (tool === 'soap') {
          s.cleanPct = absolutePct !== null ? Math.max(s.cleanPct, absolutePct) : Math.min(100, s.cleanPct + amt);
          s.feedback = s.cleanPct >= 88
            ? '银光拉丝宛如新机！周叔激动得连夸你是懂行老师傅，点【成交收钱】！'
            : '温和洗洁精安全乳化机身油灰（' + Math.round(s.cleanPct) + '%），丝毫不伤铝合金氧化膜！';
          s.mood = 'good';
          events.push('soap_scrub');
        } else if (tool === 'degreaser') {
          s.damagePct = Math.min(100, s.damagePct + 48);
          if (s.damagePct >= 48) s.ruined = true;
          s.feedback = '糟糕！！强力重油污净含强碱（NaOH），与两性金属铝剧烈反应放氢气，把复古铝壳瞬间啃出黑麻坑！机身毁了，点右上角【重做】避坑！';
          s.mood = 'danger';
          events.push('corrode');
        } else if (tool === 'steel_wool') {
          s.damagePct = Math.min(100, s.damagePct + 22);
          s.feedback = '钢丝球把相机精致的拉丝铝面板刮花啦！快换【温和洗洁精】！';
          s.mood = 'danger';
          events.push('scratch');
        } else if (tool === 'vinegar') {
          s.feedback = '白醋去不了相机上的油灰，还容易渗进缝隙腐蚀金属！用【温和洗洁精】最安全！';
          s.mood = 'warn';
          events.push('squeak');
        }
      }

      // ---- Level 6: Scam "Pure Gold" Statue (Mud -> Copper Patina -> Magnet Clank -> Expose Scam!) ----
      else if (lvl.key === 'buddha') {
        if (tool === 'soap') {
          s.cleanPct = absolutePct !== null ? Math.max(s.cleanPct, Math.min(55, absolutePct * 0.55)) : Math.min(55, s.cleanPct + amt * 0.7);
          if (s.cleanPct >= 38) s.mudCleaned = true;
          s.feedback = s.mudCleaned
            ? '等等！表层做旧泥洗掉后，缝隙里竟然藏着【绿色铜锈】！纯金怎么会生铜绿？用【白醋+食盐】再擦擦，或者拿【强力磁铁】一吸便知！'
            : '正在洗掉表层故意涂上去的做旧泥巴……好像底下不太对劲！';
          s.mood = 'good';
          events.push('soap_scrub');
        } else if (tool === 'vinegar_salt') {
          s.mudCleaned = true;
          s.patinaExposed = true;
          s.cleanPct = Math.max(s.cleanPct, 82);
          s.feedback = '实锤证据①：绿锈一碰醋盐立刻褪去，露出廉价暗红铜皮！再用【强力磁铁】贴一下查查肚子里装的什么！';
          s.mood = 'good';
          events.push('fizz_scrub');
        } else if (tool === 'magnet') {
          s.magnetSnapped = true;
          s.feedback = '啪嗒！！强力磁铁死死吸在宝瓶身上！实锤证据②：里面根本是废铁铸芯、外层镀铜！立刻点【拍桌打假】拆穿骗子！';
          s.mood = 'good';
          events.push('magnet_clank');
        } else if (tool === 'steel_wool') {
          s.patinaExposed = true;
          s.feedback = '一蹭镀层就掉皮露出铁灰色底胎！赶紧拿【强力磁铁】吸住留铁证，然后【拍桌打假】！';
          s.mood = 'warn';
          events.push('scratch');
        }
      }

      // ---- Level 7: Composite Heirloom Music Box (Copper Dome + Silver Ring + Aluminum Base) ----
      else if (lvl.key === 'musicbox') {
        if (zone === 'copper' || (zone === 'main' && tool === 'vinegar_salt')) {
          if (tool === 'vinegar_salt') {
            s.zones.copper = Math.min(100, s.zones.copper + amt * 1.4);
            s.feedback = s.zones.copper >= 90 ? '青铜顶盖鎏金焕新完成！继续修复银雕环与铝合金底座！' : '白醋+食盐正在剥离青铜顶盖绿锈（' + Math.round(s.zones.copper) + '%）！';
            s.mood = 'good'; events.push('fizz_scrub');
          } else {
            s.feedback = '青铜顶盖满是绿锈，得用【白醋+食盐】对症清理！';
            s.mood = 'warn'; events.push('squeak');
          }
        } else if (zone === 'silver' || (zone === 'main' && tool === 'foil_bath')) {
          if (tool === 'foil_bath') {
            s.zones.silver = 100;
            s.bathDone = true;
            s.feedback = '纯银雕花环在锡纸热盐盆中 3 秒无损还原雪亮！还差其他材质区！';
            s.mood = 'good'; events.push('galvanic_bath');
          } else {
            s.feedback = '中间这圈发黑雕花是娇贵纯银，请选【锡纸热盐盆】无损还原！';
            s.mood = 'warn'; events.push('squeak');
          }
        } else if (zone === 'aluminum' || (zone === 'main' && (tool === 'soap' || tool === 'degreaser'))) {
          if (tool === 'soap') {
            s.zones.aluminum = Math.min(100, s.zones.aluminum + amt * 1.4);
            s.feedback = s.zones.aluminum >= 90 ? '精铸铝合金底座洗得银光温润！' : '温和洗洁精正在安全清洁铝合金底座（' + Math.round(s.zones.aluminum) + '%）！';
            s.mood = 'good'; events.push('soap_scrub');
          } else if (tool === 'degreaser') {
            s.damagePct = Math.min(100, s.damagePct + 45);
            if (s.damagePct >= 45) s.ruined = true;
            s.feedback = '警报！！重油污强碱（NaOH）把八音盒的精铸铝合金底座腐蚀发黑了！点右上角重来，铝件只能用温和洗洁精！';
            s.mood = 'danger'; events.push('corrode');
          } else {
            s.feedback = '底座是沾油的铝合金，用【温和洗洁精】才安全去油！';
            s.mood = 'warn'; events.push('squeak');
          }
        }
        s.cleanPct = Math.round((s.zones.copper + s.zones.silver + s.zones.aluminum) / 3);
        if (s.zones.copper >= 90 && s.zones.silver >= 90 && s.zones.aluminum >= 90 && !s.ruined) {
          s.cleanPct = 100;
          s.feedback = '三材完美分区修复！八音盒齿轮叮咚响起清脆古曲，点【成交收钱】卖出天价！';
          s.mood = 'good';
          events.push('music_chime');
        }
      }

      recomputeValue(s, lvl);
    }

    return { state: s, events: events };
  }

  root.RestoreEngine = {
    TOOLS: TOOLS,
    LEVELS: LEVELS,
    createStageState: createStageState,
    applyAction: applyAction
  };
})(typeof window !== 'undefined' ? window : global);
