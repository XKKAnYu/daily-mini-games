'use strict';
const fs = require('fs');
const path = require('path');

const OPT_DIR = path.resolve(__dirname, '..', 'hunyuan_optimized');
const OUT_JS  = path.resolve(__dirname, '..', '..', 'game_3d_realistic', 'assets', 'hunyuan_embedded.js');

const MAP = {
  cat:       '01_ginger_cat_web.glb',
  kettle:    '02_copper_kettle_web.glb',
  mirror:    '03_brass_mirror_web.glb',
  lamp:      '15_brass_table_lamp_web.glb',
  coil:      '05_copper_coil_gen_web.glb',
  magnifier: '06_vintage_magnifier_web.glb',
  sofa:      '07_linen_sofa_web.glb',
  goldfish:  '08_goldfish_web.glb',
  book:      '09_vintage_storybook_web.glb',
  scooter:   '10_retro_scooter_web.glb',
  speaker:   '11_vintage_speaker_web.glb',
  duck:      '12_rubber_duck_web.glb',
  mallow:    '13_marshmallow_stand_web.glb',
  bookcase:  '14_vintage_bookcase_web.glb'
};

const out = {};
let totalBytes = 0;
for (const [key, fn] of Object.entries(MAP)) {
  const fp = path.join(OPT_DIR, fn);
  if (!fs.existsSync(fp)) {
    console.warn('[WARN] Missing:', fp);
    continue;
  }
  const buf = fs.readFileSync(fp);
  totalBytes += buf.length;
  out[key] = buf.toString('base64');
  console.log(`[PACK] ${key.padEnd(10)} <- ${fn} (${(buf.length / 1024).toFixed(1)} KB)`);
}

const js = 'window.HUNYUAN_PROPS_B64 = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(OUT_JS, js, 'utf8');
console.log(`\n[DONE] Packed ${Object.keys(out).length} models | raw=${(totalBytes / 1048576).toFixed(2)} MB | embedded.js=${(Buffer.byteLength(js) / 1048576).toFixed(2)} MB -> ${OUT_JS}`);
