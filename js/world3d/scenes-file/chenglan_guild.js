(function(global){
'use strict';
/**
 * chenglan_guild.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 区域 8 · 澄岚镇与北境旅途 · 澄岚镇冒险者公会大厅 (Ultra-Detailed HD-2D 3D Scene)
 *
 * 严格遵循 5 阶段只增不减打磨法：
 *   Pass 1 · 精制（Architecture & Spatial Composition）
 *   Pass 2 · 再精细化（Artisan Props & Storytelling Micro-Details）
 *   Pass 3 · 高质量化（Cinema Lighting, Volumetric Shaders & Live Atmosphere）
 *   Pass 4 · 创意化（Signature Innovations & Rich Micro-Interactions）
 *   Pass 5 · 检查（Audit, Syntax & Zero-Leak Verification）
 */

const SCENE_META = Object.freeze({
  id: 'chenglan_guild',
  name: '澄岚镇 · 冒险者公会大厅',
  subtitle: '木石梁柱大厅、委托悬赏板、魔兽徽饰与玛莎前台',
  region: 'journey',
  squad: 8,
  isInterior: true,
  defaultTime: 'dawn',
  defaultWeather: 'clear',
  leafType: 'ember',
  walkBounds: { minX: -16, maxX: 16, minZ: -2.4, maxZ: 2.8 },
  camera: { height: 4.8, dist: 14.0, fov: 37, lookY: 2.2, minX: -10.8, maxX: 10.8 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['悬赏委托公告板·接单翻牌飞卷特效', '玛莎黄铜魔晶鉴定秤·冰核晶光估值'],
});

function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_chenglan_guild';

  // 安全克隆共享纹理以定制 repeat（严禁将 worldTex 原对象直接传给 tracker.tex）
  function cloneSharedTex(baseTex, rx = 1, ry = 1) {
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全可选链纹理克隆（PBR 法线/粗糙度通道缺失时优雅返回 null，绝不报错）
  function cloneOptTex(baseTex, rx = 1, ry = 1) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全组装挂接 PBR 法线/粗糙度通道的 MeshStandardMaterial（全可选链防护）
  function makePbrMat(opts, pbrKind, rx = 1, ry = 1, normalStrength = 0.55) {
    const cfg = Object.assign({}, opts);
    if (pbrKind && !cfg.normalMap) {
      const nTex = cloneOptTex(worldTex?.normals?.[pbrKind], rx, ry);
      if (nTex) {
        cfg.normalMap = nTex;
        cfg.normalScale = new THREE.Vector2(normalStrength, normalStrength);
      }
    }
    if (pbrKind && !cfg.roughnessMap) {
      const rTex = cloneOptTex(worldTex?.roughness?.[pbrKind], rx, ry);
      if (rTex) cfg.roughnessMap = rTex;
    }
    return tracker.mat(new THREE.MeshStandardMaterial(cfg));
  }

  // 自建专属程序化 CanvasTexture（全部登记至 tracker.tex，确保 dispose 零泄漏）
  function makeCanvasTex(w, h, drawFn, { repeat = false, rx = 1, ry = 1 } = {}) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d');
    drawFn(c, w, h);
    const tex = new THREE.CanvasTexture(cv);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 共享基础材质库（全部经由 tracker.mat 追踪，全面挂接安全 PBR 法线与粗糙度通道）
  const oakDarkMat = makePbrMat({ color: 0x3b2618, roughness: 0.74, metalness: 0.06 }, 'walnut', 2, 2, 0.56);
  const oakMidMat = makePbrMat({ color: 0x5c3c24, roughness: 0.70, metalness: 0.05 }, 'walnut', 2, 2, 0.52);
  const oakWarmMat = makePbrMat({ color: 0x7d5434, roughness: 0.64, metalness: 0.05 }, 'walnut', 2, 1.5, 0.48);
  const oakPanelInsetMat = makePbrMat({ color: 0x2b1a10, roughness: 0.80, metalness: 0.04 }, 'walnut', 2, 2, 0.50);
  const stoneTrimMat = makePbrMat({ color: 0x9b9388, roughness: 0.84, metalness: 0.05 }, 'ashlar', 2.4, 2.0, 0.72);
  const stoneCarvedMat = makePbrMat({ color: 0xb0a79a, roughness: 0.78, metalness: 0.05 }, 'ashlar', 2.0, 2.0, 0.68);
  const stoneDarkMat = makePbrMat({ color: 0x6f6860, roughness: 0.88, metalness: 0.05 }, 'ashlar', 2.2, 2.0, 0.76);
  const ironMat = makePbrMat({ color: 0x22262e, roughness: 0.40, metalness: 0.86 }, 'iron', 2, 2, 0.46);
  const brassMat = makePbrMat({ color: 0xd9ad52, roughness: 0.26, metalness: 0.88 }, 'iron', 2, 2, 0.24);
  const copperMat = makePbrMat({ color: 0xbd6e3d, roughness: 0.32, metalness: 0.84 }, 'iron', 2, 2, 0.30);
  const steelMat = makePbrMat({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.90 }, 'iron', 2, 2, 0.22);
  const crimsonClothMat = makePbrMat({ color: 0x7c1d26, roughness: 0.84, metalness: 0.02 }, 'tapestry', 2, 2, 0.44);
  const ivoryMat = makePbrMat({ color: 0xe7dfd1, roughness: 0.52, metalness: 0.04 }, 'plaster', 1.5, 1.5, 0.25);
  const waxCrimsonMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9f1224, roughness: 0.32, metalness: 0.08 }));
  const waxEmeraldMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.34, metalness: 0.08 }));
  const waxAmberMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.32, metalness: 0.10 }));
  const barrelOakMat = makePbrMat({
    map: cloneSharedTex(worldTex.woodPlanks('warm').map, 2.4, 1.2),
    color: 0xb88c62,
    roughness: 0.68,
    metalness: 0.05,
  }, 'walnut', 2.4, 1.2, 0.62);

  // ===========================================================================
  // PASS 1 · 精制（Architecture & Spatial Composition）
  // ===========================================================================
  const archGroup = new THREE.Group();
  root.add(archGroup);

  // 1.1 磨损深橡木长木板地面（宽裕包裹相机视野，挂安全 PBR 胡桃木法线与粗糙度）
  const floorTex = cloneSharedTex(worldTex.woodPlanks('dark').map, 10, 6);
  const floorMat = makePbrMat({
    map: floorTex,
    color: 0xcfbba6,
    roughness: 0.74,
    metalness: 0.06,
  }, 'walnut', 10, 6, 0.52);
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(40, 26)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 4.5);
  floor.receiveShadow = true;
  archGroup.add(floor);

  // 中央粗织绯红迎宾长毯 + 两端金穗与压毯铜杆（挂织锦 PBR 法线）
  const carpetTex = cloneSharedTex(worldTex.royalCarpet('#6b1d24', '#d4a64a'), 7, 1);
  const carpetMat = makePbrMat({
    map: carpetTex,
    roughness: 0.90,
    metalness: 0.02,
  }, 'tapestry', 7, 1.4, 0.48);
  const carpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(28.4, 0.03, 3.0)), carpetMat);
  carpet.position.set(0, 0.015, 0.45);
  carpet.receiveShadow = true;
  archGroup.add(carpet);
  [-14.2, 14.2].forEach((cx) => {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 3.16, 10)), brassMat);
    rod.rotation.x = Math.PI * 0.5;
    rod.position.set(cx, 0.04, 0.45);
    archGroup.add(rod);
  });

  // 1.2 完整包裹墙体：下层粗砌暖灰石座墙 + 精雕凹框橡木护墙板 + 上层边陲半木白灰墙（全挂安全 PBR 法线）
  const stoneDadoTexBack = cloneSharedTex(worldTex.stoneWall('warm'), 10, 1.5);
  const stoneDadoMatBack = makePbrMat({
    map: stoneDadoTexBack,
    color: 0xb7aca0,
    roughness: 0.86,
    metalness: 0.04,
  }, 'ashlar', 10, 1.5, 0.74);
  const plasterTexBack = cloneSharedTex(worldTex.halfTimberWall('#e2d6be', '#3e291c'), 7, 2.1);
  const plasterMatBack = makePbrMat({
    map: plasterTexBack,
    roughness: 0.82,
    metalness: 0.03,
  }, 'plaster', 7, 2.1, 0.48);

  const backLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 2.75, 0.45)), stoneDadoMatBack);
  backLower.position.set(0, 1.375, -6.15);
  backLower.receiveShadow = true;
  // 严格保留 backUpper 的尺寸 (36.4, 8.2, 0.4) 与坐标 (0, 6.85, -6.18)，与 far.js 窗洞开窗机制 100% 同步
  const backUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 8.2, 0.4)), plasterMatBack);
  backUpper.position.set(0, 6.85, -6.18);
  // 多层级精雕橡木护墙顶檐线脚 + 踢脚线
  const dadoRailBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.24, 0.58)), oakDarkMat);
  dadoRailBack.position.set(0, 2.78, -5.98);
  const dadoCapBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.09, 0.64)), oakWarmMat);
  dadoCapBack.position.set(0, 2.92, -5.95);
  const baseSkirtBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.4, 0.24, 0.56)), oakDarkMat);
  baseSkirtBack.position.set(0, 0.12, -5.98);
  archGroup.add(backLower, backUpper, dadoRailBack, dadoCapBack, baseSkirtBack);

  // 精雕凹框橡木护墙板阵列（沿后墙所有净空开间铺设，严避壁炉与档案架）
  const wainscotBays = [
    [-15.0, -10.8], [-9.9, -8.3], [-4.5, -0.3], [0.7, 3.2], [6.4, 9.9], [10.9, 15.0],
  ];
  const wainscotFrames = [];
  const wainscotDentils = [];
  wainscotBays.forEach(([x0, x1]) => {
    const span = x1 - x0;
    const count = Math.max(2, Math.round(span / 1.15));
    const pw = (span - 0.16) / count;
    for (let i = 0; i < count; i++) {
      const cx = x0 + 0.08 + (i + 0.5) * pw;
      wainscotFrames.push({ x: cx, y: 1.48, z: -5.91, w: pw - 0.12, h: 2.10 });
    }
    const dCount = Math.max(4, Math.floor(span / 0.36));
    for (let d = 0; d < dCount; d++) {
      wainscotDentils.push({ x: x0 + 0.18 + d * 0.36, y: 2.62, z: -5.74 });
    }
  });
  const tmpArchObj = new THREE.Object3D();
  if (wainscotFrames.length > 0) {
    const wOuterInst = new THREE.InstancedMesh(tracker.geo(new THREE.BoxGeometry(1, 1, 0.07)), oakMidMat, wainscotFrames.length);
    const wInsetInst = new THREE.InstancedMesh(tracker.geo(new THREE.BoxGeometry(1, 1, 0.04)), oakPanelInsetMat, wainscotFrames.length);
    const wBossInst = new THREE.InstancedMesh(tracker.geo(new THREE.BoxGeometry(1, 1, 0.05)), oakWarmMat, wainscotFrames.length);
    wainscotFrames.forEach((wf, idx) => {
      tmpArchObj.position.set(wf.x, wf.y, wf.z);
      tmpArchObj.rotation.set(0, 0, 0);
      tmpArchObj.scale.set(wf.w, wf.h, 1);
      tmpArchObj.updateMatrix();
      wOuterInst.setMatrixAt(idx, tmpArchObj.matrix);

      tmpArchObj.position.set(wf.x, wf.y, wf.z + 0.032);
      tmpArchObj.scale.set(wf.w - 0.16, wf.h - 0.22, 1);
      tmpArchObj.updateMatrix();
      wInsetInst.setMatrixAt(idx, tmpArchObj.matrix);

      tmpArchObj.position.set(wf.x, wf.y, wf.z + 0.045);
      tmpArchObj.scale.set(wf.w - 0.30, wf.h - 0.42, 1);
      tmpArchObj.updateMatrix();
      wBossInst.setMatrixAt(idx, tmpArchObj.matrix);
    });
    wOuterInst.instanceMatrix.needsUpdate = true;
    wInsetInst.instanceMatrix.needsUpdate = true;
    wBossInst.instanceMatrix.needsUpdate = true;
    archGroup.add(wOuterInst, wInsetInst, wBossInst);
  }
  if (wainscotDentils.length > 0) {
    const dentInst = new THREE.InstancedMesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.11, 0.11)), oakWarmMat, wainscotDentils.length);
    wainscotDentils.forEach((dt, idx) => {
      tmpArchObj.position.set(dt.x, dt.y, dt.z);
      tmpArchObj.rotation.set(0, 0, 0);
      tmpArchObj.scale.set(1, 1, 1);
      tmpArchObj.updateMatrix();
      dentInst.setMatrixAt(idx, tmpArchObj.matrix);
    });
    dentInst.instanceMatrix.needsUpdate = true;
    archGroup.add(dentInst);
  }

  // 左右封闭端墙 + 精雕护墙线脚与侧壁柱（防止宽屏或左右平移露空）
  const stoneDadoTexSide = cloneSharedTex(worldTex.stoneWall('warm'), 6, 1.5);
  const stoneDadoMatSide = makePbrMat({
    map: stoneDadoTexSide,
    color: 0xb0a599,
    roughness: 0.86,
    metalness: 0.04,
  }, 'ashlar', 6, 1.5, 0.72);
  const plasterTexSide = cloneSharedTex(worldTex.halfTimberWall('#dfd2b8', '#3c271a'), 5, 2.2);
  const plasterMatSide = makePbrMat({
    map: plasterTexSide,
    roughness: 0.82,
    metalness: 0.03,
  }, 'plaster', 5, 2.2, 0.46);

  [-17.4, 17.4].forEach((sx) => {
    const inward = sx < 0 ? 1 : -1;
    const sLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.45, 2.75, 24.5)), stoneDadoMatSide);
    sLow.position.set(sx, 1.375, 5.8);
    const sUp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 11.4, 24.5)), plasterMatSide);
    sUp.position.set(sx, 8.45, 5.8);
    const sRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.24, 24.5)), oakDarkMat);
    sRail.position.set(sx, 2.78, 5.8);
    const sSkirt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.24, 24.5)), oakDarkMat);
    sSkirt.position.set(sx, 0.12, 5.8);
    archGroup.add(sLow, sUp, sRail, sSkirt);
    // 侧墙对称雕花橡木壁柱（避开门洞）
    [-4.3, 3.6, 8.2].forEach((sz) => {
      const sPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.68, 0.64)), stoneCarvedMat);
      sPlinth.position.set(sx + inward * 0.26, 0.34, sz);
      const sCol = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 10.6, 0.42)), oakDarkMat);
      sCol.position.set(sx + inward * 0.24, 5.65, sz);
      const sCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.36, 0.56)), oakMidMat);
      sCap.position.set(sx + inward * 0.28, 9.65, sz);
      archGroup.add(sPlinth, sCol, sCap);
    });
  });

  // 1.3 宏伟奇幻冒险者木构穹顶天花：重型橡木锤梁屋架 + 实体斜撑拱肋 + 纵向檩条与剪力拱肋
  const roofPlankTex = cloneSharedTex(worldTex.woodPlanks('dark').map, 10, 4);
  const roofPlankMat = makePbrMat({
    map: roofPlankTex,
    color: 0x74563f,
    roughness: 0.82,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }, 'walnut', 10, 4, 0.56);
  const backSlope = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(37.6, 12.8)), roofPlankMat);
  backSlope.position.set(0, 12.15, -1.0);
  backSlope.rotation.x = 1.28;
  const frontSlope = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(37.6, 13.6)), roofPlankMat);
  frontSlope.position.set(0, 12.0, 10.6);
  frontSlope.rotation.x = Math.PI - 1.28;
  const ridgeBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(37.2, 0.56, 0.48)), oakDarkMat);
  ridgeBeam.position.set(0, 13.8, 4.5);
  archGroup.add(backSlope, frontSlope, ridgeBeam);

  // 纵向重型屋面檩条（purlins）沿 X 贯通全厅，赋予穹顶屋面丰厚木构骨架
  [
    { y: 10.85, z: -3.75 }, { y: 12.32, z: -0.45 }, { y: 13.25, z: 2.05 },
    { y: 13.20, z: 7.05 }, { y: 12.22, z: 9.65 }, { y: 10.85, z: 12.75 },
  ].forEach((pl) => {
    const purlin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.8, 0.28, 0.28)), oakDarkMat);
    purlin.position.set(0, pl.y, pl.z);
    archGroup.add(purlin);
  });

  // 工具函数：在 YZ 平面构造实体倒角橡木斜撑拱肋（rotateY(-PI/2) 使 shapeX -> +Z, shapeY -> +Y）
  function buildArchRibMesh(z0, y0, zCtrl, yCtrl, z1, y1, ribThick = 0.28, ribDepth = 0.30, mat = oakMidMat) {
    const segs = 14;
    const outerPts = [];
    const innerPts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const omt = 1 - t;
      const pz = omt * omt * z0 + 2 * omt * t * zCtrl + t * t * z1;
      const py = omt * omt * y0 + 2 * omt * t * yCtrl + t * t * y1;
      // 切线与法线
      const dz = 2 * omt * (zCtrl - z0) + 2 * t * (z1 - zCtrl);
      const dy = 2 * omt * (yCtrl - y0) + 2 * t * (y1 - yCtrl);
      const len = Math.hypot(dz, dy);
      const inv = len > 1e-6 ? 1 / len : 1;
      const nz = -dy * inv;
      const ny = dz * inv;
      outerPts.push([pz + nz * ribDepth * 0.5, py + ny * ribDepth * 0.5]);
      innerPts.push([pz - nz * ribDepth * 0.5, py - ny * ribDepth * 0.5]);
    }
    const shp = new THREE.Shape();
    shp.moveTo(outerPts[0][0], outerPts[0][1]);
    for (let i = 1; i <= segs; i++) shp.lineTo(outerPts[i][0], outerPts[i][1]);
    for (let i = segs; i >= 0; i--) shp.lineTo(innerPts[i][0], innerPts[i][1]);
    shp.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(shp, {
      depth: ribThick,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.020,
      bevelSegments: 2,
    }));
    g.rotateY(-Math.PI * 0.5);
    g.translate(ribThick * 0.5, 0, 0);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    return m;
  }

  // 预建共用锤梁弧形拱肋几何（后下斜撑拱肋、前下斜撑拱肋、主穹顶左右对称斜撑大拱肋）
  const rearLowerBraceProto = buildArchRibMesh(-5.48, 7.25, -5.25, 9.25, -2.05, 9.50, 0.26, 0.28, oakMidMat);
  const frontLowerBraceProto = buildArchRibMesh(11.35, 7.25, 11.05, 9.25, 7.95, 9.50, 0.26, 0.28, oakMidMat);
  const rearVaultArchProto = buildArchRibMesh(-2.15, 9.55, -0.85, 11.78, 3.0, 12.18, 0.30, 0.34, oakMidMat);
  const frontVaultArchProto = buildArchRibMesh(8.05, 9.55, 6.75, 11.78, 3.0, 12.18, 0.30, 0.34, oakMidMat);

  // 7 榀精雕立柱 + 重型橡木锤梁屋架 + 斜撑拱肋 + 锻铁联结箍件
  const trussXs = [-15.4, -10.4, -5.0, 0.2, 5.4, 10.4, 15.4];
  trussXs.forEach((tx, tIdx) => {
    const bayGroup = new THREE.Group();
    bayGroup.position.x = tx;

    // (a) 精雕三级阶梯石柱础 + 倒角凹槽橡木主立柱 + 雕花斗拱柱头
    const plinthBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.94, 0.22, 0.94)), stoneDarkMat);
    plinthBot.position.set(0, 0.11, -5.65);
    const plinthMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.44, 0.78)), stoneCarvedMat);
    plinthMid.position.set(0, 0.44, -5.65);
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.14, 0.66)), stoneTrimMat);
    plinthCap.position.set(0, 0.73, -5.65);

    const colCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 9.9, 0.48)), oakDarkMat);
    colCore.position.set(0, 5.75, -5.65);
    colCore.castShadow = true;
    colCore.receiveShadow = true;
    // 立柱四面雕花凸棱与装饰凹槽
    [-0.17, 0.17].forEach((fx) => {
      const flute = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 8.8, 0.54)), oakMidMat);
      flute.position.set(fx, 5.55, -5.65);
      bayGroup.add(flute);
    });
    // 雕花斗拱石木承重牛腿与柱头（托起锤梁下拱肋）
    const stoneCorbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.54, 0.68)), stoneCarvedMat);
    stoneCorbel.position.set(0, 7.12, -5.45);
    const capStep1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.24, 0.64)), oakMidMat);
    capStep1.position.set(0, 9.32, -5.58);
    const capStep2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.22, 0.78)), oakWarmMat);
    capStep2.position.set(0, 9.55, -5.55);
    const capBrassTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.055, 0.68)), brassMat);
    capBrassTrim.position.set(0, 9.43, -5.56);
    bayGroup.add(plinthBot, plinthMid, plinthCap, colCore, stoneCorbel, capStep1, capStep2, capBrassTrim);

    // (b) 前后重型悬挑橡木锤梁（hammer-beams）+ 雕饰锤头滴珠 + 锻铁箍带
    const rearHammer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.44, 4.15)), oakDarkMat);
    rearHammer.position.set(0, 9.68, -3.72);
    const rearDrop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.07, 0.52, 8)), oakWarmMat);
    rearDrop.position.set(0, 9.28, -1.78);
    const rearBossRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.032, 6, 12)), brassMat);
    rearBossRing.rotation.x = Math.PI * 0.5;
    rearBossRing.position.set(0, 9.44, -1.78);
    const frontHammer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.44, 4.15)), oakDarkMat);
    frontHammer.position.set(0, 9.68, 9.65);
    const frontDrop = rearDrop.clone();
    frontDrop.position.set(0, 9.28, 7.72);
    bayGroup.add(rearHammer, rearDrop, rearBossRing, frontHammer, frontDrop);

    // (c) 实体斜撑拱肋（后下拱肋 + 前下拱肋 + 主穹顶双侧大拱肋）
    bayGroup.add(
      rearLowerBraceProto.clone(),
      frontLowerBraceProto.clone(),
      rearVaultArchProto.clone(),
      frontVaultArchProto.clone()
    );

    // 拱肩镂空哥特木花格竖棂（连接下拱肋与锤梁底面）
    [-4.35, -3.55, -2.80].forEach((sz, si) => {
      const hStrut = 1.45 - si * 0.44;
      const mull = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, hStrut, 0.11)), oakWarmMat);
      mull.position.set(0, 9.50 - hStrut * 0.5, sz);
      bayGroup.add(mull);
    });

    // (d) 锤柱（hammer-posts）、上系梁（collar beam）、主屋架斜梁（principal rafters）、雕花中柱与对称斜撑
    const rearPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 2.55, 0.34)), oakDarkMat);
    rearPost.position.set(0, 10.95, -2.05);
    const frontPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 2.55, 0.34)), oakDarkMat);
    frontPost.position.set(0, 10.95, 7.95);
    const collarBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.40, 11.4)), oakDarkMat);
    collarBeam.position.set(0, 12.18, 2.95);
    const collarIron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.18, 0.72)), ironMat);
    collarIron.position.set(0, 12.18, 2.95);
    // 穹顶中心锻铁鎏金纹章拱心饰件
    const crownBoss = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.24, 0.16, 8)), brassMat);
    crownBoss.position.set(0, 11.92, 2.95);
    const crownRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.04, 6, 12)), ironMat);
    crownRim.rotation.x = Math.PI * 0.5;
    crownRim.position.set(0, 11.88, 2.95);

    const rafterB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.38, 12.4)), oakDarkMat);
    rafterB.position.set(0, 11.98, -1.0);
    rafterB.rotation.x = -0.291;
    const rafterF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.38, 12.8)), oakDarkMat);
    rafterF.position.set(0, 11.92, 10.2);
    rafterF.rotation.x = 0.291;
    const kingPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 2.05, 0.30)), oakMidMat);
    kingPost.position.set(0, 12.95, 4.5);
    // 中柱两侧 V 型斜撑
    [-1, 1].forEach((sd) => {
      const qStrut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 1.95, 0.20)), oakWarmMat);
      qStrut.position.set(0, 12.78, 4.5 + sd * 1.15);
      qStrut.rotation.x = sd * 0.68;
      bayGroup.add(qStrut);
    });
    // 锤梁-锤柱节点锻铁铆钉包角铁板
    [-2.05, 7.95].forEach((jz) => {
      const gusset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.48, 0.44)), ironMat);
      gusset.position.set(0, 9.72, jz);
      bayGroup.add(gusset);
    });

    bayGroup.add(rearPost, frontPost, collarBeam, collarIron, crownBoss, crownRim, rafterB, rafterF, kingPost);
    archGroup.add(bayGroup);

    // (e) 榀间纵向剪力拱肋（沿 X 串联相邻锤梁屋架，形成完整木构交叉穹顶感）
    if (tIdx < trussXs.length - 1) {
      const nx = trussXs[tIdx + 1];
      const baySpan = nx - tx;
      const midX = (tx + nx) * 0.5;
      [-2.05, 2.95].forEach((wz, wi) => {
        const wy = wi === 0 ? 10.2 : 12.18;
        const wArch = new THREE.Mesh(
          tracker.geo(new THREE.TorusGeometry(baySpan * 0.48, 0.11, 6, 16, Math.PI)),
          oakMidMat
        );
        wArch.position.set(midX, wy - baySpan * 0.22, wz);
        wArch.scale.set(1, 0.48, 1);
        archGroup.add(wArch);
      });
    }
  });

  // 1.4 二层挑空木廊道与精雕车木栏杆（分段严密绕开壁炉烟囱，增强空间层次）
  const mezzSegments = [
    { x: -12.6, w: 9.2 },
    { x: 6.1, w: 22.0 },
  ];
  mezzSegments.forEach(({ x, w }) => {
    const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.30, 1.88)), oakDarkMat);
    deck.position.set(x, 5.05, -5.05);
    const fascia = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.14, 0.12)), oakWarmMat);
    fascia.position.set(x, 4.98, -4.08);
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.14, 0.18)), oakMidMat);
    railTop.position.set(x, 5.96, -4.18);
    const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.11, 0.14)), oakMidMat);
    railBot.position.set(x, 5.25, -4.18);
    archGroup.add(deck, fascia, railTop, railBot);

    const posts = Math.max(3, Math.floor(w / 0.85));
    for (let i = 0; i <= posts; i++) {
      const px = x - w * 0.5 + (i / posts) * w;
      const isMajor = i % 3 === 0;
      if (isMajor) {
        const newel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.98, 0.15)), oakDarkMat);
        newel.position.set(px, 5.62, -4.18);
        const capBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.08, 8, 8)), brassMat);
        capBall.position.set(px, 6.16, -4.18);
        const corbel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.62, 1.38)), oakDarkMat);
        corbel.position.set(px, 4.68, -5.22);
        corbel.rotation.x = 0.28;
        archGroup.add(newel, capBall, corbel);
      } else {
        const spindle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.044, 0.70, 7)), oakWarmMat);
        spindle.position.set(px, 5.60, -4.18);
        archGroup.add(spindle);
      }
    }
  });

  // 1.5 后墙高处 3 扇高拱格子窗 + 丁达尔体积光柱（精准居中于立柱开间之间，零穿插）
  const winPaneTex = worldTex.windowPanes(true); // 共享纹理，绝不入 tracker.tex
  const highWindows = [];
  [-12.9, -2.4, 7.9].forEach((wx, idx) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 7.65, -5.92);

    const paneMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: winPaneTex,
      emissiveMap: winPaneTex,
      emissive: new THREE.Color(0xfff1cc),
      emissiveIntensity: 1.5,
      roughness: 0.18,
    }));
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.35, 2.75)), paneMat);
    const frameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 2.95, 0.32)), oakDarkMat);
    frameL.position.set(-1.26, 0, 0.08);
    const frameR = frameL.clone();
    frameR.position.x = 1.26;
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.9, 0.24, 0.48)), stoneTrimMat);
    sill.position.set(0, -1.46, 0.14);
    const arch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.22, 0.14, 10, 20, Math.PI)), oakDarkMat);
    arch.position.set(0, 1.34, 0.08);
    const archGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.16, 20, 0, Math.PI)), paneMat);
    archGlass.position.set(0, 1.34, -0.01);
    wg.add(pane, archGlass, frameL, frameR, sill, arch);

    const shaft = H.createVolumetricShaft(tracker, {
      topR: 1.05,
      botR: 2.65,
      height: 11.8,
      color: 0xffe8b8,
      opacity: 0.2,
    });
    shaft.mesh.position.set(idx === 0 ? 1.1 : idx === 2 ? -0.9 : 0.4, -3.5, 4.4);
    shaft.mesh.rotation.set(0.58, 0, idx === 2 ? 0.12 : -0.14);
    wg.add(shaft.mesh);

    archGroup.add(wg);
    highWindows.push({ paneMat, shaft });
  });

  // 1.6 三处真实 3D 出口木门建筑（与 3 个传送门精准呼应）
  function buildGuildDoor({ x, z, rotY, width, height, title, sub, lanternColor }) {
    const dg = new THREE.Group();
    dg.position.set(x, 0, z);
    dg.rotation.y = rotY;

    // 粗石拱门框 + 厚重橡木双扇门板
    const jambL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, height + 0.35, 0.52)), stoneTrimMat);
    jambL.position.set(-width * 0.5 - 0.16, (height + 0.35) * 0.5, 0);
    const jambR = jambL.clone();
    jambR.position.x = width * 0.5 + 0.16;
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.9, 0.42, 0.64)), oakDarkMat);
    lintel.position.set(0, height + 0.22, 0.04);

    const doorPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, height, 0.18)), oakMidMat);
    doorPanel.position.set(0, height * 0.5, -0.05);
    const midSeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, height, 0.22)), oakDarkMat);
    midSeam.position.set(0, height * 0.5, -0.03);
    dg.add(jambL, jambR, lintel, doorPanel, midSeam);

    // 包铁横带与黄铜门环
    [0.55, height * 0.5, height - 0.55].forEach((hy) => {
      const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.12, 0.12, 0.22)), ironMat);
      strap.position.set(0, hy, -0.02);
      dg.add(strap);
    });
    [-0.3, 0.3].forEach((kx) => {
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.024, 8, 16)), brassMat);
      ring.position.set(kx, height * 0.46, 0.12);
      dg.add(ring);
    });

    // 门楣木牌匾
    const signTex = makeCanvasTex(512, 128, (c, w, h) => {
      c.fillStyle = '#332014';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#d4a64a';
      c.lineWidth = 8;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#fde68a';
      c.font = 'bold 42px Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(title, w * 0.5, h * 0.42);
      c.fillStyle = '#e2d6be';
      c.font = '24px sans-serif';
      c.fillText(sub, w * 0.5, h * 0.78);
    });
    const signMat = tracker.mat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 }));
    const signBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.3, 0.64, 0.1)), signMat);
    signBoard.position.set(0, height + 0.76, 0.14);
    dg.add(signBoard);

    // 门侧铁艺壁灯
    const glowMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: new THREE.Color(lanternColor),
      emissiveIntensity: 2.1,
      roughness: 0.2,
    }));
    const lBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.1, 0.34, 6)), glowMat);
    lBody.position.set(width * 0.5 + 0.38, height * 0.78, 0.35);
    const lCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.16, 6)), ironMat);
    lCap.position.set(width * 0.5 + 0.38, height * 0.78 + 0.24, 0.35);
    const lArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.08, 0.36)), ironMat);
    lArm.position.set(width * 0.5 + 0.38, height * 0.78 + 0.14, 0.18);
    dg.add(lBody, lCap, lArm);

    root.add(dg);
    return glowMat;
  }

  const doorGlowMats = [
    buildGuildDoor({ x: -17.12, z: 0.9, rotY: Math.PI * 0.5, width: 2.35, height: 3.3, title: '澄岚镇 · 冒险者公会', sub: '← 步出正门 · 澄岚水街', lanternColor: 0xffc66d }),
    buildGuildDoor({ x: -17.12, z: -2.05, rotY: Math.PI * 0.5, width: 1.55, height: 2.75, title: '南廊偏门', sub: '← 通往霁馆歇脚', lanternColor: 0x7dd3fc }),
    buildGuildDoor({ x: 17.12, z: 0.3, rotY: -Math.PI * 0.5, width: 2.1, height: 3.1, title: '北林出击门', sub: '整备出发 · 前往澄岚北林 →', lanternColor: 0x34d399 }),
  ];

  // 1.7 大厅核心景观① · 宏伟精雕顶檐木框「悬赏委托公告板」（x: -2.2, z: -4.4，错落牛皮纸悬赏令 + 3D 火漆蜡封丝带）
  const bountyGroup = new THREE.Group();
  bountyGroup.position.set(-2.2, 0, -4.4);
  root.add(bountyGroup);

  // 精雕石柱础、锻铁箍立柱、弧形斜撑与双坡顶檐木框
  [-2.02, 2.02].forEach((bx) => {
    const stonePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.26, 0.92)), stoneCarvedMat);
    stonePlinth.position.set(bx, 0.13, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 3.60, 0.26)), oakDarkMat);
    post.position.set(bx, 2.02, 0);
    post.castShadow = true;
    const ironCollarLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.12, 0.30)), ironMat);
    ironCollarLow.position.set(bx, 0.44, 0);
    const ironCollarHi = ironCollarLow.clone();
    ironCollarHi.position.y = 3.44;
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.18, 0.36)), oakWarmMat);
    cap.position.set(bx, 3.68, 0);
    // 弧形雕花斜撑托起顶檐
    const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.68, 0.14)), oakMidMat);
    brace.position.set(bx + (bx < 0 ? 0.26 : -0.26), 3.36, 0.08);
    brace.rotation.z = bx < 0 ? -0.62 : 0.62;
    bountyGroup.add(stonePlinth, post, ironCollarLow, ironCollarHi, cap, brace);
  });

  const boardBackingTex = makeCanvasTex(768, 512, (c, w, h) => {
    c.fillStyle = '#533520';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 34) {
      c.fillStyle = y % 68 === 0 ? 'rgba(26,14,6,0.24)' : 'rgba(255,220,170,0.06)';
      c.fillRect(0, y, w, 32);
    }
    // 细密软木/老橡木钉板纹理
    for (let i = 0; i < 650; i++) {
      const rx = (i * 97) % w;
      const ry = (i * 53) % h;
      c.fillStyle = i % 2 === 0 ? 'rgba(20,10,4,0.12)' : 'rgba(245,215,175,0.06)';
      c.fillRect(rx, ry, 4, 2);
    }
    c.strokeStyle = '#2d1a0d';
    c.lineWidth = 14;
    c.strokeRect(7, 7, w - 14, h - 14);
    c.fillStyle = '#f5e1b8';
    c.font = 'bold 34px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('✦ 澄 岚 镇 冒 险 者 委 托 悬 赏 榜 ✦', w * 0.5, 48);
    c.strokeStyle = 'rgba(245,225,184,0.45)';
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(64, 68); c.lineTo(w - 64, 68); c.stroke();
  });
  const boardBack = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.86, 2.58, 0.14)),
    makePbrMat({ map: boardBackingTex, roughness: 0.84, metalness: 0.03 }, 'walnut', 2, 1.5, 0.42)
  );
  boardBack.position.set(0, 2.25, 0);
  // 多层立体外框（上下左右浮雕木线脚 + 黄铜护角钉 + 底部卷轴搁架）
  const frameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.12, 0.18, 0.26)), oakDarkMat);
  frameTop.position.set(0, 3.56, 0.05);
  const frameBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.18, 0.16, 0.34)), oakWarmMat);
  frameBot.position.set(0, 0.94, 0.10);
  const boardHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.48, 0.22, 0.54)), oakDarkMat);
  boardHeader.position.set(0, 3.74, 0.08);
  // 精雕双坡人字顶檐（前后瓦檐 + 山墙三角封板 + 暴露迷你椽头 + 铜脊条）
  const eaveF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.68, 0.11, 0.64)), oakMidMat);
  eaveF.position.set(0, 3.98, 0.28);
  eaveF.rotation.x = 0.40;
  const eaveB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.68, 0.11, 0.56)), oakMidMat);
  eaveB.position.set(0, 3.98, -0.18);
  eaveB.rotation.x = -0.40;
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.06, 4.74, 8)), copperMat);
  eaveRidge.rotation.z = Math.PI * 0.5;
  eaveRidge.position.set(0, 4.14, 0.06);
  for (let ri = -5; ri <= 5; ri++) {
    const raf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.09, 0.52)), oakWarmMat);
    raf.position.set(ri * 0.42, 3.86, 0.24);
    raf.rotation.x = 0.40;
    bountyGroup.add(raf);
  }
  // 顶檐两端悬垂暖光小铁灯（映亮牛皮纸悬赏令）
  [-2.08, 2.08].forEach((lx) => {
    const lHook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.05, 0.34)), ironMat);
    lHook.position.set(lx, 3.70, 0.30);
    const lGlow = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.08, 0.065, 0.22, 6)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffb84d, emissiveIntensity: 1.45, roughness: 0.25 }))
    );
    lGlow.position.set(lx, 3.52, 0.44);
    const lHat = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.10, 6)), ironMat);
    lHat.position.set(lx, 3.66, 0.44);
    bountyGroup.add(lHook, lGlow, lHat);
  });
  // 四角黄铜雕花护角片
  [[-1.88, 3.48], [1.88, 3.48], [-1.88, 1.02], [1.88, 1.02]].forEach(([cx, cy]) => {
    const br = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.18, 0.04)), brassMat);
    br.position.set(cx, cy, 0.15);
    bountyGroup.add(br);
  });
  // 底部卷轴搁架上摆放空白牛皮纸卷与火漆封蜡盒
  [-1.35, -1.16].forEach((rx, ri) => {
    const roll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.44, 8)), ivoryMat);
    roll.rotation.z = Math.PI * 0.5 + (ri === 0 ? 0.08 : -0.06);
    roll.position.set(rx, 1.06, 0.18);
    bountyGroup.add(roll);
  });
  bountyGroup.add(boardBack, frameTop, frameBot, boardHeader, eaveF, eaveB, eaveRidge);

  // 顶部公会双斧纹章盾牌
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 4.34, 0.28);
  const shield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.44, 0.26, 0.12, 6)), crimsonClothMat);
  shield.rotation.x = Math.PI * 0.5;
  const shieldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.40, 0.045, 8, 6)), brassMat);
  const crestShieldBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.09, 8, 8)), brassMat);
  crestShieldBoss.position.z = 0.06;
  crestGroup.add(shield, shieldRim, crestShieldBoss);
  [-0.58, 0.58].forEach((ang) => {
    const axe = new THREE.Group();
    axe.rotation.z = ang;
    const haft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 1.32, 8)), oakDarkMat);
    const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.24, 0.035)), steelMat);
    blade.position.set(ang > 0 ? 0.15 : -0.15, 0.46, 0);
    axe.add(haft, blade);
    crestGroup.add(axe);
  });
  bountyGroup.add(crestGroup);

  // 生成 3 类专属高精牛皮纸悬赏令纹理 + 通用镇民委托纹理（含纤维旧纸纹、等级红印、悬赏金币纹）
  function createPosterTex(type) {
    return makeCanvasTex(256, 320, (c, w, h) => {
      const cfg = {
        wolf: { bg0: '#edd7ae', bg1: '#cfa972', band: '#881b1b', rank: 'A', title: '紧急讨伐', sub: '北林霜狼群', reward: '赏金 18 银', seal: '#b91c1c' },
        herb: { bg0: '#ebe6c8', bg1: '#c8be8e', band: '#166534', rank: 'B', title: '药草采集', sub: '寒雾冰蓝草', reward: '赏金 12 银', seal: '#15803d' },
        caravan: { bg0: '#f1dfb9', bg1: '#d3b075', band: '#9a4408', rank: 'S', title: '商队护送', sub: '北境雪松驿', reward: '赏金 25 银', seal: '#b45309' },
        misc: { bg0: '#e2cc9f', bg1: '#be9d67', band: '#4d3726', rank: 'C', title: '镇民委托', sub: '修缮与巡逻', reward: '赏金 6 银', seal: '#78350f' },
      }[type];
      const pg = c.createRadialGradient(w * 0.48, h * 0.45, 24, w * 0.5, h * 0.5, w * 0.85);
      pg.addColorStop(0, cfg.bg0);
      pg.addColorStop(1, cfg.bg1);
      c.fillStyle = pg;
      c.fillRect(0, 0, w, h);
      // 牛皮纸纤维斑驳纹理
      for (let i = 0; i < 420; i++) {
        const px = (i * 73) % w;
        const py = (i * 119) % h;
        c.fillStyle = i % 3 === 0 ? 'rgba(92,58,28,0.08)' : 'rgba(255,248,230,0.09)';
        c.fillRect(px, py, 5, 2);
      }
      c.strokeStyle = '#6b4c2e';
      c.lineWidth = 5;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.lineWidth = 1.5;
      c.strokeRect(14, 14, w - 28, h - 28);
      c.fillStyle = cfg.band;
      c.fillRect(18, 20, w - 36, 46);
      c.fillStyle = '#fffbeb';
      c.font = 'bold 27px Georgia, serif';
      c.textAlign = 'center';
      c.fillText(cfg.title, w * 0.5, 52);

      // 右上角公会等级章
      c.strokeStyle = cfg.band;
      c.lineWidth = 3;
      c.beginPath(); c.arc(w - 42, 92, 18, 0, Math.PI * 2); c.stroke();
      c.fillStyle = cfg.band;
      c.font = 'bold 22px Georgia, serif';
      c.fillText(cfg.rank, w - 42, 100);

      // 中央手绘魔兽/药草/商队墨线徽图
      c.fillStyle = 'rgba(60,36,18,0.12)';
      c.fillRect(30, 82, w - 92, 96);
      c.strokeStyle = cfg.band;
      c.lineWidth = 4;
      c.beginPath();
      if (type === 'wolf') {
        c.moveTo(64, 162); c.lineTo(82, 100); c.lineTo(110, 122); c.lineTo(138, 100); c.lineTo(156, 162); c.closePath();
      } else if (type === 'herb') {
        c.moveTo(110, 170); c.lineTo(110, 96); c.moveTo(110, 148); c.quadraticCurveTo(68, 132, 74, 104);
        c.moveTo(110, 140); c.quadraticCurveTo(152, 126, 146, 98);
      } else {
        c.arc(110, 130, 30, 0, Math.PI * 2); c.moveTo(80, 130); c.lineTo(140, 130);
      }
      c.stroke();

      c.fillStyle = '#291a0e';
      c.font = 'bold 23px sans-serif';
      c.fillText(cfg.sub, w * 0.5, 212);
      // 模拟手写羊皮纸委托小字行
      c.fillStyle = 'rgba(58,36,20,0.45)';
      c.fillRect(34, 226, w - 102, 4);
      c.fillRect(34, 238, w - 122, 4);
      c.fillStyle = cfg.band;
      c.font = 'bold 25px Georgia, serif';
      c.fillText(cfg.reward, w * 0.44, 274);
    });
  }

  const posterTexMap = {
    wolf: createPosterTex('wolf'),
    herb: createPosterTex('herb'),
    caravan: createPosterTex('caravan'),
    misc: createPosterTex('misc'),
  };

  // 板面错落钉满 15 张立体牛皮纸悬赏令（每张自带 3D 凸起火漆蜡封 + 双叉丝带 + 铁钉，翻牌时整组翻转！）
  const posterSpecs = [
    // 第 0 类：北林清野 · 霜狼讨伐
    { cat: 0, type: 'wolf', x: -1.32, y: 2.75, w: 0.62, h: 0.78, rot: -0.09, tiltX: -0.05 },
    { cat: 0, type: 'wolf', x: -0.58, y: 2.66, w: 0.56, h: 0.72, rot: 0.07, tiltX: -0.03 },
    { cat: 0, type: 'wolf', x: -1.04, y: 1.82, w: 0.58, h: 0.74, rot: 0.10, tiltX: -0.06 },
    // 第 1 类：寒雾药草采集
    { cat: 1, type: 'herb', x: 0.06, y: 2.78, w: 0.58, h: 0.74, rot: -0.05, tiltX: -0.04 },
    { cat: 1, type: 'herb', x: -0.26, y: 1.76, w: 0.60, h: 0.76, rot: -0.11, tiltX: -0.05 },
    { cat: 1, type: 'herb', x: 0.44, y: 1.88, w: 0.54, h: 0.68, rot: 0.08, tiltX: -0.04 },
    // 第 2 类：护送北境商队
    { cat: 2, type: 'caravan', x: 0.74, y: 2.74, w: 0.60, h: 0.76, rot: 0.05, tiltX: -0.05 },
    { cat: 2, type: 'caravan', x: 1.42, y: 2.66, w: 0.58, h: 0.74, rot: -0.10, tiltX: -0.06 },
    { cat: 2, type: 'caravan', x: 1.12, y: 1.78, w: 0.62, h: 0.78, rot: 0.06, tiltX: -0.04 },
    // 边缘错落普通镇民委托单（增加满墙丰厚牛皮纸层次）
    { cat: -1, type: 'misc', x: -1.58, y: 1.92, w: 0.44, h: 0.56, rot: -0.14, tiltX: -0.05 },
    { cat: -1, type: 'misc', x: -1.46, y: 1.26, w: 0.46, h: 0.54, rot: 0.11, tiltX: -0.04 },
    { cat: -1, type: 'misc', x: -0.68, y: 1.24, w: 0.48, h: 0.52, rot: -0.06, tiltX: -0.05 },
    { cat: -1, type: 'misc', x: 0.16, y: 1.22, w: 0.45, h: 0.54, rot: 0.09, tiltX: -0.04 },
    { cat: -1, type: 'misc', x: 0.88, y: 1.24, w: 0.48, h: 0.54, rot: -0.08, tiltX: -0.05 },
    { cat: -1, type: 'misc', x: 1.56, y: 1.32, w: 0.44, h: 0.56, rot: 0.13, tiltX: -0.04 },
  ];

  const waxDiscGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.022, 12));
  waxDiscGeo.rotateX(Math.PI * 0.5);
  const waxRimGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.013, 6, 12));
  const waxRibbonGeo = tracker.geo(new THREE.PlaneGeometry(0.032, 0.13));
  const tackPinGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.018, 0.028, 8));
  tackPinGeo.rotateX(Math.PI * 0.5);

  const bountyPosters = posterSpecs.map((sp, idx) => {
    const pMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: posterTexMap[sp.type],
      color: idx % 3 === 0 ? 0xfff6e5 : idx % 3 === 1 ? 0xf5e8cf : 0xebd8b8,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0.0,
      roughness: 0.84,
      side: THREE.DoubleSide,
    }));
    const posterUnit = new THREE.Group();
    const baseZ = 0.095 + (idx % 4) * 0.014;
    posterUnit.position.set(sp.x, sp.y, baseZ);
    posterUnit.rotation.set(sp.tiltX || -0.04, 0, sp.rot);

    // 牛皮纸片（微翘立体纸感）
    const sheetMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), pMat);
    posterUnit.add(sheetMesh);

    // 顶部锻铁/黄铜图钉
    const tack = new THREE.Mesh(tackPinGeo, sp.cat >= 0 ? brassMat : ironMat);
    tack.position.set(0, sp.h * 0.42, 0.014);
    posterUnit.add(tack);

    // 右下角 3D 实体火漆蜡封 + 双叉丝带
    const wMat = sp.cat === 0 ? waxCrimsonMat : sp.cat === 1 ? waxEmeraldMat : waxAmberMat;
    const wx = sp.w * 0.27;
    const wy = -sp.h * 0.32;
    const sealDisc = new THREE.Mesh(waxDiscGeo, wMat);
    sealDisc.position.set(wx, wy, 0.014);
    const sealRim = new THREE.Mesh(waxRimGeo, wMat);
    sealRim.position.set(wx, wy, 0.022);
    const ribL = new THREE.Mesh(waxRibbonGeo, sp.cat === 1 ? waxEmeraldMat : crimsonClothMat);
    ribL.position.set(wx - 0.02, wy - 0.075, 0.008);
    ribL.rotation.z = -0.24;
    const ribR = new THREE.Mesh(waxRibbonGeo, sp.cat === 1 ? waxEmeraldMat : crimsonClothMat);
    ribR.position.set(wx + 0.02, wy - 0.075, 0.008);
    ribR.rotation.z = 0.24;
    posterUnit.add(sealDisc, sealRim, ribL, ribR);

    bountyGroup.add(posterUnit);
    return { mesh: posterUnit, mat: pMat, cat: sp.cat, baseZ, baseRotZ: sp.rot, flipTimer: 0 };
  });

  // 共享辅助：为木雕接待吧台与酒桶吧台构建凹框镶板 + 雕花壁柱 + 黄铜脚踏轨支架
  function addCarvedCounterFront(parent, width, height, depth, panelCount, zCenter = 0) {
    const frontZ = zCenter + depth * 0.5;
    // 厚重雕木踢脚底座 + 台下雕花托檐
    const kick = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.16, depth + 0.06)), oakDarkMat);
    kick.position.set(0, 0.08, zCenter);
    const underMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.16, 0.10, depth + 0.14)), oakDarkMat);
    underMolding.position.set(0, height - 0.05, zCenter);
    parent.add(kick, underMolding);

    // 前立面多格深凹框镶板 + 竖向浮雕壁柱 + 卷草托木
    const pw = (width - 0.24) / panelCount;
    for (let i = 0; i < panelCount; i++) {
      const px = -width * 0.5 + 0.12 + (i + 0.5) * pw;
      const outerBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw - 0.10, height - 0.30, 0.05)), oakDarkMat);
      outerBox.position.set(px, height * 0.5 + 0.03, frontZ + 0.015);
      const insetRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw - 0.22, height - 0.42, 0.03)), oakPanelInsetMat);
      insetRecess.position.set(px, height * 0.5 + 0.03, frontZ + 0.038);
      const raisedPlaque = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw - 0.32, height - 0.54, 0.045)), oakWarmMat);
      raisedPlaque.position.set(px, height * 0.5 + 0.03, frontZ + 0.048);
      const brassStud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 6, 6)), brassMat);
      brassStud.position.set(px, height * 0.5 + 0.03, frontZ + 0.075);
      parent.add(outerBox, insetRecess, raisedPlaque, brassStud);
    }
    for (let i = 0; i <= panelCount; i++) {
      const px = -width * 0.5 + 0.12 + i * pw;
      const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, height - 0.18, 0.09)), oakDarkMat);
      pil.position.set(px, height * 0.5 + 0.02, frontZ + 0.035);
      const corb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.22, 0.16)), oakWarmMat);
      corb.position.set(px, height - 0.14, frontZ + 0.08);
      parent.add(pil, corb);
    }

    // 亮泽黄铜脚踏轨 + 弧形黄铜支架与地面法兰盘
    const railZ = frontZ + 0.19;
    const railY = 0.21;
    const rail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.034, width + 0.04, 12)), brassMat);
    rail.rotation.z = Math.PI * 0.5;
    rail.position.set(0, railY, railZ);
    parent.add(rail);
    const stCount = Math.max(3, panelCount + 1);
    for (let si = 0; si < stCount; si++) {
      const sx = -width * 0.45 + (si / (stCount - 1)) * (width * 0.90);
      const armH = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.20, 8)), brassMat);
      armH.rotation.x = Math.PI * 0.5;
      armH.position.set(sx, railY, frontZ + 0.09);
      const armV = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.026, railY, 8)), brassMat);
      armV.position.set(sx, railY * 0.5, railZ);
      const flange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.062, 0.025, 10)), brassMat);
      flange.position.set(sx, 0.012, railZ);
      parent.add(armH, armV, flange);
    }
  }

  // 共享辅助：实木桶箍鼓腹啤酒桶（LatheGeometry 真实弧腹橡木桶身 + 四道铆铁箍 + 铜龙头）
  function createCooperedKeg(radius = 0.50, length = 1.16, { withTap = true, withBung = true } = {}) {
    const kg = new THREE.Group();
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const y = (t - 0.5) * length;
      const bulge = 1.0 - 0.16 * Math.pow(2 * t - 1, 2);
      pts.push(new THREE.Vector2(radius * bulge, y));
    }
    const bodyGeo = tracker.geo(new THREE.LatheGeometry(pts, 18));
    bodyGeo.rotateX(Math.PI * 0.5);
    const body = new THREE.Mesh(bodyGeo, barrelOakMat);
    body.castShadow = true;
    body.receiveShadow = true;
    kg.add(body);
    // 前后微凹橡木桶底板
    [-1, 1].forEach((s) => {
      const head = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(radius * 0.80, radius * 0.80, 0.04, 16)), oakDarkMat);
      head.rotation.x = Math.PI * 0.5;
      head.position.z = s * (length * 0.47);
      kg.add(head);
    });
    // 四道贴合鼓腹弧度的锻铁桶箍
    [-0.42, -0.17, 0.17, 0.42].forEach((hf) => {
      const rHoop = radius * (1.0 - 0.16 * Math.pow(hf * 2, 2)) + 0.012;
      const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rHoop, 0.022, 6, 22)), ironMat);
      hoop.position.z = hf * length;
      kg.add(hoop);
    });
    if (withTap) {
      const spigot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.036, 0.24, 8)), copperMat);
      spigot.rotation.x = Math.PI * 0.5;
      spigot.position.set(0, -radius * 0.34, length * 0.56);
      const spout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.016, 0.14, 8)), brassMat);
      spout.position.set(0, -radius * 0.34 - 0.06, length * 0.66);
      const handle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.026, 0.026)), brassMat);
      handle.position.set(0, -radius * 0.34 + 0.08, length * 0.62);
      kg.add(spigot, spout, handle);
    }
    if (withBung) {
      const bung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.035, 0.06, 8)), oakDarkMat);
      bung.position.set(0, radius + 0.01, 0);
      kg.add(bung);
    }
    return kg;
  }

  // 1.8 大厅核心景观② · 玛莎精雕弧形橡木接待吧台 & 黄铜魔晶鉴定秤（x: 4.8, z: -4.2）
  const counterGroup = new THREE.Group();
  counterGroup.position.set(4.8, 0, -4.2);
  root.add(counterGroup);

  // 凹框镶板精雕橡木主柜台 + 厚重牛鼻台面 + 亮泽黄铜脚踏轨与支架
  const counterBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.2, 1.08, 1.1)), oakMidMat);
  counterBody.position.set(0, 0.54, 0);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  const counterTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.54, 0.11, 1.40)), oakWarmMat);
  counterTop.position.set(0, 1.12, 0.05);
  const counterBrassEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.56, 0.03, 0.03)), brassMat);
  counterBrassEdge.position.set(0, 1.12, 0.75);
  counterGroup.add(counterBody, counterTop, counterBrassEdge);
  addCarvedCounterFront(counterGroup, 4.2, 1.08, 1.1, 4, 0);

  [-1, 1].forEach((side) => {
    const wingGrp = new THREE.Group();
    wingGrp.position.set(side * 2.28, 0, -0.35);
    wingGrp.rotation.y = side * -0.45;
    const wing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 1.08, 1.0)), oakMidMat);
    wing.position.y = 0.54;
    const wingTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 0.11, 1.24)), oakWarmMat);
    wingTop.position.y = 1.12;
    const wingPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.70, 0.04)), oakPanelInsetMat);
    wingPanel.position.set(0, 0.56, 0.50);
    const wingBoss = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.54, 0.04)), oakWarmMat);
    wingBoss.position.set(0, 0.56, 0.52);
    wingGrp.add(wing, wingTop, wingPanel, wingBoss);
    counterGroup.add(wingGrp);

    // 前台两侧雕花立柱 + 锻铁卷花托架
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 1.60, 0.16)), oakDarkMat);
    post.position.set(side * 2.02, 1.92, 0.55);
    const postCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.14, 0.24)), oakWarmMat);
    postCap.position.set(side * 2.02, 2.66, 0.55);
    const postRing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.06, 0.20)), brassMat);
    postRing.position.set(side * 2.02, 1.32, 0.55);
    const ironScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.02, 6, 12, Math.PI * 0.75)), ironMat);
    ironScroll.position.set(side * 1.82, 2.48, 0.55);
    ironScroll.rotation.z = side > 0 ? Math.PI * 0.2 : Math.PI * 0.8;
    counterGroup.add(post, postCap, postRing, ironScroll);
  });
  const topHeaderBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.36, 0.16, 0.22)), oakDarkMat);
  topHeaderBar.position.set(0, 2.68, 0.55);
  const topCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.56, 0.09, 0.30)), oakWarmMat);
  topCornice.position.set(0, 3.16, 0.56);
  counterGroup.add(topHeaderBar, topCornice);

  // 玛莎前台招牌牌匾
  const marthaSignTex = makeCanvasTex(512, 112, (c, w, h) => {
    c.fillStyle = '#2d1c12';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d6a84f';
    c.lineWidth = 6;
    c.strokeRect(6, 6, w - 12, h - 12);
    c.fillStyle = '#fef3c7';
    c.font = 'bold 34px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('玛莎接待前台 · 委托结算与魔晶鉴定', w * 0.5, 68);
  });
  const marthaSign = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.4, 0.52, 0.08)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: marthaSignTex, roughness: 0.55 }))
  );
  marthaSign.position.set(0, 2.88, 0.56);
  counterGroup.add(marthaSign);

  // 台面道具：摊开的登记簿、墨水瓶羽毛笔、委托印章盒
  const ledgerTex = makeCanvasTex(256, 192, (c, w, h) => {
    c.fillStyle = '#f8f0dc';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#4a2f1d';
    c.fillRect(w * 0.5 - 3, 0, 6, h);
    c.strokeStyle = '#9ca3af';
    c.lineWidth = 2;
    for (let y = 24; y < h - 16; y += 22) {
      c.beginPath(); c.moveTo(16, y); c.lineTo(w * 0.5 - 12, y); c.stroke();
      c.beginPath(); c.moveTo(w * 0.5 + 12, y); c.lineTo(w - 16, y); c.stroke();
    }
    c.fillStyle = '#7c1d26';
    c.fillRect(w - 58, h - 46, 28, 22);
  });
  const ledger = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.68, 0.05, 0.46)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: ledgerTex, roughness: 0.78 }))
  );
  ledger.position.set(-1.25, 1.2, 0.24);
  ledger.rotation.y = 0.14;
  const inkwell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.07, 0.11, 10)), ironMat);
  inkwell.position.set(-0.78, 1.23, 0.18);
  const quill = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.035, 0.34, 5)), ivoryMat);
  quill.position.set(-0.74, 1.38, 0.18);
  quill.rotation.z = -0.38;
  const stampBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.11, 0.28)), oakDarkMat);
  stampBox.position.set(1.38, 1.22, 0.22);
  const inkPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.04, 0.16)), crimsonClothMat);
  inkPad.position.set(1.38, 1.29, 0.22);
  counterGroup.add(ledger, inkwell, quill, stampBox, inkPad);

  // ★ 招牌核心道具：黄铜魔晶鉴定天平秤 + 北林冰魔核
  const scaleGroup = new THREE.Group();
  scaleGroup.position.set(0.18, 1.18, 0.18);
  counterGroup.add(scaleGroup);

  const scaleBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.26, 0.34, 0.12, 12)), brassMat);
  scaleBase.position.y = 0.06;
  const socketMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 1.1,
    roughness: 0.15,
  }));
  const crystalSocket = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.032, 8, 20)), socketMat);
  crystalSocket.rotation.x = Math.PI * 0.5;
  crystalSocket.position.y = 0.13;
  const scalePillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.058, 0.78, 10)), brassMat);
  scalePillar.position.y = 0.48;
  const dialArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 24, Math.PI)), brassMat);
  dialArc.position.set(0, 0.66, 0.04);
  scaleGroup.add(scaleBase, crystalSocket, scalePillar, dialArc);

  // 刻度指针（交互时猛然飙升）
  const pointerPivot = new THREE.Group();
  pointerPivot.position.set(0, 0.66, 0.06);
  const pointerNeedle = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.018, 0.24, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.8 }))
  );
  pointerNeedle.position.y = 0.12;
  pointerPivot.add(pointerNeedle);
  scaleGroup.add(pointerPivot);

  // 可真实倾斜摆动的天平横梁 + 双悬铜盘
  const scaleBeamPivot = new THREE.Group();
  scaleBeamPivot.position.set(0, 0.86, 0);
  const beamBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.045, 0.05)), brassMat);
  scaleBeamPivot.add(beamBar);

  function makeScalePan(px) {
    const pg = new THREE.Group();
    pg.position.set(px, 0, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.44, 5)), brassMat);
      chain.position.set(Math.cos(a) * 0.07, -0.22, Math.sin(a) * 0.07);
      chain.rotation.z = Math.cos(a) * 0.28;
      chain.rotation.x = -Math.sin(a) * 0.28;
      pg.add(chain);
    }
    const dish = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.16, 0.05, 16)), brassMat);
    dish.position.y = -0.44;
    pg.add(dish);
    return pg;
  }
  const panLeft = makeScalePan(-0.46);
  const panRight = makeScalePan(0.46);
  // 左盘放置黄铜标准砝码
  [[-0.05, 0.06, 0.08], [0.06, 0.045, 0.06]].forEach(([wx, wy, wh]) => {
    const wt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.05, wh, 10)), copperMat);
    wt.position.set(wx, -0.41 + wy * 0.5, 0);
    panLeft.add(wt);
  });

  // 右盘安放：璀璨北林冰魔核（棱晶 + 内核 + 冰光环）
  const iceCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 1.35,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const iceCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), iceCoreMat);
  iceCore.scale.set(0.85, 1.45, 0.85);
  iceCore.position.y = -0.24;
  panRight.add(iceCore);

  scaleBeamPivot.add(panLeft, panRight);
  scaleGroup.add(scaleBeamPivot);

  // 1.9 大厅核心景观③ · 精雕木构「大酒桶吧台」（凹框镶板 + 黄铜脚踏轨 + 背后三层酒架 + 悬吊啤酒桶 + 请客铜钟）
  const barGroup = new THREE.Group();
  barGroup.position.set(-10.0, 0, -4.8);
  root.add(barGroup);

  const barCounter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.12, 1.06, 0.98)), oakMidMat);
  barCounter.position.set(0, 0.53, 0.95);
  barCounter.castShadow = true;
  barCounter.receiveShadow = true;
  const barTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.42, 0.11, 1.26)), oakWarmMat);
  barTop.position.set(0, 1.11, 0.98);
  const barBrassLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.44, 0.03, 0.03)), brassMat);
  barBrassLip.position.set(0, 1.11, 1.61);
  barGroup.add(barCounter, barTop, barBrassLip);
  addCarvedCounterFront(barGroup, 4.12, 1.06, 0.98, 4, 0.95);

  // 三只并排鼓腹橡木主酒桶 + 雕花木托架 + 接酒铜盘
  [-1.28, 0, 1.28].forEach((bx) => {
    const keg = createCooperedKeg(0.50, 1.16, { withTap: true, withBung: true });
    keg.position.set(bx, 1.38, -0.35);
    const rack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.88, 0.94)), oakDarkMat);
    rack.position.set(bx, 0.44, -0.35);
    const dripTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.14, 0.06, 12)), copperMat);
    dripTray.position.set(bx, 0.91, 0.30);
    barGroup.add(keg, rack, dripTray);
  });

  // 吧台背后宏伟三层雕木酒柜架（侧壁柱 + 拱形檐冠 + 铜防滑栏 + 27 支各色酒瓶/锡杯/铜壶）
  const backRack = new THREE.Group();
  backRack.position.set(0, 0, -1.04);
  const rackBackboard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.06, 2.55, 0.08)), oakPanelInsetMat);
  rackBackboard.position.set(0, 3.35, -0.06);
  backRack.add(rackBackboard);
  [-1.98, -0.66, 0.66, 1.98].forEach((px, pi) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pi === 0 || pi === 3 ? 0.16 : 0.10, 2.62, 0.34)), oakDarkMat);
    col.position.set(px, 3.38, 0.08);
    backRack.add(col);
  });
  // 顶部雕花檐冠与中央铜纹章
  const rackCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.36, 0.16, 0.44)), oakDarkMat);
  rackCrown.position.set(0, 4.70, 0.12);
  const rackTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.46, 0.08, 0.48)), oakWarmMat);
  rackTrim.position.set(0, 4.82, 0.14);
  const rackEmblem = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.032, 6, 14)), brassMat);
  rackEmblem.position.set(0, 4.72, 0.36);
  backRack.add(rackCrown, rackTrim, rackEmblem);

  const bottleCols = [0x15803d, 0xb45309, 0x991b1b, 0x0369a1, 0xd97706, 0x6b21a8, 0x0f766e];
  const shelfYs = [2.25, 3.02, 3.78];
  shelfYs.forEach((sy, tier) => {
    const plank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.08, 0.10, 0.36)), oakWarmMat);
    plank.position.set(0, sy, 0.10);
    const guardBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 3.96, 6)), brassMat);
    guardBar.rotation.z = Math.PI * 0.5;
    guardBar.position.set(0, sy + 0.11, 0.26);
    backRack.add(plank, guardBar);

    for (let i = 0; i < 9; i++) {
      const bx = -1.62 + i * 0.405;
      if (tier === 0 && i % 3 === 1) {
        // 下层点缀锡制大酒壶与叠放铜杯
        const pitcher = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.095, 0.28, 10)), i % 2 === 0 ? copperMat : steelMat);
        pitcher.position.set(bx, sy + 0.19, 0.10);
        backRack.add(pitcher);
      } else {
        const bMat = tracker.mat(new THREE.MeshStandardMaterial({
          color: bottleCols[(i + tier * 2) % bottleCols.length],
          roughness: 0.14,
          metalness: 0.18,
        }));
        const bh = 0.24 + ((i + tier) % 3) * 0.06;
        const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.065, bh, 8)), bMat);
        body.position.set(bx, sy + 0.05 + bh * 0.5, 0.10);
        const neck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.032, 0.13, 7)), bMat);
        neck.position.set(bx, sy + 0.05 + bh + 0.06, 0.10);
        const cork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.020, 0.04, 6)), oakWarmMat);
        cork.position.set(bx, sy + 0.05 + bh + 0.13, 0.10);
        backRack.add(body, neck, cork);
      }
    }
  });
  barGroup.add(backRack);

  // ★ 吧台上方悬吊橡木啤酒桶阵列（3 只鼓腹精雕啤酒桶 + 锻铁悬吊箍架 + 悬链直连二层廊架梁）
  const gantryBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.2, 0.18, 0.20)), oakDarkMat);
  gantryBeam.position.set(0, 4.92, 0.42);
  barGroup.add(gantryBeam);
  [-1.22, 0, 1.22].forEach((hx, hi) => {
    const hangKeg = createCooperedKeg(0.32, 0.78, { withTap: true, withBung: false });
    hangKeg.position.set(hx, 3.88, 0.44);
    hangKeg.rotation.x = 0.08;
    barGroup.add(hangKeg);
    // 前后锻铁悬吊抱箍与铁链
    [-0.22, 0.22].forEach((cz) => {
      const strap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.335, 0.020, 6, 18)), ironMat);
      strap.position.set(hx, 3.88, 0.44 + cz);
      const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.76, 6)), ironMat);
      chain.position.set(hx, 4.52, 0.44 + cz);
      barGroup.add(strap, chain);
    });
    if (hi === 1) {
      // 中央悬桶吊挂铁牌
      const tag = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.18, 0.03)), oakDarkMat);
      tag.position.set(hx, 3.44, 0.68);
      barGroup.add(tag);
    }
  });

  // 吧台一排泡沫麦酒杯（敲钟时涌起欢腾金泡）
  const foamMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.72 }));
  const mugPositions = [-1.45, -0.92, -0.35, 0.25, 0.78];
  mugPositions.forEach((mx) => {
    const mug = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.065, 0.18, 10)), oakWarmMat);
    mug.position.set(mx, 1.24, 1.05);
    const mugRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.009, 5, 12)), brassMat);
    mugRim.rotation.x = Math.PI * 0.5;
    mugRim.position.set(mx, 1.32, 1.05);
    const foam = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.076, 10, 8)), foamMat);
    foam.scale.set(1, 0.58, 1);
    foam.position.set(mx, 1.34, 1.05);
    barGroup.add(mug, mugRim, foam);
  });

  // 吧台右角高悬「请客铜钟」
  const bellBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 1.15, 0.12)), oakDarkMat);
  bellBracket.position.set(1.62, 1.72, 1.05);
  const bellArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.1, 0.1)), ironMat);
  bellArm.position.set(1.42, 2.26, 1.05);
  barGroup.add(bellBracket, bellArm);

  const bellPivot = new THREE.Group();
  bellPivot.position.set(1.22, 2.22, 1.05);
  const bellBody = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.34, 16, 1, true)), brassMat);
  bellBody.position.y = -0.18;
  const bellRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.025, 8, 18)), brassMat);
  bellRim.rotation.x = Math.PI * 0.5;
  bellRim.position.y = -0.34;
  const bellClapper = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.05, 8, 8)), copperMat);
  bellClapper.position.y = -0.36;
  const pullRope = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 6)), crimsonClothMat);
  pullRope.position.y = -0.58;
  bellPivot.add(bellBody, bellRim, bellClapper, pullRope);
  barGroup.add(bellPivot);

  // 1.10 大厅核心景观④ · 全面精雕粗石大壁炉（多层石台 + 拱券块石炉口 + 雕木炉台架 + 锻铁炉架吊锅 + 收分烟囱 + 曲角冰鹿徽饰）
  const fireplace = H.createFireplace(tracker, { width: 3.1, height: 2.6, color: 0xb8afa3 });
  fireplace.group.position.set(-6.4, 0, -5.4);
  root.add(fireplace.group);

  // 粗石高烟囱胸墙（分层收分 + 石腰线 + PBR Ashlar 法线）
  const chimneyTex = cloneSharedTex(worldTex.stoneWall('warm'), 2.2, 4.5);
  const chimneyMat = makePbrMat({
    map: chimneyTex,
    color: 0xa69d91,
    roughness: 0.88,
    metalness: 0.04,
  }, 'ashlar', 2.2, 4.5, 0.80);
  const chimneyBreast = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.68, 3.2, 0.98)), chimneyMat);
  chimneyBreast.position.set(-6.4, 4.25, -5.58);
  const chimneyMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 3.6, 0.90)), chimneyMat);
  chimneyMid.position.set(-6.4, 7.65, -5.62);
  const chimneyTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 2.8, 0.84)), chimneyMat);
  chimneyTop.position.set(-6.4, 10.85, -5.66);
  const chimBelt1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.86, 0.18, 1.12)), stoneCarvedMat);
  chimBelt1.position.set(-6.4, 5.88, -5.56);
  const chimBelt2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.56, 0.16, 1.04)), stoneCarvedMat);
  chimBelt2.position.set(-6.4, 9.48, -5.60);

  // 双层倒角石砌壁炉台 + 炉口精雕石颊柱、拱券块石与拱心石
  const hearthPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.06, 0.14, 1.82)), stoneCarvedMat);
  hearthPad.position.set(-6.4, 0.07, -4.92);
  hearthPad.receiveShadow = true;
  const hearthInnerPad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.48, 0.08, 1.32)), stoneDarkMat);
  hearthInnerPad.position.set(-6.4, 0.17, -5.06);
  [-1, 1].forEach((side) => {
    // 壁炉左右阶梯石颊柱
    const pierBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.42, 0.78)), stoneDarkMat);
    pierBase.position.set(-6.4 + side * 1.40, 0.36, -5.18);
    const pierShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 1.72, 0.68)), stoneCarvedMat);
    pierShaft.position.set(-6.4 + side * 1.40, 1.42, -5.18);
    const pierCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.20, 0.78)), stoneTrimMat);
    pierCap.position.set(-6.4 + side * 1.40, 2.34, -5.15);
    // 炉台石挡火缘
    const curb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.14, 1.24)), stoneTrimMat);
    curb.position.set(-6.4 + side * 1.88, 0.21, -4.78);
    // 炉膛内锻铁炉架（andirons）
    const dogBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.08, 0.76)), ironMat);
    dogBar.position.set(-6.4 + side * 0.62, 0.28, -5.22);
    const dogPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.048, 0.56, 8)), ironMat);
    dogPost.position.set(-6.4 + side * 0.62, 0.50, -4.88);
    const dogFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 8, 8)), brassMat);
    dogFinial.position.set(-6.4 + side * 0.62, 0.80, -4.88);
    root.add(pierBase, pierShaft, pierCap, curb, dogBar, dogPost, dogFinial);
  });
  // 炉口上方 7 块放射楔形拱券石与突出拱心石
  for (let vi = -3; vi <= 3; vi++) {
    const isKey = vi === 0;
    const ang = vi * 0.14;
    const voussoir = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(isKey ? 0.34 : 0.28, isKey ? 0.42 : 0.32, isKey ? 0.26 : 0.20)),
      isKey ? stoneCarvedMat : (vi % 2 === 0 ? stoneTrimMat : stoneDarkMat)
    );
    voussoir.position.set(-6.4 + vi * 0.34, 2.26 + Math.cos(ang * 2.2) * 0.06, -4.96 + (isKey ? 0.04 : 0));
    voussoir.rotation.z = -ang;
    root.add(voussoir);
  }
  // 炉台托架与饰物（精准收于 near.js y=2.66 楣梁下方）
  [-1.32, -0.52, 0.52, 1.32].forEach((cx) => {
    const corb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.24, 0.34)), stoneCarvedMat);
    corb.position.set(-6.4 + cx, 2.40, -4.98);
    root.add(corb);
  });
  // 悬锅锻铁转臂与铁链吊锅
  const cranePivot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 6)), ironMat);
  cranePivot.position.set(-7.32, 1.05, -5.26);
  const craneArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.045, 0.045)), ironMat);
  craneArm.position.set(-6.86, 1.56, -5.26);
  const potChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.46, 5)), ironMat);
  potChain.position.set(-6.4, 1.32, -5.25);
  const stewPot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 12, 10)), ironMat);
  stewPot.scale.set(1, 0.78, 1);
  stewPot.position.set(-6.4, 0.92, -5.25);
  const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.024, 6, 14)), ironMat);
  potRim.rotation.x = Math.PI * 0.5;
  potRim.position.set(-6.4, 1.09, -5.25);
  root.add(chimneyBreast, chimneyMid, chimneyTop, chimBelt1, chimBelt2, hearthPad, hearthInnerPad, cranePivot, craneArm, potChain, stewPot, potRim);

  // 壁炉正上方：精雕巨型曲角冰鹿徽饰 + 交叉双刃战斧 + 冰蓝符文颈环
  const trophyGroup = new THREE.Group();
  trophyGroup.position.set(-6.4, 3.68, -5.02);
  root.add(trophyGroup);

  const plaque = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.70, 0.52, 0.14, 8)), oakDarkMat);
  plaque.rotation.x = Math.PI * 0.5;
  const plaqueRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.045, 8, 16)), brassMat);
  plaqueRim.position.z = 0.06;
  const stagHead = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.28, 0.68, 8)), oakMidMat);
  stagHead.rotation.x = Math.PI * 0.55;
  stagHead.position.set(0, -0.08, 0.34);
  const trophyRuneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.55,
    roughness: 0.2,
  }));
  const runeCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.032, 8, 18)), trophyRuneMat);
  runeCollar.position.set(0, -0.02, 0.16);
  trophyGroup.add(plaque, plaqueRim, stagHead, runeCollar);

  // 对称自然弯曲分叉巨型冰鹿角（CatmullRomCurve3 曲线实体角，彻底告别直圆柱拼接）+ 背后交叉双刃战斧
  [-1, 1].forEach((side) => {
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.16, 0.14, 0.24),
      new THREE.Vector3(side * 0.48, 0.36, 0.38),
      new THREE.Vector3(side * 0.88, 0.68, 0.36),
      new THREE.Vector3(side * 1.24, 1.06, 0.26),
    ]);
    const mainHorn = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.048, 8, false)), ivoryMat);
    const tineCurve1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.42, 0.32, 0.37),
      new THREE.Vector3(side * 0.48, 0.64, 0.48),
      new THREE.Vector3(side * 0.42, 0.92, 0.44),
    ]);
    const tine1 = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tineCurve1, 10, 0.030, 7, false)), ivoryMat);
    const tineCurve2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.78, 0.58, 0.36),
      new THREE.Vector3(side * 0.92, 0.90, 0.42),
      new THREE.Vector3(side * 0.86, 1.18, 0.38),
    ]);
    const tine2 = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tineCurve2, 10, 0.026, 7, false)), ivoryMat);
    const tineCurve3 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.98, 0.78, 0.33),
      new THREE.Vector3(side * 1.26, 0.82, 0.28),
      new THREE.Vector3(side * 1.42, 0.72, 0.22),
    ]);
    const tine3 = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tineCurve3, 8, 0.024, 6, false)), ivoryMat);

    const battleAxe = new THREE.Group();
    battleAxe.rotation.z = side * 0.65;
    battleAxe.position.z = -0.02;
    const haft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.038, 2.22, 8)), oakDarkMat);
    const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.38, 0.04)), steelMat);
    blade.position.set(side * 0.20, 0.78, 0);
    const backSpike = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.06, 0.24, 4)), steelMat);
    backSpike.rotation.z = side * Math.PI * 0.5;
    backSpike.position.set(-side * 0.14, 0.78, 0);
    const pommel = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.058, 8, 8)), brassMat);
    pommel.position.y = -1.12;
    battleAxe.add(haft, blade, backSpike, pommel);
    trophyGroup.add(mainHorn, tine1, tine2, tine3, battleAxe);
  });

  // 1.11 大厅核心景观⑤ · 巨幅手绘羊皮卷「澄岚北林作战地图墙」（x: 11.4, z: -4.8）
  const mapWallGroup = new THREE.Group();
  mapWallGroup.position.set(11.4, 2.38, -5.78);
  root.add(mapWallGroup);

  const northMapTex = makeCanvasTex(1024, 640, (c, w, h) => {
    // 复古羊皮纸底色与边缘烘焦渐变
    const bg = c.createRadialGradient(w * 0.5, h * 0.5, 60, w * 0.5, h * 0.5, w * 0.62);
    bg.addColorStop(0, '#f4e5c3');
    bg.addColorStop(0.75, '#e2c997');
    bg.addColorStop(1, '#b6905c');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 经纬航线网
    c.strokeStyle = 'rgba(92,60,32,0.18)';
    c.lineWidth = 1.5;
    for (let x = 64; x < w; x += 88) { c.beginPath(); c.moveTo(x, 24); c.lineTo(x, h - 24); c.stroke(); }
    for (let y = 64; y < h; y += 84) { c.beginPath(); c.moveTo(24, y); c.lineTo(w - 24, y); c.stroke(); }

    // 蜿蜒澄岚寒雾溪流
    c.strokeStyle = '#3b82f6';
    c.lineWidth = 14;
    c.beginPath();
    c.moveTo(88, h - 78);
    c.bezierCurveTo(260, h - 180, 380, 290, 560, 250);
    c.bezierCurveTo(720, 210, 820, 120, 940, 86);
    c.stroke();
    c.strokeStyle = '#93c5fd';
    c.lineWidth = 5;
    c.stroke();

    // 等高线山脊与北林针叶树符号
    c.strokeStyle = 'rgba(110,72,38,0.42)';
    c.lineWidth = 2.5;
    [[310, 210, 130, 85], [680, 230, 165, 110], [790, 440, 145, 90]].forEach(([cx, cy, rx, ry]) => {
      for (let k = 1; k <= 3; k++) {
        c.beginPath();
        c.ellipse(cx, cy, rx * (k / 3), ry * (k / 3), 0.25, 0, Math.PI * 2);
        c.stroke();
      }
    });
    // 山峰三角
    c.fillStyle = '#6b4c35';
    [[260, 165], [320, 145], [640, 160], [720, 135], [780, 175]].forEach(([mx, my]) => {
      c.beginPath(); c.moveTo(mx, my - 38); c.lineTo(mx + 34, my + 18); c.lineTo(mx - 34, my + 18); c.closePath(); c.fill();
      c.fillStyle = '#f8fafc';
      c.beginPath(); c.moveTo(mx, my - 38); c.lineTo(mx + 12, my - 16); c.lineTo(mx - 12, my - 16); c.closePath(); c.fill();
      c.fillStyle = '#6b4c35';
    });
    // 森林小松树印记
    c.fillStyle = '#2d5a3b';
    for (let i = 0; i < 42; i++) {
      const tx = 170 + ((i * 173) % 720);
      const ty = 130 + ((i * 131) % 360);
      c.beginPath(); c.moveTo(tx, ty - 14); c.lineTo(tx + 9, ty + 6); c.lineTo(tx - 9, ty + 6); c.closePath(); c.fill();
    }

    // 标题、地标中文标注与罗盘玫瑰
    c.strokeStyle = '#4a2c16';
    c.lineWidth = 10;
    c.strokeRect(18, 18, w - 36, h - 36);
    c.fillStyle = '#3b1f0f';
    c.font = 'bold 38px Georgia, serif';
    c.textAlign = 'left';
    c.fillText('澄岚镇 · 北林魔兽情势作战图', 46, 68);
    c.font = 'bold 26px sans-serif';
    c.fillText('◆ 澄岚镇', 88, h - 52);
    c.fillText('▲ 霜狼岭', 238, 224);
    c.fillText('▲ 冰熊寒巢', 658, 218);
    c.fillText('≈ 寒雾溪渡口', 462, 310);
    c.fillText('✦ 古松林隙', 748, 466);

    // 右下角罗盘玫瑰
    const rcx = w - 102, rcy = h - 98;
    c.strokeStyle = '#7c2d12';
    c.lineWidth = 3;
    c.beginPath(); c.arc(rcx, rcy, 44, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#991b1b';
    c.beginPath(); c.moveTo(rcx, rcy - 42); c.lineTo(rcx + 11, rcy); c.lineTo(rcx, rcy + 42); c.lineTo(rcx - 11, rcy); c.closePath(); c.fill();
    c.font = 'bold 20px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('N', rcx, rcy - 50);
  });

  const mapFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.05, 2.68, 0.16)), oakDarkMat);
  const mapFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(3.8, 2.4)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: northMapTex, roughness: 0.78 }))
  );
  mapFace.position.z = 0.09;
  mapWallGroup.add(mapFrame, mapFace);

  // 地图上 6 枚可逐个点亮脉冲的 3D 赤红魔兽出没图钉 + 警戒连线
  const mapPinSpecs = [
    { x: -1.05, y: 0.42, name: '霜狼岭北坡' },
    { x: -0.42, y: 0.68, name: '旧伐木哨所' },
    { x: 0.14, y: -0.05, name: '寒雾溪渡口' },
    { x: 0.72, y: 0.48, name: '冰熊寒巢外围' },
    { x: 1.24, y: 0.14, name: '雪松断崖' },
    { x: 0.96, y: -0.58, name: '古松林隙' },
  ];
  const mapPins = mapPinSpecs.map((p) => {
    const headMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: 0.25,
      roughness: 0.25,
    }));
    const pinHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 10, 10)), headMat);
    pinHead.position.set(p.x, p.y, 0.16);
    const needle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6)), steelMat);
    needle.rotation.x = Math.PI * 0.5;
    needle.position.set(p.x, p.y, 0.11);
    const ringMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.09, 0.16, 20)), ringMat);
    ring.position.set(p.x, p.y, 0.105);
    mapWallGroup.add(pinHead, needle, ring);
    return { head: pinHead, headMat, ring, ringMat, active: false, pulsePhase: 0, name: p.name };
  });

  // 警戒连线（连接相邻魔兽出没点）
  const mapLinks = [];
  for (let i = 0; i < mapPinSpecs.length - 1; i++) {
    const a = mapPinSpecs[i], b = mapPinSpecs[i + 1];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const lMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const lineMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(len, 0.028)), lMat);
    lineMesh.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 0.102);
    lineMesh.rotation.z = Math.atan2(dy, dx);
    mapWallGroup.add(lineMesh);
    mapLinks.push({ mat: lMat, active: false });
  }

  // 1.12 三套厚实粗木长桌与长条凳（含酒杯、蜡烛、匕首、小钱袋、摊开委托单）
  const tableCandleFlames = [];
  const tableCoords = [
    { x: -6.3, z: -3.25, rotY: 0.04, scale: 0.92 }, // 壁炉暖角中景桌
    { x: -3.6, z: 4.35, rotY: -0.05, scale: 1.0 },  // 前景左中长桌
    { x: 6.4, z: 4.35, rotY: 0.06, scale: 1.0 },    // 前景右中长桌
  ];
  tableCoords.forEach((tc, tidx) => {
    const tg = new THREE.Group();
    tg.position.set(tc.x, 0, tc.z);
    tg.rotation.y = tc.rotY;
    tg.scale.setScalar(tc.scale);

    // 粗木桌面 + 厚重支脚与横撑
    const top = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.85, 0.12, 1.08)), oakWarmMat);
    top.position.y = 0.78;
    top.castShadow = true;
    top.receiveShadow = true;
    tg.add(top);
    [-1.12, 1.12].forEach((lx) => {
      const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.74, 0.86)), oakDarkMat);
      leg.position.set(lx, 0.37, 0);
      tg.add(leg);
    });
    const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.35, 0.1, 0.14)), oakDarkMat);
    stretcher.position.y = 0.24;
    tg.add(stretcher);

    // 两侧长条木凳
    [-0.86, 0.86].forEach((bz) => {
      const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.55, 0.08, 0.36)), oakMidMat);
      seat.position.set(0, 0.44, bz);
      [-0.95, 0.95].forEach((bx) => {
        const bleg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.42, 0.32)), oakDarkMat);
        bleg.position.set(bx, 0.21, bz);
        tg.add(bleg);
      });
      tg.add(seat);
    });

    // 桌面叙事小物：酒杯、蜡烛、匕首、小钱袋与摊开的委托单
    [-0.88, 0.72].forEach((mx, mi) => {
      const mug = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.058, 0.16, 9)), oakMidMat);
      mug.position.set(mx, 0.92, mi === 0 ? 0.22 : -0.18);
      const fm = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068, 8, 6)), foamMat);
      fm.scale.set(1, 0.5, 1);
      fm.position.set(mx, 1.01, mi === 0 ? 0.22 : -0.18);
      tg.add(mug, fm);
    });
    // 桌中蜡烛
    const candleWax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.052, 0.22, 8)), ivoryMat);
    candleWax.position.set(0.05, 0.95, -0.05);
    const candleFlame = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.036, 0.12, 6)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf7a }))
    );
    candleFlame.position.set(0.05, 1.12, -0.05);
    tableCandleFlames.push({ mesh: candleFlame, phase: tidx * 2.1 });
    // 摊开委托纸卷 + 小皮钱袋 + 铁匕首
    const sheet = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.46, 0.32)),
      tracker.mat(new THREE.MeshStandardMaterial({ map: posterTexMap.misc, roughness: 0.85 }))
    );
    sheet.rotation.x = -Math.PI * 0.5;
    sheet.rotation.z = 0.22 - tidx * 0.14;
    sheet.position.set(-0.28, 0.848, 0.14);
    const pouch = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.085, 8, 8)), oakDarkMat);
    pouch.scale.set(1, 0.82, 0.9);
    pouch.position.set(0.38, 0.91, 0.24);
    const daggerBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.015, 0.045)), steelMat);
    daggerBlade.position.set(0.95, 0.855, 0.12);
    daggerBlade.rotation.y = 0.45;
    const daggerHilt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.03, 0.09)), oakDarkMat);
    daggerHilt.position.set(1.12, 0.86, 0.04);
    daggerHilt.rotation.y = 0.45;

    tg.add(candleWax, candleFlame, sheet, pouch, daggerBlade, daggerHilt);
    root.add(tg);
  });

  // 天花板双巨型铁艺蜡烛吊灯 + 锻铁悬链直连锤梁穹顶
  const chandeliers = [
    H.createChandelier(tracker, { radius: 1.55, candles: 10, withLight: true }),
    H.createChandelier(tracker, { radius: 1.55, candles: 10, withLight: true }),
  ];
  chandeliers[0].group.position.set(-4.6, 6.25, -0.4);
  chandeliers[1].group.position.set(4.8, 6.25, -0.4);
  chandeliers.forEach((ch) => {
    const suspChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 5.2, 6)), ironMat);
    suspChain.position.set(ch.group.position.x, 9.65, ch.group.position.z);
    const ceilingRose = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.14, 0.12, 10)), brassMat);
    ceilingRose.position.set(ch.group.position.x, 12.18, ch.group.position.z);
    archGroup.add(suspChain, ceilingRose);
    root.add(ch.group);
  });

  // ===========================================================================
  // PASS 2 · 再精细化（Artisan Props & Storytelling Micro-Details）
  // ===========================================================================
  const propsGroup = new THREE.Group();
  root.add(propsGroup);

  // 2.1 玛莎前台后方分类羊皮档案架 + 「冒险者等级牌匾」（铜/银/金/白金）
  const archiveShelf = H.createBookshelf(tracker, { width: 2.8, height: 3.65, depth: 0.56 });
  archiveShelf.position.set(4.8, 0, -5.65);
  propsGroup.add(archiveShelf);

  const rankPlaqueTex = makeCanvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#2c1c12';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d4a64a';
    c.lineWidth = 8;
    c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#fde68a';
    c.font = 'bold 30px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('冒 险 者 等 级 勋 牌', w * 0.5, 48);

    const tiers = [
      { label: '铜', col: '#b87333', edge: '#f6ad55' },
      { label: '银', col: '#94a3b8', edge: '#f1f5f9' },
      { label: '金', col: '#d97706', edge: '#fef08a' },
      { label: '白金', col: '#7dd3fc', edge: '#ffffff' },
    ];
    tiers.forEach((t, i) => {
      const cx = 76 + i * 120;
      const cy = 148;
      c.fillStyle = t.col;
      c.beginPath();
      c.moveTo(cx, cy - 48); c.lineTo(cx + 38, cy - 26); c.lineTo(cx + 32, cy + 32); c.lineTo(cx, cy + 52);
      c.lineTo(cx - 32, cy + 32); c.lineTo(cx - 38, cy - 26); c.closePath();
      c.fill();
      c.strokeStyle = t.edge;
      c.lineWidth = 4;
      c.stroke();
      c.fillStyle = '#1e130c';
      c.font = 'bold 26px sans-serif';
      c.fillText(t.label, cx, cy + 8);
    });
  });
  const rankPlaque = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(2.15, 1.05, 0.08)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: rankPlaqueTex, roughness: 0.45, metalness: 0.2 }))
  );
  rankPlaque.position.set(7.65, 2.55, -5.88);
  propsGroup.add(rankPlaque);

  // 2.2 柱间垂悬边陲公会纹章旗帜（微风轻拂）
  const bannerTex = makeCanvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#7f1d24';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1e293b';
    c.fillRect(22, 0, w - 44, h - 54);
    c.strokeStyle = '#d4a64a';
    c.lineWidth = 10;
    c.strokeRect(18, 14, w - 36, h - 68);
    // 顶部星辰与交叉双斧徽记
    c.fillStyle = '#fbbf24';
    c.beginPath(); c.arc(w * 0.5, 152, 46, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1e293b';
    c.beginPath(); c.arc(w * 0.5, 152, 30, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#fef3c7';
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(64, 240); c.lineTo(w - 64, 380);
    c.moveTo(w - 64, 240); c.lineTo(64, 380);
    c.stroke();
  });
  const bannerMat = makePbrMat({
    map: bannerTex,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }, 'tapestry', 1.5, 2.5, 0.42);
  const banners = [];
  [-15.4, -10.4, 0.2, 5.4, 10.4, 15.4].forEach((bx, i) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 8.55, -5.32);
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 8)), brassMat);
    bar.rotation.z = Math.PI * 0.5;
    const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.88, 1.85)), bannerMat);
    cloth.position.y = -0.94;
    bg.add(bar, cloth);
    propsGroup.add(bg);
    banners.push({ group: bg, phase: i * 1.3 });
  });

  // 2.3 旧披风衣帽架（正门旁）+ 冒险者整备武器架（北林后门旁）
  const coatRack = new THREE.Group();
  coatRack.position.set(-14.6, 0, -3.55);
  const rackPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.06, 2.05, 8)), oakDarkMat);
  rackPole.position.y = 1.02;
  const rackBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.34, 0.14, 8)), oakDarkMat);
  rackBase.position.y = 0.07;
  const cloakMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.92 }));
  const cloak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 1.25, 10)), cloakMat);
  cloak.position.set(0.12, 1.25, 0.06);
  const rangerHat = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 0.22, 10)), oakMidMat);
  rangerHat.position.set(-0.08, 2.08, 0);
  coatRack.add(rackPole, rackBase, cloak, rangerHat);
  propsGroup.add(coatRack);

  // 北林整备武器架（长矛、圆盾、火把束）
  const armoryRack = new THREE.Group();
  armoryRack.position.set(14.85, 0, -3.55);
  armoryRack.rotation.y = -0.35;
  const rFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 1.95, 0.45)), oakDarkMat);
  rFrameL.position.set(-0.95, 0.975, 0);
  const rFrameR = rFrameL.clone(); rFrameR.position.x = 0.95;
  const rBar1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.0, 0.1, 0.14)), oakMidMat);
  rBar1.position.set(0, 1.45, 0);
  const rBar2 = rBar1.clone(); rBar2.position.y = 0.55;
  armoryRack.add(rFrameL, rFrameR, rBar1, rBar2);
  for (let i = 0; i < 4; i++) {
    const sx = -0.68 + i * 0.28;
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.022, 2.35, 6)), oakWarmMat);
    shaft.position.set(sx, 1.18, 0.06);
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.28, 4)), steelMat);
    tip.position.set(sx, 2.46, 0.06);
    armoryRack.add(shaft, tip);
  }
  const roundShield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16)), oakMidMat);
  roundShield.rotation.x = Math.PI * 0.5 - 0.18;
  roundShield.position.set(0.54, 0.72, 0.22);
  const shieldBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), steelMat);
  shieldBoss.position.set(0.54, 0.73, 0.26);
  armoryRack.add(roundShield, shieldBoss);
  propsGroup.add(armoryRack);

  // 补给木箱与麻袋堆（左右边角丰富叙事层次）
  const burlapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb79b73, roughness: 0.94 }));
  const supplySpots = [
    { x: -13.2, z: -4.85, s: 1.0 },
    { x: 13.7, z: -4.95, s: 0.95 },
    { x: 14.3, z: 3.45, s: 0.85 },
    { x: -13.6, z: 3.65, s: 0.9 },
  ];
  supplySpots.forEach((sp, idx) => {
    const cg = new THREE.Group();
    cg.position.set(sp.x, 0, sp.z);
    cg.scale.setScalar(sp.s);
    const crate1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.76, 0.82)), oakMidMat);
    crate1.position.set(0, 0.38, 0);
    crate1.rotation.y = idx * 0.25;
    const sack1 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.36, 10, 8)), burlapMat);
    sack1.scale.set(1.15, 0.85, 0.95);
    sack1.position.set(0.68, 0.3, 0.16);
    const sack2 = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.32, 10, 8)), burlapMat);
    sack2.scale.set(1.05, 0.8, 0.92);
    sack2.position.set(0.18, 0.98, -0.06);
    cg.add(crate1, sack1, sack2);
    propsGroup.add(cg);
  });

  // 2.4 InstancedMesh 高密度微细节（木梁铁铆钉 / 地面落灰木屑 / 壁炉旁柴火堆 / 桌椅铁角件）
  const dummy = new THREE.Object3D();

  // (a) 木梁铁铆钉 (112 枚)
  const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.05, 6));
  const rivetInst = new THREE.InstancedMesh(rivetGeo, ironMat, trussXs.length * 16);
  let rIdx = 0;
  trussXs.forEach((tx) => {
    for (let j = 0; j < 16; j++) {
      const y = 1.2 + (j % 8) * 1.1;
      const side = j < 8 ? -0.24 : 0.24;
      dummy.position.set(tx + side, y, -5.42);
      dummy.rotation.set(Math.PI * 0.5, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      rivetInst.setMatrixAt(rIdx++, dummy.matrix);
    }
  });
  rivetInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(rivetInst);

  // (b) 壁炉旁整齐堆放柴火 (36 根)
  const logGeo = tracker.geo(new THREE.CylinderGeometry(0.065, 0.072, 0.68, 7));
  const logMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5b3b24, roughness: 0.9 }));
  const logInst = new THREE.InstancedMesh(logGeo, logMat, 36);
  let lIdx = 0;
  for (let row = 0; row < 4; row++) {
    const cols = 9 - row;
    for (let col = 0; col < cols && lIdx < 36; col++) {
      dummy.position.set(-8.65 + col * 0.145 + row * 0.07, 0.08 + row * 0.125, -5.18 + ((lIdx % 3) - 1) * 0.025);
      dummy.rotation.set(Math.PI * 0.5, 0, ((lIdx % 5) - 2) * 0.03);
      dummy.scale.setScalar(0.95 + (lIdx % 3) * 0.05);
      dummy.updateMatrix();
      logInst.setMatrixAt(lIdx++, dummy.matrix);
    }
  }
  logInst.count = lIdx;
  logInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(logInst);

  // (c) 地面木屑与壁炉落灰微粒 (150 处)
  const fleckGeo = tracker.geo(new THREE.PlaneGeometry(0.09, 0.045));
  const fleckMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8a6d4f, roughness: 0.95, side: THREE.DoubleSide }));
  const fleckInst = new THREE.InstancedMesh(fleckGeo, fleckMat, 150);
  let seed = 9137;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 150; i++) {
    dummy.position.set(-14.5 + rnd() * 29.0, 0.012, -4.4 + rnd() * 9.8);
    dummy.rotation.set(-Math.PI * 0.5, 0, rnd() * Math.PI);
    dummy.scale.setScalar(0.6 + rnd() * 1.1);
    dummy.updateMatrix();
    fleckInst.setMatrixAt(i, dummy.matrix);
  }
  fleckInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(fleckInst);

  // (d) 桌椅与补给箱铁角件 (28 处)
  const cornerGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.14));
  const cornerInst = new THREE.InstancedMesh(cornerGeo, ironMat, 36);
  let cIdx = 0;
  tableCoords.forEach((tc) => {
    [[-1.38, -0.5], [1.38, -0.5], [-1.38, 0.5], [1.38, 0.5]].forEach(([ox, oz]) => {
      dummy.position.set(tc.x + ox * tc.scale, 0.78 * tc.scale, tc.z + oz * tc.scale);
      dummy.rotation.set(0, tc.rotY, 0);
      dummy.scale.setScalar(tc.scale);
      dummy.updateMatrix();
      cornerInst.setMatrixAt(cIdx++, dummy.matrix);
    });
  });
  supplySpots.forEach((sp, idx) => {
    const ang = idx * 0.25;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    [[-0.41, -0.38], [0.41, -0.38], [-0.41, 0.38], [0.41, 0.38]].forEach(([ox, oz]) => {
      const rx = (ox * ca + oz * sa) * sp.s;
      const rz = (-ox * sa + oz * ca) * sp.s;
      dummy.position.set(sp.x + rx, 0.72 * sp.s, sp.z + rz);
      dummy.rotation.set(0, ang, 0);
      dummy.scale.setScalar(0.85 * sp.s);
      dummy.updateMatrix();
      cornerInst.setMatrixAt(cIdx++, dummy.matrix);
    });
  });
  cornerInst.count = cIdx;
  cornerInst.instanceMatrix.needsUpdate = true;
  propsGroup.add(cornerInst);

  // ===========================================================================
  // PASS 3 · 高质量化（Cinema Lighting, Volumetric Shaders & Live Atmosphere）
  // ===========================================================================
  // 3.1 暖冷对比补光系统
  const hearthBounceLight = new THREE.PointLight(0xff8e3c, 2.8, 13, 1.6);
  hearthBounceLight.position.set(-6.4, 2.2, -3.4);
  const bountyWarmLight = new THREE.PointLight(0xffd27d, 2.1, 10, 1.5);
  bountyWarmLight.position.set(-2.2, 3.6, -2.9);
  const crystalCoolLight = new THREE.PointLight(0x38bdf8, 2.4, 10.5, 1.6);
  crystalCoolLight.position.set(5.0, 2.3, -3.7);
  const mapAccentLight = new THREE.PointLight(0xffcb82, 1.8, 9.5, 1.6);
  mapAccentLight.position.set(11.4, 3.6, -3.8);
  root.add(hearthBounceLight, bountyWarmLight, crystalCoolLight, mapAccentLight);

  // 3.2 自定义 GLSL Shader ①：壁炉暖烟与升腾热流薄幕
  const smokeMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.45 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        float xWave = sin(vUv.y * 8.0 - uTime * 2.2) * 0.12;
        float cx = abs(vUv.x - 0.5 + xWave);
        float wisp = exp(-cx * cx * 22.0) * smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
        float sparks = pow(max(0.0, sin(vUv.y * 28.0 - uTime * 4.8 + vUv.x * 16.0) * cos(vUv.x * 24.0 + uTime * 2.0)), 8.0);
        vec3 col = mix(vec3(1.0, 0.52, 0.18), vec3(1.0, 0.88, 0.52), sparks);
        float alpha = (wisp * 0.24 + sparks * wisp * 0.9) * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const hearthSmoke = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.1, 2.2)), smokeMat);
  hearthSmoke.position.set(-6.4, 1.45, -4.95);
  root.add(hearthSmoke);

  // 3.3 自定义 GLSL Shader ②：玛莎黄铜魔晶鉴定秤·璀璨蓝紫棱晶估值光柱
  const appraisalBeamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0.0 },
      uColorA: { value: new THREE.Color(0x38bdf8) },
      uColorB: { value: new THREE.Color(0xa855f7) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPower;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float spiral = 0.5 + 0.5 * sin(vUv.x * 25.1327 + vUv.y * 14.0 - uTime * 7.5);
        float vFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        vec3 col = mix(uColorA, uColorB, spiral * 0.65 + vUv.y * 0.35);
        float alpha = vFade * (0.38 + 0.62 * spiral) * uPower;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const appraisalBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.42, 4.4, 16, 1, true)), appraisalBeamMat);
  appraisalBeam.position.set(5.44, 3.65, -4.02);
  appraisalBeam.visible = false;
  root.add(appraisalBeam);

  // ===========================================================================
  // PASS 4 · 创意化（Signature Innovations & Rich Micro-Interactions）
  // ===========================================================================
  // 4.1 权威传送门绑定（100% 同步 world-map-registry.js 3 个出口）
  const portalOverrides = {
    chenglan_town: { x: -14.8, z: 0.9, spawnX: -12.6, spawnZ: 0.8, color: 0xf59e0b },
    jikan: { x: -14.4, z: -1.6, spawnX: -12.4, spawnZ: -0.9, color: 0x7dd3fc },
    northforest: { x: 14.8, z: 0.3, spawnX: 12.6, spawnZ: 0.3, color: 0x34d399 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(tracker, root, meta, portalOverrides, SCENE_META.walkBounds);
  spawns.default = [0.4, 0.7];

  // 4.2 创意特效粒子池准备
  // [特效①] 悬赏公告板·24 张发光飞舞羊皮纸片
  const flyingPapers = [];
  const flyPaperGeo = tracker.geo(new THREE.PlaneGeometry(0.26, 0.34));
  for (let i = 0; i < 24; i++) {
    const fMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xfef08a : 0xfde68a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const m = new THREE.Mesh(flyPaperGeo, fMat);
    m.visible = false;
    root.add(m);
    flyingPapers.push({ mesh: m, mat: fMat, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, life: 0, maxLife: 2.2 });
  }

  // [特效②] 玛莎魔晶秤·28 颗旋转晶尘棱晶粒子
  const crystalMotes = [];
  const moteGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));
  for (let i = 0; i < 28; i++) {
    const mMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x7dd3fc : 0xc084fc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const m = new THREE.Mesh(moteGeo, mMat);
    m.visible = false;
    root.add(m);
    crystalMotes.push({ mesh: m, mat: mMat, angle: (i / 28) * Math.PI * 2, rad: 0.3 + (i % 5) * 0.18, yOff: (i % 7) * 0.22, life: 0 });
  }

  // [特效③] 吧台请客铜钟·3 道金色声波扩散光环 + 24 颗麦酒欢腾金泡
  const bellRings = [];
  for (let i = 0; i < 3; i++) {
    const rMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.24, 0.34, 32)), rMat);
    ring.position.set(-8.78, 1.98, -3.75);
    ring.visible = false;
    root.add(ring);
    bellRings.push({ mesh: ring, mat: rMat, delay: i * 0.24, t: -1 });
  }
  const aleBubbles = [];
  const bubGeo = tracker.geo(new THREE.SphereGeometry(0.042, 8, 8));
  for (let i = 0; i < 24; i++) {
    const bMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const m = new THREE.Mesh(bubGeo, bMat);
    m.visible = false;
    root.add(m);
    aleBubbles.push({ mesh: m, mat: bMat, bx: -10.0 + mugPositions[i % mugPositions.length], bz: -3.75, vy: 0, life: 0 });
  }

  // 交互动态状态机
  let bountyCatIdx = -1;
  let appraisalStep = 0;
  let appraisalTimer = 0;
  let scaleTiltVel = 0;
  let scaleTiltAngle = 0;
  let bellSwingAmp = 0;
  let mapPinLitCount = 0;
  let trophyGlowBoost = 0;

  // 5 处地面微交互提示光印（全部登记入 markers 实时动画）
  const interMarkerDefs = [
    { x: -2.2, z: -1.8, color: 0xfbbf24 },
    { x: 4.8, z: -1.7, color: 0x38bdf8 },
    { x: -9.8, z: -1.8, color: 0xf59e0b },
    { x: 11.4, z: -1.8, color: 0xf87171 },
    { x: -6.4, z: -1.9, color: 0xff8c38 },
  ];
  interMarkerDefs.forEach((im) => {
    const mk = H.createFloorMarker(tracker, { color: im.color, radius: 0.72, isPortal: false });
    mk.group.position.set(im.x, 0, im.z);
    root.add(mk.group);
    markers.push(mk);
  });

  const BOUNTY_DIALOGS = [
    '【北林清野 · 霜狼讨伐】公告板金光一闪，三张赤红通缉令齐齐翻起！赏金 18 枚银币——“北林霜狼近来成群逼近溪口，擅长冰水魔法者优先录用！”',
    '【寒雾药草采集】翠绿火漆委托单旋舞飘起！赏金 12 枚银币——“澄岚药师铺急需晨露时分采摘的寒雾冰蓝草，保持冰晶霜纹完整额外加赏！”',
    '【护送北境商队】琥珀色长途悬赏卷跃出板面！赏金 25 枚银币——“明日拂晓启程前往雪松驿站，附赠澄岚吧台热麦酒与烤肉饼补给券！”',
  ];

  const APPRAISAL_DIALOGS = [
    '玛莎推了推黄铜眼镜，蓝紫晶光冲天而起：“哟，纯度高达九成的北林冰魔核！这成色可不多见——公会出价 42 枚银币，要现在结算吗，小姑娘？”',
    '天平指针猛地弹向满格！玛莎惊叹一声：“居然带着霜狼首领的寒潮共鸣纹？这颗冰核能直接作法杖核心，算你 68 枚银币外加一枚银级功勋章！”',
    '黄铜秤底座水晶槽齐鸣震颤，玛莎笑着拍板：“了不得，这是极北寒流里才凝得出的极品冰晶核——澄岚公会特批 1 枚金币收购，旅费够你悠闲过冬啦！”',
  ];

  // 5 组深度微交互清单（均位于 walkBounds 可达区间）
  const interactables = [
    {
      id: 'guild_bounty_board',
      label: '翻阅悬赏委托公告板',
      prompt: '按 [E] 翻阅悬赏公告板·接单翻牌',
      x: -2.2,
      z: -1.8,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        bountyCatIdx = (bountyCatIdx + 1) % 3;
        bountyPosters.forEach((p) => {
          if (p.cat === bountyCatIdx) p.flipTimer = 1.65;
        });
        // 爆发 24 张发光羊皮卷纸片漫空旋舞
        flyingPapers.forEach((fp, i) => {
          const ang = (i / flyingPapers.length) * Math.PI * 2 + Math.random() * 0.4;
          fp.mesh.position.set(-2.2 + (Math.random() - 0.5) * 2.8, 1.8 + Math.random() * 1.4, -4.15);
          fp.vx = Math.cos(ang) * (1.2 + Math.random() * 1.8);
          fp.vy = 1.6 + Math.random() * 2.2;
          fp.vz = 1.0 + Math.random() * 1.9;
          fp.rx = (Math.random() - 0.5) * 8;
          fp.ry = (Math.random() - 0.5) * 9;
          fp.life = 1.9 + Math.random() * 0.9;
          fp.maxLife = fp.life;
          fp.mesh.visible = true;
        });
        playSfx('paper');
        triggerAtmospherePulse({ color: 0xfbbf24, intensity: 6.2, x: -2.2, y: 3.4, z: -3.2 });
        notify(BOUNTY_DIALOGS[bountyCatIdx], 4400);
      },
    },
    {
      id: 'martha_appraisal_scale',
      label: '玛莎魔晶战利品鉴定台',
      prompt: '按 [E] 放入北林冰魔核·启动黄铜鉴定秤',
      x: 4.8,
      z: -1.7,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const msg = APPRAISAL_DIALOGS[appraisalStep % APPRAISAL_DIALOGS.length];
        appraisalStep++;
        appraisalTimer = 3.4;
        scaleTiltVel = -4.2;
        appraisalBeam.visible = true;
        crystalMotes.forEach((cm, i) => {
          cm.life = 2.6 + (i % 5) * 0.2;
          cm.yOff = (i % 8) * 0.14;
          cm.mesh.visible = true;
        });
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0x38bdf8, intensity: 7.2, x: 5.0, y: 2.8, z: -3.6 });
        notify(msg, 4600);
      },
    },
    {
      id: 'tavern_treat_bell',
      label: '敲响吧台请客铜钟',
      prompt: '按 [E] 敲响请客铜钟·请全场喝热麦酒',
      x: -9.8,
      z: -1.8,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        bellSwingAmp = 0.88;
        bellRings.forEach((r) => { r.t = -r.delay; r.mesh.visible = true; });
        aleBubbles.forEach((ab, i) => {
          ab.mesh.position.set(ab.bx + (Math.random() - 0.5) * 0.25, 1.38, ab.bz + (Math.random() - 0.5) * 0.2);
          ab.vy = 0.9 + Math.random() * 1.1;
          ab.life = 1.6 + (i % 5) * 0.22;
          ab.mesh.visible = true;
        });
        fireplace.stoke(1.9);
        playSfx('bell');
        triggerAtmospherePulse({ color: 0xf59e0b, intensity: 5.8, x: -9.2, y: 2.5, z: -3.6 });
        notify('“铛——铛——！”清脆铜钟响彻公会大厅，全场冒险者高举泡沫翻涌的热麦酒齐声欢呼，连壁炉里的松木火苗都欢快地窜高了一截！', 4300);
      },
    },
    {
      id: 'northforest_map_wall',
      label: '北林作战地图墙标记',
      prompt: '按 [E] 在北林地图墙标记魔兽出没点',
      x: 11.4,
      z: -1.8,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        if (mapPinLitCount < mapPins.length) {
          mapPins[mapPinLitCount].active = true;
          mapPins[mapPinLitCount].pulsePhase = 1.0;
          if (mapPinLitCount > 0) mapLinks[mapPinLitCount - 1].active = true;
          const pinName = mapPins[mapPinLitCount].name;
          mapPinLitCount++;
          notify(`在北林作战图上钉下赤红警戒标记【${pinName}】（已标定 ${mapPinLitCount}/${mapPins.length} 处）：斥候回报该带发现霜狼足迹与寒霜魔力残留。`, 4200);
        } else {
          mapPins.forEach((p) => { p.pulsePhase = 1.4; });
          notify('北林 6 处魔兽出没警戒线全部联通闪烁！从霜狼岭到冰熊寒巢的巡逻路线已完整绘出，随时可经右侧后门出击北林！', 4400);
        }
        playSfx('magic');
        triggerAtmospherePulse({ color: 0xf87171, intensity: 5.0, x: 11.4, y: 2.8, z: -4.4 });
      },
    },
    {
      id: 'guild_hearth_trophy',
      label: '添柴暖炉·瞻仰冰角魔兽饰',
      prompt: '按 [E] 添松木柴火·倾听冰角鹿传说',
      x: -6.4,
      z: -1.9,
      radius: 1.9,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fireplace.stoke(2.15);
        trophyGlowBoost = 2.6;
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xff8c38, intensity: 5.4, x: -6.4, y: 2.4, z: -4.5 });
        notify('松木新柴投入粗石壁炉，噼啪火星扶摇而上，映亮上方巨型冰角鹿饰与双斧徽章——那是十年前澄岚老猎团抵御北林兽潮的荣耀见证。', 4200);
      },
    },
  ];

  // ===========================================================================
  // PASS 3/4 实时动画驱动循环 update(dt, elapsed, env)
  // ===========================================================================
  function update(dt, elapsed, env) {
    const d = Math.min(dt, 0.08);

    // 1. 高窗玻璃与丁达尔体积光柱随昼夜/风暴动态响应
    const winCol = env.duskFactor > 0.45 ? 0xffb36c : env.nightFactor > 0.5 ? 0x7dd3fc : 0xfff0cc;
    const shaftOp = 0.12 + env.sunFactor * 0.14 + env.duskFactor * 0.16 + env.nightFactor * 0.08 + env.lightningFlash * 0.25;
    highWindows.forEach(({ paneMat, shaft }) => {
      paneMat.emissive.setHex(winCol);
      paneMat.emissiveIntensity = 0.85 + env.sunFactor * 0.75 + env.duskFactor * 0.65 + env.lightningFlash * 1.9;
      shaft.setState(winCol, shaftOp, elapsed);
    });

    // 2. 壁炉、吊灯、门灯与桌烛摇曳
    fireplace.update(elapsed);
    smokeMat.uniforms.uTime.value = elapsed;
    smokeMat.uniforms.uIntensity.value = 0.42 + env.nightFactor * 0.25 + trophyGlowBoost * 0.18;
    hearthBounceLight.intensity = 2.4 + Math.sin(elapsed * 11.4) * 0.45 + env.nightFactor * 0.9 + trophyGlowBoost * 0.7;

    chandeliers.forEach((ch, idx) => {
      ch.setBoost(0.95 + env.nightFactor * 0.35 + env.duskFactor * 0.2);
      ch.update(elapsed + idx * 1.4);
      ch.group.rotation.z = Math.sin(elapsed * 0.85 + idx * 2.0) * (0.014 + (env.windStrength || 0.2) * 0.012);
    });
    doorGlowMats.forEach((gm, i) => {
      gm.emissiveIntensity = (1.6 + env.nightFactor * 0.9 + env.duskFactor * 0.5) * (0.94 + 0.06 * Math.sin(elapsed * 6.8 + i));
    });
    tableCandleFlames.forEach((cf) => {
      cf.mesh.scale.y = 0.85 + 0.26 * Math.sin(elapsed * 12.5 + cf.phase);
      cf.mesh.scale.x = 0.9 + 0.14 * Math.cos(elapsed * 9.8 + cf.phase);
    });

    // 3. 柱间公会旗帜微风轻拂
    const draft = 0.015 + (env.windStrength || 0.22) * 0.045;
    banners.forEach((b) => {
      b.group.rotation.x = Math.sin(elapsed * 1.8 + b.phase) * draft;
    });

    // 4. 魔兽角饰冰蓝符文环呼吸与添柴余辉
    trophyGlowBoost = Math.max(0, trophyGlowBoost - d * 1.1);
    trophyRuneMat.emissiveIntensity = 0.45 + 0.22 * Math.sin(elapsed * 2.4) + trophyGlowBoost * 0.9;

    // 5. 【创意亮点①】悬赏公告板委托单翻牌发光 + 飞卷纸片旋舞
    bountyPosters.forEach((p) => {
      const isSelected = p.cat === bountyCatIdx && bountyCatIdx >= 0;
      if (p.flipTimer > 0) {
        p.flipTimer = Math.max(0, p.flipTimer - d);
        const prog = 1.0 - p.flipTimer / 1.65;
        p.mesh.position.z = p.baseZ + Math.sin(prog * Math.PI) * 0.36;
        p.mesh.rotation.y = Math.sin(prog * Math.PI * 2) * 1.25;
      } else {
        p.mesh.position.z = p.baseZ + (isSelected ? 0.04 : 0);
        p.mesh.rotation.y = 0;
      }
      p.mat.emissiveIntensity = isSelected
        ? 0.35 + 0.25 * Math.sin(elapsed * 5.2) + (p.flipTimer > 0 ? 0.65 : 0)
        : 0.0;
    });
    flyingPapers.forEach((fp) => {
      if (fp.life <= 0) return;
      fp.life -= d;
      if (fp.life <= 0) { fp.mesh.visible = false; return; }
      fp.vy -= 1.65 * d;
      fp.mesh.position.x += fp.vx * d + Math.sin(elapsed * 5.5 + fp.rx) * 0.55 * d;
      fp.mesh.position.y += fp.vy * d;
      fp.mesh.position.z += fp.vz * d;
      fp.mesh.rotation.x += fp.rx * d;
      fp.mesh.rotation.y += fp.ry * d;
      fp.mat.opacity = Math.min(0.95, (fp.life / fp.maxLife) * 1.35);
    });

    // 6. 【创意亮点②】玛莎黄铜魔晶鉴定秤·天平摆动、指针飙升、冰核自转与晶光柱
    iceCore.rotation.y = elapsed * (appraisalTimer > 0 ? 5.6 : 1.3);
    iceCore.position.y = -0.24 + Math.sin(elapsed * 3.1) * 0.035 + (appraisalTimer > 0 ? 0.08 : 0);
    // 弹簧阻尼天平倾角模拟
    const targetTilt = appraisalTimer > 0 ? -0.22 + Math.sin(elapsed * 9.5) * 0.08 : Math.sin(elapsed * 1.1) * 0.025;
    scaleTiltVel += (targetTilt - scaleTiltAngle) * 18.0 * d;
    scaleTiltVel *= Math.exp(-3.4 * d);
    scaleTiltAngle += scaleTiltVel * d;
    scaleBeamPivot.rotation.z = scaleTiltAngle;
    panLeft.rotation.z = -scaleTiltAngle;
    panRight.rotation.z = -scaleTiltAngle;
    // 刻度指针飙升
    const targetNeedle = appraisalTimer > 0 ? -1.18 + Math.sin(elapsed * 16.0) * 0.14 : -0.18 + Math.sin(elapsed * 1.4) * 0.06;
    pointerPivot.rotation.z += (targetNeedle - pointerPivot.rotation.z) * Math.min(1, d * 9.5);

    if (appraisalTimer > 0) {
      appraisalTimer = Math.max(0, appraisalTimer - d);
      const beamAlpha = Math.min(1, appraisalTimer / 0.8) * 0.82;
      appraisalBeamMat.uniforms.uTime.value = elapsed;
      appraisalBeamMat.uniforms.uPower.value = beamAlpha;
      iceCoreMat.emissiveIntensity = 2.6 + Math.sin(elapsed * 14.0) * 0.4;
      socketMat.emissiveIntensity = 2.4;
      crystalCoolLight.intensity = 5.4 + Math.sin(elapsed * 12.0) * 0.8;
      if (appraisalTimer <= 0) appraisalBeam.visible = false;
    } else {
      iceCoreMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 2.8) * 0.25;
      socketMat.emissiveIntensity = 0.95;
      crystalCoolLight.intensity = 2.1 + env.nightFactor * 0.7;
    }
    crystalMotes.forEach((cm) => {
      if (cm.life <= 0) return;
      cm.life -= d;
      if (cm.life <= 0) { cm.mesh.visible = false; return; }
      cm.angle += d * 2.8;
      cm.yOff += d * 1.35;
      cm.mesh.position.set(
        5.44 + Math.cos(cm.angle) * cm.rad,
        1.55 + cm.yOff,
        -4.02 + Math.sin(cm.angle) * cm.rad
      );
      cm.mesh.rotation.set(elapsed * 3.0, cm.angle, 0);
      cm.mat.opacity = Math.min(0.95, cm.life * 0.7);
    });

    // 7. 吧台请客铜钟摇摆 + 金色声波光环 + 麦酒欢腾泡
    if (bellSwingAmp > 0.004) {
      bellSwingAmp *= Math.exp(-1.6 * d);
      bellPivot.rotation.z = Math.sin(elapsed * 13.5) * bellSwingAmp;
    } else {
      bellPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.015;
    }
    bellRings.forEach((r) => {
      if (!r.mesh.visible) return;
      r.t += d;
      if (r.t < 0) { r.mat.opacity = 0; return; }
      if (r.t > 1.35) { r.mesh.visible = false; return; }
      const p = r.t / 1.35;
      r.mesh.scale.setScalar(1.0 + p * 11.5);
      r.mat.opacity = (1.0 - p) * 0.72;
    });
    aleBubbles.forEach((ab) => {
      if (ab.life <= 0) return;
      ab.life -= d;
      if (ab.life <= 0) { ab.mesh.visible = false; return; }
      ab.mesh.position.y += ab.vy * d;
      ab.mesh.position.x += Math.sin(elapsed * 7.0 + ab.bx) * 0.18 * d;
      ab.mat.opacity = Math.min(0.88, ab.life * 0.9);
    });

    // 8. 北林作战地图墙赤红图钉与警戒连线脉冲
    mapPins.forEach((mp, idx) => {
      if (!mp.active) return;
      mp.pulsePhase = Math.max(0, mp.pulsePhase - d * 0.9);
      const beat = 0.5 + 0.5 * Math.sin(elapsed * 4.5 + idx * 0.9);
      mp.headMat.emissiveIntensity = 1.15 + beat * 0.75 + mp.pulsePhase * 1.5;
      mp.ringMat.opacity = 0.25 + beat * 0.45 + mp.pulsePhase * 0.3;
      mp.ring.scale.setScalar(1.0 + beat * 0.85 + mp.pulsePhase * 0.9);
    });
    mapLinks.forEach((ml, idx) => {
      if (!ml.active) return;
      ml.mat.opacity = 0.45 + 0.3 * Math.sin(elapsed * 4.2 + idx * 0.8);
    });

    // 9. 地面传送门与微交互光印律动
    markers.forEach((mk) => mk.update(elapsed));
  }

  // ===========================================================================
  // PASS 5 · 检查（Audit, Syntax & Zero-Leak Verification）
  // 完整释放本场景全部 Geometry / Material / 克隆与自建 CanvasTexture，绝不误删 worldTex 原纹理
  // ===========================================================================
  function dispose() {
    tracker.dispose();
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["chenglan_guild"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["chenglan_guild"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/chenglan_guild/far.js
 * 区域 8 · 澄岚镇冒险者公会大厅（chenglan_guild）远景与透窗深景层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R1 + R7）：
 * 1. 无损可逆高窗透景改造：隐藏被实心后墙遮挡的 backUpper 盒体，替换为带 3 扇精确半圆拱窗洞的
 *    同 UV 半木白灰墙面 + 0.48m 深石木窗洞内衬、拱券筒壁与双层外窗格，并将假窗面转为清透半透窗璃
 *    （dispose() 100% 恢复原后墙可见性与原窗璃材质属性）。
 * 2. 窗外全景微弧画幅 assets/world3d/backdrops/chenglan_guild_far.webp（严守全弧 z < -10.2，
 *    远离后墙 z = -6.38 绝不穿墙），联动澄岚江南水巷温润粉墙黛瓦与远山晨暮光影。
 * 3. 窗外中远景 3D 澄岚水巷飞檐黛瓦、暖灯河街木阁与苍翠冷松剪影（z ∈ [-9.6, -7.6]），赋予横移真实视差。
 * 4. 沿 3 扇高拱窗斜射入厅的丁达尔微尘光束（H.createSunbeamDustMotes）、高窗冷暖折射晕光与窗外轻盈飘尘
 *    （零新增 PointLight，零每帧 GC）。
 */

const BACK_WALL_FRONT_Z = -5.98;
const BACK_WALL_CENTER_Z = -6.18;

// 与 chenglan_guild.js 3 扇高拱格子窗完全对齐（wx: -12.9, -2.4, +7.9; y: 7.65）
const HIGH_ARCH_WINDOWS = [
  { x: -12.9, y: 7.65, halfW: 1.13, bottomY: 6.31, springY: 8.99, az: -0.14, shiftX: 1.05 },
  { x: -2.4, y: 7.65, halfW: 1.13, bottomY: 6.31, springY: 8.99, az: -0.05, shiftX: 0.38 },
  { x: 7.9, y: 7.65, halfW: 1.13, bottomY: 6.31, springY: 8.99, az: 0.12, shiftX: -0.85 },
];

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const sceneMeta = (ctx && (ctx.sceneMeta || ctx.meta)) || {};
  const camMeta = sceneMeta.camera || { minX: -10.8, maxX: 10.8 };
  const isSoftware = !!(ctx && ctx.isSoftware);

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_guild_layer_far';

  // dispose() 100% 恢复 chenglan_guild.js 原墙体可见性与原窗璃材质
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  // ---------------------------------------------------------------------------
  // 1. 探测后墙上段 backUpper 与 3 扇高拱窗玻璃，执行无损可逆开孔与半透琉璃化
  // ---------------------------------------------------------------------------
  const found = {
    backUpper: null,
    windowMats: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();
    const seenMats = new Set();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 定位后墙上段 half-timber 白灰墙 BoxGeometry(36.4, 8.2, 0.4) @ (0, 6.85, -6.18)
      if (
        !found.backUpper &&
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 36.4) < 0.2 &&
        Math.abs((params.height || 0) - 8.2) < 0.2 &&
        Math.abs(tmpWorld.y - 6.85) < 0.2 &&
        Math.abs(tmpWorld.z - BACK_WALL_CENTER_Z) < 0.2
      ) {
        found.backUpper = obj;
        return;
      }

      // 定位 3 扇高拱窗的矩形主窗面与半圆拱玻璃面（共享每窗的 paneMat）
      if (
        (gType === 'PlaneGeometry' || gType === 'CircleGeometry') &&
        obj.material &&
        obj.material.isMeshStandardMaterial &&
        obj.material.emissiveMap &&
        tmpWorld.y > 6.5 &&
        Math.abs(tmpWorld.z - (-5.92)) < 0.28
      ) {
        if (!seenMats.has(obj.material)) {
          seenMats.add(obj.material);
          found.windowMats.push(obj.material);
        }
      }
    });
  }

  // PBR 窗洞内衬石木材质（共享 bumps/roughness 不入 tracker.tex）
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const plasterBump = worldTex && worldTex.bumps ? worldTex.bumps.plaster : null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;

  const revealPlasterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9cbb5,
    bumpMap: plasterBump || ashlarBump,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.03,
    side: THREE.DoubleSide,
  }));
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9c9286,
    bumpMap: ashlarBump,
    bumpScale: 0.032,
    roughnessMap: ashlarRough,
    roughness: 0.84,
    metalness: 0.05,
  }));
  const outerTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2517,
    bumpMap: walnutBump,
    bumpScale: 0.018,
    roughness: 0.72,
    metalness: 0.06,
  }));
  const outerIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.44,
    metalness: 0.82,
  }));
  const glassSheenMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0xffe6ba),
    emissiveIntensity: 0.08,
    roughness: 0.12,
    metalness: 0.04,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
  }));

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // 1a. 重建带 3 扇精确半圆拱窗洞的 backUpper 墙面（1:1 保留半木白灰墙材质与 UV）
  if (found.backUpper) {
    hideTemporarily(found.backUpper);

    const wallMinX = -18.2;
    const wallWidth = 36.4;
    const wallMinY = 2.75;
    const wallHeight = 8.2;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(wallMinX, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY);
    wallShape.lineTo(wallMinX + wallWidth, wallMinY + wallHeight);
    wallShape.lineTo(wallMinX, wallMinY + wallHeight);
    wallShape.closePath();

    const revealDepth = 0.50;
    const revealCenterZ = BACK_WALL_CENTER_Z - 0.01;
    const revealThick = 0.10;

    for (let i = 0; i < HIGH_ARCH_WINDOWS.length; i++) {
      const ws = HIGH_ARCH_WINDOWS[i];
      const hw = ws.halfW;
      const hole = new THREE.Path();
      hole.moveTo(ws.x - hw, ws.bottomY);
      hole.lineTo(ws.x - hw, ws.springY);
      hole.absarc(ws.x, ws.springY, hw, Math.PI, 0, true);
      hole.lineTo(ws.x + hw, ws.bottomY);
      hole.closePath();
      wallShape.holes.push(hole);

      // 厚实 0.50m 深石木窗洞内衬（两侧竖壁 + 底部石窗台板 + 上方半圆拱券筒壁）
      const rectH = ws.springY - ws.bottomY;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, rectH + 0.06, revealDepth));
      const leftRev = new THREE.Mesh(sideGeo, revealPlasterMat);
      leftRev.position.set(ws.x - hw - revealThick * 0.45, ws.bottomY + rectH * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealPlasterMat);
      rightRev.position.set(ws.x + hw + revealThick * 0.45, ws.bottomY + rectH * 0.5, revealCenterZ);

      const botRev = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2 + 0.26, 0.12, revealDepth + 0.12)),
        revealStoneMat
      );
      botRev.position.set(ws.x, ws.bottomY - 0.05, revealCenterZ + 0.02);

      // 半圆拱券内衬筒壁（rotateX(-PI/2) 使弧顶精确朝向 +Y）
      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(hw + 0.015, hw + 0.015, revealDepth, 24, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealPlasterMat);
      soffit.position.set(ws.x, ws.springY, revealCenterZ);

      // 外深层橡木与锻铁十字/放射扇窗棂（位于 z = -6.30，营造深窗洞前后视差层次）
      const outerZ = BACK_WALL_CENTER_Z - 0.14;
      const mullionV = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.065, rectH + hw, 0.07)),
        outerTimberMat
      );
      mullionV.position.set(ws.x, ws.bottomY + (rectH + hw) * 0.5, outerZ);

      const transomTop = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2.02, 0.075, 0.085)),
        outerTimberMat
      );
      transomTop.position.set(ws.x, ws.springY, outerZ);

      const transomMid = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(hw * 2.0, 0.055, 0.065)),
        outerTimberMat
      );
      transomMid.position.set(ws.x, ws.bottomY + rectH * 0.52, outerZ);

      // 拱顶三道铁艺放射细棂
      const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.032, hw * 0.96, 0.045));
      for (let s = -1; s <= 1; s++) {
        if (s === 0) continue;
        const ang = s * 0.62;
        const spoke = new THREE.Mesh(spokeGeo, outerIronMat);
        spoke.position.set(ws.x + Math.sin(ang) * hw * 0.48, ws.springY + Math.cos(ang) * hw * 0.48, outerZ);
        spoke.rotation.z = -ang;
        group.add(spoke);
      }

      // 极清透外层温润玻璃反光薄片（绝不遮挡窗外水巷远景）
      const sheen = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(hw * 1.96, rectH + hw * 0.92)),
        glassSheenMat
      );
      sheen.position.set(ws.x, ws.bottomY + (rectH + hw * 0.92) * 0.5, BACK_WALL_CENTER_Z - 0.06);

      group.add(leftRev, rightRev, botRev, soffit, mullionV, transomTop, transomMid, sheen);
    }

    const cutoutGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 20));
    remapWallUv(cutoutGeo, wallMinX, wallWidth, wallMinY, wallHeight);
    // 复用原 backUpper.material（绝不交由 tracker.mat 托管，防止 dispose 损坏原场景材质）
    const cutoutMesh = new THREE.Mesh(cutoutGeo, found.backUpper.material);
    cutoutMesh.position.set(0, 0, BACK_WALL_FRONT_Z);
    group.add(cutoutMesh);
  }

  // 1b. 将原 3 扇不透明窗玻璃转为清透半透窗璃，完整透出窗外澄岚水巷远景与晨暮光影
  for (let i = 0; i < found.windowMats.length; i++) {
    const mat = found.windowMats[i];
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
      roughness: mat.roughness,
    };
    mat.transparent = true;
    mat.opacity = 0.22;
    mat.depthWrite = false;
    mat.roughness = 0.14;
    mat.needsUpdate = true;
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.roughness = prev.roughness;
      mat.needsUpdate = true;
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外全景微弧画幅（chenglan_guild_far.webp）
  //    几何校核：width=64, curveRadius=112 => thetaMax=0.2857 rad =>
  //    弧端前凸 deltaZ = (1 - cos(0.2857)) * 112 = 4.54m；中心放 z = -14.8 =>
  //    全幅最前端 z = -10.26 < backWallOut(-6.38) - 3.88m，绝不穿墙、零漏边！
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/chenglan_guild_far.webp',
    fallbackType: 'manor',
    width: 64,
    height: 22,
    curveRadius: 112,
    fog: true,
    opacity: 1.0,
    tint: 0xfff8ed,
    edgeFade: false,
    emissiveIntensity: 0.62,
    parallax: 0.12,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 9.1, -14.8);
  group.add(backdrop.group);

  // ---------------------------------------------------------------------------
  // 3. 窗外澄岚水巷 3D 中远景层次（z ∈ [-9.6, -7.6]，严格置于后墙外侧）
  //    透过 3 扇高拱窗清晰可见粉墙黛瓦飞檐、暖灯河街木阁与苍翠松柳剪影，与水巷远景无缝融合
  // ---------------------------------------------------------------------------
  const exteriorTownGroup = new THREE.Group();
  exteriorTownGroup.name = 'chenglan_exterior_water_alley';
  group.add(exteriorTownGroup);

  const extPlasterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8dfd0,
    roughness: 0.84,
    metalness: 0.02,
  }));
  const extSlateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x314054,
    roughness: 0.72,
    metalness: 0.14,
  }));
  const extTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c3322,
    roughness: 0.78,
  }));
  const extPineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c4b42,
    emissive: new THREE.Color(0x162b26),
    emissiveIntensity: 0.16,
    roughness: 0.88,
    flatShading: true,
  }));
  const extWinGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffd78a,
  }));

  // 沿 3 扇高拱窗外侧布置错落黛瓦飞檐民居屋顶（屋脊 y ∈ [6.6, 7.6]，仅占窗下 1/3，绝不遮挡壮阔远景天际）
  const roofHouseSpecs = [
    { x: -14.1, z: -8.3, w: 3.4, wallH: 6.4, roofH: 1.35, rotY: 0.08, lantern: true },
    { x: -11.4, z: -8.9, w: 3.2, wallH: 6.7, roofH: 1.25, rotY: -0.06, lantern: false },
    { x: -3.6, z: -8.4, w: 3.6, wallH: 6.5, roofH: 1.32, rotY: 0.05, lantern: true },
    { x: -0.9, z: -9.1, w: 3.4, wallH: 6.85, roofH: 1.4, rotY: -0.08, lantern: true },
    { x: 6.5, z: -8.5, w: 3.5, wallH: 6.45, roofH: 1.3, rotY: 0.07, lantern: true },
    { x: 9.4, z: -8.9, w: 3.4, wallH: 6.75, roofH: 1.38, rotY: -0.05, lantern: false },
  ];

  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const extLanternHalos = [];
  const lanternBulbGeo = tracker.geo(new THREE.SphereGeometry(0.11, 8, 8));

  for (let i = 0; i < roofHouseSpecs.length; i++) {
    const hs = roofHouseSpecs[i];
    const hg = new THREE.Group();
    hg.position.set(hs.x, 0, hs.z);
    hg.rotation.y = hs.rotY;

    // 江南白灰墙体 + 马头墙/黛瓦双坡屋面 + 木屋脊
    const body = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(hs.w, hs.wallH, 2.2)),
      extPlasterMat
    );
    body.position.y = hs.wallH * 0.5;

    const eaveBand = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(hs.w + 0.36, 0.16, 2.55)),
      extTimberMat
    );
    eaveBand.position.y = hs.wallH;

    const roof = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(hs.w * 0.64, hs.roofH, 4)),
      extSlateRoofMat
    );
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(1.18, 1.0, 0.72);
    roof.position.y = hs.wallH + hs.roofH * 0.5 + 0.04;

    const ridge = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(hs.w * 0.78, 0.12, 0.14)),
      extSlateRoofMat
    );
    ridge.position.y = hs.wallH + hs.roofH + 0.04;

    // 屋檐下微暖木格窗
    const smallWin = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.54, 0.62)),
      extWinGlowMat
    );
    smallWin.position.set(0.32 * (i % 2 === 0 ? 1 : -1), hs.wallH - 0.55, 1.12);

    hg.add(body, eaveBand, roof, ridge, smallWin);

    if (hs.lantern) {
      const lx = hs.w * 0.36 * (i % 2 === 0 ? -1 : 1);
      const ly = hs.wallH - 0.14;
      const bulb = new THREE.Mesh(lanternBulbGeo, extWinGlowMat);
      bulb.position.set(lx, ly, 1.24);
      hg.add(bulb);

      if (glowDiscTex) {
        const hMat = tracker.mat(new THREE.SpriteMaterial({
          map: glowDiscTex,
          color: 0xffd280,
          transparent: true,
          opacity: 0.48,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const halo = new THREE.Sprite(hMat);
        halo.position.set(lx, ly, 1.3);
        halo.scale.set(1.55, 1.55, 1);
        hg.add(halo);
        extLanternHalos.push({ mat: hMat, phase: i * 1.45 });
      }
    }

    exteriorTownGroup.add(hg);
  }

  // 屋脊间隙点缀温润苍翠的澄岚岸柳与北境青松冠影（z = -9.4 ~ -9.8）
  const extTreeCrownGeo = tracker.geo(new THREE.DodecahedronGeometry(0.92, 1));
  const extPineConeGeo = tracker.geo(new THREE.ConeGeometry(0.82, 2.4, 7));
  const treeSpots = [
    { x: -12.8, y: 6.75, z: -9.55, pine: false, s: 1.05 },
    { x: -2.25, y: 6.85, z: -9.65, pine: true, s: 1.0 },
    { x: 7.95, y: 6.75, z: -9.55, pine: false, s: 1.08 },
    { x: 11.2, y: 7.1, z: -9.7, pine: true, s: 1.12 },
  ];
  for (let i = 0; i < treeSpots.length; i++) {
    const ts = treeSpots[i];
    const m = new THREE.Mesh(ts.pine ? extPineConeGeo : extTreeCrownGeo, extPineMat);
    m.position.set(ts.x, ts.y, ts.z);
    m.scale.set(1.25 * ts.s, 0.92 * ts.s, 0.85 * ts.s);
    exteriorTownGroup.add(m);
  }

  // 3b. 窗外澄岚水巷晨雾/晚霞大气微润光幕（位于 z = -6.88，严格在后墙外侧）
  const extMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xffe7c2) },
      uOpacity: { value: 0.16 },
      uLightning: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uMistColor;
      uniform float uOpacity;
      uniform float uLightning;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float n = noise(vec2(vUv.x * 5.2 + uTime * 0.07, vUv.y * 2.6));
        float band = smoothstep(0.95, 0.08, vUv.y) * (0.62 + 0.38 * n);
        vec3 col = uMistColor + vec3(0.75, 0.88, 1.0) * uLightning * 0.6;
        float a = clamp(band * uOpacity + uLightning * 0.18, 0.0, 0.85);
        gl_FragColor = vec4(col, a);
      }
    `,
  }));
  const extMistPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(38, 8.8)),
    extMistMat
  );
  extMistPlane.position.set(0, 7.6, -6.88);
  group.add(extMistPlane);

  // ---------------------------------------------------------------------------
  // 4. R1 + R7：高窗斜射丁达尔尘雾光束、拱顶高空微尘与冷暖折射晕光（零 PointLight）
  // ---------------------------------------------------------------------------
  const moteDensity = isSoftware ? 0.68 : 1.0;
  const moteHandles = [];

  for (let i = 0; i < HIGH_ARCH_WINDOWS.length; i++) {
    const ws = HIGH_ARCH_WINDOWS[i];
    const shaftMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((i === 1 ? 58 : 44) * moteDensity),
      width: 2.55,
      height: 5.8,
      depth: 3.1,
      colors: [0xffe7b3, 0xfff6dc, 0xffd28a, 0xcbe8ff],
      size: i === 1 ? 23 : 20,
      opacity: 0.68,
      speed: 0.25,
      seed: 811 + i * 37,
    });
    shaftMotes.group.position.set(ws.x + ws.shiftX * 0.55, ws.y - 2.45, -2.55);
    shaftMotes.group.rotation.set(0.52, 0, ws.az);
    group.add(shaftMotes.group);
    moteHandles.push({ handle: shaftMotes, baseOpacity: 0.68, kind: 'beam' });
  }

  // 挑高木梁大厅上空漂浮的暖金空气微尘（提升挑高空间体积感，绝不挡镜头）
  const hallLoftMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(78 * moteDensity),
    width: 24.0,
    height: 4.8,
    depth: 6.2,
    colors: [0xffe6b0, 0xfff5db, 0xffca7a, 0xd8ecff],
    size: 19,
    opacity: 0.52,
    speed: 0.18,
    seed: 941,
  });
  hallLoftMotes.group.position.set(0, 5.8, -1.1);
  group.add(hallLoftMotes.group);
  moteHandles.push({ handle: hallLoftMotes, baseOpacity: 0.52, kind: 'loft' });

  // 高窗内口温润冷暖折射晕光 + 深景木梁拱顶环境柔光精灵
  const winGlowSprites = [];
  const loftGlowSprites = [];
  if (glowDiscTex) {
    for (let i = 0; i < HIGH_ARCH_WINDOWS.length; i++) {
      const ws = HIGH_ARCH_WINDOWS[i];
      const spMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xffe8bf,
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(spMat);
      sp.position.set(ws.x, ws.y + 0.35, -5.80);
      sp.scale.set(4.8, 5.2, 1);
      group.add(sp);
      winGlowSprites.push({ mat: spMat, phase: i * 1.6 });
    }

    const loftSpecs = [
      { x: -6.4, y: 9.2, z: -1.8, sx: 10.0, sy: 6.4, col: 0xffd596 },
      { x: 6.2, y: 9.2, z: -1.8, sx: 10.0, sy: 6.4, col: 0xffe2b4 },
    ];
    for (let i = 0; i < loftSpecs.length; i++) {
      const ls = loftSpecs[i];
      const lm = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: ls.col,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(lm);
      sp.position.set(ls.x, ls.y, ls.z);
      sp.scale.set(ls.sx, ls.sy, 1);
      group.add(sp);
      loftGlowSprites.push({ mat: lm, phase: i * 2.2 });
    }
  }

  // 窗外澄岚水巷轻盈漂浮光尘/花絮（严格位于 z ∈ [-9.4, -7.1]，零每帧 GC）
  const extCount = Math.round(110 * moteDensity);
  const extPos = new Float32Array(extCount * 3);
  const extVel = new Float32Array(extCount * 3);
  const extPhase = new Float32Array(extCount);
  let rngState = 27451;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < extCount; i++) {
    const i3 = i * 3;
    extPos[i3] = (nextRand() - 0.5) * 34;
    extPos[i3 + 1] = 5.4 + nextRand() * 6.0;
    extPos[i3 + 2] = -7.1 - nextRand() * 2.4;
    extVel[i3] = 0.18 + nextRand() * 0.24;
    extVel[i3 + 1] = -0.14 - nextRand() * 0.22;
    extVel[i3 + 2] = (nextRand() - 0.5) * 0.06;
    extPhase[i] = nextRand() * Math.PI * 2;
  }
  const extPointsGeo = tracker.geo(new THREE.BufferGeometry());
  extPointsGeo.setAttribute('position', new THREE.BufferAttribute(extPos, 3));
  const extPointsMat = tracker.mat(new THREE.PointsMaterial({
    map: glowDiscTex || null,
    color: 0xfff1d6,
    size: 0.28,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const extPoints = new THREE.Points(extPointsGeo, extPointsMat);
  group.add(extPoints);

  // ---------------------------------------------------------------------------
  // 5. 零 GC 预分配颜色 scratch 与动态帧更新
  // ---------------------------------------------------------------------------
  const colDawnMist = new THREE.Color(0xffe9c8);
  const colDuskMist = new THREE.Color(0xf6b888);
  const colNightMist = new THREE.Color(0x567ab8);

  const colWinDawn = new THREE.Color(0xfff0cc);
  const colWinDusk = new THREE.Color(0xffbd7a);
  const colWinNight = new THREE.Color(0x8ec8f8);

  const colFlurryDay = new THREE.Color(0xfff4dd);
  const colFlurryNight = new THREE.Color(0xcce8ff);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;

    // 5a. 更新窗外全景微弧画幅（平滑响应镜头 X 视差与昼夜冷暖）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -10.8, camMeta.maxX ?? 10.8);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      backdrop.material.emissiveIntensity =
        0.52 + sun * 0.26 + dusk * 0.20 + night * 0.14 + lightning * 0.52;
    }

    // 5b. 保持半透高窗清透度（夜晚略增冰蓝琉璃柔光，白昼透出明朗澄岚水巷）
    const glassOp = 0.20 + night * 0.08 + dusk * 0.04;
    for (let i = 0; i < found.windowMats.length; i++) {
      found.windowMats[i].opacity = glassOp;
    }

    // 5c. 窗外水巷薄雾与河岸暖灯呼吸
    tmpCol.copy(colDawnMist);
    if (dusk > 0.01) tmpCol.lerp(colDuskMist, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colNightMist, night * 0.84);
    extMistMat.uniforms.uTime.value = elapsed;
    extMistMat.uniforms.uMistColor.value.copy(tmpCol);
    extMistMat.uniforms.uOpacity.value = 0.12 + (e.fogDensity || 0) * 0.22 + dusk * 0.06 + night * 0.07;
    extMistMat.uniforms.uLightning.value = lightning;

    const lanternLvl = 0.34 + dusk * 0.42 + night * 0.54;
    for (let i = 0; i < extLanternHalos.length; i++) {
      const lh = extLanternHalos[i];
      lh.mat.opacity = Math.min(0.86, lanternLvl * (0.91 + 0.09 * Math.sin(elapsed * 4.8 + lh.phase)));
    }

    // 5d. 高窗体积光尘与高空漂浮微尘
    for (let i = 0; i < moteHandles.length; i++) {
      moteHandles[i].handle.update(safeDt, elapsed, e);
    }

    // 5e. 窗外轻盈飘尘（零每帧 GC）
    tmpCol.copy(colFlurryDay).lerp(colFlurryNight, night * 0.75);
    extPointsMat.color.copy(tmpCol);
    extPointsMat.opacity = 0.46 + sun * 0.18 + dusk * 0.12 + night * 0.10;
    const posAttr = extPointsGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.7 + wind * 1.25;
    for (let i = 0; i < extCount; i++) {
      const i3 = i * 3;
      const ph = extPhase[i];
      let x = arr[i3] + (extVel[i3] * gust + Math.sin(elapsed * 0.85 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + (extVel[i3 + 1] + Math.cos(elapsed * 0.7 + ph) * 0.08) * safeDt;
      let z = arr[i3 + 2] + extVel[i3 + 2] * safeDt;
      if (x > 17.2) x = -17.2;
      else if (x < -17.2) x = 17.2;
      if (y < 5.3) y = 11.4;
      else if (y > 11.5) y = 5.4;
      if (z < -9.55) z = -7.1;
      else if (z > -7.05) z = -9.5;
      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 5f. 高窗冷暖折射晕光与木梁拱顶余光呼吸
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.76);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.80);
    const winGlowBase = 0.20 + sun * 0.12 + dusk * 0.14 + night * 0.10 + lightning * 0.32;
    for (let i = 0; i < winGlowSprites.length; i++) {
      const wg = winGlowSprites[i];
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.68, winGlowBase * (0.91 + 0.09 * Math.sin(elapsed * 2.0 + wg.phase)));
    }
    for (let i = 0; i < loftGlowSprites.length; i++) {
      const lg = loftGlowSprites[i];
      lg.mat.opacity = (0.14 + dusk * 0.08 + night * 0.12) * (0.90 + 0.10 * Math.sin(elapsed * 1.4 + lg.phase));
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

return { "enhanceFar": enhanceFar };
  })(),
  near: (function(){
'use strict';
/**
 * js/world3d/layers/chenglan_guild/near.js
 * 区域 8 · 澄岚镇冒险者公会大厅（chenglan_guild）前景框景、中景建筑解积木化与接触光影层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R2 + R3 + R4 + R7）：
 * 1. R2 电影级 HD-2D 前景框景（z = 5.85 > walkBounds.maxZ + 0.6，严避现有两张前景长桌与四机位中央视锥）：
 *    五跨厚重雕花深橡木锻铁镶金哥特拱廊（H.createExtrudedGothicArch）+ 石砌柱础斜撑托架 +
 *    左右高悬公会皇家蓝/琥珀金纹章长旗（H.createDrapedFabricBanner）+ 上缘木梁斜角框。
 * 2. R3 中景木梁立面、高窗、玛莎柜台后拱门与壁炉烟囱解积木化：
 *    结合 worldTex.bumps / roughness（ashlar / walnut / iron）打造厚重斜角石木拱框、锻铁铆钉饰带、
 *    高柱与二层木栏公会纹章垂旗及厚重高窗帷幕。
 * 3. R4 橡木地板微湿反光与全场景接触阴影扎根：
 *    3 处克制低透地板抛光/微湿酒水与雨雪鞋印薄镜（H.createWetPuddleMirror，严避出口与中心走道）；
 *    为 7 根主立柱、壁炉石台、委托公告板、玛莎柜台与档案架、吧台与酒桶、全部现有长桌长凳、衣帽架、
 *    武器架、补给箱堆、地毯边缘及前景拱柱脚下逐一铺设 H.createContactShadowDecal，彻底去悬浮。
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_guild_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -16,
    maxX: 16,
    minZ: -2.4,
    maxZ: 2.8,
  };
  // 严格置于 walkBounds.maxZ + 0.6 (3.4) 之外，并清越前景长桌外沿 (z = 5.39)
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 3.05, 5.85);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const t = tex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 共享 PBR 凹凸与粗糙度贴图（严禁将 worldTex 原对象直接传给 tracker.tex）
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const oakPlankBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneRepeatMap(worldTex.woodPlanks('dark').map, 2, 4)
    : null;
  const stoneWallBase = worldTex && typeof worldTex.stoneWall === 'function'
    ? cloneRepeatMap(worldTex.stoneWall('warm'), 2, 2)
    : null;

  // =========================================================================
  // 共享 PBR 温润江南-北境公会材质库（全部托管于 tracker.mat）
  // =========================================================================
  const mats = {
    agedOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1d,
      map: oakPlankBase,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughnessMap: walnutRough,
      roughness: 0.70,
      metalness: 0.06,
    })),
    warmOakTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b4528,
      bumpMap: walnutBump,
      bumpScale: 0.018,
      roughnessMap: walnutRough,
      roughness: 0.64,
      metalness: 0.06,
    })),
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa79c8e,
      map: stoneWallBase,
      bumpMap: ashlarBump,
      bumpScale: 0.036,
      roughnessMap: ashlarRough,
      roughness: 0.84,
      metalness: 0.05,
    })),
    ashlarDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x897f73,
      bumpMap: ashlarBump,
      bumpScale: 0.038,
      roughnessMap: ashlarRough,
      roughness: 0.88,
      metalness: 0.05,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x22262f,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.42,
      metalness: 0.86,
    })),
    agedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8ad56,
      roughness: 0.28,
      metalness: 0.88,
    })),
  };

  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'oval', y = 0.009, rotY = 0, color = 0x160e08 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 电影级 HD-2D 前景框景：厚重雕花橡木拱廊 + 斜撑托架 + 皇家蓝琥珀金长旗
  //    中央主跨净宽 9.94m（内缘 x ∈ [-4.57, +5.37]，精准环绕默认镜头 camX=0.4）：
  //    hero 视角仅轻巧框定左右 8% 与顶角，near / props / far 四机位核心视锥 100% 畅通！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'chenglan_guild_near_foreground';
  group.add(fgGroup);

  const frontBays = [
    { x: -14.70, width: 4.92 },
    { x: -8.38, width: 6.04 },
    { x: 0.40, width: 9.94 }, // 中央大跨度通透视窗（左右极边缘成框，中央零遮挡）
    { x: 9.18, width: 6.04 },
    { x: 15.10, width: 4.12 },
  ];

  for (let i = 0; i < frontBays.length; i++) {
    const bay = frontBays[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: bay.width,
      height: 9.0,
      frameWidth: 0.54,
      depth: 0.56,
      springRatio: 0.68,
      color: 0x4b2f1d,
      accentColor: 0xd8ad56,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(bay.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 拱跨双联主柱加强：粗砌石础 + 橡木柱心 + 锻铁抱箍 + 45° 斜撑木托架 + 黄铜铆钉
  const fgPierXs = [-11.68, -4.85, 5.65, 12.48];
  const pierStoneBaseGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.72, 0.94));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(1.52, 0.24, 0.96));
  const pierIronStrapGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.14, 0.84));
  const pierBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));
  const kneeBraceGeo = tracker.geo(new THREE.BoxGeometry(0.24, 1.55, 0.34));

  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const plinth = new THREE.Mesh(pierStoneBaseGeo, mats.ashlarStone);
    plinth.position.set(px, 0.36, frontArchZ);
    const cap = new THREE.Mesh(pierCapGeo, mats.warmOakTrim);
    cap.position.set(px, 6.18, frontArchZ);
    const lowStrap = new THREE.Mesh(pierIronStrapGeo, mats.forgedIron);
    lowStrap.position.set(px, 1.38, frontArchZ);
    const midStrap = new THREE.Mesh(pierIronStrapGeo, mats.forgedIron);
    midStrap.position.set(px, 4.15, frontArchZ);
    const boss = new THREE.Mesh(pierBossGeo, mats.agedBrass);
    boss.position.set(px, 6.18, frontArchZ + 0.49);
    boss.scale.set(0.95, 1.3, 0.42);
    fgGroup.add(plinth, cap, lowStrap, midStrap, boss);

    // 面向大厅内侧的斜撑木托架（仅位于 y > 5.8 高处，绝不侵入中下视野）
    const isLeftMain = px === -4.85;
    const isRightMain = px === 5.65;
    if (isLeftMain || isRightMain) {
      const dir = isLeftMain ? 1 : -1;
      const brace = new THREE.Mesh(kneeBraceGeo, mats.agedOak);
      brace.position.set(px + dir * 0.62, 6.62, frontArchZ - 0.12);
      brace.rotation.z = -dir * 0.72;
      fgGroup.add(brace);
    }

    // 前景石柱脚接触阴影
    addContactShadow(px, frontArchZ, 1.96, 1.38, 0.46, { shape: 'rect', y: 0.009 });
  }

  // 上沿横向前景厚木梁（y = 9.25，衔接屋面斜坡并形成自然上缘框景）
  const fgTopBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(36.2, 0.78, 0.76)),
    mats.agedOak
  );
  fgTopBeam.position.set(0, 9.24, frontArchZ);
  const fgIronBand = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(36.3, 0.09, 0.82)),
    mats.forgedIron
  );
  fgIronBand.position.set(0, 8.88, frontArchZ);
  fgGroup.add(fgTopBeam, fgIronBand);

  // 左右前景柱侧高悬公会皇家蓝/琥珀金纹章长旗（仅贴合柱侧边缘，留空中央通道）
  const fgBannerSpecs = [
    { x: -11.12, y: 3.72, phase: 0.4 },
    { x: -4.28, y: 3.72, phase: 1.5 }, // hero 左前景皇家蓝琥珀金纹章长旗
    { x: 5.08, y: 3.72, phase: 2.7 },  // hero 右前景皇家蓝琥珀金纹章长旗
    { x: 11.92, y: 3.72, phase: 3.9 },
  ];
  for (let i = 0; i < fgBannerSpecs.length; i++) {
    const bs = fgBannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.78,
      height: 3.18,
      primaryColor: '#1b4798',
      accentColor: '#e2b659',
      emblem: 'crest',
      pleats: 3,
      foldDepth: 0.075,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    banner.position.set(bs.x, bs.y, frontArchZ - 0.50);
    fgGroup.add(banner);
    registerFabric(banner, bs.phase, 0.65);
  }

  // =========================================================================
  // 2. R3 中景木梁立面、高窗、玛莎柜台后拱门与壁炉烟囱解积木化
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'chenglan_guild_mid_architecture';
  group.add(midGroup);

  // 2a. 3 扇高拱窗增补斜角石木哥特拱框、阶梯石窗台与锻铁拱心石（wx = -12.9, -2.4, +7.9）
  const highWinXs = [-12.9, -2.4, 7.9];
  const winKeystoneGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.38, 0.28));
  for (let i = 0; i < highWinXs.length; i++) {
    const wx = highWinXs[i];
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: 2.38,
      height: 3.96,
      frameWidth: 0.22,
      depth: 0.20,
      springRatio: 0.68,
      color: 0x6e513a,
      accentColor: 0xd8ad56,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wx, 6.22, -5.78);
    midGroup.add(winArch);

    // 雕石挑檐窗台与底部双石托架
    const sillCorbelL = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.24, 0.34, 0.42)),
      mats.ashlarStone
    );
    sillCorbelL.position.set(wx - 1.15, 6.02, -5.80);
    const sillCorbelR = sillCorbelL.clone();
    sillCorbelR.position.x = wx + 1.15;
    const keystone = new THREE.Mesh(winKeystoneGeo, mats.forgedIron);
    keystone.position.set(wx, 10.12, -5.72);
    midGroup.add(sillCorbelL, sillCorbelR, keystone);

    // 高窗两侧厚重皇家蓝暖金束腰窗帷（H.createDrapedFabricBanner curtain）
    for (let side = -1; side <= 1; side += 2) {
      const drape = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 0.52,
        height: 2.86,
        primaryColor: '#1b3e7e',
        accentColor: '#d9a94e',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.08,
        tieBack: true,
        fringe: true,
        withRod: true,
        anchor: 'center',
      });
      drape.position.set(wx + side * 1.48, 7.66, -5.66);
      midGroup.add(drape);
      registerFabric(drape, i * 1.7 + (side > 0 ? 0.6 : 0), 0.36);
    }
  }

  // 2b. 玛莎柜台后档案壁龛：雕花深橡木镶金哥特拱门框（x = 4.8, z = -5.74）
  const counterBackArch = H.createExtrudedGothicArch(tracker, {
    width: 3.16,
    height: 4.52,
    frameWidth: 0.26,
    depth: 0.22,
    springRatio: 0.64,
    color: 0x523420,
    accentColor: 0xd8ad56,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  counterBackArch.position.set(4.8, 0, -5.74);
  midGroup.add(counterBackArch);

  // 2c. 粗石大壁炉烟囱立面解积木化（x = -6.4, z = -5.06）
  // 雕花橡木锻铁壁炉楣梁 + 烟囱斜角石框盲拱（烘托冰角鹿与双斧徽章）+ 锻铁铆钉竖带
  const mantelBeam = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.62, 0.22, 0.44)),
    mats.agedOak
  );
  mantelBeam.position.set(-6.4, 2.66, -5.02);
  const mantelBrassLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(3.66, 0.045, 0.46)),
    mats.agedBrass
  );
  mantelBrassLine.position.set(-6.4, 2.54, -5.00);
  midGroup.add(mantelBeam, mantelBrassLine);

  // 烟囱胸墙石拱浮雕框（围绕冰角鹿勋牌 y = 2.74..5.18）
  const chimneyArch = H.createExtrudedGothicArch(tracker, {
    width: 2.12,
    height: 2.46,
    frameWidth: 0.20,
    depth: 0.14,
    springRatio: 0.58,
    color: 0x978d80,
    accentColor: 0xd8ad56,
    tracery: false,
    pillarBases: false,
    withShadow: false,
  });
  chimneyArch.position.set(-6.4, 2.74, -5.06);
  midGroup.add(chimneyArch);

  // 烟囱两侧粗石角隅隅石与直达屋顶的锻铁竖向束带
  const quoinGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.36, 0.24));
  const chimStrapGeo = tracker.geo(new THREE.BoxGeometry(0.11, 5.8, 0.06));
  const chimBandGeo = tracker.geo(new THREE.BoxGeometry(2.74, 0.12, 0.08));
  for (let side = -1; side <= 1; side += 2) {
    const strap = new THREE.Mesh(chimStrapGeo, mats.forgedIron);
    strap.position.set(-6.4 + side * 1.06, 8.2, -5.08);
    midGroup.add(strap);
    for (let q = 0; q < 8; q++) {
      const quoin = new THREE.Mesh(quoinGeo, q % 2 === 0 ? mats.ashlarStone : mats.ashlarDark);
      quoin.position.set(-6.4 + side * 1.28, 3.05 + q * 0.92, -5.12);
      midGroup.add(quoin);
    }
  }
  [5.35, 7.65, 9.65].forEach((by) => {
    const band = new THREE.Mesh(chimBandGeo, mats.forgedIron);
    band.position.set(-6.4, by, -5.09);
    midGroup.add(band);
  });

  // 2d. 后墙 7 根主立柱锻铁铆钉铁箍 + 下层石护墙壁柱浮雕（InstancedMesh 高效单批次）
  const trussXs = [-15.4, -10.4, -5.0, 0.2, 5.4, 10.4, 15.4];
  const dummy = new THREE.Object3D();

  const colStrapGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.13, 0.56));
  const colStrapInst = new THREE.InstancedMesh(colStrapGeo, mats.forgedIron, trussXs.length * 4);
  let csIdx = 0;
  const strapYs = [0.74, 2.82, 5.12, 9.45];
  for (let i = 0; i < trussXs.length; i++) {
    for (let j = 0; j < strapYs.length; j++) {
      dummy.position.set(trussXs[i], strapYs[j], -5.65);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      colStrapInst.setMatrixAt(csIdx++, dummy.matrix);
    }
  }
  colStrapInst.instanceMatrix.needsUpdate = true;
  midGroup.add(colStrapInst);

  // 后墙下段暖石浮雕饰带（打破大块平墙，严避档案架/壁炉/地图）
  const stonePilasterXs = [-16.6, -13.8, -11.9, -8.8, -3.7, -0.7, 2.4, 8.7, 13.9, 16.6];
  const dadoPilGeo = tracker.geo(new THREE.BoxGeometry(0.28, 2.66, 0.12));
  const dadoPilInst = new THREE.InstancedMesh(dadoPilGeo, mats.ashlarStone, stonePilasterXs.length);
  for (let i = 0; i < stonePilasterXs.length; i++) {
    dummy.position.set(stonePilasterXs[i], 1.33, -5.90);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dadoPilInst.setMatrixAt(i, dummy.matrix);
  }
  dadoPilInst.instanceMatrix.needsUpdate = true;
  midGroup.add(dadoPilInst);

  // 2e. 二层木栏前垂悬公会双剑盾徽垂旗（避开委托板/玛莎前台/北林地图，丰富挑空立面）
  const mezzBannerSpecs = [
    { x: -15.4, y: 4.35, z: -4.06, primary: '#1b4798', accent: '#e2b659', phase: 0.7 },
    { x: -10.4, y: 4.35, z: -4.06, primary: '#7c2029', accent: '#e2b659', phase: 1.8 },
    { x: 0.2, y: 4.35, z: -4.06, primary: '#1b4798', accent: '#e2b659', phase: 2.9 },
    { x: 8.6, y: 4.35, z: -4.06, primary: '#1b4798', accent: '#e2b659', phase: 4.0 },
    { x: 15.4, y: 4.35, z: -4.06, primary: '#7c2029', accent: '#e2b659', phase: 5.1 },
  ];
  for (let i = 0; i < mezzBannerSpecs.length; i++) {
    const mb = mezzBannerSpecs[i];
    const ban = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.66,
      height: 1.72,
      primaryColor: mb.primary,
      accentColor: mb.accent,
      emblem: 'crest',
      pleats: 3,
      foldDepth: 0.055,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    ban.position.set(mb.x, mb.y, mb.z);
    midGroup.add(ban);
    registerFabric(ban, mb.phase, 0.45);
  }

  // =========================================================================
  // 3. R4 橡木地板抛光/微湿酒水反光薄镜（3 处克制低透，严避出口与中心走道）
  // =========================================================================
  const wetMirrors = [];
  const mirrorSpecs = [
    // 正门内侧带进来的雨雪鞋印微湿冷窗反光（离地毯 z > 1.95，避开西出口与出生点）
    { x: -13.25, z: 2.26, rx: 0.92, rz: 0.48, color: 0x9ab9d8, opacity: 0.28, seed: 21 },
    // 大酒桶吧台前滴落的微湿麦酒暖琥珀反光（吧台脚下，避开敲钟交互点 -9.8,-1.8）
    { x: -10.15, z: -2.86, rx: 1.04, rz: 0.48, color: 0xbd894e, opacity: 0.30, seed: 37 },
    // 东侧休憩长桌旁打蜡抛光暖木反光（离地毯与主通道）
    { x: 5.55, z: 2.48, rx: 0.88, rz: 0.44, color: 0xc49a64, opacity: 0.25, seed: 53 },
  ];
  for (let i = 0; i < mirrorSpecs.length; i++) {
    const ms = mirrorSpecs[i];
    const m = H.createWetPuddleMirror(tracker, {
      radiusX: ms.rx,
      radiusZ: ms.rz,
      color: ms.color,
      opacity: ms.opacity,
      seed: ms.seed,
      ripples: false,
      alwaysRipple: false,
      y: 0.011,
    });
    m.position.set(ms.x, 0, ms.z);
    group.add(m);
    wetMirrors.push(m);
  }

  // =========================================================================
  // 4. R4 全场景建筑与既有家具底部接触阴影扎根（H.createContactShadowDecal）
  // =========================================================================

  // 4a. 7 根后墙巨型原木立柱石础
  for (let i = 0; i < trussXs.length; i++) {
    addContactShadow(trussXs[i], -5.58, 1.24, 1.18, 0.44, { shape: 'rect' });
  }

  // 4b. 粗石大壁炉石台与柴火堆
  addContactShadow(-6.4, -4.92, 4.35, 2.08, 0.48, { shape: 'rect' });
  addContactShadow(-8.05, -5.18, 1.65, 1.05, 0.40, { shape: 'rect' });

  // 4c. 悬赏委托公告板（主体底座 + 左右立柱脚撑）
  addContactShadow(-2.2, -4.4, 4.52, 1.32, 0.44, { shape: 'rect' });
  addContactShadow(-4.15, -4.4, 0.82, 1.22, 0.38, { shape: 'oval', y: 0.011 });
  addContactShadow(-0.25, -4.4, 0.82, 1.22, 0.38, { shape: 'oval', y: 0.011 });

  // 4d. 玛莎弧形橡木前台（主柜 + 左右折翼）+ 后方分类档案书架
  addContactShadow(4.8, -4.2, 4.88, 1.68, 0.48, { shape: 'rect' });
  addContactShadow(2.52, -4.55, 1.48, 1.42, 0.42, { shape: 'rect', rotY: 0.45 });
  addContactShadow(7.08, -4.55, 1.48, 1.42, 0.42, { shape: 'rect', rotY: -0.45 });
  addContactShadow(4.8, -5.65, 3.25, 0.98, 0.44, { shape: 'rect' });

  // 4e. 大酒桶吧台柜体 + 三只巨型酒桶木架
  addContactShadow(-10.0, -3.85, 4.58, 1.48, 0.46, { shape: 'rect' });
  [-11.28, -10.0, -8.72].forEach((kx) => {
    addContactShadow(kx, -5.15, 1.24, 1.32, 0.44, { shape: 'rect' });
  });

  // 4f. 3 套既有粗木长桌与 6 条长条凳
  const existingTables = [
    { x: -6.3, z: -3.25, rotY: 0.04, scale: 0.92 },
    { x: -3.6, z: 4.35, rotY: -0.05, scale: 1.0 },
    { x: 6.4, z: 4.35, rotY: 0.06, scale: 1.0 },
  ];
  for (let i = 0; i < existingTables.length; i++) {
    const tc = existingTables[i];
    const s = tc.scale;
    const c = Math.cos(tc.rotY);
    const sn = Math.sin(tc.rotY);
    addContactShadow(tc.x, tc.z, 3.25 * s, 1.48 * s, 0.46, { shape: 'rect', rotY: tc.rotY });
    [-0.86 * s, 0.86 * s].forEach((dz) => {
      addContactShadow(tc.x + sn * dz, tc.z + c * dz, 2.85 * s, 0.62 * s, 0.36, {
        shape: 'rect',
        rotY: tc.rotY,
      });
    });
  }

  // 4g. 衣帽架、北林武器架、4 处补给木箱麻袋堆
  addContactShadow(-14.6, -3.55, 0.96, 0.96, 0.42, { shape: 'oval' });
  addContactShadow(14.85, -3.55, 2.48, 0.92, 0.44, { shape: 'rect', rotY: -0.35 });
  const existingSupplies = [
    { x: -13.0, z: -4.82, s: 1.0 },
    { x: 13.9, z: -4.92, s: 0.95 },
    { x: 14.5, z: 3.48, s: 0.85 },
    { x: -13.4, z: 3.68, s: 0.9 },
  ];
  for (let i = 0; i < existingSupplies.length; i++) {
    const sp = existingSupplies[i];
    addContactShadow(sp.x, sp.z, 2.1 * sp.s, 1.45 * sp.s, 0.44, { shape: 'oval' });
  }

  // 4h. 中央绯红迎宾长毯（x ∈ [-14.2, 14.2], z ∈ [-1.05, 1.95]）南北两侧柔和接地影带
  for (let i = 0; i < 5; i++) {
    const segX = -11.36 + i * 5.68;
    addContactShadow(segX, -1.12, 5.95, 0.36, 0.28, { shape: 'rect', y: 0.007 });
    addContactShadow(segX, 2.02, 5.95, 0.36, 0.28, { shape: 'rect', y: 0.007 });
  }
  addContactShadow(-14.32, 0.45, 0.48, 3.16, 0.26, { shape: 'rect', y: 0.007 });
  addContactShadow(14.32, 0.45, 0.48, 3.16, 0.26, { shape: 'rect', y: 0.007 });

  // =========================================================================
  // 5. R7 零 GC 动态帧更新（室内气流轻拂公会垂旗与窗帷 + 湿润地板随昼夜微调）
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.32;
    const n = swayingFabrics.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;

    for (let i = start; i < n; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }

    for (let i = 0; i < wetMirrors.length; i++) {
      wetMirrors[i].update(elapsed, env);
    }

    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
    wetMirrors.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/chenglan_guild/props.js
 * 区域 8 · 澄岚镇冒险者公会大厅（chenglan_guild）英雄级器物、壁炉柔和火焰与原著微交互层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次（R4 + R5 + R6 + R7 + R8 + 1080p 实机纠偏）：
 * 1. 无损可逆替换粗糙硬圆锥火焰：精准定位 chenglan_guild.js 中壁炉硬圆锥火焰、餐桌与双吊灯硬圆锥烛火，
 *    临时隐藏（dispose 100% 复原），原位替换为多层次柔和体积壁炉火苗、炽热炭床、72 粒升腾火星（Points）
 *    与车床泪滴状柔和烛焰 + 暖琥珀光晕。
 * 2. R5 英雄级招牌物 ①：高悬铁艺双层大吊灯增强组（LatheGeometry 链环+双层锻铁轮毂+20 支滴蜡白烛与暖焰，
 *    零新增 PointLight！高悬中央拱顶不挡四机位视线，投下地面柔和暖光池）。
 * 3. R5 英雄级招牌物 ②：精雕委托任务木板强化架（高精火漆羊皮委托单 CanvasTexture + 悬垂铜铃 + 旁侧挂剑架
 *    + 魔兽舆图/荣誉徽章巴洛克画框 H.createOrnateFramePainting，withPointLight: false）。
 * 4. R5 英雄级招牌物 ③：酒杯账本橡木圆桌组（车床橡木桌凳 + LatheGeometry 锡制麦酒杯与琥珀泡沫酒液/酒壶
 *    + H.createDetailedBookstack 公会出纳账本与羽毛笔墨水瓶 + H.createTeaServiceSet 玛莎待客热茶点心盘）。
 * 5. R5 辅助灯具：2 盏雕花落地锻铁烛台（H.createCarvedLanternPost，withLight: false）。
 * 6. R6 次级烟火气：墙角橡木酒桶组 + 二层木栏与墙角绿植/干花槽（H.createLayeredFoliageCluster）+
 *    自然地面散落（H.createGroundScatterCluster：过期委托单/炭灰碎石/澄岚落叶）。
 * 7. R8 原著剧情 [E] 微交互（2 处，间距 >= 3.1m 避开所有既有 5 交互与 3 出口，零 AI 腔轻小说口吻）。
 */

const QUEST_RACK_LINES = [
  '霜狼与雪鹿两张委托单钉在一块，右下角还盖着玛莎大姐那枚略微歪斜的橡木章——“三天内交差，过期作废”。她连最后那句“死了自负”都念得像报菜名一样顺口。',
  '角落压着一张新贴的寒雾冰蓝草采摘单，赏金标得比上周高了三成。药师铺大概又被北林深处的寒流冻坏了存货，明天练完剑顺路去溪口摘一捆好了。',
  '护送商队去雪松驿的羊皮单边角已经卷了起来，旁边用炭笔添了一行小字：“近日林中常有独行剑士清野，外围已无狼患，护卫费酌情减半。”……看来“北林哑巴幽灵”的传闻，连商队都听说了。',
  '最底下压着一张寻回遗失行囊的旧委托，红火漆印早裂开了细纹。铜级铭牌虽然接不了金级大单，不过胜在清静省心，也不必和人凑什么小队。',
];

const LEDGER_TABLE_LINES = [
  '摊开的旧账本里密密麻麻记着近半年的赏金流水，墨迹在“霜脊影豺耳尖”那一行顿了一笔，旁边括注着“铜级·渔·单人交割”。玛莎大姐记账倒是真仔细。',
  '旁边的锡制麦酒杯还剩小半杯琥珀色的酒液，泡沫早散得差不多了。大概是哪支刚从北林回来的小队急着去柜台领赏，连杯子都忘在桌沿。',
  '桌角摆着玛莎顺手搁下的热红茶和两块蜂蜜麦饼，壶嘴正冒着细细的白气。比起大厅里喧闹的麦酒味，还是安安静静喝口热茶更合心意。',
  '账本夹页里夹着一张皱巴巴的北境风雪日程表，末尾标注着赫兰方向的商路近来少了半数车队。……等在澄岚再把步法练稳些，迟早也得往更北边去看看吧。',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 高精委托任务木板 CanvasTexture（贴满火漆印羊皮委托单与玛莎木章） */
function createQuestRackBoardTex(THREE, tracker) {
  const c = makeSafeCanvas(512, 640);
  if (!c) return null;
  const g = c.getContext('2d');
  if (!g) return null;

  // 深色岁橡木背板与木板拼缝
  const bg = g.createLinearGradient(0, 0, 0, 640);
  bg.addColorStop(0, '#4d301d');
  bg.addColorStop(0.5, '#3e2516');
  bg.addColorStop(1, '#311c10');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 640);
  g.strokeStyle = 'rgba(20, 10, 4, 0.42)';
  g.lineWidth = 3;
  for (let y = 64; y < 640; y += 64) {
    g.beginPath(); g.moveTo(16, y); g.lineTo(496, y); g.stroke();
  }
  g.strokeStyle = '#d4a64a';
  g.lineWidth = 6;
  g.strokeRect(12, 12, 488, 616);

  // 顶栏木刻铭文
  g.fillStyle = '#24140b';
  g.fillRect(26, 24, 460, 64);
  g.strokeStyle = '#c89b44';
  g.lineWidth = 2;
  g.strokeRect(26, 24, 460, 64);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fde68a';
  g.font = 'bold 26px "Microsoft YaHei", Georgia, serif';
  g.fillText('澄岚支部 · 急件与散工悬赏架', 256, 56);

  // 4 张叠放羊皮委托单（含红火漆印与玛莎木章）
  const cards = [
    {
      x: 138, y: 214, w: 204, h: 210, rot: -0.05,
      bg: '#f5e7c9', band: '#8c1d24', title: '北林魔兽清剿',
      lines: ['目标：霜狼群 / 雪角鹿', '交割：狼刺与鹿角为凭', '赏金：18 银（可双接）'],
      stamp: '三日内交差', seal: '#b91c1c',
    },
    {
      x: 370, y: 222, w: 204, h: 206, rot: 0.04,
      bg: '#eef1dc', band: '#1f5d38', title: '寒雾药草采集',
      lines: ['目标：寒雾冰蓝草五束', '要求：带晨露霜纹完整', '赏金：12 银 · 药师铺'],
      stamp: '急需鲜株', seal: '#15803d',
    },
    {
      x: 146, y: 468, w: 212, h: 206, rot: 0.03,
      bg: '#f6ebd4', band: '#a15210', title: '北境商队护卫',
      lines: ['路线：澄岚 → 雪松驿', '备注：外围狼患已清', '赏金：25 银附热麦酒'],
      stamp: '拂晓启程', seal: '#c2410c',
    },
    {
      x: 368, y: 472, w: 202, h: 198, rot: -0.06,
      bg: '#ece0c4', band: '#3a4b68', title: '寻回遗失行李',
      lines: ['失主：东水桥布匹货郎', '特征：蓝布包袱铜搭扣', '赏金：6 银 · 谢礼另计'],
      stamp: '铜级可接', seal: '#991b1b',
    },
  ];

  for (let i = 0; i < cards.length; i++) {
    const cd = cards[i];
    g.save();
    g.translate(cd.x, cd.y);
    g.rotate(cd.rot);
    g.shadowColor = 'rgba(12, 7, 3, 0.45)';
    g.shadowBlur = 10;
    g.fillStyle = cd.bg;
    g.fillRect(-cd.w * 0.5, -cd.h * 0.5, cd.w, cd.h);
    g.shadowBlur = 0;

    g.strokeStyle = '#8b6d47';
    g.lineWidth = 2.5;
    g.strokeRect(-cd.w * 0.5 + 4, -cd.h * 0.5 + 4, cd.w - 8, cd.h - 8);

    // 标题色带
    g.fillStyle = cd.band;
    g.fillRect(-cd.w * 0.5 + 10, -cd.h * 0.5 + 14, cd.w - 20, 34);
    g.fillStyle = '#fffbeb';
    g.textAlign = 'center';
    g.font = 'bold 20px "Microsoft YaHei", Georgia, serif';
    g.fillText(cd.title, 0, -cd.h * 0.5 + 32);

    // 正文条款
    g.fillStyle = '#2d1c10';
    g.textAlign = 'left';
    g.font = '15px "Microsoft YaHei", sans-serif';
    for (let l = 0; l < cd.lines.length; l++) {
      g.fillText(cd.lines[l], -cd.w * 0.5 + 16, -24 + l * 28);
    }

    // 玛莎斜盖木章
    g.save();
    g.translate(-26, cd.h * 0.5 - 32);
    g.rotate(-0.12);
    g.strokeStyle = 'rgba(153, 27, 27, 0.72)';
    g.lineWidth = 2;
    g.strokeRect(-48, -14, 96, 28);
    g.fillStyle = 'rgba(153, 27, 27, 0.82)';
    g.textAlign = 'center';
    g.font = 'bold 13px "Microsoft YaHei", serif';
    g.fillText(cd.stamp, 0, 1);
    g.restore();

    // 右下角火漆蜡印
    g.fillStyle = cd.seal;
    g.beginPath();
    g.arc(cd.w * 0.5 - 30, cd.h * 0.5 - 30, 16, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#fde68a';
    g.lineWidth = 1.8;
    g.stroke();

    // 顶部图钉
    g.fillStyle = '#d8ad56';
    g.beginPath();
    g.arc(0, -cd.h * 0.5 + 10, 6, 0, Math.PI * 2);
    g.fill();

    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_guild_layer_props';

  const restorers = [];
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  const darkOakMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.4, 1.4)
    : null;
  const warmOakMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5)
    : null;

  const mats = {
    darkOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x472d1c,
      map: darkOakMap,
      bumpMap: walnutBump,
      bumpScale: 0.016,
      roughnessMap: walnutRough,
      roughness: 0.68,
      metalness: 0.05,
    })),
    warmOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x764d2f,
      map: warmOakMap,
      bumpMap: walnutBump,
      bumpScale: 0.014,
      roughnessMap: walnutRough,
      roughness: 0.62,
      metalness: 0.05,
    })),
    barrelOak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x623d23,
      bumpMap: walnutBump,
      bumpScale: 0.022,
      roughness: 0.74,
      metalness: 0.04,
    })),
    stoneBase: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9b9184,
      bumpMap: ashlarBump,
      bumpScale: 0.028,
      roughness: 0.84,
      metalness: 0.04,
    })),
    forgedIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x20252f,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.40,
      metalness: 0.86,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8ad56,
      roughness: 0.27,
      metalness: 0.88,
    })),
    copper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb96c3c,
      roughness: 0.34,
      metalness: 0.84,
    })),
    pewter: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xaab4c0,
      roughness: 0.30,
      metalness: 0.86,
    })),
    steel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd2dce8,
      roughness: 0.22,
      metalness: 0.92,
    })),
    leather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2a19,
      roughness: 0.80,
      metalness: 0.04,
    })),
    waxIvory: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbf2da,
      roughness: 0.56,
      metalness: 0.02,
    })),
    aleAmber: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc26e1a,
      emissive: new THREE.Color(0x5c2b06),
      emissiveIntensity: 0.24,
      roughness: 0.12,
      clearcoat: 0.95,
      transparent: true,
      opacity: 0.90,
    })),
    aleFoam: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      roughness: 0.72,
    })),
    waxRed: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa61d24,
      roughness: 0.42,
      metalness: 0.08,
    })),
    flameCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.96,
    })),
    flameOuter: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffa638,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  };

  // 柔和泪滴状烛焰车床几何（取代硬圆锥烛火）
  const teardropPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.020, 0.016),
    new THREE.Vector2(0.028, 0.044),
    new THREE.Vector2(0.022, 0.082),
    new THREE.Vector2(0.010, 0.118),
    new THREE.Vector2(0.001, 0.145),
  ];
  const teardropGeo = tracker.geo(new THREE.LatheGeometry(teardropPts, 10));
  const softCandleHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex || null,
    color: 0xffc864,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const animatedFlames = [];
  function createSoftCandleFlame(scale = 1.0, phase = 0) {
    const fg = new THREE.Group();
    const core = new THREE.Mesh(teardropGeo, mats.flameCore);
    core.scale.setScalar(0.68 * scale);
    const outer = new THREE.Mesh(teardropGeo, mats.flameOuter);
    outer.scale.set(1.05 * scale, 1.12 * scale, 1.05 * scale);
    outer.position.y = -0.006 * scale;
    fg.add(core, outer);
    if (glowDiscTex) {
      const sp = new THREE.Sprite(softCandleHaloMat);
      sp.position.y = 0.065 * scale;
      sp.scale.set(0.42 * scale, 0.42 * scale, 1);
      fg.add(sp);
    }
    animatedFlames.push({ group: fg, core, outer, phase, baseScale: scale });
    return fg;
  }

  // =========================================================================
  // 1. 1080p 审图纠偏：无损可逆替换壁炉硬圆锥火焰 & 吊灯/餐桌硬圆锥烛火
  //    dispose() 100% 卸除替换体并恢复 chenglan_guild.js 原始网格可见性
  // =========================================================================
  const hearthFirePos = new THREE.Vector3(-6.4, 0, -5.32);

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    let flameIdx = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry || !obj.material) return;
      if (obj.geometry.type !== 'ConeGeometry' || !obj.material.isMeshBasicMaterial) return;
      obj.getWorldPosition(tmpW);

      // (a) 粗石大壁炉内部 3 个硬圆锥火焰 (-6.4, ~0.52, ~-5.32)
      if (
        Math.abs(tmpW.x - (-6.4)) < 0.65 &&
        tmpW.y > 0.1 && tmpW.y < 1.15 &&
        Math.abs(tmpW.z - (-5.30)) < 0.65
      ) {
        const prevVis = obj.visible;
        obj.visible = false;
        restorers.push(() => { obj.visible = prevVis; });
        return;
      }

      // (b) 3 处木桌蜡烛 & 2 盏既有吊灯的 20 枚硬圆锥烛火 → 原位替换为柔和泪滴烛焰 + 暖光晕
      const isTableCandle = tmpW.y > 0.85 && tmpW.y < 1.35;
      const isChandelierCandle = tmpW.y > 6.1 && tmpW.y < 7.0;
      if ((isTableCandle || isChandelierCandle) && obj.parent) {
        const prevVis = obj.visible;
        obj.visible = false;
        const replacement = createSoftCandleFlame(isChandelierCandle ? 1.05 : 0.88, flameIdx * 1.17);
        replacement.position.copy(obj.position);
        replacement.position.y -= isChandelierCandle ? 0.065 : 0.055;
        obj.parent.add(replacement);
        restorers.push(() => {
          if (replacement.parent) replacement.parent.remove(replacement);
          obj.visible = prevVis;
        });
        flameIdx++;
      }
    });
  }

  // 多层次柔和壁炉火焰 + 炽热余烬炭床 + 升腾暖金火星微粒（R7，零新增 PointLight）
  const hearthFireGroup = new THREE.Group();
  hearthFireGroup.position.copy(hearthFirePos);
  group.add(hearthFireGroup);

  const hearthFireShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uHeat: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uTime * 5.8 + p.y * 4.5 + p.x * 3.0) * 0.08 * uv.y;
        p.x += sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHeat;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 uv = vUv;
        float dx = (uv.x - 0.5) * 2.0;
        float n1 = noise(vec2(uv.x * 4.2, uv.y * 3.6 - uTime * 3.2));
        float n2 = noise(vec2(uv.x * 8.6 + 2.1, uv.y * 7.2 - uTime * 5.4));
        float turb = (n1 * 0.62 + n2 * 0.38) - 0.45;
        float widthMask = 1.0 - smoothstep(0.08, 0.92 - uv.y * 0.58, abs(dx + turb * 0.46));
        float heightMask = smoothstep(0.0, 0.16, uv.y) * smoothstep(1.0, 0.22, uv.y + turb * 0.28);
        float core = widthMask * heightMask;
        vec3 deepCol = vec3(0.95, 0.26, 0.05);
        vec3 midCol = vec3(1.0, 0.58, 0.14);
        vec3 hotCol = vec3(1.0, 0.94, 0.68);
        vec3 col = mix(deepCol, midCol, smoothstep(0.15, 0.65, core));
        col = mix(col, hotCol, smoothstep(0.58, 0.95, core * (1.1 - uv.y * 0.55)));
        float alpha = clamp(core * 0.92 * uHeat, 0.0, 0.95);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  // 3 层交叉柔和火舌片（正面与双斜角，任意镜头均蓬松立体）
  const flameRibbonSpecs = [
    { x: 0, y: 0.64, z: 0.05, w: 1.28, h: 1.18, ry: 0 },
    { x: -0.18, y: 0.56, z: 0.0, w: 0.92, h: 0.96, ry: 0.48 },
    { x: 0.18, y: 0.56, z: 0.0, w: 0.92, h: 0.96, ry: -0.48 },
  ];
  for (let i = 0; i < flameRibbonSpecs.length; i++) {
    const fr = flameRibbonSpecs[i];
    const m = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(fr.w, fr.h, 4, 8)), hearthFireShaderMat);
    m.position.set(fr.x, fr.y, fr.z);
    m.rotation.y = fr.ry;
    hearthFireGroup.add(m);
  }

  // 炽热木炭余烬床（8 颗发光炭块 + 柔软底火晕光）
  const emberCoalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2b140a,
    emissive: new THREE.Color(0xff5a18),
    emissiveIntensity: 1.55,
    roughness: 0.88,
  }));
  const coalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.11, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = 0.14 + (i % 3) * 0.14;
    const coal = new THREE.Mesh(coalGeo, emberCoalMat);
    coal.position.set(Math.cos(a) * r, 0.12 + (i % 2) * 0.04, Math.sin(a) * r * 0.55);
    coal.scale.set(1.25, 0.65, 1.0);
    hearthFireGroup.add(coal);
  }

  let hearthCoreSpriteMat = null;
  if (glowDiscTex) {
    hearthCoreSpriteMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffa43c,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const hearthGlow = new THREE.Sprite(hearthCoreSpriteMat);
    hearthGlow.position.set(0, 0.68, 0.18);
    hearthGlow.scale.set(2.3, 1.8, 1);
    hearthFireGroup.add(hearthGlow);
  }

  // R7 壁炉口升腾细碎暖金火星微粒系统（THREE.Points，零每帧 GC）
  const sparkCount = isSoftware ? 46 : 72;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkVel = new Float32Array(sparkCount * 3);
  const sparkLife = new Float32Array(sparkCount);
  const sparkPhase = new Float32Array(sparkCount);
  let sparkSeed = 61903;
  const nextSparkRng = () => {
    sparkSeed = (sparkSeed * 1664525 + 1013904223) >>> 0;
    return sparkSeed / 4294967296;
  };
  function resetSpark(i, randomY) {
    const i3 = i * 3;
    sparkPos[i3] = (nextSparkRng() - 0.5) * 1.15;
    sparkPos[i3 + 1] = randomY ? 0.25 + nextSparkRng() * 2.6 : 0.22 + nextSparkRng() * 0.28;
    sparkPos[i3 + 2] = (nextSparkRng() - 0.5) * 0.42 + 0.12;
    sparkVel[i3] = (nextSparkRng() - 0.5) * 0.22;
    sparkVel[i3 + 1] = 0.55 + nextSparkRng() * 0.85;
    sparkVel[i3 + 2] = 0.08 + nextSparkRng() * 0.18;
    sparkLife[i] = randomY ? nextSparkRng() * 2.2 : 1.6 + nextSparkRng() * 1.4;
    sparkPhase[i] = nextSparkRng() * Math.PI * 2;
  }
  for (let i = 0; i < sparkCount; i++) resetSpark(i, true);

  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = tracker.mat(new THREE.PointsMaterial({
    map: glowDiscTex || null,
    color: 0xffcc62,
    size: 0.16,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  hearthFireGroup.add(sparkPoints);

  // =========================================================================
  // 2. R5 英雄级招牌物 ①：高悬铁艺双层大吊灯增强组（零新增 PointLight！）
  //    悬于大厅正中拱顶 (0.1, 6.22, -0.35)，严格高于四机位视线并居中补全双吊灯阵列
  // =========================================================================
  const grandChandelier = new THREE.Group();
  grandChandelier.name = 'guild_hero_double_tier_chandelier';
  grandChandelier.position.set(0.1, 6.22, -0.35);
  group.add(grandChandelier);

  // 车床锻铁主轴 + 底端铁艺吊坠 + 垂吊铁链环直抵屋脊横梁
  const stemPts = [
    new THREE.Vector2(0.002, -0.58),
    new THREE.Vector2(0.065, -0.44),
    new THREE.Vector2(0.036, -0.26),
    new THREE.Vector2(0.145, -0.06),
    new THREE.Vector2(0.115, 0.14),
    new THREE.Vector2(0.065, 0.38),
    new THREE.Vector2(0.118, 0.66),
    new THREE.Vector2(0.072, 0.92),
    new THREE.Vector2(0.048, 1.32),
    new THREE.Vector2(0.002, 1.42),
  ];
  const stemMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stemPts, 16)), mats.forgedIron);
  const crownCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.025, 8, 18)), mats.brass);
  crownCollar.rotation.x = Math.PI * 0.5;
  crownCollar.position.y = 0.04;
  grandChandelier.add(stemMesh, crownCollar);

  // 铁链环直达屋脊 (y_local = 1.4..7.5 => world y = 7.6..13.7)
  const linkGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.017, 6, 12));
  const linkCount = 26;
  const linkInst = new THREE.InstancedMesh(linkGeo, mats.forgedIron, linkCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < linkCount; i++) {
    dummy.position.set(0, 1.48 + i * 0.23, 0);
    dummy.rotation.set(0, (i % 2) * (Math.PI * 0.5), 0);
    dummy.scale.set(0.82, 1.35, 0.82);
    dummy.updateMatrix();
    linkInst.setMatrixAt(i, dummy.matrix);
  }
  linkInst.instanceMatrix.needsUpdate = true;
  grandChandelier.add(linkInst);

  // 双层锻铁轮毂（下层 R=1.46 含 12 支滴蜡白烛，上层 R=0.90 含 8 支滴蜡白烛）
  const saucerGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.062, 0.028, 10));
  const candleStickGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.26, 8));
  const waxDripGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.006, 0.11, 6));
  const rivetKnobGeo = tracker.geo(new THREE.SphereGeometry(0.024, 6, 6));

  function buildChandelierTier(radius, yPos, candleCount, spokeCount, phaseOffset) {
    const rim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius, 0.055, 10, 32)),
      mats.forgedIron
    );
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = yPos;
    const brassFillet = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius + 0.046, 0.014, 6, 32)),
      mats.brass
    );
    brassFillet.rotation.x = Math.PI * 0.5;
    brassFillet.position.y = yPos;
    grandChandelier.add(rim, brassFillet);

    // 放射辐条与斜吊铁索
    const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, radius, 6));
    spokeGeo.rotateZ(Math.PI * 0.5);
    const guyLen = Math.hypot(radius * 0.94, 1.24 - yPos);
    const guyGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, guyLen, 6));
    for (let s = 0; s < spokeCount; s++) {
      const a = (s / spokeCount) * Math.PI * 2;
      const sp = new THREE.Mesh(spokeGeo, mats.forgedIron);
      sp.position.set(Math.cos(a) * radius * 0.5, yPos, Math.sin(a) * radius * 0.5);
      sp.rotation.y = -a;
      grandChandelier.add(sp);

      const guy = new THREE.Mesh(guyGeo, mats.forgedIron);
      guy.position.set(Math.cos(a) * radius * 0.47, (yPos + 1.24) * 0.5, Math.sin(a) * radius * 0.47);
      const dx = -Math.cos(a) * radius * 0.94;
      const dy = 1.24 - yPos;
      const dz = -Math.sin(a) * radius * 0.94;
      guy.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(dx, dy, dz).normalize()
      );
      grandChandelier.add(guy);
    }

    // 滴蜡白烛 + 黄铜烛盘 + 柔和跃动暖焰精灵
    for (let c = 0; c < candleCount; c++) {
      const a = (c / candleCount) * Math.PI * 2;
      const cx = Math.cos(a) * radius;
      const cz = Math.sin(a) * radius;

      const saucer = new THREE.Mesh(saucerGeo, mats.brass);
      saucer.position.set(cx, yPos + 0.06, cz);
      const stick = new THREE.Mesh(candleStickGeo, mats.waxIvory);
      const hScale = 0.88 + (c % 3) * 0.14;
      stick.scale.set(1, hScale, 1);
      stick.position.set(cx, yPos + 0.07 + 0.13 * hScale, cz);
      const drip = new THREE.Mesh(waxDripGeo, mats.waxIvory);
      drip.position.set(cx + Math.cos(a) * 0.038, yPos + 0.16, cz + Math.sin(a) * 0.038);
      const rivet = new THREE.Mesh(rivetKnobGeo, mats.brass);
      rivet.position.set(Math.cos(a) * (radius + 0.055), yPos, Math.sin(a) * (radius + 0.055));

      const flame = createSoftCandleFlame(0.95, phaseOffset + c * 0.82);
      flame.position.set(cx, yPos + 0.07 + 0.26 * hScale, cz);
      grandChandelier.add(saucer, stick, drip, rivet, flame);
    }
  }

  buildChandelierTier(1.46, 0.0, 12, 6, 0.5);
  buildChandelierTier(0.90, 0.72, 8, 4, 2.3);

  // 3 处吊灯投射于中央绯红迎宾长毯上的柔和暖光池（glowDisc 零 PointLight！）
  const floorWarmPools = [];
  if (glowDiscTex) {
    const poolGeo = tracker.geo(new THREE.CircleGeometry(2.75, 28));
    poolGeo.rotateX(-Math.PI * 0.5);
    const poolCoords = [
      { x: -4.6, z: -0.4, scale: 0.92, baseOp: 0.17, phase: 0.4 },
      { x: 0.1, z: -0.35, scale: 1.12, baseOp: 0.21, phase: 1.7 },
      { x: 4.8, z: -0.4, scale: 0.92, baseOp: 0.17, phase: 3.1 },
    ];
    for (let i = 0; i < poolCoords.length; i++) {
      const pc = poolCoords[i];
      const pMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: glowDiscTex,
        color: 0xffcf78,
        transparent: true,
        opacity: pc.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const pMesh = new THREE.Mesh(poolGeo, pMat);
      pMesh.position.set(pc.x, 0.036, pc.z);
      pMesh.scale.setScalar(pc.scale);
      group.add(pMesh);
      floorWarmPools.push({ mat: pMat, baseOp: pc.baseOp, phase: pc.phase });
    }
  }

  // =========================================================================
  // 3. R5 英雄级招牌物 ②：精雕委托任务木板强化架 + 悬垂铜铃 + 旁侧挂剑架 + 荣誉画框
  //    位于 (1.05, 0, -3.55)，居中衔接悬赏板(-2.2)与玛莎前台(4.8)，双侧皆留净空
  // =========================================================================
  const questRackGroup = new THREE.Group();
  questRackGroup.name = 'guild_hero_quest_rack';
  questRackGroup.position.set(1.05, 0, -3.55);
  questRackGroup.rotation.y = -0.10;
  group.add(questRackGroup);

  questRackGroup.add(H.createContactShadowDecal(tracker, {
    w: 2.15,
    d: 1.08,
    opacity: 0.46,
    shape: 'rect',
    y: 0.009,
  }));

  // 雕花立柱、粗石柱础、斜撑与铜边小雨檐
  [-0.78, 0.78].forEach((px) => {
    const stoneFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.22, 0.64)), mats.stoneBase);
    stoneFoot.position.set(px, 0.11, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.52, 0.14)), mats.darkOak);
    post.position.set(px, 1.38, 0);
    post.castShadow = true;
    const ironCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.10, 0.18)), mats.forgedIron);
    ironCollar.position.set(px, 0.42, 0);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 10, 8)), mats.brass);
    finial.position.set(px, 2.70, 0);
    questRackGroup.add(stoneFoot, post, ironCollar, finial);
  });

  const rackBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 1.78, 0.10)), mats.darkOak);
  rackBack.position.set(0, 1.62, 0);
  rackBack.castShadow = true;
  const rackLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.09, 0.28)), mats.warmOak);
  rackLedge.position.set(0, 0.72, 0.07);
  const rackHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.14, 0.34)), mats.darkOak);
  rackHeader.position.set(0, 2.58, 0.04);
  const rackEave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 0.07, 0.46)), mats.copper);
  rackEave.position.set(0, 2.72, 0.10);
  rackEave.rotation.x = 0.24;
  questRackGroup.add(rackBack, rackLedge, rackHeader, rackEave);

  // 高精细火漆委托单木板面
  const questRackTex = createQuestRackBoardTex(THREE, tracker);
  const questRackFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.38, 1.66)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: questRackTex, roughness: 0.74 }))
  );
  questRackFace.position.set(0, 1.62, 0.058);
  questRackGroup.add(questRackFace);

  // 3D 立体红火漆图钉 + 轻微翘起的羊皮委托角片
  const waxSealCoords = [
    [-0.14, 1.70], [0.50, 1.66], [-0.10, 1.06], [0.48, 1.04],
  ];
  const sealGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, 0.018, 10));
  sealGeo.rotateX(Math.PI * 0.5);
  for (let i = 0; i < waxSealCoords.length; i++) {
    const [sx, sy] = waxSealCoords[i];
    const seal = new THREE.Mesh(sealGeo, mats.waxRed);
    seal.position.set(sx, sy, 0.068);
    questRackGroup.add(seal);
  }

  // 右上角悬垂锻铁钩与接单小铜铃（[E] 交互时轻晃鸣响）
  const rackHook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.04, 0.04)), mats.forgedIron);
  rackHook.position.set(0.96, 2.38, 0.06);
  const rackBellPivot = new THREE.Group();
  rackBellPivot.position.set(1.08, 2.36, 0.06);
  const smallBellPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.035, -0.02),
    new THREE.Vector2(0.052, -0.09),
    new THREE.Vector2(0.088, -0.17),
    new THREE.Vector2(0.098, -0.19),
    new THREE.Vector2(0.078, -0.19),
  ];
  const smallBell = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(smallBellPts, 14)), mats.brass);
  const smallClapper = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 8, 8)), mats.copper);
  smallClapper.position.y = -0.20;
  rackBellPivot.add(smallBell, smallClapper);
  questRackGroup.add(rackHook, rackBellPivot);

  // 委托架互动暖金脉冲光晕
  const questAuraMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex || null,
    color: 0xffd98a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const questAura = new THREE.Sprite(questAuraMat);
  questAura.position.set(0, 1.65, 0.25);
  questAura.scale.set(2.1, 2.1, 1);
  questRackGroup.add(questAura);

  // 旁侧冒险者挂剑架（(2.04, 0, -3.18)，陈列双柄精钢长剑与革鞘）
  const swordRack = new THREE.Group();
  swordRack.position.set(2.04, 0, -3.18);
  swordRack.rotation.y = -0.32;
  swordRack.add(H.createContactShadowDecal(tracker, { w: 0.96, d: 0.62, opacity: 0.42, shape: 'rect', y: 0.009 }));
  [-0.32, 0.32].forEach((sx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 1.18, 0.28)), mats.darkOak);
    leg.position.set(sx, 0.59, 0);
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.08, 0.42)), mats.forgedIron);
    foot.position.set(sx, 0.04, 0);
    swordRack.add(leg, foot);
  });
  const srBarTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.06, 0.08)), mats.warmOak);
  srBarTop.position.set(0, 0.96, 0);
  const srBarBot = srBarTop.clone();
  srBarBot.position.y = 0.28;
  swordRack.add(srBarTop, srBarBot);
  // 两柄斜倚长剑（剑刃、护手、皮革剑柄、黄铜配重球）
  [-0.14, 0.14].forEach((swx, idx) => {
    const sw = new THREE.Group();
    sw.position.set(swx, 0.68, 0.08);
    sw.rotation.x = -0.14;
    sw.rotation.z = idx === 0 ? 0.05 : -0.06;
    const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 1.02, 0.016)), mats.steel);
    blade.position.y = -0.12;
    const guard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.032, 0.04)), mats.brass);
    guard.position.y = 0.39;
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.02, 0.22, 8)), mats.leather);
    grip.position.y = 0.51;
    const pommel = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), mats.brass);
    pommel.position.y = 0.64;
    sw.add(blade, guard, grip, pommel);
    swordRack.add(sw);
  });
  group.add(swordRack);

  // 2 幅巴洛克描金框公会荣誉画作/北境山林舆图（H.createOrnateFramePainting，withPointLight: false）
  const ornatePaintings = [];
  const wallFrameSpecs = [
    { x: -14.2, y: 2.58, z: -5.88, w: 1.28, h: 1.04, subject: 'alpine', seed: 11 },
    { x: 14.3, y: 2.58, z: -5.88, w: 1.28, h: 1.04, subject: 'estate', seed: 19 },
  ];
  for (let i = 0; i < wallFrameSpecs.length; i++) {
    const wf = wallFrameSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: wf.w,
      height: wf.h,
      frameWidth: 0.10,
      subject: wf.subject,
      seed: wf.seed,
      frameColor: 0xd8ad56,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(wf.x, wf.y, wf.z);
    group.add(p);
    ornatePaintings.push(p);
  }

  // =========================================================================
  // 4. R5 英雄级招牌物 ③：酒杯账本橡木圆桌组（(1.85, 0, 2.75)，hero/props 黄金焦位）
  //    车床厚橡木圆桌 + 锡制麦酒杯与琥珀泡沫酒液/酒壶 + 公会出纳账本与羽毛笔 + 玛莎热茶点心盘
  // =========================================================================
  const heroTableGroup = new THREE.Group();
  heroTableGroup.name = 'guild_hero_ledger_round_table';
  heroTableGroup.position.set(1.85, 0, 2.75);
  group.add(heroTableGroup);

  heroTableGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.66,
    d: 1.66,
    opacity: 0.48,
    y: 0.009,
  }));

  // 车床旋削粗橡木桌腿 + 四岔脚撑 + 黄铜踏脚环 + 厚橡木包铁圆桌面 (top y = 0.785)
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.20, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.082, 0.28),
    new THREE.Vector2(0.125, 0.42),
    new THREE.Vector2(0.088, 0.58),
    new THREE.Vector2(0.18, 0.72),
    new THREE.Vector2(0.002, 0.74),
  ];
  const pedMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 18)), mats.darkOak);
  pedMesh.castShadow = true;
  heroTableGroup.add(pedMesh);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.07, 0.09)), mats.darkOak);
    foot.position.set(Math.cos(a) * 0.21, 0.036, Math.sin(a) * 0.21);
    foot.rotation.y = -a;
    heroTableGroup.add(foot);
  }
  const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.014, 8, 22)), mats.brass);
  footRing.rotation.x = Math.PI * 0.5;
  footRing.position.y = 0.18;

  const tabletop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.60, 0.58, 0.065, 28)), mats.warmOak);
  tabletop.position.y = 0.752;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  const tableRimIron = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.602, 0.015, 8, 32)), mats.forgedIron);
  tableRimIron.rotation.x = Math.PI * 0.5;
  tableRimIron.position.y = 0.756;
  heroTableGroup.add(footRing, tabletop, tableRimIron);

  const tableSurfaceY = 0.785;

  // 两侧车床木腿圆凳（各配接触阴影）
  const stoolLegGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.44, 8));
  const stoolSeatGeo = tracker.geo(new THREE.CylinderGeometry(0.21, 0.19, 0.05, 16));
  const stoolRingGeo = tracker.geo(new THREE.TorusGeometry(0.145, 0.01, 6, 16));
  stoolRingGeo.rotateX(Math.PI * 0.5);

  function buildOakStool(lx, lz) {
    const sg = new THREE.Group();
    sg.position.set(lx, 0, lz);
    sg.add(H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.38, y: 0.009 }));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const leg = new THREE.Mesh(stoolLegGeo, mats.darkOak);
      leg.position.set(Math.cos(a) * 0.13, 0.22, Math.sin(a) * 0.13);
      leg.rotation.z = Math.cos(a) * 0.10;
      leg.rotation.x = -Math.sin(a) * 0.10;
      sg.add(leg);
    }
    const seat = new THREE.Mesh(stoolSeatGeo, mats.warmOak);
    seat.position.y = 0.455;
    seat.castShadow = true;
    const rung = new THREE.Mesh(stoolRingGeo, mats.forgedIron);
    rung.position.y = 0.16;
    sg.add(seat, rung);
    return sg;
  }
  heroTableGroup.add(buildOakStool(-0.80, -0.02), buildOakStool(0.80, 0.04));

  // 定制 LatheGeometry 锡制麦酒杯（2 只：一只满泡，一只留半杯琥珀酒液呼应剧情）+ 橡木包铜酒壶
  const tankardPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.056, 0.025),
    new THREE.Vector2(0.052, 0.135),
    new THREE.Vector2(0.046, 0.168),
    new THREE.Vector2(0.050, 0.175),
    new THREE.Vector2(0.042, 0.175),
    new THREE.Vector2(0.044, 0.028),
  ];
  const tankardGeo = tracker.geo(new THREE.LatheGeometry(tankardPts, 16));
  const tankardHandleGeo = tracker.geo(new THREE.TorusGeometry(0.044, 0.009, 6, 14, Math.PI * 1.15));

  function buildPewterTankard(x, z, ry, fullFoam) {
    const mg = new THREE.Group();
    mg.position.set(x, tableSurfaceY, z);
    mg.rotation.y = ry;
    const body = new THREE.Mesh(tankardGeo, mats.pewter);
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.053, 0.005, 6, 16)), mats.brass);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.085;
    const handle = new THREE.Mesh(tankardHandleGeo, mats.pewter);
    handle.position.set(0.052, 0.095, 0);
    handle.rotation.z = -Math.PI * 0.55;
    const aleH = fullFoam ? 0.155 : 0.095;
    const ale = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.043, aleH, 12)), mats.aleAmber);
    ale.position.y = 0.02 + aleH * 0.5;
    mg.add(body, band, handle, ale);
    if (fullFoam) {
      const foam = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.047, 10, 8)), mats.aleFoam);
      foam.scale.set(1.0, 0.55, 1.0);
      foam.position.y = 0.176;
      mg.add(foam);
    }
    return mg;
  }
  heroTableGroup.add(
    buildPewterTankard(-0.34, 0.18, 0.45, false),
    buildPewterTankard(-0.20, 0.30, -0.30, true)
  );

  // 橡木包铜大酒壶（LatheGeometry）
  const pitcherPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.092, 0.09),
    new THREE.Vector2(0.084, 0.18),
    new THREE.Vector2(0.058, 0.25),
    new THREE.Vector2(0.068, 0.285),
    new THREE.Vector2(0.056, 0.288),
  ];
  const pitcher = new THREE.Group();
  pitcher.position.set(-0.36, tableSurfaceY, -0.06);
  const pBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pitcherPts, 16)), mats.barrelOak);
  const pHoop1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.091, 0.006, 6, 18)), mats.brass);
  pHoop1.rotation.x = Math.PI * 0.5;
  pHoop1.position.y = 0.09;
  const pHoop2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.081, 0.006, 6, 18)), mats.brass);
  pHoop2.rotation.x = Math.PI * 0.5;
  pHoop2.position.y = 0.185;
  const pHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.01, 6, 14, Math.PI * 1.1)), mats.brass);
  pHandle.position.set(0.08, 0.15, 0);
  pHandle.rotation.z = -Math.PI * 0.55;
  pitcher.add(pBody, pHoop1, pHoop2, pHandle);
  heroTableGroup.add(pitcher);

  // 公会出纳账本与摊开的冒险者登记册（H.createDetailedBookstack）+ 墨水瓶羽毛笔
  const guildLedger = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.62,
    seed: 29,
    withShadow: true,
  });
  guildLedger.position.set(-0.02, tableSurfaceY, -0.14);
  guildLedger.rotation.y = 0.16;
  heroTableGroup.add(guildLedger);

  const inkBottle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.036, 0.065, 10)), mats.forgedIron);
  inkBottle.position.set(0.24, tableSurfaceY + 0.033, -0.26);
  const quillShaft = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.022, 0.24, 5)), mats.waxIvory);
  quillShaft.position.set(0.26, tableSurfaceY + 0.14, -0.26);
  quillShaft.rotation.z = -0.34;
  heroTableGroup.add(inkBottle, quillShaft);

  // 玛莎待客热茶点心盘（H.createTeaServiceSet，暖瓷琥珀金配色）
  const marthaTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.54,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xfbf6ec,
    goldColor: 0xd8ad56,
    accentBlue: 0x1b4798,
  });
  marthaTeaSet.position.set(0.22, tableSurfaceY, 0.16);
  marthaTeaSet.rotation.y = -0.32;
  heroTableGroup.add(marthaTeaSet);

  // 翻阅账本互动暖光精灵
  const ledgerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex || null,
    color: 0xffdf96,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ledgerGlow = new THREE.Sprite(ledgerGlowMat);
  ledgerGlow.position.set(0.02, tableSurfaceY + 0.34, 0.02);
  ledgerGlow.scale.set(1.4, 1.15, 1);
  heroTableGroup.add(ledgerGlow);

  // =========================================================================
  // 5. R5 辅助灯具：2 盏落地雕花锻铁烛台（H.createCarvedLanternPost，withLight: false）
  // =========================================================================
  const lanternPosts = [];
  const lanternSpecs = [
    { x: -4.45, z: -2.55, ry: 0.12 },
    { x: 7.55, z: -2.65, ry: -0.14 },
  ];
  const lPoolGeo = tracker.geo(new THREE.CircleGeometry(1.18, 20));
  lPoolGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: 2.38,
      style: 'standing',
      color: 0xffcf78,
      ironColor: 0x22262f,
      goldTrim: true,
      withLight: false, // 严格零新增 PointLight
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(ls.x, 0, ls.z);
    post.rotation.y = ls.ry;
    group.add(post);

    let pMat = null;
    if (glowDiscTex) {
      pMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: glowDiscTex,
        color: 0xffcf78,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const pool = new THREE.Mesh(lPoolGeo, pMat);
      pool.position.set(ls.x, 0.014, ls.z);
      group.add(pool);
    }
    lanternPosts.push({ post, poolMat: pMat, phase: i * 1.9 });
  }

  // =========================================================================
  // 6. R6 次级微细节与公会烟火气：墙角橡木酒桶 + 壁挂/墙角绿植花槽 + 地面散落物
  // =========================================================================
  const barrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.35, 0.24),
    new THREE.Vector2(0.37, 0.48),
    new THREE.Vector2(0.35, 0.72),
    new THREE.Vector2(0.30, 0.94),
    new THREE.Vector2(0.28, 0.94),
    new THREE.Vector2(0.28, 0.90),
    new THREE.Vector2(0.002, 0.90),
  ];
  const barrelGeo = tracker.geo(new THREE.LatheGeometry(barrelProfile, 16));
  const hoopBigGeo = tracker.geo(new THREE.TorusGeometry(0.355, 0.015, 6, 20));
  hoopBigGeo.rotateX(Math.PI * 0.5);
  const hoopEndGeo = tracker.geo(new THREE.TorusGeometry(0.312, 0.014, 6, 20));
  hoopEndGeo.rotateX(Math.PI * 0.5);

  function buildOakBarrel(x, z, scale = 1.0, { addShadow = true, y = 0 } = {}) {
    const bg = new THREE.Group();
    bg.position.set(x, y, z);
    bg.scale.setScalar(scale);
    const body = new THREE.Mesh(barrelGeo, mats.barrelOak);
    body.castShadow = true;
    const h1 = new THREE.Mesh(hoopEndGeo, mats.forgedIron); h1.position.y = 0.09;
    const h2 = new THREE.Mesh(hoopBigGeo, mats.forgedIron); h2.position.y = 0.30;
    const h3 = new THREE.Mesh(hoopBigGeo, mats.forgedIron); h3.position.y = 0.64;
    const h4 = new THREE.Mesh(hoopEndGeo, mats.forgedIron); h4.position.y = 0.85;
    const bung = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8)), mats.brass);
    bung.position.set(0.12, 0.92, 0.05);
    bg.add(body, h1, h2, h3, h4, bung);
    if (addShadow) {
      bg.add(H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.44, y: 0.009 }));
    }
    return bg;
  }

  // 墙角橡木酒桶组（吧台旁、地图墙左缘、西南休憩角）
  group.add(
    buildOakBarrel(-12.45, -3.72, 1.0),
    buildOakBarrel(-11.72, -3.98, 0.92),
    buildOakBarrel(-12.12, -3.86, 0.62, { addShadow: false, y: 0.92 }),
    buildOakBarrel(9.05, -4.85, 0.98),
    buildOakBarrel(8.38, -5.05, 0.86),
    buildOakBarrel(-8.55, 3.18, 0.96)
  );
  // 西南角橡木桶顶放一只锡杯作烟火点缀
  const cornerMug = buildPewterTankard(-8.55, 3.18, 0.8, false);
  cornerMug.position.y = 0.90 * 0.96;
  group.add(cornerMug);

  // 垂挂常春藤/干花壁挂花槽（二层木栏前）+ 东西门侧橡木绿植花桶（H.createLayeredFoliageCluster）
  const foliageItems = [];
  const planterBoxGeo = tracker.geo(new THREE.BoxGeometry(1.08, 0.24, 0.32));
  const planterXs = [-11.5, -8.8, 2.4, 8.2, 13.6];
  for (let i = 0; i < planterXs.length; i++) {
    const px = planterXs[i];
    const pg = new THREE.Group();
    pg.position.set(px, 5.10, -4.08);
    const box = new THREE.Mesh(planterBoxGeo, mats.darkOak);
    const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.05, 0.35)), mats.forgedIron);
    strap.position.y = -0.05;
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.98,
      height: 0.86,
      depth: 0.22,
      layers: 5,
      seed: 121 + i * 17,
      swayAmp: 0.032,
      withShadow: false,
    });
    vine.position.set(0, 0.04, 0.14);
    const bushTop = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: i % 2 === 0 ? 'frostBloom' : 'rose',
      width: 0.96,
      height: 0.42,
      depth: 0.32,
      layers: 5,
      seed: 211 + i * 19,
      swayAmp: 0.022,
      withShadow: false,
    });
    bushTop.position.set(0, 0.10, 0.02);
    pg.add(box, strap, vine, bushTop);
    group.add(pg);
    foliageItems.push(vine, bushTop);
  }

  // 东西墙边雕花橡木绿植桶（严避 3 处传送门与行进通道）
  const tubSpots = [
    { x: -15.55, z: -0.62, seed: 307 },
    { x: 15.55, z: -2.08, seed: 331 },
  ];
  for (let i = 0; i < tubSpots.length; i++) {
    const ts = tubSpots[i];
    const tg = new THREE.Group();
    tg.position.set(ts.x, 0, ts.z);
    const tub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.26, 0.56, 12)), mats.barrelOak);
    tub.position.y = 0.28;
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.015, 6, 16)), mats.forgedIron);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = 0.42;
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 0.96,
      height: 0.92,
      depth: 0.88,
      layers: 7,
      seed: ts.seed,
      swayAmp: 0.026,
      withShadow: false,
    });
    bush.position.y = 0.50;
    tg.add(
      tub,
      hoop,
      bush,
      H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.42, y: 0.009 })
    );
    group.add(tg);
    foliageItems.push(bush);
  }

  // 自然地面散落细节（H.createGroundScatterCluster，严格避开 0.03m 高中央地毯）
  const scatterClusters = [];
  const scatterSpecs = [
    // 委托板与任务架脚下飘落的过期羊皮委托单与火漆信封
    { x: -1.85, z: -3.55, opts: { type: 'papers', count: 8, width: 2.6, depth: 0.95, scale: 0.88, color: 0x9b1c24, y: 0.016, seed: 401 } },
    { x: 0.98, z: -2.85, opts: { type: 'letters', count: 6, width: 1.6, depth: 0.82, scale: 0.84, color: 0xb91c1c, y: 0.016, seed: 409 } },
    // 粗石壁炉石台前沿炭灰碎石
    { x: -6.4, z: -3.92, opts: { type: 'stones', count: 16, width: 3.1, depth: 0.65, scale: 0.68, color: 0x5c554e, y: 0.012, seed: 419 } },
    // 正门与北林出击门内侧鞋底带进来的澄岚落叶（严避中央地毯）
    { x: -13.75, z: 2.28, opts: { type: 'leaves', count: 16, width: 2.8, depth: 0.88, scale: 0.84, seed: 431 } },
    { x: 13.75, z: -1.45, opts: { type: 'leaves', count: 14, width: 2.4, depth: 0.86, scale: 0.82, seed: 443 } },
  ];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const sc = scatterSpecs[i];
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  }

  // =========================================================================
  // 7. R8 新增 2 处原著氛围 [E] 微交互（位于 walkBounds 内，与所有既有交互/出口间距 >= 3.1m）
  //    ① chenglan_quest_rack_sealed @ (1.25, -1.45)  r=1.50
  //    ② chenglan_oak_ledger_table  @ (1.85,  1.65)  r=1.50
  // =========================================================================
  const fxState = {
    questIdx: 0,
    questPulse: 0,
    bellSwing: 0,
    ledgerIdx: 0,
    ledgerPulse: 0,
  };

  const interactDefs = [
    {
      id: 'chenglan_quest_rack_sealed',
      label: '细看火漆封口的北林委托单',
      prompt: '按 [E] 细看委托木架 · 翻阅红火漆封口的北林悬赏',
      x: 1.25,
      z: -1.45,
      radius: 1.50,
      markerColor: 0xe5b856,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const msg = QUEST_RACK_LINES[fxState.questIdx % QUEST_RACK_LINES.length];
        fxState.questIdx++;
        fxState.questPulse = 1.0;
        fxState.bellSwing = 0.62;
        if (typeof playSfx === 'function') {
          playSfx('paper');
          scheduleEvent(0.22, () => playSfx('bell'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xf6c96e, intensity: 4.0, x: 1.05, y: 2.1, z: -3.45 });
        }
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
    {
      id: 'chenglan_oak_ledger_table',
      label: '翻看橡木桌上的公会旧账本与麦酒杯',
      prompt: '按 [E] 翻看公会旧账本 · 嗅一嗅尚温的麦酒与热茶',
      x: 1.85,
      z: 1.65,
      radius: 1.50,
      markerColor: 0x7dd3fc,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const msg = LEDGER_TABLE_LINES[fxState.ledgerIdx % LEDGER_TABLE_LINES.length];
        fxState.ledgerIdx++;
        fxState.ledgerPulse = 1.0;
        if (typeof playSfx === 'function') {
          playSfx('paper');
          scheduleEvent(0.25, () => playSfx('chime'));
        }
        if (typeof triggerAtmospherePulse === 'function') {
          triggerAtmospherePulse({ color: 0xffd584, intensity: 3.8, x: 1.85, y: 1.25, z: 2.75 });
        }
        if (typeof notify === 'function') notify(msg, 4800);
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    interactMarkers.push(mk);
    return {
      id: d.id,
      label: d.label,
      prompt: d.prompt,
      x: d.x,
      z: d.z,
      radius: d.radius,
      onInteract: d.onInteract,
    };
  });

  // =========================================================================
  // 8. R7 零每帧 GC 动态驱动循环 update(dt, elapsed, env)
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.5,
    duskFactor: 0.35,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.18,
  };
  let teaSteamClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.18;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(dusk, 0.36);
    indoorEnv.nightFactor = night;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = wind;

    // 8a. 延迟音效队列（零 setTimeout 泄漏）
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 8b. 柔和壁炉火焰 + 炭床余烬脉动 + 升腾暖金火星微粒（零 GC）
    hearthFireShaderMat.uniforms.uTime.value = elapsed;
    hearthFireShaderMat.uniforms.uHeat.value = 0.94 + night * 0.24 + dusk * 0.14;
    emberCoalMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 7.2) * 0.32 + night * 0.4;
    if (hearthCoreSpriteMat) {
      hearthCoreSpriteMat.opacity = 0.44 + night * 0.18 + Math.sin(elapsed * 9.4) * 0.07;
    }

    const sAttr = sparkGeo.attributes.position;
    const sArr = sAttr.array;
    for (let i = 0; i < sparkCount; i++) {
      sparkLife[i] -= safeDt;
      const i3 = i * 3;
      if (sparkLife[i] <= 0 || sArr[i3 + 1] > 3.05) {
        resetSpark(i, false);
        continue;
      }
      const ph = sparkPhase[i];
      sArr[i3] += (sparkVel[i3] + Math.sin(elapsed * 3.8 + ph) * 0.26) * safeDt;
      sArr[i3 + 1] += sparkVel[i3 + 1] * safeDt;
      sArr[i3 + 2] += (sparkVel[i3 + 2] + Math.cos(elapsed * 2.9 + ph) * 0.12) * safeDt;
    }
    sAttr.needsUpdate = true;

    // 8c. 中央双层大吊灯舒缓微晃 + 全部柔和泪滴烛焰微颤 + 地面暖光池呼吸
    grandChandelier.rotation.z = Math.sin(elapsed * 0.78 + 0.9) * (0.011 + wind * 0.008);
    grandChandelier.rotation.y = Math.sin(elapsed * 0.32) * 0.03;

    const candleBoost = 0.94 + dusk * 0.14 + night * 0.24;
    for (let i = 0; i < animatedFlames.length; i++) {
      const af = animatedFlames[i];
      const f1 = Math.sin(elapsed * 11.2 + af.phase);
      const f2 = Math.cos(elapsed * 8.4 + af.phase * 1.3);
      af.outer.scale.set(
        af.baseScale * (1.02 + f2 * 0.08),
        af.baseScale * (1.08 + f1 * 0.18) * candleBoost,
        af.baseScale * (1.02 - f2 * 0.08)
      );
      af.core.scale.y = af.baseScale * (0.68 + f1 * 0.12) * candleBoost;
    }

    for (let i = 0; i < floorWarmPools.length; i++) {
      const fp = floorWarmPools[i];
      const flk = 0.91 + 0.09 * Math.sin(elapsed * 5.8 + fp.phase);
      fp.mat.opacity = Math.min(0.42, (fp.baseOp + dusk * 0.07 + night * 0.11) * flk);
    }

    // 8d. 落地锻铁烛台、巴洛克荣誉画框、茶具热气与账本书签更新
    for (let i = 0; i < lanternPosts.length; i++) {
      const lp = lanternPosts[i];
      lp.post.update(elapsed + lp.phase, indoorEnv);
      if (lp.poolMat) {
        const flk = 0.90 + 0.10 * Math.sin(elapsed * 6.2 + lp.phase);
        lp.poolMat.opacity = Math.min(0.36, (0.14 + dusk * 0.08 + night * 0.12) * flk);
      }
    }

    for (let i = 0; i < ornatePaintings.length; i++) {
      ornatePaintings[i].update(elapsed + i * 0.6, indoorEnv);
    }

    teaSteamClock += safeDt * (1.0 + fxState.ledgerPulse * 0.9);
    marthaTeaSet.update(teaSteamClock);
    guildLedger.update(elapsed);

    // 8e. 绿植微摆、地面散落物与交互光印更新
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, indoorEnv);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, indoorEnv);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
    }

    // 8f. 两处 [E] 微交互动态反馈（委托架铜铃微晃与暖光脉冲 / 账本暖光呼吸）
    if (fxState.bellSwing > 0.004) {
      fxState.bellSwing *= Math.exp(-2.2 * safeDt);
      rackBellPivot.rotation.z = Math.sin(elapsed * 14.5) * fxState.bellSwing;
    } else {
      rackBellPivot.rotation.z = Math.sin(elapsed * 1.6) * 0.012;
    }

    if (fxState.questPulse > 0.001) {
      fxState.questPulse = Math.max(0, fxState.questPulse - safeDt * 0.65);
      questAuraMat.opacity = Math.sin(fxState.questPulse * Math.PI) * 0.44;
    } else if (questAuraMat.opacity > 0) {
      questAuraMat.opacity = 0;
    }

    if (fxState.ledgerPulse > 0.001) {
      fxState.ledgerPulse = Math.max(0, fxState.ledgerPulse - safeDt * 0.68);
      const p = Math.sin(fxState.ledgerPulse * Math.PI);
      ledgerGlowMat.opacity = p * 0.46;
      const sc = 1.25 + (1 - fxState.ledgerPulse) * 0.35;
      ledgerGlow.scale.set(sc, sc * 0.85, 1);
    } else if (ledgerGlowMat.opacity > 0) {
      ledgerGlowMat.opacity = 0;
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    animatedFlames.length = 0;
    floorWarmPools.length = 0;
    lanternPosts.length = 0;
    ornatePaintings.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    update,
    interactables,
    dispose,
  };
}

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
