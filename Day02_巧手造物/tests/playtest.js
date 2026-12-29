'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const DIR = path.resolve(__dirname, '..');
global.window = global;
require(path.join(DIR, 'engine.js'));

const E = global.RestoreEngine;
let pass = 0;
function ok(msg) { pass++; console.log('[PASS]', msg); }

// 1. 静态合规校验（零 ../、零外部 CDN、零恐怖词）
const staticFiles = ['index.html', 'styles.css', 'stylized_rig.js', 'engine.js', 'audio.js', 'shaders.js', 'antiques.js', 'shop_scene.js', 'main.js'];
const horrorRe = /恐怖|惊悚|鬼|血腥|死亡|吓人|暗黑|惊魂/;
for (const fn of staticFiles) {
  const fp = path.join(DIR, fn);
  assert(fs.existsSync(fp), 'Missing required file: ' + fn);
  const txt = fs.readFileSync(fp, 'utf8');
  assert(!txt.includes('../'), 'Found ../ path in ' + fn);
  assert(!/https?:\/\//i.test(txt), 'Found external URL in ' + fn);
  assert(!horrorRe.test(txt), 'Found horror word in ' + fn);
}
ok('Static compliance clean (zero ../, zero CDN, zero horror across all 9 files)');

assert.strictEqual(E.LEVELS.length, 7, 'Must have 7 restoration customers');

function runSteps(stageId, actions) {
  let st = E.createStageState(stageId);
  for (const [act, payload] of actions) {
    st = E.applyAction(st, act, payload).state;
  }
  return st;
}

// 1. 紫铜老茶壶：洗洁精无效 + 醋混小苏打谣言打假 + 白醋溶垢成交
let s1 = runSteps(1, [['select_tool', 'soap'], ['interact', { amount: 50 }]]);
assert.strictEqual(s1.cleanPct, 0, 'Soap must not dissolve limescale');
s1 = runSteps(1, [['select_tool', 'vinegar_soda_mix'], ['interact', { amount: 50 }]]);
assert(s1.mythTriggered && s1.cleanPct === 0, 'Vinegar+baking soda mix must neutralize uselessly');
s1 = runSteps(1, [['select_tool', 'vinegar'], ['interact', { absolutePct: 94 }], ['sell']]);
assert(s1.solved && s1.currentValue >= 1500, 'Vinegar must restore kettle cleanly');
ok('Customer 1《水垢紫铜壶》: limescale acid-dissolution & soap/myth traps verified');

// 2. 百年老铁锅：白醋去油无效 + 强碱/洗洁精去油后必涂护锅油防锈
let s2 = runSteps(2, [['select_tool', 'vinegar'], ['interact', { amount: 50 }]]);
assert.strictEqual(s2.cleanPct, 0, 'Vinegar must not strip thick grease');
s2 = runSteps(2, [['select_tool', 'degreaser'], ['interact', { absolutePct: 95 }], ['sell']]);
assert(!s2.solved, 'Wok must require oil seal before selling');
s2 = runSteps(2, [['select_tool', 'degreaser'], ['interact', { absolutePct: 95 }], ['select_tool', 'cooking_oil'], ['interact', { amount: 70 }], ['sell']]);
assert(s2.solved, 'Degreaser + cooking oil seal must solve wok');
ok('Customer 2《老铁锅》: grease emulsification + anti-rust oil seal verified');

// 3. 青铜镜：醋混小苏打谣言打假 + 白醋食盐除铜绿成交
let s3 = runSteps(3, [['select_tool', 'vinegar_soda_mix'], ['interact', { amount: 50 }]]);
assert(s3.mythTriggered && s3.cleanPct === 0, 'Myth mix must not clean verdigris');
s3 = runSteps(3, [['select_tool', 'vinegar_salt'], ['interact', { absolutePct: 92 }], ['sell']]);
assert(s3.solved && s3.stars === 3, 'Vinegar+salt must restore bronze mirror cleanly');
ok('Customer 3《绿锈青铜镜》: verdigris removal & viral myth bust verified');

// 4. 发黑银手镯：钢丝球刮花毁宝 + 清水无效 + 锡纸热盐盆原电池无损还原
let s4 = runSteps(4, [['select_tool', 'steel_wool'], ['interact', {}], ['interact', {}]]);
assert(s4.ruined, 'Steel wool must ruin soft carved silver bangle');
s4 = runSteps(4, [['select_tool', 'hot_water'], ['interact', {}]]);
assert.strictEqual(s4.cleanPct, 0, 'Plain hot water without foil must not reduce Ag2S');
s4 = runSteps(4, [['select_tool', 'foil_bath'], ['interact', {}], ['sell']]);
assert(s4.solved && s4.bathDone && s4.stars === 3, 'Aluminum foil + hot saltwater bath must restore silver');
ok('Customer 4《发黑银手镯》: galvanic aluminum-foil silver restoration verified');

// 5. 复古铝壳相机：强碱重油污净瞬间腐蚀毁机 + 温和洗洁精安全焕新
let s5 = runSteps(5, [['select_tool', 'degreaser'], ['interact', {}]]);
assert(s5.ruined, 'Strong NaOH degreaser must corrode & ruin aluminum camera');
s5 = runSteps(5, [['select_tool', 'soap'], ['interact', { absolutePct: 93 }], ['sell']]);
assert(s5.solved && s5.stars === 3, 'Gentle soap must restore aluminum camera safely');
ok('Customer 5《铝壳相机》: amphoteric aluminum vs NaOH danger verified');

// 6. 奸商高仿金宝瓶：盲买血亏 + 洗泥露铜绿 + 磁铁吸铁芯拍桌打假
let s6 = runSteps(6, [['sell']]);
assert(s6.scamFailed && !s6.solved, 'Blindly buying scam vase must fail');
s6 = runSteps(6, [['select_tool', 'soap'], ['interact', { amount: 60 }], ['select_tool', 'vinegar_salt'], ['interact', { amount: 50 }], ['select_tool', 'magnet'], ['interact', {}], ['expose_scam']]);
assert(s6.scamExposed && s6.solved && s6.stars === 3, 'Magnet + patina proof must bust scammer');
ok('Customer 6《高仿宝瓶》: patina & magnet anti-scam appraisal verified');

// 7. 三材古董八音盒：强碱毁铝座 + 铜/银/铝三区分别对症修复成交
let s7 = runSteps(7, [['select_tool', 'degreaser'], ['interact', { zone: 'aluminum' }]]);
assert(s7.ruined, 'Degreaser on musicbox aluminum base must ruin it');
s7 = runSteps(7, [
  ['select_tool', 'vinegar_salt'], ['interact', { amount: 80, zone: 'copper' }],
  ['select_tool', 'foil_bath'], ['interact', { zone: 'silver' }],
  ['select_tool', 'soap'], ['interact', { amount: 80, zone: 'aluminum' }],
  ['sell']
]);
assert(s7.solved && s7.stars === 3, 'Composite 3-material musicbox must restore cleanly');
ok('Customer 7《三材八音盒》: copper/silver/aluminum zoned restoration verified');

console.log(`\n=== Day 02《巷口焕新铺》7 位来客写实 3D 修复逻辑验关：${pass} 通过，0 失败 ===`);
