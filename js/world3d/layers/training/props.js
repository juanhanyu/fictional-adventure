/**
 * js/world3d/layers/training/props.js
 * 公爵府 · 砂地练武场（training）— 英雄级核心道具景与原著轻小说微交互层（R5 / R6 / R7 / R8）
 *
 * 规范铁律：
 *   - 零 import 语句；统一通过 enhanceProps(THREE, ctx, built) 注入依赖
 *   - 零新增 PointLight（所有 H.createCarvedLanternPost 设 withLight: false，改用暖光晕地面贴花供 Bloom 呼吸）
 *   - Headless Node 兼容（makeSafeCanvas 判空）；update() 零每帧 GC；全资源由 tracker 统一释放
 *   - 三大英雄道具景 + 3 处原著轻小说质感 [E] 微交互（严避既有 4 交互、3 出口与贝阿特丽丝 NPC）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 定制橡木树桩切面年轮贴图（同心年轮 + 放射干裂纹 + 树皮外缘） */
function createStumpRingTex(THREE, tracker) {
  const sz = 256;
  const cx = 128;
  const cy = 128;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#4a311e';
  ctx.fillRect(0, 0, sz, sz);

  const woodGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 114);
  woodGrad.addColorStop(0.0, '#966b43');
  woodGrad.addColorStop(0.45, '#be9263');
  woodGrad.addColorStop(0.84, '#d9b589');
  woodGrad.addColorStop(0.92, '#7d5636');
  woodGrad.addColorStop(1.0, '#3e2718');
  ctx.fillStyle = woodGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  for (let r = 10; r < 110; r += 7) {
    ctx.strokeStyle = r < 52 ? 'rgba(84, 52, 28, 0.36)' : 'rgba(116, 78, 44, 0.28)';
    ctx.lineWidth = (r % 14 === 0) ? 2.1 : 1.3;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const wobble = Math.sin(a * 3 + r * 0.12) * 2.2 + Math.cos(a * 5 - r * 0.08) * 1.4;
      const px = cx + Math.cos(a) * (r + wobble);
      const py = cy + Math.sin(a) * (r + wobble);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 放射干裂细纹
  ctx.strokeStyle = 'rgba(46, 28, 14, 0.52)';
  ctx.lineWidth = 2.0;
  [0.45, 2.35, 4.4].forEach((a) => {
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
    ctx.lineTo(cx + Math.cos(a + 0.06) * 96, cy + Math.sin(a + 0.06) * 96);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 定制深色湿润腐殖花土贴图（供中空石砌花箱内凹植土层使用） */
function createRichSoilTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#33241a';
  ctx.fillRect(0, 0, sz, sz);
  let s = 918273;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 1800; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 1 + rng() * 3.4;
    const pick = rng();
    ctx.fillStyle = pick < 0.45
      ? 'rgba(26, 17, 11, 0.65)'
      : pick < 0.85
        ? 'rgba(72, 52, 36, 0.55)'
        : 'rgba(136, 128, 118, 0.42)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 定制橡木板条纹桶身贴图（由 tracker.tex 管理释放） */
function createBarrelStaveTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#6f482b';
  ctx.fillRect(0, 0, 256, 256);
  const staves = 12;
  const sw = 256 / staves;
  for (let i = 0; i < staves; i++) {
    const shade = (i % 3 === 0) ? '#7a5031' : (i % 3 === 1 ? '#674226' : '#734a2c');
    ctx.fillStyle = shade;
    ctx.fillRect(i * sw + 1.5, 0, sw - 3, 256);
    ctx.fillStyle = 'rgba(28, 16, 8, 0.55)';
    ctx.fillRect(i * sw, 0, 2.2, 256);
    ctx.fillStyle = 'rgba(255, 226, 185, 0.08)';
    ctx.fillRect(i * sw + 4, 0, 3, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 定制桶内山泉清水漫反射与同心涟漪法线贴图（深浅透底渐变 + 桶壁暖影 + 微弱同心波纹，彻底告别纯蓝塑料片） */
function createBarrelWaterSuite(THREE, tracker) {
  const sz = 256;
  const cx = 128;
  const cy = 128;
  const c = makeSafeCanvas(sz, sz);
  const nc = makeSafeCanvas(sz, sz);
  if (!c) return { map: null, normalMap: null };
  const ctx = c.getContext('2d');
  if (!ctx) return { map: null, normalMap: null };

  // 透底深浅水色：中心透出深暗橡木桶底、中圈清冽泉青、外缘微映湿润橡木桶壁与天光亮圈
  const grad = ctx.createRadialGradient(cx - 12, cy - 14, 6, cx, cy, 126);
  grad.addColorStop(0.00, '#2a5a78');
  grad.addColorStop(0.32, '#3d7999');
  grad.addColorStop(0.64, '#5da0be');
  grad.addColorStop(0.84, '#4e7588');
  grad.addColorStop(0.95, '#3b4a52');
  grad.addColorStop(1.00, '#2b2824');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  // 柔和晨曦天光透射反光区（偏左上方自然高光，绝非死板纯蓝平涂）
  const skyGlint = ctx.createRadialGradient(cx - 34, cy - 32, 4, cx - 26, cy - 24, 72);
  skyGlint.addColorStop(0.0, 'rgba(232, 248, 255, 0.44)');
  skyGlint.addColorStop(0.5, 'rgba(176, 224, 248, 0.18)');
  skyGlint.addColorStop(1.0, 'rgba(176, 224, 248, 0.0)');
  ctx.fillStyle = skyGlint;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  // 细腻同心涟漪微亮/微暗波纹环
  for (let r = 18; r < 118; r += 16) {
    ctx.strokeStyle = 'rgba(225, 246, 255, 0.18)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx + 6, cy - 4, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(20, 52, 74, 0.16)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx + 6, cy - 4, r + 3.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  const mapTex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = 4;
  mapTex.needsUpdate = true;

  // 同心微涟漪法线贴图（驱动清漆高光呈现真实水面细波）
  let normalMap = null;
  if (nc) {
    const nCtx = nc.getContext('2d');
    if (nCtx) {
      const img = nCtx.createImageData(sz, sz);
      const dst = img.data;
      const hf = new Float32Array(sz * sz);
      for (let y = 0; y < sz; y++) {
        for (let x = 0; x < sz; x++) {
          const dx = x - (cx + 6);
          const dy = y - (cy - 4);
          const dist = Math.hypot(dx, dy);
          const wave = Math.sin(dist * 0.38) * Math.exp(-dist * 0.011) * 0.62
            + Math.sin(x * 0.14 + y * 0.11) * 0.14;
          hf[y * sz + x] = wave;
        }
      }
      for (let y = 0; y < sz; y++) {
        const ym = Math.max(0, y - 1);
        const yp = Math.min(sz - 1, y + 1);
        for (let x = 0; x < sz; x++) {
          const xm = Math.max(0, x - 1);
          const xp = Math.min(sz - 1, x + 1);
          const gx = (hf[y * sz + xp] - hf[y * sz + xm]) * 1.6;
          const gy = (hf[yp * sz + x] - hf[ym * sz + x]) * 1.6;
          const inv = 1 / Math.hypot(gx, gy, 1.0);
          const i4 = (y * sz + x) << 2;
          dst[i4] = Math.round(((-gx * inv) * 0.5 + 0.5) * 255);
          dst[i4 + 1] = Math.round(((-gy * inv) * 0.5 + 0.5) * 255);
          dst[i4 + 2] = Math.round(((1.0 * inv) * 0.5 + 0.5) * 255);
          dst[i4 + 3] = 255;
        }
      }
      nCtx.putImageData(img, 0, 0);
      normalMap = new THREE.CanvasTexture(nc);
      normalMap.needsUpdate = true;
      tracker.tex(normalMap);
    }
  }
  return { map: tracker.tex(mapTex), normalMap };
}

/** 定制雪瓷雕石微孔石纹漫反射与凹凸贴图（供前景贵族石长凳使用，告别塑料灰块） */
function createCarvedStoneBenchSuite(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  const nc = makeSafeCanvas(sz, sz);
  if (!c) return { map: null, normalMap: null };
  const ctx = c.getContext('2d');
  if (!ctx) return { map: null, normalMap: null };

  let s = 44219;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  ctx.fillStyle = '#dde5f0';
  ctx.fillRect(0, 0, sz, sz);

  // 大理石浅灰蓝云纹与细腻风化石斑
  for (let i = 0; i < 22; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 18 + rng() * 52;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rng() > 0.45 ? 'rgba(176, 190, 210, 0.24)' : 'rgba(248, 251, 255, 0.28)');
    g.addColorStop(1, 'rgba(220, 230, 242, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // 细腻斜向天然石脉
  ctx.strokeStyle = 'rgba(140, 156, 178, 0.22)';
  ctx.lineWidth = 1.4;
  for (let v = 0; v < 7; v++) {
    let vx = rng() * sz;
    let vy = 0;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    for (let st = 0; st < 8; st++) {
      vx += (rng() - 0.35) * 28;
      vy += sz / 8;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }
  // 微石粒砂孔
  for (let i = 0; i < 2400; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 255, 255, 0.18)' : 'rgba(116, 128, 146, 0.14)';
    ctx.fillRect(px, py, 1.3, 1.3);
  }

  const mapTex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.wrapS = THREE.RepeatWrapping;
  mapTex.wrapT = THREE.RepeatWrapping;
  mapTex.repeat.set(2, 1.5);
  mapTex.needsUpdate = true;

  let normalMap = null;
  if (nc) {
    const nCtx = nc.getContext('2d');
    if (nCtx) {
      const img = nCtx.createImageData(sz, sz);
      const dst = img.data;
      const hf = new Float32Array(sz * sz);
      for (let i = 0; i < hf.length; i++) {
        hf[i] = (rng() - 0.5) * 0.45 + Math.sin(i * 0.017) * 0.15;
      }
      for (let y = 0; y < sz; y++) {
        const ym = (y + sz - 1) % sz;
        const yp = (y + 1) % sz;
        for (let x = 0; x < sz; x++) {
          const xm = (x + sz - 1) % sz;
          const xp = (x + 1) % sz;
          const gx = (hf[y * sz + xp] - hf[y * sz + xm]) * 1.4;
          const gy = (hf[yp * sz + x] - hf[ym * sz + x]) * 1.4;
          const inv = 1 / Math.hypot(gx, gy, 1.0);
          const i4 = (y * sz + x) << 2;
          dst[i4] = Math.round(((-gx * inv) * 0.5 + 0.5) * 255);
          dst[i4 + 1] = Math.round(((-gy * inv) * 0.5 + 0.5) * 255);
          dst[i4 + 2] = Math.round(((1.0 * inv) * 0.5 + 0.5) * 255);
          dst[i4 + 3] = 255;
        }
      }
      nCtx.putImageData(img, 0, 0);
      normalMap = new THREE.CanvasTexture(nc);
      normalMap.wrapS = THREE.RepeatWrapping;
      normalMap.wrapT = THREE.RepeatWrapping;
      normalMap.repeat.set(2, 1.5);
      normalMap.needsUpdate = true;
      tracker.tex(normalMap);
    }
  }
  return { map: tracker.tex(mapTex), normalMap };
}

/** 定制精细斜纹毛呢/亚麻布料贴图（供前景石凳叠放骑士披风与护手布使用，告别光滑塑料皂） */
function createWovenClothTex(THREE, tracker, baseHex = '#1c4466', trimHex = '#d8b464', seed = 71) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  let s = seed * 9973 + 17;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, sz, sz);

  // 斜纹呢绒经纬纹理
  for (let y = 0; y < sz; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255, 255, 255, 0.055)' : 'rgba(8, 14, 24, 0.085)';
    ctx.fillRect(0, y, sz, 1.6);
  }
  for (let x = 0; x < sz; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? 'rgba(255, 255, 255, 0.04)' : 'rgba(8, 14, 24, 0.065)';
    ctx.fillRect(x, 0, 1.5, sz);
  }
  // 柔和织物纤维噪点
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(rng() * sz, rng() * sz, 2.2, 1.2);
  }
  // 边缘精致香槟金刺绣滚边条
  if (trimHex) {
    ctx.strokeStyle = trimHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, sz - 24, sz - 24);
    ctx.strokeStyle = 'rgba(255, 244, 200, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(20, 20, sz - 40, sz - 40);
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 定制 3D 弓起卷曲红枫落叶簇（InstancedMesh 零每帧 GC；纯 alphaTest 裁切、无透明底边、彻底移除硬边灰圆阴影底盘） */
function createCurledMapleLeafScatter(THREE, tracker, worldTex, {
  count = 22,
  width = 5.2,
  depth = 2.4,
  scale = 0.90,
  seed = 201,
} = {}) {
  const g = new THREE.Group();
  g.name = `training_curled_maple_cluster_${seed}`;
  let s = (seed * 2654435761) >>> 0;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // 4×4 细分 3D 微卷红枫落叶网格（柔和贴沙微拱，严控翘起高度杜绝红叶直立刺出感）
  const leafGeo = tracker.geo(new THREE.PlaneGeometry(0.22, 0.22, 4, 4));
  leafGeo.rotateX(-Math.PI * 0.5);
  const pos = leafGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const r2 = lx * lx + lz * lz;
    const arch = Math.cos(lx * 12.0) * 0.003 + r2 * 0.36 + Math.max(0, lz) * 0.014;
    pos.setY(i, arch);
  }
  pos.needsUpdate = true;
  leafGeo.computeVertexNormals();

  const leafTex = worldTex && typeof worldTex.leafSprite === 'function' ? worldTex.leafSprite('maple') : null;
  const leafMat = tracker.mat(new THREE.MeshStandardMaterial({
    name: 'training_maple_leaf_mat',
    map: leafTex,
    color: 0xffffff,
    transparent: false,
    alphaTest: 0.5,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));

  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, count);
  leafInst.name = 'training_curled_maple_leaves';
  leafInst.receiveShadow = false;
  leafInst.castShadow = false;

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  const palette = [0xd94836, 0xe86a3a, 0xc7382c, 0xf08c42, 0xb83227];
  const entries = [];

  for (let i = 0; i < count; i++) {
    const lx = (rng() - 0.5) * width;
    const lz = (rng() - 0.5) * depth;
    const ry = rng() * Math.PI * 2;
    const tiltX = (rng() - 0.5) * 0.06;
    const tiltZ = (rng() - 0.5) * 0.06;
    const sc = scale * (0.72 + rng() * 0.44);
    const phase = rng() * Math.PI * 2;

    entries.push({ lx, lz, ry, tiltX, tiltZ, sc, phase });

    dummy.position.set(lx, 0.009, lz);
    dummy.rotation.set(tiltX, ry, tiltZ);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    leafInst.setMatrixAt(i, dummy.matrix);

    cTmp.setHex(palette[Math.floor(rng() * palette.length)]);
    if (typeof leafInst.setColorAt === 'function') leafInst.setColorAt(i, cTmp);
  }
  leafInst.instanceMatrix.needsUpdate = true;
  if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
  g.add(leafInst);

  g.update = function update(elapsed, env) {
    const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.3;
    const amp = 0.014 + Math.min(0.055, wind * 0.05);
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const wobble = Math.sin(elapsed * (1.8 + wind * 1.6) + e.phase) * amp;
      dummy.position.set(e.lx, 0.009 + Math.max(0, wobble * 0.03), e.lz);
      dummy.rotation.set(e.tiltX + wobble, e.ry + wobble * 0.25, e.tiltZ - wobble * 0.5);
      dummy.scale.setScalar(e.sc);
      dummy.updateMatrix();
      leafInst.setMatrixAt(i, dummy.matrix);
    }
    leafInst.instanceMatrix.needsUpdate = true;
  };

  return g;
}

export function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'training_props_layer';

  // 安全延迟事件队列（dispose 清空，零原生 timer 泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共用 PBR 漫反射、法线与粗糙度纹理引用（严禁把 worldTex 共享贴图塞进 tracker.tex）
  const bumpWood = (worldTex && worldTex.bumps && (worldTex.bumps.walnut || worldTex.bumps.wood)) || null;
  const normWood = (worldTex && worldTex.normals && (worldTex.normals.walnut || worldTex.normals.wood)) || null;
  const roughWood = (worldTex && worldTex.roughness && (worldTex.roughness.walnut || worldTex.roughness.wood)) || null;
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const normAshlar = (worldTex && worldTex.normals && worldTex.normals.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const bumpTapestry = (worldTex && worldTex.bumps && worldTex.bumps.tapestry) || null;

  const darkPlankSuite = (worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('dark') : null) || null;
  const warmPlankSuite = (worldTex && typeof worldTex.woodPlanks === 'function' ? worldTex.woodPlanks('warm') : null) || null;
  const darkPlankMap = (darkPlankSuite && (darkPlankSuite.map || (darkPlankSuite.isTexture ? darkPlankSuite : null))) || null;
  const warmPlankMap = (warmPlankSuite && (warmPlankSuite.map || (warmPlankSuite.isTexture ? warmPlankSuite : null))) || null;
  const barkRaw = (worldTex && typeof worldTex.bark === 'function' ? worldTex.bark('ancient') : null) || null;
  const barkMap = (barkRaw && (barkRaw.isTexture ? barkRaw : barkRaw.map)) || darkPlankMap;
  const limestoneRaw = (worldTex && typeof worldTex.carvedLimestone === 'function' ? worldTex.carvedLimestone('porcelain') : null) || null;
  const limestoneMap = (limestoneRaw && (limestoneRaw.isTexture ? limestoneRaw : limestoneRaw.map)) || null;

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: darkPlankMap ? 0x9e7d64 : 0x4c311f,
    map: darkPlankMap,
    ...(normWood ? { normalMap: normWood, normalScale: new THREE.Vector2(0.55, 0.55) } : { bumpMap: bumpWood, bumpScale: 0.018 }),
    roughnessMap: (darkPlankSuite && darkPlankSuite.roughnessMap) || roughWood,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const honeyOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: warmPlankMap ? 0xc7a078 : 0x865c3a,
    map: warmPlankMap,
    ...(normWood ? { normalMap: normWood, normalScale: new THREE.Vector2(0.45, 0.45) } : { bumpMap: bumpWood, bumpScale: 0.014 }),
    roughnessMap: (warmPlankSuite && warmPlankSuite.roughnessMap) || roughWood,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const stumpBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: barkMap ? 0x9b826d : 0x503622,
    map: barkMap,
    ...(normWood ? { normalMap: normWood, normalScale: new THREE.Vector2(0.72, 0.72) } : { bumpMap: bumpWood, bumpScale: 0.032 }),
    roughness: 0.88,
    metalness: 0.02,
  }));

  const stumpRingTex = createStumpRingTex(THREE, tracker);
  const stumpTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4e8d6,
    map: stumpRingTex,
    ...(normWood ? { normalMap: normWood, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    roughness: 0.80,
    metalness: 0.02,
  }));

  const soilTex = createRichSoilTex(THREE, tracker);
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: soilTex,
    roughness: 0.96,
    metalness: 0.01,
  }));

  const barrelTex = createBarrelStaveTex(THREE, tracker);
  const barrelWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc29770,
    map: barrelTex,
    ...(normWood ? { normalMap: normWood, normalScale: new THREE.Vector2(0.42, 0.42) } : { bumpMap: bumpWood, bumpScale: 0.020 }),
    roughness: 0.74,
    metalness: 0.04,
  }));

  const bluestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa6b2c2,
    map: limestoneMap,
    ...(normAshlar ? { normalMap: normAshlar, normalScale: new THREE.Vector2(0.42, 0.42) } : { bumpMap: bumpAshlar, bumpScale: 0.024 }),
    roughnessMap: roughAshlar,
    roughness: 0.76,
    metalness: 0.06,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2634,
    bumpMap: bumpIron,
    bumpScale: 0.014,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.85,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2bf69,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const silverBladeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2ecf8,
    roughness: 0.20,
    metalness: 0.90,
  }));

  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2e1b,
    roughness: 0.64,
    metalness: 0.12,
  }));

  const cloakTex = createWovenClothTex(THREE, tracker, '#1b4260', '#d8b464', 71);
  const cloakTealMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: cloakTex ? 0xffffff : 0x1f4959,
    ...(cloakTex ? { map: cloakTex } : {}),
    bumpMap: bumpTapestry,
    bumpScale: 0.018,
    roughness: 0.92,
    metalness: 0.02,
  }));

  const linenTex = createWovenClothTex(THREE, tracker, '#e7decb', '#2658b8', 89);
  const linenClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: linenTex ? 0xffffff : 0xe5dcc8,
    ...(linenTex ? { map: linenTex } : {}),
    bumpMap: bumpTapestry,
    bumpScale: 0.014,
    roughness: 0.93,
    metalness: 0.01,
  }));

  const benchStoneSuite = createCarvedStoneBenchSuite(THREE, tracker);
  const porcelainBenchMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: benchStoneSuite.map ? 0xf6f9fd : 0xe2eaf5,
    ...(benchStoneSuite.map ? { map: benchStoneSuite.map } : {}),
    ...(benchStoneSuite.normalMap
      ? { normalMap: benchStoneSuite.normalMap, normalScale: new THREE.Vector2(0.46, 0.46) }
      : (normAshlar ? { normalMap: normAshlar, normalScale: new THREE.Vector2(0.40, 0.40) } : {})),
    roughnessMap: roughAshlar,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const velvetPadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2016,
    bumpMap: bumpTapestry,
    bumpScale: 0.012,
    roughness: 0.94,
    metalness: 0.02,
  }));

  const ropeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb7996e,
    roughness: 0.92,
  }));

  const frostCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.75,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
  }));

  const barrelWaterSuite = createBarrelWaterSuite(THREE, tracker);
  const barrelWaterMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: barrelWaterSuite.map ? 0xdff4ff : 0x5ca6cb,
    ...(barrelWaterSuite.map ? { map: barrelWaterSuite.map } : {}),
    ...(barrelWaterSuite.normalMap ? { normalMap: barrelWaterSuite.normalMap, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
    emissive: new THREE.Color(0x0c314c),
    emissiveIntensity: 0.10,
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.86,
  }));

  const barrelBottomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26180f,
    roughness: 0.94,
    metalness: 0.02,
  }));

  function makeRoundedRectShape(w, d, r) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const rad = Math.min(r, hw * 0.9, hd * 0.9);
    const sh = new THREE.Shape();
    sh.moveTo(-hw + rad, -hd);
    sh.lineTo(hw - rad, -hd);
    sh.quadraticCurveTo(hw, -hd, hw, -hd + rad);
    sh.lineTo(hw, hd - rad);
    sh.quadraticCurveTo(hw, hd, hw - rad, hd);
    sh.lineTo(-hw + rad, hd);
    sh.quadraticCurveTo(-hw, hd, -hw, hd - rad);
    sh.lineTo(-hw, -hd + rad);
    sh.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
    return sh;
  }

  function buildFoldedClothGeo(w, d, thickness, segX = 16, segZ = 14, seed = 1, frontDrop = 0) {
    const geo = tracker.geo(new THREE.BoxGeometry(w, thickness, d, segX, 1, segZ));
    const p = geo.attributes.position;
    const hw = w * 0.5;
    const hd = d * 0.5;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const nx = vx / hw; // [-1, 1]
      const nz = vz / hd; // [-1, 1]
      const isTop = vy > 0;
      // 四角自然圆收与边缘柔捏
      const cornerSoft = Math.max(0, (nx * nx + nz * nz) - 1.25) * 0.24;
      const sx = vx * (1 - cornerSoft * 0.14);
      const sz = vz * (1 - cornerSoft * 0.14);
      // 多频率布料折浪褶皱（绝无塑料肥皂块感）
      const foldA = Math.sin(nx * 5.2 + nz * 2.1 + seed) * 0.0085;
      const foldB = Math.cos(nz * 6.4 - nx * 3.1 + seed * 1.7) * 0.0060;
      const crown = (1 - Math.min(1, nx * nx * 0.55 + nz * nz * 0.55)) * 0.012;
      // 前沿自然重力垂坠弯折
      let dropY = 0;
      let pullZ = 0;
      if (frontDrop > 0 && nz > 0.45) {
        const t = (nz - 0.45) / 0.55;
        dropY = -t * t * frontDrop;
        pullZ = -t * t * frontDrop * 0.24;
      }
      const edgePinch = 1 - Math.min(0.45, Math.pow(Math.max(Math.abs(nx), Math.abs(nz)), 3) * 0.42);
      const newY = (isTop ? thickness * 0.5 * edgePinch + crown : -thickness * 0.5 * edgePinch) + foldA + foldB + dropY;
      p.setXYZ(i, sx, newY, sz + pullZ);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  const rainWetMats = [walnutMat, honeyOakMat, barrelWoodMat, bluestoneMat, porcelainBenchMat];
  const baseRoughness = [0.72, 0.68, 0.74, 0.76, 0.72];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];

  /* ==========================================================================
   * 【一】英雄景 ① · 浪人叔叔雷纳德歇脚角（x: -3.4, z: 3.32，全组件 >= 0.40m 清晰间距，零穿插）
   *   贵族雕花卷脚雪瓷石凳 + 自然褶皱叠放骑士披风与护手布 + 车床皮水囊与盘绕背带 +
   *   右前搭沿木勺（绕桶心旋转 ~138° 远离左侧长木棍！）+ 贴靠桶箍短杖 + 真实透底清水橡木桶
   * ========================================================================== */
  const reynardCorner = new THREE.Group();
  reynardCorner.name = 'training_reynard_corner';
  reynardCorner.position.set(-3.4, 0, 3.32);
  group.add(reynardCorner);

  // 1. 定制 LatheGeometry 橡木板条铁箍饮水木桶（精修至 h=0.72m、最大径 0.62m 真实及腰饮水桶比例，加铸铁桶箍铆钉）
  const barrelGroup = new THREE.Group();
  barrelGroup.name = 'training_water_barrel';
  barrelGroup.position.set(1.00, 0, -0.04);
  const barrelProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.282, 0.16),
    new THREE.Vector2(0.310, 0.37),
    new THREE.Vector2(0.298, 0.58),
    new THREE.Vector2(0.270, 0.72),
    new THREE.Vector2(0.242, 0.72),
    new THREE.Vector2(0.242, 0.52),
    new THREE.Vector2(0.002, 0.52),
  ];
  const barrelBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(barrelProfile, 26)), barrelWoodMat);
  barrelBody.castShadow = true;
  barrelBody.receiveShadow = true;
  barrelGroup.add(barrelBody);

  // 桶内深橡木沉底圆板（透过半透明清水呈现深浅层次）
  const waterBedDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.238, 22)), barrelBottomMat);
  waterBedDisc.rotation.x = -Math.PI * 0.5;
  waterBedDisc.position.y = 0.535;
  barrelGroup.add(waterBedDisc);

  // 3 道锻铁桶箍 + 铆钉 + 桶耳铁环
  const barrelRivetGeo = tracker.geo(new THREE.SphereGeometry(0.0085, 6, 5));
  [[0.14, 0.285], [0.37, 0.313], [0.61, 0.292]].forEach(([hy, hr]) => {
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(hr, 0.014, 8, 26)), forgedIronMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = hy;
    barrelGroup.add(hoop);
    for (let rk = 0; rk < 6; rk++) {
      const ra = (rk / 6) * Math.PI * 2;
      const rv = new THREE.Mesh(barrelRivetGeo, brassMat);
      rv.position.set(Math.cos(ra) * (hr + 0.012), hy, Math.sin(ra) * (hr + 0.012));
      barrelGroup.add(rv);
    }
  });
  [-0.292, 0.292].forEach((ex) => {
    const ear = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.048, 0.011, 6, 14)), forgedIronMat);
    ear.position.set(ex, 0.56, 0);
    ear.rotation.y = Math.PI * 0.5;
    barrelGroup.add(ear);
  });

  // 桶内透底山泉清水面（同心涟漪法线 + 清漆高光 + 两片漂浮红枫叶 + 互动扩散涟漪）
  const waterDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.240, 28)), barrelWaterMat);
  waterDisc.rotation.x = -Math.PI * 0.5;
  waterDisc.position.y = 0.642;
  barrelGroup.add(waterDisc);

  const mapleTex = worldTex && typeof worldTex.leafSprite === 'function' ? worldTex.leafSprite('maple') : null;
  const floatingLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    name: 'training_barrel_leaf_mat',
    map: mapleTex,
    color: 0xe6654a,
    transparent: false,
    alphaTest: 0.5,
    roughness: 0.55,
    side: THREE.DoubleSide,
  }));
  const floatLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.088, 0.088));
  floatLeafGeo.rotateX(-Math.PI * 0.5);
  const barrelLeafA = new THREE.Mesh(floatLeafGeo, floatingLeafMat);
  barrelLeafA.name = 'training_barrel_maple_leaf_a';
  barrelLeafA.receiveShadow = false;
  barrelLeafA.castShadow = false;
  barrelLeafA.position.set(0.08, 0.648, 0.05);
  const barrelLeafB = new THREE.Mesh(floatLeafGeo, floatingLeafMat);
  barrelLeafB.name = 'training_barrel_maple_leaf_b';
  barrelLeafB.receiveShadow = false;
  barrelLeafB.castShadow = false;
  barrelLeafB.position.set(-0.06, 0.648, -0.08);
  barrelLeafB.scale.setScalar(0.84);
  barrelGroup.add(barrelLeafA, barrelLeafB);

  const barrelRippleMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const barrelRipple = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.07, 0.125, 24)), barrelRippleMat);
  barrelRipple.rotation.x = -Math.PI * 0.5;
  barrelRipple.position.y = 0.649;
  barrelGroup.add(barrelRipple);

  // 斜搭于木桶右侧/右前桶沿的长柄木水勺（精确随桶高同步至 y = 0.718，远离左侧练武短杖零交集！）
  const ladleGroup = new THREE.Group();
  ladleGroup.name = 'training_barrel_ladle';
  ladleGroup.position.set(0.06, 0.718, 0.035);
  ladleGroup.rotation.set(0.06, -0.58, 0.24);
  const ladleBowl = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.062, 0.01),
      new THREE.Vector2(0.074, 0.060),
      new THREE.Vector2(0.065, 0.066),
    ], 14)),
    honeyOakMat
  );
  ladleBowl.position.set(-0.10, -0.050, 0);
  const ladleHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.016, 0.39, 8)), honeyOakMat);
  ladleHandle.rotation.z = Math.PI * 0.5;
  ladleHandle.position.set(0.10, 0.011, 0);
  const ladleGripRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.016, 0.0042, 6, 10)), leatherMat);
  ladleGripRing.rotation.y = Math.PI * 0.5;
  ladleGripRing.position.set(0.26, 0.011, 0);
  ladleGroup.add(ladleBowl, ladleHandle, ladleGripRing);
  barrelGroup.add(ladleGroup);

  // 桶旁雕琢树皮根脚年轮老树桩 + 带耳柄车床橡木水杯
  const stumpGroup = new THREE.Group();
  stumpGroup.position.set(0.56, 0, 0.18);
  const stumpProfile = [
    new THREE.Vector2(0.225, 0.0),
    new THREE.Vector2(0.198, 0.065),
    new THREE.Vector2(0.182, 0.17),
    new THREE.Vector2(0.176, 0.30),
    new THREE.Vector2(0.170, 0.335),
  ];
  const stumpBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stumpProfile, 16)), stumpBarkMat);
  stumpBody.castShadow = true;
  stumpBody.receiveShadow = true;
  const stumpCap = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.170, 18)), stumpTopMat);
  stumpCap.rotation.x = -Math.PI * 0.5;
  stumpCap.position.y = 0.337;
  // 车床橡木小杯 + 弯曲杯耳
  const mugProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.052, 0.048),
    new THREE.Vector2(0.048, 0.098),
    new THREE.Vector2(0.040, 0.098),
    new THREE.Vector2(0.040, 0.018),
  ];
  const mugMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(mugProfile, 14)), honeyOakMat);
  mugMesh.position.set(-0.02, 0.338, 0.01);
  const mugHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.0065, 6, 12, Math.PI)), honeyOakMat);
  mugHandle.rotation.z = -Math.PI * 0.5;
  mugHandle.position.set(0.029, 0.386, 0.01);
  stumpGroup.add(stumpBody, stumpCap, mugMesh, mugHandle);
  barrelGroup.add(stumpGroup);

  barrelGroup.add(H.createContactShadowDecal(tracker, { width: 1.38, depth: 0.98, opacity: 0.42 }));
  reynardCorner.add(barrelGroup);

  // 2. 精确物理贴靠在木桶正左侧外桶沿（y = 0.72, R = 0.270）的雷纳德金顶练剑短杖（同步新桶廓解析切点，零穿箍零悬空）
  const staffGroup = new THREE.Group();
  staffGroup.name = 'training_leaning_staff';
  const staffLen = 0.98;
  const staffBotRad = 0.025;
  const staffTopRad = 0.020;
  const staffTilt = (65.0 * Math.PI) / 180;
  const staffCos = Math.cos(staffTilt);
  const staffSin = Math.sin(staffTilt);
  const barrelLeftRimX = barrelGroup.position.x - 0.270;
  const barrelRimY = 0.72;
  const barrelCenterZ = barrelGroup.position.z;
  const staffContactOffset = 0.0215 + 0.0035;
  const staffAxisRimX = barrelLeftRimX - staffContactOffset * staffSin;
  const staffAxisRimY = barrelRimY + staffContactOffset * staffCos;
  const staffBotY = staffBotRad * staffCos;
  const staffDistToRim = (staffAxisRimY - staffBotY) / staffSin;
  const staffBot = new THREE.Vector3(staffAxisRimX - staffDistToRim * staffCos, staffBotY, barrelCenterZ);
  const staffDir = new THREE.Vector3(staffCos, staffSin, 0);
  staffGroup.position.copy(staffBot).addScaledVector(staffDir, staffLen * 0.5);
  staffGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), staffDir);
  const staffShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(staffTopRad, staffBotRad, staffLen, 10)), walnutMat);
  staffShaft.castShadow = true;
  const staffGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.027, 0.24, 10)), leatherMat);
  staffGrip.position.y = -0.20;
  const staffGuard = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.040, 0.010, 6, 14)), brassMat);
  staffGuard.rotation.x = Math.PI * 0.5;
  staffGuard.position.y = -0.06;
  const staffCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 8, 8)), brassMat);
  staffCap.position.y = staffLen * 0.5;
  staffGroup.add(staffShaft, staffGrip, staffGuard, staffCap);

  // 长杖底端落沙小接触阴影
  const staffFootShadow = H.createContactShadowDecal(tracker, { width: 0.22, depth: 0.18, opacity: 0.34, y: 0.010 });
  staffFootShadow.position.set(staffBot.x, 0.010, staffBot.z);
  reynardCorner.add(staffFootShadow);

  // 严格倚靠在雪瓷石凳左前外沿的皮质短刃剑鞘（从右缝迁至左前角，彻底消除与短杖/木桶拥挤，舒展构图）
  const scabbard = new THREE.Group();
  const scabBot = new THREE.Vector3(-1.54, 0.018, 0.28);
  const scabTouch = new THREE.Vector3(-1.37, 0.44, 0.22);
  const scabDir = scabTouch.clone().sub(scabBot).normalize();
  const scabLen = 0.78;
  scabbard.position.copy(scabBot).addScaledVector(scabDir, scabLen * 0.5);
  scabbard.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), scabDir);
  const scBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.050, scabLen, 0.025)), leatherMat);
  const scChape = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.058, 0.09, 0.032)), brassMat);
  scChape.position.y = -scabLen * 0.46;
  const scLocket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.060, 0.085, 0.032)), brassMat);
  scLocket.position.y = scabLen * 0.44;
  const scRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.020, 0.0055, 6, 12)), brassMat);
  scRing.position.set(-0.034, scabLen * 0.34, 0);
  scabbard.add(scBody, scChape, scLocket, scRing);
  reynardCorner.add(staffGroup, scabbard);

  // 3. 贵族雕花卷脚雪瓷石长凳 + 倒角雕线石板 + 自然褶皱叠放骑士披风/亚麻护手布 + 车床皮水囊
  const benchGroup = new THREE.Group();
  benchGroup.name = 'training_carved_stone_bench';
  benchGroup.position.set(-0.68, 0, 0.06);
  benchGroup.rotation.y = 0.08;

  // 双层倒角雕线雪瓷石板凳面（顶面严格位于 y = 0.515，含 Ogee 阶梯收腰石线与四角香槟金微铆饰）
  const seatTopGeo = tracker.geo(new THREE.ExtrudeGeometry(makeRoundedRectShape(1.48, 0.50, 0.055), {
    depth: 0.064,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 3,
  }));
  seatTopGeo.rotateX(Math.PI * 0.5);
  const seatSlab = new THREE.Mesh(seatTopGeo, porcelainBenchMat);
  seatSlab.position.y = 0.497;
  seatSlab.castShadow = true;
  seatSlab.receiveShadow = true;

  // 凳板下沿精致青灰石雕花束腰线脚 + 凹刻雕线边条
  const seatMoldingGeo = tracker.geo(new THREE.ExtrudeGeometry(makeRoundedRectShape(1.38, 0.41, 0.042), {
    depth: 0.040,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  seatMoldingGeo.rotateX(Math.PI * 0.5);
  const seatBevel = new THREE.Mesh(seatMoldingGeo, bluestoneMat);
  seatBevel.position.y = 0.415;
  seatBevel.castShadow = true;

  // 凳沿正面与背面刻槽金线饰条
  [-0.258, 0.258].forEach((fz) => {
    const grooveLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.34, 0.012, 0.008)), bluestoneMat);
    grooveLine.position.set(0, 0.466, fz);
    benchGroup.add(grooveLine);
  });
  [[-0.64, 0.256], [0.64, 0.256], [-0.64, -0.256], [0.64, -0.256]].forEach(([gx, gz]) => {
    const stud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.014, 0)), brassMat);
    stud.position.set(gx, 0.466, gz);
    benchGroup.add(stud);
  });

  // 左右贵族雕花 S 形双卷涡（Volute）卷脚石墩 + 浮雕卷心圆盘 + 雕花横连石档
  const scrollLegShape = new THREE.Shape();
  scrollLegShape.moveTo(-0.22, 0.0);
  scrollLegShape.lineTo(0.22, 0.0);
  scrollLegShape.lineTo(0.22, 0.065);
  scrollLegShape.quadraticCurveTo(0.23, 0.12, 0.16, 0.16);
  scrollLegShape.bezierCurveTo(0.11, 0.21, 0.12, 0.27, 0.19, 0.32);
  scrollLegShape.quadraticCurveTo(0.23, 0.355, 0.20, 0.39);
  scrollLegShape.lineTo(-0.20, 0.39);
  scrollLegShape.quadraticCurveTo(-0.23, 0.355, -0.19, 0.32);
  scrollLegShape.bezierCurveTo(-0.12, 0.27, -0.11, 0.21, -0.16, 0.16);
  scrollLegShape.quadraticCurveTo(-0.23, 0.12, -0.22, 0.065);
  scrollLegShape.closePath();

  const scrollLegGeo = tracker.geo(new THREE.ExtrudeGeometry(scrollLegShape, {
    depth: 0.15,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  scrollLegGeo.translate(0, 0, -0.075);
  scrollLegGeo.rotateY(Math.PI * 0.5);

  const voluteDiscGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.048, 0.032, 14));
  voluteDiscGeo.rotateZ(Math.PI * 0.5);
  const voluteBeadGeo = tracker.geo(new THREE.SphereGeometry(0.020, 8, 6));

  [-0.50, 0.50].forEach((lx) => {
    const legMesh = new THREE.Mesh(scrollLegGeo, porcelainBenchMat);
    legMesh.position.set(lx, 0.01, 0);
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;

    const footPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.048, 0.48)), bluestoneMat);
    footPlinth.position.set(lx, 0.024, 0);
    footPlinth.receiveShadow = true;

    // 左右卷涡浮雕花盘与卷心珠
    [-1, 1].forEach((sz) => {
      [-1, 1].forEach((sx) => {
        const topVol = new THREE.Mesh(voluteDiscGeo, bluestoneMat);
        topVol.position.set(lx + sx * 0.088, 0.335, sz * 0.165);
        const topBead = new THREE.Mesh(voluteBeadGeo, brassMat);
        topBead.position.set(lx + sx * 0.104, 0.335, sz * 0.165);
        const botVol = new THREE.Mesh(voluteDiscGeo, bluestoneMat);
        botVol.scale.set(1, 0.85, 0.85);
        botVol.position.set(lx + sx * 0.088, 0.105, sz * 0.172);
        benchGroup.add(topVol, topBead, botVol);
      });
    });
    benchGroup.add(legMesh, footPlinth);
  });

  // 连接双卷脚石墩的中部雕花青石横撑梁
  const stretcherBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.075, 0.10)), bluestoneMat);
  stretcherBeam.position.set(0, 0.18, 0);
  stretcherBeam.castShadow = true;
  const stretcherCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.046, 0)), porcelainBenchMat);
  stretcherCrest.position.set(0, 0.18, 0.055);
  stretcherCrest.scale.set(1.2, 0.85, 0.42);
  benchGroup.add(seatBevel, stretcherBeam, stretcherCrest);

  // 自然波浪褶皱叠放的深青骑士披风 + 旁侧叠放亚麻擦剑护手布（高细分褶皱织物，彻底告别塑料皂块！）
  const cloakGroup = new THREE.Group();
  cloakGroup.position.set(-0.28, 0.515, 0.02);
  cloakGroup.rotation.y = -0.10;

  const cloakLower = new THREE.Mesh(buildFoldedClothGeo(0.50, 0.37, 0.036, 16, 14, 1.2, 0.085), cloakTealMat);
  cloakLower.position.set(0, 0.020, 0.02);
  cloakLower.castShadow = true;
  cloakLower.receiveShadow = true;

  const cloakUpper = new THREE.Mesh(buildFoldedClothGeo(0.41, 0.28, 0.028, 14, 12, 3.4, 0.035), cloakTealMat);
  cloakUpper.position.set(-0.02, 0.056, -0.02);
  cloakUpper.rotation.y = 0.12;
  cloakUpper.castShadow = true;

  // 自然垂挂过石凳前缘的褶皱披风下摆角（波浪宽带曲线）
  const drapeRibbonGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.26, 8, 10));
  const dp = drapeRibbonGeo.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const dx = dp.getX(i);
    const dy = dp.getY(i); // +0.13 (顶) .. -0.13 (底)
    const t = (0.13 - dy) / 0.26; // 0 在凳沿 -> 1 在垂角底
    const curveZ = Math.sin(t * Math.PI * 0.55) * 0.095 + Math.cos(dx * 22.0 + t * 4.5) * 0.014 * t;
    const curveY = -t * 0.24;
    const taperX = dx * (1.0 - t * 0.28);
    dp.setXYZ(i, taperX, curveY, curveZ);
  }
  dp.needsUpdate = true;
  drapeRibbonGeo.computeVertexNormals();
  const cloakDrapeMat = tracker.mat(cloakTealMat.clone());
  cloakDrapeMat.side = THREE.DoubleSide;
  const cloakDrape = new THREE.Mesh(drapeRibbonGeo, cloakDrapeMat);
  cloakDrape.position.set(-0.04, 0.036, 0.195);
  cloakDrape.castShadow = true;

  // 黄铜骑士披风环扣别针 + 搭在披风右角的一叠自然褶皱亚麻擦剑护手布
  const cloakClasp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.030, 0.007, 8, 16)), brassMat);
  cloakClasp.rotation.x = Math.PI * 0.5;
  cloakClasp.position.set(0.10, 0.080, 0.04);
  const cloakPin = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0038, 0.0038, 0.072, 6)), brassMat);
  cloakPin.rotation.z = Math.PI * 0.5;
  cloakPin.position.set(0.10, 0.082, 0.04);

  const handCloth = new THREE.Mesh(buildFoldedClothGeo(0.22, 0.17, 0.020, 12, 10, 5.7, 0.0), linenClothMat);
  handCloth.position.set(0.24, 0.016, -0.05);
  handCloth.rotation.y = 0.24;
  handCloth.castShadow = true;

  cloakGroup.add(cloakLower, cloakUpper, cloakDrape, cloakClasp, cloakPin, handCloth);

  // 车床旋削旅者圆扁皮水囊 + 铜颈塞 + 盘绕皮肩带
  const canteenGroup = new THREE.Group();
  canteenGroup.position.set(0.40, 0.515, 0.04);
  canteenGroup.rotation.y = -0.25;
  const flaskProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.048, 0.005),
    new THREE.Vector2(0.088, 0.045),
    new THREE.Vector2(0.096, 0.095),
    new THREE.Vector2(0.082, 0.145),
    new THREE.Vector2(0.036, 0.175),
    new THREE.Vector2(0.020, 0.190),
    new THREE.Vector2(0.022, 0.212),
  ];
  const flaskBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(flaskProfile, 16)), leatherMat);
  flaskBody.scale.set(1.0, 1.0, 0.54);
  flaskBody.rotation.z = -1.28;
  flaskBody.rotation.x = 0.22;
  flaskBody.position.set(-0.06, 0.052, 0);
  const flaskCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.026, 0.032, 10)), brassMat);
  flaskCollar.rotation.z = -1.28;
  flaskCollar.position.set(0.132, 0.096, 0.012);
  const flaskCork = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.014, 0.028, 8)), honeyOakMat);
  flaskCork.rotation.z = -1.28;
  flaskCork.position.set(0.156, 0.104, 0.014);
  // 盘绕在石凳上的皮质肩带
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, 0.04, -0.05),
    new THREE.Vector3(-0.14, 0.014, -0.10),
    new THREE.Vector3(-0.05, 0.012, -0.17),
    new THREE.Vector3(0.12, 0.014, -0.13),
    new THREE.Vector3(0.17, 0.028, -0.03),
    new THREE.Vector3(0.09, 0.06, 0.04),
  ]);
  const flaskStrap = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(strapCurve, 18, 0.009, 6, false)), leatherMat);
  canteenGroup.add(flaskBody, flaskCollar, flaskCork, flaskStrap);

  benchGroup.add(
    seatSlab, cloakGroup, canteenGroup,
    H.createContactShadowDecal(tracker, { width: 1.72, depth: 0.80, opacity: 0.44, shape: 'rect' })
  );
  reynardCorner.add(benchGroup);

  /* ==========================================================================
   * 【二】英雄景 ② · 演武课表木牌、精雕槽托 A 型剑架与剑术魔导笔记箱
   *   前景右翼（x: 1.8, z: 3.28，三组件严格 >= 0.38m 间距，剑刃居中绝不穿刺笔记，移除贝阿特丽丝身后 northRack）
   * ========================================================================== */
  function buildFineSword(isFrostSilver = false, len = 1.12) {
    const sw = new THREE.Group();
    const bladeMat = isFrostSilver ? silverBladeMat : honeyOakMat;
    // 严格以 x = 0 居中（总跨度 [-0.50*len, +0.50*len]），锥形尖刃 + 立体剑脊
    const bladeLen = len * 0.68;
    const tipLen = bladeLen * 0.22;
    const shaftLen = bladeLen - tipLen;
    const bladeStartX = -len * 0.18;

    // 梯形收尖剑身（挤压多边形，近护手宽、近剑尖收窄）
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, -0.028);
    bladeShape.lineTo(shaftLen, -0.018);
    bladeShape.lineTo(bladeLen, 0);
    bladeShape.lineTo(shaftLen, 0.018);
    bladeShape.lineTo(0, 0.028);
    bladeShape.closePath();
    const bladeGeo = tracker.geo(new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.010,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 1,
    }));
    bladeGeo.translate(bladeStartX, 0, -0.005);
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.castShadow = true;

    // 剑脊加强棱 / 冰霜血槽
    const ridge = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(shaftLen * 0.88, 0.012, 0.022)),
      isFrostSilver ? frostCrystalMat : walnutMat
    );
    ridge.position.x = bladeStartX + shaftLen * 0.45;

    // 弧翼锻铁/黄铜护手 + 两端护手珠
    const guardMat = isFrostSilver ? brassMat : forgedIronMat;
    const guardCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.075, 0.044)), guardMat);
    guardCore.position.x = bladeStartX - 0.012;
    [-1, 1].forEach((s) => {
      const wing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.095, 0.030)), guardMat);
      wing.position.set(bladeStartX - 0.004, s * 0.078, 0);
      wing.rotation.z = -s * 0.22;
      const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 8, 8)), brassMat);
      knob.position.set(bladeStartX + 0.008, s * 0.125, 0);
      sw.add(wing, knob);
    });

    // 棱纹缠革剑柄 + 多面配重球
    const gripLen = len * 0.24;
    const grip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, gripLen, 8)), leatherMat);
    grip.rotation.z = Math.PI * 0.5;
    grip.position.x = bladeStartX - 0.028 - gripLen * 0.5;
    for (let r = 0; r < 3; r++) {
      const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.021, 0.005, 6, 10)), brassMat);
      band.rotation.y = Math.PI * 0.5;
      band.position.x = bladeStartX - 0.06 - r * (gripLen * 0.28);
      sw.add(band);
    }
    const pommel = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.032, 1)),
      isFrostSilver ? frostCrystalMat : brassMat
    );
    pommel.position.x = bladeStartX - 0.038 - gripLen;
    sw.add(blade, ridge, guardCore, grip, pommel);
    return sw;
  }

  const scheduleCorner = new THREE.Group();
  scheduleCorner.name = 'training_schedule_corner';
  scheduleCorner.position.set(1.8, 0, 3.28);
  group.add(scheduleCorner);

  // （已移除人字演武课表木牌架，保留精雕槽托剑架与剑术魔导笔记箱承载 [E] 交互）

  // 2. 贵族雕花重型练武木剑托架（厚实拱桥底座脚 + 波浪收腰造型立柱侧板 + 带深棕绒皮衬垫凹槽托口，告别细火柴木条！）
  const lowRack = new THREE.Group();
  lowRack.name = 'training_carved_low_rack';
  lowRack.position.set(0.05, 0, 0.08);
  lowRack.rotation.y = -0.10;

  // 雕花拱桥形厚实底脚轮廓（宽厚稳重，底面镂空拱门线）
  const rackFootShape = new THREE.Shape();
  rackFootShape.moveTo(-0.30, 0.0);
  rackFootShape.lineTo(-0.18, 0.0);
  rackFootShape.quadraticCurveTo(-0.14, 0.055, 0.0, 0.055);
  rackFootShape.quadraticCurveTo(0.14, 0.055, 0.18, 0.0);
  rackFootShape.lineTo(0.30, 0.0);
  rackFootShape.lineTo(0.29, 0.068);
  rackFootShape.quadraticCurveTo(0.22, 0.115, 0.13, 0.125);
  rackFootShape.lineTo(-0.13, 0.125);
  rackFootShape.quadraticCurveTo(-0.22, 0.115, -0.29, 0.068);
  rackFootShape.closePath();
  const rackFootGeo = tracker.geo(new THREE.ExtrudeGeometry(rackFootShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  rackFootGeo.translate(0, 0, -0.065);
  rackFootGeo.rotateY(Math.PI * 0.5);

  // 欧式波浪收腰雕花立柱侧板（左右对称，厚度 0.09m，自带双层 U 型深凹槽承托剑身！）
  const cheekShape = new THREE.Shape();
  cheekShape.moveTo(-0.13, 0.115);
  cheekShape.lineTo(0.13, 0.115);
  cheekShape.quadraticCurveTo(0.115, 0.24, 0.125, 0.36);
  // 下层前侧精致托口肩台
  cheekShape.lineTo(0.175, 0.39);
  cheekShape.lineTo(0.175, 0.485);
  cheekShape.lineTo(0.138, 0.485);
  cheekShape.lineTo(0.132, 0.432); // 下 U 槽底 y = 0.432
  cheekShape.lineTo(0.088, 0.432);
  cheekShape.lineTo(0.082, 0.505);
  // 中段优雅收腰弧线
  cheekShape.quadraticCurveTo(0.095, 0.59, 0.115, 0.67);
  // 上层前侧精致托口肩台
  cheekShape.lineTo(0.160, 0.695);
  cheekShape.lineTo(0.160, 0.785);
  cheekShape.lineTo(0.122, 0.785);
  cheekShape.lineTo(0.116, 0.735); // 上 U 槽底 y = 0.735
  cheekShape.lineTo(0.072, 0.735);
  cheekShape.lineTo(0.068, 0.805);
  // 顶冠优雅尖拱收顶
  cheekShape.quadraticCurveTo(0.055, 0.90, 0.0, 0.96);
  cheekShape.quadraticCurveTo(-0.065, 0.90, -0.095, 0.78);
  cheekShape.quadraticCurveTo(-0.085, 0.54, -0.115, 0.30);
  cheekShape.closePath();
  const cheekGeo = tracker.geo(new THREE.ExtrudeGeometry(cheekShape, {
    depth: 0.082,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  cheekGeo.translate(0, 0, -0.041);
  cheekGeo.rotateY(Math.PI * 0.5);

  const rackFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.026, 0.025),
    new THREE.Vector2(0.042, 0.065),
    new THREE.Vector2(0.024, 0.105),
    new THREE.Vector2(0.003, 0.135),
  ], 12));

  [-0.36, 0.36].forEach((rx) => {
    const footMesh = new THREE.Mesh(rackFootGeo, walnutMat);
    footMesh.position.set(rx, 0, 0);
    footMesh.castShadow = true;
    footMesh.receiveShadow = true;

    // 底脚前后锻铁包角护靴
    [-0.28, 0.28].forEach((fz) => {
      const shoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.155, 0.042, 0.055)), forgedIronMat);
      shoe.position.set(rx, 0.024, fz);
      lowRack.add(shoe);
    });

    const cheekMesh = new THREE.Mesh(cheekGeo, walnutMat);
    cheekMesh.position.set(rx, 0, 0);
    cheekMesh.castShadow = true;
    cheekMesh.receiveShadow = true;

    // 侧板中段香槟金菱形浮雕饰牌与顶冠铜珠
    const sideBadge = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.034, 0)), brassMat);
    sideBadge.position.set(rx + (rx < 0 ? -0.052 : 0.052), 0.56, -0.01);
    sideBadge.scale.set(0.32, 1.15, 0.85);
    const finial = new THREE.Mesh(rackFinialGeo, brassMat);
    finial.position.set(rx, 0.945, -0.01);
    const finialCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.040, 0.009, 6, 14)), forgedIronMat);
    finialCollar.rotation.x = Math.PI * 0.5;
    finialCollar.position.set(rx, 0.955, -0.01);

    // 双层 U 型托口绒皮护垫 + 香槟金锻铁加强护唇（剑刃实压绒皮凹槽，零悬空）
    [[0.436, 0.110], [0.739, 0.094]].forEach(([sy, sz]) => {
      const pad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.098, 0.016, 0.056)), velvetPadMat);
      pad.position.set(rx, sy, sz);
      const lipTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.104, 0.016, 0.040)), brassMat);
      lipTrim.position.set(rx, sy + 0.048, sz + 0.044);
      const ironClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.106, 0.022, 0.068)), forgedIronMat);
      ironClamp.position.set(rx, sy - 0.018, sz);
      lowRack.add(pad, lipTrim, ironClamp);
    });

    lowRack.add(footMesh, cheekMesh, sideBadge, finial, finialCollar);
  });

  // 厚实下底雕花承重横梁 + 中部背拉板 + 顶部圆润车削横杆（带穿榫锻铁紧固栓）
  const lowBaseBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.095, 0.13)), walnutMat);
  lowBaseBeam.position.set(0, 0.17, -0.01);
  lowBaseBeam.castShadow = true;
  const lowMidBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.14, 0.055)), honeyOakMat);
  lowMidBoard.position.set(0, 0.56, -0.055);
  lowMidBoard.castShadow = true;
  const lowMidTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.022, 0.066)), brassMat);
  lowMidTrim.position.set(0, 0.56, -0.055);
  const lowTopBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.88, 12)), honeyOakMat);
  lowTopBar.rotation.z = Math.PI * 0.5;
  lowTopBar.position.set(0, 0.86, -0.015);
  [-0.45, 0.45].forEach((bx) => {
    const tenonCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.038, 0.065, 0.065)), forgedIronMat);
    tenonCap.position.set(bx, 0.17, -0.01);
    lowRack.add(tenonCap);
  });
  lowRack.add(lowBaseBeam, lowMidBoard, lowMidTrim, lowTopBar);

  // 两把精雕练习剑精准坐实于 U 型绒皮托槽内（按 1.65m 主角比例精修至 1.04m / 1.00m）
  const rackWoodSword = buildFineSword(false, 1.04);
  rackWoodSword.position.set(0.0, 0.464, 0.110);
  const rackFrostRapier = buildFineSword(true, 1.00);
  rackFrostRapier.position.set(0.0, 0.767, 0.094);
  // 搭在顶圆横杆上的练剑皮护腕
  const bracer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.16, 12)), leatherMat);
  bracer.rotation.z = Math.PI * 0.5;
  bracer.position.set(-0.20, 0.895, -0.015);
  const bracerStrap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.057, 0.008, 6, 14)), brassMat);
  bracerStrap.rotation.y = Math.PI * 0.5;
  bracerStrap.position.set(-0.20, 0.895, -0.015);
  lowRack.add(
    rackWoodSword, rackFrostRapier, bracer, bracerStrap,
    H.createContactShadowDecal(tracker, { width: 1.38, depth: 0.80, opacity: 0.44, shape: 'rect' })
  );
  scheduleCorner.add(lowRack);

  // 3. 精雕剑术与水冰魔导笔记木箱（倒角垫脚 + 拼板浮雕箱身 + 圆角倒角箱盖 + 双锻铁箍 + 8 处三面锻铁包角与黄铜铆钉/锁扣/提手）
  const notesCrate = new THREE.Group();
  notesCrate.position.set(1.64, 0, 0.02);
  notesCrate.rotation.y = -0.18;

  // 4 只倒角木垫脚 + 内芯箱体
  const crateFootGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.032, 0.10));
  [[-0.255, -0.175], [0.255, -0.175], [-0.255, 0.175], [0.255, 0.175]].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(crateFootGeo, walnutMat);
    foot.position.set(fx, 0.016, fz);
    foot.castShadow = true;
    notesCrate.add(foot);
  });
  const crateCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.396, 0.46)), walnutMat);
  crateCore.position.y = 0.230;
  crateCore.castShadow = true;
  crateCore.receiveShadow = true;
  notesCrate.add(crateCore);

  // 四面交错水平拼木条板 + 四角竖向加厚边框立柱（彻底告别平滑裸方块）
  const crateSlatFBGeo = tracker.geo(new THREE.BoxGeometry(0.59, 0.104, 0.018));
  const crateSlatLRGeo = tracker.geo(new THREE.BoxGeometry(0.018, 0.104, 0.41));
  [0.105, 0.230, 0.355].forEach((sy, sIdx) => {
    const slatMat = sIdx === 1 ? honeyOakMat : walnutMat;
    [-0.233, 0.233].forEach((sz) => {
      const sl = new THREE.Mesh(crateSlatFBGeo, slatMat);
      sl.position.set(0, sy, sz);
      sl.castShadow = true;
      notesCrate.add(sl);
    });
    [-0.323, 0.323].forEach((sx) => {
      const sl = new THREE.Mesh(crateSlatLRGeo, slatMat);
      sl.position.set(sx, sy, 0);
      sl.castShadow = true;
      notesCrate.add(sl);
    });
  });
  const crateStileGeo = tracker.geo(new THREE.BoxGeometry(0.056, 0.402, 0.056));
  [[-0.312, -0.222], [0.312, -0.222], [-0.312, 0.222], [0.312, 0.222]].forEach(([cx, cz]) => {
    const st = new THREE.Mesh(crateStileGeo, walnutMat);
    st.position.set(cx, 0.232, cz);
    notesCrate.add(st);
  });

  // 圆角倒角实木箱盖（ExtrudeGeometry 精确平齐顶面 y = 0.479，稳妥承托 studyBooks @ y = 0.48）
  const crateLidGeo = tracker.geo(new THREE.ExtrudeGeometry(makeRoundedRectShape(0.71, 0.53, 0.028), {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 3,
  }));
  crateLidGeo.rotateX(Math.PI * 0.5);
  const crateLid = new THREE.Mesh(crateLidGeo, honeyOakMat);
  crateLid.position.y = 0.469;
  crateLid.castShadow = true;
  crateLid.receiveShadow = true;
  notesCrate.add(crateLid);

  // 双道环绕锻铁箍带
  const hoopFBGeo = tracker.geo(new THREE.BoxGeometry(0.688, 0.028, 0.014));
  const hoopLRGeo = tracker.geo(new THREE.BoxGeometry(0.014, 0.028, 0.508));
  [0.105, 0.355].forEach((hy) => {
    [-0.246, 0.246].forEach((hz) => {
      const hb = new THREE.Mesh(hoopFBGeo, forgedIronMat);
      hb.position.set(0, hy, hz);
      notesCrate.add(hb);
    });
    [-0.336, 0.336].forEach((hx) => {
      const hb = new THREE.Mesh(hoopLRGeo, forgedIronMat);
      hb.position.set(hx, hy, 0);
      notesCrate.add(hb);
    });
  });

  // 8 处转角三面锻铁包角铁件 + 香槟金黄铜铆钉珠
  const cornerWingXGeo = tracker.geo(new THREE.BoxGeometry(0.088, 0.068, 0.014));
  const cornerWingZGeo = tracker.geo(new THREE.BoxGeometry(0.014, 0.068, 0.088));
  const crateRivetGeo = tracker.geo(new THREE.SphereGeometry(0.0095, 6, 5));
  [0.066, 0.398].forEach((cy) => {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const wx = new THREE.Mesh(cornerWingXGeo, forgedIronMat);
      wx.position.set(sx * 0.298, cy, sz * 0.249);
      const wz = new THREE.Mesh(cornerWingZGeo, forgedIronMat);
      wz.position.set(sx * 0.339, cy, sz * 0.208);
      const rv1 = new THREE.Mesh(crateRivetGeo, brassMat);
      rv1.position.set(sx * 0.278, cy, sz * 0.256);
      const rv2 = new THREE.Mesh(crateRivetGeo, brassMat);
      rv2.position.set(sx * 0.346, cy, sz * 0.188);
      notesCrate.add(wx, wz, rv1, rv2);
    });
  });

  // 正面中央锻铁护锁牌 + 黄铜折页锁扣与锁环 + 两侧锻铁提手吊环
  const lockPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.125, 0.016)), forgedIronMat);
  lockPlate.position.set(0, 0.402, 0.252);
  const lockHasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.092, 0.018)), brassMat);
  lockHasp.position.set(0, 0.422, 0.264);
  const lockLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.018, 0.005, 6, 12)), brassMat);
  lockLoop.position.set(0, 0.376, 0.268);
  notesCrate.add(lockPlate, lockHasp, lockLoop);

  const handleMountGeo = tracker.geo(new THREE.BoxGeometry(0.016, 0.044, 0.092));
  const handleRingGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.0085, 6, 14));
  [-1, 1].forEach((sx) => {
    const hm = new THREE.Mesh(handleMountGeo, forgedIronMat);
    hm.position.set(sx * 0.344, 0.262, 0);
    const hr = new THREE.Mesh(handleRingGeo, forgedIronMat);
    hr.rotation.y = Math.PI * 0.5;
    hr.position.set(sx * 0.354, 0.228, 0);
    notesCrate.add(hm, hr);
  });

  notesCrate.add(
    H.createContactShadowDecal(tracker, { width: 0.94, depth: 0.76, opacity: 0.40, shape: 'rect' })
  );
  scheduleCorner.add(notesCrate);

  const studyBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.76,
    seed: 23,
    withShadow: true,
  });
  studyBooks.position.set(1.62, 0.48, 0.02);
  studyBooks.rotation.y = -0.16;
  scheduleCorner.add(studyBooks);

  /* ==========================================================================
   * 【三】英雄景 ③ · 覆满冰霜斩痕的草绳演武靶桩（精修至 1.82m 黄金比例 + 4 爪锻铁锚脚 + 削棱冰霜斩刃 + 零穿地碎冰）
   * ========================================================================== */
  const frostStakeGroup = new THREE.Group();
  frostStakeGroup.name = 'training_frost_stake_hero';
  frostStakeGroup.position.set(14.3, 0, -2.7);
  group.add(frostStakeGroup);

  // 老橡木重型靶桩主体 + 倒角青石底座 + 4 爪锻铁锚脚与铆钉
  const stakePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.40, 0.48, 0.14, 10)), bluestoneMat);
  stakePlinth.position.y = 0.07;
  stakePlinth.receiveShadow = true;
  const stakeTrunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.24, 1.52, 14)), walnutMat);
  stakeTrunk.position.y = 0.84;
  stakeTrunk.castShadow = true;
  stakeTrunk.receiveShadow = true;
  const stakeTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.20, 0.036, 14)), honeyOakMat);
  stakeTop.position.y = 1.61;
  frostStakeGroup.add(stakePlinth, stakeTrunk, stakeTop);

  // 4 道放射状锻铁固定爪与锚栓（消除裸木墩插入石座生硬感）
  const stakeBraceGeo = tracker.geo(new THREE.BoxGeometry(0.055, 0.28, 0.055));
  const stakeShoeGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.055, 0.14));
  const stakeRivetGeo = tracker.geo(new THREE.SphereGeometry(0.011, 6, 5));
  for (let bi = 0; bi < 4; bi++) {
    const ba = (bi / 4) * Math.PI * 2 + Math.PI * 0.25;
    const bg = new THREE.Group();
    bg.rotation.y = ba;
    const br = new THREE.Mesh(stakeBraceGeo, forgedIronMat);
    br.position.set(0, 0.25, 0.27);
    br.rotation.x = -0.42;
    const sh = new THREE.Mesh(stakeShoeGeo, forgedIronMat);
    sh.position.set(0, 0.155, 0.34);
    const pin = new THREE.Mesh(stakeRivetGeo, brassMat);
    pin.position.set(0, 0.19, 0.35);
    bg.add(br, sh, pin);
    frostStakeGroup.add(bg);
  }

  // 7 圈密绕演武粗草绳
  for (let r = 0; r < 7; r++) {
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.225, 0.028, 8, 20)), ropeMat);
    ring.rotation.x = Math.PI * 0.5 + (r % 2 === 0 ? 0.04 : -0.04);
    ring.position.y = 0.70 + r * 0.075;
    frostStakeGroup.add(ring);
  }
  // 上下包铁铆钉箍 + 香槟金铆钉
  [0.42, 1.40].forEach((by) => {
    const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.226, 0.228, 0.068, 14)), forgedIronMat);
    band.position.y = by;
    frostStakeGroup.add(band);
    for (let rk = 0; rk < 6; rk++) {
      const ra = (rk / 6) * Math.PI * 2;
      const rv = new THREE.Mesh(stakeRivetGeo, brassMat);
      rv.scale.setScalar(0.75);
      rv.position.set(Math.cos(ra) * 0.232, by, Math.sin(ra) * 0.232);
      frostStakeGroup.add(rv);
    }
  });

  // 3 道削棱菱形发光冰晶斩痕棱片（ExtrudeGeometry 双尖锐棱，替代粗糙方块）
  const stakeFrostCrystals = [];
  const stakeSlashSpecs = [
    { x: 0.02, y: 1.18, z: 0.22, rz: 0.52, sx: 0.52 },
    { x: -0.04, y: 0.98, z: 0.23, rz: -0.44, sx: 0.58 },
    { x: 0.04, y: 0.80, z: 0.22, rz: 0.28, sx: 0.44 },
  ];
  const slashShape = new THREE.Shape();
  slashShape.moveTo(-0.50, 0);
  slashShape.lineTo(-0.22, 0.024);
  slashShape.lineTo(0.22, 0.020);
  slashShape.lineTo(0.50, 0);
  slashShape.lineTo(0.22, -0.020);
  slashShape.lineTo(-0.22, -0.024);
  slashShape.closePath();
  const slashCrystalGeo = tracker.geo(new THREE.ExtrudeGeometry(slashShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.008,
    bevelSegments: 2,
  }));
  slashCrystalGeo.translate(0, 0, -0.018);
  const stakeFrostMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc8f0ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.78,
    roughness: 0.08,
    metalness: 0.14,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));
  stakeSlashSpecs.forEach((ss) => {
    const sl = new THREE.Mesh(slashCrystalGeo, stakeFrostMat);
    sl.position.set(ss.x, ss.y, ss.z);
    sl.rotation.z = ss.rz;
    sl.scale.set(ss.sx, 1.0, 1.0);
    frostStakeGroup.add(sl);
    stakeFrostCrystals.push(sl);
  });
  // 靶桩顶缘凝结的细小冰棱簇
  const crownFrost = H.createCrystalCluster(tracker, { scale: 0.26, color: 0xbae6fd, emissive: 0x0ea5e9 });
  crownFrost.group.position.set(0.06, 1.56, 0.05);
  frostStakeGroup.add(crownFrost.group);

  // 桩脚定制 InstancedMesh 刨落木屑与细冰碴（抬升至 y >= 0.045 彻底杜绝 minY < 0 穿地）
  const chipGeo = tracker.geo(new THREE.BoxGeometry(0.075, 0.020, 0.034));
  const chipInst = new THREE.InstancedMesh(chipGeo, honeyOakMat, 18);
  const iceBitGeo = tracker.geo(new THREE.OctahedronGeometry(0.034, 0));
  const iceBitInst = new THREE.InstancedMesh(iceBitGeo, stakeFrostMat, 12);
  const tmpDummy = new THREE.Object3D();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.3;
    const r = 0.42 + (i % 4) * 0.15;
    tmpDummy.position.set(Math.cos(a) * r, 0.020, Math.sin(a) * r);
    tmpDummy.rotation.set(0.12, a * 2.1, -0.08);
    tmpDummy.scale.setScalar(0.75 + (i % 3) * 0.30);
    tmpDummy.updateMatrix();
    chipInst.setMatrixAt(i, tmpDummy.matrix);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.8;
    const r = 0.36 + (i % 3) * 0.17;
    tmpDummy.position.set(Math.cos(a) * r, 0.046, Math.sin(a) * r);
    tmpDummy.rotation.set(a, a * 1.4, 0.4);
    tmpDummy.scale.set(0.78, 1.15, 0.78);
    tmpDummy.updateMatrix();
    iceBitInst.setMatrixAt(i, tmpDummy.matrix);
  }
  chipInst.instanceMatrix.needsUpdate = true;
  iceBitInst.instanceMatrix.needsUpdate = true;
  frostStakeGroup.add(
    chipInst, iceBitInst,
    H.createContactShadowDecal(tracker, { width: 1.42, depth: 1.42, opacity: 0.46 })
  );

  /* ==========================================================================
   * 【四】4 盏车床雕花铸铁演武灯柱（外移至最外侧画框边缘 |x| >= 11.6，100% 释放兵器架与靶场视野！）
   * ========================================================================== */
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const lanternSpecs = [
    { x: -11.6, z: 4.25, style: 'curved', height: 2.85, ry: -0.18, tag: 'reynard' },
    { x: 11.8,  z: 4.25, style: 'curved', height: 2.85, ry: Math.PI + 0.18, tag: 'schedule' },
    { x: 15.6,  z: -3.25, style: 'standing', height: 3.10, ry: 0.0, tag: 'stake' },
    { x: -14.8, z: 3.85, style: 'standing', height: 3.10, ry: 0.0, tag: 'west' },
  ];
  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.25, 22));
  poolGeo.rotateX(-Math.PI * 0.5);

  lanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffcb70,
      ironColor: 0x1c2432,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 0.96,
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffcf78,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.55 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.55 : 0;
    pool.position.set(spec.x + ox, 0.015, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.4, tag: spec.tag });
  });

  /* ==========================================================================
   * 【五】R6 3A 精雕中空倒角木石雪兰花箱（彻底消除直棱 BoxGeometry 裸框、棉花球疙瘩与浮空八面体花苞！）
   *   倒角 ExtrudeGeometry 中空木石花箱 + 浮雕瓷石嵌板 + 四角锻铁包角铆钉 + 立体 6 瓣霜百合与 3D 针叶松枝簇
   * ========================================================================== */
  function makeHollowRoundedRectShape(outerW, outerD, outerR, innerW, innerD, innerR) {
    const outer = makeRoundedRectShape(outerW, outerD, outerR);
    const hw = innerW * 0.5;
    const hd = innerD * 0.5;
    const rad = Math.min(innerR, hw * 0.9, hd * 0.9);
    const hole = new THREE.Path();
    // 反向（顺时针）挖空内腔
    hole.moveTo(-hw + rad, -hd);
    hole.quadraticCurveTo(-hw, -hd, -hw, -hd + rad);
    hole.lineTo(-hw, hd - rad);
    hole.quadraticCurveTo(-hw, hd, -hw + rad, hd);
    hole.lineTo(hw - rad, hd);
    hole.quadraticCurveTo(hw, hd, hw, hd - rad);
    hole.lineTo(hw, -hd + rad);
    hole.quadraticCurveTo(hw, -hd, hw - rad, -hd);
    hole.lineTo(-hw + rad, -hd);
    outer.holes.push(hole);
    return outer;
  }

  // 1. 阶梯倒角青石底座 + 一体中空倒角硬木花箱壁 + 倒角青石中空压顶框 + 微拱深色腐殖花土床
  const planterBaseGeo = tracker.geo(new THREE.ExtrudeGeometry(makeRoundedRectShape(0.96, 0.50, 0.036), {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 2,
  }));
  planterBaseGeo.rotateX(Math.PI * 0.5);

  const planterWallGeo = tracker.geo(new THREE.ExtrudeGeometry(
    makeHollowRoundedRectShape(0.90, 0.44, 0.026, 0.74, 0.28, 0.014),
    {
      depth: 0.235,
      bevelEnabled: true,
      bevelThickness: 0.010,
      bevelSize: 0.008,
      bevelSegments: 2,
    }
  ));
  planterWallGeo.rotateX(Math.PI * 0.5);

  const planterRimGeo = tracker.geo(new THREE.ExtrudeGeometry(
    makeHollowRoundedRectShape(0.98, 0.52, 0.034, 0.74, 0.28, 0.014),
    {
      depth: 0.038,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 3,
    }
  ));
  planterRimGeo.rotateX(Math.PI * 0.5);

  const planterPanelGeo = tracker.geo(new THREE.ExtrudeGeometry(makeRoundedRectShape(0.56, 0.145, 0.018), {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  }));
  const planterSidePanelGeo = tracker.geo(new THREE.ExtrudeGeometry(makeRoundedRectShape(0.24, 0.145, 0.016), {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  }));

  // 微拱自然花土床（严格低于石框压顶内沿）
  const planterSoilGeo = tracker.geo(new THREE.BoxGeometry(0.75, 0.075, 0.29, 8, 1, 5));
  const soilPos = planterSoilGeo.attributes.position;
  for (let i = 0; i < soilPos.count; i++) {
    if (soilPos.getY(i) > 0) {
      const sx = soilPos.getX(i) / 0.375;
      const sz = soilPos.getZ(i) / 0.145;
      const dome = Math.max(0, 1 - (sx * sx * 0.55 + sz * sz * 0.55)) * 0.032;
      soilPos.setY(i, soilPos.getY(i) + dome);
    }
  }
  soilPos.needsUpdate = true;
  planterSoilGeo.computeVertexNormals();

  // 四角锻铁包角铁码 + 黄铜铆钉几何
  const cornerStrapXGeo = tracker.geo(new THREE.BoxGeometry(0.115, 0.044, 0.016));
  const cornerStrapZGeo = tracker.geo(new THREE.BoxGeometry(0.016, 0.044, 0.105));
  const cornerVertPostGeo = tracker.geo(new THREE.BoxGeometry(0.032, 0.238, 0.032));
  const planterRivetGeo = tracker.geo(new THREE.SphereGeometry(0.0085, 6, 5));

  // 2. 3D 植物几何与材质库（多瓣立体霜百合 + 尖叶披针叶片 + 扇形松针枝簇 + 车床小球果）
  const botStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2f5a4c,
    roughness: 0.78,
    metalness: 0.02,
  }));
  const botLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b6e5e,
    roughness: 0.68,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const pineDeepMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c5658,
    roughness: 0.76,
    metalness: 0.03,
    side: THREE.DoubleSide,
  }));
  const pineFrostMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6ea0ae,
    emissive: new THREE.Color(0x285670),
    emissiveIntensity: 0.08,
    roughness: 0.66,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }));
  const lilyOuterPetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    emissive: new THREE.Color(0x9bd6f8),
    emissiveIntensity: 0.16,
    roughness: 0.42,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const lilyInnerPetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc8ebff,
    emissive: new THREE.Color(0x68c4f4),
    emissiveIntensity: 0.20,
    roughness: 0.36,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }));
  const lilyStamenMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf2d072,
    emissive: new THREE.Color(0xd4a438),
    emissiveIntensity: 0.22,
    roughness: 0.32,
    metalness: 0.45,
  }));
  const pineConeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c3c28,
    roughness: 0.86,
    metalness: 0.02,
  }));

  // 优雅微弧尖瓣霜百合单瓣几何（带中脉微折与瓣尖外卷；严格 clamp t ∈ [0,1] 防负底数幂 NaN！）
  const lilyPetalGeo = tracker.geo(new THREE.PlaneGeometry(0.046, 0.105, 4, 6));
  lilyPetalGeo.translate(0, 0.0525, 0);
  const lpPos = lilyPetalGeo.attributes.position;
  for (let i = 0; i < lpPos.count; i++) {
    const px = lpPos.getX(i);
    const py = lpPos.getY(i); // 0 .. 0.105
    const t = THREE.MathUtils.clamp(py / 0.105, 0, 1);
    const widthProfile = Math.sin(Math.pow(t, 0.72) * Math.PI) * 1.15;
    const nx = px * Math.max(0.06, widthProfile);
    const cupZ = Math.sin(t * Math.PI * 0.85) * 0.016 - Math.pow(t, 2.2) * 0.024 + Math.abs(px) * 0.28;
    lpPos.setXYZ(i, nx, py, cupZ);
  }
  lpPos.needsUpdate = true;
  lilyPetalGeo.computeVertexNormals();

  // 优雅外弯披针形霜兰叶片几何
  const lanceLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.044, 0.19, 3, 7));
  lanceLeafGeo.translate(0, 0.095, 0);
  const llPos = lanceLeafGeo.attributes.position;
  for (let i = 0; i < llPos.count; i++) {
    const px = llPos.getX(i);
    const py = llPos.getY(i);
    const t = THREE.MathUtils.clamp(py / 0.19, 0, 1);
    const wProf = Math.sin(Math.pow(t, 0.65) * Math.PI);
    const archZ = t * t * 0.075;
    const droopY = py - t * t * t * 0.045;
    llPos.setXYZ(i, px * Math.max(0.05, wProf), droopY, archZ + Math.abs(px) * 0.18);
  }
  llPos.needsUpdate = true;
  lanceLeafGeo.computeVertexNormals();

  // 3D 针叶松枝单片针扇（三叉针叶束外形）
  const needleFrondShape = new THREE.Shape();
  needleFrondShape.moveTo(0, 0);
  needleFrondShape.lineTo(-0.024, 0.045);
  needleFrondShape.lineTo(-0.046, 0.078);
  needleFrondShape.lineTo(-0.014, 0.072);
  needleFrondShape.lineTo(-0.028, 0.125);
  needleFrondShape.lineTo(-0.008, 0.108);
  needleFrondShape.lineTo(0, 0.155);
  needleFrondShape.lineTo(0.008, 0.108);
  needleFrondShape.lineTo(0.028, 0.125);
  needleFrondShape.lineTo(0.014, 0.072);
  needleFrondShape.lineTo(0.046, 0.078);
  needleFrondShape.lineTo(0.024, 0.045);
  needleFrondShape.closePath();
  const needleFrondGeo = tracker.geo(new THREE.ShapeGeometry(needleFrondShape, 1));

  // 车床精致小花蕾与小球果几何
  const lilyBudGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.016, 0.018),
    new THREE.Vector2(0.022, 0.042),
    new THREE.Vector2(0.013, 0.068),
    new THREE.Vector2(0.002, 0.084),
  ], 10));
  const pineConeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.018, 0.012),
    new THREE.Vector2(0.024, 0.030),
    new THREE.Vector2(0.016, 0.050),
    new THREE.Vector2(0.002, 0.062),
  ], 9));
  const stamenAntherGeo = tracker.geo(new THREE.SphereGeometry(0.0065, 6, 5));
  const stamenFilamentGeo = tracker.geo(new THREE.CylinderGeometry(0.0018, 0.0024, 0.042, 5));

  // 构建带茎叶、双轮 6 瓣立体花冠与金蕊的 3D 霜百合单株（零浮空、茎顶实体相连）
  function buildFrostLilyPlant(x, z, stemH, yaw, lean, bloomScale = 1.0, isBudOnly = false) {
    const plant = new THREE.Group();
    plant.position.set(x, 0.275, z);
    plant.rotation.y = yaw;

    // 微弯花茎
    const tipX = Math.sin(lean) * stemH * 0.42;
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(tipX * 0.35, stemH * 0.48, 0.006),
      new THREE.Vector3(tipX, stemH, 0.012),
    ]);
    const stemMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.0065, 6, false)), botStemMat);
    plant.add(stemMesh);

    // 基部 3 片优雅外弯披针叶
    for (let li = 0; li < 3; li++) {
      const la = (li / 3) * Math.PI * 2 + 0.4;
      const leaf = new THREE.Mesh(lanceLeafGeo, botLeafMat);
      leaf.position.set(0, 0.015 + li * 0.014, 0);
      leaf.rotation.set(0.32 + (li % 2) * 0.14, la, 0);
      leaf.scale.setScalar(0.76 + (li % 2) * 0.18);
      plant.add(leaf);
    }

    // 茎顶实体连接的 6 瓣立体霜百合花冠 或 泪滴形花苞
    const head = new THREE.Group();
    head.position.set(tipX, stemH, 0.012);
    head.rotation.z = -lean * 0.55;
    head.rotation.x = 0.22;
    head.scale.setScalar(bloomScale);

    if (isBudOnly) {
      const bud = new THREE.Mesh(lilyBudGeo, lilyInnerPetalMat);
      head.add(bud);
    } else {
      // 外轮 3 片雪瓷白花瓣 + 内轮错角 3 片冰晶青花瓣
      for (let w = 0; w < 2; w++) {
        for (let pi = 0; pi < 3; pi++) {
          const pa = (pi / 3) * Math.PI * 2 + w * (Math.PI / 3);
          const pHolder = new THREE.Group();
          pHolder.rotation.y = pa;
          const petal = new THREE.Mesh(lilyPetalGeo, w === 0 ? lilyOuterPetalMat : lilyInnerPetalMat);
          petal.rotation.x = w === 0 ? 0.88 : 0.62;
          if (w === 1) petal.scale.set(0.86, 0.90, 0.86);
          pHolder.add(petal);
          head.add(pHolder);
        }
      }
      // 3 根香槟金细花丝与花药
      for (let si = 0; si < 3; si++) {
        const sa = (si / 3) * Math.PI * 2 + 0.5;
        const fil = new THREE.Mesh(stamenFilamentGeo, lilyStamenMat);
        fil.position.set(Math.cos(sa) * 0.010, 0.022, Math.sin(sa) * 0.010);
        fil.rotation.set(Math.sin(sa) * 0.28, 0, -Math.cos(sa) * 0.28);
        const anth = new THREE.Mesh(stamenAntherGeo, lilyStamenMat);
        anth.position.set(Math.cos(sa) * 0.016, 0.044, Math.sin(sa) * 0.016);
        head.add(fil, anth);
      }
    }
    plant.add(head);
    return plant;
  }

  // 构建带木质小枝与 3 层放射状 3D 松针叶扇的针叶松枝簇
  function buildPineSprig(x, z, len, yaw, tilt, sc = 1.0, withCone = false) {
    const sprig = new THREE.Group();
    sprig.position.set(x, 0.275, z);
    sprig.rotation.set(0, yaw, 0);

    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, len * 0.48, len * 0.26 * tilt),
      new THREE.Vector3(0, len * 0.88, len * 0.62 * tilt),
    ]);
    const twig = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bCurve, 6, 0.008 * sc, 5, false)), walnutMat);
    sprig.add(twig);

    // 沿枝条 3 层立体辐射松针扇（交替深冷松绿与覆霜浅松青，彻底告别棉花球！）
    [0.34, 0.64, 0.92].forEach((tFrac, tierIdx) => {
      const pt = bCurve.getPoint(tFrac);
      const frondCount = tierIdx === 2 ? 4 : 5;
      for (let fi = 0; fi < frondCount; fi++) {
        const fa = (fi / frondCount) * Math.PI * 2 + tierIdx * 0.65;
        const frond = new THREE.Mesh(needleFrondGeo, (tierIdx === 2 || fi % 2 === 1) ? pineFrostMat : pineDeepMat);
        frond.position.copy(pt);
        frond.rotation.set(0.45 + tierIdx * 0.16, fa, 0);
        frond.scale.setScalar(sc * (1.05 - tierIdx * 0.18));
        sprig.add(frond);
      }
    });
    if (withCone) {
      const cone = new THREE.Mesh(pineConeGeo, pineConeMat);
      const cp = bCurve.getPoint(0.55);
      cone.position.set(cp.x + 0.018, cp.y + 0.010, cp.z + 0.015);
      cone.rotation.set(0.45, 0.3, -0.35);
      sprig.add(cone);
    }
    return sprig;
  }

  // 左右前景 3A 精雕雪兰/霜松花箱（错开前景 ±4.8 垂绳木桩，左右位置对称舒展）
  [
    { name: 'training_planter_left',  x: -6.05, z: 3.78, seed: 81, isWinterPine: false },
    { name: 'training_planter_right', x: 5.65,  z: 3.78, seed: 93, isWinterPine: true },
  ].forEach((pb) => {
    const pg = new THREE.Group();
    pg.name = pb.name;
    pg.position.set(pb.x, 0, pb.z);

    // 1. 倒角石础 + 倒角中空木壁 + 倒角青石压顶框 + 微拱花土
    const basePlinth = new THREE.Mesh(planterBaseGeo, bluestoneMat);
    basePlinth.position.y = 0.056;
    basePlinth.receiveShadow = true;
    const wallBox = new THREE.Mesh(planterWallGeo, walnutMat);
    wallBox.position.y = 0.295;
    wallBox.castShadow = true;
    wallBox.receiveShadow = true;
    const rimCap = new THREE.Mesh(planterRimGeo, bluestoneMat);
    rimCap.position.y = 0.342;
    rimCap.castShadow = true;
    rimCap.receiveShadow = true;
    const soilBed = new THREE.Mesh(planterSoilGeo, soilMat);
    soilBed.position.y = 0.242;
    soilBed.receiveShadow = true;
    pg.add(basePlinth, wallBox, rimCap, soilBed);

    // 2. 前后雪瓷石浮雕嵌板 + 中央香槟金菱形家族微徽 + 两侧嵌板
    [-0.222, 0.222].forEach((pz) => {
      const sign = pz > 0 ? 1 : -1;
      const panel = new THREE.Mesh(planterPanelGeo, porcelainBenchMat);
      panel.position.set(0, 0.176, pz - (sign > 0 ? 0.004 : 0.010));
      const boss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), brassMat);
      boss.scale.set(1.15, 0.85, 0.36);
      boss.position.set(0, 0.176, pz + sign * 0.018);
      pg.add(panel, boss);
    });
    [-0.452, 0.452].forEach((px) => {
      const sign = px > 0 ? 1 : -1;
      const sPanel = new THREE.Mesh(planterSidePanelGeo, porcelainBenchMat);
      sPanel.rotation.y = Math.PI * 0.5;
      sPanel.position.set(px - (sign > 0 ? 0.010 : 0.004), 0.176, 0);
      pg.add(sPanel);
    });

    // 3. 四角锻铁立柱包角件 + 上下双道铁包边与 16 枚黄铜铆钉
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const vp = new THREE.Mesh(cornerVertPostGeo, forgedIronMat);
      vp.position.set(sx * 0.452, 0.176, sz * 0.222);
      pg.add(vp);
      [0.088, 0.264].forEach((cy) => {
        const stX = new THREE.Mesh(cornerStrapXGeo, forgedIronMat);
        stX.position.set(sx * 0.402, cy, sz * 0.228);
        const stZ = new THREE.Mesh(cornerStrapZGeo, forgedIronMat);
        stZ.position.set(sx * 0.458, cy, sz * 0.178);
        const rv1 = new THREE.Mesh(planterRivetGeo, brassMat);
        rv1.position.set(sx * 0.372, cy, sz * 0.237);
        const rv2 = new THREE.Mesh(planterRivetGeo, brassMat);
        rv2.position.set(sx * 0.467, cy, sz * 0.152);
        pg.add(stX, stZ, rv1, rv2);
      });
    });

    pg.add(H.createContactShadowDecal(tracker, { width: 1.18, depth: 0.72, opacity: 0.40, shape: 'rect' }));

    // 4. 立体 3D 植物群落（无棉花球疙瘩、无浮空八面体花苞，挂轻风微摆 update）
    const floraGroup = new THREE.Group();
    floraGroup.name = `${pb.name}_flora_3d`;
    if (pb.isWinterPine) {
      // 右花箱：丰茂错落的 3D 冬松针枝灌丛 + 3 枚小球果 + 4 株霜百合点缀
      [
        [0.00,  0.00, 0.30, 0.2,  0.22, 1.15, true],
        [-0.14, 0.04, 0.25, 1.4,  0.55, 1.00, false],
        [0.16, -0.03, 0.26, -0.9, 0.52, 1.04, true],
        [-0.25,-0.02, 0.22, 2.5,  0.72, 0.92, false],
        [0.26,  0.04, 0.22, -2.2, 0.70, 0.94, false],
        [-0.08,-0.07, 0.24, 3.6,  0.58, 0.96, true],
        [0.09,  0.07, 0.23, 0.6,  0.62, 0.92, false],
        [-0.31, 0.05, 0.18, 2.0,  0.84, 0.84, false],
        [0.31, -0.05, 0.19, -1.6, 0.82, 0.86, false],
      ].forEach(([px, pz, len, yaw, tilt, sc, cone]) => {
        floraGroup.add(buildPineSprig(px, pz, len, yaw, tilt, sc, cone));
      });
      [
        [-0.20, 0.06, 0.26, 0.5,  0.28, 0.92, false],
        [0.04,  0.08, 0.31, -0.6, 0.18, 1.02, false],
        [0.21,  0.02, 0.25, 1.1,  0.30, 0.90, false],
        [-0.08,-0.05, 0.28, 2.2,  0.22, 0.85, true],
      ].forEach(([lx, lz, h, yaw, lean, bsc, bud]) => {
        floraGroup.add(buildFrostLilyPlant(lx, lz, h, yaw, lean, bsc, bud));
      });
    } else {
      // 左花箱：低矮 3D 松针衬底 + 7 株高低错落立体 6 瓣霜百合 + 3 支霜百合花苞
      [
        [-0.26, 0.04, 0.18, 2.2,  0.82, 0.86, false],
        [-0.12,-0.06, 0.20, 3.5,  0.68, 0.90, false],
        [0.02,  0.05, 0.19, 0.4,  0.74, 0.88, false],
        [0.16, -0.05, 0.20, -1.3, 0.70, 0.90, true],
        [0.28,  0.03, 0.17, -2.4, 0.84, 0.84, false],
      ].forEach(([px, pz, len, yaw, tilt, sc, cone]) => {
        floraGroup.add(buildPineSprig(px, pz, len, yaw, tilt, sc, cone));
      });
      [
        [-0.28, 0.02, 0.24, 0.8,  0.32, 0.94, false],
        [-0.16, 0.06, 0.33, -0.3, 0.22, 1.08, false],
        [-0.04,-0.04, 0.38, 1.4,  0.14, 1.14, false],
        [0.09,  0.05, 0.34, -1.0, 0.20, 1.06, false],
        [0.22, -0.02, 0.29, 0.4,  0.28, 0.98, false],
        [0.30,  0.04, 0.22, -1.8, 0.36, 0.88, false],
        [-0.21,-0.05, 0.27, 2.5,  0.24, 0.92, true],
        [0.15, -0.06, 0.30, 3.0,  0.20, 0.94, true],
        [0.02,  0.08, 0.23, 0.2,  0.26, 0.86, true],
      ].forEach(([lx, lz, h, yaw, lean, bsc, bud]) => {
        floraGroup.add(buildFrostLilyPlant(lx, lz, h, yaw, lean, bsc, bud));
      });
    }
    const swayPhase = pb.seed * 0.17;
    floraGroup.update = function updatePlanterFlora(elapsed, env) {
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.32;
      const amp = 0.012 + wind * 0.022;
      floraGroup.rotation.z = Math.sin(elapsed * 1.65 + swayPhase) * amp;
      floraGroup.rotation.x = Math.cos(elapsed * 1.25 + swayPhase) * amp * 0.65;
    };
    pg.add(floraGroup);
    foliageItems.push(floraGroup);
    group.add(pg);
  });

  // 3D 弓起卷曲红枫落叶（纯 alphaTest 清晰叶缘，零硬边灰圆底盘）
  const curledLeafSpecs = [
    { x: -10.8, z: -1.4, opts: { count: 22, width: 5.2, depth: 2.4, scale: 0.92, seed: 201 } },
    { x: -1.2,  z: 2.6,  opts: { count: 24, width: 9.6, depth: 1.6, scale: 0.88, seed: 202 } },
    { x: 9.4,   z: -2.2, opts: { count: 20, width: 6.4, depth: 2.2, scale: 0.90, seed: 203 } },
  ];
  curledLeafSpecs.forEach((sc) => {
    const cl = createCurledMapleLeafScatter(THREE, tracker, worldTex, sc.opts);
    cl.position.set(sc.x, 0, sc.z);
    group.add(cl);
    scatterClusters.push(cl);
  });

  const scatterSpecs = [
    // 细碎青石子：沿砂场南北青石地边自然过渡
    { x: -7.5,  z: -5.15, opts: { type: 'pebbles', count: 28, width: 14.0, depth: 0.55, scale: 0.78, color: 0x7a889c, seed: 301 } },
    { x: 7.5,   z: -5.15, opts: { type: 'pebbles', count: 28, width: 14.0, depth: 0.55, scale: 0.78, color: 0x7a889c, seed: 302 } },
    { x: 0.0,   z: 4.55,  opts: { type: 'pebbles', count: 32, width: 22.0, depth: 0.48, scale: 0.76, color: 0x748296, seed: 303 } },
    // 风吹羊皮剑术草稿页：紧邻新课表笔记木箱与雷纳德石凳前（收拢散射半径，严避凳底与木箱底穿模）
    { x: 3.32,  z: 2.48,  opts: { type: 'papers', count: 5, radius: 0.42, scale: 0.80, color: 0x1658eb, y: 0.022, seed: 401 } },
    { x: -4.02, z: 2.46,  opts: { type: 'papers', count: 4, radius: 0.38, scale: 0.76, color: 0x8b4513, y: 0.020, seed: 402 } },
  ];
  scatterSpecs.forEach((sc) => {
    const cl = H.createGroundScatterCluster(tracker, sc.opts);
    cl.position.set(sc.x, 0, sc.z);
    group.add(cl);
    scatterClusters.push(cl);
  });

  /* ==========================================================================
   * 【六】R8 3 处原著轻小说质感 [E] 微交互（严避既有 4 交互 / 3 出口 / NPC）
   *   1. training_reynard_barrel @ (-3.4, 2.15)  r=1.65
   *   2. training_schedule_rack  @ (1.8, 2.15)   r=1.65
   *   3. training_frost_stake    @ (14.3, -1.35) r=1.65
   * ========================================================================== */
  const fxState = {
    reynardTimer: 0,
    reynardTotal: 3.6,
    reynardIdx: 0,

    scheduleTimer: 0,
    scheduleTotal: 3.6,
    scheduleIdx: 0,

    stakeTimer: 0,
    stakeTotal: 3.8,
    stakeIdx: 0,
  };

  const reynardBarrelLines = [
    '橡木桶里盛着清早刚汲来的山泉水，水面浮着两片刚落下的红枫叶。桶沿搭着那柄雷纳德叔叔削的桦木水勺——他总说练剑练到手抖的时候，舀起一口凉水才最解乏。',
    '斜倚在石凳旁的硬木短杖握把已经磨得泛出温润包浆。小时候连木剑都举不稳，叔叔便把短杖裁短半截，手把手教我站稳步子。',
    '折叠好的深青旅者斗篷上还带着淡淡的松脂与草木气息。雷纳德叔叔行遍大陆，每次回公爵府住不了几旬又要启程，唯独留下的这只水桶总被下人们打理得干干净净。',
    '舀起一勺清水轻抿一口，晨风掠过额角的细汗，凉丝丝的。……嗯，歇够了，待会儿再把叔叔教的收势练上十遍吧。',
  ];

  const scheduleRackLines = [
    '木牌上的晨练课表字迹龙飞凤舞，唯独最后一行被炭笔划掉又重写成「手臂发酸就收剑，别硬撑」。角落还有贝阿特丽丝用红墨添的一句「热茶已备好，莫着凉」。',
    '翻开木箱上压着铜书签的旧笔记，页边画着歪歪扭扭的水球与冰晶轨迹草图，旁边批着雷纳德的短评：「准头不错，就是别把园丁刚修好的木桩冻裂了」。',
    '低架上横着一柄缀霜银细剑，剑格处还凝着昨日试剑留下的薄凉水气。比起华丽繁复的礼仪配剑，果然还是这种顺手轻便的形制更合心意。',
    '微风吹得摊开的笔记纸角哗哗作响，铜书签在晨光里晃出细碎金点。真希望公爵府这般悠闲安稳的晨练时光，能一直延续下去。',
  ];

  const frostStakeLines = [
    '粗麻草绳密密缠绕着老橡木桩，桩身正面斜着刻了三道笔直的冰蓝斩痕，刃口深处还凝着尚未融化的薄霜，摸上去冰凉沁指。',
    '雷纳德叔叔曾打趣说，这根老木桩挨了侍卫们十年木剑都纹丝不动，结果差点被七岁时的希尔维亚一记冻霜横斩冻脆半边。',
    '桩脚散落着新刨下的木屑与细小冰碴。仔细看去，最深那道剑痕收势干脆利落——比起去年冬天，剑风里的滞涩感已经少了很多。',
    '指尖轻触冰晶斩痕，残余的水冰魔力微微共鸣，在晨光下折射出清澈的冰蓝微芒。看来今天魔力状态相当顺畅。',
  ];

  function applyMarkerProximity(marker, px, pz) {
    const gx = marker.group.position.x;
    const gz = marker.group.position.z;
    const dist = Math.hypot(px - gx, pz - gz);
    const ring = marker.group.children[0];
    const gem = marker.group.children[1];
    const ringT = THREE.MathUtils.clamp((2.38 - dist) / 1.05, 0, 1);
    const ringSmooth = ringT * ringT * (3 - 2 * ringT);
    if (ring) {
      ring.visible = ringSmooth > 0.01;
      if (ring.material && ring.material.uniforms && ring.material.uniforms.uOpacity) {
        ring.material.uniforms.uOpacity.value *= ringSmooth;
      }
    }
    if (gem) {
      const gemT = dist <= 2.38 ? THREE.MathUtils.clamp((2.38 - dist) / 0.95, 0, 1) : 0;
      const gemSmooth = gemT * gemT * (3 - 2 * gemT);
      gem.visible = gemSmooth > 0.01;
      if (gem.material && typeof gem.material.opacity === 'number') {
        gem.material.opacity *= gemSmooth;
      }
    }
  }

  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, 0, z);
    // 默认远距隐藏光环与悬浮八面体，靠近时平滑浮现
    applyMarkerProximity(m, 0, 0.5);
    group.add(m.group);
    interactMarkers.push(m);
  }
  addPropMarker(-3.4, 2.15, 0x7dd3fc);
  addPropMarker(1.8, 2.15, 0xe6c572);
  addPropMarker(14.3, -1.35, 0x93c5fd);

  const interactables = [
    {
      id: 'training_reynard_barrel',
      label: '雷纳德叔叔的饮水木桶与练剑短杖',
      prompt: '按 [E] 查看饮水木桶与雷纳德的练剑短杖',
      x: -3.4,
      z: 2.15,
      radius: 1.65,
      onInteract(api) {
        fxState.reynardTimer = fxState.reynardTotal;
        if (api && typeof api.playSfx === 'function') api.playSfx('water');
        scheduleEvent(0.22, () => {
          if (api && typeof api.playSfx === 'function') api.playSfx('wood');
        });
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: -2.65, y: 1.15, z: 3.15 });
        }
        const msg = reynardBarrelLines[fxState.reynardIdx % reynardBarrelLines.length];
        fxState.reynardIdx += 1;
        if (api && typeof api.notify === 'function') api.notify(msg, 4600);
      },
    },
    {
      id: 'training_schedule_rack',
      label: '石凳旁的演武课表与剑术笔记',
      prompt: '按 [E] 翻看演武课表木牌与剑术魔导笔记',
      x: 1.8,
      z: 2.15,
      radius: 1.65,
      onInteract(api) {
        fxState.scheduleTimer = fxState.scheduleTotal;
        if (api && typeof api.playSfx === 'function') api.playSfx('paper');
        scheduleEvent(0.24, () => {
          if (api && typeof api.playSfx === 'function') api.playSfx('chime');
        });
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.5, x: 1.8, y: 1.25, z: 3.22 });
        }
        const msg = scheduleRackLines[fxState.scheduleIdx % scheduleRackLines.length];
        fxState.scheduleIdx += 1;
        if (api && typeof api.notify === 'function') api.notify(msg, 4600);
      },
    },
    {
      id: 'training_frost_stake',
      label: '覆满霜痕的演武靶桩',
      prompt: '按 [E] 轻触覆满冰霜斩痕的演武靶桩',
      x: 14.3,
      z: -1.35,
      radius: 1.65,
      onInteract(api) {
        fxState.stakeTimer = fxState.stakeTotal;
        if (api && typeof api.playSfx === 'function') api.playSfx('crystal');
        scheduleEvent(0.20, () => {
          if (api && typeof api.playSfx === 'function') api.playSfx('wind');
        });
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x5fd4ff, intensity: 4.4, x: 14.3, y: 1.45, z: -2.7 });
        }
        const msg = frostStakeLines[fxState.stakeIdx % frostStakeLines.length];
        fxState.stakeIdx += 1;
        if (api && typeof api.notify === 'function') api.notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【七】零每帧 GC 动态更新循环 update(dt, elapsed, env) 与资源释放 dispose()
   * ========================================================================== */
  const reusableFlutterEnv = { windStrength: 0.35 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.32;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 驱动延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= dt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互反馈衰减
    let reynardBoost = 0;
    if (fxState.reynardTimer > 0) {
      fxState.reynardTimer = Math.max(0, fxState.reynardTimer - dt);
      reynardBoost = Math.sin((1 - fxState.reynardTimer / fxState.reynardTotal) * Math.PI);
    }
    let scheduleBoost = 0;
    if (fxState.scheduleTimer > 0) {
      fxState.scheduleTimer = Math.max(0, fxState.scheduleTimer - dt);
      scheduleBoost = Math.sin((1 - fxState.scheduleTimer / fxState.scheduleTotal) * Math.PI);
    }
    let stakeBoost = 0;
    if (fxState.stakeTimer > 0) {
      fxState.stakeTimer = Math.max(0, fxState.stakeTimer - dt);
      stakeBoost = Math.sin((1 - fxState.stakeTimer / fxState.stakeTotal) * Math.PI);
    }

    // 3. 雨天露天木面/青石湿润反光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.46, rain);
    }

    // 4. 饮水木桶清澈水面微澜、两片红枫叶轻浮旋转与木勺轻晃
    const rippleCycle = (elapsed * (0.85 + reynardBoost * 1.1)) % 1.0;
    const showRipple = reynardBoost > 0.04 || rain > 0.12;
    barrelRipple.scale.setScalar(0.35 + rippleCycle * 1.45);
    barrelRippleMat.opacity = showRipple
      ? Math.sin(rippleCycle * Math.PI) * (0.18 + reynardBoost * 0.56 + rain * 0.25)
      : 0.0;
    barrelLeafA.position.x = 0.09 + Math.sin(elapsed * 0.9) * (0.015 + reynardBoost * 0.025);
    barrelLeafA.position.z = 0.06 + Math.cos(elapsed * 0.75) * (0.014 + reynardBoost * 0.022);
    barrelLeafA.rotation.y = elapsed * (0.28 + reynardBoost * 0.8);
    barrelLeafB.position.x = -0.07 + Math.cos(elapsed * 0.82) * (0.014 + reynardBoost * 0.022);
    barrelLeafB.position.z = -0.09 + Math.sin(elapsed * 0.70) * (0.015 + reynardBoost * 0.024);
    barrelLeafB.rotation.y = -elapsed * (0.24 + reynardBoost * 0.7) + 1.2;
    waterDisc.rotation.z = elapsed * 0.08;
    ladleGroup.rotation.z = 0.24 + Math.sin(elapsed * 2.4) * (0.015 + reynardBoost * 0.05);

    // 5. 冰霜靶桩斩痕棱片微光共鸣 + 顶冠霜晶轻呼（严格压制 <= 1.35 防过曝烧白）
    const stakeGlow = Math.min(
      1.35,
      0.64 + night * 0.24 + stakeBoost * 0.42 + Math.sin(elapsed * 3.1) * 0.05
    );
    stakeFrostMat.emissiveIntensity = stakeGlow;
    crownFrost.mat.emissiveIntensity = Math.min(1.30, 0.52 + night * 0.24 + stakeBoost * 0.48);
    for (let i = 0; i < stakeFrostCrystals.length; i++) {
      const sl = stakeFrostCrystals[i];
      sl.scale.y = 1.0 + stakeBoost * 0.22 * Math.sin(elapsed * 8.0 + i);
    }

    // 6. 4 盏车床雕花铸铁演武灯柱烛芯呼吸 + 地面暖光晕贴花
    const nightWarm = 0.28 + dusk * 0.68 + night * 1.06;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'reynard' ? reynardBoost
        : cl.tag === 'schedule' ? scheduleBoost
          : cl.tag === 'stake' ? stakeBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);

      const breath = 0.89 + 0.11 * Math.sin(elapsed * 4.5 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.56,
        (0.09 + nightWarm * 0.16 + rain * 0.10 + tagBoost * 0.20) * breath
      );
    }

    // 7. 笔记书签、场边花箱与散落落叶/羊皮纸随风微颤（预分配复用 env，零 GC）
    studyBooks.update(elapsed);
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    reusableFlutterEnv.windStrength = (scheduleBoost > 0.05 || reynardBoost > 0.05)
      ? Math.max(wind, 0.58)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, reusableFlutterEnv);
    }

    // 8. 微交互地面光环近距渐显更新（远距 > 2.6m 彻底隐藏悬浮八面体与发光环）
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : 0;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 0.5;
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
      applyMarkerProximity(interactMarkers[i], px, pz);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    stakeFrostCrystals.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}
