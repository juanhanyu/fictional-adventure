/**
 * js/world3d/layers/garden/near.js
 * 公爵府 · 雪瓷玫瑰花园（garden）— 电影级前景框景、古典雕线精修与接触阴影层
 *
 * 严格遵循零 import、零新增 PointLight、不挡中央步行区与 hero/near/props/far 四机位铁律：
 *   1. 前景巴洛克雪瓷玫瑰拱架精修：
 *      - 彻底清除拱柱“红皮鸭蛋/白鹅蛋”与“深蓝扁插片”
 *      - 补建古典垂直雕刻凹槽（Fluting）、多层阶梯柱础（Plinth）与柱头收口
 *      - 换用自然贴合柱面的双股藤蔓 + 密集立体深绿月季叶簇 + 绯红/珊瑚粉/奶白多层卷瓣玫瑰小簇
 *   2. 左右上角霜梅白玫瑰探枝体积化：
 *      - 彻底移除大尺寸竖挂纸帘与侧立平面纸片，改用缩小细碎的微穹顶立体交叉小枝叶团（0 侧视扁纸条、0 黑洞花片）
 *   3. 中景建筑立面去重叠：
 *      - 仅对礼拜堂门洞、起居室落地门、餐厅侧门、练武场石拱门施加单一紧贴墙体的古典斜角拱框与拱心石
 *      - 移除撞穿主宅二层窗户的冗余哥特拱与重复彩窗外环
 *   4. 地坪晴雨分层与全场冷灰蓝羽化接触阴影：
 *      - 4 处地面露珠镜滩仅雨天显现，晴天保持干净雪瓷石板漫反射
 *      - 全部建筑、喷泉、凉亭、长椅、欧式柱灯与路灯精准按地坪高度补齐冷灰蓝柔和椭圆接触阴影
 *   5. 大幅精简柔化晨光浮尘，告别满屏浮噪白点
 */

function makeNearRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 圆润贝塞尔勺形弧曲花瓣原型（彻底替代方角折纸 PlaneGeometry） */
function buildNearRoundedPetalProto(THREE, pw, ph, cupDepth, curlBack = 0.0) {
  const sh = new THREE.Shape();
  const hw = pw * 0.5;
  sh.moveTo(0, 0);
  sh.bezierCurveTo(hw * 0.65, ph * 0.08, hw * 1.12, ph * 0.42, hw * 0.94, ph * 0.74);
  sh.bezierCurveTo(hw * 0.72, ph * 1.00, hw * 0.26, ph * 1.04, 0, ph * 0.98);
  sh.bezierCurveTo(-hw * 0.26, ph * 1.04, -hw * 0.72, ph * 1.00, -hw * 0.94, ph * 0.74);
  sh.bezierCurveTo(-hw * 1.12, ph * 0.42, -hw * 0.65, ph * 0.08, 0, 0);
  const geo = new THREE.ShapeGeometry(sh, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const nx = x / Math.max(1e-4, hw);
    const v = Math.max(0, Math.min(1, y / Math.max(1e-4, ph)));
    const cup = (1.0 - nx * nx) * cupDepth * Math.sin(v * Math.PI)
      + Math.sin(v * Math.PI * 0.85) * cupDepth * 0.55
      - v * v * curlBack;
    pos.setZ(i, cup);
  }
  return geo;
}

/** 精致多环微卷圆润弧形花瓣立体玫瑰花簇（3 环 15 片贝塞尔圆头勺形瓣 + 柔和花心渐变 + 球面法线！） */
function createNearRoseBloomGeo(THREE, tracker, H) {
  const positions = [];
  const colors = [];
  const indices = [];

  const tmpV = new THREE.Vector3();
  const petalMat = new THREE.Matrix4();
  const qRot = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const sVec = new THREE.Vector3(1, 1, 1);
  const tVec = new THREE.Vector3();

  const rings = [
    { count: 4, r: 0.015, pw: 0.056, ph: 0.068, tilt: 0.36, yOff: 0.018, angOff: 0.0, cup: 0.018, shade: 0.78 },
    { count: 5, r: 0.034, pw: 0.078, ph: 0.090, tilt: 0.80, yOff: 0.008, angOff: 0.34, cup: 0.022, shade: 0.94 },
    { count: 6, r: 0.052, pw: 0.094, ph: 0.100, tilt: 1.20, yOff: -0.002, angOff: 0.66, cup: 0.024, shade: 1.05 },
  ];

  // 底部 5 片贴合花托的小绿萼片与短花梗（锚点在原点 y=0，直接稳插实心藤条无浮空断口）
  const calyxProto = new THREE.ConeGeometry(0.026, 0.038, 6);
  calyxProto.rotateX(Math.PI);
  const cPos = calyxProto.attributes.position;
  const cIdx = calyxProto.index ? calyxProto.index.array : null;
  for (let vi = 0; vi < cPos.count; vi++) {
    positions.push(cPos.getX(vi), cPos.getY(vi) - 0.004, cPos.getZ(vi));
    colors.push(0.28, 0.46, 0.24);
  }
  if (cIdx) {
    for (let ii = 0; ii < cIdx.length; ii++) indices.push(cIdx[ii]);
  } else {
    for (let ii = 0; ii < cPos.count; ii++) indices.push(ii);
  }
  calyxProto.dispose();

  for (let ri = 0; ri < rings.length; ri++) {
    const rg = rings[ri];
    const proto = buildNearRoundedPetalProto(THREE, rg.pw, rg.ph, rg.cup, rg.cup * 0.26);
    const bPos = proto.attributes.position;
    const bIdx = proto.index ? proto.index.array : null;
    for (let k = 0; k < rg.count; k++) {
      const ang = (k / rg.count) * Math.PI * 2 + rg.angOff;
      const vOffset = positions.length / 3;
      eul.set(rg.tilt, ang, 0, 'YXZ');
      qRot.setFromEuler(eul);
      tVec.set(Math.sin(ang) * rg.r, rg.yOff, Math.cos(ang) * rg.r);
      petalMat.compose(tVec, qRot, sVec);

      for (let vi = 0; vi < bPos.count; vi++) {
        const ly = bPos.getY(vi);
        const tipT = Math.max(0, Math.min(1, ly / rg.ph));
        tmpV.set(bPos.getX(vi), ly, bPos.getZ(vi)).applyMatrix4(petalMat);
        positions.push(tmpV.x, tmpV.y, tmpV.z);
        const lum = rg.shade * (0.86 + tipT * 0.20);
        colors.push(Math.min(1.12, lum), Math.min(1.12, lum * 0.98), Math.min(1.12, lum * 0.99));
      }
      if (bIdx) {
        for (let ii = 0; ii < bIdx.length; ii++) indices.push(bIdx[ii] + vOffset);
      } else {
        for (let ii = 0; ii < bPos.count; ii++) indices.push(ii + vOffset);
      }
    }
    proto.dispose();
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  if (H && typeof H.applySphericalFoliageNormals === 'function') {
    H.applySphericalFoliageNormals(geo, { x: 0, y: 0.0, z: 0 }, {
      upBias: 0.06,
      writeVertexAO: false,
    });
  } else {
    geo.computeVertexNormals();
  }
  return geo;
}

/** R8 P0-2：圆润弧弯立体三叶月季复叶簇几何（带实体短叶柄锚点于原点 + 3 片圆润自然下垂卵叶 + 叶脉 UV + 球面法线，0 硬边菱形剪纸片！） */
function createNearRoseLeafClusterGeo(THREE, tracker, H) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.bezierCurveTo(0.034, 0.016, 0.054, 0.058, 0.044, 0.106);
  sh.bezierCurveTo(0.034, 0.138, 0.016, 0.156, 0, 0.162);
  sh.bezierCurveTo(-0.016, 0.156, -0.034, 0.138, -0.044, 0.106);
  sh.bezierCurveTo(-0.054, 0.058, -0.034, 0.016, 0, 0);

  const single = new THREE.ShapeGeometry(sh, 6);
  const sPos = single.attributes.position;
  const sUvs = new Float32Array(sPos.count * 2);
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const t = Math.max(0, Math.min(1, y / 0.162));
    sUvs[i * 2] = Math.max(0, Math.min(1, 0.5 + x / 0.112));
    sUvs[i * 2 + 1] = t;
    // 自然弧形杯弯 + 叶尖柔美下垂拱弧（多段真实 3D 曲面）
    const midribFold = -(x * x) * 4.4;
    const archDroop = Math.sin(t * Math.PI * 0.85) * 0.032 - t * t * 0.056;
    sPos.setZ(i, midribFold + archDroop);
  }
  const sIdx = single.index ? single.index.array : null;

  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const tmpV = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pV = new THREE.Vector3();
  const scV = new THREE.Vector3();

  // 实体短叶柄（锚点严格在原点 0,0,0，直接嵌合在实心藤条表面，0 浮空）
  const petiole = new THREE.CylinderGeometry(0.0042, 0.0062, 0.052, 5);
  petiole.translate(0, 0.024, 0);
  const ptPos = petiole.attributes.position;
  const ptIdx = petiole.index ? petiole.index.array : null;
  for (let vi = 0; vi < ptPos.count; vi++) {
    positions.push(ptPos.getX(vi), ptPos.getY(vi), ptPos.getZ(vi));
    uvs.push(0.5, 0.08);
    colors.push(0.52, 0.64, 0.48);
  }
  if (ptIdx) {
    for (let ii = 0; ii < ptIdx.length; ii++) indices.push(ptIdx[ii]);
  } else {
    for (let ii = 0; ii < ptPos.count; ii++) indices.push(ii);
  }
  petiole.dispose();

  const leaflets = [
    { pos: [0, 0.044, 0.006], rot: [0.32, 0, 0], sc: 1.04, shade: 1.04 },
    { pos: [-0.016, 0.024, 0.002], rot: [0.54, 0.38, 0.92], sc: 0.82, shade: 0.90 },
    { pos: [0.016, 0.024, 0.002], rot: [0.54, -0.38, -0.92], sc: 0.82, shade: 0.90 },
  ];

  for (let li = 0; li < leaflets.length; li++) {
    const lf = leaflets[li];
    const vOff = positions.length / 3;
    e.set(lf.rot[0], lf.rot[1], lf.rot[2], 'YXZ');
    q.setFromEuler(e);
    pV.set(lf.pos[0], lf.pos[1], lf.pos[2]);
    scV.setScalar(lf.sc);
    m4.compose(pV, q, scV);

    for (let vi = 0; vi < sPos.count; vi++) {
      tmpV.set(sPos.getX(vi), sPos.getY(vi), sPos.getZ(vi)).applyMatrix4(m4);
      positions.push(tmpV.x, tmpV.y, tmpV.z);
      const u = sUvs[vi * 2];
      const v = sUvs[vi * 2 + 1];
      uvs.push(u, v);
      const grad = lf.shade * (0.76 + v * 0.30);
      colors.push(Math.min(1.10, grad * 0.94), Math.min(1.12, grad * 1.03), Math.min(1.06, grad * 0.92));
    }
    if (sIdx) {
      for (let ii = 0; ii < sIdx.length; ii++) indices.push(sIdx[ii] + vOff);
    } else {
      for (let ii = 0; ii < sPos.count; ii++) indices.push(ii + vOff);
    }
  }

  single.dispose();
  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  if (H && typeof H.applySphericalFoliageNormals === 'function') {
    H.applySphericalFoliageNormals(geo, { x: 0, y: 0.04, z: -0.06 }, {
      upBias: 0.12,
      writeVertexAO: false,
    });
  } else {
    geo.computeVertexNormals();
  }
  return geo;
}

/** 手绘植物叶脉与明暗渐变贴图（用于攀爬玫瑰叶，彻底消除雪瓷柱上的硬边剪纸感！） */
function createNearLeafVeinTex(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 128;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, sz, 0, 0);
  bg.addColorStop(0.0, '#36683c');
  bg.addColorStop(0.50, '#5a9954');
  bg.addColorStop(0.88, '#82be6a');
  bg.addColorStop(1.0, '#a0d47e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  const edge = ctx.createRadialGradient(sz * 0.5, sz * 0.50, sz * 0.12, sz * 0.5, sz * 0.50, sz * 0.64);
  edge.addColorStop(0.0, 'rgba(232,252,200,0.20)');
  edge.addColorStop(0.72, 'rgba(60,110,60,0.0)');
  edge.addColorStop(1.0, 'rgba(24,58,32,0.34)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, sz, sz);

  ctx.strokeStyle = 'rgba(218, 248, 178, 0.52)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(sz * 0.5, sz * 0.96);
  ctx.lineTo(sz * 0.5, sz * 0.08);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(206, 240, 168, 0.38)';
  ctx.lineWidth = 1.4;
  for (let k = 1; k <= 5; k++) {
    const y0 = sz * (0.88 - k * 0.14);
    const span = sz * (0.36 - Math.abs(k - 2.6) * 0.06);
    ctx.beginPath();
    ctx.moveTo(sz * 0.5, y0);
    ctx.quadraticCurveTo(sz * 0.5 + span * 0.55, y0 - sz * 0.05, sz * 0.5 + span, y0 - sz * 0.13);
    ctx.moveTo(sz * 0.5, y0);
    ctx.quadraticCurveTo(sz * 0.5 - span * 0.55, y0 - sz * 0.05, sz * 0.5 - span, y0 - sz * 0.13);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 缩小细碎的微穹顶立体交叉小枝叶团几何（球面法线转移 + 柔光体积 AO，配合掠角淡隐彻底告别纸片！） */
function createCrossedMicroSprigGeo(THREE, tracker, w = 0.52, h = 0.48, H = null) {
  const planes = [
    { ry: 0, rx: 0.18, rz: 0.08 },
    { ry: 1.26, rx: -0.15, rz: -0.10 },
  ];
  const base = new THREE.PlaneGeometry(w, h, 3, 3);
  const bPos = base.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i) / (w * 0.5);
    const y = bPos.getY(i) / (h * 0.5);
    bPos.setZ(i, (0.32 - (x * x + y * y) * 0.30) * w * 0.30);
  }
  const srcPos = base.attributes.position.array;
  const srcUv = base.attributes.uv.array;
  const srcIdx = base.index.array;
  const vCount = bPos.count;

  const mergedPos = new Float32Array(srcPos.length * planes.length);
  const mergedUv = new Float32Array(srcUv.length * planes.length);
  const mergedIdx = new Uint16Array(srcIdx.length * planes.length);
  const tmpV = new THREE.Vector3();
  const eul = new THREE.Euler();
  const quat = new THREE.Quaternion();

  for (let p = 0; p < planes.length; p++) {
    const cfg = planes[p];
    eul.set(cfg.rx, cfg.ry, cfg.rz, 'YXZ');
    quat.setFromEuler(eul);
    const pOff = p * srcPos.length;
    const uOff = p * srcUv.length;
    const iOff = p * srcIdx.length;
    const vOff = p * vCount;
    for (let vi = 0; vi < vCount; vi++) {
      tmpV.set(srcPos[vi * 3], srcPos[vi * 3 + 1], srcPos[vi * 3 + 2]).applyQuaternion(quat);
      mergedPos[pOff + vi * 3] = tmpV.x;
      mergedPos[pOff + vi * 3 + 1] = tmpV.y;
      mergedPos[pOff + vi * 3 + 2] = tmpV.z;
      mergedUv[uOff + vi * 2] = srcUv[vi * 2];
      mergedUv[uOff + vi * 2 + 1] = srcUv[vi * 2 + 1];
    }
    for (let ii = 0; ii < srcIdx.length; ii++) {
      mergedIdx[iOff + ii] = srcIdx[ii] + vOff;
    }
  }
  base.dispose();

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
  geo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
  if (H && typeof H.applySphericalFoliageNormals === 'function') {
    H.applySphericalFoliageNormals(geo, { x: 0, y: 0, z: 0 }, {
      upBias: h * 0.28,
      innerAO: 0.78,
      outerAO: 1.05,
    });
  } else {
    geo.computeVertexNormals();
  }
  return geo;
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'garden_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds)
    || (meta && meta.walkBounds)
    || { minX: -22, maxX: 22, minZ: -2.6, maxZ: 3.2 };
  const fgEdgeZ = walkBounds.maxZ + 0.65; // 3.85

  // 共享 PBR 贴图安全获取（严禁把 worldTex 共享贴图塞进 tracker.tex）
  function safeGetTex(fn) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    try { return fn() || null; } catch (_) { return null; }
  }
  const rawCarvedMarble = safeGetTex(() => worldTex && typeof worldTex.carvedMarble === 'function' && worldTex.carvedMarble());
  const marbleMap = rawCarvedMarble && rawCarvedMarble.isTexture ? rawCarvedMarble : (rawCarvedMarble && rawCarvedMarble.map) || null;
  const marbleNorm = (rawCarvedMarble && (rawCarvedMarble.userData && rawCarvedMarble.userData.normalMap || rawCarvedMarble.normalMap))
    || safeGetTex(() => worldTex && worldTex.normals && worldTex.normals.marble) || null;
  const marbleRough = (rawCarvedMarble && (rawCarvedMarble.userData && rawCarvedMarble.userData.roughnessMap || rawCarvedMarble.roughnessMap))
    || safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const bumpIron = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const roughIron = safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const bumpWood = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8fe,
    map: marbleMap,
    normalMap: marbleNorm,
    normalScale: marbleNorm ? new THREE.Vector2(0.28, 0.28) : undefined,
    roughnessMap: marbleRough,
    roughness: 0.48,
    metalness: 0.05,
  }));

  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2ebf6,
    map: marbleMap,
    normalMap: marbleNorm,
    normalScale: marbleNorm ? new THREE.Vector2(0.32, 0.32) : undefined,
    roughnessMap: marbleRough,
    roughness: 0.56,
    metalness: 0.06,
  }));

  const fluteShadowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcad8eb,
    roughness: 0.62,
    metalness: 0.04,
  }));

  // 深青铁艺 + 温润香槟淡金
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x24344c,
    bumpMap: bumpIron,
    bumpScale: 0.014,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.78,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0d998,
    roughness: 0.30,
    metalness: 0.66,
  }));

  const plumBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x563c32,
    bumpMap: bumpWood,
    bumpScale: 0.022,
    roughness: 0.86,
    metalness: 0.02,
  }));

  const vineStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x285b35,
    roughness: 0.82,
    metalness: 0.02,
  }));

  const sconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7df,
    emissive: new THREE.Color(0xffd280),
    emissiveIntensity: 0.55,
    roughness: 0.20,
    transparent: true,
    opacity: 0.88,
  }));

  const nearLeafVeinTex = createNearLeafVeinTex(THREE, tracker);
  const roseLeafClusterGeo = createNearRoseLeafClusterGeo(THREE, tracker, H);
  const roseLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: nearLeafVeinTex,
    vertexColors: true,
    alphaTest: 0.28,
    roughness: 0.66,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(roseLeafMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xdff7b8,
      sssStrength: 0.36,
      cacheTag: 'near_arch_leaf_v2',
    });
  }

  const roseBloomGeo = createNearRoseBloomGeo(THREE, tracker, H);
  const roseBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0x521222),
    emissiveIntensity: 0.06,
    roughness: 0.48,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(roseBloomMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xffe4ec,
      sssStrength: 0.34,
      cacheTag: 'near_arch_rose',
    });
  }

  const maskedLowPolyObjs = [];
  const boughSwayers = [];
  const shrubAnimators = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];
  const sconceHaloMats = [];
  const nearGlowTex = safeGetTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  /* ==========================================================================
   * 【零】可逆检查并掩隐任何遗留粗糙圆锥占位物（严禁碰交互/出口/NPC，dispose 100% 还原）
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const rootChildren = built.group.children;
    for (let i = 0; i < rootChildren.length; i++) {
      const child = rootChildren[i];
      if (!child || !child.position) continue;

      if (
        Math.abs(child.position.x - (-13.6)) < 0.35 &&
        Math.abs(child.position.z - (-3.45)) < 0.35 &&
        Array.isArray(child.children)
      ) {
        for (let k = 0; k < child.children.length; k++) {
          const m = child.children[k];
          if (
            m &&
            m.isMesh &&
            m.geometry &&
            m.geometry.type === 'ConeGeometry' &&
            m.geometry.parameters &&
            m.geometry.parameters.radialSegments === 5 &&
            Math.abs((m.geometry.parameters.radius || 0) - 0.11) < 0.03
          ) {
            maskedLowPolyObjs.push({ obj: m, prevVisible: m.visible });
            m.visible = false;
          }
        }
      }
    }
  }

  /* ==========================================================================
   * 【一】前景巴洛克雪瓷玫瑰拱架（无红鸭蛋/白鹅蛋/深蓝插片，补全竖向雕刻凹槽与柱础）
   * ========================================================================== */
  const fgGroup = new THREE.Group();
  fgGroup.name = 'garden_foreground_frame';
  group.add(fgGroup);

  const tmpObj = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  function buildInstanced(targetGroup, geo, mat, list, applyFn, trackGeo = true) {
    if (!list.length) return null;
    const gUse = trackGeo ? tracker.geo(geo) : geo;
    const inst = new THREE.InstancedMesh(gUse, mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i], i, inst);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    targetGroup.add(inst);
    return inst;
  }

  // 共享精细雕花凹槽立柱条与阶梯柱础轮廓
  const fluteStripGeo = tracker.geo(new THREE.BoxGeometry(0.032, 1.0, 0.008));
  const colPlinthBotGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.18, 0.72));
  const colPlinthMidGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.14, 0.62));
  const colPlinthTopGeo = tracker.geo(new THREE.BoxGeometry(0.48, 0.09, 0.54));
  const colCapAbacusGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.12, 0.62));
  const colCapNeckGeo = tracker.geo(new THREE.BoxGeometry(0.48, 0.09, 0.54));

  function addBaroqueRoseArchWing(x, z, rotY, opts = {}) {
    const {
      width = 2.32,
      height = 6.05,
      frameWidth = 0.36,
      depth = 0.46,
      hasLantern = true,
      seed = 101,
    } = opts;

    const wing = new THREE.Group();
    wing.position.set(x, 0, z);
    wing.rotation.y = rotY;
    const wingRng = makeNearRng(seed * 97 + 13);

    // 1. 斜角精雕雪瓷石拱骨架（关闭 pillarBases，彻底消除圆形柱头/柱础从方柱鼓出穿模！）
    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.60,
      color: 0xf2f7fd,
      accentColor: 0xf0d998,
      tracery: false,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    wing.add(arch);

    // 精确同步 createExtrudedGothicArch 真实石雕外包络（含斜角与内凹券阶）
    const innerHalfW = Math.max(0.45, width * 0.5);
    const fw = Math.max(0.14, frameWidth);
    const outerHalfW = innerHalfW + fw;
    const springY = Math.max(0.5, height * 0.60);
    const outerApexY = Math.max(springY + 0.6, height);
    const innerApexY = Math.max(springY + 0.35, outerApexY - fw * 1.15);
    const innerRise = innerApexY - springY;
    const halfSpan = innerHalfW + fw * 0.5;
    const bevelX = Math.min(0.055, fw * 0.18);
    const bevelZ = Math.min(0.065, depth * 0.16);
    const stepHalfZ = (depth * 1.16) * 0.5 + 0.032;
    const trueHalfX = fw * 0.5 + bevelX;
    const trueHalfZ = Math.max(depth * 0.5 + bevelZ, stepHalfZ);

    // 2. 双柱古典垂直雕刻凹槽（Fluting）+ 多层阶梯柱础收口 + 柱头线脚
    const fluteBotY = 0.78;
    const fluteTopY = springY - 0.19;
    const fluteH = Math.max(1.2, fluteTopY - fluteBotY);
    const fluteMidY = (fluteBotY + fluteTopY) * 0.5;
    const fluteFaceZ = trueHalfZ + 0.002;
    [-halfSpan, halfSpan].forEach((px) => {
      // 多层阶梯古典柱础收口（Plinth + Base Moldings）
      const pBot = new THREE.Mesh(colPlinthBotGeo, stoneTrimMat);
      pBot.position.set(px, 0.44, 0);
      const pMid = new THREE.Mesh(colPlinthMidGeo, porcelainMat);
      pMid.position.set(px, 0.59, 0);
      const pTop = new THREE.Mesh(colPlinthTopGeo, stoneTrimMat);
      pTop.position.set(px, 0.70, 0);
      const pGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.028, 0.56)), goldMat);
      pGold.position.set(px, 0.755, 0);

      // 古典柱头托盘与淡金颈线
      const cNeck = new THREE.Mesh(colCapNeckGeo, stoneTrimMat);
      cNeck.position.set(px, springY - 0.14, 0);
      const cGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.030, 0.56)), goldMat);
      cGold.position.set(px, springY - 0.08, 0);
      const cAbacus = new THREE.Mesh(colCapAbacusGeo, porcelainMat);
      cAbacus.position.set(px, springY + 0.01, 0);
      wing.add(pBot, pMid, pTop, pGold, cNeck, cGold, cAbacus);

      // 柱身前后两面 4 条古典垂直雕刻凹槽（严格贴合 trueHalfZ + 0.002，起止严避柱础与柱头）
      for (let f = -1.5; f <= 1.5; f += 1) {
        const fx = px + f * 0.072;
        const flFront = new THREE.Mesh(fluteStripGeo, fluteShadowMat);
        flFront.scale.y = fluteH;
        flFront.position.set(fx, fluteMidY, fluteFaceZ);
        const flBack = new THREE.Mesh(fluteStripGeo, fluteShadowMat);
        flBack.scale.y = fluteH;
        flBack.position.set(fx, fluteMidY, -fluteFaceZ);
        wing.add(flFront, flBack);
      }
    });

    // 3. 巴洛克双层雪瓷雕花石墩底座 + 柔和冷灰蓝接触阴影
    const spanW = width + frameWidth * 2 + 0.56;
    const basePlinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.28, depth + 0.54)),
      stoneTrimMat
    );
    basePlinth.position.set(0, 0.14, 0);
    basePlinth.receiveShadow = true;

    const baseCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.14, 0.10, depth + 0.66)),
      porcelainMat
    );
    baseCap.position.set(0, 0.33, 0);
    baseCap.receiveShadow = true;

    const wingShadow = H.createContactShadowDecal(tracker, {
      w: spanW + 0.95,
      d: depth + 1.35,
      opacity: 0.36,
      y: 0.012,
      color: 0x243859,
      shape: 'oval',
    });
    wing.add(basePlinth, baseCap, wingShadow);

    // 4. 精确匹配哥特二次贝塞尔尖拱的对称双段锻铁内衬肋（内缩 0.03m，彻底取代穿洞半圆铁管！）
    const ironInset = 0.03;
    const ironHalfW = Math.max(0.35, innerHalfW - ironInset);
    const ironApexY = Math.max(springY + 0.30, innerApexY - ironInset);
    const ironRise = ironApexY - springY;
    [-1, 1].forEach((sideSign) => {
      const ribPts = [];
      const p0x = sideSign * ironHalfW;
      const p0y = springY;
      const p1x = sideSign * ironHalfW;
      const p1y = springY + ironRise * 0.62;
      const p2x = 0;
      const p2y = ironApexY;
      const segSamples = 18;
      for (let s = 0; s <= segSamples; s++) {
        const u = s / segSamples;
        const omt = 1 - u;
        const bx = omt * omt * p0x + 2 * omt * u * p1x + u * u * p2x;
        const by = omt * omt * p0y + 2 * omt * u * p1y + u * u * p2y;
        ribPts.push(new THREE.Vector3(bx, by, 0));
      }
      const ribCurve = new THREE.CatmullRomCurve3(ribPts, false, 'centripetal');
      wing.add(new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(ribCurve, 24, 0.024, 8, false)),
        ironMat
      ));
    });
    const apexIronBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 0)), goldMat);
    apexIronBoss.position.set(0, ironApexY, 0);
    wing.add(apexIronBoss);

    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.048, 0.062)), ironMat);
    railTop.position.set(0, 0.96, 0);
    const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.042, 0.056)), ironMat);
    railBot.position.set(0, 0.48, 0);
    wing.add(railTop, railBot);

    const scrollGeo = tracker.geo(new THREE.TorusGeometry(0.155, 0.016, 6, 16));
    const picketGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, 0.48, 6));
    for (let i = 0; i < 5; i++) {
      const fx = -width * 0.38 + (i / 4) * width * 0.76;
      const pk = new THREE.Mesh(picketGeo, ironMat);
      pk.position.set(fx, 0.72, 0);
      wing.add(pk);
      if (i < 4) {
        const sc = new THREE.Mesh(scrollGeo, ironMat);
        sc.position.set(fx + (width * 0.76) / 8, 0.72, 0);
        wing.add(sc);
      }
    }

    // 5. 圆角矩形 + 三维底座阶梯精确 SDF 贴面攀爬玫瑰藤（从地面 y=0.02 平滑攀援入土，0 穿石柱、0 浮空、0 反扎入大理石叶片！）
    const innerSign = x < 0 ? 1 : -1;
    const jambX = innerSign * halfSpan;
    const cornerR = 0.045;
    const neckHalfX = Math.max(trueHalfX, 0.52 * 0.5);
    const neckHalfZ = Math.max(trueHalfZ, 0.56 * 0.5);
    const capHalfX = Math.max(trueHalfX, 0.58 * 0.5);
    const capHalfZ = Math.max(trueHalfZ, 0.62 * 0.5);
    const plinthBotHalfX = Math.max(trueHalfX, 0.34);
    const plinthBotHalfZ = Math.max(trueHalfZ, 0.37);
    const plinthMidHalfX = Math.max(trueHalfX, 0.29);
    const plinthMidHalfZ = Math.max(trueHalfZ, 0.32);
    const plinthTopHalfX = Math.max(trueHalfX, 0.255);
    const basePlinthHalfZ = (depth + 0.54) * 0.5;
    const baseCapHalfZ = (depth + 0.66) * 0.5;

    // 底部 6 级石雕底座/柱础实心盒包络（含 pBot 0.34×0.37 裕度），用于精确 3D SDF 零穿石外推
    const lowerStoneBoxes = [
      { cx: 0, cy: 0.14, cz: 0, hx: spanW * 0.5, hy: 0.14, hz: basePlinthHalfZ },
      { cx: 0, cy: 0.33, cz: 0, hx: (spanW + 0.14) * 0.5, hy: 0.05, hz: baseCapHalfZ },
      { cx: jambX, cy: 0.44, cz: 0, hx: plinthBotHalfX, hy: 0.095, hz: plinthBotHalfZ },
      { cx: jambX, cy: 0.59, cz: 0, hx: plinthMidHalfX, hy: 0.075, hz: plinthMidHalfZ },
      { cx: jambX, cy: 0.70, cz: 0, hx: 0.25, hy: 0.050, hz: 0.28 },
      { cx: jambX, cy: 0.755, cz: 0, hx: 0.26, hy: 0.018, hz: 0.29 },
    ];

    const evalBoxSDF3D = (px, py, pz, b) => {
      const dx = px - b.cx;
      const dy = py - b.cy;
      const dz = pz - b.cz;
      const qx = Math.abs(dx) - b.hx;
      const qy = Math.abs(dy) - b.hy;
      const qz = Math.abs(dz) - b.hz;
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const oz = Math.max(qz, 0);
      const outLen = Math.hypot(ox, oy, oz);
      const sdf = outLen + Math.min(Math.max(qx, qy, qz), 0);
      let nx = 0, ny = 0, nz = 0;
      if (outLen > 1e-6) {
        nx = (dx >= 0 ? 1 : -1) * (ox / outLen);
        ny = (dy >= 0 ? 1 : -1) * (oy / outLen);
        nz = (dz >= 0 ? 1 : -1) * (oz / outLen);
      } else if (qx >= qy && qx >= qz) {
        nx = dx >= 0 ? 1 : -1;
      } else if (qy >= qz) {
        ny = dy >= 0 ? 1 : -1;
      } else {
        nz = dz >= 0 ? 1 : -1;
      }
      return { sdf, nx, ny, nz };
    };

    // 含下部柱础阶梯外扩段（pBot 0.34×0.37 / pMid / pTop / pGold）与上部柱头外扩段（cNeck / cGold / cAbacus）的精确半宽/半深包络函数
    const pillarHalfExtentsAtY = (yVal) => {
      if (yVal <= 0.535) {
        return { hx: plinthBotHalfX, hz: plinthBotHalfZ };
      }
      if (yVal < 0.565) {
        const u = (yVal - 0.535) / 0.030;
        const s = u * u * (3 - 2 * u);
        return {
          hx: plinthBotHalfX + (plinthMidHalfX - plinthBotHalfX) * s,
          hz: plinthBotHalfZ + (plinthMidHalfZ - plinthBotHalfZ) * s,
        };
      }
      if (yVal <= 0.665) {
        return { hx: plinthMidHalfX, hz: plinthMidHalfZ };
      }
      if (yVal < 0.695) {
        const u = (yVal - 0.665) / 0.030;
        const s = u * u * (3 - 2 * u);
        return {
          hx: plinthMidHalfX + (plinthTopHalfX - plinthMidHalfX) * s,
          hz: plinthMidHalfZ + (trueHalfZ - plinthMidHalfZ) * s,
        };
      }
      if (yVal <= 0.772) {
        return { hx: plinthTopHalfX, hz: trueHalfZ };
      }
      if (yVal < 0.792) {
        const u = (yVal - 0.772) / 0.020;
        const s = u * u * (3 - 2 * u);
        return {
          hx: plinthTopHalfX + (trueHalfX - plinthTopHalfX) * s,
          hz: trueHalfZ,
        };
      }
      if (yVal >= springY - 0.06 && yVal <= springY + 0.085) {
        return { hx: capHalfX, hz: capHalfZ };
      }
      if (yVal >= springY - 0.115 && yVal < springY - 0.06) {
        const u = (yVal - (springY - 0.115)) / 0.055;
        const s = u * u * (3 - 2 * u);
        return {
          hx: neckHalfX + (capHalfX - neckHalfX) * s,
          hz: neckHalfZ + (capHalfZ - neckHalfZ) * s,
        };
      }
      if (yVal >= springY - 0.195 && yVal < springY - 0.115) {
        return { hx: neckHalfX, hz: neckHalfZ };
      }
      if (yVal >= springY - 0.245 && yVal < springY - 0.195) {
        const u = (yVal - (springY - 0.245)) / 0.050;
        const s = u * u * (3 - 2 * u);
        return {
          hx: trueHalfX + (neckHalfX - trueHalfX) * s,
          hz: trueHalfZ + (neckHalfZ - trueHalfZ) * s,
        };
      }
      if (yVal > springY + 0.085 && yVal <= springY + 0.15) {
        const u = 1 - (yVal - (springY + 0.085)) / 0.065;
        const s = u * u * (3 - 2 * u);
        return {
          hx: trueHalfX + (capHalfX - trueHalfX) * s,
          hz: trueHalfZ + (capHalfZ - trueHalfZ) * s,
        };
      }
      return { hx: trueHalfX, hz: trueHalfZ };
    };

    // 精确圆角矩形 SDF 与解析外法线计算
    const evalPillarSDF = (lx, lz, yVal) => {
      const { hx, hz } = pillarHalfExtentsAtY(yVal);
      const bx = Math.max(0.02, hx - cornerR);
      const bz = Math.max(0.02, hz - cornerR);
      const qx = Math.abs(lx) - bx;
      const qz = Math.abs(lz) - bz;
      const ox = Math.max(qx, 0);
      const oz = Math.max(qz, 0);
      const sdf = Math.hypot(ox, oz) + Math.min(Math.max(qx, qz), 0) - cornerR;
      let nx, nz;
      if (ox > 1e-6 || oz > 1e-6) {
        const len = Math.hypot(ox, oz) || 1;
        nx = (lx >= 0 ? 1 : -1) * (ox / len);
        nz = (lz >= 0 ? 1 : -1) * (oz / len);
      } else if (qx > qz) {
        nx = lx >= 0 ? 1 : -1;
        nz = 0;
      } else {
        nx = 0;
        nz = lz >= 0 ? 1 : -1;
      }
      return { sdf, nx, nz };
    };

    // 精确圆角矩形贴面采样：射线与包络矩形求交后沿核心盒外推 cornerR + offset，处处 SDF === offset
    const samplePillarSurface = (ang, yVal, offset) => {
      const { hx, hz } = pillarHalfExtentsAtY(yVal);
      const bx = Math.max(0.02, hx - cornerR);
      const bz = Math.max(0.02, hz - cornerR);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const tx = Math.abs(ca) > 1e-6 ? hx / Math.abs(ca) : 1e9;
      const tz = Math.abs(sa) > 1e-6 ? hz / Math.abs(sa) : 1e9;
      const tBox = Math.min(tx, tz);
      const px0 = ca * tBox;
      const pz0 = sa * tBox;
      const cx = Math.max(-bx, Math.min(bx, px0));
      const cz = Math.max(-bz, Math.min(bz, pz0));
      let dx = px0 - cx;
      let dz = pz0 - cz;
      const dLen = Math.hypot(dx, dz);
      if (dLen > 1e-6) {
        dx /= dLen;
        dz /= dLen;
      } else {
        dx = Math.abs(ca) >= Math.abs(sa) ? (ca >= 0 ? 1 : -1) : 0;
        dz = dx === 0 ? (sa >= 0 ? 1 : -1) : 0;
      }
      const rOut = cornerR + offset;
      return new THREE.Vector3(jambX + cx + dx * rOut, yVal, cz + dz * rOut);
    };

    // 精确匹配哥特二次贝塞尔尖拱中线的拱肩贴面采样（az 严格位于 trueHalfZ + tubeR * 0.92 + 0.006）
    const midArchHalfW = halfSpan;
    const midArchApexY = (outerApexY + innerApexY) * 0.5;
    const midArchRise = midArchApexY - springY;
    const sampleArchShoulder = (u, tubeR = 0.024, radialBias = 0.0) => {
      const s = Math.max(0, Math.min(1, u));
      const omt = 1 - s;
      const p0x = innerSign * (midArchHalfW + radialBias);
      const p0y = springY + 0.085;
      const p1x = innerSign * (midArchHalfW + radialBias);
      const p1y = p0y + (midArchRise + radialBias * 0.45) * 0.62;
      const p2x = 0;
      const p2y = midArchApexY + radialBias * 0.40;
      const ax = omt * omt * p0x + 2 * omt * s * p1x + s * s * p2x;
      const ay = omt * omt * p0y + 2 * omt * s * p1y + s * s * p2y;
      const { hz } = pillarHalfExtentsAtY(ay);
      const az = Math.max(trueHalfZ, hz) + tubeR * 0.92 + 0.006;
      return new THREE.Vector3(ax, ay, az);
    };

    // 后置圆角矩形 + 三维石雕底座阶梯 SDF 外推保护：对样条重采样后逐点校验，数学 100% 保证零穿石！
    const buildSdfProtectedVine = (rawPts, tubeR, resampleCount = 96) => {
      const baseCurve = new THREE.CatmullRomCurve3(rawPts, false, 'centripetal');
      const minPillarClear = tubeR * 0.98 + 0.006;
      const minArchZ = trueHalfZ + tubeR * 0.92 + 0.006;
      const safePts = [];
      for (let i = 0; i <= resampleCount; i++) {
        const pt = baseCurve.getPoint(i / resampleCount);
        if (pt.y <= springY + 0.14) {
          for (let pass = 0; pass < 2; pass++) {
            if (pt.y >= 0.39) {
              const lx = pt.x - jambX;
              const lz = pt.z;
              const { sdf, nx, nz } = evalPillarSDF(lx, lz, pt.y);
              if (sdf < minPillarClear) {
                const push = minPillarClear - sdf;
                pt.x += nx * push;
                pt.z += nz * push;
              }
            }
            if (pt.y <= 0.84) {
              for (let bi = 0; bi < lowerStoneBoxes.length; bi++) {
                const res = evalBoxSDF3D(pt.x, pt.y, pt.z, lowerStoneBoxes[bi]);
                if (res.sdf < minPillarClear) {
                  const push = minPillarClear - res.sdf;
                  pt.x += res.nx * push;
                  pt.y = Math.max(0.02, pt.y + res.ny * push);
                  pt.z += res.nz * push;
                }
              }
            }
          }
        } else {
          const { hz } = pillarHalfExtentsAtY(pt.y);
          const reqZ = Math.max(minArchZ, hz + tubeR * 0.92 + 0.006);
          if (pt.z < reqZ) pt.z = reqZ;
        }
        safePts.push(pt);
      }
      return new THREE.CatmullRomCurve3(safePts, false, 'centripetal');
    };

    // (a) 主粗木藤（自地面 y=0.02 绕柱础正面与阶梯外缘平滑攀援至 y=0.79，再沿圆角矩形 SDF 紧贴螺旋上拱肩）
    const mainTubeR = 0.024;
    const mainPillarClear = mainTubeR * 0.98 + 0.006;
    const mainVinePts = [];
    const mainBaseLx = -innerSign * 0.15;
    mainVinePts.push(
      new THREE.Vector3(jambX + mainBaseLx * 1.00, 0.020, basePlinthHalfZ + mainPillarClear + 0.024),
      new THREE.Vector3(jambX + mainBaseLx * 0.90, 0.105, basePlinthHalfZ + mainPillarClear + 0.008),
      new THREE.Vector3(jambX + mainBaseLx * 0.80, 0.200, basePlinthHalfZ + mainPillarClear + 0.006),
      new THREE.Vector3(jambX + mainBaseLx * 0.72, 0.272, baseCapHalfZ + mainPillarClear + 0.006),
      new THREE.Vector3(jambX + mainBaseLx * 0.64, 0.335, baseCapHalfZ + mainPillarClear + 0.008),
      new THREE.Vector3(jambX + mainBaseLx * 0.58, 0.408, baseCapHalfZ + mainPillarClear - 0.002),
      new THREE.Vector3(jambX + mainBaseLx * 0.52, 0.418, (baseCapHalfZ + plinthBotHalfZ) * 0.5 + mainPillarClear),
      new THREE.Vector3(jambX + mainBaseLx * 0.45, 0.424, plinthBotHalfZ + mainPillarClear + 0.012),
      new THREE.Vector3(jambX + mainBaseLx * 0.36, 0.485, plinthBotHalfZ + mainPillarClear + 0.004),
      new THREE.Vector3(jambX + mainBaseLx * 0.28, 0.548, plinthBotHalfZ + mainPillarClear),
      new THREE.Vector3(jambX + mainBaseLx * 0.22, 0.578, plinthMidHalfZ + mainPillarClear + 0.005),
      new THREE.Vector3(jambX + mainBaseLx * 0.15, 0.650, plinthMidHalfZ + mainPillarClear + 0.003),
      new THREE.Vector3(jambX + mainBaseLx * 0.10, 0.684, plinthMidHalfZ + mainPillarClear),
      new THREE.Vector3(jambX + mainBaseLx * 0.05, 0.725, trueHalfZ + mainPillarClear + 0.004),
      new THREE.Vector3(jambX + mainBaseLx * 0.02, 0.762, trueHalfZ + mainPillarClear + 0.002)
    );
    const mainPillarN = 56;
    const mainStartAng = Math.PI * 0.50;
    const mainEndAng = Math.PI * 0.50 - innerSign * Math.PI * 4.00; // 左右拱镜像对称，严格收于 +Z 正面中心过渡上拱肩
    const mainStartY = 0.79;
    const mainTopY = springY + 0.085;
    for (let k = 0; k <= mainPillarN; k++) {
      const u = k / mainPillarN;
      const ang = mainStartAng + u * (mainEndAng - mainStartAng);
      mainVinePts.push(samplePillarSurface(ang, mainStartY + u * (mainTopY - mainStartY), mainPillarClear));
    }
    const mainArchN = 18;
    for (let k = 1; k <= mainArchN; k++) {
      const u = k / mainArchN;
      mainVinePts.push(sampleArchShoulder(u, mainTubeR, Math.sin(u * Math.PI * 2.0) * 0.035));
    }
    const mainVineCurve = buildSdfProtectedVine(mainVinePts, mainTubeR, 128);
    wing.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainVineCurve, 132, mainTubeR, 7, false)),
      vineStemMat
    ));

    // (b) 交织副木藤（自地面 y=0.02 沿柱础正面外缘平滑绕上阶梯柱础，再反相贴面螺旋至 +Z 拱肩）
    const subTubeR = 0.015;
    const subPillarClear = subTubeR * 0.98 + 0.006;
    const subVinePts = [];
    subVinePts.push(
      new THREE.Vector3(jambX + innerSign * 0.24, 0.020, basePlinthHalfZ + subPillarClear + 0.022),
      new THREE.Vector3(jambX + innerSign * 0.27, 0.110, basePlinthHalfZ + subPillarClear + 0.006),
      new THREE.Vector3(jambX + innerSign * 0.30, 0.205, basePlinthHalfZ + subPillarClear + 0.006),
      new THREE.Vector3(jambX + innerSign * 0.32, 0.274, baseCapHalfZ + subPillarClear + 0.005),
      new THREE.Vector3(jambX + innerSign * 0.34, 0.335, baseCapHalfZ + subPillarClear + 0.006),
      new THREE.Vector3(jambX + innerSign * 0.36, 0.402, baseCapHalfZ + subPillarClear - 0.002),
      new THREE.Vector3(jambX + innerSign * 0.365, 0.410, (baseCapHalfZ + plinthBotHalfZ) * 0.5 + subPillarClear),
      new THREE.Vector3(jambX + innerSign * 0.365, 0.418, plinthBotHalfZ + subPillarClear + 0.010)
    );
    const subPlinthCornerSteps = [
      [0.46, 0.25],
      [0.52, 0.28],
      [0.57, 0.31],
      [0.63, 0.33],
      [0.68, 0.35],
      [0.73, 0.36],
      [0.76, 0.37],
    ];
    for (let k = 0; k < subPlinthCornerSteps.length; k++) {
      const [sy, angOffPi] = subPlinthCornerSteps[k];
      subVinePts.push(samplePillarSurface(Math.PI * (0.50 - innerSign * angOffPi), sy, subPillarClear));
    }
    const subPillarN = 52;
    const subStartAng = Math.PI * (0.50 - innerSign * 0.38);
    const subEndAng = Math.PI * 0.50 - innerSign * (Math.PI * 4.00 + 0.08);
    const subStartY = 0.79;
    for (let k = 0; k <= subPillarN; k++) {
      const u = k / subPillarN;
      const ang = subStartAng + u * (subEndAng - subStartAng);
      subVinePts.push(samplePillarSurface(ang, subStartY + u * (mainTopY - subStartY), subPillarClear));
    }
    const subArchN = 14;
    for (let k = 1; k <= subArchN; k++) {
      const u = (k / subArchN) * 0.74;
      subVinePts.push(sampleArchShoulder(u, subTubeR, -0.055 + Math.sin(u * Math.PI) * 0.03));
    }
    const subVineCurve = buildSdfProtectedVine(subVinePts, subTubeR, 120);
    wing.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subVineCurve, 120, subTubeR, 6, false)),
      vineStemMat
    ));

    // (c) 2 条贴合拱肩与柱身正面的优雅细支藤（同样过 SDF 外推保护，0 穿石 0 浮空）
    const brATubeR = 0.012;
    const branchStartA = sampleArchShoulder(0.06, brATubeR, 0.02);
    const branchCurveA = buildSdfProtectedVine([
      branchStartA,
      sampleArchShoulder(0.28, brATubeR, 0.08),
      sampleArchShoulder(0.58, brATubeR, 0.10),
      sampleArchShoulder(0.86, brATubeR, 0.04),
    ], brATubeR, 28);
    const brBTubeR = 0.011;
    const brBClear = brBTubeR * 0.98 + 0.006;
    const brBPts = [];
    for (let k = 0; k <= 16; k++) {
      const u = k / 16;
      const ang = (innerSign > 0 ? Math.PI * 0.62 : Math.PI * 0.38) - innerSign * u * 0.56;
      brBPts.push(samplePillarSurface(ang, 1.92 + u * 0.92, brBClear));
    }
    const branchCurveB = buildSdfProtectedVine(brBPts, brBTubeR, 24);
    wing.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(branchCurveA, 28, brATubeR, 6, false)), vineStemMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(branchCurveB, 22, brBTubeR, 5, false)), vineStemMat)
    );

    const leafPalette = [0x265f34, 0x337842, 0x428f4e, 0x204f2b, 0x529e58];
    // 清雅雪瓷白 / 柔樱粉 / 珊瑚粉 / 浅绯玫瑰主调，契合雪瓷玫瑰花园审美
    const rosePalette = [0xfff6f2, 0xf7b2c4, 0xfff0ec, 0xe86c8b, 0xfad2dd, 0xd83b62];
    const leafList = [];
    const bloomList = [];

    const upAxis = new THREE.Vector3(0, 1, 0);
    const tmpNormal = new THREE.Vector3();
    const tmpTangent = new THREE.Vector3();
    const tmpSide = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpRollQ = new THREE.Quaternion();
    const tmpTiltQ = new THREE.Quaternion();
    const tmpMat = new THREE.Matrix4();
    const tmpEuler = new THREE.Euler();

    // 严格使用圆角矩形/阶梯石墩三维解析外法线 n（拱肩取 (0, 0, 1)），杜绝叶片反扎入大理石或石阶！
    function computeArchOutNormal(pt, outVec) {
      if (pt.y > springY + 0.14) {
        return outVec.set(0, 0, 1);
      }
      if (pt.y <= 0.80) {
        let sx = 0, sy = 0, sz = 0, wSum = 0;
        for (let bi = 0; bi < lowerStoneBoxes.length; bi++) {
          const res = evalBoxSDF3D(pt.x, pt.y, pt.z, lowerStoneBoxes[bi]);
          if (res.sdf < 0.14) {
            const w = 1 / Math.max(0.015, Math.max(0, res.sdf));
            sx += res.nx * w;
            sy += Math.max(0, res.ny) * w;
            sz += res.nz * w;
            wSum += w;
          }
        }
        if (wSum > 1e-4) {
          return outVec.set(sx, sy, sz).normalize();
        }
      }
      const { nx, nz } = evalPillarSDF(pt.x - jambX, pt.z, pt.y);
      return outVec.set(nx, 0, nz).normalize();
    }

    function populateAlongVine(curve, leafN, bloomN, stemR, tMin = 0.04, tMax = 0.96) {
      for (let k = 0; k < leafN; k++) {
        const t = tMin + (k / Math.max(1, leafN - 1)) * (tMax - tMin);
        const pt = curve.getPoint(t);
        curve.getTangent(t, tmpTangent);
        computeArchOutNormal(pt, tmpNormal);
        // 叶柄根部严格锚定在 pt + n * (stemR * 0.88)，零穿石、零离体浮空！
        const sideSign = k % 2 === 0 ? 1 : -1;
        tmpSide.crossVectors(tmpNormal, tmpTangent);
        if (tmpSide.lengthSq() < 1e-6) tmpSide.set(0, 1, 0);
        else tmpSide.normalize();
        const anchorOff = stemR * 0.88;
        const ax = pt.x + tmpNormal.x * anchorOff;
        const ay = pt.y + tmpNormal.y * anchorOff;
        const az = pt.z + tmpNormal.z * anchorOff;

        // 复叶 +Y 生长轴强制满足 dot(growDir, n) >= 0.65，严禁任何叶片反扎入大理石！
        const growDir = tmpSide.clone().multiplyScalar(sideSign * 0.36)
          .addScaledVector(tmpNormal, 0.88)
          .addScaledVector(tmpTangent, (wingRng() - 0.5) * 0.24)
          .normalize();
        if (pt.y < 0.25 && growDir.y < -0.10) {
          growDir.y = -0.10;
          growDir.normalize();
        }
        const dotN = growDir.dot(tmpNormal);
        if (dotN < 0.65) {
          growDir.addScaledVector(tmpNormal, 0.72 - dotN).normalize();
        }
        tmpQuat.setFromUnitVectors(upAxis, growDir);
        tmpRollQ.setFromAxisAngle(growDir, (wingRng() - 0.5) * 0.60);
        tmpQuat.premultiply(tmpRollQ);
        tmpEuler.setFromQuaternion(tmpQuat, 'XYZ');

        leafList.push({
          x: ax,
          y: ay,
          z: az,
          rx: tmpEuler.x,
          ry: tmpEuler.y,
          rz: tmpEuler.z,
          sc: 0.78 + wingRng() * 0.34,
          col: leafPalette[Math.floor(wingRng() * leafPalette.length)],
        });
      }

      for (let k = 0; k < bloomN; k++) {
        const t = tMin + 0.04 + (k / Math.max(1, bloomN - 1)) * Math.max(0.08, (tMax - tMin) - 0.08);
        const pt = curve.getPoint(t);
        computeArchOutNormal(pt, tmpNormal);
        // 花萼底座严格按解析外法线稳坐于 pt + n * (stemR * 0.88)，零浮空！
        const pushOut = stemR * 0.88;
        const faceDir = tmpNormal.clone();
        faceDir.y += 0.14;
        faceDir.normalize();
        if (faceDir.dot(tmpNormal) < 0.65) {
          faceDir.copy(tmpNormal);
        }
        tmpQuat.setFromUnitVectors(upAxis, faceDir);
        tmpTiltQ.setFromAxisAngle(faceDir, wingRng() * Math.PI * 2);
        tmpQuat.premultiply(tmpTiltQ);
        tmpEuler.setFromQuaternion(tmpQuat, 'XYZ');

        bloomList.push({
          x: pt.x + tmpNormal.x * pushOut,
          y: pt.y + tmpNormal.y * pushOut,
          z: pt.z + tmpNormal.z * pushOut,
          rx: tmpEuler.x,
          ry: tmpEuler.y,
          rz: tmpEuler.z,
          sc: 0.76 + wingRng() * 0.36,
          col: rosePalette[(k + seed) % rosePalette.length],
        });
      }
    }

    populateAlongVine(mainVineCurve, 52, 15, mainTubeR, 0.03, 0.96);
    populateAlongVine(subVineCurve, 36, 9, subTubeR, 0.03, 0.95);
    populateAlongVine(branchCurveA, 16, 5, brATubeR, 0.08, 0.95);
    populateAlongVine(branchCurveB, 10, 2, brBTubeR, 0.10, 0.92);

    // unused temp var guard
    void tmpMat;

    buildInstanced(wing, roseLeafClusterGeo, roseLeafMat, leafList, (o, it, idx, inst) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx, it.ry, it.rz);
      o.scale.setScalar(it.sc);
      tmpColor.setHex(it.col);
      inst.setColorAt(idx, tmpColor);
    }, false);

    buildInstanced(wing, roseBloomGeo, roseBloomMat, bloomList, (o, it, idx, inst) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx, it.ry, it.rz);
      o.scale.setScalar(it.sc);
      tmpColor.setHex(it.col);
      inst.setColorAt(idx, tmpColor);
    }, false);

    // 6. 内侧柱身精致欧式深青铁艺+淡金挂灯（挂臂稳焊于柱面）
    if (hasLantern) {
      const lx = jambX - innerSign * 0.44;
      const lz = depth * 0.34;
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(jambX - innerSign * 0.175, 3.06, lz),
        new THREE.Vector3(jambX - innerSign * 0.32, 3.16, lz),
        new THREE.Vector3(lx, 3.08, lz),
      ]);
      const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 10, 0.018, 6, false)), ironMat);
      const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.145, 0.15, 6)), ironMat);
      hood.position.set(lx, 3.00, lz);
      const crystal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.08, 0.22, 6)), sconceGlowMat);
      crystal.position.set(lx, 2.82, lz);
      const goldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.013, 6, 14)), goldMat);
      goldTrim.rotation.x = Math.PI * 0.5;
      goldTrim.position.set(lx, 2.92, lz);
      const baseCup = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.085, 0.08, 6)), ironMat);
      baseCup.rotation.x = Math.PI;
      baseCup.position.set(lx, 2.68, lz);
      const sconceHaloMat = tracker.mat(new THREE.SpriteMaterial({
        map: nearGlowTex || null,
        color: 0xffd584,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sconceHalo = new THREE.Sprite(sconceHaloMat);
      sconceHalo.position.set(lx, 2.82, lz);
      sconceHalo.scale.set(1.08, 1.08, 1);
      sconceHaloMats.push(sconceHaloMat);
      wing.add(arm, hood, crystal, goldTrim, baseCup, sconceHalo);
    }

    fgGroup.add(wing);
    gothicArchAnimators.push(arch);
    return wing;
  }

  // 主画面左右对称前景巴洛克玫瑰拱架（守在 16:9 画面外缘框景，中央视线 100% 通透）
  addBaroqueRoseArchWing(-7.15, fgEdgeZ + 1.55, 0.46, { width: 2.32, height: 6.05, seed: 101 });
  addBaroqueRoseArchWing(7.15, fgEdgeZ + 1.55, -0.46, { width: 2.32, height: 6.05, seed: 201 });

  // 东西远端漫游对称收边拱架
  addBaroqueRoseArchWing(-21.8, fgEdgeZ + 1.40, 0.42, { width: 2.25, height: 5.85, hasLantern: false, seed: 301 });
  addBaroqueRoseArchWing(21.8, fgEdgeZ + 1.40, -0.42, { width: 2.25, height: 5.85, hasLantern: false, seed: 401 });

  // 2. 分段精雕雪瓷石础/深青锻铁鎏金前景矮栏（R9 升级：阶梯石墩、凹框线脚、车床鎏金顶饰、0.98m 标准护栏比例与玫瑰拱净空！）
  const lowRailBays = [
    [-10.25, -8.55],
    [8.55, 10.25],
  ];
  const curbTransforms = [];
  const curbStepTransforms = [];
  const barTransforms = [];
  const picketTransforms = [];
  const finialTransforms = [];
  const scrollTransforms = [];
  const rosetteTransforms = [];
  const postTransforms = [];

  const fgRailZ = 5.15;
  for (let b = 0; b < lowRailBays.length; b++) {
    const [x0, x1] = lowRailBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    curbStepTransforms.push({ x: mid, y: 0.055, z: fgRailZ, sx: len + 0.24, sy: 0.11, sz: 0.38 });
    curbTransforms.push({ x: mid, y: 0.19, z: fgRailZ, sx: len + 0.12, sy: 0.18, sz: 0.30 });
    barTransforms.push({ x: mid, y: 0.94, z: fgRailZ, sx: len, sy: 0.048, sz: 0.06 });
    barTransforms.push({ x: mid, y: 0.78, z: fgRailZ, sx: len, sy: 0.036, sz: 0.048 });
    barTransforms.push({ x: mid, y: 0.38, z: fgRailZ, sx: len, sy: 0.040, sz: 0.052 });
    postTransforms.push({ x: x0, y: 0, z: fgRailZ });
    postTransforms.push({ x: x1, y: 0, z: fgRailZ });

    const pickets = Math.max(5, Math.round(len / 0.34));
    const step = (len - 0.22) / Math.max(1, pickets - 1);
    for (let i = 0; i < pickets; i++) {
      const px = x0 + 0.11 + i * step;
      picketTransforms.push({ x: px, y: 0.66, z: fgRailZ });
      finialTransforms.push({ x: px, y: 1.02, z: fgRailZ });
      if (i < pickets - 1) {
        scrollTransforms.push({ x: px + step * 0.5, y: 0.58, z: fgRailZ });
        rosetteTransforms.push({ x: px + step * 0.5, y: 0.58, z: fgRailZ });
      }
    }
  }

  buildInstanced(fgGroup, new THREE.BoxGeometry(1, 1, 1), stoneTrimMat, curbStepTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(1, 1, 1), porcelainMat, curbTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(1, 1, 1), ironMat, barTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(fgGroup, new THREE.CylinderGeometry(0.015, 0.017, 0.56, 6), ironMat, picketTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  const nearSpearGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.036, 0.036),
    new THREE.Vector2(0.018, 0.082),
    new THREE.Vector2(0.002, 0.125),
  ], 10);
  buildInstanced(fgGroup, nearSpearGeo, goldMat, finialTransforms, (o, it) => {
    o.position.set(it.x, it.y - 0.055, it.z);
  });
  buildInstanced(fgGroup, new THREE.TorusGeometry(0.11, 0.015, 7, 16), ironMat, scrollTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(fgGroup, new THREE.OctahedronGeometry(0.028, 0), goldMat, rosetteTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  // 多级雕花雪瓷柱墩（阶梯底座 + 凹框柱身 + 鎏金领环 + 倒角柱帽 + 车床鎏金顶饰）
  const fgPostFinialGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.095, 0.035),
    new THREE.Vector2(0.062, 0.075),
    new THREE.Vector2(0.098, 0.14),
    new THREE.Vector2(0.078, 0.20),
    new THREE.Vector2(0.028, 0.27),
    new THREE.Vector2(0.002, 0.31),
  ], 16);
  buildInstanced(fgGroup, new THREE.BoxGeometry(0.42, 0.14, 0.42), stoneTrimMat, postTransforms, (o, it) => {
    o.position.set(it.x, 0.07, it.z);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(0.34, 0.80, 0.34), porcelainMat, postTransforms, (o, it) => {
    o.position.set(it.x, 0.54, it.z);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(0.20, 0.52, 0.36), stoneTrimMat, postTransforms, (o, it) => {
    o.position.set(it.x, 0.54, it.z);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(0.37, 0.028, 0.37), goldMat, postTransforms, (o, it) => {
    o.position.set(it.x, 0.94, it.z);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(0.42, 0.08, 0.42), porcelainMat, postTransforms, (o, it) => {
    o.position.set(it.x, 0.99, it.z);
  });
  buildInstanced(fgGroup, fgPostFinialGeo, goldMat, postTransforms, (o, it) => {
    o.position.set(it.x, 1.03, it.z);
  });

  // 3. R8 P0-2：左上/右上实心分叉枝干 + 严锚定 3D 弯叶与多层卷瓣白/粉玫瑰（彻底告别浮空交叉纸片！）
  function addVolumetricCornerBough({ rootX, rootY, rootZ, dirSign, seedBase, reach = 2.65 }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);
    const rng = makeNearRng(seedBase * 137 + 29);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.45, 0.18),
      new THREE.Vector3(dirSign * reach * 0.36, 0.18, 0.04),
      new THREE.Vector3(dirSign * reach * 0.72, -0.10, -0.10),
      new THREE.Vector3(dirSign * reach, -0.24, -0.18),
    ]);
    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.28, 0.14, 0.04),
      new THREE.Vector3(dirSign * reach * 0.58, -0.34, -0.22),
      new THREE.Vector3(dirSign * reach * 0.82, -0.52, -0.30),
    ]);
    const twigA = new THREE.CatmullRomCurve3([
      mainCurve.getPoint(0.54),
      new THREE.Vector3(dirSign * reach * 0.74, 0.16, -0.02),
      new THREE.Vector3(dirSign * reach * 0.94, 0.04, -0.08),
    ]);
    const twigB = new THREE.CatmullRomCurve3([
      subCurve.getPoint(0.42),
      new THREE.Vector3(dirSign * reach * 0.56, -0.56, -0.06),
      new THREE.Vector3(dirSign * reach * 0.72, -0.70, -0.10),
    ]);
    pivot.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainCurve, 18, 0.058, 7, false)), plumBarkMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subCurve, 14, 0.036, 6, false)), plumBarkMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(twigA, 10, 0.022, 6, false)), plumBarkMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(twigB, 10, 0.020, 6, false)), plumBarkMat)
    );

    const boughLeaves = [];
    const cornerBlooms = [];
    const greenColors = [0x2a6938, 0x3a8248, 0x529c56, 0x6cb468];
    const roseCols = [0xfff6f4, 0xf8bccb, 0xffecee, 0xe87a98, 0xfff9f6];
    const upV = new THREE.Vector3(0, 1, 0);
    const dirV = new THREE.Vector3();
    const qV = new THREE.Quaternion();
    const eV = new THREE.Euler();

    const branches = [
      { curve: mainCurve, r: 0.045, leaves: 24, blooms: 10 },
      { curve: subCurve, r: 0.030, leaves: 16, blooms: 7 },
      { curve: twigA, r: 0.018, leaves: 12, blooms: 6 },
      { curve: twigB, r: 0.016, leaves: 10, blooms: 5 },
    ];
    for (let bi = 0; bi < branches.length; bi++) {
      const br = branches[bi];
      for (let i = 0; i < br.leaves; i++) {
        const t = 0.14 + (i / Math.max(1, br.leaves - 1)) * 0.84;
        const pt = br.curve.getPoint(t);
        const ang = i * 2.39996 + rng() * 0.5;
        dirV.set(Math.cos(ang) * 0.65, Math.sin(ang) * 0.55 - 0.15, 0.52).normalize();
        qV.setFromUnitVectors(upV, dirV);
        eV.setFromQuaternion(qV, 'XYZ');
        boughLeaves.push({
          x: pt.x + dirV.x * br.r,
          y: pt.y + dirV.y * br.r,
          z: pt.z + dirV.z * br.r,
          rx: eV.x,
          ry: eV.y,
          rz: eV.z,
          sc: 1.05 + rng() * 0.45,
          col: greenColors[Math.floor(rng() * greenColors.length)],
        });
      }
      for (let i = 0; i < br.blooms; i++) {
        const t = 0.18 + (i / Math.max(1, br.blooms - 1)) * 0.80;
        const pt = br.curve.getPoint(t);
        const ang = i * 2.39996 + 0.9;
        dirV.set(Math.cos(ang) * 0.42, Math.sin(ang) * 0.45 - 0.12, 0.78).normalize();
        qV.setFromUnitVectors(upV, dirV);
        eV.setFromQuaternion(qV, 'XYZ');
        cornerBlooms.push({
          x: pt.x + dirV.x * (br.r + 0.014),
          y: pt.y + dirV.y * (br.r + 0.014),
          z: pt.z + dirV.z * (br.r + 0.014),
          rx: eV.x,
          ry: eV.y,
          rz: eV.z,
          sc: 1.05 + rng() * 0.52,
          col: roseCols[(i + bi) % roseCols.length],
        });
      }
    }

    buildInstanced(pivot, roseLeafClusterGeo, roseLeafMat, boughLeaves, (o, it, idx, inst) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx, it.ry, it.rz);
      o.scale.setScalar(it.sc);
      tmpColor.setHex(it.col);
      inst.setColorAt(idx, tmpColor);
    }, false);

    buildInstanced(pivot, roseBloomGeo, roseBloomMat, cornerBlooms, (o, it, idx, inst) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx, it.ry, it.rz);
      o.scale.setScalar(it.sc);
      tmpColor.setHex(it.col);
      inst.setColorAt(idx, tmpColor);
    }, false);

    fgGroup.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上角与右上角精致探枝（严格控制探入深度，远离右侧树冠不产生杂乱垂帘）
  addVolumetricCornerBough({ rootX: -9.10, rootY: 6.45, rootZ: 6.10, dirSign: 1, seedBase: 111, reach: 2.55 });
  addVolumetricCornerBough({ rootX: 9.10, rootY: 6.45, rootZ: 6.10, dirSign: -1, seedBase: 211, reach: 2.55 });
  addVolumetricCornerBough({ rootX: -23.4, rootY: 6.10, rootZ: 5.75, dirSign: 1, seedBase: 311, reach: 2.45 });
  addVolumetricCornerBough({ rootX: 23.4, rootY: 6.10, rootZ: 5.75, dirSign: -1, seedBase: 411, reach: 2.45 });

  // R8 P0-2：前景拱门外侧高密 3D 弯叶花灌木（深绿缩容暗核心 + 92 枚立体弯叶簇 + 20 朵卷瓣白/粉玫瑰，彻底告别塑料球与棱球内核！）
  const shrubDarkCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x245634,
    roughness: 0.94,
    metalness: 0.0,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(shrubDarkCoreMat, {
      grazingFade: false,
      doubleSideSphericalNormal: false,
      sssColor: 0x9fd87a,
      sssStrength: 0.22,
      cacheTag: 'near_shrub_core_sss',
    });
  }
  const shrubCorePartGeo = tracker.geo(new THREE.SphereGeometry(0.18, 12, 8));
  function buildNearLushRoseShrub(bx, bz, palette, seed) {
    const sg = new THREE.Group();
    sg.position.set(bx, 0, bz);
    const sRng = makeNearRng(seed);
    const foliageGrp = new THREE.Group();
    sg.add(foliageGrp);

    // 1. 仅占半径 ~48% 的多小团深林绿哑光内暗核（只遮透光，绝不凸出表层！）
    const coreOffsets = [
      [0, 0.22, 0, 1.35, 0.95, 1.20],
      [-0.20, 0.17, 0.10, 1.05, 0.80, 0.95],
      [0.20, 0.18, -0.08, 1.08, 0.82, 0.96],
      [0.02, 0.20, 0.16, 0.96, 0.78, 0.92],
    ];
    for (let c = 0; c < coreOffsets.length; c++) {
      const [ox, oy, oz, sx, sy, sz] = coreOffsets[c];
      const cm = new THREE.Mesh(shrubCorePartGeo, shrubDarkCoreMat);
      cm.position.set(ox, oy, oz);
      cm.scale.set(sx, sy, sz);
      foliageGrp.add(cm);
    }

    // 2. 高密三层立体弧弯月季复叶（内深绿 -> 中常青 -> 外暖嫩绿，完全包覆并打破球形轮廓）
    const leafSamples = [];
    const roseSamples = [];
    const innerCols = [0x1c4b2b, 0x245c34];
    const midCols = [0x30743f, 0x3c8648];
    const outerCols = [0x509d54, 0x66b060];
    const upV = new THREE.Vector3(0, 1, 0);
    const dirV = new THREE.Vector3();
    const qV = new THREE.Quaternion();
    const eV = new THREE.Euler();
    const golden = 2.399963229728653;

    const totalLeaves = 92;
    for (let i = 0; i < totalLeaves; i++) {
      const tier = i < 28 ? 0 : (i < 62 ? 1 : 2);
      const frac = (i + 0.5) / totalLeaves;
      const uy = 0.08 + (1.0 - frac) * 0.92;
      const sinP = Math.sqrt(Math.max(0, 1.0 - uy * uy));
      const th = i * golden + (sRng() - 0.5) * 0.5;
      const ux = sinP * Math.cos(th);
      const uz = sinP * Math.sin(th);
      const rScale = tier === 0 ? 0.30 : (tier === 1 ? 0.42 : 0.50);
      const rx = 0.98 * rScale * (0.86 + sRng() * 0.28);
      const ry = 0.66 * rScale * (0.88 + sRng() * 0.26);
      const rz = 0.86 * rScale * (0.86 + sRng() * 0.28);
      dirV.set(ux, uy + 0.38, uz).normalize();
      qV.setFromUnitVectors(upV, dirV);
      eV.setFromQuaternion(qV, 'XYZ');
      const pal = tier === 0 ? innerCols : (tier === 1 ? midCols : outerCols);
      leafSamples.push({
        x: ux * rx,
        y: 0.06 + uy * ry,
        z: uz * rz,
        rx: eV.x + (sRng() - 0.5) * 0.25,
        ry: eV.y + (sRng() - 0.5) * 0.45,
        rz: eV.z + (sRng() - 0.5) * 0.25,
        sc: (tier === 0 ? 1.18 : (tier === 1 ? 1.08 : 0.96)) * (0.88 + sRng() * 0.28),
        col: pal[i % pal.length],
      });
    }

    const totalRoses = 20;
    for (let i = 0; i < totalRoses; i++) {
      const frac = (i + 0.5) / totalRoses;
      const uy = 0.28 + (1.0 - frac) * 0.70;
      const sinP = Math.sqrt(Math.max(0, 1.0 - uy * uy));
      const th = i * golden + 0.7 + (sRng() - 0.5) * 0.4;
      const ux = sinP * Math.cos(th);
      const uz = sinP * Math.sin(th);
      dirV.set(ux, uy + 0.42, uz).normalize();
      qV.setFromUnitVectors(upV, dirV);
      eV.setFromQuaternion(qV, 'XYZ');
      roseSamples.push({
        x: ux * (0.34 + sRng() * 0.09),
        y: 0.10 + uy * (0.28 + sRng() * 0.08),
        z: uz * (0.30 + sRng() * 0.08),
        rx: eV.x,
        ry: eV.y,
        rz: eV.z,
        sc: 0.88 + sRng() * 0.42,
        col: palette[i % palette.length],
      });
    }

    buildInstanced(foliageGrp, roseLeafClusterGeo, roseLeafMat, leafSamples, (o, it, idx, inst) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx, it.ry, it.rz);
      o.scale.setScalar(it.sc);
      tmpColor.setHex(it.col);
      inst.setColorAt(idx, tmpColor);
    }, false);
    buildInstanced(foliageGrp, roseBloomGeo, roseBloomMat, roseSamples, (o, it, idx, inst) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx, it.ry, it.rz);
      o.scale.setScalar(it.sc);
      tmpColor.setHex(it.col);
      inst.setColorAt(idx, tmpColor);
    }, false);

    sg.add(H.createContactShadowDecal(tracker, { w: 1.24, d: 1.08, opacity: 0.34, y: 0.010, color: 0x20364a }));
    sg.update = (elapsed, env) => {
      const w = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28;
      foliageGrp.rotation.z = Math.sin(elapsed * 1.42 + seed) * (0.012 + w * 0.022);
      foliageGrp.rotation.x = Math.cos(elapsed * 1.15 + seed) * (0.008 + w * 0.014);
    };
    return sg;
  }

  [
    { x: -9.90, z: 6.10, palette: [0xfff6f2, 0xf7b2c4, 0xe86c8b] },
    { x: 9.90,  z: 6.10, palette: [0xfff5f0, 0xf5a3b8, 0xd83b62] },
    { x: -9.55, z: 4.18, palette: [0xfff6f2, 0xb8dcff, 0xf5a8be] },
    { x: 9.55,  z: 4.18, palette: [0xfff5f0, 0xf7b2c4, 0xdf587b] },
  ].forEach((fb, idx) => {
    const shrub = buildNearLushRoseShrub(fb.x, fb.z, fb.palette, 5117 + idx * 23);
    fgGroup.add(shrub);
    shrubAnimators.push(shrub);
  });

  /* ==========================================================================
   * 【二】中景建筑紧贴墙体古典拱框、檐线与垂旗（零重复粗白环、零撞穿主宅窗户！）
   * ========================================================================== */
  const midGroup = new THREE.Group();
  midGroup.name = 'garden_midground_architecture';
  group.add(midGroup);

  // 1. 仅为 4 座门廊洞口叠加单一紧贴墙体的斜角雪瓷拱框（同步在 garden.js 移除了旧粗白圆环！）
  const facadeArches = [
    // (a) 小礼拜堂下方侧廊门洞古典雪瓷拱套（深进深稳固衔接后移后的 chapelWall）
    {
      x: -6.8, y: 0.18, z: -4.36, ry: 0,
      opts: { width: 1.96, height: 3.10, frameWidth: 0.22, depth: 0.48, springRatio: 0.66, tracery: false, pillarBases: true, color: 0xf2f7fd, accentColor: 0xf0d998 },
    },
    // (b) 起居室挑高拱形落地窗门雪瓷拱框
    {
      x: -17.4, y: 0.18, z: -3.18, ry: 0,
      opts: { width: 2.38, height: 4.82, frameWidth: 0.24, depth: 0.28, springRatio: 0.68, tracery: false, pillarBases: true, color: 0xf2f7fd, accentColor: 0xf0d998 },
    },
    // (c) 餐厅玻璃配餐侧门雪瓷拱框
    {
      x: -13.6, y: 0.16, z: -3.38, ry: 0,
      opts: { width: 1.92, height: 3.46, frameWidth: 0.20, depth: 0.24, springRatio: 0.68, tracery: false, pillarBases: true, color: 0xf0f6fc, accentColor: 0xf0d998 },
    },
    // (d) 东侧练武场开阔石拱门精雕雪瓷大拱券
    {
      x: 15.6, y: 0.02, z: -3.66, ry: 0,
      opts: { width: 3.92, height: 5.88, frameWidth: 0.32, depth: 0.52, springRatio: 0.64, tracery: false, pillarBases: true, color: 0xf2f7fd, accentColor: 0xf0d998 },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    midGroup.add(archObj);
    if (typeof archObj.update === 'function') gothicArchAnimators.push(archObj);
  }

  // 2. 侧翼小礼拜堂、起居室、餐厅精雕腰线与檐口（corniceSpecs[0] 上抬至 y=3.44 彻底避开礼拜堂拱心石 Y<=3.32！）
  const corniceSpecs = [
    { x: -6.8, y: 3.44, z: -4.56, w: 4.68, h: 0.18, d: 0.52, mat: stoneTrimMat },
    { x: -6.8, y: 7.52, z: -4.42, w: 4.82, h: 0.26, d: 0.78, mat: porcelainMat },
    { x: -17.4, y: 6.12, z: -3.22, w: 4.14, h: 0.26, d: 0.42, mat: stoneTrimMat },
    { x: -13.6, y: 5.76, z: -3.42, w: 3.72, h: 0.22, d: 0.38, mat: stoneTrimMat },
  ];
  for (let i = 0; i < corniceSpecs.length; i++) {
    const cs = corniceSpecs[i];
    const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cs.w, cs.h, cs.d)), cs.mat);
    m.position.set(cs.x, cs.y, cs.z);
    m.receiveShadow = true;
    midGroup.add(m);
  }

  // 3. 皇家蓝与淡金维斯特利亚庭院垂旗（礼拜堂双旗升级接入新版 banner_vesteria_chapel + 铁艺挂臂入墙零浮空；练武场双旗对齐外移石墩零穿帽！）
  const bannerSpecs = [
    { x: -8.85, y: 6.45, z: -3.57, ry: 0, w: 0.78, h: 2.28, p: '#1658eb', a: '#f0d998', emblem: 'crystal', wallMount: true, wallZ: -3.66, textureKey: 'banner_vesteria_chapel' },
    { x: -4.75, y: 6.45, z: -3.57, ry: 0, w: 0.78, h: 2.28, p: '#1658eb', a: '#f0d998', emblem: 'crystal', wallMount: true, wallZ: -3.66, textureKey: 'banner_vesteria_chapel' },
    { x: 12.52, y: 4.24, z: -3.14, ry: 0, w: 0.70, h: 2.02, p: '#1e40af', a: '#f0d998', emblem: 'crest',   wallMount: true, wallZ: -3.22 },
    { x: 18.68, y: 4.24, z: -3.14, ry: 0, w: 0.70, h: 2.02, p: '#1e40af', a: '#f0d998', emblem: 'fleur',   wallMount: true, wallZ: -3.22 },
    { x: -13.6, y: 9.25, z: -10.82, ry: 0, w: 0.90, h: 2.85, p: '#1658eb', a: '#f0d998', emblem: 'crest' },
    { x: -7.4,  y: 9.25, z: -10.82, ry: 0, w: 0.90, h: 2.85, p: '#1658eb', a: '#f0d998', emblem: 'crystal' },
  ];
  const bannerBracketGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.042, 0.24));
  const bannerFlangeGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.12, 0.032));
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const useHeraldic = Boolean(bs.textureKey) && typeof H.createHeraldicBannerMesh === 'function';
    const banner = useHeraldic
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.textureKey,
          width: bs.w,
          height: bs.h,
          hemStyle: 'pointed',
          pleats: 3,
          foldDepth: 0.042,
          withRod: true,
          withFringe: true,
          withBrackets: false,
          goldColor: 0xf0d998,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bs.w,
          height: bs.h,
          primaryColor: bs.p,
          accentColor: bs.a,
          emblem: bs.emblem,
          swallowtail: true,
          fringe: true,
          withRod: true,
          anchor: 'top',
        });
    banner.position.set(bs.x, bs.y, bs.z);
    if (bs.ry) banner.rotation.y = bs.ry;
    midGroup.add(banner);
    if (bs.wallMount) {
      const mountY = bs.y + (useHeraldic ? 0.032 : 0.02);
      const wallZ = typeof bs.wallZ === 'number' ? bs.wallZ : (bs.z - 0.11);
      const span = Math.max(0.12, (bs.z - wallZ) + 0.06);
      [-bs.w * 0.42, bs.w * 0.42].forEach((ox) => {
        const brk = new THREE.Mesh(bannerBracketGeo, ironMat);
        brk.scale.z = span / 0.24;
        brk.position.set(bs.x + ox, mountY, bs.z - span * 0.5 + 0.01);
        const flg = new THREE.Mesh(bannerFlangeGeo, ironMat);
        flg.position.set(bs.x + ox, mountY, wallZ + 0.012);
        midGroup.add(brk, flg);
      });
    }
    bannerAnimators.push({ banner, phase: i * 1.1 });
  }

  // 4. 左右法式圆润花圃雪瓷鎏金边箍与基座柔影（R4 P0-1：同步 garden.js 喷泉斜后方开阔草坪 ±5.65, -7.85 与 1.15m 围石）
  [-5.65, 5.65].forEach((hx) => {
    const goldHalo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.03, 0.018, 8, 36)), goldMat);
    goldHalo.name = hx < 0 ? 'formalBedGoldHalo_L' : 'formalBedGoldHalo_R';
    goldHalo.rotation.x = Math.PI * 0.5;
    goldHalo.position.set(hx, 0.225, -7.85);
    const bedShadow = H.createContactShadowDecal(tracker, {
      width: 2.75,
      depth: 2.75,
      opacity: 0.26,
      y: 0.012,
      shape: 'oval',
      color: 0x243859,
    });
    bedShadow.position.set(hx, 0.012, -7.85);
    midGroup.add(goldHalo, bedShadow);
  });

  /* ==========================================================================
   * 【三】地坪修边、雨天专属露珠镜滩与全场冷灰蓝羽化接触阴影
   * ========================================================================== */

  // 1. 5 处有机轮廓露珠镜滩 + 毛细潮湿石边带（全量严贴主石径 y=0.0465 绝不跨台悬空；晴天 100% 隐藏 0 积水，雨天自然显现湿润边带与涟漪！）
  const puddleConfigs = [
    { x: 3.35,  z: 0.35, rx: 1.24, rz: 0.62, y: 0.0465, col: 0x99caf7, baseOp: 0.64, seed: 17 },
    { x: -1.35, z: 0.72, rx: 1.28, rz: 0.66, y: 0.0465, col: 0x9ecdf8, baseOp: 0.66, seed: 31 },
    { x: 5.55,  z: 1.15, rx: 1.18, rz: 0.60, y: 0.0465, col: 0xa2cef7, baseOp: 0.62, seed: 47 },
    { x: -5.25, z: 0.95, rx: 1.22, rz: 0.62, y: 0.0465, col: 0xa5cbf6, baseOp: 0.62, seed: 53 },
    { x: -9.65, z: 0.45, rx: 1.28, rz: 0.64, y: 0.0465, col: 0xb0c6f4, baseOp: 0.60, seed: 61 },
  ];

  const capillaryHaloTex = (() => {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 128;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const g = c.getContext('2d');
    if (!g) return null;
    const cx = sz * 0.5;
    const gr = g.createRadialGradient(cx, cx, sz * 0.14, cx, cx, cx);
    gr.addColorStop(0.0, 'rgba(18, 30, 48, 0.78)');
    gr.addColorStop(0.56, 'rgba(22, 36, 56, 0.48)');
    gr.addColorStop(0.82, 'rgba(28, 44, 68, 0.16)');
    gr.addColorStop(1.0, 'rgba(28, 44, 68, 0.0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, sz, sz);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();
  const capillaryGeo = tracker.geo(new THREE.CircleGeometry(1.0, 32));
  capillaryGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: 0.0,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: pc.y,
      lampColor: 0xffc86e,
    });
    puddle.position.set(pc.x, 0, pc.z);
    puddle.visible = false;
    midGroup.add(puddle);

    const capMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: capillaryHaloTex || null,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    const capRim = new THREE.Mesh(capillaryGeo, capMat);
    capRim.position.set(pc.x, pc.y - 0.0022, pc.z);
    capRim.scale.set(pc.rx * 1.38, 1.0, pc.rz * 1.38);
    capRim.visible = false;
    midGroup.add(capRim);

    puddleEntries.push({
      puddle,
      capRim,
      capMat,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 2. R3 P0-2：喷泉星芒圆台外缘齐平雪瓷扁平压边（top y = 0.056 <= 0.058）& 齐平淡金嵌铜环（y = 0.0575），彻底告别 17cm PVC 粗白管！
  const plazaTrimRing = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(4.46, 0.000),
      new THREE.Vector2(4.75, 0.000),
      new THREE.Vector2(4.74, 0.034),
      new THREE.Vector2(4.70, 0.056),
      new THREE.Vector2(4.46, 0.056),
      new THREE.Vector2(4.46, 0.050),
    ], 64)),
    porcelainMat
  );
  plazaTrimRing.name = 'plazaTrimRing';
  plazaTrimRing.position.set(0, 0, -4.2);
  plazaTrimRing.receiveShadow = true;
  const plazaGoldInlay = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(4.50, 4.58, 64)),
    goldMat
  );
  plazaGoldInlay.name = 'plazaGoldInlay';
  plazaGoldInlay.rotation.x = -Math.PI * 0.5;
  plazaGoldInlay.position.set(0, 0.0575, -4.2);
  plazaGoldInlay.receiveShadow = true;
  midGroup.add(plazaTrimRing, plazaGoldInlay);

  // 前景 3 处椭圆雪瓷阶梯倒角花坛缘石 + 香槟金嵌边细线（R9 升级：告别单根粗环管，阶梯基石+圆弧压顶+鎏金细饰+四向雕花角扣！）
  const kerbRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  [
    { cx: 1.95,  cz: 4.14, rx: 2.95, rz: 0.66, segs: 64 },
    { cx: 10.7,  cz: 4.15, rx: 1.55, rz: 0.62, segs: 48 },
    { cx: -12.6, cz: 4.12, rx: 2.38, rz: 0.66, segs: 56 },
  ].forEach((ed) => {
    const outerStep = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(1.06, 0.000),
        new THREE.Vector2(1.05, 0.055),
        new THREE.Vector2(1.02, 0.088),
        new THREE.Vector2(1.00, 0.135),
        new THREE.Vector2(0.96, 0.145),
        new THREE.Vector2(0.92, 0.125),
        new THREE.Vector2(0.91, 0.000),
      ], ed.segs)),
      porcelainMat
    );
    outerStep.scale.set(ed.rx, 1.0, ed.rz);
    outerStep.position.set(ed.cx, 0.002, ed.cz);
    outerStep.receiveShadow = true;

    const goldInlay = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.985, 0.013, 8, ed.segs)), goldMat);
    goldInlay.rotation.x = Math.PI * 0.5;
    goldInlay.scale.set(ed.rx, ed.rz, 1.0);
    goldInlay.position.set(ed.cx, 0.146, ed.cz);

    const innerLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.935, 0.022, 8, ed.segs)), stoneTrimMat);
    innerLip.rotation.x = Math.PI * 0.5;
    innerLip.scale.set(ed.rx, ed.rz, 1.0);
    innerLip.position.set(ed.cx, 0.132, ed.cz);

    // 四象限香槟金雕花压角扣饰
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => {
      const ros = new THREE.Mesh(kerbRosetteGeo, goldMat);
      ros.scale.set(1.15, 0.55, 1.15);
      ros.position.set(ed.cx + dx * ed.rx * 0.985, 0.155, ed.cz + dz * ed.rz * 0.985);
      midGroup.add(ros);
    });

    // 花坛缘石外侧极柔和草地接触 AO 环
    const bedAO = H.createContactShadowDecal(tracker, {
      width: ed.rx * 2.24,
      depth: ed.rz * 2.34,
      opacity: 0.24,
      y: 0.006,
      color: 0x1e382a,
      shape: 'oval',
    });
    bedAO.position.set(ed.cx, 0.006, ed.cz);
    midGroup.add(outerStep, goldInlay, innerLip, bedAO);
  });

  // 3. 全场冷灰蓝羽化椭圆接触阴影贴花（精准贴合各建筑/石板/草坪高度，彻底去悬浮！）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x243859,
    });
    sh.position.set(x, y, z);
    midGroup.add(sh);
  }

  // 喷泉八角大基座（星芒圆台顶 y=0.055 之上 -> 0.062）
  addShadow(0, 0.062, -4.2, 8.85, 8.85, 0.36, 'oval');
  // 月季圆顶凉亭双层石阶基座
  addShadow(8.6, 0.014, -4.4, 6.25, 6.25, 0.36, 'oval');
  // 紫藤架四铁柱与旧痕刻石基座（精确对齐 R9 坐标 x=-10.35, z=-6.05，彻底清除旧坐标孤立残影！）
  [[-11.80, -7.13], [-8.90, -7.13], [-11.80, -4.97], [-8.90, -4.97]].forEach(([px, pz]) => {
    addShadow(px, 0.014, pz, 0.74, 0.74, 0.34, 'oval');
  });
  addShadow(-10.35, 0.016, -6.20, 1.66, 1.18, 0.38, 'oval');
  // 2 张雪瓷欧式长椅外围柔和笔晕（与 garden.js 内置四足及椅底接地核心 AO 叠加无硬边）
  [
    { x: -4.98, z: -1.18, ry: -0.52 },
    { x: 4.98,  z: -1.18, ry: 0.52 },
  ].forEach((bc) => {
    const bsh = H.createContactShadowDecal(tracker, {
      width: 2.52,
      depth: 1.28,
      opacity: 0.24,
      y: 0.0462,
      shape: 'oval',
      color: 0x243859,
    });
    bsh.position.set(bc.x, 0.0462, bc.z);
    bsh.rotation.y = bc.ry;
    midGroup.add(bsh);
  });
  // 5 盏主路铁艺路灯基座（同步 R9 坐标：(-11.2, 3.78) 替代旧 (-13.2,-2.92)，彻底零残影！）
  [[-16.2, 3.78], [-11.2, 3.78], [-8.35, 2.58], [14.6, 3.78], [18.4, -2.42]].forEach(([lx, lz]) => {
    addShadow(lx, lz === 2.58 ? 0.046 : 0.016, lz, 1.32, 1.32, 0.38, 'oval');
  });
  // 4 盏欧式雪瓷庭院石灯双层接地 AO 已由 garden.js 内置精确锚定，此处零重复叠影
  // 左下半月雪瓷白石台面基缘柔影（R8 P0-2：同步后移收敛后的 frontBellBed r=1.56）
  addShadow(-3.65, 0.012, 4.08, 3.45, 1.65, 0.28, 'oval');
  // 6 座建筑门廊台阶与柱脚
  addShadow(-21.95, 0.048, 0.2, 2.5, 5.5, 0.36, 'oval');
  addShadow(-17.4, 0.046, -2.85, 3.5, 1.70, 0.34, 'oval');
  addShadow(-13.6, 0.046, -3.05, 3.0, 1.50, 0.34, 'oval');
  addShadow(-6.8, 0.046, -3.65, 4.9, 2.20, 0.38, 'oval');
  addShadow(12.52, 0.046, -3.7, 1.55, 1.75, 0.36, 'oval');
  addShadow(13.55, 0.046, -3.7, 1.45, 1.65, 0.32, 'oval');
  addShadow(17.65, 0.046, -3.7, 1.45, 1.65, 0.32, 'oval');
  addShadow(18.68, 0.046, -3.7, 1.55, 1.75, 0.36, 'oval');
  addShadow(22.65, 0.046, -2.15, 2.0, 2.0, 0.38, 'oval');
  addShadow(22.65, 0.046, 2.95, 2.0, 2.0, 0.38, 'oval');

  /* ==========================================================================
   * 【四】极克制柔和的晨曦微尘（告别满屏浮噪白点）
   * ========================================================================== */
  const dustConfigs = [
    {
      x: 0.0, y: 3.15, z: -1.85, rz: -0.20,
      opts: { count: 18, width: 8.6, height: 5.0, depth: 4.2, colors: [0xfff6d6, 0xe0f2fe, 0xffe4a0], size: 10, opacity: 0.24, speed: 0.22, seed: 901 },
    },
    {
      x: -6.8, y: 3.65, z: -2.55, rz: -0.22,
      opts: { count: 12, width: 3.2, height: 4.4, depth: 2.8, colors: [0xbae6fd, 0xffefbf], size: 9.5, opacity: 0.22, speed: 0.20, seed: 907 },
    },
    {
      x: 8.2, y: 2.95, z: -2.25, rz: -0.18,
      opts: { count: 12, width: 6.2, height: 4.2, depth: 3.6, colors: [0xfff2cc, 0xe0f2fe], size: 9.5, opacity: 0.22, speed: 0.22, seed: 919 },
    },
  ];
  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    midGroup.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】零每帧 GC 动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);

    // 1. 前景挂灯暖光与体积光晕随昼夜柔和呼吸（白天保持温润暖黄，不炸白）
    sconceGlowMat.emissiveIntensity = 0.42 + dusk * 0.58 + night * 0.96 + lightning * 0.50
      + Math.sin(elapsed * 2.4) * 0.06;
    const scHaloOp = Math.min(0.46, (0.14 + dusk * 0.16 + night * 0.24) * (0.94 + 0.06 * Math.sin(elapsed * 3.8)));
    for (let i = 0; i < sconceHaloMats.length; i++) {
      sconceHaloMats[i].opacity = scHaloOp;
    }

    // 2. 前景体积化霜梅探枝与立体灌木微风轻拂
    const boughAmp = 0.011 + wind * 0.022;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.08 + wind * 1.20) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.78 + bs.seed) * boughAmp * 0.38;
    }
    for (let i = 0; i < shrubAnimators.length; i++) {
      if (typeof shrubAnimators[i].update === 'function') {
        shrubAnimators[i].update(elapsed, safeEnv);
      }
    }

    // 3. 皇家蓝/淡金庭院挂幡随风摇曳
    const bannerStrength = 0.42 + wind * 1.40;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 5 处有机露珠镜滩 + 毛细潮湿石边带：晴天 100% 隐藏 0 积水，雨天自然显现湿润边带与涟漪
    const isRainy = rain > 0.03;
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = isRainy && px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = isRainy;
      if (pe.capRim) pe.capRim.visible = isRainy;
      if (!isRainy) continue;
      pe.puddle.update(elapsed, safeEnv);
      const rainFade = Math.min(1.0, (rain - 0.03) / 0.30);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.86, pe.baseOp * rainFade * (0.76 + rain * 0.36));
      }
      if (pe.capMat) {
        pe.capMat.opacity = Math.min(0.42, 0.24 * rainFade * (0.82 + rain * 0.28));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.42) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 克制晨光微尘与拱框
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
    for (let i = 0; i < gothicArchAnimators.length; i++) {
      gothicArchAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedLowPolyObjs.length; i++) {
      try {
        maskedLowPolyObjs[i].obj.visible = maskedLowPolyObjs[i].prevVisible;
      } catch (_) {}
    }
    maskedLowPolyObjs.length = 0;
    boughSwayers.length = 0;
    shrubAnimators.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    sconceHaloMats.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
