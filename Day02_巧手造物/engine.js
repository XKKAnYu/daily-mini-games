/**
 * 《巧手造物》V2 写实 3D 化学造物台 — 纯确定性核心反应引擎（零依赖，浏览器与 Node 共用）
 * 7 关 = 7 件真实可造实物 × 7 条亲手试错就能秒懂的身边化学原理：
 *   1. 变色汽水（花青素酸碱指示 + 柠檬酸/小苏打中和产气 & 限制反应物）
 *   2. 古法香皂（油脂 + 碱液温热皂化 + 乳化去油）
 *   3. 封窑炼炭（氧气量决定产物：足氧成灰 / 半氧产 CO / 绝氧干馏成炭）
 *   4. 培育蓝晶（热饱和溶解度 + 急冷碎渣 vs 慢冷单晶重结晶）
 *   5. 焰色烟花（Na/Cu/Sr/K 金属焰色反应试烧 + 三色装填发射）
 *   6. 柠檬点灯（原电池：两种不同金属活动性差 + 柠檬酸电解质 + 串联升压）
 *   7. 铁钉镀铜（稀醋酸除锈 + 铁铜置换反应 Fe + CuSO4 -> FeSO4 + Cu）
 */
(function (root) {
  'use strict';

  const FLAME_SALTS = {
    Na: { id: 'Na', formula: 'NaCl',  name: '氯化钠', metal: '钠', colorName: '金黄色', hex: 0xffbe24, css: '#ffbe24' },
    Cu: { id: 'Cu', formula: 'CuCl₂', name: '氯化铜', metal: '铜', colorName: '翠绿色', hex: 0x1ee882, css: '#1ee882' },
    Sr: { id: 'Sr', formula: 'SrCl₂', name: '氯化锶', metal: '锶', colorName: '猩红色', hex: 0xff2f4a, css: '#ff2f4a' },
    K:  { id: 'K',  formula: 'KCl',   name: '氯化钾', metal: '钾', colorName: '淡紫色', hex: 0xc57bff, css: '#c57bff' }
  };

  const ELECTRODES = {
    Cu:      { id: 'Cu',      name: '红铜片', symbol: 'Cu', potential:  0.34, conductive: true,  hex: 0xd97342 },
    Fe:      { id: 'Fe',      name: '纯铁片', symbol: 'Fe', potential: -0.44, conductive: true,  hex: 0x9aa3ad },
    Zn:      { id: 'Zn',      name: '白锌片', symbol: 'Zn', potential: -0.76, conductive: true,  hex: 0xcbd5e1 },
    Plastic: { id: 'Plastic', name: '塑料棒', symbol: '--', potential:  0.00, conductive: false, hex: 0x475569 }
  };

  const LEVELS = [
    {
      id: 1,
      roman: '壹',
      title: '变色汽水',
      trophy: 'soda',
      trophyName: '鲜果冒泡汽水',
      subtitle: '先用紫甘蓝汁测出酸碱变色，再配准柠檬酸与小苏打，让气泡“砰”地顶开汽水木塞！',
      goalShort: '① 测出紫甘蓝遇酸变红、遇弱碱变青蓝  ② 酸碱配平让汽水瓶刚好冲开木塞',
      hint: '白醋和小苏打水都是无色透明的！先各按住滴几滴看紫甘蓝汁遇酸变玫红、遇弱碱变青蓝；再往右瓶加 2 勺柠檬酸 + 2 勺小苏打（1:1 刚好），封塞摇匀！',
      equation: '花青素(pH 2.5玫红 · 7.0紫 · 8.4青蓝) ｜ C₆H₈O₇ + 3NaHCO₃ → Na₃C₆H₅O₇ + 3H₂O + 3CO₂↑',
      why: '白醋（pH≈2.5）和小苏打水（pH≈8.4）本身都是<strong>无色透明</strong>的，滴入紫甘蓝汁后，其中的<strong>花青素</strong>分子结构随酸碱度改变而显出玫红或青蓝；柠檬酸与小苏打在水中中和释放大量<strong>二氧化碳气体</strong>，气压顶开木塞！',
      use: '家庭发面蒸馒头、泡腾片入水冒泡、自制苏打水全靠酸碱中和放气；而且放气量由“较少的那一味原料”决定。'
    },
    {
      id: 2,
      roman: '贰',
      title: '古法香皂',
      trophy: 'soap',
      trophyName: '莲纹古法手工皂',
      subtitle: '油和水天生分层死活不融，加入适量草木灰碱液、控好温火并充分搅拌，把油水炼成温润手工皂！',
      goalShort: '油水 + 2~3 勺碱液 + 60~78°C 温火 + 搅拌乳化成皂',
      hint: '先试着直接搅拌会发现油水立刻重新分层；加入 2~3 勺草木灰碱液，把酒精灯调到 65°C 左右温火，连点「搅拌」直到凝成青白皂膏！',
      equation: '植物油脂 + 草木灰碱液(强碱) —(60~75°C 皂化)→ 脂肪酸盐(肥皂) + 甘油',
      why: '油和水天生互不相溶，但油脂遇碱受热发生<strong>皂化反应</strong>后，生成的肥皂分子一头亲油、一头亲水，能把油污拉进水里冲走。',
      use: '古代没有化工洗洁精，人们用灶灰泡水（含碳酸钾碱性）加猪油/茶油熬煮成胰子，就是最早的天然手工皂。'
    },
    {
      id: 3,
      roman: '叁',
      title: '封窑炼炭',
      trophy: 'kiln',
      trophyName: '黑亮上等窑炭',
      subtitle: '同样烧一窑柴，氧气多寡天差地别——调好进风口挡板与窑温，炼出黑亮木炭（千万别烧成灰或闷出毒气）！',
      goalShort: '封紧风门（含氧 ≤15%）+ 高温（≥480°C）干馏出黑亮木炭',
      hint: '大开风门木头会烧成白灰，半开风门会闷出剧毒一氧化碳(CO)警报！把风门关到 0~10% 隔绝氧气、窑温升至 500°C 以上再点火。',
      equation: '足氧：C + O₂ → CO₂(白灰) ｜ 半氧：2C + O₂ → 2CO(毒气) ｜ 绝氧干馏：木材 → 黑亮木炭',
      why: '木头烧透变成白灰是因为<strong>氧气太足</strong>把碳全氧化成了 CO₂；只有<strong>隔绝空气高温干馏</strong>赶走水分与木焦油，才能留下纯度极高的致密木炭。',
      use: '冬日室内炭炉切忌半封门闷烧！氧气半缺不缺时最容易产生无色无味的剧毒一氧化碳(CO)，必须保持室内通风。'
    },
    {
      id: 4,
      roman: '肆',
      title: '培育蓝晶',
      trophy: 'crystal',
      trophyName: '湛蓝硫酸铜大晶簇',
      subtitle: '冷水化不开蓝粉、急冷只出碎渣渣——用热水配出饱和深蓝液，再选对降温法长出宝石级大晶簇！',
      goalShort: '① 加热至 ≥78°C 溶入 ≥4 勺蓝粉饱和  ② 选择保温慢冷长出大晶簇',
      hint: '先开酒精灯把水烧到 80°C 以上并加入 4~5 勺硫酸铜蓝粉至完全溶解；接着选「保温慢冷 + 悬晶种」（选冰水急冷只会析出碎渣）。',
      equation: 'CuSO₄(高温高溶解度饱和液) —(缓慢降温重结晶)→ CuSO₄·5H₂O(五水硫酸铜蓝宝石单晶)',
      why: '大多数固体<strong>越热越能溶</strong>；冷却时若骤冷，溶质来不及排队只能结成细碎粉末；<strong>保温慢冷</strong>让离子顺着晶种整齐生长，才出棱角分明的大晶体。',
      use: '冰糖厂吊线养大块黄冰糖、半导体工厂缓慢拉制单晶硅棒，背后的核心原理都是控制过饱和度与慢速结晶。'
    },
    {
      id: 5,
      roman: '伍',
      title: '焰色烟花',
      trophy: 'firework',
      trophyName: '三色鎏金礼花筒',
      subtitle: '先用酒精灯亲自试烧 4 瓶金属盐（氯化铜蓝绿，其余三瓶白色）辨认焰色，再按庆典订单装填礼花筒！',
      goalShort: '订单：内圈【翠绿】 · 中圈【猩红】 · 外圈【金黄】',
      hint: '先点 4 瓶盐的「试色」观察火焰变成什么颜色，再往礼花筒 1/2/3 仓依次装入 氯化铜(翠绿) → 氯化锶(猩红) → 氯化钠(金黄)，点「点火升空」！',
      equation: '金属焰色反应：Cu²⁺(翠绿) · Sr²⁺(猩红) · Na⁺(金黄) · K⁺(淡紫)',
      why: '不同金属元素的电子被高温火焰激发后，落回低能级时会放出<strong>固定颜色的特征光谱</strong>，这是元素自带的“彩色指纹”。',
      use: '节日夜空里漫天红绿金紫的烟花、以及天文学家靠星光判断几百光年外恒星含有什么金属元素，用的全是这一原理。'
    },
    {
      id: 6,
      roman: '陆',
      title: '柠檬点灯',
      trophy: 'lemon',
      trophyName: '柠檬原电池暖灯',
      subtitle: '挑对两种不同金属片插进酸柠檬，再串联足够节数把电压推过 1.8V，点亮桌上的暖光小灯泡！',
      goalShort: '选两种不同导电金属（如铜+锌）并串联 ≥2 颗柠檬，电压达到 ≥1.80V',
      hint: '插两片相同金属或塑料棒都是 0V！把左右电极分别换成「红铜片(Cu)」和「白锌片(Zn)」（电位差最大），再串联 2~3 颗柠檬即可突破 1.8V 点亮！',
      equation: '原电池：Zn(负极失电子) | 柠檬酸电解质 | Cu(正极) ≈ 0.92V/节 × 串联节数',
      why: '电池发电需要三个条件：<strong>两种活动性不同的金属</strong> + <strong>电解质溶液</strong> + <strong>闭合回路</strong>。锌比铜更活泼，电子顺着铜线从锌流向铜形成电流！',
      use: '一节普通干电池只有 1.5V，遥控器/手电筒里把两节电池首尾相连（串联），正是为了把电压叠加到 3.0V 驱动电路。'
    },
    {
      id: 7,
      roman: '柒',
      title: '铁钉镀铜',
      trophy: 'nail',
      trophyName: '玫瑰金镀铜铁钉',
      subtitle: '生锈的旧铁钉直接浸蓝液没反应！先选对溶液洗掉氧化铁锈，再浸入硫酸铜蓝液见证“铁把铜抢出来”！',
      goalShort: '① 用稀醋酸洗净铁锈露纯铁  ② 浸入硫酸铜蓝液镀出红铜、蓝水变浅绿',
      hint: '清水洗不掉锈、盐水反而生更多锈！先选「稀醋酸」浸洗除锈露出银亮铁钉，再切换到「硫酸铜蓝液」静置镀上一层闪亮玫瑰金红铜！',
      equation: '除锈：Fe₂O₃ + 6H⁺ → 2Fe³⁺ + 3H₂O ｜ 置换：Fe + CuSO₄(蓝) → FeSO₄(浅绿) + Cu↓(红铜)',
      why: '铁锈会隔绝反应，用<strong>酸液溶解铁锈</strong>露出纯铁后，由于<strong>铁比铜更活泼</strong>，铁原子主动进入溶液变成浅绿 Fe²⁺，把蓝液里的铜离子“置换”成亮红铜镀在钉子上！',
      use: '我国西汉《淮南万毕术》记载的“曾青得铁则化为铜”，以及宋代湿法炼铜工艺，正是世界上最早大规模利用这一置换反应的智慧。'
    }
  ];

  function createStageState(stageId) {
    switch (stageId) {
      case 1:
        return {
          stageId: 1,
          ph: 7.0,
          sawAcid: false,
          sawBase: false,
          citric: 0,
          soda: 0,
          sealed: false,
          shaken: false,
          shakeProgress: 0,
          livePressure: 0,
          pressure: 0,
          corkPopped: false,
          foamOverflow: false,
          solved: false,
          feedback: '按住左侧【白醋/苏打液滴瓶】滴落羽流测变色；再往右瓶加柠檬酸、往木塞糯米纸斗加小苏打，旋紧木塞亲手左右摇匀！',
          mood: 'info'
        };
      case 2:
        return {
          stageId: 2,
          alkali: 0,
          temp: 25,
          stir: 0,
          emulsified: 0,
          failedReason: '',
          solved: false,
          feedback: '油层浮在水面上，试着直接搅拌看看，再加入草木灰碱液并调好酒精灯温火！',
          mood: 'info'
        };
      case 3:
        return {
          stageId: 3,
          oxygen: 70,
          temp: 320,
          outcome: 'idle', // idle | scorched | ash | co_danger | charcoal
          firedCount: 0,
          solved: false,
          feedback: '调节下方「风门含氧量」和「窑温」，点【点火烧窑】观察不同氧气量下木头会变成什么！',
          mood: 'info'
        };
      case 4:
        return {
          stageId: 4,
          temp: 25,
          powder: 0,
          dissolved: 0,
          saturatedHot: false,
          cooling: 'none', // none | quench | slow
          crystalGrowth: 0,
          solved: false,
          feedback: '先试着往冷水或热水里加硫酸铜蓝粉，配出 80°C 热饱和深蓝液，再选择降温结晶方式！',
          mood: 'info'
        };
      case 5:
        return {
          stageId: 5,
          activeFlameSalt: null,
          testedSalts: {},
          slots: [null, null, null], // target: ['Cu', 'Sr', 'Na']
          target: ['Cu', 'Sr', 'Na'],
          lastLaunchColors: null,
          launchSeq: 0,
          solved: false,
          feedback: '点击 4 瓶金属盐的【焰色试烧】找出各自火焰颜色，按订单「内绿 · 中红 · 外黄」装填礼花筒！',
          mood: 'info'
        };
      case 6:
        return {
          stageId: 6,
          leftEl: 'Cu',
          rightEl: 'Cu',
          lemons: 1,
          cellV: 0,
          totalV: 0,
          bulbLit: false,
          solved: false,
          feedback: '当前两片都是红铜片，电压表为 0.00V！换两种不同金属并调整串联柠檬数，冲破 1.80V 点亮小灯！',
          mood: 'info'
        };
      case 7:
        return {
          stageId: 7,
          bath: 'water', // water | acid | cuso4 | salt
          rust: 100,
          copperPlate: 0,
          solutionShift: 0, // 0 = sapphire blue, 1 = pale green FeSO4
          dipped: false,
          solved: false,
          feedback: '这枚铁钉满身红锈！选择下方溶液并点击【浸入反应】，亲手除锈并镀出玫瑰金红铜！',
          mood: 'info'
        };
      default:
        throw new Error('Unknown stageId: ' + stageId);
    }
  }

  function applyAction(st, action, payload) {
    const s = JSON.parse(JSON.stringify(st));
    const events = [];

    if (s.stageId === 1) {
      if (action === 'add_vinegar' || action === 'drop_vinegar') {
        const step = action === 'drop_vinegar' ? 1.15 : 2.2;
        s.ph = Math.max(2.5, +(s.ph - step).toFixed(1));
        if (s.ph <= 4.8) s.sawAcid = true;
        s.feedback = s.ph <= 4.8
          ? '无色白醋入水瞬间引爆玫红羽流！紫甘蓝花青素遇酸（pH ' + s.ph + '）已显樱桃玫红！再按住小苏打水看弱碱青蓝。'
          : '无色白醋滴入紫水激起涟漪（pH ' + s.ph + '），继续按住再滴两滴看酸性变色！';
        s.mood = 'good';
        events.push('pour');
      } else if (action === 'add_baking_soda' || action === 'drop_alkali') {
        const step = action === 'drop_alkali' ? 0.9 : 1.8;
        s.ph = Math.min(8.5, +(s.ph + step).toFixed(1));
        if (s.ph >= 8.0) s.sawBase = true;
        s.feedback = s.ph >= 8.0
          ? '无色小苏打水入水扩散出清澈孔雀青蓝（弱碱最高约 pH ' + s.ph + '）！现在去调配右侧鲜果汽水瓶吧！'
          : '无色小苏打水滴入水中（pH ' + s.ph + '），继续按住再滴两滴看弱碱变青蓝！';
        s.mood = 'good';
        events.push('pour');
      } else if (action === 'reset_beaker') {
        s.ph = 7.0;
        s.feedback = '已换回中性紫甘蓝原汁（pH 7.0）。';
        s.mood = 'info';
      } else if (action === 'set_citric') {
        s.citric = Math.max(0, Math.min(5, Number(payload) || 0));
        s.sealed = false; s.shaken = false; s.shakeProgress = 0; s.livePressure = 0; s.corkPopped = false; s.foamOverflow = false;
        s.feedback = '冰水中已溶入 ' + s.citric + ' 勺柠檬酸（无碱不冒泡），木塞糯米纸斗内有 ' + s.soda + ' 勺小苏打。配好后点【旋紧木塞】！';
        s.mood = 'info';
        events.push('scoop');
      } else if (action === 'set_soda') {
        s.soda = Math.max(0, Math.min(5, Number(payload) || 0));
        s.sealed = false; s.shaken = false; s.shakeProgress = 0; s.livePressure = 0; s.corkPopped = false; s.foamOverflow = false;
        s.feedback = '木塞下干燥糯米纸斗已装入 ' + s.soda + ' 勺小苏打（封塞摇晃才会遇酸反应！），冰水中已有 ' + s.citric + ' 勺柠檬酸。';
        s.mood = 'info';
        events.push('scoop');
      } else if (action === 'seal_cork') {
        s.sealed = true; s.shaken = false; s.shakeProgress = 0; s.livePressure = 0; s.corkPopped = false; s.foamOverflow = false;
        s.feedback = '软木塞已旋紧封口！现在【在 3D 汽水瓶上左右拖拽摇晃】（或按住下方摇匀键）让糯米纸溶破、酸碱反应！';
        s.mood = 'good';
        events.push('slide');
      } else if (action === 'shake_step') {
        if (!s.sealed) s.sealed = true;
        if (!s.corkPopped && !s.foamOverflow) {
          const delta = Math.max(0.05, Number(payload) || 0.25);
          s.shakeProgress = Math.min(1, s.shakeProgress + delta);
          const limiting = Math.min(s.citric, s.soda);
          const targetP = +(limiting * 0.78).toFixed(2);
          s.livePressure = +(targetP * s.shakeProgress).toFixed(2);
          if (s.shakeProgress >= 1) {
            action = 'shake_bottle';
          } else if (limiting > 0) {
            s.feedback = '摇晃反应中（' + Math.round(s.shakeProgress * 100) + '%）… 糯米纸溶破释放小苏打，气压表攀升至 ' + s.livePressure + ' atm！';
            s.mood = 'good';
          }
        }
      }
      if (action === 'shake_bottle') {
        s.sealed = true;
        s.shaken = true;
        s.shakeProgress = 1;
        const limiting = Math.min(s.citric, s.soda);
        const diff = Math.abs(s.citric - s.soda);
        s.pressure = +(limiting * 0.78).toFixed(2);
        s.livePressure = s.pressure;
        s.corkPopped = false;
        s.foamOverflow = false;
        if (limiting === 0) {
          s.feedback = '毫无气泡（0.00 atm）！光有酸或光有碱不会中和产气，瓶底粉末纹丝不动——必须酸碱同时相遇！';
          s.mood = 'warn';
          events.push('bump');
        } else if (limiting === 1) {
          s.feedback = '气压仅 ' + s.pressure + ' atm，软木塞只微微顶松 4mm 就卡住了！把较少的那一味也加到 2~3 勺再封塞摇匀。';
          s.mood = 'warn';
          events.push('fizz');
        } else if (limiting >= 4) {
          s.foamOverflow = true;
          s.feedback = '噗嗤——气压冲进红区（' + s.pressure + ' atm），泡沫柱井喷洒满桌面！酸碱过量太猛啦，减回 2~3 勺刚刚好！';
          s.mood = 'danger';
          events.push('overflow');
        } else if (diff >= 2) {
          s.feedback = '瓶底剩了一大堆没反应完的多余白粉（限制反应物效应！），气压 ' + s.pressure + ' atm 但口感太酸/太涩，请尽量 1:1 配平（如 2:2 或 3:3）！';
          s.mood = 'warn';
          events.push('fizz');
        } else {
          s.corkPopped = true;
          events.push('pop');
          if (s.sawAcid && s.sawBase) {
            s.solved = true;
            s.feedback = '砰！气压冲入绿区弹飞木塞、腾起清凉白雾与冷凝水珠！花青素双色测试也已达标，一号房成器！';
            s.mood = 'win';
            events.push('win');
          } else {
            s.feedback = '砰！冰镇汽水完美冲塞！别忘了再去左侧紫甘蓝汁按住滴瓶测出「酸红」「弱碱青蓝」，即可圆满成器！';
            s.mood = 'good';
          }
        }
      }
      if (s.corkPopped && s.sawAcid && s.sawBase && !s.solved) {
        s.solved = true;
        s.feedback = '花青素扩散变色与冰镇汽水弹塞全部圆满！你可以切到【小屋全景】逛逛其他 6 间实验房！';
        s.mood = 'win';
        events.push('win');
      }
    }

    else if (s.stageId === 2) {
      if (action === 'set_alkali') {
        s.alkali = Math.max(0, Math.min(5, Number(payload) || 0));
        s.failedReason = '';
        s.feedback = '已加入 ' + s.alkali + ' 勺草木灰碱液（推荐 2~3 勺），调好酒精灯温火后开始搅拌！';
        s.mood = 'info';
        events.push('pour');
      } else if (action === 'set_temp') {
        s.temp = Math.max(25, Math.min(100, Number(payload) || 25));
        s.failedReason = '';
        if (s.temp >= 90) {
          s.feedback = '火力太猛（' + s.temp + '°C）！高温会把皂液煮沸飞溅糊锅，调回 60~78°C 温火！';
          s.mood = 'danger';
          events.push('sizzle');
        } else if (s.temp >= 58 && s.temp <= 78) {
          s.feedback = '火候绝佳（' + s.temp + '°C 温火），正是皂化反应黄金温区！';
          s.mood = 'good';
          events.push('flame');
        } else {
          s.feedback = '当前锅温 ' + s.temp + '°C，偏凉反应慢，建议调高至 60~78°C。';
          s.mood = 'info';
          events.push('flame');
        }
      } else if (action === 'stir') {
        if (s.alkali === 0) {
          s.stir = 10;
          s.emulsified = 0;
          s.feedback = '白搅了一场！油和水天生互不相溶，手一停又分成上下两层。必须先加【草木灰碱液】！';
          s.mood = 'warn';
          events.push('stir_fail');
        } else if (s.temp < 55) {
          s.stir = Math.min(25, s.stir + 8);
          s.feedback = '锅太凉（' + s.temp + '°C），油脂与碱液反应极慢结不成膏！先把酒精灯调到 60~78°C！';
          s.mood = 'warn';
          events.push('stir');
        } else if (s.temp >= 90) {
          s.failedReason = 'boil';
          s.stir = 0; s.emulsified = 0;
          s.feedback = '咕嘟溢锅了！' + s.temp + '°C 高温把皂液煮成焦糊粗泡，快把火降到 60~78°C 重搅！';
          s.mood = 'danger';
          events.push('overflow');
        } else if (s.alkali >= 4) {
          s.stir = Math.min(100, s.stir + 35);
          s.emulsified = s.stir / 100;
          if (s.stir >= 100) {
            s.failedReason = 'caustic';
            s.feedback = '结块发白脆裂！碱液加过量（' + s.alkali + ' 勺，pH>12）变成了烧手的强碱废皂！减到 2~3 勺再搅！';
            s.mood = 'danger';
            events.push('bump');
          } else {
            s.feedback = '正在搅拌（' + s.stir + '%），但锅里碱味刺鼻偏重……';
            s.mood = 'warn';
            events.push('stir');
          }
        } else if (s.alkali === 1) {
          s.stir = Math.min(60, s.stir + 20);
          s.emulsified = 0.35;
          s.feedback = '碱液只有 1 勺不够把油全部皂化，表层还浮着一层油花！再补 1~2 勺草木灰碱液！';
          s.mood = 'warn';
          events.push('stir');
        } else {
          s.stir = Math.min(100, s.stir + 34);
          s.emulsified = s.stir / 100;
          events.push('stir');
          if (s.stir >= 100) {
            s.solved = true;
            s.feedback = '皂化乳化圆满完成！油水彻底交融，冷却脱模出一块温润莲纹古法手工皂！';
            s.mood = 'win';
            events.push('win');
          } else {
            s.feedback = '油水正在肉眼可见地乳化变浓稠（' + s.stir + '%），再搅一两下就成皂膏！';
            s.mood = 'good';
          }
        }
      }
    }

    else if (s.stageId === 3) {
      if (action === 'set_oxygen') {
        s.oxygen = Math.max(0, Math.min(100, Number(payload) || 0));
        s.outcome = 'idle';
        s.feedback = '风门已调至 ' + s.oxygen + '% 进氧量（0~15% 封窑绝氧 / 20~55% 半焖 / 60%+ 大开），点【点火烧窑】检验产物！';
        s.mood = 'info';
        events.push('slide');
      } else if (action === 'set_temp') {
        s.temp = Math.max(200, Math.min(650, Number(payload) || 200));
        s.outcome = 'idle';
        s.feedback = '窑温设定 ' + s.temp + '°C，点【点火烧窑】查看木材变化！';
        s.mood = 'info';
        events.push('flame');
      } else if (action === 'fire_kiln') {
        s.firedCount++;
        if (s.temp < 420) {
          s.outcome = 'scorched';
          s.feedback = '窑温太低（' + s.temp + '°C < 450°C），木头只是表皮烤焦发黑，内部还是生木！把窑温升到 500°C 以上。';
          s.mood = 'warn';
          events.push('bump');
        } else if (s.oxygen >= 60) {
          s.outcome = 'ash';
          s.feedback = '轰！进风口大开（含氧 ' + s.oxygen + '%），木头剧烈燃烧全变成了惨白草木灰（C + O₂ → CO₂），一块木炭都没留下！';
          s.mood = 'warn';
          events.push('flame');
        } else if (s.oxygen > 15) {
          s.outcome = 'co_danger';
          s.feedback = '⚠️ 毒气警报！风门半掩（含氧 ' + s.oxygen + '%）闷烧产生大量无色剧毒一氧化碳(CO)！炼炭必须彻底封死风门（≤15% 绝氧干馏）！';
          s.mood = 'danger';
          events.push('alarm');
        } else {
          s.outcome = 'charcoal';
          s.solved = true;
          s.feedback = '开窑大吉！封窑绝氧（' + s.oxygen + '%）+ ' + s.temp + '°C 高温干馏成功，一窑黑亮泛金光的优质木炭出炉！';
          s.mood = 'win';
          events.push('win');
        }
      }
    }

    else if (s.stageId === 4) {
      if (action === 'set_temp') {
        s.temp = Math.max(20, Math.min(92, Number(payload) || 20));
        s.cooling = 'none';
        const cap = s.temp >= 78 ? 5 : (s.temp >= 55 ? 3 : 1.5);
        s.dissolved = Math.min(s.powder, cap);
        s.saturatedHot = (s.temp >= 78 && s.powder >= 4);
        s.feedback = s.saturatedHot
          ? '水温 ' + s.temp + '°C，' + s.powder + ' 勺蓝粉全部溶透成浓蓝饱和液！现在选右侧【冷却方式】长晶体！'
          : (s.powder > s.dissolved
            ? '水温 ' + s.temp + '°C 还不够高，杯底仍有未化的蓝色颗粒！继续加热到 80°C 以上。'
            : '当前水温 ' + s.temp + '°C，趁热多加几勺硫酸铜蓝粉（需 ≥4 勺）配成热饱和液！');
        s.mood = s.saturatedHot ? 'good' : 'info';
        events.push('flame');
      } else if (action === 'add_powder') {
        s.powder = Math.min(5, s.powder + 1);
        s.cooling = 'none';
        const cap = s.temp >= 78 ? 5 : (s.temp >= 55 ? 3 : 1.5);
        s.dissolved = Math.min(s.powder, cap);
        s.saturatedHot = (s.temp >= 78 && s.powder >= 4);
        s.feedback = s.powder > cap
          ? '已加 ' + s.powder + ' 勺蓝粉，但冷水（' + s.temp + '°C）溶解度太低，多余蓝粉沉底化不开！快开酒精灯加热！'
          : (s.saturatedHot
            ? '完美热饱和！' + s.powder + ' 勺硫酸铜全部化入 ' + s.temp + '°C 热水，快选降温方式培育晶体！'
            : '已溶入 ' + s.powder + ' 勺蓝粉（还需加到 4~5 勺并在 ≥78°C 达到热饱和）。');
        s.mood = s.saturatedHot ? 'good' : (s.powder > cap ? 'warn' : 'info');
        events.push('scoop');
      } else if (action === 'cool_quench') {
        if (!s.saturatedHot) {
          s.feedback = '还没配成热饱和蓝液（需 ≥78°C 且溶入 ≥4 勺蓝粉），冷却也析不出晶体！';
          s.mood = 'warn';
          events.push('bump');
        } else {
          s.cooling = 'quench';
          s.temp = 12;
          s.crystalGrowth = 0.2;
          s.feedback = '冰水急冷失败！温度骤降导致全杯同时乱成晶核，只析出一堆浑浊细碎蓝渣渣！重新加热回溶，换【保温慢冷】试试！';
          s.mood = 'danger';
          events.push('sizzle');
        }
      } else if (action === 'cool_slow') {
        if (!s.saturatedHot) {
          s.feedback = '还没配成热饱和蓝液（需 ≥78°C 且溶入 ≥4 勺蓝粉），先加热并加够蓝粉！';
          s.mood = 'warn';
          events.push('bump');
        } else {
          s.cooling = 'slow';
          s.temp = 24;
          s.crystalGrowth = 1.0;
          s.solved = true;
          s.feedback = '晶莹剔透！在保温慢冷与晶种引导下，硫酸铜离子整齐排列，长出一整簇湛蓝宝石大晶体！';
          s.mood = 'win';
          events.push('win');
        }
      }
    }

    else if (s.stageId === 5) {
      if (action === 'test_salt') {
        const salt = FLAME_SALTS[payload];
        if (salt) {
          s.activeFlameSalt = salt.id;
          s.testedSalts[salt.id] = true;
          s.feedback = '焰色实测：' + salt.name + '（' + salt.formula + '）一碰酒精灯火苗，立刻燃起耀眼的【' + salt.colorName + '】！';
          s.mood = 'good';
          events.push('flame_color');
        }
      } else if (action === 'load_slot') {
        const idx = payload.index;
        const saltId = payload.saltId;
        if (idx >= 0 && idx < 3 && FLAME_SALTS[saltId]) {
          s.slots[idx] = saltId;
          const names = s.slots.map(function (id) { return id ? FLAME_SALTS[id].name : '空仓'; });
          s.feedback = '礼花筒装药：内圈[' + names[0] + '] · 中圈[' + names[1] + '] · 外圈[' + names[2] + ']。装满 3 仓即可点【点火升空】！';
          s.mood = 'info';
          events.push('scoop');
        }
      } else if (action === 'launch') {
        if (s.slots.some(function (x) { return !x; })) {
          s.feedback = '礼花筒 3 个药仓还没装满（内圈 / 中圈 / 外圈都要选好金属盐）！';
          s.mood = 'warn';
          events.push('bump');
        } else {
          s.launchSeq++;
          s.lastLaunchColors = s.slots.map(function (id) { return FLAME_SALTS[id].hex; });
          const exact = s.slots[0] === s.target[0] && s.slots[1] === s.target[1] && s.slots[2] === s.target[2];
          events.push('firework');
          if (exact) {
            s.solved = true;
            s.feedback = '盛大绽放！内圈翠绿(Cu) · 中圈猩红(Sr) · 外圈金黄(Na) 精准命中庆典订单！';
            s.mood = 'win';
            events.push('win');
          } else {
            const actual = s.slots.map(function (id) { return FLAME_SALTS[id].colorName; }).join(' · ');
            s.feedback = '发射出的是【' + actual + '】，与订单「翠绿 · 猩红 · 金黄」不符！用火焰试烧核对金属盐再重装！';
            s.mood = 'warn';
          }
        }
      }
    }

    else if (s.stageId === 6) {
      if (action === 'set_left' && ELECTRODES[payload]) {
        s.leftEl = payload;
        events.push('slide');
      } else if (action === 'set_right' && ELECTRODES[payload]) {
        s.rightEl = payload;
        events.push('slide');
      } else if (action === 'set_lemons') {
        s.lemons = Math.max(1, Math.min(3, Number(payload) || 1));
        events.push('scoop');
      }
      const L = ELECTRODES[s.leftEl];
      const R = ELECTRODES[s.rightEl];
      if (!L.conductive || !R.conductive) {
        s.cellV = 0;
        s.totalV = 0;
        s.bulbLit = false;
        s.feedback = '塑料棒是绝缘体，根本无法传导电子（0.00V）！必须换成两种不同的导电金属片！';
        s.mood = 'danger';
      } else if (L.id === R.id) {
        s.cellV = 0;
        s.totalV = 0;
        s.bulbLit = false;
        s.feedback = '两侧插了同一种金属（' + L.name + ' + ' + R.name + '），没有活动性电位差，电子不流动（0.00V）！';
        s.mood = 'warn';
      } else {
        const diff = Math.abs(L.potential - R.potential);
        // Realistic lemon practical cell voltage (~0.84x theoretical diff)
        s.cellV = +(diff * 0.84).toFixed(2);
        s.totalV = +(s.cellV * s.lemons).toFixed(2);
        s.bulbLit = s.totalV >= 1.80;
        if (s.bulbLit) {
          if (!s.solved) {
            s.solved = true;
            events.push('win');
          }
          s.feedback = '亮起来啦！' + L.name + ' + ' + R.name + '（单节 ' + s.cellV + 'V）× ' + s.lemons + ' 颗柠檬串联 = ' + s.totalV + 'V，成功点亮暖光小灯！';
          s.mood = 'win';
        } else {
          s.feedback = '电压表动了！当前 ' + L.name + ' + ' + R.name + ' 单节 ' + s.cellV + 'V × ' + s.lemons + ' 颗 = ' + s.totalV + 'V，还差一点到 1.80V（换电位差更大的铜+锌，或增加串联柠檬数）！';
          s.mood = 'good';
        }
      }
    }

    else if (s.stageId === 7) {
      if (action === 'select_bath') {
        s.bath = payload;
        s.dipped = false;
        const labels = { water: '清水', acid: '稀醋酸（酸洗）', cuso4: '硫酸铜蓝液（CuSO₄）', salt: '食盐水' };
        s.feedback = '已换上【' + (labels[payload] || payload) + '】玻璃缸，点【浸入反应】观察铁钉变化！';
        s.mood = 'info';
        events.push('slide');
      } else if (action === 'dip') {
        s.dipped = true;
        if (s.bath === 'water') {
          s.feedback = '铁锈（氧化铁）根本不溶于水，浸在清水里毫无变化！换一种能溶解氧化物的溶液试试。';
          s.mood = 'warn';
          events.push('pour');
        } else if (s.bath === 'salt') {
          s.rust = Math.min(100, s.rust + 20);
          s.feedback = '糟糕！食盐水里的氯离子会加速电化学腐蚀，铁钉反而锈得更厚了！快换酸液除锈！';
          s.mood = 'danger';
          events.push('sizzle');
        } else if (s.bath === 'acid') {
          if (s.rust > 0) {
            s.rust = 0;
            s.feedback = '滋滋冒泡！稀醋酸彻底溶解了表面氧化铁锈，露出银光闪闪的纯铁钉！现在立刻换入【硫酸铜蓝液】！';
            s.mood = 'good';
            events.push('fizz');
          } else {
            s.feedback = '铁钉已经除锈洗得雪亮啦，现在换【硫酸铜蓝液】看看金属置换魔法吧！';
            s.mood = 'info';
            events.push('pour');
          }
        } else if (s.bath === 'cuso4') {
          if (s.rust > 20) {
            s.copperPlate = 8;
            s.feedback = '几乎没反应！厚厚的红铁锈挡住了蓝液与纯铁接触，铜置换不出来！先换【稀醋酸】把锈洗干净！';
            s.mood = 'warn';
            events.push('bump');
          } else {
            s.copperPlate = 100;
            s.solutionShift = 1.0;
            s.solved = true;
            s.feedback = '奇迹发生！纯铁把铜从蓝液里“抢”了出来——铁钉瞬间镀上一层闪亮玫瑰金红铜，蓝水也渐变为浅绿硫酸亚铁！';
            s.mood = 'win';
            events.push('win');
          }
        }
      }
    }

    return { state: s, events: events };
  }

  root.WorkshopEngine = {
    LEVELS: LEVELS,
    FLAME_SALTS: FLAME_SALTS,
    ELECTRODES: ELECTRODES,
    createStageState: createStageState,
    applyAction: applyAction
  };
})(typeof window !== 'undefined' ? window : global);
