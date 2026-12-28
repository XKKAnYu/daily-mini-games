'use strict';
const fs = require('fs');
const path = require('path');

const dir = path.resolve(__dirname, '..', 'Day01_妙手奇物局', 'game_3d_realistic');
const out = path.resolve(__dirname, '..', 'Day01_妙手奇物局', '妙手奇物局.html');

let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'styles.css'), 'utf8');
html = html.replace('<link rel="stylesheet" href="styles.css" />', '<style>\n' + css + '\n</style>');

const mapB64 = fs.readFileSync(path.join(dir, 'assets', 'loft_stage_map.jpg')).toString('base64');
html = html.replace('src="assets/loft_stage_map.jpg"', 'src="data:image/jpeg;base64,' + mapB64 + '"');

let firstScript = true;
html = html.replace(/<script\s+defer\s+src="([^"]+)"><\/script>/g, function (_, src) {
  const code = fs.readFileSync(path.join(dir, src), 'utf8').replace(/<\/script>/gi, '<\\/script>');
  const prefix = firstScript ? '<script>window.__OFFLINE_SINGLEFILE__ = true;</script>\n' : '';
  firstScript = false;
  return prefix + '<script>\n' + code + '\n</script>';
});

fs.writeFileSync(out, html, 'utf8');
console.log('[OK] Offline standalone HTML built:', (fs.statSync(out).size / 1048576).toFixed(2), 'MB ->', out);
