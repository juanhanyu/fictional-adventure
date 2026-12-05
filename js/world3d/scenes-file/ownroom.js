(function(global){
'use strict';
/**
 * ownroom.js — 场景 #2：公爵府 · 希尔维亚的房间
 * 区域：维斯特利亚公爵府 · 生活西翼（雪瓷白 / 冰晶天蓝 / 皇室深蓝丝绒 / 香槟银金）
 *
 * 严格遵循 5 阶段只增不减打磨工艺：
 *   1. 精制（Craft）：完整无穿帮弧顶卧室建筑、三处出口雕花门扉/镜门与门牌、六大核心家具区
 *   2. 再精细化（Refine）：壁柱线脚、丝绒垂幔与绑带、蕾丝抱枕、热茶蒸汽、画框家徽、礼服衣橱与礼物架微缩道具
 *   3. 高质量化（Polish）：全时昼夜/天气/雷暴联动、自定义霜花镜 GLSL Shader、窗外透视雪松箱与丁达尔体积光、6 组动态粒子
 *   4. 创意化（Innovate）：5 项深度 3D 状态交互 + 霜花镜冰晶涟漪北境雪花阵 + 书桌魔导台灯悬浮 3D 全息魔纹星图
 *   5. 检查（Inspect）：全资源 tracker 100% 托管、共享贴图仅克隆复用、零语法错误与零内存泄漏
 */

const SCENE_META = {
  id: 'ownroom',
  walkBounds: { minX: -14, maxX: 14, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.6, dist: 13.8, fov: 36, lookY: 2.0, minX: -8.5, maxX: 8.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '霜花落地镜GLSL冰晶涟漪与北境雪花幻影',
    '书桌魔导台灯与悬浮旋转3D魔纹星图',
  ],
};

function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'scene_ownroom';

  const updatables = [];
  const floorMarkers = [];

  // ---------------------------------------------------------------------------
  // 共享辅助工具：安全克隆共享贴图、生成高精 Canvas 贴图、快捷材质与网格构建
  // ---------------------------------------------------------------------------
  function cloneTex(baseTex, rx = 1, ry = 1) {
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  function makeCanvasTex(w, h, drawFn, { repeat = false } = {}) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const c2d = c.getContext('2d');
    drawFn(c2d, w, h);
    const tex = new THREE.CanvasTexture(c);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function box(w, h, d, mat, parent = group, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  function cyl(rt, rb, h, seg, mat, parent = group, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  // 安全 PBR 法线/粗糙度挂载工具（遵循可选链安全降级铁律，不污染全局共享纹理）
  function applyPbrMaps(mat, tex, kind = 'plaster', { rx = 1, ry = 1, normalScale = 0.42, useRoughness = true } = {}) {
    const baseN = tex?.userData?.normalMap || worldTex?.normals?.[kind] || worldTex?.normals?.ashlar || null;
    if (baseN) {
      if (rx !== 1 || ry !== 1) {
        const nc = baseN.clone();
        nc.wrapS = THREE.RepeatWrapping;
        nc.wrapT = THREE.RepeatWrapping;
        nc.repeat.set(rx, ry);
        nc.needsUpdate = true;
        tracker.tex(nc);
        mat.normalMap = nc;
      } else {
        mat.normalMap = baseN;
      }
      if (mat.normalScale && typeof mat.normalScale.set === 'function') {
        mat.normalScale.set(normalScale, normalScale);
      }
    }
    if (useRoughness) {
      const baseR = tex?.userData?.roughnessMap || worldTex?.roughness?.[kind] || null;
      if (baseR) {
        if (rx !== 1 || ry !== 1) {
          const rc = baseR.clone();
          rc.wrapS = THREE.RepeatWrapping;
          rc.wrapT = THREE.RepeatWrapping;
          rc.repeat.set(rx, ry);
          rc.needsUpdate = true;
          tracker.tex(rc);
          mat.roughnessMap = rc;
        } else {
          mat.roughnessMap = baseR;
        }
      }
    }
    return mat;
  }

  // 安全车花旋转体（最小半径 >= 0.003，绝无 NaN 退化三角面）
  function makeLatheGeo(pairs, segs = 18) {
    const pts = pairs.map(([r, y]) => new THREE.Vector2(Math.max(0.003, r), y));
    return tracker.geo(new THREE.LatheGeometry(pts, Math.max(8, segs)));
  }

  // 凡尔赛真 3D 倒角镂空镶板框（ExtrudeGeometry 外框减内孔）
  function makeBeveledFrameGeo(w, h, border = 0.085, depth = 0.036, bevel = 0.014) {
    const hw = Math.max(0.12, w * 0.5);
    const hh = Math.max(0.12, h * 0.5);
    const b = Math.min(border, hw * 0.45, hh * 0.45);
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hh);
    shape.lineTo(hw, -hh);
    shape.lineTo(hw, hh);
    shape.lineTo(-hw, hh);
    shape.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-hw + b, -hh + b);
    hole.lineTo(hw - b, -hh + b);
    hole.lineTo(hw - b, hh - b);
    hole.lineTo(-hw + b, hh - b);
    hole.closePath();
    shape.holes.push(hole);
    return tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2,
    }));
  }

  function makeOvalFrameGeo(rx, ry, border = 0.075, depth = 0.04, bevel = 0.015) {
    const outer = new THREE.Shape();
    outer.absellipse(0, 0, Math.max(0.12, rx), Math.max(0.12, ry), 0, Math.PI * 2, false, 0);
    const inner = new THREE.Path();
    inner.absellipse(0, 0, Math.max(0.06, rx - border), Math.max(0.06, ry - border), 0, Math.PI * 2, true, 0);
    outer.holes.push(inner);
    return tracker.geo(new THREE.ExtrudeGeometry(outer, {
      depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 28,
    }));
  }

  // 多褶波浪丝绒/薄纱帷幔（顶点雕塑褶皱，支持外沿锚定滑轨收放与腰部束带收拢）
  function makePleatedCurtainGeo(w, h, { pleats = 6, foldDepth = 0.12, anchorEdge = 0, side = 1, tieBackY = 0.54, pinch = 0.0 } = {}) {
    const geo = new THREE.PlaneGeometry(Math.max(0.2, w), Math.max(0.2, h), 28, 22);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      const u = x / w + 0.5;
      const downT = 0.5 - y / h;
      const wave1 = Math.sin(u * pleats * Math.PI * 2) * foldDepth * (0.35 + 0.65 * downT);
      const wave2 = Math.sin(u * pleats * Math.PI * 4 + 0.65) * (foldDepth * 0.22 * downT);
      let z = wave1 + wave2 + Math.sin(downT * Math.PI) * 0.032;
      if (pinch > 0) {
        const waist = Math.exp(-Math.pow((downT - tieBackY) / 0.15, 2));
        x *= (1.0 - waist * pinch);
        const flare = Math.max(0, (downT - tieBackY) / Math.max(0.1, 1 - tieBackY));
        x *= 1.0 + flare * 0.18;
        z += waist * 0.06;
      }
      // anchorEdge !== 0 时将局部坐标系原点对齐至窗帘外沿挂点（便于 scale.x 真实开合）
      const finalX = anchorEdge !== 0 ? (x - side * w * 0.5) : x;
      const finalY = anchorEdge !== 0 ? (y - h * 0.5) : y;
      pos.setXYZ(i, finalX, finalY, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 真实立体风铃草花冠（LatheGeometry 钟形翻边花瓣）+ 尖叶叶片（消灭圆锥/八面体假花！）
  const bellCorollaGeo = makeLatheGeo([
    [0.004, 0.055], [0.016, 0.048], [0.028, 0.032], [0.036, 0.014], [0.052, 0.0], [0.046, -0.005], [0.028, 0.016],
  ], 12);
  const lanceLeafShape = new THREE.Shape();
  lanceLeafShape.moveTo(0, 0);
  lanceLeafShape.quadraticCurveTo(0.04, 0.075, 0.022, 0.17);
  lanceLeafShape.quadraticCurveTo(0, 0.23, -0.022, 0.17);
  lanceLeafShape.quadraticCurveTo(-0.04, 0.075, 0, 0);
  const lanceLeafGeo = tracker.geo(new THREE.ShapeGeometry(lanceLeafShape, 6));

  // 统一雪瓷 · 冰晶 · 皇室深蓝 · 香槟银金 PBR 材质谱（全面挂载安全 normalMap + roughnessMap）
  const matPorcelain = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef4fc, roughness: 0.58, metalness: 0.06,
  })), null, 'plaster', { rx: 2, ry: 2, normalScale: 0.28 });
  const matIvoryWood = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f1ea, roughness: 0.66, metalness: 0.04,
  })), null, 'plaster', { rx: 2, ry: 2, normalScale: 0.34 });
  const matSilverTrim = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe6f5, roughness: 0.28, metalness: 0.88,
  })), null, 'iron', { normalScale: 0.24 });
  const matChampagne = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776, roughness: 0.32, metalness: 0.84,
  })), null, 'iron', { normalScale: 0.24 });
  const matRoyalVelvet = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e3a8a, roughness: 0.92, metalness: 0.05, side: THREE.DoubleSide,
  })), null, 'tapestry', { rx: 3, ry: 3, normalScale: 0.56 });
  const matIceVelvet = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b82c4, roughness: 0.88, metalness: 0.06, side: THREE.DoubleSide,
  })), null, 'tapestry', { rx: 3, ry: 3, normalScale: 0.52 });
  const matPaleSilk = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe, roughness: 0.68, metalness: 0.08, side: THREE.DoubleSide,
  })), null, 'tapestry', { rx: 2, ry: 2, normalScale: 0.36 });
  const matSheerLace = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fbff, roughness: 0.65, metalness: 0.02,
    transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false,
  }));
  const matDarkOak = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3324, roughness: 0.78, metalness: 0.06,
  })), null, 'walnut', { rx: 2, ry: 2, normalScale: 0.52 });
  const matGlassClear = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe, roughness: 0.08, metalness: 0.05,
    clearcoat: 1.0, transparent: true, opacity: 0.46,
  }));

  // ===========================================================================
  // 阶段 1：精制（Craft）—— 完整封闭建筑外壳、雕花线脚、穹顶、三处出口门扉
  // ===========================================================================
  const ROOM_W = 30.8;
  const ROOM_HALF_W = ROOM_W * 0.5; // ±15.4
  const BACK_Z = -5.2;
  const FRONT_Z = 9.6;
  const ROOM_D = FRONT_Z - BACK_Z; // 14.8
  const CENTER_Z = (BACK_Z + FRONT_Z) * 0.5; // +2.2
  const WALL_H = 7.0;

  // 1.1 抛光暖橡木拼花地板 + 雪瓷大理石镶边带 + 华丽冰蓝鎏金地毯（挂载木纹/大理石/织物 PBR 法线与粗糙度）
  const floorWoodMap = cloneTex(worldTex.woodPlanks('warm').map, 8.5, 4.5);
  const floorMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: floorWoodMap,
    color: 0xf0dfca,
    roughness: 0.56,
    metalness: 0.08,
  })), floorWoodMap, 'walnut', { rx: 8.5, ry: 4.5, normalScale: 0.58 });
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ROOM_W + 0.8, ROOM_D + 0.8)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, CENTER_Z);
  floor.receiveShadow = true;
  group.add(floor);

  // 雪瓷大理石边缘镶嵌框（克隆 texLib.marble + 安全大理石法线）
  const marbleMap = cloneTex(texLib.marble.map, 7, 1);
  const marbleRough = cloneTex(texLib.marble.roughnessMap, 7, 1);
  const matMarbleTrim = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: marbleMap,
    roughnessMap: marbleRough,
    color: 0xeef5ff,
    roughness: 0.42,
    metalness: 0.08,
  })), marbleMap, 'marble', { rx: 7, ry: 1, normalScale: 0.36, useRoughness: false });
  const borderBack = box(ROOM_W, 0.03, 1.45, matMarbleTrim, group, 0, 0.012, BACK_Z + 0.72);
  borderBack.receiveShadow = true;
  const borderLeft = box(1.35, 0.03, ROOM_D, matMarbleTrim, group, -ROOM_HALF_W + 0.68, 0.012, CENTER_Z);
  const borderRight = box(1.35, 0.03, ROOM_D, matMarbleTrim, group, ROOM_HALF_W - 0.68, 0.012, CENTER_Z);
  borderLeft.receiveShadow = true;
  borderRight.receiveShadow = true;

  // 中央华丽冰蓝鎏金地毯 + 香槟金流苏边
  const carpetTex = cloneTex(worldTex.royalCarpet('#1e3a5f', '#a5d8ff'), 1, 1);
  const carpetMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetTex,
    roughness: 0.94,
    metalness: 0.04,
  })), carpetTex, 'tapestry', { rx: 5, ry: 2.5, normalScale: 0.52 });
  const mainCarpet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(16.4, 5.8)), carpetMat);
  mainCarpet.rotation.x = -Math.PI * 0.5;
  mainCarpet.position.set(0, 0.024, 0.15);
  mainCarpet.receiveShadow = true;
  group.add(mainCarpet);

  // 地毯左右银金流苏
  [-8.26, 8.26].forEach((fx) => {
    for (let i = 0; i < 24; i++) {
      const fz = -2.65 + (i / 23) * 5.6;
      box(0.18, 0.014, 0.07, i % 2 === 0 ? matChampagne : matSilverTrim, group, fx, 0.025, fz);
    }
  });

  // 1.2 四壁：下层凡尔赛立体护墙板（三阶踢脚线 + 真3D倒角凹框 + 立体腰线轨）+ 上层锦缎壁纸与凡尔赛高框护墙线脚 + 多层齿饰顶角冠线
  const wallPaperBack = cloneTex(worldTex.damaskWallpaper('#e5effb', '#b8d0ee'), 10, 2.2);
  const wallPaperSide = cloneTex(worldTex.damaskWallpaper('#e5effb', '#b8d0ee'), 5, 2.2);
  const matBackWall = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: wallPaperBack, roughness: 0.82, metalness: 0.04,
  })), wallPaperBack, 'tapestry', { rx: 10, ry: 2.2, normalScale: 0.36 });
  const matSideWall = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: wallPaperSide, roughness: 0.82, metalness: 0.04,
  })), wallPaperSide, 'tapestry', { rx: 5, ry: 2.2, normalScale: 0.36 });

  // 后墙：为了给左右两扇观景拱窗（x = -3.8 与 x = +8.8）真实留出洞口让透视箱完全可见，分 5 段实墙精准拼接！
  const backWallSegments = [
    [-10.275, 4.25, 10.25, 5.5, true],   // 左段（-15.4 至 -5.15）
    [-3.8, 6.425, 2.7, 1.15, true],      // 左窗上方过梁
    [2.35, 4.25, 9.6, 5.5, true],        // 中央宽段（-2.45 至 +7.15，承托中央霜花镜与书桌）
    [8.8, 6.475, 3.3, 1.05, true],       // 右飘窗上方过梁
    [12.925, 4.25, 4.95, 5.5, true],     // 右端（+10.45 至 +15.4）
  ];
  backWallSegments.forEach(([sx, sy, sw, sh]) => {
    const m = box(sw, sh, 0.32, matBackWall, group, sx, sy, BACK_Z - 0.16);
    m.receiveShadow = true;
  });

  // 后墙下层象牙白护墙板（连续横贯，但在右飘窗处略低为软榻背板高度 1.18m）
  box(22.55, 1.5, 0.38, matIvoryWood, group, -4.125, 0.75, BACK_Z - 0.14);
  box(3.3, 1.18, 0.38, matIvoryWood, group, 8.8, 0.59, BACK_Z - 0.14);
  box(4.95, 1.5, 0.38, matIvoryWood, group, 12.925, 0.75, BACK_Z - 0.14);
  // 三阶精雕踢脚线与双阶描金腰线轨
  box(ROOM_W, 0.16, 0.18, matPorcelain, group, 0, 0.08, BACK_Z + 0.07);
  box(ROOM_W, 0.07, 0.14, matIvoryWood, group, 0, 0.195, BACK_Z + 0.055);
  box(ROOM_W, 0.024, 0.155, matSilverTrim, group, 0, 0.24, BACK_Z + 0.06);
  box(22.55, 0.055, 0.14, matIvoryWood, group, -4.125, 1.45, BACK_Z + 0.055);
  box(22.55, 0.105, 0.21, matPorcelain, group, -4.125, 1.54, BACK_Z + 0.085);
  box(22.55, 0.032, 0.225, matChampagne, group, -4.125, 1.495, BACK_Z + 0.09);
  box(4.95, 0.055, 0.14, matIvoryWood, group, 12.925, 1.45, BACK_Z + 0.055);
  box(4.95, 0.105, 0.21, matPorcelain, group, 12.925, 1.54, BACK_Z + 0.085);
  box(4.95, 0.032, 0.225, matChampagne, group, 12.925, 1.495, BACK_Z + 0.09);

  // 真 3D 倒角镂空护墙板凹框 + 银金细内框 + 四角浮雕花扣
  const wainFrameGeo = makeBeveledFrameGeo(1.48, 0.92, 0.085, 0.036, 0.014);
  const wainInnerGeo = makeBeveledFrameGeo(1.26, 0.72, 0.026, 0.018, 0.006);
  const rosetteBossGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.022, 8));
  rosetteBossGeo.rotateX(Math.PI * 0.5);
  for (let wx = -14.2; wx <= 14.2; wx += 1.95) {
    if (wx > 6.8 && wx < 10.8) continue; // 飘窗软榻区跳过
    const wf = new THREE.Mesh(wainFrameGeo, matPorcelain);
    wf.position.set(wx, 0.84, BACK_Z + 0.05);
    const wi = new THREE.Mesh(wainInnerGeo, matSilverTrim);
    wi.position.set(wx, 0.84, BACK_Z + 0.065);
    group.add(wf, wi);
  }

  // 上墙凡尔赛立体护墙凹框（Boiserie 镶板凸线 + 镀金/白银内线 + 顶冠徽饰，精准避开双窗与中央镜）
  function addUpperBoiserie(x, z, w, h, cy, rotY = 0) {
    if (w < 0.7 || h < 0.8) return;
    const bg = new THREE.Group();
    const outer = new THREE.Mesh(makeBeveledFrameGeo(w, h, 0.105, 0.042, 0.016), matPorcelain);
    const inner = new THREE.Mesh(makeBeveledFrameGeo(Math.max(0.3, w - 0.26), Math.max(0.32, h - 0.26), 0.03, 0.022, 0.007), matChampagne);
    inner.position.z = 0.016;
    const crest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.08, 0)), matSilverTrim);
    crest.scale.set(1.45, 0.72, 0.34);
    crest.position.set(0, h * 0.5 - 0.04, 0.062);
    bg.add(outer, inner, crest);
    bg.position.set(x, cy, z);
    bg.rotation.y = rotY;
    group.add(bg);
  }
  addUpperBoiserie(-11.8, BACK_Z + 0.01, 2.8, 4.15, 4.05, 0);
  addUpperBoiserie(-7.65, BACK_Z + 0.01, 3.1, 4.15, 4.05, 0);
  addUpperBoiserie(4.45, BACK_Z + 0.01, 3.65, 4.15, 4.05, 0);
  addUpperBoiserie(12.25, BACK_Z + 0.01, 2.15, 4.15, 4.05, 0);

  // 西侧与东侧端墙（带三阶踢脚线 + 真3D护墙凹框 + 上墙护墙框 + 多层齿饰檐口冠线）
  const dentilBlockGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.105, 0.12));
  [-1, 1].forEach((side) => {
    const wx = side * ROOM_HALF_W;
    const inSign = -side;
    const rotY = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    const upper = box(0.32, WALL_H - 1.5, ROOM_D, matSideWall, group, wx + side * 0.16, 1.5 + (WALL_H - 1.5) * 0.5, CENTER_Z);
    upper.receiveShadow = true;
    box(0.36, 1.5, ROOM_D, matIvoryWood, group, wx + side * 0.14, 0.75, CENTER_Z);
    // 三阶踢脚线 + 立体腰线轨
    box(0.18, 0.16, ROOM_D, matPorcelain, group, wx + inSign * 0.07, 0.08, CENTER_Z);
    box(0.14, 0.07, ROOM_D, matIvoryWood, group, wx + inSign * 0.055, 0.195, CENTER_Z);
    box(0.20, 0.105, ROOM_D, matPorcelain, group, wx + inSign * 0.08, 1.54, CENTER_Z);
    box(0.22, 0.032, ROOM_D, matChampagne, group, wx + inSign * 0.09, 1.495, CENTER_Z);
    // 多层顶角檐口冠线 + 齿饰块列
    box(0.38, 0.22, ROOM_D, matPorcelain, group, wx + inSign * 0.16, WALL_H - 0.08, CENTER_Z);
    box(0.12, 0.06, ROOM_D, matChampagne, group, wx + inSign * 0.34, WALL_H - 0.20, CENTER_Z);
    box(0.24, 0.12, ROOM_D, matIvoryWood, group, wx + inSign * 0.11, WALL_H - 0.30, CENTER_Z);
    for (let dz = BACK_Z + 0.4; dz < FRONT_Z - 0.3; dz += 0.38) {
      const db = new THREE.Mesh(dentilBlockGeo, matPorcelain);
      db.rotation.y = rotY;
      db.position.set(wx + inSign * 0.22, WALL_H - 0.28, dz);
      group.add(db);
    }
    // 侧墙护墙板凹框与上墙 Boiserie（精准避开门洞 z ∈ [-1.5, 2.3]）
    for (const segZ of [-3.35, 4.0, 7.2]) {
      const wf = new THREE.Mesh(wainFrameGeo, matPorcelain);
      wf.rotation.y = rotY;
      wf.position.set(wx + inSign * 0.045, 0.84, segZ);
      const wi = new THREE.Mesh(wainInnerGeo, matSilverTrim);
      wi.rotation.y = rotY;
      wi.position.set(wx + inSign * 0.06, 0.84, segZ);
      group.add(wf, wi);
      addUpperBoiserie(wx + inSign * 0.02, segZ, 2.35, 4.15, 4.05, rotY);
    }
  });

  // 后墙多层古典齿饰顶角冠线与香槟金/白银双饰条
  box(ROOM_W + 0.4, 0.24, 0.44, matPorcelain, group, 0, WALL_H - 0.08, BACK_Z + 0.18);
  box(ROOM_W + 0.2, 0.06, 0.46, matChampagne, group, 0, WALL_H - 0.21, BACK_Z + 0.20);
  box(ROOM_W + 0.2, 0.14, 0.28, matIvoryWood, group, 0, WALL_H - 0.31, BACK_Z + 0.12);
  box(ROOM_W + 0.2, 0.045, 0.12, matSilverTrim, group, 0, WALL_H + 0.05, BACK_Z + 0.36);
  for (let dx = -14.9; dx <= 14.9; dx += 0.36) {
    const db = new THREE.Mesh(dentilBlockGeo, matPorcelain);
    db.position.set(dx, WALL_H - 0.29, BACK_Z + 0.22);
    group.add(db);
  }

  // 1.3 凡尔赛凹槽雪瓷雕花壁柱（划分各功能区间：三阶柱础 + 四道竖向棱槽 + 颈环 + 科林斯涡卷柱头）
  const pilasterXs = [-13.8, -9.8, -5.5, -2.05, 2.05, 6.85, 10.75, 13.8];
  const pilFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 5.55, 8));
  const pilVoluteGeo = tracker.geo(new THREE.TorusGeometry(0.082, 0.028, 8, 14));
  pilasterXs.forEach((px) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0, BACK_Z + 0.12);
    box(0.62, 0.32, 0.38, matPorcelain, pg, 0, 0.16, 0.02);
    box(0.54, 0.14, 0.34, matSilverTrim, pg, 0, 0.38, 0.02);
    box(0.46, 5.72, 0.24, matIvoryWood, pg, 0, 3.32, 0);
    // 4 道竖向古典棱槽浮雕筋
    [-0.14, -0.05, 0.05, 0.14].forEach((fx) => {
      const fl = new THREE.Mesh(pilFluteGeo, Math.abs(fx) > 0.1 ? matPorcelain : matSilverTrim);
      fl.position.set(fx, 3.32, 0.125);
      pg.add(fl);
    });
    // 颈环与科林斯式涡卷柱头
    box(0.52, 0.075, 0.3, matChampagne, pg, 0, 6.20, 0.02);
    box(0.60, 0.32, 0.36, matPorcelain, pg, 0, 6.38, 0.04);
    box(0.74, 0.14, 0.44, matChampagne, pg, 0, 6.59, 0.05);
    [-0.24, 0.24].forEach((vx) => {
      const vol = new THREE.Mesh(pilVoluteGeo, matChampagne);
      vol.position.set(vx, 6.45, 0.21);
      pg.add(vol);
    });
    group.add(pg);
  });

  // 弧顶藻井天花板（绕 X 轴转 -90° 使圆弧向上拱起，柔和覆盖 BACK_Z 到 FRONT_Z，叠加纵向与横向拱肋藻井格）
  const ceilMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe9f1fb, roughness: 0.74, metalness: 0.04, side: THREE.BackSide,
  })), null, 'plaster', { rx: 6, ry: 3, normalScale: 0.34 });
  const VAULT_R = 16.2;
  const VAULT_Z_SCALE = 0.13;
  const VAULT_BASE_Y = WALL_H - 0.52;
  const arcY = (x) => VAULT_BASE_Y + VAULT_R * VAULT_Z_SCALE * Math.sqrt(Math.max(0.0, 1.0 - (x / VAULT_R) * (x / VAULT_R)));
  const vaultGeo = tracker.geo(new THREE.CylinderGeometry(VAULT_R, VAULT_R, ROOM_D + 0.8, 36, 1, true, -Math.PI * 0.42, Math.PI * 0.84));
  const vaultMesh = new THREE.Mesh(vaultGeo, ceilMat);
  vaultMesh.rotation.x = -Math.PI * 0.5;
  vaultMesh.scale.set(1.0, 1.0, VAULT_Z_SCALE);
  vaultMesh.position.set(0, VAULT_BASE_Y, CENTER_Z);
  group.add(vaultMesh);
  // 保险平顶防漏光封板
  const roofCap = box(ROOM_W + 2, 0.24, ROOM_D + 2, matPorcelain, group, 0, WALL_H + 1.85, CENTER_Z);
  roofCap.visible = true;

  // 纵向阶梯雪瓷拱肋（严格贴合弧顶曲线高度，与壁柱一一呼应）
  [-9.8, -5.5, -2.05, 2.05, 6.85, 10.75].forEach((rx) => {
    const ry = arcY(rx) - 0.1;
    box(0.46, 0.14, ROOM_D, matIvoryWood, group, rx, ry + 0.04, CENTER_Z);
    box(0.32, 0.22, ROOM_D, matPorcelain, group, rx, ry - 0.02, CENTER_Z);
    box(0.11, 0.06, ROOM_D, matChampagne, group, rx, ry - 0.15, CENTER_Z);
  });

  // 横向贴合穹顶弧度的石膏雕花跨肋与藻井花盘
  const archRibPts = [];
  for (let i = 0; i <= 24; i++) {
    const tx = -13.8 + (i / 24) * 27.6;
    archRibPts.push(new THREE.Vector3(tx, arcY(tx) - 0.08, 0));
  }
  const crossRibCurve = new THREE.CatmullRomCurve3(archRibPts);
  const crossRibGeo = tracker.geo(new THREE.TubeGeometry(crossRibCurve, 36, 0.11, 8, false));
  const crossGoldCurve = new THREE.CatmullRomCurve3(archRibPts.map((p) => new THREE.Vector3(p.x, p.y - 0.09, 0)));
  const crossGoldGeo = tracker.geo(new THREE.TubeGeometry(crossGoldCurve, 36, 0.032, 6, false));
  [-2.8, 1.8, 6.2].forEach((cz) => {
    const cr = new THREE.Mesh(crossRibGeo, matPorcelain);
    cr.position.z = cz;
    const cg = new THREE.Mesh(crossGoldGeo, matChampagne);
    cg.position.z = cz;
    group.add(cr, cg);
  });

  // 顶部中央巴洛克多阶石膏雕花藻井花冠（贴合弧顶顶点）+ 主银水晶吊灯 + 两盏辅水晶垂灯
  const apexY = arcY(0);
  const ceilRoseGroup = new THREE.Group();
  ceilRoseGroup.position.set(0, apexY - 0.04, -0.4);
  const ceilRoseBody = new THREE.Mesh(makeLatheGeo([
    [1.68, 0.04], [1.56, -0.02], [1.26, -0.08], [0.92, -0.11], [0.48, -0.15], [0.16, -0.18], [0.02, -0.18],
  ], 32), matPorcelain);
  const ceilRoseOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.46, 0.055, 10, 32)), matChampagne);
  ceilRoseOuter.rotation.x = Math.PI * 0.5;
  ceilRoseOuter.position.y = -0.04;
  const ceilRoseInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.88, 0.038, 8, 28)), matSilverTrim);
  ceilRoseInner.rotation.x = Math.PI * 0.5;
  ceilRoseInner.position.y = -0.11;
  ceilRoseGroup.add(ceilRoseBody, ceilRoseOuter, ceilRoseInner);
  const roseLeafGeo = tracker.geo(new THREE.ConeGeometry(0.15, 0.48, 5));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const lf = new THREE.Mesh(roseLeafGeo, i % 2 === 0 ? matSilverTrim : matChampagne);
    lf.scale.set(1.0, 1.0, 0.28);
    lf.position.set(Math.cos(a) * 1.14, -0.08, Math.sin(a) * 1.14);
    lf.rotation.order = 'YXZ';
    lf.rotation.y = -a + Math.PI * 0.5;
    lf.rotation.x = Math.PI * 0.5;
    ceilRoseGroup.add(lf);
  }
  group.add(ceilRoseGroup);

  const mainChandelier = H.createChandelier(tracker, { radius: 1.55, candles: 10, withLight: true });
  mainChandelier.group.position.set(0, 5.45, -0.4);
  // 升级为希尔维亚专属「银水晶冰钻吊灯」：叠加冰晶垂坠与银星内环
  const crystalDropMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f3ff, emissive: 0x38bdf8, emissiveIntensity: 0.35,
    roughness: 0.06, metalness: 0.12, clearcoat: 1.0, transparent: true, opacity: 0.88,
  }));
  const innerStarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.95, 0.04, 10, 24)), matSilverTrim);
  innerStarRing.rotation.x = Math.PI * 0.5;
  innerStarRing.position.y = -0.32;
  mainChandelier.group.add(innerStarRing);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const drop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), crystalDropMat);
    drop.scale.set(0.65, 1.65, 0.65);
    drop.position.set(Math.cos(a) * 1.48, -0.26 - (i % 2) * 0.14, Math.sin(a) * 1.48);
    mainChandelier.group.add(drop);
  }
  const bottomFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), crystalDropMat);
  bottomFinial.scale.set(0.8, 1.5, 0.8);
  bottomFinial.position.y = -0.78;
  mainChandelier.group.add(bottomFinial);
  group.add(mainChandelier.group);

  // 左右对称小型银晶垂灯（增强卧室纵深和侧翼暖银层次）
  const sideChandeliers = [-8.2, 8.2].map((cx) => {
    const ch = H.createChandelier(tracker, { radius: 0.72, candles: 4, withLight: false });
    ch.group.position.set(cx, 5.95, -0.6);
    const subDrop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.14, 0)), crystalDropMat);
    subDrop.scale.set(0.75, 1.45, 0.75);
    subDrop.position.y = -0.36;
    ch.group.add(subDrop);
    group.add(ch.group);
    return ch;
  });

  // ---------------------------------------------------------------------------
  // 1.4 出口门牌贴图生成器 + 西侧「起居室」暖光拱门 + 东侧「公爵府长廊」雪瓷银纹门
  // ---------------------------------------------------------------------------
  function createDoorPlaqueTex(titleText, subText, accentHex = '#fde68a') {
    return makeCanvasTex(384, 112, (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#172554');
      grad.addColorStop(0.5, '#1e3a8a');
      grad.addColorStop(1, '#172554');
      c.fillStyle = grad;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = accentHex;
      c.lineWidth = 6;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.strokeStyle = 'rgba(255,255,255,0.45)';
      c.lineWidth = 2;
      c.strokeRect(16, 16, w - 32, h - 32);
      c.fillStyle = '#f8fafc';
      c.font = 'bold 34px "Microsoft YaHei", Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(titleText, w * 0.5, h * 0.42);
      c.fillStyle = accentHex;
      c.font = 'italic 19px Georgia, serif';
      c.fillText(subText, w * 0.5, h * 0.76);
    });
  }

  // [出口 1] 西侧暖光雕花拱门（通往 parlor 三姐妹起居室，x = -12.8, z = 0.4）
  const westDoorGroup = new THREE.Group();
  westDoorGroup.position.set(-ROOM_HALF_W + 0.08, 0, 0.4);
  westDoorGroup.rotation.y = Math.PI * 0.5;
  group.add(westDoorGroup);

  // 门框石柱与圆拱门眉
  box(0.38, 4.1, 0.44, matPorcelain, westDoorGroup, -1.32, 2.05, 0.12);
  box(0.38, 4.1, 0.44, matPorcelain, westDoorGroup, 1.32, 2.05, 0.12);
  const westArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.32, 0.22, 12, 26, Math.PI)), matPorcelain);
  westArch.position.set(0, 4.05, 0.14);
  westDoorGroup.add(westArch);
  const westArchTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.16, 0.06, 10, 26, Math.PI)), matChampagne);
  westArchTrim.position.set(0, 4.05, 0.26);
  westDoorGroup.add(westArchTrim);

  // 起居室门后溢出暖琥珀光背板（半掩雕花门露出温馨暖意）
  const parlorGlowMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffd699 }));
  const parlorBackdrop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.3, 4.9)), parlorGlowMat);
  parlorBackdrop.position.set(0, 2.45, -0.02);
  westDoorGroup.add(parlorBackdrop);

  // 双开雕花象牙木门（右扇微启 18° 透出暖光）
  const westLeafL = new THREE.Group();
  westLeafL.position.set(-1.12, 0, 0.08);
  box(1.1, 4.0, 0.12, matIvoryWood, westLeafL, 0.55, 2.0, 0);
  box(0.76, 1.55, 0.15, matPorcelain, westLeafL, 0.55, 2.95, 0.02);
  box(0.76, 1.25, 0.15, matPorcelain, westLeafL, 0.55, 1.05, 0.02);
  cyl(0.06, 0.06, 0.08, 10, matChampagne, westLeafL, 0.96, 1.85, 0.1);
  westDoorGroup.add(westLeafL);

  const westLeafR = new THREE.Group();
  westLeafR.position.set(1.12, 0, 0.08);
  westLeafR.rotation.y = 0.28; // 微敞迎接
  box(1.1, 4.0, 0.12, matIvoryWood, westLeafR, -0.55, 2.0, 0);
  box(0.76, 1.55, 0.15, matPorcelain, westLeafR, -0.55, 2.95, 0.02);
  box(0.76, 1.25, 0.15, matPorcelain, westLeafR, -0.55, 1.05, 0.02);
  cyl(0.06, 0.06, 0.08, 10, matChampagne, westLeafR, -0.96, 1.85, 0.1);
  westDoorGroup.add(westLeafR);

  // 西门门牌与迎宾小地垫 + 暖光溢出灯
  const parlorPlaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createDoorPlaqueTex('三姐妹起居室', 'Sisters Parlor', '#fde68a'),
    roughness: 0.35, metalness: 0.25,
  }));
  box(1.75, 0.52, 0.08, parlorPlaqueMat, westDoorGroup, 0, 5.65, 0.22);
  box(2.3, 0.04, 1.15, matRoyalVelvet, westDoorGroup, 0, 0.02, 0.72);
  const westWarmLight = new THREE.PointLight(0xffcf87, 1.9, 10, 1.6);
  westWarmLight.position.set(0, 2.5, 1.1);
  westDoorGroup.add(westWarmLight);

  // [出口 2] 东侧雪瓷银纹贵族卧房门（通往 hallway 公爵府长廊，x = +12.8, z = 0.4）
  const eastDoorGroup = new THREE.Group();
  eastDoorGroup.position.set(ROOM_HALF_W - 0.08, 0, 0.4);
  eastDoorGroup.rotation.y = -Math.PI * 0.5;
  group.add(eastDoorGroup);

  box(0.4, 4.35, 0.44, matPorcelain, eastDoorGroup, -1.36, 2.175, 0.12);
  box(0.4, 4.35, 0.44, matPorcelain, eastDoorGroup, 1.36, 2.175, 0.12);
  box(3.32, 0.42, 0.52, matPorcelain, eastDoorGroup, 0, 4.42, 0.16);
  // 贵族三角山花门楣
  const eastPediment = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.9, 0.85, 4)), matPorcelain);
  eastPediment.rotation.y = Math.PI * 0.25;
  eastPediment.scale.set(1.25, 1, 0.22);
  eastPediment.position.set(0, 5.02, 0.18);
  eastDoorGroup.add(eastPediment);
  box(3.0, 0.08, 0.2, matSilverTrim, eastDoorGroup, 0, 4.22, 0.34);

  // 雪瓷冰蓝双开卧房大门 + 银雕菱纹装饰与白银门把
  [-0.58, 0.58].forEach((dx, idx) => {
    box(1.12, 4.2, 0.14, matPorcelain, eastDoorGroup, dx, 2.1, 0.08);
    box(0.76, 1.65, 0.17, matPaleSilk, eastDoorGroup, dx, 3.05, 0.09);
    box(0.76, 1.35, 0.17, matPaleSilk, eastDoorGroup, dx, 1.15, 0.09);
    // 门板中央银菱形浮雕
    const diamond = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.18, 0)), matSilverTrim);
    diamond.scale.set(0.9, 1.35, 0.22);
    diamond.position.set(dx, 3.05, 0.2);
    eastDoorGroup.add(diamond);
    // 银门拉手
    const handleX = idx === 0 ? -0.14 : 0.14;
    cyl(0.035, 0.035, 0.36, 8, matSilverTrim, eastDoorGroup, handleX, 1.92, 0.22);
  });

  const hallPlaqueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createDoorPlaqueTex('公爵府长廊', 'Vesteria Hallway', '#93c5fd'),
    roughness: 0.35, metalness: 0.3,
  }));
  box(1.85, 0.52, 0.08, hallPlaqueMat, eastDoorGroup, 0, 5.72, 0.22);
  box(2.3, 0.04, 1.15, matRoyalVelvet, eastDoorGroup, 0, 0.02, 0.72);

  // 门两侧巴洛克卷臂雅致壁灯（西侧暖金、东侧银蓝）
  const wallSconceFlames = [];
  const sconcePlateGeo = makeLatheGeo([
    [0.01, -0.17], [0.08, -0.13], [0.115, -0.02], [0.115, 0.05], [0.075, 0.14], [0.01, 0.18],
  ], 14);
  const sconceShadeGeo = makeLatheGeo([
    [0.036, 0.0], [0.048, 0.04], [0.085, 0.11], [0.115, 0.20], [0.122, 0.22],
  ], 14);
  const sconceArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.01, 0.02),
    new THREE.Vector3(0, -0.10, 0.12),
    new THREE.Vector3(0, -0.04, 0.22),
    new THREE.Vector3(0, 0.06, 0.24),
  ]);
  const sconceArmGeo = tracker.geo(new THREE.TubeGeometry(sconceArmCurve, 12, 0.016, 8, false));
  function addWallSconce(parent, x, y, z, glowHex) {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    const bp = new THREE.Mesh(sconcePlateGeo, matSilverTrim);
    bp.scale.set(1.0, 1.0, 0.26);
    const arm = new THREE.Mesh(sconceArmGeo, matSilverTrim);
    const bobeche = cyl(0.062, 0.038, 0.03, 12, matChampagne, sg, 0, 0.06, 0.24);
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffdf2, emissive: glowHex, emissiveIntensity: 1.9, roughness: 0.15, side: THREE.DoubleSide,
    }));
    const bulb = new THREE.Mesh(sconceShadeGeo, bulbMat);
    bulb.position.set(0, 0.07, 0.24);
    sg.add(bp, arm, bobeche, bulb);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(), color: glowHex, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.18, 0.26);
    halo.scale.set(1.15, 1.15, 1);
    sg.add(halo);
    parent.add(sg);
    wallSconceFlames.push({ bulbMat, haloMat, phase: x + y + z });
  }
  addWallSconce(westDoorGroup, -1.78, 3.05, 0.22, 0xffd082);
  addWallSconce(westDoorGroup, 1.78, 3.05, 0.22, 0xffd082);
  addWallSconce(eastDoorGroup, -1.82, 3.05, 0.22, 0x93c5fd);
  addWallSconce(eastDoorGroup, 1.82, 3.05, 0.22, 0x93c5fd);

  // ===========================================================================
  // 阶段 1 & 2：中央王牌核心 —— 银框落地霜花梳妆镜（x: 0.0, z: -4.4）
  // 兼具「ice_palace_mind」出口门户 + 创意亮点① GLSL 冰晶涟漪与北境雪花幻影
  // ===========================================================================
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(0, 0, -4.4);
  group.add(mirrorGroup);

  // 镜前雪瓷冰蓝半圆形阶台与符文圆垫
  const dais = cyl(2.25, 2.45, 0.12, 32, matMarbleTrim, mirrorGroup, 0, 0.06, 0.5);
  dais.receiveShadow = true;
  const mirrorRugMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: texLib.arcaneFloorDecal,
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.28,
    transparent: true,
    opacity: 0.72,
    roughness: 0.55,
    depthWrite: false,
  }));
  const mirrorRug = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.75, 36)), mirrorRugMat);
  mirrorRug.rotation.x = -Math.PI * 0.5;
  mirrorRug.position.set(0, 0.128, 0.65);
  mirrorGroup.add(mirrorRug);

  // 落地镜多阶巴洛克底座与精雕白银霜花镀金拱形镜框
  box(3.16, 0.22, 0.72, matMarbleTrim, mirrorGroup, 0, 0.23, 0.02);
  box(2.96, 0.18, 0.64, matPorcelain, mirrorGroup, 0, 0.40, 0);
  box(2.78, 0.08, 0.56, matSilverTrim, mirrorGroup, 0, 0.51, 0.04);
  // 左右精雕白银凹槽巴洛克立框柱 + 柱础柱头 + 冰蓝宝石镶嵌
  const mColFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 3.15, 8));
  [-1.26, 1.26].forEach((mx) => {
    const s = mx < 0 ? -1 : 1;
    box(0.32, 0.22, 0.34, matSilverTrim, mirrorGroup, mx, 0.62, 0.03);
    box(0.28, 3.25, 0.28, matSilverTrim, mirrorGroup, mx, 2.22, 0.02);
    [-0.07, 0.0, 0.07].forEach((fo) => {
      const fl = new THREE.Mesh(mColFluteGeo, matPorcelain);
      fl.position.set(mx + fo, 2.22, 0.165);
      mirrorGroup.add(fl);
    });
    box(0.10, 3.22, 0.34, matChampagne, mirrorGroup, mx * 0.91, 2.20, 0.04);
    box(0.36, 0.20, 0.36, matChampagne, mirrorGroup, mx, 3.84, 0.04);
    // 镜框外侧巴洛克卷草耳饰
    const sideScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.18, 0.042, 8, 16, Math.PI * 1.45)), matChampagne);
    sideScroll.position.set(mx + s * 0.22, 3.88, 0.06);
    sideScroll.rotation.z = s * 0.75;
    mirrorGroup.add(sideScroll);
    for (let gy = 0.95; gy <= 3.35; gy += 0.6) {
      const gem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), crystalDropMat);
      gem.position.set(mx, gy, 0.20);
      mirrorGroup.add(gem);
    }
  });
  // 多阶巴洛克尖拱银金镜框顶冠
  const mirrorArchBead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.38, 0.065, 10, 34, Math.PI)), matChampagne);
  mirrorArchBead.position.set(0, 3.82, 0.03);
  const mirrorArchOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.25, 0.17, 12, 34, Math.PI)), matSilverTrim);
  mirrorArchOuter.position.set(0, 3.82, 0.04);
  const mirrorArchInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.11, 0.058, 10, 32, Math.PI)), matChampagne);
  mirrorArchInner.position.set(0, 3.82, 0.11);
  mirrorGroup.add(mirrorArchBead, mirrorArchOuter, mirrorArchInner);
  // 顶部巴洛克雪花皇冠徽饰 + 对称卷涡 + 蓝钻拱心石
  const crownDiamond = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), crystalDropMat);
  crownDiamond.scale.set(0.85, 1.48, 0.55);
  crownDiamond.position.set(0, 5.34, 0.16);
  mirrorGroup.add(crownDiamond);
  for (const s of [-1, 1]) {
    const crVol = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.045, 8, 18, Math.PI * 1.4)), matChampagne);
    crVol.position.set(s * 0.34, 5.18, 0.12);
    crVol.rotation.z = s * 0.6;
    mirrorGroup.add(crVol);
  }
  for (let i = -2; i <= 2; i++) {
    const spike = cyl(0.015, 0.045, 0.38 - Math.abs(i) * 0.05, 6, matSilverTrim, mirrorGroup, i * 0.16, 5.24 - Math.abs(i) * 0.06, 0.08);
    spike.rotation.z = -i * 0.22;
  }

  // 镜面背板
  box(2.36, 3.55, 0.12, matRoyalVelvet, mirrorGroup, 0, 2.2, -0.1);

  // 自定义 GLSL ShaderMaterial：霜花冰纹边缘 + 流动北境极光 + 交互激发同心冰蓝魔纹涟漪！
  const mirrorShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: false,
    uniforms: {
      uTime: { value: 0 },
      uRippleTime: { value: -20.0 },
      uRippleBoost: { value: 0.0 },
      uDusk: { value: 0.5 },
      uNight: { value: 0.3 },
      uSun: { value: 0.3 },
      uLightning: { value: 0.0 },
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
      uniform float uRippleTime;
      uniform float uRippleBoost;
      uniform float uDusk;
      uniform float uNight;
      uniform float uSun;
      uniform float uLightning;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec2 uv = vUv;
        vec2 centered = (uv - vec2(0.5, 0.48)) * vec2(1.0, 1.68);
        float dist = length(centered);

        // 交互激发的多重同心冰蓝魔纹涟漪波动
        float dt = uTime - uRippleTime;
        float rippleWave = 0.0;
        float rippleRing = 0.0;
        if (dt > 0.0 && dt < 6.5) {
          float decay = exp(-dt * 0.42);
          for (int k = 0; k < 3; k++) {
            float rad = dt * 0.36 - float(k) * 0.16;
            if (rad > 0.0) {
              float dRing = abs(dist - rad);
              float ring = exp(-dRing * dRing * 140.0) * decay;
              rippleRing += ring * (1.0 - float(k) * 0.22);
              rippleWave += sin((dist - rad) * 38.0) * exp(-dRing * 9.0) * decay * 0.015;
            }
          }
        }

        vec2 wUv = uv + normalize(centered + vec2(0.0001)) * rippleWave;

        // 镜面底色：北境寒玉反射质感，随昼夜柔化变幻
        vec3 baseTop = mix(vec3(0.14, 0.26, 0.48), vec3(0.06, 0.12, 0.28), uNight);
        vec3 baseBot = mix(vec3(0.42, 0.64, 0.86), vec3(0.16, 0.30, 0.56), uNight);
        baseTop = mix(baseTop, vec3(0.28, 0.22, 0.42), uDusk * 0.42);
        baseBot = mix(baseBot, vec3(0.68, 0.52, 0.58), uDusk * 0.36);
        vec3 col = mix(baseBot, baseTop, smoothstep(0.05, 0.95, wUv.y));

        // 流动北境极光丝带
        float auroraCoord = wUv.x * 4.5 + sin(wUv.y * 5.2 - uTime * 0.55) * 0.75;
        float ribbon1 = exp(-pow(sin(auroraCoord + uTime * 0.32), 2.0) * 6.5) * smoothstep(0.22, 0.78, wUv.y);
        float ribbon2 = exp(-pow(cos(auroraCoord * 1.4 - uTime * 0.26), 2.0) * 8.0) * smoothstep(0.32, 0.88, wUv.y);
        vec3 auroraCol = mix(vec3(0.22, 0.82, 0.98), vec3(0.66, 0.58, 0.98), 0.5 + 0.5 * sin(uTime * 0.4 + wUv.x * 3.0));
        float auroraInt = 0.24 + uNight * 0.42 + uRippleBoost * 0.55;
        col += auroraCol * (ribbon1 * 0.75 + ribbon2 * 0.48) * auroraInt;

        // 镜面玻璃斜向高光扫影
        float gloss = exp(-pow((wUv.x * 0.95 - wUv.y * 0.62 + 0.12 + sin(uTime * 0.25) * 0.04) * 5.5, 2.0));
        col += vec3(0.86, 0.95, 1.0) * gloss * (0.18 + uSun * 0.14);

        // 镜缘霜花冰晶生长纹（沿矩形左右底边 + 上方圆拱弧缘一体化生长）
        float edgeX = min(uv.x, 1.0 - uv.x);
        float edgeBot = uv.y;
        float archDist = 0.5 - length(vec2(uv.x - 0.5, max(0.0, uv.y - 0.749) * 1.992));
        float edgeMin = min(min(edgeX * 1.15, edgeBot * 1.45), max(0.0, archDist) * 1.25);
        float n1 = noise(uv * vec2(12.0, 20.0));
        float n2 = noise(uv * vec2(28.0, 44.0) + vec2(3.1, 1.7));
        float frostPattern = n1 * 0.65 + n2 * 0.35;
        float frostMask = smoothstep(0.22 + uRippleBoost * 0.08, 0.025, edgeMin + frostPattern * 0.13);
        col = mix(col, vec3(0.86, 0.95, 1.0), frostMask * 0.76);

        // 六角雪花极坐标微纹（交互时点亮浮现）
        float ang = atan(centered.y, centered.x);
        float hexSpoke = pow(max(0.0, cos(ang * 6.0 - uTime * 0.8)), 10.0);
        float hexRing = exp(-pow((dist - 0.34) * 14.0, 2.0)) + exp(-pow((dist - 0.56) * 18.0, 2.0));
        float snowflake = (hexSpoke * smoothstep(0.68, 0.05, dist) + hexRing * 0.7) * (0.14 + uRippleBoost * 0.86);
        col += vec3(0.62, 0.92, 1.0) * snowflake;

        // 涟漪强辉叠加 + 雷暴映光
        col += vec3(0.55, 0.92, 1.0) * rippleRing * 1.15;
        col += vec3(0.82, 0.92, 1.0) * uLightning * 0.65;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));

  // 整片无缝拱形镜面（ShapeGeometry + 归一化 UV，让 GLSL 极光与同心涟漪贯穿全镜零接缝！）
  const mirrorShape = new THREE.Shape();
  mirrorShape.moveTo(-1.12, 0.48);
  mirrorShape.lineTo(1.12, 0.48);
  mirrorShape.lineTo(1.12, 3.82);
  mirrorShape.absarc(0, 3.82, 1.12, 0, Math.PI, false);
  mirrorShape.lineTo(-1.12, 0.48);
  const mirrorGlassGeo = tracker.geo(new THREE.ShapeGeometry(mirrorShape, 32));
  const mgPos = mirrorGlassGeo.attributes.position;
  const mgUv = mirrorGlassGeo.attributes.uv;
  for (let i = 0; i < mgPos.count; i++) {
    mgUv.setXY(i, (mgPos.getX(i) + 1.12) / 2.24, (mgPos.getY(i) - 0.48) / (4.94 - 0.48));
  }
  mgUv.needsUpdate = true;
  const mirrorGlassMesh = new THREE.Mesh(mirrorGlassGeo, mirrorShaderMat);
  mirrorGlassMesh.position.z = 0.052;
  mirrorGroup.add(mirrorGlassMesh);

  // 镜框两侧镶嵌小型冰晶簇（H.createCrystalCluster）
  const mirrorCrystalL = H.createCrystalCluster(tracker, { scale: 0.68, color: 0x7dd3fc, emissive: 0x0284c7 });
  mirrorCrystalL.group.position.set(-1.58, 0.12, 0.18);
  mirrorCrystalL.group.rotation.y = 0.45;
  mirrorGroup.add(mirrorCrystalL.group);
  const mirrorCrystalR = H.createCrystalCluster(tracker, { scale: 0.64, color: 0xbae6fd, emissive: 0x0369a1 });
  mirrorCrystalR.group.position.set(1.58, 0.12, 0.18);
  mirrorCrystalR.group.rotation.y = -0.5;
  mirrorGroup.add(mirrorCrystalR.group);

  // 镜前凡尔赛精雕梳妆圆桌（车花弧腿 + 大理石台面 + 雕花金栏 + 车花水晶香水瓶、珠宝盒、银手镜）与丝绒车花矮凳
  const vanityTable = new THREE.Group();
  vanityTable.position.set(1.55, 0.12, 0.85);
  const vTop = new THREE.Mesh(makeLatheGeo([
    [0.01, 0.70], [0.43, 0.70], [0.48, 0.725], [0.47, 0.76], [0.01, 0.76],
  ], 24), matMarbleTrim);
  const vRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.475, 0.018, 8, 28)), matChampagne);
  vRim.rotation.x = Math.PI * 0.5;
  vRim.position.y = 0.755;
  const vPed = new THREE.Mesh(makeLatheGeo([
    [0.10, 0.14], [0.12, 0.24], [0.068, 0.36], [0.11, 0.48], [0.085, 0.58], [0.058, 0.65], [0.12, 0.71],
  ], 16), matSilverTrim);
  vanityTable.add(vTop, vRim, vPed);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const lc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.sin(a) * 0.08, 0.22, Math.cos(a) * 0.08),
      new THREE.Vector3(Math.sin(a) * 0.22, 0.16, Math.cos(a) * 0.22),
      new THREE.Vector3(Math.sin(a) * 0.31, 0.03, Math.cos(a) * 0.31),
    ]);
    vanityTable.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lc, 12, 0.032, 8, false)), matSilverTrim));
  }
  // 车花蓝水晶香水瓶、玫瑰金喷雾瓶、丝绒珍珠珠宝盒与白银椭圆形手镜
  const flaconMesh = new THREE.Mesh(makeLatheGeo([
    [0.052, 0.0], [0.078, 0.045], [0.082, 0.105], [0.042, 0.145], [0.026, 0.175], [0.036, 0.195],
  ], 14), crystalDropMat);
  flaconMesh.position.set(-0.16, 0.76, 0.08);
  const perfumeStopper = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), matSilverTrim);
  perfumeStopper.position.set(-0.16, 0.98, 0.08);
  const flaconSmall = new THREE.Mesh(makeLatheGeo([
    [0.036, 0.0], [0.054, 0.04], [0.048, 0.095], [0.02, 0.125], [0.026, 0.145],
  ], 12), matChampagne);
  flaconSmall.position.set(-0.02, 0.76, -0.14);
  box(0.24, 0.1, 0.18, matRoyalVelvet, vanityTable, 0.14, 0.81, -0.02);
  box(0.25, 0.025, 0.19, matChampagne, vanityTable, 0.14, 0.865, -0.02);
  // 白银手镜平放台面
  const handMirHead = new THREE.Mesh(makeOvalFrameGeo(0.08, 0.10, 0.018, 0.014, 0.004), matSilverTrim);
  handMirHead.rotation.x = -Math.PI * 0.5;
  handMirHead.position.set(0.04, 0.77, 0.22);
  const handMirHandle = cyl(0.012, 0.016, 0.14, 8, matChampagne, vanityTable, 0.04, 0.775, 0.34);
  handMirHandle.rotation.x = Math.PI * 0.5;
  vanityTable.add(flaconMesh, perfumeStopper, flaconSmall, handMirHead);

  // 梳妆台旁精致路易十六丝绒车花圆凳
  const vanityStool = new THREE.Group();
  vanityStool.position.set(2.38, 0.0, 1.05);
  const vsSeat = cyl(0.32, 0.31, 0.12, 20, matIceVelvet, vanityStool, 0, 0.46, 0);
  const vsTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.315, 0.016, 8, 22)), matChampagne);
  vsTrim.rotation.x = Math.PI * 0.5;
  vsTrim.position.y = 0.405;
  vanityStool.add(vsTrim);
  const vsLegGeo = makeLatheGeo([
    [0.018, 0.0], [0.026, 0.06], [0.02, 0.16], [0.032, 0.32], [0.038, 0.41],
  ], 10);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const vl = new THREE.Mesh(vsLegGeo, matPorcelain);
    vl.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
    vanityStool.add(vl);
  }
  mirrorGroup.add(vanityTable, vanityStool);

  // 镜侧霜纹交互银钮柱（与交互点 frost_mirror_ripple 视觉呼应）
  const frostKnobGroup = new THREE.Group();
  frostKnobGroup.position.set(-1.95, 0, 1.35);
  cyl(0.14, 0.22, 0.96, 12, matPorcelain, frostKnobGroup, 0, 0.48, 0);
  cyl(0.2, 0.2, 0.08, 12, matSilverTrim, frostKnobGroup, 0, 0.98, 0);
  const frostKnobGemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.9, roughness: 0.12, metalness: 0.25,
  }));
  const frostKnobGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.15, 0)), frostKnobGemMat);
  frostKnobGem.position.set(0, 1.18, 0);
  frostKnobGroup.add(frostKnobGem);
  mirrorGroup.add(frostKnobGroup);

  // [创意亮点① 3D 机关] 镜前悬浮展开的「北境六角雪花光阵 + 环绕霜晶粒子群」
  const snowSigilGroup = new THREE.Group();
  snowSigilGroup.position.set(0, 2.35, 0.68);
  mirrorGroup.add(snowSigilGroup);

  const sigilRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: texLib.arcaneFloorDecal,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sigilOuterRing = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.2, 3.2)), sigilRingMat);
  snowSigilGroup.add(sigilOuterRing);

  const sigilSpokeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowBranches = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const arm = new THREE.Group();
    arm.rotation.z = a;
    const stem = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 1.48, 0.02)), sigilSpokeMat);
    stem.position.y = 0.74;
    arm.add(stem);
    [0.52, 0.96].forEach((by) => {
      [-1, 1].forEach((s) => {
        const twig = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.42, 0.02)), sigilSpokeMat);
        twig.position.set(s * 0.14, by + 0.12, 0);
        twig.rotation.z = -s * 0.75;
        arm.add(twig);
      });
    });
    snowBranches.add(arm);
  }
  snowSigilGroup.add(snowBranches);

  // 霜花镜专属微光与爆发霜晶粒子（64 颗）
  const mirrorParticleCount = 64;
  const mpPositions = new Float32Array(mirrorParticleCount * 3);
  const mpSeeds = [];
  for (let i = 0; i < mirrorParticleCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 0.4 + Math.random() * 1.4;
    mpPositions[i * 3] = Math.cos(ang) * rad;
    mpPositions[i * 3 + 1] = 0.4 + Math.random() * 4.2;
    mpPositions[i * 3 + 2] = 0.25 + Math.random() * 1.4;
    mpSeeds.push({ ang, rad, y: mpPositions[i * 3 + 1], spd: 0.35 + Math.random() * 0.85, phase: Math.random() * Math.PI * 2 });
  }
  const mpGeo = tracker.geo(new THREE.BufferGeometry());
  mpGeo.setAttribute('position', new THREE.BufferAttribute(mpPositions, 3));
  const mpMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('crystal'),
    color: 0xbae6fd,
    size: 0.22,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const mirrorParticles = new THREE.Points(mpGeo, mpMat);
  mirrorGroup.add(mirrorParticles);

  const mirrorLight = new THREE.PointLight(0x7dd3fc, 1.5, 11, 1.6);
  mirrorLight.position.set(0, 2.5, 1.25);
  mirrorGroup.add(mirrorLight);

  // ===========================================================================
  // 阶段 1 & 2：左侧核心 —— 冰蓝丝绒帷幔四柱公主床（x: -7.4, z: -3.2）
  // ===========================================================================
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-7.4, 0, -3.2);
  group.add(bedGroup);

  // 床前圆形雪绒软踏垫
  const bedRug = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.55, 28)), matPaleSilk);
  bedRug.rotation.x = -Math.PI * 0.5;
  bedRug.position.set(0, 0.02, 1.65);
  bedRug.receiveShadow = true;
  bedGroup.add(bedRug);

  // 床架底座、车花雕脚、雪瓷床裙与巴洛克雕花高背软包床头板
  const bedFootGeo = makeLatheGeo([
    [0.055, 0.0], [0.115, 0.06], [0.128, 0.12], [0.088, 0.19], [0.105, 0.24],
  ], 14);
  [[-1.56, -1.16], [1.56, -1.16], [-1.56, 1.16], [1.56, 1.16]].forEach(([fx, fz]) => {
    const bf = new THREE.Mesh(bedFootGeo, matChampagne);
    bf.position.set(fx, 0, fz);
    bedGroup.add(bf);
  });
  box(3.38, 0.44, 2.56, matPorcelain, bedGroup, 0, 0.40, 0);
  box(3.48, 0.10, 2.68, matSilverTrim, bedGroup, 0, 0.20, 0);
  box(3.46, 0.045, 2.66, matChampagne, bedGroup, 0, 0.62, 0);
  // 巴洛克拱形雕花雪瓷床头板 + 皇室蓝拉扣丝绒软包 + 鎏金贝壳冠顶
  box(3.48, 2.15, 0.22, matPorcelain, bedGroup, 0, 1.48, -1.24);
  const headFrame = new THREE.Mesh(makeBeveledFrameGeo(3.26, 1.94, 0.13, 0.055, 0.022), matChampagne);
  headFrame.position.set(0, 1.48, -1.14);
  bedGroup.add(headFrame);
  box(2.96, 1.72, 0.24, matRoyalVelvet, bedGroup, 0, 1.46, -1.20);
  const headCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.48, 0.15, 10, 28, Math.PI)), matPorcelain);
  headCrown.scale.set(1.0, 0.44, 0.68);
  headCrown.position.set(0, 2.54, -1.22);
  const headCrownGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.36, 0.048, 8, 28, Math.PI)), matChampagne);
  headCrownGold.scale.set(1.0, 0.44, 0.68);
  headCrownGold.position.set(0, 2.54, -1.14);
  const headCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.19, 0)), matChampagne);
  headCrest.scale.set(1.45, 0.95, 0.42);
  headCrest.position.set(0, 3.24, -1.16);
  bedGroup.add(headCrown, headCrownGold, headCrest);
  // 床头菱格香槟金铆钉拉扣
  for (let kx = -1.05; kx <= 1.05; kx += 0.525) {
    for (let ky = 1.05; ky <= 1.95; ky += 0.45) {
      const btn = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 6, 6)), matChampagne);
      btn.position.set(kx, ky, -1.06);
      bedGroup.add(btn);
    }
  }

  // 厚实羽绒床垫 + 叠层冰蓝锦缎软被 + 白蕾丝翻折被边
  box(3.12, 0.34, 2.34, matIvoryWood, bedGroup, 0, 0.76, 0.02);
  box(3.18, 0.28, 1.62, matIceVelvet, bedGroup, 0, 0.94, 0.36);
  box(3.2, 0.12, 0.34, matPaleSilk, bedGroup, 0, 1.06, -0.34);
  // 被尾皇家深蓝织锦搭毯
  box(3.22, 0.08, 0.52, matRoyalVelvet, bedGroup, 0, 1.1, 0.92);
  box(3.22, 0.04, 0.06, matChampagne, bedGroup, 0, 1.14, 0.68);
  box(3.22, 0.04, 0.06, matChampagne, bedGroup, 0, 1.14, 1.16);

  // 三只蓬松丝绸抱枕 + 一只可爱小雪狐毛绒抱偶
  [[-0.92, 1.12, -0.78, 0.22, matPaleSilk], [0.0, 1.16, -0.82, 0.18, matPorcelain], [0.92, 1.12, -0.78, 0.22, matIceVelvet]].forEach(([px, py, pz, rx, pm]) => {
    const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.36, 0.48)), pm);
    pil.position.set(px, py, pz);
    pil.rotation.x = rx;
    bedGroup.add(pil);
  });
  const plushGroup = new THREE.Group();
  plushGroup.position.set(-0.78, 1.18, -0.22);
  plushGroup.rotation.y = 0.45;
  const plushBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.18, 10, 10)), matPorcelain);
  plushBody.scale.set(0.9, 1.05, 1.15);
  const plushHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 10, 10)), matPorcelain);
  plushHead.position.set(0, 0.22, 0.08);
  [-0.08, 0.08].forEach((ex) => {
    const ear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.045, 0.14, 6)), matPaleSilk);
    ear.position.set(ex, 0.36, 0.06);
    ear.rotation.z = -ex * 2.5;
    plushGroup.add(ear);
  });
  plushGroup.add(plushBody, plushHead);
  bedGroup.add(plushGroup);

  // 四根凡尔赛 LatheGeometry 车花巴洛克高床柱 + 华盖雕花冠顶 + 多褶波浪丝绒与薄纱床幔（绝非直圆柱！）
  const canopyCurtains = [];
  const bedPostLatheGeo = makeLatheGeo([
    [0.14, 0.0], [0.15, 0.14], [0.105, 0.28], [0.142, 0.56], [0.092, 0.88],
    [0.105, 1.12], [0.078, 1.48], [0.095, 1.98], [0.125, 2.12], [0.088, 2.26],
    [0.076, 3.42], [0.115, 3.68], [0.088, 3.88], [0.12, 4.12],
  ], 18);
  const bedFinialLatheGeo = makeLatheGeo([
    [0.085, 0.0], [0.125, 0.10], [0.11, 0.20], [0.055, 0.30], [0.082, 0.38], [0.008, 0.52],
  ], 14);
  const bedTasselGeo = makeLatheGeo([
    [0.015, 0.0], [0.048, 0.04], [0.032, 0.10], [0.022, 0.15], [0.046, 0.21], [0.058, 0.29], [0.008, 0.31],
  ], 12);
  const postCoords = [[-1.66, -1.24], [1.66, -1.24], [-1.66, 1.24], [1.66, 1.24]];
  postCoords.forEach(([px, pz], idx) => {
    const post = new THREE.Mesh(bedPostLatheGeo, matPorcelain);
    post.position.set(px, 0, pz);
    post.castShadow = true;
    const ringBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.142, 0.02, 8, 18)), matSilverTrim);
    ringBot.rotation.x = Math.PI * 0.5;
    ringBot.position.set(px, 0.56, pz);
    const ringMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.024, 8, 18)), matChampagne);
    ringMid.rotation.x = Math.PI * 0.5;
    ringMid.position.set(px, 2.12, pz);
    const finial = new THREE.Mesh(bedFinialLatheGeo, matSilverTrim);
    finial.position.set(px, 4.12, pz);
    bedGroup.add(post, ringBot, ringMid, finial);

    // 多褶波浪皇室深蓝丝绒角幔（顶点雕塑 5 道褶皱 + 束腰收拢）+ 多褶雪白轻纱帘
    const drape = new THREE.Group();
    drape.position.set(px * 0.94, 4.0, pz * 0.94);
    const sx = px < 0 ? -1 : 1;
    const sz = pz < 0 ? -1 : 1;
    const velvetPanelGeo = makePleatedCurtainGeo(0.96, 3.84, { pleats: 5, foldDepth: 0.11, side: sx, tieBackY: 0.52, pinch: 0.42 });
    const velvetMesh = new THREE.Mesh(velvetPanelGeo, idx < 2 ? matRoyalVelvet : matIceVelvet);
    velvetMesh.position.set(0, -1.92, 0);
    velvetMesh.rotation.y = Math.atan2(-sx * 0.55, -sz * 0.55) + Math.PI;
    drape.add(velvetMesh);

    const tieRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.032, 8, 18)), matChampagne);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.position.y = -2.0;
    const tas = new THREE.Mesh(bedTasselGeo, matChampagne);
    tas.position.set(-sx * 0.14, -2.32, -sz * 0.12);
    drape.add(tieRing, tas);

    const sheerGeo = makePleatedCurtainGeo(0.98, 3.68, { pleats: 5, foldDepth: 0.06, side: sx, pinch: 0.0 });
    const sheerVeil = new THREE.Mesh(sheerGeo, matSheerLace);
    sheerVeil.position.set(px < 0 ? 0.24 : -0.24, -1.85, pz < 0 ? 0.18 : -0.18);
    sheerVeil.rotation.y = (idx % 2 === 0 ? 0.35 : -0.35);
    drape.add(sheerVeil);
    bedGroup.add(drape);
    canopyCurtains.push({ drape, sheerVeil, phase: idx * 1.45 });
  });

  // 华盖多层巴洛克顶框、波浪垂褶帷幔檐与雕花冠顶饰徽
  box(3.64, 0.18, 2.78, matPorcelain, bedGroup, 0, 4.10, 0);
  box(3.74, 0.06, 2.88, matChampagne, bedGroup, 0, 4.21, 0);
  box(3.64, 0.36, 0.14, matRoyalVelvet, bedGroup, 0, 3.88, 1.32);
  box(3.64, 0.06, 0.16, matChampagne, bedGroup, 0, 3.7, 1.33);
  box(0.14, 0.36, 2.7, matRoyalVelvet, bedGroup, -1.75, 3.88, 0);
  box(0.14, 0.36, 2.7, matRoyalVelvet, bedGroup, 1.75, 3.88, 0);
  // 华盖前檐三弧波浪金线垂幔 + 正中巴洛克冠徽
  for (let vi = -1; vi <= 1; vi++) {
    const cSwag = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(vi * 1.15 - 0.56, 3.96, 1.38),
      new THREE.Vector3(vi * 1.15, 3.56, 1.46),
      new THREE.Vector3(vi * 1.15 + 0.56, 3.96, 1.38)
    );
    bedGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cSwag, 14, 0.055, 8, false)), matIceVelvet));
    const goldEdge = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cSwag, 14, 0.018, 6, false)), matChampagne);
    goldEdge.position.set(0, -0.055, 0.02);
    bedGroup.add(goldEdge);
  }
  const canopyCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), matChampagne);
  canopyCrest.scale.set(1.5, 0.9, 0.45);
  canopyCrest.position.set(0, 4.38, 1.38);
  bedGroup.add(canopyCrest);

  // 床头车花大理石小圆几（x: -5.3, z: -3.55）+ 车花暖光台灯 + 玻璃水杯
  const nightStand = new THREE.Group();
  nightStand.position.set(2.15, 0, -0.42);
  const nsTop = new THREE.Mesh(makeLatheGeo([
    [0.01, 0.74], [0.42, 0.74], [0.47, 0.77], [0.46, 0.81], [0.01, 0.81],
  ], 24), matMarbleTrim);
  const nsGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.465, 0.016, 8, 26)), matChampagne);
  nsGoldRim.rotation.x = Math.PI * 0.5;
  nsGoldRim.position.y = 0.785;
  cyl(0.42, 0.44, 0.015, 20, matSheerLace, nightStand, 0, 0.818, 0);
  const nsPed = new THREE.Mesh(makeLatheGeo([
    [0.28, 0.0], [0.26, 0.05], [0.16, 0.12], [0.085, 0.26], [0.135, 0.42], [0.11, 0.56], [0.072, 0.66], [0.14, 0.75],
  ], 18), matIvoryWood);
  nightStand.add(nsTop, nsGoldRim, nsPed);
  // 车花暖光床头台灯
  const nsLampBase = new THREE.Mesh(makeLatheGeo([
    [0.11, 0.0], [0.10, 0.035], [0.052, 0.08], [0.092, 0.15], [0.068, 0.22], [0.036, 0.27],
  ], 14), matSilverTrim);
  nsLampBase.position.set(-0.08, 0.81, -0.05);
  nightStand.add(nsLampBase);
  const bedLampShadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3d6, emissive: 0xffc978, emissiveIntensity: 1.45, roughness: 0.4, side: THREE.DoubleSide,
  }));
  const bedLampShade = cyl(0.14, 0.25, 0.26, 18, bedLampShadeMat, nightStand, -0.08, 1.18, -0.05);
  bedLampShade.material = bedLampShadeMat;
  const bedWarmLight = new THREE.PointLight(0xffcb80, 1.7, 8.5, 1.7);
  bedWarmLight.position.set(-0.08, 1.24, 0.18);
  nightStand.add(bedWarmLight);
  cyl(0.05, 0.042, 0.14, 10, matGlassClear, nightStand, 0.2, 0.89, 0.14);
  bedGroup.add(nightStand);

  // [交互对象 4] 枕边「爱丽丝夹着干燥风铃草的信笺」（世界坐标约 x: -6.4, z: -2.45）
  const letterPivot = new THREE.Group();
  letterPivot.position.set(1.0, 1.13, 0.52); // 相对 bedGroup -> 世界 (-6.4, 1.13, -2.68)
  bedGroup.add(letterPivot);

  const letterTex = makeCanvasTex(256, 192, (c, w, h) => {
    c.fillStyle = '#fdf8ef';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#93c5fd';
    c.lineWidth = 6;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.strokeStyle = '#64748b';
    c.lineWidth = 2;
    for (let ly = 42; ly < h - 34; ly += 22) {
      c.beginPath();
      c.moveTo(28, ly);
      c.lineTo(w - 34 - ((ly * 7) % 36), ly);
      c.stroke();
    }
    // 红色火漆印章
    c.fillStyle = '#be123c';
    c.beginPath();
    c.arc(w - 48, h - 42, 16, 0, Math.PI * 2);
    c.fill();
  });
  const letterMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: letterTex, emissive: 0x93c5fd, emissiveIntensity: 0.15, roughness: 0.6,
  }));
  const letterMesh = box(0.46, 0.02, 0.34, letterMat, letterPivot, 0, 0, 0);
  letterMesh.rotation.y = -0.32;

  // 夹在信笺上的真实雕塑干燥风铃草花枝（钟形翻边 Lathe 花冠 + 弧枝 + 尖叶）
  const bellflowerStemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4d7c59, roughness: 0.8, side: THREE.DoubleSide }));
  const bellflowerPetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x818cf8, emissive: 0x6366f1, emissiveIntensity: 0.35, roughness: 0.42, side: THREE.DoubleSide,
  }));
  const letterStemCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.12, 0.02, -0.03),
    new THREE.Vector3(0.04, 0.042, 0.01),
    new THREE.Vector3(0.18, 0.028, 0.06)
  );
  letterPivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(letterStemCurve, 10, 0.008, 6, false)), bellflowerStemMat));
  [-0.04, 0.05, 0.14].forEach((bx, bi) => {
    const bell = new THREE.Mesh(bellCorollaGeo, bellflowerPetalMat);
    bell.scale.setScalar(0.95);
    bell.position.set(bx, 0.055, 0.02 + (bi - 1) * 0.036);
    bell.rotation.set(0.35, bi * 0.6, 0.65);
    letterPivot.add(bell);
  });

  // 信笺淡紫蓝柔和光环与花瓣光粒（16 枚）
  const letterHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(), color: 0xa5b4fc, transparent: true, opacity: 0.18,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const letterHalo = new THREE.Sprite(letterHaloMat);
  letterHalo.position.set(0, 0.12, 0);
  letterHalo.scale.set(0.95, 0.95, 1);
  letterPivot.add(letterHalo);

  const petalBurstSprites = [];
  const petalBurstMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.leafSprite('petal'), color: 0xa5b4fc, transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(petalBurstMat);
    sp.scale.set(0.16, 0.16, 1);
    letterPivot.add(sp);
    petalBurstSprites.push({ sp, ang: (i / 14) * Math.PI * 2, rad: 0.22 + (i % 4) * 0.14, spd: 0.8 + (i % 3) * 0.35 });
  }

  // 床头墙上悬垂家族风铃雪花油画（多层巴洛克镀金倒角镂空雕框 + 衬边 + 四角玫瑰 + 顶冠徽饰 + 画框铜灯）
  const bedPortraitFrame = new THREE.Group();
  bedPortraitFrame.position.set(-7.4, 4.35, BACK_Z + 0.08);
  const bpOuter = new THREE.Mesh(makeBeveledFrameGeo(2.26, 1.72, 0.16, 0.072, 0.028), matChampagne);
  const bpLiner = new THREE.Mesh(makeBeveledFrameGeo(1.98, 1.44, 0.055, 0.036, 0.012), matIvoryWood);
  bpLiner.position.z = 0.022;
  const bpCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.13, 0)), matChampagne);
  bpCrest.scale.set(1.6, 0.85, 0.4);
  bpCrest.position.set(0, 0.94, 0.08);
  [[-1.02, -0.76], [1.02, -0.76], [-1.02, 0.76], [1.02, 0.76]].forEach(([rx, ry]) => {
    const r = new THREE.Mesh(rosetteBossGeo, matChampagne);
    r.scale.setScalar(1.85);
    r.position.set(rx, ry, 0.105);
    bedPortraitFrame.add(r);
  });
  // 画廊黄铜画灯
  const bpLampBar = cyl(0.022, 0.022, 0.78, 8, matChampagne, bedPortraitFrame, 0, 1.04, 0.26);
  bpLampBar.rotation.z = Math.PI * 0.5;
  bedPortraitFrame.add(bpOuter, bpLiner, bpCrest);
  const crestTex = makeCanvasTex(384, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#172554');
    g.addColorStop(0.55, '#1e3a8a');
    g.addColorStop(1, '#3b82f6');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // 远山与冰蓝月夜风铃花田
    c.fillStyle = '#0f172a';
    c.beginPath();
    c.moveTo(0, h); c.lineTo(90, 145); c.lineTo(185, 178); c.lineTo(290, 130); c.lineTo(w, 170); c.lineTo(w, h);
    c.closePath();
    c.fill();
    c.fillStyle = '#fef9c3';
    c.beginPath(); c.arc(w * 0.72, 66, 26, 0, Math.PI * 2); c.fill();
    // 六角银白冰霜星纹
    c.strokeStyle = 'rgba(224,242,254,0.8)';
    c.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      c.beginPath(); c.moveTo(w * 0.3, 86); c.lineTo(w * 0.3 + Math.cos(a) * 34, 86 + Math.sin(a) * 34); c.stroke();
    }
  });
  const crestMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ map: crestTex, roughness: 0.54 })), crestTex, 'tapestry', { normalScale: 0.18, useRoughness: false });
  const crestCanvas = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.92, 1.38)), crestMat);
  crestCanvas.position.z = 0.032;
  bedPortraitFrame.add(crestCanvas);
  group.add(bedPortraitFrame);

  // ===========================================================================
  // 阶段 1 & 2 & 4：右侧核心 —— 路易十六雕花雪瓷书桌与魔导研究角（x: 5.2, z: -3.2）
  // 创意亮点②：魔导台灯档位切换 + 悬浮旋转 3D 全息魔纹星图与星座连线 + 四维日记
  // ===========================================================================
  const deskGroup = new THREE.Group();
  deskGroup.position.set(5.2, 0, -3.2);
  group.add(deskGroup);

  // 雕花雪瓷书桌主体（模压桌檐、冰蓝皮革垫、倒角三抽屉拉环、四根车花锥形雕腿）
  box(2.88, 0.10, 1.34, matMarbleTrim, deskGroup, 0, 1.07, 0);
  box(2.96, 0.045, 1.40, matChampagne, deskGroup, 0, 1.005, 0);
  box(1.52, 0.02, 0.86, matRoyalVelvet, deskGroup, -0.05, 1.13, 0.04);
  box(2.64, 0.24, 1.14, matIvoryWood, deskGroup, 0, 0.88, 0);
  const deskDrawerFrameGeo = makeBeveledFrameGeo(0.76, 0.17, 0.028, 0.018, 0.006);
  [-0.86, 0, 0.86].forEach((dx) => {
    box(0.74, 0.16, 0.035, matPorcelain, deskGroup, dx, 0.88, 0.575);
    const df = new THREE.Mesh(deskDrawerFrameGeo, matChampagne);
    df.position.set(dx, 0.88, 0.582);
    const pull = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.009, 6, 12)), matChampagne);
    pull.position.set(dx, 0.87, 0.618);
    deskGroup.add(df, pull);
  });
  const deskLegLatheGeo = makeLatheGeo([
    [0.034, 0.0], [0.048, 0.06], [0.032, 0.12], [0.046, 0.36], [0.062, 0.64], [0.078, 0.76], [0.058, 0.82], [0.072, 0.86],
  ], 14);
  [[-1.24, -0.48], [1.24, -0.48], [-1.24, 0.48], [1.24, 0.48]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(deskLegLatheGeo, matPorcelain);
    leg.position.set(lx, 0.0, lz);
    const sabot = cyl(0.048, 0.036, 0.08, 12, matChampagne, deskGroup, lx, 0.04, lz);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.014, 6, 14)), matChampagne);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(lx, 0.76, lz);
    deskGroup.add(leg, sabot, collar);
  });

  // 路易十六椭圆形徽章靠背雪瓷丝绒书椅（车花细腿 + 镂空椭圆雕背）
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-0.18, 0, 1.06);
  chairGroup.rotation.y = 0.26;
  box(0.72, 0.1, 0.68, matIceVelvet, chairGroup, 0, 0.58, 0);
  box(0.76, 0.08, 0.72, matPorcelain, chairGroup, 0, 0.52, 0);
  const chairBackFrame = new THREE.Mesh(makeOvalFrameGeo(0.36, 0.45, 0.065, 0.05, 0.016), matPorcelain);
  chairBackFrame.position.set(0, 1.06, 0.30);
  const chairBackGold = new THREE.Mesh(makeOvalFrameGeo(0.31, 0.40, 0.022, 0.024, 0.006), matChampagne);
  chairBackGold.position.set(0, 1.06, 0.322);
  const chairBackPad = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.30, 0.30, 0.055, 22)), matRoyalVelvet);
  chairBackPad.rotation.x = Math.PI * 0.5;
  chairBackPad.scale.set(1.0, 1.0, 1.26);
  chairBackPad.position.set(0, 1.06, 0.315);
  chairGroup.add(chairBackFrame, chairBackGold, chairBackPad);
  const chairLegGeo = makeLatheGeo([
    [0.02, 0.0], [0.028, 0.06], [0.022, 0.14], [0.032, 0.36], [0.042, 0.48], [0.036, 0.52],
  ], 10);
  [[-0.31, -0.28], [0.31, -0.28], [-0.31, 0.28], [0.31, 0.28]].forEach(([lx, lz]) => {
    const cl = new THREE.Mesh(chairLegGeo, matPorcelain);
    cl.position.set(lx, 0, lz);
    chairGroup.add(cl);
  });
  deskGroup.add(chairGroup);

  // 桌面微缩陈列 1：翻开的四维精装日记本（带可翻动书页与手绘魔法公式）
  const diaryGroup = new THREE.Group();
  diaryGroup.position.set(-0.18, 1.15, 0.08);
  diaryGroup.rotation.y = 0.12;
  deskGroup.add(diaryGroup);

  const diaryPageTex = makeCanvasTex(256, 192, (c, w, h) => {
    c.fillStyle = '#fcf7ea';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 3;
    c.beginPath(); c.arc(w * 0.5, h * 0.45, 42, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(w * 0.5, h * 0.45 - 42); c.lineTo(w * 0.5 + 36, h * 0.45 + 22); c.lineTo(w * 0.5 - 36, h * 0.45 + 22); c.closePath(); c.stroke();
    c.fillStyle = '#334155';
    for (let y = 132; y < h - 14; y += 14) c.fillRect(22, y, w - 44, 3);
  });
  const diaryPageMat = tracker.mat(new THREE.MeshStandardMaterial({ map: diaryPageTex, roughness: 0.72 }));
  box(0.68, 0.035, 0.46, matRoyalVelvet, diaryGroup, 0, 0.015, 0);
  box(0.3, 0.025, 0.42, diaryPageMat, diaryGroup, -0.16, 0.04, 0);
  box(0.3, 0.025, 0.42, diaryPageMat, diaryGroup, 0.16, 0.04, 0);
  // 可动翻页薄片
  const flipPagePivot = new THREE.Group();
  flipPagePivot.position.set(0, 0.055, 0);
  const flipPageMesh = box(0.29, 0.008, 0.41, diaryPageMat, flipPagePivot, 0.145, 0, 0);
  diaryGroup.add(flipPagePivot);
  // 蓝色丝绸书签带
  box(0.024, 0.01, 0.52, matIceVelvet, diaryGroup, 0.02, 0.056, 0.07);

  // 桌面微缩陈列 2：深蓝墨水瓶、雪白羽毛笔、晶莹蓝宝石镇纸、魔导书叠与卷轴
  const inkMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1e3a8a, roughness: 0.1, metalness: 0.1, clearcoat: 1.0, transparent: true, opacity: 0.85,
  }));
  cyl(0.042, 0.062, 0.12, 8, inkMat, deskGroup, 0.38, 1.19, -0.08);
  cyl(0.046, 0.046, 0.024, 8, matChampagne, deskGroup, 0.38, 1.26, -0.08);
  const quillPivot = new THREE.Group();
  quillPivot.position.set(0.38, 1.24, -0.08);
  const quillShaft = cyl(0.006, 0.012, 0.42, 6, matPorcelain, quillPivot, 0.06, 0.18, -0.02);
  quillShaft.rotation.z = -0.32;
  const quillPlume = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055, 0.24, 6)), matPaleSilk);
  quillPlume.scale.set(0.42, 1.0, 1.2);
  quillPlume.position.set(0.11, 0.32, -0.03);
  quillPlume.rotation.z = -0.32;
  quillPivot.add(quillPlume);
  deskGroup.add(quillPivot);

  // 蓝宝石镇纸
  const sapphireMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 0.42,
    roughness: 0.06, metalness: 0.15, clearcoat: 1.0, transparent: true, opacity: 0.9,
  }));
  const paperweight = new THREE.Mesh(tracker.geo(new THREE.IcosahedronGeometry(0.095, 0)), sapphireMat);
  paperweight.scale.set(1.1, 0.72, 1.1);
  paperweight.position.set(-0.66, 1.18, -0.18);
  deskGroup.add(paperweight);

  // 叠放魔导典籍与系带羊皮纸卷轴
  box(0.44, 0.09, 0.32, matRoyalVelvet, deskGroup, -1.04, 1.17, -0.2);
  box(0.38, 0.08, 0.28, matDarkOak, deskGroup, -1.02, 1.255, -0.18);
  const scrollCyl = cyl(0.042, 0.042, 0.42, 10, matIvoryWood, deskGroup, -0.98, 1.33, -0.14);
  scrollCyl.rotation.z = Math.PI * 0.5;
  scrollCyl.rotation.y = 0.28;
  const scrollRibbon = cyl(0.046, 0.046, 0.05, 10, matIceVelvet, deskGroup, -0.98, 1.33, -0.14);
  scrollRibbon.rotation.z = Math.PI * 0.5;
  scrollRibbon.rotation.y = 0.28;

  // 桌面微缩陈列 3：车花骨瓷镀金热茶杯碟 + 袅袅微烟精灵粒子
  const fineChinaMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfdfeff, roughness: 0.12, metalness: 0.04, clearcoat: 0.94,
  }));
  const teacupGroup = new THREE.Group();
  teacupGroup.position.set(-0.72, 1.13, 0.32);
  const deskSaucer = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.0], [0.068, 0.0], [0.135, 0.02], [0.142, 0.026], [0.062, 0.008], [0.004, 0.008],
  ], 18), fineChinaMat);
  const deskCup = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.01], [0.052, 0.01], [0.062, 0.036], [0.084, 0.095], [0.092, 0.132], [0.082, 0.132],
  ], 18), fineChinaMat);
  const deskCupRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.006, 6, 18)), matChampagne);
  deskCupRim.rotation.x = Math.PI * 0.5;
  deskCupRim.position.y = 0.13;
  const teaMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.18 }));
  cyl(0.078, 0.078, 0.014, 14, teaMat, teacupGroup, 0, 0.118, 0);
  const teaHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.01, 6, 14)), matChampagne);
  teaHandle.position.set(0.094, 0.082, 0);
  teacupGroup.add(deskSaucer, deskCup, deskCupRim, teaHandle);
  deskGroup.add(teacupGroup);

  const steamWisps = [];
  for (let i = 0; i < 6; i++) {
    const sMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(), color: 0xf1f5f9, transparent: true, opacity: 0.22, depthWrite: false,
    }));
    const sp = new THREE.Sprite(sMat);
    sp.position.set(-0.72, 1.32 + i * 0.12, 0.32);
    deskGroup.add(sp);
    steamWisps.push({ sp, sMat, offset: i / 6 });
  }

  // 桌面核心道具 4：车花银座弧臂「冰蓝魔导台灯」
  const lampGroup = new THREE.Group();
  lampGroup.position.set(0.96, 1.13, -0.24);
  const dLampBase = new THREE.Mesh(makeLatheGeo([
    [0.21, 0.0], [0.19, 0.045], [0.12, 0.095], [0.075, 0.18], [0.095, 0.28], [0.042, 0.42], [0.036, 0.72],
  ], 16), matSilverTrim);
  const dLampArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.72, 0),
    new THREE.Vector3(-0.04, 0.96, 0.02),
    new THREE.Vector3(-0.16, 1.06, 0.08),
    new THREE.Vector3(-0.22, 0.98, 0.10),
  ]);
  const lampArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(dLampArmCurve, 14, 0.022, 8, false)), matSilverTrim);
  lampGroup.add(dLampBase, lampArm);
  const deskLampCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe, emissive: 0xffd28a, emissiveIntensity: 2.0, roughness: 0.12,
  }));
  const deskLampCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), deskLampCoreMat);
  deskLampCore.position.set(-0.22, 0.92, 0.1);
  lampGroup.add(deskLampCore);
  const deskLampHoodMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.35,
    roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.72, side: THREE.DoubleSide,
  }));
  const deskLampHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24, 0.22, 6, 1, true)), deskLampHoodMat);
  deskLampHood.position.set(-0.22, 1.0, 0.1);
  lampGroup.add(deskLampHood);
  const deskLampLight = new THREE.PointLight(0xffd28a, 2.2, 9.5, 1.6);
  deskLampLight.position.set(-0.22, 1.05, 0.28);
  lampGroup.add(deskLampLight);
  deskGroup.add(lampGroup);

  // [创意亮点② 3D 机关] 悬浮旋转全息魔纹星图（多层符文环 + 16 颗星辰节点 + 星座连线 + 魔力微尘）
  const starMapGroup = new THREE.Group();
  starMapGroup.position.set(0.0, 2.52, -0.05);
  deskGroup.add(starMapGroup);

  const holoRingMat1 = tracker.mat(new THREE.MeshBasicMaterial({
    map: texLib.arcaneFloorDecal, color: 0x7dd3fc, transparent: true, opacity: 0.0,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const holoDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.55, 2.55)), holoRingMat1);
  holoDisc.rotation.x = -Math.PI * 0.5;
  starMapGroup.add(holoDisc);

  const holoOrbitMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const orbitRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.06, 0.016, 8, 48)), holoOrbitMat);
  orbitRingA.rotation.set(0.45, 0.2, 0.15);
  const orbitRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.014, 8, 40)), holoOrbitMat);
  orbitRingB.rotation.set(-0.62, 0.4, 0.35);
  const orbitRingC = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.012, 8, 32)), holoOrbitMat);
  orbitRingC.rotation.set(1.1, -0.3, 0.2);
  starMapGroup.add(orbitRingA, orbitRingB, orbitRingC);

  // 16 颗三维星座光点与星座连线
  const starNodes = [
    [-0.95, 0.28, -0.22], [-0.62, 0.52, 0.18], [-0.25, 0.68, -0.14], [0.16, 0.58, 0.26],
    [0.54, 0.42, -0.18], [0.92, 0.22, 0.14], [0.68, -0.18, 0.38], [0.24, -0.26, -0.34],
    [-0.22, -0.18, 0.42], [-0.66, -0.06, -0.35], [0.0, 0.16, 0.0], [0.38, 0.12, 0.52],
    [-0.44, 0.24, 0.48], [0.06, 0.82, 0.05], [-0.36, -0.38, -0.12], [0.42, -0.34, 0.06],
  ];
  const starNodeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const starNodeGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));
  starNodes.forEach(([sx, sy, sz], idx) => {
    const n = new THREE.Mesh(starNodeGeo, starNodeMat);
    n.position.set(sx, sy, sz);
    n.scale.setScalar(idx === 10 ? 1.8 : 0.8 + (idx % 3) * 0.25);
    starMapGroup.add(n);
  });

  const constellationEdges = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 0],
    [10, 2], [10, 4], [10, 7], [10, 8], [2, 13], [3, 13], [11, 3], [11, 6], [12, 1], [12, 8],
    [14, 9], [14, 7], [15, 6], [15, 7],
  ];
  const edgePos = new Float32Array(constellationEdges.length * 6);
  constellationEdges.forEach(([a, b], i) => {
    const pa = starNodes[a], pb = starNodes[b];
    edgePos[i * 6] = pa[0]; edgePos[i * 6 + 1] = pa[1]; edgePos[i * 6 + 2] = pa[2];
    edgePos[i * 6 + 3] = pb[0]; edgePos[i * 6 + 4] = pb[1]; edgePos[i * 6 + 5] = pb[2];
  });
  const edgeGeo = tracker.geo(new THREE.BufferGeometry());
  edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePos, 3));
  const edgeMat = tracker.mat(new THREE.LineBasicMaterial({
    color: 0x7dd3fc, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  starMapGroup.add(new THREE.LineSegments(edgeGeo, edgeMat));

  // 全息星图上升冰蓝魔力星尘粒子（48 颗）
  const holoDustCount = 48;
  const hdPos = new Float32Array(holoDustCount * 3);
  const hdSeeds = [];
  for (let i = 0; i < holoDustCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.15 + Math.random() * 1.15;
    hdPos[i * 3] = Math.cos(a) * r;
    hdPos[i * 3 + 1] = (Math.random() - 0.5) * 1.6;
    hdPos[i * 3 + 2] = Math.sin(a) * r;
    hdSeeds.push({ a, r, y: hdPos[i * 3 + 1], spd: 0.25 + Math.random() * 0.45 });
  }
  const hdGeo = tracker.geo(new THREE.BufferGeometry());
  hdGeo.setAttribute('position', new THREE.BufferAttribute(hdPos, 3));
  const hdMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(), color: 0x7dd3fc, size: 0.16,
    transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const holoDust = new THREE.Points(hdGeo, hdMat);
  starMapGroup.add(holoDust);

  // 书桌后方挂置迷你星象银盘壁饰
  const astrolabeWall = new THREE.Group();
  astrolabeWall.position.set(5.2, 4.5, BACK_Z + 0.08);
  const wallRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.04, 10, 28)), matSilverTrim);
  const wallCross = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.025, 8, 24)), matChampagne);
  wallCross.rotation.z = 0.4;
  astrolabeWall.add(wallRing, wallCross);
  group.add(astrolabeWall);

  // ===========================================================================
  // 阶段 1 & 2 & 3：左后花窗（x: -3.8）与右后飘窗软榻区（x: 8.8）
  // 窗外雪松夜景/晚霞远景透视箱 + 可滑动开合 3D 双开丝绒窗帘 + 丁达尔体积光束
  // ===========================================================================
  const animatedWindows = [];

  function buildScenicWindowBay({ x, width, height, baseY, withWindowSeat = false, shaftAngleZ = -0.22 }) {
    const wg = new THREE.Group();
    wg.position.set(x, 0, BACK_Z);
    group.add(wg);

    const midY = baseY + height * 0.5;

    // 1. 窗外远景透视箱（暗色厢体 + 昼夜渐变天空 Shader + 覆雪雪松剪影 + 窗外飘雪）
    const boxD = 3.4;
    const skyShaderMat = tracker.mat(new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0x262958) },
        uMid: { value: new THREE.Color(0xa64b5c) },
        uHor: { value: new THREE.Color(0xffb36c) },
        uNight: { value: 0.25 },
        uLightning: { value: 0.0 },
        uTime: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHor;
        uniform float uNight;
        uniform float uLightning;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.48, vUv.y));
          col = mix(col, uTop, smoothstep(0.42, 1.0, vUv.y));
          // 夜晚繁星与弯月柔辉
          vec2 mPos = vUv - vec2(0.72, 0.78);
          float moon = exp(-dot(mPos, mPos) * 95.0) * (0.25 + uNight * 0.95);
          col += vec3(0.96, 0.98, 1.0) * moon;
          float starSeed = fract(sin(dot(floor(vUv * vec2(48.0, 64.0)), vec2(12.9898, 78.233))) * 43758.5453);
          float star = step(0.985, starSeed) * (0.65 + 0.35 * sin(uTime * 3.0 + starSeed * 60.0)) * uNight;
          col += vec3(0.88, 0.95, 1.0) * star;
          col += vec3(0.8, 0.9, 1.0) * uLightning * 0.85;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }));

    const skyBackdrop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width + 1.8, height + 1.8)), skyShaderMat);
    skyBackdrop.position.set(0, midY, -boxD);
    wg.add(skyBackdrop);

    // 透视箱内部遮光侧壁（防串光穿帮）
    const darkBoxMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    box(0.14, height + 2.0, boxD + 0.4, darkBoxMat, wg, -(width * 0.5 + 0.9), midY, -boxD * 0.5);
    box(0.14, height + 2.0, boxD + 0.4, darkBoxMat, wg, width * 0.5 + 0.9, midY, -boxD * 0.5);
    box(width + 2.0, 0.14, boxD + 0.4, darkBoxMat, wg, 0, baseY + height + 0.95, -boxD * 0.5);
    box(width + 2.0, 0.14, boxD + 0.4, darkBoxMat, wg, 0, baseY - 0.8, -boxD * 0.5);

    // 远景覆雪雪松林剪影（3 株立体雪松）
    const pineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x162d3c, roughness: 0.9 }));
    const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdbeafe, emissive: 0x3b82f6, emissiveIntensity: 0.18, roughness: 0.7 }));
    const pineSpecs = [[-width * 0.32, -2.5, 0.92], [0.1, -2.85, 1.15], [width * 0.36, -2.2, 0.82]];
    pineSpecs.forEach(([px, pz, sc]) => {
      for (let tier = 0; tier < 3; tier++) {
        const cone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry((0.72 - tier * 0.16) * sc, 1.15 * sc, 7)), pineMat);
        cone.position.set(px, baseY + 0.4 + tier * 0.72 * sc, pz);
        wg.add(cone);
        const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry((0.55 - tier * 0.13) * sc, 0.44 * sc, 7)), snowCapMat);
        cap.position.set(px, baseY + 0.65 + tier * 0.72 * sc, pz);
        wg.add(cap);
      }
    });

    // 窗外景深飘雪粒子（40 颗）
    const snowCount = 40;
    const snPos = new Float32Array(snowCount * 3);
    const snVel = [];
    for (let i = 0; i < snowCount; i++) {
      snPos[i * 3] = (Math.random() - 0.5) * (width + 0.6);
      snPos[i * 3 + 1] = baseY + Math.random() * height;
      snPos[i * 3 + 2] = -0.55 - Math.random() * 2.1;
      snVel.push({ vy: 0.45 + Math.random() * 0.65, phase: Math.random() * Math.PI * 2 });
    }
    const snGeo = tracker.geo(new THREE.BufferGeometry());
    snGeo.setAttribute('position', new THREE.BufferAttribute(snPos, 3));
    const snMat = tracker.mat(new THREE.PointsMaterial({
      map: worldTex.leafSprite('snow'), color: 0xf0f9ff, size: 0.18,
      transparent: true, opacity: 0.88, depthWrite: false,
    }));
    const snowPts = new THREE.Points(snGeo, snMat);
    wg.add(snowPts);

    // 2. 深凹雪瓷哥特窗套（0.62m 深度窗洞壁 + 雕花门柱线脚 + 大理石窗台 + 真 3D 细格窗棂 + 黄铜执手）
    box(0.16, height + 0.16, 0.62, matIvoryWood, wg, -width * 0.5 - 0.04, midY, -0.12);
    box(0.16, height + 0.16, 0.62, matIvoryWood, wg, width * 0.5 + 0.04, midY, -0.12);
    box(width + 0.28, 0.18, 0.62, matIvoryWood, wg, 0, baseY + height + 0.04, -0.12);
    box(0.28, height + 0.32, 0.22, matPorcelain, wg, -width * 0.5 - 0.14, midY, 0.12);
    box(0.28, height + 0.32, 0.22, matPorcelain, wg, width * 0.5 + 0.14, midY, 0.12);
    box(0.045, height + 0.14, 0.26, matChampagne, wg, -width * 0.5 + 0.01, midY, 0.12);
    box(0.045, height + 0.14, 0.26, matChampagne, wg, width * 0.5 - 0.01, midY, 0.12);
    box(width + 0.68, 0.22, 0.68, matMarbleTrim, wg, 0, baseY - 0.06, 0.04);
    box(width + 0.62, 0.045, 0.70, matChampagne, wg, 0, baseY + 0.055, 0.05);
    box(width + 0.62, 0.26, 0.34, matPorcelain, wg, 0, baseY + height + 0.12, 0.12);
    const topArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 0.46, 0.10, 10, 26, Math.PI)), matPorcelain);
    topArch.scale.set(1, 0.46, 0.85);
    topArch.position.set(0, baseY + height - 0.38, 0.06);
    const topArchGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 0.42, 0.032, 8, 26, Math.PI)), matChampagne);
    topArchGold.scale.set(1, 0.46, 0.85);
    topArchGold.position.set(0, baseY + height - 0.38, 0.11);
    wg.add(topArch, topArchGold);

    // 真 3D 立体窗格棂条（主中梃 + 次竖棂 + 三横棂 + 顶部哥特尖花饰 + 黄铜窗闩）
    box(0.10, height, 0.16, matPorcelain, wg, 0, midY, -0.14);
    box(0.028, height - 0.06, 0.19, matSilverTrim, wg, 0, midY, -0.14);
    [-0.25, 0.25].forEach((fx) => box(0.05, height, 0.12, matPorcelain, wg, width * fx, midY, -0.15));
    [0.24, 0.52, 0.78].forEach((fy) => box(width, fy === 0.78 ? 0.09 : 0.055, 0.13, matPorcelain, wg, 0, baseY + height * fy, -0.14));
    cyl(0.016, 0.016, 0.20, 8, matChampagne, wg, 0.065, baseY + height * 0.46, -0.05);

    const paneMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdbf0ff, roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.18,
    }));
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, height)), paneMat);
    pane.position.set(0, midY, -0.22);
    wg.add(pane);

    // 窗台上的小银钟与水晶折射棱镜挂坠
    const prism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), crystalDropMat);
    prism.scale.set(0.7, 1.6, 0.7);
    prism.position.set(0, baseY + height - 0.85, 0.18);
    wg.add(prism);

    // 3. 飘窗软榻（仅右侧观景飘窗，带冰蓝丝绒长垫、倒角抽屉座与蕾丝抱枕）
    if (withWindowSeat) {
      box(width + 0.48, 0.78, 1.32, matPorcelain, wg, 0, 0.39, 0.58);
      const seatDrawerFrameGeo = makeBeveledFrameGeo(0.88, 0.48, 0.045, 0.025, 0.01);
      [-1.05, 0, 1.05].forEach((dx) => {
        box(0.86, 0.46, 0.06, matIvoryWood, wg, dx, 0.39, 1.24);
        const sdf = new THREE.Mesh(seatDrawerFrameGeo, matChampagne);
        sdf.position.set(dx, 0.39, 1.255);
        const pull = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.04, 0.01, 6, 12)), matChampagne);
        pull.position.set(dx, 0.39, 1.30);
        wg.add(sdf, pull);
      });
      box(width + 0.36, 0.22, 1.24, matIceVelvet, wg, 0, 0.88, 0.58);
      box(width + 0.38, 0.04, 1.26, matChampagne, wg, 0, 0.79, 0.58);
      // 软榻两侧丝绒抱枕与毛绒薄毯
      [-1.24, 1.22].forEach((px, i) => {
        const cushion = box(0.56, 0.46, 0.28, i === 0 ? matRoyalVelvet : matPaleSilk, wg, px, 1.2, 0.46);
        cushion.rotation.y = i === 0 ? 0.55 : -0.5;
        cushion.rotation.z = i === 0 ? -0.14 : 0.14;
      });
      const throwBlanket = box(1.12, 0.09, 0.86, matPaleSilk, wg, 0.35, 1.02, 0.72);
      throwBlanket.rotation.y = 0.14;
    }

    // 4. 凡尔赛雕花窗帘盒冠楣 + 香槟金窗帘杆 + 可真实左右滑动开合的多褶波浪 3D 丝绒窗帘（绝非直圆柱！）+ 多褶白纱
    const rodY = baseY + height + 0.32;
    box(width + 1.18, 0.22, 0.42, matPorcelain, wg, 0, rodY + 0.16, 0.32);
    box(width + 1.26, 0.055, 0.46, matChampagne, wg, 0, rodY + 0.27, 0.33);
    box(width + 1.14, 0.04, 0.44, matChampagne, wg, 0, rodY + 0.05, 0.33);
    const rod = cyl(0.036, 0.036, width + 1.35, 12, matChampagne, wg, 0, rodY, 0.34);
    rod.rotation.z = Math.PI * 0.5;
    const winFinialGeo = makeLatheGeo([
      [0.015, 0.0], [0.068, 0.04], [0.054, 0.09], [0.082, 0.14], [0.028, 0.19], [0.004, 0.23],
    ], 12);
    [-1, 1].forEach((s) => {
      const fin = new THREE.Mesh(winFinialGeo, matChampagne);
      fin.rotation.z = -s * Math.PI * 0.5;
      fin.position.set(s * (width * 0.5 + 0.68), rodY, 0.34);
      wg.add(fin);
    });
    // 顶部波浪丝绒垂幔装饰（Swag Valance）
    for (let vi = -1; vi <= 1; vi++) {
      const span = (width + 0.6) / 3;
      const sc = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(vi * span - span * 0.5, rodY + 0.02, 0.44),
        new THREE.Vector3(vi * span, rodY - 0.42, 0.52),
        new THREE.Vector3(vi * span + span * 0.5, rodY + 0.02, 0.44)
      );
      const sw = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sc, 16, 0.075, 8, false)), matRoyalVelvet);
      sw.scale.set(1.0, 1.0, 0.55);
      const swg = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sc, 16, 0.018, 6, false)), matChampagne);
      swg.position.set(0, -0.072, 0.02);
      wg.add(sw, swg);
    }

    const curtainH = rodY - (withWindowSeat ? 0.92 : 0.12);
    const curtainHalfW = width * 0.5 + 0.36;
    function makeCurtainPanel(side) {
      const panel = new THREE.Group();
      // 外沿锚定多褶波浪丝绒帷幔（支持 update() 中 panel.scale.x 真实开合收拢！）
      const pleatGeo = makePleatedCurtainGeo(curtainHalfW, curtainH, {
        pleats: 6, foldDepth: 0.135, anchorEdge: 1, side, pinch: 0.0,
      });
      const velvetMesh = new THREE.Mesh(pleatGeo, matRoyalVelvet);
      velvetMesh.castShadow = true;
      panel.add(velvetMesh);
      // 窗帘内侧香槟金织锦垂边与顶部金挂环
      const trim = box(0.065, curtainH, 0.08, matChampagne, panel, -side * (curtainHalfW - 0.03), -curtainH * 0.5, 0.08);
      trim.visible = true;
      for (let ri = 0; ri < 6; ri++) {
        const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.011, 6, 12)), matChampagne);
        ring.rotation.y = Math.PI * 0.5;
        ring.position.set(-side * ((ri + 0.5) / 6) * curtainHalfW, 0.04, 0);
        panel.add(ring);
      }
      panel.position.set(side * (width * 0.5 + 0.34), rodY - 0.04, 0.34);
      wg.add(panel);
      return panel;
    }
    const curtainL = makeCurtainPanel(-1);
    const curtainR = makeCurtainPanel(1);

    // 内层多褶柔和白纱帘（始终柔光滤景，随微风轻动）
    const sheerGeoL = makePleatedCurtainGeo(width * 0.5, curtainH * 0.96, { pleats: 5, foldDepth: 0.055, side: -1, pinch: 0.0 });
    const sheerGeoR = makePleatedCurtainGeo(width * 0.5, curtainH * 0.96, { pleats: 5, foldDepth: 0.055, side: 1, pinch: 0.0 });
    const sheerL = new THREE.Mesh(sheerGeoL, matSheerLace);
    sheerL.position.set(-width * 0.25, rodY - curtainH * 0.52, 0.20);
    const sheerR = new THREE.Mesh(sheerGeoR, matSheerLace);
    sheerR.position.set(width * 0.25, rodY - curtainH * 0.52, 0.20);
    wg.add(sheerL, sheerR);

    // 5. 斜射入室的 H.createVolumetricShaft 丁达尔体积光束
    const shaft = H.createVolumetricShaft(tracker, {
      topR: width * 0.36,
      botR: width * 0.92,
      height: 11.5,
      color: 0xffd7a8,
      opacity: 0.22,
    });
    shaft.mesh.position.set(Math.sin(shaftAngleZ) * 2.2, midY - 1.55, 3.35);
    shaft.mesh.rotation.set(0.54, 0, shaftAngleZ);
    wg.add(shaft.mesh);

    // 窗边自然天光补光（仅右侧主飘窗配置点光源控制总灯光预算）
    let windowLight = null;
    if (withWindowSeat) {
      windowLight = new THREE.PointLight(0xffcf99, 2.0, 14, 1.5);
      windowLight.position.set(0, midY - 0.3, 1.85);
      wg.add(windowLight);
    }

    animatedWindows.push({
      skyShaderMat, snowPts, snGeo, snVel, baseY, height, width,
      curtainL, curtainR, sheerL, sheerR, prism, shaft, windowLight,
    });
  }

  // 左后对称观景花窗（x = -3.8）与右后飘窗软榻区（x = +8.8）
  buildScenicWindowBay({ x: -3.8, width: 2.65, height: 4.35, baseY: 1.5, withWindowSeat: false, shaftAngleZ: -0.22 });
  buildScenicWindowBay({ x: 8.8, width: 3.25, height: 4.75, baseY: 1.2, withWindowSeat: true, shaftAngleZ: -0.26 });

  // ===========================================================================
  // 阶段 1 & 2：西端雕花大衣橱（x: -11.4, z: -4.2）与东端小礼物展示架（x: 11.2, z: -4.2）
  // ===========================================================================
  // 西端凡尔赛巴洛克雕花大衣橱（车花圆足 + 断山花冠顶 + 凹槽壁柱 + 倒角门板，右门微敞展示冰蓝礼服）
  const wardrobeGroup = new THREE.Group();
  wardrobeGroup.position.set(-11.4, 0, -4.2);
  group.add(wardrobeGroup);

  const wdFootGeo = makeLatheGeo([
    [0.05, 0.0], [0.115, 0.05], [0.128, 0.105], [0.085, 0.16], [0.10, 0.20],
  ], 14);
  [[-1.22, 0.46], [1.22, 0.46], [-1.22, -0.46], [1.22, -0.46]].forEach(([fx, fz]) => {
    const f = new THREE.Mesh(wdFootGeo, matChampagne);
    f.position.set(fx, 0, fz);
    wardrobeGroup.add(f);
  });
  box(2.68, 4.18, 1.18, matPorcelain, wardrobeGroup, 0, 2.28, 0);
  box(2.84, 0.16, 1.28, matIvoryWood, wardrobeGroup, 0, 0.26, 0.02);
  // 两侧凹槽柜柱
  [-1.28, 1.28].forEach((sx) => {
    box(0.16, 4.05, 0.16, matIvoryWood, wardrobeGroup, sx, 2.28, 0.56);
    box(0.20, 0.14, 0.22, matChampagne, wardrobeGroup, sx, 4.28, 0.58);
  });
  // 多阶冠檐 + 巴洛克拱形山花冠顶与中央车花宝瓶
  box(2.98, 0.24, 1.40, matPorcelain, wardrobeGroup, 0, 4.48, 0.05);
  box(2.84, 0.075, 1.36, matChampagne, wardrobeGroup, 0, 4.35, 0.06);
  const wdCrownArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.12, 0.12, 10, 26, Math.PI)), matPorcelain);
  wdCrownArch.scale.set(1.15, 0.46, 0.72);
  wdCrownArch.position.set(0, 4.60, 0.34);
  const wdCrownGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.02, 0.036, 8, 26, Math.PI)), matChampagne);
  wdCrownGold.scale.set(1.15, 0.46, 0.72);
  wdCrownGold.position.set(0, 4.60, 0.42);
  const wdUrnFinial = new THREE.Mesh(makeLatheGeo([
    [0.065, 0.0], [0.115, 0.08], [0.132, 0.18], [0.065, 0.28], [0.092, 0.35], [0.008, 0.46],
  ], 14), matChampagne);
  wdUrnFinial.position.set(0, 5.06, 0.38);
  wardrobeGroup.add(wdCrownArch, wdCrownGold, wdUrnFinial);
  box(2.42, 3.85, 0.96, matDarkOak, wardrobeGroup, 0, 2.20, 0.06); // 衣橱暗色内膛

  // 衣橱内部挂杆 + 冰蓝贵族礼服裙 + 银缎腰带 + 白银披肩
  const rail = cyl(0.028, 0.028, 2.25, 8, matSilverTrim, wardrobeGroup, 0, 3.68, 0.08);
  rail.rotation.z = Math.PI * 0.5;
  const gownGroup = new THREE.Group();
  gownGroup.position.set(0.45, 2.38, 0.12);
  const bodice = cyl(0.18, 0.14, 0.56, 10, matRoyalVelvet, gownGroup, 0, 0.84, 0);
  const skirt = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.48, 1.65, 16)), matIceVelvet);
  skirt.position.y = -0.18;
  const sash = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.17, 0.042, 8, 16)), matSilverTrim);
  sash.rotation.x = Math.PI * 0.5;
  sash.position.y = 0.54;
  box(0.08, 0.72, 0.04, matPaleSilk, gownGroup, 0.1, 0.18, 0.24);
  box(0.08, 0.62, 0.04, matPaleSilk, gownGroup, -0.06, 0.22, 0.24);
  gownGroup.add(bodice, skirt, sash);
  wardrobeGroup.add(gownGroup);

  const cloak = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.36, 1.45, 12)), matPaleSilk);
  cloak.position.set(-0.46, 2.75, 0.06);
  wardrobeGroup.add(cloak);

  // 衣橱双开倒角雕花门（右门微敞 28° 清晰展示礼服细节）
  const wdDoorPanelTopGeo = makeBeveledFrameGeo(0.92, 1.72, 0.075, 0.03, 0.012);
  const wdDoorPanelBotGeo = makeBeveledFrameGeo(0.92, 1.32, 0.075, 0.03, 0.012);
  const wdDoorL = new THREE.Group();
  wdDoorL.position.set(-1.24, 0, 0.58);
  box(1.20, 3.84, 0.1, matPorcelain, wdDoorL, 0.60, 2.20, 0);
  const wdLT = new THREE.Mesh(wdDoorPanelTopGeo, matChampagne);
  wdLT.position.set(0.60, 3.04, 0.045);
  const wdLB = new THREE.Mesh(wdDoorPanelBotGeo, matChampagne);
  wdLB.position.set(0.60, 1.24, 0.045);
  cyl(0.032, 0.032, 0.28, 8, matSilverTrim, wdDoorL, 1.06, 2.12, 0.1);
  wdDoorL.add(wdLT, wdLB);
  wardrobeGroup.add(wdDoorL);

  const wdDoorR = new THREE.Group();
  wdDoorR.position.set(1.24, 0, 0.58);
  wdDoorR.rotation.y = 0.54; // 优雅微敞
  box(1.20, 3.84, 0.1, matPorcelain, wdDoorR, -0.60, 2.20, 0);
  const wdRT = new THREE.Mesh(wdDoorPanelTopGeo, matChampagne);
  wdRT.position.set(-0.60, 3.04, 0.045);
  const wdRB = new THREE.Mesh(wdDoorPanelBotGeo, matChampagne);
  wdRB.position.set(-0.60, 1.24, 0.045);
  cyl(0.032, 0.032, 0.28, 8, matSilverTrim, wdDoorR, -1.06, 2.12, 0.1);
  wdDoorR.add(wdRT, wdRB);
  wardrobeGroup.add(wdDoorR);

  // 衣橱前的冰蓝丝绸小皮鞋与角落车花雪瓷双耳落地风铃草花瓶（彻底消灭八面体假花！）
  [-0.22, 0.12].forEach((sx, i) => {
    const shoe = box(0.16, 0.1, 0.3, matRoyalVelvet, wardrobeGroup, -0.35 + sx, 0.05, 0.96 + i * 0.06);
    shoe.rotation.y = i === 0 ? 0.18 : -0.12;
  });
  const cornerVase = new THREE.Group();
  cornerVase.position.set(-13.3, 0, -4.15);
  const floorUrn = new THREE.Mesh(makeLatheGeo([
    [0.24, 0.0], [0.26, 0.06], [0.16, 0.16], [0.34, 0.42], [0.36, 0.64],
    [0.24, 0.86], [0.18, 1.02], [0.26, 1.16], [0.23, 1.18],
  ], 22), matPorcelain);
  floorUrn.castShadow = true;
  const urnCollar1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.252, 0.02, 8, 24)), matChampagne);
  urnCollar1.rotation.x = Math.PI * 0.5;
  urnCollar1.position.y = 1.15;
  const urnCollar2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.355, 0.018, 8, 24)), matSilverTrim);
  urnCollar2.rotation.x = Math.PI * 0.5;
  urnCollar2.position.y = 0.62;
  cornerVase.add(floorUrn, urnCollar1, urnCollar2);
  // 双侧古典卷耳瓶柄
  for (const s of [-1, 1]) {
    const vhCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.21, 1.02, 0),
      new THREE.Vector3(s * 0.42, 0.98, 0),
      new THREE.Vector3(s * 0.44, 0.74, 0),
      new THREE.Vector3(s * 0.34, 0.62, 0),
    ]);
    cornerVase.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(vhCurve, 14, 0.022, 8, false)), matChampagne));
  }
  // 舒展披针形绿叶与 7 枝自然垂弧风铃草花束（每枝悬垂 3 朵真实钟形 Lathe 花冠！）
  for (let li = 0; li < 8; li++) {
    const a = (li / 8) * Math.PI * 2;
    const lf = new THREE.Mesh(lanceLeafGeo, bellflowerStemMat);
    lf.scale.setScalar(1.8 + (li % 2) * 0.4);
    lf.position.set(Math.cos(a) * 0.14, 1.14, Math.sin(a) * 0.14);
    lf.rotation.order = 'YXZ';
    lf.rotation.y = -a + Math.PI * 0.5;
    lf.rotation.x = 0.75 + (li % 3) * 0.18;
    cornerVase.add(lf);
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const rOut = i === 0 ? 0.08 : 0.36 + (i % 2) * 0.12;
    const hTop = i === 0 ? 2.18 : 1.88 + (i % 3) * 0.14;
    const sCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.08, 1.05, Math.sin(a) * 0.08),
      new THREE.Vector3(Math.cos(a) * rOut * 0.55, 1.56, Math.sin(a) * rOut * 0.55),
      new THREE.Vector3(Math.cos(a) * rOut, hTop, Math.sin(a) * rOut),
      new THREE.Vector3(Math.cos(a) * (rOut + 0.14), hTop - 0.10, Math.sin(a) * (rOut + 0.14)),
    ]);
    cornerVase.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sCurve, 14, 0.014, 6, false)), bellflowerStemMat));
    [0.58, 0.78, 0.96].forEach((tVal, bi) => {
      const pt = sCurve.getPoint(tVal);
      const bell = new THREE.Mesh(bellCorollaGeo, bellflowerPetalMat);
      bell.scale.setScalar(1.55 - bi * 0.18);
      bell.position.set(pt.x, pt.y - 0.04, pt.z);
      bell.rotation.set(Math.sin(a) * 0.38, a, -Math.cos(a) * 0.38);
      cornerVase.add(bell);
    });
  }
  group.add(cornerVase);

  // ---------------------------------------------------------------------------
  // 东端贝蒂与爱丽丝的精雕雪瓷小礼物展示架（x: 11.6, z: -4.2）—— 对应交互点 sister_gifts_shelf
  // ---------------------------------------------------------------------------
  const giftShelfGroup = new THREE.Group();
  giftShelfGroup.position.set(11.6, 0, -4.2);
  group.add(giftShelfGroup);

  // 四层雪瓷镂空雕花博古架（车花圆足 + 雕花冠顶 + 两侧凹槽立柱）
  [[-0.96, 0.28], [0.96, 0.28], [-0.96, -0.28], [0.96, -0.28]].forEach(([fx, fz]) => {
    const f = new THREE.Mesh(wdFootGeo, matChampagne);
    f.scale.setScalar(0.8);
    f.position.set(fx, 0, fz);
    giftShelfGroup.add(f);
  });
  box(2.18, 0.12, 0.78, matPorcelain, giftShelfGroup, 0, 0.18, 0);
  box(2.34, 0.22, 0.90, matPorcelain, giftShelfGroup, 0, 4.04, 0);
  box(2.16, 0.06, 0.84, matChampagne, giftShelfGroup, 0, 3.91, 0.02);
  const shelfCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.085, 8, 22, Math.PI)), matPorcelain);
  shelfCrown.scale.set(1.25, 0.45, 0.65);
  shelfCrown.position.set(0, 4.15, 0.32);
  const shelfCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), matChampagne);
  shelfCrest.scale.set(1.3, 0.9, 0.4);
  shelfCrest.position.set(0, 4.54, 0.34);
  giftShelfGroup.add(shelfCrown, shelfCrest);
  [-1.02, 1.02].forEach((sx) => {
    box(0.14, 3.85, 0.72, matPorcelain, giftShelfGroup, sx, 2.08, 0);
    box(0.05, 3.68, 0.06, matSilverTrim, giftShelfGroup, sx, 2.08, 0.36);
  });
  // 背板（浅冰蓝丝绒）
  box(1.94, 3.74, 0.06, matRoyalVelvet, giftShelfGroup, 0, 2.06, -0.32);
  const shelfYs = [0.95, 1.9, 2.86];
  shelfYs.forEach((sy) => {
    box(2.02, 0.09, 0.72, matPorcelain, giftShelfGroup, 0, sy, 0);
    box(2.04, 0.028, 0.74, matSilverTrim, giftShelfGroup, 0, sy - 0.03, 0.01);
  });

  // 礼物 1（顶层 y = 2.91）：迷你水晶音乐雪球（可交互摇动生雪！）
  const snowGlobePivot = new THREE.Group();
  snowGlobePivot.position.set(-0.36, 2.91, 0.05);
  const globeBase = new THREE.Mesh(makeLatheGeo([
    [0.27, 0.0], [0.26, 0.06], [0.21, 0.12], [0.24, 0.18], [0.01, 0.18],
  ], 18), matChampagne);
  snowGlobePivot.add(globeBase);
  const globeGlass = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.29, 18, 18)), matGlassClear);
  globeGlass.position.y = 0.4;
  snowGlobePivot.add(globeGlass);
  const miniSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.24, 6)), matPorcelain);
  miniSpire.position.y = 0.34;
  snowGlobePivot.add(miniSpire);
  const globeSnowCount = 18;
  const gsPos = new Float32Array(globeSnowCount * 3);
  const gsSeeds = [];
  for (let i = 0; i < globeSnowCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 0.2;
    gsPos[i * 3] = Math.cos(a) * r;
    gsPos[i * 3 + 1] = 0.22 + Math.random() * 0.34;
    gsPos[i * 3 + 2] = Math.sin(a) * r;
    gsSeeds.push({ a, r, y: gsPos[i * 3 + 1], spd: 0.4 + Math.random() * 0.9 });
  }
  const gsGeo = tracker.geo(new THREE.BufferGeometry());
  gsGeo.setAttribute('position', new THREE.BufferAttribute(gsPos, 3));
  const gsMat = tracker.mat(new THREE.PointsMaterial({
    color: 0xffffff, size: 0.055, transparent: true, opacity: 0.9, depthWrite: false,
  }));
  const globeSnowPts = new THREE.Points(gsGeo, gsMat);
  snowGlobePivot.add(globeSnowPts);
  giftShelfGroup.add(snowGlobePivot);

  // 礼物 2（顶层右侧）：车花玻璃干燥风铃草标本瓶（真实钟形 Lathe 花冠！）
  const bottleGroup = new THREE.Group();
  bottleGroup.position.set(0.42, 2.91, 0.02);
  const specBottle = new THREE.Mesh(makeLatheGeo([
    [0.145, 0.0], [0.16, 0.04], [0.155, 0.32], [0.09, 0.40], [0.095, 0.46], [0.085, 0.46],
  ], 18), matGlassClear);
  bottleGroup.add(specBottle);
  cyl(0.082, 0.072, 0.09, 12, matDarkOak, bottleGroup, 0, 0.48, 0);
  cyl(0.012, 0.014, 0.32, 6, bellflowerStemMat, bottleGroup, 0, 0.18, 0);
  for (let b = 0; b < 3; b++) {
    const fl = new THREE.Mesh(bellCorollaGeo, bellflowerPetalMat);
    fl.scale.setScalar(1.1);
    fl.position.set((b - 1) * 0.052, 0.24 + (b % 2) * 0.075, 0.02);
    fl.rotation.z = (b - 1) * 0.42;
    bottleGroup.add(fl);
  }
  giftShelfGroup.add(bottleGroup);

  // 礼物 3（中层 y = 1.95）：手工丝绸发带礼盒 + 姐妹丝带卷
  box(0.56, 0.22, 0.38, matPaleSilk, giftShelfGroup, -0.34, 2.06, 0.04);
  box(0.6, 0.06, 0.42, matIceVelvet, giftShelfGroup, -0.34, 2.19, 0.04);
  box(0.08, 0.26, 0.44, matChampagne, giftShelfGroup, -0.34, 2.08, 0.04);
  const bowL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.08, 0.025, 6, 12)), matChampagne);
  bowL.position.set(-0.42, 2.26, 0.04);
  const bowR = bowL.clone();
  bowR.position.x = -0.26;
  giftShelfGroup.add(bowL, bowR);
  // 右侧两卷手工冰蓝/藕粉丝带
  const pinkRibbonMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.5 }));
  cyl(0.12, 0.12, 0.14, 14, matIceVelvet, giftShelfGroup, 0.34, 2.02, 0.06);
  cyl(0.11, 0.11, 0.14, 14, pinkRibbonMat, giftShelfGroup, 0.62, 2.02, -0.02);

  // 礼物 4（下层 y = 1.0）：雪瓷白猫小摆件（带金色小铃铛项圈）+ 姐妹画册
  const catGroup = new THREE.Group();
  catGroup.position.set(-0.32, 1.0, 0.06);
  catGroup.rotation.y = 0.22;
  const catBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.17, 12, 12)), matPorcelain);
  catBody.scale.set(0.85, 1.15, 0.92);
  catBody.position.y = 0.18;
  const catHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.13, 12, 12)), matPorcelain);
  catHead.position.set(0, 0.39, 0.03);
  [-0.075, 0.075].forEach((ex) => {
    const ear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.1, 4)), matPorcelain);
    ear.position.set(ex, 0.51, 0.03);
    catGroup.add(ear);
  });
  const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.018, 6, 14)), matRoyalVelvet);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.set(0, 0.3, 0.02);
  const bellBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 8)), matChampagne);
  bellBall.position.set(0, 0.29, 0.12);
  catGroup.add(catBody, catHead, collar, bellBall);
  giftShelfGroup.add(catGroup);

  // 姐妹涂鸦画册与小音乐盒
  box(0.46, 0.1, 0.34, pinkRibbonMat, giftShelfGroup, 0.38, 1.05, 0.02);
  box(0.48, 0.03, 0.06, matChampagne, giftShelfGroup, 0.38, 1.11, 0.02);

  // 展示架专属柔光精灵与交互亮度联动
  const shelfGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(), color: 0xfde68a, transparent: true, opacity: 0.24,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const shelfGlow = new THREE.Sprite(shelfGlowMat);
  shelfGlow.position.set(0, 2.45, 0.32);
  shelfGlow.scale.set(2.8, 3.2, 1);
  giftShelfGroup.add(shelfGlow);

  // ===========================================================================
  // 阶段 3：室内体积光尘埃与微霜漂浮粒子（85 颗，营造静谧空气纵深感）
  // ===========================================================================
  const dustCount = 85;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeeds = [];
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 26;
    dustPos[i * 3 + 1] = 0.6 + Math.random() * 5.6;
    dustPos[i * 3 + 2] = -4.2 + Math.random() * 7.6;
    dustSeeds.push({
      bx: dustPos[i * 3],
      by: dustPos[i * 3 + 1],
      bz: dustPos[i * 3 + 2],
      spd: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xeef6ff,
    size: 0.14,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const roomDust = new THREE.Points(dustGeo, dustMat);
  group.add(roomDust);

  // ===========================================================================
  // 阶段 1 & 4：权威出口传送门（H.buildPortalsFromMeta）与 5 大深度微交互
  // ===========================================================================
  const portalBuild = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      parlor: { x: -12.8, z: 0.4, spawnX: -10.8, spawnZ: 0.6, radius: 1.9, color: 0xfde68a },
      ice_palace_mind: { x: 0.0, z: -2.1, spawnX: 0.0, spawnZ: 0.3, radius: 1.85, color: 0x7dd3fc },
      hallway: { x: 12.8, z: 0.4, spawnX: 10.8, spawnZ: 0.6, radius: 1.9, color: 0x93c5fd },
    },
    SCENE_META.walkBounds
  );
  portalBuild.markers.forEach((m) => floorMarkers.push(m));

  // 微交互运行态（全部驱动真实可见的 3D 几何 / Shader / 光照 / 粒子变化！）
  const state = {
    elapsed: 0,
    // 1. 霜花镜冰晶涟漪与北境雪花阵
    mirrorRippleEnergy: 0.0,
    mirrorStoryIdx: 0,
    // 2. 书桌四维日记与魔法台灯（false = 暖光阅读，true = 全息魔纹星图投影）
    starMapActive: false,
    starMapBlend: 0.0,
    diaryFlipPulse: 0.0,
    diaryIdx: 0,
    // 3. 飘窗冰蓝丝绒双开窗帘（初始微微打开 0.72，可丝滑全开 1.0 ↔ 合拢 0.05）
    curtainOpenTarget: 1.0,
    curtainOpen: 0.85,
    // 4. 枕边爱丽丝信笺
    letterGlow: 0.0,
    letterIdx: 0,
    // 5. 姐妹小礼物展示架与水晶雪球
    giftShowcaseGlow: 0.0,
    globeShake: 0.0,
    giftIdx: 0,
  };

  const MIRROR_QUOTES = [
    '霜纹银钮轻震，落地镜漾起北境冰蓝涟漪——六角雪花光阵在虚空中缓缓舒展，倒映着两个世界的灵魂。',
    '镜面极光流转如水银般轻颤，清冽魔力顺着霜花银框荡开，仿佛冰晶宫殿在镜海深处轻声呼唤。',
    '点点霜晶自镜渊涌出旋舞，希尔维亚指尖掠过寒光：「这一世，我要用这股力量守住所有珍视之人。」',
  ];

  const DIARY_ENTRIES = [
    '魔导台灯切换至【全息星图模式】！书桌上空浮现旋转的三维魔纹星环，四维日记自动翻至《极北冰水魔导构式 · 卷三》。',
    '冰蓝星辰连线在空中明灭流转，羽毛笔轻颤记下今日心得：「魔力回路越贴近自然韵律，咏唱便越从容优雅。」',
    '魔导台灯转回【柔和暖金阅读灯】，星图缓缓收束回蓝宝石晶核中，只留一盏温馨烛辉与淡淡红茶香气。',
  ];

  const ALICE_LETTERS = [
    '信笺悬起泛出淡紫蓝风铃草微光——爱丽丝歪歪扭扭却认真的字迹：「希尔姐姐！我把花园里最蓝的风铃草夹进来啦，睡前闻一闻就不怕噩梦了哦！」',
    '信页间散出几片微光花瓣——「今天贝蒂姐姐监督我背礼仪课，我偷偷在笔记本角落画了穿冰蓝礼服的希尔姐姐，超像冰雪小公主！」',
    '火漆印泛着柔和蓝晕——「姐姐如果晚上偷偷看魔导书熬夜，明天早茶我就把你的草莓松饼抢走一半！要乖乖早点休息呀——爱丽丝留。」',
    '干风铃草随魔力微微摇曳——「等冬天落大雪的时候，希尔姐姐陪我和贝蒂在花园堆一只戴蝴蝶结的大雪人好不好？」',
  ];

  const SISTER_GIFTS = [
    '迷你水晶雪球轻轻摇动，球内银白雪花纷飞起舞——这是贝蒂在希尔维亚六岁生辰亲手挑的星夜礼堂音乐雪球。',
    '展示架亮起柔暖微光——爱丽丝在雨后花园采来封存的风铃草标本瓶，瓶签上写着「永不凋谢的晴天蓝」。',
    '手工冰蓝丝绸发带礼盒泛起绸缎光泽——两姐妹凑零花钱在王都丝坊定制的银边发带，还附赠了一卷藕粉色备带。',
    '雪瓷白猫摆件的小金铃叮铃作响——贝蒂笑称它慵懒眯眼晒太阳的模样，简直和想过悠闲生活的希尔维亚一模一样。',
  ];

  function addInteractiveMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    floorMarkers.push(m);
  }

  addInteractiveMarker(-2.3, -1.7, 0x7dd3fc);
  addInteractiveMarker(5.2, -1.4, 0x93c5fd);
  addInteractiveMarker(8.8, -1.8, 0xfde68a);
  addInteractiveMarker(-6.4, -1.4, 0xc4b5fd);
  addInteractiveMarker(10.6, -1.2, 0xfde68a);

  const curtainInteractable = {
    id: 'bay_curtain',
    label: '掀开飘窗冰蓝丝绒窗帘',
    prompt: '按 [E] 合拢飘窗冰蓝丝绒窗帘',
    x: 8.8,
    z: -1.8,
    radius: 2.05,
    onInteract(api) {
      state.curtainOpenTarget = state.curtainOpenTarget > 0.5 ? 0.0 : 1.0;
      const opening = state.curtainOpenTarget > 0.5;
      curtainInteractable.prompt = opening
        ? '按 [E] 合拢飘窗冰蓝丝绒窗帘'
        : '按 [E] 掀开飘窗冰蓝丝绒窗帘';
      api.playSfx('wind');
      api.triggerAtmospherePulse({
        color: opening ? 0xdbeafe : 0xffd7a8,
        intensity: opening ? 3.8 : 2.2,
        x: 8.8,
        y: 3.4,
        z: -3.4,
      });
      api.notify(
        opening
          ? '冰蓝丝绒窗帘缓缓拉开，窗外雪松庭院与斜射室内的丁达尔天光洒满飘窗软榻。'
          : '丝绒窗帘轻柔合拢，挡住窗外寒风与雪影，房间沉入私密静谧的暖银微光之中。',
        3600
      );
    },
  };

  const deskInteractable = {
    id: 'magic_desk_lamp',
    label: '书桌四维日记与魔法台灯',
    prompt: '按 [E] 开启魔法台灯·展开悬浮全息星图',
    x: 5.2,
    z: -1.4,
    radius: 1.95,
    onInteract(api) {
      state.starMapActive = !state.starMapActive;
      state.diaryFlipPulse = 1.0;
      api.playSfx('magic');
      if (state.starMapActive) {
        deskInteractable.prompt = '按 [E] 切回暖金阅读灯·收起全息星图';
        const msg = DIARY_ENTRIES[state.diaryIdx % 2];
        state.diaryIdx = (state.diaryIdx + 1) % 2;
        api.triggerAtmospherePulse({ color: 0x60a5fa, intensity: 4.8, x: 5.2, y: 2.8, z: -2.6 });
        api.notify(msg, 4000);
      } else {
        deskInteractable.prompt = '按 [E] 开启魔法台灯·展开悬浮全息星图';
        api.triggerAtmospherePulse({ color: 0xffd28a, intensity: 3.0, x: 5.2, y: 2.2, z: -2.6 });
        api.notify(DIARY_ENTRIES[2], 3600);
      }
    },
  };

  const interactables = [
    {
      id: 'frost_mirror_ripple',
      label: '霜花镜·冰晶涟漪投影',
      prompt: '按 [E] 触碰霜纹银钮·激发冰晶涟漪投影',
      x: -2.3,
      z: -1.7,
      radius: 1.9,
      onInteract(api) {
        mirrorShaderMat.uniforms.uRippleTime.value = state.elapsed;
        state.mirrorRippleEnergy = 1.0;
        const msg = MIRROR_QUOTES[state.mirrorStoryIdx % MIRROR_QUOTES.length];
        state.mirrorStoryIdx++;
        api.playSfx('crystal');
        api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.2, x: 0, y: 2.8, z: -3.2 });
        api.notify(msg, 4200);
      },
    },
    deskInteractable,
    curtainInteractable,
    {
      id: 'alice_letter',
      label: '查看枕边爱丽丝夹着风铃草的信笺',
      prompt: '按 [E] 查看枕边爱丽丝的风铃草信笺',
      x: -6.4,
      z: -1.4,
      radius: 1.95,
      onInteract(api) {
        state.letterGlow = 1.0;
        const msg = ALICE_LETTERS[state.letterIdx % ALICE_LETTERS.length];
        state.letterIdx++;
        api.playSfx('paper');
        api.triggerAtmospherePulse({ color: 0xa5b4fc, intensity: 3.4, x: -6.4, y: 1.8, z: -2.5 });
        api.notify(msg, 4400);
      },
    },
    {
      id: 'sister_gifts_shelf',
      label: '赏玩贝蒂与爱丽丝的小礼物架',
      prompt: '按 [E] 摇动水晶雪球·赏玩姐妹礼物架',
      x: 10.6,
      z: -1.2,
      radius: 1.95,
      onInteract(api) {
        state.giftShowcaseGlow = 1.0;
        state.globeShake = 1.0;
        const msg = SISTER_GIFTS[state.giftIdx % SISTER_GIFTS.length];
        state.giftIdx++;
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.6, x: 11.4, y: 2.4, z: -3.6 });
        api.notify(msg, 4400);
      },
    },
  ];

  // 辅助色彩对象（零帧内 GC 分配）
  const cTopDawn = new THREE.Color(0x3b78d8);
  const cMidDawn = new THREE.Color(0x9ac8f6);
  const cHorDawn = new THREE.Color(0xf4ece6);
  const cTopDusk = new THREE.Color(0x262958);
  const cMidDusk = new THREE.Color(0xa64b5c);
  const cHorDusk = new THREE.Color(0xffb36c);
  const cTopNight = new THREE.Color(0x091026);
  const cMidNight = new THREE.Color(0x16254a);
  const cHorNight = new THREE.Color(0x2a3f70);
  const tmpTop = new THREE.Color();
  const tmpMid = new THREE.Color();
  const tmpHor = new THREE.Color();
  const colLampWarm = new THREE.Color(0xffcf82);
  const colLampHolo = new THREE.Color(0x38bdf8);
  const tmpLampCol = new THREE.Color();

  // ===========================================================================
  // 实时动画与昼夜/天气/微交互联动循环
  // ===========================================================================
  function update(dt, elapsed, env) {
    state.elapsed = elapsed;
    const sun = env.sunFactor || 0;
    const dusk = env.duskFactor || 0;
    const night = env.nightFactor || 0;
    const flash = env.lightningFlash || 0;
    const wind = env.windStrength || 0.22;
    const fog = env.fogDensity || 0;

    // 1. 地面出口与交互标记呼吸浮沉
    for (let i = 0; i < floorMarkers.length; i++) {
      floorMarkers[i].update(elapsed);
    }

    // 2. 水晶吊灯与壁灯根据昼夜智能明暗
    const interiorGlow = 0.72 + dusk * 0.45 + night * 0.65 + fog * 0.2;
    mainChandelier.setBoost(interiorGlow);
    mainChandelier.update(elapsed);
    for (let i = 0; i < sideChandeliers.length; i++) {
      sideChandeliers[i].setBoost(interiorGlow * 0.92);
      sideChandeliers[i].update(elapsed);
    }
    westWarmLight.intensity = (1.3 + dusk * 0.7 + night * 0.9) * (0.95 + 0.05 * Math.sin(elapsed * 5.2));
    bedWarmLight.intensity = (1.1 + dusk * 0.8 + night * 1.1) * (0.96 + 0.04 * Math.sin(elapsed * 6.4));
    bedLampShadeMat.emissiveIntensity = 0.85 + dusk * 0.65 + night * 0.9;
    for (let i = 0; i < wallSconceFlames.length; i++) {
      const sc = wallSconceFlames[i];
      const fl = 0.93 + 0.07 * Math.sin(elapsed * 7.8 + sc.phase);
      sc.bulbMat.emissiveIntensity = (1.1 + dusk * 0.7 + night * 1.1) * fl;
      sc.haloMat.opacity = Math.min(0.88, (0.34 + dusk * 0.24 + night * 0.34) * fl);
    }

    // 3. [创意亮点①] 霜花落地镜 GLSL Shader + 3D 北境六角雪花光阵 + 霜晶粒子流
    state.mirrorRippleEnergy = Math.max(0, state.mirrorRippleEnergy - dt * 0.22);
    const rE = state.mirrorRippleEnergy;
    mirrorShaderMat.uniforms.uTime.value = elapsed;
    mirrorShaderMat.uniforms.uRippleBoost.value = rE;
    mirrorShaderMat.uniforms.uDusk.value = dusk;
    mirrorShaderMat.uniforms.uNight.value = night;
    mirrorShaderMat.uniforms.uSun.value = sun;
    mirrorShaderMat.uniforms.uLightning.value = flash;

    // 霜纹银钮浮沉旋转（激发时急速闪亮）
    frostKnobGem.rotation.y = elapsed * (1.2 + rE * 5.5);
    frostKnobGem.position.y = 1.18 + Math.sin(elapsed * 2.8) * 0.045 - rE * 0.04;
    frostKnobGemMat.emissiveIntensity = 0.7 + Math.sin(elapsed * 3.0) * 0.2 + rE * 2.2;

    // 镜前 3D 六角雪花光阵缓缓展开旋转
    const sigilScale = 0.35 + Math.pow(rE, 0.55) * 0.85;
    snowSigilGroup.scale.setScalar(sigilScale);
    sigilOuterRing.rotation.z = elapsed * 0.55 + rE * 1.4;
    snowBranches.rotation.z = -elapsed * (0.75 + rE * 1.6);
    sigilRingMat.opacity = rE * 0.78;
    sigilSpokeMat.opacity = rE * 0.9;
    mirrorRugMat.emissiveIntensity = 0.26 + night * 0.35 + rE * 1.25;
    mirrorCrystalL.mat.emissiveIntensity = 0.5 + night * 0.35 + rE * 1.4;
    mirrorCrystalR.mat.emissiveIntensity = 0.5 + night * 0.35 + rE * 1.4;
    mirrorLight.intensity = 1.25 + night * 0.75 + rE * 3.4 + flash * 1.6;

    // 霜晶粒子绕镜旋升
    const mpArr = mpGeo.attributes.position.array;
    const mpSpdMult = 1.0 + rE * 3.2;
    for (let i = 0; i < mirrorParticleCount; i++) {
      const s = mpSeeds[i];
      s.y += dt * s.spd * 0.42 * mpSpdMult;
      if (s.y > 4.9) s.y = 0.3;
      const a = s.ang + elapsed * (0.35 + rE * 1.4);
      const rad = s.rad * (0.85 + rE * 0.38);
      mpArr[i * 3] = Math.cos(a) * rad;
      mpArr[i * 3 + 1] = s.y;
      mpArr[i * 3 + 2] = 0.3 + Math.sin(a + s.phase) * 0.55 + rE * 0.45;
    }
    mpGeo.attributes.position.needsUpdate = true;
    mpMat.opacity = 0.34 + night * 0.2 + rE * 0.52;
    mpMat.size = 0.18 + rE * 0.14;

    // 4. [创意亮点②] 书桌魔导台灯 + 悬浮旋转 3D 全息魔纹星图 + 翻页四维日记 + 热茶蒸汽
    const targetHolo = state.starMapActive ? 1.0 : 0.0;
    state.starMapBlend += (targetHolo - state.starMapBlend) * (1 - Math.exp(-dt * 4.2));
    const hb = state.starMapBlend;

    tmpLampCol.copy(colLampWarm).lerp(colLampHolo, hb);
    deskLampLight.color.copy(tmpLampCol);
    deskLampLight.intensity = (1.6 + night * 0.7 + dusk * 0.4) * (1.0 + hb * 0.95);
    deskLampCoreMat.emissive.copy(tmpLampCol);
    deskLampCoreMat.emissiveIntensity = 1.65 + hb * 1.6 + Math.sin(elapsed * 4.2) * 0.18;
    deskLampCore.rotation.y = elapsed * (0.8 + hb * 2.2);
    deskLampHoodMat.emissiveIntensity = 0.25 + hb * 0.95;

    // 悬浮全息魔纹星图平滑展开与多层立体公转
    starMapGroup.visible = hb > 0.015;
    if (starMapGroup.visible) {
      starMapGroup.position.y = 2.05 + hb * 0.55 + Math.sin(elapsed * 1.9) * 0.06;
      starMapGroup.scale.setScalar(0.18 + hb * 0.82);
      holoDisc.rotation.z = elapsed * 0.45;
      orbitRingA.rotation.y = elapsed * 0.65;
      orbitRingA.rotation.x = 0.45 + Math.sin(elapsed * 0.7) * 0.14;
      orbitRingB.rotation.y = -elapsed * 0.92;
      orbitRingC.rotation.z = elapsed * 1.25;
      holoRingMat1.opacity = hb * 0.68;
      holoOrbitMat.opacity = hb * 0.74;
      starNodeMat.opacity = hb * (0.82 + 0.18 * Math.sin(elapsed * 4.5));
      edgeMat.opacity = hb * 0.62;
      hdMat.opacity = hb * 0.85;

      const hdArr = hdGeo.attributes.position.array;
      for (let i = 0; i < holoDustCount; i++) {
        const d = hdSeeds[i];
        d.y += dt * d.spd * 0.65;
        if (d.y > 0.95) d.y = -0.85;
        const a = d.a + elapsed * 0.85;
        hdArr[i * 3] = Math.cos(a) * d.r;
        hdArr[i * 3 + 1] = d.y;
        hdArr[i * 3 + 2] = Math.sin(a) * d.r;
      }
      hdGeo.attributes.position.needsUpdate = true;
    }

    // 四维日记翻页与羽毛笔轻颤
    if (state.diaryFlipPulse > 0.001) {
      state.diaryFlipPulse = Math.max(0, state.diaryFlipPulse - dt * 1.45);
      flipPagePivot.rotation.z = Math.sin(state.diaryFlipPulse * Math.PI) * 2.65;
      quillPivot.rotation.z = Math.sin(elapsed * 22) * state.diaryFlipPulse * 0.16;
    } else {
      flipPagePivot.rotation.z = 0;
      quillPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.025;
    }

    // 白瓷热茶袅袅蒸汽循环上升
    for (let i = 0; i < steamWisps.length; i++) {
      const st = steamWisps[i];
      const t = (elapsed * 0.28 + st.offset) % 1.0;
      st.sp.position.set(
        -0.72 + Math.sin(t * 6.2 + i) * 0.06,
        1.28 + t * 0.72,
        0.32 + Math.cos(t * 5.0 + i) * 0.04
      );
      const sc = 0.14 + t * 0.34;
      st.sp.scale.set(sc, sc * 1.25, 1);
      st.sMat.opacity = Math.sin(t * Math.PI) * 0.26;
    }

    // 5. 飘窗与花窗双开丝绒窗帘滑动动画 + 窗外昼夜天空/飘雪 + 丁达尔体积光束
    state.curtainOpen += (state.curtainOpenTarget - state.curtainOpen) * (1 - Math.exp(-dt * 4.5));
    const openFrac = state.curtainOpen; // 0 = 合拢，1 = 完全掀开

    // 计算当前窗外昼夜融合色
    tmpTop.copy(cTopDawn).lerp(cTopDusk, dusk).lerp(cTopNight, night);
    tmpMid.copy(cMidDawn).lerp(cMidDusk, dusk).lerp(cMidNight, night);
    tmpHor.copy(cHorDawn).lerp(cHorDusk, dusk).lerp(cHorNight, night);
    const shaftColor = dusk > 0.45 ? 0xffbe82 : night > 0.5 ? 0x7dd3fc : 0xfff0d4;
    const baseShaftOp = (0.11 + sun * 0.14 + dusk * 0.16 + night * 0.1 + flash * 0.26) * (0.14 + openFrac * 0.86);

    for (let i = 0; i < animatedWindows.length; i++) {
      const win = animatedWindows[i];
      win.skyShaderMat.uniforms.uTop.value.copy(tmpTop);
      win.skyShaderMat.uniforms.uMid.value.copy(tmpMid);
      win.skyShaderMat.uniforms.uHor.value.copy(tmpHor);
      win.skyShaderMat.uniforms.uNight.value = night;
      win.skyShaderMat.uniforms.uLightning.value = flash;
      win.skyShaderMat.uniforms.uTime.value = elapsed;

      // 双开窗帘真实水平收缩与外移（合拢时无缝覆盖，掀开时优雅收拢于两侧束带处），叠加微风呼吸摆动
      const panelScaleX = 1.01 - openFrac * 0.72;
      const sway = Math.sin(elapsed * (1.4 + wind * 2.4) + i * 1.7) * (0.015 + wind * 0.03);
      win.curtainL.scale.x = panelScaleX;
      win.curtainR.scale.x = panelScaleX;
      win.curtainL.rotation.z = sway;
      win.curtainR.rotation.z = -sway;

      // 白纱帘轻风浮动
      win.sheerL.position.x = -win.width * (0.25 + openFrac * 0.14);
      win.sheerR.position.x = win.width * (0.25 + openFrac * 0.14);
      win.sheerL.scale.x = 1.0 - openFrac * 0.36;
      win.sheerR.scale.x = 1.0 - openFrac * 0.36;
      win.sheerL.rotation.y = sway * 2.5;
      win.sheerR.rotation.y = -sway * 2.5;

      // 棱镜挂坠慢旋反光
      win.prism.rotation.y = elapsed * 1.1 + i;

      // 丁达尔体积光束与飘窗天光联动
      win.shaft.setState(shaftColor, baseShaftOp, elapsed);
      if (win.windowLight) {
        win.windowLight.color.setHex(shaftColor);
        win.windowLight.intensity = (0.55 + sun * 1.5 + dusk * 1.35 + night * 0.8 + flash * 3.0) * (0.18 + openFrac * 0.82);
      }

      // 窗外景深飘雪更新
      const sArr = win.snGeo.attributes.position.array;
      for (let k = 0; k < win.snVel.length; k++) {
        const v = win.snVel[k];
        sArr[k * 3] += (-0.28 - wind * 0.85) * dt + Math.sin(elapsed * 2.0 + v.phase) * 0.16 * dt;
        sArr[k * 3 + 1] -= v.vy * (0.8 + wind * 0.7) * dt;
        if (sArr[k * 3 + 1] < win.baseY - 0.1) {
          sArr[k * 3 + 1] = win.baseY + win.height + 0.15;
          sArr[k * 3] = (Math.random() - 0.5) * (win.width + 0.6);
        }
        if (sArr[k * 3] < -(win.width * 0.5 + 0.4)) sArr[k * 3] = win.width * 0.5 + 0.3;
      }
      win.snGeo.attributes.position.needsUpdate = true;
    }

    // 6. 公主床帷幔微风呼吸 + 爱丽丝信笺悬浮微光与风铃草花瓣光粒
    for (let i = 0; i < canopyCurtains.length; i++) {
      const cc = canopyCurtains[i];
      cc.drape.rotation.z = Math.sin(elapsed * 1.15 + cc.phase) * (0.012 + wind * 0.02);
      cc.sheerVeil.rotation.z = Math.cos(elapsed * 1.5 + cc.phase) * (0.025 + wind * 0.035);
    }

    state.letterGlow = Math.max(0, state.letterGlow - dt * 0.34);
    const lg = state.letterGlow;
    letterPivot.position.y = 1.13 + Math.sin(lg * Math.PI) * 0.28 + Math.sin(elapsed * 2.2) * 0.015;
    letterPivot.rotation.x = lg * 0.36;
    letterMat.emissiveIntensity = 0.14 + lg * 0.95;
    letterHaloMat.opacity = 0.16 + lg * 0.65;
    petalBurstMat.opacity = lg * 0.88;
    for (let i = 0; i < petalBurstSprites.length; i++) {
      const p = petalBurstSprites[i];
      const prog = 1.0 - lg;
      const a = p.ang + elapsed * p.spd * 1.6;
      const r = p.rad * (0.5 + prog * 1.85);
      p.sp.position.set(Math.cos(a) * r, 0.08 + prog * 0.85, Math.sin(a) * r);
    }

    // 7. 姐妹礼物架微光与迷你水晶雪球摇动生雪
    state.giftShowcaseGlow = Math.max(0, state.giftShowcaseGlow - dt * 0.28);
    state.globeShake = Math.max(0, state.globeShake - dt * 0.52);
    const gg = state.giftShowcaseGlow;
    const gs = state.globeShake;
    shelfGlowMat.opacity = 0.18 + night * 0.18 + gg * 0.68;
    snowGlobePivot.rotation.z = Math.sin(elapsed * 26.0) * gs * 0.24;
    snowGlobePivot.rotation.y += dt * (0.35 + gs * 5.2);

    const gsArr = gsGeo.attributes.position.array;
    for (let i = 0; i < globeSnowCount; i++) {
      const s = gsSeeds[i];
      if (gs > 0.1) {
        s.a += dt * (3.5 + gs * 6.0);
        s.y = 0.22 + ((s.y - 0.22 + dt * s.spd * 0.9) % 0.36);
      } else {
        s.y -= dt * 0.08;
        if (s.y < 0.2) s.y = 0.2;
      }
      const rr = s.r * (0.45 + gs * 0.65);
      gsArr[i * 3] = Math.cos(s.a) * rr;
      gsArr[i * 3 + 1] = s.y;
      gsArr[i * 3 + 2] = Math.sin(s.a) * rr;
    }
    gsGeo.attributes.position.needsUpdate = true;

    // 8. 室内漂浮体积浮尘光粒缓缓游弋
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const d = dustSeeds[i];
      dArr[i * 3] = d.bx + Math.sin(elapsed * d.spd + d.phase) * 0.55;
      dArr[i * 3 + 1] = d.by + Math.cos(elapsed * d.spd * 0.8 + d.phase) * 0.35;
      dArr[i * 3 + 2] = d.bz + Math.sin(elapsed * 0.4 + d.phase * 1.3) * 0.3;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = (0.24 + openFrac * 0.24 + night * 0.12) * (0.9 + 0.1 * Math.sin(elapsed * 1.7));

    // 9. 执行挂载的额外动态更新器
    for (let i = 0; i < updatables.length; i++) {
      updatables[i](dt, elapsed, env);
    }
  }

  function dispose() {
    updatables.length = 0;
    floorMarkers.length = 0;
    tracker.dispose();
  }

  return {
    group,
    portals: portalBuild.portals,
    spawns: portalBuild.spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["ownroom"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["ownroom"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/ownroom/far.js
 * 公爵府 · 希尔维亚的房间（ownroom）远景层精修
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心打磨：
 * - R1 实景透窗与远景深度：
 *   1. 无损探测 ownroom.js 左右观景窗后的旧遮光箱、纯色天空背板与低模圆锥松，记录 restorers 于 dispose() 100% 复原；
 *   2. 补建深石雕花窗洞内壁、外窗台与双层哥特窗肋，赋予多角度真立体窗洞纵深；
 *   3. 在 z < BACK_Z - 1.2 精准挂载微弧全景画幅 assets/world3d/backdrops/ownroom_far.webp，
 *      经投影校准使左花窗正对覆雪回廊与雪松玫瑰园、右飘窗正对白玫瑰花拱与雪峰公爵城堡，零穿墙零漏边；
 *   4. 窗外 z ∈ [-6.55, -8.95] 增建雪瓷小阳台栏杆、冰玫瑰藤蔓花艺、多层柔和雪松景深与冷雾大气薄层。
 * - R7 体积光尘与动态呼吸（零每帧 GC）：
 *   沿两扇观景窗斜洒室内的冰蓝/晨金体积光尘（H.createSunbeamDustMotes）、窗外轻雪与星芒微粒、
 *   窗框折射柔晕及穹顶散射天光，实时响应 dawn/dusk/night/wind/lightning 并与窗帘开合联动。
 */

const BACK_WALL_Z = -5.2;

// 与 ownroom.js 左右两扇实墙窗洞完全一致的精确几何规格
const SCENIC_WINDOWS = [
  { id: 'left_lancet', x: -3.8, width: 2.65, height: 4.35, baseY: 1.5, shaftAngleZ: -0.22 },
  { id: 'right_bay', x: 8.8, width: 3.25, height: 4.75, baseY: 1.2, shaftAngleZ: -0.26 },
];

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -8.5, maxX: 8.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ownroom_layer_far';

  // dispose() 时 100% 恢复 ownroom.js 既有网格可见性与材质状态
  const restorers = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prevVisible; });
  }

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  // ===========================================================================
  // 1. R1 无损探测 ownroom.js 后墙窗洞旧透视箱并实景开透窗（100% 可逆）
  // ===========================================================================
  const found = {
    oldSkyPlanes: [],
    oldDarkBoxes: [],
    oldBoxCones: [],
    windowPanes: [],
    curtainPanels: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 1a. 探测旧窗外透视箱内的天空 Shader 背板（z ≈ -8.6）
      if (
        gType === 'PlaneGeometry' &&
        tmpWorld.z < -7.4 &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uTop &&
        obj.material.uniforms.uHor
      ) {
        found.oldSkyPlanes.push(obj);
        return;
      }

      // 1b. 探测旧透视箱四面暗色遮光箱壁（color = 0x0f172a, z < -5.5）
      if (
        gType === 'BoxGeometry' &&
        tmpWorld.z < -5.5 &&
        obj.material &&
        obj.material.isMeshBasicMaterial &&
        obj.material.color &&
        obj.material.color.getHex() === 0x0f172a
      ) {
        found.oldDarkBoxes.push(obj);
        return;
      }

      // 1c. 探测旧透视箱内低模圆锥雪松（z < -6.8）
      if (gType === 'ConeGeometry' && tmpWorld.z < -6.8) {
        found.oldBoxCones.push(obj);
        return;
      }

      // 1d. 探测两扇窗内玻璃薄膜（微调通透度让全景画幅清晰剔透，dispose 复原）
      if (
        gType === 'PlaneGeometry' &&
        Math.abs(tmpWorld.z - (BACK_WALL_Z - 0.08)) < 0.12 &&
        obj.material &&
        obj.material.isMeshPhysicalMaterial &&
        Math.abs((params.height || 0) - 4.35) < 0.55
      ) {
        found.windowPanes.push(obj);
        return;
      }

      // 1e. 轻采样右侧飘窗丝绒窗帘父节点，用于室内光尘随窗帘开合柔和响应
      if (
        gType === 'CylinderGeometry' &&
        Math.abs(tmpWorld.z - (BACK_WALL_Z + 0.34)) < 0.18 &&
        tmpWorld.x > 6.5 &&
        tmpWorld.x < 11.2 &&
        obj.parent &&
        obj.parent.isGroup &&
        found.curtainPanels.indexOf(obj.parent) === -1
      ) {
        found.curtainPanels.push(obj.parent);
      }
    });
  }

  for (let i = 0; i < found.oldSkyPlanes.length; i++) hideTemporarily(found.oldSkyPlanes[i]);
  for (let i = 0; i < found.oldDarkBoxes.length; i++) hideTemporarily(found.oldDarkBoxes[i]);
  for (let i = 0; i < found.oldBoxCones.length; i++) hideTemporarily(found.oldBoxCones[i]);

  for (let i = 0; i < found.windowPanes.length; i++) {
    const mat = found.windowPanes[i].material;
    const prevOpacity = mat.opacity;
    const prevDepthWrite = mat.depthWrite;
    mat.opacity = 0.12;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    restorers.push(() => {
      mat.opacity = prevOpacity;
      mat.depthWrite = prevDepthWrite;
      mat.needsUpdate = true;
    });
  }

  // ===========================================================================
  // 2. 深石窗框内壁、雕花外窗台与后景哥特细棂（赋予双层立体窗洞视差）
  // ===========================================================================
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6effb,
    bumpMap: cloneRepeatMap(ashlarBump, 2, 3),
    bumpScale: 0.024,
    roughnessMap: cloneRepeatMap(ashlarRough, 2, 3),
    roughness: 0.56,
    metalness: 0.06,
  }));
  const extPorcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f6fe,
    bumpMap: cloneRepeatMap(marbleBump, 4, 2),
    bumpScale: 0.018,
    roughnessMap: cloneRepeatMap(marbleRough, 4, 2),
    roughness: 0.34,
    metalness: 0.08,
  }));
  const goldBeadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.26,
    metalness: 0.88,
  }));
  const silverTraceryMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe7f6,
    roughness: 0.22,
    metalness: 0.86,
  }));
  const snowDriftMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.12,
    roughness: 0.44,
    clearcoat: 0.45,
  }));

  for (let i = 0; i < SCENIC_WINDOWS.length; i++) {
    const win = SCENIC_WINDOWS[i];
    const midY = win.baseY + win.height * 0.5;
    const revDepth = 0.66;
    const revZ = BACK_WALL_Z - 0.36; // [-5.23 .. -5.89]

    // 深石砌窗洞左右内壁与顶底过梁
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.14, win.height + 0.16, revDepth));
    const leftRev = new THREE.Mesh(jambGeo, revealStoneMat);
    leftRev.position.set(win.x - win.width * 0.5 - 0.05, midY, revZ);
    const rightRev = new THREE.Mesh(jambGeo, revealStoneMat);
    rightRev.position.set(win.x + win.width * 0.5 + 0.05, midY, revZ);

    const headGeo = tracker.geo(new THREE.BoxGeometry(win.width + 0.26, 0.16, revDepth));
    const topRev = new THREE.Mesh(headGeo, revealStoneMat);
    topRev.position.set(win.x, win.baseY + win.height + 0.06, revZ);
    const botRev = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(win.width + 0.38, 0.18, revDepth + 0.18)),
      extPorcelainMat
    );
    botRev.position.set(win.x, win.baseY - 0.07, revZ - 0.06);

    // 窗台外沿积雪软垫条（呼应窗外冬日庄园雪景）
    const sillSnow = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(win.width + 0.16, 0.07, 0.26)),
      snowDriftMat
    );
    sillSnow.position.set(win.x, win.baseY + 0.04, BACK_WALL_Z - 0.62);

    // 外层雪银哥特拱肩细格（置于 z = -5.66 形成清晰双层窗棂视差，绝不遮挡中心景致）
    const outerArch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(win.width * 0.48, 0.055, 8, 24, Math.PI)),
      silverTraceryMat
    );
    outerArch.scale.set(1.0, 0.44, 0.7);
    outerArch.position.set(win.x, win.baseY + win.height - 0.36, BACK_WALL_Z - 0.64);

    const outerGoldLine = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(win.width - 0.08, 0.032, 0.045)),
      goldBeadMat
    );
    outerGoldLine.position.set(win.x, win.baseY + win.height * 0.78, BACK_WALL_Z - 0.64);

    group.add(leftRev, rightRev, topRev, botRev, sillSnow, outerArch, outerGoldLine);
  }

  // ===========================================================================
  // 3. 窗外微弧全景画幅 ownroom_far.webp（精准曲率与投影校准：零穿墙、零漏边）
  //    几何校核：width=46, curveRadius=82 => thetaMax=0.2805 rad =>
  //    弧端前凸 deltaZ = (1 - cos(0.2805)) * 82 = 3.21m；
  //    中心放置于 (9.48, 3.45, -12.8) =>
  //    弧端最前处 z = -9.59 < BACK_WALL_Z - 1.2 (-6.40)，留足 3.19m 立体阳台纵深。
  //    视角投影校核（hero camX=0）：
  //    - 左花窗（x=-3.8）投射至 u ∈ [0.14, 0.22], v ∈ [0.24, 0.74]（覆雪回廊、雪松与白玫瑰园）
  //    - 右飘窗（x=+8.8）投射至 u ∈ [0.51, 0.61], v ∈ [0.22, 0.74]（白玫瑰花拱、雪峰与公爵城堡尖顶）
  //    - 最极端机位（camX=±8.5）左右投影区间 [-10.32, +17.63] 完整落于弧幕 [-13.17, +32.13] 内
  // ===========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/ownroom_far.webp',
    fallbackType: 'alpine',
    width: 46,
    height: 12.4,
    curveRadius: 82,
    fog: true,
    opacity: 1.0,
    tint: 0xf4f8ff,
    edgeFade: false,
    emissiveIntensity: 0.48,
    parallax: 0.075,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(9.48, 3.45, -12.8);
  group.add(backdrop.group);

  // ===========================================================================
  // 4. 窗外雪瓷私人小阳台栏杆、冰玫瑰藤蔓与中远景雪松景深层（z ∈ [-6.55, -8.9]）
  //    严格 z < BACK_WALL_Z - 1.2 (-6.40)，高度精心退让窗洞中心视线，只框边不挡城！
  // ===========================================================================
  const balconyGroup = new THREE.Group();
  balconyGroup.name = 'ownroom_exterior_balcony_far';
  group.add(balconyGroup);

  const balconyY = 1.02; // 略低于右飘窗底沿(1.20)与左窗底沿(1.50)，栏杆扶手露出优雅雪瓷线条
  const balconyRailZ = -6.78;

  // 4a. 贯通左右两窗的雪瓷石砌小阳台甲板与扶手栏杆
  const deckMesh = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(20.6, 0.22, 1.32)),
    extPorcelainMat
  );
  deckMesh.position.set(2.5, balconyY - 0.12, -6.48);

  const railBase = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(20.2, 0.14, 0.2)),
    extPorcelainMat
  );
  railBase.position.set(2.5, balconyY + 0.06, balconyRailZ);

  const railTop = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(20.4, 0.11, 0.22)),
    extPorcelainMat
  );
  railTop.position.set(2.5, balconyY + 0.78, balconyRailZ);

  const railSnowCap = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(20.2, 0.055, 0.18)),
    snowDriftMat
  );
  railSnowCap.position.set(2.5, balconyY + 0.855, balconyRailZ);

  const railGoldFillet = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(20.3, 0.028, 0.24)),
    goldBeadMat
  );
  railGoldFillet.position.set(2.5, balconyY + 0.71, balconyRailZ);

  balconyGroup.add(deckMesh, railBase, railTop, railSnowCap, railGoldFillet);

  // LatheGeometry 车削雪瓷花瓶式栏杆立柱（InstancedMesh 高效合批）
  const balusterProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.054, 0.0),
    new THREE.Vector2(0.048, 0.07),
    new THREE.Vector2(0.032, 0.14),
    new THREE.Vector2(0.058, 0.26),
    new THREE.Vector2(0.052, 0.36),
    new THREE.Vector2(0.028, 0.48),
    new THREE.Vector2(0.046, 0.58),
    new THREE.Vector2(0.052, 0.64),
  ];
  const balusterGeo = tracker.geo(new THREE.LatheGeometry(balusterProfile, 10));
  const balusterXs = [];
  for (let bx = -7.2; bx <= 12.2; bx += 0.46) {
    balusterXs.push(bx);
  }
  const balusterInst = new THREE.InstancedMesh(balusterGeo, extPorcelainMat, balusterXs.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < balusterXs.length; i++) {
    dummy.position.set(balusterXs[i], balconyY + 0.12, balconyRailZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    balusterInst.setMatrixAt(i, dummy.matrix);
  }
  balusterInst.instanceMatrix.needsUpdate = true;
  balconyGroup.add(balusterInst);

  // 阳台主石柱、鎏金雪莲柱头与窗外暖微庭院琉璃灯球（零 PointLight，纯自发光+柔晕）
  const extLampCoreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffecc2 }));
  const extLampHalos = [];
  const pierXs = [-5.45, -2.15, 6.85, 10.75];
  const pierGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.96, 0.32));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.4, 0.1, 0.4));
  const lampOrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 1));
  const lampFinialGeo = tracker.geo(new THREE.ConeGeometry(0.12, 0.14, 6));

  for (let i = 0; i < pierXs.length; i++) {
    const px = pierXs[i];
    const pier = new THREE.Mesh(pierGeo, extPorcelainMat);
    pier.position.set(px, balconyY + 0.46, balconyRailZ);
    const cap = new THREE.Mesh(pierCapGeo, extPorcelainMat);
    cap.position.set(px, balconyY + 0.96, balconyRailZ);
    const orb = new THREE.Mesh(lampOrbGeo, extLampCoreMat);
    orb.position.set(px, balconyY + 1.14, balconyRailZ);
    const roof = new THREE.Mesh(lampFinialGeo, goldBeadMat);
    roof.position.set(px, balconyY + 1.29, balconyRailZ);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffe4a8,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(px, balconyY + 1.15, balconyRailZ + 0.05);
    halo.scale.set(1.35, 1.35, 1);
    extLampHalos.push(haloMat);
    balconyGroup.add(pier, cap, orb, roof, halo);
  }

  // 4b. 窗外冰玫瑰垂藤与雪白冰莲阳台花簇（紧贴两窗外框侧翼，浪漫框景绝不遮挡城堡主视线）
  const swayingFoliage = [];

  const vineSpecs = [
    { x: -5.05, y: 5.75, z: -6.58, w: 0.95, h: 2.35, style: 'wisteria', color: 0xe6f2ff, seed: 21 },
    { x: -2.55, y: 5.78, z: -6.58, w: 0.92, h: 2.15, style: 'ivy', color: 0xd9eef8, seed: 27 },
    { x: 7.22, y: 5.88, z: -6.58, w: 1.02, h: 2.45, style: 'wisteria', color: 0xe8f3ff, seed: 33 },
    { x: 10.38, y: 5.88, z: -6.58, w: 1.02, h: 2.35, style: 'ivy', color: 0xd9eef8, seed: 39 },
  ];
  for (let i = 0; i < vineSpecs.length; i++) {
    const vs = vineSpecs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vs.style,
      width: vs.w,
      height: vs.h,
      depth: 0.36,
      layers: 4,
      color: vs.color,
      swayAmp: 0.036,
      withShadow: false,
      seed: vs.seed,
    });
    vine.position.set(vs.x, vs.y, vs.z);
    balconyGroup.add(vine);
    swayingFoliage.push(vine);
  }

  // 阳台扶手侧翼冰玫瑰花簇（雪白/淡冰蓝调，严禁突兀亮玫红）
  const frostRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfcfdff,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.16,
    roughness: 0.48,
  }));
  const frostBudGeo = tracker.geo(new THREE.DodecahedronGeometry(0.085, 0));

  const planterXs = [-4.95, -2.65, 7.35, 10.25];
  for (let i = 0; i < planterXs.length; i++) {
    const px = planterXs[i];
    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.85,
      height: 0.62,
      depth: 0.65,
      layers: 5,
      color: 0xeef7ff,
      swayAmp: 0.024,
      withShadow: false,
      seed: 61 + i * 13,
    });
    bloom.position.set(px, balconyY + 0.82, balconyRailZ - 0.05);
    balconyGroup.add(bloom);
    swayingFoliage.push(bloom);

    for (let r = -1; r <= 1; r++) {
      const bud = new THREE.Mesh(frostBudGeo, frostRoseMat);
      bud.position.set(px + r * 0.18, balconyY + 1.08 + (r === 0 ? 0.08 : 0), balconyRailZ + 0.06);
      balconyGroup.add(bud);
    }
  }

  // 4c. 阳台外侧中远景多层覆雪松冠（替换原粗糙圆锥树，放于窗洞外翼 z=-8.3~-8.9，创造左右移动视差）
  const snowPineCanopies = [
    { x: -6.35, y: 3.15, z: -8.35, w: 2.55, h: 4.1, seed: 81 },
    { x: -1.45, y: 2.95, z: -8.65, w: 2.35, h: 3.8, seed: 87 },
    { x: 5.95, y: 3.25, z: -8.55, w: 2.6, h: 4.2, seed: 93 },
    { x: 11.75, y: 3.35, z: -8.35, w: 2.75, h: 4.35, seed: 99 },
  ];
  for (let i = 0; i < snowPineCanopies.length; i++) {
    const sp = snowPineCanopies[i];
    const pine = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: sp.w,
      height: sp.h,
      depth: 1.8,
      layers: 6,
      color: 0xe8f3ff,
      swayAmp: 0.022,
      withShadow: false,
      seed: sp.seed,
    });
    pine.position.set(sp.x, sp.y, sp.z);
    balconyGroup.add(pine);
    swayingFoliage.push(pine);
  }

  // ===========================================================================
  // 5. 窗外冷雾薄层 Shader（z = -6.58，严格 < BACK_WALL_Z - 1.2）
  //    衔接真实雪瓷阳台与远景雪峰画幅，随昼夜柔化为晨蓝 / 暮紫金 / 霜夜蓝
  // ===========================================================================
  const extMistMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xc2e2ff) },
      uMistOpacity: { value: 0.14 },
      uLightning: { value: 0.0 },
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
      uniform float uMistOpacity;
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
        float drift = noise(vec2(vUv.x * 5.5 + uTime * 0.075, vUv.y * 3.0));
        float band = smoothstep(0.92, 0.14, vUv.y) * smoothstep(0.02, 0.24, vUv.y) * (0.62 + 0.38 * drift);
        vec3 col = uMistColor + vec3(0.84, 0.93, 1.0) * uLightning * 0.58;
        float alpha = clamp(band * uMistOpacity + uLightning * 0.18, 0.0, 0.82);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const extMistPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(34, 9.8)),
    extMistMat
  );
  extMistPlane.position.set(2.5, 4.1, -6.58);
  group.add(extMistPlane);

  // ===========================================================================
  // 6. R7 沿窗斜洒体积光尘（H.createSunbeamDustMotes）+ 窗外飘雪星芒 + 窗框折射柔晕
  // ===========================================================================
  const moteHandles = [];
  const densityScale = isSoftware ? 0.65 : 1.0;

  // 6a. 沿左右两扇观景窗斜射入室的冰蓝/晨金体积光尘束
  for (let i = 0; i < SCENIC_WINDOWS.length; i++) {
    const win = SCENIC_WINDOWS[i];
    const midY = win.baseY + win.height * 0.5;
    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((i === 1 ? 64 : 50) * densityScale),
      width: win.width * 1.08,
      height: 4.8,
      depth: 3.1,
      colors: i === 0
        ? [0xbae6fd, 0xe0f2fe, 0xfff3cf, 0x7dd3fc]
        : [0xffe9b0, 0xfff8e6, 0xbae6fd, 0x93c5fd],
      size: i === 1 ? 22 : 20,
      opacity: 0.66,
      speed: 0.25,
      seed: 401 + i * 43,
    });
    beamMotes.group.position.set(
      win.x + Math.sin(win.shaftAngleZ) * 1.45,
      midY - 0.85,
      BACK_WALL_Z + 2.45
    );
    beamMotes.group.rotation.set(0.46, 0, win.shaftAngleZ);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.66, kind: 'interior' });
  }

  // 6b. 窗外远景柔和星芒光尘层（z = -8.4，严格在窗外）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(92 * densityScale),
    width: 24,
    height: 7.4,
    depth: 2.6,
    colors: [0xe0f2fe, 0x7dd3fc, 0xfff6d6, 0xc7d2fe],
    size: 24,
    opacity: 0.64,
    speed: 0.18,
    seed: 719,
  });
  extStarMotes.group.position.set(2.5, 4.15, -8.45);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.64, kind: 'exterior' });

  // 6c. 窗外柔和飘雪与冰晶星芒微粒（z ∈ [-6.55, -9.2]，覆盖双窗外侧纵深）
  const snowCount = Math.round(145 * densityScale);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  let rngState = 27491;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = -8.5 + nextRand() * 23.0;
    snowPos[i3 + 1] = 0.8 + nextRand() * 6.8;
    snowPos[i3 + 2] = -6.55 - nextRand() * 2.65;
    snowVel[i3] = -0.22 - nextRand() * 0.24;
    snowVel[i3 + 1] = -0.38 - nextRand() * 0.44;
    snowVel[i3 + 2] = (nextRand() - 0.5) * 0.08;
    snowPhase[i] = nextRand() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xeaf5ff,
    size: 0.28,
    transparent: true,
    opacity: 0.64,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const extSnowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(extSnowPoints);

  // 6d. 两扇观景窗洞折射柔晕精灵 + 高穹散射余光
  const windowGlows = [];
  for (let i = 0; i < SCENIC_WINDOWS.length; i++) {
    const win = SCENIC_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: i === 0 ? 0xbae6fd : 0xffe4b8,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(win.x, win.baseY + win.height * 0.52, BACK_WALL_Z - 0.14);
    sp.scale.set(win.width * 1.95, win.height * 1.32, 1);
    group.add(sp);
    windowGlows.push({ mat: spMat, phase: i * 1.9, isBay: i === 1 });
  }

  // ===========================================================================
  // 7. 零 GC 预分配色彩 scratch 与实时昼夜/天气/窗帘联动更新
  // ===========================================================================
  const colMistDawn = new THREE.Color(0xc4e2ff);
  const colMistDusk = new THREE.Color(0xc8a4d4);
  const colMistNight = new THREE.Color(0x3b65b2);

  const colSnowDawn = new THREE.Color(0xeef7ff);
  const colSnowDusk = new THREE.Color(0xffe6cc);
  const colSnowNight = new THREE.Color(0xc7e6ff);

  const colGlowDawn = new THREE.Color(0xe6f4ff);
  const colGlowDusk = new THREE.Color(0xffcfa0);
  const colGlowNight = new THREE.Color(0x7dd3fc);

  const tmpCol = new THREE.Color();

  function sampleCurtainOpenFraction() {
    if (found.curtainPanels.length > 0) {
      // ownroom.js 中 curtain.scale.x = 1.01 - openFrac * 0.72
      const sx = found.curtainPanels[0].scale.x;
      return THREE.MathUtils.clamp((1.01 - sx) / 0.72, 0.12, 1.0);
    }
    return 0.85;
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.24;
    const lightning = e.lightningFlash || 0;
    const openFrac = sampleCurtainOpenFraction();

    // 7a. 微弧全景画幅视差与昼夜调光
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -8.5, camMeta.maxX ?? 8.5);
    backdrop.update(elapsed, e, camX);
    if (backdrop.material) {
      backdrop.material.emissiveIntensity =
        0.44 + sun * 0.26 + dusk * 0.18 + night * 0.15 + lightning * 0.55;
    }

    // 7b. 窗外冷雾薄层 Shader
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.65);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.82);
    extMistMat.uniforms.uTime.value = elapsed;
    extMistMat.uniforms.uMistColor.value.copy(tmpCol);
    extMistMat.uniforms.uMistOpacity.value =
      0.11 + (e.fogDensity || 0) * 0.24 + dusk * 0.07 + night * 0.08;
    extMistMat.uniforms.uLightning.value = lightning;

    // 7c. 阳台外侧庭院小灯呼吸
    const lampLevel = 0.28 + dusk * 0.45 + night * 0.62;
    for (let i = 0; i < extLampHalos.length; i++) {
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 5.0 + i * 1.7);
      extLampHalos[i].opacity = Math.min(0.86, lampLevel * flk);
    }

    // 7d. 窗外冰玫瑰藤蔓与雪松微风摇曳
    for (let i = 0; i < swayingFoliage.length; i++) {
      swayingFoliage[i].update(elapsed + i * 0.45, e);
    }

    // 7e. 室内外体积光尘群（室内光尘随窗帘开合丝滑明暗）
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          uOp.value = Math.min(0.92, item.baseOpacity * (0.68 + night * 0.48 + dusk * 0.25 + sun * 0.16));
        } else {
          uOp.value = Math.min(0.92, uOp.value * (0.28 + openFrac * 0.72));
        }
      }
    }

    // 7f. 窗外轻雪与星芒粒子飘落
    tmpCol.copy(colSnowDawn);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.46);
    if (night > 0.01) tmpCol.lerp(colSnowNight, night * 0.55);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.88, 0.52 + night * 0.22 + dusk * 0.14 + lightning * 0.22);

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.62 + wind * 1.3;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.26) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.65 + ph) * 0.06) * safeDt;

      if (y < 0.75) y = 7.6;
      if (x < -8.6) x = 14.5;
      else if (x > 14.6) x = -8.5;
      if (z < -9.25) z = -6.55;
      else if (z > -6.52) z = -9.2;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 7g. 窗框折射柔晕呼吸
    tmpCol.copy(colGlowDawn);
    if (dusk > 0.01) tmpCol.lerp(colGlowDusk, dusk * 0.74);
    if (night > 0.01) tmpCol.lerp(colGlowNight, night * 0.78);
    const glowBase = (0.2 + sun * 0.14 + dusk * 0.16 + night * 0.11 + lightning * 0.36) * (0.3 + openFrac * 0.7);
    for (let i = 0; i < windowGlows.length; i++) {
      const wg = windowGlows[i];
      const pulse = 0.91 + 0.09 * Math.sin(elapsed * 2.0 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.72, glowBase * pulse);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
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
 * js/world3d/layers/ownroom/near.js
 * 公爵府 · 希尔维亚的房间（ownroom）近景框景、中景建筑精修与全接地阴影层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心打磨：
 * - R2 前景电影级移轴框景（严格 z = 4.45 > walkBounds.maxZ + 0.5，中央视野 x ∈ [-4.90, +4.90] 完全畅通）：
 *   三跨斜角雪瓷哥特拱廊（H.createExtrudedGothicArch）+ 贴合浅拱穹顶的曲线拱肩檐口 +
 *   皇家蓝金边天鹅绒垂坠床幔/窗帷（H.createDrapedFabricBanner）与鎏金束带流苏；
 * - R3 中景闺房解积木化：
 *   左右观景窗斜角哥特窗套与四叶草窗肋、克隆独立平铺 PBR 微浮雕（ashlar / marble）护墙板框线、
 *   连续石雕齿饰顶檐（InstancedMesh）、8 根壁柱精雕线脚与威斯特利亚银莲刺绣挂毯；
 * - R4 地坪修边、窗下柔光抛光反射面与全场景家具/柱脚/镜台/床脚/书桌全覆盖接触阴影（H.createContactShadowDecal）。
 */

const BACK_Z = -5.2;
const ROOM_HALF_W = 15.4;
const WALL_H = 7.0;
const VAULT_R = 16.2;
const VAULT_Z_SCALE = 0.13;
const VAULT_BASE_Y = WALL_H - 0.52;

function vaultArcY(x) {
  const ratio = Math.min(0.999, Math.abs(x) / VAULT_R);
  return VAULT_BASE_Y + VAULT_R * VAULT_Z_SCALE * Math.sqrt(Math.max(0, 1 - ratio * ratio));
}

function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ownroom_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -14,
    maxX: 14,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5 = 3.1），且位于中央地毯(z <= 3.05)之外
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.85, 4.45);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  // ===========================================================================
  // 共享雪瓷 / 冰银 / 香槟金 PBR 微浮雕材质谱（全量 tracker 托管）
  // ===========================================================================
  const mats = {
    porcelainRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecf3fc,
      bumpMap: cloneRepeatMap(ashlarBump, 2, 2),
      bumpScale: 0.024,
      roughnessMap: cloneRepeatMap(ashlarRough, 2, 2),
      roughness: 0.52,
      metalness: 0.06,
    })),
    porcelainFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6effb,
      bumpMap: cloneRepeatMap(ashlarBump, 12, 1),
      bumpScale: 0.028,
      roughnessMap: cloneRepeatMap(ashlarRough, 12, 1),
      roughness: 0.54,
      metalness: 0.06,
    })),
    marblePanel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f8fe,
      bumpMap: cloneRepeatMap(marbleBump, 2, 2),
      bumpScale: 0.018,
      roughnessMap: cloneRepeatMap(marbleRough, 2, 2),
      roughness: 0.26,
      metalness: 0.07,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe9f7,
      bumpMap: cloneRepeatMap(marbleBump, 3, 1),
      bumpScale: 0.022,
      roughnessMap: cloneRepeatMap(marbleRough, 3, 1),
      roughness: 0.32,
      metalness: 0.07,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.25,
      metalness: 0.88,
    })),
    antiqueGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc9a350,
      roughness: 0.34,
      metalness: 0.84,
    })),
    silverTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe6f5,
      roughness: 0.2,
      metalness: 0.9,
    })),
  };

  const swayingFabrics = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.4, { shape = 'oval', y = 0.009, rotY = 0, color = 0x101828 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // ===========================================================================
  // 1. R2 前景电影级移轴框景（z = frontArchZ = 4.45）
  //    中央主跨净口 x ∈ [-5.30, +5.30]，hero/near/props/far 四机位及双窗主视线完全通透！
  // ===========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'ownroom_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -10.56, width: 8.76, height: 7.18 },
    { x: 0.0, width: 10.6, height: 7.42 },
    { x: 10.56, width: 8.76, height: 7.18 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const sp = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: sp.width,
      height: sp.height,
      frameWidth: 0.44,
      depth: 0.48,
      springRatio: 0.62,
      color: 0xeaf2fc,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(sp.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联石柱接缝处增设雪瓷大理石线脚、银莲拱肩徽饰与鎏金环带（x = ±5.74）
  const coupledPierXs = [-5.74, 5.74];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.65, 0.62));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.24, 0.72));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.22, 0.24, 0.72));
  const seamGoldGeo = tracker.geo(new THREE.BoxGeometry(1.28, 0.065, 0.76));
  const spandrelGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marblePanel);
    shaft.position.set(px, 2.34, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.porcelainRelief);
    cap.position.set(px, 4.68, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 4.84, frontArchZ);
    const gem = new THREE.Mesh(spandrelGemGeo, mats.champagneGold);
    gem.scale.set(0.82, 1.35, 0.42);
    gem.position.set(px, 6.72, frontArchZ + 0.31);
    fgGroup.add(shaft, base, cap, goldBand, gem);
  }

  // 贴合 ownroom 浅拱弧顶曲线的前景拱肩檐口横梁（零穿顶、零悬空）
  const headerShape = new THREE.Shape();
  const hSteps = 26;
  const hHalfW = ROOM_HALF_W - 0.05;
  headerShape.moveTo(-hHalfW, 7.05);
  headerShape.lineTo(hHalfW, 7.05);
  for (let i = 0; i <= hSteps; i++) {
    const t = i / hSteps;
    const hx = hHalfW - t * (hHalfW * 2);
    headerShape.lineTo(hx, Math.max(7.16, vaultArcY(hx) + 0.06));
  }
  headerShape.closePath();

  const headerGeo = tracker.geo(new THREE.ExtrudeGeometry(headerShape, {
    depth: 0.56,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  }));
  headerGeo.translate(0, 0, -0.28);
  const headerMesh = new THREE.Mesh(headerGeo, mats.porcelainFrieze);
  headerMesh.position.set(0, 0, frontArchZ);
  const headerGoldLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(ROOM_HALF_W * 2 - 0.12, 0.075, 0.62)),
    mats.champagneGold
  );
  headerGoldLine.position.set(0, 7.04, frontArchZ);
  fgGroup.add(headerMesh, headerGoldLine);

  // 前景皇家蓝金边天鹅绒垂坠床幔/窗帷（紧贴前景拱柱内缘，鎏金束带流苏收腰）
  const fgCurtainZ = frontArchZ - 0.42;
  const fgCurtainConfigs = [
    { x: -14.54, w: 0.86, side: -1, phase: 0.3 },
    { x: -6.46, w: 0.88, side: 1, phase: 1.1 },
    { x: -5.08, w: 0.78, side: -1, phase: 1.9 }, // hero 左侧主框景垂幔（内缘 -4.69，床与窗全通透）
    { x: 5.08, w: 0.78, side: 1, phase: 2.7 },   // hero 右侧主框景垂幔（内缘 +4.69，完整让出右飘窗主视线）
    { x: 6.46, w: 0.88, side: -1, phase: 3.5 },
    { x: 14.54, w: 0.86, side: 1, phase: 4.3 },
  ];

  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.024, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.045, 0.22, 8));

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 4.92,
      primaryColor: '#163ea3',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.13,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 2.74, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.68);

    // 鎏金束带绳环、珍珠扣饰与垂坠金流苏
    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.14, 0.56, 1.0);
    tieRing.position.set(cc.x, 2.12, fgCurtainZ + 0.03);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.silverTrim);
    tieBoss.position.set(cc.x - cc.side * 0.28, 2.12, fgCurtainZ + 0.055);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.28, 1.93, fgCurtainZ + 0.055);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  }

  // 主跨与侧跨上角柔美皇家蓝丝绒斜挂垂幔（点缀上角景深，绝不遮挡吊灯、落地镜与双窗）
  [-10.56, 0.0, 10.56].forEach((bayX, bi) => {
    const dx = bayX === 0 ? 4.24 : 3.38;
    [-1, 1].forEach((side) => {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: 1.52,
        height: 0.66,
        primaryColor: '#163ea3',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.075,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(bayX + side * dx, 6.28, frontArchZ - 0.38);
      swag.rotation.z = side * 0.42;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.4 + (side > 0 ? 0.6 : 0), 0.32);
    });
  });

  // ===========================================================================
  // 2. R3 中景闺房解积木化：哥特窗套窗肋 + PBR 微浮雕护墙线脚 + 齿饰顶檐 + 银莲挂毯
  // ===========================================================================
  const midFacadeGroup = new THREE.Group();
  midFacadeGroup.name = 'ownroom_near_midground_facade';
  group.add(midFacadeGroup);

  // 2a. 左右两扇观景窗斜角哥特雪瓷窗套与四叶草窗肋（位于 z = -5.06，稳退于窗帘 z = -4.86 之后）
  const windowFrames = [
    { x: -3.8, y: 1.48, w: 2.64, h: 4.46, spring: 0.64 },
    { x: 8.8, y: 1.18, w: 3.24, h: 4.86, spring: 0.66 },
  ];
  for (let i = 0; i < windowFrames.length; i++) {
    const wf = windowFrames[i];
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: wf.w,
      height: wf.h,
      frameWidth: 0.16,
      depth: 0.14,
      springRatio: wf.spring,
      color: 0xeaf2fc,
      accentColor: 0xe8c776,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wf.x, wf.y, BACK_Z + 0.14);
    midFacadeGroup.add(winArch);

    // 雕花雪瓷窗台裙沿与香槟金细线脚
    const sillBead = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.56, 0.095, 0.24)),
      mats.marblePlinth
    );
    sillBead.position.set(wf.x, wf.y - 0.04, BACK_Z + 0.18);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.62, 0.028, 0.27)),
      mats.champagneGold
    );
    sillGold.position.set(wf.x, wf.y - 0.1, BACK_Z + 0.19);
    midFacadeGroup.add(sillBead, sillGold);
  }

  // 2b. 中央霜花镜上方半圆雕花雪瓷冠饰线脚（衔接壁柱 ±2.05 与镜顶皇冠）
  const mirrorCrownArch = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.75, 0.065, 10, 28, Math.PI)),
    mats.porcelainRelief
  );
  mirrorCrownArch.scale.set(1.0, 0.45, 0.7);
  mirrorCrownArch.position.set(0, 5.42, BACK_Z + 0.12);
  const mirrorCrownGold = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.62, 0.024, 8, 28, Math.PI)),
    mats.champagneGold
  );
  mirrorCrownGold.scale.set(1.0, 0.45, 0.7);
  mirrorCrownGold.position.set(0, 5.42, BACK_Z + 0.16);
  midFacadeGroup.add(mirrorCrownArch, mirrorCrownGold);

  // 2c. 连续雪瓷齿饰顶檐（InstancedMesh 覆及后墙与东西端墙，消除生硬直方顶角）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.13, 0.16));
    const placements = [];
    // 后墙齿饰
    for (let dx = -14.8; dx <= 14.8; dx += 0.54) {
      placements.push([dx, WALL_H - 0.34, BACK_Z + 0.26, 0]);
    }
    // 西、东端墙齿饰
    for (let dz = -4.6; dz <= 8.6; dz += 0.58) {
      placements.push([-ROOM_HALF_W + 0.24, WALL_H - 0.34, dz, Math.PI * 0.5]);
      placements.push([ROOM_HALF_W - 0.24, WALL_H - 0.34, dz, Math.PI * 0.5]);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.porcelainRelief, placements.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < placements.length; i++) {
      const [px, py, pz, ry] = placements[i];
      dummy.position.set(px, py, pz);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midFacadeGroup.add(dentilInst);
  }

  // 2d. PBR 微浮雕大理石护墙框线与鎏金角钉（后墙可见空段 + 东西侧墙）
  const dadoPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.028, 0));
  const backDadoXs = [-14.6, -12.25, -10.55, -8.55, -6.4, -3.8, 3.05, 5.2, 11.9, 14.6];
  for (let i = 0; i < backDadoXs.length; i++) {
    const dx = backDadoXs[i];
    const pw = Math.abs(dx) > 14.0 ? 0.96 : 1.32;
    const outer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, 0.96, 0.036)), mats.marblePlinth);
    outer.position.set(dx, 0.82, BACK_Z + 0.095);
    const inner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw - 0.14, 0.78, 0.044)), mats.marblePanel);
    inner.position.set(dx, 0.82, BACK_Z + 0.1);
    midFacadeGroup.add(outer, inner);

    const hx = (pw - 0.22) * 0.5;
    [[-hx, 0.31], [hx, 0.31], [-hx, -0.31], [hx, -0.31]].forEach(([ox, oy]) => {
      const pin = new THREE.Mesh(dadoPinGeo, mats.champagneGold);
      pin.position.set(dx + ox, 0.82 + oy, BACK_Z + 0.126);
      midFacadeGroup.add(pin);
    });
  }

  // 东西端墙大理石护墙浮雕板（严格避开拱门 z ∈ [-1.4, +2.2]）
  const sideDadoZs = [-3.95, -2.35, 3.05, 4.75];
  [-1, 1].forEach((side) => {
    const wx = side * (ROOM_HALF_W - 0.1);
    const pinX = side * (ROOM_HALF_W - 0.13);
    for (let i = 0; i < sideDadoZs.length; i++) {
      const dz = sideDadoZs[i];
      const outer = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.038, 0.96, 1.28)), mats.marblePlinth);
      outer.position.set(wx, 0.82, dz);
      const inner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.046, 0.78, 1.12)), mats.marblePanel);
      inner.position.set(wx, 0.82, dz);
      midFacadeGroup.add(outer, inner);

      [[-0.48, 0.31], [0.48, 0.31], [-0.48, -0.31], [0.48, -0.31]].forEach(([oz, oy]) => {
        const pin = new THREE.Mesh(dadoPinGeo, mats.champagneGold);
        pin.position.set(pinX, 0.82 + oy, dz + oz);
        midFacadeGroup.add(pin);
      });
    }
  });

  // 2e. 8 根后墙壁柱精雕大理石柱础、双凹槽圆肋与顶部雕花托架
  const pilasterXs = [-13.8, -9.8, -5.5, -2.05, 2.05, 6.85, 10.75, 13.8];
  const pilCollarGeo = tracker.geo(new THREE.BoxGeometry(0.68, 0.12, 0.42));
  const pilRibGeo = tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 5.55, 8));
  const pilCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.24, 0.44));

  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    const collar = new THREE.Mesh(pilCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.08, BACK_Z + 0.15);
    const ribL = new THREE.Mesh(pilRibGeo, mats.marblePanel);
    ribL.position.set(px - 0.17, 3.33, BACK_Z + 0.24);
    const ribR = new THREE.Mesh(pilRibGeo, mats.marblePanel);
    ribR.position.set(px + 0.17, 3.33, BACK_Z + 0.24);
    const corbel = new THREE.Mesh(pilCorbelGeo, mats.porcelainRelief);
    corbel.position.set(px, 6.42, BACK_Z + 0.22);
    midFacadeGroup.add(collar, ribL, ribR, corbel);
  }

  // 2f. 威斯特利亚银莲刺绣挂毯（仅置空墙面与前景双柱，绝不与画框/星盘/门牌/壁灯重叠）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'ownroom_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 后墙最西/最东端对称窄旗（介于端墙 ±15.4 与壁柱 ±13.8 之间）
    { x: -14.6, y: 4.15, z: BACK_Z + 0.15, rotY: 0, style: 'banner', w: 0.78, h: 2.55, primary: '#1658eb', accent: '#dbeeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 0.4 },
    { x: 14.6, y: 4.15, z: BACK_Z + 0.15, rotY: 0, style: 'banner', w: 0.78, h: 2.55, primary: '#1658eb', accent: '#dbeeff', emblem: 'crystal', pleats: 3, fold: 0.06, phase: 1.5 },
    // 西、东侧墙前翼大幅威斯特利亚银莲纹章挂毯（避开门侧壁灯 z ∈ [-1.45, +2.25] 与后翼油画）
    { x: -ROOM_HALF_W + 0.16, y: 3.85, z: 3.18, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.38, h: 2.95, primary: '#1658eb', accent: '#dbeeff', emblem: 'crest', pleats: 4, fold: 0.08, phase: 2.2 },
    { x: ROOM_HALF_W - 0.16, y: 3.85, z: 3.18, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.38, h: 2.95, primary: '#1658eb', accent: '#dbeeff', emblem: 'crest', pleats: 4, fold: 0.08, phase: 3.1 },
    // 前景双联石柱高位银莲垂旗（与柱身齐平不占视野）
    { x: -5.74, y: 5.72, z: frontArchZ - 0.36, rotY: 0, style: 'banner', w: 0.66, h: 1.82, primary: '#1646be', accent: '#e8c776', emblem: 'crystal', pleats: 3, fold: 0.055, phase: 0.9 },
    { x: 5.74, y: 5.72, z: frontArchZ - 0.36, rotY: 0, style: 'banner', w: 0.66, h: 1.82, primary: '#1646be', accent: '#e8c776', emblem: 'crystal', pleats: 3, fold: 0.055, phase: 2.5 },
  ];

  for (let i = 0; i < tapestrySpecs.length; i++) {
    const ts = tapestrySpecs[i];
    const tap = H.createDrapedFabricBanner(tracker, {
      style: ts.style,
      width: ts.w,
      height: ts.h,
      primaryColor: ts.primary,
      accentColor: ts.accent,
      emblem: ts.emblem,
      pleats: ts.pleats,
      foldDepth: ts.fold,
      swallowtail: ts.style === 'banner',
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    tap.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) tap.rotation.y = ts.rotY;
    tapestryGroup.add(tap);
    registerFabric(tap, ts.phase, ts.style === 'tapestry' ? 0.4 : 0.6);
  }

  // ===========================================================================
  // 3. R4 地坪修边（大理石镶金饰线、雕花地毯压边与四角金扣、窗下抛光微反射面）
  // ===========================================================================
  const floorTrimGroup = new THREE.Group();
  floorTrimGroup.name = 'ownroom_near_floor_trim';
  group.add(floorTrimGroup);

  // 3a. 雪瓷大理石边缘镶嵌鎏金嵌条（紧贴 ownroom.js borderBack/Left/Right 内沿）
  const backInlay = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(28.2, 0.012, 0.048)),
    mats.champagneGold
  );
  backInlay.position.set(0, 0.028, BACK_Z + 1.44);
  const leftInlay = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.048, 0.012, 13.35)),
    mats.champagneGold
  );
  leftInlay.position.set(-ROOM_HALF_W + 1.35, 0.028, 2.92);
  const rightInlay = leftInlay.clone();
  rightInlay.position.x = ROOM_HALF_W - 1.35;
  floorTrimGroup.add(backInlay, leftInlay, rightInlay);

  // 3b. 中央冰蓝地毯（x ∈ [-8.2, 8.2], z ∈ [-2.75, 3.05], y = 0.024）雕花香槟金压边条与四角银莲扣饰
  const edgeBarGeoX = tracker.geo(new THREE.BoxGeometry(16.46, 0.014, 0.046));
  const carpetBarBack = new THREE.Mesh(edgeBarGeoX, mats.champagneGold);
  carpetBarBack.position.set(0, 0.029, -2.76);
  const carpetBarFront = new THREE.Mesh(edgeBarGeoX, mats.champagneGold);
  carpetBarFront.position.set(0, 0.029, 3.06);
  floorTrimGroup.add(carpetBarBack, carpetBarFront);

  // 四角雕花鎏金压角件 + 沿前/后地毯边间隔精雕微型圆钮（低矮 y <= 0.042，绝不绊脚）
  const cornerClaspGeo = tracker.geo(new THREE.CylinderGeometry(0.075, 0.09, 0.018, 8));
  const cornerGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));
  [[-8.18, -2.74], [8.18, -2.74], [-8.18, 3.04], [8.18, 3.04]].forEach(([cx, cz]) => {
    const clasp = new THREE.Mesh(cornerClaspGeo, mats.champagneGold);
    clasp.position.set(cx, 0.031, cz);
    const gem = new THREE.Mesh(cornerGemGeo, mats.silverTrim);
    gem.scale.set(1, 0.45, 1);
    gem.position.set(cx, 0.042, cz);
    floorTrimGroup.add(clasp, gem);
  });

  const pinFinialProfile = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.022, 0.008),
    new THREE.Vector2(0.026, 0.016),
    new THREE.Vector2(0.014, 0.026),
    new THREE.Vector2(0.002, 0.032),
  ];
  const pinFinialGeo = tracker.geo(new THREE.LatheGeometry(pinFinialProfile, 8));
  const pinPositions = [];
  for (let px = -6.8; px <= 6.81; px += 1.7) {
    pinPositions.push([px, -2.76]);
    pinPositions.push([px, 3.06]);
  }
  const pinInst = new THREE.InstancedMesh(pinFinialGeo, mats.champagneGold, pinPositions.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < pinPositions.length; i++) {
    dummy.position.set(pinPositions[i][0], 0.024, pinPositions[i][1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pinInst.setMatrixAt(i, dummy.matrix);
  }
  pinInst.instanceMatrix.needsUpdate = true;
  floorTrimGroup.add(pinInst);

  // 3c. 两扇观景窗下抛光地板柔光镜面反光薄层（响应昼夜晨金/银月光泽，零水洼违和感）
  const floorSheenMats = [];
  const sheenSpecs = [
    { x: -3.8, z: -2.95, w: 3.1, d: 2.8, y: 0.027 },
    { x: 8.8, z: -2.15, w: 3.8, d: 3.4, y: 0.012 },
  ];
  for (let i = 0; i < sheenSpecs.length; i++) {
    const ss = sheenSpecs[i];
    const sMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ss.w, ss.d)), sMat);
    sPlane.rotation.x = -Math.PI * 0.5;
    sPlane.position.set(ss.x, ss.y, ss.z);
    floorTrimGroup.add(sPlane);
    floorSheenMats.push(sMat);
  }

  // ===========================================================================
  // 4. R4 全场景家具/柱脚/床脚/镜台/书桌/衣橱/礼物架/地毯完整接触阴影
  //    精细匹配所在地面层高（木地板 y=0.009、地毯 y=0.028、大理石边带 y=0.030、镜台 y=0.125）
  // ===========================================================================

  // 4a. 8 根后墙壁柱接地阴影
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], BACK_Z + 0.24, 1.05, 0.78, 0.4, { shape: 'rect', y: 0.031 });
  }

  // 4b. 四柱公主床（x: -7.4, z: -3.2）整体床底深影 + 4 根床柱咬地影 + 床头圆几（-5.25, -3.62）
  addContactShadow(-7.4, -3.2, 3.92, 2.96, 0.44, { shape: 'rect', y: 0.031 });
  [[-9.06, -4.44, 0.032], [-5.74, -4.44, 0.032], [-9.06, -1.96, 0.029], [-5.74, -1.96, 0.029]].forEach(([bx, bz, by]) => {
    addContactShadow(bx, bz, 0.62, 0.62, 0.44, { shape: 'oval', y: by });
  });
  addContactShadow(-5.25, -3.62, 0.96, 0.96, 0.42, { shape: 'oval', y: 0.031 });

  // 4c. 中央霜花落地镜半圆阶台（0, -3.9）外缘接地影 + 霜纹银钮柱（-1.95, -3.05）+ 镜前小妆台（1.55, -3.55）
  addContactShadow(0.0, -3.85, 5.45, 5.25, 0.38, { shape: 'oval', y: 0.03 });
  addContactShadow(-1.95, -3.05, 0.72, 0.72, 0.42, { shape: 'oval', y: 0.031 });
  addContactShadow(1.55, -3.55, 0.92, 0.92, 0.36, { shape: 'oval', y: 0.126 });

  // 4d. 雕花书桌（5.2, -3.2）+ 4 根桌腿 + 斜放丝绒书椅（5.02, -2.14）
  addContactShadow(5.2, -3.2, 3.15, 1.62, 0.42, { shape: 'rect', y: 0.03 });
  [[3.96, -3.68], [6.44, -3.68], [3.96, -2.72], [6.44, -2.72]].forEach(([lx, lz]) => {
    addContactShadow(lx, lz, 0.42, 0.42, 0.38, { shape: 'oval', y: 0.031 });
  });
  addContactShadow(5.02, -2.14, 1.05, 1.02, 0.42, { shape: 'oval', y: 0.029, rotY: 0.26 });

  // 4e. 右后飘窗软榻底座（8.8, -4.62）
  addContactShadow(8.8, -4.55, 4.15, 1.56, 0.42, { shape: 'rect', y: 0.031 });

  // 4f. 西端大衣橱（-11.4, -4.2）、丝绸小皮鞋（-11.75, -3.2）与东端姐妹礼物架（11.6, -4.2）
  addContactShadow(-11.4, -4.2, 3.05, 1.56, 0.46, { shape: 'rect', y: 0.031 });
  addContactShadow(-11.75, -3.2, 0.72, 0.56, 0.34, { shape: 'oval', y: 0.009 });
  addContactShadow(11.6, -4.2, 2.58, 1.16, 0.44, { shape: 'rect', y: 0.031 });

  // 4g. 西、东出口拱门迎宾踏垫与门柱脚接触阴影
  addContactShadow(-14.62, 0.4, 1.48, 2.68, 0.34, { shape: 'rect', y: 0.031 });
  addContactShadow(14.62, 0.4, 1.48, 2.68, 0.34, { shape: 'rect', y: 0.031 });

  // 4h. 中央地毯四沿柔和咬地阴影与前景拱柱双联座阴影
  addContactShadow(0, -2.84, 16.8, 0.38, 0.28, { shape: 'rect', y: 0.009 });
  addContactShadow(0, 3.14, 16.8, 0.38, 0.28, { shape: 'rect', y: 0.009 });
  addContactShadow(-8.38, 0.15, 0.42, 6.1, 0.26, { shape: 'rect', y: 0.009 });
  addContactShadow(8.38, 0.15, 0.42, 6.1, 0.26, { shape: 'rect', y: 0.009 });

  [-15.12, -5.74, 5.74, 15.12].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.68, 1.16, 0.42, { shape: 'rect', y: 0.009 });
  });

  // ===========================================================================
  // 5. 零 GC 实时帧更新：前景帷幕与银莲挂毯舒缓室内微风摆动 + 窗下地坪反光联动
  // ===========================================================================
  const draftEnv = { windStrength: 0.22 };
  const colSheenDawn = new THREE.Color(0xfff1d2);
  const colSheenDusk = new THREE.Color(0xffcba0);
  const colSheenNight = new THREE.Color(0x93c5fd);
  const tmpSheenCol = new THREE.Color();
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const baseDraft = 0.15 + rawWind * 0.34;
    const n = swayingFabrics.length;

    if (n > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < n; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
      frameTick++;
    }

    // 窗下抛光地坪反光随昼夜柔和变色
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const flash = e.lightningFlash || 0;
    tmpSheenCol.copy(colSheenDawn);
    if (dusk > 0.01) tmpSheenCol.lerp(colSheenDusk, dusk * 0.72);
    if (night > 0.01) tmpSheenCol.lerp(colSheenNight, night * 0.85);
    const sheenOp = Math.min(0.42, 0.1 + sun * 0.12 + dusk * 0.13 + night * 0.09 + flash * 0.18);
    for (let i = 0; i < floorSheenMats.length; i++) {
      floorSheenMats[i].color.copy(tmpSheenCol);
      floorSheenMats[i].opacity = sheenOp;
    }
  }

  function dispose() {
    swayingFabrics.length = 0;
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
 * js/world3d/layers/ownroom/props.js
 * 公爵府 · 希尔维亚的房间（ownroom）英雄器物、生活微细节、动态呼吸与原著微交互层
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心打磨：
 * - 可逆升级 ownroom.js 既有低模占位件（restorers 在 dispose() 100% 复原，零动出口与交互点）：
 *   1. 将三盏吊灯 18 枚粗糙六棱圆锥火焰无损替换为 LatheGeometry 柔润水滴烛芯与暖金辉晕；
 *   2. 将西角简陋圆柱多面体花瓶无损升级为青花雪瓷高脚长颈瓶与 H.createLayeredFoliageCluster 冰白玫瑰银叶花艺。
 * - R5 英雄级少女贵族招牌器物组（全定制 LatheGeometry / ExtrudeGeometry / TubeGeometry，严避既有家具零穿模）：
 *   1. 右前景「胡桃木雕花魔导测验茶几与悬浮冰晶棱镜仪」(+2.35, +2.72)，配 H.createTeaServiceSet 与 H.createDetailedBookstack；
 *   2. 左窗下「鎏金雪瓷三折梳妆台镜盒与冰晶香水瓶阵列」(-3.78, -4.22，总高 1.37m < 窗台 1.50m 绝不挡窗) + 丝绒软凳；
 *   3. 左前景「丝绒抱枕阅读角与低矮手札托盘」(-3.15, +2.68) + 青花雪瓷高脚冰白玫瑰花瓶；
 *   4. 鎏金蕾丝风雪银落地台灯柱（H.createCarvedLanternPost，全 3 层合计仅新增 1 盏 PointLight 且 isSoftware 下为 0）；
 *   5. 3 幅巴洛克描金油画（领地雪峰、白玫瑰静物、霜月星夜，H.createOrnateFramePainting，withPointLight: false）。
 * - R6 次级生活气息微细节 + 全量落地/桌面 H.createContactShadowDecal 接触阴影；
 * - R7 悬浮棱镜自转、茶雾、烛火、花艺与局部光尘呼吸动画（零每帧 GC）；
 * - R8 2 处克制轻小说希尔维亚口吻 [E] 微交互（轻触冰晶魔导棱镜 / 翻看桌畔的悠闲生活备忘录），零重叠。
 */

const PRISM_NOTES = [
  '指尖刚挨到棱镜，霜蓝光晕便顺着细银星环漾开。测魔力纯度的小摆件，平日摆在茶几边当镇纸倒是刚刚好。',
  '冰晶在银托里慢悠悠地转了半圈，散出一缕清凉水汽。盛夏午后用来替红茶和奶油泡芙镇凉，可比拿去演武场实用多了。',
  '棱镜折出几道细碎星芒落在雪瓷杯沿上。父亲总说这东西能替人梳理魔力回路，不过对我来说，看着它发会儿呆也挺惬意的。',
];

const MEMO_NOTES = [
  '翻开夹着干白玫瑰的羊皮手札，扉页工整写着三条准则：“一、不主动招惹麻烦；二、准时喝下午茶；三、留足午睡时间。”',
  '纸页边缘记着几行细字：“厨房周四烤的杏仁酥最松软，要提醒玛莎多留两块；爱丽丝最近总想偷拿我的发带，得收在第二层。”',
  '最后一行墨迹还未干透：“等礼仪课和魔导测验都敷衍过去，周末就在窗边软榻窝一整天吧。”——字尾还随手画了朵小小的雪花。',
];

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') return null;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ownroom_layer_props';

  const restorers = [];
  const updaters = [];

  // ===========================================================================
  // 共享程序化釉瓷纹样与精致 PBR 材质库（全量 tracker 托管）
  // ===========================================================================
  function makeIceLotusPorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#fafdff');
    bg.addColorStop(0.5, '#eef5fc');
    bg.addColorStop(1.0, '#dceaf8');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 瓶口与瓶底皇家蓝细带 + 香槟银描边
    g.fillStyle = '#1658eb';
    g.fillRect(0, 12, 256, 9);
    g.fillRect(0, 54, 256, 5);
    g.fillRect(0, 224, 256, 9);
    g.fillStyle = '#e8c776';
    g.fillRect(0, 22, 256, 3);
    g.fillRect(0, 220, 256, 3);

    // 缠枝冰莲与六角霜纹
    g.strokeStyle = '#2563eb';
    g.lineWidth = 2.0;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 138;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.72)' : 'rgba(125,211,252,0.62)';
        g.beginPath();
        g.ellipse(0, -17, 4.2, 10.5, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 4.6, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.beginPath();
      g.moveTo(cx + 21, cy - 8);
      g.quadraticCurveTo(cx + 32, cy - 26, cx + 43, cy - 6);
      g.quadraticCurveTo(cx + 32, cy + 26, cx + 21, cy + 10);
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const darkWoodBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function'
    ? worldTex.glowDisc()
    : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x523423,
      map: darkWoodBase || null,
      roughness: 0.42,
      metalness: 0.08,
    })),
    walnutDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3e2517,
      roughness: 0.38,
      metalness: 0.1,
    })),
    snowPorcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f8fe,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    })),
    ivoryWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6f3ec,
      roughness: 0.36,
      metalness: 0.05,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.24,
      metalness: 0.88,
    })),
    silverFiligree: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde8f6,
      roughness: 0.18,
      metalness: 0.92,
    })),
    royalVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1b3c8c,
      roughness: 0.84,
      metalness: 0.05,
    })),
    iceSilk: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.56,
      metalness: 0.08,
    })),
    cashmereWhite: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5f8fd,
      roughness: 0.88,
      metalness: 0.02,
    })),
    mirrorGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdcf0ff,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.18,
      roughness: 0.05,
      metalness: 0.62,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })),
    porcelainGlaze: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeIceLotusPorcelainTex(),
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
    })),
    iceRosePetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfcfdff,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.1,
      roughness: 0.52,
      metalness: 0.02,
    })),
    iceRoseCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.48,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc9dfee,
      roughness: 0.46,
      metalness: 0.16,
      side: THREE.DoubleSide,
    })),
    perfumeGlacier: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.22,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
    })),
    perfumeMist: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.16,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
    })),
    perfumeLilac: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc7d2fe,
      emissive: new THREE.Color(0x818cf8),
      emissiveIntensity: 0.18,
      roughness: 0.1,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.8,
    })),
    perfumeAmber: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xfde68a),
      emissiveIntensity: 0.18,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
    })),
  };

  // ===========================================================================
  // 0. 实机审图无损替换：升级三盏吊灯生硬圆锥烛焰 + 西角低模占位花瓶（100% 可逆）
  // ===========================================================================
  const upgradedCandleFlames = [];
  const teardropFlameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.055),
    new THREE.Vector2(0.026, -0.022),
    new THREE.Vector2(0.024, 0.018),
    new THREE.Vector2(0.011, 0.056),
    new THREE.Vector2(0.002, 0.078),
  ], 10));
  const teardropFlameMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfff2ba,
  }));

  let replacedWestCornerVase = false;

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    const rawCones = [];
    let westCornerVaseGroup = null;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // 0a. 捕获吊灯粗糙六棱圆锥硬火焰（radius ≈ 0.045, height ≈ 0.14, y > 5.0）
      if (
        gType === 'ConeGeometry' &&
        tmpW.y > 5.0 &&
        Math.abs((p.radius || 0) - 0.045) < 0.01 &&
        Math.abs((p.height || 0) - 0.14) < 0.02 &&
        obj.parent
      ) {
        rawCones.push(obj);
        return;
      }

      // 0b. 捕获西角粗糙占位花瓶（世界坐标 (-13.3, 0.48, -4.15) 圆柱体父组）
      if (
        !westCornerVaseGroup &&
        gType === 'CylinderGeometry' &&
        Math.abs(tmpW.x - (-13.3)) < 0.25 &&
        Math.abs(tmpW.z - (-4.15)) < 0.25 &&
        Math.abs((p.height || 0) - 0.95) < 0.08 &&
        obj.parent &&
        obj.parent !== built.group
      ) {
        westCornerVaseGroup = obj.parent;
      }
    });

    // 无损替换 18 枚吊灯硬圆锥火焰 -> 柔润水滴烛芯 + 暖金柔晕（随吊灯本体同步轻摇）
    for (let i = 0; i < rawCones.length; i++) {
      const cone = rawCones[i];
      const prevVis = cone.visible;
      cone.visible = false;

      const parent = cone.parent;
      const flMesh = new THREE.Mesh(teardropFlameGeo, teardropFlameMat);
      flMesh.position.copy(cone.position);

      const hMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffdf96,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(hMat);
      halo.position.copy(cone.position);
      halo.position.y += 0.02;
      halo.scale.set(0.54, 0.54, 1);

      parent.add(flMesh, halo);
      upgradedCandleFlames.push({ flMesh, hMat, phase: i * 1.15 });

      restorers.push(() => {
        parent.remove(flMesh, halo);
        cone.visible = prevVis;
      });
    }

    // 无损隐藏西角粗糙占位花瓶组，原位替换精雕青花雪瓷冰莲花瓶
    if (westCornerVaseGroup) {
      const prevVaseVis = westCornerVaseGroup.visible;
      westCornerVaseGroup.visible = false;
      restorers.push(() => { westCornerVaseGroup.visible = prevVaseVis; });
      replacedWestCornerVase = true;
    }
  }

  // ===========================================================================
  // 精工子组件 A：青花雪瓷冰白玫瑰花瓶（LatheGeometry + createLayeredFoliageCluster）
  // ===========================================================================
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.086, 0.028),
    new THREE.Vector2(0.048, 0.065),
    new THREE.Vector2(0.046, 0.095),
    new THREE.Vector2(0.105, 0.165),
    new THREE.Vector2(0.128, 0.245),
    new THREE.Vector2(0.102, 0.325),
    new THREE.Vector2(0.056, 0.378),
    new THREE.Vector2(0.068, 0.422),
    new THREE.Vector2(0.088, 0.445),
    new THREE.Vector2(0.074, 0.45),
    new THREE.Vector2(0.048, 0.405),
  ];
  const vaseGeo = tracker.geo(new THREE.LatheGeometry(vaseProfile, 24));
  const roseOuterGeo = tracker.geo(new THREE.DodecahedronGeometry(0.042, 0));
  const roseInnerGeo = tracker.geo(new THREE.OctahedronGeometry(0.023, 0));
  const silverLeafGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.18, 5));

  function createIceRosePorcelainVase({ scale = 1.0, seed = 11, shadowY = 0.004 } = {}) {
    const vg = new THREE.Group();

    const body = new THREE.Mesh(vaseGeo, mats.porcelainGlaze);
    body.castShadow = true;
    vg.add(body);

    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.0055, 8, 22)), mats.champagneGold);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.445;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.006, 8, 22)), mats.silverFiligree);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.014;
    vg.add(lipRing, footRing);

    if (shadowY !== null) {
      vg.add(H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.36, y: shadowY }));
    }

    // 柔和冰蓝银叶花簇（严选 frostBloom 雪白冰蓝配调，绝无突兀亮玫红）
    const bouquet = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.48,
      height: 0.4,
      depth: 0.48,
      layers: 6,
      color: 0xeef7ff,
      swayAmp: 0.018,
      withShadow: false,
      seed,
    });
    bouquet.position.set(0, 0.39, 0);
    vg.add(bouquet);

    // 精雕雪白冰玫瑰花冠与舒展银叶
    const crown = new THREE.Group();
    crown.position.set(0, 0.445, 0);
    const roseCoords = [
      [0.0, 0.16, 0.0, 1.12],
      [-0.1, 0.11, 0.07, 0.96],
      [0.11, 0.12, 0.06, 0.98],
      [-0.08, 0.09, -0.09, 0.92],
      [0.09, 0.1, -0.08, 0.9],
      [0.0, 0.07, 0.12, 0.86],
      [0.02, 0.13, -0.11, 0.88],
    ];
    for (let i = 0; i < roseCoords.length; i++) {
      const [rx, ry, rz, rs] = roseCoords[i];
      const rMesh = new THREE.Mesh(roseOuterGeo, mats.iceRosePetal);
      rMesh.position.set(rx, ry, rz);
      rMesh.scale.set(rs, rs * 0.84, rs);
      rMesh.rotation.set(i * 0.5, i * 1.1, i * 0.3);
      const core = new THREE.Mesh(roseInnerGeo, mats.iceRoseCore);
      core.position.set(rx, ry + 0.014, rz);
      core.scale.setScalar(rs);
      crown.add(rMesh, core);
    }
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2 + 0.25;
      const leaf = new THREE.Mesh(silverLeafGeo, mats.silverLeaf);
      leaf.position.set(Math.cos(ang) * 0.145, 0.06, Math.sin(ang) * 0.145);
      leaf.rotation.set(Math.sin(ang) * 0.85, ang, -Math.cos(ang) * 0.85);
      leaf.scale.set(1.0, 1.0, 0.34);
      crown.add(leaf);
    }
    vg.add(crown);

    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      bouquet.sway(elapsed, 0.32);
      crown.rotation.z = Math.sin(elapsed * 1.2 + seed) * 0.015;
    });
    return vg;
  }

  // 共享挤出桌面与车削桌腿工具
  const legProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.038, 0.045),
    new THREE.Vector2(0.024, 0.088),
    new THREE.Vector2(0.03, 0.22),
    new THREE.Vector2(0.042, 0.265),
    new THREE.Vector2(0.028, 0.315),
    new THREE.Vector2(0.034, 0.56),
    new THREE.Vector2(0.048, 0.64),
    new THREE.Vector2(0.038, 0.72),
    new THREE.Vector2(0.042, 0.76),
  ];
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(legProfile, 12));
  const collarRingGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.0065, 6, 14));
  collarRingGeo.rotateX(Math.PI * 0.5);
  const rosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 0.02, 8));
  rosetteGeo.rotateX(Math.PI * 0.5);

  function buildExtrudedSlabGeo(shape, thickness, bevel = 0.014) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 24,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  function makeOvalPlanShape(halfW, depth) {
    const sh = new THREE.Shape();
    const r = depth * 0.5;
    const straight = Math.max(0.04, halfW - r);
    sh.moveTo(-straight, -r);
    sh.lineTo(straight, -r);
    sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    sh.lineTo(-straight, r);
    sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    sh.closePath();
    return sh;
  }

  // ===========================================================================
  // 1. R5 英雄器物①：胡桃木雕花魔导测验茶几 + 悬浮冰晶棱镜仪 + 雪瓷下午茶 + 修行笔记
  //    坐标 (+2.35, 0, +2.72)：严格退让中央行走通道(walkBounds.maxZ=2.6)，落于 hero/props 黄金右下前景位
  // ===========================================================================
  const teaSalonGroup = new THREE.Group();
  teaSalonGroup.name = 'ownroom_hero_prism_tea_table';
  teaSalonGroup.position.set(2.35, 0, 2.72);
  group.add(teaSalonGroup);

  const tW = 1.88;
  const tD = 0.78;
  const tH = 0.78;
  const tHalfW = tW * 0.5;
  const tBevel = 0.014;
  const tSurfaceY = tH + 0.003;

  // 1a. 倒角胡桃木双弧台框 + 抛光雪瓷大理石内嵌桌面 + 鎏金玫瑰纹裙边 + 四根车削桌腿 + 搁板
  const tableTop = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(tHalfW, tD), 0.042, tBevel),
    mats.walnut
  );
  tableTop.position.y = tH - tBevel;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;

  const tableInlay = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(tHalfW - 0.052, tD - 0.052), 0.012, 0.004),
    mats.snowPorcelain
  );
  tableInlay.position.y = tH - 0.002;
  tableInlay.receiveShadow = true;

  const tableApron = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(tHalfW - 0.056, tD - 0.056), 0.1, 0.007),
    mats.walnutDeep
  );
  tableApron.position.y = tH - 0.042 - tBevel - 0.005;

  const tableShelf = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(tHalfW - 0.16, tD - 0.16), 0.022, 0.006),
    mats.walnutDeep
  );
  tableShelf.position.y = 0.21;

  teaSalonGroup.add(tableTop, tableInlay, tableApron, tableShelf);

  [-1, 1].forEach((side) => {
    [-0.44, 0, 0.44].forEach((ox) => {
      const ros = new THREE.Mesh(rosetteGeo, mats.champagneGold);
      ros.position.set(ox, tH - 0.11, side * (tD * 0.5 - 0.022));
      teaSalonGroup.add(ros);
    });
  });

  const legScaleY = (tH - 0.068) / 0.76;
  [[-0.62, -0.25], [0.62, -0.25], [-0.62, 0.25], [0.62, 0.25]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.scale.set(1, legScaleY, 1);
    leg.castShadow = true;
    const cBot = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cBot.position.set(lx, 0.055 * legScaleY, lz);
    const cTop = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cTop.position.set(lx, 0.64 * legScaleY, lz);
    teaSalonGroup.add(leg, cBot, cTop);
  });

  // 茶几落地接触阴影（落于地毯前缘之上 y = 0.029）
  teaSalonGroup.add(H.createContactShadowDecal(tracker, {
    w: tW + 0.36,
    d: tD + 0.36,
    opacity: 0.46,
    y: 0.029,
  }));

  // 1b. 桌面左侧：希尔维亚最爱的午后红茶与雪瓷银边三层点心架（H.createTeaServiceSet）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.64,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdbe6f5,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(-0.44, tSurfaceY, 0.02);
  teaSalonGroup.add(teaService);

  // 1c. 桌面中央：魔导笔记与带银铜书签的翻开手札（H.createDetailedBookstack）
  const teaBookstack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.52,
    seed: 14,
    withShadow: true,
  });
  teaBookstack.position.set(0.02, tSurfaceY, 0.08);
  teaSalonGroup.add(teaBookstack);

  // 1d. 桌面右侧：定制英雄级「悬浮冰晶魔导棱镜仪」（LatheGeometry + TubeGeometry + 双星环 + 自转晶核）
  const prismGroup = new THREE.Group();
  prismGroup.position.set(0.54, tSurfaceY, -0.02);
  teaSalonGroup.add(prismGroup);

  const prismBaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.138, 0.02),
    new THREE.Vector2(0.102, 0.042),
    new THREE.Vector2(0.056, 0.072),
    new THREE.Vector2(0.068, 0.095),
    new THREE.Vector2(0.11, 0.118),
    new THREE.Vector2(0.096, 0.128),
    new THREE.Vector2(0.002, 0.115),
  ];
  const prismPedestal = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(prismBaseProfile, 22)),
    mats.snowPorcelain
  );
  const prismBaseRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.14, 0.007, 8, 24)),
    mats.champagneGold
  );
  prismBaseRing.rotation.x = Math.PI * 0.5;
  prismBaseRing.position.y = 0.018;
  const prismBowlRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.106, 0.006, 8, 22)),
    mats.silverFiligree
  );
  prismBowlRing.rotation.x = Math.PI * 0.5;
  prismBowlRing.position.y = 0.124;
  prismGroup.add(prismPedestal, prismBaseRing, prismBowlRing);
  prismGroup.add(H.createContactShadowDecal(tracker, { w: 0.34, d: 0.34, opacity: 0.36, y: 0.004 }));

  // 三爪雕花银丝托臂（TubeGeometry）
  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2 + 0.3;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.096, 0.122, sa * 0.096),
      new THREE.Vector3(ca * 0.155, 0.21, sa * 0.155),
      new THREE.Vector3(ca * 0.17, 0.31, sa * 0.17),
      new THREE.Vector3(ca * 0.135, 0.39, sa * 0.135),
    ]);
    const claw = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(clawCurve, 14, 0.0075, 7, false)),
      mats.silverFiligree
    );
    const tipGem = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.014, 0)),
      mats.champagneGold
    );
    tipGem.position.set(ca * 0.135, 0.39, sa * 0.135);
    prismGroup.add(claw, tipGem);
  }

  // 悬浮旋转核心组（八面冰晶棱镜 + 双正交子午星环 + 柔蓝光晕）
  const prismFloatPivot = new THREE.Group();
  prismFloatPivot.position.set(0, 0.32, 0);
  prismGroup.add(prismFloatPivot);

  const prismCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f3ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.65,
    roughness: 0.05,
    metalness: 0.14,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  }));
  const prismCore = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.088, 0)), prismCrystalMat);
  prismCore.scale.set(0.76, 1.48, 0.76);
  prismFloatPivot.add(prismCore);

  const gimbalOuter = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.148, 0.0065, 8, 30)),
    mats.champagneGold
  );
  gimbalOuter.rotation.set(0.55, 0.25, 0.1);
  const gimbalInner = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.118, 0.005, 8, 26)),
    mats.silverFiligree
  );
  gimbalInner.rotation.set(-0.68, 0.4, 0.22);

  // 子午环上的 4 枚微星钉
  const starPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.013, 0));
  for (let s = 0; s < 4; s++) {
    const sa = (s / 4) * Math.PI * 2;
    const pin = new THREE.Mesh(starPinGeo, mats.champagneGold);
    pin.position.set(Math.cos(sa) * 0.148, Math.sin(sa) * 0.148, 0);
    gimbalOuter.add(pin);
  }
  prismFloatPivot.add(gimbalOuter, gimbalInner);

  const prismHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prismHalo = new THREE.Sprite(prismHaloMat);
  prismHalo.scale.set(0.76, 0.76, 1);
  prismFloatPivot.add(prismHalo);

  // 轻触棱镜时展开的微型水平冰晶符文环
  const prismPulseRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const prismPulseRing = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(0.16, 0.22, 28)),
    prismPulseRingMat
  );
  prismPulseRing.rotation.x = -Math.PI * 0.5;
  prismPulseRing.position.y = 0.0;
  prismFloatPivot.add(prismPulseRing);

  // ===========================================================================
  // 2. R5 英雄器物②：鎏金雪瓷三折梳妆台镜盒与冰晶香水瓶阵列 + 皇家蓝丝绒圆凳
  //    坐标 (-3.78, 0, -4.22)：坐落于左观景花窗下采光位（总高 1.37m < 左窗底沿 1.50m，零挡窗！）
  //    净空校验：左侧床头几(-5.25, r=0.48 -> 右沿 -4.77) 留隙 0.32m；右侧镜台(左沿 -2.45) 留隙 0.66m
  // ===========================================================================
  const vanityGroup = new THREE.Group();
  vanityGroup.name = 'ownroom_hero_trifold_vanity';
  vanityGroup.position.set(-3.78, 0, -4.22);
  group.add(vanityGroup);

  const vW = 1.34;
  const vD = 0.54;
  const vH = 0.76;
  const vSurfY = vH + 0.002;

  // 2a. 弧形前缘雪瓷梳妆台面、三屉雕花金珠拉手与四根雪瓷车削腿
  const vShape = new THREE.Shape();
  const vhw = vW * 0.5;
  vShape.moveTo(-vhw, -vD * 0.5);
  vShape.lineTo(vhw, -vD * 0.5);
  vShape.lineTo(vhw, vD * 0.34);
  vShape.quadraticCurveTo(0, vD * 0.62, -vhw, vD * 0.34);
  vShape.closePath();

  const vTop = new THREE.Mesh(buildExtrudedSlabGeo(vShape, 0.04, 0.012), mats.ivoryWood);
  vTop.position.y = vH - 0.012;
  vTop.castShadow = true;
  vTop.receiveShadow = true;

  const vInlay = new THREE.Mesh(buildExtrudedSlabGeo(vShape, 0.01, 0.004), mats.snowPorcelain);
  vInlay.scale.set(0.94, 1, 0.9);
  vInlay.position.y = vH - 0.002;

  const vApron = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(vW - 0.1, 0.14, vD - 0.1)),
    mats.snowPorcelain
  );
  vApron.position.set(0, vH - 0.12, -0.02);
  vanityGroup.add(vTop, vInlay, vApron);

  [-0.38, 0, 0.38].forEach((dx) => {
    const drawerFace = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.34, 0.1, 0.022)),
      mats.ivoryWood
    );
    drawerFace.position.set(dx, vH - 0.12, vD * 0.5 - 0.04);
    const pull = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 8, 8)), mats.champagneGold);
    pull.position.set(dx, vH - 0.12, vD * 0.5 - 0.016);
    vanityGroup.add(drawerFace, pull);
  });

  const vLegScale = (vH - 0.06) / 0.76;
  [[-0.56, -0.18], [0.56, -0.18], [-0.56, 0.18], [0.56, 0.18]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.snowPorcelain);
    leg.position.set(lx, 0, lz);
    leg.scale.set(0.92, vLegScale, 0.92);
    const ring = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    ring.position.set(lx, 0.055 * vLegScale, lz);
    ring.scale.setScalar(0.92);
    vanityGroup.add(leg, ring);
  });

  // 梳妆台接地阴影（落于后墙大理石边带之上 y = 0.031）
  vanityGroup.add(H.createContactShadowDecal(tracker, {
    w: vW + 0.32,
    d: vD + 0.32,
    opacity: 0.44,
    y: 0.031,
  }));

  // 2b. 定制「鎏金雪瓷三折梳妆台镜盒」（ExtrudeGeometry 拱形主镜 + 左右折翼镜 + 丝绒首饰盒底座）
  const triMirrorGroup = new THREE.Group();
  triMirrorGroup.position.set(-0.08, vSurfY, -0.11);
  vanityGroup.add(triMirrorGroup);

  // 镜盒雪瓷首饰匣底座 + 皇室蓝丝绒内衬 + 珍珠饰物
  const boxBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.055, 0.24)), mats.snowPorcelain);
  boxBase.position.set(0, 0.028, 0.04);
  const boxRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.014, 0.255)), mats.champagneGold);
  boxRim.position.set(0, 0.056, 0.04);
  const velvetTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.012, 0.18)), mats.royalVelvet);
  velvetTray.position.set(0, 0.06, 0.04);
  triMirrorGroup.add(boxBase, boxRim, velvetTray);
  triMirrorGroup.add(H.createContactShadowDecal(tracker, { w: 0.68, d: 0.36, opacity: 0.34, y: 0.004 }));

  // 丝绒匣内珍珠耳饰与银发簪
  const pearlGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 8));
  [[-0.14, 0.075, 0.04], [-0.1, 0.075, 0.06], [0.11, 0.075, 0.03]].forEach(([px, py, pz]) => {
    const pearl = new THREE.Mesh(pearlGeo, mats.snowPorcelain);
    pearl.position.set(px, py, pz);
    triMirrorGroup.add(pearl);
  });
  const hairpin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.006, 0.18, 6)), mats.silverFiligree);
  hairpin.rotation.z = Math.PI * 0.5;
  hairpin.rotation.y = 0.28;
  hairpin.position.set(0.02, 0.072, 0.07);
  triMirrorGroup.add(hairpin);

  // ExtrudeGeometry 拱形主镜框（镜顶达 y = 0.76 + 0.61 = 1.37m < 窗台 1.50m！）
  function buildArchedMirrorPanel(w, h, thick = 0.022) {
    const pg = new THREE.Group();
    const hw = w * 0.5;
    const fw = 0.036;
    const springY = h * 0.68;

    const outer = new THREE.Shape();
    outer.moveTo(-hw, 0);
    outer.lineTo(hw, 0);
    outer.lineTo(hw, springY);
    outer.quadraticCurveTo(hw, h, 0, h);
    outer.quadraticCurveTo(-hw, h, -hw, springY);
    outer.closePath();

    const ihw = hw - fw;
    const ih = h - fw * 1.1;
    const ispring = springY - fw * 0.2;
    const hole = new THREE.Path();
    hole.moveTo(-ihw, fw);
    hole.lineTo(ihw, fw);
    hole.lineTo(ihw, ispring);
    hole.quadraticCurveTo(ihw, ih, 0, ih);
    hole.quadraticCurveTo(-ihw, ih, -ihw, ispring);
    hole.closePath();
    outer.holes.push(hole);

    const frameGeo = tracker.geo(new THREE.ExtrudeGeometry(outer, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
      curveSegments: 16,
    }));
    const frameMesh = new THREE.Mesh(frameGeo, mats.champagneGold);
    frameMesh.position.z = -thick * 0.5;

    const glassShape = new THREE.Shape();
    glassShape.moveTo(-ihw - 0.005, fw - 0.005);
    glassShape.lineTo(ihw + 0.005, fw - 0.005);
    glassShape.lineTo(ihw + 0.005, ispring);
    glassShape.quadraticCurveTo(ihw + 0.005, ih + 0.005, 0, ih + 0.005);
    glassShape.quadraticCurveTo(-ihw - 0.005, ih + 0.005, -ihw - 0.005, ispring);
    glassShape.closePath();
    const glassMesh = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(glassShape, 14)), mats.mirrorGlass);
    glassMesh.position.z = 0.002;

    const backMesh = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(glassShape, 14)), mats.snowPorcelain);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -thick * 0.5 - 0.003;

    pg.add(frameMesh, glassMesh, backMesh);
    return pg;
  }

  const centerMirror = buildArchedMirrorPanel(0.46, 0.52, 0.022);
  centerMirror.position.set(0, 0.056, -0.055);
  const mirrorCrown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), mats.champagneGold);
  mirrorCrown.scale.set(1.2, 0.72, 0.45);
  mirrorCrown.position.set(0, 0.59, -0.048);
  triMirrorGroup.add(centerMirror, mirrorCrown);

  // 左右两扇可折合铰链翼镜（向内轻折 28°）
  [-1, 1].forEach((side) => {
    const hingePivot = new THREE.Group();
    hingePivot.position.set(side * 0.232, 0.056, -0.055);
    hingePivot.rotation.y = -side * 0.48;
    const wing = buildArchedMirrorPanel(0.24, 0.44, 0.018);
    wing.position.x = side * 0.122;
    const hingePin = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.32, 8)),
      mats.silverFiligree
    );
    hingePin.position.set(0, 0.2, 0.006);
    hingePivot.add(wing, hingePin);
    triMirrorGroup.add(hingePivot);
  });

  // 2c. 冰晶香水瓶阵列（4 支造型各异的 LatheGeometry 晶莹香水瓶 + 香粉盒）
  function addPerfumeBottle(parent, x, z, profilePts, bodyMat, stopperType = 'crystal') {
    const bg = new THREE.Group();
    bg.position.set(x, vSurfY, z);
    const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(profilePts, 14)), bodyMat);
    const topY = profilePts[profilePts.length - 1].y;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.018, 0.004, 6, 12)), mats.champagneGold);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = topY - 0.008;
    bg.add(body, collar);

    if (stopperType === 'crystal') {
      const stop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.022, 0)), mats.perfumeMist);
      stop.scale.set(0.85, 1.35, 0.85);
      stop.position.y = topY + 0.022;
      bg.add(stop);
    } else if (stopperType === 'atomizer') {
      const nozzle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.012, 0.028, 8)), mats.champagneGold);
      nozzle.position.y = topY + 0.014;
      const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 10, 10)), mats.royalVelvet);
      bulb.position.set(0.042, topY + 0.016, 0.01);
      const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.01, 0.042, 6)), mats.champagneGold);
      tassel.position.set(0.044, topY - 0.024, 0.01);
      bg.add(nozzle, bulb, tassel);
    } else {
      const ball = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 10)), mats.silverFiligree);
      ball.position.y = topY + 0.016;
      bg.add(ball);
    }
    bg.add(H.createContactShadowDecal(tracker, { w: 0.11, d: 0.11, opacity: 0.28, y: 0.003 }));
    parent.add(bg);
  }

  addPerfumeBottle(vanityGroup, -0.46, 0.06, [
    new THREE.Vector2(0.002, 0), new THREE.Vector2(0.036, 0), new THREE.Vector2(0.046, 0.045),
    new THREE.Vector2(0.038, 0.095), new THREE.Vector2(0.016, 0.125), new THREE.Vector2(0.018, 0.145),
  ], mats.perfumeGlacier, 'crystal');

  addPerfumeBottle(vanityGroup, -0.35, 0.12, [
    new THREE.Vector2(0.002, 0), new THREE.Vector2(0.028, 0), new THREE.Vector2(0.032, 0.08),
    new THREE.Vector2(0.028, 0.135), new THREE.Vector2(0.014, 0.158), new THREE.Vector2(0.016, 0.175),
  ], mats.perfumeMist, 'silver');

  addPerfumeBottle(vanityGroup, -0.52, -0.05, [
    new THREE.Vector2(0.002, 0), new THREE.Vector2(0.034, 0), new THREE.Vector2(0.044, 0.035),
    new THREE.Vector2(0.042, 0.072), new THREE.Vector2(0.016, 0.102), new THREE.Vector2(0.018, 0.118),
  ], mats.perfumeLilac, 'atomizer');

  addPerfumeBottle(vanityGroup, 0.3, 0.11, [
    new THREE.Vector2(0.002, 0), new THREE.Vector2(0.03, 0), new THREE.Vector2(0.038, 0.042),
    new THREE.Vector2(0.026, 0.088), new THREE.Vector2(0.015, 0.108),
  ], mats.perfumeAmber, 'crystal');

  // 梳妆台右侧青花小花瓶（冰白玫瑰点缀晨妆台）
  const vanityVase = createIceRosePorcelainVase({ scale: 0.62, seed: 42, shadowY: 0.004 });
  vanityVase.position.set(0.48, vSurfY, -0.04);
  vanityGroup.add(vanityVase);

  // 2d. 梳妆台前皇家蓝丝绒圆软凳（坐标 (-3.78, 0, -3.38)）
  const ottomanGroup = new THREE.Group();
  ottomanGroup.position.set(0, 0, 0.84);
  vanityGroup.add(ottomanGroup);

  const seatCushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.29, 0.13, 20)), mats.royalVelvet);
  seatCushion.position.y = 0.4;
  const seatTopDome = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45)), mats.royalVelvet);
  seatTopDome.scale.set(1, 0.24, 1);
  seatTopDome.position.y = 0.455;
  const seatGoldPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.285, 0.01, 8, 24)), mats.champagneGold);
  seatGoldPiping.rotation.x = Math.PI * 0.5;
  seatGoldPiping.position.y = 0.46;
  const seatApron = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.27, 0.26, 0.055, 20)), mats.snowPorcelain);
  seatApron.position.y = 0.31;
  ottomanGroup.add(seatCushion, seatTopDome, seatGoldPiping, seatApron);

  for (let l = 0; l < 4; l++) {
    const a = (l / 4) * Math.PI * 2 + Math.PI * 0.25;
    const leg = new THREE.Mesh(turnedLegGeo, mats.champagneGold);
    leg.position.set(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2);
    leg.scale.set(0.75, 0.41, 0.75);
    ottomanGroup.add(leg);
  }
  ottomanGroup.add(H.createContactShadowDecal(tracker, { w: 0.74, d: 0.74, opacity: 0.42, y: 0.009 }));

  // ===========================================================================
  // 3. R5 & R6 左前景悠闲生活抱枕角 + 低矮胡桃木备忘录托盘 + 高脚冰白玫瑰花瓶
  //    坐标 (-3.15, 0, +2.68)：与右侧魔导茶几对称框景，零阻挡 walkBounds 通道！
  // ===========================================================================
  const cozyNookGroup = new THREE.Group();
  cozyNookGroup.name = 'ownroom_cozy_memo_nook';
  cozyNookGroup.position.set(-3.15, 0, 2.68);
  group.add(cozyNookGroup);

  // 3a. 叠层丝绒地面抱枕与羊绒软毯（柔软圆润造型，告别方块积木感）
  function addPlushCushion(parent, x, y, z, rx, rz, scaleX, scaleZ, mat, tiltX = 0, tiltZ = 0) {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.rotation.set(tiltX, rx, tiltZ);
    const body = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.32, 16, 12)), mat);
    body.scale.set(scaleX, 0.34, scaleZ);
    const piping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.011, 8, 22)), mats.champagneGold);
    piping.rotation.x = Math.PI * 0.5;
    piping.scale.set(scaleX, scaleZ, 1);
    const button = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), mats.champagneGold);
    button.position.y = 0.105;
    cg.add(body, piping, button);
    parent.add(cg);
    return cg;
  }

  addPlushCushion(cozyNookGroup, -0.42, 0.12, 0.08, 0.32, 0, 1.18, 1.04, mats.royalVelvet);
  addPlushCushion(cozyNookGroup, -0.26, 0.25, -0.02, -0.45, 0, 0.96, 0.92, mats.iceSilk, 0.16, -0.12);
  // 随手搭在软垫边缘的雪白羊绒小披毯
  const foldedThrow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.12, 0.56, 12)), mats.cashmereWhite);
  foldedThrow.rotation.z = Math.PI * 0.5;
  foldedThrow.rotation.y = 0.38;
  foldedThrow.scale.set(1.0, 1.0, 0.62);
  foldedThrow.position.set(-0.56, 0.11, 0.32);
  cozyNookGroup.add(foldedThrow);
  cozyNookGroup.add(H.createContactShadowDecal(tracker, { w: 1.08, d: 0.98, opacity: 0.42, y: 0.029 }));

  // 3b. 低矮胡桃木雕花阅读托盘几（承载希尔维亚的「悠闲生活备忘录」）
  const lapTrayGroup = new THREE.Group();
  lapTrayGroup.position.set(0.34, 0, 0.02);
  lapTrayGroup.rotation.y = 0.14;
  cozyNookGroup.add(lapTrayGroup);

  const trayTop = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(0.42, 0.52), 0.026, 0.009),
    mats.walnut
  );
  trayTop.position.y = 0.24;
  const trayInlay = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(0.38, 0.46), 0.008, 0.003),
    mats.ivoryWood
  );
  trayInlay.position.y = 0.25;
  lapTrayGroup.add(trayTop, trayInlay);
  [[-0.28, -0.16], [0.28, -0.16], [-0.28, 0.16], [0.28, 0.16]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.walnutDeep);
    leg.position.set(lx, 0, lz);
    leg.scale.set(0.7, 0.31, 0.7);
    lapTrayGroup.add(leg);
  });
  lapTrayGroup.add(H.createContactShadowDecal(tracker, { w: 0.98, d: 0.68, opacity: 0.4, y: 0.029 }));

  const memoBookstack = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.56,
    seed: 29,
    withShadow: true,
  });
  memoBookstack.position.set(-0.08, 0.26, 0.02);
  lapTrayGroup.add(memoBookstack);

  // 翻看悠闲生活备忘录时的暖金书页光晕
  const memoGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const memoGlow = new THREE.Sprite(memoGlowMat);
  memoGlow.position.set(0.08, 0.52, 0.04);
  memoGlow.scale.set(1.15, 0.95, 1);
  lapTrayGroup.add(memoGlow);

  // 3c. 三尊青花雪瓷高脚冰白玫瑰落地花瓶（左前景底座 + 无损替换西角花瓶 + 东角对称花瓶）
  function addTallFloorUrn(x, z, { scale = 1.25, seed = 55, shadowY = 0.03 } = {}) {
    const ug = new THREE.Group();
    ug.position.set(x, 0, z);
    const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 8)), mats.snowPorcelain);
    plinth.position.y = 0.11;
    const plinthRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.245, 0.01, 6, 8)), mats.champagneGold);
    plinthRim.rotation.x = Math.PI * 0.5;
    plinthRim.position.y = 0.22;
    ug.add(plinth, plinthRim);
    ug.add(H.createContactShadowDecal(tracker, { w: 0.72, d: 0.72, opacity: 0.42, y: shadowY }));

    const vase = createIceRosePorcelainVase({ scale, seed, shadowY: null });
    vase.position.y = 0.22;
    ug.add(vase);
    group.add(ug);
    return ug;
  }

  addTallFloorUrn(-4.22, 2.76, { scale: 1.24, seed: 51, shadowY: 0.029 });
  if (replacedWestCornerVase) {
    addTallFloorUrn(-13.3, -4.15, { scale: 1.52, seed: 63, shadowY: 0.031 });
  }
  addTallFloorUrn(13.45, -4.15, { scale: 1.48, seed: 74, shadowY: 0.031 });

  // 微精修 ownroom.js 中央镜台旁小圆桌 (+1.55, 0.87, -3.55)：增补一只微雕珍珠香粉盒
  const daisAccent = new THREE.Group();
  daisAccent.position.set(1.55, 0.87, -3.55);
  const powderBox = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.072, 0.048, 16)), mats.snowPorcelain);
  powderBox.position.set(0.06, 0.024, 0.18);
  const powderLid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.069, 0.006, 6, 16)), mats.champagneGold);
  powderLid.rotation.x = Math.PI * 0.5;
  powderLid.position.set(0.06, 0.046, 0.18);
  daisAccent.add(powderBox, powderLid);
  group.add(daisAccent);

  // ===========================================================================
  // 4. R5 鎏金蕾丝风格雪银落地台灯柱（H.createCarvedLanternPost）
  //    严控全 3 层新增 PointLight <= 2（此处仅左灯柱在 !isSoftware 下启用 1 盏，isSoftware 下为 0）
  // ===========================================================================
  const lanternPosts = [];
  const lanternSpecs = [
    { x: -9.95, z: 2.72, rotY: 0.35, withLight: !isSoftware },
    { x: 9.95, z: 2.72, rotY: Math.PI - 0.35, withLight: false },
  ];
  const laceCollarGeo = tracker.geo(new THREE.TorusGeometry(0.21, 0.012, 8, 20));
  laceCollarGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: 2.34,
      style: 'curved',
      color: 0xffe0a3,
      ironColor: 0xdbe6f5,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.92,
    });
    post.position.set(ls.x, 0, ls.z);
    post.rotation.y = ls.rotY;
    // 叠加香槟金蕾丝灯罩细箍，贴合闺房雪瓷冰金审美
    const laceRing = new THREE.Mesh(laceCollarGeo, mats.champagneGold);
    laceRing.position.set(0.68, 2.38, 0);
    post.add(laceRing);
    group.add(post);
    lanternPosts.push(post);
  }

  // ===========================================================================
  // 5. R5 三幅巴洛克描金框油画（H.createOrnateFramePainting，withPointLight: false）
  //    精准落于空墙段，绝不与床头画(-7.4)、星盘(+5.2)、门牌、壁灯或挂毯冲突
  // ===========================================================================
  const paintingSpecs = [
    // 后墙中右空墙段（介于壁柱 +2.05 与书桌 +3.77 之间，hero 主镜头直接可见领地雪峰风景）
    { x: 3.08, y: 3.92, z: -5.12, rotY: 0, w: 1.36, h: 1.12, subject: 'alpine', seed: 12 },
    // 西端墙后翼空段：雪瓷白玫瑰静物画
    { x: -15.22, y: 3.68, z: -2.75, rotY: Math.PI * 0.5, w: 1.32, h: 1.52, subject: 'stilllife', seed: 19 },
    // 东端墙后翼空段：北境星夜霜穹画
    { x: 15.22, y: 3.68, z: -2.75, rotY: -Math.PI * 0.5, w: 1.32, h: 1.52, subject: 'starry', seed: 27 },
  ];
  const wallPaintings = [];
  for (let i = 0; i < paintingSpecs.length; i++) {
    const ps = paintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: ps.w,
      height: ps.h,
      frameWidth: 0.1,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xe8c776,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    if (ps.rotY) p.rotation.y = ps.rotY;
    group.add(p);
    wallPaintings.push(p);
  }

  // ===========================================================================
  // 6. R6 & R7 次级生活微细节：散落书信与干白玫瑰花瓣 + 局部微光尘
  // ===========================================================================
  const scatterClusters = [];

  const petalSpecs = [
    { x: -3.78, z: -2.92, w: 1.4, d: 0.72, count: 10, y: 0.014, seed: 81 },
    { x: -2.75, z: 2.15, w: 1.5, d: 0.85, count: 10, y: 0.03, seed: 88 },
    { x: 2.48, z: 2.12, w: 1.5, d: 0.82, count: 9, y: 0.03, seed: 95 },
  ];
  for (let i = 0; i < petalSpecs.length; i++) {
    const ps = petalSpecs[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.72,
      color: 0xf4faff,
      y: ps.y,
      seed: ps.seed,
    });
    pc.position.set(ps.x, 0, ps.z);
    group.add(pc);
    scatterClusters.push(pc);
  }

  const letterSpecs = [
    { x: -2.35, z: 2.5, w: 0.82, d: 0.52, count: 5, y: 0.031, seed: 107 },
    { x: 4.25, z: -1.85, w: 0.76, d: 0.56, count: 4, y: 0.031, seed: 118 },
  ];
  for (let i = 0; i < letterSpecs.length; i++) {
    const ls = letterSpecs[i];
    const lc = H.createGroundScatterCluster(tracker, {
      type: 'letters',
      count: ls.count,
      width: ls.w,
      depth: ls.d,
      scale: 0.78,
      color: 0x1e40af,
      y: ls.y,
      seed: ls.seed,
    });
    lc.position.set(ls.x, 0, ls.z);
    group.add(lc);
    scatterClusters.push(lc);
  }

  // 梳妆台与前景魔导茶几上方柔和漂浮光尘
  const propDustMotes = [];
  const moteDensity = isSoftware ? 0.65 : 1.0;
  [
    { x: -3.78, y: 1.75, z: -3.45, w: 2.2, h: 2.4, d: 1.9, count: Math.round(32 * moteDensity), seed: 211 },
    { x: 2.35, y: 1.65, z: 2.42, w: 2.4, h: 2.2, d: 1.8, count: Math.round(34 * moteDensity), seed: 223 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xbae6fd, 0xe0f2fe, 0xfff3cc, 0x7dd3fc],
      size: 18,
      opacity: 0.62,
      speed: 0.22,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    propDustMotes.push(dm);
  });

  // ===========================================================================
  // 7. R8 新增 2 处原著轻小说希尔维亚口吻 [E] 微交互（精准避开全部 3 出口与 5 既有交互点）
  // ===========================================================================
  const state = {
    prismIdx: 0,
    prismPulse: 0,
    memoIdx: 0,
    memoPulse: 0,
  };

  const interactDefs = [
    {
      id: 'arcane_prism_orrery',
      label: '轻触冰晶魔导棱镜',
      prompt: '按 [E] 轻触冰晶魔导棱镜',
      x: 2.35,
      z: 1.72,
      radius: 1.45,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = PRISM_NOTES[state.prismIdx % PRISM_NOTES.length];
        state.prismIdx++;
        state.prismPulse = 1.0;
        api.playSfx('crystal');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.5, x: 2.89, y: 1.25, z: 2.7 });
        api.notify(msg, 4600);
      },
    },
    {
      id: 'leisure_memo_book',
      label: '翻看桌畔的悠闲生活备忘录',
      prompt: '按 [E] 翻看桌畔的悠闲生活备忘录',
      x: -3.15,
      z: 1.72,
      radius: 1.45,
      markerColor: 0xe8c776,
      onInteract(api) {
        const msg = MEMO_NOTES[state.memoIdx % MEMO_NOTES.length];
        state.memoIdx++;
        state.memoPulse = 1.0;
        api.playSfx('paper');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 3.6, x: -2.81, y: 0.72, z: 2.7 });
        api.notify(msg, 4600);
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.54,
      isPortal: false,
    });
    mk.group.position.set(d.x, 0.025, d.z);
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

  // ===========================================================================
  // 8. R7 零每帧 GC 动态呼吸更新
  // ===========================================================================
  const indoorEnv = {
    sunFactor: 0.5,
    duskFactor: 0.42,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.16,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.4);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength || 0.16;

    // 8a. 悬浮冰晶魔导棱镜微浮缓转、星环反向公转与交互脉动
    if (state.prismPulse > 0.001) {
      state.prismPulse = Math.max(0, state.prismPulse - safeDt * 0.62);
    }
    const pp = state.prismPulse;
    const pWave = Math.sin(pp * Math.PI);
    prismFloatPivot.position.y = 0.32 + Math.sin(elapsed * 1.9) * 0.028 + pWave * 0.065;
    prismCore.rotation.y = elapsed * (0.95 + pp * 4.2);
    prismCore.rotation.z = Math.sin(elapsed * 1.1) * 0.12;
    gimbalOuter.rotation.y = elapsed * (0.68 + pp * 2.8);
    gimbalOuter.rotation.x = 0.55 + Math.sin(elapsed * 0.85) * 0.12;
    gimbalInner.rotation.y = -elapsed * (1.05 + pp * 3.6);
    gimbalInner.rotation.z = elapsed * 0.45;
    prismCrystalMat.emissiveIntensity = 0.58 + (e.nightFactor || 0) * 0.42 + Math.sin(elapsed * 2.6) * 0.12 + pWave * 1.45;
    prismHaloMat.opacity = Math.min(0.92, 0.36 + (e.nightFactor || 0) * 0.2 + pWave * 0.48);
    const haloSc = 0.72 + Math.sin(elapsed * 2.4) * 0.06 + pWave * 0.45;
    prismHalo.scale.set(haloSc, haloSc, 1);

    if (pp > 0.005) {
      prismPulseRingMat.opacity = pWave * 0.65;
      const rSc = 0.85 + (1.0 - pp) * 1.35;
      prismPulseRing.scale.set(rSc, rSc, 1);
      prismPulseRing.rotation.z = elapsed * 1.8;
    } else if (prismPulseRingMat.opacity > 0) {
      prismPulseRingMat.opacity = 0;
    }

    // 8b. 翻看悠闲生活备忘录的暖金书页辉光脉动
    if (state.memoPulse > 0.001) {
      state.memoPulse = Math.max(0, state.memoPulse - safeDt * 0.72);
      const mp = Math.sin(state.memoPulse * Math.PI);
      memoGlowMat.opacity = mp * 0.46;
      const sc = 1.05 + (1.0 - state.memoPulse) * 0.42;
      memoGlow.scale.set(sc, sc * 0.85, 1);
    } else if (memoGlowMat.opacity > 0) {
      memoGlowMat.opacity = 0;
    }

    // 8c. 升级后的吊灯柔润水滴烛芯与暖金辉晕呼吸
    const candleLv = 0.78 + (e.duskFactor || 0) * 0.38 + (e.nightFactor || 0) * 0.55;
    for (let i = 0; i < upgradedCandleFlames.length; i++) {
      const cf = upgradedCandleFlames[i];
      const flk = 0.9 + 0.1 * Math.sin(elapsed * 8.4 + cf.phase);
      cf.flMesh.scale.set(0.95 + 0.06 * Math.cos(elapsed * 6.8 + cf.phase), flk * candleLv, 0.95 + 0.06 * Math.sin(elapsed * 6.2 + cf.phase));
      cf.hMat.opacity = Math.min(0.84, 0.36 * candleLv * flk);
    }

    // 8d. 茶具蒸汽、书签微动、油画灯条、落地灯柱、花瓣与局部光尘
    teaService.update(elapsed);
    teaBookstack.update(elapsed);
    memoBookstack.update(elapsed);

    for (let i = 0; i < wallPaintings.length; i++) {
      wallPaintings[i].update(elapsed + i * 0.5, indoorEnv);
    }
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.8, indoorEnv);
    }
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, indoorEnv);
    }
    for (let i = 0; i < propDustMotes.length; i++) {
      propDustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    updaters.length = 0;
    upgradedCandleFlames.length = 0;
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
