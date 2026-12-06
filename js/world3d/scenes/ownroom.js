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

export const SCENE_META = {
  id: 'ownroom',
  walkBounds: { minX: -14, maxX: 14, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.6, dist: 13.8, fov: 36, lookY: 2.0, minX: -8.5, maxX: 8.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '霜花落地镜实时2D+3D平面镜反射与北境雪花幻影',
    '书桌魔导台灯与悬浮旋转3D魔纹星图',
  ],
};

export function buildScene(THREE, ctx) {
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
