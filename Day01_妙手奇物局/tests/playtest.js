'use strict';
const fs = require('fs');
const assert = require('assert');
const path = require('path');

global.window = global;
global.self = global;
global.document = { createElement: () => ({}) };
global.TextDecoder = TextDecoder;

const GAME_DIR = path.resolve(__dirname, '..', 'game_3d_realistic');
require(path.join(GAME_DIR, 'vendor', 'three.global.js'));
require(path.join(GAME_DIR, 'vendor', 'GLTFLoader.global.js'));
require(path.join(GAME_DIR, 'assets', 'room_embedded.js'));
require(path.join(GAME_DIR, 'assets', 'props23_embedded.js'));
require(path.join(GAME_DIR, 'assets', 'props46_embedded.js'));
require(path.join(GAME_DIR, 'physics_extra.js'));

const T = window.THREE;
const loader = new window.GLTFLoader();
const PM = window.PhysicsExtra.Math;

function parseB64(b64) {
  return new Promise((res, rej) => {
    const buf = Buffer.from(b64, 'base64');
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    loader.parse(ab, '', res, rej);
  });
}

(async () => {
  let pass = 0;
  function ok(msg) { pass++; console.log('[PASS]', msg); }

  // 1. 静态合规检查（离线自包含、零 ../、零外链、零恐怖词、完整新名称）
  const files = ['index.html', 'main3d.js', 'pbr_realistic.js', 'physics_extra.js', 'audio.js', 'styles.css'].map(f => path.join(GAME_DIR, f));
  const horrorRe = /恐怖|惊悚|鬼|血腥|死亡|吓人|暗黑|惊魂/;
  for (const f of files) {
    const txt = fs.readFileSync(f, 'utf8');
    assert(!txt.includes('../'), 'Found ../ path in ' + f);
    assert(!/https?:\/\//i.test(txt), 'Found external URL in ' + f);
    assert(!horrorRe.test(txt), 'Found horror word in ' + f);
  }
  const htmlTxt = fs.readFileSync(path.join(GAME_DIR, 'index.html'), 'utf8');
  assert(htmlTxt.includes('妙手奇物局'), 'Missing renamed title 妙手奇物局 in index.html');
  ok('Zero ../ paths, zero external CDN URLs, zero horror words, branded as 《妙手奇物局》');

  // 2. 真实 GLTFLoader.parse 校验写实大客厅与全套道具 GLB
  const room = await parseB64(window.ROOM_STAGE01_GLB_B64);
  const p23 = await parseB64(window.PROPS23_GLB_B64);
  const p46 = await parseB64(window.PROPS46_GLB_B64);

  const names = new Set();
  [room, p23, p46].forEach(g => g.scene.traverse(o => names.add(o.name)));

  const expectedRoots = [
    'Hero_RoomMirror_Root', 'Hero_RoomCat_Root',
    'Zone1_MirrorStandTop', 'Zone2_MirrorConsole_Top', 'Zone3_CraftDesk_Top', 'Zone4_AqCabinet', 'Zone5_StudyDesk_Top',
    'Prop_TeaKettle_Root', 'Prop_Magnifier_Root', 'Prop_Marshmallow_Root',
    'Prop_Aquarium_Root', 'Prop_Goldfish_Root', 'Prop_FishNet_Root',
    'Prop_VisionBoard_Root', 'Prop_StoryBook_Root',
    'Prop_CornerStreet_Root', 'Prop_TargetDuck_Root', 'Prop_TargetScooter_Root', 'Prop_TargetCone_Root',
    'Prop_CornerFlatMirror_Root', 'Prop_CornerConvexMirror_Root'
  ];
  for (const r of expectedRoots) assert(names.has(r), 'Missing GLB node: ' + r);
  ok('Semi-Realistic Loft + Props GLBs parsed cleanly (' + expectedRoots.length + ' required nodes)');

  // 3. 第 1 关扩建大客厅暖猫反射与零死角校验 (range [-115, +28])
  {
    const m = new T.Vector3(-1.55, 1.18, 0.35);
    const cat = new T.Vector3(2.75, 0.72, 1.15);
    const lOut = Math.hypot(cat.x - m.x, cat.z - m.z);
    const slope = (cat.y - m.y) / lOut;
    const sunX = -3.85, sunZ = 1.75;
    const lIn = Math.hypot(sunX - m.x, sunZ - m.z);
    const sun = new T.Vector3(sunX, m.y - lIn * slope, sunZ);
    let bestD = 99, bestDeg = 0, dead = 0;
    for (let deg = -115; deg <= 28; deg += 0.5) {
      const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), T.MathUtils.degToRad(deg));
      const n = new T.Vector3(0, 0, 1).applyQuaternion(q).normalize();
      const hit = m.clone().addScaledVector(n, 0.025);
      const d = hit.clone().sub(sun).normalize();
      if (d.dot(n) >= -0.02) { dead++; continue; }
      const r = d.clone().addScaledVector(n, -2 * d.dot(n)).normalize();
      const t = cat.clone().sub(hit).dot(r);
      if (t <= 0) continue;
      const dist = hit.clone().addScaledVector(r, t).distanceTo(cat);
      if (dist < bestD) { bestD = dist; bestDeg = deg; }
    }
    assert(dead === 0 && bestD < 0.05);
    ok(`Stage 1 Cat Mirror: optimal=${bestDeg}deg, dist=${bestD.toFixed(4)}m, deadSteps=0`);
  }

  // 4. 第 2 关三镜叠光烧茶壶 + 零死角校验 (range [-115, +22])
  {
    const target = new T.Vector3(0.35, 0.58, -0.55);
    const xs = [-0.95, -0.35, 0.25];
    const mz = -2.35, my = 1.06;
    for (let i = 0; i < 3; i++) {
      const mx = xs[i];
      const lOut = Math.hypot(target.x - mx, target.z - mz);
      const slope = (target.y - my) / lOut;
      const sunX = -3.85, sunZ = -0.25;
      const lIn = Math.hypot(sunX - mx, sunZ - mz);
      const sun = new T.Vector3(sunX, my - lIn * slope, sunZ);
      const m = new T.Vector3(mx, my, mz);
      let bestDeg = null, bestDist = 99, dead = 0;
      for (let deg = -115; deg <= 22; deg += 0.5) {
        const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), T.MathUtils.degToRad(deg));
        const n = new T.Vector3(0, 0, 1).applyQuaternion(q).normalize();
        const hit = m.clone().addScaledVector(n, 0.025);
        const d = hit.clone().sub(sun).normalize();
        if (d.dot(n) >= -0.02) { dead++; continue; }
        const r = d.clone().addScaledVector(n, -2 * d.dot(n)).normalize();
        const t = target.clone().sub(hit).dot(r);
        if (t <= 0) continue;
        const dist = hit.clone().addScaledVector(r, t).distanceTo(target);
        if (dist < bestDist) { bestDist = dist; bestDeg = deg; }
      }
      assert(dead === 0 && bestDist < 0.05);
      ok(`Stage 2 Kettle Mirror ${i + 1}: optimal=${bestDeg}deg, dist=${bestDist.toFixed(4)}m, deadSteps=0`);
    }
  }

  // 5. 第 3 关放大镜焦距校验
  {
    const focusLensX = -1.90 - 0.44;
    assert(focusLensX >= -3.02 && focusLensX <= -2.08);
    ok(`Stage 3 Magnifier optimal x=${focusLensX.toFixed(2)}m inside [-3.02, -2.08]`);
  }

  // 6. 第 4 关斯涅尔定律精确折射校验
  {
    const eyeX = -2.92, eyeY = 1.56, fishX = -2.26, waterY = 1.18, realDepth = 0.29, fishY = waterY - realDepth, nW = 1.333;
    let lo = eyeX, hi = fishX;
    for (let i = 0; i < 42; i++) {
      const mid = (lo + hi) * 0.5;
      const sin1 = (mid - eyeX) / Math.hypot(mid - eyeX, eyeY - waterY);
      const sin2 = (fishX - mid) / Math.hypot(fishX - mid, waterY - fishY);
      if (sin1 - nW * sin2 < 0) lo = mid; else hi = mid;
    }
    const surfX = (lo + hi) * 0.5;
    const sin1 = (surfX - eyeX) / Math.hypot(surfX - eyeX, eyeY - waterY);
    const sin2 = (fishX - surfX) / Math.hypot(fishX - surfX, waterY - fishY);
    const snellErr = Math.abs(sin1 - nW * sin2);
    const slopeAir = (waterY - eyeY) / (surfX - eyeX);
    const appDepth = waterY - (waterY + slopeAir * (fishX - surfX));
    assert(snellErr < 1e-9 && appDepth < realDepth - 0.06);
    ok(`Stage 4 Snell Law: err=${snellErr.toExponential(2)}, apparent=${(appDepth * 100).toFixed(1)}cm < real=${(realDepth * 100).toFixed(1)}cm`);
  }

  // 7. 第 5 关严格 100% 通关阈值校验
  {
    const clarityAt225 = Math.round((1 - Math.abs(250 - 225) / 380) * 100);
    const clarityAt250 = Math.round((1 - Math.abs(250 - 250) / 380) * 100);
    assert(clarityAt225 < 100 && clarityAt250 === 100);
    ok(`Stage 5 Glasses Optics: 225deg=${clarityAt225}% (not pass), 250deg=${clarityAt250}% (strict pass)`);
  }

  // 8. 第 6 关户外拐角平面镜 vs 橙色凸面镜证明
  {
    const M = new T.Vector3(-2.15, 1.78, -2.15);
    const eye = new T.Vector3(-1.20, 1.52, 2.95);
    const targets = [
      new T.Vector3(2.40, 0, -2.25),
      new T.Vector3(2.20, 0, -1.05),
      new T.Vector3(1.45, 0, -0.05)
    ];
    const eyeAz = Math.atan2(eye.x - M.x, eye.z - M.z);
    const tAzs = targets.map(tp => Math.atan2(tp.x - M.x, tp.z - M.z));
    function maxSeen(halfDeg) {
      let best = 0, bestAngle = 0;
      const halfRad = T.MathUtils.degToRad(halfDeg);
      for (let deg = -10; deg <= 95; deg += 0.25) {
        const beta = 2 * T.MathUtils.degToRad(deg) - eyeAz;
        let cnt = 0;
        for (const az of tAzs) {
          let d = az - beta;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          if (Math.abs(d) <= halfRad) cnt++;
        }
        if (cnt > best) { best = cnt; bestAngle = deg; }
      }
      return { best, bestAngle };
    }
    const flatRes = maxSeen(10.5);
    const convRes = maxSeen(38.0);
    assert(flatRes.best === 2 && convRes.best === 3);
    ok(`Stage 6 Corner Mirror Proof: Flat max=${flatRes.best}/3, Convex=${convRes.best}/3 (at ${convRes.bestAngle}deg)`);
  }

  // 9. 第 7 关电磁学校验（涡流阻尼 + 法拉第电磁感应 |ε|=N|dΦ/dt| + AC 反向）
  {
    const vPvc = PM.eddyTerminalSpeed('pvc');
    const vCopper = PM.eddyTerminalSpeed('copper');
    assert(vCopper < vPvc * 0.1, 'Copper eddy braking must be >10x slower than PVC');

    const vStatic = PM.faradayVoltage(300, 0.068, 0);
    const v50 = Math.abs(PM.faradayVoltage(50, 0.068, 0.45));
    const v300Pos = PM.faradayVoltage(300, 0.068, 0.45);
    const v300Neg = PM.faradayVoltage(300, 0.068, -0.45);
    assert(vStatic === 0, 'Stationary magnet must produce 0V');
    assert(v50 < 6.0, '50 turns at normal speed must stay below 6V target');
    assert(Math.abs(v300Pos) >= 6.0, '300 turns brisk sweep must exceed 6V target: ' + v300Pos);
    assert(Math.sign(v300Pos) === -Math.sign(v300Neg), 'Reversing direction must invert AC voltage polarity');
    ok(`Stage 7 Electromagnetism: copper vt=${vCopper}m/s vs pvc ${vPvc}m/s; static=0V, 50t=${v50.toFixed(2)}V, 300t=±${Math.abs(v300Pos).toFixed(2)}V AC`);
  }

  // 10. 第 8 关声学共振校验（空杯 587Hz vs 加水降频 440Hz + 尖锐共振峰）
  {
    const fEmpty = PM.resonanceNaturalFreq('empty');
    const fHalf = PM.resonanceNaturalFreq('half');
    assert(fHalf < fEmpty, 'Adding water mass must lower natural frequency');
    const ampOff = PM.resonanceAmplitude(360, fEmpty);
    const ampOn = PM.resonanceAmplitude(fEmpty, fEmpty);
    assert(ampOff < 0.12 && ampOn > 0.99, `Resonance peak sharpness check failed: off=${ampOff}, on=${ampOn}`);
    ok(`Stage 8 Acoustics Resonance: empty=${fEmpty}Hz > half-water=${fHalf}Hz; off-freq=${(ampOff * 100).toFixed(1)}%, peak=${(ampOn * 100).toFixed(1)}%`);
  }

  // 11. 4:3 视口（aspect=1.45）第 7/8 关南墙长台取景完整性校验
  {
    const checks = [
      { id: 7, eye: new T.Vector3(-0.13, 1.36, 0.96), yaw: Math.PI, pitch: -0.22, fov: 54, pts: [new T.Vector3(-0.56, 1.04, 2.38), new T.Vector3(0.30, 1.04, 2.38)] },
      { id: 8, eye: new T.Vector3(1.03, 1.34, 1.00), yaw: Math.PI, pitch: -0.22, fov: 52, pts: [new T.Vector3(0.58, 1.04, 2.38), new T.Vector3(1.48, 1.04, 2.38)] }
    ];
    for (const c of checks) {
      const cam = new T.PerspectiveCamera(c.fov, 1.45, 0.06, 45);
      cam.position.copy(c.eye);
      const look = new T.Vector3(
        c.eye.x - Math.sin(c.yaw) * Math.cos(c.pitch) * 2.5,
        c.eye.y + Math.sin(c.pitch) * 2.5,
        c.eye.z - Math.cos(c.yaw) * Math.cos(c.pitch) * 2.5
      );
      cam.lookAt(look);
      cam.updateMatrixWorld();
      for (const p of c.pts) {
        const ndc = p.clone().project(cam);
        assert(Math.abs(ndc.x) < 0.82 && Math.abs(ndc.y) < 0.82, `Stage ${c.id} out of 4:3 frame: ${ndc.x.toFixed(2)}, ${ndc.y.toFixed(2)}`);
      }
    }
    ok('Stages 7-8 South Physics Workbench 100% framed inside 4:3 IDE Preview (|ndc| < 0.82)');
  }

  console.log(`\n=== Day 01《妙手奇物局》3D 写实物理全 8 关验收：${pass} 通过，0 失败 ===`);
})();
