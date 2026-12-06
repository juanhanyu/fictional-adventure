/**
 * garden.js — 公爵府 · 雪瓷玫瑰花园 (Vesteria Manor Snow-Porcelain Rose Garden)
 * 《转生千金～到了异世界就要悠闲地生活》高精 HD-2D 3D 场景模块
 * 5 阶段打磨：精制 → 再精细化 → 高质量化 → 创意化 → 检查（含 1920×1080 视觉精修与 V3 细节升级：全量石板小路与左下白石台面精准排花零穿模、直立尖锥风铃草全面替换为柔和交叉 Alpha 手绘风铃草/野花草簇卡片、前景与凉亭玫瑰升级为柔和多片花瓣簇、外移双前景铁艺路灯绝不切割爱丽丝与玫瑰花亭）
 */

export const SCENE_META = {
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

/** 圆润贝塞尔勺形弧曲花瓣原型（彻底替代方角折纸 PlaneGeometry） */
function buildGardenRoundedPetalProto(THREE, pw, ph, cupDepth, curlBack = 0.0) {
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

/** R7 精修：圆润多片花瓣立体玫瑰花簇几何体（贝塞尔圆头勺形瓣 + 柔光花心至瓣缘渐变 + 球面法线，告别折纸方角！） */
function createMultiPetalRoseGeo(THREE, tracker, multiHead = true, H = null) {
  const positions = [];
  const colors = [];
  const indices = [];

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
      { pos: [0, 0.34, 0], rot: [0.08, 0.2, -0.05], sc: 1.08 },
      { pos: [-0.14, 0.25, 0.09], rot: [0.28, 0.85, 0.24], sc: 0.86 },
      { pos: [0.13, 0.27, -0.08], rot: [-0.22, 2.25, -0.24], sc: 0.90 },
    ]
    : [
      { pos: [0, 0.02, 0], rot: [0.12, 0.0, 0.0], sc: 1.10 },
      { pos: [0.11, -0.03, 0.07], rot: [0.35, 1.4, -0.22], sc: 0.80 },
    ];

  const rings = [
    { count: 4, r: 0.022, pw: 0.076, ph: 0.092, tilt: 0.40, yOff: 0.015, angOff: 0.0, cup: 0.022, shade: 0.78 },
    { count: 5, r: 0.046, pw: 0.104, ph: 0.120, tilt: 0.82, yOff: 0.005, angOff: 0.35, cup: 0.028, shade: 0.94 },
    { count: 6, r: 0.066, pw: 0.120, ph: 0.130, tilt: 1.20, yOff: -0.007, angOff: 0.68, cup: 0.030, shade: 1.06 },
  ];

  const ringProtos = rings.map((rg) => buildGardenRoundedPetalProto(THREE, rg.pw, rg.ph, rg.cup, rg.cup * 0.26));

  heads.forEach((hd) => {
    eul.set(hd.rot[0], hd.rot[1], hd.rot[2]);
    qRot.setFromEuler(eul);
    tVec.set(hd.pos[0], hd.pos[1], hd.pos[2]);
    sVec.setScalar(hd.sc);
    headMat.compose(tVec, qRot, sVec);

    rings.forEach((rg, ri) => {
      const proto = ringProtos[ri];
      const bPos = proto.attributes.position;
      const bIdx = proto.index ? proto.index.array : null;
      for (let k = 0; k < rg.count; k++) {
        const ang = (k / rg.count) * Math.PI * 2 + rg.angOff;
        const vOffset = positions.length / 3;

        eul.set(rg.tilt, ang, 0, 'YXZ');
        qRot.setFromEuler(eul);
        tVec.set(Math.sin(ang) * rg.r, rg.yOff, Math.cos(ang) * rg.r);
        sVec.set(1, 1, 1);
        localMat.compose(tVec, qRot, sVec);
        petalMat.multiplyMatrices(headMat, localMat);

        for (let vi = 0; vi < bPos.count; vi++) {
          const ly = bPos.getY(vi);
          const tipT = Math.max(0, Math.min(1, ly / rg.ph));
          tmpV.set(bPos.getX(vi), ly, bPos.getZ(vi)).applyMatrix4(petalMat);
          positions.push(tmpV.x, tmpV.y, tmpV.z);
          const lum = rg.shade * (0.86 + tipT * 0.20);
          colors.push(Math.min(1.12, lum), Math.min(1.12, lum * 0.98), Math.min(1.12, lum * 1.00));
        }
        if (bIdx) {
          for (let ii = 0; ii < bIdx.length; ii++) indices.push(bIdx[ii] + vOffset);
        } else {
          for (let ii = 0; ii < bPos.count; ii++) indices.push(ii + vOffset);
        }
      }
    });
  });

  ringProtos.forEach((p) => p.dispose());
  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  if (H && typeof H.applySphericalFoliageNormals === 'function') {
    H.applySphericalFoliageNormals(geo, { x: 0, y: multiHead ? 0.28 : 0.0, z: 0 }, {
      upBias: 0.08,
      writeVertexAO: false,
    });
  } else {
    geo.computeVertexNormals();
  }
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

/** P1-2：手绘植物叶脉与明暗渐变贴图（用于攀爬玫瑰叶/常春藤/紫藤托叶，自然融入雪瓷柱体，告别剪纸硬边！） */
function createPaintedLeafVeinTex(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 128;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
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

/** P2-2：程序化湿润黑腐殖花坛土漫反射 + 凹凸 + 粗糙度纹理（彻底告别平涂巧克力棕泥巴！） */
function createHumusSoilTextures(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) {
    return { map: null, bumpMap: null, roughnessMap: null };
  }
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');

  const bc = document.createElement('canvas');
  bc.width = sz; bc.height = sz;
  const bg = bc.getContext('2d');

  const rc = document.createElement('canvas');
  rc.width = sz; rc.height = sz;
  const rg = rc.getContext('2d');

  g.fillStyle = '#2d2118';
  g.fillRect(0, 0, sz, sz);
  bg.fillStyle = '#787878';
  bg.fillRect(0, 0, sz, sz);
  rg.fillStyle = '#dedede';
  rg.fillRect(0, 0, sz, sz);

  const rng = makeRng(66413);
  const humusPalette = ['#221811', '#35261b', '#412f21', '#291e16', '#3d2c1e', '#263620', '#4c3828'];
  for (let i = 0; i < 1600; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const rx = 1.4 + rng() * 5.8;
    const ry = 1.1 + rng() * 4.2;
    const ang = rng() * Math.PI * 2;
    const col = humusPalette[Math.floor(rng() * humusPalette.length)];
    const bumpV = Math.round(62 + rng() * 178);
    const roughV = Math.round(182 + rng() * 70);
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const x = px + ox * sz;
        const y = py + oy * sz;
        if (x < -12 || x > sz + 12 || y < -12 || y > sz + 12) continue;
        g.save();
        g.translate(x, y);
        g.rotate(ang);
        g.fillStyle = col;
        g.beginPath();
        g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();

        if (i % 2 === 0) {
          bg.fillStyle = `rgb(${bumpV},${bumpV},${bumpV})`;
          bg.beginPath();
          bg.arc(x, y, rx * 0.72, 0, Math.PI * 2);
          bg.fill();
          rg.fillStyle = `rgb(${roughV},${roughV},${roughV})`;
          rg.beginPath();
          rg.arc(x, y, rx * 0.85, 0, Math.PI * 2);
          rg.fill();
        }
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 2);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 2);
  if ('NoColorSpace' in THREE) bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 2);
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.needsUpdate = true;

  return {
    map: tracker.tex(map),
    bumpMap: tracker.tex(bumpMap),
    roughnessMap: tracker.tex(roughnessMap),
  };
}

/** V4 + R7：三裂心形欧式常春藤/攀爬月季立体叶片几何体（完整叶脉 UV + 叶柄至叶尖柔和渐变 + 球面法线） */
function createIvyLeafGeo(THREE, tracker, H = null) {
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
  const uvs = new Float32Array(pos.count * 2);
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.min(1, Math.max(0, -y / 0.175));
    uvs[i * 2] = Math.max(0, Math.min(1, 0.5 + x / 0.18));
    uvs[i * 2 + 1] = t;
    // 中脉微折 + 柔和勺状叶面弧度
    const z = -Math.abs(x) * 0.24 + Math.sin(t * Math.PI) * 0.026;
    pos.setZ(i, z);
    const gLum = 0.76 + t * 0.30;
    cols[i * 3] = Math.min(1.08, gLum * 0.94);
    cols[i * 3 + 1] = Math.min(1.12, gLum * 1.04);
    cols[i * 3 + 2] = Math.min(1.06, gLum * 0.92);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  if (H && typeof H.applySphericalFoliageNormals === 'function') {
    H.applySphericalFoliageNormals(geo, { x: 0, y: -0.08, z: -0.07 }, {
      upBias: 0.10,
      writeVertexAO: false,
    });
  } else {
    geo.computeVertexNormals();
  }
  return tracker.geo(geo);
}

/** V4 + R7：紫藤顶端羽状小叶几何体（完整叶脉 UV + 渐变顶点色 + 球面法线） */
function createWisteriaLeafletGeo(THREE, tracker, H = null) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.quadraticCurveTo(0.055, -0.05, 0.042, -0.13);
  sh.quadraticCurveTo(0.022, -0.19, 0, -0.23);
  sh.quadraticCurveTo(-0.022, -0.19, -0.042, -0.13);
  sh.quadraticCurveTo(-0.055, -0.05, 0, 0);
  const geo = new THREE.ShapeGeometry(sh, 4);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.min(1, Math.max(0, -y / 0.23));
    uvs[i * 2] = Math.max(0, Math.min(1, 0.5 + x / 0.11));
    uvs[i * 2 + 1] = t;
    pos.setZ(i, -Math.abs(x) * 0.22 + Math.sin(t * Math.PI) * 0.022);
    const gLum = 0.78 + t * 0.28;
    cols[i * 3] = Math.min(1.08, gLum * 0.94);
    cols[i * 3 + 1] = Math.min(1.12, gLum * 1.04);
    cols[i * 3 + 2] = Math.min(1.06, gLum * 0.92);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  if (H && typeof H.applySphericalFoliageNormals === 'function') {
    H.applySphericalFoliageNormals(geo, { x: 0, y: -0.10, z: -0.06 }, {
      upBias: 0.10,
      writeVertexAO: false,
    });
  } else {
    geo.computeVertexNormals();
  }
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

/** Fix-Wave-2A：明亮雪瓷浅灰 / 象牙白欧式古典拼花石板（漫反射 + Sobel 法线 + 哑光粗糙度，彻底告别脏紫发糊！） */
function createPorcelainFlagstoneTextures(THREE, tracker) {
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');

  const hSz = 256;
  const hc = document.createElement('canvas');
  hc.width = hSz; hc.height = hSz;
  const hg = hc.getContext('2d');

  const rc = document.createElement('canvas');
  rc.width = hSz; rc.height = hSz;
  const rg = rc.getContext('2d');

  // 浅暖灰白石缝底色
  g.fillStyle = '#c4cdd9';
  g.fillRect(0, 0, sz, sz);
  hg.fillStyle = '#383838';
  hg.fillRect(0, 0, hSz, hSz);
  rg.fillStyle = '#e0e0e0';
  rg.fillRect(0, 0, hSz, hSz);

  const rng = makeRng(314159);
  const stonePalette = ['#eef2f7', '#f4f1ea', '#e7edf5', '#f1f3f6', '#e4ebf3', '#f6f4ee'];
  const rows = 4;
  const cols = 4;
  const cellW = sz / cols;
  const cellH = sz / rows;

  for (let row = 0; row < rows; row++) {
    const stagger = (row % 2) * (cellW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x0 = col * cellW + stagger;
      const y0 = row * cellH;
      const pad = 4.5;
      const bw = cellW - pad * 2;
      const bh = cellH - pad * 2;
      const baseHex = stonePalette[(row * 3 + ((col + 8) % cols) + Math.floor(rng() * 2)) % stonePalette.length];

      for (const ox of [0, -sz, sz]) {
        const px = x0 + ox + pad;
        if (px + bw < -8 || px > sz + 8) continue;

        // 明亮雪瓷象牙白石板主体与极柔微明暗过渡
        const grad = g.createLinearGradient(px, y0 + pad, px + bw, y0 + pad + bh);
        grad.addColorStop(0.0, baseHex);
        grad.addColorStop(0.55, '#f2f4f8');
        grad.addColorStop(1.0, '#dfe6f0');
        g.fillStyle = grad;
        g.fillRect(px, y0 + pad, bw, bh);

        // 古典内嵌极细冰灰装饰线框
        g.strokeStyle = 'rgba(164, 178, 198, 0.34)';
        g.lineWidth = 1.6;
        g.strokeRect(px + 6, y0 + pad + 6, bw - 12, bh - 12);

        // 上左斜角浅高光 + 下右柔和石沿压线
        g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        g.lineWidth = 2.0;
        g.beginPath();
        g.moveTo(px + 1, y0 + pad + bh - 1);
        g.lineTo(px + 1, y0 + pad + 1);
        g.lineTo(px + bw - 1, y0 + pad + 1);
        g.stroke();

        // 对应高度与粗糙度场
        const hLum = Math.round(196 + rng() * 34);
        hg.fillStyle = `rgb(${hLum},${hLum},${hLum})`;
        hg.fillRect(px * 0.5, (y0 + pad) * 0.5, bw * 0.5, bh * 0.5);

        const rLum = Math.round(192 + rng() * 32);
        rg.fillStyle = `rgb(${rLum},${rLum},${rLum})`;
        rg.fillRect(px * 0.5, (y0 + pad) * 0.5, bw * 0.5, bh * 0.5);
      }
    }
  }

  // 细腻自然石材矿物微颗粒与极浅香槟斑纹（零脏紫暗斑）
  for (let i = 0; i < 1400; i++) {
    const sx = rng() * sz;
    const sy = rng() * sz;
    const sw = 1.5 + rng() * 4.5;
    const sh = 1.5 + rng() * 4.0;
    g.fillStyle = rng() > 0.45 ? 'rgba(255,255,255,0.22)' : 'rgba(155,168,186,0.10)';
    g.fillRect(sx, sy, sw, sh);
  }

  // Sobel 高度场转法线
  const hImg = hg.getImageData(0, 0, hSz, hSz).data;
  const nc = document.createElement('canvas');
  nc.width = hSz; nc.height = hSz;
  const ng = nc.getContext('2d');
  const nImg = ng.createImageData(hSz, hSz);
  const dst = nImg.data;
  const str = 1.65;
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
  map.repeat.set(16, 2.5);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(16, 2.5);
  if ('NoColorSpace' in THREE) normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(16, 2.5);
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.needsUpdate = true;

  return { map: tracker.tex(map), normalMap: tracker.tex(normalMap), roughnessMap: tracker.tex(roughnessMap) };
}

/** Fix-Wave-2A：吉卜力暖嫩绿层次草坪肌理贴图 + 微草丝法线（彻底取代平涂暗军绿草坪板！） */
function createGhibliLawnTextures(THREE, tracker) {
  const sz = 512;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');

  const hSz = 256;
  const hc = document.createElement('canvas');
  hc.width = hSz; hc.height = hSz;
  const hg = hc.getContext('2d');

  // 暖嫩春日草坪主基调（告别暗沉军绿）
  g.fillStyle = '#5c9a47';
  g.fillRect(0, 0, sz, sz);
  hg.fillStyle = '#787878';
  hg.fillRect(0, 0, hSz, hSz);

  const rng = makeRng(271828);

  // 1. 柔和多层阳光暖嫩绿与微荫翠绿草斑（环绕绘制确保四边无缝）
  const patchPalette = [
    { col: 'rgba(138, 198, 92, 0.34)', rMin: 34, rMax: 78 },
    { col: 'rgba(116, 182, 82, 0.30)', rMin: 28, rMax: 66 },
    { col: 'rgba(72, 134, 62, 0.26)',  rMin: 32, rMax: 70 },
    { col: 'rgba(168, 214, 108, 0.22)', rMin: 20, rMax: 48 },
    { col: 'rgba(64, 118, 64, 0.20)',  rMin: 24, rMax: 52 },
  ];
  for (let i = 0; i < 68; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const spec = patchPalette[i % patchPalette.length];
    const rad = spec.rMin + rng() * (spec.rMax - spec.rMin);
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const cx = px + ox * sz;
        const cy = py + oy * sz;
        if (cx + rad < 0 || cx - rad > sz || cy + rad < 0 || cy - rad > sz) continue;
        const grad = g.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
        grad.addColorStop(0.0, spec.col);
        grad.addColorStop(1.0, 'rgba(92, 154, 71, 0)');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(cx, cy, rad, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  // 2. 细腻手绘吉卜力草叶笔触与高度凹凸
  const bladeCols = ['#7fc058', '#68ab4c', '#4c8b42', '#95cd68', '#569445', '#a7d678'];
  for (let i = 0; i < 2800; i++) {
    const bx = rng() * sz;
    const by = rng() * sz;
    const len = 6 + rng() * 12;
    const ang = -Math.PI * 0.5 + (rng() - 0.5) * 0.9;
    const ex = bx + Math.cos(ang) * len;
    const ey = by + Math.sin(ang) * len;
    const col = bladeCols[Math.floor(rng() * bladeCols.length)];
    const lum = Math.round(92 + rng() * 120);

    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const sx = bx + ox * sz, sy = by + oy * sz;
        if (sx < -16 || sx > sz + 16 || sy < -16 || sy > sz + 16) continue;
        g.strokeStyle = col;
        g.lineWidth = 1.1 + rng() * 1.1;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(ex + ox * sz, ey + oy * sz);
        g.stroke();

        if (i % 2 === 0) {
          hg.strokeStyle = `rgb(${lum},${lum},${lum})`;
          hg.lineWidth = 1.0;
          hg.beginPath();
          hg.moveTo(sx * 0.5, sy * 0.5);
          hg.lineTo((ex + ox * sz) * 0.5, (ey + oy * sz) * 0.5);
          hg.stroke();
        }
      }
    }
  }

  // 3. 零星柔美小雏菊/三叶草浅斑点缀
  for (let i = 0; i < 42; i++) {
    const fx = rng() * sz;
    const fy = rng() * sz;
    g.fillStyle = rng() > 0.35 ? 'rgba(252, 248, 224, 0.45)' : 'rgba(196, 228, 255, 0.36)';
    g.beginPath();
    g.arc(fx, fy, 1.4 + rng() * 1.6, 0, Math.PI * 2);
    g.fill();
  }

  // Sobel 生成细腻草丝微法线
  const hImg = hg.getImageData(0, 0, hSz, hSz).data;
  const nc = document.createElement('canvas');
  nc.width = hSz; nc.height = hSz;
  const ng = nc.getContext('2d');
  const nImg = ng.createImageData(hSz, hSz);
  const dst = nImg.data;
  const str = 1.45;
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
  map.repeat.set(16, 10);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(16, 10);
  if ('NoColorSpace' in THREE) normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.needsUpdate = true;

  return { map: tracker.tex(map), normalMap: tracker.tex(normalMap) };
}

/** Fix-Wave-2A：严格贴合八角围栏内径的圆形清澈冰蓝喷泉水体（彻底消灭死黑直角矩形假水面！） */
function createCircularFountainWater(THREE, tracker, radius = 3.38) {
  const geo = tracker.geo(new THREE.CircleGeometry(radius, 48));
  geo.rotateX(-Math.PI * 0.5);

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uRadius: { value: radius },
      uSplashR: { value: 2.38 },
      uRippleTime: { value: -10.0 },
      uDusk: { value: 0.0 },
      uNight: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vLocalXZ;
      varying vec3 vWorldPos;
      void main() {
        vLocalXZ = position.xz;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uRadius;
      uniform float uSplashR;
      uniform float uRippleTime;
      uniform float uDusk;
      uniform float uNight;
      varying vec2 vLocalXZ;
      varying vec3 vWorldPos;

      void main() {
        float r = length(vLocalXZ);
        float rn = clamp(r / uRadius, 0.0, 1.0);
        float t = uTime;

        // 1. 冰青 #7fd4ff -> 清澈海蓝渐变（中心底座周围与浅岸清亮，中圈蔚蓝通透，绝不发黑！）
        vec3 shallowCyan = vec3(0.498, 0.831, 1.000); // #7fd4ff
        vec3 midAzure    = vec3(0.220, 0.640, 0.920);
        vec3 deepSea     = vec3(0.095, 0.370, 0.675);
        float depthBand = sin(rn * 3.14159);
        vec3 waterCol = mix(shallowCyan, midAzure, smoothstep(0.08, 0.55, rn));
        waterCol = mix(waterCol, deepSea, depthBand * 0.42);

        // 2. 双层流动焦散涟漪纹（Caustics）
        vec2 p = vLocalXZ * 2.1;
        float c1 = sin(p.x * 1.7 + t * 1.45 + cos(p.y * 1.5 - t * 1.15));
        float c2 = cos(p.y * 1.9 - t * 1.30 + sin(p.x * 1.4 + t * 1.05));
        float caustic = pow(max(0.0, 0.5 + 0.5 * c1 * c2), 3.0);
        waterCol += vec3(0.58, 0.90, 1.0) * caustic * 0.24;

        // 3. 解析水波微法线 + 清澈天空菲涅耳光泽与柔和高光
        float ang = atan(vLocalXZ.y, vLocalXZ.x);
        float w1 = sin(r * 7.5 - t * 3.1 + sin(ang * 4.0) * 0.6);
        float w2 = cos(vLocalXZ.x * 4.6 + vLocalXZ.y * 3.9 + t * 2.3);
        vec3 N = normalize(vec3((w1 * 0.5 + w2 * 0.5) * 0.085, 1.0, (w2 * 0.5 - w1 * 0.5) * 0.085));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = 0.14 + 0.56 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.8);
        vec3 skyRefl = mix(vec3(0.84, 0.94, 1.0), vec3(1.0, 0.84, 0.72), uDusk * 0.65);
        skyRefl = mix(skyRefl, vec3(0.32, 0.54, 0.85), uNight * 0.78);
        waterCol = mix(waterCol, skyRefl, fresnel * 0.44);

        vec3 L = normalize(vec3(-0.35, 0.72, 0.55));
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 72.0) * 0.62;
        waterCol += vec3(1.0, 0.99, 0.95) * spec;

        // 4. 8 处水柱落水点持续柔和白色微涟漪圆环 + 细白水沫环
        float splashFoam = 0.0;
        for (int i = 0; i < 8; i++) {
          float sa = float(i) * 0.78539816;
          vec2 sp = vec2(cos(sa), sin(sa)) * uSplashR;
          float d = length(vLocalXZ - sp);
          float ph1 = fract(t * 0.85 + float(i) * 0.17);
          float ph2 = fract(t * 0.85 + float(i) * 0.17 + 0.5);
          float r1 = smoothstep(0.055, 0.0, abs(d - (0.08 + ph1 * 0.44))) * (1.0 - ph1);
          float r2 = smoothstep(0.048, 0.0, abs(d - (0.06 + ph2 * 0.36))) * (1.0 - ph2) * 0.72;
          float core = exp(-d * d * 42.0) * (0.48 + 0.16 * sin(t * 6.0 + float(i) * 2.1));
          splashFoam += (r1 * 0.48 + r2 * 0.36 + core * 0.45);
        }
        waterCol = mix(waterCol, vec3(0.95, 0.99, 1.0), clamp(splashFoam, 0.0, 0.78));

        // 5. 中心立柱与八角池壁柔和亮岸边线
        float innerFoam = exp(-pow((r - 0.92) * 5.2, 2.0)) * (0.28 + 0.12 * sin(ang * 8.0 + t * 2.2));
        float rimShimmer = smoothstep(0.84, 0.98, rn) * (0.16 + 0.08 * sin(ang * 12.0 - t * 1.8));
        waterCol += vec3(0.88, 0.97, 1.0) * (innerFoam + rimShimmer);

        // 6. 交互触发中心扩散双环涟漪（fountain_ice_lotus）
        float dt = t - uRippleTime;
        if (dt > 0.0 && dt < 3.2) {
          float rad = 0.65 + dt * 0.88;
          float fade = 1.0 - dt / 3.2;
          float ir1 = smoothstep(0.09, 0.0, abs(r - rad)) * fade;
          float ir2 = smoothstep(0.07, 0.0, abs(r - rad * 0.72)) * fade * 0.62;
          waterCol += vec3(0.86, 0.97, 1.0) * (ir1 + ir2) * 0.75;
        }

        // 昼夜柔和调光（始终清澈不发死黑）
        waterCol *= mix(1.0, 0.64, uNight * 0.72);
        float alpha = clamp(0.76 + depthBand * 0.10 + fresnel * 0.08 + splashFoam * 0.12, 0.74, 0.92);
        gl_FragColor = vec4(waterCol, alpha);
      }
    `,
  }));

  const mesh = new THREE.Mesh(geo, mat);
  let lastElapsed = 0;
  return {
    mesh,
    triggerRipple() {
      mat.uniforms.uRippleTime.value = lastElapsed;
    },
    update(elapsed, env) {
      lastElapsed = elapsed || 0;
      mat.uniforms.uTime.value = lastElapsed;
      mat.uniforms.uDusk.value = env && env.duskFactor ? env.duskFactor : 0;
      mat.uniforms.uNight.value = env && env.nightFactor ? env.nightFactor : 0;
    },
  };
}

/** Fix-Wave-2A：纤细柔边变径水丝弧带几何（告别粗壮不透明日光灯管，根部聚拢→末梢轻柔散开） */
function createTaperedWaterArcGeo(THREE, tracker, curve, rStart = 0.018, rMid = 0.028, rEnd = 0.036, segs = 18, radSegs = 7) {
  const frames = curve.computeFrenetFrames(segs, false);
  const positions = [];
  const uvs = [];
  const indices = [];
  const pt = new THREE.Vector3();
  const nVec = new THREE.Vector3();
  const bVec = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, pt);
    nVec.copy(frames.normals[i]);
    bVec.copy(frames.binormals[i]);
    const r = t < 0.5
      ? rStart + (rMid - rStart) * (t * 2)
      : rMid + (rEnd - rMid) * ((t - 0.5) * 2);

    for (let j = 0; j <= radSegs; j++) {
      const a = (j / radSegs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      positions.push(
        pt.x + (nVec.x * ca + bVec.x * sa) * r,
        pt.y + (nVec.y * ca + bVec.y * sa) * r,
        pt.z + (nVec.z * ca + bVec.z * sa) * r
      );
      uvs.push(t, j / radSegs);
    }
  }
  const stride = radSegs + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Fix-Wave-2A：优雅垂穗 3D 蓝紫/雪白风铃草几何（弧弯细茎 + 6 朵下垂小铃铛花萼 + 底部柔叶） */
function createDroopingBellflowerGeo(THREE, tracker) {
  const positions = [];
  const colors = [];
  const indices = [];

  const cStem = new THREE.Color(0x3f8446);
  const cStemTop = new THREE.Color(0x5fa658);
  const cBellBase = new THREE.Color(0xdbe8ff);
  const cBellRim = new THREE.Color(0xffffff);
  const tmpC = new THREE.Color();
  const tmpV = new THREE.Vector3();

  // 辅助：追加几何体片段并附带顶点色（花瓣顶点色偏亮，配合 instanceColor 呈现蓝紫/天蓝/雪白渐变）
  const pushGeo = (srcGeo, matrix, colStart, colEnd, useYGrad = false) => {
    const vOff = positions.length / 3;
    const pos = srcGeo.attributes.position;
    let minY = Infinity, maxY = -Infinity;
    if (useYGrad) {
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    const span = Math.max(0.001, maxY - minY);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      tmpV.set(pos.getX(i), y, pos.getZ(i));
      if (matrix) tmpV.applyMatrix4(matrix);
      positions.push(tmpV.x, tmpV.y, tmpV.z);
      if (useYGrad) {
        tmpC.copy(colStart).lerp(colEnd, (y - minY) / span);
      } else {
        tmpC.copy(colStart);
      }
      colors.push(tmpC.r, tmpC.g, tmpC.b);
    }
    if (srcGeo.index) {
      const idx = srcGeo.index.array;
      for (let i = 0; i < idx.length; i++) indices.push(idx[i] + vOff);
    } else {
      for (let i = 0; i < pos.count; i++) indices.push(i + vOff);
    }
  };

  // 2 根轻柔外弯的纤细风铃花茎
  const stemConfigs = [
    { dir: 0.0, h: 0.56, bend: 0.14, bells: 5 },
    { dir: 2.3, h: 0.44, bend: 0.12, bells: 4 },
    { dir: 4.5, h: 0.48, bend: 0.13, bells: 4 },
  ];

  // 小铃铛原型（下垂钟形 LatheGeometry）
  const bellProfile = [
    new THREE.Vector2(0.004, 0.00),
    new THREE.Vector2(0.018, -0.012),
    new THREE.Vector2(0.026, -0.042),
    new THREE.Vector2(0.042, -0.068),
    new THREE.Vector2(0.036, -0.074),
  ];
  const bellProto = new THREE.LatheGeometry(bellProfile, 7);

  // 底部狭长嫩绿叶原型
  const leafProto = new THREE.PlaneGeometry(0.055, 0.22, 1, 2);
  leafProto.translate(0, 0.11, 0);
  const lp = leafProto.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const y = lp.getY(i);
    const t = y / 0.22;
    lp.setX(i, lp.getX(i) * Math.sin(Math.min(1, t) * Math.PI * 0.92 + 0.12));
    lp.setZ(i, t * t * 0.065);
  }

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pV = new THREE.Vector3();
  const sV = new THREE.Vector3();

  // 底部 5 片轻展柔绿剑叶
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.2;
    e.set(0.52, a, 0, 'YXZ');
    q.setFromEuler(e);
    pV.set(Math.cos(a) * 0.03, 0.01, Math.sin(a) * 0.03);
    sV.setScalar(0.9 + (k % 2) * 0.25);
    m4.compose(pV, q, sV);
    pushGeo(leafProto, m4, cStem, cStemTop, true);
  }

  stemConfigs.forEach((sc) => {
    const ca = Math.cos(sc.dir), sa = Math.sin(sc.dir);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.02, 0.0, sa * 0.02),
      new THREE.Vector3(ca * (sc.bend * 0.35), sc.h * 0.42, sa * (sc.bend * 0.35)),
      new THREE.Vector3(ca * (sc.bend * 0.88), sc.h * 0.80, sa * (sc.bend * 0.88)),
      new THREE.Vector3(ca * (sc.bend * 1.45), sc.h * 0.96, sa * (sc.bend * 1.45)),
    ]);
    const stemTube = new THREE.TubeGeometry(curve, 8, 0.0085, 5, false);
    pushGeo(stemTube, null, cStem, cStemTop, true);
    stemTube.dispose();

    // 沿茎中上部优雅垂挂钟形风铃小花
    for (let b = 0; b < sc.bells; b++) {
      const t = 0.44 + (b / Math.max(1, sc.bells - 1)) * 0.54;
      const pt = curve.getPoint(t);
      const bScale = (1.08 - (b / sc.bells) * 0.32);
      const sideYaw = sc.dir + (b % 2 === 0 ? 0.55 : -0.55);
      e.set(0.28 + t * 0.18, sideYaw, 0, 'YXZ');
      q.setFromEuler(e);
      pV.set(pt.x + Math.cos(sideYaw) * 0.025, pt.y, pt.z + Math.sin(sideYaw) * 0.025);
      sV.setScalar(bScale);
      m4.compose(pV, q, sV);
      pushGeo(bellProto, m4, cBellRim, cBellBase, true);
    }
  });

  bellProto.dispose();
  leafProto.dispose();

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** R7 P1-1：全面接入 world-helpers.js 3A Zero-片片体积化树冠引擎（内部 3D 多瓣有机叶核 + 切向包覆球冠弧面叶团 + 球面法线转移 + WebGL2 掠角淡隐！） */
function createVolumetricGardenTree(THREE, tracker, worldTex, {
  style = 'cherry',
  scale = 1.0,
  seed = 1,
} = {}, H = null) {
  if (H && typeof H.createStylizedTree === 'function') {
    return H.createStylizedTree(tracker, { style, scale, seed });
  }
  const g = new THREE.Group();
  return { group: g, update() {} };
}

/** Fix-Wave-2A：优雅欧式雪瓷雕花柱灯（100% 取代违和的日式神社石灯笼！） */
function createEuropeanPorcelainPedestalLamp(THREE, tracker, mats, { height = 1.68 } = {}) {
  const { porcelainMat, stoneTrimMat, ironMat, goldMat } = mats;
  const g = new THREE.Group();
  const h = height;

  // 1. 阶梯八角雪瓷石础 + 古典竖槽方柱身 + 柱头托盘
  const base1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 8)), stoneTrimMat);
  base1.position.y = 0.07;
  base1.receiveShadow = true;
  const base2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.30, 0.12, 8)), porcelainMat);
  base2.position.y = 0.20;
  const shaftH = h - 0.72;
  const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.135, 0.165, shaftH, 12)), porcelainMat);
  shaft.position.y = 0.26 + shaftH * 0.5;
  shaft.castShadow = true;
  const neckGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.015, 8, 18)), goldMat);
  neckGold.rotation.x = Math.PI * 0.5;
  neckGold.position.y = 0.26 + shaftH - 0.04;
  const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.16, 0.12, 8)), stoneTrimMat);
  cap.position.y = 0.26 + shaftH + 0.06;
  g.add(base1, base2, shaft, neckGold, cap);

  // 2. 深青铁艺六棱镂空玻璃灯笼头 + 柔和暖黄渐变灯罩 + 内置暖烛芯 + 淡金顶珠
  const lanY = 0.26 + shaftH + 0.12;
  const cradle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.11, 0.06, 6)), ironMat);
  cradle.position.y = lanY + 0.03;

  const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: new THREE.Color(0xffd078),
    emissiveIntensity: 0.48,
    transparent: true,
    opacity: 0.78,
    roughness: 0.18,
    depthWrite: false,
  }));
  const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.175, 0.132, 0.34, 6)), glassMat);
  glass.position.y = lanY + 0.23;

  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff4c6 }));
  const flame = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.036, 1)), flameMat);
  flame.scale.set(0.7, 1.5, 0.7);
  flame.position.y = lanY + 0.21;

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 5)), ironMat);
    rib.position.set(Math.sin(a) * 0.156, lanY + 0.23, Math.cos(a) * 0.156);
    g.add(rib);
  }
  const hood = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.23, 0.0),
    new THREE.Vector2(0.18, 0.06),
    new THREE.Vector2(0.10, 0.14),
    new THREE.Vector2(0.03, 0.21),
    new THREE.Vector2(0.002, 0.24),
  ], 6)), ironMat);
  hood.position.y = lanY + 0.40;
  const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 10, 8)), goldMat);
  finial.position.y = lanY + 0.66;
  const goldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.182, 0.011, 6, 12)), goldMat);
  goldRing.rotation.x = Math.PI * 0.5;
  goldRing.position.y = lanY + 0.40;
  g.add(cradle, glass, flame, hood, finial, goldRing);

  return {
    group: g,
    update(elapsed, env) {
      const dusk = env && env.duskFactor ? env.duskFactor : 0;
      const night = env && env.nightFactor ? env.nightFactor : 0;
      const flicker = 0.94 + 0.06 * Math.sin(elapsed * 5.2 + g.position.x);
      glassMat.emissiveIntensity = (0.36 + dusk * 0.48 + night * 0.85) * flicker;
    },
  };
}

/** Fix-Wave-2A：雪瓷白铸铁雕花 + 淡暖木条欧式园林长椅（取代暗黑公园木长椅！） */
function createPorcelainGardenBench(THREE, tracker, worldTex, { scale = 0.96 } = {}) {
  const g = new THREE.Group();
  const woodBump = worldTex?.bumps?.wood || null;
  const woodRough = worldTex?.roughness?.wood || null;

  const warmOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcc098,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.62,
    metalness: 0.03,
  }));
  const whiteCastIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf2f6fc,
    roughness: 0.34,
    metalness: 0.32,
  }));
  const goldRivetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0d998,
    roughness: 0.28,
    metalness: 0.68,
  }));

  const benchW = 1.94;
  // 5 根人体工学淡暖蜂蜜橡木坐条 + 4 根靠背木条
  const seatSlats = [
    [0.445, 0.23, 0.32, 0.085],
    [0.456, 0.13, 0.08, 0.092],
    [0.448, 0.02, -0.04, 0.092],
    [0.442, -0.09, -0.10, 0.092],
    [0.450, -0.20, -0.16, 0.088],
  ];
  const backSlats = [
    [0.57, -0.26, -0.22, 0.092],
    [0.69, -0.295, -0.20, 0.092],
    [0.81, -0.325, -0.16, 0.092],
    [0.94, -0.348, -0.12, 0.112],
  ];
  const boltGeo = tracker.geo(new THREE.SphereGeometry(0.013, 6, 5));
  seatSlats.forEach(([sy, sz, rx, sd]) => {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(benchW, 0.034, sd)), warmOakMat);
    slat.position.set(0, sy, sz);
    slat.rotation.x = rx;
    slat.castShadow = true;
    slat.receiveShadow = true;
    g.add(slat);
    [-0.76, 0, 0.76].forEach((bx) => {
      const bt = new THREE.Mesh(boltGeo, goldRivetMat);
      bt.scale.set(1, 0.45, 1);
      bt.position.set(bx, sy + 0.019, sz);
      g.add(bt);
    });
  });
  backSlats.forEach(([by, bz, rx, bh]) => {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(benchW, bh, 0.032)), warmOakMat);
    slat.position.set(0, by, bz);
    slat.rotation.x = rx;
    slat.castShadow = true;
    g.add(slat);
  });

  // 左右雪瓷白巴洛克雕花铸铁卷草侧架与扶手
  const buildFrame = (lx, withArm) => {
    const cradle = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.42, 0.24),
      new THREE.Vector3(lx, 0.425, 0.04),
      new THREE.Vector3(lx, 0.43, -0.22),
      new THREE.Vector3(lx, 0.64, -0.30),
      new THREE.Vector3(lx, 0.96, -0.365),
    ]);
    g.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cradle, 20, 0.020, 7, false)), whiteCastIronMat));
    if (!withArm) return;

    const frontLeg = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.015, 0.27),
      new THREE.Vector3(lx, 0.14, 0.21),
      new THREE.Vector3(lx, 0.30, 0.23),
      new THREE.Vector3(lx, 0.43, 0.20),
      new THREE.Vector3(lx, 0.62, 0.19),
    ]);
    const rearLeg = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.015, -0.29),
      new THREE.Vector3(lx, 0.16, -0.22),
      new THREE.Vector3(lx, 0.36, -0.23),
      new THREE.Vector3(lx, 0.46, -0.24),
    ]);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.72, -0.31),
      new THREE.Vector3(lx, 0.69, -0.08),
      new THREE.Vector3(lx, 0.64, 0.16),
      new THREE.Vector3(lx, 0.60, 0.27),
      new THREE.Vector3(lx, 0.54, 0.24),
      new THREE.Vector3(lx, 0.56, 0.18),
    ]);
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.18, 0.20),
      new THREE.Vector3(lx, 0.28, 0.02),
      new THREE.Vector3(lx, 0.18, -0.20),
    ]);
    g.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(frontLeg, 16, 0.024, 7, false)), whiteCastIronMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(rearLeg, 14, 0.024, 7, false)), whiteCastIronMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 18, 0.021, 7, false)), whiteCastIronMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.015, 6, false)), whiteCastIronMat)
    );
    const rosette = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 8, 6)), goldRivetMat);
    rosette.position.set(lx, 0.28, 0.02);
    g.add(rosette);
  };
  buildFrame(-0.76, true);
  buildFrame(0.76, true);
  buildFrame(0.0, false);

  const underTie = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 1.52, 6)),
    whiteCastIronMat
  );
  underTie.rotation.z = Math.PI * 0.5;
  underTie.position.set(0, 0.42, 0.04);
  g.add(underTie);

  g.scale.setScalar(scale);
  return g;
}

export function buildScene(THREE, ctx) {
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
  const rawCarvedMarble = worldTex?.carvedMarble?.();
  const carvedMarbleTex = rawCarvedMarble?.isTexture ? rawCarvedMarble : (rawCarvedMarble?.map || null);
  const carvedMarbleNorm = rawCarvedMarble?.userData?.normalMap || rawCarvedMarble?.normalMap || texLib?.marble?.normalMap || worldTex?.normals?.marble || null;
  const carvedMarbleRough = rawCarvedMarble?.userData?.roughnessMap || rawCarvedMarble?.roughnessMap || texLib?.marble?.roughnessMap || worldTex?.roughness?.marble || null;

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: carvedMarbleTex ? 0xf5f9fe : 0xe8eff8,
    map: carvedMarbleTex,
    normalMap: carvedMarbleNorm,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: carvedMarbleRough,
    roughness: 0.38,
    metalness: 0.05,
  }));
  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: carvedMarbleTex ? 0xe7effa : 0xd6e1ef,
    map: carvedMarbleTex,
    normalMap: carvedMarbleNorm,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: carvedMarbleRough,
    roughness: 0.46,
    metalness: 0.06,
  }));
  const manorWallTex = cloneTiledTex(tracker, worldTex.stoneWall('porcelain'), 5, 2.2);
  const manorWallNorm = cloneTiledTex(tracker, manorWallTex?.userData?.normalMap || worldTex?.normals?.ashlar, 5, 2.2);
  const manorWallRough = cloneTiledTex(tracker, manorWallTex?.userData?.roughnessMap || worldTex?.roughness?.ashlar, 5, 2.2);
  const manorWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xedf3fb,
    map: manorWallTex,
    normalMap: manorWallNorm,
    normalScale: new THREE.Vector2(0.48, 0.48),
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
    color: 0x24344c,
    normalMap: worldTex?.normals?.iron || null,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: worldTex?.roughness?.iron || null,
    roughness: 0.38,
    metalness: 0.78,
  }));
  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0d998,
    normalMap: worldTex?.normals?.iron || null,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughness: 0.28,
    metalness: 0.66,
  }));
  const hedgeTexBundle = createHedgeBoxwoodTextures(THREE, tracker);
  const hedgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6fae8,
    map: hedgeTexBundle.map,
    normalMap: hedgeTexBundle.map?.userData?.normalMap || worldTex?.normals?.plaster || null,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: worldTex?.roughness?.plaster || null,
    roughness: 0.84,
    metalness: 0.02,
  }));
  const hedgeTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0ffef,
    map: hedgeTexBundle.map,
    normalMap: hedgeTexBundle.map?.userData?.normalMap || worldTex?.normals?.plaster || null,
    normalScale: new THREE.Vector2(0.62, 0.62),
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
    color: 0x16243d,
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
    emissive: new THREE.Color(0xffd796),
    emissiveIntensity: 0.30,
    roughness: 0.22,
    metalness: 0.06,
  }));

  // R7 P2-2 + P1-2：共享湿润黑腐殖土材质（含凹凸/粗糙度贴图）与手绘植物叶脉贴图
  const humusSoilTex = createHumusSoilTextures(THREE, tracker);
  const gardenSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: humusSoilTex.map ? 0xffffff : 0x32251b,
    map: humusSoilTex.map,
    bumpMap: humusSoilTex.bumpMap,
    bumpScale: 0.026,
    roughnessMap: humusSoilTex.roughnessMap,
    roughness: 0.94,
    metalness: 0.01,
  }));
  const leafVeinTex = createPaintedLeafVeinTex(THREE, tracker);

  // =========================================================================
  // PASS 1 · 精制：吉卜力暖嫩绿肌理草坪、雪瓷古典拼花石板主路与雨天专属湿光覆层
  // =========================================================================
  const ghibliLawn = createGhibliLawnTextures(THREE, tracker);
  const lawnGeo = tracker.geo(new THREE.PlaneGeometry(76, 46, 36, 24));
  // 顶点色为路缘、花坛边与建筑墙根赋予柔和冷青绿接触 AO（告别单调平涂暗军绿草板！）
  {
    const lp = lawnGeo.attributes.position;
    const cols = new Float32Array(lp.count * 3);
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const lz = -lp.getY(i) - 5.0; // rotateX(-PI/2) 后本地 y -> -worldZ
      let ao = 1.0;
      // 紧贴主步道南北缘与建筑墙根压出柔和微荫
      if (lz > -3.4 && lz < 3.6) ao *= 0.88;
      if (lz < -10.0) ao *= 0.86;
      // 前景暖日光区域略微提亮呈现吉卜力明媚草坪光感
      const sunLift = (lz > 2.2 && lz < 7.0) ? 1.06 : 1.0;
      const wave = 0.96 + 0.06 * Math.sin(lx * 0.28 + lz * 0.35);
      const v = Math.min(1.08, ao * sunLift * wave);
      cols[i * 3] = Math.min(1.0, v * 1.01);
      cols[i * 3 + 1] = Math.min(1.0, v * 1.03);
      cols[i * 3 + 2] = Math.min(1.0, v * 0.96);
    }
    lawnGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  }
  const lawnGround = new THREE.Mesh(
    lawnGeo,
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: ghibliLawn.map,
      normalMap: ghibliLawn.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.90,
      metalness: 0.01,
    }))
  );
  lawnGround.rotation.x = -Math.PI * 0.5;
  lawnGround.position.set(0, -0.04, -5);
  lawnGround.receiveShadow = true;
  group.add(lawnGround);

  // 明亮雪瓷浅灰 / 象牙白古典拼花石板步道（彻底告别脏紫发糊的暗湿鹅卵石！）
  const flagstone = createPorcelainFlagstoneTextures(THREE, tracker);
  const roadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: flagstone.map,
    normalMap: flagstone.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: flagstone.roughnessMap,
    roughness: 0.80,
    metalness: 0.03,
  }));
  const mainPath = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(47.2, 0.12, 5.42)), roadMat);
  mainPath.position.set(0, -0.02, 0.51);
  mainPath.receiveShadow = true;
  group.add(mainPath);

  // 显式托管雨天专属 wetGroundOverlay（晴朗天气 100% 关闭保留干净石材漫反射，仅雨天渐显湿润反光！）
  if (typeof H.createWetGroundSheenOverlay === 'function') {
    const rainWetOverlay = H.createWetGroundSheenOverlay(tracker, {
      width: 48,
      depth: 9.5,
      y: 0.044,
      centerX: 0,
      centerZ: 0.2,
      alwaysWet: false,
      baseWetness: 0.0,
      opacity: 0.78,
    });
    const ovObj = (rainWetOverlay && rainWetOverlay.isObject3D)
      ? rainWetOverlay
      : (rainWetOverlay && (rainWetOverlay.group || rainWetOverlay.mesh)) || null;
    if (ovObj) {
      ovObj.visible = false;
      ovObj.userData = ovObj.userData || {};
      ovObj.userData.isWetGroundOverlay = true;
      ovObj.userData.isWetGroundSheenOverlay = true;
      ovObj.userData.update = (elapsed, env) => {
        const rain = (env && typeof env.rainIntensity === 'number') ? env.rainIntensity : 0;
        if (rain <= 0.05) {
          ovObj.visible = false;
          if (typeof rainWetOverlay.setWetness === 'function') rainWetOverlay.setWetness(0);
        } else {
          ovObj.visible = true;
          if (typeof rainWetOverlay.setWetness === 'function') rainWetOverlay.setWetness(null);
          if (typeof rainWetOverlay.update === 'function') rainWetOverlay.update(elapsed, env);
        }
      };
      group.add(ovObj);
    }
  }

  // 十字南北支道：连接喷泉、礼拜堂、凉亭与紫藤架
  const branchPaths = [
    { x: 0, z: -2.4, w: 6.2, d: 3.4 },
    { x: -6.8, z: -2.55, w: 2.3, d: 3.1 },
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

  // 中央雪瓷星芒拼花圆台（64 段高细分丝滑圆缘）
  const plazaMedallionTex = createPlazaMedallionTex(THREE, tracker);
  const plazaDisc = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(4.52, 4.72, 0.09, 64)),
    tracker.mat(new THREE.MeshStandardMaterial({
      map: plazaMedallionTex,
      normalMap: plazaMedallionTex?.userData?.normalMap || worldTex?.normals?.marble || null,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: worldTex?.roughness?.marble || null,
      roughness: 0.62,
      metalness: 0.06,
    }))
  );
  plazaDisc.position.set(0, 0.01, -4.2);
  plazaDisc.receiveShadow = true;
  group.add(plazaDisc);

  // 雪瓷雕花路缘石与浅石排水缝（R4 P1-1：北缘内端点延至 ±4.36 严丝合缝咬合喷泉圆台弧缘，零草洞！）
  const curbSegs = [
    [-22.2, -9.2, 3.18], [-6.8, -1.8, 3.18], [1.8, 21.8, 3.18],
    [-21.2, -18.8, -2.25], [-16.1, -14.8, -2.25], [-12.3, -8.1, -2.25],
    [-5.5, -4.36, -2.25], [4.36, 7.1, -2.25], [10.1, 13.9, -2.25], [17.3, 21.4, -2.25],
  ];
  const drainMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7b889c, roughness: 0.78, metalness: 0.18 }));
  curbSegs.forEach(([x0, x1, cz]) => {
    const len = Math.max(0.5, x1 - x0);
    const cx = (x0 + x1) * 0.5;
    const curb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.18, 0.24)), porcelainMat);
    curb.position.set(cx, 0.09, cz);
    curb.receiveShadow = true;
    const drain = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.025, 0.14)), drainMat);
    drain.position.set(cx, 0.044, cz + (cz > 0 ? -0.18 : 0.18));
    group.add(curb, drain);
  });

  // 前景 3 处椭圆花坛参数（R5 P0-2：1 号收紧至 cx=1.95,rx=3.20 留绿草缝，2 号东移至 cx=10.7,rx=1.55 脱离右拱阶座，严格对齐 near.js 雪瓷缘石）
  const foregroundRimSpecs = [
    { cx: 1.95,  cz: 4.46, rx: 3.20, rz: 0.96 },
    { cx: 10.7,  cz: 4.15, rx: 1.55, rz: 0.62 },
    { cx: -12.6, cz: 4.12, rx: 2.38, rz: 0.66 },
  ];

  // 全部 6 座实体建筑门廊台阶与门前石坪矩形排除区（杜绝任何野草从大理石台阶长出！）
  const doorwayStepRects = [
    { minX: -23.0, maxX: -20.0, minZ: -2.45, maxZ: 2.85 },  // 1. hallwayPortico 半弧三级石阶
    { minX: -19.0, maxX: -15.8, minZ: -3.55, maxZ: -2.15 }, // 2. parlorDoor 落地窗门石阶
    { minX: -14.9, maxX: -12.3, minZ: -3.70, maxZ: -2.45 }, // 3. diningDoor 配餐侧门石阶
    { minX: -8.65, maxX: -4.95, minZ: -4.60, maxZ: -2.85 }, // 4. chapelPortal 礼拜堂石阶与盆栽台（含 [-8.03,-5.57]×[-4.45,-2.98]）
    { minX: 12.6,  maxX: 18.6,  minZ: -4.55, maxZ: -2.95 }, // 5. trainingArch 练武场石拱门墩与通道
    { minX: 21.2,  maxX: 23.8,  minZ: -3.00, maxZ: 3.80 },  // 6. manorGate 正大门双石柱与迎宾坪
  ];

  // 精准判断某点是否落于任意白色石板小路、支路、门廊台阶、喷泉圆台、凉亭台阶、左下白石台面或前景白石花坛缘石内（100% 杜绝任何草花穿模！）
  function isNearStonePath(x, z, pad = 0.65, excludeFormalBeds = true) {
    // 1. 东西主石板步道 (x: -23.6..23.6, z: -2.2..3.22) 及南北雪瓷路缘石
    if (Math.abs(x) < 23.6 + pad && z > -2.42 - pad && z < 3.35 + pad) return true;
    // 2. 全部 6 条南北石板支路
    for (let i = 0; i < branchPaths.length; i++) {
      const bp = branchPaths[i];
      if (Math.abs(x - bp.x) < bp.w * 0.5 + pad && Math.abs(z - bp.z) < bp.d * 0.5 + pad) return true;
    }
    // 2b. 全部 6 座建筑门廊大理石台阶矩形区（严禁野草捅穿台阶！）
    for (let i = 0; i < doorwayStepRects.length; i++) {
      const dr = doorwayStepRects[i];
      if (x >= dr.minX - pad * 0.6 && x <= dr.maxX + pad * 0.6 && z >= dr.minZ - pad * 0.6 && z <= dr.maxZ + pad * 0.6) {
        return true;
      }
    }
    // 3. 中央雪瓷星芒拼花圆台 (r = 4.75) + 喷泉底座
    if (Math.hypot(x, z + 4.2) < 4.82 + pad) return true;
    // 4. 右侧白石圆顶玫瑰凉亭双层石阶
    if (Math.hypot(x - 8.6, z + 4.4) < 2.92 + pad) return true;
    // 5. 紫藤花架与旧痕刻石基座
    if (x > -12.8 - pad * 0.5 && x < -8.8 + pad * 0.5 && z > -5.9 - pad * 0.5 && z < -2.9 + pad * 0.5) return true;
    // 6. 左右府门石阶与迎宾石坪
    if ((x < -19.8 || x > 19.8) && z > -3.2 - pad && z < 3.4 + pad) return true;
    // 7. 左下角半月形雪瓷白石台面（R4 P2-2：右移收径至 cx=-3.65, cz=3.55, r=1.92 彻底避让前景拱柱阶座）
    if (z > 3.05 - pad * 0.5 && Math.hypot(x + 3.65, z - 3.55) < 2.20 + pad) return true;
    // 8. 左右前景低矮雪瓷铁艺矮栏石基
    if (((x > -19.8 - pad && x < -10.2 + pad) || (x > 12.3 - pad && x < 19.8 + pad)) && Math.abs(z - 4.65) < 0.36 + pad * 0.55) return true;
    // 9. 左右欧式圆润黄杨花圃（R4 P0-1：迁至喷泉斜后方开阔草坪 ±5.65, -7.85，远离喷泉/礼拜堂/凉亭）
    if (excludeFormalBeds && Math.abs(Math.abs(x) - 5.65) < 1.65 && z > -9.20 && z < -6.50) return true;
    // 10. 排除 3 处前景白石花坛边框与内部（按 pad 紧贴缘石外缘，让周边 3D 草簇贴合花坛而不穿石！）
    if (excludeFormalBeds) {
      const bedPad = Math.max(0.16, pad * 0.72);
      for (let i = 0; i < foregroundRimSpecs.length; i++) {
        const fr = foregroundRimSpecs[i];
        const nx = (x - fr.cx) / (fr.rx + bedPad);
        const nz = (z - fr.cz) / (fr.rz + bedPad);
        if (nx * nx + nz * nz <= 1.0) return true;
      }
    }
    return false;
  }

  // R7 P1-3：吉卜力 3D 弧弯野花草海（pad 收紧至 0.24，全面复苏前景与中景草坪立体草簇！）
  const meadow = H.createWildflowerMeadow(tracker, {
    minX: -22.5,
    maxX: 22.5,
    minZ: -8.6,
    maxZ: 5.8,
    count: 760,
    grassColor: 0x5aa048,
    flowerColors: [0xfefce8, 0xa5c8ff, 0xfff5f5, 0xc7d2fe, 0xfde68a],
    excludePath: (x, z) => isNearStonePath(x, z, 0.24, true),
  });
  group.add(meadow.group);
  updatables.push((dt, el, env) => meadow.update(el, env));

  // R7 P1-3：英雄前景/中景高密度专属 3D 弧弯草野花海（严格聚焦 x∈[-11,11], z∈[-7.5,5.5] 可见绿草区，避开全部石道/缘石）
  const heroMeadow = H.createWildflowerMeadow(tracker, {
    minX: -11.0,
    maxX: 11.0,
    minZ: -7.5,
    maxZ: 5.5,
    count: 420,
    grassColor: 0x5ea64c,
    flowerColors: [0xfefce8, 0xa5c8ff, 0xfff5f5, 0xc7d2fe, 0xfde68a],
    excludePath: (x, z) => isNearStonePath(x, z, 0.22, true),
    seed: 73913,
  });
  group.add(heroMeadow.group);
  updatables.push((dt, el, env) => heroMeadow.update(el, env));

  // R7 P1-3：沿花坛边缘、喷泉与凉亭/礼拜堂间可见草隙点缀 18 丛饱满 3D 弧弯草簇（严格检测零穿石）
  if (typeof H.createGrassCluster === 'function') {
    const heroTuftSpots = [
      // 前景 1 号花坛左右两侧与南缘草坪
      [-1.55, 4.10], [-1.75, 4.85], [5.48, 4.05], [5.72, 4.82],
      [6.45, 3.88], [7.25, 4.35], [-6.15, 3.92], [-7.05, 4.25],
      [0.35, 5.55], [3.65, 5.55], [-2.15, 5.50], [4.95, 5.45],
      // 中景喷泉与凉亭 / 礼拜堂之间的珍贵可见绿草隙
      [5.35, -3.10], [5.75, -5.65], [6.15, -6.15],
      [-5.25, -3.15], [-5.35, -5.85], [-4.85, -6.45],
      [11.75, -3.20], [11.95, -5.15],
    ];
    heroTuftSpots.forEach(([gx, gz], idx) => {
      if (isNearStonePath(gx, gz, 0.16, true)) return;
      const tuft = H.createGrassCluster(tracker, {
        bladeCount: 16,
        width: 0.68,
        height: 0.42 + (idx % 3) * 0.06,
        depth: 0.68,
        grassColor: idx % 2 === 0 ? 0x529c44 : 0x62ab4e,
        withFlowers: idx % 2 === 0,
        flowerColors: [0xfefce8, 0xa5c8ff, 0xffffff, 0xc7d2fe],
        seed: 8100 + idx * 37,
        swayAmp: 0.048,
      });
      tuft.position.set(gx, -0.02, gz);
      group.add(tuft);
      updatables.push((dt, el, env) => tuft.update(el, env));
    });
  }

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
    // 紧贴门墙古典雪瓷平过梁与梯形拱心石（替代悬浮粗白管！）
    const lintelBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.75, 0.36, 0.42)), porcelainMat);
    lintelBar.position.set(0, 4.35, 0.20);
    const lintelKey = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.54, 0.48)), stoneTrimMat);
    lintelKey.position.set(0, 4.40, 0.24);
    const pediment = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.2, 0.52, 1.55)), porcelainMat);
    pediment.position.set(0, 5.45, 0.55);
    const crest = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.62, 24)), shieldMat);
    crest.position.set(0, 5.95, 1.36);
    hallwayPortico.add(lintelBar, lintelKey, pediment, crest);
    // 两侧鎏金暖灯
    const wallLampLight = new THREE.PointLight(0xffcf78, 1.4, 9, 1.8);
    wallLampLight.position.set(0, 3.8, 1.2);
    hallwayPortico.add(wallLampLight);
    updatables.push((dt, el, env) => {
      wallLampLight.intensity = 0.7 + env.duskFactor * 1.1 + env.nightFactor * 1.8;
    });
  }
  group.add(hallwayPortico);

  // 出口 2：左侧起居室挑高拱形落地窗门（真实凹陷进深 + 法式双开玻璃雕花木门，无悬浮粗白管！）
  const parlorDoor = new THREE.Group();
  parlorDoor.position.set(-17.4, 0, -3.25);
  {
    const bay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.8, 6.2, 1.1)), manorWallMat);
    bay.position.set(0, 3.1, -0.55);
    // 门洞深凹进深内框
    const recessWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.30, 4.45, 0.24)), recessDarkMat);
    recessWall.position.set(0, 2.38, -0.05);
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.06, 4.10)), warmGlassMat);
    pane.position.set(0, 2.35, 0.08);
    // 法式双开雪瓷门扇棂格与鎏金执手
    const centerMull = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 4.14, 0.08)), porcelainMat);
    centerMull.position.set(0, 2.35, 0.11);
    for (let r = 0; r < 4; r++) {
      const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.055, 0.07)), porcelainMat);
      bar.position.set(0, 0.92 + r * 0.95, 0.11);
      parlorDoor.add(bar);
    }
    [-0.12, 0.12].forEach((hx) => {
      const handle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 8)), goldMat);
      handle.position.set(hx, 1.55, 0.17);
      parlorDoor.add(handle);
    });
    const sillStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.8, 0.22, 0.95)), porcelainMat);
    sillStep.position.set(0, 0.11, 0.45);
    const parlorGlow = new THREE.PointLight(0xffcf82, 1.1, 7.5, 1.8);
    parlorGlow.position.set(0, 2.5, 0.9);
    parlorDoor.add(bay, recessWall, pane, centerMull, sillStep, parlorGlow);
    updatables.push((dt, el, env) => {
      // 压低窗户自发光防止 Bloom 过曝炸白
      const lv = 0.24 + env.duskFactor * 0.26 + env.nightFactor * 0.46;
      warmGlassMat.emissiveIntensity = lv;
      parlorGlow.intensity = 0.45 + env.duskFactor * 0.85 + env.nightFactor * 1.35;
    });
  }
  group.add(parlorDoor);

  // 出口 3：左中侧雕花玻璃配餐侧门与常春藤雨檐（补全凹陷进深与双开门棂）
  const diningDoor = new THREE.Group();
  diningDoor.position.set(-13.6, 0, -3.45);
  {
    const facade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.4, 5.8, 1.0)), manorWallMat);
    facade.position.set(0, 2.9, -0.5);
    const dRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.80, 3.36, 0.22)), recessDarkMat);
    dRecess.position.set(0, 1.82, -0.04);
    const glassDoor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.62, 3.18)), warmGlassMat);
    glassDoor.position.set(0, 1.82, 0.08);
    const dMullV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 3.20, 0.07)), porcelainMat);
    dMullV.position.set(0, 1.82, 0.11);
    const dMullH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.64, 0.06, 0.07)), porcelainMat);
    dMullH.position.set(0, 1.72, 0.11);
    const frameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.15, 0.22, 0.3)), porcelainMat);
    frameTop.position.set(0, 3.52, 0.12);
    diningDoor.add(dRecess, dMullV, dMullH);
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
    const ivyLeafGeo = createIvyLeafGeo(THREE, tracker, H);
    const ivyLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: leafVeinTex,
      vertexColors: true,
      alphaTest: 0.28,
      normalMap: worldTex?.normals?.plaster || null,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughness: 0.64,
      metalness: 0.03,
      side: THREE.DoubleSide,
    }));
    if (typeof H.injectGrazingFadeFoliageShader === 'function') {
      H.injectGrazingFadeFoliageShader(ivyLeafMat, {
        grazingFade: true,
        edgeMin: 0.14,
        edgeMax: 0.34,
        doubleSideSphericalNormal: true,
        sssColor: 0xdff7b8,
        sssStrength: 0.34,
        cacheTag: 'dining_ivy',
      });
    }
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
    // R3 P0-4：墙体后推至 z=-1.16（前壁 z=-0.36），完整展露深凹皇家蓝鎏金胡桃木双开门与门环！
    const chapelWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.4, 7.6, 1.6)), manorWallMat);
    chapelWall.name = 'chapelWall';
    chapelWall.position.set(0, 3.8, -1.16);
    chapelWall.castShadow = true;
    // 哥特尖顶屋脊与双飞扶壁（同步对齐墙体进深，稳固咬合零脱缝）
    const gable = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(3.2, 3.1, 4)), roofMat);
    gable.rotation.y = Math.PI * 0.25;
    gable.position.set(0, 9.1, -1.16);
    [-2.05, 2.05].forEach((bx) => {
      const buttress = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 7.2, 1.18)), stoneTrimMat);
      buttress.position.set(bx, 3.6, 0.10);
      const pinnacle = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.32, 1.35, 4)), porcelainMat);
      pinnacle.rotation.y = Math.PI * 0.25;
      pinnacle.position.set(bx, 7.85, 0.22);
      chapelPortal.add(buttress, pinnacle);
    });
    // 嵌入 H.createGothicWindow 钴蓝彩窗（紧贴后移后的 chapelWall 前壁 z=-0.30，严格压低自发光与体积光 Bloom 溢出）
    const gothicWin = H.createGothicWindow(tracker, {
      width: 1.85,
      height: 4.1,
      theme: 'cobalt',
      shaft: true,
      shaftAngleX: 0.46,
      shaftAngleZ: 0.16,
      frameColor: 0xe6eef8,
    });
    gothicWin.group.position.set(0, 5.2, -0.30);
    if (gothicWin.glassMat) {
      gothicWin.glassMat.emissiveIntensity = 0.34;
    }
    if (gothicWin.shaft && gothicWin.shaft.mesh && gothicWin.shaft.mesh.material) {
      const sm = gothicWin.shaft.mesh.material;
      if (sm.uniforms && sm.uniforms.uOpacity) sm.uniforms.uOpacity.value = 0.075;
      else if (typeof sm.opacity === 'number') sm.opacity = 0.075;
    }
    chapelPortal.add(gothicWin.group);
    updatables.push((dt, el, env) => {
      gothicWin.update(el, env);
      // 严格钳制彩窗自发光上限与体积光强度，杜绝 Bloom 炸白糊成一片
      if (gothicWin.glassMat) {
        gothicWin.glassMat.emissiveIntensity = Math.min(0.42, 0.28 + (env.duskFactor || 0) * 0.08 + (env.nightFactor || 0) * 0.12);
      }
      if (gothicWin.shaft && gothicWin.shaft.mesh && gothicWin.shaft.mesh.material) {
        const sm = gothicWin.shaft.mesh.material;
        if (sm.uniforms && sm.uniforms.uOpacity) {
          sm.uniforms.uOpacity.value = Math.min(0.085, sm.uniforms.uOpacity.value * 0.30);
        }
      }
    });

    // 下方深凹门廊进深 + 贵族深蓝胡桃木双开雕花大门与鎏金门环（告别死黑方洞与粗白圆环！）
    const doorWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1d345e,
      normalMap: worldTex?.normals?.walnut || null,
      normalScale: new THREE.Vector2(0.36, 0.36),
      roughness: 0.48,
      metalness: 0.16,
    }));
    // 门廊进深内侧左右石套墙与顶拱背壁
    const porchBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 2.95, 0.14)), recessDarkMat);
    porchBack.position.set(0, 1.56, -0.34);
    [-0.90, 0.90].forEach((jx) => {
      const reveal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 2.92, 0.46)), stoneTrimMat);
      reveal.position.set(jx, 1.55, -0.10);
      chapelPortal.add(reveal);
    });
    // R4 P2-3：礼拜堂双开门鎏金六瓣花饰底盾圆章 + 凸圆狮首钮共享几何
    const escutcheonShape = new THREE.Shape();
    const escPetals = 6;
    const escSegs = 48;
    for (let i = 0; i <= escSegs; i++) {
      const a = (i / escSegs) * Math.PI * 2;
      const r = 0.058 + 0.015 * Math.cos(a * escPetals);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) escutcheonShape.moveTo(px, py);
      else escutcheonShape.lineTo(px, py);
    }
    const escutcheonGeo = tracker.geo(new THREE.ExtrudeGeometry(escutcheonShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    }));
    const escutcheonBossGeo = tracker.geo(new THREE.SphereGeometry(0.025, 10, 8));
    const escutcheonRingGeo = tracker.geo(new THREE.TorusGeometry(0.056, 0.013, 8, 18));

    // 双开贵族雕花木门扇（深凹于 z=-0.22，含双层鎏金压线门框、雪瓷门心装饰与鎏金花瓣底盾门环）
    [-0.42, 0.42].forEach((dx) => {
      const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 2.66, 0.12)), doorWoodMat);
      leaf.position.set(dx, 1.52, -0.22);
      const upperFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.96, 0.04)), goldMat);
      upperFrame.position.set(dx, 2.12, -0.155);
      const upperInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.86, 0.05)), doorWoodMat);
      upperInset.position.set(dx, 2.12, -0.15);
      const lowerFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.86, 0.04)), goldMat);
      lowerFrame.position.set(dx, 0.96, -0.155);
      const lowerInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.76, 0.05)), doorWoodMat);
      lowerInset.position.set(dx, 0.96, -0.15);
      const kx = dx * 0.34;
      const escutcheon = new THREE.Mesh(escutcheonGeo, goldMat);
      escutcheon.name = 'chapelDoorEscutcheon';
      escutcheon.position.set(kx, 1.515, -0.160);
      const boss = new THREE.Mesh(escutcheonBossGeo, goldMat);
      boss.scale.set(1.0, 1.0, 0.65);
      boss.position.set(kx, 1.515, -0.141);
      const ring = new THREE.Mesh(escutcheonRingGeo, goldMat);
      ring.position.set(kx, 1.456, -0.136);
      ring.rotation.x = 0.08;
      chapelPortal.add(leaf, upperFrame, upperInset, lowerFrame, lowerInset, escutcheon, boss, ring);
    });
    const centerSeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 2.66, 0.14)), goldMat);
    centerSeam.position.set(0, 1.52, -0.20);
    // 门洞两侧对称古典雪瓷盆栽体积化常绿灌木（R7：直接接入 3A H.createSculptedBush，真 3D 叶核+弧面叶冠+掠角淡隐！）
    const chapPotGeo = createClassicalUrnGeo(THREE, tracker, 0.56, 0.24, true, 16);
    const chapSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.20, 0.18, 0.04, 14));
    [-1.62, 1.62].forEach((px, pIdx) => {
      const pot = new THREE.Mesh(chapPotGeo, porcelainMat);
      pot.position.set(px, 0.0, 0.52);
      const soilCap = new THREE.Mesh(chapSoilGeo, gardenSoilMat);
      soilCap.position.set(px, 0.52, 0.52);
      chapelPortal.add(pot, soilCap);

      const chapBush = H.createSculptedBush(tracker, {
        style: 'oak',
        shape: 'mound',
        width: 0.56,
        height: 0.50,
        depth: 0.56,
        layers: 8,
        seed: 72815 + pIdx * 19,
        color: 0xf4fff2,
        swayAmp: 0.020,
        withShadow: false,
      });
      chapBush.position.set(px, 0.51, 0.52);
      chapelPortal.add(chapBush);
      updatables.push((dt, el, env) => chapBush.update(el, env));
    });

    const cStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.45, 0.20, 1.42)), porcelainMat);
    cStep.position.set(0, 0.10, 0.66);
    cStep.receiveShadow = true;
    const cStep2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.10, 0.14, 0.92)), stoneTrimMat);
    cStep2.position.set(0, 0.24, 0.36);
    chapelPortal.add(chapelWall, gable, porchBack, centerSeam, cStep, cStep2);
  }
  group.add(chapelPortal);

  // 出口 5：右偏后开阔石拱门洞 + 蓝银练武旗帜（移除重叠粗白圆环与错位小凸耳，由 near.js 单套斜角哥特大券收口！）
  const trainingArch = new THREE.Group();
  trainingArch.position.set(15.6, 0, -3.7);
  {
    [-2.05, 2.05].forEach((px, idx) => {
      const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 4.4, 1.05)), porcelainMat);
      pier.position.set(px, 2.2, 0);
      pier.castShadow = true;
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.28, 1.22)), stoneTrimMat);
      cap.position.set(px, 4.52, 0);
      trainingArch.add(pier, cap);

      // 悬挂维斯特利亚蓝银练武旗帜（动态随风摆动）
      const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 1.32, 8)), ironMat);
      pole.rotation.z = Math.PI * 0.5;
      pole.position.set(px, 4.18, 0.65);
      const bGeo = tracker.geo(new THREE.PlaneGeometry(0.86, 1.60, 4, 8));
      const bMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: bannerTex, side: THREE.DoubleSide, roughness: 0.55,
      }));
      const flag = new THREE.Mesh(bGeo, bMat);
      flag.position.set(px, 3.30, 0.66);
      trainingArch.add(pole, flag);
      windBanners.push({ mesh: flag, phase: idx * 1.6 });
    });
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
    trainingArch.add(sandPatch, dummyPost, dummyArm);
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
    // 实心防水八角石壁 (y=0.22..0.76，高于水面 0.68 严丝合缝)
    const seg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.86, 0.56, 0.42)), porcelainMat);
    seg.position.set(wx, 0.49, wz);
    seg.rotation.y = segRotY;
    seg.castShadow = true;
    seg.receiveShadow = true;
    // 外立面古典双层凹框浮雕石板 + 优雅香槟金细线脚（彻底删除孤立棕色“铜钱/按扣”圆饼！）
    const panelRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.36, 0.05)), stoneTrimMat);
    panelRim.position.set(Math.cos(a) * (octR + 0.22), 0.49, Math.sin(a) * (octR + 0.22));
    panelRim.rotation.y = segRotY;
    const panelInner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.24, 0.06)), porcelainMat);
    panelInner.position.set(Math.cos(a) * (octR + 0.23), 0.49, Math.sin(a) * (octR + 0.23));
    panelInner.rotation.y = segRotY;
    const panelGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.18, 0.024, 0.065)), goldMat);
    panelGoldLine.position.set(Math.cos(a) * (octR + 0.23), 0.675, Math.sin(a) * (octR + 0.23));
    panelGoldLine.rotation.y = segRotY;
    fountainGroup.add(seg, panelRim, panelInner, panelGoldLine);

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

    // 八角转角雕花方柱墩 + 古典雪瓷石瓮与淡金颈环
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
    const cornerCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.016, 8, 16)), goldMat);
    cornerCollar.rotation.x = Math.PI * 0.5;
    cornerCollar.position.set(cx, 1.63, cz);
    fountainGroup.add(cornerPier, cornerCap, cornerUrn, cornerCollar);
  }
  fBalusterInst.instanceMatrix.needsUpdate = true;
  fountainGroup.add(fBalusterInst);

  // 明亮浅冰蓝雪瓷马赛克池底（衬托透明清澈池水，绝不发黑！）
  const basinFloor = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(3.40, 48)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa6daf7,
      roughness: 0.45,
      metalness: 0.04,
    }))
  );
  basinFloor.rotation.x = -Math.PI * 0.5;
  basinFloor.position.y = 0.29;
  fountainGroup.add(basinFloor);

  // 严格贴合八角围栏内径的 48 段圆形清澈冰蓝水体（冰青 #7fd4ff → 海蓝渐变 + 焦散 + 8 处落水白涟漪！）
  const fountainWater = createCircularFountainWater(THREE, tracker, 3.38);
  fountainWater.mesh.position.set(0, 0.67, 0);
  fountainGroup.add(fountainWater.mesh);
  updatables.push((dt, el, env) => fountainWater.update(el, env));

  // 中心 LatheGeometry 巴洛克曲线大理石立柱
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
    new THREE.Vector2(0.10, 3.84),
  ];
  const pedestalCore = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedLathePts, 28)), porcelainMat);
  pedestalCore.castShadow = true;
  pedestalCore.receiveShadow = true;
  fountainGroup.add(pedestalCore);

  // 立柱淡金装饰束环与垂直雕花棱筋
  [0.84, 1.46, 2.52, 3.42].forEach((ry, idx) => {
    const rads = [0.56, 0.47, 0.37, 0.30];
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rads[idx], 0.028, 8, 28)), goldMat);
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

  // 三层 LatheGeometry 雕花贝壳压沿溢水盘 + 盘内冰蓝清澈镜面 + 淡金双线勾边 + 弧面莲瓣浮雕
  const bowlWaterMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7fd4ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.10,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.80,
  }));
  const scallopPetalGeo = createFountainScallopPetalGeo(THREE, tracker, 0.34, 0.40, 0.095);
  const bowlTiers = [
    { y: 1.65, rTop: 1.76, rBot: 0.64, h: 0.42, petals: 16, petalSc: 1.14 },
    { y: 2.68, rTop: 1.22, rBot: 0.46, h: 0.34, petals: 14, petalSc: 0.88 },
    { y: 3.55, rTop: 0.72, rBot: 0.28, h: 0.26, petals: 10, petalSc: 0.66 },
  ];
  bowlTiers.forEach((t, tierIdx) => {
    const bPts = [
      new THREE.Vector2(t.rBot * 0.85, -t.h * 0.56),
      new THREE.Vector2(t.rBot * 1.08, -t.h * 0.42),
      new THREE.Vector2(t.rTop * 0.68, -t.h * 0.18),
      new THREE.Vector2(t.rTop * 0.92, 0.02),
      new THREE.Vector2(t.rTop * 1.04, t.h * 0.28),
      new THREE.Vector2(t.rTop * 1.09, t.h * 0.42),
      new THREE.Vector2(t.rTop * 1.02, t.h * 0.50),
      new THREE.Vector2(t.rTop * 0.90, t.h * 0.44),
      new THREE.Vector2(t.rTop * 0.84, t.h * 0.18),
      new THREE.Vector2(t.rBot * 0.72, 0.02),
    ];
    const bowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bPts, 32)), porcelainMat);
    bowl.position.y = t.y;
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    // 盘内冰青蓄水面
    const bWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(t.rTop * 0.89, 28)), bowlWaterMat);
    bWater.rotation.x = -Math.PI * 0.5;
    bWater.position.y = t.y + t.h * 0.35;
    // 上下双道香槟淡金压沿滚边线脚
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(t.rTop * 1.05, 0.040 - tierIdx * 0.006, 10, 32)), goldMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = t.y + t.h * 0.46;
    const subMold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(t.rTop * 0.96, 0.024 - tierIdx * 0.003, 8, 32)), stoneTrimMat);
    subMold.rotation.x = Math.PI * 0.5;
    subMold.position.y = t.y + t.h * 0.14;
    fountainGroup.add(bowl, bWater, rim, subMold);

    // 环列贝壳/卷草弧面莲瓣压沿浮雕
    for (let i = 0; i < t.petals; i++) {
      const a = (i / t.petals) * Math.PI * 2;
      const petal = new THREE.Mesh(scallopPetalGeo, i % 2 === 0 ? stoneTrimMat : porcelainMat);
      petal.scale.setScalar(t.petalSc);
      petal.position.set(
        Math.cos(a) * (t.rTop * 0.80),
        t.y - t.h * 0.25,
        Math.sin(a) * (t.rTop * 0.80)
      );
      petal.rotation.order = 'YXZ';
      petal.rotation.set(0.46, -a + Math.PI * 0.5, 0);
      fountainGroup.add(petal);
    }
    // 鎏金精致吐水口
    if (tierIdx === 0 || tierIdx === 2) {
      for (let s = 0; s < 8; s++) {
        const a = (s / 8) * Math.PI * 2;
        const spoutR = tierIdx === 0 ? t.rTop * 0.95 : t.rTop * 0.78;
        const spout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.044, 0.16, 8)), goldMat);
        spout.position.set(Math.cos(a) * spoutR, t.y + t.h * 0.34, Math.sin(a) * spoutR);
        spout.rotation.set(0, -a, -Math.PI * 0.42);
        fountainGroup.add(spout);
      }
    }
  });

  // 顶部雕制精致的晶透冰莲 / 雪瓷雕花喷嘴雕塑（彻底告别大白粉笔头圆锥！）
  const nozzleGroup = new THREE.Group();
  nozzleGroup.position.set(0, 3.74, 0);
  {
    const nozzleUrn = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.18, 0.00),
        new THREE.Vector2(0.15, 0.08),
        new THREE.Vector2(0.11, 0.18),
        new THREE.Vector2(0.17, 0.30),
        new THREE.Vector2(0.14, 0.42),
        new THREE.Vector2(0.08, 0.50),
        new THREE.Vector2(0.10, 0.56),
        new THREE.Vector2(0.04, 0.62),
      ], 20)),
      porcelainMat
    );
    const nozzleGoldCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.018, 8, 20)), goldMat);
    nozzleGoldCollar.rotation.x = Math.PI * 0.5;
    nozzleGoldCollar.position.y = 0.28;

    // 6 片晶莹透明冰莲花瓣围拢顶部雪瓷喷嘴
    const crystalFinialMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc9eeff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.18,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    }));
    const nPetalGeo = createFountainScallopPetalGeo(THREE, tracker, 0.18, 0.36, 0.06);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const np = new THREE.Mesh(nPetalGeo, crystalFinialMat);
      np.position.set(Math.cos(a) * 0.13, 0.22, Math.sin(a) * 0.13);
      np.rotation.order = 'YXZ';
      np.rotation.set(0.34, -a + Math.PI * 0.5, 0);
      nozzleGroup.add(np);
    }
    const tipBud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.085, 1)), crystalFinialMat);
    tipBud.scale.set(0.85, 1.55, 0.85);
    tipBud.position.y = 0.68;
    const tipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.012, 8, 16)), goldMat);
    tipRing.rotation.x = Math.PI * 0.5;
    tipRing.position.y = 0.55;
    nozzleGroup.add(nozzleUrn, nozzleGoldCollar, tipBud, tipRing);
  }
  fountainGroup.add(nozzleGroup);

  // 半透明柔边渐变水丝弧带 Shader（NormalBlending 防 Bloom 炸白！透明清澈 0.55..0.72 + 流动丝缕高光）
  const fountainStreamMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFreeze: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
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
      uniform float uFreeze;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        float speed = mix(2.35, 0.25, uFreeze);
        float flow1 = fract(vUv.x * 5.0 - uTime * speed + sin(vUv.y * 6.28318) * 0.08);
        float flow2 = fract(vUv.x * 9.0 - uTime * speed * 1.4 + vUv.y * 2.0);
        float silk = 0.52 + 0.48 * sin(flow1 * 6.28318);
        float streak = smoothstep(0.30, 0.88, sin(flow2 * 6.28318) * 0.5 + 0.5);
        float glint = pow(max(0.0, sin(vUv.x * 22.0 - uTime * 4.6 + vUv.y * 12.0)), 6.0);

        // 柔和菲涅耳边羽化，消除生硬管壁边界
        float ndv = clamp(abs(dot(normalize(vNormalV), normalize(vViewPos))), 0.0, 1.0);
        float softCylinder = smoothstep(0.06, 0.58, ndv);
        float endFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.82, vUv.x);

        vec3 aquaBase = vec3(0.56, 0.86, 0.99);
        vec3 foamHi   = vec3(0.94, 0.99, 1.00);
        vec3 waterCol = mix(aquaBase, foamHi, silk * 0.45 + streak * 0.35 + glint * 0.35);
        vec3 iceCol   = mix(vec3(0.52, 0.88, 1.0), vec3(0.95, 0.99, 1.0), 0.5 + 0.5 * silk);
        vec3 col = mix(waterCol, iceCol, uFreeze);

        float baseAlpha = mix(0.54, 0.72, silk * 0.55 + streak * 0.45) + uFreeze * 0.14;
        float alpha = baseAlpha * softCylinder * endFade;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.76));
      }
    `,
  }));

  // 8 股优雅轻盈的三层抛物线柔边水丝弧带（顶冠轻弧 + 上盘→中盘 + 中盘→底盘 + 底盘→清澈主池）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    // 顶冠优雅上扬细水丝（从冰莲喷嘴轻洒入顶盘）
    const crownArc = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 0.06, 4.38, sa * 0.06),
      new THREE.Vector3(ca * 0.34, 4.96, sa * 0.34),
      new THREE.Vector3(ca * 0.56, 3.64, sa * 0.56)
    );
    // 顶盘 → 中盘纤细水弧
    const upperCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 0.62, 3.64, sa * 0.62),
      new THREE.Vector3(ca * 0.96, 3.86, sa * 0.96),
      new THREE.Vector3(ca * 1.06, 2.78, sa * 1.06)
    );
    // 中盘 → 底盘轻弧
    const midCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 1.18, 2.76, sa * 1.18),
      new THREE.Vector3(ca * 1.48, 2.92, sa * 1.48),
      new THREE.Vector3(ca * 1.56, 1.78, sa * 1.56)
    );
    // 底盘 → 主池优雅长水弧（落点精准落在 r=2.38 白色涟漪圆环中心！）
    const lowerCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 1.68, 1.76, sa * 1.68),
      new THREE.Vector3(ca * 2.18, 2.02, sa * 2.18),
      new THREE.Vector3(ca * 2.38, 0.68, sa * 2.38)
    );
    fountainGroup.add(
      new THREE.Mesh(createTaperedWaterArcGeo(THREE, tracker, crownArc, 0.011, 0.018, 0.024, 14, 6), fountainStreamMat),
      new THREE.Mesh(createTaperedWaterArcGeo(THREE, tracker, upperCurve, 0.014, 0.022, 0.028, 14, 6), fountainStreamMat),
      new THREE.Mesh(createTaperedWaterArcGeo(THREE, tracker, midCurve, 0.016, 0.025, 0.032, 14, 6), fountainStreamMat),
      new THREE.Mesh(createTaperedWaterArcGeo(THREE, tracker, lowerCurve, 0.018, 0.028, 0.036, 16, 6), fountainStreamMat)
    );
  }

  // 落水点局部柔和水花雾粒（大幅精简至 42 颗，NormalBlending 极细软雾，绝不产生满屏浮噪白点！）
  const mistCount = 42;
  const mistPos = new Float32Array(mistCount * 3);
  const mistPhase = new Float32Array(mistCount);
  for (let i = 0; i < mistCount; i++) {
    const spoutIdx = i % 8;
    const a = (spoutIdx / 8) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const r = 2.15 + rng() * 0.45;
    mistPos[i * 3] = Math.cos(a) * r;
    mistPos[i * 3 + 1] = 0.72 + rng() * 0.65;
    mistPos[i * 3 + 2] = Math.sin(a) * r;
    mistPhase[i] = rng() * Math.PI * 2;
  }
  const mistGeo = tracker.geo(new THREE.BufferGeometry());
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  const mistPoints = new THREE.Points(
    mistGeo,
    tracker.mat(new THREE.PointsMaterial({
      map: worldTex.glowDisc(),
      color: 0xe6f7ff,
      size: 0.22,
      transparent: true,
      opacity: 0.30,
      blending: THREE.NormalBlending,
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
  const urnRoseGeo = createMultiPetalRoseGeo(THREE, tracker, false, H);
  const hedgePlanterCupGeo = createClassicalUrnGeo(THREE, tracker, 0.58, 0.34, true, 16);

  /** R7 P0-2：法式圆润修剪黄杨球花圃（接入 3A H.createSculptedBush：真 3D 多瓣有机叶核 + 切向包覆球冠弧面叶团 + 球面法线 + 掠角淡隐，彻底根除 transparent+alphaTest 乳白发糊与竖直纸刀！） */
  function buildFormalHedgeBed(cx, cz) {
    const bg = new THREE.Group();
    bg.name = cx < 0 ? 'formalHedgeBed_L' : 'formalHedgeBed_R';
    bg.position.set(cx, 0, cz);

    // 圆润雪瓷曲边围石（48 段倒角环，外径收紧至 1.15m）
    const outerRim = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.93, 0.00),
        new THREE.Vector2(1.13, 0.00),
        new THREE.Vector2(1.15, 0.14),
        new THREE.Vector2(1.09, 0.22),
        new THREE.Vector2(0.97, 0.22),
        new THREE.Vector2(0.93, 0.16),
      ], 48)),
      porcelainMat
    );
    outerRim.castShadow = true;
    outerRim.receiveShadow = true;

    const soil = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.92, 0.95, 0.17, 32)),
      gardenSoilMat
    );
    soil.position.y = 0.085;
    bg.add(outerRim, soil);

    // 4 株法式对称 3A 体积化黄杨球盆栽（严守 ±1.02, ±0.70 紧凑贴合围石，全距喷泉/凉亭/礼拜堂安全净距！）
    const topiaryPos = [
      [-1.02, -0.70], [1.02, -0.70], [-1.02, 0.70], [1.02, 0.70],
    ];
    bg.userData.topiaryLocalPos = topiaryPos;
    const potBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.27, 0.24, 16));
    const potCapGeo = tracker.geo(new THREE.CylinderGeometry(0.26, 0.22, 0.06, 16));
    const topiarySoilGeo = tracker.geo(new THREE.CylinderGeometry(0.19, 0.17, 0.04, 14));

    topiaryPos.forEach(([tx, tz], pIdx) => {
      const pBase = new THREE.Mesh(potBaseGeo, stoneTrimMat);
      pBase.name = `${bg.name}_pot_${pIdx}`;
      pBase.position.set(tx, 0.12, tz);
      const pCap = new THREE.Mesh(potCapGeo, porcelainMat);
      pCap.position.set(tx, 0.265, tz);
      const cup = new THREE.Mesh(hedgePlanterCupGeo, porcelainMat);
      cup.scale.setScalar(0.76);
      cup.position.set(tx, 0.285, tz);
      const cupBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.016, 8, 18)), goldMat);
      cupBand.rotation.x = Math.PI * 0.5;
      cupBand.position.set(tx, 0.62, tz);
      const tSoil = new THREE.Mesh(topiarySoilGeo, gardenSoilMat);
      tSoil.position.set(tx, 0.675, tz);
      bg.add(pBase, pCap, cup, cupBand, tSoil);

      const bushSeed = Math.round((cx + 20) * 19 + (cz + 20) * 7 + pIdx * 31);
      const urnBush = H.createSculptedBush(tracker, {
        style: 'oak',
        shape: 'mound',
        width: 0.78,
        height: 0.72,
        depth: 0.78,
        layers: 9,
        seed: bushSeed,
        color: 0xf4fff2,
        swayAmp: 0.022,
        withShadow: false,
      });
      urnBush.position.set(tx, 0.65, tz);
      bg.add(urnBush);
      updatables.push((dt, el, env) => urnBush.update(el, env));

      const tShadow = H.createContactShadowDecal(tracker, { w: 0.86, d: 0.86, opacity: 0.32, y: 0.012, color: 0x243859 });
      tShadow.position.set(tx, 0.012, tz);
      bg.add(tShadow);
    });

    flowerBedsGroup.add(bg);
  }
  // R4 P0-1：对称迁至喷泉斜后方开阔草坪 (±5.65, -7.85)，避开喷泉圆台、礼拜堂扶壁、凉亭台阶与后排树干！
  buildFormalHedgeBed(-5.65, -7.85);
  buildFormalHedgeBed(5.65, -7.85);

  // 左下角高精度 64 段倒角半月形雪瓷白石台面（R4 P2-2：收径至 1.92m 并右移至 x=-3.65，彻底避让左下前景拱柱阶座 (-5.95, 4.80) 与花坛缘石！）
  const frontBellBed = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.01, 0.00),
      new THREE.Vector2(1.92, 0.00),
      new THREE.Vector2(1.88, 0.08),
      new THREE.Vector2(1.83, 0.12),
      new THREE.Vector2(1.80, 0.21),
      new THREE.Vector2(1.73, 0.25),
      new THREE.Vector2(0.01, 0.25),
    ], 64, -Math.PI * 0.5, Math.PI)),
    porcelainMat
  );
  frontBellBed.name = 'frontBellBed';
  frontBellBed.position.set(-3.65, 0.0, 3.55);
  frontBellBed.receiveShadow = true;
  const frontBellTrim = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.01, 0.25),
      new THREE.Vector2(1.66, 0.25),
      new THREE.Vector2(1.62, 0.285),
      new THREE.Vector2(0.01, 0.285),
    ], 64, -Math.PI * 0.5, Math.PI)),
    stoneTrimMat
  );
  frontBellTrim.position.set(-3.65, 0.0, 3.55);
  frontBellTrim.receiveShadow = true;
  // R3 P0-1 + R4 P2-2：半月鎏金饰环严格同心匹配收径右移后的 frontBellBed（100% 落于 z > 3.55 台面内！）
  const frontBellGold = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.65, 0.015, 8, 64, Math.PI)),
    goldMat
  );
  frontBellGold.name = 'frontBellGold';
  frontBellGold.rotation.set(Math.PI * 0.5, 0, 0);
  frontBellGold.position.set(-3.65, 0.275, 3.55);
  group.add(frontBellBed, frontBellTrim, frontBellGold);

  // 前景 3 处绿色草坪专属湿润黑腐殖土花坛（P2-2 + P1-2：挂载程序化凹凸/粗糙度腐殖土 + 3D 低矮绿叶垫核心，杜绝平涂棕色裸土圈！）
  const foregroundSoilBeds = [
    { cx: 1.95,  cz: 4.46, rx: 3.10, rz: 0.88 },
    { cx: 10.7,  cz: 4.15, rx: 1.46, rz: 0.54 },
    { cx: -12.6, cz: 4.12, rx: 2.28, rz: 0.58 },
  ];
  const bedFoliageCoreTex = createHedgeBoxwoodTextures(THREE, tracker);
  const bedFoliageCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: bedFoliageCoreTex.map,
    normalMap: bedFoliageCoreTex.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.01,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(bedFoliageCoreMat, {
      grazingFade: false,
      doubleSideSphericalNormal: false,
      sssColor: 0xdff7b8,
      sssStrength: 0.28,
      cacheTag: 'flowerbed_inner_core',
    });
  }
  foregroundSoilBeds.forEach((sb, bIdx) => {
    const soilPatch = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.0, 1.04, 0.05, 48)), gardenSoilMat);
    soilPatch.scale.set(sb.rx, 1, sb.rz);
    soilPatch.position.set(sb.cx, 0.005, sb.cz);
    soilPatch.receiveShadow = true;
    group.add(soilPatch);

    // 紧贴花坛内部起伏的 3D 有机绿叶底层垫核（消除叶隙间露出成片平涂棕土）
    const coreGeo = new THREE.SphereGeometry(1.0, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const cp = coreGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const vx = cp.getX(i), vy = cp.getY(i), vz = cp.getZ(i);
      const lump = 1.0 + Math.sin(vx * 5.2 + bIdx * 1.9) * 0.08 + Math.cos(vz * 6.4 - vx * 3.1) * 0.07;
      cp.setXYZ(i, vx * sb.rx * 0.92 * lump, vy * 0.16 * lump, vz * sb.rz * 0.84 * lump);
    }
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(coreGeo, { x: 0, y: 0.02, z: 0 }, {
        upBias: 0.22,
        innerAO: 0.72,
        outerAO: 1.04,
      });
    } else {
      coreGeo.computeVertexNormals();
    }
    const coreMesh = new THREE.Mesh(tracker.geo(coreGeo), bedFoliageCoreMat);
    coreMesh.position.set(sb.cx, 0.012, sb.cz);
    coreMesh.receiveShadow = true;
    group.add(coreMesh);
  });

  // 三层立体花园植被：底层柔绿立体灌木叶打底 + 中层绯红/珊瑚粉/象牙白多层玫瑰团 + 上层优雅垂穗 3D 蓝紫/雪白风铃草！
  const bellBlueEntries = [];
  const bellWhiteEntries = [];
  const roseEntries = [];
  const lowShrubEntries = [];

  function sampleEllipticalSoilBed(cx, cz, rx, rz, yBase, count, checkStone, onAccept) {
    for (let i = 0; i < count; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng());
      const fx = cx + Math.cos(ang) * rx * rad;
      const fz = cz + Math.sin(ang) * rz * rad;
      if (checkStone && isNearStonePath(fx, fz, 0.42, false)) continue;
      onAccept(fx, yBase, fz);
    }
  }

  // 严格内缩至白石缘石内壁 >= 0.28m（花坛内壁 rx_in - 0.55, rz_in - 0.36，含花簇半宽与风摆绝不捅穿石框！）
  const bellSoilBeds = [
    { cx: 1.95,  cz: 4.46, rx: 2.52, rz: 0.44, y: 0.025, n: 52, checkStone: false },
    { cx: 10.7,  cz: 4.15, rx: 1.02, rz: 0.24, y: 0.025, n: 22, checkStone: false },
    { cx: -12.6, cz: 4.12, rx: 1.68, rz: 0.22, y: 0.025, n: 28, checkStone: false },
    { cx: -5.65, cz: -7.85, rx: 0.66, rz: 0.66, y: 0.16,  n: 26, checkStone: false },
    { cx: -8.25, cz: -6.25, rx: 0.78, rz: 0.42, y: 0.00,  n: 20, checkStone: true },
  ];
  bellSoilBeds.forEach((bed) => {
    sampleEllipticalSoilBed(bed.cx, bed.cz, bed.rx, bed.rz, bed.y, bed.n, bed.checkStone, (fx, fy, fz) => {
      const entry = {
        x: fx,
        y: fy,
        z: fz,
        sc: 0.78 + rng() * 0.36,
        h: 0.84 + rng() * 0.32,
        phase: rng() * Math.PI * 2,
        rotY: rng() * Math.PI * 2,
      };
      if (rng() < 0.68) bellBlueEntries.push(entry);
      else bellWhiteEntries.push(entry);
    });
  });

  // 绯红/珊瑚粉/象牙白立体玫瑰种植区（严格位于内缩安全域内）
  const roseSoilBeds = [
    { cx: 5.65,  cz: -7.85, rx: 0.66, rz: 0.66, y: 0.16,  n: 26, checkStone: false },
    { cx: -5.65, cz: -7.85, rx: 0.62, rz: 0.62, y: 0.16,  n: 14, checkStone: false },
    { cx: 12.8,  cz: -4.8,  rx: 0.92, rz: 0.62, y: 0.00,  n: 24, checkStone: true },
    { cx: 1.95,  cz: 4.46,  rx: 2.40, rz: 0.38, y: 0.025, n: 26, checkStone: false },
    { cx: 10.7,  cz: 4.15,  rx: 0.94, rz: 0.20, y: 0.025, n: 12, checkStone: false },
    { cx: -12.6, cz: 4.12,  rx: 1.56, rz: 0.18, y: 0.025, n: 14, checkStone: false },
  ];
  roseSoilBeds.forEach((bed) => {
    sampleEllipticalSoilBed(bed.cx, bed.cz, bed.rx, bed.rz, bed.y, bed.n, bed.checkStone, (fx, fy, fz) => {
      roseEntries.push({
        x: fx,
        y: fy,
        z: fz,
        h: 0.72 + rng() * 0.36,
        phase: rng() * Math.PI * 2,
        rotY: rng() * Math.PI * 2,
      });
    });
  });

  // R3 P0-3：共享立体双面交叉锯齿叶簇几何 + 材质（彻底删除前景“西瓜/龟壳”光面多面体球灌木！）
  const serratedShrubTex = (worldTex && typeof worldTex.serratedLeafCluster === 'function' ? worldTex.serratedLeafCluster('oak') : null)
    || (worldTex && typeof worldTex.foliageCluster === 'function' ? worldTex.foliageCluster('oak') : null)
    || urnFoliageTex
    || null;

  function createCrossedShrubSprigGeo(w = 0.44, h = 0.38) {
    const planes = [
      { ry: 0.0, rx: 0.18, rz: 0.08 },
      { ry: 1.24, rx: -0.15, rz: -0.10 },
    ];
    const base = new THREE.PlaneGeometry(w, h, 3, 3);
    const bp = base.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i) / (w * 0.5);
      const y = bp.getY(i) / (h * 0.5);
      bp.setZ(i, (0.32 - (x * x + y * y) * 0.30) * w * 0.30);
    }
    const sp = bp.array, su = base.attributes.uv.array, si = base.index.array, vc = bp.count;
    const outP = new Float32Array(sp.length * 2);
    const outU = new Float32Array(su.length * 2);
    const outI = new Uint16Array(si.length * 2);
    const tv = new THREE.Vector3(), tq = new THREE.Quaternion(), te = new THREE.Euler();
    for (let p = 0; p < 2; p++) {
      te.set(planes[p].rx, planes[p].ry, planes[p].rz, 'YXZ');
      tq.setFromEuler(te);
      for (let vi = 0; vi < vc; vi++) {
        tv.set(sp[vi * 3], sp[vi * 3 + 1], sp[vi * 3 + 2]).applyQuaternion(tq);
        outP[p * sp.length + vi * 3] = tv.x;
        outP[p * sp.length + vi * 3 + 1] = tv.y;
        outP[p * sp.length + vi * 3 + 2] = tv.z;
        outU[p * su.length + vi * 2] = su[vi * 2];
        outU[p * su.length + vi * 2 + 1] = su[vi * 2 + 1];
      }
      for (let ii = 0; ii < si.length; ii++) outI[p * si.length + ii] = si[ii] + p * vc;
    }
    base.dispose();
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(outP, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(outU, 2));
    g.setIndex(new THREE.BufferAttribute(outI, 1));
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(g, { x: 0, y: 0.02, z: 0 }, {
        upBias: h * 0.30,
        innerAO: 0.78,
        outerAO: 1.05,
      });
    } else {
      g.computeVertexNormals();
    }
    return g;
  }

  // 低矮柔绿多层弧面灌木叶丛底垫 + 密集周缘垂裙绿叶环（彻底遮严花坛内圈泥土，零裸棕环！）
  [
    { cx: 1.95,  cz: 4.46, rx: 2.66, rz: 0.62, y: 0.025, n: 60, rimN: 34, rimRx: 2.84, rimRz: 0.74 },
    { cx: 10.7,  cz: 4.15, rx: 1.12, rz: 0.30, y: 0.025, n: 20, rimN: 16, rimRx: 1.28, rimRz: 0.42 },
    { cx: -12.6, cz: 4.12, rx: 1.78, rz: 0.28, y: 0.025, n: 26, rimN: 20, rimRx: 2.02, rimRz: 0.44 },
    { cx: -5.65, cz: -7.85, rx: 0.72, rz: 0.72, y: 0.16, n: 20, rimN: 12, rimRx: 0.80, rimRz: 0.80 },
    { cx: 5.65,  cz: -7.85, rx: 0.72, rz: 0.72, y: 0.16, n: 20, rimN: 12, rimRx: 0.80, rimRz: 0.80 },
  ].forEach((bed) => {
    sampleEllipticalSoilBed(bed.cx, bed.cz, bed.rx, bed.rz, bed.y, bed.n, false, (fx, fy, fz) => {
      const baseSc = 0.76 + rng() * 0.38;
      // 底层深荫叶簇 + 中层丰盈叶簇 + 顶层暖阳新叶
      lowShrubEntries.push(
        { x: fx + (rng() - 0.5) * 0.09, y: fy + 0.09, z: fz + (rng() - 0.5) * 0.08, sc: baseSc * 1.14, rotY: rng() * Math.PI * 2, rx: (rng() - 0.5) * 0.36, rz: (rng() - 0.5) * 0.36, shade: 0.14 },
        { x: fx + (rng() - 0.5) * 0.08, y: fy + 0.17, z: fz + (rng() - 0.5) * 0.07, sc: baseSc * 0.98, rotY: rng() * Math.PI * 2, rx: (rng() - 0.5) * 0.40, rz: (rng() - 0.5) * 0.40, shade: 0.56 },
        { x: fx + (rng() - 0.5) * 0.06, y: fy + 0.24, z: fz + (rng() - 0.5) * 0.06, sc: baseSc * 0.80, rotY: rng() * Math.PI * 2, rx: (rng() - 0.5) * 0.42, rz: (rng() - 0.5) * 0.42, shade: 0.94 }
      );
    });
    // 沿白石缘石内壁环绕一圈丰盈低矮垂裙叶带（紧贴缘石内侧不外穿，100% 隐藏裸露棕色土边！）
    for (let k = 0; k < bed.rimN; k++) {
      const a = (k / bed.rimN) * Math.PI * 2 + (rng() - 0.5) * 0.14;
      const rJit = 0.88 + rng() * 0.12;
      const rxP = bed.cx + Math.cos(a) * bed.rimRx * rJit;
      const rzP = bed.cz + Math.sin(a) * bed.rimRz * rJit;
      const scRim = 0.82 + rng() * 0.32;
      lowShrubEntries.push(
        { x: rxP, y: bed.y + 0.08, z: rzP, sc: scRim * 1.06, rotY: a + Math.PI * 0.5, rx: (rng() - 0.5) * 0.28, rz: (rng() - 0.5) * 0.28, shade: 0.34 },
        { x: rxP, y: bed.y + 0.14, z: rzP, sc: scRim * 0.84, rotY: a + rng(), rx: (rng() - 0.5) * 0.34, rz: (rng() - 0.5) * 0.34, shade: 0.72 }
      );
    }
  });
  const lowShrubGeo = createCrossedShrubSprigGeo(0.42, 0.34);
  const lowShrubMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: serratedShrubTex,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.01,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(lowShrubMat, {
      grazingFade: true,
      edgeMin: 0.14,
      edgeMax: 0.36,
      doubleSideSphericalNormal: true,
      sssColor: 0xdff7b8,
      sssStrength: 0.36,
      cacheTag: 'low_shrub',
    });
  }
  const lowShrubInst = new THREE.InstancedMesh(lowShrubGeo, lowShrubMat, Math.max(1, lowShrubEntries.length));
  const lsDummy = new THREE.Object3D();
  const lsCol = new THREE.Color();
  const shrubColLow = new THREE.Color(0x235430);
  const shrubColMid = new THREE.Color(0x478c47);
  const shrubColTop = new THREE.Color(0x84c265);
  lowShrubEntries.forEach((ls, idx) => {
    lsDummy.position.set(ls.x, ls.y, ls.z);
    lsDummy.rotation.set(ls.rx, ls.rotY, ls.rz);
    lsDummy.scale.set(ls.sc * 1.12, ls.sc * 0.90, ls.sc * 1.10);
    lsDummy.updateMatrix();
    lowShrubInst.setMatrixAt(idx, lsDummy.matrix);
    if (ls.shade < 0.5) lsCol.copy(shrubColLow).lerp(shrubColMid, ls.shade * 2.0);
    else lsCol.copy(shrubColMid).lerp(shrubColTop, (ls.shade - 0.5) * 2.0);
    lsCol.offsetHSL(((idx % 7) - 3) * 0.004, 0, 0);
    lowShrubInst.setColorAt(idx, lsCol);
  });
  lowShrubInst.instanceMatrix.needsUpdate = true;
  if (lowShrubInst.instanceColor) lowShrubInst.instanceColor.needsUpdate = true;
  group.add(lowShrubInst);

  // 优雅垂穗 3D 蓝紫/雪白风铃草 InstancedMesh（接入 3A 透光 SSS 柔和包边）
  const bellDroopGeo = createDroopingBellflowerGeo(THREE, tracker);
  const bellBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: 0x4c6ef5,
    emissiveIntensity: 0.08,
    roughness: 0.56,
    side: THREE.DoubleSide,
  }));
  const bellWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: 0xbfe6ff,
    emissiveIntensity: 0.06,
    roughness: 0.54,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(bellBlueMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xcfe4ff,
      sssStrength: 0.28,
      cacheTag: 'bell_blue',
    });
    H.injectGrazingFadeFoliageShader(bellWhiteMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xeff8ff,
      sssStrength: 0.26,
      cacheTag: 'bell_white',
    });
  }

  const bellBlueInst = new THREE.InstancedMesh(bellDroopGeo, bellBlueMat, Math.max(1, bellBlueEntries.length));
  bellBlueInst.count = bellBlueEntries.length;
  const bellBluePalette = [0x8ea8ff, 0x93c5fd, 0xa5b4fc, 0x7dd3fc, 0xb8a6ff];
  for (let i = 0; i < bellBlueEntries.length; i++) {
    lsCol.setHex(bellBluePalette[i % bellBluePalette.length]);
    bellBlueInst.setColorAt(i, lsCol);
  }
  if (bellBlueInst.instanceColor) bellBlueInst.instanceColor.needsUpdate = true;

  const bellWhiteInst = new THREE.InstancedMesh(bellDroopGeo, bellWhiteMat, Math.max(1, bellWhiteEntries.length));
  bellWhiteInst.count = bellWhiteEntries.length;
  const bellWhitePalette = [0xf8fbff, 0xeef6ff, 0xfffdf5, 0xe0f2fe];
  for (let i = 0; i < bellWhiteEntries.length; i++) {
    lsCol.setHex(bellWhitePalette[i % bellWhitePalette.length]);
    bellWhiteInst.setColorAt(i, lsCol);
  }
  if (bellWhiteInst.instanceColor) bellWhiteInst.instanceColor.needsUpdate = true;

  // R7 P1-2：立体多层弧面玫瑰叶丛花座（含精致 3D 内叶核 + 5 组弧曲锯齿叶冠 + 球面法线转移 + WebGL2 掠角淡隐！）
  const roseFoliageGeo = (() => {
    const sprayDefs = [
      { pos: [0.00, 0.14, 0.00], rot: [0.10, 0.15, 0.06], sc: 1.06, shade: 0.86 },
      { pos: [0.11, 0.12, 0.06], rot: [0.42, 0.62, -0.22], sc: 0.90, shade: 0.56 },
      { pos: [-0.11, 0.12, 0.05], rot: [0.40, -0.68, 0.24], sc: 0.90, shade: 0.52 },
      { pos: [0.04, 0.11, -0.11], rot: [-0.38, 2.30, 0.16], sc: 0.92, shade: 0.26 },
      { pos: [-0.05, 0.09, -0.08], rot: [-0.42, -2.25, -0.18], sc: 0.94, shade: 0.18 },
    ];
    const base = new THREE.PlaneGeometry(0.32, 0.26, 3, 3);
    const bp = base.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i) / 0.16, y = bp.getY(i) / 0.13;
      bp.setZ(i, (0.30 - (x * x + y * y) * 0.28) * 0.082);
    }
    const sp = bp.array, su = base.attributes.uv.array, si = base.index.array, vc = bp.count;
    const positions = [];
    const uvs = [];
    const colors = [];
    const indices = [];
    const tv = new THREE.Vector3(), m4 = new THREE.Matrix4(), tq = new THREE.Quaternion(), te = new THREE.Euler();
    const tp = new THREE.Vector3(), ts = new THREE.Vector3();
    const cTmp = new THREE.Color();
    // 内部柔和 3D 绿叶小垫核（防止花座内部透空）
    const innerCore = new THREE.IcosahedronGeometry(0.11, 1);
    const icPos = innerCore.attributes.position;
    const icUv = innerCore.attributes.uv;
    const icIdx = innerCore.index ? innerCore.index.array : null;
    for (let vi = 0; vi < icPos.count; vi++) {
      const x = icPos.getX(vi), y = icPos.getY(vi), z = icPos.getZ(vi);
      positions.push(x * 1.15, 0.10 + y * 0.65, z * 1.15);
      uvs.push(icUv ? icUv.getX(vi) : 0.5, icUv ? icUv.getY(vi) : 0.5);
      const tCore = Math.max(0, Math.min(1, (y + 0.11) / 0.22));
      cTmp.copy(shrubColLow).lerp(shrubColMid, tCore * 0.72);
      colors.push(cTmp.r, cTmp.g, cTmp.b);
    }
    if (icIdx) {
      for (let ii = 0; ii < icIdx.length; ii++) indices.push(icIdx[ii]);
    } else {
      for (let ii = 0; ii < icPos.count; ii++) indices.push(ii);
    }
    innerCore.dispose();

    for (let s = 0; s < sprayDefs.length; s++) {
      const sd = sprayDefs[s];
      for (let cross = 0; cross < 2; cross++) {
        const vOff = positions.length / 3;
        te.set(sd.rot[0] + (cross ? -0.14 : 0), sd.rot[1] + cross * 1.18, sd.rot[2], 'YXZ');
        tq.setFromEuler(te);
        tp.set(sd.pos[0], sd.pos[1], sd.pos[2]);
        ts.setScalar(sd.sc);
        m4.compose(tp, tq, ts);
        for (let vi = 0; vi < vc; vi++) {
          tv.set(sp[vi * 3], sp[vi * 3 + 1], sp[vi * 3 + 2]).applyMatrix4(m4);
          positions.push(tv.x, tv.y, tv.z);
          uvs.push(su[vi * 2], su[vi * 2 + 1]);
          const hFrac = Math.max(0, Math.min(1, (tv.y - 0.02) / 0.26));
          const shT = Math.max(0, Math.min(1, sd.shade * 0.55 + hFrac * 0.45));
          if (shT < 0.5) cTmp.copy(shrubColLow).lerp(shrubColMid, shT * 2.0);
          else cTmp.copy(shrubColMid).lerp(shrubColTop, (shT - 0.5) * 2.0);
          colors.push(cTmp.r, cTmp.g, cTmp.b);
        }
        for (let ii = 0; ii < si.length; ii++) indices.push(si[ii] + vOff);
      }
    }
    base.dispose();
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(g, { x: 0, y: 0.11, z: 0 }, {
        upBias: 0.14,
        writeVertexAO: false,
      });
    } else {
      g.computeVertexNormals();
    }
    return g;
  })();
  const roseFoliageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: serratedShrubTex,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.76,
    metalness: 0.01,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(roseFoliageMat, {
      grazingFade: true,
      edgeMin: 0.14,
      edgeMax: 0.36,
      doubleSideSphericalNormal: true,
      sssColor: 0xdff7b8,
      sssStrength: 0.34,
      cacheTag: 'rose_foliage',
    });
  }
  const roseFoliageInst = new THREE.InstancedMesh(roseFoliageGeo, roseFoliageMat, Math.max(1, roseEntries.length));
  roseFoliageInst.count = roseEntries.length;
  const roseFoliageTint = [0xffffff, 0xf2fce8, 0xe2f5dc, 0xfafee8];
  for (let i = 0; i < roseEntries.length; i++) {
    lsCol.setHex(roseFoliageTint[i % roseFoliageTint.length]);
    roseFoliageInst.setColorAt(i, lsCol);
  }
  if (roseFoliageInst.instanceColor) roseFoliageInst.instanceColor.needsUpdate = true;

  const roseGeo = createMultiPetalRoseGeo(THREE, tracker, true, H);
  const roseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: 0x4f1224,
    emissiveIntensity: 0.07,
    roughness: 0.48,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(roseMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xffe4ec,
      sssStrength: 0.34,
      cacheTag: 'fg_rose',
    });
  }
  const roseInst = new THREE.InstancedMesh(roseGeo, roseMat, Math.max(1, roseEntries.length));
  roseInst.count = roseEntries.length;
  // R7 P1-2：柔和绯粉 / 象牙雪白 / 冰霜淡蓝玫瑰配色
  const rosePalette = [0xf48da6, 0xfff5f0, 0xb8dcff, 0xd8466a, 0xffdde6, 0xe8f4ff];
  const initCol = new THREE.Color();
  for (let i = 0; i < roseEntries.length; i++) {
    initCol.setHex(rosePalette[i % rosePalette.length]);
    roseInst.setColorAt(i, initCol);
  }
  if (roseInst.instanceColor) roseInst.instanceColor.needsUpdate = true;
  group.add(bellBlueInst, bellWhiteInst, roseFoliageInst, roseInst);

  // 左右前景低矮雪瓷铁艺矮栏（R5 P2-2：已移除左缘截断旧粗模浇花壶；R5 P0-2：右段起于 12.6 彻底避让东移后的 2 号花坛）
  [[-19.5, -10.5], [12.6, 19.5]].forEach(([x0, x1]) => {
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
      const ball = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), goldMat);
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
  // Fix-Wave-2A · 白石圆顶凉亭 3A 重塑：完整锻铁吊链宫灯 + 多级古典檐口柱础 + 密集立体玫瑰藤 + 精致茶具 (x=8.6, z=-4.4)
  // =========================================================================
  const gazeboGroup = new THREE.Group();
  gazeboGroup.position.set(8.6, 0, -4.4);
  group.add(gazeboGroup);

  const gBase1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.58, 2.74, 0.22, 36)), stoneTrimMat);
  gBase1.position.y = 0.11;
  gBase1.receiveShadow = true;
  const gBase2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.30, 2.40, 0.22, 36)), porcelainMat);
  gBase2.position.y = 0.32;
  gBase2.receiveShadow = true;
  gazeboGroup.add(gBase1, gBase2);

  // 共享立体月季叶底与玫瑰花簇收集器（P1-2：手绘叶脉贴图 + 渐变顶点色 + 球面法线 + WebGL2 掠角淡隐，自然融合雪瓷石柱！）
  const vineWoodMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b4d32, roughness: 0.86 }));
  const gazeboLeafGeo = createIvyLeafGeo(THREE, tracker, H);
  const gazeboLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: leafVeinTex,
    vertexColors: true,
    alphaTest: 0.28,
    roughness: 0.66,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(gazeboLeafMat, {
      grazingFade: true,
      edgeMin: 0.14,
      edgeMax: 0.34,
      doubleSideSphericalNormal: true,
      sssColor: 0xdff7b8,
      sssStrength: 0.36,
      cacheTag: 'gazebo_vine_leaf',
    });
  }
  const climbingRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: 0x4a1020,
    emissiveIntensity: 0.07,
    roughness: 0.48,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(climbingRoseMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xffe4ec,
      sssStrength: 0.34,
      cacheTag: 'gazebo_vine_rose',
    });
  }

  const gColPlinthGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.16, 0.42));
  const gColBaseTorusGeo = tracker.geo(new THREE.TorusGeometry(0.165, 0.042, 8, 18));
  gColBaseTorusGeo.rotateX(Math.PI * 0.5);
  const gColCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.125, 0.0),
    new THREE.Vector2(0.165, 0.08),
    new THREE.Vector2(0.225, 0.19),
    new THREE.Vector2(0.245, 0.24),
  ], 16));
  const gColAbacusGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.09, 0.46));

  const gLeafSamples = [];
  const gRoseSamples = [];
  const gLeafPalette = [0x1f522d, 0x2a6939, 0x388246, 0x489652, 0x1a4424];
  const gRosePalette = [0xc92a4d, 0xef7890, 0xfff5f0, 0xdc4467, 0xf7a4b6];

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(a) * 1.98, pz = Math.sin(a) * 1.98;

    // 1. 古典柱础（Plinth + Base Torus）+ 12 槽古典凹槽柱身 + 科林斯雕花柱头（Capital）
    const plinth = new THREE.Mesh(gColPlinthGeo, stoneTrimMat);
    plinth.position.set(px, 0.51, pz);
    plinth.rotation.y = -a;
    const bTorus = new THREE.Mesh(gColBaseTorusGeo, porcelainMat);
    bTorus.position.set(px, 0.62, pz);
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.122, 0.148, 3.04, 16)), porcelainMat);
    col.position.set(px, 2.16, pz);
    col.castShadow = true;
    const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.016, 8, 16)), goldMat);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.set(px, 3.65, pz);
    const colCap = new THREE.Mesh(gColCapGeo, stoneTrimMat);
    colCap.position.set(px, 3.66, pz);
    const abacus = new THREE.Mesh(gColAbacusGeo, porcelainMat);
    abacus.position.set(px, 3.92, pz);
    abacus.rotation.y = -a;
    gazeboGroup.add(plinth, bTorus, col, neckRing, colCap, abacus);

    // 2. 双股自然攀爬木藤 + 沿藤密布立体深绿月季叶底 + 绯红/珊瑚粉/奶白多层卷瓣玫瑰花簇
    const pts = [];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      const va = a + t * Math.PI * 2.8;
      const vx = px + Math.cos(va) * 0.165;
      const vy = 0.64 + t * 3.22;
      const vz = pz + Math.sin(va) * 0.165;
      pts.push(new THREE.Vector3(vx, vy, vz));
    }
    const vineCurve = new THREE.CatmullRomCurve3(pts);
    gazeboGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(vineCurve, 18, 0.020, 6, false)), vineWoodMat));

    // 每柱密集 48 枚立体月季叶簇 + 10 朵层次错落多瓣玫瑰
    for (let lf = 0; lf < 48; lf++) {
      const t = 0.04 + (lf / 47) * 0.94;
      const lp = vineCurve.getPoint(t);
      const outA = Math.atan2(lp.x - px, lp.z - pz);
      gLeafSamples.push({
        x: lp.x + Math.sin(outA) * 0.03 + (rng() - 0.5) * 0.07,
        y: lp.y + (rng() - 0.5) * 0.07,
        z: lp.z + Math.cos(outA) * 0.03 + (rng() - 0.5) * 0.07,
        rx: 0.45 + (rng() - 0.5) * 0.65,
        ry: outA + (rng() - 0.5) * 1.1,
        rz: (rng() - 0.5) * 0.8,
        sc: 0.92 + rng() * 0.48,
        col: gLeafPalette[Math.floor(rng() * gLeafPalette.length)],
      });
    }
    for (let rk = 0; rk < 10; rk++) {
      const t = 0.12 + (rk / 9) * 0.84;
      const rp = vineCurve.getPoint(t);
      const outA = Math.atan2(rp.x - px, rp.z - pz);
      gRoseSamples.push({
        x: rp.x + Math.sin(outA) * 0.06,
        y: rp.y + (rng() - 0.5) * 0.06,
        z: rp.z + Math.cos(outA) * 0.06,
        rx: 0.5 + (rng() - 0.5) * 0.5,
        ry: outA + (rng() - 0.5) * 0.6,
        rz: (rng() - 0.5) * 0.4,
        sc: 0.66 + rng() * 0.36,
        col: gRosePalette[(i * 3 + rk) % gRosePalette.length],
      });
    }

    // 3. 深青铁艺镂空穹顶肋骨 + 檐口垂花簇
    const ribPts = [
      new THREE.Vector3(px, 4.18, pz),
      new THREE.Vector3(px * 0.72, 5.26, pz * 0.72),
      new THREE.Vector3(0, 5.82, 0),
    ];
    gazeboGroup.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 14, 0.042, 8, false)),
      ironMat
    ));
    // 檐口垂挂玫瑰花环叶簇
    for (let eIdx = 0; eIdx < 8; eIdx++) {
      const ea = a + (eIdx / 8) * (Math.PI / 3);
      gLeafSamples.push({
        x: Math.cos(ea) * 2.12,
        y: 4.02 + Math.sin(eIdx) * 0.08,
        z: Math.sin(ea) * 2.12,
        rx: 0.4,
        ry: -ea,
        rz: (rng() - 0.5) * 0.6,
        sc: 1.05 + rng() * 0.35,
        col: gLeafPalette[eIdx % gLeafPalette.length],
      });
      if (eIdx % 2 === 0) {
        gRoseSamples.push({
          x: Math.cos(ea) * 2.16,
          y: 4.04,
          z: Math.sin(ea) * 2.16,
          rx: 0.7,
          ry: -ea + Math.PI * 0.5,
          rz: 0,
          sc: 0.76 + rng() * 0.25,
          col: gRosePalette[(i + eIdx) % gRosePalette.length],
        });
      }
    }
    // 柱头处补充紧凑 3D 体积化绿叶内核，让攀爬玫瑰藤与雪瓷柱头自然融合
    if (typeof H.createLayeredFoliageCluster === 'function') {
      const capVineCore = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: 'ivy',
        width: 0.44,
        height: 0.32,
        depth: 0.44,
        layers: 5,
        seed: 4230 + i * 17,
        color: 0xecfce6,
        swayAmp: 0.012,
        withShadow: false,
      });
      capVineCore.position.set(px * 1.03, 3.88, pz * 1.03);
      gazeboGroup.add(capVineCore);
      updatables.push((dt, el, env) => capVineCore.update(el, env));
    }
  }

  // 多级古典挑檐（Architrave 额枋 + 淡金雕饰 Frieze + LatheGeometry 反曲阶梯 Cornice 檐口）
  const corniceLathe = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(1.86, 3.92),
      new THREE.Vector2(2.14, 3.92),
      new THREE.Vector2(2.14, 4.02),
      new THREE.Vector2(2.22, 4.08),
      new THREE.Vector2(2.34, 4.18),
      new THREE.Vector2(2.38, 4.24),
      new THREE.Vector2(2.18, 4.28),
      new THREE.Vector2(1.90, 4.22),
      new THREE.Vector2(1.86, 3.92),
    ], 36)),
    porcelainMat
  );
  corniceLathe.castShadow = true;
  const corniceGoldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.18, 0.022, 8, 36)), goldMat);
  corniceGoldBand.rotation.x = Math.PI * 0.5;
  corniceGoldBand.position.y = 4.04;

  // R7 P1-4：对 ribCurve 在 y=5.02 精确二分采样计算真实半径（~1.6166m），确保 domeMidRing 与全部 6 根铁艺肋骨零悬空满焊咬合！
  const refRibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.98, 4.18, 0),
    new THREE.Vector3(1.98 * 0.72, 5.26, 0),
    new THREE.Vector3(0, 5.82, 0),
  ]);
  let ribLo = 0, ribHi = 1;
  for (let bStep = 0; bStep < 32; bStep++) {
    const mid = (ribLo + ribHi) * 0.5;
    if (refRibCurve.getPoint(mid).y < 5.02) ribLo = mid;
    else ribHi = mid;
  }
  const ribAtMid = refRibCurve.getPoint((ribLo + ribHi) * 0.5);
  const domeMidRingRadius = Math.hypot(ribAtMid.x, ribAtMid.z);
  gazeboGroup.userData.domeMidRingRadius = domeMidRingRadius;
  gazeboGroup.userData.domeRibRadiusAtMid = domeMidRingRadius;

  const domeMidRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(domeMidRingRadius, 0.042, 10, 40)), ironMat);
  domeMidRing.name = 'gazeboDomeMidRing';
  domeMidRing.rotation.x = Math.PI * 0.5;
  domeMidRing.position.y = 5.02;
  // 6 处铁艺肋骨交汇鎏金焊扣节点，清晰强化刚性衔接细节
  const weldBossGeo = tracker.geo(new THREE.SphereGeometry(0.062, 8, 6));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const boss = new THREE.Mesh(weldBossGeo, goldMat);
    boss.position.set(Math.cos(a) * domeMidRingRadius, 5.02, Math.sin(a) * domeMidRingRadius);
    gazeboGroup.add(boss);
  }

  const domeTopBoss = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 0.14, 18)), goldMat);
  domeTopBoss.position.y = 5.82;
  // R7 P2-1：多级巴洛克车床莲瓣/洋葱穹顶黄铜尖饰（取代粗糙 ConeGeometry！）
  const baroqueFinialPts = [
    new THREE.Vector2(0.175, 0.00),
    new THREE.Vector2(0.195, 0.05),
    new THREE.Vector2(0.115, 0.12),
    new THREE.Vector2(0.088, 0.18),
    new THREE.Vector2(0.168, 0.29),
    new THREE.Vector2(0.182, 0.38),
    new THREE.Vector2(0.132, 0.48),
    new THREE.Vector2(0.062, 0.55),
    new THREE.Vector2(0.095, 0.62),
    new THREE.Vector2(0.092, 0.68),
    new THREE.Vector2(0.045, 0.74),
    new THREE.Vector2(0.022, 0.86),
    new THREE.Vector2(0.003, 0.98),
  ];
  const domeSpire = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(baroqueFinialPts, 28)), goldMat);
  domeSpire.name = 'gazeboBaroqueFinial';
  domeSpire.position.y = 5.88;
  const domeFinialCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.186, 0.015, 8, 28)), goldMat);
  domeFinialCollar.rotation.x = Math.PI * 0.5;
  domeFinialCollar.position.y = 6.24;
  gazeboGroup.add(corniceLathe, corniceGoldBand, domeMidRing, domeTopBoss, domeSpire, domeFinialCollar);

  // 实例化凉亭全部深绿月季叶簇与三色多层玫瑰花团
  const tmpDummy = new THREE.Object3D();
  const gCol = new THREE.Color();
  const gLeafInst = new THREE.InstancedMesh(gazeboLeafGeo, gazeboLeafMat, gLeafSamples.length);
  gLeafSamples.forEach((lf, idx) => {
    tmpDummy.position.set(lf.x, lf.y, lf.z);
    tmpDummy.rotation.set(lf.rx, lf.ry, lf.rz);
    tmpDummy.scale.setScalar(lf.sc);
    tmpDummy.updateMatrix();
    gLeafInst.setMatrixAt(idx, tmpDummy.matrix);
    gCol.setHex(lf.col);
    gLeafInst.setColorAt(idx, gCol);
  });
  gLeafInst.instanceMatrix.needsUpdate = true;
  if (gLeafInst.instanceColor) gLeafInst.instanceColor.needsUpdate = true;

  const gRoseInst = new THREE.InstancedMesh(urnRoseGeo, climbingRoseMat, gRoseSamples.length);
  gRoseSamples.forEach((rs, idx) => {
    tmpDummy.position.set(rs.x, rs.y, rs.z);
    tmpDummy.rotation.set(rs.rx, rs.ry, rs.rz);
    tmpDummy.scale.setScalar(rs.sc);
    tmpDummy.updateMatrix();
    gRoseInst.setMatrixAt(idx, tmpDummy.matrix);
    gCol.setHex(rs.col);
    gRoseInst.setColorAt(idx, gCol);
  });
  gRoseInst.instanceMatrix.needsUpdate = true;
  if (gRoseInst.instanceColor) gRoseInst.instanceColor.needsUpdate = true;
  gazeboGroup.add(gLeafInst, gRoseInst);

  // 补全凉亭实体锻铁吊链 + 六棱镂空欧式玻璃宫灯骨架 + 柔和暖光灯芯（100% 杜绝反重力悬空乒乓球！）
  const gazeboLanternGroup = new THREE.Group();
  {
    // 1. 从穹顶顶点 (y=5.78) 垂下的实体锻铁挂环与 8 节相扣椭圆吊链 (y=5.76 -> 4.90)
    const ceilingRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.085, 0.016, 8, 16)), ironMat);
    ceilingRing.position.y = 5.74;
    gazeboLanternGroup.add(ceilingRing);

    const linkGeo = tracker.geo(new THREE.TorusGeometry(0.048, 0.012, 6, 12));
    for (let k = 0; k < 8; k++) {
      const link = new THREE.Mesh(linkGeo, ironMat);
      link.scale.set(0.75, 1.32, 1.0);
      link.position.y = 5.66 - k * 0.105;
      link.rotation.y = (k % 2) * (Math.PI * 0.5);
      gazeboLanternGroup.add(link);
    }

    // 2. 六棱镂空巴洛克欧式玻璃宫灯骨架（钟形顶冠 + 6 根外弧锻铁棱肋 + 淡金围箍 + 底部宝珠垂饰）
    const lanTopY = 4.86;
    const lanBotY = 4.30;
    const crownCap = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.02, 0.24),
        new THREE.Vector2(0.07, 0.18),
        new THREE.Vector2(0.18, 0.08),
        new THREE.Vector2(0.28, 0.00),
        new THREE.Vector2(0.23, -0.02),
      ], 6)),
      ironMat
    );
    crownCap.position.y = lanTopY - 0.12;
    const topBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.016, 6, 12)), goldMat);
    topBand.rotation.x = Math.PI * 0.5;
    topBand.position.y = lanTopY - 0.14;

    const botBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.015, 6, 12)), goldMat);
    botBand.rotation.x = Math.PI * 0.5;
    botBand.position.y = lanBotY + 0.04;

    const bottomFinial = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.165, 0.06),
        new THREE.Vector2(0.11, 0.00),
        new THREE.Vector2(0.045, -0.08),
        new THREE.Vector2(0.004, -0.15),
      ], 8)),
      ironMat
    );
    bottomFinial.position.y = lanBotY;

    // 6 根优雅外凸弧形锻铁宫灯棱肋
    for (let s = 0; s < 6; s++) {
      const sa = (s / 6) * Math.PI * 2;
      const cs = Math.cos(sa), ss = Math.sin(sa);
      const ribC = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cs * 0.235, lanTopY - 0.13, ss * 0.235),
        new THREE.Vector3(cs * 0.265, (lanTopY + lanBotY) * 0.5 - 0.02, ss * 0.265),
        new THREE.Vector3(cs * 0.165, lanBotY + 0.04, ss * 0.165),
      ]);
      gazeboLanternGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribC, 10, 0.013, 6, false)), ironMat));
    }

    // 半透明柔和暖黄玻璃灯罩 + 内部蜡烛与暖光灯芯
    const candleWax = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.16, 10)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8e8, roughness: 0.5 }))
    );
    candleWax.position.y = lanBotY + 0.14;
    const wickFlame = new THREE.Mesh(
      tracker.geo(new THREE.OctahedronGeometry(0.045, 1)),
      tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff4c2 }))
    );
    wickFlame.scale.set(0.75, 1.55, 0.75);
    wickFlame.position.y = lanBotY + 0.27;

    gazeboLanternGroup.add(crownCap, topBand, botBand, bottomFinial, candleWax, wickFlame);
  }
  const gazeboLanternMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d8,
    emissive: 0xffcc70,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  }));
  const gazeboLantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.215, 0.152, 0.36, 6)), gazeboLanternMat);
  gazeboLantern.position.y = 4.53;
  gazeboLanternGroup.add(gazeboLantern);

  const gazeboLight = new THREE.PointLight(0xffcf82, 1.1, 10, 1.8);
  gazeboLight.position.set(0, 4.45, 0);
  gazeboGroup.add(gazeboLanternGroup, gazeboLight);

  // 凉亭内部弧形白石长凳（R5 P0-1：转至后半弧 -Z 敞开正前方茶几视野，并补建 4 座雪瓷雕花石墩支腿自二层地板 y=0.43 扎实顶托至 y=0.84，彻底消灭悬空！）
  const gBench = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.42, 0.22, 10, 28, Math.PI * 0.78)), porcelainMat);
  gBench.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.11 + Math.PI);
  gBench.scale.set(1, 1, 0.6);
  gBench.position.set(0, 0.88, -0.1);
  const gCushion = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.42, 0.15, 10, 28, Math.PI * 0.74)), royalBlueMat);
  gCushion.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.13 + Math.PI);
  gCushion.scale.set(1, 1, 0.35);
  gCushion.position.set(0, 1.03, -0.1);

  // 4 座雪瓷雕花石墩支腿（沿后半弧 [1.11π..1.89π] 均匀承托，底部平落于二层地板顶面 y=0.43，顶部稳嵌入凳底至 y=0.84）
  const gBenchLegs = new THREE.Group();
  gBenchLegs.name = 'gazeboBenchLegs';
  const benchLegFootGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.055, 0.34));
  const benchLegStepGeo = tracker.geo(new THREE.BoxGeometry(0.22, 0.035, 0.30));
  const benchLegCollarGeo = tracker.geo(new THREE.BoxGeometry(0.23, 0.014, 0.31));
  const benchLegPierGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.105, 0.00),
    new THREE.Vector2(0.112, 0.04),
    new THREE.Vector2(0.082, 0.11),
    new THREE.Vector2(0.078, 0.18),
    new THREE.Vector2(0.098, 0.24),
    new THREE.Vector2(0.116, 0.28),
  ], 16));
  const benchLegCapGeo = tracker.geo(new THREE.BoxGeometry(0.23, 0.055, 0.28));
  [1.18, 1.393, 1.607, 1.82].forEach((mult) => {
    const theta = Math.PI * mult;
    const leg = new THREE.Group();
    leg.position.set(Math.cos(theta) * 1.42, 0, -0.1 + Math.sin(theta) * 1.42);
    leg.rotation.y = Math.PI * 0.5 - theta;

    const foot = new THREE.Mesh(benchLegFootGeo, stoneTrimMat);
    foot.position.y = 0.4575; // [0.430, 0.485]
    foot.receiveShadow = true;
    const step = new THREE.Mesh(benchLegStepGeo, porcelainMat);
    step.position.y = 0.5025; // [0.485, 0.520]
    const collar = new THREE.Mesh(benchLegCollarGeo, goldMat);
    collar.position.y = 0.516;
    const pier = new THREE.Mesh(benchLegPierGeo, porcelainMat);
    pier.position.y = 0.52;   // [0.520, 0.800]
    pier.scale.set(0.92, 1.0, 1.16);
    pier.castShadow = true;
    pier.receiveShadow = true;
    const cap = new THREE.Mesh(benchLegCapGeo, stoneTrimMat);
    cap.position.y = 0.8125;  // [0.785, 0.840]

    leg.add(foot, step, collar, pier, cap);
    gBenchLegs.add(leg);
  });

  const tableStem = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.32, 0.00),
      new THREE.Vector2(0.28, 0.08),
      new THREE.Vector2(0.11, 0.22),
      new THREE.Vector2(0.15, 0.44),
      new THREE.Vector2(0.09, 0.64),
      new THREE.Vector2(0.22, 0.76),
    ], 18)),
    porcelainMat
  );
  tableStem.position.y = 0.43;
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.64, 0.60, 0.075, 28)), porcelainMat);
  tableTop.position.y = 1.23;
  const tableRimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.635, 0.014, 8, 32)), goldMat);
  tableRimGold.rotation.x = Math.PI * 0.5;
  tableRimGold.position.y = 1.24;
  gazeboGroup.add(gBench, gCushion, gBenchLegs, tableStem, tableTop, tableRimGold);

  if (typeof H.createTeaServiceSet === 'function') {
    const gazeboTeaSet = H.createTeaServiceSet(tracker, {
      scale: 0.82,
      includeStand: false,
      cups: 2,
      laceDoily: true,
      withSteam: false,
      porcelainColor: 0xf8fbff,
      goldColor: 0xf0d998,
      accentBlue: 0x1658eb,
    });
    gazeboTeaSet.position.set(0, 1.27, 0);
    gazeboGroup.add(gazeboTeaSet);
  }

  // 红茶动态热气粒子系统
  const steamCount = 22;
  const steamPos = new Float32Array(steamCount * 3);
  const steamSeed = new Float32Array(steamCount);
  for (let i = 0; i < steamCount; i++) {
    steamSeed[i] = i / steamCount;
    steamPos[i * 3] = 0.08;
    steamPos[i * 3 + 1] = 1.44;
    steamPos[i * 3 + 2] = 0.02;
  }
  const steamGeo = tracker.geo(new THREE.BufferGeometry());
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff8eb,
    size: 0.22,
    transparent: true,
    opacity: 0.26,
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
  // R7：顶部浓密 3A 体积化紫藤冠（内部多瓣叶核 + 切向包覆球冠弧面叶团 + 掠角淡隐，彻底取代透明平纸片！）
  const wisteriaTopCanopy = H.createLayeredFoliageCluster(tracker, {
    variant: 'canopy',
    style: 'ivy',
    width: 3.95,
    height: 0.92,
    depth: 2.38,
    layers: 10,
    seed: 4621,
    color: 0xecfae6,
    swayAmp: 0.018,
    withShadow: false,
  });
  wisteriaTopCanopy.position.set(0, 4.38, 0);
  wisteriaGroup.add(wisteriaTopCanopy);
  updatables.push((dt, el, env) => wisteriaTopCanopy.update(el, env));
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
  const wisteriaLeafletGeo = createWisteriaLeafletGeo(THREE, tracker, H);
  const wisteriaLeafletMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: leafVeinTex,
    vertexColors: true,
    alphaTest: 0.28,
    roughness: 0.70,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(wisteriaLeafletMat, {
      grazingFade: true,
      edgeMin: 0.14,
      edgeMax: 0.34,
      doubleSideSphericalNormal: true,
      sssColor: 0xdff7b8,
      sssStrength: 0.34,
      cacheTag: 'wisteria_leaflet',
    });
  }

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
  // Fix-Wave-2A · 欧式深青铁艺路灯（完整雪瓷石基座）、欧式雪瓷雕花柱灯（彻底删除日式石灯笼！）、雪瓷园林长椅、11 棵体积化花木
  // =========================================================================
  const lampSpecs = [
    { x: -16.2, z: 3.78,  dbl: true },
    { x: -13.2, z: -2.92, dbl: false }, // R7 P1-4：外移至紫藤架西缘外，释放紫藤棚架与礼拜堂前柱廊视线
    { x: -8.35, z: 2.58,  dbl: true },  // R7 P1-4：外移疏解左侧 4 灯堆叠，让礼拜堂蓝幡与画架花灯通透呼吸
    { x: 14.6,  z: 3.78,  dbl: true },
    { x: 18.4,  z: -2.42, dbl: false },
  ];
  const lampStoneBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.36, 0.44, 0.18, 8));
  const lampStoneCapGeo = tracker.geo(new THREE.CylinderGeometry(0.30, 0.36, 0.10, 8));
  lampSpecs.forEach((ls) => {
    const lpWrap = new THREE.Group();
    lpWrap.position.set(ls.x, 0, ls.z);
    const lb1 = new THREE.Mesh(lampStoneBaseGeo, stoneTrimMat);
    lb1.position.y = 0.09;
    lb1.receiveShadow = true;
    const lb2 = new THREE.Mesh(lampStoneCapGeo, porcelainMat);
    lb2.position.y = 0.23;
    const lamp = H.createWroughtIronLamp(tracker, {
      height: ls.dbl ? 4.25 : 3.8,
      doubleHead: ls.dbl,
      color: 0xffd27d,
      withLight: true,
    });
    lamp.group.position.y = 0.26;
    lpWrap.add(lb1, lb2, lamp.group);
    group.add(lpWrap);
    updatables.push((dt, el, env) => lamp.update(el, env));
  });

  // 2 盏优雅欧式雪瓷雕花柱灯（R7 P1-4：移除礼拜堂蓝幡前与东侧花灯旁 2 盏冗余非光源柱灯，全面疏解柱灯扎堆！）
  const pedLampMats = { porcelainMat, stoneTrimMat, ironMat, goldMat };
  [[-12.6, -3.5], [11.4, -3.6]].forEach(([lx, lz]) => {
    const pl = createEuropeanPorcelainPedestalLamp(THREE, tracker, pedLampMats, { height: 1.68 });
    pl.group.position.set(lx, 0, lz);
    group.add(pl.group);
    updatables.push((dt, el, env) => pl.update(el, env));
  });

  // 2 张雪瓷白铸铁雕花 + 淡暖木条欧式园林长椅（R3 P0-2：沿喷泉圆台外缘优雅斜置，所有桌腿净离圆台边 >= 0.36m！）
  [
    { x: -4.98, z: -1.18, ry: -0.52 },
    { x: 4.98,  z: -1.18, ry: 0.52 },
  ].forEach((bc) => {
    const bench = createPorcelainGardenBench(THREE, tracker, worldTex, { scale: 0.96 });
    bench.position.set(bc.x, 0.04, bc.z);
    bench.rotation.y = bc.ry;
    group.add(bench);
  });

  // 11 棵 3A Zero-片片体积化四季花木（全面委托 H.createStylizedTree：3D 多瓣有机叶核 + 切向包覆球冠弧面叶团 + 球面法线 + WebGL2 掠角淡隐！）
  const treeSpecs = [
    { x: -21.2, z: -6.8, style: 'mapleRed', scale: 1.15, seed: 11 },
    { x: -15.4, z: -7.4, style: 'cherry', scale: 1.10, seed: 23 },
    { x: -9.8,  z: -8.6, style: 'mapleBlue', scale: 1.22, seed: 37 },
    { x: -3.2,  z: -9.2, style: 'cherry', scale: 1.16, seed: 41 },
    { x: 3.4,   z: -9.0, style: 'mapleBlue', scale: 1.18, seed: 53 },
    { x: 11.8,  z: -7.6, style: 'mapleRed', scale: 1.12, seed: 67 },
    { x: 19.6,  z: -6.5, style: 'cherry', scale: 1.08, seed: 79 },
    { x: 24.4,  z: -4.2, style: 'mapleBlue', scale: 1.24, seed: 83 },
    { x: -24.0, z: 4.8,  style: 'mapleBlue', scale: 0.95, seed: 97 },
    { x: 17.6,  z: 5.2,  style: 'mapleRed', scale: 0.90, seed: 109 },
    { x: -16.8, z: 5.6,  style: 'cherry', scale: 0.90, seed: 121 },
  ];
  treeSpecs.forEach((ts) => {
    const tr = createVolumetricGardenTree(THREE, tracker, worldTex, ts, H);
    tr.group.position.set(ts.x, 0, ts.z);
    const treeShadow = H.createContactShadowDecal(tracker, {
      w: 3.6 * ts.scale,
      d: 2.6 * ts.scale,
      opacity: 0.28,
      y: 0.012,
      color: 0x223846,
      shape: 'oval',
    });
    tr.group.add(treeShadow);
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
        // 紧贴墙体的古典雪瓷平挑檐窗楣与梯形拱心石（彻底删除悬浮“毛巾架白弯管”！）
        const hoodCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.16, 0.36)), porcelainMat);
        hoodCornice.position.set(0, 1.56, 0.18);
        const hoodFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.14, 0.24)), stoneTrimMat);
        hoodFrieze.position.set(0, 1.44, 0.14);
        winGrp.add(hoodCornice, hoodFrieze);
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

      // === 底层：正中 (i === 0) 为真实凹陷公爵府贵族双开雪瓷金饰大门与门廊，其余为紧贴墙体平过梁拱心石窗（零毛巾架弯管！） ===
      if (i === 0) {
        const grandDoor = new THREE.Group();
        grandDoor.position.set(0, 0, wz);
        const dRecess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 3.65, 0.34)), recessDarkMat);
        dRecess.position.set(0, 2.38, -0.02);
        const mansionDoorMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1b325c, roughness: 0.46, metalness: 0.20 }));
        [-0.48, 0.48].forEach((dx) => {
          const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 3.40, 0.12)), mansionDoorMat);
          leaf.position.set(dx, 2.32, 0.02);
          const goldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 2.68, 0.05)), goldMat);
          goldTrim.position.set(dx, 2.32, 0.085);
          const innerPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 2.58, 0.06)), mansionDoorMat);
          innerPanel.position.set(dx, 2.32, 0.09);
          grandDoor.add(leaf, goldTrim, innerPanel);
        });
        const dLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.32, 0.48)), porcelainMat);
        dLintel.position.set(0, 4.30, 0.20);
        const dKey = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.46, 0.54)), stoneTrimMat);
        dKey.position.set(0, 4.34, 0.24);
        const dSteps = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.20, 0.55, 1.15)), porcelainMat);
        dSteps.position.set(0, 0.28, 0.55);
        grandDoor.add(dRecess, dLintel, dKey, dSteps);
        mansionBg.add(grandDoor);
      } else {
        const gWin = new THREE.Group();
        gWin.position.set(wx, 3.12, wz);
        const gRec = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 1.92, 0.22)), recessDarkMat);
        gRec.position.z = -0.02;
        const gGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.10, 1.76)), warmGlassMat);
        gGlass.position.z = 0.095;
        const gLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.58, 0.22, 0.28)), porcelainMat);
        gLintel.position.set(0, 1.02, 0.14);
        const gKey = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.32, 0.32)), stoneTrimMat);
        gKey.position.set(0, 1.05, 0.16);
        const gSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.54, 0.14, 0.34)), porcelainMat);
        gSill.position.set(0, -0.98, 0.16);
        const gMull = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 1.76, 0.06)), porcelainMat);
        gMull.position.z = 0.12;
        gWin.add(gRec, gGlass, gLintel, gKey, gSill, gMull);
        mansionBg.add(gWin);
      }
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
      const dLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 0.16, 0.32)), stoneTrimMat);
      dLintel.position.set(0, 0.72, 0.24);
      const dRoof = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.58, 0.62, 1.32, 12, 1, false, 0, Math.PI)), roofMat);
      dRoof.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.5);
      dRoof.position.set(0, 0.72, -0.34);
      const dFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.06, 0.34, 6)), goldMat);
      dFinial.position.set(0, 1.44, 0.26);
      dormer.add(dBody, dGlass, dMullV, dMullH, dLintel, dRoof, dFinial);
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
        const twLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.16, 0.26)), stoneTrimMat);
        twLintel.position.set(0, ty + 1.06, 2.12);
        tGrp.add(twFrame, twGlass, twLintel);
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
      normalScale: new THREE.Vector2(0.50, 0.50),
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
      const pShaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 2.38, 0.74)), porcelainMat);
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

  // R3 P1-1：东侧锻铁栅栏外缘错落常绿霜玫瑰树篱（z ≈ -12.6..-14.0），柔和过渡绿茵草坪与雪景远山主宅背景！
  {
    const eastHedgeRng = makeRng(88412);
    const eastHedgeSprigGeo = createCrossedShrubSprigGeo(1.18, 1.02);
    const eastHedgeSprigs = [];
    const eastHedgeRoses = [];
    const ehColLow = new THREE.Color(0x1f4b38);
    const ehColMid = new THREE.Color(0x3a764c);
    const ehColTop = new THREE.Color(0x74ad7c);
    const ehColFrost = new THREE.Color(0x96bfae);

    // 双排高低错落灌木群（前排 z ≈ -12.65 较矮丰润常绿+玫瑰，后排 z ≈ -13.85 较高松青过渡雪景远山）
    for (let row = 0; row < 2; row++) {
      const count = row === 0 ? 22 : 20;
      const baseZ = row === 0 ? -12.65 : -13.85;
      for (let i = 0; i < count; i++) {
        const cx = 1.8 + (i / (count - 1)) * 24.4 + (eastHedgeRng() - 0.5) * 0.65;
        const cz = baseZ + (eastHedgeRng() - 0.5) * 0.48;
        const bushH = row === 0 ? (1.35 + eastHedgeRng() * 0.75) : (2.05 + eastHedgeRng() * 1.15);
        const bushR = row === 0 ? (0.85 + eastHedgeRng() * 0.35) : (1.10 + eastHedgeRng() * 0.45);
        const clusters = row === 0 ? 7 : 8;
        for (let k = 0; k < clusters; k++) {
          const frac = (k + 0.5) / clusters;
          const ang = k * 2.39996 + eastHedgeRng() * 0.5;
          const rad = bushR * (0.25 + (1 - frac * 0.55) * 0.65);
          const py = 0.38 + frac * bushH * 0.85;
          eastHedgeSprigs.push({
            x: cx + Math.cos(ang) * rad,
            y: py,
            z: cz + Math.sin(ang) * rad * 0.68,
            rx: (eastHedgeRng() - 0.5) * 0.45,
            ry: eastHedgeRng() * Math.PI * 2,
            rz: (eastHedgeRng() - 0.5) * 0.45,
            sc: (0.78 + eastHedgeRng() * 0.48) * (row === 1 ? 1.18 : 0.96),
            hT: frac,
            isBack: row === 1,
          });
        }
        if (row === 0 && i % 2 === 0) {
          for (let b = 0; b < 3; b++) {
            const ba = eastHedgeRng() * Math.PI * 2;
            eastHedgeRoses.push({
              x: cx + Math.cos(ba) * bushR * 0.52,
              y: 0.72 + eastHedgeRng() * (bushH * 0.55),
              z: cz + 0.35 + eastHedgeRng() * 0.25,
              ry: eastHedgeRng() * Math.PI * 2,
              sc: 1.05 + eastHedgeRng() * 0.45,
              col: eastHedgeRng() > 0.42 ? 0xfff4f0 : (eastHedgeRng() > 0.45 ? 0xf4a4b8 : 0xdbeafe),
            });
          }
        }
      }
    }

    const ehDummy = new THREE.Object3D();
    const ehCol = new THREE.Color();
    // R7 P1-2：东侧树篱增配连续 3D 有机绿叶内核（杜绝镂空透底与斜视角单薄感！）
    const ehCoreGeo = new THREE.IcosahedronGeometry(0.76, 1);
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(ehCoreGeo, { x: 0, y: 0, z: 0 }, { upBias: 0.28, innerAO: 0.72, outerAO: 1.02 });
    }
    const eastCoreCount = 24;
    const eastCoreInst = new THREE.InstancedMesh(tracker.geo(ehCoreGeo), bedFoliageCoreMat, eastCoreCount);
    for (let cIdx = 0; cIdx < eastCoreCount; cIdx++) {
      const isBackRow = cIdx >= 12;
      const localI = cIdx % 12;
      const cx = 2.4 + (localI / 11) * 23.2;
      const cz = isBackRow ? -13.85 : -12.65;
      const sy = isBackRow ? (1.28 + (localI % 3) * 0.22) : (0.86 + (localI % 3) * 0.16);
      ehDummy.position.set(cx, sy * 0.62, cz);
      ehDummy.rotation.set(0, cIdx * 0.85, 0);
      ehDummy.scale.set(1.55, sy, 0.92);
      ehDummy.updateMatrix();
      eastCoreInst.setMatrixAt(cIdx, ehDummy.matrix);
      ehCol.copy(isBackRow ? ehColFrost : ehColMid).lerp(ehColLow, 0.28);
      eastCoreInst.setColorAt(cIdx, ehCol);
    }
    eastCoreInst.instanceMatrix.needsUpdate = true;
    if (eastCoreInst.instanceColor) eastCoreInst.instanceColor.needsUpdate = true;
    group.add(eastCoreInst);

    const eastHedgeInst = new THREE.InstancedMesh(eastHedgeSprigGeo, lowShrubMat, eastHedgeSprigs.length);
    eastHedgeSprigs.forEach((sp, idx) => {
      ehDummy.position.set(sp.x, sp.y, sp.z);
      ehDummy.rotation.set(sp.rx, sp.ry, sp.rz);
      ehDummy.scale.setScalar(sp.sc);
      ehDummy.updateMatrix();
      eastHedgeInst.setMatrixAt(idx, ehDummy.matrix);
      if (sp.hT < 0.45) ehCol.copy(ehColLow).lerp(ehColMid, sp.hT / 0.45);
      else ehCol.copy(ehColMid).lerp(sp.isBack ? ehColFrost : ehColTop, (sp.hT - 0.45) / 0.55);
      eastHedgeInst.setColorAt(idx, ehCol);
    });
    eastHedgeInst.instanceMatrix.needsUpdate = true;
    if (eastHedgeInst.instanceColor) eastHedgeInst.instanceColor.needsUpdate = true;
    group.add(eastHedgeInst);

    if (eastHedgeRoses.length > 0) {
      const eastHedgeRoseInst = new THREE.InstancedMesh(roseGeo, roseMat, eastHedgeRoses.length);
      eastHedgeRoses.forEach((rb, idx) => {
        ehDummy.position.set(rb.x, rb.y, rb.z);
        ehDummy.rotation.set(0.35, rb.ry, 0);
        ehDummy.scale.setScalar(rb.sc);
        ehDummy.updateMatrix();
        eastHedgeRoseInst.setMatrixAt(idx, ehDummy.matrix);
        ehCol.setHex(rb.col);
        eastHedgeRoseInst.setColorAt(idx, ehCol);
      });
      eastHedgeRoseInst.instanceMatrix.needsUpdate = true;
      if (eastHedgeRoseInst.instanceColor) eastHedgeRoseInst.instanceColor.needsUpdate = true;
      group.add(eastHedgeRoseInst);
    }

    const eastHedgeAO = H.createContactShadowDecal(tracker, {
      w: 26.5,
      d: 3.2,
      opacity: 0.24,
      y: 0.006,
      color: 0x1d362d,
      shape: 'oval',
    });
    eastHedgeAO.position.set(14.0, 0.006, -13.2);
    group.add(eastHedgeAO);
  }

  // =========================================================================
  // V4 凡尔赛精雕 · 流畅起伏远山丘陵山脊轮廓（全面挂载安全 PBR 法线与粗糙度，告别低模圆锥）
  // =========================================================================
  const ridgeNorm = cloneTiledTex(tracker, worldTex?.normals?.plaster || worldTex?.normals?.marble, 10, 2);
  const ridgeRough = cloneTiledTex(tracker, worldTex?.roughness?.plaster || worldTex?.roughness?.marble, 10, 2);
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
        vec3 col = mix(vec3(0.42, 0.92, 0.80), vec3(0.84, 0.96, 1.0), ribbons * 0.65);
        float alpha = packet * ribbons * edge * uOpacity * 0.72;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.68));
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
    const tube = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 48, 0.14 - idx * 0.02, 8, false)), windRibbonMat);
    windWaveGroup.add(tube);
  });

  // 72 枚轻柔盘旋飞舞的 3D 蓝风铃草与绯红玫瑰花瓣 InstancedMesh（柔和尺寸与透明度）
  const swirlCount = 72;
  const swirlGeo = tracker.geo(new THREE.PlaneGeometry(0.16, 0.13));
  const swirlMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.76,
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
  // R7 P0-4：希尔维亚移至黄金三分线前景步道 [1.24, 0.92]（|dxHeadPx| >= 104px 彻底脱离喷泉水柱与立柱，与画架/茶案/茶椅零重叠！）
  spawns.default = [1.24, 0.92];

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
    // 严格贴实于石板步道顶面 (y=0.04)，避免圆环悬空
    const fm = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false, opacity: 0.18 });
    fm.group.position.set(x, 0.026, z);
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
  addInteractMarker(0, -1.6, 0x7dd3fc);
  addInteractMarker(-5.4, 0.8, 0x6ee7b7);
  addInteractMarker(-10.8, -1.8, 0xc4b5fd);
  addInteractMarker(8.6, -1.6, 0xf3dca0);

  // 爱丽丝舒展站位于开阔石板位 + 为主角希尔维亚与爱丽丝补齐柔和冷灰蓝羽化椭圆接触阴影（彻底告别悬浮贴纸感！）
  const aliceX = -3.65;
  const aliceZ = -0.35;
  const npcs = [
    {
      spriteId: 'alice',
      name: '爱丽丝',
      x: aliceX,
      z: aliceZ,
      facing: 1,
      height: 1.95,
      greeting: '希尔维亚姐姐！我刚刚偷偷对着风铃草练习风魔法，花瓣差点吹到喷泉里去啦……姐姐带我再卷起一次漂亮的花瓣波浪好不好？',
    },
  ];
  const aliceShadow = H.createContactShadowDecal(tracker, {
    w: 1.18,
    d: 0.64,
    opacity: 0.34,
    y: 0.046,
    color: 0x243859,
    shape: 'oval',
  });
  aliceShadow.position.set(aliceX, 0.046, aliceZ);
  group.add(aliceShadow);

  const playerContactShadow = H.createContactShadowDecal(tracker, {
    w: 1.28,
    d: 0.68,
    opacity: 0.34,
    y: 0.046,
    color: 0x243859,
    shape: 'oval',
  });
  playerContactShadow.position.set(spawns.default[0], 0.046, spawns.default[1]);
  group.add(playerContactShadow);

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

    // 同步主角实时接触阴影跟随
    if (typeof env.playerX === 'number' && typeof env.playerZ === 'number') {
      playerContactShadow.position.x = env.playerX;
      playerContactShadow.position.z = env.playerZ;
    }

    // 1. 喷泉水流、落水点柔雾与【创意亮点 1：冰晶水舞】三阶段奇观
    fountainStreamMat.uniforms.uTime.value = elapsed;
    const mArr = mistGeo.attributes.position.array;
    for (let i = 0; i < mistCount; i++) {
      const p = (elapsed * 0.72 + mistPhase[i]) % 1.0;
      const spoutIdx = i % 8;
      const a = (spoutIdx / 8) * Math.PI * 2 + Math.sin(mistPhase[i] * 7.0) * 0.16;
      const r = 2.34 + (p - 0.5) * 0.34;
      mArr[i * 3] = Math.cos(a) * r;
      mArr[i * 3 + 1] = 0.72 + Math.sin(p * Math.PI) * 0.42;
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

    // 4. 凉亭欧式宫灯暖光与红茶袅袅热气动画（压制白天过曝，黄昏与互动温和亮起）
    state.gazeboWarmBoost = Math.max(0, state.gazeboWarmBoost - clampDt * 0.05);
    const gLightLv = 0.36 + env.duskFactor * 0.65 + env.nightFactor * 0.95 + state.gazeboWarmBoost * 1.1;
    gazeboLanternMat.emissiveIntensity = gLightLv * 1.05;
    gazeboLight.intensity = gLightLv * 1.6;
    steamMat.opacity = 0.22 + state.gazeboWarmBoost * 0.36;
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
