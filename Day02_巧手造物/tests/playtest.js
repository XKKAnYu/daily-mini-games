'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const DIR = path.resolve(__dirname, '..');
global.window = global;
require(path.join(DIR, 'engine.js'));

const E = global.WorkshopEngine;
let pass = 0;
function ok(msg) { pass++; console.log('[PASS]', msg); }

// 1. 静态合规校验（零 ../、零外部 CDN、零恐怖词）
const staticFiles = ['index.html', 'styles.css', 'engine.js', 'audio.js', 'shaders.js', 'house.js', 'room1_soda.js', 'main.js'];
const horrorRe = /恐怖|惊悚|鬼|血腥|死亡|吓人|暗黑|惊魂/;
for (const fn of staticFiles) {
  const fp = path.join(DIR, fn);
  if (!fs.existsSync(fp)) continue;
  const txt = fs.readFileSync(fp, 'utf8');
  assert(!txt.includes('../'), 'Found ../ path in ' + fn);
  assert(!/https?:\/\//i.test(txt), 'Found external URL in ' + fn);
  assert(!horrorRe.test(txt), 'Found horror word in ' + fn);
}
ok('Static compliance clean (zero ../, zero CDN, zero horror)');

// 2. 全 7 关真实化学逻辑 + 教学失败态 + 通关路径自动化验证
assert.strictEqual(E.LEVELS.length, 7, 'Must have 7 crafting stages');

function runSteps(stageId, actions) {
  let st = E.createStageState(stageId);
  for (const [act, payload] of actions) {
    st = E.applyAction(st, act, payload).state;
  }
  return st;
}

// Stage 1: 酸碱双色 + 限制反应物失败态 + 过量井喷失败态 + 精准配平通关
let s1 = runSteps(1, [['set_citric', 3], ['shake_bottle']]);
assert.strictEqual(s1.pressure, 0, 'Stage 1: acid alone must produce 0 pressure');
assert(!s1.solved, 'Stage 1 should not solve with acid only');
s1 = runSteps(1, [['set_citric', 5], ['set_soda', 5], ['shake_bottle']]);
assert(s1.foamOverflow && !s1.solved, 'Stage 1: 5:5 must trigger foam overflow');
s1 = runSteps(1, [
  ['add_vinegar'], ['add_vinegar'],
  ['add_baking_soda'], ['add_baking_soda'], ['add_baking_soda'], ['add_baking_soda'],
  ['set_citric', 2], ['set_soda', 2], ['shake_bottle']
]);
assert(s1.sawAcid && s1.sawBase && s1.corkPopped && s1.solved, 'Stage 1 should solve cleanly');
ok('Stage 1《变色汽水》: acid/base indicator + limiting reagent + overflow + pop verified');

// Stage 2: 无碱搅拌分层失败 + 过热糊锅 + 碱过量烧手 + 温火皂化通关
let s2 = runSteps(2, [['stir']]);
assert(s2.emulsified === 0 && !s2.solved, 'Stage 2: stirring without alkali must not emulsify');
s2 = runSteps(2, [['set_alkali', 2], ['set_temp', 95], ['stir']]);
assert(s2.failedReason === 'boil' && !s2.solved, 'Stage 2: 95C must boil over');
s2 = runSteps(2, [['set_alkali', 5], ['set_temp', 68], ['stir'], ['stir'], ['stir']]);
assert(s2.failedReason === 'caustic' && !s2.solved, 'Stage 2: excess alkali must fail caustic');
s2 = runSteps(2, [['set_alkali', 2], ['set_temp', 68], ['stir'], ['stir'], ['stir']]);
assert(s2.solved, 'Stage 2 should solve with 2 alkali + 68C + 3 stirs');
ok('Stage 2《古法香皂》: oil-water separation + boil + caustic + saponification verified');

// Stage 3: 足氧成灰 + 半氧 CO 警报 + 绝氧高温成炭
let s3 = runSteps(3, [['set_oxygen', 80], ['set_temp', 520], ['fire_kiln']]);
assert(s3.outcome === 'ash' && !s3.solved, 'Stage 3: high oxygen must yield ash');
s3 = runSteps(3, [['set_oxygen', 35], ['set_temp', 520], ['fire_kiln']]);
assert(s3.outcome === 'co_danger' && !s3.solved, 'Stage 3: mid oxygen must trigger CO alarm');
s3 = runSteps(3, [['set_oxygen', 5], ['set_temp', 540], ['fire_kiln']]);
assert(s3.outcome === 'charcoal' && s3.solved, 'Stage 3: sealed kiln + 540C must yield charcoal');
ok('Stage 3《封窑炼炭》: ash vs CO danger vs oxygen-free pyrolysis charcoal verified');

// Stage 4: 冷水不溶 + 急冷碎渣 + 热饱和慢冷长晶簇
let s4 = runSteps(4, [['add_powder'], ['add_powder'], ['add_powder'], ['cool_slow']]);
assert(!s4.solved, 'Stage 4: cold water must not crystallize');
s4 = runSteps(4, [['set_temp', 85], ['add_powder'], ['add_powder'], ['add_powder'], ['add_powder'], ['cool_quench']]);
assert(s4.cooling === 'quench' && !s4.solved, 'Stage 4: ice quench must fail with dust');
s4 = runSteps(4, [['set_temp', 85], ['add_powder'], ['add_powder'], ['add_powder'], ['add_powder'], ['cool_slow']]);
assert(s4.cooling === 'slow' && s4.solved, 'Stage 4: hot saturated + slow cool must grow crystal');
ok('Stage 4《培育蓝晶》: solubility curve + quench dust vs slow recrystallization verified');

// Stage 5: 焰色试烧 + 错误装填失败 + 正确三色(Cu/Sr/Na)发射通关
let s5 = runSteps(5, [
  ['test_salt', 'Cu'], ['test_salt', 'Sr'], ['test_salt', 'Na'], ['test_salt', 'K'],
  ['load_slot', { index: 0, saltId: 'Na' }],
  ['load_slot', { index: 1, saltId: 'Sr' }],
  ['load_slot', { index: 2, saltId: 'Cu' }],
  ['launch']
]);
assert(!s5.solved, 'Stage 5: wrong order must not solve');
s5 = runSteps(5, [
  ['load_slot', { index: 0, saltId: 'Cu' }],
  ['load_slot', { index: 1, saltId: 'Sr' }],
  ['load_slot', { index: 2, saltId: 'Na' }],
  ['launch']
]);
assert(s5.solved, 'Stage 5: Cu/Sr/Na must solve');
ok('Stage 5《焰色烟花》: flame test colors + 3-ring firework shell verification passed');

// Stage 6: 同金属 0V + 塑料 0V + 单颗柠檬电压不足 + Cu/Zn 2 颗串联点亮
let s6 = runSteps(6, [['set_left', 'Cu'], ['set_right', 'Cu'], ['set_lemons', 3]]);
assert(s6.totalV === 0 && !s6.solved, 'Stage 6: same metal must be 0V');
s6 = runSteps(6, [['set_left', 'Plastic'], ['set_right', 'Zn'], ['set_lemons', 3]]);
assert(s6.totalV === 0 && !s6.solved, 'Stage 6: plastic must be 0V');
s6 = runSteps(6, [['set_left', 'Cu'], ['set_right', 'Zn'], ['set_lemons', 1]]);
assert(s6.totalV > 0.8 && s6.totalV < 1.2 && !s6.solved, 'Stage 6: 1 lemon ~0.92V below 1.8V');
s6 = runSteps(6, [['set_left', 'Cu'], ['set_right', 'Zn'], ['set_lemons', 2]]);
assert(s6.totalV >= 1.8 && s6.bulbLit && s6.solved, 'Stage 6: 2 Cu-Zn lemons >= 1.8V must light bulb');
ok('Stage 6《柠檬点灯》: electrode activity gap + series voltage addition verified');

// Stage 7: 生锈直浸蓝液受阻 + 盐水加剧生锈 + 酸洗除锈再浸蓝液镀红铜通关
let s7 = runSteps(7, [['select_bath', 'cuso4'], ['dip']]);
assert(!s7.solved && s7.copperPlate < 20, 'Stage 7: rusted nail must resist plating');
s7 = runSteps(7, [['select_bath', 'salt'], ['dip']]);
assert(!s7.solved && s7.rust >= 100, 'Stage 7: salt water must not clean rust');
s7 = runSteps(7, [['select_bath', 'acid'], ['dip'], ['select_bath', 'cuso4'], ['dip']]);
assert(s7.rust === 0 && s7.copperPlate === 100 && s7.solutionShift === 1 && s7.solved, 'Stage 7: acid derust + CuSO4 displacement must solve');
ok('Stage 7《铁钉镀铜》: acid oxide removal + Fe/Cu displacement verified');

console.log(`\n=== Day 02《巧手造物》7 关写实化学造物台逻辑验关：${pass} 通过，0 失败 ===`);
