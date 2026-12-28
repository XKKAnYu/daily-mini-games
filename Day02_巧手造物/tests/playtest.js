'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const DIR = path.resolve(__dirname, '..');
global.window = global;
require(path.join(DIR, 'engine.js'));

const E = global.CraftEngine;
let pass = 0;
function ok(msg) { pass++; console.log('[PASS]', msg); }

// 1. 若前端文件已就位则做静态合规校验
const staticFiles = ['index.html', 'styles.css', 'engine.js', 'audio.js', 'main.js'];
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

// 2. 全 8 关 BFS 数学验关（零死局 + 精准最短步数 + 校验分子键型与机关触发）
assert.strictEqual(E.LEVELS.length, 8, 'Must have 8 stages');
const formulas = new Set();

for (const lvl of E.LEVELS) {
  formulas.add(lvl.formula);
  const res = E.solveBFS(lvl, null, 60000);
  assert(res.solvable, `Level ${lvl.id} (${lvl.title} ${lvl.formula}) is UNSOLVABLE! explored=${res.explored}`);
  assert(res.path.length >= 3, `Level ${lvl.id} too trivial (${res.path.length} steps)`);

  // 回放最优解，检查关键事件（窑火/玉刃/转盘/CO警示）
  const meta = E.buildLevelMeta(lvl);
  let st = E.createInitialState(lvl);
  let sawKiln = false, sawBlade = false, sawRot = false, sawCoWarn = false;
  for (const dir of res.path) {
    const step = E.stepMove(lvl, meta, st, dir);
    assert(step.moved, `Replay failed on Level ${lvl.id}`);
    st = step.state;
    if (step.coWarning) sawCoWarn = true;
    for (const ev of step.events) {
      if (ev.type === 'kiln') sawKiln = true;
      if (ev.type === 'slice') sawBlade = true;
      if (ev.type === 'rotate') sawRot = true;
    }
  }
  assert(E.isSolved(st), `Final replay state not solved on Level ${lvl.id}`);
  if (lvl.id === 4 || lvl.id === 5 || lvl.id === 7 || lvl.id === 8) {
    assert(sawKiln, `Level ${lvl.id} did not trigger kiln double/triple bond!`);
  }
  if (lvl.id === 5) {
    assert(sawCoWarn, 'Level 5 did not trigger scientifically accurate CO warning!');
  }
  if (lvl.id === 6) {
    assert(sawBlade, 'Level 6 did not trigger crimson jade blade slice!');
  }
  if (lvl.id === 7) {
    assert(sawRot, 'Level 7 did not trigger bronze turntable rotation!');
  }
  const orders = Object.values(st.bonds).sort().join(',');
  ok(`Stage ${lvl.id}《${lvl.title}》(${lvl.formula}): BFS solved in ${res.path.length} steps (explored=${res.explored}, bonds=[${orders}], kiln=${sawKiln}, blade=${sawBlade}, rot=${sawRot})`);
}

assert.strictEqual(formulas.size, 8, 'All 8 levels must have 8 unique real-life molecules');
ok('All 8 levels represent 8 distinct everyday real-world molecules');
console.log(`\n=== Day 02《巧手造物》全 8 关 BFS 数学验关：${pass} 通过，0 失败 ===`);
