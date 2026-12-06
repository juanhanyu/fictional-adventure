(function(global){
'use strict';
/**
 * memorial.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 场景：阿斯拉 · 毕业生纪念林（id: 'memorial'）
 *
 * 美术定位：对标并升华《西境幽邃森径与草甸》HD-2D 电影级光影质感
 * 五阶段打磨：精制 -> 再精细化 -> 高质量化 -> 创意化 -> 检查（含 1920×1080 视觉精修与 V3 细节升级：C 位三姐妹并肩之树全面替换为多层交叉 Alpha 镂空手绘碎叶卡片簇并增补分叉主枝与柔和垂光丝带，默认晴朗黄昏清透萤火、移开前景遮腿石灯、压降局部过曝强雾保铭牌石碑文字清晰、重构左石碑—中并肩之树—右萤火池木桥三段式黄金构图）
 */

const SCENE_META = {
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

/** 林池三瓣椭圆精确边界参数（相对于池心 POND_CENTER_X，水岸地形、障碍避让与 H.createWaterPlane 唯一事实源） */
const POND_LOBES = Object.freeze([
  Object.freeze({ x: -0.1, z: -0.85, rx: 4.15, rz: 4.10 }),
  Object.freeze({ x: 1.9, z: 1.00, rx: 2.95, rz: 2.35 }),
  Object.freeze({ x: -1.8, z: -2.45, rx: 2.70, rz: 2.40 }),
]);

/** 计算某点到林池三瓣边界的连续归一化场值（< 1.0 在池内，南缘微北收 0.35m 彻底封死南岸草皮折角！） */
function pondShoreField(x, z, pad = 0) {
  const l0 = POND_LOBES[0];
  const l1 = POND_LOBES[1];
  const l2 = POND_LOBES[2];
  const dx1 = (x - (POND_CENTER_X + l0.x)) / (l0.rx + pad);
  const dz1 = (z - l0.z) / (l0.rz + pad);
  const dx2 = (x - (POND_CENTER_X + l1.x)) / (l1.rx + pad);
  const dz2 = (z - l1.z) / (l1.rz + pad);
  const dx3 = (x - (POND_CENTER_X + l2.x)) / (l2.rx + pad);
  const dz3 = (z - l2.z) / (l2.rz + pad);
  const e1 = Math.hypot(dx1, dz1);
  const e2 = Math.hypot(dx2, dz2);
  const e3 = Math.hypot(dx3, dz3);
  return Math.min(e1, e2, e3);
}

/** 判断某点是否位于林池水域范围内（含平滑葫芦形边界） */
function isInPond(x, z, pad = 0) {
  return pondShoreField(x, z, pad) < 1.0;
}

/** 判断某点是否应避开野花草海（青石径、主角出生与前排视线、石凳底座、碑阶、林池、路牌灯柱） */
function shouldExcludeMeadow(x, z) {
  // 主青石小径（加宽并给前景侧多留缓冲，确保野花草丛不侵入主角步道与双脚）
  const pz = pathCenterZ(x);
  if (z > pz - 1.88 && z < pz + 2.28) return true;
  // 默认出生点 (-0.6, 0.55) 周边及正前方视线走廊：100% 禁止草丛靠近希尔维亚双脚与前排视野！
  if (x > -3.45 && x < 2.45 && z > -1.35 && z < 3.85) return true;
  // 左侧双支路（花坊 z=-1.4 与 训练场 z=1.5）
  if (x < -12.0) {
    const t = Math.min(1, (-12.0 - x) / 5.2);
    const zTop = 0.12 * (1 - t) + (-1.4) * t;
    const zBot = 0.12 * (1 - t) + 1.5 * t;
    if (Math.abs(z - zTop) < 1.45 || Math.abs(z - zBot) < 1.45) return true;
  }
  // 三姐妹纪念树石坛与碑阶前缘（R9 放宽 0.15m 净空，确保八角白石基座底沿零贴草）
  if (x > -5.70 && x < 1.70 && z > -6.60 && z < 0.50) return true;
  if (Math.hypot(x - TREE_CENTER_X, z + 3.4) < 3.60) return true;
  // 毕业生石碑、岔路木路牌与石供奉钵空地
  if (Math.hypot(x + 8.7, z + 1.85) < 2.20) return true;
  if (Math.hypot(x + 12.35, z - 1.65) < 1.70) return true;
  if (Math.hypot(x + 4.15, z - 2.30) < 1.60) return true;
  // 全部长椅底座（基底双木长椅 + props 白石长凳，严禁野花穿透底座！）
  if (Math.hypot(x - 1.65, z + 2.25) < 1.85) return true;
  if (Math.hypot(x - 15.15, z + 1.75) < 1.85) return true;
  if (Math.hypot(x + 8.55, z - 2.38) < 2.00) return true;
  // 祈愿台八角白石基座（-6.35, -3.35，R9 排斥半径放宽 0.15m 至 2.00m）& 东侧刻名碑底座
  if (Math.hypot(x + 6.35, z + 3.35) < 2.00) return true;
  if (Math.hypot(x - 14.15, z + 3.25) < 2.15) return true;
  // 8 座哥特石灯柱 & 4 座铸铁灯柱基座（同步：第 3 铸铁灯前左微移至 1.10, -3.78 彻底脱离后方白桦树枝与树冠！）
  const lampPts = [
    [-14.4, -2.0], [-10.55, 2.55], [-7.25, -1.85], [-5.45, 2.75],
    [2.85, -1.70], [2.45, 2.68], [11.8, -1.8], [14.8, 1.8],
    [-16.15, -2.65], [-14.85, -2.45], [1.10, -3.78], [16.35, -2.15],
  ];
  for (let i = 0; i < lampPts.length; i++) {
    if (Math.hypot(x - lampPts[i][0], z - lampPts[i][1]) < 1.15) return true;
  }
  // 林池水域及近岸湿石带
  if (isInPond(x, z, 0.85)) return true;
  return false;
}

/** 前景贴地低矮翡翠微草与细碎野花避让判定（保护青石步道、主角靴底、池岸与全部建筑基座，丰富前景草甸！） */
function shouldExcludeForegroundMicroGrass(x, z) {
  const pz = pathCenterZ(x);
  if (Math.abs(z - pz) < 1.08) return true;
  // 主角默认出生点 (-0.6, 0.55) 脚边净空
  if (Math.hypot(x + 0.6, z - 0.55) < 1.48) return true;
  // 左侧双支路青石板
  if (x < -12.0) {
    const t = Math.min(1, (-12.0 - x) / 5.2);
    const zTop = 0.12 * (1 - t) + (-1.4) * t;
    const zBot = 0.12 * (1 - t) + 1.5 * t;
    if (Math.abs(z - zTop) < 1.15 || Math.abs(z - zBot) < 1.15) return true;
  }
  // 三姐妹纪念树石坛与三级踏阶（R9 放宽 0.15m 净空）
  if (x > -5.30 && x < 1.30 && z > -6.50 && z < 0.05) return true;
  if (Math.hypot(x - TREE_CENTER_X, z + 3.4) < 3.55) return true;
  // 纪念石碑、木路牌、供奉钵、长椅、祈愿拱架、界石簇与刻名碑底座
  if (Math.hypot(x + 8.7, z + 1.85) < 1.65) return true;
  if (Math.hypot(x + 12.35, z - 1.65) < 1.15) return true;
  if (Math.hypot(x + 4.15, z - 2.30) < 1.20) return true;
  if (Math.hypot(x + 5.35, z + 1.65) < 1.05) return true;
  if (Math.hypot(x - 1.65, z + 2.25) < 1.50) return true;
  if (Math.hypot(x - 15.15, z + 1.75) < 1.50) return true;
  if (Math.hypot(x + 8.55, z - 2.38) < 1.60) return true;
  if (Math.hypot(x + 6.35, z + 3.35) < 1.70) return true;
  if (Math.hypot(x - 14.15, z + 3.25) < 1.75) return true;
  // 石灯柱、铸铁灯柱与交互地标符阵
  const avoidPts = [
    [-14.4, -2.0], [-10.55, 2.55], [-7.25, -1.85], [-5.45, 2.75],
    [2.85, -1.70], [2.45, 2.68], [11.8, -1.8], [14.8, 1.8],
    [1.10, -3.78],
    [-2.0, -0.95], [3.25, 1.45], [-8.9, -1.1], [2.65, -1.2],
    [-6.35, -1.75], [13.85, -1.10], [-8.55, 1.35],
  ];
  for (let i = 0; i < avoidPts.length; i++) {
    if (Math.hypot(x - avoidPts[i][0], z - avoidPts[i][1]) < 0.92) return true;
  }
  if (isInPond(x, z, 0.72)) return true;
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

function createSmoothRiverBoulderGeo(THREE, tracker, seed = 1, profile = 'ledge') {
  // 抛弃 SphereGeometry 极点 UV！改用 IcosahedronGeometry(0.32, 3) + 三向平面噪波硬朗花岗岩削面 + 无极点三向平面 UV（强化棱角破形！）
  const geo = new THREE.IcosahedronGeometry(0.32, 3);
  const pos = geo.attributes.position;
  const p = new THREE.Vector3();
  const s1 = seed * 1.73;
  const s2 = seed * 3.17;
  const s3 = seed * 2.41;

  // 7 组确定性花岗岩天然劈理削面法向（雕琢自然硬朗岩脊、锐利折棱与不规则阶台，彻底破除光滑圆枕感！）
  const planes = [];
  for (let k = 0; k < 7; k++) {
    const pa = s1 * 1.37 + k * 0.94;
    const py = 0.08 + ((k * 0.29 + seed * 0.17) % 0.78);
    const pr = Math.sqrt(Math.max(0.05, 1.0 - py * py));
    planes.push({
      nx: Math.cos(pa) * pr,
      ny: py,
      nz: Math.sin(pa) * pr,
      cut: 0.60 + ((k * 0.12 + seed * 0.09) % 0.22),
    });
  }

  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const len = Math.max(0.001, p.length());
    const nx = p.x / len;
    const ny = p.y / len;
    const nz = p.z / len;

    // 各向同性三向平面 3D 岩体噪波 + 强化岩石锐棱脊线
    const nXY = Math.sin(nx * 3.1 + ny * 2.5 + s1) * Math.cos(ny * 2.9 - nx * 2.3 + s2);
    const nYZ = Math.sin(ny * 3.3 + nz * 2.8 - s2) * Math.cos(nz * 2.6 - ny * 3.1 + s3);
    const nZX = Math.sin(nz * 3.0 - nx * 2.7 + s3) * Math.cos(nx * 2.8 + nz * 2.4 - s1);
    const triNoise = (nXY + nYZ + nZX) * 0.092;
    const sharpRidge = (1.0 - Math.abs(Math.sin((nx * 4.2 + nz * 3.8 - ny * 3.1) + s2))) * 0.096 - 0.048;
    let disp = 1.0 + triNoise + sharpRidge;

    // 强化自然硬朗削面（切出清晰花岗岩折棱与阶面）
    for (let k = 0; k < planes.length; k++) {
      const pl = planes[k];
      const d = nx * pl.nx + ny * pl.ny + nz * pl.nz;
      if (d > pl.cut) {
        const excess = d - pl.cut;
        disp -= excess * 0.56 + excess * excess * 0.72;
      }
    }

    disp = Math.max(0.52, Math.min(1.38, disp));
    p.multiplyScalar(disp);

    // 按形态变体分化体量轮廓（扁阶台岩 / 棱角露头岩 / 溪岸棱石）
    if (profile === 'outcrop') {
      p.x *= 1.18;
      p.z *= 0.88;
      if (p.y > 0.14) p.y = 0.14 + (p.y - 0.14) * 0.52;
    } else if (profile === 'cobble') {
      p.x *= 1.02;
      p.z *= 1.06;
      p.y *= 0.72;
    } else {
      p.x *= 1.26;
      p.z *= 0.86;
      if (p.y > 0.11) p.y = 0.11 + (p.y - 0.11) * 0.40;
    }

    // 底部稳固嵌入岸泥与苔藓土表
    if (p.y < -0.03) {
      p.y = -0.03 + (p.y + 0.03) * 0.36;
    }
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  pos.needsUpdate = true;

  // 计算面法线并按共享顶点焊合，同步重建无极点三向平面 UV
  geo.computeVertexNormals();
  const faceNorm = geo.attributes.normal;
  const uvArr = new Float32Array(pos.count * 2);
  const smoothAccum = new Map();
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const triN = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 3) {
    vA.fromBufferAttribute(pos, i);
    vB.fromBufferAttribute(pos, i + 1);
    vC.fromBufferAttribute(pos, i + 2);
    e1.subVectors(vB, vA);
    e2.subVectors(vC, vA);
    triN.crossVectors(e1, e2);
    if (triN.lengthSq() > 1e-10) triN.normalize();
    else triN.set(0, 1, 0);

    const ax = Math.abs(triN.x);
    const ay = Math.abs(triN.y);
    const az = Math.abs(triN.z);
    for (let k = 0; k < 3; k++) {
      const vi = i + k;
      const vx = pos.getX(vi);
      const vy = pos.getY(vi);
      const vz = pos.getZ(vi);
      let u = 0;
      let v = 0;
      if (ay >= ax && ay >= az) {
        u = vx * 1.45 + 0.5 + seed * 0.13;
        v = vz * 1.45 + 0.5 + seed * 0.17;
      } else if (ax >= ay && ax >= az) {
        u = vz * 1.45 + 0.5 + seed * 0.19;
        v = vy * 1.45 + 0.5 + seed * 0.11;
      } else {
        u = vx * 1.45 + 0.5 + seed * 0.23;
        v = vy * 1.45 + 0.5 + seed * 0.07;
      }
      uvArr[vi * 2] = u;
      uvArr[vi * 2 + 1] = v;

      const key = `${Math.round(vx * 5000)}_${Math.round(vy * 5000)}_${Math.round(vz * 5000)}`;
      let acc = smoothAccum.get(key);
      if (!acc) {
        acc = [0, 0, 0];
        smoothAccum.set(key, acc);
      }
      acc[0] += triN.x;
      acc[1] += triN.y;
      acc[2] += triN.z;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));

  // 混合 56% 焊接平滑法线 + 44% 削面法线，呈现清晰硬朗的凿岩棱角感与花岗溪岩折光
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 5000)}_${Math.round(pos.getY(i) * 5000)}_${Math.round(pos.getZ(i) * 5000)}`;
    const acc = smoothAccum.get(key);
    let sx = acc ? acc[0] : faceNorm.getX(i);
    let sy = acc ? acc[1] : faceNorm.getY(i);
    let sz = acc ? acc[2] : faceNorm.getZ(i);
    const sLen = Math.hypot(sx, sy, sz);
    if (sLen > 1e-6) { sx /= sLen; sy /= sLen; sz /= sLen; }
    else { sx = 0; sy = 1; sz = 0; }
    let mx = sx * 0.56 + faceNorm.getX(i) * 0.44;
    let my = sy * 0.56 + faceNorm.getY(i) * 0.44;
    let mz = sz * 0.56 + faceNorm.getZ(i) * 0.44;
    const mLen = Math.hypot(mx, my, mz);
    if (mLen > 1e-6) faceNorm.setXYZ(i, mx / mLen, my / mLen, mz / mLen);
    else faceNorm.setXYZ(i, 0, 1, 0);
  }
  faceNorm.needsUpdate = true;
  return tracker.geo(geo);
}

function createOrganicFlagstoneGeo(THREE, tracker, variant = 0) {
  // 贴地天然凿面青石板（顶面严格控制于 y <= +0.017，微锐石棱+细微石面起伏，彻底告别圆鼓紫灰肥皂片！）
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
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.0055,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 7,
  });
  geo.rotateX(-Math.PI * 0.5);
  // 原始 y ∈ [-0.0055, +0.0295] -> 平移 -0.015 后严格落于 [-0.0205, +0.0145]
  geo.translate(0, -0.015, 0);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    if (py > 0.008) {
      const relief = Math.sin(px * 6.5 + variant * 2.1) * Math.cos(pz * 5.8 - variant) * 0.0024;
      pos.setY(i, py + relief);
    }
    if (uv) {
      uv.setXY(i, (px + 0.75) / 1.5, (pz + 0.65) / 1.3);
    }
  }
  pos.needsUpdate = true;
  if (uv) uv.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 专属厚重入水花岗岩汀步石墩（顶面高出水面 0.20m 露出粗砺棱角石壁+深湿水带，独立顶盖世界平面投影 UV 彻底消灭年轮木耳纹，强化天然花岗岩棱角破形！） */
function createPondSteppingPierGeo(THREE, tracker, variant = 0) {
  const segs = 14;
  // 原点放置于水面高度 y = -0.14 时：底面 = -0.68（直插池底），水面 = 0.00，顶面 = +0.20（露出 0.20m 厚重花岗石壁！）
  const rings = [
    { y: -0.54, rScale: 1.24, col: [0.20, 0.28, 0.33] }, // 深水入底暗青花岗石座
    { y: -0.22, rScale: 1.15, col: [0.26, 0.35, 0.40] }, // 水下苔湿石身
    { y: 0.025, rScale: 1.09, col: [0.32, 0.40, 0.45] }, // 深湿水线浸润带
    { y: 0.095, rScale: 1.04, col: [0.60, 0.66, 0.70] }, // 潮湿微亮粗砺石壁下段
    { y: 0.172, rScale: 0.97, col: [0.80, 0.84, 0.87] }, // 粗凿青白花岗岩棱肩
    { y: 0.198, rScale: 0.89, col: [0.89, 0.92, 0.94] }, // 削角顶面外沿
  ];
  // 4 组不对称自然削面参数（让桥前 5 块岸石各具粗砺花岗岩折角与台肩，零圆鼓肥皂感）
  const cutAngles = [
    [0.4 + variant * 1.15, 0.82],
    [2.1 + variant * 0.93, 0.78],
    [3.85 + variant * 1.37, 0.80],
    [5.15 + variant * 0.77, 0.84],
  ];
  const baseProfile = [];
  for (let j = 0; j < segs; j++) {
    const a = (j / segs) * Math.PI * 2;
    let rad = 0.54
      * (1.0 + 0.16 * Math.cos(a * 2 + variant * 1.65) + 0.11 * Math.sin(a * 3 - variant * 1.15) + 0.068 * Math.cos(a * 5 + variant * 2.4));
    // 天然劈理平切削角
    for (let c = 0; c < cutAngles.length; c++) {
      const ca = cutAngles[c][0];
      const d = Math.cos(a - ca);
      if (d > 0.68) {
        rad *= 1.0 - (d - 0.68) * (1.0 - cutAngles[c][1]) * 1.55;
      }
    }
    const aspectX = variant % 2 === 0 ? 1.16 : 1.04;
    const aspectZ = variant % 2 === 0 ? 0.90 : 1.02;
    baseProfile.push({ x: Math.cos(a) * rad * aspectX, z: Math.sin(a) * rad * aspectZ, a });
  }

  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  // 1. 厚重粗砺石壁环带（独立柱面 UV + 强化岩壁凿槽起伏）
  for (let r = 0; r < rings.length; r++) {
    const rg = rings[r];
    const vCoord = (rg.y + 0.54) * 1.25;
    for (let j = 0; j <= segs; j++) {
      const bp = baseProfile[j % segs];
      const crag = r < 5
        ? (1.0 + 0.062 * Math.sin(bp.a * 5 + r * 2.1 + variant * 1.3) + 0.038 * Math.cos(bp.a * 7 - r * 1.4))
        : (1.0 + 0.024 * Math.sin(bp.a * 5 + variant));
      const vx = bp.x * rg.rScale * crag;
      const vz = bp.z * rg.rScale * crag;
      let vy = rg.y;
      if (r >= rings.length - 2) {
        vy += Math.sin(vx * 5.6 + variant * 1.9) * Math.cos(vz * 5.2 - variant) * 0.015;
      }
      positions.push(vx, vy, vz);
      uvs.push((j / segs) * 2.2, vCoord);
      colors.push(rg.col[0], rg.col[1], rg.col[2]);
    }
  }

  const rowStride = segs + 1;
  for (let r = 0; r < rings.length - 1; r++) {
    for (let j = 0; j < segs; j++) {
      const a = r * rowStride + j;
      const b = (r + 1) * rowStride + j;
      const c = (r + 1) * rowStride + j + 1;
      const d = r * rowStride + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  // 2. 独立顶盖顶点（世界坐标平面投影 UV: u = vx * 0.9, v = vz * 0.9，100% 脱离柱面环 UV 彻底消灭同心圆年轮！）
  const uvOffX = 0.5 + variant * 0.37;
  const uvOffZ = 0.5 + variant * 0.23;
  const capOuterStart = positions.length / 3;
  const topRg = rings[rings.length - 1];
  for (let j = 0; j < segs; j++) {
    const bp = baseProfile[j];
    const cragTop = 1.0 + 0.024 * Math.sin(bp.a * 5 + variant);
    const vx = bp.x * topRg.rScale * cragTop;
    const vz = bp.z * topRg.rScale * cragTop;
    const vy = topRg.y + Math.sin(vx * 5.6 + variant * 1.9) * Math.cos(vz * 5.2 - variant) * 0.015;
    positions.push(vx, vy, vz);
    uvs.push(vx * 0.9 + uvOffX, vz * 0.9 + uvOffZ);
    colors.push(0.90, 0.93, 0.95);
  }
  const capInnerStart = positions.length / 3;
  for (let j = 0; j < segs; j++) {
    const bp = baseProfile[j];
    const ix = bp.x * 0.48;
    const iz = bp.z * 0.48;
    const iy = 0.206 + Math.sin(ix * 6.0 + variant) * Math.cos(iz * 5.4) * 0.013;
    positions.push(ix, iy, iz);
    uvs.push(ix * 0.9 + uvOffX, iz * 0.9 + uvOffZ);
    colors.push(0.93, 0.95, 0.97);
  }
  const centerIdx = positions.length / 3;
  positions.push(0, 0.210 + (variant % 2 === 0 ? 0.006 : -0.004), 0);
  uvs.push(uvOffX, uvOffZ);
  colors.push(0.95, 0.97, 0.98);

  for (let j = 0; j < segs; j++) {
    const jNext = (j + 1) % segs;
    const o0 = capOuterStart + j;
    const o1 = capOuterStart + jNext;
    const i0 = capInnerStart + j;
    const i1 = capInnerStart + jNext;
    indices.push(o0, i0, o1, i0, i1, o1);
    indices.push(i0, centerIdx, i1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function createCurvedLotusPetalGeo(THREE, tracker) {
  // 柔润丝绒碗状弧形荷花花瓣：内凹匙面朝向花心 (-Z)，圆润瓣背朝外 (+Z)，绕局部 X 轴舒展绽放！
  const g = new THREE.PlaneGeometry(0.195, 0.24, 5, 6);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / 0.0975; // -1..1
    const t = Math.max(0, Math.min(1, (y + 0.12) / 0.24)); // 0 base -> 1 tip
    // 柔圆舒展荷瓣轮廓（圆润温和）
    const width = Math.sin(Math.pow(t, 0.54) * Math.PI) * (1.16 + 0.10 * Math.sin(t * Math.PI));
    const nx = x * width;
    const ny = t * 0.23;
    // 瓣腹圆润外凸 (+Z) 令凹弧朝向花心，瓣尖优雅微微收拢成莲碗状
    const bowl = (1.0 - u * u) * 0.036 * Math.sin(t * Math.PI);
    const cup = -Math.pow(t, 1.7) * 0.042;
    pos.setXYZ(i, nx, ny, bowl + cup);
  }
  g.computeVertexNormals();
  return tracker.geo(g);
}

/** 带脉络与 V 形天然缺口的薄荷叶几何体（告别厚实绿冰球！） */
function createNotchedLilyPadGeo(THREE, tracker, radius = 0.34) {
  const segs = 28;
  const startA = 0.22;
  const sweep = Math.PI * 2 - 0.44;
  const positions = [0, 0.008, 0];
  const uvs = [0.5, 0.5];
  const indices = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const a = startA + f * sweep;
    const wave = 1.0 + Math.sin(a * 5.0) * 0.032 + Math.cos(a * 3.0) * 0.022;
    const r = radius * wave;
    const rimY = 0.016 + Math.sin(a * 7.0) * 0.005;
    positions.push(Math.cos(a) * r, rimY, Math.sin(a) * r);
    uvs.push(0.5 + Math.cos(a) * 0.48, 0.5 + Math.sin(a) * 0.48);
    if (i < segs) indices.push(0, i + 2, i + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 带清晰放射状叶脉的翡翠绿荷叶贴图 */
function createVeinedLilyPadTex(THREE, tracker) {
  return makeCanvasTex(THREE, tracker, 256, 256, (ctx, w, h) => {
    const cx = w * 0.5, cy = h * 0.5;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.5);
    g.addColorStop(0.0, '#4f9c5c');
    g.addColorStop(0.55, '#2f7a44');
    g.addColorStop(0.88, '#236038');
    g.addColorStop(1.0, '#498b52');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // 细腻放射叶脉与叶心柔光
    ctx.strokeStyle = 'rgba(148, 212, 146, 0.42)';
    ctx.lineWidth = 2.0;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(cx + Math.cos(a + 0.08) * 60, cy + Math.sin(a + 0.08) * 60, cx + Math.cos(a) * 120, cy + Math.sin(a) * 120);
      ctx.stroke();
    }
    ctx.fillStyle = '#8ec97e';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** 柔润淡粉象牙荷花花瓣贴图（丝绸柔光渐变 + 纤细透光脉纹） */
function createLotusPetalTex(THREE, tracker) {
  return makeCanvasTex(THREE, tracker, 128, 192, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0.0, '#fff9e8');
    g.addColorStop(0.38, '#fffaf8');
    g.addColorStop(0.76, '#fcebf0');
    g.addColorStop(1.0, '#f5d2e0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(228, 168, 192, 0.18)';
    ctx.lineWidth = 1.2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 5, h);
      ctx.quadraticCurveTo(w * 0.5 + i * 14, h * 0.45, w * 0.5 + i * 9, 4);
      ctx.stroke();
    }
  });
}

/** 优雅哥特卷叶花饰（Crocket）几何体：C 形卷曲石雕芽苞（彻底告别畸形灰狗牙肉刺！） */
function createGothicCrocketScrollGeo(THREE, tracker) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.055, 0.065, 0.015),
    new THREE.Vector3(0.115, 0.095, 0.010),
    new THREE.Vector3(0.135, 0.050, 0.0),
    new THREE.Vector3(0.095, 0.032, 0.0),
  ]);
  return createTaperedOrganicBranchGeo(THREE, tracker, curve, 0.038, 0.018, 10, 7, 0, 0);
}

/** 有机渐细 3D 枝干几何体（Bishop 平行传输 + 根部喇叭口 Root Flare + 树皮微棱） */
function createTaperedOrganicBranchGeo(THREE, tracker, curve, rStart, rEnd, tubularSegs = 14, radialSegs = 8, rootFlare = 0, seedPhase = 0) {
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
  const curveLen = Math.max(0.08, curve.getLength());
  const uvScaleV = curveLen / Math.max(0.16, rStart * Math.PI * 2);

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
    const knot = 1.0 + 0.032 * Math.sin(t * Math.PI * 3.0 + seedPhase);

    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const theta = u * Math.PI * 2;
      let rad = baseR * knot;
      if (rootFlare > 0 && t < 0.36) {
        const ft = 1.0 - t / 0.36;
        const lobe = 0.5 + 0.5 * Math.cos(theta * 5.0 + seedPhase + t * 1.15);
        rad *= 1.0 + rootFlare * ft * ft * ft * (0.42 + 0.88 * Math.pow(lobe, 1.3));
      }
      const ridge = Math.sin(theta * 5.0 + t * 4.5 + seedPhase) * 0.042 * (1.0 - 0.5 * t);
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

/** 合并多个索引几何体（完整保留 color 与自定义方案 A 属性如 aGeoNormal / aLeafMeta，立即释放临时件防泄漏） */
function mergeIndexedGeosWithExtras(THREE, parts, extraAttrDefs = []) {
  const valid = [];
  let totalVerts = 0;
  let totalIdx = 0;
  let hasColor = false;
  for (let i = 0; i < parts.length; i++) {
    const g = parts[i];
    if (!g || !g.attributes || !g.attributes.position || g.attributes.position.count === 0) continue;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (g.attributes.color) hasColor = true;
    valid.push(g);
    const vc = g.attributes.position.count;
    totalVerts += vc;
    totalIdx += g.index ? g.index.count : vc;
  }
  if (!valid.length || totalVerts === 0) return new THREE.BufferGeometry();

  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  const col = hasColor ? new Float32Array(totalVerts * 3) : null;
  const extras = extraAttrDefs.map((def) => ({
    name: def.name,
    itemSize: def.itemSize,
    defaultVal: def.defaultVal,
    arr: new Float32Array(totalVerts * def.itemSize),
  }));
  const idx = totalVerts > 65535 ? new Uint32Array(totalIdx) : new Uint16Array(totalIdx);

  let vOff = 0;
  let iOff = 0;
  for (let k = 0; k < valid.length; k++) {
    const g = valid[k];
    const pA = g.attributes.position;
    const nA = g.attributes.normal;
    const uA = g.attributes.uv;
    const cA = g.attributes.color;
    const vc = pA.count;

    for (let i = 0; i < vc; i++) {
      const i3 = (vOff + i) * 3;
      const px = pA.getX(i), py = pA.getY(i), pz = pA.getZ(i);
      pos[i3] = Number.isFinite(px) ? px : 0;
      pos[i3 + 1] = Number.isFinite(py) ? py : 0;
      pos[i3 + 2] = Number.isFinite(pz) ? pz : 0;

      let nx = nA ? nA.getX(i) : 0;
      let ny = nA ? nA.getY(i) : 1;
      let nz = nA ? nA.getZ(i) : 0;
      if (!Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(nz) || (nx * nx + ny * ny + nz * nz) < 1e-10) {
        nx = 0; ny = 1; nz = 0;
      }
      norm[i3] = nx;
      norm[i3 + 1] = ny;
      norm[i3 + 2] = nz;

      const i2 = (vOff + i) * 2;
      const uu = uA ? uA.getX(i) : 0;
      const vv = uA ? uA.getY(i) : 0;
      uv[i2] = Number.isFinite(uu) ? uu : 0;
      uv[i2 + 1] = Number.isFinite(vv) ? vv : 0;

      if (col) {
        if (cA) {
          const cr = cA.getX(i), cg = cA.getY(i), cb = cA.getZ(i);
          col[i3] = Number.isFinite(cr) ? cr : 1;
          col[i3 + 1] = Number.isFinite(cg) ? cg : 1;
          col[i3 + 2] = Number.isFinite(cb) ? cb : 1;
        } else {
          col[i3] = 1; col[i3 + 1] = 1; col[i3 + 2] = 1;
        }
      }
    }

    for (let e = 0; e < extras.length; e++) {
      const ex = extras[e];
      const src = g.attributes[ex.name];
      const sz = ex.itemSize;
      for (let i = 0; i < vc; i++) {
        const base = (vOff + i) * sz;
        for (let c = 0; c < sz; c++) {
          const val = src ? src.array[i * sz + c] : (ex.defaultVal ? ex.defaultVal[c] : 0);
          ex.arr[base + c] = Number.isFinite(val) ? val : 0;
        }
      }
    }

    if (g.index) {
      const gIdx = g.index.array;
      for (let i = 0; i < gIdx.length; i++) idx[iOff + i] = gIdx[i] + vOff;
      iOff += gIdx.length;
    } else {
      for (let i = 0; i < vc; i++) idx[iOff + i] = vOff + i;
      iOff += vc;
    }
    vOff += vc;
    try { g.dispose(); } catch (_) {}
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
  for (let e = 0; e < extras.length; e++) {
    merged.setAttribute(extras[e].name, new THREE.BufferAttribute(extras[e].arr, extras[e].itemSize));
  }
  merged.setIndex(new THREE.BufferAttribute(idx, 1));
  return merged;
}

/**
 * 方案 A 一体成形无缝连续谐波板根主干几何体（供核心双生纪念树双主干使用，彻底消灭圆柱侧插管状根缝与发黑树皮！）
 * 纵向非线性加密根部采样 + 5 主瓣/次谐波连续板根张口 + 柔和青苔根领顶点色 + 花池围栏内平滑防穿模收束
 */
function createMonolithicButtressTrunkGeo(THREE, curve, {
  rStart = 0.27,
  rEnd = 0.105,
  tubularSegs = 28,
  radialSegs = 24,
  flareHeight = 0.34,
  flareStrength = 0.78,
  buttressCount = 5,
  inwardDirX = 0,
  inwardBias = 0.30,
  seedPhase = 0,
  barkRidge = 0.042,
  curbCenterZ = -0.82,
  curbRx = 1.54,
  curbRz = 0.74,
} = {}) {
  const tSegs = Math.max(8, tubularSegs);
  const rSegs = Math.max(12, radialSegs);
  const ringVerts = rSegs + 1;
  const vertCount = (tSegs + 1) * ringVerts + 1;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  const indices = [];

  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const lastP = new THREE.Vector3();
  const lastT = new THREE.Vector3(0, 1, 0);
  const curveLen = Math.max(0.2, curve.getLength());
  const uvScaleV = curveLen / Math.max(0.18, rStart * Math.PI * 2);

  for (let i = 0; i <= tSegs; i++) {
    // 纵向非均匀加密（pow 1.36）：底部板根张口段采样密度加倍，过渡如雕塑般柔顺
    const t = Math.pow(i / tSegs, 1.36);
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
    const baseR = rStart * Math.pow(ratio, Math.pow(t, 0.86));
    const knot = 1.0 + 0.028 * Math.sin(t * Math.PI * 3.0 + seedPhase);

    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const theta = u * Math.PI * 2;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const rxDir = N.x * c + B.x * s;
      const ryDir = N.y * c + B.y * s;
      const rzDir = N.z * c + B.z * s;

      let rad = baseR * knot;
      let fluteRidge = 0.5;
      let soilDrop = 0.0;

      if (flareStrength > 0 && t < flareHeight) {
        const ft = 1.0 - t / flareHeight;
        const ramp = ft * ft * (3.0 - 2.0 * ft);
        const bell = Math.pow(ft, 1.95);
        const h1 = 0.5 + 0.5 * Math.cos(theta * buttressCount + seedPhase + t * 1.15);
        const lobePrimary = Math.pow(h1, 1.30);
        const h2 = 0.5 + 0.5 * Math.cos(theta * (buttressCount + 2) - seedPhase * 1.10 + t * 0.65);
        const lobeSecondary = Math.pow(h2, 1.55) * 0.20;
        const inwardDot = rxDir * inwardDirX;
        const dirScale = 1.0 + inwardBias * inwardDot;
        rad *= 1.0 + flareStrength * (0.22 * ramp + bell * (0.36 + 0.68 * lobePrimary + lobeSecondary) * dirScale);
        fluteRidge = Math.min(1.0, lobePrimary * 0.80 + lobeSecondary * 0.42);
        if (t < 0.08) {
          soilDrop = -0.022 * lobePrimary * (1.0 - t / 0.08);
        }
      }

      const ridge = (
        Math.sin(theta * 5.0 + t * 4.2 + seedPhase) * 0.65
        + Math.cos(theta * 3.0 - t * 2.8 + seedPhase * 1.5) * 0.35
      ) * barkRidge * (1.0 - 0.52 * t);
      rad = Math.max(0.004, rad * (1.0 + ridge));

      let vx = P.x + rxDir * rad;
      const vy = P.y + ryDir * rad + soilDrop;
      let vz = P.z + rzDir * rad;

      // 底部板根平滑软收束于雪瓷花池围栏内侧（tanh 柔和过渡，绝无尖锐折断断面！）
      if (t < flareHeight && curbRx > 0 && curbRz > 0) {
        const ex = vx / curbRx;
        const ez = (vz - curbCenterZ) / curbRz;
        const eDist = Math.hypot(ex, ez);
        if (eDist > 0.86) {
          const target = 0.86 + 0.09 * Math.tanh((eDist - 0.86) * 4.0);
          const pull = target / eDist;
          vx *= pull;
          vz = curbCenterZ + (vz - curbCenterZ) * pull;
        }
      }

      const vi = i * ringVerts + j;
      const i3 = vi * 3;
      positions[i3] = vx;
      positions[i3 + 1] = vy;
      positions[i3 + 2] = vz;
      uvs[vi * 2] = u * 1.2;
      uvs[vi * 2 + 1] = t * uvScaleV;

      // 柔和板根凹谷雕塑感微影 + 暗土根领自然过渡（严控无死黑）
      const valleyAO = t < flareHeight
        ? (0.82 + 0.19 * fluteRidge) * (0.90 + 0.10 * (t / flareHeight))
        : (0.95 + 0.07 * Math.min(1, t));
      const soilCollar = t < 0.16 ? Math.pow(1.0 - t / 0.16, 1.3) * 0.24 : 0.0;
      const cr = valleyAO * (1.0 - soilCollar * 0.52);
      const cg = valleyAO * (1.0 - soilCollar * 0.44);
      const cb = valleyAO * (1.0 - soilCollar * 0.56);
      colors[i3] = Math.max(0.62, Math.min(1.06, cr));
      colors[i3 + 1] = Math.max(0.64, Math.min(1.06, cg));
      colors[i3 + 2] = Math.max(0.60, Math.min(1.06, cb));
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

  const tipIdx = (tSegs + 1) * ringVerts;
  positions[tipIdx * 3] = lastP.x + lastT.x * (rEnd * 0.5);
  positions[tipIdx * 3 + 1] = lastP.y + lastT.y * (rEnd * 0.5);
  positions[tipIdx * 3 + 2] = lastP.z + lastT.z * (rEnd * 0.5);
  uvs[tipIdx * 2] = 0.5;
  uvs[tipIdx * 2 + 1] = uvScaleV;
  colors[tipIdx * 3] = 1.0;
  colors[tipIdx * 3 + 1] = 1.0;
  colors[tipIdx * 3 + 2] = 1.0;
  const lastRingStart = tSegs * ringVerts;
  for (let j = 0; j < rSegs; j++) {
    indices.push(lastRingStart + j, tipIdx, lastRingStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 粗壮圆润连续雕塑板根几何体（供圣树双主干 5~6 道板根合批使用：
 * 截面呈饱满圆拱形无缝嵌入主干，沿曲线拱出暗褐土丘并平滑深埋入土 y <= -0.10，全封闭封口零尖刺断面！）
 */
function createSculptedButtressRootGeo(THREE, curve, rStart = 0.16, rEnd = 0.055, tubularSegs = 16, radialSegs = 12, seedPhase = 0) {
  const tSegs = Math.max(8, tubularSegs);
  const rSegs = Math.max(8, radialSegs);
  const ringVerts = rSegs + 1;
  const vertCount = (tSegs + 1) * ringVerts + 2; // 首尾全封闭封口
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  const indices = [];

  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const Side = new THREE.Vector3();
  const Up = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const firstP = new THREE.Vector3();
  const firstT = new THREE.Vector3();
  const lastP = new THREE.Vector3();
  const lastT = new THREE.Vector3();
  const curveLen = Math.max(0.25, curve.getLength());
  const uvScaleV = curveLen / Math.max(0.22, rStart * Math.PI * 2);

  for (let i = 0; i <= tSegs; i++) {
    const t = i / tSegs;
    curve.getPoint(t, P);
    curve.getTangent(t, T);
    if (T.lengthSq() < 1e-10) T.set(0, -1, 0);
    else T.normalize();

    // 稳健无翻转的板根标架（Up 始终偏向上方令板根脊背圆润隆起，绝不扭曲成薄刀片）
    Side.crossVectors(worldUp, T);
    if (Side.lengthSq() < 1e-5) Side.set(1, 0, 0);
    else Side.normalize();
    Up.crossVectors(T, Side).normalize();
    if (Up.y < 0) {
      Up.negate();
      Side.negate();
    }

    if (i === 0) { firstP.copy(P); firstT.copy(T); }
    if (i === tSegs) { lastP.copy(P); lastT.copy(T); }

    const ratio = Math.max(1e-3, rEnd / Math.max(1e-3, rStart));
    const baseR = rStart * Math.pow(ratio, Math.pow(t, 0.92));
    // 根部紧贴主干处微微加厚，向外圆润渐细，截面纵横比柔和圆拱（非锐利三角薄片！）
    const swell = 1.0 + 0.14 * Math.sin(t * Math.PI) + 0.04 * Math.sin(t * Math.PI * 3.0 + seedPhase);
    const rxScale = 0.92;
    const ryScale = 1.18 - 0.24 * t; // 近干呈圆润高拱板根，入土段趋于饱满圆根

    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const theta = u * Math.PI * 2;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const barkWav = 1.0 + 0.032 * Math.sin(theta * 4.0 + t * 4.5 + seedPhase);
      const localS = c * baseR * swell * rxScale * barkWav;
      const localU = s * baseR * swell * ryScale * barkWav;

      const vi = i * ringVerts + j;
      const i3 = vi * 3;
      positions[i3] = P.x + Side.x * localS + Up.x * localU;
      positions[i3 + 1] = P.y + Side.y * localS + Up.y * localU;
      positions[i3 + 2] = P.z + Side.z * localS + Up.z * localU;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = t * uvScaleV;

      // 脊背温润受光 + 底部根领自然柔和压暗融入暗褐沃土
      const topLift = 0.84 + 0.18 * (0.5 + 0.5 * s);
      const buryAO = 1.0 - Math.pow(t, 1.35) * 0.26;
      const ao = Math.max(0.62, Math.min(1.04, topLift * buryAO));
      colors[i3] = ao * 0.96;
      colors[i3 + 1] = ao * 0.96;
      colors[i3 + 2] = ao * 0.94;
    }
  }

  for (let i = 0; i < tSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * ringVerts + j;
      const b = a + 1;
      const c = (i + 1) * ringVerts + j;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  // 首端封口（深藏主干心内）与末端封口（深埋土丘下 y <= -0.10）
  const startCapIdx = (tSegs + 1) * ringVerts;
  positions[startCapIdx * 3] = firstP.x - firstT.x * (rStart * 0.35);
  positions[startCapIdx * 3 + 1] = firstP.y - firstT.y * (rStart * 0.35);
  positions[startCapIdx * 3 + 2] = firstP.z - firstT.z * (rStart * 0.35);
  uvs[startCapIdx * 2] = 0.5;
  uvs[startCapIdx * 2 + 1] = 0.0;
  colors[startCapIdx * 3] = 0.86;
  colors[startCapIdx * 3 + 1] = 0.86;
  colors[startCapIdx * 3 + 2] = 0.84;
  for (let j = 0; j < rSegs; j++) {
    indices.push(startCapIdx, j + 1, j);
  }

  const endCapIdx = startCapIdx + 1;
  positions[endCapIdx * 3] = lastP.x + lastT.x * (rEnd * 0.45);
  positions[endCapIdx * 3 + 1] = Math.min(lastP.y - 0.02, lastP.y + lastT.y * (rEnd * 0.45));
  positions[endCapIdx * 3 + 2] = lastP.z + lastT.z * (rEnd * 0.45);
  uvs[endCapIdx * 2] = 0.5;
  uvs[endCapIdx * 2 + 1] = uvScaleV;
  colors[endCapIdx * 3] = 0.66;
  colors[endCapIdx * 3 + 1] = 0.66;
  colors[endCapIdx * 3 + 2] = 0.64;
  const lastRingStart = tSegs * ringVerts;
  for (let j = 0; j < rSegs; j++) {
    indices.push(lastRingStart + j, lastRingStart + j + 1, endCapIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** 带平滑枝领膨大（Branch Collar）与柔和顶点色 AO 的 3 级弯曲木质分枝几何体（供合批至主干网格） */
function createCollarBranchGeo(THREE, curve, rStart, rEnd, tubularSegs = 12, radialSegs = 8, collarFlare = 0.24, seedPhase = 0) {
  const tSegs = Math.max(4, tubularSegs);
  const rSegs = Math.max(5, radialSegs);
  const ringVerts = rSegs + 1;
  const vertCount = (tSegs + 1) * ringVerts + 1;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  const indices = [];

  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const lastP = new THREE.Vector3();
  const lastT = new THREE.Vector3(0, 1, 0);
  const curveLen = Math.max(0.06, curve.getLength());
  const uvScaleV = curveLen / Math.max(0.14, rStart * Math.PI * 2);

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
    let baseR = rStart * Math.pow(ratio, Math.pow(t, 0.86));
    if (collarFlare > 0 && t < 0.24) {
      const ct = 1.0 - t / 0.24;
      baseR *= 1.0 + collarFlare * ct * ct * (3.0 - 2.0 * ct);
    }
    const knot = 1.0 + 0.025 * Math.sin(t * Math.PI * 3.0 + seedPhase);
    const branchAO = 0.88 + 0.14 * Math.min(1.0, t / 0.45);

    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const theta = u * Math.PI * 2;
      const ridge = Math.sin(theta * 5.0 + t * 4.0 + seedPhase) * 0.032 * (1.0 - 0.5 * t);
      const rad = Math.max(0.003, baseR * knot * (1.0 + ridge));
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const nx = N.x * c + B.x * s;
      const ny = N.y * c + B.y * s;
      const nz = N.z * c + B.z * s;

      const vi = i * ringVerts + j;
      const i3 = vi * 3;
      positions[i3] = P.x + nx * rad;
      positions[i3 + 1] = P.y + ny * rad;
      positions[i3 + 2] = P.z + nz * rad;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = t * uvScaleV;

      const downShade = 1.0 - Math.max(0, -ny) * 0.10;
      const ao = Math.max(0.76, Math.min(1.04, branchAO * downShade));
      colors[i3] = ao;
      colors[i3 + 1] = ao;
      colors[i3 + 2] = ao;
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
  const tipIdx = (tSegs + 1) * ringVerts;
  positions[tipIdx * 3] = lastP.x + lastT.x * (rEnd * 0.5);
  positions[tipIdx * 3 + 1] = lastP.y + lastT.y * (rEnd * 0.5);
  positions[tipIdx * 3 + 2] = lastP.z + lastT.z * (rEnd * 0.5);
  uvs[tipIdx * 2] = 0.5;
  uvs[tipIdx * 2 + 1] = uvScaleV;
  colors[tipIdx * 3] = 1.0;
  colors[tipIdx * 3 + 1] = 1.0;
  colors[tipIdx * 3 + 2] = 1.0;
  const lastRingStart = tSegs * ringVerts;
  for (let j = 0; j < rSegs; j++) {
    indices.push(lastRingStart + j, tipIdx, lastRingStart + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 方案 A 弯曲 3×2 双拱穹顶叶簇壳构造器（零平直 PlaneGeometry 交叉纸片！）
 * 携带解析几何法线 aGeoNormal（供切向平滑掠射柔隐与高频风颤）+ 2×2 图集防渗边象限 UV + aLeafMeta
 */
function buildPlanACurvedShellQuad(THREE, {
  width = 1.0,
  height = 0.92,
  archU = 0.28,
  archV = 0.22,
  tileIdx = 0,
  is2x2Atlas = true,
  flipU = false,
  phase = 0.0,
  outerMask = 0.72,
  flutterWeight = 0.85,
  tintColor = [1, 1, 1],
} = {}) {
  const segU = 3;
  const segV = 2;
  const cols = segU + 1;
  const rows = segV + 1;
  const vCount = cols * rows;

  const pos = new Float32Array(vCount * 3);
  const geoNorm = new Float32Array(vCount * 3);
  const uv = new Float32Array(vCount * 2);
  const color = new Float32Array(vCount * 3);
  const meta = new Float32Array(vCount * 3);
  const idx = [];

  const tx = tileIdx & 1;
  const ty = (tileIdx >> 1) & 1;
  const pad = is2x2Atlas ? 0.014 : 0.008;
  const uMin = is2x2Atlas ? (tx * 0.5 + pad) : pad;
  const uMax = is2x2Atlas ? ((tx + 1) * 0.5 - pad) : (1.0 - pad);
  const vMin = is2x2Atlas ? (ty * 0.5 + pad) : pad;
  const vMax = is2x2Atlas ? ((ty + 1) * 0.5 - pad) : (1.0 - pad);

  for (let iv = 0; iv < rows; iv++) {
    const fv = iv / segV;
    const sv = (fv - 0.5) * 2.0;
    for (let iu = 0; iu < cols; iu++) {
      const fu = iu / segU;
      const su = (fu - 0.5) * 2.0;

      const x = su * width * 0.5;
      const y = sv * height * 0.5;
      const z = (1.0 - su * su) * archU * width * 0.5
        + (1.0 - sv * sv) * archV * height * 0.5
        - (archU * width + archV * height) * 0.25;

      const dzdx = -2.0 * su * archU;
      const dzdy = -2.0 * sv * archV;
      let nx = -dzdx;
      let ny = -dzdy;
      let nz = 1.0;
      const nLen = Math.hypot(nx, ny, nz) || 1.0;
      nx /= nLen; ny /= nLen; nz /= nLen;

      const vi = iv * cols + iu;
      pos[vi * 3] = x;
      pos[vi * 3 + 1] = y;
      pos[vi * 3 + 2] = z;

      geoNorm[vi * 3] = nx;
      geoNorm[vi * 3 + 1] = ny;
      geoNorm[vi * 3 + 2] = nz;

      uv[vi * 2] = flipU ? (uMax + (uMin - uMax) * fu) : (uMin + (uMax - uMin) * fu);
      uv[vi * 2 + 1] = vMin + (vMax - vMin) * fv;

      const rimEdge = Math.min(1.0, Math.hypot(su, sv) * 0.72);
      const vLift = 0.94 + 0.11 * fv;
      color[vi * 3] = tintColor[0] * vLift;
      color[vi * 3 + 1] = tintColor[1] * vLift;
      color[vi * 3 + 2] = tintColor[2] * vLift;

      meta[vi * 3] = flutterWeight * (0.35 + 0.65 * rimEdge);
      meta[vi * 3 + 1] = Math.min(1.0, outerMask * (0.75 + 0.25 * rimEdge));
      meta[vi * 3 + 2] = phase;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(geoNorm.slice(), 3));
  geo.setAttribute('aGeoNormal', new THREE.BufferAttribute(geoNorm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geo.setAttribute('aLeafMeta', new THREE.BufferAttribute(meta, 3));
  geo.setIndex(idx);
  return geo;
}

/** 解析真实树皮 PBR（优先 worldTex.bark('birch' | 'ancient')，带 _n 与 _r） */
function resolveBarkPbrSuite(worldTex, kind = 'ancient') {
  if (!worldTex) return { map: null, normalMap: null, roughnessMap: null };
  try {
    const raw = typeof worldTex.bark === 'function' ? worldTex.bark(kind) : null;
    if (raw && raw.isTexture) {
      return {
        map: raw,
        normalMap: raw.userData?.normalMap || worldTex.normals?.bark || worldTex.normals?.walnut || null,
        roughnessMap: raw.userData?.roughnessMap || worldTex.roughness?.bark || null,
      };
    }
    if (raw && typeof raw === 'object') {
      return {
        map: raw.map || null,
        normalMap: raw.normalMap || raw.map?.userData?.normalMap || worldTex.normals?.bark || null,
        roughnessMap: raw.roughnessMap || raw.map?.userData?.roughnessMap || worldTex.roughness?.bark || null,
      };
    }
  } catch (_) {}
  return { map: null, normalMap: worldTex.normals?.walnut || null, roughnessMap: null };
}

/** 像素级辅助：从浮点高度场生成 3x3 Sobel 切线空间法线 Canvas（支持周期无缝或边缘钳制） */
function buildSobelNormalCanvas(height, sz, strength = 3.8, periodic = true) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const nc = document.createElement('canvas');
  nc.width = sz;
  nc.height = sz;
  const nCtx = nc.getContext('2d');
  if (!nCtx || typeof nCtx.createImageData !== 'function') return null;
  const nImg = nCtx.createImageData(sz, sz);
  const dst = nImg.data;
  const sampleH = periodic
    ? (x, y) => height[((y + sz) % sz) * sz + ((x + sz) % sz)]
    : (x, y) => height[Math.max(0, Math.min(sz - 1, y)) * sz + Math.max(0, Math.min(sz - 1, x))];
  for (let y = 0; y < sz; y++) {
    const row = y * sz;
    for (let x = 0; x < sz; x++) {
      const tl = sampleH(x - 1, y - 1);
      const tc = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const ml = sampleH(x - 1, y);
      const mr = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const bc = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);
      const dx = ((tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl)) * strength;
      const dy = ((bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const inv = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const p = (row + x) << 2;
      dst[p] = Math.max(0, Math.min(255, Math.round((nx * 0.5 + 0.5) * 255)));
      dst[p + 1] = Math.max(0, Math.min(255, Math.round((ny * 0.5 + 0.5) * 255)));
      dst[p + 2] = Math.max(0, Math.min(255, Math.round((nz * 0.5 + 0.5) * 255)));
      dst[p + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
  return nc;
}

/** 512×512 像素级高对比自然风化青石板 3A PBR 套件（map + 独立高度场 Sobel normalMap + 颗粒 roughnessMap） */
function createNaturalFlagstoneSuite(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, normalMap: null, roughnessMap: null };
  }
  const sz = 512;
  const mapC = document.createElement('canvas');
  mapC.width = sz;
  mapC.height = sz;
  const roughC = document.createElement('canvas');
  roughC.width = sz;
  roughC.height = sz;
  const ctx = mapC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  if (!ctx || !rCtx || typeof ctx.createImageData !== 'function') {
    return { map: null, normalMap: null, roughnessMap: null };
  }

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const hash2i = (ix, iy, seed) => {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const makeGrid = (gx, gy, seed) => {
    const arr = new Float32Array(gx * gy);
    for (let j = 0; j < gy; j++) {
      for (let i = 0; i < gx; i++) arr[j * gx + i] = hash2i(i, j, seed);
    }
    return (u, v) => {
      const fx = clamp01(u) * (gx - 1);
      const fy = clamp01(v) * (gy - 1);
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const x1 = Math.min(gx - 1, x0 + 1);
      const y1 = Math.min(gy - 1, y0 + 1);
      const tx = fx - x0;
      const ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      return lerp(
        lerp(arr[y0 * gx + x0], arr[y0 * gx + x1], sx),
        lerp(arr[y1 * gx + x0], arr[y1 * gx + x1], sx),
        sy
      );
    };
  };
  const makeFBM = (gx, gy, octaves, gain, seed) => {
    const layers = [];
    let amp = 1.0;
    let total = 0;
    for (let o = 0; o < octaves; o++) {
      layers.push({ fn: makeGrid(gx << o, gy << o, seed + o * 101), amp });
      total += amp;
      amp *= gain;
    }
    const inv = 1 / total;
    return (u, v) => {
      let s = 0;
      for (let o = 0; o < layers.length; o++) s += layers[o].fn(u, v) * layers[o].amp;
      return s * inv;
    };
  };
  const makeWorley = (cx, cy, seed) => {
    const px = new Float32Array(cx * cy);
    const py = new Float32Array(cx * cy);
    for (let j = 0; j < cy; j++) {
      for (let i = 0; i < cx; i++) {
        const idx = j * cx + i;
        px[idx] = 0.12 + hash2i(i, j, seed) * 0.76;
        py[idx] = 0.12 + hash2i(i, j, seed + 61) * 0.76;
      }
    }
    return (u, v) => {
      const fu = clamp01(u) * cx;
      const fv = clamp01(v) * cy;
      const ix = Math.floor(fu);
      const iy = Math.floor(fv);
      const rx = fu - ix;
      const ry = fv - iy;
      let dMin = 9.0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = clamp(iy + dy, 0, cy - 1);
        for (let dx = -1; dx <= 1; dx++) {
          const nx = clamp(ix + dx, 0, cx - 1);
          const idx = ny * cx + nx;
          const ddx = dx + px[idx] - rx;
          const ddy = dy + py[idx] - ry;
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 < dMin) dMin = d2;
        }
      }
      return Math.sqrt(dMin);
    };
  };

  // 先在独立裂纹掩码 Canvas 绘制天然微裂纹与分叉石缝（保证漫反射、高度场、粗糙度 100% 对齐）
  const crackC = document.createElement('canvas');
  crackC.width = sz;
  crackC.height = sz;
  const cCtx = crackC.getContext('2d');
  cCtx.fillStyle = '#000000';
  cCtx.fillRect(0, 0, sz, sz);
  const rng = createRng(62417);
  for (let v = 0; v < 14; v++) {
    let x = 36 + rng() * (sz - 72);
    let y = 36 + rng() * (sz - 72);
    let dir = rng() * Math.PI * 2;
    cCtx.strokeStyle = `rgba(255,255,255,${(0.45 + rng() * 0.45).toFixed(2)})`;
    cCtx.lineWidth = 1.3 + rng() * 1.9;
    cCtx.lineCap = 'round';
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      dir += (rng() - 0.5) * 0.92;
      const step = 18 + rng() * 34;
      x += Math.cos(dir) * step;
      y += Math.sin(dir) * step;
      cCtx.lineTo(x, y);
    }
    cCtx.stroke();
  }
  const crackData = cCtx.getImageData(0, 0, sz, sz).data;

  const macroFBM = makeFBM(5, 5, 3, 0.55, 62501);
  const grainFBM = makeFBM(18, 18, 3, 0.54, 62603);
  const fineN = makeGrid(96, 96, 62711);
  const edgeChipN = makeGrid(32, 32, 62819);
  const mossFBM = makeFBM(7, 7, 3, 0.55, 62927);
  const pitWorley = makeWorley(22, 22, 63031);

  const mapImg = ctx.createImageData(sz, sz);
  const mapDst = mapImg.data;
  const roughImg = rCtx.createImageData(sz, sz);
  const roughDst = roughImg.data;
  const height = new Float32Array(sz * sz);
  const invSz = 1 / sz;

  for (let y = 0; y < sz; y++) {
    const v = y * invSz;
    const row = y * sz;
    const dy = (v - 0.5) * 2.0;
    for (let x = 0; x < sz; x++) {
      const u = x * invSz;
      const dx = (u - 0.5) * 2.0;
      const p = (row + x) << 2;

      const macro = macroFBM(u, v);
      const grain = grainFBM(u, v);
      const fine = fineN(u, v);
      const speck = hash2i(x, y, 63149);
      const mossN = mossFBM(u, v);
      const chip = (edgeChipN(u, v) - 0.5) * 0.14;

      // 圆周粗糙磨损石缘 + 泥土/青苔交界（匹配有机多边形石板 UV）
      const radial = Math.sqrt(dx * dx + dy * dy) + chip;
      const edgeWear = smoothstep(0.64, 0.94, radial);
      const rimDirt = smoothstep(0.76, 1.02, radial);
      const rimMoss = smoothstep(0.56, 0.92, radial) * smoothstep(0.36, 0.72, mossN);
      const crack = crackData[p] / 255;

      // Worley 天然矿坑凹点（微颗粒蚀孔）
      const pitZone = smoothstep(0.34, 0.74, macro + edgeWear * 0.25);
      const pit = (1.0 - smoothstep(0.08, 0.30, pitWorley(u, v))) * pitZone;
      const darkFleck = fine < 0.20 ? (0.20 - fine) * 3.5 : 0;
      const quartzSpark = speck > 0.91 ? (speck - 0.91) * 3.8 : 0;

      // 高度场：石面微起伏 - 深蚀矿坑 - 清晰石裂深槽 - 磨损边缘坡降与土槽咬合 + 边缘苔藓颗粒
      let hVal = 0.80
        + (macro - 0.5) * 0.13
        + (grain - 0.5) * 0.095
        + (fine - 0.5) * 0.042
        - pit * 0.20
        - darkFleck * 0.055
        - crack * 0.36
        - edgeWear * 0.30
        - rimDirt * 0.20
        + rimMoss * 0.065 * grain;
      hVal = clamp01(hVal);
      height[row + x] = hVal;

      // 纪念林冷青灰花岗石板底色（沉稳通透，绝无紫灰塑料与过曝死白）
      const gradShift = (1.0 - (u * 0.5 + v * 0.5)) * 18 - 9;
      const surfVar = (macro - 0.5) * 30 + (grain - 0.5) * 22 + (fine - 0.5) * 14;
      const shoulderLight = smoothstep(0.56, 0.72, radial) * (1.0 - smoothstep(0.72, 0.88, radial)) * 9.5;
      let r = 148 + gradShift + surfVar + shoulderLight - pit * 30 - darkFleck * 44 + quartzSpark * 16;
      let g = 160 + gradShift + surfVar * 0.98 + shoulderLight - pit * 28 - darkFleck * 40 + quartzSpark * 16;
      let b = 169 + gradShift + surfVar * 0.96 + shoulderLight * 1.03 - pit * 24 - darkFleck * 36 + quartzSpark * 18;

      // 裂纹深槽高对比 AO + 边缘泥土暗槽（深化石缘与砂土沟槽立体咬合）
      r = lerp(r, 46 + grain * 15, crack * 0.84);
      g = lerp(g, 55 + grain * 17, crack * 0.84);
      b = lerp(b, 63 + grain * 17, crack * 0.84);

      if (rimDirt > 0.01) {
        r = lerp(r, 62 + grain * 18, rimDirt * 0.72);
        g = lerp(g, 65 + grain * 18, rimDirt * 0.72);
        b = lerp(b, 60 + grain * 15, rimDirt * 0.72);
      }
      if (rimMoss > 0.01) {
        r = lerp(r, 58 + grain * 16, rimMoss * 0.74);
        g = lerp(g, 102 + grain * 24, rimMoss * 0.74);
        b = lerp(b, 62 + grain * 15, rimMoss * 0.74);
      }

      // 哑光颗粒粗糙度（干燥石面严格 0.76–0.92，杜绝塑料油光；裂纹与边缘泥苔 0.91–0.96）
      let rough = 0.82
        + (1.0 - macro) * 0.065
        + (grain - 0.5) * 0.12
        + (fine - 0.5) * 0.055
        + pit * 0.10
        + darkFleck * 0.055
        - quartzSpark * 0.03
        + edgeWear * 0.07;
      rough = clamp(rough, 0.76, 0.92);
      rough = lerp(rough, 0.945, Math.max(crack * 0.86, rimDirt * 0.82, rimMoss * 0.85));
      rough = clamp(rough, 0.76, 0.96);
      const rByte = (rough * 255 + 0.5) | 0;

      mapDst[p] = clamp(r, 0, 232) | 0;
      mapDst[p + 1] = clamp(g, 0, 236) | 0;
      mapDst[p + 2] = clamp(b, 0, 240) | 0;
      mapDst[p + 3] = 255;

      roughDst[p] = rByte;
      roughDst[p + 1] = rByte;
      roughDst[p + 2] = rByte;
      roughDst[p + 3] = 255;
    }
  }

  ctx.putImageData(mapImg, 0, 0);
  rCtx.putImageData(roughImg, 0, 0);

  const normC = buildSobelNormalCanvas(height, sz, 4.25, false);
  const mapTex = new THREE.CanvasTexture(mapC);
  mapTex.wrapS = THREE.ClampToEdgeWrapping;
  mapTex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = 4;
  mapTex.needsUpdate = true;

  const roughTex = new THREE.CanvasTexture(roughC);
  roughTex.wrapS = THREE.ClampToEdgeWrapping;
  roughTex.wrapT = THREE.ClampToEdgeWrapping;
  if ('NoColorSpace' in THREE) roughTex.colorSpace = THREE.NoColorSpace;
  roughTex.anisotropy = 4;
  roughTex.needsUpdate = true;

  let normTex = null;
  if (normC) {
    normTex = new THREE.CanvasTexture(normC);
    normTex.wrapS = THREE.ClampToEdgeWrapping;
    normTex.wrapT = THREE.ClampToEdgeWrapping;
    if ('NoColorSpace' in THREE) normTex.colorSpace = THREE.NoColorSpace;
    normTex.anisotropy = 4;
    normTex.needsUpdate = true;
    tracker.tex(normTex);
  }

  return {
    map: tracker.tex(mapTex),
    normalMap: normTex,
    roughnessMap: tracker.tex(roughTex),
  };
}

/** 512×512 纪念林雪瓷祭坛广场石板 3A PBR 套件（单砖 ±9% 随机明暗微差 + 深陷冷灰砖缝 AO + Sobel 法线 + 颗粒粗糙度，绝不烧白） */
function createMemorialPlazaFlagstoneSuite(THREE, tracker, rx = 2.6, ry = 2.6) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, normalMap: null, roughnessMap: null };
  }
  const sz = 512;
  const mapC = document.createElement('canvas');
  mapC.width = sz;
  mapC.height = sz;
  const roughC = document.createElement('canvas');
  roughC.width = sz;
  roughC.height = sz;
  const ctx = mapC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  if (!ctx || !rCtx || typeof ctx.createImageData !== 'function') {
    return { map: null, normalMap: null, roughnessMap: null };
  }

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const fract = (x) => x - Math.floor(x);
  const hash2i = (ix, iy, seed) => {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const makePeriodicGrid = (gx, gy, seed) => {
    const arr = new Float32Array(gx * gy);
    for (let j = 0; j < gy; j++) {
      for (let i = 0; i < gx; i++) arr[j * gx + i] = hash2i(i, j, seed);
    }
    return (u, v) => {
      const fx = fract(u) * gx;
      const fy = fract(v) * gy;
      const x0 = Math.floor(fx) % gx;
      const y0 = Math.floor(fy) % gy;
      const x1 = (x0 + 1) % gx;
      const y1 = (y0 + 1) % gy;
      const tx = fx - Math.floor(fx);
      const ty = fy - Math.floor(fy);
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      return lerp(
        lerp(arr[y0 * gx + x0], arr[y0 * gx + x1], sx),
        lerp(arr[y1 * gx + x0], arr[y1 * gx + x1], sx),
        sy
      );
    };
  };
  const makePeriodicFBM = (gx, gy, octaves, gain, seed) => {
    const layers = [];
    let amp = 1.0;
    let total = 0;
    for (let o = 0; o < octaves; o++) {
      layers.push({ fn: makePeriodicGrid(gx << o, gy << o, seed + o * 89), amp });
      total += amp;
      amp *= gain;
    }
    const inv = 1 / total;
    return (u, v) => {
      let s = 0;
      for (let o = 0; o < layers.length; o++) s += layers[o].fn(u, v) * layers[o].amp;
      return s * inv;
    };
  };
  const makePeriodicWorley = (cx, cy, seed) => {
    const px = new Float32Array(cx * cy);
    const py = new Float32Array(cx * cy);
    for (let j = 0; j < cy; j++) {
      for (let i = 0; i < cx; i++) {
        const idx = j * cx + i;
        px[idx] = 0.1 + hash2i(i, j, seed) * 0.8;
        py[idx] = 0.1 + hash2i(i, j, seed + 47) * 0.8;
      }
    }
    return (u, v) => {
      const fu = fract(u) * cx;
      const fv = fract(v) * cy;
      const ix = Math.floor(fu);
      const iy = Math.floor(fv);
      const rx = fu - ix;
      const ry = fv - iy;
      let dMin = 9.0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = ((iy + dy) % cy + cy) % cy;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = ((ix + dx) % cx + cx) % cx;
          const idx = ny * cx + nx;
          const ddx = dx + px[idx] - rx;
          const ddy = dy + py[idx] - ry;
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 < dMin) dMin = d2;
        }
      }
      return Math.sqrt(dMin);
    };
  };

  // 6 行错缝 × 4 块精琢纪念林雪瓷石板（24 块独立切石，优雅大板规格）
  const rows = 6;
  const cols = 4;
  const rowSplits = [
    [0.04, 0.30, 0.56, 0.80],
    [0.14, 0.42, 0.67, 0.91],
    [0.06, 0.33, 0.58, 0.83],
    [0.18, 0.45, 0.71, 0.94],
    [0.02, 0.27, 0.53, 0.78],
    [0.15, 0.40, 0.65, 0.89],
  ];
  const anchors = [
    [206, 214, 224],
    [194, 203, 215],
    [213, 219, 228],
    [186, 196, 209],
  ];
  const total = rows * cols;
  const bR = new Float32Array(total);
  const bG = new Float32Array(total);
  const bB = new Float32Array(total);
  const bElev = new Float32Array(total);
  const bTiltX = new Float32Array(total);
  const bTiltY = new Float32Array(total);
  const bWear = new Float32Array(total);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = r * cols + c;
      const h1 = hash2i(c * 7 + 5, r * 11 + 3, 73109);
      const h2 = hash2i(c * 13 + 7, r * 17 + 11, 73181);
      const h3 = hash2i(c * 19 + 13, r * 23 + 17, 73243);
      const h4 = hash2i(c * 29 + 19, r * 31 + 23, 73309);
      const h5 = hash2i(c * 37 + 29, r * 41 + 31, 73363);
      const h6 = hash2i(c * 43 + 37, r * 47 + 41, 73417);
      const idxA = (r * 3 + c * 5 + Math.floor(h1 * 4)) & 3;
      const idxB = (idxA + 1 + Math.floor(h2 * 3)) & 3;
      const ar = lerp(anchors[idxA][0], anchors[idxB][0], h2 * 0.5);
      const ag = lerp(anchors[idxA][1], anchors[idxB][1], h2 * 0.5);
      const ab = lerp(anchors[idxA][2], anchors[idxB][2], h2 * 0.5);
      // 单砖 ±10% 明暗随机微差 + 微妙冷暖矿石色温差（绝不过曝烧白）
      const lumMul = 0.90 + h1 * 0.20;
      const temp = (h4 - 0.5) * 11.0;
      bR[id] = clamp(ar * lumMul + temp * 0.65, 150, 226);
      bG[id] = clamp(ag * lumMul + temp * 0.25, 160, 230);
      bB[id] = clamp(ab * lumMul - temp * 0.55, 170, 234);
      bElev[id] = (h3 - 0.5) * 0.088;
      bTiltX[id] = (h5 - 0.5) * 0.125;
      bTiltY[id] = (h6 - 0.5) * 0.125;
      bWear[id] = hash2i(id, 53, 73471);
    }
  }

  const warpX = makePeriodicGrid(10, 10, 74003);
  const warpY = makePeriodicGrid(10, 10, 74077);
  const chipN = makePeriodicGrid(48, 48, 74159);
  const macroFBM = makePeriodicFBM(4, 4, 3, 0.54, 74209);
  const grainFBM = makePeriodicFBM(16, 16, 3, 0.54, 74311);
  const fineSpeckN = makePeriodicGrid(128, 128, 74413);
  const pitWorley = makePeriodicWorley(24, 24, 74509);
  const seamMossFBM = makePeriodicFBM(6, 6, 2, 0.55, 74603);

  const mapImg = ctx.createImageData(sz, sz);
  const mapDst = mapImg.data;
  const roughImg = rCtx.createImageData(sz, sz);
  const roughDst = roughImg.data;
  const height = new Float32Array(sz * sz);
  const invSz = 1 / sz;
  const mortarHalf = 0.0050;
  const bevelW = 0.0132;

  for (let y = 0; y < sz; y++) {
    const v = y * invSz;
    const rowBase = y * sz;
    for (let x = 0; x < sz; x++) {
      const u = x * invSz;
      const uw = fract(u + (warpX(u, v) - 0.5) * 0.0046);
      const vw = fract(v + (warpY(u, v) - 0.5) * 0.0046);

      const vScaled = vw * rows;
      const rIdx = Math.floor(vScaled) % rows;
      const lv = vScaled - Math.floor(vScaled);
      const distTop = lv / rows;
      const distBot = (1.0 - lv) / rows;
      const distY = distTop < distBot ? distTop : distBot;

      const sp = rowSplits[rIdx];
      let cIdx;
      let left;
      let right;
      if (uw < sp[0]) { cIdx = 3; left = sp[3] - 1.0; right = sp[0]; }
      else if (uw < sp[1]) { cIdx = 0; left = sp[0]; right = sp[1]; }
      else if (uw < sp[2]) { cIdx = 1; left = sp[1]; right = sp[2]; }
      else if (uw < sp[3]) { cIdx = 2; left = sp[2]; right = sp[3]; }
      else { cIdx = 3; left = sp[3]; right = sp[0] + 1.0; }

      const spanW = Math.max(0.06, right - left);
      const lu = clamp01((uw - left) / spanW);
      const distLeft = uw - left;
      const distRight = right - uw;
      const distX = distLeft < distRight ? distLeft : distRight;
      const id = rIdx * cols + cIdx;

      const cr = 0.0085;
      const cx = cr - distX;
      const cy = cr - distY;
      const edgeDist = (cx > 0 && cy > 0)
        ? cr - Math.sqrt(cx * cx + cy * cy)
        : (distX < distY ? distX : distY);

      const chip = (chipN(u, v) - 0.5) * 0.0026;
      const groutEdge = mortarHalf + chip;
      const brickMask = smoothstep(groutEdge, groutEdge + bevelW, edgeDist);
      const bevelDome = Math.sqrt(clamp01(brickMask));
      const creviceAO = smoothstep(groutEdge * 0.45, groutEdge + bevelW * 2.2, edgeDist);

      const macro = macroFBM(u, v);
      const grain = grainFBM(u, v);
      const fine = fineSpeckN(u, v);
      const speck = hash2i(x, y, 74707);
      const pitZone = smoothstep(0.38, 0.76, macro + (1.0 - bWear[id]) * 0.14);
      const pit = (pitZone > 0.04 && brickMask > 0.05)
        ? (1.0 - smoothstep(0.07, 0.27, pitWorley(u, v))) * pitZone
        : 0;
      const darkFleck = fine < 0.19 ? (0.19 - fine) * 3.2 : 0;
      const quartzSpark = speck > 0.91 ? (speck - 0.91) * 3.4 : 0;
      const crevice = 1.0 - brickMask;
      const mossMask = smoothstep(0.64, 0.88, crevice * (0.52 + seamMossFBM(u, v) * 0.68));

      const tilt = (lu - 0.5) * bTiltX[id] + (lv - 0.5) * bTiltY[id];
      const innerDome = smoothstep(0.0, 0.036, Math.max(0, edgeDist - groutEdge)) * 0.068;
      const mortarH = 0.042 + grain * 0.065 + mossMask * 0.042;
      const stoneH = 0.75 + innerDome + bElev[id] + tilt
        + (macro - 0.5) * 0.064 + (grain - 0.5) * 0.054 + (fine - 0.5) * 0.026
        - pit * 0.15 - darkFleck * 0.038;
      height[rowBase + x] = clamp01(lerp(mortarH, stoneH, bevelDome));

      const surfVar = (macro - 0.5) * 20 + (grain - 0.5) * 15 + (fine - 0.5) * 9;
      let sr = bR[id] + surfVar - pit * 25 - darkFleck * 34 + quartzSpark * 13;
      let sg = bG[id] + surfVar * 0.98 - pit * 24 - darkFleck * 32 + quartzSpark * 13;
      let sb = bB[id] + surfVar * 0.96 - pit * 21 - darkFleck * 28 + quartzSpark * 15;

      const topLeftRim = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.15, Math.min(distTop, distLeft))) * brickMask;
      const botRightRim = (1.0 - smoothstep(groutEdge, groutEdge + bevelW * 1.15, Math.min(distBot, distRight))) * brickMask;
      const edgeLight = topLeftRim * 12.5 - botRightRim * 13.5;
      const ao = 0.62 + creviceAO * 0.38;
      sr = (sr + edgeLight) * ao;
      sg = (sg + edgeLight) * ao;
      sb = (sb + edgeLight * 1.03) * ao;

      // 深陷纪念林冷灰砖缝 AO + 极克制缝底幽苔
      const mGrit = (grain - 0.5) * 16 + (fine - 0.5) * 10;
      const mr = 64 + mGrit;
      const mg = 74 + mGrit;
      const mb = 88 + mGrit * 1.04;
      let r = lerp(mr, sr, brickMask);
      let g = lerp(mg, sg, brickMask);
      let b = lerp(mb, sb, brickMask);
      if (mossMask > 0.01) {
        r = lerp(r, 62 + grain * 16, mossMask * 0.58);
        g = lerp(g, 96 + grain * 22, mossMask * 0.58);
        b = lerp(b, 68 + grain * 14, mossMask * 0.58);
      }

      // 哑光颗粒粗糙度：精琢干石面严格 0.76–0.92 | 深陷砖缝哑光砂浆 0.91–0.96（零塑料反光）
      const centerWear = smoothstep(0.012, 0.040, edgeDist) * (0.45 + bWear[id] * 0.55);
      let stoneRough = 0.82 - centerWear * 0.055 + (1.0 - macro) * 0.065 + (grain - 0.5) * 0.115
        + (fine - 0.5) * 0.055 + pit * 0.11 + darkFleck * 0.055 - quartzSpark * 0.025
        + (1.0 - creviceAO) * 0.085 + (bWear[id] - 0.5) * 0.04;
      stoneRough = clamp(stoneRough, 0.76, 0.92);
      const groutRough = clamp(0.93 + (fine - 0.5) * 0.032 + (1.0 - grain) * 0.024, 0.91, 0.96);
      const finalRough = lerp(groutRough, stoneRough, brickMask);
      const rByte = (clamp01(finalRough) * 255 + 0.5) | 0;

      const p = (rowBase + x) << 2;
      mapDst[p] = clamp(r, 0, 230) | 0;
      mapDst[p + 1] = clamp(g, 0, 234) | 0;
      mapDst[p + 2] = clamp(b, 0, 238) | 0;
      mapDst[p + 3] = 255;

      roughDst[p] = rByte;
      roughDst[p + 1] = rByte;
      roughDst[p + 2] = rByte;
      roughDst[p + 3] = 255;
    }
  }

  ctx.putImageData(mapImg, 0, 0);
  rCtx.putImageData(roughImg, 0, 0);

  const normC = buildSobelNormalCanvas(height, sz, 4.40, true);
  const wrap = (cv, isSrgb) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (isSrgb && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    else if (!isSrgb && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return tracker.tex(t);
  };
  return {
    map: wrap(mapC, true),
    normalMap: normC ? wrap(normC, false) : null,
    roughnessMap: wrap(roughC, false),
  };
}

/** 512×512 无极点无缝花岗岩碎晶与点状苔痕纹理（各向同性自然矿晶，严禁任何水平 fillRect 条纹！） */
function createMossyBoulderTex(THREE, tracker) {
  return makeCanvasTex(THREE, tracker, 512, 512, (ctx, w, h) => {
    const rng = createRng(51903);
    // 均匀哑光天然灰褐暖花岗岩基底（无水平渐变、无条带、无紫灰油光）
    ctx.fillStyle = '#8b969c';
    ctx.fillRect(0, 0, w, h);

    // 无缝平铺各向同性矿物大斑与零星青苔簇（全向随机角度，四边周期平铺零接缝）
    const drawWrappedBlob = (x, y, rx, ry, rot, colInner, colOuter) => {
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const bx = x + ox * w;
          const by = y + oy * h;
          const maxR = Math.max(rx, ry);
          if (bx + maxR < 0 || bx - maxR > w || by + maxR < 0 || by - maxR > h) continue;
          const g = ctx.createRadialGradient(bx, by, 1.5, bx, by, maxR);
          g.addColorStop(0, colInner);
          g.addColorStop(1, colOuter);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(bx, by, rx, ry, rot, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    for (let i = 0; i < 240; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const rx = 12 + rng() * 34;
      const ry = 10 + rng() * 30;
      const rot = rng() * Math.PI * 2;
      const roll = rng();
      if (roll < 0.14) {
        drawWrappedBlob(x, y, rx * 0.85, ry * 0.85, rot, 'rgba(84, 128, 86, 0.34)', 'rgba(84, 128, 86, 0)');
      } else if (roll < 0.56) {
        drawWrappedBlob(x, y, rx, ry, rot, 'rgba(208, 214, 218, 0.24)', 'rgba(139, 150, 156, 0)');
      } else {
        drawWrappedBlob(x, y, rx, ry, rot, 'rgba(72, 82, 90, 0.24)', 'rgba(139, 150, 156, 0)');
      }
    }

    // 花岗岩细密石英/长石/黑云母天然碎晶（1800 粒无方向矿晶颗粒）
    for (let i = 0; i < 1800; i++) {
      const gx = rng() * w;
      const gy = rng() * h;
      const gr = 0.8 + rng() * 2.2;
      const t = rng();
      ctx.fillStyle = t < 0.36
        ? 'rgba(228, 232, 235, 0.38)'
        : t < 0.72
          ? 'rgba(62, 70, 78, 0.34)'
          : 'rgba(164, 170, 166, 0.32)';
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 各向同性细微花岗岩裂隙与石英细脉（随机全向角度，杜绝水平条纹）
    for (let v = 0; v < 24; v++) {
      ctx.strokeStyle = v % 3 === 0 ? 'rgba(220, 226, 232, 0.22)' : 'rgba(52, 62, 70, 0.26)';
      ctx.lineWidth = 1.0 + rng() * 1.4;
      ctx.beginPath();
      let vx = rng() * w;
      let vy = rng() * h;
      let dir = rng() * Math.PI * 2;
      ctx.moveTo(vx, vy);
      for (let s = 0; s < 5; s++) {
        dir += (rng() - 0.5) * 0.95;
        const step = 18 + rng() * 28;
        vx += Math.cos(dir) * step;
        vy += Math.sin(dir) * step;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }
  }, { repeat: true, rx: 1, ry: 1 });
}

/** 256×512 透明通道羽状林蕨精细叶片贴图（中轴羽茎 + 18 对锯齿对生羽片，彻底消灭纯色绿三角！） */
function createPinnateFernTex(THREE, tracker) {
  return makeCanvasTex(THREE, tracker, 256, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    // 柔韧弧形主叶轴（rachis）
    ctx.strokeStyle = '#367546';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, h - 8);
    ctx.quadraticCurveTo(cx + 4, h * 0.52, cx, 18);
    ctx.stroke();

    // 18 对逐级收尖的对生羽状小叶（带明暗叶脉渐变）
    const pairs = 18;
    for (let i = 0; i < pairs; i++) {
      const t = i / (pairs - 1); // 0 bottom -> 1 tip
      const py = h - 32 - t * (h - 62);
      const env = Math.sin(Math.pow(0.08 + t * 0.90, 0.72) * Math.PI);
      const pinnaLen = Math.max(12, env * (w * 0.45));
      const pinnaW = Math.max(5.5, (1.0 - t * 0.48) * 14.5);
      const sweepUp = 10 + t * 18;

      for (const side of [-1, 1]) {
        const sx = cx + side * 2;
        const ex = cx + side * pinnaLen;
        const ey = py - sweepUp;
        const grad = ctx.createLinearGradient(sx, py, ex, ey);
        grad.addColorStop(0.0, '#327648');
        grad.addColorStop(0.55, '#4da362');
        grad.addColorStop(1.0, '#82d48e');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(sx, py + pinnaW * 0.34);
        ctx.quadraticCurveTo(cx + side * pinnaLen * 0.46, py - sweepUp * 0.45 + pinnaW * 0.58, ex, ey);
        ctx.quadraticCurveTo(cx + side * pinnaLen * 0.52, py - sweepUp * 0.52 - pinnaW * 0.54, sx, py - pinnaW * 0.36);
        ctx.closePath();
        ctx.fill();

        // 细微羽片叶脉
        ctx.strokeStyle = 'rgba(196, 244, 188, 0.48)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sx, py);
        ctx.lineTo(cx + side * pinnaLen * 0.86, py - sweepUp * 0.86);
        ctx.stroke();
      }
    }
    // 顶梢纤尖嫩芽
    ctx.fillStyle = '#84d892';
    ctx.beginPath();
    ctx.ellipse(cx, 18, 6.5, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createForestFernFrondGeo(THREE, tracker) {
  // 舒展拱弧羽状蕨叶承托面（配合 256×512 Alpha 羽状蕨贴图，清晰呈现每一对羽片，零实心绿三角！）
  const g = new THREE.PlaneGeometry(0.42, 0.88, 2, 7);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.44) / 0.88));
    const ny = t * 0.66 - Math.pow(t, 2.5) * 0.24;
    const archZ = Math.pow(t, 1.55) * 0.58 + Math.abs(x) * 0.12;
    pos.setXYZ(i, x, ny, archZ);
  }
  g.computeVertexNormals();
  return tracker.geo(g);
}

/** 后景平缓微扬林缘草坡高度采样（彻底删除 z < -19 向下猛掉的 fallDrop，绝不制造物理遮挡后方羽化带的凸起山脊！） */
function sampleBackSlopeY(x, z) {
  if (z >= -6.2) return 0;
  const dist = -6.2 - z; // 0 .. 36
  const riseT = Math.min(1, dist / 14.0);
  const smoothRise = riseT * riseT * (3 - 2 * riseT);
  // 远坡平缓持平至极微上扬，令相机直视整段雾化羽化带零硬切山脊！
  const farGentleT = Math.min(1, Math.max(0, (-12.0 - z) / 22.0));
  const farGentleLift = farGentleT * 0.14;
  const wingFactor = Math.min(1, Math.pow(Math.abs(x) / 18.0, 1.55));
  const undul = (
    Math.sin(x * 0.17 + z * 0.08) * 0.24
    + Math.cos(x * 0.095 - z * 0.055) * 0.18
  ) * 0.20 * (0.20 + wingFactor * 0.80);
  return smoothRise * (0.06 + wingFactor * 0.48) + farGentleLift + undul * smoothRise;
}

/** 1. 高精明媚林地苔藓草坪贴图（1024×1024 清晰微草叶 + 三叶草 + 细碎花瓣与石砾，提亮细腻告别模糊暗糊！） */
function createForestGroundTex(THREE, tracker) {
  return makeCanvasTex(THREE, tracker, 1024, 1024, (ctx, w, h) => {
    const rng = createRng(73109);
    ctx.fillStyle = '#3f764e';
    ctx.fillRect(0, 0, w, h);
    // 明媚丰富的苔藓与日光草坪渐变斑块
    for (let i = 0; i < 280; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 24 + rng() * 84;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      const tone = rng();
      if (tone < 0.38) {
        g.addColorStop(0, 'rgba(98, 166, 104, 0.46)');
        g.addColorStop(1, 'rgba(63, 118, 78, 0)');
      } else if (tone < 0.68) {
        g.addColorStop(0, 'rgba(58, 118, 86, 0.44)');
        g.addColorStop(1, 'rgba(42, 88, 66, 0)');
      } else if (tone < 0.90) {
        g.addColorStop(0, 'rgba(130, 190, 116, 0.36)');
        g.addColorStop(1, 'rgba(63, 118, 78, 0)');
      } else {
        g.addColorStop(0, 'rgba(84, 144, 126, 0.28)');
        g.addColorStop(1, 'rgba(54, 102, 84, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // 锐利细腻的微弯曲草叶笔触（5200 笔清透层次）
    for (let i = 0; i < 5200; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const pick = rng();
      ctx.strokeStyle = pick < 0.56
        ? `rgba(${78 + Math.floor(rng() * 48)}, ${148 + Math.floor(rng() * 54)}, ${86 + Math.floor(rng() * 34)}, 0.46)`
        : pick < 0.86
          ? `rgba(${114 + Math.floor(rng() * 46)}, ${182 + Math.floor(rng() * 42)}, ${108 + Math.floor(rng() * 36)}, 0.38)`
          : 'rgba(196, 232, 206, 0.28)';
      ctx.lineWidth = 1.2 + rng() * 1.4;
      const bend = (rng() - 0.5) * 9;
      const len = 5 + rng() * 10;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + bend * 0.4, y - len * 0.6, x + bend, y - len);
      ctx.stroke();
    }
    // 点缀零星细碎落花瓣、三叶草芽与微细白石粒
    for (let i = 0; i < 240; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const p = rng();
      ctx.fillStyle = p < 0.45
        ? 'rgba(248, 240, 212, 0.38)'
        : p < 0.78
          ? 'rgba(218, 238, 255, 0.34)'
          : 'rgba(248, 212, 226, 0.32)';
      ctx.beginPath();
      ctx.ellipse(x, y, 2.2 + rng() * 2.2, 1.3 + rng() * 1.4, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { repeat: true, rx: 14, ry: 12 });
}

/** 纯净整石雪白大理石兜底贴图（无砖缝格线，供 worldTex.carvedMarble 未就绪时无缝衔接） */
function createCarvedMarbleFallbackTex(THREE, tracker, rx = 1, ry = 1) {
  if (typeof document === 'undefined') return null;
  return makeCanvasTex(THREE, tracker, 512, 512, (ctx, w, h) => {
    const rng = createRng(48217);
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0.0, '#f6f9fe');
    bg.addColorStop(0.45, '#edf3fb');
    bg.addColorStop(0.8, '#e5eef9');
    bg.addColorStop(1.0, '#f2f7fd');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 柔润天然玉石云斑
    for (let i = 0; i < 48; i++) {
      const cx = rng() * w;
      const cy = rng() * h;
      const rad = 28 + rng() * 88;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      g.addColorStop(0, rng() > 0.45 ? 'rgba(255, 255, 255, 0.34)' : 'rgba(176, 196, 224, 0.14)');
      g.addColorStop(1, 'rgba(220, 232, 248, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // 纤细如玉的大理石冰青云纹（绝无砖砌网格线）
    for (let v = 0; v < 14; v++) {
      ctx.strokeStyle = v % 3 === 0 ? 'rgba(156, 178, 210, 0.16)' : 'rgba(182, 200, 226, 0.11)';
      ctx.lineWidth = 0.9 + rng() * 1.6;
      ctx.beginPath();
      let vx = rng() * w;
      let vy = rng() * h;
      ctx.moveTo(vx, vy);
      for (let s = 0; s < 10; s++) {
        vx += 24 + rng() * 38;
        vy += (rng() - 0.42) * 34;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }
  }, { repeat: true, rx, ry });
}

/** 统一解析纯净整石雕花白大理石通道（优先 worldTex.carvedMarble?.()，全通道含 PBR 法线/粗糙度） */
function resolveCarvedMarbleSuite(THREE, tracker, worldTex, rx = 2, ry = 2) {
  const raw = worldTex?.carvedMarble?.();
  let rawMap = null;
  let rawNorm = null;
  let rawRough = null;
  if (raw) {
    if (raw.isTexture) {
      rawMap = raw;
      rawNorm = raw.userData?.normalMap || null;
      rawRough = raw.userData?.roughnessMap || null;
    } else if (typeof raw === 'object') {
      rawMap = raw.map || null;
      rawNorm = raw.normalMap || raw.map?.userData?.normalMap || null;
      rawRough = raw.roughnessMap || raw.map?.userData?.roughnessMap || null;
    }
  }
  const map = rawMap
    ? cloneOptRepeatTex(THREE, tracker, rawMap, rx, ry)
    : createCarvedMarbleFallbackTex(THREE, tracker, rx, ry);
  const normalMap = rawNorm
    ? cloneOptRepeatTex(THREE, tracker, rawNorm, rx, ry)
    : resolvePbrNormal(THREE, tracker, worldTex, rawMap, 'marble', rx, ry);
  const roughnessMap = rawRough
    ? cloneOptRepeatTex(THREE, tracker, rawRough, rx, ry)
    : resolvePbrRough(THREE, tracker, worldTex, rawMap, 'marble', rx, ry);
  return { map, normalMap, roughnessMap };
}

/** 2. 纪念亭中央「纯雪瓷金边三姐妹霜花星芒浮雕饰板」超清 1024×768 纹理（零文字，温润雪瓷白 + 香槟金浮雕 + 三姐妹霜花星芒！） */
function createSistersPlaqueTex(THREE, tracker) {
  const tex = makeCanvasTex(THREE, tracker, 1024, 768, (ctx, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;

    // 温润雪瓷白大理石渐变底（严格控亮防过曝，透出浅冰青云脉）
    const bg = ctx.createRadialGradient(cx, cy - 30, 40, cx, cy, w * 0.62);
    bg.addColorStop(0.0, '#f4f8fe');
    bg.addColorStop(0.55, '#e8f0fa');
    bg.addColorStop(0.88, '#d9e5f5');
    bg.addColorStop(1.0, '#c8d8ee');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 柔和雪瓷石纹脉络
    const rng = createRng(73511);
    for (let v = 0; v < 7; v++) {
      ctx.strokeStyle = v % 2 === 0 ? 'rgba(255, 255, 255, 0.52)' : 'rgba(130, 162, 206, 0.14)';
      ctx.lineWidth = 2.0 + rng() * 2.2;
      ctx.beginPath();
      let vx = rng() * w * 0.3;
      let vy = 70 + rng() * (h - 140);
      ctx.moveTo(vx, vy);
      for (let k = 0; k < 5; k++) {
        vx += 135 + rng() * 80;
        vy += (rng() - 0.5) * 60;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }

    // 双层香槟金精雕边框 + 浅凹槽内影 + 四角金菱花饰
    ctx.strokeStyle = '#caa04b';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.strokeStyle = '#eed38c';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, w - 72, h - 72);
    ctx.strokeStyle = 'rgba(22, 88, 235, 0.24)';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, w - 96, h - 96);

    const drawGoldStar = (sx, sy, rOut, rIn, pts = 8, fill = '#d7b058', stroke = '#8f6922') => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.beginPath();
      for (let i = 0; i < pts * 2; i++) {
        const a = (i / (pts * 2)) * Math.PI * 2 - Math.PI * 0.5;
        const r = i % 2 === 0 ? rOut : rIn;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawFrostBlossom = (bx, by, radius, tilt = 0) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(tilt);
      // 浮雕底影
      ctx.fillStyle = 'rgba(120, 152, 198, 0.22)';
      ctx.beginPath(); ctx.arc(4, 6, radius * 0.88, 0, Math.PI * 2); ctx.fill();

      // 六瓣雪瓷霜花花瓣（带冰青脉络与淡金滚边）
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
        ctx.save();
        ctx.rotate(a);
        const pg = ctx.createLinearGradient(0, 0, 0, -radius);
        pg.addColorStop(0.0, '#d8ecff');
        pg.addColorStop(0.55, '#f6fbff');
        pg.addColorStop(1.0, '#cfe5ff');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.moveTo(0, -radius * 0.12);
        ctx.bezierCurveTo(radius * 0.34, -radius * 0.36, radius * 0.30, -radius * 0.84, 0, -radius);
        ctx.bezierCurveTo(-radius * 0.30, -radius * 0.84, -radius * 0.34, -radius * 0.36, 0, -radius * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#c59d49';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // 霜花中脉冰晶细线
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -radius * 0.18);
        ctx.lineTo(0, -radius * 0.82);
        ctx.stroke();
        ctx.restore();
      }
      // 细枝冰晶星射线
      ctx.strokeStyle = 'rgba(186, 148, 68, 0.72)';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.5) / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * radius * 0.24, Math.sin(a) * radius * 0.24);
        ctx.lineTo(Math.cos(a) * radius * 0.74, Math.sin(a) * radius * 0.74);
        ctx.stroke();
      }
      drawGoldStar(0, 0, radius * 0.26, radius * 0.11, 8, '#f0d388', '#a0772a');
      ctx.restore();
    };

    // 四角香槟金小星花
    [[74, 74], [w - 74, 74], [74, h - 74], [w - 74, h - 74]].forEach(([sx, sy]) => {
      drawGoldStar(sx, sy, 16, 6, 4, '#d9b159', '#9c7528');
    });

    // 背后皇家蓝与香槟金同心星轨双环
    ctx.strokeStyle = 'rgba(22, 88, 235, 0.24)';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy + 16, 250, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(202, 160, 75, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy + 16, 232, 0, Math.PI * 2); ctx.stroke();

    // 三姐妹并肩霜花星芒浮雕主构图（中主花 + 左右伴花，以金色藤蔓与星轨轻连）
    ctx.strokeStyle = '#c59d49';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(cx - 210, cy + 135);
    ctx.quadraticCurveTo(cx, cy + 215, cx + 210, cy + 135);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 170, cy + 70);
    ctx.quadraticCurveTo(cx, cy + 150, cx + 170, cy + 70);
    ctx.stroke();

    drawFrostBlossom(cx - 196, cy + 46, 108, -0.18);
    drawFrostBlossom(cx + 196, cy + 46, 108, 0.18);
    drawFrostBlossom(cx, cy - 12, 146, 0);

    // 顶部三颗连心八芒金星（象征三姐妹并肩守望，零文字）
    ctx.strokeStyle = 'rgba(202, 160, 75, 0.58)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy + 100, 320, Math.PI * 1.24, Math.PI * 1.76);
    ctx.stroke();
    drawGoldStar(cx, 128, 34, 12, 8, '#f0d484', '#9c7528');
    drawGoldStar(cx - 138, 164, 24, 9, 8, '#e3be68', '#9c7528');
    drawGoldStar(cx + 138, 164, 24, 9, 8, '#e3be68', '#9c7528');

    // 底部对称鎏金月桂枝浮雕收尾
    [-1, 1].forEach((side) => {
      ctx.strokeStyle = '#b9903e';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx, h - 104);
      ctx.quadraticCurveTo(cx + side * 120, h - 98, cx + side * 246, h - 146);
      ctx.stroke();
      for (let k = 1; k <= 5; k++) {
        const t = k / 5.5;
        const lx = cx + side * (246 * t);
        const ly = h - 102 - 42 * t * t;
        ctx.fillStyle = k % 2 === 0 ? '#dfc076' : '#c8e0fa';
        ctx.beginPath();
        ctx.ellipse(lx, ly - 10, 15, 6, side * -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a88132';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    });
    drawGoldStar(cx, h - 104, 18, 7, 4, '#f0d484', '#8f6922');
  });
  tex.anisotropy = 16;
  return tex;
}

/** 3. 毕业生雪花石膏石碑超清 1024×1024 纯浅刻霜百合与三颗星浮雕线条 + 原神/枫丹风异世界花体铭饰（零汉字零年份，交互微光同步！） */
function createGraduateSteleTex(THREE, tracker, H) {
  // 匹配碑面宽高比 (0.96 / 1.56 = 0.6154) 做精确水平补偿，确保 1024×1024 映射到竖碑时花卉与星芒 1:1 零拉伸！
  const aspectCompX = 1.56 / 0.96;

  // 共享浅刻霜百合与三颗星浮雕矢量路径绘制器（baseTex 与 runeTex 精确对齐）
  const drawFrostLilyRelief = (ctx, w, h, {
    lineCol,
    accentCol,
    starFill,
    highlightCol = null,
    lineW = 3.4,
    glowColor = null,
  }) => {
    const cx = w * 0.5;
    const drawFourPointStar = (sx, sy, rOut, rIn) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(aspectCompX, 1);
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
        const r = i % 2 === 0 ? rOut : rIn;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = starFill;
      ctx.fill();
      ctx.strokeStyle = accentCol;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    };

    // 顶部三颗对称浅刻星芒（主星居中 + 双伴星对称微弧排布）
    ctx.save();
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, 355, 215, Math.PI * 1.27, Math.PI * 1.73);
    ctx.stroke();
    ctx.restore();
    drawFourPointStar(cx, 146, 32, 11);
    drawFourPointStar(cx - 196, 198, 21, 8);
    drawFourPointStar(cx + 196, 198, 21, 8);

    // 碑额《原神》枫丹风浅刻异世界花体铭文（与竖碑长宽比精确补偿，零汉字零年份）
    if (typeof H?.drawFantasyScript === 'function') {
      ctx.save();
      ctx.translate(cx, 250);
      ctx.scale(aspectCompX, 1);
      H.drawFantasyScript(ctx, 0, 0, 440, {
        size: 28,
        color: lineCol,
        accentColor: accentCol,
        align: 'center',
        seed: 3301,
        density: 0.78,
        weight: 3.0,
        withFlourish: true,
        glowColor,
      });
      ctx.restore();
    }

    // 星弧与霜百合间的纤细哥特尖拱菱饰线
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(156, 294);
    ctx.lineTo(cx - 28, 294);
    ctx.moveTo(cx + 28, 294);
    ctx.lineTo(w - 156, 294);
    ctx.stroke();
    ctx.save();
    ctx.translate(cx, 294);
    ctx.scale(aspectCompX, 1);
    ctx.beginPath();
    ctx.moveTo(0, -14); ctx.lineTo(14, 0); ctx.lineTo(0, 14); ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // 优雅浅刻霜百合花束（主花茎 + 左右双副花茎 + 舒展修长叶片 + 三朵绽放霜百合）
    const strokeWithChisel = (drawPath, lw = lineW, col = lineCol) => {
      if (highlightCol) {
        ctx.save();
        ctx.translate(2.0, 2.0);
        ctx.strokeStyle = highlightCol;
        ctx.lineWidth = lw;
        drawPath();
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      drawPath();
      ctx.stroke();
    };

    // 中央花茎与左右副枝
    strokeWithChisel(() => {
      ctx.beginPath();
      ctx.moveTo(cx, 822);
      ctx.bezierCurveTo(cx - 26, 690, cx + 22, 560, cx, 422);
    }, lineW * 1.15);
    strokeWithChisel(() => {
      ctx.beginPath();
      ctx.moveTo(cx - 6, 744);
      ctx.bezierCurveTo(cx - 110, 660, cx - 190, 578, cx - 184, 492);
      ctx.moveTo(cx + 6, 728);
      ctx.bezierCurveTo(cx + 115, 648, cx + 195, 572, cx + 186, 486);
    }, lineW * 0.95);

    // 舒展修长霜百合叶片（四片对称弧叶）
    const drawLeaf = (x0, y0, cx1, cy1, tx, ty, cx2, cy2) => {
      strokeWithChisel(() => {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cx1, cy1, tx, ty);
        ctx.quadraticCurveTo(cx2, cy2, x0, y0);
      }, lineW * 0.82);
    };
    drawLeaf(cx - 8, 788, cx - 180, 734, cx - 264, 636, cx - 114, 700);
    drawLeaf(cx + 8, 788, cx + 180, 734, cx + 264, 636, cx + 114, 700);
    drawLeaf(cx - 4, 690, cx - 148, 628, cx - 224, 544, cx - 86, 608);
    drawLeaf(cx + 4, 682, cx + 148, 620, cx + 224, 536, cx + 86, 600);

    // 三朵精雕浅刻六瓣霜百合（顶中主花 + 左花 + 右花）
    const drawLilyHead = (lx, ly, r, tilt) => {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(aspectCompX, 1);
      ctx.rotate(tilt);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
        ctx.save();
        ctx.rotate(a);
        const petalPath = () => {
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.10);
          ctx.bezierCurveTo(r * 0.34, -r * 0.34, r * 0.28, -r * 0.84, 0, -r);
          ctx.bezierCurveTo(-r * 0.28, -r * 0.84, -r * 0.34, -r * 0.34, 0, -r * 0.10);
          ctx.closePath();
        };
        if (highlightCol) {
          ctx.save();
          ctx.translate(1.5, 1.5);
          ctx.strokeStyle = highlightCol;
          ctx.lineWidth = lineW * 0.72;
          petalPath();
          ctx.stroke();
          ctx.restore();
        }
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = lineW * 0.72;
        petalPath();
        ctx.stroke();
        // 中脉线
        ctx.strokeStyle = accentCol;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.18);
        ctx.lineTo(0, -r * 0.78);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = starFill;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    drawLilyHead(cx, 408, 72, 0);
    drawLilyHead(cx - 186, 480, 54, -0.32);
    drawLilyHead(cx + 186, 476, 54, 0.32);

    // 底部丝带结 + 枫丹异世界花体落款星纹（零汉字零年份）
    strokeWithChisel(() => {
      ctx.beginPath();
      ctx.moveTo(164, 848);
      ctx.quadraticCurveTo(cx, 822, w - 164, 848);
    }, lineW * 0.85, accentCol);
    if (typeof H?.drawFantasyScript === 'function') {
      ctx.save();
      ctx.translate(cx, 898);
      ctx.scale(aspectCompX, 1);
      H.drawFantasyScript(ctx, 0, 0, 380, {
        size: 20,
        color: lineCol,
        accentColor: accentCol,
        align: 'center',
        seed: 3319,
        density: 0.74,
        weight: 2.2,
        withFlourish: true,
        glowColor,
      });
      ctx.restore();
    } else {
      drawFourPointStar(cx, 902, 16, 6);
    }
  };

  const baseTex = makeCanvasTex(THREE, tracker, 1024, 1024, (ctx, w, h) => {
    // 明净雪瓷白石膏石底
    const bg = ctx.createLinearGradient(0, 0, w * 0.18, h);
    bg.addColorStop(0.0, '#fafdff');
    bg.addColorStop(0.40, '#f2f7fd');
    bg.addColorStop(0.76, '#e8f0fa');
    bg.addColorStop(1.0, '#dfe9f6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 极克制的洁净玉石冰丝脉络
    const rng = createRng(99417);
    for (let v = 0; v < 5; v++) {
      ctx.strokeStyle = v % 2 === 0 ? 'rgba(255, 255, 255, 0.50)' : 'rgba(154, 180, 214, 0.09)';
      ctx.lineWidth = 1.8 + rng() * 2.0;
      ctx.beginPath();
      let vx = rng() * w * 0.35;
      let vy = 100 + rng() * (h - 200);
      ctx.moveTo(vx, vy);
      for (let s = 0; s < 5; s++) {
        vx += 130 + rng() * 90;
        vy += (rng() - 0.46) * 44;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }

    // 双层倒角雪石框 + 香槟金皇家蓝细框
    const drawBevelRect = (x, y, rw, rh, lw, hiCol, loCol) => {
      ctx.lineWidth = lw;
      ctx.strokeStyle = hiCol;
      ctx.beginPath();
      ctx.moveTo(x, y + rh); ctx.lineTo(x, y); ctx.lineTo(x + rw, y);
      ctx.stroke();
      ctx.strokeStyle = loCol;
      ctx.beginPath();
      ctx.moveTo(x + rw, y); ctx.lineTo(x + rw, y + rh); ctx.lineTo(x, y + rh);
      ctx.stroke();
    };
    drawBevelRect(30, 30, w - 60, h - 60, 8, '#ffffff', '#8fa8c8');
    ctx.strokeStyle = '#c8a24e';
    ctx.lineWidth = 4.0;
    ctx.strokeRect(56, 52, w - 112, h - 104);
    ctx.strokeStyle = 'rgba(22, 88, 235, 0.38)';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(72, 66, w - 144, h - 132);

    drawFrostLilyRelief(ctx, w, h, {
      lineCol: '#36588a',
      accentCol: '#bfa054',
      starFill: '#d8b662',
      highlightCol: 'rgba(255, 255, 255, 0.88)',
      lineW: 4.0,
    });
  });
  baseTex.anisotropy = 16;
  baseTex.minFilter = THREE.LinearMipmapLinearFilter;
  baseTex.magFilter = THREE.LinearFilter;

  // 仅用于交互共鸣时微亮的纯正皇家蓝星花浮雕自发光贴图（待机黄昏 emissiveIntensity = 0.0）
  const runeTex = makeCanvasTex(THREE, tracker, 1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#1658eb';
    ctx.lineWidth = 4;
    ctx.strokeRect(56, 52, w - 112, h - 104);

    drawFrostLilyRelief(ctx, w, h, {
      lineCol: '#3b82f6',
      accentCol: '#60a5fa',
      starFill: '#93c5fd',
      highlightCol: null,
      lineW: 4.0,
      glowColor: '#60a5fa',
    });
  });
  runeTex.anisotropy = 16;
  runeTex.minFilter = THREE.LinearMipmapLinearFilter;
  runeTex.magFilter = THREE.LinearFilter;

  return { baseTex, runeTex };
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

    // 远方右侧隐约可见阿斯拉图书馆哥特尖塔与钟楼剪影（仅远层）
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

/** A. 清透冰蓝/淡紫月光林间薄雾 ShaderMaterial（轻薄软羽化丝缕，绝不成实色雾带，支持石灯阵驱散） */
function createForestMistShader(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xc6e2ff) },
      uSecondaryColor: { value: new THREE.Color(0xd8c8f8) },
      uOpacity: { value: 0.08 },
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
      uniform vec3 uSecondaryColor;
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
        float n1 = noise(vec2(uv.x * 4.2 + uTime * 0.055, uv.y * 2.1));
        float n2 = noise(vec2(uv.x * 8.4 - uTime * 0.035, uv.y * 3.6 + 1.7));
        float rawCloud = n1 * 0.64 + n2 * 0.36;
        // 柔和丝缕镂空，彻底避免实色水平雾带
        float wisp = pow(smoothstep(0.26, 0.88, rawCloud), 1.35);
        float edgeX = smoothstep(0.0, 0.28, uv.x) * smoothstep(1.0, 0.72, uv.x);
        float edgeY = smoothstep(0.0, 0.34, uv.y) * smoothstep(1.0, 0.26, uv.y);
        vec3 col = mix(uColor, uSecondaryColor, clamp(uv.y * 0.65 + n2 * 0.35, 0.0, 1.0));
        float alpha = wisp * edgeX * edgeY * uOpacity * (1.0 - uDispel * 0.88);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
}

/** C. 140 只纤巧星芒萤火虫群（瘦身 70% 至 3–8px 精致星点，暖香槟金 + 冰青微光，严避石碑与铭牌正面！） */
function createFireflySwarm(THREE, tracker, count = 140) {
  const rng = createRng(202604);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const meta = [];
  // 优雅香槟暖金 + 清透冰青雪白（彻底移除毒绿与荧光粉大球！）
  const colChampagne = new THREE.Color(0xffe5a3);
  const colWarmGold = new THREE.Color(0xf5cf76);
  const colIceCyan = new THREE.Color(0xa8e0ff);
  const tmpCol = new THREE.Color();

  // 石碑与铭牌光斑避让检测（保障文字 100% 锐利可读）
  function pushOutOfReadingZones(x, y, z) {
    // 1. 左侧毕业生石碑正面避让区
    if (x > -10.3 && x < -7.1 && z > -2.5 && z < 0.6 && y > 0.2 && y < 2.9) {
      y = 3.15 + (y * 0.25);
    }
    // 2. 中央三姐妹铜铭牌正面避让区
    if (x > -3.7 && x < -0.3 && z > -2.6 && z < 0.7 && y > 0.3 && y < 3.0) {
      y = 3.35 + (y * 0.25);
    }
    // 3. 东侧历届刻名碑正面避让区
    if (x > 12.6 && x < 15.6 && z > -3.9 && z < -0.6 && y > 0.3 && y < 3.2) {
      y = 3.45 + (y * 0.2);
    }
    return y;
  }

  for (let i = 0; i < count; i++) {
    const bx = (rng() - 0.5) * 34;
    const bz = -6.8 + rng() * 10.2;
    const by = pushOutOfReadingZones(bx, 0.55 + rng() * 4.2, bz);
    positions[i * 3] = bx;
    positions[i * 3 + 1] = by;
    positions[i * 3 + 2] = bz;

    const pick = rng();
    if (pick < 0.44) tmpCol.copy(colChampagne);
    else if (pick < 0.72) tmpCol.copy(colWarmGold);
    else tmpCol.copy(colIceCyan);
    tmpCol.offsetHSL((rng() - 0.5) * 0.02, 0, (rng() - 0.5) * 0.04);

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;

    // 直径瘦身 70%（3–8px 灵动星芒微光点，彻底告别 50px 圣诞霓虹彩灯球！）
    sizes[i] = 4.2 + rng() * 4.6;
    phases[i] = rng() * Math.PI * 2;

    meta.push({
      bx,
      by,
      bz,
      ax: 0.65 + rng() * 1.4,
      ay: 0.24 + rng() * 0.62,
      az: 0.52 + rng() * 1.15,
      sx: 0.35 + rng() * 0.52,
      sy: 0.5 + rng() * 0.65,
      sz: 0.3 + rng() * 0.48,
      orbitR: 1.55 + rng() * 3.0,
      orbitH: 1.85 + rng() * 3.8,
      orbitSpd: (0.85 + rng() * 1.2) * (rng() > 0.5 ? 1 : -1),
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
      uBrightness: { value: 0.85 },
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
        vBlink = 0.40 + 0.60 * pow(0.5 + 0.5 * sin(uTime * 2.5 + aPhase * 3.1), 1.9);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (0.78 + 0.36 * vBlink) * (14.0 / max(2.5, -mv.z)) * (0.82 + uBrightness * 0.22), 2.5, 11.0);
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
        // 精致 4 芒微星核心 + 柔羽光晕（绝不成实心大圆饼！）
        float core = exp(-r * r * 14.0);
        float star = exp(-(abs(d.x) * 16.0 + abs(d.y) * 3.8)) * 0.38
                   + exp(-(abs(d.y) * 16.0 + abs(d.x) * 3.8)) * 0.38;
        float halo = exp(-r * r * 3.8) * 0.42;
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.94), clamp(core * 0.85, 0.0, 1.0));
        float alpha = (core + star + halo) * vBlink * uBrightness;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  const posAttr = geo.getAttribute('position');

  return {
    points,
    update(elapsed, env, gatherWeight, treeCenter) {
      mat.uniforms.uTime.value = elapsed;
      const baseBright = 0.48 + env.duskFactor * 0.36 + env.nightFactor * 0.62 + gatherWeight * 0.65;
      mat.uniforms.uBrightness.value = baseBright;

      const px = env.playerX || 0;
      const pz = env.playerZ || 0;
      const wind = (env.windStrength || 0.3) * 0.45;

      for (let i = 0; i < count; i++) {
        const m = meta[i];
        let x = m.bx + Math.sin(elapsed * m.sx + m.phase) * m.ax + Math.sin(elapsed * 0.7 + i) * wind;
        let y = m.by + Math.sin(elapsed * m.sy + m.phase * 1.3) * m.ay;
        let z = m.bz + Math.cos(elapsed * m.sz + m.phase) * m.az;

        const dp = Math.hypot(x - px, z - pz);
        if (dp < 3.4 && gatherWeight < 0.35) {
          const pull = (1 - dp / 3.4) * 0.28;
          const ang = elapsed * 1.35 + m.phase;
          x += (px + Math.cos(ang) * 1.35 - x) * pull;
          y += (1.75 + Math.sin(ang * 1.4) * 0.55 - y) * pull * 0.55;
          z += (pz + Math.sin(ang) * 1.25 - z) * pull;
        }

        if (gatherWeight > 0.005) {
          const ang = elapsed * m.orbitSpd + m.phase;
          const swirlR = m.orbitR * (1.28 - gatherWeight * 0.40);
          const gx = treeCenter.x + Math.cos(ang) * swirlR;
          const gy = m.orbitH + Math.sin(elapsed * 1.8 + m.phase) * 0.50;
          const gz = treeCenter.z + Math.sin(ang) * swirlR * 0.82;
          const k = Math.min(1, gatherWeight * (0.72 + (i % 5) * 0.07));
          x += (gx - x) * k;
          y += (gy - y) * k;
          z += (gz - z) * k;
        }

        y = pushOutOfReadingZones(x, y, z);
        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
    },
  };
}

/* ============================================================================
 * 视觉主角：「并肩的树 · 三姐妹精雕哥特大理石纪念碑亭」
 *   阶梯八角石坛 + 雕花尖拱碑龛 + 月桂浮雕铜铭牌 + 石雕花环 + 方案 A 一体板根双生圣树与蓝银丝带
 * ============================================================================ */
function buildSistersMemorialTree(THREE, tracker, worldTex, H) {
  const root = new THREE.Group();
  root.position.set(TREE_CENTER_X, 0, -3.4);

  // 纯净整石雕花白大理石材质（优先 worldTex.carvedMarble?.()，彻底告别砖砌石墙感，精雕如玉！）
  const carvedMarble = resolveCarvedMarbleSuite(THREE, tracker, worldTex, 2, 2);
  const ironNorm = resolvePbrNormal(THREE, tracker, worldTex, null, 'iron', 2, 2);
  const barkNorm = resolvePbrNormal(THREE, tracker, worldTex, null, 'walnut', 2, 4);

  const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f6fd,
    ...(carvedMarble.map ? { map: carvedMarble.map } : {}),
    ...(carvedMarble.normalMap ? { normalMap: carvedMarble.normalMap, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
    ...(carvedMarble.roughnessMap ? { roughnessMap: carvedMarble.roughnessMap } : {}),
    roughness: 0.46,
    metalness: 0.06,
  }));
  const marbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7fbff,
    ...(carvedMarble.map ? { map: carvedMarble.map } : {}),
    ...(carvedMarble.normalMap ? { normalMap: carvedMarble.normalMap, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
    ...(carvedMarble.roughnessMap ? { roughnessMap: carvedMarble.roughnessMap } : {}),
    roughness: 0.36,
    metalness: 0.07,
  }));
  const marbleShadowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe6f5,
    ...(carvedMarble.map ? { map: carvedMarble.map } : {}),
    ...(carvedMarble.normalMap ? { normalMap: carvedMarble.normalMap, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    ...(carvedMarble.roughnessMap ? { roughnessMap: carvedMarble.roughnessMap } : {}),
    roughness: 0.48,
    metalness: 0.06,
  }));
  const goldInlayMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfb964,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.2, 0.2) } : {}),
    roughness: 0.28,
    metalness: 0.86,
  }));

  // 1. 三阶倒角「阶梯八角大理石坛」（精琢雪瓷广场石板 3A PBR：单砖 ±10% 明暗微差 + 深陷砖缝 AO + 干石哑光颗粒粗糙度 0.74–0.92，零塑料光泽！）
  const plazaFlagstone = createMemorialPlazaFlagstoneSuite(THREE, tracker, 2.6, 2.6);
  const altarPlazaMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2eaf4,
    ...(plazaFlagstone.map ? { map: plazaFlagstone.map } : {}),
    ...(plazaFlagstone.normalMap ? { normalMap: plazaFlagstone.normalMap, normalScale: new THREE.Vector2(1.18, 1.18) } : {}),
    ...(plazaFlagstone.roughnessMap ? { roughnessMap: plazaFlagstone.roughnessMap } : {}),
    roughness: plazaFlagstone.roughnessMap ? 1.0 : 0.84,
    metalness: 0.02,
    envMapIntensity: 0.28,
  }));
  const altarStepMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6eef6,
    ...(plazaFlagstone.map ? { map: cloneOptRepeatTex(THREE, tracker, plazaFlagstone.map, 1.6, 0.42) } : {}),
    ...(plazaFlagstone.normalMap ? { normalMap: cloneOptRepeatTex(THREE, tracker, plazaFlagstone.normalMap, 1.6, 0.42), normalScale: new THREE.Vector2(1.14, 1.14) } : {}),
    ...(plazaFlagstone.roughnessMap ? { roughnessMap: cloneOptRepeatTex(THREE, tracker, plazaFlagstone.roughnessMap, 1.6, 0.42) } : {}),
    roughness: plazaFlagstone.roughnessMap ? 1.0 : 0.84,
    metalness: 0.02,
    envMapIntensity: 0.28,
  }));
  const octStep1 = new THREE.Mesh(createOctagonalPlinthGeo(THREE, tracker, 3.05, 0.18, 0.03), altarPlazaMat);
  octStep1.position.y = 0.0;
  octStep1.receiveShadow = true;
  const octStep2 = new THREE.Mesh(createOctagonalPlinthGeo(THREE, tracker, 2.70, 0.18, 0.03), altarPlazaMat);
  octStep2.position.y = 0.16;
  octStep2.receiveShadow = true;
  const octStep3 = new THREE.Mesh(createOctagonalPlinthGeo(THREE, tracker, 2.38, 0.18, 0.03), altarPlazaMat);
  octStep3.position.y = 0.32;
  octStep3.receiveShadow = true;
  root.add(octStep1, octStep2, octStep3);

  // 八角坛阶镶金罗盘边线与八隅雕花小石柱
  const altarGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.44, 0.022, 6, 8)), goldInlayMat);
  altarGoldRim.rotation.x = Math.PI * 0.5;
  altarGoldRim.rotation.z = Math.PI / 8;
  altarGoldRim.position.y = 0.34;
  root.add(altarGoldRim);

  // 精雕哥特小方尖塔角柱顶饰（双阶倒角方基座 + 鎏金颈环 + 四棱锥尖塔 + 四棱卷叶小齿饰 + 菱星金冠，告别削尖铅笔头！）
  const obeliskBaseGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.21, 0.08, 0.21, 0.015);
  const obeliskGoldGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.175, 0.030, 0.175, 0.007);
  const obeliskPyrGeo = tracker.geo(new THREE.ConeGeometry(0.112, 0.34, 4));
  obeliskPyrGeo.rotateY(Math.PI * 0.25);
  const obeliskCrocketGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 0));
  const obeliskOrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));
  function buildAltarGothicObelisk(sc = 1.0) {
    const fg = new THREE.Group();
    const b = new THREE.Mesh(obeliskBaseGeo, marbleShadowMat);
    b.position.y = 0.04;
    const c = new THREE.Mesh(obeliskGoldGeo, goldInlayMat);
    c.position.y = 0.092;
    const p = new THREE.Mesh(obeliskPyrGeo, marbleMat);
    p.position.y = 0.275;
    p.castShadow = true;
    // 尖塔四棱微雕金叶齿饰
    for (let k = 0; k < 4; k++) {
      const ca = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const cr = new THREE.Mesh(obeliskCrocketGeo, goldInlayMat);
      cr.position.set(Math.cos(ca) * 0.068, 0.22, Math.sin(ca) * 0.068);
      fg.add(cr);
    }
    const o = new THREE.Mesh(obeliskOrbGeo, goldInlayMat);
    o.scale.set(0.85, 1.45, 0.85);
    o.position.y = 0.47;
    fg.add(b, c, p, o);
    if (sc !== 1.0) fg.scale.setScalar(sc);
    return fg;
  }

  const bPostFootGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.30, 0.08, 0.30, 0.016);
  const bPostBodyGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.23, 0.38, 0.23, 0.022);
  const bPostPanelGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.13, 0.24, 0.02, 0.005);
  const bPostGoldGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.26, 0.026, 0.26, 0.006);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    // 正前方入口阶梯两侧留出宽阔通道
    if (Math.sin(a) > 0.72) continue;
    const bx = Math.cos(a) * 2.52;
    const bz = Math.sin(a) * 2.52;
    const postG = new THREE.Group();
    postG.position.set(bx, 0.30, bz);
    const foot = new THREE.Mesh(bPostFootGeo, marbleShadowMat);
    foot.position.y = 0.04;
    const bPost = new THREE.Mesh(bPostBodyGeo, marbleMat);
    bPost.position.y = 0.25;
    bPost.castShadow = true;
    const goldBelt = new THREE.Mesh(bPostGoldGeo, goldInlayMat);
    goldBelt.position.y = 0.42;
    for (let f = 0; f < 4; f++) {
      const fa = (f / 4) * Math.PI * 2;
      const pn = new THREE.Mesh(bPostPanelGeo, marbleShadowMat);
      pn.position.set(Math.sin(fa) * 0.115, 0.25, Math.cos(fa) * 0.115);
      pn.rotation.y = fa;
      postG.add(pn);
    }
    const bFin = buildAltarGothicObelisk(0.96);
    bFin.position.set(0, 0.44, 0);
    postG.add(foot, bPost, goldBelt, bFin);
    root.add(postG);
  }

  // 正前方三级大理石参拜踏阶（顺接青石林径）
  for (let st = 0; st < 3; st++) {
    const sw = 1.92 + (2 - st) * 0.22;
    const stepMesh = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, sw, 0.15, 0.34, 0.022), altarStepMat);
    stepMesh.position.set(0, 0.075 + st * 0.15, 2.78 - st * 0.30);
    stepMesh.receiveShadow = true;
    root.add(stepMesh);
  }

  // 坛心双生树微隆不规则暗褐沃土丘 + 柔和粗糙苔藓落叶纹理（roughness >= 0.94，彻底消除光滑反光绿圆饼与倒扣圆锥！）
  const earthMoundTex = makeCanvasTex(THREE, tracker, 512, 512, (ctx, w, h) => {
    const rM = createRng(41173);
    // 哑光暗褐林地腐殖土基底（微暖暗褐 -> 潮湿深褐，绝无发亮荧光绿！）
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 16, w * 0.5, h * 0.5, w * 0.54);
    bg.addColorStop(0.0, '#3e2e23');
    bg.addColorStop(0.52, '#31231a');
    bg.addColorStop(0.85, '#271c15');
    bg.addColorStop(1.0, '#221812');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 不规则腐殖土块与潮湿暗土斑纹
    for (let i = 0; i < 240; i++) {
      const mx = rM() * w;
      const my = rM() * h;
      const mr = 8 + rM() * 28;
      const g = ctx.createRadialGradient(mx, my, 1, mx, my, mr);
      const roll = rM();
      if (roll < 0.45) {
        g.addColorStop(0, 'rgba(32, 22, 16, 0.52)');
        g.addColorStop(1, 'rgba(32, 22, 16, 0)');
      } else if (roll < 0.78) {
        g.addColorStop(0, 'rgba(84, 62, 46, 0.34)');
        g.addColorStop(1, 'rgba(84, 62, 46, 0)');
      } else {
        // 克制哑光苔藓微斑（低饱和黄昏暗苔绿）
        g.addColorStop(0, 'rgba(54, 76, 48, 0.36)');
        g.addColorStop(1, 'rgba(54, 76, 48, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 细腻腐叶土砂粒肌理（1400 粒暗土微砾）
    for (let i = 0; i < 1400; i++) {
      const gx = rM() * w;
      const gy = rM() * h;
      const gr = 0.8 + rM() * 2.1;
      const t = rM();
      ctx.fillStyle = t < 0.48
        ? 'rgba(22, 15, 10, 0.48)'
        : t < 0.82
          ? 'rgba(104, 80, 58, 0.34)'
          : 'rgba(62, 84, 52, 0.30)';
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 零星自然散落的暗金/红褐落叶与细小枯枝
    for (let i = 0; i < 86; i++) {
      const lx = rM() * w;
      const ly = rM() * h;
      const ang = rM() * Math.PI * 2;
      const p = rM();
      ctx.fillStyle = p < 0.42
        ? 'rgba(126, 86, 48, 0.54)'
        : p < 0.76
          ? 'rgba(98, 62, 42, 0.50)'
          : 'rgba(150, 118, 68, 0.44)';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 4.0 + rM() * 4.5, 2.0 + rM() * 2.4, ang, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  let earthMoundNorm = null;
  if (worldTex && typeof worldTex.createNormalFromCanvas === 'function' && earthMoundTex?.image) {
    try {
      const en = worldTex.createNormalFromCanvas(earthMoundTex.image, 1.85, { repeat: false, rx: 1, ry: 1 });
      if (en) earthMoundNorm = tracker.tex(en);
    } catch (_) {
      earthMoundNorm = null;
    }
  }
  const soilMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: earthMoundTex,
    ...(earthMoundNorm ? { normalMap: earthMoundNorm, normalScale: new THREE.Vector2(0.75, 0.75) } : {}),
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.20,
  }));
  const soilGroup = new THREE.Group();
  soilGroup.name = 'sisters_tree_soil_bed';
  soilGroup.position.set(0, 0.50, -0.82);

  // 微隆不规则暗褐腐殖土丘（双根处自然隆起 + 径向多谐波不规则轮廓 + 根领深色 AO 顶点压暗，彻底消灭光滑绿圆饼！）
  const soilMoundGeo = tracker.geo((() => {
    const g = new THREE.SphereGeometry(1.0, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const pos = g.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cRootAO = new THREE.Color(0x524236);
    const cLoam = new THREE.Color(0xb49f8e);
    const cMossEdge = new THREE.Color(0x88997c);
    const cTmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const ux = pos.getX(i);
      const uy = pos.getY(i);
      const uz = pos.getZ(i);
      const ang = Math.atan2(uz, ux);
      const rHoriz = Math.hypot(ux, uz);
      // 不规则有机轮廓扰动（打破机械规则椭圆圆盘！）
      const irreg = 1.0 + (0.045 * Math.sin(ang * 3.0 + 0.7) + 0.032 * Math.cos(ang * 5.0 - 1.2)) * rHoriz;
      const wx = ux * 1.60 * irreg;
      const wz = uz * 0.76 * irreg;
      // 双主干基座周围微隆土包 + 不规则土面凹凸肌理
      const dL = Math.hypot((wx + 1.02) / 0.54, (wz + 0.04) / 0.42);
      const dR = Math.hypot((wx - 1.02) / 0.54, (wz + 0.04) / 0.42);
      const rootRise = (Math.exp(-dL * dL * 1.45) + Math.exp(-dR * dR * 1.45)) * 0.115;
      const clodNoise = (
        Math.sin(wx * 5.4 + wz * 4.2) * 0.018
        + Math.cos(wx * 8.1 - wz * 6.3 + 0.9) * 0.012
        + Math.sin((wx - wz) * 11.5) * 0.006
      ) * (0.30 + 0.70 * uy);
      const wy = Math.pow(Math.max(0, uy), 0.92) * 0.145 + rootRise * (0.28 + 0.72 * uy) + clodNoise;
      pos.setXYZ(i, wx, wy, wz);
      const rEdge = Math.min(1.0, rHoriz);
      const rootW = Math.min(1.0, Math.exp(-dL * dL * 1.85) + Math.exp(-dR * dR * 1.85));
      const mossPatch = Math.max(0, Math.sin(wx * 2.8 - wz * 3.4 + 0.5)) * 0.32 * rEdge;
      cTmp.copy(cLoam).lerp(cMossEdge, mossPatch).lerp(cRootAO, rootW * 0.72);
      cols[i * 3] = cTmp.r;
      cols[i * 3 + 1] = cTmp.g;
      cols[i * 3 + 2] = cTmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  })());
  const soil = new THREE.Mesh(soilMoundGeo, soilMat);
  soil.name = 'sisters_tree_earth_mound';
  soil.position.y = -0.015;
  soil.receiveShadow = true;
  // 倒角雪瓷低矮花池围栏 + 淡金压边
  const curbRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.0, 0.082, 8, 24)), marbleMat);
  curbRing.rotation.x = Math.PI * 0.5;
  curbRing.scale.set(1.66, 0.82, 1.05);
  curbRing.position.y = 0.045;
  curbRing.receiveShadow = true;
  const curbGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.0, 0.016, 6, 24)), goldInlayMat);
  curbGold.rotation.x = Math.PI * 0.5;
  curbGold.scale.set(1.66, 0.82, 1.0);
  curbGold.position.y = 0.105;
  soilGroup.add(soil, curbRing, curbGold);

  // 深色双干根领接触 AO 阴影贴片（紧贴左右圣树根基与土丘交界，彻底咬实大地！）
  const rootCollarAoTex = makeCanvasTex(THREE, tracker, 128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 6, w * 0.5, h * 0.5, w * 0.48);
    g.addColorStop(0.0, 'rgba(14, 11, 8, 1.0)');
    g.addColorStop(0.45, 'rgba(18, 14, 10, 0.72)');
    g.addColorStop(0.78, 'rgba(22, 18, 13, 0.22)');
    g.addColorStop(1.0, 'rgba(22, 18, 13, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const rootCollarAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: rootCollarAoTex,
    color: 0x14100c,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const rootCollarAoGeo = tracker.geo(new THREE.PlaneGeometry(1.12, 0.92));
  rootCollarAoGeo.rotateX(-Math.PI * 0.5);
  [-1.02, 1.02].forEach((rx, rIdx) => {
    const aoM = new THREE.Mesh(rootCollarAoGeo, rootCollarAoMat);
    aoM.name = rIdx === 0 ? 'sisters_root_collar_ao_L' : 'sisters_root_collar_ao_R';
    aoM.position.set(rx, 0.205, -0.04);
    aoM.renderOrder = 2;
    soilGroup.add(aoM);
  });

  // 环绕双干根谷与土丘边缘的自然低矮 3D 弧弯嫩草簇（零反光绿半球、零尖刺倒锥！）
  const rootGrassGeo = tracker.geo((() => {
    const rGrass = createRng(72109);
    const gPos = [];
    const gNorm = [];
    const gCol = [];
    const gIdx = [];
    let vCur = 0;
    const cBase = new THREE.Color(0x223b24);
    const cMid = new THREE.Color(0x365b35);
    const cTip = new THREE.Color(0x527d48);
    const tuftSpots = [
      // 左根领谷隙
      [-1.34, 0.14], [-1.26, -0.26], [-0.66, 0.20], [-0.64, -0.24], [-0.98, 0.34], [-1.06, -0.38],
      // 中央暗土丘与边缘自然点缀
      [-0.32, 0.38], [0.02, 0.42], [0.34, 0.36], [-0.28, -0.34], [0.24, -0.36], [0.0, -0.06],
      // 右根领谷隙
      [0.64, 0.20], [0.68, -0.24], [1.00, 0.34], [1.06, -0.38], [1.34, 0.14], [1.26, -0.26],
    ];
    for (let t = 0; t < tuftSpots.length; t++) {
      const [tcx, tcz] = tuftSpots[t];
      // 贴合土丘曲面高度
      const dL = Math.hypot((tcx + 1.02) / 0.54, (tcz + 0.04) / 0.42);
      const dR = Math.hypot((tcx - 1.02) / 0.54, (tcz + 0.04) / 0.42);
      const rNorm = Math.min(1.0, Math.hypot(tcx / 1.60, tcz / 0.76));
      const baseUy = Math.sqrt(Math.max(0.02, 1.0 - rNorm * rNorm));
      const surfY = Math.pow(baseUy, 0.92) * 0.135 + (Math.exp(-dL * dL * 1.45) + Math.exp(-dR * dR * 1.45)) * 0.095 - 0.02;
      const bladeN = 6;
      for (let b = 0; b < bladeN; b++) {
        const ba = (b / bladeN) * Math.PI * 2 + (rGrass() - 0.5) * 0.7;
        const spread = 0.015 + rGrass() * 0.065;
        const bx = tcx + Math.cos(ba) * spread;
        const bz = tcz + Math.sin(ba) * spread;
        const bh = 0.11 + rGrass() * 0.11;
        const bw = 0.013 + rGrass() * 0.007;
        const lean = (0.38 + rGrass() * 0.40) * bh;
        const lx = Math.cos(ba), lz = Math.sin(ba);
        const sx = -lz, sz = lx;
        const j = 0.88 + rGrass() * 0.22;
        const v0 = vCur;
        const steps = [
          { y: surfY - 0.02, d: 0.0, w: 1.0, c: cBase },
          { y: surfY + bh * 0.44, d: lean * 0.22, w: 0.74, c: cMid },
          { y: surfY + bh * 0.80, d: lean * 0.62, w: 0.40, c: cTip },
        ];
        for (let s = 0; s < steps.length; s++) {
          const st = steps[s];
          const px = bx + lx * st.d;
          const pz = bz + lz * st.d;
          const hw = bw * st.w;
          gPos.push(px - sx * hw, st.y, pz - sz * hw, px + sx * hw, st.y, pz + sz * hw);
          gNorm.push(lx * 0.25, 0.94, lz * 0.25, lx * 0.25, 0.94, lz * 0.25);
          gCol.push(
            Math.min(1, st.c.r * j), Math.min(1, st.c.g * j), Math.min(1, st.c.b * j),
            Math.min(1, st.c.r * j), Math.min(1, st.c.g * j), Math.min(1, st.c.b * j)
          );
          vCur += 2;
        }
        gPos.push(bx + lx * lean, surfY + bh * 0.98, bz + lz * lean);
        gNorm.push(lx * 0.22, 0.96, lz * 0.22);
        gCol.push(Math.min(1, cTip.r * j * 1.06), Math.min(1, cTip.g * j * 1.06), Math.min(1, cTip.b * j * 1.02));
        vCur += 1;
        gIdx.push(v0, v0 + 1, v0 + 3, v0, v0 + 3, v0 + 2, v0 + 2, v0 + 3, v0 + 5, v0 + 2, v0 + 5, v0 + 4, v0 + 4, v0 + 5, v0 + 6);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(gPos), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(gNorm), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(gCol), 3));
    geo.setIndex(gIdx);
    return geo;
  })());
  const rootGrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  }));
  const rootGrassMesh = new THREE.Mesh(rootGrassGeo, rootGrassMat);
  rootGrassMesh.name = 'sisters_tree_base_grass_tufts';
  rootGrassMesh.receiveShadow = true;
  soilGroup.add(rootGrassMesh);
  root.add(soilGroup);

  // 双树树干真实暖润树皮 PBR 材质（左：雪瓷银桦 birch_bark；右：暖蜜古枫 ancient_bark，启用顶点色杜绝发黑树皮！）
  const birchPbr = resolveBarkPbrSuite(worldTex, 'birch');
  const ancientPbr = resolveBarkPbrSuite(worldTex, 'ancient');
  const leftTrunkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    ...(birchPbr.map ? { map: birchPbr.map } : {}),
    ...(birchPbr.normalMap ? { normalMap: birchPbr.normalMap, normalScale: new THREE.Vector2(0.84, 0.84) } : {}),
    ...(birchPbr.roughnessMap ? { roughnessMap: birchPbr.roughnessMap } : {}),
    vertexColors: true,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.04,
    roughness: 0.78,
    metalness: 0.02,
  }));
  const rightTrunkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: ancientPbr.map ? 0xecd6c2 : 0x8e6548,
    ...(ancientPbr.map ? { map: ancientPbr.map } : {}),
    ...(ancientPbr.normalMap ? { normalMap: ancientPbr.normalMap, normalScale: new THREE.Vector2(0.88, 0.88) } : {}),
    ...(ancientPbr.roughnessMap ? { roughnessMap: ancientPbr.roughnessMap } : {}),
    vertexColors: true,
    emissive: 0xd97706,
    emissiveIntensity: 0.035,
    roughness: 0.80,
    metalness: 0.02,
  }));

  // 方案 A 一体成形无缝双主干 + 每干 6 道粗壮圆润连续雕塑板根（深埋入土 y = -0.14 <= -0.10，零孤立尖刺根片！）
  // 树身左右外舒 (±1.45) 绕行哥特碑亭，于 y > 4.6m 高空优雅交织成三姐妹华盖！
  const leftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.02, -0.14, -0.86),
    new THREE.Vector3(-1.04, 0.58, -0.87),
    new THREE.Vector3(-1.30, 1.50, -0.94),
    new THREE.Vector3(-1.45, 2.86, -0.95),
    new THREE.Vector3(-1.44, 4.24, -0.92),
    new THREE.Vector3(-1.14, 5.26, -0.78),
    new THREE.Vector3(-0.68, 6.18, -0.64),
  ]);
  const rightCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.02, -0.14, -0.86),
    new THREE.Vector3(1.04, 0.58, -0.87),
    new THREE.Vector3(1.30, 1.52, -0.94),
    new THREE.Vector3(1.45, 2.88, -0.95),
    new THREE.Vector3(1.44, 4.26, -0.92),
    new THREE.Vector3(1.14, 5.28, -0.78),
    new THREE.Vector3(0.68, 6.20, -0.64),
  ]);

  const leftBarkParts = [
    createMonolithicButtressTrunkGeo(THREE, leftCurve, {
      rStart: 0.285,
      rEnd: 0.105,
      tubularSegs: 30,
      radialSegs: 24,
      flareHeight: 0.30,
      flareStrength: 0.42,
      buttressCount: 6,
      inwardDirX: 1.0,
      inwardBias: 0.24,
      seedPhase: 1.2,
      barkRidge: 0.030,
      curbCenterZ: -0.82,
      curbRx: 1.50,
      curbRz: 0.70,
    }),
  ];
  const rightBarkParts = [
    createMonolithicButtressTrunkGeo(THREE, rightCurve, {
      rStart: 0.290,
      rEnd: 0.108,
      tubularSegs: 30,
      radialSegs: 24,
      flareHeight: 0.30,
      flareStrength: 0.44,
      buttressCount: 6,
      inwardDirX: -1.0,
      inwardBias: 0.24,
      seedPhase: 3.7,
      barkRidge: 0.044,
      curbCenterZ: -0.82,
      curbRx: 1.50,
      curbRz: 0.70,
    }),
  ];

  // 为左右圣树主干各雕琢 6 道粗壮圆润连续雕塑板根（自干腰 y=1.18..1.34 无缝生发，圆拱外展并深埋入土 y=-0.14 <= -0.10！）
  const buttressRootSpecs = [
    // [方位角(相对树干), 外展半径, 起根高度, 起始粗度, 入土末端粗度]
    { ang: 0.18, reach: 0.64, startY: 1.32, r0: 0.158, r1: 0.068 },
    { ang: 1.15, reach: 0.46, startY: 1.24, r0: 0.142, r1: 0.062 },
    { ang: 2.15, reach: 0.44, startY: 1.22, r0: 0.138, r1: 0.060 },
    { ang: 3.12, reach: 0.48, startY: 1.28, r0: 0.148, r1: 0.064 },
    { ang: 4.18, reach: 0.45, startY: 1.20, r0: 0.136, r1: 0.058 },
    { ang: 5.22, reach: 0.56, startY: 1.26, r0: 0.150, r1: 0.065 },
  ];
  const clampInsideCurb = (x, z) => {
    const ex = x / 1.44;
    const ez = (z - (-0.82)) / 0.64;
    const ed = Math.hypot(ex, ez);
    if (ed <= 1.0) return [x, z];
    return [x / ed, -0.82 + (z + 0.82) / ed];
  };
  [
    { sideSign: -1, baseX: -1.02, baseZ: -0.86, parts: leftBarkParts, phase: 0.4 },
    { sideSign: 1, baseX: 1.02, baseZ: -0.86, parts: rightBarkParts, phase: 2.1 },
  ].forEach(({ sideSign, baseX, baseZ, parts, phase }) => {
    buttressRootSpecs.forEach((br, ri) => {
      // 镜像左右板根方位，使向心双根优雅呼应、外展板根自然抱土
      const a = sideSign < 0 ? br.ang : (Math.PI - br.ang);
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const [m1x, m1z] = clampInsideCurb(baseX + dx * (br.reach * 0.46), baseZ + dz * (br.reach * 0.42));
      const [m2x, m2z] = clampInsideCurb(baseX + dx * (br.reach * 0.82), baseZ + dz * (br.reach * 0.78));
      const [eX, eZ] = clampInsideCurb(baseX + dx * br.reach, baseZ + dz * (br.reach * 0.94));
      const rootCurve = new THREE.CatmullRomCurve3([
        // 深嵌主干中心轴，100% 无缝贴合主干
        new THREE.Vector3(baseX + sideSign * 0.14, br.startY, baseZ - 0.03),
        new THREE.Vector3(baseX + dx * 0.16, 0.96, baseZ + dz * 0.14),
        new THREE.Vector3(m1x, 0.72, m1z),
        new THREE.Vector3(m2x, 0.42, m2z),
        // 末端深潜入暗褐土丘与石坛内 y = -0.14 (<= -0.10)，零尖刺悬空断面！
        new THREE.Vector3(eX, -0.14, eZ),
      ]);
      parts.push(createSculptedButtressRootGeo(THREE, rootCurve, br.r0, br.r1, 16, 12, phase + ri * 1.1));
    });
  });

  // 保存 5 点有机弯曲主枝曲线（全部从 z = -0.95 外展或 y > 4.6m 高空交织，零穿碑亭屋顶与花环，完整保留 10 条丝带锚点！）
  const leftBranchCurves = [];
  const rightBranchCurves = [];
  const primaryBranchSpecs = [
    // 左树（银桦霜枫）5 根有机弯曲主枝
    {
      side: 'L',
      pts: [
        [-1.44, 3.68, -0.94],
        [-2.02, 4.10, -0.76],
        [-2.58, 4.50, -0.60],
        [-2.98, 4.94, -0.56],
        [-3.20, 5.36, -0.58],
      ],
      r0: 0.122, r1: 0.024,
    },
    {
      side: 'L',
      pts: [
        [-1.38, 4.34, -0.90],
        [-1.88, 4.78, -0.56],
        [-2.28, 5.26, -0.34],
        [-2.54, 5.70, -0.26],
        [-2.62, 6.06, -0.32],
      ],
      r0: 0.102, r1: 0.022,
    },
    {
      // 仅在 y > 4.6m 高于碑亭星冠处向中交织成拱顶华盖！
      side: 'L',
      pts: [
        [-1.18, 5.04, -0.82],
        [-0.76, 5.58, -0.66],
        [-0.24, 6.06, -0.56],
        [0.24, 6.46, -0.50],
        [0.14, 6.82, -0.54],
      ],
      r0: 0.096, r1: 0.020,
    },
    {
      side: 'L',
      pts: [
        [-1.08, 5.42, -0.76],
        [-1.48, 5.86, -0.96],
        [-1.76, 6.30, -1.04],
        [-1.88, 6.66, -0.98],
        [-1.70, 6.92, -0.88],
      ],
      r0: 0.086, r1: 0.018,
    },
    {
      side: 'L',
      pts: [
        [-1.44, 3.96, -0.94],
        [-1.98, 4.40, -1.24],
        [-2.48, 4.86, -1.42],
        [-2.82, 5.28, -1.44],
        [-2.90, 5.66, -1.36],
      ],
      r0: 0.092, r1: 0.020,
    },
    // 右树（暖褐古枫）5 根有机弯曲主枝（对称外舒 + 高空 y > 4.6m 交织）
    {
      side: 'R',
      pts: [
        [1.44, 3.70, -0.94],
        [2.04, 4.12, -0.78],
        [2.60, 4.52, -0.62],
        [3.00, 4.96, -0.56],
        [3.22, 5.38, -0.58],
      ],
      r0: 0.122, r1: 0.024,
    },
    {
      side: 'R',
      pts: [
        [1.38, 4.36, -0.90],
        [1.88, 4.80, -0.58],
        [2.28, 5.28, -0.36],
        [2.54, 5.72, -0.28],
        [2.62, 6.08, -0.34],
      ],
      r0: 0.102, r1: 0.022,
    },
    {
      // 仅在 y > 4.6m 高于碑亭星冠处向中交织成拱顶华盖！
      side: 'R',
      pts: [
        [1.18, 5.06, -0.82],
        [0.76, 5.60, -0.68],
        [0.24, 6.08, -0.58],
        [-0.24, 6.48, -0.52],
        [-0.14, 6.84, -0.56],
      ],
      r0: 0.096, r1: 0.020,
    },
    {
      side: 'R',
      pts: [
        [1.08, 5.44, -0.76],
        [1.48, 5.88, -0.94],
        [1.76, 6.32, -1.02],
        [1.88, 6.68, -0.96],
        [1.70, 6.94, -0.86],
      ],
      r0: 0.086, r1: 0.018,
    },
    {
      side: 'R',
      pts: [
        [1.44, 3.98, -0.94],
        [1.98, 4.42, -1.22],
        [2.48, 4.88, -1.40],
        [2.82, 5.30, -1.42],
        [2.90, 5.68, -1.34],
      ],
      r0: 0.092, r1: 0.020,
    },
    // P1-1：左银桦与右古枫各伸出 2 根在 y = 4.4..5.7m 清晰可见的交汇弯曲主托枝（严格位于 z = -0.95..-0.76，零穿碑顶，稳稳托起中央粉樱冠！）
    {
      side: 'L',
      pts: [
        [-1.42, 4.38, -0.94],
        [-1.00, 4.80, -0.95],
        [-0.48, 5.16, -0.93],
        [0.02,  5.44, -0.86],
        [0.36,  5.70, -0.76],
      ],
      r0: 0.136, r1: 0.042,
    },
    {
      side: 'L',
      pts: [
        [-1.24, 4.86, -0.88],
        [-0.84, 5.22, -0.88],
        [-0.42, 5.52, -0.82],
        [-0.12, 5.78, -0.74],
        [-0.04, 6.04, -0.68],
      ],
      r0: 0.104, r1: 0.032,
    },
    {
      side: 'R',
      pts: [
        [1.42,  4.40, -0.94],
        [1.00,  4.82, -0.93],
        [0.48,  5.18, -0.91],
        [-0.02, 5.46, -0.84],
        [-0.36, 5.72, -0.74],
      ],
      r0: 0.138, r1: 0.042,
    },
    {
      side: 'R',
      pts: [
        [1.24, 4.88, -0.88],
        [0.84, 5.24, -0.86],
        [0.42, 5.54, -0.80],
        [0.12, 5.80, -0.72],
        [0.04, 6.06, -0.66],
      ],
      r0: 0.104, r1: 0.032,
    },
  ];

  // 3 级有机分支骨架（L1 枝领主枝 + L2 次枝 + L3 冠内细梢）合批为左右两套无缝网格（零侧插圆柱根！）
  primaryBranchSpecs.forEach((b, idx) => {
    const parts = b.side === 'L' ? leftBarkParts : rightBarkParts;
    const curve = new THREE.CatmullRomCurve3(b.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    parts.push(createCollarBranchGeo(THREE, curve, b.r0, b.r1, 14, 8, 0.28, idx * 1.4));
    if (b.side === 'L') leftBranchCurves.push(curve);
    else rightBranchCurves.push(curve);

    // 2 级弯曲次枝 + 3 级冠内细梢（平滑枝领过渡，紧凑收拢于冠包络内）
    for (let f = 0; f < 2; f++) {
      const tAttach = 0.54 + f * 0.24;
      const p0 = curve.getPoint(tAttach);
      const tang = curve.getTangent(tAttach);
      const sideSign = f === 0 ? 1 : -1;
      const p1 = new THREE.Vector3(
        p0.x + tang.x * 0.18 + sideSign * 0.08,
        p0.y + 0.16,
        p0.z + tang.z * 0.18 - sideSign * 0.09
      );
      const p2 = new THREE.Vector3(
        p1.x + tang.x * 0.18 + sideSign * 0.12,
        p1.y + 0.20,
        p1.z + tang.z * 0.16 - sideSign * 0.11
      );
      const p3 = new THREE.Vector3(
        p2.x + tang.x * 0.14 + sideSign * 0.08,
        p2.y + 0.18,
        p2.z + tang.z * 0.12 - sideSign * 0.08
      );
      const p4 = new THREE.Vector3(
        p3.x + tang.x * 0.10 + sideSign * 0.03,
        p3.y + 0.14,
        p3.z + tang.z * 0.08 - sideSign * 0.04
      );
      const subCurve = new THREE.CatmullRomCurve3([p0, p1, p2, p3, p4]);
      const r2Start = b.r0 * 0.44;
      parts.push(createCollarBranchGeo(THREE, subCurve, r2Start, 0.014, 10, 6, 0.22, idx * 2.1 + f));

      // 3 级细梢（依附 L2 中上段，自然承托方案 A 弧壳云团）
      const tw0 = subCurve.getPoint(0.62);
      const twTang = subCurve.getTangent(0.62);
      const twDir = f === 0 ? -1 : 1;
      const tw1 = new THREE.Vector3(
        tw0.x + twTang.x * 0.12 + twDir * 0.11,
        tw0.y + 0.14,
        tw0.z + twTang.z * 0.10 + twDir * 0.08
      );
      const tw2 = new THREE.Vector3(
        tw1.x + twTang.x * 0.10 + twDir * 0.09,
        tw1.y + 0.12,
        tw1.z + twTang.z * 0.08 + twDir * 0.06
      );
      const twigCurve = new THREE.CatmullRomCurve3([tw0, tw1, tw2]);
      parts.push(createCollarBranchGeo(THREE, twigCurve, r2Start * 0.48, 0.008, 6, 5, 0.16, idx * 3.7 + f));
    }
  });

  const leftTrunk = new THREE.Mesh(tracker.geo(mergeIndexedGeosWithExtras(THREE, leftBarkParts)), leftTrunkMat);
  leftTrunk.name = 'sisters_left_trunk';
  leftTrunk.castShadow = true;
  leftTrunk.receiveShadow = true;
  const rightTrunk = new THREE.Mesh(tracker.geo(mergeIndexedGeosWithExtras(THREE, rightBarkParts)), rightTrunkMat);
  rightTrunk.name = 'sisters_right_trunk';
  rightTrunk.castShadow = true;
  rightTrunk.receiveShadow = true;
  root.add(leftTrunk, rightTrunk);

  // 方案 A 双生纪念圣树树冠：
  // - 彻底清除任何平直 PlaneGeometry 交叉纸片
  // - 0.36× 内收多瓣有机柔和 AO 芯（零穿帮圆球、零黑洞）
  // - 弯曲 3×2 双拱穹顶叶壳 + GPT 2×2 透明图集（broadleaf 亮度保持霜银/暖香槟色阶 + sakura 珍珠粉樱花簇）
  // - 双层球面法线转移（38% 局部云团 + 62% 整冠大半球，直接调用 H.applySphericalFoliageNormals）
  // - H.injectGrazingFadeFoliageShader + IGN 掠射消隐 + 真实 env.sunDir 前向逆光次表面散射 SSS！
  const canopyGroup = new THREE.Group();
  root.add(canopyGroup);

  const broadleafAtlasTex = (typeof worldTex?.foliageAtlas === 'function' ? worldTex.foliageAtlas('broadleaf') : null)
    || (typeof worldTex?.serratedLeafCluster === 'function' ? worldTex.serratedLeafCluster('mapleBlue') : null)
    || worldTex.foliageCluster('mapleBlue');
  const sakuraAtlasTex = (typeof worldTex?.foliageAtlas === 'function' ? worldTex.foliageAtlas('sakura') : null)
    || (typeof worldTex?.serratedLeafCluster === 'function' ? worldTex.serratedLeafCluster('cherry') : null)
    || worldTex.foliageCluster('cherry');

  const twinCanopyUniforms = {
    uTwinTime: { value: 0 },
    uTwinWind: { value: 0.30 },
    uTwinSunDir: { value: new THREE.Vector3(0.36, 0.78, 0.50).normalize() },
    uTwinSunColor: { value: new THREE.Color(0xffe9c4) },
    uTwinSunFactor: { value: 0.45 },
    uTwinDuskFactor: { value: 0.85 },
    uTwinNightFactor: { value: 0.0 },
    uTwinWishGlow: { value: 0.0 },
  };

  const grandCrownCenter = { x: 0.0, y: 6.12, z: -0.72 };
  const canopyMats = [];
  const coreMats = [];

  function buildPlanATwinWing({
    key,
    atlasTex,
    puffs,
    shellCount,
    seed,
    recolorMix,
    gradeLowHex,
    gradeMidHex,
    gradeTopHex,
    coreColorHex,
    emissiveHex,
    sssHex,
    wrapShadowHex,
    sssStrength,
    innerTint,
    tierTints,
  }) {
    const rngW = createRng(seed);
    const is2x2Atlas = !!(atlasTex && atlasTex.userData && Array.isArray(atlasTex.userData.atlasGrid));

    // 1. 0.36× 内收柔和 AO 体积芯（严格缩进 0.36× 隐于 3×2 弧壳云团内部，柔和冷暖微影零露馅！）
    const coreParts = [];
    for (let p = 0; p < puffs.length; p++) {
      const [cx, cy, cz, rx, ry, rz] = puffs[p];
      const gCore = new THREE.IcosahedronGeometry(1.0, 2);
      const pos = gCore.attributes.position;
      const ph = seed * 0.13 + p * 2.17;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
        const len = Math.hypot(vx, vy, vz) || 1.0;
        const nx = vx / len, ny = vy / len, nz = vz / len;
        const billow = 1.0 + 0.14 * (
          Math.sin(nx * 2.8 + ph) * Math.cos(ny * 2.4 - ph * 0.6) * Math.sin(nz * 2.6 + ph * 0.4)
        );
        pos.setXYZ(
          i,
          cx + nx * rx * 0.36 * billow,
          cy + ny * ry * 0.36 * billow,
          cz + nz * rz * 0.36 * billow
        );
      }
      pos.needsUpdate = true;
      gCore.computeVertexNormals();
      coreParts.push(gCore);
    }
    const coreGeo = tracker.geo(mergeIndexedGeosWithExtras(THREE, coreParts));
    if (H && typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(coreGeo, grandCrownCenter, {
        upBias: 0.42,
        innerAO: 0.74,
        outerAO: 0.98,
        innerTint,
      });
    }
    const coreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: coreColorHex,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
    }));
    if (H && typeof H.injectGrazingFadeFoliageShader === 'function') {
      H.injectGrazingFadeFoliageShader(coreMat, {
        grazingFade: false,
        doubleSideSphericalNormal: false,
        sssColor: sssHex,
        sssStrength: 0.24,
        cacheTag: `memorial_twin_core_${key}`,
      });
    }
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.castShadow = true;
    coreMesh.receiveShadow = true;
    canopyGroup.add(coreMesh);
    coreMats.push(coreMat);

    // 2. 方案 A 弯曲 3×2 双拱穹顶叶壳（三层结构：20% 内过渡 + 58% 切向外主壳 + 22% 外轮廓碎叶冠尖）
    const cloudShellBuckets = puffs.map(() => []);
    const tmpMat4 = new THREE.Matrix4();
    const tmpQuat = new THREE.Quaternion();
    const tmpUp = new THREE.Vector3(0, 1, 0);
    const tmpDir = new THREE.Vector3();
    const tmpRight = new THREE.Vector3();
    const tmpShellUp = new THREE.Vector3();
    const tmpTiltAxis = new THREE.Vector3();
    const tmpPos = new THREE.Vector3();
    const tmpScale = new THREE.Vector3(1, 1, 1);
    const tmpNrmMat = new THREE.Matrix3();
    const vTmp = new THREE.Vector3();
    const golden = 2.399963229728653;

    for (let s = 0; s < shellCount; s++) {
      const pfIdx = s % puffs.length;
      const [cx, cy, cz, rx, ry, rz] = puffs[pfIdx];
      const layerRoll = s / shellCount;

      let radialMul, shellScale, outerMask, tintColor;
      if (layerRoll < 0.20) {
        radialMul = 0.54 + rngW() * 0.16;
        shellScale = 0.86 + rngW() * 0.20;
        outerMask = 0.28;
        tintColor = tierTints[0];
      } else if (layerRoll < 0.78) {
        radialMul = 0.76 + rngW() * 0.18;
        shellScale = 0.94 + rngW() * 0.24;
        outerMask = 0.74;
        tintColor = tierTints[1];
      } else {
        radialMul = 0.92 + rngW() * 0.10;
        shellScale = 0.68 + rngW() * 0.20;
        outerMask = 1.0;
        tintColor = tierTints[2];
      }

      const localIdx = Math.floor(s / puffs.length);
      const localMax = Math.max(1, Math.ceil(shellCount / puffs.length));
      const uFib = (localIdx + 0.5) / localMax;
      const cosPhi = Math.max(-0.62, Math.min(0.98, -0.46 + uFib * 1.42 + (rngW() - 0.5) * 0.18));
      const sinPhi = Math.sqrt(Math.max(0, 1.0 - cosPhi * cosPhi));
      const theta = localIdx * golden + pfIdx * 1.19 + (rngW() - 0.5) * 0.34;

      const ox = sinPhi * Math.cos(theta);
      const oy = cosPhi;
      const oz = sinPhi * Math.sin(theta);

      tmpPos.set(
        cx + ox * rx * radialMul,
        cy + oy * ry * radialMul,
        cz + oz * rz * radialMul
      );

      // 切向贴合云团表面且让 2×2 图集顶亮叶自然朝向 +Y（仅 ±28° 微滚转，绝不倒立、零 90° 硬十字！）
      tmpDir.set(ox / Math.max(0.2, rx), oy / Math.max(0.2, ry) + 0.24, oz / Math.max(0.2, rz));
      if (tmpDir.lengthSq() < 1e-6) tmpDir.set(0, 1, 0);
      else tmpDir.normalize();

      tmpRight.crossVectors(tmpUp, tmpDir);
      if (tmpRight.lengthSq() < 1e-4) tmpRight.set(1, 0, 0);
      else tmpRight.normalize();
      tmpShellUp.crossVectors(tmpDir, tmpRight).normalize();

      tmpMat4.makeBasis(tmpRight, tmpShellUp, tmpDir);
      tmpQuat.setFromRotationMatrix(tmpMat4);
      const spinQ = new THREE.Quaternion().setFromAxisAngle(tmpDir, (rngW() * 2.0 - 1.0) * 0.48);
      tmpQuat.premultiply(spinQ);
      if (layerRoll >= 0.78) {
        tmpTiltAxis.crossVectors(tmpDir, tmpUp);
        if (tmpTiltAxis.lengthSq() > 1e-4) {
          tmpTiltAxis.normalize();
          const tiltQ = new THREE.Quaternion().setFromAxisAngle(tmpTiltAxis, 0.16 + rngW() * 0.14);
          tmpQuat.premultiply(tiltQ);
        }
      }

      const w = (0.76 + rx * 0.34) * shellScale;
      const h = w * (0.86 + rngW() * 0.16);
      const quad = buildPlanACurvedShellQuad(THREE, {
        width: w,
        height: h,
        archU: 0.28,
        archV: 0.22,
        tileIdx: Math.floor(rngW() * 4),
        is2x2Atlas,
        flipU: rngW() > 0.5,
        phase: rngW(),
        outerMask,
        flutterWeight: 0.55 + outerMask * 0.60,
        tintColor,
      });

      tmpMat4.compose(tmpPos, tmpQuat, tmpScale);
      quad.applyMatrix4(tmpMat4);
      tmpNrmMat.getNormalMatrix(tmpMat4);
      const gNAttr = quad.attributes.aGeoNormal;
      for (let vi = 0; vi < gNAttr.count; vi++) {
        vTmp.fromBufferAttribute(gNAttr, vi).applyMatrix3(tmpNrmMat);
        if (vTmp.lengthSq() > 1e-8) vTmp.normalize();
        else vTmp.set(0, 1, 0);
        gNAttr.setXYZ(vi, vTmp.x, vTmp.y, vTmp.z);
      }
      cloudShellBuckets[pfIdx].push(quad);
    }

    // 双层球面法线第 1 层（38% 局部子云团球面法线）
    const extraDefs = [
      { name: 'aGeoNormal', itemSize: 3, defaultVal: [0, 1, 0] },
      { name: 'aLeafMeta', itemSize: 3, defaultVal: [0.6, 0.7, 0] },
    ];
    const cloudMergedParts = [];
    for (let p = 0; p < puffs.length; p++) {
      if (!cloudShellBuckets[p].length) continue;
      const cGeo = mergeIndexedGeosWithExtras(THREE, cloudShellBuckets[p], extraDefs);
      if (H && typeof H.applySphericalFoliageNormals === 'function') {
        H.applySphericalFoliageNormals(cGeo, { x: puffs[p][0], y: puffs[p][1], z: puffs[p][2] }, {
          upBias: 0.24,
          normalBlend: 1.0,
          writeVertexAO: false,
        });
      }
      cloudMergedParts.push(cGeo);
    }
    const wingShellGeo = tracker.geo(mergeIndexedGeosWithExtras(THREE, cloudMergedParts, extraDefs));
    // 双层球面法线第 2 层（62% 整棵双生树大冠半球 + 柔和径向体积 AO 叠加，完整保留 38% 局部云团微球感！）
    if (H && typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(wingShellGeo, grandCrownCenter, {
        upBias: 0.68,
        normalBlend: 0.62,
        writeVertexAO: true,
        innerAO: 0.78,
        outerAO: 1.06,
        innerTint,
        outerTint: [1.02, 1.01, 0.99],
        multiplyExisting: true,
      });
    }

    const shellMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: atlasTex,
      color: 0xffffff,
      vertexColors: true,
      emissive: new THREE.Color(emissiveHex),
      emissiveIntensity: 0.04,
      alphaTest: 0.34,
      side: THREE.DoubleSide,
      roughness: recolorMix < 0.5 ? 0.76 : 0.72,
      metalness: 0.01,
    }));

    // 先挂接全库标准 H.injectGrazingFadeFoliageShader（启用 aGeoNormal 平滑弧壳法线 + IGN 掠射消隐 + 双面不翻转球面法线），
    // 再链式叠加高频叶壳风颤 + 线性亮度保持霜银/香槟色阶 + 真实 sunDir 前向逆光次表面散射 SSS！
    if (H && typeof H.injectGrazingFadeFoliageShader === 'function') {
      H.injectGrazingFadeFoliageShader(shellMat, {
        grazingFade: true,
        edgeMin: 0.10,
        edgeMax: 0.34,
        ignDither: true,
        useGeoNormalAttr: true,
        doubleSideSphericalNormal: true,
        sssColor: sssHex,
        sssStrength: 0.0,
        cacheTag: `memorial_twin_${key}`,
      });
    }

    const uSssCol = { value: new THREE.Color(sssHex) };
    const uWrapShadow = { value: new THREE.Color(wrapShadowHex) };
    const uSssStr = { value: sssStrength };
    const uRecolorMix = { value: recolorMix };
    const uGradeLow = { value: new THREE.Color(gradeLowHex) };
    const uGradeMid = { value: new THREE.Color(gradeMidHex) };
    const uGradeTop = { value: new THREE.Color(gradeTopHex) };

    const prevCompile = typeof shellMat.onBeforeCompile === 'function' ? shellMat.onBeforeCompile : null;
    const prevKey = typeof shellMat.customProgramCacheKey === 'function' ? shellMat.customProgramCacheKey : null;
    shellMat.customProgramCacheKey = () => `${prevKey ? prevKey.call(shellMat) : 'std'}_memorial_twin_planA_v2_${key}`;
    shellMat.onBeforeCompile = (shader, renderer) => {
      if (prevCompile) prevCompile.call(shellMat, shader, renderer);

      shader.uniforms.uTwinTime = twinCanopyUniforms.uTwinTime;
      shader.uniforms.uTwinWind = twinCanopyUniforms.uTwinWind;
      shader.uniforms.uTwinSunDir = twinCanopyUniforms.uTwinSunDir;
      shader.uniforms.uTwinSunColor = twinCanopyUniforms.uTwinSunColor;
      shader.uniforms.uTwinSunFactor = twinCanopyUniforms.uTwinSunFactor;
      shader.uniforms.uTwinDuskFactor = twinCanopyUniforms.uTwinDuskFactor;
      shader.uniforms.uTwinNightFactor = twinCanopyUniforms.uTwinNightFactor;
      shader.uniforms.uTwinWishGlow = twinCanopyUniforms.uTwinWishGlow;
      shader.uniforms.uTwinSssColor = uSssCol;
      shader.uniforms.uTwinWrapShadow = uWrapShadow;
      shader.uniforms.uTwinSssStrength = uSssStr;
      shader.uniforms.uTwinRecolorMix = uRecolorMix;
      shader.uniforms.uTwinGradeLow = uGradeLow;
      shader.uniforms.uTwinGradeMid = uGradeMid;
      shader.uniforms.uTwinGradeTop = uGradeTop;

      const hasGeoAttrDecl = /\battribute\s+vec3\s+aGeoNormal\b/.test(shader.vertexShader);
      const hasEngineIgn = shader.fragmentShader.includes('52.9829189');

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          ${hasGeoAttrDecl ? '' : 'attribute vec3 aGeoNormal;'}
          attribute vec3 aLeafMeta;
          uniform float uTwinTime;
          uniform float uTwinWind;
          ${hasEngineIgn ? '' : 'varying float vTwinGrazing;'}
          varying float vTwinOuter;
          varying vec3 vTwinWorldPos;
          varying vec3 vTwinWorldNormal;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          {
            float twWind = clamp(uTwinWind, 0.0, 2.2);
            float twT = uTwinTime * 2.95 + aLeafMeta.z * 6.28318 + dot(position.xz, vec2(1.12, 0.88));
            float twFlut = (sin(twT) * 0.66 + cos(twT * 1.71 + 1.05) * 0.34) * aLeafMeta.x * (0.015 + 0.032 * twWind);
            transformed += normalize(aGeoNormal + vec3(0.0001)) * twFlut;
          }
          `
        )
        .replace(
          '#include <project_vertex>',
          /* glsl */ `
          #include <project_vertex>
          vTwinWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vTwinWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
          vTwinOuter = aLeafMeta.y;
          ${hasEngineIgn ? '' : `{
            vec3 twGeoNV = normalize(normalMatrix * aGeoNormal);
            vec3 twVDir = normalize(-mvPosition.xyz);
            vTwinGrazing = smoothstep(0.08, 0.36, abs(dot(twGeoNV, twVDir)));
          }`}
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          ${hasEngineIgn ? '' : 'varying float vTwinGrazing;'}
          varying float vTwinOuter;
          varying vec3 vTwinWorldPos;
          varying vec3 vTwinWorldNormal;
          uniform vec3 uTwinSunDir;
          uniform vec3 uTwinSunColor;
          uniform float uTwinSunFactor;
          uniform float uTwinDuskFactor;
          uniform float uTwinNightFactor;
          uniform float uTwinWishGlow;
          uniform vec3 uTwinSssColor;
          uniform vec3 uTwinWrapShadow;
          uniform float uTwinSssStrength;
          uniform float uTwinRecolorMix;
          uniform vec3 uTwinGradeLow;
          uniform vec3 uTwinGradeMid;
          uniform vec3 uTwinGradeTop;
          `
        )
        .replace(
          '#include <map_fragment>',
          /* glsl */ `
          #include <map_fragment>
          if (uTwinRecolorMix > 0.5) {
            float twLumaLin = max(0.0, dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)));
            float twLumaSrgb = pow(twLumaLin, 0.454545);
            float twT = clamp((twLumaSrgb - 0.24) / 0.68, 0.0, 1.0);
            vec3 twGraded = twT < 0.52
              ? mix(uTwinGradeLow, uTwinGradeMid, twT / 0.52)
              : mix(uTwinGradeMid, uTwinGradeTop, (twT - 0.52) / 0.48);
            diffuseColor.rgb = mix(diffuseColor.rgb, twGraded, uTwinRecolorMix);
          }
          `
        )
        .replace(
          '#include <emissivemap_fragment>',
          /* glsl */ `
          #include <emissivemap_fragment>
          {
            vec3 twN = normalize(vTwinWorldNormal);
            vec3 twSun = normalize(uTwinSunDir);
            vec3 twView = normalize(cameraPosition - vTwinWorldPos);

            // 真实动态 sunDir Wrap Diffuse（柔化半背阴叶层，绝不发灰死黑）
            float twNdl = dot(twN, twSun);
            float twWrap = clamp((twNdl + 0.52) / 1.52, 0.0, 1.0);
            float twShadeFill = (1.0 - twWrap) * (0.12 + 0.08 * uTwinNightFactor);
            vec3 twWrapLift = mix(uTwinWrapShadow, uTwinSunColor * 0.92, twWrap) * (0.15 * uTwinSunFactor + 0.07);

            // 真实 sunDir 前向逆光次表面透光 SSS + 轮廓柔光 + 祈愿脉冲微辉（严格上限 <= 0.72 防过曝烧白）
            float twBack = clamp(dot(-twView, twSun), 0.0, 1.0);
            float twFwdSss = pow(twBack, 3.0) * (0.42 + 0.58 * vTwinOuter);
            float twRimSss = pow(1.0 - clamp(abs(dot(twN, twView)), 0.0, 1.0), 2.2) * smoothstep(-0.2, 0.85, twN.y) * 0.28;
            float twSunGate = clamp(0.24 + 0.76 * uTwinSunFactor + 0.46 * uTwinDuskFactor, 0.16, 1.12);
            vec3 twSssTint = mix(uTwinSssColor, uTwinSunColor, 0.28 + 0.26 * uTwinDuskFactor);
            vec3 twSssGlow = diffuseColor.rgb * twSssTint * (twFwdSss * 0.90 + twRimSss) * uTwinSssStrength * twSunGate;
            vec3 twWishAdd = diffuseColor.rgb * uTwinSssColor * (uTwinWishGlow * 0.26);

            totalEmissiveRadiance += clamp(diffuseColor.rgb * (twWrapLift + twShadeFill * uTwinWrapShadow * 0.52) + twSssGlow + twWishAdd, vec3(0.0), vec3(0.72));
          }
          `
        );

      // 兜底：若底库未启用 IGN 抖动切边，补齐 1 行 Jorge Jimenez IGN 掠射消隐
      if (!hasEngineIgn && shader.fragmentShader.includes('#include <alphatest_fragment>')) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <alphatest_fragment>',
          /* glsl */ `
          {
            float twIgn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            float twAlpha = diffuseColor.a * mix(0.62, 1.0, vTwinGrazing);
            float twCut = mix(0.28, 0.54, twIgn);
            if (twAlpha < twCut) discard;
            diffuseColor.a = 1.0;
          }
          `
        );
      }
    };
    shellMat.needsUpdate = true;

    const depthMat = tracker.mat(new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: atlasTex,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
    }));
    const shellsMesh = new THREE.Mesh(wingShellGeo, shellMat);
    shellsMesh.castShadow = true;
    shellsMesh.receiveShadow = true;
    shellsMesh.customDepthMaterial = depthMat;
    canopyGroup.add(shellsMesh);
    canopyMats.push(shellMat);
  }

  // 左翼（贝阿特丽丝 · 霜银冰蓝华盖：foliageAtlas('broadleaf') + 线性亮度保持霜瓷冰蓝色阶）
  buildPlanATwinWing({
    key: 'frost',
    atlasTex: broadleafAtlasTex,
    puffs: [
      [-3.12, 5.28, -0.58, 1.24, 0.90, 1.04],
      [-2.48, 5.92, -0.32, 1.28, 0.94, 1.06],
      [-1.78, 6.72, -0.92, 1.24, 0.92, 1.04],
      [-2.78, 5.56, -1.36, 1.18, 0.88, 1.02],
      [-1.24, 6.96, -0.56, 1.18, 0.88, 1.02],
      [-1.72, 5.10, -0.74, 1.12, 0.82, 0.94],
    ],
    shellCount: 90,
    seed: 4101,
    recolorMix: 1.0,
    gradeLowHex: 0x5c88cc,
    gradeMidHex: 0xaad8ff,
    gradeTopHex: 0xf6fcff,
    coreColorHex: 0x628bc6,
    emissiveHex: 0x7cb8fc,
    sssHex: 0xc2ecff,
    wrapShadowHex: 0x4569a6,
    sssStrength: 0.56,
    innerTint: [0.90, 0.96, 1.08],
    tierTints: [[0.84, 0.90, 1.02], [0.98, 1.00, 1.03], [1.05, 1.06, 1.08]],
  });

  // 右翼（爱丽丝 · 香槟暖金与柔和绯杏华盖：foliageAtlas('broadleaf') + 线性亮度保持暖香槟色阶）
  buildPlanATwinWing({
    key: 'warm',
    atlasTex: broadleafAtlasTex,
    puffs: [
      [3.14, 5.30, -0.58, 1.24, 0.90, 1.04],
      [2.50, 5.94, -0.34, 1.28, 0.94, 1.06],
      [1.80, 6.74, -0.90, 1.24, 0.92, 1.04],
      [2.80, 5.58, -1.34, 1.18, 0.88, 1.02],
      [1.26, 6.98, -0.58, 1.18, 0.88, 1.02],
      [1.74, 5.12, -0.74, 1.12, 0.82, 0.94],
    ],
    shellCount: 90,
    seed: 4202,
    recolorMix: 1.0,
    gradeLowHex: 0xb67276,
    gradeMidHex: 0xf6be92,
    gradeTopHex: 0xfff5d4,
    coreColorHex: 0xb87678,
    emissiveHex: 0xf6b462,
    sssHex: 0xffe4a8,
    wrapShadowHex: 0x9c5e6e,
    sssStrength: 0.56,
    innerTint: [1.02, 0.92, 0.96],
    tierTints: [[0.92, 0.84, 0.88], [1.01, 0.98, 0.96], [1.08, 1.05, 1.00]],
  });

  // 冠心交汇（希尔维亚 · 雪瓷珍珠粉樱花华盖：直接采用 GPT 2×2 foliageAtlas('sakura')）
  buildPlanATwinWing({
    key: 'sakura',
    atlasTex: sakuraAtlasTex,
    puffs: [
      [0.0, 6.32, -0.56, 1.46, 1.02, 1.16],
      [-0.78, 6.86, -0.56, 1.20, 0.90, 1.02],
      [0.78, 6.84, -0.60, 1.20, 0.90, 1.02],
      [0.0, 7.26, -0.60, 1.18, 0.86, 1.00],
      [-0.14, 5.88, -0.94, 1.22, 0.86, 0.98],
      [0.14, 5.86, -0.34, 1.16, 0.82, 0.94],
    ],
    shellCount: 84,
    seed: 4303,
    recolorMix: 0.0,
    gradeLowHex: 0xc48eae,
    gradeMidHex: 0xffe4f0,
    gradeTopHex: 0xfff9fc,
    coreColorHex: 0xb87ca0,
    emissiveHex: 0xf7a8d0,
    sssHex: 0xffe4f4,
    wrapShadowHex: 0xa2648c,
    sssStrength: 0.60,
    innerTint: [1.00, 0.92, 1.04],
    tierTints: [[0.92, 0.84, 0.92], [1.02, 0.98, 1.01], [1.08, 1.05, 1.08]],
  });

  // 10 条缩短加柔丝绸祈愿垂带：严格直接系固于外展可见细枝下沿（knot 紧锁枝干坐标，零浮空丝结、零穿碑亭！）
  const ribbonBindings = [
    // 左翼外展枝可见下沿（|x| >= 1.95，远离碑亭！）
    { curve: leftBranchCurves[0], t: 0.34, len: 0.62, col: 0x93c5fd, side: -1, bR: 0.085 },
    { curve: leftBranchCurves[0], t: 0.56, len: 0.68, col: 0xe0f2fe, side: -1, bR: 0.068 },
    { curve: leftBranchCurves[0], t: 0.74, len: 0.56, col: 0xbae6fd, side: -1, bR: 0.052 },
    { curve: leftBranchCurves[1], t: 0.44, len: 0.58, col: 0xfbcfe8, side: -1, bR: 0.065 },
    { curve: leftBranchCurves[4], t: 0.46, len: 0.60, col: 0x93c5fd, side: -1, bR: 0.060 },
    // 右翼外展枝可见下沿
    { curve: rightBranchCurves[0], t: 0.34, len: 0.62, col: 0xfde68a, side: 1, bR: 0.085 },
    { curve: rightBranchCurves[0], t: 0.56, len: 0.68, col: 0xfecdd3, side: 1, bR: 0.068 },
    { curve: rightBranchCurves[0], t: 0.74, len: 0.56, col: 0xf6d88b, side: 1, bR: 0.052 },
    { curve: rightBranchCurves[1], t: 0.44, len: 0.58, col: 0xbae6fd, side: 1, bR: 0.065 },
    { curve: rightBranchCurves[4], t: 0.46, len: 0.60, col: 0xfbcfe8, side: 1, bR: 0.060 },
  ];
  const ribbonMats = [];
  const knotTorusGeo = tracker.geo(new THREE.TorusGeometry(0.066, 0.014, 6, 12));
  const zAxisVec = new THREE.Vector3(0, 0, 1);
  ribbonBindings.forEach((rb, idx) => {
    const pt = rb.curve.getPoint(rb.t);
    const tang = rb.curve.getTangent(rb.t).normalize();

    // 紧缠实体木枝的 3D 丝结套环（精准贴合枝心，绝不脱枝浮空！）
    const knotMat = tracker.mat(new THREE.MeshStandardMaterial({ color: rb.col, roughness: 0.52 }));
    const knot = new THREE.Mesh(knotTorusGeo, knotMat);
    knot.position.copy(pt);
    knot.scale.setScalar(Math.max(0.72, (rb.bR || 0.065) / 0.066));
    knot.quaternion.setFromUnitVectors(zAxisVec, tang);
    root.add(knot);

    const geo = tracker.geo(new THREE.PlaneGeometry(0.048, rb.len, 2, 14));
    geo.translate(0, -rb.len * 0.5, 0);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(rb.col) },
        uPhase: { value: idx * 1.17 },
        uSpeed: { value: 1.0 },
        uGlow: { value: 0.12 },
        uOutDir: { value: rb.side },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uSpeed;
        uniform float uOutDir;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float t = 1.0 - uv.y;
          float wave1 = sin(t * 4.6 - uTime * (2.0 * uSpeed) + uPhase) * (0.065 + uSpeed * 0.032) * t;
          float wave2 = cos(t * 3.4 - uTime * (1.6 * uSpeed) + uPhase * 1.4) * (0.045 + uSpeed * 0.024) * t;
          // 柔和向外轻拂，永不僵硬内摆
          p.x += wave1 + uOutDir * t * t * (0.075 * uSpeed);
          p.z += wave2 - t * t * 0.03;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uGlow;
        varying vec2 vUv;
        void main() {
          float shimmer = 0.88 + 0.12 * sin(vUv.y * 14.0);
          float edgeY = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
          float edgeX = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);
          vec3 col = mix(uColor, vec3(1.0), uGlow * 0.28) * (0.94 + uGlow * 0.28) * shimmer;
          gl_FragColor = vec4(col, 0.74 * edgeY * edgeX);
        }
      `,
    }));
    ribbonMats.push(mat);
    const ribbon = new THREE.Mesh(geo, mat);
    // 紧接枝干下沿自然垂落
    ribbon.position.set(pt.x, pt.y - (rb.bR || 0.06) * 0.72, pt.z);
    ribbon.rotation.y = rb.side * (0.16 + (idx % 3) * 0.08);
    root.add(ribbon);
  });

  // 2. 树前精雕雪瓷大理石哥特纪念碑亭（温润洁白雪瓷 + 淡金嵌线 + 优雅卷叶脊饰 + 立体浮雕花环 + 翠绿白百合献花）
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
    emissiveIntensity: 0.08,
  }));

  // 2A. 碑亭底座台基与淡金嵌边（基座微前移承托前移铭牌，零悬空缝）
  const nichePlinth = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.98, 0.22, 1.24, 0.032), stoneMat);
  nichePlinth.position.set(0, 0.11, 0);
  nichePlinth.receiveShadow = true;
  const plinthGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.00, 0.028, 1.26)), goldInlayMat);
  plinthGoldLine.position.set(0, 0.20, 0);
  const pPillar = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.16, 0.62, 0.58, 0.032), marbleMat);
  pPillar.position.set(0, 0.50, 0.10);
  const pCap = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.20, 0.11, 0.66, 0.024), marbleMat);
  pCap.position.set(0, 0.84, 0.10);
  const backNicheWall = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.44, 2.02, 0.14, 0.025), marbleShadowMat);
  backNicheWall.position.set(0, 1.22, -0.34);
  plaqueGroup.add(nichePlinth, plinthGoldLine, pPillar, pCap, backNicheWall);

  // 2B. 四根纤秀哥特雪瓷大理石簇柱 + 前后尖拱门框 + 侧向尖拱连廊
  const colShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.078, 1.92, 12));
  const colMiniShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.036, 1.88, 8));
  const colCapGeo = tracker.geo(new THREE.CylinderGeometry(0.148, 0.075, 0.18, 10));
  const colBaseGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.26, 0.18, 0.26, 0.025);
  const colBandGeo = tracker.geo(new THREE.TorusGeometry(0.088, 0.016, 6, 16));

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
    const bandTop = new THREE.Mesh(colBandGeo, goldInlayMat);
    bandTop.rotation.x = Math.PI * 0.5;
    bandTop.position.y = 1.98;
    const cc = new THREE.Mesh(colCapGeo, marbleMat);
    cc.position.y = 2.08;
    cg.add(cb, cs, band, bandTop, cc);
    [[-0.075, 0], [0.075, 0]].forEach(([ox, oz]) => {
      const ms = new THREE.Mesh(colMiniShaftGeo, marbleShadowMat);
      ms.position.set(ox, 1.08, oz);
      cg.add(ms);
    });
    const cornerFin = buildAltarGothicObelisk(0.95);
    cornerFin.position.y = 2.48;
    cg.add(cornerFin);
    plaqueGroup.add(cg);
  });

  const frontArchGeo = createGothicPointedArchGeo(THREE, tracker, 1.48, 1.98, 2.98, 0.18, 0.22);
  const frontArch = new THREE.Mesh(frontArchGeo, marbleMat);
  frontArch.position.set(0, 0.20, 0.46);
  frontArch.castShadow = true;
  const backArch = new THREE.Mesh(frontArchGeo, marbleMat);
  backArch.position.set(0, 0.20, -0.46);
  plaqueGroup.add(frontArch, backArch);

  const sideArchGeo = createGothicPointedArchGeo(THREE, tracker, 0.76, 1.98, 2.66, 0.14, 0.18);
  [-0.84, 0.84].forEach((sx) => {
    const sa = new THREE.Mesh(sideArchGeo, marbleMat);
    sa.position.set(sx, 0.20, 0);
    sa.rotation.y = Math.PI * 0.5;
    plaqueGroup.add(sa);
  });

  // 哥特雪瓷尖拱屋脊华盖 + 淡金檐口嵌线 + 优雅哥特卷叶花饰 Crockets（彻底告别畸形灰狗牙肉刺！）
  const gableRoofGeo = createBeveledStoneBoxGeo(THREE, tracker, 1.38, 0.11, 1.18, 0.024);
  const gableGoldTrimGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.026, 0.036));
  const crocketScrollGeo = createGothicCrocketScrollGeo(THREE, tracker);
  const crocketBudGeo = tracker.geo(new THREE.SphereGeometry(0.024, 7, 6));
  [-1, 1].forEach((side) => {
    const slope = new THREE.Mesh(gableRoofGeo, marbleMat);
    slope.position.set(side * 0.48, 2.96, 0);
    slope.rotation.z = -side * 0.72;
    plaqueGroup.add(slope);

    const gTrim = new THREE.Mesh(gableGoldTrimGeo, goldInlayMat);
    gTrim.position.set(side * 0.48, 2.92, 0.59);
    gTrim.rotation.z = -side * 0.72;
    plaqueGroup.add(gTrim);

    // 沿斜脊优雅紧贴的 3 枚卷叶石雕花饰（向内卷曲芽苞 + 淡金蕊点）
    for (let ck = 0; ck < 3; ck++) {
      const f = (ck + 0.55) / 3.2;
      const cg = new THREE.Group();
      cg.position.set(side * (0.90 - f * 0.72), 2.58 + f * 0.76, 0.54);
      cg.rotation.z = -side * 0.72;
      if (side < 0) cg.scale.x = -1;
      const scroll = new THREE.Mesh(crocketScrollGeo, marbleMat);
      const bud = new THREE.Mesh(crocketBudGeo, goldInlayMat);
      bud.position.set(0.11, 0.055, 0.008);
      cg.add(scroll, bud);
      plaqueGroup.add(cg);
    }
  });
  const pavilionFinialBase = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.28, 0.14, 0.28, 0.018), marbleShadowMat);
  pavilionFinialBase.position.set(0, 3.43, 0);
  const pavilionFinialCollar = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.22, 0.04, 0.22, 0.008), goldInlayMat);
  pavilionFinialCollar.position.set(0, 3.52, 0);
  const pavilionFinialGeo = tracker.geo(new THREE.ConeGeometry(0.14, 0.78, 4));
  pavilionFinialGeo.rotateY(Math.PI * 0.25);
  const pavilionFinial = new THREE.Mesh(pavilionFinialGeo, marbleMat);
  pavilionFinial.position.set(0, 3.92, 0);
  pavilionFinial.castShadow = true;
  plaqueGroup.add(pavilionFinialBase, pavilionFinialCollar);
  const starCrest = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.056, 1)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4dc98,
      emissive: 0xd4a94e,
      emissiveIntensity: 0.18,
      roughness: 0.24,
      metalness: 0.65,
      clearcoat: 0.55,
    }))
  );
  starCrest.position.set(0, 4.34, 0);
  starCrest.scale.set(0.85, 1.12, 0.85);
  plaqueGroup.add(pavilionFinial, starCrest);

  // 2C. 精致立体雪瓷大理石浮雕花环（编绳环 + 叠瓦雕刻月桂叶 + 立体蔷薇浮雕 + 淡金蝴蝶结）
  const rosetteGeo = createCarvedStoneRosetteGeo(THREE, tracker);
  const laurelLeafGeo = createSculptedLaurelLeafGeo(THREE, tracker, 0.056, 0.13);

  const garlandGroup = new THREE.Group();
  garlandGroup.position.set(0, 2.74, 0.56);
  const garlandRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.028, 10, 24)), marbleMat);
  const garlandGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.010, 6, 20)), goldInlayMat);
  garlandGroup.add(garlandRing, garlandGoldRim);
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const leaf = new THREE.Mesh(laurelLeafGeo, marbleMat);
    leaf.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0.024);
    leaf.rotation.set(0.16, 0, a + 0.15);
    leaf.scale.setScalar(0.76);
    garlandGroup.add(leaf);
    if (k % 2 === 0) {
      const ros = new THREE.Mesh(rosetteGeo, marbleMat);
      ros.position.set(Math.cos(a) * 0.225, Math.sin(a) * 0.225, 0.042);
      ros.scale.setScalar(0.85);
      garlandGroup.add(ros);
    }
  }
  // 花环底端淡金浮雕丝结
  const bowL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.010, 6, 12)), goldInlayMat);
  bowL.position.set(-0.04, -0.23, 0.035);
  bowL.rotation.z = 0.42;
  const bowR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.010, 6, 12)), goldInlayMat);
  bowR.position.set(0.04, -0.23, 0.035);
  bowR.rotation.z = -0.42;
  garlandGroup.add(bowL, bowR);
  plaqueGroup.add(garlandGroup);

  // 铭牌下方清晰浮雕石框（同步前移至 z=0.395 紧贴基座正面，倒角凹陷雪瓷框 + 淡金内线 + 居中精致蔷薇石雕！）
  const reliefFrameGroup = new THREE.Group();
  reliefFrameGroup.position.set(0, 0.50, 0.395);
  const reliefBack = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.96, 0.42, 0.036, 0.008), marbleShadowMat);
  const reliefGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.32, 0.042)), goldInlayMat);
  const reliefInner = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.80, 0.26, 0.046, 0.006), marbleMat);
  const barHGeo = createBeveledStoneBoxGeo(THREE, tracker, 1.00, 0.044, 0.056, 0.008);
  const barVGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.044, 0.44, 0.056, 0.008);
  const rfTop = new THREE.Mesh(barHGeo, marbleMat); rfTop.position.set(0, 0.21, 0.006);
  const rfBot = new THREE.Mesh(barHGeo, marbleMat); rfBot.position.set(0, -0.21, 0.006);
  const rfLeft = new THREE.Mesh(barVGeo, marbleMat); rfLeft.position.set(-0.48, 0, 0.006);
  const rfRight = new THREE.Mesh(barVGeo, marbleMat); rfRight.position.set(0.48, 0, 0.006);
  const reliefRosette = new THREE.Mesh(rosetteGeo, marbleMat);
  reliefRosette.position.set(0, 0, 0.034);
  reliefRosette.scale.setScalar(1.06);
  const reliefFlankL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.022, 0.018)), goldInlayMat);
  reliefFlankL.position.set(-0.24, 0, 0.030);
  const reliefFlankR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.022, 0.018)), goldInlayMat);
  reliefFlankR.position.set(0.24, 0, 0.030);
  reliefFrameGroup.add(reliefBack, reliefGold, reliefInner, rfTop, rfBot, rfLeft, rfRight, reliefRosette, reliefFlankL, reliefFlankR);
  plaqueGroup.add(reliefFrameGroup);

  // 2D. 碑龛核心：「纯雪瓷金边三姐妹霜花星芒浮雕饰板」（零文字，温润雪瓷大理石 + 香槟金浮雕与月桂枝，[E] 祈愿交互 100% 保留！）
  const plaquePivot = new THREE.Group();
  plaquePivot.name = 'sisters_relief_pivot';
  plaquePivot.position.set(0, 1.44, 0.405);
  plaquePivot.rotation.x = -0.02;
  plaqueGroup.add(plaquePivot);

  const pFrame = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.16, 0.98, 0.08, 0.014), brassMat);
  pFrame.name = 'sisters_relief_frame';
  const plaqueTex = createSistersPlaqueTex(THREE, tracker);
  const plaqueFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: plaqueTex,
    emissiveMap: plaqueTex,
    emissive: new THREE.Color(0xc8e0ff),
    emissiveIntensity: 0.06,
    roughness: 0.44,
    metalness: 0.08,
  }));
  const plaqueFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.10, 0.92)), plaqueFaceMat);
  plaqueFace.name = 'sisters_relief_face';
  plaqueFace.position.z = 0.046;
  plaquePivot.add(pFrame, plaqueFace);

  [-1, 1].forEach((side) => {
    for (let k = 0; k < 7; k++) {
      const f = k / 6;
      const ly = -0.36 + f * 0.72;
      const lx = side * (0.568 + Math.sin(f * Math.PI) * 0.007);
      const leaf = new THREE.Mesh(laurelLeafGeo, brassMat);
      leaf.position.set(lx, ly, 0.036);
      leaf.rotation.set(0.10, side * -0.18, -side * (0.14 + (1 - f) * 0.12));
      leaf.scale.setScalar(0.40);
      plaquePivot.add(leaf);
    }
  });
  const topCrest = new THREE.Mesh(rosetteGeo, brassMat);
  topCrest.position.set(0, 0.515, 0.040);
  topCrest.scale.setScalar(0.76);
  plaquePivot.add(topCrest);

  // 2E. 碑座献花：香槟金镶边雪瓷白雕花小花盆 + 暗褐培土 + 翠绿舒展叶托与立体六瓣雪白百合/北极铃兰（严禁草叶裸钻大理石台面！）
  const lilyPetalGeo = tracker.geo(new THREE.PlaneGeometry(0.052, 0.125, 2, 4));
  const lpPos = lilyPetalGeo.attributes.position;
  for (let i = 0; i < lpPos.count; i++) {
    const px = lpPos.getX(i), py = lpPos.getY(i);
    const t = Math.max(0, Math.min(1, (py + 0.0625) / 0.125));
    const wProf = Math.sin(Math.pow(t, 0.66) * Math.PI) * 1.15;
    lpPos.setXYZ(i, px * wProf, t * 0.125, Math.pow(t, 1.65) * 0.038 - Math.abs(px * wProf) * 0.18);
  }
  lilyPetalGeo.computeVertexNormals();

  const offerLeafGeo = createSculptedLaurelLeafGeo(THREE, tracker, 0.092, 0.27);
  const daintyBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.014, -0.012),
    new THREE.Vector2(0.028, -0.036),
    new THREE.Vector2(0.034, -0.048),
  ], 8));
  const whiteLilyMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf8fbff,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.12,
    roughness: 0.26,
    clearcoat: 0.65,
    side: THREE.DoubleSide,
  }));
  const stamenGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf5c85c,
    emissive: 0xeab308,
    emissiveIntensity: 0.24,
    roughness: 0.42,
  }));
  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2a6640, roughness: 0.72, side: THREE.DoubleSide }));
  const leafBrightMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3e7e50, roughness: 0.68, side: THREE.DoubleSide }));

  // 精致香槟金镶边雪瓷白小花盆几何体与哑光培土材质（稳坐于白石台阶 y=0.22 上，彻底消除大理石穿模长草！）
  const planterPotGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.118, 0.028),
    new THREE.Vector2(0.088, 0.056),
    new THREE.Vector2(0.132, 0.128),
    new THREE.Vector2(0.148, 0.190),
    new THREE.Vector2(0.158, 0.214),
    new THREE.Vector2(0.136, 0.220),
    new THREE.Vector2(0.122, 0.200),
    new THREE.Vector2(0.002, 0.194),
  ], 16));
  const planterFootGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.26, 0.026, 0.26, 0.008);
  const planterRimGoldGeo = tracker.geo(new THREE.TorusGeometry(0.150, 0.011, 8, 20));
  const planterWaistGoldGeo = tracker.geo(new THREE.TorusGeometry(0.112, 0.008, 6, 20));
  const planterSoilGeo = tracker.geo(new THREE.CircleGeometry(0.126, 16));
  planterSoilGeo.rotateX(-Math.PI * 0.5);
  const planterSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2d2118,
    roughness: 0.96,
    metalness: 0.0,
  }));
  const potAoGeo = tracker.geo(new THREE.PlaneGeometry(0.38, 0.38));
  potAoGeo.rotateX(-Math.PI * 0.5);
  const potAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: rootCollarAoTex,
    color: 0x101824,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  [-0.78, 0.78].forEach((ox, potIdx) => {
    const bq = new THREE.Group();
    bq.name = potIdx === 0 ? 'monument_porcelain_planter_L' : 'monument_porcelain_planter_R';
    bq.position.set(ox, 0.22, 0.56);

    // 贴合白石台面的柔和盆底接触 AO + 雪瓷方托 + 雕花雪瓷花盆 + 香槟金双镶边 + 暗褐培土
    const potAo = new THREE.Mesh(potAoGeo, potAoMat);
    potAo.position.y = 0.004;
    const potFoot = new THREE.Mesh(planterFootGeo, marbleShadowMat);
    potFoot.position.y = 0.013;
    potFoot.receiveShadow = true;
    const potBody = new THREE.Mesh(planterPotGeo, marbleMat);
    potBody.position.y = 0.024;
    potBody.castShadow = true;
    potBody.receiveShadow = true;
    const rimGold = new THREE.Mesh(planterRimGoldGeo, goldInlayMat);
    rimGold.rotation.x = Math.PI * 0.5;
    rimGold.position.y = 0.236;
    const waistGold = new THREE.Mesh(planterWaistGoldGeo, goldInlayMat);
    waistGold.rotation.x = Math.PI * 0.5;
    waistGold.position.y = 0.118;
    const potSoil = new THREE.Mesh(planterSoilGeo, planterSoilMat);
    potSoil.position.y = 0.222;
    bq.add(potAo, potFoot, potBody, rimGold, waistGold, potSoil);

    // 所有花叶均自雪瓷花盆内部培土层 (y = 0.215) 优雅生发，绝不穿出大理石台阶或盆壁！
    const soilBaseY = 0.215;
    for (let l = 0; l < 8; l++) {
      const la = (l / 8) * Math.PI * 2 + 0.25;
      const lf = new THREE.Mesh(offerLeafGeo, l % 2 === 0 ? stemMat : leafBrightMat);
      lf.position.set(Math.cos(la) * 0.048, soilBaseY, Math.sin(la) * 0.048);
      lf.rotation.set(0.42 + (l % 2) * 0.16, la, 0);
      bq.add(lf);
    }
    // 3 朵精致立体六瓣白百合（带金色花蕊）
    [
      [0.0, soilBaseY + 0.32, 0.03, 0.22, 0.0, 0.96],
      [-0.09, soilBaseY + 0.25, 0.08, 0.36, -0.45, 0.85],
      [0.09, soilBaseY + 0.26, 0.07, 0.34, 0.52, 0.86],
    ].forEach(([lx, ly, lz, rx, ry, sc]) => {
      const sCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, soilBaseY, 0),
        new THREE.Vector3(lx * 0.52, soilBaseY + (ly - soilBaseY) * 0.55, lz * 0.5),
        new THREE.Vector3(lx, ly, lz)
      );
      bq.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sCurve, 6, 0.006, 5, false)), stemMat));
      const head = new THREE.Group();
      head.position.set(lx, ly, lz);
      head.rotation.set(rx, ry, 0);
      head.scale.setScalar(sc);
      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2;
        const pm = new THREE.Mesh(lilyPetalGeo, whiteLilyMat);
        pm.rotation.y = pa;
        pm.rotation.x = p % 2 === 0 ? 0.62 : 0.46;
        head.add(pm);
      }
      const stCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 6, 6)), stamenGoldMat);
      stCore.position.y = 0.022;
      head.add(stCore);
      bq.add(head);
    });
    // 2 枝娇小拱垂北极铃兰作伴花
    for (const side of [-1, 1]) {
      const bellCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(side * 0.035, soilBaseY, 0.015),
        new THREE.Vector3(side * 0.13, soilBaseY + 0.22, 0.10),
        new THREE.Vector3(side * 0.20, soilBaseY + 0.18, 0.17)
      );
      bq.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bellCurve, 7, 0.0045, 5, false)), stemMat));
      [0.58, 0.78, 0.96].forEach((u) => {
        const pt = bellCurve.getPoint(u);
        const bell = new THREE.Mesh(daintyBellGeo, whiteLilyMat);
        bell.position.copy(pt);
        bq.add(bell);
      });
    }
    plaqueGroup.add(bq);
  });

  // 纪念树柔和点光源（上移至树冠内部，严禁洗白铭牌文字！）
  const treeLight = new THREE.PointLight(0x93c5fd, 0.42, 10, 1.8);
  treeLight.position.set(0, 4.4, -0.1);
  root.add(treeLight);

  const crownHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.10,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crownHalo = new THREE.Sprite(crownHaloMat);
  crownHalo.position.set(0, 5.6, 0.0);
  crownHalo.scale.set(4.2, 3.2, 1);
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

  // 120 枚柔边轻透 3D 樱瓣雨系统（柔羽水滴樱瓣贴图 + 精巧 0.095×0.125 尺幅，彻底告别纯白硬边菱形碎片！）
  const petalCount = 120;
  const petalGeo = tracker.geo(new THREE.PlaneGeometry(0.095, 0.125, 2, 2));
  // 轻微弯曲花瓣弧面
  const pPos = petalGeo.getAttribute('position');
  for (let i = 0; i < pPos.count; i++) {
    const px = pPos.getX(i);
    const py = pPos.getY(i);
    pPos.setZ(i, -(px * px * 2.2 + py * py * 1.2));
  }
  petalGeo.computeVertexNormals();

  const softPetalTex = makeCanvasTex(THREE, tracker, 64, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    const grad = ctx.createRadialGradient(cx, h * 0.46, 3, cx, h * 0.50, w * 0.42);
    grad.addColorStop(0.0, 'rgba(255, 252, 255, 0.94)');
    grad.addColorStop(0.58, 'rgba(255, 240, 248, 0.78)');
    grad.addColorStop(0.88, 'rgba(248, 224, 240, 0.28)');
    grad.addColorStop(1.0, 'rgba(248, 224, 240, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx, h * 0.88);
    ctx.bezierCurveTo(w * 0.14, h * 0.70, w * 0.14, h * 0.24, cx - 5, h * 0.14);
    ctx.quadraticCurveTo(cx, h * 0.22, cx + 5, h * 0.14);
    ctx.bezierCurveTo(w * 0.86, h * 0.24, w * 0.86, h * 0.70, cx, h * 0.88);
    ctx.closePath();
    ctx.fill();
  });
  const petalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: softPetalTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.74,
    alphaTest: 0.03,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalColors = [0xa8d4ff, 0xfbcfe8, 0xfde68a, 0xdbeafe, 0xfda4af];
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

    // 同步方案 A 双生树冠动态太阳方向 SSS、风场高频微颤与祈愿辉光
    twinCanopyUniforms.uTwinTime.value = Number.isFinite(elapsed) ? elapsed : 0;
    twinCanopyUniforms.uTwinWind.value = Number.isFinite(wind) ? wind : 0.3;
    twinCanopyUniforms.uTwinSunFactor.value = Number.isFinite(env.sunFactor) ? env.sunFactor : 0.45;
    twinCanopyUniforms.uTwinDuskFactor.value = Number.isFinite(env.duskFactor) ? env.duskFactor : 0.0;
    twinCanopyUniforms.uTwinNightFactor.value = Number.isFinite(env.nightFactor) ? env.nightFactor : 0.0;
    twinCanopyUniforms.uTwinWishGlow.value = wishNorm;
    if (env.sunDir && Number.isFinite(env.sunDir.x) && Number.isFinite(env.sunDir.y) && Number.isFinite(env.sunDir.z)) {
      const sLen = Math.hypot(env.sunDir.x, env.sunDir.y, env.sunDir.z);
      if (sLen > 1e-5) {
        twinCanopyUniforms.uTwinSunDir.value.set(env.sunDir.x / sLen, env.sunDir.y / sLen, env.sunDir.z / sLen);
      }
    }
    if (env.sunColor && env.sunColor.isColor) {
      twinCanopyUniforms.uTwinSunColor.value.copy(env.sunColor);
    }
    for (let i = 0; i < coreMats.length; i++) {
      const cu = coreMats[i]?.userData?.foliageUniforms;
      if (!cu) continue;
      if (cu.uGfSunDir) cu.uGfSunDir.value.copy(twinCanopyUniforms.uTwinSunDir.value);
      if (cu.uGfSunColor) cu.uGfSunColor.value.copy(twinCanopyUniforms.uTwinSunColor.value);
      if (cu.uGfSunFactor) cu.uGfSunFactor.value = twinCanopyUniforms.uTwinSunFactor.value;
      if (cu.uGfDusk) cu.uGfDusk.value = twinCanopyUniforms.uTwinDuskFactor.value;
      if (cu.uGfNight) cu.uGfNight.value = twinCanopyUniforms.uTwinNightFactor.value;
    }

    // 树干、树冠、铭牌与顶部光晕动态发光（严控上限防过曝烧白）
    leftTrunkMat.emissiveIntensity = 0.04 + (env.nightFactor || 0) * 0.10 + wishNorm * 0.42;
    rightTrunkMat.emissiveIntensity = 0.035 + (env.duskFactor || 0) * 0.08 + wishNorm * 0.38;
    for (let i = 0; i < canopyMats.length; i++) {
      canopyMats[i].emissiveIntensity = Math.min(0.42, 0.04 + (env.nightFactor || 0) * 0.08 + wishNorm * 0.28);
    }
    plaqueFaceMat.emissiveIntensity = 0.04 + env.duskFactor * 0.05 + env.nightFactor * 0.10 + nearBoost * 0.06 + wishNorm * 0.18;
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
 * 9 盏盛放漂浮荷花莲灯系统（多层圆润弧瓣 + 柔光金蕊 + 带脉络缺口薄荷叶，告别折纸大蒜！）
 * ============================================================================ */
function buildFloatingLotusLanterns(THREE, tracker, worldTex, avoidObstacles = null) {
  const group = new THREE.Group();
  const themes = [
    { name: '暖金流萤', core: 0xffd26a, petal: 0xfff5e8, glow: 0xffb84d, waterGlow: 0xffcf6e },
    { name: '翡翠星辉', core: 0x86efac, petal: 0xe8fdf4, glow: 0x5eead4, waterGlow: 0x6ee7b7 },
    { name: '冰蓝月影', core: 0x93c5fd, petal: 0xebf6ff, glow: 0x60a5fa, waterGlow: 0x7dd3fc },
  ];

  // 共享几何体：带脉络缺口天然荷叶 + 饱满圆润碗状荷花花瓣 + 柔光金蕊花心（真实 3D 水面倒影由新版水面引擎接管，彻底移除假白圆盘！）
  const padGeo = createNotchedLilyPadGeo(THREE, tracker, 0.36);
  const padTex = createVeinedLilyPadTex(THREE, tracker);
  const petalGeo = createCurvedLotusPetalGeo(THREE, tracker);
  const petalTex = createLotusPetalTex(THREE, tracker);
  const coreGeo = tracker.geo(new THREE.SphereGeometry(0.068, 10, 8));
  const antherGeo = tracker.geo(new THREE.SphereGeometry(0.016, 6, 5));

  const padMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: padTex,
    color: 0xffffff,
    roughness: 0.68,
    side: THREE.DoubleSide,
  }));
  const petalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    map: petalTex,
    color: 0xfff6f4,
    emissive: 0xffd6b0,
    emissiveIntensity: 0.11,
    roughness: 0.48,
    clearcoat: 0.16,
    side: THREE.DoubleSide,
  }));
  const coreMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe494 }));
  const haloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffcf78,
    transparent: true,
    opacity: 0.06,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const stepAvoid = (avoidObstacles && Array.isArray(avoidObstacles.steppingStones)) ? avoidObstacles.steppingStones : [];
  const boulderAvoid = (avoidObstacles && Array.isArray(avoidObstacles.pondBoulderList)) ? avoidObstacles.pondBoulderList : [];
  const orbitCx = POND_CENTER_X;
  const orbitCz = -0.58;
  const safePosOut = { x: orbitCx, z: orbitCz };
  function clampToSafePondWater(lx, lz) {
    let sx = Math.max(orbitCx - 2.35, Math.min(orbitCx + 2.35, lx));
    let sz = Math.max(-2.18, Math.min(1.12, lz));
    // 迭代将荷花安全拉离全部汀步石与岸岩 >= 0.65m（零穿石！）
    for (let iter = 0; iter < 3; iter++) {
      for (let k = 0; k < stepAvoid.length; k++) {
        const st = stepAvoid[k];
        const minDist = st[2] * 0.62 + 0.36 + 0.65;
        const dx = sx - st[0];
        const dz = sz - st[1];
        const d = Math.hypot(dx, dz);
        if (d < minDist) {
          const push = (minDist - d) + 0.04;
          const ix = orbitCx - st[0];
          const iz = orbitCz - st[1];
          const il = Math.hypot(ix, iz) || 1;
          sx += (d > 0.01 ? dx / d : ix / il) * push;
          sz += (d > 0.01 ? dz / d : iz / il) * push;
        }
      }
      for (let k = 0; k < boulderAvoid.length; k++) {
        const b = boulderAvoid[k];
        const minDist = b.rad + 0.36 + 0.65;
        const dx = sx - b.x;
        const dz = sz - b.z;
        const d = Math.hypot(dx, dz);
        if (d < minDist) {
          const push = (minDist - d) + 0.04;
          const ix = orbitCx - b.x;
          const iz = orbitCz - b.z;
          const il = Math.hypot(ix, iz) || 1;
          sx += (ix / il) * push;
          sz += (iz / il) * push;
        }
      }
      sx = Math.max(orbitCx - 2.35, Math.min(orbitCx + 2.35, sx));
      sz = Math.max(-2.18, Math.min(1.12, sz));
    }
    safePosOut.x = sx;
    safePosOut.z = sz;
    return safePosOut;
  }

  const lotuses = [];
  const count = 9;
  for (let i = 0; i < count; i++) {
    const lGroup = new THREE.Group();
    const pad = new THREE.Mesh(padGeo, padMat);
    lGroup.add(pad);

    // 三层共 18 瓣圆润优雅莲碗状荷花：YXZ 欧拉序 + rotation.y = -ang + PI/2 令宽面正对花心，绕局部 X 轴向四周自然绽放！
    const petalPivots = [];
    const tiers = [
      { n: 8, rad: 0.095, scX: 1.08, scY: 1.02, closed: 0.90, open: 1.24 },
      { n: 6, rad: 0.062, scX: 0.92, scY: 0.88, closed: 0.60, open: 0.92 },
      { n: 4, rad: 0.034, scX: 0.72, scY: 0.70, closed: 0.34, open: 0.58 },
    ];
    for (let layer = 0; layer < tiers.length; layer++) {
      const tr = tiers[layer];
      for (let k = 0; k < tr.n; k++) {
        const ang = (k / tr.n) * Math.PI * 2 + layer * 0.42;
        const pivot = new THREE.Group();
        pivot.position.set(Math.cos(ang) * tr.rad, 0.022 + layer * 0.008, Math.sin(ang) * tr.rad);
        pivot.rotation.order = 'YXZ';
        pivot.rotation.y = -ang + Math.PI * 0.5;
        pivot.rotation.x = tr.closed;
        const pMesh = new THREE.Mesh(petalGeo, petalMat);
        pMesh.scale.set(tr.scX, tr.scY, 1.0);
        pivot.add(pMesh);
        lGroup.add(pivot);
        petalPivots.push({ pivot, closed: tr.closed, open: tr.open });
      }
    }

    // 柔光圆润莲芯 + 8 粒环绕暖金花蕊
    const core = new THREE.Group();
    core.position.y = 0.065;
    const coreDome = new THREE.Mesh(coreGeo, coreMat);
    coreDome.scale.set(1.0, 0.68, 1.0);
    core.add(coreDome);
    for (let s = 0; s < 8; s++) {
      const sa = (s / 8) * Math.PI * 2;
      const anth = new THREE.Mesh(antherGeo, coreMat);
      anth.position.set(Math.cos(sa) * 0.072, 0.035, Math.sin(sa) * 0.072);
      core.add(anth);
    }
    lGroup.add(core);

    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.16;
    halo.scale.set(0.82, 0.82, 1);
    halo.renderOrder = 3;
    lGroup.add(halo);

    // 荷花轨道收拢于清澈池心水域（z ∈ [-2.2, +1.15]，远离全部汀步石与岸岩 >= 0.65m！）
    const baseAng = (i / count) * Math.PI * 2 + 0.35;
    const baseRx = 1.08 + (i % 3) * 0.42;
    const baseRz = 0.84 + ((i + 1) % 3) * 0.28;
    const initPos = clampToSafePondWater(
      orbitCx + Math.cos(baseAng) * baseRx,
      orbitCz + Math.sin(baseAng) * baseRz
    );
    lGroup.position.set(initPos.x, -0.115, initPos.z);
    group.add(lGroup);

    lotuses.push({
      group: lGroup,
      petalPivots,
      core,
      halo,
      baseAng,
      baseRx,
      baseRz,
      speed: 0.14 + (i % 4) * 0.035,
      phase: i * 0.9,
      delay: i * 0.14,
    });
  }

  const pondLight = new THREE.PointLight(0xffcf6e, 0.32, 12, 1.6);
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

    const ck = 1 - Math.exp(-dt * 3.8);
    coreMat.color.lerp(targetCore, ck);
    petalMat.color.lerp(targetPetal, ck);
    petalMat.emissive.lerp(targetGlow, ck);
    haloMat.color.lerp(targetGlow, ck);
    pondLight.color.lerp(targetGlow, ck);

    const nightBoost = 0.60 + env.duskFactor * 0.40 + env.nightFactor * 0.72;
    const pulse = 0.94 + 0.06 * Math.sin(elapsed * 3.2);
    petalMat.emissiveIntensity = Math.min(1.38, (0.10 + bloomProgress * 0.95) * nightBoost * pulse);
    haloMat.opacity = (0.05 + bloomProgress * 0.34) * Math.min(1.15, nightBoost) * pulse;
    pondLight.intensity = (0.24 + bloomProgress * 2.2) * nightBoost * pulse;

    for (let i = 0; i < lotuses.length; i++) {
      const lt = lotuses[i];
      const localOpen = Math.max(0, Math.min(1, bloomProgress * 1.45 - lt.delay * 0.35));
      for (const pp of lt.petalPivots) {
        pp.pivot.rotation.x = pp.closed + (pp.open - pp.closed) * localOpen;
      }
      lt.core.scale.setScalar(0.82 + localOpen * 0.34);
      lt.core.rotation.y = elapsed * 0.8 + lt.phase;
      lt.halo.scale.setScalar(0.65 + localOpen * 0.72);

      const driftRate = 0.030 + localOpen * lt.speed;
      const ang = lt.baseAng + elapsed * driftRate;
      const spiral = 1.0 + Math.sin(elapsed * 0.45 + lt.phase) * (0.04 + localOpen * 0.06);
      const rawX = orbitCx + Math.cos(ang) * lt.baseRx * spiral;
      const rawZ = orbitCz + Math.sin(ang) * lt.baseRz * spiral;
      const safeP = clampToSafePondWater(rawX, rawZ);
      const bob = Math.sin(elapsed * 2.0 + lt.phase) * 0.018;

      lt.group.position.set(safeP.x, -0.115 + bob, safeP.z);
      lt.group.rotation.y = -ang + Math.sin(elapsed * 0.9 + lt.phase) * 0.18;
    }
  }

  return {
    group,
    lotuses,
    interact,
    getProgress: () => bloomProgress,
    getTheme: () => themes[themeIdx],
    getGlowColor: () => haloMat.color,
    update,
  };
}

/* ============================================================================
 * 三个连通出口的专属建筑地标构建
 * ============================================================================ */
function buildPortalLandmarks(THREE, tracker, worldTex, H) {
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

    // 悬垂北极铃兰冷光灯珠（配垂直细铜链、拱框锚钉与铜制钟盖精准锚接拱圈，零悬空）
    const bellMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    const bellChainMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9b563,
      roughness: 0.30,
      metalness: 0.86,
    }));
    const bellCapGeo = tracker.geo(new THREE.ConeGeometry(0.046, 0.036, 8));
    const bellAnchorPinGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.095, 6));
    for (let i = -2; i <= 2; i++) {
      const a = Math.PI * 0.5 + i * 0.38;
      const ox = Math.cos(a) * 1.06;
      const oy = 3.0 + Math.sin(a) * 1.06 - 0.12;
      const oz = 0.08;
      const anchorY = 3.0 + Math.sqrt(Math.max(0.01, 1.18 * 1.18 - ox * ox));
      const chainBottomY = oy + 0.062;
      const chainLen = Math.max(0.04, anchorY - chainBottomY);
      const anchorPin = new THREE.Mesh(bellAnchorPinGeo, bellChainMat);
      anchorPin.rotation.x = Math.PI * 0.5;
      anchorPin.position.set(ox, anchorY, 0.042);
      const chain = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, chainLen, 6)),
        bellChainMat
      );
      chain.position.set(ox, (anchorY + chainBottomY) * 0.5, oz);
      const bellCap = new THREE.Mesh(bellCapGeo, bellChainMat);
      bellCap.position.set(ox, oy + 0.072, oz);
      const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 8, 8)), bellMat);
      orb.position.set(ox, oy, oz);
      arch.add(anchorPin, chain, bellCap, orb);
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

  // 2. 最左前方：通往阿斯拉学院训练场的石柱旗门（x: -17.2, z: 1.5，全石木挂 PBR 法线）
  {
    const gate = new THREE.Group();
    gate.position.set(-17.85, 0, 1.5);
    gate.rotation.y = Math.PI * 0.5;

    const gateMarble = resolveCarvedMarbleSuite(THREE, tracker, worldTex, 2, 2);
    const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8f0f9,
      ...(gateMarble.map ? { map: gateMarble.map } : {}),
      ...(gateMarble.normalMap ? { normalMap: gateMarble.normalMap, normalScale: new THREE.Vector2(0.42, 0.42) } : {}),
      ...(gateMarble.roughnessMap ? { roughnessMap: gateMarble.roughnessMap } : {}),
      roughness: 0.52,
      metalness: 0.05,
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
    const heraldicBanners = [];

    [-1.28, 1.28].forEach((ox) => {
      const plinth = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.64, 0.30, 0.64, 0.03), stoneMat);
      plinth.position.set(ox, 0.15, 0);
      const pier = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.48, 2.55, 0.48, 0.035), stoneMat);
      pier.position.set(ox, 1.48, 0);
      pier.castShadow = true;
      const cap = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.66, 0.20, 0.66, 0.03), stoneMat);
      cap.position.set(ox, 2.84, 0);
      let banner;
      if (typeof H.createHeraldicBannerMesh === 'function') {
        banner = H.createHeraldicBannerMesh(tracker, {
          textureKey: 'banner_asra_grand',
          width: 0.44,
          height: 1.28,
          hemStyle: 'pointed',
          pleats: 3,
          foldDepth: 0.030,
          withRod: true,
          withFringe: true,
          withBrackets: true,
          anchor: 'center',
        });
        banner.position.set(ox, 1.85, 0.30);
        heraldicBanners.push(banner);
      } else {
        banner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.42, 1.25)), bannerMat);
        banner.position.set(ox, 1.85, 0.27);
      }
      gate.add(plinth, pier, cap, banner);
    });
    const beam = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 3.32, 0.26, 0.30, 0.03), woodMat);
    beam.position.set(0, 3.06, 0);
    gate.add(beam);
    g.userData.heraldicBanners = heraldicBanners;
    g.add(gate);
  }

  // 3. 最右侧：通向学院图书馆后园的精雕倒角哥特石砌尖拱门（x: 17.2, z: 0.3）
  {
    const libArch = new THREE.Group();
    libArch.position.set(17.9, 0, 0.3);
    libArch.rotation.y = -Math.PI * 0.5;

    const archMarble = resolveCarvedMarbleSuite(THREE, tracker, worldTex, 2, 2);
    const stoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf1f7fe,
      ...(archMarble.map ? { map: archMarble.map } : {}),
      ...(archMarble.normalMap ? { normalMap: archMarble.normalMap, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
      ...(archMarble.roughnessMap ? { roughnessMap: archMarble.roughnessMap } : {}),
      roughness: 0.44,
      metalness: 0.06,
    }));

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

    // 迁移拱门爬藤常春藤至 3A 体积花叶簇（彻底移除旧平直交叉纸片！）
    [[-1.35, 3.45, 0.38], [-0.92, 4.42, 0.34], [1.22, 3.72, 0.36], [1.45, 2.55, 0.38]].forEach(([ix, iy, iz], idx) => {
      const ivyCluster = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: 'ivy',
        width: 0.78,
        height: 0.72,
        depth: 0.54,
        layers: 4,
        seed: 801 + idx * 17,
        color: 0xdff6da,
        swayAmp: 0.025,
        withShadow: false,
      });
      ivyCluster.position.set(ix, iy, iz);
      ivyCluster.rotation.y = idx * 0.5;
      libArch.add(ivyCluster);
    });

    // 拱心石下垂锻铁灯框 + 垂直吊杆（锚定拱心石底面 y = 4.50，彻底消除裸球悬空 25cm）
    const archLampIronMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x202c3e,
      roughness: 0.38,
      metalness: 0.84,
    }));
    const archLampBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcb45c,
      roughness: 0.28,
      metalness: 0.88,
    }));
    const lampRosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.085, 0.048, 8)), archLampIronMat);
    lampRosette.position.set(0, 4.50, 0.25);
    const lampRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.19, 8)), archLampIronMat);
    lampRod.position.set(0, 4.44, 0.25);
    const lampTopRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.024, 0.007, 6, 10)), archLampBrassMat);
    lampTopRing.position.set(0, 4.43, 0.25);
    const lampHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.12, 6)), archLampIronMat);
    lampHood.position.set(0, 4.37, 0.25);
    const lampRibGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.25, 5));
    for (let r = 0; r < 4; r++) {
      const ra = (r / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.Mesh(lampRibGeo, archLampIronMat);
      rib.position.set(Math.cos(ra) * 0.135, 4.245, 0.25 + Math.sin(ra) * 0.135);
      libArch.add(rib);
    }
    const lampBotRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.135, 0.011, 6, 12)), archLampBrassMat);
    lampBotRing.rotation.x = Math.PI * 0.5;
    lampBotRing.position.set(0, 4.13, 0.25);
    const lampFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.068, 6)), archLampBrassMat);
    lampFinial.rotation.x = Math.PI;
    lampFinial.position.set(0, 4.095, 0.25);
    const lampMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffc864,
      emissiveIntensity: 0.65,
      roughness: 0.22,
    }));
    const lamp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.115, 10, 10)), lampMat);
    lamp.position.set(0, 4.25, 0.25);
    const halo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffcf7d,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    halo.position.set(0, 4.25, 0.25);
    halo.scale.set(1.32, 1.32, 1);
    libArch.add(lampRosette, lampRod, lampTopRing, lampHood, lampBotRing, lampFinial, lamp, halo);

    g.add(libArch);
  }

  return g;
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = createRng(135791);

  /* --------------------------------------------------------------------------
   * 阶段一【精制】：起伏森林草地地形、蜿蜒苔藓青石小径、林池与深木弧形桥、连通出口
   * -------------------------------------------------------------------------- */

  // 1. 平滑延展的起伏林地草坪（延展至 z = -42 彻底消灭 z = -18 直尺硬截断！并自定义柔和空气透视雾彻底屏蔽 0xc88a7d 红褐土雾！）
  const groundTex = createForestGroundTex(THREE, tracker);
  let groundNorm = null;
  if (worldTex && typeof worldTex.createNormalFromCanvas === 'function' && groundTex?.image) {
    try {
      const nTex = worldTex.createNormalFromCanvas(groundTex.image, 1.45, { repeat: true, rx: 14, ry: 12 });
      if (nTex) groundNorm = tracker.tex(nTex);
    } catch (_) {
      groundNorm = null;
    }
  }
  if (!groundNorm) {
    groundNorm = resolvePbrNormal(THREE, tracker, worldTex, null, 'plaster', 14, 12);
  }
  const groundGeo = tracker.geo(new THREE.PlaneGeometry(112, 66, 96, 64));
  groundGeo.rotateX(-Math.PI * 0.5);
  groundGeo.translate(0, 0, -9.0); // 覆盖 z ∈ [-42, +24], x ∈ [-56, +56]
  const gPos = groundGeo.getAttribute('position');
  const gColors = new Float32Array(gPos.count * 3);
  const gNearMossCol = new THREE.Color(0xbce8be);
  const gShadeMossCol = new THREE.Color(0x90c69a);
  const gFrostSageCol = new THREE.Color(0x9ac0b4);
  const gFarSnowMistCol = new THREE.Color(0xdfe2ef);
  const gWetBankCol = new THREE.Color(0x557b66);
  const gPondBedCol = new THREE.Color(0x284e54);
  const gTmpCol = new THREE.Color();
  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i);
    const z = gPos.getZ(i);
    let y = 0;
    const pz = pathCenterZ(x);
    const pathDist = Math.abs(z - pz);
    const pField = pondShoreField(x, z, 0);
    if (pField < 1.12) {
      // 平滑连续坡降入池（彻底取代二值硬切，杜绝粗网格在南岸露出蓝色直角草皮切缝！）
      const rimT = Math.max(0, Math.min(1, (1.12 - pField) / 0.42));
      const smoothRim = rimT * rimT * (3 - 2 * rimT);
      const d = Math.hypot((x - POND_CENTER_X) / 4.1, (z + 0.75) / 4.0);
      const bedY = -0.68 * Math.max(0.24, 1 - d * 0.65);
      y = bedY * smoothRim;
      gTmpCol.copy(gNearMossCol).lerp(gWetBankCol, Math.min(1, smoothRim * 1.4)).lerp(gPondBedCol, Math.max(0, (smoothRim - 0.35) / 0.65));
    } else if (z < -6.2) {
      y = sampleBackSlopeY(x, z);
      const farT = Math.min(1, (-6.2 - z) / 14.5);
      const canopyShade = 0.5 + 0.5 * Math.sin(x * 0.30 + z * 0.24);
      gTmpCol.copy(gNearMossCol).lerp(gShadeMossCol, 0.24 + canopyShade * 0.22);
      gTmpCol.lerp(gFrostSageCol, Math.min(1, farT * 1.15) * 0.55);
      gTmpCol.lerp(gFarSnowMistCol, Math.pow(farT, 1.05) * 0.84);
    } else if (z > 4.2) {
      y = (z - 4.2) * 0.08;
      gTmpCol.copy(gNearMossCol).lerp(gShadeMossCol, 0.20);
    } else {
      const edgeFactor = Math.min(1, Math.max(0, (pathDist - 1.3) / 2.2));
      y = (Math.sin(x * 0.28) * Math.cos(z * 0.45) * 0.06) * edgeFactor;
      const patch = 0.5 + 0.5 * Math.sin(x * 0.32) * Math.cos(z * 0.42);
      gTmpCol.copy(gNearMossCol).lerp(gShadeMossCol, patch * 0.30);
    }
    gPos.setY(i, y);
    gColors[i * 3] = gTmpCol.r;
    gColors[i * 3 + 1] = gTmpCol.g;
    gColors[i * 3 + 2] = gTmpCol.b;
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(gColors, 3));
  groundGeo.computeVertexNormals();

  // 自定义柔和草坡远景雾色与延后淡出带（保证 z = -10..-16 全部实景草坡 alpha = 1.0，彻底根治后排树干浮空平切！）
  const groundFogUniforms = {
    uGroundFogCol: { value: new THREE.Color(0xe6d4e8) },
    uGroundFogDensity: { value: 0.020 },
  };
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: groundTex,
    ...(groundNorm ? { normalMap: groundNorm, normalScale: new THREE.Vector2(0.50, 0.50) } : {}),
    vertexColors: true,
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.02,
    transparent: true,
    depthWrite: true,
    fog: false,
  }));
  groundMat.customProgramCacheKey = () => 'memorial_ground_horizon_blend_v5';
  groundMat.onBeforeCompile = (shader) => {
    shader.uniforms.uGroundFogCol = groundFogUniforms.uGroundFogCol;
    shader.uniforms.uGroundFogDensity = groundFogUniforms.uGroundFogDensity;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vGroundViewDist;\nvarying vec3 vGroundWorldPos;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vGroundViewDist = -mvPosition.z;
        vGroundWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 uGroundFogCol;\nuniform float uGroundFogDensity;\nvarying float vGroundViewDist;\nvarying vec3 vGroundWorldPos;'
      )
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        // 提前平滑起雾（smoothstep 10.0..22.5）消融前绿后雪硬切，同时延后透明淡出至 18.5..31.0 保后排树根 100% 实心承托！
        float wavyNegZ = -vGroundWorldPos.z + sin(vGroundWorldPos.x * 0.14) * 1.45 + cos(vGroundWorldPos.x * 0.27 + 0.8) * 0.85;
        float horizonRamp = smoothstep(10.0, 22.5, wavyNegZ);
        float gfD = max(0.0, vGroundViewDist - 11.0);
        float expFog = 1.0 - exp(-gfD * gfD * uGroundFogDensity * uGroundFogDensity);
        float blendAmt = clamp(max(expFog * 0.88, horizonRamp), 0.0, 1.0);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uGroundFogCol, blendAmt);
        float edgeAlpha = 1.0 - smoothstep(18.5, 31.0, wavyNegZ);
        if (edgeAlpha < 0.005) discard;
        gl_FragColor.a = edgeAlpha;`
      );
  };
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = true;
  groundMesh.renderOrder = -9;
  group.add(groundMesh);

  // 2. 贴地高对比自然青石板小径（像素级高度场 Sobel 法线 + 哑光颗粒 roughnessMap 0.74–0.92 + 单板 ±10% 随机明暗差）+ 索引式平滑着色青苔溪岩
  const cobble = worldTex.wetCobble();
  const cobbleNorm = resolvePbrNormal(THREE, tracker, worldTex, cobble?.map, 'cobble', 2, 2);
  const ashlarNormM = resolvePbrNormal(THREE, tracker, worldTex, null, 'ashlar', 2, 2);
  const ashlarRoughM = resolvePbrRough(THREE, tracker, worldTex, null, 'ashlar', 2, 2);
  const woodNormM = resolvePbrNormal(THREE, tracker, worldTex, null, 'walnut', 2, 2);
  const woodRoughM = resolvePbrRough(THREE, tracker, worldTex, null, 'walnut', 2, 2);
  const flagstoneSuite = createNaturalFlagstoneSuite(THREE, tracker);
  const boulderTex = createMossyBoulderTex(THREE, tracker);
  const activeFlagstoneNorm = flagstoneSuite.normalMap || cobbleNorm;
  const flagstoneBaseRough = flagstoneSuite.roughnessMap ? 1.0 : 0.84;

  const cobbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(flagstoneSuite.map ? { map: flagstoneSuite.map } : {}),
    ...(activeFlagstoneNorm ? { normalMap: activeFlagstoneNorm, normalScale: new THREE.Vector2(1.24, 1.24) } : {}),
    ...(flagstoneSuite.roughnessMap ? { roughnessMap: flagstoneSuite.roughnessMap } : {}),
    color: 0xe6edf2,
    roughness: flagstoneBaseRough,
    metalness: 0.015,
    envMapIntensity: 0.26,
  }));
  const slabGeoA = createOrganicFlagstoneGeo(THREE, tracker, 0);
  const slabGeoB = createOrganicFlagstoneGeo(THREE, tracker, 1);
  const mossRockGeo = createSmoothRiverBoulderGeo(THREE, tracker, 1.4, 'ledge');
  const mossRockGeoB = createSmoothRiverBoulderGeo(THREE, tracker, 3.7, 'outcrop');
  const mossRockGeoC = createSmoothRiverBoulderGeo(THREE, tracker, 6.2, 'cobble');
  // 从无极点花岗岩碎晶贴图生成克制细腻法线，normalScale 0.45–0.52 + roughness 0.90–0.92 彻底消灭紫灰油光橡皮泥感！
  let boulderNormM = null;
  if (worldTex && typeof worldTex.createNormalFromCanvas === 'function' && boulderTex?.image) {
    try {
      const bn = worldTex.createNormalFromCanvas(boulderTex.image, 1.15, { repeat: true, rx: 1, ry: 1 });
      if (bn) boulderNormM = tracker.tex(bn);
    } catch (_) {
      boulderNormM = null;
    }
  }
  const activeRockNorm = boulderNormM || ashlarNormM || cobbleNorm;
  const mossRockMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: boulderTex,
    color: 0xffffff,
    ...(activeRockNorm ? { normalMap: activeRockNorm, normalScale: new THREE.Vector2(0.70, 0.70) } : {}),
    roughness: 0.94,
    metalness: 0.01,
  }));

  const pathBedPts = [];
  for (let px = -14.2; px <= 17.5; px += 1.2) {
    if (px > POND_CENTER_X - 3.3 && px < POND_CENTER_X + 3.3) continue;
    pathBedPts.push([px, pathCenterZ(px)]);
  }
  const pebbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: boulderTex,
    color: 0xffffff,
    ...(activeRockNorm ? { normalMap: activeRockNorm, normalScale: new THREE.Vector2(0.68, 0.68) } : {}),
    roughness: 0.95,
    metalness: 0.01,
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
      // 顶面精准落于 y ≈ 0.0095–0.0114：清晰浮出草地且严格低于引擎雨天动态水洼 y = 0.012，雨天水洼自然漫映石径、绝不遮盖主角靴影！
      dummy.position.set(sp.x, -0.005, sp.z);
      dummy.rotation.set(0, sp.rot, 0);
      dummy.scale.set(sp.sx, 1, sp.sz);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      // 单块石板 ±10% 随机明暗微差 + 微妙冷青/暖灰石韵抖动，彻底消除千石一面
      const shade = 0.90 * (0.90 + rng() * 0.20);
      const temp = (rng() - 0.5) * 0.06;
      tmpCol.setRGB(
        Math.min(1.0, shade * (0.93 + temp)),
        Math.min(1.0, shade * 0.97),
        Math.min(1.0, shade * (1.01 - temp))
      );
      inst.setColorAt(i, tmpCol);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    group.add(inst);
  });

  // 5 块天然温润青石「汀步石」坐标前置定义，供 isRockBlocked、水池汀步石与荷花避让三处唯一事实源共享！
  const steppingStones = [
    [POND_CENTER_X - 2.45, 1.68, 0.92],
    [POND_CENTER_X - 1.3, 2.05, 1.02],
    [POND_CENTER_X - 0.1, 2.28, 0.96],
    [POND_CENTER_X + 1.12, 2.12, 0.98],
    [POND_CENTER_X + 2.25, 1.72, 0.88],
  ];

  // 路缘与溪岸多阶岩层青苔叠石（严格避让全部新坐标石灯柱、铸铁灯、桥墩、桥头踏步、供奉钵与 5 块汀步石！）
  const rockAvoidLanterns = [
    [-14.4, -2.0], [-10.55, 2.55], [-7.25, -1.85], [-5.45, 2.75],
    [3.35, -1.65], [2.45, 2.68], [11.8, -1.8], [14.8, 1.8],
    [3.15, -3.65],
  ];
  const rockAvoidBridgePiers = [
    [4.05, -1.24], [4.05, 1.24], [10.15, -1.24], [10.15, 1.24],
    [3.92, 0.0], [10.28, 0.0],
  ];
  function isRockBlocked(rx, rz, stepPad = 0.62) {
    for (let k = 0; k < rockAvoidLanterns.length; k++) {
      if (Math.hypot(rx - rockAvoidLanterns[k][0], rz - rockAvoidLanterns[k][1]) < 1.22) return true;
    }
    for (let k = 0; k < rockAvoidBridgePiers.length; k++) {
      if (Math.hypot(rx - rockAvoidBridgePiers[k][0], rz - rockAvoidBridgePiers[k][1]) < 1.28) return true;
    }
    for (let k = 0; k < steppingStones.length; k++) {
      const ss = steppingStones[k];
      if (Math.hypot(rx - ss[0], rz - ss[1]) < ss[2] * 0.58 + stepPad) return true;
    }
    if (Math.abs(rz) < 1.65 && ((rx > 3.15 && rx < 4.95) || (rx > 9.25 && rx < 11.05))) return true;
    if (Math.hypot(rx + 4.15, rz - 2.30) < 1.25) return true;
    return false;
  }

  // 预定义供奉钵周边与 3 处林下界石簇岩石数据（与所有草丛、林蕨、芦苇共用唯一岩石碰撞源，确保 0 穿石！）
  const vesselCenter = [-4.15, 2.30];
  const vesselRockDefs = [
    [-0.64, 0.01, 0.30, 0.62],
    [0.62, 0.00, 0.34, 0.54],
    [0.18, 0.00, -0.60, 0.56],
  ];
  const boundaryClusterDefs = [
    {
      mx: -5.35, mz: -1.65, withWreath: true,
      rocks: [
        [0.0, 0.02, 0.0, 0.72],
        [0.34, 0.00, 0.16, 0.52],
        [-0.28, 0.00, -0.18, 0.48],
      ],
    },
    {
      mx: 4.25, mz: -2.85, withWreath: false,
      rocks: [
        [0.0, 0.02, 0.0, 0.72],
        [0.34, 0.00, 0.16, 0.52],
        [-0.28, 0.00, -0.18, 0.48],
      ],
    },
    {
      mx: 13.2, mz: -2.45, withWreath: false,
      rocks: [
        [0.0, 0.02, 0.0, 0.72],
        [0.34, 0.00, 0.16, 0.52],
        [-0.28, 0.00, -0.18, 0.48],
      ],
    },
  ];

  const edgeRocksA = [];
  const edgeRocksB = [];
  const pathEdgeRocksC = [];
  const pondBankRocksC = [];
  const pondBoulderList = [];
  const allRockObstacles = [];
  const pushRockObstacle = (rx, rz, sx, sz) => {
    // 精确包络半径（IcosahedronGeometry(0.32,3) 经雕面外延约 0.43 * max(sx,sz)，保守取 0.44 杜绝任何叶片穿石！）
    allRockObstacles.push({ x: rx, z: rz, rad: Math.max(sx, sz) * 0.44 });
  };

  // 将 5 块汀步石、供奉钵石组与 3 处界石簇预先登记进统一碰撞源
  steppingStones.forEach(([sx, sz, sc]) => {
    allRockObstacles.push({ x: sx, z: sz, rad: sc * 0.64 });
  });
  vesselRockDefs.forEach(([bx, , bz, sc]) => {
    pushRockObstacle(vesselCenter[0] + bx, vesselCenter[1] + bz, sc * 1.22, sc * 1.06);
  });
  boundaryClusterDefs.forEach((cl) => {
    cl.rocks.forEach(([ox, , oz, sc]) => {
      pushRockObstacle(cl.mx + ox, cl.mz + oz, sc * 1.28, sc * 1.08);
    });
  });

  for (let x = -16.0; x <= 16.0; x += 1.65) {
    if (x > POND_CENTER_X - 4.1 && x < POND_CENTER_X + 4.1) continue;
    const pz = pathCenterZ(x);
    const rxN = x + (rng() - 0.5) * 0.55;
    const rzN = pz - 1.28 - rng() * 0.42;
    if (!isRockBlocked(rxN, rzN) && rng() > 0.25) {
      const rkN = { x: rxN, y: 0.01, z: rzN, sx: 0.55 + rng() * 0.55, sy: 0.34 + rng() * 0.32, sz: 0.48 + rng() * 0.45 };
      pathEdgeRocksC.push(rkN);
      pushRockObstacle(rkN.x, rkN.z, rkN.sx, rkN.sz);
    }
    const rxS = x + (rng() - 0.5) * 0.55;
    const rzS = pz + 1.26 + rng() * 0.42;
    if (!isRockBlocked(rxS, rzS) && rng() > 0.25) {
      const rkS = { x: rxS, y: 0.01, z: rzS, sx: 0.52 + rng() * 0.48, sy: 0.32 + rng() * 0.30, sz: 0.46 + rng() * 0.44 };
      pathEdgeRocksC.push(rkS);
      pushRockObstacle(rkS.x, rkS.z, rkS.sx, rkS.sz);
    }
  }
  // 错落有致的林池水岸阶台花岗岩群（主岩台 + 较高棱岩 + 低矮半浸水溪卵石，打破等距圆枕链！）
  const bankSlotCount = 46;
  for (let i = 0; i < bankSlotCount; i++) {
    const jitterAng = (rng() - 0.5) * 0.095;
    const ang = (i / bankSlotCount) * Math.PI * 2 + jitterAng;
    const rx = 4.25 + Math.sin(ang * 3 + 0.4) * 0.52 + (rng() - 0.5) * 0.42;
    const rz = 4.18 + Math.cos(ang * 2 - 0.3) * 0.42 + (rng() - 0.5) * 0.34;
    const px = POND_CENTER_X + Math.cos(ang) * rx;
    const pz = -0.78 + Math.sin(ang) * rz;
    if (isRockBlocked(px, pz)) continue;

    // 约 20% 处自然留白成浅苔泥岸，再在拐角处叠加高矮主石
    if (i % 5 === 2 && rng() > 0.45) continue;

    const isAnchorRock = (i % 4 === 0);
    const baseSc = isAnchorRock ? (1.22 + rng() * 0.72) : (0.72 + rng() * 0.68);
    const rk = {
      x: px,
      y: isAnchorRock ? (-0.02 + rng() * 0.14) : (-0.07 + rng() * 0.09),
      z: pz,
      sx: baseSc * (1.15 + rng() * 0.42),
      sy: baseSc * (isAnchorRock ? (0.72 + rng() * 0.42) : (0.44 + rng() * 0.34)),
      sz: baseSc * (0.94 + rng() * 0.38),
    };
    if (isAnchorRock) edgeRocksB.push(rk);
    else if (i % 2 === 0) edgeRocksA.push(rk);
    else pondBankRocksC.push(rk);
    pondBoulderList.push({ x: rk.x, z: rk.z, rad: Math.max(rk.sx, rk.sz) * 0.44 });
    pushRockObstacle(rk.x, rk.z, rk.sx, rk.sz);

    // 主岩身旁嵌套 1–2 块低矮溪卵石形成自然石组
    if (isAnchorRock || i % 3 === 0) {
      const subAng = ang + (rng() > 0.5 ? 0.25 : -0.25);
      const subX = px + Math.cos(subAng) * (0.38 + rng() * 0.32);
      const subZ = pz + Math.sin(subAng) * (0.36 + rng() * 0.30);
      if (!isRockBlocked(subX, subZ)) {
        const subSc = 0.42 + rng() * 0.42;
        const subRk = {
          x: subX,
          y: -0.09 + rng() * 0.06,
          z: subZ,
          sx: subSc * (1.20 + rng() * 0.30),
          sy: subSc * (0.42 + rng() * 0.26),
          sz: subSc * (1.02 + rng() * 0.28),
        };
        pondBankRocksC.push(subRk);
        pondBoulderList.push({ x: subRk.x, z: subRk.z, rad: Math.max(subRk.sx, subRk.sz) * 0.44 });
        pushRockObstacle(subRk.x, subRk.z, subRk.sx, subRk.sz);
      }
    }
  }

  // 南岸草岸 (z = 2.65..3.52) 高低错落花岗岩驳石与半埋湿卵石（放宽至 stepPad=0.20 精准补齐第 3–4 汀步石南侧，彻底封死蓝色直角切缝！）
  const southRevetmentSpecs = [
    // 左南弯驳岸
    [POND_CENTER_X - 3.45, 2.56, 0.92, 'A'], [POND_CENTER_X - 2.95, 2.86, 0.84, 'B'],
    [POND_CENTER_X - 2.32, 3.08, 0.78, 'C'], [POND_CENTER_X - 1.78, 3.22, 0.88, 'A'],
    [POND_CENTER_X - 1.18, 3.28, 0.76, 'C'], [POND_CENTER_X - 0.62, 3.34, 0.84, 'A'],
    // 中南及第 3–4 块汀步石正南侧密实错落花岗岩驳岸（x ≈ POND_CENTER_X + 0..+2.5, z ≈ 3.08..3.50）
    [POND_CENTER_X - 0.08, 3.36, 0.90, 'B'], [POND_CENTER_X + 0.42, 3.34, 0.78, 'C'],
    [POND_CENTER_X + 0.88, 3.30, 0.96, 'A'], [POND_CENTER_X + 1.38, 3.26, 0.84, 'B'],
    [POND_CENTER_X + 1.88, 3.16, 0.92, 'A'], [POND_CENTER_X + 2.38, 3.02, 0.86, 'C'],
    [POND_CENTER_X + 2.86, 2.84, 0.90, 'B'], [POND_CENTER_X + 3.34, 2.58, 0.82, 'A'],
    [POND_CENTER_X + 3.66, 2.24, 0.74, 'C'],
    // 内侧半浸水低矮错落垫石（严丝合缝咬合主驳石间隙，彻底封死水草缝！）
    [POND_CENTER_X - 2.60, 2.96, 0.56, 'C'], [POND_CENTER_X - 1.46, 3.16, 0.58, 'C'],
    [POND_CENTER_X - 0.34, 3.22, 0.62, 'C'], [POND_CENTER_X + 0.16, 3.20, 0.60, 'C'],
    [POND_CENTER_X + 0.66, 3.18, 0.64, 'C'], [POND_CENTER_X + 1.16, 3.14, 0.62, 'C'],
    [POND_CENTER_X + 1.66, 3.06, 0.64, 'C'], [POND_CENTER_X + 2.15, 2.94, 0.58, 'C'],
    [POND_CENTER_X + 2.62, 2.78, 0.58, 'C'], [POND_CENTER_X + 3.12, 2.68, 0.56, 'C'],
  ];
  southRevetmentSpecs.forEach(([sx, sz, sc, kind]) => {
    if (isRockBlocked(sx, sz, 0.20)) return;
    const isTall = kind === 'B';
    const isMid = kind === 'A';
    const cob = {
      x: sx,
      y: isTall ? (-0.015 + rng() * 0.05) : isMid ? (-0.045 + rng() * 0.04) : (-0.075 + rng() * 0.04),
      z: sz,
      sx: sc * (1.22 + rng() * 0.26),
      sy: sc * (isTall ? (0.64 + rng() * 0.22) : isMid ? (0.50 + rng() * 0.18) : (0.38 + rng() * 0.18)),
      sz: sc * (0.98 + rng() * 0.24),
    };
    if (kind === 'B') edgeRocksB.push(cob);
    else if (kind === 'A') edgeRocksA.push(cob);
    else pondBankRocksC.push(cob);
    pondBoulderList.push({ x: cob.x, z: cob.z, rad: Math.max(cob.sx, cob.sz) * 0.44 });
    pushRockObstacle(cob.x, cob.z, cob.sx, cob.sz);
  });

  // 统一全场景岩石碰撞排斥检测（硬性满足 dist >= rockRadius + pad，pad 默认 0.25m）
  function hitsAnyRock(x, z, pad = 0.25) {
    for (let k = 0; k < allRockObstacles.length; k++) {
      const r = allRockObstacles[k];
      if (Math.hypot(x - r.x, z - r.z) < r.rad + pad) return true;
    }
    return false;
  }

  // 林池环岸与南岸驳石专属材质：提升粗糙度至 0.95–0.96 与强劲法线深度，强化粗砺天然花岗岩棱角质感！
  const pondBankRockMat = H.applyWetShoreShader(tracker.mat(new THREE.MeshStandardMaterial({
    map: boulderTex,
    color: 0xffffff,
    ...(activeRockNorm ? { normalMap: activeRockNorm, normalScale: new THREE.Vector2(0.74, 0.74) } : {}),
    roughness: 0.95,
    metalness: 0.01,
  })), { waterY: -0.14 });
  const pondBankPebbleMat = H.applyWetShoreShader(tracker.mat(new THREE.MeshStandardMaterial({
    map: boulderTex,
    color: 0xffffff,
    ...(activeRockNorm ? { normalMap: activeRockNorm, normalScale: new THREE.Vector2(0.70, 0.70) } : {}),
    roughness: 0.96,
    metalness: 0.01,
  })), { waterY: -0.14 });

  // 南岸浅水湿润细砾与小溪卵石（60 枚半浸水自然湿砾，挂接物理湿岸着色器平滑密封南岸池水与草坡！）
  const wetGravelMat = H.applyWetShoreShader(tracker.mat(new THREE.MeshStandardMaterial({
    map: boulderTex,
    color: 0x9aaab2,
    ...(activeRockNorm ? { normalMap: activeRockNorm, normalScale: new THREE.Vector2(0.56, 0.56) } : {}),
    roughness: 0.76,
    metalness: 0.02,
  })), { waterY: -0.14 });
  const wetGravelList = [];
  for (let g = 0; g < 60; g++) {
    const f = g / 59;
    const gx = POND_CENTER_X - 3.55 + f * 7.20 + (rng() - 0.5) * 0.24;
    const arcZ = 2.62 + Math.sin(f * Math.PI) * 0.72 + (rng() - 0.5) * 0.26;
    if (isRockBlocked(gx, arcZ, 0.18)) continue;
    wetGravelList.push({
      x: gx,
      y: -0.095 + rng() * 0.060,
      z: arcZ,
      sx: 0.18 + rng() * 0.24,
      sy: 0.08 + rng() * 0.11,
      sz: 0.15 + rng() * 0.22,
    });
  }
  if (wetGravelList.length > 0) {
    const gravelInst = new THREE.InstancedMesh(mossRockGeoC, wetGravelMat, wetGravelList.length);
    gravelInst.receiveShadow = true;
    wetGravelList.forEach((gv, gi) => {
      dummy.position.set(gv.x, gv.y, gv.z);
      dummy.rotation.set((rng() - 0.5) * 0.24, rng() * Math.PI * 2, (rng() - 0.5) * 0.24);
      dummy.scale.set(gv.sx, gv.sy, gv.sz);
      dummy.updateMatrix();
      gravelInst.setMatrixAt(gi, dummy.matrix);
      tmpCol.setHex(gi % 3 === 0 ? 0x8ea0aa : (gi % 3 === 1 ? 0xa4b0b4 : 0x7e9498));
      gravelInst.setColorAt(gi, tmpCol);
    });
    gravelInst.instanceMatrix.needsUpdate = true;
    if (gravelInst.instanceColor) gravelInst.instanceColor.needsUpdate = true;
    group.add(gravelInst);
  }

  const rockPal = [0xd6e0e6, 0xc9d4de, 0xdfe4e8, 0xc3d0cc, 0xd4ddd4];
  [
    [mossRockGeo, edgeRocksA, pondBankRockMat],
    [mossRockGeoB, edgeRocksB, pondBankRockMat],
    [mossRockGeoC, pathEdgeRocksC, pebbleMat],
    [mossRockGeoC, pondBankRocksC, pondBankPebbleMat],
  ].forEach(([rGeo, list, mat]) => {
    if (!list.length) return;
    const rInst = new THREE.InstancedMesh(rGeo, mat, list.length);
    rInst.receiveShadow = true;
    list.forEach((rk, i) => {
      dummy.position.set(rk.x, rk.y, rk.z);
      dummy.rotation.set((rng() - 0.5) * 0.28, rng() * Math.PI * 2, (rng() - 0.5) * 0.28);
      dummy.scale.set(rk.sx, rk.sy, rk.sz);
      dummy.updateMatrix();
      rInst.setMatrixAt(i, dummy.matrix);
      tmpCol.setHex(rockPal[Math.floor(rng() * rockPal.length)]).offsetHSL(0, (rng() - 0.5) * 0.04, (rng() - 0.5) * 0.09);
      rInst.setColorAt(i, tmpCol);
    });
    rInst.instanceMatrix.needsUpdate = true;
    if (rInst.instanceColor) rInst.instanceColor.needsUpdate = true;
    group.add(rInst);
  });

  // 岸石与林径边缘穿插的透明通道羽状林蕨（全量接入 allRockObstacles 硬碰撞半径 >= rockRadius + 0.25m，0 株穿石！）
  const bankFernTex = createPinnateFernTex(THREE, tracker);
  const bankFernGeo = createForestFernFrondGeo(THREE, tracker);
  const bankFernMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bankFernTex,
    color: 0xd0e6d4,
    emissive: new THREE.Color(0x1b472b),
    emissiveIntensity: 0.14,
    alphaTest: 0.35,
    roughness: 0.72,
    side: THREE.DoubleSide,
  }));
  const rawBankFernCenters = [
    [-12.8, -1.65], [-9.9, -2.75], [-3.85, -3.55], [0.45, -3.55],
    [POND_CENTER_X - 4.75, -2.55], [POND_CENTER_X - 3.65, -4.75], [POND_CENTER_X + 3.85, -4.35],
    [POND_CENTER_X + 4.85, -2.45], [POND_CENTER_X - 4.45, 3.45], [POND_CENTER_X + 4.45, 3.25],
    [12.75, -2.45], [15.45, -2.85],
  ];
  const bankFernCenters = rawBankFernCenters.filter(([fx, fz]) => {
    // 强制纪念坛禁区（R9 放宽 0.15m 至 r < 3.60m，彻底根治八角石坛底沿贴蕨！）
    if (Math.hypot(fx - TREE_CENTER_X, fz + 3.4) < 3.60) return false;
    // 严格避开祈愿台八角基座 (-6.35, -3.35，R9 放宽 0.15m 至 1.80m)、双木长椅 (1.65, -2.25) / (15.15, -1.75)、石凳 (-8.55, 2.38)、供奉钵 (-4.15, 2.30)
    if (Math.hypot(fx + 6.35, fz + 3.35) < 1.80) return false;
    if (Math.hypot(fx - 1.65, fz + 2.25) < 1.65) return false;
    if (Math.hypot(fx - 15.15, fz + 1.75) < 1.65) return false;
    if (Math.hypot(fx + 8.55, fz - 2.38) < 1.65) return false;
    if (Math.hypot(fx + 4.15, fz - 2.30) < 1.50) return false;
    for (let k = 0; k < rockAvoidLanterns.length; k++) {
      if (Math.hypot(fx - rockAvoidLanterns[k][0], fz - rockAvoidLanterns[k][1]) < 1.05) return false;
    }
    // 严格避开全场景全部岸石、路缘石、汀步石与界石簇（中心净距 >= rockRadius + 0.62m，确保羽叶叶尖零穿石！）
    if (hitsAnyRock(fx, fz, 0.62)) return false;
    return true;
  });
  const fernFrondsPerClump = 7;
  const bankFernMatrices = [];
  const bankFernColors = [];
  bankFernCenters.forEach(([fx, fz], ci) => {
    for (let k = 0; k < fernFrondsPerClump; k++) {
      const a = ci * 0.9 + (k / fernFrondsPerClump) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      const sc = 0.72 + rng() * 0.36;
      // 校验单叶外伸中点与叶尖（约 0.30*sc, 0.58*sc），绝不穿入任何岩石！
      const midX = fx + Math.sin(a) * 0.30 * sc;
      const midZ = fz + Math.cos(a) * 0.30 * sc;
      const tipX = fx + Math.sin(a) * 0.55 * sc;
      const tipZ = fz + Math.cos(a) * 0.55 * sc;
      if (hitsAnyRock(midX, midZ, 0.25) || hitsAnyRock(tipX, tipZ, 0.25)) continue;
      dummy.position.set(fx, 0.02, fz);
      dummy.rotation.set(-0.08 - (k % 2) * 0.22, a, (rng() - 0.5) * 0.12);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      bankFernMatrices.push(dummy.matrix.clone());
      tmpCol.setHex(k % 2 === 0 ? 0xc4dec8 : 0xd6ead6).offsetHSL(0, 0, (rng() - 0.5) * 0.05);
      bankFernColors.push(tmpCol.clone());
    }
  });
  if (bankFernMatrices.length > 0) {
    const bankFernInst = new THREE.InstancedMesh(bankFernGeo, bankFernMat, bankFernMatrices.length);
    bankFernInst.name = 'memorial_bank_ferns';
    for (let i = 0; i < bankFernMatrices.length; i++) {
      bankFernInst.setMatrixAt(i, bankFernMatrices[i]);
      bankFernInst.setColorAt(i, bankFernColors[i]);
    }
    bankFernInst.instanceMatrix.needsUpdate = true;
    if (bankFernInst.instanceColor) bankFernInst.instanceColor.needsUpdate = true;
    group.add(bankFernInst);
  }

  // 3. 大厂 3A 离线实时水面引擎（H.createWaterPlane：精确复用 POND_LOBES 三瓣椭圆 + Beer-Lambert 卵石池床与焦散 + 桥灯/莲灯真实 3D 倒影柱 + 汀步石与桥墩绕石水花）
  const pondWidth = 9.4;
  const pondDepth = 9.4;
  const bridgeLen = 6.2;
  const bHalf = bridgeLen * 0.5 - 0.05;
  const bridgeLanternCoords = [
    [POND_CENTER_X - bHalf, 1.53, -1.24],
    [POND_CENTER_X - bHalf, 1.53, 1.24],
    [POND_CENTER_X + bHalf, 1.53, -1.24],
    [POND_CENTER_X + bHalf, 1.53, 1.24],
  ];
  // 前置构建 9 盏漂浮荷花莲灯（纯确定性零主 rng 消耗），将其初始世界 3D 坐标直接接入水面灯笼倒影系统
  const lotusSystem = buildFloatingLotusLanterns(THREE, tracker, worldTex, { steppingStones, pondBoulderList });

  const pondObstacles = [
    ...steppingStones.map(([sx, sz, sc]) => ({ x: sx, z: sz, r: Number((sc * 0.58).toFixed(3)), kind: 0 })),
    { x: POND_CENTER_X - bHalf, z: -1.24, r: 0.42, kind: 0 },
    { x: POND_CENTER_X - bHalf, z: 0.0, r: 0.52, kind: 0 },
    { x: POND_CENTER_X - bHalf, z: 1.24, r: 0.42, kind: 0 },
    { x: POND_CENTER_X + bHalf, z: -1.24, r: 0.42, kind: 0 },
    { x: POND_CENTER_X + bHalf, z: 0.0, r: 0.52, kind: 0 },
    { x: POND_CENTER_X + bHalf, z: 1.24, r: 0.42, kind: 0 },
  ];
  const initialPondLanterns = [
    ...bridgeLanternCoords.map(([lx, ly, lz]) => ({ x: lx, y: ly, z: lz, color: 0xffbe5c, intensity: 0.72 })),
    ...lotusSystem.lotuses.map((lt) => ({
      x: lt.group.position.x,
      y: lt.group.position.y + 0.24,
      z: lt.group.position.z,
      color: 0xffcf72,
      intensity: 0.28,
    })),
  ];
  const water = H.createWaterPlane(tracker, {
    width: pondWidth,
    depth: pondDepth,
    shape: 'multiEllipse',
    lobes: POND_LOBES,
    preset: 'pond',
    bedStyle: 'pebble',
    maxDepth: 1.45,
    lanterns: initialPondLanterns,
    obstacles: pondObstacles,
  });
  water.mesh.position.set(POND_CENTER_X, -0.14, 0);
  group.add(water.mesh);

  // 预分配 12 槽零 GC 水面灯笼倒影柱缓冲（4 盏木桥桥灯 + 9 盏漂浮莲灯中避开桥底遮蔽的 8 盏）
  const waterLanternSlots = Array.from({ length: 12 }, (_, idx) => {
    if (idx < bridgeLanternCoords.length) {
      const [bx, by, bz] = bridgeLanternCoords[idx];
      return { x: bx, y: by, z: bz, color: new THREE.Color(0xffbe5c), intensity: 0.72 };
    }
    return { x: POND_CENTER_X, y: 0.12, z: -0.58, color: new THREE.Color(0xffcf72), intensity: 0.28 };
  });
  const lotusSortScratch = lotusSystem.lotuses.map((_, idx) => ({ idx, cover: 1.0 }));

  // 优雅温润胡桃木弧形小桥（提亮胡桃木色泽 + 加厚雕花栏梁 + 镂空铁艺桥灯 + 优雅常春藤，彻底移除孤立亮黄纸屑花！）
  const bridge = H.createArchedBridge(tracker, {
    length: bridgeLen,
    width: 2.7,
    archHeight: 0.96,
    style: 'timber',
  });
  bridge.position.set(POND_CENTER_X, 0.02, 0.0);
  // 提亮温润胡桃木质感，告别发黑炭木桥
  bridge.traverse((obj) => {
    if (obj.isMesh && obj.material && obj.material.color) {
      const hex = obj.material.color.getHex();
      if (hex === 0x7c5538 || hex === 0x4b3120) {
        obj.material.color.setHex(hex === 0x7c5538 ? 0x9b6d46 : 0x784e30);
        obj.material.roughness = 0.62;
      }
    }
  });
  group.add(bridge);

  const walnutBrightMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x825534,
    map: worldTex.woodPlanks('warm')?.map || worldTex.woodPlanks('dark')?.map || null,
    ...(woodNormM ? { normalMap: woodNormM, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    ...(woodRoughM ? { roughnessMap: woodRoughM } : {}),
    roughness: 0.62,
  }));
  const bridgeIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x202c3e,
    roughness: 0.36,
    metalness: 0.84,
  }));
  const bridgeBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2bc66,
    roughness: 0.28,
    metalness: 0.86,
  }));
  const bridgeLampMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3cf,
    emissive: 0xffb84c,
    emissiveIntensity: 1.05,
    roughness: 0.24,
    transparent: true,
    opacity: 0.88,
  }));
  const bridgeHalos = [];
  // H.createArchedBridge（Bug #7 已修复）自带连续弧形双层胡桃木扶手栏梁，此处不再重复叠加以免共面 Z-fighting

  // 桥头四隅升级为「镂空锻铁哥特灯笼 + 暖琥珀灯芯 + 胡桃木雕花望柱」
  const cageCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.16, 0.045),
    new THREE.Vector2(0.085, 0.12),
    new THREE.Vector2(0.032, 0.19),
    new THREE.Vector2(0.008, 0.24),
  ], 8));
  const cageRibGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6));
  const flameWickGeo = tracker.geo(new THREE.SphereGeometry(0.045, 8, 8));
  const flameWickMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe49c }));

  bridgeLanternCoords.forEach(([bx, , bz]) => {
    const post = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.22, 1.32, 0.22, 0.022), walnutBrightMat);
    post.position.set(bx, 0.66, bz);
    post.castShadow = true;
    const collar = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.26, 0.06, 0.26, 0.014), bridgeBrassMat);
    collar.position.set(bx, 1.32, bz);
    const baseTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.11, 0.05, 8)), bridgeIronMat);
    baseTray.position.set(bx, 1.38, bz);

    // 镂空铁艺 4 肋灯笼框 + 柔和磨砂琥珀玻璃芯 + 暖琥珀灯芯
    const glassCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.070, 0.24, 8)), bridgeLampMat);
    glassCore.position.set(bx, 1.53, bz);
    const wick = new THREE.Mesh(flameWickGeo, flameWickMat);
    wick.position.set(bx, 1.53, bz);
    for (let r = 0; r < 4; r++) {
      const ra = (r / 4) * Math.PI * 2 + Math.PI * 0.25;
      const rib = new THREE.Mesh(cageRibGeo, bridgeIronMat);
      rib.position.set(bx + Math.cos(ra) * 0.112, 1.53, bz + Math.sin(ra) * 0.112);
      group.add(rib);
    }
    const topRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.014, 6, 8)), bridgeIronMat);
    topRing.rotation.x = Math.PI * 0.5;
    topRing.position.set(bx, 1.66, bz);
    const cap = new THREE.Mesh(cageCapGeo, bridgeIronMat);
    cap.position.set(bx, 1.66, bz);
    const fin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.032, 0)), bridgeBrassMat);
    fin.position.set(bx, 1.92, bz);

    const hMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc66e,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const hSp = new THREE.Sprite(hMat);
    hSp.position.set(bx, 1.53, bz);
    hSp.scale.set(0.95, 0.95, 1);
    bridgeHalos.push(hMat);
    group.add(post, collar, baseTray, glassCore, wick, topRing, cap, fin, hSp);
  });

  // 5 块专属厚重入水青白花岗岩汀步石墩（4 种不规则解理破形变体 + roughness 0.94 高粗砺天然花岗岩 + 物理湿岸浸润！）
  const stepPierGeos = [0, 1, 2, 3].map((v) => createPondSteppingPierGeo(THREE, tracker, v));
  const stepStoneMat = H.applyWetShoreShader(tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdde6ec,
    map: boulderTex,
    ...(activeRockNorm ? { normalMap: activeRockNorm, normalScale: new THREE.Vector2(0.92, 0.92) } : {}),
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.01,
  })), { waterY: -0.14 });
  steppingStones.forEach(([sx, sz, sc], idx) => {
    const st = new THREE.Mesh(stepPierGeos[idx % stepPierGeos.length], stepStoneMat);
    st.name = `pond_stepping_stone_${idx}`;
    // 原点精准对齐水面 y = -0.14：底脚深扎池底 y = -0.68，深湿水带咬合水面，粗砺石壁与温润青白顶面高出水面 +0.20m！
    st.position.set(sx, -0.14, sz);
    st.scale.set(sc * (1.04 + (idx % 3) * 0.05), 1.0, sc * (0.92 + ((idx + 1) % 3) * 0.05));
    st.rotation.y = idx * 1.37 + 0.28;
    st.castShadow = true;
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
  const portalLandmarks = buildPortalLandmarks(THREE, tracker, worldTex, H);
  group.add(portalLandmarks);

  /* --------------------------------------------------------------------------
   * 阶段二【再精细化】：视觉主角双生树、大片金蓝野花草海、多树种林冠、石灯阵、
   *                    岸边芦苇荷叶、古路标与毕业生石碑、长椅、落叶堆、远林幕布与前景层次
   * -------------------------------------------------------------------------- */

  // 5. 「并肩的树·三姐妹纪念树」视觉主角
  const sistersTree = buildSistersMemorialTree(THREE, tracker, worldTex, H);
  group.add(sistersTree.group);

  // 6. 丰茂层叠翡翠银霜弯曲野花草丛（512×512 丝绒翡翠银叶 + 冰白/淡蓝星花，彻底告别暗褐刺球草，严避主角出生与步道！）
  const meadow = (() => {
    const mg = new THREE.Group();
    const rngM = createRng(48291);
    function makeBotanicalTuftTex(variantIdx) {
      return makeCanvasTex(THREE, tracker, 512, 512, (ctx, w, h) => {
        const rLocal = createRng(9103 + variantIdx * 791);
        ctx.clearRect(0, 0, w, h);

        // 48 片丰盈柔和渐变宽弧翡翠-银霜草叶（后排深翠垫底 + 前排明翠银尖，杜绝干枯棕刺！）
        const bladeCount = 48;
        for (let i = 0; i < bladeCount; i++) {
          const isBack = i < 20;
          const frac = (i % 28) / 27;
          const bx = 56 + frac * 400 + (rLocal() - 0.5) * 32;
          const sideBias = (bx - w * 0.5) / (w * 0.5); // -1..1
          const archX = sideBias * (56 + rLocal() * 98) + (rLocal() - 0.5) * 44;
          const tipX = Math.max(18, Math.min(w - 18, bx + archX));
          const tipY = (isBack ? 156 : 112) + rLocal() * (variantIdx === 2 ? 156 : 138);
          const cpX = bx + archX * 0.42;
          const cpY = h - (h - tipY) * 0.62;
          const baseHalfW = isBack ? (9.0 + rLocal() * 5.0) : (7.0 + rLocal() * 4.5);

          const grad = ctx.createLinearGradient(bx, h, tipX, tipY);
          if (isBack) {
            grad.addColorStop(0.0, '#1f5438');
            grad.addColorStop(0.45, '#2f7a4c');
            grad.addColorStop(0.85, '#4da068');
            grad.addColorStop(1.0, '#78c494');
          } else {
            grad.addColorStop(0.0, '#266442');
            grad.addColorStop(0.38, '#3b925a');
            grad.addColorStop(0.76, i % 3 === 0 ? '#6ec48c' : '#58b478');
            grad.addColorStop(1.0, i % 4 === 0 ? '#d8f4ec' : '#9ee2bc'); // 银霜露尖柔光！
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(bx - baseHalfW, h + 4);
          ctx.quadraticCurveTo(cpX - baseHalfW * 0.46, cpY, tipX, tipY);
          ctx.quadraticCurveTo(cpX + baseHalfW * 0.46, cpY, bx + baseHalfW, h + 4);
          ctx.closePath();
          ctx.fill();
        }

        // 精致淡雅雪瓷/冰蓝/淡紫林间野花（无棕褐花芯！）
        const flCount = variantIdx === 2 ? 8 : 7;
        for (let f = 0; f < flCount; f++) {
          const fx = 86 + rLocal() * 340;
          const fy = (variantIdx === 2 ? 168 : 120) + rLocal() * 145;
          const leanX = fx + (fx < w * 0.5 ? -24 : 24);
          ctx.strokeStyle = '#3f945c';
          ctx.lineWidth = 4.0;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(fx + (w * 0.5 - fx) * 0.22, h);
          ctx.quadraticCurveTo(fx, (h + fy) * 0.56, leanX, fy);
          ctx.stroke();

          if (variantIdx === 0) {
            // 雪白与冰银星瓣雏菊（淡香槟珍珠芯）
            const pr = 12 + rLocal() * 7;
            ctx.fillStyle = f % 2 === 0 ? '#f8fcff' : '#dceeff';
            for (let p = 0; p < 7; p++) {
              const a = (p / 7) * Math.PI * 2 + rLocal() * 0.4;
              ctx.beginPath();
              ctx.ellipse(leanX + Math.cos(a) * pr * 0.72, fy + Math.sin(a) * pr * 0.72, pr * 0.56, pr * 0.30, a, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#f6e7b8';
            ctx.beginPath(); ctx.arc(leanX, fy, pr * 0.30, 0, Math.PI * 2); ctx.fill();
          } else if (variantIdx === 1) {
            // 冰蓝与矢车菊蓝林间风铃小花
            const pr = 11.5 + rLocal() * 6.5;
            ctx.fillStyle = f % 2 === 0 ? '#93c5fd' : '#c4e4ff';
            for (let p = 0; p < 5; p++) {
              const a = (p / 5) * Math.PI * 2;
              ctx.beginPath();
              ctx.ellipse(leanX + Math.cos(a) * pr * 0.58, fy + Math.sin(a) * pr * 0.58, pr * 0.50, pr * 0.36, a, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#f4faff';
            ctx.beginPath(); ctx.arc(leanX, fy, pr * 0.28, 0, Math.PI * 2); ctx.fill();
          } else {
            // 翡翠银叶三叶花与淡紫星花
            const pr = 10.5 + rLocal() * 6.0;
            ctx.fillStyle = f % 3 === 0 ? '#e4d8ff' : '#f4fbff';
            for (let p = 0; p < 5; p++) {
              const a = (p / 5) * Math.PI * 2;
              ctx.beginPath();
              ctx.ellipse(leanX + Math.cos(a) * pr * 0.58, fy + Math.sin(a) * pr * 0.58, pr * 0.48, pr * 0.32, a, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#d4f5e4';
            ctx.beginPath(); ctx.arc(leanX, fy, pr * 0.28, 0, Math.PI * 2); ctx.fill();
          }
        }
      });
    }

    // 4 片柔和外拱交叉草簇几何体（自然垂弧舒展，丰润饱满绝不尖刺！）
    const bladeH = 0.42;
    const planeAngles = [0, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75];
    const parts = planeAngles.map((ang) => {
      const q = new THREE.PlaneGeometry(0.84, bladeH, 2, 4);
      const qp = q.attributes.position;
      for (let i = 0; i < qp.count; i++) {
        const y = qp.getY(i);
        const hT = (y + bladeH * 0.5) / bladeH;
        qp.setZ(i, hT * hT * 0.135);
      }
      q.translate(0, bladeH * 0.5, 0);
      q.rotateY(ang);
      return q;
    });
    const vPer = parts[0].attributes.position.count;
    const iPer = parts[0].index.count;
    const pCount = parts.length;
    const mPos = new Float32Array(vPer * pCount * 3);
    const mNorm = new Float32Array(vPer * pCount * 3);
    const mUv = new Float32Array(vPer * pCount * 2);
    const mIdx = new Uint16Array(iPer * pCount);
    for (let p = 0; p < pCount; p++) {
      const sp = parts[p];
      mPos.set(sp.attributes.position.array, p * vPer * 3);
      mUv.set(sp.attributes.uv.array, p * vPer * 2);
      for (let v = 0; v < vPer; v++) {
        const vi = (p * vPer + v) * 3;
        mNorm[vi] = 0; mNorm[vi + 1] = 1; mNorm[vi + 2] = 0;
      }
      for (let j = 0; j < iPer; j++) mIdx[p * iPer + j] = sp.index.array[j] + p * vPer;
      sp.dispose();
    }
    const tuftGeo = tracker.geo(new THREE.BufferGeometry());
    tuftGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    tuftGeo.setAttribute('normal', new THREE.BufferAttribute(mNorm, 3));
    tuftGeo.setAttribute('uv', new THREE.BufferAttribute(mUv, 2));
    tuftGeo.setIndex(new THREE.BufferAttribute(mIdx, 1));

    const buckets = [[], [], []];
    let tries = 0;
    while ((buckets[0].length + buckets[1].length + buckets[2].length) < 560 && tries < 5600) {
      tries++;
      const x = -20 + rngM() * 40;
      const z = -9.6 + rngM() * 13.6;
      if (shouldExcludeMeadow(x, z)) continue;
      // 严禁任何野花草丛侵入岸石、路缘石、汀步石与界石簇半径 + 0.36m（保证簇叶外缘距石表 >= 0.25m！）
      if (hitsAnyRock(x, z, 0.38)) continue;
      // 前排保持娇柔贴地，中后排丰茂自然
      const nearFactor = z > 1.4 ? 0.64 : 1.0;
      const scX = (0.76 + rngM() * 0.54) * nearFactor;
      const scY = (0.64 + rngM() * 0.48) * nearFactor;
      const gy = sampleBackSlopeY(x, z);
      buckets[tries % 3].push({ x, y: gy - 0.025, z, ry: rngM() * Math.PI * 2, scX, scY });
    }
    // 增密前景贴地翡翠微草与细碎小白/浅蓝/淡黄野花毯（低矮不遮靴底，同样严格接入全岩石半径排斥！）
    let fgAdded = 0;
    let fgTries = 0;
    while (fgAdded < 420 && fgTries < 6400) {
      fgTries++;
      const x = -15.6 + rngM() * 31.2;
      const z = -2.8 + rngM() * 8.2;
      if (shouldExcludeForegroundMicroGrass(x, z)) continue;
      if (hitsAnyRock(x, z, 0.34)) continue;
      const scX = 0.46 + rngM() * 0.34;
      const scY = 0.36 + rngM() * 0.24; // 贴地高度 0.15~0.25m，娇柔丰茂不挡视线
      const gy = z > 4.2 ? (z - 4.2) * 0.08 : 0;
      buckets[(fgTries + 1) % 3].push({ x, y: gy - 0.015, z, ry: rngM() * Math.PI * 2, scX, scY });
      fgAdded++;
    }

    const tuftMats = [];
    const mdummy = new THREE.Object3D();
    const mCol = new THREE.Color();
    for (let v = 0; v < 3; v++) {
      const list = buckets[v];
      if (!list.length) continue;
      const mat = tracker.mat(new THREE.MeshStandardMaterial({
        map: makeBotanicalTuftTex(v),
        color: 0xffffff,
        emissive: new THREE.Color(0x285c44),
        emissiveIntensity: 0.14,
        alphaTest: 0.24,
        side: THREE.DoubleSide,
        roughness: 0.76,
      }));
      tuftMats.push(mat);
      const inst = new THREE.InstancedMesh(tuftGeo, mat, list.length);
      inst.receiveShadow = true;
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        mdummy.position.set(it.x, it.y, it.z);
        mdummy.rotation.set(0, it.ry, 0);
        mdummy.scale.set(it.scX, it.scY, it.scX);
        mdummy.updateMatrix();
        inst.setMatrixAt(i, mdummy.matrix);
        const lum = 0.90 + rngM() * 0.18;
        mCol.setRGB(lum * 0.94, lum, lum * 0.98);
        inst.setColorAt(i, mCol);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      mg.add(inst);
    }

    return {
      group: mg,
      update(elapsed, env) {
        const w = (env && env.windStrength) || 0.25;
        const nF = (env && env.nightFactor) || 0;
        const dF = (env && env.duskFactor) || 0;
        mg.rotation.z = Math.sin(elapsed * (1.8 + w * 1.4)) * (0.004 + w * 0.008);
        const em = 0.10 + dF * 0.05 + nF * 0.12;
        for (let i = 0; i < tuftMats.length; i++) {
          tuftMats[i].emissiveIntensity = em;
        }
      },
    };
  })();
  group.add(meadow.group);

  // 7. 8 座真哥特雕花雪石灯柱（切角凹槽方石柱 + 四面清晰哥特尖拱灯窗 + 深浅雪石对比 + 锐利四棱锥顶饰，彻底告别圆筒奶茶杯！）
  const lanternMarble = resolveCarvedMarbleSuite(THREE, tracker, worldTex, 2, 2);
  const lanternStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f0fa,
    ...(lanternMarble.map ? { map: lanternMarble.map } : {}),
    ...(lanternMarble.normalMap ? { normalMap: lanternMarble.normalMap, normalScale: new THREE.Vector2(0.62, 0.62) } : {}),
    ...(lanternMarble.roughnessMap ? { roughnessMap: lanternMarble.roughnessMap } : {}),
    roughness: 0.60,
    metalness: 0.05,
  }));
  const lanternShadeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb2c4d8,
    ...(lanternMarble.map ? { map: lanternMarble.map } : {}),
    ...(lanternMarble.normalMap ? { normalMap: lanternMarble.normalMap, normalScale: new THREE.Vector2(0.66, 0.66) } : {}),
    roughness: 0.74,
    metalness: 0.05,
  }));
  const lanternGoldMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe0ba64, roughness: 0.30, metalness: 0.84 }));
  const lanternIronMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x202d40, roughness: 0.40, metalness: 0.82 }));

  // 共享精致微缩哥特尖拱灯窗几何体（供 8 座石灯四面灯室共用，呈现清晰尖拱剪影！）
  const lanternArchWinGeo = (() => {
    const ow = 0.175, iw = 0.115, spH = 0.21, oTop = 0.35, iTop = 0.295;
    const sh = new THREE.Shape();
    sh.moveTo(-ow, 0);
    sh.lineTo(-ow, spH);
    sh.lineTo(-ow, oTop);
    sh.lineTo(ow, oTop);
    sh.lineTo(ow, 0);
    sh.lineTo(iw, 0);
    sh.lineTo(iw, spH);
    sh.quadraticCurveTo(iw, spH + (iTop - spH) * 0.66, 0, iTop);
    sh.quadraticCurveTo(-iw, spH + (iTop - spH) * 0.66, -iw, spH);
    sh.lineTo(-iw, 0);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 1,
      curveSegments: 10,
    });
    g.translate(0, 0, -0.018);
    g.computeVertexNormals();
    return tracker.geo(g);
  })();
  const lanternMiniSpireGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.11, 4));
  lanternMiniSpireGeo.rotateY(Math.PI * 0.25);

  // 采样与 groundGeo 100% 一致的任意点地表高度（供石灯与地标精准咬合微起伏地形）
  function sampleTerrainY(x, z) {
    const pz = pathCenterZ(x);
    const pathDist = Math.abs(z - pz);
    const pField = pondShoreField(x, z, 0);
    if (pField < 1.12) {
      const rimT = Math.max(0, Math.min(1, (1.12 - pField) / 0.42));
      const smoothRim = rimT * rimT * (3 - 2 * rimT);
      const d = Math.hypot((x - POND_CENTER_X) / 4.1, (z + 0.75) / 4.0);
      return -0.68 * Math.max(0.24, 1 - d * 0.65) * smoothRim;
    }
    if (z < -6.2) return sampleBackSlopeY(x, z);
    if (z > 4.2) return (z - 4.2) * 0.08;
    const edgeFactor = Math.min(1, Math.max(0, (pathDist - 1.3) / 2.2));
    return (Math.sin(x * 0.28) * Math.cos(z * 0.45) * 0.06) * edgeFactor;
  }

  function buildGothicSnowStoneLantern({ height = 1.68, color = 0xffd27d, withLight = false }) {
    const g = new THREE.Group();
    const sc = Math.max(0.8, height / 1.68);
    // 外扩柔和接地 Contact AO（opacity: 0.36）+ 紧贴底座边缘的深色咬地内影，彻底消除石灯悬浮感！
    const aoSh = H.createContactShadowDecal(tracker, {
      w: 1.34 * sc,
      d: 1.34 * sc,
      opacity: 0.36,
      y: 0.012,
      color: 0x101824,
      shape: 'oval',
    });
    aoSh.name = 'stone_lantern_contact_ao';
    const aoInner = H.createContactShadowDecal(tracker, {
      w: 0.78 * sc,
      d: 0.78 * sc,
      opacity: 0.44,
      y: 0.014,
      color: 0x0d1420,
      shape: 'oval',
    });
    aoInner.name = 'stone_lantern_contact_ao_inner';
    g.add(aoSh, aoInner);

    // 1. 两级倒角方石阶梯基座：正方底座精准微沉入地 0.025m（底面落于 y = -0.025，顶面保持 0.14 * sc！）
    const sinkDepth = 0.025;
    const p1H = 0.14 * sc + sinkDepth;
    const p1 = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.56 * sc, p1H, 0.56 * sc, 0.022 * sc), lanternShadeMat);
    p1.name = 'stone_lantern_plinth';
    p1.position.y = p1H * 0.5 - sinkDepth;
    p1.receiveShadow = true;
    const p2 = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.42 * sc, 0.13 * sc, 0.42 * sc, 0.018 * sc), lanternStoneMat);
    p2.position.y = 0.205 * sc;
    const p2Gold = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.44 * sc, 0.020 * sc, 0.44 * sc, 0.005 * sc), lanternGoldMat);
    p2Gold.position.y = 0.275 * sc;

    // 2. 切角方石柱身 + 四面凹槽阴刻饰板与香槟金细中线 + 淡金双腰环 + 雕刻莲托承盘
    const shaft = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.25 * sc, 0.72 * sc, 0.25 * sc, 0.026 * sc), lanternStoneMat);
    shaft.position.y = 0.63 * sc;
    shaft.castShadow = true;
    const fluteGeoV = createBeveledStoneBoxGeo(THREE, tracker, 0.105 * sc, 0.54 * sc, 0.022 * sc, 0.005 * sc);
    const fluteGoldGeo = tracker.geo(new THREE.BoxGeometry(0.016 * sc, 0.48 * sc, 0.012 * sc));
    for (let f = 0; f < 4; f++) {
      const fa = (f / 4) * Math.PI * 2;
      const flute = new THREE.Mesh(fluteGeoV, lanternShadeMat);
      flute.position.set(Math.sin(fa) * 0.122 * sc, 0.63 * sc, Math.cos(fa) * 0.122 * sc);
      flute.rotation.y = fa;
      const fGold = new THREE.Mesh(fluteGoldGeo, lanternGoldMat);
      fGold.position.set(Math.sin(fa) * 0.133 * sc, 0.63 * sc, Math.cos(fa) * 0.133 * sc);
      fGold.rotation.y = fa;
      g.add(flute, fGold);
    }
    const ringMid = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.285 * sc, 0.032 * sc, 0.285 * sc, 0.008 * sc), lanternGoldMat);
    ringMid.position.y = 0.63 * sc;
    const neckLotus = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24 * sc, 0.15 * sc, 0.09 * sc, 8)), lanternStoneMat);
    neckLotus.rotation.y = Math.PI / 8;
    neckLotus.position.y = 0.96 * sc;
    const neckCap = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.40 * sc, 0.10 * sc, 0.40 * sc, 0.020 * sc), lanternShadeMat);
    neckCap.position.y = 1.05 * sc;
    const neckTrim = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.37 * sc, 0.028 * sc, 0.37 * sc, 0.006 * sc), lanternGoldMat);
    neckTrim.position.y = 1.11 * sc;
    g.add(p1, p2, p2Gold, shaft, ringMid, neckLotus, neckCap, neckTrim);

    // 3. 四面清晰哥特尖拱灯室（4 面哥特尖拱窗框 + 四隅倒角方石小柱 + 细铁窗棂 + 暖金晶核！）
    const boxY = 1.12 * sc;
    const boxH = 0.35 * sc;
    const cornerPierGeo = createBeveledStoneBoxGeo(THREE, tracker, 0.056 * sc, boxH, 0.056 * sc, 0.008 * sc);
    const mullionGeo = tracker.geo(new THREE.CylinderGeometry(0.0065 * sc, 0.0065 * sc, boxH * 0.84, 5));
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      // 每面一扇精雕哥特尖拱石窗框
      const archWin = new THREE.Mesh(lanternArchWinGeo, lanternStoneMat);
      archWin.position.set(Math.sin(a) * 0.162 * sc, boxY, Math.cos(a) * 0.162 * sc);
      archWin.rotation.y = a;
      archWin.scale.setScalar(sc);
      g.add(archWin);
      // 尖拱内居中的纤细暗铁十字窗棂
      const mul = new THREE.Mesh(mullionGeo, lanternIronMat);
      mul.position.set(Math.sin(a) * 0.155 * sc, boxY + boxH * 0.44, Math.cos(a) * 0.155 * sc);
      g.add(mul);
      // 四角加厚方石小角柱
      const ca = a + Math.PI * 0.25;
      const col = new THREE.Mesh(cornerPierGeo, lanternShadeMat);
      col.position.set(Math.cos(ca) * 0.215 * sc, boxY + boxH * 0.5, Math.sin(ca) * 0.215 * sc);
      g.add(col);
    }

    const coreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff4d4,
      emissive: new THREE.Color(color),
      emissiveIntensity: 1.05,
      roughness: 0.24,
      transparent: true,
      opacity: 0.88,
    }));
    const core = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.086 * sc, 1)), coreMat);
    core.scale.set(0.82, 1.38, 0.82);
    core.position.y = boxY + boxH * 0.48;
    g.add(core);

    // 4. 阶梯方檐盖 + 锐利哥特四棱锥尖顶 + 四隅微尖塔 + 金球顶饰（告别圆锥奶茶盖！）
    const eaves1 = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.46 * sc, 0.075 * sc, 0.46 * sc, 0.016 * sc), lanternShadeMat);
    eaves1.position.y = boxY + boxH + 0.036 * sc;
    const eavesGold = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 0.42 * sc, 0.022 * sc, 0.42 * sc, 0.005 * sc), lanternGoldMat);
    eavesGold.position.y = boxY + boxH + 0.080 * sc;
    const spireGeo = tracker.geo(new THREE.ConeGeometry(0.28 * sc, 0.40 * sc, 4));
    spireGeo.rotateY(Math.PI * 0.25);
    const spire = new THREE.Mesh(spireGeo, lanternStoneMat);
    spire.position.y = boxY + boxH + 0.285 * sc;
    spire.castShadow = true;
    // 尖顶四条鎏金斜脊肋条 + 精细菱星宝珠顶冠
    const spRibLen = Math.hypot(0.28 * sc, 0.40 * sc);
    const spRibGeo = tracker.geo(new THREE.CylinderGeometry(0.008 * sc, 0.011 * sc, spRibLen, 6));
    const spUp = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k < 4; k++) {
      const ca = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const p0 = new THREE.Vector3(Math.cos(ca) * 0.26 * sc, boxY + boxH + 0.095 * sc, Math.sin(ca) * 0.26 * sc);
      const p1Top = new THREE.Vector3(0, boxY + boxH + 0.485 * sc, 0);
      const rib = new THREE.Mesh(spRibGeo, lanternGoldMat);
      rib.position.copy(p0.clone().add(p1Top).multiplyScalar(0.5));
      rib.quaternion.setFromUnitVectors(spUp, p1Top.clone().sub(p0).normalize());
      g.add(rib);
    }
    const finOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044 * sc, 0)), lanternGoldMat);
    finOrb.scale.set(0.85, 1.45, 0.85);
    finOrb.position.y = boxY + boxH + 0.52 * sc;
    g.add(eaves1, eavesGold, spire, finOrb);
    // 檐角四枚小哥特角尖塔
    for (let k = 0; k < 4; k++) {
      const ca = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const ms = new THREE.Mesh(lanternMiniSpireGeo, lanternStoneMat);
      ms.position.set(Math.cos(ca) * 0.23 * sc, boxY + boxH + 0.13 * sc, Math.sin(ca) * 0.23 * sc);
      ms.scale.setScalar(sc);
      g.add(ms);
    }

    // 柔和温润暖金灯芯光晕（避免生硬白斑，黄昏/夜色自然透暖）
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffca6e,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = boxY + boxH * 0.48;
    halo.scale.set(1.12 * sc, 1.12 * sc, 1);
    g.add(halo);

    let ptLight = null;
    if (withLight) {
      ptLight = new THREE.PointLight(color, 0.85, 9.5, 1.8);
      ptLight.position.y = boxY + boxH * 0.48;
      g.add(ptLight);
    }

    return {
      group: g,
      coreMat,
      ptLight,
      update(elapsed, env) {
        const dF = (env && env.duskFactor) || 0;
        const nF = (env && env.nightFactor) || 0;
        const fl = 0.94 + 0.06 * Math.sin(elapsed * 5.2 + height * 7.0);
        const lv = (0.48 + dF * 0.34 + nF * 0.66) * fl;
        coreMat.emissiveIntensity = Math.min(1.22, 0.74 + lv * 0.34);
        haloMat.opacity = Math.min(0.34, 0.14 + lv * 0.16);
        if (ptLight) ptLight.intensity = 0.42 + lv * 0.75;
      },
    };
  }

  // 8 座哥特雪石灯柱坐标（#3 移至 -5.45, 2.75 彻底释放毕业石碑全部 5 行碑文，同步净空供奉钵与白石长凳！）
  const lanternSpecs = [
    { x: -14.4, z: -2.0, h: 1.66, light: false },
    { x: -10.55, z: 2.55, h: 1.66, light: true },
    { x: -7.25, z: -1.85, h: 1.64, light: false },
    { x: -5.45, z: 2.75, h: 1.56, light: false },
    { x: 3.35, z: -1.65, h: 1.78, light: true }, // 主交互石灯（东移至 3.35,-1.65 与长椅 bench1 及桥墩拉开清晰净距！）
    { x: 2.45, z: 2.68, h: 1.58, light: false },
    { x: 11.8, z: -1.8, h: 1.72, light: true },
    { x: 14.8, z: 1.8, h: 1.65, light: false },
  ];
  const stoneLanterns = [];
  const lanternGroundGlowGeo = tracker.geo(new THREE.CircleGeometry(1.35, 16));
  lanternGroundGlowGeo.rotateX(-Math.PI * 0.5);

  lanternSpecs.forEach((ls, idx) => {
    const sl = buildGothicSnowStoneLantern({ height: ls.h, color: 0xffd27d, withLight: ls.light });
    const gY = sampleTerrainY(ls.x, ls.z);
    sl.group.position.set(ls.x, gY, ls.z);
    sl.group.rotation.y = (idx % 2 === 0 ? 0.18 : -0.22);

    const boostHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc466,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const boostHalo = new THREE.Sprite(boostHaloMat);
    boostHalo.position.y = ls.h * 0.78;
    boostHalo.scale.set(2.4, 2.4, 1);
    sl.group.add(boostHalo);

    const gndGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc266,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const gndGlow = new THREE.Mesh(lanternGroundGlowGeo, gndGlowMat);
    gndGlow.position.y = 0.018;
    gndGlow.renderOrder = 2;
    sl.group.add(gndGlow);

    group.add(sl.group);
    stoneLanterns.push({
      handle: sl,
      boostHaloMat,
      boostHalo,
      gndGlowMat,
      innerLight: sl.ptLight,
      innerCoreMat: sl.coreMat,
      order: idx,
      litVal: 0,
    });
  });

  // 树冠离枝孤立卡片收紧器（彻底消除高空脱离枝干悬浮的绿色横向碎片，保证每片叶卡紧贴主次分枝！）
  function tightenStylizedTreeCanopy(treeGroup, scale) {
    treeGroup.updateMatrixWorld(true);
    const barkPts = [];
    let maxBarkY = 2.6 * scale;
    const tmpV = new THREE.Vector3();
    treeGroup.traverse((obj) => {
      if (!obj.isMesh || obj.isInstancedMesh) return;
      const g = obj.geometry;
      if (!g || !g.attributes || !g.attributes.position) return;
      const gType = g.type || '';
      if (gType === 'CircleGeometry' || gType === 'PlaneGeometry') return;
      const pos = g.attributes.position;
      if (pos.count < 24) return;
      const step = Math.max(1, Math.floor(pos.count / 160));
      for (let i = 0; i < pos.count; i += step) {
        tmpV.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
        if (tmpV.y > maxBarkY) maxBarkY = tmpV.y;
        if (tmpV.y > 0.95 * scale) {
          barkPts.push(tmpV.clone());
        }
      }
    });
    if (barkPts.length === 0) return;

    const maxAllowDist = 0.94 * scale;
    const maxAllowY = maxBarkY + 0.42 * scale;
    const mat4 = new THREE.Matrix4();
    const invInst = new THREE.Matrix4();
    const instPos = new THREE.Vector3();
    const instQuat = new THREE.Quaternion();
    const instScale = new THREE.Vector3();
    const worldPos = new THREE.Vector3();
    const dir = new THREE.Vector3();

    treeGroup.traverse((obj) => {
      if (!obj.isInstancedMesh || !obj.count) return;
      invInst.copy(obj.matrixWorld).invert();
      let changed = false;
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, mat4);
        mat4.decompose(instPos, instQuat, instScale);
        worldPos.copy(instPos).applyMatrix4(obj.matrixWorld);

        // 查找最近的枝干骨架顶点
        let bestIdx = 0;
        let bestDistSq = Infinity;
        for (let b = 0; b < barkPts.length; b++) {
          const dSq = worldPos.distanceToSquared(barkPts[b]);
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestIdx = b;
          }
        }
        const bestDist = Math.sqrt(bestDistSq);
        if (bestDist > maxAllowDist) {
          dir.subVectors(worldPos, barkPts[bestIdx]).normalize();
          worldPos.copy(barkPts[bestIdx]).addScaledVector(dir, maxAllowDist * 0.90);
          changed = true;
        }
        if (worldPos.y > maxAllowY) {
          worldPos.y = maxAllowY - Math.min(0.18 * scale, (worldPos.y - maxAllowY) * 0.25);
          changed = true;
        }
        // 收束扁宽横向叶条，杜绝天际孤立绿条
        if (instScale.x > instScale.y * 1.12) {
          instScale.x = instScale.y * 1.12;
          changed = true;
        }
        if (instScale.x > 1.24 * scale) {
          const shrink = (1.24 * scale) / instScale.x;
          instScale.multiplyScalar(shrink);
          changed = true;
        }
        if (changed) {
          instPos.copy(worldPos).applyMatrix4(invInst);
          mat4.compose(instPos, instQuat, instScale);
          obj.setMatrixAt(i, mat4);
        }
      }
      if (changed) obj.instanceMatrix.needsUpdate = true;
    });
  }

  // 8. 多树种前中景与高低错落起伏后景林线（红枫/银白金桦/秋浅绿白桦/冰紫雾叶/覆雪松柏交错生态，严格沿用防碰撞安全坐标，确保圆拱门零树叶穿石、路灯彻底脱离树冠！）
  const treeDefs = [
    // 前中排主林带（与 near.js 接触阴影坐标同步，严格避让左右白色镂空雕花拱门与铸铁路灯！）
    { style: 'birchGold',  x: -19.2, z: -7.8, s: 1.24, ax: 0.84, ay: 1.16, az: 0.84, seed: 11 },
    { style: 'mapleRed',   x: -16.8, z: -9.6, s: 0.92, ax: 0.96, ay: 0.96, az: 0.88, seed: 12 },
    { style: 'iceViolet',  x: -10.5, z: -10.2, s: 1.22, ax: 0.92, ay: 1.10, az: 0.86, seed: 13 },
    { style: 'birchGold',  x: -8.5,  z: -6.2, s: 1.04, ax: 0.82, ay: 1.12, az: 0.90, seed: 14 },
    { style: 'birch',      x: -7.25, z: -7.25, s: 1.02, ax: 0.84, ay: 1.14, az: 0.84, seed: 44 },
    { style: 'iceViolet',  x: -5.4,  z: -9.1, s: 1.28, ax: 0.96, ay: 1.14, az: 0.96, seed: 15 },
    { style: 'mapleRed',   x: -3.25, z: -8.85, s: 1.08, ax: 0.92, ay: 1.08, az: 0.92, seed: 45 },
    { style: 'birchGreen', x: 1.1,   z: -9.2, s: 1.32, ax: 0.88, ay: 1.12, az: 0.88, seed: 16 },
    { style: 'birchGold',  x: 4.35,  z: -6.35, s: 1.00, ax: 0.80, ay: 1.14, az: 0.82, seed: 17 },
    // 右侧池北对岸自然丛林错落群（高低 0.82..1.38 悬殊起伏 + 红枫/金桦/秋绿桦/冰紫穿插，彻底打破排排坐同质绿球！）
    { style: 'mapleRed',   x: 6.3,   z: -8.4, s: 1.38, ax: 0.92, ay: 1.18, az: 0.94, seed: 18 },
    { style: 'birchGreen', x: 8.6,   z: -6.9, s: 0.82, ax: 0.86, ay: 1.06, az: 0.88, seed: 41 },
    { style: 'mapleRed',   x: 11.6,  z: -9.1, s: 1.16, ax: 1.02, ay: 0.96, az: 0.92, seed: 19 },
    { style: 'birchGold',  x: 15.2,  z: -10.3, s: 1.32, ax: 0.88, ay: 1.14, az: 0.88, seed: 20 },
    { style: 'birchGreen', x: 19.9,  z: -7.4, s: 1.02, ax: 0.86, ay: 1.16, az: 0.88, seed: 21 },
    { style: 'mapleRed',   x: -18.8, z: -5.4, s: 0.82, ax: 0.86, ay: 0.94, az: 0.84, seed: 22 },
    { style: 'iceViolet',  x: 20.2,  z: -6.2, s: 1.04, ax: 0.86, ay: 1.10, az: 0.86, seed: 23 },
    { style: 'birchGold',  x: -15.6, z: 3.5,  s: 0.90, ax: 0.90, ay: 1.08, az: 0.92, seed: 24 },
    { style: 'birchGreen', x: 16.8,  z: 3.6,  s: 0.94, ax: 0.88, ay: 1.08, az: 0.90, seed: 25 },
    { style: 'mapleRed',   x: -17.2, z: 5.4,  s: 0.86, ax: 1.06, ay: 0.90, az: 1.02, seed: 26 },
    { style: 'iceViolet',  x: 15.8,  z: 5.8,  s: 0.84, ax: 0.94, ay: 1.06, az: 0.94, seed: 27 },
    // 后景连绵错落林线（覆雪松柏尖塔 + 金叶/浅绿双色白桦 + 冰紫雾叶错落收束天际线，告别等距同高排排坐！）
    { style: 'snowPine',   x: -23.6, z: -10.8, s: 1.34, ax: 0.94, ay: 1.08, az: 0.94, seed: 31 },
    { style: 'birchGreen', x: -19.8, z: -13.1, s: 0.86, ax: 0.84, ay: 1.18, az: 0.86, seed: 32 },
    { style: 'snowPine',   x: -14.2, z: -11.0, s: 1.26, ax: 0.92, ay: 1.06, az: 0.92, seed: 33 },
    { style: 'birchGold',  x: -10.2, z: -13.2, s: 0.92, ax: 0.86, ay: 1.16, az: 0.88, seed: 34 },
    { style: 'snowPine',   x: 8.9,   z: -12.9, s: 1.32, ax: 0.94, ay: 1.10, az: 0.94, seed: 37 },
    { style: 'iceViolet',  x: 12.8,  z: -11.1, s: 0.80, ax: 0.92, ay: 0.90, az: 0.94, seed: 38 },
    { style: 'snowPine',   x: 17.8,  z: -12.6, s: 1.36, ax: 0.92, ay: 1.12, az: 0.92, seed: 39 },
    { style: 'birchGold',  x: 22.9,  z: -11.4, s: 1.06, ax: 0.88, ay: 1.18, az: 0.90, seed: 40 },
  ];
  // 后排树脚压扁噪波无规则根坡裙边（渐平边缘 + 径向噪波轮廓 + 苔草渐变顶点色，自然融地零土包感！）
  const rootSkirtGeo = (() => {
    const g = new THREE.SphereGeometry(1.0, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const pos = g.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cCenter = new THREE.Color(0x528264);
    const cRim = new THREE.Color(0x96bda8);
    const cMix = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const ang = Math.atan2(pz, px);
      const rHoriz = Math.hypot(px, pz);
      const noiseR = 1.0 + 0.22 * Math.sin(ang * 3.0 + 0.6) + 0.14 * Math.cos(ang * 5.0 - 1.1) + 0.08 * Math.sin(ang * 7.0 + 2.0);
      const flatY = Math.pow(Math.max(0, py), 1.65) * (0.85 + 0.28 * Math.sin(ang * 4.0 + rHoriz * 2.5));
      pos.setXYZ(i, px * noiseR, flatY, pz * noiseR);
      cMix.copy(cCenter).lerp(cRim, Math.min(1, rHoriz * 1.1));
      cols[i * 3] = cMix.r;
      cols[i * 3 + 1] = cMix.g;
      cols[i * 3 + 2] = cMix.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return tracker.geo(g);
  })();
  const rootSkirtMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: groundTex,
    vertexColors: true,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.01,
  }));
  const trees = [];
  const backTreeRoots = [];
  treeDefs.forEach((td) => {
    const t = H.createStylizedTree(tracker, { style: td.style, scale: td.s, seed: td.seed });
    t.group.name = `memorial_tree_${td.style}_${td.seed}`;
    // 在局部原点先执行树冠离枝收紧，确保零高空孤立绿色碎片！
    tightenStylizedTreeCanopy(t.group, td.s);
    const groundY = sampleBackSlopeY(td.x, td.z);
    // 后排斜坡树根稳稳深扎土层（-0.42m），前中排白桦与乔木稳扎（-0.18m），彻底杜绝树干浮空！
    const sinkY = td.z < -9.5 ? 0.42 : 0.18;
    t.group.position.set(td.x, groundY - sinkY, td.z);
    if (td.ax || td.ay || td.az) {
      t.group.scale.set(td.ax || 1, td.ay || 1, td.az || 1);
    }
    group.add(t.group);
    if (td.z < -9.5) {
      backTreeRoots.push({ x: td.x, y: groundY, z: td.z, s: td.s });
      // 压扁无规则噪波草坡根脚裙边平滑融地，零土包、零浮腿！
      const skirt = new THREE.Mesh(rootSkirtGeo, rootSkirtMat);
      skirt.position.set(td.x, groundY - 0.04, td.z);
      skirt.rotation.y = td.seed * 1.73;
      skirt.scale.set(1.68 * td.s, 0.15 * td.s, 1.48 * td.s);
      skirt.receiveShadow = true;
      group.add(skirt);
      if (typeof H.createContactShadowDecal === 'function') {
        const sh = H.createContactShadowDecal(tracker, {
          w: 3.15 * td.s,
          d: 2.55 * td.s,
          opacity: 0.34,
          y: groundY + 0.032,
          color: 0x121d28,
          shape: 'oval',
        });
        sh.position.x = td.x;
        sh.position.z = td.z;
        group.add(sh);
      }
    } else if (typeof H.createContactShadowDecal === 'function') {
      // 中景白桦及前中排树干底部专属深色接触压暗 AO（同步识别 birch / birchGold / birchGreen，强化右侧石灯后方金桦与 (-8.5,-6.2) 扎实咬地！）
      const trunkBaseY = sampleTerrainY(td.x, td.z);
      const isBirch = td.style === 'birch' || td.style === 'birchGold' || td.style === 'birchGreen';
      const trunkAo = H.createContactShadowDecal(tracker, {
        w: (isBirch ? 1.56 : 1.78) * td.s,
        d: (isBirch ? 1.38 : 1.54) * td.s,
        opacity: isBirch ? 0.44 : 0.36,
        y: trunkBaseY + 0.014,
        color: 0x101824,
        shape: 'oval',
      });
      trunkAo.name = isBirch ? 'birch_trunk_contact_ao' : 'tree_trunk_contact_ao';
      trunkAo.position.x = td.x;
      trunkAo.position.z = td.z;
      group.add(trunkAo);
    }
    trees.push(t);
  });

  // 8b. 主视野白桦与红枫根际自然落叶/苔石接地环（强化树干与草坡的自然过渡，零突兀直插感）
  if (typeof H.createGroundScatterCluster === 'function') {
    [
      { x: -7.25, z: -7.25, type: 'leaves', color: 0xdcb868, count: 14, radius: 1.35, seed: 844 },
      { x: -3.25, z: -8.85, type: 'leaves', color: 0xc95238, count: 16, radius: 1.45, seed: 845 },
      { x: 4.35,  z: -6.35, type: 'leaves', color: 0xdcb868, count: 14, radius: 1.30, seed: 846 },
      { x: 6.3,   z: -8.4,  type: 'leaves', color: 0xc95238, count: 16, radius: 1.45, seed: 847 },
      { x: -7.25, z: -7.15, type: 'pebbles', color: 0x7c8a98, count: 6, radius: 0.85, seed: 848 },
      { x: 4.35,  z: -6.25, type: 'pebbles', color: 0x7c8a98, count: 6, radius: 0.85, seed: 849 },
    ].forEach((rs) => {
      const gy = sampleBackSlopeY(rs.x, rs.z);
      const cl = H.createGroundScatterCluster(tracker, {
        type: rs.type,
        count: rs.count,
        radius: rs.radius,
        scale: 0.82,
        color: rs.color,
        seed: rs.seed,
        y: 0.016,
      });
      cl.position.set(rs.x, gy, rs.z);
      group.add(cl);
    });
  }

  // 9. 后排实景树根 3A 体积灌木裙边 + 中远景霜青/冷绿低灌花带（打散高低宽窄与间隙，打破横排规律感！）
  const woodlandBushes = [];
  {
    const rngB = createRng(77319);
    const rootShrubGroup = new THREE.Group();
    rootShrubGroup.name = 'memorial_back_tree_root_shrubs';
    const deepForestPal = [0x82b88e, 0x8ec298, 0x76ac84, 0x98c8a0, 0x6ea07c];

    // 9A. 紧贴左右两翼后排实景树根前缘（z = -8.8..-11.6）
    for (let b = 0; b < backTreeRoots.length; b++) {
      const br = backTreeRoots[b];
      const sz = Math.max(-11.4, Math.min(-8.8, br.z + 0.85));
      const sx = br.x + (rngB() - 0.5) * 0.55;
      const gy = sampleBackSlopeY(sx, sz);
      const hVar = 0.68 + (b % 3) * 0.22 + rngB() * 0.24;
      const bush = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: 'oak',
        width: (1.75 + rngB() * 0.95) * br.s,
        height: hVar * br.s,
        depth: (1.22 + rngB() * 0.52) * br.s,
        layers: 6,
        seed: 710 + b * 19,
        color: deepForestPal[b % deepForestPal.length],
        swayAmp: 0.022,
        withShadow: false,
      });
      bush.position.set(sx, gy - 0.08, sz);
      bush.rotation.y = rngB() * Math.PI * 2;
      rootShrubGroup.add(bush);
      woodlandBushes.push(bush);
    }
    group.add(rootShrubGroup);

    // 9B. 中远景霜青/冷绿低灌与淡蓝霜花过渡带（高低 0.48..1.14m 起伏破形 + 不规则间距，柔和衔接绿草坡与雪峰！）
    const frostBeltGroup = new THREE.Group();
    frostBeltGroup.name = 'memorial_midfar_frost_shrub_belt';
    const coolGreenPal = [0x9ac6b2, 0xa8d0c2, 0xb2d6ce, 0x9ec8ba, 0xb6d4dc];
    const frostBloomPal = [0xc0dced, 0xccdff0, 0xd8e8f8, 0xe4eefc, 0xd4def2];

    // 前层高低错落冷绿-霜青低灌带（z = -12.0..-14.6）
    let frontIdx = 0;
    for (let x = -21.5; x <= 21.6; x += 3.6 + (frontIdx % 3) * 1.15) {
      const jx = x + (rngB() - 0.5) * 1.15;
      const zFront = -12.1 - rngB() * 2.2 - (Math.abs(jx) < 7.5 ? 0.55 : 0.0);
      const gy = sampleBackSlopeY(jx, zFront);
      const lowBush = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: 'cedar',
        width: 2.3 + rngB() * 2.1,
        height: 0.48 + rngB() * 0.64,
        depth: 1.25 + rngB() * 0.72,
        layers: 6,
        seed: 820 + frontIdx * 13,
        color: coolGreenPal[frontIdx % coolGreenPal.length],
        swayAmp: 0.018,
        withShadow: false,
      });
      lowBush.position.set(jx, gy - 0.06, zFront);
      lowBush.rotation.y = (rngB() - 0.5) * 0.55;
      frostBeltGroup.add(lowBush);
      woodlandBushes.push(lowBush);
      frontIdx++;
    }

    // 后层不规则霜蓝-雪白开花低灌花带（z = -14.8..-17.6）
    let backIdx = 0;
    for (let x = -20.0; x <= 20.2; x += 3.8 + (backIdx % 3) * 1.2) {
      const jx2 = x + (rngB() - 0.5) * 1.25;
      const zBack = -14.8 - rngB() * 2.5;
      const gy2 = sampleBackSlopeY(jx2, zBack);
      const frostShrub = H.createFloweringShrub(tracker, {
        style: 'frostBloom',
        width: 2.5 + rngB() * 2.2,
        height: 0.54 + rngB() * 0.62,
        depth: 1.35 + rngB() * 0.65,
        layers: 6,
        seed: 940 + backIdx * 17,
        color: frostBloomPal[backIdx % frostBloomPal.length],
        blossomColors: [0xf0f9ff, 0xd8e8fb, 0xbce0fd],
        blossomCount: 8,
        swayAmp: 0.016,
        withShadow: false,
      });
      frostShrub.position.set(jx2, gy2 - 0.05, zBack);
      frostShrub.rotation.y = (rngB() - 0.5) * 0.55;
      frostBeltGroup.add(frostShrub);
      woodlandBushes.push(frostShrub);
      backIdx++;
    }
    group.add(frostBeltGroup);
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
  farForest1.userData.isDistantCutout = true;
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
  farForest2.userData.isDistantCutout = true;
  group.add(farForest2);

  // 10. 浅水岸泥区有机弯曲 5 点芦苇与香蒲（严格从水内浅泥区生发，100% 避开所有池岸溪石与桥体，绝不穿石！）
  const reedsGroup = new THREE.Group();
  const reedMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b7c46, roughness: 0.78 }));
  const reedBladeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b9454, roughness: 0.74, side: THREE.DoubleSide }));
  const reedHeadMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6f4d32, roughness: 0.88 }));
  // 丰润绒状纺锤香蒲穗几何体（LatheGeometry，原点于底端，精准贴合弯曲芦苇梢端切向！）
  const reedHeadGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.024, 0.025),
    new THREE.Vector2(0.030, 0.10),
    new THREE.Vector2(0.028, 0.18),
    new THREE.Vector2(0.018, 0.225),
    new THREE.Vector2(0.003, 0.245),
  ], 8));
  // 细长拱弧水边莎草叶片几何体
  const sedgeBladeGeo = tracker.geo((() => {
    const g = new THREE.PlaneGeometry(0.052, 0.92, 1, 7);
    const gp = g.attributes.position;
    for (let i = 0; i < gp.count; i++) {
      const px = gp.getX(i);
      const py = gp.getY(i);
      const t = Math.max(0, Math.min(1, (py + 0.46) / 0.92));
      const taper = Math.pow(1.0 - t, 0.78);
      gp.setXYZ(i, px * taper, t * 0.86 - Math.pow(t, 2.3) * 0.16, Math.pow(t, 1.8) * 0.34);
    }
    g.computeVertexNormals();
    return g;
  })());

  // 严格检测某世界坐标是否位于林池浅水内缘且彻底避开全部溪石、汀步石与木桥
  function isClearWaterMarginForReed(wx, wz, boulderPad = 0.48) {
    if (!isInPond(wx, wz, -0.35)) return false;
    // 避开木桥桥身与桥头支柱
    if (Math.abs(wz) < 1.88 && Math.abs(wx - POND_CENTER_X) < 3.55) return false;
    // 避开全部 5 块池面汀步石
    for (let i = 0; i < steppingStones.length; i++) {
      if (Math.hypot(wx - steppingStones[i][0], wz - steppingStones[i][1]) < 0.85) return false;
    }
    // 严格避开全场景全部岸石、路缘石、汀步石与界石簇（零穿石数学保证！）
    if (hitsAnyRock(wx, wz, Math.max(0.32, boulderPad))) return false;
    return true;
  }

  // 预设 8 处浅水内湾芦苇簇（位于溪石内圈浅泥水域 r ≈ 2.85..3.15m，避开桥体与汀步石）
  const reedAngles = [2.42, 2.02, 1.48, 0.78, -0.58, -1.25, -2.08, -2.55];
  const reedTufts = [];
  const upAxis = new THREE.Vector3(0, 1, 0);
  reedAngles.forEach((ang, ci) => {
    let rx = POND_CENTER_X + Math.cos(ang) * 2.95;
    let rz = -0.65 + Math.sin(ang) * 3.05;
    // 若附近有溪石则平滑向池心浅水内收，直至完全净空
    let safe = isClearWaterMarginForReed(rx, rz, 0.56);
    for (let step = 0; !safe && step < 6; step++) {
      rx += (POND_CENTER_X - rx) * 0.14;
      rz += (-0.65 - rz) * 0.14;
      safe = isClearWaterMarginForReed(rx, rz, 0.56);
    }
    if (!safe) return;

    const tuft = new THREE.Group();
    tuft.position.set(rx, -0.18, rz);
    const leanToWaterX = (POND_CENTER_X - rx) * 0.06;
    const leanToWaterZ = (-0.65 - rz) * 0.06;

    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + ci * 0.8 + (rng() - 0.5) * 0.4;
      const rad = 0.06 + rng() * 0.16;
      const ox = Math.cos(a) * rad;
      const oz = Math.sin(a) * rad;
      if (!isClearWaterMarginForReed(rx + ox, rz + oz, 0.40)) continue;

      const h = 0.86 + rng() * 0.42;
      const bendX = leanToWaterX + Math.cos(a) * (0.12 + rng() * 0.14);
      const bendZ = leanToWaterZ + Math.sin(a) * (0.12 + rng() * 0.14);
      // 5 点自然弧弯渐细芦苇秆
      const stalkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ox, 0, oz),
        new THREE.Vector3(ox + bendX * 0.14, h * 0.28, oz + bendZ * 0.14),
        new THREE.Vector3(ox + bendX * 0.40, h * 0.58, oz + bendZ * 0.40),
        new THREE.Vector3(ox + bendX * 0.74, h * 0.84, oz + bendZ * 0.74),
        new THREE.Vector3(ox + bendX * 1.05, h * 1.00, oz + bendZ * 1.05),
      ]);
      const stalkMesh = new THREE.Mesh(
        createTaperedOrganicBranchGeo(THREE, tracker, stalkCurve, 0.017, 0.0055, 10, 6, 0, ci * 3.1 + k),
        reedMat
      );
      tuft.add(stalkMesh);

      if (k % 2 === 0) {
        const tipPt = stalkCurve.getPoint(0.76);
        const tipTang = stalkCurve.getTangent(0.76).normalize();
        const head = new THREE.Mesh(reedHeadGeo, reedHeadMat);
        head.position.copy(tipPt);
        head.quaternion.setFromUnitVectors(upAxis, tipTang);
        tuft.add(head);
      }

      // 伴生优雅外拱水岸莎草细叶
      const blade = new THREE.Mesh(sedgeBladeGeo, reedBladeMat);
      blade.position.set(ox, 0.04, oz);
      blade.rotation.set(0.08 + rng() * 0.18, a + (rng() - 0.5) * 0.6, 0);
      const bsc = 0.72 + rng() * 0.42;
      blade.scale.set(bsc, bsc, bsc);
      tuft.add(blade);
    }
    if (tuft.children.length > 0) {
      reedsGroup.add(tuft);
      reedTufts.push({ group: tuft, phase: ci * 0.85 });
    }
  });
  // 南岸左右岸角水岸莎草（严格接入 allRockObstacles 碰撞排斥，自动微调至距全部岸石与汀步石 >= rockRadius + 0.30m，0 叶片穿石！）
  const southSedgeCenters = [
    [POND_CENTER_X - 3.68, 2.38], [POND_CENTER_X - 3.24, 2.86],
    [POND_CENTER_X - 2.68, 3.26], [POND_CENTER_X + 2.74, 3.16],
    [POND_CENTER_X + 3.28, 2.74], [POND_CENTER_X + 3.74, 2.20],
  ];
  southSedgeCenters.forEach(([rawSx, rawSz], si) => {
    let sx = rawSx;
    let sz = rawSz;
    // 若靠近南岸驳石，先沿向池心/向草岸外缘安全微调至完全净空
    let safe = !hitsAnyRock(sx, sz, 0.36);
    for (let step = 0; !safe && step < 8; step++) {
      const toCenterX = POND_CENTER_X - sx;
      const toCenterZ = -0.65 - sz;
      const len = Math.hypot(toCenterX, toCenterZ) || 1;
      const sign = step < 4 ? 1 : -1;
      const distPush = ((step % 4) + 1) * 0.22;
      sx = rawSx + (toCenterX / len) * distPush * sign;
      sz = rawSz + (toCenterZ / len) * distPush * sign;
      safe = !hitsAnyRock(sx, sz, 0.36);
    }
    const tooCloseStep = steppingStones.some((st) => Math.hypot(sx - st[0], sz - st[1]) < 1.15);
    if (!safe || tooCloseStep) return;

    const tuft = new THREE.Group();
    tuft.position.set(sx, -0.04, sz);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + si * 0.7;
      const bsc = 0.44 + (k % 3) * 0.11;
      const ox = Math.cos(a) * 0.07;
      const oz = Math.sin(a) * 0.07;
      // 校验每片莎草根部与外拱叶尖（sedgeBladeGeo 沿局部 +Z 弯拱约 0.34*bsc）绝不穿透任何岸石
      const tipX = sx + ox + Math.sin(a) * 0.34 * bsc;
      const tipZ = sz + oz + Math.cos(a) * 0.34 * bsc;
      if (hitsAnyRock(sx + ox, sz + oz, 0.28) || hitsAnyRock(tipX, tipZ, 0.26)) continue;
      const blade = new THREE.Mesh(sedgeBladeGeo, reedBladeMat);
      blade.position.set(ox, 0.0, oz);
      blade.rotation.set(0.16 + (k % 3) * 0.12, a, 0);
      blade.scale.set(bsc, bsc * 0.85, bsc);
      tuft.add(blade);
    }
    if (tuft.children.length > 0) {
      reedsGroup.add(tuft);
      reedTufts.push({ group: tuft, phase: 4.5 + si * 0.72 });
    }
  });
  group.add(reedsGroup);

  // 散落水面的带脉络缺口天然荷叶（已接入汀步石与岸岩硬避让，确保全部静态荷叶与汀步石净距 >= 0.45m 零穿石！）
  const lilyPadGeo = createNotchedLilyPadGeo(THREE, tracker, 0.36);
  const lilyPadMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createVeinedLilyPadTex(THREE, tracker),
    color: 0xffffff,
    roughness: 0.68,
    side: THREE.DoubleSide,
  }));
  [
    [POND_CENTER_X - 2.65, -2.05, 1.05], [POND_CENTER_X - 1.95, -2.55, 0.85],
    [POND_CENTER_X + 1.88, -2.72, 1.02], [POND_CENTER_X + 2.52, -2.15, 0.82],
    [POND_CENTER_X - 1.48, -1.52, 0.92], [POND_CENTER_X + 1.42, -1.62, 0.96],
    [POND_CENTER_X - 0.72, -3.32, 0.88], [POND_CENTER_X + 0.78, -3.08, 0.94],
  ].forEach(([lx, lz, ls], i) => {
    const padR = 0.36 * ls;
    // 严格保证与全部汀步石外缘净距 >= 0.45m 且不压穿池岸岩块
    const hitsStepping = steppingStones.some((st) => Math.hypot(lx - st[0], lz - st[1]) < st[2] * 0.62 + padR + 0.45);
    const hitsBoulder = pondBoulderList.some((b) => Math.hypot(lx - b.x, lz - b.z) < b.rad + padR + 0.25);
    if (hitsStepping || hitsBoulder) return;
    const lp = new THREE.Mesh(lilyPadGeo, lilyPadMat);
    lp.position.set(lx, -0.125, lz);
    lp.rotation.y = i * 1.3;
    lp.scale.setScalar(ls);
    group.add(lp);
  });

  // 9 盏漂浮荷花莲灯系统挂载（实体已于林池水面段前置构建并接入真实 3D 灯笼倒影系统）
  group.add(lotusSystem.group);

  // 11. 毕业生雪花石膏精雕纪念石碑（纯浅刻霜百合与三颗星浮雕，零路牌零文字）、长椅、落叶堆
  const steleAndSign = new THREE.Group();
  group.add(steleAndSign);

  // 毕业生雪花石膏精雕纪念石碑（左段黄金三分位 x: -8.7, z: -1.85，纯浅刻霜百合与三颗星浮雕线条 + 倒角石框！）
  const steleGroup = new THREE.Group();
  steleGroup.position.set(-8.7, 0, -1.85);
  steleGroup.rotation.y = 0.16;
  const steleTexPack = createGraduateSteleTex(THREE, tracker, H);
  const steleMarble = resolveCarvedMarbleSuite(THREE, tracker, worldTex, 2, 2);
  const steleStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6eff9,
    ...(steleMarble.map ? { map: steleMarble.map } : {}),
    ...(steleMarble.normalMap ? { normalMap: steleMarble.normalMap, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    ...(steleMarble.roughnessMap ? { roughnessMap: steleMarble.roughnessMap } : {}),
    roughness: 0.46,
    metalness: 0.05,
  }));
  // 精磨雪花石膏碑面：待机黄昏 emissiveIntensity = 0.0 零白光漂白，仅交互共鸣时微亮皇家蓝符文！
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTexPack.baseTex,
    emissiveMap: steleTexPack.runeTex,
    emissive: new THREE.Color(0x2563eb),
    emissiveIntensity: 0.0,
    roughness: 0.48,
    metalness: 0.04,
  }));

  const stelePedestal1 = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.48, 0.18, 0.74, 0.03), steleStoneMat);
  stelePedestal1.position.y = 0.09;
  const stelePedestal = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.28, 0.20, 0.58, 0.028), steleStoneMat);
  stelePedestal.position.y = 0.26;
  const steleBody = new THREE.Mesh(createBeveledStoneBoxGeo(THREE, tracker, 1.08, 1.72, 0.32, 0.03), steleStoneMat);
  steleBody.position.y = 1.14;
  steleBody.castShadow = true;
  // 精准弧顶半圆柱 + 雕花眉檐环 + 增厚至 0.048 的立体倒角石框严密包裹内嵌碑面（零悬空缝！）
  const steleCap = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.53, 0.53, 0.32, 24, 1, false, Math.PI * 0.5, Math.PI)),
    steleStoneMat
  );
  steleCap.rotation.x = Math.PI * 0.5;
  steleCap.position.y = 2.00;
  const steleArchHood = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.55, 0.048, 8, 24, Math.PI)), steleStoneMat);
  steleArchHood.position.set(0, 2.00, 0.14);
  // 增厚至 0.048 位于 z = 0.174（覆盖 z ∈ [0.150, 0.198]）严密咬合碑体与碑面（z = 0.166），零悬空缝！
  const steleBezel = new THREE.Group();
  steleBezel.name = 'graduate_stele_bezel';
  steleBezel.position.set(0, 1.16, 0.174);
  const frameBarH = createBeveledStoneBoxGeo(THREE, tracker, 1.06, 0.056, 0.048, 0.008);
  const frameBarV = createBeveledStoneBoxGeo(THREE, tracker, 0.056, 1.62, 0.048, 0.008);
  const bzTop = new THREE.Mesh(frameBarH, steleStoneMat);
  bzTop.position.set(0, 0.805, 0);
  const bzBot = new THREE.Mesh(frameBarH, steleStoneMat);
  bzBot.position.set(0, -0.805, 0);
  const bzLeft = new THREE.Mesh(frameBarV, steleStoneMat);
  bzLeft.position.set(-0.505, 0, 0);
  const bzRight = new THREE.Mesh(frameBarV, steleStoneMat);
  bzRight.position.set(0.505, 0, 0);
  steleBezel.add(bzTop, bzBot, bzLeft, bzRight);

  const steleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.96, 1.56)), steleFaceMat);
  steleFace.name = 'graduate_stele_face';
  steleFace.position.set(0, 1.16, 0.166);
  steleGroup.add(stelePedestal1, stelePedestal, steleBody, steleCap, steleArchHood, steleBezel, steleFace);

  // 石碑拂苔时上浮的 28 枚星蓝微尘粒子（待机时严格隐藏 visible=false 且 scale=0，杜绝左侧边缘探出菱形碎片！）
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
  dustInst.name = 'graduate_stele_dust';
  dustInst.visible = false;
  const steleDust = [];
  for (let i = 0; i < dustCount; i++) {
    steleDust.push({
      active: false,
      x: 0,
      y: -20,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 2.2,
    });
    dummy.position.set(0, -20, 0);
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    dustInst.setMatrixAt(i, dummy.matrix);
  }
  dustInst.instanceMatrix.needsUpdate = true;
  steleGroup.add(dustInst);
  steleAndSign.add(steleGroup);

  function triggerSteleDust() {
    dustInst.visible = true;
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

  // 精雕雪瓷花岗石供奉水钵 + 编织林间鲜花花环 + 圆润苔石界石簇（彻底替代圆柱蛋糕木桩与塑料钮扣蘑菇！）
  const offeringBasinWaterMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc2e6ff,
    emissive: new THREE.Color(0x60a5fa),
    emissiveIntensity: 0.24,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.9,
  }));
  const wreathVineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2b6e42, roughness: 0.72 }));
  const wreathLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x45945c, roughness: 0.64, side: THREE.DoubleSide }));
  const wreathWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf6fbff, roughness: 0.42, side: THREE.DoubleSide }));
  const wreathBlueMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.44, side: THREE.DoubleSide }));
  const wreathLeafGeo = createSculptedLaurelLeafGeo(THREE, tracker, 0.056, 0.13);
  const wreathRosetteGeo = createCarvedStoneRosetteGeo(THREE, tracker);

  function buildWovenFloralWreath(radius = 0.34) {
    const wg = new THREE.Group();
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius, 0.036, 8, 22)), wreathVineMat);
    ring.rotation.x = Math.PI * 0.5;
    wg.add(ring);
    const leafN = 14;
    for (let k = 0; k < leafN; k++) {
      const a = (k / leafN) * Math.PI * 2;
      const lf = new THREE.Mesh(wreathLeafGeo, k % 2 === 0 ? wreathVineMat : wreathLeafMat);
      lf.position.set(Math.cos(a) * radius, 0.024, Math.sin(a) * radius);
      lf.rotation.set(0.72, -a + 0.35, 0.24);
      lf.scale.setScalar(0.88);
      wg.add(lf);
      if (k % 2 === 0) {
        const fl = new THREE.Mesh(wreathRosetteGeo, k % 4 === 0 ? wreathWhiteMat : wreathBlueMat);
        fl.position.set(Math.cos(a + 0.16) * (radius + 0.015), 0.042, Math.sin(a + 0.16) * (radius + 0.015));
        fl.rotation.x = -Math.PI * 0.5 + (k % 3 - 1) * 0.18;
        fl.scale.setScalar(0.74);
        wg.add(fl);
      }
    }
    return wg;
  }

  // 11A. 雕花雪瓷石供奉钵（移至林径南侧开阔草坪 (-4.15, 2.30)，与全部石灯柱、围墙、长凳与祈愿拱架保持 >= 2.15m 充裕净距！）
  {
    const vesselGroup = new THREE.Group();
    vesselGroup.name = 'memorial_offering_vessel';
    vesselGroup.position.set(-4.15, 0, 2.30);

    const vPlinth = new THREE.Mesh(createOctagonalPlinthGeo(THREE, tracker, 0.44, 0.12, 0.022), steleStoneMat);
    vPlinth.receiveShadow = true;
    const vPedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.28, 0.0),
      new THREE.Vector2(0.22, 0.08),
      new THREE.Vector2(0.14, 0.20),
      new THREE.Vector2(0.16, 0.34),
      new THREE.Vector2(0.32, 0.46),
      new THREE.Vector2(0.40, 0.56),
      new THREE.Vector2(0.38, 0.60),
      new THREE.Vector2(0.32, 0.58),
      new THREE.Vector2(0.26, 0.50),
      new THREE.Vector2(0.002, 0.48),
    ], 16)), steleStoneMat);
    vPedestal.position.y = 0.11;
    vPedestal.castShadow = true;
    vPedestal.receiveShadow = true;

    const vGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.385, 0.015, 8, 28)), lanternGoldMat);
    vGoldRim.rotation.x = Math.PI * 0.5;
    vGoldRim.position.y = 0.695;
    // 钵颈香槟金双箍与 8 道雕花雪瓷柱棱（告别光滑车床白碗！）
    const vNeckGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.012, 8, 20)), lanternGoldMat);
    vNeckGold.rotation.x = Math.PI * 0.5;
    vNeckGold.position.y = 0.44;
    const vPlinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.39, 0.014, 6, 8)), lanternGoldMat);
    vPlinthGold.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
    vPlinthGold.position.y = 0.125;
    const vRibGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 6));
    for (let vr = 0; vr < 8; vr++) {
      const va = (vr / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(vRibGeo, steleStoneMat);
      rib.position.set(Math.cos(va) * 0.152, 0.33, Math.sin(va) * 0.152);
      vesselGroup.add(rib);
    }

    const vWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.33, 24)), offeringBasinWaterMat);
    vWater.rotation.x = -Math.PI * 0.5;
    vWater.position.y = 0.655;

    // 钵面轻浮 3 枚雪白纪念花瓣
    for (let p = 0; p < 3; p++) {
      const pa = p * 2.1 + 0.4;
      const pet = new THREE.Mesh(wreathRosetteGeo, p === 1 ? wreathBlueMat : wreathWhiteMat);
      pet.position.set(Math.cos(pa) * 0.14, 0.665, Math.sin(pa) * 0.14);
      pet.rotation.x = -Math.PI * 0.5;
      pet.scale.setScalar(0.68);
      vesselGroup.add(pet);
    }

    // 围绕底座石坛的编织鲜花花环
    const baseWreath = buildWovenFloralWreath(0.34);
    baseWreath.position.y = 0.135;
    vesselGroup.add(vPlinth, vPedestal, vGoldRim, vNeckGold, vPlinthGold, vWater, baseWreath);

    // 钵旁稳固嵌入土表的 3 块天然花岗界石 + 严格接入 hitsAnyRock 避石排斥的翠绿羽状林蕨（0 株穿石！）
    vesselRockDefs.forEach(([bx, by, bz, sc], bi) => {
      const rk = new THREE.Mesh(bi % 2 === 0 ? mossRockGeo : mossRockGeoC, mossRockMat);
      rk.position.set(bx, by, bz);
      rk.scale.set(sc * 1.22, sc * 0.58, sc * 1.06);
      rk.rotation.y = bi * 1.7 + 0.5;
      rk.receiveShadow = true;
      vesselGroup.add(rk);
    });
    for (let f = 0; f < 5; f++) {
      const baseA = (f / 5) * Math.PI * 2 + 0.45;
      const fernRad = 1.03 + (f % 3) * 0.06;
      const fSc = 0.54;
      let placed = false;
      for (let shift = 0; shift < 8 && !placed; shift++) {
        const fa = baseA + shift * 0.34;
        const lx = Math.cos(fa) * fernRad;
        const lz = Math.sin(fa) * fernRad;
        const wx = vesselCenter[0] + lx;
        const wz = vesselCenter[1] + lz;
        const ry = Math.PI * 0.5 - fa;
        const tipX = wx + Math.sin(ry) * 0.42 * fSc;
        const tipZ = wz + Math.cos(ry) * 0.42 * fSc;
        if (hitsAnyRock(wx, wz, 0.28) || hitsAnyRock(tipX, tipZ, 0.26)) continue;
        const fn = new THREE.Mesh(bankFernGeo, bankFernMat);
        fn.position.set(lx, 0.01, lz);
        fn.rotation.set(-0.14, ry, 0);
        fn.scale.setScalar(fSc);
        vesselGroup.add(fn);
        placed = true;
      }
    }
    group.add(vesselGroup);
  }

  // 11B. 其余 3 处林下自然花岗界石簇与严避岩石外缘的翠绿羽状林蕨（dist >= rockRadius + 0.28m，并同步避开祈愿台与纪念坛八角白石基座！）
  boundaryClusterDefs.forEach(({ mx, mz, withWreath, rocks }, ci) => {
    const cluster = new THREE.Group();
    cluster.position.set(mx, 0, mz);
    rocks.forEach(([ox, oy, oz, sc], bi) => {
      const rk = new THREE.Mesh(bi % 2 === 0 ? mossRockGeo : mossRockGeoC, bi === 0 ? mossRockMat : pebbleMat);
      rk.position.set(ox, oy, oz);
      rk.scale.set(sc * 1.28, sc * 0.60, sc * 1.08);
      rk.rotation.y = ci * 1.9 + bi * 1.3;
      rk.receiveShadow = true;
      cluster.add(rk);
    });
    for (let f = 0; f < 4; f++) {
      const baseA = ci * 0.8 + (f / 4) * Math.PI * 2;
      const fSc = 0.50;
      let placed = false;
      for (let radTry = 0; radTry < 4 && !placed; radTry++) {
        const rad = 0.96 + radTry * 0.14;
        const fa = baseA + radTry * 0.22;
        const lx = Math.cos(fa) * rad;
        const lz = Math.sin(fa) * rad;
        const wx = mx + lx;
        const wz = mz + lz;
        const ry = Math.PI * 0.5 - fa;
        const tipX = wx + Math.sin(ry) * 0.42 * fSc;
        const tipZ = wz + Math.cos(ry) * 0.42 * fSc;
        if (hitsAnyRock(wx, wz, 0.28) || hitsAnyRock(tipX, tipZ, 0.26)) continue;
        // R9：严格避开祈愿台八角白石基座 (-6.35, -3.35) 与三姐妹纪念坛八角基座 (-2.0, -3.4)，根治东南/西南斜边底沿紧贴蕨叶
        if (Math.hypot(wx + 6.35, wz + 3.35) < 1.80 || Math.hypot(tipX + 6.35, tipZ + 3.35) < 1.55) continue;
        if (Math.hypot(wx - TREE_CENTER_X, wz + 3.4) < 3.60 || Math.hypot(tipX - TREE_CENTER_X, tipZ + 3.4) < 3.40) continue;
        const fn = new THREE.Mesh(bankFernGeo, bankFernMat);
        fn.position.set(lx, 0.01, lz);
        fn.rotation.set(-0.12, ry, 0);
        fn.scale.setScalar(fSc);
        cluster.add(fn);
        placed = true;
      }
    }
    if (withWreath) {
      const smallWreath = buildWovenFloralWreath(0.24);
      smallWreath.position.set(0.10, 0.14, 0.16);
      smallWreath.rotation.set(0.32, 0.4, -0.18);
      cluster.add(smallWreath);
    }
    group.add(cluster);
  });

  // 两张优雅木长椅（中央长椅右后移至 2.10, 0, -2.45, ry: -0.16 彻底告别切入底层八角石阶 octStep1！）
  const bench1 = H.createWoodenBench(tracker, { scale: 1.0 });
  bench1.position.set(2.10, 0, -2.45);
  bench1.rotation.y = -0.16;
  const bench2 = H.createWoodenBench(tracker, { scale: 1.0 });
  bench2.position.set(15.15, 0, -1.75);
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
    const rad = rng() * 2.5;
    const lx = -14.6 + Math.cos(ang) * rad;
    const lz = -2.1 + Math.sin(ang) * rad * 0.8;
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
   * 阶段三【高质量化】：克制柔和的丁达尔体积光柱（消除右上角僵硬白条）、GLSL 清透银青薄雾、纤巧星芒萤火虫群
   * -------------------------------------------------------------------------- */

  // 12. 3 道极其柔和克制的林隙光束（移除最右端易产生右上角僵硬白条的斜柱，压低可读性增益）
  const shaftSpecs = [
    { x: -12.2, y: 6.4, z: -5.2, topR: 0.85, botR: 2.35, h: 12.2, rx: 0.22, rz: -0.24 },
    { x: TREE_CENTER_X, y: 6.8, z: -5.2, topR: 0.95, botR: 2.65, h: 12.6, rx: 0.18, rz: -0.20 },
    { x: POND_CENTER_X - 0.8, y: 6.5, z: -3.2, topR: 0.90, botR: 2.55, h: 12.4, rx: 0.18, rz: -0.20 },
  ];
  const shafts = shaftSpecs.map((sf) => {
    const s = H.createVolumetricShaft(tracker, {
      topR: sf.topR,
      botR: sf.botR,
      height: sf.h,
      color: 0xffe4be,
      opacity: 0.055,
      readabilityBoost: 0.62,
      streakIntensity: 0.45,
    });
    s.mesh.position.set(sf.x, sf.y, sf.z);
    s.mesh.rotation.set(sf.rx, 0, sf.rz);
    group.add(s.mesh);
    return s;
  });

  // 13. 3 条轻薄清透冰蓝/银青林间薄雾（绝不发褐！）
  const mistMat = createForestMistShader(THREE, tracker);
  const mistPlanes = [
    { x: -8.5, y: 1.10, z: -8.8, w: 22, h: 2.6 },
    { x: 6.5,  y: 1.05, z: -8.2, w: 24, h: 2.5 },
    { x: 0.0,  y: 1.20, z: -13.6, w: 36, h: 3.0 },
  ];
  mistPlanes.forEach((mp) => {
    const m = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(mp.w, mp.h)), mistMat);
    m.position.set(mp.x, mp.y, mp.z);
    m.renderOrder = -2;
    group.add(m);
  });

  // 14. 140 只纤巧香槟金 + 冰青星芒萤火虫群
  const fireflies = createFireflySwarm(THREE, tracker, 140);
  group.add(fireflies.points);

  /* --------------------------------------------------------------------------
   * 阶段四【创意化】：4 个层次丰满的微交互与 2 项独一无二的创意多阶段演出
   *                   全部配备 H.createFloorMarker 地面引导标记
   * -------------------------------------------------------------------------- */
  const interactionMarkers = [];
  function addHotspotMarker(x, z, color, opts = {}) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.72, isPortal: false });
    m.group.position.set(x, 0, z);
    let gemMesh = null;
    let ringMesh = null;
    m.group.traverse((ch) => {
      if (ch.isMesh && ch.geometry) {
        if (ch.geometry.type === 'OctahedronGeometry') gemMesh = ch;
        else if (ch.geometry.type === 'PlaneGeometry') ringMesh = ch;
      }
    });
    const fadeByDist = !!opts.fadeByDist;
    if (fadeByDist) {
      if (gemMesh) gemMesh.visible = false;
      m.group.visible = false;
    }
    group.add(m.group);
    interactionMarkers.push({ mk: m, x, z, gemMesh, ringMesh, fadeByDist });
  }

  // 全部 4 个交互点引导符阵统一启用远离隐藏、走近柔显（清零全部远景/悬空电子雷达圈！水池交互点落位于西桥头实地草地 y=0）
  addHotspotMarker(TREE_CENTER_X, -0.95, 0x93c5fd, { fadeByDist: true }); // ① 并肩的树·三姐妹铭牌祈愿
  addHotspotMarker(3.25, 1.45, 0x6ee7b7, { fadeByDist: true });           // ② 林池西桥头岸边草地·水波萤灯
  addHotspotMarker(-8.9, -1.1, 0xbae6fd, { fadeByDist: true });           // ③ 古木路标与毕业生刻字石碑
  addHotspotMarker(2.65, -1.2, 0xffd27d, { fadeByDist: true });           // ④ 点亮林间石灯笼阵·驱散暮雾

  // 交互演出的动态状态变量
  let wishIndex = 0;
  const sistersWhispers = [
    '轻触铭牌，霜蓝与暖金花瓣雨簌簌飘落——风里似乎响起贝阿特丽丝温柔的叮咛：「无论走得多远，姐姐永远是你的后盾。」',
    '蓝银丝带随风翩跹，漫林萤火盘旋聚拢——仿佛听见爱丽丝轻快的笑声：「……姐姐大人，等毕业了，我们一起去晒一整天太阳吧！」',
    '三姐妹纪念树微微发亮，双色萤火如星河环绕——希尔维亚轻轻合十双手：「愿这片风与花，永远替我们记住此刻的安宁与笑声。」',
    '两棵相倾的树冠交织出璀璨光雨——“贝阿特丽丝 · 爱丽丝 · 希尔维亚”，并肩的树将在每个春夏秋冬静静守望。',
  ];

  let steleIndex = 0;
  let steleGlowBoost = 0;
  const steleInscriptions = [
    '拂去青苔，石碑泛起淡蓝星辉——「星历 712：在阿斯拉的最后一场秋雨里，我们种下白桦，约定无论身在北境或王都，抬头所见皆是同一轮明月。」',
    '指尖轻触古木路标与刻痕——「星历 724：向左是温室里永不凋谢的北极铃兰与演武砂场，向右是星穹图书馆；愿每一位路过的学弟妹，都能找到悠闲度日的勇气。」',
    '碑文微光流转，露出最底行秀雅小字——「星历 735：若你在风雪里感到疲惫，就来纪念林听一听溪水与萤火吧。你已经做得很好了。」',
  ];

  let lanternsFullLit = false;
  let lanternWaveTimer = -1;
  let fogDispelLevel = 0;
  let lastPondRippledAt = -10;
  let lastNearPondRippleAt = -10;

  const interactables = [
    {
      id: 'sisters_tree_wish',
      label: '并肩的树·三姐妹铭牌祈愿',
      prompt: '按 [E] 轻触三姐妹铭牌祈愿',
      x: TREE_CENTER_X,
      z: -0.95,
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
      x: 3.25,
      z: 1.45,
      radius: 2.35,
      onInteract(api) {
        const res = lotusSystem.interact();
        if (water.uniforms && water.uniforms.uRippleColor) {
          water.uniforms.uRippleColor.value.setHex(res.theme.waterGlow);
        }
        water.triggerWave(POND_CENTER_X - 1.55, 0.88, { strength: 1.35 });
        water.triggerWave(POND_CENTER_X + 0.15, -0.55, { strength: 1.05 });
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
      x: 2.65,
      z: -1.2,
      radius: 2.35,
      onInteract(api) {
        lanternsFullLit = !lanternsFullLit;
        lanternWaveTimer = 0;
        if (lanternsFullLit) {
          api.playSfx('magic');
          api.triggerAtmospherePulse({ color: 0xffc86b, intensity: 5.4, x: 3.35, y: 2.2, z: -1.4 });
          api.notify('暖琥珀火光沿青石径波浪般依次点亮 8 座雪瓷哥特石灯柱，笼罩纪念林的暮雾随之温柔散开。', 4200);
        } else {
          api.playSfx('chime');
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.0, x: 3.35, y: 2.2, z: -1.4 });
          api.notify('石灯柱阵柔和敛去炽辉，恢复成静谧朦胧的林间暮灯。', 3400);
        }
      },
    },
  ];

  /* --------------------------------------------------------------------------
   * 主循环更新：昼夜三时段、五种天气、玩家动态感应与各特效协同演出
   * -------------------------------------------------------------------------- */
  function update(dt, elapsed, env) {
    const wind = env.windStrength || 0.3;
    const rain = env.rainIntensity || 0;
    const dusk = env.duskFactor || 0;
    const night = env.nightFactor || 0;
    const sun = env.sunFactor || 0;
    const flash = env.lightningFlash || 0;
    const px = env.playerX || 0;
    const pz = env.playerZ || 0;

    // 1. 传送门与微交互地面符阵动画（全部 4 处热点统一远离隐身、走近柔显且禁浮空棱晶！）
    for (const m of portalPack.markers) m.update(elapsed);
    for (let i = 0; i < interactionMarkers.length; i++) {
      const im = interactionMarkers[i];
      im.mk.update(elapsed);
      if (im.fadeByDist) {
        const dist = Math.hypot(px - im.x, pz - im.z);
        const rawT = Math.max(0, Math.min(1, (2.02 - dist) / 0.85));
        const fade = rawT * rawT * (3 - 2 * rawT);
        im.mk.group.visible = fade > 0.005;
        if (im.gemMesh) {
          im.gemMesh.visible = false;
        }
        if (im.ringMesh && im.ringMesh.material && im.ringMesh.material.uniforms && im.ringMesh.material.uniforms.uOpacity) {
          im.ringMesh.material.uniforms.uOpacity.value *= fade;
        }
      }
    }

    // 2. 多树种林冠、林下低矮灌丛、野花草海、岸边芦苇与演武场门柱丝绒校旗随风与暴风雨摇曳
    for (const t of trees) t.update(elapsed, env);
    if (portalLandmarks && portalLandmarks.userData && Array.isArray(portalLandmarks.userData.heraldicBanners)) {
      const bannerWind = 0.55 + wind * 1.15;
      for (const hb of portalLandmarks.userData.heraldicBanners) {
        if (hb && typeof hb.sway === 'function') hb.sway(elapsed, bannerWind);
      }
    }
    for (const b of woodlandBushes) {
      if (typeof b.update === 'function') b.update(elapsed, env);
    }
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
      sl.boostHaloMat.opacity = sl.litVal * 0.34 * flicker;
      const haloScale = 1.95 + sl.litVal * 1.05;
      sl.boostHalo.scale.set(haloScale, haloScale, 1);
      sl.gndGlowMat.opacity = Math.min(0.46, (0.11 + dusk * 0.11 + night * 0.14 + sl.litVal * 0.22) * flicker);
      if (sl.innerCoreMat) {
        sl.innerCoreMat.emissiveIntensity = Math.min(1.45, sl.innerCoreMat.emissiveIntensity * 0.82 + sl.litVal * 0.45 * flicker);
      }
      if (sl.innerLight) {
        sl.innerLight.intensity = sl.innerLight.intensity * 0.72 + sl.litVal * 1.9 * flicker;
      }
    }
    const avgLit = litSum / stoneLanterns.length;
    fogDispelLevel += (avgLit - fogDispelLevel) * (1 - Math.exp(-dt * 2.4));

    // 桥头四盏悬灯亮度随昼夜与灯阵同步呼应（严格收敛 emissiveIntensity <= 1.45 防过曝烧白）
    const bridgeGlowLv = 0.28 + dusk * 0.30 + night * 0.44 + avgLit * 0.32;
    bridgeLampMat.emissiveIntensity = Math.min(1.42, 0.72 + bridgeGlowLv * 0.52);
    for (const bh of bridgeHalos) {
      bh.opacity = Math.min(0.46, bridgeGlowLv * 0.34);
    }

    // 5. 9 盏漂浮荷花莲灯与新版大厂 3A 林池水面（实时同步 4 盏木桥桥灯 + 漂浮莲灯真实 3D 倒影柱与物理涟漪）
    lotusSystem.update(dt, elapsed, env);
    const bridgeReflInt = Math.min(1.05, 0.36 + dusk * 0.34 + night * 0.46 + avgLit * 0.24);
    for (let i = 0; i < 4; i++) {
      waterLanternSlots[i].intensity = bridgeReflInt;
    }
    const lotusGlowCol = lotusSystem.getGlowColor();
    const lotusProg = lotusSystem.getProgress();
    const lotusBaseInt = (0.20 + lotusProg * 0.56) * (0.68 + dusk * 0.32 + night * 0.54);
    for (let i = 0; i < lotusSystem.lotuses.length; i++) {
      const lp = lotusSystem.lotuses[i].group.position;
      const underBridgeX = Math.max(0, 1 - Math.abs(lp.x - POND_CENTER_X) / 2.95);
      const underBridgeZ = Math.max(0, 1 - Math.abs(lp.z) / 1.22);
      lotusSortScratch[i].idx = i;
      lotusSortScratch[i].cover = 1.0 - underBridgeX * underBridgeZ * 0.62;
    }
    lotusSortScratch.sort((a, b) => b.cover - a.cover);
    for (let k = 0; k < 8 && k < lotusSortScratch.length; k++) {
      const rec = lotusSortScratch[k];
      const lp = lotusSystem.lotuses[rec.idx].group.position;
      const slot = waterLanternSlots[4 + k];
      slot.x = lp.x;
      slot.y = lp.y + 0.24;
      slot.z = lp.z;
      slot.color.copy(lotusGlowCol);
      slot.intensity = Math.min(0.88, lotusBaseInt * rec.cover);
    }
    water.setLanterns(waterLanternSlots);
    water.update(elapsed, env);

    // 玩家走近池畔时的细腻物理涟漪感应
    const pondDist = Math.hypot(px - POND_CENTER_X, pz - 1.55);
    const nearPond = Math.max(0, 1 - pondDist / 3.8);
    if (nearPond > 0.32 && elapsed - lastNearPondRippleAt > 1.85) {
      lastNearPondRippleAt = elapsed;
      const rx = THREE.MathUtils.clamp(px, POND_CENTER_X - 2.6, POND_CENTER_X + 2.6);
      const rz = THREE.MathUtils.clamp(pz - 0.55, -2.2, 2.1);
      water.triggerWave(rx, rz, { strength: 0.38 + nearPond * 0.28 });
    }

    // 暴风雨或细雨时随机激起自然水波
    if (rain > 0.45 && elapsed - lastPondRippledAt > (1.6 - rain * 0.85)) {
      lastPondRippledAt = elapsed;
      water.triggerRipple(0.2 + rng() * 0.6, 0.2 + rng() * 0.6);
    }

    // 6. 克制的丁达尔柔光柱 + 远景草坡纯净空气透视雾同步（彻底隔离黄昏红褐土雾 0xc88a7d，夜晚统一纯净银青月光！）
    const pureNight = Math.max(0, Math.min(1, (night - dusk * 0.30) / 0.70));
    const fogAmt = env.fogDensity || 0;
    const shaftCol = pureNight > 0.45
      ? 0x8cc0f8
      : dusk > 0.45
        ? 0xffd2a4
        : 0xf4f0d8;
    const shaftOp = (0.032 + sun * 0.042 + dusk * 0.045 + pureNight * 0.028 + flash * 0.14)
      * (1 - fogAmt * 0.35 + avgLit * 0.08);
    for (const s of shafts) {
      s.setState(shaftCol, Math.max(0.018, Math.min(0.085, shaftOp)), elapsed);
    }

    // 同步延展起伏草坡的地平线空气透视色（精准匹配 memorial_far.webp 底部柔紫乳白雾霞 0xe6d4e8，彻底消除绿地硬切线！）
    const gFogHex = pureNight > 0.45
      ? (fogAmt > 0.25 ? 0x6a8ac4 : 0x5c7cb8)
      : dusk > 0.45
        ? 0xe6d4e8
        : 0xe2eefb;
    groundFogUniforms.uGroundFogCol.value.setHex(gFogHex);
    groundFogUniforms.uGroundFogDensity.value = 0.020 + fogAmt * 0.026;

    // 7. GLSL 轻薄冰蓝/银青林间薄雾响应天气雾度、昼夜色温与石灯阵驱雾
    mistMat.uniforms.uTime.value = elapsed;
    mistMat.uniforms.uDispel.value = fogDispelLevel;
    const mistPrimaryHex = pureNight > 0.45 ? 0x6f98d4 : dusk > 0.45 ? 0xdacae6 : 0xdcf0ff;
    const mistSecondaryHex = pureNight > 0.45 ? 0x82a6dc : dusk > 0.45 ? 0xe6d4e8 : 0xeef7ff;
    mistMat.uniforms.uColor.value.setHex(mistPrimaryHex);
    mistMat.uniforms.uSecondaryColor.value.setHex(mistSecondaryHex);
    mistMat.uniforms.uOpacity.value = Math.min(0.22, 0.028 + fogAmt * 0.19 + dusk * 0.018 + pureNight * 0.024);

    // 8. 毕业生雪花石膏石碑（待机黄昏 emissiveIntensity = 0.0 彻底杜绝白字漂白，仅交互共鸣微亮皇家蓝符文！）
    steleGlowBoost = Math.max(0, steleGlowBoost - dt * 0.28);
    steleFaceMat.emissiveIntensity = steleGlowBoost > 0.005 ? (steleGlowBoost * 0.42) : 0.0;
    let dustChanged = false;
    let anyDustActive = false;
    for (let i = 0; i < dustCount; i++) {
      const d = steleDust[i];
      if (!d.active) continue;
      dustChanged = true;
      d.life += dt;
      const p = d.life / d.maxLife;
      if (p >= 1) {
        d.active = false;
        dummy.position.set(0, -20, 0);
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        dustInst.setMatrixAt(i, dummy.matrix);
        continue;
      }
      anyDustActive = true;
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
    dustInst.visible = anyDustActive;

    // 9. 供奉水钵柔和星霜水晕与远景幽林剪影昼夜/闪电同步调色
    offeringBasinWaterMat.emissiveIntensity = (0.18 + dusk * 0.14 + pureNight * 0.26) * (0.90 + 0.10 * Math.sin(elapsed * 2.2));
    const farHex = dusk > 0.45 ? 0xb4c6e6 : night > 0.5 ? 0x6280b4 : 0xddeeff;
    farForest1Mat.color.setHex(farHex).lerp(tmpCol.setHex(0xffffff), flash * 0.72);
    farForest2Mat.color.setHex(farHex).lerp(tmpCol.setHex(0xeef6ff), flash * 0.85);

    // 10. 左侧落地红枫叶堆：玩家路过或大风时微微旋起（同步西移后的左侧红枫）
    const leafPileDist = Math.hypot(px + 14.6, pz + 2.1);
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

    // 12. 青石小径自然哑光石质随降雨润泽变化（晴天严格 1.0 释放 roughnessMap 0.74–0.92 干石颗粒反差，雨天平滑微润！）
    cobbleMat.roughness = THREE.MathUtils.lerp(flagstoneBaseRough, 0.62, rain);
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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["memorial"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["memorial"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/memorial/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 毕业生纪念林（memorial）— 远景精修层（Far Layer）
 *
 * 视觉构成（严格零 import，纯 LF，全量 tracker 释放，零新增 PointLight）：
 *   1. 可逆隐藏基底遗留的远景纯平剪影挡板（farForest1 / farForest2 等），
 *      绝不触碰 C 位三姐妹并肩之树、中景白桦/红枫、木桥、萤火池或任何出口与交互；
 *      dispose() 时 100% 还原原 visible 状态。
 *   2. 挂载阿斯拉毕业生纪念林全景弧幕（H.createPaintedBackdropPlane，
 *      url: 'assets/world3d/backdrops/memorial_far.webp', fallbackType: 'forest'），
 *      以 112×34、曲率半径 72 精准贴合地平线（y = 7.8, z = -46，fog: false）：
 *      粉林雪谷透林而出，暮光雪山群峰在树冠上方璀璨完整展开，彻底告别折纸山与直尺截断。
 *   3. 统一昼夜与大雾色温：黄昏清透淡紫/冰青空气透视，夜晚严格统一纯净雪瓷冰蓝/银青月雾
 *      （严禁混入黄昏红褐土雾 0xc88a7d），克制高空薄云与柔光晕（消除右上角僵硬白条）。
 *   4. 双纵深带 H.createSunbeamDustMotes 精巧细微星芒光尘（瘦身至 8–9px，暖香槟金 + 冰青微光）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 柔和远林水平雾霭飘带贴图（四边羽化无硬边，Node 无 DOM 时返回 null） */
function createGroveMistRibbonTexture(THREE, tracker, seedOffset = 0) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const blobs = [
    [0.20, 0.56, 0.21, 0.34, 0.32],
    [0.40, 0.50, 0.26, 0.40, 0.46],
    [0.60, 0.52, 0.27, 0.38, 0.44],
    [0.80, 0.55, 0.20, 0.32, 0.30],
  ];
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, rx, ry, alpha] = blobs[i];
    const shiftX = Math.sin(seedOffset * 1.7 + i * 2.1) * 0.03;
    const shiftY = Math.cos(seedOffset * 1.3 + i * 1.5) * 0.04;
    ctx.save();
    ctx.translate((bx + shiftX) * w, (by + shiftY) * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(240, 248, 255, ${alpha})`);
    grad.addColorStop(0.55, `rgba(202, 228, 252, ${(alpha * 0.42).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(202, 228, 252, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 地平线柔和空气透视薄雾贴图（仅贴合远草坡与雪谷交界，绝不遮挡雪山主峰与右上天际） */
function createHorizonAtmosphereVeilTexture(THREE, tracker) {
  const w = 512;
  const h = 160;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 垂直大气渐变：下沿柔透衔接霜青灌木与远草坡 -> 中下丰润柔紫乳白山岚彻底抹平前绿后雪切线 -> 上沿迅速全透明露出清晰雪峰
  const vg = ctx.createLinearGradient(0, h, 0, 0);
  vg.addColorStop(0.0, 'rgba(226, 220, 238, 0.0)');
  vg.addColorStop(0.14, 'rgba(234, 224, 244, 0.84)');
  vg.addColorStop(0.36, 'rgba(238, 228, 248, 0.90)');
  vg.addColorStop(0.58, 'rgba(230, 224, 248, 0.46)');
  vg.addColorStop(0.80, 'rgba(222, 224, 248, 0.12)');
  vg.addColorStop(1.0, 'rgba(220, 224, 248, 0.0)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  // 左右边缘柔和羽化，杜绝任何水平切边
  ctx.globalCompositeOperation = 'destination-in';
  const hg = ctx.createLinearGradient(0, 0, w, 0);
  hg.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
  hg.addColorStop(0.16, 'rgba(255, 255, 255, 1)');
  hg.addColorStop(0.84, 'rgba(255, 255, 255, 1)');
  hg.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 精准可逆隐藏 memorial.js 基底中遗留遮挡远景的纯平剪影挡板（farForest1 / farForest2 等）
 */
function hideDistantCutoutPlanes(built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.geometry || obj.geometry.type !== 'PlaneGeometry') {
      return;
    }
    const params = obj.geometry.parameters || {};
    const isTaggedCutout = !!(obj.userData && obj.userData.isDistantCutout);
    const isVerticalDistantWall =
      params.width >= 30 &&
      params.height >= 8 &&
      Math.abs(obj.rotation ? obj.rotation.x : 0) < 0.6 &&
      obj.position &&
      obj.position.z <= -12;
    if (isTaggedCutout || isVerticalDistantWall) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });
  return hidden;
}

/** 安全获取共享柔光圆盘贴图（兼容无 DOM 冒烟环境） */
function safeGetGlowDisc(worldTex) {
  if (!worldTex || typeof worldTex.glowDisc !== 'function') return null;
  try {
    return worldTex.glowDisc();
  } catch (_) {
    return null;
  }
}

/* ============================================================================
 * 远景增强主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'memorial_far_layer';

  // 1. 可逆隐藏基底遗留的 2 片平直远林剪影挡板，释放高清暮光雪山粉林全景画视野
  const hiddenPlanes = hideDistantCutoutPlanes(built);

  // 2. 挂载毕业生纪念林全景弧幕（assets/world3d/backdrops/memorial_far.webp）
  //    尺寸 112×34、曲率半径 72、中心 y=7.8, z=-46，fog: false 杜绝黄昏红褐雾糊染雪山！
  //    投影对齐：雪谷粉林落于 y=0.3~7.8m 透过林干清晰呈现，暮光雪峰落于 y=7.8~16.6m 完整入画
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/memorial_far.webp',
    fallbackType: 'forest',
    width: 112,
    height: 34,
    curveRadius: 72,
    fog: false,
    edgeFade: true,
    opacity: 1.0,
    tint: 0xf8faff,
    emissiveIntensity: 0.68,
    parallax: 0.14,
    segsX: 52,
    segsY: 8,
    depthWrite: false,
  });
  backdrop.position.set(0, 7.8, -46.0);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  if (backdrop.material) {
    backdrop.material.fog = false;
  }
  group.add(backdrop);

  // 3. 轻薄地平线空气透视薄雾 + 贴地远林柔雾飘带（衔接延展起伏草坡与雪谷画卷，绝不挡峰、绝无右上僵硬白条）
  const glowTex = safeGetGlowDisc(worldTex);
  const horizonVeilTex = createHorizonAtmosphereVeilTexture(THREE, tracker);
  const mistTexA = createGroveMistRibbonTexture(THREE, tracker, 1);
  const mistTexB = createGroveMistRibbonTexture(THREE, tracker, 2);

  const horizonVeils = [];
  if (horizonVeilTex) {
    const veilSpecs = [
      // 前层贴地柔雾幕（z = -17.8，紧贴中远景霜青低灌与草坡过渡带，抹平前绿后雪硬切！）
      { y: 1.48, z: -17.8, w: 96, h: 4.5, baseOp: 0.62, maxOp: 0.76, parallax: 0.11, order: -6 },
      // 后层远谷轻岚幕（z = -24.2，丝滑承接全景雪谷底缘，上沿低于雪峰主体！）
      { y: 2.02, z: -24.2, w: 110, h: 5.8, baseOp: 0.56, maxOp: 0.72, parallax: 0.14, order: -7 },
    ];
    for (let i = 0; i < veilSpecs.length; i++) {
      const vs = veilSpecs[i];
      const hvMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: horizonVeilTex,
        color: 0xe6d4e8,
        transparent: true,
        opacity: vs.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const hvMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(vs.w, vs.h)), hvMat);
      hvMesh.position.set(0, vs.y, vs.z);
      hvMesh.renderOrder = vs.order;
      group.add(hvMesh);
      horizonVeils.push({ mesh: hvMesh, mat: hvMat, spec: vs });
    }
  }

  const mistRibbons = [];
  if (mistTexA) {
    const ribbonSpecs = [
      // 贴合 z = -15.5..-23.5, y = 0.95..2.35 的双层柔雾飘带，丝滑消融远草坡与全景雪谷接缝，绝不遮挡雪峰
      { x: -24, y: 1.38, z: -22.5, w: 42, h: 3.8, baseOp: 0.27, speed: 0.20, amp: 2.8, phase: 0.4, tex: mistTexA, parallax: 0.12 },
      { x: 0,   y: 1.55, z: -23.5, w: 58, h: 4.1, baseOp: 0.30, speed: 0.18, amp: 3.2, phase: 1.9, tex: mistTexB || mistTexA, parallax: 0.13 },
      { x: 24,  y: 1.42, z: -22.2, w: 42, h: 3.8, baseOp: 0.27, speed: 0.21, amp: 2.8, phase: 3.4, tex: mistTexA, parallax: 0.12 },
      // 近远交界贴地柔紫乳白轻岚（覆盖 z = -15.6..-19.2, y = 1.05..2.05，柔化中景灌木脚与远雪谷过渡）
      { x: -13, y: 1.55, z: -16.8, w: 34, h: 3.1, baseOp: 0.22, speed: -0.16, amp: 2.2, phase: 4.8, tex: mistTexB || mistTexA, parallax: 0.08 },
      { x: 0,   y: 1.25, z: -15.8, w: 36, h: 2.8, baseOp: 0.24, speed: 0.14,  amp: 2.0, phase: 2.7, tex: mistTexA, parallax: 0.07 },
      { x: 13,  y: 1.60, z: -16.6, w: 34, h: 3.1, baseOp: 0.22, speed: -0.15, amp: 2.4, phase: 5.9, tex: mistTexA, parallax: 0.08 },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: sp.tex,
        color: 0xe6d4e8,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = -5;
      group.add(mesh);
      mistRibbons.push({ mesh, mat, spec: sp });
    }
  }

  // 4. 克制的远方暮光落日微晕（仅呼应 memorial_far.webp 左侧暖金落日，夜晚彻底归零，杜绝右上角僵硬白条）
  const skyAuras = [];
  if (glowTex) {
    const auraSpecs = [
      { x: -17.5, y: 9.2, z: -42.0, sx: 26, sy: 12, baseOp: 0.085, phase: 0.4 },
      { x: -6.0,  y: 9.8, z: -42.5, sx: 22, sy: 10, baseOp: 0.055, phase: 2.1 },
    ];
    for (let i = 0; i < auraSpecs.length; i++) {
      const as = auraSpecs[i];
      const mat = tracker.mat(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffe4be,
        transparent: true,
        opacity: as.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }));
      const sp = new THREE.Sprite(mat);
      sp.position.set(as.x, as.y, as.z);
      sp.scale.set(as.sx, as.sy, 1);
      sp.renderOrder = -4;
      group.add(sp);
      skyAuras.push({ sprite: sp, mat, spec: as });
    }
  }

  // 5. 精致细微林隙星芒光尘（瘦身至 8–9px，收敛为优雅暖香槟金 + 冰青雪白微光，无巨型荧光圆饼）
  const groveDustMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 38 : 78,
    width: 44,
    height: 9.5,
    depth: 9,
    colors: [0xf4f9ff, 0xbae6fd, 0xf6df9c, 0xffe8ba],
    size: 8.5,
    opacity: 0.40,
    speed: 0.22,
    seed: 709,
  });
  groveDustMotes.position.set(0, 5.6, -15.5);
  if (groveDustMotes.points) {
    groveDustMotes.points.renderOrder = 2;
  }
  group.add(groveDustMotes);

  const canopyTwilightMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 28 : 58,
    width: 52,
    height: 11.0,
    depth: 10,
    colors: [0xf2f9ff, 0xa8dcff, 0xf5dc96],
    size: 9.5,
    opacity: 0.34,
    speed: 0.17,
    seed: 733,
  });
  canopyTwilightMotes.position.set(0, 11.2, -26.5);
  if (canopyTwilightMotes.points) {
    canopyTwilightMotes.points.renderOrder = 2;
  }
  group.add(canopyTwilightMotes);

  // ==========================================================================
  // 每帧动态联动 update(dt, elapsed, env) — 严控零 GC 分配 + 昼夜大雾纯正色温
  // ==========================================================================
  const backdropDayCol = new THREE.Color(0xf6faff);
  const backdropDuskCol = new THREE.Color(0xfbf2ff);
  const backdropNightCol = new THREE.Color(0x7ca2dc);

  const backdropDayEm = new THREE.Color(0xf4f9ff);
  const backdropDuskEm = new THREE.Color(0xf7efff);
  const backdropNightEm = new THREE.Color(0x6e98d6);

  // 严禁混入黄昏红褐土雾 0xc88a7d！统一纯净雪瓷冰蓝 / 柔紫乳白暮岚 0xe6d4e8 / 银青夜雾（精准衔接 memorial_far.webp 雪谷）
  const mistDayCol = new THREE.Color(0xe0eefb);
  const mistDuskCol = new THREE.Color(0xe6d4e8);
  const mistNightCol = new THREE.Color(0x6688c2);

  const auraDuskCol = new THREE.Color(0xffe0b2);
  const auraMoonCol = new THREE.Color(0x78a8ec);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.4;
    const fog = typeof env.fogDensity === 'number' ? env.fogDensity : 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.25;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 区分纯净夜晚（nightF 高且 duskF 低）与黄昏（duskF 高时 world-atmosphere 含 0.25 nightFactor）
    const pureNight = Math.max(0, Math.min(1, (nightF - duskF * 0.30) / 0.70));

    // 1. 全景弧幕视差与清透昼夜/大雾色调融合（100% 展示 memorial_far.webp 暮光雪山粉林）
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-12, Math.min(12, env.playerX || 0));
    backdrop.update(safeElapsed, env, camX);

    if (backdrop.material) {
      tmpColA.copy(backdropDayCol);
      if (duskF > 0.01) tmpColA.lerp(backdropDuskCol, duskF * 0.85);
      if (pureNight > 0.01) tmpColA.lerp(backdropNightCol, pureNight * 0.92);

      tmpColB.copy(backdropDayEm);
      if (duskF > 0.01) tmpColB.lerp(backdropDuskEm, duskF * 0.85);
      if (pureNight > 0.01) tmpColB.lerp(backdropNightEm, pureNight * 0.95);

      if (fog > 0.02) {
        const fogBlendCol = pureNight > 0.35 ? mistNightCol : (duskF > 0.35 ? mistDuskCol : mistDayCol);
        tmpColA.lerp(fogBlendCol, Math.min(0.28, fog * 0.28));
      }
      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColB);
      const baseEm = 0.62 + sunF * 0.14 + duskF * 0.14 - pureNight * 0.22;
      backdrop.material.emissiveIntensity = Math.max(0.36, baseEm) + flash * 0.42;
    }

    // 2. 地平线空气透视薄雾 + 远林柔雾飘带（纯净银青夜雾 / 柔紫乳白暮岚 0xe6d4e8，彻底杜绝红褐土雾）
    tmpColA.copy(mistDayCol);
    if (duskF > 0.01) tmpColA.lerp(mistDuskCol, Math.min(1.0, duskF * 0.94));
    if (pureNight > 0.01) tmpColA.lerp(mistNightCol, pureNight * 0.94);

    for (let i = 0; i < horizonVeils.length; i++) {
      const hv = horizonVeils[i];
      hv.mesh.position.x = camX * hv.spec.parallax;
      hv.mat.color.copy(tmpColA);
      const hvOp = hv.spec.baseOp * (0.88 + fog * 0.85 + duskF * 0.14 + pureNight * 0.08);
      hv.mat.opacity = Math.min(hv.spec.maxOp, hvOp + flash * 0.07);
    }

    const windBoost = 0.75 + wind * 1.25;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      const drift = Math.sin(safeElapsed * sp.speed * windBoost + sp.phase) * sp.amp;
      r.mesh.position.x = sp.x + drift + camX * sp.parallax;
      r.mesh.position.y = sp.y + Math.cos(safeElapsed * 0.24 + sp.phase) * 0.16;
      r.mat.color.copy(tmpColA);
      const targetOp = sp.baseOp * (0.86 + fog * 0.95 + duskF * 0.16 + pureNight * 0.10);
      r.mat.opacity = Math.min(0.44, targetOp + flash * 0.08);
    }

    // 3. 克制的左侧落日微光晕（夜晚切换极淡银蓝月晖并大幅收敛，杜绝天际白斑）
    for (let i = 0; i < skyAuras.length; i++) {
      const a = skyAuras[i];
      const as = a.spec;
      tmpColA.copy(auraDuskCol);
      if (pureNight > 0.01) tmpColA.lerp(auraMoonCol, pureNight);
      a.mat.color.copy(tmpColA);
      const breath = 0.90 + 0.10 * Math.sin(safeElapsed * 0.8 + as.phase);
      const duskGain = 0.35 + duskF * 0.75;
      const nightAtten = 1.0 - pureNight * 0.72;
      a.mat.opacity = Math.min(0.16, (as.baseOp * duskGain * nightAtten + flash * 0.12) * breath);
      a.sprite.position.x = as.x + camX * 0.14;
    }

    // 4. 细微星芒光尘更新
    groveDustMotes.update(safeDt, safeElapsed, env);
    canopyTwilightMotes.update(safeDt, safeElapsed, env);
  }

  function dispose() {
    for (let i = 0; i < hiddenPlanes.length; i++) {
      try {
        if (hiddenPlanes[i].obj) {
          hiddenPlanes[i].obj.visible = hiddenPlanes[i].prevVisible;
        }
      } catch (_) {}
    }
    hiddenPlanes.length = 0;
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
 * js/world3d/layers/memorial/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 毕业生纪念林（memorial）— 近景框景与中景建筑精修层（Near Layer）
 *
 * 视觉构成（严格零 import，纯 LF，全量 tracker 释放，零新增 PointLight）：
 *   1. 前景电影级框景（严格 z > walkBounds.maxZ + 0.55 = 3.55m，实际布置于 z = 5.20 ~ 5.75）：
 *      - 4 棵方案 A 一体板根前景框景银桦（调用 H.createStylizedTree({ style: 'birch' })，
 *        精准保持原框景坐标与高挑树形，严禁遮挡中心双生圣树与右侧林池主视野，同步实时风场与背光 SSS！）；
 *      - 前景左右外角 6 组立体蓝白绣球与林下常绿灌木（调用 H.createFloweringShrub / H.createLayeredFoliageCluster，
 *        保持柔和雪瓷白/冰蓝绣球花团层次与原地接地坐标，彻底消除手写 PlaneGeometry 交叉叶卡！）。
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

/* ============================================================================
 * 近景与中景增强主入口 enhanceNear(THREE, ctx, built)
 * ============================================================================ */
function enhanceNear(THREE, ctx, built) {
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

  // 安全获取雪瓷大理石 PBR
  const marblePbr = safeGetMarblePbr(worldTex);

  const sharedMats = {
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
  };

  const fgTrees = [];
  const fgShrubs = [];
  const gothicArches = [];
  const wetPuddles = [];
  const contactShadows = [];

  // ==========================================================================
  // 一、电影级前景框景（严格 z >= fgMinZ + 1.55 = 5.10m）
  //     4 棵方案 A 一体板根前景框景银桦（H.createStylizedTree）+ 6 组立体蓝白绣球/林下灌木
  //     （H.createFloweringShrub / H.createLayeredFoliageCluster），零手写交叉叶卡！
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'memorial_foreground_birch_frame';
  group.add(fgGroup);

  const fgZBase = Math.max(fgMinZ + 1.65, 5.20);

  // 收紧前景银桦树冠外溢叶卡，彻底消除脱离枝干悬浮于天空的绿色横向碎片
  function tightenNearTreeCanopy(treeGroup, scale) {
    treeGroup.updateMatrixWorld(true);
    const barkPts = [];
    let maxBarkY = 2.5 * scale;
    const tmpV = new THREE.Vector3();
    treeGroup.traverse((obj) => {
      if (!obj.isMesh || obj.isInstancedMesh) return;
      const g = obj.geometry;
      if (!g || !g.attributes || !g.attributes.position) return;
      const gType = g.type || '';
      if (gType === 'CircleGeometry' || gType === 'PlaneGeometry') return;
      const pos = g.attributes.position;
      if (pos.count < 24) return;
      const step = Math.max(1, Math.floor(pos.count / 150));
      for (let i = 0; i < pos.count; i += step) {
        tmpV.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
        if (tmpV.y > maxBarkY) maxBarkY = tmpV.y;
        if (tmpV.y > 0.9 * scale) barkPts.push(tmpV.clone());
      }
    });
    if (barkPts.length === 0) return;

    const maxAllowDist = 0.88 * scale;
    const maxAllowY = maxBarkY + 0.36 * scale;
    const mat4 = new THREE.Matrix4();
    const invInst = new THREE.Matrix4();
    const instPos = new THREE.Vector3();
    const instQuat = new THREE.Quaternion();
    const instScale = new THREE.Vector3();
    const worldPos = new THREE.Vector3();
    const dir = new THREE.Vector3();

    treeGroup.traverse((obj) => {
      if (!obj.isInstancedMesh || !obj.count) return;
      invInst.copy(obj.matrixWorld).invert();
      let changed = false;
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, mat4);
        mat4.decompose(instPos, instQuat, instScale);
        worldPos.copy(instPos).applyMatrix4(obj.matrixWorld);

        let bestIdx = 0;
        let bestDistSq = Infinity;
        for (let b = 0; b < barkPts.length; b++) {
          const dSq = worldPos.distanceToSquared(barkPts[b]);
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestIdx = b;
          }
        }
        if (Math.sqrt(bestDistSq) > maxAllowDist) {
          dir.subVectors(worldPos, barkPts[bestIdx]).normalize();
          worldPos.copy(barkPts[bestIdx]).addScaledVector(dir, maxAllowDist * 0.90);
          changed = true;
        }
        if (worldPos.y > maxAllowY) {
          worldPos.y = maxAllowY;
          changed = true;
        }
        if (instScale.x > instScale.y * 1.10) {
          instScale.x = instScale.y * 1.10;
          changed = true;
        }
        if (instScale.x > 1.18 * scale) {
          instScale.multiplyScalar((1.18 * scale) / instScale.x);
          changed = true;
        }
        if (changed) {
          instPos.copy(worldPos).applyMatrix4(invInst);
          mat4.compose(instPos, instQuat, instScale);
          obj.setMatrixAt(i, mat4);
        }
      }
      if (changed) obj.instanceMatrix.needsUpdate = true;
    });
  }

  // 1.1 4 棵前景框景银桦（外移至漫游侧翼 x=±15.4 / ±19.2 并收紧树冠，彻底清零 hero 与 far 镜头天空上方无干悬空绿叶碎片！）
  const fgBirchSpecs = [
    { name: 'memorial_fg_birch_left_main',   x: -15.40, z: fgZBase + 0.12, scale: 0.94, ry:  0.32, seed: 11 },
    { name: 'memorial_fg_birch_right_main',  x: 15.40,  z: fgZBase + 0.18, scale: 0.94, ry: -0.38, seed: 21 },
    { name: 'memorial_fg_birch_left_outer',  x: -19.20, z: fgZBase + 0.08, scale: 0.90, ry:  0.45, seed: 31 },
    { name: 'memorial_fg_birch_right_outer', x: 19.20,  z: fgZBase + 0.10, scale: 0.90, ry: -0.48, seed: 32 },
  ];
  for (let i = 0; i < fgBirchSpecs.length; i++) {
    const bs = fgBirchSpecs[i];
    const tree = H.createStylizedTree(tracker, {
      style: 'birch',
      scale: bs.scale,
      seed: bs.seed,
    });
    tightenNearTreeCanopy(tree.group, bs.scale);
    tree.group.name = bs.name;
    tree.group.position.set(bs.x, -0.06, bs.z);
    tree.group.rotation.y = bs.ry;
    fgGroup.add(tree.group);
    fgTrees.push(tree);

    const sh = H.createContactShadowDecal(tracker, {
      w: 2.05 * bs.scale,
      d: 1.85 * bs.scale,
      opacity: 0.30,
      y: 0.012,
      color: 0x101824,
      shape: 'oval',
    });
    sh.position.x = bs.x;
    sh.position.z = bs.z;
    fgGroup.add(sh);
    contactShadows.push({ decal: sh, baseOp: 0.30 });
  }

  // 1.2 前景左右外角 6 组立体蓝白绣球与林下常绿灌木（压低绿叶明度与饱和度 >= 15%，自然融入黄昏林地草坡！）
  const hydrangeaBlossomPalette = [0xdce9f6, 0xbad5ee, 0x80afe2, 0x548ad0];
  const fgBushSpecs = [
    { x: -8.85,  z: Math.max(fgMinZ + 1.70, 5.25), radius: 0.92, height: 0.86, withHydrangeas: true,  seed: 301 },
    { x: -7.15,  z: Math.max(fgMinZ + 2.20, 5.75), radius: 0.72, height: 0.64, withHydrangeas: true,  seed: 311 },
    { x: -12.95, z: Math.max(fgMinZ + 1.80, 5.35), radius: 0.88, height: 0.80, withHydrangeas: true,  seed: 317 },
    { x: 9.15,   z: Math.max(fgMinZ + 2.00, 5.55), radius: 0.74, height: 0.66, withHydrangeas: true,  seed: 401 },
    { x: 10.75,  z: Math.max(fgMinZ + 1.75, 5.30), radius: 0.90, height: 0.84, withHydrangeas: false, seed: 409 },
    { x: 13.15,  z: Math.max(fgMinZ + 1.80, 5.35), radius: 0.86, height: 0.78, withHydrangeas: true,  seed: 419 },
  ];
  for (let i = 0; i < fgBushSpecs.length; i++) {
    const bs = fgBushSpecs[i];
    const isLarge = bs.radius >= 0.85;
    const bush = bs.withHydrangeas
      ? H.createFloweringShrub(tracker, {
          style: 'ivy',
          width: bs.radius * 1.90,
          height: bs.height * 1.04,
          depth: bs.radius * 1.70,
          layers: isLarge ? 8 : 7,
          seed: bs.seed,
          color: 0x95aa9d,
          blossomColors: hydrangeaBlossomPalette,
          blossomCount: isLarge ? 22 : 16,
          swayAmp: 0.024,
          withShadow: false,
        })
      : H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: 'ivy',
          width: bs.radius * 1.92,
          height: bs.height * 1.04,
          depth: bs.radius * 1.72,
          layers: 8,
          seed: bs.seed,
          color: 0x8da396,
          swayAmp: 0.024,
          withShadow: false,
        });
    bush.name = bs.withHydrangeas ? `memorial_fg_hydrangea_shrub_${i}` : `memorial_fg_woodland_shrub_${i}`;
    bush.position.set(bs.x, -0.02, bs.z);
    bush.rotation.y = ((bs.seed * 1.37) % (Math.PI * 2));
    fgGroup.add(bush);
    fgShrubs.push(bush);

    const sh = H.createContactShadowDecal(tracker, {
      w: bs.radius * 2.1,
      d: bs.radius * 1.9,
      opacity: 0.20,
      y: 0.009,
      color: 0x1b303a,
      shape: 'oval',
    });
    sh.position.x = bs.x;
    sh.position.z = bs.z;
    fgGroup.add(sh);
    contactShadows.push({ decal: sh, baseOp: 0.20 });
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
    // 毕业生雪花石膏石碑 & 精雕石供奉钵 & 3 处苔石界石簇
    { x: -8.7, z: -1.85, w: 1.68, d: 0.96, op: 0.21, y: 0.011, shape: 'oval', ry: 0.16 },
    { x: -4.15, z: 2.30, w: 1.04, d: 1.04, op: 0.19, y: 0.010, shape: 'oval' },
    { x: -5.35, z: -1.65, w: 0.92, d: 0.82, op: 0.17, y: 0.010, shape: 'oval' },
    { x: 4.25, z: -2.85, w: 0.92, d: 0.82, op: 0.17, y: 0.010, shape: 'oval' },
    { x: 13.2, z: -2.45, w: 0.92, d: 0.82, op: 0.17, y: 0.010, shape: 'oval' },
    // 两张基底木长椅（bench1 已移至 2.10, -2.45, ry: -0.16 彻底脱离八角石阶与弯臂铁灯！）
    { x: 2.10, z: -2.45, w: 1.92, d: 0.96, op: 0.19, y: 0.010, shape: 'oval', ry: -0.16 },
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
    // 平地段中景树干基座（与更新后的树干坐标 4.35/-6.35、-18.8/-5.4、20.2/-6.2 100% 同步！）
    { x: -8.5, z: -6.2, w: 2.05, d: 1.95, op: 0.36, y: 0.011, shape: 'oval', color: 0x101824 },
    { x: 4.35, z: -6.35, w: 1.95, d: 1.85, op: 0.38, y: 0.011, shape: 'oval', color: 0x101824 },
    { x: -18.8, z: -5.4, w: 1.68, d: 1.64, op: 0.28, y: 0.010, shape: 'oval', color: 0x101824 },
    { x: 20.2, z: -6.2, w: 1.78, d: 1.74, op: 0.28, y: 0.010, shape: 'oval', color: 0x101824 },
    { x: -15.6, z: 3.5, w: 1.72, d: 1.68, op: 0.26, y: 0.010, shape: 'oval', color: 0x101824 },
    { x: 16.8, z: 3.6, w: 1.76, d: 1.72, op: 0.26, y: 0.010, shape: 'oval', color: 0x101824 },
  ];

  for (let i = 0; i < shadowSpecs.length; i++) {
    const s = shadowSpecs[i];
    const decal = H.createContactShadowDecal(tracker, {
      w: s.w,
      d: s.d,
      opacity: s.op,
      y: s.y,
      color: s.color || shadowColor,
      shape: s.shape,
    });
    decal.position.x = s.x;
    decal.position.z = s.z;
    if (s.ry) decal.rotation.y = s.ry;
    midGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // 4.2 希尔维亚双层贴地靴底接触阴影（Layer 1 双靴深色核 opacity 0.62 #101524 + Layer 2 顺主光延伸柔和投影 opacity 0.26，在浅紫灰汀步石上扎实咬地！）
  const heroBootCoreMat = (() => {
    const c = makeSafeCanvas(128, 128);
    let tex = null;
    if (c) {
      const ctx2 = c.getContext('2d');
      if (ctx2) {
        ctx2.clearRect(0, 0, 128, 128);
        // 双靴并立紧实接触阴影核 + 中央连影
        const drawBootSpot = (cx, cy, rx, ry) => {
          ctx2.save();
          ctx2.translate(cx, cy);
          ctx2.scale(1, ry / rx);
          const g = ctx2.createRadialGradient(0, 0, 3, 0, 0, rx);
          g.addColorStop(0.0, 'rgba(16, 21, 36, 1.0)');
          g.addColorStop(0.52, 'rgba(16, 21, 36, 0.88)');
          g.addColorStop(0.82, 'rgba(16, 21, 36, 0.36)');
          g.addColorStop(1.0, 'rgba(16, 21, 36, 0.0)');
          ctx2.fillStyle = g;
          ctx2.beginPath();
          ctx2.arc(0, 0, rx, 0, Math.PI * 2);
          ctx2.fill();
          ctx2.restore();
        };
        drawBootSpot(64, 66, 56, 42);
        drawBootSpot(42, 64, 28, 36);
        drawBootSpot(86, 64, 28, 36);
        tex = new THREE.CanvasTexture(c);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        tracker.tex(tex);
      }
    }
    return tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x101524,
      ...(tex ? { map: tex } : {}),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
  })();
  const heroCastShadowMat = (() => {
    const c = makeSafeCanvas(128, 128);
    let tex = null;
    if (c) {
      const ctx2 = c.getContext('2d');
      if (ctx2) {
        ctx2.clearRect(0, 0, 128, 128);
        // 顺光拉长的柔和人物延伸投影
        const g = ctx2.createRadialGradient(54, 64, 6, 64, 64, 60);
        g.addColorStop(0.0, 'rgba(16, 21, 36, 0.96)');
        g.addColorStop(0.42, 'rgba(16, 21, 36, 0.72)');
        g.addColorStop(0.76, 'rgba(16, 21, 36, 0.28)');
        g.addColorStop(1.0, 'rgba(16, 21, 36, 0.0)');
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
      color: 0x101524,
      ...(tex ? { map: tex } : {}),
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
  })();

  // 默认黄昏主光 [22, 8.5, 11] 的背光投影方向单位向量 (-0.894, -0.447)
  const DEFAULT_SHADOW_DIR_X = -22 / Math.hypot(22, 11);
  const DEFAULT_SHADOW_DIR_Z = -11 / Math.hypot(22, 11);
  const heroBootCoreGeo = tracker.geo(new THREE.PlaneGeometry(0.68, 0.29));
  heroBootCoreGeo.rotateX(-Math.PI * 0.5);
  const heroBootCoreMesh = new THREE.Mesh(heroBootCoreGeo, heroBootCoreMat);
  heroBootCoreMesh.name = 'sylvia_boot_shadow_core';
  heroBootCoreMesh.position.set(-0.6, 0.039, 0.56);
  heroBootCoreMesh.renderOrder = 4;

  const heroCastShadowGeo = tracker.geo(new THREE.PlaneGeometry(1.36, 0.52));
  heroCastShadowGeo.rotateX(-Math.PI * 0.5);
  const heroCastShadowMesh = new THREE.Mesh(heroCastShadowGeo, heroCastShadowMat);
  heroCastShadowMesh.name = 'sylvia_boot_shadow_cast';
  heroCastShadowMesh.position.set(-0.6 + DEFAULT_SHADOW_DIR_X * 0.36, 0.036, 0.56 + DEFAULT_SHADOW_DIR_Z * 0.36);
  heroCastShadowMesh.rotation.y = Math.atan2(-DEFAULT_SHADOW_DIR_Z, DEFAULT_SHADOW_DIR_X);
  heroCastShadowMesh.renderOrder = 3;
  midGroup.add(heroCastShadowMesh, heroBootCoreMesh);

  // ==========================================================================
  // 五、每帧动态联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 0.7;
    const duskF = typeof env.duskFactor === 'number' ? env.duskFactor : 0;

    // 1. 前景框景银桦与绣球/林下灌木随微风柔和摇曳并同步太阳背光 SSS
    for (let i = 0; i < fgTrees.length; i++) {
      fgTrees[i].update(safeElapsed, env);
    }
    for (let i = 0; i < fgShrubs.length; i++) {
      if (typeof fgShrubs[i].update === 'function') {
        fgShrubs[i].update(safeElapsed, env);
      }
    }

    // 2. 中景哥特白石拱门更新
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
    }

    // 3. 雨天反光镜滩：晴天 (weather === 'clear' 或 rainIntensity < 0.05) 严格隐藏零泥斑，降雨时渐显并响应主角踏水涟漪
    const weatherStr = String(env?.weather || '').toLowerCase();
    const rain = typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
    const isWet = weatherStr !== 'clear' && rain >= 0.05;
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
    // 顺主光反方向实时更新双层希尔维亚接地阴影位置与朝向
    let sDirX = DEFAULT_SHADOW_DIR_X;
    let sDirZ = DEFAULT_SHADOW_DIR_Z;
    if (env && env.sunDir && (Math.abs(env.sunDir.x) > 0.01 || Math.abs(env.sunDir.z) > 0.01)) {
      const sl = Math.hypot(env.sunDir.x, env.sunDir.z) || 1;
      sDirX = -env.sunDir.x / sl;
      sDirZ = -env.sunDir.z / sl;
    }
    const px = hasPlayer ? env.playerX : -0.6;
    const pz = hasPlayer ? env.playerZ : 0.55;
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }
    heroBootCoreMesh.position.set(px, 0.039, pz + 0.01);
    heroCastShadowMesh.position.set(px + sDirX * 0.36, 0.036, pz + 0.01 + sDirZ * 0.36);
    heroCastShadowMesh.rotation.y = Math.atan2(-sDirZ, sDirX);

    // 4. 细腻接触 AO 阴影随昼夜亮度自然微调 + 强化希尔维亚双层靴底接触阴影（深核 0.62 + 顺光延伸投影 0.26）
    const shadowScale = 0.84 + 0.14 * sunF + 0.06 * duskF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
    heroBootCoreMat.opacity = Math.max(0.58, Math.min(0.66, 0.60 + sunF * 0.02 + duskF * 0.02));
    heroCastShadowMat.opacity = Math.max(0.22, Math.min(0.28, 0.24 + sunF * 0.02 + duskF * 0.02));
  }

  function dispose() {
    fgTrees.length = 0;
    fgShrubs.length = 0;
    gothicArches.length = 0;
    wetPuddles.length = 0;
    contactShadows.length = 0;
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
 * js/world3d/layers/memorial/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 毕业生纪念林（memorial）— 细致物品景与学院回忆微交互层（Props Layer）
 *
 * 严格遵循零 import、纯 LF、零新增 PointLight、无 DOM 安全兜底与全量 tracker 释放规范：
 *   1. 英雄物品景 ①「雕花铁艺白石祈愿丝带拱架」（x: -5.35, z: -3.55）：
 *      两级倒角八角雪瓷白石基座 + 雕花白石柱与镂空铁艺卷草尖拱 + 9 条自然波浪垂坠褶皱丝绸祈愿带
 *      （自定义波浪垂褶几何体 + 丝结 + 实时微风波纹，彻底告别 5 根冰棍棒直条塑料布！）。
 *   2. 英雄物品景 ②「历届毕业生刻名白石纪念碑」（移至 x: 14.15, z: -3.25，彻底避免默认构图最右侧硬裁半截漏光）：
 *      精雕尖顶雪瓷大理石碑座 + H.createOrnateFramePainting（withLightBar: false, withPointLight: false），
 *      严格压低自发光保障字迹锐利绝不过曝，两侧花钵升级翠绿弯叶 + 立体六瓣白百合花束。
 *   3. 英雄物品景 ③「林径白石长凳与毕业生手记书堆」（x: -8.55, z: 2.38）：
 *      倒角雕花雪瓷白石长凳 + H.createDetailedBookstack + 系蓝丝带毕业手记 + 精致立体白百合铃兰花束。
 *   4. 英雄物品景 ④ 4 座雕花复古铸铁纪念林灯柱（strictly withLight: false），
 *      左侧灯柱外移至 x: -13.65 / -15.75，彻底解除与左侧白拱门、路牌及石碑的三车连环撞！
 *   5. 次级微细节：立体翠绿弧叶 + 精致垂钟北极铃兰与小型蓝绣球花丛（彻底删除 frostBloom 深蓝碎布纸片球！）、
 *      地面自然散落微细节、瘦身精致星芒光尘（7.5px 暖香槟金 + 冰青）、克制柔和接地 AO 阴影。
 *   6. 保留全部 3 处原著感 [E] 微交互（坐标严格在 walkBounds 内且与全部既有出口/交互点间距 >= 2.45m）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createCanvasTex(THREE, tracker, canvas, { repeat = false, rx = 1, ry = 1 } = {}) {
  if (!canvas) return null;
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

function safeGetGlowDisc(worldTex) {
  if (!worldTex || typeof worldTex.glowDisc !== 'function') return null;
  try {
    return worldTex.glowDisc();
  } catch (_) {
    return null;
  }
}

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

/** 倒角白石方体几何体 */
function createBeveledBoxGeo(THREE, tracker, w, h, d, bevel = 0.022) {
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

/** 立体自然弯曲阔叶（供白百合/铃兰献花束与林下花丛使用） */
function createCurvedBotanicalLeafGeo(THREE, tracker, w = 0.12, h = 0.34) {
  const g = new THREE.PlaneGeometry(w, h, 2, 5);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + h * 0.5) / h));
    const prof = Math.sin(Math.pow(t, 0.62) * Math.PI);
    const nx = x * prof * 1.15;
    const ny = t * h * 0.88 - Math.pow(t, 2.2) * h * 0.24;
    const nz = Math.pow(t, 1.55) * h * 0.46 + Math.abs(nx) * 0.20;
    pos.setXYZ(i, nx, ny, nz);
  }
  g.computeVertexNormals();
  return tracker.geo(g);
}

/** 立体六瓣舒展雪白百合花几何体（带柔和弧瓣与中心金蕊托，彻底告别白大葱与乒乓球！） */
function buildSculptedWhiteLily(THREE, tracker, sharedPetalGeo, petalMat, stamenMat, scale = 1.0) {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(sharedPetalGeo, petalMat);
    p.rotation.y = a;
    p.rotation.x = i % 2 === 0 ? 0.62 : 0.46;
    p.scale.setScalar(i % 2 === 0 ? 1.0 : 0.88);
    g.add(p);
  }
  const core = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 6, 6)), stamenMat);
  core.position.y = 0.025;
  g.add(core);
  if (scale !== 1.0) g.scale.setScalar(scale);
  return g;
}

/** 单个弧形百合花瓣几何体 */
function createLilyPetalGeo(THREE, tracker) {
  const g = new THREE.PlaneGeometry(0.048, 0.115, 2, 4);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.0575) / 0.115));
    const prof = Math.sin(Math.pow(t, 0.68) * Math.PI);
    const nx = x * prof * 1.15;
    const ny = t * 0.115;
    const nz = Math.pow(t, 1.7) * 0.036 - Math.abs(nx) * 0.18;
    pos.setXYZ(i, nx, ny, nz);
  }
  g.computeVertexNormals();
  return tracker.geo(g);
}

/** 精致波浪垂坠丝绸祈愿带几何体（自然 S 形垂褶 + 微微扭转 + 燕尾缺口，告别冰棍棒塑料直条！） */
function createWaveDrapedRibbonGeo(THREE, tracker, width, length, phaseSeed = 0) {
  const segsX = 4;
  const segsY = 20;
  const geo = new THREE.PlaneGeometry(width, length, segsX, segsY);
  // 原点置于顶端系结处 y = 0
  geo.translate(0, -length * 0.5, 0);
  const pos = geo.attributes.position;
  const restPos = new Float32Array(pos.array.length);

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const downT = Math.max(0, Math.min(1, -y / length)); // 0 顶端 -> 1 垂尾
    const u = (x / width) + 0.5;

    // 优雅收束 + 微弧褶皱 + 柔和 S 形自然垂坠扭转
    const widthScale = 0.72 + Math.sin(downT * Math.PI * 0.85) * 0.32;
    const twistAngle = Math.sin(downT * 2.8 + phaseSeed) * 0.36 * downT;
    const pleatZ = Math.sin(u * Math.PI * 2.0) * 0.014 * (0.3 + 0.7 * downT);
    const swayX = Math.sin(downT * 4.2 + phaseSeed) * 0.055 * downT + Math.sin(phaseSeed * 1.7) * 0.04 * downT * downT;
    const swayZ = Math.cos(downT * 3.4 + phaseSeed * 1.3) * 0.048 * downT;

    const lx = x * widthScale;
    const rx = lx * Math.cos(twistAngle) + swayX;
    const rz = lx * Math.sin(twistAngle) + pleatZ + swayZ;

    // 底部轻盈燕尾 V 缺口
    if (downT > 0.84) {
      const hemT = (downT - 0.84) / 0.16;
      const centerDist = Math.abs(u - 0.5) * 2.0;
      y += (1.0 - centerDist) * length * 0.095 * hemT;
    }

    pos.setXYZ(i, rx, y, rz);
    restPos[i * 3] = rx;
    restPos[i * 3 + 1] = y;
    restPos[i * 3 + 2] = rz;
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return { geo: tracker.geo(geo), restPos, length };
}

/** 丝绸光泽细纹祈愿带贴图（轻盈织锦缎面 + 淡金滚边与微星点） */
function createSilkRibbonTex(THREE, tracker, baseHex, trimHex) {
  const w = 64;
  const h = 256;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0.0, trimHex);
  g.addColorStop(0.10, baseHex);
  g.addColorStop(0.45, baseHex);
  g.addColorStop(0.60, '#ffffff');
  g.addColorStop(0.74, baseHex);
  g.addColorStop(0.90, baseHex);
  g.addColorStop(1.0, trimHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 柔和丝绸纵纹高光叠加
  ctx.fillStyle = baseHex;
  ctx.globalAlpha = 0.62;
  ctx.fillRect(6, 0, w - 12, h);
  ctx.globalAlpha = 1.0;

  // 淡金边线与微细书迹纹理
  ctx.fillStyle = trimHex;
  ctx.fillRect(3, 0, 2.5, h);
  ctx.fillRect(w - 5.5, 0, 2.5, h);
  ctx.fillStyle = 'rgba(255, 252, 240, 0.35)';
  for (let y = 36; y < h - 42; y += 22) {
    ctx.fillRect(w * 0.34, y, w * 0.32, 2.2);
    ctx.fillRect(w * 0.28, y + 7, w * 0.44, 1.5);
  }

  const rollTex = createCanvasTex(THREE, tracker, canvas);
  if (rollTex) rollTex.anisotropy = 16;
  return rollTex;
}

/**
 * 程序化绘制：「阿斯拉历届毕业生刻名白石铭文」高清纹理
 * 清透雪白石底 + 深蓝石刻阴文 + 香槟金细框与八芒冰晶校徽（低自发光绝不过曝）
 */
function createAlumniRollTabletTexture(THREE, tracker, H) {
  const w = 512;
  const h = 640;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#ebf2fa');
  bg.addColorStop(0.5, '#dee8f3');
  bg.addColorStop(1.0, '#cedceb');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  let s = 31907;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let v = 0; v < 6; v++) {
    ctx.strokeStyle = v % 2 === 0 ? 'rgba(255, 255, 255, 0.34)' : 'rgba(130, 158, 198, 0.10)';
    ctx.lineWidth = 1.6 + rng() * 1.6;
    ctx.beginPath();
    let vx = rng() * w * 0.35;
    let vy = 60 + rng() * (h - 120);
    ctx.moveTo(vx, vy);
    for (let k = 0; k < 5; k++) {
      vx += 64 + rng() * 58;
      vy += (rng() - 0.45) * 36;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  ctx.strokeStyle = '#c59e50';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = '#1e40af';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  const cx = w * 0.5;
  const crestY = 82;
  ctx.strokeStyle = '#1658eb';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, crestY, 26, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#b88f3d';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 22 : 14;
    ctx.beginPath();
    ctx.moveTo(cx, crestY);
    ctx.lineTo(cx + Math.cos(a) * len, crestY + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#1658eb';
  ctx.beginPath();
  ctx.arc(cx, crestY, 5, 0, Math.PI * 2);
  ctx.fill();

  // 顶部《原神》枫丹风异世界花体碑题 + 三星饰线（零汉字零年份）
  const drawMiniStar = (sx, sy, rOut, rIn, fillCol) => {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
      const r = i % 2 === 0 ? rOut : rIn;
      const px = sx + Math.cos(a) * r;
      const py = sy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fillCol;
    ctx.fill();
  };
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 134, 340, {
      size: 22,
      color: '#142952',
      accentColor: '#c59e50',
      align: 'center',
      seed: 3501,
      density: 0.78,
      withFlourish: true,
    });
    H.drawFantasyScript(ctx, cx, 160, 280, {
      size: 12,
      color: '#3b598a',
      accentColor: '#c59e50',
      align: 'center',
      seed: 3507,
      density: 0.74,
    });
  } else {
    drawMiniStar(cx - 108, 134, 12, 5, '#c59e50');
    drawMiniStar(cx, 134, 16, 6, '#1658eb');
    drawMiniStar(cx + 108, 134, 12, 5, '#c59e50');
  }

  ctx.strokeStyle = '#c59e50';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(64, 180);
  ctx.lineTo(w - 64, 180);
  ctx.stroke();

  // 中央五排枫丹风石刻异世界花体名录 + 左侧星徽（零汉字/英文字母）
  for (let i = 0; i < 5; i++) {
    const rowY = 228 + i * 70;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(22, 88, 235, 0.05)' : 'rgba(201, 164, 88, 0.06)';
    ctx.fillRect(52, rowY - 24, w - 104, 52);

    // 左侧菱形星徽
    drawMiniStar(76, rowY, 9, 4, i % 2 === 0 ? '#1658eb' : '#c59e50');
    if (typeof H?.drawFantasyScript === 'function') {
      H.drawFantasyScript(ctx, 98, rowY - 8, w - 168, {
        size: 14,
        color: '#142952',
        accentColor: '#1658eb',
        align: 'left',
        seed: 3520 + i * 23,
        density: 0.80,
      });
      H.drawFantasyScript(ctx, 108, rowY + 13, w - 196, {
        size: 11,
        color: '#475b78',
        accentColor: '#c59e50',
        align: 'left',
        seed: 3570 + i * 29,
        density: 0.72,
      });
    } else {
      ctx.strokeStyle = 'rgba(42, 74, 132, 0.42)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(118, rowY - 4);
      ctx.lineTo(w - 92, rowY - 4);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(22, 88, 235, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(96, 576);
  ctx.lineTo(w - 96, 576);
  ctx.stroke();
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 600, 260, {
      size: 13,
      color: '#29487a',
      accentColor: '#c59e50',
      align: 'center',
      seed: 3699,
      density: 0.76,
      withFlourish: true,
    });
  } else {
    drawMiniStar(cx, 598, 12, 5, '#c59e50');
  }

  const rollTex = createCanvasTex(THREE, tracker, canvas);
  if (rollTex) rollTex.anisotropy = 16;
  return rollTex;
}

/**
 * 程序化绘制：「毕业生林间手记」皇家蓝烫金皮革封面贴图（原神/枫丹风异世界烫金花体，零文字）
 */
function createGraduateDiaryCoverTexture(THREE, tracker, H) {
  const w = 256;
  const h = 320;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#1e40af');
  g.addColorStop(0.55, '#173282');
  g.addColorStop(1, '#0f2057');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  const cx = w * 0.5;
  const cy = 122;
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 26);
  ctx.quadraticCurveTo(cx + 22, cy, cx, cy + 26);
  ctx.quadraticCurveTo(cx - 22, cy, cx, cy - 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 24);
  ctx.lineTo(cx, cy + 24);
  ctx.stroke();

  // 下方烫金枫丹风异世界花体书封（零汉字/英文字母）
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, cx, 206, 178, {
      size: 18,
      color: '#fef3c7',
      accentColor: '#e5c16b',
      align: 'center',
      seed: 3711,
      density: 0.78,
      withFlourish: true,
    });
    H.drawFantasyScript(ctx, cx, 240, 156, {
      size: 11,
      color: '#bae6fd',
      accentColor: '#e5c16b',
      align: 'center',
      seed: 3723,
      density: 0.74,
    });
    H.drawFantasyScript(ctx, cx, 268, 134, {
      size: 10,
      color: '#e5c16b',
      align: 'center',
      seed: 3735,
      density: 0.68,
    });
  } else {
    ctx.strokeStyle = '#e5c16b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(52, 206);
    ctx.lineTo(w - 52, 206);
    ctx.stroke();
  }

  const rollTex = createCanvasTex(THREE, tracker, canvas);
  if (rollTex) rollTex.anisotropy = 16;
  return rollTex;
}

/**
 * 英雄物品景 ①：雕花铁艺白石祈愿丝带拱架（彻底告别 5 根冰棍棒直条塑料布与弯水管！）
 *   - 倒角八角雪瓷白石基座 + 雕花白石双柱 + 镂空铸铁哥特卷草尖拱 + 淡金横杆
 *   - 9 条错落有致、波浪褶皱自然垂坠的轻盈丝绸祈愿带（实时风浪波动 + 顶端丝结）
 *   - 两枚精致黄铜风铃 + 胡桃木祈愿笺小篮 + 顶部细密微叶点缀
 */
function buildPrayerRibbonBirchArbor(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.05,
    d: 1.52,
    opacity: 0.22,
    y: 0.010,
    color: 0x1b303a,
    shape: 'oval',
  });
  root.add(shadow);

  // 1. 精巧两级八角雪瓷大理石低台基（0.92m / 0.80m，八角相位对齐 Math.PI/8）+ 外缘 +0.015m 淡金细镶环（零断头金毛刺！）
  const plinthA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.86, 0.92, 0.14, 8)), mats.ashlarStone);
  plinthA.position.y = 0.07;
  plinthA.rotation.y = Math.PI / 8;
  plinthA.receiveShadow = true;
  const plinthB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.76, 0.80, 0.08, 8)), mats.marbleTrim);
  plinthB.position.y = 0.18;
  plinthB.rotation.y = Math.PI / 8;
  const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.815, 0.014, 6, 8)), mats.gold);
  goldRim.rotation.x = Math.PI * 0.5;
  goldRim.rotation.z = Math.PI / 8;
  goldRim.position.y = 0.155;
  root.add(plinthA, plinthB, goldRim);

  // 2. 左右雕花白石底座短柱 + 纤秀锻造铁艺双立柱 + 哥特卷草铁艺尖拱（稳落于 0.80m 台基之内）
  const stonePedGeo = createBeveledBoxGeo(THREE, tracker, 0.24, 0.56, 0.24, 0.020);
  const stoneCapGeo = createBeveledBoxGeo(THREE, tracker, 0.30, 0.085, 0.30, 0.014);
  const ironPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.028, 0.034, 1.72, 10));
  const ironSubPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, 1.66, 8));

  for (const side of [-1, 1]) {
    const sx = side * 0.62;
    const ped = new THREE.Mesh(stonePedGeo, mats.ashlarStone);
    ped.position.set(sx, 0.50, 0);
    ped.castShadow = true;
    const cap = new THREE.Mesh(stoneCapGeo, mats.marbleTrim);
    cap.position.set(sx, 0.81, 0);
    const gRing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.026, 0.26)), mats.gold);
    gRing.position.set(sx, 0.755, 0);

    const pole = new THREE.Mesh(ironPoleGeo, mats.wroughtIron);
    pole.position.set(sx, 1.71, 0);
    pole.castShadow = true;
    const subIn = new THREE.Mesh(ironSubPoleGeo, mats.wroughtIron);
    subIn.position.set(sx - side * 0.08, 1.69, 0);
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.040, 0.011, 6, 12)), mats.gold);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(sx, 2.53, 0);

    // 两侧外卷铁艺 S 形花饰
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 2.47, 0),
      new THREE.Vector3(sx + side * 0.14, 2.64, 0),
      new THREE.Vector3(sx + side * 0.23, 2.55, 0),
      new THREE.Vector3(sx + side * 0.19, 2.42, 0),
    ]);
    const scrollMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.014, 6, false)), mats.wroughtIron);

    // 立柱内部铁艺镂空花格细圈
    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.008, 5, 10)), mats.wroughtIron);
      ring.position.set(sx - side * 0.040, 1.18 + r * 0.52, 0);
      root.add(ring);
    }
    root.add(ped, cap, gRing, pole, subIn, collar, scrollMesh);
  }

  // 哥特双层镂空铁艺尖拱门头 + 鎏金挂丝带横杆
  const outerArchPts = [];
  const innerArchPts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const u = (t - 0.5) * 2; // -1..1
    const ax = u * 0.62;
    const ay = 2.53 + (1 - Math.abs(u)) * 0.44 + Math.sin(t * Math.PI) * 0.20;
    outerArchPts.push(new THREE.Vector3(ax, ay + 0.11, 0));
    innerArchPts.push(new THREE.Vector3(ax * 0.88, ay - 0.02, 0));
  }
  const outerArchCurve = new THREE.CatmullRomCurve3(outerArchPts);
  const innerArchCurve = new THREE.CatmullRomCurve3(innerArchPts);
  const outerArch = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(outerArchCurve, 22, 0.024, 8, false)), mats.wroughtIron);
  const innerArch = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(innerArchCurve, 22, 0.017, 7, false)), mats.wroughtIron);
  outerArch.castShadow = true;

  // 水平鎏金挂带细杆（丝带整齐系挂于此）
  const hangBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 1.38, 10)), mats.gold);
  hangBar.rotation.z = Math.PI * 0.5;
  hangBar.position.set(0, 2.51, 0);

  // 尖拱顶雪晶鎏金徽饰与拱肩镂空卷花
  const crestStar = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.090, 0)), mats.gold);
  crestStar.scale.set(0.85, 1.45, 0.85);
  crestStar.position.set(0, 3.34, 0);
  const crestHaloRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.108, 0.012, 6, 16)), mats.gold);
  crestHaloRing.position.set(0, 3.12, 0);
  root.add(outerArch, innerArch, hangBar, crestStar, crestHaloRing);

  // 拱肩攀援立体 3D 花枝藤蔓（缠绕藤茎 + 弯曲翠绿小叶 + 立体四瓣樱粉/雪白小花朵与淡金花蕊，彻底取代 3 张平面粉卡！）
  const crownSprigs = new THREE.Group();
  const vineStemMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x265e3a, roughness: 0.72 }));
  const vineLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x35884e,
    emissive: new THREE.Color(0x10301b),
    emissiveIntensity: 0.12,
    roughness: 0.60,
    side: THREE.DoubleSide,
  }));
  const vineBlossomPinkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbcfe8,
    emissive: new THREE.Color(0xf4a8cc),
    emissiveIntensity: 0.08,
    roughness: 0.44,
    side: THREE.DoubleSide,
  }));
  const vineBlossomWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7fb,
    emissive: new THREE.Color(0xe0f2fe),
    emissiveIntensity: 0.08,
    roughness: 0.42,
    side: THREE.DoubleSide,
  }));
  const vineLeafGeo = createCurvedBotanicalLeafGeo(THREE, tracker, 0.068, 0.16);
  const vineFloretGeo = createPropsFloretGeo(THREE, tracker);
  const vineStamenGeo = tracker.geo(new THREE.SphereGeometry(0.009, 6, 5));

  [
    { tStart: 0.05, tEnd: 0.36, side: -1 },
    { tStart: 0.64, tEnd: 0.95, side: 1 },
  ].forEach((vs, vIdx) => {
    const vinePts = [];
    const steps = 10;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const t = vs.tStart + (vs.tEnd - vs.tStart) * f;
      const basePt = outerArchCurve.getPoint(t);
      const spiral = f * Math.PI * 3.2 + vIdx * 1.4;
      vinePts.push(new THREE.Vector3(
        basePt.x + Math.cos(spiral) * 0.032,
        basePt.y + Math.sin(spiral) * 0.022,
        basePt.z + Math.sin(spiral) * 0.038
      ));
    }
    const vineCurve = new THREE.CatmullRomCurve3(vinePts);
    const vineMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(vineCurve, 18, 0.009, 6, false)), vineStemMat);
    crownSprigs.add(vineMesh);

    // 沿藤茎生长 8 片立体翠绿小叶
    for (let l = 0; l < 8; l++) {
      const u = 0.08 + (l / 7) * 0.84;
      const pt = vineCurve.getPoint(u);
      const lf = new THREE.Mesh(vineLeafGeo, vineLeafMat);
      lf.position.copy(pt);
      lf.rotation.set(
        0.35 + (l % 3) * 0.22,
        vs.side * (0.6 + l * 0.85),
        (l % 2 === 0 ? 1 : -1) * (0.38 + (l % 3) * 0.16)
      );
      lf.scale.setScalar(0.72 + (l % 3) * 0.16);
      crownSprigs.add(lf);
    }

    // 沿藤茎点缀 5 朵立体四瓣粉白花朵 + 金色花蕊
    for (let b = 0; b < 5; b++) {
      const u = 0.14 + (b / 4) * 0.72;
      const pt = vineCurve.getPoint(u);
      const blossom = new THREE.Group();
      blossom.position.set(
        pt.x + (b % 2 === 0 ? 0.018 : -0.016),
        pt.y + 0.018,
        pt.z + (b % 2 === 0 ? 0.030 : -0.026)
      );
      const fl = new THREE.Mesh(vineFloretGeo, (b + vIdx) % 2 === 0 ? vineBlossomPinkMat : vineBlossomWhiteMat);
      fl.scale.setScalar(1.05 + (b % 2) * 0.24);
      const st = new THREE.Mesh(vineStamenGeo, mats.gold);
      st.position.z = 0.014;
      blossom.add(fl, st);
      blossom.rotation.set(-0.22 + (b % 3) * 0.18, (b % 2 === 0 ? 0.18 : Math.PI - 0.18), b * 0.5);
      crownSprigs.add(blossom);
    }
  });
  root.add(crownSprigs);

  // 3. 9 条错落自然的波浪褶皱丝绸祈愿带（彻底告别 5 根冰棍棒直条塑料布！）
  const ribbonSpecs = [
    { x: -0.49, w: 0.060, h: 1.04, pCol: '#1658eb', aCol: '#e5c16b', ry: 0.18, phase: 0.3 },
    { x: -0.37, w: 0.054, h: 1.22, pCol: '#93c5fd', aCol: '#f8fafc', ry: -0.14, phase: 1.1 },
    { x: -0.25, w: 0.070, h: 1.34, pCol: '#f0f7ff', aCol: '#60a5fa', ry: 0.12, phase: 2.0 },
    { x: -0.12, w: 0.058, h: 1.16, pCol: '#e5c16b', aCol: '#fff8dc', ry: -0.20, phase: 2.8 },
    { x: 0.00,  w: 0.076, h: 1.40, pCol: '#1658eb', aCol: '#f3d482', ry: 0.06, phase: 3.6 },
    { x: 0.13,  w: 0.056, h: 1.20, pCol: '#f0b8ca', aCol: '#fde8ef', ry: 0.22, phase: 4.3 },
    { x: 0.25,  w: 0.068, h: 1.30, pCol: '#7dd3fc', aCol: '#f4f9ff', ry: -0.12, phase: 5.1 },
    { x: 0.37,  w: 0.054, h: 1.14, pCol: '#e5c16b', aCol: '#fff8e2', ry: 0.16, phase: 5.9 },
    { x: 0.49,  w: 0.060, h: 1.00, pCol: '#e8f3ff', aCol: '#93c5fd', ry: -0.18, phase: 6.7 },
  ];

  const ribbons = [];
  const knotRingGeo = tracker.geo(new THREE.TorusGeometry(0.023, 0.007, 6, 10));
  const bowLoopGeo = tracker.geo(new THREE.TorusGeometry(0.020, 0.006, 5, 10));

  for (let i = 0; i < ribbonSpecs.length; i++) {
    const rs = ribbonSpecs[i];
    const rTex = createSilkRibbonTex(THREE, tracker, rs.pCol, rs.aCol);
    const rMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: rTex ? 0xffffff : rs.pCol,
      ...(rTex ? { map: rTex } : {}),
      roughness: 0.48,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }));
    const wave = createWaveDrapedRibbonGeo(THREE, tracker, rs.w, rs.h, rs.phase);
    const mesh = new THREE.Mesh(wave.geo, rMat);
    mesh.position.set(rs.x, 2.50, (i % 2 === 0 ? 0.012 : -0.012));
    mesh.rotation.y = rs.ry;
    mesh.castShadow = true;
    root.add(mesh);

    // 系在横杆上的丝带缠结与双耳蝴蝶结
    const knotMat = tracker.mat(new THREE.MeshStandardMaterial({ color: rs.pCol, roughness: 0.52 }));
    const knotRing = new THREE.Mesh(knotRingGeo, knotMat);
    knotRing.rotation.y = Math.PI * 0.5;
    knotRing.position.set(rs.x, 2.51, 0);
    const bowL = new THREE.Mesh(bowLoopGeo, knotMat);
    bowL.position.set(rs.x - 0.020, 2.525, 0.015);
    bowL.rotation.z = 0.45;
    const bowR = new THREE.Mesh(bowLoopGeo, knotMat);
    bowR.position.set(rs.x + 0.020, 2.525, 0.015);
    bowR.rotation.z = -0.45;
    root.add(knotRing, bowL, bowR);

    ribbons.push({
      mesh,
      posAttr: wave.geo.attributes.position,
      restPos: wave.restPos,
      length: wave.length,
      phase: rs.phase,
    });
  }

  // 4. 两枚小巧黄铜风铃悬于外卷铁艺末端
  const chimes = [];
  const bellGeo = tracker.geo(new THREE.ConeGeometry(0.038, 0.088, 10, 1, true));
  const cordGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 5));
  for (const side of [-1, 1]) {
    const chimePivot = new THREE.Group();
    chimePivot.position.set(side * 0.82, 2.45, 0);
    const cord = new THREE.Mesh(cordGeo, mats.gold);
    cord.position.y = -0.11;
    const bell = new THREE.Mesh(bellGeo, mats.gold);
    bell.position.y = -0.25;
    chimePivot.add(cord, bell);
    root.add(chimePivot);
    chimes.push({ pivot: chimePivot, side });
  }

  // 基座前缘香槟金镶边雪瓷白祈愿香炉 / 丝带篮（替代暗棕胡桃木小桶，融入雪瓷+皇家蓝+香槟金审美！）
  const wishCenser = new THREE.Group();
  wishCenser.name = 'arbor_porcelain_wish_censer';
  wishCenser.position.set(0.32, 0.22, 0.28);

  const censerFoot = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.24, 0.024, 0.24, 0.007), mats.marbleTrim);
  censerFoot.position.y = 0.012;
  const censerBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.110, 0.022),
    new THREE.Vector2(0.084, 0.048),
    new THREE.Vector2(0.132, 0.098),
    new THREE.Vector2(0.146, 0.142),
    new THREE.Vector2(0.156, 0.168),
    new THREE.Vector2(0.134, 0.172),
    new THREE.Vector2(0.120, 0.148),
    new THREE.Vector2(0.002, 0.138),
  ], 18));
  const censerBody = new THREE.Mesh(censerBodyGeo, mats.marbleTrim);
  censerBody.position.y = 0.024;
  censerBody.castShadow = true;
  censerBody.receiveShadow = true;

  const censerRimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.148, 0.011, 8, 22)), mats.gold);
  censerRimGold.rotation.x = Math.PI * 0.5;
  censerRimGold.position.y = 0.192;
  const censerWaistGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.128, 0.0075, 6, 22)), mats.gold);
  censerWaistGold.rotation.x = Math.PI * 0.5;
  censerWaistGold.position.y = 0.118;
  const censerBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.108, 0.007, 6, 20)), mats.gold);
  censerBaseGold.rotation.x = Math.PI * 0.5;
  censerBaseGold.position.y = 0.040;

  // 正面皇家蓝珐琅小徽章与左右镂空金提环
  const censerMedallion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 12)), mats.royalBlue);
  censerMedallion.rotation.x = Math.PI * 0.5;
  censerMedallion.position.set(0, 0.118, 0.132);
  const censerMedRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.005, 6, 14)), mats.gold);
  censerMedRim.position.set(0, 0.118, 0.138);
  const censerHandleGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.007, 6, 14));
  const handleL = new THREE.Mesh(censerHandleGeo, mats.gold);
  handleL.position.set(-0.152, 0.136, 0);
  handleL.rotation.z = 0.25;
  const handleR = new THREE.Mesh(censerHandleGeo, mats.gold);
  handleR.position.set(0.152, 0.136, 0);
  handleR.rotation.z = -0.25;
  wishCenser.add(censerFoot, censerBody, censerRimGold, censerWaistGold, censerBaseGold, censerMedallion, censerMedRim, handleL, handleR);

  // 篮内整洁斜插的象牙白祈愿笺与卷折皇家蓝 / 冰晶青丝带卷
  const scrollPaperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.78 }));
  const ribbonRollBlueMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1658eb, roughness: 0.46, metalness: 0.12 }));
  const ribbonRollIceMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.46, metalness: 0.10 }));
  const scrollGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.014, 0.145, 8));
  const tieGeo = tracker.geo(new THREE.TorusGeometry(0.016, 0.0035, 5, 10));
  const scrollOffsets = [
    [-0.048, 0.21, -0.018, 0.18, 0.22, scrollPaperMat],
    [-0.012, 0.22, 0.024, -0.14, 0.08, ribbonRollBlueMat],
    [0.026, 0.215, -0.022, 0.16, -0.18, scrollPaperMat],
    [0.056, 0.205, 0.018, -0.18, -0.26, ribbonRollIceMat],
  ];
  for (let k = 0; k < scrollOffsets.length; k++) {
    const [sx, sy, sz, rx, rz, sMat] = scrollOffsets[k];
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.set(rx, k * 0.6, rz);
    sg.add(new THREE.Mesh(scrollGeo, sMat));
    const tie = new THREE.Mesh(tieGeo, mats.gold);
    tie.rotation.x = Math.PI * 0.5;
    sg.add(tie);
    wishCenser.add(sg);
  }
  root.add(wishCenser);

  // 克制柔和的共鸣微光（无 PointLight，常态极克制）
  const glowTex = safeGetGlowDisc(worldTex);
  const auraMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let auraSprite = null;
  if (auraMat) {
    auraSprite = new THREE.Sprite(auraMat);
    auraSprite.position.set(0, 2.0, 0.14);
    auraSprite.scale.set(1.8, 1.6, 1);
    root.add(auraSprite);
  }

  let wishWaveTimer = 0;

  return {
    group: root,
    triggerWishWave() {
      wishWaveTimer = 3.2;
    },
    update(dt, elapsed, env) {
      if (wishWaveTimer > 0) wishWaveTimer = Math.max(0, wishWaveTimer - dt);
      const waveBoost = wishWaveTimer > 0 ? Math.sin(Math.min(1, wishWaveTimer / 3.2) * Math.PI) : 0;
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28;
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;

      // 实时丝绸风浪波动（零 GC，直接更新顶点）
      const amp = 0.042 + wind * 0.075 + waveBoost * 0.11;
      const spd = 2.0 + wind * 1.4 + waveBoost * 2.2;
      for (let i = 0; i < ribbons.length; i++) {
        const rb = ribbons[i];
        const pos = rb.posAttr;
        const rest = rb.restPos;
        const len = rb.length;
        const ph = rb.phase;
        for (let v = 0; v < pos.count; v++) {
          const rx = rest[v * 3];
          const ry = rest[v * 3 + 1];
          const rz = rest[v * 3 + 2];
          const downT = Math.max(0, Math.min(1, -ry / len));
          const w = downT * downT;
          const dx = Math.sin(elapsed * spd - downT * 4.2 + ph) * amp * w + wind * 0.06 * w;
          const dz = Math.cos(elapsed * (spd * 0.82) - downT * 3.4 + ph * 1.3) * amp * 0.72 * w;
          pos.setXYZ(v, rx + dx, ry, rz + dz);
        }
        pos.needsUpdate = true;
      }

      crownSprigs.rotation.z = Math.sin(elapsed * 1.5) * (0.02 + wind * 0.03);
      for (let i = 0; i < chimes.length; i++) {
        const ch = chimes[i];
        ch.pivot.rotation.z = Math.sin(elapsed * (2.4 + waveBoost * 4.5) + ch.side) * (0.06 + wind * 0.08 + waveBoost * 0.24);
      }
      crestStar.rotation.y = elapsed * (0.65 + waveBoost * 2.2);

      if (auraMat && auraSprite) {
        auraMat.opacity = Math.min(0.42, 0.06 + duskF * 0.05 + nightF * 0.09 + waveBoost * 0.28);
        const sc = 1.65 + waveBoost * 0.65 + Math.sin(elapsed * 1.8) * 0.08;
        auraSprite.scale.set(sc, sc * 0.9, 1);
      }
    },
  };
}

/**
 * 英雄物品景 ②：精雕「刻名白石毕业生纪念碑」（东迁至 x: 14.15 避开右画幅硬裁，关掉过曝灯条）
 */
function buildWhiteStoneAlumniMonument(THREE, tracker, H, worldTex, mats, flowerAssets) {
  const root = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.35,
    d: 1.42,
    opacity: 0.22,
    y: 0.010,
    color: 0x1b303a,
    shape: 'oval',
  });
  root.add(shadow);

  // 两级倒角雪瓷碑座 + 淡金饰线
  const stepA = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 2.12, 0.18, 1.06, 0.024), mats.ashlarStone);
  stepA.position.y = 0.09;
  stepA.receiveShadow = true;
  const stepB = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 1.84, 0.16, 0.86, 0.022), mats.marbleTrim);
  stepB.position.y = 0.26;
  stepB.receiveShadow = true;
  const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.032, 0.90)), mats.gold);
  goldBand.position.y = 0.20;
  root.add(stepA, stepB, goldBand);

  // 主白石碑体、左右雕花小石柱与哥特尖顶碑帽
  const steleBody = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 1.48, 2.15, 0.34, 0.026), mats.ashlarStone);
  steleBody.position.set(0, 1.42, 0);
  steleBody.castShadow = true;
  steleBody.receiveShadow = true;
  root.add(steleBody);

  for (const sx of [-0.78, 0.78]) {
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.092, 0.108, 2.16, 10)), mats.marbleTrim);
    col.position.set(sx, 1.43, 0.06);
    col.castShadow = true;
    const colCap = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.24, 0.12, 0.26, 0.018), mats.marbleTrim);
    colCap.position.set(sx, 2.52, 0.06);
    const colGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.102, 0.015, 6, 12)), mats.gold);
    colGold.rotation.x = Math.PI * 0.5;
    colGold.position.set(sx, 2.44, 0.06);
    root.add(col, colCap, colGold);
  }

  const cornice = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 1.82, 0.14, 0.48, 0.022), mats.marbleTrim);
  cornice.position.set(0, 2.56, 0.02);
  const gableGeo = tracker.geo(new THREE.ConeGeometry(0.94, 0.66, 4));
  gableGeo.rotateY(Math.PI * 0.25);
  const gable = new THREE.Mesh(gableGeo, mats.ashlarStone);
  gable.scale.set(1.26, 1.0, 0.38);
  gable.position.set(0, 2.94, 0.02);
  gable.castShadow = true;
  const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.12, 0)), mats.gold);
  finial.scale.set(0.8, 1.4, 0.8);
  finial.position.set(0, 3.40, 0.02);
  root.add(cornice, gable, finial);

  // 核心组件：关闭刺眼 withLightBar，严控 withPointLight: false，彻底杜绝过曝白光！
  const ornateFrame = H.createOrnateFramePainting(tracker, {
    width: 1.32,
    height: 1.66,
    frameWidth: 0.09,
    subject: 'alpine',
    seed: 712,
    frameColor: 0xdcb45c,
    withLightBar: false,
    withPointLight: false,
  });
  ornateFrame.position.set(0, 1.46, 0.175);

  const rollTex = createAlumniRollTabletTexture(THREE, tracker, H);
  let tabletFaceMat = null;
  if (rollTex) {
    tabletFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: rollTex,
      emissiveMap: rollTex,
      emissive: new THREE.Color(0xcce4ff),
      // 严控低自发光，清晰锐利绝不过曝！
      emissiveIntensity: 0.025,
      roughness: 0.60,
      metalness: 0.04,
    }));
    const tabletFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.06, 1.40)), tabletFaceMat);
    tabletFace.position.z = 0.036;
    ornateFrame.add(tabletFace);
  }
  root.add(ornateFrame);

  // 碑前左右白石花钵：翠绿弯叶 + 立体六瓣白百合花束（告别 3 颗乒乓球！）
  const urnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.075, 0.08),
    new THREE.Vector2(0.145, 0.20),
    new THREE.Vector2(0.135, 0.26),
    new THREE.Vector2(0.155, 0.29),
    new THREE.Vector2(0.11, 0.29),
  ], 12));

  const urnSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.112, 0.095, 0.032, 10));
  const urnSoilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2d241d, roughness: 0.94 }));
  const lilyCalyxGeo = tracker.geo(new THREE.ConeGeometry(0.016, 0.028, 6));
  lilyCalyxGeo.rotateX(Math.PI);

  for (const sx of [-0.74, 0.74]) {
    const urn = new THREE.Mesh(urnGeo, mats.marbleTrim);
    urn.position.set(sx, 0.34, 0.30);
    const urnSoil = new THREE.Mesh(urnSoilGeo, urnSoilMat);
    urnSoil.position.set(sx, 0.59, 0.30);
    root.add(urn, urnSoil);
    // 6 片翠绿舒展弧叶 + 3 朵带弯曲花茎插入花钵的精致立体六瓣白百合
    for (let l = 0; l < 6; l++) {
      const la = (l / 6) * Math.PI * 2 + 0.3;
      const lf = new THREE.Mesh(flowerAssets.leafGeo, flowerAssets.leafMat);
      lf.position.set(sx + Math.cos(la) * 0.04, 0.61, 0.30 + Math.sin(la) * 0.04);
      lf.rotation.set(0.32, la, 0);
      lf.scale.setScalar(0.68);
      root.add(lf);
    }
    for (let k = 0; k < 3; k++) {
      const ka = (k / 3) * Math.PI * 2 + 0.5;
      const lx = sx + Math.cos(ka) * 0.05;
      const ly = 0.68 + (k === 0 ? 0.05 : 0.01);
      const lz = 0.30 + Math.sin(ka) * 0.05;
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx + Math.cos(ka) * 0.016, 0.54, 0.30 + Math.sin(ka) * 0.016),
        new THREE.Vector3(sx + Math.cos(ka) * 0.036, 0.625, 0.30 + Math.sin(ka) * 0.036),
        new THREE.Vector3(lx, ly + 0.010, lz),
      ]);
      const stem = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.0065, 6, false)),
        flowerAssets.leafMat
      );
      const calyx = new THREE.Mesh(lilyCalyxGeo, flowerAssets.leafLightMat);
      calyx.position.set(lx, ly - 0.004, lz);
      calyx.rotation.set(0.24, ka, 0);
      const lily = buildSculptedWhiteLily(THREE, tracker, flowerAssets.petalGeo, flowerAssets.lilyMat, flowerAssets.stamenMat, k === 0 ? 1.05 : 0.88);
      lily.position.set(lx, ly, lz);
      lily.rotation.set(0.24, ka, 0);
      root.add(stem, calyx, lily);
    }
  }

  // 极柔和顶饰星晕（克制绝不漏白光）
  const glowTex = safeGetGlowDisc(worldTex);
  const crestHaloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.07,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let crestHalo = null;
  if (crestHaloMat) {
    crestHalo = new THREE.Sprite(crestHaloMat);
    crestHalo.position.set(0, 3.40, 0.08);
    crestHalo.scale.set(0.85, 0.85, 1);
    root.add(crestHalo);
  }

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      ornateFrame.update(elapsed, env);
      inspectPulse = Math.max(0, inspectPulse - dt * 0.65);
      const duskF = (env && env.duskFactor) || 0;
      const nightF = (env && env.nightFactor) || 0;

      if (tabletFaceMat) {
        tabletFaceMat.emissiveIntensity = Math.min(0.16, 0.02 + duskF * 0.025 + nightF * 0.06 + inspectPulse * 0.08);
      }
      finial.rotation.y = elapsed * (0.7 + inspectPulse * 2.6);
      if (crestHaloMat && crestHalo) {
        crestHaloMat.opacity = Math.min(0.36, 0.06 + duskF * 0.04 + nightF * 0.08 + inspectPulse * 0.24);
        const sc = 0.82 + inspectPulse * 0.42;
        crestHalo.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * 英雄物品景 ③：林径雪瓷白石长凳 + 毕业生手记书堆 + 立体白百合铃兰花束
 */
function buildMemorialBenchAndNotes(THREE, tracker, H, worldTex, mats, flowerAssets) {
  const root = new THREE.Group();

  const benchShadow = H.createContactShadowDecal(tracker, {
    w: 2.02,
    d: 0.96,
    opacity: 0.20,
    y: 0.009,
    color: 0x1b303a,
    shape: 'oval',
  });
  root.add(benchShadow);

  // 精雕古典欧式卷草狮脚雪瓷白石长凳（ExtrudeGeometry S 形曲线雕花石腿 + 雕花垂边座面 + 香槟金菱花浮雕，告别两块方砖顶平板！）
  const scrollLegShape = new THREE.Shape();
  scrollLegShape.moveTo(-0.26, 0.0);
  scrollLegShape.lineTo(0.26, 0.0);
  scrollLegShape.quadraticCurveTo(0.28, 0.07, 0.20, 0.11);
  scrollLegShape.quadraticCurveTo(0.14, 0.20, 0.21, 0.30);
  scrollLegShape.quadraticCurveTo(0.28, 0.37, 0.24, 0.42);
  scrollLegShape.lineTo(-0.24, 0.42);
  scrollLegShape.quadraticCurveTo(-0.28, 0.37, -0.21, 0.30);
  scrollLegShape.quadraticCurveTo(-0.14, 0.20, -0.20, 0.11);
  scrollLegShape.quadraticCurveTo(-0.28, 0.07, -0.26, 0.0);
  scrollLegShape.closePath();
  const scrollLegGeo = tracker.geo(new THREE.ExtrudeGeometry(scrollLegShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  scrollLegGeo.translate(0, 0, -0.07);
  scrollLegGeo.rotateY(Math.PI * 0.5);
  const legStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.032, 0));

  for (const lx of [-0.56, 0.56]) {
    const foot = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 0.28, 0.06, 0.58, 0.014), mats.ashlarStone);
    foot.position.set(lx, 0.03, 0);
    foot.receiveShadow = true;
    const pier = new THREE.Mesh(scrollLegGeo, mats.marbleTrim);
    pier.position.set(lx, 0.04, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.026, 0.50)), mats.gold);
    goldBand.position.set(lx, 0.445, 0);
    // 卷草腿前后精致鎏金圆花饰
    [-0.23, 0.23].forEach((sz) => {
      const stud = new THREE.Mesh(legStudGeo, mats.gold);
      stud.scale.set(0.85, 0.85, 0.55);
      stud.position.set(lx, 0.34, sz);
      root.add(stud);
    });
    root.add(foot, pier, goldBand);
  }
  const tieCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.54, 0.18, 0),
    new THREE.Vector3(-0.24, 0.24, 0),
    new THREE.Vector3(0.0, 0.26, 0),
    new THREE.Vector3(0.24, 0.24, 0),
    new THREE.Vector3(0.54, 0.18, 0),
  ]);
  const tieBeam = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(tieCurve, 16, 0.042, 8, false)), mats.ashlarStone);
  const tieCenterGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.045, 0)), mats.gold);
  tieCenterGem.scale.set(1.2, 0.85, 0.7);
  tieCenterGem.position.set(0, 0.26, 0.035);
  const seatBase = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 1.54, 0.055, 0.56, 0.014), mats.ashlarStone);
  seatBase.position.y = 0.47;
  const seatTop = new THREE.Mesh(createBeveledBoxGeo(THREE, tracker, 1.66, 0.080, 0.64, 0.020), mats.marbleTrim);
  seatTop.position.y = 0.515;
  seatTop.castShadow = true;
  seatTop.receiveShadow = true;
  const goldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.60, 0.022, 0.635)), mats.gold);
  goldTrim.position.y = 0.492;
  // 座面正前中央香槟金菱花装饰扣
  const seatFrontGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 0)), mats.gold);
  seatFrontGem.scale.set(1.35, 0.72, 0.45);
  seatFrontGem.position.set(0, 0.492, 0.322);
  root.add(tieBeam, tieCenterGem, seatBase, seatTop, goldTrim, seatFrontGem);

  // 1. 长凳左端精装毕业生手记书堆
  const seatBookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 1,
    scale: 0.84,
    seed: 73,
    withShadow: false,
  });
  seatBookstack.position.set(-0.42, 0.552, -0.02);
  seatBookstack.rotation.y = 0.26;
  root.add(seatBookstack);

  // 2. 长凳中央系着冰蓝丝带的「林间毕业手记」可交互单本
  const diaryRig = new THREE.Group();
  diaryRig.position.set(0.14, 0.554, 0.04);
  diaryRig.rotation.y = -0.18;

  const coverTex = createGraduateDiaryCoverTexture(THREE, tracker, H);
  const diaryCoverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: coverTex ? 0xffffff : 0x1658eb,
    ...(coverTex ? { map: coverTex } : {}),
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.04,
    roughness: 0.44,
    metalness: 0.12,
  }));
  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x15368a, roughness: 0.55 }));
  const pageMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.85 }));

  const bw = 0.24;
  const bd = 0.31;
  const bh = 0.048;
  const botB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.008, bd)), leatherMat);
  botB.position.y = 0.004;
  const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw - 0.016, bh - 0.016, bd - 0.018)), pageMat);
  pages.position.set(0.004, bh * 0.5, 0);
  const topB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.009, bd)), leatherMat);
  topB.position.y = bh - 0.0045;
  const coverFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(bw * 0.96, bd * 0.96)), diaryCoverMat);
  coverFace.rotation.x = -Math.PI * 0.5;
  coverFace.position.y = bh + 0.0015;

  const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.16,
    roughness: 0.48,
  }));
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, bh * 0.55, 0.04),
    new THREE.Vector3(0.04, bh * 0.48, bd * 0.52),
    new THREE.Vector3(0.05, 0.01, bd * 0.62),
    new THREE.Vector3(0.06, -0.05, bd * 0.70),
  ]);
  const ribbon = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribbonCurve, 10, 0.005, 6, false)), ribbonMat);
  diaryRig.add(botB, pages, topB, coverFace, ribbon);

  const glowTex = safeGetGlowDisc(worldTex);
  const glintMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xf6df9c,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let glint = null;
  if (glintMat) {
    glint = new THREE.Sprite(glintMat);
    glint.position.set(0, 0.14, 0);
    glint.scale.set(0.36, 0.36, 1);
    diaryRig.add(glint);
  }
  root.add(diaryRig);

  // 3. 长凳右端系皇家蓝丝带的精致立体白百合与绿叶花束（有机弯曲花茎，告别直圆柱棍！）
  const bouquet = new THREE.Group();
  bouquet.position.set(0.50, 0.568, -0.06);
  bouquet.rotation.set(0.10, -0.45, 0.05);
  for (let k = 0; k < 4; k++) {
    const a = (k - 1.5) * 0.20;
    const oz = (k - 1.5) * 0.022;
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.13, 0.010, oz * 0.6),
      new THREE.Vector3(0.05, 0.018, oz * 0.9),
      new THREE.Vector3(-0.04, 0.024 + (k % 2) * 0.008, oz * 1.1),
      new THREE.Vector3(-0.13 - (k % 2) * 0.025, 0.032 + (k % 2) * 0.014, (k - 1.5) * 0.034),
    ]);
    const st = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.0065, 6, false)), flowerAssets.leafMat);
    const lf = new THREE.Mesh(flowerAssets.leafGeo, flowerAssets.leafMat);
    lf.position.set(0.04, 0.018, oz);
    lf.rotation.set(Math.PI * 0.44, a - 0.5, 0.35);
    lf.scale.setScalar(0.56);
    const lily = buildSculptedWhiteLily(THREE, tracker, flowerAssets.petalGeo, flowerAssets.lilyMat, flowerAssets.stamenMat, 0.78);
    lily.position.set(-0.13 - (k % 2) * 0.025, 0.032 + (k % 2) * 0.014, (k - 1.5) * 0.034);
    lily.rotation.z = Math.PI * 0.42;
    bouquet.add(st, lf, lily);
  }
  const tieBow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.010, 6, 12)), mats.royalBlue);
  tieBow.rotation.y = Math.PI * 0.5;
  tieBow.position.set(0.04, 0.02, 0);
  bouquet.add(tieBow);
  root.add(bouquet);

  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 2.4;
    },
    update(dt, elapsed, env) {
      seatBookstack.update(elapsed);
      if (inspectTimer > 0) inspectTimer = Math.max(0, inspectTimer - dt);
      const lift = inspectTimer > 0 ? Math.sin(Math.min(1, inspectTimer / 2.4) * Math.PI) : 0;
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;

      diaryRig.position.y = 0.554 + lift * 0.15 + (lift > 0.01 ? Math.sin(elapsed * 5.0) * 0.014 : 0);
      diaryRig.rotation.z = Math.sin(elapsed * 3.2) * 0.06 * lift;
      diaryRig.rotation.x = -0.14 * lift;
      diaryCoverMat.emissiveIntensity = 0.04 + duskF * 0.04 + nightF * 0.09 + lift * 0.30;

      if (glintMat && glint) {
        glintMat.opacity = Math.min(0.55, 0.10 + 0.05 * Math.sin(elapsed * 2.6) + nightF * 0.10 + lift * 0.36);
        const sc = 0.34 + lift * 0.38 + 0.04 * Math.sin(elapsed * 3.0);
        glint.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * 英雄物品景 ④：雕花复古铸铁纪念林灯柱（H.createCarvedLanternPost, withLight: false）
 */
function buildMemorialLanternPost(THREE, tracker, H, worldTex, mats, { height = 3.25, style = 'curved', idx = 0 } = {}) {
  const root = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: 1.22,
    d: 1.22,
    opacity: 0.21,
    y: 0.009,
    color: 0x1b303a,
    shape: 'oval',
  });
  root.add(shadow);

  // 八角雪瓷白石灯座 + 地下稳固延伸石础（确保岸坡处绝不悬脚！）+ 淡金腰环
  const subFooting = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.40, 0.44, 0.28, 8)), mats.ashlarStone);
  subFooting.position.y = -0.14;
  subFooting.receiveShadow = true;
  const basePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.30, 0.40, 0.24, 8)), mats.ashlarStone);
  basePlinth.position.y = 0.12;
  basePlinth.receiveShadow = true;
  const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.34, 0.055, 8)), mats.marbleTrim);
  collar.position.y = 0.18;
  const goldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.016, 6, 8)), mats.gold);
  goldRing.rotation.x = Math.PI * 0.5;
  goldRing.rotation.z = Math.PI / 8;
  goldRing.position.y = 0.24;
  root.add(subFooting, basePlinth, collar, goldRing);

  const post = H.createCarvedLanternPost(tracker, {
    height,
    style,
    color: 0xffd78a,
    ironColor: 0x202d42,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  post.position.y = 0.24;
  root.add(post);

  // 遍历 post 中全部 Sprite 光晕，彻底压制黄昏晴天过曝纯白死斑（scale 0.65..0.85m, opacity <= 0.24）
  const postSprites = [];
  post.traverse((ch) => {
    if (ch.isSprite && ch.material) {
      const isOuter = ch.renderOrder >= 3 || ch.scale.x > 1.0;
      const initSc = isOuter ? 0.78 : 0.66;
      ch.scale.set(initSc, initSc, 1);
      ch.material.opacity = isOuter ? 0.18 : 0.20;
      postSprites.push({ sprite: ch, mat: ch.material, isOuter });
    } else if (ch.isMesh && ch.material && ch.material.toneMapped === false) {
      ch.material.toneMapped = true;
    }
  });
  if (post.glassMat) {
    post.glassMat.emissiveIntensity = 0.76;
  }

  // 柔和暖金地面光池（零额外 PointLight，随黄昏/夜色轻柔晕染石径与草缘）
  const glowDiscTex = typeof worldTex?.glowDisc === 'function' ? worldTex.glowDisc() : null;
  let groundPoolMat = null;
  if (glowDiscTex) {
    const poolGeo = tracker.geo(new THREE.CircleGeometry(1.26, 22));
    poolGeo.rotateX(-Math.PI * 0.5);
    groundPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffc86e,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const groundPool = new THREE.Mesh(poolGeo, groundPoolMat);
    groundPool.position.set(style === 'curved' ? 0.42 : 0, 0.016, 0);
    groundPool.renderOrder = 2;
    root.add(groundPool);
  }

  return {
    group: root,
    update(elapsed, env) {
      post.update(elapsed, env);
      const dF = (env && env.duskFactor) || 0;
      const nF = (env && env.nightFactor) || 0;
      const pureNight = Math.max(0, Math.min(1, (nF - dF * 0.30) / 0.70));
      const breath = 0.95 + 0.05 * Math.sin(elapsed * 4.2 + idx * 1.7);
      if (post.glassMat) {
        post.glassMat.emissiveIntensity = Math.min(1.02, (0.64 + dF * 0.16 + pureNight * 0.24) * breath);
      }
      for (let s = 0; s < postSprites.length; s++) {
        const ps = postSprites[s];
        const baseSc = ps.isOuter ? (0.76 + pureNight * 0.06) : (0.66 + pureNight * 0.05);
        const clampedSc = Math.max(0.65, Math.min(0.85, baseSc * breath));
        ps.sprite.scale.set(clampedSc, clampedSc, 1);
        const targetOp = ps.isOuter
          ? (0.14 + dF * 0.05 + pureNight * 0.05) * breath
          : (0.15 + dF * 0.06 + pureNight * 0.04) * breath;
        ps.mat.opacity = Math.min(0.24, targetOp);
      }
      if (groundPoolMat) {
        groundPoolMat.opacity = Math.min(0.30, (0.10 + dF * 0.10 + pureNight * 0.12) * breath);
      }
    },
  };
}

/**
 * 次级微细节：立体翠绿弧叶 + 精致北极铃兰花丛 + 淡蓝绣球花团
 * （彻底删除 frostBloom 深蓝碎布五角星纸片球，全程立体 3D 植物花叶建模！）
 */
function buildLilyOfTheValleyPatch(THREE, tracker, H, mats, flowerAssets, { width = 1.25, depth = 0.85, seed = 1 } = {}) {
  const root = new THREE.Group();

  const shadow = H.createContactShadowDecal(tracker, {
    w: width + 0.18,
    d: depth + 0.18,
    opacity: 0.18,
    y: 0.009,
    color: 0x1b303a,
    shape: 'oval',
  });
  root.add(shadow);

  let s = (seed * 2654435761) >>> 0;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // 1. 14 片舒展弯曲的翠绿铃兰阔叶底托（真实植物层次，零碎布纸片！）
  const leafCount = 14;
  for (let i = 0; i < leafCount; i++) {
    const a = (i / leafCount) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const ox = Math.cos(a) * width * (0.14 + rng() * 0.26);
    const oz = Math.sin(a) * depth * (0.14 + rng() * 0.26);
    const lf = new THREE.Mesh(flowerAssets.leafGeo, i % 2 === 0 ? flowerAssets.leafMat : flowerAssets.leafLightMat);
    lf.position.set(ox, 0.02, oz);
    lf.rotation.set(0.24 + rng() * 0.28, a, (rng() - 0.5) * 0.18);
    const sc = 0.82 + rng() * 0.45;
    lf.scale.set(sc, sc, sc);
    root.add(lf);
  }

  // 2. 3 团精致立体冰蓝/雪白小绣球花球（下移落座于翠绿叶簇表面 + 补建弯曲木质花茎与托叶扎根泥土，零凌空悬浮！）
  const headCount = 3;
  for (let h = 0; h < headCount; h++) {
    const ha = (h / headCount) * Math.PI * 2 + seed * 0.7;
    const hx = Math.cos(ha) * width * 0.28;
    const hz = Math.sin(ha) * depth * 0.24;
    const hy = 0.165 + rng() * 0.055;
    const hydStemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hx * 0.45, -0.02, hz * 0.45),
      new THREE.Vector3(hx * 0.78, hy * 0.54, hz * 0.78),
      new THREE.Vector3(hx, hy, hz),
    ]);
    const hydStem = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(hydStemCurve, 7, 0.0085, 5, false)),
      flowerAssets.leafMat
    );
    root.add(hydStem);
    for (let cl = 0; cl < 2; cl++) {
      const cla = ha + (cl === 0 ? 0.85 : -0.85);
      const collarLeaf = new THREE.Mesh(flowerAssets.leafGeo, cl === 0 ? flowerAssets.leafMat : flowerAssets.leafLightMat);
      collarLeaf.position.set(hx * 0.88, Math.max(0.02, hy - 0.075), hz * 0.88);
      collarLeaf.rotation.set(0.46, cla, 0);
      collarLeaf.scale.setScalar(0.56);
      root.add(collarLeaf);
    }
    const headG = new THREE.Group();
    headG.position.set(hx, hy, hz);
    const headR = 0.095;
    const core = new THREE.Mesh(flowerAssets.hydCoreGeo, flowerAssets.hydCoreMat);
    headG.add(core);
    const floretCount = 34;
    for (let f = 0; f < floretCount; f++) {
      const ff = (f + 0.5) / floretCount;
      const phi = Math.acos(Math.max(-1, Math.min(1, 1 - 1.60 * ff)));
      const th = f * 2.3999632 + h * 1.17;
      const radJ = headR * (0.78 + rng() * 0.24);
      const fx = Math.sin(phi) * Math.cos(th) * radJ;
      const fy = Math.cos(phi) * radJ * 0.90;
      const fz = Math.sin(phi) * Math.sin(th) * radJ;
      const fMat = ff > 0.62
        ? flowerAssets.hydRoyalMat
        : (ff > 0.22 ? ((f + h) % 3 === 0 ? flowerAssets.hydRoyalMat : flowerAssets.hydBlueMat) : ((f + h) % 2 === 0 ? flowerAssets.hydIceMat : flowerAssets.hydBlueMat));
      const fl = new THREE.Mesh(flowerAssets.floretGeo, fMat);
      fl.position.set(fx, fy, fz);
      fl.lookAt(fx * 4, fy * 4, fz * 4);
      fl.rotateZ(rng() * Math.PI * 0.5);
      fl.scale.setScalar(0.92 + rng() * 0.30);
      headG.add(fl);
    }
    root.add(headG);
  }

  // 3. 5 枝纤细拱垂北极铃兰花茎（每枝悬垂 4 朵精巧娇小雪瓷小铃铛，绝不发大如白大葱！）
  const bellGeo = flowerAssets.bellGeo;
  const stems = [];
  const count = 5;
  for (let i = 0; i < count; i++) {
    const sg = new THREE.Group();
    const ox = ((i / (count - 1)) - 0.5) * width * 0.58;
    const oz = (i % 2 === 0 ? 1 : -1) * depth * 0.16;
    const sh = 0.34 + (i % 3) * 0.07;
    const dir = i % 2 === 0 ? 1 : -1;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(dir * 0.04, sh * 0.68, 0.02),
      new THREE.Vector3(dir * 0.12, sh, 0.05),
      new THREE.Vector3(dir * 0.17, sh - 0.06, 0.08),
    ]);
    const stemMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 10, 0.0055, 5, false)), flowerAssets.leafMat);
    sg.add(stemMesh);

    const bellT = [0.56, 0.72, 0.86, 0.98];
    for (let b = 0; b < bellT.length; b++) {
      const pt = curve.getPoint(bellT[b]);
      const bell = new THREE.Mesh(bellGeo, flowerAssets.bellMat);
      bell.position.set(pt.x, pt.y - 0.026, pt.z);
      bell.rotation.z = -dir * 0.18;
      bell.scale.setScalar(0.82 + (1 - b * 0.12) * 0.25);
      sg.add(bell);
    }

    sg.position.set(ox, 0, oz);
    root.add(sg);
    stems.push({ group: sg, phase: seed * 1.3 + i * 1.4 });
  }

  return {
    group: root,
    update(elapsed, env) {
      const wind = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.25;
      const duskF = (env && env.duskFactor) || 0;
      const nightF = (env && env.nightFactor) || 0;
      flowerAssets.bellMat.emissiveIntensity = 0.16 + duskF * 0.10 + nightF * 0.24 + 0.04 * Math.sin(elapsed * 2.1 + seed);
      const amp = 0.04 + wind * 0.085;
      for (let i = 0; i < stems.length; i++) {
        const st = stems[i];
        st.group.rotation.z = Math.sin(elapsed * 2.0 + st.phase) * amp;
        st.group.rotation.x = Math.cos(elapsed * 1.55 + st.phase) * amp * 0.55;
      }
    },
  };
}

/** 共享立体四瓣绣球小花几何体 */
function createPropsFloretGeo(THREE, tracker) {
  const p = new THREE.PlaneGeometry(0.048, 0.048, 1, 1);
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
    dummy.position.set(Math.cos(a) * 0.023, Math.sin(a) * 0.023, 0.007);
    dummy.rotation.set(0.28 * Math.sin(a), -0.28 * Math.cos(a), a);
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
 * 物品景增强主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'memorial_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  const marblePbr = safeGetMarblePbr(worldTex);

  // 共享雪瓷大理石 + 皇家蓝 + 淡金 + 锻铁材质库
  const mats = {
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xebf2fa,
      ...(marblePbr.map ? { map: marblePbr.map } : {}),
      ...(marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
      ...(marblePbr.bumpMap ? { bumpMap: marblePbr.bumpMap, bumpScale: 0.016 } : {}),
      ...(marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.52,
      metalness: 0.05,
    })),
    marbleTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5faff,
      ...(marblePbr.map ? { map: marblePbr.map } : {}),
      ...(marblePbr.normalMap ? { normalMap: marblePbr.normalMap, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
      ...(marblePbr.roughnessMap ? { roughnessMap: marblePbr.roughnessMap } : {}),
      roughness: 0.36,
      metalness: 0.07,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.38,
      metalness: 0.16,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3bf68,
      roughness: 0.28,
      metalness: 0.86,
      emissive: new THREE.Color(0x8a6420),
      emissiveIntensity: 0.05,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x243144,
      roughness: 0.38,
      metalness: 0.82,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5d3d27,
      roughness: 0.70,
      metalness: 0.04,
    })),
  };

  // 共享精细 3D 植物花叶资产（零乒乓球、零白大葱、零深蓝碎布！）
  const flowerAssets = {
    leafGeo: createCurvedBotanicalLeafGeo(THREE, tracker, 0.13, 0.36),
    petalGeo: createLilyPetalGeo(THREE, tracker),
    floretGeo: createPropsFloretGeo(THREE, tracker),
    bellGeo: tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.042),
      new THREE.Vector2(0.013, 0.034),
      new THREE.Vector2(0.022, 0.016),
      new THREE.Vector2(0.030, 0.004),
      new THREE.Vector2(0.032, 0.0),
    ], 8)),
    leafMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x224f35, emissive: new THREE.Color(0x091d12), emissiveIntensity: 0.05, roughness: 0.74, side: THREE.DoubleSide })),
    leafLightMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x356447, emissive: new THREE.Color(0x0d2617), emissiveIntensity: 0.05, roughness: 0.72, side: THREE.DoubleSide })),
    lilyMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf8fbff,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.10,
      roughness: 0.28,
      clearcoat: 0.5,
      side: THREE.DoubleSide,
    })),
    stamenMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5c85c,
      emissive: new THREE.Color(0xeab308),
      emissiveIntensity: 0.22,
      roughness: 0.42,
    })),
    bellMat: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf6fbff,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.18,
      roughness: 0.24,
      clearcoat: 0.7,
      side: THREE.DoubleSide,
    })),
    hydCoreGeo: tracker.geo(new THREE.SphereGeometry(0.028, 7, 6)),
    hydCoreMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x132b5e, roughness: 0.88 })),
    hydRoyalMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: new THREE.Color(0x0f2260), emissiveIntensity: 0.09, roughness: 0.50, side: THREE.DoubleSide })),
    hydBlueMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.46, side: THREE.DoubleSide })),
    hydIceMat: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcbe8ff, roughness: 0.44, side: THREE.DoubleSide })),
  };

  // ==========================================================================
  // 1. 英雄物品景 ①：雕花铁艺白石祈愿丝带拱架（西移至 x: -6.35, z: -3.35，与主碑亭 -5.05 净空 0.38m、西围墙 -7.65 净空 0.38m！）
  // ==========================================================================
  const prayerArbor = buildPrayerRibbonBirchArbor(THREE, tracker, H, worldTex, mats);
  prayerArbor.group.position.set(-6.35, 0, -3.35);
  prayerArbor.group.rotation.y = 0.14;
  group.add(prayerArbor.group);

  // ==========================================================================
  // 2. 英雄物品景 ②：历届毕业生刻名白石纪念碑（东移至 x: 14.15 彻底避免默认右边缘半截漏光！）
  // ==========================================================================
  const alumniMonument = buildWhiteStoneAlumniMonument(THREE, tracker, H, worldTex, mats, flowerAssets);
  alumniMonument.group.position.set(14.15, 0, -3.25);
  alumniMonument.group.rotation.y = -0.28;
  group.add(alumniMonument.group);

  // ==========================================================================
  // 3. 英雄物品景 ③：林径白石长凳与毕业生手记书堆（x: -8.55, z: 2.38）
  // ==========================================================================
  const benchNotes = buildMemorialBenchAndNotes(THREE, tracker, H, worldTex, mats, flowerAssets);
  benchNotes.group.position.set(-8.55, 0, 2.38);
  benchNotes.group.rotation.y = Math.PI - 0.10;
  group.add(benchNotes.group);

  // ==========================================================================
  // 4. 英雄物品景 ④：4 座雕花复古铸铁纪念林灯柱（strictly withLight: false）
  //    第 3 座铸铁灯右移至 (3.15, -3.65) 彻底告别从长椅 bench1 背后戳出，优雅侧照石径与长椅且脱离树冠！
  // ==========================================================================
  const lampSpecs = [
    { x: -16.15, z: -2.65, ry: -0.45, height: 3.16, style: 'curved' },
    { x: -14.85, z: -2.45, ry: -0.25, height: 3.24, style: 'standing' },
    { x: 3.15,   z: -3.65, ry: -1.75, height: 2.55, style: 'curved' },
    { x: 16.35,  z: -2.15, ry: -0.62, height: 3.16, style: 'curved' },
  ];
  const lanternPosts = [];
  for (let i = 0; i < lampSpecs.length; i++) {
    const ls = lampSpecs[i];
    const lp = buildMemorialLanternPost(THREE, tracker, H, worldTex, mats, {
      height: ls.height,
      style: ls.style,
      idx: i,
    });
    lp.group.position.set(ls.x, 0, ls.z);
    lp.group.rotation.y = ls.ry;
    group.add(lp.group);
    lanternPosts.push(lp);
  }

  // ==========================================================================
  // 5. 次级微细节：立体翠绿北极铃兰与蓝绣球花丛 + 地面散落微细节 + 精致星芒微尘
  // ==========================================================================
  // 严格移除被祈愿架/碑亭活埋的原 [0]/[1] 花丛；所有花丛与石台、书堆 (-7.53, 2.24) 及石灯 (-6.3, 2.25) 保持充裕净空！
  const lilySpecs = [
    { x: 12.25,  z: -3.15, width: 1.08, depth: 0.74, seed: 37 },
    { x: 15.85,  z: -3.15, width: 1.08, depth: 0.74, seed: 53 },
    { x: -9.80,  z: 3.15,  width: 0.94, depth: 0.64, seed: 67 },
    { x: -7.25,  z: 3.50,  width: 0.94, depth: 0.64, seed: 79 },
    { x: -14.55, z: -3.10, width: 1.16, depth: 0.78, seed: 89 },
    { x: 16.95,  z: -3.00, width: 1.12, depth: 0.76, seed: 97 },
  ];
  const lilyPatches = [];
  for (let i = 0; i < lilySpecs.length; i++) {
    const lp = buildLilyOfTheValleyPatch(THREE, tracker, H, mats, flowerAssets, lilySpecs[i]);
    lp.group.position.set(lilySpecs[i].x, 0, lilySpecs[i].z);
    group.add(lp.group);
    lilyPatches.push(lp);
  }

  // 地面自然散落微细节（飘落光瓣 / 残雪 / 霜叶 / 祈愿纸笺）
  const scatters = [];
  const scatterDefs = [
    { type: 'petals', x: -2.0,  z: -1.85, count: 22, radius: 2.35, scale: 0.90, seed: 201 },
    { type: 'petals', x: -6.35, z: -2.45, count: 18, radius: 1.75, scale: 0.86, seed: 211 },
    { type: 'petals', x: 3.25,  z: 1.35,  count: 16, radius: 1.65, scale: 0.84, seed: 223 },
    { type: 'snow',   x: -13.0, z: -3.95, count: 10, radius: 1.45, scale: 0.68, color: 0xf2f8ff, seed: 307 },
    { type: 'snow',   x: 15.25, z: -3.55, count: 10, radius: 1.45, scale: 0.68, color: 0xf2f8ff, seed: 313 },
    { type: 'snow',   x: -12.8, z: 2.75,  count: 8,  radius: 1.30, scale: 0.64, color: 0xf2f8ff, seed: 331 },
    { type: 'snow',   x: 13.65, z: 2.65,  count: 8,  radius: 1.30, scale: 0.64, color: 0xf2f8ff, seed: 347 },
    { type: 'leaves', x: -9.45, z: 1.85,  count: 16, radius: 1.60, scale: 0.84, seed: 401 },
    { type: 'leaves', x: 14.35, z: -1.05, count: 16, radius: 1.60, scale: 0.84, seed: 409 },
  ];
  for (let i = 0; i < scatterDefs.length; i++) {
    const sd = scatterDefs[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: sd.type,
      count: sd.count,
      ...(sd.width !== undefined ? { width: sd.width, depth: sd.depth } : { radius: sd.radius }),
      scale: sd.scale,
      ...(sd.color !== undefined ? { color: sd.color } : {}),
      seed: sd.seed,
      y: 0.015,
    });
    sc.position.set(sd.x, 0, sd.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 两束精致纤细的局部星芒微尘（瘦身至 7.5px，暖香槟金 + 冰青微光，杜绝大荧光彩灯圆饼！）
  const arborMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 22 : 42,
    width: 2.8,
    height: 3.5,
    depth: 1.8,
    colors: [0xf4f9ff, 0xa8e0ff, 0xf6df9c],
    size: 7.5,
    opacity: 0.36,
    speed: 0.24,
    seed: 811,
  });
  arborMotes.position.set(-6.35, 2.05, -3.15);
  group.add(arborMotes);

  const monumentMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 20 : 38,
    width: 3.0,
    height: 3.6,
    depth: 2.0,
    colors: [0xf4f9ff, 0xbae6fd, 0xf6df9c],
    size: 7.5,
    opacity: 0.34,
    speed: 0.22,
    seed: 827,
  });
  monumentMotes.position.set(14.15, 2.05, -2.85);
  group.add(monumentMotes);

  // ==========================================================================
  // 6. 3 处原著感 [E] 微交互（全避开基底交互与出口 >= 2.45m）
  // ==========================================================================
  const ribbonLore = [
    '几条皇家蓝与香槟金的丝带在雕花铁艺拱架下轻晃，最外侧系着一枚小小的铜铃——风一吹过，细碎清音便落进树影里。',
    '丝带背面用工整的细笔写着往届学子的心愿：有人盼着北境早春少下几场雪，也有人只写了一句「希望下个秋日还能和朋友同桌喝热可可」。',
    '你替被晚风吹缠的一缕浅青丝带轻轻理顺，指尖还沾着微凉的露气；身旁的白桦叶沙沙作响，像是替这片林子温柔地道了一声谢。',
  ];

  const monumentLore = [
    '白石刻名碑打磨得温润素净，借着暮色还能辨认出排在前列的熟悉名字——安娜导师、霍尔老师，以及姐姐贝阿特丽丝与艾诺学姐留下的那两行刻字。',
    '最末一行刻痕犹新，旁边留出了一小片尚待填满的空白石面：「星历 735 届 · 愿每一位从阿斯拉走出去的人，都能从容行路，也能悠闲度日。」',
    '石座两侧的白石花钵里插着清晨新采的白百合，花瓣上仍凝着一点融雪水珠，把刻在石面上的旧年星历映得清清亮亮。',
  ];

  const notesLore = [
    '白石长凳上放着一本系着冰蓝丝带的毕业生手记，翻开折角的那页写着：「林间西段石灯傍晚六点半亮起，七点前后林池边的萤火最静。」',
    '夹在书页间的干压铃兰散出淡淡草木香，旁注是一行略显潦草的小字：「听说在这里把烦恼讲给银桦树听，风就会顺路带去远山后面。」',
    '旁边的小花束用皇家蓝缎带收得整整齐齐——想必是哪位刚结束考核的毕业生留给下一位散步至此的学弟妹的小小礼物。',
  ];

  let ribbonIdx = 0;
  let monumentIdx = 0;
  let notesIdx = 0;

  const interactables = [
    {
      id: 'memorial_prayer_ribbons',
      label: '系满丝带的祈愿银桦架',
      prompt: '按 [E] 轻拂 · 系满丝带的祈愿丝带架',
      x: -6.35,
      z: -1.75,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        prayerArbor.triggerWishWave();
        sfx('chime');
        pulse({ color: 0x93c5fd, intensity: 3.4, x: -6.35, y: 2.3, z: -3.15 });
        msg(ribbonLore[ribbonIdx % ribbonLore.length], 4600);
        ribbonIdx++;
      },
    },
    {
      id: 'memorial_alumni_monument',
      label: '历届毕业生刻名白石碑',
      prompt: '按 [E] 驻足阅览 · 历届毕业生刻名白石碑',
      x: 13.85,
      z: -1.10,
      radius: 1.85,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        alumniMonument.triggerInspect();
        sfx('paper');
        pulse({ color: 0xbae6fd, intensity: 3.0, x: 14.15, y: 2.1, z: -3.0 });
        msg(monumentLore[monumentIdx % monumentLore.length], 4600);
        monumentIdx++;
      },
    },
    {
      id: 'memorial_graduate_notes',
      label: '林径石凳上的毕业手记',
      prompt: '按 [E] 翻阅 · 林径石凳上的毕业手记',
      x: -8.55,
      z: 1.35,
      radius: 1.75,
      onInteract(api) {
        const sfx = (api && api.playSfx) || safeSfx;
        const pulse = (api && api.triggerAtmospherePulse) || safePulse;
        const msg = (api && api.notify) || safeNotify;
        benchNotes.triggerInspect();
        sfx('paper');
        pulse({ color: 0xf6df9c, intensity: 2.8, x: -8.55, y: 1.1, z: 2.25 });
        msg(notesLore[notesIdx % notesLore.length], 4600);
        notesIdx++;
      },
    },
  ];

  const markerColors = [0x93c5fd, 0xbae6fd, 0xf6df9c];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx] || 0x93c5fd,
      radius: 0.56,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0, item.z);
    let gemMesh = null;
    let ringMesh = null;
    mk.group.traverse((ch) => {
      if (ch.isMesh && ch.geometry) {
        if (ch.geometry.type === 'OctahedronGeometry') gemMesh = ch;
        else if (ch.geometry.type === 'PlaneGeometry') ringMesh = ch;
      }
    });
    if (gemMesh) gemMesh.visible = false;
    mk.group.visible = false;
    group.add(mk.group);
    return { mk, x: item.x, z: item.z, gemMesh, ringMesh };
  });

  // ==========================================================================
  // 每帧动画联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const px = typeof env.playerX === 'number' ? env.playerX : -0.6;
    const pz = typeof env.playerZ === 'number' ? env.playerZ : 0.55;

    prayerArbor.update(safeDt, safeElapsed, env);
    alumniMonument.update(safeDt, safeElapsed, env);
    benchNotes.update(safeDt, safeElapsed, env);

    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(safeElapsed, env);
    }
    for (let i = 0; i < lilyPatches.length; i++) {
      lilyPatches[i].update(safeElapsed, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(safeElapsed);
      const dist = Math.hypot(px - im.x, pz - im.z);
      const rawT = Math.max(0, Math.min(1, (2.6 - dist) / 1.0));
      const fade = rawT * rawT * (3 - 2 * rawT);
      im.mk.group.visible = fade > 0.005;
      if (im.gemMesh) {
        im.gemMesh.visible = false;
      }
      if (im.ringMesh && im.ringMesh.material && im.ringMesh.material.uniforms && im.ringMesh.material.uniforms.uOpacity) {
        im.ringMesh.material.uniforms.uOpacity.value *= fade;
      }
    }
    arborMotes.update(safeDt, safeElapsed, env);
    monumentMotes.update(safeDt, safeElapsed, env);
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group,
    interactables,
    update,
    dispose,
  };
}

return { "enhanceProps": enhanceProps };
  })()
};
})(window);
