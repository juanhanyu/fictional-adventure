/**
 * js/world3d/layers/memorial/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 圣阿斯拉 · 毕业生纪念林（memorial）— 近景框景与中景建筑精修层（Near Layer）
 *
 * 视觉构成（严格零 import，纯 LF，全量 tracker 释放，零新增 PointLight）：
 *   1. 前景电影级框景（严格 z > walkBounds.maxZ + 0.55 = 3.55m，实际布置于 z = 5.15 ~ 5.85）：
 *      - 有机渐细银桦主干 + 根部喇叭口（Root Flare）+ 两级自然分叉曲枝（Bishop 平行传输框架，
 *        绑定 worldTex.bark('birch') 真实银桦树皮 PBR 法线与粗糙度，彻底告别斑马袜 PVC 水管！）；
 *      - 多角度拱弧蓬松微叶簇（调用 worldTex.serratedLeafCluster / foliageCluster，尺寸缩至 55%~60%，
 *        带柔和蓬松球冠内核与外层多倾角碎叶团，零纸片刀刃！）；
 *      - 前景左右翼改用立体多层蓝绣球/林下常绿灌木（翠绿叶托 + 立体簇生四瓣淡蓝/雪白绣球花球，
 *        彻底删除深蓝碎布五角星 frostBloom 纸片球！）。
 *   2. 中景哥特雕花白石拱门与矮围墙（彻底告别 U 形泡沫塑料通心粉！）：
 *      - 接入 worldTex.carvedMarble('porcelain') 雪瓷大理石 PBR + 淡金嵌边；
 *      - 两侧哥特石拱券配阶梯柱础、簇柱附壁小柱、雕花柱头、径向 3D 石雕拱券块（Voussoirs）、
 *        凸起拱心石（Keystone）与尖拱滴水檐饰、纤秀窗棂花格（tracery: true）；
 *      - 低矮白石围墙升级为倒角石阶基座 + 凹陷浮雕墙板 + 淡金嵌线 + 雕花瓶形顶饰方墩。
 *   3. 林间积雪融水反光镜滩（3 处，支持主角踏水涟漪）。
 *   4. 全场细腻自然接地 AO 阴影（克制柔和不透明度 0.15~0.22，彻底移除脏黑块状假阴影，
 *      并与调整后的路牌、长椅、石灯坐标 100% 同步）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 安全解析纯净整石雕花雪瓷大理石 PBR 通道（绝不向 tracker.tex 登记共享纹理） */
function safeGetMarblePbr(worldTex) {
  if (!worldTex) return { map: null, normalMap: null, bumpMap: null, roughnessMap: null };
  try {
    const raw = typeof worldTex.carvedMarble === 'function' ? worldTex.carvedMarble('porcelain') : null;
    if (raw && raw.isTexture) {
      return {
        map: raw,
        normalMap: raw.userData?.normalMap || worldTex.normals?.marble || null,
        bumpMap: raw.userData?.normalMap ? null : (worldTex.bumps?.marble || null),
        roughnessMap: raw.userData?.roughnessMap || worldTex.roughness?.marble || null,
      };
    }
    if (raw && typeof raw === 'object') {
      return {
        map: raw.map || null,
        normalMap: raw.normalMap || raw.map?.userData?.normalMap || worldTex.normals?.marble || null,
        bumpMap: raw.normalMap ? null : (worldTex.bumps?.marble || null),
        roughnessMap: raw.roughnessMap || raw.map?.userData?.roughnessMap || worldTex.roughness?.marble || null,
      };
    }
    const pbr = typeof worldTex.pbrMaps === 'function' ? worldTex.pbrMaps('marble') : null;
    return {
      map: null,
      normalMap: worldTex.normals?.marble || null,
      bumpMap: pbr?.bumpMap || worldTex.bumps?.marble || null,
      roughnessMap: pbr?.roughnessMap || worldTex.roughness?.marble || null,
    };
  } catch (_) {
    return { map: null, normalMap: null, bumpMap: null, roughnessMap: null };
  }
}

/** 安全获取真实银桦树皮 PBR（优先 worldTex.bark('birch') -> birch_bark.webp + _n + _r） */
function safeGetBirchBarkPbr(THREE, tracker, worldTex) {
  if (worldTex && typeof worldTex.bark === 'function') {
    try {
      const raw = worldTex.bark('birch');
      if (raw && raw.isTexture) {
        return {
          map: raw,
          normalMap: raw.userData?.normalMap || worldTex.normals?.bark || null,
          roughnessMap: raw.userData?.roughnessMap || worldTex.roughness?.bark || null,
        };
      }
      if (raw && typeof raw === 'object' && raw.map) {
        return {
          map: raw.map,
          normalMap: raw.normalMap || raw.map?.userData?.normalMap || worldTex.normals?.bark || null,
          roughnessMap: raw.roughnessMap || raw.map?.userData?.roughnessMap || worldTex.roughness?.bark || null,
        };
      }
    } catch (_) {}
  }

  // 柔和自然纸状银桦兜底纹理（低对比柔灰皮孔，杜绝斑马条纹感）
  const w = 256;
  const h = 512;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return { map: null, normalMap: null, roughnessMap: null };
  const ctx = canvas.getContext('2d');
  if (!ctx) return { map: null, normalMap: null, roughnessMap: null };

  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0.0, '#d8dfd8');
  bg.addColorStop(0.38, '#ebeef0');
  bg.addColorStop(0.72, '#f2f3ef');
  bg.addColorStop(1.0, '#d2d8d6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  let seed = 41927;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 60; i++) {
    const y = rng() * h;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(186, 182, 174, 0.18)' : 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(0, y, w, 3 + rng() * 11);
  }
  for (let i = 0; i < 88; i++) {
    const lx = rng() * w;
    const ly = rng() * h;
    const lw = 10 + rng() * 28;
    const lh = 1.2 + rng() * 2.2;
    ctx.fillStyle = `rgba(88, 92, 98, ${(0.18 + rng() * 0.22).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(lx, ly, lw * 0.5, lh * 0.5, (rng() - 0.5) * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2.5);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return { map: tracker.tex(tex), normalMap: null, roughnessMap: null };
}

/** 安全获取吉卜力 80+ 碎叶精灵贴图（优先 serratedLeafCluster / foliageCluster） */
function safeGetLeafClusterTex(worldTex, style) {
  if (!worldTex) return null;
  try {
    if (typeof worldTex.serratedLeafCluster === 'function') {
      const t = worldTex.serratedLeafCluster(style);
      if (t) return t;
    }
    if (typeof worldTex.foliageCluster === 'function') {
      return worldTex.foliageCluster(style);
    }
  } catch (_) {}
  return null;
}

/**
 * 构建带根部喇叭口（Root Flare）、自然渐细与轻微树皮棱脊的有机 3D 枝干几何体
 * 采用 Bishop 平行传输框架（零扭转翻转、自然弧长 UV）
 */
function buildTaperedBranchGeo(THREE, tracker, curve, rStart, rEnd, tubularSegs = 14, radialSegs = 8, rootFlare = 0, seedPhase = 0) {
  const tSegs = Math.max(4, tubularSegs);
  const rSegs = Math.max(5, radialSegs);
  const ringVerts = rSegs + 1;
  const vertCount = (tSegs + 1) * ringVerts + 1;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const lastP = new THREE.Vector3();
  const lastT = new THREE.Vector3(0, 1, 0);
  const curveLen = Math.max(0.1, curve.getLength());
  const uvScaleV = curveLen / Math.max(0.18, rStart * Math.PI * 2);

  for (let i = 0; i <= tSegs; i++) {
    const t = i / tSegs;
    curve.getPoint(t, P);
    curve.getTangent(t, T);
    if (T.lengthSq() < 1e-10) T.set(0, 1, 0);
    else T.normalize();

    if (i === 0) {
      if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
      else tmp.set(1, 0, 0);
      N.crossVectors(tmp, T);
      if (N.lengthSq() < 1e-10) N.set(1, 0, 0);
      else N.normalize();
      B.crossVectors(T, N).normalize();
    } else {
      const dot = N.dot(T);
      N.addScaledVector(T, -dot);
      if (N.lengthSq() < 1e-10) {
        if (Math.abs(T.y) < 0.92) tmp.set(0, 1, 0);
        else tmp.set(1, 0, 0);
        N.crossVectors(tmp, T).normalize();
      } else {
        N.normalize();
      }
      B.crossVectors(T, N).normalize();
    }
    if (i === tSegs) {
      lastP.copy(P);
      lastT.copy(T);
    }

    const ratio = Math.max(1e-4, rEnd / Math.max(1e-4, rStart));
    const baseR = rStart * Math.pow(ratio, Math.pow(t, 0.88));
    const knot = 1.0 + 0.03 * Math.sin(t * Math.PI * 3.0 + seedPhase);

    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const theta = u * Math.PI * 2;
      let rad = baseR * knot;
      if (rootFlare > 0 && t < 0.34) {
        const ft = 1.0 - t / 0.34;
        const lobe = 0.5 + 0.5 * Math.cos(theta * 5.0 + seedPhase + t * 1.1);
        rad *= 1.0 + rootFlare * ft * ft * ft * (0.45 + 0.85 * Math.pow(lobe, 1.3));
      }
      const ridge = Math.sin(theta * 4.0 + t * 4.2 + seedPhase) * 0.032 * (1.0 - 0.5 * t);
      rad = Math.max(0.003, rad * (1.0 + ridge));

      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const vi = i * ringVerts + j;
      positions[vi * 3] = P.x + (N.x * c + B.x * s) * rad;
      positions[vi * 3 + 1] = P.y + (N.y * c + B.y * s) * rad;
      positions[vi * 3 + 2] = P.z + (N.z * c + B.z * s) * rad;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = t * uvScaleV;
    }
  }

  for (let i = 0; i < tSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * ringVerts + j;
      const b = a + 1;
      const c = (i + 1) * ringVerts + j;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  // 封闭梢端
  const tipIdx = (tSegs + 1) * ringVerts;
  positions[tipIdx * 3] = lastP.x + lastT.x * (rEnd * 0.5);
  positions[tipIdx * 3 + 1] = lastP.y + lastT.y * (rEnd * 0.5);
  positions[tipIdx * 3 + 2] = lastP.z + lastT.z * (rEnd * 0.5);
  uvs[tipIdx * 2] = 0.5;
  uvs[tipIdx * 2 + 1] = uvScaleV;
  const lastRingStart = tSegs * ringVerts;
  for (let j = 0; j < rSegs; j++) {
    indices.push(lastRingStart + j, tipIdx, lastRingStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 拱弧微曲 2×2 碎叶卡片几何体（消除平直纸片刀刃与生硬十字切缝） */
function createCuppedSprigGeo(THREE, tracker) {
  const geo = new THREE.PlaneGeometry(1, 1, 2, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r2 = x * x + y * y;
    pos.setZ(i, (0.20 - r2) * 0.16);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 拱形宽阔翠绿绣球大叶几何体（带中脉折痕与自然阔卵叶轮廓，供前景蓝绣球灌丛使用） */
function createArchingLeafGeo(THREE, tracker, w = 0.26, h = 0.50) {
  const g = new THREE.PlaneGeometry(w, h, 4, 6);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + h * 0.5) / h));
    const u = Math.abs(x) / Math.max(1e-4, w * 0.5); // 0 midrib -> 1 margin
    const widthProf = Math.sin(Math.pow(t, 0.56) * Math.PI) * (1.06 + 0.14 * Math.sin(t * Math.PI * 2.0));
    const nx = x * widthProf * 1.24;
    const ny = t * h * 0.84 - Math.pow(t, 2.2) * h * 0.22;
    const cup = (1.0 - u) * -0.022 * Math.sin(t * Math.PI); // 柔和叶中脉凹折
    const nz = Math.pow(t, 1.48) * h * 0.54 + Math.abs(nx) * 0.20 + cup;
    pos.setXYZ(i, nx, ny, nz);
  }
  g.computeVertexNormals();
  return tracker.geo(g);
}

/** 倒角白石方体几何体（解积木化） */
function createBeveledStoneBoxGeo(THREE, tracker, w, h, d, bevel = 0.026) {
  const b = Math.min(bevel, Math.min(w, h, d) * 0.26);
  const iw = Math.max(0.02, w - b * 2);
  const ih = Math.max(0.02, h - b * 2);
  const id = Math.max(0.02, d - b * 2);
  const sh = new THREE.Shape();
  sh.moveTo(-iw * 0.5, -ih * 0.5);
  sh.lineTo(iw * 0.5, -ih * 0.5);
  sh.lineTo(iw * 0.5, ih * 0.5);
  sh.lineTo(-iw * 0.5, ih * 0.5);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: id,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.center();
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 四瓣绣球小花集群几何体（饱满微拱四瓣小花，36 朵紧簇包裹完全隐藏花托，零光滑蓝球！） */
function createHydrangeaFloretGeo(THREE, tracker) {
  const p = new THREE.PlaneGeometry(0.056, 0.056, 1, 1);
  const pPos = p.attributes.position;
  const pNorm = p.attributes.normal;
  const pIdx = p.index;
  const vPer = pPos.count;
  const outPos = new Float32Array(vPer * 4 * 3);
  const outNorm = new Float32Array(vPer * 4 * 3);
  const outIdx = [];
  const dummy = new THREE.Object3D();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nMat = new THREE.Matrix3();

  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
    dummy.position.set(Math.cos(a) * 0.027, Math.sin(a) * 0.027, 0.009);
    dummy.rotation.set(0.30 * Math.sin(a), -0.30 * Math.cos(a), a);
    dummy.scale.set(1.06, 0.90, 1.0);
    dummy.updateMatrix();
    nMat.getNormalMatrix(dummy.matrix);
    const off = k * vPer;
    for (let i = 0; i < vPer; i++) {
      v.fromBufferAttribute(pPos, i).applyMatrix4(dummy.matrix);
      outPos[(off + i) * 3] = v.x;
      outPos[(off + i) * 3 + 1] = v.y;
      outPos[(off + i) * 3 + 2] = v.z;
      n.fromBufferAttribute(pNorm, i).applyMatrix3(nMat).normalize();
      outNorm[(off + i) * 3] = n.x;
      outNorm[(off + i) * 3 + 1] = n.y;
      outNorm[(off + i) * 3 + 2] = n.z;
    }
    for (let j = 0; j < pIdx.count; j++) outIdx.push(pIdx.getX(j) + off);
  }
  p.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3));
  geo.setIndex(outIdx);
  return tracker.geo(geo);
}

/* ============================================================================
 * 近景与中景增强主入口 enhanceNear(THREE, ctx, built)
 * ============================================================================ */
export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'memorial_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -18,
    maxX: 18,
    minZ: -2.8,
    maxZ: 3.0,
  };
  const fgMinZ = walkBounds.maxZ + 0.55; // 3.55m，前景框景严格置于此之前方

  // 安全获取雪瓷大理石 PBR 与真实银桦树皮 PBR
  const marblePbr = safeGetMarblePbr(worldTex);
  const birchPbr = safeGetBirchBarkPbr(THREE, tracker, worldTex);

  const sharedMats = {
    birchBark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f7fa,
      ...(birchPbr.map ? { map: birchPbr.map } : {}),
      ...(birchPbr.normalMap ? { normalMap: birchPbr.normalMap, normalScale: new THREE.Vector2(0.85, 0.85) } : {}),
      ...(birchPbr.roughnessMap ? { roughnessMap: birchPbr.roughnessMap } : {}),
      roughness: 0.82,
      metalness: 0.02,
    })),
    birchTwig: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9e1e8,
      ...(birchPbr.map ? { map: birchPbr.map } : {}),
      ...(birchPbr.normalMap ? { normalMap: birchPbr.normalMap, normalScale: new THREE.Vector2(0.70, 0.70) } : {}),
      roughness: 0.84,
      metalness: 0.02,
    })),
    carvedStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecf3fb,
      ...(marblePbr.map ? { map: marblePbr.map } : {}),
      ...(marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.42, 0.42) } : {}),
      ...(marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.018 } : {}),
      ...(marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.52,
      metalness: 0.05,
    })),
    marbleTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6faff,
      ...(marblePbr.map ? { map: marblePbr.map } : {}),
      ...(marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      ...(marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.38,
      metalness: 0.07,
    })),
    marbleShade: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd4e0ef,
      ...(marblePbr.map ? { map: marblePbr.map } : {}),
      ...(marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.44, 0.44) } : {}),
      roughness: 0.56,
      metalness: 0.05,
    })),
    goldTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3bf68,
      roughness: 0.28,
      metalness: 0.84,
    })),
    royalInlay: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.40,
      metalness: 0.16,
    })),
    emeraldLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e6638,
      emissive: new THREE.Color(0x0d2e18),
      emissiveIntensity: 0.14,
      roughness: 0.50,
      side: THREE.DoubleSide,
    })),
    emeraldLeafLight: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x358d4f,
      emissive: new THREE.Color(0x144022),
      emissiveIntensity: 0.14,
      roughness: 0.48,
      side: THREE.DoubleSide,
    })),
  };

  const sprigGeo = createCuppedSprigGeo(THREE, tracker);
  const archLeafGeo = createArchingLeafGeo(THREE, tracker, 0.28, 0.52);
  const floretGeo = createHydrangeaFloretGeo(THREE, tracker);

  // 共享微叶精灵材质缓存（统一调用 80 叶吉卜力 GPT 透明贴图）
  const sprigMatCache = Object.create(null);
  function getSprigMat(style, tintHex = 0xffffff) {
    const key = `${style}_${tintHex}`;
    if (sprigMatCache[key]) return sprigMatCache[key];
    const tex = safeGetLeafClusterTex(worldTex, style);
    const m = tracker.mat(new THREE.MeshStandardMaterial({
      ...(tex ? { map: tex } : {}),
      color: tintHex,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.74,
      metalness: 0.02,
    }));
    sprigMatCache[key] = m;
    return m;
  }

  // 4 阶深蓝芯->皇家钴蓝->矢车菊天蓝->冰霜高光立体绣球花色阶（彻底消除黄昏白糯米团，花簇层次饱满立体！）
  const hydrangeaMats = [
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: new THREE.Color(0x0c1e58), emissiveIntensity: 0.10, roughness: 0.52, side: THREE.DoubleSide })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: new THREE.Color(0x142c6e), emissiveIntensity: 0.08, roughness: 0.48, side: THREE.DoubleSide })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7cb8fc, roughness: 0.45, side: THREE.DoubleSide })),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd6ecff, roughness: 0.42, side: THREE.DoubleSide })),
  ];
  const hydrangeaCoreMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x132b5e, roughness: 0.88 }));
  const hydrangeaCoreGeo = tracker.geo(new THREE.SphereGeometry(1, 7, 6));

  const swayNodes = [];
  const gothicArches = [];
  const wetPuddles = [];
  const contactShadows = [];

  function makeRng(seed) {
    let s = (seed * 2654435761) >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /**
   * 蓬松多角度拱弧碎叶团（取代巨型垂直平面卡片，卡片尺寸严格缩至 0.68~1.15m，
   * 带柔和蓬松内核与外层多倾角碎叶精灵，零垂直纸片刀刃！）
   */
  function buildCuppedFoliagePuff(parent, { x, y, z, style = 'birch', rx = 1.05, ry = 0.72, rz = 0.85, count = 14, seed = 1, tint = 0xf4f9ff, swayAmp = 0.038 }) {
    const puff = new THREE.Group();
    puff.position.set(x, y, z);
    const rng = makeRng(seed);
    const outerMat = getSprigMat(style, tint);
    const innerTint = new THREE.Color(tint).multiplyScalar(0.76).getHex();
    const innerMat = getSprigMat(style, innerTint);

    const golden = 2.399963229728653;
    for (let i = 0; i < count; i++) {
      const isCore = i < Math.max(3, Math.floor(count * 0.28));
      const frac = (i + 0.5) / count;
      const phi = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * frac)));
      const theta = i * golden + rng() * 0.5;
      const rShell = isCore ? (0.14 + rng() * 0.28) : (0.52 + rng() * 0.48);

      const px = Math.sin(phi) * Math.cos(theta) * rx * rShell;
      const py = Math.cos(phi) * ry * rShell;
      const pz = Math.sin(phi) * Math.sin(theta) * rz * rShell;

      // 精巧碎叶团尺幅（0.65~1.12m），彻底杜绝 3m 垃圾桶盖巨叶！
      const cardSz = isCore ? (0.76 + rng() * 0.24) : (0.62 + rng() * 0.36);
      const card = new THREE.Mesh(sprigGeo, isCore ? innerMat : outerMat);
      card.position.set(px, py, pz);
      card.scale.set(cardSz * (0.94 + rng() * 0.14), cardSz * (0.88 + rng() * 0.16), 1);
      // 多倾斜角包络（含顶面倾角，消除垂直纸片刀刃！）
      card.rotation.set(
        (rng() - 0.5) * 0.92 + (py > 0 ? -0.25 : 0.18),
        Math.atan2(px, pz) + (rng() - 0.5) * 1.4,
        (rng() - 0.5) * 1.1
      );
      puff.add(card);
    }

    parent.add(puff);
    swayNodes.push({ group: puff, amp: swayAmp, phase: seed * 0.73, speed: 1.35 + (seed % 5) * 0.14 });
    return puff;
  }

  /**
   * 立体多层蓝绣球 / 林下常绿灌木（彻底取代深蓝碎布五角星 frostBloom 纸片球！）
   * 构成：翠绿拱弧叶底托 + 蓬松绿叶小簇 + 6–8 朵立体四瓣蓝白绣球花球
   */
  function buildHydrangeaWoodlandBush(parent, { x, z, radius = 0.85, height = 0.78, withHydrangeas = true, seed = 1 }) {
    const bush = new THREE.Group();
    bush.position.set(x, 0, z);
    const rng = makeRng(seed);

    // 柔和接地阴影
    const sh = H.createContactShadowDecal(tracker, {
      w: radius * 2.1,
      d: radius * 1.9,
      opacity: 0.20,
      y: 0.009,
      color: 0x1b303a,
      shape: 'oval',
    });
    bush.add(sh);
    contactShadows.push({ decal: sh, baseOp: 0.20 });

    // 1. 丰盈翠绿拱弧大叶放射底托（22 片真实立体宽阔绣球大叶，托起花球零发黑！）
    const leafCount = 22;
    for (let i = 0; i < leafCount; i++) {
      const a = (i / leafCount) * Math.PI * 2 + (rng() - 0.5) * 0.28;
      const outerRing = i >= 8;
      const dist = (outerRing ? (0.30 + rng() * 0.38) : (0.10 + rng() * 0.22)) * radius;
      const lf = new THREE.Mesh(archLeafGeo, i % 2 === 0 ? sharedMats.emeraldLeaf : sharedMats.emeraldLeafLight);
      lf.position.set(Math.cos(a) * dist, outerRing ? (0.04 + rng() * 0.14) : (0.18 + rng() * 0.18), Math.sin(a) * dist);
      lf.rotation.set(outerRing ? (0.28 + rng() * 0.30) : (0.12 + rng() * 0.22), a, (rng() - 0.5) * 0.18);
      const sc = (outerRing ? (0.96 + rng() * 0.42) : (0.78 + rng() * 0.34)) * (radius / 0.85);
      lf.scale.set(sc, sc * (height / 0.78), sc);
      bush.add(lf);
    }

    // 2. 蓬松油亮翡翠深绿叶团（调用吉卜力 oak 碎叶贴图，小尺幅多倾角，色泽饱满深邃）
    const oakMat = getSprigMat('oak', 0x6ec280);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + rng() * 0.4;
      const rad = (0.18 + rng() * 0.38) * radius;
      const card = new THREE.Mesh(sprigGeo, oakMat);
      card.position.set(Math.cos(a) * rad, height * (0.34 + rng() * 0.24), Math.sin(a) * rad);
      const sz = (0.60 + rng() * 0.28) * (radius / 0.85);
      card.scale.set(sz, sz * 0.86, 1);
      card.rotation.set((rng() - 0.5) * 0.72, a + rng() * 0.6, (rng() - 0.5) * 0.65);
      bush.add(card);
    }

    // 3. 立体多层绣球花球（深蓝花芯+皇家钴蓝内瓣+天蓝中瓣+霜蓝高光外瓣，零白糯米团！）
    if (withHydrangeas) {
      const headCount = 6 + (seed % 3);
      for (let h = 0; h < headCount; h++) {
        const ha = (h / headCount) * Math.PI * 2 + rng() * 0.45;
        const hRad = h === 0 ? 0.08 * radius : (0.34 + rng() * 0.32) * radius;
        const hx = Math.cos(ha) * hRad;
        const hz = Math.sin(ha) * hRad;
        const hy = height * (h === 0 ? 0.82 : (0.56 + rng() * 0.26));

        const headG = new THREE.Group();
        headG.position.set(hx, hy, hz);
        const headR = 0.135 + rng() * 0.052;
        // 0.32× 深靛蓝缩微花芯，提供花瓣缝隙间真实暗蓝纵深
        const core = new THREE.Mesh(hydrangeaCoreGeo, hydrangeaCoreMat);
        core.scale.setScalar(headR * 0.32);
        headG.add(core);

        // 42 朵紧密重叠四瓣绣球小花：内凹与下半部呈深皇家蓝，外舒与顶冠渐变为矢车菊蓝与霜雪冰蓝
        const floretCount = 42;
        for (let f = 0; f < floretCount; f++) {
          const ff = (f + 0.5) / floretCount;
          const phi = Math.acos(Math.max(-1, Math.min(1, 1 - 1.66 * ff)));
          const th = f * 2.3999632 + h * 1.13;
          const depthLayer = (f % 4 === 0) ? 0.72 : (0.84 + rng() * 0.20);
          const radJitter = headR * depthLayer;
          const fx = Math.sin(phi) * Math.cos(th) * radJitter;
          const fy = Math.cos(phi) * radJitter * 0.90;
          const fz = Math.sin(phi) * Math.sin(th) * radJitter;
          let matIdx = 2;
          if (depthLayer < 0.78 || ff > 0.68) matIdx = 0; // 深蓝花芯与暗部瓣层
          else if (ff > 0.34 || (f + h) % 3 === 0) matIdx = 1; // 皇家钴蓝主花瓣
          else if (ff < 0.18 && (f + h) % 2 === 0) matIdx = 3; // 顶冠冰霜高光点缀
          const fl = new THREE.Mesh(floretGeo, hydrangeaMats[matIdx]);
          fl.position.set(fx, fy, fz);
          fl.lookAt(fx * 4, fy * 4, fz * 4);
          fl.rotateZ(rng() * Math.PI * 0.5);
          fl.scale.setScalar(0.94 + rng() * 0.38);
          headG.add(fl);
        }
        bush.add(headG);
      }
    }

    parent.add(bush);
    swayNodes.push({ group: bush, amp: 0.026, phase: seed * 1.1, speed: 1.55 });
    return bush;
  }

  // ==========================================================================
  // 一、电影级前景框景（严格 z >= fgMinZ + 1.55 = 5.10m）
  //     真实银桦 PBR 渐细树干 + 根部喇叭口 + 2 级有机分枝 + 蓬松微叶簇 + 立体蓝绣球灌丛
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'memorial_foreground_birch_frame';
  group.add(fgGroup);

  function addOrganicBirchBranch(points, rStart, rEnd, mat, { rootFlare = 0, shadowAtBase = false, seed = 1 } = {}) {
    const vecs = points.map(([px, py, pz]) => new THREE.Vector3(px, py, pz));
    const curve = new THREE.CatmullRomCurve3(vecs);
    const geo = buildTaperedBranchGeo(THREE, tracker, curve, rStart, rEnd, 16, 8, rootFlare, seed);
    const mesh = new THREE.Mesh(geo, mat);
    fgGroup.add(mesh);

    if (shadowAtBase && points.length > 0) {
      const [bx, , bz] = points[0];
      const sh = H.createContactShadowDecal(tracker, {
        w: Math.max(1.15, rStart * 5.8),
        d: Math.max(1.15, rStart * 5.8),
        opacity: 0.22,
        y: 0.012,
        color: 0x1b303a,
        shape: 'oval',
      });
      sh.position.x = bx;
      sh.position.z = bz;
      fgGroup.add(sh);
      contactShadows.push({ decal: sh, baseOp: 0.22 });
    }
    return curve;
  }

  const fgZBase = Math.max(fgMinZ + 1.65, 5.20);
  const fgZHigh = Math.max(fgMinZ + 1.90, 5.45);

  // 1.1 左前主框景银桦（5 点 S 形有机曲干 + 根部喇叭口 + 5 点一/二级分叉梢端稳入叶冠）
  addOrganicBirchBranch([
    [-9.90, -0.08, fgZBase],
    [-9.70, 1.48, fgZBase + 0.06],
    [-9.42, 3.15, fgZBase + 0.14],
    [-9.18, 4.92, fgZBase + 0.16],
    [-8.95, 6.55, fgZHigh + 0.08],
  ], 0.21, 0.082, sharedMats.birchBark, { rootFlare: 0.62, shadowAtBase: true, seed: 11 });
  const lBough1 = addOrganicBirchBranch([
    [-9.10, 5.65, fgZHigh],
    [-8.18, 6.32, fgZHigh + 0.08],
    [-7.18, 6.86, fgZHigh + 0.16],
    [-6.12, 7.22, fgZHigh + 0.22],
    [-5.18, 7.36, fgZHigh + 0.26],
  ], 0.076, 0.020, sharedMats.birchTwig, { seed: 12 });
  const lTip1 = lBough1.getPoint(0.55);
  addOrganicBirchBranch([
    [lTip1.x, lTip1.y, lTip1.z],
    [lTip1.x + 0.28, lTip1.y + 0.18, lTip1.z - 0.05],
    [lTip1.x + 0.58, lTip1.y + 0.34, lTip1.z - 0.11],
    [lTip1.x + 0.86, lTip1.y + 0.44, lTip1.z - 0.16],
    [lTip1.x + 1.12, lTip1.y + 0.48, lTip1.z - 0.18],
  ], 0.030, 0.010, sharedMats.birchTwig, { seed: 13 });
  addOrganicBirchBranch([
    [-9.30, 4.50, fgZHigh - 0.05],
    [-8.85, 4.82, fgZHigh + 0.01],
    [-8.40, 5.08, fgZHigh + 0.06],
    [-7.98, 5.22, fgZHigh + 0.10],
    [-7.62, 5.30, fgZHigh + 0.12],
  ], 0.052, 0.016, sharedMats.birchTwig, { seed: 14 });

  // 1.2 右前主框景银桦（5 点 S 形有机曲干 + 根部喇叭口 + 5 点一/二级分叉梢端稳入叶冠）
  addOrganicBirchBranch([
    [10.00, -0.08, fgZBase + 0.15],
    [9.80, 1.52, fgZBase + 0.18],
    [9.52, 3.22, fgZBase + 0.22],
    [9.26, 4.98, fgZBase + 0.24],
    [9.05, 6.62, fgZHigh + 0.12],
  ], 0.21, 0.082, sharedMats.birchBark, { rootFlare: 0.62, shadowAtBase: true, seed: 21 });
  const rBough1 = addOrganicBirchBranch([
    [9.20, 5.75, fgZHigh + 0.06],
    [8.26, 6.42, fgZHigh + 0.12],
    [7.22, 6.94, fgZHigh + 0.19],
    [6.14, 7.28, fgZHigh + 0.25],
    [5.16, 7.42, fgZHigh + 0.30],
  ], 0.076, 0.020, sharedMats.birchTwig, { seed: 22 });
  const rTip1 = rBough1.getPoint(0.54);
  addOrganicBirchBranch([
    [rTip1.x, rTip1.y, rTip1.z],
    [rTip1.x - 0.28, rTip1.y + 0.18, rTip1.z - 0.04],
    [rTip1.x - 0.58, rTip1.y + 0.34, rTip1.z - 0.10],
    [rTip1.x - 0.86, rTip1.y + 0.44, rTip1.z - 0.15],
    [rTip1.x - 1.12, rTip1.y + 0.48, rTip1.z - 0.18],
  ], 0.030, 0.010, sharedMats.birchTwig, { seed: 23 });
  addOrganicBirchBranch([
    [9.40, 4.65, fgZHigh],
    [8.94, 4.94, fgZHigh + 0.05],
    [8.46, 5.18, fgZHigh + 0.10],
    [8.04, 5.34, fgZHigh + 0.14],
    [7.68, 5.42, fgZHigh + 0.16],
  ], 0.052, 0.016, sharedMats.birchTwig, { seed: 24 });

  // 1.3 左右外延漫游框景银桦（5 点有机渐细枝干与根部喇叭口）
  addOrganicBirchBranch([
    [-14.85, -0.08, fgZBase + 0.05],
    [-14.62, 1.85, fgZBase + 0.10],
    [-14.24, 3.85, fgZBase + 0.14],
    [-13.56, 5.72, fgZHigh + 0.10],
    [-12.70, 7.08, fgZHigh + 0.16],
  ], 0.185, 0.042, sharedMats.birchBark, { rootFlare: 0.55, shadowAtBase: true, seed: 31 });
  addOrganicBirchBranch([
    [14.75, -0.08, fgZBase + 0.08],
    [14.52, 1.80, fgZBase + 0.12],
    [14.14, 3.82, fgZBase + 0.16],
    [13.46, 5.68, fgZHigh + 0.12],
    [12.60, 7.04, fgZHigh + 0.18],
  ], 0.185, 0.042, sharedMats.birchBark, { rootFlare: 0.55, shadowAtBase: true, seed: 32 });

  // 1.4 前景上沿蓬松碎叶冠团（严格依附二级枝梢，卡片尺幅缩至 55%~60%，零纸片刀刃！）
  const fgCanopySpecs = [
    { x: -6.85, y: 7.28, z: fgZHigh + 0.16, style: 'birch', rx: 1.25, ry: 0.78, rz: 0.88, count: 14, seed: 501, tint: 0xf4f9ff },
    { x: -5.20, y: 7.42, z: fgZHigh + 0.26, style: 'cherry', rx: 0.95, ry: 0.65, rz: 0.75, count: 12, seed: 509, tint: 0xfff4f8 },
    { x: -7.65, y: 5.32, z: fgZHigh + 0.12, style: 'mapleRed', rx: 0.92, ry: 0.62, rz: 0.72, count: 12, seed: 517, tint: 0xffe8e2 },
    { x: 6.85,  y: 7.36, z: fgZHigh + 0.20, style: 'birch', rx: 1.25, ry: 0.78, rz: 0.88, count: 14, seed: 601, tint: 0xf4f9ff },
    { x: 5.15,  y: 7.48, z: fgZHigh + 0.30, style: 'cherry', rx: 0.95, ry: 0.65, rz: 0.75, count: 12, seed: 607, tint: 0xfff4f8 },
    { x: 7.72,  y: 5.44, z: fgZHigh + 0.16, style: 'mapleRed', rx: 0.90, ry: 0.60, rz: 0.72, count: 12, seed: 613, tint: 0xffe8e2 },
    { x: -12.75, y: 7.05, z: fgZHigh + 0.16, style: 'birch', rx: 1.18, ry: 0.74, rz: 0.82, count: 12, seed: 631, tint: 0xf4f9ff },
    { x: 12.65,  y: 7.00, z: fgZHigh + 0.18, style: 'birch', rx: 1.18, ry: 0.74, rz: 0.82, count: 12, seed: 641, tint: 0xf4f9ff },
  ];
  for (let i = 0; i < fgCanopySpecs.length; i++) {
    buildCuppedFoliagePuff(fgGroup, fgCanopySpecs[i]);
  }

  // 1.5 前景左右外角立体多层绣球/林下灌木（彻底删除深蓝碎布五角星 frostBloom 纸片球！）
  const fgBushSpecs = [
    { x: -8.85,  z: Math.max(fgMinZ + 1.70, 5.25), radius: 0.92, height: 0.86, withHydrangeas: true, seed: 301 },
    { x: -7.15,  z: Math.max(fgMinZ + 2.20, 5.75), radius: 0.72, height: 0.64, withHydrangeas: true, seed: 311 },
    { x: -12.95, z: Math.max(fgMinZ + 1.80, 5.35), radius: 0.88, height: 0.80, withHydrangeas: true, seed: 317 },
    { x: 9.15,   z: Math.max(fgMinZ + 2.00, 5.55), radius: 0.74, height: 0.66, withHydrangeas: true, seed: 401 },
    { x: 10.75,  z: Math.max(fgMinZ + 1.75, 5.30), radius: 0.90, height: 0.84, withHydrangeas: false, seed: 409 },
    { x: 13.15,  z: Math.max(fgMinZ + 1.80, 5.35), radius: 0.86, height: 0.78, withHydrangeas: true, seed: 419 },
  ];
  for (let i = 0; i < fgBushSpecs.length; i++) {
    buildHydrangeaWoodlandBush(fgGroup, fgBushSpecs[i]);
  }

  // ==========================================================================
  // 二、中景精雕哥特石拱门、倒角白石纪念界墙与石阶路缘（彻底告别塑料通心粉积木！）
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'memorial_midground_architecture';
  group.add(midGroup);

  // 锐利哥特小方尖塔顶饰共享几何体（倒角方基座 + 四棱锥尖塔 + 鎏金颈环 + 金球顶，彻底告别大蒜头/洋葱头！）
  const obeliskPlinthGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.20, 0.08, 0.20, 0.014);
  const obeliskCollarGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.16, 0.032, 0.16, 0.008);
  const obeliskSpireGeo = tracker.geo(new THREE.ConeGeometry(0.112, 0.34, 4));
  obeliskSpireGeo.rotateY(Math.PI * 0.25);
  const obeliskOrbGeo = tracker.geo(new THREE.SphereGeometry(0.028, 8, 8));

  function buildGothicObeliskFinial(sx = 1.0, sy = 1.0, sz = 1.0) {
    const fg = new THREE.Group();
    const plinth = new THREE.Mesh(obeliskPlinthGeo, sharedMats.marbleShade);
    plinth.position.y = 0.04;
    const collar = new THREE.Mesh(obeliskCollarGeo, sharedMats.goldTrim);
    collar.position.y = 0.092;
    const spire = new THREE.Mesh(obeliskSpireGeo, sharedMats.marbleTrim);
    spire.position.y = 0.275;
    spire.castShadow = true;
    const orb = new THREE.Mesh(obeliskOrbGeo, sharedMats.goldTrim);
    orb.position.y = 0.462;
    fg.add(plinth, collar, spire, orb);
    fg.scale.set(sx, sy, sz);
    return fg;
  }

  /** 构建精雕倒角雪瓷白石纪念界墙段（阶梯基座 + 凹陷浮雕墙板 + 淡金嵌边 + 锐利哥特小方尖塔柱顶） */
  function buildLowMemorialWallSegment(xStart, xEnd, zPos, { pierStep = 3.2 } = {}) {
    const segGroup = new THREE.Group();
    const span = Math.abs(xEnd - xStart);
    const cx = (xStart + xEnd) * 0.5;
    segGroup.position.set(cx, 0, zPos);

    const wallSh = H.createContactShadowDecal(tracker, {
      w: span + 0.55,
      d: 0.92,
      opacity: 0.20,
      y: 0.010,
      color: 0x1b303a,
      shape: 'oval',
    });
    segGroup.add(wallSh);
    contactShadows.push({ decal: wallSh, baseOp: 0.20 });

    // 两级倒角石础 + 砌石墙身 + 凹陷石雕壁板 + 淡金饰线 + 倒角大理石压顶
    const basePlinth = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, span + 0.10, 0.16, 0.52, 0.025), sharedMats.marbleShade);
    basePlinth.position.y = 0.08;
    basePlinth.receiveShadow = true;

    const wallBody = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, span - 0.06, 0.52, 0.36, 0.022), sharedMats.carvedStone);
    wallBody.position.y = 0.42;
    wallBody.castShadow = true;
    wallBody.receiveShadow = true;

    const recessPanel = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, Math.max(0.4, span - 0.65), 0.26, 0.40, 0.014), sharedMats.marbleShade);
    recessPanel.position.y = 0.41;

    const goldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span - 0.02, 0.032, 0.40)), sharedMats.goldTrim);
    goldFillet.position.y = 0.635;

    const coping = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, span + 0.16, 0.11, 0.50, 0.024), sharedMats.marbleTrim);
    coping.position.y = 0.725;
    coping.castShadow = true;
    coping.receiveShadow = true;

    segGroup.add(basePlinth, wallBody, recessPanel, goldFillet, coping);

    // 沿墙精雕石墩（阶梯柱础 + 倒角柱身 + 淡金颈环 + 锐利哥特小方尖塔）
    const pierCount = Math.max(2, Math.round(span / pierStep) + 1);
    const pierBaseGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.56, 0.18, 0.60, 0.024);
    const pierGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.46, 0.80, 0.50, 0.024);
    const pierCapGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.58, 0.12, 0.62, 0.022);
    const pierRingGeo = tracker.geo(new THREE.BoxGeometry(0.50, 0.036, 0.54));

    for (let i = 0; i < pierCount; i++) {
      const t = pierCount === 1 ? 0.5 : i / (pierCount - 1);
      const px = (t - 0.5) * span;
      const pBase = new THREE.Mesh(pierBaseGeo, sharedMats.marbleShade);
      pBase.position.set(px, 0.09, 0);
      const pier = new THREE.Mesh(pierGeo, sharedMats.carvedStone);
      pier.position.set(px, 0.54, 0);
      pier.castShadow = true;
      const ring = new THREE.Mesh(pierRingGeo, sharedMats.goldTrim);
      ring.position.set(px, 0.90, 0);
      const cap = new THREE.Mesh(pierCapGeo, sharedMats.marbleTrim);
      cap.position.set(px, 1.00, 0);
      const fin = buildGothicObeliskFinial(1.0, 0.95, 1.0);
      fin.position.set(px, 1.06, 0);
      segGroup.add(pBase, pier, ring, cap, fin);
    }

    midGroup.add(segGroup);
  }

  // 西翼白石围墙（同步左拱门西移至 x = -13.0, z = -4.6，东段与祈愿丝带架 -6.35 保持 >= 1.5m 净空！）
  buildLowMemorialWallSegment(-16.8, -14.65, -4.6, { pierStep: 2.1 });
  buildLowMemorialWallSegment(-11.35, -7.85, -4.6, { pierStep: 2.2 });
  // 东翼白石围墙（让位于东迁至 14.15 的刻名碑与 15.35 的右拱门）
  buildLowMemorialWallSegment(16.75, 18.2, -4.05, { pierStep: 1.5 });

  /**
   * 2.2 左右两座真哥特精雕雪瓷石拱门：
   *   - 左拱门西移至 (-13.0, -4.6)，与毕业生石碑 (-8.7, -1.85) 及红枫彻底错开视轴！
   *   - 双层倒角拱券线脚 + 13 块明暗微调径向拱券石块（Voussoirs）+ 拱顶镂空哥特花饰 + 雕花拱心石 + 锐利哥特小方尖塔！
   */
  const archSpecs = [
    { x: -13.0, z: -4.6, ry: 0.14, width: 2.42, height: 3.92, frameWidth: 0.32, depth: 0.46, tracery: false },
    { x: 15.35, z: -4.05, ry: -0.08, width: 2.28, height: 3.72, frameWidth: 0.28, depth: 0.42, tracery: false },
  ];
  const keystoneGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.34, 0.54, 0.62, 0.024);
  const voussoirMats = [sharedMats.marbleTrim, sharedMats.carvedStone, sharedMats.marbleShade];

  for (let i = 0; i < archSpecs.length; i++) {
    const as = archSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: as.width,
      height: as.height,
      frameWidth: as.frameWidth,
      depth: as.depth,
      springRatio: 0.60,
      color: 0xf1f6fd,
      accentColor: 0xe3bf68,
      tracery: Boolean(as.tracery),
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    arch.position.set(as.x, 0, as.z);
    arch.rotation.y = as.ry;

    const innerHalfW = as.width * 0.5;
    const outerHalfW = innerHalfW + as.frameWidth;
    const midHalfW = innerHalfW + as.frameWidth * 0.5;
    const springY = as.height * 0.60;
    const apexY = as.height;
    const outerRise = apexY - springY;
    const innerApexY = apexY - as.frameWidth * 1.15;
    const innerRise = innerApexY - springY;

    // 柔和接地阴影
    const aSh = H.createContactShadowDecal(tracker, {
      w: as.width + 1.25,
      d: 1.20,
      opacity: 0.22,
      y: 0.010,
      color: 0x1b303a,
      shape: 'oval',
    });
    arch.add(aSh);
    contactShadows.push({ decal: aSh, baseOp: 0.22 });

    // 双层倒角外拱券滴水檐线脚（Hood Molding）+ 内圈淡金棱线，雕出深邃哥特石刻折面！
    const hoodInW = outerHalfW - 0.02;
    const hoodOutW = outerHalfW + 0.14;
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(-hoodOutW, springY - 0.08);
    hoodShape.quadraticCurveTo(-hoodOutW, springY + (outerRise + 0.14) * 0.62, 0, apexY + 0.16);
    hoodShape.quadraticCurveTo(hoodOutW, springY + (outerRise + 0.14) * 0.62, hoodOutW, springY - 0.08);
    hoodShape.lineTo(hoodInW, springY - 0.08);
    hoodShape.quadraticCurveTo(hoodInW, springY + outerRise * 0.62, 0, apexY - 0.02);
    hoodShape.quadraticCurveTo(-hoodInW, springY + outerRise * 0.62, -hoodInW, springY - 0.08);
    hoodShape.closePath();
    const hoodDepth = as.depth + 0.14;
    const hoodGeo = tracker.geo(new THREE.ExtrudeGeometry(hoodShape, {
      depth: hoodDepth,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.022,
      bevelSegments: 2,
      curveSegments: 20,
    }));
    hoodGeo.translate(0, 0, -hoodDepth * 0.5);
    const hoodMesh = new THREE.Mesh(hoodGeo, sharedMats.marbleTrim);
    hoodMesh.castShadow = true;
    arch.add(hoodMesh);

    // 13 块明暗微调径向倒角拱券石块（Voussoirs：左右各 6 块对称契石 + 拱顶中心雕花拱心石）
    const voussoirGeo = createBeveledStoneBoxGeo(THREE, tracker, as.frameWidth * 1.18, 0.22, as.depth + 0.11, 0.020);
    for (const side of [-1, 1]) {
      const archCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(side * midHalfW, springY + 0.06, 0),
        new THREE.Vector3(side * midHalfW, springY + outerRise * 0.62, 0),
        new THREE.Vector3(0, (apexY + innerApexY) * 0.5, 0)
      );
      const countPerSide = 6;
      for (let v = 0; v < countPerSide; v++) {
        const t = (v + 0.45) / (countPerSide + 0.55);
        const pt = archCurve.getPoint(t);
        const tang = archCurve.getTangent(t);
        // 让石块径向垂直于拱券切线，左右交替明暗呈现真正砌石块感
        const vMat = voussoirMats[(v + (side > 0 ? 1 : 0)) % voussoirMats.length];
        const vMesh = new THREE.Mesh(voussoirGeo, vMat);
        vMesh.position.copy(pt);
        vMesh.rotation.z = Math.atan2(tang.y, tang.x) - Math.PI * 0.5;
        // 偶数石块略厚形成经典哥特交错契石浮雕层次
        const altScale = v % 2 === 0 ? 1.06 : 0.96;
        vMesh.scale.set(altScale, 0.94, v % 2 === 0 ? 1.04 : 0.96);
        vMesh.castShadow = true;
        arch.add(vMesh);
      }
    }

    // 拱顶上部内切真哥特四叶玫瑰花窗（外环上缘与两侧精准内切咬合尖拱内顶，0.06m 粗壮雕花石肋严丝合缝贴拱，下半保持完全通透礼仪门洞！）
    const traceryRibR = 0.060;
    const roseR = Math.min(innerHalfW * 0.45, innerRise * 0.44);
    const roseY = innerApexY - roseR - 0.022;
    const roseOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(roseR, traceryRibR, 10, 28)), sharedMats.marbleTrim);
    roseOuter.position.set(0, roseY, 0);
    roseOuter.castShadow = true;
    const roseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(roseR - 0.048, 0.015, 7, 24)), sharedMats.goldTrim);
    roseGold.position.set(0, roseY, 0);
    const roseBoss = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.074, 0.11, 8)), sharedMats.marbleTrim);
    roseBoss.rotation.x = Math.PI * 0.5;
    roseBoss.position.set(0, roseY, 0);
    const roseBossGold = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.046, 0)), sharedMats.goldTrim);
    roseBossGold.position.set(0, roseY, 0.056);
    arch.add(roseOuter, roseGold, roseBoss, roseBossGold);

    const cuspR = roseR * 0.36;
    const cuspOff = roseR * 0.44;
    const cuspGeo = tracker.geo(new THREE.TorusGeometry(cuspR, traceryRibR * 0.72, 8, 18));
    for (let c = 0; c < 4; c++) {
      const ca = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
      const cusp = new THREE.Mesh(cuspGeo, sharedMats.carvedStone);
      cusp.position.set(Math.cos(ca) * cuspOff, roseY + Math.sin(ca) * cuspOff, 0);
      cusp.castShadow = true;
      arch.add(cusp);
    }

    // 粗壮贴拱哥特子拱与承托石肋（精准咬合左右内拱壁与玫瑰外环，彻底告别牙签捕梦网！）
    const innerArchAt = (side, t) => {
      const omt = 1 - t;
      const ix = side * innerHalfW * (1 - t * t);
      const iy = springY + innerRise * (2 * omt * t * 0.62 + t * t);
      return new THREE.Vector3(ix, iy, 0);
    };
    for (const side of [-1, 1]) {
      // 下承托尖拱肋：由起券柱头内壁平滑拱起，稳稳承托玫瑰外环下沿与中心汇合点
      const lowerRibCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * (innerHalfW + 0.04), springY + 0.02, 0),
        new THREE.Vector3(side * innerHalfW * 0.66, springY + innerRise * 0.16, 0),
        new THREE.Vector3(side * roseR * 0.86, roseY - roseR * 0.52, 0),
        new THREE.Vector3(0, roseY - roseR * 0.96, 0),
      ]);
      const lowerRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lowerRibCurve, 16, traceryRibR, 8, false)), sharedMats.marbleTrim);
      lowerRib.castShadow = true;

      // 侧向拱肩咬合石肋：直连玫瑰环腰部与内尖拱斜壁，填实拱肩结构受力感
      const wallAnchor = innerArchAt(side, 0.58);
      wallAnchor.x += side * 0.03;
      const spandrelRibCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * roseR * 0.96, roseY - roseR * 0.12, 0),
        new THREE.Vector3(side * (roseR * 0.96 + (innerHalfW * 0.82 - roseR * 0.96) * 0.5), roseY - roseR * 0.02, 0),
        wallAnchor,
      ]);
      const spRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spandrelRibCurve, 10, traceryRibR * 0.92, 8, false)), sharedMats.carvedStone);
      spRib.castShadow = true;

      // 拱肩下部竖向小承柱肋（与下承托肋共同围合经典哥特三角透窗）
      const jambAnchor = innerArchAt(side, 0.28);
      jambAnchor.x += side * 0.03;
      const strutCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * innerHalfW * 0.68, springY + innerRise * 0.16, 0),
        new THREE.Vector3(side * innerHalfW * 0.86, springY + innerRise * 0.25, 0),
        jambAnchor,
      ]);
      const strutRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strutCurve, 8, traceryRibR * 0.84, 7, false)), sharedMats.carvedStone);
      arch.add(lowerRib, spRib, strutRib);
    }

    // 左右阶梯方石柱础 + 附壁簇柱 + 雕花柱头 + 淡金双腰环 + 锐利哥特小方尖塔肩饰
    const shaftGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.064, springY - 0.32, 10));
    const colBaseGeo = createBeveledStoneBoxGeo(THREE, tracker, as.frameWidth + 0.26, 0.24, as.depth + 0.22, 0.025);
    const colBase2Geo = createBeveledStoneBoxGeo(THREE, tracker, as.frameWidth + 0.14, 0.16, as.depth + 0.14, 0.02);
    const capBlockGeo = createBeveledStoneBoxGeo(THREE, tracker, as.frameWidth + 0.24, 0.16, as.depth + 0.22, 0.022);
    const goldBandGeo = tracker.geo(new THREE.BoxGeometry(as.frameWidth + 0.18, 0.042, as.depth + 0.16));

    for (const side of [-1, 1]) {
      const cx = side * midHalfW;
      const b1 = new THREE.Mesh(colBaseGeo, sharedMats.marbleShade);
      b1.position.set(cx, 0.12, 0);
      const b2 = new THREE.Mesh(colBase2Geo, sharedMats.carvedStone);
      b2.position.set(cx, 0.30, 0);
      const cap = new THREE.Mesh(capBlockGeo, sharedMats.marbleTrim);
      cap.position.set(cx, springY, 0);
      const gBand = new THREE.Mesh(goldBandGeo, sharedMats.goldTrim);
      gBand.position.set(cx, springY - 0.11, 0);
      const gBandLow = new THREE.Mesh(goldBandGeo, sharedMats.goldTrim);
      gBandLow.position.set(cx, 0.40, 0);
      arch.add(b1, b2, cap, gBand, gBandLow);

      // 每侧柱身前后双附壁细柱（簇柱立体层次）
      for (const zOff of [-as.depth * 0.46, as.depth * 0.46]) {
        const shaft = new THREE.Mesh(shaftGeo, sharedMats.marbleTrim);
        shaft.position.set(cx, 0.36 + (springY - 0.32) * 0.5, zOff);
        arch.add(shaft);
      }

      // 柱顶两侧锐利哥特小方尖塔（四棱锥+倒角方基座+鎏金颈环+金球顶，告别圆鼓大蒜头！）
      const pinX = side * (innerHalfW + as.frameWidth * 0.84);
      const pinBase = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.28, 0.42, 0.30, 0.02), sharedMats.carvedStone);
      pinBase.position.set(pinX, springY + 0.28, 0);
      const pinSpire = buildGothicObeliskFinial(1.12, 1.38, 1.12);
      pinSpire.position.set(pinX, springY + 0.49, 0);
      arch.add(pinBase, pinSpire);
    }

    // 凸起雕花拱心石（Keystone）+ 皇家蓝/淡金浮雕徽章 + 锐利哥特拱顶方尖塔
    const keystone = new THREE.Mesh(keystoneGeo, sharedMats.marbleTrim);
    keystone.position.set(0, apexY - 0.01, 0);
    const keyShield = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.20, 0.24, 0.05, 0.012), sharedMats.royalInlay);
    keyShield.position.set(0, apexY + 0.01, as.depth * 0.56);
    const keyEmblem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.092, 0)), sharedMats.goldTrim);
    keyEmblem.scale.set(0.85, 1.35, 0.55);
    keyEmblem.position.set(0, apexY + 0.01, as.depth * 0.62);
    const keyCrown = buildGothicObeliskFinial(1.06, 1.24, 1.06);
    keyCrown.position.set(0, apexY + 0.25, 0);
    arch.add(keystone, keyShield, keyEmblem, keyCrown);

    midGroup.add(arch);
    gothicArches.push(arch);
  }

  // 2.3 木桥西/东桥头收窄齐栏白石门槛踏步（已移除与三姐妹碑阶穿模的冗余双路缘桩，踏步宽严格齐平桥栏 2.24m！）
  const bridgeStepGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.38, 0.052, 2.24, 0.012);
  const bridgeStepTrimGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.40, 0.022, 2.28, 0.008);
  for (const bx of [3.92, 10.28]) {
    const stepG = new THREE.Group();
    stepG.position.set(bx, 0, 0);
    const slab = new THREE.Mesh(bridgeStepGeo, sharedMats.marbleShade);
    slab.position.y = 0.026;
    slab.receiveShadow = true;
    const trim = new THREE.Mesh(bridgeStepTrimGeo, sharedMats.carvedStone);
    trim.position.y = 0.054;
    const stepSh = H.createContactShadowDecal(tracker, {
      w: 0.54,
      d: 2.38,
      opacity: 0.16,
      y: 0.009,
      color: 0x1b303a,
      shape: 'oval',
    });
    stepG.add(slab, trim, stepSh);
    contactShadows.push({ decal: stepSh, baseOp: 0.16 });
    midGroup.add(stepG);
  }

  // ==========================================================================
  // 三、雨天积水反光镜滩（仅 rainIntensity >= 0.05 显现，晴天严格 visible=false & opacity=0 且远离青石踏步！）
  // ==========================================================================
  const puddleSpecs = [
    { x: -7.55, z: 1.55, rx: 0.85, rz: 0.48, ry: 0.22, color: 0x8bb9e6, opacity: 0.54, seed: 109 },
    { x: 0.85,  z: 1.95, rx: 0.90, rz: 0.50, ry: -0.16, color: 0x88b6e4, opacity: 0.56, seed: 223 },
    { x: 12.65, z: 2.10, rx: 0.84, rz: 0.48, ry: 0.28, color: 0x85b3e2, opacity: 0.52, seed: 331 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.color,
      opacity: ps.opacity,
      seed: ps.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.021,
    });
    puddle.name = `memorial_wet_puddle_${i}`;
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    // 默认晴朗天气彻底隐去，杜绝晴天黄昏泥褐水渍！
    puddle.visible = false;
    if (puddle.material) puddle.material.opacity = 0;
    midGroup.add(puddle);
    wetPuddles.push({
      puddle,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      baseOpacity: ps.opacity,
      cosR: Math.cos(-ps.ry),
      sinR: Math.sin(-ps.ry),
      lastStepTime: -10,
    });
  }

  // ==========================================================================
  // 四、克制柔和的接地 AO 阴影（全面移除脏黑块状假阴影，严格对齐新坐标！）
  // ==========================================================================
  const shadowColor = 0x1b303a;
  const shadowSpecs = [
    // C 位三姐妹并肩之树石台基座 & 铭牌石座（贴合边缘，柔和不发黑）
    { x: -2.0, z: -3.4, w: 5.95, d: 5.95, op: 0.20, y: 0.010, shape: 'oval' },
    { x: -2.0, z: -1.84, w: 1.85, d: 1.12, op: 0.18, y: 0.011, shape: 'oval' },
    // 毕业生雪花石膏石碑 & 岔路古木路标 & 精雕石供奉钵 & 3 处苔石界石簇
    { x: -8.7, z: -1.85, w: 1.68, d: 0.96, op: 0.21, y: 0.011, shape: 'oval', ry: 0.16 },
    { x: -12.35, z: 1.65, w: 0.84, d: 0.84, op: 0.20, y: 0.011, shape: 'oval' },
    { x: -4.15, z: 2.30, w: 1.04, d: 1.04, op: 0.19, y: 0.010, shape: 'oval' },
    { x: -5.35, z: -1.65, w: 0.92, d: 0.82, op: 0.17, y: 0.010, shape: 'oval' },
    { x: 3.1, z: -2.55, w: 0.92, d: 0.82, op: 0.17, y: 0.010, shape: 'oval' },
    { x: 13.2, z: -2.45, w: 0.92, d: 0.82, op: 0.17, y: 0.010, shape: 'oval' },
    // 两张基底木长椅（已右移至 1.65 与 15.15）
    { x: 1.65, z: -2.25, w: 1.92, d: 0.96, op: 0.19, y: 0.010, shape: 'oval', ry: -0.24 },
    { x: 15.15, z: -1.75, w: 1.92, d: 0.96, op: 0.19, y: 0.010, shape: 'oval', ry: -0.42 },
    // 木桥西/东四隅雕灯桥墩
    { x: 4.05, z: -1.24, w: 0.78, d: 0.78, op: 0.18, y: 0.011, shape: 'oval' },
    { x: 4.05, z: 1.24, w: 0.78, d: 0.78, op: 0.18, y: 0.011, shape: 'oval' },
    { x: 10.15, z: -1.24, w: 0.78, d: 0.78, op: 0.18, y: 0.011, shape: 'oval' },
    { x: 10.15, z: 1.24, w: 0.78, d: 0.78, op: 0.18, y: 0.011, shape: 'oval' },
    // 三座连通出口门柱基座
    { x: -17.8, z: -2.58, w: 0.88, d: 0.88, op: 0.18, y: 0.010, shape: 'oval' },
    { x: -17.8, z: -0.22, w: 0.88, d: 0.88, op: 0.18, y: 0.010, shape: 'oval' },
    { x: -17.85, z: 0.22, w: 1.05, d: 1.05, op: 0.19, y: 0.010, shape: 'oval' },
    { x: -17.85, z: 2.78, w: 1.05, d: 1.05, op: 0.19, y: 0.010, shape: 'oval' },
    { x: 17.9, z: -1.10, w: 1.25, d: 1.25, op: 0.20, y: 0.010, shape: 'oval' },
    { x: 17.9, z: 1.70, w: 1.25, d: 1.25, op: 0.20, y: 0.010, shape: 'oval' },
    // 平地段中景树干基座（紧贴树根，与 R6 新树位 100% 同步！）
    { x: -8.5, z: -6.2, w: 1.95, d: 1.95, op: 0.20, y: 0.010, shape: 'oval' },
    { x: 3.4, z: -5.2, w: 1.90, d: 1.90, op: 0.19, y: 0.010, shape: 'oval' },
    { x: -15.4, z: -3.2, w: 1.76, d: 1.76, op: 0.19, y: 0.010, shape: 'oval' },
    { x: 18.4, z: -4.6, w: 1.85, d: 1.85, op: 0.19, y: 0.010, shape: 'oval' },
    { x: -15.6, z: 3.5, w: 1.68, d: 1.68, op: 0.18, y: 0.010, shape: 'oval' },
    { x: 16.8, z: 3.6, w: 1.72, d: 1.72, op: 0.18, y: 0.010, shape: 'oval' },
  ];

  for (let i = 0; i < shadowSpecs.length; i++) {
    const s = shadowSpecs[i];
    const decal = H.createContactShadowDecal(tracker, {
      w: s.w,
      d: s.d,
      opacity: s.op,
      y: s.y,
      color: shadowColor,
      shape: s.shape,
    });
    decal.position.x = s.x;
    decal.position.z = s.z;
    if (s.ry) decal.rotation.y = s.ry;
    midGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // 4.2 希尔维亚靴底紧贴柔羽椭圆接地阴影（紧锁靴底下方 y=0.038，opacity 严控 0.28–0.32，彻底告别浮脚感！）
  const heroBootShadowMat = (() => {
    const c = makeSafeCanvas(128, 128);
    let tex = null;
    if (c) {
      const ctx2 = c.getContext('2d');
      if (ctx2) {
        ctx2.clearRect(0, 0, 128, 128);
        const g = ctx2.createRadialGradient(64, 64, 4, 64, 64, 60);
        g.addColorStop(0.0, 'rgba(14, 24, 48, 1.0)');
        g.addColorStop(0.42, 'rgba(16, 28, 54, 0.72)');
        g.addColorStop(0.75, 'rgba(18, 32, 60, 0.24)');
        g.addColorStop(1.0, 'rgba(18, 32, 60, 0.0)');
        ctx2.fillStyle = g;
        ctx2.fillRect(0, 0, 128, 128);
        tex = new THREE.CanvasTexture(c);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        tracker.tex(tex);
      }
    }
    return tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x0f1c34,
      ...(tex ? { map: tex } : {}),
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
  })();
  const heroBootShadowGeo = tracker.geo(new THREE.PlaneGeometry(0.86, 0.34));
  heroBootShadowGeo.rotateX(-Math.PI * 0.5);
  const heroBootShadowMesh = new THREE.Mesh(heroBootShadowGeo, heroBootShadowMat);
  heroBootShadowMesh.position.set(-0.6, 0.038, 0.57);
  heroBootShadowMesh.renderOrder = 3;
  midGroup.add(heroBootShadowMesh);

  // ==========================================================================
  // 五、每帧动态联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.7;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.25;

    // 1. 前景银桦碎叶冠团与绣球灌丛随微风柔和摇曳
    const windGain = 0.65 + wind * 1.35;
    for (let i = 0; i < swayNodes.length; i++) {
      const sn = swayNodes[i];
      sn.group.rotation.z = Math.sin(safeElapsed * sn.speed + sn.phase) * sn.amp * windGain;
      sn.group.rotation.x = Math.cos(safeElapsed * sn.speed * 0.78 + sn.phase) * sn.amp * 0.45 * windGain;
    }

    // 2. 中景哥特白石拱门更新
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
    }

    // 3. 雨天反光镜滩：晴天 (rainIntensity < 0.05) 严格隐藏零泥斑，降雨时渐显并响应主角踏水涟漪
    const rain = typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
    const isWet = rain >= 0.05;
    const wetAlpha = isWet ? Math.min(1, (rain - 0.05) / 0.35) : 0;
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      if (!isWet) {
        wp.puddle.visible = false;
        if (wp.puddle.material) wp.puddle.material.opacity = 0;
        continue;
      }
      wp.puddle.visible = true;
      wp.puddle.update(safeElapsed, env);
      if (wp.puddle.material) wp.puddle.material.opacity = wp.baseOpacity * wetAlpha;
      if (playerMoved && safeElapsed - wp.lastStepTime > 0.34) {
        const dx = env.playerX - wp.x;
        const dz = env.playerZ - wp.z;
        const lx = dx * wp.cosR - dz * wp.sinR;
        const lz = dx * wp.sinR + dz * wp.cosR;
        const normSq = (lx * lx) / (wp.rx * wp.rx) + (lz * lz) / (wp.rz * wp.rz);
        if (normSq < 0.88) {
          wp.puddle.triggerRipple(lx, lz);
          wp.lastStepTime = safeElapsed;
        }
      }
    }
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
      heroBootShadowMesh.position.set(env.playerX, 0.038, env.playerZ + 0.02);
    }

    // 4. 细腻接触 AO 阴影随昼夜亮度自然微调 + 紧致靴底柔羽阴影（严格保持 0.28–0.32）
    const shadowScale = 0.78 + 0.18 * sunF + 0.06 * duskF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
    heroBootShadowMat.opacity = Math.max(0.28, Math.min(0.32, 0.29 + sunF * 0.02 + duskF * 0.01));
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}
