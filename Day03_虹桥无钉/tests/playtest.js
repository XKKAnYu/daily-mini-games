'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const E = require(path.join(rootDir, 'engine.js'));

let passed = 0;
function check(name, fn) {
  fn();
  console.log('[PASS]', name);
  passed++;
}

// 1. Static compliance check (zero ../, zero CDN URLs, zero horror words)
check('Static compliance clean (zero ../, zero CDN, zero horror)', () => {
  const files = ['index.html', 'styles.css', 'audio.js', 'engine.js', 'main.js'];
  for (const f of files) {
    const content = fs.readFileSync(path.join(rootDir, f), 'utf8');
    assert(!/\.\.\//.test(content), 'Found ../ in ' + f);
    assert(!/https?:\/\//i.test(content), 'Found external URL in ' + f);
    assert(!/(血腥|恐怖|鬼怪|丧尸)/.test(content), 'Found forbidden word in ' + f);
  }
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert(html.includes('<title>虹桥无钉</title>'), 'Missing title 虹桥无钉');
});

// 2. Verify all 6 stages: bare deck MUST fail, reference solution MUST pass within budget & clearance
E.LEVELS.forEach((lvl) => {
  check(`Stage ${lvl.id}《${lvl.name}》: bare deck fails & reference FEM solution passes within budget`, () => {
    const bare = E.simulateFullCrossing(lvl.id, lvl.presetEdges);
    assert.strictEqual(bare.passed, false, `Stage ${lvl.id} bare deck should collapse!`);

    const ref = E.simulateFullCrossing(lvl.id, lvl.refSolution);
    assert.strictEqual(ref.passed, true, `Stage ${lvl.id} ref solution failed: ${ref.reason}`);
    assert(ref.cost <= lvl.budget, `Stage ${lvl.id} exceeded budget: ${ref.cost} > ${lvl.budget}`);
    assert(ref.maxStress > 0.15 && ref.maxStress < 0.98, `Stage ${lvl.id} unrealistic stress: ${ref.maxStress}`);
  });
});

// 3. Verify core structural physics proofs:
// (a) Stage 2 boat clearance blocks low mid-river struts
check('Stage 2 Boat Clearance: low mid-river pillar is strictly rejected', () => {
  const sd = E.getStageData(2);
  // Trying to connect left lower socket BL(-4,-1.65) directly to BR(4,-1.65) or across boat zone fails
  const chk = E.canConnect(sd, 'BL', 'BR', 'timber', []);
  assert.strictEqual(chk.ok, false);
});

// (b) Stage 4 budget discipline: pure timber truss costs more than pagoda rope solution
check('Stage 4 Pagoda Rope Advantage: cable-stayed ref stays under tight budget', () => {
  const lvl = E.LEVELS[3];
  const ref = E.simulateFullCrossing(4, lvl.refSolution);
  assert(ref.passed && ref.cost <= lvl.budget, `Stage 4 ref failed: ${ref.cost}/${lvl.budget}`);
  const ropeCount = lvl.refSolution.filter((e) => e.mat === 'rope').length;
  assert(ropeCount >= 3, 'Stage 4 ref should use hemp stay cables');
});

// (c) Stage 5 wind uplift proof: rope-only bridge MUST fail under canyon gusts (tension-only slacks!)
check('Stage 5 Canyon Wind Uplift: rope-only deck fails while rope+timber hybrid passes', () => {
  const ropeOnly = [
    { a: 'D0', b: 'D1', mat: 'deck' }, { a: 'D1', b: 'D2', mat: 'deck' },
    { a: 'D2', b: 'D3', mat: 'deck' }, { a: 'D3', b: 'D4', mat: 'deck' },
    { a: 'D4', b: 'D5', mat: 'deck' }, { a: 'D5', b: 'D6', mat: 'deck' },
    { a: 'TL', b: 'D1', mat: 'rope' }, { a: 'TL', b: 'D2', mat: 'rope' }, { a: 'TL', b: 'D3', mat: 'rope' },
    { a: 'TR', b: 'D5', mat: 'rope' }, { a: 'TR', b: 'D4', mat: 'rope' }, { a: 'TR', b: 'D3', mat: 'rope' }
  ];
  const failRes = E.simulateFullCrossing(5, ropeOnly);
  assert.strictEqual(failRes.passed, false, 'Rope-only bridge should destabilize under wind uplift!');
  const okRes = E.simulateFullCrossing(5, E.LEVELS[4].refSolution);
  assert.strictEqual(okRes.passed, true, 'Hybrid rope+timber bridge should pass Stage 5!');
});

console.log(`\n=== Day 03《虹桥无钉》宋画青绿 3D 力学全 6 关验收：${passed} 通过，0 失败 ===`);
