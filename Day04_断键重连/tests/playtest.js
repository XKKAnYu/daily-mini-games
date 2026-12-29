'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const DIR = path.resolve(__dirname, '..');
global.window = global;
require(path.join(DIR, 'engine.js'));

const E = global.BondEngine;
let pass = 0;
function ok(msg) { pass++; console.log('[PASS]', msg); }

// 1. 静态合规检查（零跨目录相对路径、零外部 CDN、零禁用词）
const staticFiles = ['index.html', 'styles.css', 'audio.js', 'engine.js', 'renderer.js', 'main.js', 'foil_tarot.js'];
const horrorRe = /恐怖|惊悚|鬼|血腥|死亡|吓人|暗黑|惊魂/;
for (const fn of staticFiles) {
  const fp = path.join(DIR, fn);
  assert(fs.existsSync(fp), 'Missing file: ' + fn);
  const txt = fs.readFileSync(fp, 'utf8');
  assert(!txt.includes('../'), 'Found ../ path in ' + fn);
  assert(!/https?:\/\//i.test(txt), 'Found external URL in ' + fn);
  assert(!horrorRe.test(txt), 'Found forbidden word in ' + fn);
}
ok('Static compliance clean across all 7 Day 04 files');

function findBondIdx(st, a, b) {
  return st.bonds.findIndex(x => (x.a === a && x.b === b) || (x.a === b && x.b === a));
}

// 2. Stage 1: 2 H2O2 -> 2 H2O + O2 (slice O-O x2, H-O x1, reconnect O=O + 2 H2O)
{
  const st = E.createStageState(1);
  assert(!st.solved);
  assert(E.sliceBond(st, findBondIdx(st, 1, 2)).ok); // O1-O2
  assert(E.sliceBond(st, findBondIdx(st, 5, 6)).ok); // O5-O6
  assert(E.sliceBond(st, findBondIdx(st, 2, 3)).ok); // O2-H3
  assert(E.sliceBond(st, findBondIdx(st, 6, 7)).ok); // O6-H7
  assert(E.tryConnect(st, 1, 3).ok); // H0-O1-H3 (H2O #1)
  assert(E.tryConnect(st, 5, 7).ok); // H4-O5-H7 (H2O #2)
  const o2Res = E.tryConnect(st, 2, 6); // O2=O6 (greedy double bond!)
  assert(o2Res.ok && o2Res.newOrder === 2);
  E.recomputeMetrics(st);
  assert.strictEqual(st.solved, true);
  assert(st.netDeltaH < -150, 'H2O2 decomposition must be exothermic: ' + st.netDeltaH);
  ok(`Stage 1《伤口白泡泡》: 2 H2O2 -> 2 H2O + O2 solved, ΔH=${st.netDeltaH} kJ/mol`);
}

// 3. Stage 2: Isomerism CH3-O-CH3 -> CH3-CH2-OH (DME must NOT pass; Ethanol MUST pass)
{
  const st = E.createStageState(2);
  assert.strictEqual(E.analyzeMolecules(st).counts.DME, 1);
  assert.strictEqual(st.solved, false);
  assert(E.sliceBond(st, findBondIdx(st, 0, 4)).ok); // break C0-O4
  assert(E.sliceBond(st, findBondIdx(st, 5, 8)).ok); // break C5-H8
  assert(E.tryConnect(st, 0, 5).ok); // C0-C5
  assert(E.tryConnect(st, 4, 8).ok); // O4-H8 (-OH!)
  E.recomputeMetrics(st);
  assert.strictEqual(E.analyzeMolecules(st).counts.ETHANOL, 1);
  assert.strictEqual(st.solved, true);
  ok('Stage 2《装不住的酒精灯》: exact topological isomer check (DME blocked -> Ethanol solved)');
}

// 4. Stage 3: 2 HCl + NaClO -> H2O + NaCl + Cl2
{
  const st = E.createStageState(3);
  assert(E.sliceBond(st, findBondIdx(st, 0, 1)).ok); // H0-Cl1
  assert(E.sliceBond(st, findBondIdx(st, 2, 3)).ok); // H2-Cl3
  assert(E.sliceBond(st, findBondIdx(st, 4, 5)).ok); // Na4-O5
  assert(E.sliceBond(st, findBondIdx(st, 5, 6)).ok); // O5-Cl6
  assert(E.tryConnect(st, 5, 0).ok); // O-H
  assert(E.tryConnect(st, 5, 2).ok); // H2O
  assert(E.tryConnect(st, 4, 1).ok); // NaCl
  assert(E.tryConnect(st, 3, 6).ok); // Cl-Cl!
  E.recomputeMetrics(st);
  assert.strictEqual(st.solved, true);
  ok('Stage 3《浴室毒气拆弹》: 7-atom conservation forces Cl2 formation');
}

// 5. Stage 4: CH4 + 2 O2 -> CO2 + 2 H2O (ΔH = -802 kJ/mol exact!)
{
  const st = E.createStageState(4);
  [1, 2, 3, 4].forEach(h => assert(E.sliceBond(st, findBondIdx(st, 0, h)).ok));
  // Double bonds take 2 slices each!
  assert(E.sliceBond(st, findBondIdx(st, 5, 6)).ok);
  assert(E.sliceBond(st, findBondIdx(st, 5, 6)).ok);
  assert(E.sliceBond(st, findBondIdx(st, 7, 8)).ok);
  assert(E.sliceBond(st, findBondIdx(st, 7, 8)).ok);
  assert.strictEqual(E.tryConnect(st, 0, 5).newOrder, 2); // C=O
  assert.strictEqual(E.tryConnect(st, 0, 6).newOrder, 2); // O=C=O
  assert(E.tryConnect(st, 7, 1).ok && E.tryConnect(st, 7, 2).ok); // H2O #1
  assert(E.tryConnect(st, 8, 3).ok && E.tryConnect(st, 8, 4).ok); // H2O #2
  E.recomputeMetrics(st);
  assert.strictEqual(st.solved, true);
  assert.strictEqual(st.netDeltaH, -802, 'Exact textbook enthalpy must be -802 kJ/mol, got ' + st.netDeltaH);
  ok(`Stage 4《灶火的能量差价》: CH4 + 2 O2 -> CO2 + 2 H2O exact ΔH=${st.netDeltaH} kJ/mol`);
}

// 6. Stage 5: N2 + 3 H2 -> 2 NH3 (Catalyst Pad strictly required to cut N≡N!)
{
  const st = E.createStageState(5);
  // Outside catalyst pad: N≡N MUST deflect!
  const blocked = E.sliceBond(st, findBondIdx(st, 0, 1));
  assert.strictEqual(blocked.ok, false);
  assert.strictEqual(blocked.reason, 'need_catalyst_n2');
  // Move N2 onto catalyst pad (0, 92)
  st.atoms[0].x = -36; st.atoms[0].y = 92;
  st.atoms[1].x = 36;  st.atoms[1].y = 92;
  assert(E.sliceBond(st, findBondIdx(st, 0, 1)).ok); // 3 -> 2
  assert(E.sliceBond(st, findBondIdx(st, 0, 1)).ok); // 2 -> 1
  assert(E.sliceBond(st, findBondIdx(st, 0, 1)).ok); // 1 -> 0
  assert(E.sliceBond(st, findBondIdx(st, 2, 3)).ok);
  assert(E.sliceBond(st, findBondIdx(st, 4, 5)).ok);
  assert(E.sliceBond(st, findBondIdx(st, 6, 7)).ok);
  [2, 3, 4].forEach(h => assert(E.tryConnect(st, 0, h).ok));
  [5, 6, 7].forEach(h => assert(E.tryConnect(st, 1, h).ok));
  E.recomputeMetrics(st);
  assert.strictEqual(st.solved, true);
  ok('Stage 5《空气里的铁锁链》: N≡N catalyst gate & 2 NH3 synthesis verified');
}

// 7. Stage 6: 3 CH2=CH2 + 2 Anchors -> [A]-(CH2)6-[A] (zero-exception valence polymerization!)
{
  const st = E.createStageState(6);
  // Outside catalyst pad: C=C #1 refuses slice
  assert.strictEqual(E.sliceBond(st, findBondIdx(st, 2, 3)).ok, false);
  // Move all 3 monomers through catalyst pad (0, 108) and crack 1 string of each C=C
  [[2, 3], [8, 9], [14, 15]].forEach(([c1, c2]) => {
    st.atoms[c1].x = -25; st.atoms[c1].y = 108;
    st.atoms[c2].x = 25;  st.atoms[c2].y = 108;
    const res = E.sliceBond(st, findBondIdx(st, c1, c2));
    assert(res.ok && res.remainingOrder === 1);
  });
  // Link A0 - C2 - C3 - C8 - C9 - C14 - C15 - A1
  assert(E.tryConnect(st, 0, 2).ok);
  assert(E.tryConnect(st, 3, 8).ok);
  assert(E.tryConnect(st, 9, 14).ok);
  assert(E.tryConnect(st, 15, 1).ok);
  E.recomputeMetrics(st);
  assert.strictEqual(E.totalUnsaturated(st), 0);
  assert.strictEqual(st.solved, true);
  ok('Stage 6《气体织成保鲜膜》: 3-monomer catalyzed addition polymerization verified (0 unsaturated)');
}

console.log(`\n=== Day 04《断键重连：万物分子局》真 L3 化学全 6 关验收：${pass} 通过，0 失败 ===`);
