/**
 * northforest.js
 * 区域 8 · 澄岚镇与北境旅途 · 第 5 场景：澄岚北林 · 雪松魔兽幽林
 *
 * 严格遵循 5 阶段只增不减打磨法：
 *   Pass 1 · 精制（Architecture, Sculpted Terrain, River & Spatial Composition）
 *   Pass 2 · 再精细化（Artisan Props, Instanced Flora & Storytelling Micro-Details）
 *   Pass 3 · 高质量化（Cinema Lighting, Volumetric Moonlight, Ground Fog Shader & Live Fireflies）
 *   Pass 4 · 创意化（4 个深度 [E] 微交互 + 2 项招牌 3D 动态视觉演出创意亮点）
 *   Pass 5 · 检查（资源追踪零泄漏、严守 worldTex 所有权铁律、语法与边界全检）
 */

export const SCENE_META = Object.freeze({
  id: 'northforest',
  name: '澄岚北林 · 雪松魔兽幽林',
  subtitle: '参天针叶松林、古根溪桥、石灯雾径与寒霜爪痕碑',
  region: 'journey',
  squad: 8,
  isInterior: false,
  defaultTime: 'night',
  defaultWeather: 'fog',
  leafType: 'firefly',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.4, maxZ: 2.8 },
  camera: { height: 5.0, dist: 14.8, fov: 37, lookY: 2.2, minX: -14.5, maxX: 14.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '寒息感知·冰蓝雷达脉冲与暗影兽影热源现形',
    '霜爪界碑净雪·猎人警戒符文驱雾唤萤',
  ],
});

/* ============================================================================
 * 内部确定性伪随机数与专属程序化 CanvasTexture 工坊（仅在 buildScene 内调用）
 * ============================================================================ */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createForestFloorTextures(THREE, tracker) {
  const sz = 1024;
  const cv = document.createElement('canvas');
  cv.width = sz;
  cv.height = sz;
  const ctx = cv.getContext('2d');

  const rcv = document.createElement('canvas');
  rcv.width = 512;
  rcv.height = 512;
  const rctx = rcv.getContext('2d');
  const rng = makeRng(8052026);

  // 深青黑冻苔林地基底
  const bg = ctx.createLinearGradient(0, 0, 0, sz);
  bg.addColorStop(0, '#101d22');
  bg.addColorStop(0.5, '#16262a');
  bg.addColorStop(1, '#121d24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, 512, 512);

  // 苔藓斑块与潮湿泥土层
  for (let i = 0; i < 420; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const rad = 18 + rng() * 58;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    const kind = rng();
    if (kind < 0.48) {
      g.addColorStop(0, 'rgba(26, 56, 48, 0.55)');
      g.addColorStop(1, 'rgba(18, 34, 34, 0)');
    } else if (kind < 0.78) {
      g.addColorStop(0, 'rgba(46, 39, 32, 0.42)');
      g.addColorStop(1, 'rgba(30, 26, 22, 0)');
    } else {
      // 寒霜残雪薄斑
      g.addColorStop(0, 'rgba(186, 212, 232, 0.38)');
      g.addColorStop(0.55, 'rgba(138, 174, 200, 0.18)');
      g.addColorStop(1, 'rgba(120, 150, 180, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 细密落松针纹理
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 2400; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const ang = rng() * Math.PI * 2;
    const len = 6 + rng() * 14;
    ctx.strokeStyle = rng() > 0.45 ? 'rgba(64, 52, 36, 0.46)' : 'rgba(30, 62, 52, 0.42)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // 湿润冻霜砾石与低粗糙度反光斑
  for (let i = 0; i < 650; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 1.5 + rng() * 4.2;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(110, 134, 152, 0.35)' : 'rgba(205, 226, 244, 0.28)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (i < 160) {
      const rx = (x / sz) * 512;
      const ry = (y / sz) * 512;
      const rg = rctx.createRadialGradient(rx, ry, 2, rx, ry, 14 + rng() * 24);
      rg.addColorStop(0, 'rgba(64,64,64,0.72)');
      rg.addColorStop(1, 'rgba(200,200,200,0)');
      rctx.fillStyle = rg;
      rctx.beginPath();
      rctx.arc(rx, ry, 34, 0, Math.PI * 2);
      rctx.fill();
    }
  }

  const map = tracker.tex(new THREE.CanvasTexture(cv));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 6);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(rcv));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 6);

  return { map, roughnessMap };
}

function createBoundarySteleTextures(THREE, tracker) {
  const w = 512;
  const h = 768;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');

  const ecv = document.createElement('canvas');
  ecv.width = w;
  ecv.height = h;
  const ectx = ecv.getContext('2d');
  const rng = makeRng(4419);

  // 风化青石基底
  const sg = ctx.createLinearGradient(0, 0, 0, h);
  sg.addColorStop(0, '#5a6878');
  sg.addColorStop(0.55, '#3e4c5c');
  sg.addColorStop(1, '#273541');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, w, h);

  // 石纹斑驳、冻苔与冰裂
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rng() > 0.6 ? 'rgba(20, 44, 38, 0.24)' : 'rgba(180, 206, 228, 0.11)';
    ctx.fillRect(rng() * w, rng() * h, 4 + rng() * 18, 4 + rng() * 14);
  }
  ctx.strokeStyle = 'rgba(18, 24, 34, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = 'rgba(148, 184, 212, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  // 发光贴图清黑
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // 猎人公会警戒符文（环形星阵 + 古典警戒字纹）
  const drawRunes = (target, strokeCol, glowCol) => {
    target.save();
    target.strokeStyle = strokeCol;
    target.fillStyle = strokeCol;
    if (glowCol) {
      target.shadowColor = glowCol;
      target.shadowBlur = 18;
    }
    target.lineWidth = 5;
    // 上方猎人三角星戒阵
    target.beginPath();
    target.arc(256, 154, 72, 0, Math.PI * 2);
    target.stroke();
    target.beginPath();
    target.arc(256, 154, 52, 0, Math.PI * 2);
    target.stroke();
    target.beginPath();
    target.moveTo(256, 92);
    target.lineTo(312, 188);
    target.lineTo(200, 188);
    target.closePath();
    target.stroke();
    target.beginPath();
    target.moveTo(256, 214);
    target.lineTo(212, 128);
    target.lineTo(300, 128);
    target.closePath();
    target.stroke();

    // 竖排警戒古碑铭文
    target.font = 'bold 42px "Microsoft YaHei", serif';
    target.textAlign = 'center';
    target.textBaseline = 'middle';
    const chars = ['澄', '岚', '北', '界', '·', '霜', '狼', '慎', '入'];
    chars.forEach((ch, idx) => {
      const col = idx < 4 ? 132 : idx === 4 ? 256 : 380;
      const row = idx < 4 ? 320 + idx * 82 : idx === 4 ? 280 : 320 + (idx - 5) * 82;
      target.fillText(ch, col, row);
    });

    // 底部防线符印线
    target.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const rx = 86 + i * 68;
      target.beginPath();
      target.moveTo(rx, 668);
      target.lineTo(rx + 14, 694);
      target.lineTo(rx, 720);
      target.lineTo(rx - 14, 694);
      target.closePath();
      target.stroke();
    }
    target.restore();
  };

  drawRunes(ctx, 'rgba(218, 206, 162, 0.72)', null);
  drawRunes(ectx, '#facc15', '#fef08a');

  // 三道斜劈深邃魔兽巨爪抓痕（泛着微寒冰青光）
  const claws = [
    [[84, 242], [238, 372], [430, 502]],
    [[64, 316], [224, 444], [412, 578]],
    [[96, 394], [250, 514], [434, 636]],
  ];
  claws.forEach((pts) => {
    // 漫反射深裂沟壑
    ctx.save();
    ctx.strokeStyle = '#0c1522';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
    ctx.stroke();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();

    // 寒霜青光发光沟壑
    ectx.save();
    ectx.strokeStyle = '#38bdf8';
    ectx.shadowColor = '#7dd3fc';
    ectx.shadowBlur = 22;
    ectx.lineWidth = 10;
    ectx.lineCap = 'round';
    ectx.beginPath();
    ectx.moveTo(pts[0][0], pts[0][1]);
    ectx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
    ectx.stroke();
    ectx.strokeStyle = '#e0f2fe';
    ectx.lineWidth = 3.5;
    ectx.stroke();
    ectx.restore();
  });

  const map = tracker.tex(new THREE.CanvasTexture(cv));
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = tracker.tex(new THREE.CanvasTexture(ecv));
  if ('SRGBColorSpace' in THREE) emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

function createSignpostTexture(THREE, tracker, title, sub, accentHex = '#fde68a') {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 192;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#322217';
  ctx.fillRect(0, 0, 512, 192);
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,175,0.06)' : 'rgba(12,8,4,0.14)';
    ctx.fillRect(0, i * 11, 512, 5);
  }
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 488, 168);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 46px "Microsoft YaHei", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 76);
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
  ctx.fillText(sub, 256, 136);
  const tex = tracker.tex(new THREE.CanvasTexture(cv));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWolfTrackTexture(THREE, tracker) {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 68, 6, 64, 64, 58);
  g.addColorStop(0, 'rgba(125, 211, 252, 0.55)');
  g.addColorStop(0.7, 'rgba(56, 189, 248, 0.22)');
  g.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  // 狼爪掌垫与四趾尖爪印
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.ellipse(64, 82, 22, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  const toes = [
    [34, 54, -0.35],
    [52, 38, -0.12],
    [76, 38, 0.12],
    [94, 54, 0.35],
  ];
  toes.forEach(([tx, ty, rot]) => {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // 细尖爪痕
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-3, -24);
    ctx.lineTo(3, -24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  const tex = tracker.tex(new THREE.CanvasTexture(cv));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
 * 高精程序化几何与建筑工坊（零 NaN、安全 PBR 可选链、无锥/球粗糙占位）
 * ============================================================================ */
function safeCloneTex(THREE, tracker, tex, rx = 1, ry = 1) {
  if (!tex || typeof tex.clone !== 'function') return null;
  const c = tex.clone();
  c.wrapS = THREE.RepeatWrapping;
  c.wrapT = THREE.RepeatWrapping;
  c.repeat.set(rx, ry);
  c.needsUpdate = true;
  return tracker.tex(c);
}

function mergeGeometries(THREE, geos) {
  const parts = [];
  let totalVerts = 0;
  let hasColor = false;
  for (let i = 0; i < geos.length; i++) {
    const raw = geos[i];
    if (!raw || !raw.attributes || !raw.attributes.position) continue;
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (g.attributes.color) hasColor = true;
    totalVerts += g.attributes.position.count;
    parts.push({ raw, g });
  }
  const out = new THREE.BufferGeometry();
  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  const col = hasColor ? new Float32Array(totalVerts * 3) : null;
  let vOff = 0;
  for (let i = 0; i < parts.length; i++) {
    const { raw, g } = parts[i];
    const pAttr = g.attributes.position;
    const nAttr = g.attributes.normal;
    const uAttr = g.attributes.uv;
    const cAttr = g.attributes.color;
    const cnt = pAttr.count;
    for (let k = 0; k < cnt; k++) {
      const i3 = (vOff + k) * 3;
      const i2 = (vOff + k) * 2;
      pos[i3] = pAttr.getX(k);
      pos[i3 + 1] = pAttr.getY(k);
      pos[i3 + 2] = pAttr.getZ(k);
      norm[i3] = nAttr ? nAttr.getX(k) : 0;
      norm[i3 + 1] = nAttr ? nAttr.getY(k) : 1;
      norm[i3 + 2] = nAttr ? nAttr.getZ(k) : 0;
      uv[i2] = uAttr ? uAttr.getX(k) : 0;
      uv[i2 + 1] = uAttr ? uAttr.getY(k) : 0;
      if (col) {
        col[i3] = cAttr ? cAttr.getX(k) : 1;
        col[i3 + 1] = cAttr ? cAttr.getY(k) : 1;
        col[i3 + 2] = cAttr ? cAttr.getZ(k) : 1;
      }
    }
    vOff += cnt;
    if (g !== raw) g.dispose();
    raw.dispose();
  }
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

/** 沿 CatmullRomCurve3 扫掠光滑变径管道（支持根部扩张、树皮棱脊与零 NaN 防护） */
function createTaperedTubeGeo(THREE, tracker, curve, {
  tubularSegs = 20,
  radialSegs = 9,
  rStart = 0.4,
  rEnd = 0.14,
  baseFlare = 0.0,
  fluteAmp = 0.0,
  fluteFreq = 5,
  uvRepeatU = 2.0,
  uvRepeatV = 3.5,
  capStart = false,
  capEnd = false,
  radiusFn = null,
} = {}) {
  const segT = Math.max(4, Math.floor(tubularSegs));
  const segR = Math.max(5, Math.floor(radialSegs));
  const frames = curve.computeFrenetFrames(segT, false);
  const ringVerts = segR + 1;
  const positions = [];
  const uvs = [];
  const indices = [];

  const safeN = new THREE.Vector3(1, 0, 0);
  const safeB = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i <= segT; i++) {
    const t = i / segT;
    const pt = curve.getPointAt(t);
    const nRaw = frames.normals[i];
    const bRaw = frames.binormals[i];
    const N = (nRaw && Number.isFinite(nRaw.x) && nRaw.lengthSq() > 1e-6) ? nRaw : safeN;
    const B = (bRaw && Number.isFinite(bRaw.x) && bRaw.lengthSq() > 1e-6) ? bRaw : safeB;

    const baseR = radiusFn
      ? radiusFn(t)
      : (rStart + (rEnd - rStart) * t) + baseFlare * Math.pow(Math.max(0, 1 - t * 3.2), 2.0);
    const safeR = Math.max(0.006, Number.isFinite(baseR) ? baseR : 0.05);

    for (let j = 0; j <= segR; j++) {
      const u = j / segR;
      const ang = u * Math.PI * 2;
      const flute = fluteAmp > 0 ? (1 + fluteAmp * Math.sin(ang * fluteFreq + t * 4.2) * (1 - t * 0.45)) : 1;
      const r = safeR * flute;
      const cx = -Math.cos(ang);
      const sy = Math.sin(ang);
      positions.push(
        pt.x + r * (cx * N.x + sy * B.x),
        pt.y + r * (cx * N.y + sy * B.y),
        pt.z + r * (cx * N.z + sy * B.z)
      );
      uvs.push(u * uvRepeatU, t * uvRepeatV);
    }
  }

  for (let i = 0; i < segT; i++) {
    for (let j = 0; j < segR; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  if (capStart) {
    const cIdx = positions.length / 3;
    const p0 = curve.getPointAt(0);
    positions.push(p0.x, p0.y, p0.z);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < segR; j++) {
      indices.push(cIdx, j + 1, j);
    }
  }
  if (capEnd) {
    const cIdx = positions.length / 3;
    const p1 = curve.getPointAt(1);
    const baseRing = segT * ringVerts;
    positions.push(p1.x, p1.y, p1.z);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < segR; j++) {
      indices.push(cIdx, baseRing + j, baseRing + j + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 倒角风化条石块（ExtrudeGeometry 真实斜面倒角，取代锐利直角方盒） */
function createChamferedBlockGeo(THREE, tracker, w, h, d, bevel = 0.04) {
  const bv = Math.min(bevel, w * 0.18, h * 0.22, d * 0.22);
  const hw = Math.max(0.02, w * 0.5 - bv);
  const hh = Math.max(0.02, h * 0.5 - bv);
  const innerD = Math.max(0.02, d - bv * 2);
  const sh = new THREE.Shape();
  sh.moveTo(-hw, -hh);
  sh.lineTo(hw, -hh);
  sh.lineTo(hw, hh);
  sh.lineTo(-hw, hh);
  sh.closePath();

  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: innerD,
    bevelEnabled: true,
    bevelThickness: bv,
    bevelSize: bv,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.translate(0, 0, -innerD * 0.5);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const invW = 1 / Math.max(0.05, w);
  const invH = 1 / Math.max(0.05, h);
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w * 0.5) * invW, (pos.getY(i) + h * 0.5) * invH);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 光滑有机风化溪石/林间巨岩（无缝方向噪声位移，告别尖锐多面体） */
function createOrganicBoulderGeo(THREE, tracker, {
  radius = 0.46,
  segW = 18,
  segH = 13,
  seed = 1,
  flattenBottom = 0.34,
  roughAmp = 0.16,
} = {}) {
  const geo = new THREE.SphereGeometry(radius, segW, segH);
  const pos = geo.attributes.position;
  const s1 = seed * 1.73;
  const s2 = seed * 2.91;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    const n1 = Math.sin(nx * 2.8 + s1) * Math.cos(nz * 2.5 - s2) * 0.55;
    const n2 = Math.sin((nx * 1.9 - ny * 2.4 + nz * 1.7) * 2.1 + s2) * 0.30;
    const n3 = Math.cos(ny * 4.8 + nx * 3.1 - s1) * 0.15;
    const disp = 1.0 + (n1 + n2 + n3) * roughAmp;
    let oy = y * disp;
    if (ny < -0.22) {
      const flatT = Math.min(1, (-ny - 0.22) / 0.78);
      oy = oy * (1 - flatT * flattenBottom) + (-radius * 0.52) * (flatT * flattenBottom);
    }
    pos.setXYZ(i, x * disp, oy, z * disp);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 柔美层叠阿尔卑斯雪岭山脊（光滑曲面顶点着色，彻底告别低模圆锥山） */
function createAlpineRidgeGeo(THREE, tracker, {
  width = 114,
  depth = 16,
  maxHeight = 9.5,
  segX = 80,
  segZ = 16,
  seed = 1,
  snowLine = 0.58,
  baseHex = 0x0e1a2e,
  midHex = 0x1b304c,
  snowHex = 0x9ec0df,
  rightClearFade = true,
} = {}) {
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cBase = new THREE.Color(baseHex);
  const cMid = new THREE.Color(midHex);
  const cSnow = new THREE.Color(snowHex);
  const tmpC = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const u = x / (width * 0.5); // -1..1
    const v = z / (depth * 0.5); // -1..1
    const crossProfile = Math.pow(Math.max(0, Math.cos(v * Math.PI * 0.5)), 1.35);

    const w1 = 0.52 + 0.48 * Math.sin(x * 0.085 + seed * 1.3 + Math.sin(x * 0.032) * 1.4);
    const w2 = 0.5 + 0.5 * Math.cos(x * 0.165 - seed * 2.1 + v * 0.7);
    const w3 = 0.5 + 0.5 * Math.sin(x * 0.31 + z * 0.24 + seed * 3.7);
    let hNorm = Math.pow(Math.max(0, w1 * 0.54 + w2 * 0.32 + w3 * 0.14), 1.25);

    // 两侧温柔收低，且右侧向萤尾羊山丘自然敞开林隙视野
    const edgeFade = Math.pow(Math.max(0, Math.cos(u * Math.PI * 0.48)), 0.45);
    const gladeDip = rightClearFade && u > 0.22 ? (1.0 - Math.min(0.56, (u - 0.22) * 0.85)) : 1.0;
    const ridgeH = -0.85 + maxHeight * hNorm * crossProfile * edgeFade * gladeDip;
    pos.setY(i, ridgeH);

    const elevT = Math.max(0, Math.min(1, (ridgeH + 0.5) / Math.max(1, maxHeight * 0.88)));
    if (elevT < snowLine) {
      tmpC.copy(cBase).lerp(cMid, elevT / Math.max(0.01, snowLine));
    } else {
      const snowT = Math.min(1, (elevT - snowLine) / Math.max(0.08, 1 - snowLine));
      const striation = 0.72 + 0.28 * Math.sin(x * 0.45 + z * 0.35);
      tmpC.copy(cMid).lerp(cSnow, Math.min(1, snowT * 1.15 * striation));
    }
    colors[i * 3] = tmpC.r;
    colors[i * 3 + 1] = tmpC.g;
    colors[i * 3 + 2] = tmpC.b;
  }
  pos.needsUpdate = true;
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 单 DrawCall 优美弧垂林下蕨丛几何（7 片拱弯 V 折羽叶，彻底告别圆锥蕨） */
function createArchedFernClusterGeo(THREE, tracker) {
  const frondGeos = [];
  const frondSpecs = [
    { ang: 0.0, len: 0.76, width: 0.19, arch: 0.46, pitch: 0.55 },
    { ang: 0.92, len: 0.68, width: 0.17, arch: 0.40, pitch: 0.62 },
    { ang: 1.85, len: 0.80, width: 0.20, arch: 0.48, pitch: 0.50 },
    { ang: 2.75, len: 0.64, width: 0.16, arch: 0.38, pitch: 0.66 },
    { ang: 3.68, len: 0.74, width: 0.18, arch: 0.44, pitch: 0.54 },
    { ang: 4.55, len: 0.70, width: 0.17, arch: 0.42, pitch: 0.58 },
    { ang: 5.45, len: 0.62, width: 0.15, arch: 0.35, pitch: 0.68 },
    // 中央 3 片挺拔嫩叶
    { ang: 0.45, len: 0.46, width: 0.13, arch: 0.38, pitch: 0.88 },
    { ang: 2.55, len: 0.44, width: 0.12, arch: 0.36, pitch: 0.92 },
    { ang: 4.65, len: 0.48, width: 0.13, arch: 0.40, pitch: 0.85 },
  ];
  const segs = 6;
  const cRoot = new THREE.Color(0x284d42);
  const cMid = new THREE.Color(0x6da68f);
  const cTip = new THREE.Color(0xbce2df);
  const tc = new THREE.Color();

  for (let f = 0; f < frondSpecs.length; f++) {
    const sp = frondSpecs[f];
    const cosA = Math.cos(sp.ang);
    const sinA = Math.sin(sp.ang);
    const sideX = -sinA;
    const sideZ = cosA;
    const positions = [];
    const colors = [];
    const uvs = [];
    const indices = [];

    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const horiz = sp.len * Math.pow(t, 0.92) * (1.0 - 0.14 * sp.pitch);
      const y = sp.arch * Math.sin(t * Math.PI * 0.78) + sp.pitch * 0.36 * t * (1 - t * 0.52);
      // 剑形蕨叶宽度包络：基部收细 -> 0.32 处宽展 -> 叶尖纤锐
      const halfW = sp.width * Math.sin(Math.pow(t, 0.72) * Math.PI) * (1 - 0.25 * t);
      const cx = cosA * horiz;
      const cz = sinA * horiz;
      const vLift = halfW * 0.26;

      if (t < 0.6) tc.copy(cRoot).lerp(cMid, t / 0.6);
      else tc.copy(cMid).lerp(cTip, (t - 0.6) / 0.4);

      // 左缘、中脉、右缘 3 顶点，形成立体折痕羽叶
      positions.push(
        cx - sideX * halfW, y + vLift, cz - sideZ * halfW,
        cx, y, cz,
        cx + sideX * halfW, y + vLift, cz + sideZ * halfW
      );
      colors.push(
        tc.r, tc.g, tc.b,
        tc.r * 0.88, tc.g * 0.90, tc.b * 0.92,
        tc.r, tc.g, tc.b
      );
      uvs.push(0, t, 0.5, t, 1, t);
    }

    for (let s = 0; s < segs; s++) {
      const r0 = s * 3;
      const r1 = (s + 1) * 3;
      indices.push(r0, r1, r0 + 1, r1, r1 + 1, r0 + 1);
      indices.push(r0 + 1, r1 + 1, r0 + 2, r1 + 1, r1 + 2, r0 + 2);
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    fg.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    fg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    fg.setIndex(indices);
    fg.computeVertexNormals();
    frondGeos.push(fg);
  }
  return tracker.geo(mergeGeometries(THREE, frondGeos));
}

/** 远景松林双交叉羽叶剪影卡几何（零圆锥，配合 foliageCluster 贴图） */
function createCrossedBotanicalCardGeo(THREE, tracker, w = 4.6, h = 9.8) {
  const p1 = new THREE.PlaneGeometry(w, h);
  p1.translate(0, h * 0.48, 0);
  const p2 = new THREE.PlaneGeometry(w * 0.94, h * 0.96);
  p2.rotateY(Math.PI / 3);
  p2.translate(0, h * 0.46, 0);
  const p3 = new THREE.PlaneGeometry(w * 0.92, h * 0.92);
  p3.rotateY(-Math.PI / 3);
  p3.translate(0, h * 0.45, 0);
  return tracker.geo(mergeGeometries(THREE, [p1, p2, p3]));
}

/** 荧光伞菌完整茎+波纹菌盖合批几何（单 DrawCall） */
function createMushroomGeo(THREE, tracker) {
  const stemProfile = [
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.026, 0.06),
    new THREE.Vector2(0.020, 0.14),
    new THREE.Vector2(0.028, 0.20),
  ];
  const stem = new THREE.LatheGeometry(stemProfile, 7);
  const capProfile = [
    new THREE.Vector2(0.002, 0.285),
    new THREE.Vector2(0.055, 0.278),
    new THREE.Vector2(0.115, 0.245),
    new THREE.Vector2(0.155, 0.198),
    new THREE.Vector2(0.132, 0.184),
    new THREE.Vector2(0.032, 0.194),
  ];
  const cap = new THREE.LatheGeometry(capProfile, 11);
  return tracker.geo(mergeGeometries(THREE, [stem, cap]));
}

/** 根裙外扩的风化矮树桩（LatheGeometry + 微斜断口，告别直柱） */
function createFlutedStumpGeo(THREE, tracker) {
  const prof = [
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.35, 0.10),
    new THREE.Vector2(0.28, 0.24),
    new THREE.Vector2(0.25, 0.44),
    new THREE.Vector2(0.23, 0.58),
    new THREE.Vector2(0.004, 0.56),
  ];
  const geo = new THREE.LatheGeometry(prof, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const rootFlute = 1 + 0.16 * Math.sin(ang * 5.0) * Math.max(0, 1 - y / 0.42);
    const topTilt = y > 0.46 ? x * 0.26 : 0;
    pos.setXYZ(i, x * rootFlute, y + topTilt, z * rootFlute);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 盘根错节苍老古松（变径弯干 + 树皮 PBR + 多层羽状雪松叶簇，彻底消灭圆锥树冠） */
function buildAncientRootTree(THREE, tracker, worldTex, pbr, { scale = 1.0, hasClawMarks = false, seed = 1 } = {}) {
  const g = new THREE.Group();
  const barkMat = pbr.barkMat;
  const mossMat = pbr.mossMat;

  // 1. 曲线渐变主干（根部扩张 + 树皮棱沟）
  const lean = (seed % 2 === 0 ? 1 : -1) * 0.28 * scale;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.08, 0),
    new THREE.Vector3(lean * 0.45, 2.2 * scale, 0.12 * scale),
    new THREE.Vector3(-lean * 0.25, 4.9 * scale, -0.14 * scale),
    new THREE.Vector3(lean * 0.35, 7.6 * scale, 0.05 * scale),
  ]);
  const trunk = new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, trunkCurve, {
      tubularSegs: 20,
      radialSegs: 10,
      rStart: 0.72 * scale,
      rEnd: 0.22 * scale,
      baseFlare: 0.36 * scale,
      fluteAmp: 0.11,
      fluteFreq: 6,
      uvRepeatU: 2.5,
      uvRepeatV: 4.5,
      capEnd: true,
    }),
    barkMat
  );
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // 2. 6 条盘曲渐变巨型古树根（顺着坡地没入冻土）
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.28 + seed * 0.4;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.44 * scale, 1.38 * scale, Math.sin(a) * 0.44 * scale),
      new THREE.Vector3(Math.cos(a + 0.14) * 1.45 * scale, 0.62 * scale, Math.sin(a + 0.14) * 1.45 * scale),
      new THREE.Vector3(Math.cos(a - 0.10) * 2.48 * scale, 0.18 * scale, Math.sin(a - 0.10) * 2.48 * scale),
      new THREE.Vector3(Math.cos(a) * 3.35 * scale, -0.22 * scale, Math.sin(a) * 3.35 * scale),
    ]);
    const rootMesh = new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, curve, {
        tubularSegs: 16,
        radialSegs: 7,
        rStart: 0.32 * scale,
        rEnd: 0.055 * scale,
        fluteAmp: 0.08,
        fluteFreq: 4,
        uvRepeatU: 1.5,
        uvRepeatV: 3.0,
        capEnd: true,
      }),
      barkMat
    );
    rootMesh.castShadow = true;
    g.add(rootMesh);

    if (i % 2 === 0) {
      const mossPad = new THREE.Mesh(
        createOrganicBoulderGeo(THREE, tracker, { radius: 0.34 * scale, segW: 12, segH: 9, seed: seed * 19 + i, flattenBottom: 0.5 }),
        mossMat
      );
      mossPad.position.set(Math.cos(a + 0.1) * 1.15 * scale, 0.42 * scale, Math.sin(a + 0.1) * 1.15 * scale);
      mossPad.scale.set(1.45, 0.42, 1.15);
      g.add(mossPad);
    }
  }

  // 3. 伸展粗壮松枝 + 多层手绘羽状雪松叶簇冠层（彻底告别圆锥堆叠）
  const canopy = new THREE.Group();
  const clusterTex = worldTex && typeof worldTex.foliageCluster === 'function' ? worldTex.foliageCluster('snowPine') : null;
  const pineLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: clusterTex,
    color: 0xdff0fa,
    transparent: true,
    alphaTest: 0.30,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0.02,
  }));
  const cardGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));

  for (let tier = 0; tier < 5; tier++) {
    const ty = (3.15 + tier * 1.25) * scale;
    const reach = (3.4 - tier * 0.48) * scale;
    const boughs = tier < 3 ? 4 : 3;
    for (let b = 0; b < boughs; b++) {
      const a = (b / boughs) * Math.PI * 2 + tier * 0.85 + seed * 0.6;
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, ty, 0),
        new THREE.Vector3(Math.cos(a) * reach * 0.45, ty - 0.18 * scale, Math.sin(a) * reach * 0.45),
        new THREE.Vector3(Math.cos(a) * reach * 0.88, ty + 0.12 * scale, Math.sin(a) * reach * 0.88),
      ]);
      const limb = new THREE.Mesh(
        createTaperedTubeGeo(THREE, tracker, bCurve, {
          tubularSegs: 8,
          radialSegs: 6,
          rStart: (0.14 - tier * 0.016) * scale,
          rEnd: 0.035 * scale,
        }),
        barkMat
      );
      canopy.add(limb);

      const cw = (2.65 - tier * 0.28) * scale;
      const ch = (1.85 - tier * 0.16) * scale;
      for (let c = 0; c < 2; c++) {
        const card = new THREE.Mesh(cardGeo, pineLeafMat);
        card.position.set(
          Math.cos(a) * reach * (0.58 + c * 0.18),
          ty + (0.28 + c * 0.12) * scale,
          Math.sin(a) * reach * (0.58 + c * 0.18)
        );
        card.scale.set(cw, ch, 1);
        card.rotation.set(0.10, a + c * Math.PI * 0.45, (c === 0 ? 0.06 : -0.06));
        canopy.add(card);
      }
    }
    // 中心丰盈松冠交叉羽卡
    for (let k = 0; k < 2; k++) {
      const crownCard = new THREE.Mesh(cardGeo, pineLeafMat);
      crownCard.position.set(0, ty + 0.55 * scale, 0);
      crownCard.scale.set((3.9 - tier * 0.55) * scale, (2.25 - tier * 0.16) * scale, 1);
      crownCard.rotation.y = tier * 0.7 + k * Math.PI * 0.5;
      canopy.add(crownCard);
    }
  }
  g.add(canopy);

  // 界碑旁古树干上的三道冰寒弯曲巨爪抓痕
  let clawGlowMat = null;
  if (hasClawMarks) {
    clawGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    for (let c = 0; c < 3; c++) {
      const ox = (-0.22 + c * 0.22) * scale;
      const slashCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ox - 0.18 * scale, 2.92 * scale, 0.62 * scale),
        new THREE.Vector3(ox + 0.02 * scale, 2.24 * scale, 0.74 * scale),
        new THREE.Vector3(ox + 0.24 * scale, 1.56 * scale, 0.64 * scale),
      ]);
      const slash = new THREE.Mesh(
        createTaperedTubeGeo(THREE, tracker, slashCurve, {
          tubularSegs: 10,
          radialSegs: 5,
          rStart: 0.015 * scale,
          rEnd: 0.012 * scale,
          radiusFn: (t) => Math.max(0.008, Math.sin(t * Math.PI) * 0.042 * scale),
        }),
        clawGlowMat
      );
      g.add(slash);
    }
  }
  return { group: g, canopy, clawGlowMat };
}

/** 倒伏长苔古树干（曲线渐变主干 + 树皮 PBR + 裸露树根 + 厚苔藓垫 + 荧光灵芝木耳） */
function buildMossyFallenTrunk(THREE, tracker, H, pbr, {
  x,
  z,
  rotY = 0.45,
  length = 5.4,
  baseRadius = 0.56,
  seed = 1,
} = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const rng = makeRng(seed * 9137);

  // 1. 曲线渐变倒伏主干（由粗壮根颈平缓弓起至碎裂树梢）
  const halfL = length * 0.5;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-halfL, baseRadius * 0.78, 0.12),
    new THREE.Vector3(-halfL * 0.35, baseRadius * 0.92, -0.18),
    new THREE.Vector3(halfL * 0.32, baseRadius * 0.66, 0.22),
    new THREE.Vector3(halfL, baseRadius * 0.44, -0.06),
  ]);
  const trunkMesh = new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, trunkCurve, {
      tubularSegs: 26,
      radialSegs: 11,
      rStart: baseRadius,
      rEnd: baseRadius * 0.46,
      baseFlare: baseRadius * 0.32,
      fluteAmp: 0.12,
      fluteFreq: 7,
      uvRepeatU: 2.2,
      uvRepeatV: 4.5,
      capStart: true,
      capEnd: true,
    }),
    pbr.barkMat
  );
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  g.add(trunkMesh);

  // 2. 连根拔起端：5 条向空斜翘的枯老树根
  const startPt = trunkCurve.getPointAt(0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.35;
    const rLen = 0.95 + rng() * 0.75;
    const rCurve = new THREE.CatmullRomCurve3([
      startPt.clone().add(new THREE.Vector3(0.08, Math.sin(a) * baseRadius * 0.55, Math.cos(a) * baseRadius * 0.55)),
      startPt.clone().add(new THREE.Vector3(-rLen * 0.52, Math.sin(a) * rLen * 0.65 + 0.22, Math.cos(a) * rLen * 0.55)),
      startPt.clone().add(new THREE.Vector3(-rLen, Math.max(-0.18, Math.sin(a) * rLen * 0.75), Math.cos(a) * rLen * 0.82)),
    ]);
    const rootLimb = new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, rCurve, {
        tubularSegs: 10,
        radialSegs: 6,
        rStart: baseRadius * 0.28,
        rEnd: 0.04,
        capEnd: true,
      }),
      pbr.barkMat
    );
    g.add(rootLimb);
  }

  // 3. 折断端：木质劈裂纤维尖刺 + 苍老侧枝残桠
  const endPt = trunkCurve.getPointAt(1);
  for (let s = 0; s < 5; s++) {
    const a = (s / 5) * Math.PI * 2 + seed;
    const spLen = 0.26 + rng() * 0.38;
    const spCurve = new THREE.CatmullRomCurve3([
      endPt.clone().add(new THREE.Vector3(-0.08, Math.sin(a) * baseRadius * 0.36, Math.cos(a) * baseRadius * 0.36)),
      endPt.clone().add(new THREE.Vector3(spLen, Math.sin(a) * baseRadius * 0.30, Math.cos(a) * baseRadius * 0.30)),
    ]);
    const splinter = new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, spCurve, { tubularSegs: 5, radialSegs: 5, rStart: 0.075, rEnd: 0.012, capEnd: true }),
      pbr.heartwoodMat
    );
    g.add(splinter);
  }

  const branchBase = trunkCurve.getPointAt(0.42);
  const snags = [
    [branchBase.clone(), branchBase.clone().add(new THREE.Vector3(0.45, 0.82, -0.32)), branchBase.clone().add(new THREE.Vector3(0.88, 1.32, -0.58))],
    [trunkCurve.getPointAt(0.68), trunkCurve.getPointAt(0.68).add(new THREE.Vector3(-0.22, 0.55, 0.48)), trunkCurve.getPointAt(0.68).add(new THREE.Vector3(-0.35, 0.92, 0.82))],
  ];
  snags.forEach((pts) => {
    const bMesh = new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, new THREE.CatmullRomCurve3(pts), {
        tubularSegs: 10,
        radialSegs: 6,
        rStart: 0.14,
        rEnd: 0.025,
        capEnd: true,
      }),
      pbr.barkMat
    );
    g.add(bMesh);
  });

  // 4. 顺树脊铺覆的厚软湿苔藓垫、残雪与微光木耳菌群
  const shelfGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.06, 0.035, 9, 1, false, 0, Math.PI * 1.15));
  for (let m = 0; m < 7; m++) {
    const t = 0.12 + m * 0.12;
    const p = trunkCurve.getPointAt(t);
    const localR = baseRadius * (1.0 - t * 0.52);
    const mossPillow = new THREE.Mesh(
      createOrganicBoulderGeo(THREE, tracker, { radius: localR * 0.72, segW: 12, segH: 9, seed: seed * 43 + m, flattenBottom: 0.55 }),
      m % 3 === 1 ? pbr.snowMossMat : pbr.mossMat
    );
    mossPillow.position.set(p.x, p.y + localR * 0.62, p.z + (m % 2 === 0 ? 0.08 : -0.06));
    mossPillow.scale.set(1.55, 0.36, 0.92);
    g.add(mossPillow);

    if (m === 2 || m === 4 || m === 5) {
      const shelf = new THREE.Mesh(shelfGeo, pbr.fungiMat);
      shelf.position.set(p.x + 0.1, p.y + localR * 0.12, p.z + localR * 0.85);
      shelf.scale.setScalar(0.85 + (m % 2) * 0.45);
      g.add(shelf);
    }
  }

  // 5. 缠绕树干的曲折苍翠藤蔓 + 旁生常春藤叶丛
  const vinePts = [];
  for (let k = 0; k <= 12; k++) {
    const t = 0.08 + (k / 12) * 0.82;
    const p = trunkCurve.getPointAt(t);
    const localR = baseRadius * (1.02 - t * 0.50) + 0.03;
    const ang = k * 0.95 + seed;
    vinePts.push(new THREE.Vector3(p.x, p.y + Math.sin(ang) * localR, p.z + Math.cos(ang) * localR));
  }
  const vineMesh = new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, new THREE.CatmullRomCurve3(vinePts), {
      tubularSegs: 28,
      radialSegs: 6,
      rStart: 0.036,
      rEnd: 0.015,
    }),
    pbr.vineMat
  );
  g.add(vineMesh);

  let foliage = null;
  if (H && typeof H.createLayeredFoliageCluster === 'function') {
    foliage = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 1.55,
      height: 0.85,
      depth: 1.15,
      layers: 6,
      color: 0x3b6e5c,
      swayAmp: 0.035,
      seed: 510 + seed * 17,
      withShadow: false,
    });
    foliage.position.set(-halfL * 0.25, 0.02, 0.62);
    g.add(foliage);
  }

  return { group: g, foliage };
}

/** 吉卜力幽林哥特古石残垣（风化倒角砌石块 + 破碎尖拱券石 + 缠绕曲线藤蔓 + 垂挂常春藤） */
function buildGothicWoodlandRuins(THREE, tracker, H, pbr, {
  x,
  z,
  rotY = 0,
  span = 3.6,
  leftHeight = 4.6,
  rightHeight = 3.9,
  brokenCrown = true,
  withSideWall = true,
  seed = 1,
} = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const rng = makeRng(seed * 7331);
  const foliageClusters = [];

  const halfSpan = span * 0.5;
  const pierW = 0.84;
  const pierD = 0.88;

  // 1. 覆苔倒角石阶基座与散落铺地古石板
  const plinthGeo = createChamferedBlockGeo(THREE, tracker, pierW + 0.42, 0.34, pierD + 0.42, 0.05);
  const subPlinthGeo = createChamferedBlockGeo(THREE, tracker, pierW + 0.22, 0.24, pierD + 0.22, 0.04);
  const blockMainGeo = createChamferedBlockGeo(THREE, tracker, pierW, 0.52, pierD, 0.048);
  const blockAltGeo = createChamferedBlockGeo(THREE, tracker, pierW * 0.94, 0.46, pierD * 0.96, 0.045);
  const capProfile = [
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.56, 0.09),
    new THREE.Vector2(0.66, 0.19),
    new THREE.Vector2(0.62, 0.28),
    new THREE.Vector2(0.48, 0.30),
  ];
  const impostGeo = tracker.geo(new THREE.LatheGeometry(capProfile, 8));

  const springY = Math.min(leftHeight, rightHeight) - 0.58;

  [-1, 1].forEach((side, sIdx) => {
    const px = side * (halfSpan + pierW * 0.45);
    const colH = side < 0 ? leftHeight : rightHeight;

    const pBase = new THREE.Mesh(plinthGeo, pbr.stoneDarkMat);
    pBase.position.set(px, 0.14, 0);
    pBase.receiveShadow = true;
    pBase.castShadow = true;
    const pMid = new THREE.Mesh(subPlinthGeo, pbr.stoneMat);
    pMid.position.set(px, 0.40, 0);
    g.add(pBase, pMid);

    // 逐层交错垒砌的风化倒角块石（轻微岁差错位与风化倾斜）
    const courses = Math.max(4, Math.floor((springY - 0.52) / 0.50));
    let curY = 0.52;
    for (let c = 0; c < courses; c++) {
      const useAlt = (c + sIdx) % 2 === 1;
      const hStep = useAlt ? 0.46 : 0.52;
      const blk = new THREE.Mesh(useAlt ? blockAltGeo : blockMainGeo, c % 3 === 0 ? pbr.stoneMossMat : pbr.stoneMat);
      blk.position.set(
        px + (rng() - 0.5) * 0.045,
        curY + hStep * 0.5,
        (rng() - 0.5) * 0.045
      );
      blk.rotation.set((rng() - 0.5) * 0.03, (rng() - 0.5) * 0.06, (rng() - 0.5) * 0.03);
      blk.castShadow = true;
      blk.receiveShadow = true;
      g.add(blk);
      curY += hStep - 0.015;
    }

    // 哥特八角雕花柱头（Springline Impost Capital）
    const cap = new THREE.Mesh(impostGeo, pbr.stonePaleMat);
    cap.position.set(px, curY - 0.02, 0);
    cap.rotation.y = Math.PI / 8;
    g.add(cap);

    // 柱侧细长半露哥特附柱（Engaged Colonnette）
    const shaftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px - side * pierW * 0.48, 0.48, pierD * 0.24),
      new THREE.Vector3(px - side * pierW * 0.48, curY, pierD * 0.24),
    ]);
    const colonnette = new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, shaftCurve, { tubularSegs: 6, radialSegs: 8, rStart: 0.115, rEnd: 0.105 }),
      pbr.stonePaleMat
    );
    g.add(colonnette);

    // 柱墩顶部覆苔与积雪软垫
    const mossTop = new THREE.Mesh(
      createOrganicBoulderGeo(THREE, tracker, { radius: 0.34, segW: 12, segH: 9, seed: seed * 31 + sIdx, flattenBottom: 0.55 }),
      pbr.mossMat
    );
    mossTop.position.set(px + side * 0.26, 0.24, 0.36);
    mossTop.scale.set(1.3, 0.45, 1.0);
    g.add(mossTop);

    // 断裂石墙矮残垣（向左/右阶梯式残缺延伸）
    if (withSideWall && (side < 0 || !brokenCrown)) {
      const wallSegs = 3;
      for (let w = 0; w < wallSegs; w++) {
        const tiers = Math.max(1, 3 - w);
        const wx = px + side * (pierW * 0.92 + w * 0.72);
        for (let t = 0; t < tiers; t++) {
          const wb = new THREE.Mesh(
            createChamferedBlockGeo(THREE, tracker, 0.72, 0.46, 0.56, 0.042),
            (w + t) % 2 === 0 ? pbr.stoneMat : pbr.stoneMossMat
          );
          wb.position.set(wx, 0.23 + t * 0.45, (rng() - 0.5) * 0.05);
          wb.rotation.set((rng() - 0.5) * 0.04, (rng() - 0.5) * 0.08, (rng() - 0.5) * 0.05);
          wb.castShadow = true;
          g.add(wb);
        }
      }
    }

    // 缠绕柱墩蜿蜒攀爬的曲线古藤（CatmullRomCurve3 变径藤蔓）
    const vinePts = [];
    const turns = 12;
    for (let k = 0; k <= turns; k++) {
      const vt = k / turns;
      const ang = vt * Math.PI * 3.1 + sIdx * 2.2;
      const rad = pierW * 0.58 + 0.04;
      vinePts.push(new THREE.Vector3(
        px + Math.cos(ang) * rad,
        0.18 + vt * (colH - 0.35),
        Math.sin(ang) * (pierD * 0.56 + 0.04)
      ));
    }
    const climbVine = new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, new THREE.CatmullRomCurve3(vinePts), {
        tubularSegs: 28,
        radialSegs: 6,
        rStart: 0.052,
        rEnd: 0.016,
      }),
      pbr.vineMat
    );
    g.add(climbVine);
  });

  // 2. 破碎哥特尖拱石券（独立倒角楔形拱石 Voussoirs 沿尖拱轨迹砌筑，中间自然残断！）
  const archApexY = springY + span * 0.62;
  const voussoirGeo = createChamferedBlockGeo(THREE, tracker, 0.44, 0.56, 0.68, 0.042);
  const ribGeo = createChamferedBlockGeo(THREE, tracker, 0.24, 0.48, 0.78, 0.032);
  const leftEndT = brokenCrown ? 0.76 : 0.98;
  const rightEndT = brokenCrown ? 0.56 : 0.98;

  const samplePointedArch = (side, t) => {
    const x0 = side * (halfSpan + 0.08);
    const y0 = springY + 0.22;
    const cx = side * (halfSpan * 0.84);
    const cy = springY + span * 0.42;
    const x1 = 0;
    const y1 = archApexY;
    const u = 1 - t;
    return new THREE.Vector3(
      u * u * x0 + 2 * u * t * cx + t * t * x1,
      u * u * y0 + 2 * u * t * cy + t * t * y1,
      0
    );
  };

  [-1, 1].forEach((side) => {
    const maxT = side < 0 ? leftEndT : rightEndT;
    const steps = Math.max(4, Math.round(maxT * 8));
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.45) / 8;
      if (t > maxT) break;
      const p = samplePointedArch(side, t);
      const pNext = samplePointedArch(side, Math.min(1, t + 0.06));
      const ang = Math.atan2(pNext.y - p.y, pNext.x - p.x);
      const vMesh = new THREE.Mesh(voussoirGeo, i % 3 === 1 ? pbr.stoneMossMat : pbr.stonePaleMat);
      vMesh.position.copy(p);
      vMesh.rotation.z = ang - Math.PI * 0.5 + (rng() - 0.5) * 0.06;
      vMesh.castShadow = true;
      vMesh.receiveShadow = true;
      g.add(vMesh);

      const innerRib = new THREE.Mesh(ribGeo, pbr.stoneDarkMat);
      innerRib.position.set(p.x - side * 0.14 * (1 - t * 0.5), p.y - 0.10, 0);
      innerRib.rotation.z = vMesh.rotation.z;
      g.add(innerRib);
    }
  });

  // 若完整拱则加雕花拱心石；若破碎拱则让悬空藤蔓飞跃残缺拱口并在地面散落倾塌石块！
  if (!brokenCrown) {
    const keystone = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.52, 0.74, 0.82, 0.05), pbr.stonePaleMat);
    keystone.position.set(0, archApexY + 0.04, 0);
    g.add(keystone);
  } else {
    const pLeftTip = samplePointedArch(-1, leftEndT);
    const pRightTip = samplePointedArch(1, rightEndT);
    const bridgeVine = new THREE.CatmullRomCurve3([
      pLeftTip.clone().add(new THREE.Vector3(-0.18, 0.12, 0.22)),
      new THREE.Vector3((pLeftTip.x + pRightTip.x) * 0.5, Math.min(pLeftTip.y, pRightTip.y) - 0.55, 0.18),
      pRightTip.clone().add(new THREE.Vector3(0.12, 0.08, -0.14)),
    ]);
    g.add(new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, bridgeVine, { tubularSegs: 20, radialSegs: 6, rStart: 0.042, rEnd: 0.028 }),
      pbr.vineMat
    ));

    // 地面跌落覆苔的破碎拱石残块
    const fallenSpecs = [
      [-0.45, 0.20, 0.42, 0.24, 0.6, 0.18],
      [0.38, 0.24, -0.28, -0.18, -0.8, 0.35],
      [0.92, 0.18, 0.58, 0.12, 1.1, -0.22],
    ];
    fallenSpecs.forEach(([fx, fy, fz, rx, ry, rz]) => {
      const fb = new THREE.Mesh(voussoirGeo, pbr.stoneMossMat);
      fb.position.set(fx, fy, fz);
      fb.rotation.set(rx, ry, rz);
      fb.castShadow = true;
      g.add(fb);
    });
  }

  // 3. 垂挂常春藤帘与拱脚寒苔叶丛
  if (H && typeof H.createLayeredFoliageCluster === 'function') {
    const pTipL = samplePointedArch(-1, Math.min(0.68, leftEndT));
    const vineDrapeL = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.35,
      height: 2.45,
      depth: 0.45,
      layers: 5,
      color: 0x3b6e5c,
      swayAmp: 0.045,
      seed: 610 + seed * 13,
      withShadow: false,
    });
    vineDrapeL.position.set(pTipL.x, pTipL.y, 0.32);
    g.add(vineDrapeL);
    foliageClusters.push(vineDrapeL);

    const pTipR = samplePointedArch(1, Math.min(0.50, rightEndT));
    const vineDrapeR = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.15,
      height: 2.05,
      depth: 0.42,
      layers: 5,
      color: 0x336255,
      swayAmp: 0.042,
      seed: 640 + seed * 19,
      withShadow: false,
    });
    vineDrapeR.position.set(pTipR.x, pTipR.y, -0.28);
    g.add(vineDrapeR);
    foliageClusters.push(vineDrapeR);
  }

  return { group: g, foliageClusters };
}

function buildLurkingBeastThermal(THREE, tracker, {
  x,
  z,
  yaw = 0,
  eyeColor = 0x38bdf8,
  scale = 1.0,
  phase = 0,
} = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;

  // 自定义 Fresnel 暖红-琥珀热源成像 ShaderMaterial（平时透明隐藏，雷达扫过现形！）
  const thermalMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uReveal: { value: 0.0 },
      uTime: { value: 0.0 },
      uCoreColor: { value: new THREE.Color(0xff4d1a) },
      uEdgeColor: { value: new THREE.Color(0xfbbf24) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewV;
      varying float vY;
      void main() {
        vY = position.y;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewV = normalize(-mv.xyz);
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uReveal;
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uEdgeColor;
      varying vec3 vNormalV;
      varying vec3 vViewV;
      varying float vY;
      void main() {
        if (uReveal <= 0.005) discard;
        float rim = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewV))), 1.75);
        float scan = 0.78 + 0.22 * sin(vY * 14.0 - uTime * 8.0);
        vec3 col = mix(uCoreColor, uEdgeColor, clamp(rim * 1.15, 0.0, 1.0));
        float alpha = (0.28 + rim * 0.85) * scan * uReveal;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  // 3D 低多边形潜伏魔狼轮廓
  const body = new THREE.Group();
  const torso = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.55, 0.62, 0.56)), thermalMat);
  torso.position.set(0, 0.86, 0);
  const chest = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.42, 0)), thermalMat);
  chest.position.set(0.55, 0.96, 0);
  const head = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 0.72, 6)), thermalMat);
  head.rotation.z = -Math.PI * 0.42;
  head.position.set(1.06, 1.12, 0);
  const earL = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.09, 0.28, 4)), thermalMat);
  earL.position.set(0.86, 1.44, 0.15);
  const earR = earL.clone();
  earR.position.z = -0.15;
  const tail = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.15, 0.86, 5)), thermalMat);
  tail.rotation.z = 1.05;
  tail.position.set(-1.02, 0.84, 0);
  body.add(torso, chest, head, earL, earR, tail);

  [
    [0.52, 0.42, 0.22],
    [0.52, 0.42, -0.22],
    [-0.56, 0.42, 0.2],
    [-0.56, 0.42, -0.2],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.06, 0.82, 6)), thermalMat);
    leg.position.set(lx, ly, lz);
    body.add(leg);
  });
  body.scale.setScalar(scale);
  g.add(body);

  // 头顶警戒菱形标记（现形时浮现）
  const alertMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xff6b35,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const alertRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.36, 0.48, 4)), alertMat);
  alertRing.position.set(0.25 * scale, 2.35 * scale, 0);
  g.add(alertRing);

  // 平时若隐若现的成对暗影魔兽狼眸（始终朝向林道方向）
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(1.02 * scale, 1.2 * scale, 0);
  const eyeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: eyeColor,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const eyeL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068 * scale, 8, 8)), eyeMat);
  eyeL.position.set(0.12 * scale, 0, 0.14 * scale);
  eyeL.scale.set(0.65, 0.72, 1.25);
  const eyeR = eyeL.clone();
  eyeR.position.z = -0.14 * scale;
  eyeGroup.add(eyeL, eyeR);
  g.add(eyeGroup);

  return {
    group: g,
    body,
    eyeGroup,
    eyeMat,
    thermalMat,
    alertRing,
    alertMat,
    x,
    z,
    phase,
    revealTimer: 0,
  };
}

/* ============================================================================
 * buildScene(THREE, ctx) 主构建入口
 * ============================================================================ */
export function buildScene(THREE, ctx) {
  const { worldTex, texLib, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  const rng = makeRng(20260805);
  const foliageSwayers = [];

  // 安全可选链提取共享 PBR 通道（严禁向 tracker.tex 传入未克隆共享贴图）
  const ashlarPbr = worldTex?.pbrMaps?.('ashlar') || null;
  const cobblePbr = worldTex?.pbrMaps?.('cobble') || null;
  const walnutPbr = worldTex?.pbrMaps?.('walnut') || null;
  const barkLib = texLib?.darkBark || null;
  const stoneWallDarkTex = safeCloneTex(THREE, tracker, worldTex?.stoneWall?.('dark'), 2, 2);
  const stoneWallPaleTex = safeCloneTex(THREE, tracker, worldTex?.stoneWall?.('porcelain'), 2, 2);
  const barkMapTex = safeCloneTex(THREE, tracker, barkLib?.map, 1, 2);
  const barkNormTex = safeCloneTex(THREE, tracker, barkLib?.normalMap, 1, 2);
  const barkRoughTex = safeCloneTex(THREE, tracker, barkLib?.roughnessMap, 1, 2);

  const pbr = {
    barkMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: barkMapTex ? 0x6b5646 : 0x2d211a,
      map: barkMapTex || null,
      normalMap: barkNormTex || walnutPbr?.normalMap || null,
      bumpMap: !barkNormTex ? (walnutPbr?.bumpMap || null) : null,
      bumpScale: 0.032,
      roughnessMap: barkRoughTex || walnutPbr?.roughnessMap || null,
      roughness: 0.92,
      metalness: 0.03,
    })),
    heartwoodMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c4432,
      bumpMap: walnutPbr?.bumpMap || null,
      bumpScale: 0.025,
      roughnessMap: walnutPbr?.roughnessMap || null,
      roughness: 0.88,
      metalness: 0.02,
    })),
    stoneMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x526375,
      map: stoneWallDarkTex || null,
      normalMap: ashlarPbr?.normalMap || null,
      bumpMap: ashlarPbr?.bumpMap || null,
      bumpScale: 0.032,
      roughnessMap: ashlarPbr?.roughnessMap || null,
      roughness: 0.84,
      metalness: 0.06,
    })),
    stoneDarkMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b4858,
      map: stoneWallDarkTex || null,
      normalMap: ashlarPbr?.normalMap || null,
      bumpMap: ashlarPbr?.bumpMap || null,
      bumpScale: 0.034,
      roughnessMap: ashlarPbr?.roughnessMap || null,
      roughness: 0.86,
      metalness: 0.06,
    })),
    stonePaleMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x798c9f,
      map: stoneWallPaleTex || null,
      normalMap: ashlarPbr?.normalMap || null,
      bumpMap: ashlarPbr?.bumpMap || null,
      bumpScale: 0.026,
      roughnessMap: ashlarPbr?.roughnessMap || null,
      roughness: 0.78,
      metalness: 0.05,
    })),
    stoneMossMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3f5e58,
      map: stoneWallDarkTex || null,
      normalMap: cobblePbr?.normalMap || ashlarPbr?.normalMap || null,
      bumpMap: cobblePbr?.bumpMap || null,
      bumpScale: 0.035,
      roughnessMap: ashlarPbr?.roughnessMap || null,
      roughness: 0.88,
      metalness: 0.04,
    })),
    mossMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x285648,
      bumpMap: cobblePbr?.bumpMap || null,
      bumpScale: 0.036,
      roughness: 0.94,
      metalness: 0.02,
    })),
    snowMossMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x628c88,
      bumpMap: cobblePbr?.bumpMap || null,
      bumpScale: 0.028,
      roughness: 0.82,
      metalness: 0.03,
    })),
    vineMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2a5649,
      emissive: 0x103c37,
      emissiveIntensity: 0.18,
      bumpMap: walnutPbr?.bumpMap || null,
      bumpScale: 0.024,
      roughness: 0.85,
      metalness: 0.02,
    })),
    fungiMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x99f6e4,
      emissive: 0x0d9488,
      emissiveIntensity: 0.85,
      roughness: 0.35,
      side: THREE.DoubleSide,
    })),
  };

  // ==========================================================================
  // Pass 1 · 精制（Architecture, Sculpted Terrain, River & Spatial Composition）
  // ==========================================================================

  // 1.1 雕刻覆霜苔藓松针林地（宽 86 深 52，绝不露底，x = 2.2 平滑下凹形成溪谷河床）
  const floorTex = createForestFloorTextures(THREE, tracker);
  const groundGeo = tracker.geo(new THREE.PlaneGeometry(86, 52, 72, 34));
  groundGeo.rotateX(-Math.PI * 0.5);
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const gx = gPos.getX(i);
    const gz = gPos.getZ(i);
    // 蜿蜒溪涧中线（随 z 微弯）
    const riverCx = 2.2 + Math.sin(gz * 0.13) * 0.65;
    const distRiver = Math.abs(gx - riverCx);
    let y = 0;
    if (distRiver < 4.5) {
      const t = Math.cos((distRiver / 4.5) * Math.PI * 0.5);
      y -= t * t * 0.74;
    }
    // 后方森林缓坡隆起与前方浅丘（保持可走带 z ∈ [-2.6, 3.0] 平坦）
    if (gz < -4.2) {
      const backH = Math.min(1, (-gz - 4.2) / 20);
      y += backH * backH * 2.6 + Math.sin(gx * 0.22 + gz * 0.18) * 0.28 * backH;
    } else if (gz > 4.2) {
      y += Math.min(0.6, (gz - 4.2) * 0.08) + Math.sin(gx * 0.35) * 0.1;
    }
    gPos.setY(i, y);
  }
  groundGeo.computeVertexNormals();
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: floorTex.map,
    roughnessMap: floorTex.roughnessMap,
    roughness: 0.88,
    metalness: 0.06,
  }));
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(0, 0, -6);
  ground.receiveShadow = true;
  root.add(ground);

  // 覆霜林道踩踏泥径带（清晰引导行走动线，左右自然衔接传送门）
  const trailMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4856,
    roughness: 0.82,
    transparent: true,
    opacity: 0.72,
  }));
  const trailLeft = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(21.5, 3.6)), trailMat);
  trailLeft.rotation.x = -Math.PI * 0.5;
  trailLeft.position.set(-11.2, 0.02, 0.15);
  trailLeft.receiveShadow = true;
  const trailRight = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(18.5, 3.4)), trailMat);
  trailRight.rotation.x = -Math.PI * 0.5;
  trailRight.position.set(14.5, 0.02, 0.3);
  trailRight.receiveShadow = true;
  root.add(trailLeft, trailRight);

  // 1.2 幽蓝冰冽溪涧与古根木拱桥
  const water = H.createWaterPlane(tracker, {
    width: 9.5,
    depth: 24,
    deepColor: 0x091e3a,
    shallowColor: 0x164e63,
    moonPath: true,
  });
  water.mesh.position.set(2.2, -0.22, -3.5);
  root.add(water.mesh);

  const bridge = H.createArchedBridge(tracker, {
    length: 7.4,
    width: 3.1,
    archHeight: 0.85,
    style: 'timber',
  });
  bridge.position.set(2.2, -0.14, 0.15);
  root.add(bridge);

  // 桥旁盘曲古树根拱架（曲线渐变树皮 PBR + 垂挂曲线微霜苔藤）
  [-1.65, 1.65].forEach((sideZ, sIdx) => {
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.8, -0.2, sideZ),
      new THREE.Vector3(-0.3, 2.35, sideZ * 1.04),
      new THREE.Vector3(2.2, 3.15, sideZ * 0.96),
      new THREE.Vector3(4.7, 2.25, sideZ * 1.04),
      new THREE.Vector3(6.1, -0.2, sideZ),
    ]);
    const archRoot = new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, archCurve, {
        tubularSegs: 28,
        radialSegs: 8,
        radiusFn: (t) => 0.24 - Math.sin(t * Math.PI) * 0.09,
        fluteAmp: 0.10,
        fluteFreq: 5,
        uvRepeatU: 1.8,
        uvRepeatV: 5.0,
      }),
      pbr.barkMat
    );
    archRoot.castShadow = true;
    root.add(archRoot);

    // 垂挂柔和曲线苔藤
    for (let v = 0; v < 5; v++) {
      const vt = 0.2 + v * 0.15;
      const vp = archCurve.getPoint(vt);
      const vLen = 0.58 + (v % 3) * 0.28;
      const swayX = ((v + sIdx) % 2 === 0 ? 1 : -1) * 0.09;
      const vCurve = new THREE.CatmullRomCurve3([
        vp.clone(),
        new THREE.Vector3(vp.x + swayX, vp.y - vLen * 0.5, vp.z + 0.04),
        new THREE.Vector3(vp.x - swayX * 0.6, vp.y - vLen, vp.z - 0.03),
      ]);
      const vine = new THREE.Mesh(
        createTaperedTubeGeo(THREE, tracker, vCurve, { tubularSegs: 8, radialSegs: 5, rStart: 0.028, rEnd: 0.01 }),
        pbr.vineMat
      );
      root.add(vine);
    }
  });

  // 1.3 远景雕刻雪岭山脉与柔美羽叶针叶林海天际线（彻底告别圆锥山与圆锥树！）
  const ridgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.04,
  }));
  const ridgeSpecs = [
    { z: -31.8, width: 112, depth: 15, maxHeight: 7.4, seed: 3, snowLine: 0.62, baseHex: 0x0e1c2e, midHex: 0x182e47, snowHex: 0x89aecf },
    { z: -36.5, width: 122, depth: 18, maxHeight: 9.8, seed: 11, snowLine: 0.52, baseHex: 0x0d182b, midHex: 0x162944, snowHex: 0xa4c6e3 },
  ];
  ridgeSpecs.forEach((rs) => {
    const rMesh = new THREE.Mesh(createAlpineRidgeGeo(THREE, tracker, rs), ridgeMat);
    rMesh.position.set(0, -0.2, rs.z);
    root.add(rMesh);
  });

  // 远景 36 棵 InstancedMesh 羽叶松林剪影带（交叉植物羽卡，零圆锥！）
  const silPineTex = worldTex?.foliageCluster?.('snowPine') || null;
  const silPineGeo = createCrossedBotanicalCardGeo(THREE, tracker, 4.8, 9.8);
  const silPineMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: silPineTex,
    color: 0x142b38,
    transparent: true,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.95,
  }));
  const silPines = new THREE.InstancedMesh(silPineGeo, silPineMat, 36);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 36; i++) {
    const sx = -46 + i * 2.55 + (rng() - 0.5) * 1.4;
    const openGap = sx > 15.5 && sx < 26.5 ? 0.52 : 1.0;
    const sc = (0.78 + rng() * 0.65) * openGap;
    dummy.position.set(sx, 0.0, -19.5 - rng() * 9.5);
    dummy.rotation.set(0, rng() * Math.PI, 0);
    dummy.scale.set(sc * 0.96, sc, sc * 0.96);
    dummy.updateMatrix();
    silPines.setMatrixAt(i, dummy.matrix);
  }
  silPines.instanceMatrix.needsUpdate = true;
  root.add(silPines);

  // 1.4 参天覆雪雪松密林（保留 22 棵已全局升维的 H.createStylizedTree + 4 棵高精盘根古树）
  const swayTrees = [];
  const pineSpecs = [
    // 左翼与左后深林
    [-25.5, -6.5, 1.38], [-22.8, -11.5, 1.48], [-19.8, -6.8, 1.18], [-16.6, -12.8, 1.52],
    [-14.2, -5.8, 1.12], [-11.8, -10.5, 1.36], [-9.2, -13.6, 1.46], [-5.2, -11.2, 1.34],
    [-3.1, -6.4, 1.06], [0.4, -12.6, 1.44], [5.8, -11.8, 1.38], [8.8, -7.2, 1.24],
    [11.6, -12.4, 1.42], [13.8, -6.6, 1.16], [15.4, -10.2, 1.1],
    // 右侧秘境林隙两翼门廊树（x: 16..22 中间留白！）
    [16.2, -4.4, 1.02], [22.4, -5.2, 1.14], [24.8, -10.4, 1.35],
    // 前后边翼压景树
    [-24.2, 3.6, 1.18], [-14.5, 5.4, 0.92], [10.4, 5.6, 0.88], [23.8, 4.2, 1.08],
  ];
  pineSpecs.forEach(([tx, tz, sc], idx) => {
    const t = H.createStylizedTree(tracker, { style: 'snowPine', scale: sc, seed: 31 + idx * 7 });
    t.group.position.set(tx, 0, tz);
    root.add(t.group);
    swayTrees.push(t);
  });

  // 4 棵巨型盘根苍老古树（曲线树皮 PBR 树干 + 羽状雪松叶冠）
  const ancientSpecs = [
    { x: -9.4, z: -4.8, scale: 1.05, yaw: 0.4, hasClawMarks: true, seed: 1 },  // 寒霜界碑旁爪痕古树
    { x: -2.4, z: -4.4, scale: 1.12, yaw: -0.35, hasClawMarks: false, seed: 2 }, // 溪桥西岸寒雾草护卫古树
    { x: 11.4, z: -4.5, scale: 0.96, yaw: 0.75, hasClawMarks: false, seed: 3 },  // 东林盘根古树
    { x: -16.8, z: -4.8, scale: 1.0, yaw: -0.5, hasClawMarks: false, seed: 4 },  // 西林古门柱树
  ];
  const ancientTrees = ancientSpecs.map((sp) => {
    const at = buildAncientRootTree(THREE, tracker, worldTex, pbr, sp);
    at.group.position.set(sp.x, 0, sp.z);
    at.group.rotation.y = sp.yaw;
    root.add(at.group);
    return at;
  });

  // 1.45 吉卜力幽深密林古石遗迹群（风化倒角哥特石拱残垣、破碎尖拱石券与缠绕藤蔓）
  const ruinPlacements = [
    // 西林深处哥特残垣古拱门（避让雪松树干，自然融入林隙）
    { x: -12.5, z: -7.6, rotY: 0.22, span: 3.2, leftHeight: 4.5, rightHeight: 3.8, brokenCrown: true, withSideWall: true, seed: 1 },
    // 东岸幽林半塌双柱哥特古拱门（正跨狼群足迹延伸轴线，极具叙事纵深）
    { x: 8.4, z: -5.2, rotY: -0.32, span: 3.4, leftHeight: 4.7, rightHeight: 4.1, brokenCrown: true, withSideWall: false, seed: 2 },
    // 右侧萤光秘境古石遗迹界拱（宽敞无阻挡，引导通往萤尾羊山丘）
    { x: 16.8, z: 0.35, rotY: Math.PI * 0.5, span: 4.6, leftHeight: 4.4, rightHeight: 4.2, brokenCrown: true, withSideWall: false, seed: 3 },
  ];
  ruinPlacements.forEach((rp) => {
    const ruin = buildGothicWoodlandRuins(THREE, tracker, H, pbr, rp);
    root.add(ruin.group);
    ruin.foliageClusters.forEach((fc) => foliageSwayers.push(fc));
  });

  // 1.5 核心地标①：寒霜爪痕界碑（x: -6.8, z: -4.2）升级为风化倒角哥特石雕界龛 + 发光猎人符文
  const steleGroup = new THREE.Group();
  steleGroup.position.set(-6.8, 0, -4.2);
  const steleTex = createBoundarySteleTextures(THREE, tracker);
  const darkStoneMat = pbr.stoneDarkMat;
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTex.map,
    emissiveMap: steleTex.emissiveMap,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.42,
    roughness: 0.78,
  }));
  const plinthA = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 2.65, 0.36, 1.55, 0.05), pbr.stoneDarkMat);
  plinthA.position.y = 0.18;
  plinthA.receiveShadow = true;
  const plinthB = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 2.15, 0.28, 1.22, 0.045), pbr.stoneMat);
  plinthB.position.y = 0.48;
  plinthB.receiveShadow = true;

  // 哥特尖拱风化倒角碑体（Shape + ExtrudeGeometry）
  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.84, 0);
  steleShape.lineTo(0.84, 0);
  steleShape.lineTo(0.84, 2.75);
  steleShape.quadraticCurveTo(0.82, 3.35, 0, 3.74);
  steleShape.quadraticCurveTo(-0.82, 3.35, -0.84, 2.75);
  steleShape.closePath();
  const steleBodyGeo = tracker.geo(new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.46,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 18,
  }));
  steleBodyGeo.translate(0, 0.62, -0.23);
  const steleBody = new THREE.Mesh(steleBodyGeo, pbr.stoneMat);
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;

  // 碑侧哥特附柱与覆苔冠顶线脚
  [-0.92, 0.92].forEach((cx) => {
    const cCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx, 0.62, 0.06),
      new THREE.Vector3(cx, 3.25, 0.06),
    ]);
    const col = new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, cCurve, { tubularSegs: 6, radialSegs: 8, rStart: 0.12, rEnd: 0.105 }),
      pbr.stonePaleMat
    );
    const fin = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.26, 0.28, 0.26, 0.04), pbr.stonePaleMat);
    fin.position.set(cx, 3.38, 0.06);
    steleGroup.add(col, fin);
  });

  // 碑顶雕花尖拱眉饰与三叶十字顶饰
  const finialStem = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.16, 0.56, 0.16, 0.025), pbr.stonePaleMat);
  finialStem.position.set(0, 4.54, 0);
  const finialCross = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.42, 0.14, 0.14, 0.02), pbr.stonePaleMat);
  finialCross.position.set(0, 4.64, 0);

  // 攀附界碑底座的曲线苔藤
  const steleVineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.24, 0.16, 0.52),
    new THREE.Vector3(-0.98, 0.92, 0.42),
    new THREE.Vector3(-0.92, 1.85, 0.24),
    new THREE.Vector3(-0.76, 2.75, 0.28),
  ]);
  const steleVine = new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, steleVineCurve, { tubularSegs: 16, radialSegs: 6, rStart: 0.042, rEnd: 0.014 }),
    pbr.vineMat
  );

  const steleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.52, 2.95)), steleFaceMat);
  steleFace.position.set(0, 2.15, 0.30);
  steleGroup.add(plinthA, plinthB, steleBody, steleFace, finialStem, finialCross, steleVine);

  // 可被交互拂去飘散的厚积雪盖层（光滑有机雪枕，彻底告别十二面体）
  const steleSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf4ff,
    roughness: 0.62,
    transparent: true,
    opacity: 0.96,
  }));
  const steleSnowChunks = [];
  const snowLayout = [
    [0, 4.22, 0.04, 1.35, 0.36, 0.72],
    [-0.36, 3.45, 0.32, 0.72, 0.48, 0.18],
    [0.34, 2.85, 0.33, 0.78, 0.55, 0.16],
    [-0.12, 1.65, 0.32, 1.15, 0.52, 0.18],
    [0.05, 0.74, 0.54, 1.65, 0.32, 0.46],
  ];
  snowLayout.forEach(([sx, sy, sz, w, h, d], idx) => {
    const chunk = new THREE.Mesh(
      createOrganicBoulderGeo(THREE, tracker, { radius: 0.48, segW: 14, segH: 10, seed: 201 + idx * 7, flattenBottom: 0.42, roughAmp: 0.14 }),
      steleSnowMat
    );
    chunk.position.set(sx, sy, sz);
    chunk.scale.set(w, h, d);
    steleGroup.add(chunk);
    steleSnowChunks.push({ mesh: chunk, basePos: new THREE.Vector3(sx, sy, sz), baseScale: new THREE.Vector3(w, h, d) });
  });

  // 界碑净雪后绽放的苍金符文光柱环
  const steleAuraMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x6ee7b7,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const steleAuraRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(1.15, 1.75, 32)), steleAuraMat);
  steleAuraRing.rotation.x = -Math.PI * 0.5;
  steleAuraRing.position.y = 0.08;
  steleGroup.add(steleAuraRing);

  const steleLight = new THREE.PointLight(0x7dd3fc, 1.35, 12, 1.7);
  steleLight.position.set(0, 2.4, 1.0);
  steleGroup.add(steleLight);
  root.add(steleGroup);

  // 1.6 核心地标②：沿途 5 座古旧苔藓石灯笼（圆润有机雪帽 LatheGeometry）
  const stoneLanterns = [];
  const lanternSpecs = [
    { x: -14.8, z: -2.6, color: 0xf59e0b, height: 1.75, withLight: true }, // 暖琥珀指归澄岚
    { x: -8.9, z: -2.8, color: 0x5eead4, height: 1.62, withLight: false }, // 界碑西侧幽青灯
    { x: -3.2, z: -2.3, color: 0x6ee7b7, height: 1.68, withLight: true },  // 溪桥西头幽绿灯
    { x: 7.4, z: -2.6, color: 0x7dd3fc, height: 1.72, withLight: true },   // 溪桥东侧冰青灯
    { x: 15.6, z: -2.5, color: 0x34d399, height: 1.78, withLight: true },  // 右侧秘境萤光灯
  ];
  const snowHatMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xeaf4ff, roughness: 0.66 }));
  const snowHatGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.16),
    new THREE.Vector2(0.14, 0.14),
    new THREE.Vector2(0.28, 0.08),
    new THREE.Vector2(0.36, 0.02),
    new THREE.Vector2(0.34, 0.0),
  ], 12));
  lanternSpecs.forEach((ls) => {
    const sl = H.createStoneLantern(tracker, ls);
    sl.group.position.set(ls.x, 0, ls.z);
    const hat = new THREE.Mesh(snowHatGeo, snowHatMat);
    hat.position.y = ls.height * 1.09;
    sl.group.add(hat);
    root.add(sl.group);
    stoneLanterns.push(sl);
  });

  // 1.7 核心地标③：深林暗影 4 处潜伏魔兽狼眸 + 3D 暖红/琥珀热源剪影
  const lurkingBeasts = [
    buildLurkingBeastThermal(THREE, tracker, { x: -13.6, z: -8.6, yaw: -1.15, eyeColor: 0x38bdf8, scale: 1.08, phase: 0.4 }),
    buildLurkingBeastThermal(THREE, tracker, { x: -4.2, z: -10.8, yaw: -1.65, eyeColor: 0xfbbf24, scale: 1.16, phase: 2.1 }),
    buildLurkingBeastThermal(THREE, tracker, { x: 4.8, z: -9.4, yaw: -1.85, eyeColor: 0x38bdf8, scale: 1.02, phase: 3.7 }),
    buildLurkingBeastThermal(THREE, tracker, { x: 11.4, z: -8.2, yaw: -2.15, eyeColor: 0xf59e0b, scale: 1.12, phase: 5.0 }),
  ];
  lurkingBeasts.forEach((b) => root.add(b.group));

  // 1.8 核心地标④：溪桥西岸松树巨根旁的「发光寒雾草」与微型霜晶簇（弯曲花茎 + 车削风铃花冠）
  const herbGroup = new THREE.Group();
  herbGroup.position.set(-1.6, 0, -2.9);
  const herbCrystal = H.createCrystalCluster(tracker, { scale: 0.56, color: 0xa5f3fc, emissive: 0x0284c7 });
  herbCrystal.group.position.set(-0.42, 0, -0.25);
  herbGroup.add(herbCrystal.group);

  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  }));
  const bloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 1.75,
    roughness: 0.15,
    side: THREE.DoubleSide,
  }));
  const bellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.24),
    new THREE.Vector2(0.036, 0.21),
    new THREE.Vector2(0.072, 0.14),
    new THREE.Vector2(0.098, 0.05),
    new THREE.Vector2(0.122, 0.0),
  ], 10));
  const herbStalks = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const r = 0.22 + (i % 2) * 0.26;
    const stalk = new THREE.Group();
    stalk.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
    const h = 0.64 + (i % 3) * 0.18;
    const archOut = 0.24 + (i % 2) * 0.10;
    const sCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(ang) * archOut * 0.45, h * 0.68, Math.sin(ang) * archOut * 0.45),
      new THREE.Vector3(Math.cos(ang) * archOut, h, Math.sin(ang) * archOut),
      new THREE.Vector3(Math.cos(ang) * (archOut + 0.12), h - 0.10, Math.sin(ang) * (archOut + 0.12)),
    ]);
    const stem = new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, sCurve, { tubularSegs: 10, radialSegs: 5, rStart: 0.026, rEnd: 0.011 }),
      stemMat
    );
    const tipPt = sCurve.getPointAt(1);
    const bell = new THREE.Mesh(bellGeo, bloomMat);
    bell.position.set(tipPt.x, tipPt.y - 0.18, tipPt.z);
    stalk.add(stem, bell);
    herbGroup.add(stalk);
    herbStalks.push({ group: stalk, baseRotX: 0, phase: i * 1.05 });
  }
  const herbLight = new THREE.PointLight(0x7dd3fc, 1.3, 6.5, 1.8);
  herbLight.position.set(0, 0.85, 0.15);
  herbGroup.add(herbLight);
  root.add(herbGroup);

  // 1.9 核心地标⑤：溪桥东侧泥雪地面发光狼群足迹 + 追踪虚线光弧
  const trackTex = createWolfTrackTexture(THREE, tracker);
  const wolfTrackMats = [];
  const trackPoints = [
    [5.6, -1.25, -0.3], [6.25, -1.65, -0.45], [6.8, -2.2, -0.38], [7.45, -2.75, -0.52],
    [8.0, -3.45, -0.42], [8.65, -4.1, -0.55], [9.15, -4.85, -0.48], [9.75, -5.6, -0.6],
    [10.2, -6.35, -0.52], [10.65, -7.1, -0.62], [11.05, -7.75, -0.55], [11.35, -8.35, -0.6],
  ];
  const trackCurvePts = [];
  trackPoints.forEach(([tx, tz, rot], idx) => {
    const tMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: trackTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: idx < 4 ? 0.52 : 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const decal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.58, 0.58)), tMat);
    decal.rotation.x = -Math.PI * 0.5;
    decal.rotation.z = rot;
    decal.position.set(tx, 0.045, tz);
    root.add(decal);
    wolfTrackMats.push(tMat);
    trackCurvePts.push(new THREE.Vector3(tx, 0.28 + Math.sin(idx * 0.6) * 0.08, tz));
  });
  // 交互后显现的追踪冰蓝光弧
  const trailArcMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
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
        if (uIntensity <= 0.01) discard;
        float dash = smoothstep(0.15, 0.65, sin(vUv.x * 46.0 - uTime * 9.0));
        float endFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
        vec3 col = mix(vec3(0.22, 0.74, 0.97), vec3(0.88, 0.96, 1.0), dash);
        gl_FragColor = vec4(col, dash * endFade * uIntensity * 0.9);
      }
    `,
  }));
  const trailArcGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trackCurvePts), 48, 0.045, 6, false));
  root.add(new THREE.Mesh(trailArcGeo, trailArcMat));

  // 1.10 4 个出口传送门 + 真实 3D 幽林道口/秘境门廊呼应
  const portalOverrides = {
    chenglan_town: { x: -18.8, z: 1.5, spawnX: -16.5, spawnZ: 1.3, color: 0xf59e0b, radius: 1.75 },
    jikan: { x: -18.6, z: -0.3, spawnX: -16.4, spawnZ: -0.2, color: 0x7dd3fc, radius: 1.75 },
    chenglan_guild: { x: -17.4, z: -2.0, spawnX: -15.6, spawnZ: -1.0, color: 0xfbbf24, radius: 1.75 },
    glow_sheep_hill: { x: 18.8, z: 0.4, spawnX: 16.5, spawnZ: 0.4, color: 0x6ee7b7, radius: 2.2 },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [-12.6, 0.85];

  // 为 3 个左侧撤出林道口制作木桩门柱、灯笼与题字牌（挂载树皮 PBR 与倒角石础）
  const postMat = pbr.barkMat;
  const signBaseGeo = createChamferedBlockGeo(THREE, tracker, 0.42, 0.22, 0.42, 0.035);
  const buildSignPost = (x, z, rotY, title, sub, accentHex, lampColor) => {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;
    const stoneFoot = new THREE.Mesh(signBaseGeo, pbr.stoneDarkMat);
    stoneFoot.position.y = 0.11;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.125, 2.65, 8)), postMat);
    pole.position.y = 1.32;
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.1, 0.1)), postMat);
    arm.position.set(0.36, 2.38, 0);
    const boardMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: createSignpostTexture(THREE, tracker, title, sub, accentHex),
      roughness: 0.72,
    }));
    const board = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.48, 0.56, 0.08)), boardMat);
    board.position.set(0.12, 1.86, 0.12);
    const lMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: new THREE.Color(lampColor),
      emissiveIntensity: 1.85,
      roughness: 0.2,
    }));
    const lantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 6)), lMat);
    lantern.position.set(0.74, 2.12, 0);
    sg.add(stoneFoot, pole, arm, board, lantern);
    root.add(sg);
    return lMat;
  };
  const exitLampMats = [
    buildSignPost(-20.0, 2.1, 0.35, '← 澄岚水街', '南归林道', '#f59e0b', 0xf59e0b),
    buildSignPost(-20.0, -0.45, 0.15, '← 霁馆后院', '雪梅小径', '#7dd3fc', 0x7dd3fc),
    buildSignPost(-18.6, -2.95, -0.22, '← 冒险者公会', '悬赏归途', '#fbbf24', 0xfbbf24),
  ];

  // 公会猎人林道口额外配一盏暖黄铸铁挂灯
  const guildLamp = H.createWroughtIronLamp(tracker, { height: 3.6, doubleHead: false, color: 0xfbbf24, withLight: true });
  guildLamp.group.position.set(-16.6, -0.02, -3.1);
  root.add(guildLamp.group);

  // 霁馆雪梅小径点缀一株虬曲红梅树枝（曲线渐变枝干 + 手绘花簇，彻底告别二十面体球）
  const plumGroup = new THREE.Group();
  plumGroup.position.set(-19.5, 0, -1.35);
  const plumTrunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.24, 1.05, 0.08),
    new THREE.Vector3(0.52, 2.15, -0.05),
    new THREE.Vector3(0.95, 2.55, 0.12),
  ]);
  plumGroup.add(new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, plumTrunkCurve, { tubularSegs: 14, radialSegs: 7, rStart: 0.16, rEnd: 0.045, capEnd: true }),
    pbr.barkMat
  ));
  const plumSubCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 1.45, 0.04),
    new THREE.Vector3(-0.22, 2.05, 0.22),
    new THREE.Vector3(-0.62, 2.38, 0.10),
  ]);
  plumGroup.add(new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, plumSubCurve, { tubularSegs: 10, radialSegs: 6, rStart: 0.085, rEnd: 0.028, capEnd: true }),
    pbr.barkMat
  ));
  if (H && typeof H.createLayeredFoliageCluster === 'function') {
    const plumCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'cherry',
      width: 2.35,
      height: 1.55,
      depth: 1.75,
      layers: 7,
      color: 0xfda4af,
      swayAmp: 0.045,
      seed: 317,
      withShadow: false,
    });
    plumCanopy.position.set(0.32, 2.32, 0.08);
    plumGroup.add(plumCanopy);
    foliageSwayers.push(plumCanopy);
  }
  root.add(plumGroup);

  // 右侧秘境林隙门廊（通往萤尾羊山丘：青绿星辉雾幕 + 天然松枝拱门 + 界石）
  const gladeGlowMat = tracker.mat(new THREE.ShaderMaterial({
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
        vec2 p = vUv - vec2(0.5, 0.45);
        float radial = exp(-dot(p * vec2(1.45, 1.1), p * vec2(1.45, 1.1)) * 4.2);
        float ribbon = 0.72 + 0.28 * sin(vUv.y * 12.0 - uTime * 1.6 + sin(vUv.x * 8.0));
        vec3 col = mix(vec3(0.16, 0.84, 0.62), vec3(0.75, 0.98, 0.9), radial);
        gl_FragColor = vec4(col, radial * ribbon * 0.42 * uIntensity);
      }
    `,
  }));
  const gladeVeil = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(8.5, 8.2)), gladeGlowMat);
  gladeVeil.position.set(20.6, 3.6, -1.4);
  gladeVeil.rotation.y = -0.38;
  root.add(gladeVeil);

  buildSignPost(17.9, -2.55, -0.32, '萤尾羊山丘 →', '翠绿萤光林隙', '#6ee7b7', 0x6ee7b7);

  // ==========================================================================
  // Pass 2 · 再精细化（Artisan Props, Instanced Flora & Storytelling Micro-Details）
  // ==========================================================================

  // 2.1 高密度 InstancedMesh 林地植物与地表细节（270+ 实例，零圆锥、零硬棱多面体）
  // (a) 100 丛优美弧垂覆霜冻蕨（多羽叶弯曲合批几何）
  const fernGeo = createArchedFernClusterGeo(THREE, tracker);
  const fernMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const fernInst = new THREE.InstancedMesh(fernGeo, fernMat, 100);
  const colTmp = new THREE.Color();
  const fernPalette = [0x4c8774, 0x5c9b88, 0x3b7268, 0x76a8b2, 0x639c82];
  let placed = 0;
  for (let i = 0; i < 240 && placed < 100; i++) {
    const fx = -23 + rng() * 46;
    const fz = -12 + rng() * 17.5;
    if (Math.abs(fz - 0.15) < 2.25 && fx > -19 && fx < 19) continue; // 留出主路
    if (Math.abs(fx - 2.2) < 3.4) continue; // 避开河心
    const sc = 0.72 + rng() * 1.05;
    dummy.position.set(fx, 0, fz);
    dummy.rotation.set((rng() - 0.5) * 0.18, rng() * Math.PI * 2, (rng() - 0.5) * 0.18);
    dummy.scale.set(sc * 1.15, sc * 0.95, sc * 1.15);
    dummy.updateMatrix();
    fernInst.setMatrixAt(placed, dummy.matrix);
    colTmp.setHex(fernPalette[Math.floor(rng() * fernPalette.length)]);
    fernInst.setColorAt(placed, colTmp);
    placed++;
  }
  fernInst.count = placed;
  fernInst.instanceMatrix.needsUpdate = true;
  if (fernInst.instanceColor) fernInst.instanceColor.needsUpdate = true;
  root.add(fernInst);

  // (b) 72 朵发光荧光蓝伞菌（车削完整菌茎+伞盖）
  const shroomCapGeo = createMushroomGeo(THREE, tracker);
  const shroomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x0284c7,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  }));
  const shroomInst = new THREE.InstancedMesh(shroomCapGeo, shroomMat, 72);
  const shroomCenters = [
    [-9.2, -3.9], [-6.2, -3.5], [-2.0, -3.3], [-1.1, -3.6], [6.2, -2.9],
    [10.8, -3.8], [15.5, -3.2], [-15.2, -3.5], [0.1, 3.2], [4.6, 3.4],
  ];
  for (let i = 0; i < 72; i++) {
    const base = shroomCenters[i % shroomCenters.length];
    const ang = rng() * Math.PI * 2;
    const dist = 0.25 + rng() * 1.55;
    const sc = 0.55 + rng() * 0.95;
    dummy.position.set(base[0] + Math.cos(ang) * dist, 0.0, base[1] + Math.sin(ang) * dist);
    dummy.rotation.set((rng() - 0.5) * 0.22, rng() * Math.PI, (rng() - 0.5) * 0.22);
    dummy.scale.set(sc, sc * (0.85 + rng() * 0.55), sc);
    dummy.updateMatrix();
    shroomInst.setMatrixAt(i, dummy.matrix);
  }
  shroomInst.instanceMatrix.needsUpdate = true;
  root.add(shroomInst);

  // (c) 64 块光滑雕刻覆霜溪滩鹅卵石与林地风化青砾石（彻底告别尖锐十二面体，挂 PBR！）
  const rockGeo = createOrganicBoulderGeo(THREE, tracker, {
    radius: 0.44,
    segW: 16,
    segH: 12,
    seed: 77,
    flattenBottom: 0.36,
    roughAmp: 0.16,
  });
  const rockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    normalMap: cobblePbr?.normalMap || ashlarPbr?.normalMap || null,
    bumpMap: cobblePbr?.bumpMap || null,
    bumpScale: 0.028,
    roughnessMap: cobblePbr?.roughnessMap || ashlarPbr?.roughnessMap || null,
    roughness: 0.86,
    metalness: 0.05,
  }));
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, 64);
  for (let i = 0; i < 64; i++) {
    const alongBank = i < 34;
    const rx = alongBank
      ? (i % 2 === 0 ? -1.4 : 5.7) + (rng() - 0.5) * 1.6
      : -21 + rng() * 42;
    const rz = alongBank
      ? -13 + rng() * 19
      : (rng() > 0.5 ? -3.4 - rng() * 7.5 : 3.2 + rng() * 3.5);
    const sx = 0.55 + rng() * 1.45;
    const sy = 0.35 + rng() * 0.72;
    const sz = 0.55 + rng() * 1.3;
    dummy.position.set(rx, sy * 0.22 - (alongBank ? 0.12 : 0), rz);
    dummy.rotation.set(rng() * 0.35, rng() * Math.PI * 2, rng() * 0.35);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
    colTmp.setHex(rng() > 0.38 ? 0x5c6d7e : 0x8da9bf);
    rockInst.setColorAt(i, colTmp);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  root.add(rockInst);

  // (d) 42 截根裙外扩的风化木桩（LatheGeometry + 树皮 PBR）
  const stumpGeo = createFlutedStumpGeo(THREE, tracker);
  const stumpInst = new THREE.InstancedMesh(stumpGeo, pbr.barkMat, 42);
  let sPlaced = 0;
  for (let i = 0; i < 90 && sPlaced < 42; i++) {
    const sx = -22 + rng() * 44;
    const sz = rng() > 0.35 ? -3.4 - rng() * 9.5 : 3.4 + rng() * 2.8;
    if (Math.abs(sx - 2.2) < 4.0) continue;
    dummy.position.set(sx, 0, sz);
    dummy.rotation.set((rng() - 0.5) * 0.14, rng() * Math.PI * 2, (rng() - 0.5) * 0.14);
    const sc = 0.6 + rng() * 1.05;
    dummy.scale.set(sc, sc * (0.7 + rng() * 0.75), sc);
    dummy.updateMatrix();
    stumpInst.setMatrixAt(sPlaced, dummy.matrix);
    sPlaced++;
  }
  stumpInst.count = sPlaced;
  stumpInst.instanceMatrix.needsUpdate = true;
  root.add(stumpInst);

  // 2.2 溪岸倒伏长苔古树干（曲线渐变主干 + 树皮 PBR + 裸露树根 + 苔藓垫 + 荧光木耳）
  const fallenTrunkA = buildMossyFallenTrunk(THREE, tracker, H, pbr, {
    x: -0.6,
    z: -6.2,
    rotY: 0.42,
    length: 5.5,
    baseRadius: 0.56,
    seed: 1,
  });
  fallenTrunkA.group.position.y = -0.18;
  root.add(fallenTrunkA.group);
  if (fallenTrunkA.foliage) foliageSwayers.push(fallenTrunkA.foliage);

  const fallenTrunkB = buildMossyFallenTrunk(THREE, tracker, H, pbr, {
    x: 6.4,
    z: -7.6,
    rotY: -0.62,
    length: 4.3,
    baseRadius: 0.44,
    seed: 2,
  });
  root.add(fallenTrunkB.group);
  if (fallenTrunkB.foliage) foliageSwayers.push(fallenTrunkB.foliage);

  // 2.3 侦察石墩（寒息感知地标：x = -10.8, z = -2.35，倒角砌石符文祭墩 + 曲枝红标杆）
  const scoutCairn = new THREE.Group();
  scoutCairn.position.set(-10.8, 0, -2.35);
  const cairnPlinth = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.56, 0.24, 1.56, 0.045), pbr.stoneDarkMat);
  cairnPlinth.position.y = 0.12;
  const cairnBase = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.76, 0.22),
      new THREE.Vector2(0.68, 0.42),
      new THREE.Vector2(0.58, 0.68),
      new THREE.Vector2(0.66, 0.78),
      new THREE.Vector2(0.62, 0.84),
      new THREE.Vector2(0.01, 0.84),
    ], 8)),
    pbr.stoneMat
  );
  cairnBase.rotation.y = Math.PI / 8;
  cairnBase.castShadow = true;
  const runeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const cairnCompass = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.32, 0.54, 16)), runeRingMat);
  cairnCompass.rotation.x = -Math.PI * 0.5;
  cairnCompass.position.y = 0.855;
  // 斜插猎人红布条枯枝标杆
  const scoutPoleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.58, 0.0, -0.2),
    new THREE.Vector3(-0.52, 1.15, -0.18),
    new THREE.Vector3(-0.38, 2.25, -0.22),
  ]);
  const scoutPole = new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, scoutPoleCurve, { tubularSegs: 10, radialSegs: 6, rStart: 0.048, rEnd: 0.026, capEnd: true }),
    pbr.barkMat
  );
  const clothMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.78, side: THREE.DoubleSide }));
  const scoutCloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.62, 0.24)), clothMat);
  scoutCloth.position.set(-0.24, 1.98, -0.2);
  scoutCairn.add(cairnPlinth, cairnBase, cairnCompass, scoutPole, scoutCloth);
  root.add(scoutCairn);

  // 2.4 右侧萤光林隙微光风铃草草甸（衔接 glow_sheep_hill）
  const gladeMeadow = H.createWildflowerMeadow(tracker, {
    minX: 13.5,
    maxX: 24.5,
    minZ: -6.5,
    maxZ: 4.2,
    count: 340,
    grassColor: 0x225a4c,
    flowerColors: [0x6ee7b7, 0xa7f3d0, 0x93c5fd, 0xfef08a],
    excludePath: (x, z) => Math.abs(z - 0.35) < 1.65 && x < 19.5,
  });
  root.add(gladeMeadow.group);

  // 2.5 前景遮挡羽状寒松灌丛（彻底告别十二面体黑球块）
  [-17.2, 15.8].forEach((px, idx) => {
    const fgBush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'snowPine',
      width: 2.85,
      height: 1.48,
      depth: 1.95,
      layers: 8,
      color: 0x9fc2d0,
      swayAmp: 0.038,
      seed: 401 + idx * 29,
      withShadow: false,
    });
    fgBush.position.set(px, 0.0, 6.4 + idx * 0.3);
    root.add(fgBush);
    foliageSwayers.push(fgBush);
  });

  // ==========================================================================
  // Pass 3 · 高质量化（Cinema Lighting, Volumetric Shaders & Live Atmosphere）
  // ==========================================================================

  // 3.1 四道斜射林隙的清冷月光体积柱
  const moonShaftSpecs = [
    { x: -11.4, y: 6.4, z: -2.2, topR: 0.85, botR: 3.1, height: 15.5, rx: 0.24, rz: -0.22, col: 0xbae6fd },
    { x: -6.2, y: 6.8, z: -4.2, topR: 0.9, botR: 3.4, height: 16.0, rx: 0.2, rz: -0.18, col: 0xa5f3fc },
    { x: 2.6, y: 6.6, z: -2.5, topR: 1.0, botR: 3.6, height: 15.8, rx: 0.22, rz: -0.16, col: 0xdbeafe },
    { x: 18.4, y: 6.5, z: -1.8, topR: 1.15, botR: 3.9, height: 16.2, rx: 0.18, rz: -0.14, col: 0x6ee7b7 },
  ];
  const moonShafts = moonShaftSpecs.map((ms) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: ms.topR,
      botR: ms.botR,
      height: ms.height,
      color: ms.col,
      opacity: 0.22,
    });
    sh.mesh.position.set(ms.x, ms.y, ms.z);
    sh.mesh.rotation.set(ms.rx, 0, ms.rz);
    root.add(sh.mesh);
    return { handle: sh, spec: ms };
  });

  // 3.2 自定义 GLSL 林底幽蓝流雾层（支持界碑净雪驱雾实时退散！）
  const groundFogMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFogLevel: { value: 0.85 },
      uColor: { value: new THREE.Color(0x527aa6) },
      uClearCenter: { value: new THREE.Vector2(-6.8, -4.2) },
      uClearRadius: { value: 0.0 },
      uClearStrength: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFogLevel;
      uniform vec3 uColor;
      uniform vec2 uClearCenter;
      uniform float uClearRadius;
      uniform float uClearStrength;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        float w1 = sin(vWorldPos.x * 0.28 + uTime * 0.42 + sin(vWorldPos.z * 0.35));
        float w2 = cos(vWorldPos.x * 0.16 - uTime * 0.26 + vWorldPos.z * 0.24);
        float wisp = smoothstep(-0.35, 0.85, w1 * 0.55 + w2 * 0.45);
        float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x)
                   * smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
        float distClear = length(vWorldPos.xz - uClearCenter);
        float clearMask = 1.0 - (1.0 - smoothstep(uClearRadius * 0.45, max(0.2, uClearRadius), distClear)) * uClearStrength;
        float alpha = wisp * edge * (0.14 + uFogLevel * 0.26) * clearMask;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  }));
  const fogPlaneGeo = tracker.geo(new THREE.PlaneGeometry(66, 26));
  fogPlaneGeo.rotateX(-Math.PI * 0.5);
  [0.42, 1.05].forEach((fy, idx) => {
    const fMesh = new THREE.Mesh(fogPlaneGeo, groundFogMat);
    fMesh.position.set(0, fy, -4.5 + idx * 1.4);
    root.add(fMesh);
  });

  // 3.3 场景层次点光源：右侧萤光林隙青绿光 + 溪面月影冷光 + 左侧暖灯补光
  const gladeLight = new THREE.PointLight(0x34d399, 2.8, 18, 1.5);
  gladeLight.position.set(19.2, 3.2, -0.6);
  const creekLight = new THREE.PointLight(0x60a5fa, 1.9, 14, 1.6);
  creekLight.position.set(2.2, 2.6, -1.2);
  const exitWarmLight = new THREE.PointLight(0xf59e0b, 1.8, 13, 1.6);
  exitWarmLight.position.set(-18.2, 2.6, 0.8);
  root.add(gladeLight, creekLight, exitWarmLight);

  // 3.4 满林 56 只自主飞舞萤火虫（界碑净雪唤醒时会加速聚拢绕碑盘旋升腾！）
  const fireflyCount = 56;
  const ffGeo = tracker.geo(new THREE.SphereGeometry(0.062, 6, 6));
  const ffMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbef264,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const fireflyInst = new THREE.InstancedMesh(ffGeo, ffMat, fireflyCount);
  const fireflyData = [];
  for (let i = 0; i < fireflyCount; i++) {
    // 偏向右侧秘境林隙与中景溪畔分布
    const biasedRight = i >= 34;
    fireflyData.push({
      bx: biasedRight ? 12.5 + rng() * 11.0 : -17.5 + rng() * 32.0,
      by: 0.65 + rng() * 3.6,
      bz: -9.0 + rng() * 12.0,
      phase: rng() * Math.PI * 2,
      speed: 0.65 + rng() * 0.9,
      orbitAngle: (i / fireflyCount) * Math.PI * 2,
      orbitRad: 1.3 + (i % 7) * 0.42,
      orbitH: 0.6 + (i % 9) * 0.48,
    });
  }
  root.add(fireflyInst);

  // ==========================================================================
  // Pass 4 · 创意化（4 个深度 [E] 微交互 + 2 项招牌 3D 动态视觉演出亮点）
  // ==========================================================================

  // 4.1 【创意亮点① 3D 特效】寒息感知·冰蓝 3D 环形雷达脉冲（贴地扩散环 + 立体光幕波）
  const radarGroup = new THREE.Group();
  radarGroup.position.set(-10.8, 0.08, -1.2);
  radarGroup.visible = false;

  const radarRingMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uProgress: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float front = uProgress;
        float ringMain = smoothstep(0.08, 0.0, abs(r - front));
        float ringEcho = smoothstep(0.06, 0.0, abs(r - max(0.0, front - 0.14))) * 0.55;
        float grid = (0.5 + 0.5 * sin(atan(p.y, p.x) * 24.0 + uTime * 3.0)) * smoothstep(front, front - 0.25, r) * step(r, front);
        float fade = (1.0 - smoothstep(0.75, 1.0, uProgress)) * smoothstep(0.0, 0.06, r);
        vec3 col = mix(vec3(0.08, 0.68, 0.98), vec3(0.84, 0.97, 1.0), ringMain);
        float alpha = (ringMain * 0.95 + ringEcho + grid * 0.22) * fade;
        if (alpha <= 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const radarDisc = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 54)), radarRingMat);
  radarDisc.rotation.x = -Math.PI * 0.5;
  radarGroup.add(radarDisc);

  // 垂直寒息扫描光幕环
  const radarWallMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const radarWall = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1, 1, 2.2, 48, 1, true)), radarWallMat);
  radarWall.position.y = 1.1;
  radarGroup.add(radarWall);
  root.add(radarGroup);

  // 4.2 【创意亮点② 3D 粒子】界碑净雪飘散雪雾粒子（48 颗雪晶随风飞散）
  const snowBurstCount = 48;
  const snowBurstGeo = tracker.geo(new THREE.OctahedronGeometry(0.08, 0));
  const snowBurstMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowBurstInst = new THREE.InstancedMesh(snowBurstGeo, snowBurstMat, snowBurstCount);
  const snowBurstData = [];
  for (let i = 0; i < snowBurstCount; i++) {
    snowBurstData.push({
      ox: (rng() - 0.5) * 1.6,
      oy: 0.9 + rng() * 3.3,
      oz: (rng() - 0.5) * 0.7,
      vx: (rng() - 0.4) * 3.4,
      vy: 0.9 + rng() * 2.4,
      vz: 0.5 + rng() * 2.2,
      rot: rng() * Math.PI,
    });
  }
  snowBurstInst.position.set(-6.8, 0, -4.2);
  snowBurstInst.visible = false;
  root.add(snowBurstInst);

  // 4.3 采摘寒雾草冰蓝星粉粒子（32 颗上升孢子）
  const sporeCount = 32;
  const sporeGeo = tracker.geo(new THREE.SphereGeometry(0.045, 6, 6));
  const sporeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xa5f3fc,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sporeInst = new THREE.InstancedMesh(sporeGeo, sporeMat, sporeCount);
  const sporeData = [];
  for (let i = 0; i < sporeCount; i++) {
    sporeData.push({
      ang: rng() * Math.PI * 2,
      rad: 0.15 + rng() * 0.7,
      spd: 0.8 + rng() * 1.1,
      phase: rng() * Math.PI * 2,
    });
  }
  sporeInst.position.set(-1.6, 0.25, -2.9);
  sporeInst.visible = false;
  root.add(sporeInst);

  // 交互实时动态状态机
  const fxState = {
    radarActive: false,
    radarProgress: 0,
    radarOriginX: -10.8,
    radarOriginZ: -1.2,
    radarCount: 0,

    steleCleared: false,
    steleClearProgress: 0,
    snowBurstTimer: 0,
    fireflySwarmTimer: 0,

    trackRevealTimer: 0,
    herbHarvestTimer: 0,
    herbCount: 0,
  };

  // 为 4 个微交互安放地面微光指引标（均严格位于 walkBounds 可达范围内）
  const interMarkers = [
    { x: -10.8, z: -1.2, color: 0x38bdf8 },
    { x: -6.8, z: -1.6, color: 0x6ee7b7 },
    { x: 5.8, z: -1.2, color: 0x60a5fa },
    { x: -1.6, z: -1.4, color: 0x7dd3fc },
  ].map((m) => {
    const mk = H.createFloorMarker(tracker, { color: m.color, radius: 0.72, isPortal: false });
    mk.group.position.set(m.x, 0, m.z);
    root.add(mk.group);
    return mk;
  });

  // 4 个深度微交互定义
  const interactables = [
    {
      id: 'frost_sense_pulse',
      label: '展开寒息感知·热源侦测脉冲',
      prompt: '按 [E] 展开「寒息感知」侦测密林暗影魔兽',
      x: -10.8,
      z: -1.2,
      radius: 2.3,
      onInteract({ notify, playSfx, triggerAtmospherePulse, playerPos }) {
        fxState.radarActive = true;
        fxState.radarProgress = 0.001;
        fxState.radarOriginX = playerPos ? playerPos.x : -10.8;
        fxState.radarOriginZ = playerPos ? playerPos.z : -1.2;
        fxState.radarCount += 1;
        radarGroup.position.set(fxState.radarOriginX, 0.08, fxState.radarOriginZ);
        radarGroup.visible = true;

        playSfx('magic');
        triggerAtmospherePulse({
          color: 0x38bdf8,
          intensity: 6.4,
          x: fxState.radarOriginX,
          y: 3.0,
          z: fxState.radarOriginZ,
        });

        const lines = [
          '「寒息感知展开——左后雪松影下两头、溪谷北坡一头、东侧树丛还有一头……共四头寒霜魔狼，正借着雾气观察林道。」',
          '「冰蓝魔力波横扫林海，暗影里的四团琥珀热源无所遁形。只要不贸然踩入北坡领地，它们还不敢先动手。」',
        ];
        notify(lines[(fxState.radarCount - 1) % lines.length], 4600);
      },
    },
    {
      id: 'clear_claw_stele',
      label: '拂去寒霜界碑积雪',
      prompt: '按 [E] 拂去寒霜界碑积雪 · 唤醒猎人警戒符文',
      x: -6.8,
      z: -1.6,
      radius: 2.3,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        const firstClear = !fxState.steleCleared;
        fxState.steleCleared = true;
        fxState.snowBurstTimer = 2.4;
        fxState.fireflySwarmTimer = 8.0;
        snowBurstInst.visible = true;

        playSfx('chime');
        triggerAtmospherePulse({
          color: 0x6ee7b7,
          intensity: 6.2,
          x: -6.8,
          y: 3.4,
          z: -3.6,
        });

        if (firstClear) {
          notify('拂去厚重积雪的刹那，碑上三道巨爪痕寒气微敛，澄岚猎人警戒符文骤然绽放苍金光芒！低雾退散，满林萤火绕碑升腾。', 4800);
        } else {
          notify('轻触界碑再度共鸣警戒符文，苍金清辉荡开周遭浓雾，成群翠绿萤火循光盘旋起舞。', 4200);
        }
      },
    },
    {
      id: 'inspect_wolf_tracks',
      label: '检查溪桥狼群足迹',
      prompt: '按 [E] 检查溪涧木桥东侧的发光狼群足迹',
      x: 5.8,
      z: -1.2,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.trackRevealTimer = 7.5;
        water.triggerRipple(0.62, 0.56);
        playSfx('crystal');
        triggerAtmospherePulse({
          color: 0x60a5fa,
          intensity: 4.5,
          x: 5.8,
          y: 1.8,
          z: -1.2,
        });
        notify('「爪印边缘的冻雪尚未板结，最多不过半刻钟前经过……步距匀称、爪痕收拢，是领头雪狼带着族群退往东北高坡了。」', 4600);
      },
    },
    {
      id: 'harvest_frostmist_herb',
      label: '采摘发光寒雾草',
      prompt: '按 [E] 采摘古松巨根旁的发光寒雾草',
      x: -1.6,
      z: -1.4,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.herbHarvestTimer = 4.2;
        fxState.herbCount += 1;
        sporeInst.visible = true;
        water.triggerRipple(0.28, 0.52);
        playSfx('water');
        triggerAtmospherePulse({
          color: 0x7dd3fc,
          intensity: 4.8,
          x: -1.6,
          y: 1.6,
          z: -2.6,
        });
        const msg = fxState.herbCount === 1
          ? '指尖掠过冰凉晶莹的花穗，淡蓝寒雾星粉簌簌飘起——「品相极佳的发光寒雾草，带回澄岚公会交委托正好够买两份热肉饼。」'
          : `又细心折下一支霜露饱满的寒雾草（已采得 ${fxState.herbCount} 份），留足根茎好让来年继续抽芽。`;
        notify(msg, 4400);
      },
    },
  ];

  // ==========================================================================
  // 实时渲染更新循环（全面响应昼夜、天气、风力与 4 项微交互动态演出）
  // ==========================================================================
  function update(dt, elapsed, env) {
    const cDt = Math.min(dt, 0.08);
    const wind = env.windStrength || 0.25;
    const night = env.nightFactor ?? 1.0;
    const dusk = env.duskFactor ?? 0.0;
    const sun = env.sunFactor ?? 0.0;
    const fog = env.fogDensity ?? 0.85;
    const flash = env.lightningFlash || 0;

    // 1. 溪水、石灯、铸铁灯、草甸、雪松与地标传送门更新
    water.update(elapsed, env);
    gladeMeadow.update(elapsed, env);
    guildLamp.update(elapsed, env);
    for (const sl of stoneLanterns) sl.update(elapsed, env);
    for (const pm of portalMarkers) pm.update(elapsed);
    for (const im of interMarkers) im.update(elapsed);
    for (const t of swayTrees) t.update(elapsed, env);
    for (const fs of foliageSwayers) {
      if (fs && typeof fs.update === 'function') fs.update(elapsed, env);
    }
    for (let i = 0; i < ancientTrees.length; i++) {
      const at = ancientTrees[i];
      at.canopy.rotation.z = Math.sin(elapsed * (1.05 + wind * 1.8) + i * 1.7) * (0.012 + wind * 0.032);
      if (at.clawGlowMat) {
        at.clawGlowMat.opacity = 0.45 + 0.35 * Math.sin(elapsed * 2.4) + (fxState.steleCleared ? 0.2 : 0);
      }
    }

    // 侦察标杆红布条随风猎猎摆动 & 出口挂灯响应昼夜
    scoutCloth.rotation.y = Math.sin(elapsed * (3.2 + wind * 5.0)) * (0.2 + wind * 0.35);
    runeRingMat.opacity = 0.35 + 0.25 * Math.sin(elapsed * 2.8) + (fxState.radarActive ? 0.4 : 0);
    const lampBoost = 0.65 + night * 1.35 + dusk * 0.85 + fog * 0.35;
    for (const em of exitLampMats) em.emissiveIntensity = lampBoost;

    // 2. 月光体积柱 & 右侧萤光秘境薄雾随昼夜变化
    for (let i = 0; i < moonShafts.length; i++) {
      const { handle, spec } = moonShafts[i];
      const isGlade = i === 3;
      const col = isGlade
        ? (sun > 0.5 ? 0xa7f3d0 : 0x6ee7b7)
        : dusk > 0.45
          ? 0xffcf96
          : sun > 0.5
            ? 0xe0f2fe
            : spec.col;
      const baseOp = isGlade ? 0.26 : 0.19;
      const op = baseOp * (0.7 + night * 0.48 + dusk * 0.3 + fog * 0.28 + flash * 1.1);
      handle.setState(col, op, elapsed);
    }
    gladeGlowMat.uniforms.uTime.value = elapsed;
    gladeGlowMat.uniforms.uIntensity.value = 0.72 + night * 0.55 + dusk * 0.28;
    gladeLight.intensity = (2.1 + night * 1.45 + Math.sin(elapsed * 2.2) * 0.25);
    creekLight.intensity = 1.2 + night * 1.1 + flash * 1.6;
    exitWarmLight.intensity = 0.9 + night * 1.25 + dusk * 0.85;

    // 3. 界碑净雪与驱雾状态演进
    if (fxState.steleCleared && fxState.steleClearProgress < 1) {
      fxState.steleClearProgress = Math.min(1, fxState.steleClearProgress + cDt * 1.35);
    }
    const clearP = fxState.steleClearProgress;
    // 积雪层缩小溶解消失
    for (const sc of steleSnowChunks) {
      const rem = Math.max(0, 1 - clearP * 1.35);
      sc.mesh.visible = rem > 0.02;
      if (sc.mesh.visible) {
        sc.mesh.scale.copy(sc.baseScale).multiplyScalar(rem);
        sc.mesh.position.y = sc.basePos.y + clearP * 0.45;
      }
    }
    steleSnowMat.opacity = Math.max(0, 0.96 * (1 - clearP));

    // 碑身猎人符文发光与苍金光环脉动
    const runePulse = 0.88 + 0.12 * Math.sin(elapsed * 3.8);
    steleFaceMat.emissive.setHex(clearP > 0.2 ? 0xfde047 : 0x7dd3fc);
    steleFaceMat.emissiveIntensity = (0.38 + clearP * 1.85 + night * 0.32) * runePulse;
    steleLight.color.setHex(clearP > 0.2 ? 0x6ee7b7 : 0x7dd3fc);
    steleLight.intensity = (1.15 + clearP * 3.2 + night * 0.55) * runePulse;
    steleAuraMat.opacity = clearP * (0.42 + 0.22 * Math.sin(elapsed * 3.1));
    steleAuraRing.scale.setScalar(0.95 + clearP * 0.28 + Math.sin(elapsed * 2.4) * 0.06);

    // 界碑净雪雪雾飘散粒子动画
    if (fxState.snowBurstTimer > 0) {
      fxState.snowBurstTimer = Math.max(0, fxState.snowBurstTimer - cDt);
      const t = 1 - fxState.snowBurstTimer / 2.4;
      snowBurstMat.opacity = Math.sin(t * Math.PI) * 0.92;
      for (let i = 0; i < snowBurstCount; i++) {
        const d = snowBurstData[i];
        dummy.position.set(
          d.ox + d.vx * t * 1.45,
          d.oy + d.vy * t - 1.15 * t * t,
          d.oz + d.vz * t * 1.25
        );
        dummy.rotation.set(d.rot + elapsed * 3.5, d.rot + elapsed * 2.8, 0);
        dummy.scale.setScalar((1 - t * 0.65) * 1.15);
        dummy.updateMatrix();
        snowBurstInst.setMatrixAt(i, dummy.matrix);
      }
      snowBurstInst.instanceMatrix.needsUpdate = true;
      if (fxState.snowBurstTimer <= 0) snowBurstInst.visible = false;
    }

    // 4. 林底幽蓝流雾 Shader 更新（受界碑净雪驱雾半径控制！）
    groundFogMat.uniforms.uTime.value = elapsed * (0.7 + wind * 0.9);
    groundFogMat.uniforms.uFogLevel.value = fog;
    groundFogMat.uniforms.uColor.value.setHex(
      dusk > 0.45 ? 0x7a6378 : sun > 0.5 ? 0xb4cbe2 : 0x4b749f
    );
    groundFogMat.uniforms.uClearRadius.value = clearP * 14.8;
    groundFogMat.uniforms.uClearStrength.value = clearP * 0.88;

    // 5. 【创意亮点①】寒息感知雷达扩散波 + 4 头潜伏魔兽狼眸/热源现形联动
    let scanRadius = -1;
    if (fxState.radarActive) {
      fxState.radarProgress += cDt * 0.58;
      scanRadius = fxState.radarProgress * 27.0;
      radarRingMat.uniforms.uProgress.value = Math.min(1, fxState.radarProgress);
      radarRingMat.uniforms.uTime.value = elapsed;
      const wallScale = Math.max(0.2, scanRadius);
      radarWall.scale.set(wallScale, 1.0, wallScale);
      radarWallMat.opacity = Math.max(0, (1 - fxState.radarProgress) * 0.36);

      if (fxState.radarProgress >= 1.0) {
        fxState.radarActive = false;
        radarGroup.visible = false;
      }
    }

    for (const beast of lurkingBeasts) {
      // 雷达前沿扫过该魔兽时立刻点亮 5.6 秒热源轮廓
      if (scanRadius > 0) {
        const dist = Math.hypot(beast.x - fxState.radarOriginX, beast.z - fxState.radarOriginZ);
        if (Math.abs(dist - scanRadius) < 2.1 && beast.revealTimer < 4.5) {
          beast.revealTimer = 5.6;
        }
      }
      if (beast.revealTimer > 0) {
        beast.revealTimer = Math.max(0, beast.revealTimer - cDt);
      }
      const revealAlpha = beast.revealTimer > 1.2
        ? Math.min(1, (5.6 - beast.revealTimer) * 4.5)
        : beast.revealTimer / 1.2;

      beast.thermalMat.uniforms.uReveal.value = revealAlpha;
      beast.thermalMat.uniforms.uTime.value = elapsed;
      beast.alertMat.opacity = revealAlpha * (0.65 + 0.35 * Math.sin(elapsed * 8.0 + beast.phase));
      beast.alertRing.rotation.z = elapsed * 2.4 + beast.phase;
      beast.alertRing.position.y = 2.35 + Math.sin(elapsed * 4.2 + beast.phase) * 0.12;
      beast.body.position.y = Math.sin(elapsed * 2.1 + beast.phase) * 0.04;

      // 平时暗影中的魔兽狼眸周期性眨眼微闪
      const blinkCycle = (elapsed * 0.72 + beast.phase) % 4.6;
      const isBlinking = blinkCycle > 4.32 && blinkCycle < 4.48;
      const eyeBase = (0.35 + night * 0.55) * (isBlinking ? 0.06 : 1.0);
      beast.eyeMat.opacity = Math.min(1, eyeBase + revealAlpha * 0.45);
      beast.eyeGroup.scale.y = isBlinking ? 0.15 : 1.0;
    }

    // 6. 满林 56 只萤火虫自由飞舞 & 界碑唤萤盘旋升腾
    if (fxState.fireflySwarmTimer > 0) {
      fxState.fireflySwarmTimer = Math.max(0, fxState.fireflySwarmTimer - cDt);
    }
    const swarmBlend = Math.min(1, fxState.fireflySwarmTimer / 2.2);
    ffMat.color.setHex(swarmBlend > 0.15 ? 0x86efac : 0xbef264);
    ffMat.opacity = 0.52 + night * 0.42 + swarmBlend * 0.25;
    for (let i = 0; i < fireflyCount; i++) {
      const f = fireflyData[i];
      const freeX = f.bx + Math.sin(elapsed * f.speed + f.phase) * 1.45;
      const freeY = f.by + Math.cos(elapsed * (f.speed * 1.25) + f.phase) * 0.55;
      const freeZ = f.bz + Math.cos(elapsed * (f.speed * 0.8) + f.phase) * 1.1;

      // 绕寒霜界碑盘旋升腾目标轨迹
      const swirlAng = f.orbitAngle + elapsed * (1.25 + (i % 4) * 0.18);
      const swirlX = -6.8 + Math.cos(swirlAng) * (f.orbitRad + Math.sin(elapsed + i) * 0.25);
      const swirlY = 0.75 + ((f.orbitH + elapsed * 0.55) % 4.6);
      const swirlZ = -4.2 + Math.sin(swirlAng) * f.orbitRad;

      const fx = freeX + (swirlX - freeX) * swarmBlend;
      const fy = freeY + (swirlY - freeY) * swarmBlend;
      const fz = freeZ + (swirlZ - freeZ) * swarmBlend;
      const sc = (0.55 + 0.55 * Math.sin(elapsed * 4.2 + f.phase)) * (1 + swarmBlend * 0.55);
      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      fireflyInst.setMatrixAt(i, dummy.matrix);
    }
    fireflyInst.instanceMatrix.needsUpdate = true;

    // 7. 狼群足迹逐一点亮追踪虚线
    if (fxState.trackRevealTimer > 0) {
      fxState.trackRevealTimer = Math.max(0, fxState.trackRevealTimer - cDt);
    }
    const trActive = fxState.trackRevealTimer > 0;
    const trElapsed = 7.5 - fxState.trackRevealTimer;
    const trFade = fxState.trackRevealTimer < 1.2 ? fxState.trackRevealTimer / 1.2 : 1.0;
    trailArcMat.uniforms.uTime.value = elapsed;
    trailArcMat.uniforms.uIntensity.value = trActive ? Math.min(1, trElapsed * 1.4) * trFade : 0;
    for (let i = 0; i < wolfTrackMats.length; i++) {
      const baseOp = i < 4 ? 0.44 + 0.14 * Math.sin(elapsed * 2.5 + i) : 0.12;
      if (trActive) {
        const wave = Math.max(0, Math.min(1, (trElapsed * 5.2 - i) * 0.9));
        wolfTrackMats[i].opacity = baseOp + wave * 0.78 * trFade;
      } else {
        wolfTrackMats[i].opacity = baseOp;
      }
    }

    // 8. 发光寒雾草低俯微颤与冰蓝星粉上升动画
    if (fxState.herbHarvestTimer > 0) {
      fxState.herbHarvestTimer = Math.max(0, fxState.herbHarvestTimer - cDt);
      const t = 1 - fxState.herbHarvestTimer / 4.2;
      const bow = Math.sin(Math.min(1, t * 2.2) * Math.PI) * 0.36;
      for (const st of herbStalks) {
        st.group.rotation.x = bow + Math.sin(elapsed * 7.0 + st.phase) * 0.06 * (1 - t);
      }
      herbLight.intensity = 1.3 + Math.sin(t * Math.PI) * 2.8;
      sporeMat.opacity = Math.sin(t * Math.PI) * 0.95;
      for (let i = 0; i < sporeCount; i++) {
        const sp = sporeData[i];
        const a = sp.ang + elapsed * 1.6;
        const r = sp.rad * (1 + t * 0.9);
        dummy.position.set(Math.cos(a) * r, t * 2.6 * sp.spd, Math.sin(a) * r);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar((1 - t * 0.5) * (0.7 + 0.4 * Math.sin(elapsed * 6 + sp.phase)));
        dummy.updateMatrix();
        sporeInst.setMatrixAt(i, dummy.matrix);
      }
      sporeInst.instanceMatrix.needsUpdate = true;
      if (fxState.herbHarvestTimer <= 0) sporeInst.visible = false;
    } else {
      for (const st of herbStalks) {
        st.group.rotation.x = Math.sin(elapsed * (1.8 + wind * 2.0) + st.phase) * 0.05;
      }
      herbLight.intensity = 1.05 + night * 0.55 + Math.sin(elapsed * 2.8) * 0.2;
    }
  }

  // ==========================================================================
  // Pass 5 · 检查（完整无泄漏资源清理；绝不误销毁 worldTex 共享纹理）
  // ==========================================================================
  return {
    group: root,
    spawns,
    portals,
    interactables,
    update,
    dispose() {
      tracker.dispose();
    },
  };
}
