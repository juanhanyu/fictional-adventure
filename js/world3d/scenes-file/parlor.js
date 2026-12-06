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

  // 多层卷瓣立体雕塑玫瑰与自然微弯叶片工具（3D 曲面杯弧柔化，彻底消灭僵硬纸片与球体假花！）
  const leafBladeShape = new THREE.Shape();
  leafBladeShape.moveTo(0, 0);
  leafBladeShape.quadraticCurveTo(0.048, 0.044, 0.033, 0.112);
  leafBladeShape.quadraticCurveTo(0.010, 0.154, 0, 0.180);
  leafBladeShape.quadraticCurveTo(-0.010, 0.154, -0.033, 0.112);
  leafBladeShape.quadraticCurveTo(-0.048, 0.044, 0, 0);
  const sculptedLeafGeo = tracker.geo((() => {
    const g = new THREE.ShapeGeometry(leafBladeShape, 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i), ly = p.getY(i);
      const t = Math.max(0, Math.min(1, ly / 0.180));
      const archZ = Math.sin(t * Math.PI) * 0.022 - t * t * 0.028 + Math.abs(lx) * 0.24;
      p.setZ(i, archZ);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })());

  const rosePetalShape = new THREE.Shape();
  rosePetalShape.moveTo(0, 0);
  rosePetalShape.bezierCurveTo(0.044, 0.016, 0.050, 0.064, 0.022, 0.086);
  rosePetalShape.quadraticCurveTo(0, 0.094, -0.022, 0.086);
  rosePetalShape.bezierCurveTo(-0.050, 0.064, -0.044, 0.016, 0, 0);
  const sculptedPetalGeo = tracker.geo((() => {
    const g = new THREE.ShapeGeometry(rosePetalShape, 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i);
      const t = Math.max(0, Math.min(1, py / 0.094));
      const cupZ = -(px * px) * 5.2 + Math.sin(t * Math.PI) * 0.016 - t * t * 0.012;
      p.setZ(i, cupZ);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })());

  function buildSculptedRoseHead(petalMat, scale = 1.0) {
    const rg = new THREE.Group();
    const rings = [
      { cnt: 3, sc: 0.36, r: 0.004, y: 0.010, tilt: 0.24, off: 0.18 },
      { cnt: 5, sc: 0.58, r: 0.009, y: 0.005, tilt: 0.56, off: 0.62 },
      { cnt: 7, sc: 0.86, r: 0.017, y: 0.000, tilt: 0.98, off: 0.28 },
    ];
    for (let ri = 0; ri < rings.length; ri++) {
      const ring = rings[ri];
      for (let p = 0; p < ring.cnt; p++) {
        const pa = (p / ring.cnt) * Math.PI * 2 + ring.off;
        const pet = new THREE.Mesh(sculptedPetalGeo, petalMat);
        pet.scale.setScalar(ring.sc * scale);
        pet.position.set(Math.cos(pa) * ring.r * scale, ring.y * scale, Math.sin(pa) * ring.r * scale);
        pet.rotation.order = 'YXZ';
        pet.rotation.y = -pa + Math.PI * 0.5;
        pet.rotation.x = ring.tilt;
        rg.add(pet);
      }
    }
    return rg;
  }

  // 纯净雪瓷大理石纹理源（专供全室壁柱、壁炉线脚、炉台、门窗雕花线脚）
  const rawCarvedMarble = worldTex?.carvedMarble?.();
  const carvedMarbleTex = rawCarvedMarble?.isTexture ? rawCarvedMarble : (rawCarvedMarble?.map || null);
  const carvedMarbleNorm = rawCarvedMarble?.userData?.normalMap || rawCarvedMarble?.normalMap || texLib?.marble?.normalMap || worldTex?.normals?.marble || worldTex?.normals?.plaster || null;
  const carvedMarbleRough = rawCarvedMarble?.userData?.roughnessMap || rawCarvedMarble?.roughnessMap || texLib?.marble?.roughnessMap || worldTex?.roughness?.marble || worldTex?.roughness?.plaster || null;

  // 统一材质调色盘：暖阳奶油金 · 雪瓷大理石 · 绯红酒红 · 雾蓝天鹅绒 · 鎏金黄铜（全面挂载安全 PBR 法线与粗糙度）
  const M = {
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: carvedMarbleTex ? 0xf6f9fe : 0xeef2f8,
      map: carvedMarbleTex,
      normalMap: carvedMarbleNorm,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: carvedMarbleRough,
      roughness: 0.48,
      metalness: 0.06,
    })),
    porcelainTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: carvedMarbleTex ? 0xfcfaf5 : 0xf8f4ec,
      map: carvedMarbleTex,
      normalMap: carvedMarbleNorm,
      normalScale: new THREE.Vector2(0.26, 0.26),
      roughnessMap: carvedMarbleRough,
      roughness: 0.44,
      metalness: 0.07,
    })),
    creamWood: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.72, metalness: 0.04 })), null, 'walnut', { rx: 2, ry: 2, normalScale: 0.38 }),
    walnut: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3a25, roughness: 0.70, metalness: 0.06 })), null, 'walnut', { rx: 2, ry: 2, normalScale: 0.52 }),
    mahogany: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b241b, roughness: 0.64, metalness: 0.08 })), null, 'walnut', { rx: 2, ry: 2, normalScale: 0.48 }),
    gold: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe8c776, roughness: 0.30, metalness: 0.88 })), null, 'iron', { normalScale: 0.24 }),
    sculptGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4da90,
      emissive: 0x3b2a0c,
      emissiveIntensity: 0.14,
      roughness: 0.38,
      metalness: 0.54,
    })),
    brass: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4a94f, roughness: 0.34, metalness: 0.84 })), null, 'iron', { normalScale: 0.26 }),
    silver: applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe5ecf5, roughness: 0.22, metalness: 0.92 })), null, 'iron', { normalScale: 0.18 }),
    velvetRed: null,
    velvetBlue: null,
    velvetCream: null,
    iceRibbon: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.14,
      roughness: 0.36,
      metalness: 0.24,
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

  // 纯净无缝织绒/亚麻微颗粒法线（零纹章边框、零鬼铁轨反光，专供天鹅绒、绒毯与亚麻桌布）
  function makeFineWeaveNormalTex(rx = 12, ry = 12, amp = 7) {
    const { tex } = makeCanvasTex(128, 128, (c, w, h) => {
      c.fillStyle = 'rgb(128,128,255)';
      c.fillRect(0, 0, w, h);
      let seed = 4219;
      const rnd = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const gx = Math.round(128 + (rnd() - 0.5) * 2 * amp + (((x + y) & 2) ? 2 : -2));
          const gy = Math.round(128 + (rnd() - 0.5) * 2 * amp + ((y & 2) ? 2 : -2));
          c.fillStyle = `rgb(${gx},${gy},252)`;
          c.fillRect(x, y, 2, 2);
        }
      }
    }, { repeat: true, srgb: false });
    if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
    tex.repeat.set(rx, ry);
    tex.needsUpdate = true;
    return tex;
  }
  const velvetMicroNorm = makeFineWeaveNormalTex(10, 10, 6);
  const woolPileNorm = makeFineWeaveNormalTex(22, 10, 8);
  const linenMicroNorm = makeFineWeaveNormalTex(14, 14, 5);

  M.velvetRed = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x8b1e32,
    normalMap: velvetMicroNorm,
    normalScale: new THREE.Vector2(0.14, 0.14),
    roughness: 0.78,
    metalness: 0.03,
    sheen: 0.74,
    sheenRoughness: 0.48,
    sheenColor: new THREE.Color(0xd95f76),
    side: THREE.DoubleSide,
  }));
  M.velvetBlue = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x4e73a8,
    normalMap: velvetMicroNorm,
    normalScale: new THREE.Vector2(0.14, 0.14),
    roughness: 0.76,
    metalness: 0.03,
    sheen: 0.72,
    sheenRoughness: 0.46,
    sheenColor: new THREE.Color(0x9bc4f8),
    side: THREE.DoubleSide,
  }));
  M.velvetCream = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4ead7,
    normalMap: velvetMicroNorm,
    normalScale: new THREE.Vector2(0.12, 0.12),
    roughness: 0.78,
    metalness: 0.02,
    sheen: 0.58,
    sheenRoughness: 0.54,
    sheenColor: new THREE.Color(0xfffaf0),
    side: THREE.DoubleSide,
  }));

  // 光滑暖金洛可可贝壳冠饰与车花宝珠（彻底替代全场景所有硬边黑反光八面体！）
  const rococoCabGeo = tracker.geo(new THREE.SphereGeometry(0.062, 16, 12));
  const rococoLobeGeo = tracker.geo(new THREE.SphereGeometry(0.036, 12, 10));
  const rococoScrollGeo = tracker.geo(new THREE.TorusGeometry(0.052, 0.014, 10, 18, Math.PI * 1.25));
  const rococoFinialGeo = makeLatheGeo([
    [0.004, 0.0], [0.042, 0.012], [0.024, 0.036], [0.046, 0.072],
    [0.034, 0.108], [0.016, 0.134], [0.004, 0.152],
  ], 18);
  function buildRococoCrest(scale = 1.0, mat = M.sculptGold) {
    const cg = new THREE.Group();
    const centerCab = new THREE.Mesh(rococoCabGeo, mat);
    centerCab.scale.set(1.18, 0.92, 0.44);
    cg.add(centerCab);
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.36;
      const lobe = new THREE.Mesh(rococoLobeGeo, mat);
      lobe.scale.set(0.68, 1.38 - Math.abs(i) * 0.14, 0.36);
      lobe.position.set(Math.sin(a) * 0.074, Math.cos(a) * 0.052 + 0.014, -0.008);
      lobe.rotation.z = -a;
      cg.add(lobe);
    }
    for (const s of [-1, 1]) {
      const vol = new THREE.Mesh(rococoScrollGeo, mat);
      vol.position.set(s * 0.098, -0.008, 0.004);
      vol.rotation.z = s * 0.55;
      vol.scale.set(1.0, 0.85, 0.65);
      cg.add(vol);
    }
    if (scale !== 1.0) cg.scale.setScalar(scale);
    return cg;
  }
  function buildTurnedFinial(scale = 1.0, mat = M.sculptGold) {
    const fm = new THREE.Mesh(rococoFinialGeo, mat);
    if (scale !== 1.0) fm.scale.setScalar(scale);
    return fm;
  }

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

  // 落地花窗前雪瓷大理石迎宾石阶镶板与壁炉大理石炉台（直连 carvedMarble 确保异步 WebP 实时生效）
  const marbleMap = carvedMarbleTex || (texLib?.marble?.map ? cloneTex(texLib.marble.map, 3, 1) : null);
  const marbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: marbleMap,
    normalMap: carvedMarbleNorm,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: carvedMarbleRough,
    color: 0xf8fafc,
    roughness: 0.38,
    metalness: 0.07,
  }));
  const terraceInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.2, 0.011, 1.35)), marbleMat);
  terraceInlay.position.set(0, 0.0055, BACK_Z + 0.68);
  terraceInlay.receiveShadow = true;
  group.add(terraceInlay);

  // 2. 中央整幅无拼接 1024×512 皇室绯红金边菱格花毯（repeat 1×1 彻底消灭中轴双金缝 + 纯绒毛微法线零鬼铁轨反光！）
  const { tex: carpetTex } = makeCanvasTex(1024, 512, (c, w, h) => {
    const cx = w * 0.5, cy = h * 0.5;
    // 浓郁皇室酒红绒面径向纵深底色
    const bg = c.createRadialGradient(cx, cy, 40, cx, cy, w * 0.58);
    bg.addColorStop(0.0, '#8d2438');
    bg.addColorStop(0.62, '#7c1d30');
    bg.addColorStop(1.0, '#631524');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 细腻连贯手工织毯绒毛经纬微纹（全幅一体无中缝）
    c.fillStyle = 'rgba(255,238,210,0.038)';
    for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1.5);
    c.fillStyle = 'rgba(42,8,16,0.055)';
    for (let x = 0; x < w; x += 6) c.fillRect(x, 0, 1.5, h);

    // 外围单圈古典双金边 + 香槟金卷草边框（仅沿四边外缘环绕，中轴 100% 净空连贯）
    c.strokeStyle = '#53101d';
    c.lineWidth = 14;
    c.strokeRect(7, 7, w - 14, h - 14);
    c.strokeStyle = '#e7c676';
    c.lineWidth = 5;
    c.strokeRect(18, 18, w - 36, h - 36);
    c.strokeStyle = 'rgba(236,204,126,0.24)';
    c.lineWidth = 22;
    c.strokeRect(36, 36, w - 72, h - 72);
    c.strokeStyle = '#ebd08a';
    c.lineWidth = 3.2;
    c.strokeRect(50, 50, w - 100, h - 100);
    c.strokeStyle = 'rgba(244,224,166,0.72)';
    c.lineWidth = 1.6;
    c.strokeRect(60, 60, w - 120, h - 120);

    // 边框饰带连续优雅小金菱点
    c.fillStyle = 'rgba(245,222,158,0.68)';
    for (let x = 64; x <= w - 64; x += 28) {
      [36, h - 36].forEach((by) => {
        c.beginPath();
        c.moveTo(x, by - 6); c.lineTo(x + 7, by); c.lineTo(x, by + 6); c.lineTo(x - 7, by);
        c.closePath(); c.fill();
      });
    }
    for (let y = 64; y <= h - 64; y += 28) {
      [36, w - 36].forEach((bx) => {
        c.beginPath();
        c.moveTo(bx, y - 6); c.lineTo(bx + 7, y); c.lineTo(bx, y + 6); c.lineTo(bx - 7, y);
        c.closePath(); c.fill();
      });
    }

    // 中央完整连贯菱格金丝网纹（裁剪至内框，绝无拼接缝）
    c.save();
    c.beginPath();
    c.rect(64, 64, w - 128, h - 128);
    c.clip();
    const step = 64;
    c.strokeStyle = 'rgba(238,205,126,0.24)';
    c.lineWidth = 1.6;
    for (let d = -h; d <= w + h; d += step) {
      c.beginPath(); c.moveTo(d, 0); c.lineTo(d + h, h); c.stroke();
      c.beginPath(); c.moveTo(d, 0); c.lineTo(d - h, h); c.stroke();
    }
    // 菱格交点小金花星饰
    c.fillStyle = 'rgba(244,218,148,0.34)';
    for (let gx = 64; gx <= w - 64; gx += step) {
      for (let gy = 64; gy <= h - 64; gy += step) {
        c.beginPath();
        c.moveTo(gx, gy - 6); c.lineTo(gx + 6, gy); c.lineTo(gx, gy + 6); c.lineTo(gx - 6, gy);
        c.closePath(); c.fill();
      }
    }

    // 四角洛可可金丝花角饰
    [[88, 88], [w - 88, 88], [88, h - 88], [w - 88, h - 88]].forEach(([kx, ky]) => {
      c.strokeStyle = 'rgba(240,208,130,0.72)';
      c.lineWidth = 2.4;
      c.beginPath(); c.arc(kx, ky, 22, 0, Math.PI * 2); c.stroke();
      c.fillStyle = 'rgba(246,226,170,0.42)';
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        c.beginPath();
        c.ellipse(kx + Math.cos(a) * 12, ky + Math.sin(a) * 12, 6, 3.2, a, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#fff5dc';
      c.beginPath(); c.arc(kx, ky, 4.2, 0, Math.PI * 2); c.fill();
    });

    // 中央唯一连贯凡尔赛椭圆团花勋章（奶金 + 淡冰蓝雪花心）
    c.fillStyle = 'rgba(112,24,42,0.88)';
    c.beginPath(); c.ellipse(cx, cy, 178, 96, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#ecd088';
    c.lineWidth = 4.5;
    c.stroke();
    c.strokeStyle = 'rgba(248,236,198,0.76)';
    c.lineWidth = 2.0;
    c.beginPath(); c.ellipse(cx, cy, 158, 82, 0, 0, Math.PI * 2); c.stroke();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      c.fillStyle = i % 2 === 0 ? 'rgba(244,218,148,0.78)' : 'rgba(255,248,230,0.58)';
      c.beginPath();
      c.ellipse(cx + Math.cos(a) * 114, cy + Math.sin(a) * 56, 18, 7.5, a, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = 'rgba(28,54,108,0.42)';
    c.beginPath(); c.ellipse(cx, cy, 66, 36, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#f2d994';
    c.lineWidth = 2.6;
    c.stroke();
    c.strokeStyle = 'rgba(224,242,254,0.82)';
    c.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + Math.cos(a) * 42, cy + Math.sin(a) * 23);
      c.stroke();
    }
    c.fillStyle = '#fff9ea';
    c.beginPath(); c.arc(cx, cy, 9, 0, Math.PI * 2); c.fill();

    // 中央团花左右延展对称金叶饰穗（强化横向通透连贯感）
    [-1, 1].forEach((dir) => {
      const ox = cx + dir * 228;
      c.strokeStyle = 'rgba(240,208,130,0.68)';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(cx + dir * 178, cy);
      c.quadraticCurveTo(ox, cy - 34, ox + dir * 48, cy);
      c.quadraticCurveTo(ox, cy + 34, cx + dir * 178, cy);
      c.stroke();
      c.fillStyle = 'rgba(244,220,156,0.58)';
      c.beginPath(); c.arc(ox + dir * 14, cy, 10, 0, Math.PI * 2); c.fill();
    });
    c.restore();
  }, { repeat: false, srgb: true });
  const carpetMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetTex,
    normalMap: woolPileNorm,
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughness: 0.94,
    metalness: 0.02,
  }));
  const carpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(13.8, 0.011, 5.7)), carpetMat);
  carpet.position.set(0.2, 0.0055, -0.35);
  carpet.receiveShadow = true;
  group.add(carpet);

  // 地毯左右鎏金流苏排饰
  const fringeGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.008, 0.048));
  [-6.78, 7.18].forEach((fx) => {
    for (let fz = -3.05; fz <= 2.35; fz += 0.24) {
      const tassel = new THREE.Mesh(fringeGeo, M.gold);
      tassel.position.set(fx, 0.005, fz);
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
  // 落地花窗上方实心拱肩与过梁一体墙板 (X: -3.255 ~ +3.255, Y: 5.18 ~ 7.60)，
  // 下沿精确贴合椭圆大拱 fwArch (圆心 y=5.28, Rx=3.08, Ry=1.20)，100% 封死拱外露天三角洞，匹配后墙世界 UV
  const archSpandrelShape = new THREE.Shape();
  archSpandrelShape.moveTo(-3.255, 5.18);
  archSpandrelShape.lineTo(-3.08, 5.18);
  archSpandrelShape.lineTo(-3.08, 5.28);
  archSpandrelShape.absellipse(0, 5.28, 3.08, 1.20, Math.PI, 0, true, 0);
  archSpandrelShape.lineTo(3.08, 5.18);
  archSpandrelShape.lineTo(3.255, 5.18);
  archSpandrelShape.lineTo(3.255, ROOM_H);
  archSpandrelShape.lineTo(-3.255, ROOM_H);
  archSpandrelShape.closePath();
  const backArchWallGeo = tracker.geo(new THREE.ExtrudeGeometry(archSpandrelShape, {
    depth: 0.34,
    bevelEnabled: false,
    curveSegments: 36,
  }));
  {
    const awPos = backArchWallGeo.attributes.position;
    const awUv = backArchWallGeo.attributes.uv;
    for (let i = 0; i < awPos.count; i++) {
      awUv.setXY(i, (awPos.getX(i) + 15.4) / backSegW, awPos.getY(i) / ROOM_H);
    }
    awUv.needsUpdate = true;
  }
  const backArchWall = new THREE.Mesh(backArchWallGeo, backWallMat);
  backArchWall.position.set(0, 0, BACK_Z - 0.34);
  backArchWall.receiveShadow = true;
  group.add(backL, backR, backArchWall);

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

    // 真 3D 倒角镂空护墙板凹框 + 镀金内框 + 角花扣（极短收口段省略凹框杜绝挤压变形）
    if (len >= 0.85) {
      const count = Math.max(1, Math.floor(len / 1.85));
      const step = len / count;
      const fw = Math.max(0.42, step * 0.78);
      const frameGeo = makeBeveledFrameGeo(fw, 0.88, 0.085, 0.036, 0.014);
      const innerGoldGeo = makeBeveledFrameGeo(Math.max(0.24, fw - 0.18), 0.70, 0.026, 0.018, 0.006);
      for (let i = 0; i < count; i++) {
        const fx = -len * 0.5 + (i + 0.5) * step;
        const fr = new THREE.Mesh(frameGeo, M.porcelainTrim);
        fr.position.set(fx, 0.84, 0.052);
        const ig = new THREE.Mesh(innerGoldGeo, M.gold);
        ig.position.set(fx, 0.84, 0.066);
        wg.add(fr, ig);
      }
    }
    wg.position.set(x, 0, z);
    wg.rotation.y = rotY;
    group.add(wg);
  }
  // 后墙西段护墙板严格按门洞与壁炉分段断开：
  // 1) 西翼拱窗下 [-15.40, -10.55]；2) ownroom 门洞 [-10.55, -7.85] 100% 净空无穿门腰线；
  // 3) 柱间收口 [-7.85, -7.08]；4) 壁炉区 [-7.08, -3.72] 净空；5) 花窗侧柱收口 [-3.72, -3.25]
  addWainscotSpan(-12.975, BACK_Z + 0.05, 4.85, 0);
  addWainscotSpan(-7.465, BACK_Z + 0.05, 0.77, 0);
  addWainscotSpan(-3.485, BACK_Z + 0.05, 0.47, 0);
  addWainscotSpan(9.325, BACK_Z + 0.05, backSegW, 0);
  // 西侧墙严格避开 nursery (z∈[-2.48, -0.32]) 与 hallway (z∈[0.01, 2.39]) 双门洞
  addWainscotSpan(-ROOM_W * 0.5 + 0.05, -3.84, 2.72, Math.PI * 0.5);
  addWainscotSpan(-ROOM_W * 0.5 + 0.05, -0.155, 0.33, Math.PI * 0.5);
  addWainscotSpan(-ROOM_W * 0.5 + 0.05, 3.995, 3.21, Math.PI * 0.5);
  // 东侧墙严格避开 dining 宴会双开门 (z∈[-1.10, +1.50])
  addWainscotSpan(ROOM_W * 0.5 - 0.05, -3.15, 4.10, -Math.PI * 0.5);
  addWainscotSpan(ROOM_W * 0.5 - 0.05, 3.55, 4.10, -Math.PI * 0.5);

  // 上墙凡尔赛立体护墙凹框（Boiserie 镶板凸线 + 镀金内框 + 柔和暖金贝壳顶冠徽饰，精准避开各门窗壁炉）
  function addUpperBoiserie(x, z, w, h, cy, rotY = 0) {
    if (w < 0.7 || h < 0.8) return;
    const bg = new THREE.Group();
    const outer = new THREE.Mesh(makeBeveledFrameGeo(w, h, 0.11, 0.044, 0.018), M.porcelainTrim);
    const inner = new THREE.Mesh(makeBeveledFrameGeo(Math.max(0.3, w - 0.26), Math.max(0.32, h - 0.26), 0.032, 0.024, 0.008), M.gold);
    inner.position.z = 0.018;
    const crest = buildRococoCrest(0.92);
    crest.position.set(0, h * 0.5 - 0.03, 0.066);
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

  // 连续古典雪瓷石膏曲面线脚顶角檐口（Cyma + Cove 完整连续挤压轮廓 + 鎏金细线，彻底告别零散方牙积木）
  function makeContinuousCorniceGeo(length) {
    const profile = new THREE.Shape();
    profile.moveTo(0, 0);
    profile.lineTo(0.46, 0);
    profile.lineTo(0.46, -0.09);
    profile.bezierCurveTo(0.42, -0.15, 0.34, -0.14, 0.30, -0.22);
    profile.lineTo(0.26, -0.26);
    profile.quadraticCurveTo(0.16, -0.30, 0.14, -0.39);
    profile.lineTo(0.08, -0.42);
    profile.lineTo(0.08, -0.49);
    profile.lineTo(0, -0.49);
    profile.closePath();
    const geo = new THREE.ExtrudeGeometry(profile, {
      depth: length,
      bevelEnabled: false,
      curveSegments: 10,
    });
    geo.translate(0, 0, -length * 0.5);
    return tracker.geo(geo);
  }
  const backCorniceProfile = new THREE.Mesh(makeContinuousCorniceGeo(ROOM_W), M.porcelainTrim);
  backCorniceProfile.rotation.y = Math.PI * 0.5;
  backCorniceProfile.position.set(0, ROOM_H, BACK_Z);
  const corniceGoldTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.036, 0.045)), M.gold);
  corniceGoldTop.position.set(0, ROOM_H - 0.105, BACK_Z + 0.45);
  const corniceGoldMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.032, 0.042)), M.gold);
  corniceGoldMid.position.set(0, ROOM_H - 0.255, BACK_Z + 0.275);
  const corniceGoldSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.024, 0.036)), M.gold);
  corniceGoldSub.position.set(0, ROOM_H - 0.478, BACK_Z + 0.095);
  group.add(backCorniceProfile, corniceGoldTop, corniceGoldMid, corniceGoldSub);

  const sideCorniceGeo = makeContinuousCorniceGeo(ROOM_D);
  [-1, 1].forEach((side) => {
    const inS = -side;
    const sc = new THREE.Mesh(sideCorniceGeo, M.porcelainTrim);
    sc.rotation.y = side < 0 ? 0 : Math.PI;
    sc.position.set(side * ROOM_W * 0.5, ROOM_H, 0.2);
    const sgTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.036, ROOM_D)), M.gold);
    sgTop.position.set(side * ROOM_W * 0.5 + inS * 0.45, ROOM_H - 0.105, 0.2);
    const sgMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.032, ROOM_D)), M.gold);
    sgMid.position.set(side * ROOM_W * 0.5 + inS * 0.275, ROOM_H - 0.255, 0.2);
    const sgSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.024, ROOM_D)), M.gold);
    sgSub.position.set(side * ROOM_W * 0.5 + inS * 0.095, ROOM_H - 0.478, 0.2);
    group.add(sc, sgTop, sgMid, sgSub);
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

  // 自定义 GLSL 窗外花园天空幕布（柔和晴蓝积云 / 黄昏绯金 / 深夜星月，严控曝光绝不惨白过曝）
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
      float cloudWave(vec2 p) {
        float c = sin(p.x * 3.2 + uTime * 0.04) * cos(p.y * 5.0) * 0.5 + 0.5;
        c += 0.5 * (sin(p.x * 7.1 - uTime * 0.06 + p.y * 3.0) * 0.5 + 0.5);
        return smoothstep(0.68, 1.24, c);
      }
      void main() {
        vec3 dawnBot = vec3(0.76, 0.87, 0.96);
        vec3 dawnTop = vec3(0.36, 0.62, 0.88);
        vec3 duskBot = vec3(0.92, 0.64, 0.44);
        vec3 duskTop = vec3(0.28, 0.24, 0.46);
        vec3 nightBot = vec3(0.14, 0.22, 0.38);
        vec3 nightTop = vec3(0.05, 0.08, 0.18);

        vec3 bot = mix(dawnBot, duskBot, uDusk);
        bot = mix(bot, nightBot, uNight);
        vec3 top = mix(dawnTop, duskTop, uDusk);
        top = mix(top, nightTop, uNight);

        vec3 col = mix(bot, top, smoothstep(0.08, 0.90, vUv.y));
        float cl = cloudWave(vUv * vec2(2.6, 1.8)) * smoothstep(0.28, 0.62, vUv.y) * smoothstep(0.96, 0.72, vUv.y);
        vec3 clCol = mix(vec3(0.94, 0.96, 0.99), vec3(0.98, 0.82, 0.68), uDusk);
        clCol = mix(clCol, vec3(0.36, 0.46, 0.64), uNight);
        col = mix(col, clCol, cl * 0.48);

        vec2 orbPos = mix(vec2(0.58, 0.70), vec2(0.44, 0.72), uNight);
        float d = length((vUv - orbPos) * vec2(1.4, 1.0));
        vec3 orbCol = mix(vec3(0.98, 0.93, 0.80), vec3(0.80, 0.90, 0.98), uNight);
        col += orbCol * exp(-d * d * 24.0) * (0.14 + 0.12 * uSun + 0.18 * uNight);
        if (uNight > 0.2) {
          vec2 g = floor(vUv * vec2(44.0, 26.0));
          float h = fract(sin(dot(g, vec2(127.1, 311.7))) * 43758.5453);
          float tw = 0.55 + 0.45 * sin(uTime * 2.6 + h * 25.0);
          float star = step(0.968, h) * smoothstep(0.38, 0.85, vUv.y) * tw;
          col += vec3(0.86, 0.93, 1.0) * star * uNight * 0.75;
        }
        col = mix(col, vec3(0.72, 0.78, 0.85), uFog * 0.48);
        col += vec3(0.72, 0.82, 0.94) * uFlash * 0.55;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const gardenSky = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(18, 10.5)), gardenSkyMat);
  gardenSky.position.set(0, 4.6, -8.8);
  gardenBox.add(gardenSky);

  // 室外法式花园石径露台与斑驳光影玫瑰草坪（彻底告别纯绿塑料草带！）
  const { tex: gardenGroundTex } = makeCanvasTex(512, 512, (c, w, h) => {
    const grad = c.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#4f6c5a');
    grad.addColorStop(0.45, '#5c7a66');
    grad.addColorStop(0.78, '#66816f');
    grad.addColorStop(1.0, '#d8d8d2');
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    // 柔和日光草坪斑驳与花瓣细点
    for (let i = 0; i < 420; i++) {
      const gx = ((i * 73) % 512);
      const gy = ((i * 137) % 420);
      const gr = 10 + (i % 26);
      c.fillStyle = i % 3 === 0 ? 'rgba(130,164,108,0.16)' : (i % 3 === 1 ? 'rgba(54,86,58,0.16)' : 'rgba(246,241,226,0.10)');
      c.beginPath(); c.ellipse(gx, gy, gr, gr * 0.55, (i % 5) * 0.4, 0, Math.PI * 2); c.fill();
    }
    // 中央雪瓷石板花园小径 + 鹅卵石边沿
    const pathW = 92;
    const px0 = (w - pathW) * 0.5;
    c.fillStyle = '#ddd8ce';
    c.fillRect(px0, 0, pathW, h);
    c.strokeStyle = 'rgba(148,142,130,0.45)';
    c.lineWidth = 2;
    for (let py = 0; py < h; py += 28) {
      c.beginPath(); c.moveTo(px0, py); c.lineTo(px0 + pathW, py); c.stroke();
      const splitX = px0 + (py % 56 === 0 ? pathW * 0.46 : pathW * 0.58);
      c.beginPath(); c.moveTo(splitX, py); c.lineTo(splitX, py + 28); c.stroke();
    }
    c.fillStyle = '#ebe6dc';
    c.fillRect(px0 - 10, 0, 10, h);
    c.fillRect(px0 + pathW, 0, 10, h);
    // 两侧对称浅玫瑰花坛点缀
    for (let k = 0; k < 38; k++) {
      const side = k % 2 === 0 ? -1 : 1;
      const fx = w * 0.5 + side * (72 + (k * 19) % 140);
      const fy = 40 + ((k * 43) % 340);
      c.fillStyle = k % 3 === 0 ? 'rgba(255,250,242,0.55)' : (k % 3 === 1 ? 'rgba(251,182,198,0.45)' : 'rgba(218,236,252,0.42)');
      c.beginPath(); c.arc(fx, fy, 4 + (k % 4), 0, Math.PI * 2); c.fill();
    }
  });
  const lawnMat = tracker.mat(new THREE.MeshStandardMaterial({ map: gardenGroundTex, roughness: 0.92, metalness: 0.02 }));
  const lawn = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(18, 9.5)), lawnMat);
  lawn.rotation.x = -Math.PI * 0.5;
  lawn.position.set(0, -0.05, -4.6);
  gardenBox.add(lawn);

  // 室外白石露台矮栏杆
  const balRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(10.5, 0.14, 0.24)), M.porcelain);
  balRail.position.set(0, 0.92, -1.65);
  gardenBox.add(balRail);
  const balPostGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.075, 0.9, 10));
  for (let bx = -4.8; bx <= 4.8; bx += 0.6) {
    if (Math.abs(bx) < 0.8) continue;
    const p = new THREE.Mesh(balPostGeo, M.porcelain);
    p.position.set(bx, 0.45, -1.65);
    gardenBox.add(p);
  }

  // 室外优雅雪瓷月季花廊（纤细拱架 + 柔润多瓣浅粉/白玫瑰花簇，配合 far.js 多层柔和花蔓零硬三角！）
  const pergolaMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe6ecf4, roughness: 0.56 }));
  const hedgeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b6e44, roughness: 0.84, side: THREE.DoubleSide }));
  const roseBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd94862,
    emissive: 0x6b182a,
    emissiveIntensity: 0.10,
    roughness: 0.68,
    side: THREE.DoubleSide,
  }));
  const blushBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfde2e7,
    emissive: 0x9f3b52,
    emissiveIntensity: 0.06,
    roughness: 0.66,
    side: THREE.DoubleSide,
  }));

  // 精简为单座古典雕花石柱月季花廊（带阶梯石墩底座、凹槽石柱、柱头线脚、金饰内沿与拱心石，彻底告别双排 PVC 管感！）
  {
    const az = -2.75; // 世界 z = -8.35，稳落露台栏杆与中央喷泉之间
    const archMain = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.18, 0.105, 12, 36, Math.PI)), M.porcelain);
    archMain.position.set(0, 2.35, az);
    const archGoldFillet = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.07, 0.020, 8, 36, Math.PI)), M.sculptGold);
    archGoldFillet.position.set(0, 2.35, az + 0.03);
    const archKeystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.30, 0.28)), M.porcelainTrim);
    archKeystone.position.set(0, 2.35 + 2.18, az);
    gardenBox.add(archMain, archGoldFillet, archKeystone);

    const pedBaseGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.12, 0.56));
    const pedBodyGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.44, 0.46));
    const pedCapGeo = tracker.geo(new THREE.BoxGeometry(0.54, 0.08, 0.54));
    const colShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.098, 0.118, 1.72, 14));
    const colNeckGeo = tracker.geo(new THREE.TorusGeometry(0.112, 0.016, 8, 18));
    colNeckGeo.rotateX(Math.PI * 0.5);
    const colAbacusGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.10, 0.36));

    [-2.18, 2.18].forEach((px) => {
      const pBase = new THREE.Mesh(pedBaseGeo, M.porcelainTrim);
      pBase.position.set(px, 0.02, az);
      const pBody = new THREE.Mesh(pedBodyGeo, M.porcelain);
      pBody.position.set(px, 0.30, az);
      const pCap = new THREE.Mesh(pedCapGeo, M.porcelainTrim);
      pCap.position.set(px, 0.56, az);
      const shaft = new THREE.Mesh(colShaftGeo, M.porcelain);
      shaft.position.set(px, 1.46, az);
      const neck = new THREE.Mesh(colNeckGeo, M.sculptGold);
      neck.position.set(px, 2.28, az);
      const abacus = new THREE.Mesh(colAbacusGeo, M.porcelainTrim);
      abacus.position.set(px, 2.35, az);
      gardenBox.add(pBase, pBody, pCap, shaft, neck, abacus);
    });
  }

  // 窗外左右景观树（降饱和叠霜绿冷调呼应冬日花园远景 garden_far.webp，实时响应风力摇曳）
  function applyWinterFrostCanopy(treeHandle, hexTint = 0xb6cdc7) {
    if (!treeHandle || !treeHandle.group) return;
    treeHandle.group.traverse((obj) => {
      if (obj && obj.isMesh && obj.material && obj.material.alphaTest > 0 && obj.material.color) {
        obj.material.color.setHex(hexTint);
        obj.material.needsUpdate = true;
      }
    });
  }
  const gardenTrees = [];
  const treeL = H.createStylizedTree(tracker, { style: 'birch', scale: 0.94, seed: 3 });
  treeL.group.position.set(-5.5, -0.05, -5.2);
  applyWinterFrostCanopy(treeL, 0xb6cdc8);
  const treeR = H.createStylizedTree(tracker, { style: 'oak', scale: 0.98, seed: 7 });
  treeR.group.position.set(5.7, -0.05, -5.5);
  applyWinterFrostCanopy(treeR, 0xb2cac4);
  gardenBox.add(treeL.group, treeR.group);
  gardenTrees.push(treeL, treeR);

  // 7. 精雕透明 RGBA 动漫门牌构造器（对接 GPT 资产 plaque_sylvia_room / plaque_garden_rose / plaque_vesteria_manor）+ 五座独立雕花出口门扉
  const PLAQUE_TEXT_LAYOUT = {
    plaque_vesteria_manor: { titleY: 0.468, subY: 0.652, singleY: 0.525, maxW: 0.72, titlePx: 76, subPx: 30 },
    plaque_medieval_town:  { titleY: 0.482, subY: 0.665, singleY: 0.540, maxW: 0.68, titlePx: 74, subPx: 29 },
  };
  function createDoorPlaque(cnText, enText, opts = {}) {
    const cfg = (opts && typeof opts === 'object') ? opts : {};
    const autoKey = cnText === '希尔维亚的房间'
      ? 'plaque_sylvia_room'
      : cnText === '雪瓷玫瑰花园'
        ? 'plaque_garden_rose'
        : 'plaque_vesteria_manor';
    const textureKey = cfg.textureKey || autoKey;
    const isBakedTitle = textureKey === 'plaque_sylvia_room' || textureKey === 'plaque_garden_rose';
    const width = Math.max(0.6, Number(cfg.width) || 1.56);
    const height = Math.max(0.3, Number(cfg.height) || width * 0.5);
    const withShadow = cfg.withShadow !== false;
    const doubleSide = !!cfg.doubleSide;

    const pg = new THREE.Group();
    const baseTex = typeof worldTex?.heraldryTexture === 'function'
      ? worldTex.heraldryTexture(textureKey)
      : (typeof worldTex?.artTexture === 'function' ? worldTex.artTexture(textureKey) : null);

    const planeGeo = tracker.geo(new THREE.PlaneGeometry(width, height));
    if (withShadow && baseTex) {
      const shadowMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: baseTex,
        color: 0x000000,
        transparent: true,
        opacity: 0.26,
        alphaTest: 0.14,
        depthWrite: false,
      }));
      const shadowMesh = new THREE.Mesh(planeGeo, shadowMat);
      shadowMesh.position.set(0.018, -0.022, -0.018);
      shadowMesh.renderOrder = 1;
      pg.add(shadowMesh);
    }

    const plateMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: baseTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: baseTex,
      emissiveIntensity: 0.16,
      transparent: true,
      alphaTest: 0.14,
      depthWrite: true,
      roughness: 0.44,
      metalness: 0.12,
      side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    }));
    const plateMesh = new THREE.Mesh(planeGeo, plateMat);
    plateMesh.position.z = 0;
    plateMesh.receiveShadow = true;
    pg.add(plateMesh);

    if (!isBakedTitle && (cnText || enText)) {
      const layout = PLAQUE_TEXT_LAYOUT[textureKey] || PLAQUE_TEXT_LAYOUT.plaque_vesteria_manor;
      const { tex: textTex } = makeCanvasTex(1024, 512, (c, w, h) => {
        c.clearRect(0, 0, w, h);
        const cx = w * 0.5;
        const maxW = w * layout.maxW;
        const midY = h * ((layout.titleY + layout.subY) * 0.5);
        c.save();
        c.translate(cx, midY);
        c.scale(maxW * 0.52, h * 0.20);
        const rad = c.createRadialGradient(0, 0, 0.15, 0, 0, 1.0);
        rad.addColorStop(0.0, 'rgba(5, 13, 38, 0.44)');
        rad.addColorStop(0.7, 'rgba(6, 16, 44, 0.20)');
        rad.addColorStop(1.0, 'rgba(6, 16, 44, 0.0)');
        c.fillStyle = rad;
        c.beginPath();
        c.arc(0, 0, 1.0, 0, Math.PI * 2);
        c.fill();
        c.restore();

        c.textAlign = 'center';
        c.textBaseline = 'middle';
        if (cnText) {
          const ty = h * (enText ? layout.titleY : layout.singleY);
          c.font = `700 ${enText ? layout.titlePx : Math.round(layout.titlePx * 1.14)}px "Noto Serif SC", "Songti SC", "Microsoft YaHei", Georgia, serif`;
          c.save();
          c.shadowColor = 'rgba(3, 8, 24, 0.95)';
          c.shadowBlur = 10;
          c.shadowOffsetY = 3;
          c.lineJoin = 'round';
          c.lineWidth = 6;
          c.strokeStyle = 'rgba(4, 10, 30, 0.92)';
          c.strokeText(cnText, cx, ty, maxW);
          c.fillStyle = cfg.titleColor || '#fff4cf';
          c.fillText(cnText, cx, ty, maxW);
          c.restore();
        }
        if (enText) {
          const sy = h * layout.subY;
          c.font = `700 ${layout.subPx}px "Cinzel", Georgia, "Microsoft YaHei", serif`;
          c.save();
          c.shadowColor = 'rgba(3, 8, 24, 0.92)';
          c.shadowBlur = 6;
          c.shadowOffsetY = 2;
          c.lineJoin = 'round';
          c.lineWidth = 3.5;
          c.strokeStyle = 'rgba(4, 10, 30, 0.88)';
          c.strokeText(enText, cx, sy, maxW * 0.92);
          c.fillStyle = cfg.subColor || '#cfe8ff';
          c.fillText(enText, cx, sy, maxW * 0.92);
          c.restore();
        }
      });
      const textMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: textTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      }));
      const textMesh = new THREE.Mesh(planeGeo, textMat);
      textMesh.position.z = 0.014;
      textMesh.renderOrder = 4;
      pg.add(textMesh);
    }

    return pg;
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

    const plaque = createDoorPlaque(plaqueCn, plaqueEn, {
      textureKey: 'plaque_vesteria_manor',
      width: 1.56,
      height: 0.78,
    });
    const plaqueY = isArch ? height + width * 0.48 + 0.88 : height + 1.38;
    // dg 位于墙内侧 0.05m，z=-0.022 使门牌贴实墙面 2.8cm、阴影贴墙 1.0cm（零浮空、零 Z-fighting）
    plaque.position.set(0, plaqueY, -0.022);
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

  // (D) 出口 3：ownroom — 后墙西侧典雅奶白雕花木门 + 柔和磨砂冰蓝菱格彩玻 (X = -9.2, Z = -5.06)
  const ownArchGroup = new THREE.Group();
  ownArchGroup.position.set(-9.2, 0, BACK_Z + 0.06);
  const ownW = 2.05, ownH = 3.65;
  const ownWoodMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7f1e6,
    roughness: 0.56,
    metalness: 0.04,
  })), null, 'walnut', { rx: 2, ry: 3, normalScale: 0.24 });

  // 柔和磨砂冰蓝菱格彩玻贴图（细腻铅条菱格 + 温润淡冰雾渐层，彻底告别塑料亮蓝块）
  const { tex: frostedIceGlassTex } = makeCanvasTex(256, 384, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0.0, '#dcebfa');
    g.addColorStop(0.48, '#c6dff4');
    g.addColorStop(1.0, '#b6d2ec');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // 柔雾霜晶光晕
    const rg = c.createRadialGradient(w * 0.5, h * 0.36, 12, w * 0.5, h * 0.44, w * 0.65);
    rg.addColorStop(0, 'rgba(255,255,255,0.48)');
    rg.addColorStop(1, 'rgba(186,216,242,0.0)');
    c.fillStyle = rg;
    c.fillRect(0, 0, w, h);
    // 柔和银灰细铅条菱格
    c.strokeStyle = 'rgba(104,132,164,0.52)';
    c.lineWidth = 2.2;
    const step = 36;
    for (let d = -h; d < w + h; d += step) {
      c.beginPath(); c.moveTo(d, 0); c.lineTo(d + h * 0.72, h); c.stroke();
      c.beginPath(); c.moveTo(d, 0); c.lineTo(d - h * 0.72, h); c.stroke();
    }
    // 精致香槟金细内框与中心六瓣冰晶饰纹
    c.strokeStyle = 'rgba(214,180,104,0.75)';
    c.lineWidth = 6;
    c.strokeRect(8, 8, w - 16, h - 16);
    c.strokeStyle = 'rgba(255,255,255,0.68)';
    c.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      c.beginPath();
      c.moveTo(w * 0.5, h * 0.45);
      c.lineTo(w * 0.5 + Math.cos(a) * 34, h * 0.45 + Math.sin(a) * 34);
      c.stroke();
    }
  });
  const frostedIceGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: frostedIceGlassTex,
    color: 0xf4f9ff,
    emissive: 0xaad4f5,
    emissiveIntensity: 0.14,
    roughness: 0.24,
    metalness: 0.08,
    clearcoat: 0.72,
    clearcoatRoughness: 0.22,
  }));

  // 奶白雕花木双扇门板 + 中缝饰条 + 水平描金过梁衔接门柱与半圆拱窗 + 雕塑瓷白暖金拱心石
  const ownPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ownW, ownH, 0.14)), ownWoodMat);
  ownPanel.position.y = ownH * 0.5;
  const ownCenterStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, ownH - 0.08, 0.17)), M.porcelainTrim);
  ownCenterStile.position.set(0, ownH * 0.5, 0.01);

  // 水平奶白描金门楣过梁（严丝合缝衔接左右门柱顶与上方半圆气窗起拱线）
  const ownLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ownW + 0.62, 0.18, 0.26)), M.porcelainTrim);
  ownLintel.position.set(0, ownH + 0.04, 0.10);
  const ownLintelGoldBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ownW + 0.54, 0.032, 0.28)), M.sculptGold);
  ownLintelGoldBot.position.set(0, ownH - 0.055, 0.11);
  const ownLintelGoldTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ownW + 0.68, 0.038, 0.29)), M.sculptGold);
  ownLintelGoldTop.position.set(0, ownH + 0.135, 0.11);
  ownArchGroup.add(ownLintel, ownLintelGoldBot, ownLintelGoldTop);

  const ownArchY = ownH + 0.13;
  const ownArchTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(ownW * 0.52, 0.12, 12, 32, Math.PI)), M.porcelainTrim);
  ownArchTop.position.set(0, ownArchY, 0.10);
  const ownArchGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(ownW * 0.46, 0.028, 10, 32, Math.PI)), M.sculptGold);
  ownArchGold.position.set(0, ownArchY, 0.15);
  // 拱顶柔和磨砂冰蓝扇形气窗 + 放射金棂
  const ownFanGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(ownW * 0.45, 28, 0, Math.PI)), frostedIceGlassMat);
  ownFanGlass.position.set(0, ownArchY, 0.06);
  for (let fi = 1; fi <= 3; fi++) {
    const fa = (fi / 4) * Math.PI;
    const fBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, ownW * 0.44, 0.05)), M.sculptGold);
    fBar.position.set(Math.cos(fa) * ownW * 0.22, ownArchY + Math.sin(fa) * ownW * 0.22, 0.09);
    fBar.rotation.z = fa - Math.PI * 0.5;
    ownArchGroup.add(fBar);
  }
  // 柔和雕塑感雪瓷浮雕拱心石 + 奶油暖金蔷薇嵌徽（彻底告别暗反光硬边八面体！）
  const frostKeystone = new THREE.Group();
  frostKeystone.position.set(0, ownArchY + ownW * 0.52, 0.16);
  const ksShape = new THREE.Shape();
  ksShape.moveTo(-0.082, -0.105);
  ksShape.lineTo(0.082, -0.105);
  ksShape.quadraticCurveTo(0.115, 0.02, 0.118, 0.115);
  ksShape.quadraticCurveTo(0, 0.148, -0.118, 0.115);
  ksShape.quadraticCurveTo(-0.115, 0.02, -0.082, -0.105);
  ksShape.closePath();
  const ksStone = new THREE.Mesh(tracker.geo(new THREE.ExtrudeGeometry(ksShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3,
    curveSegments: 14,
  })), M.porcelainTrim);
  ksStone.position.z = -0.02;
  const ksRosette = buildRococoCrest(0.72, M.sculptGold);
  ksRosette.position.set(0, 0.01, 0.082);
  frostKeystone.add(ksStone, ksRosette);

  const ownGlassFrameGeo = makeBeveledFrameGeo(0.70, 1.38, 0.065, 0.035, 0.012);
  const ownLowerFrameGeo = makeBeveledFrameGeo(0.70, 1.12, 0.065, 0.032, 0.012);
  const ownGoldBeadGeo = makeBeveledFrameGeo(0.56, 0.98, 0.020, 0.016, 0.005);
  [-1, 1].forEach((s) => {
    const colX = s * (ownW * 0.52 + 0.08);
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, ownH, 0.22)), M.porcelainTrim);
    col.position.set(colX, ownH * 0.5, 0.08);
    const colBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.22, 0.27)), M.porcelainTrim);
    colBase.position.set(colX, 0.11, 0.09);
    const colCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.27, 0.11, 0.27)), M.sculptGold);
    colCap.position.set(colX, ownH - 0.10, 0.095);
    const colGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, ownH - 0.34, 0.24)), M.gold);
    colGold.position.set(s * (ownW * 0.52 + 0.01), ownH * 0.5 + 0.04, 0.09);
    // 上半段：柔和磨砂冰蓝菱格彩玻嵌窗 + 奶白雕花木框
    const glassFrame = new THREE.Mesh(ownGlassFrameGeo, M.porcelainTrim);
    glassFrame.position.set(s * 0.47, 2.48, 0.068);
    const glassPaneOwn = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.58, 1.24)), frostedIceGlassMat);
    glassPaneOwn.position.set(s * 0.47, 2.48, 0.086);
    // 下半段：奶白浮雕凹框 + 淡金内线
    const lowerFrame = new THREE.Mesh(ownLowerFrameGeo, M.porcelainTrim);
    lowerFrame.position.set(s * 0.47, 0.88, 0.068);
    const lowerGold = new THREE.Mesh(ownGoldBeadGeo, M.gold);
    lowerGold.position.set(s * 0.47, 0.88, 0.084);
    const handle = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.048, 12, 12)), M.sculptGold);
    handle.position.set(s * 0.12, 1.56, 0.14);
    ownArchGroup.add(col, colBase, colCap, colGold, glassFrame, glassPaneOwn, lowerFrame, lowerGold, handle);
  });
  // 左上门楣透明 RGBA 精雕动漫门牌「希尔维亚的房间」（贴实后墙 BACK_Z 仅 2.8cm、阴影 1.0cm，底缘 5.11 > 拱心石顶 5.016）
  const ownPlaque = createDoorPlaque('希尔维亚的房间', '', {
    textureKey: 'plaque_sylvia_room',
    width: 1.68,
    height: 0.84,
    withShadow: true,
  });
  ownPlaque.position.set(0, ownH + 1.88, -0.032);
  ownArchGroup.add(ownPanel, ownCenterStile, ownArchTop, ownArchGold, ownFanGlass, frostKeystone, ownPlaque);
  group.add(ownArchGroup);

  // 通往希尔维亚房间的淡冰蓝滚金细框织纹迎宾小毯（贴地厚度 0.011 杜绝穿模 + 细腻冰晶花纹与流苏边缘）
  const { tex: iceRunnerTex } = makeCanvasTex(512, 768, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0.0, '#c6def4');
    bg.addColorStop(0.5, '#b6d3ee');
    bg.addColorStop(1.0, '#c1dbf2');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    // 细腻织毯经纬底纹
    c.fillStyle = 'rgba(255,255,255,0.14)';
    for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2);
    c.fillStyle = 'rgba(72,108,152,0.08)';
    for (let x = 0; x < w; x += 8) c.fillRect(x, 0, 2, h);
    // 深皇家蓝雅致外滚边 + 双道香槟金织金细框
    c.strokeStyle = '#3b649c';
    c.lineWidth = 22;
    c.strokeRect(16, 16, w - 32, h - 32);
    c.strokeStyle = '#e6c574';
    c.lineWidth = 6;
    c.strokeRect(26, 26, w - 52, h - 52);
    c.strokeStyle = 'rgba(232,199,118,0.85)';
    c.lineWidth = 2.5;
    c.strokeRect(42, 42, w - 84, h - 84);
    // 四角雪晶淡金花角饰
    [[64, 64], [w - 64, 64], [64, h - 64], [w - 64, h - 64]].forEach(([cx, cy]) => {
      c.strokeStyle = 'rgba(236,204,126,0.85)';
      c.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
        c.stroke();
      }
      c.fillStyle = '#fff9eb';
      c.beginPath(); c.arc(cx, cy, 4, 0, Math.PI * 2); c.fill();
    });
    // 中央冰霜藤蔓椭圆织纹徽饰
    c.strokeStyle = 'rgba(255,252,244,0.44)';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(w * 0.5, h * 0.5, w * 0.25, h * 0.30, 0, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = 'rgba(230,197,116,0.52)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(w * 0.5, h * 0.5, w * 0.20, h * 0.24, 0, 0, Math.PI * 2);
    c.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.42)' : 'rgba(232,199,118,0.44)';
      c.beginPath();
      c.ellipse(w * 0.5 + Math.cos(a) * 56, h * 0.5 + Math.sin(a) * 86, 12, 7, a, 0, Math.PI * 2);
      c.fill();
    }
  });
  const iceRunnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: iceRunnerTex,
    normalMap: woolPileNorm,
    normalScale: new THREE.Vector2(0.14, 0.14),
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.02,
  }));
  const iceRunner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.55, 0.011, 2.6)), iceRunnerMat);
  iceRunner.position.set(-9.2, 0.0055, -3.55);
  iceRunner.receiveShadow = true;
  // 滚金细立体包边与前后短流苏
  const runnerSideTrimGeo = tracker.geo(new THREE.BoxGeometry(0.022, 0.013, 2.62));
  const runnerTrimL = new THREE.Mesh(runnerSideTrimGeo, M.sculptGold);
  runnerTrimL.position.set(-9.2 - 0.775, 0.0065, -3.55);
  const runnerTrimR = new THREE.Mesh(runnerSideTrimGeo, M.sculptGold);
  runnerTrimR.position.set(-9.2 + 0.775, 0.0065, -3.55);
  const runnerFringeGeo = tracker.geo(new THREE.BoxGeometry(0.024, 0.007, 0.11));
  [-4.90, -2.20].forEach((fz) => {
    for (let fx = -0.70; fx <= 0.71; fx += 0.14) {
      const fr = new THREE.Mesh(runnerFringeGeo, M.velvetCream);
      fr.position.set(-9.2 + fx, 0.004, fz);
      group.add(fr);
    }
  });
  group.add(iceRunner, runnerTrimL, runnerTrimR);

  // (E) 出口 4：garden — 正中巨幅法式三扇落地花窗门 (X = 0.0, Z = -5.08)
  const frenchWindowGroup = new THREE.Group();
  frenchWindowGroup.position.set(0, 0, BACK_Z + 0.05);
  group.add(frenchWindowGroup);

  const fwW = 6.3, fwH = 5.1;
  // 深凹法式落地花窗套（窗框后退至 z<=0.10 严格与前景红窗帘拉开 >=0.22m Z 间距，零穿模！）
  [-fwW * 0.5 - 0.18, fwW * 0.5 + 0.18].forEach((px) => {
    const rev = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, fwH + 0.36, 0.50)), M.porcelain);
    rev.position.set(px, (fwH + 0.36) * 0.5, -0.16);
    const col = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, fwH + 0.40, 0.18)), M.porcelainTrim);
    col.position.set(px, (fwH + 0.40) * 0.5, 0.04);
    // 收齐至 fwH 下沿（y = 5.10），彻底消除窗楣两头探出的 1cm 金耳朵
    const colGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, fwH, 0.185)), M.gold);
    colGold.position.set(px + (px < 0 ? 0.16 : -0.16), fwH * 0.5, 0.045);
    frenchWindowGroup.add(rev, col, colGold);
  });
  const fwTransomBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fwW + 0.72, 0.26, 0.46)), M.porcelainTrim);
  fwTransomBar.position.set(0, fwH + 0.14, -0.10);
  const fwTransomGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fwW + 0.66, 0.046, 0.48)), M.gold);
  fwTransomGold.position.set(0, fwH + 0.02, -0.08);
  const fwArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(fwW * 0.42, 0.14, 10, 32, Math.PI)), M.porcelainTrim);
  fwArch.scale.set(1.18, 0.46, 1.0);
  fwArch.position.set(0, fwH + 0.18, -0.02);
  const fwArchGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(fwW * 0.39, 0.038, 8, 32, Math.PI)), M.gold);
  fwArchGold.scale.set(1.18, 0.46, 1.0);
  fwArchGold.position.set(0, fwH + 0.18, 0.05);
  frenchWindowGroup.add(fwTransomBar, fwTransomGold, fwArch, fwArchGold);

  // 高清低反光通透玻璃（严控自发光与透明雾度，绝不将窗外花园烧成惨白灯箱！）
  const frenchGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff,
    emissive: 0xffe8c2,
    emissiveIntensity: 0.04,
    roughness: 0.06,
    metalness: 0.04,
    transparent: true,
    opacity: 0.07,
    depthWrite: false,
  }));
  const glassPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(fwW - 0.15, fwH)), frenchGlassMat);
  glassPane.position.set(0, fwH * 0.5, -0.14);
  frenchWindowGroup.add(glassPane);

  // 真 3D 法式三扇落地门金色雕花铁艺窗格（全连续实接竖棂与横棂，彻底删除悬空孤立金环！）
  const mullionXs = [-fwW * 0.5, -fwW / 6, fwW / 6, fwW * 0.5];
  mullionXs.forEach((mx) => {
    const vbar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, fwH, 0.16)), M.gold);
    vbar.position.set(mx, fwH * 0.5, -0.08);
    frenchWindowGroup.add(vbar);
  });
  [0.24, 1.38, 2.58, 3.78, fwH - 0.08].forEach((my) => {
    const hbar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fwW, 0.075, 0.14)), M.gold);
    hbar.position.set(0, my, -0.08);
    frenchWindowGroup.add(hbar);
  });
  [-fwW / 3, 0, fwW / 3].forEach((cx) => {
    const thinV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, fwH, 0.10)), M.brass);
    thinV.position.set(cx, fwH * 0.5, -0.08);
    // 顶部与横棂/竖棂稳固相接的法式小拱楣金棂（非悬空圆环！）
    const subArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(fwW / 6 - 0.06, 0.022, 6, 20, Math.PI)), M.gold);
    subArch.scale.set(1.0, 0.58, 1.0);
    subArch.position.set(cx, 3.78, -0.06);
    frenchWindowGroup.add(thinV, subArch);
  });
  [-0.14, 0.14].forEach((hx) => {
    const h = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 8)), M.gold);
    h.position.set(hx, 1.24, 0.04);
    frenchWindowGroup.add(h);
  });
  // 精确数学贴合椭圆拱顶的 5 根加粗高光放射金棂 (0.058m) + 中心太阳半轮花座 + 内层半椭圆装饰金环
  const fanlightGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffe49a,
    emissive: 0x6b4b12,
    emissiveIntensity: 0.24,
    roughness: 0.24,
    metalness: 0.76,
  }));
  const archRx = fwW * 0.39 * 1.18;
  const archRy = fwW * 0.39 * 0.46;
  const archCy = fwH + 0.18;
  for (let i = 1; i <= 5; i++) {
    const a = (i / 6) * Math.PI;
    const ex = Math.cos(a) * archRx;
    const ey = Math.sin(a) * archRy;
    const spLen = Math.hypot(ex, ey);
    const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.058, spLen, 0.095)), fanlightGoldMat);
    spoke.position.set(ex * 0.5, archCy + ey * 0.5, -0.01);
    spoke.rotation.z = Math.atan2(-ex, ey);
    frenchWindowGroup.add(spoke);
  }
  const fwInnerArchGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(fwW * 0.39 * 0.48, 0.034, 8, 28, Math.PI)), fanlightGoldMat);
  fwInnerArchGold.scale.set(1.18, 0.46, 1.0);
  fwInnerArchGold.position.set(0, archCy, 0.01);
  const fwArchHubRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.27, 0.038, 10, 24, Math.PI)), fanlightGoldMat);
  fwArchHubRim.position.set(0, archCy + 0.02, 0.01);
  const fwArchHubDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.27, 24, 0, Math.PI)), fanlightGoldMat);
  fwArchHubDisc.position.set(0, archCy + 0.02, 0.01);
  frenchWindowGroup.add(fwInnerArchGold, fwArchHubRim, fwArchHubDisc);

  // 出口「雪瓷玫瑰花园」轻量化门侧立式精雕透明动漫铭牌（plaque_garden_rose，零方框底板、稳托于鎏金立杆之上！）
  const gardenPlaqueStand = new THREE.Group();
  gardenPlaqueStand.position.set(-1.52, 0, BACK_Z + 0.56);
  const gpBase = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.0], [0.18, 0.0], [0.16, 0.04], [0.09, 0.09], [0.032, 0.15],
  ], 18), M.porcelainTrim);
  const gpGoldCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.012, 8, 18)), M.gold);
  gpGoldCollar.rotation.x = Math.PI * 0.5;
  gpGoldCollar.position.y = 0.085;
  const gpStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.026, 1.24, 12)), M.gold);
  gpStem.position.y = 0.77;
  const gpKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.038, 12, 10)), M.sculptGold);
  gpKnob.position.y = 1.39;
  const gpSupportBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8)), M.sculptGold);
  gpSupportBar.rotation.z = Math.PI * 0.5;
  gpSupportBar.position.set(0, 1.40, -0.012);
  const gardenPlaque = createDoorPlaque('雪瓷玫瑰花园', '', {
    textureKey: 'plaque_garden_rose',
    width: 1.26,
    height: 0.63,
    withShadow: false,
    doubleSide: true,
  });
  gardenPlaque.position.set(0, 1.69, 0.015);
  gardenPlaqueStand.add(gpBase, gpGoldCollar, gpStem, gpKnob, gpSupportBar, gardenPlaque);
  group.add(gardenPlaqueStand);

  // ===========================================================================
  // 阶段二：再精细化 (Refine) — 多褶波浪天鹅绒帷幔、壁炉茶歇区、点心塔、竖琴与留声机
  // ===========================================================================

  // 1. 下移至水平窗楣下方 (y = 5.08) 的纤巧凡尔赛鎏金罗马杆与外拉绯红天鹅绒双层帷幔
  //    彻底移除拦腰切穿大拱窗的厚重窗帘盒，让上方完整半圆扇形拱窗与 5 根放射金棂 100% 无损绽放！
  const CURTAIN_LOCAL_Z = 0.60; // 世界 z = -4.55，领先窗框(<= -5.01)与内纱帘(-4.88) >= 0.22m，零穿模！
  const CURTAIN_ROD_Y = fwH - 0.02; // 5.08，紧贴水平窗楣 fwTransomBar 下沿，绝不遮挡半圆拱窗！
  const curtainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, fwW + 0.96, 14)), M.sculptGold);
  curtainRod.rotation.z = Math.PI * 0.5;
  curtainRod.position.set(0, CURTAIN_ROD_Y, CURTAIN_LOCAL_Z);
  frenchWindowGroup.add(curtainRod);

  const rodFinGeo = makeLatheGeo([
    [0.016, 0.0], [0.070, 0.038], [0.054, 0.085], [0.082, 0.140], [0.028, 0.195], [0.006, 0.240],
  ], 16);
  const rodRingGeo = tracker.geo(new THREE.TorusGeometry(0.056, 0.011, 8, 16));
  [-1, 1].forEach((s) => {
    const finial = new THREE.Mesh(rodFinGeo, M.sculptGold);
    finial.rotation.z = -s * Math.PI * 0.5;
    // 罗马杆半长 3.63 + 精致杆头起于 3.61 延伸 0.24 -> 尖端精确止于 ±3.85 (<= 3.88)，零越界右方油画！
    finial.position.set(s * (fwW * 0.5 + 0.46), CURTAIN_ROD_Y, CURTAIN_LOCAL_Z);
    // 鎏金墙面固定托架连接门柱与罗马杆
    const bracketX = s * (fwW * 0.5 + 0.26);
    const brkArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, CURTAIN_LOCAL_Z - 0.08, 10)), M.sculptGold);
    brkArm.rotation.x = Math.PI * 0.5;
    brkArm.position.set(bracketX, CURTAIN_ROD_Y, (CURTAIN_LOCAL_Z + 0.08) * 0.5);
    const brkPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.074, 0.032, 14)), M.sculptGold);
    brkPlate.rotation.x = Math.PI * 0.5;
    brkPlate.position.set(bracketX, CURTAIN_ROD_Y, 0.09);
    const brkCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.048, 0.013, 8, 16)), M.sculptGold);
    brkCollar.rotation.y = Math.PI * 0.5;
    brkCollar.position.set(bracketX, CURTAIN_ROD_Y, CURTAIN_LOCAL_Z);
    frenchWindowGroup.add(finial, brkArm, brkPlate, brkCollar);

    // 两侧精致鎏金窗帘挂环（10 枚/侧，紧密套在 7.26m 罗马杆身上直挂多褶绯红丝绒窗帘）
    for (let ri = 0; ri < 10; ri++) {
      const rx = s * (fwW * 0.5 - 0.54 + ri * 0.112);
      const ring = new THREE.Mesh(rodRingGeo, M.sculptGold);
      ring.rotation.y = Math.PI * 0.5;
      ring.position.set(rx, CURTAIN_ROD_Y - 0.01, CURTAIN_LOCAL_Z);
      frenchWindowGroup.add(ring);
    }
  });

  const tasselHeadGeo = makeLatheGeo([
    [0.012, 0.0], [0.048, 0.032], [0.056, 0.065], [0.032, 0.105], [0.044, 0.14], [0.018, 0.17], [0.005, 0.19],
  ], 14);
  const tasselStrandGeo = tracker.geo(new THREE.CylinderGeometry(0.0055, 0.0085, 0.22, 6));
  const swayCurtains = [];
  [-1, 1].forEach((side) => {
    const cg = new THREE.Group();
    cg.position.set(side * (fwW * 0.5 - 0.03), CURTAIN_ROD_Y, CURTAIN_LOCAL_Z);
    // 多褶波浪绯红天鹅绒外帘（精控 foldDepth=0.105 确保背褶仍严格在窗框与薄纱之前 >= 0.22m！）
    const velvetDrapeGeo = makePleatedCurtainGeo(1.08, CURTAIN_ROD_Y - 0.02, {
      pleats: 7, foldDepth: 0.105, side, tieBackY: 0.56, pinch: 0.42,
    });
    const velvetDrape = new THREE.Mesh(velvetDrapeGeo, M.velvetRed);
    velvetDrape.castShadow = true;
    cg.add(velvetDrape);

    // 内层柔和薄纱帘（严格退至 local z = -0.34，绝对不捅穿绯红外帘！）
    const sheerGeo = makePleatedCurtainGeo(1.05, CURTAIN_ROD_Y - 0.08, {
      pleats: 6, foldDepth: 0.045, side, tieBackY: 0.56, pinch: 0.14,
    });
    const sheerMesh = new THREE.Mesh(sheerGeo, M.sheerCurtain);
    sheerMesh.position.set(-side * 0.36, -0.04, -0.34);
    cg.add(sheerMesh);

    // 自然双股编织流苏金穗系带 + 静态锚固于 ±3.45 壁柱面的雕花挂钩花座 + 散开多股金丝流苏穗（零浮空、不随帘摆）
    const tieY = -CURTAIN_ROD_Y * 0.56;
    const rosetteWorldY = CURTAIN_ROD_Y + tieY + 0.04;
    const wallRosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.075, 0.036, 14)), M.gold);
    wallRosette.rotation.x = Math.PI * 0.5;
    wallRosette.position.set(side * 3.45, rosetteWorldY, 0.25);
    const rosetteStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.08, 10)), M.sculptGold);
    rosetteStem.rotation.x = Math.PI * 0.5;
    rosetteStem.position.set(side * 3.45, rosetteWorldY, 0.21);
    frenchWindowGroup.add(wallRosette, rosetteStem);

    for (let st = 0; st < 2; st++) {
      const zOff = st === 0 ? 0.0 : 0.022;
      const yOff = st === 0 ? 0.0 : -0.026;
      const cordCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.33, tieY + 0.04 + yOff, -0.35),
        new THREE.Vector3(side * 0.38, tieY - 0.02 + yOff, 0.06 + zOff),
        new THREE.Vector3(side * 0.10, tieY - 0.10 + yOff, 0.21 + zOff),
        new THREE.Vector3(-side * 0.14, tieY - 0.04 + yOff, 0.15 + zOff),
      ]);
      cg.add(new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(cordCurve, 18, 0.015, 7, false)),
        st === 0 ? M.gold : M.velvetRed
      ));
    }

    // 编织金穗流苏挂坠（主穗 + 偏垂副穗，每穗由雕花丝缠球冠与 8 股自然垂丝构成）
    [
      { x: -side * 0.12, y: tieY - 0.06, z: 0.16, sc: 1.0, tilt: side * 0.08 },
      { x: -side * 0.02, y: tieY - 0.13, z: 0.19, sc: 0.78, tilt: -side * 0.06 },
    ].forEach((ts) => {
      const tg = new THREE.Group();
      tg.position.set(ts.x, ts.y, ts.z);
      tg.rotation.z = ts.tilt;
      tg.scale.setScalar(ts.sc);
      const cordDrop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.12, 6)), M.gold);
      cordDrop.position.y = -0.06;
      const head = new THREE.Mesh(tasselHeadGeo, M.gold);
      head.position.y = -0.25;
      tg.add(cordDrop, head);
      for (let fi = 0; fi < 8; fi++) {
        const fa = (fi / 8) * Math.PI * 2;
        const strand = new THREE.Mesh(tasselStrandGeo, fi % 2 === 0 ? M.gold : M.brass);
        strand.position.set(Math.cos(fa) * 0.032, -0.34, Math.sin(fa) * 0.032);
        strand.rotation.z = -Math.cos(fa) * 0.12;
        strand.rotation.x = Math.sin(fa) * 0.12;
        tg.add(strand);
      }
      cg.add(tg);
    });
    frenchWindowGroup.add(cg);
    swayCurtains.push({ obj: cg, side });
  });

  // 2. 华丽水晶枝形吊灯（适度上提至 y=5.95、微收半径至 1.30，让出后方椭圆大拱窗太阳半轮与 5 根放射金棂！）
  const chandelier = H.createChandelier(tracker, { radius: 1.30, candles: 10, withLight: true });
  chandelier.group.position.set(0, 5.95, -0.45);
  // 连续垂直金色细链与水晶珠串，从吊灯中心铜座向下连续收束至切面水滴棱镜
  const finialStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.018, 0.18, 10)), M.gold);
  finialStem.position.y = -0.62;
  const finialCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.060, 0.012, 8, 16)), M.gold);
  finialCollar.rotation.x = Math.PI * 0.5;
  finialCollar.position.y = -0.70;
  const teardropGeo = makeLatheGeo([
    [0.004, -0.20], [0.034, -0.15], [0.074, -0.075], [0.064, -0.015], [0.024, 0.035], [0.004, 0.05],
  ], 10);
  const teardropPrism = new THREE.Mesh(teardropGeo, M.crystal);
  teardropPrism.position.y = -0.74;
  chandelier.group.add(finialStem, finialCollar, teardropPrism);

  // 8 条从外环连续垂弧收束至中心底冠的水晶珠链（同步贴合 1.30 新半径，零硬边八面体）
  const beadSmallGeo = makeLatheGeo([
    [0.003, -0.026], [0.017, -0.011], [0.022, 0.0], [0.015, 0.015], [0.003, 0.026],
  ], 10);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 1.28, -0.04, sa * 1.28),
      new THREE.Vector3(ca * 0.84, -0.38, sa * 0.84),
      new THREE.Vector3(ca * 0.38, -0.59, sa * 0.38),
      new THREE.Vector3(ca * 0.055, -0.68, sa * 0.055),
    ]);
    chandelier.group.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(chainCurve, 14, 0.0045, 5, false)), M.gold));
    for (let b = 1; b <= 5; b++) {
      const pt = chainCurve.getPoint(b / 6);
      const bd = new THREE.Mesh(beadSmallGeo, M.crystal);
      bd.position.copy(pt);
      bd.scale.set(0.85, 1.32, 0.85);
      chandelier.group.add(bd);
    }
  }
  group.add(chandelier.group);

  // 3. 左侧核心壁炉区 (X = -5.4, Z = -4.7)
  const fireplace = H.createFireplace(tracker, { width: 3.05, height: 2.52, color: 0xeef2f8 });
  fireplace.group.position.set(-5.4, 0, -4.7);
  // 升级壁炉本体壁柱、涡卷托架与线脚为纯净 carvedMarble，杜绝方石砖缝法线
  if (carvedMarbleTex || carvedMarbleNorm) {
    fireplace.group.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const mat = obj.material;
      if (
        mat.isMeshStandardMaterial &&
        !mat.map &&
        !mat.transparent &&
        !(mat.emissiveIntensity > 0) &&
        (mat.metalness || 0) < 0.2 &&
        mat.color &&
        mat.color.r > 0.7 &&
        mat.color.g > 0.7 &&
        mat.color.b > 0.7
      ) {
        if (carvedMarbleTex) mat.map = carvedMarbleTex;
        if (carvedMarbleNorm) {
          mat.normalMap = carvedMarbleNorm;
          if (mat.normalScale && typeof mat.normalScale.set === 'function') mat.normalScale.set(0.30, 0.30);
        }
        if (carvedMarbleRough) mat.roughnessMap = carvedMarbleRough;
        mat.needsUpdate = true;
      }
    });
  }
  group.add(fireplace.group);

  // 壁炉精雕雪瓷扩展装饰：无穿模大理石外护边、金饰浮雕、细鎏金铁艺卷草三折屏风、古典弧形奥布松壁炉毯与火钳架
  const fenderCurbFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.64, 0.068, 0.10)), M.porcelainTrim);
  fenderCurbFront.position.set(-5.4, 0.034, -3.76);
  const fenderGoldRail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 3.58, 10)), M.gold);
  fenderGoldRail.rotation.z = Math.PI * 0.5;
  fenderGoldRail.position.set(-5.4, 0.095, -3.76);
  // 精贴 midMold/topSlab 交界的纤细鎏金压线（零穿层），彻底删除遮挡原生贵族盾徽的多余金环 mantelFrieze！
  const mantelGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.44, 0.022, 1.08)), M.gold);
  mantelGoldTrim.position.set(-5.4, 2.474, -4.60);
  group.add(fenderCurbFront, fenderGoldRail, mantelGoldTrim);

  // 细鎏金铁艺卷草外框三折欧式壁炉屏风（中心拱形主扇 + 左右折翼 + 细密防火星铜丝菱格网，零灰玻璃块！）
  const { tex: screenMeshTex } = makeCanvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = 'rgba(26,20,16,0.14)';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(42,32,22,0.72)';
    c.lineWidth = 1.6;
    const step = 12;
    for (let d = -h; d < w + h; d += step) {
      c.beginPath(); c.moveTo(d, 0); c.lineTo(d + h, h); c.stroke();
      c.beginPath(); c.moveTo(d, 0); c.lineTo(d - h, h); c.stroke();
    }
    c.strokeStyle = 'rgba(218,180,96,0.34)';
    c.lineWidth = 2.0;
    c.strokeRect(4, 4, w - 8, h - 8);
  });
  const screenMeshMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: screenMeshTex,
    transparent: true,
    opacity: 0.76,
    roughness: 0.45,
    metalness: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const darkBronzeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2c1d, roughness: 0.36, metalness: 0.86 }));

  function buildSparkScreenPanel(pw, ph, arched = false) {
    const pg = new THREE.Group();
    const tubeR = 0.016;
    // 左右竖框与底框
    const sideH = arched ? ph - 0.16 : ph;
    [-pw * 0.5, pw * 0.5].forEach((sx) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tubeR, tubeR, sideH, 8)), M.gold);
      post.position.set(sx, sideH * 0.5, 0);
      pg.add(post);
    });
    const botBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tubeR, tubeR, pw, 8)), M.gold);
    botBar.rotation.z = Math.PI * 0.5;
    pg.add(botBar);
    if (arched) {
      const topArc = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-pw * 0.5, sideH, 0),
        new THREE.Vector3(0, ph + 0.14, 0),
        new THREE.Vector3(pw * 0.5, sideH, 0)
      );
      pg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(topArc, 18, tubeR * 1.15, 8, false)), M.gold));
      const crestOrb = buildTurnedFinial(0.75, M.sculptGold);
      crestOrb.position.set(0, ph + 0.05, 0);
      pg.add(crestOrb);
      // 拱形铁艺卷草 S 纹
      for (const s of [-1, 1]) {
        const sc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.05, ph - 0.04, 0.008),
          new THREE.Vector3(s * pw * 0.22, ph - 0.16, 0.008),
          new THREE.Vector3(s * pw * 0.36, ph - 0.24, 0.008),
          new THREE.Vector3(s * pw * 0.44, ph - 0.36, 0.008),
        ]);
        pg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sc, 14, 0.009, 6, false)), M.gold));
      }
      // 底部对称卷草装饰
      for (const s of [-1, 1]) {
        const bc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.06, 0.06, 0.008),
          new THREE.Vector3(s * pw * 0.24, 0.18, 0.008),
          new THREE.Vector3(s * pw * 0.42, 0.09, 0.008),
        ]);
        pg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bc, 12, 0.009, 6, false)), darkBronzeMat));
      }
      // 拱形防火星铜丝纱网
      const archShape = new THREE.Shape();
      archShape.moveTo(-pw * 0.48, 0.01);
      archShape.lineTo(-pw * 0.48, sideH);
      archShape.quadraticCurveTo(0, ph + 0.12, pw * 0.48, sideH);
      archShape.lineTo(pw * 0.48, 0.01);
      archShape.closePath();
      const meshPane = new THREE.Mesh(tracker.geo(new THREE.ShapeGeometry(archShape, 16)), screenMeshMat);
      pg.add(meshPane);
    } else {
      const topBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tubeR, tubeR, pw, 8)), M.gold);
      topBar.rotation.z = Math.PI * 0.5;
      topBar.position.y = ph;
      const diagS = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-pw * 0.36, 0.10, 0.008),
        new THREE.Vector3(0, ph * 0.5, 0.008),
        new THREE.Vector3(pw * 0.36, ph - 0.10, 0.008),
      ]);
      pg.add(topBar, new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(diagS, 12, 0.008, 6, false)), M.gold));
      const meshPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(pw - 0.03, ph - 0.02)), screenMeshMat);
      meshPane.position.y = ph * 0.5;
      pg.add(meshPane);
    }
    return pg;
  }

  const triFoldScreen = new THREE.Group();
  triFoldScreen.position.set(-5.4, 0.135, -3.96);
  const centerPanel = buildSparkScreenPanel(1.16, 0.94, true);
  triFoldScreen.add(centerPanel);
  const hingeGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 8));
  [-1, 1].forEach((s) => {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(s * 0.59, 0, 0);
    wingPivot.rotation.y = -s * 0.56;
    const wing = buildSparkScreenPanel(0.46, 0.80, false);
    wing.position.x = s * 0.23;
    wingPivot.add(wing);
    [0.20, 0.62].forEach((hy) => {
      const hg = new THREE.Mesh(hingeGeo, M.brass);
      hg.position.set(s * 0.59, hy, 0);
      triFoldScreen.add(hg);
    });
    // 卷足铜脚稳落炉台
    const foot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 8, 8)), M.gold);
    foot.scale.set(1.2, 0.7, 1.5);
    foot.position.set(s * 0.59, -0.01, 0.04);
    triFoldScreen.add(wingPivot, foot);
  });
  group.add(triFoldScreen);

  // 壁炉前古典弧形奥布松织锦壁炉毯（精致雕花织纹 + 立体包边厚度 + 金丝穗边，彻底告别灰泥巴椭圆垫！）
  const { tex: hearthRugTex } = makeCanvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#efe5d2';
    c.fillRect(0, 0, w, h);
    // 细腻编织经纬底纹
    c.fillStyle = 'rgba(130,104,76,0.08)';
    for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 6) c.fillRect(x, 0, 1, h);
    // 皇家酒红与海军蓝古典外边框
    c.strokeStyle = '#7c2233';
    c.lineWidth = 22;
    c.beginPath();
    c.ellipse(w * 0.5, 22, w * 0.45, h * 0.84, 0, 0, Math.PI);
    c.stroke();
    c.strokeStyle = '#d4aa52';
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(w * 0.5, 22, w * 0.40, h * 0.74, 0, 0, Math.PI);
    c.stroke();
    c.strokeStyle = '#243c6c';
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(w * 0.5, 22, w * 0.48, h * 0.90, 0, 0, Math.PI);
    c.stroke();
    // 中心奥布松玫瑰卷草勋章
    const cx = w * 0.5, cy = h * 0.44;
    c.fillStyle = 'rgba(36,60,108,0.16)';
    c.beginPath(); c.ellipse(cx, cy, 88, 44, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#c89b3c';
    c.lineWidth = 3;
    c.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.fillStyle = i % 2 === 0 ? '#9e2a3f' : '#d6ab54';
      c.beginPath();
      c.ellipse(cx + Math.cos(a) * 34, cy + Math.sin(a) * 18, 12, 7, a, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#fff9ee';
    c.beginPath(); c.arc(cx, cy, 10, 0, Math.PI * 2); c.fill();
  });
  const hearthRugMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: hearthRugTex,
    normalMap: woolPileNorm,
    normalScale: new THREE.Vector2(0.14, 0.14),
    roughness: 0.92,
    metalness: 0.02,
  }));

  const dRugShape = new THREE.Shape();
  dRugShape.moveTo(-1.42, 0);
  dRugShape.lineTo(1.42, 0);
  dRugShape.absellipse(0, 0, 1.42, 0.86, 0, Math.PI, false, 0);
  dRugShape.closePath();
  const hearthRugGeo = tracker.geo(new THREE.ExtrudeGeometry(dRugShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 32,
  }));
  hearthRugGeo.rotateX(Math.PI * 0.5);
  // 规范平面 UV 映射使奥布松弧形花纹居中饱满（Z 半径 0.86m，止于 z = -3.25，与中央地毯 z = -3.20 零叠压）
  {
    const rPos = hearthRugGeo.attributes.position;
    const rUv = hearthRugGeo.attributes.uv;
    for (let i = 0; i < rPos.count; i++) {
      rUv.setXY(i, (rPos.getX(i) + 1.44) / 2.88, (rPos.getZ(i) + 0.02) / 0.90);
    }
    rUv.needsUpdate = true;
  }
  const hearthRug = new THREE.Mesh(hearthRugGeo, hearthRugMat);
  hearthRug.position.set(-5.4, 0.016, -4.11);
  hearthRug.receiveShadow = true;
  // 弧形外缘精致金丝滚边（严格收于 z <= -3.245，与中央绯红大地毯零叠压）
  const rugTrimPts = [];
  for (let ti = 0; ti <= 24; ti++) {
    const a = (ti / 24) * Math.PI;
    rugTrimPts.push(new THREE.Vector3(-5.4 + Math.cos(a) * 1.43, 0.015, -4.11 + Math.sin(a) * 0.865));
  }
  const hearthRugBraid = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rugTrimPts), 32, 0.009, 6, false)),
    M.gold
  );
  group.add(hearthRug, hearthRugBraid);

  const toolStand = new THREE.Group();
  toolStand.position.set(-3.75, 0, -4.15);
  const tsBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.20, 0.07, 14)), M.brass);
  tsBase.position.y = 0.035;
  const tsPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 0.96, 8)), M.brass);
  tsPole.position.y = 0.51;
  const tsRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.018, 8, 16)), M.gold);
  tsRing.position.y = 0.96;
  toolStand.add(tsBase, tsPole, tsRing);
  const toolGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.76, 6));
  [-0.07, 0.0, 0.07].forEach((tx, idx) => {
    const tool = new THREE.Mesh(toolGeo, M.brass);
    tool.position.set(tx, 0.46, idx === 1 ? 0.05 : -0.04);
    toolStand.add(tool);
  });
  group.add(toolStand);

  // 壁炉台面（Y = 2.65）陈设：洛可可小提琴束腰鎏金座钟、车花曲臂黄铜烛台、双瓷玫瑰花瓶
  const mantelY = 2.65;
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-5.4, mantelY, -4.55);
  // 洛可可阶梯雕花底座 + 四只卷狮铜足
  const clockPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.065, 0.30)), M.gold);
  clockPlinth.position.y = 0.055;
  [[-0.31, 0.12], [0.31, 0.12], [-0.31, -0.12], [0.31, -0.12]].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 10, 8)), M.brass);
    foot.scale.set(1.2, 0.82, 1.2);
    foot.position.set(fx, 0.024, fz);
    clockGroup.add(foot);
  });
  // S 曲线提琴束腰洛可可钟壳（ExtrudeGeometry 优雅弧身，零方盒子！）
  const clockBodyShape = new THREE.Shape();
  clockBodyShape.moveTo(-0.27, 0.08);
  clockBodyShape.bezierCurveTo(-0.29, 0.24, -0.19, 0.32, -0.22, 0.46);
  clockBodyShape.bezierCurveTo(-0.24, 0.60, -0.12, 0.72, 0, 0.74);
  clockBodyShape.bezierCurveTo(0.12, 0.72, 0.24, 0.60, 0.22, 0.46);
  clockBodyShape.bezierCurveTo(0.19, 0.32, 0.29, 0.24, 0.27, 0.08);
  clockBodyShape.closePath();
  const clockCaseGeo = tracker.geo(new THREE.ExtrudeGeometry(clockBodyShape, {
    depth: 0.20,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3,
    curveSegments: 20,
  }));
  clockCaseGeo.translate(0, 0, -0.10);
  const clockCase = new THREE.Mesh(clockCaseGeo, M.gold);
  // 侧翼对称卷草金饰 + 顶冠车花宝珠（总高 0.86m，绝不与上方公爵肖像重叠）
  for (const s of [-1, 1]) {
    const vol = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.016, 8, 16, Math.PI * 1.45)), M.brass);
    vol.position.set(s * 0.26, 0.22, 0.02);
    vol.rotation.z = s * 0.7;
    clockGroup.add(vol);
  }
  const clockFinial = new THREE.Mesh(makeLatheGeo([[0.004, 0], [0.042, 0.025], [0.022, 0.068], [0.034, 0.095], [0.005, 0.13]], 12), M.gold);
  clockFinial.position.y = 0.74;
  const clockBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.022, 10, 28)), M.brass);
  clockBezel.position.set(0, 0.43, 0.125);
  const dialMat = tracker.mat(new THREE.MeshStandardMaterial({ map: worldTex.clockFace(), roughness: 0.22 }));
  const dial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.178, 28)), dialMat);
  dial.position.set(0, 0.43, 0.130);
  const clockGlass = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.18, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.22)),
    tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, clearcoat: 1.0, transparent: true, opacity: 0.22, depthWrite: false }))
  );
  clockGlass.rotation.x = Math.PI * 0.5;
  clockGlass.position.set(0, 0.43, 0.01);
  // 正确绕表心旋转的鎏金剑形指针
  const handHGeo = tracker.geo(new THREE.BoxGeometry(0.016, 0.095, 0.008));
  handHGeo.translate(0, 0.036, 0);
  const clockHandH = new THREE.Mesh(handHGeo, M.mahogany);
  clockHandH.position.set(0, 0.43, 0.138);
  const handMGeo = tracker.geo(new THREE.BoxGeometry(0.011, 0.135, 0.008));
  handMGeo.translate(0, 0.052, 0);
  const clockHandM = new THREE.Mesh(handMGeo, M.mahogany);
  clockHandM.position.set(0, 0.43, 0.144);
  const centerPin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 8, 8)), M.gold);
  centerPin.position.set(0, 0.43, 0.148);
  clockGroup.add(clockPlinth, clockCase, clockFinial, clockBezel, dial, clockGlass, clockHandH, clockHandM, centerPin);
  group.add(clockGroup);

  // 壁炉双支车花曲臂黄铜烛台 + 双瓷多瓣玫瑰花瓶
  const mantelFlames = [];
  const candleFlameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe28a }));
  const candleHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffcf70,
    transparent: true,
    opacity: 0.52,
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
      halo.scale.set(0.42, 0.42, 1);
      cg.add(bobeche, wax, fl, halo);
      mantelFlames.push(fl);
    });
    group.add(cg);
  });

  // 车花描金骨瓷花瓶 + 真实多瓣雕塑绯红粉白玫瑰花束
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
      vg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stC, 8, 0.0052, 5, false)), hedgeMat));
      const rose = buildSculptedRoseHead((r + idx) % 2 === 0 ? roseBloomMat : blushBloomMat, 0.85);
      rose.position.set(Math.cos(a) * rad, hy, Math.sin(a) * rad);
      rose.rotation.set(Math.sin(a) * 0.32, a, -Math.cos(a) * 0.32);
      vg.add(rose);
    }
    group.add(vg);
  });

  // 壁炉上方：维斯特利亚公爵博物馆级油画肖像 — 显式绑定 worldTex.artTexture('portrait_duke_1') + oil_canvas_n 法线
  // 精准 2:3 竖幅比例（1.44×2.04），独立墙座画灯高挂于画框冠徽上方，绝不穿插画框边缘！
  const paintingGroup = new THREE.Group();
  paintingGroup.position.set(-5.4, 5.02, BACK_Z + 0.14);
  const outerFrame = new THREE.Mesh(makeBeveledFrameGeo(1.92, 2.52, 0.16, 0.075, 0.028), M.gold);
  const innerMatting = new THREE.Mesh(makeBeveledFrameGeo(1.62, 2.22, 0.06, 0.036, 0.012), M.velvetCream);
  innerMatting.position.z = 0.024;
  const pTopCrest = buildRococoCrest(1.18, M.sculptGold);
  pTopCrest.position.set(0, 1.32, 0.082);
  for (const s of [-1, 1]) {
    const pVol = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.105, 0.026, 8, 16, Math.PI * 1.4)), M.gold);
    pVol.position.set(s * 0.24, 1.28, 0.078);
    pVol.rotation.z = s * 0.65;
    paintingGroup.add(pVol);
  }
  [[-0.86, -1.16], [0.86, -1.16], [-0.86, 1.16], [0.86, 1.16]].forEach(([rx, ry]) => {
    const r = new THREE.Mesh(bossPinGeo, M.gold);
    r.scale.setScalar(1.85);
    r.position.set(rx, ry, 0.108);
    paintingGroup.add(r);
  });
  const dukePortraitTex = worldTex?.artTexture?.('portrait_duke_1') || worldTex.portraitCanvas(1);
  const dukeNormalMap = dukePortraitTex?.userData?.normalMap || worldTex?.normals?.tapestry || null;
  const canvasMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: dukePortraitTex,
    normalMap: dukeNormalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    color: 0xffffff,
    emissive: 0x261a10,
    emissiveIntensity: 0.12,
    roughness: 0.42,
    metalness: 0.04,
  }));
  const artPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.50, 2.10)), canvasMat);
  artPlane.position.z = 0.032;

  // 独立墙座画廊壁灯（底座稳落于画框冠徽上方 y=1.54，绝不与画框边缘穿插！）
  const lampMountPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 0.038, 16)), M.brass);
  lampMountPlate.rotation.x = Math.PI * 0.5;
  lampMountPlate.position.set(0, 1.56, 0.015);
  const picLampHood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.034, 0.88, 12, 1, false, 0, Math.PI * 1.35)), M.gold);
  picLampHood.rotation.z = Math.PI * 0.5;
  picLampHood.rotation.x = -0.55;
  picLampHood.position.set(0, 1.52, 0.40);
  const picLampBulbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff6dc,
    emissive: 0xffd584,
    emissiveIntensity: 1.45,
    roughness: 0.2,
  }));
  const picLampBulb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.78, 8)), picLampBulbMat);
  picLampBulb.rotation.z = Math.PI * 0.5;
  picLampBulb.position.set(0, 1.505, 0.388);
  [-0.24, 0.24].forEach((ax) => {
    const ac = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ax * 0.28, 1.56, 0.03),
      new THREE.Vector3(ax, 1.62, 0.20),
      new THREE.Vector3(ax, 1.54, 0.39),
    ]);
    paintingGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ac, 12, 0.013, 7, false)), M.brass));
  });
  const picGalleryGlow = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffe2a8,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  picGalleryGlow.position.set(0, 1.24, 0.26);
  picGalleryGlow.scale.set(1.65, 0.95, 1);
  paintingGroup.add(outerFrame, innerMatting, pTopCrest, artPlane, lampMountPlate, picLampHood, picLampBulb, picGalleryGlow);
  group.add(paintingGroup);

  // 4. 中央茶歇会客区（高细分路易十五圆润拉扣软包三姐妹沙发 + 外卷欧式弧形扶手 + 雕花弯脚 + 饱满鼓包抱枕 + 拉扣雕花脚凳）
  // 雕花 S 型路易十五弯脚（Cabriole leg）生成器
  function buildCabrioleLeg(height = 0.36, outX = 0.055, outZ = 0.055) {
    const lg = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, height, 0),
      new THREE.Vector3(outX * 1.15, height * 0.74, outZ * 1.15),
      new THREE.Vector3(outX * 0.22, height * 0.34, outZ * 0.22),
      new THREE.Vector3(outX * 0.65, 0.035, outZ * 0.65),
    ]);
    const legTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 14, 0.032, 10, false)), M.gold);
    const kneeVolute = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 10, 8)), M.gold);
    kneeVolute.scale.set(1.1, 1.25, 1.1);
    kneeVolute.position.set(outX * 0.92, height * 0.78, outZ * 0.92);
    const sabot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 10, 8)), M.brass);
    sabot.scale.set(1.2, 0.68, 1.2);
    sabot.position.set(outX * 0.68, 0.022, outZ * 0.68);
    lg.add(legTube, kneeVolute, sabot);
    return lg;
  }

  // 高细分圆润饱满拉扣坐垫曲面（带菱格拉扣凹窝与软边圆角，彻底消灭直角纸箱！）
  function makePlumpCushionGeo(w, h, d, { segX = 18, segY = 8, segZ = 14, crown = 0.065, tufts = [] } = {}) {
    const geo = new THREE.BoxGeometry(w, h, d, segX, segY, segZ);
    const pos = geo.attributes.position;
    const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const nx = x / hw, ny = y / hh, nz = z / hd;
      // 超椭球圆角柔化边缘
      const rEdge = Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz));
      const rSph = Math.sqrt(nx * nx + ny * ny + nz * nz);
      const soft = rSph > 1e-4 ? (1.0 - 0.18 * Math.pow(Math.min(1, rSph / Math.max(1, rEdge) - 0.85), 2)) : 1.0;
      const edgeDropX = 1.0 - Math.pow(Math.abs(nx), 4.0);
      const edgeDropZ = 1.0 - Math.pow(Math.abs(nz), 4.0);
      const dome = edgeDropX * edgeDropZ;
      // 顶部鼓起与侧壁柔润外鼓
      const yLift = ny > 0 ? crown * dome * ny : -crown * 0.28 * dome * (-ny);
      const bulge = 1.0 + 0.045 * (1.0 - ny * ny);
      x *= bulge * soft;
      z *= bulge * soft;
      y = y * (0.86 + 0.14 * dome) + yLift;
      // 顶部拉扣凹窝
      if (ny > 0.25 && tufts.length > 0) {
        for (let t = 0; t < tufts.length; t++) {
          const dx = x - tufts[t][0], dz = z - tufts[t][1];
          const dist2 = dx * dx + dz * dz;
          y -= Math.exp(-dist2 / 0.0085) * 0.042 * ny;
        }
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 高细分柔软鼓包丝绒抱枕（真薄捏缝边 + 饱满羽绒中腹 + 自然重力微垂，彻底告别硬豆腐块感！）
  function makePlumpPillowGeo(w = 0.46, h = 0.42, t = 0.19) {
    const geo = new THREE.BoxGeometry(w, h, t, 20, 18, 8);
    const pos = geo.attributes.position;
    const hw = w * 0.5, hh = h * 0.5, ht = t * 0.5;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const nx = x / hw, ny = y / hh, nz = z / ht;
      const ex = Math.max(0, 1.0 - nx * nx);
      const ey = Math.max(0, 1.0 - ny * ny);
      const dome = Math.pow(ex * ey, 0.42);
      // 极薄捏合边缝 (~1cm) 柔滑过渡至饱满羽绒中腹
      const edgeT = 0.055;
      const zNew = nz * ht * (edgeT + (1.12 - edgeT) * dome)
        + Math.sin(nx * Math.PI) * Math.sin(ny * Math.PI) * 0.006;
      // 柔和收腰与四角自然微翘
      const cornerFlare = 1.0 + 0.065 * (nx * nx) * (ny * ny);
      const waistX = 1.0 - 0.055 * (1.0 - ny * ny);
      const waistY = 1.0 - 0.055 * (1.0 - nx * nx);
      const pinchX = x * waistX * cornerFlare;
      const pinchY = y * waistY * cornerFlare;
      const slumpZ = -ny * 0.014 * (1.0 - Math.abs(nx) * 0.4);
      pos.setXYZ(i, pinchX, pinchY, zNew + slumpZ);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 柔软抱枕 + 贴缝鎏金细滚边 + 四角小金穗构造器
  const pillowGeoShared = makePlumpPillowGeo(0.46, 0.42, 0.19);
  const pillowTasselGeo = tracker.geo(new THREE.SphereGeometry(0.019, 8, 8));
  function createTuftedPillow(mat) {
    const pg = new THREE.Group();
    const body = new THREE.Mesh(pillowGeoShared, mat);
    body.castShadow = true;
    pg.add(body);
    // 紧贴捏薄边缝的细腻金绳滚边
    const pipePts = [
      new THREE.Vector3(-0.238, -0.218, 0.008), new THREE.Vector3(0, -0.198, 0.012), new THREE.Vector3(0.238, -0.218, 0.008),
      new THREE.Vector3(0.216, 0, 0), new THREE.Vector3(0.238, 0.218, -0.008), new THREE.Vector3(0, 0.198, -0.012),
      new THREE.Vector3(-0.238, 0.218, -0.008), new THREE.Vector3(-0.216, 0, 0),
    ];
    pg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pipePts, true), 36, 0.008, 6, true)), M.gold));
    // 四角小金穗球
    [[-0.240, -0.220, 0.008], [0.240, -0.220, 0.008], [-0.240, 0.220, -0.008], [0.240, 0.220, -0.008]].forEach(([cx, cy, cz]) => {
      const ts = new THREE.Mesh(pillowTasselGeo, M.gold);
      ts.position.set(cx, cy, cz);
      pg.add(ts);
    });
    return pg;
  }

  const tuftBtnGeo = tracker.geo(new THREE.SphereGeometry(0.022, 8, 8));
  function buildVelvetSofa({ width = 3.15, fabricMat = M.velvetRed, isArmchair = false }) {
    const sg = new THREE.Group();
    const depth = isArmchair ? 1.04 : 1.12;
    const innerW = width - 0.36;

    // 1. 路易十五雕花弯脚（主沙发 6 脚，单人扶手椅 4 脚）
    const legXs = isArmchair ? [-width * 0.42, width * 0.42] : [-width * 0.44, 0, width * 0.44];
    legXs.forEach((lx) => {
      [-depth * 0.38, depth * 0.38].forEach((lz) => {
        const leg = buildCabrioleLeg(0.36, Math.sign(lx) * 0.055, Math.sign(lz) * 0.055);
        leg.position.set(lx, 0, lz);
        sg.add(leg);
      });
    });

    // 2. 雕花蛇形弧边镀金底座裙围 + 中央洛可可贝壳徽饰
    const apronShape = new THREE.Shape();
    const ahw = width * 0.48, ahd = depth * 0.48;
    apronShape.moveTo(-ahw + 0.14, -ahd);
    apronShape.lineTo(ahw - 0.14, -ahd);
    apronShape.quadraticCurveTo(ahw, -ahd, ahw, -ahd + 0.14);
    apronShape.lineTo(ahw, ahd - 0.14);
    apronShape.quadraticCurveTo(ahw, ahd, ahw - 0.14, ahd);
    apronShape.quadraticCurveTo(0, ahd + 0.08, -ahw + 0.14, ahd);
    apronShape.quadraticCurveTo(-ahw, ahd, -ahw, ahd - 0.14);
    apronShape.lineTo(-ahw, -ahd + 0.14);
    apronShape.quadraticCurveTo(-ahw, -ahd, -ahw + 0.14, -ahd);
    apronShape.closePath();
    const apronGeo = tracker.geo(new THREE.ExtrudeGeometry(apronShape, {
      depth: 0.12, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2, curveSegments: 16,
    }));
    apronGeo.rotateX(Math.PI * 0.5);
    const apron = new THREE.Mesh(apronGeo, M.gold);
    apron.position.y = 0.42;
    const apronBadge = buildRococoCrest(0.76, M.sculptGold);
    apronBadge.position.set(0, 0.36, ahd + 0.055);
    sg.add(apron, apronBadge);

    // 3. 高细分圆润分块拉扣软包坐垫（主沙发三姐妹独立 3 软垫，扶手椅丰厚单软垫）
    const seatCount = isArmchair ? 1 : 3;
    const cushionW = (innerW - (seatCount - 1) * 0.025) / seatCount;
    const seatD = depth - 0.20;
    const singleTufts = isArmchair
      ? [[-0.20, -0.10], [0.20, -0.10], [0, 0.12]]
      : [[-0.18, -0.06], [0.18, -0.06], [0, 0.14]];
    const seatGeo = makePlumpCushionGeo(cushionW, 0.26, seatD, {
      segX: 18, segY: 8, segZ: 14, crown: 0.068, tufts: singleTufts,
    });
    for (let si = 0; si < seatCount; si++) {
      const cx = (si - (seatCount - 1) * 0.5) * (cushionW + 0.025);
      const seatMesh = new THREE.Mesh(seatGeo, fabricMat);
      seatMesh.position.set(cx, 0.54, 0.05);
      seatMesh.castShadow = true;
      seatMesh.receiveShadow = true;
      sg.add(seatMesh);
      singleTufts.forEach(([tx, tz]) => {
        const btn = new THREE.Mesh(tuftBtnGeo, M.gold);
        btn.scale.set(1.0, 0.45, 1.0);
        btn.position.set(cx + tx, 0.675, 0.05 + tz);
        sg.add(btn);
      });
    }

    // 4. 优雅驼峰拱顶拉扣软包靠背（高细分微弧饱满靠背 + 菱格拉扣纽扣 + 连续巴洛克镀金雕花拱脊）
    const backW = width - 0.24;
    const backH = isArmchair ? 0.96 : 1.02;
    const backGeo = new THREE.BoxGeometry(backW, backH, 0.26, 26, 16, 6);
    const bPos = backGeo.attributes.position;
    const bTufts = [];
    const tCols = isArmchair ? 3 : 7;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < tCols; c++) {
        if ((r + c) % 2 !== 0) continue;
        const tx = ((c / Math.max(1, tCols - 1)) - 0.5) * (backW - 0.34);
        const ty = (r === 0 ? -0.16 : 0.18);
        bTufts.push([tx, ty]);
      }
    }
    for (let i = 0; i < bPos.count; i++) {
      let x = bPos.getX(i), y = bPos.getY(i), z = bPos.getZ(i);
      const nx = x / (backW * 0.5);
      const ny = y / (backH * 0.5);
      const nz = z / 0.13;
      // 路易十五优雅驼峰拱线（中央优雅隆起、两侧圆润下收）
      const camelLift = Math.cos(nx * Math.PI * 0.5) * (isArmchair ? 0.14 : 0.18);
      if (ny > -0.2) y += camelLift * ((ny + 0.2) / 1.2);
      // 整体微微向内环抱微曲
      const wrapZ = nx * nx * 0.10;
      const edgeSoft = Math.max(0, 1.0 - Math.pow(Math.abs(nx), 4.0)) * Math.max(0, 1.0 - Math.pow(Math.abs(ny), 4.0));
      let zOut = z * (0.72 + 0.28 * edgeSoft) + (nz > 0 ? 0.075 * edgeSoft * nz : 0) + wrapZ;
      if (nz > 0.25) {
        for (let t = 0; t < bTufts.length; t++) {
          const dx = x - bTufts[t][0], dy = y - bTufts[t][1];
          zOut -= Math.exp(-(dx * dx + dy * dy) / 0.011) * 0.048 * nz;
        }
      }
      bPos.setXYZ(i, x, y, zOut);
    }
    bPos.needsUpdate = true;
    backGeo.computeVertexNormals();
    const backMesh = new THREE.Mesh(tracker.geo(backGeo), fabricMat);
    backMesh.position.set(0, 1.06, -depth * 0.36);
    backMesh.castShadow = true;
    backMesh.receiveShadow = true;
    sg.add(backMesh);

    bTufts.forEach(([tx, ty]) => {
      const nx = tx / (backW * 0.5);
      const btn = new THREE.Mesh(tuftBtnGeo, M.gold);
      btn.rotation.x = Math.PI * 0.5;
      btn.scale.set(1.0, 0.52, 1.0);
      // 精准前移至凹窝表面中心清晰嵌露（零埋入丝绒）
      btn.position.set(tx, 1.06 + ty, -depth * 0.36 + 0.165 + nx * nx * 0.10);
      sg.add(btn);
    });

    // 连续紧贴靠背轮廓的洛可可鎏金拱脊雕花框 + 中央贝壳冠徽
    const crownPts = [];
    for (let ci = 0; ci <= 18; ci++) {
      const f = ci / 18;
      const nx = f * 2 - 1;
      const cx = nx * (backW * 0.5);
      const cy = 1.06 + backH * 0.5 + Math.cos(nx * Math.PI * 0.5) * (isArmchair ? 0.14 : 0.18) + 0.01;
      const cz = -depth * 0.36 + nx * nx * 0.10 + 0.02;
      crownPts.push(new THREE.Vector3(cx, cy, cz));
    }
    const crownRail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crownPts), 28, 0.042, 10, false)), M.gold);
    const backCrest = buildRococoCrest(1.04, M.sculptGold);
    backCrest.position.set(0, 1.06 + backH * 0.5 + (isArmchair ? 0.18 : 0.22), -depth * 0.34);
    sg.add(crownRail, backCrest);

    // 5. 外卷欧式弧形软包扶手（S-Scroll 倒角曲面 + 外卷鹅颈扶手枕 + 镀金弧线前护框，彻底告别卫生纸筒！）
    [-1, 1].forEach((s) => {
      const armProfile = new THREE.Shape();
      armProfile.moveTo(0, 0);
      armProfile.lineTo(0.16, 0);
      armProfile.bezierCurveTo(0.24, 0.18, 0.30, 0.34, 0.26, 0.46);
      armProfile.bezierCurveTo(0.23, 0.56, 0.10, 0.58, 0.04, 0.50);
      armProfile.bezierCurveTo(-0.02, 0.42, 0.02, 0.24, 0, 0);
      armProfile.closePath();
      const armGeo = tracker.geo(new THREE.ExtrudeGeometry(armProfile, {
        depth: depth - 0.22,
        bevelEnabled: true,
        bevelThickness: 0.045,
        bevelSize: 0.032,
        bevelSegments: 3,
        curveSegments: 16,
      }));
      armGeo.translate(0, 0, -(depth - 0.22) * 0.5);
      const armMesh = new THREE.Mesh(armGeo, fabricMat);
      armMesh.scale.x = s;
      armMesh.position.set(s * (innerW * 0.5 - 0.04), 0.42, 0.02);
      armMesh.castShadow = true;
      armMesh.receiveShadow = true;

      // 扶手前端 S 型鎏金木雕护边卷纹（全部控制点 Z 前移至 depth * 0.46 + 0.028，零穿模刺出！）
      const frontScrollZ = depth * 0.46 + 0.028;
      const frontScrollCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * (innerW * 0.5 + 0.08), 0.42, frontScrollZ),
        new THREE.Vector3(s * (innerW * 0.5 + 0.17), 0.64, frontScrollZ),
        new THREE.Vector3(s * (innerW * 0.5 + 0.20), 0.86, frontScrollZ),
        new THREE.Vector3(s * (innerW * 0.5 + 0.08), 0.93, frontScrollZ),
      ]);
      const frontScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(frontScrollCurve, 16, 0.022, 8, false)), M.gold);
      const armRosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.046, 0.024, 12)), M.gold);
      armRosette.rotation.x = Math.PI * 0.5;
      armRosette.position.set(s * (innerW * 0.5 + 0.12), 0.88, depth * 0.46 + 0.032);
      sg.add(armMesh, frontScroll, armRosette);
    });

    // 6. 柔软羽绒鼓包抱枕（自然斜靠拐角，滚边金穗）
    if (isArmchair) {
      const pil = createTuftedPillow(fabricMat === M.velvetCream ? M.velvetBlue : M.velvetCream);
      pil.scale.set(0.86, 0.84, 0.88);
      pil.position.set(0.14, 0.86, -0.14);
      pil.rotation.set(-0.26, -0.22, -0.14);
      sg.add(pil);
    } else {
      const pillowSpecs = [
        { mat: M.velvetBlue, x: -width * 0.34, y: 0.88, z: -0.12, rx: -0.24, ry: 0.42, rz: 0.14, sc: 1.0 },
        { mat: M.velvetCream, x: -width * 0.21, y: 0.85, z: -0.06, rx: -0.32, ry: 0.16, rz: 0.06, sc: 0.84 },
        { mat: M.velvetCream, x: width * 0.22, y: 0.86, z: -0.08, rx: -0.28, ry: -0.18, rz: -0.08, sc: 0.86 },
        { mat: M.velvetBlue, x: width * 0.35, y: 0.88, z: -0.12, rx: -0.24, ry: -0.44, rz: -0.15, sc: 1.0 },
      ];
      pillowSpecs.forEach((ps) => {
        const pil = createTuftedPillow(ps.mat);
        pil.scale.setScalar(ps.sc);
        pil.position.set(ps.x, ps.y, ps.z);
        pil.rotation.set(ps.rx, ps.ry, ps.rz);
        sg.add(pil);
      });
    }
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

  // 优雅四脚雕花弯腿拉扣软垫脚凳（Ottoman，彻底告别塑料蓝洗脚盆！）
  const ottomanGroup = new THREE.Group();
  ottomanGroup.position.set(-1.95, 0, -1.95);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const leg = buildCabrioleLeg(0.22, Math.cos(a) * 0.045, Math.sin(a) * 0.045);
    leg.position.set(Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27);
    ottomanGroup.add(leg);
  }
  const ottoFrame = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.34, 0.068, 28)), M.gold);
  ottoFrame.position.y = 0.235;
  const ottoBead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.365, 0.015, 8, 28)), M.brass);
  ottoBead.rotation.x = Math.PI * 0.5;
  ottoBead.position.y = 0.27;
  // 饱满拱顶圆软垫 + 径向细褶 + 中心/外圈 7 枚拉扣金纽扣
  const ottoCushionGeo = new THREE.CylinderGeometry(0.355, 0.365, 0.16, 36, 10);
  const oPos = ottoCushionGeo.attributes.position;
  for (let i = 0; i < oPos.count; i++) {
    let x = oPos.getX(i), y = oPos.getY(i), z = oPos.getZ(i);
    const r = Math.hypot(x, z);
    const rn = Math.min(1, r / 0.365);
    const ang = Math.atan2(z, x);
    if (y > 0) {
      const dome = Math.cos(rn * Math.PI * 0.5) * 0.075;
      const dimple = Math.exp(-(r * r) / 0.0055) * 0.036;
      const pleat = Math.sin(ang * 12) * 0.007 * rn * (1 - rn * 0.4);
      y += dome - dimple + pleat;
    }
    const swell = 1.0 + 0.055 * (1.0 - Math.pow(y / 0.08, 2));
    oPos.setXYZ(i, x * swell, y, z * swell);
  }
  oPos.needsUpdate = true;
  ottoCushionGeo.computeVertexNormals();
  const ottoCushion = new THREE.Mesh(tracker.geo(ottoCushionGeo), M.velvetBlue);
  ottoCushion.position.y = 0.345;
  ottoCushion.castShadow = true;
  ottoCushion.receiveShadow = true;
  const ottoPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.362, 0.012, 8, 32)), M.gold);
  ottoPiping.rotation.x = Math.PI * 0.5;
  ottoPiping.position.y = 0.415;
  const ottoCenterBtn = new THREE.Mesh(tuftBtnGeo, M.gold);
  ottoCenterBtn.scale.set(1.15, 0.5, 1.15);
  ottoCenterBtn.position.set(0, 0.468, 0);
  ottomanGroup.add(ottoFrame, ottoBead, ottoCushion, ottoPiping, ottoCenterBtn);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ob = new THREE.Mesh(tuftBtnGeo, M.gold);
    ob.scale.set(0.85, 0.42, 0.85);
    ob.position.set(Math.cos(a) * 0.21, 0.466, Math.sin(a) * 0.21);
    ottomanGroup.add(ob);
  }
  group.add(ottomanGroup);

  // 凡尔赛车花弧腿蕾丝椭圆茶几 (中心 X = 2.6, Z = -0.35, 台面高 Y = 0.78)
  const teaTableGroup = new THREE.Group();
  teaTableGroup.position.set(2.6, 0, -0.35);
  group.add(teaTableGroup);

  const TABLE_Y = 0.78;
  // 车花古典胡桃木大瓶立柱 + 四只巴洛克卷爪弧腿
  const ttPedestal = new THREE.Mesh(makeLatheGeo([
    [0.24, 0.14], [0.28, 0.22], [0.16, 0.32], [0.26, 0.45], [0.22, 0.58], [0.14, 0.68], [0.26, 0.74],
  ], 22), M.walnut);
  const ttGoldWaist = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.262, 0.022, 8, 24)), M.gold);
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
  const ttTopWood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.0, 1.0, 0.08, 40)), M.walnut);
  ttTopWood.scale.set(1.38, 1.0, 0.9);
  ttTopWood.position.y = TABLE_Y - 0.04;

  // 高清 512×512 刺绣雪瓷蕾丝桌布 + 96×16 高分段自然波浪褶皱垂裙 + 沿波浪起伏的鎏金蕾丝下摆！
  const { tex: laceTex } = makeCanvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#fffdf8';
    c.fillRect(0, 0, w, h);
    const rg = c.createRadialGradient(w * 0.5, h * 0.5, 24, w * 0.5, h * 0.5, 244);
    rg.addColorStop(0, '#fffefb');
    rg.addColorStop(0.76, '#fbf5e8');
    rg.addColorStop(1, '#f3e7cf');
    c.fillStyle = rg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#dfc89a';
    c.lineWidth = 4;
    c.beginPath(); c.arc(w * 0.5, h * 0.5, 212, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#e5bf68';
    c.lineWidth = 2.5;
    c.beginPath(); c.arc(w * 0.5, h * 0.5, 198, 0, Math.PI * 2); c.stroke();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      c.beginPath();
      c.arc(w * 0.5 + Math.cos(a) * 226, h * 0.5 + Math.sin(a) * 226, 16, 0, Math.PI * 2);
      c.stroke();
    }
    // 中心优雅雪花蔓藤刺绣
    c.strokeStyle = 'rgba(218,186,120,0.45)';
    c.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.beginPath();
      c.moveTo(w * 0.5 + Math.cos(a) * 24, h * 0.5 + Math.sin(a) * 24);
      c.quadraticCurveTo(w * 0.5 + Math.cos(a + 0.2) * 84, h * 0.5 + Math.sin(a + 0.2) * 84, w * 0.5 + Math.cos(a) * 140, h * 0.5 + Math.sin(a) * 140);
      c.stroke();
    }
  });
  const laceClothMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: laceTex,
    normalMap: linenMicroNorm,
    normalScale: new THREE.Vector2(0.10, 0.10),
    roughness: 0.78,
    sheen: 0.42,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color(0xfffdf6),
  }));
  const ttCloth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.015, 1.015, 0.025, 64)), laceClothMat);
  ttCloth.scale.set(1.38, 1.0, 0.9);
  ttCloth.position.y = TABLE_Y + 0.005;

  // 圆柱垂裙专属横向无缝素雅亚麻 + 下缘 15% 细腻横向金蕾丝边贴图（彻底告别径向圆环胶合板旋涡与纹章法线！）
  const { tex: laceSkirtTex } = makeCanvasTex(1024, 256, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#fffefb');
    bg.addColorStop(0.68, '#fcf7ec');
    bg.addColorStop(0.85, '#f7efdf');
    bg.addColorStop(1.0, '#f3e7cf');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    // 极细腻纯白亚麻经纬暗纹
    c.fillStyle = 'rgba(208,190,160,0.08)';
    for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 1.2);
    for (let x = 0; x < w; x += 8) c.fillRect(x, 0, 1.2, h);
    // 下缘 15% (y = 216..256) 精致横向无缝香槟金蕾丝刺绣花边（16 个整数周期 100% 首尾无缝！）
    const bandY = Math.round(h * 0.85);
    c.fillStyle = 'rgba(232,196,116,0.14)';
    c.fillRect(0, bandY, w, h - bandY);
    c.strokeStyle = '#e2be6e';
    c.lineWidth = 3.0;
    c.beginPath(); c.moveTo(0, bandY); c.lineTo(w, bandY); c.stroke();
    c.strokeStyle = 'rgba(218,182,102,0.72)';
    c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(0, bandY + 6); c.lineTo(w, bandY + 6); c.stroke();
    const arches = 16;
    const pitch = w / arches;
    for (let i = 0; i < arches; i++) {
      const ax = (i + 0.5) * pitch;
      // 扇贝形金丝蕾丝拱弧
      c.strokeStyle = '#dfb862';
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(ax, bandY + 12, pitch * 0.44, 0.08 * Math.PI, 0.92 * Math.PI);
      c.stroke();
      // 蕾丝拱内精致小菱孔与金丝点
      c.strokeStyle = 'rgba(226,192,114,0.82)';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(ax, bandY + 13); c.lineTo(ax + 7, bandY + 21); c.lineTo(ax, bandY + 29); c.lineTo(ax - 7, bandY + 21);
      c.closePath();
      c.stroke();
      c.fillStyle = '#e7c370';
      c.beginPath(); c.arc(ax, bandY + 21, 2.2, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(i * pitch, bandY + 14, 2.5, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = '#e4be6a';
    c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(0, h - 3); c.lineTo(w, h - 3); c.stroke();
  }, { repeat: true, srgb: true });
  laceSkirtTex.wrapS = THREE.RepeatWrapping;
  laceSkirtTex.wrapT = THREE.ClampToEdgeWrapping;
  laceSkirtTex.repeat.set(2, 1);
  laceSkirtTex.needsUpdate = true;

  const laceSkirtMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: laceSkirtTex,
    normalMap: linenMicroNorm,
    normalScale: new THREE.Vector2(0.08, 0.08),
    roughness: 0.78,
    sheen: 0.45,
    sheenRoughness: 0.60,
    sheenColor: new THREE.Color(0xfffdf6),
    side: THREE.DoubleSide,
  }));

  // 高分段 (96×16) 多谐波自然波浪褶皱垂裙 + 随褶起伏的蕾丝金边
  const skirtH = 0.40;
  const skirtGeo = new THREE.CylinderGeometry(1.012, 1.095, skirtH, 96, 16, true);
  const skPos = skirtGeo.attributes.position;
  for (let i = 0; i < skPos.count; i++) {
    const sx = skPos.getX(i), sy = skPos.getY(i), sz = skPos.getZ(i);
    const downT = Math.max(0, Math.min(1, 0.5 - sy / skirtH));
    const ang = Math.atan2(sz, sx);
    const fold1 = Math.sin(ang * 14.0 + 0.3) * 0.044;
    const fold2 = Math.sin(ang * 28.0 - 0.8) * 0.018;
    const fold3 = Math.cos(ang * 7.0) * 0.022;
    const rWave = 1.0 + (fold1 + fold2 + fold3) * Math.pow(downT, 1.25);
    // 柔美花瓣扇贝波浪下摆
    const scallopY = Math.sin(ang * 28.0) * 0.016 * Math.pow(downT, 2.2);
    skPos.setXYZ(i, sx * rWave, sy + scallopY, sz * rWave);
  }
  skPos.needsUpdate = true;
  skirtGeo.computeVertexNormals();
  const ttSkirt = new THREE.Mesh(tracker.geo(skirtGeo), laceSkirtMat);
  ttSkirt.scale.set(1.38, 1.0, 0.9);
  ttSkirt.position.y = TABLE_Y - skirtH * 0.5 + 0.01;

  // 严格贴合波浪褶皱垂裙下摆的蕾丝金边滚线
  const hemPts = [];
  for (let hi = 0; hi < 72; hi++) {
    const ang = (hi / 72) * Math.PI * 2;
    const fold = Math.sin(ang * 14.0 + 0.3) * 0.044 + Math.sin(ang * 28.0 - 0.8) * 0.018 + Math.cos(ang * 7.0) * 0.022;
    const r = 1.095 * (1.0 + fold);
    const hy = TABLE_Y - skirtH + 0.015 + Math.sin(ang * 28.0) * 0.016;
    hemPts.push(new THREE.Vector3(Math.cos(ang) * r * 1.38, hy, Math.sin(ang) * r * 0.9));
  }
  const ttGoldHem = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hemPts, true), 96, 0.009, 6, true)),
    M.gold
  );
  teaTableGroup.add(ttPedestal, ttGoldWaist, ttTopWood, ttCloth, ttSkirt, ttGoldHem);

  // (4a) 精雕车花银质三层英式点心塔（奶油草莓司康 + 编织焦糖水果塔 + 双壳夹心法式马卡龙）
  const standGroup = new THREE.Group();
  standGroup.position.set(0.08, TABLE_Y + 0.018, -0.18);
  const standPole = new THREE.Mesh(makeLatheGeo([
    [0.095, 0.0], [0.085, 0.028], [0.032, 0.06], [0.026, 0.28], [0.042, 0.31], [0.022, 0.50], [0.036, 0.53], [0.018, 0.68],
  ], 16), M.silver);
  const standRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.06, 0.014, 8, 18)), M.gold);
  standRing.position.y = 0.72;
  standGroup.add(standPole, standRing);

  const sconeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.72 }));
  const berryMat = tracker.mat(new THREE.MeshPhysicalMaterial({ color: 0xdc1e45, roughness: 0.24, clearcoat: 0.75 }));
  const creamMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfffcf0, roughness: 0.46 }));
  const calyxMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3f8f45, roughness: 0.72 }));
  const macCols = [0xf9a8d4, 0x99e8b8, 0xfce072, 0xc8b8fd, 0xfdb87d];

  const sconeGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.044, 14));
  const creamSwirlGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.046, 0.020, 12));
  const strawberryGeo = tracker.geo(new THREE.ConeGeometry(0.020, 0.036, 10));
  const calyxGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.008, 0.006, 6));
  const crustGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.038, 0.030, 14));
  const tartFillGeo = tracker.geo(new THREE.SphereGeometry(0.034, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
  const macShellGeo = tracker.geo(new THREE.SphereGeometry(0.036, 14, 8));
  const macCreamGeo = tracker.geo(new THREE.CylinderGeometry(0.033, 0.033, 0.012, 14));

  [
    { y: 0.08, r: 0.275, type: 'scone' },
    { y: 0.31, r: 0.215, type: 'tart' },
    { y: 0.52, r: 0.155, type: 'macaron' },
  ].forEach((tier) => {
    const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tier.r, tier.r * 0.85, 0.022, 26)), M.silver);
    plate.position.y = tier.y;
    const plateRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(tier.r, 0.008, 6, 28)), M.gold);
    plateRim.rotation.x = Math.PI * 0.5;
    plateRim.position.y = tier.y + 0.010;
    standGroup.add(plate, plateRim);
    const items = tier.type === 'macaron' ? 5 : 6;
    for (let k = 0; k < items; k++) {
      const a = (k / items) * Math.PI * 2 + tier.y;
      const rad = tier.r * 0.62;
      const ix = Math.cos(a) * rad, iz = Math.sin(a) * rad;
      if (tier.type === 'scone') {
        const sc = new THREE.Mesh(sconeGeo, sconeMat);
        sc.position.set(ix, tier.y + 0.033, iz);
        const cr = new THREE.Mesh(creamSwirlGeo, creamMat);
        cr.position.set(ix, tier.y + 0.060, iz);
        const sb = new THREE.Mesh(strawberryGeo, berryMat);
        sb.position.set(ix, tier.y + 0.082, iz);
        const cx = new THREE.Mesh(calyxGeo, calyxMat);
        cx.position.set(ix, tier.y + 0.068, iz);
        standGroup.add(sc, cr, sb, cx);
      } else if (tier.type === 'tart') {
        const crust = new THREE.Mesh(crustGeo, sconeMat);
        crust.position.set(ix, tier.y + 0.026, iz);
        const fill = new THREE.Mesh(tartFillGeo, creamMat);
        fill.scale.set(1.0, 0.68, 1.0);
        fill.position.set(ix, tier.y + 0.036, iz);
        const topBerry = new THREE.Mesh(strawberryGeo, k % 2 === 0 ? berryMat : M.gold);
        topBerry.scale.setScalar(0.75);
        topBerry.position.set(ix, tier.y + 0.066, iz);
        standGroup.add(crust, fill, topBerry);
      } else {
        const mcMat = tracker.mat(new THREE.MeshStandardMaterial({ color: macCols[k % macCols.length], roughness: 0.36 }));
        const botSh = new THREE.Mesh(macShellGeo, mcMat);
        botSh.scale.set(1.0, 0.38, 1.0);
        botSh.position.set(ix, tier.y + 0.022, iz);
        const fill = new THREE.Mesh(macCreamGeo, creamMat);
        fill.position.set(ix, tier.y + 0.032, iz);
        const topSh = new THREE.Mesh(macShellGeo, mcMat);
        topSh.scale.set(1.0, 0.42, 1.0);
        topSh.position.set(ix, tier.y + 0.042, iz);
        standGroup.add(botSh, fill, topSh);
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

  // (4c) 茶几东侧摊开的妹妹爱丽丝涂鸦日记本（内移稳落椭圆桌内，全部书角与蜡笔严格满足 (x/1.32)^2+(z/0.84)^2 <= 0.85！）
  const bookGroup = new THREE.Group();
  bookGroup.position.set(0.62, TABLE_Y + 0.025, 0.20);
  bookGroup.rotation.y = -0.34;
  teaTableGroup.add(bookGroup);

  const bookCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.028, 0.35)), tracker.mat(new THREE.MeshStandardMaterial({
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
  const bookPages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.022, 0.31)), bookPageMat);
  bookPages.position.y = 0.022;
  bookGroup.add(bookPages);

  // 爱丽丝夹在涂鸦本上的《雪瓷玫瑰园水彩》珍藏插页（直接绑定 GPT 艺术水彩贴图，保持 4:3 画幅零拉伸）
  const rawAliceGardenArt = worldTex?.artTexture?.('easel_garden_watercolor');
  const aliceGardenArtTex = rawAliceGardenArt?.isTexture ? rawAliceGardenArt : (rawAliceGardenArt?.map || null);
  if (aliceGardenArtTex) {
    const insertMatPaper = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.32, 0.246)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfbf6ea, roughness: 0.85, metalness: 0.01 }))
    );
    insertMatPaper.rotation.x = -Math.PI * 0.5;
    insertMatPaper.rotation.z = -0.05;
    insertMatPaper.position.set(0.04, 0.0342, 0.0);

    const insertArtPlate = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.296, 0.222)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: aliceGardenArtTex,
        normalMap: aliceGardenArtTex?.userData?.normalMap || null,
        normalScale: aliceGardenArtTex?.userData?.normalMap ? new THREE.Vector2(0.16, 0.16) : undefined,
        color: 0xffffff,
        roughness: 0.72,
        metalness: 0.02,
      }))
    );
    insertArtPlate.rotation.x = -Math.PI * 0.5;
    insertArtPlate.rotation.z = -0.05;
    insertArtPlate.position.set(0.04, 0.0352, 0.0);
    bookGroup.add(insertMatPaper, insertArtPlate);
  }

  // 翻页动画用独立活动书页
  const flipPivot = new THREE.Group();
  flipPivot.position.set(0, 0.0385, 0);
  const flipLeaf = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.21, 0.30)), tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfffef5,
    roughness: 0.72,
    side: THREE.DoubleSide,
  })));
  flipLeaf.rotation.x = -Math.PI * 0.5;
  flipLeaf.position.x = 0.105;
  flipPivot.add(flipLeaf);
  flipPivot.visible = false;
  bookGroup.add(flipPivot);

  // 蝴蝶结书签 + 五支彩色蜡笔稳贴桌面收拢于日记右缘（全部端点 (x/1.32)^2+(z/0.84)^2 <= 0.76，零穿书零悬空！）
  const ribbonMark = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.01, 0.39)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfb7185 })));
  ribbonMark.position.set(0.015, 0.0378, 0.03);
  bookGroup.add(ribbonMark);

  const crayonLayout = [
    { color: 0xef4444, x: 0.285, z: -0.075, ry: 1.44 },
    { color: 0x3b82f6, x: 0.318, z: -0.020, ry: 1.54 },
    { color: 0xfacc15, x: 0.352, z: -0.055, ry: 1.62 },
    { color: 0x22c55e, x: 0.305, z: 0.115, ry: 1.22 },
    { color: 0xc084fc, x: 0.355, z: 0.095, ry: 1.34 },
  ];
  crayonLayout.forEach((cr) => {
    const crayon = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.144, 8)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: cr.color, roughness: 0.58 }))
    );
    crayon.rotation.z = Math.PI * 0.5;
    crayon.rotation.y = cr.ry;
    crayon.position.set(cr.x, 0.006, cr.z);
    bookGroup.add(crayon);
  });

  // 5. 右侧艺术演奏角 — 温润胡桃木雕花书架 + 家族统一母徽织锦挂毯 + 落入 hero 黄金视角的鎏金踏板竖琴与古典琴凳
  // (5a) 温润胡桃木雕花檐口沙龙书架（收宽至 sw=1.54、移至 x=5.92, z=-4.60，顶冠右缘止于 6.76 < 壁柱 6.96，彻底脱离大理石壁柱！）
  const parlorShelf = new THREE.Group();
  parlorShelf.position.set(5.92, 0, -4.60);
  group.add(parlorShelf);
  {
    const sw = 1.54, sh = 4.02, sd = 0.56;
    const honeyWalnutTex = cloneTex(worldTex.woodPlanks('warm').map, 1.4, 2.6);
    const honeyWalnutMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9b6840,
      map: honeyWalnutTex,
      roughness: 0.48,
      metalness: 0.06,
    })), honeyWalnutTex, 'walnut', { rx: 1.4, ry: 2.6, normalScale: 0.44 });
    const honeyDarkMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x724729,
      map: honeyWalnutTex,
      roughness: 0.54,
      metalness: 0.07,
    })), honeyWalnutTex, 'walnut', { rx: 1.2, ry: 2.0, normalScale: 0.46 });
    // 温润中调胡桃木企口拼板 + 淡金内框书柜背板（清晰区隔奶白锦缎壁纸，立住实体柜体厚重感，零假透空/零黑洞！）
    const { tex: shelfBackTex } = makeCanvasTex(256, 512, (c, w, h) => {
      const bg = c.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0.0, '#7e593d');
      bg.addColorStop(0.5, '#8a6446');
      bg.addColorStop(1.0, '#704d33');
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      // 柔和竖向企口木板拼缝与微木纹
      for (let x = 0; x < w; x += 32) {
        c.fillStyle = 'rgba(48,28,14,0.28)';
        c.fillRect(x, 0, 2, h);
        c.fillStyle = 'rgba(232,198,150,0.12)';
        c.fillRect(x + 2, 0, 2, h);
      }
      for (let i = 0; i < 90; i++) {
        const gx = (i * 29) % w;
        c.fillStyle = i % 2 === 0 ? 'rgba(54,32,16,0.10)' : 'rgba(220,185,138,0.08)';
        c.fillRect(gx, 0, 3 + (i % 4), h);
      }
      // 各书格内柔和顶底暗影与细金装饰框线
      for (let bay = 0; bay < 4; bay++) {
        const y0 = 18 + bay * 120;
        const bh = 104;
        const shg = c.createLinearGradient(0, y0, 0, y0 + 26);
        shg.addColorStop(0, 'rgba(38,20,10,0.34)');
        shg.addColorStop(1, 'rgba(38,20,10,0.0)');
        c.fillStyle = shg;
        c.fillRect(10, y0, w - 20, 26);
        c.strokeStyle = 'rgba(224,190,118,0.34)';
        c.lineWidth = 2;
        c.strokeRect(14, y0 + 6, w - 28, bh - 12);
      }
    });
    const shelfBackMat = applyPbrMaps(tracker.mat(new THREE.MeshStandardMaterial({
      map: shelfBackTex,
      color: 0xffffff,
      roughness: 0.64,
      metalness: 0.05,
    })), shelfBackTex, 'walnut', { rx: 1, ry: 2, normalScale: 0.34 });

    const backBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw - 0.12, sh - 0.14, 0.04)), shelfBackMat);
    backBoard.position.set(0, sh * 0.5, -sd * 0.5 + 0.025);
    parlorShelf.add(backBoard);

    // 阶梯雕花底座 + 左右凹槽壁柱侧板 + 多层巴洛克雕花檐口顶冠
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw + 0.10, 0.16, sd + 0.08)), honeyDarkMat);
    plinth.position.set(0, 0.08, 0.02);
    const plinthGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw + 0.12, 0.026, sd + 0.10)), M.gold);
    plinthGold.position.set(0, 0.165, 0.02);
    parlorShelf.add(plinth, plinthGold);

    const shelfPilCapMat = tracker.mat(M.brass.clone());
    shelfPilCapMat.roughness = 0.44;
    [-1, 1].forEach((side) => {
      const sx = side * (sw * 0.5 - 0.06);
      const sidePanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, sh - 0.16, sd)), honeyWalnutMat);
      sidePanel.position.set(sx, 0.16 + (sh - 0.16) * 0.5, 0);
      sidePanel.castShadow = true;
      const pilaster = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, sh - 0.42, 0.048)), honeyDarkMat);
      pilaster.position.set(sx, 0.16 + (sh - 0.42) * 0.5, sd * 0.5 + 0.015);
      const pilCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.17, 0.08, 0.07)), shelfPilCapMat);
      pilCap.position.set(sx, sh - 0.28, sd * 0.5 + 0.02);
      parlorShelf.add(sidePanel, pilaster, pilCap);
    });

    // 下段雕花双开木柜门（y = 0.18..1.16）+ 鎏金凹框与黄铜拉环
    const lowerTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw + 0.06, 0.055, sd + 0.06)), honeyWalnutMat);
    lowerTop.position.set(0, 1.18, 0.02);
    parlorShelf.add(lowerTop);
    const doorFrameGeo = makeBeveledFrameGeo(0.54, 0.78, 0.042, 0.022, 0.008);
    [-1, 1].forEach((side) => {
      const doorLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw * 0.44, 0.96, 0.04)), honeyWalnutMat);
      doorLeaf.position.set(side * sw * 0.225, 0.67, sd * 0.5 - 0.02);
      const doorGold = new THREE.Mesh(doorFrameGeo, M.gold);
      doorGold.position.set(side * sw * 0.225, 0.67, sd * 0.5 + 0.004);
      const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 10, 8)), M.sculptGold);
      knob.position.set(side * 0.08, 0.72, sd * 0.5 + 0.036);
      parlorShelf.add(doorLeaf, doorGold, knob);
    });

    // 顶部阶梯胡桃木冠檐 + 简洁古典低山花（右缘精确止于 5.92 + 0.84 = 6.76 < 壁柱 6.96，左缘止于 5.08 零侵油画！）
    const cornice1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw + 0.06, 0.14, sd + 0.06)), honeyWalnutMat);
    cornice1.position.set(0, sh - 0.12, 0.02);
    const corniceGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw + 0.10, 0.032, sd + 0.10)), M.gold);
    corniceGold.position.set(0, sh - 0.03, 0.04);
    const cornice2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw + 0.14, 0.10, sd + 0.12)), honeyDarkMat);
    cornice2.position.set(0, sh + 0.045, 0.05);
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-0.32, 0);
    pedShape.lineTo(0.32, 0);
    pedShape.lineTo(0.0, 0.17);
    pedShape.closePath();
    const pedMesh = new THREE.Mesh(tracker.geo(new THREE.ExtrudeGeometry(pedShape, {
      depth: 0.12, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2,
    })), honeyDarkMat);
    pedMesh.position.set(0, sh + 0.095, sd * 0.5 - 0.10);
    const pedCrest = buildRococoCrest(0.68, M.sculptGold);
    pedCrest.position.set(0, sh + 0.155, sd * 0.5 + 0.036);
    parlorShelf.add(cornice1, corniceGold, cornice2, pedMesh, pedCrest);

    // 4 层温润木搁板 + 雅致去饱和古典皮面烫金书脊书列 + 倾斜倚靠书 + 羊皮卷轴
    const shelfYs = [1.21, 1.84, 2.47, 3.10];
    const bookColors = [0x6e303a, 0x32476b, 0x3b5948, 0x8c6340, 0x59425e, 0xcfc4ae, 0x7a4850, 0x3f5266, 0x6b563c];
    const bookMats = bookColors.map((hex) => tracker.mat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.64, metalness: 0.05 })));
    const pageMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf6ebd4, roughness: 0.82 }));
    let bSeed = 19;
    const nextB = () => {
      bSeed = (bSeed * 1664525 + 1013904223) >>> 0;
      return bSeed / 4294967296;
    };

    shelfYs.forEach((sy, sIdx) => {
      if (sIdx > 0) {
        const board = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw - 0.16, 0.038, sd - 0.06)), honeyWalnutMat);
        board.position.set(0, sy - 0.019, -0.01);
        const lipGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw - 0.18, 0.014, 0.018)), M.gold);
        lipGold.position.set(0, sy - 0.019, sd * 0.5 - 0.032);
        parlorShelf.add(board, lipGold);
      }
      const bayH = 0.57;
      let curX = -sw * 0.5 + 0.14;
      const endX = sw * 0.5 - 0.14;
      let bIdx = 0;
      while (curX < endX - 0.06) {
        // 每层留一处精选装饰隔档（横叠精装册或卷轴）
        if (bIdx === (sIdx * 3 + 4) % 9 && curX < endX - 0.34) {
          if (sIdx % 2 === 0) {
            let stackY = sy;
            for (let k = 0; k < 3; k++) {
              const fh = 0.044 + (k % 2) * 0.010;
              const fw = 0.26 - k * 0.025;
              const flatB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fw, fh, 0.32)), bookMats[(sIdx + k * 2) % bookMats.length]);
              flatB.position.set(curX + 0.14, stackY + fh * 0.5, 0.05);
              const fGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(fw * 0.85, 0.008, 0.012)), M.gold);
              fGold.position.set(curX + 0.14, stackY + fh * 0.5, 0.212);
              parlorShelf.add(flatB, fGold);
              stackY += fh;
            }
            curX += 0.31;
          } else {
            // 丝带扎束羊皮乐谱卷轴
            [[0, 0.036], [0.072, 0.036], [0.036, 0.094]].forEach(([ox, oy]) => {
              const scr = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 10)), pageMat);
              scr.rotation.x = Math.PI * 0.5;
              scr.position.set(curX + 0.09 + ox, sy + oy, 0.04);
              const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.006, 6, 12)), M.gold);
              tie.position.set(curX + 0.09 + ox, sy + oy, 0.12);
              parlorShelf.add(scr, tie);
            });
            curX += 0.26;
          }
          bIdx++;
          continue;
        }
        const bw = 0.042 + nextB() * 0.032;
        if (curX + bw > endX) break;
        const bh = bayH * (0.62 + nextB() * 0.30);
        const bd = 0.26 + nextB() * 0.09;
        const lean = (bIdx === 2 && sIdx === 1) ? -0.18 : 0;
        const mat = bookMats[Math.floor(nextB() * bookMats.length)];
        const book = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, bh, bd)), mat);
        const bx = curX + bw * 0.5 + (lean ? 0.05 : 0);
        book.position.set(bx, sy + bh * 0.5, sd * 0.5 - 0.06 - bd * 0.5);
        book.rotation.z = lean;
        // 烫金书脊装饰带（上下两条细腻金线）
        const band1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw + 0.004, 0.016, 0.008)), M.gold);
        band1.position.set(bx, sy + bh * 0.78, sd * 0.5 - 0.058);
        band1.rotation.z = lean;
        const band2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw + 0.004, 0.012, 0.008)), M.gold);
        band2.position.set(bx, sy + bh * 0.24, sd * 0.5 - 0.058);
        band2.rotation.z = lean;
        parlorShelf.add(book, band1, band2);
        curX += bw + 0.006 + (lean ? 0.08 : 0);
        bIdx++;
      }
    });

    // 书架顶部稳固立式复古黄铜地球仪（胡桃木车花底座 + 精密黄铜经纬环与极轴 + 博物馆级古海图球面）+ 雪瓷盖罐
    const globeGroup = new THREE.Group();
    globeGroup.position.set(-0.49, sh + 0.095, 0.04);
    const gBase = new THREE.Mesh(makeLatheGeo([
      [0.004, 0], [0.15, 0], [0.14, 0.03], [0.06, 0.07], [0.036, 0.15], [0.062, 0.19],
    ], 18), M.brass);
    const { tex: globeMapTex } = makeCanvasTex(512, 256, (c, w, h) => {
      const seaGrad = c.createLinearGradient(0, 0, 0, h);
      seaGrad.addColorStop(0.0, '#4f7a9c');
      seaGrad.addColorStop(0.18, '#325a82');
      seaGrad.addColorStop(0.5, '#2b5076');
      seaGrad.addColorStop(0.82, '#345e86');
      seaGrad.addColorStop(1.0, '#5a82a4');
      c.fillStyle = seaGrad;
      c.fillRect(0, 0, w, h);
      // 柔和古羊皮纸色多边形有机大陆轮廓（浅海光晕 + 淡赭山脉与墨褐海岸线）
      const continents = [
        [[56, 62], [86, 48], [128, 52], [150, 74], [134, 98], [108, 108], [86, 94], [64, 88]],
        [[198, 56], [248, 44], [308, 54], [344, 78], [326, 114], [288, 124], [254, 104], [218, 102], [192, 82]],
        [[382, 74], [434, 62], [468, 86], [456, 128], [418, 138], [386, 116]],
        [[134, 142], [176, 134], [202, 162], [184, 202], [152, 210], [126, 178]],
        [[306, 152], [358, 146], [382, 176], [362, 206], [318, 198], [296, 174]],
      ];
      const tracePoly = (pts) => {
        c.beginPath();
        c.moveTo(pts[0][0], pts[0][1]);
        for (let i = 0; i < pts.length; i++) {
          const p0 = pts[i];
          const p1 = pts[(i + 1) % pts.length];
          c.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5);
        }
        c.closePath();
      };
      continents.forEach((pts) => {
        // 海岸浅滩柔蓝光晕
        c.save();
        tracePoly(pts);
        c.strokeStyle = 'rgba(130,182,218,0.46)';
        c.lineWidth = 10;
        c.stroke();
        // 羊皮纸温润陆地与内陆山脊柔影
        c.fillStyle = '#dec99a';
        c.fill();
        c.strokeStyle = '#7e6238';
        c.lineWidth = 2;
        c.stroke();
        c.restore();
      });
      // 极地冰冠与古典航线罗盘玫瑰
      c.fillStyle = 'rgba(232,240,248,0.55)';
      c.fillRect(0, 0, w, 14);
      c.fillRect(0, h - 14, w, 14);
      // 细腻金线经纬网与双线赤道
      c.strokeStyle = 'rgba(232,199,118,0.34)';
      c.lineWidth = 1.2;
      for (let x = 0; x <= w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      for (let y = 32; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      c.strokeStyle = 'rgba(242,208,118,0.72)';
      c.lineWidth = 2.0;
      c.beginPath(); c.moveTo(0, h * 0.5); c.lineTo(w, h * 0.5); c.stroke();
      // 海域罗盘玫瑰徽章
      const rx = 256, ry = 178;
      c.strokeStyle = 'rgba(242,212,128,0.68)';
      c.lineWidth = 1.4;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const len = i % 2 === 0 ? 18 : 11;
        c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + Math.cos(a) * len, ry + Math.sin(a) * len); c.stroke();
      }
      c.beginPath(); c.arc(rx, ry, 5, 0, Math.PI * 2); c.stroke();
    });
    const globeBall = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.20, 28, 20)),
      tracker.mat(new THREE.MeshStandardMaterial({ map: globeMapTex, roughness: 0.34, metalness: 0.10 }))
    );
    globeBall.position.y = 0.42;
    globeBall.rotation.z = 0.38;
    const globeAxis = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.49, 8)), M.sculptGold);
    globeAxis.position.y = 0.42;
    globeAxis.rotation.z = 0.38;
    const meridianRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.015, 10, 32)), M.sculptGold);
    meridianRing.position.y = 0.42;
    meridianRing.rotation.z = 0.38;
    const eqRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.255, 0.013, 10, 32)), M.brass);
    eqRing.rotation.x = Math.PI * 0.5;
    eqRing.position.y = 0.42;
    globeGroup.add(gBase, globeBall, globeAxis, meridianRing, eqRing);
    parlorShelf.add(globeGroup);

    // 书架顶右侧雪瓷描金盖罐
    const jarGeo = makeLatheGeo([
      [0.004, 0], [0.095, 0], [0.135, 0.12], [0.145, 0.24], [0.10, 0.34], [0.115, 0.37], [0.06, 0.42], [0.024, 0.46], [0.004, 0.48],
    ], 18);
    const topJar = new THREE.Mesh(jarGeo, M.china);
    topJar.position.set(0.50, sh + 0.095, 0.03);
    const jarRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.010, 6, 18)), M.gold);
    jarRim.rotation.x = Math.PI * 0.5;
    jarRim.position.set(0.50, sh + 0.445, 0.03);
    parlorShelf.add(topJar, jarRim);
  }

  // (5b) 维斯特利亚家族统一母徽织锦挂毯（优先接入 1024×1024 crest_vesteria_master，严居中于 x=9.30 右 Boiserie 内框！）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.position.set(9.30, 4.42, BACK_Z + 0.14);
  const gptTapestryTex = worldTex?.artTexture?.('crest_vesteria_master')
    || worldTex?.artTexture?.('painting_gallery_tapestry')
    || null;
  const gptTapestryNorm = gptTapestryTex?.userData?.normalMap || velvetMicroNorm;
  const tapMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: gptTapestryTex,
    normalMap: gptTapestryNorm,
    normalScale: new THREE.Vector2(0.34, 0.34),
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.08,
    sheen: 0.52,
    sheenRoughness: 0.54,
    sheenColor: new THREE.Color(0xf2d99b),
    side: THREE.DoubleSide,
  }));
  // 微褶垂坠正方形织锦（严格匹配 1024×1024 1:1 比例，自然垂褶不僵硬！）
  const tapW = 2.36, tapH = 2.36;
  const tapGeo = new THREE.PlaneGeometry(tapW, tapH, 22, 16);
  {
    const tp = tapGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const tx = tp.getX(i), ty = tp.getY(i);
      const u = tx / tapW + 0.5;
      const downT = 0.5 - ty / tapH;
      const wave = Math.sin(u * 4 * Math.PI * 2) * 0.022 * (0.25 + 0.75 * downT)
        + Math.sin(downT * Math.PI) * 0.016;
      tp.setZ(i, wave);
    }
    tp.needsUpdate = true;
    tapGeo.computeVertexNormals();
  }
  const tapCloth = new THREE.Mesh(tracker.geo(tapGeo), tapMat);
  // 挂毯横杆收短至 tapW + 0.22（连精致杆头总跨 2.84m -> x∈[7.88, 10.72] 严落 Boiserie 内金框 [7.805, 10.795] 零穿框！）
  const tapRodLen = tapW + 0.22;
  const tapRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, tapRodLen, 12)), M.gold);
  tapRod.rotation.z = Math.PI * 0.5;
  tapRod.position.set(0, tapH * 0.5 + 0.055, 0.03);
  const tapFinGeo = makeLatheGeo([[0.004, 0], [0.052, 0.028], [0.036, 0.064], [0.018, 0.102], [0.004, 0.130]], 12);
  const tapBracketPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.052, 0.022, 12));
  tapBracketPlateGeo.rotateX(Math.PI * 0.5);
  const tapBracketArmGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.14, 8));
  tapBracketArmGeo.rotateX(Math.PI * 0.5);
  const tapBracketCollarGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.010, 8, 14));
  tapBracketCollarGeo.rotateY(Math.PI * 0.5);
  [-1, 1].forEach((s) => {
    const fin = new THREE.Mesh(tapFinGeo, M.gold);
    fin.rotation.z = -s * Math.PI * 0.5;
    fin.position.set(s * (tapRodLen * 0.5), tapH * 0.5 + 0.055, 0.03);
    // 左右鎏金墙面固定杆托（实接墙面，彻底消除横杆悬空感）
    const bx = s * (tapW * 0.5 + 0.04);
    const bPlate = new THREE.Mesh(tapBracketPlateGeo, M.sculptGold);
    bPlate.position.set(bx, tapH * 0.5 + 0.055, -0.105);
    const bArm = new THREE.Mesh(tapBracketArmGeo, M.sculptGold);
    bArm.position.set(bx, tapH * 0.5 + 0.055, -0.038);
    const bCollar = new THREE.Mesh(tapBracketCollarGeo, M.gold);
    bCollar.position.set(bx, tapH * 0.5 + 0.055, 0.03);
    tapestryGroup.add(fin, bPlate, bArm, bCollar);
  });
  // 9 枚挂毯金环挂扣 + 下摆织金压条与立体密集流苏穗
  const tapRingGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.010, 6, 14));
  for (let ri = 0; ri < 9; ri++) {
    const rx = ((ri / 8) - 0.5) * (tapW - 0.14);
    const rg = new THREE.Mesh(tapRingGeo, M.gold);
    rg.rotation.y = Math.PI * 0.5;
    rg.position.set(rx, tapH * 0.5 + 0.03, 0.025);
    tapestryGroup.add(rg);
  }
  const tapHemBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(tapW + 0.02, 0.042, 0.028)), M.gold);
  tapHemBar.position.set(0, -tapH * 0.5 - 0.015, 0.016);
  const tapTasselGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.016, 0.17, 6));
  for (let ti = 0; ti < 24; ti++) {
    const u = ti / 23;
    const tx = (u - 0.5) * (tapW - 0.08);
    const tz = Math.sin(u * 4 * Math.PI * 2) * 0.020 + 0.016;
    const tMesh = new THREE.Mesh(tapTasselGeo, ti % 2 === 0 ? M.gold : M.brass);
    tMesh.position.set(tx, -tapH * 0.5 - 0.11, tz);
    tapestryGroup.add(tMesh);
  }
  tapestryGroup.add(tapCloth, tapRod, tapHemBar);
  group.add(tapestryGroup);

  // (5c) 贵族鎏金踏板竖琴演奏角 — 博物馆级收腰三阶踏板座 + 精准斜接梯形云杉音箱 + 16 根矢量严丝合缝琴弦 + 车花瓶形柱头
  const harpGroup = new THREE.Group();
  harpGroup.position.set(7.85, 0, -2.65);
  harpGroup.rotation.y = -0.48;
  group.add(harpGroup);

  // 1) 收腰三阶雕花踏板座（彻底告别平顶蛋糕圆柱！）+ 四只鎏金雕花兽足 + 7 枚黄铜踏板
  const harpBaseGeo = makeLatheGeo([
    [0.004, 0.0],
    [0.49, 0.0],
    [0.50, 0.045],
    [0.46, 0.085],
    [0.39, 0.135],
    [0.42, 0.175],
    [0.44, 0.205],
    [0.37, 0.228],
    [0.34, 0.252],
    [0.004, 0.252],
  ], 28);
  const harpBase = new THREE.Mesh(harpBaseGeo, M.sculptGold);
  harpBase.castShadow = true;
  harpBase.receiveShadow = true;
  const harpBaseCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.415, 0.018, 10, 28)), M.brass);
  harpBaseCollar.rotation.x = Math.PI * 0.5;
  harpBaseCollar.position.y = 0.18;
  harpGroup.add(harpBase, harpBaseCollar);

  for (let cf = 0; cf < 4; cf++) {
    const ca = (cf / 4) * Math.PI * 2 + Math.PI * 0.25;
    const paw = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.056, 12, 10)), M.brass);
    paw.scale.set(1.25, 0.65, 1.0);
    paw.position.set(Math.cos(ca) * 0.47, 0.032, Math.sin(ca) * 0.47);
    paw.rotation.y = -ca;
    harpGroup.add(paw);
  }
  for (let p = 0; p < 7; p++) {
    const a = -0.92 + (p / 6) * 1.84;
    const ped = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.024, 0.145)), M.brass);
    ped.position.set(Math.sin(a) * 0.47, 0.068, Math.cos(a) * 0.47);
    ped.rotation.y = a;
    harpGroup.add(ped);
  }

  // 2) 竖琴前方凹槽古典立柱（x = 0.46，稳接踏板座前托台）+ 优雅 LatheGeometry 瓶形柱头 + 对称金卷涡（彻底删除 TorusKnot 麻花！）
  const pillarSocket = new THREE.Mesh(makeLatheGeo([
    [0.004, 0.0], [0.15, 0.0], [0.14, 0.06], [0.115, 0.15], [0.095, 0.24],
  ], 18), M.sculptGold);
  pillarSocket.position.set(0.46, 0.02, 0);
  const harpPillar = new THREE.Mesh(makeLatheGeo([
    [0.095, 0.22], [0.102, 0.30], [0.088, 0.38], [0.084, 1.50], [0.076, 2.52], [0.092, 2.66], [0.078, 2.74],
  ], 20), M.gold);
  harpPillar.castShadow = true;
  harpPillar.position.set(0.46, 0, 0);
  // 8 道细腻纵棱贴饰增添古典科林斯柱体感
  const fluteGeoHarp = tracker.geo(new THREE.CylinderGeometry(0.009, 0.011, 2.18, 6));
  for (let fi = 0; fi < 8; fi++) {
    const fa = (fi / 8) * Math.PI * 2;
    const fl = new THREE.Mesh(fluteGeoHarp, M.sculptGold);
    fl.position.set(0.46 + Math.cos(fa) * 0.082, 1.46, Math.sin(fa) * 0.082);
    harpGroup.add(fl);
  }
  const harpCapital = new THREE.Mesh(makeLatheGeo([
    [0.004, 2.68],
    [0.088, 2.69],
    [0.118, 2.74],
    [0.076, 2.81],
    [0.128, 2.91],
    [0.106, 2.98],
    [0.044, 3.04],
    [0.056, 3.07],
    [0.004, 3.13],
  ], 24), M.sculptGold);
  harpCapital.position.set(0.46, 0, 0);
  harpCapital.castShadow = true;
  const harpCapRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.112, 0.016, 10, 24)), M.brass);
  harpCapRing.rotation.x = Math.PI * 0.5;
  harpCapRing.position.set(0.46, 2.74, 0);
  // 柱头左右对称巴洛克鎏金卷涡
  [-1, 1].forEach((sz) => {
    const volCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.46, 2.74, sz * 0.085),
      new THREE.Vector3(0.46, 2.84, sz * 0.165),
      new THREE.Vector3(0.46, 2.95, sz * 0.145),
      new THREE.Vector3(0.46, 2.92, sz * 0.085),
    ]);
    const volTube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(volCurve, 16, 0.018, 8, false)), M.sculptGold);
    const volTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 10, 8)), M.gold);
    volTip.position.set(0.46, 2.92, sz * 0.088);
    harpGroup.add(volTube, volTip);
  });
  harpGroup.add(pillarSocket, harpPillar, harpCapital, harpCapRing);

  // 3) 精准正向倾斜共鸣音箱：从踏板底座 (0.0, 0.22) 斜拉至琴颈左端 (-0.56, 2.12)，严丝合缝插入琴颈弯钩！
  const sbBot = new THREE.Vector3(0.0, 0.22, 0);
  const sbTop = new THREE.Vector3(-0.56, 2.12, 0);
  const sbVec = new THREE.Vector3().subVectors(sbTop, sbBot);
  const sbLen = sbVec.length();
  const sbAngleZ = Math.atan2(-sbVec.x, sbVec.y); // +0.286 rad，顶部严格向左上方倾斜，彻底告别反斜插凳！
  const sbNormal = new THREE.Vector3(Math.cos(sbAngleZ), Math.sin(sbAngleZ), 0); // 指向琴弦侧 (+X) 的单位法向

  const soundboardGroup = new THREE.Group();
  soundboardGroup.position.copy(sbBot);
  soundboardGroup.rotation.z = sbAngleZ;

  // 上窄下宽扁梯形奶油云杉木面板（+X 朝琴弦侧为平整梯形音板，-X 背面为圆润弧形共鸣箱壳）
  const sbPlateGeo = (() => {
    const g = new THREE.BoxGeometry(1, sbLen, 1, 2, 16, 6);
    g.translate(0, sbLen * 0.5, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const ox = p.getX(i), oy = p.getY(i), oz = p.getZ(i);
      const u = Math.max(0, Math.min(1, oy / sbLen));
      const halfW = 0.23 * (1 - u) + 0.078 * u; // 底部宽 0.46m -> 顶部收窄至 0.156m
      const zNew = oz * 2 * halfW;
      const frontX = 0.042 * (1 - u) + 0.022 * u;
      const backDepth = 0.028 * (1 - u) + 0.016 * u;
      const xNew = ox >= 0 ? frontX : -backDepth;
      p.setXYZ(i, xNew, oy, zNew);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return tracker.geo(g);
  })();
  const soundboard = new THREE.Mesh(sbPlateGeo, M.creamWood);
  soundboard.castShadow = true;
  soundboard.receiveShadow = true;

  // 背面圆润收窄弧形共鸣腔体（-X 侧半椭圆箱腹，与面板严丝合缝贴合）
  const sbShellGeo = (() => {
    const g = new THREE.CylinderGeometry(0.075, 0.215, sbLen - 0.02, 16, 12, false, Math.PI, Math.PI);
    g.translate(0, sbLen * 0.5, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      p.setX(i, p.getX(i) * 0.82 - 0.015);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return tracker.geo(g);
  })();
  const sbShell = new THREE.Mesh(sbShellGeo, M.sculptGold);
  sbShell.castShadow = true;

  // 正面中央鎏金弦骨嵌条 + 左右梯形收窄金边饰条
  const sbCenterRibGeo = (() => {
    const g = new THREE.BoxGeometry(0.024, sbLen - 0.08, 0.044, 1, 10, 1);
    g.translate(0, sbLen * 0.5, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const oy = p.getY(i);
      const u = Math.max(0, Math.min(1, oy / sbLen));
      const frontX = 0.042 * (1 - u) + 0.022 * u;
      const wScale = 1.0 - 0.36 * u;
      p.setX(i, p.getX(i) + frontX);
      p.setZ(i, p.getZ(i) * wScale);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return tracker.geo(g);
  })();
  const sbTrim = new THREE.Mesh(sbCenterRibGeo, M.sculptGold);
  soundboardGroup.add(soundboard, sbShell, sbTrim);

  [-1, 1].forEach((sideZ) => {
    const edgeCurve = new THREE.LineCurve3(
      new THREE.Vector3(0.044, 0.03, sideZ * 0.222),
      new THREE.Vector3(0.024, sbLen - 0.02, sideZ * 0.076)
    );
    soundboardGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(edgeCurve, 12, 0.010, 6, false)), M.gold));
  });
  harpGroup.add(soundboardGroup);

  // 4) S 形优美弧线鎏金琴颈（精准衔接立柱柱头 (0.46, 2.74) 与音箱顶口 (-0.56, 2.12)）+ 弯钩套接金领
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.46, 2.74, 0),
    new THREE.Vector3(0.16, 2.49, 0),
    new THREE.Vector3(-0.20, 2.28, 0),
    new THREE.Vector3(-0.56, 2.12, 0),
  ]);
  const harpNeck = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(neckCurve, 28, 0.064, 12, false)), M.sculptGold);
  harpNeck.castShadow = true;
  // 琴颈左端弯钩套口与共鸣箱顶口无缝咬合
  const kneeJoint = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.088, 16, 12)), M.sculptGold);
  kneeJoint.scale.set(1.12, 0.92, 1.08);
  kneeJoint.position.copy(sbTop);
  const kneeCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.018, 10, 20)), M.brass);
  kneeCollar.position.copy(sbTop).addScaledVector(sbVec.clone().normalize(), -0.05);
  kneeCollar.rotation.set(Math.PI * 0.5, 0, sbAngleZ);
  harpGroup.add(harpNeck, kneeJoint, kneeCollar);

  // 5) 16 根逐根按精确上锚点 topPt 与音箱中轴精确下锚点 botPt 矢量生成的琴弦（100% 首尾扎入琴颈与共鸣箱，零悬空断弦！）
  const harpStrings = [];
  const upAxis = new THREE.Vector3(0, 1, 0);
  const pegGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.055, 6));
  pegGeo.rotateX(Math.PI * 0.5);
  const bridgePinGeo = tracker.geo(new THREE.SphereGeometry(0.012, 8, 6));
  for (let i = 0; i < 16; i++) {
    const u = (i + 0.5) / 16;
    const tNeck = 0.08 + u * 0.80;
    const topPt = neckCurve.getPoint(tNeck);
    const sbFrac = 0.07 + u * 0.80;
    const frontOff = 0.042 * (1 - sbFrac) + 0.022 * sbFrac;
    const botPt = new THREE.Vector3()
      .lerpVectors(sbBot, sbTop, sbFrac)
      .addScaledVector(sbNormal, frontOff);
    const dir = new THREE.Vector3().subVectors(topPt, botPt);
    const exactLen = dir.length();
    const dirNorm = dir.clone().divideScalar(Math.max(0.001, exactLen));
    const strColor = i % 7 === 0 ? 0xf87171 : (i % 7 === 3 ? 0x60a5fa : 0xfff7d6);
    const strMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: strColor,
      emissive: 0xfcd34d,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.72,
    }));
    // 上下各深入 2.2cm 扎进琴颈与音箱中脊，视觉 100% 实接零悬空！
    const strMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0068, 0.0068, exactLen + 0.044, 6)), strMat);
    const midPt = new THREE.Vector3().addVectors(topPt, botPt).multiplyScalar(0.5);
    strMesh.position.copy(midPt);
    strMesh.quaternion.setFromUnitVectors(upAxis, dirNorm);
    // 顶部调音弦轴与底部音箱码钉
    const peg = new THREE.Mesh(pegGeo, M.brass);
    peg.position.set(topPt.x, topPt.y, 0.048);
    const pin = new THREE.Mesh(bridgePinGeo, M.brass);
    pin.position.copy(botPt);
    harpGroup.add(strMesh, peg, pin);
    harpStrings.push({ mesh: strMesh, mat: strMat, baseX: midPt.x, energy: 0 });
  }

  // 古典路易十五低矮四脚雕花拉扣竖琴琴凳（外移留出 >= 0.42m 充裕演奏净空，彻底零穿模！）
  const harpBench = new THREE.Group();
  harpBench.position.set(6.72, 0, -2.02);
  harpBench.rotation.y = -0.42;
  [[-0.26, -0.17], [0.26, -0.17], [-0.26, 0.17], [0.26, 0.17]].forEach(([lx, lz]) => {
    const leg = buildCabrioleLeg(0.36, Math.sign(lx) * 0.036, Math.sign(lz) * 0.036);
    leg.position.set(lx, 0, lz);
    harpBench.add(leg);
  });
  const hbFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.065, 0.42)), M.gold);
  hbFrame.position.y = 0.375;
  const hbCushion = new THREE.Mesh(
    makePlumpCushionGeo(0.58, 0.11, 0.38, { segX: 14, segY: 6, segZ: 10, crown: 0.036, tufts: [[-0.14, 0], [0.14, 0]] }),
    M.velvetCream
  );
  hbCushion.position.y = 0.45;
  hbCushion.castShadow = true;
  [-0.14, 0.14].forEach((bx) => {
    const bBtn = new THREE.Mesh(tuftBtnGeo, M.sculptGold);
    bBtn.scale.set(0.85, 0.42, 0.85);
    bBtn.position.set(bx, 0.515, 0);
    harpBench.add(bBtn);
  });
  harpBench.add(hbFrame, hbCushion);
  group.add(harpBench);

  const musicStand = new THREE.Group();
  musicStand.position.set(8.68, 0, -2.35);
  musicStand.rotation.y = -0.72;
  const msPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.034, 1.24, 8)), M.brass);
  msPole.position.y = 0.62;
  const msBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.26, 0.055, 12)), M.brass);
  msBase.position.y = 0.028;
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
  const msDesk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.42, 0.035)), M.gold);
  msDesk.position.set(0, 1.30, 0);
  msDesk.rotation.x = -0.38;
  const msSheet = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.52, 0.36)), tracker.mat(new THREE.MeshStandardMaterial({ map: scoreTex, roughness: 0.7 })));
  msSheet.position.set(0, 1.31, 0.025);
  msSheet.rotation.x = -0.38;
  musicStand.add(msPole, msBase, msDesk, msSheet);
  group.add(musicStand);

  const harpLight = new THREE.PointLight(0xffe194, 1.45, 9.5, 1.7);
  harpLight.position.set(7.85, 3.55, -2.15);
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

  // 黄铜手摇曲柄（带机箱壁穿孔护圈，严密咬合右侧箱板 x=0.32）与完整支架/肘管/唱臂/唱头机构
  const crankPivot = new THREE.Group();
  crankPivot.position.set(0.32, 1.18, 0);
  const crankEscutcheon = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.040, 0.018, 12)), M.brass);
  crankEscutcheon.rotation.z = Math.PI * 0.5;
  crankEscutcheon.position.x = 0.005;
  const crankArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.03, 0.03)), M.brass);
  crankArm.position.x = 0.07;
  const crankKnob = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.09, 8)), M.mahogany);
  crankKnob.rotation.z = Math.PI * 0.5;
  crankKnob.position.set(0.15, 0.06, 0);
  crankPivot.add(crankEscutcheon, crankArm, crankKnob);
  gramGroup.add(crankPivot);

  // 黄铜底座法兰 + 竖向传声立柱 + 弧形支撑肘管 + 转轴球节（严密连牢机箱顶面 y=1.33、唱臂与喇叭尾管 y=1.54，零悬空）
  const gramMountFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.066, 0.028, 16)), M.brass);
  gramMountFlange.position.set(-0.22, 1.342, -0.20);
  const gramPedestalPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 0.21, 14)), M.brass);
  gramPedestalPost.position.set(-0.22, 1.435, -0.20);
  const gramBracketCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.25, 1.335, -0.23),
    new THREE.Vector3(-0.285, 1.425, -0.255),
    new THREE.Vector3(-0.265, 1.505, -0.235),
    new THREE.Vector3(-0.22, 1.54, -0.20),
  ]);
  const gramSupportElbow = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(gramBracketCurve, 16, 0.018, 8, false)),
    M.brass
  );
  const gramSwivelHub = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 14, 12)), M.gold);
  gramSwivelHub.position.set(-0.22, 1.54, -0.20);
  const gramToneCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.010, 8, 16)), M.gold);
  gramToneCollar.rotation.x = Math.PI * 0.5;
  gramToneCollar.position.set(-0.22, 1.465, -0.20);
  gramGroup.add(gramMountFlange, gramPedestalPost, gramSupportElbow, gramSwivelHub, gramToneCollar);

  // 弯曲黄铜唱臂（自转轴连至唱盘上方）+ 圆形拾音唱头盒 + 贴触黑胶表面的钢唱针
  const toneArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, 1.465, -0.20),
    new THREE.Vector3(-0.15, 1.448, -0.175),
    new THREE.Vector3(-0.04, 1.418, -0.135),
    new THREE.Vector3(0.062, 1.388, -0.095),
  ]);
  const toneArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(toneArmCurve, 16, 0.014, 8, false)), M.brass);
  const reproducerHead = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 16)), M.gold);
  reproducerHead.rotation.set(0.32, 0.38, Math.PI * 0.5);
  reproducerHead.position.set(0.068, 1.384, -0.092);
  const stylusNeedle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0025, 0.004, 0.042, 6)), M.brass);
  stylusNeedle.rotation.z = -0.22;
  stylusNeedle.position.set(0.072, 1.362, -0.090);
  gramGroup.add(toneArm, reproducerHead, stylusNeedle);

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
  // 壁灯前移至 BACK_Z + 0.34 并配雪瓷镀金壁柱底座，彻底脱离 pilFluteGeo (+0.285) 与 near.js 凹槽石肋 (+0.331) 穿模
  const sconcePlinthGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.44, 0.10));
  const sconcePlinthTrimGeo = tracker.geo(new THREE.BoxGeometry(0.34, 0.46, 0.022));
  const sconceCoords = [
    [-11.3, 4.1, BACK_Z + 0.34, 0],
    [-3.45, 4.1, BACK_Z + 0.34, 0],
    [3.45, 4.1, BACK_Z + 0.34, 0],
    [11.4, 4.1, BACK_Z + 0.34, 0],
  ];
  sconceCoords.forEach(([sx, sy, sz]) => {
    const sc = new THREE.Group();
    sc.position.set(sx, sy, sz);
    const plinth = new THREE.Mesh(sconcePlinthGeo, M.porcelainTrim);
    plinth.position.set(0, 0, -0.05);
    const plinthTrim = new THREE.Mesh(sconcePlinthTrimGeo, M.gold);
    plinthTrim.position.set(0, 0, -0.008);
    const backplate = new THREE.Mesh(pSconcePlateGeo, M.gold);
    backplate.scale.set(1.0, 1.0, 0.26);
    backplate.position.z = 0.018;
    const arm = new THREE.Mesh(pSconceArmGeo, M.gold);
    arm.position.z = 0.018;
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffcf78,
      emissiveIntensity: 1.4,
      roughness: 0.15,
      side: THREE.DoubleSide,
    }));
    const shade = new THREE.Mesh(pSconceShadeGeo, bulbMat);
    shade.position.set(0, 0.06, 0.238);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd584,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.18, 0.258);
    halo.scale.set(1.25, 1.25, 1);
    sc.add(plinth, plinthTrim, backplate, arm, shade, halo);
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
    // 10 枝自然微弯收细的真实叶片枝条 + 柔润多瓣白粉玫瑰花朵
    for (let b = 0; b < 10; b++) {
      const a = (b / 10) * Math.PI * 2 + idx * 0.3;
      const rOut = 0.40 + (b % 3) * 0.15;
      const topY = 1.24 + (b % 3) * 0.18;
      const frondCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.07, 0.62, Math.sin(a) * 0.07),
        new THREE.Vector3(Math.cos(a) * rOut * 0.36, 0.94 + (b % 2) * 0.10, Math.sin(a) * rOut * 0.36),
        new THREE.Vector3(Math.cos(a) * rOut * 0.72, topY, Math.sin(a) * rOut * 0.72),
        new THREE.Vector3(Math.cos(a) * rOut, topY - 0.16, Math.sin(a) * rOut),
      ]);
      ug.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(frondCurve, 12, 0.0085, 6, false)), hedgeMat));
      for (const tv of [0.38, 0.68, 0.94]) {
        const pt = frondCurve.getPoint(tv);
        const lf = new THREE.Mesh(sculptedLeafGeo, hedgeMat);
        lf.scale.setScalar(1.18);
        lf.position.copy(pt);
        lf.rotation.order = 'YXZ';
        lf.rotation.y = -a + Math.PI * 0.5 + (tv > 0.6 ? 0.18 : -0.18);
        lf.rotation.x = 0.82 + tv * 0.36;
        ug.add(lf);
      }
      if (b % 2 === 0) {
        const tip = frondCurve.getPoint(0.92);
        const bloom = buildSculptedRoseHead(b % 4 === 0 ? roseBloomMat : blushBloomMat, 0.96);
        bloom.position.set(tip.x, tip.y + 0.04, tip.z);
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

  // 1. 三道轻盈克制的斜阳丁达尔体积光束（严控亮度绝不将窗外花园烧白，并显式标记避免引擎叠加额外光柱）
  const sunShafts = [];
  [-1.95, 0.0, 1.95].forEach((sx, idx) => {
    const shaft = H.createVolumetricShaft(tracker, {
      topR: 0.56,
      botR: 1.56,
      height: 10.6,
      color: 0xffe8ba,
      opacity: 0.10,
      readabilityBoost: 0.72,
    });
    shaft.mesh.position.set(sx + 0.55, 2.65, -1.15);
    shaft.mesh.rotation.set(0.60, 0, -0.20 + idx * 0.03);
    shaft.mesh.userData = shaft.mesh.userData || {};
    shaft.mesh.userData.isVolumetricShaft = true;
    group.add(shaft.mesh);
    sunShafts.push(shaft);
  });

  // 2. 粒子系统 ①：斜阳淡暖金径向羽化微尘（聚焦窗前光束，避开油画暗底区域，彻底告别白雪点！）
  const { tex: softDustTex } = makeCanvasTex(128, 128, (c, w, h) => {
    const rg = c.createRadialGradient(w * 0.5, h * 0.5, 1, w * 0.5, h * 0.5, w * 0.48);
    rg.addColorStop(0.0, 'rgba(255,238,192,0.72)');
    rg.addColorStop(0.32, 'rgba(255,222,152,0.28)');
    rg.addColorStop(0.68, 'rgba(255,208,128,0.06)');
    rg.addColorStop(1.0, 'rgba(255,204,120,0.0)');
    c.fillStyle = rg;
    c.fillRect(0, 0, w, h);
  });
  const dustCount = 96;
  const dustPos = new Float32Array(dustCount * 3);
  const dustMeta = [];
  for (let i = 0; i < dustCount; i++) {
    const inShaft = i < 72;
    let bx = inShaft ? ((Math.random() - 0.5) * 7.2) : (-2.8 + Math.random() * 10.8);
    let by = inShaft ? (0.75 + Math.random() * 4.4) : (0.65 + Math.random() * 2.55);
    let bz = inShaft ? (-3.8 + Math.random() * 5.0) : (-2.2 + Math.random() * 3.8);
    if (bx < -3.6 && by > 3.0 && bz < -2.4) {
      bx = -2.4 + Math.random() * 5.6;
    }
    dustPos[i * 3] = bx;
    dustPos[i * 3 + 1] = by;
    dustPos[i * 3 + 2] = bz;
    dustMeta.push({ bx, by, bz, sp: 0.30 + Math.random() * 0.55, ph: Math.random() * Math.PI * 2 });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: softDustTex,
    color: 0xffe2a8,
    size: 0.095,
    transparent: true,
    opacity: 0.30,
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
    sp.position.set(7.85, 1.5, -2.65);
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
  portalPack.spawns.default = [-0.35, 0.85];
  // 轻微抬升地毯区域出口微光地标 y，彻底杜绝与地毯的 Z-fighting 锯齿残片
  for (const pm of portalPack.markers) {
    if (pm && pm.group) pm.group.position.y = 0.006;
  }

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
    m.group.position.set(x, 0.006, z);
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
      x: 7.85,
      z: -1.15,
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
        api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 5.4, x: 7.85, y: 3.1, z: -2.35 });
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
          s.sp.position.set(3.22 + (Math.random() - 0.5) * 0.36, TABLE_Y + 0.14, -0.15 + (Math.random() - 0.5) * 0.22);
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
  addInterMarker(7.85, -1.15, 0xfde68a);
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

    // 3. 落地窗玻璃与三道丁达尔体积光色温实时随昼夜/闪电切换（严控窗面亮度与雾度，杜绝白板过曝！）
    const shaftCol = duskF > 0.42 ? 0xffb370 : nightF > 0.45 ? 0x9ec5ff : 0xffe8ba;
    const shaftBaseOp = (0.055 + sunF * 0.055 + duskF * 0.065 + nightF * 0.04 + flash * 0.22) * (1 - fogD * 0.35);
    sunShafts.forEach((sh, i) => {
      sh.setState(shaftCol, shaftBaseOp * (i === 1 ? 1.06 : 0.90), elapsed + i * 0.7);
    });
    frenchGlassMat.emissive.setHex(flash > 0.15 ? 0xdbeafe : shaftCol);
    frenchGlassMat.emissiveIntensity = 0.03 + sunF * 0.04 + duskF * 0.06 + nightF * 0.04 + flash * 0.55;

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
    dustMat.color.setHex(nightF > 0.45 ? 0x9ec5eb : duskF > 0.42 ? 0xffc688 : 0xffe2a8);
    dustMat.opacity = 0.16 + sunF * 0.17 + duskF * 0.15 + nightF * 0.08;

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
      n.sp.position.set(7.85 + Math.cos(ang) * r, 0.95 + n.age * n.speedY, -2.65 + Math.sin(ang) * r);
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

      // 探测窗外左侧树（treeL，已外移至 world x ≈ -5.5, z ≈ -10.8），可逆替换为阳光银桦树
      if (obj.isGroup && !found.cherryTreeGroup) {
        obj.getWorldPosition(tmpWorld);
        if (Math.abs(tmpWorld.x - (-5.5)) < 0.45 && Math.abs(tmpWorld.z - (-10.8)) < 0.45 && obj.children.length >= 2) {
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
      color: 0xf4f9ff,
      emissive: new THREE.Color(0xffe7bd),
      emissiveIntensity: 0.04,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 0.92,
      transparent: true,
      opacity: 0.08,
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
      color: 0x547260,
      map: (() => {
        if (typeof document === 'undefined' || !document.createElement) return null;
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        const grd = g.createLinearGradient(0, 0, 0, 256);
        grd.addColorStop(0, '#4a6858');
        grd.addColorStop(0.55, '#597865');
        grd.addColorStop(1, '#66816f');
        g.fillStyle = grd;
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 180; i++) {
          const x = (i * 53) % 256, y = (i * 97) % 256;
          g.fillStyle = i % 2 === 0 ? 'rgba(138,168,112,0.16)' : 'rgba(42,68,46,0.16)';
          g.beginPath(); g.ellipse(x, y, 10 + (i % 16), 6 + (i % 9), (i % 4) * 0.5, 0, Math.PI * 2); g.fill();
        }
        const t = new THREE.CanvasTexture(c);
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(3, 2);
        if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        return tracker.tex(t);
      })(),
      roughness: 0.92,
      metalness: 0.02,
    })),
    extWhiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfdfbf4,
      emissive: new THREE.Color(0xefe6d0),
      emissiveIntensity: 0.05,
      roughness: 0.58,
    })),
    extChampagneRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf9e5c6,
      emissive: new THREE.Color(0xe6c894),
      emissiveIntensity: 0.05,
      roughness: 0.58,
    })),
    extPinkRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4a8b8,
      emissive: new THREE.Color(0x9e3b52),
      emissiveIntensity: 0.05,
      roughness: 0.60,
    })),
    extIceBlossom: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0e8fc,
      emissive: new THREE.Color(0x7cb8f0),
      emissiveIntensity: 0.05,
      roughness: 0.58,
    })),
    extWater: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7cbbe8,
      emissive: new THREE.Color(0x2d689c),
      emissiveIntensity: 0.14,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
    extLampCore: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xf5dfa2,
    })),
  };

  // ---------------------------------------------------------------------------
  // 3. 后墙精准开透窗（东西两翼高大阳光拱窗 + 中央巨幅法式花窗深石内壁）
  // ---------------------------------------------------------------------------
  // 3a. 隐藏原平直天空板，透出后方微弧全景画幅 parlor_far.webp
  if (found.gardenSky) {
    hideTemporarily(found.gardenSky);
  }

  // 3b. 保持中央落地花窗极度清透，杜绝窗面泛白雾化
  if (found.frenchGlass && found.frenchGlass.material) {
    const fgMat = found.frenchGlass.material;
    const prevOp = fgMat.opacity;
    const prevDW = fgMat.depthWrite;
    fgMat.opacity = 0.07;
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

    // 顶部椭圆拱券内衬筒壁（严格贴合 parlor.js 椭圆拱 fwArch 圆心 y=5.28、半轴 3.07×1.195，绝无灰缝错位）
    const soffitGeo = tracker.geo(
      new THREE.CylinderGeometry(3.07, 3.07, 0.52, 32, 1, true, -Math.PI * 0.5, Math.PI)
    );
    soffitGeo.rotateX(-Math.PI * 0.5);
    const soffit = new THREE.Mesh(soffitGeo, mats.revealStone);
    soffit.scale.set(1.0, 1.195 / 3.07, 1.0);
    soffit.position.set(CENTER_WINDOW.cx, 5.28, BACK_Z - 0.24);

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
  // 4. 窗外纯户外雪瓷阳光花园微弧全景画幅 assets/world3d/backdrops/garden_far.webp
  //    彻底告别室内图误现窗外梁框；晴朗蓝天白云精准烘托椭圆大拱窗 5 根金色放射棂！
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/garden_far.webp',
    fallbackType: 'garden',
    width: 62,
    height: 21.6,
    curveRadius: 92,
    fog: false,
    opacity: 1.0,
    tint: 0xdceaf6,
    edgeFade: false,
    emissiveIntensity: 0.14,
    parallax: 0.12,
    segsX: 40,
    segsY: 4,
    depthWrite: true,
  });
  if (backdrop.material) {
    backdrop.material.envMapIntensity = 0.14;
    backdrop.material.needsUpdate = true;
  }
  backdrop.group.position.set(0, 2.65, -15.6);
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
  const lampOrbGeo = tracker.geo(new THREE.SphereGeometry(0.145, 14, 12));
  const lampCapGeo = tracker.geo(new THREE.ConeGeometry(0.20, 0.18, 8));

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

  // 5d. 多层柔和立体花叶簇（窗顶与花廊拱架柔和花蔓 + 庭院中央三层雪瓷喷泉 + 立体玫瑰花篱 + 圆润树冠，彻底消灭尖角折纸树！）
  const extFoliageClusters = [];
  const extTrees = [];

  function applyWinterFrostCanopy(treeHandle, hexTint = 0xb6cdc7) {
    if (!treeHandle || !treeHandle.group) return;
    treeHandle.group.traverse((obj) => {
      if (obj && obj.isMesh && obj.material && obj.material.alphaTest > 0 && obj.material.color) {
        obj.material.color.setHex(hexTint);
        obj.material.needsUpdate = true;
      }
    });
  }

  // 可逆隐藏 parlor.js 左侧树（如有）并替换为霜绿冷调银桦树（外移至 x=-5.5 远离中央蓝天窗格，呼应冬日花园远景）
  if (found.cherryTreeGroup) {
    hideTemporarily(found.cherryTreeGroup);
    const birchL = H.createStylizedTree(tracker, { style: 'birch', scale: 0.98, seed: 3 });
    birchL.group.position.set(-5.5, -0.05, -10.8);
    applyWinterFrostCanopy(birchL, 0xb6cdc8);
    exteriorGroup.add(birchL.group);
    extTrees.push(birchL);
  }

  // 若旧花廊残留硬球/十二面体则一并隐藏
  if (found.pergolaOrnaments.length > 0) {
    for (let i = 0; i < found.pergolaOrnaments.length; i++) {
      hideTemporarily(found.pergolaOrnaments[i]);
    }
  }

  // 立体多瓣小玫瑰花簇构造器（用于花钵与花篱点缀，彻底替代生硬十二面体）
  const extPetalGeo = tracker.geo(new THREE.CircleGeometry(0.068, 7));
  function createExtRoseCluster(mat, scale = 1.0) {
    const rg = new THREE.Group();
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(extPetalGeo, mat);
      pet.position.set(Math.cos(a) * 0.036, 0.02, Math.sin(a) * 0.036);
      pet.rotation.set(-0.65, a, 0.25);
      rg.add(pet);
    }
    const core = new THREE.Mesh(extPetalGeo, mat);
    core.scale.setScalar(0.65);
    core.position.y = 0.04;
    core.rotation.x = -Math.PI * 0.5;
    rg.add(core);
    rg.scale.setScalar(scale);
    return rg;
  }

  // 窗外双层花廊拱架上的非对称连续 3D 雕塑攀藤（彻底废弃齐平顶边 variant:'vine' 绿卡片，
  // 沿 pergolaVinePaths 曲线逐段直接生长立体曲面杯弧藤叶 sculptedLeafGeo + 多瓣玫瑰，零平顶、零悬空片！）
  const vineLeafShape = new THREE.Shape();
  vineLeafShape.moveTo(0, 0);
  vineLeafShape.quadraticCurveTo(0.056, 0.052, 0.038, 0.132);
  vineLeafShape.quadraticCurveTo(0.012, 0.180, 0, 0.212);
  vineLeafShape.quadraticCurveTo(-0.012, 0.180, -0.038, 0.132);
  vineLeafShape.quadraticCurveTo(-0.056, 0.052, 0, 0);
  const sculptedLeafGeo = tracker.geo((() => {
    const g = new THREE.ShapeGeometry(vineLeafShape, 7);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i), ly = p.getY(i);
      const t = Math.max(0, Math.min(1, ly / 0.212));
      p.setZ(i, Math.sin(t * Math.PI) * 0.026 - t * t * 0.034 + Math.abs(lx) * 0.24);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })());
  const vineWoodMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c4a3a, roughness: 0.86, metalness: 0.02 }));
  const vineShootMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3f6152, roughness: 0.80, metalness: 0.02 }));
  const vineLeafDeepMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3c6050, roughness: 0.74, side: THREE.DoubleSide }));
  const vineLeafFreshMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c806e, roughness: 0.68, side: THREE.DoubleSide }));
  const vineTendrilGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.008, 0.24, 5));

  // 单座古典石柱花廊（世界 z = -8.35，柱心 x=±2.18，rShaft=0.118..0.098，柱帽 ±0.18，archMain R=2.18 rTube=0.105）
  // 解析螺旋贴面路径：外扩至大理石柱身、方柱帽、拱环与拱心石表面 +0.038m 缠绕，主藤/副藤/叶片/玫瑰 100% 零切穿石体！
  const PERGOLA_Z = -8.35;
  const PERGOLA_R = 2.18;
  const PERGOLA_SPRING_Y = 2.35;
  const PERGOLA_TUBE_R = 0.105;

  function buildPergolaHelixPts(side, endAlpha, twistTurns) {
    const out = [];
    const colSteps = 14;
    const phiEnd = Math.PI * 0.5;
    const phiStart = phiEnd - side * Math.PI * 2.0;
    for (let i = 0; i <= colSteps; i++) {
      const u = i / colSteps;
      const y = 0.62 + u * (PERGOLA_SPRING_Y - 0.62);
      const phi = phiStart + (phiEnd - phiStart) * u;
      const rShaft = 0.118 - Math.max(0, Math.min(1, (y - 0.60) / 1.72)) * 0.020;
      const rBox = 0.18 / Math.max(Math.abs(Math.cos(phi)), Math.abs(Math.sin(phi)), 0.707);
      const abacusBump = Math.exp(-Math.pow((y - PERGOLA_SPRING_Y) / 0.15, 2));
      const r = rShaft + 0.038 + abacusBump * Math.max(0, rBox - rShaft + 0.012);
      out.push(new THREE.Vector3(
        side * PERGOLA_R + Math.cos(phi) * r,
        y,
        PERGOLA_Z + Math.sin(phi) * r
      ));
    }

    const archSteps = 20;
    const startAlpha = side < 0 ? Math.PI : 0.0;
    for (let j = 1; j <= archSteps; j++) {
      const v = j / archSteps;
      const alpha = startAlpha + (endAlpha - startAlpha) * v;
      const cx = PERGOLA_R * Math.cos(alpha);
      const cy = PERGOLA_SPRING_Y + PERGOLA_R * Math.sin(alpha);
      const theta = Math.PI * 0.5 + v * Math.PI * 2.0 * twistTurns;
      const abacusArchBump = Math.exp(-Math.pow((cy - PERGOLA_SPRING_Y) / 0.18, 2));
      const keyBump = Math.exp(-Math.pow(cx / 0.24, 2));
      const rWrap = PERGOLA_TUBE_R + 0.038 + abacusArchBump * 0.088 + keyBump * 0.045;
      const erX = Math.cos(alpha);
      const erY = Math.sin(alpha);
      out.push(new THREE.Vector3(
        cx + erX * rWrap * Math.cos(theta),
        cy + erY * rWrap * Math.cos(theta),
        PERGOLA_Z + rWrap * Math.sin(theta)
      ));
    }
    return out;
  }

  function evalPergolaOutwardNormal(pt, side, out) {
    if (pt.y <= PERGOLA_SPRING_Y) {
      out.set(pt.x - side * PERGOLA_R, 0, pt.z - PERGOLA_Z);
    } else {
      const a = Math.atan2(pt.y - PERGOLA_SPRING_Y, pt.x);
      const cx = PERGOLA_R * Math.cos(a);
      const cy = PERGOLA_SPRING_Y + PERGOLA_R * Math.sin(a);
      out.set(pt.x - cx, pt.y - cy, pt.z - PERGOLA_Z);
    }
    if (out.lengthSq() < 1e-6) out.set(0, 0, 1);
    else out.normalize();
    return out;
  }

  const pergolaVinePaths = [
    // 左侧石柱贴面螺旋攀援、绕过方柱帽并轻拂拱心石前缘的蓬松主玫瑰藤
    {
      side: -1,
      pts: buildPergolaHelixPts(-1, 0.44 * Math.PI, 1.12),
      leafCount: 44,
      roseTs: [0.22, 0.38, 0.54, 0.70, 0.84, 0.94],
      seedBase: 311,
    },
    // 右侧石柱错落贴面缠绕并轻披右肩的副玫瑰藤（顶部偏右自然留白）
    {
      side: 1,
      pts: buildPergolaHelixPts(1, 0.36 * Math.PI, 0.96),
      leafCount: 30,
      roseTs: [0.26, 0.50, 0.72, 0.90],
      seedBase: 347,
    },
  ];
  const tmpVineNorm = new THREE.Vector3();
  const tmpVineBi = new THREE.Vector3();

  pergolaVinePaths.forEach((vp, vIdx) => {
    const vineGroup = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3(vp.pts, false, 'centripetal', 0.5);
    const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 52, 0.024, 7, false)), vineWoodMat);
    vineGroup.add(stem);

    // 紧贴主藤外侧轻绕的次级细青蔓（严格沿法线 +nOut 与副法线偏移，绝不内陷切石）
    const twinPts = [];
    for (let k = 0; k <= 24; k++) {
      const tk = 0.06 + (k / 24) * 0.90;
      const bp = curve.getPoint(tk);
      const tan = curve.getTangent(tk);
      evalPergolaOutwardNormal(bp, vp.side, tmpVineNorm);
      tmpVineBi.crossVectors(tan, tmpVineNorm).normalize();
      const spiral = tk * Math.PI * 7.0 + vIdx * 1.3;
      const outOff = 0.024 + (0.5 + 0.5 * Math.sin(spiral)) * 0.022;
      const sideOff = Math.cos(spiral) * 0.030;
      twinPts.push(new THREE.Vector3(
        bp.x + tmpVineNorm.x * outOff + tmpVineBi.x * sideOff,
        bp.y + tmpVineNorm.y * outOff + tmpVineBi.y * sideOff,
        bp.z + tmpVineNorm.z * outOff + tmpVineBi.z * sideOff
      ));
    }
    const twinCurve = new THREE.CatmullRomCurve3(twinPts, false, 'centripetal', 0.5);
    vineGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(twinCurve, 44, 0.012, 6, false)), vineShootMat));

    // 沿主藤曲线外表面逐段生长连续 3D 雕塑藤叶串
    let vRng = vp.seedBase;
    const nextV = () => {
      vRng = (vRng * 1664525 + 1013904223) >>> 0;
      return vRng / 4294967296;
    };
    for (let li = 0; li < vp.leafCount; li++) {
      const t = 0.08 + (li / Math.max(1, vp.leafCount - 1)) * 0.89;
      const pt = curve.getPoint(t);
      const tan = curve.getTangent(t);
      evalPergolaOutwardNormal(pt, vp.side, tmpVineNorm);
      tmpVineBi.crossVectors(tan, tmpVineNorm).normalize();
      const baseYaw = Math.atan2(tan.x, tan.z);
      const pairCnt = (li % 3 === 0) ? 3 : 2;
      for (let pi = 0; pi < pairCnt; pi++) {
        const s = pi === 0 ? -1 : (pi === 1 ? 1 : (li % 2 === 0 ? -0.35 : 0.35));
        const lf = new THREE.Mesh(sculptedLeafGeo, (li + pi) % 2 === 0 ? vineLeafDeepMat : vineLeafFreshMat);
        const sc = 0.80 + nextV() * 0.52;
        lf.scale.set(sc * (0.92 + nextV() * 0.18), sc, sc);
        const nPush = 0.022 + nextV() * 0.026;
        const bPush = s * (0.018 + nextV() * 0.024);
        lf.position.set(
          pt.x + tmpVineNorm.x * nPush + tmpVineBi.x * bPush,
          pt.y + tmpVineNorm.y * nPush + tmpVineBi.y * bPush,
          pt.z + tmpVineNorm.z * nPush + tmpVineBi.z * bPush
        );
        lf.rotation.order = 'YXZ';
        lf.rotation.y = baseYaw + s * (0.65 + nextV() * 0.85) + (pi === 2 ? Math.PI * 0.5 : 0);
        lf.rotation.x = 0.72 + nextV() * 0.78;
        lf.rotation.z = s * (0.28 + nextV() * 0.42);
        vineGroup.add(lf);
      }

      // 高位拱肩每隔若干节点向外/前轻垂一缕紧连主藤的小叶串（严格位于石拱外法线侧零切石）
      if (pt.y > 3.15 && li % 5 === 2 && tmpVineNorm.z > -0.15) {
        const dropLen = 0.22 + nextV() * 0.14;
        const rootX = pt.x + tmpVineNorm.x * 0.028;
        const rootY = pt.y + tmpVineNorm.y * 0.018;
        const rootZ = pt.z + Math.max(0.028, tmpVineNorm.z * 0.036);
        const shoot = new THREE.Mesh(vineTendrilGeo, vineShootMat);
        shoot.scale.set(1.0, dropLen / 0.24, 1.0);
        shoot.position.set(rootX, rootY - dropLen * 0.5, rootZ);
        shoot.rotation.z = (nextV() - 0.5) * 0.22;
        vineGroup.add(shoot);
        for (let dl = 0; dl < 3; dl++) {
          const dlf = new THREE.Mesh(sculptedLeafGeo, dl % 2 === 0 ? vineLeafFreshMat : vineLeafDeepMat);
          dlf.scale.setScalar(0.72 - dl * 0.10);
          dlf.position.set(rootX + (dl % 2 === 0 ? 0.025 : -0.025), rootY - 0.06 - dl * (dropLen * 0.32), rootZ + 0.015);
          dlf.rotation.order = 'YXZ';
          dlf.rotation.y = (dl % 2 === 0 ? 0.55 : -0.55) + nextV() * 0.4;
          dlf.rotation.x = 1.95 + dl * 0.16;
          vineGroup.add(dlf);
        }
      }
    }

    // 沿藤曲线外法线面错落绽放多瓣立体玫瑰簇与紧贴花托护叶
    vp.roseTs.forEach((tr, ri) => {
      const rpt = curve.getPoint(tr);
      evalPergolaOutwardNormal(rpt, vp.side, tmpVineNorm);
      const roseMat = (ri + vIdx) % 3 === 0 ? mats.extPinkRose : ((ri + vIdx) % 3 === 1 ? mats.extWhiteRose : mats.extChampagneRose);
      const rose = createExtRoseCluster(roseMat, 1.05 + (ri % 2) * 0.22);
      rose.position.set(
        rpt.x + tmpVineNorm.x * 0.048,
        rpt.y + tmpVineNorm.y * 0.048,
        rpt.z + Math.max(0.042, tmpVineNorm.z * 0.056)
      );
      rose.rotation.set(0.32, ri * 1.1, (ri % 2 === 0 ? 0.18 : -0.18));
      vineGroup.add(rose);
      for (let cp = 0; cp < 3; cp++) {
        const ca = (cp / 3) * Math.PI * 2 + ri * 0.6;
        const guardLeaf = new THREE.Mesh(sculptedLeafGeo, vineLeafFreshMat);
        guardLeaf.scale.setScalar(0.86);
        guardLeaf.position.set(
          rose.position.x + Math.cos(ca) * 0.036,
          rose.position.y - 0.016,
          rose.position.z - tmpVineNorm.z * 0.012
        );
        guardLeaf.rotation.order = 'YXZ';
        guardLeaf.rotation.y = ca;
        guardLeaf.rotation.x = 1.15;
        vineGroup.add(guardLeaf);
      }
    });

    exteriorGroup.add(vineGroup);
    extFoliageClusters.push({
      update(el, env) {
        const ws = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
        vineGroup.rotation.z = Math.sin(el * 1.35 + vIdx * 1.7) * 0.0018 * (0.6 + ws * 1.4);
      },
    });
  });

  // 庭院中轴精雕细纹暖灰雪瓷凡尔赛石盆喷泉（低矮优雅融入 parlor_far.webp 远景，彻底删除白纸漏斗与塑料尖锥水柱！）
  const ftnStoneTex = (() => {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0.0, '#e6e1d8');
    grd.addColorStop(0.45, '#dad4c8');
    grd.addColorStop(0.82, '#c8c0b4');
    grd.addColorStop(1.0, '#b5ada0');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    // 柔和古典雕石细纹与温润包浆阴影
    for (let x = 0; x < 256; x += 16) {
      g.fillStyle = 'rgba(110,100,88,0.12)';
      g.fillRect(x, 0, 2, 256);
      g.fillStyle = 'rgba(255,252,244,0.16)';
      g.fillRect(x + 2, 0, 2, 256);
    }
    for (let i = 0; i < 65; i++) {
      const vx = (i * 47) % 256;
      const vy = (i * 83) % 256;
      g.strokeStyle = i % 2 === 0 ? 'rgba(128,118,104,0.14)' : 'rgba(250,246,238,0.14)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(vx, vy);
      g.quadraticCurveTo(vx + 18, vy + 10, vx + 34, vy - 6);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return tracker.tex(t);
  })();
  const ftnStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6e0d6,
    map: ftnStoneTex,
    bumpMap: marbleBump || ashlarBump,
    bumpScale: 0.022,
    roughness: 0.66,
    metalness: 0.04,
  }));
  const ftnInnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa4ae,
    roughness: 0.72,
    metalness: 0.05,
  }));
  const ftnRippleMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(0x7cc0e8) },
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
      uniform vec3 uTint;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float ring1 = sin(r * 24.0 - uTime * 3.8) * 0.5 + 0.5;
        float ring2 = sin(r * 42.0 - uTime * 5.2 + atan(p.y, p.x) * 3.0) * 0.5 + 0.5;
        float sparkle = pow(ring1 * 0.65 + ring2 * 0.35, 3.0) * smoothstep(1.0, 0.15, r);
        vec3 deepCol = uTint * 0.62;
        vec3 rimCol = mix(uTint, vec3(0.95, 0.98, 1.0), 0.45);
        vec3 col = mix(deepCol, rimCol, 0.35 + 0.55 * sparkle);
        float alpha = smoothstep(1.02, 0.92, r) * (0.76 + 0.18 * sparkle);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, -0.04, -10.6);
  // 下层宽口径暖灰雪瓷石盆（32 细分光滑阶梯基座 + 微弧肚壁 + 光滑滚边线脚）
  const ftnBasinGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(1.48, 0.0),
    new THREE.Vector2(1.50, 0.06),
    new THREE.Vector2(1.38, 0.10),
    new THREE.Vector2(1.34, 0.24),
    new THREE.Vector2(1.40, 0.38),
    new THREE.Vector2(1.46, 0.43),
    new THREE.Vector2(1.32, 0.44),
    new THREE.Vector2(1.24, 0.22),
    new THREE.Vector2(0.004, 0.22),
  ], 32));
  const ftnBasin = new THREE.Mesh(ftnBasinGeo, ftnStoneMat);
  const ftnCopingRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.39, 0.068, 12, 36)), ftnStoneMat);
  ftnCopingRim.rotation.x = Math.PI * 0.5;
  ftnCopingRim.position.y = 0.43;
  const ftnPoolFloor = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.28, 32)), ftnInnerMat);
  ftnPoolFloor.rotation.x = -Math.PI * 0.5;
  ftnPoolFloor.position.y = 0.23;

  // 中央经典雕花石柱座 + 浅阔盘形承水石碟 + 精致雕花睡莲出水头（总高 1.42m，视野通透不遮背景庭院！）
  const ftnPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.22),
    new THREE.Vector2(0.36, 0.22),
    new THREE.Vector2(0.32, 0.32),
    new THREE.Vector2(0.20, 0.52),
    new THREE.Vector2(0.26, 0.72),
    new THREE.Vector2(0.18, 0.88),
    new THREE.Vector2(0.46, 0.96),
    new THREE.Vector2(0.72, 1.06),
    new THREE.Vector2(0.76, 1.11),
    new THREE.Vector2(0.66, 1.12),
    new THREE.Vector2(0.56, 1.04),
    new THREE.Vector2(0.14, 1.02),
    new THREE.Vector2(0.11, 1.24),
    new THREE.Vector2(0.14, 1.32),
    new THREE.Vector2(0.07, 1.39),
    new THREE.Vector2(0.004, 1.43),
  ], 32));
  const ftnPed = new THREE.Mesh(ftnPedGeo, ftnStoneMat);
  const ftnUpperRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.036, 10, 32)), ftnStoneMat);
  ftnUpperRim.rotation.x = Math.PI * 0.5;
  ftnUpperRim.position.y = 1.10;
  const ftnPedGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.016, 8, 24)), mats.gold);
  ftnPedGoldRing.rotation.x = Math.PI * 0.5;
  ftnPedGoldRing.position.y = 0.72;

  const ftnWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.33, 32)), ftnRippleMat);
  ftnWater.rotation.x = -Math.PI * 0.5;
  ftnWater.position.y = 0.39;
  const ftnBowlWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.66, 28)), ftnRippleMat);
  ftnBowlWater.rotation.x = -Math.PI * 0.5;
  ftnBowlWater.position.y = 1.09;

  // 柔光弧形抛物线水丝（6 股上弧 + 6 股落水溢流弧，彻底告别塑料圆锥柱！）
  const ftnSilkMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f5ff,
    emissive: new THREE.Color(0x93d2fa),
    emissiveIntensity: 0.24,
    roughness: 0.08,
    metalness: 0.04,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  }));
  const ftnArcPaths = [];
  for (let wi = 0; wi < 6; wi++) {
    const a = (wi / 6) * Math.PI * 2 + 0.26;
    const ca = Math.cos(a), sa = Math.sin(a);
    const upperArc = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 0.04, 1.40, sa * 0.04),
      new THREE.Vector3(ca * 0.28, 1.66, sa * 0.28),
      new THREE.Vector3(ca * 0.52, 1.09, sa * 0.52)
    );
    const lowerArc = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 0.70, 1.09, sa * 0.70),
      new THREE.Vector3(ca * 0.94, 0.92, sa * 0.94),
      new THREE.Vector3(ca * 1.04, 0.39, sa * 1.04)
    );
    fountainGroup.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(upperArc, 14, 0.011, 6, false)), ftnSilkMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lowerArc, 14, 0.012, 6, false)), ftnSilkMat)
    );
    ftnArcPaths.push(upperArc, lowerArc);
  }
  // 28 颗柔光喷泉水雾微珠（沿抛物线水丝轻盈飞溅，零每帧 GC）
  const ftnDropCount = 28;
  const ftnDropPos = new Float32Array(ftnDropCount * 3);
  const ftnDropMeta = [];
  for (let di = 0; di < ftnDropCount; di++) {
    const path = ftnArcPaths[di % ftnArcPaths.length];
    const phase = (di / ftnDropCount);
    const pt = path.getPoint(phase);
    ftnDropPos[di * 3] = pt.x;
    ftnDropPos[di * 3 + 1] = pt.y;
    ftnDropPos[di * 3 + 2] = pt.z;
    ftnDropMeta.push({ path, phase, speed: 0.65 + (di % 4) * 0.14 });
  }
  const ftnDropGeo = tracker.geo(new THREE.BufferGeometry());
  ftnDropGeo.setAttribute('position', new THREE.BufferAttribute(ftnDropPos, 3));
  const ftnDropMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xeaf6ff,
    size: 0.11,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ftnDroplets = new THREE.Points(ftnDropGeo, ftnDropMat);
  const ftnTmpPt = new THREE.Vector3();

  fountainGroup.add(ftnBasin, ftnCopingRim, ftnPoolFloor, ftnPed, ftnUpperRim, ftnPedGoldRing, ftnWater, ftnBowlWater, ftnDroplets);
  exteriorGroup.add(fountainGroup);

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

  // 中央花廊外侧两尊雪瓷花园大花钵 + 喷泉夹道对称多层玫瑰花篱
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
      color: 0xf4f9ff,
      swayAmp: 0.026,
      withShadow: false,
      seed: 191 + ui * 19,
    });
    urnBouquet.position.set(ux, 0.72, -7.25);
    exteriorGroup.add(urn, urnBouquet);
    extFoliageClusters.push(urnBouquet);

    for (let r = 0; r < 5; r++) {
      const a = (r / 5) * Math.PI * 2 + ui * 0.4;
      const bm = createExtRoseCluster(r % 2 === 0 ? mats.extWhiteRose : mats.extPinkRose, 1.35);
      bm.position.set(ux + Math.cos(a) * 0.24, 1.10 + (r % 2) * 0.08, -7.25 + Math.sin(a) * 0.24);
      exteriorGroup.add(bm);
    }

    // 喷泉夹道双层立体玫瑰花篱（z = -8.9 与 -11.4，构建饱满纵深）
    [-8.9, -11.4].forEach((hz, hi) => {
      const hedge = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: hi === 0 ? 'ivy' : 'frostBloom',
        width: 2.25,
        height: 1.25 + hi * 0.24,
        depth: 1.42,
        layers: 6,
        color: hi === 0 ? 0xe2f3e4 : 0xf4f8ff,
        swayAmp: 0.024,
        withShadow: false,
        seed: 251 + ui * 31 + hi * 17,
      });
      hedge.position.set(ux * (hi === 0 ? 0.88 : 1.05), 0.0, hz);
      exteriorGroup.add(hedge);
      extFoliageClusters.push(hedge);
      for (let b = -1; b <= 1; b++) {
        const rose = createExtRoseCluster(b === 0 ? mats.extPinkRose : mats.extWhiteRose, 1.4);
        rose.position.set(ux * (hi === 0 ? 0.88 : 1.05) + b * 0.48, 0.86 + (b === 0 ? 0.14 : 0), hz + 0.36);
        exteriorGroup.add(rose);
      }
    });
  });

  // 东西两翼与中远景雪白/玫瑰/淡香槟花篱 + 圆润丰茂树冠（彻底剔除尖锥折纸 snowPine！）
  const gardenClusters = [
    { x: -14.8, z: -8.6, s: 1.06, style: 'frostBloom', tree: 'birch', seed: 401 },
    { x: -12.9, z: -9.4, s: 1.14, style: 'ivy', tree: null, seed: 419 },
    { x: -10.8, z: -8.8, s: 1.02, style: 'wisteria', tree: 'oak', seed: 433 },
    { x: -7.4, z: -9.2, s: 1.06, style: 'frostBloom', tree: 'birch', seed: 449 },
    { x: 7.4, z: -9.2, s: 1.06, style: 'frostBloom', tree: 'oak', seed: 463 },
    { x: 11.2, z: -8.8, s: 1.02, style: 'wisteria', tree: 'birch', seed: 479 },
    { x: 13.2, z: -9.4, s: 1.14, style: 'ivy', tree: null, seed: 491 },
    { x: 15.0, z: -8.6, s: 1.06, style: 'frostBloom', tree: 'oak', seed: 503 },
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
      color: gc.style === 'wisteria' ? 0xeaf2ff : gc.style === 'ivy' ? 0xe4f5e7 : 0xf6faff,
      swayAmp: 0.028,
      withShadow: false,
      seed: gc.seed,
    });
    cluster.position.set(gc.x, 0.0, gc.z);
    exteriorGroup.add(cluster);
    extFoliageClusters.push(cluster);

    for (let r = -1; r <= 1; r++) {
      const bm = createExtRoseCluster(
        r === 0 ? mats.extWhiteRose : (i % 2 === 0 ? mats.extPinkRose : mats.extChampagneRose),
        1.35 * gc.s
      );
      bm.position.set(gc.x + r * 0.42 * gc.s, 0.92 * gc.s + (r === 0 ? 0.14 : 0), gc.z + 0.34);
      exteriorGroup.add(bm);
    }

    if (gc.tree) {
      const tr = H.createStylizedTree(tracker, {
        style: gc.tree,
        scale: 0.88 * gc.s,
        seed: gc.seed,
      });
      tr.group.position.set(gc.x + (gc.x < 0 ? -0.45 : 0.45), -0.05, gc.z - 2.15);
      applyWinterFrostCanopy(tr, gc.tree === 'birch' ? 0xb6cdc8 : 0xb2cac4);
      exteriorGroup.add(tr.group);
      extTrees.push(tr);
    }
  }

  // 5e. 窗外极轻薄雾大气光幕（晴日近乎透明 0.025，仅在实际大雾/黄昏时柔和显现）
  const extAtmosphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0xeef6ff) },
      uMistOpacity: { value: 0.025 },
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
        vec3 col = uMistColor + vec3(0.76, 0.88, 1.0) * uLightning * 0.45;
        float alpha = clamp(vertical * wave * uMistOpacity + uLightning * 0.16, 0.0, 0.52);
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

  // 6a. 沿中央巨幅落地花窗 + 东西两翼拱窗斜射入室的淡暖金柔光微尘柱（克制柔化，告别雪花白点！）
  const sunbeamSpecs = [
    { x: -1.55, y: 2.55, z: -2.05, w: 2.4, h: 4.5, d: 2.9, count: 30, size: 13, az: 0.18, seed: 601, kind: 'interior' },
    { x: 0.15, y: 2.65, z: -1.95, w: 2.9, h: 4.7, d: 3.1, count: 36, size: 14, az: 0.06, seed: 617, kind: 'interior' },
    { x: 1.85, y: 2.55, z: -2.05, w: 2.4, h: 4.5, d: 2.9, count: 30, size: 13, az: -0.14, seed: 631, kind: 'interior' },
    { x: -12.65, y: 3.05, z: -2.65, w: 2.2, h: 4.1, d: 2.6, count: 24, size: 12, az: 0.20, seed: 653, kind: 'interior' },
    { x: 12.75, y: 3.05, z: -2.65, w: 2.2, h: 4.1, d: 2.6, count: 24, size: 12, az: -0.20, seed: 677, kind: 'interior' },
    // 窗外花园悬浮阳光花絮与微光尘层（z = -9.2，严格在窗外）
    { x: 0.0, y: 3.85, z: -9.2, w: 34.0, h: 7.8, d: 3.8, count: 72, size: 16, az: 0.0, seed: 719, kind: 'exterior' },
  ];

  for (let i = 0; i < sunbeamSpecs.length; i++) {
    const sp = sunbeamSpecs[i];
    const motes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(sp.count * moteScale),
      width: sp.w,
      height: sp.h,
      depth: sp.d,
      colors: sp.kind === 'exterior'
        ? [0xfff4d0, 0xffe29c, 0xfff8e4]
        : [0xffeab8, 0xffd788, 0xfff2d2],
      size: sp.size,
      opacity: sp.kind === 'exterior' ? 0.38 : 0.32,
      speed: sp.kind === 'exterior' ? 0.20 : 0.24,
      seed: sp.seed,
    });
    motes.group.position.set(sp.x, sp.y, sp.z);
    if (sp.kind === 'interior') {
      motes.group.rotation.set(0.42, 0, sp.az);
    }
    group.add(motes.group);
    moteHandles.push({ handle: motes, baseOpacity: sp.kind === 'exterior' ? 0.38 : 0.32, kind: sp.kind });
  }

  // 6b. 窗外柔风玫瑰花絮/阳光浮絮粒子系统（固定 Float32Array 缓冲区，零每帧 GC）
  const pollenCount = Math.round(92 * moteScale);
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
    color: 0xffebc0,
    size: 0.20,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pollenPoints = new THREE.Points(pollenGeo, pollenMat);
  group.add(pollenPoints);

  // 6c. 极克制的窗楣晴光柔晕（仅轻点拱顶边缘，绝不遮糊中央高清花园远景！）
  const glowSpecs = [
    { x: -2.05, y: 4.55, z: BACK_Z + 0.06, sx: 2.2, sy: 2.2, phase: 0.2 },
    { x: 0.0, y: 5.15, z: BACK_Z + 0.06, sx: 2.6, sy: 2.2, phase: 1.1 },
    { x: 2.05, y: 4.55, z: BACK_Z + 0.06, sx: 2.2, sy: 2.2, phase: 2.0 },
    { x: -13.05, y: 4.75, z: BACK_Z + 0.06, sx: 2.2, sy: 2.4, phase: 2.9 },
    { x: 13.10, y: 4.75, z: BACK_Z + 0.06, sx: 2.2, sy: 2.4, phase: 3.8 },
  ];
  const windowGlows = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  for (let i = 0; i < glowSpecs.length; i++) {
    const gs = glowSpecs[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffefc8,
      transparent: true,
      opacity: 0.045,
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
        0.10 + sun * 0.08 + dusk * 0.10 + night * 0.12 + lightning * 0.28;
    }

    // 7b. 两翼拱窗玻璃折射自发光响应昼夜与闪电（严格克制不溢出）
    tmpCol.copy(colSunWarm);
    if (dusk > 0.01) tmpCol.lerp(colDuskPeach, dusk * 0.75);
    if (night > 0.01) tmpCol.lerp(colNightMoon, night * 0.82);
    mats.sideGlass.emissive.copy(tmpCol);
    mats.sideGlass.emissiveIntensity = 0.03 + sun * 0.04 + dusk * 0.07 + night * 0.05 + lightning * 0.45;

    // 7c. 窗外极轻大气光幕、喷泉微动与树木花篱风摆
    tmpCol.copy(colMistDay);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    extAtmosphereMat.uniforms.uTime.value = elapsed;
    extAtmosphereMat.uniforms.uMistColor.value.copy(tmpCol);
    extAtmosphereMat.uniforms.uMistOpacity.value =
      0.025 + fog * 0.26 + dusk * 0.05 + night * 0.06;
    extAtmosphereMat.uniforms.uLightning.value = lightning;
    ftnRippleMat.uniforms.uTime.value = elapsed;
    const ftnPosAttr = ftnDropGeo.attributes.position;
    const ftnArr = ftnPosAttr.array;
    for (let di = 0; di < ftnDropCount; di++) {
      const dm = ftnDropMeta[di];
      const t = (dm.phase + elapsed * dm.speed) % 1.0;
      dm.path.getPoint(t, ftnTmpPt);
      ftnArr[di * 3] = ftnTmpPt.x;
      ftnArr[di * 3 + 1] = ftnTmpPt.y;
      ftnArr[di * 3 + 2] = ftnTmpPt.z;
    }
    ftnPosAttr.needsUpdate = true;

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
    pollenMat.opacity = Math.min(0.54, 0.24 + sun * 0.18 + dusk * 0.12 + night * 0.08);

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

    // 7g. 窗楣极轻柔光晕呼吸（严格克制不发白）
    tmpCol.copy(colSunWarm);
    if (dusk > 0.01) tmpCol.lerp(colDuskPeach, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colNightMoon, night * 0.80);
    const glowBase = 0.035 + sun * 0.032 + dusk * 0.038 + night * 0.025 + lightning * 0.16;
    for (let i = 0; i < windowGlows.length; i++) {
      const wg = windowGlows[i];
      const breathe = 0.90 + 0.10 * Math.sin(elapsed * 1.85 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.14, glowBase * (wg.isCenter ? 1.05 : 0.92) * breathe);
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
 *     - 运用 worldTex.normals/bumps/roughness 的 marble / plaster 整石微颗粒（安全 clone() 独立平铺）精修护墙框板、石膏齿饰檐口与凹槽壁柱线脚；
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
  const ROOM_D = 10.8;
  const ROOM_H = 7.6;
  // 中央花毯顶面位于 y=0.011，毯上家具与角色接触阴影精确落于 y=0.015 避免穿插与 Z-fighting
  const CARPET_TOP_Y = 0.015;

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

  const plasterNormal = worldTex && worldTex.normals ? worldTex.normals.plaster : null;
  const plasterBump = worldTex && worldTex.bumps ? worldTex.bumps.plaster : null;
  const plasterRough = worldTex && worldTex.roughness ? worldTex.roughness.plaster : null;
  const marbleNormal = worldTex && worldTex.normals ? worldTex.normals.marble : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  function makeStoneSurface(kind = 'plaster', rx = 1, ry = 1, ns = 0.30, bumpScale = 0.018) {
    const isMarble = kind === 'marble';
    const baseN = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const baseB = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const baseR = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    const tiled = rx !== 1 || ry !== 1;
    const nMap = baseN ? (tiled ? cloneRepeatMap(baseN, rx, ry) : baseN) : null;
    const bMap = !nMap && baseB ? (tiled ? cloneRepeatMap(baseB, rx, ry) : baseB) : null;
    const rMap = baseR ? (tiled ? cloneRepeatMap(baseR, rx, ry) : baseR) : null;
    const out = {};
    if (nMap) {
      out.normalMap = nMap;
      out.normalScale = new THREE.Vector2(ns, ns);
    } else if (bMap) {
      out.bumpMap = bMap;
      out.bumpScale = bumpScale;
    }
    if (rMap) out.roughnessMap = rMap;
    return out;
  }

  function refineArchStone(arch, kind = 'plaster') {
    if (!arch || !arch.stoneMat) return arch;
    const sm = arch.stoneMat;
    const isMarble = kind === 'marble';
    const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    if (nMap) {
      sm.normalMap = nMap;
      sm.normalScale = new THREE.Vector2(isMarble ? 0.24 : 0.30, isMarble ? 0.24 : 0.30);
      sm.bumpMap = null;
      sm.bumpScale = 0;
    } else {
      sm.normalMap = null;
      sm.bumpMap = bMap || null;
      sm.bumpScale = 0.016;
    }
    sm.roughnessMap = rMap || null;
    sm.roughness = isMarble ? 0.62 : 0.72;
    sm.needsUpdate = true;
    return arch;
  }

  // =========================================================================
  // 共享雪瓷大理石、灰泥浮雕与香槟金 PBR 材质库（全部由 tracker 托管）
  // =========================================================================
  const mats = {
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7f9fd,
      ...makeStoneSurface('marble', 2, 2, 0.24, 0.016),
      roughness: 0.28,
      metalness: 0.06,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaeef6,
      ...makeStoneSurface('marble', 1.5, 1.5, 0.26, 0.018),
      roughness: 0.34,
      metalness: 0.07,
    })),
    plasterCream: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5efe4,
      ...makeStoneSurface('plaster', 1.5, 1.5, 0.30, 0.018),
      roughness: 0.72,
      metalness: 0.05,
    })),
    plasterFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2ece0,
      ...makeStoneSurface('plaster', 12, 1, 0.30, 0.018),
      roughness: 0.72,
      metalness: 0.05,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecd084,
      roughness: 0.24,
      metalness: 0.90,
    })),
    sculptGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4da90,
      emissive: 0x3b2a0c,
      emissiveIntensity: 0.14,
      roughness: 0.38,
      metalness: 0.54,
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
  // 1. R2 前景电影级移轴框景（z = 4.35，中央大跨净空拓宽至 13.40m！）
  //    外移并收窄左右前景深蓝帷幕，彻底释放左右视野——左上「希尔维亚的房间」门牌、
  //    右上王室织锦挂毯与鎏金竖琴 100% 完整露面零腰斩，并为丝绒垂褶增添自然织物高光！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'parlor_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -11.30, width: 7.48 },
    { x: 0.0, width: 13.40 },
    { x: 11.30, width: 7.48 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = refineArchStone(H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 7.12,
      frameWidth: 0.44,
      depth: 0.48,
      springRatio: 0.65,
      color: 0xf4f7fc,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    }), 'marble');
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联石柱接缝处增补雪瓷大理石半圆线脚、拱肩实心壁柱、香槟金柱头与雕花托架（外移至 ±7.16）
  const coupledPierXs = [-7.16, 7.16];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.62, 0.66));
  const seamSpandrelGeo = tracker.geo(new THREE.BoxGeometry(0.66, 2.28, 0.64));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.14, 0.24, 0.76));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.20, 0.24, 0.76));
  const seamGoldGeo = tracker.geo(new THREE.BoxGeometry(1.26, 0.068, 0.80));
  const spandrelMedallionGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.20, 0.055, 22));
  spandrelMedallionGeo.rotateX(Math.PI * 0.5);
  const spandrelBossGeo = tracker.geo(new THREE.SphereGeometry(0.105, 16, 12));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 2.31, frontArchZ);
    const spandrelPier = new THREE.Mesh(seamSpandrelGeo, mats.marbleRelief);
    spandrelPier.position.set(px, 5.96, frontArchZ);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.plasterCream);
    cap.position.set(px, 4.66, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldGeo, mats.champagneGold);
    goldBand.position.set(px, 4.82, frontArchZ);
    const medallion = new THREE.Mesh(spandrelMedallionGeo, mats.sculptGold);
    medallion.position.set(px, 6.45, frontArchZ + 0.32);
    const boss = new THREE.Mesh(spandrelBossGeo, mats.sculptGold);
    boss.position.set(px, 6.45, frontArchZ + 0.35);
    boss.scale.set(1.0, 1.0, 0.45);
    fgGroup.add(shaft, spandrelPier, base, cap, goldBand, medallion, boss);
  }

  // 东西端头雪瓷收边壁柱与顶部连续宫廷檐口横梁（严丝合缝衔接到 y = 7.6 天花板）
  const endPierGeo = tracker.geo(new THREE.BoxGeometry(0.46, ROOM_H, 0.64));
  [-15.22, 15.22].forEach((ex) => {
    const ep = new THREE.Mesh(endPierGeo, mats.marbleRelief);
    ep.position.set(ex, ROOM_H * 0.5, frontArchZ);
    fgGroup.add(ep);
  });

  const fgFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.52, 0.66)), mats.plasterFrieze);
  fgFrieze.position.set(0, ROOM_H - 0.26, frontArchZ);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W, 0.072, 0.72)), mats.champagneGold);
  fgGoldFillet.position.set(0, ROOM_H - 0.52, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldFillet);

  // 为前景丝绒帷幕升级带自然织物高光（sheen）的 MeshPhysicalMaterial，凸显褶皱立体光泽
  function upgradeVelvetDrapeSheen(bannerHandle, sheenHex = 0x6fa8ff) {
    if (!bannerHandle || !bannerHandle.clothMesh || !bannerHandle.clothMesh.material) return;
    const oldMat = bannerHandle.clothMesh.material;
    const physMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      map: oldMat.map || null,
      bumpMap: oldMat.bumpMap || null,
      bumpScale: oldMat.bumpScale || 0.016,
      roughnessMap: oldMat.roughnessMap || null,
      roughness: 0.64,
      metalness: 0.08,
      sheen: 0.78,
      sheenRoughness: 0.44,
      sheenColor: new THREE.Color(sheenHex),
      side: THREE.DoubleSide,
    }));
    bannerHandle.clothMesh.material = physMat;
  }

  // 前景皇家蓝与象牙金边垂坠落地丝绒窗帷（移至拱柱内净面 z=3.95 并面向室内 rotY=PI，配鎏金墙托杆座彻底消除切穿石拱/双联柱！）
  const fgCurtainZ = frontArchZ - 0.40; // 3.95m，彻底净避石拱与双联石柱背面(>=4.02m)
  const fgCurtainH = 4.64;
  const fgCurtainCenterY = 2.48; // 顶杆 y=4.80，底缘 y=0.16
  const fgCurtainConfigs = [
    { x: -14.68, w: 0.72, side: -1, anchorX: -15.02, primary: '#1849b8', accent: '#f2d896', phase: 0.3 },
    { x: -7.84, w: 0.66, side: 1, anchorX: -7.52, primary: '#1849b8', accent: '#f2d896', phase: 1.2 },
    { x: -6.82, w: 0.56, side: -1, anchorX: -7.04, primary: '#1849b8', accent: '#f2d896', phase: 2.1 },
    { x: 6.82, w: 0.56, side: 1, anchorX: 7.04, primary: '#1849b8', accent: '#f2d896', phase: 3.0 },
    { x: 7.84, w: 0.66, side: -1, anchorX: 7.52, primary: '#1849b8', accent: '#f2d896', phase: 3.9 },
    { x: 14.68, w: 0.72, side: 1, anchorX: 15.02, primary: '#1849b8', accent: '#f2d896', phase: 4.8 },
  ];

  const tieRingGeo = tracker.geo(new THREE.TorusGeometry(0.19, 0.020, 8, 18));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.042, 10, 10));
  const tieTasselGeo = tracker.geo(new THREE.ConeGeometry(0.038, 0.20, 8));
  const tieCordGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.015, 0.13, 6));
  const fgRodArmGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.14, 8));
  fgRodArmGeo.rotateX(Math.PI * 0.5);
  const fgRodPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.054, 0.026, 12));
  fgRodPlateGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < fgCurtainConfigs.length; i++) {
    const cc = fgCurtainConfigs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: fgCurtainH,
      primaryColor: cc.primary,
      accentColor: cc.accent,
      emblem: 'none',
      pleats: 6,
      foldDepth: 0.060,
      tieBack: true,
      fringe: true,
      withRod: true,
      anchor: 'center',
    });
    upgradeVelvetDrapeSheen(curtain, 0x6fa8ff);
    curtain.position.set(cc.x, fgCurtainCenterY, fgCurtainZ);
    curtain.rotation.y = Math.PI;
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.60);

    // 锚固于拱柱背面的鎏金罗马杆托架与墙花底盘（z=3.95 直连石柱背面 z=4.08）
    const rodY = fgCurtainCenterY + fgCurtainH * 0.5 + 0.02;
    const rodArm = new THREE.Mesh(fgRodArmGeo, mats.sculptGold);
    rodArm.position.set(cc.anchorX, rodY, fgCurtainZ + 0.07);
    const rodPlate = new THREE.Mesh(fgRodPlateGeo, mats.champagneGold);
    rodPlate.position.set(cc.anchorX, rodY, fgCurtainZ + 0.12);
    const rodSpan = Math.abs(cc.x - cc.anchorX) + cc.w * 0.46;
    const rodBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, rodSpan, 8)), mats.sculptGold);
    rodBar.rotation.z = Math.PI * 0.5;
    rodBar.position.set((cc.anchorX + (cc.x - cc.side * cc.w * 0.46)) * 0.5, rodY, fgCurtainZ + 0.01);
    fgGroup.add(rodArm, rodPlate, rodBar);

    // 鎏金束腰绳穗组件（位于面向室内的 -Z 侧，按帷幕宽度自适应收束）
    const tieOffX = cc.w * 0.32;
    const tieRing = new THREE.Mesh(tieRingGeo, mats.sculptGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(cc.w / 0.68, 0.52, 1.0);
    tieRing.position.set(cc.x, 1.92, fgCurtainZ - 0.03);

    const innerCord = new THREE.Mesh(tieCordGeo, mats.royalCord);
    innerCord.position.set(cc.x - cc.side * tieOffX, 1.82, fgCurtainZ - 0.06);

    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * tieOffX, 1.92, fgCurtainZ - 0.06);

    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.sculptGold);
    tieTassel.position.set(cc.x - cc.side * tieOffX, 1.66, fgCurtainZ - 0.06);

    fgGroup.add(tieRing, innerCord, tieBoss, tieTassel);
  }

  // 拱肩上缘象牙奶油金边垂幔（移至内净面 z=3.95、反斜角贴合拱肩曲率，并配双端鎏金墙花托座钉牢石拱零悬空）
  [-11.30, 0.0, 11.30].forEach((bayX, bi) => {
    const offset = bi === 1 ? 5.78 : 2.95;
    const swagW = bi === 1 ? 1.44 : 1.18;
    const swagY = bi === 1 ? 5.46 : 5.64;
    const swagSlope = bi === 1 ? 0.32 : 0.46;
    [-1, 1].forEach((side) => {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: swagW,
        height: 0.62,
        primaryColor: '#f5ebd8',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.048,
        tieBack: false,
        fringe: true,
        withRod: true,
        anchor: 'center',
      });
      upgradeVelvetDrapeSheen(swag, 0xfff8e7);
      const sx = bayX + side * offset;
      const rotZ = -side * swagSlope;
      swag.position.set(sx, swagY, fgCurtainZ);
      swag.rotation.order = 'ZYX';
      swag.rotation.set(0, Math.PI, rotZ);
      fgGroup.add(swag);
      registerFabric(swag, bi * 1.4 + (side > 0 ? 0.6 : 0.0), 0.30);

      // 双端鎏金垂幔固定销座（直连实心石拱背面 z=4.08）
      const halfSpan = swagW * 0.40;
      const topH = 0.31;
      [-1, 1].forEach((endS) => {
        const lx = endS * halfSpan;
        const ly = topH;
        const wx = sx + lx * Math.cos(rotZ) - ly * Math.sin(rotZ);
        const wy = swagY + lx * Math.sin(rotZ) + ly * Math.cos(rotZ);
        const pinArm = new THREE.Mesh(fgRodArmGeo, mats.sculptGold);
        pinArm.position.set(wx, wy, fgCurtainZ + 0.07);
        const pinPlate = new THREE.Mesh(fgRodPlateGeo, mats.champagneGold);
        pinPlate.position.set(wx, wy, fgCurtainZ + 0.12);
        const pinBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
        pinBoss.scale.setScalar(0.75);
        pinBoss.position.set(wx, wy, fgCurtainZ - 0.01);
        fgGroup.add(pinArm, pinPlate, pinBoss);
      });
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
    const winArch = refineArchStone(H.createExtrudedGothicArch(tracker, {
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
    }), 'plaster');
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

  // 2b. 中央椭圆大拱窗由 parlor.js 实心锦缎拱肩墙板与 fwArch 统一收口，移除原哥特尖拱 centerCrownArch 彻底消灭双拱月牙灰缝

  // 2c. 连续雪瓷石膏线脚下收边（替代零散方牙齿块，与 parlor.js 连续曲面檐口融为一体）
  {
    const backBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ROOM_W - 0.4, 0.055, 0.09)), mats.plasterCream);
    backBead.position.set(0, ROOM_H - 0.515, BACK_Z + 0.06);
    const sideBeadGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.055, ROOM_D - 0.4));
    const westBead = new THREE.Mesh(sideBeadGeo, mats.plasterCream);
    westBead.position.set(-ROOM_W * 0.5 + 0.06, ROOM_H - 0.515, 0.2);
    const eastBead = new THREE.Mesh(sideBeadGeo, mats.plasterCream);
    eastBead.position.set(ROOM_W * 0.5 - 0.06, ROOM_H - 0.515, 0.2);
    midFacadeGroup.add(backBead, westBead, eastBead);
  }

  // 2d. 护墙板 PBR 大理石浮雕框板（worldTex.bumps.marble）与四角香槟金玫瑰铆钉
  const dadoPanels = [
    // 后墙空段（精确避开 ownroom -10.4..-8.0、壁炉 -7.3..-3.5、中央花窗 -3.5..+3.5、书柜 5.4..7.4）
    { x: -13.05, z: BACK_Z + 0.125, w: 2.24, rotY: 0 },
    { x: 4.46, z: BACK_Z + 0.125, w: 1.24, rotY: 0 },
    { x: 9.30, z: BACK_Z + 0.125, w: 2.86, rotY: 0 },
    { x: 13.10, z: BACK_Z + 0.125, w: 2.24, rotY: 0 },
    // 西墙空段（避开 nursery z=-1.4 宽1.76 与 hallway z=1.2 宽1.98）
    { x: -ROOM_W * 0.5 + 0.125, z: -3.72, w: 2.15, rotY: Math.PI * 0.5 },
    { x: -ROOM_W * 0.5 + 0.125, z: 3.35, w: 1.68, rotY: Math.PI * 0.5 },
    // 东墙空段（避开 dining z=0.2 宽2.20）
    { x: ROOM_W * 0.5 - 0.125, z: -2.95, w: 2.85, rotY: -Math.PI * 0.5 },
    { x: ROOM_W * 0.5 - 0.125, z: 2.85, w: 2.25, rotY: -Math.PI * 0.5 },
  ];
  const dadoPinGeo = tracker.geo(new THREE.SphereGeometry(0.026, 12, 8));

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
      const pin = new THREE.Mesh(dadoPinGeo, mats.sculptGold);
      pin.scale.set(1.0, 1.0, 0.48);
      pin.position.set(ox, oy, 0.032);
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
    const corbel = new THREE.Mesh(pilCorbelGeo, mats.plasterCream);
    corbel.position.set(px, ROOM_H - 0.78, BACK_Z + 0.22);
    midFacadeGroup.add(collar, ribL, ribR, corbel);
  }

  // 2f. 维斯特利亚皇家蓝银莲剑徽动漫丝绸挂毯与前景仪仗垂旗（H.createHeraldicBannerMesh + banner_vesteria_hallway）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'parlor_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 西侧墙空墙段（避开育婴室门与长廊门）
    { x: -ROOM_W * 0.5 + 0.18, y: 3.68, z: -4.22, rotY: Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 0.96, h: 2.30, pleats: 3, fold: 0.055, phase: 0.4 },
    { x: -ROOM_W * 0.5 + 0.18, y: 3.68, z: 3.18, rotY: Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 1.18, h: 2.52, pleats: 4, fold: 0.065, phase: 1.3 },
    // 东侧墙空墙段（避开宴会厅双开门 z=0.2）
    { x: ROOM_W * 0.5 - 0.18, y: 3.68, z: -3.98, rotY: -Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 0.96, h: 2.30, pleats: 3, fold: 0.055, phase: 2.2 },
    { x: ROOM_W * 0.5 - 0.18, y: 3.68, z: 3.45, rotY: -Math.PI * 0.5, textureKey: 'banner_vesteria_hallway', w: 0.96, h: 2.30, pleats: 3, fold: 0.055, phase: 3.1 },
    // 前景双联石柱高位仪仗旗（翻正 rotY: Math.PI 使挂架向 +Z 严密插入拱肩石柱背面 z=4.03，零浮空）
    { x: -7.16, y: 5.66, z: frontArchZ - 0.44, rotY: Math.PI, textureKey: 'banner_vesteria_hallway', w: 0.66, h: 1.52, pleats: 3, fold: 0.042, phase: 0.9 },
    { x: 7.16, y: 5.66, z: frontArchZ - 0.44, rotY: Math.PI, textureKey: 'banner_vesteria_hallway', w: 0.66, h: 1.52, pleats: 3, fold: 0.042, phase: 2.6 },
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
          primaryColor: '#1648b8',
          accentColor: '#f2d896',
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
    registerFabric(tap, ts.phase, 0.42);
  }

  // =========================================================================
  // 3. R4 阳光落地窗抛光大理石微光映带 + 地毯鎏金压边流苏 + 全场景接触阴影
  // =========================================================================

  // 3a. 落地窗前雪瓷大理石迎宾阶的鎏金包边与优雅阳光窗格柔映光带（精确匹配 0.011 厚度零穿模）
  const inlayTrimL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.014, 1.38)), mats.champagneGold);
  inlayTrimL.position.set(-3.60, 0.008, BACK_Z + 0.68);
  const inlayTrimR = inlayTrimL.clone();
  inlayTrimR.position.x = 3.60;
  const inlayTrimF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.26, 0.014, 0.055)), mats.champagneGold);
  inlayTrimF.position.set(0, 0.008, BACK_Z + 1.36);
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
      uIntensity: { value: 0.20 },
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
  const marbleSheenGeo = tracker.geo(new THREE.PlaneGeometry(6.75, 1.22));
  marbleSheenGeo.rotateX(-Math.PI * 0.5);
  const marbleSheenMesh = new THREE.Mesh(marbleSheenGeo, sunlitFloorSheenMat);
  marbleSheenMesh.position.set(0.0, 0.014, BACK_Z + 0.72);
  marbleSheenMesh.renderOrder = 2;
  group.add(marbleSheenMesh);

  // 橡木拼花地坪上紧贴窗前大理石阶的微弱斜阳高光带（严格停于花毯边缘 z=-3.22 之前，零重叠！）
  const oakSheenGeo = tracker.geo(new THREE.PlaneGeometry(6.1, 0.62));
  oakSheenGeo.rotateX(-Math.PI * 0.5);
  const oakSheenMesh = new THREE.Mesh(oakSheenGeo, sunlitFloorSheenMat);
  oakSheenMesh.position.set(0.18, 0.009, BACK_Z + 1.66);
  oakSheenMesh.renderOrder = 2;
  group.add(oakSheenMesh);

  // 3b. 中央绯红花毯（X∈[-6.7,+7.1], Z∈[-3.2,+2.5], 顶面 y=0.011）前后鎏金压边条、四角雕花铜护角与细密流苏
  const carpetTrimGroup = new THREE.Group();
  carpetTrimGroup.name = 'parlor_near_carpet_trim';
  group.add(carpetTrimGroup);

  const edgeBarGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 13.86, 8));
  edgeBarGeo.rotateZ(Math.PI * 0.5);
  [-3.21, 2.51].forEach((cz) => {
    const bar = new THREE.Mesh(edgeBarGeo, mats.gildedBrass);
    bar.position.set(0.2, 0.012, cz);
    carpetTrimGroup.add(bar);
  });

  // 四角雕刻香槟金地毯护角扣
  const cornerGuardGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.013, 0.24));
  const cornerPinGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.018, 0.010, 8));
  [
    [-6.66, -3.16],
    [7.06, -3.16],
    [-6.66, 2.46],
    [7.06, 2.46],
  ].forEach(([cx, cz]) => {
    const guard = new THREE.Mesh(cornerGuardGeo, mats.champagneGold);
    guard.position.set(cx, 0.013, cz);
    const pin = new THREE.Mesh(cornerPinGeo, mats.gildedBrass);
    pin.position.set(cx, 0.020, cz);
    carpetTrimGroup.add(guard, pin);
  });

  // 前后边沿细密香槟金流苏（InstancedMesh 零多余 DrawCall，贴地 y=0.006）
  const frontBackFringeGeo = tracker.geo(new THREE.BoxGeometry(0.045, 0.009, 0.15));
  const fbFringeXs = [];
  for (let fx = -6.55; fx <= 6.95; fx += 0.26) fbFringeXs.push(fx);
  const fbFringeInst = new THREE.InstancedMesh(frontBackFringeGeo, mats.champagneGold, fbFringeXs.length * 2);
  {
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < fbFringeXs.length; i++) {
      dummy.position.set(fbFringeXs[i], 0.006, -3.28);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fbFringeInst.setMatrixAt(idx++, dummy.matrix);

      dummy.position.set(fbFringeXs[i], 0.006, 2.58);
      dummy.updateMatrix();
      fbFringeInst.setMatrixAt(idx++, dummy.matrix);
    }
    fbFringeInst.instanceMatrix.needsUpdate = true;
    carpetTrimGroup.add(fbFringeInst);
  }

  // 通往希尔维亚房间的淡冰蓝滚金织毯（X=-9.2, Z=-3.55）前后香槟金压杆、四角铜扣与接地柔影
  const iceBarGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 1.58, 10));
  iceBarGeo.rotateZ(Math.PI * 0.5);
  const iceCapGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 8));
  [-4.85, -2.25].forEach((iz) => {
    const ib = new THREE.Mesh(iceBarGeo, mats.sculptGold);
    ib.position.set(-9.2, 0.012, iz);
    carpetTrimGroup.add(ib);
    [-0.79, 0.79].forEach((ox) => {
      const cap = new THREE.Mesh(iceCapGeo, mats.gildedBrass);
      cap.position.set(-9.2 + ox, 0.012, iz);
      carpetTrimGroup.add(cap);
    });
  });
  addContactShadow(-9.2, -3.55, 1.85, 2.88, 0.26, { shape: 'rect', y: 0.007 });

  // 3c. 全场景柱脚、壁炉、沙发、扶手椅、茶几、书柜、竖琴、留声机、盆景、铭牌架与角色双层接触阴影
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], BACK_Z + 0.26, 1.04, 0.82, 0.36, { shape: 'rect', y: 0.009 });
  }
  [-15.22, -7.16, 7.16, 15.22].forEach((px) => {
    addContactShadow(px, frontArchZ, 1.62, 1.14, 0.42, { shape: 'rect', y: 0.009 });
  });

  // 中央法式落地窗左右门柱、花园门侧立式铭牌架 + 希尔维亚房间门柱
  addContactShadow(-3.33, BACK_Z + 0.28, 0.88, 0.88, 0.36, { shape: 'rect', y: 0.014 });
  addContactShadow(3.33, BACK_Z + 0.28, 0.88, 0.88, 0.36, { shape: 'rect', y: 0.014 });
  addContactShadow(-1.52, BACK_Z + 0.56, 0.50, 0.50, 0.36, { shape: 'oval', y: 0.014 });
  addContactShadow(-10.30, BACK_Z + 0.22, 0.52, 0.62, 0.32, { shape: 'rect', y: 0.009 });
  addContactShadow(-8.10, BACK_Z + 0.22, 0.52, 0.62, 0.32, { shape: 'rect', y: 0.009 });

  // 壁炉、炉台、火钳架与古典弧形奥布松壁炉毯（同步收紧炉前毯接触影至 z <= -3.22 零侵中央毯）
  addContactShadow(-5.4, -4.22, 4.05, 1.65, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(-3.75, -4.15, 0.68, 0.68, 0.38, { shape: 'oval', y: 0.009 });
  addContactShadow(-5.4, -3.58, 2.96, 0.72, 0.22, { shape: 'oval', y: 0.011 });

  // 主酒红长沙发、雾蓝扶手椅、雕花脚凳、奶油单人椅与白色蕾丝圆茶几（全部稳落于花毯 y=0.015）
  addContactShadow(2.6, -2.62, 3.55, 1.48, 0.46, { shape: 'rect', y: CARPET_TOP_Y });
  addContactShadow(-2.68, -2.78, 1.76, 1.42, 0.44, { shape: 'rect', y: CARPET_TOP_Y, rotY: 0.54 });
  addContactShadow(-1.95, -1.95, 0.96, 0.96, 0.42, { shape: 'oval', y: CARPET_TOP_Y });
  addContactShadow(5.25, -2.65, 1.74, 1.40, 0.44, { shape: 'rect', y: CARPET_TOP_Y, rotY: -0.52 });
  addContactShadow(2.6, -0.35, 3.12, 2.16, 0.44, { shape: 'oval', y: CARPET_TOP_Y });

  // 温润胡桃木书架（同步收宽左移至 x=5.92, z=-4.60）、hero视野鎏金踏板竖琴、古典琴凳、乐谱架、留声机与角落盆景
  addContactShadow(5.92, -4.60, 1.88, 0.88, 0.44, { shape: 'rect', y: 0.009 });
  addContactShadow(7.85, -2.65, 1.56, 1.48, 0.44, { shape: 'oval', y: 0.009 });
  addContactShadow(6.72, -2.02, 0.92, 0.72, 0.40, { shape: 'oval', y: CARPET_TOP_Y });
  addContactShadow(8.68, -2.35, 0.80, 0.80, 0.36, { shape: 'oval', y: 0.009 });
  addContactShadow(11.4, -3.8, 1.32, 1.32, 0.46, { shape: 'rect', y: 0.009, rotY: -0.58 });
  addContactShadow(-13.8, -4.1, 1.05, 1.05, 0.40, { shape: 'oval', y: 0.009 });
  addContactShadow(13.9, -4.1, 1.05, 1.05, 0.40, { shape: 'oval', y: 0.009 });

  // 中央花毯四周边缘咬地软影带
  addContactShadow(0.2, -3.28, 14.2, 0.46, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(0.2, 2.58, 14.2, 0.46, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(-6.80, -0.35, 0.52, 5.98, 0.28, { shape: 'rect', y: 0.007 });
  addContactShadow(7.20, -0.35, 0.52, 5.98, 0.28, { shape: 'rect', y: 0.007 });

  // 3d. 强化双层贴地角色接触阴影（右侧白裙小妹爱丽丝 + 动态跟随希尔维亚，彻底告别悬浮感！）
  // 爱丽丝 (X = 5.4, Z = -0.2)：外层柔散半影 + 内层紧实鞋底 AO
  addContactShadow(5.4, -0.2, 1.42, 0.74, 0.36, { shape: 'oval', y: CARPET_TOP_Y + 0.001, color: 0x161d34 });
  addContactShadow(5.4, -0.2, 0.86, 0.40, 0.62, { shape: 'oval', y: CARPET_TOP_Y + 0.003, color: 0x0a1020 });

  // 希尔维亚动态双层贴地接触阴影（初始化于出生点 [-0.35, 0.85]，每帧零 GC 同步 playerX / playerZ）
  const sylviaPenumbra = addContactShadow(-0.35, 0.85, 1.48, 0.78, 0.34, { shape: 'oval', y: CARPET_TOP_Y + 0.001, color: 0x161d34 });
  const sylviaCoreShadow = addContactShadow(-0.35, 0.85, 0.90, 0.42, 0.58, { shape: 'oval', y: CARPET_TOP_Y + 0.003, color: 0x0a1020 });

  // =========================================================================
  // 4. 实时帧更新：零 GC 室内微风帷幕与挂毯轻拂 + 落地窗阳光地板映带色温呼吸 + 主角脚底双层阴影跟随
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

    // 4a. 落地窗前抛光大理石晴光映带随昼夜/闪电渐变 + 希尔维亚双层脚底接触阴影实时贴合
    if (typeof e.playerX === 'number' && typeof e.playerZ === 'number') {
      const onCarpet = e.playerX >= -6.7 && e.playerX <= 7.1 && e.playerZ >= -3.2 && e.playerZ <= 2.5;
      const baseY = onCarpet ? CARPET_TOP_Y : 0.011;
      sylviaPenumbra.position.set(e.playerX, baseY + 0.001, e.playerZ);
      sylviaCoreShadow.position.set(e.playerX, baseY + 0.003, e.playerZ);
    }
    tmpSheenCol.copy(colSheenDay);
    if (dusk > 0.01) tmpSheenCol.lerp(colSheenDusk, dusk * 0.72);
    if (night > 0.01) tmpSheenCol.lerp(colSheenNight, night * 0.80);
    sunlitFloorSheenMat.uniforms.uTime.value = elapsed;
    sunlitFloorSheenMat.uniforms.uColor.value.copy(tmpSheenCol);
    sunlitFloorSheenMat.uniforms.uIntensity.value = Math.min(
      0.34,
      (0.11 + sun * 0.12 + dusk * 0.12 + night * 0.07 + flash * 0.18) * (1.0 - fog * 0.35)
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
  const CARPET_TOP_Y = 0.015;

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
    bg.addColorStop(0.0, '#fcfdff');
    bg.addColorStop(0.5, '#f0f5fc');
    bg.addColorStop(1.0, '#d8e6f6');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 高对比经典青花钴蓝釉带、细卷草边饰与香槟金细线
    g.fillStyle = '#113ca0';
    g.fillRect(0, 12, 256, 11);
    g.fillRect(0, 222, 256, 11);
    g.fillStyle = '#2458cc';
    g.fillRect(0, 34, 256, 4);
    g.fillRect(0, 212, 256, 4);
    g.fillStyle = '#d9b252';
    g.fillRect(0, 25, 256, 3.5);
    g.fillRect(0, 56, 256, 3);
    g.fillRect(0, 218, 256, 3.5);

    // 釉带青花回纹细点
    g.fillStyle = '#e8f1ff';
    for (let x = 8; x < 256; x += 16) {
      g.fillRect(x, 15, 6, 4);
      g.fillRect(x, 225, 6, 4);
    }

    // 瓶腹高对比钴蓝青花绣球团花、缠枝叶脉与鎏金枝叶
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 138;
      // 柔和青花晕染底瓣
      g.fillStyle = 'rgba(20,62,158,0.18)';
      g.beginPath();
      g.arc(cx, cy, 25, 0, Math.PI * 2);
      g.fill();
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.fillStyle = p % 2 === 0 ? 'rgba(29,94,218,0.88)' : 'rgba(17,58,154,0.92)';
        g.beginPath();
        g.arc(cx + Math.cos(a) * 14.5, cy + Math.sin(a) * 14.5, 8.2, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(12,38,110,0.65)';
        g.lineWidth = 1.2;
        g.stroke();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 6.2, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#1442ad';
      g.lineWidth = 1.6;
      g.stroke();

      // 青花缠枝藤叶连接团花
      g.strokeStyle = 'rgba(18,62,162,0.84)';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(cx + 18, cy + 4);
      g.quadraticCurveTo(cx + 32, cy - 26, cx + 46, cy + 4);
      g.stroke();
      g.fillStyle = 'rgba(22,74,186,0.78)';
      g.beginPath();
      g.ellipse(cx + 32, cy - 10, 7, 3.6, -0.45, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(cx + 32, cy + 12, 7.5, 3.6, 0.45, 0, Math.PI * 2);
      g.fill();

      g.strokeStyle = 'rgba(216,174,80,0.86)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(cx + 18, cy + 7);
      g.quadraticCurveTo(cx + 32, cy - 20, cx + 46, cy + 7);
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
  // 立体多瓣雕塑花朵与自然微弯收细枝叶几何（3D 曲面杯弧柔化，彻底告别扁平纸片花与粗硬茎杆！）
  const leafCurveShape = new THREE.Shape();
  leafCurveShape.moveTo(0, 0);
  leafCurveShape.quadraticCurveTo(0.036, 0.035, 0.024, 0.092);
  leafCurveShape.quadraticCurveTo(0.007, 0.130, 0, 0.152);
  leafCurveShape.quadraticCurveTo(-0.007, 0.130, -0.024, 0.092);
  leafCurveShape.quadraticCurveTo(-0.036, 0.035, 0, 0);
  const curvedLeafGeo = tracker.geo((() => {
    const g = new THREE.ShapeGeometry(leafCurveShape, 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i), ly = p.getY(i);
      const t = Math.max(0, Math.min(1, ly / 0.152));
      p.setZ(i, Math.sin(t * Math.PI) * 0.018 - t * t * 0.024 + Math.abs(lx) * 0.22);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })());

  const rosePetalShape = new THREE.Shape();
  rosePetalShape.moveTo(0, 0);
  rosePetalShape.bezierCurveTo(0.032, 0.010, 0.035, 0.046, 0.016, 0.062);
  rosePetalShape.quadraticCurveTo(0, 0.068, -0.016, 0.062);
  rosePetalShape.bezierCurveTo(-0.035, 0.046, -0.032, 0.010, 0, 0);
  const sculptedRosePetalGeo = tracker.geo((() => {
    const g = new THREE.ShapeGeometry(rosePetalShape, 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i);
      const t = Math.max(0, Math.min(1, py / 0.068));
      p.setZ(i, -(px * px) * 6.4 + Math.sin(t * Math.PI) * 0.012 - t * t * 0.009);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })());
  const hydrangeaTinyPetalGeo = tracker.geo((() => {
    const g = new THREE.CircleGeometry(0.017, 7);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, -(x * x + y * y) * 9.5);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  })());
  const blushRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbd3dc,
    emissive: new THREE.Color(0x9e3b52),
    emissiveIntensity: 0.06,
    roughness: 0.56,
    side: THREE.DoubleSide,
  }));
  const stemGreenMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b6e44, roughness: 0.78 }));

  function buildSculptedRose(mat, sc = 1.0) {
    const rg = new THREE.Group();
    const rings = [
      { cnt: 3, sc: 0.38, r: 0.003, y: 0.008, tilt: 0.24, off: 0.2 },
      { cnt: 5, sc: 0.60, r: 0.007, y: 0.004, tilt: 0.54, off: 0.58 },
      { cnt: 7, sc: 0.88, r: 0.014, y: 0.000, tilt: 0.96, off: 0.30 },
    ];
    for (let ri = 0; ri < rings.length; ri++) {
      const ring = rings[ri];
      for (let p = 0; p < ring.cnt; p++) {
        const a = (p / ring.cnt) * Math.PI * 2 + ring.off;
        const pet = new THREE.Mesh(sculptedRosePetalGeo, mat);
        pet.scale.setScalar(ring.sc * sc);
        pet.position.set(Math.cos(a) * ring.r * sc, ring.y * sc, Math.sin(a) * ring.r * sc);
        pet.rotation.order = 'YXZ';
        pet.rotation.y = -a + Math.PI * 0.5;
        pet.rotation.x = ring.tilt;
        rg.add(pet);
      }
    }
    return rg;
  }

  function buildHydrangeaCluster(mat, sc = 1.0) {
    const hg = new THREE.Group();
    const dirs = [
      [0, 1, 0], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7],
      [0.52, 0.52, 0.52], [-0.52, 0.52, 0.52], [0.52, 0.52, -0.52], [-0.52, 0.52, -0.52],
      [0.88, 0.25, 0.2], [-0.88, 0.25, -0.2], [0.2, 0.25, 0.88], [-0.2, 0.25, -0.88],
    ];
    for (let i = 0; i < dirs.length; i++) {
      const [dx, dy, dz] = dirs[i];
      const rad = 0.044 * sc;
      // 每朵四瓣杯弧绣球小花
      const fl = new THREE.Group();
      fl.position.set(dx * rad, dy * rad, dz * rad);
      fl.lookAt(dx * 2, dy * 2, dz * 2);
      for (let k = 0; k < 4; k++) {
        const ka = (k / 4) * Math.PI * 2;
        const p = new THREE.Mesh(hydrangeaTinyPetalGeo, mat);
        p.scale.setScalar(sc);
        p.position.set(Math.cos(ka) * 0.013 * sc, Math.sin(ka) * 0.013 * sc, 0);
        fl.add(p);
      }
      hg.add(fl);
    }
    return hg;
  }

  // 通用立体自然 S 弯纤细花枝多瓣插花簇（用于边桌青花瓶、水晶花架、室内青花落地盆景）
  function buildSculptedBouquet({ radius = 0.16, height = 0.26, stemCount = 8, seed = 13, scale = 1.0 } = {}) {
    const bg = new THREE.Group();
    for (let i = 0; i < stemCount; i++) {
      const ang = (i / stemCount) * Math.PI * 2 + (seed % 7) * 0.35 + (i % 2) * 0.14;
      const isCenter = i === 0;
      const rOut = isCenter ? 0.016 : radius * (0.58 + (i % 3) * 0.21);
      const topY = isCenter ? height * 1.15 : height * (0.72 + (i % 3) * 0.15);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * 0.014, 0, Math.sin(ang) * 0.014),
        new THREE.Vector3(Math.cos(ang) * rOut * 0.34, topY * 0.48, Math.sin(ang) * rOut * 0.34),
        new THREE.Vector3(Math.cos(ang) * rOut * 0.78, topY * 0.88, Math.sin(ang) * rOut * 0.78),
        new THREE.Vector3(Math.cos(ang) * rOut, topY - (isCenter ? 0 : 0.018), Math.sin(ang) * rOut),
      ]);
      bg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 12, 0.0048 * scale, 6, false)), stemGreenMat));

      // 沿自然弯枝生出双侧舒展微弧叶片
      [0.40, 0.70].forEach((tv, li) => {
        const pt = curve.getPoint(tv);
        const lf = new THREE.Mesh(curvedLeafGeo, mats.softLeaf);
        lf.scale.setScalar((0.78 + li * 0.16) * scale);
        lf.position.copy(pt);
        lf.rotation.order = 'YXZ';
        lf.rotation.y = -ang + Math.PI * 0.5 + (li === 0 ? 0.45 : -0.45);
        lf.rotation.x = 0.76 + tv * 0.36;
        bg.add(lf);
      });

      const tip = curve.getPoint(1.0);
      const kind = i % 3;
      const head = kind === 0
        ? buildHydrangeaCluster(i % 2 === 0 ? mats.hydrangeaIce : mats.hydrangeaBlue, 0.92 * scale)
        : buildSculptedRose(kind === 1 ? mats.whiteRose : blushRoseMat, 1.02 * scale);
      head.position.copy(tip);
      head.rotation.set(Math.sin(ang) * 0.30, ang, -Math.cos(ang) * 0.30);
      bg.add(head);
    }
    return bg;
  }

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

    // 立体多瓣白玫瑰与冰蓝绣球自然弯枝插花（零纸片！）
    const bouquet = buildSculptedBouquet({ radius: 0.16, height: 0.24, stemCount: 8, seed, scale: 0.96 });
    bouquet.position.set(0, 0.36, 0);
    vg.add(bouquet);

    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      bouquet.rotation.z = Math.sin(elapsed * 1.18 + seed) * 0.014;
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
  //    稳落绯红地毯内侧 (-2.12, 0, 1.82, rotY=0.14)，全部大铜轮/万向轮 <= 2.28 < 地毯前缘 2.50，零碾压铜杆与流苏！
  // =========================================================================
  const trolleyGroup = new THREE.Group();
  trolleyGroup.name = 'parlor_hero_tea_trolley';
  trolleyGroup.position.set(-2.12, 0, 1.82);
  trolleyGroup.rotation.y = 0.14;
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
  // 软折双层法式亚麻餐巾叠 + 鎏金餐巾环（顶点软折柔化，彻底告别硬方块餐巾！）
  const napkinGroup = new THREE.Group();
  napkinGroup.position.set(-0.18, TROLLEY_LOW_Y + 0.015, 0.02);
  napkinGroup.rotation.y = 0.22;
  const makeSoftNapkinGeo = (nw, nh, nd) => {
    const g = new THREE.BoxGeometry(nw, nh, nd, 10, 2, 8);
    const p = g.attributes.position;
    const hnw = nw * 0.5, hnh = nh * 0.5, hnd = nd * 0.5;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const nx = x / hnw, ny = y / hnh, nz = z / hnd;
      const edgePinch = Math.max(0.24, Math.sqrt(Math.max(0, 1.0 - nx * nx * 0.65) * Math.max(0, 1.0 - nz * nz * 0.65)));
      const drape = Math.sin(nx * 2.2 + nz * 1.4) * 0.0028 * (ny > 0 ? 1.0 : 0.3);
      const yNew = y * (0.45 + 0.65 * edgePinch) + drape;
      p.setXYZ(i, x * (1.0 - 0.04 * (1 - nz * nz)), yNew, z * (1.0 - 0.03 * (1 - nx * nx)));
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return tracker.geo(g);
  };
  const napBot = new THREE.Mesh(makeSoftNapkinGeo(0.24, 0.014, 0.175), mats.linen);
  napBot.position.y = 0.007;
  const napTop = new THREE.Mesh(makeSoftNapkinGeo(0.215, 0.013, 0.155), mats.linen);
  napTop.position.set(0.008, 0.019, -0.004);
  napTop.rotation.y = -0.09;
  const napRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.0065, 8, 18)), mats.gold);
  napRing.scale.set(1.0, 0.62, 1.0);
  napRing.rotation.y = Math.PI * 0.5;
  napRing.position.set(0.01, 0.017, 0.0);
  napkinGroup.add(napBot, napTop, napRing);

  const spareTeapot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 14, 12)), mats.porcelain);
  spareTeapot.scale.set(1.1, 0.82, 1.1);
  spareTeapot.position.set(0.24, TROLLEY_LOW_Y + 0.088, 0.0);
  trolleyGroup.add(honeyJar, honeyCore, jarKnob, napkinGroup, spareTeapot);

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
  //    稳落绯红地毯内侧 (-4.45, 0, 1.94, rotY=0.08)，全部四桌腿 <= 2.25 < 地毯前缘 2.50，零压铜杆与流苏！
  // =========================================================================
  const chronicleConsole = createCarvedSalonConsole({
    width: 1.76,
    depth: 0.74,
    height: 0.82,
    shadowY: CARPET_TOP_Y + 0.001,
  });
  chronicleConsole.group.position.set(-4.45, 0, 1.94);
  chronicleConsole.group.rotation.y = 0.08;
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
  // 3. R5 招牌定制英雄器物 ③：琉璃雪瓷花架柱台（8.15, 0, 2.38，优雅退让竖琴视线）+ 立体多瓣绣球白玫瑰
  // =========================================================================
  const floralPedestal = new THREE.Group();
  floralPedestal.name = 'parlor_crystal_floral_pedestal';
  floralPedestal.position.set(8.15, 0, 2.38);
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

  // 琉璃花钵与丰盈立体雕塑冰蓝绣球白玫瑰盆景（零纸片海参！）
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

  const pedestalBouquet = buildSculptedBouquet({ radius: 0.28, height: 0.42, stemCount: 11, seed: 51, scale: 1.35 });
  pedestalBouquet.position.set(0, 1.28, 0);

  floralPedestal.add(
    pedColumn,
    pedGoldBase,
    pedGoldTop,
    crystalBowl,
    bowlRim,
    pedestalBouquet,
    H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.44, y: 0.009 })
  );
  updaters.push((dt, elapsed) => {
    pedestalBouquet.rotation.z = Math.sin(elapsed * 1.05 + 0.8) * 0.012;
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
  // 4. R5 4 幅博物馆级巴洛克描金油画 — 显式绑定 GPT 博物馆资产（无雾面遮挡，独立高位画灯！）
  //    红窗帘与书架之间黄金展位接入随年龄成长家族肖像 worldTex.agePortraitTexture(age, 'parlor')，随年龄热切换！
  // =========================================================================
  function createMuseumSalonPainting({ w, h, artKey, agePortraitContext }) {
    const pg = new THREE.Group();
    const hw = w * 0.5, hh = h * 0.5, fw = Math.min(0.095, Math.min(w, h) * 0.105);
    const outerShape = new THREE.Shape();
    outerShape.moveTo(-hw, -hh); outerShape.lineTo(hw, -hh); outerShape.lineTo(hw, hh); outerShape.lineTo(-hw, hh); outerShape.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-hw + fw, -hh + fw); hole.lineTo(hw - fw, -hh + fw); hole.lineTo(hw - fw, hh - fw); hole.lineTo(-hw + fw, hh - fw); hole.closePath();
    outerShape.holes.push(hole);
    const frameMesh = new THREE.Mesh(tracker.geo(new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.052, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.020, bevelSegments: 2,
    })), mats.gold);
    pg.add(frameMesh);

    let lastPortraitKey = (agePortraitContext && worldTex && typeof worldTex.getAgePortraitKey === 'function')
      ? worldTex.getAgePortraitKey(undefined, agePortraitContext)
      : artKey;
    const artTex = (agePortraitContext && worldTex && typeof worldTex.agePortraitTexture === 'function')
      ? worldTex.agePortraitTexture(undefined, agePortraitContext)
      : (worldTex && typeof worldTex.artTexture === 'function' ? worldTex.artTexture(lastPortraitKey) : null);
    const artNorm = artTex && artTex.userData && artTex.userData.normalMap ? artTex.userData.normalMap : null;
    const artMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: artTex,
      normalMap: artNorm,
      normalScale: artNorm ? new THREE.Vector2(0.28, 0.28) : undefined,
      color: 0xffffff,
      emissive: new THREE.Color(0x201810),
      emissiveIntensity: 0.12,
      roughness: 0.42,
      metalness: 0.04,
    }));
    const canvasMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w - fw * 1.9, h - fw * 1.9)), artMat);
    canvasMesh.position.z = 0.028;
    if (agePortraitContext) {
      pg.name = 'parlor_age_family_portrait';
      canvasMesh.name = 'parlor_age_family_portrait_canvas';
      pg.userData.portraitKey = lastPortraitKey;
    }
    pg.add(canvasMesh);

    // 独立墙座高位画廊铜灯（稳装于画框顶缘之上，绝不穿插画框，无遮画白雾片！）
    const mountY = hh + 0.17;
    const wallPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.028, 12)), mats.brass);
    wallPlate.rotation.x = Math.PI * 0.5;
    wallPlate.position.set(0, mountY, 0.012);
    const barW = Math.min(w * 0.52, 0.72);
    const hood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, barW, 10, 1, false, 0, Math.PI * 1.3)), mats.gold);
    hood.rotation.z = Math.PI * 0.5;
    hood.rotation.x = -0.55;
    hood.position.set(0, mountY - 0.02, 0.28);
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff6dc, emissive: new THREE.Color(0xffd78a), emissiveIntensity: 1.35, roughness: 0.18,
    }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, barW * 0.88, 8)), bulbMat);
    bulb.rotation.z = Math.PI * 0.5;
    bulb.position.set(0, mountY - 0.032, 0.27);
    [-barW * 0.30, barW * 0.30].forEach((sx) => {
      const armC = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.35, mountY, 0.02),
        new THREE.Vector3(sx, mountY + 0.04, 0.14),
        new THREE.Vector3(sx, mountY - 0.01, 0.27),
      ]);
      pg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armC, 10, 0.010, 6, false)), mats.brass));
    });
    pg.add(wallPlate, hood, bulb);
    return {
      group: pg,
      update(elapsed, env) {
        const lv = env ? (0.65 + (env.duskFactor || 0) * 0.45 + (env.nightFactor || 0) * 0.75) : 1.0;
        bulbMat.emissiveIntensity = 1.25 * lv * (0.97 + 0.03 * Math.sin(elapsed * 3.0));
        if (agePortraitContext && worldTex && typeof worldTex.getAgePortraitKey === 'function') {
          const nextKey = worldTex.getAgePortraitKey(env ? env.age : undefined, agePortraitContext);
          if (nextKey && nextKey !== lastPortraitKey && typeof worldTex.artTexture === 'function') {
            const nextTex = worldTex.artTexture(nextKey);
            if (nextTex) {
              artMat.map = nextTex;
              if (nextTex.userData && nextTex.userData.normalMap) {
                artMat.normalMap = nextTex.userData.normalMap;
              }
              artMat.needsUpdate = true;
            }
            lastPortraitKey = nextKey;
            pg.userData.portraitKey = nextKey;
          }
        }
      },
    };
  }

  const paintingSpecs = [
    // 红窗帘与新书架之间 Boiserie 内框正中黄金展位：随年龄成长家族肖像油画（x=4.60, w=0.96, h=0.72 -> x∈[4.12,5.08] 严居中零碰帘杆与书架！）
    { x: 4.60, y: 3.98, z: -5.06, rotY: 0, w: 0.96, h: 0.72, artKey: 'painting_sisters_trio', agePortraitContext: 'parlor' },
    // 西侧墙空墙段（育婴室门北侧）
    { x: -15.22, y: 4.18, z: -3.15, rotY: Math.PI * 0.5, w: 1.44, h: 1.12, artKey: 'painting_gallery_seascape' },
    // 东侧墙空墙段（宴会双开门两侧）
    { x: 15.22, y: 4.18, z: -2.42, rotY: -Math.PI * 0.5, w: 1.44, h: 1.12, artKey: 'painting_gallery_alpine' },
    { x: 15.22, y: 4.18, z: 2.38, rotY: -Math.PI * 0.5, w: 1.24, h: 1.34, artKey: 'painting_gallery_stilllife' },
  ];
  const paintings = [];
  for (let i = 0; i < paintingSpecs.length; i++) {
    const ps = paintingSpecs[i];
    const p = createMuseumSalonPainting(ps);
    p.group.position.set(ps.x, ps.y, ps.z);
    if (ps.rotY) p.group.rotation.y = ps.rotY;
    group.add(p.group);
    paintings.push(p);
  }

  // =========================================================================
  // 5. P0-2 彻底删除全部户外黑铁煤气路灯，换装洛可可鎏金细杆雪瓷褶皱布罩室内落地灯！
  //    摆位严格置于壁炉外侧、奶油椅旁及东翼角落，100% 避让壁炉火焰、前景地毯与爱丽丝视野！
  //    （全场景 3 层合计新增 PointLight <= 1，isSoftware 时为 0）
  // =========================================================================
  const silkShadeGeo = (() => {
    const geo = new THREE.CylinderGeometry(0.155, 0.295, 0.34, 48, 6, true);
    const sp = geo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const sx = sp.getX(i), sy = sp.getY(i), sz = sp.getZ(i);
      const ang = Math.atan2(sz, sx);
      const pleat = 1.0 + Math.sin(ang * 24.0) * 0.032;
      sp.setXYZ(i, sx * pleat, sy, sz * pleat);
    }
    sp.needsUpdate = true;
    geo.computeVertexNormals();
    return tracker.geo(geo);
  })();
  const lampBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(0.20, 0.045),
    new THREE.Vector2(0.13, 0.10),
    new THREE.Vector2(0.055, 0.18),
    new THREE.Vector2(0.032, 0.24),
  ], 18));
  const lampStemGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.028, 0.24),
    new THREE.Vector2(0.020, 0.42),
    new THREE.Vector2(0.044, 0.56),
    new THREE.Vector2(0.022, 0.68),
    new THREE.Vector2(0.017, 1.38),
    new THREE.Vector2(0.042, 1.48),
    new THREE.Vector2(0.018, 1.58),
    new THREE.Vector2(0.036, 1.82),
  ], 14));

  function createRococoFloorLamp({ withLight = false, shadowY = 0.009 } = {}) {
    const lg = new THREE.Group();
    const base = new THREE.Mesh(lampBaseGeo, mats.snowMarble);
    base.castShadow = true;
    const baseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.195, 0.014, 8, 22)), mats.gold);
    baseRing.rotation.x = Math.PI * 0.5;
    baseRing.position.y = 0.045;
    const stem = new THREE.Mesh(lampStemGeo, mats.gold);
    stem.castShadow = true;
    // 细杆中段雪瓷装饰宝珠
    const porcKnop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.056, 14, 12)), mats.porcelain);
    porcKnop.scale.set(1.0, 1.28, 1.0);
    porcKnop.position.y = 1.06;

    // 奶油暖金褶皱丝绸布艺灯罩 + 上下细金边 + 内置暖光灯珠
    const shadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff8e6,
      emissive: new THREE.Color(0xffd280),
      emissiveIntensity: 0.48,
      roughness: 0.68,
      metalness: 0.02,
      sheen: 0.52,
      sheenColor: new THREE.Color(0xfff5d4),
      side: THREE.DoubleSide,
    }));
    const shade = new THREE.Mesh(silkShadeGeo, shadeMat);
    shade.position.y = 1.94;
    const topRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.156, 0.008, 6, 24)), mats.gold);
    topRim.rotation.x = Math.PI * 0.5;
    topRim.position.y = 2.11;
    const botRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.296, 0.009, 6, 28)), mats.gold);
    botRim.rotation.x = Math.PI * 0.5;
    botRim.position.y = 1.77;
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 10, 8)), mats.gold);
    finial.position.y = 2.16;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe09c,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.92;
    halo.scale.set(1.18, 1.05, 1);

    let ptLight = null;
    if (withLight) {
      ptLight = new THREE.PointLight(0xffd68c, 1.15, 7.5, 1.8);
      ptLight.position.y = 1.86;
      lg.add(ptLight);
    }

    lg.add(
      base, baseRing, stem, porcKnop, shade, topRim, botRim, finial, halo,
      H.createContactShadowDecal(tracker, { w: 0.64, d: 0.64, opacity: 0.38, y: shadowY })
    );
    return {
      group: lg,
      update(elapsed, env) {
        const boost = 0.82 + ((env && env.duskFactor) || 0) * 0.42 + ((env && env.nightFactor) || 0) * 0.68;
        const flk = 0.96 + 0.04 * Math.sin(elapsed * 4.2);
        shadeMat.emissiveIntensity = Math.min(1.15, 0.44 * boost * flk);
        haloMat.opacity = Math.min(0.46, 0.20 * boost * flk);
        if (ptLight) ptLight.intensity = 1.05 * boost * flk;
      },
    };
  }

  // 左落地灯稳立壁炉左前花毯边（与左青花盆横向视线距 >= 1.16m、世界 X 距 1.84m，零顶壁炉台阶）；
  // 右落地灯迁离爱丽丝脑后与书架前，置入东翼挂毯与留声机旁 (10.25, -4.10)，令书架与爱丽丝彻底独立清爽！
  const lanternSpecs = [
    { x: -6.18, z: -2.52, withLight: !isSoftware, shadowY: CARPET_TOP_Y + 0.001 },
    { x: 10.25, z: -4.10, withLight: false, shadowY: 0.009 },
    { x: 13.25, z: -2.75, withLight: false, shadowY: 0.009 },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lanternSpecs.length; i++) {
    const ls = lanternSpecs[i];
    const lamp = createRococoFloorLamp({ withLight: ls.withLight, shadowY: ls.shadowY });
    lamp.group.position.set(ls.x, 0, ls.z);
    group.add(lamp.group);
    lanternPosts.push(lamp);
  }

  // =========================================================================
  // 6. R6 次级微细节：室内青花雪瓷立体多瓣绣球玫瑰盆景（移开白沙发背后穿模盆栽！）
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
  const planterSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x302920,
    roughness: 0.96,
    metalness: 0.0,
  }));
  const planterSoilGeo = tracker.geo(new THREE.CircleGeometry(0.292, 18));
  planterSoilGeo.rotateX(-Math.PI * 0.5);
  // 左青花盆外移至 (-8.02, -4.35) 与左落地灯 (-6.18, -2.52) 拉开 >= 1.16m 横向视线距且避开淡蓝毯 (-8.425) 与壁炉；
  // 东侧盆景置于东翼开阔角落 (12.75, -4.35)
  const floorPlanterSpecs = [
    { x: -8.02, z: -4.35, seed: 73, scale: 0.94 },
    { x: 12.75, z: -4.35, seed: 89, scale: 0.96 },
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
    // 哑光苔藓培养土圆盘垫底，杜绝俯视露出生硬蓝瓷盆内底
    const soilDisc = new THREE.Mesh(planterSoilGeo, planterSoilMat);
    soilDisc.position.y = 0.49;
    // 压低花束重心并加大外展幅面，自然溢出花盆口
    const bouquet = buildSculptedBouquet({ radius: 0.38, height: 0.44, stemCount: 14, seed: fp.seed, scale: 1.38 });
    bouquet.position.set(0, 0.39, 0);
    // 外层双圈向外舒展的立体微弯绿叶裙（bouquet 局部 y=0.15/0.19 -> 盆局部 y=0.54/0.58，紧贴金边盆沿柔化遮盖盆口！）
    for (let li = 0; li < 14; li++) {
      const la = (li / 14) * Math.PI * 2 + fp.seed * 0.13;
      const isOuter = li % 2 === 0;
      const skirtLeaf = new THREE.Mesh(curvedLeafGeo, mats.softLeaf);
      const lsc = isOuter ? 1.85 : 1.52;
      skirtLeaf.scale.set(lsc * 1.12, lsc, lsc);
      const rad = isOuter ? 0.21 : 0.14;
      skirtLeaf.position.set(Math.cos(la) * rad, isOuter ? 0.15 : 0.19, Math.sin(la) * rad);
      skirtLeaf.rotation.order = 'YXZ';
      skirtLeaf.rotation.y = -la + Math.PI * 0.5;
      skirtLeaf.rotation.x = isOuter ? 1.32 : 1.02;
      bouquet.add(skirtLeaf);
    }
    // 4 朵低位贴沿白玫瑰/浅蓝绣球柔和收口（bouquet 局部 y=0.21 -> 盆局部 y=0.60，饱满贴合盆沿）
    for (let bi = 0; bi < 4; bi++) {
      const ba = (bi / 4) * Math.PI * 2 + 0.45 + i * 0.5;
      const rimBloom = bi % 2 === 0
        ? buildSculptedRose(mats.whiteRose, 1.12)
        : buildHydrangeaCluster(mats.hydrangeaIce, 0.96);
      rimBloom.position.set(Math.cos(ba) * 0.24, 0.21, Math.sin(ba) * 0.24);
      rimBloom.rotation.set(Math.sin(ba) * 0.42, ba, -Math.cos(ba) * 0.42);
      bouquet.add(rimBloom);
    }
    pg.add(pot, potRim, soilDisc, bouquet, H.createContactShadowDecal(tracker, { w: 0.96, d: 0.96, opacity: 0.42, y: 0.009 }));
    pg.scale.setScalar(fp.scale);
    group.add(pg);
    updaters.push((dt, elapsed) => {
      bouquet.rotation.z = Math.sin(elapsed * 1.0 + i * 0.8) * 0.012;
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

  // 散落精致雪白/香槟花瓣（清理左桌底穿模请柬纸片，严控落位远离爱丽丝脚底与边几！）
  const scatterSpecs = [
    { type: 'petals', x: -1.35, z: -3.62, w: 1.7, d: 0.72, count: 8, scale: 0.72, color: 0xfffdf6, y: 0.013, seed: 103 },
    { type: 'petals', x: 1.45, z: -3.62, w: 1.7, d: 0.72, count: 8, scale: 0.72, color: 0xf2f8ff, y: 0.013, seed: 127 },
    { type: 'petals', x: -1.15, z: 1.45, w: 1.0, d: 0.55, count: 5, scale: 0.65, color: 0xfff8e7, y: CARPET_TOP_Y + 0.004, seed: 149 },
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

  // R7 近景下午茶推车与花架上方淡暖金柔光微尘（克制柔化，零生硬白点）
  const localMoteSpecs = [
    { x: -2.12, y: 1.75, z: 1.82, w: 2.4, h: 2.3, d: 1.8, count: isSoftware ? 16 : 24, seed: 811 },
    { x: 2.45, y: 1.85, z: -0.25, w: 2.8, h: 2.4, d: 2.2, count: isSoftware ? 16 : 24, seed: 853 },
  ];
  const localMotes = [];
  for (let i = 0; i < localMoteSpecs.length; i++) {
    const lm = localMoteSpecs[i];
    const m = H.createSunbeamDustMotes(tracker, {
      count: lm.count,
      width: lm.w,
      height: lm.h,
      depth: lm.d,
      colors: [0xffeab8, 0xffd788, 0xfff2d2],
      size: 11,
      opacity: 0.30,
      speed: 0.20,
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
      z: 0.80,
      radius: 1.55,
      markerColor: 0xf2cb72,
      onInteract(api) {
        const msg = TROLLEY_PASTRY_NOTES[state.trolleyIdx % TROLLEY_PASTRY_NOTES.length];
        state.trolleyIdx++;
        state.trolleyPulse = 1.0;
        api.playSfx('chime');
        scheduleLater(() => api.playSfx('water'), 220);
        api.triggerAtmospherePulse({ color: 0xffe094, intensity: 4.2, x: -2.12, y: 1.45, z: 1.82 });
        api.notify(msg, 4800);
      },
    },
    {
      id: 'sisters_tea_chronicle',
      label: '翻阅三姐妹午后茶会手记',
      prompt: '按 [E] 翻阅三姐妹午后茶会手记',
      x: -4.45,
      z: 0.92,
      radius: 1.55,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = TEA_CHRONICLE_NOTES[state.chronicleIdx % TEA_CHRONICLE_NOTES.length];
        state.chronicleIdx++;
        state.chroniclePulse = 1.0;
        api.playSfx('paper');
        scheduleLater(() => api.playSfx('chime'), 180);
        api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.0, x: -4.45, y: 1.40, z: 1.94 });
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
    mk.group.position.set(d.x, 0.008, d.z);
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
    salonLightEnv.age = env ? env.age : undefined;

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
