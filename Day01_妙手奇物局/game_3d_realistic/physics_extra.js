/**
 * 《妙手奇物局》南墙写实物理实验长台 + 第 7/8 关非光学硬核物理引擎
 * - 永久共存于扩建阳光大客厅南墙（X ∈ [-0.76, +1.66], Z = 2.38，面向 -Z 客厅中央），与 1~5 关零碰撞！
 * - 第 7 关《隔空来电》：电磁学（红铜管楞次涡流缓降 + 法拉第电磁感应 |ε|=N|dΦ/dt| 交流发电）
 * - 第 8 关《震碎高脚杯》：声学共振（实时克拉尼驻波沙画 + 驱动受迫共振振幅曲线 + 水晶杯碎裂）
 */
(function (root) {
  'use strict';

  const THREE = root.THREE;

  // 纯数学物理内核导出（方便 Node playtest 零 DOM 精确验收！）
  const PhysicsMath = {
    // 第 7 关：红铜管涡流阻尼速度 & 法拉第感应电动势
    eddyTerminalSpeed: function (tubeType) {
      if (tubeType === 'copper') return 0.14; // 厚壁纯铜管强涡流制动力，缓慢悬降
      return 3.8; // PVC / 玻璃非导体，几乎自由落体
    },
    faradayVoltage: function (turns, magX, magVel) {
      // 磁通 Φ(x) = Φ0 * exp(-x^2 / (2*sigma^2))，感应电动势 ε = -N * dΦ/dx * v
      const sigma = 0.068;
      const dPhiDx = -(magX / (sigma * sigma)) * Math.exp(-(magX * magX) / (2 * sigma * sigma));
      // 标定系数：300匝 + 正常舒适拖速(0.20~0.35 m/s) 轻松飙到 6.2~10.8V (>6V)；50匝就算狂拉也 <4V；静止=0V
      const volt = -turns * dPhiDx * magVel * 0.0115;
      return Math.max(-12, Math.min(12, volt));
    },

    // 第 8 关：受迫阻尼振子共振振幅曲线 A(f) ∈ (0, 1]
    resonanceNaturalFreq: function (waterMode) {
      return waterMode === 'half' ? 440 : 587;
    },
    resonanceAmplitude: function (freq, f0) {
      const r = freq / f0;
      const zeta = 0.018; // Q ≈ 27.8，真实水晶高脚杯尖锐共振峰
      const denom = Math.sqrt((1 - r * r) * (1 - r * r) + (2 * zeta * r) * (2 * zeta * r));
      return Math.min(1, (2 * zeta) / Math.max(1e-5, denom));
    }
  };

  function createSouthPhysicsBench(scene, PBR, Audio, onWinCallback, onTelemetryCallback) {
    const benchRoot = new THREE.Group();
    benchRoot.name = 'South_Physics_Workbench_Root';
    // 放置在南墙正中宽阔空位：X=0.45, Z=2.38，整体旋转 180° 使局部 +Z 面向客厅玩家，+X 在屏幕右侧！
    benchRoot.position.set(0.45, 0.0, 2.38);
    benchRoot.rotation.y = Math.PI;
    scene.add(benchRoot);

    // 高级写实多通道 PBR 材质工厂（接入全屋统一胡桃木/拉丝黄铜/锻打红铜/粗陶石板贴图，彻底消除塑料感！）
    const maps = (PBR && PBR.getWorkshopMaps) ? PBR.getWorkshopMaps() : null;
    const matWalnut = new THREE.MeshStandardMaterial({
      color: maps ? '#ffffff' : '#6b472d',
      map: maps ? maps.walnut.map : null,
      bumpMap: maps ? maps.walnut.bumpMap : null,
      bumpScale: 0.009,
      roughness: 0.38, metalness: 0.04, envMapIntensity: 0.75
    });
    const matOakAccent = new THREE.MeshStandardMaterial({
      color: maps ? '#ffffff' : '#b88856',
      map: maps ? maps.oakWood.map : null,
      bumpMap: maps ? maps.oakWood.bumpMap : null,
      bumpScale: 0.008,
      roughness: 0.44, metalness: 0.03, envMapIntensity: 0.65
    });
    const matDarkSteel = new THREE.MeshStandardMaterial({
      color: '#29323d',
      bumpMap: maps ? maps.brushed : null,
      roughnessMap: maps ? maps.brushed : null,
      bumpScale: 0.004,
      roughness: 0.30, metalness: 0.86, envMapIntensity: 1.25
    });
    const matBrass = new THREE.MeshStandardMaterial({
      color: '#dfb050',
      bumpMap: maps ? maps.brushed : null,
      roughnessMap: maps ? maps.brushed : null,
      bumpScale: 0.004,
      roughness: 0.22, metalness: 0.92, envMapIntensity: 1.60
    });
    const matCopper = new THREE.MeshStandardMaterial({
      color: '#cf7342',
      bumpMap: maps ? maps.hammered : null,
      roughnessMap: maps ? maps.brushed : null,
      bumpScale: 0.006,
      roughness: 0.24, metalness: 0.92, envMapIntensity: 1.55
    });
    const matGlass = new THREE.MeshStandardMaterial({
      color: '#e6f6ff', transparent: true, opacity: 0.24, roughness: 0.05,
      metalness: 0.14, envMapIntensity: 1.75,
      side: THREE.DoubleSide, depthWrite: false
    });
    const matCrystal = new THREE.MeshStandardMaterial({
      color: '#f5fcff', transparent: true, opacity: 0.44, roughness: 0.04,
      metalness: 0.16, envMapIntensity: 1.95,
      side: THREE.DoubleSide, depthWrite: false
    });
    const matAcousticCloth = new THREE.MeshStandardMaterial({
      color: '#1e2530',
      bumpMap: maps ? maps.linen.bumpMap : null,
      bumpScale: 0.015,
      roughness: 0.92, metalness: 0.04, envMapIntensity: 0.25
    });
    const matRedMag = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.28, metalness: 0.48, envMapIntensity: 1.1 });
    const matBlueMag = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.28, metalness: 0.48, envMapIntensity: 1.1 });
    const matSlate = new THREE.MeshStandardMaterial({
      color: '#202b3b',
      bumpMap: maps ? maps.plaster : null,
      bumpScale: 0.005,
      roughness: 0.56, metalness: 0.22, envMapIntensity: 0.65
    });

    function addAoPad(parent, x, y, z, rx, rz, op) {
      if (!PBR || !PBR.makeSoftShadowDisc) return;
      const d = PBR.makeSoftShadowDisc(rx, rz, op || 0.72);
      d.position.set(x, y, z);
      parent.add(d);
    }

    function addPlinthDetails(parent, w, d) {
      // 底座黄铜倒角镶边 + 四角黄铜机加工螺丝，瞬间拉满精密仪器质感！
      const trimMat = matBrass;
      const tFront = new THREE.Mesh(new THREE.BoxGeometry(w + 0.014, 0.009, 0.009), trimMat);
      tFront.position.set(0, 0.022, d * 0.5);
      const tBack = tFront.clone(); tBack.position.z = -d * 0.5;
      const tLeft = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.009, d + 0.014), trimMat);
      tLeft.position.set(-w * 0.5, 0.022, 0);
      const tRight = tLeft.clone(); tRight.position.x = w * 0.5;
      parent.add(tFront, tBack, tLeft, tRight);
      const boltGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.006, 6);
      [-1, 1].forEach(function (sx) {
        [-1, 1].forEach(function (sz) {
          const bolt = new THREE.Mesh(boltGeo, matBrass);
          bolt.position.set(sx * (w * 0.5 - 0.032), 0.025, sz * (d * 0.5 - 0.032));
          parent.add(bolt);
        });
      });
    }

    // ---------------------------------------------------------
    // 0. 2.42m 宽写实胡桃木+黄铜滚边物理实验长台（Y = 0..0.76m，完美容纳 7/8 两关）
    // ---------------------------------------------------------
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.055, 0.66), matWalnut);
    tableTop.position.set(0, 0.735, 0);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    tableTop.name = 'SouthBench_TableTop';
    benchRoot.add(tableTop);

    const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.014, 0.675), matBrass);
    brassTrim.position.set(0, 0.71, 0);
    benchRoot.add(brassTrim);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.085, 0.54), matWalnut);
    apron.position.set(0, 0.665, 0);
    apron.castShadow = true;
    benchRoot.add(apron);

    [-1.08, 0.0, 1.08].forEach(function (lx) {
      [-0.25, 0.25].forEach(function (lz) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.71, 14), matDarkSteel);
        leg.position.set(lx, 0.355, lz);
        leg.castShadow = true;
        benchRoot.add(leg);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.03, 14), matBrass);
        foot.position.set(lx, 0.015, lz);
        benchRoot.add(foot);
      });
    });

    // 南墙复古工坊护墙板：深胡桃木雕花边框 + 暗墨绿工坊呢绒背板 + 黄铜双线压条（彻底告别刺眼斑马条纹，对齐封面复古格调！）
    const matWorkshopFelt = new THREE.MeshStandardMaterial({
      color: '#20332b',
      bumpMap: maps ? maps.linen.bumpMap : null,
      bumpScale: 0.014,
      roughness: 0.92, metalness: 0.02, envMapIntensity: 0.25
    });
    const backOuterFrame = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.12, 0.030), matWalnut);
    backOuterFrame.position.set(0, 1.32, -0.362);
    backOuterFrame.receiveShadow = true;
    benchRoot.add(backOuterFrame);

    const backFelt = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.98, 0.020), matWorkshopFelt);
    backFelt.position.set(0, 1.32, -0.348);
    backFelt.receiveShadow = true;
    benchRoot.add(backFelt);

    // 精致黄铜内嵌双线饰框 + 中央深胡桃木竖隔柱（将第 7 电磁区与第 8 声学区优雅分屏！）
    [
      [0, 1.80, -0.336, 2.42, 0.010, 0.010],
      [0, 0.84, -0.336, 2.42, 0.010, 0.010],
      [-1.205, 1.32, -0.336, 0.010, 0.96, 0.010],
      [ 1.205, 1.32, -0.336, 0.010, 0.96, 0.010]
    ].forEach(function (f) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(f[3], f[4], f[5]), matBrass);
      m.position.set(f[0], f[1], f[2]);
      benchRoot.add(m);
    });
    const centerPillar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 1.02, 0.032), matWalnut);
    centerPillar.position.set(0, 1.32, -0.340);
    centerPillar.castShadow = true;
    benchRoot.add(centerPillar);

    const wallShelf = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.038, 0.16), matWalnut);
    wallShelf.position.set(0, 1.88, -0.29);
    wallShelf.castShadow = true;
    wallShelf.receiveShadow = true;
    const shelfTrim = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.012, 0.166), matBrass);
    shelfTrim.position.set(0, 1.86, -0.29);
    benchRoot.add(wallShelf, shelfTrim);

    // 去掉多余的点光源（改由全局主阳光 + PMREM 环境反射照亮，大幅削减 Windows WebGL 着色器编译卡顿！）

    // benchRoot.position.x = 0.45, rotation.y = PI => worldX = 0.45 - localX
    //   localX = +0.58 => worldX = -0.13 (Zone 7 电磁学)
    //   localX = -0.58 => worldX = +1.03 (Zone 8 声学共振)

    // ---------------------------------------------------------
    // 第 7 关装置：《隔空来电》电磁学（涡流铜管 + 法拉第线圈发电）
    // ---------------------------------------------------------
    const s7Group = new THREE.Group();
    s7Group.name = 'Stage7_Electromagnetism_Root';
    s7Group.position.set(0.58, 0.762, 0.0);
    benchRoot.add(s7Group);

    // 底座铭牌板 + 倒角黄铜包边螺丝 + 仪器接触阴影
    const s7Plinth = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.024, 0.52), matSlate);
    s7Plinth.position.set(0, 0.012, 0);
    s7Plinth.castShadow = true;
    s7Plinth.receiveShadow = true;
    s7Group.add(s7Plinth);
    addPlinthDetails(s7Group, 1.04, 0.52);
    addAoPad(s7Group, -0.34, 0.025, 0, 0.11, 0.11, 0.78);
    addAoPad(s7Group, 0.16, 0.025, 0, 0.30, 0.10, 0.70);
    addAoPad(s7Group, 0.06, 0.025, -0.14, 0.15, 0.08, 0.72);
    addAoPad(s7Group, 0.34, 0.025, -0.12, 0.08, 0.08, 0.72);

    // 7A 左侧：楞次涡流竖直落管实验塔 (local x = -0.34)
    const s7TowerX = -0.34;
    const s7BaseCol = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.028, 24), matBrass);
    s7BaseCol.position.set(s7TowerX, 0.032, 0);
    s7Group.add(s7BaseCol);

    const s7Post = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.54, 12), matDarkSteel);
    s7Post.position.set(s7TowerX - 0.085, 0.29, -0.04);
    s7Group.add(s7Post);

    const s7TopArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.03), matBrass);
    s7TopArm.position.set(s7TowerX - 0.035, 0.54, -0.02);
    s7Group.add(s7TopArm);

    // 3 种材质管（塑料 PVC / 透明玻璃 / 厚壁红铜管，正面留出清晰剖视窗口直面玩家看磁铁缓降！）
    const s7TubeGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.44, 28, 1, true, 0.46, Math.PI * 2 - 0.92);
    const s7TubePvcMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
    const s7TubeGlassMat = matGlass.clone();
    s7TubeGlassMat.opacity = 0.34;
    const s7TubeCopperMat = new THREE.MeshStandardMaterial({ color: '#d0743f', roughness: 0.24, metalness: 0.88, side: THREE.DoubleSide });
    const s7TubeMesh = new THREE.Mesh(s7TubeGeo, s7TubeCopperMat);
    s7TubeMesh.position.set(s7TowerX, 0.265, 0);
    s7TubeMesh.rotation.y = 0;
    s7Group.add(s7TubeMesh);

    // 落管内的圆柱强磁铁（红 N 上 / 蓝 S 下）
    const s7DropMag = new THREE.Group();
    const s7DropN = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.032, 20), matRedMag);
    s7DropN.position.y = 0.016;
    const s7DropS = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.032, 20), matBlueMag);
    s7DropS.position.y = -0.016;
    s7DropMag.add(s7DropN, s7DropS);
    s7DropMag.position.set(s7TowerX, 0.48, 0);
    s7Group.add(s7DropMag);

    // 红铜管内壁感应涡流发光光环（3 圈橙金色光环 + 向上楞次阻力箭头）
    const s7EddyRings = [0, 1, 2].map(function () {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(0.048, 0.0045, 10, 28),
        new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.0 })
      );
      m.rotation.x = Math.PI / 2;
      m.position.set(s7TowerX, 0.3, 0);
      s7Group.add(m);
      return m;
    });
    const s7LenzArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.020, 0.065, 14),
      new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.0 })
    );
    s7LenzArrow.position.set(s7TowerX, 0.54, 0);
    s7Group.add(s7LenzArrow);

    // 7B 右侧：法拉第电磁感应滑轨 + 铜线圈 + 实时指针交流电压表 + 钨丝灯泡 (local x = +0.16)
    const s7GenX = 0.16;
    const s7RailY = 0.15;
    [-0.026, 0.026].forEach(function (rz) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.58, 10), matBrass);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(s7GenX, s7RailY - 0.042, rz);
      s7Group.add(rail);
    });
    [-0.28, 0.28].forEach(function (rx) {
      const endStop = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.12, 0.09), matDarkSteel);
      endStop.position.set(s7GenX + rx, 0.08, 0);
      s7Group.add(endStop);
    });

    // 铜线绕组线圈（3 种匝数对应不同视觉厚度的多层漆包铜线！）
    const s7CoilCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.056, 0.15, 28, 1, true),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.35, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    s7CoilCore.rotation.z = Math.PI / 2;
    s7CoilCore.position.set(s7GenX, s7RailY, 0);
    s7Group.add(s7CoilCore);

    const s7CoilRings = [];
    for (let i = 0; i < 18; i++) {
      const t = (i / 17) - 0.5;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.0052, 10, 28), matCopper);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(s7GenX + t * 0.135, s7RailY, 0);
      s7Group.add(ring);
      s7CoilRings.push(ring);
    }
    const s7CoilOuterLayer = [];
    for (let i = 0; i < 16; i++) {
      const t = (i / 15) - 0.5;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.0055, 10, 28), matCopper);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(s7GenX + t * 0.125, s7RailY, 0);
      ring.visible = false;
      s7Group.add(ring);
      s7CoilOuterLayer.push(ring);
    }

    // 可左右滑动穿过线圈的条形强磁铁 + 3D 磁感线光环
    const s7SlideMag = new THREE.Group();
    s7SlideMag.name = 'Stage7_SlideMagnet';
    const magBodyN = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.075, 20), matRedMag);
    magBodyN.rotation.z = Math.PI / 2;
    magBodyN.position.x = 0.0375;
    const magBodyS = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.075, 20), matBlueMag);
    magBodyS.rotation.z = Math.PI / 2;
    magBodyS.position.x = -0.0375;
    const magHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.055, 12), matBrass);
    magHandle.position.set(0, 0.045, 0);
    s7SlideMag.add(magBodyN, magBodyS, magHandle);

    // 4 圈 3D 磁感线（可视化磁场切割线圈！）
    const s7FieldLoops = [];
    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI;
      const loop = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.0022, 8, 36),
        new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.42 })
      );
      loop.scale.set(1.35, 0.65, 1);
      loop.rotation.x = ang;
      s7SlideMag.add(loop);
      s7FieldLoops.push(loop);
    }
    s7SlideMag.position.set(s7GenX - 0.16, s7RailY, 0);
    s7Group.add(s7SlideMag);

    // 交流指针式电压表（Canvas 动态表盘 + 真实 3D 摆动红针！）
    const s7MeterCanvas = document.createElement('canvas');
    s7MeterCanvas.width = 256; s7MeterCanvas.height = 170;
    const s7MeterTex = new THREE.CanvasTexture(s7MeterCanvas);
    s7MeterTex.colorSpace = THREE.SRGBColorSpace;
    let lastMeterKey = '';
    function drawVoltMeter(volt, turns) {
      const mKey = volt.toFixed(1) + '|' + turns;
      if (mKey === lastMeterKey) return;
      lastMeterKey = mKey;
      const g = s7MeterCanvas.getContext('2d');
      g.fillStyle = '#fffbeb';
      g.fillRect(0, 0, 256, 170);
      g.strokeStyle = '#92400e';
      g.lineWidth = 6;
      g.strokeRect(4, 4, 248, 162);
      // 刻度弧 (-10V .. 0 .. +10V)
      g.beginPath();
      g.arc(128, 134, 88, Math.PI * 1.15, Math.PI * 1.85);
      g.strokeStyle = '#334155';
      g.lineWidth = 4;
      g.stroke();
      // ±6V 绿色达标区
      g.beginPath();
      g.arc(128, 134, 88, Math.PI * 1.15, Math.PI * 1.29);
      g.strokeStyle = '#16a34a'; g.lineWidth = 8; g.stroke();
      g.beginPath();
      g.arc(128, 134, 88, Math.PI * 1.71, Math.PI * 1.85);
      g.strokeStyle = '#16a34a'; g.lineWidth = 8; g.stroke();
      g.fillStyle = '#0f172a';
      g.font = 'bold 18px Consolas, monospace';
      g.textAlign = 'center';
      g.fillText('-10V', 42, 74);
      g.fillText('0V', 128, 40);
      g.fillText('+10V', 214, 74);
      g.fillStyle = Math.abs(volt) >= 6.0 ? '#15803d' : '#b45309';
      g.font = 'bold 26px Consolas, monospace';
      g.fillText((volt >= 0 ? '+' : '') + volt.toFixed(1) + ' V', 128, 114);
      g.fillStyle = '#475569';
      g.font = 'bold 14px "Microsoft YaHei", sans-serif';
      g.fillText('AC 交流电压 · ' + turns + ' 匝', 128, 154);
      // 指针
      const clamped = Math.max(-10, Math.min(10, volt));
      const a = Math.PI * 1.5 + (clamped / 10) * (Math.PI * 0.35);
      g.beginPath();
      g.moveTo(128, 134);
      g.lineTo(128 + Math.cos(a) * 78, 134 + Math.sin(a) * 78);
      g.strokeStyle = '#dc2626';
      g.lineWidth = 4.5;
      g.stroke();
      g.beginPath();
      g.arc(128, 134, 7, 0, Math.PI * 2);
      g.fillStyle = '#1e293b';
      g.fill();
      s7MeterTex.needsUpdate = true;
    }
    drawVoltMeter(0, 50);

    // 线圈左右黄铜法兰挡板 + 真实 3D 弯曲绝缘导线（把线圈、电压表与灯泡物理连通！）
    [-0.075, 0.075].forEach(function (fx) {
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.080, 0.080, 0.008, 28), matBrass);
      flange.rotation.z = Math.PI / 2;
      flange.position.set(s7GenX + fx, s7RailY, 0);
      flange.castShadow = true;
      s7Group.add(flange);
    });
    const wireMatRed = new THREE.MeshStandardMaterial({ color: '#c84b31', roughness: 0.42, metalness: 0.25 });
    const wireMatDark = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.30 });
    const wireCurve1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s7GenX - 0.06, s7RailY + 0.065, -0.02),
      new THREE.Vector3(s7GenX - 0.08, 0.25, -0.08),
      new THREE.Vector3(s7GenX - 0.10, 0.29, -0.12)
    ]);
    const wireCurve2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s7GenX + 0.06, s7RailY + 0.065, -0.02),
      new THREE.Vector3(s7GenX + 0.13, 0.24, -0.09),
      new THREE.Vector3(s7GenX + 0.18, 0.29, -0.12)
    ]);
    const wireCurve3 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s7GenX - 0.01, 0.33, -0.13),
      new THREE.Vector3(s7GenX + 0.08, 0.28, -0.14),
      new THREE.Vector3(s7GenX + 0.15, 0.30, -0.12)
    ]);
    s7Group.add(
      new THREE.Mesh(new THREE.TubeGeometry(wireCurve1, 18, 0.0042, 8, false), wireMatRed),
      new THREE.Mesh(new THREE.TubeGeometry(wireCurve2, 18, 0.0042, 8, false), wireMatRed),
      new THREE.Mesh(new THREE.TubeGeometry(wireCurve3, 18, 0.0038, 8, false), wireMatDark)
    );

    const s7MeterBox = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.17, 0.085), matWalnut);
    s7MeterBox.position.set(s7GenX - 0.10, 0.37, -0.14);
    s7MeterBox.castShadow = true;
    const s7MeterTrim = new THREE.Mesh(new THREE.BoxGeometry(0.260, 0.180, 0.014), matBrass);
    s7MeterTrim.position.set(s7GenX - 0.10, 0.37, -0.100);
    const s7MeterPost = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.28, 14), matBrass);
    s7MeterPost.position.set(s7GenX - 0.10, 0.16, -0.14);
    s7Group.add(s7MeterBox, s7MeterTrim, s7MeterPost);
    const s7MeterFace = new THREE.Mesh(new THREE.PlaneGeometry(0.215, 0.138), new THREE.MeshBasicMaterial({ map: s7MeterTex }));
    s7MeterFace.position.set(s7GenX - 0.10, 0.37, -0.091);
    s7Group.add(s7MeterFace);

    // 封面左下同款：复古阶梯黄铜底座 + 高挑梨形琥珀爱迪生钨丝灯！
    const s7LegacyLampMeshes = [];
    const s7HunyuanLampMats = [];
    const s7BulbPost = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.038, 0.26, 20), matBrass);
    s7BulbPost.position.set(s7GenX + 0.18, 0.15, -0.12);
    s7BulbPost.castShadow = true;
    const s7BulbPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.024, 24), matWalnut);
    s7BulbPlinth.position.set(s7GenX + 0.18, 0.032, -0.12);
    s7Group.add(s7BulbPost, s7BulbPlinth);

    const s7BulbBase = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.048, 22), matBrass);
    s7BulbBase.position.set(s7GenX + 0.18, 0.305, -0.12);
    s7Group.add(s7BulbBase);

    // 螺旋发光暖金钨丝 + 支架（即使未点亮也能一眼看出复古爱迪生灯丝结构！）
    const s7BulbFilMat = new THREE.MeshStandardMaterial({
      color: '#ffd978', emissive: '#ff9500', emissiveIntensity: 0.25, roughness: 0.2
    });
    const s7BulbFil = new THREE.Group();
    s7BulbFil.position.set(s7GenX + 0.18, 0.388, -0.12);
    [-0.011, 0, 0.011].forEach(function (fx) {
      const fRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.072, 8), s7BulbFilMat);
      fRod.position.set(fx, 0, 0);
      s7BulbFil.add(fRod);
    });
    const fArc = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0024, 8, 18, Math.PI), s7BulbFilMat);
    fArc.position.y = 0.032;
    s7BulbFil.add(fArc);
    s7Group.add(s7BulbFil);
    s7LegacyLampMeshes.push(s7BulbPost, s7BulbPlinth, s7BulbBase, s7BulbFil);

    // 真实梨形复古爱迪生琥珀玻璃泡（LatheGeometry！）
    const edisonPts = [
      new THREE.Vector2(0.026, 0.000),
      new THREE.Vector2(0.028, 0.020),
      new THREE.Vector2(0.044, 0.052),
      new THREE.Vector2(0.056, 0.095),
      new THREE.Vector2(0.052, 0.132),
      new THREE.Vector2(0.032, 0.156),
      new THREE.Vector2(0.001, 0.165)
    ];
    const s7BulbGlassMat = new THREE.MeshStandardMaterial({
      color: '#ffe6b8', transparent: true, opacity: 0.34, roughness: 0.05,
      metalness: 0.14, emissive: '#ffb732', emissiveIntensity: 0.08, envMapIntensity: 1.9, depthWrite: false
    });
    const s7BulbGlass = new THREE.Mesh(new THREE.LatheGeometry(edisonPts, 28), s7BulbGlassMat);
    s7BulbGlass.position.set(s7GenX + 0.18, 0.324, -0.12);
    s7Group.add(s7BulbGlass);
    const s7BulbHaloMat = new THREE.MeshBasicMaterial({
      color: '#ffcf66', transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const s7BulbHalo = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), s7BulbHaloMat);
    s7BulbHalo.position.set(s7GenX + 0.18, 0.405, -0.12);
    s7Group.add(s7BulbHalo);

    // 导线连接 + 电流光珠
    const s7CurrentDots = [];
    for (let i = 0; i < 6; i++) {
      const d = new THREE.Mesh(
        new THREE.SphereGeometry(0.0075, 10, 8),
        new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0 })
      );
      s7Group.add(d);
      s7CurrentDots.push(d);
    }

    // ---------------------------------------------------------
    // 第 8 关装置：《震碎高脚杯》声学共振 + 克拉尼驻波沙画
    // ---------------------------------------------------------
    const s8Group = new THREE.Group();
    s8Group.name = 'Stage8_Acoustics_Root';
    s8Group.position.set(-0.58, 0.762, 0.0);
    benchRoot.add(s8Group);

    const s8Plinth = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.024, 0.52), matSlate);
    s8Plinth.position.set(0, 0.012, 0);
    s8Plinth.castShadow = true;
    s8Plinth.receiveShadow = true;
    s8Group.add(s8Plinth);
    addPlinthDetails(s8Group, 1.04, 0.52);
    addAoPad(s8Group, -0.35, 0.025, -0.02, 0.16, 0.15, 0.82);
    addAoPad(s8Group, 0.02, 0.025, -0.02, 0.09, 0.09, 0.72);
    addAoPad(s8Group, 0.35, 0.025, 0.02, 0.10, 0.10, 0.74);

    // 8A 左侧：精修复古胡桃木 Hi-Fi 信号发生器音箱（支持替换为混元 3.6 复古胡桃木黄铜号角音箱！）
    const s8LegacySpkGroup = new THREE.Group();
    s8Group.add(s8LegacySpkGroup);
    const s8SpkBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.22), matWalnut);
    s8SpkBox.position.set(-0.35, 0.175, -0.02);
    s8SpkBox.castShadow = true;
    s8SpkBox.receiveShadow = true;
    s8LegacySpkGroup.add(s8SpkBox);

    const s8SpkFrontPanel = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.255, 0.012), matAcousticCloth);
    s8SpkFrontPanel.position.set(-0.35, 0.175, 0.088);
    const s8SpkBezel = new THREE.Mesh(new THREE.BoxGeometry(0.228, 0.268, 0.008), matBrass);
    s8SpkBezel.position.set(-0.35, 0.175, 0.084);
    s8LegacySpkGroup.add(s8SpkBezel, s8SpkFrontPanel);

    // 4 枚机加工黄铜避震音箱脚垫 + 正面 2 枚滚花黄铜调频旋钮
    [-0.09, 0.09].forEach(function (fx) {
      [-0.08, 0.08].forEach(function (fz) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.016, 14), matBrass);
        foot.position.set(-0.35 + fx, 0.032, -0.02 + fz);
        s8LegacySpkGroup.add(foot);
      });
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.018, 18), matBrass);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(-0.35 + fx * 0.58, 0.115, 0.102);
      s8LegacySpkGroup.add(knob);
    });

    const s8SpkRim = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.010, 14, 36), matBrass);
    s8SpkRim.rotation.y = Math.PI / 2;
    s8SpkRim.position.set(-0.228, 0.195, -0.02);
    s8LegacySpkGroup.add(s8SpkRim);

    const s8SpkCone = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.038, 28), matDarkSteel);
    s8SpkCone.rotation.z = Math.PI / 2;
    s8SpkCone.position.set(-0.236, 0.195, -0.02);
    s8LegacySpkGroup.add(s8SpkCone);
    const s8DustCap = new THREE.Mesh(new THREE.SphereGeometry(0.020, 16, 12), matBrass);
    s8DustCap.scale.set(0.55, 1, 1);
    s8DustCap.position.set(-0.226, 0.195, -0.02);
    s8LegacySpkGroup.add(s8DustCap);

    // 频率数字 LED 显示屏
    const s8LedCanvas = document.createElement('canvas');
    s8LedCanvas.width = 256; s8LedCanvas.height = 96;
    const s8LedTex = new THREE.CanvasTexture(s8LedCanvas);
    s8LedTex.colorSpace = THREE.SRGBColorSpace;
    let lastLedKey = '';
    function drawFreqLed(freq, amp, f0) {
      const lKey = Math.round(freq) + '|' + Math.round(amp * 100) + '|' + f0;
      if (lKey === lastLedKey) return;
      lastLedKey = lKey;
      const g = s8LedCanvas.getContext('2d');
      g.fillStyle = '#0f172a';
      g.fillRect(0, 0, 256, 96);
      g.strokeStyle = amp > 0.88 ? '#22c55e' : '#38bdf8';
      g.lineWidth = 4;
      g.strokeRect(4, 4, 248, 88);
      g.fillStyle = amp > 0.88 ? '#4ade80' : '#38bdf8';
      g.font = 'bold 42px Consolas, monospace';
      g.textAlign = 'center';
      g.fillText(Math.round(freq) + ' Hz', 128, 52);
      g.fillStyle = '#cbd5e1';
      g.font = 'bold 16px "Microsoft YaHei", sans-serif';
      g.fillText('共振强度 ' + Math.round(amp * 100) + '% · 固有≈' + (amp > 0.7 ? f0 + 'Hz' : '???'), 128, 82);
      s8LedTex.needsUpdate = true;
    }
    drawFreqLed(360, 0.05, 587);
    const s8LedMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.195, 0.074), new THREE.MeshBasicMaterial({ map: s8LedTex }));
    s8LedMesh.position.set(-0.35, 0.238, 0.097);
    s8Group.add(s8LedMesh);

    // 4 道 3D 同心声波传播光环（从扬声器射向高脚杯！）
    const s8WaveRings = [0, 1, 2, 3].map(function (i) {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(0.065, 0.004, 10, 32),
        new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.45 })
      );
      m.rotation.y = Math.PI / 2;
      m.position.set(-0.20 + i * 0.08, 0.22, -0.02);
      s8Group.add(m);
      return m;
    });

    // 8B 中央：高脚杯声学木座 + LatheGeometry 雕刻水晶高脚杯 + 可选半杯水 (local x = +0.02)
    const s8Coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.014, 32), matWalnut);
    s8Coaster.position.set(0.02, 0.029, -0.02);
    s8Coaster.receiveShadow = true;
    const s8CoasterRim = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.0035, 10, 32), matBrass);
    s8CoasterRim.rotation.x = Math.PI / 2;
    s8CoasterRim.position.set(0.02, 0.036, -0.02);
    s8Group.add(s8Coaster, s8CoasterRim);

    const s8GlassGroup = new THREE.Group();
    s8GlassGroup.name = 'Stage8_WineGlass';
    s8GlassGroup.position.set(0.02, 0.036, -0.02);
    s8Group.add(s8GlassGroup);

    const glassPts = [
      new THREE.Vector2(0.001, 0.003),
      new THREE.Vector2(0.058, 0.003),
      new THREE.Vector2(0.056, 0.010),
      new THREE.Vector2(0.022, 0.016),
      new THREE.Vector2(0.0085, 0.024),
      new THREE.Vector2(0.0068, 0.132),
      new THREE.Vector2(0.014, 0.146),
      new THREE.Vector2(0.036, 0.160),
      new THREE.Vector2(0.056, 0.184),
      new THREE.Vector2(0.067, 0.218),
      new THREE.Vector2(0.069, 0.256),
      new THREE.Vector2(0.065, 0.294),
      new THREE.Vector2(0.057, 0.326),
      new THREE.Vector2(0.0545, 0.326),
      new THREE.Vector2(0.062, 0.294),
      new THREE.Vector2(0.0655, 0.256),
      new THREE.Vector2(0.063, 0.218),
      new THREE.Vector2(0.052, 0.186),
      new THREE.Vector2(0.032, 0.164),
      new THREE.Vector2(0.011, 0.152)
    ];
    const s8WineGlassMesh = new THREE.Mesh(new THREE.LatheGeometry(glassPts, 48), matCrystal);
    s8GlassGroup.add(s8WineGlassMesh);

    const s8GlassRimGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.0024, 12, 48),
      new THREE.MeshStandardMaterial({ color: '#f3d284', metalness: 0.92, roughness: 0.16, emissive: '#67e8f9', emissiveIntensity: 0.18 })
    );
    s8GlassRimGlow.rotation.x = Math.PI / 2;
    s8GlassRimGlow.position.y = 0.326;
    s8GlassGroup.add(s8GlassRimGlow);

    // 可选半杯清澈蓝水（加水增大质量 m，固有频率从 587Hz 降到 440Hz！）
    const s8WaterMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.059, 0.042, 0.075, 24),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1, depthWrite: false })
    );
    s8WaterMesh.position.y = 0.21;
    s8WaterMesh.visible = false;
    s8GlassGroup.add(s8WaterMesh);

    // 28 片水晶玻璃碎渣（共振满 100% 时晶莹四散！）
    const s8Shards = [];
    const shardGeo = new THREE.TetrahedronGeometry(0.018, 0);
    for (let i = 0; i < 28; i++) {
      const sm = new THREE.Mesh(shardGeo, matCrystal.clone());
      sm.visible = false;
      s8Group.add(sm);
      s8Shards.push({
        mesh: sm,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Vector3()
      });
    }

    // 8C 右侧：3D 克拉尼共振金属沙盘（360 颗金沙随频率实时自动排布成几何驻波花纹！）(local x = +0.34)
    const s8ChladniStand = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.11, 16), matBrass);
    s8ChladniStand.position.set(0.35, 0.075, 0.02);
    s8Group.add(s8ChladniStand);

    const s8ChladniPlateGroup = new THREE.Group();
    s8ChladniPlateGroup.position.set(0.35, 0.14, 0.02);
    // 稍微向玩家倾斜 28°，坐着平视也能清晰看到完整的克拉尼几何沙画！
    s8ChladniPlateGroup.rotation.x = 0.48;
    s8Group.add(s8ChladniPlateGroup);

    const s8PlateMesh = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.010, 0.25), matDarkSteel);
    s8PlateMesh.castShadow = true;
    s8PlateMesh.receiveShadow = true;
    const s8PlateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.264, 0.008, 0.264), matBrass);
    s8PlateFrame.position.y = -0.002;
    s8ChladniPlateGroup.add(s8PlateFrame, s8PlateMesh);

    const SAND_N = 360;
    const sandPos = new Float32Array(SAND_N * 3);
    const sandXY = new Float32Array(SAND_N * 2);
    function scatterS8Sand() {
      for (let i = 0; i < SAND_N; i++) {
        const sx = (Math.random() - 0.5) * 0.22;
        const sz = (Math.random() - 0.5) * 0.22;
        sandXY[i * 2] = sx;
        sandXY[i * 2 + 1] = sz;
        sandPos[i * 3] = sx;
        sandPos[i * 3 + 1] = 0.007;
        sandPos[i * 3 + 2] = sz;
      }
      if (sandGeo && sandGeo.attributes && sandGeo.attributes.position) {
        sandGeo.attributes.position.needsUpdate = true;
      }
    }
    const sandGeo = new THREE.BufferGeometry();
    sandGeo.setAttribute('position', new THREE.BufferAttribute(sandPos, 3));
    scatterS8Sand();
    const sandMat = new THREE.PointsMaterial({ color: '#fde68a', size: 0.011, sizeAttenuation: true });
    const s8SandPoints = new THREE.Points(sandGeo, sandMat);
    s8ChladniPlateGroup.add(s8SandPoints);

    // ---------------------------------------------------------
    // 运行时状态（第 7 / 8 关）
    // ---------------------------------------------------------
    const st = {
      // Stage 7
      s7Tube: 'copper',    // 'pvc' | 'glass' | 'copper'
      s7DropY: 0.48,
      s7DropV: 0,
      s7Dropping: false,
      s7DropTime: 0,
      s7LastDropDur: 0,
      s7Turns: 50,         // 50 | 150 | 300
      s7MagX: -0.18,
      s7MagSmoothX: -0.18,
      s7Volt: 0,
      s7DisplayVolt: 0,
      s7PeakVolt: 0,
      s7Charge: 0,         // 0..100 点亮持续能量条

      // Stage 8
      s8Water: 'empty',    // 'empty' (587Hz) | 'half' (440Hz)
      s8Freq: 360,         // 260..760 Hz
      s8Amp: 0,
      s8Stress: 0,         // 0..100 共振破杯进度
      s8Shattered: false,
      s8ToneActive: false
    };

    function resetStage(stageNum) {
      if (stageNum === 7) {
        st.s7Tube = 'copper';
        st.s7DropY = 0.48;
        st.s7DropV = 0;
        st.s7Dropping = false;
        st.s7DropTime = 0;
        st.s7LastDropDur = 0;
        st.s7Turns = 50;
        st.s7MagX = -0.18;
        st.s7MagSmoothX = -0.18;
        st.s7Volt = 0;
        st.s7DisplayVolt = 0;
        st.s7PeakVolt = 0;
        st.s7Charge = 0;
        applyS7VisualConfig();
      } else if (stageNum === 8) {
        st.s8Water = 'empty';
        st.s8Freq = 360;
        st.s8Amp = PhysicsMath.resonanceAmplitude(360, 587);
        st.s8Stress = 0;
        st.s8Shattered = false;
        st.s8ToneActive = false;
        s8WineGlassMesh.visible = true;
        s8GlassRimGlow.visible = true;
        s8WaterMesh.visible = false;
        s8Shards.forEach(function (s) { s.mesh.visible = false; });
        scatterS8Sand();
        if (Audio) Audio.stopResonanceTone();
        drawFreqLed(st.s8Freq, st.s8Amp, 587);
      }
    }

    function applyS7VisualConfig() {
      s7TubeMesh.material = st.s7Tube === 'copper' ? s7TubeCopperMat
        : (st.s7Tube === 'glass' ? s7TubeGlassMat : s7TubePvcMat);
      // 线圈匝数视觉密度变化（50匝疏单层 / 150匝密单层 / 300匝双层厚绕组！）
      s7CoilRings.forEach(function (r, idx) {
        r.visible = (st.s7Turns === 50) ? (idx % 3 === 0) : true;
      });
      s7CoilOuterLayer.forEach(function (r) {
        r.visible = (st.s7Turns === 300);
      });
      drawVoltMeter(st.s7DisplayVolt, st.s7Turns);
    }

    function dropS7Magnet() {
      st.s7DropY = 0.48;
      st.s7DropV = 0;
      st.s7Dropping = true;
      st.s7DropTime = 0;
      if (Audio) Audio.playPop(st.s7Tube === 'copper' ? 360 : 540);
    }

    function shatterS8Glass() {
      if (st.s8Shattered) return;
      st.s8Shattered = true;
      s8WineGlassMesh.visible = false;
      s8GlassRimGlow.visible = false;
      s8WaterMesh.visible = false;
      if (Audio) Audio.playGlassShatter();
      s8Shards.forEach(function (s, idx) {
        const a = (idx / s8Shards.length) * Math.PI * 2 + Math.random() * 0.4;
        const h = 0.16 + Math.random() * 0.17;
        s.pos.set(0.02 + Math.cos(a) * 0.055, h, -0.02 + Math.sin(a) * 0.055);
        s.vel.set(Math.cos(a) * (0.45 + Math.random() * 0.65), 0.35 + Math.random() * 0.65, Math.sin(a) * (0.45 + Math.random() * 0.65));
        s.rot.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
        s.mesh.position.copy(s.pos);
        s.mesh.scale.setScalar(0.75 + Math.random() * 0.7);
        s.mesh.visible = true;
      });
      if (onWinCallback) onWinCallback(8);
    }

    // ---------------------------------------------------------
    // 每帧 60fps 实时物理演化（即使玩家走去别的区域也能继续柔和运转！）
    // ---------------------------------------------------------
    let s7SparkCooldown = 0;
    function tick(dt, t, activeStage, showTheory, wonFlag) {
      // --- 第 7 关：涡流缓降 + 法拉第感应 ---
      if (st.s7Dropping) {
        st.s7DropTime += dt;
        const vt = PhysicsMath.eddyTerminalSpeed(st.s7Tube);
        const dragK = 9.8 / vt;
        st.s7DropV += (9.8 - dragK * st.s7DropV) * dt;
        st.s7DropY -= st.s7DropV * dt;
        if (st.s7DropY <= 0.068) {
          st.s7DropY = 0.068;
          st.s7Dropping = false;
          st.s7LastDropDur = st.s7DropTime;
          if (Audio) Audio.playPop(st.s7Tube === 'copper' ? 520 : 280);
        }
      }
      s7DropMag.position.y = st.s7DropY;
      const isCopperBraking = st.s7Dropping && st.s7Tube === 'copper';
      s7EddyRings.forEach(function (r, idx) {
        r.material.opacity = isCopperBraking ? (0.45 + 0.35 * Math.sin(t * 14 + idx * 1.4)) : 0.0;
        r.position.y = st.s7DropY + (idx - 1) * 0.042;
      });
      s7LenzArrow.material.opacity = isCopperBraking ? 0.88 : 0.0;
      s7LenzArrow.position.y = st.s7DropY + 0.075 + Math.sin(t * 10) * 0.008;

      // 法拉第感应：高响应跟随玩家拖速 dx/dt 计算真实瞬时感应电动势，避免双重滤波吃掉峰值！
      const prevX = st.s7MagSmoothX;
      const followK = Math.min(1, dt * 26);
      st.s7MagSmoothX += (st.s7MagX - st.s7MagSmoothX) * followK;
      const rawVel = (st.s7MagSmoothX - prevX) / Math.max(0.008, dt);
      const vel = Math.max(-0.95, Math.min(0.95, rawVel));
      s7SlideMag.position.x = s7GenX + st.s7MagSmoothX;
      s7FieldLoops.forEach(function (lp) {
        lp.visible = showTheory || activeStage === 7;
      });

      const rawV = PhysicsMath.faradayVoltage(st.s7Turns, st.s7MagSmoothX, vel);
      st.s7Volt = rawV;
      // 指针快速追踪峰值、缓慢回落，既真实显示正负交流摆动，又让人一眼看清冲破 6V！
      const meterK = Math.abs(rawV) > Math.abs(st.s7DisplayVolt) ? Math.min(1, dt * 32) : Math.min(1, dt * 7);
      st.s7DisplayVolt += (rawV - st.s7DisplayVolt) * meterK;
      const absV = Math.max(Math.abs(rawV), Math.abs(st.s7DisplayVolt));
      if (absV > st.s7PeakVolt) st.s7PeakVolt = absV;

      // 钨丝灯泡亮度与电能累积（300匝正常来回拉 2-3 下就能稳稳充满 100% 过关，换向停顿绝不掉进度！）
      const glowNorm = Math.min(1, Math.max(absV / 7.5, st.s7Charge / 125));
      s7BulbFilMat.emissiveIntensity = 0.05 + glowNorm * 4.8;
      s7BulbGlassMat.emissiveIntensity = glowNorm * 1.7;
      s7HunyuanLampMats.forEach(function (lm) {
        lm.emissiveIntensity = 0.04 + glowNorm * 1.65;
      });
      s7BulbHaloMat.opacity = glowNorm * 0.45;
      s7BulbHalo.scale.setScalar(0.85 + glowNorm * 0.65);

      s7CurrentDots.forEach(function (d, idx) {
        d.material.opacity = absV > 0.4 ? Math.min(0.95, absV * 0.25) : 0;
        const dir = st.s7DisplayVolt >= 0 ? 1 : -1;
        const phase = ((t * dir * (0.8 + absV * 0.35) + idx / s7CurrentDots.length) % 1 + 1) % 1;
        d.position.set(s7GenX - 0.04 + phase * 0.24, 0.23 + Math.sin(phase * Math.PI) * 0.08, -0.09);
      });

      if (activeStage === 7) {
        drawVoltMeter(st.s7DisplayVolt, st.s7Turns);
        if (s7SparkCooldown > 0) s7SparkCooldown -= dt;
        if (absV >= 6.0) {
          st.s7Charge = Math.min(100, st.s7Charge + dt * 260);
          if (s7SparkCooldown <= 0 && Audio) {
            Audio.playCoilSpark(absV);
            s7SparkCooldown = 0.20;
          }
          if (!wonFlag && st.s7Charge >= 100 && onWinCallback) {
            onWinCallback(7);
          }
        } else if (!wonFlag && absV < 0.4) {
          st.s7Charge = Math.max(0, st.s7Charge - dt * 2.5);
        }
      }

      // --- 第 8 关：声学共振 + 克拉尼沙画 ---
      const f0 = PhysicsMath.resonanceNaturalFreq(st.s8Water);
      st.s8Amp = PhysicsMath.resonanceAmplitude(st.s8Freq, f0);

      // 扬声器纸盆按声频微振 + 声波环前进
      const waveActive = (activeStage === 8 && !st.s8Shattered);
      s8SpkCone.position.x = -0.236 + (waveActive ? Math.sin(t * 36) * 0.005 : 0);
      s8WaveRings.forEach(function (r, idx) {
        r.visible = waveActive;
        if (waveActive) {
          const prog = (t * 1.45 + idx * 0.25) % 1;
          r.position.x = -0.21 + prog * 0.24;
          r.scale.setScalar(0.75 + prog * 0.72);
          r.material.opacity = (1 - prog) * (0.28 + st.s8Amp * 0.55);
          r.material.color.set(st.s8Amp > 0.88 ? '#22c55e' : '#38bdf8');
        }
      });

      // 水晶杯杯口真实椭圆形驻波剧烈形变！
      if (!st.s8Shattered) {
        const vib = waveActive ? (st.s8Amp * st.s8Amp * 0.14) : 0;
        const osc = Math.sin(t * 48);
        s8WineGlassMesh.scale.set(1 + osc * vib, 1, 1 - osc * vib);
        s8GlassRimGlow.scale.set(1 + osc * vib, 1 - osc * vib, 1);
        s8GlassRimGlow.material.color.set(st.s8Amp > 0.88 ? '#f97316' : '#7dd3fc');
        s8GlassRimGlow.material.opacity = 0.25 + st.s8Amp * 0.72;
      } else {
        // 玻璃碎渣真实重力弹跳
        s8Shards.forEach(function (s) {
          if (!s.mesh.visible) return;
          s.vel.y -= 4.2 * dt;
          s.pos.addScaledVector(s.vel, dt);
          if (s.pos.y < 0.032) {
            s.pos.y = 0.032;
            s.vel.y *= -0.32;
            s.vel.x *= 0.72;
            s.vel.z *= 0.72;
          }
          s.mesh.position.copy(s.pos);
          s.mesh.rotation.x += s.rot.x * dt;
          s.mesh.rotation.y += s.rot.y * dt;
        });
      }

      // 克拉尼驻波金属沙盘：
      // - 远离共振时（amp < 0.22）金沙保持均匀散铺仅轻微颤动；
      // - 越接近共振峰，交替对称/反对称 (n, m, sign) 驻波花纹（菱形/花瓣/双环/星芒）迅速清晰成型！
      if (activeStage === 8) {
        const modeList = [
          [1, 2, 1], [2, 3, -1], [1, 3, 1], [2, 4, 1], [3, 4, -1], [2, 5, 1]
        ];
        const modeIdx = Math.min(modeList.length - 1, Math.max(0, Math.floor((st.s8Freq - 260) / 84)));
        const nm = modeList[modeIdx];
        const nMode = nm[0], mMode = nm[1], sign = nm[2];
        const posAttr = sandGeo.attributes.position.array;
        const drive = st.s8Amp;
        for (let i = 0; i < SAND_N; i++) {
          let sx = sandXY[i * 2];
          let sz = sandXY[i * 2 + 1];
          if (drive < 0.20) {
            // 非共振区：保持自然散铺，只做极轻微原地微颤
            posAttr[i * 3] = sx;
            posAttr[i * 3 + 1] = 0.007 + Math.random() * 0.0012;
            posAttr[i * 3 + 2] = sz;
          } else {
            const nx = sx / 0.11;
            const nz = sz / 0.11;
            const zVal = Math.cos(nMode * Math.PI * nx * 0.5) * Math.cos(mMode * Math.PI * nz * 0.5)
                       + sign * Math.cos(mMode * Math.PI * nx * 0.5) * Math.cos(nMode * Math.PI * nz * 0.5);
            const mag = Math.abs(zVal);
            if (mag > 0.08) {
              const kick = mag * 0.026 * drive;
              sx += (Math.random() - 0.5) * kick;
              sz += (Math.random() - 0.5) * kick;
              sx = Math.max(-0.112, Math.min(0.112, sx));
              sz = Math.max(-0.112, Math.min(0.112, sz));
              sandXY[i * 2] = sx;
              sandXY[i * 2 + 1] = sz;
            }
            posAttr[i * 3] = sx;
            posAttr[i * 3 + 1] = 0.007 + (mag > 0.12 ? Math.random() * 0.006 * drive : 0);
            posAttr[i * 3 + 2] = sz;
          }
        }
        sandGeo.attributes.position.needsUpdate = true;

        drawFreqLed(st.s8Freq, st.s8Amp, f0);
        if (!st.s8Shattered) {
          if (Math.abs(st.s8Freq - f0) <= 4) {
            st.s8Stress = Math.min(100, st.s8Stress + dt * 58);
            if (st.s8Stress >= 100) shatterS8Glass();
          } else {
            st.s8Stress = Math.max(0, st.s8Stress - dt * 32);
          }
        }
      }

      if (activeStage >= 7 && onTelemetryCallback) {
        onTelemetryCallback(activeStage, st);
      }
    }

    return {
      root: benchRoot,
      state: st,
      dragMeshes: {
        s7Magnet: s7SlideMag
      },
      resetStage: resetStage,
      setS7Tube: function (tube) {
        st.s7Tube = tube;
        applyS7VisualConfig();
        dropS7Magnet();
      },
      setS7Turns: function (n) {
        st.s7Turns = n;
        applyS7VisualConfig();
      },
      setS7MagX: function (x) {
        st.s7MagX = Math.max(-0.22, Math.min(0.22, x));
      },
      dropS7Magnet: dropS7Magnet,
      setS8Water: function (w) {
        st.s8Water = w;
        st.s8Stress = 0;
        scatterS8Sand();
        if (st.s8Shattered) {
          st.s8Shattered = false;
          s8WineGlassMesh.visible = true;
          s8GlassRimGlow.visible = true;
          s8Shards.forEach(function (s) { s.mesh.visible = false; });
        }
        s8WaterMesh.visible = (w === 'half');
        if (Audio) Audio.playGlassPing(PhysicsMath.resonanceNaturalFreq(w));
      },
      setS8Freq: function (f, playSound) {
        st.s8Freq = Math.max(260, Math.min(760, Math.round(f)));
        if (playSound && Audio && !st.s8Shattered) {
          const f0 = PhysicsMath.resonanceNaturalFreq(st.s8Water);
          const amp = PhysicsMath.resonanceAmplitude(st.s8Freq, f0);
          Audio.setResonanceTone(st.s8Freq, 0.03 + amp * 0.065);
        }
      },
      applyHunyuanProps: function (hy) {
        if (!hy) return;
        if (hy.lamp) {
          s7LegacyLampMeshes.forEach(function (m) { m.visible = false; });
          const lampObj = hy.lamp;
          lampObj.name = 'Hunyuan_Stage7_EdisonLamp';
          lampObj.position.set(s7GenX + 0.18, 0.024, -0.12);
          lampObj.scale.setScalar(1.36);
          lampObj.traverse(function (c) {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
              if (c.material) {
                c.material = c.material.clone();
                c.material.envMapIntensity = 1.35;
                c.material.emissive = new THREE.Color('#ff9d28');
                c.material.emissiveIntensity = 0.05;
                s7HunyuanLampMats.push(c.material);
              }
            }
          });
          s7Group.add(lampObj);
          // 透明琥珀梨形玻璃泡精准套在真实 3D 钨丝架外围！
          s7BulbGlass.position.set(s7GenX + 0.18, 0.228, -0.12);
          s7BulbGlass.scale.set(1.06, 1.24, 1.06);
          s7BulbHalo.position.set(s7GenX + 0.18, 0.335, -0.12);
        }
        if (hy.coil) {
          const coilObj = hy.coil;
          coilObj.name = 'Hunyuan_Stage7_CoilTower';
          coilObj.position.set(s7GenX - 0.25, 0.024, -0.175);
          coilObj.scale.setScalar(0.92);
          coilObj.traverse(function (c) {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
              if (c.material) c.material.envMapIntensity = 1.35;
            }
          });
          s7Group.add(coilObj);
        }
        if (hy.speaker) {
          s8LegacySpkGroup.visible = false;
          const spkObj = hy.speaker;
          spkObj.name = 'Hunyuan_Stage8_HornSpeaker';
          spkObj.position.set(-0.36, 0.024, -0.02);
          spkObj.rotation.y = Math.PI / 2; // 旋压黄铜号角正对右侧 +X 水晶高脚杯！
          spkObj.scale.setScalar(1.02);
          spkObj.traverse(function (c) {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
              if (c.material) c.material.envMapIntensity = 1.25;
            }
          });
          s8Group.add(spkObj);
          // 将实时频率屏移到音箱与高脚杯之间的斜立胡桃木铭牌座上，绝不遮挡音箱边角与铜脚！
          const ledStand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.076, 0.014), matWalnut);
          ledStand.position.set(-0.20, 0.056, 0.165);
          ledStand.rotation.x = -0.34;
          s8Group.add(ledStand);
          s8LedMesh.position.set(-0.20, 0.058, 0.174);
          s8LedMesh.scale.setScalar(0.86);
          s8LedMesh.rotation.x = -0.34;
          s8WaveRings.forEach(function (r) { r.position.y = 0.242; });
        }
      },
      tick: tick
    };
  }

  root.PhysicsExtra = {
    Math: PhysicsMath,
    createSouthPhysicsBench: createSouthPhysicsBench
  };
})(typeof self !== 'undefined' ? self : this);
