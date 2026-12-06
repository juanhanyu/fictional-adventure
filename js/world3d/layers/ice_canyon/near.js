/**
 * js/world3d/layers/ice_canyon/near.js
 * 赫兰防线 · 冰封峡谷（ice_canyon）— 前景锯齿冰棱框景、中景解积木化与镜面坚冰层
 *
 * 严格规范：
 *   - 零 import 语句；统一通过 enhanceNear(THREE, ctx, built) 注入依赖
 *   - 零新增 PointLight；严禁把共享 worldTex 贴图塞入 tracker.tex()
 *   - R2 前景电影级锯齿冰棱拱门与风雪框景（z > walkBounds.maxZ + 0.55，严守中央视野与 4 机位零遮挡）
 *   - 可逆掩隐原场景 6 处单调圆球前景雪堆（dispose() 100% 复原），替换为棱角覆雪寒岩与透明碎冰棱
 *   - R3 中景哨塔/左右关口/掩体斜角冰石尖拱（H.createExtrudedGothicArch）+ PBR 冰石压层 + 赫兰垂旗 + 覆雪寒松
 *   - R4 4 处镜面坚冰滩（H.createWetPuddleMirror + 定制裂纹薄冰 CanvasTexture 叠片，联动踏冰微光）+ 全量接触阴影
 *   - R7 峡谷天隙斜射极寒钻石冰尘光柱（H.createSunbeamDustMotes + VolumetricShaft）+ 横向流雪薄雾
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clonePbrTex(THREE, tracker, srcTex, rx = 1, ry = 1) {
  if (!srcTex || typeof srcTex.clone !== 'function') return null;
  const cloned = srcTex.clone();
  cloned.wrapS = THREE.RepeatWrapping;
  cloned.wrapT = THREE.RepeatWrapping;
  cloned.repeat.set(Math.max(0.01, rx), Math.max(0.01, ry));
  cloned.needsUpdate = true;
  return tracker.tex(cloned);
}

/**
 * 构建层理冰川玄岩/蓝冰棱柱几何体（底部宽实扎地，具水平地质断层与自然棱面）
 */
function createJaggedIcePillarGeo(THREE, tracker, radiusTop, radiusBot, height, seed) {
  const geo = tracker.geo(new THREE.CylinderGeometry(radiusTop, radiusBot, height, 8, 9));
  const pos = geo.attributes.position;
  const rng = makeSeededRng(seed);
  const tiltX = (rng() - 0.5) * 0.14;
  const tiltZ = (rng() - 0.5) * 0.10;
  const strataN = 4.0 + Math.floor(rng() * 2.0);

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const yn = (y + height * 0.5) / height;
    const ang = Math.atan2(z, x);
    const strata = Math.floor(yn * strataN) / strataN;
    const facet = 1.0 + 0.19 * Math.sin(ang * 3.0 + seed) + 0.12 * Math.cos(ang * 5.0 - strata * 5.0);
    const taper = 1.0 - strata * 0.15 + Math.sin(yn * Math.PI * strataN * 2.0 + seed * 0.7) * 0.055;
    x = x * facet * taper + yn * height * tiltX;
    z = z * facet * taper * 0.84 + yn * height * tiltZ;
    if (yn > 0.90) {
      y += Math.sin(ang * 2.0 + seed) * height * 0.06;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * P0-4：光滑细分 PBR 冰川巨砾（高细分 Icosahedron + 柔和自然岩面起伏，绝非粗三角饼！）
 */
function createSculptedBoulderGeo(THREE, tracker, rx, ry, rz, seed) {
  const geo = tracker.geo(new THREE.IcosahedronGeometry(1.0, 2));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const h1 = Math.sin(vx * 3.4 + seed) * Math.cos(vz * 3.1 - seed * 0.7);
    const h2 = Math.sin((vx + vy) * 5.2 + seed * 1.9) * 0.5;
    const disp = 1.0 + h1 * 0.14 + h2 * 0.07;
    // 底部略微压平扎实贴地，顶面柔和隆起
    const flatBottom = vy < -0.35 ? -0.35 + (vy + 0.35) * 0.35 : vy;
    pos.setXYZ(i, vx * rx * disp, flatBottom * ry * disp, vz * rz * disp);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * P0-4：六棱切面水晶冰晶棱柱（规则六棱身 + 锋利不对称六面锥尖，彻底取代五面派对帽圆锥！）
 */
function createFacetedCrystalShardGeo(THREE, tracker, radius, height, seed) {
  const geo = tracker.geo(new THREE.CylinderGeometry(radius * 0.04, radius, height, 6, 5));
  geo.translate(0, height * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const yn = Math.max(0, Math.min(1, y / Math.max(0.01, height)));
    const ang = Math.atan2(z, x);
    // 0..0.68 保持笔直晶柱与微扩肩棱，0.68..1.0 锐利收束为六面钻石晶尖
    const profile = yn < 0.68
      ? (0.86 + Math.sin((yn / 0.68) * Math.PI * 0.65) * 0.20)
      : Math.max(0.02, 1.02 * (1.0 - (yn - 0.68) / 0.32));
    const asym = 1.0 + 0.14 * Math.sin(ang * 2.0 + seed) + 0.08 * Math.cos(ang * 3.0 - seed);
    x *= profile * asym;
    z *= profile * asym;
    if (yn > 0.94) y += Math.sin(seed * 2.3) * height * 0.05;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * P0-4：有机变径融水垂挂冰凌（LatheGeometry 14 节自然水滴纹与微弯尖锥，彻底取代雷同纸圆锥！）
 */
function createOrganicIcicleGeo(THREE, tracker, maxR, len, seed) {
  const pts = [];
  const steps = 13;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = 顶根融合处, 1 = 锐利针尖
    let r;
    if (t === 0) {
      r = maxR * 1.32;
    } else if (t < 0.18) {
      r = maxR * (1.32 - (t / 0.18) * 0.42);
    } else if (t < 0.94) {
      const u = (t - 0.18) / 0.76;
      const taper = Math.pow(1.0 - u, 1.15);
      const dripRipple = 1.0 + 0.16 * Math.sin(u * Math.PI * 5.0 + seed) + 0.08 * Math.cos(u * Math.PI * 9.0 + seed * 1.7);
      r = Math.max(0.004, maxR * 0.90 * taper * dripRipple);
    } else {
      r = 0.002;
    }
    pts.push(new THREE.Vector2(r, -t * len));
  }
  const geo = tracker.geo(new THREE.LatheGeometry(pts, 10));
  const pos = geo.attributes.position;
  const bendX = Math.sin(seed * 1.9) * maxR * 0.25;
  const bendZ = Math.cos(seed * 2.7) * maxR * 0.22;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const t = Math.min(1, Math.max(0, -py / Math.max(0.01, len)));
    pos.setX(i, pos.getX(i) + bendX * t * t);
    pos.setZ(i, pos.getZ(i) + bendZ * t * t);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * P0-4：层理悬挑冰岩楔板（供前景冰拱肩部叠砌使用，彻底告别光滑白管“牙膏条”！）
 */
function createCantileverIceSlabGeo(THREE, tracker, lenX, thickY, depthZ, seed) {
  const geo = tracker.geo(new THREE.BoxGeometry(lenX, thickY, depthZ, 6, 3, 3));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const xn = (x / Math.max(0.01, lenX)) + 0.5; // 0..1 沿悬挑延伸方向收薄
    const taperY = 1.0 - xn * 0.36;
    const taperZ = 1.0 - xn * 0.28;
    const strata = Math.sin(xn * 9.0 + seed) * 0.07 + Math.cos(z * 5.0 - seed) * 0.05;
    y = y * taperY + strata * thickY;
    z = z * taperZ + Math.sin(xn * 6.0 + y * 4.0 + seed) * 0.06 * depthZ;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * P1-3：覆雪极北云杉内枝羽状松针贴图（供增密中景 snowPine 树冠核心，杜绝光秃褐枝骨架！）
 */
function createFrostSpruceBoughTex(THREE, tracker) {
  const w = 256;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(77419);

  ctx.clearRect(0, 0, w, h);

  // 中心云杉主枝干暗色阴影基
  ctx.strokeStyle = 'rgba(42, 62, 68, 0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.92);
  ctx.lineTo(w * 0.5, h * 0.12);
  ctx.stroke();

  // 丰茂羽状松针团（深苍绿底层 + 寒雾青绿中层 + 厚润积雪顶层）
  for (let layer = 0; layer < 3; layer++) {
    const count = layer === 0 ? 150 : layer === 1 ? 130 : 105;
    for (let i = 0; i < count; i++) {
      const fracY = 0.10 + rng() * 0.78;
      const spread = (0.14 + Math.pow(fracY, 0.78) * 0.34) * w;
      const side = rng() > 0.5 ? 1 : -1;
      const bx = w * 0.5 + side * Math.pow(rng(), 0.7) * spread;
      const by = fracY * h + (rng() - 0.5) * 14;
      const ang = (side > 0 ? -0.45 : Math.PI + 0.45) + (rng() - 0.5) * 0.75;
      const nLen = 14 + rng() * 22;

      if (layer === 0) {
        ctx.strokeStyle = `rgba(34, 68, 76, ${(0.72 + rng() * 0.24).toFixed(2)})`;
        ctx.lineWidth = 3.2;
      } else if (layer === 1) {
        ctx.strokeStyle = `rgba(64, 114, 126, ${(0.74 + rng() * 0.22).toFixed(2)})`;
        ctx.lineWidth = 2.6;
      } else {
        // 上侧蓬松霜雪覆盖
        ctx.strokeStyle = rng() > 0.25
          ? `rgba(232, 246, 255, ${(0.76 + rng() * 0.22).toFixed(2)})`
          : `rgba(186, 224, 248, ${(0.72 + rng() * 0.20).toFixed(2)})`;
        ctx.lineWidth = 3.0;
      }
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(ang) * nLen, by + Math.sin(ang) * nLen - (layer === 2 ? 3 : 0));
      ctx.stroke();
    }
  }

  // 顶部积雪蓬松软团高光
  for (let i = 0; i < 26; i++) {
    const fy = 0.14 + rng() * 0.65;
    const sp = (0.10 + fy * 0.26) * w;
    const px = w * 0.5 + (rng() - 0.5) * 2.0 * sp;
    const py = fy * h - 4;
    const rx = 10 + rng() * 16;
    const ry = 5 + rng() * 8;
    const g = ctx.createRadialGradient(px, py, 1, px, py, rx);
    g.addColorStop(0.0, 'rgba(244, 251, 255, 0.82)');
    g.addColorStop(0.65, 'rgba(208, 236, 255, 0.42)');
    g.addColorStop(1.0, 'rgba(208, 236, 255, 0)');
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 定制 CanvasTexture：镜面坚冰内部放射状冰裂纹 + 霜白微光折边（叠加于 WetPuddleMirror 上）
 */
function createCrackedIceDecalTex(THREE, tracker, seed = 307) {
  const sz = 512;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, sz, sz);
  const cx = sz * 0.5;
  const cy = sz * 0.5;

  // 1. 中心冰面内部折射淡冰蓝透亮底晕
  const baseGrad = ctx.createRadialGradient(cx, cy, sz * 0.05, cx, cy, sz * 0.46);
  baseGrad.addColorStop(0.0, 'rgba(218, 245, 255, 0.32)');
  baseGrad.addColorStop(0.55, 'rgba(130, 206, 252, 0.18)');
  baseGrad.addColorStop(0.84, 'rgba(186, 232, 255, 0.24)');
  baseGrad.addColorStop(1.0, 'rgba(186, 232, 255, 0.0)');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, sz * 0.46, 0, Math.PI * 2);
  ctx.fill();

  // 2. 放射状主冰裂纹 + 二级枝叉裂隙（明暗双线模拟冰层厚度折射）
  const hubCount = 2;
  for (let h = 0; h < hubCount; h++) {
    const hx = cx + (h === 0 ? -0.10 : 0.14) * sz + (rng() - 0.5) * 28;
    const hy = cy + (h === 0 ? 0.06 : -0.08) * sz + (rng() - 0.5) * 28;
    const rays = 6 + Math.floor(rng() * 4);
    for (let r = 0; r < rays; r++) {
      let ang = (r / rays) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      let px = hx;
      let py = hy;
      const segs = 4 + Math.floor(rng() * 4);

      const pts = [[px, py]];
      for (let s = 0; s < segs; s++) {
        ang += (rng() - 0.5) * 0.62;
        const step = 22 + rng() * 34;
        px += Math.cos(ang) * step;
        py += Math.sin(ang) * step;
        pts.push([px, py]);
      }

      // 深冰裂缝底影
      ctx.strokeStyle = 'rgba(14, 52, 96, 0.52)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let k = 0; k < pts.length; k++) {
        if (k === 0) ctx.moveTo(pts[k][0] + 1.4, pts[k][1] + 1.4);
        else ctx.lineTo(pts[k][0] + 1.4, pts[k][1] + 1.4);
      }
      ctx.stroke();

      // 剔透霜白折光裂棱
      ctx.strokeStyle = 'rgba(240, 252, 255, 0.88)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let k = 0; k < pts.length; k++) {
        if (k === 0) ctx.moveTo(pts[k][0], pts[k][1]);
        else ctx.lineTo(pts[k][0], pts[k][1]);
      }
      ctx.stroke();

      // 细小副裂纹
      if (pts.length > 2 && rng() > 0.25) {
        const bp = pts[1 + Math.floor(rng() * (pts.length - 2))];
        const bAng = ang + (rng() > 0.5 ? 0.82 : -0.82);
        const bLen = 18 + rng() * 34;
        ctx.strokeStyle = 'rgba(224, 246, 255, 0.66)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(bp[0], bp[1]);
        ctx.lineTo(bp[0] + Math.cos(bAng) * bLen, bp[1] + Math.sin(bAng) * bLen);
        ctx.stroke();
      }
    }
  }

  // 3. 冰面薄霜边缘与微晶反光点
  for (let i = 0; i < 65; i++) {
    const a = rng() * Math.PI * 2;
    const rad = sz * (0.12 + rng() * 0.34);
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    const r = 1.2 + rng() * 2.8;
    ctx.fillStyle = rng() > 0.3 ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 244, 210, 0.58)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. 圆形有机柔边遮罩
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(cx, cy, sz * 0.14, cx, cy, sz * 0.48);
  mask.addColorStop(0.0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.68, 'rgba(255,255,255,0.92)');
  mask.addColorStop(0.92, 'rgba(255,255,255,0.35)');
  mask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, sz, sz);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 冰封峡谷中前景精修层入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, meta, sceneMeta }
 * @param {object} built - buildScene() 返回对象
 */
export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, texLib, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'ice_canyon_near_layer';

  const rng = makeSeededRng(20261209);
  const walkBounds = (meta && meta.walkBounds) || { minX: -18.5, maxX: 18.5, minZ: -2.5, maxZ: 2.6 };
  const fgStartZ = walkBounds.maxZ + 0.55; // 3.15（严守前景安全线）

  // PBR 贴图安全取用（共享 worldTex/texLib 仅克隆进 tracker 或只读引用，严禁直接销毁共享贴图！）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpCobble = (worldTex && worldTex.bumps && worldTex.bumps.cobble) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;

  const snowPbrMap = clonePbrTex(THREE, tracker, texLib && texLib.snowGround && texLib.snowGround.map, 2.2, 2.2);
  const snowPbrNorm = clonePbrTex(THREE, tracker, texLib && texLib.snowGround && texLib.snowGround.normalMap, 2.2, 2.2);
  const snowPbrRough = clonePbrTex(THREE, tracker, texLib && texLib.snowGround && texLib.snowGround.roughnessMap, 2.2, 2.2);

  const icePbrMap = clonePbrTex(THREE, tracker, texLib && texLib.iceCrystal && texLib.iceCrystal.map, 1.6, 2.0);
  const icePbrNorm = clonePbrTex(THREE, tracker, texLib && texLib.iceCrystal && texLib.iceCrystal.normalMap, 1.6, 2.0);
  const icePbrRough = clonePbrTex(THREE, tracker, texLib && texLib.iceCrystal && texLib.iceCrystal.roughnessMap, 1.6, 2.0);
  const icePbrEmis = clonePbrTex(THREE, tracker, texLib && texLib.iceCrystal && texLib.iceCrystal.emissiveMap, 1.6, 2.0);

  const rockPbrMap = clonePbrTex(THREE, tracker, texLib && texLib.courtyardStone && texLib.courtyardStone.map, 1.8, 1.8);
  const rockPbrNorm = clonePbrTex(THREE, tracker, texLib && texLib.courtyardStone && texLib.courtyardStone.normalMap, 1.8, 1.8);
  const rockPbrRough = clonePbrTex(THREE, tracker, texLib && texLib.courtyardStone && texLib.courtyardStone.roughnessMap, 1.8, 1.8);

  // 明亮通透冰川石材、覆雪岩石与晶透寒冰材质
  const frostStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc8dff4,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.68,
    metalness: 0.06,
  }));

  // P0-4：光滑 PBR 冰川玄岩巨砾材质（取消生硬 flatShading 饼块感，挂载岩石 PBR 法线/粗糙度）
  const darkFrostRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6f8eb3,
    map: rockPbrMap,
    normalMap: rockPbrNorm,
    normalScale: new THREE.Vector2(1.15, 1.15),
    bumpMap: rockPbrNorm ? null : (bumpCobble || bumpAshlar),
    bumpScale: 0.028,
    roughnessMap: rockPbrRough || roughAshlar,
    roughness: 0.78,
    metalness: 0.06,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf2f9ff,
    map: snowPbrMap,
    normalMap: snowPbrNorm,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: snowPbrRough,
    roughness: 0.62,
    metalness: 0.02,
    clearcoat: 0.28,
    clearcoatRoughness: 0.42,
  }));

  const crystalIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xaee9ff,
    map: icePbrMap,
    normalMap: icePbrNorm,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: icePbrRough,
    emissiveMap: icePbrEmis,
    emissive: new THREE.Color(0x1b7ec2),
    emissiveIntensity: 0.34,
    roughness: 0.08,
    metalness: 0.05,
    ior: 1.31,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.86,
    flatShading: true,
  }));

  const clearIcicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdaf6ff,
    map: icePbrMap,
    normalMap: icePbrNorm,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: icePbrRough,
    emissive: new THREE.Color(0x2896d6),
    emissiveIntensity: 0.28,
    roughness: 0.06,
    metalness: 0.04,
    ior: 1.31,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.82,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x223044,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.84,
  }));

  const champagneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6cf92,
    roughness: 0.30,
    metalness: 0.84,
  }));

  // 动画器与状态池
  const maskedFgDrifts = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const treeAnimators = [];
  const dustAnimators = [];
  const nearShafts = [];
  const mistFlowMats = [];
  const icicleSwayers = [];

  /* ==========================================================================
   * 【零】P0-4 可逆掩隐原场景前景基础雪岩组（fgDriftGroup / isBaseFgDrift）
   *       彻底杜绝双层叠加穿模，dispose() 100% 复原
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;
      const isTaggedFg = Boolean(obj.userData && obj.userData.isBaseFgDrift);
      const isLegacyFg = Boolean(
        obj.isMesh &&
        obj.position &&
        obj.position.z >= 2.8 &&
        obj.position.z <= 4.4 &&
        obj.position.y <= 0.65 &&
        obj.geometry &&
        (obj.geometry.type === 'SphereGeometry' || obj.geometry.type === 'CylinderGeometry')
      );
      if (isTaggedFg || isLegacyFg) {
        maskedFgDrifts.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 【一】P0-4 R2 电影级前景层理冰岩拱翼与自然垂挂冰凌群（严格位于 z > 3.15）
   *       彻底告别“光滑白牙膏管 + 6 个雷同纸圆锥”，主视野中央 x ∈ [-5.4, +5.4] 100% 通透
   * ========================================================================== */

  function addForegroundIceArchWing(x, z, sideSign, seedBase, scale = 1.0) {
    // sideSign: -1 左翼（冰棱向右上方内探），+1 右翼（冰棱向左上方内探）
    const wing = new THREE.Group();
    wing.position.set(x, -0.35, z);
    wing.rotation.y = -sideSign * 0.42;
    if (scale !== 1.0) wing.scale.setScalar(scale);

    // 1. 底部厚重层理玄岩与覆雪冰岩柱基（深扎地下，零悬浮）
    const baseRockGeo = createJaggedIcePillarGeo(THREE, tracker, 0.78, 1.32, 2.55, seedBase + 1);
    const baseRock = new THREE.Mesh(baseRockGeo, darkFrostRockMat);
    baseRock.position.set(0, 1.15, 0);
    wing.add(baseRock);

    const sideButtressGeo = createJaggedIcePillarGeo(THREE, tracker, 0.44, 0.86, 3.65, seedBase + 4);
    const sideButtress = new THREE.Mesh(sideButtressGeo, darkFrostRockMat);
    sideButtress.position.set(sideSign * 0.58, 1.72, 0.16);
    sideButtress.rotation.z = -sideSign * 0.10;
    wing.add(sideButtress);

    // 2. 层理冰川主柱（微倾内拢，带伴生结晶六棱冰晶肋）
    const mainPillarGeo = createJaggedIcePillarGeo(THREE, tracker, 0.48, 0.92, 6.25, seedBase + 2);
    const mainPillar = new THREE.Mesh(mainPillarGeo, crystalIceMat);
    mainPillar.position.set(-sideSign * 0.12, 4.18, -0.04);
    mainPillar.rotation.z = sideSign * 0.10;
    wing.add(mainPillar);

    const subCrystal = new THREE.Mesh(
      createFacetedCrystalShardGeo(THREE, tracker, 0.34, 3.45, seedBase + 3),
      crystalIceMat
    );
    subCrystal.position.set(sideSign * 0.42, 0.95, 0.24);
    subCrystal.rotation.set(0.10, seedBase * 0.6, -sideSign * 0.18);
    wing.add(subCrystal);

    // 3. P0-4 层理冰川悬挑拱肩（5 块叠砌斜楔冰岩板 + 自然风蚀覆雪檐，绝无光滑圆管牙膏条！）
    const browGroup = new THREE.Group();
    browGroup.position.set(-sideSign * 0.26, 6.58, -0.06);

    const shelfSteps = [
      { ox:  sideSign * 0.32, oy:  0.54, oz:  0.08, lx: 1.18, ty: 0.48, dz: 0.92, rz: -sideSign * 0.12, isRock: true },
      { ox: -sideSign * 0.26, oy:  0.34, oz:  0.04, lx: 1.16, ty: 0.42, dz: 0.82, rz: -sideSign * 0.18, isRock: false },
      { ox: -sideSign * 0.88, oy:  0.14, oz: -0.02, lx: 1.06, ty: 0.34, dz: 0.72, rz: -sideSign * 0.15, isRock: false },
      { ox: -sideSign * 1.48, oy: -0.05, oz: -0.08, lx: 0.92, ty: 0.26, dz: 0.60, rz: -sideSign * 0.10, isRock: false },
      { ox: -sideSign * 1.98, oy: -0.18, oz: -0.12, lx: 0.68, ty: 0.18, dz: 0.46, rz: -sideSign * 0.06, isRock: false },
    ];
    for (let s = 0; s < shelfSteps.length; s++) {
      const sh = shelfSteps[s];
      const slab = new THREE.Mesh(
        createCantileverIceSlabGeo(THREE, tracker, sh.lx, sh.ty, sh.dz, seedBase + 20 + s * 7),
        sh.isRock ? darkFrostRockMat : crystalIceMat
      );
      slab.position.set(sh.ox, sh.oy, sh.oz);
      slab.rotation.z = sh.rz;
      browGroup.add(slab);

      // 仅在厚实的外侧 3 块悬挑顶面覆自然起伏雪檐
      if (s < 3) {
        const snowShelf = new THREE.Mesh(
          createSculptedBoulderGeo(THREE, tracker, sh.lx * 0.56, 0.16 - s * 0.025, sh.dz * 0.54, seedBase + 60 + s),
          snowCapMat
        );
        snowShelf.position.set(sh.ox, sh.oy + sh.ty * 0.52, sh.oz + 0.02);
        snowShelf.rotation.z = sh.rz * 0.8;
        browGroup.add(snowShelf);
      }

      // 每块冰岩悬挑下方垂挂自然成簇的变径融水冰凌群（LatheGeometry 1 主冰锥 + 2 伴生纤细冰针）
      const mainLen = (1.42 - s * 0.17) * (0.90 + ((seedBase + s * 13) % 5) * 0.06);
      const mainR = (0.115 - s * 0.014);
      const mainIc = new THREE.Mesh(
        createOrganicIcicleGeo(THREE, tracker, mainR, mainLen, seedBase + 100 + s * 11),
        clearIcicleMat
      );
      mainIc.position.set(sh.ox, sh.oy - sh.ty * 0.36, sh.oz);
      mainIc.rotation.z = sideSign * (0.04 + s * 0.01);
      browGroup.add(mainIc);
      icicleSwayers.push({ mesh: mainIc, baseRz: mainIc.rotation.z, phase: seedBase + s * 1.31 });

      for (let sub = 0; sub < 2; sub++) {
        const subSign = sub === 0 ? -1 : 1;
        const subLen = mainLen * (0.44 + sub * 0.22);
        const subR = mainR * (0.58 + sub * 0.14);
        const subIc = new THREE.Mesh(
          createOrganicIcicleGeo(THREE, tracker, subR, subLen, seedBase + 200 + s * 17 + sub * 5),
          clearIcicleMat
        );
        subIc.position.set(
          sh.ox + subSign * (0.14 + s * 0.01),
          sh.oy - sh.ty * 0.32,
          sh.oz + subSign * 0.09
        );
        subIc.rotation.z = sideSign * (0.02 + sub * 0.03);
        browGroup.add(subIc);
        icicleSwayers.push({ mesh: subIc, baseRz: subIc.rotation.z, phase: seedBase + s * 2.1 + sub });
      }
    }
    wing.add(browGroup);

    // 4. 柱脚光滑 PBR 覆雪巨砾与伴生水晶冰簇
    const footBoulder = new THREE.Mesh(
      createSculptedBoulderGeo(THREE, tracker, 1.18, 0.42, 0.84, seedBase + 91),
      darkFrostRockMat
    );
    footBoulder.position.set(-sideSign * 0.48, 0.22, 0.22);
    const footSnow = new THREE.Mesh(
      createSculptedBoulderGeo(THREE, tracker, 1.12, 0.28, 0.78, seedBase + 92),
      snowCapMat
    );
    footSnow.position.set(-sideSign * 0.46, 0.42, 0.20);
    wing.add(footBoulder, footSnow);

    group.add(wing);
    return wing;
  }

  // 主画面左右对称层理冰岩拱翼（精准守在 ±6.90, z = 5.15，camX=0 完整对称框景；侧移临近时自动避让）
  const leftMidWing = addForegroundIceArchWing(-6.90, fgStartZ + 2.00, -1, 101, 1.0);
  const rightMidWing = addForegroundIceArchWing(6.90,  fgStartZ + 2.00,  1, 201, 1.0);

  // 东西两端漫游延续层理冰岩拱翼（护卫左右边关与出生点视野）
  addForegroundIceArchWing(-15.75, fgStartZ + 1.65, -1, 301, 0.96);
  addForegroundIceArchWing(15.75,  fgStartZ + 1.65,  1, 401, 0.96);

  // P0-4：统一唯一层光滑 PBR 覆雪巨砾 + 六棱切面冰晶簇（彻底消除五面派对帽圆锥与粗多面体饼！）
  const fgRockSites = [
    { x: -16.4, z: 3.65, rx: 1.25, ry: 0.42, rz: 0.76, shards: 3, seed: 501 },
    { x: -11.4, z: 3.85, rx: 1.14, ry: 0.38, rz: 0.72, shards: 3, seed: 502 },
    { x: -6.2,  z: 3.68, rx: 1.08, ry: 0.40, rz: 0.70, shards: 3, seed: 503 },
    { x: -3.8,  z: 3.74, rx: 0.78, ry: 0.26, rz: 0.56, shards: 2, seed: 504 },
    { x: 4.3,   z: 3.74, rx: 0.82, ry: 0.28, rz: 0.58, shards: 2, seed: 505 },
    { x: 6.5,   z: 3.78, rx: 1.16, ry: 0.40, rz: 0.74, shards: 3, seed: 506 },
    { x: 11.9,  z: 3.72, rx: 1.20, ry: 0.39, rz: 0.76, shards: 3, seed: 507 },
    { x: 16.7,  z: 3.55, rx: 1.28, ry: 0.44, rz: 0.78, shards: 3, seed: 508 },
  ];

  for (let i = 0; i < fgRockSites.length; i++) {
    const rs = fgRockSites[i];
    const rg = new THREE.Group();
    rg.position.set(rs.x, -0.04, rs.z);

    // 光滑 PBR 寒岩巨砾主石
    const rockGeo = createSculptedBoulderGeo(THREE, tracker, rs.rx, rs.ry, rs.rz, rs.seed);
    const rock = new THREE.Mesh(rockGeo, darkFrostRockMat);
    rock.rotation.y = rng() * Math.PI;
    rg.add(rock);

    // 贴合岩背起伏的 PBR 覆雪绒毯
    const snowGeo = createSculptedBoulderGeo(THREE, tracker, rs.rx * 0.92, rs.ry * 0.56, rs.rz * 0.88, rs.seed + 19);
    const snowCap = new THREE.Mesh(snowGeo, snowCapMat);
    snowCap.position.set(0, rs.ry * 0.46, -0.04);
    snowCap.rotation.y = rock.rotation.y + 0.22;
    rg.add(snowCap);

    // 错落晶莹六棱终止水晶冰簇（长短斜刺伴生，绝非派对帽圆锥）
    for (let s = 0; s < rs.shards; s++) {
      const shH = 0.46 + (s === 1 ? 0.28 : 0.0) + rng() * 0.22;
      const shR = 0.085 + (s === 1 ? 0.045 : 0.0) + rng() * 0.035;
      const sh = new THREE.Mesh(
        createFacetedCrystalShardGeo(THREE, tracker, shR, shH, rs.seed + 40 + s * 7),
        s % 2 === 0 ? crystalIceMat : clearIcicleMat
      );
      const ox = (s - (rs.shards - 1) * 0.5) * 0.48 + (rng() - 0.5) * 0.14;
      sh.position.set(ox, 0.04, (rng() - 0.5) * 0.24);
      sh.rotation.set((rng() - 0.5) * 0.28, rng() * Math.PI, (s - (rs.shards - 1) * 0.5) * 0.34 + (rng() - 0.5) * 0.16);
      rg.add(sh);
    }
    group.add(rg);
  }

  // 掠过前景的横向流雪薄雾（2 层自定义 GLSL Shader 薄雾带，低空明透飘掠）
  function addForegroundWindMistBand(zPos, yPos, width, height, speed, baseOpacity, phase) {
    const geo = tracker.geo(new THREE.PlaneGeometry(width, height, 1, 1));
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: speed },
        uOpacity: { value: baseOpacity },
        uPhase: { value: phase },
        uColor: { value: new THREE.Color(0xe6f6ff) },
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
        uniform float uSpeed;
        uniform float uOpacity;
        uniform float uPhase;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float flowX = vUv.x * 7.5 + uTime * uSpeed + uPhase;
          float w1 = 0.5 + 0.5 * sin(flowX + sin(vUv.y * 5.2 + uTime * 0.8) * 1.3);
          float w2 = 0.5 + 0.5 * cos(flowX * 1.85 - vUv.y * 7.0 + uTime * (uSpeed * 0.65));
          float wisp = pow(w1 * 0.62 + w2 * 0.38, 2.0);
          float vFade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
          float hFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
          float alpha = wisp * vFade * hFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    mesh.renderOrder = 3;
    group.add(mesh);
    mistFlowMats.push({ mat, baseOpacity });
  }

  addForegroundWindMistBand(fgStartZ + 0.65, 0.72, 42, 1.55, 0.85, 0.20, 0.4);
  addForegroundWindMistBand(fgStartZ + 1.85, 1.05, 44, 1.85, 1.15, 0.15, 2.7);

  /* ==========================================================================
   * 【二】R3 中景冰崖、前线哨塔与峡谷石构解积木化（严禁挡死中央裂口！）
   * ========================================================================== */

  // 1. P0-3：冰雪侵蚀的斜角石冰拱门框（严删塞在低矮石垒背后的 facadeArches[3..4]，西岸哨塔正面仅留唯一统一哥特尖拱！）
  const facadeArches = [
    // (a) 左出口：北风堡防线木石哨卡加固冰石尖拱
    {
      x: -17.55, y: 0.0, z: -0.30, ry: Math.PI * 0.5,
      opts: {
        width: 3.12, height: 4.30, frameWidth: 0.34, depth: 0.44, springRatio: 0.64,
        color: 0xcbe2f7, accentColor: 0xe8d59a, tracery: false, pillarBases: true, withShadow: true,
      },
    },
    // (b) 右出口：安魂之地山口覆霜尖拱石闸门框
    {
      x: 17.62, y: 0.0, z: -0.10, ry: -Math.PI * 0.5,
      opts: {
        width: 3.45, height: 4.30, frameWidth: 0.36, depth: 0.48, springRatio: 0.62,
        color: 0xc1daf4, accentColor: 0xdbeafe, tracery: false, pillarBases: true, withShadow: true,
      },
    },
    // (c) 西岸瞭望哨塔唯一正面石砌哥特尖拱（与 watchtower 正面门墩严丝合缝，零双重重叠拱！）
    {
      x: -13.20, y: 0.0, z: -3.02, ry: 0,
      opts: {
        width: 1.98, height: 3.45, frameWidth: 0.30, depth: 0.42, springRatio: 0.62,
        color: 0xc5ddf4, accentColor: 0xe6cf92, tracery: false, pillarBases: true, withShadow: true,
      },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    group.add(archObj);
  }

  // 2. P0-5：彻底删除风崖双石碑上叠放的“圆锥套圆锥”丑帽（steleCapGeo/iceTop），改为碑脚雕石护角托座与青铜束环
  const steleCoords = [-1.95, 2.35];
  const steleButtressGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.62, 0.58));
  const steleTrimGeo = tracker.geo(new THREE.BoxGeometry(0.92, 0.09, 0.72));
  for (let i = 0; i < steleCoords.length; i++) {
    const sx = steleCoords[i];
    const sg = new THREE.Group();
    sg.position.set(sx, 0, -2.85);
    for (const side of [-1, 1]) {
      const butt = new THREE.Mesh(steleButtressGeo, frostStoneMat);
      butt.position.set(side * 0.48, 0.31, 0);
      sg.add(butt);
    }
    const trim = new THREE.Mesh(steleTrimGeo, champagneTrimMat);
    trim.position.y = 0.48;
    sg.add(trim);
    group.add(sg);
  }

  // 为中央铁桥 4 座北侧桥墩与 2 座南侧桥墩加装 PBR 斜角石墩护角与铁箍（消除纯方块感）
  const bridgePierOffsets = [
    [-2.95, -2.20, 1.55],
    [-1.35, -2.20, 1.48],
    [1.75,  -2.20, 1.48],
    [3.75,  -2.20, 1.55],
    [-2.95,  2.50, 0.88],
    [3.75,   2.50, 0.88],
  ];
  const pierCollarGeo = tracker.geo(new THREE.BoxGeometry(0.86, 0.14, 0.86));
  const ironStrapGeo = tracker.geo(new THREE.BoxGeometry(0.34, 0.08, 0.34));
  for (let i = 0; i < bridgePierOffsets.length; i++) {
    const [px, pz, ph] = bridgePierOffsets[i];
    const collar = new THREE.Mesh(pierCollarGeo, frostStoneMat);
    collar.position.set(px, 0.08, pz);
    const strap = new THREE.Mesh(ironStrapGeo, forgedIronMat);
    strap.position.set(px, ph * 0.62, pz);
    group.add(collar, strap);
  }

  // 东西石垒掩体 PBR 压层护壁 + 垂冰檐饰
  const wallDressSites = [
    { x: -12.6, z: -2.4, w: 3.1, ry: 0.08 },
    { x: 12.9,  z: -2.45, w: 2.8, ry: -0.10 },
  ];
  for (let i = 0; i < wallDressSites.length; i++) {
    const wd = wallDressSites[i];
    const wg = new THREE.Group();
    wg.position.set(wd.x, 0, wd.z);
    wg.rotation.y = wd.ry;

    const stoneFace = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wd.w + 0.18, 0.20, 0.68)),
      frostStoneMat
    );
    stoneFace.position.y = 0.10;
    const ironTrim = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(wd.w + 0.10, 0.06, 0.62)),
      forgedIronMat
    );
    ironTrim.position.y = 0.98;
    wg.add(stoneFace, ironTrim);

    // 墙沿晶莹小冰挂
    for (let k = -2; k <= 2; k++) {
      const ic = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.045, 0.28 + (k % 2) * 0.08, 5)), clearIcicleMat);
      ic.rotation.x = Math.PI;
      ic.position.set(k * (wd.w * 0.19), 0.88, 0.32);
      wg.add(ic);
    }
    group.add(wg);
  }

  // 3. P0-3：被寒风吹展的赫兰前线军旗与冰晶纹章垂旗（左右关口旗帜彻底迁至南门墩外侧，远离北侧挂壁火盆 > 3.6m！）
  const bannerSpecs = [
    // 西岸瞭望哨塔平台前端主垂旗（悬于垛口沿下、拱顶之上，绝不遮挡哨塔尖拱门洞）
    { x: -13.20, y: 5.18, z: -2.74, ry: 0.0, w: 0.86, h: 1.48, p: '#1442a8', a: '#e8d494', emblem: 'crystal', fringe: true },
    // 左出口北风堡关口南侧石墩垂旗（距北墩壁挂火盆 3.64m，零烤焦穿模！）
    { x: -17.42, y: 4.02, z: 1.52, ry: Math.PI * 0.5, w: 0.64, h: 1.92, p: '#163f94', a: '#e8d494', emblem: 'crest', fringe: true },
    // 风崖双石碑外翼冰晶纹章细垂旗（严守天阶外缘，绝不侵入中央裂口！）
    { x: -2.52,  y: 3.12, z: -2.62, ry: 0.18, w: 0.54, h: 1.84, p: '#1658eb', a: '#e0f2fe', emblem: 'crystal', fringe: true },
    { x: 2.92,   y: 3.12, z: -2.62, ry: -0.18, w: 0.54, h: 1.84, p: '#1658eb', a: '#e0f2fe', emblem: 'crystal', fringe: true },
    // 右出口安魂之地南侧石墩外缘垂旗（距北墩壁挂火盆 4.07m，避开半开铁栅门！）
    { x: 17.54,  y: 4.02, z: 2.02, ry: -Math.PI * 0.48, w: 0.64, h: 1.94, p: '#1e3a8a', a: '#bae6fd', emblem: 'crest', fringe: true },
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
      fringe: bs.fringe,
      withRod: true,
      anchor: 'top',
    });
    banner.position.set(bs.x, bs.y, bs.z);
    if (bs.ry) banner.rotation.y = bs.ry;
    group.add(banner);
    bannerAnimators.push({ banner, phase: i * 1.15 });
  }

  // 4. P1-3：左右崖脚背风处丰茂覆雪寒松（为 snowPine 增密内冠多层云杉霜针枝簇，彻底告别枯枝骨架感！）
  const spruceBoughTex = createFrostSpruceBoughTex(THREE, tracker);
  const spruceBoughMat = spruceBoughTex
    ? tracker.mat(new THREE.MeshStandardMaterial({
        map: spruceBoughTex,
        color: 0xeef8ff,
        alphaTest: 0.24,
        roughness: 0.78,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }))
    : null;
  const spruceCardGeo = tracker.geo(new THREE.PlaneGeometry(1.0, 1.0, 2, 2));
  const scPos = spruceCardGeo.attributes.position;
  for (let vi = 0; vi < scPos.count; vi++) {
    const vx = scPos.getX(vi);
    const vy = scPos.getY(vi);
    scPos.setZ(vi, -Math.abs(vx) * 0.18 + (0.5 - vy) * 0.14);
  }
  scPos.needsUpdate = true;
  spruceCardGeo.computeVertexNormals();

  const snowPineSpecs = [
    { x: -16.6, z: -5.6, scale: 1.04, seed: 11 },
    { x: -8.7,  z: -6.3, scale: 0.90, seed: 23 },
    { x: 9.2,   z: -6.1, scale: 0.94, seed: 37 },
    { x: 16.3,  z: -5.5, scale: 1.06, seed: 49 },
  ];
  for (let i = 0; i < snowPineSpecs.length; i++) {
    const sp = snowPineSpecs[i];
    const pine = H.createStylizedTree(tracker, {
      style: 'snowPine',
      scale: sp.scale,
      seed: sp.seed,
    });
    pine.group.position.set(sp.x, 0.08, sp.z);

    // P1-3：沿主干自下而上 5 层叠置蓬松覆雪云杉内冠羽簇（彻底填充枝间空隙！）
    if (spruceBoughMat) {
      const pRng = makeSeededRng(sp.seed * 97 + 13);
      const sc = sp.scale;
      const tierCount = 5;
      for (let t = 0; t < tierCount; t++) {
        const tf = t / (tierCount - 1);
        const tierY = (1.55 + tf * 3.55) * sc;
        const tierRad = (1.38 - tf * 0.88) * sc;
        const fans = t < 3 ? 6 : 5;
        for (let f = 0; f < fans; f++) {
          const ang = (f / fans) * Math.PI * 2 + t * 0.68 + pRng() * 0.25;
          const boughW = tierRad * (1.22 + pRng() * 0.25);
          const boughH = (1.05 - tf * 0.34) * sc;
          const card = new THREE.Mesh(spruceCardGeo, spruceBoughMat);
          card.scale.set(boughW, boughH, 1.0);
          card.position.set(
            Math.cos(ang) * tierRad * 0.42,
            tierY + (pRng() - 0.5) * 0.14 * sc,
            Math.sin(ang) * tierRad * 0.42
          );
          card.rotation.order = 'YXZ';
          card.rotation.y = -ang + Math.PI * 0.5;
          card.rotation.x = 0.62 - tf * 0.14; // 自然垂枝承雪角度
          pine.group.add(card);
        }
      }
      // 树冠顶梢密集交错覆雪松尖
      for (let k = 0; k < 3; k++) {
        const topCard = new THREE.Mesh(spruceCardGeo, spruceBoughMat);
        topCard.scale.set(0.88 * sc, 1.38 * sc, 1.0);
        topCard.position.set(0, 5.45 * sc, 0);
        topCard.rotation.y = (k / 3) * Math.PI;
        pine.group.add(topCard);
      }
    }

    group.add(pine.group);
    treeAnimators.push(pine);
  }

  /* ==========================================================================
   * 【三】P0-6 R4 冰川蓝银镜面坚冰裂纹滩（ripples: false，零橙棕浑浊倒影！）与全量接触阴影
   * ========================================================================== */

  // 1. 4 处冰川蓝银高反光坚冰滩（彻底禁用液态雨滴涟漪，改冰蓝银辉折射）
  const iceMirrorSpecs = [
    { x: -5.35,  z: 0.98, rx: 1.88, rz: 1.02, col: 0x8fd2ff, lampCol: 0xbce6ff, baseOp: 0.72, seed: 17 },
    { x: -10.15, z: 1.02, rx: 1.78, rz: 0.96, col: 0x98d8ff, lampCol: 0xc8ecff, baseOp: 0.68, seed: 31 },
    { x: 5.25,   z: 0.92, rx: 1.86, rz: 1.00, col: 0x86ccff, lampCol: 0xb4e2ff, baseOp: 0.72, seed: 47 },
    { x: 10.55,  z: 0.68, rx: 1.72, rz: 0.94, col: 0x92d4ff, lampCol: 0xc2eaff, baseOp: 0.68, seed: 61 },
  ];

  for (let i = 0; i < iceMirrorSpecs.length; i++) {
    const ic = iceMirrorSpecs[i];
    const mirror = H.createWetPuddleMirror(tracker, {
      radiusX: ic.rx,
      radiusZ: ic.rz,
      color: ic.col,
      lampColor: ic.lampCol,
      opacity: ic.baseOp,
      seed: ic.seed,
      ripples: false,
      alwaysRipple: false,
      y: 0.020,
    });
    mirror.position.set(ic.x, 0, ic.z);
    group.add(mirror);

    // 定制裂纹薄冰叠片（位于 mirror 上方 0.008m，零 Z-fighting）
    const crackTex = createCrackedIceDecalTex(THREE, tracker, 300 + ic.seed * 7);
    let crackMat = null;
    if (crackTex) {
      const crackGeo = tracker.geo(new THREE.PlaneGeometry(ic.rx * 2.02, ic.rz * 2.02));
      crackGeo.rotateX(-Math.PI * 0.5);
      crackMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: crackTex,
        color: 0xe6f7ff,
        transparent: true,
        opacity: 0.76,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }));
      const crackMesh = new THREE.Mesh(crackGeo, crackMat);
      crackMesh.position.set(ic.x, 0.028, ic.z);
      crackMesh.rotation.y = (ic.seed % 5) * 0.42;
      crackMesh.renderOrder = 2;
      group.add(crackMesh);
    }

    puddleEntries.push({
      puddle: mirror,
      crackMat,
      x: ic.x,
      z: ic.z,
      rx: ic.rx,
      rz: ic.rz,
      baseOp: ic.baseOp,
      lastStepTime: -10,
      stepFlash: 0,
    });
  }

  // 2. 全量接触阴影扎根（覆盖既有哨塔/拒马/掩体/木箱/冰柱/烽火台/艾诺/晶桩/手帕/战角/出口及新增物件）
  function addGroundShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0c1b33,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const deckY = 0.011;
  // 西岸瞭望哨塔 4 柱及整体塔基阴影
  addGroundShadow(-13.2, deckY, -4.4, 3.6, 3.4, 0.42, 'rect');
  [[-14.3, -5.5], [-12.1, -5.5], [-14.3, -3.3], [-12.1, -3.3]].forEach(([tx, tz]) => {
    addGroundShadow(tx, deckY, tz, 0.95, 0.95, 0.36, 'oval');
  });
  // 5 座冰棱木栅拒马阵
  [[-14.6, -2.9], [-10.4, -3.1], [3.4, -3.1], [9.8, -3.0], [13.8, -2.9]].forEach(([bx, bz]) => {
    addGroundShadow(bx, deckY, bz, 2.75, 1.35, 0.40, 'rect');
  });
  // 2 座防风石垒掩体
  addGroundShadow(-12.6, deckY, -2.4, 3.55, 1.18, 0.46, 'rect');
  addGroundShadow(12.9,  deckY, -2.45, 3.25, 1.15, 0.46, 'rect');
  // 既有补给军需木箱与立枪架
  [[-10.2, -2.1], [-9.3, -2.2], [9.6, -2.1], [10.4, -2.0]].forEach(([cx, cz]) => {
    addGroundShadow(cx, deckY, cz, 1.24, 1.12, 0.42, 'rect');
  });
  addGroundShadow(-10.22, deckY, -2.35, 1.15, 0.65, 0.34, 'oval');
  // 8 组天然蓝冰晶簇（同步 P1-4 crystalSpecs[1] 偏移至 -7.35）
  [
    [-15.2, -4.6, 2.6], [-7.35, -4.45, 2.2], [-4.9, -3.5, 2.0], [4.4, -3.7, 2.1],
    [12.6, -4.3, 2.7], [16.0, -3.2, 2.4], [-13.8, 2.65, 1.15], [14.2, 2.55, 1.22],
  ].forEach(([cx, cz, sz]) => addGroundShadow(cx, deckY, cz, sz, sz * 0.85, 0.38, 'oval'));
  // 4 根赫兰守军战旗铁杆（同步 P0-3 bannerSpecs[0] 迁至 -10.6, -3.75）
  [[-10.6, -3.75], [-5.0, -3.4], [5.3, -3.4], [14.4, -3.2]].forEach(([fx, fz]) => {
    addGroundShadow(fx, deckY, fz, 1.12, 1.12, 0.38, 'oval');
  });
  // 2 座铸铁烽火盆石座 + 左侧火油桶
  addGroundShadow(-6.8, deckY, -2.45, 2.85, 2.85, 0.46, 'oval');
  addGroundShadow(-8.15, deckY, -1.90, 1.02, 1.02, 0.38, 'oval');
  addGroundShadow(7.4,  deckY, -2.45, 2.85, 2.85, 0.46, 'oval');
  // 魔导晶桩、雪中手帕岩桩（同步 P0-7 迁至 -3.85, 1.35）、古铜战角双柱
  addGroundShadow(4.8,   deckY, -1.35, 1.48, 1.48, 0.40, 'oval');
  addGroundShadow(-3.85, deckY, 1.35,  1.42, 1.20, 0.38, 'oval');
  addGroundShadow(11.4,  deckY, -2.05, 1.75, 0.92, 0.40, 'rect');
  // 左哨卡与暖光灯笼、风崖双石碑、右山口石墩
  addGroundShadow(-16.2, deckY, -2.1,  1.10, 1.10, 0.38, 'oval');
  addGroundShadow(-1.95, deckY, -2.85, 1.28, 1.06, 0.42, 'rect');
  addGroundShadow(2.35,  deckY, -2.85, 1.28, 1.06, 0.42, 'rect');
  addGroundShadow(18.1,  deckY, -2.05, 1.42, 1.42, 0.44, 'rect');
  addGroundShadow(18.1,  deckY, 1.85,  1.42, 1.42, 0.44, 'rect');
  // 艾诺哨位脚底柔和接地影（强化 2D 像素立绘扎根感）
  addGroundShadow(-11.6, deckY, -0.6, 1.22, 0.72, 0.32, 'oval');
  // 4 棵新增覆雪寒松树脚阴影
  for (let i = 0; i < snowPineSpecs.length; i++) {
    const sp = snowPineSpecs[i];
    addGroundShadow(sp.x, 0.26, sp.z, 3.0 * sp.scale, 2.6 * sp.scale, 0.34, 'oval');
  }

  /* ==========================================================================
   * 【四】R7 峡谷天隙斜射的极寒钻石冰尘光柱（H.createSunbeamDustMotes + 光束）
   * ========================================================================== */

  const dustSpecs = [
    // 中央峡谷裂口与悬链铁桥上空：细腻剔透冰青 + 银白 + 香槟金钻石微尘
    {
      x: 0.3, y: 3.9, z: -1.5, rz: -0.22,
      opts: {
        count: 88, width: 9.4, height: 6.2, depth: 5.2,
        colors: [0xe0f7ff, 0x7dd3fc, 0xfff4cf, 0xbae6fd],
        size: 13.5, opacity: 0.68, speed: 0.36, seed: 701,
      },
    },
    // 西岸营地与瞭望哨塔间斜射光尘
    {
      x: -7.6, y: 3.6, z: -1.8, rz: -0.20,
      opts: {
        count: 62, width: 8.2, height: 5.4, depth: 4.6,
        colors: [0xbae6fd, 0xffe8b6, 0xf0f9ff, 0x7dd3fc],
        size: 12.0, opacity: 0.64, speed: 0.32, seed: 702,
      },
    },
    // 东岸极光霜墙与纪念木箱上空冰晶微尘
    {
      x: 8.0, y: 3.7, z: -1.4, rz: -0.18,
      opts: {
        count: 66, width: 8.4, height: 5.6, depth: 4.8,
        colors: [0x9be6ff, 0xe0f7ff, 0xfff3cc, 0x7dd3fc],
        size: 12.5, opacity: 0.64, speed: 0.34, seed: 703,
      },
    },
  ];

  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, ds.opts);
    dm.position.set(ds.x, ds.y, ds.z);
    if (ds.rz) dm.rotation.z = ds.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  // 2 束轻盈斜射的中景峡谷天隙光束（零 PointLight）
  [
    { x: -1.2, y: 6.8, z: -4.2, rz: -0.26, rx: 0.22, topR: 0.9, botR: 3.1, height: 15.5, baseOp: 0.14 },
    { x: 5.6,  y: 6.6, z: -4.4, rz: -0.24, rx: 0.20, topR: 0.8, botR: 2.7, height: 14.5, baseOp: 0.12 },
  ].forEach((s, idx) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: s.topR,
      botR: s.botR,
      height: s.height,
      color: 0xdff5ff,
      opacity: s.baseOp,
    });
    sh.mesh.position.set(s.x, s.y, s.z);
    sh.mesh.rotation.set(s.rx, 0, s.rz);
    group.add(sh.mesh);
    nearShafts.push({ shaft: sh, baseOp: s.baseOp, phase: idx * 1.9 });
  });

  /* ==========================================================================
   * 【五】实时动态主循环 update(dt, elapsed, env) — 热循环零 GC
   * ========================================================================== */

  let prevPlayerX = null;
  let prevPlayerZ = null;
  const cMistDay = new THREE.Color(0xeaf8ff);
  const cMistDusk = new THREE.Color(0xffe9d4);
  const cMistNight = new THREE.Color(0x8ec8f8);
  const tmpMistCol = new THREE.Color();
  // 预分配复用冰川镜面环境对象（P0-6：恒零雨滴涟漪 + 抑制黄昏浑浊褐偏，保持冰川蓝银反光，零每帧 GC）
  const iceMirrorEnv = { rainIntensity: 0, duskFactor: 0, nightFactor: 0, sunFactor: 0.7, windStrength: 0.85 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.85;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const sun = safeEnv.sunFactor || 0;
    const fog = safeEnv.fogDensity || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 前景层理冰岩拱翼：晶体光感呼吸 + 相机侧移防遮挡自动避让
    const activeCamX = typeof safeEnv.cameraX === 'number'
      ? safeEnv.cameraX
      : (typeof safeEnv.playerX === 'number' ? safeEnv.playerX : 0);
    leftMidWing.visible = activeCamX > -3.4;
    rightMidWing.visible = activeCamX < 3.4;

    crystalIceMat.emissiveIntensity = 0.28 + sun * 0.18 + dusk * 0.14 + night * 0.16 + lightning * 0.52
      + Math.sin(elapsed * 1.9) * 0.05;
    clearIcicleMat.emissiveIntensity = 0.22 + sun * 0.16 + dusk * 0.10 + night * 0.18 + lightning * 0.48;

    // 前景倒挂冰锥极微幅风颤（细腻机械呼吸感）
    const icSway = 0.004 + wind * 0.008;
    for (let i = 0; i < icicleSwayers.length; i++) {
      const ic = icicleSwayers[i];
      ic.mesh.rotation.z = ic.baseRz + Math.sin(elapsed * 3.1 + ic.phase) * icSway;
    }

    // 2. 前景横向流雪薄雾随风掠过
    tmpMistCol.copy(cMistDay);
    if (dusk > 0.01) tmpMistCol.lerp(cMistDusk, dusk * 0.42);
    if (night > 0.01) tmpMistCol.lerp(cMistNight, night * 0.55);
    const mistBoost = 0.78 + wind * 0.45 + fog * 0.35 + lightning * 0.32;
    for (let i = 0; i < mistFlowMats.length; i++) {
      const mf = mistFlowMats[i];
      mf.mat.uniforms.uTime.value = elapsed;
      mf.mat.uniforms.uColor.value.copy(tmpMistCol);
      mf.mat.uniforms.uOpacity.value = Math.min(0.36, mf.baseOpacity * mistBoost);
    }

    // 3. 赫兰前线垂旗被极北寒风猎猎吹展
    const bannerStrength = 0.82 + wind * 1.65;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed * 1.35 + ba.phase, bannerStrength);
    }

    // 4. 覆雪寒松随极北寒风柔摆
    for (let i = 0; i < treeAnimators.length; i++) {
      treeAnimators[i].update(elapsed, safeEnv);
    }

    // 5. P0-6：4 处冰川蓝银坚冰裂纹滩（纯固态冰晶踏冰微光，零液态橙红雨滴涟漪！）
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    iceMirrorEnv.rainIntensity = 0;
    iceMirrorEnv.duskFactor = dusk * 0.06;
    iceMirrorEnv.nightFactor = night * 0.52;
    iceMirrorEnv.sunFactor = sun;
    iceMirrorEnv.windStrength = wind;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, iceMirrorEnv);
      if (pe.stepFlash > 0) {
        pe.stepFlash = Math.max(0, pe.stepFlash - safeDt * 1.35);
      }
      if (playerMoved && (elapsed - pe.lastStepTime) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.90) {
          pe.lastStepTime = elapsed;
          pe.stepFlash = 1.0;
        }
      }
      if (pe.crackMat) {
        const sheen = 0.66 + sun * 0.16 + dusk * 0.08 + pe.stepFlash * 0.28 + lightning * 0.24;
        pe.crackMat.opacity = Math.min(0.95, sheen);
      }
    }

    // 6. 极寒钻石冰尘光柱与天隙斜光束
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
    const shaftCol = dusk > 0.42 ? 0xffe6be : night > 0.48 ? 0x8be4ff : 0xe4f7ff;
    const shaftMul = 0.72 + sun * 0.45 + dusk * 0.36 + night * 0.22 + lightning * 0.55;
    for (let i = 0; i < nearShafts.length; i++) {
      const ns = nearShafts[i];
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 1.1 + ns.phase);
      ns.shaft.setState(shaftCol, Math.min(0.28, ns.baseOp * shaftMul * pulse), elapsed);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedFgDrifts.length; i++) {
      try {
        maskedFgDrifts[i].obj.visible = maskedFgDrifts[i].prevVisible;
      } catch (_) {}
    }
    maskedFgDrifts.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    treeAnimators.length = 0;
    dustAnimators.length = 0;
    nearShafts.length = 0;
    mistFlowMats.length = 0;
    icicleSwayers.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}
