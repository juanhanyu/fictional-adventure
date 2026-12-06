/**
 * js/world3d/layers/beach/near.js
 * 领地海崖 · 海滨别墅与月虹灯塔（beach）— R2/R3/R4/R6/R7 前景框景、中景立面与潮池镜滩层
 *
 * 严格遵循单文件零 import、纯 LF、零新增 PointLight、每帧零 GC、全资源 tracker 托管规范：
 *   1. 清剿低模塑料绿球（可逆隐藏 scenes/beach.js 白沙湾 4 处低模二十面体绿球+米色球丛，
 *      并在原位替换为细腻多层 H.createLayeredFoliageCluster 滨海野花/冰花灌丛，dispose 完整还原）
 *   2. R2 电影级前景框景（z > walkBounds.maxZ = 2.8，严格留空中央步道与 hero/near/props/far 4 机位）：
 *      - 左右上角海风弯曲古松枝桠与垂花藤（TubeGeometry + snowPine/oak/frostBloom/ivy + 风摆）
 *      - 前景左右底角层理海蚀礁石与白石观海低栏柱（严格退守中央视野外缘，零遮挡灯塔与主道）
 *   3. R3 中景海滨别墅露台与灯塔连桥解积木化：
 *      - 别墅外廊 4 跨斜角哥特石拱券 + 3 扇法式落地窗凹拱石框 + 灯塔石栈桥头白石拱门
 *        （H.createExtrudedGothicArch + worldTex.bumps.ashlar / roughness PBR 凹凸肌理）
 *      - 海风轻扬的雪瓷白半透露台帷幔与皇家蓝威斯特利亚纹章旗（H.createDrapedFabricBanner）
 *   4. R4 5 处高反光潮汐镜面水洼（H.createWetPuddleMirror，联动雨风与主角踏水涟漪）+
 *      全员接触阴影贴花（H.createContactShadowDecal 覆盖柱脚/石阶/晚宴桌椅/栈台/长椅/灯柱/栏柱/礁石）
 *   5. R7 海雾月光微尘与滨海星萤（H.createSunbeamDustMotes，冰青/月白/淡金柔和渐变）
 */

function makeNearRng(seed) {
  let s = (Math.floor(seed) >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeNearCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function hash3Near(ix, iy, iz, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647) + Math.imul(seed, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise3Near(x, y, z, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);
  const n000 = hash3Near(ix, iy, iz, seed);
  const n100 = hash3Near(ix + 1, iy, iz, seed);
  const n010 = hash3Near(ix, iy + 1, iz, seed);
  const n110 = hash3Near(ix + 1, iy + 1, iz, seed);
  const n001 = hash3Near(ix, iy, iz + 1, seed);
  const n101 = hash3Near(ix + 1, iy, iz + 1, seed);
  const n011 = hash3Near(ix, iy + 1, iz + 1, seed);
  const n111 = hash3Near(ix + 1, iy + 1, iz + 1, seed);
  const nx00 = n000 + (n100 - n000) * ux;
  const nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux;
  const nx11 = n011 + (n111 - n011) * ux;
  const nxy0 = nx00 + (nx10 - nx00) * uy;
  const nxy1 = nx01 + (nx11 - nx01) * uy;
  return nxy0 + (nxy1 - nxy0) * uz;
}

function fbm3Near(x, y, z, seed) {
  return (
    noise3Near(x, y, z, seed) * 0.54 +
    noise3Near(x * 2.07 + 7.3, y * 2.03 + 3.1, z * 2.11 - 4.7, seed + 19) * 0.30 +
    noise3Near(x * 4.19 - 2.9, y * 4.07 + 9.4, z * 4.23 + 5.2, seed + 43) * 0.16
  );
}

/** 程序化多尺度海蚀灰岩 PBR 贴图组（漫反射 + 3×3 Sobel 法线 + 粗糙度：清晰沉积层理、暗裂隙 AO、海盐霜与岩脚苔藓） */
function createCoastalLimestonePbrSet(THREE, tracker, seed = 4181) {
  const sz = 512;
  const colC = makeNearCanvas(sz, sz);
  const hC = makeNearCanvas(sz, sz);
  const rC = makeNearCanvas(sz, sz);
  if (!colC || !hC || !rC) return { map: null, normalMap: null, roughnessMap: null };

  const cctx = colC.getContext('2d');
  const hctx = hC.getContext('2d', { willReadFrequently: true });
  const rctx = rC.getContext('2d');
  const rng = makeNearRng(seed);

  // 基底：风化海蚀灰岩中性冷暖矿石灰（杜绝蓝灰肥皂块）
  cctx.fillStyle = '#7f868e';
  cctx.fillRect(0, 0, sz, sz);
  hctx.fillStyle = '#8c8c8c';
  hctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#dcdcdc';
  rctx.fillRect(0, 0, sz, sz);

  // 1. 不规则多尺度倾斜沉积岩层理（含深裂隙 AO 夹层与暖灰钙质岩带）
  let yCursor = 0;
  let bandIdx = 0;
  while (yCursor < sz) {
    const bandH = 14 + rng() * 34;
    const warmShift = (rng() - 0.44) * 26;
    const baseV = 112 + Math.floor((rng() - 0.5) * 34);
    const br = Math.max(58, Math.min(182, Math.round(baseV + warmShift * 0.65)));
    const bg = Math.max(62, Math.min(184, Math.round(baseV + warmShift * 0.25 + 2)));
    const bb = Math.max(66, Math.min(190, Math.round(baseV - warmShift * 0.35 + 8)));
    const hVal = Math.max(70, Math.min(220, Math.round(115 + (rng() - 0.45) * 76)));
    const rVal = Math.max(198, Math.min(248, Math.round(222 + (rng() - 0.5) * 36)));

    const amp = 4 + rng() * 9;
    const phase = rng() * Math.PI * 2;
    const freq = 1 + (bandIdx % 3);

    const traceBand = (ctx, yTop, height) => {
      ctx.beginPath();
      for (let x = 0; x <= sz; x += 16) {
        const wv = Math.sin((x / sz) * Math.PI * 2 * freq + phase) * amp + Math.cos((x / sz) * Math.PI * 4 - phase * 1.4) * (amp * 0.45);
        if (x === 0) ctx.moveTo(x, yTop + wv);
        else ctx.lineTo(x, yTop + wv);
      }
      for (let x = sz; x >= 0; x -= 16) {
        const wv = Math.sin((x / sz) * Math.PI * 2 * freq + phase + 0.35) * amp;
        ctx.lineTo(x, yTop + height + wv);
      }
      ctx.closePath();
    };

    traceBand(cctx, yCursor, bandH + 4);
    cctx.fillStyle = `rgb(${br},${bg},${bb})`;
    cctx.fill();

    traceBand(hctx, yCursor, bandH + 4);
    hctx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
    hctx.fill();

    traceBand(rctx, yCursor, bandH + 4);
    rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rctx.fill();

    // 层理交界暗裂隙 AO 与凹陷高度槽
    cctx.beginPath();
    hctx.beginPath();
    for (let x = 0; x <= sz; x += 14) {
      const wv = Math.sin((x / sz) * Math.PI * 2 * freq + phase) * amp + Math.cos((x / sz) * Math.PI * 4 - phase * 1.4) * (amp * 0.45);
      const yy = yCursor + wv;
      if (x === 0) {
        cctx.moveTo(x, yy);
        hctx.moveTo(x, yy);
      } else {
        cctx.lineTo(x, yy);
        hctx.lineTo(x, yy);
      }
    }
    cctx.strokeStyle = 'rgba(26, 31, 38, 0.72)';
    cctx.lineWidth = 2.0 + rng() * 2.6;
    cctx.stroke();

    hctx.strokeStyle = 'rgba(24, 24, 24, 0.88)';
    hctx.lineWidth = 3.2 + rng() * 2.5;
    hctx.stroke();

    // 层理上沿风化盐霜与微亮棱线
    cctx.strokeStyle = 'rgba(208, 214, 218, 0.28)';
    cctx.lineWidth = 1.6;
    cctx.stroke();

    yCursor += bandH;
    bandIdx++;
  }

  // 2. 纵斜断层解理暗裂隙（Fracture Joints & Crevice AO）
  for (let i = 0; i < 42; i++) {
    let cx = rng() * sz;
    let cy = rng() * sz;
    const steps = 6 + Math.floor(rng() * 10);
    const dirX = (rng() - 0.5) * 20;
    const dirY = 14 + rng() * 24;
    const lw = 1.4 + rng() * 2.4;

    cctx.beginPath();
    hctx.beginPath();
    cctx.moveTo(cx, cy);
    hctx.moveTo(cx, cy);
    for (let s = 0; s < steps; s++) {
      cx += dirX + (rng() - 0.5) * 14;
      cy += dirY + (rng() - 0.5) * 8;
      cctx.lineTo(cx, cy);
      hctx.lineTo(cx, cy);
    }
    cctx.strokeStyle = 'rgba(22, 27, 34, 0.64)';
    cctx.lineWidth = lw;
    cctx.stroke();
    hctx.strokeStyle = 'rgba(18, 18, 18, 0.85)';
    hctx.lineWidth = lw + 1.4;
    hctx.stroke();
  }

  // 3. 海蚀矿粒麻点、碳酸钙白盐霜与岩脚橄榄海苔斑块
  for (let i = 0; i < 2600; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 1.0 + rng() * 3.8;
    const kind = rng();
    if (kind < 0.24) {
      cctx.fillStyle = 'rgba(218, 222, 224, 0.24)'; // 海风盐霜
      hctx.fillStyle = 'rgba(208, 208, 208, 0.26)';
    } else if (kind < 0.56) {
      cctx.fillStyle = 'rgba(42, 47, 54, 0.30)'; // 细孔暗凹
      hctx.fillStyle = 'rgba(48, 48, 48, 0.34)';
    } else {
      cctx.fillStyle = 'rgba(154, 150, 140, 0.24)'; // 暖灰石灰矿斑
      hctx.fillStyle = 'rgba(164, 164, 164, 0.22)';
    }
    cctx.fillRect(x, y, r * 1.4, r);
    hctx.fillRect(x, y, r * 1.4, r);
  }

  // 底部与缝隙细微风化海苔渗透（低饱和自然青褐）
  for (let i = 0; i < 95; i++) {
    const x = rng() * sz;
    const y = sz * (0.58 + rng() * 0.42);
    const rad = 10 + rng() * 28;
    const g = cctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0.0, 'rgba(72, 92, 68, 0.38)');
    g.addColorStop(0.65, 'rgba(64, 80, 62, 0.16)');
    g.addColorStop(1.0, 'rgba(64, 80, 62, 0)');
    cctx.fillStyle = g;
    cctx.beginPath();
    cctx.arc(x, y, rad, 0, Math.PI * 2);
    cctx.fill();
  }

  // 4. 由高度图生成无缝 3×3 Sobel 切线空间法线贴图
  const src = hctx.getImageData(0, 0, sz, sz).data;
  const hf = new Float32Array(sz * sz);
  for (let i = 0, p = 0; i < sz * sz; i++, p += 4) {
    hf[i] = src[p] / 255;
  }
  const nC = makeNearCanvas(sz, sz);
  const nctx = nC.getContext('2d');
  const outImg = nctx.createImageData(sz, sz);
  const dst = outImg.data;
  const strength = 3.2;
  for (let y = 0; y < sz; y++) {
    const ym = ((y - 1 + sz) % sz) * sz;
    const y0 = y * sz;
    const yp = ((y + 1) % sz) * sz;
    for (let x = 0; x < sz; x++) {
      const xm = (x - 1 + sz) % sz;
      const xp = (x + 1) % sz;
      const dX = (hf[ym + xp] + 2 * hf[y0 + xp] + hf[yp + xp]) - (hf[ym + xm] + 2 * hf[y0 + xm] + hf[yp + xm]);
      const dY = (hf[yp + xm] + 2 * hf[yp + x] + hf[yp + xp]) - (hf[ym + xm] + 2 * hf[ym + x] + hf[ym + xp]);
      const nx = -dX * strength;
      const ny = dY * strength;
      const nz = 1.0;
      const inv = 1.0 / Math.hypot(nx, ny, nz);
      const p = (y0 + x) * 4;
      dst[p] = Math.max(0, Math.min(255, Math.round((nx * inv * 0.5 + 0.5) * 255)));
      dst[p + 1] = Math.max(0, Math.min(255, Math.round((ny * inv * 0.5 + 0.5) * 255)));
      dst[p + 2] = Math.max(0, Math.min(255, Math.round((nz * inv * 0.5 + 0.5) * 255)));
      dst[p + 3] = 255;
    }
  }
  nctx.putImageData(outImg, 0, 0);

  const map = new THREE.CanvasTexture(colC);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.5, 1.5);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(nC);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(1.5, 1.5);
  if ('NoColorSpace' in THREE) normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rC);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1.5, 1.5);
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.needsUpdate = true;

  return {
    map: tracker.tex(map),
    normalMap: tracker.tex(normalMap),
    roughnessMap: tracker.tex(roughnessMap),
  };
}

/** 断层棱角海蚀灰岩几何构造器（3D 非周期 fBm + 清晰断层切面 + 平顶海蚀阶面 + 折角阈值法线，彻底淘汰光滑焊球肥皂块！） */
function createSculptedCoastalRockGeo(THREE, tracker, rx, ry, rz, seed) {
  const base = new THREE.IcosahedronGeometry(1.0, 3);
  const geo = base.index ? base.toNonIndexed() : base;
  if (base.index) base.dispose();
  const pos = geo.attributes.position;
  const rng = makeNearRng(Math.floor(seed * 97 + 13));

  // 生成 4 道随机自然解理断层平面（塑造真实岩石棱脊与斜切石面）
  const planes = [];
  for (let p = 0; p < 4; p++) {
    const th = rng() * Math.PI * 2;
    const ph = 0.25 + rng() * 0.72;
    planes.push({
      nx: Math.cos(th) * Math.sin(ph),
      ny: Math.cos(ph) * 0.55,
      nz: Math.sin(th) * Math.sin(ph),
      d: 0.68 + rng() * 0.22,
    });
  }

  const sdInt = Math.floor(seed * 31) + 7;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const n1 = fbm3Near(x * 1.65 + seed, y * 1.95 - seed * 0.7, z * 1.65 + seed * 0.4, sdInt);
    const ridge = 1.0 - Math.abs(noise3Near(x * 2.8 - seed, y * 3.2, z * 2.8 + seed, sdInt + 71) * 2.0 - 1.0);
    // 阶梯状非周期海蚀层台
    const terraceY = y + (n1 - 0.5) * 0.22;
    const stepFrac = terraceY * 3.2;
    const stepShelf = (Math.floor(stepFrac) + Math.min(1, Math.max(0, (stepFrac - Math.floor(stepFrac) - 0.62) / 0.38))) / 3.2;
    const radialScale = 0.84 + n1 * 0.30 + ridge * 0.14;

    x *= radialScale;
    y = y * 0.74 + stepShelf * 0.26;
    z *= radialScale;

    // 施加解理切面（保留清晰硬朗岩棱）
    for (let p = 0; p < planes.length; p++) {
      const pl = planes[p];
      const dot = x * pl.nx + y * pl.ny + z * pl.nz;
      if (dot > pl.d) {
        const excess = (dot - pl.d) * 0.78;
        x -= pl.nx * excess;
        y -= pl.ny * excess;
        z -= pl.nz * excess;
      }
    }

    // 平顶海蚀阶面 + 底部自然宽脚入土
    const topCap = 0.52 + (n1 - 0.5) * 0.10;
    if (y > topCap) y = topCap + (y - topCap) * 0.16;
    const baseFlare = y < 0 ? (1.0 + Math.abs(y) * 0.26) : (1.0 - Math.max(0, y) * 0.12);

    pos.setXYZ(i, x * rx * baseFlare, y * ry * (y < 0 ? 0.52 : 1.0), z * rz * baseFlare);
  }
  pos.needsUpdate = true;

  // 为每个三角面分配世界三向投影 UV（零拉伸、沉积层理自然环绕）并按 36° 折角阈值平滑法线（保留断层硬棱）
  const triCount = pos.count / 3;
  const uvs = new Float32Array(pos.count * 2);
  const faceNormals = new Float32Array(triCount * 3);
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    vA.fromBufferAttribute(pos, i0);
    vB.fromBufferAttribute(pos, i0 + 1);
    vC.fromBufferAttribute(pos, i0 + 2);
    e1.subVectors(vB, vA);
    e2.subVectors(vC, vA);
    fn.crossVectors(e1, e2).normalize();
    faceNormals[t * 3] = fn.x;
    faceNormals[t * 3 + 1] = fn.y;
    faceNormals[t * 3 + 2] = fn.z;

    const ax = Math.abs(fn.x);
    const ay = Math.abs(fn.y);
    const az = Math.abs(fn.z);
    for (let k = 0; k < 3; k++) {
      const vi = i0 + k;
      const vx = pos.getX(vi);
      const vy = pos.getY(vi);
      const vz = pos.getZ(vi);
      if (ay >= ax && ay >= az) {
        uvs[vi * 2] = vx * 0.72 + 0.5;
        uvs[vi * 2 + 1] = vz * 0.72 + 0.5;
      } else if (ax >= az) {
        uvs[vi * 2] = vz * 0.72 + 0.5;
        uvs[vi * 2 + 1] = vy * 0.95 + 0.5;
      } else {
        uvs[vi * 2] = vx * 0.72 + 0.5;
        uvs[vi * 2 + 1] = vy * 0.95 + 0.5;
      }
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  // 折角阈值法线聚合（夹角 < 36° 柔和过渡，夹角 >= 36° 保留刀劈斧凿般自然海蚀岩棱）
  const buckets = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 400)},${Math.round(pos.getY(i) * 400)},${Math.round(pos.getZ(i) * 400)}`;
    let list = buckets.get(key);
    if (!list) {
      list = [];
      buckets.set(key, list);
    }
    list.push(i);
  }
  const normals = new Float32Array(pos.count * 3);
  const creaseCos = 0.80; // ~36.8°
  for (let i = 0; i < pos.count; i++) {
    const t = Math.floor(i / 3);
    const fnx = faceNormals[t * 3];
    const fny = faceNormals[t * 3 + 1];
    const fnz = faceNormals[t * 3 + 2];
    const key = `${Math.round(pos.getX(i) * 400)},${Math.round(pos.getY(i) * 400)},${Math.round(pos.getZ(i) * 400)}`;
    const list = buckets.get(key);
    let sx = fnx;
    let sy = fny;
    let sz = fnz;
    if (list && list.length > 1) {
      for (let k = 0; k < list.length; k++) {
        const oi = list[k];
        if (oi === i) continue;
        const ot = Math.floor(oi / 3);
        const onx = faceNormals[ot * 3];
        const ony = faceNormals[ot * 3 + 1];
        const onz = faceNormals[ot * 3 + 2];
        if (fnx * onx + fny * ony + fnz * onz >= creaseCos) {
          sx += onx;
          sy += ony;
          sz += onz;
        }
      }
    }
    const inv = 1 / (Math.hypot(sx, sy, sz) || 1);
    normals[i * 3] = sx * inv;
    normals[i * 3 + 1] = sy * inv;
    normals[i * 3 + 2] = sz * inv;
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return tracker.geo(geo);
}

/** 柔和粉蓝/矢车菊淡蓝 + 鼠尾草绿滨海绣球灌木贴图（取代高饱和电光蓝） */
function createSoftCoastalHydrangeaTexNear(THREE, tracker, seed = 7711) {
  const sz = 256;
  const c = makeNearCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeNearRng(seed);
  ctx.clearRect(0, 0, sz, sz);
  const sageLeaves = ['#3e5c4a', '#4f725b', '#63886d', '#799c80', '#92b095'];
  const powderBlues = ['#9bb8da', '#b0cae6', '#c5daf0', '#dae8f6', '#eef4fa'];

  for (let i = 0; i < 145; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.pow(rng(), 0.62) * 90;
    const lx = sz * 0.5 + Math.cos(ang) * rad * 1.06;
    const ly = sz * 0.52 + Math.sin(ang) * rad * 0.88;
    const hBias = (1 - ly / sz) * 0.62 + rng() * 0.38;
    const ci = Math.min(sageLeaves.length - 1, Math.max(0, Math.floor(hBias * sageLeaves.length)));
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rng() * Math.PI * 2);
    ctx.fillStyle = sageLeaves[ci];
    ctx.beginPath();
    ctx.ellipse(0, 0, 11 + rng() * 11, 6 + rng() * 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (let f = 0; f < 26; f++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.pow(rng(), 0.72) * 76;
    const fx = sz * 0.5 + Math.cos(ang) * rad;
    const fy = sz * 0.45 + Math.sin(ang) * rad * 0.80;
    const pr = 5.2 + rng() * 4.8;
    ctx.fillStyle = powderBlues[Math.floor(rng() * powderBlues.length)];
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(pa) * pr * 0.52, fy + Math.sin(pa) * pr * 0.52, pr * 0.50, pr * 0.38, pa, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f8f3e3';
    ctx.beginPath();
    ctx.arc(fx, fy, pr * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 清澈透沙浅蓝月光单潮池构造器（羽化透底显白沙 + 极柔低对比微涟漪，彻底告别斜斑马纹与橙灯柱反光！） */
function createClearSandTidepool(THREE, tracker, {
  radiusX = 1.05,
  radiusZ = 0.60,
  seed = 31,
  y = 0.066,
} = {}) {
  const g = new THREE.Group();
  const rng = makeNearRng(seed * 613 + 17);
  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const p3 = rng() * Math.PI * 2;
  const contourPts = [];
  const segs = 36;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const mod = 1.0 + 0.14 * Math.cos(2 * a + p1) + 0.10 * Math.sin(3 * a + p2) + 0.05 * Math.cos(5 * a + p3);
    contourPts.push(new THREE.Vector2(Math.cos(a) * radiusX * mod, Math.sin(a) * radiusZ * mod));
  }
  const shape = new THREE.Shape();
  const lastPt = contourPts[contourPts.length - 1];
  shape.moveTo((lastPt.x + contourPts[0].x) * 0.5, (lastPt.y + contourPts[0].y) * 0.5);
  for (let i = 0; i < contourPts.length; i++) {
    const curr = contourPts[i];
    const next = contourPts[(i + 1) % contourPts.length];
    shape.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
  }
  shape.closePath();

  const geo = tracker.geo(new THREE.ShapeGeometry(shape, 16));
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const spanX = Math.max(0.01, bb.max.x - bb.min.x);
  const spanY = Math.max(0.01, bb.max.y - bb.min.y);
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - bb.min.x) / spanX, (pos.getY(i) - bb.min.y) / spanY);
  }
  uv.needsUpdate = true;
  geo.rotateX(-Math.PI * 0.5);

  const fogUniforms = THREE.UniformsUtils && THREE.UniformsLib && THREE.UniformsLib.fog
    ? THREE.UniformsUtils.clone(THREE.UniformsLib.fog)
    : {
        fogDensity: { value: 0.00025 },
        fogNear: { value: 1 },
        fogFar: { value: 2000 },
        fogColor: { value: new THREE.Color(0x000000) },
      };
  const uniforms = Object.assign(fogUniforms, {
    uTime: { value: 0 },
    uNight: { value: 0.85 },
    uDusk: { value: 0.0 },
    uRain: { value: 0.0 },
    uOpacity: { value: 0.36 },
    uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uRippleAge: { value: 10.0 },
  });
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms,
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float uTime;
      uniform float uNight;
      uniform float uDusk;
      uniform float uRain;
      uniform float uOpacity;
      uniform vec2 uRippleCenter;
      uniform float uRippleAge;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        // 柔和径向透沙羽化边缘（中心清透显白沙，边沿渐隐入湿沙）
        float edgeFeather = smoothstep(1.0, 0.36, r);
        if (edgeFeather <= 0.002) discard;

        // 极低对比柔和月光微涟漪（彻底杜绝任何斜向斑马纹！）
        float m1 = sin(vWorldPos.x * 3.1 + vWorldPos.z * 2.4 - uTime * 1.15);
        float m2 = cos(vWorldPos.x * 2.2 - vWorldPos.z * 3.6 + uTime * 0.85);
        float gentleWave = 0.5 + 0.5 * (m1 * 0.55 + m2 * 0.45);
        float shimmer = 0.90 + 0.10 * gentleWave;

        vec3 V = normalize(cameraPosition - vWorldPos);
        // 物理 Schlick Fresnel（与新版 3A 海面光学体系统一）
        float fresnel = 0.02 + 0.98 * pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0);
        float viewGrazing = 0.24 + 0.58 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.2);

        // 物理线性空间清澈浅蓝月光水色（经 tonemapping + colorspace 输出后通透显白沙、绝不泛白过曝）
        vec3 shallowBlue = mix(vec3(0.14, 0.33, 0.56), vec3(0.12, 0.24, 0.44), uNight * 0.65);
        vec3 moonSheen = mix(vec3(0.42, 0.64, 0.88), vec3(0.74, 0.52, 0.40), uDusk * 0.68);
        float moonPatch = exp(-dot(p - vec2(0.08, -0.14), p - vec2(0.08, -0.14)) * 2.6) * 0.32;
        vec3 col = mix(shallowBlue, moonSheen, clamp(fresnel * 0.58 + viewGrazing * 0.26 + moonPatch, 0.0, 0.72)) * shimmer;

        // 主角踏水触发的轻盈同心水波纹
        float stepRing = 0.0;
        if (uRippleAge < 1.8) {
          float rd = length(vUv - uRippleCenter);
          float rad = uRippleAge * 0.36;
          stepRing = exp(-pow((rd - rad) * 28.0, 2.0)) * (1.0 - uRippleAge / 1.8) * 0.36;
          col += vec3(0.60, 0.78, 0.94) * stepRing;
        }

        float alpha = clamp((uOpacity * (0.60 + 0.40 * viewGrazing) + stepRing * 0.42 + uRain * 0.08) * edgeFeather, 0.0, 0.44);
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  mesh.renderOrder = 4;
  g.add(mesh);

  let lastTime = 0;
  g.material = null; // 使用内部 shader uOpacity，避免外部覆盖成实色块
  g.update = (elapsed = 0, env = null) => {
    const dt = Math.max(0, Math.min(0.25, elapsed - lastTime));
    lastTime = elapsed;
    uniforms.uTime.value = elapsed;
    if (env) {
      if (typeof env.nightFactor === 'number') uniforms.uNight.value = env.nightFactor;
      if (typeof env.duskFactor === 'number') uniforms.uDusk.value = env.duskFactor;
      if (typeof env.rainIntensity === 'number') uniforms.uRain.value = env.rainIntensity;
    }
    if (uniforms.uRippleAge.value < 2.0) uniforms.uRippleAge.value += dt;
  };
  g.triggerRipple = (lx = 0, lz = 0) => {
    uniforms.uRippleCenter.value.set(
      THREE.MathUtils.clamp(0.5 + lx / (radiusX * 2.2), 0.15, 0.85),
      THREE.MathUtils.clamp(0.5 - lz / (radiusZ * 2.2), 0.15, 0.85)
    );
    uniforms.uRippleAge.value = 0.0;
  };
  return g;
}

export function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'beach_near_layer';

  const sampleCliffY =
    built && built.group && built.group.userData && typeof built.group.userData.sampleCliffY === 'function'
      ? built.group.userData.sampleCliffY
      : (wx, wz) => {
          const vx = wx - 0.5;
          const vz = wz + 0.3;
          const distWalk = Math.abs(vz - 0.2);
          const walkBlend = THREE.MathUtils.smoothstep(distWalk, 2.0, 2.8);
          const hill = Math.sin(vx * 0.22) * 0.18 + Math.cos(vz * 0.45) * 0.12;
          const eastRise = vx > 15.5 && vz < -3.2 ? (vx - 15.5) * 0.08 : 0;
          return hill * walkBlend * 0.7 + eastRise - 0.006;
        };
  const softHydrangeaTex = createSoftCoastalHydrangeaTexNear(THREE, tracker, 7711);
  const softenBlueBush = (cluster, styleName) => {
    if (!cluster || styleName !== 'frostBloom' || !softHydrangeaTex) return;
    cluster.traverse((ch) => {
      if (ch && ch.isMesh && ch.material && ch.material.depthWrite !== false && ch.material.alphaTest >= 0.2 && ch.material.map) {
        ch.material.map = softHydrangeaTex;
        ch.material.roughness = 0.86;
        ch.material.needsUpdate = true;
      }
    });
  };

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || (meta && meta.walkBounds) || {
    minX: -22.5,
    maxX: 22.5,
    minZ: -2.4,
    maxZ: 2.8,
  };
  const fgEdgeZ = walkBounds.maxZ + 0.72; // 3.52（严守步行南界之外）

  // 共享 PBR 凹凸与粗糙度贴图（严禁把 worldTex 共享贴图塞入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && worldTex.bumps.wood) || null;
  const roughWood = (worldTex && worldTex.roughness && worldTex.roughness.wood) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;

  const whiteStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xecf3fc,
    bumpMap: bumpAshlar,
    bumpScale: 0.024,
    roughnessMap: roughAshlar,
    roughness: 0.62,
    metalness: 0.06,
  }));

  const limestonePbr = createCoastalLimestonePbrSet(THREE, tracker, 4181);
  const coastalReefMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: limestonePbr.map,
    normalMap: limestonePbr.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: limestonePbr.roughnessMap || roughAshlar,
    color: 0xc2ccd6,
    emissive: 0x121d2d,
    emissiveIntensity: 0.06,
    roughness: 0.88,
    metalness: 0.03,
  }));
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(coastalReefMat, { waterY: -3.4, cacheTag: 'beach_near_reef' });
  }

  const seaPineBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a2c22,
    bumpMap: bumpWood,
    bumpScale: 0.028,
    roughnessMap: roughWood,
    roughness: 0.88,
    metalness: 0.03,
  }));

  const goldAccentMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c46e,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2636,
    bumpMap: bumpIron,
    bumpScale: 0.015,
    roughness: 0.38,
    metalness: 0.84,
  }));

  const seaGlowJewelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.92,
    roughness: 0.14,
    metalness: 0.18,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const rainReactiveMats = [
    { mat: whiteStoneMat, dryR: 0.62, wetR: 0.22 },
    { mat: coastalReefMat, dryR: 0.88, wetR: 0.44 },
  ];

  /* ==========================================================================
   * 【〇】清剿低模塑料绿球（全局审图铁律）：
   *    精确匹配并可逆隐藏 scenes/beach.js 白沙湾边缘 4 处低模二十面体绿球+球体蒲苇丛
   *    ([-10.3, 2.35], [-10.1, -2.35], [-4.1, -2.55], [-4.8, 2.75])，
   *    在原位换装细腻多层 H.createLayeredFoliageCluster 滨海野花/常春藤灌丛。
   * ========================================================================== */
  const maskedGreenBlobs = [];
  if (built && built.group && typeof built.group.traverse === 'function') {
    built.group.traverse((obj) => {
      if (
        obj &&
        obj.isGroup &&
        obj.children &&
        obj.children.length === 5 &&
        obj.position &&
        obj.position.y > 0.005 &&
        obj.position.y < 0.06
      ) {
        const c0 = obj.children[0];
        const c4 = obj.children[4];
        const firstIsGreenIco =
          c0 &&
          c0.isMesh &&
          c0.geometry &&
          c0.geometry.type === 'IcosahedronGeometry' &&
          c0.material &&
          c0.material.color &&
          c0.material.color.getHex() === 0x5c8f68;
        const lastIsPlumeSphere =
          c4 &&
          c4.isMesh &&
          c4.geometry &&
          c4.geometry.type === 'SphereGeometry' &&
          c4.material &&
          c4.material.color &&
          c4.material.color.getHex() === 0xe6dec8;
        if (firstIsGreenIco && lastIsPlumeSphere) {
          maskedGreenBlobs.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        }
      }
    });
  }

  // 在原 4 处周边换装细腻手绘多层滨海冰花/蔷薇/常春藤灌丛（精调第 3 簇移至 -4.48, -2.46，彻底脱离木栈道护栏与海崖栅栏零穿插！）
  const replacedCoveClumps = [
    { x: -10.65, y: 0.062, z: 2.38, styleA: 'frostBloom', styleB: 'ivy', w: 1.32, h: 0.88, seed: 811 },
    { x: -10.35, y: 0.018, z: -2.42, styleA: 'ivy', styleB: 'frostBloom', w: 1.24, h: 0.84, seed: 812 },
    { x: -4.48, y: 0.018, z: -2.46, styleA: 'frostBloom', styleB: 'rose', w: 0.84, h: 0.60, seed: 813, accentOx: 0.12, accentOz: 0.08 },
    { x: -12.15, y: 0.012, z: 2.95, styleA: 'ivy', styleB: 'frostBloom', w: 1.18, h: 0.76, seed: 814 },
  ];
  for (let i = 0; i < replacedCoveClumps.length; i++) {
    const rc = replacedCoveClumps[i];
    const rcY = sampleCliffY(rc.x, rc.z) + (rc.y - 0.018);
    const bushMain = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: rc.styleA,
      width: rc.w,
      height: rc.h,
      depth: rc.w * 0.82,
      layers: 7,
      swayAmp: 0.048,
      seed: rc.seed,
      withShadow: true,
    });
    softenBlueBush(bushMain, rc.styleA);
    bushMain.position.set(rc.x, rcY, rc.z);
    group.add(bushMain);
    foliageAnimators.push(bushMain);

    const bushAccent = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: rc.styleB,
      width: rc.w * 0.72,
      height: rc.h * 0.68,
      depth: rc.w * 0.66,
      layers: 5,
      swayAmp: 0.052,
      seed: rc.seed + 29,
      withShadow: false,
    });
    softenBlueBush(bushAccent, rc.styleB);
    const ox = rc.accentOx !== undefined ? rc.accentOx : (i % 2 === 0 ? 0.28 : -0.26);
    const oz = rc.accentOz !== undefined ? rc.accentOz : 0.14;
    bushAccent.position.set(rc.x + ox, sampleCliffY(rc.x + ox, rc.z + oz) + (rc.y - 0.018), rc.z + oz);
    group.add(bushAccent);
    foliageAnimators.push(bushAccent);
  }

  /* ==========================================================================
   * 【一】R2 电影级前景框景（z >= fgEdgeZ = 3.52，严格留空中央视野与 4 机位）
   * ========================================================================== */

  // 1. 左右上角探入画面的海风弯曲古松枝桠与垂花藤
  //    右侧锚点刻意让开月虹灯塔投影区间（x_proj ≈ +3.7），完整守护灯塔旋转光束与穹顶！
  function addCoastalPineBough({
    rootX,
    rootY,
    rootZ,
    dirSign, // +1 从左向右探入 | -1 从右向左探入
    canopyStyleA,
    canopyStyleB,
    vineStyleA,
    vineStyleB,
    seedBase,
    reach = 3.0,
    includeVines = true,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    // 饱经海风吹弯的沧桑古松主干斜枝（TubeGeometry）
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.52, 0.30),
      new THREE.Vector3(dirSign * reach * 0.35, 0.16, 0.08),
      new THREE.Vector3(dirSign * reach * 0.70, -0.26, -0.18),
      new THREE.Vector3(dirSign * reach, -0.42, -0.36),
    ]);
    const mainBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 16, 0.105, 7, false)),
      seaPineBarkMat
    );
    pivot.add(mainBranch);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.30, 0.12, 0.06),
      new THREE.Vector3(dirSign * reach * 0.58, -0.56, -0.32),
      new THREE.Vector3(dirSign * reach * 0.84, -0.84, -0.48),
    ]);
    const subBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 12, 0.060, 6, false)),
      seaPineBarkMat
    );
    pivot.add(subBranch);

    const twigCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.58, -0.14, -0.12),
      new THREE.Vector3(dirSign * reach * 0.82, 0.10, -0.24),
      new THREE.Vector3(dirSign * reach * 1.04, 0.02, -0.34),
    ]);
    const twigBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(twigCurve, 10, 0.036, 6, false)),
      seaPineBarkMat
    );
    pivot.add(twigBranch);

    const canopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleA,
      width: 2.75,
      height: 1.65,
      depth: 1.55,
      layers: 9,
      swayAmp: 0.055,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopyA.position.set(dirSign * reach * 0.78, -0.18, -0.22);
    pivot.add(canopyA);
    foliageAnimators.push(canopyA);

    const canopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleB,
      width: 2.15,
      height: 1.38,
      depth: 1.32,
      layers: 7,
      swayAmp: 0.060,
      seed: seedBase + 2,
      withShadow: false,
    });
    canopyB.position.set(dirSign * reach * 0.44, -0.62, -0.40);
    pivot.add(canopyB);
    foliageAnimators.push(canopyB);

    if (includeVines) {
      const vineA = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: vineStyleA,
        width: 1.32,
        height: 1.65,
        depth: 0.44,
        layers: 5,
        swayAmp: 0.068,
        seed: seedBase + 3,
        withShadow: false,
      });
      vineA.position.set(dirSign * reach * 0.86, -0.26, -0.34);
      pivot.add(vineA);
      foliageAnimators.push(vineA);

      const vineB = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: vineStyleB,
        width: 1.05,
        height: 1.45,
        depth: 0.36,
        layers: 4,
        swayAmp: 0.064,
        seed: seedBase + 4,
        withShadow: false,
      });
      vineB.position.set(dirSign * reach * 0.50, -0.64, -0.46);
      pivot.add(vineB);
      foliageAnimators.push(vineB);
    }

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.61, dirSign });
  }

  // 主画面左上探枝外撤至极西外缘并取消垂挂蓝紫藤，彻底清理别墅左上老虎窗前无根蓝紫叶！
  addCoastalPineBough({
    rootX: -15.6,
    rootY: 8.45,
    rootZ: fgEdgeZ + 2.65,
    dirSign: 1,
    canopyStyleA: 'oak',
    canopyStyleB: 'snowPine',
    vineStyleA: 'ivy',
    vineStyleB: 'ivy',
    seedBase: 111,
    reach: 1.85,
    includeVines: false,
  });
  addCoastalPineBough({
    rootX: 8.65,
    rootY: 7.95,
    rootZ: fgEdgeZ + 3.08,
    dirSign: -1,
    canopyStyleA: 'snowPine',
    canopyStyleB: 'oak',
    vineStyleA: 'ivy',
    vineStyleB: 'ivy',
    seedBase: 211,
    reach: 2.55,
    includeVines: true,
  });

  // 漫游至西侧海滨别墅与东侧灯塔远端时的呼应海松探枝（去除西侧紫藤垂叶避免遮挡西老虎窗）
  addCoastalPineBough({
    rootX: -24.8,
    rootY: 8.25,
    rootZ: fgEdgeZ + 2.45,
    dirSign: 1,
    canopyStyleA: 'oak',
    canopyStyleB: 'snowPine',
    vineStyleA: 'ivy',
    vineStyleB: 'ivy',
    seedBase: 311,
    reach: 2.35,
    includeVines: false,
  });
  addCoastalPineBough({
    rootX: 24.4,
    rootY: 7.55,
    rootZ: fgEdgeZ + 2.45,
    dirSign: -1,
    canopyStyleA: 'snowPine',
    canopyStyleB: 'oak',
    vineStyleA: 'ivy',
    vineStyleB: 'ivy',
    seedBase: 411,
    reach: 2.65,
    includeVines: true,
  });

  // 2. 前景左右底角自然断层海蚀灰岩群与砾石海草咬合（适度收小左下 fgRockSpecs[0..1]，零肥皂块）
  const fgRockSpecs = [
    { x: -10.45, y: 0.06, z: fgEdgeZ + 1.02, rx: 0.96, ry: 0.48, rz: 0.76, s: 11.4, bush: 'frostBloom', pebbles: true },
    { x: -8.95, y: 0.02, z: fgEdgeZ + 0.84, rx: 0.68, ry: 0.34, rz: 0.56, s: 14.8, bush: 'ivy', pebbles: true },
    { x: 7.85, y: 0.05, z: fgEdgeZ + 0.84, rx: 0.98, ry: 0.50, rz: 0.78, s: 21.6, bush: 'rose', pebbles: true },
    { x: 16.85, y: 0.10, z: fgEdgeZ + 0.96, rx: 1.32, ry: 0.64, rz: 0.96, s: 26.2, bush: 'frostBloom', pebbles: true },
  ];
  for (let i = 0; i < fgRockSpecs.length; i++) {
    const rk = fgRockSpecs[i];
    const rkGroundY = sampleCliffY(rk.x, rk.z);
    const rockMesh = new THREE.Mesh(
      createSculptedCoastalRockGeo(THREE, tracker, rk.rx, rk.ry, rk.rz, rk.s),
      coastalReefMat
    );
    rockMesh.position.set(rk.x, rkGroundY + rk.y - 0.05, rk.z);
    rockMesh.receiveShadow = true;
    group.add(rockMesh);

    // 紧贴主岩脚的自然伴生碎岩块，打破单体孤岩感
    const compX = rk.x + (rk.x < 0 ? rk.rx * 0.62 : -rk.rx * 0.62);
    const compZ = rk.z - rk.rz * 0.28;
    const companionRock = new THREE.Mesh(
      createSculptedCoastalRockGeo(THREE, tracker, rk.rx * 0.42, rk.ry * 0.46, rk.rz * 0.44, rk.s + 3.7),
      coastalReefMat
    );
    companionRock.position.set(compX, sampleCliffY(compX, compZ) + rk.y - 0.07, compZ);
    companionRock.rotation.y = i * 1.15 + 0.4;
    companionRock.receiveShadow = true;
    group.add(companionRock);

    const sh = H.createContactShadowDecal(tracker, {
      w: rk.rx * 2.45,
      d: rk.rz * 2.45,
      opacity: 0.44,
      y: 0,
    });
    sh.position.set(rk.x, rkGroundY + 0.014, rk.z);
    group.add(sh);

    if (rk.pebbles) {
      // 低饱和暖沙灰小棱角风化石砾（scale 0.35-0.58，色调 #8e8a82，彻底撤除光滑蓝豆）
      const gritCount = 6;
      const gritRng = makeNearRng(910 + i * 23);
      const rawGrit = new THREE.DodecahedronGeometry(0.085, 0);
      const gritGeo = rawGrit.index ? rawGrit.toNonIndexed() : rawGrit;
      if (rawGrit.index) rawGrit.dispose();
      const gPos = gritGeo.attributes.position;
      for (let gi = 0; gi < gPos.count; gi++) {
        const gx = gPos.getX(gi);
        const gy = gPos.getY(gi);
        const gz = gPos.getZ(gi);
        const jit = 0.82 + 0.34 * noise3Near(gx * 12.0 + i * 3.1, gy * 12.0 - 1.7, gz * 12.0 + 4.3, 910 + i);
        gPos.setXYZ(gi, gx * 1.18 * jit, (gy < 0 ? gy * 0.28 : gy * 0.48) * jit, gz * 0.88 * jit);
      }
      gPos.needsUpdate = true;
      gritGeo.computeVertexNormals();
      const gritMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x8e8a82,
        roughness: 0.92,
        metalness: 0.02,
        flatShading: true,
      }));
      const gritInst = new THREE.InstancedMesh(tracker.geo(gritGeo), gritMat, gritCount);
      gritInst.receiveShadow = true;
      const gritDummy = new THREE.Object3D();
      const gritCol = new THREE.Color();
      const spreadR = Math.max(rk.rx, rk.rz) * 1.12;
      for (let gi = 0; gi < gritCount; gi++) {
        const ang = (gi / gritCount) * Math.PI * 2 + gritRng() * 0.7;
        const rad = spreadR * (0.58 + gritRng() * 0.42);
        const sc = 0.35 + gritRng() * 0.23;
        const px = rk.x + Math.cos(ang) * rad;
        const pz = rk.z - 0.14 + Math.sin(ang) * rad;
        gritDummy.position.set(px, sampleCliffY(px, pz) + 0.012, pz);
        gritDummy.rotation.set((gritRng() - 0.5) * 0.24, gritRng() * Math.PI * 2, (gritRng() - 0.5) * 0.24);
        gritDummy.scale.set(sc * (0.9 + gritRng() * 0.24), sc, sc * (0.85 + gritRng() * 0.24));
        gritDummy.updateMatrix();
        gritInst.setMatrixAt(gi, gritDummy.matrix);
        const tone = 0.86 + gritRng() * 0.20;
        gritCol.setRGB(tone * 1.01, tone * 0.99, tone * 0.95);
        gritInst.setColorAt(gi, gritCol);
      }
      gritInst.instanceMatrix.needsUpdate = true;
      if (gritInst.instanceColor) gritInst.instanceColor.needsUpdate = true;
      group.add(gritInst);
    }

    if (rk.bush) {
      const crevice = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: rk.bush,
        width: rk.rx * 1.18,
        height: Math.max(0.46, rk.ry * 1.38),
        depth: rk.rz * 1.05,
        layers: 6,
        swayAmp: 0.042,
        seed: 510 + i * 19,
        withShadow: false,
      });
      softenBlueBush(crevice, rk.bush);
      const bx = rk.x + (rk.x < 0 ? rk.rx * 0.56 : -rk.rx * 0.56);
      const bz = rk.z - 0.18;
      crevice.position.set(bx, sampleCliffY(bx, bz) - 0.03, bz);
      group.add(crevice);
      foliageAnimators.push(crevice);
    }
  }

  // 前景南侧两翼白石观海低栏柱与绳索护栏段（逐柱按 sampleCliffY 落座并向下延伸基座 0.18m 深埋地形，分段顺坡连接彻底消除 6-13cm 浮空！）
  const lowParapetSegments = [
    [-17.4, -10.8],
    [7.4, 12.6],
    [15.8, 19.6],
  ];
  const bollardProfile = [
    new THREE.Vector2(0.002, -0.18),
    new THREE.Vector2(0.195, -0.18),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.18, 0.10),
    new THREE.Vector2(0.125, 0.18),
    new THREE.Vector2(0.14, 0.36),
    new THREE.Vector2(0.105, 0.62),
    new THREE.Vector2(0.145, 0.72),
    new THREE.Vector2(0.135, 0.80),
    new THREE.Vector2(0.075, 0.88),
    new THREE.Vector2(0.002, 0.92),
  ];
  const bollardGeo = tracker.geo(new THREE.LatheGeometry(bollardProfile, 12));
  const bollardCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  const curbGeo = tracker.geo(new THREE.BoxGeometry(1, 0.34, 0.24));
  const railBarGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 1, 8));
  railBarGeo.rotateZ(Math.PI * 0.5);

  const bollardCoords = [];
  const curbSubSpans = [];
  const railZ = fgEdgeZ + 0.08; // 3.60

  for (let s = 0; s < lowParapetSegments.length; s++) {
    const [x0, x1] = lowParapetSegments[s];
    const len = x1 - x0;
    const count = Math.max(3, Math.round(len / 1.85) + 1);
    const segPts = [];
    for (let k = 0; k < count; k++) {
      const bx = x0 + (k / (count - 1)) * len;
      const by = sampleCliffY(bx, railZ);
      bollardCoords.push({ x: bx, y: by });
      segPts.push({ x: bx, y: by });
    }
    for (let k = 0; k < segPts.length - 1; k++) {
      curbSubSpans.push({ a: segPts[k], b: segPts[k + 1] });
    }
  }

  const tmpObj = new THREE.Object3D();
  const bollardInst = new THREE.InstancedMesh(bollardGeo, whiteStoneMat, bollardCoords.length);
  const capInst = new THREE.InstancedMesh(bollardCapGeo, goldAccentMat, bollardCoords.length);
  for (let i = 0; i < bollardCoords.length; i++) {
    const { x: bx, y: by } = bollardCoords[i];
    tmpObj.position.set(bx, by, railZ);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    bollardInst.setMatrixAt(i, tmpObj.matrix);

    tmpObj.position.set(bx, by + 0.96, railZ);
    tmpObj.updateMatrix();
    capInst.setMatrixAt(i, tmpObj.matrix);

    const bsh = H.createContactShadowDecal(tracker, { w: 0.62, d: 0.62, opacity: 0.36, y: 0 });
    bsh.position.set(bx, by + 0.014, railZ);
    group.add(bsh);
  }
  bollardInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  group.add(bollardInst, capInst);

  for (let i = 0; i < curbSubSpans.length; i++) {
    const { a, b } = curbSubSpans[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const spanLen = Math.hypot(dx, dy);
    const slope = Math.atan2(dy, dx);
    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5;

    const curb = new THREE.Mesh(curbGeo, whiteStoneMat);
    curb.scale.set(spanLen + 0.14, 1, 1);
    curb.position.set(midX, midY - 0.03, railZ);
    curb.rotation.z = slope;
    curb.receiveShadow = true;

    const topRail = new THREE.Mesh(railBarGeo, goldAccentMat);
    topRail.scale.set(spanLen, 1, 1);
    topRail.position.set(midX, midY + 0.72, railZ);
    topRail.rotation.z = slope;
    group.add(curb, topRail);
  }

  /* ==========================================================================
   * 【二】R3 中景海滨别墅露台、观海拱窗与灯塔石桥拱门解积木化
   * ========================================================================== */

  // 1. 别墅外廊 4 跨柱侧耳座起拱哥特尖拱券（拱跨收束于 5 根科林斯白柱净空之间：柱身半径 0.21 -> 内缘 ±1.015，
  //    拱外半宽 0.97 起拱于 y = 4.32 柱侧耳座、拱顶 5.44 承托檐口，彻底消除拱脚穿入石柱内部与碰撞白色木栏杆！）
  const villaPorticoBays = [-20.475, -18.025, -15.575, -13.125];
  const porticoArchOuterW = 0.97;
  const porticoArchInnerW = 0.79;
  const porticoArchRise = 1.12; // 4.32 -> 5.44
  const porticoArchShape = new THREE.Shape();
  porticoArchShape.moveTo(-porticoArchOuterW, 0);
  porticoArchShape.quadraticCurveTo(-porticoArchOuterW, porticoArchRise * 0.64, 0, porticoArchRise);
  porticoArchShape.quadraticCurveTo(porticoArchOuterW, porticoArchRise * 0.64, porticoArchOuterW, 0);
  porticoArchShape.lineTo(porticoArchInnerW, 0);
  porticoArchShape.quadraticCurveTo(porticoArchInnerW, (porticoArchRise - 0.18) * 0.64, 0, porticoArchRise - 0.18);
  porticoArchShape.quadraticCurveTo(-porticoArchInnerW, (porticoArchRise - 0.18) * 0.64, -porticoArchInnerW, 0);
  porticoArchShape.closePath();
  const porticoArchGeo = tracker.geo(new THREE.ExtrudeGeometry(porticoArchShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  porticoArchGeo.translate(0, 0, -0.13);

  const porticoGoldRimShape = new THREE.Shape();
  porticoGoldRimShape.moveTo(-(porticoArchInnerW + 0.04), 0);
  porticoGoldRimShape.quadraticCurveTo(-(porticoArchInnerW + 0.04), (porticoArchRise - 0.14) * 0.64, 0, porticoArchRise - 0.14);
  porticoGoldRimShape.quadraticCurveTo(porticoArchInnerW + 0.04, (porticoArchRise - 0.14) * 0.64, porticoArchInnerW + 0.04, 0);
  porticoGoldRimShape.lineTo(porticoArchInnerW, 0);
  porticoGoldRimShape.quadraticCurveTo(porticoArchInnerW, (porticoArchRise - 0.18) * 0.64, 0, porticoArchRise - 0.18);
  porticoGoldRimShape.quadraticCurveTo(-porticoArchInnerW, (porticoArchRise - 0.18) * 0.64, -porticoArchInnerW, 0);
  porticoGoldRimShape.closePath();
  const porticoGoldRimGeo = tracker.geo(new THREE.ExtrudeGeometry(porticoGoldRimShape, {
    depth: 0.30,
    bevelEnabled: false,
    curveSegments: 18,
  }));
  porticoGoldRimGeo.translate(0, 0, -0.15);

  const impostBracketGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.14, 0.30));
  const impostLowerGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.10, 0.24));
  const keystoneGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.22, 0.34));

  for (let i = 0; i < villaPorticoBays.length; i++) {
    const bayX = villaPorticoBays[i];
    const bayG = new THREE.Group();
    bayG.position.set(bayX, 4.32, -2.88);
    const archMesh = new THREE.Mesh(porticoArchGeo, whiteStoneMat);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    const goldRim = new THREE.Mesh(porticoGoldRimGeo, goldAccentMat);
    const keystone = new THREE.Mesh(keystoneGeo, whiteStoneMat);
    keystone.position.set(0, porticoArchRise - 0.04, 0);
    bayG.add(archMesh, goldRim, keystone);
    // 左右柱侧雕花起拱耳座（贴合圆柱外侧面 ±1.015，绝不落入柱心！）
    [-1, 1].forEach((sgn) => {
      const impTop = new THREE.Mesh(impostBracketGeo, whiteStoneMat);
      impTop.position.set(sgn * 0.92, -0.07, 0);
      const impBot = new THREE.Mesh(impostLowerGeo, goldAccentMat);
      impBot.position.set(sgn * 0.95, -0.17, 0);
      bayG.add(impTop, impBot);
    });
    group.add(bayG);
  }

  // 2. 别墅 3 扇法式落地拱窗保留 scenes/beach.js 原生半圆石券套与凹进窗框，彻底消除双拱窗重影！

  // 3. 灯塔雪白石栈桥入口观海哥特白石拱门（按 sampleCliffY 落座并补建埋地石墩，零浮空零重叠）
  const causewayArchGroup = new THREE.Group();
  const causewayArchGroundY = sampleCliffY(13.2, -3.15);
  causewayArchGroup.position.set(13.2, causewayArchGroundY, -3.15);
  const causewayArch = H.createExtrudedGothicArch(tracker, {
    width: 2.34,
    height: 4.18,
    frameWidth: 0.28,
    depth: 0.38,
    springRatio: 0.64,
    color: 0xedf4fc,
    accentColor: 0xe8c776,
    tracery: false,
    stainedGlass: false,
    pillarBases: true,
    withShadow: true,
  });
  causewayArchGroup.add(causewayArch);
  // 拱门双脚埋地石基墩（延伸至 -0.24m 深扎崖坡确保零漏缝）
  [-1.31, 1.31].forEach((fx) => {
    const footing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.28, 0.56)), whiteStoneMat);
    footing.position.set(fx, -0.12, 0);
    causewayArchGroup.add(footing);
  });

  // 拱顶星盘指南冠饰与冰晶自发光宝珠（零 PointLight）
  const compassRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.025, 8, 22)), goldAccentMat);
  compassRing.position.set(0, 4.46, 0);
  const compassGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), seaGlowJewelMat);
  compassGem.position.set(0, 4.46, 0);
  const compassSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.045, 0.34, 6)), goldAccentMat);
  compassSpire.position.set(0, 4.86, 0);
  causewayArchGroup.add(compassRing, compassGem, compassSpire);
  group.add(causewayArchGroup);

  // 4. 海风轻扬的雪瓷白半透露台帷幔与东段领地皇家蓝纹章旗（H.createDrapedFabricBanner）
  //    (a) 别墅外廊 4 幅雪瓷半透束腰海风帷幔（移至柱间内侧净空区 x = [-21.04, -19.91, -13.69, -12.56], z = -3.08,
  //        挂于 y = 4.30 香槟金帘杆下，底缘 1.58 > 1.42 木栏杆顶，距石柱 >= 17.5cm，彻底告别穿柱/穿拱/穿栏！）
  [[-20.475], [-13.125]].forEach(([bx]) => {
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 1.98, 8)), goldAccentMat);
    rod.rotation.z = Math.PI * 0.5;
    rod.position.set(bx, 4.30, -3.08);
    group.add(rod);
  });
  const curtainXs = [-21.04, -19.91, -13.69, -12.56];
  for (let i = 0; i < curtainXs.length; i++) {
    const drape = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.50,
      height: 2.72,
      primaryColor: '#f2f7ff',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.06,
      swallowtail: false,
      tieBack: true,
      fringe: false,
      withRod: false,
      anchor: 'top',
    });
    if (drape.clothMesh && drape.clothMesh.material) {
      drape.clothMesh.material.transparent = true;
      drape.clothMesh.material.opacity = 0.76;
      drape.clothMesh.material.depthWrite = false;
      drape.clothMesh.material.emissive = new THREE.Color(0x2d4160);
      drape.clothMesh.material.emissiveIntensity = 0.16;
    }
    drape.position.set(curtainXs[i], 4.30, -3.08);
    group.add(drape);
    bannerAnimators.push({ banner: drape, phase: i * 1.15, mult: 0.92 });
  }

  //    (b) 灯塔石桥拱门双侧皇家蓝冰晶纹章燕尾垂旗
  const archBannerSpecs = [
    { x: 11.72, y: 3.64, z: -2.92, ry: -0.10, emblem: 'crystal' },
    { x: 14.68, y: 3.64, z: -2.92, ry: 0.10, emblem: 'crystal' },
  ];
  for (let i = 0; i < archBannerSpecs.length; i++) {
    const ab = archBannerSpecs[i];
    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.66,
      height: 2.04,
      primaryColor: '#1658eb',
      accentColor: '#e8c776',
      emblem: ab.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(ab.x, ab.y, ab.z);
    b.rotation.y = ab.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: 4.2 + i * 1.35, mult: 1.0 });
  }

  //    (c) 东海崖观景段独立雕花白石旗柱（按 sampleCliffY 落座并向下埋地 0.18m 确保零浮空）
  const standardPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.052, 3.85, 8));
  const standardBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.25, 0.52, 8));
  const standardFinialGeo = tracker.geo(new THREE.OctahedronGeometry(0.088, 0));
  const coastalStandards = [
    { x: 16.25, z: -2.15, primary: '#1e40af', accent: '#f3d27a', emblem: 'fleur' },
  ];
  for (let i = 0; i < coastalStandards.length; i++) {
    const cs = coastalStandards[i];
    const csGroundY = sampleCliffY(cs.x, cs.z);
    const sg = new THREE.Group();
    sg.position.set(cs.x, csGroundY, cs.z);
    const base = new THREE.Mesh(standardBaseGeo, whiteStoneMat);
    base.position.y = 0.08;
    const pole = new THREE.Mesh(standardPoleGeo, forgedIronMat);
    pole.position.y = 1.98;
    const finial = new THREE.Mesh(standardFinialGeo, goldAccentMat);
    finial.position.y = 3.98;
    sg.add(base, pole, finial);

    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.68,
      height: 1.92,
      primaryColor: cs.primary,
      accentColor: cs.accent,
      emblem: cs.emblem,
      swallowtail: true,
      fringe: true,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(0, 3.66, 0.12);
    sg.add(b);
    sg.add(H.createContactShadowDecal(tracker, { w: 0.92, d: 0.92, opacity: 0.38, y: 0.014 }));
    group.add(sg);
    bannerAnimators.push({ banner: b, phase: 7.4 + i * 1.6, mult: 1.18 });
  }

  /* ==========================================================================
   * 【三】R4 5 处高反光潮汐镜面水洼（H.createWetPuddleMirror）+ 全员接触阴影去悬浮
   * ========================================================================== */

  // 1. 白沙湾清澈透沙浅蓝月光单潮池 @ (-6.95, 0.066, 1.46)（彻底脱离浮木沙堆，零斜斑马纹）+ 3 处石面柔光湿镜
  const wetSandRingCanvas = makeNearCanvas(256, 256);
  let wetSandRingTex = null;
  if (wetSandRingCanvas) {
    const wctx = wetSandRingCanvas.getContext('2d');
    const wg = wctx.createRadialGradient(128, 128, 36, 128, 128, 124);
    wg.addColorStop(0.0, 'rgba(118, 106, 88, 0.28)');
    wg.addColorStop(0.55, 'rgba(128, 115, 96, 0.20)');
    wg.addColorStop(0.80, 'rgba(138, 125, 106, 0.08)');
    wg.addColorStop(1.0, 'rgba(146, 132, 114, 0.0)');
    wctx.fillStyle = wg;
    wctx.fillRect(0, 0, 256, 256);
    wetSandRingTex = new THREE.CanvasTexture(wetSandRingCanvas);
    if ('SRGBColorSpace' in THREE) wetSandRingTex.colorSpace = THREE.SRGBColorSpace;
    wetSandRingTex.needsUpdate = true;
    tracker.tex(wetSandRingTex);
  }

  const puddleConfigs = [
    // 白沙湾唯一清澈透沙单潮池（按 sampleCliffY 动态贴合白沙湾顶面）
    { x: -6.95, y: sampleCliffY(-6.95, 1.46) + 0.072, z: 1.46, rx: 1.05, rz: 0.60, col: 0x8cc2ec, baseOp: 0.36, alwaysRipple: true, seed: 31, wetSandHalo: true, clearSandPool: true },
    // 海滨别墅白石露台微湿镜面（terraceDeck 顶面 y = 0.15）
    { x: -17.85, y: 0.162, z: -0.55, rx: 1.44, rz: 0.88, col: 0xa6cef5, baseOp: 0.34, alwaysRipple: false, seed: 63 },
    // 崖顶石板小径中央潮露镜洼（按 sampleCliffY 精准贴地）
    { x: 0.65, y: sampleCliffY(0.65, 0.88) + 0.022, z: 0.88, rx: 1.42, rz: 0.82, col: 0x92c5f4, baseOp: 0.34, alwaysRipple: false, seed: 79 },
    // 东段灯塔观景步道湿润洼地（按 sampleCliffY 精准贴地）
    { x: 10.55, y: sampleCliffY(10.55, -0.75) + 0.022, z: -0.75, rx: 1.44, rz: 0.84, col: 0x88c4f4, baseOp: 0.36, alwaysRipple: false, seed: 97 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    if (pc.wetSandHalo && wetSandRingTex) {
      const wetHaloGeo = tracker.geo(new THREE.PlaneGeometry(pc.rx * 2.85, pc.rz * 2.85));
      wetHaloGeo.rotateX(-Math.PI * 0.5);
      const wetHaloMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: wetSandRingTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }));
      const wetHalo = new THREE.Mesh(wetHaloGeo, wetHaloMat);
      wetHalo.position.set(pc.x, pc.y - 0.002, pc.z);
      wetHalo.rotation.y = 0.14;
      group.add(wetHalo);
    }
    const puddle = pc.clearSandPool
      ? createClearSandTidepool(THREE, tracker, {
          radiusX: pc.rx,
          radiusZ: pc.rz,
          seed: pc.seed,
          y: pc.y,
        })
      : H.createWetPuddleMirror(tracker, {
          radiusX: pc.rx,
          radiusZ: pc.rz,
          color: pc.col,
          opacity: pc.baseOp,
          seed: pc.seed,
          ripples: true,
          alwaysRipple: pc.alwaysRipple,
          y: pc.y,
          lampColor: 0x9ec5ea,
        });
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);
    puddleEntries.push({
      puddle,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      alwaysRipple: pc.alwaysRipple,
      lastStepRipple: -10,
    });
  }

  // 2. 全员扎根接触阴影贴花（H.createContactShadowDecal）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y: 0,
      shape,
      color: 0x0d1728,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  // (a) 别墅 5 根外廊立柱柱础阴影（台基顶面 y = 0.52）
  const villaColXs = [-21.7, -19.25, -16.8, -14.35, -11.9];
  for (let i = 0; i < villaColXs.length; i++) {
    addShadow(villaColXs[i], 0.532, -2.88, 1.15, 1.15, 0.42, 'rect');
  }

  // (b) 别墅石砌露台边缘、石阶与星夜晚宴圆桌 + 4 把晚宴椅（露台顶面 y = 0.15）
  addShadow(-15.5, sampleCliffY(-15.5, 1.05) + 0.014, 1.05, 11.4, 1.10, 0.36, 'rect'); // 露台前缘
  addShadow(-9.68, sampleCliffY(-9.68, -0.40) + 0.014, -0.40, 1.85, 2.85, 0.38, 'rect'); // 露台石阶
  addShadow(-14.8, 0.160, -1.35, 3.05, 3.05, 0.44, 'oval'); // 晚宴圆桌
  const banquetChairAngles = [0.18, 1.72, 3.32, 4.88];
  for (let i = 0; i < banquetChairAngles.length; i++) {
    const a = banquetChairAngles[i];
    addShadow(-14.8 + Math.cos(a) * 1.50, 0.160, -1.35 + Math.sin(a) * 1.50, 0.84, 0.84, 0.34, 'oval');
  }

  // (c) 连贯木栈观景台、衔接连廊、石踏步、旧浮木与西端滨海指路木牌
  addShadow(-6.8, sampleCliffY(-6.8, -1.55) + 0.014, -1.55, 3.55, 2.95, 0.42, 'rect');
  addShadow(-9.05, sampleCliffY(-9.05, -1.42) + 0.014, -1.42, 2.55, 1.95, 0.38, 'rect'); // 露台-观景台衔接木栈连廊
  addShadow(-6.8, sampleCliffY(-6.8, -0.26) + 0.068, -0.26, 2.20, 0.72, 0.30, 'rect');
  addShadow(-9.4, sampleCliffY(-9.4, 1.95) + 0.068, 1.95, 1.85, 0.56, 0.16, 'oval');
  addShadow(-20.4, sampleCliffY(-20.4, -1.65) + 0.014, -1.65, 0.82, 0.82, 0.38, 'oval');

  // (d) 崖边观海木长椅、东西双雕花石灯笼、灯塔调频水晶石碑、艾丽丝 NPC（全部按 sampleCliffY 精准贴地）
  addShadow(2.65, sampleCliffY(2.65, -1.95) + 0.014, -1.95, 2.18, 0.96, 0.22, 'oval');
  addShadow(-3.55, sampleCliffY(-3.55, -1.95) + 0.014, -1.95, 1.38, 1.38, 0.42, 'oval');
  addShadow(8.6, sampleCliffY(8.6, -1.95) + 0.014, -1.95, 1.38, 1.38, 0.42, 'oval');
  addShadow(13.4, sampleCliffY(13.4, -0.95) + 0.014, -0.95, 1.32, 1.32, 0.42, 'oval');
  addShadow(-8.65, sampleCliffY(-8.65, 0.00) + 0.068, 0.00, 1.05, 0.62, 0.46, 'oval'); // 艾丽丝脚底贴地接触阴影

  // (d2) 主角希尔维亚双靴贴地柔和椭圆双层接触阴影（实时零 GC 跟随 playerX / playerZ，彻底消除漂浮感）
  const playerContactShadow = new THREE.Group();
  const playerShadowCore = H.createContactShadowDecal(tracker, {
    width: 0.96,
    depth: 0.44,
    opacity: 0.56,
    y: 0,
    shape: 'oval',
    color: 0x091120,
  });
  const playerShadowSoft = H.createContactShadowDecal(tracker, {
    width: 1.48,
    depth: 0.72,
    opacity: 0.28,
    y: -0.002,
    shape: 'oval',
    color: 0x0d182d,
  });
  playerContactShadow.add(playerShadowSoft, playerShadowCore);
  playerContactShadow.position.set(-1.6, sampleCliffY(-1.6, 0.7) + 0.022, 0.7);
  group.add(playerContactShadow);

  // (e) 悬崖北缘 13 根风化旧木栏柱脚接触阴影（按 sampleCliffY 与 scenes/beach.js 同步对齐）
  for (let i = 0; i < 13; i++) {
    const fx = -5.00 + i * 1.38;
    const fz = -3.22 + Math.sin(i * 0.65) * 0.22;
    addShadow(fx, sampleCliffY(fx, fz) + 0.014, fz, 0.56, 0.56, 0.34, 'oval');
  }

  // (f) 既有前景风化海礁与斜风海树底部接触阴影（按 sampleCliffY 精准贴地）
  const existingFgGrounds = [
    [-19.8, 4.4, 2.6, 2.4, 0.38],
    [20.6, 4.2, 2.4, 2.2, 0.38],
    [-22.2, -2.5, 2.1, 2.0, 0.38],
    [-15.2, 4.3, 2.8, 2.1, 0.40],
    [14.2, 4.5, 3.0, 2.2, 0.40],
    [21.8, 1.2, 3.2, 2.5, 0.40],
  ];
  for (let i = 0; i < existingFgGrounds.length; i++) {
    const [gx, gz, gw, gd, op] = existingFgGrounds[i];
    addShadow(gx, sampleCliffY(gx, gz) + 0.014, gz, gw, gd, op, 'oval');
  }

  /* ==========================================================================
   * 【四】R7 克制低空近地花丛微萤与露台暖光微尘（总数 53 <= 55，size 6-8，opacity 0.18-0.28，严守 y ∈ [0.4, 1.75] 绝不飘入海面/拱门/礁岩前！）
   * ========================================================================== */
  const dustConfigs = [
    // 近地中央野花草甸微萤（y ∈ [0.45, 1.59]）
    {
      x: 0.8, y: 1.02, z: 1.05, rz: 0,
      opts: {
        count: 16,
        width: 7.2,
        height: 1.14,
        depth: 2.2,
        colors: [0xffe9a8, 0xfef3c7, 0xbae6fd],
        size: 7.0,
        opacity: 0.22,
        speed: 0.22,
        seed: 701,
      },
    },
    // 野餐茶歇席与近地花丛微光（y ∈ [0.44, 1.52]）
    {
      x: -3.2, y: 0.98, z: 1.65, rz: 0,
      opts: {
        count: 11,
        width: 4.2,
        height: 1.08,
        depth: 1.8,
        colors: [0xffe9a8, 0xfff8e6, 0xbae6fd],
        size: 6.5,
        opacity: 0.20,
        speed: 0.20,
        seed: 702,
      },
    },
    // 海滨别墅露台暖灯近地微尘（y ∈ [0.53, 1.71]）
    {
      x: -14.8, y: 1.12, z: -1.15, rz: 0,
      opts: {
        count: 16,
        width: 6.4,
        height: 1.18,
        depth: 2.4,
        colors: [0xffe4a8, 0xfff3d4, 0xfde68a],
        size: 7.5,
        opacity: 0.26,
        speed: 0.20,
        seed: 703,
      },
    },
    // 东段石灯笼与花丛暖光微尘（y ∈ [0.50, 1.62]）
    {
      x: 8.6, y: 1.06, z: -1.85, rz: 0,
      opts: {
        count: 10,
        width: 3.6,
        height: 1.12,
        depth: 1.8,
        colors: [0xffe9a8, 0xfef3c7, 0xbae6fd],
        size: 7.0,
        opacity: 0.22,
        speed: 0.22,
        seed: 704,
      },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 【五】动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor !== undefined ? safeEnv.nightFactor : 0.85;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 拱门星盘冰晶微芒与雨天石材湿润 PBR 响应（严格控曝 <= 1.26）
    seaGlowJewelMat.emissiveIntensity = Math.min(
      1.26,
      0.56 + dusk * 0.22 + night * 0.36 + lightning * 0.20 + Math.sin(elapsed * 2.6) * 0.10
    );
    compassGem.rotation.y = elapsed * 0.65;

    const wetT = Math.min(1, rain * 1.15);
    for (let i = 0; i < rainReactiveMats.length; i++) {
      const rm = rainReactiveMats[i];
      rm.mat.roughness = THREE.MathUtils.lerp(rm.dryR, rm.wetR, wetT);
    }

    // 2. 前景海松枝桠、垂花藤与替换后的滨海灌丛随海风摇曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.016 + wind * 0.036;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.22 + wind * 1.45) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.88 + bs.seed) * boughAmp * 0.45;
    }

    // 3. 别墅半透露台帷幔与领地皇家蓝纹章旗随海风轻拂
    const baseBannerStrength = 0.52 + wind * 1.65;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, baseBannerStrength * ba.mult);
    }

    // 4. 5 处潮汐水镜与露台湿石镜面：联动雨风波动 + 主角踏水微涟漪 + 主角双靴柔和接触阴影实时贴地
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    if (px !== null && pz !== null) {
      let groundY = sampleCliffY(px, pz) + 0.020;
      if (px < -10.1 && px > -20.9 && pz < 1.0 && pz > -3.2) {
        groundY = 0.160; // 别墅白石露台顶面
      } else if (Math.hypot((px + 7.3) / 4.35, (pz - 0.45) / 3.05) < 1.0) {
        groundY = sampleCliffY(px, pz) + 0.068; // 白沙贝壳湾顶面
      }
      playerContactShadow.position.set(px, groundY, pz);
    }
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        const tideBonus = pe.alwaysRipple ? 0.14 : 0;
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.68 + tideBonus + rain * 0.42));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.90) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 海雾月光微尘与滨海星萤粒子漂浮
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedGreenBlobs.length; i++) {
      try {
        maskedGreenBlobs[i].obj.visible = maskedGreenBlobs[i].prevVisible;
      } catch (_) {}
    }
    maskedGreenBlobs.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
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
