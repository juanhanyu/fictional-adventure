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
    '霜花落地镜实时2D+3D平面镜反射与北境雪花幻影',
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

  // 安全读取 GPT 博物馆油画贴图（共享缓存绝不 clone / 不入 tracker.tex，支持异步加载升级）
  function resolveArtTex(key) {
    try {
      const res = worldTex?.artTexture?.(key);
      if (!res) return null;
      return res.isTexture ? res : (res.map || null);
    } catch (_) {
      return null;
    }
  }

  // 安全读取纯净整石 carvedMarble PBR（绝不回退 ashlar 砖缝）
  function resolveCarvedMarbleSuite() {
    let raw = null;
    try {
      if (typeof worldTex?.carvedMarble === 'function') raw = worldTex.carvedMarble();
    } catch (_) {
      raw = null;
    }
    const marblePbr = (typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps('marble') : null) || {};
    const libMarble = texLib?.marble || null;
    return {
      map: raw?.isTexture ? raw : (raw?.map || libMarble?.map || null),
      normalMap: raw?.normalMap || raw?.userData?.normalMap || worldTex?.normals?.carvedMarble || marblePbr.normalMap || worldTex?.normals?.marble || libMarble?.normalMap || null,
      roughnessMap: raw?.roughnessMap || raw?.userData?.roughnessMap || worldTex?.roughness?.carvedMarble || marblePbr.roughnessMap || worldTex?.roughness?.marble || libMarble?.roughnessMap || null,
    };
  }
  const carvedMarbleSuite = resolveCarvedMarbleSuite();

  // 安全 PBR 法线/粗糙度挂载工具（遵循可选链安全降级铁律，不污染全局共享纹理）
  function applyPbrMaps(mat, tex, kind = 'plaster', { rx = 1, ry = 1, normalScale = 0.42, useRoughness = true } = {}) {
    const baseN = tex?.userData?.normalMap || worldTex?.normals?.[kind] || worldTex?.normals?.marble || worldTex?.normals?.plaster || null;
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

  // 精雕巴洛克贝壳/雪鸢尾浮雕顶徽（全面淘汰裸 OctahedronGeometry 顶徽！）
  const crestShellShape = new THREE.Shape();
  crestShellShape.moveTo(0, -0.09);
  crestShellShape.bezierCurveTo(0.08, -0.08, 0.17, -0.04, 0.20, 0.03);
  crestShellShape.bezierCurveTo(0.21, 0.08, 0.15, 0.11, 0.10, 0.08);
  crestShellShape.bezierCurveTo(0.11, 0.14, 0.07, 0.18, 0.035, 0.13);
  crestShellShape.bezierCurveTo(0.03, 0.20, 0.012, 0.23, 0.0, 0.23);
  crestShellShape.bezierCurveTo(-0.012, 0.23, -0.03, 0.20, -0.035, 0.13);
  crestShellShape.bezierCurveTo(-0.07, 0.18, -0.11, 0.14, -0.10, 0.08);
  crestShellShape.bezierCurveTo(-0.15, 0.11, -0.21, 0.08, -0.20, 0.03);
  crestShellShape.bezierCurveTo(-0.17, -0.04, -0.08, -0.08, 0, -0.09);
  crestShellShape.closePath();
  const carvedCrestGeo = tracker.geo(new THREE.ExtrudeGeometry(crestShellShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.011,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  const crestPearlGeo = tracker.geo(new THREE.SphereGeometry(0.042, 12, 10));
  const crestRibGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.012, 0.15, 8));

  function createCarvedShellIrisCrest(mat, scale = 1.0, accentMat = null) {
    const cg = new THREE.Group();
    const shell = new THREE.Mesh(carvedCrestGeo, mat);
    shell.position.z = -0.016;
    cg.add(shell);
    const pearl = new THREE.Mesh(crestPearlGeo, accentMat || mat);
    pearl.scale.set(1.0, 1.15, 0.62);
    pearl.position.set(0, 0.015, 0.028);
    cg.add(pearl);
    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(crestRibGeo, mat);
      rib.position.set(i * 0.038, 0.075 - Math.abs(i) * 0.014, 0.024);
      rib.rotation.z = -i * 0.24;
      cg.add(rib);
    }
    if (scale !== 1.0) cg.scale.setScalar(scale);
    return cg;
  }

  // 纤细 12 面精切窗顶折射水晶垂坠棱镜 + 细金丝挂链（纤细琢面，彻底告别肥胖乳白大蒜！）
  const cutPrismGeo = makeLatheGeo([
    [0.003, -0.14],
    [0.022, -0.08],
    [0.036, -0.01],
    [0.032, 0.05],
    [0.018, 0.10],
    [0.003, 0.135],
  ], 12);
  const cutBeadGeo = tracker.geo(new THREE.SphereGeometry(0.016, 10, 8));
  const chainWireGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 1.0, 6));

  function createCutCrystalDrop(crystalMat, chainMat, { scale = 1.0, chainLen = 0.22 } = {}) {
    const dg = new THREE.Group();
    const chain = new THREE.Mesh(chainWireGeo, chainMat);
    chain.scale.y = Math.max(0.06, chainLen);
    chain.position.y = -chainLen * 0.5;
    const topBead = new THREE.Mesh(cutBeadGeo, crystalMat);
    topBead.scale.setScalar(scale);
    topBead.position.y = -chainLen * 0.45;
    const capRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.018 * scale, 0.004, 6, 12)), chainMat);
    capRing.rotation.x = Math.PI * 0.5;
    capRing.position.y = -chainLen;
    const prism = new THREE.Mesh(cutPrismGeo, crystalMat);
    prism.scale.setScalar(scale);
    prism.position.y = -chainLen - 0.13 * scale;
    dg.add(chain, topBead, capRing, prism);
    return dg;
  }

  // 精致四角软耳尖 + 收薄柔顺车缝刃 + 放射褶皱织纹抱枕网格（自动适配平躺/斜倚，彻底告别硬块/公文包！）
  function makePlushPillowGeo(w = 0.78, h = 0.36, d = 0.44) {
    const upright = d < h;
    const geo = new THREE.BoxGeometry(1, 1, 1, 20, upright ? 20 : 8, upright ? 8 : 20);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const ux = pos.getX(i) * 2.0; // -1..1
      const uy = pos.getY(i) * 2.0;
      const uz = pos.getZ(i) * 2.0;
      if (!upright) {
        const ax = Math.abs(ux);
        const az = Math.abs(uz);
        const edgeMax = Math.max(ax, az);
        const cornerF = Math.pow(ax * az, 1.8);
        const edgeInward = 0.032 * Math.pow(edgeMax, 2.0) * (1.0 - Math.pow(ax * az, 0.7));
        const sx = ux * (1.0 + 0.068 * cornerF - edgeInward);
        const sz = uz * (1.0 + 0.068 * cornerF - edgeInward);
        const r2 = Math.min(1.0, (ux * ux + uz * uz) * 0.5);
        const dome = Math.pow(Math.max(0.0, 1.0 - Math.pow(edgeMax, 2.0)), 0.58);
        const pinch = 0.075 + 0.925 * dome;
        const dimple = 1.0 - 0.14 * Math.exp(-r2 * 6.5);
        const crease = (Math.sin(Math.atan2(uz, ux) * 4.0 + r2 * 4.0) * 0.024 * Math.sqrt(r2)
          + Math.cos(ux * 6.5 - uz * 5.2) * 0.012) * dome;
        const sy = uy * pinch * dimple + crease * uy;
        pos.setXYZ(i, sx * w * 0.5, sy * h * 0.5, sz * d * 0.5);
      } else {
        const ax = Math.abs(ux);
        const ay = Math.abs(uy);
        const edgeMax = Math.max(ax, ay);
        const cornerF = Math.pow(ax * ay, 1.8);
        const edgeInward = 0.032 * Math.pow(edgeMax, 2.0) * (1.0 - Math.pow(ax * ay, 0.7));
        const sx = ux * (1.0 + 0.068 * cornerF - edgeInward);
        const sy = uy * (1.0 + 0.068 * cornerF - edgeInward);
        const r2 = Math.min(1.0, (ux * ux + uy * uy) * 0.5);
        const dome = Math.pow(Math.max(0.0, 1.0 - Math.pow(edgeMax, 2.0)), 0.58);
        const pinch = 0.075 + 0.925 * dome;
        const dimple = 1.0 - 0.12 * Math.exp(-r2 * 6.5);
        const crease = (Math.sin(Math.atan2(uy, ux) * 4.0 + r2 * 4.0) * 0.024 * Math.sqrt(r2)
          + Math.cos(ux * 6.5 - uy * 5.2) * 0.012) * dome;
        const sz = uz * pinch * dimple + crease * uz;
        pos.setXYZ(i, sx * w * 0.5, sy * h * 0.5, sz * d * 0.5);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 严格贴合收薄车缝刃的床枕金边滚条（复用抱枕边界公式，四角同步舒展软耳尖，零 Z-fighting！）
  function makeBedPillowPipingGeo(w = 0.86, d = 0.48, expand = 0.006) {
    const hw = w * 0.5 + expand;
    const hd = d * 0.5 + expand;
    const pts = [];
    const perEdge = 16;
    for (let e = 0; e < 4; e++) {
      for (let k = 0; k < perEdge; k++) {
        const t = -1.0 + (2.0 * k) / perEdge;
        let ux = 0;
        let uz = 0;
        if (e === 0) { ux = t; uz = -1.0; }
        else if (e === 1) { ux = 1.0; uz = t; }
        else if (e === 2) { ux = -t; uz = 1.0; }
        else { ux = -1.0; uz = -t; }
        const ax = Math.abs(ux);
        const az = Math.abs(uz);
        const cornerF = Math.pow(ax * az, 1.8);
        const edgeInward = 0.032 * (1.0 - Math.pow(ax * az, 0.7));
        const sx = ux * (1.0 + 0.068 * cornerF - edgeInward);
        const sz = uz * (1.0 + 0.068 * cornerF - edgeInward);
        pts.push(new THREE.Vector3(sx * hw, 0, sz * hd));
      }
    }
    return tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.0095, 8, true));
  }

  // 顶点雕塑多弧波浪裙边垂幔（真实褶皱布面 + 细金滚边，彻底替代裸圆管橡胶香肠！）
  function makeScallopedValance(totalW, topY, dropMin, dropMax, arches, clothMat, trimMat, zOff = 0) {
    const vg = new THREE.Group();
    const segsX = Math.max(36, arches * 18);
    const segsY = 12;
    const geo = new THREE.PlaneGeometry(totalW, 1.0, segsX, segsY);
    const pos = geo.attributes.position;
    const bottomPts = [];
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i); // +0.5 top .. -0.5 bottom
      const u = Math.max(0, Math.min(1, px / totalW + 0.5)); // 0..1
      const v = 0.5 - py; // 0 top .. 1 bottom
      const archPhase = (u * arches) % 1.0;
      const sag = Math.max(0, Math.sin(archPhase * Math.PI));
      const localDrop = dropMin + (dropMax - dropMin) * Math.pow(sag, 0.85);
      const y = topY - v * localDrop;
      // 柔和悬垂弧褶（每跨内部形成 3 道同心悬链波纹 + 外凸垂坠厚度）
      const fold = Math.sin(v * Math.PI * 3.0) * 0.018 * sag * Math.sin(v * Math.PI)
        + Math.sin(archPhase * Math.PI * 5.0) * 0.007 * v;
      const z = zOff + 0.015 + sag * v * 0.042 + fold;
      pos.setXYZ(i, px, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    const cloth = new THREE.Mesh(tracker.geo(geo), clothMat);
    vg.add(cloth);

    // 底部细腻香槟金编织滚边线（精准贴合波浪裙边下沿）
    for (let s = 0; s <= segsX; s++) {
      const u = s / segsX;
      const px = (u - 0.5) * totalW;
      const archPhase = (u * arches) % 1.0;
      const sag = Math.max(0, Math.sin(archPhase * Math.PI));
      const localDrop = dropMin + (dropMax - dropMin) * Math.pow(sag, 0.85);
      const y = topY - localDrop;
      const z = zOff + 0.018 + sag * 0.042;
      bottomPts.push(new THREE.Vector3(px, y, z));
    }
    const trimCurve = new THREE.CatmullRomCurve3(bottomPts);
    const trimMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(trimCurve, segsX + 8, 0.011, 7, false)), trimMat);
    vg.add(trimMesh);
    return vg;
  }

  // 柔和圆形微光晕贴图（室内浮尘与柔和雪粒专用，绝无硬菱形多边形/白十字！）
  const softDustTex = makeCanvasTex(64, 64, (c, w, h) => {
    const g = c.createRadialGradient(w * 0.5, h * 0.5, 0.5, w * 0.5, h * 0.5, w * 0.48);
    g.addColorStop(0.0, 'rgba(255,255,255,0.96)');
    g.addColorStop(0.32, 'rgba(232,246,255,0.58)');
    g.addColorStop(0.68, 'rgba(196,230,255,0.16)');
    g.addColorStop(1.0, 'rgba(186,230,253,0.0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });

  // 典雅皇家蓝 + 雪白淡金维斯特利亚缠枝织毯贴图（明亮通透贵族闺房风格，衬托主角靴底阴影）
  function makeWisteriaCarpetTex() {
    return makeCanvasTex(1024, 512, (c, w, h) => {
      // 1. 最外圈皇家蓝绒面框带
      c.fillStyle = '#1c4ec4';
      c.fillRect(0, 0, w, h);

      // 细腻织毯绒毛斜纹肌理
      for (let y = 0; y < h; y += 2) {
        c.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(15,35,90,0.045)';
        c.fillRect(0, y, w, 1);
      }

      // 2. 淡香槟金外框线与雪瓷白维斯特利亚缠枝画框带
      c.strokeStyle = '#ead190';
      c.lineWidth = 6;
      c.strokeRect(18, 18, w - 36, h - 36);

      c.fillStyle = '#edf5fe';
      c.fillRect(34, 34, w - 68, h - 68);

      // 雪白框带细密亚麻经纬
      for (let x = 34; x < w - 34; x += 6) {
        c.fillStyle = 'rgba(22,88,235,0.028)';
        c.fillRect(x, 34, 1, h - 68);
      }

      // 缠枝雪莲与维斯特利亚卷草纹沿雪白花边连续铺陈
      c.strokeStyle = 'rgba(22,88,235,0.48)';
      c.lineWidth = 2.6;
      for (let x = 76; x <= w - 76; x += 48) {
        for (const by of [58, h - 58]) {
          c.beginPath();
          c.arc(x, by, 13, 0, Math.PI * 2);
          c.stroke();
          c.fillStyle = 'rgba(232,199,118,0.72)';
          c.beginPath();
          c.arc(x, by, 4.2, 0, Math.PI * 2);
          c.fill();
          c.beginPath();
          c.moveTo(x - 24, by);
          c.quadraticCurveTo(x - 12, by - 12, x, by - 13);
          c.quadraticCurveTo(x + 12, by + 12, x + 24, by);
          c.stroke();
        }
      }
      for (let y = 104; y <= h - 104; y += 44) {
        for (const bx of [58, w - 58]) {
          c.beginPath();
          c.arc(bx, y, 11, 0, Math.PI * 2);
          c.stroke();
          c.fillStyle = 'rgba(232,199,118,0.72)';
          c.beginPath();
          c.arc(bx, y, 3.8, 0, Math.PI * 2);
          c.fill();
        }
      }

      // 3. 皇家蓝与淡金双线内收边
      c.strokeStyle = '#1658eb';
      c.lineWidth = 5;
      c.strokeRect(82, 82, w - 164, h - 164);
      c.strokeStyle = '#e8c776';
      c.lineWidth = 3;
      c.strokeRect(92, 92, w - 184, h - 184);

      // 4. 中央主毯面：明亮晴空皇家蓝 → 冰青柔光渐变（高雅明快，让深靛蓝靴底阴影清晰凸显）
      const fieldGrad = c.createRadialGradient(w * 0.5, h * 0.5, 45, w * 0.5, h * 0.5, w * 0.48);
      fieldGrad.addColorStop(0.0, '#6298ee');
      fieldGrad.addColorStop(0.45, '#3b73dc');
      fieldGrad.addColorStop(0.85, '#2558c4');
      fieldGrad.addColorStop(1.0, '#1d4ab2');
      c.fillStyle = fieldGrad;
      c.fillRect(96, 96, w - 192, h - 192);

      // 中央主毯面优雅淡银蓝暗花菱格
      c.strokeStyle = 'rgba(234,244,255,0.16)';
      c.lineWidth = 1.6;
      for (let y = 128; y < h - 110; y += 48) {
        for (let x = 136; x < w - 110; x += 56) {
          c.beginPath();
          c.moveTo(x, y - 16);
          c.quadraticCurveTo(x + 8, y - 6, x + 20, y);
          c.quadraticCurveTo(x + 8, y + 6, x, y + 16);
          c.quadraticCurveTo(x - 8, y + 6, x - 20, y);
          c.quadraticCurveTo(x - 8, y - 6, x, y - 16);
          c.closePath();
          c.stroke();
        }
      }

      // 四角雪白淡金巴洛克折角云纹角花
      const corners = [
        [104, 104, 1, 1],
        [w - 104, 104, -1, 1],
        [104, h - 104, 1, -1],
        [w - 104, h - 104, -1, -1],
      ];
      corners.forEach(([cx, cy, sx, sy]) => {
        c.save();
        c.translate(cx, cy);
        c.scale(sx, sy);
        c.fillStyle = 'rgba(244,250,255,0.82)';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(82, 0);
        c.quadraticCurveTo(44, 14, 34, 34);
        c.quadraticCurveTo(14, 44, 0, 82);
        c.closePath();
        c.fill();
        c.strokeStyle = '#e8c776';
        c.lineWidth = 3;
        c.stroke();
        c.fillStyle = '#1658eb';
        c.beginPath();
        c.arc(20, 20, 7, 0, Math.PI * 2);
        c.fill();
        c.restore();
      });

      // 5. 中央雪白淡金维斯特利亚椭圆星霜花徽
      c.save();
      c.translate(w * 0.5, h * 0.5);
      c.fillStyle = 'rgba(242,248,255,0.92)';
      c.beginPath();
      c.ellipse(0, 0, 178, 94, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#e8c776';
      c.lineWidth = 5;
      c.stroke();

      c.strokeStyle = 'rgba(22,88,235,0.55)';
      c.lineWidth = 2.5;
      c.beginPath();
      c.ellipse(0, 0, 160, 80, 0, 0, Math.PI * 2);
      c.stroke();

      // 中央八瓣雪莲与淡金星芒
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        c.save();
        c.rotate(a);
        c.fillStyle = i % 2 === 0 ? 'rgba(37,99,235,0.28)' : 'rgba(232,199,118,0.42)';
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(18, -26, 0, -64);
        c.quadraticCurveTo(-18, -26, 0, 0);
        c.fill();
        c.restore();
      }
      c.fillStyle = '#ffffff';
      c.strokeStyle = '#e8c776';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, 16, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    });
  }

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
  const matIceVelvet = applyPbrMaps(tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x5a82e8,
    roughness: 0.84,
    metalness: 0.04,
    sheen: 0.45,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color(0xdbeafe),
    side: THREE.DoubleSide,
  })), null, 'tapestry', { rx: 3, ry: 3, normalScale: 0.48 });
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

  // 1.1 自绘 512×512 丝缎抛光暖橡木交错拼花地板 + 256×256 磨光雪瓷大理石镶边带三通道 PBR（抛光面 0.38–0.56，深木缝/石缝 0.90–0.96，零塑料反光）
  function makeOwnroomOakParquetSuite(rx = 8.6, ry = 4.2) {
    if (typeof document === 'undefined' || !document.createElement) {
      return { map: null, normalMap: null, roughnessMap: null };
    }
    const sz = 512;
    const invSz = 1 / sz;
    const cMap = document.createElement('canvas'); cMap.width = sz; cMap.height = sz;
    const mCtx = cMap.getContext('2d');
    const cRough = document.createElement('canvas'); cRough.width = sz; cRough.height = sz;
    const rCtx = cRough.getContext('2d');
    const cNorm = document.createElement('canvas'); cNorm.width = sz; cNorm.height = sz;
    const nCtx = cNorm.getContext('2d');
    if (!mCtx || !rCtx || !nCtx || typeof mCtx.createImageData !== 'function') {
      return { map: null, normalMap: null, roughnessMap: null };
    }
    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
    const lerp = (a, b, t) => a + (b - a) * t;
    const smoothstep = (e0, e1, x) => {
      const t = clamp01((x - e0) / (e1 - e0));
      return t * t * (3 - 2 * t);
    };
    const hash2i = (ix, iy, s) => {
      let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 1442695041);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const makePeriodicN = (px, py, s) => {
      const st = px + 1;
      const tbl = new Float32Array(st * (py + 1));
      for (let y = 0; y < py; y++) {
        for (let x = 0; x < px; x++) tbl[y * st + x] = hash2i(x, y, s);
        tbl[y * st + px] = tbl[y * st];
      }
      for (let x = 0; x <= px; x++) tbl[py * st + x] = tbl[x];
      return (u, v) => {
        const fx = u * px, fy = v * py;
        const x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = fx - x0, ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const ix = ((x0 % px) + px) % px, iy = ((y0 % py) + py) % py;
        const i0 = iy * st + ix;
        const a = tbl[i0] + (tbl[i0 + 1] - tbl[i0]) * sx;
        const b = tbl[i0 + st] + (tbl[i0 + st + 1] - tbl[i0 + st]) * sx;
        return a + (b - a) * sy;
      };
    };
    const fiberN = makePeriodicN(8, 48, 43103);
    const poreN = makePeriodicN(16, 96, 43133);
    const waxN = makePeriodicN(8, 8, 43159);
    const mImg = mCtx.createImageData(sz, sz);
    const rImg = rCtx.createImageData(sz, sz);
    const nImg = nCtx.createImageData(sz, sz);
    const mDst = mImg.data, rDst = rImg.data, nDst = nImg.data;
    const height = new Float32Array(sz * sz);

    const rows = 8; // 8 条横向贵族宽橡木板带（带法式交错端缝，100% 周期无缝）
    const cols = 2;
    const grooveCross = 0.036;
    const bevelCross = 0.082;
    const grooveEnd = 0.0085;
    const bevelEnd = 0.020;

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowBase = y * sz;
      const fy = v * rows;
      const ryIdx = Math.floor(fy) % rows;
      const ly = fy - Math.floor(fy);
      const rowShift = ((ryIdx * 0.375) % 1.0);

      for (let x = 0; x < sz; x++) {
        const u = x * invSz;
        const fx = ((u + rowShift) % 1.0) * cols;
        const cxIdx = Math.floor(fx) % cols;
        const lx = fx - Math.floor(fx);

        const h1 = hash2i(cxIdx, ryIdx, 43201);
        const h2 = hash2i(cxIdx, ryIdx, 43223);
        const h3 = hash2i(cxIdx, ryIdx, 43261);
        const h4 = hash2i(cxIdx, ryIdx, 43291);
        const plankTone = 1.0 + (h1 - 0.5) * 0.165;
        const plankWarm = (h2 - 0.5) * 15.0;
        const plankGloss = (h3 - 0.5) * 0.092;
        const plankH = (h4 - 0.5) * 0.034;

        const dCross = Math.min(ly, 1.0 - ly);
        const dEnd = Math.min(lx, 1.0 - lx);
        const maskCross = smoothstep(grooveCross * 0.5, grooveCross * 1.15, dCross);
        const maskEnd = smoothstep(grooveEnd * 0.5, grooveEnd * 1.15, dEnd);
        const plankMask = maskCross * maskEnd;
        const bevelCrossR = smoothstep(grooveCross, grooveCross + bevelCross, dCross);
        const bevelEndR = smoothstep(grooveEnd, grooveEnd + bevelEnd, dEnd);
        const bevelRamp = Math.min(bevelCrossR, bevelEndR);
        const seamAO = Math.min(
          smoothstep(grooveCross * 0.35, grooveCross + bevelCross * 2.1, dCross),
          smoothstep(grooveEnd * 0.35, grooveEnd + bevelEnd * 2.1, dEnd)
        );

        const lu = (lx + h1 * 0.71) % 1.0;
        const lv = (ly + h2 * 0.63) % 1.0;
        const fNoise = fiberN(lu, lv);
        const pNoise = poreN(lu, lv);
        const wMod = waxN(u, v);
        const speck = hash2i(x, y, 43319);

        const cathedral = Math.sin(lv * 10.2 + Math.sin(lu * Math.PI * 2.0 + h3 * 6.28) * 1.4 + (fNoise - 0.5) * 3.1);
        const ringBand = smoothstep(-0.34, 0.72, cathedral);
        const darkPore = pNoise < 0.17 ? (0.17 - pNoise) / 0.17 : 0.0;
        const fineStreak = (fNoise - 0.5) * 1.0;

        const grainH = (ringBand - 0.5) * 0.046 + fineStreak * 0.026 - darkPore * 0.064 + (speck - 0.5) * 0.010;
        const boardH = 0.72 + plankH + bevelRamp * 0.13 + grainH;
        const grooveH = 0.12 + (speck - 0.5) * 0.02;
        height[rowBase + x] = clamp01(lerp(grooveH, boardH, plankMask));

        const grainCol = (ringBand - 0.5) * 18 + fineStreak * 10 - darkPore * 23;
        let wr = (182 + plankWarm * 0.60) * plankTone + grainCol * 1.0;
        let wg = (144 + plankWarm * 0.32) * plankTone + grainCol * 0.80;
        let wb = (103 - plankWarm * 0.34) * plankTone + grainCol * 0.58;
        const hiRim = (1.0 - smoothstep(grooveCross, grooveCross + bevelCross * 1.1, ly)) * plankMask;
        const loRim = (1.0 - smoothstep(grooveCross, grooveCross + bevelCross * 1.1, 1.0 - ly)) * plankMask;
        const rimDelta = hiRim * 9.5 - loRim * 11.5;
        const aoMul = 0.78 + seamAO * 0.22;
        wr = (wr + rimDelta) * aoMul;
        wg = (wg + rimDelta * 0.85) * aoMul;
        wb = (wb + rimDelta * 0.66) * aoMul;

        const r = lerp(52, wr, plankMask);
        const g = lerp(38, wg, plankMask);
        const b = lerp(26, wb, plankMask);

        // 温润哑光暖橡木板面 0.58–0.76，导管/倒角 0.70–0.86，深 V 木缝 0.90–0.96
        let woodFaceRough =
          0.642 +
          plankGloss +
          (1.0 - ringBand) * 0.066 +
          (wMod - 0.5) * 0.056 +
          (speck - 0.5) * 0.022;
        woodFaceRough = Math.max(0.58, Math.min(0.76, woodFaceRough));
        const woodRough = Math.min(0.86, woodFaceRough + darkPore * 0.16 + (1.0 - seamAO) * 0.14);
        const grooveRough = Math.max(0.90, Math.min(0.96, 0.935 + (speck - 0.5) * 0.032));
        const rb = (clamp01(lerp(grooveRough, woodRough, plankMask)) * 255 + 0.5) | 0;

        const p = (rowBase + x) << 2;
        mDst[p] = clamp255(r) | 0; mDst[p + 1] = clamp255(g) | 0; mDst[p + 2] = clamp255(b) | 0; mDst[p + 3] = 255;
        rDst[p] = rb; rDst[p + 1] = rb; rDst[p + 2] = rb; rDst[p + 3] = 255;
      }
    }

    const nStrength = 3.0;
    for (let y = 0; y < sz; y++) {
      const ym = (y - 1 + sz) & (sz - 1), yp = (y + 1) & (sz - 1);
      const rowM = ym * sz, rowC = y * sz, rowP = yp * sz;
      for (let x = 0; x < sz; x++) {
        const xm = (x - 1 + sz) & (sz - 1), xp = (x + 1) & (sz - 1);
        const gx = (height[rowM + xp] + 2 * height[rowC + xp] + height[rowP + xp]) - (height[rowM + xm] + 2 * height[rowC + xm] + height[rowP + xm]);
        const gy = (height[rowP + xm] + 2 * height[rowP + x] + height[rowP + xp]) - (height[rowM + xm] + 2 * height[rowM + x] + height[rowM + xp]);
        let nx = -gx * nStrength, ny = -gy * nStrength, nz = 1.0;
        const invL = 1.0 / Math.hypot(nx, ny, nz);
        nx *= invL; ny *= invL; nz *= invL;
        const p = (rowC + x) << 2;
        nDst[p] = clamp255((nx * 0.5 + 0.5) * 255 + 0.5) | 0;
        nDst[p + 1] = clamp255((ny * 0.5 + 0.5) * 255 + 0.5) | 0;
        nDst[p + 2] = clamp255((nz * 0.5 + 0.5) * 255 + 0.5) | 0;
        nDst[p + 3] = 255;
      }
    }

    mCtx.putImageData(mImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    nCtx.putImageData(nImg, 0, 0);
    const wrapP = (canvas, isColor) => {
      const t = tracker.tex(new THREE.CanvasTexture(canvas));
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      if (isColor && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      else if (!isColor && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    };
    return { map: wrapP(cMap, true), normalMap: wrapP(cNorm, false), roughnessMap: wrapP(cRough, false) };
  }

  function makeOwnroomMarbleBorderSuite() {
    if (typeof document === 'undefined' || !document.createElement) {
      return { map: null, normalMap: null, roughnessMap: null };
    }
    const sz = 256;
    const invSz = 1 / sz;
    const cMap = document.createElement('canvas'); cMap.width = sz; cMap.height = sz;
    const mCtx = cMap.getContext('2d');
    const cRough = document.createElement('canvas'); cRough.width = sz; cRough.height = sz;
    const rCtx = cRough.getContext('2d');
    const cNorm = document.createElement('canvas'); cNorm.width = sz; cNorm.height = sz;
    const nCtx = cNorm.getContext('2d');
    if (!mCtx || !rCtx || !nCtx || typeof mCtx.createImageData !== 'function') {
      return { map: null, normalMap: null, roughnessMap: null };
    }
    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
    const lerp = (a, b, t) => a + (b - a) * t;
    const smoothstep = (e0, e1, x) => {
      const t = clamp01((x - e0) / (e1 - e0));
      return t * t * (3 - 2 * t);
    };
    const hash2i = (ix, iy, s) => {
      let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 1442695041);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const makePeriodicN = (px, py, s) => {
      const st = px + 1;
      const tbl = new Float32Array(st * (py + 1));
      for (let y = 0; y < py; y++) {
        for (let x = 0; x < px; x++) tbl[y * st + x] = hash2i(x, y, s);
        tbl[y * st + px] = tbl[y * st];
      }
      for (let x = 0; x <= px; x++) tbl[py * st + x] = tbl[x];
      return (u, v) => {
        const fx = u * px, fy = v * py;
        const x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = fx - x0, ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const ix = ((x0 % px) + px) % px, iy = ((y0 % py) + py) % py;
        const i0 = iy * st + ix;
        const a = tbl[i0] + (tbl[i0 + 1] - tbl[i0]) * sx;
        const b = tbl[i0 + st] + (tbl[i0 + st + 1] - tbl[i0 + st]) * sx;
        return a + (b - a) * sy;
      };
    };
    const warpN = makePeriodicN(6, 6, 44111);
    const cloudN = makePeriodicN(12, 12, 44137);
    const grainN = makePeriodicN(24, 24, 44171);
    const mImg = mCtx.createImageData(sz, sz);
    const rImg = rCtx.createImageData(sz, sz);
    const nImg = nCtx.createImageData(sz, sz);
    const mDst = mImg.data, rDst = rImg.data, nDst = nImg.data;
    const height = new Float32Array(sz * sz);
    const cells = 2;
    const groutHalf = 0.013;
    const bevelW = 0.026;
    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowBase = y * sz;
      const fy = v * cells;
      const gy = Math.floor(fy) % cells;
      const ly = fy - Math.floor(fy);
      for (let x = 0; x < sz; x++) {
        const u = x * invSz;
        const fx = u * cells;
        const gx = Math.floor(fx) % cells;
        const lx = fx - Math.floor(fx);
        const h1 = hash2i(gx, gy, 44201);
        const h2 = hash2i(gx, gy, 44221);
        const h3 = hash2i(gx, gy, 44249);
        const gN = grainN(u, v);
        const speck = hash2i(x, y, 44267);
        const edgeDist = Math.min(Math.min(lx, 1 - lx), Math.min(ly, 1 - ly));
        const tileMask = smoothstep(groutHalf - 0.003, groutHalf + 0.005, edgeDist);
        const bevelRamp = smoothstep(groutHalf, groutHalf + bevelW, edgeDist);
        const creviceAO = smoothstep(groutHalf * 0.5, groutHalf + bevelW * 2.1, edgeDist);
        const tu = (lx * 0.7 + h1 * 0.69) % 1.0;
        const tv = (ly * 0.7 + h2 * 0.61) % 1.0;
        const wv = warpN(tu, tv);
        const cl = cloudN(tu, tv);
        const phase = (tu * 1.55 + tv * (h3 > 0.5 ? 1.1 : -1.1)) * Math.PI * 2.0 + wv * Math.PI * 2.4;
        const vein = Math.pow(1.0 - Math.abs(Math.sin(phase)), 10) * 0.55;
        const slabH = 0.72 + (h3 - 0.5) * 0.03 + bevelRamp * 0.12 + (cl - 0.5) * 0.03 + (gN - 0.5) * 0.022 - vein * 0.045;
        height[rowBase + x] = clamp01(lerp(0.16 + (speck - 0.5) * 0.025, slabH, tileMask));
        const tone = 1.0 + (h1 - 0.5) * 0.11;
        const cool = (h2 - 0.5) * 7.0;
        let sr = (232 + cool * 0.25) * tone + (cl - 0.5) * 10 + (gN - 0.5) * 7;
        let sg = (237 + cool * 0.35) * tone + (cl - 0.5) * 10 + (gN - 0.5) * 7;
        let sb = (246 - cool * 0.30) * tone + (cl - 0.5) * 9 + (gN - 0.5) * 7;
        sr = lerp(sr, 178, vein * 0.44);
        sg = lerp(sg, 188, vein * 0.40);
        sb = lerp(sb, 208, vein * 0.34);
        const aoMul = 0.80 + creviceAO * 0.20;
        const r = lerp(132 + (gN - 0.5) * 12, sr * aoMul, tileMask);
        const g = lerp(138 + (gN - 0.5) * 12, sg * aoMul, tileMask);
        const b = lerp(148 + (gN - 0.5) * 12, sb * aoMul, tileMask);
        const wear = smoothstep(0.05, 0.25, edgeDist) * (0.45 + h3 * 0.55);
        let stoneFaceR = 0.595 - wear * 0.062 + vein * 0.088 + (1.0 - cl) * 0.046 + (gN - 0.5) * 0.052 + (speck - 0.5) * 0.018;
        stoneFaceR = Math.max(0.52, Math.min(0.70, stoneFaceR));
        const stoneR = Math.min(0.83, stoneFaceR + (1.0 - creviceAO) * 0.14);
        const groutR = Math.max(0.90, Math.min(0.96, 0.935 + (speck - 0.5) * 0.03));
        const rb = (clamp01(lerp(groutR, stoneR, tileMask)) * 255 + 0.5) | 0;
        const p = (rowBase + x) << 2;
        mDst[p] = clamp255(r) | 0; mDst[p + 1] = clamp255(g) | 0; mDst[p + 2] = clamp255(b) | 0; mDst[p + 3] = 255;
        rDst[p] = rb; rDst[p + 1] = rb; rDst[p + 2] = rb; rDst[p + 3] = 255;
      }
    }
    const nStrength = 2.6;
    for (let y = 0; y < sz; y++) {
      const ym = (y - 1 + sz) & (sz - 1), yp = (y + 1) & (sz - 1);
      const rowM = ym * sz, rowC = y * sz, rowP = yp * sz;
      for (let x = 0; x < sz; x++) {
        const xm = (x - 1 + sz) & (sz - 1), xp = (x + 1) & (sz - 1);
        const gx = (height[rowM + xp] + 2 * height[rowC + xp] + height[rowP + xp]) - (height[rowM + xm] + 2 * height[rowC + xm] + height[rowP + xm]);
        const gy = (height[rowP + xm] + 2 * height[rowP + x] + height[rowP + xp]) - (height[rowM + xm] + 2 * height[rowM + x] + height[rowM + xp]);
        let nx = -gx * nStrength, ny = -gy * nStrength, nz = 1.0;
        const invL = 1.0 / Math.hypot(nx, ny, nz);
        nx *= invL; ny *= invL; nz *= invL;
        const p = (rowC + x) << 2;
        nDst[p] = clamp255((nx * 0.5 + 0.5) * 255 + 0.5) | 0;
        nDst[p + 1] = clamp255((ny * 0.5 + 0.5) * 255 + 0.5) | 0;
        nDst[p + 2] = clamp255((nz * 0.5 + 0.5) * 255 + 0.5) | 0;
        nDst[p + 3] = 255;
      }
    }
    mCtx.putImageData(mImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    nCtx.putImageData(nImg, 0, 0);
    const mk = (canvas, isColor) => {
      const t = tracker.tex(new THREE.CanvasTexture(canvas));
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      if (isColor && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      else if (!isColor && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    };
    return { map: mk(cMap, true), normalMap: mk(cNorm, false), roughnessMap: mk(cRough, false) };
  }

  const ownroomParquetSuite = makeOwnroomOakParquetSuite(8.6, 4.2);
  const floorWoodMap = ownroomParquetSuite.map || cloneTex(worldTex.woodPlanks('warm').map, 9.6, 4.75);
  floorWoodMap.anisotropy = 8;
  const floorMat = ownroomParquetSuite.normalMap
    ? tracker.mat(new THREE.MeshStandardMaterial({
      map: floorWoodMap,
      normalMap: ownroomParquetSuite.normalMap,
      normalScale: new THREE.Vector2(0.84, 0.84),
      roughnessMap: ownroomParquetSuite.roughnessMap,
      color: 0xffffff,
      roughness: 1.0,
      metalness: 0.015,
      envMapIntensity: 0.30,
    }))
    : applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
      map: floorWoodMap,
      color: 0xf0dfca,
      roughness: 1.0,
      metalness: 0.015,
      envMapIntensity: 0.30,
    })), floorWoodMap, 'walnut', { rx: 9.6, ry: 4.75, normalScale: 0.84 });
  if (!ownroomParquetSuite.normalMap) {
    if (floorMat.normalMap) floorMat.normalMap.anisotropy = 8;
    if (floorMat.roughnessMap) floorMat.roughnessMap.anisotropy = 8;
    floorMat.customProgramCacheKey = () => 'ownroom_satin_oak_floor_v3';
    floorMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          #ifdef USE_MAP
            float plankMacro = sin(vMapUv.x * 1.37 + sin(vMapUv.y * 2.13) * 1.4) * 0.5
              + cos(vMapUv.y * 1.91 - vMapUv.x * 0.73) * 0.5;
            float plankLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            float seamAO = mix(0.84, 1.0, smoothstep(0.015, 0.068, plankLuma));
            vec3 toneShift = vec3(1.0 + plankMacro * 0.075, 1.0 + plankMacro * 0.058, 1.0 + plankMacro * 0.036);
            diffuseColor.rgb *= toneShift * seamAO;
          #endif`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `float roughnessFactor = roughness;
          #ifdef USE_ROUGHNESSMAP
            vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
            float waxWave = sin(vRoughnessMapUv.x * 1.73 + cos(vRoughnessMapUv.y * 2.41) * 1.3) * 0.036;
            float satinWoodR = clamp(0.65 + (texelRoughness.g - 0.50) * 0.32 + waxWave, 0.58, 0.76);
            roughnessFactor = clamp(roughness * satinWoodR, 0.58, 0.76);
          #else
            roughnessFactor = clamp(roughness * 0.66, 0.58, 0.76);
          #endif`
        );
    };
  }
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ROOM_W + 0.8, ROOM_D + 0.8)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, CENTER_Z);
  floor.receiveShadow = true;
  group.add(floor);

  // 雪瓷大理石边缘镶嵌框与纯净整石 carvedMarble 柱框材质
  const marbleMapSrc = carvedMarbleSuite.map || texLib?.marble?.map || null;
  const marbleRoughSrc = carvedMarbleSuite.roughnessMap || texLib?.marble?.roughnessMap || null;
  const marbleMap = marbleMapSrc ? cloneTex(marbleMapSrc, 7, 1) : null;
  const marbleRough = marbleRoughSrc ? cloneTex(marbleRoughSrc, 7, 1) : null;
  const matMarbleTrim = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    ...(marbleMap ? { map: marbleMap } : {}),
    ...(marbleRough ? { roughnessMap: marbleRough } : {}),
    color: 0xeef5ff,
    roughness: marbleRough ? 0.82 : 0.46,
    metalness: 0.04,
    envMapIntensity: 0.50,
  })), marbleMap, 'marble', { rx: 7, ry: 1, normalScale: 0.34, useRoughness: !marbleRough });
  const matCarvedMarble = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedMarbleSuite.map ? { map: carvedMarbleSuite.map } : {}),
    ...(carvedMarbleSuite.roughnessMap ? { roughnessMap: carvedMarbleSuite.roughnessMap } : {}),
    color: 0xf1f6fd,
    roughness: carvedMarbleSuite.roughnessMap ? 0.84 : 0.48,
    metalness: 0.04,
    envMapIntensity: 0.48,
  })), carvedMarbleSuite.map, 'marble', { rx: 1, ry: 1, normalScale: 0.30, useRoughness: !carvedMarbleSuite.roughnessMap });

  const ownroomMarbleBorderSuite = makeOwnroomMarbleBorderSuite();
  const marbleFloorMapX = ownroomMarbleBorderSuite.map ? cloneTex(ownroomMarbleBorderSuite.map, 15.4, 0.72) : marbleMap;
  const marbleFloorNormX = ownroomMarbleBorderSuite.normalMap ? cloneTex(ownroomMarbleBorderSuite.normalMap, 15.4, 0.72) : null;
  const marbleFloorRoughX = ownroomMarbleBorderSuite.roughnessMap ? cloneTex(ownroomMarbleBorderSuite.roughnessMap, 15.4, 0.72) : marbleRough;
  const marbleFloorMapZ = ownroomMarbleBorderSuite.map ? cloneTex(ownroomMarbleBorderSuite.map, 0.68, 7.4) : marbleMap;
  const marbleFloorNormZ = ownroomMarbleBorderSuite.normalMap ? cloneTex(ownroomMarbleBorderSuite.normalMap, 0.68, 7.4) : null;
  const marbleFloorRoughZ = ownroomMarbleBorderSuite.roughnessMap ? cloneTex(ownroomMarbleBorderSuite.roughnessMap, 0.68, 7.4) : marbleRough;
  const matMarbleFloorX = tracker.mat(new THREE.MeshStandardMaterial({
    ...(marbleFloorMapX ? { map: marbleFloorMapX } : {}),
    ...(marbleFloorNormX ? { normalMap: marbleFloorNormX, normalScale: new THREE.Vector2(0.58, 0.58) } : {}),
    ...(marbleFloorRoughX ? { roughnessMap: marbleFloorRoughX } : {}),
    color: ownroomMarbleBorderSuite.map ? 0xf6f9fe : 0xeef5ff,
    roughness: ownroomMarbleBorderSuite.roughnessMap ? 1.0 : 0.62,
    metalness: 0.015,
    envMapIntensity: 0.32,
  }));
  const matMarbleFloorZ = tracker.mat(new THREE.MeshStandardMaterial({
    ...(marbleFloorMapZ ? { map: marbleFloorMapZ } : {}),
    ...(marbleFloorNormZ ? { normalMap: marbleFloorNormZ, normalScale: new THREE.Vector2(0.58, 0.58) } : {}),
    ...(marbleFloorRoughZ ? { roughnessMap: marbleFloorRoughZ } : {}),
    color: ownroomMarbleBorderSuite.map ? 0xf6f9fe : 0xeef5ff,
    roughness: ownroomMarbleBorderSuite.roughnessMap ? 1.0 : 0.62,
    metalness: 0.015,
    envMapIntensity: 0.32,
  }));

  const borderBack = box(ROOM_W, 0.03, 1.45, matMarbleFloorX, group, 0, 0.012, BACK_Z + 0.72);
  borderBack.receiveShadow = true;
  const borderLeft = box(1.35, 0.03, ROOM_D, matMarbleFloorZ, group, -ROOM_HALF_W + 0.68, 0.012, CENTER_Z);
  const borderRight = box(1.35, 0.03, ROOM_D, matMarbleFloorZ, group, ROOM_HALF_W - 0.68, 0.012, CENTER_Z);
  borderLeft.receiveShadow = true;
  borderRight.receiveShadow = true;

  // 中央典雅皇家蓝 + 雪白淡金维斯特利亚缠枝立体织毯（真 3D 绒毯厚度 + 丝绒柔光 + 织边流苏，顶面 y=0.022 确保不吞主角阴影）
  const CARPET_TOP_Y = 0.022;
  const carpetTex = makeWisteriaCarpetTex();
  const carpetMat = applyPbrMaps(tracker.mat(new THREE.MeshPhysicalMaterial({
    map: carpetTex,
    roughness: 0.88,
    metalness: 0.02,
    sheen: 0.58,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color(0xe0f2fe),
  })), carpetTex, 'tapestry', { rx: 6, ry: 3, normalScale: 0.34, useRoughness: false });
  const carpetEdgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdceafb,
    roughness: 0.82,
    metalness: 0.06,
  }));
  const mainCarpetSlab = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(16.4, 0.016, 5.8)),
    [carpetEdgeMat, carpetEdgeMat, carpetMat, carpetEdgeMat, carpetEdgeMat, carpetEdgeMat]
  );
  mainCarpetSlab.position.set(0, CARPET_TOP_Y - 0.008, 0.15);
  mainCarpetSlab.receiveShadow = true;
  group.add(mainCarpetSlab);

  // 地毯四沿精致编织雪白淡金包边绳与左右细密手工丝线流苏（零塑料黄钉点！）
  const carpetCordMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe9d499,
    roughness: 0.62,
    metalness: 0.28,
  }));
  const carpetFringeIvoryMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8fe,
    roughness: 0.82,
    metalness: 0.04,
  }));
  box(16.46, 0.014, 0.036, carpetCordMat, group, 0, CARPET_TOP_Y - 0.005, -2.75);
  box(16.46, 0.014, 0.036, carpetCordMat, group, 0, CARPET_TOP_Y - 0.005, 3.05);
  [-8.21, 8.21].forEach((fx) => {
    box(0.042, 0.014, 5.82, carpetCordMat, group, fx, CARPET_TOP_Y - 0.005, 0.15);
  });
  const fringeGeo = tracker.geo(new THREE.BoxGeometry(0.19, 0.007, 0.034));
  const fringePlacements = [];
  [-8.31, 8.31].forEach((fx) => {
    for (let i = 0; i < 48; i++) {
      fringePlacements.push([fx, -2.69 + (i / 47) * 5.68, i % 3 === 0]);
    }
  });
  const fringeIvoryInst = new THREE.InstancedMesh(fringeGeo, carpetFringeIvoryMat, fringePlacements.filter((p) => !p[2]).length);
  const fringeGoldInst = new THREE.InstancedMesh(fringeGeo, carpetCordMat, fringePlacements.filter((p) => p[2]).length);
  const fDummy = new THREE.Object3D();
  let fiI = 0, fiG = 0;
  for (let i = 0; i < fringePlacements.length; i++) {
    const [fx, fz, isGold] = fringePlacements[i];
    fDummy.position.set(fx, 0.008, fz);
    fDummy.rotation.set(0, ((i % 5) - 2) * 0.03, 0);
    fDummy.scale.set(1, 1, 1);
    fDummy.updateMatrix();
    if (isGold) fringeGoldInst.setMatrixAt(fiG++, fDummy.matrix);
    else fringeIvoryInst.setMatrixAt(fiI++, fDummy.matrix);
  }
  fringeIvoryInst.instanceMatrix.needsUpdate = true;
  fringeGoldInst.instanceMatrix.needsUpdate = true;
  group.add(fringeIvoryInst, fringeGoldInst);

  // 1.2 四壁：下层凡尔赛立体护墙板（三阶踢脚线 + 真3D倒角凹框 + 立体腰线轨）+ 上层锦缎壁纸与凡尔赛高框护墙线脚 + 多层齿饰顶角冠线
  const wallPaperBack = cloneTex(worldTex.damaskWallpaper('#e5effb', '#b8d0ee'), 10, 2.2);
  const wallPaperSide = cloneTex(worldTex.damaskWallpaper('#e5effb', '#b8d0ee'), 5, 2.2);
  const matBackWall = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: wallPaperBack, roughness: 0.82, metalness: 0.04,
  })), wallPaperBack, 'tapestry', { rx: 10, ry: 2.2, normalScale: 0.36 });
  const matSideWall = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: wallPaperSide, roughness: 0.82, metalness: 0.04,
  })), wallPaperSide, 'tapestry', { rx: 5, ry: 2.2, normalScale: 0.36 });

  // 位于霜花镜背后的后墙遮挡列表（实时平面镜反射 Pass 中临时隐藏，确保镜后虚拟相机 100% 无障碍）
  const mirrorBackBlockers = [];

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
    mirrorBackBlockers.push(m);
  });

  // 后墙下层象牙白护墙板（连续横贯，但在右飘窗处略低为软榻背板高度 1.18m）
  mirrorBackBlockers.push(
    box(22.55, 1.5, 0.38, matIvoryWood, group, -4.125, 0.75, BACK_Z - 0.14),
    box(3.3, 1.18, 0.38, matIvoryWood, group, 8.8, 0.59, BACK_Z - 0.14),
    box(4.95, 1.5, 0.38, matIvoryWood, group, 12.925, 0.75, BACK_Z - 0.14)
  );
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

  // 共享凡尔赛护墙凹框与花饰几何（供北/侧/镜面反射南墙统一复用，零额外几何开销！）
  const wainFrameGeo = makeBeveledFrameGeo(1.36, 0.92, 0.085, 0.036, 0.014);
  const wainInnerGeo = makeBeveledFrameGeo(1.14, 0.72, 0.024, 0.018, 0.006);
  const rosetteBossGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.022, 12));
  rosetteBossGeo.rotateX(Math.PI * 0.5);

  // 镜面反射专用南侧第四面卧室合围墙（常态 visible=false 绝不挡主相机，仅在霜花镜反射 Pass 瞬时显形；
  // 配暖象牙白 + 香槟金室内柔光漫反射自发光 + 居中鎏金挂毯画作，令镜中希尔维亚身后明亮温润、贵族气度十足！）
  const reflectionSouthWallGroup = new THREE.Group();
  reflectionSouthWallGroup.name = 'ownroom_reflection_south_wall';
  reflectionSouthWallGroup.position.set(0, 0, FRONT_Z - 0.08);
  reflectionSouthWallGroup.rotation.y = Math.PI;
  reflectionSouthWallGroup.visible = false;
  const matSouthWallDamask = tracker.mat(new THREE.MeshStandardMaterial({
    map: wallPaperBack,
    color: 0xfbf7f0,
    emissive: 0xffe7c2,
    emissiveMap: wallPaperBack,
    emissiveIntensity: 0.21,
    roughness: 0.76,
    metalness: 0.03,
  }));
  const matSouthWainscotIvory = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8f3e9,
    emissive: 0xf5dfb8,
    emissiveIntensity: 0.20,
    roughness: 0.62,
    metalness: 0.04,
  })), null, 'plaster', { rx: 2, ry: 2, normalScale: 0.30 });
  const matSouthPorcelain = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6f8fc,
    emissive: 0xf4e8d2,
    emissiveIntensity: 0.20,
    roughness: 0.50,
    metalness: 0.05,
  })), null, 'plaster', { rx: 2, ry: 2, normalScale: 0.24 });
  const matSouthChampagne = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0d284,
    emissive: 0xdca94f,
    emissiveIntensity: 0.22,
    roughness: 0.34,
    metalness: 0.62,
  })), null, 'iron', { normalScale: 0.22 });
  const matSouthWindowGlow = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf0f4ff,
  }));
  const southWallUpper = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ROOM_W + 0.6, WALL_H + 0.8)), matSouthWallDamask);
  southWallUpper.position.set(0, 1.5 + (WALL_H + 0.8) * 0.5, 0);
  reflectionSouthWallGroup.add(southWallUpper);
  // 与北墙呼应的暖象牙白护墙板、三阶雪瓷踢脚线、香槟金腰线轨与雕花顶角冠线
  box(ROOM_W + 0.6, 1.5, 0.16, matSouthWainscotIvory, reflectionSouthWallGroup, 0, 0.75, 0.06);
  box(ROOM_W + 0.6, 0.16, 0.18, matSouthPorcelain, reflectionSouthWallGroup, 0, 0.08, 0.10);
  box(ROOM_W + 0.6, 0.065, 0.15, matSouthWainscotIvory, reflectionSouthWallGroup, 0, 0.195, 0.09);
  box(ROOM_W + 0.6, 0.024, 0.17, matSouthChampagne, reflectionSouthWallGroup, 0, 0.24, 0.10);
  box(ROOM_W + 0.6, 0.055, 0.16, matSouthWainscotIvory, reflectionSouthWallGroup, 0, 1.45, 0.09);
  box(ROOM_W + 0.6, 0.11, 0.22, matSouthPorcelain, reflectionSouthWallGroup, 0, 1.54, 0.10);
  box(ROOM_W + 0.6, 0.036, 0.24, matSouthChampagne, reflectionSouthWallGroup, 0, 1.495, 0.11);
  box(ROOM_W + 0.6, 0.24, 0.36, matSouthPorcelain, reflectionSouthWallGroup, 0, WALL_H - 0.10, 0.14);
  box(ROOM_W + 0.6, 0.06, 0.38, matSouthChampagne, reflectionSouthWallGroup, 0, WALL_H - 0.23, 0.15);
  // 南墙下层对称凡尔赛真 3D 护墙凹框与香槟金内线（镜中映出与北墙一致的精致护墙线脚）
  [[-7.7, 1.36], [-4.7, 1.18], [-2.9, 1.18], [-0.78, 1.24], [0.78, 1.24], [2.9, 1.18], [4.7, 1.18], [7.7, 1.36]].forEach(([swx, spw]) => {
    const ssx = spw / 1.36;
    const swf = new THREE.Mesh(wainFrameGeo, matSouthPorcelain);
    swf.scale.set(ssx, 1, 1);
    swf.position.set(swx, 0.84, 0.13);
    const swi = new THREE.Mesh(wainInnerGeo, matSouthChampagne);
    swi.scale.set(ssx, 1, 1);
    swi.position.set(swx, 0.84, 0.148);
    reflectionSouthWallGroup.add(swf, swi);
  });
  // 南墙对称雪瓷壁柱与柔和观景落地光窗（令镜中远处自然映出雅致对称法式窗光与鎏金壁柱）
  [-9.6, -5.8, -1.8, 1.8, 5.8, 9.6].forEach((spx) => {
    box(0.46, 5.7, 0.20, matSouthPorcelain, reflectionSouthWallGroup, spx, 3.3, 0.08);
    box(0.56, 0.16, 0.28, matSouthChampagne, reflectionSouthWallGroup, spx, 6.24, 0.10);
    box(0.54, 0.12, 0.26, matSouthChampagne, reflectionSouthWallGroup, spx, 0.44, 0.10);
  });
  [-3.8, 3.8].forEach((swx) => {
    const glowPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.3, 4.1)), matSouthWindowGlow);
    glowPane.position.set(swx, 3.75, 0.06);
    reflectionSouthWallGroup.add(glowPane);
    box(0.10, 4.1, 0.10, matSouthPorcelain, reflectionSouthWallGroup, swx, 3.75, 0.10);
    box(2.3, 0.08, 0.10, matSouthPorcelain, reflectionSouthWallGroup, swx, 3.85, 0.10);
    box(2.3, 0.08, 0.10, matSouthPorcelain, reflectionSouthWallGroup, swx, 2.75, 0.10);
    box(2.58, 0.18, 0.16, matSouthPorcelain, reflectionSouthWallGroup, swx, 5.85, 0.10);
    box(2.58, 0.14, 0.18, matSouthChampagne, reflectionSouthWallGroup, swx, 1.68, 0.10);
  });
  // 南墙中央 Boiserie 镶板框 + 鎏金雕花贵族挂毯花卉油画（居中挂于镜内希尔维亚身后黄金视域！）
  const southCenterBoiserie = new THREE.Mesh(makeBeveledFrameGeo(2.86, 3.92, 0.11, 0.042, 0.015), matSouthPorcelain);
  southCenterBoiserie.position.set(0, 3.75, 0.06);
  const southCenterFrame = new THREE.Mesh(makeBeveledFrameGeo(2.58, 3.64, 0.042, 0.024, 0.008), matSouthChampagne);
  southCenterFrame.position.set(0, 3.75, 0.08);
  const southCenterCrest = createCarvedShellIrisCrest(matSouthChampagne, 0.84, matSouthPorcelain);
  southCenterCrest.position.set(0, 5.66, 0.12);
  reflectionSouthWallGroup.add(southCenterBoiserie, southCenterFrame, southCenterCrest);

  const southTapestryFrame = new THREE.Group();
  southTapestryFrame.position.set(0, 3.42, 0.11);
  const stOuter = new THREE.Mesh(makeBeveledFrameGeo(1.78, 2.20, 0.12, 0.058, 0.020), matSouthChampagne);
  const stLiner = new THREE.Mesh(makeBeveledFrameGeo(1.54, 1.96, 0.045, 0.028, 0.010), matSouthWainscotIvory);
  stLiner.position.z = 0.022;
  const stCrest = createCarvedShellIrisCrest(matSouthChampagne, 0.88, matSouthPorcelain);
  stCrest.position.set(0, 1.15, 0.068);
  [[-0.78, -0.99], [0.78, -0.99], [-0.78, 0.99], [0.78, 0.99]].forEach(([rx, ry]) => {
    const r = new THREE.Mesh(rosetteBossGeo, matSouthChampagne);
    r.scale.setScalar(1.45);
    r.position.set(rx, ry, 0.082);
    southTapestryFrame.add(r);
  });
  const southTapestryTex = resolveArtTex('painting_gallery_tapestry')
    || resolveArtTex('painting_gallery_stilllife')
    || makeCanvasTex(256, 320, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#f5e4c3');
      g.addColorStop(0.55, '#e8cda0');
      g.addColorStop(1, '#cba66d');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    });
  const matSouthTapestry = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: southTapestryTex,
    emissiveMap: southTapestryTex,
    emissive: new THREE.Color(0xfff4df),
    emissiveIntensity: 0.22,
    roughness: 0.48,
    metalness: 0.03,
  })), southTapestryTex, 'tapestry', { normalScale: 0.14, useRoughness: false });
  const southTapestryCanvas = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.46, 1.88)), matSouthTapestry);
  southTapestryCanvas.position.z = 0.048;
  southTapestryFrame.add(stOuter, stLiner, stCrest, southTapestryCanvas);
  reflectionSouthWallGroup.add(southTapestryFrame);
  group.add(reflectionSouthWallGroup);

  // 唯一精准对齐的凡尔赛雪瓷雕花护墙凹框（严格居中于壁柱区间内，彻底清零双层错位穿模！）
  const backWainBaySpecs = [
    [-14.60, 0.92],
    [-12.65, 1.36], [-10.95, 1.36],
    [-8.55, 1.44], [-6.75, 1.44],
    [-4.52, 1.12], [-3.08, 1.12],
    [2.98, 1.18], [4.45, 1.18], [5.92, 1.18],
    [11.62, 1.02], [12.92, 1.02],
    [14.60, 0.92],
  ];
  backWainBaySpecs.forEach(([wx, pw]) => {
    const sx = pw / 1.36;
    const wf = new THREE.Mesh(wainFrameGeo, matPorcelain);
    wf.scale.set(sx, 1, 1);
    wf.position.set(wx, 0.84, BACK_Z + 0.05);
    const wi = new THREE.Mesh(wainInnerGeo, matChampagne);
    wi.scale.set(sx, 1, 1);
    wi.position.set(wx, 0.84, BACK_Z + 0.068);
    group.add(wf, wi);
  });

  // 上墙凡尔赛立体护墙凹框（Boiserie 镶板凸线 + 镀金内线 + 精雕贝壳鸢尾顶徽，精准避开双窗与中央镜）
  function addUpperBoiserie(x, z, w, h, cy, rotY = 0) {
    if (w < 0.7 || h < 0.8) return;
    const bg = new THREE.Group();
    const outer = new THREE.Mesh(makeBeveledFrameGeo(w, h, 0.105, 0.042, 0.016), matPorcelain);
    const inner = new THREE.Mesh(makeBeveledFrameGeo(Math.max(0.3, w - 0.26), Math.max(0.32, h - 0.26), 0.03, 0.022, 0.007), matChampagne);
    inner.position.z = 0.016;
    const crest = createCarvedShellIrisCrest(matChampagne, 0.72, matSilverTrim);
    crest.position.set(0, h * 0.5 - 0.04, 0.064);
    bg.add(outer, inner, crest);
    bg.position.set(x, cy, z);
    bg.rotation.y = rotY;
    group.add(bg);
  }
  addUpperBoiserie(-11.8, BACK_Z + 0.01, 2.8, 4.15, 4.05, 0);
  addUpperBoiserie(-7.65, BACK_Z + 0.01, 3.1, 4.15, 4.05, 0);
  addUpperBoiserie(4.45, BACK_Z + 0.01, 3.92, 4.15, 4.05, 0);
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
    box(0.62, 0.32, 0.38, matCarvedMarble, pg, 0, 0.16, 0.02);
    box(0.54, 0.14, 0.34, matSilverTrim, pg, 0, 0.38, 0.02);
    box(0.46, 5.72, 0.24, matCarvedMarble, pg, 0, 3.32, 0);
    // 4 道竖向古典棱槽浮雕筋
    [-0.14, -0.05, 0.05, 0.14].forEach((fx) => {
      const fl = new THREE.Mesh(pilFluteGeo, Math.abs(fx) > 0.1 ? matCarvedMarble : matSilverTrim);
      fl.position.set(fx, 3.32, 0.125);
      pg.add(fl);
    });
    // 颈环与科林斯式涡卷柱头
    box(0.52, 0.075, 0.3, matChampagne, pg, 0, 6.20, 0.02);
    box(0.60, 0.32, 0.36, matCarvedMarble, pg, 0, 6.38, 0.04);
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

  // 主水晶吊灯抬高至 y = 6.40 并彻底清除叠在外圈的 12+1 枚乳白大蒜吊坠，与霜花镜金色贝壳冠顶留出 >= 47px 干净净空！
  const mainChandelier = H.createChandelier(tracker, { radius: 1.46, candles: 10, withLight: true });
  mainChandelier.group.position.set(0, 6.40, -0.4);
  mainChandelier.group.scale.set(0.95, 0.80, 0.95);
  // 晶莹银蓝水晶材质（供镜框蓝钻镶嵌、香水瓶与窗顶纤细棱镜复用）
  const crystalDropMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f7ff, emissive: 0x38bdf8, emissiveIntensity: 0.32,
    roughness: 0.04, metalness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.03,
    transparent: true, opacity: 0.9,
  }));
  group.add(mainChandelier.group);

  // 左右对称小型银晶垂灯（同步抬高至 y = 6.42、无多余大蒜吊坠，保持优雅舒朗天际线）
  const sideChandeliers = [-8.2, 8.2].map((cx) => {
    const ch = H.createChandelier(tracker, { radius: 0.70, candles: 4, withLight: false });
    ch.group.position.set(cx, 6.42, -0.6);
    ch.group.scale.set(0.92, 0.82, 0.92);
    group.add(ch.group);
    return ch;
  });

  // ---------------------------------------------------------------------------
  // 1.4 西侧「起居室」暖光拱门 + 东侧「公爵府长廊」雪瓷银纹门（无门牌极简雪瓷立面）
  // ---------------------------------------------------------------------------
  // [出口 1] 西侧暖光雕花拱门（通往 parlor 三姐妹起居室，x = -12.8, z = 0.4）
  const westDoorGroup = new THREE.Group();
  westDoorGroup.position.set(-ROOM_HALF_W + 0.08, 0, 0.4);
  westDoorGroup.rotation.y = Math.PI * 0.5;
  group.add(westDoorGroup);

  // 门框石柱与圆拱门眉（纯净 carvedMarble）
  box(0.38, 4.1, 0.44, matCarvedMarble, westDoorGroup, -1.32, 2.05, 0.12);
  box(0.38, 4.1, 0.44, matCarvedMarble, westDoorGroup, 1.32, 2.05, 0.12);
  const westArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.32, 0.22, 12, 26, Math.PI)), matCarvedMarble);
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

  // 西门迎宾小地垫 + 暖光溢出灯
  box(2.3, 0.04, 1.15, matRoyalVelvet, westDoorGroup, 0, 0.02, 0.72);
  const westWarmLight = new THREE.PointLight(0xffcf87, 1.9, 10, 1.6);
  westWarmLight.position.set(0, 2.5, 1.1);
  westDoorGroup.add(westWarmLight);

  // [出口 2] 东侧雪瓷银纹贵族卧房门（通往 hallway 公爵府长廊，x = +12.8, z = 0.4）
  const eastDoorGroup = new THREE.Group();
  eastDoorGroup.position.set(ROOM_HALF_W - 0.08, 0, 0.4);
  eastDoorGroup.rotation.y = -Math.PI * 0.5;
  group.add(eastDoorGroup);

  box(0.4, 4.35, 0.44, matCarvedMarble, eastDoorGroup, -1.36, 2.175, 0.12);
  box(0.4, 4.35, 0.44, matCarvedMarble, eastDoorGroup, 1.36, 2.175, 0.12);
  box(3.32, 0.42, 0.52, matCarvedMarble, eastDoorGroup, 0, 4.42, 0.16);
  // 贵族三角山花门楣
  const eastPediment = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.9, 0.85, 4)), matCarvedMarble);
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
    // 门板中央精雕银金雪鸢尾徽饰（替换裸八面体）
    const doorCrest = createCarvedShellIrisCrest(matSilverTrim, 0.88, matChampagne);
    doorCrest.position.set(dx, 3.05, 0.19);
    eastDoorGroup.add(doorCrest);
    // 银门拉手
    const handleX = idx === 0 ? -0.14 : 0.14;
    cyl(0.035, 0.035, 0.36, 8, matSilverTrim, eastDoorGroup, handleX, 1.92, 0.22);
  });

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
  addWallSconce(westDoorGroup, -1.78, 3.05, -0.062, 0xffd082);
  addWallSconce(westDoorGroup, 1.78, 3.05, -0.062, 0xffd082);
  addWallSconce(eastDoorGroup, -1.82, 3.05, -0.062, 0x93c5fd);
  addWallSconce(eastDoorGroup, 1.82, 3.05, -0.062, 0x93c5fd);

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
  // 左右精雕白银凹槽巴洛克立框柱 + 贴拱流畅 S 形雕花卷草（淘汰外撇茶杯耳！）+ 椭圆蓝钻镶嵌
  const mColFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 3.15, 8));
  const mGemCabochonGeo = tracker.geo(new THREE.SphereGeometry(0.056, 12, 10));
  const mGemBezelGeo = tracker.geo(new THREE.TorusGeometry(0.062, 0.011, 8, 16));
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

    // 紧贴镜拱轮廓顺滑攀升的巴洛克 S 形雕花卷草（起点收至柱头顶面内侧，彻底消除柱头外侧多余金尖角！）
    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(mx + s * 0.08, 3.92, 0.12),
      new THREE.Vector3(mx + s * 0.06, 4.18, 0.13),
      new THREE.Vector3(s * 1.22, 4.46, 0.135),
      new THREE.Vector3(s * 1.04, 4.74, 0.14),
      new THREE.Vector3(s * 0.82, 4.92, 0.14),
    ]);
    mirrorGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(vineCurve, 22, 0.028, 8, false)), matChampagne));
    const innerScroll = new THREE.CatmullRomCurve3([
      new THREE.Vector3(mx + s * 0.02, 3.93, 0.14),
      new THREE.Vector3(s * 1.24, 4.12, 0.15),
      new THREE.Vector3(s * 1.12, 4.36, 0.145),
    ]);
    mirrorGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(innerScroll, 14, 0.017, 7, false)), matSilverTrim));

    for (let gy = 0.95; gy <= 3.35; gy += 0.6) {
      const bezel = new THREE.Mesh(mGemBezelGeo, matChampagne);
      bezel.scale.set(0.85, 1.25, 1.0);
      bezel.position.set(mx, gy, 0.185);
      const gem = new THREE.Mesh(mGemCabochonGeo, crystalDropMat);
      gem.scale.set(0.82, 1.22, 0.55);
      gem.position.set(mx, gy, 0.192);
      mirrorGroup.add(bezel, gem);
    }
  });

  // 多阶巴洛克尖拱银金镜框顶冠
  const mirrorArchBead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.38, 0.062, 12, 40, Math.PI)), matChampagne);
  mirrorArchBead.position.set(0, 3.82, 0.03);
  const mirrorArchOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.25, 0.165, 12, 40, Math.PI)), matSilverTrim);
  mirrorArchOuter.position.set(0, 3.82, 0.04);
  const mirrorArchInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.11, 0.055, 10, 38, Math.PI)), matChampagne);
  mirrorArchInner.position.set(0, 3.82, 0.11);
  mirrorGroup.add(mirrorArchBead, mirrorArchOuter, mirrorArchInner);

  // 顶部精雕巴洛克雪鸢尾贝壳皇冠徽饰 + 流畅对称拱顶卷草 + 精切蓝钻核心
  const mirrorCrownCrest = createCarvedShellIrisCrest(matChampagne, 1.38, crystalDropMat);
  mirrorCrownCrest.position.set(0, 5.18, 0.14);
  mirrorGroup.add(mirrorCrownCrest);
  for (const s of [-1, 1]) {
    const crownScrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.24, 5.18, 0.13),
      new THREE.Vector3(s * 0.52, 5.24, 0.12),
      new THREE.Vector3(s * 0.78, 5.04, 0.11),
      new THREE.Vector3(s * 0.92, 4.82, 0.10),
    ]);
    mirrorGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(crownScrollCurve, 18, 0.032, 8, false)), matChampagne));
  }

  // 镜面背板（实时平面镜反射 Pass 中临时隐藏）
  const mirrorBackplate = box(2.36, 3.55, 0.12, matRoyalVelvet, mirrorGroup, 0, 2.2, -0.1);
  mirrorBackBlockers.push(mirrorBackplate);

  // 真·实时平面镜反射 RenderTarget（512×1024，支持 2D 主角希尔维亚 + 3D 全卧室家具/吊灯/地毯实时倒影！）
  let mirrorRT = new THREE.WebGLRenderTarget(512, 1024, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    type: THREE.HalfFloatType || THREE.UnsignedByteType,
    depthBuffer: true,
    stencilBuffer: false,
  });
  mirrorRT.texture.generateMipmaps = false;

  // 复用虚拟反射相机与零 GC 演算缓冲区（每帧零对象分配）
  const mirrorCam = new THREE.PerspectiveCamera(36, 16 / 9, 0.2, 260);
  const mirrorTexMatrix = new THREE.Matrix4();
  const _mPlaneCenterLocal = new THREE.Vector3(0, 2.5, 0);
  const _mMirrorWorldPos = new THREE.Vector3();
  const _mCamWorldPos = new THREE.Vector3();
  const _mRotMirror = new THREE.Matrix4();
  const _mRotCam = new THREE.Matrix4();
  const _mNormal = new THREE.Vector3();
  const _mView = new THREE.Vector3();
  const _mLookAt = new THREE.Vector3();
  const _mTarget = new THREE.Vector3();
  const _mUp = new THREE.Vector3();
  const _mClipPoint = new THREE.Vector3();
  const _mClipPlane = new THREE.Plane();
  const _mClipVec = new THREE.Vector4();
  const _mQVec = new THREE.Vector4();
  const _mHiddenPairs = [];
  const _mSidePairs = [];
  let inReflectionPass = false;
  let mirrorRtFormatChecked = false;

  // 王牌焦点「霜花等身魔导镜」真·实时平面镜反射 GLSL Shader：
  // 82%–85% 清晰真实 2D 主角 + 3D 寝室实时倒影 + 优雅银蓝冰晶 Fresnel 反光 + 淡斜镜面高光 + 四周精致霜花暗纹
  const mirrorShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: false,
    toneMapped: true,
    uniforms: {
      tDiffuse: { value: mirrorRT.texture },
      uTextureMatrix: { value: mirrorTexMatrix },
      uHasReflection: { value: 0.0 },
      uTime: { value: 0 },
      uRippleTime: { value: -20.0 },
      uRippleBoost: { value: 0.0 },
      uDusk: { value: 0.5 },
      uNight: { value: 0.3 },
      uSun: { value: 0.3 },
      uLightning: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      uniform mat4 uTextureMatrix;
      varying vec2 vUv;
      varying vec4 vReflectUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vReflectUv = uTextureMatrix * vec4(position, 1.0);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uHasReflection;
      uniform float uTime;
      uniform float uRippleTime;
      uniform float uRippleBoost;
      uniform float uDusk;
      uniform float uNight;
      uniform float uSun;
      uniform float uLightning;
      varying vec2 vUv;
      varying vec4 vReflectUv;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      // 六重折叠极坐标，生成清晰锐利的雪花六角枝晶与细密分形侧羽
      float hexSnowflakeDendrite(vec2 p, float scale, float crispness) {
        vec2 q = p * scale;
        float r = length(q);
        float a = atan(q.y, q.x);
        float sector = 3.14159265 / 3.0;
        a = abs(mod(a + sector * 0.5, sector) - sector * 0.5);
        vec2 fp = vec2(cos(a), sin(a)) * r;

        float mainAxis = (1.0 - smoothstep(0.004 / crispness, 0.022 / crispness, abs(fp.y)))
          * (1.0 - smoothstep(0.06, 1.0, fp.x));

        float b1Coord = fp.x - 0.57735 * fp.y;
        float b1Dist = abs(fract(b1Coord * 4.5 + 0.5) - 0.5) / 4.5;
        float b1Lim = max(0.02, 0.42 * (1.0 - fp.x * 0.55));
        float barb1 = (1.0 - smoothstep(0.003 / crispness, 0.017 / crispness, b1Dist))
          * smoothstep(0.04, 0.16, fp.x) * (1.0 - smoothstep(0.22, 0.95, fp.x))
          * (1.0 - smoothstep(0.01, b1Lim, fp.y));

        float b2Coord = fp.x + 0.57735 * fp.y;
        float b2Dist = abs(fract(b2Coord * 9.0 + 0.5) - 0.5) / 9.0;
        float b2Lim = max(0.02, 0.24 * (1.0 - fp.x * 0.6));
        float barb2 = (1.0 - smoothstep(0.002 / crispness, 0.012 / crispness, b2Dist))
          * smoothstep(0.20, 0.34, fp.x) * (1.0 - smoothstep(0.36, 0.78, fp.x))
          * (1.0 - smoothstep(0.01, b2Lim, fp.y));

        float hexDist = max(fp.x, fp.x * 0.5 + fp.y * 0.866025);
        float hexRing1 = 1.0 - smoothstep(0.003, 0.018, abs(hexDist - 0.24));
        float hexRing2 = 1.0 - smoothstep(0.0025, 0.014, abs(hexDist - 0.52));

        return clamp(mainAxis + barb1 * 0.85 + barb2 * 0.55 + (hexRing1 + hexRing2 * 0.72) * 0.88, 0.0, 1.0);
      }

      // 边缘细密霜花晶格爬霜（仅作用于镜框四周边缘）
      float edgeCrystalFrost(vec2 p) {
        vec2 g = p * vec2(11.0, 21.0);
        vec2 id = floor(g);
        vec2 lv = fract(g) - 0.5;
        float minD = 8.0;
        float secD = 8.0;
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            vec2 off = vec2(float(x), float(y));
            float h = hash21(id + off);
            vec2 pt = off + vec2(cos(h * 6.2831), sin(h * 6.2831)) * 0.34;
            float d = length(lv - pt);
            if (d < minD) { secD = minD; minD = d; }
            else if (d < secD) { secD = d; }
          }
        }
        float facetEdge = 1.0 - smoothstep(0.012, 0.092, secD - minD);
        float microSpark = smoothstep(0.78, 0.96, noise(p * vec2(44.0, 82.0)));
        return clamp(facetEdge * 0.80 + microSpark * 0.42, 0.0, 1.0);
      }

      void main() {
        vec2 uv = vUv;
        vec2 centered = (uv - vec2(0.5, 0.47)) * vec2(1.0, 1.98);
        float dist = length(centered);

        // 交互激发的多重同心冰晶涟漪（静置时为 0，保证镜内倒影 100% 锐利无畸变）
        float dt = uTime - uRippleTime;
        float rippleWave = 0.0;
        float rippleRing = 0.0;
        if (dt > 0.0 && dt < 6.5) {
          float decay = exp(-dt * 0.45);
          for (int k = 0; k < 3; k++) {
            float rad = dt * 0.40 - float(k) * 0.17;
            if (rad > 0.0) {
              float dRing = abs(dist - rad);
              float ring = exp(-dRing * dRing * 280.0) * decay;
              rippleRing += ring * (1.0 - float(k) * 0.24);
              rippleWave += sin((dist - rad) * 48.0) * exp(-dRing * 12.0) * decay * 0.010;
            }
          }
        }

        vec2 rippleDir = normalize(centered + vec2(0.0001));
        vec2 wUv = uv + rippleDir * rippleWave;

        // 线性空间贵族银蓝寒玉底韵（无反射兜底 / 镜面 16% 银镀膜底色）
        vec3 jadeTop = mix(vec3(0.18, 0.38, 0.68), vec3(0.05, 0.13, 0.34), uNight * 0.75);
        vec3 jadeMid = mix(vec3(0.09, 0.24, 0.54), vec3(0.03, 0.08, 0.24), uNight * 0.78);
        vec3 jadeBot = mix(vec3(0.04, 0.12, 0.32), vec3(0.015, 0.04, 0.14), uNight * 0.82);
        jadeTop = mix(jadeTop, vec3(0.24, 0.34, 0.58), uDusk * 0.34);
        jadeMid = mix(jadeMid, vec3(0.12, 0.22, 0.46), uDusk * 0.32);

        vec3 fallbackCol = mix(jadeBot, jadeMid, smoothstep(0.04, 0.56, wUv.y));
        fallbackCol = mix(fallbackCol, jadeTop, smoothstep(0.50, 0.97, wUv.y));

        // 1. 屏幕空间投影采样实时 2D+3D 平面镜倒影（中央大面积 83% 清晰真实倒影！）
        vec3 col = fallbackCol;
        if (uHasReflection > 0.5) {
          vec2 projUv = vReflectUv.xy / max(vReflectUv.w, 0.0001);
          vec2 reflUv = clamp(projUv + rippleDir * (rippleWave * 0.85), vec2(0.002), vec2(0.998));
          vec3 reflSample = texture2D(tDiffuse, reflUv).rgb;
          // 轻微威尼斯银镜冷润镀膜润色，100% 保留希尔维亚与吊灯/地毯真实色彩层次
          vec3 silverRefl = reflSample * vec3(0.93, 0.97, 1.03);
          float reflClarity = 0.83;
          col = mix(fallbackCol * 0.78, silverRefl, reflClarity);
        }

        // 2. 柔和银蓝冰晶 Fresnel 玻璃反光 + 克制斜向镜面水银高光带（不糊主角倒影）
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(abs(dot(normalize(vWorldNormal), viewDir)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.8);
        col += vec3(0.28, 0.54, 0.86) * fresnel * (0.28 + uSun * 0.10 + uRippleBoost * 0.16);

        float sh1 = (wUv.x * 0.92 - wUv.y * 0.54 + 0.16 + sin(uTime * 0.18) * 0.012) * 9.5;
        float sh2 = (wUv.x * 0.92 - wUv.y * 0.54 - 0.14) * 15.0;
        float sheenBand = exp(-(sh1 * sh1)) * 0.055 + exp(-(sh2 * sh2)) * 0.030;
        col += vec3(0.55, 0.78, 0.98) * sheenBand * (0.85 + uSun * 0.20);

        // 3. 仅在镜面四周边缘轻柔勾勒的淡霜花雪晶六芒暗纹（严格让出中央 85%+ 镜面视野！）
        float edgeX = min(uv.x, 1.0 - uv.x);
        float edgeBot = uv.y;
        float archDist = 0.5 - length(vec2(uv.x - 0.5, max(0.0, uv.y - 0.749) * 1.992));
        float edgeMin = min(min(edgeX * 1.08, edgeBot * 1.55), max(0.0, archDist) * 1.12);

        float crystalGrid = edgeCrystalFrost(uv);
        float edgeZone = 1.0 - smoothstep(0.006, 0.125 + uRippleBoost * 0.045, edgeMin);
        float rimFrosted = 1.0 - smoothstep(0.003, 0.030, edgeMin);
        float cornerMask = 1.0 - smoothstep(0.025, 0.19 + uRippleBoost * 0.05, edgeMin);

        float cornerFlake1 = hexSnowflakeDendrite((uv - vec2(0.10, 0.09)) * vec2(1.0, 1.98), 5.6, 1.3);
        float cornerFlake2 = hexSnowflakeDendrite((uv - vec2(0.90, 0.09)) * vec2(1.0, 1.98), 5.6, 1.3);
        float crownFlake = hexSnowflakeDendrite((uv - vec2(0.50, 0.91)) * vec2(1.0, 1.98), 5.4, 1.35) * 0.68;
        float midFlakeL = hexSnowflakeDendrite((uv - vec2(0.06, 0.56)) * vec2(1.0, 1.98), 6.2, 1.25);
        float midFlakeR = hexSnowflakeDendrite((uv - vec2(0.94, 0.56)) * vec2(1.0, 1.98), 6.2, 1.25);
        float cornerFrost = clamp(cornerFlake1 + cornerFlake2 + crownFlake + midFlakeL * 0.68 + midFlakeR * 0.68, 0.0, 1.0) * cornerMask;

        float frostStrength = clamp(rimFrosted * 0.34 + edgeZone * crystalGrid * 0.42 + cornerFrost * (0.46 + uRippleBoost * 0.34), 0.0, 0.72);
        col = mix(col, vec3(0.54, 0.76, 0.96), frostStrength * 0.44);

        float gBase = max(0.0001, sin(uv.x * 76.0 + uTime * 1.4) * cos(uv.y * 124.0 - uTime * 1.1));
        float crystalGlint = pow(gBase, 14.0) * frostStrength;
        col += vec3(0.74, 0.90, 1.0) * crystalGlint * 0.24;

        // 4. 镜心极清雅蚀刻暗纹（静置仅 1.8% 隐约水纹不糊人像，按 [E] 交互时华丽绽放！）
        float centerFlake = hexSnowflakeDendrite(centered, 1.65, 1.45);
        col += vec3(0.45, 0.76, 1.0) * centerFlake * (0.018 + uRippleBoost * 0.56);

        // 细银内框斜角折光边
        float bevelLine = 1.0 - smoothstep(0.003, 0.014, abs(edgeMin - 0.018));
        col += vec3(0.58, 0.80, 0.98) * bevelLine * 0.20;

        // 交互涟漪辉光 + 雷暴映光
        col += vec3(0.42, 0.78, 1.0) * rippleRing * 0.68;
        col += vec3(0.62, 0.78, 0.98) * uLightning * 0.28;

        gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));

  // 整片无缝拱形镜面（ShapeGeometry + 归一化 UV，让实时平面镜反射与霜花暗纹贯穿全镜零接缝！）
  const mirrorShape = new THREE.Shape();
  mirrorShape.moveTo(-1.12, 0.48);
  mirrorShape.lineTo(1.12, 0.48);
  mirrorShape.lineTo(1.12, 3.82);
  mirrorShape.absarc(0, 3.82, 1.12, 0, Math.PI, false);
  mirrorShape.lineTo(-1.12, 0.48);
  const mirrorGlassGeo = tracker.geo(new THREE.ShapeGeometry(mirrorShape, 36));
  const mgPos = mirrorGlassGeo.attributes.position;
  const mgUv = mirrorGlassGeo.attributes.uv;
  for (let i = 0; i < mgPos.count; i++) {
    mgUv.setXY(i, (mgPos.getX(i) + 1.12) / 2.24, (mgPos.getY(i) - 0.48) / (4.94 - 0.48));
  }
  mgUv.needsUpdate = true;
  const mirrorGlassMesh = new THREE.Mesh(mirrorGlassGeo, mirrorShaderMat);
  mirrorGlassMesh.position.z = 0.052;
  mirrorGlassMesh.onBeforeRender = function mirrorPlanarReflectionPass(renderer, scene, camera) {
    if (
      inReflectionPass ||
      !mirrorRT ||
      !renderer ||
      typeof renderer.setRenderTarget !== 'function' ||
      typeof renderer.getRenderTarget !== 'function' ||
      typeof renderer.render !== 'function' ||
      !scene ||
      !camera ||
      !camera.isPerspectiveCamera
    ) {
      return;
    }

    // 首次 WebGL 渲染校验浮点 RT 兼容性（缺 float 扩展时无损降级 UnsignedByteType）
    if (!mirrorRtFormatChecked) {
      mirrorRtFormatChecked = true;
      const caps = renderer.capabilities;
      const exts = renderer.extensions;
      const supportsHalfFloatRT = Boolean(
        caps && caps.isWebGL2 && exts && typeof exts.has === 'function' &&
        (exts.has('EXT_color_buffer_float') || exts.has('EXT_color_buffer_half_float'))
      );
      if (!supportsHalfFloatRT && mirrorRT.texture.type !== THREE.UnsignedByteType) {
        const prevRT = mirrorRT;
        mirrorRT = new THREE.WebGLRenderTarget(512, 1024, {
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          type: THREE.UnsignedByteType,
          depthBuffer: true,
          stencilBuffer: false,
        });
        mirrorRT.texture.generateMipmaps = false;
        mirrorShaderMat.uniforms.tDiffuse.value = mirrorRT.texture;
        try { prevRT.dispose(); } catch (_) {}
      }
    }

    mirrorGlassMesh.updateWorldMatrix(true, false);
    camera.updateMatrixWorld();

    _mMirrorWorldPos.copy(_mPlaneCenterLocal).applyMatrix4(mirrorGlassMesh.matrixWorld);
    _mCamWorldPos.setFromMatrixPosition(camera.matrixWorld);
    _mRotMirror.extractRotation(mirrorGlassMesh.matrixWorld);
    _mNormal.set(0, 0, 1).applyMatrix4(_mRotMirror).normalize();

    // 仅当主相机位于镜面前方（+Z 侧）时执行反射 Pass
    _mView.subVectors(_mMirrorWorldPos, _mCamWorldPos);
    if (_mView.dot(_mNormal) > 0) return;

    // 构造精确对称虚拟反射相机（零每帧 GC）
    _mView.reflect(_mNormal).negate().add(_mMirrorWorldPos);

    _mRotCam.extractRotation(camera.matrixWorld);
    _mLookAt.set(0, 0, -1).applyMatrix4(_mRotCam).add(_mCamWorldPos);
    _mTarget.subVectors(_mMirrorWorldPos, _mLookAt).reflect(_mNormal).negate().add(_mMirrorWorldPos);

    _mUp.set(0, 1, 0).applyMatrix4(_mRotCam).reflect(_mNormal);

    mirrorCam.position.copy(_mView);
    mirrorCam.up.copy(_mUp);
    mirrorCam.lookAt(_mTarget);
    mirrorCam.fov = camera.fov;
    mirrorCam.aspect = camera.aspect;
    mirrorCam.near = camera.near;
    mirrorCam.far = camera.far;
    mirrorCam.updateMatrixWorld(true);
    mirrorCam.projectionMatrix.copy(camera.projectionMatrix);

    // 更新屏幕空间投影采样矩阵（bias * P_mirror * V_mirror * M_mirror）
    mirrorTexMatrix.set(
      0.5, 0.0, 0.0, 0.5,
      0.0, 0.5, 0.0, 0.5,
      0.0, 0.0, 0.5, 0.5,
      0.0, 0.0, 0.0, 1.0
    );
    mirrorTexMatrix.multiply(mirrorCam.projectionMatrix);
    mirrorTexMatrix.multiply(mirrorCam.matrixWorldInverse);
    mirrorTexMatrix.multiply(mirrorGlassMesh.matrixWorld);

    // Lengyel 斜向近裁剪面：严格裁掉镜面平面（+1.2cm）背后的全部几何，零穿帮零挡镜头
    _mClipPoint.copy(_mMirrorWorldPos).addScaledVector(_mNormal, 0.012);
    _mClipPlane.setFromNormalAndCoplanarPoint(_mNormal, _mClipPoint);
    _mClipPlane.applyMatrix4(mirrorCam.matrixWorldInverse);
    _mClipVec.set(_mClipPlane.normal.x, _mClipPlane.normal.y, _mClipPlane.normal.z, _mClipPlane.constant);

    const proj = mirrorCam.projectionMatrix;
    const pe = proj.elements;
    if (Math.abs(pe[0]) > 1e-6 && Math.abs(pe[5]) > 1e-6 && Math.abs(pe[14]) > 1e-6) {
      _mQVec.x = (Math.sign(_mClipVec.x) + pe[8]) / pe[0];
      _mQVec.y = (Math.sign(_mClipVec.y) + pe[9]) / pe[5];
      _mQVec.z = -1.0;
      _mQVec.w = (1.0 + pe[10]) / pe[14];
      const dotCQ = _mClipVec.dot(_mQVec);
      if (Math.abs(dotCQ) > 1e-5) {
        _mClipVec.multiplyScalar(2.0 / dotCQ);
        pe[2] = _mClipVec.x;
        pe[6] = _mClipVec.y;
        pe[10] = _mClipVec.z + 1.0;
        pe[14] = _mClipVec.w;
      }
    }

    // 临时隐藏镜面自身与镜后大块遮挡件 + 显示反射专用南墙 + 确保 2D 主角精灵为 DoubleSide
    scanSceneSiblings();
    _mHiddenPairs.length = 0;
    _mSidePairs.length = 0;

    function tempHide(obj) {
      if (obj && obj.visible) {
        _mHiddenPairs.push(obj);
        obj.visible = false;
      }
    }
    tempHide(mirrorGlassMesh);
    for (let i = 0; i < mirrorBackBlockers.length; i++) tempHide(mirrorBackBlockers[i]);
    if (cachedFarLayer) tempHide(cachedFarLayer);
    if (cachedMidFacade) tempHide(cachedMidFacade);

    // 检查主角（及同场 2D 精灵）材质是否为单面，若为 FrontSide 则反射 Pass 临时升为 DoubleSide 再还原
    for (let i = 0; i < cachedSpriteActors.length; i++) {
      const spMesh = cachedSpriteActors[i];
      if (spMesh && spMesh.material && spMesh.material.side === THREE.FrontSide) {
        _mSidePairs.push(spMesh.material);
        spMesh.material.side = THREE.DoubleSide;
      }
    }

    const prevSouthVis = reflectionSouthWallGroup.visible;
    reflectionSouthWallGroup.visible = true;

    const prevTarget = renderer.getRenderTarget();
    const prevXrEnabled = renderer.xr ? renderer.xr.enabled : false;
    const prevShadowAutoUpdate = renderer.shadowMap ? renderer.shadowMap.autoUpdate : false;

    inReflectionPass = true;
    try {
      if (renderer.xr) renderer.xr.enabled = false;
      if (renderer.shadowMap) renderer.shadowMap.autoUpdate = false;

      renderer.setRenderTarget(mirrorRT);
      if (
        renderer.state &&
        renderer.state.buffers &&
        renderer.state.buffers.depth &&
        typeof renderer.state.buffers.depth.setMask === 'function'
      ) {
        renderer.state.buffers.depth.setMask(true);
      }
      if (renderer.autoClear === false && typeof renderer.clear === 'function') {
        renderer.clear();
      }
      renderer.render(scene, mirrorCam);
      mirrorShaderMat.uniforms.uHasReflection.value = 1.0;
    } finally {
      inReflectionPass = false;
      if (renderer.xr) renderer.xr.enabled = prevXrEnabled;
      if (renderer.shadowMap) renderer.shadowMap.autoUpdate = prevShadowAutoUpdate;
      renderer.setRenderTarget(prevTarget);
      if (camera.viewport !== undefined && renderer.state && typeof renderer.state.viewport === 'function') {
        renderer.state.viewport(camera.viewport);
      }
      reflectionSouthWallGroup.visible = prevSouthVis;
      for (let i = 0; i < _mHiddenPairs.length; i++) _mHiddenPairs[i].visible = true;
      _mHiddenPairs.length = 0;
      for (let i = 0; i < _mSidePairs.length; i++) _mSidePairs[i].side = THREE.FrontSide;
      _mSidePairs.length = 0;
    }
  };
  mirrorGroup.add(mirrorGlassMesh);

  // 镜框两侧规整优雅的贵族雪瓷金座六棱冰晶簇（告别杂乱母岩碎块，对称贴合镜座后缘！）
  function createMirrorCrystalSconce({ color = 0x7dd3fc, emissive = 0x0284c7, mirrorSign = 1 } = {}) {
    const cg = new THREE.Group();
    const plinth = new THREE.Mesh(makeLatheGeo([
      [0.004, 0.0], [0.165, 0.0], [0.160, 0.032], [0.132, 0.068], [0.148, 0.115], [0.138, 0.132], [0.004, 0.132],
    ], 6), matPorcelain);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.142, 0.010, 8, 6)), matChampagne);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.125;
    cg.add(plinth, collar);

    const mat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color,
      emissive,
      emissiveIntensity: 0.48,
      roughness: 0.07,
      metalness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.88,
    }));
    const spireSpecs = [
      [0.0, 0.11, 0.0, 0.062, 0.58, 0.0, 0.0],
      [-0.068 * mirrorSign, 0.10, 0.032, 0.046, 0.42, 0.12, 0.22 * mirrorSign],
      [0.068 * mirrorSign, 0.10, -0.022, 0.044, 0.39, -0.10, -0.20 * mirrorSign],
      [0.014 * mirrorSign, 0.10, 0.074, 0.036, 0.29, 0.26, -0.06 * mirrorSign],
      [-0.042 * mirrorSign, 0.10, -0.056, 0.034, 0.27, -0.22, 0.16 * mirrorSign],
    ];
    spireSpecs.forEach(([sx, sy, sz, sr, sh, rx, rz]) => {
      const geo = makeLatheGeo([
        [0.003, 0.0], [sr, 0.02], [sr * 0.94, sh * 0.72], [0.003, sh],
      ], 6);
      const sp = new THREE.Mesh(geo, mat);
      sp.position.set(sx, sy, sz);
      sp.rotation.set(rx, 0.35, rz);
      sp.castShadow = true;
      cg.add(sp);
    });
    return { group: cg, mat };
  }

  const mirrorCrystalL = createMirrorCrystalSconce({ color: 0x7dd3fc, emissive: 0x0284c7, mirrorSign: -1 });
  mirrorCrystalL.group.position.set(-1.38, 0.12, -0.04);
  mirrorGroup.add(mirrorCrystalL.group);
  const mirrorCrystalR = createMirrorCrystalSconce({ color: 0xbae6fd, emissive: 0x0369a1, mirrorSign: 1 });
  mirrorCrystalR.group.position.set(1.38, 0.12, -0.04);
  mirrorGroup.add(mirrorCrystalR.group);

  // 镜前凡尔赛精雕梳妆圆桌（内收至 (1.38, 0.12, 0.98) 稳立阶台顶面内侧，三脚距阶台圆沿净余充裕绝不悬边！）
  const vanityTable = new THREE.Group();
  vanityTable.position.set(1.38, 0.12, 0.98);
  const vTop = new THREE.Mesh(makeLatheGeo([
    [0.01, 0.70], [0.43, 0.70], [0.48, 0.725], [0.47, 0.76], [0.01, 0.76],
  ], 32), matMarbleTrim);
  const vRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.475, 0.018, 10, 32)), matChampagne);
  vRim.rotation.x = Math.PI * 0.5;
  vRim.position.y = 0.755;
  const vPed = new THREE.Mesh(makeLatheGeo([
    [0.10, 0.14], [0.12, 0.24], [0.068, 0.36], [0.11, 0.48], [0.085, 0.58], [0.058, 0.65], [0.12, 0.71],
  ], 20), matSilverTrim);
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
  ], 16), crystalDropMat);
  flaconMesh.position.set(-0.16, 0.76, 0.08);
  const perfumeStopper = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.0], [0.028, 0.022], [0.036, 0.044], [0.024, 0.065], [0.004, 0.076],
  ], 12), matSilverTrim);
  perfumeStopper.position.set(-0.16, 0.955, 0.08);
  const flaconSmall = new THREE.Mesh(makeLatheGeo([
    [0.036, 0.0], [0.054, 0.04], [0.048, 0.095], [0.02, 0.125], [0.026, 0.145],
  ], 14), matChampagne);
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

  // 梳妆台旁精致路易十六皇家蓝丝绒金边圆凳（外推至 (2.35, CARPET_TOP_Y, 2.48) 彻底避开半圆阶台边缘！）
  const vanityStool = new THREE.Group();
  vanityStool.position.set(2.35, CARPET_TOP_Y, 2.48);
  const vsSeat = cyl(0.32, 0.31, 0.12, 28, matRoyalVelvet, vanityStool, 0, 0.46, 0);
  const vsSeatDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.315, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    matRoyalVelvet
  );
  vsSeatDome.scale.set(1, 0.22, 1);
  vsSeatDome.position.y = 0.51;
  const vsTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.322, 0.015, 8, 28)), matChampagne);
  vsTrim.rotation.x = Math.PI * 0.5;
  vsTrim.position.y = 0.405;
  const vsTopTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.324, 0.011, 8, 28)), matChampagne);
  vsTopTrim.rotation.x = Math.PI * 0.5;
  vsTopTrim.position.y = 0.515;
  vanityStool.add(vsSeatDome, vsTrim, vsTopTrim);
  const vsLegGeo = makeLatheGeo([
    [0.018, 0.0], [0.026, 0.06], [0.02, 0.16], [0.032, 0.32], [0.038, 0.41],
  ], 12);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const vl = new THREE.Mesh(vsLegGeo, matPorcelain);
    vl.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
    const vCol = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12)), matChampagne);
    vCol.rotation.x = Math.PI * 0.5;
    vCol.position.set(Math.cos(a) * 0.22, 0.06, Math.sin(a) * 0.22);
    vanityStool.add(vl, vCol);
  }
  mirrorGroup.add(vanityTable, vanityStool);

  // 镜侧精雕凹槽雪瓷大理石仪式柱（完整稳立于阶台顶面内侧 (-1.58, 0.12, 1.02)，外沿距阶台圆弧留余 0.30m 零骑边！）
  const frostKnobGroup = new THREE.Group();
  frostKnobGroup.position.set(-1.58, 0.12, 1.02);
  const frostColumnMesh = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.0],
    [0.29, 0.0],
    [0.29, 0.055],
    [0.255, 0.088],
    [0.235, 0.135],
    [0.185, 0.175],
    [0.162, 0.225],
    [0.156, 0.48],
    [0.148, 0.78],
    [0.164, 0.84],
    [0.215, 0.90],
    [0.238, 0.945],
    [0.228, 0.985],
    [0.004, 0.985],
  ], 28), matCarvedMarble);
  frostColumnMesh.castShadow = true;
  frostColumnMesh.receiveShadow = true;
  frostKnobGroup.add(frostColumnMesh);

  // 12 道雪瓷凹槽竖肋与底座/柱头鎏金环带
  const frostFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.62, 8));
  for (let fi = 0; fi < 12; fi++) {
    const fa = (fi / 12) * Math.PI * 2;
    const fl = new THREE.Mesh(frostFluteGeo, matPorcelain);
    fl.position.set(Math.cos(fa) * 0.156, 0.52, Math.sin(fa) * 0.156);
    frostKnobGroup.add(fl);
  }
  [
    [0.262, 0.082, 0.012, matChampagne],
    [0.174, 0.215, 0.011, matSilverTrim],
    [0.168, 0.835, 0.011, matChampagne],
    [0.234, 0.975, 0.013, matChampagne],
  ].forEach(([r, ry, tube, mat]) => {
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, tube, 8, 28)), mat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    frostKnobGroup.add(ring);
  });

  // 鎏金莲萼托座 + 三爪弧臂承托星晶核
  const calyxCup = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.985], [0.135, 0.99], [0.095, 1.035], [0.145, 1.095], [0.132, 1.105], [0.004, 1.04],
  ], 24), matChampagne);
  frostKnobGroup.add(calyxCup);
  for (let ci = 0; ci < 3; ci++) {
    const ca = (ci / 3) * Math.PI * 2 + 0.35;
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ca) * 0.12, 1.06, Math.sin(ca) * 0.12),
      new THREE.Vector3(Math.cos(ca) * 0.175, 1.18, Math.sin(ca) * 0.175),
      new THREE.Vector3(Math.cos(ca) * 0.145, 1.29, Math.sin(ca) * 0.145),
    ]);
    frostKnobGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(clawCurve, 12, 0.009, 7, false)), matChampagne));
  }

  // 多面切工星晶核（16 面双棱锥主晶 + 旋转内折星核 + 细银星环）
  const frostKnobGemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f4ff, emissive: 0x38bdf8, emissiveIntensity: 0.85,
    roughness: 0.05, metalness: 0.18, clearcoat: 1.0, transparent: true, opacity: 0.92,
  }));
  const frostKnobGem = new THREE.Group();
  frostKnobGem.position.set(0, 1.24, 0);
  const starCrystalOuter = new THREE.Mesh(makeLatheGeo([
    [0.003, -0.17], [0.088, -0.06], [0.112, 0.0], [0.088, 0.06], [0.003, 0.17],
  ], 12), frostKnobGemMat);
  const starCrystalRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.008, 8, 28)), matSilverTrim);
  starCrystalRing.rotation.set(0.62, 0.3, 0.18);
  frostKnobGem.add(starCrystalOuter, starCrystalRing);
  frostKnobGroup.add(frostKnobGem);
  mirrorGroup.add(frostKnobGroup);

  // [创意亮点① 3D 机关] 镜前悬浮展开的「北境六角雪花光阵 + 细腻霜晶微尘」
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

  // 霜花镜专属微光柔尘（缩小 70% 改柔和圆形微光晕，严禁白十字/大菱形！）
  const mirrorParticleCount = 42;
  const mpPositions = new Float32Array(mirrorParticleCount * 3);
  const mpSeeds = [];
  for (let i = 0; i < mirrorParticleCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 0.25 + Math.random() * 0.92;
    mpPositions[i * 3] = Math.cos(ang) * rad;
    mpPositions[i * 3 + 1] = 0.65 + Math.random() * 3.85;
    mpPositions[i * 3 + 2] = 0.16 + Math.random() * 0.45;
    mpSeeds.push({ ang, rad, y: mpPositions[i * 3 + 1], spd: 0.30 + Math.random() * 0.65, phase: Math.random() * Math.PI * 2 });
  }
  const mpGeo = tracker.geo(new THREE.BufferGeometry());
  mpGeo.setAttribute('position', new THREE.BufferAttribute(mpPositions, 3));
  const mpMat = tracker.mat(new THREE.PointsMaterial({
    map: softDustTex,
    color: 0xdcf4ff,
    size: 0.062,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const mirrorParticles = new THREE.Points(mpGeo, mpMat);
  mirrorGroup.add(mirrorParticles);

  const mirrorLight = new THREE.PointLight(0x7dd3fc, 1.5, 11, 1.6);
  mirrorLight.position.set(0, 2.5, 1.25);
  mirrorGroup.add(mirrorLight);

  // ===========================================================================
  // 阶段 1 & 2：左侧核心 —— 优雅少女人体工学比例四柱公主床（宽 2.52m × 深 2.28m × 华盖顶高 3.28m）
  // ===========================================================================
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-7.4, 0, -3.2);
  group.add(bedGroup);

  // 饱满圆润床垫/羽绒被雕塑工具（顶部微拱鼓起 + 四周柔顺收角 + 细腻绗缝皱褶，告别扁平硬方盒！）
  function makePlumpBeddingGeo(w, h, d, { crown = 0.032, edgeRound = 0.05, quiltWaves = 0.0, sx = 18, sy = 6, sz = 16 } = {}) {
    const geo = new THREE.BoxGeometry(w, h, d, sx, sy, sz);
    const pos = geo.attributes.position;
    const hw = w * 0.5;
    const hh = h * 0.5;
    const hd = d * 0.5;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const nx = x / hw; // -1..1
      const ny = y / hh; // -1..1
      const nz = z / hd; // -1..1
      const ax = Math.abs(nx);
      const az = Math.abs(nz);
      const edgeT = Math.max(ax, az);
      const cornerT = ax * az;
      // 仅对上半面及肩缘做圆润收肩与微拱鼓腹，底面稳坐床架
      const topMask = Math.max(0.0, (ny + 0.35) / 1.35);
      const dome = Math.max(0.0, 1.0 - edgeT * edgeT);
      const shoulderDrop = Math.pow(edgeT, 3.2) * edgeRound * topMask;
      const cornerPull = Math.pow(cornerT, 2.2) * 0.022;
      x *= 1.0 - cornerPull * (0.4 + 0.6 * topMask);
      z *= 1.0 - cornerPull * (0.4 + 0.6 * topMask);
      const tuft = quiltWaves > 0
        ? (Math.sin(nx * Math.PI * 3.0) * Math.cos(nz * Math.PI * 2.5) * quiltWaves * dome * topMask)
        : 0.0;
      y += (dome * crown - shoulderDrop + tuft) * topMask;
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 床前圆形雪绒软踏垫（同步契合新床宽）
  const bedRug = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.32, 28)), matPaleSilk);
  bedRug.rotation.x = -Math.PI * 0.5;
  bedRug.position.set(0, 0.02, 1.46);
  bedRug.receiveShadow = true;
  bedGroup.add(bedRug);

  // 床架底座、车花雕脚、内收防戳腰底银条（较床沿内收 >= 0.06m 严密收于床柱收腰弧面内！）与精致巴洛克拱形床头板
  const bedFootGeo = makeLatheGeo([
    [0.045, 0.0], [0.092, 0.05], [0.102, 0.105], [0.072, 0.165], [0.086, 0.21],
  ], 14);
  [[-1.06, -0.94], [1.06, -0.94], [-1.06, 0.94], [1.06, 0.94]].forEach(([fx, fz]) => {
    const bf = new THREE.Mesh(bedFootGeo, matChampagne);
    bf.position.set(fx, 0, fz);
    bedGroup.add(bf);
  });
  // 雪瓷主床箱（校准人体工学床高：床箱 y ∈ [0.20, 0.48]，垫顶 ~0.82m、被顶 ~1.04m 契合 1.65m 角色比例！）
  box(2.34, 0.28, 2.10, matPorcelain, bedGroup, 0, 0.34, 0);
  // P2 精修：床底银条内收至 2.38 × 2.14（四角距柱心仅 0.042m < 柱收腰半径 0.084m，彻底不戳出床柱收腰弧面！）
  box(2.38, 0.07, 2.14, matSilverTrim, bedGroup, 0, 0.18, 0);
  box(2.38, 0.038, 2.14, matChampagne, bedGroup, 0, 0.48, 0);

  // 巴洛克拱形雕花雪瓷床头板（高雅比例、皇室蓝拉扣丝绒软包 + 实心拱背 + 鎏金贝壳冠顶，华盖下留足舒朗呼吸感！）
  box(2.40, 1.56, 0.18, matPorcelain, bedGroup, 0, 1.27, -1.04);
  const headFrame = new THREE.Mesh(makeBeveledFrameGeo(2.22, 1.38, 0.10, 0.046, 0.018), matChampagne);
  headFrame.position.set(0, 1.27, -0.96);
  bedGroup.add(headFrame);
  box(2.00, 1.20, 0.20, matRoyalVelvet, bedGroup, 0, 1.26, -1.01);
  const headCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.04, 0.11, 10, 28, Math.PI)), matPorcelain);
  headCrown.scale.set(1.0, 0.44, 0.68);
  headCrown.position.set(0, 2.04, -1.02);
  const headCrownGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.95, 0.036, 8, 28, Math.PI)), matChampagne);
  headCrownGold.scale.set(1.0, 0.44, 0.68);
  headCrownGold.position.set(0, 2.04, -0.96);
  // 实心半椭圆雪瓷底板 + 皇室蓝丝绒软包拱心，彻底封死拱下空洞
  const headLunetteBackShape = new THREE.Shape();
  headLunetteBackShape.absellipse(0, 0, 1.03, 0.45, 0, Math.PI, false, 0);
  headLunetteBackShape.closePath();
  const headLunetteBack = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(headLunetteBackShape, { depth: 0.13, bevelEnabled: false, curveSegments: 28 })),
    matPorcelain
  );
  headLunetteBack.position.set(0, 2.03, -1.10);
  const headLunetteVelvetShape = new THREE.Shape();
  headLunetteVelvetShape.absellipse(0, 0, 0.93, 0.40, 0, Math.PI, false, 0);
  headLunetteVelvetShape.closePath();
  const headLunetteVelvet = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(headLunetteVelvetShape, {
      depth: 0.062, bevelEnabled: true, bevelThickness: 0.020, bevelSize: 0.016, bevelSegments: 2, curveSegments: 28,
    })),
    matRoyalVelvet
  );
  headLunetteVelvet.position.set(0, 2.03, -1.00);
  const headCrest = createCarvedShellIrisCrest(matChampagne, 0.92, matSilverTrim);
  headCrest.position.set(0, 2.56, -0.96);
  bedGroup.add(headCrown, headCrownGold, headLunetteBack, headLunetteVelvet, headCrest);
  // 拱心拉扣金钉
  [-0.56, -0.28, 0, 0.28, 0.56].forEach((bx) => {
    const by = 2.13 + Math.cos((bx / 0.62) * 1.15) * 0.17;
    const lBtn = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 8, 8)), matChampagne);
    lBtn.position.set(bx, by, -0.90);
    bedGroup.add(lBtn);
  });
  // 床头菱格香槟金铆钉拉扣
  for (let kx = -0.72; kx <= 0.721; kx += 0.36) {
    for (let ky = 1.00; ky <= 1.66; ky += 0.32) {
      const btn = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 8, 8)), matChampagne);
      btn.position.set(kx, ky, -0.89);
      bedGroup.add(btn);
    }
  }

  // 加厚饱满雕塑羽绒床垫（厚 0.34m + 圆润微拱枕顶，校准比例自然坐高）+ 蓬松叠层羽毛被 + 柔润丝绸翻折被沿 + 皇家深蓝织锦搭毯
  const mattressMesh = new THREE.Mesh(
    makePlumpBeddingGeo(2.16, 0.34, 1.92, { crown: 0.030, edgeRound: 0.046, quiltWaves: 0.004 }),
    matIvoryWood
  );
  mattressMesh.position.set(0, 0.65, 0.0);
  mattressMesh.castShadow = true;
  mattressMesh.receiveShadow = true;

  const duvetMesh = new THREE.Mesh(
    makePlumpBeddingGeo(2.16, 0.28, 1.40, { crown: 0.052, edgeRound: 0.068, quiltWaves: 0.011, sx: 22, sy: 8, sz: 18 }),
    matIceVelvet
  );
  duvetMesh.position.set(0, 0.88, 0.24);
  duvetMesh.castShadow = true;
  duvetMesh.receiveShadow = true;

  const duvetCuffMesh = new THREE.Mesh(
    makePlumpBeddingGeo(2.16, 0.13, 0.30, { crown: 0.024, edgeRound: 0.034, quiltWaves: 0.005, sx: 18, sy: 6, sz: 8 }),
    matPaleSilk
  );
  duvetCuffMesh.position.set(0, 0.99, -0.37);
  duvetCuffMesh.castShadow = true;

  const bedRunnerMesh = new THREE.Mesh(
    makePlumpBeddingGeo(2.18, 0.082, 0.44, { crown: 0.020, edgeRound: 0.026, quiltWaves: 0.004, sx: 18, sy: 4, sz: 8 }),
    matRoyalVelvet
  );
  bedRunnerMesh.position.set(0, 1.035, 0.70);
  bedRunnerMesh.castShadow = true;
  bedGroup.add(mattressMesh, duvetMesh, duvetCuffMesh, bedRunnerMesh);
  box(2.16, 0.024, 0.042, matChampagne, bedGroup, 0, 1.078, 0.50);
  box(2.16, 0.024, 0.042, matChampagne, bedGroup, 0, 1.078, 0.90);

  // 三只四角软耳尖饱满蓬松丝绒抱枕 + 贴合车缝金边滚条（零 Z-fighting！）+ 精修可爱小雪狐毛绒抱偶
  const bedPillowGeo = makePlushPillowGeo(0.68, 0.34, 0.42);
  const bedPillowPipeGeo = makeBedPillowPipingGeo(0.68, 0.42, 0.005);
  [[-0.66, 1.02, -0.64, 0.26, matPaleSilk], [0.0, 1.06, -0.67, 0.22, matPorcelain], [0.66, 1.02, -0.64, 0.26, matIceVelvet]].forEach(([px, py, pz, rx, pm]) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(px, py, pz);
    pGrp.rotation.x = rx;
    const pil = new THREE.Mesh(bedPillowGeo, pm);
    const seam = new THREE.Mesh(bedPillowPipeGeo, matChampagne);
    pGrp.add(pil, seam);
    bedGroup.add(pGrp);
  });

  // 精修柔和可爱小雪狐毛绒玩偶（圆润五官、双色耳廓、丝带小铃铛与蓬松弯卷大尾，稳坐于蓬松羽绒被上）
  const plushGroup = new THREE.Group();
  plushGroup.position.set(-0.54, 1.05, -0.15);
  plushGroup.rotation.y = 0.42;
  plushGroup.scale.setScalar(0.88);
  const foxFurMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf9fbff, roughness: 0.92, metalness: 0.01 }));
  const foxInnerEarMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.85 }));
  const foxEyeMat = tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0x172554, roughness: 0.12, clearcoat: 1.0 }));
  const foxBlushMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.82 }));

  const foxBody = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.0], [0.145, 0.01], [0.165, 0.08], [0.148, 0.17], [0.112, 0.24], [0.068, 0.28], [0.004, 0.29],
  ], 18), foxFurMat);
  const foxChestRuff = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.115, 14, 10)), matPorcelain);
  foxChestRuff.scale.set(0.95, 0.72, 0.82);
  foxChestRuff.position.set(0, 0.20, 0.085);

  const foxHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.135, 16, 14)), foxFurMat);
  foxHead.scale.set(1.06, 0.94, 0.98);
  foxHead.position.set(0, 0.35, 0.04);

  const foxSnout = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.064, 12, 10)), foxFurMat);
  foxSnout.scale.set(0.95, 0.68, 1.25);
  foxSnout.position.set(0, 0.325, 0.155);
  const foxNose = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 10, 8)), foxEyeMat);
  foxNose.scale.set(1.2, 0.85, 0.85);
  foxNose.position.set(0, 0.335, 0.222);

  // 灵动黑曜石圆眼 + 柔粉腮红
  [-0.056, 0.056].forEach((ex) => {
    const eye = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.019, 10, 8)), foxEyeMat);
    eye.position.set(ex, 0.365, 0.145);
    const glint = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.006, 6, 6)), matPorcelain);
    glint.position.set(ex + 0.006, 0.371, 0.160);
    const cheek = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), foxBlushMat);
    cheek.scale.set(1.15, 0.65, 0.4);
    cheek.position.set(ex * 1.32, 0.332, 0.132);
    plushGroup.add(eye, glint, cheek);
  });

  // 柔和双层弧形雪狐大耳（外白绒 + 内冰蓝绒）
  const earShape = new THREE.Shape();
  earShape.moveTo(-0.048, 0);
  earShape.quadraticCurveTo(-0.045, 0.085, 0.0, 0.135);
  earShape.quadraticCurveTo(0.045, 0.085, 0.048, 0);
  earShape.closePath();
  const outerEarGeo = tracker.geo(new THREE.ExtrudeGeometry(earShape, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: 2 }));
  const innerEarGeo = tracker.geo(new THREE.ShapeGeometry(earShape, 8));
  [-1, 1].forEach((s) => {
    const earG = new THREE.Group();
    earG.position.set(s * 0.075, 0.435, 0.02);
    earG.rotation.set(0.12, -s * 0.22, -s * 0.28);
    const oe = new THREE.Mesh(outerEarGeo, foxFurMat);
    oe.position.z = -0.009;
    const ie = new THREE.Mesh(innerEarGeo, foxInnerEarMat);
    ie.scale.set(0.65, 0.68, 1);
    ie.position.set(0, 0.015, 0.018);
    earG.add(oe, ie);
    plushGroup.add(earG);
  });

  // 乖巧合拢前爪与皇家蓝丝带金铃项圈
  [-0.068, 0.068].forEach((px) => {
    const paw = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 10, 8)), foxFurMat);
    paw.scale.set(0.85, 0.68, 1.35);
    paw.position.set(px, 0.055, 0.145);
    plushGroup.add(paw);
  });
  const foxCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.086, 0.015, 8, 18)), matRoyalVelvet);
  foxCollar.rotation.x = Math.PI * 0.5;
  foxCollar.position.set(0, 0.255, 0.04);
  const foxBell = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 8, 8)), matChampagne);
  foxBell.position.set(0, 0.245, 0.128);

  // 蓬松柔美弯卷狐狸大尾（多球渐变卷弧 + 冰蓝尾尖）
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.07, -0.13),
    new THREE.Vector3(0.16, 0.09, -0.16),
    new THREE.Vector3(0.25, 0.13, -0.04),
    new THREE.Vector3(0.22, 0.18, 0.10),
    new THREE.Vector3(0.14, 0.21, 0.17),
  ]);
  const tailRadii = [0.055, 0.072, 0.084, 0.076, 0.058, 0.036];
  for (let ti = 0; ti < tailRadii.length; ti++) {
    const pt = tailCurve.getPoint(ti / (tailRadii.length - 1));
    const puff = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(tailRadii[ti], 12, 10)),
      ti >= tailRadii.length - 2 ? foxInnerEarMat : foxFurMat
    );
    puff.position.copy(pt);
    plushGroup.add(puff);
  }
  plushGroup.add(foxBody, foxChestRuff, foxHead, foxSnout, foxNose, foxCollar, foxBell);
  bedGroup.add(plushGroup);

  // 四根优雅纤细凡尔赛 LatheGeometry 车花巴洛克公主床柱（高 3.14m，华盖总高 3.28m，与上方《三姐妹》油画留出宽裕呼吸留白！）
  const canopyCurtains = [];
  const bedPostLatheGeo = makeLatheGeo([
    [0.102, 0.0], [0.108, 0.11], [0.084, 0.23], [0.104, 0.44], [0.072, 0.68],
    [0.080, 0.88], [0.060, 1.16], [0.072, 1.54], [0.094, 1.66], [0.066, 1.78],
    [0.058, 2.66], [0.086, 2.86], [0.066, 3.00], [0.090, 3.14],
  ], 18);
  const bedFinialLatheGeo = makeLatheGeo([
    [0.058, 0.0], [0.084, 0.062], [0.072, 0.125], [0.038, 0.188], [0.054, 0.238], [0.006, 0.315],
  ], 14);
  const bedTasselGeo = makeLatheGeo([
    [0.014, 0.0], [0.044, 0.036], [0.029, 0.092], [0.020, 0.14], [0.042, 0.195], [0.052, 0.265], [0.008, 0.285],
  ], 12);
  const postCoords = [[-1.16, -1.04], [1.16, -1.04], [-1.16, 1.04], [1.16, 1.04]];
  postCoords.forEach(([px, pz], idx) => {
    const post = new THREE.Mesh(bedPostLatheGeo, matPorcelain);
    post.position.set(px, 0, pz);
    post.castShadow = true;
    const ringBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.104, 0.015, 8, 18)), matSilverTrim);
    ringBot.rotation.x = Math.PI * 0.5;
    ringBot.position.set(px, 0.44, pz);
    const ringMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.094, 0.018, 8, 18)), matChampagne);
    ringMid.rotation.x = Math.PI * 0.5;
    ringMid.position.set(px, 1.66, pz);
    const finial = new THREE.Mesh(bedFinialLatheGeo, matSilverTrim);
    finial.position.set(px, 3.29, pz);
    bedGroup.add(post, ringBot, ringMid, finial);

    // 角幔挂点严格位于华盖檐板下方 y = 2.84；前柱角幔与香槟金束腰环/流苏精准扣合于前方雪白床柱，绝不悬空于床尾横栏！
    // 后柱角幔收拢紧贴后柱内侧垂落，移除外凸短金钉/流苏，令床头后柱轮廓干净利落！
    const DRAPE_TOP_Y = 2.84;
    const DRAPE_H = 2.60;
    const sx = px < 0 ? -1 : 1;
    const isFront = pz > 0;
    const drape = new THREE.Group();
    if (isFront) {
      // 前柱侧角幔紧贴前柱正面（x = sx * 1.15, z = 1.13，含最大负波谷后 z_min >= 1.104 > 床架银条 1.07，零穿模且与柱身严密合体！）
      drape.position.set(sx * 1.15, DRAPE_TOP_Y, 1.13);
    } else {
      // 后柱侧角幔贴合后床柱（|x| = 1.18, z = -0.94）自然直垂，绝不外凸冒出双金钉
      drape.position.set(sx * 1.18, DRAPE_TOP_Y, -0.94);
      drape.rotation.y = sx * Math.PI * 0.5;
    }

    const velvetPanelGeo = makePleatedCurtainGeo(
      isFront ? 0.34 : 0.24,
      DRAPE_H,
      { pleats: 4, foldDepth: isFront ? 0.024 : 0.016, side: sx, tieBackY: 0.52, pinch: isFront ? 0.46 : 0.0 }
    );
    const velvetMesh = new THREE.Mesh(velvetPanelGeo, isFront ? matIceVelvet : matRoyalVelvet);
    velvetMesh.position.set(0, -DRAPE_H * 0.5, 0);
    drape.add(velvetMesh);

    // 紧束柱侧的柔美垂褶薄纱（含最大波谷后仍与床架保持净空绝不穿模）
    const sheerGeo = makePleatedCurtainGeo(
      isFront ? 0.24 : 0.18,
      DRAPE_H - 0.05,
      { pleats: 4, foldDepth: isFront ? 0.018 : 0.014, side: sx, tieBackY: 0.52, pinch: isFront ? 0.42 : 0.0 }
    );
    const sheerVeil = new THREE.Mesh(sheerGeo, matSheerLace);
    const innerShift = isFront ? -sx * 0.09 : -0.07;
    sheerVeil.position.set(innerShift, -(DRAPE_H - 0.05) * 0.5, -0.008);
    drape.add(sheerVeil);

    // 仅在前柱安装香槟金束腰环与垂坠流苏：直接环抱雪白前床柱 + 收束冰蓝角幔（稳锁于 bedGroup，彻底告别浮空！）
    if (isFront) {
      const tieRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.114, 0.015, 8, 22)), matChampagne);
      tieRing.rotation.x = Math.PI * 0.5;
      tieRing.scale.set(0.96, 1.12, 1.0);
      tieRing.position.set(sx * 1.155, 1.48, 1.075);
      const tas = new THREE.Mesh(bedTasselGeo, matChampagne);
      tas.scale.setScalar(0.68);
      tas.position.set(sx * 1.24, 1.28, 1.12);
      bedGroup.add(tieRing, tas);
    }

    bedGroup.add(drape);
    canopyCurtains.push({ drape, sheerVeil, phase: idx * 1.45 });
  });

  // 华盖多层巴洛克顶框（2.52m × 2.28m，总高 ~3.31m）+ 顶部精雕凹陷象牙白金框藻井板（俯视精致考究，彻底告别光秃棕板！）
  box(2.52, 0.14, 2.28, matPorcelain, bedGroup, 0, 3.19, 0);
  const canopyOuterGoldRim = new THREE.Mesh(makeBeveledFrameGeo(2.56, 2.32, 0.14, 0.042, 0.012), matChampagne);
  canopyOuterGoldRim.rotation.x = -Math.PI * 0.5;
  canopyOuterGoldRim.position.set(0, 3.26, 0);
  box(2.28, 0.024, 2.04, matIvoryWood, bedGroup, 0, 3.272, 0);
  const canopyInnerPorcelainFrame = new THREE.Mesh(makeBeveledFrameGeo(2.14, 1.90, 0.11, 0.024, 0.008), matPorcelain);
  canopyInnerPorcelainFrame.rotation.x = -Math.PI * 0.5;
  canopyInnerPorcelainFrame.position.set(0, 3.284, 0);
  const canopyInnerGoldFillet = new THREE.Mesh(makeBeveledFrameGeo(1.88, 1.64, 0.036, 0.018, 0.006), matChampagne);
  canopyInnerGoldFillet.rotation.x = -Math.PI * 0.5;
  canopyInnerGoldFillet.position.set(0, 3.286, 0);
  box(1.76, 0.014, 1.52, matPorcelain, bedGroup, 0, 3.286, 0);
  const canopyCenterMedallion = new THREE.Mesh(makeOvalFrameGeo(0.46, 0.34, 0.045, 0.018, 0.006), matChampagne);
  canopyCenterMedallion.rotation.x = -Math.PI * 0.5;
  canopyCenterMedallion.position.set(0, 3.293, 0);
  bedGroup.add(canopyOuterGoldRim, canopyInnerPorcelainFrame, canopyInnerGoldFillet, canopyCenterMedallion);
  [[-0.86, -0.74], [0.86, -0.74], [-0.86, 0.74], [0.86, 0.74]].forEach(([rx, rz]) => {
    const cr = new THREE.Mesh(rosetteBossGeo, matChampagne);
    cr.rotation.x = -Math.PI * 0.5;
    cr.scale.setScalar(1.35);
    cr.position.set(rx, 3.302, rz);
    bedGroup.add(cr);
  });

  // 华盖深蓝丝绒内衬背板（严格内收于三面雕塑波浪裙边之后，零 Z-fighting！）
  box(2.48, 0.26, 0.11, matRoyalVelvet, bedGroup, 0, 2.98, 1.075);
  box(2.46, 0.036, 0.10, matChampagne, bedGroup, 0, 2.86, 1.075);
  box(0.11, 0.26, 2.18, matRoyalVelvet, bedGroup, -1.195, 2.98, 0);
  box(0.11, 0.26, 2.18, matRoyalVelvet, bedGroup, 1.195, 2.98, 0);
  box(0.10, 0.036, 2.20, matChampagne, bedGroup, -1.185, 2.86, 0);
  box(0.10, 0.036, 2.20, matChampagne, bedGroup, 1.185, 2.86, 0);

  // 正面 + 右侧 + 左侧统一三弧波浪雕塑丝绒裙边与细金滚边（四角精准斜接拼缝 + 精雕垂坠流苏！）
  const canopyScallopValance = makeScallopedValance(2.52, 3.11, 0.13, 0.28, 3, matIceVelvet, matChampagne, 1.14);
  const canopyScallopRight = makeScallopedValance(2.30, 3.11, 0.13, 0.28, 3, matIceVelvet, matChampagne, 0);
  canopyScallopRight.rotation.y = Math.PI * 0.5;
  canopyScallopRight.position.set(1.245, 0, 0.005);
  const canopyScallopLeft = makeScallopedValance(2.30, 3.11, 0.13, 0.28, 3, matIceVelvet, matChampagne, 0);
  canopyScallopLeft.rotation.y = -Math.PI * 0.5;
  canopyScallopLeft.position.set(-1.245, 0, 0.005);
  bedGroup.add(canopyScallopValance, canopyScallopRight, canopyScallopLeft);
  [-1.26, -0.42, 0.42, 1.26].forEach((tx) => {
    const vt = new THREE.Mesh(bedTasselGeo, matChampagne);
    vt.scale.setScalar(0.46);
    vt.position.set(tx, 2.82, 1.16);
    bedGroup.add(vt);
  });
  [-1.14, -0.378, 0.388].forEach((tz) => {
    [-1.265, 1.265].forEach((sxPos) => {
      const svt = new THREE.Mesh(bedTasselGeo, matChampagne);
      svt.scale.setScalar(0.46);
      svt.position.set(sxPos, 2.82, tz);
      bedGroup.add(svt);
    });
  });
  const canopyCrest = createCarvedShellIrisCrest(matChampagne, 0.88, matSilverTrim);
  canopyCrest.position.set(0, 3.40, 1.14);
  bedGroup.add(canopyCrest);

  // 床头车花大理石小圆几（自然内靠新床沿 -> 世界 (-5.62, 0, -3.52)）+ 车花百褶丝绸暖光台灯 + 玻璃水杯
  const nightStand = new THREE.Group();
  nightStand.position.set(1.78, 0, -0.32);
  const nsTop = new THREE.Mesh(makeLatheGeo([
    [0.01, 0.72], [0.38, 0.72], [0.43, 0.75], [0.42, 0.785], [0.01, 0.785],
  ], 24), matMarbleTrim);
  const nsGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.425, 0.015, 8, 26)), matChampagne);
  nsGoldRim.rotation.x = Math.PI * 0.5;
  nsGoldRim.position.y = 0.762;
  cyl(0.38, 0.40, 0.014, 20, matSheerLace, nightStand, 0, 0.793, 0);
  const nsPed = new THREE.Mesh(makeLatheGeo([
    [0.25, 0.0], [0.23, 0.048], [0.145, 0.115], [0.078, 0.25], [0.122, 0.40], [0.10, 0.54], [0.066, 0.64], [0.13, 0.73],
  ], 18), matIvoryWood);
  nightStand.add(nsTop, nsGoldRim, nsPed);
  // 车花百褶丝绸金边床头台灯（收敛自发光至 0.58 防白爆，增添百褶织纹与上下金边！）
  const nsLampBase = new THREE.Mesh(makeLatheGeo([
    [0.105, 0.0], [0.095, 0.032], [0.048, 0.075], [0.086, 0.145], [0.064, 0.21], [0.034, 0.26],
  ], 14), matSilverTrim);
  nsLampBase.position.set(-0.07, 0.785, -0.05);
  nightStand.add(nsLampBase);
  const bedShadeTex = makeCanvasTex(256, 128, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#f0e1c4');
    bg.addColorStop(0.45, '#fff6e3');
    bg.addColorStop(0.80, '#f5e4c3');
    bg.addColorStop(1.0, '#e6cf9f');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    const pleats = 24;
    const step = w / pleats;
    for (let i = 0; i < pleats; i++) {
      const x0 = i * step;
      const pg = c.createLinearGradient(x0, 0, x0 + step, 0);
      pg.addColorStop(0.0, 'rgba(160,120,68,0.26)');
      pg.addColorStop(0.32, 'rgba(255,252,244,0.28)');
      pg.addColorStop(0.80, 'rgba(150,112,62,0.28)');
      pg.addColorStop(1.0, 'rgba(160,120,68,0.26)');
      c.fillStyle = pg;
      c.fillRect(x0, 0, step + 1, h);
    }
    c.fillStyle = '#dcb864';
    c.fillRect(0, 0, w, 9);
    c.fillRect(0, h - 10, w, 10);
  }, { repeat: true });
  const bedShadeGeo = new THREE.CylinderGeometry(0.135, 0.235, 0.25, 48, 3, true);
  const bsPos = bedShadeGeo.attributes.position;
  for (let i = 0; i < bsPos.count; i++) {
    const px = bsPos.getX(i), py = bsPos.getY(i), pz = bsPos.getZ(i);
    const r = Math.hypot(px, pz);
    if (r > 0.001) {
      const nr = r + Math.sin(Math.atan2(pz, px) * 24.0) * 0.0055;
      bsPos.setXYZ(i, (px / r) * nr, py, (pz / r) * nr);
    }
  }
  bsPos.needsUpdate = true;
  bedShadeGeo.computeVertexNormals();
  const bedLampShadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5df, map: bedShadeTex, emissive: 0xffc670, emissiveMap: bedShadeTex,
    emissiveIntensity: 0.34, roughness: 0.66, side: THREE.DoubleSide,
  }));
  const bedLampShade = new THREE.Mesh(tracker.geo(bedShadeGeo), bedLampShadeMat);
  bedLampShade.position.set(-0.07, 1.14, -0.05);
  const bedShadeTopRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.137, 0.007, 8, 32)), matChampagne);
  bedShadeTopRim.rotation.x = Math.PI * 0.5;
  bedShadeTopRim.position.set(-0.07, 1.265, -0.05);
  const bedShadeBotRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.237, 0.008, 8, 36)), matChampagne);
  bedShadeBotRim.rotation.x = Math.PI * 0.5;
  bedShadeBotRim.position.set(-0.07, 1.015, -0.05);
  const bedShadeFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.021, 10, 8)), matChampagne);
  bedShadeFinial.position.set(-0.07, 1.29, -0.05);
  nightStand.add(bedLampShade, bedShadeTopRim, bedShadeBotRim, bedShadeFinial);
  const bedWarmLight = new THREE.PointLight(0xffcb80, 0.95, 7.8, 1.8);
  bedWarmLight.position.set(-0.07, 1.20, 0.18);
  nightStand.add(bedWarmLight);
  cyl(0.048, 0.040, 0.135, 10, matGlassClear, nightStand, 0.18, 0.86, 0.13);
  bedGroup.add(nightStand);

  // [交互对象 4] 枕边「爱丽丝夹着干燥风铃草的信笺」（稳置于加厚羽毛被上，世界坐标约 x: -6.72, z: -2.86）
  const letterPivot = new THREE.Group();
  letterPivot.position.set(0.68, 1.08, 0.34); // 相对 bedGroup -> 世界 (-6.72, 1.08, -2.86)
  bedGroup.add(letterPivot);

  const letterTex = makeCanvasTex(256, 192, (c, w, h) => {
    c.fillStyle = '#fdf8ef';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#93c5fd';
    c.lineWidth = 6;
    c.strokeRect(10, 10, w - 20, h - 20);
    if (typeof H?.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(c, 24, 24, w - 48, h - 46, {
        size: 10.5,
        lineHeight: 19,
        lines: 5,
        color: '#475569',
        titleColor: '#1e3a8a',
        accentColor: '#d4a644',
        seed: 2661,
        withHeader: true,
        withDivider: true,
        withWaxSeal: true,
        sealColor: '#be123c',
      });
    } else {
      c.strokeStyle = '#64748b';
      c.lineWidth = 2;
      for (let ly = 42; ly < h - 34; ly += 22) {
        c.beginPath();
        c.moveTo(28, ly);
        c.lineTo(w - 34 - ((ly * 7) % 36), ly);
        c.stroke();
      }
      c.fillStyle = '#be123c';
      c.beginPath();
      c.arc(w - 48, h - 42, 16, 0, Math.PI * 2);
      c.fill();
    }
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

  // 床头墙上悬垂家族成长肖像油画（上移至 y = 5.42 完全露在四柱床华盖上方；随年龄自动切换婴儿/童年/少女三姐妹油画！）
  const bedPortraitFrame = new THREE.Group();
  bedPortraitFrame.name = 'ownroom_age_family_portrait';
  bedPortraitFrame.position.set(-7.4, 5.42, BACK_Z + 0.11);
  const bpOuter = new THREE.Mesh(makeBeveledFrameGeo(2.08, 1.46, 0.14, 0.068, 0.024), matChampagne);
  const bpLiner = new THREE.Mesh(makeBeveledFrameGeo(1.82, 1.20, 0.048, 0.032, 0.010), matIvoryWood);
  bpLiner.position.z = 0.022;
  const bpCrest = createCarvedShellIrisCrest(matChampagne, 0.96, matSilverTrim);
  bpCrest.position.set(0, 0.78, 0.075);
  [[-0.94, -0.64], [0.94, -0.64], [-0.94, 0.64], [0.94, 0.64]].forEach(([rx, ry]) => {
    const r = new THREE.Mesh(rosetteBossGeo, matChampagne);
    r.scale.setScalar(1.65);
    r.position.set(rx, ry, 0.095);
    bedPortraitFrame.add(r);
  });
  bedPortraitFrame.add(bpOuter, bpLiner, bpCrest);
  let lastBedPortraitKey = typeof worldTex?.getAgePortraitKey === 'function'
    ? worldTex.getAgePortraitKey(undefined, 'ownroom')
    : 'painting_sisters_trio';
  const bedArtTex = (typeof worldTex?.agePortraitTexture === 'function'
    ? worldTex.agePortraitTexture(undefined, 'ownroom')
    : null) || resolveArtTex(lastBedPortraitKey);
  const crestTex = bedArtTex || makeCanvasTex(384, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1e3a8a');
    g.addColorStop(0.55, '#3b82f6');
    g.addColorStop(1, '#dbeafe');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const crestMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: crestTex,
    emissiveMap: crestTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.16,
    roughness: 0.42,
    metalness: 0.03,
  })), crestTex, 'tapestry', { normalScale: 0.10, useRoughness: false });
  const crestCanvas = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.74, 1.12)), crestMat);
  crestCanvas.name = 'ownroom_age_family_portrait_canvas';
  crestCanvas.position.z = 0.052;
  bedPortraitFrame.userData.portraitKey = lastBedPortraitKey;
  bedPortraitFrame.add(crestCanvas);
  group.add(bedPortraitFrame);

  // 卧室护墙画廊：每面墙严格仅保留 1 幅高清博物馆油画（彻底清零双画框叠尸 Z-fighting！）
  // 显式绑定 painting_gallery_alpine / painting_gallery_stilllife / painting_gallery_starchart
  const ownroomGallerySpecs = [
    { x: 3.60, y: 4.30, z: BACK_Z + 0.10, ry: 0, w: 1.32, h: 1.14, artKey: 'painting_gallery_alpine', fallbackSeed: 2 },
    { x: -ROOM_HALF_W + 0.10, y: 4.15, z: -3.35, ry: Math.PI * 0.5, w: 1.42, h: 1.76, artKey: 'painting_gallery_stilllife', fallbackSeed: 4 },
    { x: ROOM_HALF_W - 0.10, y: 4.15, z: -3.35, ry: -Math.PI * 0.5, w: 1.42, h: 1.76, artKey: 'painting_gallery_starchart', fallbackSeed: 1 },
  ];
  ownroomGallerySpecs.forEach((gs) => {
    const fg = new THREE.Group();
    fg.position.set(gs.x, gs.y, gs.z);
    fg.rotation.y = gs.ry;
    const gOuter = new THREE.Mesh(makeBeveledFrameGeo(gs.w, gs.h, 0.11, 0.062, 0.022), matChampagne);
    const gLiner = new THREE.Mesh(makeBeveledFrameGeo(gs.w - 0.20, gs.h - 0.20, 0.042, 0.03, 0.01), matIvoryWood);
    gLiner.position.z = 0.022;
    const gCrest = createCarvedShellIrisCrest(matChampagne, 0.84, matSilverTrim);
    gCrest.position.set(0, gs.h * 0.5 + 0.05, 0.072);
    const gTex = resolveArtTex(gs.artKey)
      || (typeof worldTex?.portraitCanvas === 'function' ? worldTex.portraitCanvas(gs.fallbackSeed) : null)
      || crestTex;
    const gMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
      map: gTex,
      emissiveMap: gTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.16,
      roughness: 0.42,
      metalness: 0.03,
    })), gTex, 'tapestry', { normalScale: 0.10, useRoughness: false });
    const gCanvas = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(gs.w - 0.26, gs.h - 0.26)), gMat);
    gCanvas.position.z = 0.052;
    fg.add(gOuter, gLiner, gCrest, gCanvas);
    group.add(fg);
  });

  // ===========================================================================
  // 阶段 1 & 2 & 4：右侧核心 —— 路易十六雕花雪瓷书桌与魔导研究角（x: 4.75, z: -3.2）
  // 整体向左微移 -0.45m（5.20 -> 4.75），与右侧飘窗卡座及窗帘留出 >=0.70m 清晰过道净距
  // 创意亮点②：魔导台灯档位切换 + 悬浮旋转 3D 全息魔纹星图与星座连线 + 四维日记
  // ===========================================================================
  const deskGroup = new THREE.Group();
  deskGroup.position.set(4.75, 0, -3.2);
  group.add(deskGroup);

  // 雕花雪瓷书桌主体（精准校准人体工学桌高 top=0.78m 告别 1.12m 吧台失调！倒角曲线桌檐 + 冰蓝丝绒桌垫 + 凹槽雕腿与鎏金贝壳拉手）
  const deskTopShape = new THREE.Shape();
  deskTopShape.moveTo(-1.38, -0.62);
  deskTopShape.lineTo(1.38, -0.62);
  deskTopShape.quadraticCurveTo(1.44, -0.62, 1.44, -0.56);
  deskTopShape.lineTo(1.44, 0.56);
  deskTopShape.quadraticCurveTo(1.44, 0.62, 1.38, 0.62);
  deskTopShape.lineTo(-1.38, 0.62);
  deskTopShape.quadraticCurveTo(-1.44, 0.62, -1.44, 0.56);
  deskTopShape.lineTo(-1.44, -0.56);
  deskTopShape.quadraticCurveTo(-1.44, -0.62, -1.38, -0.62);
  const deskTopGeo = tracker.geo(new THREE.ExtrudeGeometry(deskTopShape, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 10,
  }));
  deskTopGeo.rotateX(Math.PI * 0.5);
  deskTopGeo.translate(0, 0.026, 0);
  const deskTopMesh = new THREE.Mesh(deskTopGeo, matMarbleTrim);
  deskTopMesh.position.set(0, 0.74, 0);
  deskTopMesh.castShadow = true;
  deskTopMesh.receiveShadow = true;
  deskGroup.add(deskTopMesh);
  box(2.90, 0.032, 1.32, matChampagne, deskGroup, 0, 0.692, 0);
  box(1.52, 0.018, 0.84, matRoyalVelvet, deskGroup, -0.05, 0.789, 0.04);
  box(2.60, 0.16, 1.10, matIvoryWood, deskGroup, 0, 0.605, 0);
  box(2.64, 0.020, 1.14, matChampagne, deskGroup, 0, 0.525, 0);
  const deskDrawerFrameGeo = makeBeveledFrameGeo(0.74, 0.115, 0.022, 0.015, 0.005);
  const deskEscutcheonGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.038, 0.014));
  const deskBailGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12, Math.PI));
  [-0.84, 0, 0.84].forEach((dx) => {
    box(0.72, 0.11, 0.032, matPorcelain, deskGroup, dx, 0.605, 0.555);
    const df = new THREE.Mesh(deskDrawerFrameGeo, matChampagne);
    df.position.set(dx, 0.605, 0.562);
    const esc = new THREE.Mesh(deskEscutcheonGeo, matChampagne);
    esc.position.set(dx, 0.605, 0.580);
    const pull = new THREE.Mesh(deskBailGeo, matChampagne);
    pull.rotation.z = Math.PI;
    pull.rotation.x = 0.35;
    pull.position.set(dx, 0.600, 0.592);
    deskGroup.add(df, esc, pull);
  });
  const deskLegLatheGeo = makeLatheGeo([
    [0.026, 0.0], [0.040, 0.048], [0.026, 0.095], [0.038, 0.26], [0.052, 0.44], [0.064, 0.53], [0.050, 0.58], [0.062, 0.62],
  ], 16);
  [[-1.22, -0.46], [1.22, -0.46], [-1.22, 0.46], [1.22, 0.46]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(deskLegLatheGeo, matPorcelain);
    leg.position.set(lx, 0.0, lz);
    const sabot = cyl(0.040, 0.028, 0.072, 12, matChampagne, deskGroup, lx, 0.036, lz);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.058, 0.011, 6, 14)), matChampagne);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(lx, 0.528, lz);
    const cornerRos = new THREE.Mesh(rosetteBossGeo, matChampagne);
    cornerRos.position.set(lx, 0.605, lz > 0 ? 0.562 : -0.562);
    deskGroup.add(leg, sabot, collar, cornerRos);
  });

  // 路易十六椭圆形徽章靠背雪瓷丝绒书椅（按 0.94×0.76×0.94 精确校准椅座至 0.46m 严密匹配 0.78m 书桌！）
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-0.18, 0, 1.06);
  chairGroup.rotation.y = 0.26;
  chairGroup.scale.set(0.94, 0.76, 0.94);
  const chSeatShape = new THREE.Shape();
  chSeatShape.absellipse(0, 0, 0.34, 0.32, 0, Math.PI * 2, false, 0);
  const chSeatGeo = tracker.geo(new THREE.ExtrudeGeometry(chSeatShape, {
    depth: 0.055, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.026, bevelSegments: 3, curveSegments: 28,
  }));
  chSeatGeo.rotateX(Math.PI * 0.5);
  const chSeatCushion = new THREE.Mesh(chSeatGeo, matIceVelvet);
  chSeatCushion.position.set(0, 0.605, 0);
  const chRailGeo = tracker.geo(new THREE.ExtrudeGeometry(chSeatShape, {
    depth: 0.068, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.016, bevelSegments: 2, curveSegments: 28,
  }));
  chRailGeo.rotateX(Math.PI * 0.5);
  const chSeatRail = new THREE.Mesh(chRailGeo, matPorcelain);
  chSeatRail.position.set(0, 0.555, 0);
  const chGoldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.352, 0.010, 8, 32)), matChampagne);
  chGoldTrim.rotation.x = Math.PI * 0.5;
  chGoldTrim.scale.set(1.0, 0.94, 1.0);
  chGoldTrim.position.set(0, 0.562, 0);
  chairGroup.add(chSeatCushion, chSeatRail, chGoldTrim);

  const chairBackFrame = new THREE.Mesh(makeOvalFrameGeo(0.36, 0.44, 0.062, 0.048, 0.016), matPorcelain);
  chairBackFrame.position.set(0, 1.08, 0.29);
  const chairBackGold = new THREE.Mesh(makeOvalFrameGeo(0.31, 0.39, 0.022, 0.024, 0.006), matChampagne);
  chairBackGold.position.set(0, 1.08, 0.312);
  const chairBackPad = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.30, 0.30, 0.052, 24)), matRoyalVelvet);
  chairBackPad.rotation.x = Math.PI * 0.5;
  chairBackPad.scale.set(1.0, 1.0, 1.24);
  chairBackPad.position.set(0, 1.08, 0.305);
  const chairCrest = createCarvedShellIrisCrest(matChampagne, 0.44, matSilverTrim);
  chairCrest.position.set(0, 1.54, 0.315);
  chairGroup.add(chairBackFrame, chairBackGold, chairBackPad, chairCrest);

  // 两侧弧形雕花雪瓷靠背撑柱（从后椅腿顶部流畅弧连入椭圆靠背两侧，告别悬空靠背！）
  [-1, 1].forEach((s) => {
    const stileCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.27, 0.50, 0.24),
      new THREE.Vector3(s * 0.33, 0.68, 0.28),
      new THREE.Vector3(s * 0.36, 0.90, 0.305),
      new THREE.Vector3(s * 0.34, 1.10, 0.31),
    ]);
    const stile = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stileCurve, 16, 0.026, 8, false)), matPorcelain);
    const stileRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 12)), matChampagne);
    stileRing.rotation.x = Math.PI * 0.5;
    stileRing.position.set(s * 0.30, 0.59, 0.26);
    chairGroup.add(stile, stileRing);
  });

  const chairLegGeo = makeLatheGeo([
    [0.02, 0.0], [0.028, 0.06], [0.022, 0.14], [0.032, 0.36], [0.042, 0.48], [0.036, 0.52],
  ], 10);
  [[-0.27, -0.24], [0.27, -0.24], [-0.27, 0.24], [0.27, 0.24]].forEach(([lx, lz]) => {
    const cl = new THREE.Mesh(chairLegGeo, matPorcelain);
    cl.position.set(lx, 0, lz);
    const cSabot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.007, 6, 12)), matChampagne);
    cSabot.rotation.x = Math.PI * 0.5;
    cSabot.position.set(lx, 0.055, lz);
    chairGroup.add(cl, cSabot);
  });
  deskGroup.add(chairGroup);

  // 桌面微缩陈列 1：翻开的四维精装日记本（同步桌面 0.78m 降高 -0.34m -> 0.81m）
  const diaryGroup = new THREE.Group();
  diaryGroup.position.set(-0.18, 0.81, 0.08);
  diaryGroup.rotation.y = 0.12;
  deskGroup.add(diaryGroup);

  const diaryPageTex = makeCanvasTex(256, 192, (c, w, h) => {
    c.fillStyle = '#fcf7ea';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 3;
    c.beginPath(); c.arc(w * 0.5, h * 0.42, 40, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(w * 0.5, h * 0.42 - 40); c.lineTo(w * 0.5 + 34, h * 0.42 + 20); c.lineTo(w * 0.5 - 34, h * 0.42 + 20); c.closePath(); c.stroke();
    if (typeof H?.drawFantasyScript === 'function') {
      for (let li = 0; li < 3; li++) {
        H.drawFantasyScript(c, 22, 134 + li * 18, w - 44, {
          size: 9.5,
          color: '#334155',
          accentColor: '#38bdf8',
          align: 'left',
          seed: 2912 + li * 29,
          density: li === 2 ? 0.64 : 0.84,
        });
      }
    } else {
      c.fillStyle = '#334155';
      for (let y = 132; y < h - 14; y += 14) c.fillRect(22, y, w - 44, 3);
    }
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

  // 桌面微缩陈列 2：深蓝墨水瓶、雪白羽毛笔、晶莹蓝宝石镇纸、魔导书叠与卷轴（严格同步桌面 0.78m，-0.34m）
  const inkMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1e3a8a, roughness: 0.1, metalness: 0.1, clearcoat: 1.0, transparent: true, opacity: 0.85,
  }));
  cyl(0.042, 0.062, 0.12, 8, inkMat, deskGroup, 0.38, 0.85, -0.08);
  cyl(0.046, 0.046, 0.024, 8, matChampagne, deskGroup, 0.38, 0.92, -0.08);
  const quillPivot = new THREE.Group();
  quillPivot.position.set(0.38, 0.90, -0.08);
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
  paperweight.position.set(-0.66, 0.84, -0.18);
  deskGroup.add(paperweight);

  // 叠放魔导典籍与系带羊皮纸卷轴
  box(0.44, 0.09, 0.32, matRoyalVelvet, deskGroup, -1.04, 0.83, -0.2);
  box(0.38, 0.08, 0.28, matDarkOak, deskGroup, -1.02, 0.915, -0.18);
  const scrollCyl = cyl(0.032, 0.032, 0.38, 12, matIvoryWood, deskGroup, -0.98, 0.98, -0.14);
  scrollCyl.rotation.z = Math.PI * 0.5;
  scrollCyl.rotation.y = 0.28;
  const scrollRibbon = cyl(0.036, 0.036, 0.044, 12, matIceVelvet, deskGroup, -0.98, 0.98, -0.14);
  scrollRibbon.rotation.z = Math.PI * 0.5;
  scrollRibbon.rotation.y = 0.28;

  // 桌面微缩陈列 3：车花骨瓷镀金热茶杯碟 + 袅袅微烟精灵粒子
  const fineChinaMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfdfeff, roughness: 0.12, metalness: 0.04, clearcoat: 0.94,
  }));
  const teacupGroup = new THREE.Group();
  teacupGroup.position.set(-0.72, 0.79, 0.32);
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
    sp.position.set(-0.72, 0.98 + i * 0.12, 0.32);
    deskGroup.add(sp);
    steamWisps.push({ sp, sMat, offset: i / 6 });
  }

  // 桌面核心道具 4：车花银座弧臂「冰蓝魔导台灯」（严格同步桌面 0.78m，高度与自发光双校准防白爆）
  const lampGroup = new THREE.Group();
  lampGroup.position.set(0.96, 0.79, -0.24);
  const dLampBase = new THREE.Mesh(makeLatheGeo([
    [0.185, 0.0], [0.168, 0.04], [0.108, 0.085], [0.068, 0.16], [0.086, 0.25], [0.038, 0.38], [0.032, 0.64],
  ], 18), matSilverTrim);
  const dLampArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.64, 0),
    new THREE.Vector3(-0.04, 0.85, 0.02),
    new THREE.Vector3(-0.15, 0.94, 0.075),
    new THREE.Vector3(-0.21, 0.87, 0.095),
  ]);
  const lampArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(dLampArmCurve, 14, 0.020, 8, false)), matSilverTrim);
  lampGroup.add(dLampBase, lampArm);
  const deskLampCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe, emissive: 0xffd28a, emissiveIntensity: 1.05, roughness: 0.16,
  }));
  const deskLampCore = new THREE.Mesh(makeLatheGeo([
    [0.004, -0.09], [0.064, -0.018], [0.064, 0.028], [0.004, 0.09],
  ], 16), deskLampCoreMat);
  deskLampCore.position.set(-0.21, 0.81, 0.095);
  lampGroup.add(deskLampCore);
  const deskLampHoodMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8f3ff, emissive: 0x38bdf8, emissiveIntensity: 0.34,
    roughness: 0.16, metalness: 0.08, clearcoat: 0.9, transparent: true, opacity: 0.80, side: THREE.DoubleSide,
  }));
  // 书桌台灯罩升级为 36 段圆滑精雕水晶钟形灯罩 + 香槟金裙边箍（圆周细分 >= 32 段！）
  const deskLampHoodGeo = makeLatheGeo([
    [0.046, 0.108], [0.078, 0.088], [0.138, 0.042], [0.198, -0.022], [0.232, -0.088], [0.242, -0.108],
  ], 36);
  const deskLampHood = new THREE.Mesh(deskLampHoodGeo, deskLampHoodMat);
  deskLampHood.position.set(-0.21, 0.885, 0.095);
  const deskLampRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.240, 0.009, 10, 36)), matChampagne);
  deskLampRim.rotation.x = Math.PI * 0.5;
  deskLampRim.position.set(-0.21, 0.778, 0.095);
  const deskLampTopCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), matChampagne);
  deskLampTopCap.position.set(-0.21, 0.99, 0.095);
  lampGroup.add(deskLampHood, deskLampRim, deskLampTopCap);
  const deskLampLight = new THREE.PointLight(0xffd28a, 1.35, 8.8, 1.7);
  deskLampLight.position.set(-0.21, 0.92, 0.26);
  lampGroup.add(deskLampLight);
  deskGroup.add(lampGroup);

  // [创意亮点② 3D 机关] 精致优雅冰晶皇家蓝/香槟金全息魔纹星图（同步跟随书桌高度校准至 y=1.78！）
  const starMapGroup = new THREE.Group();
  starMapGroup.position.set(-0.28, 1.78, 0.08);
  deskGroup.add(starMapGroup);

  const holoRuneTex = makeCanvasTex(512, 512, (c, w, h) => {
    const cx = w * 0.5, cy = h * 0.5;
    c.clearRect(0, 0, w, h);
    const rg = c.createRadialGradient(cx, cy, 12, cx, cy, 240);
    rg.addColorStop(0.0, 'rgba(29,111,232,0.16)');
    rg.addColorStop(0.60, 'rgba(56,189,248,0.10)');
    rg.addColorStop(0.92, 'rgba(29,111,232,0.18)');
    rg.addColorStop(1.0, 'rgba(29,111,232,0.0)');
    c.fillStyle = rg;
    c.beginPath(); c.arc(cx, cy, 240, 0, Math.PI * 2); c.fill();

    // 纤细皇家钴蓝与香槟金双层精密星盘刻度环（微深高对比，清透醒目）
    c.strokeStyle = 'rgba(22,88,235,0.96)';
    c.lineWidth = 5.8;
    c.beginPath(); c.arc(cx, cy, 224, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(230,190,92,0.95)';
    c.lineWidth = 3.4;
    c.beginPath(); c.arc(cx, cy, 200, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(29,126,240,0.92)';
    c.lineWidth = 2.8;
    c.beginPath(); c.arc(cx, cy, 134, 0, Math.PI * 2); c.stroke();

    // 36 道精密刻度
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const major = i % 3 === 0;
      const r0 = major ? 194 : 209;
      c.strokeStyle = major ? 'rgba(230,190,92,0.96)' : 'rgba(22,88,235,0.82)';
      c.lineWidth = major ? 3.4 : 1.8;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      c.lineTo(cx + Math.cos(a) * 224, cy + Math.sin(a) * 224);
      c.stroke();
    }

    // 内接六芒冰晶法阵细线
    c.strokeStyle = 'rgba(22,88,235,0.86)';
    c.lineWidth = 2.8;
    for (let t = 0; t < 2; t++) {
      c.beginPath();
      for (let v = 0; v < 3; v++) {
        const a = (v / 3) * Math.PI * 2 + t * (Math.PI / 3);
        const px = cx + Math.cos(a) * 188;
        const py = cy + Math.sin(a) * 188;
        if (v === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
      c.stroke();
    }
  });

  const holoRingMat1 = tracker.mat(new THREE.MeshBasicMaterial({
    map: holoRuneTex, color: 0xffffff, transparent: true, opacity: 0.88,
    side: THREE.DoubleSide, blending: THREE.NormalBlending, depthWrite: false,
  }));
  const holoDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.84, 0.84)), holoRingMat1);
  holoDisc.rotation.x = -Math.PI * 0.5;
  starMapGroup.add(holoDisc);

  const holoOrbitMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x1658eb, transparent: true, opacity: 0.92, blending: THREE.NormalBlending, depthWrite: false,
  }));
  const holoGoldOrbitMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe6be5c, transparent: true, opacity: 0.94, blending: THREE.NormalBlending, depthWrite: false,
  }));
  const holoCyanOrbitMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x1d7ef0, transparent: true, opacity: 0.88, blending: THREE.NormalBlending, depthWrite: false,
  }));
  const orbitRingA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.38, 0.0085, 8, 56)), holoOrbitMat);
  orbitRingA.rotation.set(0.45, 0.2, 0.15);
  const orbitRingB = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.29, 0.0072, 8, 48)), holoGoldOrbitMat);
  orbitRingB.rotation.set(-0.62, 0.4, 0.35);
  const orbitRingC = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.0064, 8, 40)), holoCyanOrbitMat);
  orbitRingC.rotation.set(1.1, -0.3, 0.2);
  starMapGroup.add(orbitRingA, orbitRingB, orbitRingC);

  // 16 颗精致微小冰晶星点（球径 <= 0.020m）+ 纤细皇家钴蓝星座连线（NormalBlending 清透醒目零死白！）
  const starNodes = [
    [-0.34, 0.10, -0.08], [-0.22, 0.19, 0.06], [-0.09, 0.24, -0.05], [0.06, 0.21, 0.09],
    [0.19, 0.15, -0.06], [0.33, 0.08, 0.05], [0.24, -0.06, 0.14], [0.09, -0.09, -0.12],
    [-0.08, -0.06, 0.15], [-0.24, -0.02, -0.13], [0.0, 0.06, 0.0], [0.14, 0.04, 0.19],
    [-0.16, 0.09, 0.17], [0.02, 0.29, 0.02], [-0.13, -0.14, -0.04], [0.15, -0.12, 0.02],
  ];
  const starNodeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x1658eb, transparent: true, opacity: 0.94, blending: THREE.NormalBlending, depthWrite: false,
  }));
  const starGoldNodeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe6be5c, transparent: true, opacity: 0.94, blending: THREE.NormalBlending, depthWrite: false,
  }));
  const starNodeGeo = tracker.geo(new THREE.SphereGeometry(0.0135, 10, 8));
  const starGlowSpriteMat = tracker.mat(new THREE.SpriteMaterial({
    map: softDustTex, color: 0x1658eb, transparent: true, opacity: 0.50,
    blending: THREE.NormalBlending, depthWrite: false,
  }));
  starNodes.forEach(([sx, sy, sz], idx) => {
    const isGoldStar = idx === 10 || idx % 5 === 0;
    const n = new THREE.Mesh(starNodeGeo, isGoldStar ? starGoldNodeMat : starNodeMat);
    n.position.set(sx, sy, sz);
    const sc = idx === 10 ? 1.50 : 0.72 + (idx % 3) * 0.20; // 最大半径 0.020 <= 0.022
    n.scale.setScalar(sc);
    starMapGroup.add(n);
    if (idx === 10 || idx % 4 === 0) {
      const sp = new THREE.Sprite(starGlowSpriteMat);
      sp.position.set(sx, sy, sz);
      sp.scale.setScalar(idx === 10 ? 0.11 : 0.065);
      starMapGroup.add(sp);
    }
  });

  const constellationEdges = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 0],
    [10, 2], [10, 4], [10, 7], [10, 8], [2, 13], [3, 13], [11, 3], [11, 6], [12, 1], [12, 8],
    [14, 9], [14, 7], [15, 6], [15, 7],
  ];
  const edgeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x1658eb, transparent: true, opacity: 0.88, blending: THREE.NormalBlending, depthWrite: false,
  }));
  const filamentGeo = tracker.geo(new THREE.CylinderGeometry(0.0040, 0.0040, 1.0, 6));
  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();
  constellationEdges.forEach(([a, b]) => {
    tmpA.set(starNodes[a][0], starNodes[a][1], starNodes[a][2]);
    tmpB.set(starNodes[b][0], starNodes[b][1], starNodes[b][2]);
    tmpDir.subVectors(tmpB, tmpA);
    const len = tmpDir.length();
    const beam = new THREE.Mesh(filamentGeo, edgeMat);
    beam.position.copy(tmpA).add(tmpB).multiplyScalar(0.5);
    beam.scale.set(1, len, 1);
    beam.quaternion.setFromUnitVectors(upVec, tmpDir.normalize());
    starMapGroup.add(beam);
  });

  // 全息星图微晶蓝金星尘（NormalBlending，严控半径 <= 0.38m）
  const holoDustCount = 32;
  const hdPos = new Float32Array(holoDustCount * 3);
  const hdSeeds = [];
  for (let i = 0; i < holoDustCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.08 + Math.random() * 0.30;
    hdPos[i * 3] = Math.cos(a) * r;
    hdPos[i * 3 + 1] = (Math.random() - 0.5) * 0.52;
    hdPos[i * 3 + 2] = Math.sin(a) * r;
    hdSeeds.push({ a, r, y: hdPos[i * 3 + 1], spd: 0.14 + Math.random() * 0.24 });
  }
  const hdGeo = tracker.geo(new THREE.BufferGeometry());
  hdGeo.setAttribute('position', new THREE.BufferAttribute(hdPos, 3));
  const hdMat = tracker.mat(new THREE.PointsMaterial({
    map: softDustTex, color: 0x1d6fe8, size: 0.026,
    transparent: true, opacity: 0.58, blending: THREE.NormalBlending, depthWrite: false,
  }));
  const holoDust = new THREE.Points(hdGeo, hdMat);
  starMapGroup.add(holoDust);

  // 书桌后方实心浮雕星盘壁饰（微调至 x = 5.34, scale = 0.84，与油画完整落于护墙格内且四周留白 >= 0.27m！）
  const astrolabeWall = new THREE.Group();
  astrolabeWall.position.set(5.34, 4.32, BACK_Z + 0.10);
  astrolabeWall.scale.setScalar(0.84);

  const astrolabeEnamelTex = makeCanvasTex(512, 512, (c, w, h) => {
    const cx = w * 0.5, cy = h * 0.5;
    const bg = c.createRadialGradient(cx, cy, 16, cx, cy, 248);
    bg.addColorStop(0.0, '#1e3a8a');
    bg.addColorStop(0.55, '#132864');
    bg.addColorStop(1.0, '#0a1840');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 精密同心金丝黄道刻度圆与 24 方位线
    c.strokeStyle = '#ead190';
    c.lineWidth = 4;
    c.beginPath(); c.arc(cx, cy, 232, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 2.5;
    c.beginPath(); c.arc(cx, cy, 196, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(232,199,118,0.68)';
    c.lineWidth = 2;
    c.beginPath(); c.arc(cx, cy, 138, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(cx, cy, 78, 0, Math.PI * 2); c.stroke();

    // 偏心黄道倾斜圆
    c.strokeStyle = '#f5dc93';
    c.lineWidth = 3.2;
    c.beginPath(); c.arc(cx + 22, cy - 18, 126, 0, Math.PI * 2); c.stroke();

    // 72 道细密金丝刻度与 12 宫放射径线
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const major = i % 6 === 0;
      const rIn = major ? 196 : 216;
      c.strokeStyle = major ? '#f5dc93' : 'rgba(232,199,118,0.52)';
      c.lineWidth = major ? 3 : 1.3;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
      c.lineTo(cx + Math.cos(a) * 232, cy + Math.sin(a) * 232);
      c.stroke();
      if (major) {
        c.strokeStyle = 'rgba(186,230,253,0.28)';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(cx + Math.cos(a) * 194, cy + Math.sin(a) * 194);
        c.stroke();
        // 十二黄道星点金徽
        c.fillStyle = '#fef3c7';
        c.beginPath();
        c.arc(cx + Math.cos(a + Math.PI / 12) * 214, cy + Math.sin(a + Math.PI / 12) * 214, 5.5, 0, Math.PI * 2);
        c.fill();
      }
    }
    // 璀璨细微银金星尘
    for (let s = 0; s < 48; s++) {
      const sa = s * 2.39996;
      const sr = 28 + ((s * 37) % 156);
      c.fillStyle = s % 3 === 0 ? 'rgba(255,248,220,0.92)' : 'rgba(186,230,253,0.72)';
      c.beginPath();
      c.arc(cx + Math.cos(sa) * sr, cy + Math.sin(sa) * sr, s % 5 === 0 ? 3.0 : 1.6, 0, Math.PI * 2);
      c.fill();
    }
  });

  // 实心雕花黄铜底座壳 + 深蓝烤漆珐琅圆盘（带轻微自发光保清晰）
  const astrolabeCase = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.72, 0.76, 0.068, 36)),
    matChampagne
  );
  astrolabeCase.rotation.x = Math.PI * 0.5;
  astrolabeCase.position.z = 0.025;
  const astrolabeEnamelMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: astrolabeEnamelTex,
    emissiveMap: astrolabeEnamelTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.22,
    roughness: 0.20,
    metalness: 0.14,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
  }));
  const astrolabeDisc = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.66, 36)),
    astrolabeEnamelMat
  );
  astrolabeDisc.position.z = 0.064;

  // 立体浮雕金丝外刻度框、偏心黄道金环与 12 颗浮雕金珠
  const wallOuterRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.69, 0.042, 12, 36)), matChampagne);
  wallOuterRim.position.z = 0.062;
  const wallInnerBead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.53, 0.016, 8, 32)), matSilverTrim);
  wallInnerBead.position.z = 0.072;
  const wallEcliptic = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.022, 8, 32)), matChampagne);
  wallEcliptic.position.set(0.06, 0.05, 0.082);

  const zodiacStudGeo = tracker.geo(new THREE.SphereGeometry(0.022, 10, 8));
  for (let zi = 0; zi < 12; zi++) {
    const za = (zi / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(zodiacStudGeo, matChampagne);
    stud.position.set(Math.cos(za) * 0.69, Math.sin(za) * 0.69, 0.095);
    astrolabeWall.add(stud);
  }

  // 立体浮雕黄铜日/月星指针（双交错精细锥刃指针 + 太阳小盘 + 蓝钻轴心）
  const pointerA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 1.12, 0.022)), matChampagne);
  pointerA.rotation.z = 0.58;
  pointerA.position.z = 0.098;
  const pointerB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.86, 0.018)), matSilverTrim);
  pointerB.rotation.z = -0.82;
  pointerB.position.z = 0.106;
  const sunPointerTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 12, 10)), matChampagne);
  sunPointerTip.scale.set(1, 1, 0.45);
  sunPointerTip.position.set(-Math.sin(0.58) * 0.42, Math.cos(0.58) * 0.42, 0.108);
  const centerBossRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.018, 8, 20)), matChampagne);
  centerBossRing.position.z = 0.112;
  const centerBossGem = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068, 14, 12)), sapphireMat);
  centerBossGem.scale.set(1, 1, 0.55);
  centerBossGem.position.z = 0.116;
  const astrolabeTopCrest = createCarvedShellIrisCrest(matChampagne, 0.88, matSilverTrim);
  astrolabeTopCrest.position.set(0, 0.78, 0.068);

  astrolabeWall.add(
    astrolabeCase, astrolabeDisc, wallOuterRim, wallInnerBead, wallEcliptic,
    pointerA, pointerB, sunPointerTip, centerBossRing, centerBossGem, astrolabeTopCrest
  );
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
      map: softDustTex, color: 0xf0f9ff, size: 0.085,
      transparent: true, opacity: 0.62, depthWrite: false,
    }));
    const snowPts = new THREE.Points(snGeo, snMat);
    wg.add(snowPts);

    // 2. 深凹雪瓷哥特窗套（精准收束窗台前凸至 z <= 0.315；所有竖向窗套与窗格棂条底端严格平齐收止于窗台顶面与下横框之上，绝不下垂悬出窗台！）
    const sillTopY = baseY + 0.0775;
    const sashBarH = 0.095;
    const sashBarTopY = sillTopY + sashBarH;
    const deepJambTopY = baseY + height + 0.08;
    const deepJambH = Math.max(0.5, deepJambTopY - sillTopY);
    const deepJambMidY = (sillTopY + deepJambTopY) * 0.5;
    const frontCasingTopY = baseY + height + 0.16;
    const frontCasingH = Math.max(0.5, frontCasingTopY - sillTopY);
    const frontCasingMidY = (sillTopY + frontCasingTopY) * 0.5;
    const goldEdgeTopY = baseY + height + 0.07;
    const goldEdgeH = Math.max(0.5, goldEdgeTopY - sillTopY);
    const goldEdgeMidY = (sillTopY + goldEdgeTopY) * 0.5;

    box(0.16, deepJambH, 0.62, matCarvedMarble, wg, -width * 0.5 - 0.04, deepJambMidY, -0.12);
    box(0.16, deepJambH, 0.62, matCarvedMarble, wg, width * 0.5 + 0.04, deepJambMidY, -0.12);
    box(width + 0.28, 0.18, 0.62, matCarvedMarble, wg, 0, baseY + height + 0.04, -0.12);
    box(0.28, frontCasingH, 0.22, matCarvedMarble, wg, -width * 0.5 - 0.14, frontCasingMidY, 0.12);
    box(0.28, frontCasingH, 0.22, matCarvedMarble, wg, width * 0.5 + 0.14, frontCasingMidY, 0.12);
    box(0.045, goldEdgeH, 0.26, matChampagne, wg, -width * 0.5 + 0.01, goldEdgeMidY, 0.12);
    box(0.045, goldEdgeH, 0.26, matChampagne, wg, width * 0.5 - 0.01, goldEdgeMidY, 0.12);
    const sillExtra = withWindowSeat ? 0.14 : 0.22;
    box(width + sillExtra, 0.22, 0.56, matMarbleTrim, wg, 0, baseY - 0.06, 0.02);
    box(width + sillExtra - 0.02, 0.045, 0.58, matChampagne, wg, 0, baseY + 0.055, 0.025);
    // 紧贴窗台顶面平齐收口的乳白雪瓷下横窗框条（与左窗乳白窗底横条呼应，承托全部中梃与侧竖棂！）
    box(width + 0.12, sashBarH, 0.22, matPorcelain, wg, 0, sillTopY + sashBarH * 0.5, -0.11);
    if (withWindowSeat) {
      box(width + 0.16, sashBarH, 0.26, matPorcelain, wg, 0, sillTopY + sashBarH * 0.5, 0.11);
    }
    box(width + sillExtra, 0.26, 0.34, matCarvedMarble, wg, 0, baseY + height + 0.12, 0.12);
    const topArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 0.46, 0.10, 10, 28, Math.PI)), matCarvedMarble);
    topArch.scale.set(1, 0.46, 0.85);
    topArch.position.set(0, baseY + height - 0.38, 0.06);
    const topArchGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 0.42, 0.032, 8, 28, Math.PI)), matChampagne);
    topArchGold.scale.set(1, 0.46, 0.85);
    topArchGold.position.set(0, baseY + height - 0.38, 0.11);
    wg.add(topArch, topArchGold);

    // 真 3D 立体窗格棂条（底端全部严格平齐收止于下横窗框顶面 sashBarTopY，绝不伸出窗台下方！）
    const mullionTopY = baseY + height;
    const mullionH = Math.max(0.5, mullionTopY - sashBarTopY);
    const mullionMidY = (sashBarTopY + mullionTopY) * 0.5;
    box(0.10, mullionH, 0.16, matPorcelain, wg, 0, mullionMidY, -0.14);
    box(0.028, Math.max(0.4, mullionH - 0.04), 0.19, matSilverTrim, wg, 0, mullionMidY, -0.14);
    [-0.25, 0.25].forEach((fx) => box(0.05, mullionH, 0.12, matPorcelain, wg, width * fx, mullionMidY, -0.15));
    [0.24, 0.52, 0.78].forEach((fy) => box(width, fy === 0.78 ? 0.09 : 0.055, 0.13, matPorcelain, wg, 0, baseY + height * fy, -0.14));
    cyl(0.016, 0.016, 0.20, 8, matChampagne, wg, 0.065, baseY + height * 0.46, -0.05);

    const paneMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f4ff, roughness: 0.06, metalness: 0.04, transparent: true, opacity: 0.07, depthWrite: false,
    }));
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width, mullionH)), paneMat);
    pane.position.set(0, mullionMidY, -0.22);
    wg.add(pane);

    // 窗顶精切水晶折射棱镜挂坠（12 面切工棱镜 + 细金链，替代裸八面体）
    const prism = createCutCrystalDrop(crystalDropMat, matChampagne, { scale: 0.78, chainLen: 0.28 });
    prism.position.set(0, baseY + height - 0.46, 0.14);
    wg.add(prism);

    // 3. 飘窗软榻（仅右侧观景飘窗：校准人体工学坐高 ~0.58m 告别 1.00m 巨箱！雕塑饱满绗缝软垫 + 雕花壁柱抽屉箱 + 圆角软枕 + 柔垂羊绒搭毯）
    if (withWindowSeat) {
      const seatBoxW = width + 0.14; // 3.39m 严避两侧壁柱 x=6.85(7.08) 与 10.75(10.52)，零切穿壁柱！
      box(seatBoxW, 0.42, 1.24, matPorcelain, wg, 0, 0.21, 0.56);
      box(seatBoxW + 0.04, 0.065, 1.28, matMarbleTrim, wg, 0, 0.032, 0.57);
      box(seatBoxW + 0.02, 0.032, 1.26, matChampagne, wg, 0, 0.432, 0.56);
      // 抽屉间凹槽竖柱与三格倒角雕花抽屉面板+香槟金提环拉手
      [-1.60, -0.54, 0.54, 1.60].forEach((px) => {
        const pil = cyl(0.024, 0.028, 0.36, 10, matIvoryWood, wg, px, 0.23, 1.19);
        const cap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12)), matChampagne);
        cap.rotation.x = Math.PI * 0.5;
        cap.position.set(px, 0.40, 1.19);
        wg.add(cap);
      });
      const seatDrawerFrameGeo = makeBeveledFrameGeo(0.84, 0.24, 0.036, 0.020, 0.008);
      const seatBailGeo = tracker.geo(new THREE.TorusGeometry(0.034, 0.008, 6, 12, Math.PI));
      [-1.06, 0, 1.06].forEach((dx) => {
        box(0.82, 0.22, 0.05, matIvoryWood, wg, dx, 0.235, 1.18);
        const sdf = new THREE.Mesh(seatDrawerFrameGeo, matChampagne);
        sdf.position.set(dx, 0.235, 1.195);
        const esc = box(0.12, 0.044, 0.014, matChampagne, wg, dx, 0.235, 1.212);
        const pull = new THREE.Mesh(seatBailGeo, matChampagne);
        pull.rotation.z = Math.PI;
        pull.rotation.x = 0.35;
        pull.position.set(dx, 0.228, 1.224);
        wg.add(sdf, pull);
      });
      // 饱满绗缝雕塑冰蓝丝绒长坐垫（y = 0.44..0.60，告别硬邦邦矩形块！）
      const baySeatCushion = new THREE.Mesh(
        makePlumpBeddingGeo(seatBoxW - 0.04, 0.16, 1.18, { crown: 0.028, edgeRound: 0.040, quiltWaves: 0.008, sx: 24, sy: 6, sz: 14 }),
        matIceVelvet
      );
      baySeatCushion.position.set(0, 0.525, 0.56);
      baySeatCushion.castShadow = true;
      baySeatCushion.receiveShadow = true;
      wg.add(baySeatCushion);
      // 软榻两侧饱满软耳丝绒靠枕（坐实于软垫顶面 y = 0.605！）
      const bayPillowGeo = makePlushPillowGeo(0.54, 0.42, 0.22);
      const bayPillowSmallGeo = makePlushPillowGeo(0.40, 0.34, 0.18);
      [
        [-0.96, 0.79, 0.44, -0.20, 0.48, -0.10, matRoyalVelvet, bayPillowGeo],
        [-0.64, 0.755, 0.62, -0.22, 0.32, -0.06, matPaleSilk, bayPillowSmallGeo],
        [0.98, 0.79, 0.44, -0.20, -0.46, 0.10, matPaleSilk, bayPillowGeo],
      ].forEach(([px, py, pz, rx, ry, rz, pm, geo]) => {
        const cushion = new THREE.Mesh(geo, pm);
        cushion.position.set(px, py, pz);
        cushion.rotation.set(rx, ry, rz);
        wg.add(cushion);
      });
      // 柔软厚实淡冰蓝+香槟金滚边羊绒搭毯（随软垫校准至 y=0.605，轻垂于软榻前缘之上不拖地！）
      const bayBlanketTex = makeCanvasTex(256, 256, (c, w, h) => {
        const bg = c.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0.0, '#cfe4fb');
        bg.addColorStop(0.48, '#bcd8f7');
        bg.addColorStop(1.0, '#d7e8fc');
        c.fillStyle = bg;
        c.fillRect(0, 0, w, h);
        c.strokeStyle = 'rgba(255,255,255,0.22)';
        c.lineWidth = 1.2;
        for (let i = -h; i < w + h; i += 8) {
          c.beginPath();
          c.moveTo(i, 0);
          c.lineTo(i - h * 0.55, h);
          c.stroke();
        }
        c.strokeStyle = 'rgba(22,88,235,0.10)';
        c.lineWidth = 1.0;
        for (let y = 18; y < h - 14; y += 16) {
          c.beginPath();
          c.moveTo(14, y);
          c.lineTo(w - 14, y);
          c.stroke();
        }
        c.strokeStyle = '#e5c168';
        c.lineWidth = 6.0;
        c.strokeRect(5, 5, w - 10, h - 10);
        c.strokeStyle = 'rgba(22,88,235,0.30)';
        c.lineWidth = 2.0;
        c.strokeRect(15, 15, w - 30, h - 30);
        c.strokeStyle = 'rgba(232,199,118,0.82)';
        c.lineWidth = 2.4;
        c.strokeRect(21, 21, w - 42, h - 42);
      });
      const matBayBlanket = applyPbrMaps(tracker.mat(new THREE.MeshPhysicalMaterial({
        map: bayBlanketTex,
        color: 0xffffff,
        roughness: 0.84,
        metalness: 0.04,
        sheen: 0.58,
        sheenRoughness: 0.62,
        sheenColor: new THREE.Color(0xeef6ff),
        side: THREE.DoubleSide,
      })), bayBlanketTex, 'tapestry', { rx: 2, ry: 2, normalScale: 0.40, useRoughness: false });

      const bbW = 1.06;
      const bbThick = 0.008;
      const bbL = 0.94;
      const bayBlanketGeo = new THREE.BoxGeometry(bbW, bbThick, bbL, 26, 1, 26);
      const bbPos = bayBlanketGeo.attributes.position;
      const bbUv = bayBlanketGeo.attributes.uv;
      const hingeBz = 0.345; // z = 0.82 + 0.345 = 1.165（精准吻合软垫圆弧前缘！）
      const bendR = 0.022;
      const arcLen = Math.PI * 0.5 * bendR;
      const maxHang = (bbL * 0.5 + 0.06) - hingeBz - arcLen;
      for (let bi = 0; bi < bbPos.count; bi++) {
        const bx = bbPos.getX(bi);
        const by = bbPos.getY(bi);
        const bz = bbPos.getZ(bi) + 0.06;
        const u = bx / bbW + 0.5;
        const v = (bz + 0.41) / bbL;
        bbUv.setXY(bi, u, v);
        if (bz <= hingeBz) {
          const fold = Math.sin(bx * 7.2 + bz * 2.2) * 0.0038 + Math.cos(bx * 3.8 - bz * 1.4) * 0.0022;
          bbPos.setXYZ(bi, bx, 0.022 + fold + by, bz);
        } else {
          const s = bz - hingeBz;
          const foldHinge = Math.sin(bx * 7.2 + hingeBz * 2.2) * 0.0038 + Math.cos(bx * 3.8 - hingeBz * 1.4) * 0.0022;
          if (s <= arcLen) {
            const theta = s / bendR;
            const r = bendR + by;
            const py = (0.022 + foldHinge - bendR) + r * Math.cos(theta);
            const pz = hingeBz + r * Math.sin(theta);
            bbPos.setXYZ(bi, bx, py, pz);
          } else {
            const hang = s - arcLen;
            const hangRatio = Math.min(1.0, hang / Math.max(0.01, maxHang));
            const hangWave = Math.sin(bx * 7.2 + hingeBz * 2.2) * 0.0045 * hangRatio;
            const py = (0.022 + foldHinge - bendR) - hang;
            const pz = hingeBz + (bendR + by) + 0.006 * hangRatio + hangWave;
            bbPos.setXYZ(bi, bx, py, pz);
          }
        }
      }
      bbPos.needsUpdate = true;
      bbUv.needsUpdate = true;
      bayBlanketGeo.computeVertexNormals();
      const throwBlanket = new THREE.Mesh(tracker.geo(bayBlanketGeo), matBayBlanket);
      throwBlanket.position.set(0.28, 0.602, 0.82);
      throwBlanket.castShadow = true;
      throwBlanket.receiveShadow = true;
      wg.add(throwBlanket);
    }

    // 4. 凡尔赛雕花窗帘盒冠楣 + 香槟金窗帘杆 + 多褶丝绒窗帘
    //    精准收束左窗（壁柱净跨 [-5.27,-2.28]）与右飘窗（壁柱净跨 [7.08,10.52]）窗帘盒、杆端与帘幅，彻底消除 25cm 切穿壁柱！
    const rodY = baseY + height + 0.32;
    const curtainZ = withWindowSeat ? 0.40 : 0.48;
    const boxExtraW = withWindowSeat ? 0.12 : 0.20;
    const rodExtraW = withWindowSeat ? 0.08 : 0.14;
    box(width + boxExtraW, 0.22, 0.42, matPorcelain, wg, 0, rodY + 0.16, curtainZ - 0.02);
    box(width + boxExtraW + 0.04, 0.055, 0.46, matChampagne, wg, 0, rodY + 0.27, curtainZ - 0.01);
    box(width + boxExtraW - 0.04, 0.04, 0.44, matChampagne, wg, 0, rodY + 0.05, curtainZ - 0.01);
    const rod = cyl(0.034, 0.034, width + rodExtraW, 14, matChampagne, wg, 0, rodY, curtainZ);
    rod.rotation.z = Math.PI * 0.5;
    const winFinialGeo = makeLatheGeo([
      [0.012, 0.0], [0.052, 0.03], [0.042, 0.065], [0.062, 0.095], [0.022, 0.125], [0.004, 0.145],
    ], 14);
    [-1, 1].forEach((s) => {
      const fin = new THREE.Mesh(winFinialGeo, matChampagne);
      fin.rotation.z = -s * Math.PI * 0.5;
      fin.position.set(s * (width * 0.5 + rodExtraW * 0.5), rodY, curtainZ);
      wg.add(fin);
    });
    // 顶部顶点雕塑波浪丝绒裙边垂幔
    wg.add(makeScallopedValance(width + (withWindowSeat ? 0.10 : 0.18), rodY + 0.02, 0.14, 0.34, 3, matRoyalVelvet, matChampagne, curtainZ + 0.07));

    // 飘窗窗帘底沿严格 >= 1.46m（含微风摆动仍 >= 1.46m），并略微内收锚点确保壁柱净跨 [7.08, 10.52] 零切边！
    const curtainH = rodY - (withWindowSeat ? 1.52 : 0.12);
    const curtainHalfW = width * 0.5 + (withWindowSeat ? 0.0 : 0.08);
    function makeCurtainPanel(side) {
      const panel = new THREE.Group();
      panel.name = withWindowSeat ? `bay_curtain_panel_${side}` : `lancet_curtain_panel_${side}`;
      const pleatGeo = makePleatedCurtainGeo(curtainHalfW, curtainH, {
        pleats: 6,
        foldDepth: withWindowSeat ? 0.056 : 0.080,
        anchorEdge: 1,
        side,
        tieBackY: 0.62,
        pinch: withWindowSeat ? 0.24 : 0.0,
      });
      const velvetMesh = new THREE.Mesh(pleatGeo, matRoyalVelvet);
      velvetMesh.castShadow = true;
      panel.add(velvetMesh);
      // 窗帘内侧香槟金织锦垂边与顶部金挂环
      const trim = box(0.065, curtainH, 0.052, matChampagne, panel, -side * (curtainHalfW - 0.03), -curtainH * 0.5, 0.05);
      trim.visible = true;
      for (let ri = 0; ri < 6; ri++) {
        const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.048, 0.010, 6, 12)), matChampagne);
        ring.rotation.y = Math.PI * 0.5;
        ring.position.set(-side * ((ri + 0.5) / 6) * curtainHalfW, 0.04, 0);
        panel.add(ring);
      }
      const bayClearanceX = withWindowSeat ? -0.02 : 0.08;
      panel.position.set(side * (width * 0.5 + bayClearanceX), rodY - 0.04, curtainZ);
      wg.add(panel);
      return panel;
    }
    const curtainL = makeCurtainPanel(-1);
    const curtainR = makeCurtainPanel(1);

    // 右侧飘窗两侧窗框香槟金绑带挂环与丝绒束带扣
    if (withWindowSeat) {
      const tieY = (rodY - 0.04) - curtainH * 0.62;
      const hookGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.04, 14));
      hookGeo.rotateX(Math.PI * 0.5);
      const tieLoopGeo = tracker.geo(new THREE.TorusGeometry(0.105, 0.015, 8, 22));
      [-1, 1].forEach((side) => {
        const hookX = side * (width * 0.5 + 0.04);
        const hookPlate = new THREE.Mesh(hookGeo, matChampagne);
        hookPlate.position.set(hookX, tieY, 0.25);
        const tieLoop = new THREE.Mesh(tieLoopGeo, matChampagne);
        tieLoop.rotation.x = Math.PI * 0.5;
        tieLoop.scale.set(1.15, 0.65, 1.0);
        tieLoop.position.set(hookX - side * 0.14, tieY, curtainZ + 0.02);
        wg.add(hookPlate, tieLoop);
      });
    }

    // 内层多褶柔和白纱帘（精准置于窗台 0.305 与外层丝绒帘之间的无碰撞夹层）
    const sheerZ = withWindowSeat ? 0.33 : 0.38;
    const sheerGeoL = makePleatedCurtainGeo(width * 0.5, curtainH * 0.96, { pleats: 5, foldDepth: withWindowSeat ? 0.018 : 0.03, side: -1, pinch: 0.0 });
    const sheerGeoR = makePleatedCurtainGeo(width * 0.5, curtainH * 0.96, { pleats: 5, foldDepth: withWindowSeat ? 0.018 : 0.03, side: 1, pinch: 0.0 });
    const sheerL = new THREE.Mesh(sheerGeoL, matSheerLace);
    sheerL.position.set(-width * 0.25, rodY - curtainH * 0.52, sheerZ);
    const sheerR = new THREE.Mesh(sheerGeoR, matSheerLace);
    sheerR.position.set(width * 0.25, rodY - curtainH * 0.52, sheerZ);
    wg.add(sheerL, sheerR);

    // 5. 柔和羽化丁达尔体积光束（左拱窗压低不透明度 <= 0.18，绝不融化哥特四叶草窗肋、清晰透出 ownroom_far.webp！）
    const isLeftLancet = !withWindowSeat;
    const shaft = H.createVolumetricShaft(tracker, {
      topR: width * 0.32,
      botR: width * 0.86,
      height: 11.2,
      color: isLeftLancet ? 0xdbeafe : 0xffdfba,
      opacity: isLeftLancet ? 0.12 : 0.16,
      readabilityBoost: isLeftLancet ? 0.62 : 0.78,
      streakIntensity: isLeftLancet ? 0.45 : 0.62,
    });
    shaft.mesh.position.set(Math.sin(shaftAngleZ) * 2.1, midY - 1.55, 3.25);
    shaft.mesh.rotation.set(0.54, 0, shaftAngleZ);
    shaft.mesh.userData = shaft.mesh.userData || {};
    shaft.mesh.userData.isVolumetricShaft = true;
    wg.add(shaft.mesh);

    // 窗边自然天光补光（仅右侧主飘窗配置点光源控制总灯光预算）
    let windowLight = null;
    if (withWindowSeat) {
      windowLight = new THREE.PointLight(0xffcf99, 2.0, 14, 1.5);
      windowLight.position.set(0, midY - 0.3, 1.85);
      wg.add(windowLight);
    }

    animatedWindows.push({
      skyShaderMat, snowPts, snGeo, snVel, baseY, height, width, isLeftLancet,
      curtainL, curtainR, sheerL, sheerR, prism, shaft, windowLight,
    });
  }

  // 左后对称观景花窗（x = -3.8）与右后飘窗软榻区（x = +8.8）
  buildScenicWindowBay({ x: -3.8, width: 2.65, height: 4.35, baseY: 1.5, withWindowSeat: false, shaftAngleZ: -0.22 });
  buildScenicWindowBay({ x: 8.8, width: 3.25, height: 4.75, baseY: 1.2, withWindowSeat: true, shaftAngleZ: -0.26 });

  // 轻柔高位穹顶天光散射束（占满第 3 槽，防止引擎在左拱窗/落地镜前自动叠放高亮硬光柱！）
  const gentleSkyShaft = H.createVolumetricShaft(tracker, {
    topR: 1.15,
    botR: 2.4,
    height: 9.0,
    color: 0xe6f2ff,
    opacity: 0.035,
    readabilityBoost: 0.45,
    streakIntensity: 0.30,
  });
  gentleSkyShaft.mesh.position.set(5.4, 5.2, -1.6);
  gentleSkyShaft.mesh.rotation.set(0.38, 0, -0.18);
  gentleSkyShaft.mesh.userData = gentleSkyShaft.mesh.userData || {};
  gentleSkyShaft.mesh.userData.isVolumetricShaft = true;
  group.add(gentleSkyShaft.mesh);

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
  const shelfCrest = createCarvedShellIrisCrest(matChampagne, 0.92, matSilverTrim);
  shelfCrest.position.set(0, 4.50, 0.34);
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

  // 礼物 4（下层 y = 1.0）：雪瓷白猫小摆件（精雕五官、金色铃铛项圈与优雅卷尾）+ 姐妹画册
  const catGroup = new THREE.Group();
  catGroup.position.set(-0.32, 1.0, 0.06);
  catGroup.rotation.y = 0.22;
  const catBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 16, 14)), matPorcelain);
  catBody.scale.set(0.86, 1.12, 0.92);
  catBody.position.y = 0.17;
  const catHead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.125, 16, 14)), matPorcelain);
  catHead.position.set(0, 0.38, 0.03);
  [-0.07, 0.07].forEach((ex) => {
    const ear = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.04, 0.095, 10)), matPorcelain);
    ear.position.set(ex, 0.495, 0.03);
    ear.rotation.z = -ex * 2.2;
    const catEye = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 8, 8)), foxEyeMat);
    catEye.position.set(ex * 0.68, 0.39, 0.138);
    catGroup.add(ear, catEye);
  });
  const catTailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.08, -0.12),
    new THREE.Vector3(0.14, 0.10, -0.10),
    new THREE.Vector3(0.17, 0.22, 0.0),
    new THREE.Vector3(0.13, 0.29, 0.06),
  ]);
  catGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(catTailCurve, 12, 0.024, 8, false)), matPorcelain));
  const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.018, 8, 18)), matRoyalVelvet);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.set(0, 0.295, 0.02);
  const bellBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.030, 10, 8)), matChampagne);
  bellBall.position.set(0, 0.285, 0.118);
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
  // 阶段 3：细腻柔和圆形微浮尘（较旧版缩小 70%，严控纵深绝不飘过前景窗帘，彻底告别大灰白硬菱形！）
  // ===========================================================================
  const dustCount = 56;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeeds = [];
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 20;
    dustPos[i * 3 + 1] = 0.8 + Math.random() * 5.0;
    dustPos[i * 3 + 2] = -4.0 + Math.random() * 5.4;
    dustSeeds.push({
      bx: dustPos[i * 3],
      by: dustPos[i * 3 + 1],
      bz: dustPos[i * 3 + 2],
      spd: 0.22 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
    });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: softDustTex,
    color: 0xeef6ff,
    size: 0.042,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const roomDust = new THREE.Points(dustGeo, dustMat);
  group.add(roomDust);

  // ===========================================================================
  // P0-2：主角希尔维亚双靴贴地深靛蓝接触阴影 + 窗光柔和投影（严格高于地毯顶面 y + 0.016，彻底消灭悬浮纸片感！）
  // ===========================================================================
  const playerFootShadowGroup = new THREE.Group();
  playerFootShadowGroup.name = 'ownroom_player_boot_contact_shadow';
  const bootAoTex = makeCanvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    // 柔和双靴贴地深靛蓝接触核心 + 羽化过渡外晕
    const baseG = c.createRadialGradient(w * 0.5, h * 0.52, 6, w * 0.5, h * 0.52, w * 0.46);
    baseG.addColorStop(0.0, 'rgba(9,18,46,0.90)');
    baseG.addColorStop(0.36, 'rgba(13,26,64,0.68)');
    baseG.addColorStop(0.68, 'rgba(20,38,84,0.26)');
    baseG.addColorStop(1.0, 'rgba(20,38,84,0.0)');
    c.fillStyle = baseG;
    c.fillRect(0, 0, w, h);
    // 左右双靴掌贴地加浓咬地核
    for (const bx of [w * 0.38, w * 0.62]) {
      const bG = c.createRadialGradient(bx, h * 0.52, 2, bx, h * 0.52, w * 0.16);
      bG.addColorStop(0.0, 'rgba(6,12,34,0.72)');
      bG.addColorStop(0.55, 'rgba(10,20,52,0.28)');
      bG.addColorStop(1.0, 'rgba(10,20,52,0.0)');
      c.fillStyle = bG;
      c.beginPath();
      c.arc(bx, h * 0.52, w * 0.16, 0, Math.PI * 2);
      c.fill();
    }
  });
  const bootCastTex = makeCanvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const g = c.createRadialGradient(w * 0.46, h * 0.50, 4, w * 0.50, h * 0.50, w * 0.48);
    g.addColorStop(0.0, 'rgba(18,34,76,0.58)');
    g.addColorStop(0.45, 'rgba(22,42,92,0.30)');
    g.addColorStop(0.80, 'rgba(28,50,104,0.08)');
    g.addColorStop(1.0, 'rgba(28,50,104,0.0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const bootCastMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: bootCastTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  }));
  const bootCastMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.88, 0.92)), bootCastMat);
  bootCastMesh.rotation.x = -Math.PI * 0.5;
  bootCastMesh.rotation.z = -0.22;
  bootCastMesh.position.set(0.24, 0.0, 0.12);
  bootCastMesh.renderOrder = 13;

  const bootAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: bootAoTex,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  }));
  const bootAoMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.36, 0.62)), bootAoMat);
  bootAoMesh.rotation.x = -Math.PI * 0.5;
  bootAoMesh.position.set(0, 0.002, 0.02);
  bootAoMesh.renderOrder = 14;

  playerFootShadowGroup.add(bootCastMesh, bootAoMesh);
  playerFootShadowGroup.position.set(0, CARPET_TOP_Y + 0.016, 0.3);
  group.add(playerFootShadowGroup);

  function sampleRoomSurfaceY(px, pz) {
    const dx = px;
    const dz = pz - (-3.9);
    if (dx * dx + dz * dz < 2.38 * 2.38) return 0.12;
    if (Math.abs(px) <= 8.24 && pz >= -2.78 && pz <= 3.08) return CARPET_TOP_Y;
    if (pz <= BACK_Z + 1.48 || Math.abs(px) >= ROOM_HALF_W - 1.38) return 0.027;
    return 0.0;
  }

  // 安全探测同场景主角/精灵节点、天气散雪片及远/中景后墙图层（供阴影同步与实时镜面反射零穿帮裁剪）
  let cachedPlayerGroup = null;
  let cachedIndoorLeafInst = null;
  let cachedFarLayer = null;
  let cachedMidFacade = null;
  const cachedSpriteActors = [];
  let lastSiblingCount = -1;

  function scanSceneSiblings() {
    if (!group.parent) return;
    const parentChildren = group.parent.children || [];
    if (parentChildren.length === lastSiblingCount) return;
    lastSiblingCount = parentChildren.length;
    cachedSpriteActors.length = 0;
    for (let i = 0; i < parentChildren.length; i++) {
      const ch = parentChildren[i];
      if (!ch || ch === group) continue;
      if (ch.name === 'ownroom_layer_far') {
        cachedFarLayer = ch;
        continue;
      }
      if (ch.name === 'ownroom_layer_near') {
        for (let k = 0; k < ch.children.length; k++) {
          if (ch.children[k] && ch.children[k].name === 'ownroom_near_midground_facade') {
            cachedMidFacade = ch.children[k];
            break;
          }
        }
        continue;
      }
      if (ch.name === 'weatherParticles') {
        ch.traverse((sub) => {
          if (
            sub &&
            sub.isInstancedMesh &&
            sub.geometry &&
            sub.geometry.type === 'PlaneGeometry' &&
            Math.abs((sub.geometry.parameters?.width || 0) - 0.42) < 0.02
          ) {
            cachedIndoorLeafInst = sub;
          }
        });
        continue;
      }
      if (ch.isGroup) {
        for (let k = 0; k < ch.children.length; k++) {
          const m = ch.children[k];
          if (
            m &&
            m.isMesh &&
            m.castShadow &&
            m.geometry &&
            m.geometry.type === 'PlaneGeometry' &&
            m.geometry.parameters &&
            m.geometry.parameters.width === 1 &&
            m.geometry.parameters.height === 1
          ) {
            if (!cachedPlayerGroup) cachedPlayerGroup = ch;
            cachedSpriteActors.push(m);
          }
        }
      }
    }
  }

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
  // 统一登记近身渐显地面光环：永久隐藏悬浮灰白八面体菱形块，地环抬至 y = 0.028，玩家远离时完全隐形！
  function registerProximityMarker(m, x, z, baseOp = 0.30) {
    m.group.position.set(x, 0, z);
    let ringMesh = null;
    let ringMat = null;
    let gemMesh = null;
    m.group.traverse((ch) => {
      if (!ch || !ch.isMesh) return;
      if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
        ch.visible = false;
        gemMesh = ch;
      } else if (ch.material && ch.material.isShaderMaterial && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ch.position.y = 0.028;
        ch.material.uniforms.uOpacity.value = 0.0;
        ch.visible = false;
        ringMesh = ch;
        ringMat = ch.material;
      }
    });
    floorMarkers.push({ m, x, z, baseOp, ringMesh, ringMat, gemMesh });
  }

  portalBuild.markers.forEach((m, idx) => {
    const p = portalBuild.portals[idx];
    const mx = p ? p.x : m.group.position.x;
    const mz = p ? p.z : m.group.position.z;
    registerProximityMarker(m, mx, mz, 0.32);
  });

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
    // 3. 飘窗冰蓝丝绒双开窗帘（初始完全掀开 1.0 避让靠枕，可丝滑全开 1.0 ↔ 合拢 0.0）
    curtainOpenTarget: 1.0,
    curtainOpen: 1.0,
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
    '信笺悬起泛出淡紫蓝风铃草微光——爱丽丝歪歪扭扭却认真的字迹：「姐姐大人！我把花园里最蓝的风铃草夹进来啦，睡前闻一闻就不怕噩梦了哦！」',
    '信页间散出几片微光花瓣——「今天贝蒂姐姐监督我背礼仪课，我偷偷在笔记本角落画了穿冰蓝礼服的姐姐大人，超像冰雪小公主！」',
    '火漆印泛着柔和蓝晕——「姐姐如果晚上偷偷看魔导书熬夜，明天早茶我就把你的草莓松饼抢走一半！要乖乖早点休息呀——爱丽丝留。」',
    '干风铃草随魔力微微摇曳——「等冬天落大雪的时候，姐姐大人陪我和贝蒂在花园堆一只戴蝴蝶结的大雪人好不好？」',
  ];

  const SISTER_GIFTS = [
    '迷你水晶雪球轻轻摇动，球内银白雪花纷飞起舞——这是贝蒂在希尔维亚六岁生辰亲手挑的星夜礼堂音乐雪球。',
    '展示架亮起柔暖微光——爱丽丝在雨后花园采来封存的风铃草标本瓶，瓶签上写着「永不凋谢的晴天蓝」。',
    '手工冰蓝丝绸发带礼盒泛起绸缎光泽——两姐妹凑零花钱在王都丝坊定制的银边发带，还附赠了一卷藕粉色备带。',
    '雪瓷白猫摆件的小金铃叮铃作响——贝蒂笑称它慵懒眯眼晒太阳的模样，简直和想过悠闲生活的希尔维亚一模一样。',
  ];

  function addInteractiveMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    group.add(m.group);
    registerProximityMarker(m, x, z, 0.28);
  }

  addInteractiveMarker(-2.3, -1.7, 0x7dd3fc);
  addInteractiveMarker(4.75, -1.4, 0x93c5fd);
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
    x: 4.75,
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
        api.triggerAtmospherePulse({ color: 0x60a5fa, intensity: 4.8, x: 4.75, y: 2.8, z: -2.6 });
        api.notify(msg, 4000);
      } else {
        deskInteractable.prompt = '按 [E] 开启魔法台灯·展开悬浮全息星图';
        api.triggerAtmospherePulse({ color: 0xffd28a, intensity: 3.0, x: 4.75, y: 2.2, z: -2.6 });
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

    // 0. 室内静默屏蔽大气系统 0.42m 旋转白十字雪片 + 实时精准同步主角希尔维亚双靴贴地接触阴影
    scanSceneSiblings();
    if (cachedIndoorLeafInst) {
      cachedIndoorLeafInst.visible = false;
    }
    if (cachedPlayerGroup) {
      playerFootShadowGroup.visible = cachedPlayerGroup.visible;
      if (cachedPlayerGroup.visible) {
        const px = cachedPlayerGroup.position.x;
        const pz = cachedPlayerGroup.position.z;
        const sy = sampleRoomSurfaceY(px, pz);
        playerFootShadowGroup.position.set(px, sy + 0.016, pz);
      }
    } else if (typeof env.playerX === 'number' && typeof env.playerZ === 'number') {
      playerFootShadowGroup.visible = true;
      const sy = sampleRoomSurfaceY(env.playerX, env.playerZ);
      playerFootShadowGroup.position.set(env.playerX, sy + 0.016, env.playerZ);
    }
    bootAoMat.opacity = 0.84 + sun * 0.08 - night * 0.12;
    bootCastMat.opacity = 0.62 + sun * 0.16 + dusk * 0.12 - night * 0.16;

    // 1. 地面出口与交互标记近身柔和渐显（远离完全隐形，永久隐藏悬浮八面体）
    const pX = (cachedPlayerGroup && cachedPlayerGroup.visible)
      ? cachedPlayerGroup.position.x
      : (typeof env.playerX === 'number' ? env.playerX : NaN);
    const pZ = (cachedPlayerGroup && cachedPlayerGroup.visible)
      ? cachedPlayerGroup.position.z
      : (typeof env.playerZ === 'number' ? env.playerZ : NaN);
    const hasPlayer = Number.isFinite(pX) && Number.isFinite(pZ);
    for (let i = 0; i < floorMarkers.length; i++) {
      const fm = floorMarkers[i];
      fm.m.update(elapsed);
      if (fm.gemMesh) fm.gemMesh.visible = false;
      if (fm.ringMesh && fm.ringMat) {
        let fade = 0.0;
        if (hasPlayer) {
          const dist = Math.hypot(pX - fm.x, pZ - fm.z);
          if (dist < 2.25) {
            const t = THREE.MathUtils.clamp((2.25 - dist) / 1.0, 0.0, 1.0);
            fade = t * t * (3.0 - 2.0 * t);
          }
        }
        fm.ringMat.uniforms.uOpacity.value = fm.baseOp * fade;
        fm.ringMesh.visible = fade > 0.005;
      }
    }

    // 2. 水晶吊灯与壁灯根据昼夜智能明暗
    const interiorGlow = 0.72 + dusk * 0.45 + night * 0.65 + fog * 0.2;
    mainChandelier.setBoost(interiorGlow);
    mainChandelier.update(elapsed);
    for (let i = 0; i < sideChandeliers.length; i++) {
      sideChandeliers[i].setBoost(interiorGlow * 0.92);
      sideChandeliers[i].update(elapsed);
    }
    westWarmLight.intensity = (1.15 + dusk * 0.55 + night * 0.75) * (0.95 + 0.05 * Math.sin(elapsed * 5.2));
    bedWarmLight.intensity = (0.78 + dusk * 0.48 + night * 0.68) * (0.96 + 0.04 * Math.sin(elapsed * 6.4));
    bedLampShadeMat.emissiveIntensity = 0.30 + dusk * 0.10 + night * 0.16;
    for (let i = 0; i < wallSconceFlames.length; i++) {
      const sc = wallSconceFlames[i];
      const fl = 0.93 + 0.07 * Math.sin(elapsed * 7.8 + sc.phase);
      sc.bulbMat.emissiveIntensity = (0.72 + dusk * 0.45 + night * 0.72) * fl;
      sc.haloMat.opacity = Math.min(0.65, (0.24 + dusk * 0.18 + night * 0.26) * fl);
    }

    // 3. [创意亮点①] 霜花落地镜 GLSL Shader + 3D 北境六角雪花光阵 + 细腻霜晶微尘
    state.mirrorRippleEnergy = Math.max(0, state.mirrorRippleEnergy - dt * 0.22);
    const rE = state.mirrorRippleEnergy;
    mirrorShaderMat.uniforms.uTime.value = elapsed;
    mirrorShaderMat.uniforms.uRippleBoost.value = rE;
    mirrorShaderMat.uniforms.uDusk.value = dusk;
    mirrorShaderMat.uniforms.uNight.value = night;
    mirrorShaderMat.uniforms.uSun.value = sun;
    mirrorShaderMat.uniforms.uLightning.value = flash;

    // 霜纹仪式柱星晶核浮沉旋转（激发时急速闪亮）
    frostKnobGem.rotation.y = elapsed * (1.15 + rE * 5.2);
    frostKnobGem.position.y = 1.24 + Math.sin(elapsed * 2.6) * 0.036 - rE * 0.03;
    frostKnobGemMat.emissiveIntensity = 0.72 + Math.sin(elapsed * 3.0) * 0.18 + rE * 2.1;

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

    // 霜晶微尘绕镜轻旋（柔和圆形小光粒）
    const mpArr = mpGeo.attributes.position.array;
    const mpSpdMult = 1.0 + rE * 2.8;
    for (let i = 0; i < mirrorParticleCount; i++) {
      const s = mpSeeds[i];
      s.y += dt * s.spd * 0.34 * mpSpdMult;
      if (s.y > 4.6) s.y = 0.65;
      const a = s.ang + elapsed * (0.30 + rE * 1.25);
      const rad = s.rad * (0.85 + rE * 0.32);
      mpArr[i * 3] = Math.cos(a) * rad;
      mpArr[i * 3 + 1] = s.y;
      mpArr[i * 3 + 2] = 0.18 + Math.sin(a + s.phase) * 0.22 + rE * 0.25;
    }
    mpGeo.attributes.position.needsUpdate = true;
    mpMat.opacity = 0.22 + night * 0.10 + rE * 0.36;
    mpMat.size = 0.056 + rE * 0.038;

    // 4. [创意亮点②] 书桌魔导台灯 + 高可读性悬浮 3D 全息魔纹星图 + 翻页四维日记 + 热茶蒸汽
    const targetHolo = state.starMapActive ? 1.0 : 0.0;
    state.starMapBlend += (targetHolo - state.starMapBlend) * (1 - Math.exp(-dt * 4.2));
    const hb = state.starMapBlend;
    // 常驻高可读性冰蓝星环投影（0.82 清透醒目悬辉 -> [E] 激发 1.0 全绽放扩大！）
    const effHolo = 0.82 + hb * 0.18;

    tmpLampCol.copy(colLampWarm).lerp(colLampHolo, hb);
    deskLampLight.color.copy(tmpLampCol);
    deskLampLight.intensity = (1.15 + night * 0.52 + dusk * 0.32) * (1.0 + hb * 0.65);
    deskLampCoreMat.emissive.copy(tmpLampCol);
    deskLampCoreMat.emissiveIntensity = 0.95 + hb * 0.72 + Math.sin(elapsed * 4.2) * 0.10;
    deskLampCore.rotation.y = elapsed * (0.8 + hb * 2.2);
    deskLampHoodMat.emissiveIntensity = 0.28 + hb * 0.62;

    starMapGroup.visible = true;
    starMapGroup.position.y = 1.78 + hb * 0.08 + Math.sin(elapsed * 1.9) * 0.025;
    starMapGroup.scale.setScalar(0.92 + hb * 0.14);
    holoDisc.rotation.z = elapsed * 0.42;
    orbitRingA.rotation.y = elapsed * 0.62;
    orbitRingA.rotation.x = 0.45 + Math.sin(elapsed * 0.7) * 0.14;
    orbitRingB.rotation.y = -elapsed * 0.88;
    orbitRingC.rotation.z = elapsed * 1.18;
    holoRingMat1.opacity = effHolo * 0.88;
    holoOrbitMat.opacity = effHolo * 0.92;
    holoGoldOrbitMat.opacity = effHolo * 0.94;
    holoCyanOrbitMat.opacity = effHolo * 0.88;
    starNodeMat.opacity = effHolo * (0.90 + 0.06 * Math.sin(elapsed * 4.2));
    starGoldNodeMat.opacity = effHolo * (0.92 + 0.06 * Math.cos(elapsed * 3.8));
    starGlowSpriteMat.opacity = effHolo * 0.50;
    edgeMat.opacity = effHolo * 0.88;
    hdMat.opacity = effHolo * 0.72;

    const hdArr = hdGeo.attributes.position.array;
    for (let i = 0; i < holoDustCount; i++) {
      const d = hdSeeds[i];
      d.y += dt * d.spd * 0.45;
      if (d.y > 0.28) d.y = -0.26;
      const a = d.a + elapsed * 0.72;
      hdArr[i * 3] = Math.cos(a) * d.r;
      hdArr[i * 3 + 1] = d.y;
      hdArr[i * 3 + 2] = Math.sin(a) * d.r;
    }
    hdGeo.attributes.position.needsUpdate = true;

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
        0.94 + t * 0.65,
        0.32 + Math.cos(t * 5.0 + i) * 0.04
      );
      const sc = 0.14 + t * 0.34;
      st.sp.scale.set(sc, sc * 1.25, 1);
      st.sMat.opacity = Math.sin(t * Math.PI) * 0.26;
    }

    // 5. 飘窗与花窗双开丝绒窗帘滑动动画 + 窗外昼夜天空/飘雪 + 柔和羽化丁达尔体积光束
    state.curtainOpen += (state.curtainOpenTarget - state.curtainOpen) * (1 - Math.exp(-dt * 4.5));
    const openFrac = state.curtainOpen; // 0 = 合拢，1 = 完全掀开

    // 计算当前窗外昼夜融合色（同步驱动反射专用南墙暖光漫反射、鎏金壁柱与挂毯亮度）
    tmpTop.copy(cTopDawn).lerp(cTopDusk, dusk).lerp(cTopNight, night);
    tmpMid.copy(cMidDawn).lerp(cMidDusk, dusk).lerp(cMidNight, night);
    tmpHor.copy(cHorDawn).lerp(cHorDusk, dusk).lerp(cHorNight, night);
    matSouthWindowGlow.color.copy(tmpHor).lerp(tmpMid, 0.35);
    const southWarmBounce = Math.max(0.15, 0.21 + dusk * 0.03 - night * 0.05 + flash * 0.10);
    matSouthWallDamask.emissiveIntensity = southWarmBounce;
    matSouthWainscotIvory.emissiveIntensity = southWarmBounce * 0.96;
    matSouthPorcelain.emissiveIntensity = southWarmBounce * 0.96;
    matSouthChampagne.emissiveIntensity = southWarmBounce * 1.05;
    matSouthTapestry.emissiveIntensity = southWarmBounce * 1.06;

    // 随主角年龄变化无缝热切换床头家族油画贴图（零额外 Draw Call、零贴图泄漏！）
    if (typeof worldTex?.getAgePortraitKey === 'function') {
      const nextBedPortraitKey = worldTex.getAgePortraitKey(env?.age, 'ownroom');
      if (nextBedPortraitKey && nextBedPortraitKey !== lastBedPortraitKey) {
        const nextTex = resolveArtTex(nextBedPortraitKey);
        if (nextTex) {
          crestMat.map = nextTex;
          crestMat.emissiveMap = nextTex;
          crestMat.needsUpdate = true;
        }
        lastBedPortraitKey = nextBedPortraitKey;
        bedPortraitFrame.userData.portraitKey = nextBedPortraitKey;
      }
    }
    const shaftColor = dusk > 0.45 ? 0xffd2a6 : night > 0.5 ? 0x93c5fd : 0xfff3de;
    const rawShaftOp = (0.09 + sun * 0.08 + dusk * 0.09 + night * 0.06 + flash * 0.14) * (0.18 + openFrac * 0.82);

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

      // 丁达尔体积光束严格压低不透明度 <= 0.18（左拱窗 <= 0.15），让四叶草窗肋与远景清晰锐利！
      const winShaftOp = win.isLeftLancet
        ? Math.min(0.15, rawShaftOp * 0.80)
        : Math.min(0.19, rawShaftOp);
      win.shaft.setState(shaftColor, winShaftOp, elapsed);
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
    gentleSkyShaft.setState(0xe6f2ff, 0.032 * (0.4 + openFrac * 0.6), elapsed);

    // 6. 公主床帷幔微风呼吸 + 爱丽丝信笺悬浮微光与风铃草花瓣光粒
    for (let i = 0; i < canopyCurtains.length; i++) {
      const cc = canopyCurtains[i];
      cc.drape.rotation.z = Math.sin(elapsed * 1.15 + cc.phase) * (0.005 + wind * 0.009);
      cc.sheerVeil.rotation.z = Math.cos(elapsed * 1.5 + cc.phase) * (0.010 + wind * 0.016);
    }

    state.letterGlow = Math.max(0, state.letterGlow - dt * 0.34);
    const lg = state.letterGlow;
    letterPivot.position.y = 1.08 + Math.sin(lg * Math.PI) * 0.28 + Math.sin(elapsed * 2.2) * 0.015;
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

    // 8. 细腻圆形微浮尘光粒缓缓游弋
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const d = dustSeeds[i];
      dArr[i * 3] = d.bx + Math.sin(elapsed * d.spd + d.phase) * 0.42;
      dArr[i * 3 + 1] = d.by + Math.cos(elapsed * d.spd * 0.8 + d.phase) * 0.28;
      dArr[i * 3 + 2] = d.bz + Math.sin(elapsed * 0.4 + d.phase * 1.3) * 0.22;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = (0.14 + openFrac * 0.12 + night * 0.06) * (0.9 + 0.1 * Math.sin(elapsed * 1.7));

    // 9. 执行挂载的额外动态更新器
    for (let i = 0; i < updatables.length; i++) {
      updatables[i](dt, elapsed, env);
    }
  }

  function dispose() {
    mirrorGlassMesh.onBeforeRender = null;
    if (mirrorRT) {
      try { mirrorRT.dispose(); } catch (_) {}
      mirrorRT = null;
    }
    mirrorBackBlockers.length = 0;
    _mHiddenPairs.length = 0;
    _mSidePairs.length = 0;
    cachedPlayerGroup = null;
    cachedIndoorLeafInst = null;
    cachedFarLayer = null;
    cachedMidFacade = null;
    cachedSpriteActors.length = 0;
    lastSiblingCount = -1;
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

      // 1d. 探测两扇窗内玻璃薄膜（微调通透度让 ownroom_far.webp 全景画幅清晰剔透，dispose 复原）
      if (
        gType === 'PlaneGeometry' &&
        Math.abs(tmpWorld.z - (BACK_WALL_Z - 0.22)) < 0.25 &&
        obj.material &&
        obj.material.isMeshPhysicalMaterial &&
        Math.abs((params.height || 0) - 4.35) < 0.55
      ) {
        found.windowPanes.push(obj);
        return;
      }

      // 1e. 轻采样右侧飘窗丝绒窗帘父节点，用于室内光尘随窗帘开合柔和响应
      if (
        obj.parent &&
        obj.parent.isGroup &&
        typeof obj.parent.name === 'string' &&
        obj.parent.name.indexOf('bay_curtain_panel_') === 0 &&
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
    mat.opacity = 0.06;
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
    fog: false,
    opacity: 1.0,
    tint: 0xf8fbff,
    edgeFade: false,
    emissiveIntensity: 0.62,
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

  // 4b. 窗外冰玫瑰垂藤（退贴 z=-5.55 紧贴后墙外表面 -5.52 零悬空）与雪白冰莲石花箱阳台花簇（配雕石骑栏花箱托承零悬挑）
  const swayingFoliage = [];

  const vineSpecs = [
    { x: -5.22, y: 5.75, z: -5.55, w: 0.86, h: 2.25, style: 'wisteria', color: 0xe6f2ff, seed: 21 },
    { x: -2.38, y: 5.78, z: -5.55, w: 0.84, h: 2.05, style: 'ivy', color: 0xd9eef8, seed: 27 },
    { x: 7.04, y: 5.88, z: -5.55, w: 0.92, h: 2.35, style: 'wisteria', color: 0xe8f3ff, seed: 33 },
    { x: 10.56, y: 5.88, z: -5.55, w: 0.92, h: 2.25, style: 'ivy', color: 0xd9eef8, seed: 39 },
  ];
  for (let i = 0; i < vineSpecs.length; i++) {
    const vs = vineSpecs[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vs.style,
      width: vs.w,
      height: vs.h,
      depth: 0.28,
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

  // 阳台扶手侧翼雕石花箱与冰玫瑰花簇（缩深匹配栏杆并加石花箱托承，严格避让 pierXs 石柱！）
  const frostRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfcfdff,
    emissive: new THREE.Color(0xbae6fd),
    emissiveIntensity: 0.14,
    roughness: 0.46,
    side: THREE.DoubleSide,
  }));
  const planterSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x352a24,
    roughness: 0.94,
    metalness: 0.02,
  }));
  const frostBudPetalGeo = tracker.geo(new THREE.SphereGeometry(0.052, 10, 8, 0, Math.PI * 1.4, 0.25, Math.PI * 0.65));
  const stonePlanterBodyGeo = tracker.geo(new THREE.BoxGeometry(0.64, 0.24, 0.28));
  const stonePlanterRimGeo = tracker.geo(new THREE.BoxGeometry(0.70, 0.055, 0.32));
  const stonePlanterGoldGeo = tracker.geo(new THREE.BoxGeometry(0.71, 0.022, 0.33));
  const stonePlanterSoilGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.04, 0.22));
  const stonePlanterFootGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.12, 0.26));

  const planterXs = [-4.82, -2.78, 7.48, 10.12];
  for (let i = 0; i < planterXs.length; i++) {
    const px = planterXs[i];
    // 骑坐于阳台栏杆扶手顶面的雪瓷雕石花箱（底部双托座紧扣栏杆，零悬挑！）
    const pBody = new THREE.Mesh(stonePlanterBodyGeo, extPorcelainMat);
    pBody.position.set(px, balconyY + 0.90, balconyRailZ);
    const pRim = new THREE.Mesh(stonePlanterRimGeo, extPorcelainMat);
    pRim.position.set(px, balconyY + 1.03, balconyRailZ);
    const pGold = new THREE.Mesh(stonePlanterGoldGeo, goldBeadMat);
    pGold.position.set(px, balconyY + 0.99, balconyRailZ);
    const pSoil = new THREE.Mesh(stonePlanterSoilGeo, planterSoilMat);
    pSoil.position.set(px, balconyY + 1.01, balconyRailZ);
    balconyGroup.add(pBody, pRim, pGold, pSoil);
    for (const fx of [-0.22, 0.22]) {
      const pFoot = new THREE.Mesh(stonePlanterFootGeo, extPorcelainMat);
      pFoot.position.set(px + fx, balconyY + 0.74, balconyRailZ);
      balconyGroup.add(pFoot);
    }

    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.62,
      height: 0.44,
      depth: 0.26,
      layers: 5,
      color: 0xeef7ff,
      swayAmp: 0.024,
      withShadow: false,
      seed: 61 + i * 13,
    });
    bloom.position.set(px, balconyY + 1.02, balconyRailZ);
    balconyGroup.add(bloom);
    swayingFoliage.push(bloom);

    for (let r = -1; r <= 1; r++) {
      const roseG = new THREE.Group();
      roseG.position.set(px + r * 0.16, balconyY + 1.18 + (r === 0 ? 0.06 : 0), balconyRailZ + 0.04);
      for (let p = 0; p < 5; p++) {
        const pt = new THREE.Mesh(frostBudPetalGeo, frostRoseMat);
        pt.rotation.set(0.32, (p / 5) * Math.PI * 2, 0.2);
        roseG.add(pt);
      }
      balconyGroup.add(roseG);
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
      uMistOpacity: { value: 0.05 },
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

  // 6a. 沿左右两扇观景窗斜射入室的细腻微尘光点（体量缩小 65%，轻柔微晕绝不喧宾夺主）
  for (let i = 0; i < SCENIC_WINDOWS.length; i++) {
    const win = SCENIC_WINDOWS[i];
    const midY = win.baseY + win.height * 0.5;
    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((i === 1 ? 40 : 32) * densityScale),
      width: win.width * 0.96,
      height: 4.4,
      depth: 2.4,
      colors: i === 0
        ? [0xbae6fd, 0xe0f2fe, 0xfff3cf, 0x7dd3fc]
        : [0xffe9b0, 0xfff8e6, 0xbae6fd, 0x93c5fd],
      size: i === 1 ? 8 : 7,
      opacity: 0.34,
      speed: 0.22,
      seed: 401 + i * 43,
    });
    beamMotes.group.position.set(
      win.x + Math.sin(win.shaftAngleZ) * 1.25,
      midY - 0.85,
      BACK_WALL_Z + 2.05
    );
    beamMotes.group.rotation.set(0.46, 0, win.shaftAngleZ);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.34, kind: 'interior' });
  }

  // 6b. 窗外远景柔和微星光尘层（z = -8.4，严格在窗外）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(62 * densityScale),
    width: 24,
    height: 7.4,
    depth: 2.6,
    colors: [0xe0f2fe, 0x7dd3fc, 0xfff6d6, 0xc7d2fe],
    size: 10,
    opacity: 0.36,
    speed: 0.16,
    seed: 719,
  });
  extStarMotes.group.position.set(2.5, 4.15, -8.45);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.36, kind: 'exterior' });

  // 6c. 窗外柔和细雪微粒（z ∈ [-6.55, -9.2]，覆盖双窗外侧纵深）
  const snowCount = Math.round(115 * densityScale);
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
    size: 0.13,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const extSnowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(extSnowPoints);

  // 6d. 两扇观景窗洞克制柔光晕（严格低不透明度，绝不融化哥特四叶草窗肋！）
  const windowGlows = [];
  for (let i = 0; i < SCENIC_WINDOWS.length; i++) {
    const win = SCENIC_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: i === 0 ? 0xbae6fd : 0xffe4b8,
      transparent: true,
      opacity: 0.07,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(win.x, win.baseY + win.height * 0.52, BACK_WALL_Z - 0.14);
    sp.scale.set(win.width * 1.55, win.height * 1.15, 1);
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
        0.58 + sun * 0.22 + dusk * 0.20 + night * 0.14 + lightning * 0.45;
    }

    // 7b. 窗外清透冷雾薄层 Shader（保持低不透明度以清晰呈现 ownroom_far.webp 远景庭院）
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.55);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.78);
    extMistMat.uniforms.uTime.value = elapsed;
    extMistMat.uniforms.uMistColor.value.copy(tmpCol);
    extMistMat.uniforms.uMistOpacity.value =
      0.04 + (e.fogDensity || 0) * 0.12 + dusk * 0.03 + night * 0.04;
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

    // 7e. 室内外柔和微光尘群（室内光尘随窗帘开合丝滑明暗）
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          uOp.value = Math.min(0.55, item.baseOpacity * (0.68 + night * 0.36 + dusk * 0.20 + sun * 0.14));
        } else {
          uOp.value = Math.min(0.45, item.baseOpacity * (0.28 + openFrac * 0.72));
        }
      }
    }

    // 7f. 窗外轻雪与星芒粒子飘落
    tmpCol.copy(colSnowDawn);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.46);
    if (night > 0.01) tmpCol.lerp(colSnowNight, night * 0.55);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.62, 0.38 + night * 0.14 + dusk * 0.10 + lightning * 0.18);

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

    // 7g. 窗框折射柔晕克制呼吸（不融化四叶草窗肋）
    tmpCol.copy(colGlowDawn);
    if (dusk > 0.01) tmpCol.lerp(colGlowDusk, dusk * 0.74);
    if (night > 0.01) tmpCol.lerp(colGlowNight, night * 0.78);
    const glowBase = (0.06 + sun * 0.04 + dusk * 0.04 + night * 0.03 + lightning * 0.12) * (0.3 + openFrac * 0.7);
    for (let i = 0; i < windowGlows.length; i++) {
      const wg = windowGlows[i];
      const pulse = 0.91 + 0.09 * Math.sin(elapsed * 2.0 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.12, glowBase * pulse);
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
 *   连续石雕齿饰顶檐（InstancedMesh）、8 根壁柱精雕线脚与维斯特利亚银莲刺绣挂毯；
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
  function registerFabric(bannerHandle, phase, draftScale = 1.0, hemMesh = null, hemBaseZ = 0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale, hemMesh, hemBaseZ });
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
    { x: -10.76, width: 8.36, height: 7.18 },
    { x: 0.0, width: 11.4, height: 7.42 },
    { x: 10.76, width: 8.36, height: 7.18 },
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

  // 双联石柱接缝处收窄精致雪瓷线脚与拱肩徽饰（x = ±6.14，严格退让 1080p 屏幕边缘消除突兀方断块！）
  const coupledPierXs = [-6.14, 6.14];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.16, 4.65, 0.56));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(0.94, 0.22, 0.62));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(0.94, 0.20, 0.60));
  const seamGoldGeo = tracker.geo(new THREE.BoxGeometry(0.98, 0.055, 0.64));
  const spandrelShellShape = new THREE.Shape();
  spandrelShellShape.moveTo(0, -0.11);
  spandrelShellShape.bezierCurveTo(0.10, -0.09, 0.20, -0.04, 0.22, 0.04);
  spandrelShellShape.bezierCurveTo(0.22, 0.11, 0.14, 0.15, 0.09, 0.11);
  spandrelShellShape.bezierCurveTo(0.10, 0.19, 0.05, 0.24, 0.0, 0.26);
  spandrelShellShape.bezierCurveTo(-0.05, 0.24, -0.10, 0.19, -0.09, 0.11);
  spandrelShellShape.bezierCurveTo(-0.14, 0.15, -0.22, 0.11, -0.22, 0.04);
  spandrelShellShape.bezierCurveTo(-0.20, -0.04, -0.10, -0.09, 0, -0.11);
  spandrelShellShape.closePath();
  const spandrelCrestGeo = tracker.geo(new THREE.ExtrudeGeometry(spandrelShellShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  const spandrelPearlGeo = tracker.geo(new THREE.SphereGeometry(0.055, 12, 10));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marblePanel);
    shaft.position.set(px, 2.34, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.11, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.porcelainRelief);
    cap.position.set(px, 4.68, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 4.82, frontArchZ);
    // 拱肩实心雪瓷墙墩（衔接柱头 y=4.82 至拱肩檐口 y=7.04，宽 0.92m 零侵入拱洞，实心承托拱肩贝壳徽与背面银莲垂旗！）
    const spandrelWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 2.24, 0.48)), mats.porcelainRelief);
    spandrelWall.position.set(px, 5.93, frontArchZ);
    const crest = new THREE.Mesh(spandrelCrestGeo, mats.champagneGold);
    crest.position.set(px, 6.68, frontArchZ + 0.28);
    const pearl = new THREE.Mesh(spandrelPearlGeo, mats.silverTrim);
    pearl.scale.set(1, 1.15, 0.58);
    pearl.position.set(px, 6.70, frontArchZ + 0.33);
    fgGroup.add(shaft, base, cap, goldBand, spandrelWall, crest, pearl);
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

  // 前景皇家蓝金边天鹅绒垂坠床幔/窗帷（启杆配贴拱金属托架并前移贴靠拱柱背 z=4.12，顶部收口柱头之下零浮空零切拱弧！）
  const fgCurtainZ = frontArchZ - 0.33;
  const fgCurtainConfigs = [
    { x: -14.54, w: 0.80, side: -1, phase: 0.3 },
    { x: -6.70, w: 0.72, side: 1, phase: 1.1 },
    { x: -5.54, w: 0.72, side: -1, phase: 1.9 }, // hero 左侧主框景垂幔（紧贴双联拱柱背，启杆配托零悬空）
    { x: 5.54, w: 0.72, side: 1, phase: 2.7 },   // hero 右侧主框景垂幔（完整让出右飘窗主视线）
    { x: 6.70, w: 0.72, side: -1, phase: 3.5 },
    { x: 14.54, w: 0.80, side: 1, phase: 4.3 },
  ];

  const rodBracketArmGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.16, 8));
  rodBracketArmGeo.rotateX(Math.PI * 0.5);
  const rodBracketFlangeGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.040, 0.018, 12));
  rodBracketFlangeGeo.rotateX(Math.PI * 0.5);
  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.020, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.044, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.036, 0.18, 8));

  // 细腻波浪香槟金织带下摆（精准贴合垂幔 5 道波浪褶皱，彻底告别黄色塑料梳齿流苏！）
  function buildCurtainGoldBraidGeo(width, pleats = 5, foldDepth = 0.095) {
    const pts = [];
    const steps = 28;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const bx = (u - 0.5) * width;
      const bz = Math.sin(u * pleats * Math.PI * 2) * foldDepth
        + Math.sin(u * pleats * Math.PI * 4 + 0.6) * (foldDepth * 0.24);
      pts.push(new THREE.Vector3(bx, 0, bz));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return tracker.geo(new THREE.TubeGeometry(curve, 32, 0.015, 8, false));
  }

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtainH = 4.52;
    const curtainCenterY = 2.30;
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: curtainH,
      primaryColor: '#163ea3',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.095,
      tieBack: true,
      fringe: false,
      withRod: true,
      anchor: 'center',
    });
    // 底摆位于 2.30 - 2.26 = 0.04m，轻拂地面；顶杆位于 4.59m 严密落于柱头之下并配双托架锚入拱柱背
    curtain.position.set(cc.x, curtainCenterY, fgCurtainZ);
    const rodLocalY = curtainH * 0.5 + 0.03;
    const pierDir = cc.side;
    const innerArm = new THREE.Mesh(rodBracketArmGeo, mats.champagneGold);
    innerArm.position.set(pierDir * (cc.w * 0.36), rodLocalY, 0.08);
    const innerFlange = new THREE.Mesh(rodBracketFlangeGeo, mats.antiqueGold);
    innerFlange.position.set(pierDir * (cc.w * 0.36), rodLocalY, 0.14);
    const outerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-pierDir * (cc.w * 0.42), rodLocalY, 0.0),
      new THREE.Vector3(0, rodLocalY + 0.06, 0.06),
      new THREE.Vector3(pierDir * (cc.w * 0.22), rodLocalY + 0.09, 0.14),
    ]);
    const outerArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(outerCurve, 10, 0.013, 8, false)), mats.champagneGold);
    const outerFlange = new THREE.Mesh(rodBracketFlangeGeo, mats.antiqueGold);
    outerFlange.position.set(pierDir * (cc.w * 0.22), rodLocalY + 0.09, 0.14);
    curtain.add(innerArm, innerFlange, outerArm, outerFlange);
    fgGroup.add(curtain);

    // 底部细腻香槟金织带滚边（随垂幔底摆同步微动）
    const hemBraid = new THREE.Mesh(buildCurtainGoldBraidGeo(cc.w, 5, 0.095), mats.champagneGold);
    hemBraid.position.set(cc.x, 0.055, fgCurtainZ);
    fgGroup.add(hemBraid);
    registerFabric(curtain, cc.phase, 0.62, hemBraid, fgCurtainZ);

    // 鎏金束带绳环、珍珠扣饰与垂坠金流苏（精准对齐束腰高度 y = 1.76）
    const waistY = curtainCenterY - 0.12 * curtainH;
    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.12, 0.54, 1.0);
    tieRing.position.set(cc.x, waistY, fgCurtainZ + 0.03);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.silverTrim);
    tieBoss.position.set(cc.x - cc.side * 0.24, waistY, fgCurtainZ + 0.055);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.24, waistY - 0.18, fgCurtainZ + 0.055);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  }

  // 主跨与侧跨上角柔美皇家蓝丝绒斜挂垂幔（启杆配双托架贴紧拱背 z=4.15，绝不悬空！）
  [-10.76, 0.0, 10.76].forEach((bayX, bi) => {
    const dx = bayX === 0 ? 4.58 : 3.22;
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
        fringe: false,
        withRod: true,
        anchor: 'center',
      });
      for (const bx of [-0.58, 0.58]) {
        const sArm = new THREE.Mesh(rodBracketArmGeo, mats.champagneGold);
        sArm.position.set(bx, 0.36, 0.08);
        const sFlange = new THREE.Mesh(rodBracketFlangeGeo, mats.antiqueGold);
        sFlange.position.set(bx, 0.36, 0.14);
        swag.add(sArm, sFlange);
      }
      swag.position.set(bayX + side * dx, 6.28, frontArchZ - 0.30);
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
  //     双窗套底端严格抬齐乳白下横窗框顶面（左窗 y=1.58 顶齐 5.94；右飘窗 y=1.37 顶齐 6.04），彻底消除中梃与侧框下探窗台！
  const windowFrames = [
    { x: -3.8, y: 1.58, sillY: 1.48, w: 2.64, h: 4.36, spring: 0.632 },
    { x: 8.8, y: 1.37, sillY: 1.22, w: 3.24, h: 4.67, spring: 0.654 },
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

    // 雕花雪瓷窗台裙沿与香槟金细线脚（严格贴齐窗台前缘 <= BACK_Z + 0.305，距前移窗帘留足净空！）
    const sy = wf.sillY;
    const sillBead = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.54, 0.095, 0.22)),
      mats.marblePlinth
    );
    sillBead.position.set(wf.x, sy - 0.04, BACK_Z + 0.17);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.58, 0.028, 0.24)),
      mats.champagneGold
    );
    sillGold.position.set(wf.x, sy - 0.1, BACK_Z + 0.18);
    midFacadeGroup.add(sillBead, sillGold);
  }

  // 2b. 中央霜花镜上方留出清爽锦缎壁纸呼吸区（已彻底移除悬空断头白金拱！）

  // 2c-2e. 护墙板凹框、顶角齿饰与 8 根后墙壁柱已统一由 ownroom.js 单源精准构建（彻底清零双层错位穿模与 Z-fighting！）
  const pilasterXs = [-13.8, -9.8, -5.5, -2.05, 2.05, 6.85, 10.75, 13.8];

  // 2f. 维斯特利亚皇家蓝银莲动漫丝绸挂毯（H.createHeraldicBannerMesh + banner_vesteria_hallway，零穿模原位保持）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'ownroom_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 后墙最西/最东端对称窄旗（介于端墙 ±15.4 与壁柱 ±13.8 之间）
    { x: -14.6, y: 4.15, z: BACK_Z + 0.15, rotY: 0, textureKey: 'banner_vesteria_hallway', w: 0.80, h: 2.20, pleats: 3, fold: 0.055, phase: 0.4 },
    { x: 14.6, y: 4.15, z: BACK_Z + 0.15, rotY: 0, textureKey: 'banner_vesteria_hallway', w: 0.80, h: 2.20, pleats: 3, fold: 0.055, phase: 1.5 },
    // 西、东侧墙前翼大幅维斯特利亚银莲纹章挂毯（避开门侧壁灯 z ∈ [-1.45, +2.25] 与后翼油画）
    { x: -ROOM_HALF_W + 0.16, y: 3.85, z: 3.18, rotY: Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 1.32, h: 2.75, pleats: 4, fold: 0.072, phase: 2.2 },
    { x: ROOM_HALF_W - 0.16, y: 3.85, z: 3.18, rotY: -Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 1.32, h: 2.75, pleats: 4, fold: 0.072, phase: 3.1 },
    // 前景双联石柱高位银莲垂旗（rotY: Math.PI 令托架朝 +Z 深插拱肩实墙背，零悬空反指！）
    { x: -6.14, y: 5.72, z: frontArchZ - 0.31, rotY: Math.PI, textureKey: 'banner_vesteria_hallway', w: 0.64, h: 1.62, pleats: 3, fold: 0.046, phase: 0.9 },
    { x: 6.14, y: 5.72, z: frontArchZ - 0.31, rotY: Math.PI, textureKey: 'banner_vesteria_hallway', w: 0.64, h: 1.62, pleats: 3, fold: 0.046, phase: 2.5 },
  ];

  for (let i = 0; i < tapestrySpecs.length; i++) {
    const ts = tapestrySpecs[i];
    const tap = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: ts.textureKey,
          width: ts.w,
          height: ts.h,
          hemStyle: 'straight',
          pleats: ts.pleats,
          foldDepth: ts.fold,
          withRod: true,
          withFringe: false,
          withBrackets: true,
          goldColor: 0xe2c375,
          anchor: 'center',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: ts.w,
          height: ts.h,
          primaryColor: '#1658eb',
          accentColor: '#dbeeff',
          emblem: 'crystal',
          pleats: ts.pleats,
          foldDepth: ts.fold,
          swallowtail: false,
          tieBack: false,
          fringe: false,
          withRod: true,
          anchor: 'center',
        });
    tap.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) tap.rotation.y = ts.rotY;
    tapestryGroup.add(tap);
    registerFabric(tap, ts.phase, 0.48);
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

  // 3b. 中央织毯周边已升级为 ownroom.js 立体编织包边与细密丝线流苏（已清除全部塑料小黄钉点！）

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
      opacity: 0.08,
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

  // 4b. 四柱公主床（x: -7.4, z: -3.2，新比例 2.52×2.28m）整体床底深影 + 4 根床柱咬地影 + 床头圆几（-5.62, -3.52）
  addContactShadow(-7.4, -3.2, 2.80, 2.50, 0.44, { shape: 'rect', y: 0.031 });
  [[-8.56, -4.24, 0.032], [-6.24, -4.24, 0.032], [-8.56, -2.16, 0.029], [-6.24, -2.16, 0.029]].forEach(([bx, bz, by]) => {
    addContactShadow(bx, bz, 0.48, 0.48, 0.44, { shape: 'oval', y: by });
  });
  addContactShadow(-5.62, -3.52, 0.86, 0.86, 0.42, { shape: 'oval', y: 0.031 });

  // 4c. 中央霜花落地镜半圆阶台（0, -3.9）外缘接地影 + 霜纹仪式柱（-1.58, -3.38）+ 镜前小妆台（1.38, -3.42）+ 皇家蓝圆凳（2.35, -1.92）
  addContactShadow(0.0, -3.85, 5.45, 5.25, 0.38, { shape: 'oval', y: 0.028 });
  addContactShadow(-1.58, -3.38, 0.74, 0.74, 0.38, { shape: 'oval', y: 0.126 });
  addContactShadow(1.38, -3.42, 0.86, 0.86, 0.36, { shape: 'oval', y: 0.126 });
  addContactShadow(2.35, -1.92, 0.80, 0.80, 0.44, { shape: 'oval', y: 0.026 });

  // 4d. 雕花书桌（4.75, -3.2）+ 4 根桌腿 + 斜放丝绒书椅（4.57, -2.14）
  addContactShadow(4.75, -3.2, 3.12, 1.56, 0.42, { shape: 'rect', y: 0.03 });
  [[3.53, -3.66], [5.97, -3.66], [3.53, -2.74], [5.97, -2.74]].forEach(([lx, lz]) => {
    addContactShadow(lx, lz, 0.40, 0.40, 0.38, { shape: 'oval', y: 0.031 });
  });
  addContactShadow(4.57, -2.14, 0.98, 0.96, 0.42, { shape: 'oval', y: 0.029, rotY: 0.26 });

  // 4e. 右后飘窗软榻底座（8.8, -4.64，同步收窄避让壁柱后的新宽 3.39m）
  addContactShadow(8.8, -4.64, 3.68, 1.48, 0.42, { shape: 'rect', y: 0.031 });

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

  [-15.12, -6.14, 6.14, 15.12].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.48, 1.08, 0.42, { shape: 'rect', y: 0.009 });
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
        if (item.hemMesh) {
          const amp = 0.045 * (0.5 + draftEnv.windStrength * 1.45);
          item.hemMesh.position.z = item.hemBaseZ + Math.sin((elapsed + item.phase) * 1.9 - 3.1) * amp * 0.9;
        }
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
    const sheenOp = Math.min(0.18, 0.05 + sun * 0.055 + dusk * 0.06 + night * 0.04 + flash * 0.09);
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
  '纸页边缘记着几行细字：“厨房周四烤的杏仁酥最松软，要提醒厨娘多留两块；爱丽丝最近总想偷拿我的发带，得收在第二层。”',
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
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0.0, '#fcfdff');
    bg.addColorStop(0.45, '#f2f7fe');
    bg.addColorStop(1.0, '#e2eefb');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 512);

    // 瓶口与瓶底青花云雷回纹带 + 香槟金弦线
    g.fillStyle = '#1646be';
    g.fillRect(0, 18, 512, 16);
    g.fillRect(0, 96, 512, 9);
    g.fillRect(0, 444, 512, 16);
    g.fillStyle = '#e8c776';
    g.fillRect(0, 36, 512, 5);
    g.fillRect(0, 90, 512, 4);
    g.fillRect(0, 438, 512, 5);

    // 瓶肩与瓶足青花覆莲/仰莲瓣纹
    g.strokeStyle = '#1d4ed8';
    g.lineWidth = 2.6;
    for (let i = 0; i < 16; i++) {
      const lx = i * 32 + 16;
      g.fillStyle = i % 2 === 0 ? 'rgba(22,88,235,0.18)' : 'rgba(96,165,250,0.14)';
      g.beginPath();
      g.moveTo(lx - 14, 106);
      g.quadraticCurveTo(lx, 148, lx + 14, 106);
      g.closePath();
      g.fill();
      g.stroke();

      g.beginPath();
      g.moveTo(lx - 14, 436);
      g.quadraticCurveTo(lx, 388, lx + 14, 436);
      g.closePath();
      g.fill();
      g.stroke();
    }

    // 主腹青花缠枝雪莲与蔓草卷枝纹
    for (let i = 0; i < 4; i++) {
      const cx = 64 + i * 128;
      const cy = 274;
      // 缠枝连续 S 形主藤
      g.strokeStyle = '#1d4ed8';
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(cx - 64, cy + 16);
      g.bezierCurveTo(cx - 38, cy - 58, cx + 38, cy + 58, cx + 64, cy - 16);
      g.stroke();

      // 细枝小卷叶
      g.fillStyle = 'rgba(29,78,216,0.52)';
      for (const [ox, oy, rot] of [[-42, -22, -0.6], [42, 22, 2.5], [-34, 34, 0.7], [34, -34, -2.4]]) {
        g.save();
        g.translate(cx + ox, cy + oy);
        g.rotate(rot);
        g.beginPath();
        g.ellipse(0, 0, 6, 15, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }

      // 盛放多层青花雪莲主花冠
      for (let p = 0; p < 12; p++) {
        const a = (p / 12) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.78)' : 'rgba(96,165,250,0.58)';
        g.beginPath();
        g.ellipse(0, -30, 7.5, 19, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#1e3a8a';
        g.lineWidth = 1.2;
        g.stroke();
        g.restore();
      }
      g.fillStyle = '#f8fbff';
      g.strokeStyle = '#1658eb';
      g.lineWidth = 2.4;
      g.beginPath();
      g.arc(cx, cy, 11, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#e8c776';
      g.beginPath();
      g.arc(cx, cy, 4.5, 0, Math.PI * 2);
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 雪白淡金卡拉拉大理石拼花桌面贴图（前景茶几专用）
  function makeSnowGoldMarbleInlayTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 512, 256);
    bg.addColorStop(0.0, '#fcfdff');
    bg.addColorStop(0.48, '#f4f8fe');
    bg.addColorStop(1.0, '#eef4fb');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);

    // 柔和天然雪白大理石淡金与冰银云脉纹理
    const veins = [
      [[0, 62], [118, 92], [240, 48], [392, 118], [512, 84], 'rgba(222,192,118,0.28)', 3.2],
      [[0, 178], [148, 134], [296, 198], [430, 152], [512, 192], 'rgba(186,214,242,0.34)', 2.8],
      [[42, 0], [180, 106], [330, 140], [468, 256], [512, 236], 'rgba(232,199,118,0.22)', 2.0],
      [[0, 122], [186, 162], [358, 94], [512, 138], [512, 138], 'rgba(148,184,226,0.22)', 1.8],
    ];
    for (let i = 0; i < veins.length; i++) {
      const [p0, p1, p2, p3, p4, col, lw] = veins[i];
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.beginPath();
      g.moveTo(p0[0], p0[1]);
      g.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
      g.lineTo(p4[0], p4[1]);
      g.stroke();
    }

    // 淡香槟金椭圆镶嵌双细线框
    g.strokeStyle = '#dfbe6b';
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(256, 128, 230, 104, 0, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = 'rgba(22,88,235,0.28)';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(256, 128, 218, 94, 0, 0, Math.PI * 2);
    g.stroke();

    // 桌面中央八芒淡金雪晶拼花徽饰
    g.save();
    g.translate(256, 128);
    g.strokeStyle = 'rgba(224,188,96,0.68)';
    g.lineWidth = 2.4;
    g.beginPath();
    g.ellipse(0, 0, 74, 42, 0, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.save();
      g.rotate(a);
      g.fillStyle = i % 2 === 0 ? 'rgba(232,199,118,0.44)' : 'rgba(147,197,253,0.34)';
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(8, -14, 0, -34);
      g.quadraticCurveTo(-8, -14, 0, 0);
      g.fill();
      g.restore();
    }
    g.fillStyle = '#fdfeff';
    g.strokeStyle = '#dfbe6b';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, 8, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 三折梳妆镜面专属冰银斜向通透高光渐变贴图（告别无 envMap 死灰板！）
  function makeVanityMirrorGlassTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    // 冰银天蓝斜向通透底韵
    const base = g.createLinearGradient(0, 0, 256, 256);
    base.addColorStop(0.0, '#eef7ff');
    base.addColorStop(0.28, '#c5e2fa');
    base.addColorStop(0.62, '#96c5ef');
    base.addColorStop(1.0, '#6ba4df');
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);

    // 柔和室内穹顶窗光倒影层次
    const upperGlow = g.createRadialGradient(84, 72, 10, 96, 84, 152);
    upperGlow.addColorStop(0.0, 'rgba(255,255,255,0.62)');
    upperGlow.addColorStop(0.5, 'rgba(224,242,254,0.24)');
    upperGlow.addColorStop(1.0, 'rgba(224,242,254,0.0)');
    g.fillStyle = upperGlow;
    g.fillRect(0, 0, 256, 256);

    // 两道清晰斜向冰晶水银高光带
    g.save();
    g.translate(128, 128);
    g.rotate(-0.62);
    const band1 = g.createLinearGradient(0, -56, 0, 12);
    band1.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    band1.addColorStop(0.45, 'rgba(255,255,255,0.78)');
    band1.addColorStop(0.62, 'rgba(240,249,255,0.52)');
    band1.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g.fillStyle = band1;
    g.fillRect(-200, -56, 400, 68);

    const band2 = g.createLinearGradient(0, 22, 0, 56);
    band2.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    band2.addColorStop(0.5, 'rgba(240,249,255,0.48)');
    band2.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g.fillStyle = band2;
    g.fillRect(-200, 22, 400, 34);
    g.restore();

    // 镜边精细斜角冰银折光细线
    g.strokeStyle = 'rgba(255,255,255,0.56)';
    g.lineWidth = 6;
    g.strokeRect(8, 8, 240, 240);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 法式百褶丝绸落地灯罩暖象牙织纹贴图
  function makePleatedSilkShadeTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f3e5cb');
    bg.addColorStop(0.42, '#fff7e6');
    bg.addColorStop(0.75, '#f9ecd3');
    bg.addColorStop(1.0, '#ebd7b5');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);

    // 32 道精细丝绸百褶纵影与高光丝纹
    const pleats = 32;
    const step = 512 / pleats;
    for (let i = 0; i < pleats; i++) {
      const x0 = i * step;
      const pg = g.createLinearGradient(x0, 0, x0 + step, 0);
      pg.addColorStop(0.0, 'rgba(168,128,74,0.22)');
      pg.addColorStop(0.28, 'rgba(255,252,244,0.28)');
      pg.addColorStop(0.55, 'rgba(255,244,218,0.06)');
      pg.addColorStop(0.84, 'rgba(156,118,68,0.26)');
      pg.addColorStop(1.0, 'rgba(168,128,74,0.22)');
      g.fillStyle = pg;
      g.fillRect(x0, 0, step + 1, 256);
    }

    // 上下缘精致香槟金编织滚边带
    g.fillStyle = '#dcb967';
    g.fillRect(0, 0, 512, 14);
    g.fillRect(0, 238, 512, 18);
    g.fillStyle = '#f8e6b0';
    g.fillRect(0, 14, 512, 4);
    g.fillRect(0, 234, 512, 4);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const vanityMirrorTex = makeVanityMirrorGlassTex();
  const pleatedSilkShadeTex = makePleatedSilkShadeTex();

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
    cornflowerVelvet: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x5a82e8,
      roughness: 0.82,
      metalness: 0.04,
      sheen: 0.45,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0xdbeafe),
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
      color: 0xffffff,
      map: vanityMirrorTex,
      emissive: new THREE.Color(0xdbeafe),
      emissiveMap: vanityMirrorTex,
      emissiveIntensity: 0.42,
      roughness: 0.08,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })),
    snowGoldMarbleInlay: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeSnowGoldMarbleInlayTex(),
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 0.96,
      clearcoatRoughness: 0.08,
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
      emissiveIntensity: 0.10,
      roughness: 0.48,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })),
    iceRoseCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdff2fe,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.12,
      roughness: 0.44,
      side: THREE.DoubleSide,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8db6a8,
      roughness: 0.46,
      metalness: 0.12,
      side: THREE.DoubleSide,
    })),
    roseStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c8573,
      roughness: 0.65,
      metalness: 0.05,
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
  // 精工子组件 A：32 段青花缠枝雪莲花瓶 + 多层螺旋卷瓣 3D 冰白玫瑰与柔美弯弧叶片
  //    彻底淘汰爆米花多面体假花球与粗糙圆锥叶！
  // ===========================================================================
  const vaseProfile = [
    new THREE.Vector2(0.003, 0.0),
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
  const vaseGeo = tracker.geo(new THREE.LatheGeometry(vaseProfile, 32));

  // 雕塑弯弧杯状玫瑰花瓣网格（边缘微卷翻瓣，自然柔美）
  function makeCurvedRosePetalGeo() {
    const geo = new THREE.PlaneGeometry(0.052, 0.058, 6, 6);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      const v = (y + 0.029) / 0.058; // 0 bottom .. 1 top tip
      // 心形宽顶窄底轮廓
      const widthEnv = Math.sin(Math.pow(v, 0.72) * Math.PI * 0.88);
      x *= (0.28 + 0.92 * widthEnv);
      // 横向杯状内凹 + 瓣尖柔和外翻卷边
      const cupZ = -(x * x) * 14.0 + Math.sin(v * Math.PI) * 0.011;
      const tipCurl = v > 0.68 ? -Math.pow((v - 0.68) / 0.32, 2.0) * 0.013 : 0.0;
      pos.setXYZ(i, x, v * 0.058, cupZ + tipCurl);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const rosePetalGeo = makeCurvedRosePetalGeo();

  // 柔美下垂弧形玫瑰叶片（细长尖叶 + 自然中脉拱弧，绝非棱锥！）
  function makeCurvedRoseLeafGeo() {
    const geo = new THREE.PlaneGeometry(0.058, 0.16, 4, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      const v = (y + 0.08) / 0.16; // 0 stem .. 1 leaf tip
      const leafProfile = Math.sin(Math.pow(v, 0.65) * Math.PI);
      x *= leafProfile;
      const archZ = Math.sin(v * Math.PI) * 0.028 - Math.pow(v, 2.2) * 0.045;
      const vFold = Math.abs(x) * 0.25;
      pos.setXYZ(i, x, v * 0.16, archZ + vFold);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const curvedLeafGeo = makeCurvedRoseLeafGeo();
  const roseStemUnitGeo = tracker.geo(new THREE.CylinderGeometry(0.0055, 0.007, 1.0, 6));

  function buildSpiral3DIceRose(scale = 1.0) {
    const rg = new THREE.Group();
    // 1. 紧卷花心（3 瓣高立内旋花苞）
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const p = new THREE.Mesh(rosePetalGeo, mats.iceRoseCore);
      p.scale.set(0.52, 0.62, 0.62);
      p.position.set(Math.sin(a) * 0.008, 0.006, Math.cos(a) * 0.008);
      p.rotation.order = 'YXZ';
      p.rotation.y = a;
      p.rotation.x = 0.24;
      rg.add(p);
    }
    // 2. 中层螺旋卷瓣（5 瓣黄金角错位半开杯瓣）
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.42;
      const p = new THREE.Mesh(rosePetalGeo, mats.iceRosePetal);
      p.scale.set(0.84, 0.88, 0.84);
      p.position.set(Math.sin(a) * 0.017, 0.002, Math.cos(a) * 0.017);
      p.rotation.order = 'YXZ';
      p.rotation.y = a;
      p.rotation.x = 0.56;
      rg.add(p);
    }
    // 3. 外层舒展翻瓣（6 瓣雪白大花瓣轻盈外展）
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.18;
      const p = new THREE.Mesh(rosePetalGeo, mats.iceRosePetal);
      p.scale.set(1.12, 1.04, 1.0);
      p.position.set(Math.sin(a) * 0.026, -0.004, Math.cos(a) * 0.026);
      p.rotation.order = 'YXZ';
      p.rotation.y = a;
      p.rotation.x = 0.94;
      rg.add(p);
    }
    if (scale !== 1.0) rg.scale.setScalar(scale);
    return rg;
  }

  function createIceRosePorcelainVase({ scale = 1.0, seed = 11, shadowY = 0.004 } = {}) {
    const vg = new THREE.Group();

    const body = new THREE.Mesh(vaseGeo, mats.porcelainGlaze);
    body.castShadow = true;
    vg.add(body);

    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.0055, 10, 32)), mats.champagneGold);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.445;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.006, 10, 32)), mats.silverFiligree);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.014;
    vg.add(lipRing, footRing);

    if (shadowY !== null) {
      vg.add(H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.36, y: shadowY }));
    }

    // 精雕多层螺旋卷瓣 3D 冰白玫瑰花束 + 细柔花茎 + 舒展弯弧叶片
    const crown = new THREE.Group();
    crown.position.set(0, 0.435, 0);
    const roseSpecs = [
      [0.0, 0.22, 0.0, 1.24, 0.0, 0.0],
      [-0.105, 0.165, 0.072, 1.06, 0.24, 0.34],
      [0.112, 0.172, 0.062, 1.08, 0.22, -0.36],
      [-0.088, 0.145, -0.092, 1.0, -0.32, 0.30],
      [0.095, 0.152, -0.084, 0.98, -0.30, -0.32],
      [0.006, 0.115, 0.125, 0.94, 0.46, -0.04],
      [-0.015, 0.185, -0.112, 0.96, -0.38, 0.08],
    ];
    for (let i = 0; i < roseSpecs.length; i++) {
      const [rx, ry, rz, rs, tiltX, tiltZ] = roseSpecs[i];
      const stemLen = Math.hypot(rx, ry + 0.04, rz);
      const stem = new THREE.Mesh(roseStemUnitGeo, mats.roseStem);
      stem.position.set(rx * 0.5, (ry - 0.04) * 0.5, rz * 0.5);
      stem.scale.y = stemLen;
      stem.rotation.set(tiltX * 0.7, 0, tiltZ * 0.7);
      crown.add(stem);

      const rose = buildSpiral3DIceRose(rs);
      rose.position.set(rx, ry, rz);
      rose.rotation.set(tiltX, i * 1.15, tiltZ);
      crown.add(rose);
    }

    // 10 片双层错落柔美弧叶（环绕瓶口自然外垂衬托雪白玫瑰）
    for (let s = 0; s < 10; s++) {
      const ang = (s / 10) * Math.PI * 2 + (s % 2) * 0.18;
      const leaf = new THREE.Mesh(curvedLeafGeo, mats.silverLeaf);
      const rOut = s % 2 === 0 ? 0.072 : 0.055;
      const ly = s % 2 === 0 ? 0.045 : 0.095;
      leaf.position.set(Math.sin(ang) * rOut, ly, Math.cos(ang) * rOut);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = ang;
      leaf.rotation.x = s % 2 === 0 ? 1.12 : 0.76;
      leaf.scale.setScalar(s % 2 === 0 ? 1.12 : 0.92);
      crown.add(leaf);
    }
    vg.add(crown);

    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      crown.rotation.z = Math.sin(elapsed * 1.15 + seed) * 0.016;
      crown.rotation.x = Math.cos(elapsed * 0.92 + seed) * 0.012;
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

  const tW = 2.04;
  const tD = 0.84;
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

  const tableInlayShape = makeOvalPlanShape(tHalfW - 0.052, tD - 0.052);
  const tableInlay = new THREE.Mesh(
    buildExtrudedSlabGeo(tableInlayShape, 0.012, 0.004),
    mats.snowPorcelain
  );
  tableInlay.position.y = tH - 0.002;
  tableInlay.receiveShadow = true;

  // 桌面雪白淡金卡拉拉大理石拼花顶片（归一化 UV，椭圆金框与星晶纹精准贴合桌面！）
  const inlayPlateGeo = tracker.geo(new THREE.ShapeGeometry(tableInlayShape, 28));
  const ipPos = inlayPlateGeo.attributes.position;
  const ipUv = inlayPlateGeo.attributes.uv;
  const invW = 1.0 / ((tHalfW - 0.052) * 2.0);
  const invD = 1.0 / (tD - 0.052);
  for (let i = 0; i < ipPos.count; i++) {
    ipUv.setXY(i, ipPos.getX(i) * invW + 0.5, ipPos.getY(i) * invD + 0.5);
  }
  ipUv.needsUpdate = true;
  inlayPlateGeo.rotateX(-Math.PI * 0.5);
  const tableInlayPlate = new THREE.Mesh(inlayPlateGeo, mats.snowGoldMarbleInlay);
  tableInlayPlate.position.y = tH + 0.0022;
  tableInlayPlate.receiveShadow = true;
  teaSalonGroup.add(tableInlayPlate);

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
  const teaSabotGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.022, 0.055, 12));
  [[-0.62, -0.25], [0.62, -0.25], [-0.62, 0.25], [0.62, 0.25]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
    leg.position.set(lx, 0, lz);
    leg.scale.set(1, legScaleY, 1);
    leg.castShadow = true;
    const sabot = new THREE.Mesh(teaSabotGeo, mats.champagneGold);
    sabot.position.set(lx, 0.028, lz);
    const cBot = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cBot.position.set(lx, 0.060 * legScaleY, lz);
    const cTop = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cTop.position.set(lx, 0.64 * legScaleY, lz);
    teaSalonGroup.add(leg, sabot, cBot, cTop);
    const legAo = H.createContactShadowDecal(tracker, {
      w: 0.26,
      d: 0.26,
      opacity: 0.34,
      y: 0.030,
      shape: 'oval',
    });
    legAo.position.set(lx, 0.030, lz);
    teaSalonGroup.add(legAo);
  });

  // 茶几落地柔和环境遮蔽阴影（配合四脚独立接触 AO 清晰咬合地毯前缘 y = 0.029，无硬黑圈）
  teaSalonGroup.add(H.createContactShadowDecal(tracker, {
    w: tW + 0.34,
    d: tD + 0.34,
    opacity: 0.34,
    y: 0.029,
  }));

  // 1b. 桌面左侧：希尔维亚最爱的午后红茶与雪瓷银边三层点心架（按 0.95 真实比例饱满呈现！）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.95,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdbe6f5,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(-0.48, tSurfaceY, 0.02);
  teaSalonGroup.add(teaService);

  // 1c. 桌面中央：魔导笔记与带银铜书签的翻开手札（leaning: 0 消除直立怪书防擦碰茶碟）
  const teaBookstack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.52,
    seed: 14,
    withShadow: true,
  });
  teaBookstack.position.set(0.14, tSurfaceY, 0.08);
  teaSalonGroup.add(teaBookstack);

  // 1d. 桌面右侧：定制英雄级「悬浮冰晶魔导棱镜仪」（LatheGeometry + TubeGeometry + 双色黄铜 #C2A054 / 烤蓝精钢 #232D3F 刻度齿环 + 自转晶核）
  const prismGroup = new THREE.Group();
  prismGroup.position.set(0.68, tSurfaceY, -0.02);
  teaSalonGroup.add(prismGroup);

  // 古铜亮金 #D6B468 × 冷钴蓝钢 #4876BC 双金属高光材质（室内光下金属反射通透不发黑）
  const prismBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd6b468,
    roughness: 0.24,
    metalness: 0.78,
    envMapIntensity: 1.48,
    emissive: 0x3b2a0e,
    emissiveIntensity: 0.14,
  }));
  const prismBluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4876bc,
    roughness: 0.22,
    metalness: 0.74,
    envMapIntensity: 1.55,
    emissive: 0x163872,
    emissiveIntensity: 0.20,
  }));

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
    tracker.geo(new THREE.TorusGeometry(0.14, 0.0075, 8, 28)),
    prismBrassMat
  );
  prismBaseRing.rotation.x = Math.PI * 0.5;
  prismBaseRing.position.y = 0.018;
  // 底座内嵌烤蓝钢方位刻度圈 + 12 枚黄铜精密锯齿刻度钉
  const prismAzimuthRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.124, 0.0055, 8, 28)),
    prismBluedSteelMat
  );
  prismAzimuthRing.rotation.x = Math.PI * 0.5;
  prismAzimuthRing.position.y = 0.026;
  const prismWaistCollar = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.066, 0.005, 8, 22)),
    prismBluedSteelMat
  );
  prismWaistCollar.rotation.x = Math.PI * 0.5;
  prismWaistCollar.position.y = 0.094;
  const prismBowlRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.106, 0.0062, 8, 26)),
    prismBrassMat
  );
  prismBowlRing.rotation.x = Math.PI * 0.5;
  prismBowlRing.position.y = 0.124;
  const prismBowlSteelLip = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.097, 0.0042, 8, 24)),
    prismBluedSteelMat
  );
  prismBowlSteelLip.rotation.x = Math.PI * 0.5;
  prismBowlSteelLip.position.y = 0.128;
  prismGroup.add(prismPedestal, prismBaseRing, prismAzimuthRing, prismWaistCollar, prismBowlRing, prismBowlSteelLip);

  // 底座外圈 12 枚精切黄铜方位刻度齿（InstancedMesh，零额外 draw call 负担）
  const notchMat4 = new THREE.Matrix4();
  const notchQuat = new THREE.Quaternion();
  const notchPos = new THREE.Vector3();
  const notchScale = new THREE.Vector3(1, 1, 1);
  const notchAxisY = new THREE.Vector3(0, 1, 0);
  const notchAxisZ = new THREE.Vector3(0, 0, 1);
  const baseNotchGeo = tracker.geo(new THREE.BoxGeometry(0.012, 0.0065, 0.0055));
  const baseNotchInst = new THREE.InstancedMesh(baseNotchGeo, prismBrassMat, 12);
  for (let n = 0; n < 12; n++) {
    const a = (n / 12) * Math.PI * 2;
    const isMajor = (n % 3) === 0;
    notchPos.set(Math.cos(a) * 0.132, 0.029, Math.sin(a) * 0.132);
    notchQuat.setFromAxisAngle(notchAxisY, -a);
    notchScale.set(isMajor ? 1.35 : 0.88, isMajor ? 1.25 : 0.9, isMajor ? 1.2 : 0.85);
    notchMat4.compose(notchPos, notchQuat, notchScale);
    baseNotchInst.setMatrixAt(n, notchMat4);
  }
  baseNotchInst.instanceMatrix.needsUpdate = true;
  prismGroup.add(baseNotchInst);

  // 承托碗内水平旋转 16 齿黄铜擒纵齿轮 + 烤蓝精钢中轴小齿轮
  const prismBaseGearGroup = new THREE.Group();
  prismBaseGearGroup.position.set(0, 0.122, 0);
  const gearWeb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.070, 0.006, 20)), prismBrassMat);
  const gearSteelHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.030, 0.014, 14)), prismBluedSteelMat);
  gearSteelHub.position.y = 0.004;
  const gearPinionCap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.0038, 6, 20)), prismBluedSteelMat);
  gearPinionCap.rotation.x = Math.PI * 0.5;
  gearPinionCap.position.y = 0.004;
  const gearToothGeo = tracker.geo(new THREE.BoxGeometry(0.012, 0.0065, 0.0075));
  const gearTeethInst = new THREE.InstancedMesh(gearToothGeo, prismBrassMat, 16);
  for (let t = 0; t < 16; t++) {
    const a = (t / 16) * Math.PI * 2;
    notchPos.set(Math.cos(a) * 0.074, 0.0, Math.sin(a) * 0.074);
    notchQuat.setFromAxisAngle(notchAxisY, -a);
    notchScale.set(1, 1, 1);
    notchMat4.compose(notchPos, notchQuat, notchScale);
    gearTeethInst.setMatrixAt(t, notchMat4);
  }
  gearTeethInst.instanceMatrix.needsUpdate = true;
  prismBaseGearGroup.add(gearWeb, gearSteelHub, gearPinionCap, gearTeethInst);
  prismGroup.add(prismBaseGearGroup);

  prismGroup.add(H.createContactShadowDecal(tracker, { w: 0.34, d: 0.34, opacity: 0.36, y: 0.004 }));

  // 三爪雕花银丝托臂（TubeGeometry + 烤蓝钢底座套环 + 黄铜宝石爪托）
  const clawCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.016, 10));
  const clawColletGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.010, 0.014, 10));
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
    const baseSocket = new THREE.Mesh(clawCollarGeo, prismBluedSteelMat);
    baseSocket.position.set(ca * 0.096, 0.126, sa * 0.096);
    const tipCollet = new THREE.Mesh(clawColletGeo, prismBrassMat);
    tipCollet.position.set(ca * 0.138, 0.378, sa * 0.138);
    const tipGem = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.014, 0)),
      prismBrassMat
    );
    tipGem.position.set(ca * 0.135, 0.394, sa * 0.135);
    prismGroup.add(claw, baseSocket, tipCollet, tipGem);
  }

  // 悬浮旋转核心组（八面冰晶棱镜 + 双色黄铜/烤蓝钢刻度子午星环 + 柔蓝光晕）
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
  const prismCoreGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, -0.132),
    new THREE.Vector2(0.052, -0.048),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.052, 0.048),
    new THREE.Vector2(0.003, 0.132),
  ], 12));
  const prismCore = new THREE.Mesh(prismCoreGeo, prismCrystalMat);
  prismFloatPivot.add(prismCore);

  // 外子午环：拉丝黄铜主环 (#C2A054) + 内嵌烤蓝钢微棱圈 (#232D3F) + 24 枚精切分度刻齿 + 轴承耳套
  const gimbalOuter = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.148, 0.0068, 8, 32)),
    prismBrassMat
  );
  gimbalOuter.rotation.set(0.55, 0.25, 0.1);
  const gimbalOuterLiner = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.140, 0.0036, 8, 30)),
    prismBluedSteelMat
  );
  gimbalOuter.add(gimbalOuterLiner);

  const outerNotchGeo = tracker.geo(new THREE.BoxGeometry(0.011, 0.0042, 0.0062));
  const outerMajorTicks = new THREE.InstancedMesh(outerNotchGeo, prismBrassMat, 8);
  const outerMinorTicks = new THREE.InstancedMesh(outerNotchGeo, prismBluedSteelMat, 16);
  let omIdx = 0;
  let onIdx = 0;
  for (let t = 0; t < 24; t++) {
    const a = (t / 24) * Math.PI * 2;
    const isMajor = (t % 3) === 0;
    const rad = isMajor ? 0.155 : 0.1525;
    notchPos.set(Math.cos(a) * rad, Math.sin(a) * rad, 0);
    notchQuat.setFromAxisAngle(notchAxisZ, a);
    notchScale.set(isMajor ? 1.25 : 0.78, isMajor ? 1.15 : 0.85, isMajor ? 1.2 : 0.9);
    notchMat4.compose(notchPos, notchQuat, notchScale);
    if (isMajor) outerMajorTicks.setMatrixAt(omIdx++, notchMat4);
    else outerMinorTicks.setMatrixAt(onIdx++, notchMat4);
  }
  outerMajorTicks.instanceMatrix.needsUpdate = true;
  outerMinorTicks.instanceMatrix.needsUpdate = true;
  gimbalOuter.add(outerMajorTicks, outerMinorTicks);

  // 外环烤蓝精钢耳轴轴承套 + 4 枚黄铜四方位微星铆钉
  const trunnionGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.022, 10));
  for (const sgn of [-1, 1]) {
    const tr = new THREE.Mesh(trunnionGeo, prismBluedSteelMat);
    tr.rotation.z = Math.PI * 0.5;
    tr.position.set(sgn * 0.148, 0, 0);
    gimbalOuter.add(tr);
  }
  const starPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.0125, 0));
  for (let s = 0; s < 4; s++) {
    const sa = (s / 4) * Math.PI * 2;
    const pin = new THREE.Mesh(starPinGeo, prismBrassMat);
    pin.position.set(Math.cos(sa) * 0.150, Math.sin(sa) * 0.150, 0);
    gimbalOuter.add(pin);
  }

  // 内赤道环：烤蓝精钢主环 (#232D3F) + 外偏黄铜游标细轨 (#C2A054) + 16 枚黄铜精切分度刻齿 + 极轴铜针
  const gimbalInner = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.118, 0.0056, 8, 28)),
    prismBluedSteelMat
  );
  gimbalInner.rotation.set(-0.68, 0.4, 0.22);
  const gimbalInnerBrassRail = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.1235, 0.0028, 6, 28)),
    prismBrassMat
  );
  gimbalInner.add(gimbalInnerBrassRail);

  const innerNotchGeo = tracker.geo(new THREE.BoxGeometry(0.0095, 0.0038, 0.0052));
  const innerNotchInst = new THREE.InstancedMesh(innerNotchGeo, prismBrassMat, 16);
  for (let t = 0; t < 16; t++) {
    const a = (t / 16) * Math.PI * 2;
    const isCard = (t % 4) === 0;
    notchPos.set(Math.cos(a) * 0.126, Math.sin(a) * 0.126, 0);
    notchQuat.setFromAxisAngle(notchAxisZ, a);
    notchScale.set(isCard ? 1.25 : 0.82, isCard ? 1.15 : 0.85, 1.0);
    notchMat4.compose(notchPos, notchQuat, notchScale);
    innerNotchInst.setMatrixAt(t, notchMat4);
  }
  innerNotchInst.instanceMatrix.needsUpdate = true;
  gimbalInner.add(innerNotchInst);

  const polarPinGeo = tracker.geo(new THREE.CylinderGeometry(0.0032, 0.0048, 0.026, 8));
  for (const sgn of [-1, 1]) {
    const pPin = new THREE.Mesh(polarPinGeo, prismBrassMat);
    pPin.position.set(0, sgn * 0.108, 0);
    gimbalInner.add(pPin);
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
  //    回调 VANITY_SCALE = 1.0（台面高 0.76m、镜顶 1.37m < 窗台 1.50m、凳高 0.455m 彻底解开挡穿窗台与高脚吧凳！）
  //    前移至 (-3.75, 0, -3.96) 彻底脱离后窗丝绒帘 z=-4.58 净距 0.34m，精雕鎏金框与提环拉手！
  // ===========================================================================
  const VANITY_SCALE = 1.0;
  const vanityGroup = new THREE.Group();
  vanityGroup.name = 'ownroom_hero_trifold_vanity';
  vanityGroup.position.set(-3.75, 0, -3.96);
  vanityGroup.scale.setScalar(VANITY_SCALE);
  group.add(vanityGroup);

  const vW = 1.38;
  const vD = 0.56;
  const vH = 0.76;
  const vSurfY = vH + 0.002;

  // 2a. 弧形前缘雪瓷梳妆台面、倒角三屉鎏金饰框与垂环拉手、四根雪瓷车花镀金铜套腿
  const vShape = new THREE.Shape();
  const vhw = vW * 0.5;
  vShape.moveTo(-vhw, -vD * 0.5);
  vShape.lineTo(vhw, -vD * 0.5);
  vShape.lineTo(vhw, vD * 0.34);
  vShape.quadraticCurveTo(0, vD * 0.62, -vhw, vD * 0.34);
  vShape.closePath();

  const vTop = new THREE.Mesh(buildExtrudedSlabGeo(vShape, 0.042, 0.012), mats.ivoryWood);
  vTop.position.y = vH - 0.012;
  vTop.castShadow = true;
  vTop.receiveShadow = true;

  const vInlay = new THREE.Mesh(buildExtrudedSlabGeo(vShape, 0.01, 0.004), mats.snowPorcelain);
  vInlay.scale.set(0.94, 1, 0.9);
  vInlay.position.y = vH - 0.002;

  const vApron = new THREE.Mesh(
    buildExtrudedSlabGeo(vShape, 0.13, 0.007),
    mats.snowPorcelain
  );
  vApron.scale.set(0.92, 1.0, 0.88);
  vApron.position.set(0, vH - 0.056, -0.015);
  const vApronGoldEdge = new THREE.Mesh(
    buildExtrudedSlabGeo(vShape, 0.016, 0.004),
    mats.champagneGold
  );
  vApronGoldEdge.scale.set(0.93, 1.0, 0.89);
  vApronGoldEdge.position.set(0, vH - 0.184, -0.015);
  vanityGroup.add(vTop, vInlay, vApron, vApronGoldEdge);

  const vBailGeo = tracker.geo(new THREE.TorusGeometry(0.022, 0.0055, 6, 12, Math.PI));
  const vEscGeo = tracker.geo(new THREE.BoxGeometry(0.072, 0.028, 0.010));
  [-0.40, 0, 0.40].forEach((dx, idx) => {
    const zPush = idx === 1 ? 0.026 : 0.006;
    const drawerFace = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.34, 0.092, 0.020)),
      mats.ivoryWood
    );
    drawerFace.position.set(dx, vH - 0.12, vD * 0.5 - 0.05 + zPush);
    const dGoldRim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.36, 0.104, 0.012)),
      mats.champagneGold
    );
    dGoldRim.position.set(dx, vH - 0.12, vD * 0.5 - 0.056 + zPush);
    const esc = new THREE.Mesh(vEscGeo, mats.champagneGold);
    esc.position.set(dx, vH - 0.12, vD * 0.5 - 0.036 + zPush);
    const pull = new THREE.Mesh(vBailGeo, mats.champagneGold);
    pull.rotation.z = Math.PI;
    pull.rotation.x = 0.35;
    pull.position.set(dx, vH - 0.124, vD * 0.5 - 0.026 + zPush);
    vanityGroup.add(dGoldRim, drawerFace, esc, pull);
  });

  const vLegScale = (vH - 0.06) / 0.76;
  const vSabotGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.020, 0.06, 12));
  [[-0.56, -0.18], [0.56, -0.18], [-0.56, 0.18], [0.56, 0.18]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.snowPorcelain);
    leg.position.set(lx, 0, lz);
    leg.scale.set(0.92, vLegScale, 0.92);
    const sabot = new THREE.Mesh(vSabotGeo, mats.champagneGold);
    sabot.position.set(lx, 0.030, lz);
    const ring = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    ring.position.set(lx, 0.062 * vLegScale, lz);
    ring.scale.setScalar(0.92);
    const topRing = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    topRing.position.set(lx, 0.62 * vLegScale, lz);
    topRing.scale.setScalar(0.92);
    vanityGroup.add(leg, sabot, ring, topRing);
    const vLegAo = H.createContactShadowDecal(tracker, {
      w: 0.22,
      d: 0.22,
      opacity: 0.32,
      y: 0.032 / VANITY_SCALE,
      shape: 'oval',
    });
    vLegAo.position.set(lx, 0.032 / VANITY_SCALE, lz);
    vanityGroup.add(vLegAo);
  });

  // 梳妆台柔和落地阴影（配合四脚独立接触 AO 稳贴大理石边带之上世界 y = 0.031）
  vanityGroup.add(H.createContactShadowDecal(tracker, {
    w: vW + 0.30,
    d: vD + 0.30,
    opacity: 0.34,
    y: 0.031 / VANITY_SCALE,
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
    const glassGeo = tracker.geo(new THREE.ShapeGeometry(glassShape, 14));
    const gPos = glassGeo.attributes.position;
    const gUv = glassGeo.attributes.uv;
    const gSpanW = Math.max(0.01, (ihw + 0.005) * 2.0);
    const gSpanH = Math.max(0.01, (ih + 0.005) - (fw - 0.005));
    for (let i = 0; i < gPos.count; i++) {
      gUv.setXY(i, (gPos.getX(i) + ihw + 0.005) / gSpanW, (gPos.getY(i) - (fw - 0.005)) / gSpanH);
    }
    gUv.needsUpdate = true;
    const glassMesh = new THREE.Mesh(glassGeo, mats.mirrorGlass);
    glassMesh.position.z = 0.002;

    const backMesh = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(glassShape, 14)), mats.snowPorcelain);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -thick * 0.5 - 0.003;

    pg.add(frameMesh, glassMesh, backMesh);
    return pg;
  }

  const centerMirror = buildArchedMirrorPanel(0.46, 0.46, 0.022);
  centerMirror.position.set(0, 0.056, -0.055);
  // 精雕微型贝壳鸢尾镜冠（替代裸八面体）
  const vCrownShape = new THREE.Shape();
  vCrownShape.moveTo(0, -0.022);
  vCrownShape.bezierCurveTo(0.03, -0.018, 0.052, 0.005, 0.044, 0.025);
  vCrownShape.bezierCurveTo(0.028, 0.038, 0.014, 0.052, 0, 0.058);
  vCrownShape.bezierCurveTo(-0.014, 0.052, -0.028, 0.038, -0.044, 0.025);
  vCrownShape.bezierCurveTo(-0.052, 0.005, -0.03, -0.018, 0, -0.022);
  vCrownShape.closePath();
  const mirrorCrown = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(vCrownShape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 2 })),
    mats.champagneGold
  );
  mirrorCrown.position.set(0, 0.525, -0.055);
  triMirrorGroup.add(centerMirror, mirrorCrown);

  // 左右两扇可折合铰链翼镜（向内轻折 28°）
  [-1, 1].forEach((side) => {
    const hingePivot = new THREE.Group();
    hingePivot.position.set(side * 0.232, 0.056, -0.055);
    hingePivot.rotation.y = -side * 0.48;
    const wing = buildArchedMirrorPanel(0.24, 0.40, 0.018);
    wing.position.x = side * 0.122;
    const hingePin = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 8)),
      mats.silverFiligree
    );
    hingePin.position.set(0, 0.18, 0.006);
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

  // 2d. 梳妆台前皇家蓝丝绒圆软凳（随 1.38× 梳妆台同步放大对齐人体工学坐高，世界坐标 (-3.65, 0, -2.99)）
  const ottomanGroup = new THREE.Group();
  ottomanGroup.position.set(0, 0, 0.79);
  vanityGroup.add(ottomanGroup);

  const seatCushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.29, 0.13, 32)), mats.royalVelvet);
  seatCushion.position.y = 0.4;
  const seatTopDome = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.28, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.45)), mats.royalVelvet);
  seatTopDome.scale.set(1, 0.24, 1);
  seatTopDome.position.y = 0.455;
  const seatGoldPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.285, 0.01, 8, 32)), mats.champagneGold);
  seatGoldPiping.rotation.x = Math.PI * 0.5;
  seatGoldPiping.position.y = 0.46;
  const seatApron = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.27, 0.26, 0.055, 32)), mats.snowPorcelain);
  seatApron.position.y = 0.31;
  ottomanGroup.add(seatCushion, seatTopDome, seatGoldPiping, seatApron);

  for (let l = 0; l < 4; l++) {
    const a = (l / 4) * Math.PI * 2 + Math.PI * 0.25;
    const leg = new THREE.Mesh(turnedLegGeo, mats.champagneGold);
    leg.position.set(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2);
    leg.scale.set(0.75, 0.41, 0.75);
    ottomanGroup.add(leg);
  }
  ottomanGroup.add(H.createContactShadowDecal(tracker, { w: 0.74, d: 0.74, opacity: 0.42, y: 0.025 / VANITY_SCALE }));

  // ===========================================================================
  // 3. R5 & R6 左前景悠闲阅读角：雪瓷雕花低矮阅读圆几(高 0.50m) + 路易十六丝绒贵妃脚凳与饱满褶皱方抱枕 + 修长六角雪瓷花几
  //    彻底删掉硬白纸片 drapedThrow、Z-fighting 飞碟抱枕、24cm 蚂蚁矮几与地毯纸屑杂物！
  // ===========================================================================
  const cozyNookGroup = new THREE.Group();
  cozyNookGroup.name = 'ownroom_cozy_memo_nook';
  cozyNookGroup.position.set(-3.05, 0, 2.70);
  group.add(cozyNookGroup);

  // 饱满褶皱丝绒方抱枕网格（四边真正收薄成柔顺车缝刃 + 中央圆润鼓胀 + 四角自然软耳尖，告别硬块/公文包！）
  function makeTailoredSquarePillowGeo(w = 0.48, d = 0.46, h = 0.17) {
    const geo = new THREE.BoxGeometry(1, 1, 1, 20, 8, 20);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const ux = pos.getX(i) * 2.0; // -1..1
      const uy = pos.getY(i) * 2.0;
      const uz = pos.getZ(i) * 2.0;
      const ax = Math.abs(ux);
      const az = Math.abs(uz);
      const edgeMax = Math.max(ax, az);
      const cornerFactor = Math.pow(ax * az, 1.8);
      // 四边中段微收、四角自然舒展成柔软抱枕软耳尖
      const edgeInward = 0.032 * Math.pow(edgeMax, 2.0) * (1.0 - Math.pow(ax * az, 0.7));
      const sx = ux * (1.0 + 0.068 * cornerFactor - edgeInward);
      const sz = uz * (1.0 + 0.068 * cornerFactor - edgeInward);
      // 腹面饱满鼓起、四边收捏至 0.075 柔顺车缝刃，叠加衰减至缝线的自然放射织褶与中央轻扣微凹
      const r2 = Math.min(1.0, (ux * ux + uz * uz) * 0.5);
      const dome = Math.pow(Math.max(0.0, 1.0 - Math.pow(edgeMax, 2.0)), 0.58);
      const pinchEdge = 0.075 + 0.925 * dome;
      const dimple = 1.0 - 0.16 * Math.exp(-r2 * 7.0);
      const crease = Math.sin(Math.atan2(uz, ux) * 4.0 + r2 * 4.2) * 0.024 * Math.sqrt(r2) * dome;
      const sy = uy * pinchEdge * dimple + crease * uy;
      pos.setXYZ(i, sx * w * 0.5, sy * h * 0.5, sz * d * 0.5);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 严格贴合收薄车缝刃的方形金边滚条（复用抱枕边界公式，四角同步舒展软耳尖，零脱节/零 Z-fighting！）
  function makeSquarePillowPipingGeo(w = 0.48, d = 0.46, expand = 0.005) {
    const hw = w * 0.5 + expand;
    const hd = d * 0.5 + expand;
    const pts = [];
    const perEdge = 16;
    for (let e = 0; e < 4; e++) {
      for (let k = 0; k < perEdge; k++) {
        const t = -1.0 + (2.0 * k) / perEdge;
        let ux = 0;
        let uz = 0;
        if (e === 0) { ux = t; uz = -1.0; }
        else if (e === 1) { ux = 1.0; uz = t; }
        else if (e === 2) { ux = -t; uz = 1.0; }
        else { ux = -1.0; uz = -t; }
        const ax = Math.abs(ux);
        const az = Math.abs(uz);
        const cornerFactor = Math.pow(ax * az, 1.8);
        const edgeInward = 0.032 * (1.0 - Math.pow(ax * az, 0.7));
        const sx = ux * (1.0 + 0.068 * cornerFactor - edgeInward);
        const sz = uz * (1.0 + 0.068 * cornerFactor - edgeInward);
        pts.push(new THREE.Vector3(sx * hw, 0, sz * hd));
      }
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    return tracker.geo(new THREE.TubeGeometry(curve, 64, 0.0075, 8, true));
  }

  // 3a. 左侧：路易十六雕花雪瓷丝绒贵妃脚凳（裙边/金环/软垫三层严格错开零啃食）+ 沉稳落坐方抱枕
  const footstoolGroup = new THREE.Group();
  footstoolGroup.position.set(-0.52, 0, 0.06);
  footstoolGroup.rotation.y = 0.16;
  cozyNookGroup.add(footstoolGroup);

  const fsW = 0.64;
  const fsD = 0.48;
  const fsH = 0.34;
  const fsCushionTopY = 0.365;
  const fsShape = makeOvalPlanShape(fsW * 0.5, fsD);
  // buildExtrudedSlabGeo 局部 Y 范围为 [-(thickness + bevel), +bevel]，外径为 base + bevel：
  // 1) fsApron 严格落于 y ∈ [0.180, 0.255]，外半宽 0.328 / 外半深 0.248
  const fsApron = new THREE.Mesh(buildExtrudedSlabGeo(fsShape, 0.059, 0.008), mats.snowPorcelain);
  fsApron.position.y = 0.247;
  // 2) fsGoldBand 窄环贴合接缝 y ∈ [0.252, 0.268]，外半宽 0.340 / 外半深 0.260（比 fsApron 大 +0.012m！）
  const fsGoldBand = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(fsW * 0.5 + 0.017, fsD + 0.034), 0.010, 0.003),
    mats.champagneGold
  );
  fsGoldBand.position.y = 0.265;
  // 3) fsCushion 坐垫从 y = 0.262 起饱满鼓起至 y = 0.365（严格高于 fsApron 顶 0.255 绝不向下穿入！）
  const fsCushion = new THREE.Mesh(
    buildExtrudedSlabGeo(makeOvalPlanShape(fsW * 0.5 - 0.020, fsD - 0.040), 0.051, 0.026),
    mats.royalVelvet
  );
  fsCushion.position.y = fsCushionTopY - 0.026;
  fsCushion.castShadow = true;
  fsCushion.receiveShadow = true;
  footstoolGroup.add(fsApron, fsGoldBand, fsCushion);

  // 脚凳四根雪瓷鎏金车花短脚
  const fsLegScale = (fsH - 0.10) / 0.76;
  [[-0.22, -0.15], [0.22, -0.15], [-0.22, 0.15], [0.22, 0.15]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(turnedLegGeo, mats.snowPorcelain);
    leg.position.set(lx, 0, lz);
    leg.scale.set(0.86, fsLegScale, 0.86);
    const col = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    col.position.set(lx, 0.055 * fsLegScale, lz);
    col.scale.setScalar(0.86);
    footstoolGroup.add(leg, col);
  });

  // 饱满褶皱丝绒方抱枕沉稳落坐于坐垫顶面 y = 0.365（微压陷进软垫 ~1cm，彻底零悬空！）
  const nookPillowGroup = new THREE.Group();
  nookPillowGroup.position.set(-0.02, fsCushionTopY + 0.069, -0.01);
  nookPillowGroup.rotation.set(0.04, 0.22, -0.02);
  const nookPillowMesh = new THREE.Mesh(makeTailoredSquarePillowGeo(0.44, 0.42, 0.165), mats.cornflowerVelvet);
  nookPillowMesh.castShadow = true;
  const nookPillowPipe = new THREE.Mesh(makeSquarePillowPipingGeo(0.44, 0.42, 0.005), mats.champagneGold);
  const nookPillowBtn = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.019, 10, 8)), mats.champagneGold);
  nookPillowBtn.scale.set(1, 0.62, 1);
  nookPillowBtn.position.y = 0.068;
  nookPillowGroup.add(nookPillowMesh, nookPillowPipe, nookPillowBtn);
  footstoolGroup.add(nookPillowGroup);
  footstoolGroup.add(H.createContactShadowDecal(tracker, { w: 0.84, d: 0.68, opacity: 0.42, y: 0.026 }));

  // 3b. 右侧：雪瓷雕花低矮阅读圆几（高 0.50m、半径 0.40m，与右前景茶几体量遥相呼应，手札优雅置于桌面！）
  const readingTableGroup = new THREE.Group();
  readingTableGroup.position.set(0.48, 0, 0.02);
  readingTableGroup.rotation.y = 0.10;
  cozyNookGroup.add(readingTableGroup);

  const rtR = 0.43;
  const rtH = 0.56;
  const rtTopSlab = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(rtR, rtR * 0.98, 0.036, 36)),
    mats.snowPorcelain
  );
  rtTopSlab.position.y = rtH - 0.018;
  rtTopSlab.castShadow = true;
  rtTopSlab.receiveShadow = true;

  const rtGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rtR + 0.004, 0.011, 10, 36)), mats.champagneGold);
  rtGoldRim.rotation.x = Math.PI * 0.5;
  rtGoldRim.position.y = rtH - 0.012;

  const rtInlayGeo = tracker.geo(new THREE.CircleGeometry(rtR - 0.036, 36));
  rtInlayGeo.rotateX(-Math.PI * 0.5);
  const rtInlayPlate = new THREE.Mesh(rtInlayGeo, mats.snowGoldMarbleInlay);
  rtInlayPlate.position.y = rtH + 0.002;
  rtInlayPlate.receiveShadow = true;

  const rtApron = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(rtR - 0.048, rtR - 0.056, 0.068, 32)),
    mats.ivoryWood
  );
  rtApron.position.y = rtH - 0.068;

  // 下层雕花雪瓷圆搁板
  const rtShelf = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(rtR * 0.68, rtR * 0.66, 0.024, 32)),
    mats.snowPorcelain
  );
  rtShelf.position.y = 0.155;
  const rtShelfRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rtR * 0.68, 0.008, 8, 32)), mats.champagneGold);
  rtShelfRim.rotation.x = Math.PI * 0.5;
  rtShelfRim.position.y = 0.165;
  readingTableGroup.add(rtTopSlab, rtGoldRim, rtInlayPlate, rtApron, rtShelf, rtShelfRim);

  // 四根雪瓷鎏金路易十六车花圆桌腿
  const rtLegScaleY = (rtH - 0.052) / 0.76;
  for (let l = 0; l < 4; l++) {
    const a = (l / 4) * Math.PI * 2 + Math.PI * 0.25;
    const lx = Math.cos(a) * 0.27;
    const lz = Math.sin(a) * 0.27;
    const leg = new THREE.Mesh(turnedLegGeo, mats.snowPorcelain);
    leg.position.set(lx, 0, lz);
    leg.scale.set(0.86, rtLegScaleY, 0.86);
    leg.castShadow = true;
    const cBot = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cBot.position.set(lx, 0.055 * rtLegScaleY, lz);
    cBot.scale.setScalar(0.86);
    const cTop = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    cTop.position.set(lx, 0.62 * rtLegScaleY, lz);
    cTop.scale.setScalar(0.86);
    readingTableGroup.add(leg, cBot, cTop);
  }
  readingTableGroup.add(H.createContactShadowDecal(tracker, { w: 0.94, d: 0.94, opacity: 0.42, y: 0.026 }));

  const memoBookstack = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 0,
    scale: 0.60,
    seed: 29,
    withShadow: true,
  });
  memoBookstack.position.set(-0.04, rtH + 0.004, 0.02);
  readingTableGroup.add(memoBookstack);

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
  memoGlow.position.set(0.02, rtH + 0.28, 0.04);
  memoGlow.scale.set(1.15, 0.95, 1);
  readingTableGroup.add(memoGlow);

  // 3c. 修长雕花六角雪瓷花几（高 0.52m、纤细收腰）+ 青花缠枝雪莲 3D 冰白玫瑰花瓶（告别矮胖白瓷花墩！）
  const hexStandProfile = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.212, 0.0),
    new THREE.Vector2(0.212, 0.032),
    new THREE.Vector2(0.186, 0.062),
    new THREE.Vector2(0.152, 0.095),
    new THREE.Vector2(0.132, 0.145),
    new THREE.Vector2(0.122, 0.285),
    new THREE.Vector2(0.136, 0.415),
    new THREE.Vector2(0.168, 0.468),
    new THREE.Vector2(0.194, 0.494),
    new THREE.Vector2(0.190, 0.520),
    new THREE.Vector2(0.004, 0.520),
  ];
  const hexStandGeo = tracker.geo(new THREE.LatheGeometry(hexStandProfile, 6));
  const hexTopRimGeo = tracker.geo(new THREE.TorusGeometry(0.186, 0.008, 8, 6));
  hexTopRimGeo.rotateX(Math.PI * 0.5);
  const hexBaseRimGeo = tracker.geo(new THREE.TorusGeometry(0.202, 0.008, 8, 6));
  hexBaseRimGeo.rotateX(Math.PI * 0.5);
  const hexRibGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.007, 0.34, 6));
  const hexPanelGeo = tracker.geo(new THREE.BoxGeometry(0.072, 0.26, 0.008));

  function addTallFloorUrn(x, z, { scale = 1.05, seed = 55, shadowY = 0.028 } = {}) {
    const ug = new THREE.Group();
    ug.position.set(x, 0, z);
    const stand = new THREE.Mesh(hexStandGeo, mats.snowPorcelain);
    stand.castShadow = true;
    stand.receiveShadow = true;
    const topRim = new THREE.Mesh(hexTopRimGeo, mats.champagneGold);
    topRim.position.y = 0.506;
    const baseRim = new THREE.Mesh(hexBaseRimGeo, mats.champagneGold);
    baseRim.position.y = 0.036;
    ug.add(stand, topRim, baseRim);

    // 六面雕花金肋与皇家蓝冰晶镶板细纹
    for (let k = 0; k < 6; k++) {
      const ca = (k / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(hexRibGeo, mats.champagneGold);
      rib.position.set(Math.cos(ca) * 0.130, 0.28, Math.sin(ca) * 0.130);
      ug.add(rib);

      const fa = ca + Math.PI / 6;
      const panel = new THREE.Mesh(hexPanelGeo, mats.iceSilk);
      panel.position.set(Math.cos(fa) * 0.114, 0.28, Math.sin(fa) * 0.114);
      panel.rotation.y = -fa + Math.PI * 0.5;
      ug.add(panel);
    }

    ug.add(H.createContactShadowDecal(tracker, { w: 0.56, d: 0.56, opacity: 0.40, y: shadowY }));

    const vase = createIceRosePorcelainVase({ scale, seed, shadowY: null });
    vase.position.y = 0.520;
    ug.add(vase);
    group.add(ug);
    return ug;
  }

  addTallFloorUrn(-4.58, 2.86, { scale: 1.05, seed: 51, shadowY: 0.026 });
  if (replacedWestCornerVase) {
    addTallFloorUrn(-13.3, -4.15, { scale: 1.32, seed: 63, shadowY: 0.031 });
  }
  addTallFloorUrn(13.45, -4.15, { scale: 1.30, seed: 74, shadowY: 0.031 });

  // 同步对齐 ownroom.js 移位后的中央镜台旁小圆桌 (+1.38, 0.87, -3.42)：微雕珍珠香粉盒
  const daisAccent = new THREE.Group();
  daisAccent.position.set(1.38, 0.87, -3.42);
  const powderBox = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.072, 0.048, 24)), mats.snowPorcelain);
  powderBox.position.set(0.06, 0.024, 0.18);
  const powderLid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.069, 0.006, 8, 24)), mats.champagneGold);
  powderLid.rotation.x = Math.PI * 0.5;
  powderLid.position.set(0.06, 0.046, 0.18);
  daisAccent.add(powderBox, powderLid);
  group.add(daisAccent);

  // ===========================================================================
  // 4. R5 定制法式室内雪瓷鎏金细杆百褶丝绸落地台灯（总高 1.85m，彻底淘汰户外大铁艺路灯！零新增 PointLight！）
  // ===========================================================================
  const floorLampBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.205, 0.0),
    new THREE.Vector2(0.202, 0.028),
    new THREE.Vector2(0.172, 0.056),
    new THREE.Vector2(0.118, 0.095),
    new THREE.Vector2(0.068, 0.155),
    new THREE.Vector2(0.082, 0.205),
    new THREE.Vector2(0.038, 0.245),
    new THREE.Vector2(0.022, 0.265),
  ], 24));
  const floorLampKnopGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.042, 0.035),
    new THREE.Vector2(0.048, 0.075),
    new THREE.Vector2(0.032, 0.115),
    new THREE.Vector2(0.018, 0.140),
  ], 18));
  const floorLampPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.018, 1.24, 14));
  const floorLampFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.028, 0.018),
    new THREE.Vector2(0.024, 0.052),
    new THREE.Vector2(0.012, 0.088),
    new THREE.Vector2(0.003, 0.105),
  ], 14));

  // 28 道立体百褶暖象牙丝绸伞罩网格（高 0.36m，顶径 0.165m，底径 0.295m）
  function makePleatedFloorShadeGeo() {
    const geo = new THREE.CylinderGeometry(0.165, 0.295, 0.36, 56, 4, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const r = Math.hypot(px, pz);
      if (r > 0.001) {
        const ang = Math.atan2(pz, px);
        const pleat = Math.sin(ang * 28.0) * 0.0085;
        const nr = r + pleat;
        pos.setXYZ(i, (px / r) * nr, py, (pz / r) * nr);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }
  const pleatedFloorShadeGeo = makePleatedFloorShadeGeo();
  const floorLampShadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff6e6,
    map: pleatedSilkShadeTex,
    emissive: new THREE.Color(0xffca7a),
    emissiveMap: pleatedSilkShadeTex,
    emissiveIntensity: 0.54,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const floorLampBulbMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff3cf }));
  const floorLampTopRingGeo = tracker.geo(new THREE.TorusGeometry(0.168, 0.008, 8, 36));
  floorLampTopRingGeo.rotateX(Math.PI * 0.5);
  const floorLampBotRingGeo = tracker.geo(new THREE.TorusGeometry(0.298, 0.009, 8, 40));
  floorLampBotRingGeo.rotateX(Math.PI * 0.5);
  const floorLampBeadGeo = tracker.geo(new THREE.SphereGeometry(0.0085, 6, 6));
  const floorLampBaseRingGeo = tracker.geo(new THREE.TorusGeometry(0.198, 0.0085, 8, 28));
  floorLampBaseRingGeo.rotateX(Math.PI * 0.5);

  const floorLampHalos = [];
  const floorLampSpecs = [
    { x: -9.95, z: 2.72, phase: 0.4 },
    { x: 9.95, z: 2.72, phase: 2.1 },
  ];

  for (let i = 0; i < floorLampSpecs.length; i++) {
    const ls = floorLampSpecs[i];
    const lamp = new THREE.Group();
    lamp.name = `ownroom_french_silk_floor_lamp_${i}`;
    lamp.position.set(ls.x, 0, ls.z);

    const base = new THREE.Mesh(floorLampBaseGeo, mats.snowPorcelain);
    base.castShadow = true;
    base.receiveShadow = true;
    const baseRing = new THREE.Mesh(floorLampBaseRingGeo, mats.champagneGold);
    baseRing.position.y = 0.028;
    const pole = new THREE.Mesh(floorLampPoleGeo, mats.champagneGold);
    pole.position.y = 0.88;
    pole.castShadow = true;
    const midKnop = new THREE.Mesh(floorLampKnopGeo, mats.snowPorcelain);
    midKnop.position.y = 0.88;
    const neckCollar = new THREE.Mesh(collarRingGeo, mats.champagneGold);
    neckCollar.position.y = 1.44;
    neckCollar.scale.setScalar(0.75);

    const shade = new THREE.Mesh(pleatedFloorShadeGeo, floorLampShadeMat);
    shade.position.y = 1.56;
    const topRing = new THREE.Mesh(floorLampTopRingGeo, mats.champagneGold);
    topRing.position.y = 1.74;
    const botRing = new THREE.Mesh(floorLampBotRingGeo, mats.champagneGold);
    botRing.position.y = 1.38;
    const finial = new THREE.Mesh(floorLampFinialGeo, mats.champagneGold);
    finial.position.y = 1.745; // 总高 1.85m

    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 10, 8)), floorLampBulbMat);
    bulb.position.y = 1.53;

    // 伞罩下沿 24 枚纤细香槟金珠微流苏（优雅轻盈，零塑料齿）
    for (let b = 0; b < 24; b++) {
      const ba = (b / 24) * Math.PI * 2;
      const bead = new THREE.Mesh(floorLampBeadGeo, mats.champagneGold);
      bead.scale.set(0.72, 2.2, 0.72);
      bead.position.set(Math.cos(ba) * 0.295, 1.355, Math.sin(ba) * 0.295);
      lamp.add(bead);
    }

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffd796,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.55;
    halo.scale.set(1.22, 1.05, 1);
    floorLampHalos.push({ mat: haloMat, phase: ls.phase });

    lamp.add(base, baseRing, pole, midKnop, neckCollar, shade, topRing, botRing, finial, bulb, halo);
    lamp.add(H.createContactShadowDecal(tracker, { w: 0.58, d: 0.58, opacity: 0.40, y: 0.012 }));
    group.add(lamp);
  }

  // ===========================================================================
  // 5. 室内墙壁巴洛克油画已统一由 ownroom.js 单源挂载高清油画；
  // 6. 地毯边缘保持皇家蓝织毯洁净刺绣花边（已彻底清除全部散落垃圾纸片与污点花瓣！）
  // ===========================================================================

  // 梳妆台与前景魔导茶几上方细腻微型漂浮光尘（体量缩小 70%，轻盈圆形微晕）
  const propDustMotes = [];
  const moteDensity = isSoftware ? 0.65 : 1.0;
  [
    { x: -3.65, y: 1.85, z: -3.45, w: 1.8, h: 2.0, d: 1.4, count: Math.round(22 * moteDensity), seed: 211 },
    { x: 2.35, y: 1.58, z: 2.18, w: 1.9, h: 1.8, d: 1.2, count: Math.round(24 * moteDensity), seed: 223 },
  ].forEach((ms) => {
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xbae6fd, 0xe0f2fe, 0xfff3cc, 0x7dd3fc],
      size: 6,
      opacity: 0.28,
      speed: 0.20,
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
        api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 3.6, x: -2.61, y: 0.72, z: 2.72 });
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
    // 地毯区地环抬高至世界 y = 0.028 避开茶几腿，永久隐藏悬浮灰白八面体，远离时完全透明
    const markerZ = d.z - 0.10;
    mk.group.position.set(d.x, 0, markerZ);
    let ringMesh = null;
    let ringMat = null;
    let gemMesh = null;
    mk.group.traverse((ch) => {
      if (!ch || !ch.isMesh) return;
      if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
        ch.visible = false;
        gemMesh = ch;
      } else if (ch.material && ch.material.isShaderMaterial && ch.material.uniforms && ch.material.uniforms.uOpacity) {
        ch.position.y = 0.028;
        ch.material.uniforms.uOpacity.value = 0.0;
        ch.visible = false;
        ringMesh = ch;
        ringMat = ch.material;
      }
    });
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: markerZ, ringMesh, ringMat, gemMesh });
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
    prismBaseGearGroup.rotation.y = -elapsed * (0.55 + pp * 2.4);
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

    // 8d. 茶具蒸汽、书签微动、法式落地丝绸台灯柔光呼吸、局部光尘与近身渐显地环
    teaService.update(elapsed);
    teaBookstack.update(elapsed);
    memoBookstack.update(elapsed);

    const lampWarmLv = 0.44 + (e.duskFactor || 0) * 0.14 + (e.nightFactor || 0) * 0.22;
    floorLampShadeMat.emissiveIntensity = lampWarmLv;
    for (let i = 0; i < floorLampHalos.length; i++) {
      const fh = floorLampHalos[i];
      const flk = 0.94 + 0.06 * Math.sin(elapsed * 4.2 + fh.phase);
      fh.mat.opacity = Math.min(0.56, (0.24 + (e.duskFactor || 0) * 0.12 + (e.nightFactor || 0) * 0.18) * flk);
    }
    for (let i = 0; i < propDustMotes.length; i++) {
      propDustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    const hasPlayerPos = typeof e.playerX === 'number' && typeof e.playerZ === 'number';
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed + i * 0.9);
      if (im.gemMesh) im.gemMesh.visible = false;
      if (im.ringMesh && im.ringMat) {
        let fade = 0.0;
        if (hasPlayerPos) {
          const dist = Math.hypot(e.playerX - im.x, e.playerZ - im.z);
          if (dist < 2.25) {
            const t = THREE.MathUtils.clamp((2.25 - dist) / 1.0, 0.0, 1.0);
            fade = t * t * (3.0 - 2.0 * t);
          }
        }
        im.ringMat.uniforms.uOpacity.value = 0.30 * fade;
        im.ringMesh.visible = fade > 0.005;
      }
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
