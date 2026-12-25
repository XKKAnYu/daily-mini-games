'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

// 1. 校验 GitHub Pages 必需文件
assert(fs.existsSync(path.join(ROOT, 'index.html')), 'Missing root index.html');
assert(fs.existsSync(path.join(ROOT, '.nojekyll')), 'Missing .nojekyll');
assert(fs.existsSync(path.join(ROOT, '.gitignore')), 'Missing .gitignore');
assert(fs.existsSync(path.join(ROOT, 'games_manifest.js')), 'Missing games_manifest.js');

// 2. 加载并校验 games_manifest.js 中每一天游戏的真实入口
global.window = global;
require(path.join(ROOT, 'games_manifest.js'));
const games = window.DAILY_GAMES;
assert(Array.isArray(games) && games.length >= 1, 'DAILY_GAMES must contain at least 1 game');

for (const g of games) {
  const playPath = path.resolve(ROOT, g.playUrl);
  assert(fs.existsSync(playPath), `Missing playUrl target for ${g.day}: ${g.playUrl}`);
  if (g.reportUrl) {
    const repPath = path.resolve(ROOT, g.reportUrl);
    assert(fs.existsSync(repPath), `Missing reportUrl target for ${g.day}: ${g.reportUrl}`);
  }
  console.log(`[OK] ${g.day} 《${g.title}》 -> ${g.playUrl}`);
}

// 3. 自动运行所有 DayXX 目录下的 tests/playtest.js
const entries = fs.readdirSync(ROOT, { withFileTypes: true });
for (const e of entries) {
  if (!e.isDirectory() || !/^Day\d+/i.test(e.name)) continue;
  const pt = path.join(ROOT, e.name, 'tests', 'playtest.js');
  if (fs.existsSync(pt)) {
    console.log(`\n--- Running ${e.name}/tests/playtest.js ---`);
    execFileSync(process.execPath, [pt], { stdio: 'inherit' });
  }
}

console.log(`\n=== 《每天一个小游》公网发布前总检通过：共 ${games.length} 款在线小游就绪 ===`);
