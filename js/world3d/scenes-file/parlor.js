(function(global){
'use strict';
/**
 * scenes/parlor.js
 * 场景 #4：公爵府 · 阳光起居室 (Vesteria Ducal Manor · Sunlit Parlor)
 *
 * 暖阳奶油金 × 雪瓷白石 × 绯红雾蓝天鹅绒的维斯特利亚三姐妹午后茶歇沙龙。
 * 严格遵循 5 阶段只增不减打磨协议：精制 · 再精细化 · 高质量化 · 创意化 · 检查。
 */

const SCENE_META = {
  id: 'parlor',
  walkBounds: { minX: -14.5, maxX: 14.5, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.6, dist: 14.0, fov: 36, lookY: 2.0, minX: -9.0, maxX: 9.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '三姐妹红茶品茗台·真实倾倒热气粒子与暖金光晕',
    '贵族鎏金竖琴演奏角·琴弦闪耀与螺旋金色音符光尘',
  ],
};

function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const pendingTimers = new Set();

  // 定时音效调度（在 dispose 时自动清理，杜绝跨场景残留）
  function scheduleLater(fn, ms) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      fn();
    }, ms);
    pendingTimers.add(id);
    return id;
  }

  // 安全克隆共享贴图并独立设置 repeat（严禁污染全局缓存）
  function cloneTex(baseTex, rx = 1, ry = 1) {
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 生成高解析度自定义 CanvasTexture 并交由 tracker 托管
  function makeCanvasTex(w, h, drawFn, { repeat = false, srgb = true } = {}) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d');
    drawFn(c, w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    if (srgb && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return { tex: tracker.tex(tex), canvas: cv, ctx2d: c };
  }

  // 安全 PBR 法线/粗糙度挂载工具（兼容可选链降级，绝不污染全局共享纹理）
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

  // 安全车花旋转体（最小半径 >= 0.003，零 NaN）
  function makeLatheGeo(pairs, segs = 18) {
    const pts = pairs.map(([r, y]) => new THREE.Vector2(Math.max(0.003, r), y));
    return tracker.geo(new THREE.LatheGeometry(pts, Math.max(8, segs)));
  }

  // 凡尔赛真 3D 倒角镂空框（ExtrudeGeometry 外框减内孔）
  function makeBeveledFrameGeo(w, h, border = 0.085, depth = 0.038, bevel = 0.015) {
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

  // 高精度顶点雕塑多褶波浪帷幔（带腰部束带收拢与自然垂褶）
  function makePleatedCurtainGeo(w, h, { pleats = 6, foldDepth = 0.14, side = 1, tieBackY = 0.58, pinch = 0.36 } = {}) {
    const geo = new THREE.PlaneGeometry(Math.max(0.2, w), Math.max(0.2, h), 28, 22);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      const u = x / w + 0.5;
      const downT = 0.5 - y / h;
      const wave1 = Math.sin(u * pleats * Math.PI * 2) * foldDepth * (0.32 + 0.68 * downT);
      const wave2 = Math.sin(u * pleats * Math.PI * 4 + 0.7) * (foldDepth * 0.24 * downT);
      let z = wave1 + wave2 + Math.sin(downT * Math.PI) * 0.04;
      if (pinch > 0) {
        const waist = Math.exp(-Math.pow((downT - tieBackY) / 0.15, 2));
        const outerEdge = side * (w * 0.44);
        x = x + (outerEdge - x) * waist * pinch;
        const flare = Math.max(0, (downT - tieBackY) / Math.max(0.1, 1 - tieBackY));
        x *= 1.0 + flare * 0.16;
        z += waist * 0.08;
      }
      pos.setXYZ(i, x, y - h * 0.5, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 多层卷瓣立体雕塑玫瑰与叶片工具（彻底消灭球体/十二面体假花！）
  const leafBladeShape = new THREE.Shape();
  leafBladeShape.moveTo(0, 0);
  leafBladeShape.quadraticCurveTo(0.052, 0.045, 0.036, 0.115);
  leafBladeShape.quadraticCurveTo(0.012, 0.158, 0, 0.185);
  leafBladeShape.quadraticCurveTo(-0.012, 0.158, -0.036, 0.115);
  leafBladeShape.quadraticCurveTo(-0.052, 0.045, 0, 0);
  const sculptedLeafGeo = tracker.geo(new THREE.ShapeGeometry(leafBladeShape, 6));

  const rosePetalShape = new THREE.Shape();
  rosePetalShape.moveTo(0, 0);
  rosePetalShape.bezierCurveTo(0.045, 0.015, 0.052, 0.068, 0.022, 0.088);
  rosePetalShape.quadraticCurveTo(0, 0.096, -0.022, 0.088);
  rosePetalShape.bezierCurveTo(-0.052, 0.068, -0.045, 0.015, 0, 0);
  const sculptedPetalGeo = tracker.geo(new THREE.ShapeGeometry(rosePetalShape, 6));

  function buildSculptedRoseHead(petalMat, scale = 1.0) {
    const rg = new THREE.Group();
    for (let ring = 0; ring < 2; ring++) {
      const cnt = ring === 0 ? 4 : 6;
      for (let p = 0; p < cnt; p++) {
        const pa = (p / cnt) * Math.PI * 2 + ring * 0.52;
        const pet = new THREE.Mesh(sculptedPetalGeo, petalMat);
        pet.scale.setScalar((ring === 0 ? 0.52 : 0.84) * scale);
        pet.position.set(Math.cos(pa) * (ring === 0 ? 0.008 : 0.018) * scale, ring * 0.004 * scale, Math.sin(pa) * (ring === 0 ? 0.008 : 0.018) * scale);
        pet.rotation.order = 'YXZ';
        pet.rotation.y = -pa + Math.PI * 0.5;
        pet.rotation.x = ring === 0 ? 0.42 : 0.94;
        rg.add(pet);
      }
    }
    return rg;
  }

  // 统一材质调色盘：暖阳奶油金 · 雪瓷白石 · 绯红酒红 · 雾蓝天鹅绒 · 鎏金黄铜（全面挂载安全 PBR 法线与粗糙度）
  const M = {
    porcelain: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0xeef2f8, roughness: 0.62, metalness: 0.06 })), null, 'plaster', { rx: 2, ry: 2, normalScale: 0.28 }),
    porcelainTrim: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf8f4ec, roughness: 0.58, metalness: 0.08 })), null, 'plaster', { rx: 2, ry: 2, normalScale: 0.30 }),
    creamWood: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.72, metalness: 0.04 })), null, 'walnut', { rx: 2, ry: 2, normalScale: 0.38 }),
    walnut: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3a25, roughness: 0.70, metalness: 0.06 })), null, 'walnut', { rx: 2, ry: 2, normalScale: 0.52 }),
    mahogany: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b241b, roughness: 0.64, metalness: 0.08 })), null, 'walnut', { rx: 2, ry: 2, normalScale: 0.48 }),
    gold: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe8c776, roughness: 0.30, metalness: 0.88 })), null, 'iron', { normalScale: 0.24 }),
    brass: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a94f, roughness: 0.34, metalness: 0.84 })), null, 'iron', { normalScale: 0.26 }),
    silver: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe5ecf5, roughness: 0.22, metalness: 0.92 })), null, 'iron', { normalScale: 0.18 }),
    velvetRed: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0x872335, roughness: 0.92, metalness: 0.04, side: THREE.DoubleSide })), null, 'tapestry', { rx: 3, ry: 3, normalScale: 0.54 }),
    velvetBlue: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5a7fb0, roughness: 0.90, metalness: 0.05, side: THREE.DoubleSide })), null, 'tapestry', { rx: 3, ry: 3, normalScale: 0.52 }),
    velvetCream: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf5ebd8, roughness: 0.88, metalness: 0.03, side: THREE.DoubleSide })), null, 'tapestry', { rx: 2, ry: 2, normalScale: 0.44 }),
    iceRibbon: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.28,
      roughness: 0.34,
      metalness: 0.18,
    })),
    lace: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      roughness: 0.88,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
    })),
    sheerCurtain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      emissive: 0xfde6c4,
      emissiveIntensity: 0.16,
      roughness: 0.9,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    })),
    china: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfdfeff,
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: 0.92,
    })),
    crystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: 0xfff3d1,
      emissiveIntensity: 0.35,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
  };

  // ===========================================================================
  // 阶段一：精制 (Craft) — 完整封闭欧式起居室建筑、花园透视箱与五座独立雕花门
  // ===========================================================================
  const ROOM_W = 30.8; // X: -15.4 ~ +15.4
  const ROOM_D = 10.8; // Z: -5.2 ~ +5.6
  const ROOM_H = 7.6;
  const BACK_Z = -5.2;

  // 1. 温暖人字拼花橡木地板 + 窗前雪瓷大理石镶边（挂载安全木纹/大理石 PBR 法线与粗糙度）
  const oakTex = cloneTex(worldTex.woodPlanks('warm').map, 7.5, 3.2);
  const floorMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: oakTex,
    color: 0xf5e5cc,
    roughness: 0.64,
    metalness: 0.06,
  })), oakTex, 'walnut', { rx: 7.5, ry: 3.2, normalScale: 0.58 });
  const floorMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)), floorMat);
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, 0, 0.2);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // 落地花窗前雪瓷大理石迎宾石阶镶板
  const marbleMap = cloneTex(texLib.marble.map, 3, 1);
  const marbleMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: marbleMap,
    color: 0xf8fafc,
    roughness: 0.42,
    metalness: 0.08,
  })), marbleMap, 'marble', { rx: 3, ry: 1, normalScale: 0.36 });
  const terraceInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.2, 0.03, 1.35)), marbleMat);
  terraceInlay.position.set(0, 0.015, BACK_Z + 0.68);
  terraceInlay.receiveShadow = true;
  group.add(terraceInlay);

  // 2. 中央华贵奶油金边绯红花毯（带立体双层金线流苏 + 织物 PBR 法线）
  const carpetTex = cloneTex(worldTex.royalCarpet('#8c2d3b', '#f2d388'), 2, 1);
  const carpetMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetTex,
    roughness: 0.94,
    metalness: 0.04,
  })), carpetTex, 'tapestry', { rx: 4, ry: 2, normalScale: 0.52 });
  const carpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(13.8, 0.035, 5.7)), carpetMat);
  carpet.position.set(0.2, 0.018, -0.35);
  carpet.receiveShadow = true;
  group.add(carpet);

  // 地毯左右鎏金流苏排饰
  const fringeGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.018, 0.05));
  [-6.78, 7.18].forEach((fx) => {
    for (let fz = -3.05; fz <= 2.35; fz += 0.24) {
      const tassel = new THREE.Mesh(fringeGeo, M.gold);
      tassel.position.set(fx, 0.014, fz);
      group.add(tassel);
    }
  });

  // 3. 暖奶油锦缎壁纸墙面（后墙左右段 + 窗上楣墙 + 东西侧墙，挂载织物 PBR 法线）
  const damaskBackTex = cloneTex(worldTex.damaskWallpaper('#f5efe4', '#dfd1b6'), 4.5, 2.2);
  const damaskSideTex = cloneTex(worldTex.damaskWallpaper('#f5efe4', '#dfd1b6'), 3.4, 2.2);
  const backWallMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ map: damaskBackTex, roughness: 0.84 })), damaskBackTex, 'tapestry', { rx: 4.5, ry: 2.2, normalScale: 0.36 });
  const sideWallMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ map: damaskSideTex, roughness: 0.84 })), damaskSideTex, 'tapestry', { rx: 3.4, ry: 2.2, normalScale: 0.36 });

  // 后墙左段 (X: -15.4 ~ -3.25) 与右段 (X: +3.25 ~ +15.4)，中段留出 6.5m 巨幅法式落地花窗开口
  const backSegW = 12.15;
  const backL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(backSegW, ROOM_H, 0.34)), backWallMat);
  backL.position.set(-9.325, ROOM_H * 0.5, BACK_Z - 0.17);
  backL.receiveShadow = true;
  const backR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(backSegW, ROOM_H, 0.34)), backWallMat);
  backR.position.set(9.325, ROOM_H * 0.5, BACK_Z - 0.17);
  backR.receiveShadow = true;
  // 落地花窗上方过梁墙体 (Y: 6.45 ~ 7.6)
  const backTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.6, 1.15, 0.34)), backWallMat);
  backTop.position.set(0, 7.025, BACK_Z - 0.17);
  group.add(backL, backR, backTop);

  // 西墙与东墙
  const westWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, ROOM_H, ROOM_D)), sideWallMat);
  westWall.position.set(-ROOM_W * 0.5 - 0.17, ROOM_H * 0.5, 0.2);
  westWall.receiveShadow = true;
  const eastWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, ROOM_H, ROOM_D)), sideWallMat);
  eastWall.position.set(ROOM_W * 0.5 + 0.17, ROOM_H * 0.5, 0.2);
  eastWall.receiveShadow = true;
  group.add(westWall, eastWall);

  // 4. 凡尔赛精雕立体护墙板（三阶踢脚线 + 真 3D 倒角凹框 + 立体描金腰线轨 + 上墙 Boiserie 镶板 + 多层齿饰顶角冠线）
  const bossPinGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.022, 8));
  bossPinGeo.rotateX(Math.PI * 0.5);
  function addWainscotSpan(x, z, len, rotY = 0) {
    const wg = new THREE.Group();
    const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 1.48, 0.1)), M.porcelain);
    panel.position.y = 0.74;
    panel.receiveShadow = true;
    const base1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.16, 0.18)), M.porcelainTrim);
    base1.position.y = 0.08;
    const base2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.07, 0.14)), M.porcelain);
    base2.position.y = 0.195;
    const baseBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.024, 0.155)), M.gold);
    baseBead.position.y = 0.24;
    const railUnder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.05, 0.15)), M.creamWood);
    railUnder.position.y = 1.45;
    const chairRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.10, 0.20)), M.porcelainTrim);
    chairRail.position.y = 1.54;
    const goldStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.035, 0.215)), M.gold);
    goldStrip.position.y = 1.495;
    wg.add(panel, base1, base2, baseBead, railUnder, chairRail, goldStrip);

    // 真 3D 倒角镂空护墙板凹框 + 镀金内框 + 角花扣
    const count = Math.max(1, Math.floor(len / 1.85));
    const step = len / count;
    const fw = Math.max(0.42, step * 0.78);
    const frameGeo = makeBeveledFrameGeo(fw, 0.88, 0.085, 0.036, 0.014);
    const innerGoldGeo = makeBeveledFrameGeo(fw - 0.18, 0.70, 0.026, 0.018, 0.006);
    for (let i = 0; i < count; i++) {
      const fx = -len * 0.5 + (i + 0.5) * step;
      const fr = new THREE.Mesh(frameGeo, M.porcelainTrim);
      fr.position.set(fx, 0.84, 0.052);
      const ig = new THREE.Mesh(innerGoldGeo, M.gold);
      ig.position.set(fx, 0.84, 0.066);
      wg.add(fr, ig);
    }
    wg.position.set(x, 0, z);
    wg.rotation.y = rotY;
    group.add(wg);
  }
  addWainscotSpan(-9.325, BACK_Z + 0.05, backSegW, 0);
  addWainscotSpan(9.325, BACK_Z + 0.05, backSegW, 0);
  addWainscotSpan(-ROOM_W * 0.5 + 0.05, 0.2, ROOM_D, Math.PI * 0.5);
  addWainscotSpan(ROOM_W * 0.5 - 0.05, 0.2, ROOM_D, -Math.PI * 0.5);

  // 上墙凡尔赛立体护墙凹框（Boiserie 镶板凸线 + 镀金内框 + 顶冠徽饰，精准避开各门窗壁炉）
  function addUpperBoiserie(x, z, w, h, cy, rotY = 0) {
    if (w < 0.7 || h < 0.8) return;
    const bg = new THREE.Group();
    const outer = new THREE.Mesh(makeBeveledFrameGeo(w, h, 0.11, 0.044, 0.018), M.porcelainTrim);
    const inner = new THREE.Mesh(makeBeveledFrameGeo(Math.max(0.3, w - 0.26), Math.max(0.32, h - 0.26), 0.032, 0.024, 0.008), M.gold);
    inner.position.z = 0.018;
    const crest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 0)), M.gold);
    crest.scale.set(1.5, 0.72, 0.35);
    crest.position.set(0, h * 0.5 - 0.04, 0.066);
    bg.add(outer, inner, crest);
    bg.position.set(x, cy, z);
    bg.rotation.y = rotY;
    group.add(bg);
  }
  addUpperBoiserie(-13.0, BACK_Z + 0.02, 2.55, 4.45, 4.25, 0);
  addUpperBoiserie(5.3, BACK_Z + 0.02, 2.85, 4.45, 4.25, 0);
  addUpperBoiserie(9.3, BACK_Z + 0.02, 3.25, 4.45, 4.25, 0);
  addUpperBoiserie(13.1, BACK_Z + 0.02, 2.55, 4.45, 4.25, 0);
  addUpperBoiserie(-ROOM_W * 0.5 + 0.04, 3.7, 2.4, 4.45, 4.25, Math.PI * 0.5);
  addUpperBoiserie(ROOM_W * 0.5 - 0.04, -3.2, 2.6, 4.45, 4.25, -Math.PI * 0.5);
  addUpperBoiserie(ROOM_W * 0.5 - 0.04, 3.5, 2.6, 4.45, 4.25, -Math.PI * 0.5);

  // 多层古典齿饰顶角檐口冠线（后墙 + 东西侧墙）
  const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.11, 0.12));
  const corniceBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.24, 0.48)), M.porcelainTrim);
  corniceBack.position.set(0, ROOM_H - 0.12, BACK_Z + 0.24);
  const corniceGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.065, 0.50)), M.gold);
  corniceGold.position.set(0, ROOM_H - 0.26, BACK_Z + 0.25);
  const corniceFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.16, 0.30)), M.porcelain);
  corniceFrieze.position.set(0, ROOM_H - 0.37, BACK_Z + 0.15);
  const corniceSubGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.036, 0.32)), M.gold);
  corniceSubGold.position.set(0, ROOM_H - 0.47, BACK_Z + 0.16);
  group.add(corniceBack, corniceGold, corniceFrieze, corniceSubGold);
  for (let dx = -15.0; dx <= 15.0; dx += 0.36) {
    const db = new THREE.Mesh(dentilGeo, M.porcelainTrim);
    db.position.set(dx, ROOM_H - 0.35, BACK_Z + 0.28);
    group.add(db);
  }
  [-1, 1].forEach((side) => {
    const sx = side * (ROOM_W * 0.5 - 0.24);
    const inS = -side;
    const cTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.24, ROOM_D)), M.porcelainTrim);
    cTop.position.set(sx, ROOM_H - 0.12, 0.2);
    const cG = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.065, ROOM_D)), M.gold);
    cG.position.set(sx, ROOM_H - 0.26, 0.2);
    const cF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.16, ROOM_D)), M.porcelain);
    cF.position.set(side * (ROOM_W * 0.5 - 0.15), ROOM_H - 0.37, 0.2);
    group.add(cTop, cG, cF);
    for (let dz = BACK_Z + 0.4; dz < 5.3; dz += 0.38) {
      const db = new THREE.Mesh(dentilGeo, M.porcelainTrim);
      db.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      db.position.set(side * ROOM_W * 0.5 + inS * 0.26, ROOM_H - 0.35, dz);
      group.add(db);
    }
  });

  // 5. 凡尔赛暖金石膏雕花藻井天花板与凹槽科林斯壁柱
  const ceilMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.78 })), null, 'plaster', { rx: 6, ry: 3, normalScale: 0.36 });
  const ceiling = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(ROOM_W + 0.6, ROOM_D + 0.8)), ceilMat);
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.position.set(0, ROOM_H, 0.2);
  group.add(ceiling);

  // 天花阶梯主梁拱肋 + 墙面雪瓷凹槽科林斯壁柱
  const pilasterXs = [-14.8, -11.3, -7.45, -3.45, 3.45, 7.2, 11.4, 14.8];
  const pilShaftGeo = tracker.geo(new THREE.BoxGeometry(0.48, ROOM_H - 0.85, 0.24));
  const pilFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, ROOM_H - 1.2, 8));
  const pilBaseGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.32, 0.40));
  const pilCapGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.16, 0.46));
  const pilVoluteGeo = tracker.geo(new THREE.TorusGeometry(0.085, 0.03, 8, 14));
  const beamUpperGeo = tracker.geo(new THREE.BoxGeometry(0.52, 0.16, ROOM_D));
  const beamGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.26, ROOM_D));
  const beamGoldGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.045, ROOM_D));
  pilasterXs.forEach((px) => {
    const shaft = new THREE.Mesh(pilShaftGeo, M.porcelain);
    shaft.position.set(px, (ROOM_H - 0.45) * 0.5, BACK_Z + 0.13);
    [-0.14, -0.05, 0.05, 0.14].forEach((fo) => {
      const fl = new THREE.Mesh(pilFluteGeo, M.porcelainTrim);
      fl.position.set(px + fo, (ROOM_H - 0.45) * 0.5, BACK_Z + 0.255);
      group.add(fl);
    });
    const base = new THREE.Mesh(pilBaseGeo, M.porcelainTrim);
    base.position.set(px, 0.16, BACK_Z + 0.18);
    const neck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.07, 0.32)), M.gold);
    neck.position.set(px, ROOM_H - 0.82, BACK_Z + 0.16);
    const capBell = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.28, 0.38)), M.porcelain);
    capBell.position.set(px, ROOM_H - 0.65, BACK_Z + 0.18);
    const cap = new THREE.Mesh(pilCapGeo, M.gold);
    cap.position.set(px, ROOM_H - 0.48, BACK_Z + 0.20);
    [-0.24, 0.24].forEach((vx) => {
      const vol = new THREE.Mesh(pilVoluteGeo, M.gold);
      vol.position.set(px + vx, ROOM_H - 0.58, BACK_Z + 0.36);
      group.add(vol);
    });
    const beamUp = new THREE.Mesh(beamUpperGeo, M.porcelainTrim);
    beamUp.position.set(px, ROOM_H - 0.08, 0.2);
    const beam = new THREE.Mesh(beamGeo, M.creamWood);
    beam.position.set(px, ROOM_H - 0.18, 0.2);
    const beamG = new THREE.Mesh(beamGoldGeo, M.gold);
    beamG.position.set(px, ROOM_H - 0.32, 0.2);
    group.add(shaft, base, neck, capBell, cap, beamUp, beam, beamG);
  });

  // 天花纵向阶梯横梁与每个藻井格内的立体石膏顶线脚凹框
  const longBeamGeo = tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.20, 0.28));
  const longBeamGoldGeo = tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.04, 0.10));
  [-2.6, 2.2].forEach((lz) => {
    const lb = new THREE.Mesh(longBeamGeo, M.porcelainTrim);
    lb.position.set(0, ROOM_H - 0.12, lz);
    const lbg = new THREE.Mesh(longBeamGoldGeo, M.gold);
    lbg.position.set(0, ROOM_H - 0.23, lz);
    group.add(lb, lbg);
  });
  const parlorCofferGeo = makeBeveledFrameGeo(3.05, 3.6, 0.14, 0.055, 0.02);
  parlorCofferGeo.rotateX(Math.PI * 0.5);
  const parlorCofferGoldGeo = makeBeveledFrameGeo(2.6, 3.15, 0.036, 0.028, 0.008);
  parlorCofferGoldGeo.rotateX(Math.PI * 0.5);
  [-13.05, -9.38, -5.45, 5.32, 9.3, 13.1].forEach((cx) => {
    const cf = new THREE.Mesh(parlorCofferGeo, M.porcelainTrim);
    cf.position.set(cx, ROOM_H - 0.02, -0.2);
    const cg = new THREE.Mesh(parlorCofferGoldGeo, M.gold);
    cg.position.set(cx, ROOM_H - 0.05, -0.2);
    group.add(cf, cg);
  });

  // 天花中央巴洛克石膏浮雕蔷薇藻井花冠（吊灯挂载底座）
  const ceilRoseGroup = new THREE.Group();
  ceilRoseGroup.position.set(0, ROOM_H - 0.02, -0.45);
  const ceilMedallion = new THREE.Mesh(makeLatheGeo([
    [1.68, 0.02], [1.56, -0.04], [1.26, -0.09], [0.88, -0.12], [0.46, -0.16], [0.16, -0.19], [0.02, -0.19],
  ], 32), M.porcelainTrim);
  const ceilGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.36, 0.055, 10, 32)), M.gold);
  ceilGoldRing.rotation.x = Math.PI * 0.5;
  ceilGoldRing.position.y = -0.06;
  const ceilInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.76, 0.036, 8, 28)), M.gold);
  ceilInnerRing.rotation.x = Math.PI * 0.5;
  ceilInnerRing.position.y = -0.12;
  ceilRoseGroup.add(ceilMedallion, ceilGoldRing, ceilInnerRing);
  const acLeafGeo = tracker.geo(new THREE.ConeGeometry(0.15, 0.48, 5));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const lf = new THREE.Mesh(acLeafGeo, i % 2 === 0 ? M.porcelain : M.gold);
    lf.scale.set(1.0, 1.0, 0.28);
    lf.position.set(Math.cos(a) * 1.04, -0.09, Math.sin(a) * 1.04);
    lf.rotation.order = 'YXZ';
    lf.rotation.y = -a + Math.PI * 0.5;
    lf.rotation.x = Math.PI * 0.5;
    ceilRoseGroup.add(lf);
  }
  group.add(ceilRoseGroup);

  // 6. 窗外远景透视盒（公爵府雪瓷玫瑰花园微缩立体远景，随昼夜天气动态变幻）
  const gardenBox = new THREE.Group();
  gardenBox.position.set(0, 0, BACK_Z - 0.4);
  group.add(gardenBox);

  // 自定义 GLSL 窗外花园天空幕布（清晨暖蓝 / 黄昏绯金 / 深夜星月 / 暴风雨闪电）
  const gardenSkyMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: 1.0 },
      uDusk: { value: 0.0 },
      uNight: { value: 0.0 },
      uFog: { value: 0.0 },
      uFlash: { value: 0.0 },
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
      uniform float uSun;
      uniform float uDusk;
      uniform float uNight;
      uniform float uFog;
      uniform float uFlash;
      varying vec2 vUv;
      void main() {
        vec3 dawnBot = vec3(0.99, 0.94, 0.84);
        vec3 dawnTop = vec3(0.45, 0.74, 0.96);
        vec3 duskBot = vec3(1.0, 0.68, 0.44);
        vec3 duskTop = vec3(0.32, 0.24, 0.48);
        vec3 nightBot = vec3(0.14, 0.22, 0.40);
        vec3 nightTop = vec3(0.05, 0.08, 0.20);

        vec3 bot = mix(dawnBot, duskBot, uDusk);
        bot = mix(bot, nightBot, uNight);
        vec3 top = mix(dawnTop, duskTop, uDusk);
        top = mix(top, nightTop, uNight);

        vec3 col = mix(bot, top, smoothstep(0.08, 0.92, vUv.y));
        // 太阳或明月柔光盘
        vec2 orbPos = mix(vec2(0.58, 0.68), vec2(0.44, 0.72), uNight);
        float d = length((vUv - orbPos) * vec2(1.4, 1.0));
        vec3 orbCol = mix(vec3(1.0, 0.96, 0.82), vec3(0.84, 0.92, 1.0), uNight);
        col += orbCol * exp(-d * d * 18.0) * (0.45 + 0.35 * uSun + 0.35 * uNight);
        // 夜晚细碎星光
        if (uNight > 0.2) {
          vec2 g = floor(vUv * vec2(44.0, 26.0));
          float h = fract(sin(dot(g, vec2(127.1, 311.7))) * 43758.5453);
          float tw = 0.55 + 0.45 * sin(uTime * 2.6 + h * 25.0);
          float star = step(0.968, h) * smoothstep(0.38, 0.85, vUv.y) * tw;
          col += vec3(0.9, 0.95, 1.0) * star * uNight * 0.9;
        }
        // 大雾柔白与闪电骤亮
        col = mix(col, vec3(0.76, 0.82, 0.88), uFog * 0.58);
        col += vec3(0.85, 0.92, 1.0) * uFlash * 0.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const gardenSky = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(18, 10.5)), gardenSkyMat);
  gardenSky.position.set(0, 4.6, -8.8);
  gardenBox.add(gardenSky);

  // 室外石板露台与翠绿花园草地
  const lawnMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b7a44, roughness: 0.9 }));
  const lawn = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(18, 9.5)), lawnMat);
  lawn.rotation.x = -Math.PI * 0.5;
  lawn.position.set(0, -0.05, -4.6);
  gardenBox.add(lawn);

  // 室外白石露台矮栏杆
  const balRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.5, 0.14, 0.24)), M.porcelain);
  balRail.position.set(0, 0.92, -1.65);
  gardenBox.add(balRail);
  const balPostGeo = tracker.geo(new THREE.CylinderGeometry(0.06, 0.08, 0.9, 8));
  for (let bx = -4.8; bx <= 4.8; bx += 0.6) {
    if (Math.abs(bx) < 0.8) continue; // 中央通向花园的小径留口
    const p = new THREE.Mesh(balPostGeo, M.porcelain);
    p.position.set(bx, 0.45, -1.65);
    gardenBox.add(p);
  }

  // 室外绯红月季花廊拱门剪影 + 立体多瓣月季花簇（消灭十二面体与球体假花！）
  const pergolaMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdbe3ee, roughness: 0.6 }));
  const hedgeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x265c33, roughness: 0.88, side: THREE.DoubleSide }));
  const roseBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0x881337,
    emissiveIntensity: 0.22,
    roughness: 0.65,
    side: THREE.DoubleSide,
  }));
  const blushBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfda4af,
    emissive: 0xbe123c,
    emissiveIntensity: 0.14,
    roughness: 0.65,
    side: THREE.DoubleSide,
  }));

  [-4.2, -2.5].forEach((az) => {
    const arch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.15, 0.11, 8, 22, Math.PI)), pergolaMat);
    arch.position.set(0, 2.3, az);
    const colL = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.11, 2.35, 8)), pergolaMat);
    colL.position.set(-2.15, 1.18, az);
    const colR = colL.clone();
    colR.position.x = 2.15;
    gardenBox.add(arch, colL, colR);
    // 缠绕花廊的真实多瓣雕塑玫瑰与月季叶片
    for (let r = 0; r < 11; r++) {
      const ang = (r / 10) * Math.PI;
      const rx = Math.cos(ang) * 2.18;
      const ry = 2.3 + Math.sin(ang) * 2.18;
      for (let li = 0; li < 3; li++) {
        const lf = new THREE.Mesh(sculptedLeafGeo, hedgeMat);
        lf.scale.setScalar(1.35);
        lf.position.set(rx + (li - 1) * 0.08, ry + (li % 2) * 0.06, az + 0.07);
        lf.rotation.set(0.65, li * 1.1 + ang, 0.4 * (li - 1));
        gardenBox.add(lf);
      }
      const rose = buildSculptedRoseHead(r % 2 === 0 ? roseBloomMat : blushBloomMat, 1.55);
      rose.position.set(rx + 0.06, ry + 0.04, az + 0.16);
      rose.rotation.x = Math.PI * 0.45;
      gardenBox.add(rose);
    }
  });

  // 窗外左右景观树（实时响应风力摇曳）
  const gardenTrees = [];
  const treeL = H.createStylizedTree(tracker, { style: 'cherry', scale: 0.92, seed: 3 });
  treeL.group.position.set(-4.3, -0.05, -5.2);
  const treeR = H.createStylizedTree(tracker, { style: 'oak', scale: 0.98, seed: 7 });
  treeR.group.position.set(4.5, -0.05, -5.5);
  gardenBox.add(treeL.group, treeR.group);
  gardenTrees.push(treeL, treeR);

  // 7. 门牌制作工具 + 五座独立雕花出口门扉/落地花窗（零重叠精确对应 5 个出口）
  function createDoorPlaque(cnText, enText, bgHex = '#2a1d18', borderHex = '#e8c776') {
    const { tex } = makeCanvasTex(320, 96, (c, w, h) => {
      c.fillStyle = bgHex;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = borderHex;
      c.lineWidth = 5;
      c.strokeRect(5, 5, w - 10, h - 10);
      c.lineWidth = 2;
      c.strokeRect(12, 12, w - 24, h - 24);
      c.fillStyle = '#fff8e7';
      c.font = 'bold 28px Georgia, "Microsoft YaHei", serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(cnText, w * 0.5, h * 0.40);
      c.fillStyle = borderHex;
      c.font = '600 15px Georgia, serif';
      c.fillText(enText, w * 0.5, h * 0.74);
    });
    const mat = tracker.mat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.35 }));
    return new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.42, 0.06)), mat);
  }

  // (A) 出口 1：hallway — 西侧前廊红金雕花主门 (X = -15.32, Z = 1.2)
  function buildSideDoor({ z, side = -1, width = 1.95, height = 3.85, panelColor, trimMat, plaqueCn, plaqueEn, isArch = false, auraColor = 0xffe4b5 }) {
    const dg = new THREE.Group();
    const frameMat = M.porcelainTrim;
    const leafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: panelColor, roughness: 0.45, metalness: 0.12 }));

    // 门框左右立柱 + 门楣
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.18, height, 0.24));
    const jL = new THREE.Mesh(jambGeo, frameMat); jL.position.set(-width * 0.5 - 0.08, height * 0.5, 0.06);
    const jR = new THREE.Mesh(jambGeo, frameMat); jR.position.set(width * 0.5 + 0.08, height * 0.5, 0.06);
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.54, 0.28, 0.32)), frameMat);
    lintel.position.set(0, height + 0.14, 0.1);
    const goldMold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.62, 0.08, 0.35)), trimMat);
    goldMold.position.set(0, height + 0.3, 0.11);
    dg.add(jL, jR, lintel, goldMold);

    // 双扇门板 + 立体嵌板 + 黄铜拉手
    [-1, 1].forEach((dir) => {
      const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.48, height - 0.06, 0.1)), leafMat);
      leaf.position.set(dir * width * 0.245, (height - 0.06) * 0.5, 0.02);
      const insetTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.34, height * 0.36, 0.04)), trimMat);
      insetTop.position.set(dir * width * 0.245, height * 0.68, 0.075);
      const insetBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.34, height * 0.32, 0.04)), trimMat);
      insetBot.position.set(dir * width * 0.245, height * 0.26, 0.075);
      const handle = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.06, 10, 10)), M.gold);
      handle.position.set(dir * 0.11, 1.48, 0.12);
      dg.add(leaf, insetTop, insetBot, handle);
    });

    // 上方拱形/扇形暖光门楣窗
    const fanMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      emissive: auraColor,
      emissiveIntensity: 0.72,
      roughness: 0.2,
    }));
    const fan = new THREE.Mesh(
      tracker.geo(isArch ? new THREE.CircleGeometry(width * 0.46, 20, 0, Math.PI) : new THREE.PlaneGeometry(width * 0.86, 0.55)),
      fanMat
    );
    fan.position.set(0, isArch ? height + 0.34 : height + 0.64, 0.06);
    dg.add(fan);

    if (isArch) {
      const archRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 0.48, 0.09, 10, 24, Math.PI)), trimMat);
      archRim.position.set(0, height + 0.34, 0.1);
      dg.add(archRim);
    }

    const plaque = createDoorPlaque(plaqueCn, plaqueEn);
    plaque.position.set(0, height + (isArch ? 1.38 : 1.18), 0.14);
    dg.add(plaque);

    dg.position.set(side * (ROOM_W * 0.5 - 0.05), 0, z);
    dg.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    group.add(dg);
    return { group: dg, fanMat };
  }

  const doorHallway = buildSideDoor({
    z: 1.2, side: -1, width: 1.98, height: 3.9,
    panelColor: 0x7b2230, trimMat: M.gold,
    plaqueCn: '公爵府长廊', plaqueEn: 'HALLWAY',
    isArch: false, auraColor: 0xffd591,
  });

  // (B) 出口 2：nursery — 西侧后廊奶油白暖廊门 (X = -15.32, Z = -1.4)
  const doorNursery = buildSideDoor({
    z: -1.4, side: -1, width: 1.76, height: 3.55,
    panelColor: 0xf4ead8, trimMat: M.brass,
    plaqueCn: '暖廊育婴室', plaqueEn: 'NURSERY',
    isArch: true, auraColor: 0xfde68a,
  });

  // (C) 出口 5：dining — 东侧香槟金宴会双开门 (X = +15.32, Z = 0.2)
  const doorDining = buildSideDoor({
    z: 0.2, side: 1, width: 2.2, height: 4.1,
    panelColor: 0x6b472b, trimMat: M.gold,
    plaqueCn: '宴会餐厅', plaqueEn: 'DINING HALL',
    isArch: true, auraColor: 0xfbbf24,
  });

  // (D) 出口 3：ownroom — 后墙西侧冰蓝缎带卧房拱门 (X = -9.2, Z = -5.06)
  const ownArchGroup = new THREE.Group();
  ownArchGroup.position.set(-9.2, 0, BACK_Z + 0.06);
  const ownW = 2.05, ownH = 3.65;
  const ownDoorMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6effa, roughness: 0.38, metalness: 0.08 }));
  const ownPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ownW, ownH, 0.14)), ownDoorMat);
  ownPanel.position.y = ownH * 0.5;
  const ownArchTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(ownW * 0.52, 0.12, 10, 24, Math.PI)), M.porcelainTrim);
  ownArchTop.position.set(0, ownH, 0.1);
  const ownRibbonArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(ownW * 0.44, 0.055, 8, 24, Math.PI)), M.iceRibbon);
  ownRibbonArch.position.set(0, ownH, 0.15);
  // 拱心霜花徽章与两侧冰蓝垂缎
  const frostKeystone = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 0)), M.iceRibbon);
  frostKeystone.position.set(0, ownH + ownW * 0.52, 0.18);
  [-1, 1].forEach((s) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, ownH, 0.22)), M.porcelainTrim);
    col.position.set(s * (ownW * 0.52 + 0.08), ownH * 0.5, 0.08);
    const rib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, ownH * 0.92, 0.06)), M.iceRibbon);
    rib.position.set(s * (ownW * 0.42), ownH * 0.48, 0.14);
    const inset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 1.15, 0.04)), M.iceRibbon);
    inset.position.set(s * 0.46, 2.35, 0.09);
    ownArchGroup.add(col, rib, inset);
  });
  const ownHandle = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.065, 10, 10)), M.silver);
  ownHandle.position.set(0.74, 1.48, 0.14);
  const ownPlaque = createDoorPlaque('希尔维亚的房间', 'SYLVIA · OWN ROOM', '#172844', '#7dd3fc');
  ownPlaque.position.set(0, ownH + 1.48, 0.18);
  ownArchGroup.add(ownPanel, ownArchTop, ownRibbonArch, frostKeystone, ownHandle, ownPlaque);
  group.add(ownArchGroup);

  // 通往希尔维亚房间的冰蓝花纹小迎宾毯
  const iceRunnerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.82 }));
  const iceRunner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.55, 0.025, 2.6)), iceRunnerMat);
  iceRunner.position.set(-9.2, 0.015, -3.55);
  group.add(iceRunner);

  // (E) 出口 4：garden — 正中巨幅法式三扇落地花窗门 (X = 0.0, Z = -5.08)
  const frenchWindowGroup = new THREE.Group();
  frenchWindowGroup.position.set(0, 0, BACK_Z + 0.05);
  group.add(frenchWindowGroup);

  const fwW = 6.3, fwH = 5.1;
  // 深凹法式落地花窗套（0.58m 窗套进深 + 两侧雕花门柱线脚 + 鎏金拱楣）
  [-fwW * 0.5 - 0.18, fwW * 0.5 + 0.18].forEach((px) => {
    const rev = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, fwH + 0.36, 0.58)), M.porcelain);
    rev.position.set(px, (fwH + 0.36) * 0.5, -0.10);
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, fwH + 0.42, 0.26)), M.porcelainTrim);
    col.position.set(px, (fwH + 0.42) * 0.5, 0.14);
    const colGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, fwH + 0.30, 0.30)), M.gold);
    colGold.position.set(px + (px < 0 ? 0.17 : -0.17), (fwH + 0.30) * 0.5, 0.15);
    frenchWindowGroup.add(rev, col, colGold);
  });
  const fwTransomBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fwW + 0.80, 0.28, 0.58)), M.porcelainTrim);
  fwTransomBar.position.set(0, fwH + 0.14, 0.0);
  const fwTransomGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fwW + 0.72, 0.05, 0.62)), M.gold);
  fwTransomGold.position.set(0, fwH + 0.02, 0.02);
  const fwArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(fwW * 0.42, 0.15, 10, 32, Math.PI)), M.porcelainTrim);
  fwArch.scale.set(1.18, 0.46, 1.0);
  fwArch.position.set(0, fwH + 0.18, 0.10);
  const fwArchGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(fwW * 0.39, 0.042, 8, 32, Math.PI)), M.gold);
  fwArchGold.scale.set(1.18, 0.46, 1.0);
  fwArchGold.position.set(0, fwH + 0.18, 0.18);
  frenchWindowGroup.add(fwTransomBar, fwTransomGold, fwArch, fwArchGold);

  // 半透明柔光玻璃板（保留通透可见窗外玫瑰花园，同时折射暖阳/月光光泽）
  const frenchGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfffdf6,
    emissive: 0xffe4b5,
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.06,
    transparent: true,
    opacity: 0.24,
  }));
  const glassPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(fwW - 0.15, fwH)), frenchGlassMat);
  glassPane.position.set(0, fwH * 0.5, -0.14);
  frenchWindowGroup.add(glassPane);

  // 真 3D 法式三扇落地门金色雕花铁艺窗格（立体竖棂、横棂与菱形玫瑰花饰）
  const mullionXs = [-fwW * 0.5, -fwW / 6, fwW / 6, fwW * 0.5];
  mullionXs.forEach((mx) => {
    const vbar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, fwH, 0.18)), M.gold);
    vbar.position.set(mx, fwH * 0.5, -0.06);
    frenchWindowGroup.add(vbar);
  });
  [0.24, 1.38, 2.58, 3.78, fwH - 0.08].forEach((my) => {
    const hbar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fwW, 0.085, 0.16)), M.gold);
    hbar.position.set(0, my, -0.06);
    frenchWindowGroup.add(hbar);
  });
  [-fwW / 3, 0, fwW / 3].forEach((cx) => {
    const thinV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, fwH, 0.12)), M.brass);
    thinV.position.set(cx, fwH * 0.5, -0.06);
    const rosette = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.028, 8, 16)), M.gold);
    rosette.position.set(cx, 4.44, -0.02);
    frenchWindowGroup.add(thinV, rosette);
  });
  [-0.14, 0.14].forEach((hx) => {
    const h = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 8)), M.gold);
    h.position.set(hx, 1.48, 0.06);
    frenchWindowGroup.add(h);
  });
  for (let i = 1; i <= 5; i++) {
    const a = (i / 6) * Math.PI;
    const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 1.18, 0.11)), M.gold);
    spoke.position.set(Math.cos(a) * 1.15, fwH + 0.18 + Math.sin(a) * 0.52, -0.04);
    spoke.rotation.z = a - Math.PI * 0.5;
    frenchWindowGroup.add(spoke);
  }
  const gardenPlaque = createDoorPlaque('雪瓷玫瑰花园', 'ROSE GARDEN', '#1c3b2c', '#6ee7b7');
  gardenPlaque.position.set(0, fwH + 1.42, 0.22);
  frenchWindowGroup.add(gardenPlaque);

  // ===========================================================================
  // 阶段二：再精细化 (Refine) — 多褶波浪天鹅绒帷幔、壁炉茶歇区、点心塔、竖琴与留声机
  // ===========================================================================

  // 1. 凡尔赛雕花镀金窗帘盒 + 多褶波浪绯红天鹅绒外帘 + 多褶奶油蕾丝薄纱内帘（绝非直圆柱！）
  const pelmetMain = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fwW + 1.92, 0.26, 0.48)), M.porcelainTrim);
  pelmetMain.position.set(0, fwH + 0.64, 0.34);
  const pelmetGoldTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fwW + 2.04, 0.07, 0.52)), M.gold);
  pelmetGoldTop.position.set(0, fwH + 0.78, 0.35);
  const pelmetGoldBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fwW + 1.88, 0.045, 0.50)), M.gold);
  pelmetGoldBot.position.set(0, fwH + 0.49, 0.35);
  const curtainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.052, fwW + 2.05, 12)), M.gold);
  curtainRod.rotation.z = Math.PI * 0.5;
  curtainRod.position.set(0, fwH + 0.44, 0.38);
  frenchWindowGroup.add(pelmetMain, pelmetGoldTop, pelmetGoldBot, curtainRod);

  const rodFinGeo = makeLatheGeo([
    [0.018, 0.0], [0.088, 0.05], [0.072, 0.11], [0.108, 0.18], [0.036, 0.25], [0.006, 0.31],
  ], 12);
  [-1, 1].forEach((s) => {
    const finial = new THREE.Mesh(rodFinGeo, M.gold);
    finial.rotation.z = -s * Math.PI * 0.5;
    finial.position.set(s * (fwW * 0.5 + 1.02), fwH + 0.44, 0.38);
    frenchWindowGroup.add(finial);
  });

  // 顶部四弧波浪绯红天鹅绒与金边垂幔（Swag Festoons）
  for (let vi = 0; vi < 4; vi++) {
    const x0 = -fwW * 0.5 + vi * (fwW * 0.25);
    const x1 = x0 + fwW * 0.25;
    const xm = (x0 + x1) * 0.5;
    const swC = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x0, fwH + 0.45, 0.46),
      new THREE.Vector3(xm, fwH - 0.12, 0.56),
      new THREE.Vector3(x1, fwH + 0.45, 0.46)
    );
    const swM = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(swC, 16, 0.095, 10, false)), M.velvetRed);
    swM.scale.set(1.0, 1.0, 0.54);
    const swG = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(swC, 16, 0.024, 6, false)), M.gold);
    swG.position.set(0, -0.09, 0.03);
    frenchWindowGroup.add(swM, swG);
  }

  const tasselLatheGeo = makeLatheGeo([
    [0.016, 0.0], [0.056, 0.05], [0.038, 0.12], [0.025, 0.18], [0.054, 0.25], [0.072, 0.35], [0.008, 0.37],
  ], 12);
  const swayCurtains = [];
  [-1, 1].forEach((side) => {
    const cg = new THREE.Group();
    cg.position.set(side * (fwW * 0.5 + 0.22), fwH + 0.44, 0.38);
    // 多褶波浪绯红天鹅绒外帘（顶点雕塑 7 道深褶 + 腰部收束 + 落地自然散摆）
    const velvetDrapeGeo = makePleatedCurtainGeo(1.48, fwH + 0.42, {
      pleats: 7, foldDepth: 0.145, side, tieBackY: 0.58, pinch: 0.40,
    });
    const velvetDrape = new THREE.Mesh(velvetDrapeGeo, M.velvetRed);
    velvetDrape.castShadow = true;
    cg.add(velvetDrape);

    // 内层多褶奶油蕾丝薄纱帘
    const sheerGeo = makePleatedCurtainGeo(1.36, fwH + 0.32, {
      pleats: 6, foldDepth: 0.075, side, tieBackY: 0.58, pinch: 0.12,
    });
    const sheerMesh = new THREE.Mesh(sheerGeo, M.sheerCurtain);
    sheerMesh.position.set(-side * 0.42, -0.04, -0.12);
    cg.add(sheerMesh);

    // 鎏金窗帘束带绳环与车花垂穗流苏
    const tieCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.68, -fwH * 0.58, -0.14),
      new THREE.Vector3(side * 0.38, -fwH * 0.62, 0.28),
      new THREE.Vector3(-side * 0.14, -fwH * 0.60, 0.24),
    ]);
    const tie = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tieCurve, 14, 0.03, 8, false)), M.gold);
    const tassel = new THREE.Mesh(tasselLatheGeo, M.gold);
    tassel.position.set(-side * 0.14, -fwH * 0.60 - 0.36, 0.24);
    cg.add(tie, tassel);
    frenchWindowGroup.add(cg);
    swayCurtains.push({ obj: cg, side });
  });

  // 2. 华丽水晶枝形吊灯（在 H.createChandelier 基础上叠加水晶坠饰与金链花环）
  const chandelier = H.createChandelier(tracker, { radius: 1.72, candles: 10, withLight: true });
  chandelier.group.position.set(0, 5.18, -0.45);
  const dropGeo = tracker.geo(new THREE.OctahedronGeometry(0.09, 0));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const drop = new THREE.Mesh(dropGeo, M.crystal);
    drop.scale.set(0.7, 1.65, 0.7);
    drop.position.set(Math.cos(a) * 1.68, -0.26 - (i % 2) * 0.14, Math.sin(a) * 1.68);
    chandelier.group.add(drop);
  }
  const centerPrism = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), M.crystal);
  centerPrism.scale.set(0.85, 1.75, 0.85);
  centerPrism.position.y = -0.68;
  chandelier.group.add(centerPrism);
  group.add(chandelier.group);

  // 3. 左侧核心壁炉区 (X = -5.4, Z = -4.7)
  const fireplace = H.createFireplace(tracker, { width: 3.05, height: 2.52, color: 0xeef2f8 });
  fireplace.group.position.set(-5.4, 0, -4.7);
  group.add(fireplace.group);

  // 壁炉精雕雪瓷扩展装饰：大理石炉台、金饰浮雕、防火星铁艺屏风、火钳架与毛绒暖垫
  const hearthSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.85, 0.12, 1.42)), marbleMat);
  hearthSlab.position.set(-5.4, 0.06, -4.22);
  hearthSlab.receiveShadow = true;
  const mantelGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.52, 0.07, 1.02)), M.gold);
  mantelGoldTrim.position.set(-5.4, 2.38, -4.68);
  const mantelFrieze = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.04, 8, 16)), M.gold);
  mantelFrieze.position.set(-5.4, 2.15, -4.24);
  group.add(hearthSlab, mantelGoldTrim, mantelFrieze);

  // 壁炉防火星黄铜纱屏
  const screenFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.92, 0.05)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2a1e,
    roughness: 0.4,
    metalness: 0.78,
    transparent: true,
    opacity: 0.42,
  })));
  screenFrame.position.set(-5.4, 0.56, -4.08);
  group.add(screenFrame);

  // 壁炉前毛绒暖垫与黄铜火钳架 + 桦木柴火篮
  const hearthRug = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.15, 1.22, 0.04, 24)), M.velvetCream);
  hearthRug.scale.set(1.45, 1.0, 0.75);
  hearthRug.position.set(-5.4, 0.025, -2.95);
  hearthRug.receiveShadow = true;
  group.add(hearthRug);

  const toolStand = new THREE.Group();
  toolStand.position.set(-3.75, 0, -4.15);
  const tsBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 12)), M.brass);
  tsBase.position.y = 0.04;
  const tsPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 0.98, 8)), M.brass);
  tsPole.position.y = 0.52;
  const tsRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.1, 0.02, 8, 14)), M.gold);
  tsRing.position.y = 0.98;
  toolStand.add(tsBase, tsPole, tsRing);
  const toolGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.78, 6));
  [-0.08, 0.0, 0.08].forEach((tx, idx) => {
    const tool = new THREE.Mesh(toolGeo, M.brass);
    tool.position.set(tx, 0.48, idx === 1 ? 0.06 : -0.04);
    toolStand.add(tool);
  });
  group.add(toolStand);

  // 壁炉西侧黄铜雕花桦木柴火篮（与东侧火钳架左右呼应）
  const logBasket = new THREE.Group();
  logBasket.position.set(-7.05, 0, -4.16);
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.22, 0.36, 12, 1, true)), M.brass);
  basketRim.position.y = 0.18;
  const birchMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.84 }));
  const birchGeo = tracker.geo(new THREE.CylinderGeometry(0.045, 0.05, 0.44, 7));
  for (let l = 0; l < 5; l++) {
    const lg = new THREE.Mesh(birchGeo, birchMat);
    lg.rotation.z = Math.PI * 0.48 + (l - 2) * 0.09;
    lg.position.set((l - 2) * 0.04, 0.22 + (l % 2) * 0.07, (l % 3 - 1) * 0.06);
    logBasket.add(lg);
  }
  logBasket.add(basketRim);
  group.add(logBasket);

  // 壁炉台面（Y = 2.65）陈设：巴洛克拱形鎏金座钟、车花曲臂黄铜烛台、双瓷玫瑰花瓶
  const mantelY = 2.65;
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-5.4, mantelY, -4.55);
  const clockPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.10, 0.38)), M.gold);
  clockPlinth.position.y = 0.05;
  const clockBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.68, 0.30)), M.gold);
  clockBody.position.y = 0.42;
  const clockCrown = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), M.gold);
  clockCrown.position.y = 0.74;
  const clockFinial = new THREE.Mesh(makeLatheGeo([[0.03, 0], [0.055, 0.05], [0.025, 0.11], [0.005, 0.16]], 10), M.gold);
  clockFinial.position.y = 0.96;
  const clockBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 24)), M.brass);
  clockBezel.position.set(0, 0.44, 0.16);
  const dialMat = tracker.mat(new THREE.MeshStandardMaterial({ map: worldTex.clockFace(), roughness: 0.25 }));
  const dial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.23, 24)), dialMat);
  dial.position.set(0, 0.44, 0.168);
  const clockHandH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.02, 0.13, 0.01)), M.mahogany);
  clockHandH.position.set(0, 0.44, 0.178);
  const clockHandM = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.18, 0.01)), M.mahogany);
  clockHandM.position.set(0, 0.44, 0.184);
  clockGroup.add(clockPlinth, clockBody, clockCrown, clockFinial, clockBezel, dial, clockHandH, clockHandM);
  group.add(clockGroup);

  // 壁炉双支车花曲臂黄铜烛台 + 双瓷多瓣玫瑰花瓶
  const mantelFlames = [];
  const candleFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe28a }));
  const candleHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffcf70,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const candStemGeo = makeLatheGeo([
    [0.12, 0.0], [0.11, 0.04], [0.055, 0.10], [0.085, 0.20], [0.036, 0.30], [0.062, 0.38], [0.042, 0.44],
  ], 14);
  [-6.48, -4.32].forEach((cx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, mantelY, -4.56);
    cg.add(new THREE.Mesh(candStemGeo, M.brass));
    [-1, 1].forEach((s) => {
      const armC = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.34, 0),
        new THREE.Vector3(s * 0.09, 0.28, 0),
        new THREE.Vector3(s * 0.16, 0.34, 0),
        new THREE.Vector3(s * 0.16, 0.39, 0),
      ]);
      cg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armC, 12, 0.014, 6, false)), M.gold));
    });
    [-0.16, 0, 0.16].forEach((ox) => {
      const cupY = ox === 0 ? 0.45 : 0.39;
      const bobeche = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.028, 0.022, 10)), M.gold);
      bobeche.position.set(ox, cupY, 0);
      const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.026, 0.2, 8)), M.velvetCream);
      wax.position.set(ox, cupY + 0.10, 0);
      const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.1, 6)), candleFlameMat);
      fl.position.set(ox, cupY + 0.25, 0);
      const halo = new THREE.Sprite(candleHaloMat);
      halo.position.set(ox, cupY + 0.25, 0);
      halo.scale.set(0.45, 0.45, 1);
      cg.add(bobeche, wax, fl, halo);
      mantelFlames.push(fl);
    });
    group.add(cg);
  });

  // 车花描金骨瓷花瓶 + 真实多瓣雕塑绯红粉白玫瑰花束（彻底消灭球体假花！）
  const mantelVaseGeo = makeLatheGeo([
    [0.082, 0.0], [0.095, 0.025], [0.068, 0.06], [0.138, 0.15],
    [0.142, 0.22], [0.072, 0.30], [0.105, 0.36], [0.095, 0.37],
  ], 18);
  [-6.0, -4.8].forEach((vx, idx) => {
    const vg = new THREE.Group();
    vg.position.set(vx, mantelY, -4.62);
    vg.add(new THREE.Mesh(mantelVaseGeo, M.china));
    const vRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.10, 0.01, 6, 18)), M.gold);
    vRim.rotation.x = Math.PI * 0.5;
    vRim.position.y = 0.36;
    vg.add(vRim);
    for (let li = 0; li < 6; li++) {
      const a = (li / 6) * Math.PI * 2;
      const lf = new THREE.Mesh(sculptedLeafGeo, hedgeMat);
      lf.scale.setScalar(0.85);
      lf.position.set(Math.cos(a) * 0.06, 0.36, Math.sin(a) * 0.06);
      lf.rotation.order = 'YXZ';
      lf.rotation.y = -a + Math.PI * 0.5;
      lf.rotation.x = 0.92;
      vg.add(lf);
    }
    for (let r = 0; r < 5; r++) {
      const a = (r / 5) * Math.PI * 2 + idx * 0.4;
      const rad = r === 0 ? 0.01 : 0.085;
      const hy = r === 0 ? 0.50 : 0.43 + (r % 2) * 0.04;
      const stC = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.33, 0),
        new THREE.Vector3(Math.cos(a) * rad * 0.6, 0.39, Math.sin(a) * rad * 0.6),
        new THREE.Vector3(Math.cos(a) * rad, hy, Math.sin(a) * rad)
      );
      vg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stC, 8, 0.007, 5, false)), hedgeMat));
      const rose = buildSculptedRoseHead((r + idx) % 2 === 0 ? roseBloomMat : blushBloomMat, 0.85);
      rose.position.set(Math.cos(a) * rad, hy, Math.sin(a) * rad);
      rose.rotation.set(Math.sin(a) * 0.32, a, -Math.cos(a) * 0.32);
      vg.add(rose);
    }
    group.add(vg);
  });

  // 壁炉上方：维斯特利亚家族三姐妹暖光油画 + 多层巴洛克镀金倒角镂空雕框 + 衬边 + 冠徽 + 弧臂画灯
  const paintingGroup = new THREE.Group();
  paintingGroup.position.set(-5.4, 4.58, BACK_Z + 0.14);
  const outerFrame = new THREE.Mesh(makeBeveledFrameGeo(2.44, 2.08, 0.17, 0.075, 0.03), M.gold);
  const innerMatting = new THREE.Mesh(makeBeveledFrameGeo(2.12, 1.76, 0.065, 0.038, 0.012), M.velvetCream);
  innerMatting.position.z = 0.025;
  const pTopCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.15, 0)), M.gold);
  pTopCrest.scale.set(1.65, 0.9, 0.42);
  pTopCrest.position.set(0, 1.12, 0.085);
  for (const s of [-1, 1]) {
    const pVol = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.13, 0.032, 8, 16, Math.PI * 1.4)), M.gold);
    pVol.position.set(s * 0.28, 1.07, 0.08);
    pVol.rotation.z = s * 0.65;
    paintingGroup.add(pVol);
  }
  [[-1.12, -0.94], [1.12, -0.94], [-1.12, 0.94], [1.12, 0.94]].forEach(([rx, ry]) => {
    const r = new THREE.Mesh(bossPinGeo, M.gold);
    r.scale.setScalar(2.0);
    r.position.set(rx, ry, 0.11);
    paintingGroup.add(r);
  });
  const canvasMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.portraitCanvas(7),
    roughness: 0.52,
    metalness: 0.05,
  })), null, 'tapestry', { normalScale: 0.18, useRoughness: false });
  const artPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.02, 1.66)), canvasMat);
  artPlane.position.z = 0.032;
  const picLampBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.90, 10)), M.brass);
  picLampBar.rotation.z = Math.PI * 0.5;
  picLampBar.position.set(0, 1.24, 0.30);
  [-0.28, 0.28].forEach((ax) => {
    const ac = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ax, 1.02, 0.04),
      new THREE.Vector3(ax, 1.28, 0.16),
      new THREE.Vector3(ax, 1.24, 0.30),
    ]);
    paintingGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ac, 10, 0.014, 6, false)), M.brass));
  });
  paintingGroup.add(outerFrame, innerMatting, pTopCrest, artPlane, picLampBar);
  group.add(paintingGroup);

  // 4. 中央茶歇会客区（路易十五车花雕腿弧形酒红与雾蓝天鹅绒沙发 + 车花蕾丝圆茶几 + 三层点心塔 + 倾倒红茶具 + 爱丽丝涂鸦日记）
  const sofaLegLathe = makeLatheGeo([
    [0.026, 0.0], [0.038, 0.05], [0.028, 0.12], [0.048, 0.24], [0.056, 0.32], [0.046, 0.36],
  ], 12);
  function buildVelvetSofa({ width = 3.1, fabricMat = M.velvetRed, isArmchair = false }) {
    const sg = new THREE.Group();
    const depth = isArmchair ? 1.02 : 1.08;
    // 路易十五雕花鎏金车花腿
    [-width * 0.44, width * 0.44].forEach((lx) => {
      [-depth * 0.38, depth * 0.38].forEach((lz) => {
        const leg = new THREE.Mesh(sofaLegLathe, M.gold);
        leg.position.set(lx, 0, lz);
        sg.add(leg);
      });
    });
    // 木金底座围边与雕花中徽
    const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, 0.14, depth)), M.gold);
    apron.position.y = 0.38;
    const apronBadge = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.08, 0)), M.gold);
    apronBadge.scale.set(1.6, 0.7, 0.35);
    apronBadge.position.set(0, 0.37, depth * 0.5 + 0.02);
    // 丰厚天鹅绒座垫
    const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.16, 0.28, depth - 0.12)), fabricMat);
    seat.position.set(0, 0.56, 0.04);
    seat.castShadow = true;
    seat.receiveShadow = true;
    // 弧顶软包靠背 + 巴洛克镀金雕花拱脊与贝壳冠徽
    const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - 0.1, 0.92, 0.26)), fabricMat);
    back.position.set(0, 1.04, -depth * 0.38);
    back.castShadow = true;
    const crownArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 0.34, 0.06, 10, 24, Math.PI)), M.gold);
    crownArch.scale.set(1.3, 0.38, 1.0);
    crownArch.position.set(0, 1.44, -depth * 0.36);
    const backCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), M.gold);
    backCrest.scale.set(1.5, 0.85, 0.42);
    backCrest.position.set(0, 1.44 + width * 0.34 * 0.38 + 0.07, -depth * 0.34);
    sg.add(apron, apronBadge, seat, back, crownArch, backCrest);

    // 两侧卷曲扶手
    [-1, 1].forEach((s) => {
      const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, depth - 0.1, 12)), fabricMat);
      arm.rotation.x = Math.PI * 0.5;
      arm.position.set(s * (width * 0.46), 0.78, 0.02);
      const trim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.13, 0.022, 8, 16)), M.gold);
      trim.position.set(s * (width * 0.46), 0.78, depth * 0.46);
      sg.add(arm, trim);
    });
    const shawl = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width * 0.42, 0.38, 0.3)), M.lace);
    shawl.position.set(0, 1.38, -depth * 0.36);
    sg.add(shawl);

    const pillowCols = isArmchair ? [M.velvetCream] : [M.velvetBlue, M.velvetCream, M.velvetBlue];
    pillowCols.forEach((pMat, idx) => {
      const px = isArmchair ? 0.1 : (idx - 1) * (width * 0.28);
      const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.42, 0.16)), pMat);
      pil.position.set(px, 0.88, -depth * 0.16);
      pil.rotation.set(-0.22, (idx - 1) * 0.16, (idx - 1) * 0.08);
      sg.add(pil);
    });
    return sg;
  }

  // 主酒红贵族长沙发 + 西侧雾蓝高背扶手椅 + 东侧奶油丝绒单人椅
  const mainSofa = buildVelvetSofa({ width: 3.15, fabricMat: M.velvetRed, isArmchair: false });
  mainSofa.position.set(2.6, 0, -2.62);
  group.add(mainSofa);

  const blueChair = buildVelvetSofa({ width: 1.38, fabricMat: M.velvetBlue, isArmchair: true });
  blueChair.position.set(-2.68, 0, -2.78);
  blueChair.rotation.y = 0.54;
  group.add(blueChair);

  const creamChair = buildVelvetSofa({ width: 1.36, fabricMat: M.velvetCream, isArmchair: true });
  creamChair.position.set(5.25, 0, -2.65);
  creamChair.rotation.y = -0.52;
  group.add(creamChair);

  const footstool = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.32, 0.34, 18)), M.velvetBlue);
  footstool.position.set(-1.95, 0.2, -1.95);
  const fsTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.025, 8, 18)), M.gold);
  fsTrim.rotation.x = Math.PI * 0.5;
  fsTrim.position.set(-1.95, 0.36, -1.95);
  group.add(footstool, fsTrim);

  // 凡尔赛车花弧腿蕾丝椭圆茶几 (中心 X = 2.6, Z = -0.35, 台面高 Y = 0.78)
  const teaTableGroup = new THREE.Group();
  teaTableGroup.position.set(2.6, 0, -0.35);
  group.add(teaTableGroup);

  const TABLE_Y = 0.78;
  // 车花古典胡桃木大瓶立柱 + 四只巴洛克卷爪弧腿
  const ttPedestal = new THREE.Mesh(makeLatheGeo([
    [0.24, 0.14], [0.28, 0.22], [0.16, 0.32], [0.26, 0.45], [0.22, 0.58], [0.14, 0.68], [0.26, 0.74],
  ], 20), M.walnut);
  const ttGoldWaist = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.262, 0.022, 8, 22)), M.gold);
  ttGoldWaist.rotation.x = Math.PI * 0.5;
  ttGoldWaist.position.y = 0.45;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const lc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.20, 0.24, Math.sin(a) * 0.20),
      new THREE.Vector3(Math.cos(a) * 0.48, 0.20, Math.sin(a) * 0.48),
      new THREE.Vector3(Math.cos(a) * 0.72, 0.07, Math.sin(a) * 0.72),
      new THREE.Vector3(Math.cos(a) * 0.84, 0.035, Math.sin(a) * 0.84),
    ]);
    teaTableGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lc, 14, 0.052, 8, false)), M.walnut));
    const claw = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.056, 10, 10)), M.gold);
    claw.scale.set(1.1, 0.65, 1.1);
    claw.position.set(Math.cos(a) * 0.84, 0.03, Math.sin(a) * 0.84);
    teaTableGroup.add(claw);
  }
  const ttTopWood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.0, 1.0, 0.08, 32)), M.walnut);
  ttTopWood.scale.set(1.38, 1.0, 0.9);
  ttTopWood.position.y = TABLE_Y - 0.04;
  // 蕾丝刺绣白桌布与多褶波浪花边垂裙
  const { tex: laceTex } = makeCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#fffdf8';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e7d7b8';
    c.lineWidth = 3;
    c.beginPath(); c.arc(w * 0.5, h * 0.5, 108, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#f0c975';
    c.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      c.beginPath();
      c.arc(w * 0.5 + Math.cos(a) * 114, h * 0.5 + Math.sin(a) * 114, 12, 0, Math.PI * 2);
      c.stroke();
    }
  });
  const laceClothMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ map: laceTex, roughness: 0.84 })), laceTex, 'tapestry', { rx: 2, ry: 2, normalScale: 0.34 });
  const ttCloth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.015, 1.015, 0.025, 36)), laceClothMat);
  ttCloth.scale.set(1.38, 1.0, 0.9);
  ttCloth.position.y = TABLE_Y + 0.005;
  // 顶点雕塑波浪褶皱蕾丝垂裙
  const skirtGeo = new THREE.CylinderGeometry(1.01, 1.08, 0.36, 48, 8, true);
  const skPos = skirtGeo.attributes.position;
  for (let i = 0; i < skPos.count; i++) {
    const sx = skPos.getX(i), sy = skPos.getY(i), sz = skPos.getZ(i);
    const downT = 0.5 - sy / 0.36;
    const ang = Math.atan2(sz, sx);
    const rWave = 1.0 + Math.sin(ang * 18.0) * 0.036 * downT;
    skPos.setXYZ(i, sx * rWave, sy, sz * rWave);
  }
  skPos.needsUpdate = true;
  skirtGeo.computeVertexNormals();
  const ttSkirt = new THREE.Mesh(tracker.geo(skirtGeo), M.lace);
  ttSkirt.scale.set(1.38, 1.0, 0.9);
  ttSkirt.position.y = TABLE_Y - 0.17;
  teaTableGroup.add(ttPedestal, ttGoldWaist, ttTopWood, ttCloth, ttSkirt);

  // (4a) 车花银质三层英式点心塔（司康、草莓塔、马卡龙层层叠放）
  const standGroup = new THREE.Group();
  standGroup.position.set(0.08, TABLE_Y + 0.018, -0.18);
  const standPole = new THREE.Mesh(makeLatheGeo([
    [0.095, 0.0], [0.085, 0.028], [0.032, 0.06], [0.026, 0.28], [0.042, 0.31], [0.022, 0.50], [0.036, 0.53], [0.018, 0.68],
  ], 14), M.silver);
  const standRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.06, 0.014, 8, 16)), M.silver);
  standRing.position.y = 0.72;
  standGroup.add(standPole, standRing);

  const sconeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.75 }));
  const berryMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.32 }));
  const creamMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.5 }));
  const macCols = [0xf9a8d4, 0x86efac, 0xfde047, 0xc4b5fd, 0xfdba74];

  const sconeGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.062, 0.05, 10));
  const jamGeo = tracker.geo(new THREE.SphereGeometry(0.026, 7, 7));
  const crustGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.038, 0.035, 10));
  const tartTopGeo = tracker.geo(new THREE.SphereGeometry(0.032, 8, 8));
  const macGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 12));

  [
    { y: 0.08, r: 0.27, type: 'scone' },
    { y: 0.31, r: 0.21, type: 'tart' },
    { y: 0.52, r: 0.15, type: 'macaron' },
  ].forEach((tier) => {
    const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tier.r, tier.r * 0.85, 0.024, 20)), M.silver);
    plate.position.y = tier.y;
    standGroup.add(plate);
    const items = tier.type === 'macaron' ? 5 : 6;
    for (let k = 0; k < items; k++) {
      const a = (k / items) * Math.PI * 2 + tier.y;
      const rad = tier.r * 0.62;
      const ix = Math.cos(a) * rad, iz = Math.sin(a) * rad;
      if (tier.type === 'scone') {
        const sc = new THREE.Mesh(sconeGeo, sconeMat);
        sc.position.set(ix, tier.y + 0.036, iz);
        const jam = new THREE.Mesh(jamGeo, berryMat);
        jam.position.set(ix, tier.y + 0.065, iz);
        standGroup.add(sc, jam);
      } else if (tier.type === 'tart') {
        const crust = new THREE.Mesh(crustGeo, sconeMat);
        crust.position.set(ix, tier.y + 0.028, iz);
        const top = new THREE.Mesh(tartTopGeo, k % 2 === 0 ? berryMat : creamMat);
        top.position.set(ix, tier.y + 0.052, iz);
        standGroup.add(crust, top);
      } else {
        const mcMat = tracker.mat(new THREE.MeshStandardMaterial({ color: macCols[k % macCols.length], roughness: 0.45 }));
        const mac = new THREE.Mesh(macGeo, mcMat);
        mac.position.set(ix, tier.y + 0.028, iz);
        standGroup.add(mac);
      }
    }
  });
  teaTableGroup.add(standGroup);

  // (4b) 精雕车花鎏金骨瓷红茶壶（天鹅颈壶嘴 + 卷耳柄，支持倾倒微动 + 琥珀茶流）与三只车花骨瓷茶杯
  const teaSetGroup = new THREE.Group();
  teaSetGroup.position.set(-0.68, TABLE_Y + 0.018, 0.14);
  teaTableGroup.add(teaSetGroup);

  const teapotPivot = new THREE.Group();
  teapotPivot.position.set(0, 0, 0);
  const potBody = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.0], [0.095, 0.0], [0.086, 0.022], [0.162, 0.095], [0.172, 0.158],
    [0.135, 0.228], [0.088, 0.268], [0.102, 0.285], [0.088, 0.292],
  ], 22), M.china);
  const potBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.171, 0.01, 8, 24)), M.gold);
  potBand.rotation.x = Math.PI * 0.5;
  potBand.position.y = 0.158;
  const potLid = new THREE.Mesh(makeLatheGeo([
    [0.088, 0.286], [0.076, 0.318], [0.038, 0.338], [0.004, 0.344],
  ], 18), M.china);
  const potKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 10, 10)), M.gold);
  potKnob.position.y = 0.362;
  const tpSpoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.132, 0.092, 0), new THREE.Vector3(0.205, 0.128, 0),
    new THREE.Vector3(0.228, 0.222, 0), new THREE.Vector3(0.268, 0.275, 0),
  ]);
  const potSpout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tpSpoutCurve, 16, 0.018, 8, false)), M.china);
  const tpHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.095, 0.255, 0), new THREE.Vector3(-0.208, 0.268, 0),
    new THREE.Vector3(-0.236, 0.175, 0), new THREE.Vector3(-0.185, 0.092, 0), new THREE.Vector3(-0.125, 0.082, 0),
  ]);
  const potHandle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tpHandleCurve, 18, 0.014, 8, false)), M.gold);
  teapotPivot.add(potBody, potBand, potLid, potKnob, potSpout, potHandle);
  teaSetGroup.add(teapotPivot);

  // 倾倒时的半透明琥珀茶水弧线
  const teaStreamMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const teaStream = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.022, 0.36, 8)), teaStreamMat);
  teaStream.position.set(0.32, 0.23, 0.08);
  teaStream.rotation.z = 0.22;
  teaSetGroup.add(teaStream);

  // 茶杯琥珀茶汤波纹自定义 Shader
  const teaLiquidMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uRipple: { value: 0.0 },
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
      uniform float uRipple;
      varying vec2 vUv;
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        vec3 teaCol = mix(vec3(0.84, 0.42, 0.08), vec3(0.45, 0.16, 0.04), r * 0.85);
        float ring = sin(r * 26.0 - uTime * 7.5) * 0.5 + 0.5;
        float glow = ring * uRipple * (1.0 - r);
        teaCol += vec3(1.0, 0.86, 0.45) * (0.14 + glow * 0.65);
        gl_FragColor = vec4(teaCol, 1.0);
      }
    `,
  }));

  // 三只车花骨瓷茶杯与雕花杯碟（对应三姐妹：碧翠丝、希尔维亚、爱丽丝）
  const saucerLatheGeo = makeLatheGeo([
    [0.004, 0.0], [0.062, 0.0], [0.112, 0.018], [0.118, 0.024], [0.056, 0.008], [0.004, 0.008],
  ], 18);
  const cupLatheGeo = makeLatheGeo([
    [0.004, 0.010], [0.044, 0.010], [0.052, 0.032], [0.068, 0.082], [0.074, 0.110], [0.066, 0.110],
  ], 18);
  const cupCoords = [
    [0.36, 0.12],
    [0.08, 0.36],
    [-0.24, 0.34],
  ];
  cupCoords.forEach(([cx, cz]) => {
    const saucer = new THREE.Mesh(saucerLatheGeo, M.china);
    saucer.position.set(cx, 0, cz);
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.007, 6, 18)), M.gold);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(cx, 0.022, cz);
    const cup = new THREE.Mesh(cupLatheGeo, M.china);
    cup.position.set(cx, 0, cz);
    const cupGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.071, 0.005, 6, 18)), M.gold);
    cupGold.rotation.x = Math.PI * 0.5;
    cupGold.position.set(cx, 0.109, cz);
    const cupEar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.006, 6, 12)), M.gold);
    cupEar.position.set(cx + 0.072, 0.068, cz);
    const teaDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.06, 16)), teaLiquidMat);
    teaDisc.rotation.x = -Math.PI * 0.5;
    teaDisc.position.set(cx, 0.098, cz);
    teaSetGroup.add(saucer, rim, cup, cupGold, cupEar, teaDisc);
  });

  // 茶台专属暖金柔光晕与动态点光源
  const teaGlowHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd98a,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const teaGlowHalo = new THREE.Sprite(teaGlowHaloMat);
  teaGlowHalo.position.set(-0.52, TABLE_Y + 0.48, 0.24);
  teaGlowHalo.scale.set(1.85, 1.45, 1);
  teaTableGroup.add(teaGlowHalo);

  const teaLight = new THREE.PointLight(0xffcf70, 1.35, 8.5, 1.8);
  teaLight.position.set(2.15, TABLE_Y + 0.72, -0.15);
  group.add(teaLight);

  // (4c) 茶几东侧摊开的妹妹爱丽丝涂鸦日记本（4 页真实动态重绘 Canvas + 翻页动画 + 蜡笔）
  const bookGroup = new THREE.Group();
  bookGroup.position.set(0.88, TABLE_Y + 0.025, 0.28);
  bookGroup.rotation.y = -0.34;
  teaTableGroup.add(bookGroup);

  const bookCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.028, 0.38)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    roughness: 0.65,
  })));
  bookGroup.add(bookCover);

  // 动态涂鸦画布（每次互动真实切换画页内容）
  const sketchCanvas = document.createElement('canvas');
  sketchCanvas.width = 512;
  sketchCanvas.height = 320;
  const sketchCtx = sketchCanvas.getContext('2d');
  const sketchTex = tracker.tex(new THREE.CanvasTexture(sketchCanvas));
  if ('SRGBColorSpace' in THREE) sketchTex.colorSpace = THREE.SRGBColorSpace;

  function drawAlicePage(pageIdx) {
    const c = sketchCtx;
    const w = 512, h = 320;
    c.fillStyle = '#fffdf4';
    c.fillRect(0, 0, w, h);
    // 书页中缝阴影与红蓝作业横线
    const crease = c.createLinearGradient(w * 0.46, 0, w * 0.54, 0);
    crease.addColorStop(0, 'rgba(120,85,50,0)');
    crease.addColorStop(0.5, 'rgba(120,85,50,0.28)');
    crease.addColorStop(1, 'rgba(120,85,50,0)');
    c.fillStyle = crease;
    c.fillRect(w * 0.46, 0, w * 0.08, h);
    c.strokeStyle = 'rgba(147,197,253,0.35)';
    c.lineWidth = 2;
    for (let y = 52; y < h - 24; y += 28) {
      c.beginPath(); c.moveTo(20, y); c.lineTo(w - 20, y); c.stroke();
    }
    c.fillStyle = '#db2777';
    c.font = 'bold 24px "Microsoft YaHei", sans-serif';
    c.textAlign = 'center';
    if (pageIdx === 0) {
      c.fillText('★ 三姐妹喝红茶 ★', 128, 42);
      c.fillText('草莓司康 NO.1!', 384, 42);
      // 三个歪歪扭扭的小人头像
      [68, 128, 188].forEach((x, i) => {
        c.fillStyle = i === 1 ? '#bae6fd' : i === 0 ? '#fde047' : '#fda4af';
        c.beginPath(); c.arc(x, 140, 26, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#334155'; c.lineWidth = 3; c.stroke();
        c.fillStyle = '#1e293b';
        c.fillRect(x - 10, 134, 5, 5); c.fillRect(x + 6, 134, 5, 5);
      });
      // 右页超大红茶杯
      c.fillStyle = '#f59e0b';
      c.beginPath(); c.arc(384, 185, 56, 0, Math.PI); c.fill();
      c.strokeStyle = '#92400e'; c.lineWidth = 5; c.stroke();
    } else if (pageIdx === 1) {
      c.fillText('雪人希尔维亚！', 128, 42);
      c.fillText('冰冰凉凉姐姐', 384, 42);
      c.fillStyle = '#e0f2fe';
      c.beginPath(); c.arc(128, 215, 52, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(128, 132, 36, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#38bdf8'; c.lineWidth = 4; c.stroke();
      c.fillStyle = '#2563eb';
      c.fillRect(102, 92, 52, 12);
      // 右页大雪花
      c.strokeStyle = '#60a5fa'; c.lineWidth = 6;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        c.beginPath(); c.moveTo(384, 175); c.lineTo(384 + Math.cos(a) * 68, 175 + Math.sin(a) * 68); c.stroke();
      }
    } else if (pageIdx === 2) {
      c.fillText('秘密：偷吃计划', 128, 42);
      c.fillText('糟糕！被抓包啦！', 384, 42);
      // 堆成山的司康
      for (let i = 0; i < 5; i++) {
        c.fillStyle = '#d97706';
        c.beginPath(); c.ellipse(80 + i * 26, 220 - (i % 3) * 32, 24, 14, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#e11d48';
        c.beginPath(); c.arc(80 + i * 26, 206 - (i % 3) * 32, 8, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = '#ef4444';
      c.font = 'bold 74px Georgia, serif';
      c.fillText('?!', 384, 200);
    } else {
      c.fillText('玫瑰花园大冒险', 128, 42);
      c.fillText('金闪闪大竖琴♪', 384, 42);
      // 涂鸦太阳与玫瑰
      c.fillStyle = '#facc15';
      c.beginPath(); c.arc(76, 108, 28, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#e11d48';
      c.beginPath(); c.arc(146, 195, 34, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#16a34a'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(146, 229); c.lineTo(146, 286); c.stroke();
      c.strokeStyle = '#eab308'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(336, 260); c.lineTo(336, 98); c.quadraticCurveTo(430, 128, 426, 260); c.closePath(); c.stroke();
    }
    sketchTex.needsUpdate = true;
  }
  drawAlicePage(0);

  const bookPageMat = tracker.mat(new THREE.MeshStandardMaterial({ map: sketchTex, roughness: 0.78 }));
  const bookPages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.51, 0.022, 0.34)), bookPageMat);
  bookPages.position.y = 0.022;
  bookGroup.add(bookPages);

  // 翻页动画用独立活动书页
  const flipPivot = new THREE.Group();
  flipPivot.position.set(0, 0.036, 0);
  const flipLeaf = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.24, 0.33)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffef5,
    roughness: 0.72,
    side: THREE.DoubleSide,
  })));
  flipLeaf.rotation.x = -Math.PI * 0.5;
  flipLeaf.position.x = 0.12;
  flipPivot.add(flipLeaf);
  flipPivot.visible = false;
  bookGroup.add(flipPivot);

  // 蝴蝶结书签 + 五支彩色蜡笔散落在日记旁
  const ribbonMark = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.01, 0.44)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfb7185 })));
  ribbonMark.position.set(0.02, 0.036, 0.04);
  bookGroup.add(ribbonMark);

  [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xc084fc].forEach((cc, i) => {
    const crayon = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: cc, roughness: 0.6 }))
    );
    crayon.rotation.z = Math.PI * 0.5;
    crayon.rotation.y = 0.35 + i * 0.42;
    crayon.position.set(0.32 + (i % 2) * 0.08, 0.018, -0.14 + i * 0.068);
    bookGroup.add(crayon);
  });

  // 5. 右侧艺术演奏角 (X = 8.8, Z = -3.2) — 贵族鎏金踏板竖琴 + 家族玫瑰纹章挂毯 + 古董书柜 + 留声机
  // (5a) 贵族书架 (X = 6.3, Z = -4.78)
  const parlorShelf = H.createBookshelf(tracker, { width: 2.15, height: 4.15, depth: 0.62 });
  parlorShelf.position.set(6.3, 0, -4.78);
  group.add(parlorShelf);
  // 书架顶部黄铜地球仪与装饰瓷罐
  const miniGlobe = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 14, 12)), M.velvetBlue);
  miniGlobe.position.set(5.92, 4.5, -4.72);
  const miniGlobeRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.27, 0.022, 8, 20)), M.gold);
  miniGlobeRing.position.copy(miniGlobe.position);
  miniGlobeRing.rotation.z = 0.4;
  group.add(miniGlobe, miniGlobeRing);

  // (5b) 维斯特利亚家族玫瑰纹章挂毯（自定义 512×640 CanvasTexture，tracker.tex 托管）
  const { tex: tapestryTex } = makeCanvasTex(512, 640, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1e325c');
    bg.addColorStop(0.55, '#2b1c36');
    bg.addColorStop(1, '#5d192a');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 锦织金边与菱格底纹
    c.strokeStyle = 'rgba(232,199,118,0.22)';
    c.lineWidth = 2;
    for (let y = 40; y < h - 40; y += 44) {
      for (let x = 40; x < w - 40; x += 44) {
        c.beginPath();
        c.moveTo(x, y - 16); c.lineTo(x + 16, y); c.lineTo(x, y + 16); c.lineTo(x - 16, y);
        c.closePath(); c.stroke();
      }
    }
    c.strokeStyle = '#e8c776';
    c.lineWidth = 14;
    c.strokeRect(18, 18, w - 36, h - 36);
    c.lineWidth = 4;
    c.strokeRect(36, 36, w - 72, h - 72);

    // 中心徽章盾牌
    const cx = w * 0.5, cy = h * 0.48;
    c.fillStyle = '#0f2042';
    c.beginPath();
    c.moveTo(cx - 118, cy - 115);
    c.lineTo(cx + 118, cy - 115);
    c.lineTo(cx + 118, cy + 16);
    c.quadraticCurveTo(cx + 108, cy + 115, cx, cy + 156);
    c.quadraticCurveTo(cx - 108, cy + 115, cx - 118, cy + 16);
    c.closePath();
    c.fill();
    c.strokeStyle = '#f2d388';
    c.lineWidth = 10;
    c.stroke();

    // 盾面冰晶星辉与绯红白双生玫瑰
    c.strokeStyle = '#7dd3fc';
    c.lineWidth = 6;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.beginPath();
      c.moveTo(cx, cy - 14);
      c.lineTo(cx + Math.cos(a) * 86, cy - 14 + Math.sin(a) * 86);
      c.stroke();
    }
    // 绯红玫瑰主徽
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      c.fillStyle = p % 2 === 0 ? '#e11d48' : '#fda4af';
      c.beginPath();
      c.arc(cx + Math.cos(a) * 28, cy - 14 + Math.sin(a) * 28, 24, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#fff1f2';
    c.beginPath(); c.arc(cx, cy - 14, 18, 0, Math.PI * 2); c.fill();

    // 顶冠金星与底端家族铭文缎带
    c.fillStyle = '#f5d07a';
    c.beginPath();
    c.moveTo(cx - 58, cy - 142); c.lineTo(cx - 38, cy - 188); c.lineTo(cx - 14, cy - 156);
    c.lineTo(cx, cy - 202); c.lineTo(cx + 14, cy - 156); c.lineTo(cx + 38, cy - 188);
    c.lineTo(cx + 58, cy - 142); c.closePath(); c.fill();

    c.fillStyle = '#e8c776';
    c.fillRect(cx - 140, h - 108, 280, 42);
    c.fillStyle = '#241510';
    c.font = 'bold 24px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('HOUSE OF VESTERIA', cx, h - 87);
  });

  const tapestryGroup = new THREE.Group();
  tapestryGroup.position.set(9.1, 4.45, BACK_Z + 0.14);
  const tapMat = tracker.mat(new THREE.MeshStandardMaterial({ map: tapestryTex, roughness: 0.86 }));
  const tapCloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.45, 3.05)), tapMat);
  const tapRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.045, 2.9, 10)), M.gold);
  tapRod.rotation.z = Math.PI * 0.5;
  tapRod.position.set(0, 1.56, 0.04);
  const tapFringe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.14, 0.03)), M.gold);
  tapFringe.position.set(0, -1.58, 0.02);
  tapestryGroup.add(tapCloth, tapRod, tapFringe);
  group.add(tapestryGroup);

  // (5c) 贵族鎏金踏板竖琴 (X = 8.8, Z = -3.2) — 雕花金柱、弧形琴颈、16 根发光动态琴弦、琴凳与乐谱架
  const harpGroup = new THREE.Group();
  harpGroup.position.set(8.8, 0, -3.2);
  harpGroup.rotation.y = -0.38;
  group.add(harpGroup);

  // 竖琴雕花底座与 7 枚黄铜踏板
  const harpBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.54, 0.22, 10)), M.gold);
  harpBase.position.set(0, 0.11, 0);
  harpGroup.add(harpBase);
  for (let p = 0; p < 7; p++) {
    const a = -0.9 + (p / 6) * 1.8;
    const ped = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.03, 0.16)), M.brass);
    ped.position.set(Math.sin(a) * 0.48, 0.05, Math.cos(a) * 0.48);
    ped.rotation.y = a;
    harpGroup.add(ped);
  }
  // 竖琴前方鎏金凹槽立柱 + 顶冠天使卷草花饰
  const harpPillar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.095, 2.65, 14)), M.gold);
  harpPillar.position.set(0.46, 1.48, 0);
  harpPillar.castShadow = true;
  const harpCrown = new THREE.Mesh(tracker.geo(new THREE.TorusKnotGeometry(0.14, 0.038, 32, 8, 2, 3)), M.gold);
  harpCrown.position.set(0.46, 2.88, 0);
  harpGroup.add(harpPillar, harpCrown);

  // 竖琴倾斜共鸣音箱（奶油云杉木 + 金色花边）
  const soundboard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.24, 2.25, 12)), M.creamWood);
  soundboard.position.set(-0.22, 1.18, 0);
  soundboard.rotation.z = -0.34;
  const sbTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 2.15, 0.18)), M.gold);
  sbTrim.position.set(-0.14, 1.18, 0);
  sbTrim.rotation.z = -0.34;
  harpGroup.add(soundboard, sbTrim);

  // S 形优美弧线鎏金琴颈（TubeGeometry 精准连结立柱顶与共鸣箱顶）
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.46, 2.74, 0),
    new THREE.Vector3(0.18, 2.52, 0),
    new THREE.Vector3(-0.16, 2.38, 0),
    new THREE.Vector3(-0.56, 2.12, 0),
  ]);
  const harpNeck = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(neckCurve, 24, 0.065, 10, false)), M.gold);
  harpGroup.add(harpNeck);

  // 16 根独立可控的泛微光琴弦（逐根波光闪耀 + 真实横向振幅震动！）
  const harpStrings = [];
  for (let i = 0; i < 16; i++) {
    const t = (i + 0.5) / 16;
    const topPt = neckCurve.getPoint(t * 0.92);
    const botX = 0.32 - t * 0.72;
    const botY = 0.34 + t * 1.48;
    const len = Math.max(0.45, topPt.y - botY);
    const strMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: i % 5 === 0 ? 0xfda4af : 0xfff7d6,
      emissive: 0xfcd34d,
      emissiveIntensity: 0.26,
      roughness: 0.2,
      metalness: 0.75,
    }));
    const strMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, len, 6)), strMat);
    const baseX = (topPt.x + botX) * 0.5;
    strMesh.position.set(baseX, botY + len * 0.5, 0);
    harpGroup.add(strMesh);
    harpStrings.push({ mesh: strMesh, mat: strMat, baseX, energy: 0 });
  }

  // 竖琴高背红绒琴凳与镂空金乐谱架
  const harpStool = new THREE.Group();
  harpStool.position.set(7.72, 0, -2.85);
  const hsSeat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.3, 0.14, 16)), M.velvetRed);
  hsSeat.position.y = 0.62;
  const hsStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.18, 0.58, 10)), M.gold);
  hsStem.position.y = 0.29;
  harpStool.add(hsSeat, hsStem);
  group.add(harpStool);

  const musicStand = new THREE.Group();
  musicStand.position.set(9.82, 0, -2.65);
  musicStand.rotation.y = -0.62;
  const msPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.04, 1.25, 8)), M.brass);
  msPole.position.y = 0.62;
  const msBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 10)), M.brass);
  msBase.position.y = 0.03;
  const { tex: scoreTex } = makeCanvasTex(256, 192, (c, w, h) => {
    c.fillStyle = '#fffdf0'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#334155'; c.lineWidth = 1.5;
    for (let st = 0; st < 3; st++) {
      for (let l = 0; l < 5; l++) {
        const y = 26 + st * 54 + l * 7;
        c.beginPath(); c.moveTo(18, y); c.lineTo(w - 18, y); c.stroke();
      }
      for (let n = 0; n < 7; n++) {
        c.fillStyle = '#1e293b';
        c.beginPath();
        c.ellipse(36 + n * 29, 36 + st * 54 + ((n * 7 + st * 3) % 18) - 8, 5, 3.5, -0.3, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
  const msDesk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.44, 0.04)), M.gold);
  msDesk.position.set(0, 1.32, 0);
  msDesk.rotation.x = -0.38;
  const msSheet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.54, 0.38)), tracker.mat(new THREE.MeshStandardMaterial({ map: scoreTex, roughness: 0.7 })));
  msSheet.position.set(0, 1.33, 0.028);
  msSheet.rotation.x = -0.38;
  musicStand.add(msPole, msBase, msDesk, msSheet);
  group.add(musicStand);

  const harpLight = new THREE.PointLight(0xffe194, 1.5, 9.5, 1.7);
  harpLight.position.set(8.8, 3.55, -2.35);
  group.add(harpLight);

  // (5d) 角落复古车花雕柜黄铜大喇叭留声机 (X = 11.4, Z = -3.8)
  const gramGroup = new THREE.Group();
  gramGroup.position.set(11.4, 0, -3.8);
  gramGroup.rotation.y = -0.58;
  group.add(gramGroup);

  const gramFootGeo = makeLatheGeo([
    [0.036, 0.0], [0.08, 0.04], [0.092, 0.08], [0.062, 0.12], [0.075, 0.15],
  ], 12);
  [[-0.36, 0.36], [0.36, 0.36], [-0.36, -0.36], [0.36, -0.36]].forEach(([fx, fz]) => {
    const f = new THREE.Mesh(gramFootGeo, M.gold);
    f.position.set(fx, 0, fz);
    gramGroup.add(f);
  });
  const gramCab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.90, 0.86)), M.mahogany);
  gramCab.position.y = 0.58;
  gramCab.castShadow = true;
  const gramPanelFrame = new THREE.Mesh(makeBeveledFrameGeo(0.68, 0.68, 0.05, 0.022, 0.008), M.gold);
  gramPanelFrame.position.set(0, 0.58, 0.425);
  const gramCabTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.08, 0.96)), M.gold);
  gramCabTop.position.y = 1.05;
  const gramBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.24, 0.64)), M.walnut);
  gramBox.position.y = 1.21;
  gramGroup.add(gramCab, gramPanelFrame, gramCabTop, gramBox);

  // 黑胶唱片纹理（带细腻声纹环与绯红金心标签）
  const { tex: vinylTex } = makeCanvasTex(256, 256, (c, w, h) => {
    const cx = w * 0.5, cy = h * 0.5;
    c.fillStyle = '#111318';
    c.beginPath(); c.arc(cx, cy, 124, 0, Math.PI * 2); c.fill();
    for (let r = 46; r < 118; r += 6) {
      c.strokeStyle = r % 12 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)';
      c.lineWidth = 1.5;
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
    }
    c.fillStyle = '#9f1239';
    c.beginPath(); c.arc(cx, cy, 38, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#f2d388'; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#111827';
    c.beginPath(); c.arc(cx, cy, 6, 0, Math.PI * 2); c.fill();
  });
  const vinylDisc = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.24, 0.24, 0.018, 28)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: vinylTex, roughness: 0.24, metalness: 0.38 }))
  );
  vinylDisc.position.y = 1.34;
  gramGroup.add(vinylDisc);

  // 黄铜手摇曲柄与唱臂
  const crankPivot = new THREE.Group();
  crankPivot.position.set(0.34, 1.18, 0);
  const crankArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.03, 0.03)), M.brass);
  crankArm.position.x = 0.06;
  const crankKnob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.09, 8)), M.mahogany);
  crankKnob.rotation.z = Math.PI * 0.5;
  crankKnob.position.set(0.14, 0.06, 0);
  crankPivot.add(crankArm, crankKnob);
  gramGroup.add(crankPivot);

  const toneArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.34, 8)), M.brass);
  toneArm.rotation.z = Math.PI * 0.44;
  toneArm.position.set(-0.1, 1.44, -0.14);
  gramGroup.add(toneArm);

  // 真实旋转曲面 (LatheGeometry) 复古黄铜大喇叭花口
  const hornPivot = new THREE.Group();
  hornPivot.position.set(-0.22, 1.54, -0.2);
  const hornPts = [
    new THREE.Vector2(0.035, 0.0),
    new THREE.Vector2(0.055, 0.22),
    new THREE.Vector2(0.11, 0.45),
    new THREE.Vector2(0.24, 0.68),
    new THREE.Vector2(0.42, 0.84),
  ];
  const hornMesh = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(hornPts, 20)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe8bd5d, roughness: 0.22, metalness: 0.9, side: THREE.DoubleSide }))
  );
  hornMesh.rotation.set(0.95, 0, -0.45);
  hornPivot.add(hornMesh);
  gramGroup.add(hornPivot);

  // 留声机吐出的 4 枚立体暖金音波扩散环
  const soundRings = [];
  for (let i = 0; i < 4; i++) {
    const rMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const rMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.18, 0.24, 24)), rMat);
    rMesh.position.set(11.05, 1.98, -3.22);
    rMesh.rotation.y = -0.58;
    group.add(rMesh);
    soundRings.push({ mesh: rMesh, mat: rMat, phase: i * 0.25 });
  }

  // 6. 墙面四盏巴洛克卷臂鎏金郁金香玻璃壁灯 + 室内辅助暖光补光
  const sconceGlows = [];
  const pSconcePlateGeo = makeLatheGeo([
    [0.01, -0.19], [0.09, -0.14], [0.135, -0.02], [0.135, 0.06], [0.085, 0.16], [0.01, 0.20],
  ], 14);
  const pSconceShadeGeo = makeLatheGeo([
    [0.04, 0.0], [0.056, 0.05], [0.098, 0.13], [0.142, 0.23], [0.15, 0.26],
  ], 14);
  const pSconceArmGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0.02), new THREE.Vector3(0, -0.12, 0.12),
    new THREE.Vector3(0, -0.04, 0.20), new THREE.Vector3(0, 0.06, 0.22),
  ]), 12, 0.018, 8, false));
  const sconceCoords = [
    [-11.3, 4.1, BACK_Z + 0.22, 0],
    [-3.45, 4.1, BACK_Z + 0.22, 0],
    [3.45, 4.1, BACK_Z + 0.22, 0],
    [11.4, 4.1, BACK_Z + 0.22, 0],
  ];
  sconceCoords.forEach(([sx, sy, sz]) => {
    const sc = new THREE.Group();
    sc.position.set(sx, sy, sz);
    const backplate = new THREE.Mesh(pSconcePlateGeo, M.gold);
    backplate.scale.set(1.0, 1.0, 0.26);
    const arm = new THREE.Mesh(pSconceArmGeo, M.gold);
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffcf78,
      emissiveIntensity: 1.4,
      roughness: 0.15,
      side: THREE.DoubleSide,
    }));
    const shade = new THREE.Mesh(pSconceShadeGeo, bulbMat);
    shade.position.set(0, 0.06, 0.22);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd584,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.18, 0.24);
    halo.scale.set(1.25, 1.25, 1);
    sc.add(backplate, arm, shade, halo);
    group.add(sc);
    sconceGlows.push({ bulbMat, haloMat });
  });

  // 东西角落车花雪瓷镀金古典双耳大花盆与优雅弧枝玫瑰绿植（消灭圆锥假叶！）
  const cornerUrnGeo = makeLatheGeo([
    [0.24, 0.0], [0.27, 0.05], [0.16, 0.14], [0.34, 0.34], [0.36, 0.48], [0.28, 0.58], [0.35, 0.66], [0.31, 0.68],
  ], 20);
  [[-13.8, -4.1], [13.9, -4.1]].forEach(([px, pz], idx) => {
    const ug = new THREE.Group();
    ug.position.set(px, 0, pz);
    ug.add(new THREE.Mesh(cornerUrnGeo, M.porcelain));
    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.026, 8, 22)), M.gold);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.y = 0.65;
    ug.add(potRim);
    // 10 枝自然向外垂弧的真实叶片枝条 + 多瓣白粉玫瑰花朵
    for (let b = 0; b < 10; b++) {
      const a = (b / 10) * Math.PI * 2 + idx * 0.3;
      const rOut = 0.42 + (b % 3) * 0.16;
      const topY = 1.28 + (b % 3) * 0.20;
      const frondCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.08, 0.62, Math.sin(a) * 0.08),
        new THREE.Vector3(Math.cos(a) * rOut * 0.55, topY, Math.sin(a) * rOut * 0.55),
        new THREE.Vector3(Math.cos(a) * rOut, topY - 0.14, Math.sin(a) * rOut),
      ]);
      ug.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(frondCurve, 10, 0.015, 6, false)), hedgeMat));
      for (const tv of [0.42, 0.70, 0.96]) {
        const pt = frondCurve.getPoint(tv);
        const lf = new THREE.Mesh(sculptedLeafGeo, hedgeMat);
        lf.scale.setScalar(1.35);
        lf.position.copy(pt);
        lf.rotation.order = 'YXZ';
        lf.rotation.y = -a + Math.PI * 0.5;
        lf.rotation.x = 0.85 + tv * 0.4;
        ug.add(lf);
      }
      if (b % 2 === 0) {
        const tip = frondCurve.getPoint(0.92);
        const bloom = buildSculptedRoseHead(b % 4 === 0 ? roseBloomMat : blushBloomMat, 1.05);
        bloom.position.set(tip.x, tip.y + 0.05, tip.z);
        ug.add(bloom);
      }
    }
    group.add(ug);
  });

  // 暖阳室内主漫反射补光（随昼夜平滑调节色温）
  const parlorFillLight = new THREE.PointLight(0xffe7b8, 1.45, 22, 1.5);
  parlorFillLight.position.set(0.5, 4.6, 1.6);
  group.add(parlorFillLight);

  // ===========================================================================
  // 阶段三：高质量化 (Polish) — 三道丁达尔斜阳体积光 + 四套动态 3D 粒子系统
  // ===========================================================================

  // 1. 三道横扫茶几与地毯的斜阳丁达尔体积光束
  const sunShafts = [];
  [-1.95, 0.0, 1.95].forEach((sx, idx) => {
    const shaft = H.createVolumetricShaft(tracker, {
      topR: 0.72,
      botR: 1.92,
      height: 11.4,
      color: 0xffe8ba,
      opacity: 0.24,
    });
    shaft.mesh.position.set(sx + 0.65, 2.75, -1.65);
    shaft.mesh.rotation.set(0.62, 0, -0.22 + idx * 0.03);
    group.add(shaft.mesh);
    sunShafts.push(shaft);
  });

  // 2. 粒子系统 ①：斜阳暖金悬浮微尘 (140 粒)
  const dustCount = 140;
  const dustPos = new Float32Array(dustCount * 3);
  const dustMeta = [];
  for (let i = 0; i < dustCount; i++) {
    const bx = (Math.random() - 0.5) * 16.5;
    const by = 0.55 + Math.random() * 5.2;
    const bz = -4.2 + Math.random() * 6.2;
    dustPos[i * 3] = bx;
    dustPos[i * 3 + 1] = by;
    dustPos[i * 3 + 2] = bz;
    dustMeta.push({ bx, by, bz, sp: 0.35 + Math.random() * 0.65, ph: Math.random() * Math.PI * 2 });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff0c8,
    size: 0.16,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // 3. 粒子系统 ②：三姐妹红茶袅袅热气卷流 (26 缕半透明热气精灵) + 甜香暖金微粒 (22 粒)
  const { tex: steamTex } = makeCanvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 58);
    g.addColorStop(0, 'rgba(255,252,244,0.85)');
    g.addColorStop(0.45, 'rgba(255,244,225,0.36)');
    g.addColorStop(1, 'rgba(255,240,210,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const steamSprites = [];
  const steamOrigins = [
    [1.92, TABLE_Y + 0.34, -0.21], // 茶壶嘴
    [2.28, TABLE_Y + 0.14, -0.09], // 茶杯 1
    [2.00, TABLE_Y + 0.14, 0.15],  // 茶杯 2
    [1.68, TABLE_Y + 0.14, 0.13],  // 茶杯 3
  ];
  for (let i = 0; i < 26; i++) {
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: steamTex,
      color: 0xfff8eb,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    const orig = steamOrigins[i % steamOrigins.length];
    group.add(sp);
    steamSprites.push({
      sp, mat: spMat,
      ox: orig[0], oy: orig[1], oz: orig[2],
      life: Math.random(),
      speed: 0.24 + Math.random() * 0.18,
      drift: (Math.random() - 0.5) * 0.24,
      ph: Math.random() * Math.PI * 2,
    });
  }

  // 甜香暖金微粒 (22 粒，倾倒红茶时绽放升腾于茶几与点心塔上方)
  const teaAromaSparks = [];
  for (let i = 0; i < 22; i++) {
    const am = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: i % 3 === 0 ? 0xfda4af : 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(am);
    group.add(sp);
    teaAromaSparks.push({
      sp, mat: am,
      ang: (i / 22) * Math.PI * 2,
      rad: 0.22 + Math.random() * 0.78,
      life: Math.random(),
      speed: 0.26 + Math.random() * 0.22,
    });
  }

  // 4. 粒子系统 ③：壁炉上升金红火星粒子 (56 颗对象池，拨旺炉火时瞬间爆发)
  const emberCount = 56;
  const emberPool = [];
  for (let i = 0; i < emberCount; i++) {
    const emMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.leafSprite('ember'),
      color: 0xffb347,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(emMat);
    group.add(sp);
    emberPool.push({
      sp, mat: emMat,
      x: -5.4, y: 0.5, z: -4.5,
      vx: 0, vy: 0, vz: 0,
      life: Math.random(),
      maxLife: 1.2 + Math.random() * 1.4,
      burst: false,
    });
  }
  function respawnEmber(e, isBurst = false) {
    e.x = -5.4 + (Math.random() - 0.5) * 1.05;
    e.y = 0.42 + Math.random() * 0.42;
    e.z = -4.58 + (Math.random() - 0.5) * 0.36;
    e.vx = (Math.random() - 0.5) * (isBurst ? 2.4 : 0.42);
    e.vy = (isBurst ? 2.0 : 0.72) + Math.random() * (isBurst ? 2.4 : 0.78);
    e.vz = isBurst ? (0.45 + Math.random() * 1.85) : (Math.random() * 0.28);
    e.life = 0;
    e.maxLife = isBurst ? (1.1 + Math.random() * 1.3) : (1.4 + Math.random() * 1.5);
    e.burst = isBurst;
  }
  emberPool.forEach((e, idx) => respawnEmber(e, false));

  // 5. 粒子系统 ④：竖琴 3D 发光音符 (♪ ♫) 与金色星尘旋涡 + 涂鸦粉蓝星芒
  const { tex: noteTex } = makeCanvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const rg = c.createRadialGradient(64, 64, 4, 64, 64, 56);
    rg.addColorStop(0, 'rgba(255,248,200,0.92)');
    rg.addColorStop(0.5, 'rgba(250,204,21,0.38)');
    rg.addColorStop(1, 'rgba(250,204,21,0)');
    c.fillStyle = rg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fffef0';
    c.font = 'bold 72px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('♫', 64, 66);
  });

  const harpNotes = [];
  for (let i = 0; i < 18; i++) {
    const nm = tracker.mat(new THREE.SpriteMaterial({
      map: i % 3 === 0 ? worldTex.glowDisc() : noteTex,
      color: i % 2 === 0 ? 0xfef08a : 0xbae6fd,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(nm);
    sp.position.set(8.8, 1.5, -3.2);
    group.add(sp);
    harpNotes.push({
      sp, mat: nm,
      active: false,
      age: 0,
      maxAge: 2.6 + Math.random() * 1.2,
      angle: (i / 18) * Math.PI * 2,
      rad: 0.48 + Math.random() * 0.85,
      speedY: 0.85 + Math.random() * 0.6,
      spin: 1.5 + Math.random() * 1.1,
    });
  }

  // 涂鸦本翻页时的童趣粉蓝星芒（14 颗）
  const doodleSparks = [];
  for (let i = 0; i < 14; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: i % 2 === 0 ? 0xf9a8d4 : 0x7dd3fc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    group.add(sp);
    doodleSparks.push({ sp, mat: sm, active: false, age: 0, vx: 0, vy: 0, vz: 0 });
  }

  // ===========================================================================
  // 阶段四：创意化 (Innovate) — 5 个权威出口 + 5 个深度 3D 微交互 + NPC 爱丽丝
  // ===========================================================================

  // 1. 权威出口精确零重叠布局（H.buildPortalsFromMeta）
  const portalPack = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      hallway: { x: -13.4, z: 1.2, spawnX: -11.4, spawnZ: 1.2, radius: 1.7, color: 0x93c5fd },
      nursery: { x: -13.4, z: -1.4, spawnX: -11.4, spawnZ: -1.2, radius: 1.7, color: 0xfde68a },
      ownroom: { x: -9.2, z: -2.1, spawnX: -9.2, spawnZ: -0.6, radius: 1.7, color: 0x7dd3fc },
      garden: { x: 0.0, z: -2.2, spawnX: 0.0, spawnZ: -0.4, radius: 1.85, color: 0x6ee7b7 },
      dining: { x: 13.4, z: 0.2, spawnX: 11.4, spawnZ: 0.4, radius: 1.8, color: 0xf59e0b },
    },
    SCENE_META.walkBounds
  );
  portalPack.spawns.default = [0.0, 0.85];

  // 2. 交互状态机
  let teaPourTimer = 0;
  let teaBlendIdx = 0;
  let teaSteamBoost = 0;
  let harpWaveTimer = 0;
  let harpPieceIdx = 0;
  let hearthBoost = 0;
  let alicePageIdx = 0;
  let pageFlipTimer = 0;
  let gramState = 0; // 0: 静止, 1: 午后圆舞曲, 2: 玫瑰小夜曲
  let gramWindTimer = 0;

  const teaBlends = [
    '倾注【伯爵佛手柑红茶】——琥珀茶汤泛起细密涟漪，柑橘清香与刚出炉的草莓司康暖香交融满室。',
    '倾注【雪瓷玫瑰蜜桃茶】——暖金热气袅袅升腾，碧翠丝姐姐笑说这正是午后最惬意的甜香。',
    '倾注【肉桂苹果暖茶】——绵密热雾漫过骨瓷茶杯，爱丽丝已经悄悄把盘子往自己那边挪了两寸！',
  ];
  const harpPieces = [
    '指尖轻扫鎏金竖琴，奏响《雪瓷圆舞曲》——十六根琴弦次第泛起金白流光，金色音符在阳光里盘旋飞舞！',
    '拨响柔和琶音《清晨玫瑰小夜曲》——清澈如冰泉的乐声荡开，窗外花廊似乎也随之轻轻摇曳。',
    '轻弹《三姐妹午后摇篮曲》——温暖星尘绕梁不散，整个起居室笼罩在如梦似幻的鎏金乐章之中。',
  ];
  const aliceDiaryLogs = [
    '翻开爱丽丝涂鸦本 第 1 页《三姐妹喝红茶》：歪歪扭扭画着三个头顶蝴蝶结的小人，旁边用大红蜡笔标着“司康第一名！”',
    '翻开爱丽丝涂鸦本 第 2 页《雪人希尔维亚》：画着一只戴着冰蓝缎带的圆滚滚冷面雪人，批注写着“姐姐认真看书时就像这样！”。',
    '翻开爱丽丝涂鸦本 第 3 页《偷吃大作战》：一座比人还高的草莓司康山，角落里画着被碧翠丝抓包后冒汗的小爱丽丝“?! ”。',
    '翻开爱丽丝涂鸦本 第 4 页《玫瑰花园与大竖琴》：太阳公公笑得占了半页纸，写着“长大以后要每天和两位姐姐一起喝下午茶！”。',
  ];

  const interMarkers = [];
  function addInterMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interMarkers.push(m);
  }

  // 五大深度微交互定义
  const interactables = [
    {
      id: 'afternoon_tea',
      label: '三姐妹红茶品茗台',
      prompt: '按 [E] 倾注伯爵红茶 · 品味三姐妹午后茶歇',
      x: 1.8,
      z: 0.9,
      radius: 1.85,
      onInteract(api) {
        teaPourTimer = 2.85;
        teaSteamBoost = 1.0;
        const msg = teaBlends[teaBlendIdx % teaBlends.length];
        teaBlendIdx++;
        api.playSfx('water');
        scheduleLater(() => api.playSfx('chime'), 340);
        api.triggerAtmospherePulse({ color: 0xfcd34d, intensity: 4.8, x: 2.15, y: 2.2, z: -0.2 });
        api.notify(msg, 4200);
      },
    },
    {
      id: 'royal_harp',
      label: '贵族竖琴演奏角',
      prompt: '按 [E] 拨动鎏金竖琴 · 奏响午后金色琶音',
      x: 8.6,
      z: -1.3,
      radius: 1.9,
      onInteract(api) {
        harpWaveTimer = 3.2;
        harpStrings.forEach((s, i) => {
          scheduleLater(() => { s.energy = 1.0; }, i * 42);
        });
        harpNotes.forEach((n, i) => {
          n.active = true;
          n.age = -(i * 0.09);
          n.angle = (i / harpNotes.length) * Math.PI * 2;
        });
        // 空灵阶梯琶音音效
        api.playSfx('chime');
        scheduleLater(() => api.playSfx('magic'), 170);
        scheduleLater(() => api.playSfx('crystal'), 380);
        api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 5.4, x: 8.8, y: 3.1, z: -2.6 });
        api.notify(harpPieces[harpPieceIdx % harpPieces.length], 4400);
        harpPieceIdx++;
      },
    },
    {
      id: 'hearth_stoke',
      label: '拨旺雪瓷壁炉薪火',
      prompt: '按 [E] 拨旺雪瓷壁炉薪火',
      x: -5.4,
      z: -1.6,
      radius: 1.9,
      onInteract(api) {
        fireplace.stoke(2.1);
        hearthBoost = 1.0;
        for (let i = 0; i < 42; i++) {
          respawnEmber(emberPool[i], true);
        }
        api.playSfx('fire');
        api.triggerAtmospherePulse({ color: 0xff8c38, intensity: 5.6, x: -5.4, y: 1.8, z: -3.2 });
        api.notify('拨旺了雪瓷壁炉的桦木薪火！橘红火舌骤然窜起，数十颗金红火星飞舞升腾，融融暖意漫过整张地毯。', 4000);
      },
    },
    {
      id: 'alice_sketchbook',
      label: '查阅妹妹爱丽丝的涂鸦日记',
      prompt: '按 [E] 翻阅爱丽丝留在茶几上的涂鸦日记',
      x: 3.9,
      z: 1.4,
      radius: 1.65,
      onInteract(api) {
        alicePageIdx = (alicePageIdx + 1) % 4;
        pageFlipTimer = 0.68;
        drawAlicePage(alicePageIdx);
        doodleSparks.forEach((s) => {
          s.active = true;
          s.age = 0;
          s.sp.position.set(3.48 + (Math.random() - 0.5) * 0.4, TABLE_Y + 0.14, -0.05 + (Math.random() - 0.5) * 0.25);
          s.vx = (Math.random() - 0.5) * 0.9;
          s.vy = 0.75 + Math.random() * 0.75;
          s.vz = (Math.random() - 0.5) * 0.8;
        });
        api.playSfx('paper');
        api.triggerAtmospherePulse({ color: 0xf9a8d4, intensity: 3.8, x: 3.5, y: 1.8, z: 0.2 });
        api.notify(aliceDiaryLogs[alicePageIdx], 4400);
      },
    },
    {
      id: 'gramophone',
      label: '摇响角落黄铜留声机',
      prompt: '按 [E] 摇响复古黄铜留声机 · 切换午后圆舞曲',
      x: 11.2,
      z: -1.6,
      radius: 1.85,
      onInteract(api) {
        gramState = (gramState + 1) % 3;
        gramWindTimer = 1.1;
        if (gramState === 1) {
          api.playSfx('bell');
          scheduleLater(() => api.playSfx('chime'), 220);
          api.triggerAtmospherePulse({ color: 0xf59e0b, intensity: 4.5, x: 11.2, y: 2.3, z: -3.2 });
          api.notify('黄铜大喇叭震颤着流淌出轻快的《公爵府午后圆舞曲》，黑胶唱片缓缓旋转，暖金音波在空气里荡漾！', 4200);
        } else if (gramState === 2) {
          api.playSfx('chime');
          scheduleLater(() => api.playSfx('bell'), 200);
          api.triggerAtmospherePulse({ color: 0xfbbf24, intensity: 4.8, x: 11.2, y: 2.3, z: -3.2 });
          api.notify('切换唱片为《雪瓷玫瑰小夜曲》——优雅的大提琴与钢琴旋律为起居室镀上一层慵懒琥珀光泽。', 4200);
        } else {
          api.playSfx('wood');
          api.notify('轻轻抬起黄铜唱针，留声机缓缓停转，起居室重归壁炉劈啪与茶香流转的静谧午后。', 3600);
        }
      },
    },
  ];

  // 为全部 5 个微交互配置地面微光标记
  addInterMarker(1.8, 0.9, 0xfcd34d);
  addInterMarker(8.6, -1.3, 0xfde68a);
  addInterMarker(-5.4, -1.6, 0xfb923c);
  addInterMarker(3.9, 1.4, 0xf9a8d4);
  addInterMarker(11.2, -1.6, 0xf59e0b);

  // 3. NPC 彩蛋：小妹爱丽丝
  const npcs = [
    {
      spriteId: 'alice',
      name: '爱丽丝（小妹）',
      x: 5.4,
      z: -0.2,
      facing: -1,
      height: 2.15,
      greeting: '姐姐快坐下！厨房刚烤好的草莓司康还热着呢——绝对不要偷看我画在茶几上的涂鸦本哦！',
    },
  ];

  // ===========================================================================
  // 每帧实时更新：昼夜天气联动、粒子物理、家具机关与全套互动动画
  // ===========================================================================
  const tmpColor = new THREE.Color();

  function update(dt, elapsed, env) {
    const cDt = Math.min(dt, 0.08);
    const sunF = env.sunFactor || 0;
    const duskF = env.duskFactor || 0;
    const nightF = env.nightFactor || 0;
    const flash = env.lightningFlash || 0;
    const fogD = env.fogDensity || 0;
    const wind = env.windStrength || 0.22;

    // 1. 出口标记与交互标记呼吸旋转
    for (const m of portalPack.markers) m.update(elapsed);
    for (const m of interMarkers) m.update(elapsed);

    // 2. 窗外远景天空 Shader、花园树木、蕾丝窗帘随风摇曳
    gardenSkyMat.uniforms.uTime.value = elapsed;
    gardenSkyMat.uniforms.uSun.value = sunF;
    gardenSkyMat.uniforms.uDusk.value = duskF;
    gardenSkyMat.uniforms.uNight.value = nightF;
    gardenSkyMat.uniforms.uFog.value = fogD;
    gardenSkyMat.uniforms.uFlash.value = flash;
    for (const t of gardenTrees) t.update(elapsed, env);
    for (const c of swayCurtains) {
      c.obj.rotation.z = Math.sin(elapsed * (1.2 + wind * 1.4) + c.side) * (0.014 + wind * 0.028);
    }

    // 3. 落地窗玻璃与三道丁达尔体积光色温实时随昼夜/闪电切换
    const shaftCol = duskF > 0.42 ? 0xffb370 : nightF > 0.45 ? 0x9ec5ff : 0xffeec6;
    const shaftBaseOp = (0.14 + sunF * 0.14 + duskF * 0.16 + nightF * 0.1 + flash * 0.34) * (1 - fogD * 0.35);
    sunShafts.forEach((sh, i) => {
      sh.setState(shaftCol, shaftBaseOp * (i === 1 ? 1.08 : 0.92), elapsed + i * 0.7);
    });
    frenchGlassMat.emissive.setHex(flash > 0.15 ? 0xdbeafe : shaftCol);
    frenchGlassMat.emissiveIntensity = 0.16 + sunF * 0.22 + duskF * 0.26 + nightF * 0.14 + flash * 1.25;

    // 4. 室内灯光、吊灯、壁灯、门楣暖光随昼夜与留声机华尔兹韵律联动
    const nightWarmBoost = 1.0 + duskF * 0.32 + nightF * 0.58;
    const waltzPulse = gramState > 0 ? 1.0 + 0.08 * Math.sin(elapsed * (gramState === 1 ? 3.8 : 2.5)) : 1.0;
    chandelier.setBoost(nightWarmBoost * waltzPulse);
    chandelier.update(elapsed);

    sconceGlows.forEach((sc, idx) => {
      const fl = 0.93 + 0.07 * Math.sin(elapsed * 7.8 + idx * 1.7);
      sc.bulbMat.emissiveIntensity = (0.85 + duskF * 0.8 + nightF * 1.25) * fl;
      sc.haloMat.opacity = Math.min(0.88, (0.28 + duskF * 0.26 + nightF * 0.42) * fl);
    });

    doorHallway.fanMat.emissiveIntensity = 0.52 + nightF * 0.55;
    doorNursery.fanMat.emissiveIntensity = 0.58 + duskF * 0.3 + nightF * 0.5;
    doorDining.fanMat.emissiveIntensity = 0.62 + duskF * 0.4 + nightF * 0.55;

    tmpColor.setHex(duskF > 0.4 ? 0xffcfa0 : nightF > 0.45 ? 0xffd79e : 0xfff0d4);
    parlorFillLight.color.copy(tmpColor);
    parlorFillLight.intensity = 1.35 + sunF * 0.35 + duskF * 0.25 + hearthBoost * 1.15 + flash * 1.4;

    // 5. 壁炉跳动火舌、座钟指针运转、烛台火苗与火星粒子物理
    fireplace.update(elapsed);
    hearthBoost = Math.max(0, hearthBoost - cDt * 0.52);
    clockHandM.rotation.z = -elapsed * 0.22;
    clockHandH.rotation.z = -elapsed * 0.02 - 0.9;
    mantelFlames.forEach((fl, i) => {
      fl.scale.set(
        0.92 + 0.14 * Math.sin(elapsed * 11.2 + i * 2.1),
        0.86 + 0.28 * Math.sin(elapsed * 13.8 + i * 1.5),
        0.92 + 0.14 * Math.cos(elapsed * 10.4 + i)
      );
    });

    for (let i = 0; i < emberPool.length; i++) {
      const e = emberPool[i];
      e.life += cDt;
      if (e.life >= e.maxLife) {
        respawnEmber(e, hearthBoost > 0.35 && i < 28);
      }
      const p = e.life / e.maxLife;
      e.x += (e.vx + Math.sin(elapsed * 5.2 + i) * 0.24) * cDt;
      e.y += e.vy * cDt;
      e.z += e.vz * cDt;
      e.vy *= 1 - cDt * 0.45;
      e.sp.position.set(e.x, e.y, e.z);
      const sc = (e.burst ? 0.26 : 0.14) * (1 - p * 0.65);
      e.sp.scale.set(sc, sc, 1);
      e.mat.opacity = Math.sin(p * Math.PI) * (e.burst ? 0.95 : 0.62);
    }

    // 6. 阳光浮尘粒子轻柔漂浮
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const dm = dustMeta[i];
      dArr[i * 3] = dm.bx + Math.sin(elapsed * 0.42 * dm.sp + dm.ph) * 0.55;
      dArr[i * 3 + 1] = dm.by + Math.cos(elapsed * 0.35 * dm.sp + dm.ph) * 0.35;
      dArr[i * 3 + 2] = dm.bz + Math.sin(elapsed * 0.28 * dm.sp - dm.ph) * 0.42;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.color.setHex(nightF > 0.45 ? 0xbae6fd : duskF > 0.42 ? 0xffcca0 : 0xfff2cc);
    dustMat.opacity = 0.36 + sunF * 0.32 + duskF * 0.28 + nightF * 0.16;

    // 7. 创意亮点 ①：三姐妹红茶品茗台 — 茶壶优雅倾倒微动、茶汤波纹与持续热气卷流
    if (teaPourTimer > 0) {
      teaPourTimer = Math.max(0, teaPourTimer - cDt);
      const prog = 1 - teaPourTimer / 2.85;
      const lift = Math.sin(Math.min(1, prog) * Math.PI);
      teapotPivot.position.set(lift * 0.12, lift * 0.28, lift * 0.04);
      teapotPivot.rotation.z = -lift * 0.56;
      const pouring = prog > 0.22 && prog < 0.78 ? Math.sin(((prog - 0.22) / 0.56) * Math.PI) : 0;
      teaStreamMat.opacity = pouring * 0.85;
      teaStream.scale.set(0.85 + 0.25 * Math.sin(elapsed * 22), 0.9 + pouring * 0.2, 1);
    } else {
      teapotPivot.position.set(0, 0, 0);
      teapotPivot.rotation.z = 0;
      teaStreamMat.opacity = 0;
    }
    teaSteamBoost = Math.max(0, teaSteamBoost - cDt * 0.16);
    teaLiquidMat.uniforms.uTime.value = elapsed;
    teaLiquidMat.uniforms.uRipple.value = 0.15 + teaSteamBoost * 0.95;
    teaGlowHaloMat.opacity = (0.18 + teaSteamBoost * 0.48) * (0.9 + 0.1 * Math.sin(elapsed * 4.2));
    teaLight.intensity = 1.25 + nightF * 0.65 + teaSteamBoost * 1.95;

    for (let i = 0; i < steamSprites.length; i++) {
      const st = steamSprites[i];
      st.life += cDt * st.speed * (1.0 + teaSteamBoost * 0.95);
      if (st.life > 1) st.life -= 1;
      const p = st.life;
      const rise = (0.85 + teaSteamBoost * 0.72) * p;
      st.sp.position.set(
        st.ox + Math.sin(elapsed * 1.8 + st.ph + p * 4.0) * (0.08 + p * 0.18) + st.drift * p,
        st.oy + rise,
        st.oz + Math.cos(elapsed * 1.4 + st.ph) * 0.06
      );
      const sz = (0.22 + p * 0.48) * (0.85 + teaSteamBoost * 0.55);
      st.sp.scale.set(sz, sz * 1.15, 1);
      st.mat.opacity = Math.sin(p * Math.PI) * (0.18 + teaSteamBoost * 0.38);
    }
    for (let i = 0; i < teaAromaSparks.length; i++) {
      const a = teaAromaSparks[i];
      a.life += cDt * a.speed * (0.7 + teaSteamBoost * 1.15);
      if (a.life > 1) a.life -= 1;
      const p = a.life;
      const th = a.ang + elapsed * 0.65;
      a.sp.position.set(
        2.15 + Math.cos(th) * a.rad * (0.75 + p * 0.55),
        TABLE_Y + 0.18 + p * (0.78 + teaSteamBoost * 0.85),
        -0.18 + Math.sin(th) * a.rad * 0.65
      );
      const sc = (0.09 + 0.08 * Math.sin(elapsed * 6.0 + i)) * (0.75 + teaSteamBoost * 0.9);
      a.sp.scale.set(sc, sc, 1);
      a.mat.opacity = Math.sin(p * Math.PI) * (0.12 + teaSteamBoost * 0.78);
    }

    // 8. 创意亮点 ②：贵族竖琴琴弦波光震动 + 螺旋 3D 发光音符与星尘旋涡
    if (harpWaveTimer > 0) harpWaveTimer = Math.max(0, harpWaveTimer - cDt);
    harpStrings.forEach((s, i) => {
      s.energy = Math.max(0, s.energy - cDt * 0.62);
      const vib = Math.sin(elapsed * (38 + i * 2.2)) * 0.022 * s.energy;
      s.mesh.position.x = s.baseX + vib;
      s.mat.emissiveIntensity = 0.24 + s.energy * 2.4 + 0.08 * Math.sin(elapsed * 2.4 + i * 0.5);
    });
    harpLight.intensity = 1.35 + nightF * 0.7 + (harpWaveTimer > 0 ? 2.1 * Math.min(1, harpWaveTimer) : 0);

    for (let i = 0; i < harpNotes.length; i++) {
      const n = harpNotes[i];
      if (!n.active) continue;
      n.age += cDt;
      if (n.age < 0) {
        n.mat.opacity = 0;
        continue;
      }
      if (n.age >= n.maxAge) {
        n.active = false;
        n.mat.opacity = 0;
        continue;
      }
      const p = n.age / n.maxAge;
      const ang = n.angle + n.age * n.spin;
      const r = n.rad * (0.65 + p * 0.85);
      n.sp.position.set(8.8 + Math.cos(ang) * r, 0.95 + n.age * n.speedY, -3.2 + Math.sin(ang) * r);
      const sc = (0.34 + 0.24 * Math.sin(p * Math.PI)) * (i % 3 === 0 ? 0.85 : 1.15);
      n.sp.scale.set(sc, sc, 1);
      n.mat.opacity = Math.sin(p * Math.PI) * 0.94;
    }

    // 9. 爱丽丝涂鸦本翻页与粉蓝星芒动效
    if (pageFlipTimer > 0) {
      pageFlipTimer = Math.max(0, pageFlipTimer - cDt);
      flipPivot.visible = true;
      const fp = 1 - pageFlipTimer / 0.68;
      flipPivot.rotation.z = fp * Math.PI;
    } else {
      flipPivot.visible = false;
    }
    for (let i = 0; i < doodleSparks.length; i++) {
      const ds = doodleSparks[i];
      if (!ds.active) continue;
      ds.age += cDt;
      if (ds.age > 1.25) {
        ds.active = false;
        ds.mat.opacity = 0;
        continue;
      }
      const p = ds.age / 1.25;
      ds.sp.position.x += ds.vx * cDt;
      ds.sp.position.y += ds.vy * cDt;
      ds.sp.position.z += ds.vz * cDt;
      ds.vy -= cDt * 0.65;
      const sc = 0.22 * (1 - p * 0.5);
      ds.sp.scale.set(sc, sc, 1);
      ds.mat.opacity = Math.sin(p * Math.PI) * 0.9;
    }

    // 10. 复古黄铜留声机黑胶旋转、喇叭律动与温暖音波扩散光环
    if (gramWindTimer > 0) {
      gramWindTimer = Math.max(0, gramWindTimer - cDt);
      crankPivot.rotation.x += cDt * 11.5;
    }
    if (gramState > 0) {
      const rpm = gramState === 1 ? 3.4 : 2.3;
      vinylDisc.rotation.y -= cDt * rpm;
      hornPivot.scale.setScalar(1.0 + 0.032 * Math.sin(elapsed * (gramState === 1 ? 14 : 9)));
      soundRings.forEach((sr) => {
        sr.phase = (sr.phase + cDt * (gramState === 1 ? 0.58 : 0.42)) % 1;
        const p = sr.phase;
        sr.mesh.position.set(11.05 - p * 0.95, 1.98 + p * 0.62, -3.22 + p * 0.72);
        sr.mesh.scale.setScalar(0.55 + p * 2.1);
        sr.mat.color.setHex(gramState === 1 ? 0xfde68a : 0xfdba74);
        sr.mat.opacity = Math.sin(p * Math.PI) * 0.62;
      });
    } else {
      hornPivot.scale.setScalar(1.0);
      soundRings.forEach((sr) => { sr.mat.opacity = 0; });
    }
  }

  function dispose() {
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers.clear();
    tracker.dispose();
  }

  return {
    group,
    portals: portalPack.portals,
    spawns: portalPack.spawns,
    interactables,
    npcs,
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["parlor"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["parlor"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/parlor/far.js
 * 远景与窗外庭院纵深精修层 — 场景 #4「公爵府 · 阳光起居室」(parlor)
 *
 * 严格零 import、纯 LF 行尾约束；仅导出 enhanceFar(THREE, ctx, built)。
 * 核心职责：
 *  1. R1 无损探测 parlor.js 后墙（backL / backR）、窗外平面天空（gardenSky）与中央法式花窗玻璃，
 *     在后墙东西两翼空墙段（X=-13.05 与 X=+13.10）精准开凿对称高大阳光拱窗，并为全部三座窗洞
 *     补建厚重雪瓷深石窗框内壁、拱券筒壁与鎏金法式铁艺窗格（dispose() 100% 无损复原）；
 *  2. R1 在窗外严格 z < BACK_Z - 1.2 (-6.40) 处挂载微弧全景画幅 assets/world3d/backdrops/parlor_far.webp
 *     （经弧度前凸校核：中心 z=-15.6，弧端 z=-10.76，绝不穿墙漏边），补建连续雪瓷露台石栏杆、
 *     修剪玫瑰花篱、雕花石盆景与庭院远灯柱，提供饱满的左右漫游多层 HD-2D 视差；
 *  3. R7 沿中央三扇落地花窗及两翼拱窗斜射入室的暖金+淡冰蓝体积阳光尘柱（H.createSunbeamDustMotes）、
 *     窗外微风花絮光尘粒子与窗格折射柔光晕，全量零每帧 GC，实时响应 dawn/noon/dusk/night/wind/fog/lightning。
 */

const BACK_Z = -5.2;

// 后墙东西翼精准开凿的对称高大阳光拱窗（严格避开壁柱 -14.8/-11.3/11.4/14.8、护墙板 y<=1.58 与顶檐 y>=7.18）
const SIDE_ARCH_WINDOWS = [
  { id: 'west_sun_arch', cx: -13.05, width: 2.30, sillY: 1.66, springY: 4.95, az: 0.16, seed: 411 },
  { id: 'east_sun_arch', cx: 13.10, width: 2.30, sillY: 1.66, springY: 4.95, az: -0.16, seed: 457 },
];

// 中央巨幅三扇法式落地花窗开口几何规格（与 parlor.js 现有 6.5m 开口严格吻合）
const CENTER_WINDOW = {
  cx: 0.0,
  halfW: 3.25,
  sillY: 0.0,
  transomY: 5.18,
  archTopY: 6.42,
};

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -9.0, maxX: 9.0 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'parlor_layer_far';

  // dispose() 时 100% 无损恢复 parlor.js 原始可见性与材质属性
  const restorers = [];

  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prevVisible; });
  }

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // ---------------------------------------------------------------------------
  // 1. 无损探测 parlor.js 既有后墙、中央落地窗玻璃与窗外天空平面
  // ---------------------------------------------------------------------------
  const found = {
    backL: null,
    backR: null,
    gardenSky: null,
    frenchGlass: null,
    cherryTreeGroup: null,
    pergolaOrnaments: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj) return;

      // 探测窗外左侧樱花树（treeL，位于 world x ≈ -4.3, z ≈ -10.8），可逆替换为雪白银桦/霜花协调树影
      if (obj.isGroup && !found.cherryTreeGroup) {
        obj.getWorldPosition(tmpWorld);
        if (Math.abs(tmpWorld.x - (-4.3)) < 0.35 && Math.abs(tmpWorld.z - (-10.8)) < 0.45 && obj.children.length >= 2) {
          found.cherryTreeGroup = obj;
        }
      }

      if (!obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 后墙左右实心墙段：BoxGeometry(12.15, 7.6, 0.34) 位于 x = ±9.325, y = 3.8, z = -5.37
      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 12.15) < 0.15 &&
        Math.abs((params.height || 0) - 7.6) < 0.15 &&
        Math.abs(tmpWorld.z - (BACK_Z - 0.17)) < 0.2
      ) {
        if (tmpWorld.x < -5.0 && !found.backL) found.backL = obj;
        else if (tmpWorld.x > 5.0 && !found.backR) found.backR = obj;
        return;
      }

      // 窗外 gardenSky：PlaneGeometry(18, 10.5) 且带有 uSun / uDusk uniform 的 ShaderMaterial
      if (
        gType === 'PlaneGeometry' &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uSun &&
        obj.material.uniforms.uDusk &&
        tmpWorld.z < BACK_Z - 5.0
      ) {
        found.gardenSky = obj;
        return;
      }

      // 窗外花廊拱门上的低模球形亮玫红花苞与粗块状十二面体叶（位于 z ≈ -8.1 与 -9.8）
      if (
        tmpWorld.z < -7.5 && tmpWorld.z > -10.4 &&
        Math.abs(tmpWorld.x) < 2.6 && tmpWorld.y > 1.8 &&
        ((gType === 'SphereGeometry' && Math.abs((params.radius || 0) - 0.11) < 0.03) ||
          (gType === 'DodecahedronGeometry' && Math.abs((params.radius || 0) - 0.24) < 0.04))
      ) {
        found.pergolaOrnaments.push(obj);
        return;
      }

      // 中央法式三扇落地花窗玻璃：PlaneGeometry(6.15, 5.1) 位于 z ≈ -5.13
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 6.15) < 0.2 &&
        Math.abs((params.height || 0) - 5.1) < 0.2 &&
        Math.abs(tmpWorld.z - (BACK_Z + 0.07)) < 0.2 &&
        obj.material &&
        obj.material.isMeshPhysicalMaterial
      ) {
        found.frenchGlass = obj;
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 2. 共享雪瓷建筑石材、鎏金窗格与通透阳光玻璃材质（全部纳入 tracker 托管）
  // ---------------------------------------------------------------------------
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;

  const mats = {
    revealStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f1ea,
      bumpMap: marbleBump || ashlarBump,
      bumpScale: 0.018,
      roughness: 0.42,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })),
    revealTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfaf7f0,
      roughness: 0.34,
      metalness: 0.07,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.25,
      metalness: 0.88,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4a94f,
      roughness: 0.30,
      metalness: 0.84,
    })),
    sideGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfffef8,
      emissive: new THREE.Color(0xffe7bd),
      emissiveIntensity: 0.16,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 0.95,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    })),
    extMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f4fa,
      bumpMap: marbleBump,
      bumpScale: 0.02,
      roughness: 0.48,
      metalness: 0.06,
    })),
    extLawn: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x45854c,
      roughness: 0.9,
      metalness: 0.02,
    })),
    extWhiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffef8,
      emissive: new THREE.Color(0xfff5de),
      emissiveIntensity: 0.14,
      roughness: 0.54,
    })),
    extChampagneRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfef0d2,
      emissive: new THREE.Color(0xfde0a6),
      emissiveIntensity: 0.12,
      roughness: 0.56,
    })),
    extIceBlossom: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8efff,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.12,
      roughness: 0.56,
    })),
    extLampCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfff0be,
    })),
  };

  // ---------------------------------------------------------------------------
  // 3. 后墙精准开透窗（东西两翼高大阳光拱窗 + 中央巨幅法式花窗深石内壁）
  // ---------------------------------------------------------------------------
  // 3a. 隐藏原平直天空板，透出后方微弧全景画幅 parlor_far.webp
  if (found.gardenSky) {
    hideTemporarily(found.gardenSky);
  }

  // 3b. 适度清透化中央落地花窗玻璃，保持琉璃高光同时让花园全景层次更明朗
  if (found.frenchGlass && found.frenchGlass.material) {
    const fgMat = found.frenchGlass.material;
    const prevOp = fgMat.opacity;
    const prevDW = fgMat.depthWrite;
    fgMat.opacity = 0.14;
    fgMat.depthWrite = false;
    fgMat.needsUpdate = true;
    restorers.push(() => {
      fgMat.opacity = prevOp;
      fgMat.depthWrite = prevDW;
      fgMat.needsUpdate = true;
    });
  }

  // 3c. 为中央 6.5m 巨幅法式落地花窗补建深石窗洞内壁、窗台石沿与弧形拱券筒壁
  {
    const revealDepth = 0.58;
    const revealZ = BACK_Z - 0.17;
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.16, CENTER_WINDOW.transomY + 0.15, revealDepth));
    const jL = new THREE.Mesh(jambGeo, mats.revealStone);
    jL.position.set(-CENTER_WINDOW.halfW - 0.04, (CENTER_WINDOW.transomY + 0.15) * 0.5, revealZ);
    const jR = new THREE.Mesh(jambGeo, mats.revealStone);
    jR.position.set(CENTER_WINDOW.halfW + 0.04, (CENTER_WINDOW.transomY + 0.15) * 0.5, revealZ);

    // 顶部椭圆拱券内衬筒壁（严格与 parlor.js 椭圆拱顶吻合，侧视绝无纸片薄边）
    const soffitGeo = tracker.geo(
      new THREE.CylinderGeometry(CENTER_WINDOW.halfW, CENTER_WINDOW.halfW, revealDepth, 28, 1, true, -Math.PI * 0.5, Math.PI)
    );
    soffitGeo.rotateX(-Math.PI * 0.5);
    const soffit = new THREE.Mesh(soffitGeo, mats.revealStone);
    soffit.scale.set(1.0, 0.39, 1.0);
    soffit.position.set(CENTER_WINDOW.cx, CENTER_WINDOW.transomY, revealZ);

    // 外挑雪瓷门槛石与金边收口
    const threshold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(CENTER_WINDOW.halfW * 2 + 0.5, 0.09, 0.64)),
      mats.revealTrim
    );
    threshold.position.set(0, 0.045, revealZ - 0.06);
    const thresholdGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(CENTER_WINDOW.halfW * 2 + 0.2, 0.025, 0.06)),
      mats.gold
    );
    thresholdGold.position.set(0, 0.095, BACK_Z + 0.06);

    group.add(jL, jR, soffit, threshold, thresholdGold);
  }

  // 3d. 在后墙左右段（backL / backR）开凿两座对称高大阳光拱窗（1:1 保留锦缎壁纸 UV）
  function buildPiercedBackWallSegment(srcMesh, minX, maxX, winSpec) {
    if (!srcMesh) return;
    hideTemporarily(srcMesh);

    const wallW = maxX - minX;
    const wallH = 7.6;
    const halfWinW = winSpec.width * 0.5;
    const r = halfWinW;

    const wallShape = new THREE.Shape();
    wallShape.moveTo(minX, 0);
    wallShape.lineTo(maxX, 0);
    wallShape.lineTo(maxX, wallH);
    wallShape.lineTo(minX, wallH);
    wallShape.closePath();

    // 逆时针挖出标准圆拱窗孔（外缘微缩 0.02m 藏入深窗框内衬之后，零漏缝）
    const hole = new THREE.Path();
    const xL = winSpec.cx - halfWinW + 0.02;
    const xR = winSpec.cx + halfWinW - 0.02;
    const hRad = r - 0.02;
    hole.moveTo(xL, winSpec.sillY);
    hole.lineTo(xL, winSpec.springY);
    hole.absarc(winSpec.cx, winSpec.springY, hRad, Math.PI, 0, true);
    hole.lineTo(xR, winSpec.sillY);
    hole.closePath();
    wallShape.holes.push(hole);

    // 前壁面（复用 parlor.js 原锦缎壁纸材质，绝不交由 tracker.mat 销毁）
    const frontGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 22));
    remapWallUv(frontGeo, minX, wallW, 0, wallH);
    const frontMesh = new THREE.Mesh(frontGeo, srcMesh.material);
    frontMesh.position.set(0, 0, BACK_Z - 0.002);
    frontMesh.receiveShadow = true;

    // 外立面背面墙皮（防止大角度透窗斜视看到单面穿帮）
    const backFaceGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 22));
    backFaceGeo.rotateY(Math.PI);
    const backFaceMesh = new THREE.Mesh(backFaceGeo, mats.revealStone);
    backFaceMesh.position.set(0, 0, BACK_Z - 0.34);

    group.add(frontMesh, backFaceMesh);

    // 深石窗框内壁（左右立壁 + 窗台石板 + 半圆拱券内壁）
    const revDepth = 0.52;
    const revZ = BACK_Z - 0.17;
    const rectH = winSpec.springY - winSpec.sillY;
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.11, rectH + 0.08, revDepth));
    const revL = new THREE.Mesh(jambGeo, mats.revealStone);
    revL.position.set(xL - 0.045, winSpec.sillY + rectH * 0.5, revZ);
    const revR = new THREE.Mesh(jambGeo, mats.revealStone);
    revR.position.set(xR + 0.045, winSpec.sillY + rectH * 0.5, revZ);

    const sillSlab = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(winSpec.width + 0.34, 0.12, revDepth + 0.16)),
      mats.revealTrim
    );
    sillSlab.position.set(winSpec.cx, winSpec.sillY - 0.04, revZ + 0.04);

    const soffitGeo = tracker.geo(
      new THREE.CylinderGeometry(hRad + 0.01, hRad + 0.01, revDepth, 24, 1, true, -Math.PI * 0.5, Math.PI)
    );
    soffitGeo.rotateX(-Math.PI * 0.5);
    const soffit = new THREE.Mesh(soffitGeo, mats.revealStone);
    soffit.position.set(winSpec.cx, winSpec.springY, revZ);

    // 清透阳光拱窗玻璃面（严格裁剪为拱形轮廓）
    const glassShape = new THREE.Shape();
    glassShape.moveTo(-hRad, 0);
    glassShape.lineTo(-hRad, rectH);
    glassShape.absarc(0, rectH, hRad, Math.PI, 0, true);
    glassShape.lineTo(hRad, 0);
    glassShape.closePath();
    const glassMesh = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(glassShape, 20)), mats.sideGlass);
    glassMesh.position.set(winSpec.cx, winSpec.sillY, BACK_Z - 0.14);

    // 精致法式鎏金拱窗格（中竖棂、双横棂、拱顶放射太阳格与拱心花饰）
    const mullionV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, rectH + hRad, 0.08)), mats.gold);
    mullionV.position.set(winSpec.cx, winSpec.sillY + (rectH + hRad) * 0.5, BACK_Z - 0.12);
    const transomH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(winSpec.width, 0.075, 0.1)), mats.gold);
    transomH.position.set(winSpec.cx, winSpec.springY, BACK_Z - 0.11);
    const midBar1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(winSpec.width, 0.042, 0.07)), mats.brass);
    midBar1.position.set(winSpec.cx, winSpec.sillY + rectH * 0.34, BACK_Z - 0.12);
    const midBar2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(winSpec.width, 0.042, 0.07)), mats.brass);
    midBar2.position.set(winSpec.cx, winSpec.sillY + rectH * 0.68, BACK_Z - 0.12);
    const archRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(hRad - 0.02, 0.036, 8, 26, Math.PI)), mats.gold);
    archRim.position.set(winSpec.cx, winSpec.springY, BACK_Z - 0.11);

    group.add(revL, revR, sillSlab, soffit, glassMesh, mullionV, transomH, midBar1, midBar2, archRim);

    // 拱顶扇形太阳辐射细金棂
    const spokeGeo = tracker.geo(new THREE.BoxGeometry(0.032, hRad * 0.92, 0.055));
    for (let s = 1; s <= 3; s++) {
      if (s === 2) continue; // 中竖棂已覆盖 90°
      const ang = (s / 4) * Math.PI;
      const spoke = new THREE.Mesh(spokeGeo, mats.brass);
      spoke.position.set(
        winSpec.cx + Math.cos(ang) * hRad * 0.48,
        winSpec.springY + Math.sin(ang) * hRad * 0.48,
        BACK_Z - 0.12
      );
      spoke.rotation.z = ang - Math.PI * 0.5;
      group.add(spoke);
    }
  }

  buildPiercedBackWallSegment(found.backL, -15.4, -3.25, SIDE_ARCH_WINDOWS[0]);
  buildPiercedBackWallSegment(found.backR, 3.25, 15.4, SIDE_ARCH_WINDOWS[1]);

  // ---------------------------------------------------------------------------
  // 4. 窗外微弧全景画幅 assets/world3d/backdrops/parlor_far.webp
  //    弧度前凸校核：width=62, curveRadius=92 => thetaMax = 31/92 = 0.3370 rad
  //    deltaZ = (1 - cos(0.3370)) * 92 = 5.18m；中心放 z = -15.6 =>
  //    弧端最前处 z = -10.42，严格满足 z < BACK_Z - 1.2 (-6.40)！
  //    构图高度校核：height=23.0, y=4.10（覆盖 y∈[-7.4,+15.6]），将画幅 V∈[0.33,0.68] 的
  //    雪白玫瑰花园、柏树尖顶、远山雪峰与晴蓝云海精准映射至落地窗与两翼拱窗的透视窗口内，明媚壮阔露头！
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/parlor_far.webp',
    fallbackType: 'garden',
    width: 62,
    height: 23.0,
    curveRadius: 92,
    fog: true,
    opacity: 1.0,
    tint: 0xfffdf8,
    edgeFade: false,
    emissiveIntensity: 0.58,
    parallax: 0.12,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 4.10, -15.6);
  group.add(backdrop.group);

  // ---------------------------------------------------------------------------
  // 5. 窗外多层 3D 玫瑰花园景深构件（严格位于 z = -6.5 ~ -13.2，提供左右漫游视差）
  // ---------------------------------------------------------------------------
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'parlor_exterior_garden_parallax';
  group.add(exteriorGroup);

  // 5a. 延伸至全室宽度的窗外雪瓷石砌观景露台与阳光草坪（杜绝两翼拱窗下沿露空）
  const terraceSlab = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(36.0, 0.22, 2.2)),
    mats.extMarble
  );
  terraceSlab.position.set(0, -0.09, -6.48);

  const extLawnL = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(16, 10.5)), mats.extLawn);
  extLawnL.rotation.x = -Math.PI * 0.5;
  extLawnL.position.set(-16.5, -0.06, -10.8);
  const extLawnR = extLawnL.clone();
  extLawnR.position.x = 16.5;
  exteriorGroup.add(terraceSlab, extLawnL, extLawnR);

  // 5b. 东西翼连续白石露台矮栏杆（与 parlor.js 中央栏杆 X∈[-5.25,+5.25], z=-7.25 无缝衔接）
  const railZ = -7.25;
  const sideRailSpans = [
    { x0: -16.2, x1: -5.25 },
    { x0: 5.25, x1: 16.2 },
  ];
  const balusterPositions = [];
  for (let i = 0; i < sideRailSpans.length; i++) {
    const sp = sideRailSpans[i];
    const len = sp.x1 - sp.x0;
    const midX = (sp.x0 + sp.x1) * 0.5;
    const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.14, 0.24)), mats.extMarble);
    topBar.position.set(midX, 0.92, railZ);
    const baseCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.16, 0.28)), mats.extMarble);
    baseCurb.position.set(midX, 0.08, railZ);
    exteriorGroup.add(topBar, baseCurb);

    for (let bx = sp.x0 + 0.45; bx <= sp.x1 - 0.35; bx += 0.62) {
      balusterPositions.push(bx);
    }
  }

  // 车制白石花瓶栏杆柱（InstancedMesh 高效单批次渲染）
  const balProfile = [
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.062, 0.12),
    new THREE.Vector2(0.042, 0.24),
    new THREE.Vector2(0.072, 0.44),
    new THREE.Vector2(0.044, 0.66),
    new THREE.Vector2(0.064, 0.78),
  ];
  const balGeo = tracker.geo(new THREE.LatheGeometry(balProfile, 10));
  const balInst = new THREE.InstancedMesh(balGeo, mats.extMarble, balusterPositions.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < balusterPositions.length; i++) {
    dummy.position.set(balusterPositions[i], 0.14, railZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    balInst.setMatrixAt(i, dummy.matrix);
  }
  balInst.instanceMatrix.needsUpdate = true;
  exteriorGroup.add(balInst);

  // 5c. 露台石墩与远景庭院灯柱（零新增 PointLight，仅自发光晶芯与柔和暖光晕精灵）
  const extLampHalos = [];
  const lampPostXs = [-14.2, -11.9, -5.25, 5.25, 11.9, 14.2];
  const pierGeo = tracker.geo(new THREE.BoxGeometry(0.36, 1.12, 0.36));
  const lampStemGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.068, 1.38, 8));
  const lampOrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.15, 1));
  const lampCapGeo = tracker.geo(new THREE.ConeGeometry(0.20, 0.18, 6));

  for (let i = 0; i < lampPostXs.length; i++) {
    const px = lampPostXs[i];
    const pier = new THREE.Mesh(pierGeo, mats.extMarble);
    pier.position.set(px, 0.56, railZ);
    const stem = new THREE.Mesh(lampStemGeo, mats.brass);
    stem.position.set(px, 1.78, railZ);
    const orb = new THREE.Mesh(lampOrbGeo, mats.extLampCore);
    orb.position.set(px, 2.54, railZ);
    const cap = new THREE.Mesh(lampCapGeo, mats.gold);
    cap.position.set(px, 2.74, railZ);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
      color: 0xffe49c,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(px, 2.55, railZ + 0.08);
    halo.scale.set(1.75, 1.75, 1);
    extLampHalos.push(haloMat);
    exteriorGroup.add(pier, stem, orb, cap, halo);
  }

  // 5d. 可逆替换窗外突兀樱花树与花廊低模红球，并用多层绘画感花叶簇与银桦/松柏构建优雅雪白庭院
  const extFoliageClusters = [];
  const extTrees = [];

  // 可逆隐藏 parlor.js 左侧粉红樱花树并在原位替换为明朗柔和的阳光银桦树
  if (found.cherryTreeGroup) {
    hideTemporarily(found.cherryTreeGroup);
    const birchL = H.createStylizedTree(tracker, { style: 'birch', scale: 0.96, seed: 3 });
    birchL.group.position.set(-4.3, -0.05, -10.8);
    exteriorGroup.add(birchL.group);
    extTrees.push(birchL);
  }

  // 可逆隐藏 parlor.js 花廊上的低模亮玫红球与粗十二面体叶，替换为飘逸常春藤+雪白霜花花蔓
  if (found.pergolaOrnaments.length > 0) {
    for (let i = 0; i < found.pergolaOrnaments.length; i++) {
      hideTemporarily(found.pergolaOrnaments[i]);
    }
    [-9.8, -8.1].forEach((az, ai) => {
      for (let k = 0; k < 5; k++) {
        const ang = (0.14 + (k / 4) * 0.72) * Math.PI;
        const px = Math.cos(ang) * 2.16;
        const py = 2.3 + Math.sin(ang) * 2.16;
        const garland = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: k % 2 === 0 ? 'frostBloom' : 'ivy',
          width: 0.92,
          height: 0.68,
          depth: 0.65,
          layers: 5,
          color: k % 2 === 0 ? 0xf7fbff : 0xeef9ee,
          swayAmp: 0.032,
          withShadow: false,
          seed: 311 + ai * 23 + k * 7,
        });
        garland.position.set(px, py - 0.24, az);
        exteriorGroup.add(garland);
        extFoliageClusters.push(garland);
      }
    });
  }

  const urnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.16, 0.18),
    new THREE.Vector2(0.12, 0.34),
    new THREE.Vector2(0.32, 0.58),
    new THREE.Vector2(0.38, 0.78),
    new THREE.Vector2(0.32, 0.82),
  ];
  const urnGeo = tracker.geo(new THREE.LatheGeometry(urnProfile, 14));
  const roseBloomGeo = tracker.geo(new THREE.DodecahedronGeometry(0.11, 0));

  // 中央花廊外侧两尊雪瓷花园大花钵（插满雪白与淡冰蓝霜花绣球簇，呼应 parlor_far.webp 白花花钵）
  [-3.2, 3.2].forEach((ux, ui) => {
    const urn = new THREE.Mesh(urnGeo, mats.extMarble);
    urn.position.set(ux, 0.02, -7.25);
    const urnBouquet = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.96,
      height: 0.76,
      depth: 0.96,
      layers: 6,
      color: 0xf6fbff,
      swayAmp: 0.028,
      withShadow: false,
      seed: 191 + ui * 19,
    });
    urnBouquet.position.set(ux, 0.72, -7.25);
    exteriorGroup.add(urn, urnBouquet);
    extFoliageClusters.push(urnBouquet);

    for (let r = 0; r < 5; r++) {
      const a = (r / 5) * Math.PI * 2 + ui * 0.4;
      const bm = new THREE.Mesh(roseBloomGeo, r % 2 === 0 ? mats.extWhiteRose : mats.extChampagneRose);
      bm.position.set(ux + Math.cos(a) * 0.24, 1.12 + (r % 2) * 0.09, -7.25 + Math.sin(a) * 0.24);
      exteriorGroup.add(bm);
    }
  });

  // 东西两翼与中远景雪白/冰蓝/淡香槟花篱（H.createLayeredFoliageCluster）+ 摇曳绘画感远树
  const gardenClusters = [
    { x: -14.8, z: -8.6, s: 1.06, style: 'frostBloom', tree: 'birch', seed: 401 },
    { x: -12.9, z: -9.4, s: 1.14, style: 'ivy', tree: null, seed: 419 },
    { x: -10.8, z: -8.8, s: 0.98, style: 'wisteria', tree: 'snowPine', seed: 433 },
    { x: -7.6, z: -9.2, s: 1.04, style: 'frostBloom', tree: 'oak', seed: 449 },
    { x: 7.8, z: -9.2, s: 1.04, style: 'frostBloom', tree: 'oak', seed: 463 },
    { x: 11.2, z: -8.8, s: 0.98, style: 'wisteria', tree: 'snowPine', seed: 479 },
    { x: 13.2, z: -9.4, s: 1.14, style: 'ivy', tree: null, seed: 491 },
    { x: 15.0, z: -8.6, s: 1.06, style: 'frostBloom', tree: 'birch', seed: 503 },
  ];

  for (let i = 0; i < gardenClusters.length; i++) {
    const gc = gardenClusters[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: gc.style,
      width: 2.15 * gc.s,
      height: 1.38 * gc.s,
      depth: 1.55 * gc.s,
      layers: 6,
      color: gc.style === 'wisteria' ? 0xeef4ff : gc.style === 'ivy' ? 0xecf9ed : 0xf9fcff,
      swayAmp: 0.032,
      withShadow: false,
      seed: gc.seed,
    });
    cluster.position.set(gc.x, 0.0, gc.z);
    exteriorGroup.add(cluster);
    extFoliageClusters.push(cluster);

    for (let r = -1; r <= 1; r++) {
      const bm = new THREE.Mesh(
        roseBloomGeo,
        r === 0 ? mats.extWhiteRose : (i % 2 === 0 ? mats.extIceBlossom : mats.extChampagneRose)
      );
      bm.position.set(gc.x + r * 0.42 * gc.s, 0.92 * gc.s + (r === 0 ? 0.14 : 0), gc.z + 0.34);
      exteriorGroup.add(bm);
    }

    if (gc.tree) {
      const tr = H.createStylizedTree(tracker, {
        style: gc.tree,
        scale: (gc.tree === 'snowPine' ? 0.86 : 0.82) * gc.s,
        seed: gc.seed,
      });
      tr.group.position.set(gc.x + (gc.x < 0 ? -0.45 : 0.45), -0.05, gc.z - 2.15);
      exteriorGroup.add(tr.group);
      extTrees.push(tr);
    }
  }

  // 5e. 窗外阳光薄雾大气光幕（位于 z = -6.65，严格 < BACK_Z - 1.2，随昼夜柔化远景）
  const extAtmosphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xfff5de) },
      uMistOpacity: { value: 0.10 },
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
      void main() {
        float wave = 0.72 + 0.28 * sin(vUv.x * 16.0 + uTime * 0.28) * cos(vUv.y * 8.0 - uTime * 0.18);
        float vertical = smoothstep(0.96, 0.10, vUv.y);
        vec3 col = uMistColor + vec3(0.84, 0.92, 1.0) * uLightning * 0.65;
        float alpha = clamp(vertical * wave * uMistOpacity + uLightning * 0.20, 0.0, 0.78);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const extAtmospherePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(38, 12.5)),
    extAtmosphereMat
  );
  extAtmospherePlane.position.set(0, 4.6, -6.65);
  group.add(extAtmospherePlane);

  // ---------------------------------------------------------------------------
  // 6. R7 体积阳光尘柱（H.createSunbeamDustMotes）、窗外花絮微粒与窗格折射光晕
  // ---------------------------------------------------------------------------
  const moteScale = isSoftware ? 0.68 : 1.0;
  const moteHandles = [];

  // 6a. 沿中央巨幅落地花窗 + 东西两翼拱窗斜射入室的暖金/淡冰蓝体积光尘柱
  const sunbeamSpecs = [
    { x: -1.65, y: 2.65, z: -2.05, w: 2.5, h: 4.8, d: 3.1, count: 46, size: 22, az: 0.18, seed: 601, kind: 'interior' },
    { x: 0.15, y: 2.75, z: -1.95, w: 3.0, h: 5.0, d: 3.3, count: 56, size: 23, az: 0.06, seed: 617, kind: 'interior' },
    { x: 1.85, y: 2.65, z: -2.05, w: 2.5, h: 4.8, d: 3.1, count: 44, size: 21, az: -0.14, seed: 631, kind: 'interior' },
    { x: -12.65, y: 3.05, z: -2.65, w: 2.4, h: 4.3, d: 2.8, count: 38, size: 20, az: 0.20, seed: 653, kind: 'interior' },
    { x: 12.75, y: 3.05, z: -2.65, w: 2.4, h: 4.3, d: 2.8, count: 38, size: 20, az: -0.20, seed: 677, kind: 'interior' },
    // 窗外花园悬浮阳光花絮与微光尘层（z = -9.2，严格在窗外）
    { x: 0.0, y: 3.85, z: -9.2, w: 34.0, h: 7.8, d: 3.8, count: 96, size: 24, az: 0.0, seed: 719, kind: 'exterior' },
  ];

  for (let i = 0; i < sunbeamSpecs.length; i++) {
    const sp = sunbeamSpecs[i];
    const motes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(sp.count * moteScale),
      width: sp.w,
      height: sp.h,
      depth: sp.d,
      colors: sp.kind === 'exterior'
        ? [0xfff8dc, 0xffe6a3, 0xeef6ff, 0xbae6fd]
        : [0xfff2c2, 0xffe396, 0xe0f2fe, 0xbae6fd],
      size: sp.size,
      opacity: sp.kind === 'exterior' ? 0.62 : 0.66,
      speed: sp.kind === 'exterior' ? 0.22 : 0.28,
      seed: sp.seed,
    });
    motes.group.position.set(sp.x, sp.y, sp.z);
    if (sp.kind === 'interior') {
      motes.group.rotation.set(0.42, 0, sp.az);
    }
    group.add(motes.group);
    moteHandles.push({ handle: motes, baseOpacity: sp.kind === 'exterior' ? 0.62 : 0.66, kind: sp.kind });
  }

  // 6b. 窗外柔风玫瑰花絮/阳光浮絮粒子系统（固定 Float32Array 缓冲区，零每帧 GC）
  const pollenCount = Math.round(115 * moteScale);
  const pollenPos = new Float32Array(pollenCount * 3);
  const pollenVel = new Float32Array(pollenCount * 3);
  const pollenPhase = new Float32Array(pollenCount);
  let rngState = 27481;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < pollenCount; i++) {
    const i3 = i * 3;
    pollenPos[i3] = (nextRand() - 0.5) * 34.0;
    pollenPos[i3 + 1] = 0.4 + nextRand() * 7.6;
    pollenPos[i3 + 2] = -6.7 - nextRand() * 4.8;
    pollenVel[i3] = 0.22 + nextRand() * 0.34;
    pollenVel[i3 + 1] = -0.10 + (nextRand() - 0.5) * 0.22;
    pollenVel[i3 + 2] = (nextRand() - 0.5) * 0.08;
    pollenPhase[i] = nextRand() * Math.PI * 2;
  }
  const pollenGeo = tracker.geo(new THREE.BufferGeometry());
  pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
  const pollenMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xfff0c6,
    size: 0.28,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pollenPoints = new THREE.Points(pollenGeo, pollenMat);
  group.add(pollenPoints);

  // 6c. 窗格明亮折射光晕精灵（覆盖中央大落地花窗三扇 + 东西两翼拱窗）
  const glowSpecs = [
    { x: -1.95, y: 3.15, z: BACK_Z + 0.08, sx: 3.4, sy: 4.8, phase: 0.2 },
    { x: 0.0, y: 3.55, z: BACK_Z + 0.08, sx: 4.4, sy: 5.4, phase: 1.1 },
    { x: 1.95, y: 3.15, z: BACK_Z + 0.08, sx: 3.4, sy: 4.8, phase: 2.0 },
    { x: -13.05, y: 3.85, z: BACK_Z + 0.08, sx: 3.4, sy: 4.8, phase: 2.9 },
    { x: 13.10, y: 3.85, z: BACK_Z + 0.08, sx: 3.4, sy: 4.8, phase: 3.8 },
  ];
  const windowGlows = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  for (let i = 0; i < glowSpecs.length; i++) {
    const gs = glowSpecs[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffefc8,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(gs.x, gs.y, gs.z);
    sp.scale.set(gs.sx, gs.sy, 1);
    group.add(sp);
    windowGlows.push({ mat: spMat, phase: gs.phase, isCenter: i === 1 });
  }

  // ---------------------------------------------------------------------------
  // 7. 零 GC 颜色预分配与实时昼夜/天气/风速帧更新
  // ---------------------------------------------------------------------------
  const colSunWarm = new THREE.Color(0xfff1c9);
  const colDuskPeach = new THREE.Color(0xffbe86);
  const colNightMoon = new THREE.Color(0x93c5fd);
  const colMistDay = new THREE.Color(0xfff6e2);
  const colMistDusk = new THREE.Color(0xfbbf90);
  const colMistNight = new THREE.Color(0x3a64b0);
  const colPollenDay = new THREE.Color(0xfff0c6);
  const colPollenDusk = new THREE.Color(0xffcfa0);
  const colPollenNight = new THREE.Color(0xbce0ff);
  const colBackdropBaseEm = new THREE.Color(0xfffaf0);
  const colBackdropNightEm = new THREE.Color(0x9fbce8);
  const tmpCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.22;
    const fog = e.fogDensity || 0;
    const lightning = e.lightningFlash || 0;

    // 7a. 更新窗外微弧全景画幅（视差跟随 cameraX / playerX，昼夜色温平滑衔接）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -9.0, camMeta.maxX ?? 9.0);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpCol.copy(colBackdropBaseEm);
      if (night > 0.01) tmpCol.lerp(colBackdropNightEm, night * 0.72);
      backdrop.material.emissive.copy(tmpCol);
      backdrop.material.emissiveIntensity =
        0.48 + sun * 0.28 + dusk * 0.20 + night * 0.14 + lightning * 0.65;
    }

    // 7b. 两翼拱窗玻璃折射自发光响应昼夜与闪电
    tmpCol.copy(colSunWarm);
    if (dusk > 0.01) tmpCol.lerp(colDuskPeach, dusk * 0.75);
    if (night > 0.01) tmpCol.lerp(colNightMoon, night * 0.82);
    mats.sideGlass.emissive.copy(tmpCol);
    mats.sideGlass.emissiveIntensity = 0.14 + sun * 0.20 + dusk * 0.24 + night * 0.12 + lightning * 1.15;

    // 7c. 窗外大气光幕与柏树风摆
    tmpCol.copy(colMistDay);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    extAtmosphereMat.uniforms.uTime.value = elapsed;
    extAtmosphereMat.uniforms.uMistColor.value.copy(tmpCol);
    extAtmosphereMat.uniforms.uMistOpacity.value =
      0.08 + fog * 0.30 + dusk * 0.08 + night * 0.09;
    extAtmosphereMat.uniforms.uLightning.value = lightning;

    for (let i = 0; i < extFoliageClusters.length; i++) {
      extFoliageClusters[i].update(elapsed + i * 0.45, e);
    }
    for (let i = 0; i < extTrees.length; i++) {
      extTrees[i].update(elapsed + i * 0.35, e);
    }

    // 7d. 窗外露台庭院暖灯随暮色星夜亮起
    const lampLevel = 0.22 + dusk * 0.52 + night * 0.68 + fog * 0.22;
    for (let i = 0; i < extLampHalos.length; i++) {
      const flk = 0.93 + 0.07 * Math.sin(elapsed * 5.0 + i * 1.7);
      extLampHalos[i].opacity = Math.min(0.90, lampLevel * flk);
    }

    // 7e. 室内外体积阳光尘柱
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const scaleOp = item.kind === 'exterior'
          ? (0.68 + sun * 0.34 + dusk * 0.28 + night * 0.24)
          : (0.72 + sun * 0.36 + dusk * 0.30 + night * 0.16);
        item.handle.material.uniforms.uOpacity.value = Math.min(0.96, item.baseOpacity * scaleOp);
      }
    }

    // 7f. 窗外阳光花絮微粒更新（零分配原地更新 Float32Array）
    tmpCol.copy(colPollenDay);
    if (dusk > 0.01) tmpCol.lerp(colPollenDusk, dusk * 0.62);
    if (night > 0.01) tmpCol.lerp(colPollenNight, night * 0.78);
    pollenMat.color.copy(tmpCol);
    pollenMat.opacity = Math.min(0.84, 0.42 + sun * 0.28 + dusk * 0.18 + night * 0.14);

    const posAttr = pollenGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.45;
    for (let i = 0; i < pollenCount; i++) {
      const i3 = i * 3;
      const ph = pollenPhase[i];
      let x = arr[i3] + (pollenVel[i3] * gust + Math.sin(elapsed * 0.9 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + (pollenVel[i3 + 1] + Math.cos(elapsed * 1.15 + ph) * 0.16) * safeDt;
      let z = arr[i3 + 2] + (pollenVel[i3 + 2] + Math.sin(elapsed * 0.7 + ph) * 0.08) * safeDt;

      if (x > 17.5) x = -17.5;
      else if (x < -17.5) x = 17.5;
      if (y < 0.3) y = 7.9;
      else if (y > 8.1) y = 0.4;
      if (z < -11.8) z = -6.7;
      else if (z > -6.65) z = -11.6;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 7g. 窗格折射柔光晕呼吸
    tmpCol.copy(colSunWarm);
    if (dusk > 0.01) tmpCol.lerp(colDuskPeach, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colNightMoon, night * 0.80);
    const glowBase = 0.18 + sun * 0.16 + dusk * 0.14 + night * 0.09 + lightning * 0.38;
    for (let i = 0; i < windowGlows.length; i++) {
      const wg = windowGlows[i];
      const breathe = 0.90 + 0.10 * Math.sin(elapsed * 1.85 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.68, glowBase * (wg.isCenter ? 1.15 : 0.95) * breathe);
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
 * js/world3d/layers/parlor/near.js
 * 前景移轴框景、中景建筑解积木化与地坪反光/接地精修层 — 场景 #4「公爵府 · 阳光起居室」(parlor)
 *
 * 严格零 import、纯 LF 行尾约束；仅导出 enhanceNear(THREE, ctx, built)。
 * 核心职责：
 *  1. R2 前景电影级移轴框景（严格置于 z > walkBounds.maxZ + 0.5，中央主通道与四机位视野 100% 畅通）：
 *     三跨通透雪瓷大理石拱廊框（H.createExtrudedGothicArch）+ 皇家蓝与象牙金边垂坠落地丝绒窗帷
 *     （H.createDrapedFabricBanner）+ 鎏金束腰绳穗与顶部宫廷檐口收口；
 *  2. R3 中景沙龙立面解积木化：
 *     - 为中央巨幅法式落地花窗及东西两翼阳光拱窗增补斜角巴洛克-哥特石框与四叶草窗肋；
 *     - 运用 worldTex.bumps.marble / ashlar（安全 clone() 独立平铺）精修护墙框板、石膏齿饰檐口与凹槽壁柱线脚；
 *     - 在东西侧墙空墙段及前景双联石柱垂挂威斯特利亚皇家蓝香槟金优雅织锦挂毯；
 *  3. R4 阳光窗下抛光雪瓷大理石微光映带（自定义柔光反光 Shader，拒绝铺满变水坑）+
 *     绯红中央花毯前后鎏金压边与双层细流苏 + 全场景柱脚/沙发/茶几/壁炉/扶手椅/书柜/竖琴/留声机全量接触阴影。
 */

function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'parlor_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -14.5,
    maxX: 14.5,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5 = 3.1），稳落于地坪 z<=5.6 内
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.75, 4.35);
  const BACK_Z = -5.2;
  const ROOM_W = 30.8;
  const ROOM_H = 7.6;
  // 中央花毯顶面位于 y=0.0355，毯上家具接触阴影精确抬至 y=0.040 避免穿插 Z-fighting
  const CARPET_TOP_Y = 0.040;

  // 安全克隆共享 PBR 纹理并设置独立 repeat，绝不污染全局 worldTex 缓存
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

  // =========================================================================
  // 共享雪瓷大理石、灰泥浮雕与香槟金 PBR 材质库（全部由 tracker 托管）
  // =========================================================================
  const mats = {
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7f9fd,
      bumpMap: cloneRepeatMap(marbleBump, 2, 2),
      bumpScale: 0.020,
      roughnessMap: cloneRepeatMap(marbleRough, 2, 2),
      roughness: 0.28,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaeef6,
      bumpMap: cloneRepeatMap(marbleBump, 1.5, 1.5),
      bumpScale: 0.024,
      roughnessMap: cloneRepeatMap(marbleRough, 1.5, 1.5),
      roughness: 0.34,
      metalness: 0.07,
    })),
    ashlarCream: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5efe4,
      bumpMap: cloneRepeatMap(ashlarBump, 2, 2),
      bumpScale: 0.026,
      roughnessMap: cloneRepeatMap(ashlarRough, 2, 2),
      roughness: 0.62,
      metalness: 0.05,
    })),
    ashlarFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2ece0,
      bumpMap: cloneRepeatMap(ashlarBump, 14, 1),
      bumpScale: 0.028,
      roughnessMap: cloneRepeatMap(ashlarRough, 14, 1),
      roughness: 0.60,
      metalness: 0.05,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecd084,
      roughness: 0.24,
      metalness: 0.90,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd6ae54,
      roughness: 0.28,
      metalness: 0.85,
    })),
    royalCord: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1648b8,
      roughness: 0.72,
      metalness: 0.12,
    })),
    iceSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbe0f6,
      roughness: 0.26,
      metalness: 0.72,
    })),
  };

  // 收集全部垂坠布料用于零 GC 柔和室内气流摆动
  const swayingFabrics = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  function addContactShadow(x, z, w, d, opacity = 0.38, { shape = 'oval', y = 0.009, rotY = 0, color = 0x1a1c28 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景电影级移轴框景（z = 4.35，中央 11.4m 大跨净空完全畅通）
  //    hero / near / props / far 四机位主视线均完全在 X∈[-5.70, +5.70] 内通过，零遮挡！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'parlor_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -10.90, width: 8.48 },
    { x: 0.0, width: 11.40 },
    { x: 10.90, width: 8.48 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 7.12,
      frameWidth: 0.46,
      depth: 0.50,
      springRatio: 0.65,
      color: 0xf4f7fc,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    });
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联石柱接缝处增补雪瓷大理石半圆线脚、香槟金柱头与雕花托架
  const coupledPierXs = [-6.16, 6.16];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.62, 0.68));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.18, 0.24, 0.78));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.24, 0.24, 0.78));
  const seamGoldGeo = tracker.geo(new THREE.BoxGeometry(1.30, 0.068, 0.82));
  const spandrelGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.19, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 2.31, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.ashlarCream);
    cap.position.set(px, 4.66, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 4.82, frontArchZ);
    const gem = new THREE.Mesh(spandrelGemGeo, mats.champagneGold);
    gem.position.set(px, 6.45, frontArchZ + 0.34);
    gem.scale.set(0.85, 1.35, 0.42);
    fgGroup.add(shaft, base, cap, goldBand, gem);
  }

  // 东西端头雪瓷收边壁柱与顶部连续宫廷檐口横梁（严丝合缝衔接到 y = 7.6 天花板）
  const endPierGeo = tracker.geo(new THREE.BoxGeometry(0.46, ROOM_H, 0.64));
  [-15.22, 15.22].forEach((ex) => {
    const ep = new THREE.Mesh(endPierGeo, mats.marbleRelief);
    ep.position.set(ex, ROOM_H * 0.5, frontArchZ);
    fgGroup.add(ep);
  });

  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.52, 0.66)), mats.ashlarFrieze);
  fgFrieze.position.set(0, ROOM_H - 0.26, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.072, 0.72)), mats.champagneGold);
  fgGoldFillet.position.set(0, ROOM_H - 0.52, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldFillet);

  // 前景皇家蓝与象牙金边垂坠落地丝绒窗帷（H.createDrapedFabricBanner，位于 z = 3.88）
  const fgCurtainZ = frontArchZ - 0.47;
  const fgCurtainConfigs = [
    { x: -14.56, w: 0.92, side: -1, primary: '#1648b8', accent: '#f2d896', phase: 0.3 },
    { x: -6.96, w: 0.94, side: 1, primary: '#1648b8', accent: '#f2d896', phase: 1.2 },
    { x: -5.36, w: 0.94, side: -1, primary: '#1648b8', accent: '#f2d896', phase: 2.1 },
    { x: 5.36, w: 0.94, side: 1, primary: '#1648b8', accent: '#f2d896', phase: 3.0 },
    { x: 6.96, w: 0.94, side: -1, primary: '#1648b8', accent: '#f2d896', phase: 3.9 },
    { x: 14.56, w: 0.92, side: 1, primary: '#1648b8', accent: '#f2d896', phase: 4.8 },
  ];

  const tieRingGeo = tracker.geo(new THREE.TorusGeometry(0.26, 0.025, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 10, 10));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.048, 0.24, 8));
  const tieCordGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.018, 0.14, 6));

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: 4.72,
      primaryColor: cc.primary,
      accentColor: cc.accent,
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.13,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    curtain.position.set(cc.x, 2.54, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.65);

    // 鎏金束腰绳穗组件（双层金环 + 雕花绳结 + 垂穗流苏）
    const tieRing = new THREE.Mesh(tieRingGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.18, 0.55, 1.0);
    tieRing.position.set(cc.x, 1.98, fgCurtainZ + 0.03);

    const innerCord = new THREE.Mesh(tieCordGeo, mats.royalCord);
    innerCord.position.set(cc.x - cc.side * 0.30, 1.88, fgCurtainZ + 0.06);

    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * 0.30, 1.98, fgCurtainZ + 0.06);

    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.30, 1.72, fgCurtainZ + 0.06);

    fgGroup.add(tieRing, innerCord, tieBoss, tieTassel);
  }

  // 拱肩上缘象牙奶油金边垂幔（柔化主跨顶部四角，高悬于 y=6.05 绝不挡吊灯与落地窗）
  [-10.90, 0.0, 10.90].forEach((bayX, bi) => {
    const offset = bi === 1 ? 4.65 : 3.35;
    [-1, 1].forEach((side) => {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: bi === 1 ? 1.56 : 1.32,
        height: 0.66,
        primaryColor: '#f5ebd8',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.075,
        tieBack: false,
        fringe: true,
        withRod: false,
        anchor: 'center',
      });
      swag.position.set(bayX + side * offset, 6.08, frontArchZ - 0.44);
      swag.rotation.z = side * 0.40;
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.4 + (side > 0 ? 0.6 : 0.0), 0.32);
    });
  });

  // =========================================================================
  // 2. R3 中景沙龙立面解积木化（斜角拱窗石框 + PBR 护墙浮雕板 + 齿饰檐口 + 织锦挂毯）
  // =========================================================================
  const midFacadeGroup = new THREE.Group();
  midFacadeGroup.name = 'parlor_near_midground_facade';
  group.add(midFacadeGroup);

  // 2a. 东西两翼新开阳光拱窗的斜角巴洛克-哥特雪瓷石框与四叶草窗肋（z = -5.06）
  const sideWinFrames = [
    { x: -13.05, y: 1.62, w: 2.34, h: 4.56 },
    { x: 13.10, y: 1.62, w: 2.34, h: 4.56 },
  ];
  for (let i = 0; i < sideWinFrames.length; i++) {
    const wf = sideWinFrames[i];
    const winArch = H.createExtrudedGothicArch(tracker, {
      width: wf.w,
      height: wf.h,
      frameWidth: 0.19,
      depth: 0.18,
      springRatio: 0.68,
      color: 0xf4f7fc,
      accentColor: 0xe8c776,
      tracery: true,
      pillarBases: false,
      withShadow: false,
    });
    winArch.position.set(wf.x, wf.y, BACK_Z + 0.12);
    midFacadeGroup.add(winArch);

    // 雕花雪瓷窗台滴水线、香槟金饰条与双石雕牛腿托架
    const sillTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.66, 0.12, 0.34)),
      mats.marbleRelief
    );
    sillTrim.position.set(wf.x, wf.y - 0.04, BACK_Z + 0.16);
    const sillGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wf.w + 0.72, 0.036, 0.37)),
      mats.champagneGold
    );
    sillGold.position.set(wf.x, wf.y - 0.11, BACK_Z + 0.17);
    midFacadeGroup.add(sillTrim, sillGold);

    [-wf.w * 0.44, wf.w * 0.44].forEach((ox) => {
      const corbel = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.18, 0.24, 0.26)),
        mats.marblePlinth
      );
      corbel.position.set(wf.x + ox, wf.y - 0.22, BACK_Z + 0.14);
      midFacadeGroup.add(corbel);
    });
  }

  // 2b. 中央 6.5m 巨幅法式落地花窗冠拱石雕精修（斜角雪瓷拱框外包，退让挂牌与窗帘杆）
  const centerCrownArch = H.createExtrudedGothicArch(tracker, {
    width: 6.46,
    height: 6.42,
    frameWidth: 0.26,
    depth: 0.22,
    springRatio: 0.78,
    color: 0xf6f8fc,
    accentColor: 0xecd084,
    tracery: false,
    pillarBases: true,
    withShadow: false,
  });
  centerCrownArch.position.set(0, 0, BACK_Z + 0.16);
  midFacadeGroup.add(centerCrownArch);

  // 2c. 后墙与东西侧墙石膏齿饰檐口（ashlar/plaster PBR 微浮雕，单批次 InstancedMesh）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.16));
    const dentilCoords = [];
    // 后墙顶檐下沿（避开壁柱中心）
    for (let dx = -14.4; dx <= 14.4; dx += 0.48) {
      dentilCoords.push([dx, ROOM_H - 0.56, BACK_Z + 0.26, 0]);
    }
    // 西侧墙顶檐
    for (let dz = -4.6; dz <= 4.6; dz += 0.52) {
      dentilCoords.push([-ROOM_W * 0.5 + 0.26, ROOM_H - 0.56, dz, Math.PI * 0.5]);
      dentilCoords.push([ROOM_W * 0.5 - 0.26, ROOM_H - 0.56, dz, -Math.PI * 0.5]);
    }
    const dentilInst = new THREE.InstancedMesh(dentilGeo, mats.ashlarCream, dentilCoords.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentilCoords.length; i++) {
      const [x, y, z, ry] = dentilCoords[i];
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentilInst.setMatrixAt(i, dummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    midFacadeGroup.add(dentilInst);
  }

  // 2d. 护墙板 PBR 大理石浮雕框板（worldTex.bumps.marble）与四角香槟金玫瑰铆钉
  const dadoPanels = [
    // 后墙空段（精确避开 ownroom -10.4..-8.0、壁炉 -7.3..-3.5、中央花窗 -3.5..+3.5、书柜 5.2..7.4）
    { x: -13.05, z: BACK_Z + 0.125, w: 2.24, rotY: 0 },
    { x: 4.35, z: BACK_Z + 0.125, w: 1.24, rotY: 0 },
    { x: 9.25, z: BACK_Z + 0.125, w: 2.86, rotY: 0 },
    { x: 13.10, z: BACK_Z + 0.125, w: 2.24, rotY: 0 },
    // 西墙空段（避开 nursery z=-1.4 宽1.76 与 hallway z=1.2 宽1.98）
    { x: -ROOM_W * 0.5 + 0.125, z: -3.72, w: 2.15, rotY: Math.PI * 0.5 },
    { x: -ROOM_W * 0.5 + 0.125, z: 3.35, w: 1.68, rotY: Math.PI * 0.5 },
    // 东墙空段（避开 dining z=0.2 宽2.20）
    { x: ROOM_W * 0.5 - 0.125, z: -2.95, w: 2.85, rotY: -Math.PI * 0.5 },
    { x: ROOM_W * 0.5 - 0.125, z: 2.85, w: 2.25, rotY: -Math.PI * 0.5 },
  ];
  const dadoPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.034, 0));

  for (let i = 0; i < dadoPanels.length; i++) {
    const dp = dadoPanels[i];
    const pg = new THREE.Group();
    pg.position.set(dp.x, 0.84, dp.z);
    pg.rotation.y = dp.rotY;

    const outerRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w, 0.96, 0.04)), mats.marblePlinth);
    const innerSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w - 0.16, 0.78, 0.052)), mats.marbleRelief);
    const goldInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dp.w - 0.24, 0.022, 0.06)), mats.champagneGold);
    goldInlay.position.y = 0.34;
    const goldInlayBot = goldInlay.clone();
    goldInlayBot.position.y = -0.34;
    pg.add(outerRim, innerSlab, goldInlay, goldInlayBot);

    const hx = (dp.w - 0.24) * 0.5;
    [[-hx, 0.30], [hx, 0.30], [-hx, -0.30], [hx, -0.30]].forEach(([ox, oy]) => {
      const pin = new THREE.Mesh(dadoPinGeo, mats.champagneGold);
      pin.position.set(ox, oy, 0.034);
      pg.add(pin);
    });
    midFacadeGroup.add(pg);
  }

  // 2e. 8 根后墙壁柱解积木化精修：大理石阶梯底座、双凹槽石肋与香槟金雕花托饰
  const pilasterXs = [-14.8, -11.3, -7.45, -3.45, 3.45, 7.2, 11.4, 14.8];
  const pilCollarGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.16, 0.46));
  const pilFluteGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.044, 5.42, 8));
  const pilCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.24, 0.44));

  for (let i = 0; i < pilasterXs.length; i++) {
    const px = pilasterXs[i];
    const collar = new THREE.Mesh(pilCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.08, BACK_Z + 0.20);
    const ribL = new THREE.Mesh(pilFluteGeo, mats.marbleRelief);
    ribL.position.set(px - 0.15, 3.12, BACK_Z + 0.29);
    const ribR = new THREE.Mesh(pilFluteGeo, mats.marbleRelief);
    ribR.position.set(px + 0.15, 3.12, BACK_Z + 0.29);
    const corbel = new THREE.Mesh(pilCorbelGeo, mats.ashlarCream);
    corbel.position.set(px, ROOM_H - 0.78, BACK_Z + 0.22);
    midFacadeGroup.add(collar, ribL, ribR, corbel);
  }

  // 2f. 威斯特利亚皇家蓝香槟金花纹织锦挂毯（H.createDrapedFabricBanner，悬挂于侧墙空段与前景高柱）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'parlor_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 西侧墙空墙段（避开育婴室门与长廊门）
    { x: -ROOM_W * 0.5 + 0.18, y: 3.68, z: -4.22, rotY: Math.PI * 0.5, style: 'banner', w: 0.96, h: 2.65, primary: '#1648b8', accent: '#f2d896', emblem: 'crystal', phase: 0.4 },
    { x: -ROOM_W * 0.5 + 0.18, y: 3.68, z: 3.18, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.24, h: 2.72, primary: '#1d4ea8', accent: '#f2d896', emblem: 'crest', phase: 1.3 },
    // 东侧墙空墙段（避开宴会厅双开门 z=0.2）
    { x: ROOM_W * 0.5 - 0.18, y: 3.68, z: -3.98, rotY: -Math.PI * 0.5, style: 'banner', w: 0.96, h: 2.65, primary: '#1648b8', accent: '#f2d896', emblem: 'crystal', phase: 2.2 },
    { x: ROOM_W * 0.5 - 0.18, y: 3.68, z: 3.45, rotY: -Math.PI * 0.5, style: 'banner', w: 0.96, h: 2.65, primary: '#1648b8', accent: '#f2d896', emblem: 'crystal', phase: 3.1 },
    // 前景双联石柱高位仪仗旗（高悬 y=5.48，与柱身齐平不占视野）
    { x: -6.16, y: 5.56, z: frontArchZ - 0.42, rotY: 0, style: 'banner', w: 0.68, h: 1.72, primary: '#1648b8', accent: '#f2d896', emblem: 'crystal', phase: 0.9 },
    { x: 6.16, y: 5.56, z: frontArchZ - 0.42, rotY: 0, style: 'banner', w: 0.68, h: 1.72, primary: '#1648b8', accent: '#f2d896', emblem: 'crystal', phase: 2.6 },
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
      pleats: ts.style === 'tapestry' ? 4 : 3,
      foldDepth: ts.style === 'tapestry' ? 0.075 : 0.06,
      swallowtail: ts.style === 'banner',
      tieBack: false,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    tap.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) tap.rotation.y = ts.rotY;
    tapestryGroup.add(tap);
    registerFabric(tap, ts.phase, 0.42);
  }

  // =========================================================================
  // 3. R4 阳光落地窗抛光大理石微光映带 + 地毯鎏金压边流苏 + 全场景接触阴影
  // =========================================================================

  // 3a. 落地窗前雪瓷大理石迎宾阶的鎏金包边与优雅阳光窗格柔映光带（非水坑，纯抛光石面晴光映影）
  const inlayTrimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.036, 1.38)), mats.champagneGold);
  inlayTrimL.position.set(-3.60, 0.020, BACK_Z + 0.68);
  const inlayTrimR = inlayTrimL.clone();
  inlayTrimR.position.x = 3.60;
  const inlayTrimF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.26, 0.036, 0.06)), mats.champagneGold);
  inlayTrimF.position.set(0, 0.020, BACK_Z + 1.36);
  group.add(inlayTrimL, inlayTrimR, inlayTrimF);

  // 自定义 GLSL 抛光大理石晴光窗格映带（轻盈、克制、随昼夜色温自然流转）
  const sunlitFloorSheenMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xfff1c9) },
      uIntensity: { value: 0.24 },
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
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        // 三扇法式窗格的柔和透光投影带
        float paneX = smoothstep(0.02, 0.14, vUv.x) * smoothstep(0.98, 0.86, vUv.x);
        float mullion1 = 1.0 - 0.65 * exp(-pow((vUv.x - 0.333) / 0.022, 2.0));
        float mullion2 = 1.0 - 0.65 * exp(-pow((vUv.x - 0.667) / 0.022, 2.0));
        float barH = 1.0 - 0.45 * exp(-pow((vUv.y - 0.48) / 0.035, 2.0));
        float edgeZ = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.32, vUv.y);
        float shimmer = 0.90 + 0.10 * sin(vUv.x * 18.0 + uTime * 0.65) * cos(vUv.y * 10.0 - uTime * 0.45);
        float alpha = paneX * mullion1 * mullion2 * barH * edgeZ * shimmer * uIntensity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  }));
  const marbleSheenGeo = tracker.geo(new THREE.PlaneGeometry(6.75, 1.24));
  marbleSheenGeo.rotateX(-Math.PI * 0.5);
  const marbleSheenMesh = new THREE.Mesh(marbleSheenGeo, sunlitFloorSheenMat);
  marbleSheenMesh.position.set(0.0, 0.036, BACK_Z + 0.72);
  marbleSheenMesh.renderOrder = 2;
  group.add(marbleSheenMesh);

  // 橡木拼花地坪上紧贴窗前大理石阶的微弱斜阳高光带（轻薄透明，仅强化日光纵深感）
  const oakSheenGeo = tracker.geo(new THREE.PlaneGeometry(6.2, 1.45));
  oakSheenGeo.rotateX(-Math.PI * 0.5);
  const oakSheenMesh = new THREE.Mesh(oakSheenGeo, sunlitFloorSheenMat);
  oakSheenMesh.position.set(0.28, 0.014, BACK_Z + 2.02);
  oakSheenMesh.renderOrder = 2;
  group.add(oakSheenMesh);

  // 3b. 中央绯红花毯（X∈[-6.7,+7.1], Z∈[-3.2,+2.5]）前后鎏金压边条、四角雕花铜护角与细密流苏
  const carpetTrimGroup = new THREE.Group();
  carpetTrimGroup.name = 'parlor_near_carpet_trim';
  group.add(carpetTrimGroup);

  const edgeBarGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 13.86, 8));
  edgeBarGeo.rotateZ(Math.PI * 0.5);
  [-3.21, 2.51].forEach((cz) => {
    const bar = new THREE.Mesh(edgeBarGeo, mats.gildedBrass);
    bar.position.set(0.2, 0.034, cz);
    carpetTrimGroup.add(bar);
  });

  // 四角雕刻香槟金地毯护角扣
  const cornerGuardGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.022, 0.26));
  const cornerPinGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.02, 0.016, 8));
  [
    [-6.66, -3.16],
    [7.06, -3.16],
    [-6.66, 2.46],
    [7.06, 2.46],
  ].forEach(([cx, cz]) => {
    const guard = new THREE.Mesh(cornerGuardGeo, mats.champagneGold);
    guard.position.set(cx, 0.036, cz);
    const pin = new THREE.Mesh(cornerPinGeo, mats.gildedBrass);
    pin.position.set(cx, 0.049, cz);
    carpetTrimGroup.add(guard, pin);
  });

  // 前后边沿细密香槟金流苏（InstancedMesh 零多余 DrawCall，低矮 y=0.015 不绊脚）
  const frontBackFringeGeo = tracker.geo(new THREE.BoxGeometry(0.045, 0.016, 0.15));
  const fbFringeXs = [];
  for (let fx = -6.55; fx <= 6.95; fx += 0.26) fbFringeXs.push(fx);
  const fbFringeInst = new THREE.InstancedMesh(frontBackFringeGeo, mats.champagneGold, fbFringeXs.length * 2);
  {
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < fbFringeXs.length; i++) {
      dummy.position.set(fbFringeXs[i], 0.014, -3.28);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fbFringeInst.setMatrixAt(idx++, dummy.matrix);

      dummy.position.set(fbFringeXs[i], 0.014, 2.58);
      dummy.updateMatrix();
      fbFringeInst.setMatrixAt(idx++, dummy.matrix);
    }
    fbFringeInst.instanceMatrix.needsUpdate = true;
    carpetTrimGroup.add(fbFringeInst);
  }

  // 通往希尔维亚房间的冰蓝小毯（X=-9.2, Z=-3.55）银边压杆与接地柔影
  const iceBarGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 1.58, 8));
  iceBarGeo.rotateZ(Math.PI * 0.5);
  [-4.85, -2.25].forEach((iz) => {
    const ib = new THREE.Mesh(iceBarGeo, mats.iceSilver);
    ib.position.set(-9.2, 0.025, iz);
    carpetTrimGroup.add(ib);
  });
  addContactShadow(-9.2, -3.55, 1.85, 2.88, 0.26, { shape: 'rect', y: 0.007 });

  // 3c. 全场景柱脚、壁炉、沙发、扶手椅、茶几、书柜、竖琴、留声机、盆景与地毯接触阴影（彻底消除漂浮感）
  // 8 根后墙壁柱与前景拱廊柱脚
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], BACK_Z + 0.26, 1.04, 0.82, 0.36, { shape: 'rect', y: 0.009 });
  }
  [-15.22, -6.16, 6.16, 15.22].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.66, 1.16, 0.42, { shape: 'rect', y: 0.009 });
  });

  // 中央法式落地窗左右门柱 + 希尔维亚房间门柱
  addContactShadow(-3.33, BACK_Z + 0.28, 0.88, 0.88, 0.36, { shape: 'rect', y: 0.036 });
  addContactShadow(3.33, BACK_Z + 0.28, 0.88, 0.88, 0.36, { shape: 'rect', y: 0.036 });
  addContactShadow(-10.30, BACK_Z + 0.22, 0.52, 0.62, 0.32, { shape: 'rect', y: 0.009 });
  addContactShadow(-8.10, BACK_Z + 0.22, 0.52, 0.62, 0.32, { shape: 'rect', y: 0.009 });

  // 壁炉、炉台、火钳架、桦木柴火篮与炉前暖垫
  addContactShadow(-5.4, -4.22, 4.25, 1.76, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-3.75, -4.15, 0.72, 0.72, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(-7.05, -4.16, 0.82, 0.82, 0.40, { shape: 'oval', y: 0.009 });
  addContactShadow(-5.4, -2.95, 3.65, 1.98, 0.24, { shape: 'oval', y: CARPET_TOP_Y - 0.001 });

  // 主酒红长沙发、雾蓝扶手椅、脚凳、奶油单人椅与白色蕾丝圆茶几（全部落于绯红花毯上 y=0.040）
  addContactShadow(2.6, -2.62, 3.55, 1.48, 0.46, { shape: 'rect', y: CARPET_TOP_Y });
  addContactShadow(-2.68, -2.78, 1.76, 1.42, 0.44, { shape: 'rect', y: CARPET_TOP_Y, rotY: 0.54 });
  addContactShadow(-1.95, -1.95, 1.02, 1.02, 0.42, { shape: 'oval', y: CARPET_TOP_Y });
  addContactShadow(5.25, -2.65, 1.74, 1.40, 0.44, { shape: 'rect', y: CARPET_TOP_Y, rotY: -0.52 });
  addContactShadow(2.6, -0.35, 3.12, 2.16, 0.44, { shape: 'oval', y: CARPET_TOP_Y });

  // 贵族书架、鎏金踏板竖琴、琴凳、乐谱架、留声机与角落盆景（落于橡木地板 y=0.009）
  addContactShadow(6.3, -4.78, 2.48, 0.98, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(8.8, -3.2, 1.56, 1.48, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(7.72, -2.85, 0.94, 0.94, 0.40, { shape: 'oval', y: 0.009 });
  addContactShadow(9.82, -2.65, 0.84, 0.84, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(11.4, -3.8, 1.32, 1.32, 0.46, { shape: 'rect', y: 0.009, rotY: -0.58 });
  addContactShadow(-13.8, -4.1, 1.05, 1.05, 0.40, { shape: 'oval', y: 0.009 });
  addContactShadow(13.9, -4.1, 1.05, 1.05, 0.40, { shape: 'oval', y: 0.009 });

  // 中央花毯四周边缘咬地软影带 + 后墙踢脚线轻影
  addContactShadow(0.2, -3.28, 14.2, 0.46, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(0.2, 2.58, 14.2, 0.46, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(-6.80, -0.35, 0.52, 5.98, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(7.20, -0.35, 0.52, 5.98, 0.28, { shape: 'rect', y: 0.007 });

  // =========================================================================
  // 4. 实时帧更新：零 GC 室内微风帷幕与挂毯轻拂 + 落地窗阳光地板映带色温呼吸
  // =========================================================================
  const draftEnv = { windStrength: 0.22 };
  const colSheenDay = new THREE.Color(0xfff1c9);
  const colSheenDusk = new THREE.Color(0xffbe82);
  const colSheenNight = new THREE.Color(0x9bc5ff);
  const tmpSheenCol = new THREE.Color();
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const e = env || {};
    const rawWind = typeof e.windStrength === 'number' ? e.windStrength : 0.22;
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const fog = e.fogDensity || 0;
    const flash = e.lightningFlash || 0;

    // 4a. 落地窗前抛光大理石晴光映带随昼夜/闪电渐变
    tmpSheenCol.copy(colSheenDay);
    if (dusk > 0.01) tmpSheenCol.lerp(colSheenDusk, dusk * 0.72);
    if (night > 0.01) tmpSheenCol.lerp(colSheenNight, night * 0.80);
    sunlitFloorSheenMat.uniforms.uTime.value = elapsed;
    sunlitFloorSheenMat.uniforms.uColor.value.copy(tmpSheenCol);
    sunlitFloorSheenMat.uniforms.uIntensity.value = Math.min(
      0.42,
      (0.14 + sun * 0.15 + dusk * 0.14 + night * 0.08 + flash * 0.22) * (1.0 - fog * 0.35)
    );

    // 4b. 前景皇家蓝丝绒帷幕与织锦挂毯柔和气流摆动
    const n = swayingFabrics.length;
    if (n === 0) return;
    const baseDraft = 0.14 + rawWind * 0.36;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < n; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }
    frameTick++;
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
 * js/world3d/layers/parlor/props.js
 * 英雄级沙龙贵族器物、次级生活微细节与原著风 [E] 微交互层 — 场景 #4「公爵府 · 阳光起居室」(parlor)
 *
 * 严格零 import、纯 LF 行尾约束；仅导出 enhanceProps(THREE, ctx, built)。
 * 核心职责：
 *  1. R5 英雄级定制贵族沙龙器物组（全部置于空闲沙龙展位，绝不与原有沙发/茶几/竖琴/出口/NPC穿模）：
 *     - 招牌定制器物 ①：雕花胡桃木鎏金三层下午茶甜点推车（LatheGeometry 车制轮毂与雕花立柱 +
 *       ExtrudeGeometry 倒角椭圆胡桃木托盘嵌雪瓷大理石面 + H.createTeaServiceSet 完整三姐妹雪瓷皇家蓝银边茶具组
 *       与三层点心塔 + 蜂蜜杏仁玛德琳碟），位于 (-2.12, 0, 2.30)，精准落于 hero/near/props 黄金视角；
 *     - 招牌定制器物 ②：雕花胡桃木双层沙龙手记边几（-4.45, 0, 2.38）+ H.createDetailedBookstack 时尚画报/乐谱与
 *       翻开的《三姐妹午后茶会记录》+ LatheGeometry 青花雪瓷花瓶与 H.createLayeredFoliageCluster 冰蓝绣球白玫瑰；
 *     - 招牌定制器物 ③：琉璃雪瓷花架盆景柱台（7.05, 0, 2.38）+ 东西翼雕花边几（-10.2, 2.55 与 10.6, 2.55）；
 *     - 4 幅巴洛克描金框油画（H.createOrnateFramePainting，含暖光画灯，覆盖领地田园、海岸晴帆、雪谷与静物）；
 *     - 3 盏优雅室内落地烛台灯柱（H.createCarvedLanternPost，严格控制全场景 3 层合计新增 PointLight <= 1，且 isSoftware 时为 0）；
 *  2. R6 次级微细节：室内冰蓝绣球/白玫瑰雪瓷花钵盆景、可逆替换原低模尖锥盆栽/硬圆锥壁炉火苗/壁炉台红球花束、
 *     散落雪白香槟花瓣与请柬卡片（H.createGroundScatterCluster）、全量 H.createContactShadowDecal 接地；
 *  3. R7 动态呼吸：茶雾柔升、绣球花叶轻摆、柔和体积壁炉火苗与烛火微颤、茶桌与推车微尘光粒流动（零每帧 GC）；
 *  4. R8 新增 2 处克制明朗的西幻轻小说风 [E] 微交互（与原有 5 出口、5 交互、NPC 爱丽丝零重叠）：
 *     - 「品尝推车上的蜂蜜杏仁茶点」（-2.02, 1.32）
 *     - 「翻阅三姐妹午后茶会手记」（-4.45, 1.35）
 */

const TROLLEY_PASTRY_NOTES = [
  '取了一枚刚温好的蜂蜜杏仁茶点，外壳酥脆得轻轻一碰就掉渣，配着微苦的伯爵茶正合适——能在阳光底下这样慢悠悠地度过午后，果然是转生以来最让人松口气的日常。',
  '银碟边缘留着一张厨娘写的小便签：“蜂蜜特意少放了半勺，按希尔维亚小姐喜欢的清爽甜度烤的。”难怪这回吃起来一点也不腻。',
  '碧翠丝习惯先挑最底层的司康，爱丽丝总盯着顶层的草莓马卡龙不放；至于这碟安静摆在一旁的杏仁小饼，倒成了我独享的午后小秘密。',
];

const TEA_CHRONICLE_NOTES = [
  '翻开摊在边几上的《三姐妹午后茶会手记》：前几页是碧翠丝工整的红茶产区笔记，末尾添了一行小字——“今日希尔维亚练完魔力控制后小憩了半刻钟，脸色比上周安稳许多。”',
  '手记夹着一张压平的白玫瑰干花书签，旁边记着上月雨天的茶单：烤苹果司康配肉桂暖茶，角落里还贴着爱丽丝用蓝蜡笔补画的小雪花印章。',
  '纸页边缘记着几首竖琴午后曲目，最末一页留着大段空白。合上笔帽时窗外正好掠过一阵暖风——以后把更多清闲无事的晴天都写进这本册子里，好像也不错。',
];

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'parlor_layer_props';

  const updaters = [];
  const pendingTimers = new Set();
  const restorers = [];
  const CARPET_TOP_Y = 0.040;

  function hideTemporarily(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prevVisible; });
  }

  function scheduleLater(fn, ms) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      fn();
    }, ms);
    pendingTimers.add(id);
    return id;
  }

  // =========================================================================
  // 共享精工材质与程序化青花雪瓷/黄铜铭牌纹理（兼容无 DOM 的 Node 环境）
  // =========================================================================
  function makeHydrangeaPorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#fbfdff');
    bg.addColorStop(0.5, '#eef5fc');
    bg.addColorStop(1.0, '#dce8f6');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 皇家蓝釉带与香槟金细线
    g.fillStyle = '#1658eb';
    g.fillRect(0, 14, 256, 9);
    g.fillRect(0, 224, 256, 9);
    g.fillStyle = '#e8c776';
    g.fillRect(0, 25, 256, 3);
    g.fillRect(0, 56, 256, 3);
    g.fillRect(0, 219, 256, 3);

    // 瓶腹冰蓝绣球花团与鎏金枝叶
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 138;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.fillStyle = p % 2 === 0 ? 'rgba(56,189,248,0.68)' : 'rgba(22,88,235,0.72)';
        g.beginPath();
        g.arc(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 7.5, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 6, 0, Math.PI * 2);
      g.fill();

      g.strokeStyle = 'rgba(214,174,84,0.85)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(cx + 18, cy + 4);
      g.quadraticCurveTo(cx + 32, cy - 22, cx + 46, cy + 4);
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeSalonCardTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 112;
    const g = c.getContext('2d');
    g.fillStyle = '#fffdf6';
    g.fillRect(0, 0, 160, 112);
    g.strokeStyle = '#e5c16b';
    g.lineWidth = 5;
    g.strokeRect(5, 5, 150, 102);
    g.strokeStyle = '#1658eb';
    g.lineWidth = 1.5;
    g.strokeRect(12, 12, 136, 88);
    g.fillStyle = '#1e3a8a';
    g.font = 'italic bold 16px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('Vesteria Salon', 80, 44);
    g.fillStyle = '#78716c';
    g.font = '12px Georgia, serif';
    g.fillText('Afternoon Tea', 80, 68);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const warmWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('warm').map
    : null;
  const darkWoodMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c3823,
      map: darkWoodMap || warmWoodMap || null,
      roughness: 0.42,
      metalness: 0.08,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x412516,
      roughness: 0.38,
      metalness: 0.10,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7fafe,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.90,
      clearcoatRoughness: 0.10,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.24,
      metalness: 0.90,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4a94f,
      roughness: 0.28,
      metalness: 0.85,
    })),
    silver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6eef8,
      roughness: 0.16,
      metalness: 0.92,
    })),
    crystalGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      roughness: 0.06,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.72,
    })),
    porcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeHydrangeaPorcelainTex(),
      roughness: 0.13,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
    })),
    linen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      roughness: 0.86,
      side: THREE.DoubleSide,
    })),
    royalVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a44a8,
      roughness: 0.82,
      metalness: 0.05,
    })),
    honeyPastry: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2a44c,
      roughness: 0.56,
    })),
    almondGlaze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff5db,
      roughness: 0.34,
    })),
    hydrangeaIce: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbce3ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.12,
      roughness: 0.56,
    })),
    hydrangeaBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7cb8f8,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.08,
      roughness: 0.58,
    })),
    whiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffdf8,
      emissive: new THREE.Color(0xfff5e0),
      emissiveIntensity: 0.08,
      roughness: 0.54,
    })),
    softLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4f8c5b,
      roughness: 0.68,
      side: THREE.DoubleSide,
    })),
    salonCard: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeSalonCardTex(),
      color: 0xffffff,
      roughness: 0.72,
    })),
    waxSeal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb91c3c,
      roughness: 0.36,
      metalness: 0.14,
    })),
  };

  // =========================================================================
  // 复用的精雕子组件工厂：ExtrudeGeometry 倒角轮廓、雪瓷绣球白玫瑰花瓶、雕花胡桃木边几
  // =========================================================================
  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.015) {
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

  function makeOvalShape(rx, rz) {
    const sh = new THREE.Shape();
    sh.absellipse(0, 0, rx, rz, 0, Math.PI * 2, false, 0);
    sh.closePath();
    return sh;
  }

  function makeSalonShape(halfW, depth) {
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

  // 车削雪瓷青花花瓶几何 + 绣球白玫瑰插花构建器
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.086, 0.0),
    new THREE.Vector2(0.080, 0.024),
    new THREE.Vector2(0.046, 0.056),
    new THREE.Vector2(0.044, 0.082),
    new THREE.Vector2(0.098, 0.148),
    new THREE.Vector2(0.122, 0.218),
    new THREE.Vector2(0.096, 0.285),
    new THREE.Vector2(0.056, 0.332),
    new THREE.Vector2(0.070, 0.370),
    new THREE.Vector2(0.086, 0.390),
    new THREE.Vector2(0.072, 0.394),
    new THREE.Vector2(0.046, 0.352),
  ];
  const vaseGeo = tracker.geo(new THREE.LatheGeometry(vaseProfile, 22));
  const hydrangeaFloretGeo = tracker.geo(new THREE.DodecahedronGeometry(0.052, 0));
  const roseBudGeo = tracker.geo(new THREE.DodecahedronGeometry(0.036, 0));
  const leafBladeGeo = tracker.geo(new THREE.ConeGeometry(0.038, 0.17, 5));

  function createHydrangeaRoseVase({ scale = 1.0, seed = 13 } = {}) {
    const vg = new THREE.Group();
    const body = new THREE.Mesh(vaseGeo, mats.porcelain);
    body.castShadow = true;
    vg.add(body);

    const lipGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.0055, 8, 22)), mats.gold);
    lipGold.rotation.x = Math.PI * 0.5;
    lipGold.position.y = 0.390;
    const footSilver = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.006, 8, 22)), mats.silver);
    footSilver.rotation.x = Math.PI * 0.5;
    footSilver.position.y = 0.012;
    vg.add(lipGold, footSilver);

    vg.add(H.createContactShadowDecal(tracker, { w: 0.24, d: 0.24, opacity: 0.32, y: 0.004 }));

    // 瓶口饱满冰蓝绣球与白玫瑰（H.createLayeredFoliageCluster + 3D 立体花球）
    const foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: 'frostBloom',
      width: 0.48,
      height: 0.36,
      depth: 0.48,
      layers: 6,
      color: 0xecf6ff,
      swayAmp: 0.018,
      withShadow: false,
      seed,
    });
    foliage.position.set(0, 0.34, 0);
    vg.add(foliage);

    const crown = new THREE.Group();
    crown.position.set(0, 0.39, 0);
    const bloomCoords = [
      [0.0, 0.16, 0.0, 1.15, 'ice'],
      [-0.11, 0.11, 0.07, 1.0, 'blue'],
      [0.11, 0.12, 0.06, 1.02, 'white'],
      [-0.08, 0.09, -0.09, 0.96, 'white'],
      [0.09, 0.10, -0.08, 0.95, 'ice'],
      [0.0, 0.07, 0.13, 0.90, 'blue'],
      [0.02, 0.14, -0.11, 0.92, 'white'],
    ];
    for (let i = 0; i < bloomCoords.length; i++) {
      const [bx, by, bz, bs, kind] = bloomCoords[i];
      const mat = kind === 'blue' ? mats.hydrangeaBlue : kind === 'ice' ? mats.hydrangeaIce : mats.whiteRose;
      const geo = kind === 'white' ? roseBudGeo : hydrangeaFloretGeo;
      const m = new THREE.Mesh(geo, mat);
      m.position.set(bx, by, bz);
      m.scale.set(bs, bs * 0.88, bs);
      m.rotation.set(i * 0.5, i * 1.2, i * 0.3);
      crown.add(m);
    }
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2 + 0.25;
      const lf = new THREE.Mesh(leafBladeGeo, mats.softLeaf);
      lf.position.set(Math.cos(ang) * 0.14, 0.055, Math.sin(ang) * 0.14);
      lf.rotation.set(Math.sin(ang) * 0.82, ang, -Math.cos(ang) * 0.82);
      lf.scale.set(1.0, 1.0, 0.34);
      crown.add(lf);
    }
    vg.add(crown);

    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      foliage.sway(elapsed, 0.38);
      crown.rotation.z = Math.sin(elapsed * 1.22 + seed) * 0.015;
    });
    return vg;
  }

  // 车削胡桃木雕花边几桌腿
  const turnedLegProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.040, 0.045),
    new THREE.Vector2(0.026, 0.088),
    new THREE.Vector2(0.034, 0.24),
    new THREE.Vector2(0.046, 0.28),
    new THREE.Vector2(0.030, 0.34),
    new THREE.Vector2(0.036, 0.58),
    new THREE.Vector2(0.050, 0.66),
    new THREE.Vector2(0.042, 0.76),
  ];
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(turnedLegProfile, 12));
  const legCollarGeo = tracker.geo(new THREE.TorusGeometry(0.045, 0.007, 6, 14));
  legCollarGeo.rotateX(Math.PI * 0.5);

  function createCarvedSalonConsole({ width = 1.68, depth = 0.74, height = 0.82, shadowY = 0.009 } = {}) {
    const cg = new THREE.Group();
    const hw = width * 0.5;
    const bevel = 0.014;
    const topThick = 0.044;

    // 1. 倒角双弧胡桃木台面 + 嵌入雪瓷白大理石面
    const topGeo = buildExtrudedPlanGeo(makeSalonShape(hw, depth), topThick, bevel);
    const topMesh = new THREE.Mesh(topGeo, mats.walnut);
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    cg.add(topMesh);

    const inlayGeo = buildExtrudedPlanGeo(makeSalonShape(hw - 0.055, depth - 0.055), 0.012, 0.004);
    const inlayMesh = new THREE.Mesh(inlayGeo, mats.snowMarble);
    inlayMesh.position.y = height - 0.002;
    cg.add(inlayMesh);

    // 2. 雕花木裙边与香槟金花饰扣
    const apronGeo = buildExtrudedPlanGeo(makeSalonShape(hw - 0.06, depth - 0.06), 0.10, 0.008);
    const apron = new THREE.Mesh(apronGeo, mats.walnutDark);
    apron.position.y = height - topThick - bevel - 0.005;
    cg.add(apron);

    const rosGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 0.02, 8));
    rosGeo.rotateX(Math.PI * 0.5);
    [-1, 1].forEach((side) => {
      [-hw * 0.42, 0, hw * 0.42].forEach((ox) => {
        const ros = new THREE.Mesh(rosGeo, mats.gold);
        ros.position.set(ox, height - 0.11, side * (depth * 0.5 - 0.02));
        cg.add(ros);
      });
    });

    // 3. 四根车削胡桃木桌腿 + 黄铜套环 + 底层置物搁板
    const legScaleY = (height - topThick - bevel - 0.02) / 0.76;
    const legPts = [
      [-hw + 0.30, -depth * 0.30],
      [hw - 0.30, -depth * 0.30],
      [-hw + 0.30, depth * 0.30],
      [hw - 0.30, depth * 0.30],
    ];
    for (let i = 0; i < legPts.length; i++) {
      const [lx, lz] = legPts[i];
      const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      leg.castShadow = true;
      const c1 = new THREE.Mesh(legCollarGeo, mats.gold);
      c1.position.set(lx, 0.055 * legScaleY, lz);
      const c2 = new THREE.Mesh(legCollarGeo, mats.gold);
      c2.position.set(lx, 0.64 * legScaleY, lz);
      cg.add(leg, c1, c2);
    }

    const shelfGeo = buildExtrudedPlanGeo(makeSalonShape(hw - 0.16, depth - 0.16), 0.024, 0.006);
    const shelf = new THREE.Mesh(shelfGeo, mats.walnutDark);
    shelf.position.y = 0.23;
    cg.add(shelf);

    // 4. 落地接触阴影
    cg.add(H.createContactShadowDecal(tracker, {
      w: width + 0.34,
      d: depth + 0.34,
      opacity: 0.44,
      y: shadowY,
    }));

    return { group: cg, surfaceY: height + 0.002, shelfY: 0.242 };
  }

  // =========================================================================
  // 1. R5 招牌定制英雄器物 ①：雕花胡桃木鎏金三层下午茶甜点推车
  //    位于 (-2.12, 0, 2.30)，精准落于 hero/near/props 三机位黄金构图位，中央通道 [-1.2..+1.2] 100% 畅通！
  // =========================================================================
  const trolleyGroup = new THREE.Group();
  trolleyGroup.name = 'parlor_hero_tea_trolley';
  trolleyGroup.position.set(-2.12, 0, 2.30);
  trolleyGroup.rotation.y = 0.24;
  group.add(trolleyGroup);

  const TROLLEY_RX = 0.68;
  const TROLLEY_RZ = 0.42;
  const TROLLEY_TOP_Y = 0.84;
  const TROLLEY_MID_Y = 0.54;
  const TROLLEY_LOW_Y = 0.24;

  // 推车接触阴影（落于中央绯红花毯顶面 y = 0.041）
  trolleyGroup.add(H.createContactShadowDecal(tracker, {
    w: 1.72,
    d: 1.24,
    opacity: 0.46,
    y: CARPET_TOP_Y + 0.001,
  }));

  // 1a. 三层倒角椭圆胡桃木托盘 + 顶层雪瓷大理石嵌板 + 鎏金雕花护栏围杆
  const topTrayGeo = buildExtrudedPlanGeo(makeOvalShape(TROLLEY_RX, TROLLEY_RZ), 0.036, 0.012);
  const topTray = new THREE.Mesh(topTrayGeo, mats.walnut);
  topTray.position.y = TROLLEY_TOP_Y - 0.012;
  topTray.castShadow = true;
  topTray.receiveShadow = true;

  const topMarbleGeo = buildExtrudedPlanGeo(makeOvalShape(TROLLEY_RX - 0.055, TROLLEY_RZ - 0.048), 0.010, 0.004);
  const topMarble = new THREE.Mesh(topMarbleGeo, mats.snowMarble);
  topMarble.position.y = TROLLEY_TOP_Y;

  const midTrayGeo = buildExtrudedPlanGeo(makeOvalShape(TROLLEY_RX - 0.04, TROLLEY_RZ - 0.035), 0.028, 0.009);
  const midTray = new THREE.Mesh(midTrayGeo, mats.walnutDark);
  midTray.position.y = TROLLEY_MID_Y;

  const lowTray = new THREE.Mesh(midTrayGeo, mats.walnut);
  lowTray.position.y = TROLLEY_LOW_Y;
  trolleyGroup.add(topTray, topMarble, midTray, lowTray);

  // 顶层与底层鎏金围栏椭圆扶手 + 12 根细车制护栏立杆
  const railRingGeo = tracker.geo(new THREE.TorusGeometry(1.0, 0.013, 8, 36));
  railRingGeo.rotateX(Math.PI * 0.5);
  const topRail = new THREE.Mesh(railRingGeo, mats.gold);
  topRail.scale.set(TROLLEY_RX - 0.025, 1.0, TROLLEY_RZ - 0.022);
  topRail.position.y = TROLLEY_TOP_Y + 0.072;
  const lowRail = new THREE.Mesh(railRingGeo, mats.brass);
  lowRail.scale.set(TROLLEY_RX - 0.06, 1.0, TROLLEY_RZ - 0.052);
  lowRail.position.y = TROLLEY_LOW_Y + 0.064;
  trolleyGroup.add(topRail, lowRail);

  const railSpindleGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.010, 0.074, 6));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const sp = new THREE.Mesh(railSpindleGeo, mats.gold);
    sp.position.set(Math.cos(a) * (TROLLEY_RX - 0.028), TROLLEY_TOP_Y + 0.036, Math.sin(a) * (TROLLEY_RZ - 0.025));
    trolleyGroup.add(sp);
  }

  // 1b. 四根车削黄铜雕花立柱 + S 型弯曲推手（TubeGeometry + LatheGeometry 手柄）
  const trolleyPostProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.022, 0.02),
    new THREE.Vector2(0.018, 0.16),
    new THREE.Vector2(0.028, 0.22),
    new THREE.Vector2(0.018, 0.30),
    new THREE.Vector2(0.028, 0.52),
    new THREE.Vector2(0.018, 0.62),
    new THREE.Vector2(0.024, 0.72),
  ];
  const trolleyPostGeo = tracker.geo(new THREE.LatheGeometry(trolleyPostProfile, 10));
  const postAngles = [0.22, 0.78, 1.22, 1.78];
  for (let i = 0; i < postAngles.length; i++) {
    const a = postAngles[i] * Math.PI;
    const post = new THREE.Mesh(trolleyPostGeo, mats.gold);
    post.position.set(Math.cos(a) * (TROLLEY_RX - 0.08), 0.14, Math.sin(a) * (TROLLEY_RZ - 0.06));
    trolleyGroup.add(post);
  }

  // 右侧弧形推手架 + 车削胡桃木推柄
  [-0.24, 0.24].forEach((hz) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(TROLLEY_RX - 0.06, TROLLEY_TOP_Y + 0.01, hz),
      new THREE.Vector3(TROLLEY_RX + 0.11, TROLLEY_TOP_Y + 0.06, hz),
      new THREE.Vector3(TROLLEY_RX + 0.18, TROLLEY_TOP_Y + 0.17, hz),
    ]);
    trolleyGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.013, 8, false)), mats.gold));
  });
  const handleGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.019, 0.019, 0.52, 12)), mats.walnut);
  handleGrip.rotation.x = Math.PI * 0.5;
  handleGrip.position.set(TROLLEY_RX + 0.18, TROLLEY_TOP_Y + 0.17, 0);
  trolleyGroup.add(handleGrip);

  // 1c. 两枚精雕维多利亚辐条大铜轮（左侧）+ 两枚万向前导小铜轮（右侧）
  const wheelRimGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.015, 8, 24));
  const wheelHubGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.036, 12));
  wheelHubGeo.rotateX(Math.PI * 0.5);
  const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.35, 6));
  const casterGeo = tracker.geo(new THREE.TorusGeometry(0.065, 0.014, 8, 16));

  [-TROLLEY_RZ + 0.02, TROLLEY_RZ - 0.02].forEach((wz) => {
    const wg = new THREE.Group();
    wg.position.set(-TROLLEY_RX * 0.62, 0.195, wz);
    wg.add(new THREE.Mesh(wheelRimGeo, mats.gold));
    wg.add(new THREE.Mesh(wheelHubGeo, mats.brass));
    for (let s = 0; s < 4; s++) {
      const sp = new THREE.Mesh(spokeGeo, mats.gold);
      sp.rotation.z = (s / 4) * Math.PI;
      wg.add(sp);
    }
    trolleyGroup.add(wg);

    const caster = new THREE.Mesh(casterGeo, mats.brass);
    caster.position.set(TROLLEY_RX * 0.60, 0.095, wz * 0.78);
    const cFork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.14, 8)), mats.gold);
    cFork.position.set(TROLLEY_RX * 0.60, 0.165, wz * 0.78);
    trolleyGroup.add(caster, cFork);
  });

  // 1d. 推车顶层：H.createTeaServiceSet（三姐妹雪瓷皇家蓝银边茶具组与三层点心塔，带袅袅热气）+ 蜂蜜杏仁玛德琳碟
  const trolleyTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.72,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf8fbff,
    goldColor: 0xe6c776,
    accentBlue: 0x1658eb,
  });
  trolleyTeaSet.position.set(-0.08, TROLLEY_TOP_Y + 0.008, 0.0);
  trolleyGroup.add(trolleyTeaSet);

  // 蜂蜜杏仁茶点专属鎏金贝壳碟（互动亮点物）
  const pastryDish = new THREE.Group();
  pastryDish.position.set(0.38, TROLLEY_TOP_Y + 0.008, 0.06);
  const dishBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.095, 0.022, 18)), mats.silver);
  dishBase.position.y = 0.011;
  const dishRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.007, 6, 20)), mats.gold);
  dishRim.rotation.x = Math.PI * 0.5;
  dishRim.position.y = 0.022;
  pastryDish.add(dishBase, dishRim);

  const madeleineGeo = tracker.geo(new THREE.SphereGeometry(0.032, 10, 8));
  const icingGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 6));
  const pastryCoords = [
    [-0.045, 0.034, -0.025],
    [0.045, 0.034, -0.020],
    [0.0, 0.034, 0.048],
    [0.0, 0.064, 0.005],
  ];
  for (let i = 0; i < pastryCoords.length; i++) {
    const [px, py, pz] = pastryCoords[i];
    const mad = new THREE.Mesh(madeleineGeo, mats.honeyPastry);
    mad.scale.set(1.2, 0.72, 0.9);
    mad.position.set(px, py, pz);
    mad.rotation.y = i * 1.1;
    const glaze = new THREE.Mesh(icingGeo, mats.almondGlaze);
    glaze.scale.set(1.0, 0.45, 1.0);
    glaze.position.set(px, py + 0.020, pz);
    pastryDish.add(mad, glaze);
  }
  trolleyGroup.add(pastryDish);

  // 中层与底层陈设：叠放骨瓷甜点碟、水晶蜂蜜糖罐与折角奶油餐巾
  const stackPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.085, 0.016, 16));
  for (let p = 0; p < 4; p++) {
    const pl = new THREE.Mesh(stackPlateGeo, mats.snowMarble);
    pl.position.set(-0.26, TROLLEY_MID_Y + 0.014 + p * 0.017, 0.02);
    trolleyGroup.add(pl);
  }
  const honeyJarProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.072, 0.045),
    new THREE.Vector2(0.068, 0.115),
    new THREE.Vector2(0.046, 0.145),
    new THREE.Vector2(0.052, 0.162),
  ];
  const honeyJar = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(honeyJarProfile, 16)), mats.crystalGlass);
  honeyJar.position.set(0.24, TROLLEY_MID_Y + 0.008, -0.04);
  const honeyCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.054, 0.058, 0.095, 12)), mats.honeyPastry);
  honeyCore.position.set(0.24, TROLLEY_MID_Y + 0.062, -0.04);
  const jarKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.02, 8, 8)), mats.gold);
  jarKnob.position.set(0.24, TROLLEY_MID_Y + 0.182, -0.04);
  const napkinFold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.036, 0.18)), mats.linen);
  napkinFold.position.set(-0.18, TROLLEY_LOW_Y + 0.024, 0.02);
  napkinFold.rotation.y = 0.22;
  const spareTeapot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 14, 12)), mats.porcelain);
  spareTeapot.scale.set(1.1, 0.82, 1.1);
  spareTeapot.position.set(0.24, TROLLEY_LOW_Y + 0.088, 0.0);
  trolleyGroup.add(honeyJar, honeyCore, jarKnob, napkinFold, spareTeapot);

  // 品尝茶点互动时的暖金蜜香光晕精灵
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const trolleyGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffdf8c,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const trolleyGlow = new THREE.Sprite(trolleyGlowMat);
  trolleyGlow.position.set(0.18, TROLLEY_TOP_Y + 0.36, 0.04);
  trolleyGlow.scale.set(1.35, 1.15, 1);
  trolleyGroup.add(trolleyGlow);

  updaters.push((dt, elapsed) => {
    trolleyTeaSet.update(elapsed);
  });

  // =========================================================================
  // 2. R5 招牌定制英雄器物 ②：胡桃木雕花午后手记边几 + 冰蓝绣球青花花瓶 + 沙龙手记
  //    位于 (-4.45, 0, 2.38)，优雅呼应左侧壁炉区且完全避让通道与壁炉交互
  // =========================================================================
  const chronicleConsole = createCarvedSalonConsole({
    width: 1.76,
    depth: 0.74,
    height: 0.82,
    shadowY: CARPET_TOP_Y + 0.001,
  });
  chronicleConsole.group.position.set(-4.45, 0, 2.38);
  chronicleConsole.group.rotation.y = 0.16;
  group.add(chronicleConsole.group);

  // 边几右侧：时尚画报、乐谱与摊开的《三姐妹午后茶会记录》（H.createDetailedBookstack）
  const chronicleBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 14,
    withShadow: true,
  });
  chronicleBooks.position.set(0.06, chronicleConsole.surfaceY, 0.02);
  chronicleConsole.group.add(chronicleBooks);

  // 边几左侧：青花雪瓷高脚花瓶插冰蓝绣球与白玫瑰
  const consoleVase = createHydrangeaRoseVase({ scale: 0.96, seed: 29 });
  consoleVase.position.set(-0.56, chronicleConsole.surfaceY, -0.02);
  chronicleConsole.group.add(consoleVase);

  // 边几一角的沙龙烫金请柬卡片与火漆印章
  const cardMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.006, 0.125)), mats.salonCard);
  cardMesh.position.set(0.64, chronicleConsole.surfaceY + 0.005, 0.10);
  cardMesh.rotation.y = -0.35;
  const waxSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.024, 0.008, 12)), mats.waxSeal);
  waxSeal.position.set(0.64, chronicleConsole.surfaceY + 0.011, 0.10);
  const stampHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.022, 0.095, 10)), mats.gold);
  stampHandle.position.set(0.58, chronicleConsole.surfaceY + 0.048, -0.10);
  chronicleConsole.group.add(cardMesh, waxSeal, stampHandle);

  // 翻阅手记互动时的冰蓝暖金柔光晕
  const chronicleGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const chronicleGlow = new THREE.Sprite(chronicleGlowMat);
  chronicleGlow.position.set(0.22, chronicleConsole.surfaceY + 0.34, 0.04);
  chronicleGlow.scale.set(1.38, 1.12, 1);
  chronicleConsole.group.add(chronicleGlow);

  updaters.push((dt, elapsed) => {
    chronicleBooks.update(elapsed);
  });

  // =========================================================================
  // 3. R5 招牌定制英雄器物 ③：琉璃雪瓷花架柱台（7.05, 0, 2.38）+ 东西翼精雕胡桃木边几
  // =========================================================================
  const floralPedestal = new THREE.Group();
  floralPedestal.name = 'parlor_crystal_floral_pedestal';
  floralPedestal.position.set(7.05, 0, 2.38);
  group.add(floralPedestal);

  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.30, 0.09),
    new THREE.Vector2(0.22, 0.18),
    new THREE.Vector2(0.145, 0.30),
    new THREE.Vector2(0.132, 0.88),
    new THREE.Vector2(0.19, 0.96),
    new THREE.Vector2(0.29, 1.04),
    new THREE.Vector2(0.27, 1.08),
    new THREE.Vector2(0.002, 1.08),
  ];
  const pedColumn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 18)), mats.snowMarble);
  pedColumn.castShadow = true;
  pedColumn.receiveShadow = true;
  const pedGoldBase = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.23, 0.018, 8, 22)), mats.gold);
  pedGoldBase.rotation.x = Math.PI * 0.5;
  pedGoldBase.position.y = 0.18;
  const pedGoldTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.018, 8, 24)), mats.gold);
  pedGoldTop.rotation.x = Math.PI * 0.5;
  pedGoldTop.position.y = 1.05;

  // 琉璃花钵与丰盈冰蓝绣球白玫瑰盆景
  const bowlProfile = [
    new THREE.Vector2(0.002, 1.08),
    new THREE.Vector2(0.14, 1.09),
    new THREE.Vector2(0.28, 1.24),
    new THREE.Vector2(0.33, 1.38),
    new THREE.Vector2(0.30, 1.40),
    new THREE.Vector2(0.24, 1.25),
    new THREE.Vector2(0.002, 1.15),
  ];
  const crystalBowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bowlProfile, 22)), mats.crystalGlass);
  const bowlRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.315, 0.012, 8, 24)), mats.gold);
  bowlRim.rotation.x = Math.PI * 0.5;
  bowlRim.position.y = 1.39;

  const pedestalFoliage = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: 0.78,
    height: 0.58,
    depth: 0.78,
    layers: 7,
    color: 0xeaf5ff,
    swayAmp: 0.020,
    withShadow: false,
    seed: 51,
  });
  pedestalFoliage.position.set(0, 1.28, 0);

  const pedWisteriaAccent = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'wisteria',
    width: 0.64,
    height: 0.48,
    depth: 0.64,
    layers: 5,
    color: 0xf4f8ff,
    swayAmp: 0.018,
    withShadow: false,
    seed: 67,
  });
  pedWisteriaAccent.position.set(0, 1.34, 0);

  floralPedestal.add(
    pedColumn,
    pedGoldBase,
    pedGoldTop,
    crystalBowl,
    bowlRim,
    pedestalFoliage,
    pedWisteriaAccent,
    H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.44, y: 0.009 })
  );
  updaters.push((dt, elapsed) => {
    pedestalFoliage.sway(elapsed, 0.42);
    pedWisteriaAccent.sway(elapsed + 1.1, 0.36);
  });

  // 东西翼雕花胡桃木边几（-10.2, 2.55 与 +10.6, 2.55，严密避开所有门与交互点）
  const westWingConsole = createCarvedSalonConsole({ width: 1.46, depth: 0.66, height: 0.82, shadowY: 0.009 });
  westWingConsole.group.position.set(-10.2, 0, 2.55);
  const westWingVase = createHydrangeaRoseVase({ scale: 0.92, seed: 41 });
  westWingVase.position.set(-0.34, westWingConsole.surfaceY, 0.0);
  const westWingBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 1,
    scale: 0.62,
    seed: 22,
    withShadow: true,
  });
  westWingBooks.position.set(0.28, westWingConsole.surfaceY, 0.04);
  westWingConsole.group.add(westWingVase, westWingBooks);
  group.add(westWingConsole.group);

  const eastWingConsole = createCarvedSalonConsole({ width: 1.46, depth: 0.66, height: 0.82, shadowY: 0.009 });
  eastWingConsole.group.position.set(10.6, 0, 2.55);
  const eastWingVase = createHydrangeaRoseVase({ scale: 0.92, seed: 53 });
  eastWingVase.position.set(0.36, eastWingConsole.surfaceY, 0.0);
  const eastWingBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.62,
    seed: 33,
    withShadow: true,
  });
  eastWingBooks.position.set(-0.24, eastWingConsole.surfaceY, 0.02);
  eastWingConsole.group.add(eastWingVase, eastWingBooks);
  group.add(eastWingConsole.group);
  updaters.push((dt, elapsed) => {
    eastWingBooks.update(elapsed);
  });

  // =========================================================================
  // 4. R5 4 幅巴洛克描金框领地田园与海岸晴帆油画（H.createOrnateFramePainting，含暖光画灯，0 PointLight）
  // =========================================================================
  const paintingSpecs = [
    // 后墙中央落地窗与书架之间黄金空墙段（hero 视角清晰可见）
    { x: 4.35, y: 4.42, z: -5.06, rotY: 0, w: 1.32, h: 1.62, subject: 'estate', seed: 4 },
    // 西侧墙空墙段（育婴室门北侧）
    { x: -15.22, y: 4.18, z: -3.15, rotY: Math.PI * 0.5, w: 1.44, h: 1.18, subject: 'seascape', seed: 8 },
    // 东侧墙空墙段（宴会双开门两侧）
    { x: 15.22, y: 4.18, z: -2.42, rotY: -Math.PI * 0.5, w: 1.46, h: 1.18, subject: 'alpine', seed: 11 },
    { x: 15.22, y: 4.18, z: 2.38, rotY: -Math.PI * 0.5, w: 1.34, h: 1.14, subject: 'stilllife', seed: 6 },
  ];
  const paintings = [];
  for (let i = 0; i < paintingSpecs.length; i++) {
    const ps = paintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: ps.w,
      height: ps.h,
      frameWidth: 0.11,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xe6c46e,
      withLightBar: true,
      withPointLight: false,
    });
    p.position.set(ps.x, ps.y, ps.z);
    if (ps.rotY) p.rotation.y = ps.rotY;
    group.add(p);
    paintings.push(p);
  }

  // =========================================================================
  // 5. R5 优雅室内落地烛台灯柱（H.createCarvedLanternPost）
  //    严格预算控制：仅左侧主展位 1 盏在非软渲染模式启用 PointLight（总新增 <= 1，isSoftware 时为 0）
  // =========================================================================
  const lanternSpecs = [
    { x: -3.22, z: 2.52, height: 2.32, withLight: !isSoftware },
    { x: 5.55, z: 2.58, height: 2.32, withLight: false },
    { x: 9.25, z: 2.56, height: 2.26, withLight: false },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: 'standing',
      color: 0xffe09a,
      ironColor: 0x3b312a,
      goldTrim: true,
      withLight: ls.withLight,
      withShadow: true,
      scale: 0.90,
    });
    post.position.set(ls.x, 0, ls.z);
    group.add(post);
    lanternPosts.push(post);
  }

  // =========================================================================
  // 6. R6 次级微细节：室内雪瓷绣球白玫瑰盆景花钵 + 散落精致花瓣与请柬卡片 + 茶桌微尘光粒
  // =========================================================================
  const floorPlanterProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.06),
    new THREE.Vector2(0.32, 0.34),
    new THREE.Vector2(0.35, 0.56),
    new THREE.Vector2(0.31, 0.58),
    new THREE.Vector2(0.26, 0.42),
  ];
  const floorPlanterGeo = tracker.geo(new THREE.LatheGeometry(floorPlanterProfile, 18));
  const floorPlanterSpecs = [
    { x: -7.75, z: -4.38, style: 'frostBloom', seed: 73, scale: 0.95 },
    { x: 4.35, z: -4.42, style: 'wisteria', seed: 89, scale: 0.95 },
  ];
  for (let i = 0; i < floorPlanterSpecs.length; i++) {
    const fp = floorPlanterSpecs[i];
    const pg = new THREE.Group();
    pg.position.set(fp.x, 0, fp.z);
    const pot = new THREE.Mesh(floorPlanterGeo, mats.porcelain);
    pot.castShadow = true;
    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.33, 0.016, 8, 22)), mats.gold);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.y = 0.57;
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: fp.style,
      width: 0.88,
      height: 0.78,
      depth: 0.88,
      layers: 7,
      color: fp.style === 'frostBloom' ? 0xedf6ff : 0xf2f7ff,
      swayAmp: 0.022,
      withShadow: false,
      seed: fp.seed,
    });
    bush.position.set(0, 0.48, 0);
    pg.add(pot, potRim, bush, H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.42, y: 0.009 }));
    pg.scale.setScalar(fp.scale);
    group.add(pg);
    updaters.push((dt, elapsed, env) => {
      bush.update(elapsed + i * 0.8, env);
    });
  }

  // 6b. 可逆升级 parlor.js 中的低模占位件（壁炉硬圆锥火焰 / 东西角尖锥盆栽 / 壁炉台原始红球花束）
  //     所有被隐藏网格均登记至 restorers，在 dispose() 100% 原样复原，绝不触碰交互点与出口！
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    let replacedHearthCones = 0;
    let replacedCornerLeavesW = 0;
    let replacedCornerLeavesE = 0;
    let replacedMantelSpheres = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      // (i) 壁炉内部 3 枚低模硬圆锥火焰（位于 x≈-5.4, y≈0.52, z≈-4.60）
      if (
        gType === 'ConeGeometry' &&
        Math.abs(tmpW.x - (-5.4)) < 0.75 &&
        tmpW.y > 0.15 && tmpW.y < 1.15 &&
        Math.abs(tmpW.z - (-4.60)) < 0.55
      ) {
        hideTemporarily(obj);
        replacedHearthCones++;
        return;
      }

      // (ii) 东西角落雪瓷花盆里的尖刺圆锥叶片（位于 (-13.8,-4.1) 与 (13.9,-4.1)）
      if (
        gType === 'ConeGeometry' &&
        Math.abs((params.height || 0) - 0.95) < 0.12 &&
        Math.abs(tmpW.z - (-4.1)) < 0.55
      ) {
        if (Math.abs(tmpW.x - (-13.8)) < 0.55) {
          hideTemporarily(obj);
          replacedCornerLeavesW++;
          return;
        }
        if (Math.abs(tmpW.x - 13.9) < 0.55) {
          hideTemporarily(obj);
          replacedCornerLeavesE++;
          return;
        }
      }

      // (iii) 壁炉台面双瓷瓶上的低模亮红球花苞（x≈-6.0/-4.8, y≈3.05, z≈-4.62）
      if (
        gType === 'SphereGeometry' &&
        Math.abs((params.radius || 0) - 0.06) < 0.015 &&
        tmpW.y > 2.90 && tmpW.y < 3.25 &&
        Math.abs(tmpW.z - (-4.62)) < 0.25 &&
        tmpW.x > -6.3 && tmpW.x < -4.5
      ) {
        hideTemporarily(obj);
        replacedMantelSpheres++;
      }
    });

    // 高精替代 ①：柔和多层体积感壁炉薪火核心 + 暖金余烬光晕（彻底告别硬圆锥火苗）
    if (replacedHearthCones > 0) {
      const softFireMat = tracker.mat(new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: 1.0 },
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
            vec2 p = vUv - vec2(0.5, 0.08);
            float sway = sin(vUv.y * 7.5 - uTime * 7.2) * 0.08 * vUv.y + cos(vUv.y * 12.0 - uTime * 11.4) * 0.04 * vUv.y;
            float dx = abs(p.x + sway) / max(0.08, (1.0 - vUv.y * 0.82) * 0.42);
            float body = smoothstep(1.0, 0.08, dx) * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
            float flick = 0.84 + 0.16 * sin(uTime * 13.5 + vUv.y * 9.0) * cos(uTime * 8.3 - vUv.x * 6.0);
            vec3 outerCol = vec3(1.0, 0.38, 0.08);
            vec3 midCol = vec3(1.0, 0.72, 0.22);
            vec3 coreCol = vec3(1.0, 0.96, 0.78);
            vec3 col = mix(outerCol, midCol, smoothstep(0.15, 0.65, body));
            col = mix(col, coreCol, smoothstep(0.62, 0.96, body) * (1.0 - vUv.y * 0.55));
            float alpha = clamp(body * flick * uIntensity * 0.86, 0.0, 0.95);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }));
      const fireGroup = new THREE.Group();
      fireGroup.position.set(-5.4, 0.22, -4.60);
      const fireCardGeo = tracker.geo(new THREE.PlaneGeometry(0.92, 0.96));
      fireCardGeo.translate(0, 0.48, 0);
      [-0.24, 0.0, 0.24].forEach((ox, idx) => {
        const fc = new THREE.Mesh(fireCardGeo, softFireMat);
        fc.position.set(ox, 0, idx === 1 ? 0.04 : -0.02);
        fc.rotation.y = (idx - 1) * 0.52;
        fc.scale.set(idx === 1 ? 1.05 : 0.78, idx === 1 ? 1.08 : 0.84, 1);
        fireGroup.add(fc);
      });
      const emberBedMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffa64d,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const emberBed = new THREE.Sprite(emberBedMat);
      emberBed.position.set(0, 0.34, 0.08);
      emberBed.scale.set(1.55, 1.05, 1);
      fireGroup.add(emberBed);
      group.add(fireGroup);

      updaters.push((dt, elapsed, env) => {
        const nightBoost = 1.0 + ((env && env.duskFactor) || 0) * 0.16 + ((env && env.nightFactor) || 0) * 0.28;
        softFireMat.uniforms.uTime.value = elapsed;
        softFireMat.uniforms.uIntensity.value = nightBoost;
        emberBedMat.opacity = (0.52 + 0.10 * Math.sin(elapsed * 9.4)) * Math.min(1.3, nightBoost);
      });
    }

    // 高精替代 ②：东西两角雪瓷大盆的高雅霜花+常春藤盆景（无尖刺圆锥）
    const cornerReplacements = [];
    if (replacedCornerLeavesW > 0) cornerReplacements.push({ x: -13.8, z: -4.1, seed: 613 });
    if (replacedCornerLeavesE > 0) cornerReplacements.push({ x: 13.9, z: -4.1, seed: 641 });
    for (let i = 0; i < cornerReplacements.length; i++) {
      const cr = cornerReplacements[i];
      const baseIvy = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: 'ivy',
        width: 1.08,
        height: 1.04,
        depth: 1.08,
        layers: 7,
        color: 0xecf8ee,
        swayAmp: 0.022,
        withShadow: false,
        seed: cr.seed,
      });
      baseIvy.position.set(cr.x, 0.48, cr.z);
      const topFrost = H.createLayeredFoliageCluster(tracker, {
        variant: 'flowerbed',
        style: 'frostBloom',
        width: 0.88,
        height: 0.72,
        depth: 0.88,
        layers: 6,
        color: 0xf4faff,
        swayAmp: 0.020,
        withShadow: false,
        seed: cr.seed + 17,
      });
      topFrost.position.set(cr.x, 0.72, cr.z);
      group.add(baseIvy, topFrost);
      updaters.push((dt, elapsed, env) => {
        baseIvy.update(elapsed + i * 0.7, env);
        topFrost.update(elapsed + i * 0.7 + 0.5, env);
      });
    }

    // 高精替代 ③：壁炉台面双雪瓷花瓶的精巧雪白冰蓝霜花插花
    if (replacedMantelSpheres > 0) {
      [-6.0, -4.8].forEach((vx, vi) => {
        const mantelBouquet = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: 'frostBloom',
          width: 0.36,
          height: 0.30,
          depth: 0.36,
          layers: 5,
          color: 0xf6fbff,
          swayAmp: 0.014,
          withShadow: false,
          seed: 701 + vi * 29,
        });
        mantelBouquet.position.set(vx, 2.98, -4.62);
        group.add(mantelBouquet);
        updaters.push((dt, elapsed) => {
          mantelBouquet.sway(elapsed + vi * 0.9, 0.28);
        });
      });
    }
  }

  // 散落精致雪白/香槟花瓣与少量沙龙请柬纸片（H.createGroundScatterCluster，严格控制密度与高度）
  const scatterSpecs = [
    { type: 'petals', x: -1.35, z: -3.62, w: 1.9, d: 0.85, count: 10, scale: 0.78, color: 0xfffdf6, y: 0.014, seed: 103 },
    { type: 'petals', x: 1.45, z: -3.62, w: 1.9, d: 0.85, count: 10, scale: 0.78, color: 0xf2f8ff, y: 0.014, seed: 127 },
    { type: 'petals', x: -2.22, z: 2.12, w: 1.5, d: 0.75, count: 8, scale: 0.72, color: 0xfff8e7, y: CARPET_TOP_Y + 0.004, seed: 149 },
    { type: 'letters', x: -4.15, z: 1.92, w: 0.95, d: 0.55, count: 3, scale: 0.66, color: 0x1658eb, y: CARPET_TOP_Y + 0.005, seed: 173 },
  ];
  const scatterClusters = [];
  for (let i = 0; i < scatterSpecs.length; i++) {
    const ss = scatterSpecs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: ss.type,
      count: ss.count,
      width: ss.w,
      depth: ss.d,
      scale: ss.scale,
      color: ss.color,
      y: ss.y,
      seed: ss.seed,
    });
    sc.position.set(ss.x, 0, ss.z);
    group.add(sc);
    scatterClusters.push(sc);
  }

  // R7 近景下午茶推车与花架上方柔亮阳光微尘（增强 props 镜头近距呼吸感）
  const localMoteSpecs = [
    { x: -2.12, y: 1.75, z: 2.15, w: 2.4, h: 2.4, d: 1.8, count: isSoftware ? 22 : 34, seed: 811 },
    { x: 2.45, y: 1.85, z: -0.25, w: 2.8, h: 2.5, d: 2.2, count: isSoftware ? 22 : 34, seed: 853 },
  ];
  const localMotes = [];
  for (let i = 0; i < localMoteSpecs.length; i++) {
    const lm = localMoteSpecs[i];
    const m = H.createSunbeamDustMotes(tracker, {
      count: lm.count,
      width: lm.w,
      height: lm.h,
      depth: lm.d,
      colors: [0xfff5cc, 0xffe49c, 0xe0f2fe, 0xbae6fd],
      size: 18,
      opacity: 0.62,
      speed: 0.24,
      seed: lm.seed,
    });
    m.position.set(lm.x, lm.y, lm.z);
    group.add(m);
    localMotes.push(m);
  }

  // =========================================================================
  // 7. R8 新增 2 处原著克制西幻风 [E] 微交互（与既有 5 出口 / 5 交互 / 爱丽丝零重叠）
  // =========================================================================
  const state = {
    trolleyIdx: 0,
    trolleyPulse: 0,
    chronicleIdx: 0,
    chroniclePulse: 0,
  };

  const interactDefs = [
    {
      id: 'honey_tea_trolley',
      label: '品尝三层架上的蜂蜜杏仁茶点',
      prompt: '按 [E] 品尝推车上的蜂蜜杏仁茶点',
      x: -2.02,
      z: 1.32,
      radius: 1.55,
      markerColor: 0xf2cb72,
      onInteract(api) {
        const msg = TROLLEY_PASTRY_NOTES[state.trolleyIdx % TROLLEY_PASTRY_NOTES.length];
        state.trolleyIdx++;
        state.trolleyPulse = 1.0;
        api.playSfx('chime');
        scheduleLater(() => api.playSfx('water'), 220);
        api.triggerAtmospherePulse({ color: 0xffe094, intensity: 4.2, x: -2.12, y: 1.45, z: 2.30 });
        api.notify(msg, 4800);
      },
    },
    {
      id: 'sisters_tea_chronicle',
      label: '翻阅三姐妹午后茶会手记',
      prompt: '按 [E] 翻阅三姐妹午后茶会手记',
      x: -4.45,
      z: 1.35,
      radius: 1.55,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = TEA_CHRONICLE_NOTES[state.chronicleIdx % TEA_CHRONICLE_NOTES.length];
        state.chronicleIdx++;
        state.chroniclePulse = 1.0;
        api.playSfx('paper');
        scheduleLater(() => api.playSfx('chime'), 180);
        api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.0, x: -4.45, y: 1.40, z: 2.38 });
        api.notify(msg, 4800);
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
    mk.group.position.set(d.x, 0.036, d.z);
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
  // 8. R7 实时帧更新（零每帧 GC 分配）
  // =========================================================================
  const salonLightEnv = {
    sunFactor: 0.8,
    duskFactor: 0.25,
    nightFactor: 0.0,
    fogDensity: 0.0,
    windStrength: 0.16,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || salonLightEnv;

    salonLightEnv.sunFactor = e.sunFactor || 0;
    salonLightEnv.duskFactor = Math.max(e.duskFactor || 0, 0.28);
    salonLightEnv.nightFactor = e.nightFactor || 0;
    salonLightEnv.fogDensity = e.fogDensity || 0;
    salonLightEnv.windStrength = e.windStrength !== undefined ? e.windStrength : 0.16;

    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.55, salonLightEnv);
    }

    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.8, salonLightEnv);
    }

    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, e);
    }

    for (let i = 0; i < localMotes.length; i++) {
      localMotes[i].update(safeDt, elapsed, e);
    }

    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }

    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed + i * 0.9);
    }

    // 推车品茗互动柔光脉冲衰减
    if (state.trolleyPulse > 0.001) {
      state.trolleyPulse = Math.max(0, state.trolleyPulse - safeDt * 0.72);
      const pulse = Math.sin(state.trolleyPulse * Math.PI);
      trolleyGlowMat.opacity = pulse * 0.46;
      const sc = 1.2 + (1.0 - state.trolleyPulse) * 0.42;
      trolleyGlow.scale.set(sc, sc * 0.86, 1);
    } else if (trolleyGlowMat.opacity > 0) {
      trolleyGlowMat.opacity = 0;
    }

    // 三姐妹茶会手记翻阅柔光脉冲衰减
    if (state.chroniclePulse > 0.001) {
      state.chroniclePulse = Math.max(0, state.chroniclePulse - safeDt * 0.70);
      const pulse = Math.sin(state.chroniclePulse * Math.PI);
      chronicleGlowMat.opacity = pulse * 0.42;
      const sc = 1.22 + (1.0 - state.chroniclePulse) * 0.40;
      chronicleGlow.scale.set(sc, sc * 0.84, 1);
    } else if (chronicleGlowMat.opacity > 0) {
      chronicleGlowMat.opacity = 0;
    }
  }

  function dispose() {
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers.clear();
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    updaters.length = 0;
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
