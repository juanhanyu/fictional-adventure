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
    { count: 4, r: 0.015, pw: 0.056, ph: 0.068, tilt: 0.36, yOff: 0.014, angOff: 0.0, cup: 0.018, shade: 0.78 },
    { count: 5, r: 0.034, pw: 0.078, ph: 0.090, tilt: 0.80, yOff: 0.004, angOff: 0.34, cup: 0.022, shade: 0.94 },
    { count: 6, r: 0.052, pw: 0.094, ph: 0.100, tilt: 1.20, yOff: -0.006, angOff: 0.66, cup: 0.024, shade: 1.05 },
  ];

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

/** 立体三叶月季复叶簇几何（圆润弧弯复叶 + 完整叶脉 UV + 叶柄至叶尖柔和顶点色渐变 + 球面法线！） */
function createNearRoseLeafClusterGeo(THREE, tracker, H) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.bezierCurveTo(0.052, 0.025, 0.064, 0.088, 0.048, 0.135);
  sh.bezierCurveTo(0.032, 0.168, 0.015, 0.186, 0, 0.195);
  sh.bezierCurveTo(-0.015, 0.186, -0.032, 0.168, -0.048, 0.135);
  sh.bezierCurveTo(-0.064, 0.088, -0.052, 0.025, 0, 0);

  const single = new THREE.ShapeGeometry(sh, 5);
  const sPos = single.attributes.position;
  const sUvs = new Float32Array(sPos.count * 2);
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const t = Math.max(0, Math.min(1, y / 0.195));
    sUvs[i * 2] = Math.max(0, Math.min(1, 0.5 + x / 0.128));
    sUvs[i * 2 + 1] = t;
    const z = -(x * x) * 3.6 + Math.sin(t * Math.PI) * 0.028 - t * t * 0.034;
    sPos.setZ(i, z);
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

  const leaflets = [
    { pos: [0, 0.02, 0.01], rot: [0.35, 0, 0], sc: 1.06, shade: 1.02 },
    { pos: [-0.025, 0.0, 0], rot: [0.58, 0.35, 0.85], sc: 0.84, shade: 0.90 },
    { pos: [0.025, 0.0, 0], rot: [0.58, -0.35, -0.85], sc: 0.84, shade: 0.90 },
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
      grazingFade: true,
      edgeMin: 0.14,
      edgeMax: 0.34,
      doubleSideSphericalNormal: true,
      sssColor: 0xdff7b8,
      sssStrength: 0.36,
      cacheTag: 'near_arch_leaf',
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

  const microSprigGeo = createCrossedMicroSprigGeo(THREE, tracker, 0.52, 0.46, H);
  const sakuraSprigTex = safeGetTex(() => worldTex && typeof worldTex.serratedLeafCluster === 'function' && worldTex.serratedLeafCluster('cherry'));
  const emeraldSprigTex = safeGetTex(() => worldTex && typeof worldTex.serratedLeafCluster === 'function' && worldTex.serratedLeafCluster('oak'));

  const sakuraSprigMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: sakuraSprigTex,
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0xfff0f5),
    emissiveIntensity: 0.08,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.01,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(sakuraSprigMat, {
      grazingFade: true,
      edgeMin: 0.14,
      edgeMax: 0.36,
      doubleSideSphericalNormal: true,
      sssColor: 0xffe6f2,
      sssStrength: 0.36,
      cacheTag: 'near_sakura_sprig',
    });
  }

  const emeraldSprigMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: emeraldSprigTex,
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0x284e2e),
    emissiveIntensity: 0.06,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.74,
    metalness: 0.01,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(emeraldSprigMat, {
      grazingFade: true,
      edgeMin: 0.14,
      edgeMax: 0.36,
      doubleSideSphericalNormal: true,
      sssColor: 0xdff7b8,
      sssStrength: 0.36,
      cacheTag: 'near_emerald_sprig',
    });
  }

  const maskedLowPolyObjs = [];
  const boughSwayers = [];
  const shrubAnimators = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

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
  const fluteStripGeo = tracker.geo(new THREE.BoxGeometry(0.034, 3.05, 0.024));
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

    // 1. 斜角精雕雪瓷石拱骨架（H.createExtrudedGothicArch）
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
      pillarBases: true,
      withShadow: false,
    });
    wing.add(arch);

    // 2. 双柱古典垂直雕刻凹槽（Fluting）+ 多层阶梯柱础收口 + 柱头线脚
    const halfSpan = width * 0.5 + frameWidth * 0.5;
    const springY = height * 0.60;
    const fluteHalfZ = depth * 0.5 + 0.042;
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

      // 柱身前后两面 4 条古典垂直雕刻凹槽（Fluting）
      for (let f = -1.5; f <= 1.5; f += 1) {
        const fx = px + f * 0.072;
        const flFront = new THREE.Mesh(fluteStripGeo, fluteShadowMat);
        flFront.position.set(fx, 2.26, fluteHalfZ);
        const flBack = new THREE.Mesh(fluteStripGeo, fluteShadowMat);
        flBack.position.set(fx, 2.26, -fluteHalfZ);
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

    // 4. 内侧深青锻铁拱衬肋与优雅矮花格栅栏
    const innerArchIron = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(width * 0.49, 0.028, 8, 28, Math.PI)),
      ironMat
    );
    innerArchIron.position.set(0, height * 0.58, 0);
    wing.add(innerArchIron);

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

    // 5. 自然贴合拱柱与拱肩的精细立体月季叶藤 + 多层卷瓣玫瑰小簇（彻底告别红鸭蛋/白鹅蛋/深蓝插片！）
    const innerSign = x < 0 ? 1 : -1;
    const jambX = innerSign * halfSpan;
    const vinePts = [];
    const totalPts = 14;
    for (let k = 0; k <= totalPts; k++) {
      const t = k / totalPts;
      if (t <= 0.72) {
        // R6 P2：紧贴石柱表面半绕攀爬，自柱础台面 y=0.50 起藤并保持柱顶无缝衔接，消除柱础金线旁叶尖微蹭
        const u = t / 0.72;
        const startAng = innerSign > 0 ? Math.PI * 0.35 : Math.PI * 0.65;
        const ang = u * Math.PI * 2.1 + startAng;
        const rx = frameWidth * 0.50 + 0.022;
        const rz = depth * 0.50 + 0.022;
        vinePts.push(new THREE.Vector3(
          jambX + Math.cos(ang) * rx,
          0.50 + u * (springY - 0.42),
          Math.sin(ang) * rz
        ));
      } else {
        // 越过柱头优雅延展至拱肩外缘
        const u = (t - 0.72) / 0.28;
        const ax = jambX - innerSign * u * (width * 0.36);
        const ay = springY + 0.08 + Math.sin(u * Math.PI * 0.55) * (height - springY) * 0.58;
        const az = depth * 0.44 + Math.sin(u * Math.PI) * 0.14;
        vinePts.push(new THREE.Vector3(ax, ay, az));
      }
    }
    const vineCurve = new THREE.CatmullRomCurve3(vinePts);
    const vineMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(vineCurve, 28, 0.019, 6, false)),
      vineStemMat
    );
    wing.add(vineMesh);

    const leafPalette = [0x265f34, 0x337842, 0x428f4e, 0x204f2b, 0x529e58];
    const rosePalette = [0xd9264e, 0xf27d95, 0xfff5f0, 0xe84a6f, 0xffece8];
    const leafList = [];
    const bloomList = [];

    // 沿整条玫瑰藤密布 56 枚立体三叶月季叶簇 + 16 朵层次错落的多瓣小玫瑰
    const leafSamples = 56;
    for (let k = 0; k < leafSamples; k++) {
      const t = 0.07 + (k / (leafSamples - 1)) * 0.91;
      const pt = vineCurve.getPoint(t);
      const outX = pt.x - jambX;
      const outZ = pt.z;
      const yaw = Math.atan2(outX, outZ) + (wingRng() - 0.5) * 1.1;
      const jitterXZ = t <= 0.72 ? 0.048 : 0.085;
      leafList.push({
        x: pt.x + (wingRng() - 0.5) * jitterXZ,
        y: pt.y + (wingRng() - 0.5) * 0.068,
        z: pt.z + (wingRng() - 0.5) * jitterXZ,
        rx: 0.35 + (wingRng() - 0.5) * 0.65,
        ry: yaw,
        rz: (wingRng() - 0.5) * 0.85,
        sc: (0.85 + wingRng() * 0.48) * (t > 0.72 ? 1.18 : 1.0),
        col: leafPalette[Math.floor(wingRng() * leafPalette.length)],
      });
    }
    // 拱肩补充 3D 体积化绿叶内核与自然舒展月季叶底（自然融于雪瓷石柱，零剪纸硬边与空洞！）
    const shoulderPt = vineCurve.getPoint(0.84);
    if (typeof H.createLayeredFoliageCluster === 'function') {
      const shoulderCore = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: 'ivy',
        width: 0.54,
        height: 0.42,
        depth: 0.36,
        layers: 6,
        seed: seed + 19,
        color: 0xecfce6,
        swayAmp: 0.014,
        withShadow: false,
      });
      shoulderCore.position.set(shoulderPt.x, shoulderPt.y, shoulderPt.z + 0.04);
      wing.add(shoulderCore);
      shrubAnimators.push(shoulderCore);
    }
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2 + wingRng() * 0.4;
      const r = 0.08 + wingRng() * 0.24;
      leafList.push({
        x: shoulderPt.x + Math.cos(a) * r,
        y: shoulderPt.y + (wingRng() - 0.4) * 0.28,
        z: shoulderPt.z + Math.sin(a) * r * 0.65 + 0.04,
        rx: 0.3 + wingRng() * 0.6,
        ry: a,
        rz: (wingRng() - 0.5) * 0.7,
        sc: 0.95 + wingRng() * 0.45,
        col: leafPalette[Math.floor(wingRng() * leafPalette.length)],
      });
    }

    const bloomCount = 16;
    for (let k = 0; k < bloomCount; k++) {
      const t = 0.12 + (k / (bloomCount - 1)) * 0.84;
      const pt = vineCurve.getPoint(t);
      const outDirX = pt.x - jambX;
      const outDirZ = pt.z;
      const len = Math.max(0.01, Math.hypot(outDirX, outDirZ));
      const pushOut = t <= 0.72 ? 0.036 : 0.058;
      bloomList.push({
        x: pt.x + (outDirX / len) * pushOut + (wingRng() - 0.5) * 0.042,
        y: pt.y + (wingRng() - 0.5) * 0.05,
        z: pt.z + (outDirZ / len) * pushOut + (t <= 0.72 ? 0.016 : 0.03),
        rx: 0.55 + (wingRng() - 0.5) * 0.45,
        ry: Math.atan2(outDirX, outDirZ) + (wingRng() - 0.5) * 0.6,
        rz: (wingRng() - 0.5) * 0.4,
        sc: 0.74 + wingRng() * 0.42,
        col: rosePalette[k % rosePalette.length],
      });
    }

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

    // 6. 内侧柱身精致欧式深青铁艺+淡金挂灯
    if (hasLantern) {
      const lx = jambX - innerSign * 0.42;
      const lz = depth * 0.34;
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(jambX - innerSign * 0.14, 3.06, lz),
        new THREE.Vector3(jambX - innerSign * 0.30, 3.16, lz),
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
      wing.add(arm, hood, crystal, goldTrim, baseCup);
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

  // 2. 分段雕花白石/深青铁艺前景低栏
  const lowRailBays = [
    [-10.25, -8.30],
    [8.30, 10.25],
  ];
  const curbTransforms = [];
  const barTransforms = [];
  const picketTransforms = [];
  const finialTransforms = [];
  const scrollTransforms = [];
  const postTransforms = [];

  const fgRailZ = 5.15;
  for (let b = 0; b < lowRailBays.length; b++) {
    const [x0, x1] = lowRailBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    curbTransforms.push({ x: mid, y: 0.14, z: fgRailZ, sx: len + 0.16, sy: 0.28, sz: 0.30 });
    barTransforms.push({ x: mid, y: 0.78, z: fgRailZ, sx: len, sy: 0.048, sz: 0.06 });
    barTransforms.push({ x: mid, y: 0.34, z: fgRailZ, sx: len, sy: 0.040, sz: 0.052 });
    postTransforms.push({ x: x0, y: 0.46, z: fgRailZ });
    postTransforms.push({ x: x1, y: 0.46, z: fgRailZ });

    const pickets = Math.max(5, Math.round(len / 0.36));
    const step = (len - 0.22) / Math.max(1, pickets - 1);
    for (let i = 0; i < pickets; i++) {
      const px = x0 + 0.11 + i * step;
      picketTransforms.push({ x: px, y: 0.56, z: fgRailZ });
      finialTransforms.push({ x: px, y: 0.86, z: fgRailZ });
      if (i < pickets - 1) {
        scrollTransforms.push({ x: px + step * 0.5, y: 0.56, z: fgRailZ });
      }
    }
  }

  buildInstanced(fgGroup, new THREE.BoxGeometry(1, 1, 1), porcelainMat, curbTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(1, 1, 1), ironMat, barTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(fgGroup, new THREE.CylinderGeometry(0.015, 0.017, 0.46, 6), ironMat, picketTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(fgGroup, new THREE.ConeGeometry(0.032, 0.11, 5), goldMat, finialTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(fgGroup, new THREE.TorusGeometry(0.11, 0.015, 6, 12), ironMat, scrollTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(0.32, 0.92, 0.32), stoneTrimMat, postTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 左上/右上自然探入镜的体积化霜梅/玫瑰小枝（彻底移除竖条门帘 vine 与大黑洞花片！）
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
    pivot.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.068, 7, false)), plumBarkMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.042, 6, false)), plumBarkMat)
    );

    // 细碎蓬松的多角度小枝叶团（单团 0.44~0.62m，0 侧视扁纸条、顶暖底柔明暗梯度！）
    const sakuraSprigs = [];
    const greenSprigs = [];
    const cornerBlooms = [];

    const sakuraColors = [0xfff7fa, 0xffe6f0, 0xffd7e8, 0xfff0e6, 0xffeef6];
    const greenColors = [0x90c878, 0x72b062, 0x589652, 0xa8d88e];
    const roseCols = [0xfff5f2, 0xf6a6b8, 0xdc3b5f];

    for (let i = 0; i < 34; i++) {
      const onSub = i % 3 === 0;
      const curve = onSub ? subCurve : mainCurve;
      const t = 0.22 + rng() * 0.78;
      const pt = curve.getPoint(t);
      const r = 0.12 + rng() * 0.44;
      const a = rng() * Math.PI * 2;
      const ox = Math.cos(a) * r;
      const oy = (rng() - 0.35) * 0.36;
      const oz = Math.sin(a) * r * 0.72;
      const item = {
        x: pt.x + ox,
        y: pt.y + oy,
        z: pt.z + oz,
        rx: (rng() - 0.5) * 0.85,
        ry: rng() * Math.PI * 2,
        rz: (rng() - 0.5) * 0.75,
        sc: 0.78 + rng() * 0.42,
      };
      if (i % 4 === 0) {
        item.col = greenColors[Math.floor(rng() * greenColors.length)];
        greenSprigs.push(item);
      } else {
        item.col = sakuraColors[Math.floor(rng() * sakuraColors.length)];
        sakuraSprigs.push(item);
      }
      if (i % 4 === 1) {
        cornerBlooms.push({
          x: item.x,
          y: item.y - 0.05,
          z: item.z + 0.05,
          rx: 0.65 + (rng() - 0.5) * 0.5,
          ry: rng() * Math.PI * 2,
          rz: (rng() - 0.5) * 0.5,
          sc: 0.75 + rng() * 0.38,
          col: roseCols[i % roseCols.length],
        });
      }
    }

    buildInstanced(pivot, microSprigGeo, sakuraSprigMat, sakuraSprigs, (o, it, idx, inst) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx, it.ry, it.rz);
      o.scale.setScalar(it.sc);
      tmpColor.setHex(it.col);
      inst.setColorAt(idx, tmpColor);
    }, false);

    buildInstanced(pivot, microSprigGeo, emeraldSprigMat, greenSprigs, (o, it, idx, inst) => {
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

  // 前景拱门外侧安全草坪低矮饱满 3D 体积化玫瑰灌木（调用 3A H.createFloweringShrub：真 3D 内核 + 弧面叶冠 + 立体花萼！）
  [
    { x: -9.50, z: 5.95, palette: [0xfff6f2, 0xf5a3b8, 0xdd335c] },
    { x: 9.50,  z: 5.95, palette: [0xd9264e, 0xf27d95, 0xfff5f0] },
    { x: -8.15, z: 4.12, palette: [0xfff6f2, 0xb8dcff, 0xf27d95] },
    { x: 8.15,  z: 4.12, palette: [0xfff5f0, 0xf27d95, 0xd9264e] },
  ].forEach((fb, idx) => {
    const shrub = H.createFloweringShrub(tracker, {
      style: 'rose',
      width: 1.08,
      height: 0.72,
      depth: 0.94,
      layers: 8,
      seed: 5117 + idx * 23,
      color: 0xf4fff2,
      blossomColors: fb.palette,
      blossomCount: 14,
      swayAmp: 0.026,
      withShadow: true,
    });
    shrub.position.set(fb.x, 0, fb.z);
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

  // 2. 侧翼小礼拜堂、起居室、餐厅精雕腰线与檐口（不与主宅 mansionBg 自带腰线重叠）
  const corniceSpecs = [
    { x: -6.8, y: 3.16, z: -4.42, w: 4.68, h: 0.22, d: 0.72, mat: stoneTrimMat },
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

  // 3. 皇家蓝与淡金威斯特利亚庭院垂旗（H.createDrapedFabricBanner）
  const bannerSpecs = [
    { x: -8.85, y: 6.45, z: -3.55, ry: 0, w: 0.76, h: 2.25, p: '#1658eb', a: '#f0d998', emblem: 'crystal' },
    { x: -4.75, y: 6.45, z: -3.55, ry: 0, w: 0.76, h: 2.25, p: '#1658eb', a: '#f0d998', emblem: 'crystal' },
    { x: 13.05, y: 4.55, z: -3.35, ry: 0.12, w: 0.70, h: 2.10, p: '#1e40af', a: '#f0d998', emblem: 'crest' },
    { x: 18.15, y: 4.55, z: -3.35, ry: -0.12, w: 0.70, h: 2.10, p: '#1e40af', a: '#f0d998', emblem: 'fleur' },
    { x: -13.6, y: 9.25, z: -10.82, ry: 0, w: 0.90, h: 2.85, p: '#1658eb', a: '#f0d998', emblem: 'crest' },
    { x: -7.4,  y: 9.25, z: -10.82, ry: 0, w: 0.90, h: 2.85, p: '#1658eb', a: '#f0d998', emblem: 'crystal' },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const banner = H.createDrapedFabricBanner(tracker, {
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

  // 1. 4 处有机轮廓露珠镜滩（仅雨天渐显，晴朗天气 100% 隐藏，告别违和油光大水洼！）
  const puddleConfigs = [
    { x: 2.85,  z: -0.65, rx: 1.32, rz: 0.68, y: 0.058, col: 0x99caf7, baseOp: 0.62, seed: 17 },
    { x: -1.65, z: 1.15,  rx: 1.24, rz: 0.64, y: 0.048, col: 0x9ecdf8, baseOp: 0.64, seed: 31 },
    { x: 6.35,  z: 0.95,  rx: 1.36, rz: 0.70, y: 0.048, col: 0xa2cef7, baseOp: 0.60, seed: 47 },
    { x: -9.45, z: 0.45,  rx: 1.30, rz: 0.66, y: 0.048, col: 0xb0c6f4, baseOp: 0.58, seed: 61 },
  ];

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
    });
    puddle.position.set(pc.x, 0, pc.z);
    puddle.visible = false;
    midGroup.add(puddle);
    puddleEntries.push({
      puddle,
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

  // 前景 3 处椭圆雪瓷花坛石边框（R5 P0-2：1 号收紧至 cx=1.95,rx=3.20，2 号东移至 cx=10.7,rx=1.55，100% 脱离右拱阶座且与 garden.js 严丝合缝！）
  [
    { cx: 1.95,  cz: 4.46, rx: 3.20, rz: 0.96, segs: 56 },
    { cx: 10.7,  cz: 4.15, rx: 1.55, rz: 0.62, segs: 40 },
    { cx: -12.6, cz: 4.12, rx: 2.38, rz: 0.66, segs: 44 },
  ].forEach((ed) => {
    const rimMesh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.0, 0.082, 10, ed.segs)), porcelainMat);
    rimMesh.rotation.x = Math.PI * 0.5;
    rimMesh.scale.set(ed.rx, ed.rz, 1.0);
    rimMesh.position.set(ed.cx, 0.072, ed.cz);
    rimMesh.receiveShadow = true;
    // 花坛缘石外侧极柔和草地接触 AO 环
    const bedAO = H.createContactShadowDecal(tracker, {
      width: ed.rx * 2.18,
      depth: ed.rz * 2.28,
      opacity: 0.24,
      y: 0.006,
      color: 0x1e382a,
      shape: 'oval',
    });
    bedAO.position.set(ed.cx, 0.006, ed.cz);
    midGroup.add(rimMesh, bedAO);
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
  // 紫藤架四铁柱与旧痕刻石基座
  [[-12.55, -5.55], [-9.05, -5.55], [-12.55, -3.25], [-9.05, -3.25]].forEach(([px, pz]) => {
    addShadow(px, 0.014, pz, 0.78, 0.78, 0.32, 'oval');
  });
  addShadow(-10.8, 0.016, -4.55, 1.74, 1.24, 0.38, 'oval');
  // 2 张雪瓷欧式长椅（同步 garden.js 喷泉圆台外缘斜置坐标）
  [
    { x: -4.98, z: -1.18, ry: -0.52 },
    { x: 4.98,  z: -1.18, ry: 0.52 },
  ].forEach((bc) => {
    const bsh = H.createContactShadowDecal(tracker, {
      width: 2.46,
      depth: 1.22,
      opacity: 0.36,
      y: 0.046,
      shape: 'oval',
      color: 0x243859,
    });
    bsh.position.set(bc.x, 0.046, bc.z);
    bsh.rotation.y = bc.ry;
    midGroup.add(bsh);
  });
  // 5 盏主路铁艺路灯基座（同步 R7 P1-4 疏解后坐标与路缘/草地高度）
  [[-16.2, 3.78], [-13.2, -2.92], [-8.35, 2.58], [14.6, 3.78], [18.4, -2.42]].forEach(([lx, lz]) => {
    addShadow(lx, lz === 2.58 ? 0.046 : 0.016, lz, 1.32, 1.32, 0.36, 'oval');
  });
  // 2 盏欧式雪瓷雕花柱灯（同步 R7 P1-4 疏解后精简柱灯布局）
  [[-12.6, -3.5], [11.4, -3.6]].forEach(([lx, lz]) => {
    addShadow(lx, 0.016, lz, 1.22, 1.22, 0.36, 'oval');
  });
  // 左下半月雪瓷白石台面基缘柔影（R4 P2-2：同步收径右移后的 frontBellBed）
  addShadow(-3.65, 0.012, 4.35, 4.15, 2.05, 0.28, 'oval');
  // 6 座建筑门廊台阶与柱脚
  addShadow(-21.95, 0.048, 0.2, 2.5, 5.5, 0.36, 'oval');
  addShadow(-17.4, 0.046, -2.85, 3.5, 1.70, 0.34, 'oval');
  addShadow(-13.6, 0.046, -3.05, 3.0, 1.50, 0.34, 'oval');
  addShadow(-6.8, 0.046, -3.65, 4.9, 2.20, 0.38, 'oval');
  addShadow(13.55, 0.046, -3.7, 1.75, 1.85, 0.38, 'oval');
  addShadow(17.65, 0.046, -3.7, 1.75, 1.85, 0.38, 'oval');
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

    // 1. 前景挂灯暖光随昼夜柔和呼吸（白天保持温润暖黄，不炸白）
    sconceGlowMat.emissiveIntensity = 0.42 + dusk * 0.58 + night * 0.96 + lightning * 0.50
      + Math.sin(elapsed * 2.4) * 0.06;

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

    // 4. 4 处露珠镜滩：晴天完全隐藏，仅雨天显现并联动主角踏水微涟漪
    const isRainy = rain > 0.04;
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = isRainy && px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = isRainy;
      if (!isRainy) continue;
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        const rainFade = Math.min(1.0, (rain - 0.04) / 0.32);
        pe.puddle.material.opacity = Math.min(0.84, pe.baseOp * rainFade * (0.75 + rain * 0.35));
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
