(function(global){
'use strict';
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

const SCENE_META = Object.freeze({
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
function buildScene(THREE, ctx) {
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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["northforest"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["northforest"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/northforest/far.js
 * 澄岚北林 · 雪松魔兽幽林（northforest）— 远景增强层
 *
 * 规范约束：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - R1: 挂载手绘全景弧幕 assets/world3d/backdrops/northforest_far.webp（fallbackType: 'forest'），
 *         共享同心弧心精确对齐林地地平线，带水平视差与寒夜月雾联动
 *   - R1: 精确识别并可逆掩隐 northforest.js 中 z <= -30 与弧幕硬穿帮的超远低模圆锥山及雪顶
 *         （绝不触碰中景古松、暗影松带、溪桥、石灯、爪痕碑、出口与交互；dispose 100% 恢复）
 *   - R1/R7: 3 层深幽冰蓝/暮靛雪松林海松梢寒雾同心弧带 + 2 层无缝漂移冰雾流云 GLSL
 *            + 林海深处微弱游移的冰蓝魔素萤火/星尘点阵（GLSL Shader，零每帧 GC）
 *   - 零新增 PointLight，全部自建几何/材质/纹理经 H.createTracker() 完整释放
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

/**
 * 构建与全景弧幕共享弧心（Z_center = zPos + radius）的同心圆柱弧面，
 * 确保多层远景在任意视角与水平横移下永不穿模或互相相交。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 36, segsY = 2) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.24, Math.min(1.24, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制深幽冰蓝 / 暮靛雪松林海与松梢寒雾天际弧带贴图
 * 包含连绵起伏雪峰轮廓、尖耸针叶雪松树冠剪影、覆霜树梢边缘光与林谷寒雾
 */
function createSnowPineHorizonTex(THREE, tracker, {
  seed = 131,
  peaks = [],
  baseYRatio = 0.60,
  ridgeAmp = 0.28,
  bodyColor = '#1c3354',
  canopyColor = '#12263e',
  mistColor = '#7cb3de',
  rimColor = '#cce6ff',
  eastGladeHint = false,
  pineDensity = 110,
  mistOpacity = 0.72,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 1. 计算连绵林海山脊高度轮廓 y(x)（东侧 u > 0.78 缓降留出萤尾羊秘境林隙）
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 3.0 + seed * 0.41) * 0.22 +
      Math.sin(u * Math.PI * 7.0 + seed * 1.19) * 0.13 +
      Math.cos(u * Math.PI * 15.0 + seed * 2.17) * 0.05;

    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.6);
    }

    // 右侧略微下沉形成通往萤尾羊山丘的秘境豁口
    if (u > 0.72) {
      const dip = (u - 0.72) / 0.28;
      elev -= dip * dip * 0.24;
    }

    const y = h * (baseYRatio - Math.max(-0.22, Math.min(0.46, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.16, Math.min(h * 0.85, y));
  }

  // 2. 远山雪岭与深林基底剪影
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.16, 0, h);
  bodyGrad.addColorStop(0.0, bodyColor);
  bodyGrad.addColorStop(0.50, canopyColor);
  bodyGrad.addColorStop(0.84, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(110, 168, 214, 0.0)');
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 3. 密集针叶雪松树梢锯齿剪影 + 月光覆霜顶缘
  for (let i = 0; i < pineDensity; i++) {
    const u = (i + rng() * 0.85) / pineDensity;
    const px = Math.floor(u * (w - 1));
    const base = ridgeYs[px] + 8;
    const gladeScale = (u > 0.76 && u < 0.90) ? 0.56 : 1.0;
    const treeH = (22 + rng() * 34) * gladeScale;
    const treeW = (7 + rng() * 11) * gladeScale;

    // 多层阶梯松冠剪影
    ctx.fillStyle = canopyColor;
    ctx.globalAlpha = 0.58 + rng() * 0.24;
    for (let tier = 0; tier < 3; tier++) {
      const ty = base - tier * (treeH * 0.28);
      const tw = treeW * (1.0 - tier * 0.22);
      const th = treeH * (0.50 - tier * 0.06);
      ctx.beginPath();
      ctx.moveTo(px - tw, ty);
      ctx.lineTo(px, ty - th);
      ctx.lineTo(px + tw, ty);
      ctx.closePath();
      ctx.fill();
    }

    // 雪松尖顶月白薄霜高光
    ctx.fillStyle = rimColor;
    ctx.globalAlpha = 0.24 + rng() * 0.16;
    ctx.beginPath();
    ctx.moveTo(px - treeW * 0.42, base - treeH * 0.62);
    ctx.lineTo(px, base - treeH * 0.96);
    ctx.lineTo(px + treeW * 0.36, base - treeH * 0.66);
    ctx.closePath();
    ctx.fill();
  }

  // 4. 远山雪脊冷蓝月晕轮廓线
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x] - 4);
    else ctx.lineTo(x, ridgeYs[x] - 4);
  }
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.26;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // 可选东侧萤光林隙微绿月霭过渡（呼应东行通往萤尾羊山丘）
  if (eastGladeHint) {
    const gx = w * 0.84;
    const gy = h * 0.58;
    const eg = ctx.createRadialGradient(gx, gy, 10, gx, gy, 155);
    eg.addColorStop(0.0, 'rgba(110, 231, 183, 0.34)');
    eg.addColorStop(0.55, 'rgba(94, 212, 198, 0.14)');
    eg.addColorStop(1.0, 'rgba(94, 212, 198, 0.0)');
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(gx, gy, 155, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. 缠绕松梢与山谷底部的冰蓝色柔雾团
  for (let i = 0; i < 32; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.02 + rng() * 0.34);
    const rx = 68 + rng() * 145;
    const ry = 18 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.12, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(124, 179, 222, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.18);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 6. 四周柔边羽化遮罩（杜绝任何硬矩形切边）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.11, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.89, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.14, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.80, 'rgba(255,255,255,1)');
  maskY.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskY;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 绘制无缝水平循环的寒夜月雾流云贴图（冷月银白顶缘 + 冰蓝霜霭腹层）
 */
function createFrostMistCloudTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusters = 12;
  for (let cl = 0; cl < clusters; cl++) {
    const baseCx = (cl / clusters) * w + (rng() - 0.5) * 56;
    const baseCy = h * (0.36 + rng() * 0.34);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 40,
        rx: 46 + rng() * 88,
        ry: 14 + rng() * 24,
        alpha: 0.14 + rng() * 0.22,
        frost: 0.35 + rng() * 0.65,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 月白冷银上雾层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.16);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(226, 242, 255, ${(p.alpha * 1.05).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(156, 204, 242, ${(p.alpha * 0.54).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(156, 204, 242, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 幽青寒雾下晕层
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.32);
      ctx.scale(1, (p.ry * 0.68) / (p.rx * 0.92));
      const gBot = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.92);
      gBot.addColorStop(0.0, `rgba(116, 186, 232, ${(p.alpha * p.frost * 0.66).toFixed(3)})`);
      gBot.addColorStop(0.6, `rgba(74, 130, 186, ${(p.alpha * p.frost * 0.28).toFixed(3)})`);
      gBot.addColorStop(1.0, 'rgba(74, 130, 186, 0)');
      ctx.fillStyle = gBot;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.22, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.78, 'rgba(255,255,255,1)');
  vMask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 构建林海深处微弱游移的冰蓝魔素萤火 / 星尘点阵（纯 GPU Shader 驱动，零每帧 GC）
 */
function createDeepForestManaFireflies(THREE, tracker, rng) {
  const clusters = [
    // 西北幽深雪松林海：冰蓝与冷青魔素星点
    { cx: -26.5, cy: 4.8, cz: -30.2, sx: 8.0, sy: 3.4, sz: 3.5, count: 24, emeraldBias: 0.08 },
    { cx: -14.2, cy: 4.2, cz: -27.4, sx: 7.5, sy: 3.0, sz: 3.2, count: 24, emeraldBias: 0.12 },
    // 中央溪谷远林雾带：冰青与月白霜尘
    { cx: -2.5, cy: 3.8, cz: -26.2, sx: 7.2, sy: 2.8, sz: 3.0, count: 26, emeraldBias: 0.18 },
    { cx: 8.6, cy: 4.1, cz: -27.5, sx: 7.0, sy: 3.0, sz: 3.2, count: 24, emeraldBias: 0.34 },
    // 东侧萤尾羊林隙方向：渐增翠绿与青白秘境萤火
    { cx: 19.5, cy: 4.6, cz: -26.8, sx: 7.8, sy: 3.2, sz: 3.4, count: 30, emeraldBias: 0.72 },
    { cx: 29.0, cy: 5.4, cz: -29.2, sx: 6.8, sy: 3.4, sz: 3.2, count: 20, emeraldBias: 0.80 },
    // 远山雪梢高空微霜星芒
    { cx: 0.0, cy: 10.6, cz: -33.2, sx: 30.0, sy: 3.2, sz: 2.0, count: 26, emeraldBias: 0.15 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);
  const drifts = new Float32Array(total);

  const manaCyan = new THREE.Color(0x38bdf8);
  const frostBlue = new THREE.Color(0x7dd3fc);
  const moonSilver = new THREE.Color(0xe0f2fe);
  const gladeMint = new THREE.Color(0x6ee7b7);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let cIdx = 0; cIdx < clusters.length; cIdx++) {
    const cl = clusters[cIdx];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(1.0, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick < cl.emeraldBias) {
        tmpCol.copy(gladeMint);
      } else if (pick < cl.emeraldBias + 0.36) {
        tmpCol.copy(manaCyan);
      } else if (pick < cl.emeraldBias + 0.72) {
        tmpCol.copy(frostBlue);
      } else {
        tmpCol.copy(moonSilver);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.0 + rng() * 9.0;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 0.55 + rng() * 1.45;
      drifts[idx] = 0.28 + rng() * 0.78;
      idx++;
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.92 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aDrift;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vec3 p = position;
        p.x += sin(uTime * aSpeed * 0.55 + aPhase) * aDrift * 1.35;
        p.y += cos(uTime * aSpeed * 0.72 + aPhase * 1.37) * aDrift * 0.62;
        p.z += sin(uTime * aSpeed * 0.42 + aPhase * 0.83) * aDrift * 0.55;

        float pulseA = sin(uTime * (aSpeed * 1.45) + aPhase);
        float pulseB = sin(uTime * (aSpeed * 0.61) + aPhase * 2.1);
        vTwinkle = 0.46 + 0.36 * pulseA + 0.22 * pulseB;

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        float dist = max(12.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (42.0 / dist) * (0.85 + 0.22 * vTwinkle), 2.0, 24.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 30.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.46;
        float alpha = clamp((core + halo) * max(0.08, vTwinkle) * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(0.92, 0.98, 1.0), core * 0.52);
        gl_FragColor = vec4(col * (0.95 + core * 0.45), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 澄岚北林远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'northforest_far_layer';

  const rng = makeSeededRng(20260805);

  /* ==========================================================================
   * 1. 可逆掩隐原场景超远低模圆锥山、雪顶（z <= -30）及超远低模圆锥松带 InstancedMesh
   *    （绝不触碰中景古松、溪桥、石灯、爪痕碑、出口与交互；dispose() 100% 恢复）
   * ========================================================================== */
  const maskedFarCones = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      const isFarMountainCone =
        obj &&
        obj.isMesh &&
        !obj.isInstancedMesh &&
        obj.geometry &&
        obj.geometry.type === 'ConeGeometry' &&
        obj.position &&
        obj.position.z <= -30;
      const isFarSilhouettePineCones =
        obj &&
        obj.isInstancedMesh &&
        obj.geometry &&
        obj.geometry.type === 'ConeGeometry' &&
        obj.geometry.parameters &&
        obj.geometry.parameters.height >= 8;
      if (isFarMountainCone || isFarSilhouettePineCones) {
        maskedFarCones.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. 高清手绘雪松林海与远山冰雾全景弧幕（northforest_far.webp）
   *    基准：z = -40.2, curveRadius = 59.0（共享同心弧心 Z_center = +18.8）
   *    y = 4.6, height = 36 → 深邃雪松林海与雪峰在中景松冠间壮阔清晰露头
   * ========================================================================== */
  const ARC_CENTER_Z = 18.8;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 4.6, -40.2);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/northforest_far.webp',
    fallbackType: 'forest',
    width: 98,
    height: 36,
    curveRadius: ARC_CENTER_Z - (-40.2),
    fog: false,
    opacity: 0.99,
    tint: 0xe6f3ff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.68,
    parallax: 0.12,
    segsX: 40,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 2 层无缝漂移冰雾流云（克制通透度，烘托冷月氛围而不遮挡远山雪松主体）
   * ========================================================================== */
  const cloudTexA = createFrostMistCloudTex(THREE, tracker, 613);
  const cloudTexB = createFrostMistCloudTex(THREE, tracker, 1087);

  function buildMistCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 32, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0x9bc4e8) },
        uGlowTint: { value: new THREE.Color(0x7cc8f2) },
        uGlowMix: { value: 0.42 },
        uOpacity: { value: baseOpacity },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uOffset;
        uniform float uRepeatX;
        uniform vec3 uTint;
        uniform vec3 uGlowTint;
        uniform float uGlowMix;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 sampleUv = vec2(vUv.x * uRepeatX + uOffset, vUv.y);
          vec4 texel = texture2D(uMap, sampleUv);
          float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float vertFade = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.80, vUv.y);
          vec3 col = mix(texel.rgb * uTint, texel.rgb * uGlowTint, (1.0 - vUv.y) * uGlowMix);
          float alpha = texel.a * sideFade * vertFade * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    group.add(mesh);
    return { mesh, mat, speed, baseOpacity, offset: rng() };
  }

  const cloudBands = [];
  if (cloudTexA) {
    cloudBands.push(buildMistCloudBand({
      zPos: -37.6,
      yPos: 17.4,
      width: 94,
      height: 10.0,
      tex: cloudTexA,
      repeatX: 1.55,
      speed: 0.0048,
      baseOpacity: 0.26,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildMistCloudBand({
      zPos: -33.9,
      yPos: 8.0,
      width: 88,
      height: 6.4,
      tex: cloudTexB,
      repeatX: 1.85,
      speed: 0.0076,
      baseOpacity: 0.22,
    }));
  }

  /* ==========================================================================
   * 4. 3 层深幽冰蓝 / 暮靛林海松梢寒雾同心弧带（克制通透度，保持远景壮阔清晰）
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -35.6,
      yPos: 2.8,
      width: 90,
      height: 11.4,
      baseOpacity: 0.22,
      parallaxFactor: 0.24,
      dayHex: 0xa4c8e8,
      duskHex: 0x767ba8,
      nightHex: 0x2c4876,
      texOpts: {
        seed: 211,
        baseYRatio: 0.58,
        ridgeAmp: 0.28,
        bodyColor: '#29446e',
        canopyColor: '#1a3152',
        mistColor: '#98c4e8',
        rimColor: '#dceeff',
        eastGladeHint: false,
        pineDensity: 96,
        mistOpacity: 0.56,
        peaks: [
          { u: 0.14, w: 0.12, h: 0.64 },
          { u: 0.38, w: 0.14, h: 0.48 },
          { u: 0.64, w: 0.13, h: 0.58 },
        ],
      },
    },
    {
      zPos: -31.8,
      yPos: 1.8,
      width: 84,
      height: 9.0,
      baseOpacity: 0.20,
      parallaxFactor: 0.16,
      dayHex: 0x82b0d8,
      duskHex: 0x5c6294,
      nightHex: 0x213a62,
      texOpts: {
        seed: 487,
        baseYRatio: 0.62,
        ridgeAmp: 0.24,
        bodyColor: '#1b3556',
        canopyColor: '#11263d',
        mistColor: '#76add8',
        rimColor: '#bae0ff',
        eastGladeHint: true,
        pineDensity: 118,
        mistOpacity: 0.60,
        peaks: [
          { u: 0.22, w: 0.13, h: 0.50 },
          { u: 0.54, w: 0.14, h: 0.40 },
          { u: 0.72, w: 0.11, h: 0.28 },
        ],
      },
    },
    {
      zPos: -28.0,
      yPos: 0.9,
      width: 78,
      height: 6.6,
      baseOpacity: 0.18,
      parallaxFactor: 0.09,
      dayHex: 0x9ac6e4,
      duskHex: 0x676d9a,
      nightHex: 0x1b3354,
      texOpts: {
        seed: 769,
        baseYRatio: 0.66,
        ridgeAmp: 0.18,
        bodyColor: '#142a40',
        canopyColor: '#0c1f30',
        mistColor: '#66a0ce',
        rimColor: '#a8dcff',
        eastGladeHint: true,
        pineDensity: 132,
        mistOpacity: 0.64,
        peaks: [
          { u: 0.16, w: 0.14, h: 0.34 },
          { u: 0.48, w: 0.15, h: 0.26 },
          { u: 0.68, w: 0.12, h: 0.24 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createSnowPineHorizonTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(rc.nightHex),
      transparent: true,
      opacity: rc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, rc.yPos, rc.zPos);
    group.add(mesh);
    mistRidges.push({
      mesh,
      mat,
      baseY: rc.yPos,
      baseOpacity: rc.baseOpacity,
      parallaxFactor: rc.parallaxFactor,
      dayCol: new THREE.Color(rc.dayHex),
      duskCol: new THREE.Color(rc.duskHex),
      nightCol: new THREE.Color(rc.nightHex),
      phase: i * 1.85,
    });
  }

  /* ==========================================================================
   * 5. 林海深处微弱游移的冰蓝魔素萤火与霜尘点阵（GLSL Shader，零每帧 GC）
   * ========================================================================== */
  const manaFireflies = createDeepForestManaFireflies(THREE, tracker, rng);
  group.add(manaFireflies.points);

  /* ==========================================================================
   * 6. 动态实时更新循环 update(dt, elapsed, env)（零堆分配）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -14.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 14.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（热循环零 GC）
  const cDayBackdrop = new THREE.Color(0xeaf5ff);
  const cDuskBackdrop = new THREE.Color(0xc8bcdb);
  const cNightBackdrop = new THREE.Color(0x6890c6);
  const cFogDay = new THREE.Color(0xcce2f6);
  const cFogDusk = new THREE.Color(0x887ba6);
  const cFogNight = new THREE.Color(0x284776);
  const cFlash = new THREE.Color(0xdbeafe);

  const cCloudDay = new THREE.Color(0xeaf5ff);
  const cCloudDusk = new THREE.Color(0xb8b2d8);
  const cCloudNight = new THREE.Color(0x4a76aa);
  const cCloudGlowDay = new THREE.Color(0xdaf0ff);
  const cCloudGlowDusk = new THREE.Color(0xd8b2c4);
  const cCloudGlowNight = new THREE.Color(0x7cc8f4);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor ?? 1.0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity ?? 0.85, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.25);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !dt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-dt * 5.2));
    }

    // 1. 全景弧幕与寒夜月雾色彩联动（克制雾遮挡，确保远景雪松林海与雪峰清晰露头）
    backdropPivot.position.x = smoothCamX * 0.26;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.68);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.78);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.80);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.85);

      const hazeMix = Math.min(0.30, fog * 0.22 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.45);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.70 + sun * 0.14;
      const duskLit = 0.62;
      const nightLit = 0.56;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.10);
      backdrop.material.emissiveIntensity = emit + lightning * 0.46;
    }

    // 2. 漂移冰雾流云更新
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.76);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.84);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.52);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.82);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.86);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.72 + wind * 1.5)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.32 + night * 0.34 + dusk * 0.22;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.74,
        cb.baseOpacity * (0.86 + fog * 0.38 + rain * 0.14) + lightning * 0.16
      );
      cb.mesh.position.x = smoothCamX * (0.22 - i * 0.05);
    }

    // 3. 3 层雪松林海与松梢寒雾同心弧带更新
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.86);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.90);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.35);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.36 + mr.phase);
      mr.mat.opacity = Math.min(0.66, mr.baseOpacity * (0.86 + fog * 0.62 + rain * 0.16) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.13 + mr.phase) * 0.42;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.21 + mr.phase) * 0.07;
    }

    // 4. 林海深处游移冰蓝魔素萤火点阵
    manaFireflies.material.uniforms.uTime.value = elapsed;
    const manaGlow = (0.28 + dusk * 0.56 + night * 0.86) * (0.82 + (1.0 - fog) * 0.26);
    manaFireflies.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(manaGlow, 0.20, 1.25);
  }

  function dispose() {
    for (let i = 0; i < maskedFarCones.length; i++) {
      try {
        maskedFarCones[i].obj.visible = maskedFarCones[i].prevVisible;
      } catch (_) {}
    }
    maskedFarCones.length = 0;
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

return { "enhanceFar": enhanceFar };
  })(),
  near: (function(){
'use strict';
/**
 * js/world3d/layers/northforest/near.js
 * 澄岚北林 · 雪松魔兽幽林（northforest）— 前景框景、中景建筑精修与林地融雪镜面层
 *
 * 严格遵循零 import、零新增 PointLight、零每帧 GC、不遮挡中央林径与四机位视锥铁律：
 *   - R2 电影级 HD-2D 前景框景（z >= walkBounds.maxZ + 0.6，严守画面极左右边角与上角）：
 *       * 盘根错节的苍老古松树干、裸露树根与斜探覆雪松枝（TubeGeometry + snowPine 多层松针冠）
 *       * 上方左右角垂挂晶莹棱柱冰凌簇（LatheGeometry 折射冷蓝清漆 MeshPhysicalMaterial + 月光微闪）
 *   - R3 中景林桥、古碑、石灯解积木化与可逆替换粗糙占位：
 *       * 寒霜爪痕碑后侧及古根溪桥东西桥头风化符文苍石拱架（H.createExtrudedGothicArch + PBR 粗石）
 *       * 古石界柱与风折树桠挂设澄岚公会警示巡林布条/褪色绳旗（H.createDrapedFabricBanner）
 *       * 可逆掩隐原场景 2 处低模十二面体前景黑灌与 5 座石灯粗糙方块芯，原位替换为高精雪松灌木与柔光暖灯芯
 *   - R4 林径 4 处有机融雪冰水倒影洼（H.createWetPuddleMirror，含主角踏水冰涟漪）
 *       + 古松、溪桥、石灯、爪痕碑、路标等全量接触阴影（H.createContactShadowDecal）
 *   - R7 穿林月色与寒雾冰青/银白双色微尘（H.createSunbeamDustMotes）与松枝风摆
 */

function sampleTerrainY(wx, wz) {
  const gx = wx;
  const gz = wz + 6;
  const riverCx = 2.2 + Math.sin(gz * 0.13) * 0.65;
  const distRiver = Math.abs(gx - riverCx);
  let y = 0;
  if (distRiver < 4.5) {
    const t = Math.cos((distRiver / 4.5) * Math.PI * 0.5);
    y -= t * t * 0.74;
  }
  if (gz < -4.2) {
    const backH = Math.min(1, (-gz - 4.2) / 20);
    y += backH * backH * 2.6 + Math.sin(gx * 0.22 + gz * 0.18) * 0.28 * backH;
  } else if (gz > 4.2) {
    y += Math.min(0.6, (gz - 4.2) * 0.08) + Math.sin(gx * 0.35) * 0.1;
  }
  return y;
}

function sampleSurfaceY(wx, wz) {
  let y = sampleTerrainY(wx, wz);
  const onLeftTrail = wx >= -21.95 && wx <= -0.45 && wz >= -1.65 && wz <= 1.95;
  const onRightTrail = wx >= 5.25 && wx <= 23.75 && wz >= -1.4 && wz <= 2.0;
  if ((onLeftTrail || onRightTrail) && y < 0.02) y = 0.02;
  return y;
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'northforest_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || (meta && meta.walkBounds) || {
    minX: -20, maxX: 20, minZ: -2.4, maxZ: 2.8,
  };
  const fgEdgeZ = walkBounds.maxZ + 0.65; // 3.45

  // 共用 PBR 贴图引用（绝不传入 tracker.tex，所有权归 worldTex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpCobble = (worldTex && worldTex.bumps && worldTex.bumps.cobble) || null;
  const bumpBark = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const roughBark = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 核心共用材质
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a1f18,
    bumpMap: bumpBark,
    bumpScale: 0.032,
    roughnessMap: roughBark,
    roughness: 0.90,
    metalness: 0.03,
  }));

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b5c6e,
    bumpMap: bumpAshlar,
    bumpScale: 0.030,
    roughnessMap: roughAshlar,
    roughness: 0.84,
    metalness: 0.06,
  }));

  const mossStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2f4d46,
    bumpMap: bumpCobble,
    bumpScale: 0.028,
    roughness: 0.92,
    metalness: 0.02,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeaf4ff,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.46,
    clearcoatRoughness: 0.36,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2533,
    bumpMap: bumpIron,
    bumpScale: 0.018,
    roughnessMap: roughIron,
    roughness: 0.42,
    metalness: 0.84,
  }));

  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff6ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.36,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.80,
  }));

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const lanternUpdaters = [];
  const maskedOriginals = [];

  /* ==========================================================================
   * 【零】可逆掩隐原场景低模粗糙占位（2 处前景十二面体黑灌 & 5 座石灯硬块芯）
   *      并在原位替换为高精雪松矮灌与精致暖琥珀锻铁石灯火室，dispose() 100% 还原
   * ========================================================================== */
  const stoneLanternCoords = [
    { x: -14.8, z: -2.6, h: 1.75, col: 0xf59e0b },
    { x: -8.9, z: -2.8, h: 1.62, col: 0xffc86b },
    { x: -3.2, z: -2.3, h: 1.68, col: 0xffcf7a },
    { x: 7.4, z: -2.6, h: 1.72, col: 0x93d5ff },
    { x: 15.6, z: -2.5, h: 1.78, col: 0x6ee7b7 },
  ];

  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj) continue;

      // (a) 2 处前景低模十二面体黑灌（z >= 6.0）
      if (
        obj.isMesh &&
        !obj.isInstancedMesh &&
        obj.geometry &&
        obj.geometry.type === 'DodecahedronGeometry' &&
        obj.position &&
        obj.position.z >= 6.0
      ) {
        maskedOriginals.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
        const fy = sampleTerrainY(obj.position.x, obj.position.z);
        const rep = H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: 'snowPine',
          width: 2.35,
          height: 1.35,
          depth: 1.65,
          layers: 7,
          swayAmp: 0.042,
          seed: 910 + i,
          withShadow: false,
        });
        rep.position.set(obj.position.x, Math.max(0, fy) - 0.05, obj.position.z);
        group.add(rep);
        foliageAnimators.push(rep);
        continue;
      }

      // (b) 5 座石灯笼内部的生硬发光方块芯（BoxGeometry 0.28×0.34×0.28）替换为雕花暖灯微焰室
      if (obj.isGroup && obj.position && Array.isArray(obj.children) && obj.children.length >= 6) {
        for (let k = 0; k < stoneLanternCoords.length; k++) {
          const sl = stoneLanternCoords[k];
          if (Math.hypot(obj.position.x - sl.x, obj.position.z - sl.z) < 0.25) {
            for (let c = 0; c < obj.children.length; c++) {
              const ch = obj.children[c];
              if (
                ch &&
                ch.isMesh &&
                ch.geometry &&
                ch.geometry.type === 'BoxGeometry' &&
                ch.geometry.parameters &&
                Math.abs(ch.geometry.parameters.width - 0.28) < 0.04
              ) {
                maskedOriginals.push({ obj: ch, prevVisible: ch.visible });
                ch.visible = false;
              }
            }
            break;
          }
        }
      }
    }
  }

  /* ==========================================================================
   * 【一】R2 电影级 HD-2D 前景框景（z >= walkBounds.maxZ + 0.65，严守画面极边缘与上角）
   *       严格留空中央林径与 hero/near/props/far 四机位中心视锥！
   * ========================================================================== */

  // 预构造车削有机晶莹棱柱冰凌几何（带自然融水波节，告别生硬光锥）
  const icicleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.016, 0.16),
    new THREE.Vector2(0.030, 0.34),
    new THREE.Vector2(0.025, 0.44),
    new THREE.Vector2(0.046, 0.66),
    new THREE.Vector2(0.042, 0.78),
    new THREE.Vector2(0.064, 0.94),
    new THREE.Vector2(0.072, 1.0),
    new THREE.Vector2(0.002, 1.0),
  ];
  const sharedIcicleGeo = tracker.geo(new THREE.LatheGeometry(icicleProfile, 6));
  sharedIcicleGeo.translate(0, -1.0, 0); // 顶缘锚于 y = 0 便于直接自树枝下垂

  function addHangingIcicleCluster(parent, startX, startY, startZ, dirSign, span, count, seedOffset) {
    const cluster = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const ix = startX + dirSign * (t * span);
      const iy = startY - t * 0.24 - Math.sin(t * Math.PI) * 0.06;
      const iz = startZ + Math.sin(i * 1.9 + seedOffset) * 0.16;
      const len = 0.40 + ((i * 37 + seedOffset * 13) % 10) * 0.078;
      const thick = 0.72 + ((i * 19 + seedOffset) % 5) * 0.12;
      const ic = new THREE.Mesh(sharedIcicleGeo, icicleMat);
      ic.position.set(ix, iy, iz);
      ic.scale.set(thick, len, thick);
      ic.rotation.y = i * 0.85;
      cluster.add(ic);
    }
    parent.add(cluster);
  }

  function addForegroundAncientPine({ x, z, dirSign, height = 6.5, reach = 2.65, seedBase = 100 }) {
    const gy = Math.max(0, sampleTerrainY(x, z));
    const rootG = new THREE.Group();
    rootG.position.set(x, gy - 0.12, z);

    // 1. 盘曲苍老古松主干（TubeGeometry 弯干，绝非直圆柱）
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(dirSign * 0.14, height * 0.32, -0.06),
      new THREE.Vector3(-dirSign * 0.06, height * 0.66, -0.14),
      new THREE.Vector3(dirSign * 0.20, height, -0.22),
    ]);
    const trunkMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(trunkCurve, 18, 0.42, 9, false)),
      barkMat
    );
    rootG.add(trunkMesh);

    // 2. 3 条盘根错节裸露古树根 + 覆雪苔颈（贴地扎根）
    for (let r = 0; r < 3; r++) {
      const ang = (dirSign > 0 ? -0.6 : Math.PI - 0.6) + r * 0.82;
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * 0.28, 1.05, Math.sin(ang) * 0.28),
        new THREE.Vector3(Math.cos(ang + 0.16) * 0.92, 0.40, Math.sin(ang + 0.16) * 0.92),
        new THREE.Vector3(Math.cos(ang - 0.08) * 1.65, 0.02, Math.sin(ang - 0.08) * 1.65),
      ]);
      const rMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(rCurve, 12, 0.14, 7, false)),
        barkMat
      );
      rootG.add(rMesh);
    }

    // 树基苔藓与积雪垫
    const snowCollar = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.74, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      snowCapMat
    );
    snowCollar.scale.set(1.35, 0.34, 1.15);
    snowCollar.position.set(dirSign * 0.25, 0.02, -0.18);
    rootG.add(snowCollar);

    // 3. 斜探入镜的覆雪松枝枢轴（含松针冠、覆雪脊、垂挂苔丝与晶莹冰凌簇）
    const boughPivot = new THREE.Group();
    boughPivot.position.set(dirSign * 0.16, height * 0.78, -0.18);

    const mainBranchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.28, 0.10),
      new THREE.Vector3(dirSign * reach * 0.38, 0.12, -0.05),
      new THREE.Vector3(dirSign * reach * 0.76, -0.18, -0.22),
      new THREE.Vector3(dirSign * reach, -0.36, -0.34),
    ]);
    boughPivot.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainBranchCurve, 14, 0.10, 7, false)),
      barkMat
    ));

    // 枝脊厚积雪带
    const snowBranchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * 0.12, 0.38, 0.08),
      new THREE.Vector3(dirSign * reach * 0.42, 0.22, -0.06),
      new THREE.Vector3(dirSign * reach * 0.78, -0.08, -0.22),
      new THREE.Vector3(dirSign * reach * 0.96, -0.25, -0.32),
    ]);
    boughPivot.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(snowBranchCurve, 12, 0.072, 6, false)),
      snowCapMat
    ));

    // 多层手绘雪松松针冠簇（snowPine）
    const pineCanopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.65,
      height: 1.65,
      depth: 1.55,
      layers: 8,
      swayAmp: 0.048,
      seed: seedBase + 1,
      withShadow: false,
    });
    pineCanopyA.position.set(dirSign * reach * 0.74, -0.04, -0.20);
    boughPivot.add(pineCanopyA);
    foliageAnimators.push(pineCanopyA);

    const pineCanopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.05,
      height: 1.38,
      depth: 1.32,
      layers: 6,
      swayAmp: 0.052,
      seed: seedBase + 2,
      withShadow: false,
    });
    pineCanopyB.position.set(dirSign * reach * 0.34, 0.36, -0.06);
    boughPivot.add(pineCanopyB);
    foliageAnimators.push(pineCanopyB);

    // 垂挂冷绿覆霜松萝藤蔓
    const frostMossVine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.15,
      height: 1.55,
      depth: 0.40,
      layers: 4,
      color: 0xaad4e6,
      swayAmp: 0.06,
      seed: seedBase + 3,
      withShadow: false,
    });
    frostMossVine.position.set(dirSign * reach * 0.62, -0.18, -0.26);
    boughPivot.add(frostMossVine);
    foliageAnimators.push(frostMossVine);

    // 枝腹垂挂晶莹棱柱冰凌簇（7–8 根长短错落，在画框上角形成移轴虚化晶芒）
    addHangingIcicleCluster(
      boughPivot,
      dirSign * reach * 0.24,
      0.06,
      -0.10,
      dirSign,
      reach * 0.72,
      8,
      seedBase
    );

    rootG.add(boughPivot);
    group.add(rootG);
    boughSwayers.push({ pivot: boughPivot, seed: seedBase * 0.61, dirSign });

    // 古松根底接触阴影
    const sh = H.createContactShadowDecal(tracker, {
      width: 3.1, depth: 2.5, opacity: 0.46, y: gy + 0.014, shape: 'oval', color: 0x0b1524,
    });
    sh.position.set(x, gy + 0.014, z);
    group.add(sh);
  }

  // 主镜左右极缘前景框景古松（|x| >= 6.6, z = 5.5：hero/near/props/far 中央视锥 100% 通透）
  addForegroundAncientPine({ x: -6.65, z: fgEdgeZ + 2.05, dirSign: 1, height: 6.55, reach: 2.45, seedBase: 110 });
  addForegroundAncientPine({ x: 6.85, z: fgEdgeZ + 2.05, dirSign: -1, height: 6.55, reach: 2.45, seedBase: 210 });

  // 东西两端漫游框景古松（x = ±19.4，主角于西林出发或东赴萤尾羊林隙时延续电影级画框）
  addForegroundAncientPine({ x: -19.4, z: fgEdgeZ + 1.75, dirSign: 1, height: 6.25, reach: 2.30, seedBase: 310 });
  addForegroundAncientPine({ x: 19.4, z: fgEdgeZ + 1.75, dirSign: -1, height: 6.25, reach: 2.30, seedBase: 410 });

  // 前景底角低矮覆雪雪松矮灌（高度 < 0.92m，柔化画面底角）
  [
    { x: -5.65, z: fgEdgeZ + 1.25, style: 'snowPine', seed: 511 },
    { x: 5.85, z: fgEdgeZ + 1.25, style: 'frostBloom', seed: 512 },
  ].forEach((fb) => {
    const gy = Math.max(0, sampleTerrainY(fb.x, fb.z));
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: fb.style,
      width: 1.52,
      height: 0.90,
      depth: 1.15,
      layers: 6,
      swayAmp: 0.04,
      seed: fb.seed,
      withShadow: false,
    });
    bush.position.set(fb.x, gy - 0.06, fb.z);
    group.add(bush);
    foliageAnimators.push(bush);
  });

  /* ==========================================================================
   * 【二】R3 中景林桥、古碑、石灯解积木化 + 澄岚公会警示巡林布条
   * ========================================================================== */

  // 1. 寒霜爪痕碑后方风化符文苍石界拱 + 古根溪桥东西桥头古石界门（H.createExtrudedGothicArch）
  function addWeatheredForestArch({ x, z, ry, width, height, frameWidth, depth, accentColor, withPlinthDeep = true }) {
    const gy = Math.max(0, sampleSurfaceY(x, z));
    const ag = new THREE.Group();
    ag.position.set(x, gy - 0.04, z);
    ag.rotation.y = ry;

    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.60,
      color: 0x4f6174,
      accentColor,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    ag.add(arch);

    // 拱顶覆霜积雪帽与苔藓残块（打破新砌石拱感，融入古老雪松林）
    const capSnow = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.46, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      snowCapMat
    );
    capSnow.scale.set(1.55, 0.34, 0.85);
    capSnow.position.set(0, height - 0.05, 0);
    ag.add(capSnow);

    // 双侧夯实地基石墩（向下延伸至 -0.34，适应坡地起伏杜绝任何悬空）
    const halfSpan = width * 0.5 + frameWidth * 0.5;
    for (const side of [-1, 1]) {
      if (withPlinthDeep) {
        const subPlinth = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(frameWidth + 0.32, 0.44, depth + 0.34)),
          weatheredStoneMat
        );
        subPlinth.position.set(side * halfSpan, -0.18, 0);
        subPlinth.receiveShadow = true;
        ag.add(subPlinth);
      }
      const mossLump = new THREE.Mesh(
        tracker.geo(new THREE.DodecahedronGeometry(0.26, 1)),
        mossStoneMat
      );
      mossLump.scale.set(1.2, 0.52, 1.1);
      mossLump.position.set(side * (halfSpan + 0.24), 0.08, 0.14);
      ag.add(mossLump);
    }

    group.add(ag);
  }

  // (a) 寒霜爪痕碑护卫苍石古拱（紧邻碑背 -6.8, -4.62）
  addWeatheredForestArch({
    x: -6.8, z: -4.62, ry: 0,
    width: 2.86, height: 5.10, frameWidth: 0.34, depth: 0.44,
    accentColor: 0x7dd3fc,
  });
  // (b) 古根溪桥西桥头风化苍石界门（沿 X 方向跨桥口，绝不遮挡正面视线）
  addWeatheredForestArch({
    x: -2.25, z: 0.15, ry: Math.PI * 0.5,
    width: 3.45, height: 4.38, frameWidth: 0.28, depth: 0.38,
    accentColor: 0x93c5fd,
  });
  // (c) 古根溪桥东桥头风化苍石界门
  addWeatheredForestArch({
    x: 6.55, z: 0.15, ry: Math.PI * 0.5,
    width: 3.45, height: 4.38, frameWidth: 0.28, depth: 0.38,
    accentColor: 0x93c5fd,
  });

  // 2. 5 座古旧石灯笼精致化（八角粗石底座环 + 锻铁灯窗格 + 柔和暖琥珀/冰青微焰，零新增 PointLight）
  const collarGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.42, 0.10),
    new THREE.Vector2(0.35, 0.18),
    new THREE.Vector2(0.32, 0.24),
  ], 8));
  const chamberGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.125, 0.30, 6));
  const mullionGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.33, 5));
  const flameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.032, 0.04),
    new THREE.Vector2(0.024, 0.095),
    new THREE.Vector2(0.009, 0.145),
    new THREE.Vector2(0.002, 0.175),
  ], 8));

  for (let i = 0; i < stoneLanternCoords.length; i++) {
    const sl = stoneLanternCoords[i];
    const gy = Math.max(0, sampleTerrainY(sl.x, sl.z));
    const lg = new THREE.Group();
    lg.position.set(sl.x, gy, sl.z);

    // 粗石八角雕花柱础 + 青苔包边
    const collar = new THREE.Mesh(collarGeo, weatheredStoneMat);
    collar.rotation.y = Math.PI / 8;
    lg.add(collar);

    // 精致六角霜璃灯室 + 锻铁竖楞 + 柔和呼吸暖焰
    const chY = sl.h * 0.82;
    const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff6e0,
      emissive: new THREE.Color(sl.col),
      emissiveIntensity: 1.55,
      roughness: 0.16,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.78,
    }));
    const glass = new THREE.Mesh(chamberGlassGeo, glassMat);
    glass.position.y = chY;
    lg.add(glass);

    for (let m = 0; m < 6; m++) {
      const a = (m / 6) * Math.PI * 2;
      const mul = new THREE.Mesh(mullionGeo, forgedIronMat);
      mul.position.set(Math.cos(a) * 0.148, chY, Math.sin(a) * 0.148);
      lg.add(mul);
    }

    const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff2c6 }));
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = chY - 0.07;
    lg.add(flame);

    // 柔和地面微光池（零额外 PointLight）
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: sl.col,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const poolGeo = tracker.geo(new THREE.CircleGeometry(1.18, 20));
    poolGeo.rotateX(-Math.PI * 0.5);
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.y = 0.018;
    lg.add(pool);

    group.add(lg);
    lanternUpdaters.push({ glassMat, flame, poolMat, phase: i * 1.37 });
  }

  // 3. 澄岚公会警示巡林布条与褪色绳旗（H.createDrapedFabricBanner）
  const bannerSpecs = [
    // 爪痕古碑拱架两侧：深靛冻银猎人警戒旗
    { x: -8.38, y: 3.72, z: -4.38, ry: 0.06, w: 0.56, h: 1.76, p: '#1e3f6e', a: '#93c5fd', emblem: 'crystal', fringe: false },
    { x: -5.22, y: 3.72, z: -4.38, ry: -0.06, w: 0.56, h: 1.76, p: '#1e3f6e', a: '#93c5fd', emblem: 'crystal', fringe: false },
    // 古根溪桥西/东石界门外柱：风化赤褐澄岚公会高危警示布条
    { x: -2.25, y: 3.25, z: -1.66, ry: 0.28, w: 0.48, h: 1.52, p: '#7f2432', a: '#d9b56c', emblem: 'crest', fringe: true },
    { x: 6.55, y: 3.25, z: -1.66, ry: -0.28, w: 0.48, h: 1.52, p: '#7f2432', a: '#d9b56c', emblem: 'crest', fringe: true },
  ];
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const b = H.createDrapedFabricBanner(tracker, {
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
    b.position.set(bs.x, bs.y, bs.z);
    b.rotation.y = bs.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 1.12 });
  }

  // 2 处风折古松树桠独立巡林警示木杆 + 褪色猎人绳旗（西林道口 & 东林道口）
  const snagPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.065, 3.05, 7));
  const snagArmGeo = tracker.geo(new THREE.CylinderGeometry(0.025, 0.032, 0.72, 6));
  [
    { x: -12.85, z: -3.05, ry: 0.14, p: '#8c2d38', a: '#e2be68', emblem: 'crest' },
    { x: 12.65, z: -3.02, ry: -0.16, p: '#1f4e5f', a: '#a7f3d0', emblem: 'crystal' },
  ].forEach((sp, idx) => {
    const gy = Math.max(0, sampleTerrainY(sp.x, sp.z));
    const pg = new THREE.Group();
    pg.position.set(sp.x, gy, sp.z);
    pg.rotation.y = sp.ry;

    const pole = new THREE.Mesh(snagPoleGeo, barkMat);
    pole.position.y = 1.50;
    pole.rotation.z = idx === 0 ? 0.05 : -0.05;
    const arm = new THREE.Mesh(snagArmGeo, barkMat);
    arm.rotation.z = Math.PI * 0.5;
    arm.position.set(0.28, 2.74, 0.04);
    pg.add(pole, arm);

    const b = H.createDrapedFabricBanner(tracker, {
      style: 'banner',
      width: 0.44,
      height: 1.32,
      primaryColor: sp.p,
      accentColor: sp.a,
      emblem: sp.emblem,
      swallowtail: true,
      fringe: false,
      withRod: true,
      anchor: 'top',
    });
    b.position.set(0.32, 2.70, 0.06);
    pg.add(b);
    pg.add(H.createContactShadowDecal(tracker, { width: 0.96, depth: 0.96, opacity: 0.40 }));
    group.add(pg);
    bannerAnimators.push({ banner: b, phase: 4.5 + idx * 1.4 });
  });

  /* ==========================================================================
   * 【三】R4 冻林 4 处有机融雪冰水倒影洼（H.createWetPuddleMirror）
   *       严格避开 4 处出口、全部交互点与溪谷深槽；精确贴合林道平洼，带主角踏水冰涟漪
   * ========================================================================== */
  const puddleConfigs = [
    { x: -4.45, z: -0.35, rx: 1.44, rz: 0.74, col: 0x6baae0, baseOp: 0.74, seed: 17 },
    { x: -12.60, z: -1.96, rx: 1.24, rz: 0.58, col: 0x629ed4, baseOp: 0.70, seed: 29 },
    { x: 8.65, z: -1.94, rx: 1.34, rz: 0.62, col: 0x6eaee4, baseOp: 0.72, seed: 43 },
    { x: 13.45, z: -0.35, rx: 1.42, rz: 0.74, col: 0x68c4b8, baseOp: 0.72, seed: 61 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const py = sampleSurfaceY(pc.x, pc.z);
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: 0.022,
    });
    puddle.position.set(pc.x, py, pc.z);
    group.add(puddle);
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

  /* ==========================================================================
   * 【四】R4 既有全部核心地标接触阴影扎根（古松、溪桥墩、石灯、爪痕碑、石墩、路标）
   * ========================================================================== */
  function addGroundedShadow(x, z, w, d, opacity = 0.44, shape = 'oval') {
    const gy = Math.max(-0.08, sampleSurfaceY(x, z));
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y: gy + 0.012,
      shape,
      color: 0x0a1424,
    });
    sh.position.set(x, gy + 0.012, z);
    group.add(sh);
  }

  // 4 棵盘根古松巨树
  [[-9.4, -4.8], [-2.4, -4.4], [11.4, -4.5], [-16.8, -4.8]].forEach(([tx, tz]) => {
    addGroundedShadow(tx, tz, 4.9, 4.3, 0.46, 'oval');
  });
  // 中景临道雪松
  [[-14.2, -5.8], [-3.1, -6.4], [8.8, -7.2], [13.8, -6.6], [16.2, -4.4], [22.4, -5.2]].forEach(([tx, tz]) => {
    addGroundedShadow(tx, tz, 3.2, 2.8, 0.40, 'oval');
  });
  // 寒霜爪痕界碑 & 护卫拱柱
  addGroundedShadow(-6.8, -4.2, 3.4, 2.2, 0.50, 'rect');
  addGroundedShadow(-6.8, -4.62, 3.9, 1.4, 0.42, 'rect');
  // 5 座古旧石灯笼
  stoneLanternCoords.forEach((sl) => addGroundedShadow(sl.x, sl.z, 1.52, 1.52, 0.44, 'oval'));
  // 侦察石墩、公会挂灯、发光寒雾草与既有溪岸倒木
  addGroundedShadow(-10.8, -2.35, 2.15, 2.15, 0.46, 'oval');
  addGroundedShadow(-16.6, -3.1, 1.35, 1.35, 0.42, 'oval');
  addGroundedShadow(-1.6, -2.9, 1.65, 1.45, 0.36, 'oval');
  // 溪桥东西苍石界门双柱
  [[-2.25, -1.72], [-2.25, 2.02], [6.55, -1.72], [6.55, 2.02]].forEach(([px, pz]) => {
    addGroundedShadow(px, pz, 1.35, 1.35, 0.44, 'rect');
  });
  // 4 处林道出口路标桩
  [[-20.0, 2.1], [-20.0, -0.45], [-18.6, -2.95], [17.9, -2.55]].forEach(([sx, sz]) => {
    addGroundedShadow(sx, sz, 1.25, 1.25, 0.38, 'oval');
  });

  /* ==========================================================================
   * 【五】R7 穿林月色与寒雾冰青/银白双色浮尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    {
      x: -10.8, y: 3.1, z: -1.8, rz: -0.20,
      opts: { count: 52, width: 6.4, height: 5.0, depth: 4.2, colors: [0xbae6fd, 0xe0f2fe, 0x38bdf8, 0xf8fafc], size: 20, opacity: 0.68, speed: 0.28, seed: 701 },
    },
    {
      x: -6.5, y: 3.5, z: -3.4, rz: -0.18,
      opts: { count: 56, width: 6.2, height: 5.4, depth: 4.0, colors: [0x7dd3fc, 0xe0f2fe, 0x6ee7b7, 0xf8fafc], size: 21, opacity: 0.72, speed: 0.30, seed: 702 },
    },
    {
      x: 2.2, y: 3.3, z: -1.2, rz: -0.16,
      opts: { count: 72, width: 8.6, height: 5.4, depth: 4.8, colors: [0xbae6fd, 0x38bdf8, 0xe0f2fe, 0xffe9a8], size: 21, opacity: 0.74, speed: 0.32, seed: 703 },
    },
    {
      x: 16.4, y: 3.2, z: -1.2, rz: -0.14,
      opts: { count: 64, width: 7.8, height: 5.2, depth: 4.4, colors: [0x6ee7b7, 0xa7f3d0, 0xbae6fd, 0xfef9c3], size: 21, opacity: 0.72, speed: 0.32, seed: 704 },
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
   * 【六】实时更新循环 update(dt, elapsed, env)（零堆分配）与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.25;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const fog = typeof safeEnv.fogDensity === 'number' ? safeEnv.fogDensity : 0.85;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor ?? 1.0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 垂挂晶莹冰凌随月光与寒雾魔光微微闪耀
    icicleMat.emissiveIntensity = 0.22 + night * 0.24 + lightning * 0.85
      + Math.sin(elapsed * 2.15) * 0.08 + Math.cos(elapsed * 3.9) * 0.04;

    // 2. 前景松枝、多层雪松松针冠与垂挂松萝随林风轻摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.012 + wind * 0.028;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.05 + wind * 1.25) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.78 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 澄岚公会警示巡林布条与褪色绳旗风动
    const bannerStr = 0.45 + wind * 1.55;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStr);
    }

    // 4. 5 座精修石灯笼柔和微焰呼吸与暖光池
    const lampLv = 0.36 + dusk * 0.65 + night * 1.0 + fog * 0.32;
    for (let i = 0; i < lanternUpdaters.length; i++) {
      const lu = lanternUpdaters[i];
      const breath = 0.90 + 0.07 * Math.sin(elapsed * 5.2 + lu.phase) + 0.03 * Math.sin(elapsed * 11.4);
      lu.glassMat.emissiveIntensity = lampLv * 1.55 * breath;
      lu.flame.scale.set(
        0.92 + 0.08 * Math.cos(elapsed * 6.8 + lu.phase),
        (0.88 + 0.18 * Math.sin(elapsed * 8.2 + lu.phase)) * Math.max(0.6, lampLv * 0.7),
        0.92 + 0.08 * Math.sin(elapsed * 6.2 + lu.phase)
      );
      lu.poolMat.opacity = Math.min(0.46, 0.14 + lampLv * 0.14 * breath);
    }

    // 5. 4 处融雪冰水倒影洼：联动雨雾与主角踏水冰涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.90, pe.baseOp * (0.72 + rain * 0.36 + fog * 0.10));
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

    // 6. 穿林月色寒雾双色浮尘
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedOriginals.length; i++) {
      try {
        maskedOriginals[i].obj.visible = maskedOriginals[i].prevVisible;
      } catch (_) {}
    }
    maskedOriginals.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    lanternUpdaters.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/northforest/props.js
 * 澄岚北林 · 雪松魔兽幽林（northforest）— 英雄级核心道具、幽林生态与原著微交互层
 *
 * 严格遵循零 import、零新增 PointLight、零每帧 GC 铁律，经 ctx.H / ctx.worldTex / THREE 精修：
 *   - R5 定制招牌物 ①：发光蓝色魔光菌簇群（LatheGeometry 精细车削伞盖 + TubeGeometry 弯曲菌柄
 *                      + 自发光冰青脉冲 + glowDisc 地面魔光晕染，零新增 PointLight，并可逆替换原低模半球蘑菇）
 *   - R5 定制招牌物 ②：长满厚重青苔与积雪的空心巨松倒木小景（TubeGeometry/空心树干 + 手绘年轮断面纹理
 *                      + 积雪与苔藓层 + 寄生蓝魔菌 + 巡林猎人遗留铁皮提灯与旧皮囊）
 *   - R5 定制招牌物 ③：林间魔兽踪迹雪堆与澄岚公会警戒木桩（雕刻深陷爪印雪堆 + 断折寒冰碎刺
 *                      + 手绘「澄岚公会·北林高危·魔兽出没」警示牌 + 2 盏覆雪锻铁引路灯 withLight:false
 *                      + 油布包裹的巡林手记书堆 H.createDetailedBookstack）
 *   - R6 次级微细节与幽林生态：可逆替换原场景低模五棱锥灌木为高精耐寒冰蕨与雪覆灌丛
 *       （H.createLayeredFoliageCluster），并铺设 snow / moss / stones / leaves 地表散落群
 *   - R8 2 处原著轻小说口吻 [E] 微交互（坐标严避既有 4 出口与 4 交互点，间距 >= 2.2m，位于 walkBounds 内）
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

function sampleTerrainY(wx, wz) {
  const gx = wx;
  const gz = wz + 6;
  const riverCx = 2.2 + Math.sin(gz * 0.13) * 0.65;
  const distRiver = Math.abs(gx - riverCx);
  let y = 0;
  if (distRiver < 4.5) {
    const t = Math.cos((distRiver / 4.5) * Math.PI * 0.5);
    y -= t * t * 0.74;
  }
  if (gz < -4.2) {
    const backH = Math.min(1, (-gz - 4.2) / 20);
    y += backH * backH * 2.6 + Math.sin(gx * 0.22 + gz * 0.18) * 0.28 * backH;
  } else if (gz > 4.2) {
    y += Math.min(0.6, (gz - 4.2) * 0.08) + Math.sin(gx * 0.35) * 0.1;
  }
  return y;
}

function sampleSurfaceY(wx, wz) {
  let y = sampleTerrainY(wx, wz);
  const onLeftTrail = wx >= -21.95 && wx <= -0.45 && wz >= -1.65 && wz <= 1.95;
  const onRightTrail = wx >= 5.25 && wx <= 23.75 && wz >= -1.4 && wz <= 2.0;
  if ((onLeftTrail || onRightTrail) && y < 0.02) y = 0.02;
  return y;
}

/** 断口雪松年轮截面 CanvasTexture（同心木轮 + 放射干裂 + 湿润树皮边 + 霜星） */
function createTreeRingTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(4117);

  ctx.fillStyle = '#261a12';
  ctx.fillRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;
  const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 118);
  bg.addColorStop(0.0, '#6e4a2f');
  bg.addColorStop(0.45, '#8c6240');
  bg.addColorStop(0.84, '#b88f64');
  bg.addColorStop(0.92, '#3a2618');
  bg.addColorStop(1.0, '#1e140e');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  // 年轮细圈
  for (let r = 10; r < 108; r += 5.5) {
    ctx.strokeStyle = r % 11 < 5.5 ? 'rgba(56, 34, 20, 0.56)' : 'rgba(84, 52, 30, 0.36)';
    ctx.lineWidth = 1.2 + rng() * 1.1;
    ctx.beginPath();
    for (let a = 0; a <= 48; a++) {
      const ang = (a / 48) * Math.PI * 2;
      const wob = Math.sin(ang * 3 + r * 0.2) * 2.4 + Math.cos(ang * 5) * 1.2;
      const px = cx + Math.cos(ang) * (r + wob);
      const py = cy + Math.sin(ang) * (r + wob);
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 放射状干裂纹与微霜苔斑
  ctx.strokeStyle = 'rgba(22, 14, 10, 0.72)';
  ctx.lineWidth = 2.2;
  for (let k = 0; k < 5; k++) {
    const ang = k * 1.24 + 0.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 8, cy + Math.sin(ang) * 8);
    ctx.lineTo(cx + Math.cos(ang) * (76 + rng() * 28), cy + Math.sin(ang) * (76 + rng() * 28));
    ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = rng() * Math.PI * 2;
    const rr = 82 + rng() * 34;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(42, 92, 72, 0.34)' : 'rgba(218, 238, 255, 0.32)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 4 + rng() * 8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 魔兽深陷爪印积雪土丘 CanvasTexture（白雪底 + 深青蓝冻雪兽爪沟壑） */
function createClawSnowMoundTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(7719);

  const bg = ctx.createRadialGradient(128, 128, 18, 128, 128, 130);
  bg.addColorStop(0, '#eef7ff');
  bg.addColorStop(0.65, '#d2e6f7');
  bg.addColorStop(1, '#9ab8d4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // 细雪肌理
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(120,164,205,0.16)';
    ctx.beginPath();
    ctx.arc(rng() * 256, rng() * 256, 2 + rng() * 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // 两枚深陷狼爪印与斜划爪沟
  function drawDeepPaw(px, py, rot, sc) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#335478';
    ctx.shadowColor = '#1e3a5f';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.ellipse(0, 14, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    const toes = [[-22, -10, -0.35], [-8, -22, -0.1], [8, -22, 0.1], [22, -10, 0.35]];
    for (let t = 0; t < toes.length; t++) {
      ctx.save();
      ctx.translate(toes[t][0], toes[t][1]);
      ctx.rotate(toes[t][2]);
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#182b44';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(-3, -24);
      ctx.lineTo(3, -24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#335478';
      ctx.restore();
    }
    ctx.restore();
  }

  drawDeepPaw(104, 132, -0.35, 1.05);
  drawDeepPaw(162, 108, -0.22, 0.88);

  // 冻土冰裂细痕
  ctx.strokeStyle = 'rgba(56, 130, 196, 0.45)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(64, 152);
  ctx.quadraticCurveTo(126, 128, 198, 92);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 澄岚公会「北林高危·魔兽出没」风化木质警示牌 CanvasTexture */
function createGuildWarningSignTex(THREE, tracker) {
  const c = makeSafeCanvas(512, 384);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(8842);

  // 风化深杉木板底纹
  const bg = ctx.createLinearGradient(0, 0, 0, 384);
  bg.addColorStop(0, '#3a291d');
  bg.addColorStop(0.5, '#2f2118');
  bg.addColorStop(1, '#231811');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 384);

  // 横向拼木缝与木纹
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = 'rgba(10, 6, 4, 0.55)';
    ctx.fillRect(0, i * 96, 512, 4);
  }
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 186, 0.04)' : 'rgba(12, 8, 5, 0.10)';
    ctx.fillRect(0, rng() * 384, 512, 3 + rng() * 4);
  }

  // 顶部积霜白边
  const frost = ctx.createLinearGradient(0, 0, 0, 44);
  frost.addColorStop(0, 'rgba(228, 244, 255, 0.42)');
  frost.addColorStop(1, 'rgba(228, 244, 255, 0)');
  ctx.fillStyle = frost;
  ctx.fillRect(0, 0, 512, 44);

  // 褪色赤金双边框
  ctx.strokeStyle = '#c84b4b';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, 480, 352);
  ctx.strokeStyle = '#dfb868';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(28, 28, 456, 328);

  // 顶部澄岚公会星盾徽记
  const cx = 256;
  const cy = 74;
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(cx - 24, cy - 22);
  ctx.lineTo(cx + 24, cy - 22);
  ctx.lineTo(cx + 22, cy + 4);
  ctx.quadraticCurveTo(cx + 16, cy + 24, cx, cy + 32);
  ctx.quadraticCurveTo(cx - 16, cy + 24, cx - 22, cy + 4);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.arc(cx, cy + 2, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 28px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('澄 岚 冒 险 者 公 会', 256, 134);

  ctx.fillStyle = '#fca5a5';
  ctx.font = 'bold 52px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('北林高危 · 魔兽出没', 256, 206);

  ctx.strokeStyle = 'rgba(229, 193, 107, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 248);
  ctx.lineTo(448, 248);
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '24px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('寒霜魔狼夜间沿北坡巡游 · 单行慎入', 256, 286);
  ctx.fillStyle = '#93c5fd';
  ctx.font = '20px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('※ 东行林隙魔素转暖，见灯柱勿离主径', 256, 326);

  // 右下角一道旧爪划痕增加猎场沧桑感
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(410, 290);
  ctx.lineTo(474, 344);
  ctx.moveTo(426, 282);
  ctx.lineTo(482, 328);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'northforest_props_layer';

  const rng = makeSeededRng(20260918);

  // 安全延迟事件队列（零定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共用 PBR 贴图引用（绝不送入 tracker.tex）
  const bumpBark = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const roughBark = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const bumpTapestry = (worldTex && worldTex.bumps && worldTex.bumps.tapestry) || null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 共用材质
  const barkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2f2219,
    bumpMap: bumpBark,
    bumpScale: 0.032,
    roughnessMap: roughBark,
    roughness: 0.90,
    metalness: 0.03,
  }));

  const hollowInnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x160f0b,
    roughness: 0.96,
    side: THREE.DoubleSide,
  }));

  const timberPostMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x422d1e,
    bumpMap: bumpBark,
    bumpScale: 0.022,
    roughnessMap: roughBark,
    roughness: 0.84,
    metalness: 0.04,
  }));

  const mossPadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x265442,
    roughness: 0.94,
    metalness: 0.02,
  }));

  const snowMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef7ff,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.45,
    clearcoatRoughness: 0.36,
  }));

  const iceShardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff5ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.42,
    roughness: 0.08,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.82,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2634,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.44,
    metalness: 0.84,
  }));

  const wornLeatherMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c3824,
    bumpMap: bumpTapestry,
    bumpScale: 0.014,
    roughness: 0.78,
    metalness: 0.06,
  }));

  const oilclothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4a48,
    bumpMap: bumpTapestry,
    bumpScale: 0.016,
    roughness: 0.66,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    roughness: 0.30,
    metalness: 0.86,
  }));

  const treeRingTex = createTreeRingTex(THREE, tracker);
  const treeRingMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: treeRingTex,
    bumpMap: bumpBark,
    bumpScale: 0.018,
    roughness: 0.82,
    metalness: 0.02,
  }));

  const maskedOriginals = [];
  const mushroomAnimators = [];
  const carvedLanterns = [];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  let rangerBookstack = null;

  /* ==========================================================================
   * 【零】可逆掩隐原场景低模五棱锥灌木（fernInst）与无柄半球蘑菇（shroomInst）
   *      并由下文高精车削发光蓝魔菌与多层耐寒冰蕨雪松灌丛全面替代（dispose 100% 恢复）
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj || !obj.isInstancedMesh || !obj.geometry) continue;
      const params = obj.geometry.parameters || {};
      const isLowPolyConeFern = obj.geometry.type === 'ConeGeometry' && params.radius <= 0.35;
      const isStemlessCapShroom = obj.geometry.type === 'SphereGeometry' && params.radius <= 0.2;
      if (isLowPolyConeFern || isStemlessCapShroom) {
        maskedOriginals.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 【一】R5 定制招牌物 ①：发光蓝色魔光菌簇群（LatheGeometry 精细车削伞盖 + 弯曲菌柄）
   *      全程零新增 PointLight，以冰青自发光脉冲 + glowDisc 地面魔光晕染营造奇幻幽林
   * ========================================================================== */
  const capProfileA = [
    new THREE.Vector2(0.002, 0.145),
    new THREE.Vector2(0.055, 0.138),
    new THREE.Vector2(0.118, 0.105),
    new THREE.Vector2(0.165, 0.052),
    new THREE.Vector2(0.182, 0.012),
    new THREE.Vector2(0.160, 0.0),
    new THREE.Vector2(0.088, 0.024),
    new THREE.Vector2(0.022, 0.018),
  ];
  const capProfileB = [
    new THREE.Vector2(0.002, 0.165),
    new THREE.Vector2(0.042, 0.155),
    new THREE.Vector2(0.088, 0.102),
    new THREE.Vector2(0.128, 0.036),
    new THREE.Vector2(0.136, 0.004),
    new THREE.Vector2(0.095, 0.022),
    new THREE.Vector2(0.018, 0.018),
  ];
  const shroomCapGeoA = tracker.geo(new THREE.LatheGeometry(capProfileA, 16));
  const shroomCapGeoB = tracker.geo(new THREE.LatheGeometry(capProfileB, 14));
  const gillRingGeo = tracker.geo(new THREE.CircleGeometry(0.148, 14));
  gillRingGeo.rotateX(Math.PI * 0.5);
  const glowPoolGeo = tracker.geo(new THREE.CircleGeometry(1.0, 22));
  glowPoolGeo.rotateX(-Math.PI * 0.5);

  const stalkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcbe8f6,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.42,
    roughness: 0.45,
    metalness: 0.04,
  }));

  function buildArcaneMushroomCluster({
    x,
    y,
    z,
    count = 6,
    scale = 1.0,
    spread = 0.52,
    tintHex = 0x38bdf8,
    capHex = 0xbae6fd,
    seed = 1,
    tag = 'wild',
    withGroundShadow = true,
  }) {
    const crng = makeSeededRng(seed * 313 + 7);
    const cg = new THREE.Group();
    const gy = typeof y === 'number' ? y : sampleSurfaceY(x, z);
    cg.position.set(x, gy, z);

    const capMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: capHex,
      emissive: new THREE.Color(tintHex),
      emissiveIntensity: 1.35,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    }));

    const gillMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xe0f7ff,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    }));

    // 菌丛底部阴湿苔垫
    if (withGroundShadow) {
      const mossMound = new THREE.Mesh(
        tracker.geo(new THREE.SphereGeometry(spread * 0.82, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        mossPadMat
      );
      mossMound.scale.set(1.15, 0.24, 1.05);
      cg.add(mossMound);
      cg.add(H.createContactShadowDecal(tracker, {
        width: spread * 2.35, depth: spread * 2.15, opacity: 0.40, y: 0.010, color: 0x0a1626,
      }));
    }

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + crng() * 0.6;
      const dist = i === 0 ? 0.04 : (0.14 + crng() * spread * 0.78);
      const bx = Math.cos(ang) * dist;
      const bz = Math.sin(ang) * dist;
      const sc = (i === 0 ? 1.18 : 0.62 + crng() * 0.65) * scale;
      const h = (0.24 + crng() * 0.34) * sc;
      const leanX = Math.cos(ang) * (0.06 + crng() * 0.08) * sc;
      const leanZ = Math.sin(ang) * (0.06 + crng() * 0.08) * sc;

      // 纤细有机弯曲菌柄（CatmullRomCurve3 + TubeGeometry）
      const stalkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 0.0, bz),
        new THREE.Vector3(bx + leanX * 0.45, h * 0.48, bz + leanZ * 0.45),
        new THREE.Vector3(bx + leanX, h, bz + leanZ),
      ]);
      const stalk = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(stalkCurve, 8, 0.022 * sc, 6, false)),
        stalkMat
      );
      cg.add(stalk);

      // 车削精制伞盖 + 发光菌褶底面
      const cap = new THREE.Mesh(i % 2 === 0 ? shroomCapGeoA : shroomCapGeoB, capMat);
      cap.position.set(bx + leanX, h - 0.015 * sc, bz + leanZ);
      cap.scale.setScalar(sc);
      cap.rotation.set(leanZ * 1.4, crng() * Math.PI * 2, -leanX * 1.4);
      cg.add(cap);

      const gill = new THREE.Mesh(gillRingGeo, gillMat);
      gill.position.set(bx + leanX, h - 0.004 * sc, bz + leanZ);
      gill.scale.setScalar(sc * (i % 2 === 0 ? 0.96 : 0.72));
      gill.rotation.set(leanZ * 1.4, 0, -leanX * 1.4);
      cg.add(gill);
    }

    // 地面柔和冰青魔光晕染碟（零 PointLight 开销）
    const glowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: tintHex,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glowPool = new THREE.Mesh(glowPoolGeo, glowMat);
    glowPool.scale.setScalar(spread * 2.25 * scale);
    glowPool.position.y = 0.020;
    cg.add(glowPool);

    mushroomAnimators.push({
      capMat,
      glowMat,
      baseIntensity: 1.35,
      baseOpacity: 0.34,
      phase: seed * 1.17,
      tag,
    });
    return cg;
  }

  // 6 处林间古树盘根与溪岸蓝色魔光菌主集群
  [
    { x: -3.65, z: -2.42, count: 7, scale: 1.10, spread: 0.56, seed: 11 },
    { x: -0.78, z: 1.88, count: 6, scale: 1.02, spread: 0.50, seed: 22, tag: 'log' },
    { x: 6.72, z: -2.36, count: 6, scale: 1.05, spread: 0.52, seed: 33 },
    { x: -8.45, z: -3.55, count: 7, scale: 1.08, spread: 0.58, seed: 44 },
    { x: -12.15, z: -2.55, count: 6, scale: 0.96, spread: 0.48, seed: 55 },
    { x: 11.85, z: -3.20, count: 6, scale: 1.04, spread: 0.52, tintHex: 0x22d3ee, capHex: 0xa5f3fc, seed: 66 },
  ].forEach((ms) => {
    group.add(buildArcaneMushroomCluster(ms));
  });

  /* ==========================================================================
   * 【二】R5 定制招牌物 ②：长满厚重青苔与积雪的倒木小景（x: -3.45, z: 1.92）
   *      空心巨松倒木 + 断口年轮截面 + 厚积雪苔藓层 + 寄生蓝魔菌 + 猎人铁皮提灯与旧行囊
   * ========================================================================== */
  const logBaseY = sampleSurfaceY(-3.45, 1.92);
  const fallenLogGroup = new THREE.Group();
  fallenLogGroup.name = 'northforest_fallen_log_vignette';
  fallenLogGroup.position.set(-3.45, logBaseY, 1.92);
  fallenLogGroup.rotation.y = 0.24;
  group.add(fallenLogGroup);

  // 倒木整体落地接触阴影
  fallenLogGroup.add(H.createContactShadowDecal(tracker, {
    width: 3.75, depth: 1.65, opacity: 0.50, y: 0.012, shape: 'oval', color: 0x091322,
  }));

  // 1. 断裂空心巨松倒木主干（外层粗糙树皮 + 内壁空腔 + 右端年轮横截面 + 左端劈裂木刺）
  const logLen = 3.15;
  const logOuter = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.36, 0.44, logLen, 14, 1, true)),
    barkMat
  );
  logOuter.rotation.z = Math.PI * 0.5;
  logOuter.position.set(0, 0.36, 0);
  logOuter.castShadow = true;
  logOuter.receiveShadow = true;
  fallenLogGroup.add(logOuter);

  const logHollow = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, logLen * 0.55, 12, 1, true)),
    hollowInnerMat
  );
  logHollow.rotation.z = Math.PI * 0.5;
  logHollow.position.set(-logLen * 0.23, 0.36, 0);
  fallenLogGroup.add(logHollow);

  // 东端锯切/断裂年轮截面圆盘
  const ringDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.36, 18)), treeRingMat);
  ringDisc.rotation.y = Math.PI * 0.5;
  ringDisc.position.set(logLen * 0.5, 0.36, 0);
  fallenLogGroup.add(ringDisc);

  // 西端断裂残木尖刺（5 块不规则断木瓣）
  for (let sp = 0; sp < 5; sp++) {
    const a = (sp / 5) * Math.PI * 2 + 0.3;
    const shard = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.11, 0.42 + (sp % 2) * 0.16, 4)),
      barkMat
    );
    shard.rotation.z = Math.PI * 0.5 + (sp % 2 === 0 ? 0.14 : -0.10);
    shard.position.set(-logLen * 0.5 - 0.12, 0.36 + Math.sin(a) * 0.30, Math.cos(a) * 0.30);
    fallenLogGroup.add(shard);
  }

  // 一截从倒木斜伸出的折断枯松枝
  const stubBranchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, 0.52, -0.16),
    new THREE.Vector3(-0.62, 0.96, -0.44),
    new THREE.Vector3(-0.96, 1.24, -0.58),
  ]);
  fallenLogGroup.add(new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(stubBranchCurve, 10, 0.085, 7, false)),
    barkMat
  ));

  // 2. 倒木顶部厚重积雪毯 + 阴湿青苔厚垫
  const logSnowSpine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.28, 0.68, 0.02),
    new THREE.Vector3(-0.35, 0.72, -0.02),
    new THREE.Vector3(0.55, 0.68, 0.03),
    new THREE.Vector3(1.36, 0.64, -0.01),
  ]);
  const logSnowMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(logSnowSpine, 14, 0.22, 8, false)),
    snowMat
  );
  logSnowMesh.scale.set(1.0, 0.46, 1.12);
  logSnowMesh.position.y = 0.38;
  fallenLogGroup.add(logSnowMesh);

  [[-0.78, 0.50, 0.24, 0.52], [0.18, 0.48, -0.26, 0.48], [0.88, 0.44, 0.22, 0.44]].forEach(([mx, my, mz, r]) => {
    const pad = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(r, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      mossPadMat
    );
    pad.scale.set(1.35, 0.42, 0.95);
    pad.position.set(mx, my, mz);
    fallenLogGroup.add(pad);
  });

  // 倒木旁伴生耐寒霜蕨苔丛
  const logMossFern = H.createLayeredFoliageCluster(tracker, {
    variant: 'bush',
    style: 'snowPine',
    width: 1.45,
    height: 0.72,
    depth: 1.05,
    layers: 6,
    swayAmp: 0.042,
    seed: 611,
    withShadow: false,
  });
  logMossFern.position.set(-0.92, 0.0, -0.46);
  fallenLogGroup.add(logMossFern);
  foliageItems.push(logMossFern);

  // 3. 寄生在倒木树皮上的 7 朵发光蓝色魔光菌（与微交互①共振脉冲）
  const logShrooms = buildArcaneMushroomCluster({
    x: -0.15,
    y: 0.64,
    z: 0.08,
    count: 7,
    scale: 0.94,
    spread: 0.44,
    tintHex: 0x38bdf8,
    capHex: 0xdff6ff,
    seed: 77,
    tag: 'log',
    withGroundShadow: false,
  });
  fallenLogGroup.add(logShrooms);

  // 4. 巡林猎人遗留的铁皮提灯与旧皮行囊（零 PointLight，微弱余烬暖光反衬蓝菌）
  const tinLantern = new THREE.Group();
  tinLantern.position.set(0.92, 0.70, 0.04);
  tinLantern.rotation.y = -0.45;
  const tinBase = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.105, 0.0),
      new THREE.Vector2(0.112, 0.045),
      new THREE.Vector2(0.088, 0.075),
    ], 10)),
    forgedIronMat
  );
  const tinEmberMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffedd5,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.85,
    roughness: 0.18,
    clearcoat: 0.75,
    transparent: true,
    opacity: 0.76,
  }));
  const tinGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.078, 0.072, 0.16, 8)), tinEmberMat);
  tinGlass.position.y = 0.155;
  const tinHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.115, 0.095, 8)), forgedIronMat);
  tinHood.position.y = 0.27;
  const tinBail = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.009, 6, 14, Math.PI)), forgedIronMat);
  tinBail.position.y = 0.25;
  tinBail.rotation.x = 0.42;
  tinLantern.add(tinBase, tinGlass, tinHood, tinBail);
  fallenLogGroup.add(tinLantern);

  // 靠在倒木前侧的旧皮行囊（主袋 + 搭盖 + 黄铜搭扣 + 卷起油布毛毯）
  const satchel = new THREE.Group();
  satchel.position.set(0.72, 0.0, 0.56);
  satchel.rotation.set(-0.22, -0.32, 0.08);
  const bagBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.34, 0.20)), wornLeatherMat);
  bagBody.position.y = 0.17;
  bagBody.castShadow = true;
  const bagFlap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.16, 0.22)), wornLeatherMat);
  bagFlap.position.set(0, 0.28, 0.02);
  bagFlap.rotation.x = 0.14;
  const buckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.065, 0.03)), brassMat);
  buckle.position.set(0, 0.21, 0.135);
  const bedroll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.48, 10)), oilclothMat);
  bedroll.rotation.z = Math.PI * 0.5;
  bedroll.position.set(0, 0.38, -0.02);
  satchel.add(bagBody, bagFlap, buckle, bedroll);
  satchel.add(H.createContactShadowDecal(tracker, { width: 0.72, depth: 0.56, opacity: 0.40, y: 0.012 }));
  fallenLogGroup.add(satchel);

  // 倒木交互触发时升腾的 24 颗微光蓝菌孢子（预分配 InstancedMesh，零每帧 GC）
  const logSporeCount = 24;
  const logSporeGeo = tracker.geo(new THREE.SphereGeometry(0.034, 6, 6));
  const logSporeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const logSporeInst = new THREE.InstancedMesh(logSporeGeo, logSporeMat, logSporeCount);
  const logSporeData = [];
  for (let i = 0; i < logSporeCount; i++) {
    logSporeData.push({
      ox: (rng() - 0.5) * 1.45,
      oz: (rng() - 0.5) * 0.85,
      ang: rng() * Math.PI * 2,
      spd: 0.55 + rng() * 0.85,
      phase: rng() * Math.PI * 2,
    });
  }
  logSporeInst.position.set(-3.25, logBaseY + 0.52, 1.92);
  logSporeInst.visible = false;
  group.add(logSporeInst);

  /* ==========================================================================
   * 【三】R5 定制招牌物 ③：林间魔兽踪迹雪堆 + 澄岚公会警戒木桩 + 2 盏覆雪引路灯 + 油布巡林手记
   * ========================================================================== */
  const clawSnowTex = createClawSnowMoundTex(THREE, tracker);
  const clawSnowMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: clawSnowTex,
    roughness: 0.46,
    metalness: 0.02,
    clearcoat: 0.42,
    clearcoatRoughness: 0.36,
  }));

  function buildMonsterTrackSnowMound(x, z, ry, seed) {
    const mrng = makeSeededRng(seed * 271);
    const gy = sampleSurfaceY(x, z);
    const mg = new THREE.Group();
    mg.position.set(x, gy, z);
    mg.rotation.y = ry;

    const moundGeo = tracker.geo(new THREE.SphereGeometry(0.86, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));
    moundGeo.scale(1.26, 0.36, 0.94);
    const mound = new THREE.Mesh(moundGeo, clawSnowMat);
    mound.receiveShadow = true;
    mg.add(mound);

    // 5 枚崩断斜插在雪堆中的寒冰碎刺（呼应寒霜魔狼领地争斗）
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2 + 0.4;
      const r = 0.22 + mrng() * 0.38;
      const shLen = 0.24 + mrng() * 0.30;
      const shard = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.055 + mrng() * 0.03, shLen, 5)), iceShardMat);
      shard.position.set(Math.cos(a) * r, 0.14 + shLen * 0.32, Math.sin(a) * r);
      shard.rotation.set((mrng() - 0.5) * 0.65, mrng() * Math.PI, (mrng() - 0.5) * 0.65);
      mg.add(shard);
    }

    mg.add(H.createContactShadowDecal(tracker, {
      width: 2.35, depth: 1.85, opacity: 0.42, y: 0.012, color: 0x0b1628,
    }));
    group.add(mg);
    return mg;
  }

  // 主魔兽爪痕雪堆（紧邻倒木东侧，位于 props / hero 镜头焦点内）+ 东侧警示桩旁伴生雪堆
  buildMonsterTrackSnowMound(-1.92, 1.80, -0.32, 81);
  buildMonsterTrackSnowMound(7.38, 1.82, 0.28, 82);

  // 澄岚公会「北林高危·魔兽出没」木质警示桩 + 巡林木桩书堆（x: 8.35, z: 1.82）
  const guildPostY = sampleSurfaceY(8.35, 1.82);
  const guildPostGroup = new THREE.Group();
  guildPostGroup.name = 'northforest_guild_warning_post';
  guildPostGroup.position.set(8.35, guildPostY, 1.82);
  guildPostGroup.rotation.y = -0.26;
  group.add(guildPostGroup);

  guildPostGroup.add(H.createContactShadowDecal(tracker, {
    width: 2.25, depth: 1.38, opacity: 0.46, y: 0.012, shape: 'rect', color: 0x0a1424,
  }));

  // 双粗杉木立桩 + 底部石块配重
  [-0.58, 0.58].forEach((px) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.088, 2.05, 8)), timberPostMat);
    post.position.set(px, 1.00, 0);
    post.castShadow = true;
    const ironBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.074, 0.074, 0.08, 8)), forgedIronMat);
    ironBand.position.set(px, 1.62, 0);
    guildPostGroup.add(post, ironBand);
  });

  // 手绘警示木牌与挡雪小坡檐
  const warnTex = createGuildWarningSignTex(THREE, tracker);
  const signBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.96, 0.075)), timberPostMat);
  signBoard.position.set(0, 1.32, 0);
  signBoard.castShadow = true;
  const signFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.26, 0.88)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: warnTex, roughness: 0.74, metalness: 0.04 }))
  );
  signFace.position.set(0, 1.32, 0.042);
  const signFaceBack = signFace.clone();
  signFaceBack.rotation.y = Math.PI;
  signFaceBack.position.z = -0.042;
  guildPostGroup.add(signBoard, signFace, signFaceBack);

  // 警示牌顶小木檐与覆雪
  const roofL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.065, 0.44)), timberPostMat);
  roofL.position.set(0, 1.96, 0.14);
  roofL.rotation.x = 0.42;
  const roofR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.065, 0.44)), timberPostMat);
  roofR.position.set(0, 1.96, -0.14);
  roofR.rotation.x = -0.42;
  const roofSnow = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.52, 0.08, 0.56)),
    snowMat
  );
  roofSnow.position.set(0, 2.04, 0);
  guildPostGroup.add(roofL, roofR, roofSnow);

  // 警示木桩右旁：油布包裹的宽大杉木桩几 + 巡林猎人手记小堆（H.createDetailedBookstack）
  const notesStump = new THREE.Group();
  notesStump.position.set(0.86, 0, -0.26);
  const stumpBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.44, 0.54, 10)), barkMat);
  stumpBody.position.y = 0.27;
  stumpBody.castShadow = true;
  const stumpTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.355, 14)), treeRingMat);
  stumpTop.rotation.x = -Math.PI * 0.5;
  stumpTop.position.y = 0.542;
  // 半掩树桩的防水油布
  const tarp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.37, 0.40, 0.22, 10, 1, true, 0, Math.PI * 1.15)), oilclothMat);
  tarp.position.y = 0.44;
  notesStump.add(stumpBody, stumpTop, tarp);
  notesStump.add(H.createContactShadowDecal(tracker, { width: 1.05, depth: 1.05, opacity: 0.42, y: 0.012 }));

  rangerBookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.76,
    seed: 53,
    withShadow: false,
  });
  rangerBookstack.position.set(-0.08, 0.545, 0.02);
  rangerBookstack.rotation.y = 0.35;
  notesStump.add(rangerBookstack);
  guildPostGroup.add(notesStump);

  // 2 盏低矮覆雪锻铁古林引路灯（H.createCarvedLanternPost, withLight: false 零新增 PointLight!）
  const guideLanternSpecs = [
    { x: -4.95, z: 1.64, ry: -0.38, height: 2.15, color: 0xffc978, tag: 'west' },
    { x: 9.62, z: 1.56, ry: Math.PI + 0.34, height: 2.20, color: 0xffc978, tag: 'east' },
  ];
  const hoodSnowGeo = tracker.geo(new THREE.SphereGeometry(0.22, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5));
  hoodSnowGeo.scale(1.15, 0.45, 1.15);

  guideLanternSpecs.forEach((ls, idx) => {
    const gy = sampleSurfaceY(ls.x, ls.z);
    const post = H.createCarvedLanternPost(tracker, {
      height: ls.height,
      style: 'curved',
      color: ls.color,
      ironColor: 0x1e2633,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 0.96,
    });
    post.position.set(ls.x, gy, ls.z);
    post.rotation.y = ls.ry;

    // 灯顶添一撮蓬松小雪帽
    const sCap = new THREE.Mesh(hoodSnowGeo, snowMat);
    sCap.position.set(0.68, ls.height + 0.48, 0);
    post.add(sCap);
    group.add(post);

    // 地面暖琥珀雪面反光池（冷蓝幽林中的温暖点睛，零 PointLight）
    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: ls.color,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(glowPoolGeo, pMat);
    pool.scale.setScalar(1.32);
    pool.position.set(ls.x + Math.cos(ls.ry) * 0.56, gy + 0.020, ls.z - Math.sin(ls.ry) * 0.56);
    group.add(pool);

    carvedLanterns.push({ post, poolMat: pMat, phase: idx * 1.65, tag: ls.tag });
  });

  /* ==========================================================================
   * 【四】R6 次级微细节与幽林生态（耐寒冰蕨雪覆灌丛 + snow/moss/stones/leaves 散落群）
   * ========================================================================== */
  const woodlandFoliageSpecs = [
    { x: -13.9, z: -2.9, variant: 'bush', style: 'snowPine', w: 1.85, h: 1.05, d: 1.35, seed: 801 },
    { x: -9.8, z: -3.2, variant: 'flowerbed', style: 'frostBloom', w: 1.55, h: 0.72, d: 1.05, seed: 802 },
    { x: -5.4, z: -3.0, variant: 'bush', style: 'snowPine', w: 1.65, h: 0.96, d: 1.20, seed: 803 },
    { x: -4.8, z: 2.35, variant: 'flowerbed', style: 'frostBloom', w: 1.48, h: 0.68, d: 0.95, seed: 804 },
    { x: -0.6, z: 2.45, variant: 'bush', style: 'snowPine', w: 1.60, h: 0.90, d: 1.15, seed: 805 },
    { x: 6.4, z: 2.30, variant: 'flowerbed', style: 'frostBloom', w: 1.52, h: 0.70, d: 0.96, seed: 806 },
    { x: 10.6, z: -3.1, variant: 'bush', style: 'snowPine', w: 1.92, h: 1.08, d: 1.40, seed: 807 },
    { x: 14.8, z: 2.25, variant: 'flowerbed', style: 'frostBloom', w: 1.65, h: 0.74, d: 1.05, seed: 808 },
  ];
  woodlandFoliageSpecs.forEach((fs) => {
    const gy = Math.max(0, sampleTerrainY(fs.x, fs.z));
    const cl = H.createLayeredFoliageCluster(tracker, {
      variant: fs.variant,
      style: fs.style,
      width: fs.w,
      height: fs.h,
      depth: fs.d,
      layers: 6,
      swayAmp: 0.044,
      seed: fs.seed,
      withShadow: true,
    });
    cl.position.set(fs.x, gy - 0.02, fs.z);
    group.add(cl);
    foliageItems.push(cl);
  });

  // 林间地面自然散落物：蓬松雪块、阴湿林苔、覆霜溪石、冷色调落针枯叶
  const scatterSpecs = [
    // 蓬松积雪块（沿林径边沿、倒木、爪痕碑与警戒桩铺展）
    { x: -10.4, z: -2.9, opts: { type: 'snow', count: 16, width: 6.4, depth: 1.6, scale: 0.92, seed: 901 } },
    { x: -3.2, z: 2.35, opts: { type: 'snow', count: 16, width: 5.2, depth: 1.4, scale: 0.88, seed: 902 } },
    { x: 8.6, z: 2.25, opts: { type: 'snow', count: 16, width: 5.0, depth: 1.4, scale: 0.88, seed: 903 } },
    // 阴湿林苔（紧贴古树盘根、倒木周边与溪桥桥墩）
    { x: -3.4, z: -2.4, opts: { type: 'moss', count: 22, width: 4.4, depth: 1.6, scale: 0.95, color: 0x265644, seed: 911 } },
    { x: -2.9, z: 1.9, opts: { type: 'moss', count: 20, width: 4.2, depth: 1.5, scale: 0.92, color: 0x245242, seed: 912 } },
    { x: 7.4, z: -2.5, opts: { type: 'moss', count: 20, width: 4.4, depth: 1.6, scale: 0.94, color: 0x295a46, seed: 913 } },
    // 覆霜溪石与林径碎砾
    { x: -1.4, z: 1.85, opts: { type: 'stones', count: 24, width: 3.4, depth: 1.6, scale: 0.86, color: 0x6d8299, seed: 921 } },
    { x: 6.2, z: 1.65, opts: { type: 'stones', count: 24, width: 3.4, depth: 1.6, scale: 0.86, color: 0x6d8299, seed: 922 } },
    { x: -7.2, z: -3.2, opts: { type: 'stones', count: 22, width: 5.2, depth: 1.4, scale: 0.84, color: 0x64788d, seed: 923 } },
    // 冷冬风吹落叶与枯松针（压低暖度，自然融入寒林）
    { x: -6.2, z: 1.25, opts: { type: 'leaves', count: 20, width: 6.8, depth: 1.4, scale: 0.82, color: 0x8d8272, seed: 931 } },
    { x: 10.6, z: 1.10, opts: { type: 'leaves', count: 20, width: 6.4, depth: 1.4, scale: 0.82, color: 0x878074, seed: 932 } },
  ];
  scatterSpecs.forEach((sc) => {
    const gy = Math.max(-0.04, sampleSurfaceY(sc.x, sc.z));
    const cl = H.createGroundScatterCluster(tracker, sc.opts);
    cl.position.set(sc.x, gy, sc.z);
    group.add(cl);
    scatterClusters.push(cl);
  });

  /* ==========================================================================
   * 【五】R8 原著剧情 [E] 微交互（2 处，坐标严避既有 4 出口与 4 交互点，间距 >= 2.66m）
   *   1. northforest_log_spores  @ (-2.85, 0.95) r = 1.85（距寒雾草(-1.6,-1.4)=2.66m）
   *   2. northforest_guild_notes @ ( 8.35, 0.78) r = 1.85（距狼踪(5.8,-1.2)=3.23m）
   * ========================================================================== */
  const fxState = {
    logBurstTimer: 0,
    logBurstTotal: 4.4,
    logDialogIdx: 0,

    notesBurstTimer: 0,
    notesBurstTotal: 4.0,
    notesDialogIdx: 0,
  };

  const logSporeLines = [
    '倒木背阴面长满了一簇簇幽蓝色的魔光菌，菌褶里渗着极淡的冰系魔素。这种菌类只会在寒霜魔兽常年歇脚、魔素淤积的腐木上成片冒出来。',
    '雪堆里的爪印很深，边缘还插着几片崩断的寒冰碎刺——像是魔狼领地争斗时蹭掉的。冰刺断口尚且锋利，融水还没把印子糊掉。',
    '倒木旁落着一盏早熄透的铁皮提灯和旧皮囊，扣带被霜雪冻得发硬。多半是哪位澄岚猎人撤离时来不及收拾，回头顺路交给公会前台吧。',
    '指尖离菌伞两寸就能感到一丝凉意。菌丝的荧光在雾里忽明忽暗，倒正好给夜间走这条雾径的人留了半截路标。',
  ];

  const guildNotesLines = [
    '木桩上的警示牌写着「北林高危·魔兽出没」，漆面被风雪剥得发白。油布底下压着几册巡林笔记，纸角虽然受潮，字迹倒还算工整。',
    '翻到最近一页的巡林记录：「霜月以来，溪桥以东狼踪渐稀，反倒是再往东去的萤光林隙夜间魔素格外温和，偶见萤尾羊群下坡饮水。」',
    '笔记夹页里画着一张简略的林间草图，在古松溪桥西岸标了个小圈，旁注写着「寒雾草多生于巨根背风处，切忌连根拔除」。',
    '把油布重新按原样折好压在木桩旁。提灯还亮着一点暖光，等下一班巡林的冒险者路过，大概也能借这点光喘口气。',
  ];

  function addPropMarker(x, z, color) {
    const gy = sampleSurfaceY(x, z);
    const mk = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false });
    mk.group.position.set(x, gy + 0.015, z);
    group.add(mk.group);
    interactMarkers.push(mk);
  }
  addPropMarker(-2.85, 0.95, 0x38bdf8);
  addPropMarker(8.35, 0.78, 0xfbbf24);

  const interactables = [
    {
      id: 'northforest_log_spores',
      label: '查验倒木魔光菌与雪堆兽痕',
      prompt: '按 [E] 俯身查验倒木上的蓝光魔菌与雪堆爪痕',
      x: -2.85,
      z: 0.95,
      radius: 1.85,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.logBurstTimer = fxState.logBurstTotal;
        logSporeInst.visible = true;
        playSfx('crystal');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({
          color: 0x38bdf8,
          intensity: 4.5,
          x: -3.10,
          y: 1.35,
          z: 1.85,
        });
        const msg = logSporeLines[fxState.logDialogIdx % logSporeLines.length];
        fxState.logDialogIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'northforest_guild_notes',
      label: '翻看公会警戒桩与巡林手记',
      prompt: '按 [E] 翻看油布包裹的澄岚公会北林巡林手记',
      x: 8.35,
      z: 0.78,
      radius: 1.85,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.notesBurstTimer = fxState.notesBurstTotal;
        playSfx('paper');
        scheduleEvent(0.26, () => playSfx('chime'));
        triggerAtmospherePulse({
          color: 0xfde68a,
          intensity: 3.9,
          x: 8.45,
          y: 1.55,
          z: 1.72,
        });
        const msg = guildNotesLines[fxState.notesDialogIdx % guildNotesLines.length];
        fxState.notesDialogIdx++;
        notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 【六】实时动态更新循环 update(dt, elapsed, env)（全程零每帧 GC）与 dispose()
   * ========================================================================== */
  const dummy = new THREE.Object3D();
  const flutterEnv = { windStrength: 0.55 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.25;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor ?? 1.0;
    const fog = safeEnv.fogDensity ?? 0.85;

    // 1. 延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互共鸣强度衰减
    let logBoost = 0;
    if (fxState.logBurstTimer > 0) {
      fxState.logBurstTimer = Math.max(0, fxState.logBurstTimer - safeDt);
      const t = 1 - fxState.logBurstTimer / fxState.logBurstTotal;
      logBoost = Math.sin(t * Math.PI);
      logSporeMat.opacity = logBoost * 0.90;
      for (let i = 0; i < logSporeCount; i++) {
        const sd = logSporeData[i];
        const a = sd.ang + elapsed * 1.4;
        dummy.position.set(
          sd.ox + Math.cos(a) * (0.14 + t * 0.45),
          t * 1.95 * sd.spd,
          sd.oz + Math.sin(a) * (0.12 + t * 0.35)
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar((1 - t * 0.48) * (0.72 + 0.35 * Math.sin(elapsed * 5.2 + sd.phase)));
        dummy.updateMatrix();
        logSporeInst.setMatrixAt(i, dummy.matrix);
      }
      logSporeInst.instanceMatrix.needsUpdate = true;
      if (fxState.logBurstTimer <= 0) logSporeInst.visible = false;
    }

    let notesBoost = 0;
    if (fxState.notesBurstTimer > 0) {
      fxState.notesBurstTimer = Math.max(0, fxState.notesBurstTimer - safeDt);
      notesBoost = Math.sin((1 - fxState.notesBurstTimer / fxState.notesBurstTotal) * Math.PI);
    }

    // 3. 发光蓝色魔光菌缓慢呼吸发光与地面魔光晕染
    const nightBoost = 0.65 + night * 0.60 + dusk * 0.25 + fog * 0.16;
    for (let i = 0; i < mushroomAnimators.length; i++) {
      const m = mushroomAnimators[i];
      const tagBoost = m.tag === 'log' ? logBoost : 0;
      const breath = 0.80 + 0.20 * Math.sin(elapsed * 1.85 + m.phase);
      m.capMat.emissiveIntensity = (m.baseIntensity * nightBoost + tagBoost * 1.45) * breath;
      m.glowMat.opacity = Math.min(0.68, (m.baseOpacity * (0.78 + night * 0.35) + tagBoost * 0.24) * breath);
    }

    // 4. 倒木铁皮提灯微弱余烬与碎冰微光
    tinEmberMat.emissiveIntensity = 0.55 + 0.28 * Math.sin(elapsed * 3.6) + logBoost * 0.65;
    iceShardMat.emissiveIntensity = 0.28 + night * 0.24 + logBoost * 0.72 + Math.sin(elapsed * 2.4) * 0.08;

    // 5. 2 盏覆雪锻铁古林引路灯烛焰呼吸
    const warmLv = 0.34 + dusk * 0.66 + night * 1.02 + fog * 0.30;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const boost = cl.tag === 'east' ? notesBoost : logBoost * 0.6;
      cl.post.setForcedOn(boost > 0.12);
      cl.post.update(elapsed, safeEnv);
      const flick = 0.88 + 0.12 * Math.sin(elapsed * 4.7 + cl.phase);
      cl.poolMat.opacity = Math.min(0.56, (0.12 + warmLv * 0.15 + boost * 0.18) * flick);
    }

    // 6. 巡林手记书签微动、耐寒冰蕨与地面落叶林风呼吸（零每帧对象分配）
    if (rangerBookstack) rangerBookstack.update(elapsed);
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnv.windStrength = notesBoost > 0.05 || logBoost > 0.05 ? Math.max(wind, 0.58) : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }

    // 7. 微交互地面微光指引标
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    for (let i = 0; i < maskedOriginals.length; i++) {
      try {
        maskedOriginals[i].obj.visible = maskedOriginals[i].prevVisible;
      } catch (_) {}
    }
    maskedOriginals.length = 0;
    mushroomAnimators.length = 0;
    carvedLanterns.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    if (group.parent) group.parent.remove(group);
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
