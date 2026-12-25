/**
 * 《每天一个小游》公网合集清单（长线持续更新入口）
 * 以后每新增一天小游（Day 02 / Day 03 ...），只需往 DAILY_GAMES 数组里追加 1 条配置，
 * 首页大厅会自动渲染卡片并生成手机/电脑双端直达入口！
 */
window.DAILY_GAMES = [
  {
    day: 'Day 01',
    date: '2026-12-25',
    title: '妙手奇物局',
    emoji: '⚙️',
    tagline: '推拉镜子、切割磁感线、震碎水晶杯——在一间 3D 写实阳光客厅里亲手玩懂 8 个物理机关',
    subjectTag: '物理 · 光 / 电磁 / 声',
    platformTag: '3D 写实 · 手机/电脑双端',
    stagesCount: '全 8 关',
    playUrl: './Day01_妙手奇物局/game_3d_realistic/index.html',
    reportUrl: './Day01_妙手奇物局/reports/02_学科灵感与现实应用.md',
    accent: '#f59e0b',
    accentSoft: '#fef3c7',
    highlights: [
      '1–6 关光学：暖猫反射、三镜烧茶、放大镜烤糖、折射捞鱼、配镜模糊遮罩、拐角凸面镜',
      '7 关电磁学：红铜管涡流慢落 + 法拉第交流发电点亮钨丝灯泡',
      '8 关声学共振：360 粒金沙克拉尼驻波沙画 + 受迫共振震碎高脚杯'
    ]
  }
];
