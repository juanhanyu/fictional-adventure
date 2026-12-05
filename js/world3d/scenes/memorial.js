/**
 * memorial.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 场景：圣阿斯拉 · 毕业生纪念林（id: 'memorial'）
 *
 * 美术定位：对标并升华《西境幽邃森径与草甸》HD-2D 电影级光影质感
 * 五阶段打磨：精制 -> 再精细化 -> 高质量化 -> 创意化 -> 检查（含 1920×1080 视觉精修与 V3 细节升级：C 位三姐妹并肩之树全面替换为多层交叉 Alpha 镂空手绘碎叶卡片簇并增补分叉主枝与柔和垂光丝带，默认晴朗黄昏清透萤火、移开前景遮腿石灯、压降局部过曝强雾保铭牌石碑文字清晰、重构左石碑—中并肩之树—右萤火池木桥三段式黄金构图）
 */

export const SCENE_META = {
  id: 'memorial',
  defaultTime: 'dusk',
  defaultWeather: 'clear',
  walkBounds: { minX: -18, maxX: 18, minZ: -2.8, maxZ: 3.0 },
  camera: { height: 5.0, dist: 16.6, fov: 40, lookY: 2.35, minX: -12, maxX: 12 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['并肩的树·三姐妹铭牌祈愿', '林池汀步石·水波萤灯'],
};

const POND_CENTER_X = 7.1;
const TREE_CENTER_X = -2.0;

/* ============================================================================
 * 确定性伪随机数与小径曲线工具
 * ============================================================================ */
function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 蜿蜒青石林径中心 Z 坐标 */
function pathCenterZ(x) {
  if (x < -12.5) {
    // 左侧平滑过渡到中间交汇点
    const t = Math.min(1, Math.max(0, (-12.5 - x) / 4.8));
    return 0.12 * (1 - t);
  }
  if (x > 3.5 && x < 10.7) {
    // 桥段平稳归中（同步新池心 POND_CENTER_X = 7.1）
    const mid = (x - POND_CENTER_X) / 3.6;
    const blend = Math.max(0, 1 - mid * mid);
    return (Math.sin(x * 0.16) * 0.62 + 0.12) * (1 - blend);
  }
  return Math.sin(x * 0.16) * 0.62 + 0.12;
}

/** 判断某点是否位于林池水域范围内（含平滑葫芦形边界） */
function isInPond(x, z, pad = 0) {
  const dx1 = (x - (POND_CENTER_X - 0.1)) / (4.15 + pad);
  const dz1 = (z + 0.75) / (4.35 + pad);
  const dx2 = (x - (POND_CENTER_X + 1.9)) / (3.05 + pad);
  const dz2 = (z - 1.35) / (2.65 + pad);
  const dx3 = (x - (POND_CENTER_X - 1.8)) / (2.7 + pad);
  const dz3 = (z + 2.45) / (2.4 + pad);
  return (dx1 * dx1 + dz1 * dz1 < 1.0)
    || (dx2 * dx2 + dz2 * dz2 < 1.0)
    || (dx3 * dx3 + dz3 * dz3 < 1.0);
}

/** 判断某点是否应避开野花草海（青石路径、三姐妹纪念树前坪、林池、拱门门槛） */
function shouldExcludeMeadow(x, z) {
  // 主青石小径
  const pz = pathCenterZ(x);
  if (Math.abs(z - pz) < 1.32) return true;
  // 左侧双支路（花坊 z=-1.4 与 训练场 z=1.5）
  if (x < -12.2) {
    const t = Math.min(1, (-12.2 - x) / 5.0);
    const zTop = 0.12 * (1 - t) + (-1.4) * t;
    const zBot = 0.12 * (1 - t) + 1.5 * t;
    if (Math.abs(z - zTop) < 1.05 || Math.abs(z - zBot) < 1.05) return true;
  }
  // 三姐妹纪念树前石坪
  if (Math.hypot(x - TREE_CENTER_X, (z + 2.0) * 1.1) < 2.45) return true;
  // 毕业生石碑与古木路标前空地
  if (Math.hypot(x + 8.7, z + 1.3) < 1.85) return true;
  if (Math.hypot(x + 10.0, z + 1.4) < 1.45) return true;
  // 林池水域及近岸湿石带
  if (isInPond(x, z, 0.45)) return true;
  return false;
}

/* ============================================================================
 * 专属高精 Canvas 程序化贴图生成器
 * ============================================================================ */
function makeCanvasTex(THREE, tracker, w, h, drawFn, { repeat = false, rx = 1, ry = 1 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/* ============================================================================
 * 安全 PBR 通道辅助与精雕石木/自然几何工厂（零锐角低模石、零圆锥远山）
 * ============================================================================ */
function cloneOptRepeatTex(THREE, tracker, baseTex, rx = 1, ry = 1) {
  if (!baseTex) return null;
  const t = baseTex.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return tracker.tex(t);
}

function resolvePbrNormal(THREE, tracker, worldTex, baseTex, key, rx = 1, ry = 1) {
  const raw = baseTex?.userData?.normalMap || worldTex?.normals?.[key] || null;
  return raw ? cloneOptRepeatTex(THREE, tracker, raw, rx, ry) : null;
}

function resolvePbrRough(THREE, tracker, worldTex, baseTex, key, rx = 1, ry = 1) {
  const raw = baseTex?.userData?.roughnessMap || worldTex?.roughness?.[key] || null;
  return raw ? cloneOptRepeatTex(THREE, tracker, raw, rx, ry) : null;
}

function createBeveledStoneBoxGeo(THREE, tracker, w, h, d, bevel = 0.036) {
  const b = Math.min(bevel, Math.min(w, h, d) * 0.28);
  const iw = Math.max(0.03, w - b * 2);
  const ih = Math.max(0.03, h - b * 2);
  const id = Math.max(0.03, d - b * 2);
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

function createOctagonalPlinthGeo(THREE, tracker, radius, height, bevel = 0.04) {
  // 倒角八角大理石坛阶（ExtrudeGeometry 沿 Y 轴竖放，原点于底面中央）
  const b = Math.min(bevel, height * 0.35, radius * 0.12);
  const r = Math.max(0.12, radius - b);
  const sh = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) sh.moveTo(x, y);
    else sh.lineTo(x, y);
  }
  sh.closePath();
  const depth = Math.max(0.04, height - b * 2);
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 2,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, b, 0);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function createGothicPointedArchGeo(THREE, tracker, span, springH, apexH, frameW, depth) {
  // 倒角精雕哥特尖拱（ExtrudeGeometry，原点于底面中央）
  const ih = Math.max(0.32, span * 0.5);
  const oh = ih + frameW;
  const outerApex = Math.max(springH + 0.45, apexH);
  const innerApex = Math.max(springH + 0.24, outerApex - frameW * 1.15);
  const oRise = outerApex - springH;
  const iRise = innerApex - springH;

  const sh = new THREE.Shape();
  sh.moveTo(-oh, 0);
  sh.lineTo(-oh, springH);
  sh.quadraticCurveTo(-oh, springH + oRise * 0.62, 0, outerApex);
  sh.quadraticCurveTo(oh, springH + oRise * 0.62, oh, springH);
  sh.lineTo(oh, 0);
  sh.lineTo(ih, 0);
  sh.lineTo(ih, springH);
  sh.quadraticCurveTo(ih, springH + iRise * 0.62, 0, innerApex);
  sh.quadraticCurveTo(-ih, springH + iRise * 0.62, -ih, springH);
  sh.lineTo(-ih, 0);
  sh.closePath();

  const b = Math.min(0.032, depth * 0.2);
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: Math.max(0.08, depth - b * 2),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.translate(0, 0, -(depth - b * 2) * 0.5);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function createSculptedLaurelLeafGeo(THREE, tracker, w = 0.075, h = 0.16) {
  // 浮雕月桂叶弯曲刀形叶片（用于铜铭牌月桂浮雕与石雕花环）
  const g = new THREE.PlaneGeometry(w, h, 2, 4);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + h * 0.5) / h));
    const prof = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const nx = x * prof * 1.15;
    const ny = t * h;
    const nz = Math.sin(t * Math.PI) * 0.024 - Math.abs(nx) * 0.18;
    pos.setXYZ(i, nx, ny, nz);
  }
  g.computeVertexNormals();
  return tracker.geo(g);
}

function createCarvedStoneRosetteGeo(THREE, tracker) {
  // 石雕六瓣蔷薇花朵浮雕（用于哥特碑亭石雕花环）
  const pBase = new THREE.PlaneGeometry(0.072, 0.092, 2, 3);
  const pp = pBase.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i);
    const y = pp.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.046) / 0.092));
    const w = Math.sin(Math.pow(t, 0.65) * Math.PI);
    pp.setXYZ(i, x * w * 1.18, t * 0.092, Math.sin(t * Math.PI) * 0.018 + Math.abs(x) * 0.22);
  }
  pBase.computeVertexNormals();

  const srcPos = pBase.attributes.position;
  const srcNorm = pBase.attributes.normal;
  const srcIdx = pBase.index;
  const petals = 6;
  const vCount = srcPos.count;
  const outPos = new Float32Array(vCount * petals * 3);
  const outNorm = new Float32Array(vCount * petals * 3);
  const outIdx = [];
  const dummy = new THREE.Object3D();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nMat = new THREE.Matrix3();

  for (let k = 0; k < petals; k++) {
    const a = (k / petals) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 0.014, Math.sin(a) * 0.014, 0);
    dummy.rotation.set(0.32, 0, a - Math.PI * 0.5);
    dummy.scale.setScalar(1.0);
    dummy.updateMatrix();
    nMat.getNormalMatrix(dummy.matrix);
    const off = k * vCount;
    for (let i = 0; i < vCount; i++) {
      v.fromBufferAttribute(srcPos, i).applyMatrix4(dummy.matrix);
      outPos[(off + i) * 3] = v.x;
      outPos[(off + i) * 3 + 1] = v.y;
      outPos[(off + i) * 3 + 2] = v.z;
      n.fromBufferAttribute(srcNorm, i).applyMatrix3(nMat);
      if (n.lengthSq() > 1e-8) n.normalize(); else n.set(0, 0, 1);
      outNorm[(off + i) * 3] = n.x;
      outNorm[(off + i) * 3 + 1] = n.y;
      outNorm[(off + i) * 3 + 2] = n.z;
    }
    if (srcIdx) {
      for (let j = 0; j < srcIdx.count; j++) outIdx.push(srcIdx.getX(j) + off);
    } else {
      for (let j = 0; j < vCount; j++) outIdx.push(j + off);
    }
  }
  pBase.dispose();
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3));
  merged.setIndex(outIdx);
  return tracker.geo(merged);
}

function createSmoothRiverBoulderGeo(THREE, tracker, seed = 1) {
  // 高细分圆润水蚀溪石（IcosahedronGeometry detail=3 平滑有机位移 + 微平底座，彻底消灭锋利棱角低模石！）
  const geo = new THREE.IcosahedronGeometry(0.28, 3);
  const pos = geo.attributes.position;
  const p = new THREE.Vector3();
  const s1 = seed * 1.73;
  const s2 = seed * 3.17;
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const len = Math.max(0.001, p.length());
    const nx = p.x / len;
    const ny = p.y / len;
    const nz = p.z / len;
    // 温和低频水蚀圆润起伏（零尖刺！）
    const disp = 1.0
      + Math.sin(nx * 2.8 + s1) * Math.cos(nz * 2.6 - s2) * 0.14
      + Math.sin((nx + ny) * 4.2 + s2) * 0.065
      + Math.cos((nz - ny) * 3.4 - s1) * 0.055;
    p.multiplyScalar(disp);
    // 底部柔和压平以便自然嵌入草土与岸泥
    if (p.y < 0) p.y *= 0.52;
    else p.y *= 0.84;
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function createOrganicFlagstoneGeo(THREE, tracker, variant = 0) {
  // 有机倒角林间青石板（平滑圆润不规则多边形 ExtrudeGeometry，彻底替代生硬七棱圆柱！）
  const pts = variant === 0
    ? [[-0.64, -0.34], [-0.22, -0.58], [0.46, -0.48], [0.72, -0.06], [0.52, 0.48], [-0.08, 0.56], [-0.58, 0.32]]
    : [[-0.58, -0.42], [0.12, -0.56], [0.64, -0.28], [0.62, 0.34], [0.10, 0.54], [-0.48, 0.44], [-0.68, 0.04]];
  const sh = new THREE.Shape();
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const pPrev = pts[(i - 1 + n) % n];
    const pCurr = pts[i];
    const pNext = pts[(i + 1) % n];
    const ax = (pPrev[0] + pCurr[0]) * 0.5;
    const ay = (pPrev[1] + pCurr[1]) * 0.5;
    const bx = (pCurr[0] + pNext[0]) * 0.5;
    const by = (pCurr[1] + pNext[1]) * 0.5;
    if (i === 0) sh.moveTo(ax, ay);
    sh.quadraticCurveTo(pCurr[0], pCurr[1], bx, by);
  }
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.032,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, -0.015, 0);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function createCurvedLotusPetalGeo(THREE, tracker) {
  // 舒展曲线荷花花瓣（替代圆锥体花瓣）
  const g = new THREE.PlaneGeometry(0.14, 0.28, 3, 4);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / 0.07;
    const t = Math.max(0, Math.min(1, (y + 0.14) / 0.28));
    const width = Math.sin(Math.pow(t, 0.66) * Math.PI) * 1.15;
    const nx = x * width;
    const ny = t * 0.28;
    const cupZ = (u * u) * 0.032 * Math.sin(t * Math.PI) + Math.pow(t, 1.55) * 0.048;
    pos.setXYZ(i, nx, ny, cupZ);
  }
  g.computeVertexNormals();
  return tracker.geo(g);
}

function createForestFernFrondGeo(THREE, tracker) {
  // 吉卜力秘境林岸曲线羽状蕨叶（用于溪岸叠石与林径边缘）
  const g = new THREE.PlaneGeometry(0.24, 0.86, 4, 8);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.43) / 0.86));
    const serrate = 0.72 + 0.28 * Math.abs(Math.sin(t * Math.PI * 7.0));
    const taper = Math.sin(Math.pow(t, 0.62) * Math.PI) * serrate;
    const nx = x * taper * 1.18;
    const ny = t * 0.72 - Math.pow(t, 2.6) * 0.22;
    const archZ = Math.pow(t, 1.65) * 0.56 + Math.abs(nx) * 0.16;
    pos.setXYZ(i, nx, ny, archZ);
  }
  g.computeVertexNormals();
  return tracker.geo(g);
}

function createMushroomCapGeo(THREE, tracker) {
  // 柔和圆顶伞状萤菇菌盖（LatheGeometry 取代生硬圆锥帽）
  const pts = [
    new THREE.Vector2(0.088, -0.008),
    new THREE.Vector2(0.095, 0.012),
    new THREE.Vector2(0.082, 0.044),
    new THREE.Vector2(0.052, 0.072),
    new THREE.Vector2(0.022, 0.086),
    new THREE.Vector2(0.004, 0.090),
  ];
  const g = new THREE.LatheGeometry(pts, 14);
  g.computeVertexNormals();
  return tracker.geo(g);
}

/** 1. 苔藓森林草地贴图（丰富青苔、三叶草斑驳与泥土层次） */
function createForestGroundTex(THREE, tracker) {
  return makeCanvasTex(THREE, tracker, 512, 512, (ctx, w, h) => {
    const rng = createRng(73109);
    ctx.fillStyle = '#25442b';
    ctx.fillRect(0, 0, w, h);
    // 斑驳草坪色块
    for (let i = 0; i < 160; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 18 + rng() * 54;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      const tone = rng();
      if (tone < 0.45) {
        g.addColorStop(0, 'rgba(66, 114, 58, 0.48)');
        g.addColorStop(1, 'rgba(37, 68, 43, 0)');
      } else if (tone < 0.8) {
        g.addColorStop(0, 'rgba(34, 62, 40, 0.55)');
        g.addColorStop(1, 'rgba(24, 46, 30, 0)');
      } else {
        g.addColorStop(0, 'rgba(92, 126, 62, 0.36)');
        g.addColorStop(1, 'rgba(37, 68, 43, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // 细腻草叶笔触与落叶点缀
    for (let i = 0; i < 1800; i++) {
      const x = rng() * w;
      const y = rng() * h;
      ctx.strokeStyle = rng() > 0.3
        ? `rgba(${52 + Math.floor(rng() * 44)}, ${94 + Math.floor(rng() * 54)}, ${44 + Math.floor(rng() * 26)}, 0.42)`
        : 'rgba(182, 126, 62, 0.28)';
      ctx.lineWidth = 1.2 + rng() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 6, y - 3 - rng() * 7);
      ctx.stroke();
    }
  }, { repeat: true, rx: 10, ry: 6 });
}

/** 2. 三姐妹黄铜与雪石纪念铭牌高精纹理 */
function createSistersPlaqueTex(THREE, tracker) {
  return makeCanvasTex(THREE, tracker, 512, 384, (ctx, w, h) => {
    // 温润古铜金底板渐变
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#463722');
    bg.addColorStop(0.35, '#6b5330');
    bg.addColorStop(0.7, '#584326');
    bg.addColorStop(1, '#362918');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 细腻拉丝金属质感
    ctx.strokeStyle = 'rgba(255, 236, 178, 0.06)';
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 3) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // 外双层鎏金雕花边框
    ctx.strokeStyle = '#e7c473';
    ctx.lineWidth = 8;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.strokeStyle = '#f8e6b4';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    // 四角卷草星徽
    const corners = [[42, 42], [w - 42, 42], [42, h - 42], [w - 42, h - 42]];
    corners.forEach(([cx, cy]) => {
      ctx.fillStyle = '#f5d78c';
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b58d3e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.stroke();
    });

    // 顶部并肩双树与北极铃兰徽记
    ctx.strokeStyle = '#bfdbfe';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 88, 72);
    ctx.lineTo(w * 0.5 - 24, 72);
    ctx.moveTo(w * 0.5 + 24, 72);
    ctx.lineTo(w * 0.5 + 88, 72);
    ctx.stroke();
    // 中心三芒星（三姐妹）
    const sx = w * 0.5;
    const sy = 72;
    const starGlow = ctx.createRadialGradient(sx, sy, 1, sx, sy, 22);
    starGlow.addColorStop(0, '#ffffff');
    starGlow.addColorStop(0.5, '#93c5fd');
    starGlow.addColorStop(1, 'rgba(147,197,253,0)');
    ctx.fillStyle = starGlow;
    ctx.beginPath();
    ctx.arc(sx, sy, 22, 0, Math.PI * 2);
    ctx.fill();

    // 标题
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 26px "Microsoft YaHei", "PingFang SC", serif';
    ctx.fillText('— 并肩的树 · 纪念铭 —', w * 0.5, 118);

    // 三姐妹姓名
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 31px "Microsoft YaHei", "PingFang SC", serif';
    ctx.fillText('贝阿特丽丝 · 爱丽丝 · 希尔维亚', w * 0.5, 178);

    // 分隔金线
    ctx.strokeStyle = 'rgba(248, 230, 180, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(78, 218);
    ctx.lineTo(w - 78, 218);
    ctx.stroke();

    // 铭文诗句
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '24px "Microsoft YaHei", "PingFang SC", serif';
    ctx.fillText('愿风与花永远记得我们的笑声', w * 0.5, 264);

    ctx.fillStyle = '#d8b46d';
    ctx.font = '18px Georgia, serif';
    ctx.fillText('SAINT ASRA MEMORIAL GROVE', w * 0.5, 318);
  });
}

/** 3. 毕业生青苔刻字石碑纹理（含基础碑面与可点亮符文发光图） */
function createGraduateSteleTex(THREE, tracker) {
  const baseTex = makeCanvasTex(THREE, tracker, 384, 512, (ctx, w, h) => {
    const rng = createRng(9941);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#8d98a8');
    g.addColorStop(0.55, '#727d8e');
    g.addColorStop(1, '#4c5764');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // 风化石纹与细裂痕
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(20,28,38,0.08)';
      ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 9, 2 + rng() * 6);
    }

    // 碑面阴刻边框
    ctx.strokeStyle = '#3c4654';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 34, w - 48, h - 68);

    // 碑文标题与历届刻痕
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dbeafe';
    ctx.font = 'bold 26px "Microsoft YaHei", serif';
    ctx.fillText('圣阿斯拉毕业生之林', w * 0.5, 96);

    ctx.fillStyle = '#cfd8e3';
    ctx.font = '19px "Microsoft YaHei", serif';
    const lines = [
      '「致所有在此告别又重逢之人」',
      '星历 712 · 安娜与同窗植桦于此',
      '星历 724 · 愿雪夜炉火常明',
      '星历 731 · 愿来日悠闲度日',
      '星历 735 · 愿霜花永不凋零',
    ];
    lines.forEach((line, idx) => {
      ctx.fillText(line, w * 0.5, 162 + idx * 46);
    });

    // 底部与边角自然青苔覆盖
    for (let i = 0; i < 42; i++) {
      const mx = rng() * w;
      const my = rng() < 0.65 ? (h - 130 + rng() * 130) : (rng() * 88);
      const mr = 14 + rng() * 34;
      const mg = ctx.createRadialGradient(mx, my, 2, mx, my, mr);
      mg.addColorStop(0, 'rgba(65, 118, 62, 0.78)');
      mg.addColorStop(0.6, 'rgba(46, 89, 48, 0.45)');
      mg.addColorStop(1, 'rgba(46, 89, 48, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const runeTex = makeCanvasTex(THREE, tracker, 384, 512, (ctx, w, h) => {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 34, w - 48, h - 68);

    // 顶部星轨圆环
    ctx.beginPath();
    ctx.arc(w * 0.5, 62, 16, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 26px "Microsoft YaHei", serif';
    ctx.fillText('圣阿斯拉毕业生之林', w * 0.5, 96);

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '19px "Microsoft YaHei", serif';
    const lines = [
      '「致所有在此告别又重逢之人」',
      '星历 712 · 安娜与同窗植桦于此',
      '星历 724 · 愿雪夜炉火常明',
      '星历 731 · 愿来日悠闲度日',
      '星历 735 · 愿霜花永不凋零',
    ];
    lines.forEach((line, idx) => {
      ctx.fillText(line, w * 0.5, 162 + idx * 46);
    });
  });

  return { baseTex, runeTex };
}

/** 4. 古木方向路牌纹理 */
function createSignboardTex(THREE, tracker, text, arrowLeft = true) {
  return makeCanvasTex(THREE, tracker, 320, 96, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#6a462b');
    g.addColorStop(0.5, '#553620');
    g.addColorStop(1, '#3e2615');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // 木纹线
    ctx.fillStyle = 'rgba(22, 11, 5, 0.25)';
    for (let y = 10; y < h; y += 14) {
      ctx.fillRect(0, y, w, 2);
    }
    ctx.strokeStyle = '#29170b';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 27px "Microsoft YaHei", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const prefix = arrowLeft ? '← ' : '';
    const suffix = arrowLeft ? '' : ' →';
    ctx.fillText(`${prefix}${text}${suffix}`, w * 0.5, h * 0.52);
  });
}

/** 5. 远景幽林树影与柔和重峦雾岭幕布（彻底消灭尖三角形圆锥远山，对标吉卜力秘境层叠林缘！） */
function createDistantForestTex(THREE, tracker, layer = 0) {
  return makeCanvasTex(THREE, tracker, 1024, 384, (ctx, w, h) => {
    const rng = createRng(layer === 0 ? 5011 : 8821);
    ctx.clearRect(0, 0, w, h);

    // 柔和多层重峦雾霭丘陵底线（自然起伏圆润山脊，绝无尖锐圆锥！）
    const ridgeFarCol = layer === 0 ? '#243a4d' : '#182b42';
    const ridgeMidCol = layer === 0 ? '#1b3042' : '#132336';
    const crownDark = layer === 0 ? '#162938' : '#101f30';
    const crownMid = layer === 0 ? '#213a4b' : '#182c40';
    const crownSoft = layer === 0 ? '#2c4a5c' : '#203850';

    // 远层轻雾缓坡山岭
    ctx.fillStyle = ridgeFarCol;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 16) {
      const hill = h * (layer === 0 ? 0.56 : 0.44)
        - Math.sin(x * 0.0065 + layer * 1.9) * 32
        - Math.cos(x * 0.015 + 0.8) * 18
        - Math.sin(x * 0.029) * 7;
      ctx.lineTo(x, hill);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // 远方右侧隐约可见圣阿斯拉图书馆哥特尖塔与钟楼剪影（仅远层）
    if (layer === 1) {
      ctx.fillStyle = '#1b2d48';
      const tx = w * 0.82;
      ctx.fillRect(tx - 24, h * 0.26, 48, h * 0.44);
      ctx.fillRect(tx - 32, h * 0.24, 64, 8);
      // 柔和微内收哥特尖塔曲线轮廓
      ctx.beginPath();
      ctx.moveTo(tx - 24, h * 0.24);
      ctx.quadraticCurveTo(tx - 10, h * 0.14, tx, h * 0.04);
      ctx.quadraticCurveTo(tx + 10, h * 0.14, tx + 24, h * 0.24);
      ctx.closePath();
      ctx.fill();
      // 两侧小角塔
      [-24, 24].forEach((ox) => {
        ctx.fillRect(tx + ox - 5, h * 0.19, 10, h * 0.12);
        ctx.beginPath();
        ctx.arc(tx + ox, h * 0.19, 5, Math.PI, 0);
        ctx.fill();
      });
      // 远塔微弱暖灯窗
      ctx.fillStyle = 'rgba(255, 224, 150, 0.58)';
      ctx.fillRect(tx - 5, h * 0.31, 10, 20);
      ctx.fillRect(tx - 5, h * 0.40, 10, 16);
    }

    // 中层缓坡雾霭林麓
    ctx.fillStyle = ridgeMidCol;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 16) {
      const hill = h * (layer === 0 ? 0.65 : 0.56)
        - Math.sin(x * 0.009 + layer * 2.4 + 1.2) * 24
        - Math.cos(x * 0.022) * 12;
      ctx.lineTo(x, hill);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // 吉卜力式云团状多层次阔叶林冠 & 羽枝冷杉林缘（完全圆润云团笔触，绝无三角形圆锥！）
    const treeCount = layer === 0 ? 52 : 64;
    for (let i = 0; i < treeCount; i++) {
      const x = (i / treeCount) * w + (rng() - 0.5) * 24;
      const th = (layer === 0 ? 98 : 124) + rng() * 88;
      const baseY = h * (layer === 0 ? 0.76 : 0.68);
      const isTallCedar = rng() > 0.56;
      const colPick = rng();
      ctx.fillStyle = colPick < 0.35 ? crownDark : colPick < 0.72 ? crownMid : crownSoft;

      if (isTallCedar) {
        // 柔软羽枝分层圆弧树冠（多团错落云朵堆叠成高耸雪杉轮廓，零硬三角！）
        ctx.fillRect(x - 2.5, baseY - th * 0.78, 5, th * 0.78);
        const tiers = 5;
        for (let k = 0; k < tiers; k++) {
          const frac = k / (tiers - 1);
          const cy = baseY - th * (0.28 + frac * 0.62);
          const spread = (22 + rng() * 10) * (1.05 - frac * 0.68);
          const rad = (11 + rng() * 6) * (1.0 - frac * 0.42);
          ctx.beginPath();
          ctx.arc(x, cy, rad * 1.05, 0, Math.PI * 2);
          ctx.arc(x - spread * 0.55, cy + 4, rad * 0.85, 0, Math.PI * 2);
          ctx.arc(x + spread * 0.55, cy + 4, rad * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // 丰茂阔叶林冠（5 团错落圆弧树云）
        ctx.fillRect(x - 3, baseY - th * 0.58, 6, th * 0.58);
        const puffs = [
          [-18, -0.54, 18], [18, -0.52, 18], [0, -0.66, 24], [-10, -0.68, 17], [11, -0.66, 17],
        ];
        ctx.beginPath();
        puffs.forEach(([ox, oy, rr]) => {
          const r = rr * (0.78 + rng() * 0.45);
          ctx.moveTo(x + ox + r, baseY + th * oy);
          ctx.arc(x + ox, baseY + th * oy, r, 0, Math.PI * 2);
        });
        ctx.fill();
      }
    }

    // 中部林间轻霭空气透视雾带
    const midMist = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.74);
    midMist.addColorStop(0, 'rgba(130, 165, 200, 0)');
    midMist.addColorStop(0.5, layer === 0 ? 'rgba(130, 165, 200, 0.14)' : 'rgba(150, 180, 215, 0.22)');
    midMist.addColorStop(1, 'rgba(18, 32, 48, 0)');
    ctx.fillStyle = midMist;
    ctx.fillRect(0, h * 0.42, w, h * 0.32);

    // 底部与地表融合渐隐
    const fade = ctx.createLinearGradient(0, h * 0.78, 0, h);
    fade.addColorStop(0, 'rgba(18, 32, 48, 0)');
    fade.addColorStop(1, 'rgba(18, 32, 48, 0.90)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
  });
}

/* ============================================================================
 * 专属自定义 GLSL Shader 组件
 * ============================================================================ */

/** A. 林间飘渺暮雾 ShaderMaterial（支持石灯阵点亮时柔和驱散） */
function createForestMistShader(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x9fb8d4) },
      uOpacity: { value: 0.28 },
      uDispel: { value: 0.0 },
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
      uniform float uOpacity;
      uniform float uDispel;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      void main() {
        vec2 uv = vUv;
        float n1 = noise(vec2(uv.x * 4.5 + uTime * 0.07, uv.y * 2.2));
        float n2 = noise(vec2(uv.x * 9.0 - uTime * 0.04, uv.y * 3.8 + 1.7));
        float cloud = n1 * 0.65 + n2 * 0.35;
        float edgeX = smoothstep(0.0, 0.16, uv.x) * smoothstep(1.0, 0.84, uv.x);
        float edgeY = smoothstep(0.0, 0.25, uv.y) * smoothstep(1.0, 0.55, uv.y);
        float alpha = cloud * edgeX * edgeY * uOpacity * (1.0 - uDispel * 0.86);
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  }));
}

/** B. 林池荧光叠加水纹 ShaderMaterial（配合莲灯唤醒、多环发光涟漪与玩家步近微澜） */
function createPondGlowOverlay(THREE, tracker, width, depth) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, 24, 24));
  geo.rotateX(-Math.PI * 0.5);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPulseStart: { value: -20.0 },
      uPulseCenter: { value: new THREE.Vector2(0.42, 0.64) },
      uGlowColor: { value: new THREE.Color(0x6ee7b7) },
      uLotusActive: { value: 0.0 },
      uNightBoost: { value: 0.5 },
      uPlayerUv: { value: new THREE.Vector2(0.5, 0.5) },
      uPlayerNear: { value: 0.0 },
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
      uniform float uPulseStart;
      uniform vec2 uPulseCenter;
      uniform vec3 uGlowColor;
      uniform float uLotusActive;
      uniform float uNightBoost;
      uniform vec2 uPlayerUv;
      uniform float uPlayerNear;
      varying vec2 vUv;

      void main() {
        // 柔和椭圆池形衰减，防止边缘硬切
        vec2 c = (vUv - 0.5) * 2.0;
        float poolMask = 1.0 - smoothstep(0.62, 0.98, length(c));
        if (poolMask <= 0.001) discard;

        float acc = 0.0;

        // 交互激起的三重荧光涟漪波环
        float dt = uTime - uPulseStart;
        if (dt > 0.0 && dt < 4.2) {
          float dist = length(vUv - uPulseCenter);
          for (int i = 0; i < 3; i++) {
            float lag = float(i) * 0.28;
            float t = dt - lag;
            if (t > 0.0) {
              float radius = t * 0.19;
              float ring = smoothstep(0.032, 0.0, abs(dist - radius));
              float fade = clamp(1.0 - t / 3.4, 0.0, 1.0);
              acc += ring * fade * (0.95 - float(i) * 0.22);
            }
          }
        }

        // 莲灯唤醒后的柔和旋转光晕水幕
        if (uLotusActive > 0.01) {
          float ang = atan(c.y, c.x);
          float r = length(c);
          float swirl = 0.5 + 0.5 * sin(ang * 5.0 - uTime * 1.15 + r * 9.0);
          float sheen = exp(-r * r * 2.4) * (0.28 + 0.22 * swirl);
          acc += sheen * uLotusActive * (0.55 + uNightBoost * 0.65);
        }

        // 玩家临水时的细腻涟漪感应
        if (uPlayerNear > 0.02) {
          float pd = length(vUv - uPlayerUv);
          float pring = smoothstep(0.022, 0.0, abs(pd - fract(uTime * 0.45) * 0.16)) * (1.0 - pd * 4.0);
          acc += max(0.0, pring) * uPlayerNear * 0.45;
        }

        vec3 col = mix(uGlowColor, vec3(0.95, 1.0, 0.98), clamp(acc * 0.45, 0.0, 0.65));
        gl_FragColor = vec4(col, clamp(acc * poolMask, 0.0, 0.92));
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, mat };
}

/** C. 140 只双色萤火虫粒子群（翡翠绿 + 暖金，支持祈愿盘旋聚拢与玩家伴飞） */
function createFireflySwarm(THREE, tracker, count = 140) {
  const rng = createRng(202604);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const meta = [];
  const colEmerald = new THREE.Color(0x6ee7b7);
  const colGold = new THREE.Color(0xfde047);
  const colCyan = new THREE.Color(0x93c5fd);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const bx = (rng() - 0.5) * 34;
    const by = 0.45 + rng() * 4.4;
    const bz = -6.8 + rng() * 10.6;
    positions[i * 3] = bx;
    positions[i * 3 + 1] = by;
    positions[i * 3 + 2] = bz;

    const pick = rng();
    if (pick < 0.52) tmpCol.copy(colEmerald);
    else if (pick < 0.92) tmpCol.copy(colGold);
    else tmpCol.copy(colCyan);
    tmpCol.offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.06);

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;

    sizes[i] = 16 + rng() * 22;
    phases[i] = rng() * Math.PI * 2;

    meta.push({
      bx,
      by,
      bz,
      ax: 0.65 + rng() * 1.5,
      ay: 0.25 + rng() * 0.7,
      az: 0.55 + rng() * 1.25,
      sx: 0.35 + rng() * 0.55,
      sy: 0.5 + rng() * 0.7,
      sz: 0.3 + rng() * 0.5,
      orbitR: 1.45 + rng() * 3.1,
      orbitH: 0.85 + rng() * 4.6,
      orbitSpd: (0.85 + rng() * 1.25) * (rng() > 0.5 ? 1 : -1),
      phase: phases[i],
    });
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      uTime: { value: 0 },
      uBrightness: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uBrightness;
      varying vec3 vColor;
      varying float vBlink;
      void main() {
        vColor = color;
        vBlink = 0.42 + 0.58 * pow(0.5 + 0.5 * sin(uTime * 2.6 + aPhase * 3.1), 1.8);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (0.75 + 0.45 * vBlink) * (15.0 / max(1.0, -mv.z)) * (0.82 + uBrightness * 0.32), 3.0, 42.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uBrightness;
      varying vec3 vColor;
      varying float vBlink;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 8.5);
        float halo = exp(-r * r * 2.4) * 0.65;
        vec3 col = mix(vColor, vec3(1.0, 1.0, 0.94), core * 0.72);
        float alpha = (core + halo) * vBlink * uBrightness;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  const posAttr = geo.getAttribute('position');

  return {
    points,
    update(elapsed, env, gatherWeight, treeCenter) {
      mat.uniforms.uTime.value = elapsed;
      const baseBright = 0.52 + env.duskFactor * 0.48 + env.nightFactor * 0.78 + gatherWeight * 0.85;
      mat.uniforms.uBrightness.value = baseBright;

      const px = env.playerX || 0;
      const pz = env.playerZ || 0;
      const wind = (env.windStrength || 0.3) * 0.45;

      for (let i = 0; i < count; i++) {
        const m = meta[i];
        let x = m.bx + Math.sin(elapsed * m.sx + m.phase) * m.ax + Math.sin(elapsed * 0.7 + i) * wind;
        let y = m.by + Math.sin(elapsed * m.sy + m.phase * 1.3) * m.ay;
        let z = m.bz + Math.cos(elapsed * m.sz + m.phase) * m.az;

        // 玩家附近萤火虫温柔伴飞感应
        const dp = Math.hypot(x - px, z - pz);
        if (dp < 3.6 && gatherWeight < 0.35) {
          const pull = (1 - dp / 3.6) * 0.32;
          const ang = elapsed * 1.35 + m.phase;
          x += (px + Math.cos(ang) * 1.25 - x) * pull;
          y += (1.5 + Math.sin(ang * 1.4) * 0.55 - y) * pull * 0.6;
          z += (pz + Math.sin(ang) * 1.15 - z) * pull;
        }

        // 祈愿演出：满林萤火虫向三姐妹纪念树盘旋聚拢！
        if (gatherWeight > 0.005) {
          const ang = elapsed * m.orbitSpd + m.phase;
          const swirlR = m.orbitR * (1.28 - gatherWeight * 0.42);
          const gx = treeCenter.x + Math.cos(ang) * swirlR;
          const gy = m.orbitH + Math.sin(elapsed * 1.8 + m.phase) * 0.55;
          const gz = treeCenter.z + Math.sin(ang) * swirlR * 0.82;
          const k = Math.min(1, gatherWeight * (0.72 + (i % 5) * 0.07));
          x += (gx - x) * k;
          y += (gy - y) * k;
          z += (gz - z) * k;
        }

        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
    },
  };
}

/* ============================================================================
 * 视觉主角：「并肩的树 · 三姐妹精雕哥特大理石纪念碑亭」
 *   阶梯八角石坛 + 雕花尖拱碑龛 + 月桂浮雕铜铭牌 + 石雕花环 + 相依双生古树与蓝银丝带
 * ============================================================================ */
function buildSistersMemorialTree(THREE, tracker, worldTex) {
  const root = new THREE.Group();
  root.position.set(TREE_CENTER_X, 0, -3.4);

  // 安全读取 PBR 大理石 / 砌石 / 金属法线与粗糙度贴图
  const porcelainTex = worldTex.stoneWall('porcelain');
  const ashlarNorm = resolvePbrNormal(THREE, tracker, worldTex, porcelainTex, 'ashlar', 3, 2);
  const ashlarRough = resolvePbrRough(THREE, tracker, worldTex, porcelainTex, 'ashlar', 3, 2);
  const marbleNorm = resolvePbrNormal(THREE, tracker, worldTex, null, 'marble', 2, 2);
  const marbleRough = resolvePbrRough(THREE, tracker, worldTex, null, 'marble', 2, 2);
  const ironNorm = resolvePbrNormal(THREE, tracker, worldTex, null, 'iron', 2, 2);
  const barkNorm = resolvePbrNormal(THREE, tracker, worldTex, null, 'walnut', 2, 4);

  const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6eef8,
    map: porcelainTex,
    ...(ashlarNorm ? { normalMap: ashlarNorm, normalScale: new THREE.Vector2(0.58, 0.58) } : {}),
    ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
    roughness: 0.64,
    metalness: 0.06,
  }));
  const marbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8fe,
    ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    ...(marbleRough ? { roughnessMap: marbleRough } : {}),
    roughness: 0.42,
    metalness: 0.08,
  }));
  const marbleShadowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd2deec,
    ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.42, 0.42) } : {}),
    roughness: 0.56,
    metalness: 0.06,
  }));
  const goldInlayMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfb964,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.2, 0.2) } : {}),
    roughness: 0.28,
    metalness: 0.86,
  }));

  // 1. 三阶倒角「阶梯八角大理石坛」（承托并肩古树与前方哥特纪念碑亭）
  const octStep1 = new THREE.Mesh(createOctagonalPlinthGeo(THREE, tracker, 3.05, 0.18, 0.03), stoneMat);
  octStep1.position.y = 0.0;
  octStep1.receiveShadow = true;
  const octStep2 = new THREE.Mesh(createOctagonalPlinthGeo(THREE, tracker, 2.70, 0.18, 0.03), marbleMat);
  octStep2.position.y = 0.16;
  octStep2.receiveShadow = true;
  const octStep3 = new THREE.Mesh(createOctagonalPlinthGeo(THREE, tracker, 2.38, 0.18, 0.03), marbleMat);
  octStep3.position.y = 0.32;
  octStep3.receiveShadow = true;
  root.add(octStep1, octStep2, octStep3);

  // 八角坛阶镶金罗盘边线与八隅雕花小石柱
  const altarGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.44, 0.022, 6, 8)), goldInlayMat);
  altarGoldRim.rotation.x = Math.PI * 0.5;
  altarGoldRim.rotation.z = Math.PI / 8;
  altarGoldRim.position.y = 0.34;
  root.add(altarGoldRim);

  const bollardFinialGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.12, 0.04),
    new THREE.Vector2(0.075, 0.10),
    new THREE.Vector2(0.105, 0.18),
    new THREE.Vector2(0.06, 0.27),
    new THREE.Vector2(0.01, 0.34),
  ], 10));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    // 正前方入口阶梯两侧留出宽阔通道
    if (Math.sin(a) > 0.72) continue;
    const bx = Math.cos(a) * 2.52;
    const bz = Math.sin(a) * 2.52;
    const bPost = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.24, 0.44, 0.24, 0.025), marbleMat);
    bPost.position.set(bx, 0.52, bz);
    const bFin = new THREE.Mesh(bollardFinialGeo, marbleMat);
    bFin.position.set(bx, 0.74, bz);
    root.add(bPost, bFin);
  }

  // 正前方三级大理石参拜踏阶（顺接青石林径）
  for (let st = 0; st < 3; st++) {
    const sw = 1.92 + (2 - st) * 0.22;
    const stepMesh = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, sw, 0.15, 0.34, 0.022), marbleMat);
    stepMesh.position.set(0, 0.075 + st * 0.15, 2.78 - st * 0.30);
    stepMesh.receiveShadow = true;
    root.add(stepMesh);
  }

  // 坛心双生树盘根苔藓花池
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d4a31, roughness: 0.92 }));
  const soil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.92, 1.98, 0.24, 16)), soilMat);
  soil.position.set(0, 0.40, -0.18);
  soil.receiveShadow = true;
  root.add(soil);

  // 双树树干材质（左：霜银桦韵古干；右：暖褐枫橡古干，均挂树皮 PBR 法线）
  const leftTrunkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe7f4,
    ...(barkNorm ? { normalMap: barkNorm, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    emissive: 0x3b82f6,
    emissiveIntensity: 0.08,
    roughness: 0.78,
  }));
  const rightTrunkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c3c29,
    ...(barkNorm ? { normalMap: barkNorm, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    emissive: 0xd97706,
    emissiveIntensity: 0.06,
    roughness: 0.84,
  }));

  // 用多段相倾弯曲曲线雕塑相依的树干与交错主枝
  const leftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.92, 0.18, 0.05),
    new THREE.Vector3(-0.78, 1.55, 0.1),
    new THREE.Vector3(-0.46, 3.05, 0.0),
    new THREE.Vector3(-0.18, 4.45, -0.08),
    new THREE.Vector3(-0.55, 5.55, 0.06),
  ]);
  const rightCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.92, 0.18, -0.05),
    new THREE.Vector3(0.76, 1.6, -0.08),
    new THREE.Vector3(0.42, 3.1, 0.02),
    new THREE.Vector3(0.16, 4.48, 0.06),
    new THREE.Vector3(0.58, 5.58, -0.04),
  ]);

  const leftTrunk = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(leftCurve, 18, 0.28, 10, false)), leftTrunkMat);
  leftTrunk.castShadow = true;
  const rightTrunk = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(rightCurve, 18, 0.29, 10, false)), rightTrunkMat);
  rightTrunk.castShadow = true;
  root.add(leftTrunk, rightTrunk);

  // 根部盘根交错与多级分叉主枝（透出镂空碎叶间的自然树骨层次）
  const branchSpecs = [
    // 左树（霜银桦韵）主枝与二级分叉
    { mat: leftTrunkMat, pts: [[-0.5, 3.1, 0], [-1.55, 4.2, 0.3], [-2.55, 4.95, 0.25]], r: 0.13 },
    { mat: leftTrunkMat, pts: [[-1.35, 3.95, 0.22], [-2.05, 5.15, -0.25], [-2.55, 5.75, -0.45]], r: 0.08 },
    { mat: leftTrunkMat, pts: [[-0.38, 3.65, 0.18], [-1.15, 4.75, 0.65], [-1.72, 5.42, 0.82]], r: 0.085 },
    { mat: leftTrunkMat, pts: [[-0.25, 4.1, -0.05], [0.25, 4.95, 0.15], [0.95, 5.55, 0.22]], r: 0.11 },
    { mat: leftTrunkMat, pts: [[-0.42, 4.75, 0.02], [-0.95, 5.75, 0.08], [-1.25, 6.45, -0.08]], r: 0.075 },
    // 右树（暖褐枫橡）主枝与二级分叉
    { mat: rightTrunkMat, pts: [[0.5, 3.15, 0], [1.6, 4.25, -0.25], [2.58, 4.98, -0.15]], r: 0.13 },
    { mat: rightTrunkMat, pts: [[1.38, 4.0, -0.18], [2.1, 5.18, 0.28], [2.62, 5.8, 0.48]], r: 0.08 },
    { mat: rightTrunkMat, pts: [[0.36, 3.7, -0.14], [1.18, 4.82, -0.62], [1.76, 5.46, -0.78]], r: 0.085 },
    { mat: rightTrunkMat, pts: [[0.25, 4.15, 0.05], [-0.3, 5.0, -0.12], [-1.05, 5.58, -0.18]], r: 0.11 },
    { mat: rightTrunkMat, pts: [[0.44, 4.78, -0.02], [0.98, 5.78, -0.06], [1.28, 6.48, 0.1]], r: 0.075 },
    // 盘根错节
    { mat: leftTrunkMat, pts: [[-0.9, 0.35, 0.1], [-1.45, 0.18, 0.55]], r: 0.14 },
    { mat: leftTrunkMat, pts: [[-0.85, 0.3, -0.12], [-1.38, 0.16, -0.48]], r: 0.11 },
    { mat: rightTrunkMat, pts: [[0.9, 0.35, -0.05], [1.48, 0.18, 0.42]], r: 0.14 },
    { mat: rightTrunkMat, pts: [[0.86, 0.3, 0.14], [1.4, 0.16, -0.46]], r: 0.11 },
  ];
  branchSpecs.forEach((b) => {
    const curve = new THREE.CatmullRomCurve3(b.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const mesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 12, b.r, 7, false)), b.mat);
    mesh.castShadow = true;
    root.add(mesh);
  });

  // 交织心形手绘碎叶树冠（多层交叉 Alpha 镂空卡片簇：左翼霜蓝枫 / 右翼暖金红枫 / 冠心交融粉樱）
  const canopyGroup = new THREE.Group();
  root.add(canopyGroup);

  const frostClusterTex = worldTex.foliageCluster('mapleBlue');
  const warmClusterTex = worldTex.foliageCluster('mapleRed');
  const cherryClusterTex = worldTex.foliageCluster('cherry');

  const frostLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: frostClusterTex,
    emissiveMap: frostClusterTex,
    color: 0xf2f8ff,
    emissive: 0x60a5fa,
    emissiveIntensity: 0.12,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.02,
  }));
  const warmLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: warmClusterTex,
    emissiveMap: warmClusterTex,
    color: 0xfff3e6,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.12,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.02,
  }));
  const cherryLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cherryClusterTex,
    emissiveMap: cherryClusterTex,
    color: 0xfff5fa,
    emissive: 0xf9a8d4,
    emissiveIntensity: 0.12,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.02,
  }));
  const canopyMats = [frostLeafMat, warmLeafMat, cherryLeafMat];
  const leafCardGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));

  // [x, y, z, width, height, mat, baseRotY, tiltX]
  const canopyClusters = [
    // 左翼：霜蓝银叶（mapleBlue）
    [-2.78, 4.78, -0.25, 2.75, 2.25, frostLeafMat, 0.24, 0.08],
    [-2.22, 5.42, 0.32, 3.25, 2.65, frostLeafMat, -0.18, 0.05],
    [-1.58, 6.18, -0.18, 3.2, 2.62, frostLeafMat, 0.35, -0.06],
    [-1.85, 4.62, 0.82, 2.55, 2.1, frostLeafMat, -0.32, 0.1],
    [-2.42, 5.38, -0.78, 2.65, 2.15, frostLeafMat, 0.52, -0.08],
    [-1.08, 6.62, 0.32, 2.85, 2.35, frostLeafMat, 0.12, 0.04],
    [-1.32, 5.15, -0.68, 2.7, 2.2, frostLeafMat, -0.45, -0.05],
    // 右翼：暖金绯叶（mapleRed）
    [2.8, 4.8, 0.28, 2.78, 2.25, warmLeafMat, -0.22, 0.08],
    [2.24, 5.45, -0.26, 3.28, 2.68, warmLeafMat, 0.2, 0.05],
    [1.6, 6.2, 0.22, 3.22, 2.62, warmLeafMat, -0.34, -0.06],
    [1.86, 4.66, -0.8, 2.55, 2.1, warmLeafMat, 0.38, 0.1],
    [2.45, 5.4, 0.78, 2.65, 2.18, warmLeafMat, -0.5, -0.08],
    [1.1, 6.64, -0.28, 2.85, 2.35, warmLeafMat, -0.14, 0.04],
    [1.35, 5.18, 0.7, 2.7, 2.2, warmLeafMat, 0.42, -0.05],
    // 心形冠心与双树交融带：樱粉珠光（cherry）+ 左右边缘交错点缀
    [0.0, 5.72, 0.16, 3.35, 2.72, cherryLeafMat, 0.08, 0.04],
    [-0.62, 6.38, 0.08, 2.75, 2.3, cherryLeafMat, -0.28, -0.05],
    [0.64, 6.36, -0.08, 2.75, 2.3, cherryLeafMat, 0.26, -0.05],
    [0.0, 6.78, 0.02, 2.65, 2.15, cherryLeafMat, 0.44, 0.02],
    [0.02, 4.92, 0.78, 2.55, 2.08, cherryLeafMat, -0.12, 0.09],
    [-0.08, 5.25, -0.72, 2.68, 2.18, cherryLeafMat, 0.3, -0.07],
    [-0.92, 5.58, 0.62, 2.42, 1.98, frostLeafMat, 0.16, 0.06],
    [0.94, 5.6, -0.58, 2.42, 1.98, warmLeafMat, -0.18, 0.06],
  ];

  canopyClusters.forEach(([ox, oy, oz, cw, ch, mat, baseRotY, tiltX], idx) => {
    const angles = [0, Math.PI * 0.36, -Math.PI * 0.34];
    for (let k = 0; k < 3; k++) {
      const card = new THREE.Mesh(leafCardGeo, mat);
      const jitter = (k - 1) * 0.08;
      card.position.set(ox + jitter * 0.7, oy + (k === 1 ? 0.08 : -0.05), oz - jitter * 0.6);
      const sc = k === 0 ? 1.0 : k === 1 ? 0.92 : 0.84;
      card.scale.set(cw * sc, ch * sc, 1);
      card.rotation.set(
        tiltX + (k - 1) * 0.07,
        baseRotY + angles[k] + (idx % 3) * 0.14,
        ((idx + k) % 2 === 0 ? 1 : -1) * 0.06
      );
      canopyGroup.add(card);
    }
  });

  // 12 条随风飘舞的 3D 柔和垂光丝带（自定义 GLSL 顶点飘扬 ShaderMaterial，与镂空枝叶相互映衬）
  const ribbonAnchors = [
    [-0.65, 2.35, 0.22, -0.18, 1.35, 0x93c5fd],
    [-0.48, 2.75, 0.25, 0.12, 1.55, 0xe0f2fe],
    [0.58, 2.42, 0.2, 0.22, 1.45, 0xfbcfe8],
    [0.42, 2.85, 0.22, -0.15, 1.6, 0xbae6fd],
    [-1.45, 4.05, 0.45, -0.25, 1.75, 0x7dd3fc],
    [1.5, 4.1, 0.35, 0.28, 1.72, 0xfde68a],
    [-0.12, 3.95, 0.28, 0.06, 1.85, 0xe0f2fe],
    [0.24, 3.6, -0.22, -0.2, 1.5, 0x93c5fd],
    [-2.25, 4.45, 0.28, -0.32, 1.95, 0xbae6fd],
    [2.28, 4.48, -0.16, 0.34, 1.92, 0xfecdd3],
    [-0.88, 4.65, 0.62, 0.15, 1.65, 0xfbcfe8],
    [0.92, 4.62, 0.56, -0.16, 1.68, 0xfef08a],
  ];
  const ribbonMats = [];
  ribbonAnchors.forEach(([ax, ay, az, rotY, len, colHex], idx) => {
    const geo = tracker.geo(new THREE.PlaneGeometry(0.095, len, 2, 16));
    geo.translate(0, -len * 0.5, 0);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(colHex) },
        uPhase: { value: idx * 1.17 },
        uSpeed: { value: 1.0 },
        uGlow: { value: 0.25 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uSpeed;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float t = 1.0 - uv.y; // 0 在系结顶端，1 在丝带尾端
          float wave1 = sin(t * 5.2 - uTime * (2.6 * uSpeed) + uPhase) * (0.22 + uSpeed * 0.12) * t;
          float wave2 = cos(t * 3.8 - uTime * (1.9 * uSpeed) + uPhase * 1.4) * (0.14 + uSpeed * 0.08) * t;
          p.x += wave1 + t * t * (0.28 * uSpeed);
          p.z += wave2;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uGlow;
        varying vec2 vUv;
        void main() {
          float shimmer = 0.82 + 0.18 * sin(vUv.y * 18.0);
          float edgeY = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
          float edgeX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
          vec3 col = mix(uColor, vec3(1.0), uGlow * 0.45) * (1.0 + uGlow * 0.62) * shimmer;
          gl_FragColor = vec4(col, 0.84 * edgeY * edgeX);
        }
      `,
    }));
    ribbonMats.push(mat);
    const ribbon = new THREE.Mesh(geo, mat);
    ribbon.position.set(ax, ay, az);
    ribbon.rotation.y = rotY;
    root.add(ribbon);
  });

  // 2. 树前精雕哥特大理石纪念碑亭（雕花尖拱碑龛 + 月桂浮雕铜铭牌 + 石雕花环 + 北极铃兰花束）
  const plaqueGroup = new THREE.Group();
  plaqueGroup.position.set(0, 0.44, 1.56);
  root.add(plaqueGroup);

  const brassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8b15e,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
    roughness: 0.28,
    metalness: 0.86,
    clearcoat: 0.45,
    emissive: 0x926b22,
    emissiveIntensity: 0.10,
  }));

  // 2A. 碑亭底座台基与内凹雕花碑龛背墙
  const nichePlinth = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.98, 0.22, 1.24, 0.032), stoneMat);
  nichePlinth.position.set(0, 0.11, 0);
  nichePlinth.receiveShadow = true;
  const pPillar = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.18, 0.62, 0.44, 0.032), marbleMat);
  pPillar.position.set(0, 0.50, -0.02);
  const pCap = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.32, 0.11, 0.54, 0.024), marbleMat);
  pCap.position.set(0, 0.84, -0.02);
  // 碑龛后背凹槽石壁（衬托月桂铜铭牌）
  const backNicheWall = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.44, 2.02, 0.14, 0.025), marbleShadowMat);
  backNicheWall.position.set(0, 1.22, -0.34);
  plaqueGroup.add(nichePlinth, pPillar, pCap, backNicheWall);

  // 2B. 四根纤秀哥特大理石簇柱 + 前后精雕尖拱碑龛门框 + 侧向三叶尖拱窗 + 尖顶哥特华盖
  const colShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.078, 1.92, 10));
  const colMiniShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 1.88, 8));
  const colCapGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.075, 0.18, 8));
  const colBaseGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.26, 0.18, 0.26, 0.025);
  const colBandGeo = tracker.geo(new THREE.TorusGeometry(0.088, 0.018, 6, 14));

  [[-0.84, 0.46], [0.84, 0.46], [-0.84, -0.46], [0.84, -0.46]].forEach(([cx, cz]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0.20, cz);
    const cb = new THREE.Mesh(colBaseGeo, stoneMat);
    cb.position.y = 0.09;
    const cs = new THREE.Mesh(colShaftGeo, marbleMat);
    cs.position.y = 1.08;
    cs.castShadow = true;
    const band = new THREE.Mesh(colBandGeo, goldInlayMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 1.08;
    const cc = new THREE.Mesh(colCapGeo, marbleMat);
    cc.position.y = 2.08;
    cg.add(cb, cs, band, cc);
    // 每根角柱附带 2 根细附壁小柱形成簇柱轮廓
    [[-0.075, 0], [0.075, 0]].forEach(([ox, oz]) => {
      const ms = new THREE.Mesh(colMiniShaftGeo, marbleShadowMat);
      ms.position.set(ox, 1.08, oz);
      cg.add(ms);
    });
    // 角柱顶迷你哥特石尖塔
    const cornerFin = new THREE.Mesh(bollardFinialGeo, marbleMat);
    cornerFin.position.y = 2.48;
    cornerFin.scale.setScalar(0.95);
    cg.add(cornerFin);
    plaqueGroup.add(cg);
  });

  // 前后主哥特尖拱碑龛拱门（ExtrudeGeometry 倒角精雕尖拱）
  const frontArchGeo = createGothicPointedArchGeo(THREE, tracker, 1.48, 1.98, 2.98, 0.18, 0.22);
  const frontArch = new THREE.Mesh(frontArchGeo, marbleMat);
  frontArch.position.set(0, 0.20, 0.46);
  frontArch.castShadow = true;
  const backArch = new THREE.Mesh(frontArchGeo, marbleMat);
  backArch.position.set(0, 0.20, -0.46);
  plaqueGroup.add(frontArch, backArch);

  // 左右侧小尖拱连廊
  const sideArchGeo = createGothicPointedArchGeo(THREE, tracker, 0.76, 1.98, 2.66, 0.14, 0.18);
  [-0.84, 0.84].forEach((sx) => {
    const sa = new THREE.Mesh(sideArchGeo, marbleMat);
    sa.position.set(sx, 0.20, 0);
    sa.rotation.y = Math.PI * 0.5;
    plaqueGroup.add(sa);
  });

  // 哥特大理石尖拱屋脊华盖 + 卷叶石雕脊饰（Crockets）+ 顶冠冰晶星尖塔
  const gableRoofGeo = createBeveledStoneBoxGeo(THREE, tracker, 1.38, 0.12, 1.18, 0.025);
  [-1, 1].forEach((side) => {
    const slope = new THREE.Mesh(gableRoofGeo, marbleMat);
    slope.position.set(side * 0.48, 2.96, 0);
    slope.rotation.z = -side * 0.72;
    plaqueGroup.add(slope);
    // 沿斜脊攀升的 3 枚哥特雕花卷叶脊饰
    for (let ck = 0; ck < 3; ck++) {
      const f = (ck + 0.5) / 3;
      const crocket = new THREE.Mesh(bollardFinialGeo, marbleMat);
      crocket.position.set(side * (0.94 - f * 0.76), 2.52 + f * 0.84, 0.48);
      crocket.scale.setScalar(0.38);
      crocket.rotation.z = -side * 0.42;
      plaqueGroup.add(crocket);
    }
  });
  const pavilionFinial = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.15, 0.14),
    new THREE.Vector2(0.09, 0.36),
    new THREE.Vector2(0.12, 0.52),
    new THREE.Vector2(0.055, 0.78),
    new THREE.Vector2(0.012, 0.98),
  ], 10)), marbleMat);
  pavilionFinial.position.set(0, 3.36, 0);
  const starCrest = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.11, 0)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe0f7ff,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.65,
      roughness: 0.1,
      clearcoat: 1.0,
    }))
  );
  starCrest.position.set(0, 4.44, 0);
  starCrest.scale.set(0.85, 1.35, 0.85);
  plaqueGroup.add(pavilionFinial, starCrest);

  // 2C. 石雕花环（悬挂于尖拱额枋与石坛正面的精雕大理石蔷薇月桂花环！）
  const rosetteGeo = createCarvedStoneRosetteGeo(THREE, tracker);
  const laurelLeafGeo = createSculptedLaurelLeafGeo(THREE, tracker, 0.062, 0.14);

  // 尖拱顶悬垂圆环石雕花环（正面拱心）
  const garlandGroup = new THREE.Group();
  garlandGroup.position.set(0, 2.74, 0.56);
  const garlandRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.036, 8, 20)), marbleMat);
  garlandGroup.add(garlandRing);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const leaf = new THREE.Mesh(laurelLeafGeo, marbleMat);
    leaf.position.set(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.025);
    leaf.rotation.set(0.18, 0, a);
    leaf.scale.setScalar(0.82);
    garlandGroup.add(leaf);
    if (k % 2 === 0) {
      const ros = new THREE.Mesh(rosetteGeo, marbleMat);
      ros.position.set(Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.042);
      ros.scale.setScalar(0.92);
      garlandGroup.add(ros);
    }
  }
  plaqueGroup.add(garlandGroup);

  // 底座正面垂挂弧形石雕花彩（Swag Garland）
  const swagCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.52, 0.72, 0.22),
    new THREE.Vector3(0.0, 0.42, 0.28),
    new THREE.Vector3(0.52, 0.72, 0.22)
  );
  const swagCord = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(swagCurve, 14, 0.028, 6, false)), marbleMat);
  plaqueGroup.add(swagCord);
  for (let s = 0; s < 5; s++) {
    const u = 0.15 + (s / 4) * 0.70;
    const pt = swagCurve.getPoint(u);
    const ros = new THREE.Mesh(rosetteGeo, marbleMat);
    ros.position.set(pt.x, pt.y, pt.z + 0.032);
    ros.scale.setScalar(s === 2 ? 1.15 : 0.88);
    plaqueGroup.add(ros);
  }

  // 2D. 碑龛核心：「月桂浮雕铜铭牌」（倒角古铜框 + 3D 环绕鎏金月桂枝浮雕 + 高清三姐妹铭文）
  const plaquePivot = new THREE.Group();
  plaquePivot.position.set(0, 1.32, 0.06);
  plaquePivot.rotation.x = -0.18;
  plaqueGroup.add(plaquePivot);

  const pFrame = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.24, 0.96, 0.11, 0.028), brassMat);
  const plaqueTex = createSistersPlaqueTex(THREE, tracker);
  const plaqueFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: plaqueTex,
    emissiveMap: plaqueTex,
    emissive: new THREE.Color(0xfff0c8),
    emissiveIntensity: 0.1,
    roughness: 0.46,
    metalness: 0.34,
  }));
  const plaqueFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.06, 0.79)), plaqueFaceMat);
  plaqueFace.position.z = 0.062;
  plaquePivot.add(pFrame, plaqueFace);

  // 铜铭牌左右及底部 3D 鎏金月桂枝浮雕（18 片对称雕刻月桂叶 + 顶部三芒星铜徽）
  [-1, 1].forEach((side) => {
    for (let k = 0; k < 7; k++) {
      const f = k / 6;
      const ly = -0.34 + f * 0.68;
      const lx = side * (0.58 + Math.sin(f * Math.PI) * 0.05);
      const leaf = new THREE.Mesh(laurelLeafGeo, brassMat);
      leaf.position.set(lx, ly, 0.055);
      leaf.rotation.set(0.15, side * -0.25, -side * (0.38 + (1 - f) * 0.32));
      leaf.scale.setScalar(0.86);
      plaquePivot.add(leaf);
    }
  });
  const topCrest = new THREE.Mesh(rosetteGeo, brassMat);
  topCrest.position.set(0, 0.48, 0.06);
  topCrest.scale.setScalar(1.18);
  plaquePivot.add(topCrest);

  // 2E. 碑亭台阶两侧献花：精雕曲线北极铃兰花簇（拱形花茎 + Lathe 花铃 + 弧形绿叶，零球体花苞！）
  const bellCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.006, 0.0),
    new THREE.Vector2(0.026, -0.018),
    new THREE.Vector2(0.052, -0.068),
    new THREE.Vector2(0.062, -0.105),
    new THREE.Vector2(0.050, -0.098),
  ], 10));
  const offerLeafGeo = createSculptedLaurelLeafGeo(THREE, tracker, 0.12, 0.34);
  const bellMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4fbff,
    emissive: 0xbae6fd,
    emissiveIntensity: 0.32,
    roughness: 0.22,
    clearcoat: 0.9,
    side: THREE.DoubleSide,
  }));
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2f6e44, roughness: 0.72, side: THREE.DoubleSide }));
  [-0.78, 0.78].forEach((ox) => {
    for (let k = 0; k < 3; k++) {
      const sx = ox + (k - 1) * 0.11;
      const stemCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(sx, 0.20, 0.56),
        new THREE.Vector3(sx + (k - 1) * 0.06, 0.54, 0.64),
        new THREE.Vector3(sx + (k - 1) * 0.10, 0.62 + k * 0.04, 0.78)
      );
      const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.011, 5, false)), stemMat);
      plaqueGroup.add(stem);
      [0.62, 0.82, 0.98].forEach((u) => {
        const pt = stemCurve.getPoint(u);
        const bell = new THREE.Mesh(bellCupGeo, bellMat);
        bell.position.set(pt.x, pt.y, pt.z);
        bell.rotation.z = (k - 1) * 0.14;
        plaqueGroup.add(bell);
      });
      const leaf = new THREE.Mesh(offerLeafGeo, stemMat);
      leaf.position.set(sx, 0.20, 0.54);
      leaf.rotation.set(0.45, (k - 1) * 0.65, 0);
      plaqueGroup.add(leaf);
    }
  });

  // 纪念树柔和双色祈愿柔光点光源 + 温和顶部光环精灵（降低常态强度杜绝洗白铭牌文字！）
  const treeLight = new THREE.PointLight(0x93c5fd, 0.55, 11, 1.8);
  treeLight.position.set(0, 3.8, 0.6);
  root.add(treeLight);

  const crownHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crownHalo = new THREE.Sprite(crownHaloMat);
  crownHalo.position.set(0, 5.4, 0.15);
  crownHalo.scale.set(4.8, 3.8, 1);
  root.add(crownHalo);

  // 祈愿时双树中心升起的霜蓝-暖金柔和光尘螺旋柱（自定义 GLSL ShaderMaterial）
  const wishBeamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uStrength: { value: 0 },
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
      uniform float uStrength;
      varying vec2 vUv;
      void main() {
        if (uStrength < 0.005) discard;
        float spiral1 = 0.5 + 0.5 * sin(vUv.x * 18.849 + vUv.y * 10.0 - uTime * 3.8);
        float spiral2 = 0.5 + 0.5 * sin(vUv.x * 12.566 - vUv.y * 8.0 - uTime * 2.6);
        float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
        vec3 col = mix(vec3(0.58, 0.78, 1.0), vec3(1.0, 0.88, 0.62), spiral2);
        float alpha = (0.35 + 0.65 * pow(spiral1, 2.0)) * vFade * uStrength * 0.42;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const wishBeam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.15, 1.75, 6.4, 24, 1, true)), wishBeamMat);
  wishBeam.position.set(0, 3.35, 0.15);
  root.add(wishBeam);

  // 120 枚 3D 发光花瓣雨系统（祈愿爆发 + 平时稀疏飘零）
  const petalCount = 120;
  const petalGeo = tracker.geo(new THREE.PlaneGeometry(0.18, 0.24, 2, 2));
  // 轻微弯曲花瓣弧面
  const pPos = petalGeo.getAttribute('position');
  for (let i = 0; i < pPos.count; i++) {
    const px = pPos.getX(i);
    const py = pPos.getY(i);
    pPos.setZ(i, -(px * px * 1.4 + py * py * 0.8));
  }
  petalGeo.computeVertexNormals();

  const petalMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalColors = [0x93c5fd, 0xfbcfe8, 0xfef08a, 0xe0f2fe, 0xfda4af];
  const pRng = createRng(65107);
  const petals = [];
  const pDummy = new THREE.Object3D();
  const tmpC = new THREE.Color();

  for (let i = 0; i < petalCount; i++) {
    tmpC.setHex(petalColors[i % petalColors.length]);
    petalInst.setColorAt(i, tmpC);
    petals.push({
      active: false,
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: pRng() * Math.PI,
      ry: pRng() * Math.PI,
      rz: pRng() * Math.PI,
      spinX: (pRng() - 0.5) * 4.5,
      spinY: (pRng() - 0.5) * 3.8,
      swirlR: 0.4 + pRng() * 1.1,
      phase: pRng() * Math.PI * 2,
      life: 0,
      maxLife: 4.5 + pRng() * 2.5,
      scale: 0.75 + pRng() * 0.65,
    });
    pDummy.position.set(0, -20, 0);
    pDummy.scale.setScalar(0.001);
    pDummy.updateMatrix();
    petalInst.setMatrixAt(i, pDummy.matrix);
  }
  if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
  petalInst.instanceMatrix.needsUpdate = true;
  root.add(petalInst);

  let wishTimer = 0;
  let shakeAmp = 0;
  let ambientDropIdx = 0;
  let ambientCooldown = 0;

  function triggerWishBurst() {
    wishTimer = 7.4;
    shakeAmp = 1.0;
    for (let i = 0; i < petalCount; i++) {
      const p = petals[i];
      const ang = pRng() * Math.PI * 2;
      const rad = 0.5 + pRng() * 3.1;
      p.active = true;
      p.x = Math.cos(ang) * rad;
      p.y = 4.2 + pRng() * 2.8;
      p.z = Math.sin(ang) * rad * 0.85;
      p.vx = Math.cos(ang) * (0.45 + pRng() * 0.9);
      p.vy = -(0.55 + pRng() * 0.85);
      p.vz = Math.sin(ang) * (0.35 + pRng() * 0.75) + 0.3;
      p.life = 0;
      p.maxLife = 4.6 + pRng() * 3.0;
    }
  }

  function update(dt, elapsed, env) {
    if (wishTimer > 0) wishTimer = Math.max(0, wishTimer - dt);
    shakeAmp = Math.max(0, shakeAmp - dt * 0.85);

    const wishNorm = Math.min(1, wishTimer / 3.2);
    const wind = env.windStrength || 0.3;

    // 树冠自然风摆 + 祈愿弹性震颤
    const sway = 0.015 + wind * 0.04;
    const shake = Math.sin(elapsed * 26.0) * 0.055 * shakeAmp;
    canopyGroup.rotation.z = Math.sin(elapsed * (1.35 + wind * 2.0)) * sway + shake;
    canopyGroup.rotation.x = Math.cos(elapsed * 1.1) * sway * 0.5 + Math.cos(elapsed * 21.0) * 0.03 * shakeAmp;

    // 玩家靠近铭牌时温和提亮，杜绝过曝洗白铭牌文字
    const distToPlayer = Math.hypot((env.playerX || 0) - TREE_CENTER_X, (env.playerZ || 0) + 1.5);
    const nearBoost = Math.max(0, 1 - distToPlayer / 4.0);

    // 树干、树冠、铭牌与顶部光晕动态发光
    leftTrunkMat.emissiveIntensity = 0.05 + env.nightFactor * 0.12 + wishNorm * 0.52;
    rightTrunkMat.emissiveIntensity = 0.04 + env.duskFactor * 0.1 + wishNorm * 0.45;
    for (let i = 0; i < canopyMats.length; i++) {
      canopyMats[i].emissiveIntensity = 0.08 + env.nightFactor * 0.14 + wishNorm * 0.52;
    }
    plaqueFaceMat.emissiveIntensity = 0.06 + env.duskFactor * 0.07 + env.nightFactor * 0.16 + nearBoost * 0.12 + wishNorm * 0.42;
    brassMat.emissiveIntensity = 0.06 + nearBoost * 0.12 + wishNorm * 0.32;

    // 蓝银丝带随风与祈愿加速翩跹
    const ribbonSpeed = 0.9 + wind * 1.35 + nearBoost * 0.45 + wishNorm * 1.85;
    for (let i = 0; i < ribbonMats.length; i++) {
      ribbonMats[i].uniforms.uTime.value = elapsed;
      ribbonMats[i].uniforms.uSpeed.value = ribbonSpeed;
      ribbonMats[i].uniforms.uGlow.value = 0.14 + env.nightFactor * 0.24 + wishNorm * 0.72;
    }

    // 树冠柔光、光环与祈愿螺旋光柱
    treeLight.intensity = 0.42 + env.duskFactor * 0.25 + env.nightFactor * 0.48 + wishNorm * 2.6;
    treeLight.color.setHex(wishNorm > 0.2 ? 0xbae6fd : (env.duskFactor > 0.4 ? 0xfcd9a8 : 0x93c5fd));
    crownHaloMat.opacity = 0.08 + env.nightFactor * 0.12 + wishNorm * 0.34;
    wishBeamMat.uniforms.uTime.value = elapsed;
    wishBeamMat.uniforms.uStrength.value = wishNorm;

    // 平时偶尔飘落 1 枚悠闲花瓣
    ambientCooldown -= dt;
    if (wishTimer <= 0 && ambientCooldown <= 0) {
      ambientCooldown = 0.45;
      const p = petals[ambientDropIdx % petalCount];
      ambientDropIdx++;
      if (!p.active) {
        p.active = true;
        p.x = (pRng() - 0.5) * 4.4;
        p.y = 4.6 + pRng() * 1.8;
        p.z = (pRng() - 0.5) * 2.2;
        p.vx = (pRng() - 0.5) * 0.35;
        p.vy = -(0.45 + pRng() * 0.35);
        p.vz = 0.2 + pRng() * 0.25;
        p.life = 0;
        p.maxLife = 5.4;
      }
    }

    // 更新 120 枚 3D 花瓣雨运动
    let anyChanged = false;
    for (let i = 0; i < petalCount; i++) {
      const p = petals[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life += dt;
      const progress = p.life / p.maxLife;
      if (progress >= 1.0) {
        p.active = false;
        pDummy.position.set(0, -20, 0);
        pDummy.scale.setScalar(0.001);
        pDummy.updateMatrix();
        petalInst.setMatrixAt(i, pDummy.matrix);
        continue;
      }
      // 螺旋飘落与地面渐隐消融
      const swirlX = Math.cos(elapsed * 2.2 + p.phase) * p.swirlR * 0.65;
      const swirlZ = Math.sin(elapsed * 2.0 + p.phase) * p.swirlR * 0.55;
      p.x += (p.vx + swirlX * 0.35 - wind * 0.45) * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + swirlZ * 0.35) * dt;
      if (p.y < 0.08) {
        p.y = 0.08;
        p.vx *= 0.92;
        p.vz *= 0.92;
      }
      p.rx += p.spinX * dt;
      p.ry += p.spinY * dt;

      const fadeOut = progress > 0.72 ? (1 - (progress - 0.72) / 0.28) : Math.min(1, progress * 5);
      const sc = Math.max(0.001, p.scale * fadeOut);
      pDummy.position.set(p.x, p.y, p.z);
      pDummy.rotation.set(p.rx, p.ry, p.rz);
      pDummy.scale.setScalar(sc);
      pDummy.updateMatrix();
      petalInst.setMatrixAt(i, pDummy.matrix);
    }
    if (anyChanged) {
      petalInst.instanceMatrix.needsUpdate = true;
    }
  }

  return {
    group: root,
    worldCenter: new THREE.Vector3(TREE_CENTER_X, 2.5, -3.4),
    triggerWishBurst,
    getWishWeight: () => Math.min(1, wishTimer / 3.0),
    update,
  };
}

/* ============================================================================
 * 9 盏漂浮荷花莲灯系统（含花瓣展开、灯芯燃亮、螺旋编队漂游与水面倒影）
 * ============================================================================ */
function buildFloatingLotusLanterns(THREE, tracker, worldTex) {
  const group = new THREE.Group();
  const themes = [
    { name: '暖金流萤', core: 0xffd26a, petal: 0xfff3d6, glow: 0xffb84d, waterGlow: 0xffcf6e },
    { name: '翡翠星辉', core: 0x6ee7b7, petal: 0xd1fae5, glow: 0x34d399, waterGlow: 0x5eead4 },
    { name: '冰蓝月影', core: 0x7dd3fc, petal: 0xe0f2fe, glow: 0x38bdf8, waterGlow: 0x7dd3fc },
  ];

  // 共享几何体提升性能（曲线荷花花瓣替代尖锥）
  const padGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 16));
  const petalGeo = createCurvedLotusPetalGeo(THREE, tracker);
  const coreGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 1));
  const reflGeo = tracker.geo(new THREE.CircleGeometry(0.56, 16));
  reflGeo.rotateX(-Math.PI * 0.5);

  const padMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e5c3a, roughness: 0.75 }));
  const petalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff1f2,
    emissive: 0xffb84d,
    emissiveIntensity: 0.18,
    roughness: 0.4,
    side: THREE.DoubleSide,
  }));
  const coreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe9a3 }));
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffc864,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const reflMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.glowDisc(),
    color: 0xffcf6e,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const lotuses = [];
  const count = 9;
  for (let i = 0; i < count; i++) {
    const lGroup = new THREE.Group();
    const pad = new THREE.Mesh(padGeo, padMat);
    lGroup.add(pad);

    // 双层共 10 瓣可渐次展开的荷花花瓣
    const petalPivots = [];
    for (let layer = 0; layer < 2; layer++) {
      const n = layer === 0 ? 6 : 4;
      const rad = layer === 0 ? 0.12 : 0.06;
      for (let k = 0; k < n; k++) {
        const ang = (k / n) * Math.PI * 2 + layer * 0.52;
        const pivot = new THREE.Group();
        pivot.position.set(Math.cos(ang) * rad, 0.02, Math.sin(ang) * rad);
        pivot.rotation.y = -ang;
        const pMesh = new THREE.Mesh(petalGeo, petalMat);
        pMesh.scale.set(1.0, layer === 0 ? 1.0 : 0.78, 0.55);
        pivot.add(pMesh);
        lGroup.add(pivot);
        petalPivots.push({ pivot, layer });
      }
    }

    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = 0.15;
    lGroup.add(core);

    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.22;
    halo.scale.set(1.05, 1.05, 1);
    lGroup.add(halo);

    const refl = new THREE.Mesh(reflGeo, reflMat);
    refl.position.y = 0.012;
    lGroup.add(refl);

    // 初始在林池南北两岸自然停泊（同步新池心 POND_CENTER_X）
    const baseAng = (i / count) * Math.PI * 2 + 0.35;
    const baseRx = 1.85 + (i % 3) * 0.72;
    const baseRz = 1.95 + ((i + 1) % 3) * 0.7;
    const cx = POND_CENTER_X;
    const cz = -0.65;
    lGroup.position.set(cx + Math.cos(baseAng) * baseRx, -0.11, cz + Math.sin(baseAng) * baseRz);
    group.add(lGroup);

    lotuses.push({
      group: lGroup,
      petalPivots,
      core,
      halo,
      baseAng,
      baseRx,
      baseRz,
      speed: 0.16 + (i % 4) * 0.045,
      phase: i * 0.9,
      delay: i * 0.14,
    });
  }

  // 池面柔光主点光源（仅 1 个，随唤醒状态与色系变化）
  const pondLight = new THREE.PointLight(0xffcf6e, 0.35, 13, 1.5);
  pondLight.position.set(POND_CENTER_X, 0.85, -0.4);
  group.add(pondLight);

  let awakened = false;
  let themeIdx = 0;
  let bloomProgress = 0;
  const targetCore = new THREE.Color(themes[0].core);
  const targetPetal = new THREE.Color(themes[0].petal);
  const targetGlow = new THREE.Color(themes[0].glow);

  function interact() {
    if (!awakened) {
      awakened = true;
      themeIdx = 0;
    } else {
      themeIdx = (themeIdx + 1) % themes.length;
    }
    const th = themes[themeIdx];
    targetCore.setHex(th.core);
    targetPetal.setHex(th.petal);
    targetGlow.setHex(th.glow);
    return { awakened, theme: th, themeIdx };
  }

  function update(dt, elapsed, env) {
    const goal = awakened ? 1 : 0;
    bloomProgress += (goal - bloomProgress) * (1 - Math.exp(-dt * 2.2));

    // 平滑色系过渡
    const ck = 1 - Math.exp(-dt * 3.8);
    coreMat.color.lerp(targetCore, ck);
    petalMat.color.lerp(targetPetal, ck);
    petalMat.emissive.lerp(targetGlow, ck);
    haloMat.color.lerp(targetGlow, ck);
    reflMat.color.lerp(targetGlow, ck);
    pondLight.color.lerp(targetGlow, ck);

    const nightBoost = 0.65 + env.duskFactor * 0.45 + env.nightFactor * 0.8;
    const pulse = 0.92 + 0.08 * Math.sin(elapsed * 3.6);
    petalMat.emissiveIntensity = (0.12 + bloomProgress * 1.25) * nightBoost * pulse;
    haloMat.opacity = (0.1 + bloomProgress * 0.68) * Math.min(1.25, nightBoost) * pulse;
    reflMat.opacity = (0.08 + bloomProgress * 0.56) * Math.min(1.3, nightBoost);
    pondLight.intensity = (0.28 + bloomProgress * 2.65) * nightBoost * pulse;

    const cx = POND_CENTER_X;
    const cz = -0.65;
    for (let i = 0; i < lotuses.length; i++) {
      const lt = lotuses[i];
      // 每盏莲灯按延迟渐次展开花瓣
      const localOpen = Math.max(0, Math.min(1, bloomProgress * 1.45 - lt.delay * 0.35));
      for (const pp of lt.petalPivots) {
        const closedAng = pp.layer === 0 ? 0.25 : 0.12;
        const openAng = pp.layer === 0 ? 1.08 : 0.64;
        pp.pivot.rotation.z = -(closedAng + (openAng - closedAng) * localOpen);
      }
      lt.core.scale.setScalar(0.55 + localOpen * 0.68);
      lt.core.rotation.y = elapsed * 1.4 + lt.phase;
      lt.halo.scale.setScalar(0.7 + localOpen * 0.95);

      // 唤醒后沿溪池缓慢螺旋编队漂游
      const driftRate = 0.04 + localOpen * lt.speed;
      const ang = lt.baseAng + elapsed * driftRate;
      const spiral = 1.0 + Math.sin(elapsed * 0.45 + lt.phase) * (0.08 + localOpen * 0.14);
      const lx = cx + Math.cos(ang) * lt.baseRx * spiral;
      const lz = cz + Math.sin(ang) * lt.baseRz * spiral;
      const bob = Math.sin(elapsed * 2.1 + lt.phase) * 0.028;

      lt.group.position.set(lx, -0.11 + bob, lz);
      lt.group.rotation.y = -ang + Math.sin(elapsed * 0.9 + lt.phase) * 0.2;
    }
  }

  return {
    group,
    interact,
    getProgress: () => bloomProgress,
    getTheme: () => themes[themeIdx],
    update,
  };
}

/* ============================================================================
 * 三个连通出口的专属建筑地标构建
 * ============================================================================ */
function buildPortalLandmarks(THREE, tracker, worldTex) {
  const g = new THREE.Group();

  const ironNormP = resolvePbrNormal(THREE, tracker, worldTex, null, 'iron', 2, 2);
  const ashlarNormP = resolvePbrNormal(THREE, tracker, worldTex, null, 'ashlar', 2, 2);
  const ashlarRoughP = resolvePbrRough(THREE, tracker, worldTex, null, 'ashlar', 2, 2);
  const woodNormP = resolvePbrNormal(THREE, tracker, worldTex, null, 'walnut', 2, 1);

  // 1. 最左后方：北极铃兰花坊玻璃拱门（x: -17.2, z: -1.4）
  {
    const arch = new THREE.Group();
    arch.position.set(-17.8, 0, -1.4);
    arch.rotation.y = Math.PI * 0.5;

    const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x263244,
      ...(ironNormP ? { normalMap: ironNormP, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      roughness: 0.36,
      metalness: 0.78,
    }));
    const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.38,
      roughness: 0.1,
      metalness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    }));

    [-1.18, 1.18].forEach((ox) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.1, 3.0, 10)), ironMat);
      post.position.set(ox, 1.5, 0);
      const base = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.34, 0.28, 0.34, 0.03), ironMat);
      base.position.set(ox, 0.14, 0);
      const sidePane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.45, 2.7)), glassMat);
      sidePane.position.set(ox * 1.18, 1.45, 0);
      arch.add(post, base, sidePane);
    });
    const bow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.18, 0.085, 8, 22, Math.PI)), ironMat);
    bow.position.set(0, 3.0, 0);
    const fanGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.12, 20, 0, Math.PI)), glassMat);
    fanGlass.position.set(0, 3.0, 0);
    arch.add(bow, fanGlass);

    // 悬垂北极铃兰冷光灯珠
    const bellMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    for (let i = -2; i <= 2; i++) {
      const a = Math.PI * 0.5 + i * 0.38;
      const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 8, 8)), bellMat);
      orb.position.set(Math.cos(a) * 1.06, 3.0 + Math.sin(a) * 1.06 - 0.12, 0.08);
      arch.add(orb);
    }
    const glow = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    glow.position.set(0, 2.1, -0.35);
    glow.scale.set(3.4, 3.4, 1);
    arch.add(glow);
    g.add(arch);
  }

  // 2. 最左前方：通往圣阿斯拉学院训练场的石柱旗门（x: -17.2, z: 1.5，全石木挂 PBR 法线）
  {
    const gate = new THREE.Group();
    gate.position.set(-17.85, 0, 1.5);
    gate.rotation.y = Math.PI * 0.5;

    const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc8d2de,
      map: worldTex.stoneWall('warm'),
      ...(ashlarNormP ? { normalMap: ashlarNormP, normalScale: new THREE.Vector2(0.62, 0.62) } : {}),
      ...(ashlarRoughP ? { roughnessMap: ashlarRoughP } : {}),
      roughness: 0.80,
    }));
    const woodMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5a3b26,
      map: worldTex.woodPlanks('dark')?.map || null,
      ...(woodNormP ? { normalMap: woodNormP, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
      roughness: 0.74,
    }));
    const bannerMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.18,
      roughness: 0.65,
      side: THREE.DoubleSide,
    }));

    [-1.28, 1.28].forEach((ox) => {
      const plinth = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.64, 0.30, 0.64, 0.03), stoneMat);
      plinth.position.set(ox, 0.15, 0);
      const pier = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.48, 2.55, 0.48, 0.035), stoneMat);
      pier.position.set(ox, 1.48, 0);
      pier.castShadow = true;
      const cap = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.66, 0.20, 0.66, 0.03), stoneMat);
      cap.position.set(ox, 2.84, 0);
      const banner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.42, 1.25)), bannerMat);
      banner.position.set(ox, 1.85, 0.27);
      gate.add(plinth, pier, cap, banner);
    });
    const beam = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 3.32, 0.26, 0.30, 0.03), woodMat);
    beam.position.set(0, 3.06, 0);
    gate.add(beam);
    g.add(gate);
  }

  // 3. 最右侧：通向学院图书馆后园的精雕倒角哥特石砌尖拱门（x: 17.2, z: 0.3）
  {
    const libArch = new THREE.Group();
    libArch.position.set(17.9, 0, 0.3);
    libArch.rotation.y = -Math.PI * 0.5;

    const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc2cddc,
      map: worldTex.stoneWall('porcelain'),
      ...(ashlarNormP ? { normalMap: ashlarNormP, normalScale: new THREE.Vector2(0.64, 0.64) } : {}),
      ...(ashlarRoughP ? { roughnessMap: ashlarRoughP } : {}),
      roughness: 0.74,
    }));
    const ivyCardMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: worldTex.foliageCluster('oak'),
      color: 0xdff6da,
      transparent: true,
      alphaTest: 0.3,
      side: THREE.DoubleSide,
      roughness: 0.84,
    }));
    const ivyCardGeo = tracker.geo(new THREE.PlaneGeometry(1.05, 1.15));

    const libArchMesh = new THREE.Mesh(
      createGothicPointedArchGeo(THREE, tracker, 2.48, 3.15, 4.88, 0.58, 0.74),
      stoneMat
    );
    libArchMesh.castShadow = true;
    libArch.add(libArchMesh);

    [-1.52, 1.52].forEach((ox) => {
      const plinth = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.88, 0.38, 0.92, 0.04), stoneMat);
      plinth.position.set(ox, 0.19, 0);
      const cap = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.84, 0.20, 0.88, 0.03), stoneMat);
      cap.position.set(ox, 3.18, 0);
      libArch.add(plinth, cap);
    });
    const keystone = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.44, 0.64, 0.84, 0.035), stoneMat);
    keystone.position.set(0, 4.82, 0);
    libArch.add(keystone);

    // 拱门垂挂手绘镂空常春藤叶簇
    [[-1.35, 3.45, 0.38], [-0.92, 4.42, 0.34], [1.22, 3.72, 0.36], [1.45, 2.55, 0.38]].forEach(([ix, iy, iz], idx) => {
      for (let k = 0; k < 2; k++) {
        const tuft = new THREE.Mesh(ivyCardGeo, ivyCardMat);
        tuft.position.set(ix, iy, iz);
        tuft.rotation.set(0.12, idx * 0.5 + k * 1.15, (k === 0 ? 0.15 : -0.15));
        libArch.add(tuft);
      }
    });

    // 拱顶图书馆后园暖灯
    const lampMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf9a }));
    const lamp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.14, 8, 8)), lampMat);
    lamp.position.set(0, 4.25, 0.25);
    const halo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffcf7d,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    halo.position.set(0, 4.25, 0.25);
    halo.scale.set(2.2, 2.2, 1);
    libArch.add(lamp, halo);

    g.add(libArch);
  }

  return g;
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */
export function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = createRng(135791);

  /* --------------------------------------------------------------------------
   * 阶段一【精制】：起伏森林草地地形、蜿蜒苔藓青石小径、林池与深木弧形桥、连通出口
   * -------------------------------------------------------------------------- */

  // 1. 柔和起伏的森林草地基底（步行与草甸主区平顺 y=0，池底凹陷，外围林坡起伏）
  const groundTex = createForestGroundTex(THREE, tracker);
  const groundGeo = tracker.geo(new THREE.PlaneGeometry(58, 36, 72, 44));
  groundGeo.rotateX(-Math.PI * 0.5);
  const gPos = groundGeo.getAttribute('position');
  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i);
    const z = gPos.getZ(i);
    let y = 0;
    if (isInPond(x, z, -0.15)) {
      // 林池下凹河床
      const d = Math.hypot((x - POND_CENTER_X) / 4.1, (z + 0.65) / 4.25);
      y = -0.68 * Math.max(0.18, 1 - d * 0.72);
    } else if (z < -6.2) {
      // 后景森林坡地柔和抬升
      const t = Math.min(1, (-6.2 - z) / 11.5);
      y = t * t * 2.6 + Math.sin(x * 0.24) * 0.45 * t;
    } else if (z > 4.2) {
      // 前景微坡
      y = (z - 4.2) * 0.14;
    } else {
      // 中景微起伏但保持小径与步行区平贴
      const pz = pathCenterZ(x);
      const pathDist = Math.abs(z - pz);
      const edgeFactor = Math.min(1, Math.max(0, (pathDist - 1.2) / 2.2));
      y = (Math.sin(x * 0.28) * Math.cos(z * 0.45) * 0.08) * edgeFactor;
    }
    gPos.setY(i, y);
  }
  groundGeo.computeVertexNormals();
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: groundTex,
    color: 0xa7c49a,
    roughness: 0.92,
    metalness: 0.02,
  }));
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // 2. 精雕蜿蜒湿润苔藓青石板林间小径（倒角有机青石板双形 + 碎砾嵌缝 + 水蚀圆润青苔岸石 + 溪岸蕨丛）
  const cobble = worldTex.wetCobble();
  const cobbleNorm = resolvePbrNormal(THREE, tracker, worldTex, cobble?.map, 'cobble', 2, 2);
  const ashlarNormM = resolvePbrNormal(THREE, tracker, worldTex, null, 'ashlar', 2, 2);
  const woodNormM = resolvePbrNormal(THREE, tracker, worldTex, null, 'walnut', 2, 2);
  const woodRoughM = resolvePbrRough(THREE, tracker, worldTex, null, 'walnut', 2, 2);

  const cobbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cobble?.map || null,
    roughnessMap: cobble?.roughnessMap || resolvePbrRough(THREE, tracker, worldTex, null, 'cobble', 2, 2),
    ...(cobbleNorm ? { normalMap: cobbleNorm, normalScale: new THREE.Vector2(0.58, 0.58) } : {}),
    color: 0xbccad8,
    roughness: 0.58,
    metalness: 0.08,
  }));
  const slabGeoA = createOrganicFlagstoneGeo(THREE, tracker, 0);
  const slabGeoB = createOrganicFlagstoneGeo(THREE, tracker, 1);
  // 彻底替换原 DodecahedronGeometry(0.24, 0) + flatShading:true，使用 2 种高细分水蚀圆润溪石！
  const mossRockGeo = createSmoothRiverBoulderGeo(THREE, tracker, 1.4);
  const mossRockGeoB = createSmoothRiverBoulderGeo(THREE, tracker, 3.7);
  const mossRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x627e68,
    ...(cobbleNorm ? { normalMap: cobbleNorm, normalScale: new THREE.Vector2(0.48, 0.48) } : {}),
    roughness: 0.84,
    metalness: 0.04,
  }));

  // 林径底层湿润碎石苔土垫层（顺着蜿蜒曲线柔和承托青石板）
  const pathBedPts = [];
  for (let px = -14.2; px <= 17.5; px += 1.2) {
    if (px > POND_CENTER_X - 3.3 && px < POND_CENTER_X + 3.3) continue;
    pathBedPts.push([px, pathCenterZ(px)]);
  }
  const pebbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x52645a,
    ...(cobbleNorm ? { normalMap: cobbleNorm, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    roughness: 0.88,
  }));

  const slabPositionsA = [];
  const slabPositionsB = [];
  const pushSlab = (sp, idx) => {
    if (idx % 2 === 0) slabPositionsA.push(sp);
    else slabPositionsB.push(sp);
  };
  let sCounter = 0;
  // 主径有机倒角石板（桥段交由弧形木桥承接）
  for (let x = -12.6; x <= 17.4; x += 0.88) {
    if (x > POND_CENTER_X - 3.2 && x < POND_CENTER_X + 3.2) continue;
    const z = pathCenterZ(x);
    pushSlab({ x, z, sx: 1.02 + rng() * 0.32, sz: 0.88 + rng() * 0.28, rot: rng() * Math.PI }, sCounter++);
    // 交错辅石板与边缘嵌石
    if (rng() > 0.36) {
      const side = rng() > 0.5 ? 1 : -1;
      pushSlab({
        x: x + (rng() - 0.5) * 0.34,
        z: z + side * (0.54 + rng() * 0.22),
        sx: 0.58 + rng() * 0.26,
        sz: 0.54 + rng() * 0.22,
        rot: rng() * Math.PI,
      }, sCounter++);
    }
  }
  // 左侧双支路石板（通向花坊 z=-1.4 与 训练场 z=1.5）
  for (let s = 0; s <= 6; s++) {
    const t = s / 6;
    const x = -12.4 - t * 4.8;
    const zTop = 0.12 * (1 - t) + (-1.4) * t;
    const zBot = 0.12 * (1 - t) + 1.5 * t;
    pushSlab({ x, z: zTop, sx: 0.92, sz: 0.78, rot: rng() * Math.PI }, sCounter++);
    pushSlab({ x, z: zBot, sx: 0.96, sz: 0.82, rot: rng() * Math.PI }, sCounter++);
  }
  // 通往三姐妹纪念碑亭台阶的仪式青石板
  [[TREE_CENTER_X, -0.18], [TREE_CENTER_X, -0.72], [TREE_CENTER_X - 0.52, -0.52], [TREE_CENTER_X + 0.52, -0.52]].forEach(([sx, sz]) => {
    pushSlab({ x: sx, z: sz, sx: 1.05, sz: 0.76, rot: 0.15 }, sCounter++);
  });

  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  [[slabGeoA, slabPositionsA], [slabGeoB, slabPositionsB]].forEach(([sGeo, list]) => {
    const inst = new THREE.InstancedMesh(sGeo, cobbleMat, list.length);
    inst.receiveShadow = true;
    list.forEach((sp, i) => {
      dummy.position.set(sp.x, 0.015, sp.z);
      dummy.rotation.set(0, sp.rot, 0);
      dummy.scale.set(sp.sx, 1, sp.sz);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      const shade = 0.84 + rng() * 0.24;
      tmpCol.setRGB(shade * 0.92, shade * 0.97, shade);
      inst.setColorAt(i, tmpCol);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    group.add(inst);
  });

  // 路缘与溪岸水蚀圆润青苔叠石（双形态有机圆石，分主块岸石与嵌套碎卵石两层！）
  const edgeRocksA = [];
  const edgeRocksB = [];
  for (let x = -16.2; x <= 16.2; x += 1.35) {
    if (x > POND_CENTER_X - 3.9 && x < POND_CENTER_X + 3.9) continue;
    const pz = pathCenterZ(x);
    edgeRocksA.push({ x: x + (rng() - 0.5) * 0.38, y: 0.05, z: pz - 1.15 - rng() * 0.35, sc: 0.68 + rng() * 0.62 });
    edgeRocksB.push({ x: x + (rng() - 0.5) * 0.38, y: 0.05, z: pz + 1.12 + rng() * 0.35, sc: 0.64 + rng() * 0.58 });
  }
  // 环绕林池水岸的多层次自然圆润青苔溪石（主块岸石 + 半浸水浅岸鹅卵石）
  for (let i = 0; i < 64; i++) {
    const ang = (i / 64) * Math.PI * 2;
    const rx = 4.25 + Math.sin(ang * 3) * 0.50 + (rng() - 0.5) * 0.26;
    const rz = 4.40 + Math.cos(ang * 2) * 0.42 + (rng() - 0.5) * 0.24;
    const px = POND_CENTER_X + Math.cos(ang) * rx;
    const pz = -0.65 + Math.sin(ang) * rz;
    if (Math.abs(pz) < 1.35 && (px < POND_CENTER_X - 2.4 || px > POND_CENTER_X + 2.4)) continue; // 桥头让位
    const rk = { x: px, y: -0.04 + rng() * 0.14, z: pz, sc: 0.95 + rng() * 1.18 };
    if (i % 2 === 0) edgeRocksA.push(rk);
    else edgeRocksB.push(rk);
    // 伴生嵌套小溪卵石
    if (i % 3 === 0) {
      edgeRocksB.push({
        x: px + (rng() - 0.5) * 0.62,
        y: -0.08 + rng() * 0.08,
        z: pz + (rng() - 0.5) * 0.58,
        sc: 0.48 + rng() * 0.45,
      });
    }
  }
  [[mossRockGeo, edgeRocksA, mossRockMat], [mossRockGeoB, edgeRocksB, pebbleMat]].forEach(([rGeo, list, mat]) => {
    const rInst = new THREE.InstancedMesh(rGeo, mat, list.length);
    rInst.receiveShadow = true;
    list.forEach((rk, i) => {
      dummy.position.set(rk.x, rk.y, rk.z);
      dummy.rotation.set((rng() - 0.5) * 0.24, rng() * Math.PI * 2, (rng() - 0.5) * 0.24);
      dummy.scale.set(rk.sc * 1.42, rk.sc * 0.68, rk.sc * 1.16);
      dummy.updateMatrix();
      rInst.setMatrixAt(i, dummy.matrix);
      tmpCol.setHex(rng() > 0.42 ? 0x5c7e62 : 0x768592).offsetHSL(0, 0, (rng() - 0.5) * 0.10);
      rInst.setColorAt(i, tmpCol);
    });
    rInst.instanceMatrix.needsUpdate = true;
    if (rInst.instanceColor) rInst.instanceColor.needsUpdate = true;
    group.add(rInst);
  });

  // 岸石与林径边缘穿插的秘境曲线羽状蕨叶丛（吉卜力幽林层次点睛！）
  const bankFernGeo = createForestFernFrondGeo(THREE, tracker);
  const bankFernMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.68,
    side: THREE.DoubleSide,
  }));
  const bankFernCenters = [
    [-12.8, -1.65], [-9.6, -2.55], [-5.4, -2.65], [1.6, -2.45],
    [POND_CENTER_X - 4.15, -2.0], [POND_CENTER_X - 3.3, -3.9], [POND_CENTER_X + 3.4, -3.5],
    [POND_CENTER_X + 4.1, -2.1], [POND_CENTER_X - 3.5, 2.55], [POND_CENTER_X + 3.4, 2.25],
    [13.0, -2.25], [15.4, -1.55],
  ];
  const fernFrondsPerClump = 7;
  const bankFernInst = new THREE.InstancedMesh(bankFernGeo, bankFernMat, bankFernCenters.length * fernFrondsPerClump);
  let bfIdx = 0;
  bankFernCenters.forEach(([fx, fz], ci) => {
    for (let k = 0; k < fernFrondsPerClump; k++) {
      const a = ci * 0.9 + (k / fernFrondsPerClump) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      dummy.position.set(fx, 0.02, fz);
      dummy.rotation.set(-0.08 - (k % 2) * 0.22, a, (rng() - 0.5) * 0.12);
      const sc = 0.72 + rng() * 0.42;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      bankFernInst.setMatrixAt(bfIdx, dummy.matrix);
      tmpCol.setHex(k % 2 === 0 ? 0x2a663b : 0x3b844c).offsetHSL(0, 0, (rng() - 0.5) * 0.06);
      bankFernInst.setColorAt(bfIdx, tmpCol);
      bfIdx++;
    }
  });
  bankFernInst.instanceMatrix.needsUpdate = true;
  if (bankFernInst.instanceColor) bankFernInst.instanceColor.needsUpdate = true;
  group.add(bankFernInst);

  // 3. 清澈萤火林池（右中景优雅入画：GLSL 水波 + 专属荧光波纹叠层 + 5 块有机青石汀步石 + 深木弧形小桥）
  const pondWidth = 9.4;
  const pondDepth = 9.4;
  const water = H.createWaterPlane(tracker, {
    width: pondWidth,
    depth: pondDepth,
    deepColor: 0x0b2c3d,
    shallowColor: 0x1e6b78,
    moonPath: true,
  });
  water.mesh.position.set(POND_CENTER_X, -0.14, -0.65);
  group.add(water.mesh);

  const pondGlow = createPondGlowOverlay(THREE, tracker, pondWidth, pondDepth);
  pondGlow.mesh.position.set(POND_CENTER_X, -0.115, -0.65);
  group.add(pondGlow.mesh);

  // 优雅深木弧形小桥横跨林池（保留 world-helpers.js 全局升维调用！）
  const bridgeLen = 6.2;
  const bridge = H.createArchedBridge(tracker, {
    length: bridgeLen,
    width: 2.7,
    archHeight: 0.96,
    style: 'timber',
  });
  bridge.position.set(POND_CENTER_X, 0.02, 0.0);
  group.add(bridge);

  // 桥头 4 根扶手横梁与悬灯柱（挂木纹 PBR 法线 + 弧檐灯帽 + 曲线藤蔓花饰）
  const timberDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3f2718,
    map: worldTex.woodPlanks('dark')?.map || null,
    ...(woodNormM ? { normalMap: woodNormM, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    ...(woodRoughM ? { roughnessMap: woodRoughM } : {}),
    roughness: 0.72,
  }));
  const bridgeLampMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffc668,
    emissiveIntensity: 1.35,
    roughness: 0.24,
  }));
  const bridgeCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.20, 0.0),
    new THREE.Vector2(0.15, 0.05),
    new THREE.Vector2(0.08, 0.11),
    new THREE.Vector2(0.02, 0.17),
  ], 8));
  const bridgeHalos = [];
  // 顺着桥拱铺设双侧弯曲扶手木栏
  [-1.24, 1.24].forEach((rz) => {
    const railPts = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      railPts.push(new THREE.Vector3(POND_CENTER_X + (t - 0.5) * bridgeLen, 0.92 + Math.sin(t * Math.PI) * 0.96, rz));
    }
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const rail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(railCurve, 20, 0.055, 7, false)), timberDarkMat);
    group.add(rail);
  });
  // 桥头四隅雕灯桩
  const bHalf = bridgeLen * 0.5 - 0.05;
  [[POND_CENTER_X - bHalf, -1.24], [POND_CENTER_X - bHalf, 1.24], [POND_CENTER_X + bHalf, -1.24], [POND_CENTER_X + bHalf, 1.24]].forEach(([bx, bz]) => {
    const post = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.19, 1.38, 0.19, 0.022), timberDarkMat);
    post.position.set(bx, 0.69, bz);
    const lantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.08, 0.24, 8)), bridgeLampMat);
    lantern.position.set(bx, 1.5, bz);
    const cap = new THREE.Mesh(bridgeCapGeo, timberDarkMat);
    cap.position.set(bx, 1.61, bz);
    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffcf78,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const hSp = new THREE.Sprite(hMat);
    hSp.position.set(bx, 1.5, bz);
    hSp.scale.set(1.25, 1.25, 1);
    bridgeHalos.push(hMat);
    group.add(post, lantern, cap, hSp);
  });

  // 桥头与桥拱两侧垂挂曲线藤叶与雕花淡金小花（消灭低模多面体藤球！）
  const bridgeVineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x26663a, roughness: 0.72, side: THREE.DoubleSide }));
  const bridgeBlossomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfde047,
    emissiveIntensity: 0.34,
    roughness: 0.4,
    side: THREE.DoubleSide,
  }));
  const vineLeafGeo = createSculptedLaurelLeafGeo(THREE, tracker, 0.14, 0.22);
  const vineFlowerGeo = createCarvedStoneRosetteGeo(THREE, tracker);
  [
    [POND_CENTER_X - 2.75, 1.08, -1.26], [POND_CENTER_X - 1.75, 1.48, -1.26],
    [POND_CENTER_X + 1.65, 1.5, -1.26], [POND_CENTER_X + 2.7, 1.12, -1.26],
    [POND_CENTER_X - 2.45, 1.16, 1.26], [POND_CENTER_X + 2.25, 1.24, 1.26],
  ].forEach(([vx, vy, vz], idx) => {
    for (let k = 0; k < 5; k++) {
      const leaf = new THREE.Mesh(vineLeafGeo, bridgeVineMat);
      leaf.position.set(vx + (k - 2) * 0.11, vy - k * 0.11, vz + (vz > 0 ? 0.04 : -0.04));
      leaf.rotation.set(0.28, (k - 2) * 0.35, Math.PI + (k % 2 === 0 ? 0.32 : -0.32));
      group.add(leaf);
    }
    const fl = new THREE.Mesh(vineFlowerGeo, bridgeBlossomMat);
    fl.position.set(vx + (idx % 2 === 0 ? 0.08 : -0.08), vy - 0.12, vz + (vz > 0 ? 0.10 : -0.10));
    fl.scale.setScalar(0.85);
    group.add(fl);
  });

  // 5 块水蚀倒角青石「汀步石」（木桥南端亲水浅湾弧线，挂湿石 PBR 法线）
  const stepStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9faebe,
    map: cobble?.map || null,
    roughnessMap: cobble?.roughnessMap || resolvePbrRough(THREE, tracker, worldTex, null, 'cobble', 2, 2),
    ...(cobbleNorm ? { normalMap: cobbleNorm, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    roughness: 0.38,
    metalness: 0.12,
  }));
  const steppingStones = [
    [POND_CENTER_X - 2.45, 1.68, 0.92],
    [POND_CENTER_X - 1.3, 2.05, 1.02],
    [POND_CENTER_X - 0.1, 2.28, 0.96],
    [POND_CENTER_X + 1.12, 2.12, 0.98],
    [POND_CENTER_X + 2.25, 1.72, 0.88],
  ];
  steppingStones.forEach(([sx, sz, sc], idx) => {
    const st = new THREE.Mesh(idx % 2 === 0 ? slabGeoA : slabGeoB, stepStoneMat);
    st.position.set(sx, -0.08, sz);
    st.scale.set(sc * 1.04, 2.6, sc * 0.92);
    st.rotation.y = idx * 0.95;
    st.receiveShadow = true;
    group.add(st);
  });

  // 4. 连通出口（严格调用 H.buildPortalsFromMeta 并附专属拱门地标）
  const portalPack = H.buildPortalsFromMeta(tracker, group, meta, {
    flowerhouse: { x: -17.2, z: -1.4, spawnX: -15.0, spawnZ: -1.1, radius: 2.2, color: 0xa5f3fc },
    training_field: { x: -17.2, z: 1.5, spawnX: -15.0, spawnZ: 1.2, radius: 2.2, color: 0xfbbf24 },
    library: { x: 17.2, z: 0.3, spawnX: 15.0, spawnZ: 0.3, radius: 2.2, color: 0x93c5fd },
  }, SCENE_META.walkBounds);
  // 黄金三段式默认出生点：左路标石碑 — 中并肩之树 — 右萤火池木桥优雅同框，主角全身100%无遮挡！
  portalPack.spawns.default = [-0.6, 0.55];
  group.add(buildPortalLandmarks(THREE, tracker, worldTex));

  /* --------------------------------------------------------------------------
   * 阶段二【再精细化】：视觉主角双生树、大片金蓝野花草海、多树种林冠、石灯阵、
   *                    岸边芦苇荷叶、古路标与毕业生石碑、长椅、落叶堆、远林幕布与前景层次
   * -------------------------------------------------------------------------- */

  // 5. 「并肩的树·三姐妹纪念树」视觉主角
  const sistersTree = buildSistersMemorialTree(THREE, tracker, worldTex);
  group.add(sistersTree.group);

  // 6. 大面积风动金黄与淡蓝野花草海（760 株，避开青石径与溪池）
  const meadow = H.createWildflowerMeadow(tracker, {
    minX: -20,
    maxX: 20,
    minZ: -7.0,
    maxZ: 4.1,
    count: 760,
    grassColor: 0x3b7838,
    flowerColors: [0xfef08a, 0x93c5fd, 0xffffff, 0xd8b4fe],
    excludePath: shouldExcludeMeadow,
  });
  group.add(meadow.group);

  // 7. 两排苔藓石灯笼阵（8 座，前景原 (-4.6, 2.0) 外移至 (-6.3, 2.25)，彻底确保默认出生点主角全身100%无遮挡，并收敛光球过曝）
  const lanternSpecs = [
    { x: -14.2, z: -2.0, h: 1.65, light: false },
    { x: -11.8, z: 2.1, h: 1.68, light: true },
    { x: -6.5, z: -2.45, h: 1.64, light: false },
    { x: -6.3, z: 2.25, h: 1.56, light: false },
    { x: 2.1, z: -1.65, h: 1.78, light: true }, // 主交互石灯
    { x: 2.6, z: 2.2, h: 1.62, light: false },
    { x: 11.8, z: -1.8, h: 1.72, light: true },
    { x: 14.8, z: 1.8, h: 1.65, light: false },
  ];
  const stoneLanterns = [];
  const lanternGroundGlowGeo = tracker.geo(new THREE.CircleGeometry(1.55, 16));
  lanternGroundGlowGeo.rotateX(-Math.PI * 0.5);

  lanternSpecs.forEach((ls, idx) => {
    const sl = H.createStoneLantern(tracker, {
      height: ls.h,
      color: 0xffd27d,
      withLight: ls.light,
    });
    sl.group.position.set(ls.x, 0, ls.z);
    sl.group.rotation.y = (idx % 2 === 0 ? 0.18 : -0.22);

    // 底座青苔小石簇
    for (let m = 0; m < 3; m++) {
      const a = m * 2.1 + idx;
      const rk = new THREE.Mesh(mossRockGeo, mossRockMat);
      rk.position.set(Math.cos(a) * 0.34, 0.08, Math.sin(a) * 0.34);
      rk.scale.set(0.65, 0.42, 0.58);
      sl.group.add(rk);
    }

    // 额外可控的驱雾暖金增强光环与地面暖晕
    const boostHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc466,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const boostHalo = new THREE.Sprite(boostHaloMat);
    boostHalo.position.y = ls.h * 0.84;
    boostHalo.scale.set(3.1, 3.1, 1);
    sl.group.add(boostHalo);

    const gndGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex.glowDisc(),
      color: 0xffbe5c,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const gndGlow = new THREE.Mesh(lanternGroundGlowGeo, gndGlowMat);
    gndGlow.position.y = 0.025;
    sl.group.add(gndGlow);

    // 安全获取内部 PointLight、核心发光材质，并适度柔化原生灯晕避免过曝洗白铭牌与石碑
    let innerLight = null;
    let innerCoreMat = null;
    sl.group.traverse((obj) => {
      if (obj.isPointLight) innerLight = obj;
      if (obj.isSprite && obj !== boostHalo) {
        obj.scale.set(1.28, 1.28, 1);
      }
      if (obj.isMesh && obj.material && obj.material.emissive && obj.material.emissiveIntensity >= 1.5) {
        innerCoreMat = obj.material;
      }
    });

    group.add(sl.group);
    stoneLanterns.push({
      handle: sl,
      boostHaloMat,
      boostHalo,
      gndGlowMat,
      innerLight,
      innerCoreMat,
      order: idx,
      litVal: 0,
    });
  });

  // 8. 多树种林冠构图（白桦 birch / 苍翠古橡 oak / 红枫 mapleRed / 冰蓝枫 mapleBlue）
  const treeDefs = [
    // 后排中远景深层树林
    { style: 'birch', x: -16.8, z: -6.2, s: 1.22, seed: 11 },
    { style: 'mapleRed', x: -13.4, z: -5.4, s: 1.15, seed: 12 },
    { style: 'oak', x: -9.8, z: -7.4, s: 1.38, seed: 13 },
    { style: 'birch', x: -7.2, z: -4.8, s: 1.05, seed: 14 },
    { style: 'mapleBlue', x: -5.2, z: -8.6, s: 1.32, seed: 15 },
    { style: 'oak', x: 1.2, z: -7.8, s: 1.42, seed: 16 },
    { style: 'birch', x: 3.4, z: -5.2, s: 1.12, seed: 17 },
    { style: 'mapleBlue', x: 6.4, z: -7.6, s: 1.28, seed: 18 },
    { style: 'mapleRed', x: 11.4, z: -6.8, s: 1.25, seed: 19 },
    { style: 'oak', x: 14.8, z: -5.6, s: 1.32, seed: 20 },
    { style: 'birch', x: 17.6, z: -6.8, s: 1.18, seed: 21 },
    // 中景侧翼点题树
    { style: 'mapleRed', x: -12.6, z: -2.9, s: 0.96, seed: 22 },
    { style: 'mapleBlue', x: 14.2, z: -2.8, s: 0.98, seed: 23 },
    { style: 'birch', x: -15.6, z: 3.5, s: 0.92, seed: 24 },
    { style: 'oak', x: 16.5, z: 3.6, s: 0.96, seed: 25 },
    // 前景微景深边缘树影（不挡中央视线，强效提升 HD-2D 景深）
    { style: 'mapleRed', x: -17.2, z: 5.4, s: 0.9, seed: 26 },
    { style: 'mapleBlue', x: 15.8, z: 5.6, s: 0.88, seed: 27 },
  ];
  const trees = [];
  treeDefs.forEach((td) => {
    const t = H.createStylizedTree(tracker, { style: td.style, scale: td.s, seed: td.seed });
    const groundY = td.z < -6.2 ? Math.pow(Math.min(1, (-6.2 - td.z) / 11.5), 2) * 2.2 : 0;
    t.group.position.set(td.x, groundY, td.z);
    group.add(t.group);
    trees.push(t);
  });

  // 9. 中远景秘境灌木林缘层次 + 两层吉卜力雾岭幽林剪影幕布（彻底消灭圆锥远山与突兀草边！）
  if (typeof H.createLayeredFoliageCluster === 'function') {
    const woodlandEdgeSpecs = [
      { x: -16.5, z: -8.6, style: 'oak', w: 5.2, h: 2.6, seed: 101 },
      { x: -11.0, z: -9.8, style: 'mapleRed', w: 5.8, h: 2.9, seed: 102 },
      { x: -4.8, z: -10.8, style: 'mapleBlue', w: 6.2, h: 3.1, seed: 103 },
      { x: 1.8, z: -10.4, style: 'oak', w: 6.4, h: 3.0, seed: 104 },
      { x: 8.6, z: -9.8, style: 'mapleBlue', w: 6.0, h: 2.9, seed: 105 },
      { x: 15.2, z: -8.8, style: 'mapleRed', w: 5.6, h: 2.7, seed: 106 },
    ];
    woodlandEdgeSpecs.forEach((ws) => {
      const bush = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: ws.style,
        width: ws.w,
        height: ws.h,
        depth: 2.4,
        layers: 7,
        seed: ws.seed,
        withShadow: false,
      });
      const gy = Math.pow(Math.min(1, (-6.2 - ws.z) / 11.5), 2) * 2.2;
      bush.group.position.set(ws.x, gy - 0.15, ws.z);
      group.add(bush.group);
    });
  }

  const farForest1Mat = tracker.mat(new THREE.MeshBasicMaterial({
    map: createDistantForestTex(THREE, tracker, 0),
    color: 0xffffff,
    transparent: true,
    opacity: 0.90,
    depthWrite: false,
  }));
  const farForest1 = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(82, 19)), farForest1Mat);
  farForest1.position.set(0, 7.2, -19.5);
  group.add(farForest1);

  const farForest2Mat = tracker.mat(new THREE.MeshBasicMaterial({
    map: createDistantForestTex(THREE, tracker, 1),
    color: 0xffffff,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
  }));
  const farForest2 = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(102, 23)), farForest2Mat);
  farForest2.position.set(0, 8.8, -28.5);
  group.add(farForest2);

  // 10. 岸边摇曳芦苇与水面荷叶 + 9 盏漂浮荷花莲灯
  const reedsGroup = new THREE.Group();
  const reedMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.85 }));
  const reedHeadMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8b6b42, roughness: 0.9 }));
  const reedStemGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.028, 1.35, 5));
  reedStemGeo.translate(0, 0.675, 0);
  const reedHeadGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.032, 0.24, 6));
  const reedClusters = [
    [POND_CENTER_X - 3.9, -2.5], [POND_CENTER_X - 3.4, -3.6], [POND_CENTER_X - 2.1, -4.3],
    [POND_CENTER_X + 2.9, -4.0], [POND_CENTER_X + 3.9, -2.6],
    [POND_CENTER_X - 3.6, 2.2], [POND_CENTER_X - 2.9, 3.0],
    [POND_CENTER_X + 3.1, 2.3], [POND_CENTER_X + 3.8, 1.4],
  ];
  const reedTufts = [];
  reedClusters.forEach(([rx, rz], ci) => {
    const tuft = new THREE.Group();
    tuft.position.set(rx, -0.1, rz);
    for (let k = 0; k < 6; k++) {
      const stem = new THREE.Mesh(reedStemGeo, reedMat);
      const ox = (rng() - 0.5) * 0.55;
      const oz = (rng() - 0.5) * 0.55;
      const sc = 0.72 + rng() * 0.52;
      stem.position.set(ox, 0, oz);
      stem.scale.set(1, sc, 1);
      stem.rotation.set((rng() - 0.5) * 0.22, rng() * Math.PI, (rng() - 0.5) * 0.24);
      tuft.add(stem);
      if (k % 2 === 0) {
        const head = new THREE.Mesh(reedHeadGeo, reedHeadMat);
        head.position.set(ox, 1.24 * sc, oz);
        tuft.add(head);
      }
    }
    reedsGroup.add(tuft);
    reedTufts.push({ group: tuft, phase: ci * 0.85 });
  });
  group.add(reedsGroup);

  // 散落水面的绿荷叶
  const lilyPadGeo = tracker.geo(new THREE.CircleGeometry(0.36, 12, 0.25, Math.PI * 1.86));
  lilyPadGeo.rotateX(-Math.PI * 0.5);
  const lilyPadMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x226840, roughness: 0.72, side: THREE.DoubleSide }));
  [
    [POND_CENTER_X - 2.7, -2.1, 1.1], [POND_CENTER_X - 2.0, -2.6, 0.85],
    [POND_CENTER_X + 1.9, -2.8, 1.05], [POND_CENTER_X + 2.6, -2.2, 0.8],
    [POND_CENTER_X - 1.7, 2.7, 0.95], [POND_CENTER_X + 1.6, 2.65, 1.15],
    [POND_CENTER_X - 0.7, -3.4, 0.9], [POND_CENTER_X + 0.8, -3.1, 1.0],
  ].forEach(([lx, lz, ls], i) => {
    const lp = new THREE.Mesh(lilyPadGeo, lilyPadMat);
    lp.position.set(lx, -0.122, lz);
    lp.rotation.y = i * 1.3;
    lp.scale.setScalar(ls);
    group.add(lp);
  });

  // 9 盏漂浮荷花莲灯系统
  const lotusSystem = buildFloatingLotusLanterns(THREE, tracker, worldTex);
  group.add(lotusSystem.group);

  // 11. 古木方向路标、毕业生青苔刻字石碑、两张木长椅、左侧红枫落叶堆
  const steleAndSign = new THREE.Group();
  group.add(steleAndSign);

  // 木制古路标（左段黄金三分位 x: -10.0, z: -1.75，挂胡桃木 PBR 法线 + 石座）
  const signGroup = new THREE.Group();
  signGroup.position.set(-10.0, 0, -1.75);
  const signPostMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4e3220,
    map: worldTex.woodPlanks('dark')?.map || null,
    ...(woodNormM ? { normalMap: woodNormM, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    ...(woodRoughM ? { roughnessMap: woodRoughM } : {}),
    roughness: 0.80,
  }));
  const signStoneBase = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.36, 0.22, 0.36, 0.03), cobbleMat);
  signStoneBase.position.y = 0.11;
  const signPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.11, 2.35, 10)), signPostMat);
  signPost.position.y = 1.18;
  signPost.castShadow = true;
  const signFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), signPostMat);
  signFinial.position.y = 2.40;
  signGroup.add(signStoneBase, signPost, signFinial);

  const boards = [
    { text: '北极铃兰花坊', y: 2.02, ry: 0.28, left: true },
    { text: '学院训练场', y: 1.62, ry: -0.22, left: true },
    { text: '星穹图书馆', y: 1.24, ry: -0.14, left: false },
  ];
  boards.forEach((bd) => {
    const tex = createSignboardTex(THREE, tracker, bd.text, bd.left);
    const bMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tex,
      ...(woodNormM ? { normalMap: woodNormM, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      roughness: 0.72,
    }));
    const board = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.18, 0.30, 0.065, 0.012), bMat);
    board.position.set(bd.left ? -0.32 : 0.32, bd.y, 0.08);
    board.rotation.y = bd.ry;
    signGroup.add(board);
  });
  steleAndSign.add(signGroup);

  // 毕业生刻字青苔石碑（左段黄金三分位 x: -8.7, z: -1.85，倒角基座 + 石雕拱帽 + PBR 石材法线）
  const steleGroup = new THREE.Group();
  steleGroup.position.set(-8.7, 0, -1.85);
  steleGroup.rotation.y = 0.16;
  const steleTexPack = createGraduateSteleTex(THREE, tracker);
  const steleStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa2aebd,
    map: worldTex.stoneWall('porcelain'),
    ...(ashlarNormM ? { normalMap: ashlarNormM, normalScale: new THREE.Vector2(0.65, 0.65) } : {}),
    roughness: 0.84,
  }));
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTexPack.baseTex,
    emissiveMap: steleTexPack.runeTex,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.04,
    ...(ashlarNormM ? { normalMap: ashlarNormM, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
    roughness: 0.8,
  }));

  const stelePedestal1 = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.48, 0.18, 0.74, 0.03), steleStoneMat);
  stelePedestal1.position.y = 0.09;
  const stelePedestal = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.28, 0.20, 0.58, 0.028), steleStoneMat);
  stelePedestal.position.y = 0.26;
  const steleBody = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.06, 1.72, 0.32, 0.03), steleStoneMat);
  steleBody.position.y = 1.14;
  steleBody.castShadow = true;
  // 精准弧顶半圆柱 + 雕花眉檐环
  const steleCap = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.52, 0.52, 0.32, 20, 1, false, Math.PI * 0.5, Math.PI)),
    steleStoneMat
  );
  steleCap.rotation.x = Math.PI * 0.5;
  steleCap.position.y = 2.00;
  const steleArchHood = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.048, 8, 22, Math.PI)), steleStoneMat);
  steleArchHood.position.set(0, 2.00, 0.14);
  const steleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.96, 1.56)), steleFaceMat);
  steleFace.position.set(0, 1.16, 0.168);
  steleGroup.add(stelePedestal1, stelePedestal, steleBody, steleCap, steleArchHood, steleFace);

  // 石碑拂苔时上浮的 28 枚星蓝微尘粒子（InstancedMesh）
  const dustCount = 28;
  const dustGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  const dustMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustInst = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  const steleDust = [];
  for (let i = 0; i < dustCount; i++) {
    steleDust.push({
      active: false,
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 2.2,
    });
    dummy.position.set(0, -20, 0);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    dustInst.setMatrixAt(i, dummy.matrix);
  }
  dustInst.instanceMatrix.needsUpdate = true;
  steleGroup.add(dustInst);
  steleAndSign.add(steleGroup);

  function triggerSteleDust() {
    for (let i = 0; i < dustCount; i++) {
      const d = steleDust[i];
      d.active = true;
      d.x = (rng() - 0.5) * 1.1;
      d.y = 0.45 + rng() * 1.45;
      d.z = 0.22 + rng() * 0.28;
      d.vx = (rng() - 0.5) * 0.42;
      d.vy = 0.45 + rng() * 0.62;
      d.vz = 0.12 + rng() * 0.28;
      d.life = 0;
      d.maxLife = 1.8 + rng() * 1.1;
    }
  }

  // 林下青苔古木桩（挂树皮木纹 PBR 法线）与 4 簇圆顶伞状蓝绿林间萤菇
  const stumpMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3423,
    map: worldTex.woodPlanks('dark')?.map || null,
    ...(woodNormM ? { normalMap: woodNormM, normalScale: new THREE.Vector2(0.6, 0.6) } : {}),
    roughness: 0.9,
  }));
  const stumpTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8b6b49,
    ...(woodNormM ? { normalMap: woodNormM, normalScale: new THREE.Vector2(0.35, 0.35) } : {}),
    roughness: 0.85,
  }));
  const stump = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.56, 0.56, 12)), stumpMat);
  stump.position.set(-6.4, 0.28, -2.55);
  const stumpTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.41, 12)), stumpTopMat);
  stumpTop.rotation.x = -Math.PI * 0.5;
  stumpTop.position.set(-6.4, 0.565, -2.55);
  group.add(stump, stumpTop);

  const shroomStemGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.028, 0.14, 8));
  const shroomCapGeo = createMushroomCapGeo(THREE, tracker);
  const shroomStemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.6 }));
  const shroomCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: 0x34d399,
    emissiveIntensity: 0.65,
    roughness: 0.32,
  }));
  [[-6.1, -2.3], [-3.8, -2.85], [3.1, -2.55], [13.2, -2.45]].forEach(([mx, mz], ci) => {
    for (let k = 0; k < 4; k++) {
      const sc = 0.72 + (k % 3) * 0.34;
      const ox = mx + Math.cos(k * 1.7 + ci) * 0.26;
      const oz = mz + Math.sin(k * 1.7 + ci) * 0.22;
      const stem = new THREE.Mesh(shroomStemGeo, shroomStemMat);
      stem.position.set(ox, 0.07 * sc, oz);
      stem.scale.setScalar(sc);
      const cap = new THREE.Mesh(shroomCapGeo, shroomCapMat);
      cap.position.set(ox, 0.135 * sc, oz);
      cap.scale.setScalar(sc);
      group.add(stem, cap);
    }
  });

  // 两张优雅木长椅
  const bench1 = H.createWoodenBench(tracker, { scale: 1.0 });
  bench1.position.set(0.9, 0, -2.25);
  bench1.rotation.y = -0.22;
  const bench2 = H.createWoodenBench(tracker, { scale: 1.0 });
  bench2.position.set(13.8, 0, -1.75);
  bench2.rotation.y = -0.42;
  group.add(bench1, bench2);

  // 左侧古红枫旁落地红枫叶堆（InstancedMesh 65 片，支持玩家靠近轻微旋起）
  const fallenLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.28, 0.28));
  fallenLeafGeo.rotateX(-Math.PI * 0.5);
  const fallenLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.leafSprite('maple'),
    transparent: true,
    alphaTest: 0.2,
    roughness: 0.72,
    side: THREE.DoubleSide,
  }));
  const fallenCount = 65;
  const fallenLeaves = [];
  const fallenInst = new THREE.InstancedMesh(fallenLeafGeo, fallenLeafMat, fallenCount);
  for (let i = 0; i < fallenCount; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = rng() * 2.6;
    const lx = -12.4 + Math.cos(ang) * rad;
    const lz = -2.2 + Math.sin(ang) * rad * 0.8;
    fallenLeaves.push({
      x: lx,
      z: lz,
      rotY: rng() * Math.PI * 2,
      sc: 0.7 + rng() * 0.85,
      phase: rng() * Math.PI * 2,
    });
    dummy.position.set(lx, 0.03 + rng() * 0.03, lz);
    dummy.rotation.set(0, fallenLeaves[i].rotY, 0);
    dummy.scale.setScalar(fallenLeaves[i].sc);
    dummy.updateMatrix();
    fallenInst.setMatrixAt(i, dummy.matrix);
  }
  fallenInst.instanceMatrix.needsUpdate = true;
  group.add(fallenInst);

  /* --------------------------------------------------------------------------
   * 阶段三【高质量化】：丁达尔体积光柱、GLSL 流动林间暮雾、140 只双色萤火虫群、
   *                    昼夜五天气全响应与玩家位置动态感应
   * -------------------------------------------------------------------------- */

  // 12. 5 道穿透林冠斜射而下的柔和丁达尔体积光柱（后移远离铭牌与石碑正面，杜绝洗白文字！）
  const shaftSpecs = [
    { x: -12.6, y: 6.4, z: -4.6, topR: 0.55, botR: 1.95, h: 12.5, rx: 0.24, rz: -0.3 },
    { x: TREE_CENTER_X, y: 6.8, z: -4.6, topR: 0.75, botR: 2.35, h: 13.0, rx: 0.2, rz: -0.24 }, // 柔和洒在三姐妹树冠
    { x: 2.6, y: 6.2, z: -3.6, topR: 0.55, botR: 1.85, h: 12.2, rx: 0.22, rz: -0.28 },
    { x: POND_CENTER_X, y: 6.4, z: -2.2, topR: 0.72, botR: 2.3, h: 13.0, rx: 0.2, rz: -0.26 }, // 洒在萤火林池与木桥上
    { x: 14.5, y: 6.2, z: -3.4, topR: 0.55, botR: 1.85, h: 12.2, rx: 0.24, rz: -0.3 },
  ];
  const shafts = shaftSpecs.map((sf) => {
    const s = H.createVolumetricShaft(tracker, {
      topR: sf.topR,
      botR: sf.botR,
      height: sf.h,
      color: 0xffd59e,
      opacity: 0.11,
    });
    s.mesh.position.set(sf.x, sf.y, sf.z);
    s.mesh.rotation.set(sf.rx, 0, sf.rz);
    group.add(s.mesh);
    return s;
  });

  // 13. 3 条专属 GLSL 林间暮雾带（退后至远林与树后深处，晴朗天气轻薄清透绝不洗白铭牌与石碑！）
  const mistMat = createForestMistShader(THREE, tracker);
  const mistPlanes = [
    { x: -7.5, y: 1.65, z: -6.4, w: 22, h: 3.4 },
    { x: 5.5, y: 1.45, z: -5.8, w: 24, h: 3.0 },
    { x: 0.0, y: 1.25, z: -9.6, w: 32, h: 3.6 },
  ];
  mistPlanes.forEach((mp) => {
    const m = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(mp.w, mp.h)), mistMat);
    m.position.set(mp.x, mp.y, mp.z);
    group.add(m);
  });

  // 14. 140 只翡翠绿与暖金双色萤火虫群
  const fireflies = createFireflySwarm(THREE, tracker, 140);
  group.add(fireflies.points);

  /* --------------------------------------------------------------------------
   * 阶段四【创意化】：4 个层次丰满的微交互与 2 项独一无二的创意多阶段演出
   *                   全部配备 H.createFloorMarker 地面引导标记
   * -------------------------------------------------------------------------- */
  const interactionMarkers = [];
  function addHotspotMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactionMarkers.push(m);
  }

  // 四个交互点引导符阵
  addHotspotMarker(TREE_CENTER_X, -0.9, 0x93c5fd);      // ① 并肩的树·三姐妹铭牌祈愿
  addHotspotMarker(POND_CENTER_X - 1.2, 0.9, 0x6ee7b7); // ② 林池汀步石·水波萤灯
  addHotspotMarker(-8.9, -1.1, 0xbae6fd);               // ③ 古木路标与毕业生刻字石碑
  addHotspotMarker(2.1, -1.2, 0xffd27d);                // ④ 点亮林间石灯笼阵·驱散暮雾

  // 交互演出的动态状态变量
  let wishIndex = 0;
  const sistersWhispers = [
    '轻触铭牌，霜蓝与暖金花瓣雨簌簌飘落——风里似乎响起贝阿特丽丝温柔的叮咛：「无论走得多远，姐姐永远是你的后盾。」',
    '蓝银丝带随风翩跹，漫林萤火盘旋聚拢——仿佛听见爱丽丝轻快的笑声：「希尔维亚！等毕业了，我们一起去晒一整天太阳吧！」',
    '三姐妹纪念树微微发亮，双色萤火如星河环绕——希尔维亚轻轻合十双手：「愿这片风与花，永远替我们记住此刻的安宁与笑声。」',
    '两棵相倾的树冠交织出璀璨光雨——“贝阿特丽丝 · 爱丽丝 · 希尔维亚”，并肩的树将在每个春夏秋冬静静守望。',
  ];

  let steleIndex = 0;
  let steleGlowBoost = 0;
  const steleInscriptions = [
    '拂去青苔，石碑泛起淡蓝星辉——「星历 712：在圣阿斯拉的最后一场秋雨里，我们种下白桦，约定无论身在北境或王都，抬头所见皆是同一轮明月。」',
    '指尖轻触古木路标与刻痕——「星历 724：向左是温室里永不凋谢的北极铃兰与演武砂场，向右是星穹图书馆；愿每一位路过的学弟妹，都能找到悠闲度日的勇气。」',
    '碑文微光流转，露出最底行秀雅小字——「星历 735：若你在风雪里感到疲惫，就来纪念林听一听溪水与萤火吧。你已经做得很好了。」',
  ];

  let lanternsFullLit = false;
  let lanternWaveTimer = -1;
  let fogDispelLevel = 0;
  let lastPondRippledAt = -10;

  const interactables = [
    {
      id: 'sisters_tree_wish',
      label: '并肩的树·三姐妹铭牌祈愿',
      prompt: '按 [E] 轻触三姐妹铭牌祈愿',
      x: TREE_CENTER_X,
      z: -0.9,
      radius: 2.3,
      onInteract(api) {
        sistersTree.triggerWishBurst();
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 6.2, x: TREE_CENTER_X, y: 3.8, z: -2.6 });
        api.notify(sistersWhispers[wishIndex % sistersWhispers.length], 4600);
        wishIndex++;
      },
    },
    {
      id: 'pond_lotus_lanterns',
      label: '林池汀步石·水波萤灯',
      prompt: '按 [E] 轻点林池水波·唤醒荷花莲灯',
      x: POND_CENTER_X - 1.2,
      z: 0.9,
      radius: 2.35,
      onInteract(api) {
        const res = lotusSystem.interact();
        const u = 0.38;
        const v = 0.66;
        water.triggerRipple(u, v);
        pondGlow.mat.uniforms.uPulseCenter.value.set(u, v);
        pondGlow.mat.uniforms.uPulseStart.value = lastElapsed;
        pondGlow.mat.uniforms.uGlowColor.value.setHex(res.theme.waterGlow);
        api.playSfx('water');
        api.triggerAtmospherePulse({ color: res.theme.glow, intensity: 5.4, x: POND_CENTER_X, y: 1.6, z: 0.2 });
        if (res.themeIdx === 0 && lotusSystem.getProgress() < 0.25) {
          api.notify(`指尖轻点清澈池水，荧光涟漪层层荡开——9 盏荷花莲灯渐次舒展花瓣，燃起「${res.theme.name}」沿溪缓缓漂游！`, 4400);
        } else {
          api.playSfx('crystal');
          api.notify(`水波再起，池面荷花莲灯编队流转映出「${res.theme.name}」光影，温柔照亮木桥与汀步石。`, 3800);
        }
      },
    },
    {
      id: 'graduate_stele',
      label: '古木路标与毕业生刻字石碑',
      prompt: '按 [E] 拂去青苔·阅览毕业生刻字石碑',
      x: -8.9,
      z: -1.1,
      radius: 2.2,
      onInteract(api) {
        steleGlowBoost = 1.0;
        triggerSteleDust();
        api.playSfx('paper');
        api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 3.4, x: -8.7, y: 1.8, z: -1.4 });
        api.notify(steleInscriptions[steleIndex % steleInscriptions.length], 4600);
        steleIndex++;
      },
    },
    {
      id: 'stone_lantern_array',
      label: '点亮林间石灯笼阵·驱散暮雾',
      prompt: '按 [E] 点亮林间石灯笼阵·驱散暮雾',
      x: 2.1,
      z: -1.2,
      radius: 2.25,
      onInteract(api) {
        lanternsFullLit = !lanternsFullLit;
        lanternWaveTimer = 0;
        if (lanternsFullLit) {
          api.playSfx('magic');
          api.triggerAtmospherePulse({ color: 0xffc86b, intensity: 5.8, x: 2.2, y: 2.4, z: -1.0 });
          api.notify('暖琥珀火光沿青石径波浪般依次点亮 8 座苔藓石灯笼，笼罩纪念林的暮雾随之温柔散开。', 4200);
        } else {
          api.playSfx('chime');
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.2, x: 2.2, y: 2.2, z: -1.0 });
          api.notify('石灯笼阵柔和敛去炽辉，恢复成静谧朦胧的林间暮灯。', 3400);
        }
      },
    },
  ];

  /* --------------------------------------------------------------------------
   * 主循环更新：昼夜三时段、五种天气、玩家动态感应与各特效协同演出
   * -------------------------------------------------------------------------- */
  let lastElapsed = 0;

  function update(dt, elapsed, env) {
    lastElapsed = elapsed;
    const wind = env.windStrength || 0.3;
    const rain = env.rainIntensity || 0;
    const dusk = env.duskFactor || 0;
    const night = env.nightFactor || 0;
    const sun = env.sunFactor || 0;
    const flash = env.lightningFlash || 0;
    const px = env.playerX || 0;
    const pz = env.playerZ || 0;

    // 1. 传送门与微交互地面符阵动画
    for (const m of portalPack.markers) m.update(elapsed);
    for (const m of interactionMarkers) m.update(elapsed);

    // 2. 多树种林冠、野花草海、岸边芦苇随风与暴风雨摇曳
    for (const t of trees) t.update(elapsed, env);
    meadow.update(elapsed, env);
    for (const rt of reedTufts) {
      const w = 0.04 + wind * 0.14;
      rt.group.rotation.z = Math.sin(elapsed * (2.2 + wind * 2.5) + rt.phase) * w;
      rt.group.rotation.x = Math.cos(elapsed * 1.6 + rt.phase) * w * 0.5;
    }

    // 3. 并肩纪念树（丝带、花瓣雨、树冠震颤、铭牌柔光）
    sistersTree.update(dt, elapsed, env);

    // 4. 8 座苔藓石灯笼阵（常规昼夜更新 + 波浪式延迟点亮驱雾叠加）
    if (lanternWaveTimer >= 0) {
      lanternWaveTimer += dt;
      if (lanternWaveTimer > 2.6) lanternWaveTimer = -1;
    }
    let litSum = 0;
    for (const sl of stoneLanterns) {
      sl.handle.update(elapsed, env);
      const delay = sl.order * 0.16;
      const reached = lanternWaveTimer < 0 || lanternWaveTimer >= delay;
      const targetLit = lanternsFullLit ? (reached ? 1 : sl.litVal) : (reached ? 0 : sl.litVal);
      sl.litVal += (targetLit - sl.litVal) * (1 - Math.exp(-dt * 4.6));
      litSum += sl.litVal;

      const flicker = 0.94 + 0.06 * Math.sin(elapsed * 6.8 + sl.order * 1.9);
      sl.boostHaloMat.opacity = sl.litVal * 0.44 * flicker;
      const haloScale = 2.0 + sl.litVal * 1.15;
      sl.boostHalo.scale.set(haloScale, haloScale, 1);
      sl.gndGlowMat.opacity = (0.05 + dusk * 0.06 + night * 0.1 + sl.litVal * 0.28) * flicker;
      if (sl.innerCoreMat) {
        sl.innerCoreMat.emissiveIntensity = Math.min(2.2, sl.innerCoreMat.emissiveIntensity * 0.72 + sl.litVal * 1.35 * flicker);
      }
      if (sl.innerLight) {
        sl.innerLight.intensity = sl.innerLight.intensity * 0.72 + sl.litVal * 1.9 * flicker;
      }
    }
    const avgLit = litSum / stoneLanterns.length;
    fogDispelLevel += (avgLit - fogDispelLevel) * (1 - Math.exp(-dt * 2.4));

    // 桥头四盏悬灯亮度随昼夜与灯阵同步呼应（温和不炸 Bloom）
    const bridgeGlowLv = 0.28 + dusk * 0.34 + night * 0.52 + avgLit * 0.36;
    bridgeLampMat.emissiveIntensity = 0.85 + bridgeGlowLv * 1.05;
    for (const bh of bridgeHalos) {
      bh.opacity = Math.min(0.62, bridgeGlowLv * 0.44);
    }

    // 5. 林池水面、荧光波纹叠加层与 9 盏漂浮荷花莲灯
    water.update(elapsed, env);
    lotusSystem.update(dt, elapsed, env);

    // 玩家走近池畔时的细腻涟漪感应
    const pondDist = Math.hypot(px - POND_CENTER_X, pz - 1.55);
    const nearPond = Math.max(0, 1 - pondDist / 3.8);
    const uPlayer = THREE.MathUtils.clamp((px - POND_CENTER_X) / pondWidth + 0.5, 0.08, 0.92);
    const vPlayer = THREE.MathUtils.clamp((pz + 0.65) / pondDepth + 0.5, 0.08, 0.92);
    pondGlow.mat.uniforms.uTime.value = elapsed;
    pondGlow.mat.uniforms.uLotusActive.value = lotusSystem.getProgress();
    pondGlow.mat.uniforms.uNightBoost.value = Math.max(dusk * 0.7, night);
    pondGlow.mat.uniforms.uPlayerUv.value.set(uPlayer, vPlayer);
    pondGlow.mat.uniforms.uPlayerNear.value = nearPond;

    // 暴风雨或细雨时随机激起自然水波
    if (rain > 0.45 && elapsed - lastPondRippledAt > (1.6 - rain * 0.85)) {
      lastPondRippledAt = elapsed;
      water.triggerRipple(0.2 + rng() * 0.6, 0.2 + rng() * 0.6);
    }

    // 6. 丁达尔体积光柱随昼夜与闪电响应（保持轻透高级，绝不过曝洗白！）
    const shaftCol = dusk > 0.45
      ? 0xffbe7a
      : night > 0.5
        ? 0x8ec5ff
        : 0xfff0cc;
    const shaftOp = (0.06 + sun * 0.08 + dusk * 0.09 + night * 0.05 + flash * 0.22)
      * (1 - (env.fogDensity || 0) * 0.35 + avgLit * 0.12);
    for (const s of shafts) {
      s.setState(shaftCol, Math.max(0.03, shaftOp), elapsed);
    }

    // 7. GLSL 林间暮雾带响应天气雾度、昼夜色温与石灯阵驱雾（晴朗清透低雾，仅大雾时渐浓）
    mistMat.uniforms.uTime.value = elapsed;
    mistMat.uniforms.uDispel.value = fogDispelLevel;
    const mistCol = dusk > 0.45 ? 0xd9a89a : night > 0.5 ? 0x5c7aa6 : 0xdcebf7;
    mistMat.uniforms.uColor.value.setHex(mistCol);
    mistMat.uniforms.uOpacity.value = Math.min(0.45, 0.04 + (env.fogDensity || 0) * 0.38 + dusk * 0.035);

    // 8. 毕业生石碑符文发光衰减 + 拂苔星尘上浮 + 玩家靠近温和微亮（确保平时石碑雕字清晰可辨）
    steleGlowBoost = Math.max(0, steleGlowBoost - dt * 0.28);
    const steleNear = Math.max(0, 1 - Math.hypot(px + 8.7, pz + 1.1) / 3.4);
    steleFaceMat.emissiveIntensity = 0.03 + night * 0.12 + steleNear * 0.16 + steleGlowBoost * 0.72;
    let dustChanged = false;
    for (let i = 0; i < dustCount; i++) {
      const d = steleDust[i];
      if (!d.active) continue;
      dustChanged = true;
      d.life += dt;
      const p = d.life / d.maxLife;
      if (p >= 1) {
        d.active = false;
        dummy.position.set(0, -20, 0);
        dummy.scale.setScalar(0.001);
        dummy.updateMatrix();
        dustInst.setMatrixAt(i, dummy.matrix);
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      const sc = Math.sin(p * Math.PI) * 1.1;
      dummy.position.set(d.x, d.y, d.z);
      dummy.rotation.set(elapsed * 2.2 + i, elapsed * 1.8, 0);
      dummy.scale.setScalar(Math.max(0.001, sc));
      dummy.updateMatrix();
      dustInst.setMatrixAt(i, dummy.matrix);
    }
    if (dustChanged) dustInst.instanceMatrix.needsUpdate = true;

    // 9. 林下萤菇呼吸发光与远景幽林剪影昼夜/闪电同步调色
    shroomCapMat.emissiveIntensity = (0.35 + dusk * 0.45 + night * 0.85) * (0.88 + 0.12 * Math.sin(elapsed * 2.8));
    const farHex = dusk > 0.45 ? 0xd9a99d : night > 0.5 ? 0x5c7aa8 : 0xddeeff;
    farForest1Mat.color.setHex(farHex).lerp(tmpCol.setHex(0xffffff), flash * 0.72);
    farForest2Mat.color.setHex(farHex).lerp(tmpCol.setHex(0xeef6ff), flash * 0.85);

    // 10. 左侧落地红枫叶堆：玩家路过或大风时微微旋起
    const leafPileDist = Math.hypot(px + 12.4, pz + 1.2);
    const leafExcite = Math.max(0, 1 - leafPileDist / 3.4) + Math.max(0, wind - 0.55);
    if (leafExcite > 0.05) {
      for (let i = 0; i < fallenCount; i++) {
        const fl = fallenLeaves[i];
        const lift = Math.max(0, Math.sin(elapsed * 3.4 + fl.phase)) * 0.26 * leafExcite;
        dummy.position.set(
          fl.x + Math.cos(elapsed * 2.2 + fl.phase) * 0.14 * leafExcite,
          0.03 + lift,
          fl.z + Math.sin(elapsed * 2.0 + fl.phase) * 0.12 * leafExcite
        );
        dummy.rotation.set(lift * 1.6, fl.rotY + elapsed * 0.9 * leafExcite, lift * 1.2);
        dummy.scale.setScalar(fl.sc);
        dummy.updateMatrix();
        fallenInst.setMatrixAt(i, dummy.matrix);
      }
      fallenInst.instanceMatrix.needsUpdate = true;
    }

    // 11. 140 只双色萤火虫漫游、伴飞与祈愿盘旋聚拢
    fireflies.update(elapsed, env, sistersTree.getWishWeight(), sistersTree.worldCenter);

    // 12. 青石小径湿润高光随降雨变化
    cobbleMat.roughness = 0.62 - rain * 0.36;
  }

  return {
    group,
    portals: portalPack.portals,
    spawns: portalPack.spawns,
    interactables,
    update,
    dispose() {
      tracker.dispose();
    },
  };
}
