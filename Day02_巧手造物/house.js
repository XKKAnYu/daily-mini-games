/**
 * 《巧手造物》V3 — 3D 多房间「巧手造物实验小屋」建筑与漫游架构（window.CraftHouse）
 * - 1 个实验 = 1 个专属主题房间，共 7 间通过木质拱门与中央日光走廊相连的真实 3D 房间！
 * - 支持「进入任意房间实验台（丝滑穿门移动相机）」与「小屋全景俯瞰（直接点击任意房间走过去）」
 */
(function (root) {
  'use strict';

  // 7 间独立实验房空间坐标布局（米）：
  // 北翼 4 间（z = -2.2）：房1 汽水调色室、房2 古法熬皂间、房3 石砖炭窑房、房4 静室养晶阁
  // 南翼/露台 3 间（z = +2.2）：房5 星空烟花露台、房6 柑橘电学角、房7 铜艺镀金间
  const ROOMS = [
    { id: 1, name: '一号房 · 酸碱汽水室', short: '汽水室', x: -4.5, z: -2.2, wallHex: 0x8f6b4a, lampHex: 0xffd79a, isNight: false, v3Ready: true },
    { id: 2, name: '二号房 · 古法熬皂间', short: '熬皂间', x: -1.5, z: -2.2, wallHex: 0x8a6445, lampHex: 0xffcfa0, isNight: false, v3Ready: false },
    { id: 3, name: '三号房 · 石砖炼炭房', short: '炼炭房', x:  1.5, z: -2.2, wallHex: 0x625a55, lampHex: 0xff9b5c, isNight: false, v3Ready: false },
    { id: 4, name: '四号房 · 静室养晶阁', short: '养晶阁', x:  4.5, z: -2.2, wallHex: 0x5c6876, lampHex: 0xcfe8ff, isNight: false, v3Ready: false },
    { id: 5, name: '五号房 · 星空烟花露台', short: '烟花露台', x: -3.0, z: 2.2, wallHex: 0x1b243b, lampHex: 0xffd280, isNight: true,  v3Ready: false },
    { id: 6, name: '六号房 · 柑橘电学角', short: '电学角', x:  0.0, z: 2.2, wallHex: 0x8b6a46, lampHex: 0xffe49e, isNight: false, v3Ready: false },
    { id: 7, name: '七号房 · 铜艺镀金间', short: '镀金间', x:  3.0, z: 2.2, wallHex: 0x735c49, lampHex: 0xffdfb0, isNight: false, v3Ready: false }
  ];

  function createHouse(scene, sharedMats) {
    const houseRoot = new THREE.Group();
    scene.add(houseRoot);

    const floorMat = new THREE.MeshStandardMaterial({
      map: sharedMats.walnutDiff,
      color: 0x6c4c33,
      roughness: 0.78,
      metalness: 0.04
    });
    const beamMat = new THREE.MeshStandardMaterial({
      map: sharedMats.walnutDiff,
      color: 0x452d1c,
      roughness: 0.84
    });
    const plasterWarm = new THREE.MeshStandardMaterial({ color: 0x9c8266, roughness: 0.92 });
    const stoneWall = new THREE.MeshStandardMaterial({ color: 0x6a635d, roughness: 0.94 });

    // Whole house timber floor (13m x 8.4m) with central sunlit walkway corridor at z=0
    const mainFloor = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.14, 8.2), floorMat);
    mainFloor.position.set(0, -0.82, 0);
    mainFloor.receiveShadow = true;
    houseRoot.add(mainFloor);

    // Central woven corridor runner rug connecting all 7 rooms!
    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 0.016, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x7a3426, roughness: 0.92 })
    );
    runner.position.set(0, -0.742, 0);
    runner.receiveShadow = true;
    houseRoot.add(runner);
    const runnerBorder = new THREE.Mesh(
      new THREE.BoxGeometry(11.44, 0.012, 1.16),
      new THREE.MeshStandardMaterial({ color: 0xc99a45, roughness: 0.75 })
    );
    runnerBorder.position.set(0, -0.744, 0);
    houseRoot.add(runnerBorder);

    const roomAnchors = {}; // id -> { room, benchTopY, workbenchGroup, clickPad, signMesh }
    const clickTargets = [];
    const southCutawayWalls = [];

    ROOMS.forEach(function (rm) {
      const rg = new THREE.Group();
      rg.position.set(rm.x, 0, rm.z);
      houseRoot.add(rg);

      const isNorth = rm.z < 0;
      const backZ = isNorth ? -1.45 : 1.45;
      const doorZ = isNorth ? 1.45 : -1.45;
      const wallM = rm.id === 3
        ? stoneWall
        : new THREE.MeshStandardMaterial({ map: sharedMats.walnutDiff, color: rm.wallHex, roughness: 0.86 });

      // Room back wall (Room 5 terrace has low stone balustrade; South rooms 6-7 hide cleanly in Overview cutaway!)
      if (rm.id === 5) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.85, 0.14), stoneWall);
        rail.position.set(0, -0.32, backZ);
        rg.add(rail);
      } else {
        const bWall = new THREE.Mesh(new THREE.BoxGeometry(2.92, 2.35, 0.10), wallM);
        bWall.position.set(0, 0.42, backZ);
        bWall.receiveShadow = true;
        rg.add(bWall);
        if (!isNorth) southCutawayWalls.push(bWall);

        // Warm sunlit window frame on Room 1 & Room 4 & Room 6 back-left wall
        if (rm.id === 1 || rm.id === 4 || rm.id === 6) {
          const winG = new THREE.Group();
          const winGlow = new THREE.Mesh(
            new THREE.PlaneGeometry(0.86, 0.92),
            new THREE.MeshBasicMaterial({ color: rm.id === 4 ? 0xdff2ff : 0xfff2cf })
          );
          winGlow.position.set(-0.88, 0.72, backZ + (isNorth ? 0.056 : -0.056));
          if (!isNorth) winGlow.rotation.y = Math.PI;
          winG.add(winGlow);
          // Wooden window frame + muntin crossbars
          const fz = backZ + (isNorth ? 0.068 : -0.068);
          const barV = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.94, 0.036), beamMat);
          barV.position.set(-0.88, 0.72, fz);
          const barH = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.036, 0.036), beamMat);
          barH.position.set(-0.88, 0.72, fz);
          const sill = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.09), beamMat);
          sill.position.set(-0.88, 0.25, fz);
          winG.add(barV, barH, sill);
          rg.add(winG);
          if (!isNorth) southCutawayWalls.push(winG);
        }
      }

      // Left & right low timber partition walls (cutaway height 1.55m so House Overview sees cleanly inside all 7 rooms!)
      [-1.44, 1.44].forEach(function (sx) {
        const sideW = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.65, 2.86), plasterWarm);
        sideW.position.set(sx, 0.08, 0);
        sideW.receiveShadow = true;
        rg.add(sideW);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.06, 2.92), beamMat);
        cap.position.set(sx, 0.92, 0);
        rg.add(cap);
      });

      // Corridor doorway wooden posts & room lintel sign (facing central walkway!)
      [-0.78, 0.78].forEach(function (px) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.65, 0.11), beamMat);
        post.position.set(px, 0.08, doorZ);
        rg.add(post);
      });
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.14, 0.14), beamMat);
      lintel.position.set(0, 0.88, doorZ);
      rg.add(lintel);

      // Room brass nameplate on doorway lintel (readable in Overview!)
      const signCanvas = document.createElement('canvas');
      signCanvas.width = 256; signCanvas.height = 64;
      const sctx = signCanvas.getContext('2d');
      sctx.fillStyle = rm.v3Ready ? '#3a230b' : '#251c15';
      sctx.fillRect(0, 0, 256, 64);
      sctx.strokeStyle = rm.v3Ready ? '#f5c767' : '#8d7354';
      sctx.lineWidth = 5;
      sctx.strokeRect(4, 4, 248, 56);
      sctx.fillStyle = rm.v3Ready ? '#fff4d4' : '#d2c2aa';
      sctx.font = 'bold 26px "Microsoft YaHei", sans-serif';
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      sctx.fillText(rm.id + '号房 · ' + rm.short, 128, 33);
      const signTex = new THREE.CanvasTexture(signCanvas);
      signTex.colorSpace = THREE.SRGBColorSpace;
      const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.24),
        new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
      );
      signMesh.position.set(0, 1.08, doorZ);
      rg.add(signMesh);

      // Room's own Walnut Artisan Workbench (rotated so player faces back wall from the central corridor!)
      const benchGroup = new THREE.Group();
      benchGroup.position.set(0, 0, isNorth ? -0.32 : 0.32);
      if (!isNorth) benchGroup.rotation.y = Math.PI; // South rooms face south back wall!
      rg.add(benchGroup);

      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.09, 1.15), sharedMats.matWalnut);
      deskTop.position.set(0, -0.045, 0);
      deskTop.receiveShadow = true;
      deskTop.castShadow = true;
      benchGroup.add(deskTop);

      // Brass edge trim on workbench
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.015, 0.018), sharedMats.matBrass);
      trim.position.set(0, -0.004, 0.578);
      benchGroup.add(trim);

      // 4 sturdy timber workbench legs down to house floor (y = -0.75)
      [[-1.02, -0.48], [1.02, -0.48], [-1.02, 0.48], [1.02, 0.48]].forEach(function (c) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.08), beamMat);
        leg.position.set(c[0], -0.42, c[1]);
        leg.castShadow = true;
        benchGroup.add(leg);
      });

      // Mounted back apothecary shelf inside each room (except terrace)
      if (rm.id !== 5) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.03, 0.20), sharedMats.matWalnut);
        shelf.position.set(0.15, 0.54, -0.98);
        benchGroup.add(shelf);
      }

      // Clickable invisible room pick box for Overview room-travel clicking
      const pickBox = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 1.4, 2.7),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      pickBox.position.set(0, 0.1, 0);
      pickBox.userData = { pickRoomId: rm.id };
      rg.add(pickBox);
      clickTargets.push(pickBox);

      // Local warm room accent light (lightweight, non-shadowing for 60fps!)
      const rmLight = new THREE.PointLight(rm.lampHex, rm.id === 1 ? 1.5 : 0.85, 4.2);
      rmLight.position.set(0, 1.05, 0.15);
      benchGroup.add(rmLight);

      // Compute exact world camera pose & target when seated at this room's workbench!
      const forwardSign = isNorth ? 1 : -1;
      const worldBenchX = rm.x;
      const worldBenchZ = rm.z + (isNorth ? -0.32 : 0.32);

      roomAnchors[rm.id] = {
        room: rm,
        rootGroup: rg,
        benchGroup: benchGroup,
        signMesh: signMesh,
        light: rmLight,
        camPos: new THREE.Vector3(worldBenchX, 0.74, worldBenchZ + forwardSign * 1.48),
        camTarget: new THREE.Vector3(worldBenchX, 0.16, worldBenchZ - forwardSign * 0.04),
        corridorWaypt: new THREE.Vector3(worldBenchX, 0.78, 0.0) // waypoint in central corridor when walking between rooms!
      };
    });

    return {
      root: houseRoot,
      ROOMS: ROOMS,
      anchors: roomAnchors,
      clickTargets: clickTargets,
      setOverviewCutaway: function (isOv) {
        southCutawayWalls.forEach(function (w) { w.visible = !isOv; });
      },
      overviewCamPos: new THREE.Vector3(0, 7.6, 8.2),
      overviewCamTarget: new THREE.Vector3(0, -0.1, 0.0)
    };
  }

  root.CraftHouse = {
    ROOMS: ROOMS,
    createHouse: createHouse
  };
})(window);
