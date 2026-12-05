(function(global){
'use strict';
/**
 * garden.js — 公爵府 · 雪瓷玫瑰花园 (Vesteria Manor Snow-Porcelain Rose Garden)
 * 《转生千金～到了异世界就要悠闲地生活》高精 HD-2D 3D 场景模块
 * 5 阶段打磨：精制 → 再精细化 → 高质量化 → 创意化 → 检查（含 1920×1080 视觉精修与 V3 细节升级：全量石板小路与左下白石台面精准排花零穿模、直立尖锥风铃草全面替换为柔和交叉 Alpha 手绘风铃草/野花草簇卡片、前景与凉亭玫瑰升级为柔和多片花瓣簇、外移双前景铁艺路灯绝不切割爱丽丝与玫瑰花亭）
 */

const SCENE_META = {
  id: 'garden',
  walkBounds: { minX: -22, maxX: 22, minZ: -2.6, maxZ: 3.2 },
  camera: { height: 5.2, dist: 15.2, fov: 36, lookY: 2.3, minX: -16.5, maxX: 16.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['雪瓷喷泉·冰晶水舞', '教爱丽丝风魔法·风铃草波浪'],
};

/** 确定性伪随机数生成器，保证植被与装饰布局每次载入完全一致 */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 安全克隆共享贴图并设置重复次数，克隆体归本场景 tracker 管理 */
function cloneTiledTex(tracker, srcTex, rx, ry) {
  if (!srcTex) return null;
  const cloned = srcTex.clone();
  cloned.repeat.set(rx, ry);
  cloned.needsUpdate = true;
  return tracker.tex(cloned);
}

/** Pass 3：程序化 CanvasTexture — 维斯特利亚蓝银练武旗帜与家族纹章 */
function createVesteriaBannerTex(THREE, tracker, isShield = false) {
  const w = 256, h = isShield ? 256 : 384;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');

  // 皇家蓝丝绒底色渐变
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#103b9e');
  bg.addColorStop(0.55, '#1658eb');
  bg.addColorStop(1, '#0c2766');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 香槟金双层描边
  g.strokeStyle = '#e8c776';
  g.lineWidth = 10;
  g.strokeRect(14, 14, w - 28, h - 28);
  g.lineWidth = 3;
  g.strokeRect(26, 26, w - 52, h - 52);

  // 中央六芒冰晶雪莲纹章
  const cx = w * 0.5, cy = isShield ? h * 0.5 : h * 0.44;
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = '#bae6fd';
  g.fillStyle = 'rgba(224, 242, 254, 0.25)';
  g.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.save();
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, -10);
    g.lineTo(14, -44);
    g.lineTo(0, -72);
    g.lineTo(-14, -44);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }
  // 鎏金核心菱星
  g.fillStyle = '#fde68a';
  g.beginPath();
  g.arc(0, 0, 14, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#e8c776';
  g.lineWidth = 5;
  g.beginPath();
  g.arc(0, 0, 82, 0, Math.PI * 2);
  g.stroke();
  g.restore();

  // 下缘穗饰条纹
  if (!isShield) {
    g.fillStyle = '#e8c776';
    for (let x = 22; x < w - 22; x += 18) {
      g.fillRect(x, h - 38, 8, 22);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** Pass 3：程序化 CanvasTexture — 紫藤荫下「花园旧痕刻石」漫反射与荧光暗纹贴图 */
function createOldSteleTextures(THREE, tracker) {
  const w = 256, h = 384;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');

  const ec = document.createElement('canvas');
  ec.width = w; ec.height = h;
  const eg = ec.getContext('2d');
  eg.fillStyle = '#000000';
  eg.fillRect(0, 0, w, h);

  // 风化雪瓷石底色与细纹
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#dce5f2');
  bg.addColorStop(0.65, '#c5d2e3');
  bg.addColorStop(1, '#8ea198');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  const rng = makeRng(7719);
  for (let i = 0; i < 420; i++) {
    g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(65,85,105,0.11)';
    g.fillRect(rng() * w, rng() * h, 2 + rng() * 6, 2 + rng() * 5);
  }
  // 边角青苔斑块
  for (let i = 0; i < 24; i++) {
    const mx = rng() > 0.5 ? rng() * 54 : w - rng() * 54;
    const my = h * 0.55 + rng() * (h * 0.45);
    const mr = 10 + rng() * 26;
    const mg = g.createRadialGradient(mx, my, 2, mx, my, mr);
    mg.addColorStop(0, 'rgba(63,115,62,0.58)');
    mg.addColorStop(1, 'rgba(63,115,62,0)');
    g.fillStyle = mg;
    g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill();
  }

  // 顶部浅刻家族六瓣霜花纹（同步画到 emissiveMap）
  const drawFrostMark = (ctx2d, strokeCol, glow) => {
    ctx2d.save();
    ctx2d.translate(w * 0.5, 92);
    ctx2d.strokeStyle = strokeCol;
    ctx2d.lineWidth = glow ? 4.5 : 3;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx2d.beginPath();
      ctx2d.moveTo(0, 0);
      ctx2d.lineTo(Math.cos(a) * 44, Math.sin(a) * 44);
      ctx2d.stroke();
      const bx = Math.cos(a) * 28, by = Math.sin(a) * 28;
      ctx2d.beginPath();
      ctx2d.moveTo(bx, by);
      ctx2d.lineTo(bx + Math.cos(a + 0.65) * 14, by + Math.sin(a + 0.65) * 14);
      ctx2d.moveTo(bx, by);
      ctx2d.lineTo(bx + Math.cos(a - 0.65) * 14, by + Math.sin(a - 0.65) * 14);
      ctx2d.stroke();
    }
    ctx2d.beginPath();
    ctx2d.arc(0, 0, 52, 0, Math.PI * 2);
    ctx2d.stroke();
    ctx2d.restore();
  };

  drawFrostMark(g, 'rgba(92, 124, 165, 0.72)', false);
  drawFrostMark(eg, '#7dd3fc', true);

  // 三姐妹童年身高刻痕与字母缩写 B / S / A
  const marks = [
    { y: 192, label: 'B · VII', len: 112 },
    { y: 238, label: 'S · V', len: 98 },
    { y: 286, label: 'A · III', len: 86 },
  ];
  marks.forEach((m) => {
    g.strokeStyle = 'rgba(72, 92, 120, 0.85)';
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(46, m.y);
    g.lineTo(46 + m.len, m.y);
    g.stroke();
    g.fillStyle = 'rgba(65, 86, 118, 0.88)';
    g.font = 'bold 20px Georgia, serif';
    g.fillText(m.label, 52 + m.len, m.y + 6);

    eg.strokeStyle = '#93c5fd';
    eg.lineWidth = 4;
    eg.beginPath();
    eg.moveTo(46, m.y);
    eg.lineTo(46 + m.len, m.y);
    eg.stroke();
    eg.fillStyle = '#bae6fd';
    eg.font = 'bold 20px Georgia, serif';
    eg.fillText(m.label, 52 + m.len, m.y + 6);
  });

  const map = new THREE.CanvasTexture(c);
  const emissiveMap = new THREE.CanvasTexture(ec);
  if ('SRGBColorSpace' in THREE) {
    map.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  map.needsUpdate = true;
  emissiveMap.needsUpdate = true;
  return { map: tracker.tex(map), emissiveMap: tracker.tex(emissiveMap) };
}

/** Pass 3：程序化 CanvasTexture — 喷泉广场星芒雪瓷拼花地砖 */
function createPlazaMedallionTex(THREE, tracker) {
  const sz = 512, cx = 256, cy = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');

  g.fillStyle = '#d9e3f0';
  g.fillRect(0, 0, sz, sz);
  // 同心石圈与鎏金嵌线
  const rings = [248, 224, 178, 134];
  rings.forEach((r, idx) => {
    g.fillStyle = idx % 2 === 0 ? '#e7eef8' : '#cad7e8';
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = idx === 1 ? '#d8b461' : '#8da2bd';
    g.lineWidth = idx === 1 ? 5 : 3;
    g.stroke();
  });
  // 八向星芒罗盘纹
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.save();
    g.translate(cx, cy);
    g.rotate(a);
    g.fillStyle = i % 2 === 0 ? '#2b55a8' : '#7b93b8';
    g.beginPath();
    g.moveTo(0, -134);
    g.lineTo(18, -190);
    g.lineTo(0, -220);
    g.lineTo(-18, -190);
    g.closePath();
    g.fill();
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** V3 精修：三面星形交叉 Alpha 花草簇几何体（锚点严格位于底部 y=0，彻底替代生硬尖锥！） */
function createCrossedTuftGeo(THREE, tracker, width = 0.68, height = 0.56) {
  const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
  const basePlane = new THREE.PlaneGeometry(width, height);
  basePlane.translate(0, height * 0.48, 0);

  const srcPos = basePlane.attributes.position.array;
  const srcUv = basePlane.attributes.uv.array;
  const srcIdx = basePlane.index.array;
  const vPerPlane = basePlane.attributes.position.count;

  const mergedPos = new Float32Array(srcPos.length * angles.length);
  const mergedUv = new Float32Array(srcUv.length * angles.length);
  const mergedIdx = new Uint16Array(srcIdx.length * angles.length);

  for (let aIdx = 0; aIdx < angles.length; aIdx++) {
    const ang = angles[aIdx];
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const pOff = aIdx * srcPos.length;
    const uOff = aIdx * srcUv.length;
    const iOff = aIdx * srcIdx.length;
    const vOff = aIdx * vPerPlane;

    for (let v = 0; v < vPerPlane; v++) {
      const x = srcPos[v * 3];
      const y = srcPos[v * 3 + 1];
      const z = srcPos[v * 3 + 2];
      mergedPos[pOff + v * 3] = x * ca + z * sa;
      mergedPos[pOff + v * 3 + 1] = y;
      mergedPos[pOff + v * 3 + 2] = -x * sa + z * ca;
      mergedUv[uOff + v * 2] = srcUv[v * 2];
      mergedUv[uOff + v * 2 + 1] = srcUv[v * 2 + 1];
    }
    for (let i = 0; i < srcIdx.length; i++) {
      mergedIdx[iOff + i] = srcIdx[i] + vOff;
    }
  }
  basePlane.dispose();

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
  geo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
  geo.computeVertexNormals();
  return geo;
}

/** V3 精修：柔和多片花瓣立体玫瑰花簇几何体（多环微卷弧形花瓣层叠绽放，告别粗糙红球！） */
function createMultiPetalRoseGeo(THREE, tracker, multiHead = true) {
  const positions = [];
  const indices = [];
  const basePetal = new THREE.PlaneGeometry(1, 1, 2, 2);
  const bPos = basePetal.attributes.position;
  const bIdx = basePetal.index.array;
  const vCount = bPos.count;

  const tmpV = new THREE.Vector3();
  const petalMat = new THREE.Matrix4();
  const headMat = new THREE.Matrix4();
  const localMat = new THREE.Matrix4();
  const qRot = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const sVec = new THREE.Vector3();
  const tVec = new THREE.Vector3();

  const heads = multiHead
    ? [
      { pos: [0, 0.34, 0], rot: [0.08, 0.2, -0.05], sc: 1.05 },
      { pos: [-0.14, 0.25, 0.09], rot: [0.28, 0.85, 0.24], sc: 0.84 },
      { pos: [0.13, 0.27, -0.08], rot: [-0.22, 2.25, -0.24], sc: 0.88 },
    ]
    : [
      { pos: [0, 0.02, 0], rot: [0.12, 0.0, 0.0], sc: 1.08 },
      { pos: [0.11, -0.03, 0.07], rot: [0.35, 1.4, -0.22], sc: 0.78 },
    ];

  const rings = [
    { count: 4, r: 0.024, pw: 0.076, ph: 0.092, tilt: 0.42, yOff: 0.014, angOff: 0.0, cup: 0.022 },
    { count: 5, r: 0.048, pw: 0.104, ph: 0.122, tilt: 0.84, yOff: 0.005, angOff: 0.35, cup: 0.028 },
    { count: 6, r: 0.068, pw: 0.122, ph: 0.132, tilt: 1.22, yOff: -0.008, angOff: 0.68, cup: 0.03 },
  ];

  heads.forEach((hd) => {
    eul.set(hd.rot[0], hd.rot[1], hd.rot[2]);
    qRot.setFromEuler(eul);
    tVec.set(hd.pos[0], hd.pos[1], hd.pos[2]);
    sVec.setScalar(hd.sc);
    headMat.compose(tVec, qRot, sVec);

    rings.forEach((rg) => {
      for (let k = 0; k < rg.count; k++) {
        const ang = (k / rg.count) * Math.PI * 2 + rg.angOff;
        const vOffset = positions.length / 3;

        eul.set(rg.tilt, ang, 0, 'YXZ');
        qRot.setFromEuler(eul);
        tVec.set(Math.sin(ang) * rg.r, rg.yOff, Math.cos(ang) * rg.r);
        sVec.set(1, 1, 1);
        localMat.compose(tVec, qRot, sVec);
        petalMat.multiplyMatrices(headMat, localMat);

        for (let vi = 0; vi < vCount; vi++) {
          const ux = bPos.getX(vi); // -0.5..0.5
          const uy = bPos.getY(vi); // -0.5..0.5
          // 柔和鹅卵形花瓣轮廓与内扣勺状弧面
          const taper = uy < 0 ? (0.58 + (uy + 0.5) * 0.84) : (1.0 - uy * 0.34);
          const lx = ux * rg.pw * taper;
          const ly = (uy + 0.5) * rg.ph;
          const lz = -(ux * ux * 4.0) * rg.cup + Math.sin((uy + 0.5) * Math.PI) * rg.cup * 0.65;
          tmpV.set(lx, ly, lz).applyMatrix4(petalMat);
          positions.push(tmpV.x, tmpV.y, tmpV.z);
        }
        for (let ii = 0; ii < bIdx.length; ii++) {
          indices.push(bIdx[ii] + vOffset);
        }
      }
    });
  });

  basePetal.dispose();
  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** V4 凡尔赛精雕：无缝黄杨绿篱碎叶漫反射 + 实时 Sobel 微凹凸法线贴图 */
function createHedgeBoxwoodTextures(THREE, tracker) {
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');

  // 深翠底影
  g.fillStyle = '#153b21';
  g.fillRect(0, 0, sz, sz);

  // 同步绘制高度场用于生成细腻碎叶法线
  const hSz = 128;
  const hc = document.createElement('canvas');
  hc.width = hSz; hc.height = hSz;
  const hg = hc.getContext('2d');
  hg.fillStyle = '#383838';
  hg.fillRect(0, 0, hSz, hSz);

  const rng = makeRng(88421);
  const greens = ['#1a4d28', '#226133', '#2c773e', '#368a48', '#429a52', '#174223'];
  for (let i = 0; i < 860; i++) {
    const cx = rng() * sz;
    const cy = rng() * sz;
    const rx = 4.2 + rng() * 5.8;
    const ry = 2.6 + rng() * 3.6;
    const ang = rng() * Math.PI * 2;
    const col = greens[Math.floor(rng() * greens.length)];
    const lum = Math.round(115 + rng() * 135);

    // 环绕绘制保证四边无缝平铺
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const px = cx + ox * sz;
        const py = cy + oy * sz;
        if (px < -16 || px > sz + 16 || py < -16 || py > sz + 16) continue;
        g.save();
        g.translate(px, py);
        g.rotate(ang);
        g.fillStyle = col;
        g.beginPath();
        g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
        if (rng() > 0.62) {
          g.fillStyle = 'rgba(182, 238, 178, 0.24)';
          g.beginPath();
          g.ellipse(-rx * 0.2, -ry * 0.22, rx * 0.52, ry * 0.44, 0, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        hg.save();
        hg.translate(px * 0.5, py * 0.5);
        hg.rotate(ang);
        hg.fillStyle = `rgb(${lum},${lum},${lum})`;
        hg.beginPath();
        hg.ellipse(0, 0, rx * 0.5, ry * 0.5, 0, 0, Math.PI * 2);
        hg.fill();
        hg.restore();
      }
    }
  }

  // Sobel 高度转切线空间法线贴图
  const hImg = hg.getImageData(0, 0, hSz, hSz).data;
  const nc = document.createElement('canvas');
  nc.width = hSz; nc.height = hSz;
  const ng = nc.getContext('2d');
  const nImg = ng.createImageData(hSz, hSz);
  const dst = nImg.data;
  const str = 2.4;
  for (let y = 0; y < hSz; y++) {
    const ym = ((y - 1 + hSz) % hSz) * hSz;
    const y0 = y * hSz;
    const yp = ((y + 1) % hSz) * hSz;
    for (let x = 0; x < hSz; x++) {
      const xm = (x - 1 + hSz) % hSz;
      const xp = (x + 1) % hSz;
      const tl = hImg[(ym + xm) * 4] / 255;
      const t = hImg[(ym + x) * 4] / 255;
      const tr = hImg[(ym + xp) * 4] / 255;
      const l = hImg[(y0 + xm) * 4] / 255;
      const r = hImg[(y0 + xp) * 4] / 255;
      const bl = hImg[(yp + xm) * 4] / 255;
      const b = hImg[(yp + x) * 4] / 255;
      const br = hImg[(yp + xp) * 4] / 255;
      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      const nx = -dx * str, ny = dy * str, nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const p = (y0 + x) * 4;
      dst[p] = Math.max(0, Math.min(255, Math.round((nx * inv * 0.5 + 0.5) * 255)));
      dst[p + 1] = Math.max(0, Math.min(255, Math.round((ny * inv * 0.5 + 0.5) * 255)));
      dst[p + 2] = Math.max(0, Math.min(255, Math.round((nz * inv * 0.5 + 0.5) * 255)));
      dst[p + 3] = 255;
    }
  }
  ng.putImageData(nImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.5, 1.5);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(1.5, 1.5);
  if ('NoColorSpace' in THREE) normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.needsUpdate = true;

  map.userData = { normalMap };
  return { map: tracker.tex(map), normalMap: tracker.tex(normalMap) };
}

/** V4 凡尔赛精雕：紫藤花穗柔光渐变通透光晕贴图 */
function createWisteriaGlowTex(THREE, tracker) {
  const w = 96, h = 192;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.clearRect(0, 0, w, h);

  // 由粗到细水滴形渐变淡紫-雪白柔光
  const grad = g.createLinearGradient(0, 8, 0, h - 8);
  grad.addColorStop(0.0, 'rgba(139, 92, 246, 0.0)');
  grad.addColorStop(0.14, 'rgba(167, 139, 250, 0.44)');
  grad.addColorStop(0.55, 'rgba(216, 180, 254, 0.36)');
  grad.addColorStop(0.86, 'rgba(248, 244, 255, 0.28)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

  g.save();
  g.beginPath();
  g.moveTo(w * 0.5, 6);
  g.bezierCurveTo(w * 0.96, h * 0.16, w * 0.80, h * 0.65, w * 0.5, h - 6);
  g.bezierCurveTo(w * 0.20, h * 0.65, w * 0.04, h * 0.16, w * 0.5, 6);
  g.closePath();
  g.fillStyle = grad;
  g.fill();
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** V4 凡尔赛精雕：三裂心形欧式常春藤立体叶片几何体（叶柄锚点在原点，自然向 -Y 下垂微折） */
function createIvyLeafGeo(THREE, tracker) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.bezierCurveTo(0.036, 0.012, 0.068, -0.012, 0.056, -0.042);
  sh.bezierCurveTo(0.092, -0.056, 0.094, -0.088, 0.054, -0.104);
  sh.bezierCurveTo(0.046, -0.132, 0.024, -0.156, 0, -0.175);
  sh.bezierCurveTo(-0.024, -0.156, -0.046, -0.132, -0.054, -0.104);
  sh.bezierCurveTo(-0.094, -0.088, -0.092, -0.056, -0.056, -0.042);
  sh.bezierCurveTo(-0.068, -0.012, -0.036, 0.012, 0, 0);

  const geo = new THREE.ShapeGeometry(sh, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.min(1, Math.max(0, -y / 0.175));
    // 中脉微折 + 柔和勺状叶面弧度
    const z = -Math.abs(x) * 0.24 + Math.sin(t * Math.PI) * 0.024;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** V4 凡尔赛精雕：紫藤顶端羽状小叶几何体 */
function createWisteriaLeafletGeo(THREE, tracker) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.quadraticCurveTo(0.055, -0.05, 0.042, -0.13);
  sh.quadraticCurveTo(0.022, -0.19, 0, -0.23);
  sh.quadraticCurveTo(-0.022, -0.19, -0.042, -0.13);
  sh.quadraticCurveTo(-0.055, -0.05, 0, 0);
  const geo = new THREE.ShapeGeometry(sh, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.min(1, Math.max(0, -y / 0.23));
    pos.setZ(i, -Math.abs(x) * 0.22 + Math.sin(t * Math.PI) * 0.02);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** V4 凡尔赛精雕：圆润修剪欧式黄杨绿篱段几何体（弧肩拱顶 + 柔和端面倒角，彻底告别方盒） */
function createSculptedHedgeGeo(THREE, tracker, length, height, depth) {
  const hw = depth * 0.5;
  const sh = new THREE.Shape();
  sh.moveTo(-hw * 0.90, 0);
  sh.quadraticCurveTo(-hw * 1.04, height * 0.34, -hw * 0.98, height * 0.72);
  sh.quadraticCurveTo(-hw * 0.90, height * 0.96, -hw * 0.42, height * 0.99);
  sh.quadraticCurveTo(0, height * 1.04, hw * 0.42, height * 0.99);
  sh.quadraticCurveTo(hw * 0.90, height * 0.96, hw * 0.98, height * 0.72);
  sh.quadraticCurveTo(hw * 1.04, height * 0.34, hw * 0.90, 0);
  sh.closePath();

  const innerLen = Math.max(0.08, length - 0.12);
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: innerLen,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.045,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geo.translate(0, 0, -innerLen * 0.5);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** V4 凡尔赛精雕：带 45° 倒角与台阶脚线的雪瓷石池围边几何体 */
function createChamferedKerbGeo(THREE, tracker, length, height, depth) {
  const hw = depth * 0.5;
  const foot = hw + 0.045;
  const ch = Math.min(0.065, height * 0.28);
  const sh = new THREE.Shape();
  sh.moveTo(-foot, 0);
  sh.lineTo(-foot, height * 0.22);
  sh.lineTo(-hw, height * 0.28);
  sh.lineTo(-hw, height - ch);
  sh.lineTo(-hw + ch, height);
  sh.lineTo(hw - ch, height);
  sh.lineTo(hw, height - ch);
  sh.lineTo(hw, height * 0.28);
  sh.lineTo(foot, height * 0.22);
  sh.lineTo(foot, 0);
  sh.closePath();

  const innerLen = Math.max(0.08, length - 0.04);
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: innerLen,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -innerLen * 0.5);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** V4 凡尔赛精雕：由粗到细层叠垂落的立体紫藤花簇串（顶点色淡紫→雪白柔光渐变，彻底告别萝卜锥） */
function createWisteriaRacemeGeo(THREE, tracker, totalLen = 1.15, seed = 1) {
  const rng = makeRng(91200 + seed * 131);
  const positions = [];
  const colors = [];
  const indices = [];

  // 柔软微扁立体小花瓣球簇原型（12 顶点 / 20 三角，丝滑饱满无生硬棱角）
  const baseBud = new THREE.IcosahedronGeometry(1, 0);
  const bPos = baseBud.attributes.position;
  const bIdx = baseBud.index ? baseBud.index.array : null;
  const bVertCount = bPos.count;

  const cTop = new THREE.Color(0x7c5ce6);
  const cMid = new THREE.Color(0xc4b5fd);
  const cTip = new THREE.Color(0xf6f0ff);
  const cStemTop = new THREE.Color(0x4b7c47);
  const cStemTip = new THREE.Color(0xb8a4e8);
  const tmpCol = new THREE.Color();
  const tmpV = new THREE.Vector3();
  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const posV = new THREE.Vector3();
  const sclV = new THREE.Vector3();

  // 1. 中心自然微弯细花轴
  const stemSegs = 8;
  const stemRings = 5;
  const stemStart = 0;
  for (let s = 0; s <= stemSegs; s++) {
    const t = s / stemSegs;
    const y = -t * totalLen * 0.94;
    const sx = Math.sin(t * 2.4 + seed) * 0.032 * t;
    const sz = Math.cos(t * 2.0 + seed * 1.3) * 0.028 * t;
    const rad = 0.016 * (1 - t * 0.65);
    tmpCol.copy(cStemTop).lerp(cStemTip, t);
    for (let r = 0; r < stemRings; r++) {
      const a = (r / stemRings) * Math.PI * 2;
      positions.push(sx + Math.cos(a) * rad, y, sz + Math.sin(a) * rad);
      colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
    }
  }
  for (let s = 0; s < stemSegs; s++) {
    for (let r = 0; r < stemRings; r++) {
      const rn = (r + 1) % stemRings;
      const a = stemStart + s * stemRings + r;
      const b = stemStart + s * stemRings + rn;
      const c = stemStart + (s + 1) * stemRings + r;
      const d = stemStart + (s + 1) * stemRings + rn;
      indices.push(a, c, b, b, c, d);
    }
  }

  // 2. 11 层由粗到细错落垂落的蝶形小花瓣球簇
  const tierCount = Math.round(9 + totalLen * 3.2);
  let golden = seed * 1.7;
  for (let ti = 0; ti < tierCount; ti++) {
    const t = (ti + 0.5) / tierCount; // 0.04 .. 0.96
    const cy = -t * totalLen;
    const cx = Math.sin(t * 2.4 + seed) * 0.032 * t;
    const cz = Math.cos(t * 2.0 + seed * 1.3) * 0.028 * t;
    const envR = Math.pow(1 - t, 0.72) * (0.105 + Math.sin(t * Math.PI) * 0.032);
    const count = t < 0.35 ? 5 : (t < 0.72 ? 4 : (t < 0.90 ? 3 : 2));

    for (let k = 0; k < count; k++) {
      golden += 2.39996;
      const ang = golden + (rng() - 0.5) * 0.35;
      const radial = envR * (0.55 + rng() * 0.52);
      const fy = cy + (rng() - 0.5) * 0.045;
      const fx = cx + Math.cos(ang) * radial;
      const fz = cz + Math.sin(ang) * radial;

      // 每个小花簇由 1 枚饱满主瓣团 + 1 枚垂坠下唇瓣组成，呈现柔和叠瓣花穗感
      const petalScale = (0.044 + (1 - t) * 0.034) * (0.85 + rng() * 0.32);
      const parts = [
        { ox: 0, oy: 0, oz: 0, sx: petalScale * 1.05, sy: petalScale * 1.32, sz: petalScale * 0.88, pitch: 0.22 },
        { ox: Math.cos(ang) * petalScale * 0.45, oy: -petalScale * 0.65, oz: Math.sin(ang) * petalScale * 0.45, sx: petalScale * 0.76, sy: petalScale * 1.05, sz: petalScale * 0.68, pitch: 0.42 },
      ];
      parts.forEach((pt, pIdx) => {
        const vOff = positions.length / 3;
        posV.set(fx + pt.ox, fy + pt.oy, fz + pt.oz);
        eul.set(pt.pitch + (rng() - 0.5) * 0.3, -ang + Math.PI * 0.5, (rng() - 0.5) * 0.25);
        quat.setFromEuler(eul);
        sclV.set(pt.sx, pt.sy, pt.sz);
        mat4.compose(posV, quat, sclV);

        const gradT = Math.min(1, Math.max(0, t + pIdx * 0.08 + (rng() - 0.5) * 0.08));
        if (gradT < 0.5) tmpCol.copy(cTop).lerp(cMid, gradT * 2.0);
        else tmpCol.copy(cMid).lerp(cTip, (gradT - 0.5) * 2.0);

        for (let vi = 0; vi < bVertCount; vi++) {
          tmpV.set(bPos.getX(vi), bPos.getY(vi), bPos.getZ(vi)).applyMatrix4(mat4);
          positions.push(tmpV.x, tmpV.y, tmpV.z);
          // 下缘更透亮，上腹略深营造花瓣层次
          const lift = bPos.getY(vi) < 0 ? 1.08 : 0.92;
          colors.push(
            Math.min(1, tmpCol.r * lift),
            Math.min(1, tmpCol.g * lift),
            Math.min(1, tmpCol.b * lift)
          );
        }
        if (bIdx) {
          for (let ii = 0; ii < bIdx.length; ii++) indices.push(bIdx[ii] + vOff);
        } else {
          for (let ii = 0; ii < bVertCount; ii++) indices.push(ii + vOff);
        }
      });
    }
  }

  baseBud.dispose();
  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** V4 凡尔赛精雕：弧面扇贝莲瓣浮雕几何体（用于中央喷泉三层溢水盘雕花装饰） */
function createFountainScallopPetalGeo(THREE, tracker, width = 0.28, height = 0.34, curl = 0.09) {
  const geo = new THREE.PlaneGeometry(width, height, 4, 5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / (width * 0.5); // -1..1
    const uy = pos.getY(i) / (height * 0.5); // -1..1
    const v = (uy + 1) * 0.5; // 0 (bottom) .. 1 (top)
    // 下窄上阔、瓣尖微尖的古典莲瓣轮廓
    const env = Math.sin(v * Math.PI * 0.85) * 0.72 + (1 - Math.abs(v - 0.65)) * 0.35;
    const x = ux * width * 0.5 * Math.max(0.18, env);
    const y = v * height;
    // 莲瓣中部脊线凸起、瓣沿微外翻
    const cup = (1 - ux * ux) * curl * Math.sin(v * Math.PI);
    const tipFlare = v * v * curl * 0.65;
    pos.setXYZ(i, x, y, cup + tipFlare);
  }
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** V4 凡尔赛精雕：巴洛克古典 LatheGeometry 雕花石瓮 / 花钵几何体 */
function createClassicalUrnGeo(THREE, tracker, height = 0.86, radius = 0.28, openTop = false, radialSegs = 16) {
  const h = height;
  const r = radius;
  const pts = [
    new THREE.Vector2(r * 0.72, 0.0),
    new THREE.Vector2(r * 0.76, h * 0.06),
    new THREE.Vector2(r * 0.58, h * 0.11),
    new THREE.Vector2(r * 0.34, h * 0.18),
    new THREE.Vector2(r * 0.28, h * 0.27),
    new THREE.Vector2(r * 0.44, h * 0.34),
    new THREE.Vector2(r * 0.86, h * 0.46),
    new THREE.Vector2(r * 1.00, h * 0.58),
    new THREE.Vector2(r * 0.90, h * 0.69),
    new THREE.Vector2(r * 0.64, h * 0.77),
    new THREE.Vector2(r * 0.82, h * 0.84),
    new THREE.Vector2(r * 0.96, h * 0.88),
  ];
  if (openTop) {
    pts.push(
      new THREE.Vector2(r * 0.86, h * 0.91),
      new THREE.Vector2(r * 0.68, h * 0.82),
      new THREE.Vector2(r * 0.56, h * 0.64)
    );
  } else {
    pts.push(
      new THREE.Vector2(r * 0.76, h * 0.91),
      new THREE.Vector2(r * 0.42, h * 0.95),
      new THREE.Vector2(r * 0.16, h * 0.97),
      new THREE.Vector2(r * 0.20, h * 0.99),
      new THREE.Vector2(0.004, h * 1.06)
    );
  }
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** V4 凡尔赛精雕：镀金鸢尾矛头尖饰几何体（东侧贵族锻铁栅栏专用） */
function createFleurSpearheadGeo(THREE, tracker) {
  const parts = [];
  // 中心细长四棱矛刃
  const spear = new THREE.ConeGeometry(0.052, 0.24, 4);
  spear.translate(0, 0.14, 0);
  parts.push(spear);
  // 底部鎏金束环
  const collar = new THREE.CylinderGeometry(0.044, 0.036, 0.04, 8);
  collar.translate(0, 0.02, 0);
  parts.push(collar);
  // 两侧微弯镀金鸢尾耳翼
  [-1, 1].forEach((dir) => {
    const barb = new THREE.ConeGeometry(0.028, 0.125, 4);
    barb.rotateZ(-dir * 0.58);
    barb.translate(dir * 0.052, 0.085, 0);
    parts.push(barb);
  });

  const positions = [];
  const indices = [];
  let vOff = 0;
  parts.forEach((p) => {
    const pos = p.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
    }
    if (p.index) {
      const idx = p.index.array;
      for (let i = 0; i < idx.length; i++) indices.push(idx[i] + vOff);
    } else {
      for (let i = 0; i < pos.count; i++) indices.push(i + vOff);
    }
    vOff += pos.count;
    p.dispose();
  });

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** V4 凡尔赛精雕：S 形古典石雕窗台牛腿（Corbel Bracket） */
function createCorbelBracketGeo(THREE, tracker, width = 0.18, height = 0.42, depth = 0.34) {
  const sh = new THREE.Shape();
  // 在 YZ 平面描绘侧面轮廓（x = 前探深度, y = 竖向高度）
  sh.moveTo(0, 0);
  sh.lineTo(0, height);
  sh.lineTo(depth, height);
  sh.lineTo(depth, height * 0.78);
  sh.bezierCurveTo(depth * 0.92, height * 0.55, depth * 0.35, height * 0.48, depth * 0.44, height * 0.24);
  sh.quadraticCurveTo(depth * 0.46, height * 0.06, depth * 0.14, 0);
  sh.closePath();

  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: width,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 6,
  });
  // 将拉伸轴从 Z 转为 X 宽、Z 前探
  geo.translate(0, -height, -width * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** V4 凡尔赛精雕：法式双折坡曼萨德石板瓦屋顶几何体（含精细外法线与无拉伸平铺 UV） */
function createMansardRoofGeo(THREE, tracker, botW, botD, midW, midD, topW, topD, midH, topH) {
  const rings = [
    { hw: botW * 0.5, hd: botD * 0.5, y: 0, v: 0 },
    { hw: midW * 0.5, hd: midD * 0.5, y: midH, v: 0.52 },
    { hw: topW * 0.5, hd: topD * 0.5, y: topH, v: 1.0 },
  ];
  const positions = [];
  const uvs = [];
  const indices = [];

  const pushQuad = (a, b, c, d, uSpan, v0, v1) => {
    const base = positions.length / 3;
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    uvs.push(0, v0, uSpan, v0, uSpan, v1, 0, v1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  for (let r = 0; r < 2; r++) {
    const lo = rings[r];
    const hi = rings[r + 1];
    // 前坡 (+Z)、右坡 (+X)、后坡 (-Z)、左坡 (-X)
    pushQuad([-lo.hw, lo.y, lo.hd], [lo.hw, lo.y, lo.hd], [hi.hw, hi.y, hi.hd], [-hi.hw, hi.y, hi.hd], 1.0, lo.v, hi.v);
    pushQuad([lo.hw, lo.y, lo.hd], [lo.hw, lo.y, -lo.hd], [hi.hw, hi.y, -hi.hd], [hi.hw, hi.y, hi.hd], 0.28, lo.v, hi.v);
    pushQuad([lo.hw, lo.y, -lo.hd], [-lo.hw, lo.y, -lo.hd], [-hi.hw, hi.y, -hi.hd], [hi.hw, hi.y, -hi.hd], 1.0, lo.v, hi.v);
    pushQuad([-lo.hw, lo.y, -lo.hd], [-lo.hw, lo.y, lo.hd], [-hi.hw, hi.y, hi.hd], [-hi.hw, hi.y, -hi.hd], 0.28, lo.v, hi.v);
  }
  // 顶面微拱平脊台
  const top = rings[2];
  pushQuad([-top.hw, top.y, top.hd], [top.hw, top.y, top.hd], [top.hw, top.y, -top.hd], [-top.hw, top.y, -top.hd], 1.0, 0, 0.3);

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** V4 凡尔赛精雕：流畅起伏远山丘陵山脊轮廓地形网格（彻底告别低模 7 边圆锥） */
function createRollingRidgeGeo(THREE, tracker, opts) {
  const {
    width = 128,
    depth = 16,
    segX = 96,
    segZ = 14,
    maxHeight = 8.5,
    seed = 1,
    peaks = [],
    baseColor = 0x3f5b82,
    midColor = 0x5c7da8,
    ridgeColor = 0x91afd4,
  } = opts;

  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI * 0.5);

  const pos = geo.attributes.position;
  const colArr = new Float32Array(pos.count * 3);
  const cBase = new THREE.Color(baseColor);
  const cMid = new THREE.Color(midColor);
  const cRidge = new THREE.Color(ridgeColor);
  const tmpC = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const u = x / width + 0.5;
    const v = z / depth + 0.5;

    // 柔和首尾归地与前后优雅山脊横截面
    const endFade = Math.pow(Math.max(0, Math.sin(u * Math.PI)), 0.55);
    const crossProf = Math.pow(Math.max(0, Math.sin(v * Math.PI)), 1.18);

    let ridgeH = maxHeight * 0.24;
    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const d = (x - pk.x) / pk.sigma;
      ridgeH += pk.amp * Math.exp(-d * d * 0.5);
    }
    // 流畅多谐波丘陵起伏与轻微侧翼山谷肋线
    const harmonic =
      Math.sin(x * 0.085 + seed * 1.7) * (maxHeight * 0.14) +
      Math.cos(x * 0.175 - seed * 2.3) * (maxHeight * 0.075) +
      Math.sin(x * 0.34 + z * 0.22 + seed) * (maxHeight * 0.032);
    const y = -0.75 + Math.max(0.2, ridgeH + harmonic) * crossProf * endFade;
    pos.setY(i, y);

    const hNorm = Math.min(1, Math.max(0, (y + 0.3) / (maxHeight * 0.92)));
    if (hNorm < 0.52) tmpC.copy(cBase).lerp(cMid, hNorm / 0.52);
    else tmpC.copy(cMid).lerp(cRidge, (hNorm - 0.52) / 0.48);
    // 向阳面（近侧 +Z）微暖增亮，背阴微冷增强山脊立体层次
    const shade = 0.94 + v * 0.11;
    colArr[i * 3] = Math.min(1, tmpC.r * shade);
    colArr[i * 3 + 1] = Math.min(1, tmpC.g * shade);
    colArr[i * 3 + 2] = Math.min(1, tmpC.b * shade);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  const rng = makeRng(202605);

  // 动态更新列表与交互状态记录
  const updatables = [];
  const floorMarkers = [];
  const windBanners = [];
  const wisteriaClusters = [];
  const ivyVines = [];
  let latestTimeOfDay = 'dawn';

  // 共享材质库（全部经 tracker.mat 统一管理，全面挂载安全 PBR normalMap / roughnessMap）
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8eff8,
    normalMap: texLib?.marble?.normalMap || worldTex?.normals?.marble || null,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: texLib?.marble?.roughnessMap || worldTex?.roughness?.marble || null,
    roughness: 0.40,
    metalness: 0.06,
  }));
  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd6e1ef,
    normalMap: worldTex?.normals?.ashlar || texLib?.marble?.normalMap || null,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: worldTex?.roughness?.ashlar || texLib?.marble?.roughnessMap || null,
    roughness: 0.56,
    metalness: 0.08,
  }));
  const manorWallTex = cloneTiledTex(tracker, worldTex.stoneWall('porcelain'), 5, 2.2);
  const manorWallNorm = cloneTiledTex(tracker, manorWallTex?.userData?.normalMap || worldTex?.normals?.ashlar, 5, 2.2);
  const manorWallRough = cloneTiledTex(tracker, manorWallTex?.userData?.roughnessMap || worldTex?.roughness?.ashlar, 5, 2.2);
  const manorWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xedf3fb,
    map: manorWallTex,
    normalMap: manorWallNorm,
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughnessMap: manorWallRough,
    roughness: 0.58,
    metalness: 0.05,
  }));
  const slateTex = cloneTiledTex(tracker, worldTex.slateRoof('#1d3a73'), 6, 2.5);
  const slateNorm = cloneTiledTex(tracker, slateTex?.userData?.normalMap || worldTex?.normals?.ashlar, 6, 2.5);
  const slateRough = cloneTiledTex(tracker, slateTex?.userData?.roughnessMap || worldTex?.roughness?.ashlar, 6, 2.5);
  const roofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x204285,
    map: slateTex,
    normalMap: slateNorm,
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughnessMap: slateRough,
    roughness: 0.46,
    metalness: 0.18,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a202c,
    normalMap: worldTex?.normals?.iron || null,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: worldTex?.roughness?.iron || null,
    roughness: 0.34,
    metalness: 0.86,
  }));
  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    normalMap: worldTex?.normals?.iron || null,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughness: 0.24,
    metalness: 0.88,
  }));
  const hedgeTexBundle = createHedgeBoxwoodTextures(THREE, tracker);
  const hedgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdff6e3,
    map: hedgeTexBundle.map,
    normalMap: hedgeTexBundle.map?.userData?.normalMap || worldTex?.normals?.plaster || null,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: worldTex?.roughness?.plaster || null,
    roughness: 0.84,
    metalness: 0.02,
  }));
  const hedgeTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8fce8,
    map: hedgeTexBundle.map,
    normalMap: hedgeTexBundle.map?.userData?.normalMap || worldTex?.normals?.plaster || null,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughness: 0.80,
    metalness: 0.02,
  }));
  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    normalMap: worldTex?.normals?.tapestry || null,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.44,
    metalness: 0.16,
  }));
  const shutterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2b487d,
    normalMap: worldTex?.normals?.walnut || worldTex?.normals?.plaster || null,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: worldTex?.roughness?.walnut || null,
    roughness: 0.56,
    metalness: 0.12,
  }));
  const recessDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x142038,
    roughness: 0.85,
    metalness: 0.08,
  }));
  const terracottaMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa66b52,
    normalMap: worldTex?.normals?.plaster || null,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.78,
    metalness: 0.04,
  }));
  const warmGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.windowPanes(true),
    emissiveMap: worldTex.windowPanes(true),
    emissive: new THREE.Color(0xffcf82),
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.06,
  }));

  // =========================================================================
  // PASS 1 · 精制：三层空间地基、铺装主路、星芒中庭与草坪花海
  // =========================================================================
  const lawnNorm = cloneTiledTex(tracker, worldTex?.normals?.plaster, 16, 10);
  const lawnRough = cloneTiledTex(tracker, worldTex?.roughness?.plaster, 16, 10);
  const lawnGround = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(76, 46)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x356436,
      normalMap: lawnNorm,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: lawnRough,
      roughness: 0.92,
    }))
  );
  lawnGround.rotation.x = -Math.PI * 0.5;
  lawnGround.position.set(0, -0.04, -5);
  lawnGround.receiveShadow = true;
  group.add(lawnGround);

  // 主石板步道（克隆 wetCobble 调整 repeat，严禁销毁共享贴图）
  const cobbleBundle = worldTex.wetCobble();
  const roadMap = cloneTiledTex(tracker, cobbleBundle.map, 14, 2.2);
  const roadNorm = cloneTiledTex(tracker, cobbleBundle.map?.userData?.normalMap || cobbleBundle.normalMap || worldTex?.normals?.cobble, 14, 2.2);
  const roadRough = cloneTiledTex(tracker, cobbleBundle.roughnessMap || worldTex?.roughness?.cobble, 14, 2.2);
  const roadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe6f5,
    map: roadMap,
    normalMap: roadNorm,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: roadRough,
    roughness: 0.72,
    metalness: 0.08,
  }));
  const mainPath = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(47.2, 0.12, 4.9)), roadMat);
  mainPath.position.set(0, -0.02, 0.25);
  mainPath.receiveShadow = true;
  group.add(mainPath);

  // 十字南北支道：连接喷泉、礼拜堂、凉亭与紫藤架
  const branchPaths = [
    { x: 0, z: -2.4, w: 6.2, d: 3.4 },
    { x: -6.8, z: -2.4, w: 2.3, d: 2.8 },
    { x: -13.6, z: -2.0, w: 2.1, d: 2.4 },
    { x: -17.4, z: -1.9, w: 2.4, d: 2.4 },
    { x: 8.6, z: -2.3, w: 2.6, d: 3.2 },
    { x: 15.6, z: -2.1, w: 3.0, d: 2.9 },
  ];
  branchPaths.forEach((bp) => {
    const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bp.w, 0.11, bp.d)), roadMat);
    m.position.set(bp.x, -0.02, bp.z);
    m.receiveShadow = true;
    group.add(m);
  });

  // 中央雪瓷星芒拼花圆台（托起喷泉并铺展到步道边沿）
  const plazaMedallionTex = createPlazaMedallionTex(THREE, tracker);
  const plazaDisc = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(4.5, 4.7, 0.09, 32)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: plazaMedallionTex,
      normalMap: plazaMedallionTex?.userData?.normalMap || worldTex?.normals?.marble || null,
      normalScale: new THREE.Vector2(0.36, 0.36),
      roughnessMap: worldTex?.roughness?.marble || null,
      roughness: 0.48,
      metalness: 0.1,
    }))
  );
  plazaDisc.position.set(0, 0.01, -4.2);
  plazaDisc.receiveShadow = true;
  group.add(plazaDisc);

  // 雪瓷雕花路缘石与排水暗槽（Pass 2 精细线脚）
  const curbSegs = [
    [-22.2, -9.2, 2.75], [-6.8, -1.8, 2.75], [1.8, 21.8, 2.75],
    [-21.2, -18.8, -2.25], [-16.1, -14.8, -2.25], [-12.3, -8.1, -2.25],
    [-5.5, -3.2, -2.25], [3.2, 7.1, -2.25], [10.1, 13.9, -2.25], [17.3, 21.4, -2.25],
  ];
  const drainMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x384354, roughness: 0.72, metalness: 0.35 }));
  curbSegs.forEach(([x0, x1, cz]) => {
    const len = Math.max(0.5, x1 - x0);
    const cx = (x0 + x1) * 0.5;
    const curb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.18, 0.24)), porcelainMat);
    curb.position.set(cx, 0.09, cz);
    curb.receiveShadow = true;
    const drain = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.03, 0.16)), drainMat);
    drain.position.set(cx, 0.045, cz + (cz > 0 ? -0.18 : 0.18));
    group.add(curb, drain);
  });

  // 精准判断某点是否落于任意白色石板小路、支路、喷泉圆台、凉亭台阶或左下白石台面及其外扩 pad 缓冲带内（杜绝任何草花穿模！）
  function isNearStonePath(x, z, pad = 0.65, excludeFormalBeds = true) {
    // 1. 东西主石板步道 (x: -23.6..23.6, z: -2.2..2.7) 及南北雪瓷路缘石
    if (Math.abs(x) < 23.6 + pad && z > -2.38 - pad && z < 2.9 + pad) return true;
    // 2. 全部 6 条南北石板支路（精准覆盖每一条支路矩形 + pad 缓冲）
    for (let i = 0; i < branchPaths.length; i++) {
      const bp = branchPaths[i];
      if (Math.abs(x - bp.x) < bp.w * 0.5 + pad && Math.abs(z - bp.z) < bp.d * 0.5 + pad) return true;
    }
    // 3. 中央雪瓷星芒拼花圆台 (r = 4.7) + 喷泉底座
    if (Math.hypot(x, z + 4.2) < 4.78 + pad) return true;
    // 4. 右侧白石圆顶玫瑰凉亭双层石阶 (r = 2.75)
    if (Math.hypot(x - 8.6, z + 4.4) < 2.85 + pad) return true;
    // 5. 紫藤花架与旧痕刻石基座
    if (x > -12.7 - pad * 0.5 && x < -8.9 + pad * 0.5 && z > -5.8 - pad * 0.5 && z < -2.9 + pad * 0.5) return true;
    // 6. 左右府门石阶与迎宾石坪
    if ((x < -19.8 || x > 19.8) && z > -3.2 - pad && z < 3.4 + pad) return true;
    // 7. 左下角半月形雪瓷白石台面（cx=-5.4, cz=3.55, r=2.40）——严禁任何草花穿过白石砖或石阶！
    if (z > 3.0 - pad * 0.45 && Math.hypot(x + 5.4, z - 3.55) < 2.58 + pad) return true;
    // 8. 左右前景低矮雪瓷铁艺矮栏石基 (z=4.65, x∈[-19.5..-10.5] 与 [10.5..19.5])
    if (((x > -19.8 - pad && x < -10.2 + pad) || (x > 10.2 - pad && x < 19.8 + pad)) && Math.abs(z - 4.65) < 0.32 + pad * 0.55) return true;
    // 9. 左右欧式树篱迷宫花圃的绿篱框体、花钵石座与白石花环（内部泥土圆圃由专属花簇精准种植）
    if (excludeFormalBeds && Math.abs(Math.abs(x) - 4.8) < 2.25 && z > -6.55 && z < -3.35) return true;
    return false;
  }

  // 广阔绿意花海草坪（严格排除主路、全6条支路、喷泉圆台与凉亭及其两侧 0.65m 范围，零穿模！）
  const meadow = H.createWildflowerMeadow(tracker, {
    minX: -22.5,
    maxX: 22.5,
    minZ: -8.6,
    maxZ: 5.8,
    count: 680,
    grassColor: 0x3b7a3e,
    flowerColors: [0xdc2626, 0x93c5fd, 0xfef2f2, 0xbfdbfe, 0xfde68a],
    excludePath: (x, z) => isNearStonePath(x, z, 0.65),
  });
  group.add(meadow.group);
  updatables.push((dt, el, env) => meadow.update(el, env));

  // =========================================================================
  // PASS 1 + 2 · 6 座专属实体建筑门廊（与 6 个出口精准对齐）
  // =========================================================================
  const bannerTex = createVesteriaBannerTex(THREE, tracker, false);
  const shieldTex = createVesteriaBannerTex(THREE, tracker, true);
  const shieldMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: shieldTex,
    roughness: 0.35,
    metalness: 0.32,
  }));

  // 出口 1：左侧雪瓷石公爵府正廊弧顶双开门与石阶 (hallway: x=-20.8, z=0.2)
  const hallwayPortico = new THREE.Group();
  hallwayPortico.position.set(-22.8, 0, 0.2);
  hallwayPortico.rotation.y = Math.PI * 0.5;
  {
    const wall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.6, 7.2, 1.2)), manorWallMat);
    wall.position.set(0, 3.6, -0.6);
    wall.receiveShadow = true;
    hallwayPortico.add(wall);
    // 半弧三级雪瓷石阶
    for (let i = 0; i < 3; i++) {
      const step = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(2.35 - i * 0.28, 2.45 - i * 0.28, 0.14, 18, 1, false, -Math.PI * 0.5, Math.PI)),
        porcelainMat
      );
      step.rotation.y = Math.PI * 0.5;
      step.position.set(0, 0.07 + i * 0.14, 0.2);
      hallwayPortico.add(step);
    }
    // 维斯特利亚皇家蓝鎏金边迎宾长毯（从双开门铺展至石阶前）
    const welcomeCarpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.03, 2.35)), royalBlueMat);
    welcomeCarpet.position.set(0, 0.44, 1.05);
    const carpetBorder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.02, 2.42)), goldMat);
    carpetBorder.position.set(0, 0.43, 1.05);
    hallwayPortico.add(carpetBorder, welcomeCarpet);
    // 蓝橡木双开门扉 + 鎏金门环与弧顶门楣
    const doorMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1a305c, roughness: 0.48, metalness: 0.22 }));
    [-0.74, 0.74].forEach((dx) => {
      const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 3.7, 0.18)), doorMat);
      leaf.position.set(dx, 2.25, 0.08);
      const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 2.9, 0.22)), goldMat);
      trim.position.set(dx, 2.25, 0.08);
      const inner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 2.78, 0.24)), doorMat);
      inner.position.set(dx, 2.25, 0.08);
      const knob = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.025, 8, 16)), goldMat);
      knob.position.set(dx * 0.24, 2.0, 0.24);
      hallwayPortico.add(leaf, trim, inner, knob);
    });
    // 门廊双柱与雕花山花
    [-2.05, 2.05].forEach((px) => {
      const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 4.9, 12)), porcelainMat);
      col.position.set(px, 2.55, 0.85);
      const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.45, 0.74)), stoneTrimMat);
      base.position.set(px, 0.22, 0.85);
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.36, 0.78)), stoneTrimMat);
      cap.position.set(px, 5.1, 0.85);
      hallwayPortico.add(col, base, cap);
    });
    const archCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.72, 0.24, 12, 24, Math.PI)), porcelainMat);
    archCrown.position.set(0, 4.15, 0.25);
    const pediment = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.2, 0.52, 1.55)), porcelainMat);
    pediment.position.set(0, 5.45, 0.55);
    const crest = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.62, 24)), shieldMat);
    crest.position.set(0, 5.95, 1.36);
    hallwayPortico.add(archCrown, pediment, crest);
    // 两侧鎏金暖灯
    const wallLampLight = new THREE.PointLight(0xffcf78, 2.1, 9, 1.8);
    wallLampLight.position.set(0, 3.8, 1.2);
    hallwayPortico.add(wallLampLight);
    updatables.push((dt, el, env) => {
      wallLampLight.intensity = 1.2 + env.duskFactor * 1.4 + env.nightFactor * 2.1;
    });
  }
  group.add(hallwayPortico);

  // 出口 2：左侧起居室挑高拱形落地窗门 (parlor: x=-17.4, z=-1.9)
  const parlorDoor = new THREE.Group();
  parlorDoor.position.set(-17.4, 0, -3.25);
  {
    const bay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.8, 6.2, 1.1)), manorWallMat);
    bay.position.set(0, 3.1, -0.55);
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.2, 4.2)), warmGlassMat);
    pane.position.set(0, 2.35, 0.04);
    const arch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.15, 0.16, 10, 20, Math.PI)), porcelainMat);
    arch.position.set(0, 4.35, 0.12);
    const sillStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.8, 0.22, 0.95)), porcelainMat);
    sillStep.position.set(0, 0.11, 0.45);
    [-1.25, 1.25].forEach((px) => {
      const pil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 4.8, 0.36)), porcelainMat);
      pil.position.set(px, 2.4, 0.14);
      parlorDoor.add(pil);
    });
    const parlorGlow = new THREE.PointLight(0xffc978, 1.8, 8, 1.7);
    parlorGlow.position.set(0, 2.5, 0.9);
    parlorDoor.add(bay, pane, arch, sillStep, parlorGlow);
    updatables.push((dt, el, env) => {
      const lv = 0.65 + env.duskFactor * 0.9 + env.nightFactor * 1.45;
      warmGlassMat.emissiveIntensity = lv * 1.15;
      parlorGlow.intensity = lv * 1.65;
    });
  }
  group.add(parlorDoor);

  // 出口 3：左中侧雕花玻璃配餐侧门与常春藤雨檐 (dining: x=-13.6, z=-2.1)
  const diningDoor = new THREE.Group();
  diningDoor.position.set(-13.6, 0, -3.45);
  {
    const facade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.4, 5.8, 1.0)), manorWallMat);
    facade.position.set(0, 2.9, -0.5);
    const glassDoor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.68, 3.25)), warmGlassMat);
    glassDoor.position.set(0, 1.8, 0.04);
    const frameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.22, 0.3)), porcelainMat);
    frameTop.position.set(0, 3.52, 0.12);
    // 铁艺支撑玻璃倾斜雨檐 + 垂挂常春藤
    const awningGlass = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.55, 0.06, 1.15)),
      tracker.mat(new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.62,
      }))
    );
    awningGlass.position.set(0, 3.68, 0.62);
    awningGlass.rotation.x = 0.26;
    const awningRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.62, 0.09, 0.08)), ironMat);
    awningRim.position.set(0, 3.53, 1.18);
    [-1.12, 1.12].forEach((bx) => {
      const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.95, 0.08)), ironMat);
      brace.position.set(bx, 3.2, 0.55);
      brace.rotation.x = -0.78;
      diningDoor.add(brace);
    });
    // 垂挂自然弯曲 CatmullRomCurve3 常春藤藤蔓 + 错落三裂立体叶片（彻底替代倒置圆锥）
    const ivyStemMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x20542c,
      normalMap: worldTex?.normals?.plaster || null,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.82,
    }));
    const ivyLeafGeo = createIvyLeafGeo(THREE, tracker);
    const ivyLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      normalMap: worldTex?.normals?.plaster || null,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.62,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }));
    const ivyCurtainGroup = new THREE.Group();
    const hangingIvyPivot = new THREE.Group();
    hangingIvyPivot.position.set(0, 3.53, 1.19);
    const hangingLeafTransforms = [];
    const braceLeafTransforms = [];
    const ivyRng = makeRng(44109);
    const ivyPalette = [0x1c5c31, 0x26703d, 0x2f8247, 0x3d9452, 0x164926];

    // 12 条自然垂落波浪状主藤蔓（两侧垂长框景、正中门洞略短柔和拱起，茎叶一体轻摇）
    const vineCount = 12;
    for (let i = 0; i < vineCount; i++) {
      const frac = i / (vineCount - 1);
      const vx = -1.22 + frac * 2.44 + (ivyRng() - 0.5) * 0.06;
      const archLift = Math.sin(frac * Math.PI) * 0.44;
      const len = 1.24 - archLift + (ivyRng() - 0.5) * 0.24;
      const swayX = (ivyRng() - 0.5) * 0.14;
      const swayZ = 0.04 + ivyRng() * 0.08;

      const curvePts = [
        new THREE.Vector3(vx, 0.04, -0.04),
        new THREE.Vector3(vx + swayX * 0.45, -len * 0.30, swayZ * 0.65),
        new THREE.Vector3(vx - swayX * 0.35, -len * 0.65, swayZ),
        new THREE.Vector3(vx + swayX * 0.65, -len, swayZ * 0.5),
      ];
      const vCurve = new THREE.CatmullRomCurve3(curvePts);
      const stemMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(vCurve, 10, 0.014, 5, false)),
        ivyStemMat
      );
      hangingIvyPivot.add(stemMesh);

      const leavesOnVine = 8 + Math.floor(len * 5.5);
      for (let k = 0; k < leavesOnVine; k++) {
        const lt = 0.06 + (k / leavesOnVine) * 0.92;
        const lp = vCurve.getPoint(lt);
        const side = k % 2 === 0 ? 1 : -1;
        const sc = (0.72 + (1 - lt * 0.42) * 0.52) * (0.85 + ivyRng() * 0.3);
        hangingLeafTransforms.push({
          x: lp.x + side * 0.025,
          y: lp.y,
          z: lp.z + 0.015,
          rx: 0.18 + ivyRng() * 0.32,
          ry: side * (0.45 + ivyRng() * 0.55) + (ivyRng() - 0.5) * 0.3,
          rz: side * (0.28 + ivyRng() * 0.35),
          sc,
          colHex: ivyPalette[Math.floor(ivyRng() * ivyPalette.length)],
        });
      }
    }
    // 沿左右铁艺斜撑攀爬的 2 条附壁常春藤侧枝
    [-1.12, 1.12].forEach((bx, bi) => {
      const sideCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 3.54, 1.12),
        new THREE.Vector3(bx + (bi === 0 ? -0.05 : 0.05), 3.16, 0.72),
        new THREE.Vector3(bx, 2.74, 0.28),
        new THREE.Vector3(bx + (bi === 0 ? 0.06 : -0.06), 2.35, 0.16),
      ]);
      ivyCurtainGroup.add(new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(sideCurve, 10, 0.016, 5, false)),
        ivyStemMat
      ));
      for (let k = 0; k < 10; k++) {
        const lp = sideCurve.getPoint(k / 9);
        const side = k % 2 === 0 ? 1 : -1;
        braceLeafTransforms.push({
          x: lp.x + side * 0.04,
          y: lp.y,
          z: lp.z + 0.03,
          rx: 0.22,
          ry: side * 0.65,
          rz: side * 0.32,
          sc: 0.85 + ivyRng() * 0.32,
          colHex: ivyPalette[Math.floor(ivyRng() * ivyPalette.length)],
        });
      }
    });
    const buildIvyInst = (list) => {
      const inst = new THREE.InstancedMesh(ivyLeafGeo, ivyLeafMat, list.length);
      const ivyDummy = new THREE.Object3D();
      const ivyCol = new THREE.Color();
      list.forEach((lf, idx) => {
        ivyDummy.position.set(lf.x, lf.y, lf.z);
        ivyDummy.rotation.set(lf.rx, lf.ry, lf.rz);
        ivyDummy.scale.setScalar(lf.sc);
        ivyDummy.updateMatrix();
        inst.setMatrixAt(idx, ivyDummy.matrix);
        ivyCol.setHex(lf.colHex);
        inst.setColorAt(idx, ivyCol);
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      return inst;
    };
    hangingIvyPivot.add(buildIvyInst(hangingLeafTransforms));
    ivyVines.push({ pivot: hangingIvyPivot, phase: 0.85, amp: 0.022 });
    ivyCurtainGroup.add(hangingIvyPivot, buildIvyInst(braceLeafTransforms));
    diningDoor.add(ivyCurtainGroup);
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.2, 0.18, 0.8)), porcelainMat);
    step.position.set(0, 0.09, 0.4);
    diningDoor.add(facade, glassDoor, frameTop, awningGlass, awningRim, step);
  }
  group.add(diningDoor);

  // 出口 4：后景偏左哥特尖拱彩窗小礼拜堂侧廊门 (chapel: x=-6.8, z=-2.2)
  const chapelPortal = new THREE.Group();
  chapelPortal.position.set(-6.8, 0, -4.35);
  {
    const chapelWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.4, 7.6, 1.6)), manorWallMat);
    chapelWall.position.set(0, 3.8, -0.8);
    chapelWall.castShadow = true;
    // 哥特尖顶屋脊与双飞扶壁
    const gable = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(3.2, 3.1, 4)), roofMat);
    gable.rotation.y = Math.PI * 0.25;
    gable.position.set(0, 9.1, -0.8);
    [-2.05, 2.05].forEach((bx) => {
      const buttress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 7.2, 0.95)), stoneTrimMat);
      buttress.position.set(bx, 3.6, 0.22);
      const pinnacle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 1.35, 4)), porcelainMat);
      pinnacle.rotation.y = Math.PI * 0.25;
      pinnacle.position.set(bx, 7.85, 0.22);
      chapelPortal.add(buttress, pinnacle);
    });
    // 嵌入 H.createGothicWindow 钴蓝彩窗与体积圣光
    const gothicWin = H.createGothicWindow(tracker, {
      width: 1.85,
      height: 4.1,
      theme: 'cobalt',
      shaft: true,
      shaftAngleX: 0.46,
      shaftAngleZ: 0.16,
      frameColor: 0xdbe4f0,
    });
    gothicWin.group.position.set(0, 5.2, 0.08);
    chapelPortal.add(gothicWin.group);
    updatables.push((dt, el, env) => gothicWin.update(el, env));

    // 下方尖拱侧廊门洞与二级石阶
    const doorRecess = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.72, 2.75, 0.35)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x172540, roughness: 0.7 }))
    );
    doorRecess.position.set(0, 1.4, -0.02);
    const doorArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.95, 0.18, 10, 20, Math.PI)), porcelainMat);
    doorArch.position.set(0, 2.58, 0.16);
    const cStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.4, 0.2, 1.45)), porcelainMat);
    cStep.position.set(0, 0.1, 0.72);
    chapelPortal.add(chapelWall, gable, doorRecess, doorArch, cStep);
  }
  group.add(chapelPortal);

  // 出口 5：右偏后开阔石拱门洞 + 蓝银练武旗帜 + 远景白砂地 (training: x=15.6, z=-2.0)
  const trainingArch = new THREE.Group();
  trainingArch.position.set(15.6, 0, -3.7);
  {
    [-2.05, 2.05].forEach((px, idx) => {
      const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 4.6, 1.1)), porcelainMat);
      pier.position.set(px, 2.3, 0);
      pier.castShadow = true;
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.34, 1.3)), stoneTrimMat);
      cap.position.set(px, 4.75, 0);
      const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.26, 12, 10)), goldMat);
      finial.position.set(px, 5.15, 0);
      trainingArch.add(pier, cap, finial);

      // 悬挂维斯特利亚蓝银练武旗帜（动态随风摆动）
      const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.035, 1.35, 8)), ironMat);
      pole.rotation.z = Math.PI * 0.5;
      pole.position.set(px, 4.25, 0.65);
      const bGeo = tracker.geo(new THREE.PlaneGeometry(0.88, 1.65, 4, 8));
      const bMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: bannerTex, side: THREE.DoubleSide, roughness: 0.55,
      }));
      const flag = new THREE.Mesh(bGeo, bMat);
      flag.position.set(px, 3.35, 0.66);
      trainingArch.add(pole, flag);
      windBanners.push({ mesh: flag, phase: idx * 1.6 });
    });
    const archSpan = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.05, 0.34, 12, 26, Math.PI)), porcelainMat);
    archSpan.position.set(0, 4.1, 0);
    const keystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.78, 0.85)), goldMat);
    keystone.position.set(0, 6.18, 0);
    // 门洞后方的白砂练武地面与木靶剪影
    const sandPatch = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(7.2, 6.2)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe7dec8, roughness: 0.94 }))
    );
    sandPatch.rotation.x = -Math.PI * 0.5;
    sandPatch.position.set(0, 0.01, -3.5);
    const dummyPost = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.18, 0.2, 1.6, 8)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x8b6745, roughness: 0.85 }))
    );
    dummyPost.position.set(1.1, 0.8, -3.4);
    const dummyArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.1, 0.14, 0.14)), dummyPost.material);
    dummyArm.position.set(1.1, 1.25, -3.4);
    trainingArch.add(archSpan, keystone, sandPatch, dummyPost, dummyArm);
  }
  group.add(trainingArch);

  // 出口 6：最右侧哥特雕花铁艺公爵府正大门 (town: x=20.8, z=0.4)
  const manorGate = new THREE.Group();
  manorGate.position.set(22.65, 0, 0.4);
  manorGate.rotation.y = -Math.PI * 0.5;
  {
    // 双雪瓷雕花门柱 + 顶端狮鹫/花瓶石雕
    [-2.55, 2.55].forEach((px) => {
      const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 0.65, 1.32)), stoneTrimMat);
      plinth.position.set(px, 0.32, 0);
      const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 4.6, 1.04)), porcelainMat);
      shaft.position.set(px, 2.85, 0);
      shaft.castShadow = true;
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.36, 1.36)), stoneTrimMat);
      cap.position.set(px, 5.25, 0);
      // 雪瓷翼饰花瓶雕塑
      const urnBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.36, 0.35, 12)), porcelainMat);
      urnBase.position.set(px, 5.6, 0);
      const urnBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.42, 14, 12)), porcelainMat);
      urnBody.scale.set(1, 1.25, 1);
      urnBody.position.set(px, 6.08, 0);
      const urnCrown = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.06, 8, 16)), goldMat);
      urnCrown.rotation.x = Math.PI * 0.5;
      urnCrown.position.set(px, 6.42, 0);
      manorGate.add(plinth, shaft, cap, urnBase, urnBody, urnCrown);
    });
    // 略微敞开的双扇哥特黑铁艺栅栏门
    [-1, 1].forEach((dir) => {
      const wing = new THREE.Group();
      wing.position.set(dir * 2.02, 0, 0);
      wing.rotation.y = dir * 0.36;
      const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.9, 0.14, 0.08)), ironMat);
      railBot.position.set(-dir * 0.95, 0.55, 0);
      const railMid = railBot.clone(); railMid.position.y = 2.15;
      const railTop = railBot.clone(); railTop.position.y = 3.95;
      wing.add(railBot, railMid, railTop);
      for (let i = 0; i < 7; i++) {
        const bx = -dir * (0.16 + i * 0.27);
        const h = 3.9 + Math.sin((i / 6) * Math.PI) * 0.55;
        const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, h, 6)), ironMat);
        bar.position.set(bx, h * 0.5 + 0.18, 0);
        const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.065, 0.26, 4)), goldMat);
        tip.position.set(bx, h + 0.31, 0);
        wing.add(bar, tip);
      }
      manorGate.add(wing);
    });
    // 顶部拱形黑铁艺门楣与鎏金族徽
    const gateArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.55, 0.11, 10, 28, Math.PI)), ironMat);
    gateArch.position.set(0, 4.95, 0);
    const gateArchInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.25, 0.06, 8, 24, Math.PI)), goldMat);
    gateArchInner.position.set(0, 4.95, 0);
    const gateShield = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.66, 24)), shieldMat);
    gateShield.position.set(0, 7.5, 0.05);
    const gateShieldBack = gateShield.clone();
    gateShieldBack.rotation.y = Math.PI;
    gateShieldBack.position.z = -0.05;
    const shieldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.07, 10, 24)), goldMat);
    shieldRim.position.set(0, 7.5, 0);
    manorGate.add(gateArch, gateArchInner, gateShield, gateShieldBack, shieldRim);
  }
  group.add(manorGate);

  // =========================================================================
  // PASS 1 + 2 + 3 · 中央雪瓷白石三层雕花喷泉 & 冰晶水舞核心机构 (x=0, z=-4.2)
  // =========================================================================
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0, -4.2);
  group.add(fountainGroup);

  // V4 精雕：多层 LatheGeometry 曲线大理石八角阶座、池壁、雕花石栏杆与花瓣溢水盘
  const basinPlinthPts = [
    new THREE.Vector2(4.24, 0.00),
    new THREE.Vector2(4.20, 0.09),
    new THREE.Vector2(4.06, 0.13),
    new THREE.Vector2(4.04, 0.19),
    new THREE.Vector2(3.92, 0.24),
    new THREE.Vector2(3.86, 0.28),
    new THREE.Vector2(3.40, 0.28),
  ];
  const basinBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(basinPlinthPts, 8)), stoneTrimMat);
  basinBase.receiveShadow = true;
  fountainGroup.add(basinBase);

  // 连续八角 LatheGeometry 曲线大理石压缘（下承托线脚 y=0.74..0.82 + 雕花石栏杆顶扶手反曲线脚 y=1.10..1.20）
  const octSillPts = [
    new THREE.Vector2(3.52, 0.72),
    new THREE.Vector2(3.82, 0.72),
    new THREE.Vector2(3.90, 0.76),
    new THREE.Vector2(3.86, 0.81),
    new THREE.Vector2(3.52, 0.81),
    new THREE.Vector2(3.52, 0.72),
  ];
  const octSillMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(octSillPts, 8)), stoneTrimMat);
  octSillMesh.castShadow = true;
  octSillMesh.receiveShadow = true;

  const octHandrailPts = [
    new THREE.Vector2(3.56, 1.11),
    new THREE.Vector2(3.88, 1.11),
    new THREE.Vector2(3.94, 1.14),
    new THREE.Vector2(3.92, 1.18),
    new THREE.Vector2(3.84, 1.21),
    new THREE.Vector2(3.60, 1.21),
    new THREE.Vector2(3.53, 1.17),
    new THREE.Vector2(3.56, 1.11),
  ];
  const octHandrailMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(octHandrailPts, 8)), porcelainMat);
  octHandrailMesh.castShadow = true;
  octHandrailMesh.receiveShadow = true;
  fountainGroup.add(octSillMesh, octHandrailMesh);

  // LatheGeometry 葫芦瓶式古典雕花石栏杆柱（每边 5 根 × 8 边 = 40 根 InstancedMesh）
  const fBalusterPts = [
    new THREE.Vector2(0.072, 0.00),
    new THREE.Vector2(0.076, 0.03),
    new THREE.Vector2(0.052, 0.06),
    new THREE.Vector2(0.082, 0.13),
    new THREE.Vector2(0.074, 0.19),
    new THREE.Vector2(0.042, 0.24),
    new THREE.Vector2(0.058, 0.29),
    new THREE.Vector2(0.074, 0.32),
  ];
  const fBalusterGeo = tracker.geo(new THREE.LatheGeometry(fBalusterPts, 10));
  const fBalusterInst = new THREE.InstancedMesh(fBalusterGeo, porcelainMat, 40);
  fBalusterInst.castShadow = true;
  const fCornerUrnGeo = createClassicalUrnGeo(THREE, tracker, 0.44, 0.15, false, 14);
  const fDummy = new THREE.Object3D();

  // 八角围壁（内径 3.25 > 池水半对角线 3.18，零穿模）+ 凹框浮雕石板 + 8 座角柱花瓮 + 40 根雕花石栏杆
  const octR = 3.46;
  const octVertR = octR / Math.cos(Math.PI / 8);
  let fBalIdx = 0;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const wx = Math.cos(a) * octR, wz = Math.sin(a) * octR;
    const segRotY = -a + Math.PI * 0.5;
    // 实心防水八角石壁 (y=0.22..0.76，高于水面 0.66 严丝合缝)
    const seg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.86, 0.56, 0.42)), porcelainMat);
    seg.position.set(wx, 0.49, wz);
    seg.rotation.y = segRotY;
    seg.castShadow = true;
    seg.receiveShadow = true;
    // 外立面古典凹框浮雕石板与中央鎏金小徽记
    const panelRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.36, 0.05)), stoneTrimMat);
    panelRim.position.set(Math.cos(a) * (octR + 0.22), 0.49, Math.sin(a) * (octR + 0.22));
    panelRim.rotation.y = segRotY;
    const panelMed = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12)), goldMat);
    panelMed.rotation.order = 'YXZ';
    panelMed.rotation.set(Math.PI * 0.5, segRotY, 0);
    panelMed.position.set(Math.cos(a) * (octR + 0.25), 0.49, Math.sin(a) * (octR + 0.25));
    fountainGroup.add(seg, panelRim, panelMed);

    // 沿每段栏杆均布 5 根 LatheGeometry 雕花石栏杆柱
    const tx = -Math.sin(a), tz = Math.cos(a);
    for (let b = 0; b < 5; b++) {
      const off = -0.96 + b * 0.48;
      fDummy.position.set(wx + tx * off, 0.80, wz + tz * off);
      fDummy.rotation.set(0, segRotY, 0);
      fDummy.scale.setScalar(1);
      fDummy.updateMatrix();
      fBalusterInst.setMatrixAt(fBalIdx++, fDummy.matrix);
    }

    // 八角转角雕花方柱墩 + 古典雪瓷石瓮与鎏金颈环
    const ca = (i / 8) * Math.PI * 2;
    const cx = Math.cos(ca) * octVertR, cz = Math.sin(ca) * octVertR;
    const cornerPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 1.04, 0.46)), stoneTrimMat);
    cornerPier.position.set(cx, 0.72, cz);
    cornerPier.rotation.y = -ca;
    cornerPier.castShadow = true;
    const cornerCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.09, 0.54)), porcelainMat);
    cornerCap.position.set(cx, 1.26, cz);
    cornerCap.rotation.y = -ca;
    const cornerUrn = new THREE.Mesh(fCornerUrnGeo, porcelainMat);
    cornerUrn.position.set(cx, 1.30, cz);
    const cornerCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.018, 8, 16)), goldMat);
    cornerCollar.rotation.x = Math.PI * 0.5;
    cornerCollar.position.set(cx, 1.63, cz);
    fountainGroup.add(cornerPier, cornerCap, cornerUrn, cornerCollar);
  }
  fBalusterInst.instanceMatrix.needsUpdate = true;
  fountainGroup.add(fBalusterInst);

  // 喷泉池水（H.createWaterPlane，半对角线 3.18 < 内切半径 3.25，零穿模）
  const fountainWater = H.createWaterPlane(tracker, {
    width: 4.5,
    depth: 4.5,
    deepColor: 0x0e3a6e,
    shallowColor: 0x38bdf8,
    moonPath: true,
  });
  fountainWater.mesh.position.set(0, 0.66, 0);
  fountainGroup.add(fountainWater.mesh);
  updatables.push((dt, el, env) => fountainWater.update(el, env));

  // 中心 LatheGeometry 巴洛克曲线大理石立柱（含莲瓣基座、束腰瓶腹、凸棱与顶冠莲苞）
  const pedLathePts = [
    new THREE.Vector2(1.14, 0.26),
    new THREE.Vector2(1.06, 0.42),
    new THREE.Vector2(0.86, 0.54),
    new THREE.Vector2(0.82, 0.68),
    new THREE.Vector2(0.54, 0.84),
    new THREE.Vector2(0.46, 0.98),
    new THREE.Vector2(0.64, 1.18),
    new THREE.Vector2(0.62, 1.34),
    new THREE.Vector2(0.44, 1.48),
    new THREE.Vector2(0.58, 1.58),
    new THREE.Vector2(0.46, 1.84),
    new THREE.Vector2(0.36, 2.02),
    new THREE.Vector2(0.48, 2.24),
    new THREE.Vector2(0.44, 2.40),
    new THREE.Vector2(0.34, 2.54),
    new THREE.Vector2(0.44, 2.64),
    new THREE.Vector2(0.32, 2.86),
    new THREE.Vector2(0.26, 3.04),
    new THREE.Vector2(0.35, 3.24),
    new THREE.Vector2(0.28, 3.42),
    new THREE.Vector2(0.32, 3.52),
    new THREE.Vector2(0.22, 3.66),
    new THREE.Vector2(0.26, 3.74),
    new THREE.Vector2(0.08, 3.82),
  ];
  const pedestalCore = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedLathePts, 24)), porcelainMat);
  pedestalCore.castShadow = true;
  pedestalCore.receiveShadow = true;
  fountainGroup.add(pedestalCore);

  // 立柱鎏金装饰束环与垂直雕花棱筋
  [0.84, 1.46, 2.52, 3.42].forEach((ry, idx) => {
    const rads = [0.56, 0.47, 0.37, 0.30];
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rads[idx], 0.032, 8, 24)), goldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = ry;
    fountainGroup.add(collar);
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.065, 0.56, 6)), stoneTrimMat);
    rib.position.set(Math.cos(a) * 0.59, 1.18, Math.sin(a) * 0.59);
    fountainGroup.add(rib);
  }

  // 三层 LatheGeometry 花瓣溢水盘 + 盘内清澈水面 + 双环弧面莲瓣浮雕 + 8 枚鎏金吐水口
  const bowlWaterMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x56ccf2,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.14,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));
  const scallopPetalGeo = createFountainScallopPetalGeo(THREE, tracker, 0.32, 0.38, 0.09);
  const bowlTiers = [
    { y: 1.65, rTop: 1.76, rBot: 0.64, h: 0.42, petals: 16, petalSc: 1.12 },
    { y: 2.68, rTop: 1.22, rBot: 0.46, h: 0.34, petals: 12, petalSc: 0.88 },
    { y: 3.55, rTop: 0.72, rBot: 0.28, h: 0.26, petals: 10, petalSc: 0.66 },
  ];
  bowlTiers.forEach((t, tierIdx) => {
    const bPts = [
      new THREE.Vector2(t.rBot * 0.85, -t.h * 0.56),
      new THREE.Vector2(t.rBot * 1.06, -t.h * 0.42),
      new THREE.Vector2(t.rTop * 0.66, -t.h * 0.20),
      new THREE.Vector2(t.rTop * 0.90, 0.02),
      new THREE.Vector2(t.rTop * 1.02, t.h * 0.28),
      new THREE.Vector2(t.rTop * 1.07, t.h * 0.42),
      new THREE.Vector2(t.rTop * 1.01, t.h * 0.49),
      new THREE.Vector2(t.rTop * 0.90, t.h * 0.44),
      new THREE.Vector2(t.rTop * 0.84, t.h * 0.18),
      new THREE.Vector2(t.rBot * 0.72, 0.02),
    ];
    const bowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bPts, 28)), porcelainMat);
    bowl.position.y = t.y;
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    // 盘内蓄水镜面
    const bWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(t.rTop * 0.88, 24)), bowlWaterMat);
    bWater.rotation.x = -Math.PI * 0.5;
    bWater.position.y = t.y + t.h * 0.34;
    // 鎏金滚边唇环
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(t.rTop * 1.02, 0.055 - tierIdx * 0.008, 10, 28)), goldMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = t.y + t.h * 0.44;
    fountainGroup.add(bowl, bWater, rim);

    // 环列弧面扇贝莲瓣浮雕
    for (let i = 0; i < t.petals; i++) {
      const a = (i / t.petals) * Math.PI * 2;
      const petal = new THREE.Mesh(scallopPetalGeo, i % 2 === 0 ? stoneTrimMat : porcelainMat);
      petal.scale.setScalar(t.petalSc);
      petal.position.set(
        Math.cos(a) * (t.rTop * 0.78),
        t.y - t.h * 0.26,
        Math.sin(a) * (t.rTop * 0.78)
      );
      petal.rotation.order = 'YXZ';
      petal.rotation.set(0.46, -a + Math.PI * 0.5, 0);
      fountainGroup.add(petal);
    }
    // 对应 8 股水柱的鎏金雕花吐水口
    if (tierIdx === 0 || tierIdx === 2) {
      for (let s = 0; s < 8; s++) {
        const a = (s / 8) * Math.PI * 2;
        const spoutR = tierIdx === 0 ? t.rTop * 0.94 : t.rTop * 0.76;
        const spout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.052, 0.18, 8)), goldMat);
        spout.position.set(Math.cos(a) * spoutR, t.y + t.h * 0.32, Math.sin(a) * spoutR);
        spout.rotation.set(0, -a, -Math.PI * 0.42);
        fountainGroup.add(spout);
      }
    }
  });

  // Pass 3 自定义 GLSL Shader 1：喷泉动态抛物线水柱 + 冰晶凝华渐变
  const fountainStreamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFreeze: { value: 0 },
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
      uniform float uFreeze;
      varying vec2 vUv;
      void main() {
        float flow = fract(vUv.x * 4.5 - uTime * mix(2.6, 0.35, uFreeze));
        float streaks = smoothstep(0.12, 0.72, sin(flow * 6.28318) * 0.5 + 0.5);
        float glint = pow(max(0.0, sin(vUv.x * 26.0 - uTime * 5.2 + vUv.y * 9.0)), 4.0);
        vec3 waterCol = mix(vec3(0.45, 0.82, 1.0), vec3(0.92, 0.98, 1.0), streaks * 0.65 + glint * 0.45);
        vec3 iceCol = mix(vec3(0.35, 0.85, 1.0), vec3(0.88, 0.96, 1.0), 0.5 + 0.5 * sin(vUv.x * 18.0 + uTime * 3.0));
        vec3 col = mix(waterCol, iceCol * 1.35, uFreeze);
        float edgeFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
        float alpha = (0.38 + streaks * 0.38 + uFreeze * 0.22) * edgeFade;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
      }
    `,
  }));

  // 8 股立体抛物线水柱（上层→中层，中层→大池）+ 顶部水冠
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const upperCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 0.35, 3.68, sa * 0.35),
      new THREE.Vector3(ca * 0.95, 4.18, sa * 0.95),
      new THREE.Vector3(ca * 1.35, 1.75, sa * 1.35)
    );
    const lowerCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 1.48, 1.72, sa * 1.48),
      new THREE.Vector3(ca * 2.15, 2.02, sa * 2.15),
      new THREE.Vector3(ca * 2.55, 0.68, sa * 2.55)
    );
    fountainGroup.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(upperCurve, 14, 0.045, 6, false)), fountainStreamMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lowerCurve, 14, 0.055, 6, false)), fountainStreamMat)
    );
  }
  const crownJet = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.22, 1.25, 10, 1, true)), fountainStreamMat);
  crownJet.position.y = 4.22;
  fountainGroup.add(crownJet);

  // 喷泉实时水雾与环形水花光粒
  const mistCount = 96;
  const mistPos = new Float32Array(mistCount * 3);
  const mistPhase = new Float32Array(mistCount);
  for (let i = 0; i < mistCount; i++) {
    const a = rng() * Math.PI * 2;
    const r = 0.25 + rng() * 2.4;
    mistPos[i * 3] = Math.cos(a) * r;
    mistPos[i * 3 + 1] = 0.72 + rng() * 3.8;
    mistPos[i * 3 + 2] = Math.sin(a) * r;
    mistPhase[i] = rng() * Math.PI * 2;
  }
  const mistGeo = tracker.geo(new THREE.BufferGeometry());
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  const mistPoints = new THREE.Points(
    mistGeo,
    tracker.mat(new THREE.PointsMaterial({
      map: worldTex.glowDisc(),
      color: 0xdbeafe,
      size: 0.42,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }))
  );
  fountainGroup.add(mistPoints);

  // Pass 3+4 创意亮点 1：3D 冰雕巨莲 + 虹彩折射 Shader + 七彩水雾虹光穹环
  const iceLotusGroup = new THREE.Group();
  iceLotusGroup.position.set(0, 3.7, 0);
  iceLotusGroup.visible = false;
  fountainGroup.add(iceLotusGroup);

  const iceLotusShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        float ndv = abs(dot(normalize(vNormalV), normalize(vViewPos)));
        float fresnel = pow(1.0 - ndv, 2.2);
        // 冰晶薄膜虹彩折射色散
        float phase = fresnel * 4.5 + vUv.y * 3.0 - uTime * 2.4;
        vec3 irid = 0.55 + 0.45 * cos(phase + vec3(0.0, 1.9, 3.8));
        vec3 baseIce = mix(vec3(0.38, 0.86, 1.0), vec3(0.95, 0.99, 1.0), vUv.y);
        vec3 col = mix(baseIce, irid * 1.25, 0.42 + fresnel * 0.48);
        float sparkle = pow(max(0.0, sin(vUv.x * 28.0 + uTime * 6.0) * cos(vUv.y * 22.0 - uTime * 4.0)), 6.0);
        col += vec3(1.0) * sparkle * 0.9;
        gl_FragColor = vec4(col, clamp((0.36 + fresnel * 0.62) * uOpacity, 0.0, 0.98));
      }
    `,
  }));

  const iceCoreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbaf2ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.95,
    roughness: 0.06,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  }));

  const lotusPetals = [];
  const petalGeo = tracker.geo(new THREE.ConeGeometry(0.46, 1.55, 5));
  petalGeo.translate(0, 0.78, 0);
  const lotusLayers = [
    { count: 6, r: 0.18, tiltBase: 0.25, tiltOpen: 0.58, scale: 0.72 },
    { count: 8, r: 0.34, tiltBase: 0.42, tiltOpen: 0.96, scale: 0.98 },
    { count: 10, r: 0.52, tiltBase: 0.58, tiltOpen: 1.28, scale: 1.18 },
  ];
  lotusLayers.forEach((layer, li) => {
    for (let i = 0; i < layer.count; i++) {
      const a = (i / layer.count) * Math.PI * 2 + li * 0.35;
      const pivot = new THREE.Group();
      pivot.rotation.y = a;
      pivot.position.set(Math.cos(a) * layer.r, 0, Math.sin(a) * layer.r);
      const petalMesh = new THREE.Mesh(petalGeo, li === 0 ? iceCoreMat : iceLotusShaderMat);
      petalMesh.scale.set(layer.scale, layer.scale * 1.15, layer.scale * 0.38);
      pivot.add(petalMesh);
      iceLotusGroup.add(pivot);
      lotusPetals.push({ pivot, tiltBase: layer.tiltBase, tiltOpen: layer.tiltOpen, layerIdx: li });
    }
  });
  const lotusCoreGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 0)), iceCoreMat);
  lotusCoreGem.position.y = 0.68;
  iceLotusGroup.add(lotusCoreGem);

  // 七彩折射水雾虹光穹环（自定义 GLSL 光谱散射 Shader）
  const rainbowHaloMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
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
      uniform float uProgress;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float band = smoothstep(0.42, 0.68, r) * smoothstep(1.0, 0.72, r);
        float spec = clamp((r - 0.44) / 0.52, 0.0, 1.0);
        // 七彩光谱折射带
        vec3 rainbow = 0.55 + 0.45 * cos(6.28318 * (spec * 0.85 - uTime * 0.25) + vec3(0.0, 2.09, 4.18));
        float shimmer = 0.78 + 0.22 * sin(atan(p.y, p.x) * 12.0 + uTime * 5.0);
        float fade = sin(clamp(uProgress, 0.0, 1.0) * 3.14159);
        gl_FragColor = vec4(rainbow * 1.25, band * shimmer * fade * 0.82);
      }
    `,
  }));
  const rainbowHalo = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(6.8, 6.8)), rainbowHaloMat);
  rainbowHalo.position.set(0, 5.15, 0);
  rainbowHalo.visible = false;
  // 斜交立体次级水雾虹光环，增强多角度景深虹彩
  const rainbowHaloRing = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(6.2, 6.2)), rainbowHaloMat);
  rainbowHaloRing.position.set(0, 4.95, 0);
  rainbowHaloRing.rotation.x = Math.PI * 0.42;
  rainbowHaloRing.visible = false;
  fountainGroup.add(rainbowHalo, rainbowHaloRing);

  // 冰晶水舞上升螺旋粒子
  const iceSparkCount = 64;
  const iceSparkPos = new Float32Array(iceSparkCount * 3);
  const iceSparkGeo = tracker.geo(new THREE.BufferGeometry());
  iceSparkGeo.setAttribute('position', new THREE.BufferAttribute(iceSparkPos, 3));
  const iceSparkMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('crystal'),
    color: 0xbaf2ff,
    size: 0.46,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceSparks = new THREE.Points(iceSparkGeo, iceSparkMat);
  iceSparks.visible = false;
  fountainGroup.add(iceSparks);

  // =========================================================================
  // PASS 1 + 2 + 3 · 欧式树篱迷宫花圃、玫瑰花丛与风铃草 InstancedMesh 花海
  // =========================================================================
  const flowerBedsGroup = new THREE.Group();
  group.add(flowerBedsGroup);

  const urnFoliageTex = worldTex.foliageCluster('oak');
  const urnFoliageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: urnFoliageTex,
    color: 0xe6fae0,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.82,
  }));
  const urnFoliageGeo = tracker.geo(new THREE.PlaneGeometry(0.86, 0.72));
  const urnRoseGeo = createMultiPetalRoseGeo(THREE, tracker, false);
  const urnRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0x6b1224,
    emissiveIntensity: 0.14,
    roughness: 0.52,
    side: THREE.DoubleSide,
  }));

  // V4 欧式绿篱专属立体锯齿叶簇卡片、微花苞与 LatheGeometry 花钵共享几何/材质
  const hedgeLeafCardGeo = tracker.geo(new THREE.PlaneGeometry(0.42, 0.34));
  const hedgeLeafCardMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: urnFoliageTex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.80,
  }));
  const hedgeBudGeo = tracker.geo(new THREE.IcosahedronGeometry(0.042, 0));
  const hedgeBudMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff1f2,
    emissiveIntensity: 0.14,
    roughness: 0.48,
  }));
  const hedgePlanterCupGeo = createClassicalUrnGeo(THREE, tracker, 0.58, 0.34, true, 16);

  /** V4 凡尔赛精雕：带倒角雪瓷矮石池围边 + 圆润修剪分层绿篱 + 立体叶簇卡片与微花苞的对称绿篱花圃 */
  function buildFormalHedgeBed(cx, cz, w, d) {
    const bg = new THREE.Group();
    bg.position.set(cx, 0, cz);
    const bedRng = makeRng(Math.round((cx + 20) * 97 + (cz + 20) * 31));
    const leafSamples = [];
    const budSamples = [];

    // 围合树篱四边留出入口缺口（横向段 rotY = PI/2 令拉伸轴沿 X，纵向段 rotY = 0 沿 Z）
    const segSpecs = [
      { x: 0, z: -d * 0.5, len: w + 0.36, alongX: true },
      { x: -w * 0.5, z: 0, len: d + 0.26, alongX: false },
      { x: w * 0.5, z: 0, len: d + 0.26, alongX: false },
      { x: -w * 0.31, z: d * 0.5, len: w * 0.38, alongX: true },
      { x: w * 0.31, z: d * 0.5, len: w * 0.38, alongX: true },
    ];
    segSpecs.forEach((s) => {
      const rotY = s.alongX ? Math.PI * 0.5 : 0;
      // 1. 倒角雪瓷矮石池围边 (y=0..0.24)
      const kerb = new THREE.Mesh(
        createChamferedKerbGeo(THREE, tracker, s.len + 0.14, 0.24, 0.58),
        porcelainMat
      );
      kerb.position.set(s.x, 0, s.z);
      kerb.rotation.y = rotY;
      kerb.castShadow = true;
      kerb.receiveShadow = true;

      // 2. 下层圆润饱满修剪黄杨绿篱主体 (y=0.22..0.80)
      const lowerHedge = new THREE.Mesh(
        createSculptedHedgeGeo(THREE, tracker, s.len, 0.58, 0.48),
        hedgeMat
      );
      lowerHedge.position.set(s.x, 0.22, s.z);
      lowerHedge.rotation.y = rotY;
      lowerHedge.castShadow = true;
      lowerHedge.receiveShadow = true;

      // 3. 上层略收窄圆拱嫩绿修剪冠层 (y=0.74..0.98)
      const upperCrown = new THREE.Mesh(
        createSculptedHedgeGeo(THREE, tracker, Math.max(0.24, s.len - 0.10), 0.24, 0.38),
        hedgeTopMat
      );
      upperCrown.position.set(s.x, 0.74, s.z);
      upperCrown.rotation.y = rotY;
      upperCrown.castShadow = true;
      bg.add(kerb, lowerHedge, upperCrown);

      // 沿绿篱表面与冠顶采样立体锯齿叶簇卡片 + 零星微花苞
      const steps = Math.max(4, Math.round(s.len * 3.8));
      for (let k = 0; k < steps; k++) {
        const u = ((k + 0.5) / steps - 0.5) * (s.len - 0.14);
        // 冠顶蓬松碎叶
        const lx = s.x + (s.alongX ? u : 0);
        const lz = s.z + (s.alongX ? 0 : u);
        leafSamples.push({
          x: lx + (bedRng() - 0.5) * 0.18,
          y: 0.90 + bedRng() * 0.10,
          z: lz + (bedRng() - 0.5) * 0.18,
          rx: (bedRng() - 0.5) * 0.55,
          ry: bedRng() * Math.PI,
          rz: (bedRng() - 0.5) * 0.45,
          sc: 0.78 + bedRng() * 0.42,
          tone: bedRng() > 0.45 ? 0xd8f8d6 : 0xbce8bf,
        });
        // 前外侧面立体碎叶打破直线边棱
        [-1, 1].forEach((side) => {
          if (bedRng() > 0.32) {
            const ox = s.alongX ? 0 : side * 0.24;
            const oz = s.alongX ? side * 0.24 : 0;
            leafSamples.push({
              x: lx + ox + (bedRng() - 0.5) * 0.08,
              y: 0.42 + bedRng() * 0.44,
              z: lz + oz + (bedRng() - 0.5) * 0.08,
              rx: (bedRng() - 0.5) * 0.45,
              ry: rotY + (bedRng() - 0.5) * 0.95,
              rz: (bedRng() - 0.5) * 0.45,
              sc: 0.68 + bedRng() * 0.36,
              tone: bedRng() > 0.5 ? 0xc7f0c9 : 0x9cd6a6,
            });
          }
        });
        // 稀疏点缀雪白/淡粉迷你微花苞
        if (bedRng() < 0.55) {
          budSamples.push({
            x: lx + (bedRng() - 0.5) * 0.32,
            y: 0.84 + bedRng() * 0.16,
            z: lz + (bedRng() - 0.5) * 0.32,
            sc: 0.75 + bedRng() * 0.55,
            col: bedRng() > 0.45 ? 0xfff8f2 : (bedRng() > 0.4 ? 0xfda4af : 0xbfdbfe),
          });
        }
      }
    });

    // 批量实例化绿篱表面立体叶簇卡片与微花苞
    const hDummy = new THREE.Object3D();
    const hCol = new THREE.Color();
    const leafInst = new THREE.InstancedMesh(hedgeLeafCardGeo, hedgeLeafCardMat, leafSamples.length);
    leafSamples.forEach((lf, idx) => {
      hDummy.position.set(lf.x, lf.y, lf.z);
      hDummy.rotation.set(lf.rx, lf.ry, lf.rz);
      hDummy.scale.setScalar(lf.sc);
      hDummy.updateMatrix();
      leafInst.setMatrixAt(idx, hDummy.matrix);
      hCol.setHex(lf.tone);
      leafInst.setColorAt(idx, hCol);
    });
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    bg.add(leafInst);

    if (budSamples.length > 0) {
      const budInst = new THREE.InstancedMesh(hedgeBudGeo, hedgeBudMat, budSamples.length);
      budSamples.forEach((bd, idx) => {
        hDummy.position.set(bd.x, bd.y, bd.z);
        hDummy.rotation.set(idx * 0.6, idx * 1.1, 0);
        hDummy.scale.setScalar(bd.sc);
        hDummy.updateMatrix();
        budInst.setMatrixAt(idx, hDummy.matrix);
        hCol.setHex(bd.col);
        budInst.setColorAt(idx, hCol);
      });
      budInst.instanceMatrix.needsUpdate = true;
      if (budInst.instanceColor) budInst.instanceColor.needsUpdate = true;
      bg.add(budInst);
    }

    // 内部圆圃泥土与雪瓷石环
    const soil = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(1.15, 1.25, 0.18, 16)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.95 }))
    );
    soil.position.y = 0.09;
    const stoneRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.22, 0.1, 8, 20)), porcelainMat);
    stoneRing.rotation.x = Math.PI * 0.5;
    stoneRing.position.y = 0.16;
    bg.add(soil, stoneRing);

    // 花圃前两角立雪瓷雕花方墩 + LatheGeometry 古典花钵 + 手绘碎叶交叉叶丛与多片花瓣玫瑰簇
    [-w * 0.5, w * 0.5].forEach((ux, ui) => {
      const pedFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.14, 0.64)), stoneTrimMat);
      pedFoot.position.set(ux, 0.07, d * 0.5 + 0.08);
      const ped = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.44, 0.52)), porcelainMat);
      ped.position.set(ux, 0.34, d * 0.5 + 0.08);
      const pedCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.08, 0.60)), stoneTrimMat);
      pedCap.position.set(ux, 0.58, d * 0.5 + 0.08);
      const cup = new THREE.Mesh(hedgePlanterCupGeo, porcelainMat);
      cup.position.set(ux, 0.60, d * 0.5 + 0.08);
      const cupBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.30, 0.022, 8, 18)), goldMat);
      cupBand.rotation.x = Math.PI * 0.5;
      cupBand.position.set(ux, 1.04, d * 0.5 + 0.08);
      for (let k = 0; k < 3; k++) {
        const leafCard = new THREE.Mesh(urnFoliageGeo, urnFoliageMat);
        leafCard.position.set(ux, 1.18, d * 0.5 + 0.08);
        leafCard.rotation.y = (k / 3) * Math.PI + ui * 0.4;
        leafCard.rotation.x = 0.08;
        bg.add(leafCard);
      }
      const roseCluster = new THREE.Mesh(urnRoseGeo, urnRoseMat);
      roseCluster.position.set(ux, 1.32, d * 0.5 + 0.08);
      roseCluster.scale.setScalar(1.38);
      bg.add(pedFoot, ped, pedCap, cup, cupBand, roseCluster);
    });
    flowerBedsGroup.add(bg);
  }
  buildFormalHedgeBed(-4.8, -5.0, 3.6, 2.5);
  buildFormalHedgeBed(4.8, -5.0, 3.6, 2.5);

  // 左下角半月形雪瓷观景白石台面（洁净雪瓷石面配鎏金镶边，绝不允许任何草花穿过白石砖/石阶！）
  const frontBellBed = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.25, 2.4, 0.24, 24, 1, false, -Math.PI * 0.5, Math.PI)),
    porcelainMat
  );
  frontBellBed.position.set(-5.4, 0.12, 3.55);
  frontBellBed.receiveShadow = true;
  const frontBellTrim = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(2.14, 2.18, 0.04, 24, 1, false, -Math.PI * 0.5, Math.PI)),
    stoneTrimMat
  );
  frontBellTrim.position.set(-5.4, 0.25, 3.55);
  frontBellTrim.receiveShadow = true;
  group.add(frontBellBed, frontBellTrim);

  // 前景绿色草坪专属泥土花坛（严密避开左下白石台面、主石板路与前景低矮白石栏，保证风铃草与玫瑰 100% 长于泥土花坛内！）
  const gardenSoilMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x352a1e, roughness: 0.96 }));
  const foregroundSoilBeds = [
    { cx: 2.6, cz: 4.38, rx: 3.9, rz: 0.78 },
    { cx: 8.1, cz: 4.3, rx: 1.55, rz: 0.62 },
    { cx: -12.6, cz: 3.82, rx: 2.15, rz: 0.42 },
  ];
  foregroundSoilBeds.forEach((sb) => {
    const soilPatch = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.0, 1.06, 0.05, 24)), gardenSoilMat);
    soilPatch.scale.set(sb.rx, 1, sb.rz);
    soilPatch.position.set(sb.cx, 0.0, sb.cz);
    soilPatch.receiveShadow = true;
    group.add(soilPatch);
  });

  // 柔和交叉 Alpha 手绘风铃草草簇（#93c5fd 天蓝 + #f8fafc 霜白）与多片花瓣玫瑰花丛（严密限制在绿色花坛泥土内，零穿模！）
  const bellBlueEntries = [];
  const bellWhiteEntries = [];
  const roseEntries = [];

  function sampleEllipticalSoilBed(cx, cz, rx, rz, yBase, count, checkStone, onAccept) {
    for (let i = 0; i < count; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng());
      const fx = cx + Math.cos(ang) * rx * rad;
      const fz = cz + Math.sin(ang) * rz * rad;
      if (checkStone && isNearStonePath(fx, fz, 0.45, true)) continue;
      onAccept(fx, yBase, fz);
    }
  }

  // 风铃草泥土种植区：前景中央绿色泥土花坛、前景左外侧泥土花坛、前景右内侧泥土花坛、左正式圆圃泥土心、后景左绿草花带
  const bellSoilBeds = [
    { cx: 2.3, cz: 4.38, rx: 3.55, rz: 0.65, y: 0.02, n: 66, checkStone: true },
    { cx: 8.1, cz: 4.3, rx: 1.38, rz: 0.5, y: 0.02, n: 28, checkStone: true },
    { cx: -12.6, cz: 3.82, rx: 1.92, rz: 0.34, y: 0.02, n: 32, checkStone: true },
    { cx: -4.8, cz: -5.0, rx: 0.9, rz: 0.9, y: 0.16, n: 34, checkStone: false },
    { cx: -8.1, cz: -6.25, rx: 0.82, rz: 0.44, y: 0.0, n: 22, checkStone: true },
  ];
  bellSoilBeds.forEach((bed) => {
    sampleEllipticalSoilBed(bed.cx, bed.cz, bed.rx, bed.rz, bed.y, bed.n, bed.checkStone, (fx, fy, fz) => {
      const entry = {
        x: fx,
        y: fy,
        z: fz,
        sc: 0.78 + rng() * 0.44,
        h: 0.85 + rng() * 0.42,
        phase: rng() * Math.PI * 2,
        rotY: rng() * Math.PI * 2,
      };
      if (rng() < 0.64) bellBlueEntries.push(entry);
      else bellWhiteEntries.push(entry);
    });
  });

  // 绯红玫瑰泥土种植区：右/左正式圆圃泥土心、后景右绿草圃、前景泥土花坛点缀
  const roseSoilBeds = [
    { cx: 4.8, cz: -5.0, rx: 0.9, rz: 0.9, y: 0.16, n: 32, checkStone: false },
    { cx: -4.8, cz: -5.0, rx: 0.85, rz: 0.85, y: 0.16, n: 18, checkStone: false },
    { cx: 12.8, cz: -4.8, rx: 0.98, rz: 0.68, y: 0.0, n: 26, checkStone: true },
    { cx: 2.9, cz: 4.44, rx: 3.25, rz: 0.56, y: 0.02, n: 34, checkStone: true },
    { cx: -12.6, cz: 3.84, rx: 1.78, rz: 0.3, y: 0.02, n: 18, checkStone: true },
  ];
  roseSoilBeds.forEach((bed) => {
    sampleEllipticalSoilBed(bed.cx, bed.cz, bed.rx, bed.rz, bed.y, bed.n, bed.checkStone, (fx, fy, fz) => {
      roseEntries.push({
        x: fx,
        y: fy,
        z: fz,
        h: 0.78 + rng() * 0.42,
        phase: rng() * Math.PI * 2,
        rotY: rng() * Math.PI * 2,
      });
    });
  });

  // 三面星形交叉 Alpha 手绘风铃草与野花草簇（天蓝 #93c5fd + 霜白 #f8fafc）
  const bellTuftGeo = createCrossedTuftGeo(THREE, tracker, 0.72, 0.62);
  const bellBlueTex = worldTex.wildflowerTuft('#93c5fd', '#3a7a44');
  const bellWhiteTex = worldTex.wildflowerTuft('#f8fafc', '#3a7a44');

  const bellBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bellBlueTex,
    emissiveMap: bellBlueTex,
    color: 0xf4f9ff,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.1,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.82,
  }));
  const bellWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bellWhiteTex,
    emissiveMap: bellWhiteTex,
    color: 0xffffff,
    emissive: 0xbae6fd,
    emissiveIntensity: 0.08,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.82,
  }));

  const bellBlueInst = new THREE.InstancedMesh(bellTuftGeo, bellBlueMat, Math.max(1, bellBlueEntries.length));
  bellBlueInst.count = bellBlueEntries.length;
  const bellWhiteInst = new THREE.InstancedMesh(bellTuftGeo, bellWhiteMat, Math.max(1, bellWhiteEntries.length));
  bellWhiteInst.count = bellWhiteEntries.length;

  // 前景与花圃玫瑰：柔和手绘叶丛底座 + 30 片微卷弧形花瓣三朵玫瑰簇（彻底取代粗糙红球！）
  const roseFoliageGeo = createCrossedTuftGeo(THREE, tracker, 0.66, 0.52);
  const roseFoliageTex = worldTex.wildflowerTuft('#e11d48', '#276136');
  const roseFoliageMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: roseFoliageTex,
    color: 0xecfaea,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.84,
  }));
  const roseFoliageInst = new THREE.InstancedMesh(roseFoliageGeo, roseFoliageMat, Math.max(1, roseEntries.length));
  roseFoliageInst.count = roseEntries.length;

  const roseGeo = createMultiPetalRoseGeo(THREE, tracker, true);
  const roseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x6b1224,
    emissiveIntensity: 0.12,
    roughness: 0.54,
    side: THREE.DoubleSide,
  }));
  const roseInst = new THREE.InstancedMesh(roseGeo, roseMat, Math.max(1, roseEntries.length));
  roseInst.count = roseEntries.length;
  const rosePalette = [0xe11d48, 0xf43f5e, 0xbe123c, 0xfb7185, 0xfda4af];
  const initCol = new THREE.Color();
  for (let i = 0; i < roseEntries.length; i++) {
    initCol.setHex(rosePalette[i % rosePalette.length]);
    roseInst.setColorAt(i, initCol);
  }
  if (roseInst.instanceColor) roseInst.instanceColor.needsUpdate = true;
  group.add(bellBlueInst, bellWhiteInst, roseFoliageInst, roseInst);

  // 前景叙事微道具：风铃草花坛旁的古铜小浇花壶与前景低矮雪瓷铁艺矮护栏（z=4.65，绝不挡走道）
  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc2844c, roughness: 0.34, metalness: 0.78 }));
  const wateringCan = new THREE.Group();
  wateringCan.position.set(-7.45, 0.04, 3.15);
  wateringCan.rotation.y = 0.55;
  const canBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.19, 0.32, 12)), copperMat);
  canBody.position.y = 0.16;
  const canSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.045, 0.36, 8)), copperMat);
  canSpout.position.set(0.22, 0.24, 0);
  canSpout.rotation.z = -0.78;
  const canHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.13, 0.022, 6, 14, Math.PI * 1.2)), copperMat);
  canHandle.position.set(-0.14, 0.2, 0);
  canHandle.rotation.z = Math.PI * 0.45;
  wateringCan.add(canBody, canSpout, canHandle);
  group.add(wateringCan);

  // 左右前景对称低矮雪瓷铁艺矮栏（强化三层景深近景框景层次）
  [[-19.5, -10.5], [10.5, 19.5]].forEach(([x0, x1]) => {
    const segLen = x1 - x0;
    const midX = (x0 + x1) * 0.5;
    const lowCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segLen, 0.26, 0.28)), porcelainMat);
    lowCurb.position.set(midX, 0.13, 4.65);
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segLen, 0.05, 0.05)), ironMat);
    railTop.position.set(midX, 0.72, 4.65);
    group.add(lowCurb, railTop);
    for (let x = x0; x <= x1 + 0.01; x += 3.0) {
      const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.86, 0.32)), stoneTrimMat);
      post.position.set(x, 0.43, 4.65);
      const ball = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 8, 8)), goldMat);
      ball.position.set(x, 0.94, 4.65);
      group.add(post, ball);
    }
    for (let x = x0 + 0.5; x < x1 - 0.2; x += 0.6) {
      const picket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 5)), ironMat);
      picket.position.set(x, 0.48, 4.65);
      group.add(picket);
    }
  });

  // =========================================================================
  // PASS 1 + 2 · 攀满绯红月季的白石圆顶凉亭 + 红茶热气系统 (x=8.6, z=-4.4)
  // =========================================================================
  const gazeboGroup = new THREE.Group();
  gazeboGroup.position.set(8.6, 0, -4.4);
  group.add(gazeboGroup);

  const gBase1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.55, 2.7, 0.22, 18)), stoneTrimMat);
  gBase1.position.y = 0.11;
  gBase1.receiveShadow = true;
  const gBase2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.28, 2.38, 0.22, 18)), porcelainMat);
  gBase2.position.y = 0.32;
  gBase2.receiveShadow = true;
  gazeboGroup.add(gBase1, gBase2);

  // 6 根科林斯式白石细柱、雕花穹顶铁艺肋骨与攀援月季
  const vineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1b5e32, roughness: 0.84 }));
  const climbingRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0x5c0f20,
    emissiveIntensity: 0.12,
    roughness: 0.5,
    side: THREE.DoubleSide,
  }));
  const roseClusterCoords = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(a) * 1.98, pz = Math.sin(a) * 1.98;
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.15, 3.35, 10)), porcelainMat);
    col.position.set(px, 2.1, pz);
    col.castShadow = true;
    const colCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.14, 0.22, 10)), stoneTrimMat);
    colCap.position.set(px, 3.82, pz);
    gazeboGroup.add(col, colCap);

    // 缠绕柱身的螺旋绿藤与绯红月季花点
    const pts = [];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const va = a + t * Math.PI * 3.2;
      const vx = px + Math.cos(va) * 0.17;
      const vy = 0.55 + t * 3.35;
      const vz = pz + Math.sin(va) * 0.17;
      pts.push(new THREE.Vector3(vx, vy, vz));
      if (k > 1 && k % 2 === 0) roseClusterCoords.push([vx, vy, vz]);
    }
    const vineCurve = new THREE.CatmullRomCurve3(pts);
    gazeboGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(vineCurve, 14, 0.032, 5, false)), vineMat));

    // 铁艺镂空穹顶肋骨
    const ribPts = [
      new THREE.Vector3(px, 3.92, pz),
      new THREE.Vector3(px * 0.72, 5.15, pz * 0.72),
      new THREE.Vector3(0, 5.72, 0),
    ];
    const rib = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 12, 0.045, 6, false)),
      ironMat
    );
    gazeboGroup.add(rib);
    roseClusterCoords.push([px * 0.88, 4.35, pz * 0.88]);
  }
  // 穹顶环形圈 + 鎏金尖顶 + 暖光吊灯
  const domeEave = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.02, 0.12, 10, 24)), porcelainMat);
  domeEave.rotation.x = Math.PI * 0.5;
  domeEave.position.y = 3.92;
  const domeMidRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.36, 0.045, 8, 24)), ironMat);
  domeMidRing.rotation.x = Math.PI * 0.5;
  domeMidRing.position.y = 4.92;
  const domeSpire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.78, 8)), goldMat);
  domeSpire.position.y = 6.12;
  gazeboGroup.add(domeEave, domeMidRing, domeSpire);

  // 柔美多片花瓣月季花簇实例化挂满凉亭（同步升级告别粗球！）
  const gRoseInst = new THREE.InstancedMesh(urnRoseGeo, climbingRoseMat, roseClusterCoords.length);
  const tmpDummy = new THREE.Object3D();
  roseClusterCoords.forEach(([rx, ry, rz], idx) => {
    tmpDummy.position.set(rx, ry, rz);
    tmpDummy.rotation.set(idx * 0.7, idx * 1.1, 0);
    tmpDummy.scale.setScalar(0.9 + (idx % 3) * 0.22);
    tmpDummy.updateMatrix();
    gRoseInst.setMatrixAt(idx, tmpDummy.matrix);
  });
  gRoseInst.instanceMatrix.needsUpdate = true;
  gazeboGroup.add(gRoseInst);

  // 凉亭顶暖灯（小憩交互时渐亮！）
  const gazeboLanternMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc, emissive: 0xffc870, emissiveIntensity: 1.4, roughness: 0.15,
  }));
  const gazeboLantern = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 10, 10)), gazeboLanternMat);
  gazeboLantern.position.y = 4.55;
  const gazeboLight = new THREE.PointLight(0xffcf82, 1.5, 11, 1.7);
  gazeboLight.position.set(0, 4.4, 0);
  gazeboGroup.add(gazeboLantern, gazeboLight);

  // 凉亭内部弧形白石长凳（铺皇家蓝丝绒软垫）+ 小圆茶几 + 青瓷茶壶杯具
  const gBench = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.42, 0.22, 8, 16, Math.PI * 0.78)), porcelainMat);
  gBench.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.11);
  gBench.scale.set(1, 1, 0.6);
  gBench.position.set(0, 0.88, -0.1);
  const gCushion = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.42, 0.15, 8, 16, Math.PI * 0.74)), royalBlueMat);
  gCushion.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.13);
  gCushion.scale.set(1, 1, 0.35);
  gCushion.position.set(0, 1.03, -0.1);
  const tableStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.22, 0.78, 10)), porcelainMat);
  tableStem.position.y = 0.82;
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.58, 0.08, 18)), porcelainMat);
  tableTop.position.y = 1.24;
  const celadonMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb7e4dc, roughness: 0.18, metalness: 0.12 }));
  const teapot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.13, 12, 10)), celadonMat);
  teapot.position.set(-0.14, 1.39, -0.05);
  const cup1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.045, 0.09, 10)), celadonMat);
  cup1.position.set(0.18, 1.33, 0.12);
  const cup2 = cup1.clone();
  cup2.position.set(0.06, 1.33, -0.22);
  gazeboGroup.add(gBench, gCushion, tableStem, tableTop, teapot, cup1, cup2);

  // 红茶动态热气粒子系统
  const steamCount = 26;
  const steamPos = new Float32Array(steamCount * 3);
  const steamSeed = new Float32Array(steamCount);
  for (let i = 0; i < steamCount; i++) {
    steamSeed[i] = i / steamCount;
    steamPos[i * 3] = 0.12;
    steamPos[i * 3 + 1] = 1.42;
    steamPos[i * 3 + 2] = 0.04;
  }
  const steamGeo = tracker.geo(new THREE.BufferGeometry());
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff8eb,
    size: 0.28,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  }));
  const teaSteam = new THREE.Points(steamGeo, steamMat);
  gazeboGroup.add(teaSteam);

  // =========================================================================
  // PASS 1 + 2 + 3 · 紫藤花架与隐藏的「花园旧痕刻石」 (x=-10.8, z=-4.4)
  // =========================================================================
  const wisteriaGroup = new THREE.Group();
  wisteriaGroup.position.set(-10.8, 0, -4.4);
  group.add(wisteriaGroup);

  // 弧形黑铁艺紫藤连拱花架
  [-1.75, 1.75].forEach((px) => {
    [-1.15, 1.15].forEach((pz) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.08, 3.4, 8)), ironMat);
      post.position.set(px, 1.7, pz);
      wisteriaGroup.add(post);
    });
    const sideArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.15, 0.055, 8, 16, Math.PI)), ironMat);
    sideArch.rotation.y = Math.PI * 0.5;
    sideArch.position.set(px, 3.35, 0);
    wisteriaGroup.add(sideArch);
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 5) * Math.PI;
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.85, 0.06, 0.06)), ironMat);
    beam.position.set(0, 3.38 + Math.sin(a) * 1.15, Math.cos(a) * 1.15);
    wisteriaGroup.add(beam);
  }
  // 顶部浓密手绘镂空藤冠（交叉 Alpha 碎叶卡片簇，通透柔和）
  const wisteriaCanopyCardGeo = tracker.geo(new THREE.PlaneGeometry(1.75, 1.15));
  for (let i = 0; i < 8; i++) {
    const cx = -1.55 + i * 0.45;
    const cy = 4.35 + Math.sin(i * 1.2) * 0.18;
    const cz = (i % 2 - 0.5) * 0.85;
    for (let k = 0; k < 2; k++) {
      const leafCard = new THREE.Mesh(wisteriaCanopyCardGeo, urnFoliageMat);
      leafCard.position.set(cx, cy + (k === 1 ? 0.08 : 0), cz);
      leafCard.rotation.set(0.28 * (k === 0 ? 1 : -1), i * 0.55 + k * 1.25, 0.12);
      wisteriaGroup.add(leafCard);
    }
  }
  // V4 凡尔赛精雕：36 串由粗到细层叠垂落的立体紫藤花簇串（多层渐变淡紫/雪白花瓣球簇 + 柔光渐变 + 顶端绿托叶，轻风摇曳！）
  const wisteriaRacemeVariants = [
    createWisteriaRacemeGeo(THREE, tracker, 0.88, 1),
    createWisteriaRacemeGeo(THREE, tracker, 1.08, 2),
    createWisteriaRacemeGeo(THREE, tracker, 1.28, 3),
    createWisteriaRacemeGeo(THREE, tracker, 1.48, 4),
  ];
  const wisteriaRacemeLengths = [0.88, 1.08, 1.28, 1.48];
  const wisteriaTints = [0xffffff, 0xf3e8ff, 0xe8ddff, 0xfff7ff];
  const wisteriaClusterMats = wisteriaTints.map((hex) => tracker.mat(new THREE.MeshStandardMaterial({
    color: hex,
    vertexColors: true,
    emissive: 0x6d4aff,
    emissiveIntensity: 0.18,
    roughness: 0.48,
    metalness: 0.02,
  })));
  const wisteriaGlowTex = createWisteriaGlowTex(THREE, tracker);
  const wisteriaGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: wisteriaGlowTex,
    color: 0xf3e8ff,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  }));
  const wisteriaLeafletGeo = createWisteriaLeafletGeo(THREE, tracker);
  const wisteriaLeafletMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2f7c46,
    roughness: 0.72,
    side: THREE.DoubleSide,
  }));

  // 补强花架四角铁艺卷草托架与立柱鎏金球饰
  [-1.75, 1.75].forEach((px) => {
    [-1.15, 1.15].forEach((pz) => {
      const capOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), goldMat);
      capOrb.position.set(px, 3.44, pz);
      const scrollBr = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.026, 6, 12, Math.PI * 1.1)), ironMat);
      scrollBr.position.set(px - Math.sign(px) * 0.24, 3.16, pz);
      scrollBr.rotation.z = px > 0 ? 0.4 : -Math.PI + 0.4;
      wisteriaGroup.add(capOrb, scrollBr);
    });
  });

  for (let i = 0; i < 36; i++) {
    const pivot = new THREE.Group();
    const wx = -1.78 + rng() * 3.56;
    const wz = -1.04 + rng() * 2.08;
    const vIdx = i % wisteriaRacemeVariants.length;
    const len = wisteriaRacemeLengths[vIdx];
    const scaleY = 0.88 + rng() * 0.26;
    pivot.position.set(wx, 4.14 - Math.abs(wz) * 0.24, wz);
    pivot.rotation.y = rng() * Math.PI * 2;

    const raceme = new THREE.Mesh(wisteriaRacemeVariants[vIdx], wisteriaClusterMats[i % wisteriaClusterMats.length]);
    raceme.scale.set(0.92 + rng() * 0.22, scaleY, 0.92 + rng() * 0.22);
    pivot.add(raceme);

    // 交叉柔光渐变花穗光晕薄片（赋予通透仙气光晕）
    const glowH = len * scaleY * 1.06;
    const glowPlaneA = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.32, glowH)), wisteriaGlowMat);
    glowPlaneA.position.y = -glowH * 0.50;
    const glowPlaneB = glowPlaneA.clone();
    glowPlaneB.rotation.y = Math.PI * 0.5;
    pivot.add(glowPlaneA, glowPlaneB);

    // 花穗根部 2 片小巧羽状绿托叶，自然过渡至顶棚藤冠
    for (let lf = 0; lf < 2; lf++) {
      const leaf = new THREE.Mesh(wisteriaLeafletGeo, wisteriaLeafletMat);
      leaf.rotation.set(0.55 + lf * 0.15, lf * Math.PI + rng() * 0.6, 0.35);
      leaf.position.set(0, 0.04, 0);
      pivot.add(leaf);
    }

    wisteriaGroup.add(pivot);
    wisteriaClusters.push({ pivot, phase: rng() * Math.PI * 2, amp: 0.045 + rng() * 0.06 });
  }

  // 紫藤荫下的雪瓷旧痕刻石碑（程序化 CanvasTexture + 独立银蓝发光暗纹）
  const steleTex = createOldSteleTextures(THREE, tracker);
  const steleFrontMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTex.map,
    emissiveMap: steleTex.emissiveMap,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.08,
    roughness: 0.68,
    metalness: 0.08,
  }));
  const steleBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.34, 0.66)), stoneTrimMat);
  steleBase.position.set(0, 0.17, -0.15);
  const steleBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 1.72, 0.32)), porcelainMat);
  steleBody.position.set(0, 1.18, -0.15);
  steleBody.castShadow = true;
  const stelePlate = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.84, 1.56)), steleFrontMat);
  stelePlate.position.set(0, 1.18, 0.022);
  const steleLight = new THREE.PointLight(0x7dd3fc, 0.0, 5.5, 1.8);
  steleLight.position.set(0, 1.35, 0.65);
  // 旧痕刻石点亮时缓缓升腾的银蓝霜尘微粒
  const steleSparkCount = 28;
  const steleSparkPos = new Float32Array(steleSparkCount * 3);
  const steleSparkSeed = new Float32Array(steleSparkCount);
  for (let i = 0; i < steleSparkCount; i++) {
    steleSparkSeed[i] = rng();
    steleSparkPos[i * 3] = (rng() - 0.5) * 1.1;
    steleSparkPos[i * 3 + 1] = 0.4 + rng() * 1.7;
    steleSparkPos[i * 3 + 2] = 0.08 + rng() * 0.45;
  }
  const steleSparkGeo = tracker.geo(new THREE.BufferGeometry());
  steleSparkGeo.setAttribute('position', new THREE.BufferAttribute(steleSparkPos, 3));
  const steleSparkMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('crystal'),
    color: 0xbae6fd,
    size: 0.26,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const steleSparks = new THREE.Points(steleSparkGeo, steleSparkMat);
  wisteriaGroup.add(steleBase, steleBody, stelePlate, steleLight, steleSparks);

  // =========================================================================
  // PASS 2 · 哥特铁艺街灯、石灯笼、木长椅、四季花木与远景公爵府主宅剪影
  // =========================================================================
  // 前景双铁艺路灯外移避让（左外移 2.7m 至 -5.6 绝不切割爱丽丝，右外移 4.2m 至 10.6 绝不切割玫瑰花亭！）
  const lampSpecs = [
    { x: -16.2, z: 3.05, dbl: true },
    { x: -8.2, z: -2.45, dbl: false },
    { x: -5.6, z: 3.05, dbl: true },
    { x: 10.6, z: 3.05, dbl: true },
    { x: 18.4, z: -2.35, dbl: false },
  ];
  lampSpecs.forEach((ls) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: ls.dbl ? 4.35 : 3.9,
      doubleHead: ls.dbl,
      color: 0xffcf7d,
      withLight: true,
    });
    lamp.group.position.set(ls.x, 0, ls.z);
    group.add(lamp.group);
    updatables.push((dt, el, env) => lamp.update(el, env));
  });

  // 4 盏雕花石灯笼点缀幽静角隅
  [[-12.6, -3.5], [-5.2, -3.4], [11.2, -3.6], [13.2, 3.4]].forEach(([lx, lz]) => {
    const sl = H.createStoneLantern(tracker, { height: 1.55, color: 0xffd27d, withLight: false });
    sl.group.position.set(lx, 0, lz);
    group.add(sl.group);
    updatables.push((dt, el, env) => sl.update(el, env));
  });

  // 2 张雕花铸铁长椅面朝喷泉与风铃草圃
  [-2.6, 3.4].forEach((bx) => {
    const bench = H.createWoodenBench(tracker, { scale: 0.96 });
    bench.position.set(bx, 0, -2.55);
    group.add(bench);
  });

  // 11 棵四季花木（红枫、冰蓝霜枫、粉樱）层次错落环抱花园
  const treeSpecs = [
    { x: -21.2, z: -6.8, style: 'mapleRed', scale: 1.18, seed: 11 },
    { x: -15.4, z: -7.4, style: 'cherry', scale: 1.12, seed: 23 },
    { x: -9.8, z: -8.6, style: 'mapleBlue', scale: 1.25, seed: 37 },
    { x: -3.2, z: -9.2, style: 'cherry', scale: 1.18, seed: 41 },
    { x: 3.4, z: -9.0, style: 'mapleBlue', scale: 1.22, seed: 53 },
    { x: 11.8, z: -7.6, style: 'mapleRed', scale: 1.15, seed: 67 },
    { x: 19.6, z: -6.5, style: 'cherry', scale: 1.1, seed: 79 },
    { x: 24.4, z: -4.2, style: 'mapleBlue', scale: 1.28, seed: 83 },
    { x: -24.0, z: 4.8, style: 'mapleBlue', scale: 0.95, seed: 97 },
    { x: 17.6, z: 5.2, style: 'mapleRed', scale: 0.92, seed: 109 },
    { x: -16.8, z: 5.6, style: 'cherry', scale: 0.9, seed: 121 },
  ];
  treeSpecs.forEach((ts) => {
    const tr = H.createStylizedTree(tracker, ts);
    tr.group.position.set(ts.x, 0, ts.z);
    group.add(tr.group);
    updatables.push((dt, el, env) => tr.update(el, env));
  });

  // =========================================================================
  // V4 凡尔赛精雕 · 法式新古典贵族公爵主宅立面、东侧贵族石围墙锻铁栅栏与远景连绵山脊
  // =========================================================================
  const mansionBg = new THREE.Group();
  mansionBg.position.set(-10.5, 0, -13.5);
  {
    const mDummy = new THREE.Object3D();

    // 1. 重石勒脚基座 + 主宅雪瓷砌石墙体 + 中央前凸礼仪主翼（Avant-corps）
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.36, 1.56, 4.92)), stoneTrimMat);
    plinth.position.set(0, 0.78, 0);
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.52, 0.16, 5.06)), porcelainMat);
    plinthCap.position.set(0, 1.58, 0);
    const mainWing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.0, 9.0, 4.6)), manorWallMat);
    mainWing.position.set(0, 6.0, 0);
    mainWing.castShadow = true;
    mainWing.receiveShadow = true;

    const avantPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.32, 1.62, 0.66)), stoneTrimMat);
    avantPlinth.position.set(0, 0.81, 2.52);
    const avantCorps = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.04, 8.95, 0.56)), manorWallMat);
    avantCorps.position.set(0, 6.02, 2.48);
    mansionBg.add(plinth, plinthCap, mainWing, avantPlinth, avantCorps);

    // 2. 四道转角交替石材隅石（Quoins，InstancedMesh 批量渲染 64 枚错落长短切石）
    const quoinGeo = tracker.geo(new THREE.BoxGeometry(1, 0.44, 0.22));
    const quoinCols = [
      { x: -12.0, z: 2.32, sign: 1 },
      { x: 12.0, z: 2.32, sign: -1 },
      { x: -4.02, z: 2.74, sign: 1 },
      { x: 4.02, z: 2.74, sign: -1 },
    ];
    const quoinRows = 16;
    const quoinInst = new THREE.InstancedMesh(quoinGeo, stoneTrimMat, quoinCols.length * quoinRows);
    let qIdx = 0;
    quoinCols.forEach((qc) => {
      for (let r = 0; r < quoinRows; r++) {
        const wq = r % 2 === 0 ? 0.76 : 0.46;
        mDummy.position.set(qc.x + qc.sign * (wq * 0.5 - 0.06), 1.88 + r * 0.52, qc.z);
        mDummy.rotation.set(0, 0, 0);
        mDummy.scale.set(wq, 1, 1);
        mDummy.updateMatrix();
        quoinInst.setMatrixAt(qIdx++, mDummy.matrix);
      }
    });
    quoinInst.instanceMatrix.needsUpdate = true;
    mansionBg.add(quoinInst);

    // 3. 二层古典腰线（Stringcourse）与鎏金细嵌线
    const beltLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.48, 0.14, 4.92)), stoneTrimMat);
    beltLower.position.set(0, 4.96, 0.04);
    const beltMain = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.66, 0.24, 5.06)), porcelainMat);
    beltMain.position.set(0, 5.14, 0.04);
    const beltGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.72, 0.06, 0.08)), goldMat);
    beltGold.position.set(0, 5.26, 2.57);
    const avantBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.46, 0.28, 0.68)), porcelainMat);
    avantBelt.position.set(0, 5.12, 2.58);
    const avantBeltGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.52, 0.06, 0.08)), goldMat);
    avantBeltGold.position.set(0, 5.26, 2.94);
    mansionBg.add(beltLower, beltMain, beltGold, avantBelt, avantBeltGold);

    // 4. 古典雪瓷壁柱（Avant-corps 4 根双层巨柱式壁柱 + 侧翼 6 根分间壁柱）
    const pilasterSpecs = [
      { x: -3.68, z: 2.78, w: 0.44, colossal: true },
      { x: -1.24, z: 2.78, w: 0.44, colossal: true },
      { x: 1.24, z: 2.78, w: 0.44, colossal: true },
      { x: 3.68, z: 2.78, w: 0.44, colossal: true },
      { x: -6.12, z: 2.34, w: 0.34, colossal: false },
      { x: -8.58, z: 2.34, w: 0.34, colossal: false },
      { x: -11.05, z: 2.34, w: 0.34, colossal: false },
      { x: 6.12, z: 2.34, w: 0.34, colossal: false },
      { x: 8.58, z: 2.34, w: 0.34, colossal: false },
      { x: 11.05, z: 2.34, w: 0.34, colossal: false },
    ];
    pilasterSpecs.forEach((ps) => {
      const pBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ps.w + 0.16, 0.44, 0.24)), stoneTrimMat);
      pBase.position.set(ps.x, 1.84, ps.z);
      const pShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ps.w, 8.05, 0.18)), porcelainMat);
      pShaft.position.set(ps.x, 5.95, ps.z);
      const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ps.w + 0.22, 0.34, 0.26)), stoneTrimMat);
      pCap.position.set(ps.x, 9.96, ps.z);
      const pNeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ps.w + 0.12, 0.06, 0.22)), goldMat);
      pNeck.position.set(ps.x, 9.76, ps.z);
      mansionBg.add(pBase, pShaft, pCap, pNeck);
    });

    // 5. 顶层三段古典檐部与齿饰檐口（Entablature + 46 枚立体石齿饰）
    const architrave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.55, 0.22, 5.02)), stoneTrimMat);
    architrave.position.set(0, 10.18, 0.04);
    const frieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(24.42, 0.30, 4.94)), porcelainMat);
    frieze.position.set(0, 10.42, 0.04);
    const cornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(25.10, 0.28, 5.56)), porcelainMat);
    cornice.position.set(0, 10.74, 0.12);
    const corniceGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(25.16, 0.06, 0.08)), goldMat);
    corniceGold.position.set(0, 10.88, 2.90);
    const avantCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.78, 0.34, 0.88)), porcelainMat);
    avantCornice.position.set(0, 10.74, 2.86);
    mansionBg.add(architrave, frieze, cornice, corniceGold, avantCornice);

    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.22));
    const dentilCount = 46;
    const dentilInst = new THREE.InstancedMesh(dentilGeo, stoneTrimMat, dentilCount);
    for (let d = 0; d < dentilCount; d++) {
      const dx = -11.95 + (d / (dentilCount - 1)) * 23.9;
      const dz = Math.abs(dx) <= 4.18 ? 3.12 : 2.74;
      mDummy.position.set(dx, 10.55, dz);
      mDummy.rotation.set(0, 0, 0);
      mDummy.scale.setScalar(1);
      mDummy.updateMatrix();
      dentilInst.setMatrixAt(d, mDummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    mansionBg.add(dentilInst);

    // 6. 中央三角形古典山花（Pediment）配公爵家徽浮雕与山花宝瓶饰顶（Acroteria）
    const pedW = 4.42, pedH = 2.45;
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-pedW, 0);
    pedShape.lineTo(pedW, 0);
    pedShape.lineTo(0, pedH);
    pedShape.closePath();
    const pedGeo = tracker.geo(new THREE.ExtrudeGeometry(pedShape, {
      depth: 0.44, bevelEnabled: false,
    }));
    const pedTymp = new THREE.Mesh(pedGeo, manorWallMat);
    pedTymp.position.set(0, 10.86, 2.54);
    mansionBg.add(pedTymp);

    // 内凹山花鼓室与斜坡山花挑檐
    const innerPedShape = new THREE.Shape();
    innerPedShape.moveTo(-pedW + 0.58, 0.16);
    innerPedShape.lineTo(pedW - 0.58, 0.16);
    innerPedShape.lineTo(0, pedH - 0.38);
    innerPedShape.closePath();
    const innerPed = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(innerPedShape, { depth: 0.08, bevelEnabled: false })),
      stoneTrimMat
    );
    innerPed.position.set(0, 10.86, 2.94);
    mansionBg.add(innerPed);

    const slopeLen = Math.hypot(pedW + 0.28, pedH + 0.16);
    const slopeAng = Math.atan2(pedH + 0.16, pedW + 0.28);
    [-1, 1].forEach((dir) => {
      const rake = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen, 0.28, 0.72)), porcelainMat);
      rake.position.set(dir * (pedW + 0.12) * 0.5, 10.86 + (pedH + 0.14) * 0.5, 2.92);
      rake.rotation.z = -dir * slopeAng;
      const rakeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen, 0.06, 0.10)), goldMat);
      rakeGold.position.set(dir * (pedW + 0.12) * 0.5, 10.86 + (pedH + 0.14) * 0.5 + 0.15, 3.24);
      rakeGold.rotation.z = -dir * slopeAng;
      mansionBg.add(rake, rakeGold);
      // 斜檐齿饰
      for (let k = 1; k <= 7; k++) {
        const frac = k / 8;
        const rd = new THREE.Mesh(dentilGeo, stoneTrimMat);
        rd.position.set(dir * (pedW * (1 - frac)), 10.82 + pedH * frac - 0.14, 3.12);
        rd.rotation.z = -dir * slopeAng;
        mansionBg.add(rd);
      }
    });

    // 公爵家徽浮雕（维斯特利亚盾徽 + 鎏金月桂花环 + 卷草飘带 + 3D 公爵金冠）
    const crestGroup = new THREE.Group();
    crestGroup.position.set(0, 11.78, 3.08);
    const crestBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.68, 0.68, 0.10, 24)), goldMat);
    crestBack.rotation.x = Math.PI * 0.5;
    const crestFace = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.58, 24)), shieldMat);
    crestFace.position.z = 0.06;
    const crestWreath = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.72, 0.075, 10, 24)), goldMat);
    crestWreath.position.z = 0.05;
    // 顶部公爵五珠金冠
    const crownBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.14, 0.14)), goldMat);
    crownBand.position.set(0, 0.80, 0.06);
    crestGroup.add(crestBack, crestFace, crestWreath, crownBand);
    for (let p = -2; p <= 2; p++) {
      const pearl = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.058, 8, 8)), goldMat);
      pearl.position.set(p * 0.13, 0.94 + (p === 0 ? 0.05 : 0), 0.07);
      crestGroup.add(pearl);
    }
    // 两侧对称鎏金卷草花彩飘带
    [-1, 1].forEach((dir) => {
      const swagCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.72, 0.08, 0.06),
        new THREE.Vector3(dir * 1.35, -0.22, 0.08),
        new THREE.Vector3(dir * 2.15, -0.14, 0.05),
        new THREE.Vector3(dir * 2.65, -0.36, 0.03),
      ]);
      crestGroup.add(new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(swagCurve, 14, 0.055, 6, false)),
        goldMat
      ));
    });
    mansionBg.add(crestGroup);

    // 山花三枚古典宝瓶饰顶（Acroteria）
    const acroUrnGeo = createClassicalUrnGeo(THREE, tracker, 0.72, 0.22, false, 12);
    [[0, 10.86 + pedH + 0.12], [-pedW - 0.12, 10.94], [pedW + 0.12, 10.94]].forEach(([ax, ay]) => {
      const aUrn = new THREE.Mesh(acroUrnGeo, porcelainMat);
      aUrn.position.set(ax, ay, 2.94);
      mansionBg.add(aUrn);
    });

    // 7. 立面 9 扇深凹 3D 石套窗（二层主窗含窗棂、敞开百叶窗、锻铁小阳台、牛腿窗台 + 底层 9 扇拱窗）
    const corbelGeo = createCorbelBracketGeo(THREE, tracker, 0.16, 0.38, 0.34);
    const balPicketGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.66, 6));
    const shutterLouverGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.035, 0.05));
    const mBalPicketTransforms = [];
    const mLouverTransforms = [];

    for (let i = -4; i <= 4; i++) {
      const wx = i * 2.45;
      const isAvant = Math.abs(i) <= 1;
      const wz = isAvant ? 2.76 : 2.30;

      // === 二层豪华深凹 3D 石套窗 (y = 7.48) ===
      const wy = 7.48;
      const winGrp = new THREE.Group();
      winGrp.position.set(wx, wy, wz);

      // 深凹窗龛暗框（真实 0.26m 进深 + 暖光玻璃）
      const recessBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 2.52, 0.24)), recessDarkMat);
      recessBox.position.z = -0.04;
      const glass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.18, 2.36)), warmGlassMat);
      glass.position.z = 0.085;
      winGrp.add(recessBox, glass);

      // 精细雪瓷法式十字窗棂（2×3 窗格）
      const mullV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 2.38, 0.07)), porcelainMat);
      mullV.position.z = 0.11;
      winGrp.add(mullV);
      [-0.56, 0.24, 0.88].forEach((ty) => {
        const trans = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.055, 0.07)), porcelainMat);
        trans.position.set(0, ty, 0.11);
        winGrp.add(trans);
      });

      // 3D 石套窗侧框 + 过梁 + 交替三角/拱形挑檐窗楣与拱心石
      [-0.72, 0.72].forEach((sx) => {
        const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 2.66, 0.28)), porcelainMat);
        jamb.position.set(sx, 0, 0.12);
        winGrp.add(jamb);
      });
      const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.22, 0.34)), stoneTrimMat);
      lintel.position.set(0, 1.38, 0.16);
      const keystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.34, 0.38)), porcelainMat);
      keystone.position.set(0, 1.42, 0.19);
      winGrp.add(lintel, keystone);

      if (Math.abs(i) % 2 === 1 || i === 0) {
        // 小型古典三角窗山花帽
        const hoodW = 0.94, hoodH = 0.44;
        const hSh = new THREE.Shape();
        hSh.moveTo(-hoodW, 0); hSh.lineTo(hoodW, 0); hSh.lineTo(0, hoodH); hSh.closePath();
        const hood = new THREE.Mesh(
          tracker.geo(new THREE.ExtrudeGeometry(hSh, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 })),
          porcelainMat
        );
        hood.position.set(0, 1.49, 0.02);
        winGrp.add(hood);
      } else {
        // 古典挑檐弧形窗楣
        const hoodCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.90, 0.16, 0.42)), porcelainMat);
        hoodCornice.position.set(0, 1.56, 0.20);
        const hoodArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.08, 8, 16, Math.PI)), stoneTrimMat);
        hoodArch.position.set(0, 1.44, 0.22);
        hoodArch.scale.set(1.15, 0.55, 1);
        winGrp.add(hoodCornice, hoodArch);
      }

      // 两侧敞开法式皇家石板蓝百叶窗扉
      [-0.96, 0.96].forEach((shx) => {
        const shutter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 2.46, 0.08)), shutterMat);
        shutter.position.set(shx, 0, 0.14);
        shutter.rotation.y = shx < 0 ? 0.14 : -0.14;
        winGrp.add(shutter);
        for (let lv = 0; lv < 7; lv++) {
          mLouverTransforms.push({
            x: wx + shx,
            y: wy - 0.96 + lv * 0.32,
            z: wz + 0.18,
            ry: shx < 0 ? 0.14 : -0.14,
          });
        }
      });

      // 外挑石窗台 + 双枚雕塑 S 形窗台牛腿（Corbels）
      const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.16, 0.46)), porcelainMat);
      sill.position.set(0, -1.34, 0.22);
      winGrp.add(sill);
      [-0.64, 0.64].forEach((cx) => {
        const corbel = new THREE.Mesh(corbelGeo, stoneTrimMat);
        corbel.position.set(cx, -1.40, 0.04);
        winGrp.add(corbel);
      });

      // 窗前精密黑色锻铁小阳台护栏（上下横轨 + 侧臂 + 7 根细栏杆 + 中央鎏金椭圆徽饰）
      const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.055, 0.055)), ironMat);
      railTop.position.set(0, -0.58, 0.42);
      const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.05, 0.05)), ironMat);
      railBot.position.set(0, -1.22, 0.42);
      const goldEmblem = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.025, 8, 16)), goldMat);
      goldEmblem.scale.set(1.25, 0.88, 1);
      goldEmblem.position.set(0, -0.90, 0.43);
      [-0.75, 0.75].forEach((rx) => {
        const sideT = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.05, 0.34)), ironMat);
        sideT.position.set(rx, -0.58, 0.26);
        const sideB = sideT.clone(); sideB.position.y = -1.22;
        winGrp.add(sideT, sideB);
      });
      for (let bp = -3; bp <= 3; bp++) {
        mBalPicketTransforms.push({ x: wx + bp * 0.22, y: wy - 0.90, z: wz + 0.42 });
      }
      winGrp.add(railTop, railBot, goldEmblem);
      mansionBg.add(winGrp);

      // === 底层配套深凹石套拱窗 (y = 3.12) ===
      const gWin = new THREE.Group();
      gWin.position.set(wx, 3.12, wz);
      const gRec = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 1.92, 0.22)), recessDarkMat);
      gRec.position.z = -0.02;
      const gGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.10, 1.76)), warmGlassMat);
      gGlass.position.z = 0.095;
      const gArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.62, 0.11, 8, 16, Math.PI)), stoneTrimMat);
      gArch.position.set(0, 0.82, 0.14);
      const gSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.54, 0.14, 0.34)), porcelainMat);
      gSill.position.set(0, -0.98, 0.16);
      const gMull = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 1.76, 0.06)), porcelainMat);
      gMull.position.z = 0.12;
      gWin.add(gRec, gGlass, gArch, gSill, gMull);
      mansionBg.add(gWin);
    }

    // 实例化全部阳台锻铁竖栏与百叶条
    const mBalInst = new THREE.InstancedMesh(balPicketGeo, ironMat, mBalPicketTransforms.length);
    mBalPicketTransforms.forEach((p, idx) => {
      mDummy.position.set(p.x, p.y, p.z);
      mDummy.rotation.set(0, 0, 0);
      mDummy.scale.setScalar(1);
      mDummy.updateMatrix();
      mBalInst.setMatrixAt(idx, mDummy.matrix);
    });
    mBalInst.instanceMatrix.needsUpdate = true;

    const mLouverInst = new THREE.InstancedMesh(shutterLouverGeo, shutterMat, mLouverTransforms.length);
    mLouverTransforms.forEach((lv, idx) => {
      mDummy.position.set(lv.x, lv.y, lv.z);
      mDummy.rotation.set(0.32, lv.ry, 0);
      mDummy.scale.setScalar(1);
      mDummy.updateMatrix();
      mLouverInst.setMatrixAt(idx, mDummy.matrix);
    });
    mLouverInst.instanceMatrix.needsUpdate = true;
    mansionBg.add(mBalInst, mLouverInst);

    // 8. 法式双折坡曼萨德石板瓦屋顶（配 6 扇老虎窗、屋脊铁艺鎏金栏杆与 4 座高耸雕花烟囱）
    const mansardGeo = createMansardRoofGeo(THREE, tracker, 24.7, 5.3, 23.3, 4.15, 22.0, 3.1, 1.55, 3.25);
    const mainRoof = new THREE.Mesh(mansardGeo, roofMat);
    mainRoof.position.set(0, 10.86, 0);
    mainRoof.castShadow = true;
    mansionBg.add(mainRoof);

    // 屋脊鎏金装饰压边与黑色锻铁屋脊栏杆（Roof Cresting）
    const crestDeckY = 14.12;
    const ridgeTopRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(22.1, 0.08, 0.08)), ironMat);
    ridgeTopRail.position.set(0, crestDeckY + 0.56, 1.52);
    const ridgeBotRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(22.1, 0.10, 0.14)), stoneTrimMat);
    ridgeBotRail.position.set(0, crestDeckY + 0.05, 1.52);
    const ridgeGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(22.2, 0.05, 0.10)), goldMat);
    ridgeGoldTrim.position.set(0, crestDeckY + 0.62, 1.52);
    mansionBg.add(ridgeTopRail, ridgeBotRail, ridgeGoldTrim);

    const crestPicketGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 5));
    const crestTipGeo = tracker.geo(new THREE.ConeGeometry(0.045, 0.14, 4));
    const crestCount = 38;
    const crestPicketInst = new THREE.InstancedMesh(crestPicketGeo, ironMat, crestCount);
    const crestTipInst = new THREE.InstancedMesh(crestTipGeo, goldMat, crestCount);
    for (let c = 0; c < crestCount; c++) {
      const cx = -10.85 + (c / (crestCount - 1)) * 21.7;
      mDummy.position.set(cx, crestDeckY + 0.30, 1.52);
      mDummy.rotation.set(0, 0, 0);
      mDummy.scale.setScalar(1);
      mDummy.updateMatrix();
      crestPicketInst.setMatrixAt(c, mDummy.matrix);
      mDummy.position.set(cx, crestDeckY + 0.68, 1.52);
      mDummy.updateMatrix();
      crestTipInst.setMatrixAt(c, mDummy.matrix);
    }
    crestPicketInst.instanceMatrix.needsUpdate = true;
    crestTipInst.instanceMatrix.needsUpdate = true;
    mansionBg.add(crestPicketInst, crestTipInst);

    // 6 扇法式曼萨德老虎窗（Dormer Windows，对称拱卫中央山花）
    [-9.65, -7.25, -5.05, 5.05, 7.25, 9.65].forEach((dx) => {
      const dormer = new THREE.Group();
      dormer.position.set(dx, 12.18, 2.28);
      const dBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 1.54, 1.25)), porcelainMat);
      dBody.position.z = -0.35;
      const dGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.76, 1.12)), warmGlassMat);
      dGlass.position.set(0, -0.02, 0.29);
      const dMullV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 1.12, 0.05)), porcelainMat);
      dMullV.position.set(0, -0.02, 0.31);
      const dMullH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.05, 0.05)), porcelainMat);
      dMullH.position.set(0, 0.08, 0.31);
      const dArchCap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.11, 8, 16, Math.PI)), stoneTrimMat);
      dArchCap.position.set(0, 0.68, 0.26);
      const dRoof = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.58, 0.62, 1.32, 12, 1, false, 0, Math.PI)), roofMat);
      dRoof.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.5);
      dRoof.position.set(0, 0.72, -0.34);
      const dFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.06, 0.34, 6)), goldMat);
      dFinial.position.set(0, 1.44, 0.26);
      dormer.add(dBody, dGlass, dMullV, dMullH, dArchCap, dRoof, dFinial);
      mansionBg.add(dormer);
    });

    // 4 座高耸雕花石砌烟囱（配双层压线冠帽与赤陶风帽）
    [-8.6, -4.65, 4.65, 8.6].forEach((cx) => {
      const chim = new THREE.Group();
      chim.position.set(cx, 13.85, -0.25);
      const stack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 3.05, 0.86)), manorWallMat);
      stack.position.y = 1.52;
      const panel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 2.05, 0.90)), stoneTrimMat);
      panel.position.y = 1.45;
      const band1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.30, 0.18, 1.04)), porcelainMat);
      band1.position.y = 2.65;
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.24, 1.14)), stoneTrimMat);
      cap.position.y = 3.08;
      chim.add(stack, panel, band1, cap);
      [-0.32, 0, 0.32].forEach((px) => {
        const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 0.48, 8)), terracottaMat);
        pot.position.set(px, 3.42, 0);
        chim.add(pot);
      });
      mansionBg.add(chim);
    });

    // 9. 左右升级版法式角楼圆塔（LatheGeometry 微弧钟形曼萨德尖顶 + 石套拱窗 + 鎏金尖饰）
    const turretSpirePts = [
      new THREE.Vector2(2.46, 0.0),
      new THREE.Vector2(2.38, 0.35),
      new THREE.Vector2(1.96, 1.45),
      new THREE.Vector2(1.42, 2.95),
      new THREE.Vector2(0.86, 4.55),
      new THREE.Vector2(0.36, 6.05),
      new THREE.Vector2(0.06, 7.15),
    ];
    const turretSpireGeo = tracker.geo(new THREE.LatheGeometry(turretSpirePts, 20));
    [-12.15, 12.15].forEach((tx) => {
      const tGrp = new THREE.Group();
      tGrp.position.set(tx, 0, 0.55);
      const tBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.32, 2.48, 1.68, 20)), stoneTrimMat);
      tBase.position.y = 0.84;
      const tShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.10, 2.18, 9.2, 20)), manorWallMat);
      tShaft.position.y = 6.2;
      const tBelt = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.20, 0.14, 8, 24)), porcelainMat);
      tBelt.rotation.x = Math.PI * 0.5;
      tBelt.position.y = 5.14;
      const tCornice = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.44, 2.16, 0.52, 20)), porcelainMat);
      tCornice.position.y = 10.82;
      const tSpire = new THREE.Mesh(turretSpireGeo, roofMat);
      tSpire.position.y = 11.02;
      const tFinialRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.08, 1.65, 8)), goldMat);
      tFinialRod.position.y = 18.85;
      const tFinialOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.24, 12, 10)), goldMat);
      tFinialOrb.position.y = 18.25;
      // 塔身二层与顶层深凹暖光高窗
      [3.15, 7.50].forEach((ty) => {
        const twGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.92, 1.95)), warmGlassMat);
        twGlass.position.set(0, ty, 2.16);
        const twFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 2.16, 0.22)), porcelainMat);
        twFrame.position.set(0, ty, 2.04);
        const twHood = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.56, 0.09, 8, 14, Math.PI)), stoneTrimMat);
        twHood.position.set(0, ty + 0.96, 2.14);
        tGrp.add(twFrame, twGlass, twHood);
      });
      // 塔顶精致小老虎窗
      const tdWin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 1.08, 0.85)), porcelainMat);
      tdWin.position.set(0, 12.15, 1.82);
      const tdGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.52, 0.78)), warmGlassMat);
      tdGlass.position.set(0, 12.15, 2.26);
      tGrp.add(tBase, tShaft, tBelt, tCornice, tSpire, tFinialRod, tFinialOrb, tdWin, tdGlass);
      mansionBg.add(tGrp);
    });
  }
  group.add(mansionBg);

  // =========================================================================
  // V4 凡尔赛精雕 · 东侧贵族雪瓷石围墙与镀金矛头锻铁栅栏（z = -11.2）
  // =========================================================================
  const eastWallGroup = new THREE.Group();
  eastWallGroup.position.set(0, 0, -11.2);
  {
    const eastWallTex = cloneTiledTex(tracker, worldTex.stoneWall('porcelain'), 9, 0.72);
    const eastWallNorm = cloneTiledTex(tracker, eastWallTex?.userData?.normalMap || worldTex?.normals?.ashlar, 9, 0.72);
    const eastWallRough = cloneTiledTex(tracker, eastWallTex?.userData?.roughnessMap || worldTex?.roughness?.ashlar, 9, 0.72);
    const eastWallStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf1fa,
      map: eastWallTex,
      normalMap: eastWallNorm,
      normalScale: new THREE.Vector2(0.72, 0.72),
      roughnessMap: eastWallRough,
      roughness: 0.56,
      metalness: 0.05,
    }));

    const wallStartX = 2.1;
    const bayStep = 3.3;
    const bayCount = 7;
    const wallEndX = wallStartX + bayStep * bayCount; // 25.2
    const wallLen = wallEndX - wallStartX + 0.6;
    const wallMidX = (wallStartX + wallEndX) * 0.5;

    // 1. 分层石基座（重石踢脚 + 砌石主墙 + 连续倒角石压顶 Coping Stone）
    const wallPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallLen + 0.2, 0.30, 0.76)), stoneTrimMat);
    wallPlinth.position.set(wallMidX, 0.15, 0);
    wallPlinth.receiveShadow = true;
    const wallBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallLen, 0.96, 0.56)), eastWallStoneMat);
    wallBase.position.set(wallMidX, 0.78, 0);
    wallBase.castShadow = true;
    wallBase.receiveShadow = true;
    const wallCoping = new THREE.Mesh(
      createChamferedKerbGeo(THREE, tracker, wallLen + 0.16, 0.22, 0.72),
      porcelainMat
    );
    wallCoping.rotation.y = Math.PI * 0.5;
    wallCoping.position.set(wallMidX, 1.25, 0);
    wallCoping.castShadow = true;
    eastWallGroup.add(wallPlinth, wallBase, wallCoping);

    // 2. 8 座带雕花顶盖与 LatheGeometry 古典石瓮的贵族方柱墩
    const pierUrnGeo = createClassicalUrnGeo(THREE, tracker, 0.88, 0.28, false, 16);
    for (let p = 0; p <= bayCount; p++) {
      const px = wallStartX + p * bayStep;
      const pPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.38, 0.96)), stoneTrimMat);
      pPlinth.position.set(px, 0.19, 0);
      const pShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 2.38, 0.74)), eastWallStoneMat);
      pShaft.position.set(px, 1.54, 0);
      pShaft.castShadow = true;
      const pInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 1.72, 0.78)), porcelainMat);
      pInset.position.set(px, 1.56, 0);
      const pCap1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.16, 0.98)), stoneTrimMat);
      pCap1.position.set(px, 2.81, 0);
      const pCap2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.14, 0.84)), porcelainMat);
      pCap2.position.set(px, 2.95, 0);
      const urn = new THREE.Mesh(pierUrnGeo, porcelainMat);
      urn.position.set(px, 3.01, 0);
      urn.castShadow = true;
      const urnRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.024, 8, 16)), goldMat);
      urnRing.rotation.x = Math.PI * 0.5;
      urnRing.position.set(px, 3.68, 0);
      eastWallGroup.add(pPlinth, pShaft, pInset, pCap1, pCap2, urn, urnRing);
    }

    // 3. 7 跨精密黑色镀金矛头锻铁栅栏（上下横轨 + 双层顶饰轨 + 密集竖栏 + 镀金鸢尾矛头 + 卷草环与中央徽饰）
    const picketsPerBay = 11;
    const ringsPerBay = 10;
    const picketGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.026, 1.0, 6));
    const spearGeo = createFleurSpearheadGeo(THREE, tracker);
    const friezeRingGeo = tracker.geo(new THREE.TorusGeometry(0.115, 0.020, 6, 14));
    const picketInst = new THREE.InstancedMesh(picketGeo, ironMat, bayCount * picketsPerBay);
    const spearInst = new THREE.InstancedMesh(spearGeo, goldMat, bayCount * picketsPerBay);
    const ringInst = new THREE.InstancedMesh(friezeRingGeo, ironMat, bayCount * ringsPerBay);
    const eDummy = new THREE.Object3D();

    // 共享的拱形上横轨与对称双卷草装饰曲线几何
    const clearW = bayStep - 0.74; // 2.56m
    const archRailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-clearW * 0.5, 3.10, 0),
      new THREE.Vector3(-clearW * 0.25, 3.24, 0),
      new THREE.Vector3(0, 3.30, 0),
      new THREE.Vector3(clearW * 0.25, 3.24, 0),
      new THREE.Vector3(clearW * 0.5, 3.10, 0),
    ]);
    const archRailGeo = tracker.geo(new THREE.TubeGeometry(archRailCurve, 16, 0.036, 6, false));
    const scrollCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, 2.18, 0),
      new THREE.Vector3(-0.46, 2.48, 0),
      new THREE.Vector3(-0.74, 2.26, 0),
      new THREE.Vector3(-0.56, 1.94, 0),
      new THREE.Vector3(-0.26, 2.04, 0),
    ]);
    const scrollGeoL = tracker.geo(new THREE.TubeGeometry(scrollCurveL, 14, 0.022, 5, false));
    const scrollCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, 2.18, 0),
      new THREE.Vector3(0.46, 2.48, 0),
      new THREE.Vector3(0.74, 2.26, 0),
      new THREE.Vector3(0.56, 1.94, 0),
      new THREE.Vector3(0.26, 2.04, 0),
    ]);
    const scrollGeoR = tracker.geo(new THREE.TubeGeometry(scrollCurveR, 14, 0.022, 5, false));

    let pkIdx = 0;
    let rgIdx = 0;
    for (let b = 0; b < bayCount; b++) {
      const bx = wallStartX + (b + 0.5) * bayStep;
      // 围墙基座正面凹框石浮雕板
      const wallRecPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(clearW - 0.34, 0.54, 0.05)), porcelainMat);
      wallRecPanel.position.set(bx, 0.78, 0.29);
      eastWallGroup.add(wallRecPanel);

      // 下横轨 + 双层上横饰轨 + 优雅微拱顶眉梁
      const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(clearW + 0.06, 0.075, 0.065)), ironMat);
      botRail.position.set(bx, 1.62, 0);
      const midRail1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(clearW + 0.06, 0.065, 0.06)), ironMat);
      midRail1.position.set(bx, 2.82, 0);
      const midRail2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(clearW + 0.06, 0.065, 0.06)), ironMat);
      midRail2.position.set(bx, 3.08, 0);
      const archRail = new THREE.Mesh(archRailGeo, ironMat);
      archRail.position.set(bx, 0, 0);

      // 每跨中央双卷草锻铁花饰与鎏金菱星环徽
      const scL = new THREE.Mesh(scrollGeoL, ironMat);
      scL.position.x = bx;
      const scR = new THREE.Mesh(scrollGeoR, ironMat);
      scR.position.x = bx;
      const centerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.024, 8, 16)), goldMat);
      centerRing.position.set(bx, 2.22, 0);
      const centerDiamond = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), goldMat);
      centerDiamond.scale.set(0.85, 1.35, 0.45);
      centerDiamond.position.set(bx, 2.22, 0);
      eastWallGroup.add(botRail, midRail1, midRail2, archRail, scL, scR, centerRing, centerDiamond);

      // 11 根密集竖栏 + 11 枚镀金鸢尾矛头尖饰（随微拱曲线优雅起伏）
      for (let k = 0; k < picketsPerBay; k++) {
        const t = (k + 0.5) / picketsPerBay;
        const px = bx - clearW * 0.5 + t * clearW;
        const archLift = Math.sin(t * Math.PI) * 0.22;
        const topY = 3.12 + archLift;
        const barH = topY - 1.46;
        eDummy.position.set(px, 1.46 + barH * 0.5, 0);
        eDummy.rotation.set(0, 0, 0);
        eDummy.scale.set(1, barH, 1);
        eDummy.updateMatrix();
        picketInst.setMatrixAt(pkIdx, eDummy.matrix);

        eDummy.position.set(px, topY, 0);
        eDummy.scale.setScalar(1);
        eDummy.updateMatrix();
        spearInst.setMatrixAt(pkIdx, eDummy.matrix);
        pkIdx++;
      }

      // 上双轨间 10 枚锻铁卷草装饰圆环
      for (let r = 0; r < ringsPerBay; r++) {
        const rx = bx - clearW * 0.5 + ((r + 0.5) / ringsPerBay) * clearW;
        eDummy.position.set(rx, 2.95, 0);
        eDummy.rotation.set(0, 0, 0);
        eDummy.scale.setScalar(1);
        eDummy.updateMatrix();
        ringInst.setMatrixAt(rgIdx++, eDummy.matrix);
      }
    }
    picketInst.instanceMatrix.needsUpdate = true;
    spearInst.instanceMatrix.needsUpdate = true;
    ringInst.instanceMatrix.needsUpdate = true;
    eastWallGroup.add(picketInst, spearInst, ringInst);
  }
  group.add(eastWallGroup);

  // =========================================================================
  // V4 凡尔赛精雕 · 流畅起伏远山丘陵山脊轮廓（全面挂载安全 PBR 法线与粗糙度，告别低模圆锥）
  // =========================================================================
  const ridgeNorm = cloneTiledTex(tracker, worldTex?.normals?.ashlar || worldTex?.normals?.plaster, 10, 2);
  const ridgeRough = cloneTiledTex(tracker, worldTex?.roughness?.ashlar || worldTex?.roughness?.plaster, 10, 2);
  const nearHillMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    normalMap: ridgeNorm,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: ridgeRough,
    roughness: 0.92,
    metalness: 0.02,
  }));
  const farMountainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    normalMap: ridgeNorm,
    normalScale: new THREE.Vector2(0.30, 0.30),
    roughnessMap: ridgeRough,
    roughness: 0.94,
    metalness: 0.02,
  }));

  // 中远景庄园缓丘林坡山脊（z = -29.8，左右轻盈起势、中景优雅低伏以衬托主宅与远景晴空）
  const nearHillRidge = new THREE.Mesh(
    createRollingRidgeGeo(THREE, tracker, {
      width: 118,
      depth: 14,
      segX: 96,
      segZ: 12,
      maxHeight: 5.8,
      seed: 17,
      peaks: [
        { x: -34, amp: 4.4, sigma: 11.5 },
        { x: -16, amp: 2.2, sigma: 9.0 },
        { x: 18, amp: 2.6, sigma: 9.5 },
        { x: 35, amp: 4.8, sigma: 12.0 },
      ],
      baseColor: 0x36595b,
      midColor: 0x4c747a,
      ridgeColor: 0x7da2a8,
    }),
    nearHillMat
  );
  nearHillRidge.position.set(2, 0, -29.6);

  // 远景青黛连绵远山山脊（z = -35.8，绵延开阔的欧陆山脉剪影与雾蓝山岚层次）
  const farMountainRidge = new THREE.Mesh(
    createRollingRidgeGeo(THREE, tracker, {
      width: 136,
      depth: 18,
      segX: 108,
      segZ: 14,
      maxHeight: 8.6,
      seed: 43,
      peaks: [
        { x: -42, amp: 6.4, sigma: 13.0 },
        { x: -24, amp: 5.2, sigma: 10.5 },
        { x: -4, amp: 2.4, sigma: 11.0 },
        { x: 16, amp: 4.6, sigma: 11.5 },
        { x: 38, amp: 7.2, sigma: 14.0 },
      ],
      baseColor: 0x43608a,
      midColor: 0x6282b0,
      ridgeColor: 0xa5c0e0,
    }),
    farMountainMat
  );
  farMountainRidge.position.set(2, 0, -35.6);
  group.add(nearHillRidge, farMountainRidge);

  // =========================================================================
  // PASS 3 + 4 · 创意亮点 2：翠青螺旋风带 GLSL Shader + 96 枚飞舞花瓣 InstancedMesh
  // =========================================================================
  const windRibbonMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += sin(p.x * 0.55 - uTime * 5.2) * 0.28;
        p.z += cos(p.x * 0.42 - uTime * 4.4) * 0.35;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float head = uProgress * 1.35 - 0.15;
        float dist = vUv.x - head;
        float packet = exp(-dist * dist * 16.0);
        float ribbons = 0.55 + 0.45 * sin(vUv.y * 18.84 + vUv.x * 16.0 - uTime * 9.0);
        float edge = sin(vUv.y * 3.14159);
        vec3 col = mix(vec3(0.22, 0.92, 0.72), vec3(0.75, 0.96, 1.0), ribbons * 0.65);
        float alpha = packet * ribbons * edge * uOpacity;
        gl_FragColor = vec4(col * 1.2, clamp(alpha, 0.0, 0.92));
      }
    `,
  }));

  const windWaveGroup = new THREE.Group();
  windWaveGroup.visible = false;
  group.add(windWaveGroup);

  [-1.2, 0.2, 1.5].forEach((zOff, idx) => {
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const x = -13 + t * 26;
      const y = 1.15 + Math.sin(t * Math.PI * 3 + idx) * 0.55 + idx * 0.35;
      const z = zOff + Math.cos(t * Math.PI * 2 + idx) * 1.1;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 48, 0.19 - idx * 0.03, 8, false)), windRibbonMat);
    windWaveGroup.add(tube);
  });

  // 96 枚盘旋飞舞的 3D 蓝风铃草与绯红玫瑰花瓣 InstancedMesh
  const swirlCount = 96;
  const swirlGeo = tracker.geo(new THREE.PlaneGeometry(0.22, 0.18));
  const swirlMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.92,
  }));
  const swirlInst = new THREE.InstancedMesh(swirlGeo, swirlMat, swirlCount);
  const swirlData = [];
  const tmpColor = new THREE.Color();
  for (let i = 0; i < swirlCount; i++) {
    const isBell = i % 3 !== 0;
    tmpColor.setHex(isBell ? (i % 2 === 0 ? 0x93c5fd : 0xbae6fd) : 0xf43f5e);
    swirlInst.setColorAt(i, tmpColor);
    swirlData.push({
      offset: rng() * 0.45,
      rad: 0.45 + rng() * 1.85,
      yBase: 0.65 + rng() * 2.4,
      zBase: -2.2 + rng() * 5.2,
      speed: 2.6 + rng() * 2.4,
      phase: rng() * Math.PI * 2,
    });
  }
  if (swirlInst.instanceColor) swirlInst.instanceColor.needsUpdate = true;
  windWaveGroup.add(swirlInst);

  // =========================================================================
  // PASS 1 + 4 · 构建权威 6 出口、4 项微交互 & NPC 爱丽丝
  // =========================================================================
  const portalOverrides = {
    hallway: { x: -20.8, z: 0.2, spawnX: -18.8, spawnZ: 0.6, color: 0x60a5fa, radius: 2.25 },
    parlor: { x: -17.4, z: -1.9, spawnX: -16.5, spawnZ: -0.6, color: 0xfbbf24, radius: 2.15 },
    dining: { x: -13.6, z: -2.1, spawnX: -13.2, spawnZ: -0.7, color: 0xfde68a, radius: 2.15 },
    chapel: { x: -6.8, z: -2.2, spawnX: -6.8, spawnZ: -0.6, color: 0x38bdf8, radius: 2.2 },
    training: { x: 15.6, z: -2.0, spawnX: 14.8, spawnZ: -0.6, color: 0x93c5fd, radius: 2.2 },
    town: { x: 20.8, z: 0.4, spawnX: 18.6, spawnZ: 0.7, color: 0xe8c776, radius: 2.3 },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker, group, meta, portalOverrides, SCENE_META.walkBounds
  );
  spawns.default = [0, 0.8];

  // 微交互状态机
  const state = {
    lotusTimer: 0,
    lotusDuration: 7.2,
    lotusCount: 0,
    lotusBurstRippleDone: false,
    windTimer: 0,
    windDuration: 6.4,
    windCount: 0,
    steleLit: false,
    steleVisited: false,
    gazeboWarmBoost: 0,
    teaCount: 0,
  };

  function addInteractMarker(x, z, color) {
    const fm = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false });
    fm.group.position.set(x, 0, z);
    group.add(fm.group);
    floorMarkers.push(fm);
  }

  const interactables = [
    {
      id: 'fountain_ice_lotus',
      label: '雪瓷喷泉 · 冰晶水舞',
      prompt: '按 [E] 轻触喷泉 · 施展「冰晶水舞」',
      x: 0,
      z: -1.6,
      radius: 2.5,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.lotusTimer = 0.001;
        state.lotusBurstRippleDone = false;
        state.lotusCount += 1;
        fountainWater.triggerRipple(0.5, 0.5);
        playSfx('crystal');
        playSfx('water');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.5, x: 0, y: 4.5, z: -4.2 });
        if (state.lotusCount === 1) {
          notify('水冰魔力自指尖涌入泉眼——水柱凝华作十八瓣冰雕巨莲凌空绽放，化作七彩折射虹雾漫洒庭院。「嗯，今早的魔力流转格外温顺呢。」', 4800);
        } else if (state.lotusCount === 2) {
          notify('冰莲再度腾空旋转，虹光在雪瓷水池上漾开双层涟漪。「若是贝蒂姐姐看见了，大概又要笑着说我把花园变成冰雕展厅了。」', 4600);
        } else {
          notify(`第 ${state.lotusCount} 次演绎「冰晶水舞」——莲瓣愈发澄澈通透，折射出宛若极光般的细碎彩芒。`, 4200);
        }
      },
    },
    {
      id: 'wind_bellflower_wave',
      label: '风铃草花圃 · 教爱丽丝风魔法',
      prompt: '按 [E] 唤起风铃草波浪 · 指导爱丽丝',
      x: -5.4,
      z: 0.8,
      radius: 2.3,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.windTimer = 0.001;
        state.windCount += 1;
        playSfx('wind');
        playSfx('magic');
        triggerAtmospherePulse({ color: 0x6ee7b7, intensity: 5.2, x: -4.2, y: 2.6, z: 0.0 });
        if (state.windCount === 1) {
          notify('翠青风丝携着风铃草与红玫瑰花瓣自西向东翻涌成浪！「呼吸放慢，爱丽丝——把风当成托起丝绸的手，花瓣才会乖乖跟着你起舞哦。」', 4800);
        } else {
          notify('又一道柔顺的翠青风浪掠过整片花海，爱丽丝眼睛亮晶晶地鼓起掌来。「做得很好，这一回连玫瑰刺都没有惊动呢。」', 4600);
        }
      },
    },
    {
      id: 'wisteria_old_stele',
      label: '紫藤架下 · 探查花园旧痕刻石',
      prompt: '按 [E] 拨开紫藤 · 端详花园旧痕刻石',
      x: -10.8,
      z: -1.8,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.steleLit = !state.steleLit;
        playSfx(state.steleLit ? 'chime' : 'paper');
        if (state.steleLit) {
          triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.0, x: -10.8, y: 1.6, z: -4.2 });
          if (!state.steleVisited) {
            state.steleVisited = true;
            notify('拂去青苔，石碑上的维斯特利亚旧冰纹泛起银蓝荧光——三道浅浅的童年身高刻痕旁刻着 B·S·A。「贝蒂、我与爱丽丝约定好，哪怕长大也要一起在花园喝红茶呢。」', 5000);
          } else {
            notify('旧痕石碑的银蓝微光在紫藤荫下静静呼吸，映出年幼时歪歪扭扭却无比认真的刻字。', 4200);
          }
        } else {
          notify('希尔维亚轻拂衣袖敛去石碑霜光，让这份属于三姐妹的小秘密继续藏在淡紫垂藤深处。', 3800);
        }
      },
    },
    {
      id: 'gazebo_tea_rest',
      label: '白石圆顶凉亭 · 小憩赏喷泉',
      prompt: '按 [E] 步入月季凉亭 · 品茶小憩',
      x: 8.6,
      z: -1.6,
      radius: 2.3,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        state.gazeboWarmBoost = 1.0;
        state.teaCount += 1;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0xffd58a, intensity: 4.2, x: 8.6, y: 3.4, z: -4.4 });
        if (latestTimeOfDay === 'night') {
          notify('凉亭琉璃灯柔和亮起，夜风裹着绯红月季幽香。轻抿一口温热伯爵茶：「万籁俱寂的花园……果然最适合悠闲发呆了。」', 4600);
        } else if (latestTimeOfDay === 'dusk') {
          notify('晚霞把雪瓷喷泉染成蜜金，青瓷茶杯袅袅升起白雾。「不用操心政务与魔导课的黄昏，才是贵族千金最奢侈的时光呀。」', 4600);
        } else {
          notify('晨露未晞，暖茶氤氲。坐在攀满月季的圆顶凉亭里远眺水光潋滟：「今天也按自己的步调，从容度过吧。」', 4600);
        }
      },
    },
  ];
  addInteractMarker(0, -1.6, 0x5fd4ff);
  addInteractMarker(-5.4, 0.8, 0x34d399);
  addInteractMarker(-10.8, -1.8, 0xc084fc);
  addInteractMarker(8.6, -1.6, 0xfde68a);

  const npcs = [
    {
      spriteId: 'alice',
      name: '爱丽丝',
      x: -3.2,
      z: -0.4,
      facing: 1,
      height: 1.95,
      greeting: '希尔维亚姐姐！我刚刚偷偷对着风铃草练习风魔法，花瓣差点吹到喷泉里去啦……姐姐带我再卷起一次漂亮的花瓣波浪好不好？',
    },
  ];

  // =========================================================================
  // 实时渲染帧更新：昼夜联动、水舞奇观、风铃草花浪与粒子动画
  // =========================================================================
  function update(dt, elapsed, env) {
    latestTimeOfDay = env.timeOfDay || 'dawn';
    const clampDt = Math.min(dt, 0.08);
    const wind = env.windStrength || 0.25;

    for (const m of markers) m.update(elapsed);
    for (const fm of floorMarkers) fm.update(elapsed);
    for (const fn of updatables) fn(clampDt, elapsed, env);

    // 练武场蓝银旗帜与紫藤花穗自然风摆
    for (const b of windBanners) {
      b.mesh.rotation.x = Math.sin(elapsed * (2.6 + wind * 3.0) + b.phase) * (0.08 + wind * 0.16);
      b.mesh.rotation.y = Math.cos(elapsed * 1.9 + b.phase) * 0.06;
    }
    for (const w of wisteriaClusters) {
      w.pivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.6) + w.phase) * (w.amp + wind * 0.08);
      w.pivot.rotation.x = Math.cos(elapsed * 1.3 + w.phase) * w.amp * 0.5;
    }
    for (const iv of ivyVines) {
      iv.pivot.rotation.z = Math.sin(elapsed * (1.5 + wind * 2.2) + iv.phase) * (iv.amp + wind * 0.04);
      iv.pivot.rotation.x = Math.cos(elapsed * 1.2 + iv.phase) * iv.amp * 0.4;
    }

    // 1. 喷泉水流、水雾与【创意亮点 1：冰晶水舞】三阶段奇观
    fountainStreamMat.uniforms.uTime.value = elapsed;
    const mArr = mistGeo.attributes.position.array;
    for (let i = 0; i < mistCount; i++) {
      const p = (elapsed * 0.65 + mistPhase[i]) % 1.0;
      const a = mistPhase[i] * 5.0 + elapsed * 0.35;
      const r = 0.35 + p * 2.35;
      mArr[i * 3] = Math.cos(a) * r;
      mArr[i * 3 + 1] = 0.72 + Math.sin(p * Math.PI) * 3.25;
      mArr[i * 3 + 2] = Math.sin(a) * r;
    }
    mistGeo.attributes.position.needsUpdate = true;

    if (state.lotusTimer > 0) {
      state.lotusTimer += clampDt;
      const t = state.lotusTimer;
      const dur = state.lotusDuration;
      if (t >= dur) {
        state.lotusTimer = 0;
        iceLotusGroup.visible = false;
        rainbowHalo.visible = false;
        rainbowHaloRing.visible = false;
        iceSparks.visible = false;
        fountainStreamMat.uniforms.uFreeze.value = 0;
      } else {
        const riseK = Math.min(1, t / 1.8);
        const bloomK = Math.min(1, Math.max(0, (t - 0.5) / 2.2));
        const burstK = Math.min(1, Math.max(0, (t - 3.8) / 3.4));
        const fadeOut = 1 - Math.max(0, (t - 4.4) / 2.6);

        fountainStreamMat.uniforms.uFreeze.value = Math.sin(Math.min(1, t / dur) * Math.PI);
        iceLotusGroup.visible = fadeOut > 0.02;
        iceLotusGroup.position.y = 3.55 + (1 - Math.pow(1 - riseK, 3)) * 1.95 + Math.sin(elapsed * 3.2) * 0.08;
        iceLotusGroup.rotation.y = elapsed * (1.2 + burstK * 1.8);
        const sLotus = (0.35 + riseK * 0.75) * (1 + burstK * 0.45);
        iceLotusGroup.scale.setScalar(sLotus);

        iceLotusShaderMat.uniforms.uTime.value = elapsed;
        iceLotusShaderMat.uniforms.uOpacity.value = Math.min(1, riseK * 1.4) * Math.max(0, fadeOut);
        iceCoreMat.opacity = Math.max(0, fadeOut * 0.88);
        lotusCoreGem.rotation.y = -elapsed * 2.5;
        for (const lp of lotusPetals) {
          lp.pivot.rotation.x = lp.tiltBase + (lp.tiltOpen - lp.tiltBase) * bloomK + burstK * 0.32;
        }

        // 螺旋上升冰晶粒子
        iceSparks.visible = true;
        iceSparkMat.opacity = Math.sin((t / dur) * Math.PI) * 0.95;
        const sArr = iceSparkGeo.attributes.position.array;
        for (let i = 0; i < iceSparkCount; i++) {
          const frac = (i / iceSparkCount + t * 0.28) % 1.0;
          const ang = frac * Math.PI * 6 + i * 0.7 + elapsed * 2.2;
          const rad = 0.65 + (1 - frac) * 1.45 + burstK * 2.4 * frac;
          sArr[i * 3] = Math.cos(ang) * rad;
          sArr[i * 3 + 1] = 1.1 + frac * 5.2;
          sArr[i * 3 + 2] = Math.sin(ang) * rad;
        }
        iceSparkGeo.attributes.position.needsUpdate = true;

        // 顶点绽放七彩折射水雾虹光穹环
        if (burstK > 0) {
          if (!state.lotusBurstRippleDone) {
            state.lotusBurstRippleDone = true;
            fountainWater.triggerRipple(0.5, 0.5);
          }
          rainbowHalo.visible = true;
          rainbowHalo.scale.setScalar(0.55 + burstK * 1.45);
          rainbowHalo.position.y = 5.2 + burstK * 0.75;
          rainbowHaloRing.visible = true;
          rainbowHaloRing.scale.setScalar(0.5 + burstK * 1.55);
          rainbowHaloRing.rotation.z = elapsed * 0.7;
          rainbowHaloMat.uniforms.uTime.value = elapsed;
          rainbowHaloMat.uniforms.uProgress.value = burstK;
        } else {
          rainbowHalo.visible = false;
          rainbowHaloRing.visible = false;
        }
      }
    }

    // 2. 【创意亮点 2：翠青螺旋风带 + 花海真实波浪起伏动画】
    let waveFrontX = -999;
    let waveStrength = 0;
    if (state.windTimer > 0) {
      state.windTimer += clampDt;
      const wp = state.windTimer / state.windDuration;
      if (wp >= 1) {
        state.windTimer = 0;
        windWaveGroup.visible = false;
      } else {
        windWaveGroup.visible = true;
        waveFrontX = -13 + wp * 26;
        waveStrength = Math.sin(wp * Math.PI);
        windRibbonMat.uniforms.uTime.value = elapsed;
        windRibbonMat.uniforms.uProgress.value = wp;
        windRibbonMat.uniforms.uOpacity.value = waveStrength * 0.92;

        // 96 枚盘旋飞舞的 3D 蓝风铃草与红玫瑰花瓣
        for (let i = 0; i < swirlCount; i++) {
          const sd = swirlData[i];
          const localP = Math.max(0, Math.min(1, wp * 1.25 - sd.offset * 0.55));
          const sx = -12 + localP * 24;
          const swirlA = elapsed * sd.speed + sd.phase;
          const sy = sd.yBase + Math.sin(swirlA) * 0.65 + Math.sin(localP * Math.PI) * 1.1;
          const sz = sd.zBase + Math.cos(swirlA) * sd.rad;
          tmpDummy.position.set(sx, sy, sz);
          tmpDummy.rotation.set(swirlA * 0.9, swirlA * 1.3, swirlA * 0.7);
          tmpDummy.scale.setScalar(Math.sin(localP * Math.PI) * 1.15);
          tmpDummy.updateMatrix();
          swirlInst.setMatrixAt(i, tmpDummy.matrix);
        }
        swirlInst.instanceMatrix.needsUpdate = true;
      }
    }

    // 实时驱动花圃中全部风铃草草簇（天蓝 + 霜白）与多片花瓣红玫瑰（自然微风 + 翠青风浪波峰倾倒起伏！）
    for (let i = 0; i < bellBlueEntries.length; i++) {
      const be = bellBlueEntries[i];
      const dx = be.x - waveFrontX;
      const gust = waveStrength > 0 ? Math.exp(-(dx * dx) / 14.0) * waveStrength : 0;
      const tiltZ = -gust * 0.56 + Math.sin(elapsed * 2.4 + be.phase) * (0.06 + wind * 0.12);
      const liftY = gust * 0.12;
      tmpDummy.position.set(be.x, be.y + liftY, be.z);
      tmpDummy.rotation.set(gust * 0.18, be.rotY, tiltZ);
      tmpDummy.scale.set(be.sc, be.sc * be.h * (1 + gust * 0.14), be.sc);
      tmpDummy.updateMatrix();
      bellBlueInst.setMatrixAt(i, tmpDummy.matrix);
    }
    bellBlueInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < bellWhiteEntries.length; i++) {
      const be = bellWhiteEntries[i];
      const dx = be.x - waveFrontX;
      const gust = waveStrength > 0 ? Math.exp(-(dx * dx) / 14.0) * waveStrength : 0;
      const tiltZ = -gust * 0.56 + Math.sin(elapsed * 2.3 + be.phase) * (0.06 + wind * 0.12);
      const liftY = gust * 0.12;
      tmpDummy.position.set(be.x, be.y + liftY, be.z);
      tmpDummy.rotation.set(gust * 0.18, be.rotY, tiltZ);
      tmpDummy.scale.set(be.sc, be.sc * be.h * (1 + gust * 0.14), be.sc);
      tmpDummy.updateMatrix();
      bellWhiteInst.setMatrixAt(i, tmpDummy.matrix);
    }
    bellWhiteInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < roseEntries.length; i++) {
      const re = roseEntries[i];
      const dx = re.x - waveFrontX;
      const gust = waveStrength > 0 ? Math.exp(-(dx * dx) / 15.0) * waveStrength : 0;
      const tiltZ = -gust * 0.45 + Math.sin(elapsed * 2.0 + re.phase) * (0.05 + wind * 0.09);
      const sc = 0.85 + re.h * 0.25;
      tmpDummy.position.set(re.x, re.y + gust * 0.07, re.z);
      tmpDummy.rotation.set(gust * 0.14, re.rotY, tiltZ);
      tmpDummy.scale.set(sc, sc * (0.9 + re.h * 0.18), sc);
      tmpDummy.updateMatrix();
      roseFoliageInst.setMatrixAt(i, tmpDummy.matrix);
      roseInst.setMatrixAt(i, tmpDummy.matrix);
    }
    roseFoliageInst.instanceMatrix.needsUpdate = true;
    roseInst.instanceMatrix.needsUpdate = true;

    // 3. 紫藤荫下旧痕刻石碑银蓝荧光呼吸与升腾霜尘微粒
    const steleTarget = state.steleLit ? (1.35 + Math.sin(elapsed * 2.8) * 0.35) : 0.06;
    steleFrontMat.emissiveIntensity += (steleTarget - steleFrontMat.emissiveIntensity) * Math.min(1, clampDt * 4.5);
    const steleLightTarget = state.steleLit ? (1.85 + Math.sin(elapsed * 2.8) * 0.4) : 0.0;
    steleLight.intensity += (steleLightTarget - steleLight.intensity) * Math.min(1, clampDt * 4.5);
    const sparkTargetOp = state.steleLit ? 0.78 : 0.0;
    steleSparkMat.opacity += (sparkTargetOp - steleSparkMat.opacity) * Math.min(1, clampDt * 3.5);
    if (steleSparkMat.opacity > 0.02) {
      const spArr = steleSparkGeo.attributes.position.array;
      for (let i = 0; i < steleSparkCount; i++) {
        const frac = (elapsed * 0.28 + steleSparkSeed[i]) % 1.0;
        spArr[i * 3] = Math.sin(elapsed * 1.4 + i * 2.1) * 0.48;
        spArr[i * 3 + 1] = 0.35 + frac * 1.85;
        spArr[i * 3 + 2] = 0.12 + Math.cos(elapsed * 1.2 + i) * 0.22;
      }
      steleSparkGeo.attributes.position.needsUpdate = true;
    }

    // 4. 凉亭暖灯与红茶袅袅热气动画
    state.gazeboWarmBoost = Math.max(0, state.gazeboWarmBoost - clampDt * 0.05);
    const gLightLv = 0.45 + env.duskFactor * 0.85 + env.nightFactor * 1.25 + state.gazeboWarmBoost * 1.4;
    gazeboLanternMat.emissiveIntensity = gLightLv * 1.8;
    gazeboLight.intensity = gLightLv * 2.2;
    steamMat.opacity = 0.28 + state.gazeboWarmBoost * 0.48;
    const stArr = steamGeo.attributes.position.array;
    for (let i = 0; i < steamCount; i++) {
      const sp = (elapsed * (0.34 + state.gazeboWarmBoost * 0.22) + steamSeed[i]) % 1.0;
      stArr[i * 3] = 0.14 + Math.sin(elapsed * 1.8 + i) * (0.06 + sp * 0.18);
      stArr[i * 3 + 1] = 1.38 + sp * (0.85 + state.gazeboWarmBoost * 0.55);
      stArr[i * 3 + 2] = 0.04 + Math.cos(elapsed * 1.5 + i) * (0.05 + sp * 0.15);
    }
    steamGeo.attributes.position.needsUpdate = true;
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs,
    update,
    dispose() {
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["garden"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["garden"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/garden/far.js
 * 公爵府 · 雪瓷玫瑰花园（garden）— 远景增强层
 *
 * 视觉主题：雪瓷玫瑰花园 · 巴洛克庄园晨雪全景
 * 规范约束：
 *   - 零 import 语句；统一经 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载高清手绘全景弧幕 assets/world3d/backdrops/garden_far.webp，精准抬升地平线使巴洛克蓝顶庄园与晨雪山峦在屋脊树冠上方壮阔呈现
 *   - 可逆掩隐原场景 z <= -22 处 3 座与弧幕硬穿模的低模圆锥远山（dispose 100% 还原原可见性）
 *   - 同心弧面高空无缝微光云带 + 2 层克制通透晨雪山岚雾带 + 左侧晨曦日光冰晶散射 + 远景巴洛克宫殿窗火与花房反光微闪烁 + 远空冰金微尘
 *   - 零新增 PointLight，全部新建几何/材质/纹理经 H.createTracker() 闭环回收，无 DOM 环境安全退化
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
 * 确保云带、晨雾带与主弧幕在任意横移与仰角下永不穿模相交。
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
 * 绘制无缝水平循环的高空雪瓷晨光云带贴图
 */
function createSeamlessCloudBandTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusters = 10;
  for (let cl = 0; cl < clusters; cl++) {
    const baseCx = (cl / clusters) * w + (rng() - 0.5) * 64;
    const baseCy = h * (0.38 + rng() * 0.30);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 38,
        rx: 46 + rng() * 82,
        ry: 15 + rng() * 25,
        alpha: 0.15 + rng() * 0.22,
        warm: 0.30 + rng() * 0.60,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 云顶雪瓷冷白层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.18);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(255, 253, 248, ${(p.alpha * 1.08).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(220, 238, 255, ${(p.alpha * 0.54).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(220, 238, 255, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云腹淡暖金晨曦镶边层
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.32);
      ctx.scale(1, (p.ry * 0.65) / (p.rx * 0.90));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.90);
      gRim.addColorStop(0.0, `rgba(255, 234, 194, ${(p.alpha * p.warm * 0.72).toFixed(3)})`);
      gRim.addColorStop(0.6, `rgba(224, 212, 238, ${(p.alpha * p.warm * 0.28).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(224, 212, 238, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 上下柔边遮罩（左右保持 RepeatWrapping 无缝）
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.24, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.76, 'rgba(255,255,255,1)');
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
 * 绘制轻薄雪林晨雾山岚贴图（柔和贴合雪松林与远山谷口，绝不遮蔽巴洛克宫殿主体）
 */
function createSnowMistBandTex(THREE, tracker, {
  seed = 211,
  mistColor = '#d8ebff',
  warmColor = '#fff1d6',
  density = 0.65,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 多重柔和乳白冰蓝雾缕（中央略薄，让出远景庄园主体清晰轮廓）
  for (let i = 0; i < 34; i++) {
    const u = rng();
    const cx = u * w;
    const cy = h * (0.42 + rng() * 0.34);
    const rx = 75 + rng() * 155;
    const ry = 18 + rng() * 34;
    // 左侧朝阳附近略带晨金，右侧保持雪瓷冰蓝
    const useWarm = u < 0.36 && rng() > 0.35;
    const col = useWarm ? warmColor : mistColor;
    // 中右段巴洛克主殿处略减浓度，确保宫殿立面通透
    const manorClear = (u > 0.44 && u < 0.86) ? 0.58 : 1.0;

    const grad = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    grad.addColorStop(0.0, col);
    grad.addColorStop(0.52, col);
    grad.addColorStop(1.0, 'rgba(216, 235, 255, 0)');

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = density * manorClear * (0.14 + rng() * 0.20);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 四周柔边羽化遮罩
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.12, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.88, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.24, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.76, 'rgba(255,255,255,1)');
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
 * 构建左侧晨曦金阳与冰晶散射光晕面片（GLSL Shader，呼应 garden_far.webp 左侧太阳方位）
 */
function createDawnSunScatterGlow(THREE, tracker) {
  const geo = tracker.geo(new THREE.PlaneGeometry(34, 24, 1, 1));
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.72 },
      uCoreColor: { value: new THREE.Color(0xfff5d6) },
      uHaloColor: { value: new THREE.Color(0xbce3ff) },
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
      uniform vec3 uCoreColor;
      uniform vec3 uHaloColor;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - vec2(0.5)) * vec2(1.42, 1.0);
        float r = length(p);
        if (r > 0.96) discard;
        float ang = atan(p.y, p.x);
        float rays = 0.78 + 0.22 * sin(ang * 10.0 + uTime * 0.28) * cos(ang * 6.0 - uTime * 0.19);
        float core = exp(-r * r * 18.0);
        float outer = exp(-r * r * 3.6) * rays;
        float rimFade = smoothstep(0.96, 0.36, r);
        vec3 col = mix(uHaloColor, uCoreColor, clamp(core * 1.45 + 0.28, 0.0, 1.0));
        float alpha = (core * 0.65 + outer * 0.38) * rimFade * uIntensity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, mat };
}

/**
 * 构建远景巴洛克宫殿暖光窗火、尖顶琉璃反光与雪林灯火星点（GLSL Points Shader）
 */
function createManorGlintStars(THREE, tracker, rng) {
  // 精准呼应 garden_far.webp 右中侧巴洛克宫殿窗廊、皇家蓝尖顶与左侧凉亭/花廊灯火
  const clusters = [
    // 主殿中层暖光窗廊与立柱灯（右中，u ≈ 0.50..0.82）
    { cx: 14.5, cy: 11.2, cz: -35.8, sx: 13.5, sy: 3.4, sz: 1.6, count: 44, warmBias: 0.82 },
    // 主殿顶部皇家蓝尖塔与鎏金檐饰反光点
    { cx: 17.5, cy: 17.5, cz: -36.2, sx: 11.0, sy: 3.2, sz: 1.4, count: 24, warmBias: 0.38 },
    // 远东侧花房/侧翼玻璃廊反光点
    { cx: 33.5, cy: 10.0, cz: -33.2, sx: 7.5, sy: 2.8, sz: 1.8, count: 22, warmBias: 0.52 },
    // 远西侧雪松林与观景亭微光灯火
    { cx: -21.0, cy: 8.6, cz: -34.6, sx: 9.5, sy: 2.6, sz: 1.6, count: 22, warmBias: 0.68 },
    // 远中庭喷泉露台晨雪晶闪微芒
    { cx: 3.2, cy: 6.4, cz: -34.0, sx: 14.0, sy: 1.8, sz: 1.4, count: 24, warmBias: 0.34 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);
  const isWarm = new Float32Array(total);

  const warmGold = new THREE.Color(0xffe19c);
  const warmAmber = new THREE.Color(0xffbe6b);
  const iceCyan = new THREE.Color(0xbce8ff);
  const snowWhite = new THREE.Color(0xf4f9ff);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(2.5, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick < cl.warmBias) {
        tmpCol.copy(pick < cl.warmBias * 0.45 ? warmAmber : warmGold);
        isWarm[idx] = 1.0;
      } else {
        tmpCol.copy(rng() > 0.45 ? iceCyan : snowWhite);
        isWarm[idx] = 0.0;
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.0 + rng() * 8.5;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 1.0 + rng() * 2.2;
      idx++;
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aWarm', new THREE.BufferAttribute(isWarm, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWarmIntensity: { value: 0.55 },
      uIceIntensity: { value: 0.65 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aWarm;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vWarm;
      void main() {
        vColor = aColor;
        vWarm = aWarm;
        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = sin(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vTwinkle = 0.58 + 0.28 * w1 + 0.14 * w2;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(12.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist) * (0.9 + 0.16 * vTwinkle), 2.0, 24.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uWarmIntensity;
      uniform float uIceIntensity;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vWarm;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 26.0);
        float halo = smoothstep(0.5, 0.05, d) * 0.36;
        float crossFlare = (exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 7.0) +
                            exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 7.0)) * 0.24;
        float scaleInt = mix(uIceIntensity, uWarmIntensity, vWarm);
        float alpha = clamp((core + halo + crossFlare) * vTwinkle * scaleInt, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.95), core * 0.5);
        gl_FragColor = vec4(col * (0.95 + core * 0.35), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, mat };
}

/**
 * 构建远景温室玻璃穹顶与巴洛克尖顶低对比大气轮廓点缀（InstancedMesh 单批绘制）
 */
function createDistantGlassPavilionSilhouettes(THREE, tracker) {
  // 置于远东与远西景深过渡区，融入晨雪山岚，绝不遮挡主弧幕宫殿主体
  const spireSpecs = [
    { x: -31.5, y: 2.2, z: -31.0, rx: 1.05, ry: 6.4, rz: 1.05 },
    { x: -24.2, y: 2.4, z: -32.2, rx: 0.92, ry: 5.8, rz: 0.92 },
    { x: 28.6,  y: 2.5, z: -31.6, rx: 1.12, ry: 7.2, rz: 1.12 },
    { x: 35.4,  y: 2.1, z: -29.8, rx: 0.96, ry: 6.0, rz: 0.96 },
  ];

  const spireGeo = tracker.geo(new THREE.ConeGeometry(1.0, 1.0, 6));
  spireGeo.translate(0, 0.5, 0);
  const spireMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x5c7eb8,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    fog: false,
  }));

  const inst = new THREE.InstancedMesh(spireGeo, spireMat, spireSpecs.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < spireSpecs.length; i++) {
    const s = spireSpecs[i];
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, Math.PI / 6, 0);
    dummy.scale.set(s.rx, s.ry, s.rz);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;

  // 远东雪林温室玻璃拱顶微光轮廓（半圆晶蓝玻璃穹顶，呼应贵族庄园玫瑰温室）
  const domeGeo = tracker.geo(new THREE.SphereGeometry(2.6, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const domeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xbfe2ff,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    fog: false,
  }));
  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  domeMesh.position.set(29.8, 1.8, -30.4);
  domeMesh.scale.set(1.45, 0.92, 0.85);

  const subGroup = new THREE.Group();
  subGroup.add(inst, domeMesh);
  return { group: subGroup, spireMat, domeMat };
}

/**
 * 公爵府雪瓷玫瑰花园远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'garden_far_layer';
  const rng = makeSeededRng(20260619);

  /* ==========================================================================
   * 1. 可逆掩隐原场景 z <= -22 处 3 座与全景弧幕硬穿模的低模圆锥远山
   *    （garden.js L1794-1799: [-18,-32,22,9], [6,-35,28,11], [28,-30,20,8]）
   * ========================================================================== */
  const maskedFarObjs = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (
        obj &&
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'ConeGeometry' &&
        obj.position &&
        obj.position.z <= -22 &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radius >= 14
      ) {
        maskedFarObjs.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景远景弧幕（assets/world3d/backdrops/garden_far.webp）
   *    基准：z = -41.5, curveRadius = 62（共享同心弧心 ARC_CENTER_Z = +20.5）
   *    width = 108, height = 36, y = 4.8 → 竖直覆盖 y ∈ [-13.2, +22.8]：
   *      - 庄园大理石露台(v≈0.45) 位于 y = +3.0m，衔接喷泉与东侧开阔花园；
   *      - 主殿暖窗与雪松林(v≈0.62) 位于 y = +9.1m，晨曦金阳(v≈0.68) 位于 y = +11.3m，在 hero 机位清晰入画；
   *      - 皇家蓝巴洛克主尖塔(v≈0.90) 耸立至 y = +19.2m，在 far 机位高踞树梢与屋脊上方壮阔呈现！
   * ========================================================================== */
  const ARC_CENTER_Z = 20.5;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 4.8, -41.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/garden_far.webp',
    fallbackType: 'garden',
    width: 108,
    height: 36,
    curveRadius: ARC_CENTER_Z - (-41.5),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.72,
    parallax: 0.11,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 高空无缝微光云带（2 层同心弧幕 GLSL，水平缓慢漫游，呼应雪瓷冰白+淡金主调）
   * ========================================================================== */
  const cloudTexA = createSeamlessCloudBandTex(THREE, tracker, 613);
  const cloudTexB = createSeamlessCloudBandTex(THREE, tracker, 947);

  function buildCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 32, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0xf6fbff) },
        uGlowTint: { value: new THREE.Color(0xffe7c2) },
        uGlowMix: { value: 0.36 },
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
    cloudBands.push(buildCloudBand({
      zPos: -38.4,
      yPos: 22.8,
      width: 100,
      height: 11.2,
      tex: cloudTexA,
      repeatX: 1.45,
      speed: 0.0048,
      baseOpacity: 0.40,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -36.8,
      yPos: 17.6,
      width: 94,
      height: 8.4,
      tex: cloudTexB,
      repeatX: 1.75,
      speed: 0.0074,
      baseOpacity: 0.28,
    }));
  }

  /* ==========================================================================
   * 4. 同心多层晨雪山岚雾带（2 层极通透雪松谷雾，托举空气纵深绝不遮死庄园主殿）
   * ========================================================================== */
  const mistConfigs = [
    {
      zPos: -34.4,
      yPos: 5.2,
      width: 94,
      height: 10.5,
      baseOpacity: 0.24,
      parallaxFactor: 0.20,
      dayHex: 0xdff0ff,
      duskHex: 0xd8b4b8,
      nightHex: 0x304a7d,
      texOpts: { seed: 211, mistColor: '#dceeff', warmColor: '#fff0d4', density: 0.62 },
    },
    {
      zPos: -28.8,
      yPos: 2.6,
      width: 86,
      height: 7.4,
      baseOpacity: 0.20,
      parallaxFactor: 0.11,
      dayHex: 0xeaf5ff,
      duskHex: 0xc9a8bc,
      nightHex: 0x253b68,
      texOpts: { seed: 479, mistColor: '#e6f4ff', warmColor: '#ffe7c4', density: 0.58 },
    },
  ];

  const mistBands = [];
  for (let i = 0; i < mistConfigs.length; i++) {
    const mc = mistConfigs[i];
    const tex = createSnowMistBandTex(THREE, tracker, mc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, mc.width, mc.height, ARC_CENTER_Z - mc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(mc.dayHex),
      transparent: true,
      opacity: mc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, mc.yPos, mc.zPos);
    group.add(mesh);
    mistBands.push({
      mesh,
      mat,
      baseY: mc.yPos,
      baseOpacity: mc.baseOpacity,
      parallaxFactor: mc.parallaxFactor,
      dayCol: new THREE.Color(mc.dayHex),
      duskCol: new THREE.Color(mc.duskHex),
      nightCol: new THREE.Color(mc.nightHex),
      phase: i * 2.15,
    });
  }

  /* ==========================================================================
   * 5. 左侧晨曦日光冰晶散射 + 远景玻璃温室轮廓 + 巴洛克宫殿窗火星点 + 远空雪尘
   * ========================================================================== */
  const dawnScatter = createDawnSunScatterGlow(THREE, tracker);
  dawnScatter.mesh.position.set(-25.5, 11.2, -37.6);
  dawnScatter.mesh.rotation.y = 0.30;
  group.add(dawnScatter.mesh);

  const distantPavilion = createDistantGlassPavilionSilhouettes(THREE, tracker);
  group.add(distantPavilion.group);

  const manorStars = createManorGlintStars(THREE, tracker, rng);
  group.add(manorStars.points);

  // 远空漂浮冰晶雪尘与晨曦微芒（H.createSunbeamDustMotes）
  const farSkyDust = H.createSunbeamDustMotes(tracker, {
    count: 96,
    width: 58,
    height: 18,
    depth: 10,
    colors: [0xffffff, 0xdbeafe, 0x93c5fd, 0xffefbf],
    size: 18,
    opacity: 0.52,
    speed: 0.24,
    seed: 801,
  });
  farSkyDust.position.set(0, 10.2, -24.5);
  group.add(farSkyDust);

  /* ==========================================================================
   * 6. 零每帧 GC 动态更新循环 update(dt, elapsed, env) 与完整还原 dispose()
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || (meta && meta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -16.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 16.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（零 GC）
  const cDayBackdrop = new THREE.Color(0xf8fbff);
  const cDuskBackdrop = new THREE.Color(0xffe8d2);
  const cNightBackdrop = new THREE.Color(0x5272ad);
  const cFogDay = new THREE.Color(0xe1eefb);
  const cFogDusk = new THREE.Color(0xc89a9c);
  const cFogNight = new THREE.Color(0x233863);
  const cFlash = new THREE.Color(0xe0f2fe);

  const cCloudDay = new THREE.Color(0xf6fbff);
  const cCloudDusk = new THREE.Color(0xdfcbe8);
  const cCloudNight = new THREE.Color(0x4b6ba3);
  const cCloudGlowDay = new THREE.Color(0xfff5dc);
  const cCloudGlowDusk = new THREE.Color(0xffbf82);
  const cCloudGlowNight = new THREE.Color(0x88b4f0);

  const cSunCoreDawn = new THREE.Color(0xfff7dc);
  const cSunCoreDusk = new THREE.Color(0xffc078);
  const cSunCoreNight = new THREE.Color(0xbce6ff);
  const cSunHaloDawn = new THREE.Color(0xbce3ff);
  const cSunHaloDusk = new THREE.Color(0xffa67a);
  const cSunHaloNight = new THREE.Color(0x5c8ad6);

  const cSpireDay = new THREE.Color(0x7293c8);
  const cSpireDusk = new THREE.Color(0x5d5e94);
  const cSpireNight = new THREE.Color(0x213566);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor ?? (1 - night * 0.85), 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.30);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);

    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !safeDt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-safeDt * 5.0));
    }

    // 1. 全景弧幕视差与昼夜/大气融雾联动
    backdropPivot.position.x = smoothCamX * 0.26;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.68);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.84);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.82);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.88);

      const hazeMix = Math.min(0.38, fog * 0.30 + rain * 0.08);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.72 + sun * 0.14;
      const duskLit = 0.66;
      const nightLit = 0.38;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.14);
      backdrop.material.emissiveIntensity = emit + lightning * 0.45;
    }

    // 2. 高空无缝微光云带漫游
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.75);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.84);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.50);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.82);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.82);

    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.72 + wind * 1.40)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.26 + dusk * 0.50 + (1 - night) * 0.14;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.66,
        cb.baseOpacity * (0.88 + fog * 0.28 + rain * 0.16) * (1 - night * 0.26) + lightning * 0.16
      );
      cb.mesh.position.x = smoothCamX * (0.22 - i * 0.04);
    }

    // 3. 晨雪山岚雾带轻柔呼吸流动
    for (let i = 0; i < mistBands.length; i++) {
      const mb = mistBands[i];
      tmpColA.copy(mb.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mb.duskCol, dusk * 0.85);
      if (night > 0.01) tmpColA.lerp(mb.nightCol, night * 0.88);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.35);
      mb.mat.color.copy(tmpColA);

      const breathe = 0.92 + 0.08 * Math.sin(elapsed * 0.34 + mb.phase);
      mb.mat.opacity = Math.min(0.54, mb.baseOpacity * (0.85 + fog * 0.68 + rain * 0.18) * breathe);
      mb.mesh.position.x = smoothCamX * mb.parallaxFactor + Math.sin(elapsed * 0.15 + mb.phase) * 0.52;
      mb.mesh.position.y = mb.baseY + Math.cos(elapsed * 0.22 + mb.phase) * 0.09;
    }

    // 4. 左侧晨曦日光与月华冰晶散射
    const uSun = dawnScatter.mat.uniforms;
    uSun.uTime.value = elapsed;
    tmpColA.copy(cSunCoreDawn);
    if (dusk > 0.01) tmpColA.lerp(cSunCoreDusk, dusk * 0.82);
    if (night > 0.01) tmpColA.lerp(cSunCoreNight, night * 0.88);
    uSun.uCoreColor.value.copy(tmpColA);

    tmpColB.copy(cSunHaloDawn);
    if (dusk > 0.01) tmpColB.lerp(cSunHaloDusk, dusk * 0.82);
    if (night > 0.01) tmpColB.lerp(cSunHaloNight, night * 0.88);
    uSun.uHaloColor.value.copy(tmpColB);

    const sunStrength = (0.72 * (1 - night * 0.72) + dusk * 0.18 + night * 0.22) * (1 - fog * 0.36 - rain * 0.22);
    uSun.uIntensity.value = THREE.MathUtils.clamp(sunStrength + lightning * 0.35, 0.12, 0.92);
    dawnScatter.mesh.position.x = -25.5 + smoothCamX * 0.24;

    // 5. 远景玻璃温室与巴洛克尖顶轮廓 + 宫殿窗火星点
    tmpColA.copy(cSpireDay);
    if (dusk > 0.01) tmpColA.lerp(cSpireDusk, dusk * 0.82);
    if (night > 0.01) tmpColA.lerp(cSpireNight, night * 0.88);
    distantPavilion.spireMat.color.copy(tmpColA);
    distantPavilion.spireMat.opacity = THREE.MathUtils.clamp(0.28 - fog * 0.10 + night * 0.10, 0.12, 0.42);
    distantPavilion.domeMat.opacity = THREE.MathUtils.clamp(0.24 - fog * 0.10 + sun * 0.08, 0.10, 0.36);

    manorStars.mat.uniforms.uTime.value = elapsed;
    manorStars.mat.uniforms.uWarmIntensity.value = THREE.MathUtils.clamp(
      (0.32 + dusk * 0.65 + night * 0.98) * (1 - fog * 0.38),
      0.16,
      1.32
    );
    manorStars.mat.uniforms.uIceIntensity.value = THREE.MathUtils.clamp(
      (0.68 * (1 - night * 0.38) + sun * 0.22) * (1 - fog * 0.34) + lightning * 0.35,
      0.18,
      1.05
    );

    // 6. 远空冰晶晨雪微尘
    farSkyDust.update(safeDt, elapsed, e);
  }

  function dispose() {
    for (let i = 0; i < maskedFarObjs.length; i++) {
      try {
        maskedFarObjs[i].obj.visible = maskedFarObjs[i].prevVisible;
      } catch (_) {}
    }
    maskedFarObjs.length = 0;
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
 * js/world3d/layers/garden/near.js
 * 公爵府 · 雪瓷玫瑰花园（garden）— 电影级前景框景、立面解积木化与露珠光影精修层
 *
 * 严格遵循零 import、零新增 PointLight、不挡中央步行区与 hero/near/props/far 四机位铁律：
 *   1. 可逆替换原场景粗糙低模占位物（dispose 100% 复原）：
 *      - 掩隐餐厅雨檐下 9 根倒挂硬边五棱绿圆锥常春藤，换上多层手绘垂蔓 H.createLayeredFoliageCluster('vine','ivy')
 *      - 掩隐紫藤架下 32 串倒挂六棱圆锥花穗，换上通透雪紫手绘垂藤簇 H.createLayeredFoliageCluster('vine','wisteria')
 *   2. 电影级前景框景（z > walkBounds.maxZ = 3.2，中央完全通透，四机位零遮挡）：
 *      - 左右对称巴洛克雪瓷石墩 + 铸铁霜梅白玫瑰拱架（主翼 ±6.85 + 东西收边 ±21.8）
 *      - 分段雕花白石/铸铁低栏（InstancedMesh 高效单批绘制，衔接原场景前景矮栏）
 *      - 左上/右上自然探入镜的手绘霜梅枝桠与垂坠白玫瑰藤（雪瓷冰白 + 墨绿 + 典雅酒红绯点缀，零刺眼荧光粉）
 *   3. 中景建筑与绿篱立面解积木化：
 *      - 小礼拜堂、起居室落地门、餐厅侧门、练武场石拱门、后景公爵府主宅叠加斜角哥特/巴洛克拱框（H.createExtrudedGothicArch）与 PBR 石雕腰线
 *      - 东侧长围墙加装压顶石檐与铸铁花格栅栏（InstancedMesh）
 *      - 左右对称绿篱方块花圃叠加手绘叶簇与霜白/绯红玫瑰花丛消解方块感
 *      - 礼拜堂与练武场拱门悬垂皇家蓝/淡金威斯特利亚褶皱旗帜（H.createDrapedFabricBanner）
 *   4. 地坪、露珠镜滩与全场接触阴影扎根：
 *      - 4 处有机轮廓露珠倒影镜滩（H.createWetPuddleMirror，联动雨势与主角踏水涟漪）
 *      - 喷泉圆台鎏金缘石与前景花坛雪瓷曲边修边
 *      - 喷泉、凉亭、紫藤架、长椅、路灯、石灯笼与 6 座门廊台阶全场 H.createContactShadowDecal 去悬浮
 *   5. 晨雪斜射冰金体积光尘（H.createSunbeamDustMotes）
 */

function enhanceNear(THREE, ctx, built) {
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

  // 共享 PBR 凹凸与粗糙度贴图（严禁将 worldTex 共享贴图塞进 tracker.tex；安全兜底兼容无 DOM 冷启动）
  function safeGetTex(fn) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    try { return fn() || null; } catch (_) { return null; }
  }
  const bumpAshlar = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);
  const roughAshlar = safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.ashlar);
  const bumpIron = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const roughIron = safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const bumpWood = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef4fc,
    bumpMap: bumpAshlar,
    bumpScale: 0.022,
    roughnessMap: roughAshlar,
    roughness: 0.56,
    metalness: 0.06,
  }));

  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd6e2f2,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.66,
    metalness: 0.08,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6fbff,
    roughness: 0.68,
    metalness: 0.02,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.06,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1c2433,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.36,
    metalness: 0.86,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c472,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const plumBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2922,
    bumpMap: bumpWood,
    bumpScale: 0.024,
    roughness: 0.86,
    metalness: 0.03,
  }));

  const sconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8e2,
    emissive: new THREE.Color(0xffcf78),
    emissiveIntensity: 1.4,
    roughness: 0.14,
  }));

  // 优雅雪白/酒红霜玫瑰点缀花簇材质（克制色调，杜绝刺眼荧光亮粉）
  const frostWhitePetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7faff,
    emissive: new THREE.Color(0xdbeafe),
    emissiveIntensity: 0.06,
    roughness: 0.52,
    side: THREE.DoubleSide,
  }));
  const burgundyRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbe183c,
    emissive: new THREE.Color(0x4a0b1a),
    emissiveIntensity: 0.10,
    roughness: 0.50,
    side: THREE.DoubleSide,
  }));

  const maskedLowPolyObjs = [];
  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];

  /* ==========================================================================
   * 【零】可逆替换原场景粗糙圆锥占位物（严禁碰交互/出口/NPC，dispose 100% 还原）
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const rootChildren = built.group.children;
    for (let i = 0; i < rootChildren.length; i++) {
      const child = rootChildren[i];
      if (!child || !child.position) continue;

      // 1. 精准定位 diningDoor（x ≈ -13.6, z ≈ -3.45）下 9 根倒挂五棱硬圆锥常春藤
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

      // 2. 精准定位 wisteriaGroup（x ≈ -10.8, z ≈ -4.4）下 32 串倒挂六棱圆锥紫藤花穗
      if (
        Math.abs(child.position.x - (-10.8)) < 0.35 &&
        Math.abs(child.position.z - (-4.4)) < 0.35 &&
        Array.isArray(child.children)
      ) {
        for (let k = 0; k < child.children.length; k++) {
          const sub = child.children[k];
          if (sub && sub.isGroup && Array.isArray(sub.children) && sub.children.length === 1) {
            const raceme = sub.children[0];
            if (
              raceme &&
              raceme.isMesh &&
              raceme.geometry &&
              raceme.geometry.type === 'ConeGeometry' &&
              raceme.geometry.parameters &&
              raceme.geometry.parameters.radialSegments === 6 &&
              Math.abs((raceme.geometry.parameters.radius || 0) - 0.12) < 0.03
            ) {
              maskedLowPolyObjs.push({ obj: raceme, prevVisible: raceme.visible });
              raceme.visible = false;
            }
          }
        }
      }
    }
  }

  // 原位高精替换 A：餐厅玻璃雨檐下柔美手绘常春藤垂蔓
  const diningIvyVine = H.createLayeredFoliageCluster(tracker, {
    variant: 'vine',
    style: 'ivy',
    width: 2.48,
    height: 1.02,
    depth: 0.34,
    layers: 6,
    color: 0xdff4df,
    swayAmp: 0.048,
    seed: 701,
    withShadow: false,
  });
  diningIvyVine.position.set(-13.6, 3.56, -2.22);
  group.add(diningIvyVine);
  foliageAnimators.push(diningIvyVine);

  // 原位高精替换 B：紫藤架拱顶下 4 组通透手绘淡雪紫藤垂穗（柔和典雅紫蓝，绝不刺眼）
  const wisteriaVines = [
    { x: -11.75, y: 4.18, z: -4.15, w: 1.55, h: 1.75, seed: 711, col: 0xe6e0ff },
    { x: -10.80, y: 4.28, z: -3.75, w: 1.68, h: 1.92, seed: 713, col: 0xddd6fe },
    { x: -9.85,  y: 4.18, z: -4.20, w: 1.55, h: 1.72, seed: 719, col: 0xeae5ff },
    { x: -10.80, y: 4.24, z: -4.95, w: 1.95, h: 1.65, seed: 727, col: 0xd8d0fc },
  ];
  for (let i = 0; i < wisteriaVines.length; i++) {
    const wv = wisteriaVines[i];
    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'wisteria',
      width: wv.w,
      height: wv.h,
      depth: 0.48,
      layers: 6,
      color: wv.col,
      swayAmp: 0.062,
      seed: wv.seed,
      withShadow: false,
    });
    vine.position.set(wv.x, wv.y, wv.z);
    group.add(vine);
    foliageAnimators.push(vine);
  }

  /* ==========================================================================
   * 【一】R2 电影级前景框景（z > walkBounds.maxZ = 3.2，中央完全留白，四机位零遮挡）
   * ========================================================================== */
  const fgGroup = new THREE.Group();
  fgGroup.name = 'garden_foreground_frame';
  group.add(fgGroup);

  const snowPillowGeo = tracker.geo(new THREE.SphereGeometry(1.0, 10, 8));
  const smallRoseBudGeo = tracker.geo(new THREE.DodecahedronGeometry(0.085, 1));

  // 1. 左右对称巴洛克雪瓷石墩 + 霜梅白玫瑰攀援铸铁拱架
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

    // 斜角精雕雪瓷石拱骨架（H.createExtrudedGothicArch）
    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.60,
      color: 0xeef4fc,
      accentColor: 0xe6c472,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    wing.add(arch);

    // 巴洛克双层雪瓷雕花石墩底座（彻底扎根草地 + 接触阴影）
    const spanW = width + frameWidth * 2 + 0.56;
    const basePlinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.34, depth + 0.54)),
      stoneTrimMat
    );
    basePlinth.position.set(0, 0.17, 0);
    basePlinth.receiveShadow = true;

    const baseCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.14, 0.12, depth + 0.66)),
      porcelainMat
    );
    baseCap.position.set(0, 0.38, 0);
    baseCap.receiveShadow = true;

    // 石墩顶沿薄雪霜枕
    const capSnow = new THREE.Mesh(snowPillowGeo, snowCapMat);
    capSnow.scale.set(spanW * 0.44, 0.08, (depth + 0.45) * 0.42);
    capSnow.position.set(0, 0.46, 0.02);

    const wingShadow = H.createContactShadowDecal(tracker, {
      w: spanW + 0.9,
      d: depth + 1.25,
      opacity: 0.42,
      y: 0.012,
      shape: 'rect',
    });
    wing.add(basePlinth, baseCap, capSnow, wingShadow);

    // 内侧巴洛克锻铁花格拱架衬肋（增强花架通透质感）
    const innerArchIron = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(width * 0.49, 0.032, 8, 24, Math.PI)),
      ironMat
    );
    innerArchIron.position.set(0, height * 0.58, 0);
    wing.add(innerArchIron);

    // 拱架下部精致锻铁卷草矮栅（h = 0.86m，吃足底角移轴散景）
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.052, 0.068)), ironMat);
    railTop.position.set(0, 0.96, 0);
    const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.045, 0.06)), ironMat);
    railBot.position.set(0, 0.48, 0);
    wing.add(railTop, railBot);

    const scrollGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.018, 6, 14));
    const picketGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.48, 6));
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

    // 攀援雪白/酒红霜玫瑰螺旋藤蔓（顺内侧柱身盘旋至拱肩）
    const innerSign = x < 0 ? 1 : -1;
    const jambX = innerSign * (width * 0.5 + frameWidth * 0.45);
    const vinePts = [];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const ang = t * Math.PI * 3.0;
      vinePts.push(new THREE.Vector3(
        jambX + Math.cos(ang) * 0.24,
        0.55 + t * (height * 0.72),
        Math.sin(ang) * 0.24
      ));
    }
    const vineMesh = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vinePts), 16, 0.026, 6, false)),
      plumBarkMat
    );
    wing.add(vineMesh);

    // 沿着藤蔓点缀雪瓷白玫瑰与深绯红霜玫瑰花苞
    for (let k = 2; k <= 9; k += 2) {
      const pt = vinePts[k];
      const bud = new THREE.Mesh(smallRoseBudGeo, k % 4 === 0 ? burgundyRoseMat : frostWhitePetalMat);
      bud.position.set(pt.x, pt.y, pt.z + 0.06);
      bud.scale.set(1.25, 0.95, 1.15);
      wing.add(bud);
    }

    // 柱肩手绘白玫瑰/深绿叶簇
    const shoulderCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 1.55,
      height: 1.18,
      depth: 1.05,
      layers: 6,
      color: 0xf4f9ff,
      swayAmp: 0.042,
      seed: seed + 19,
      withShadow: false,
    });
    shoulderCluster.position.set(jambX - innerSign * 0.12, height * 0.64, 0.16);
    wing.add(shoulderCluster);
    foliageAnimators.push(shoulderCluster);

    // 内侧柱身巴洛克鎏金挂灯（零 PointLight，暖琥珀自发光供 Bloom 散景）
    if (hasLantern) {
      const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.045, 0.045)), ironMat);
      arm.position.set(jambX - innerSign * 0.30, 3.05, depth * 0.34);
      const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.15, 0.16, 6)), ironMat);
      hood.position.set(jambX - innerSign * 0.44, 3.02, depth * 0.34);
      const crystal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.085, 0.24, 6)), sconceGlowMat);
      crystal.position.set(jambX - innerSign * 0.44, 2.84, depth * 0.34);
      const goldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.014, 6, 12)), goldMat);
      goldTrim.rotation.x = Math.PI * 0.5;
      goldTrim.position.set(jambX - innerSign * 0.44, 2.94, depth * 0.34);
      wing.add(arm, hood, crystal, goldTrim);
    }

    fgGroup.add(wing);
    gothicArchAnimators.push(arch);
    return wing;
  }

  // 主画面左右对称前景巴洛克霜梅拱架（精准守在 16:9 外缘，离 props 相机与中央走道充裕留白）
  addBaroqueRoseArchWing(-6.85, fgEdgeZ + 1.60, 0.46, { width: 2.32, height: 6.05, seed: 101 });
  addBaroqueRoseArchWing(6.85, fgEdgeZ + 1.60, -0.46, { width: 2.32, height: 6.05, seed: 201 });

  // 东西远端漫游对称收边拱架
  addBaroqueRoseArchWing(-21.8, fgEdgeZ + 1.40, 0.42, { width: 2.25, height: 5.85, hasLantern: false, seed: 301 });
  addBaroqueRoseArchWing(21.8, fgEdgeZ + 1.40, -0.42, { width: 2.25, height: 5.85, hasLantern: false, seed: 401 });

  // 2. 分段雕花白石/铸铁前景低栏（InstancedMesh 合批，衔接既有 [-19.5..-10.5]/[10.5..19.5] 矮栏与石墩）
  const lowRailBays = [
    [-10.25, -8.05],
    [8.05, 10.25],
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
    barTransforms.push({ x: mid, y: 0.78, z: fgRailZ, sx: len, sy: 0.05, sz: 0.065 });
    barTransforms.push({ x: mid, y: 0.34, z: fgRailZ, sx: len, sy: 0.04, sz: 0.055 });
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

  const tmpObj = new THREE.Object3D();
  function buildInstanced(targetGroup, geo, mat, list, applyFn) {
    if (!list.length) return null;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i]);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    targetGroup.add(inst);
    return inst;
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

  // 3. 左上/右上自然探入镜的手绘霜梅枝桠与垂坠白玫瑰藤（严格遵循色系协调，绝无荧光亮粉！）
  function addFrostPlumBoughCorner({ rootX, rootY, rootZ, dirSign, seedBase, reach = 3.15 }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.42, 0.20),
      new THREE.Vector3(dirSign * reach * 0.38, 0.14, 0.04),
      new THREE.Vector3(dirSign * reach * 0.74, -0.18, -0.14),
      new THREE.Vector3(dirSign * reach, -0.36, -0.26),
    ]);
    const mainBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.085, 7, false)),
      plumBarkMat
    );
    pivot.add(mainBranch);

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.34, 0.08, 0.02),
      new THREE.Vector3(dirSign * reach * 0.65, -0.52, -0.32),
      new THREE.Vector3(dirSign * reach * 0.88, -0.82, -0.44),
    ]);
    const subBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.052, 6, false)),
      plumBarkMat
    );
    pivot.add(subBranch);

    // 曲枝背脊点缀薄雪霜枕
    for (let i = 1; i <= 3; i++) {
      const p = mainCurve.getPoint(i / 4);
      const snowBit = new THREE.Mesh(snowPillowGeo, snowCapMat);
      snowBit.scale.set(0.24, 0.06, 0.13);
      snowBit.position.set(p.x, p.y + 0.075, p.z);
      pivot.add(snowBit);
    }

    // 主簇：雪瓷霜白花簇（frostBloom）
    const canopyFrost = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'frostBloom',
      width: 2.65,
      height: 1.72,
      depth: 1.48,
      layers: 8,
      color: 0xf4f9ff,
      swayAmp: 0.052,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopyFrost.position.set(dirSign * reach * 0.80, -0.18, -0.18);
    pivot.add(canopyFrost);
    foliageAnimators.push(canopyFrost);

    // 衬层：深翠常春藤衬叶 + 克制淡绯霜玫瑰（避免廉价荧光粉）
    const canopyIvy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'ivy',
      width: 2.15,
      height: 1.38,
      depth: 1.25,
      layers: 6,
      color: 0xd4ead8,
      swayAmp: 0.048,
      seed: seedBase + 2,
      withShadow: false,
    });
    canopyIvy.position.set(dirSign * reach * 0.44, -0.56, -0.34);
    pivot.add(canopyIvy);
    foliageAnimators.push(canopyIvy);

    const canopyRose = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'rose',
      width: 1.65,
      height: 1.18,
      depth: 1.05,
      layers: 6,
      color: 0xd8b8c0,
      swayAmp: 0.055,
      seed: seedBase + 3,
      withShadow: false,
    });
    canopyRose.position.set(dirSign * reach * 0.62, -0.34, -0.26);
    pivot.add(canopyRose);
    foliageAnimators.push(canopyRose);

    // 垂坠白玫瑰与冰霜花藤（vine，自枝头优雅垂挂于画框角）
    const vineFrost = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'frostBloom',
      width: 1.38,
      height: 2.05,
      depth: 0.44,
      layers: 5,
      color: 0xf6fbff,
      swayAmp: 0.066,
      seed: seedBase + 4,
      withShadow: false,
    });
    vineFrost.position.set(dirSign * reach * 0.88, -0.22, -0.28);
    pivot.add(vineFrost);
    foliageAnimators.push(vineFrost);

    const vineIvy = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 1.15,
      height: 1.78,
      depth: 0.36,
      layers: 4,
      color: 0xd8eedc,
      swayAmp: 0.060,
      seed: seedBase + 5,
      withShadow: false,
    });
    vineIvy.position.set(dirSign * reach * 0.52, -0.58, -0.40);
    pivot.add(vineIvy);
    foliageAnimators.push(vineIvy);

    fgGroup.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上角与右上角探入镜的霜梅白玫瑰枝（枝梢精准止于 x ≈ ±5.55，避开四机位与中轴视线）
  addFrostPlumBoughCorner({ rootX: -8.65, rootY: 6.30, rootZ: 6.10, dirSign: 1, seedBase: 111, reach: 3.05 });
  addFrostPlumBoughCorner({ rootX: 8.65, rootY: 6.30, rootZ: 6.10, dirSign: -1, seedBase: 211, reach: 3.05 });

  // 东西远端漫游探枝
  addFrostPlumBoughCorner({ rootX: -23.4, rootY: 6.05, rootZ: 5.75, dirSign: 1, seedBase: 311, reach: 2.85 });
  addFrostPlumBoughCorner({ rootX: 23.4, rootY: 6.05, rootZ: 5.75, dirSign: -1, seedBase: 411, reach: 2.85 });

  // 前景石墩脚部低矮霜白花灌丛与绯红玫瑰丛（高度 <= 0.94m，柔化石墩底部边界）
  [
    { x: -6.05, z: 5.15, style: 'frostBloom', col: 0xf4f9ff, seed: 511 },
    { x: 6.05, z: 5.15, style: 'rose', col: 0xdcb8c2, seed: 519 },
    { x: -7.75, z: 5.25, style: 'ivy', col: 0xd6ecd8, seed: 523 },
    { x: 7.75, z: 5.25, style: 'frostBloom', col: 0xf2f8ff, seed: 531 },
  ].forEach((fb) => {
    const bush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: fb.style,
      width: 1.38,
      height: 0.92,
      depth: 1.05,
      layers: 6,
      color: fb.col,
      swayAmp: 0.038,
      seed: fb.seed,
      withShadow: true,
    });
    bush.position.set(fb.x, 0, fb.z);
    fgGroup.add(bush);
    foliageAnimators.push(bush);
  });

  /* ==========================================================================
   * 【二】R3 中景主建筑与庭院立面解积木化（斜角哥特/巴洛克拱框 + PBR 线脚 + 垂旗 + 绿篱柔化）
   * ========================================================================== */
  const midGroup = new THREE.Group();
  midGroup.name = 'garden_midground_architecture';
  group.add(midGroup);

  // 1. 为北侧 5 座门廊/主宅立面叠加真实斜角哥特与巴洛克石拱框（H.createExtrudedGothicArch）
  const facadeArches = [
    // (a) 小礼拜堂 (x=-6.8, z=-4.35) 下方侧廊门洞斜角哥特拱套
    {
      x: -6.8, y: 0.18, z: -4.18, ry: 0,
      opts: { width: 2.02, height: 3.12, frameWidth: 0.24, depth: 0.34, springRatio: 0.64, tracery: false, pillarBases: true, color: 0xeef4fc, accentColor: 0xe6c472 },
    },
    // (b) 小礼拜堂上层钴蓝彩窗外重斜角哥特拱窗套
    {
      x: -6.8, y: 3.16, z: -4.22, ry: 0,
      opts: { width: 2.18, height: 4.55, frameWidth: 0.26, depth: 0.36, springRatio: 0.68, tracery: false, pillarBases: true, color: 0xeaf2fb, accentColor: 0xe6c472 },
    },
    // (c) 起居室挑高拱形落地窗门 (x=-17.4, z=-3.25) 巴洛克雪瓷拱门框
    {
      x: -17.4, y: 0.18, z: -3.14, ry: 0,
      opts: { width: 2.42, height: 4.88, frameWidth: 0.26, depth: 0.32, springRatio: 0.68, tracery: false, pillarBases: true, color: 0xeef4fc, accentColor: 0xe6c472 },
    },
    // (d) 餐厅玻璃配餐侧门 (x=-13.6, z=-3.45) 斜角石框
    {
      x: -13.6, y: 0.16, z: -3.36, ry: 0,
      opts: { width: 1.94, height: 3.48, frameWidth: 0.22, depth: 0.28, springRatio: 0.66, tracery: false, pillarBases: true, color: 0xeaf2fb, accentColor: 0xe6c472 },
    },
    // (e) 东侧练武场开阔石拱门 (x=15.6, z=-3.7) 外重精雕哥特尖拱大券
    {
      x: 15.6, y: 0.02, z: -3.62, ry: 0,
      opts: { width: 3.92, height: 5.95, frameWidth: 0.34, depth: 0.56, springRatio: 0.62, tracery: false, pillarBases: true, color: 0xeef4fc, accentColor: 0xe6c472 },
    },
    // (f) 后景公爵府主宅南立面 (mansionBg: x=-10.5, z=-13.5, 墙面 z=-11.4) 三组高挑巴洛克联拱窗框
    {
      x: -16.8, y: 4.2, z: -11.32, ry: 0,
      opts: { width: 3.2, height: 5.1, frameWidth: 0.32, depth: 0.36, springRatio: 0.66, tracery: true, pillarBases: false, color: 0xecf3fc, accentColor: 0xe6c472 },
    },
    {
      x: -10.5, y: 4.2, z: -11.32, ry: 0,
      opts: { width: 3.6, height: 5.5, frameWidth: 0.34, depth: 0.42, springRatio: 0.64, tracery: true, pillarBases: false, color: 0xf0f6ff, accentColor: 0xe6c472 },
    },
    {
      x: -4.2, y: 4.2, z: -11.32, ry: 0,
      opts: { width: 3.2, height: 5.1, frameWidth: 0.32, depth: 0.36, springRatio: 0.66, tracery: true, pillarBases: false, color: 0xecf3fc, accentColor: 0xe6c472 },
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

  // 2. 建筑立面石雕腰线、檐口与压顶（PBR ashlar 凹凸质感，消灭主宅与礼拜堂大平板方块感）
  const corniceSpecs = [
    // 后景公爵府主宅双道横向巴洛克腰线与顶檐
    { x: -10.5, y: 4.05, z: -11.30, w: 24.6, h: 0.36, d: 0.48, mat: porcelainMat },
    { x: -10.5, y: 10.35, z: -11.30, w: 24.8, h: 0.48, d: 0.64, mat: stoneTrimMat },
    { x: -10.5, y: 10.62, z: -11.30, w: 25.0, h: 0.14, d: 0.70, mat: goldMat },
    // 小礼拜堂腰线与顶檐
    { x: -6.8, y: 3.12, z: -4.24, w: 4.72, h: 0.24, d: 0.44, mat: stoneTrimMat },
    { x: -6.8, y: 7.52, z: -4.24, w: 4.86, h: 0.28, d: 0.56, mat: porcelainMat },
    // 起居室与餐厅顶檐腰线
    { x: -17.4, y: 6.12, z: -3.20, w: 4.18, h: 0.28, d: 0.46, mat: stoneTrimMat },
    { x: -13.6, y: 5.76, z: -3.40, w: 3.76, h: 0.24, d: 0.42, mat: stoneTrimMat },
    // 东侧长围墙压顶雪瓷檐石 (x: 1.5..25.5, z=-11.2, y=1.35)
    { x: 13.5, y: 1.42, z: -11.2, w: 24.4, h: 0.22, d: 0.78, mat: porcelainMat },
  ];
  for (let i = 0; i < corniceSpecs.length; i++) {
    const cs = corniceSpecs[i];
    const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cs.w, cs.h, cs.d)), cs.mat);
    m.position.set(cs.x, cs.y, cs.z);
    m.receiveShadow = true;
    midGroup.add(m);
  }

  // 东侧长围墙顶部巴洛克铸铁花格栅栏（InstancedMesh，打破纯白矮墙单调感）
  const wallPicketList = [];
  const wallTipList = [];
  const wallBarList = [
    { x: 13.5, y: 2.28, z: -11.2, sx: 23.6, sy: 0.06, sz: 0.07 },
    { x: 13.5, y: 1.72, z: -11.2, sx: 23.6, sy: 0.05, sz: 0.06 },
  ];
  for (let wx = 2.1; wx <= 24.8; wx += 0.45) {
    // 避开既有石柱位置 (2.5 + k*3.2)
    const mod = ((wx - 2.5) % 3.2 + 3.2) % 3.2;
    if (mod < 0.42 || mod > 2.78) continue;
    wallPicketList.push({ x: wx, y: 1.98, z: -11.2 });
    wallTipList.push({ x: wx, y: 2.52, z: -11.2 });
  }
  buildInstanced(midGroup, new THREE.BoxGeometry(1, 1, 1), ironMat, wallBarList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(midGroup, new THREE.CylinderGeometry(0.02, 0.022, 0.96, 6), ironMat, wallPicketList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(midGroup, new THREE.ConeGeometry(0.042, 0.14, 4), goldMat, wallTipList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 皇家蓝与淡金威斯特利亚庭院垂旗（H.createDrapedFabricBanner）
  const bannerSpecs = [
    // 小礼拜堂左右飞扶壁高挂皇家蓝八芒冰晶纹章垂旗
    { x: -8.85, y: 6.45, z: -3.55, ry: 0, w: 0.78, h: 2.35, p: '#1658eb', a: '#e6c472', emblem: 'crystal' },
    { x: -4.75, y: 6.45, z: -3.55, ry: 0, w: 0.78, h: 2.35, p: '#1658eb', a: '#e6c472', emblem: 'crystal' },
    // 东侧练武场拱门外侧对称皇家蓝鸢尾与盾徽挂幡（避开既有柱前内旗）
    { x: 13.05, y: 4.55, z: -3.35, ry: 0.12, w: 0.72, h: 2.15, p: '#1e40af', a: '#edd07c', emblem: 'crest' },
    { x: 18.15, y: 4.55, z: -3.35, ry: -0.12, w: 0.72, h: 2.15, p: '#1e40af', a: '#edd07c', emblem: 'fleur' },
    // 后景公爵府主宅中央檐下贵族长挂幡
    { x: -13.6, y: 9.25, z: -11.08, ry: 0, w: 0.95, h: 3.05, p: '#1658eb', a: '#e6c472', emblem: 'crest' },
    { x: -7.4,  y: 9.25, z: -11.08, ry: 0, w: 0.95, h: 3.05, p: '#1658eb', a: '#e6c472', emblem: 'crystal' },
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

  // 4. 消解左右对称欧式绿篱方块花圃（±4.8, -5.0）积木感：叠加柔和手绘叶簇、霜白花簇与酒红玫瑰
  [-4.8, 4.8].forEach((hx, idx) => {
    const offsets = [
      { ox: -1.65, oy: 0.72, oz: -1.15, style: 'ivy', col: 0xd8eed8, w: 1.35, h: 0.95, d: 1.15 },
      { ox: 1.65,  oy: 0.72, oz: -1.15, style: 'ivy', col: 0xd8eed8, w: 1.35, h: 0.95, d: 1.15 },
      { ox: 0.0,   oy: 0.76, oz: -1.25, style: idx === 0 ? 'frostBloom' : 'rose', col: idx === 0 ? 0xf2f8ff : 0xdcb8c0, w: 1.72, h: 0.96, d: 1.02 },
      { ox: -1.78, oy: 0.64, oz: 0.05,  style: 'frostBloom', col: 0xf0f7ff, w: 1.05, h: 0.84, d: 1.42 },
      { ox: 1.78,  oy: 0.64, oz: 0.05,  style: 'rose', col: 0xdcb8c0, w: 1.05, h: 0.84, d: 1.42 },
    ];
    for (let k = 0; k < offsets.length; k++) {
      const o = offsets[k];
      const cl = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: o.style,
        width: o.w,
        height: o.h,
        depth: o.d,
        layers: 5,
        color: o.col,
        swayAmp: 0.032,
        seed: 810 + idx * 41 + k * 7,
        withShadow: false,
      });
      cl.position.set(hx + o.ox, o.oy, -5.0 + o.oz);
      midGroup.add(cl);
      foliageAnimators.push(cl);
    }
    // 绿篱圆圃雪瓷石环鎏金边箍
    const goldHalo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.26, 0.022, 6, 28)), goldMat);
    goldHalo.rotation.x = Math.PI * 0.5;
    goldHalo.position.set(hx, 0.24, -5.0);
    midGroup.add(goldHalo);
  });

  /* ==========================================================================
   * 【三】R4 地坪修边、4 处露珠倒影镜滩与全场接触阴影扎根
   * ========================================================================== */

  // 1. 4 处有机轮廓露珠镜滩（精确抬高于主石板顶 y=0.040 / 星芒圆台顶 y=0.055，零 Z-fighting）
  const puddleConfigs = [
    { x: 2.85,  z: -0.65, rx: 1.46, rz: 0.76, y: 0.059, col: 0x99caf7, baseOp: 0.68, seed: 17 },
    { x: -1.65, z: 1.35,  rx: 1.56, rz: 0.82, y: 0.049, col: 0x9ecdf8, baseOp: 0.72, seed: 31 },
    { x: 6.35,  z: 0.95,  rx: 1.58, rz: 0.80, y: 0.049, col: 0xa2cef7, baseOp: 0.66, seed: 47 },
    { x: -9.45, z: 0.45,  rx: 1.48, rz: 0.74, y: 0.049, col: 0xb0c6f4, baseOp: 0.64, seed: 61 },
  ];

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: pc.baseOp,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: pc.y,
    });
    puddle.position.set(pc.x, 0, pc.z);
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

  // 2. 喷泉星芒圆台外缘雪瓷鎏金饰环 & 前景泥土花坛雪瓷缘石修边
  const plazaTrimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(4.68, 0.085, 8, 48)), porcelainMat);
  plazaTrimRing.rotation.x = Math.PI * 0.5;
  plazaTrimRing.position.set(0, 0.068, -4.2);
  const plazaGoldInlay = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(4.56, 0.025, 6, 48)), goldMat);
  plazaGoldInlay.rotation.x = Math.PI * 0.5;
  plazaGoldInlay.position.set(0, 0.068, -4.2);
  midGroup.add(plazaTrimRing, plazaGoldInlay);

  // 前景花坛低矮弧形雪瓷缘石（包裹前景风铃草泥土花坛 (2.6, 4.38) 与 (-12.6, 3.82)）
  [
    { cx: 2.6, cz: 4.38, rx: 3.96, rz: 0.84, segs: 28 },
    { cx: 8.1, cz: 4.30, rx: 1.62, rz: 0.68, segs: 18 },
    { cx: -12.6, cz: 3.82, rx: 2.22, rz: 0.48, segs: 20 },
  ].forEach((ed) => {
    const rimMesh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.0, 0.075, 8, ed.segs)), porcelainMat);
    rimMesh.rotation.x = Math.PI * 0.5;
    rimMesh.scale.set(ed.rx, ed.rz, 1.0);
    rimMesh.position.set(ed.cx, 0.065, ed.cz);
    rimMesh.receiveShadow = true;
    midGroup.add(rimMesh);
  });

  // 3. 全场关键建筑、喷泉、凉亭、长椅、灯具与柱脚接触阴影贴花（彻底去悬浮）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0e192b,
    });
    sh.position.set(x, y, z);
    midGroup.add(sh);
  }

  // 喷泉八角大基座（置于星芒圆台顶 y=0.055 之上 -> 0.063）
  addShadow(0, 0.063, -4.2, 8.75, 8.75, 0.42, 'oval');
  // 月季圆顶凉亭双层石阶基座
  addShadow(8.6, 0.014, -4.4, 6.15, 6.15, 0.40, 'oval');
  // 紫藤架四铁柱与旧痕刻石基座
  [[-12.55, -5.55], [-9.05, -5.55], [-12.55, -3.25], [-9.05, -3.25]].forEach(([px, pz]) => {
    addShadow(px, 0.012, pz, 0.72, 0.72, 0.36, 'oval');
  });
  addShadow(-10.8, 0.014, -4.55, 1.68, 1.18, 0.44, 'rect');
  // 2 张公园长椅（压在主路缘石/草地衔接处）
  addShadow(-2.6, 0.046, -2.55, 2.38, 1.15, 0.38, 'rect');
  addShadow(3.4, 0.046, -2.55, 2.38, 1.15, 0.38, 'rect');
  // 5 盏既有铁艺路灯
  [[-16.2, 3.05], [-8.2, -2.45], [-5.6, 3.05], [10.6, 3.05], [18.4, -2.35]].forEach(([lx, lz]) => {
    addShadow(lx, 0.016, lz, 1.15, 1.15, 0.38, 'oval');
  });
  // 4 盏既有石灯笼 + 既有小铜浇花壶
  [[-12.6, -3.5], [-5.2, -3.4], [11.2, -3.6], [13.2, 3.4]].forEach(([lx, lz]) => {
    addShadow(lx, 0.014, lz, 1.12, 1.12, 0.38, 'oval');
  });
  addShadow(-7.45, 0.016, 3.15, 0.68, 0.68, 0.36, 'oval');
  // 左下半月雪瓷白石台面基缘阴影
  addShadow(-5.4, 0.012, 3.55, 5.2, 2.8, 0.32, 'oval');
  // 6 座建筑门廊台阶与柱脚
  addShadow(-21.95, 0.048, 0.2, 2.4, 5.4, 0.40, 'rect');    // 左侧公爵府正廊
  addShadow(-17.4, 0.046, -2.85, 3.4, 1.65, 0.38, 'rect');  // 起居室落地门
  addShadow(-13.6, 0.046, -3.05, 2.9, 1.45, 0.38, 'rect');  // 餐厅侧门
  addShadow(-6.8, 0.046, -3.65, 4.8, 2.15, 0.42, 'rect');   // 小礼拜堂
  addShadow(13.55, 0.046, -3.7, 1.65, 1.75, 0.42, 'rect');  // 练武场拱门左墩
  addShadow(17.65, 0.046, -3.7, 1.65, 1.75, 0.42, 'rect');  // 练武场拱门右墩
  addShadow(22.65, 0.046, -2.15, 1.9, 1.9, 0.42, 'rect');   // 东大门北柱
  addShadow(22.65, 0.046, 2.95, 1.9, 1.9, 0.42, 'rect');    // 东大门南柱
  // 左右正式绿篱迷宫花圃角花钵基座
  [[-6.6, -3.67], [-3.0, -3.67], [3.0, -3.67], [6.6, -3.67]].forEach(([ux, uz]) => {
    addShadow(ux, 0.014, uz, 1.05, 1.05, 0.36, 'rect');
  });

  /* ==========================================================================
   * 【四】R7 晨雪斜射冰金体积光尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustConfigs = [
    // 中央雪瓷喷泉与广场斜射冰金微尘
    {
      x: 0.0, y: 3.15, z: -1.65, rz: -0.22,
      opts: { count: 84, width: 9.4, height: 5.6, depth: 4.8, colors: [0xfff6d6, 0xe0f2fe, 0x93c5fd, 0xffe4a0], size: 21, opacity: 0.68, speed: 0.30, seed: 901 },
    },
    // 小礼拜堂钴蓝彩窗斜射圣光微尘
    {
      x: -6.8, y: 3.75, z: -2.45, rz: -0.24,
      opts: { count: 48, width: 3.6, height: 5.0, depth: 3.2, colors: [0x93c5fd, 0xe0f2fe, 0xffefbf], size: 19, opacity: 0.64, speed: 0.26, seed: 907 },
    },
    // 右侧月季圆顶凉亭与花径晨露微尘
    {
      x: 8.2, y: 2.95, z: -2.25, rz: -0.18,
      opts: { count: 58, width: 6.8, height: 4.6, depth: 4.0, colors: [0xfff2cc, 0xbae6fd, 0xfef3c7], size: 19, opacity: 0.64, speed: 0.28, seed: 919 },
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
   * 【五】动态更新循环 update(dt, elapsed, env)（零 GC）与完整释放 dispose()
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

    // 1. 前景挂灯暖光随昼夜雷电柔和呼吸
    sconceGlowMat.emissiveIntensity = 0.72 + dusk * 0.85 + night * 1.42 + lightning * 0.85
      + Math.sin(elapsed * 2.6) * 0.12;

    // 2. 前景霜梅枝桠、垂坠白玫瑰藤、替换紫藤/常春藤与绿篱叶簇风摆
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.013 + wind * 0.028;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.12 + wind * 1.30) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.82 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 皇家蓝/淡金庭院挂幡随风摇曳
    const bannerStrength = 0.42 + wind * 1.45;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 4 处露珠镜滩：联动雨势涟漪与主角踏水微涟漪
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
        pe.puddle.material.opacity = Math.min(0.90, pe.baseOp * (0.68 + rain * 0.45));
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

    // 5. 晨雪斜射冰金微尘与哥特拱框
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
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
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

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/garden/props.js
 * 公爵府 · 雪瓷玫瑰花园（garden）— 英雄级细致物品景与原著轻小说微交互层
 *
 * 严格遵循零 import、零新增 PointLight、零每帧 GC、无 DOM 安全退化铁律：
 *   1. 英雄道具景 A · 三姐妹午后红茶案（x=2.15, z=2.28）：
 *      - 定制 LatheGeometry 巴洛克铸铁花腿雪瓷圆桌 + 手绘雪瓷六瓣霜花蕾丝桌布贴图
 *      - H.createTeaServiceSet（3 只雪瓷茶杯、三层点心架、单调递增时钟袅袅热气）
 *      - 3 把巴洛克白漆锻铁软垫花园茶椅 + 配套雪瓷边几 & H.createDetailedBookstack（植物图鉴与手写茶会笔记）
 *   2. 英雄道具景 B · 花园写生画架组（x=-1.55, z=2.36）：
 *      - 定制胡桃木三脚写生画架 + H.createOrnateFramePainting 雕金外框 + 手绘《雪瓷玫瑰园未完成水彩》CanvasTexture
 *      - 写生矮木凳 + 手绘 8 色木调色盘 + 3 只玻璃颜料瓶、细头水彩画笔与雪瓷洗笔水杯
 *   3. 英雄道具景 C · 喷泉侧边园艺器物、水面漂浮花瓣、东侧霜玫瑰花钵与 4 盏车床花灯：
 *      - 定制 LatheGeometry 锻铜长嘴莲蓬浇花壶 + 釉面雪瓷蓝金花盆 + 园艺工具箱（修枝剪、麻绳、素陶盆）
 *      - 喷泉池面 28 片缓缓绕流旋转的雪白/绯红漂浮玫瑰花瓣（InstancedMesh）
 *      - 4 盏 H.createCarvedLanternPost({ withLight: false }) + 地面暖琥珀反光晕贴花
 *   4. 次级微细节（H.createLayeredFoliageCluster 霜白/酒红花丛 + H.createGroundScatterCluster 落瓣、晨霜雪粒、碎石、速写稿纸）
 *   5. 3 处克制典雅西幻轻小说质感 [E] 微交互（与 garden.js 4 交互、6 出口、NPC 爱丽丝零重叠）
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

/** 1. 定制手绘雪瓷绣花蕾丝桌布 CanvasTexture（含维斯特利亚六瓣霜花暗纹与淡金细绣边） */
function createLaceTableclothTex(THREE, tracker) {
  const sz = 512;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const cx = sz * 0.5;
  const cy = sz * 0.5;

  // 象牙雪瓷蕾丝亚麻底色
  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, sz * 0.52);
  bg.addColorStop(0.0, '#fbfdff');
  bg.addColorStop(0.68, '#f0f5fc');
  bg.addColorStop(1.0, '#dfe9f6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  // 细腻经纬织纹
  ctx.strokeStyle = 'rgba(148, 178, 214, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i < sz; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0); ctx.lineTo(i, sz);
    ctx.moveTo(0, i); ctx.lineTo(sz, i);
    ctx.stroke();
  }

  // 同心淡金与冰蓝刺绣花环
  ctx.strokeStyle = 'rgba(216, 178, 92, 0.72)';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(cx, cy, 216, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = 'rgba(37, 99, 235, 0.34)';
  ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.arc(cx, cy, 198, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 128, 0, Math.PI * 2); ctx.stroke();

  // 24 瓣欧式扇贝蕾丝边饰
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const bx = cx + Math.cos(a) * 230;
    const by = cy + Math.sin(a) * 230;
    ctx.beginPath();
    ctx.arc(bx, by, 14, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 中央六瓣冰晶雪莲刺绣暗纹
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.28)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(18, -58, 0, -104);
    ctx.quadraticCurveTo(-18, -58, 0, -18);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 2. 定制手绘《雪瓷玫瑰园喷泉写生画》CanvasTexture（温柔清透水彩/油画风，用于花园写生画架） */
function createGardenWatercolorTex(THREE, tracker) {
  const w = 768;
  const h = 576;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const rng = makeSeededRng(7331);

  // 辅助：柔和多层水彩晕染笔触（用于树冠、花丛、云雾）
  const paintWashDab = (x, y, rx, ry, rot, color, alpha) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // 辅助：单朵多层水彩/油画玫瑰（深花心 + 卷瓣 + 亮边高光）
  const paintRose = (x, y, r, palette) => {
    const [deep, mid, light, rim] = palette;
    paintWashDab(x + 1.5, y + 2.2, r * 1.12, r * 0.95, rng() * 3.14, 'rgba(34, 48, 38, 0.24)', 1);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + rng() * 0.4;
      paintWashDab(
        x + Math.cos(a) * r * 0.42,
        y + Math.sin(a) * r * 0.36,
        r * 0.72,
        r * 0.56,
        a,
        mid,
        0.78
      );
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5 + rng() * 0.35;
      paintWashDab(
        x + Math.cos(a) * r * 0.28,
        y + Math.sin(a) * r * 0.24,
        r * 0.52,
        r * 0.38,
        a + 0.4,
        light,
        0.84
      );
    }
    paintWashDab(x - r * 0.08, y - r * 0.06, r * 0.34, r * 0.28, rng() * 3.14, deep, 0.88);
    ctx.save();
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(1.2, r * 0.14);
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.arc(x - r * 0.12, y - r * 0.12, r * 0.44, Math.PI * 1.05, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + r * 0.06, y + r * 0.04, r * 0.24, Math.PI * 0.9, Math.PI * 1.75);
    ctx.stroke();
    ctx.restore();
  };

  // 1. 温润冷压水彩纸底色
  ctx.fillStyle = '#f8f2e6';
  ctx.fillRect(0, 0, w, h);

  // 2. 淡蓝金黄昏晴空（清透天顶湛蓝 → 冰青过渡 → 暖杏香槟金霞）
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
  sky.addColorStop(0.0, '#5d9ce4');
  sky.addColorStop(0.28, '#8ec3f2');
  sky.addColorStop(0.56, '#c7e5fa');
  sky.addColorStop(0.78, '#f6dfb9');
  sky.addColorStop(1.0, '#f7c78e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.58);

  // 左上方暖金黄昏日光辉晕
  const sunGlow = ctx.createRadialGradient(240, 178, 12, 240, 178, 220);
  sunGlow.addColorStop(0.0, 'rgba(255, 250, 224, 0.95)');
  sunGlow.addColorStop(0.24, 'rgba(255, 232, 176, 0.72)');
  sunGlow.addColorStop(0.56, 'rgba(253, 206, 146, 0.32)');
  sunGlow.addColorStop(1.0, 'rgba(253, 206, 146, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h * 0.62);

  // 蓬松水彩卷云（上缘暖金奶白，下缘淡紫天蓝）
  const cloudBanks = [
    [140, 118, 92, 24], [218, 102, 74, 22], [358, 96, 110, 26],
    [458, 114, 88, 22], [584, 128, 96, 25], [292, 162, 78, 18], [496, 168, 86, 19],
  ];
  cloudBanks.forEach(([cx, cy, rx, ry]) => {
    paintWashDab(cx, cy + ry * 0.32, rx * 1.02, ry * 0.84, -0.04, '#b8cae8', 0.34);
    paintWashDab(cx - rx * 0.18, cy, rx * 0.78, ry * 0.82, 0.03, '#fff6e8', 0.62);
    paintWashDab(cx + rx * 0.22, cy + 2, rx * 0.68, ry * 0.74, -0.05, '#ffe8c6', 0.48);
    paintWashDab(cx - rx * 0.04, cy - ry * 0.22, rx * 0.56, ry * 0.58, 0.02, '#ffffff', 0.54);
  });

  // 3. 远景淡雾群山与柔和雪瓷廊亭轮廓（柔和连绵曲线，零尖锐几何硬角）
  const farHill = ctx.createLinearGradient(0, 228, 0, 326);
  farHill.addColorStop(0.0, 'rgba(138, 172, 218, 0.50)');
  farHill.addColorStop(1.0, 'rgba(218, 206, 208, 0.26)');
  ctx.fillStyle = farHill;
  ctx.beginPath();
  ctx.moveTo(0, 294);
  ctx.bezierCurveTo(118, 232, 212, 258, 322, 274);
  ctx.bezierCurveTo(438, 292, 548, 224, 676, 252);
  ctx.bezierCurveTo(720, 262, 750, 272, w, 268);
  ctx.lineTo(w, 336);
  ctx.lineTo(0, 336);
  ctx.closePath();
  ctx.fill();

  // 远景薄雾绿篱带与拱形白瓷园亭微影
  const hedgeMist = ctx.createLinearGradient(0, 280, 0, 342);
  hedgeMist.addColorStop(0.0, 'rgba(104, 146, 132, 0.55)');
  hedgeMist.addColorStop(1.0, 'rgba(72, 118, 96, 0.76)');
  ctx.fillStyle = hedgeMist;
  ctx.beginPath();
  ctx.moveTo(0, 314);
  ctx.bezierCurveTo(150, 286, 264, 298, 384, 304);
  ctx.bezierCurveTo(504, 308, 632, 284, w, 308);
  ctx.lineTo(w, 356);
  ctx.lineTo(0, 356);
  ctx.closePath();
  ctx.fill();

  // 远景右侧柔和圆顶白瓷园亭剪影（淡金受光与柔和拱门）
  ctx.save();
  ctx.globalAlpha = 0.56;
  ctx.fillStyle = '#eef4fb';
  ctx.beginPath();
  ctx.arc(544, 272, 24, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#dfeaf7';
  ctx.fillRect(520, 272, 48, 28);
  ctx.fillStyle = 'rgba(116, 146, 186, 0.45)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(529 + i * 15, 286, 4.5, Math.PI, 0);
    ctx.lineTo(533.5 + i * 15, 300);
    ctx.lineTo(524.5 + i * 15, 300);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 4. 中景玫瑰园绿茵草坪与雪瓷阳光庭院地坪
  const meadow = ctx.createLinearGradient(0, 326, 0, h);
  meadow.addColorStop(0.0, '#6aa179');
  meadow.addColorStop(0.42, '#518c67');
  meadow.addColorStop(0.82, '#3a6e52');
  meadow.addColorStop(1.0, '#2c5440');
  ctx.fillStyle = meadow;
  ctx.fillRect(0, 326, w, h - 326);

  // 草坪暖金黄昏光斑与湿润水彩笔触
  for (let i = 0; i < 28; i++) {
    const gx = rng() * w;
    const gy = 336 + rng() * 220;
    const isSun = rng() > 0.46;
    paintWashDab(
      gx,
      gy,
      26 + rng() * 58,
      7 + rng() * 14,
      (rng() - 0.5) * 0.16,
      isSun ? '#e6d899' : '#335d49',
      isSun ? 0.22 : 0.24
    );
  }

  // 喷泉环绕象牙石庭院广场（透视椭圆 + 暖光青影）
  const plazaGrad = ctx.createRadialGradient(360, 424, 34, 384, 434, 246);
  plazaGrad.addColorStop(0.0, '#f7f1e3');
  plazaGrad.addColorStop(0.58, '#e3e4df');
  plazaGrad.addColorStop(1.0, 'rgba(176, 198, 214, 0.18)');
  ctx.fillStyle = plazaGrad;
  ctx.beginPath();
  ctx.ellipse(384, 444, 252, 82, 0, 0, Math.PI * 2);
  ctx.fill();

  // 庭院前景散步石径光带
  ctx.save();
  ctx.fillStyle = 'rgba(246, 238, 224, 0.56)';
  ctx.beginPath();
  ctx.moveTo(318, 494);
  ctx.quadraticCurveTo(384, 488, 452, 494);
  ctx.lineTo(504, h);
  ctx.lineTo(266, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 5. 左右中后景粉蓝樱枫树冠剪影（左侧樱粉柔枝，右侧霜蓝樱枫，中段交融暖金天光）
  // 细腻树干与枝桠
  const drawBranch = (pts, width, color) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();
    ctx.restore();
  };
  drawBranch([[76, 368], [84, 294], [108, 226], [146, 178]], 13, 'rgba(84, 60, 56, 0.82)');
  drawBranch([[92, 266], [52, 212], [28, 174]], 7, 'rgba(92, 66, 62, 0.72)');
  drawBranch([[106, 234], [164, 206], [202, 188]], 5.5, 'rgba(96, 70, 68, 0.65)');
  drawBranch([[694, 366], [682, 292], [654, 220], [608, 168]], 13, 'rgba(66, 68, 86, 0.80)');
  drawBranch([[674, 268], [724, 216], [748, 174]], 7, 'rgba(72, 76, 98, 0.72)');
  drawBranch([[656, 228], [594, 198], [556, 184]], 5.5, 'rgba(78, 84, 108, 0.65)');

  // 左侧樱粉暖光树冠（多层水彩点染）
  const pinkCanopyPalette = ['#c97b9d', '#e49ab8', '#f5bfd3', '#fde1ea', '#ffe9cf', '#9e6a90'];
  for (let i = 0; i < 82; i++) {
    const t = rng();
    const cx = -18 + t * 268 + (rng() - 0.5) * 44;
    const cy = 24 + Math.pow(t, 0.85) * 145 + (rng() - 0.5) * 96;
    if (cy > 268) continue;
    const rx = 18 + rng() * 34;
    const ry = 13 + rng() * 24;
    const col = pinkCanopyPalette[Math.floor(rng() * pinkCanopyPalette.length)];
    paintWashDab(cx, cy, rx, ry, rng() * Math.PI, col, 0.38 + rng() * 0.34);
  }
  // 右侧霜蓝冰枫与淡紫樱树冠
  const blueCanopyPalette = ['#4e7fc2', '#6ea4df', '#98c7f3', '#cbe5fc', '#e2c4df', '#fce5d4'];
  for (let i = 0; i < 86; i++) {
    const t = rng();
    const cx = w + 18 - t * 282 + (rng() - 0.5) * 44;
    const cy = 22 + Math.pow(t, 0.85) * 150 + (rng() - 0.5) * 98;
    if (cy > 272) continue;
    const rx = 18 + rng() * 34;
    const ry = 13 + rng() * 24;
    const col = blueCanopyPalette[Math.floor(rng() * blueCanopyPalette.length)];
    paintWashDab(cx, cy, rx, ry, rng() * Math.PI, col, 0.38 + rng() * 0.34);
  }
  // 树冠逆光金边与散落飘瓣
  for (let i = 0; i < 36; i++) {
    const onLeft = i < 18;
    const px = onLeft ? 95 + rng() * 185 : 488 + rng() * 185;
    const py = 108 + rng() * 186;
    paintWashDab(
      px,
      py,
      3.5 + rng() * 4.5,
      1.8 + rng() * 2.4,
      rng() * Math.PI,
      onLeft ? '#ffe4ee' : '#dff1ff',
      0.72
    );
  }

  // 6. 画面视觉中心 · 雪瓷多层喷泉与飞溅水弧（x = 384）
  const fx = 384;

  // 喷泉底层落影
  paintWashDab(fx + 14, 434, 174, 48, 0, 'rgba(64, 92, 128, 0.28)', 1);

  // 外圈雪瓷雕花池壁基座（带左右光影立体过渡）
  const basinWallGrad = ctx.createLinearGradient(fx - 166, 396, fx + 166, 444);
  basinWallGrad.addColorStop(0.0, '#fbfdff');
  basinWallGrad.addColorStop(0.35, '#e8f0fa');
  basinWallGrad.addColorStop(0.72, '#bdd0e6');
  basinWallGrad.addColorStop(1.0, '#96aecb');
  ctx.fillStyle = basinWallGrad;
  ctx.beginPath();
  ctx.ellipse(fx, 422, 162, 42, 0, 0, Math.PI);
  ctx.lineTo(fx - 162, 398);
  ctx.ellipse(fx, 398, 162, 42, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();

  // 外缘雪瓷池唇与淡金细线饰边
  ctx.fillStyle = '#f8fbff';
  ctx.beginPath();
  ctx.ellipse(fx, 398, 164, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(218, 188, 114, 0.65)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(fx, 412, 160, 40, 0, 0.14, Math.PI - 0.14);
  ctx.stroke();

  // 喷泉碧蓝水池（清透蓝青渐变 + 暖金倒影 + 涟漪）
  const waterGrad = ctx.createRadialGradient(fx - 26, 390, 14, fx, 398, 152);
  waterGrad.addColorStop(0.0, '#d8f4ff');
  waterGrad.addColorStop(0.34, '#88ccf4');
  waterGrad.addColorStop(0.74, '#4c9ad8');
  waterGrad.addColorStop(1.0, '#3675b5');
  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.ellipse(fx, 398, 148, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // 池面暖金夕阳反光与同心涟漪
  paintWashDab(fx - 46, 398, 48, 10, -0.05, '#ffe7b8', 0.42);
  paintWashDab(fx + 52, 404, 42, 8, 0.04, '#d9f2ff', 0.36);
  ctx.save();
  ctx.strokeStyle = 'rgba(240, 250, 255, 0.52)';
  ctx.lineWidth = 1.6;
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    ctx.ellipse(fx, 398, 52 + r * 36, 11 + r * 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 中央雪瓷凹槽立柱（左暖白受光、右冷蓝背光）
  const pillarGrad = ctx.createLinearGradient(fx - 22, 0, fx + 22, 0);
  pillarGrad.addColorStop(0.0, '#ffffff');
  pillarGrad.addColorStop(0.42, '#eaf2fc');
  pillarGrad.addColorStop(0.78, '#b6cbe4');
  pillarGrad.addColorStop(1.0, '#8ba6c7');
  ctx.fillStyle = pillarGrad;
  ctx.beginPath();
  ctx.moveTo(fx - 24, 398);
  ctx.quadraticCurveTo(fx - 15, 342, fx - 12, 212);
  ctx.lineTo(fx + 12, 212);
  ctx.quadraticCurveTo(fx + 15, 342, fx + 24, 398);
  ctx.closePath();
  ctx.fill();

  // 三层雕花雪瓷水盘（每层含阴影底托、亮瓷盘沿与金线箍环）
  const tiers = [
    { y: 334, rx: 92, ry: 20, bowlH: 18 },
    { y: 274, rx: 62, ry: 14, bowlH: 14 },
    { y: 224, rx: 35, ry: 9, bowlH: 10 },
  ];
  tiers.forEach(({ y, rx, ry, bowlH }) => {
    const bowlGrad = ctx.createLinearGradient(fx - rx, y, fx + rx, y + bowlH);
    bowlGrad.addColorStop(0.0, '#f4f9ff');
    bowlGrad.addColorStop(0.45, '#d6e4f4');
    bowlGrad.addColorStop(1.0, '#8da8c9');
    ctx.fillStyle = bowlGrad;
    ctx.beginPath();
    ctx.ellipse(fx, y, rx, ry, 0, 0, Math.PI);
    ctx.quadraticCurveTo(fx, y + ry + bowlH, fx - rx, y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(fx, y, rx + 2, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(128, 204, 248, 0.78)';
    ctx.beginPath();
    ctx.ellipse(fx, y, rx * 0.88, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(220, 190, 118, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(fx, y + 3, rx * 0.96, ry * 0.88, 0, 0.12, Math.PI - 0.12);
    ctx.stroke();

    // 溢流垂帘水幕丝缕
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 246, 255, 0.62)';
    ctx.lineWidth = 1.8;
    for (let s = -4; s <= 4; s++) {
      const sx = fx + (s / 4.4) * rx * 0.86;
      ctx.beginPath();
      ctx.moveTo(sx, y + ry * 0.65);
      ctx.quadraticCurveTo(sx + s * 1.4, y + bowlH + 20, sx + s * 2.5, y + bowlH + 40);
      ctx.stroke();
    }
    ctx.restore();
  });

  // 喷泉顶冠冰晶宝瓶饰顶
  ctx.fillStyle = '#fffdf8';
  ctx.beginPath();
  ctx.ellipse(fx, 212, 11, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e4c370';
  ctx.beginPath();
  ctx.ellipse(fx, 222, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // 优雅对称的飞溅水弧（顶冠喷泉主水柱 + 三层交错抛物线水弧 + 冰白高光）
  const drawWaterArc = (x0, y0, cx1, cy1, x1, y1, width) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(148, 218, 255, 0.48)';
    ctx.lineWidth = width + 3.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx1, cy1, x1, y1);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(246, 252, 255, 0.88)';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx1, cy1, x1, y1);
    ctx.stroke();
    ctx.restore();
  };

  // 顶冠高耸水柱与轻盈外扬双弧
  drawWaterArc(fx, 202, fx - 6, 152, fx - 38, 224, 2.4);
  drawWaterArc(fx, 202, fx + 6, 152, fx + 38, 224, 2.4);
  drawWaterArc(fx, 202, fx - 14, 138, fx - 64, 272, 2.0);
  drawWaterArc(fx, 202, fx + 14, 138, fx + 64, 272, 2.0);

  // 中层与下层宽阔飞溅水弧落入主水池
  [-1, 1].forEach((dir) => {
    drawWaterArc(fx + dir * 24, 226, fx + dir * 64, 206, fx + dir * 82, 332, 2.1);
    drawWaterArc(fx + dir * 48, 274, fx + dir * 98, 252, fx + dir * 114, 396, 2.3);
    drawWaterArc(fx + dir * 76, 334, fx + dir * 124, 314, fx + dir * 134, 402, 2.0);
  });

  // 喷泉雾光、落水白浪与晶莹飞珠（含金色逆光亮点）
  paintWashDab(fx, 184, 32, 26, 0, '#ffffff', 0.42);
  [-134, -114, -78, 78, 114, 134].forEach((ox) => {
    paintWashDab(fx + ox, 400 + (Math.abs(ox) > 120 ? 3 : -2), 14, 5, 0, '#f2fbff', 0.72);
  });
  for (let i = 0; i < 58; i++) {
    const a = rng() * Math.PI * 2;
    const dist = rng();
    const dx = fx + Math.cos(a) * (18 + dist * 126);
    const dy = 160 + rng() * 244;
    if (Math.abs(dx - fx) > 48 + (dy - 160) * 0.48) continue;
    paintWashDab(
      dx,
      dy,
      1.6 + rng() * 2.2,
      1.6 + rng() * 2.2,
      0,
      rng() > 0.25 ? '#ffffff' : '#fff0c8',
      0.72 + rng() * 0.24
    );
  }

  // 7. 前景浓郁红玫瑰与雪白/霜蓝花丛（左右环抱，留出中路通透构图）
  const leafPalette = ['#1f4835', '#2e6347', '#44825c', '#6ba36e', '#26523d'];
  const bushAnchors = [
    // 左前景玫瑰灌木丛
    [48, 468, 128, 78], [138, 502, 132, 74], [222, 542, 108, 58], [26, 548, 118, 66],
    // 右前景玫瑰灌木丛
    [718, 468, 128, 78], [628, 504, 134, 72], [546, 544, 108, 56], [738, 550, 118, 66],
  ];
  bushAnchors.forEach(([bx, by, brx, bry]) => {
    for (let i = 0; i < 16; i++) {
      const lx = bx + (rng() - 0.5) * brx * 1.5;
      const ly = by + (rng() - 0.5) * bry * 1.4;
      paintWashDab(
        lx,
        ly,
        14 + rng() * 24,
        10 + rng() * 18,
        rng() * Math.PI,
        leafPalette[Math.floor(rng() * leafPalette.length)],
        0.58 + rng() * 0.30
      );
    }
  });

  // 手绘层次红玫瑰、柔粉玫瑰与雪瓷白玫瑰
  const crimsonRose = ['#7c0f2f', '#be123c', '#e43760', '#ffc2d1'];
  const blushRose = ['#a83459', '#db6688', '#f5a5bc', '#fff0f5'];
  const snowRose = ['#9cb4cf', '#dbe8f7', '#f7fbff', '#ffffff'];
  const frostRose = ['#4d7ec4', '#7db3ef', '#b8dcff', '#f0f8ff'];

  const rosePlacements = [
    // 左侧饱满红玫瑰花丛
    [54, 444, 16, crimsonRose], [98, 430, 14, blushRose], [136, 462, 17, crimsonRose],
    [78, 488, 18, crimsonRose], [122, 512, 15, snowRose], [176, 492, 16, crimsonRose],
    [214, 524, 14, blushRose], [42, 528, 17, crimsonRose], [94, 548, 16, crimsonRose],
    [156, 546, 15, crimsonRose], [198, 554, 13, snowRose], [250, 550, 12, frostRose],
    // 右侧红玫瑰与雪白霜蓝玫瑰呼应
    [714, 442, 16, crimsonRose], [666, 432, 14, snowRose], [630, 462, 17, crimsonRose],
    [688, 488, 18, crimsonRose], [642, 514, 15, blushRose], [588, 494, 16, crimsonRose],
    [552, 526, 14, crimsonRose], [728, 530, 17, crimsonRose], [674, 548, 16, crimsonRose],
    [612, 548, 15, snowRose], [568, 554, 13, blushRose], [520, 552, 12, frostRose],
  ];
  rosePlacements.forEach(([rx, ry, rr, pal]) => {
    paintRose(rx, ry, rr, pal);
  });

  // 8. 细腻水彩纸纹、轻笔触厚涂高光与画框柔和内阴影
  ctx.save();
  for (let i = 0; i < 160; i++) {
    const tx = rng() * w;
    const ty = rng() * h;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255, 250, 240, 0.08)' : 'rgba(92, 78, 66, 0.045)';
    ctx.fillRect(tx, ty, 8 + rng() * 28, 1.4 + rng() * 1.8);
  }
  ctx.restore();

  // 雕金画框凹槽投射的柔和内阴影（上左略深，右下柔和环境光遮蔽）
  const shadowTop = ctx.createLinearGradient(0, 0, 0, 42);
  shadowTop.addColorStop(0.0, 'rgba(38, 28, 22, 0.36)');
  shadowTop.addColorStop(0.45, 'rgba(54, 42, 34, 0.12)');
  shadowTop.addColorStop(1.0, 'rgba(54, 42, 34, 0)');
  ctx.fillStyle = shadowTop;
  ctx.fillRect(0, 0, w, 42);

  const shadowLeft = ctx.createLinearGradient(0, 0, 38, 0);
  shadowLeft.addColorStop(0.0, 'rgba(38, 28, 22, 0.30)');
  shadowLeft.addColorStop(0.5, 'rgba(54, 42, 34, 0.09)');
  shadowLeft.addColorStop(1.0, 'rgba(54, 42, 34, 0)');
  ctx.fillStyle = shadowLeft;
  ctx.fillRect(0, 0, 38, h);

  const shadowBottom = ctx.createLinearGradient(0, h, 0, h - 32);
  shadowBottom.addColorStop(0.0, 'rgba(32, 26, 22, 0.26)');
  shadowBottom.addColorStop(1.0, 'rgba(32, 26, 22, 0)');
  ctx.fillStyle = shadowBottom;
  ctx.fillRect(0, h - 32, w, 32);

  const shadowRight = ctx.createLinearGradient(w, 0, w - 30, 0);
  shadowRight.addColorStop(0.0, 'rgba(32, 26, 22, 0.22)');
  shadowRight.addColorStop(1.0, 'rgba(32, 26, 22, 0)');
  ctx.fillStyle = shadowRight;
  ctx.fillRect(w - 30, 0, 30, h);

  // 极细象牙纸内框高光边
  ctx.strokeStyle = 'rgba(255, 250, 238, 0.38)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 3. 手绘椭圆胡桃木调色盘 CanvasTexture（8 色颜料与调色晕染） */
function createWatercolorPaletteTex(THREE, tracker) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, sz, sz);
  grad.addColorStop(0, '#9a6b43');
  grad.addColorStop(0.5, '#7e5331');
  grad.addColorStop(1, '#613c20');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  // 柔和木纹
  ctx.strokeStyle = 'rgba(42, 22, 10, 0.20)';
  ctx.lineWidth = 2;
  for (let y = 10; y < sz; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(sz * 0.5, y + Math.sin(y * 0.1) * 8, sz, y);
    ctx.stroke();
  }

  // 8 块环状水彩颜料色块
  const paints = ['#1e40af', '#60a5fa', '#f8fafc', '#be123c', '#fda4af', '#e8c776', '#2e6f40', '#8b5e3c'];
  for (let i = 0; i < paints.length; i++) {
    const a = -0.35 + (i / (paints.length - 1)) * Math.PI * 1.45;
    const px = 128 + Math.cos(a) * 82;
    const py = 128 + Math.sin(a) * 76;
    ctx.fillStyle = paints[i];
    ctx.beginPath();
    ctx.ellipse(px, py, 16, 12, a, 0, Math.PI * 2);
    ctx.fill();
  }

  // 中央冰蓝淡彩调色晕痕
  const mix = ctx.createRadialGradient(132, 134, 4, 132, 134, 42);
  mix.addColorStop(0, 'rgba(186, 230, 253, 0.62)');
  mix.addColorStop(0.65, 'rgba(147, 197, 253, 0.25)');
  mix.addColorStop(1, 'rgba(147, 197, 253, 0)');
  ctx.fillStyle = mix;
  ctx.beginPath(); ctx.arc(132, 134, 42, 0, Math.PI * 2); ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 公爵府雪瓷玫瑰花园核心道具与微交互增强入口
 */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {}, interactables: [] };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'garden_props_layer';
  const rng = makeSeededRng(20260711);

  // 主石板步道顶面 y = 0.04（BoxGeometry(47.2, 0.12, 4.9) @ y=-0.02）
  const PATH_Y = 0.04;
  // 喷泉星芒圆台顶面 y = 0.055（CylinderGeometry(..., 0.09) @ y=0.01）
  const PLAZA_Y = 0.055;

  // 安全延迟事件队列（由 update 驱动，dispose 清空）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸/粗糙度贴图（严禁将 worldTex 共享贴图塞进 tracker.tex；安全兜底兼容无 DOM 冷启动）
  function safeGetTex(fn) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    try { return fn() || null; } catch (_) { return null; }
  }
  const woodBump = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);
  const woodRough = safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.wood);
  const ironBump = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const ironRough = safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const ashlarBump = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.ashlar);

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fe,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.80,
    clearcoatRoughness: 0.14,
  }));

  const whiteStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf1fa,
    bumpMap: ashlarBump,
    bumpScale: 0.016,
    roughness: 0.56,
    metalness: 0.06,
  }));

  const whiteIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef4fb,
    bumpMap: ironBump,
    bumpScale: 0.010,
    roughness: 0.36,
    metalness: 0.42,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d2534,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughnessMap: ironRough,
    roughness: 0.38,
    metalness: 0.85,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c472,
    roughness: 0.26,
    metalness: 0.88,
  }));

  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9844b,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x523523,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.70,
    metalness: 0.05,
  }));

  const honeyWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x865d3b,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const terracottaMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb4694a,
    roughness: 0.82,
    metalness: 0.04,
  }));

  const royalBlueVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.74,
    metalness: 0.06,
  }));

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const rainWetMats = [walnutMat, honeyWoodMat, whiteStoneMat];
  const baseRoughness = [0.70, 0.68, 0.56];

  /* ==========================================================================
   * 【一】英雄道具景 1 · 三姐妹午后红茶案（x = 2.15, z = 2.28，主步道南缘偏东，hero 与 props 机位同框黄金展位）
   * ========================================================================== */
  const teaAreaGroup = new THREE.Group();
  teaAreaGroup.name = 'garden_sisters_tea_area';
  group.add(teaAreaGroup);

  const laceTex = createLaceTableclothTex(THREE, tracker);
  const laceClothMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: laceTex,
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));

  // 1. 定制 LatheGeometry 巴洛克铸铁花腿雪瓷圆桌
  const teaTable = new THREE.Group();
  teaTable.position.set(2.15, PATH_Y, 2.28);

  const pedestalProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.25, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.068, 0.24),
    new THREE.Vector2(0.105, 0.40),
    new THREE.Vector2(0.058, 0.56),
    new THREE.Vector2(0.088, 0.67),
    new THREE.Vector2(0.16, 0.74),
    new THREE.Vector2(0.002, 0.75),
  ];
  const pedestalMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedestalProfile, 16)), whiteIronMat);
  pedestalMesh.castShadow = true;

  // 三爪巴洛克铸铁卷草脚撑
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const footCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.08, 0.16, Math.sin(a) * 0.08),
      new THREE.Vector3(Math.cos(a) * 0.26, 0.10, Math.sin(a) * 0.26),
      new THREE.Vector3(Math.cos(a) * 0.38, 0.025, Math.sin(a) * 0.38),
    ]);
    teaTable.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(footCurve, 10, 0.024, 6, false)), whiteIronMat));
  }

  // 雪瓷大理石圆桌面 + 香槟金雕边
  const tabletop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.59, 0.052, 28)), porcelainMat);
  tabletop.position.y = 0.76;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;

  const tableGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.618, 0.014, 8, 32)), goldMat);
  tableGoldRim.rotation.x = Math.PI * 0.5;
  tableGoldRim.position.y = 0.768;

  // 覆盖桌面的雪白蕾丝圆桌布 + 波浪垂坠褶边裙
  const clothTop = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.61, 28)), laceClothMat);
  clothTop.rotation.x = -Math.PI * 0.5;
  clothTop.position.y = 0.790;

  const skirtGeo = tracker.geo(new THREE.CylinderGeometry(0.615, 0.655, 0.22, 32, 4, true));
  const skPos = skirtGeo.attributes.position;
  for (let i = 0; i < skPos.count; i++) {
    const sx = skPos.getX(i);
    const sy = skPos.getY(i);
    const sz = skPos.getZ(i);
    const ang = Math.atan2(sz, sx);
    const drop = Math.max(0, (0.11 - sy) / 0.22);
    const wave = 1.0 + Math.sin(ang * 12.0) * 0.032 * drop;
    skPos.setX(i, sx * wave);
    skPos.setZ(i, sz * wave);
  }
  skPos.needsUpdate = true;
  skirtGeo.computeVertexNormals();
  const clothSkirt = new THREE.Mesh(skirtGeo, laceClothMat);
  clothSkirt.position.y = 0.682;

  teaTable.add(
    pedestalMesh,
    tabletop,
    tableGoldRim,
    clothTop,
    clothSkirt,
    H.createContactShadowDecal(tracker, { w: 1.65, d: 1.65, opacity: 0.44, y: 0.008 })
  );
  teaAreaGroup.add(teaTable);

  // 2. 三姐妹雪瓷下午茶具组（H.createTeaServiceSet：3 只茶杯 + 三层点心架 + 热气）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 1.02,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf8fbff,
    goldColor: 0xe6c472,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(2.15, PATH_Y + 0.794, 2.28);
  teaService.rotation.y = 0.28;
  teaAreaGroup.add(teaService);

  // 3. 三把巴洛克白漆铸铁花园茶椅（配皇家蓝天鹅绒软垫与接触阴影，错落围在西/东/南三侧）
  function buildBaroqueGardenChair(x, z, ry) {
    const cg = new THREE.Group();
    cg.position.set(x, PATH_Y, z);
    cg.rotation.y = ry;

    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.019, 0.44, 8));
    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, whiteIronMat);
      leg.position.set(lx, 0.22, lz);
      cg.add(leg);
    });
    const seatRing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.23, 0.038, 18)), whiteIronMat);
    seatRing.position.y = 0.45;
    seatRing.castShadow = true;
    const cushion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.215, 0.225, 0.042, 18)), royalBlueVelvetMat);
    cushion.position.y = 0.486;
    const cushionPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.008, 6, 18)), goldMat);
    cushionPiping.rotation.x = Math.PI * 0.5;
    cushionPiping.position.y = 0.502;

    const backOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.016, 8, 20)), whiteIronMat);
    backOuter.position.set(0, 0.76, -0.21);
    const backScroll = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.011, 6, 16)), goldMat);
    backScroll.position.set(0, 0.76, -0.21);
    [-0.17, 0.17].forEach((sx) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.36, 6)), whiteIronMat);
      post.position.set(sx, 0.62, -0.21);
      cg.add(post);
    });

    cg.add(
      seatRing,
      cushion,
      cushionPiping,
      backOuter,
      backScroll,
      H.createContactShadowDecal(tracker, { w: 0.74, d: 0.74, opacity: 0.38, y: 0.008 })
    );
    return cg;
  }
  teaAreaGroup.add(buildBaroqueGardenChair(1.36, 2.20, 1.38));   // 西侧椅（贝阿特丽丝位）
  teaAreaGroup.add(buildBaroqueGardenChair(2.88, 2.16, -1.28));  // 东侧椅（希尔维亚位）
  teaAreaGroup.add(buildBaroqueGardenChair(2.04, 2.98, Math.PI + 0.12)); // 南侧椅（爱丽丝位）

  // 4. 配套雪瓷雕花小边几 + 花园植物图鉴与手写茶会笔记（H.createDetailedBookstack）
  const sideTable = new THREE.Group();
  sideTable.position.set(3.48, PATH_Y, 2.58);
  const stStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.14, 0.54, 12)), whiteStoneMat);
  stStem.position.y = 0.27;
  const stTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.045, 0.54)), porcelainMat);
  stTop.position.y = 0.55;
  stTop.receiveShadow = true;
  const stTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.022, 0.56)), goldMat);
  stTrim.position.y = 0.535;
  sideTable.add(
    stStem,
    stTop,
    stTrim,
    H.createContactShadowDecal(tracker, { w: 0.96, d: 0.78, opacity: 0.40, y: 0.008, shape: 'rect' })
  );
  teaAreaGroup.add(sideTable);

  const floraBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.78,
    seed: 29,
    withShadow: true,
  });
  floraBooks.position.set(3.36, PATH_Y + 0.576, 2.58);
  floraBooks.rotation.y = -0.32;
  teaAreaGroup.add(floraBooks);

  /* ==========================================================================
   * 【二】英雄道具景 2 · 花园写生画架组（x = -1.55, z = 2.36，面向喷泉与庄园远景）
   * ========================================================================== */
  const easelAreaGroup = new THREE.Group();
  easelAreaGroup.name = 'garden_easel_area';
  group.add(easelAreaGroup);

  const easelGroup = new THREE.Group();
  easelGroup.position.set(-1.55, PATH_Y, 2.36);
  easelGroup.rotation.y = 0.34;

  // 定制胡桃木三脚画架（双前斜腿 + 后撑腿 + 托画横梁 + 黄铜卡扣）
  const frontLegGeo = tracker.geo(new THREE.BoxGeometry(0.052, 1.76, 0.048));
  [-0.36, 0.36].forEach((lx) => {
    const leg = new THREE.Mesh(frontLegGeo, walnutMat);
    leg.position.set(lx * 0.72, 0.85, 0.08);
    leg.rotation.z = lx > 0 ? 0.14 : -0.14;
    leg.rotation.x = -0.13;
    leg.castShadow = true;
    easelGroup.add(leg);
  });
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 1.72, 0.048)), walnutMat);
  backLeg.position.set(0, 0.82, -0.34);
  backLeg.rotation.x = 0.32;
  backLeg.castShadow = true;

  const midMast = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 1.48, 0.044)), honeyWoodMat);
  midMast.position.set(0, 1.06, -0.02);
  midMast.rotation.x = -0.13;

  const shelfBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.055, 0.11)), honeyWoodMat);
  shelfBar.position.set(0, 0.88, 0.14);
  shelfBar.rotation.x = -0.13;
  const shelfTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.018, 0.02)), goldMat);
  shelfTrim.position.set(0, 0.905, 0.19);
  const topClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.06, 0.09)), goldMat);
  topClamp.position.set(0, 1.74, -0.04);

  easelGroup.add(
    backLeg,
    midMast,
    shelfBar,
    shelfTrim,
    topClamp,
    H.createContactShadowDecal(tracker, { w: 1.42, d: 1.24, opacity: 0.42, y: 0.008 })
  );

  // H.createOrnateFramePainting 雕金外框 + 贴合未完成《雪瓷玫瑰园水彩》定制画布
  const easelPainting = H.createOrnateFramePainting(tracker, {
    width: 1.06,
    height: 0.80,
    frameWidth: 0.062,
    subject: 'estate',
    seed: 19,
    frameColor: 0xe2be68,
    withLightBar: false,
    withPointLight: false,
    scale: 1.0,
  });
  easelPainting.position.set(0, 1.32, 0.06);
  easelPainting.rotation.x = -0.13;

  const watercolorTex = createGardenWatercolorTex(THREE, tracker);
  if (watercolorTex) {
    const wcCanvas = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.86, 0.60)),
      tracker.mat(new THREE.MeshStandardMaterial({
        map: watercolorTex,
        roughness: 0.78,
        metalness: 0.02,
      }))
    );
    wcCanvas.position.set(0, 0, 0.042);
    easelPainting.add(wcCanvas);
  }
  easelGroup.add(easelPainting);
  easelAreaGroup.add(easelGroup);

  // 画架旁写生矮木凳 + 手绘调色盘 + 3 只玻璃颜料瓶 + 水彩画笔 + 洗笔水杯
  const paintStool = new THREE.Group();
  paintStool.position.set(-0.78, PATH_Y, 2.48);
  paintStool.rotation.y = -0.22;

  const stoolTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.27, 0.045, 16)), honeyWoodMat);
  stoolTop.position.y = 0.46;
  stoolTop.castShadow = true;
  stoolTop.receiveShadow = true;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.46, 8)), walnutMat);
    leg.position.set(Math.cos(a) * 0.16, 0.23, Math.sin(a) * 0.16);
    leg.rotation.z = Math.cos(a) * 0.10;
    leg.rotation.x = -Math.sin(a) * 0.10;
    paintStool.add(leg);
  }

  // 椭圆手绘木调色盘
  const paletteTex = createWatercolorPaletteTex(THREE, tracker);
  const paletteMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.16, 0.16, 0.012, 20)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: paletteTex, color: 0xffffff, roughness: 0.58 }))
  );
  paletteMesh.scale.set(1.22, 1, 0.88);
  paletteMesh.position.set(-0.06, 0.492, 0.04);
  paletteMesh.rotation.y = 0.45;
  paintStool.add(paletteMesh);

  // 3 只玻璃颜料瓶（普鲁士蓝、茜红、淡金）
  const glassBottleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef8ff, roughness: 0.10, metalness: 0.05, clearcoat: 1.0, transparent: true, opacity: 0.52,
  }));
  const pigmentSpecs = [
    { x: 0.12, z: -0.08, col: 0x1e40af },
    { x: 0.17, z: -0.01, col: 0xbe123c },
    { x: 0.11, z: 0.07,  col: 0xdcb45c },
  ];
  const bottleGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.026, 0.072, 10));
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.012, 0.022, 8));
  const inkGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.020, 0.042, 10));
  pigmentSpecs.forEach((ps) => {
    const outer = new THREE.Mesh(bottleGeo, glassBottleMat);
    outer.position.set(ps.x, 0.518, ps.z);
    const ink = new THREE.Mesh(inkGeo, tracker.mat(new THREE.MeshStandardMaterial({ color: ps.col, roughness: 0.35 })));
    ink.position.set(ps.x, 0.506, ps.z);
    const cork = new THREE.Mesh(corkGeo, honeyWoodMat);
    cork.position.set(ps.x, 0.562, ps.z);
    paintStool.add(ink, outer, cork);
  });

  // 雪瓷洗笔水杯 + 2 支斜插水彩细笔
  const rinseCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.038, 0.095, 14)), porcelainMat);
  rinseCup.position.set(-0.11, 0.530, -0.11);
  const rinseWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.042, 14)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.14 }))
  );
  rinseWater.rotation.x = -Math.PI * 0.5;
  rinseWater.position.set(-0.11, 0.568, -0.11);
  [-0.012, 0.014].forEach((bx, bi) => {
    const brush = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.006, 0.24, 6)), walnutMat);
    brush.position.set(-0.11 + bx, 0.59, -0.11 + (bi === 0 ? 0.01 : -0.01));
    brush.rotation.z = bi === 0 ? 0.28 : -0.22;
    paintStool.add(brush);
  });

  paintStool.add(
    stoolTop,
    rinseCup,
    rinseWater,
    H.createContactShadowDecal(tracker, { w: 0.78, d: 0.78, opacity: 0.40, y: 0.008 })
  );
  easelAreaGroup.add(paintStool);

  /* ==========================================================================
   * 【三】英雄道具景 3 · 定制锻铜长嘴浇花壶、雪瓷花盆、喷泉漂浮花瓣与 4 盏车床花灯
   * ========================================================================== */

  /** 定制 LatheGeometry 欧式锻铜长嘴莲蓬浇花壶 */
  function buildCopperWateringCan(x, y, z, ry) {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.rotation.y = ry;

    const canProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.155, 0.0),
      new THREE.Vector2(0.172, 0.07),
      new THREE.Vector2(0.152, 0.22),
      new THREE.Vector2(0.128, 0.32),
      new THREE.Vector2(0.138, 0.34),
      new THREE.Vector2(0.115, 0.34),
    ];
    const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(canProfile, 18)), copperMat);
    body.castShadow = true;

    const goldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.008, 6, 20)), goldMat);
    goldRing.rotation.x = Math.PI * 0.5;
    goldRing.position.y = 0.26;

    // 修长 S 弯长颈壶嘴 + 莲蓬洒水头
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, 0.07, 0),
      new THREE.Vector3(0.28, 0.14, 0),
      new THREE.Vector3(0.42, 0.28, 0),
      new THREE.Vector3(0.49, 0.35, 0),
    ]);
    const spout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 14, 0.017, 8, false)), copperMat);
    const roseHead = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.065, 12)), goldMat);
    roseHead.position.set(0.515, 0.375, 0);
    roseHead.rotation.z = 2.38;

    // 上弧提手 + 后把手
    const topHandleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.09, 0.32, 0),
      new THREE.Vector3(0.0, 0.48, 0),
      new THREE.Vector3(-0.14, 0.36, 0),
      new THREE.Vector3(-0.22, 0.18, 0),
      new THREE.Vector3(-0.15, 0.08, 0),
    ]);
    const handle = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(topHandleCurve, 18, 0.012, 8, false)), copperMat);

    cg.add(
      body,
      goldRing,
      spout,
      roseHead,
      handle,
      H.createContactShadowDecal(tracker, { w: 0.62, d: 0.48, opacity: 0.38, y: 0.008 })
    );
    return cg;
  }

  /** 定制 LatheGeometry 釉面雪瓷蓝金雕花盆（盛开霜白/酒红玫瑰，杜绝荧光亮粉） */
  function buildPorcelainRosePlanter(x, y, z, { style = 'frostBloom', tint = 0xf4f9ff, scale = 1.0, seed = 61 } = {}) {
    const ug = new THREE.Group();
    ug.position.set(x, y, z);

    const urnProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.18, 0.0),
      new THREE.Vector2(0.14, 0.08),
      new THREE.Vector2(0.11, 0.18),
      new THREE.Vector2(0.24, 0.34),
      new THREE.Vector2(0.26, 0.48),
      new THREE.Vector2(0.30, 0.54),
      new THREE.Vector2(0.27, 0.56),
    ];
    const urn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(urnProfile, 18)), porcelainMat);
    urn.castShadow = true;

    const blueBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.252, 0.014, 6, 20)), royalBlueVelvetMat);
    blueBand.rotation.x = Math.PI * 0.5;
    blueBand.position.y = 0.42;

    const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.292, 0.011, 6, 20)), goldMat);
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = 0.545;

    const bloom = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style,
      width: 0.72,
      height: 0.56,
      depth: 0.72,
      layers: 6,
      color: tint,
      seed,
      swayAmp: 0.045,
      withShadow: false,
    });
    bloom.position.y = 0.50;

    ug.add(
      urn,
      blueBand,
      goldRim,
      bloom,
      H.createContactShadowDecal(tracker, { w: 0.74, d: 0.74, opacity: 0.40, y: 0.008 })
    );
    if (scale !== 1.0) ug.scale.setScalar(scale);
    foliageItems.push(bloom);
    return ug;
  }

  // A. 喷泉东南边缘石坪园艺器物组（紧邻星芒圆台 x=2.35, z=-2.28，在 props & hero 机位均清晰可见）
  group.add(buildCopperWateringCan(2.12, PLAZA_Y, -2.06, -0.78));
  group.add(buildPorcelainRosePlanter(2.58, PATH_Y, -2.36, { style: 'frostBloom', tint: 0xf4f9ff, scale: 0.96, seed: 61 }));

  // 喷泉侧园艺小木箱（含修枝剪、麻绳卷与素陶花盆）
  const gardenCrate = new THREE.Group();
  gardenCrate.position.set(1.88, PATH_Y, -2.42);
  gardenCrate.rotation.y = 0.36;
  const crateMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.26, 0.38)), walnutMat);
  crateMesh.position.y = 0.13;
  crateMesh.castShadow = true;
  const pot1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.06, 0.14, 12)), terracottaMat);
  pot1.position.set(-0.14, 0.32, 0.02);
  const pot2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.055, 0.12, 12)), terracottaMat);
  pot2.position.set(0.06, 0.31, -0.04);
  pot2.rotation.z = 0.85;
  // 锻铁修枝剪（交叉剪刃 + 铜铆钉）
  [-0.28, 0.28].forEach((ang) => {
    const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.012, 0.028)), forgedIronMat);
    blade.position.set(0.16, 0.27, 0.08);
    blade.rotation.y = ang;
    gardenCrate.add(blade);
  });
  gardenCrate.add(
    crateMesh,
    pot1,
    pot2,
    H.createContactShadowDecal(tracker, { w: 0.78, d: 0.58, opacity: 0.38, y: 0.008, shape: 'rect' })
  );
  group.add(gardenCrate);

  // 茶案与画架旁各添一只釉面雪瓷花盆点缀层次
  group.add(buildPorcelainRosePlanter(4.62, PATH_Y, 2.52, { style: 'rose', tint: 0xdcb8c0, scale: 0.92, seed: 73 }));
  group.add(buildPorcelainRosePlanter(-2.34, PATH_Y, 2.54, { style: 'frostBloom', tint: 0xf2f8ff, scale: 0.92, seed: 83 }));

  // B. 东侧霜玫瑰白石花钵园艺角（x = 12.35, z = 2.38，供微交互 3 聚焦呼应）
  const eastRoseCorner = new THREE.Group();
  eastRoseCorner.name = 'garden_east_frost_rose_corner';
  group.add(eastRoseCorner);

  const frostUrnPedestal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.42, 0.76)), whiteStoneMat);
  frostUrnPedestal.position.set(12.35, PATH_Y + 0.21, 2.38);
  frostUrnPedestal.castShadow = true;
  frostUrnPedestal.receiveShadow = true;
  const frostUrnCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.07, 0.84)), porcelainMat);
  frostUrnCap.position.set(12.35, PATH_Y + 0.45, 2.38);
  const frostUrnShadow = H.createContactShadowDecal(tracker, { w: 1.18, d: 1.18, opacity: 0.42, y: PATH_Y + 0.008, shape: 'rect' });
  frostUrnShadow.position.set(12.35, PATH_Y + 0.008, 2.38);
  eastRoseCorner.add(frostUrnPedestal, frostUrnCap, frostUrnShadow);

  const heroFrostUrn = buildPorcelainRosePlanter(12.35, PATH_Y + 0.48, 2.38, {
    style: 'frostBloom',
    tint: 0xf6fbff,
    scale: 1.24,
    seed: 97,
  });
  eastRoseCorner.add(heroFrostUrn);
  eastRoseCorner.add(buildCopperWateringCan(11.68, PATH_Y, 2.46, 0.65));

  // C. 白石喷泉池面 28 片缓缓绕流旋转的漂浮雪白/绯红花瓣（InstancedMesh，零每帧 GC）
  const floatPetalCount = 28;
  const floatPetalGeo = tracker.geo(new THREE.PlaneGeometry(0.16, 0.14, 2, 2));
  floatPetalGeo.rotateX(-Math.PI * 0.5);
  const fpPos = floatPetalGeo.attributes.position;
  for (let i = 0; i < fpPos.count; i++) {
    const fx = fpPos.getX(i);
    fpPos.setY(i, fx * fx * 1.1);
  }
  fpPos.needsUpdate = true;
  floatPetalGeo.computeVertexNormals();

  const petalSpriteTex = safeGetTex(() => worldTex && typeof worldTex.leafSprite === 'function' && worldTex.leafSprite('petal'));
  const floatPetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: petalSpriteTex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.25,
    roughness: 0.48,
    side: THREE.DoubleSide,
  }));
  const floatPetalInst = new THREE.InstancedMesh(floatPetalGeo, floatPetalMat, floatPetalCount);
  const floatPetalData = [];
  const fpColors = [0xf8fbff, 0xfff1f2, 0xe11d48, 0xdbeafe, 0xfda4af];
  const initCol = new THREE.Color();
  for (let i = 0; i < floatPetalCount; i++) {
    const rad = 1.48 + rng() * 1.32;
    const ang = (i / floatPetalCount) * Math.PI * 2 + rng() * 0.35;
    floatPetalData.push({
      rad,
      ang,
      speed: (0.14 + rng() * 0.14) * (i % 3 === 0 ? -0.75 : 1.0),
      bobPhase: rng() * Math.PI * 2,
      sc: 0.85 + rng() * 0.55,
      spin: rng() * Math.PI * 2,
    });
    initCol.setHex(fpColors[i % fpColors.length]);
    floatPetalInst.setColorAt(i, initCol);
  }
  if (floatPetalInst.instanceColor) floatPetalInst.instanceColor.needsUpdate = true;
  floatPetalInst.position.set(0, 0.678, -4.2);
  group.add(floatPetalInst);

  // D. 4 盏车床雕花铸铁花灯（H.createCarvedLanternPost withLight: false，零新增 PointLight！）
  const glowDiscTex = safeGetTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());
  const lanternSpecs = [
    { x: 4.18,  z: 2.66,  style: 'curved',   height: 2.75, ry: Math.PI * 0.80, tag: 'tea' },
    { x: -2.96, z: 2.64,  style: 'curved',   height: 2.75, ry: 0.22,           tag: 'easel' },
    { x: 5.55,  z: -2.38, style: 'standing', height: 3.12, ry: 0.0,            tag: 'plaza' },
    { x: 13.38, z: 2.56,  style: 'curved',   height: 2.75, ry: Math.PI * 0.84, tag: 'rose' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.36, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  lanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffcf78,
      ironColor: 0x1c2433,
      goldTrim: true,
      withLight: false,
      withShadow: true,
      scale: 1.0,
    });
    post.position.set(spec.x, PATH_Y, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffd282,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.58 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.58 : 0;
    pool.position.set(spec.x + ox, PATH_Y + 0.012, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.55, tag: spec.tag });
  });

  /* ==========================================================================
   * 【四】R6 地面自然散落微细节（H.createGroundScatterCluster）
   * 散落白/红玫瑰花瓣、晨霜微雪粒、路缘碎石与画架旁风吹水彩速写页
   * ========================================================================== */
  const scatterSpecs = [
    // 白/绯红玫瑰落瓣：散落在茶案、画架、喷泉南缘与东侧霜玫瑰角
    { x: 2.25,  z: 1.82,  opts: { type: 'petals', count: 24, width: 3.0, depth: 1.5, scale: 1.0, y: PATH_Y + 0.010, seed: 101 } },
    { x: -1.48, z: 1.90,  opts: { type: 'petals', count: 20, radius: 1.65, scale: 0.96, y: PATH_Y + 0.010, seed: 107 } },
    { x: 0.15,  z: -0.75, opts: { type: 'petals', count: 22, width: 4.8, depth: 1.5, scale: 0.98, y: PLAZA_Y + 0.010, seed: 113 } },
    { x: 12.25, z: 1.88,  opts: { type: 'petals', count: 20, radius: 1.85, scale: 0.98, y: PATH_Y + 0.010, seed: 127 } },
    // 晨霜雪粒点缀花坛与草坪阴凉缘
    { x: 6.2,   z: 3.95,  opts: { type: 'snow', count: 14, width: 6.5, depth: 0.9, scale: 0.34, color: 0xf4f9ff, seed: 201 } },
    { x: -9.8,  z: 3.72,  opts: { type: 'snow', count: 14, width: 6.2, depth: 0.85, scale: 0.34, color: 0xf4f9ff, seed: 209 } },
    // 沿南北雪瓷路缘石缝隙的小碎鹅卵石
    { x: -11.5, z: 2.86,  opts: { type: 'pebbles', count: 24, width: 12.0, depth: 0.42, scale: 0.72, color: 0x8b9ab0, seed: 301 } },
    { x: 9.8,   z: 2.86,  opts: { type: 'pebbles', count: 24, width: 12.0, depth: 0.42, scale: 0.72, color: 0x8b9ab0, seed: 307 } },
    // 画架旁被晨风吹落的 4 张水彩速写稿纸（普鲁士蓝封纹）
    { x: -1.04, z: 1.88,  opts: { type: 'papers', count: 4, radius: 0.72, scale: 0.86, color: 0x1658eb, y: PATH_Y + 0.012, seed: 401 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  /* ==========================================================================
   * 【五】R8 3 处原著西幻轻小说质感 [E] 微交互（与 garden.js 既有交互/出口/NPC 全零重叠）
   *   1. garden_sisters_tea_table @ (2.15, 1.48)  r=1.60
   *   2. garden_watercolor_easel  @ (-1.55, 1.56) r=1.55
   *   3. garden_frost_rose_urn    @ (12.35, 1.45) r=1.70
   * ========================================================================== */
  const fxState = {
    teaBurstTimer: 0,
    teaBurstTotal: 4.4,
    teaDialogIdx: 0,

    easelBurstTimer: 0,
    easelBurstTotal: 4.2,
    easelDialogIdx: 0,

    roseBurstTimer: 0,
    roseBurstTotal: 4.0,
    roseDialogIdx: 0,
  };

  const teaTableLines = [
    '三只描金雪瓷杯里还留着温热的红茶，靠西那只照例放了两块方糖，大概是贝阿特丽丝方才来过。三层架最下层的莓果挞少了一角，不用猜也知道是谁顺手拿走的。',
    '蕾丝桌布边角压着一册翻开的《维斯特利亚庭院植物图鉴》，铜书签停在「白霜玫瑰」那一页。旁边的空白处记着几行细字：晨霜未融前剪枝，花瓣能多留三日清香。',
    '茶壶嘴轻轻吐出一缕白汽，混着庭院里湿润的玫瑰与松针气息。趁父亲和姐姐们还没忙完公文，先在这里慢悠悠喝完这一壶吧。',
  ];

  const easelLines = [
    '水彩纸上的雪瓷喷泉已经染出晨光，右下角的玫瑰拱廊却只落了几笔淡铅笔线。调色盘边缘的普鲁士蓝还带着微潮，画笔安静地浸在泛蓝的洗笔水里。',
    '翻开落在画架脚边的一张速写草纸，背面多了一幅歪歪扭扭的小人简笔画——银色长发配着一柄比人还高的木剑，落款处画了朵笨拙的小风铃草，一看就是爱丽丝的手笔。',
    '抬头比对了一眼前方的喷泉与远方覆雪的蓝顶尖塔。晨雾散得比预想中快，若是再不落笔，这抹刚好落在水柱上的淡金色就该溜走了。',
  ];

  const frostRoseLines = [
    '高脚雪瓷花钵里的霜玫瑰开得正静，最外圈雪白花瓣上还凝着细碎晨露，内蕊却透出一点沉静的酒红。旁边的锻铜长嘴浇花壶柄仍留着微凉的水珠。',
    '指尖轻拂过一片带着薄霜的花叶，冷意顺着纹路化开，在晨光里折出极淡的冰蓝微光。威斯特利亚的冬天向来漫长，唯独这几株被魔力温养过的玫瑰四季不谢。',
    '铜浇花壶嘴上挂着半片白花瓣，像是早起打理花园的老园丁特意留下的小装饰。往东再走几步便是练武场与府门，这里的清静刚好适合出门前喘一口气。',
  ];

  function addPropMarker(x, z, color) {
    const fm = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    fm.group.position.set(x, PATH_Y + 0.004, z);
    group.add(fm.group);
    interactMarkers.push(fm);
  }
  addPropMarker(2.15, 1.48, 0xfde68a);
  addPropMarker(-1.55, 1.56, 0x7dd3fc);
  addPropMarker(12.35, 1.45, 0xe0f2fe);

  const interactables = [
    {
      id: 'garden_sisters_tea_table',
      label: '三姐妹午后茶案',
      prompt: '按 [E] 驻足茶案 · 端详三姐妹的午后红茶与植物笔记',
      x: 2.15,
      z: 1.48,
      radius: 1.60,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.teaBurstTimer = fxState.teaBurstTotal;
        playSfx('chime');
        scheduleEvent(0.28, () => playSfx('paper'));
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.6, x: 2.15, y: 1.55, z: 2.28 });
        const msg = teaTableLines[fxState.teaDialogIdx % teaTableLines.length];
        fxState.teaDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'garden_watercolor_easel',
      label: '花园水彩画架',
      prompt: '按 [E] 凑近画架 · 端详未完成的雪瓷玫瑰园水彩',
      x: -1.55,
      z: 1.56,
      radius: 1.55,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.easelBurstTimer = fxState.easelBurstTotal;
        playSfx('paper');
        scheduleEvent(0.24, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: -1.55, y: 1.65, z: 2.36 });
        const msg = easelLines[fxState.easelDialogIdx % easelLines.length];
        fxState.easelDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'garden_frost_rose_urn',
      label: '白石花钵与霜玫瑰',
      prompt: '按 [E] 轻拂霜玫瑰 · 察看白石花钵与铜浇花壶',
      x: 12.35,
      z: 1.45,
      radius: 1.70,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.roseBurstTimer = fxState.roseBurstTotal;
        playSfx('crystal');
        scheduleEvent(0.26, () => playSfx('water'));
        triggerAtmospherePulse({ color: 0xbaf2ff, intensity: 3.5, x: 12.35, y: 1.45, z: 2.38 });
        const msg = frostRoseLines[fxState.roseDialogIdx % frostRoseLines.length];
        fxState.roseDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【六】零每帧 GC 动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  const tmpDummy = new THREE.Object3D();
  const reusableFlutterEnv = { windStrength: 0.3 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.28;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 驱动延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互氛围脉冲衰减
    let teaBoost = 0;
    if (fxState.teaBurstTimer > 0) {
      fxState.teaBurstTimer = Math.max(0, fxState.teaBurstTimer - safeDt);
      teaBoost = Math.sin((1 - fxState.teaBurstTimer / fxState.teaBurstTotal) * Math.PI);
    }
    let easelBoost = 0;
    if (fxState.easelBurstTimer > 0) {
      fxState.easelBurstTimer = Math.max(0, fxState.easelBurstTimer - safeDt);
      easelBoost = Math.sin((1 - fxState.easelBurstTimer / fxState.easelBurstTotal) * Math.PI);
    }
    let roseBoost = 0;
    if (fxState.roseBurstTimer > 0) {
      fxState.roseBurstTimer = Math.max(0, fxState.roseBurstTimer - safeDt);
      roseBoost = Math.sin((1 - fxState.roseBurstTimer / fxState.roseBurstTotal) * Math.PI);
    }

    // 3. 雨天露天木面/石面湿润高光微调
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.48, rain);
    }

    // 4. 4 盏车床雕花花灯烛芯微颤与地面暖琥珀光晕呼吸
    const warmLv = 0.26 + dusk * 0.70 + night * 1.05;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'tea' ? teaBoost
        : cl.tag === 'easel' ? easelBoost
          : cl.tag === 'rose' ? roseBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);

      const breath = 0.89 + 0.11 * Math.sin(elapsed * 4.4 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.54,
        (0.09 + warmLv * 0.16 + rain * 0.10 + tagBoost * 0.20) * breath
      );
    }

    // 5. 茶具袅袅热气（单调递增时钟防倒流）& 植物图鉴铜书签微动
    steamClock += safeDt * (1.0 + teaBoost * 0.95);
    teaService.update(steamClock);
    floraBooks.update(elapsed);

    // 6. 喷泉池面 28 片漂浮白/绯红玫瑰花瓣缓缓绕旋起伏
    for (let i = 0; i < floatPetalCount; i++) {
      const pd = floatPetalData[i];
      const a = pd.ang + elapsed * pd.speed;
      const px = Math.cos(a) * pd.rad;
      const pz = Math.sin(a) * pd.rad;
      const py = Math.sin(elapsed * 1.9 + pd.bobPhase) * 0.012;
      tmpDummy.position.set(px, py, pz);
      tmpDummy.rotation.set(
        Math.sin(elapsed * 1.4 + pd.bobPhase) * 0.08,
        pd.spin + elapsed * 0.35,
        Math.cos(elapsed * 1.3 + pd.bobPhase) * 0.08
      );
      tmpDummy.scale.setScalar(pd.sc);
      tmpDummy.updateMatrix();
      floatPetalInst.setMatrixAt(i, tmpDummy.matrix);
    }
    floatPetalInst.instanceMatrix.needsUpdate = true;

    // 7. 花盆叶簇与地面落瓣/速写稿纸随风轻颤（复用对象零 GC）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    reusableFlutterEnv.windStrength = (teaBoost > 0.05 || easelBoost > 0.05 || roseBoost > 0.05)
      ? Math.max(wind, 0.56)
      : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, reusableFlutterEnv);
    }

    // 8. 地面微交互光环提示符
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    if (group.parent) {
      group.parent.remove(group);
    }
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
