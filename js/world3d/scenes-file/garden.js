(function(global){
'use strict';
/**
 * garden.js — 公爵府 · 雪瓷玫瑰花园 (Vesteria Manor Snow-Porcelain Rose Garden)
 * 《转生千金～到了异世界就要悠闲地生活》高精 HD-2D 3D 场景模块
 * 5 阶段打磨：精制 → 再精细化 → 高质量化 → 创意化 → 检查（含 1920×1080 视觉精修与 V3 细节升级：全量石板小路与左下白石台面精准排花零穿模、直立尖锥风铃草全面替换为柔和交叉 Alpha 手绘风铃草/野花草簇卡片、前景与凉亭玫瑰升级为柔和多片花瓣簇、外移双前景铁艺路灯绝不切割爱丽丝与玫瑰花亭）
 */

const SCENE_META = {
  id: 'garden',
  leafType: 'maple',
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

/** Pass 3：程序化 CanvasTexture — 紫藤荫下「花园旧痕刻石」漫反射与提瓦特花体荧光暗纹贴图 */
function createOldSteleTextures(THREE, tracker, helpers = null) {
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

  // 三道童年身高横刻痕与提瓦特/枫丹风纤巧花体刻纹（零字母零数字，同步银蓝微光显影）
  const marks = [
    { y: 192, len: 102, pips: 3, seed: 8111 },
    { y: 238, len: 90, pips: 2, seed: 8233 },
    { y: 286, len: 78, pips: 1, seed: 8357 },
  ];
  const drawHeightGlyph = (ctx2d, cx, cy, pips, col) => {
    ctx2d.save();
    ctx2d.fillStyle = col;
    ctx2d.strokeStyle = col;
    ctx2d.lineWidth = 2.2;
    ctx2d.beginPath();
    ctx2d.moveTo(cx, cy - 8);
    ctx2d.lineTo(cx + 7, cy);
    ctx2d.lineTo(cx, cy + 8);
    ctx2d.lineTo(cx - 7, cy);
    ctx2d.closePath();
    ctx2d.fill();
    for (let p = 0; p < pips; p++) {
      const px = cx + 16 + p * 11;
      ctx2d.beginPath();
      ctx2d.arc(px, cy, 3.0, 0, Math.PI * 2);
      ctx2d.fill();
    }
    ctx2d.restore();
  };
  marks.forEach((m) => {
    g.strokeStyle = 'rgba(72, 92, 120, 0.85)';
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(42, m.y);
    g.lineTo(42 + m.len, m.y);
    g.stroke();

    eg.strokeStyle = '#93c5fd';
    eg.lineWidth = 4;
    eg.beginPath();
    eg.moveTo(42, m.y);
    eg.lineTo(42 + m.len, m.y);
    eg.stroke();

    if (typeof helpers?.drawFantasyScript === 'function') {
      const sx = 52 + m.len;
      const availW = Math.max(46, w - sx - 16);
      helpers.drawFantasyScript(g, sx, m.y, availW, {
        size: 16,
        color: 'rgba(58, 80, 114, 0.90)',
        accentColor: 'rgba(58, 80, 114, 0.90)',
        align: 'left',
        seed: m.seed,
        density: 0.86,
        weight: 2.1,
      });
      helpers.drawFantasyScript(eg, sx, m.y, availW, {
        size: 16,
        color: '#bae6fd',
        accentColor: '#e0f2fe',
        align: 'left',
        seed: m.seed,
        density: 0.86,
        weight: 2.4,
        glowColor: '#7dd3fc',
      });
    } else {
      drawHeightGlyph(g, 56 + m.len, m.y, m.pips, 'rgba(65, 86, 118, 0.88)');
      drawHeightGlyph(eg, 56 + m.len, m.y, m.pips, '#bae6fd');
    }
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

/** Pass 3：程序化 CanvasTexture — 喷泉广场星芒雪瓷拼花地砖（含辐射拼缝与微颗粒 Sobel 法线 + 粗糙度） */
function createPlazaMedallionTex(THREE, tracker) {
  const sz = 512, cx = 256, cy = 256;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');

  const hSz = 256, hcx = 128, hcy = 128;
  const hc = document.createElement('canvas');
  hc.width = hSz; hc.height = hSz;
  const hg = hc.getContext('2d');

  const rc = document.createElement('canvas');
  rc.width = hSz; rc.height = hSz;
  const rg = rc.getContext('2d');

  g.fillStyle = '#d4dfed';
  g.fillRect(0, 0, sz, sz);
  hg.fillStyle = '#a8a8a8';
  hg.fillRect(0, 0, hSz, hSz);
  rg.fillStyle = '#d4d4d4';
  rg.fillRect(0, 0, hSz, hSz);

  const rng = makeRng(252889);

  // 同心雪瓷拼石圈、辐射切缝与鎏金嵌线
  const rings = [248, 224, 178, 134];
  rings.forEach((r, idx) => {
    g.fillStyle = idx % 2 === 0 ? '#e6edf7' : '#cad6e7';
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    // 环形微凹拼缝阴影与香槟金嵌线
    g.strokeStyle = idx === 1 ? '#d2ad59' : '#7b8fa9';
    g.lineWidth = idx === 1 ? 5 : 3.5;
    g.stroke();

    const hr = r * 0.5;
    const hVal = idx % 2 === 0 ? 204 : 188;
    hg.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
    hg.beginPath(); hg.arc(hcx, hcy, hr, 0, Math.PI * 2); hg.fill();
    hg.strokeStyle = idx === 1 ? '#707070' : '#303030';
    hg.lineWidth = idx === 1 ? 2.5 : 2.2;
    hg.stroke();

    const rVal = idx % 2 === 0 ? 190 : 206;
    rg.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rg.beginPath(); rg.arc(hcx, hcy, hr, 0, Math.PI * 2); rg.fill();
    rg.strokeStyle = idx === 1 ? '#8a8a8a' : '#efefef';
    rg.lineWidth = idx === 1 ? 2.4 : 2.2;
    rg.stroke();
  });

  // 16 道辐射雪瓷扇形石板切缝（强化圆台石砖砌筑真实感）
  for (let s = 0; s < 16; s++) {
    const a = (s / 16) * Math.PI * 2 + Math.PI / 16;
    const ca = Math.cos(a), sa = Math.sin(a);
    g.strokeStyle = 'rgba(116, 134, 158, 0.54)';
    g.lineWidth = 2.0;
    g.beginPath();
    g.moveTo(cx + ca * 134, cy + sa * 134);
    g.lineTo(cx + ca * 248, cy + sa * 248);
    g.stroke();

    hg.strokeStyle = '#363636';
    hg.lineWidth = 1.6;
    hg.beginPath();
    hg.moveTo(hcx + ca * 67, hcy + sa * 67);
    hg.lineTo(hcx + ca * 124, hcy + sa * 124);
    hg.stroke();

    rg.strokeStyle = '#f0f0f0';
    rg.lineWidth = 1.8;
    rg.beginPath();
    rg.moveTo(hcx + ca * 67, hcy + sa * 67);
    rg.lineTo(hcx + ca * 124, hcy + sa * 124);
    rg.stroke();
  }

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
    g.strokeStyle = 'rgba(210, 178, 102, 0.55)';
    g.lineWidth = 1.4;
    g.stroke();
    g.restore();

    hg.save();
    hg.translate(hcx, hcy);
    hg.rotate(a);
    hg.fillStyle = '#dcdcdc';
    hg.beginPath();
    hg.moveTo(0, -67);
    hg.lineTo(9, -95);
    hg.lineTo(0, -110);
    hg.lineTo(-9, -95);
    hg.closePath();
    hg.fill();
    hg.strokeStyle = '#525252';
    hg.lineWidth = 1.1;
    hg.stroke();
    hg.restore();
  }

  // 细腻雪瓷石材微晶颗粒（漫反射 + 高度微起伏 + 粗糙度变化）
  for (let i = 0; i < 1200; i++) {
    const sx = rng() * sz;
    const sy = rng() * sz;
    const sw = 1.2 + rng() * 3.0;
    const sh = 1.2 + rng() * 2.8;
    g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(128,144,166,0.11)';
    g.fillRect(sx, sy, sw, sh);
    if (i % 2 === 0) {
      const hv = Math.round(168 + rng() * 68);
      hg.fillStyle = `rgba(${hv},${hv},${hv},0.36)`;
      hg.fillRect(sx * 0.5, sy * 0.5, Math.max(1, sw * 0.5), Math.max(1, sh * 0.5));
      const rv = Math.round(168 + rng() * 72);
      rg.fillStyle = `rgba(${rv},${rv},${rv},0.38)`;
      rg.fillRect(sx * 0.5, sy * 0.5, Math.max(1, sw * 0.55), Math.max(1, sh * 0.55));
    }
  }

  let normalMap = null;
  if (typeof hg.getImageData === 'function') {
    const hImg = hg.getImageData(0, 0, hSz, hSz).data;
    const nc = document.createElement('canvas');
    nc.width = hSz; nc.height = hSz;
    const ng = nc.getContext('2d');
    const nImg = ng.createImageData(hSz, hSz);
    const dst = nImg.data;
    const str = 1.75;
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
    normalMap = new THREE.CanvasTexture(nc);
    if ('NoColorSpace' in THREE) normalMap.colorSpace = THREE.NoColorSpace;
    normalMap.needsUpdate = true;
    normalMap = tracker.tex(normalMap);
  }

  const roughnessMap = new THREE.CanvasTexture(rc);
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.needsUpdate = true;
  const trackedRough = tracker.tex(roughnessMap);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  tex.userData = { normalMap, roughnessMap: trackedRough };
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
    { count: 4, r: 0.022, pw: 0.076, ph: 0.092, tilt: 0.40, yOff: 0.019, angOff: 0.0, cup: 0.022, shade: 0.78 },
    { count: 5, r: 0.046, pw: 0.104, ph: 0.120, tilt: 0.82, yOff: 0.009, angOff: 0.35, cup: 0.028, shade: 0.94 },
    { count: 6, r: 0.066, pw: 0.120, ph: 0.130, tilt: 1.20, yOff: -0.003, angOff: 0.68, cup: 0.030, shade: 1.06 },
  ];

  // R8 P0-2：单朵攀爬玫瑰底部补实心绿萼花托底座（锚点位于原点，直插实心藤枝无浮空断口）
  if (!multiHead) {
    const calyxProto = new THREE.ConeGeometry(0.032, 0.044, 6);
    calyxProto.rotateX(Math.PI);
    const cp = calyxProto.attributes.position;
    const ci = calyxProto.index ? calyxProto.index.array : null;
    for (let vi = 0; vi < cp.count; vi++) {
      positions.push(cp.getX(vi), cp.getY(vi) - 0.004, cp.getZ(vi));
      colors.push(0.26, 0.45, 0.24);
    }
    if (ci) {
      for (let ii = 0; ii < ci.length; ii++) indices.push(ci[ii]);
    } else {
      for (let ii = 0; ii < cp.count; ii++) indices.push(ii);
    }
    calyxProto.dispose();
  }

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

/** R8 P0-2：圆润弧弯立体三叶月季复叶几何（实心短叶柄锚点严格位于原点 + 3 片圆润自然下垂卵叶 + 叶脉 UV，0 硬边菱形剪纸片！） */
function createCurvedRoseCompoundLeafGeo(THREE, tracker, H = null) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.bezierCurveTo(0.036, 0.016, 0.056, 0.058, 0.046, 0.106);
  sh.bezierCurveTo(0.034, 0.140, 0.016, 0.158, 0, 0.165);
  sh.bezierCurveTo(-0.016, 0.158, -0.034, 0.140, -0.046, 0.106);
  sh.bezierCurveTo(-0.056, 0.058, -0.036, 0.016, 0, 0);

  const single = new THREE.ShapeGeometry(sh, 6);
  const sPos = single.attributes.position;
  const sUvs = new Float32Array(sPos.count * 2);
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const t = Math.max(0, Math.min(1, y / 0.165));
    sUvs[i * 2] = Math.max(0, Math.min(1, 0.5 + x / 0.116));
    sUvs[i * 2 + 1] = t;
    const midribFold = -(x * x) * 4.2;
    const archDroop = Math.sin(t * Math.PI * 0.85) * 0.030 - t * t * 0.054;
    sPos.setZ(i, midribFold + archDroop);
  }
  const sIdx = single.index ? single.index.array : null;

  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const tmpV = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pV = new THREE.Vector3();
  const scV = new THREE.Vector3();

  // 实心短叶柄（锚点严格位于原点 0,0,0，直接嵌合在实心藤条表面，0 浮空）
  const petiole = new THREE.CylinderGeometry(0.0042, 0.0064, 0.050, 5);
  petiole.translate(0, 0.023, 0);
  const ptPos = petiole.attributes.position;
  const ptIdx = petiole.index ? petiole.index.array : null;
  for (let vi = 0; vi < ptPos.count; vi++) {
    positions.push(ptPos.getX(vi), ptPos.getY(vi), ptPos.getZ(vi));
    uvs.push(0.5, 0.08);
    colors.push(0.50, 0.64, 0.46);
  }
  if (ptIdx) {
    for (let ii = 0; ii < ptIdx.length; ii++) indices.push(ptIdx[ii]);
  } else {
    for (let ii = 0; ii < ptPos.count; ii++) indices.push(ii);
  }
  petiole.dispose();

  const leaflets = [
    { pos: [0, 0.042, 0.006], rot: [0.34, 0, 0], sc: 1.04, shade: 1.04 },
    { pos: [-0.016, 0.022, 0.002], rot: [0.54, 0.40, 0.92], sc: 0.82, shade: 0.90 },
    { pos: [0.016, 0.022, 0.002], rot: [0.54, -0.40, -0.92], sc: 0.82, shade: 0.90 },
  ];
  for (let li = 0; li < leaflets.length; li++) {
    const lf = leaflets[li];
    const vOff = positions.length / 3;
    e.set(lf.rot[0], lf.rot[1], lf.rot[2], 'YXZ');
    q.setFromEuler(e);
    pV.set(lf.pos[0], lf.pos[1], lf.pos[2]);
    scV.setScalar(lf.sc);
    m4.compose(pV, q, scV);

    for (let vi = 0; vi < sPos.count; vi++) {
      tmpV.set(sPos.getX(vi), sPos.getY(vi), sPos.getZ(vi)).applyMatrix4(m4);
      positions.push(tmpV.x, tmpV.y, tmpV.z);
      const u = sUvs[vi * 2];
      const v = sUvs[vi * 2 + 1];
      uvs.push(u, v);
      const grad = lf.shade * (0.76 + v * 0.30);
      colors.push(Math.min(1.10, grad * 0.94), Math.min(1.12, grad * 1.04), Math.min(1.06, grad * 0.92));
    }
    if (sIdx) {
      for (let ii = 0; ii < sIdx.length; ii++) indices.push(sIdx[ii] + vOff);
    } else {
      for (let ii = 0; ii < sPos.count; ii++) indices.push(ii + vOff);
    }
  }
  single.dispose();

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  if (H && typeof H.applySphericalFoliageNormals === 'function') {
    H.applySphericalFoliageNormals(geo, { x: 0, y: 0.04, z: -0.06 }, {
      upBias: 0.12,
      writeVertexAO: false,
    });
  } else {
    geo.computeVertexNormals();
  }
  return geo;
}

/** R8 P0-2：高密立体弯叶灌木工厂（缩容深林绿哑光内暗核 + 3 层高密 3D 弧弯复叶 + 立体白/粉玫瑰，彻底告别光秃塑料球与 IcosahedronGeometry 棱球！） */
function buildLushLeafyShrub(THREE, tracker, shared, opts = {}) {
  const {
    width = 0.72,
    height = 0.64,
    depth = 0.72,
    leafCount = 82,
    blossomCount = 12,
    blossomColors = [0xfff6f2, 0xf7b2c4, 0xd8ebff, 0xffe4ec],
    seed = 101,
    swayAmp = 0.018,
  } = opts;
  const { leafGeo, leafMat, roseGeo, roseMat, darkCoreMat, corePartGeo } = shared;
  const rng = makeRng(seed * 131 + 17);
  const g = new THREE.Group();
  const crown = new THREE.Group();
  g.add(crown);

  const rx = width * 0.5;
  const ry = height * 0.5;
  const rz = depth * 0.5;

  // 1. 仅占半径 ~46% 的缩容多小团深林绿哑光暗核心（绝不外露塑料球轮廓！）
  const coreSpots = [
    [0, ry * 0.85, 0, rx * 0.52, ry * 0.48, rz * 0.52],
    [-rx * 0.24, ry * 0.68, rz * 0.14, rx * 0.38, ry * 0.36, rz * 0.38],
    [rx * 0.24, ry * 0.72, -rz * 0.12, rx * 0.38, ry * 0.36, rz * 0.38],
  ];
  for (let i = 0; i < coreSpots.length; i++) {
    const [cx, cy, cz, sx, sy, sz] = coreSpots[i];
    const m = new THREE.Mesh(corePartGeo, darkCoreMat);
    m.position.set(cx, cy, cz);
    m.scale.set(sx / 0.18, sy / 0.18, sz / 0.18);
    crown.add(m);
  }

  // 2. 高密三层 3D 实体弧弯复叶（内深绿 -> 中常青 -> 外暖嫩绿，完全遮蔽内核并打破球形轮廓）
  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const upV = new THREE.Vector3(0, 1, 0);
  const dirV = new THREE.Vector3();
  const qV = new THREE.Quaternion();
  const golden = 2.399963229728653;
  const innerCols = [0x1c4a2b, 0x245c34];
  const midCols = [0x317540, 0x3e884a];
  const outerCols = [0x549f56, 0x6ab362];

  const leafScaleBase = Math.max(0.68, Math.min(1.45, Math.min(width, height) * 1.48));
  for (let i = 0; i < leafCount; i++) {
    const tier = i < leafCount * 0.30 ? 0 : (i < leafCount * 0.68 ? 1 : 2);
    const frac = (i + 0.5) / leafCount;
    const uy = 0.04 + (1.0 - frac) * 0.96;
    const sinP = Math.sqrt(Math.max(0, 1.0 - uy * uy));
    const th = i * golden + (rng() - 0.5) * 0.52;
    const ux = sinP * Math.cos(th);
    const uz = sinP * Math.sin(th);
    const rFactor = tier === 0 ? 0.52 : (tier === 1 ? 0.72 : 0.88);
    const px = ux * rx * rFactor * (0.86 + rng() * 0.28);
    const py = ry * 0.14 + uy * height * (0.48 + rFactor * 0.34) * (0.88 + rng() * 0.22);
    const pz = uz * rz * rFactor * (0.86 + rng() * 0.28);

    dirV.set(ux, uy + 0.42, uz).normalize();
    qV.setFromUnitVectors(upV, dirV);
    dummy.position.set(px, py, pz);
    dummy.quaternion.copy(qV);
    dummy.rotateY((rng() - 0.5) * 1.2);
    dummy.rotateX((rng() - 0.5) * 0.32);
    const sc = leafScaleBase * (tier === 0 ? 1.12 : (tier === 1 ? 1.00 : 0.88)) * (0.86 + rng() * 0.28);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    leafInst.setMatrixAt(i, dummy.matrix);
    const pal = tier === 0 ? innerCols : (tier === 1 ? midCols : outerCols);
    col.setHex(pal[i % pal.length]);
    leafInst.setColorAt(i, col);
  }
  leafInst.instanceMatrix.needsUpdate = true;
  if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
  crown.add(leafInst);

  // 3. 点缀多层卷瓣立体白/柔粉/淡蓝花簇
  if (blossomCount > 0 && roseGeo && roseMat) {
    const roseInst = new THREE.InstancedMesh(roseGeo, roseMat, blossomCount);
    const rScaleBase = Math.max(0.55, Math.min(1.15, Math.min(width, height) * 0.96));
    for (let i = 0; i < blossomCount; i++) {
      const frac = (i + 0.5) / blossomCount;
      const uy = 0.26 + (1.0 - frac) * 0.72;
      const sinP = Math.sqrt(Math.max(0, 1.0 - uy * uy));
      const th = i * golden + 0.85 + (rng() - 0.5) * 0.42;
      const ux = sinP * Math.cos(th);
      const uz = sinP * Math.sin(th);
      dirV.set(ux, uy + 0.45, uz).normalize();
      qV.setFromUnitVectors(upV, dirV);
      dummy.position.set(
        ux * rx * (0.86 + rng() * 0.18),
        ry * 0.22 + uy * height * (0.72 + rng() * 0.14),
        uz * rz * (0.86 + rng() * 0.18)
      );
      dummy.quaternion.copy(qV);
      dummy.rotateY(rng() * Math.PI * 2);
      dummy.scale.setScalar(rScaleBase * (0.84 + rng() * 0.34));
      dummy.updateMatrix();
      roseInst.setMatrixAt(i, dummy.matrix);
      col.setHex(blossomColors[i % blossomColors.length]);
      roseInst.setColorAt(i, col);
    }
    roseInst.instanceMatrix.needsUpdate = true;
    if (roseInst.instanceColor) roseInst.instanceColor.needsUpdate = true;
    crown.add(roseInst);
  }

  g.update = (elapsed, env) => {
    const w = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28;
    crown.rotation.z = Math.sin((elapsed || 0) * 1.48 + seed) * (swayAmp * (0.65 + w * 1.35));
    crown.rotation.x = Math.cos((elapsed || 0) * 1.18 + seed) * (swayAmp * 0.55 * (0.65 + w * 1.35));
  };
  return g;
}

/** R8 P0-2：柔和弧形弯曲多段丝带草海（5 段弧弯圆梢丝带草叶 + 平滑底部 AO 渐变 + Gerstner 风浪，彻底告别直挺尖刺三角片！） */
function createSilkyRibbonMeadow(THREE, tracker, opts = {}) {
  const {
    minX = -22.5,
    maxX = 22.5,
    minZ = -8.6,
    maxZ = 4.85,
    count = 980,
    grassColor = 0x589f48,
    flowerColors = [0xfefce8, 0xa5c8ff, 0xfff5f5, 0xc7d2fe, 0xfde68a],
    excludePath = null,
    seed = 73913,
  } = opts;

  const g = new THREE.Group();
  const rng = makeRng(seed);

  const bladesPerTuft = 11;
  const tSteps = [0.0, 0.22, 0.46, 0.72, 0.92, 1.0];
  const wScales = [1.0, 0.92, 0.76, 0.50, 0.22, 0.05];
  const ringsPerBlade = tSteps.length;
  const vertsPerBlade = ringsPerBlade * 2;
  const trisPerBlade = (ringsPerBlade - 1) * 2;

  const posArr = new Float32Array(bladesPerTuft * vertsPerBlade * 3);
  const normArr = new Float32Array(bladesPerTuft * vertsPerBlade * 3);
  const uvArr = new Float32Array(bladesPerTuft * vertsPerBlade * 2);
  const colArr = new Float32Array(bladesPerTuft * vertsPerBlade * 3);
  const idxArr = new Uint16Array(bladesPerTuft * trisPerBlade * 3);

  const baseCol = new THREE.Color(grassColor);
  const rootCol = baseCol.clone().lerp(new THREE.Color(0x194230), 0.52).multiplyScalar(0.68);
  const midCol = baseCol.clone().lerp(new THREE.Color(0x64ac4f), 0.28);
  const tipCol = baseCol.clone().lerp(new THREE.Color(0xbce87e), 0.50);
  const tmpCol = new THREE.Color();
  const golden = 2.399963229728653;

  let iCursor = 0;
  for (let b = 0; b < bladesPerTuft; b++) {
    const az = b * golden + (rng() - 0.5) * 0.65;
    const radOff = Math.pow(rng(), 0.70) * 0.28;
    const ox = Math.cos(az) * radOff;
    const oz = Math.sin(az) * radOff;

    const leanAng = az + (rng() - 0.5) * 0.85;
    const lx = Math.cos(leanAng);
    const lz = Math.sin(leanAng);
    const faceAng = leanAng + Math.PI * 0.5 + (rng() - 0.5) * 0.55;
    const tx = Math.cos(faceAng);
    const tz = Math.sin(faceAng);

    // 柔和园林草坪高度（0.15m..0.33m）+ 柔顺自然下垂弧弯（去直挺尖刺三角片感！）
    const h = 0.15 + rng() * 0.18;
    const w0 = 0.024 + rng() * 0.014;
    const arch = 0.52 + rng() * 0.44;
    const shadeJit = 0.90 + rng() * 0.20;
    const vBase = b * vertsPerBlade;

    for (let s = 0; s < ringsPerBlade; s++) {
      const t = tSteps[s];
      const bendR = h * arch * Math.pow(t, 1.65);
      const py = s === 0 ? -0.012 : h * (Math.sin(t * Math.PI * 0.56) * 0.96 - 0.16 * arch * Math.pow(t, 2.4));
      const cx = ox + lx * bendR;
      const cz = oz + lz * bendR;

      let nx = lx * (0.20 + t * 0.18);
      let ny = 0.96 + t * 0.18;
      let nz = lz * (0.20 + t * 0.18);
      const nInv = 1 / (Math.hypot(nx, ny, nz) || 1);
      nx *= nInv; ny *= nInv; nz *= nInv;

      // 清晰平滑底部 AO 渐变：根部深翠绿 AO -> 中段嫩绿 -> 梢部暖阳柔亮
      const aoCurve = Math.pow(t, 0.78);
      if (aoCurve < 0.48) tmpCol.copy(rootCol).lerp(midCol, aoCurve / 0.48);
      else tmpCol.copy(midCol).lerp(tipCol, (aoCurve - 0.48) / 0.52);

      const cr = Math.min(1.10, tmpCol.r * shadeJit);
      const cg = Math.min(1.12, tmpCol.g * shadeJit);
      const cb = Math.min(1.06, tmpCol.b * shadeJit);
      const halfW = w0 * 0.5 * wScales[s];

      for (let side = 0; side < 2; side++) {
        const sSign = side === 0 ? -1 : 1;
        const vIdx = vBase + s * 2 + side;
        const p3 = vIdx * 3;
        const u2 = vIdx * 2;
        posArr[p3] = cx + tx * halfW * sSign;
        posArr[p3 + 1] = py;
        posArr[p3 + 2] = cz + tz * halfW * sSign;
        normArr[p3] = nx;
        normArr[p3 + 1] = ny;
        normArr[p3 + 2] = nz;
        uvArr[u2] = side;
        uvArr[u2 + 1] = t;
        colArr[p3] = cr;
        colArr[p3 + 1] = cg;
        colArr[p3 + 2] = cb;
      }
      if (s < ringsPerBlade - 1) {
        const a = vBase + s * 2;
        const b0 = a + 1;
        const c = a + 2;
        const d = a + 3;
        idxArr[iCursor++] = a; idxArr[iCursor++] = c; idxArr[iCursor++] = b0;
        idxArr[iCursor++] = b0; idxArr[iCursor++] = c; idxArr[iCursor++] = d;
      }
    }
  }

  const tuftGeo = tracker.geo(new THREE.BufferGeometry());
  tuftGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  tuftGeo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  tuftGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  tuftGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  tuftGeo.setIndex(new THREE.BufferAttribute(idxArr, 1));

  // 圆润五瓣小雏菊野花点缀几何
  const fPos = [], fCol = [], fIdx = [];
  const fTmp = new THREE.Vector3();
  const petalProto = buildGardenRoundedPetalProto(THREE, 0.028, 0.036, 0.008, 0.002);
  const ppPos = petalProto.attributes.position;
  const ppIdx = petalProto.index ? petalProto.index.array : null;
  const fm4 = new THREE.Matrix4(), fq = new THREE.Quaternion(), fe = new THREE.Euler();
  const fpv = new THREE.Vector3(), fsv = new THREE.Vector3(1, 1, 1);
  for (let p = 0; p < 5; p++) {
    const pa = (p / 5) * Math.PI * 2;
    const vOff = fPos.length / 3;
    fe.set(1.25, pa, 0, 'YXZ');
    fq.setFromEuler(fe);
    fpv.set(Math.sin(pa) * 0.006, 0.24, Math.cos(pa) * 0.006);
    fm4.compose(fpv, fq, fsv);
    for (let vi = 0; vi < ppPos.count; vi++) {
      fTmp.set(ppPos.getX(vi), ppPos.getY(vi), ppPos.getZ(vi)).applyMatrix4(fm4);
      fPos.push(fTmp.x, fTmp.y, fTmp.z);
      fCol.push(1.0, 1.0, 1.0);
    }
    if (ppIdx) {
      for (let ii = 0; ii < ppIdx.length; ii++) fIdx.push(ppIdx[ii] + vOff);
    }
  }
  petalProto.dispose();
  const stemProto = new THREE.CylinderGeometry(0.004, 0.005, 0.24, 5);
  stemProto.translate(0, 0.12, 0);
  {
    const vOff = fPos.length / 3;
    const sp = stemProto.attributes.position;
    const si = stemProto.index ? stemProto.index.array : null;
    for (let vi = 0; vi < sp.count; vi++) {
      fPos.push(sp.getX(vi), sp.getY(vi), sp.getZ(vi));
      fCol.push(0.28, 0.56, 0.28);
    }
    if (si) {
      for (let ii = 0; ii < si.length; ii++) fIdx.push(si[ii] + vOff);
    }
  }
  stemProto.dispose();
  const flowerGeo = tracker.geo(new THREE.BufferGeometry());
  flowerGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
  flowerGeo.setAttribute('color', new THREE.Float32BufferAttribute(fCol, 3));
  flowerGeo.setIndex(fIdx);
  flowerGeo.computeVertexNormals();

  const grassSpots = [];
  const flowerSpots = [];
  let attempts = 0;
  const maxAttempts = count * 8;
  while (grassSpots.length < count && attempts < maxAttempts) {
    attempts++;
    const x = minX + rng() * (maxX - minX);
    const z = minZ + rng() * (maxZ - minZ);
    if (typeof excludePath === 'function' && excludePath(x, z)) continue;
    const sc = 0.78 + rng() * 0.42;
    grassSpots.push({ x, z, ry: rng() * Math.PI * 2, sc });
    if (rng() < 0.18) {
      flowerSpots.push({
        x: x + (rng() - 0.5) * 0.18,
        z: z + (rng() - 0.5) * 0.18,
        ry: rng() * Math.PI * 2,
        sc: 0.85 + rng() * 0.35,
        col: flowerColors[flowerSpots.length % flowerColors.length],
      });
    }
  }

  const uniforms = {
    uTime: { value: 0 },
    uWind: { value: 0.30 },
    uDusk: { value: 0.0 },
    uNight: { value: 0.0 },
  };
  const tuftMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.80,
    metalness: 0.0,
  }));
  tuftMat.customProgramCacheKey = () => 'garden_silky_ribbon_grass_v1';
  tuftMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWind = uniforms.uWind;
    shader.uniforms.uDusk = uniforms.uDusk;
    shader.uniforms.uNight = uniforms.uNight;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `
        #include <common>
        uniform float uTime;
        uniform float uWind;
        varying float vTipT;
        varying vec2 vGrassXZ;
      `)
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vTipT = uv.y;
        vec3 origW = vec3(0.0);
        #ifdef USE_INSTANCING
          origW = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #else
          origW = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        vGrassXZ = origW.xz;
        float bend = uv.y * uv.y;
        float wAmp = (0.032 + clamp(uWind, 0.0, 1.8) * 0.075) * bend;
        float wave = sin(origW.x * 0.42 + origW.z * 0.25 - uTime * (1.6 + uWind * 1.1));
        transformed.x += wave * wAmp;
        transformed.z += cos(origW.z * 0.55 - uTime * 1.35) * wAmp * 0.55;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `
        #include <common>
        uniform float uTime;
        varying float vTipT;
        varying vec2 vGrassXZ;
      `)
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        float sheen = 0.94 + 0.12 * sin(vGrassXZ.x * 0.34 + vGrassXZ.y * 0.16 - uTime * 1.5);
        diffuseColor.rgb *= mix(0.88, sheen, vTipT);
      `);
  };

  const grassInst = new THREE.InstancedMesh(tuftGeo, tuftMat, Math.max(1, grassSpots.length));
  grassInst.count = grassSpots.length;
  grassInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const cInst = new THREE.Color();
  for (let i = 0; i < grassSpots.length; i++) {
    const sp = grassSpots[i];
    dummy.position.set(sp.x, -0.006, sp.z);
    dummy.rotation.set(0, sp.ry, 0);
    dummy.scale.set(sp.sc, sp.sc * (0.88 + (i % 5) * 0.06), sp.sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
    const vTint = 0.92 + ((i * 37) % 13) * 0.012;
    cInst.setRGB(vTint * 0.98, vTint * 1.02, vTint * 0.96);
    grassInst.setColorAt(i, cInst);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  g.add(grassInst);

  if (flowerSpots.length > 0) {
    const flowerMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.58,
      metalness: 0.0,
    }));
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerSpots.length);
    for (let i = 0; i < flowerSpots.length; i++) {
      const fs = flowerSpots[i];
      dummy.position.set(fs.x, -0.004, fs.z);
      dummy.rotation.set((rng() - 0.5) * 0.16, fs.ry, (rng() - 0.5) * 0.16);
      dummy.scale.setScalar(fs.sc);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(i, dummy.matrix);
      cInst.setHex(fs.col);
      flowerInst.setColorAt(i, cInst);
    }
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
    g.add(flowerInst);
  }

  return {
    group: g,
    update(elapsed, env) {
      uniforms.uTime.value = elapsed || 0;
      uniforms.uWind.value = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.30;
      uniforms.uDusk.value = (env && env.duskFactor) || 0;
      uniforms.uNight.value = (env && env.nightFactor) || 0;
    },
  };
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

  const cTop = new THREE.Color(0x8e6ef0);
  const cMid = new THREE.Color(0xd2c4ff);
  const cTip = new THREE.Color(0xfcf9ff);
  const cStemTop = new THREE.Color(0x52884c);
  const cStemTip = new THREE.Color(0xc4b0f0);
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
  // 柔和外扩球面化法线（抬升天空受光分量，彻底避免垂藤花瓣腹面发黑发闷）
  geo.computeVertexNormals();
  const nAttr = geo.attributes.normal;
  const pAttr = geo.attributes.position;
  for (let i = 0; i < pAttr.count; i++) {
    const px = pAttr.getX(i);
    const pz = pAttr.getZ(i);
    const rLen = Math.hypot(px, pz) || 1;
    const sx = (px / rLen) * 0.72;
    const sy = 0.42;
    const sz = (pz / rLen) * 0.72;
    const nx = nAttr.getX(i) * 0.35 + sx * 0.65;
    const ny = nAttr.getY(i) * 0.35 + sy * 0.65;
    const nz = nAttr.getZ(i) * 0.35 + sz * 0.65;
    const inv = 1 / (Math.hypot(nx, ny, nz) || 1);
    nAttr.setXYZ(i, nx * inv, ny * inv, nz * inv);
  }
  nAttr.needsUpdate = true;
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

/** W2 3A石径粗砺精修：6行错缝不等宽手凿雪瓷/象牙石灰岩花园石板（±10% 单砖冷暖色差 + 28–34% 深陷砂浆砖缝接触AO + 粗砺矿物孔隙/微裂纹 + 3×3 无缝高浮雕 Sobel 法线 + 0.76–0.94 干态白垩哑光粗糙度，零塑料反光零烧白） */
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

  // 沉静深陷青灰砂浆砖缝底色（较平均石面压暗 ~32%，透出清晰粗砺砌石骨架）
  g.fillStyle = '#6c7a8e';
  g.fillRect(0, 0, sz, sz);
  hg.fillStyle = '#141414';
  hg.fillRect(0, 0, hSz, hSz);
  rg.fillStyle = '#f2f2f2'; // 0.95 粗粝砂浆缝
  rg.fillRect(0, 0, hSz, hSz);

  const rng = makeRng(314159);
  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const rgbStr = (r, gr, b) => `rgb(${clampByte(r)},${clampByte(gr)},${clampByte(b)})`;

  // 砖缝粗砂砾与极细浅苔点缀（无缝水平环绕）
  for (let i = 0; i < 950; i++) {
    const gx = rng() * sz;
    const gy = rng() * sz;
    const gw = 1.2 + rng() * 3.0;
    const mossHint = rng() < 0.08;
    g.fillStyle = mossHint
      ? 'rgba(84, 108, 86, 0.34)'
      : (rng() > 0.48 ? 'rgba(154, 166, 184, 0.28)' : 'rgba(66, 78, 96, 0.32)');
    g.fillRect(gx, gy, gw, gw);
    const hv = clampByte(18 + rng() * 28);
    hg.fillStyle = `rgb(${hv},${hv},${hv})`;
    hg.fillRect(gx * 0.5, gy * 0.5, Math.max(1, gw * 0.5), Math.max(1, gw * 0.5));
  }

  // 6 行不等宽错缝手凿庭院石板（每行 5 块长度各异，彻底打破机械网格重复感）
  const rowSplits = [
    [0.00, 0.21, 0.44, 0.63, 0.84, 1.00],
    [0.09, 0.30, 0.49, 0.72, 0.91, 1.09],
    [0.03, 0.25, 0.42, 0.66, 0.86, 1.03],
    [0.13, 0.35, 0.56, 0.75, 0.94, 1.13],
    [0.05, 0.23, 0.47, 0.68, 0.87, 1.05],
    [0.11, 0.33, 0.52, 0.74, 0.92, 1.11],
  ];
  const rows = rowSplits.length;
  const cellH = sz / rows;

  // 8 组高贵欧式庭院雪瓷灰岩 / 暖象牙石灰岩 / 冷板岩灰锚点（严格峰值 <= 230，日光不烧白、单砖冷暖层次鲜明）
  const stoneAnchors = [
    [221, 226, 234],
    [229, 224, 213],
    [203, 212, 226],
    [217, 220, 228],
    [195, 206, 221],
    [225, 220, 209],
    [209, 217, 229],
    [214, 211, 205],
  ];

  const drawChiseledStonePath = (ctx2d, x, y, w, h, rad, seedN) => {
    const sRng = makeRng(seedN);
    const j = (amt) => (sRng() - 0.5) * amt;
    ctx2d.beginPath();
    ctx2d.moveTo(x + rad, y + j(1.2));
    ctx2d.lineTo(x + w * 0.35, y + j(1.4));
    ctx2d.lineTo(x + w * 0.70, y + j(1.4));
    ctx2d.lineTo(x + w - rad, y + j(1.2));
    ctx2d.quadraticCurveTo(x + w, y, x + w + j(1.2), y + rad);
    ctx2d.lineTo(x + w + j(1.4), y + h * 0.52);
    ctx2d.lineTo(x + w + j(1.2), y + h - rad);
    ctx2d.quadraticCurveTo(x + w, y + h, x + w - rad, y + h + j(1.2));
    ctx2d.lineTo(x + w * 0.65, y + h + j(1.4));
    ctx2d.lineTo(x + w * 0.30, y + h + j(1.4));
    ctx2d.lineTo(x + rad, y + h + j(1.2));
    ctx2d.quadraticCurveTo(x, y + h, x + j(1.2), y + h - rad);
    ctx2d.lineTo(x + j(1.4), y + h * 0.48);
    ctx2d.lineTo(x + j(1.2), y + rad);
    ctx2d.quadraticCurveTo(x, y, x + rad, y);
    ctx2d.closePath();
  };

  for (let row = 0; row < rows; row++) {
    const splits = rowSplits[row];
    const y0 = row * cellH;
    const padY = 4.2;
    const bh = cellH - padY * 2;
    for (let col = 0; col < splits.length - 1; col++) {
      const u0 = splits[col];
      const u1 = splits[col + 1];
      const padX = 4.2;
      const bw = (u1 - u0) * sz - padX * 2;
      const xBase = u0 * sz + padX;

      // 单砖 ±10% 独立亮度差 + 冷暖偏移 + 平面微倾 + 独立粗砺度
      const anchor = stoneAnchors[(row * 5 + col * 3 + Math.floor(rng() * 4)) % stoneAnchors.length];
      const lumMul = 0.905 + rng() * 0.19; // ±9.5% 真实单砖色差
      const warmShift = (rng() - 0.48) * 14;
      const br0 = Math.min(231, anchor[0] * lumMul + warmShift * 0.65);
      const bg0 = Math.min(231, anchor[1] * lumMul + warmShift * 0.20);
      const bb0 = Math.min(233, anchor[2] * lumMul - warmShift * 0.55);
      const hBase = 178 + rng() * 48;
      const hTilt = (rng() - 0.5) * 22;
      const rBase = 202 + rng() * 24; // 0.79–0.88 白垩哑光粗砺石面
      const brickSeed = 9103 + row * 131 + col * 47;

      for (const ox of [0, -sz, sz]) {
        const px = xBase + ox;
        if (px + bw < -10 || px > sz + 10) continue;
        const py = y0 + padY;

        // 1. 紧贴凹陷砖缝的深槽接触 AO 环（强化砖与砖之间的深缝立体咬合）
        g.save();
        drawChiseledStonePath(g, px - 2.2, py - 2.2, bw + 4.4, bh + 4.4, 5.0, brickSeed);
        g.fillStyle = 'rgba(54, 66, 84, 0.56)';
        g.fill();
        g.restore();

        // 2. 手凿圆角倒棱石板主体 + 随单砖倾斜的冷暖斜光渐变
        g.save();
        drawChiseledStonePath(g, px, py, bw, bh, 4.2, brickSeed);
        g.clip();
        const grad = g.createLinearGradient(px, py, px + bw, py + bh);
        grad.addColorStop(0.0, rgbStr(br0 + 8, bg0 + 8, bb0 + 6));
        grad.addColorStop(0.50, rgbStr(br0, bg0, bb0));
        grad.addColorStop(1.0, rgbStr(br0 - 18, bg0 - 16, bb0 - 12));
        g.fillStyle = grad;
        g.fillRect(px - 2, py - 2, bw + 4, bh + 4);

        // 3. 砖面天然云絮石灰岩纹理、局部轻磨亮与暗矿斑
        const bRng = makeRng(brickSeed + 19);
        for (let m = 0; m < 6; m++) {
          const mx = px + 6 + bRng() * Math.max(8, bw - 12);
          const my = py + 6 + bRng() * Math.max(8, bh - 12);
          const mr = 10 + bRng() * 24;
          const mg = g.createRadialGradient(mx, my, 1.5, mx, my, mr);
          const isLight = bRng() > 0.46;
          mg.addColorStop(0, isLight ? 'rgba(255,253,248,0.18)' : 'rgba(92,106,126,0.16)');
          mg.addColorStop(1, 'rgba(195,204,218,0)');
          g.fillStyle = mg;
          g.fillRect(px, py, bw, bh);
        }

        // 4. 少量极细风化石裂纹与石凿短痕（赋予近景 11.6m 真实手凿石材触感）
        if (bRng() > 0.42) {
          g.strokeStyle = 'rgba(82, 96, 116, 0.28)';
          g.lineWidth = 1.0;
          const cx0 = px + bw * (0.18 + bRng() * 0.64);
          const cy0 = py + bh * (0.16 + bRng() * 0.68);
          g.beginPath();
          g.moveTo(cx0, cy0);
          g.lineTo(cx0 + (bRng() - 0.5) * 22, cy0 + (bRng() - 0.5) * 16);
          g.lineTo(cx0 + (bRng() - 0.5) * 34, cy0 + (bRng() - 0.5) * 26);
          g.stroke();
        }

        // 5. 内缘柔和砖边倒角 AO + 上左受光石棱 + 下右深缝压影
        g.strokeStyle = 'rgba(68, 82, 102, 0.34)';
        g.lineWidth = 3.2;
        g.strokeRect(px + 0.5, py + 0.5, bw - 1.0, bh - 1.0);

        g.strokeStyle = 'rgba(255, 253, 248, 0.56)';
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(px + 1.5, py + bh - 2.0);
        g.lineTo(px + 1.5, py + 1.5);
        g.lineTo(px + bw - 2.0, py + 1.5);
        g.stroke();

        g.strokeStyle = 'rgba(64, 78, 98, 0.54)';
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(px + bw - 1.2, py + 2.0);
        g.lineTo(px + bw - 1.2, py + bh - 1.2);
        g.lineTo(px + 2.0, py + bh - 1.2);
        g.stroke();
        g.restore();

        // 6. 对应高度场：深陷砖缝 → 圆润倒角肩部 → 倾斜手工切石顶面
        const hx = px * 0.5, hy = py * 0.5, hw = bw * 0.5, hh = bh * 0.5;
        const shoulderH = clampByte(hBase * 0.58);
        hg.fillStyle = `rgb(${shoulderH},${shoulderH},${shoulderH})`;
        hg.fillRect(hx - 0.4, hy - 0.4, hw + 0.8, hh + 0.8);

        const hGrad = hg.createLinearGradient(hx, hy, hx + hw, hy + hh);
        const h0 = clampByte(hBase + hTilt * 0.5);
        const h1 = clampByte(hBase - hTilt * 0.5);
        hGrad.addColorStop(0.0, `rgb(${h0},${h0},${h0})`);
        hGrad.addColorStop(1.0, `rgb(${h1},${h1},${h1})`);
        hg.fillStyle = hGrad;
        hg.fillRect(hx + 1.3, hy + 1.3, Math.max(2, hw - 2.6), Math.max(2, hh - 2.6));

        // 7. 对应干态白垩哑光粗糙度场（严格 0.76–0.94，边缘手凿更粗粝、砖心行人微磨）
        const rEdge = clampByte(Math.min(240, rBase + 22));
        rg.fillStyle = `rgb(${rEdge},${rEdge},${rEdge})`;
        rg.fillRect(hx - 0.4, hy - 0.4, hw + 0.8, hh + 0.8);

        const rFace = clampByte(Math.min(234, rBase));
        rg.fillStyle = `rgb(${rFace},${rFace},${rFace})`;
        rg.fillRect(hx + 1.4, hy + 1.4, Math.max(2, hw - 2.8), Math.max(2, hh - 2.8));

        const rCenter = clampByte(Math.max(194, rBase - 14));
        const rcGrad = rg.createRadialGradient(
          hx + hw * 0.5, hy + hh * 0.5, 1.5,
          hx + hw * 0.5, hy + hh * 0.5, Math.max(hw, hh) * 0.52
        );
        rcGrad.addColorStop(0.0, `rgba(${rCenter},${rCenter},${rCenter},0.62)`);
        rcGrad.addColorStop(1.0, `rgba(${rFace},${rFace},${rFace},0.0)`);
        rg.fillStyle = rcGrad;
        rg.fillRect(hx + 1.4, hy + 1.4, Math.max(2, hw - 2.8), Math.max(2, hh - 2.8));
      }
    }
  }

  // 粗砺天然石灰岩矿物微粒、凿孔麻点与方解石星斑（漫反射 + 高度场 + 粗糙度同步环绕）
  for (let i = 0; i < 3200; i++) {
    const sx = rng() * sz;
    const sy = rng() * sz;
    const sw = 1.0 + rng() * 3.2;
    const sh = 1.0 + rng() * 2.8;
    const isPit = rng() < 0.30;
    const isSpark = !isPit && rng() > 0.62;
    const colStyle = isPit
      ? 'rgba(84, 98, 118, 0.22)'
      : isSpark
        ? 'rgba(255, 253, 246, 0.22)'
        : 'rgba(128, 140, 158, 0.14)';
    const hGrain = isPit
      ? clampByte(116 + rng() * 36)
      : isSpark
        ? clampByte(222 + rng() * 28)
        : clampByte(168 + rng() * 38);
    const rGrain = isPit
      ? clampByte(232 + rng() * 18)
      : isSpark
        ? clampByte(192 + rng() * 18)
        : clampByte(206 + rng() * 28);

    for (const ox of [0, -sz, sz]) {
      const px = sx + ox;
      if (px < -6 || px > sz + 6) continue;
      g.fillStyle = colStyle;
      g.fillRect(px, sy, sw, sh);
      if (i % 2 === 0) {
        hg.fillStyle = `rgba(${hGrain},${hGrain},${hGrain},0.46)`;
        hg.fillRect(px * 0.5, sy * 0.5, Math.max(1, sw * 0.5), Math.max(1, sh * 0.5));
        rg.fillStyle = `rgba(${rGrain},${rGrain},${rGrain},0.44)`;
        rg.fillRect(px * 0.5, sy * 0.5, Math.max(1, sw * 0.55), Math.max(1, sh * 0.55));
      }
    }
  }

  // 3×3 无缝 Sobel 高度场转切线空间法线（强化深缝倒角与石材粗砺微起伏）
  const nc = document.createElement('canvas');
  nc.width = hSz; nc.height = hSz;
  const ng = nc.getContext('2d');
  if (typeof hg.getImageData === 'function' && typeof ng.createImageData === 'function') {
    const hImg = hg.getImageData(0, 0, hSz, hSz).data;
    const nImg = ng.createImageData(hSz, hSz);
    const dst = nImg.data;
    const str = 2.65;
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
  } else {
    ng.fillStyle = '#8080ff';
    ng.fillRect(0, 0, hSz, hSz);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(14, 2.2);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(14, 2.2);
  if ('NoColorSpace' in THREE) normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(14, 2.2);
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

/** W3-08 精修：柔和暖琥珀金(#FFCF70)体积光晕与地面光池径向渐变贴图（无硬边、告别偏乳白） */
function createWarmLampGlowTex(THREE, tracker, mode = 'halo') {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 128;
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  if (!g) return null;
  g.clearRect(0, 0, sz, sz);
  if (mode === 'cone') {
    const gr = g.createLinearGradient(0, 0, 0, sz);
    gr.addColorStop(0.0, 'rgba(255, 207, 112, 0.62)');
    gr.addColorStop(0.35, 'rgba(255, 186, 86, 0.32)');
    gr.addColorStop(0.76, 'rgba(255, 166, 66, 0.10)');
    gr.addColorStop(1.0, 'rgba(255, 152, 52, 0.0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, sz, sz);
  } else {
    const cx = sz * 0.5;
    const gr = g.createRadialGradient(cx, cx, 2, cx, cx, cx);
    if (mode === 'pool') {
      gr.addColorStop(0.0, 'rgba(255, 214, 124, 0.86)');
      gr.addColorStop(0.32, 'rgba(255, 194, 92, 0.54)');
      gr.addColorStop(0.66, 'rgba(255, 168, 66, 0.20)');
      gr.addColorStop(1.0, 'rgba(255, 150, 48, 0.0)');
    } else {
      gr.addColorStop(0.0, 'rgba(255, 226, 150, 0.96)');
      gr.addColorStop(0.22, 'rgba(255, 207, 112, 0.74)');
      gr.addColorStop(0.52, 'rgba(255, 178, 74, 0.32)');
      gr.addColorStop(0.80, 'rgba(255, 154, 48, 0.09)');
      gr.addColorStop(1.0, 'rgba(255, 140, 36, 0.0)');
    }
    g.fillStyle = gr;
    g.fillRect(0, 0, sz, sz);
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** Fix-Wave-2A + W3-08：优雅欧式雪瓷雕花庭院石灯（琥珀金 #FFCF70 暖灯芯 + 晴柔和/雨1.5×加法暖金光晕 + y=0.047 地面暖金光池 + 贴草双层 AO） */
function createEuropeanPorcelainPedestalLamp(THREE, tracker, mats, {
  height = 1.68,
  poolY = 0.047,
  haloTex = null,
  poolTex = null,
  coneTex = null,
  benchSpill = null,
  H = null,
} = {}) {
  const { porcelainMat, stoneTrimMat, ironMat, goldMat } = mats;
  const g = new THREE.Group();
  const h = height;

  // 1. 阶梯八角雪瓷石础 + 古典竖槽方柱身 + 柱头托盘（底层扎土 4cm，杜绝草坪悬空缝）
  const base1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.37, 0.18, 8)), stoneTrimMat);
  base1.position.y = 0.05;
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

  // 2. 深青铁艺六棱镂空玻璃灯笼头 + 暖琥珀金(#FFCF70)渐变灯罩 + 琥珀暖烛芯 + 淡金顶珠
  const lanY = 0.26 + shaftH + 0.12;
  const cradle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.11, 0.06, 6)), ironMat);
  cradle.position.y = lanY + 0.03;

  const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffdf96,
    emissive: new THREE.Color(0xffcf70),
    emissiveIntensity: 0.96,
    transparent: true,
    opacity: 0.86,
    roughness: 0.20,
    depthWrite: false,
  }));
  const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.175, 0.132, 0.34, 6)), glassMat);
  glass.position.y = lanY + 0.23;

  const flameMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffe094,
    emissive: new THREE.Color(0xffcf70),
    emissiveIntensity: 1.48,
    roughness: 0.20,
    metalness: 0.0,
  }));
  const flame = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.056, 1)), flameMat);
  flame.scale.set(0.86, 1.56, 0.86);
  flame.position.y = lanY + 0.22;

  const coreGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: haloTex || null,
    color: 0xffcf70,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const coreGlow = new THREE.Sprite(coreGlowMat);
  coreGlow.position.set(0, lanY + 0.22, 0);
  coreGlow.scale.set(0.58, 0.58, 1);
  coreGlow.renderOrder = 6;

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
  g.add(cradle, glass, flame, coreGlow, hood, finial, goldRing);

  // 3. W3-08：外围加法混合径向暖金光晕（晴天柔和清晰、雨天自动提升 1.5×）+ 双层地面暖金光池（y=0.047 稳落石径顶面不埋地！）
  const innerHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: haloTex || null,
    color: 0xffcf70,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const innerHalo = new THREE.Sprite(innerHaloMat);
  innerHalo.position.set(0, lanY + 0.23, 0);
  innerHalo.scale.set(1.26, 1.26, 1);
  innerHalo.renderOrder = 6;

  const outerHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: haloTex || null,
    color: 0xffb347,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const outerHalo = new THREE.Sprite(outerHaloMat);
  outerHalo.position.set(0, lanY + 0.23, 0);
  outerHalo.scale.set(2.58, 2.58, 1);
  outerHalo.renderOrder = 5;

  const coneH = Math.max(0.85, lanY + 0.04);
  const coneMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: coneTex || null,
    color: 0xffcf70,
    transparent: true,
    opacity: 0.055,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const volCone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.17, 0.94, coneH, 16, 1, true)), coneMat);
  volCone.position.set(0, lanY + 0.06 - coneH * 0.5, 0);
  volCone.renderOrder = 4;

  // 地面暖金光池（双层：柔暖琥珀釉底色防雪瓷石径泛白 + 加法混合暖金光晕，严格位于 y = poolY = 0.047！）
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.92, 28));
  poolGeo.rotateX(-Math.PI * 0.5);
  const poolTintMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: poolTex || haloTex || null,
    color: 0xffba48,
    transparent: true,
    opacity: 0.15,
    blending: THREE.NormalBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const groundPoolTint = new THREE.Mesh(poolGeo, poolTintMat);
  groundPoolTint.position.set(0, poolY - 0.0004, 0.30);
  groundPoolTint.renderOrder = 2;

  const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: poolTex || haloTex || null,
    color: 0xffcf70,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const groundPool = new THREE.Mesh(poolGeo, poolMat);
  groundPool.position.set(0, poolY, 0.30);
  groundPool.renderOrder = 3;
  g.add(innerHalo, outerHalo, volCone, groundPoolTint, groundPool);

  // 长椅前方石径投射柔和暖金光池（仅主镜头双石灯按需启用，严贴 y = 0.047 石径不穿模不过曝）
  let spillTintMat = null;
  let spillGlowMat = null;
  if (benchSpill) {
    const spillGeo = tracker.geo(new THREE.CircleGeometry(1.0, 28));
    spillGeo.rotateX(-Math.PI * 0.5);
    spillTintMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: poolTex || haloTex || null,
      color: 0xffba48,
      transparent: true,
      opacity: 0.13,
      blending: THREE.NormalBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const spillTint = new THREE.Mesh(spillGeo, spillTintMat);
    spillTint.position.set(benchSpill.x || 0, poolY - 0.0004, benchSpill.z || 1.9);
    spillTint.scale.set(benchSpill.rx || 1.85, 1, benchSpill.rz || 1.32);
    spillTint.renderOrder = 2;

    spillGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: poolTex || haloTex || null,
      color: 0xffcf70,
      transparent: true,
      opacity: 0.21,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
    const spillGlow = new THREE.Mesh(spillGeo, spillGlowMat);
    spillGlow.position.set(benchSpill.x || 0, poolY, benchSpill.z || 1.9);
    spillGlow.scale.set(benchSpill.rx || 1.85, 1, benchSpill.rz || 1.32);
    spillGlow.renderOrder = 3;
    g.add(spillTint, spillGlow);
  }

  // 基座双层接地接触 AO 严格紧贴草坪地面（y = 0.012 / 0.009），绝不随 poolY 悬空！
  if (H && typeof H.createContactShadowDecal === 'function') {
    const coreAO = H.createContactShadowDecal(tracker, {
      w: 0.90,
      d: 0.90,
      opacity: 0.46,
      y: 0.012,
      color: 0x1d304c,
      shape: 'oval',
    });
    const outerAO = H.createContactShadowDecal(tracker, {
      w: 1.38,
      d: 1.38,
      opacity: 0.28,
      y: 0.009,
      color: 0x243859,
      shape: 'oval',
    });
    g.add(outerAO, coreAO);
  }

  return {
    group: g,
    update(elapsed, env) {
      const dusk = env && env.duskFactor ? env.duskFactor : 0;
      const night = env && env.nightFactor ? env.nightFactor : 0;
      const rain = env && env.rainIntensity ? env.rainIntensity : 0;
      const fog = env && env.fogDensity ? env.fogDensity : 0;
      const flicker = 0.95 + 0.05 * Math.sin(elapsed * 5.2 + g.position.x * 1.3);
      const rainBoost = 1.0 + Math.min(1.0, rain) * 0.50; // 晴天 1.0×，雨天自动平滑提升至 1.5×
      const timeBoost = dusk * 0.52 + night * 0.78 + fog * 0.16;

      glassMat.emissiveIntensity = Math.min(1.85, (0.94 + timeBoost * 0.72) * rainBoost * flicker);
      flameMat.emissiveIntensity = Math.min(2.10, (1.42 + timeBoost * 0.48) * (1.0 + Math.min(1.0, rain) * 0.24) * flicker);
      coreGlowMat.opacity = Math.min(0.84, (0.52 + timeBoost * 0.24) * rainBoost * flicker);
      innerHaloMat.opacity = Math.min(0.78, (0.40 + timeBoost * 0.24) * rainBoost * flicker);
      outerHaloMat.opacity = Math.min(0.56, (0.25 + timeBoost * 0.18) * rainBoost * flicker);
      coneMat.opacity = Math.min(0.22, (0.052 + timeBoost * 0.068) * rainBoost * flicker);

      poolTintMat.opacity = Math.min(0.32, (0.145 + dusk * 0.08 + night * 0.10) * rainBoost * flicker);
      poolMat.opacity = Math.min(0.52, (0.23 + timeBoost * 0.20) * rainBoost * flicker);
      if (spillTintMat) {
        spillTintMat.opacity = Math.min(0.28, (0.125 + dusk * 0.07 + night * 0.09) * rainBoost * flicker);
      }
      if (spillGlowMat) {
        spillGlowMat.opacity = Math.min(0.46, (0.20 + timeBoost * 0.18) * rainBoost * flicker);
      }
      flame.scale.set(0.86, 1.50 + 0.16 * Math.sin(elapsed * 8.4 + g.position.x), 0.86);
    },
  };
}

/** W3-08 P1：花园中景诗意飘落层（红枫冠周清晰五裂红橙小枫叶 + 紫藤/花亭周浪漫雪白淡紫花瓣；严守 z <= -2.8 零贴脸巨瓣遮挡花亭穹顶！） */
function createGardenPoeticDrift(THREE, tracker, rng) {
  const driftGroup = new THREE.Group();
  driftGroup.name = 'garden_poetic_drift';
  if (typeof document === 'undefined' || !document.createElement) {
    return { group: driftGroup, update() {} };
  }

  // 1. 清晰五裂锯齿红枫叶手绘 CanvasTexture（透明背光脉络）
  const mapleTex = (() => {
    const sz = 128;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, sz, sz);
    ctx.save();
    ctx.translate(sz * 0.5, sz * 0.54);
    ctx.beginPath();
    ctx.moveTo(0, 46);
    ctx.lineTo(3, 22);
    // 右下侧裂
    ctx.lineTo(20, 28); ctx.lineTo(38, 16); ctx.lineTo(24, 9);
    // 右中主裂
    ctx.lineTo(48, -6); ctx.lineTo(34, -14); ctx.lineTo(40, -24); ctx.lineTo(20, -18);
    // 顶部中裂
    ctx.lineTo(14, -38); ctx.lineTo(7, -34); ctx.lineTo(0, -56);
    ctx.lineTo(-7, -34); ctx.lineTo(-14, -38);
    // 左中主裂
    ctx.lineTo(-20, -18); ctx.lineTo(-40, -24); ctx.lineTo(-34, -14); ctx.lineTo(-48, -6);
    // 左下侧裂
    ctx.lineTo(-24, 9); ctx.lineTo(-38, 16); ctx.lineTo(-20, 28);
    ctx.lineTo(-3, 22);
    ctx.closePath();

    const grad = ctx.createRadialGradient(0, -4, 4, 0, 0, 56);
    grad.addColorStop(0.0, '#ffffff');
    grad.addColorStop(0.55, '#fff4eb');
    grad.addColorStop(1.0, '#ffd8c4');
    ctx.fillStyle = grad;
    ctx.fill();

    // 五道掌状暖金叶脉
    ctx.strokeStyle = 'rgba(255, 245, 210, 0.78)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(0, 44); ctx.lineTo(0, -44);
    ctx.moveTo(0, 14); ctx.lineTo(36, -12);
    ctx.moveTo(0, 14); ctx.lineTo(-36, -12);
    ctx.moveTo(0, 18); ctx.lineTo(28, 16);
    ctx.moveTo(0, 18); ctx.lineTo(-28, 16);
    ctx.stroke();
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();

  // 2. 柔美微卷花瓣 CanvasTexture（保留雪白与淡紫花瓣浪漫点缀）
  const petalTex = (() => {
    const sz = 96;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, sz, sz);
    ctx.save();
    ctx.translate(sz * 0.5, sz * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.bezierCurveTo(26, 20, 34, -10, 14, -30);
    ctx.quadraticCurveTo(0, -22, 0, -28);
    ctx.quadraticCurveTo(0, -22, -14, -30);
    ctx.bezierCurveTo(-34, -10, -26, 20, 0, 32);
    ctx.closePath();
    const grad = ctx.createRadialGradient(0, -4, 3, 0, 2, 34);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
    grad.addColorStop(0.68, 'rgba(246, 238, 255, 0.88)');
    grad.addColorStop(1.0, 'rgba(232, 214, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();

  // 红枫冠周 28 枚清晰五裂红橙小枫叶（聚焦 (2.30,-9.25) 与 (-8.55,-8.95) 冠周中景，严守 z ∈ [-10.4, -5.0]）
  const mapleCount = 28;
  const mapleGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.24));
  const mapleMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: mapleTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    alphaTest: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const mapleInst = new THREE.InstancedMesh(mapleGeo, mapleMat, mapleCount);
  mapleInst.frustumCulled = false;

  const maplePalette = [0xe52d35, 0xf25829, 0xf69834, 0xd83430, 0xf8b03c];
  const mapleItems = [];
  const cTmp = new THREE.Color();
  for (let i = 0; i < mapleCount; i++) {
    const rightCrown = i < 18; // 主镜头右中景红枫 (2.30, -9.25) 周边为主，兼顾左翼红枫 (-8.55, -8.95)
    const cx = rightCrown ? 2.15 : -8.45;
    const cz = rightCrown ? -8.85 : -8.65;
    const spreadX = rightCrown ? 2.45 : 2.10;
    const spreadZ = 1.85;
    cTmp.setHex(maplePalette[i % maplePalette.length]);
    mapleInst.setColorAt(i, cTmp);
    mapleItems.push({
      cx,
      cz,
      spreadX,
      spreadZ,
      offX: (rng() - 0.5) * 2.0 * spreadX,
      offZ: (rng() - 0.5) * 2.0 * spreadZ,
      frac: rng(),
      fallRate: 0.085 + rng() * 0.065,
      swayAmp: 0.36 + rng() * 0.42,
      swayFreq: 1.15 + rng() * 0.95,
      sc: 0.78 + rng() * 0.36,
      phase: rng() * Math.PI * 2,
      spinX: (rng() > 0.5 ? 1 : -1) * (0.9 + rng() * 1.1),
      spinY: (rng() > 0.5 ? 1 : -1) * (1.2 + rng() * 1.3),
      spinZ: (rng() > 0.5 ? 1 : -1) * (0.7 + rng() * 1.0),
    });
  }
  if (mapleInst.instanceColor) mapleInst.instanceColor.needsUpdate = true;
  driftGroup.add(mapleInst);

  // 浪漫雪白/淡紫微瓣 32 枚（聚焦双紫藤花架与白石凉亭周中景，严守近裁界 z <= -2.8，绝不贴脸挡花亭穹顶！）
  const petalCount = 32;
  const petalGeo = tracker.geo(new THREE.PlaneGeometry(0.135, 0.135));
  const petalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: petalTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.84,
    alphaTest: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  petalInst.frustumCulled = false;

  const petalZones = [
    { cx: 5.95, cz: -9.55, sx: 1.65, sz: 1.25, yTop: 4.15 },   // 右中景伴生紫藤拱架
    { cx: -10.15, cz: -5.95, sx: 2.15, sz: 1.55, yTop: 4.35 }, // 西侧主紫藤连拱花架
    { cx: 8.35, cz: -4.55, sx: 2.10, sz: 1.45, yTop: 4.45 },   // 右侧白石玫瑰圆顶凉亭
    { cx: -0.20, cz: -5.40, sx: 3.40, sz: 1.80, yTop: 4.10 },  // 喷泉广场上空轻风点缀
  ];
  const petalPalette = [0xffffff, 0xf3e8ff, 0xe9d5ff, 0xf8f4ff, 0xfce7f3];
  const petalItems = [];
  for (let i = 0; i < petalCount; i++) {
    const zCfg = petalZones[i % petalZones.length];
    cTmp.setHex(petalPalette[i % petalPalette.length]);
    petalInst.setColorAt(i, cTmp);
    petalItems.push({
      cx: zCfg.cx,
      cz: zCfg.cz,
      sx: zCfg.sx,
      sz: zCfg.sz,
      yTop: zCfg.yTop,
      offX: (rng() - 0.5) * 2.0 * zCfg.sx,
      offZ: (rng() - 0.5) * 2.0 * zCfg.sz,
      frac: rng(),
      fallRate: 0.068 + rng() * 0.052,
      swayAmp: 0.30 + rng() * 0.38,
      swayFreq: 1.05 + rng() * 0.85,
      sc: 0.76 + rng() * 0.34,
      phase: rng() * Math.PI * 2,
      spinX: (rng() > 0.5 ? 1 : -1) * (0.8 + rng() * 0.9),
      spinY: (rng() > 0.5 ? 1 : -1) * (1.0 + rng() * 1.1),
      spinZ: (rng() > 0.5 ? 1 : -1) * (0.6 + rng() * 0.9),
    });
  }
  if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
  driftGroup.add(petalInst);

  const dDummy = new THREE.Object3D();
  function update(dt, elapsed, env) {
    const wind = Math.max(0.15, (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28);
    const rain = (env && typeof env.rainIntensity === 'number') ? env.rainIntensity : 0;
    const windScale = 0.85 + wind * 0.90 + rain * 0.45;

    for (let i = 0; i < mapleCount; i++) {
      const m = mapleItems[i];
      const p = (m.frac + elapsed * m.fallRate * windScale) % 1.0;
      const y = 4.75 - p * 4.10;
      const sway = Math.sin(elapsed * m.swayFreq + m.phase) * m.swayAmp;
      const windDrift = -p * (0.55 + wind * 1.15);
      const x = m.cx + m.offX + sway + windDrift;
      const z = Math.min(-3.6, m.cz + m.offZ + Math.cos(elapsed * m.swayFreq * 0.7 + m.phase) * 0.32);
      const fade = Math.sin(p * Math.PI);
      const sc = m.sc * (0.45 + 0.55 * Math.min(1.0, fade * 3.0));
      dDummy.position.set(x, y, z);
      dDummy.rotation.set(
        elapsed * m.spinX + m.phase,
        elapsed * m.spinY + m.phase * 0.7,
        elapsed * m.spinZ
      );
      dDummy.scale.setScalar(sc);
      dDummy.updateMatrix();
      mapleInst.setMatrixAt(i, dDummy.matrix);
    }
    mapleInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < petalCount; i++) {
      const pt = petalItems[i];
      const p = (pt.frac + elapsed * pt.fallRate * windScale) % 1.0;
      const y = pt.yTop - p * (pt.yTop - 0.55);
      const sway = Math.sin(elapsed * pt.swayFreq + pt.phase) * pt.swayAmp;
      const windDrift = -p * (0.42 + wind * 0.92);
      const x = pt.cx + pt.offX + sway + windDrift;
      // 严格限制近裁距 z <= -2.8（距主镜头 >= 14.9m），绝不出现贴脸挡花亭穹顶的巨瓣
      const z = Math.min(-2.8, pt.cz + pt.offZ + Math.cos(elapsed * pt.swayFreq * 0.65 + pt.phase) * 0.28);
      const fade = Math.sin(p * Math.PI);
      const sc = pt.sc * (0.42 + 0.58 * Math.min(1.0, fade * 3.2));
      dDummy.position.set(x, y, z);
      dDummy.rotation.set(
        elapsed * pt.spinX + pt.phase,
        elapsed * pt.spinY + pt.phase * 0.6,
        elapsed * pt.spinZ
      );
      dDummy.scale.setScalar(sc);
      dDummy.updateMatrix();
      petalInst.setMatrixAt(i, dDummy.matrix);
    }
    petalInst.instanceMatrix.needsUpdate = true;
  }

  return { group: driftGroup, update };
}

/** Fix-Wave-2A + W2 3A：雪瓷白铸铁雕花 + 淡暖木条欧式园林长椅（宽平脚垫严丝合缝贴地 + 四足精准接地 AO + 椅底柔影） */
function createPorcelainGardenBench(THREE, tracker, worldTex, { scale = 0.96, H = null } = {}) {
  const g = new THREE.Group();
  const woodBump = worldTex?.bumps?.wood || null;
  const woodRough = worldTex?.roughness?.wood || null;

  const warmOakMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xebdcb8,
    bumpMap: woodBump,
    bumpScale: 0.010,
    roughnessMap: woodRough,
    roughness: 0.56,
    metalness: 0.04,
  }));
  const whiteCastIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8fe,
    roughness: 0.30,
    metalness: 0.34,
  }));
  const goldRivetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0d998,
    roughness: 0.26,
    metalness: 0.68,
  }));
  const benchVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1b4ec8,
    roughness: 0.78,
    metalness: 0.06,
  }));

  const benchW = 1.94;
  // 5 根人体工学奶油象牙橡木坐条 + 4 根靠背木条 + 两端香槟金倒角包边与皇家蓝丝绒软垫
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
  const boltGeo = tracker.geo(new THREE.SphereGeometry(0.013, 8, 6));
  const slatEndCapGeo = tracker.geo(new THREE.BoxGeometry(0.016, 0.036, 0.092));
  seatSlats.forEach(([sy, sz, rx, sd]) => {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(benchW, 0.034, sd)), warmOakMat);
    slat.position.set(0, sy, sz);
    slat.rotation.x = rx;
    slat.castShadow = true;
    slat.receiveShadow = true;
    g.add(slat);
    [-benchW * 0.5, benchW * 0.5].forEach((ex) => {
      const ec = new THREE.Mesh(slatEndCapGeo, goldRivetMat);
      ec.position.set(ex, sy, sz);
      ec.rotation.x = rx;
      g.add(ec);
    });
    [-0.76, 0, 0.76].forEach((bx) => {
      const bt = new THREE.Mesh(boltGeo, goldRivetMat);
      bt.scale.set(1, 0.45, 1);
      bt.position.set(bx, sy + 0.019, sz);
      g.add(bt);
    });
  });
  backSlats.forEach(([by, bz, rx, bh], bIdx) => {
    const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(benchW, bh, 0.032)), warmOakMat);
    slat.position.set(0, by, bz);
    slat.rotation.x = rx;
    slat.castShadow = true;
    g.add(slat);
    if (bIdx === backSlats.length - 1) {
      const topTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(benchW + 0.02, 0.018, 0.042)), goldRivetMat);
      topTrim.position.set(0, by + bh * 0.5 + 0.008, bz - 0.004);
      topTrim.rotation.x = rx;
      g.add(topTrim);
    }
  });

  // 皇家蓝丝绒滚边坐垫 + 靠背中央巴洛克鎏金花徽冠饰
  const seatCushion = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.42, 0.038, 0.38)),
    benchVelvetMat
  );
  seatCushion.position.set(0, 0.478, 0.01);
  seatCushion.receiveShadow = true;
  const cushionPipingF = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 1.43, 8)), goldRivetMat);
  cushionPipingF.rotation.z = Math.PI * 0.5;
  cushionPipingF.position.set(0, 0.495, 0.20);
  const cushionPipingB = cushionPipingF.clone();
  cushionPipingB.position.z = -0.18;
  const backCrestRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.012, 8, 20)), whiteCastIronMat);
  backCrestRing.position.set(0, 1.07, -0.365);
  const backCrestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), goldRivetMat);
  backCrestGem.scale.set(1.2, 0.9, 0.45);
  backCrestGem.position.set(0, 1.07, -0.362);
  g.add(seatCushion, cushionPipingF, cushionPipingB, backCrestRing, backCrestGem);

  // 左右雪瓷白巴洛克雕花铸铁卷草侧架、扶手与狮爪鎏金脚垫
  const footPadGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.040, 0.022),
    new THREE.Vector2(0.026, 0.044),
  ], 12));
  const buildFrame = (lx, withArm) => {
    const cradle = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.42, 0.24),
      new THREE.Vector3(lx, 0.425, 0.04),
      new THREE.Vector3(lx, 0.43, -0.22),
      new THREE.Vector3(lx, 0.64, -0.30),
      new THREE.Vector3(lx, 0.96, -0.365),
    ]);
    g.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cradle, 20, 0.020, 8, false)), whiteCastIronMat));
    if (!withArm) return;

    const frontLeg = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.022, 0.27),
      new THREE.Vector3(lx, 0.14, 0.21),
      new THREE.Vector3(lx, 0.30, 0.23),
      new THREE.Vector3(lx, 0.43, 0.20),
      new THREE.Vector3(lx, 0.62, 0.19),
    ]);
    const rearLeg = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.022, -0.29),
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
    const armScrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.47, 0.16),
      new THREE.Vector3(lx, 0.54, 0.02),
      new THREE.Vector3(lx, 0.50, -0.14),
      new THREE.Vector3(lx, 0.58, -0.20),
    ]);
    const footF = new THREE.Mesh(footPadGeo, goldRivetMat);
    footF.position.set(lx, 0, 0.27);
    const footB = new THREE.Mesh(footPadGeo, goldRivetMat);
    footB.position.set(lx, 0, -0.29);
    g.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(frontLeg, 16, 0.024, 8, false)), whiteCastIronMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(rearLeg, 14, 0.024, 8, false)), whiteCastIronMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 18, 0.021, 8, false)), whiteCastIronMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.015, 7, false)), whiteCastIronMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armScrollCurve, 12, 0.013, 6, false)), goldRivetMat),
      footF,
      footB
    );
    const rosette = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 10, 8)), goldRivetMat);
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

  // W2 3A：四足精准接地接触 AO + 椅底核心软影（严丝合缝锚定于石径顶面 y=0.04，彻底零浮空！）
  if (H && typeof H.createContactShadowDecal === 'function') {
    const footCoords = [
      [-0.76, 0.27], [-0.76, -0.29],
      [0.76, 0.27],  [0.76, -0.29],
    ];
    for (let fi = 0; fi < footCoords.length; fi++) {
      const [fx, fz] = footCoords[fi];
      const fAO = H.createContactShadowDecal(tracker, {
        w: 0.25,
        d: 0.25,
        opacity: 0.48,
        y: 0.003,
        color: 0x1a2c47,
        shape: 'oval',
      });
      fAO.position.set(fx, 0.003, fz);
      g.add(fAO);
    }
    const seatCoreAO = H.createContactShadowDecal(tracker, {
      w: 1.98,
      d: 0.78,
      opacity: 0.34,
      y: 0.0045,
      color: 0x203452,
      shape: 'oval',
    });
    g.add(seatCoreAO);
  }

  g.scale.setScalar(scale);
  return g;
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
    color: 0xcadcf2,
    map: worldTex.windowPanes(true),
    emissiveMap: worldTex.windowPanes(true),
    emissive: new THREE.Color(0xffd28c),
    emissiveIntensity: 0.05,
    roughness: 0.20,
    metalness: 0.08,
  }));
  const cWinDay = new THREE.Color(0xcadcf2);
  const cWinNight = new THREE.Color(0xfff5e4);

  // R8 P0-4：公爵府极简菱格铅条玻璃（stained_lancet_manor_minimal，清雅雪白+香槟金极简菱格，零花哨红粉明黄彩块）
  const manorMinimalGlassTex = typeof worldTex?.stainedGlass === 'function'
    ? worldTex.stainedGlass('manor_minimal')
    : worldTex.windowPanes(false);
  if (manorMinimalGlassTex) {
    manorMinimalGlassTex.wrapS = THREE.ClampToEdgeWrapping;
    manorMinimalGlassTex.wrapT = THREE.ClampToEdgeWrapping;
    manorMinimalGlassTex.repeat.set(1, 1);
    manorMinimalGlassTex.offset.set(0, 0);
  }
  const manorMinimalEmissiveTex = manorMinimalGlassTex?.userData?.emissiveMap || manorMinimalGlassTex || null;
  const manorMinimalWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    map: manorMinimalGlassTex,
    emissiveMap: manorMinimalEmissiveTex,
    normalMap: manorMinimalGlassTex?.userData?.normalMap || null,
    emissive: new THREE.Color(0xf6fbff),
    emissiveIntensity: 0.08,
    roughness: 0.16,
    metalness: 0.08,
  }));

  // R7 P2-2 + P1-2 + R8 P0-2：共享湿润黑腐殖土材质、手绘植物叶脉贴图与 3A 立体灌木共享资产包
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

  const curvedRoseLeafGeo = createCurvedRoseCompoundLeafGeo(THREE, tracker, H);
  const curvedRoseLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: leafVeinTex,
    vertexColors: true,
    roughness: 0.66,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(curvedRoseLeafMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xdff7b8,
      sssStrength: 0.34,
      cacheTag: 'garden_curved_rose_leaf_v1',
    });
  }
  const sharedSingleRoseGeo = createMultiPetalRoseGeo(THREE, tracker, false, H);
  const sharedSingleRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: 0x421422,
    emissiveIntensity: 0.06,
    roughness: 0.46,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(sharedSingleRoseMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xffe4ec,
      sssStrength: 0.34,
      cacheTag: 'garden_single_rose_v2',
    });
  }
  const sharedShrubCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x245836,
    roughness: 0.94,
    metalness: 0.0,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(sharedShrubCoreMat, {
      grazingFade: false,
      doubleSideSphericalNormal: false,
      sssColor: 0x9cd87e,
      sssStrength: 0.22,
      cacheTag: 'garden_shrub_core_sss',
    });
  }
  const sharedShrubAssets = {
    leafGeo: curvedRoseLeafGeo,
    leafMat: curvedRoseLeafMat,
    roseGeo: sharedSingleRoseGeo,
    roseMat: sharedSingleRoseMat,
    darkCoreMat: sharedShrubCoreMat,
    corePartGeo: tracker.geo(new THREE.SphereGeometry(0.18, 10, 8)),
  };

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
  lawnGround.position.set(0, 0.0, -5);
  lawnGround.receiveShadow = true;
  group.add(lawnGround);

  // W2 3A：真实粗砺手凿花园石径材质（6行错缝不等宽石板 + 深缝接触AO + 干态0.76-0.94白垩哑光 + 雨天有机湿润毛细边带，晴天0积水0塑料反光！）
  const flagstone = createPorcelainFlagstoneTextures(THREE, tracker);
  const roadRainUniforms = {
    uRainWet: { value: 0.0 },
    uTime: { value: 0.0 },
  };
  const roadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: flagstone.map,
    normalMap: flagstone.normalMap,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughnessMap: flagstone.roughnessMap,
    roughness: 1.0, // 挂接 0.76–0.94 干态粗糙度图时保持 1.0，杜绝双重相乘塑料感
    metalness: 0.02,
  }));
  roadMat.customProgramCacheKey = () => 'w3d_garden_flagstone_rain_v1';
  roadMat.onBeforeCompile = (shader) => {
    shader.uniforms.uRainWet = roadRainUniforms.uRainWet;
    shader.uniforms.uTime = roadRainUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRoadWorldPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoadWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform float uRainWet;
        uniform float uTime;
        varying vec3 vRoadWorldPos;
        float roadHash(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        float roadNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(roadHash(i), roadHash(i + vec2(1.0, 0.0)), u.x),
            mix(roadHash(i + vec2(0.0, 1.0)), roadHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        float gWetMask = 0.0;
        if (uRainWet > 0.005) {
          vec2 wp = vRoadWorldPos.xz;
          float n1 = roadNoise(wp * 0.42 + vec2(3.1, 1.7));
          float n2 = roadNoise(wp * 1.15 - vec2(5.4, 2.9));
          float orgField = n1 * 0.68 + n2 * 0.32;
          // 贴合南北石缘与 5 处有机水洼周边的物理毛细潮湿边带（晴天 uRainWet === 0 完全不生效）
          float curbCap = smoothstep(0.92, 0.05, min(abs(wp.y - 3.10), abs(wp.y + 2.15)));
          float p0 = 1.0 - smoothstep(0.65, 1.72, length((wp - vec2(3.35, 0.35)) * vec2(0.76, 1.45)));
          float p1 = 1.0 - smoothstep(0.65, 1.78, length((wp - vec2(-1.35, 0.72)) * vec2(0.74, 1.40)));
          float p2 = 1.0 - smoothstep(0.62, 1.68, length((wp - vec2(5.55, 1.15)) * vec2(0.80, 1.48)));
          float p3 = 1.0 - smoothstep(0.62, 1.70, length((wp - vec2(-5.25, 0.95)) * vec2(0.78, 1.44)));
          float p4 = 1.0 - smoothstep(0.64, 1.74, length((wp - vec2(-9.65, 0.45)) * vec2(0.75, 1.42)));
          float puddleRim = max(max(p0, p1), max(max(p2, p3), p4));
          gWetMask = clamp((0.36 + 0.46 * orgField + 0.42 * curbCap + 0.58 * puddleRim) * uRainWet, 0.0, 1.0);
          diffuseColor.rgb *= mix(1.0, 0.66, gWetMask * 0.82);
        }
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        #include <roughnessmap_fragment>
        if (uRainWet > 0.005) {
          roughnessFactor = mix(roughnessFactor, 0.17, clamp(gWetMask * 0.90, 0.0, 0.90));
        }
        `
      );
  };
  updatables.push((dt, el, env) => {
    const rain = (env && typeof env.rainIntensity === 'number') ? env.rainIntensity : 0;
    const targetWet = rain > 0.03 ? Math.min(1.0, (rain - 0.03) / 0.42) : 0.0;
    roadRainUniforms.uRainWet.value += (targetWet - roadRainUniforms.uRainWet.value) * Math.min(1, dt * 4.5);
    if (targetWet === 0 && roadRainUniforms.uRainWet.value < 0.005) roadRainUniforms.uRainWet.value = 0.0;
    roadRainUniforms.uTime.value = el;
  });

  const mainPath = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(47.2, 0.12, 5.42)), roadMat);
  mainPath.position.set(0, -0.02, 0.51);
  mainPath.receiveShadow = true;
  group.add(mainPath);

  // 显式托管雨天专属 wetGroundOverlay（严贴主石径范围，晴天 100% 关闭保持干爽 0 积水，雨天渐显有机湿润水膜、砖缝湿暗与灯影微涟漪！）
  if (typeof H.createWetGroundSheenOverlay === 'function') {
    const rainWetOverlay = H.createWetGroundSheenOverlay(tracker, {
      width: 46.8,
      depth: 5.36,
      y: 0.0435,
      centerX: 0,
      centerZ: 0.51,
      alwaysWet: false,
      baseWetness: 0.0,
      brickScale: 1.55,
      lampPositions: [-8.35, -4.32, 0.0, 5.62, 12.25, 14.6],
      lampColor: 0xffc66e,
      opacity: 0.86,
      seed: 29,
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
        if (rain <= 0.03) {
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

  // 中央雪瓷星芒拼花圆台（64 段高细分丝滑圆缘 + 辐射石缝法线与颗粒粗糙度）
  const plazaMedallionTex = createPlazaMedallionTex(THREE, tracker);
  const plazaDisc = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(4.52, 4.72, 0.09, 64)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fbff,
      map: plazaMedallionTex,
      normalMap: plazaMedallionTex?.userData?.normalMap || worldTex?.normals?.marble || null,
      normalScale: new THREE.Vector2(0.44, 0.44),
      roughnessMap: plazaMedallionTex?.userData?.roughnessMap || worldTex?.roughness?.marble || null,
      roughness: 0.72,
      metalness: 0.05,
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

  // 前景 3 处椭圆花坛参数（R8 P0-2：1 号后移收敛至 cz=4.14, rx=2.95, rz=0.66，彻底退出最底缘近镜头模糊带，严格对齐 near.js 雪瓷缘石）
  const foregroundRimSpecs = [
    { cx: 1.95,  cz: 4.14, rx: 2.95, rz: 0.66 },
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
    // 5. 紫藤花架与旧痕刻石基座（R9：后移至 x=-10.35, z=-6.05 彻底远离餐厅门与礼拜堂蓝幡）
    if (x > -12.05 - pad * 0.5 && x < -8.65 + pad * 0.5 && z > -7.55 - pad * 0.5 && z < -4.55 + pad * 0.5) return true;
    // 6. 左右府门石阶与迎宾石坪
    if ((x < -19.8 || x > 19.8) && z > -3.2 - pad && z < 3.4 + pad) return true;
    // 7. 左下角半月形雪瓷白石台面（R8 P0-2：收径至 r=1.56, cz=3.48 退离最底缘近镜头模糊带！）
    if (z > 3.05 - pad * 0.5 && Math.hypot(x + 3.65, z - 3.48) < 1.84 + pad) return true;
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
    // 10b. 4 盏庭院石灯基座排草区（避免野草捅穿八角雪瓷石座）
    const pedLampClear = [[-5.15, -2.76], [5.45, -2.78], [-10.65, -3.25], [12.35, -3.55]];
    for (let i = 0; i < pedLampClear.length; i++) {
      if (Math.hypot(x - pedLampClear[i][0], z - pedLampClear[i][1]) < 0.56 + pad * 0.35) return true;
    }
    return false;
  }

  // R8 P0-2：柔和弧形弯曲多段丝带草海（5 段弧弯圆梢丝带叶 + 平滑深绿底部 AO 渐变 + Gerstner 风浪，彻底替代直挺尖刺三角片草海，并收敛前端至 z<=4.85 避开近镜头模糊底缘！）
  const meadow = createSilkyRibbonMeadow(THREE, tracker, {
    minX: -22.5,
    maxX: 22.5,
    minZ: -8.6,
    maxZ: 4.85,
    count: 680,
    grassColor: 0x569c46,
    flowerColors: [0xfefce8, 0xa5c8ff, 0xfff5f5, 0xc7d2fe, 0xfde68a],
    excludePath: (x, z) => isNearStonePath(x, z, 0.24, true),
    seed: 48271,
  });
  group.add(meadow.group);
  updatables.push((dt, el, env) => meadow.update(el, env));

  // R8 P0-2：英雄前景/中景高密度丝带草海（严格聚焦 x∈[-11,11], z∈[-7.5,4.78] 可见绿草区，避开全部石道/缘石/贴镜头底缘）
  const heroMeadow = createSilkyRibbonMeadow(THREE, tracker, {
    minX: -11.0,
    maxX: 11.0,
    minZ: -7.5,
    maxZ: 4.78,
    count: 420,
    grassColor: 0x5ca44b,
    flowerColors: [0xfefce8, 0xa5c8ff, 0xfff5f5, 0xc7d2fe, 0xfde68a],
    excludePath: (x, z) => isNearStonePath(x, z, 0.22, true),
    seed: 73913,
  });
  group.add(heroMeadow.group);
  updatables.push((dt, el, env) => heroMeadow.update(el, env));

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
    // 半弧三级雪瓷石阶（正对门洞朝 +Z 展开 + 门坎承托平台补齐壁面衔接）
    const stepThreshold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.62, 0.42, 0.26)), porcelainMat);
    stepThreshold.position.set(0, 0.21, 0.13);
    stepThreshold.receiveShadow = true;
    hallwayPortico.add(stepThreshold);
    for (let i = 0; i < 3; i++) {
      const step = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(2.35 - i * 0.28, 2.45 - i * 0.28, 0.14, 24, 1, false, -Math.PI * 0.5, Math.PI)),
        porcelainMat
      );
      step.position.set(0, 0.07 + i * 0.14, 0.2);
      step.receiveShadow = true;
      hallwayPortico.add(step);
    }
    // 维斯特利亚皇家蓝鎏金边迎宾长毯（严格按三级半圆石阶贴面下折，顶毯严守 z<=1.75m 彻底消除悬挑跳板！）
    const carpetSegments = [
      // 顶阶踏面 (y_top=0.42, z∈[0.10, 1.75] 严落半圆顶阶内)
      { y: 0.432, z: 0.925, h: 0.024, d: 1.65, bh: 0.018, bd: 1.69, by: 0.429 },
      // 顶阶->中阶立面 (z=1.755)
      { y: 0.360, z: 1.755, h: 0.160, d: 0.024, bh: 0.162, bd: 0.018, by: 0.360 },
      // 中阶踏面 (y_top=0.28, z∈[1.75, 2.06] 严落半圆中阶内)
      { y: 0.292, z: 1.905, h: 0.024, d: 0.31, bh: 0.018, bd: 0.35, by: 0.289 },
      // 中阶->底阶立面 (z=2.065)
      { y: 0.220, z: 2.065, h: 0.160, d: 0.024, bh: 0.162, bd: 0.018, by: 0.220 },
      // 底阶踏面 (y_top=0.14, z∈[2.06, 2.36] 严落半圆底阶内)
      { y: 0.152, z: 2.210, h: 0.024, d: 0.30, bh: 0.018, bd: 0.34, by: 0.149 },
      // 底阶->地坪立面 (z=2.365)
      { y: 0.095, z: 2.365, h: 0.125, d: 0.024, bh: 0.127, bd: 0.018, by: 0.095 },
      // 石阶前迎宾延展毯 (平铺于地坪 y=0.04 之上)
      { y: 0.052, z: 2.550, h: 0.022, d: 0.37, bh: 0.016, bd: 0.41, by: 0.049 },
    ];
    carpetSegments.forEach((seg) => {
      const carpetBorder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, seg.bh, seg.bd)), goldMat);
      carpetBorder.position.set(0, seg.by, seg.z);
      const welcomeCarpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, seg.h, seg.d)), royalBlueMat);
      welcomeCarpet.position.set(0, seg.y, seg.z);
      welcomeCarpet.receiveShadow = true;
      hallwayPortico.add(carpetBorder, welcomeCarpet);
    });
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
      // R8 P1：清晨模式大幅收敛主楼窗暖黄自发光与亮黄漫反射，黄昏/入夜再柔和升温亮起暖灯
      const dusk = env.duskFactor || 0;
      const night = env.nightFactor || 0;
      const nightWarm = Math.max(dusk * 0.72, night);
      warmGlassMat.color.copy(cWinDay).lerp(cWinNight, nightWarm);
      warmGlassMat.emissiveIntensity = 0.04 + dusk * 0.24 + night * 0.42;
      manorMinimalWinMat.emissiveIntensity = 0.08 + dusk * 0.12 + night * 0.24;
      parlorGlow.intensity = 0.22 + dusk * 0.80 + night * 1.30;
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
    const frameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.20, 0.30)), porcelainMat);
    frameTop.position.set(0, 3.84, 0.12);
    diningDoor.add(dRecess, dMullV, dMullH);
    // 铁艺支撑玻璃倾斜雨檐 + 垂挂常春藤（门楣与斜撑上抬外扩至 ±1.36，彻底避开 facadeArches[2] 拱券与柱身！）
    const awningGlass = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.76, 0.06, 1.15)),
      tracker.mat(new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.62,
      }))
    );
    awningGlass.position.set(0, 4.00, 0.66);
    awningGlass.rotation.x = 0.26;
    const awningRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.84, 0.09, 0.08)), ironMat);
    awningRim.position.set(0, 3.85, 1.22);
    [-1.36, 1.36].forEach((bx) => {
      const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.95, 0.08)), ironMat);
      brace.position.set(bx, 3.52, 0.64);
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
    hangingIvyPivot.position.set(0, 3.85, 1.23);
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
    // 沿左右铁艺斜撑攀爬的 2 条附壁常春藤侧枝（同步外移至 ±1.36 避开 facadeArches[2] 柱身）
    [-1.36, 1.36].forEach((bx, bi) => {
      const sideCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 3.86, 1.16),
        new THREE.Vector3(bx + (bi === 0 ? -0.05 : 0.05), 3.48, 0.76),
        new THREE.Vector3(bx, 3.04, 0.34),
        new THREE.Vector3(bx + (bi === 0 ? 0.05 : -0.05), 2.62, 0.16),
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
    // R8 P0-4：修正西翼礼拜堂侧廊门彩窗为家族私堂霜雪百合级 family_chapel（告别大教堂紫粉彩块），严控自发光与体积光防烧白
    const gothicWin = H.createGothicWindow(tracker, {
      width: 1.85,
      height: 4.1,
      theme: 'family_chapel',
      shaft: true,
      shaftAngleX: 0.46,
      shaftAngleZ: 0.16,
      frameColor: 0xe6eef8,
    });
    gothicWin.group.position.set(0, 5.2, -0.30);
    if (gothicWin.glassMat) {
      gothicWin.glassMat.emissiveIntensity = 0.24;
    }
    if (gothicWin.shaft && gothicWin.shaft.mesh && gothicWin.shaft.mesh.material) {
      const sm = gothicWin.shaft.mesh.material;
      if (sm.uniforms && sm.uniforms.uOpacity) sm.uniforms.uOpacity.value = 0.055;
      else if (typeof sm.opacity === 'number') sm.opacity = 0.055;
    }
    chapelPortal.add(gothicWin.group);
    updatables.push((dt, el, env) => {
      gothicWin.update(el, env);
      // 严格钳制彩窗自发光上限与体积光强度，杜绝 Bloom 炸白糊成一片
      if (gothicWin.glassMat) {
        gothicWin.glassMat.emissiveIntensity = Math.min(0.36, 0.20 + (env.duskFactor || 0) * 0.08 + (env.nightFactor || 0) * 0.14);
      }
      if (gothicWin.shaft && gothicWin.shaft.mesh && gothicWin.shaft.mesh.material) {
        const sm = gothicWin.shaft.mesh.material;
        if (sm.uniforms && sm.uniforms.uOpacity) {
          sm.uniforms.uOpacity.value = Math.min(0.065, sm.uniforms.uOpacity.value * 0.26);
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
    const chapSaucerGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.24, 0.026, 18));
    const chapSoilGeo = tracker.geo(new THREE.CylinderGeometry(0.20, 0.18, 0.04, 14));
    [-1.62, 1.62].forEach((px, pIdx) => {
      const saucer = new THREE.Mesh(chapSaucerGeo, stoneTrimMat);
      saucer.position.set(px, 0.013, 0.52);
      saucer.receiveShadow = true;
      const pot = new THREE.Mesh(chapPotGeo, porcelainMat);
      pot.position.set(px, 0.018, 0.52);
      const soilCap = new THREE.Mesh(chapSoilGeo, gardenSoilMat);
      soilCap.position.set(px, 0.538, 0.52);
      chapelPortal.add(saucer, pot, soilCap);

      if (typeof H.createContactShadowDecal === 'function') {
        const potCoreAO = H.createContactShadowDecal(tracker, {
          w: 0.56,
          d: 0.56,
          opacity: 0.48,
          y: 0.010,
          color: 0x1c2f4a,
          shape: 'oval',
        });
        potCoreAO.position.set(px, 0.010, 0.52);
        const potSoftAO = H.createContactShadowDecal(tracker, {
          w: 0.86,
          d: 0.86,
          opacity: 0.28,
          y: 0.008,
          color: 0x243859,
          shape: 'oval',
        });
        potSoftAO.position.set(px, 0.008, 0.52);
        chapelPortal.add(potSoftAO, potCoreAO);
      }

      const chapBush = buildLushLeafyShrub(THREE, tracker, sharedShrubAssets, {
        width: 0.60,
        height: 0.54,
        depth: 0.60,
        leafCount: 74,
        blossomCount: 10,
        blossomColors: [0xfff8f4, 0xd4ecff, 0xf6bfd0],
        seed: 72815 + pIdx * 19,
        swayAmp: 0.016,
      });
      chapBush.position.set(px, 0.528, 0.52);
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

  // 出口 5：右偏后开阔石拱门洞 + 蓝银练武旗帜（双侧护墩外移至 ±3.08 与 near.js facadeArches[3] / bannerSpecs[2..3] 彻底避让零穿模！）
  const trainingArch = new THREE.Group();
  trainingArch.position.set(15.6, 0, -3.7);
  {
    [-3.08, 3.08].forEach((px, idx) => {
      const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 4.4, 1.05)), porcelainMat);
      pier.position.set(px, 2.2, 0);
      pier.castShadow = true;
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.00, 0.28, 1.18)), stoneTrimMat);
      cap.position.set(px, 4.52, 0);
      trainingArch.add(pier, cap);

      // 朝向练武砂场内侧悬挂维斯特利亚蓝银练武旗帜（与正面 near.js 垂旗前后呼应零重叠）
      const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 1.12, 8)), ironMat);
      pole.rotation.z = Math.PI * 0.5;
      pole.position.set(px, 4.12, -0.58);
      const bGeo = tracker.geo(new THREE.PlaneGeometry(0.80, 1.56, 4, 8));
      const bMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: bannerTex, side: THREE.DoubleSide, roughness: 0.55,
      }));
      const flag = new THREE.Mesh(bGeo, bMat);
      flag.position.set(px, 3.26, -0.59);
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
  const FOUNTAIN_X = 0;
  const FOUNTAIN_Z = -4.2;
  // 水面高程 0.666m + 克制 Gerstner 波幅 0.10（峰值 <= 0.670m），严格低于 props.js 28 片漂浮玫瑰花瓣（y=0.678±0.012）绝不沉水穿模
  const FOUNTAIN_WATER_Y = 0.666;
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(FOUNTAIN_X, 0, FOUNTAIN_Z);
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

  // 喷泉下池专属湿岸材质（全部独立克隆并纳入 tracker.mat 管理，严禁污染花园其余干石构件！）
  const fountainSillWetMat = tracker.mat(stoneTrimMat.clone());
  const fountainBasinInnerWetMat = tracker.mat(porcelainMat.clone());
  const fountainPedestalWetMat = tracker.mat(porcelainMat.clone());
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(fountainSillWetMat, {
      waterY: FOUNTAIN_WATER_Y,
      below: 0.12,
      above: 0.12,
      darken: 0.74,
      wetRoughness: 0.17,
      mossColor: 0x306070,
      mossStrength: 0.06,
      noiseAmp: 0.018,
      noiseFreq: 2.2,
      cacheTag: 'garden_fountain_sill',
    });
    H.applyWetShoreShader(fountainBasinInnerWetMat, {
      waterY: FOUNTAIN_WATER_Y,
      below: 0.38,
      above: 0.14,
      darken: 0.54,
      wetRoughness: 0.14,
      mossColor: 0x2a5868,
      mossStrength: 0.11,
      noiseAmp: 0.024,
      noiseFreq: 1.9,
      cacheTag: 'garden_fountain_inner',
    });
    H.applyWetShoreShader(fountainPedestalWetMat, {
      waterY: FOUNTAIN_WATER_Y,
      below: 0.42,
      above: 0.22,
      darken: 0.56,
      wetRoughness: 0.13,
      mossColor: 0x2c5c6e,
      mossStrength: 0.08,
      noiseAmp: 0.022,
      noiseFreq: 2.4,
      cacheTag: 'garden_fountain_pedestal',
    });
  }

  // 连续八角 LatheGeometry 曲线大理石压缘（下承托线脚 y=0.72..0.81 挂接湿岸水雾光泽 + 雕花石栏杆顶扶手反曲线脚 y=1.11..1.21）
  const octSillPts = [
    new THREE.Vector2(3.52, 0.72),
    new THREE.Vector2(3.82, 0.72),
    new THREE.Vector2(3.90, 0.76),
    new THREE.Vector2(3.86, 0.81),
    new THREE.Vector2(3.52, 0.81),
    new THREE.Vector2(3.52, 0.72),
  ];
  const octSillMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(octSillPts, 8)), fountainSillWetMat);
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

  // 八角下池内石壁专属衬壁（自顶向下剖面确保法线朝向池心，内距 3.205m 与外围石壁内面 3.25m 零 Z-fighting，全面挂接 H.applyWetShoreShader）
  const basinInnerWallPts = [
    new THREE.Vector2(3.52, 0.722),
    new THREE.Vector2(3.48, 0.722),
    new THREE.Vector2(3.47, 0.69),
    new THREE.Vector2(3.46, 0.33),
    new THREE.Vector2(3.38, 0.285),
  ];
  const basinInnerWall = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry(basinInnerWallPts, 8)),
    fountainBasinInnerWetMat
  );
  basinInnerWall.receiveShadow = true;
  fountainGroup.add(basinInnerWall);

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
    // 实心防水八角石壁 (y=0.22..0.76，高于水面 0.666 严丝合缝)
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

  // 澄澈釉蓝雪瓷池底衬板（R8 P1：64 段平滑圆缘！与 3A 水面引擎浅岸羽化无缝融合）
  const basinFloor = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(3.40, 64)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x58a8d4,
      roughness: 0.34,
      metalness: 0.05,
    }))
  );
  basinFloor.rotation.x = -Math.PI * 0.5;
  basinFloor.position.y = 0.29;
  fountainGroup.add(basinFloor);

  // 新版 3A 水面引擎主喷泉池（Gerstner + 双法线 + Beer-Lambert 雪瓷蓝金马赛克池底 + RGB 焦散 + 中柱障碍物 AO/泡沫 + 8 处水弧落点周期 triggerWave）
  const fountainWater = H.createWaterPlane(tracker, {
    shape: 'circle',
    radius: 3.38,
    preset: 'fountain',
    bedStyle: 'mosaic',
    maxDepth: 0.72,
    waveAmp: 0.10,
    flowDir: [0.35, 0.94],
    flowSpeed: 0.40,
    obstacles: [
      // 世界坐标精准对齐 fountainGroup @ (0, 0, -4.2)，半径 0.82 吻合中心立柱水面处截面 r=0.823（原 0.55 会埋入实心石柱内）
      { x: FOUNTAIN_X, z: FOUNTAIN_Z, r: 0.82, kind: 0 },
    ],
    lanterns: [
      { x: FOUNTAIN_X, y: 4.35, z: FOUNTAIN_Z, color: 0x7dd3fc, intensity: 0.12 },
      { x: 8.6, y: 4.45, z: -4.4, color: 0xffcf82, intensity: 0.10 },
      { x: 4.82, y: 2.68, z: 2.48, color: 0xffd27d, intensity: 0.08 },
      { x: -3.72, y: 2.68, z: 2.42, color: 0xffd27d, intensity: 0.08 },
    ],
  });
  fountainWater.mesh.position.set(0, FOUNTAIN_WATER_Y, 0);
  fountainWater.mesh.renderOrder = 2;
  fountainGroup.add(fountainWater.mesh);

  // 中心 LatheGeometry 巴洛克曲线大理石立柱（R8 P1：64 段平滑圆弧 + 专属湿岸水际渐变）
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
  const pedestalCore = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedLathePts, 64)), fountainPedestalWetMat);
  pedestalCore.castShadow = true;
  pedestalCore.receiveShadow = true;
  fountainGroup.add(pedestalCore);

  // 立柱淡金装饰束环与垂直雕花棱筋（R8 P1：64 段消除折角）
  [0.84, 1.46, 2.52, 3.42].forEach((ry, idx) => {
    const rads = [0.56, 0.47, 0.37, 0.30];
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rads[idx], 0.028, 12, 64)), goldMat);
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

  // 三层 LatheGeometry 雕花贝壳压沿溢水盘 + 新版 3A 水面引擎清澈微涟漪水盘 + 淡金双线勾边 + 弧面莲瓣浮雕
  const scallopPetalGeo = createFountainScallopPetalGeo(THREE, tracker, 0.34, 0.40, 0.095);
  const bowlTiers = [
    { y: 1.65, rTop: 1.76, rBot: 0.64, h: 0.42, petals: 16, petalSc: 1.14, colR: 0.48, dropR: 1.44, waveAmp: 0.08, wavePeriod: 0.62 },
    { y: 2.68, rTop: 1.22, rBot: 0.46, h: 0.34, petals: 14, petalSc: 0.88, colR: 0.35, dropR: 0.98, waveAmp: 0.06, wavePeriod: 0.68 },
    { y: 3.55, rTop: 0.72, rBot: 0.28, h: 0.26, petals: 10, petalSc: 0.66, colR: 0.23, dropR: 0.50, waveAmp: 0.05, wavePeriod: 0.74 },
  ];
  const bowlWaters = [];
  bowlTiers.forEach((t, tierIdx) => {
    const bowlWaterY = t.y + t.h * 0.35;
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
    const bowlWetMat = tracker.mat(porcelainMat.clone());
    if (typeof H.applyWetShoreShader === 'function') {
      H.applyWetShoreShader(bowlWetMat, {
        waterY: bowlWaterY,
        below: t.h * 0.60,
        above: 0.065,
        darken: 0.72,
        wetRoughness: 0.12,
        mossColor: 0x2e6478,
        mossStrength: 0.04,
        noiseAmp: 0.012,
        noiseFreq: 3.0,
        cacheTag: `garden_fountain_bowl_${tierIdx}`,
      });
    }
    // R8 P1：喷泉三层圆形碟盘、盘内水面与香槟金外环全部细分 >= 64（72/64），彻底消除多边形折角！
    const bowl = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bPts, 72)), bowlWetMat);
    bowl.position.y = t.y;
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    // 新版 3A 清澈微涟漪碗水盘（preset:'fountain', bedStyle:'mosaic', maxDepth:0.25）
    const bWater = H.createWaterPlane(tracker, {
      shape: 'circle',
      radius: t.rTop * 0.89,
      preset: 'fountain',
      bedStyle: 'mosaic',
      maxDepth: 0.25,
      waveAmp: t.waveAmp,
      flowDir: [Math.cos(tierIdx * 1.15), Math.sin(tierIdx * 1.15)],
      flowSpeed: 0.36 + tierIdx * 0.05,
      obstacles: [
        { x: FOUNTAIN_X, z: FOUNTAIN_Z, r: t.colR, kind: 0 },
      ],
    });
    bWater.mesh.position.set(0, bowlWaterY, 0);
    bWater.mesh.renderOrder = 2;
    const dropPts = [];
    for (let k = 0; k < 8; k++) {
      const idx = (k * 3) % 8;
      const da = (idx / 8) * Math.PI * 2;
      dropPts.push({
        x: FOUNTAIN_X + Math.cos(da) * t.dropR,
        z: FOUNTAIN_Z + Math.sin(da) * t.dropR,
      });
    }
    bowlWaters.push({
      water: bWater,
      dropPts,
      dropIdx: (tierIdx * 2) % 8,
      timer: t.wavePeriod * (0.35 + tierIdx * 0.22),
      wavePeriod: t.wavePeriod,
    });
    // 上下双道香槟淡金压沿滚边线脚
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(t.rTop * 1.05, 0.040 - tierIdx * 0.006, 12, 72)), goldMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = t.y + t.h * 0.46;
    const subMold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(t.rTop * 0.96, 0.024 - tierIdx * 0.003, 10, 72)), stoneTrimMat);
    subMold.rotation.x = Math.PI * 0.5;
    subMold.position.y = t.y + t.h * 0.14;
    fountainGroup.add(bowl, bWater.mesh, rim, subMold);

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

  // 预计算主池 8 处水弧落点 (r=2.38，世界坐标对齐 fountainGroup @ (0, 0, -4.2)) 与零 GC 帧更新状态
  const fountainMainDropPts = [];
  for (let k = 0; k < 8; k++) {
    const idx = (k * 3) % 8;
    const da = (idx / 8) * Math.PI * 2;
    fountainMainDropPts.push({
      x: FOUNTAIN_X + Math.cos(da) * 2.38,
      z: FOUNTAIN_Z + Math.sin(da) * 2.38,
    });
  }
  const fountainWaterEnv = {
    sunFactor: 1.0,
    duskFactor: 0.0,
    nightFactor: 0.0,
    rainIntensity: 0.0,
    windStrength: 0.22,
    sunDir: new THREE.Vector3(-0.35, 0.58, -0.73).normalize(),
  };
  const fountainWaveState = {
    seeded: false,
    lastElapsed: -1,
    mainTimer: 0.22,
    mainIdx: 0,
  };
  function triggerFountainBurstWaves(strength = 1.35) {
    const pA = fountainMainDropPts[0];
    const pB = fountainMainDropPts[4];
    if (typeof fountainWater.triggerWave === 'function') {
      fountainWater.triggerWave(pA.x, pA.z, { strength });
      fountainWater.triggerWave(pB.x, pB.z, { strength });
    }
    for (let i = 0; i < bowlWaters.length; i++) {
      const bw = bowlWaters[i];
      const bpt = bw.dropPts[bw.dropIdx];
      if (typeof bw.water.triggerWave === 'function') {
        bw.water.triggerWave(bpt.x, bpt.z, { strength: strength * 0.72 });
      }
    }
  }
  // 立即更新喷泉世界矩阵，确保首帧触发 fountainWater.triggerRipple(0.5, 0.5) 精准映射到世界 (0, -4.2)
  fountainGroup.updateMatrixWorld(true);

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
      ], 48)),
      porcelainMat
    );
    const nozzleGoldCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.018, 10, 48)), goldMat);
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
    // 底盘 → 主池优雅长水弧（落点精准命中 r=2.38 周期 triggerWave 涟漪中心！）
    const lowerCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ca * 1.68, 1.76, sa * 1.68),
      new THREE.Vector3(ca * 2.18, 2.02, sa * 2.18),
      new THREE.Vector3(ca * 2.38, FOUNTAIN_WATER_Y, sa * 2.38)
    );
    const crownMesh = new THREE.Mesh(createTaperedWaterArcGeo(THREE, tracker, crownArc, 0.011, 0.018, 0.024, 14, 6), fountainStreamMat);
    const upperMesh = new THREE.Mesh(createTaperedWaterArcGeo(THREE, tracker, upperCurve, 0.014, 0.022, 0.028, 14, 6), fountainStreamMat);
    const midMesh = new THREE.Mesh(createTaperedWaterArcGeo(THREE, tracker, midCurve, 0.016, 0.025, 0.032, 14, 6), fountainStreamMat);
    const lowerMesh = new THREE.Mesh(createTaperedWaterArcGeo(THREE, tracker, lowerCurve, 0.018, 0.028, 0.036, 16, 6), fountainStreamMat);
    crownMesh.renderOrder = 3;
    upperMesh.renderOrder = 3;
    midMesh.renderOrder = 3;
    lowerMesh.renderOrder = 3;
    fountainGroup.add(crownMesh, upperMesh, midMesh, lowerMesh);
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
  mistPoints.renderOrder = 3;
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
      // R8 P0-2：彻底替换光秃塑料球灌木，改用缩容深绿暗核心 + 78 枚三层立体弧弯复叶 + 白/粉/淡蓝立体花簇！
      const urnBush = buildLushLeafyShrub(THREE, tracker, sharedShrubAssets, {
        width: 0.80,
        height: 0.74,
        depth: 0.80,
        leafCount: 78,
        blossomCount: 12,
        blossomColors: [0xfff6f2, 0xf7b2c4, 0xd4ecff, 0xffe6ee],
        seed: bushSeed,
        swayAmp: 0.018,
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

  // 左下角高精度 64 段倒角半月形雪瓷白石台面（R8 P0-2：进一步收敛半径至 1.56m、cz=3.48，远离最底缘贴镜头发糊带！）
  const frontBellBed = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.01, 0.00),
      new THREE.Vector2(1.56, 0.00),
      new THREE.Vector2(1.52, 0.08),
      new THREE.Vector2(1.48, 0.12),
      new THREE.Vector2(1.45, 0.21),
      new THREE.Vector2(1.38, 0.25),
      new THREE.Vector2(0.01, 0.25),
    ], 64, -Math.PI * 0.5, Math.PI)),
    porcelainMat
  );
  frontBellBed.name = 'frontBellBed';
  frontBellBed.position.set(-3.65, 0.0, 3.48);
  frontBellBed.receiveShadow = true;
  const frontBellTrim = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.01, 0.25),
      new THREE.Vector2(1.32, 0.25),
      new THREE.Vector2(1.28, 0.285),
      new THREE.Vector2(0.01, 0.285),
    ], 64, -Math.PI * 0.5, Math.PI)),
    stoneTrimMat
  );
  frontBellTrim.position.set(-3.65, 0.0, 3.48);
  frontBellTrim.receiveShadow = true;
  const frontBellGold = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(1.31, 0.015, 8, 64, Math.PI)),
    goldMat
  );
  frontBellGold.name = 'frontBellGold';
  frontBellGold.rotation.set(Math.PI * 0.5, 0, 0);
  frontBellGold.position.set(-3.65, 0.275, 3.48);
  group.add(frontBellBed, frontBellTrim, frontBellGold);

  // 前景 3 处绿色草坪专属湿润黑腐殖土花坛（R8 P0-2：1 号花坛同步后移收敛至 cz=4.14, rx=2.86, rz=0.58，告别最底缘近镜头模糊）
  const foregroundSoilBeds = [
    { cx: 1.95,  cz: 4.14, rx: 2.86, rz: 0.58 },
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

  // 严格内缩至白石缘石内壁（R8 P0-2：同步 1 号花坛后移收敛至 cz=4.14, rz=0.66）
  const bellSoilBeds = [
    { cx: 1.95,  cz: 4.14, rx: 2.32, rz: 0.30, y: 0.025, n: 44, checkStone: false },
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
    { cx: 1.95,  cz: 4.14,  rx: 2.22, rz: 0.26, y: 0.025, n: 24, checkStone: false },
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

  // R8 P0-2：低矮柔绿立体 3D 弧弯复叶灌木丛底垫（同步 1 号花坛后移至 cz=4.14，告别交叉纸片与棱球内核！）
  [
    { cx: 1.95,  cz: 4.14, rx: 2.44, rz: 0.42, y: 0.025, n: 56, rimN: 34, rimRx: 2.60, rimRz: 0.50 },
    { cx: 10.7,  cz: 4.15, rx: 1.12, rz: 0.30, y: 0.025, n: 20, rimN: 16, rimRx: 1.28, rimRz: 0.42 },
    { cx: -12.6, cz: 4.12, rx: 1.78, rz: 0.28, y: 0.025, n: 26, rimN: 20, rimRx: 2.02, rimRz: 0.44 },
    { cx: -5.65, cz: -7.85, rx: 0.72, rz: 0.72, y: 0.16, n: 24, rimN: 14, rimRx: 0.80, rimRz: 0.80 },
    { cx: 5.65,  cz: -7.85, rx: 0.72, rz: 0.72, y: 0.16, n: 24, rimN: 14, rimRx: 0.80, rimRz: 0.80 },
  ].forEach((bed) => {
    sampleEllipticalSoilBed(bed.cx, bed.cz, bed.rx, bed.rz, bed.y, bed.n, false, (fx, fy, fz) => {
      const baseSc = 0.92 + rng() * 0.42;
      lowShrubEntries.push(
        { x: fx + (rng() - 0.5) * 0.08, y: fy + 0.05, z: fz + (rng() - 0.5) * 0.08, sc: baseSc * 1.18, rotY: rng() * Math.PI * 2, rx: 0.52 + (rng() - 0.5) * 0.35, rz: (rng() - 0.5) * 0.38, shade: 0.16 },
        { x: fx + (rng() - 0.5) * 0.07, y: fy + 0.10, z: fz + (rng() - 0.5) * 0.07, sc: baseSc * 1.02, rotY: rng() * Math.PI * 2, rx: 0.36 + (rng() - 0.5) * 0.38, rz: (rng() - 0.5) * 0.40, shade: 0.56 },
        { x: fx + (rng() - 0.5) * 0.06, y: fy + 0.15, z: fz + (rng() - 0.5) * 0.06, sc: baseSc * 0.86, rotY: rng() * Math.PI * 2, rx: 0.22 + (rng() - 0.5) * 0.36, rz: (rng() - 0.5) * 0.38, shade: 0.94 }
      );
    });
    for (let k = 0; k < bed.rimN; k++) {
      const a = (k / bed.rimN) * Math.PI * 2 + (rng() - 0.5) * 0.14;
      const rJit = 0.88 + rng() * 0.12;
      const rxP = bed.cx + Math.cos(a) * bed.rimRx * rJit;
      const rzP = bed.cz + Math.sin(a) * bed.rimRz * rJit;
      const scRim = 0.96 + rng() * 0.34;
      lowShrubEntries.push(
        { x: rxP, y: bed.y + 0.04, z: rzP, sc: scRim * 1.10, rotY: Math.atan2(Math.cos(a), Math.sin(a)), rx: 0.68 + (rng() - 0.5) * 0.24, rz: (rng() - 0.5) * 0.28, shade: 0.34 },
        { x: rxP, y: bed.y + 0.09, z: rzP, sc: scRim * 0.88, rotY: a + rng(), rx: 0.42 + (rng() - 0.5) * 0.30, rz: (rng() - 0.5) * 0.30, shade: 0.72 }
      );
    }
  });
  const lowShrubInst = new THREE.InstancedMesh(curvedRoseLeafGeo, curvedRoseLeafMat, Math.max(1, lowShrubEntries.length));
  const lsDummy = new THREE.Object3D();
  const lsCol = new THREE.Color();
  const shrubColLow = new THREE.Color(0x22522f);
  const shrubColMid = new THREE.Color(0x458b46);
  const shrubColTop = new THREE.Color(0x82c064);
  lowShrubEntries.forEach((ls, idx) => {
    lsDummy.position.set(ls.x, ls.y, ls.z);
    lsDummy.rotation.set(ls.rx, ls.rotY, ls.rz);
    lsDummy.scale.set(ls.sc * 1.16, ls.sc * 0.96, ls.sc * 1.12);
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

  // R8 P0-2 + W2 UV 补齐：纯立体 3D 弯曲玫瑰叶簇花座（保留完整叶脉 UV，彻底避免采样贴图黑角！）
  const roseFoliageGeo = (() => {
    const positions = [];
    const normals = [];
    const uvs = [];
    const colors = [];
    const indices = [];
    const srcPos = curvedRoseLeafGeo.attributes.position;
    const srcNorm = curvedRoseLeafGeo.attributes.normal;
    const srcUv = curvedRoseLeafGeo.attributes.uv;
    const srcCol = curvedRoseLeafGeo.attributes.color;
    const srcIdx = curvedRoseLeafGeo.index ? curvedRoseLeafGeo.index.array : null;
    const tv = new THREE.Vector3();
    const tn = new THREE.Vector3();
    const m4 = new THREE.Matrix4();
    const nm3 = new THREE.Matrix3();
    const tq = new THREE.Quaternion();
    const te = new THREE.Euler();
    const tp = new THREE.Vector3();
    const ts = new THREE.Vector3();
    const sprayDefs = [
      { pos: [0.00, 0.06, 0.00], rot: [0.35, 0.00, 0.05], sc: 0.62 },
      { pos: [0.02, 0.07, 0.01], rot: [0.38, 1.26, -0.06], sc: 0.60 },
      { pos: [-0.02, 0.07, 0.01], rot: [0.40, 2.51, 0.06], sc: 0.58 },
      { pos: [0.01, 0.08, -0.02], rot: [0.36, 3.77, -0.05], sc: 0.60 },
      { pos: [-0.01, 0.08, -0.02], rot: [0.42, 5.03, 0.05], sc: 0.58 },
    ];
    for (let s = 0; s < sprayDefs.length; s++) {
      const sd = sprayDefs[s];
      const vOff = positions.length / 3;
      te.set(sd.rot[0], sd.rot[1], sd.rot[2], 'YXZ');
      tq.setFromEuler(te);
      tp.set(sd.pos[0], sd.pos[1], sd.pos[2]);
      ts.setScalar(sd.sc);
      m4.compose(tp, tq, ts);
      nm3.getNormalMatrix(m4);
      for (let vi = 0; vi < srcPos.count; vi++) {
        tv.set(srcPos.getX(vi), srcPos.getY(vi), srcPos.getZ(vi)).applyMatrix4(m4);
        positions.push(tv.x, tv.y, tv.z);
        tn.set(srcNorm.getX(vi), srcNorm.getY(vi), srcNorm.getZ(vi)).applyMatrix3(nm3).normalize();
        normals.push(tn.x, tn.y, tn.z);
        if (srcUv) uvs.push(srcUv.getX(vi), srcUv.getY(vi));
        else uvs.push(0.5, 0.65);
        colors.push(srcCol.getX(vi), srcCol.getY(vi), srcCol.getZ(vi));
      }
      if (srcIdx) {
        for (let ii = 0; ii < srcIdx.length; ii++) indices.push(srcIdx[ii] + vOff);
      } else {
        for (let ii = 0; ii < srcPos.count; ii++) indices.push(ii + vOff);
      }
    }
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    return g;
  })();
  const roseFoliageInst = new THREE.InstancedMesh(roseFoliageGeo, curvedRoseLeafMat, Math.max(1, roseEntries.length));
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

  // 左右前景精雕雪瓷石础 + 鎏金矛头锻铁矮栏（R9 升级：阶梯倒角石基、凹框雕花方墩、车削鎏金顶饰、鸢尾矛头与卷草环！）
  const fgFenceSpearGeo = createFleurSpearheadGeo(THREE, tracker);
  const fgFencePostUrnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.00),
    new THREE.Vector2(0.115, 0.00),
    new THREE.Vector2(0.105, 0.03),
    new THREE.Vector2(0.068, 0.07),
    new THREE.Vector2(0.102, 0.14),
    new THREE.Vector2(0.088, 0.21),
    new THREE.Vector2(0.042, 0.27),
    new THREE.Vector2(0.015, 0.31),
    new THREE.Vector2(0.002, 0.34),
  ], 18));
  const fgFenceScrollGeo = tracker.geo(new THREE.TorusGeometry(0.105, 0.014, 7, 16));
  const fgFenceRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.026, 0));
  [[-19.5, -10.5], [12.6, 19.5]].forEach(([x0, x1]) => {
    const segLen = x1 - x0;
    const midX = (x0 + x1) * 0.5;
    // 双层阶梯倒角雪瓷石基 + 顶部香槟金细压条
    const curbFoot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segLen + 0.12, 0.14, 0.36)), stoneTrimMat);
    curbFoot.position.set(midX, 0.03, 4.65);
    const lowCurb = new THREE.Mesh(createChamferedKerbGeo(THREE, tracker, segLen, 0.22, 0.28), porcelainMat);
    lowCurb.position.set(midX, 0.21, 4.65);
    const curbGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segLen, 0.018, 0.18)), goldMat);
    curbGold.position.set(midX, 0.326, 4.65);
    // 锻铁上下双横轨（栏高 ~0.98m 对标 1.65m 主角人体工学护栏比例！）
    const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segLen, 0.040, 0.048)), ironMat);
    railBot.position.set(midX, 0.42, 4.65);
    const railMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segLen, 0.034, 0.044)), ironMat);
    railMid.position.set(midX, 0.78, 4.65);
    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segLen, 0.046, 0.056)), ironMat);
    railTop.position.set(midX, 0.94, 4.65);
    group.add(curbFoot, lowCurb, curbGold, railBot, railMid, railTop);
    for (let x = x0; x <= x1 + 0.01; x += 3.0) {
      const pBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.16, 0.42)), stoneTrimMat);
      pBase.position.set(x, 0.04, 4.65);
      const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.84, 0.34)), porcelainMat);
      post.position.set(x, 0.54, 4.65);
      const panelF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.54, 0.36)), stoneTrimMat);
      panelF.position.set(x, 0.54, 4.65);
      const pGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.026, 0.36)), goldMat);
      pGold.position.set(x, 0.95, 4.65);
      const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.08, 0.42)), porcelainMat);
      pCap.position.set(x, 1.00, 4.65);
      const finial = new THREE.Mesh(fgFencePostUrnGeo, goldMat);
      finial.position.set(x, 1.04, 4.65);
      group.add(pBase, post, panelF, pGold, pCap, finial);
    }
    for (let x = x0 + 0.45; x < x1 - 0.25; x += 0.45) {
      const picket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.016, 0.56, 6)), ironMat);
      picket.position.set(x, 0.68, 4.65);
      const spear = new THREE.Mesh(fgFenceSpearGeo, goldMat);
      spear.scale.setScalar(0.62);
      spear.position.set(x, 0.96, 4.65);
      group.add(picket, spear);
      if (x + 0.45 < x1 - 0.25) {
        const scroll = new THREE.Mesh(fgFenceScrollGeo, ironMat);
        scroll.position.set(x + 0.225, 0.60, 4.65);
        const ros = new THREE.Mesh(fgFenceRosetteGeo, goldMat);
        ros.position.set(x + 0.225, 0.60, 4.65);
        group.add(scroll, ros);
      }
    }
  });

  // =========================================================================
  // Fix-Wave-2A · 白石圆顶凉亭 3A 重塑：完整锻铁吊链宫灯 + 多级古典檐口柱础 + 密集立体玫瑰藤 + 精致茶具 (x=8.6, z=-4.4)
  // =========================================================================
  const gazeboGroup = new THREE.Group();
  gazeboGroup.position.set(8.6, 0, -4.4);
  group.add(gazeboGroup);

  const gBase1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.58, 2.76, 0.26, 36)), stoneTrimMat);
  gBase1.position.y = 0.09;
  gBase1.receiveShadow = true;
  const gBase2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.30, 2.40, 0.22, 36)), porcelainMat);
  gBase2.position.y = 0.32;
  gBase2.receiveShadow = true;
  gazeboGroup.add(gBase1, gBase2);

  // R8 P0-2：凉亭实心 3D 弯曲 TubeGeometry 主藤/副藤 + 檐口连续环藤 + 穹顶肋下支藤，全部 3D 弯叶与白/粉卷瓣玫瑰严格沿藤枝法线锚定（0 浮空、0 硬边纸片！）
  const vineWoodMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2f5332, roughness: 0.84, metalness: 0.02 }));
  const gazeboLeafGeo = curvedRoseLeafGeo;
  const gazeboLeafMat = curvedRoseLeafMat;
  const climbingRoseMat = sharedSingleRoseMat;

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
  const gLeafPalette = [0x1f522d, 0x2a6939, 0x388246, 0x4a9854, 0x1a4424];
  // 凉亭以清雅雪瓷白 / 柔樱粉 / 珊瑚粉多层卷瓣玫瑰为主调
  const gRosePalette = [0xfff6f2, 0xf7b2c4, 0xfff0ec, 0xe86c8b, 0xfad4df, 0xd83b62];

  const gUpAxis = new THREE.Vector3(0, 1, 0);
  const gTmpTan = new THREE.Vector3();
  const gTmpNorm = new THREE.Vector3();
  const gTmpSide = new THREE.Vector3();
  const gTmpQ = new THREE.Quaternion();
  const gTmpSpin = new THREE.Quaternion();
  const gTmpEul = new THREE.Euler();

  // 通用沿实心藤条法线严锚定采样器（0 浮空！）
  function anchorFoliageAlongGazeboVine(curve, leafN, roseN, stemR, normalFn, roseOffsetSeed = 0) {
    for (let lf = 0; lf < leafN; lf++) {
      const t = 0.04 + (lf / Math.max(1, leafN - 1)) * 0.92;
      const pt = curve.getPoint(t);
      curve.getTangent(t, gTmpTan);
      normalFn(pt, gTmpNorm);
      gTmpSide.crossVectors(gTmpNorm, gTmpTan);
      if (gTmpSide.lengthSq() < 1e-6) gTmpSide.set(1, 0, 0);
      else gTmpSide.normalize();
      const sideSign = lf % 2 === 0 ? 1 : -1;
      const growDir = gTmpSide.clone().multiplyScalar(sideSign * 0.36)
        .addScaledVector(gTmpNorm, 0.88)
        .addScaledVector(gTmpTan, (rng() - 0.5) * 0.24)
        .normalize();
      const dotN = growDir.dot(gTmpNorm);
      if (dotN < 0.65) {
        growDir.addScaledVector(gTmpNorm, 0.72 - dotN).normalize();
      }
      gTmpQ.setFromUnitVectors(gUpAxis, growDir);
      gTmpSpin.setFromAxisAngle(growDir, (rng() - 0.5) * 0.60);
      gTmpQ.premultiply(gTmpSpin);
      gTmpEul.setFromQuaternion(gTmpQ, 'XYZ');

      const anchorOff = stemR * 0.88;
      gLeafSamples.push({
        x: pt.x + gTmpNorm.x * anchorOff,
        y: pt.y + gTmpNorm.y * anchorOff,
        z: pt.z + gTmpNorm.z * anchorOff,
        rx: gTmpEul.x,
        ry: gTmpEul.y,
        rz: gTmpEul.z,
        sc: 0.78 + rng() * 0.34,
        col: gLeafPalette[Math.floor(rng() * gLeafPalette.length)],
      });
    }
    for (let rk = 0; rk < roseN; rk++) {
      const t = 0.08 + (rk / Math.max(1, roseN - 1)) * 0.84;
      const pt = curve.getPoint(t);
      normalFn(pt, gTmpNorm);
      const faceDir = gTmpNorm.clone();
      faceDir.y += 0.14;
      faceDir.normalize();
      gTmpQ.setFromUnitVectors(gUpAxis, faceDir);
      gTmpSpin.setFromAxisAngle(faceDir, rng() * Math.PI * 2);
      gTmpQ.premultiply(gTmpSpin);
      gTmpEul.setFromQuaternion(gTmpQ, 'XYZ');
      const pushR = stemR * 0.88;
      gRoseSamples.push({
        x: pt.x + gTmpNorm.x * pushR,
        y: pt.y + gTmpNorm.y * pushR,
        z: pt.z + gTmpNorm.z * pushR,
        rx: gTmpEul.x,
        ry: gTmpEul.y,
        rz: gTmpEul.z,
        sc: 0.66 + rng() * 0.30,
        col: gRosePalette[(roseOffsetSeed + rk) % gRosePalette.length],
      });
    }
  }

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(a) * 1.98, pz = Math.sin(a) * 1.98;

    // 1. 古典柱础（Plinth + Base Torus）+ 柱身 + 科林斯雕花柱头（Capital）
    const plinth = new THREE.Mesh(gColPlinthGeo, stoneTrimMat);
    plinth.position.set(px, 0.51, pz);
    plinth.rotation.y = -a;
    const bTorus = new THREE.Mesh(gColBaseTorusGeo, porcelainMat);
    bTorus.position.set(px, 0.62, pz);
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.122, 0.148, 3.04, 20)), porcelainMat);
    col.position.set(px, 2.16, pz);
    col.castShadow = true;
    const neckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.016, 8, 20)), goldMat);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.set(px, 3.65, pz);
    const colCap = new THREE.Mesh(gColCapGeo, stoneTrimMat);
    colCap.position.set(px, 3.66, pz);
    const abacus = new THREE.Mesh(gColAbacusGeo, porcelainMat);
    abacus.position.set(px, 3.92, pz);
    abacus.rotation.y = -a;
    gazeboGroup.add(plinth, bTorus, col, neckRing, colCap, abacus);

    // 2. 紧贴圆柱外表面的主粗木藤 + 反相交织副细藤（上止点严收至 y=3.60m 避开金颈环与柱头，36 控制点随收分精确贴壁零穿柱！）
    const colNormal = (pt, out) => {
      out.set(pt.x - px, 0, pt.z - pz);
      if (out.lengthSq() < 1e-6) out.set(Math.cos(a), 0, Math.sin(a));
      return out.normalize();
    };
    const colRadiusAtY = (y) => 0.148 + (0.122 - 0.148) * Math.max(0, Math.min(1, (y - 0.64) / 3.04));
    const mainPts = [];
    const subPts = [];
    const colSegs = 36;
    const mainColR = 0.022;
    const subColR = 0.013;
    for (let k = 0; k <= colSegs; k++) {
      const t = k / colSegs;
      const y1 = 0.68 + t * (3.60 - 0.68);
      const r1 = colRadiusAtY(y1) + mainColR * 0.96 + 0.005;
      const va1 = a + t * Math.PI * 2.85;
      mainPts.push(new THREE.Vector3(
        px + Math.cos(va1) * r1,
        y1,
        pz + Math.sin(va1) * r1
      ));
      const y2 = 0.72 + t * (3.54 - 0.72);
      const r2 = colRadiusAtY(y2) + subColR * 0.96 + 0.005;
      const va2 = a + Math.PI * 0.95 + t * Math.PI * 2.45;
      subPts.push(new THREE.Vector3(
        px + Math.cos(va2) * r2,
        y2,
        pz + Math.sin(va2) * r2
      ));
    }
    const mainVine = new THREE.CatmullRomCurve3(mainPts, false, 'centripetal');
    const subVine = new THREE.CatmullRomCurve3(subPts, false, 'centripetal');
    gazeboGroup.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainVine, 56, mainColR, 7, false)), vineWoodMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subVine, 48, subColR, 6, false)), vineWoodMat)
    );
    anchorFoliageAlongGazeboVine(mainVine, 34, 9, mainColR, colNormal, i * 3);
    anchorFoliageAlongGazeboVine(subVine, 22, 5, subColR, colNormal, i * 3 + 2);

    // 3. 深青铁艺镂空穹顶肋骨 + 沿肋下部攀爬的一小段优雅支藤
    const ribPts = [
      new THREE.Vector3(px, 4.18, pz),
      new THREE.Vector3(px * 0.72, 5.26, pz * 0.72),
      new THREE.Vector3(0, 5.82, 0),
    ];
    const ribCurve = new THREE.CatmullRomCurve3(ribPts);
    gazeboGroup.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(ribCurve, 16, 0.042, 8, false)),
      ironMat
    ));
    const ribVinePts = [];
    for (let k = 0; k <= 8; k++) {
      const rt = (k / 8) * 0.36;
      const bp = ribCurve.getPoint(rt);
      const twist = k * 0.75 + i;
      ribVinePts.push(new THREE.Vector3(
        bp.x + Math.cos(a) * 0.046 + Math.cos(twist) * 0.018,
        bp.y + Math.sin(twist) * 0.016,
        bp.z + Math.sin(a) * 0.046 + Math.sin(twist) * 0.018
      ));
    }
    const ribVine = new THREE.CatmullRomCurve3(ribVinePts);
    gazeboGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ribVine, 14, 0.012, 6, false)), vineWoodMat));
    anchorFoliageAlongGazeboVine(ribVine, 8, 2, 0.012, (pt, out) => out.set(pt.x, 0.25, pt.z).normalize(), i * 2 + 1);
  }

  // 4. 沿凉亭下额枋平直外缘连续缠绕的实心 3D 环形主藤 + 交织副藤（严格贴合 y∈[3.95,4.01], r=2.14+tubeR*0.95 零穿檐口与金箍！）
  {
    const eaveMainPts = [];
    const eaveSubPts = [];
    const segs = 64;
    const eaveMainR = 0.020;
    const eaveSubR = 0.012;
    const rMain = 2.14 + eaveMainR * 0.95 + 0.004;
    const rSub = 2.14 + eaveSubR * 0.95 + 0.004;
    for (let k = 0; k < segs; k++) {
      const ea = (k / segs) * Math.PI * 2;
      const y1 = 3.975 + Math.cos(ea * 6.0) * 0.022;
      eaveMainPts.push(new THREE.Vector3(Math.cos(ea) * rMain, y1, Math.sin(ea) * rMain));
      const y2 = 3.982 + Math.sin(ea * 6.0 + 0.8) * 0.020;
      eaveSubPts.push(new THREE.Vector3(Math.cos(ea) * rSub, y2, Math.sin(ea) * rSub));
    }
    const eaveMainCurve = new THREE.CatmullRomCurve3(eaveMainPts, true, 'centripetal');
    const eaveSubCurve = new THREE.CatmullRomCurve3(eaveSubPts, true, 'centripetal');
    gazeboGroup.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(eaveMainCurve, 84, eaveMainR, 7, true)), vineWoodMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(eaveSubCurve, 76, eaveSubR, 6, true)), vineWoodMat)
    );
    const eaveNormal = (pt, out) => out.set(pt.x, 0, pt.z).normalize();
    anchorFoliageAlongGazeboVine(eaveMainCurve, 56, 18, eaveMainR, eaveNormal, 1);
    anchorFoliageAlongGazeboVine(eaveSubCurve, 32, 10, eaveSubR, eaveNormal, 4);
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
  const lampHaloTex = createWarmLampGlowTex(THREE, tracker, 'halo');
  const lampPoolTex = createWarmLampGlowTex(THREE, tracker, 'pool');
  const lampConeTex = createWarmLampGlowTex(THREE, tracker, 'cone');

  const gazeboLantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.215, 0.152, 0.36, 6)), gazeboLanternMat);
  gazeboLantern.position.y = 4.53;
  const gazeboHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: lampHaloTex || null,
    color: 0xffd788,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const gazeboHalo = new THREE.Sprite(gazeboHaloMat);
  gazeboHalo.position.set(0, 4.53, 0);
  gazeboHalo.scale.set(1.72, 1.72, 1);
  gazeboLanternGroup.add(gazeboLantern, gazeboHalo);

  const gazeboPoolGeo = tracker.geo(new THREE.CircleGeometry(1.98, 32));
  gazeboPoolGeo.rotateX(-Math.PI * 0.5);
  const gazeboPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: lampPoolTex || null,
    color: 0xffd07e,
    transparent: true,
    opacity: 0.11,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const gazeboFloorPool = new THREE.Mesh(gazeboPoolGeo, gazeboPoolMat);
  gazeboFloorPool.position.set(0, 0.436, 0);

  const gazeboLight = new THREE.PointLight(0xffcf82, 1.1, 10, 1.8);
  gazeboLight.position.set(0, 4.45, 0);
  gazeboGroup.add(gazeboLanternGroup, gazeboFloorPool, gazeboLight);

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
    if (typeof H.createContactShadowDecal === 'function') {
      const pierAO = H.createContactShadowDecal(tracker, {
        w: 0.48,
        d: 0.56,
        opacity: 0.44,
        y: 0.433,
        color: 0x1e324f,
        shape: 'oval',
      });
      leg.add(pierAO);
    }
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
  if (typeof H.createContactShadowDecal === 'function') {
    const gazeboTableAO = H.createContactShadowDecal(tracker, {
      w: 1.02,
      d: 1.02,
      opacity: 0.44,
      y: 0.434,
      color: 0x1e324f,
      shape: 'oval',
    });
    gazeboGroup.add(gazeboTableAO);
  }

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
    // R8 P0-1：同步微调凉亭内茶具第 2 只茶杯坐标，确保两只茶杯距茶壶中心 (-0.18, 0.04) 均 >= 0.32m 零穿模
    const cupReloc = [[0.14, 0.24], [0.22, -0.20]];
    let cupFound = 0;
    for (let ci = 0; ci < gazeboTeaSet.children.length; ci++) {
      const ch = gazeboTeaSet.children[ci];
      if (ch && ch.isGroup && Math.hypot(ch.position.x - (-0.18), ch.position.z - 0.04) > 0.05) {
        if (cupFound < cupReloc.length) {
          ch.position.x = cupReloc[cupFound][0];
          ch.position.z = cupReloc[cupFound][1];
          cupFound++;
        }
      }
    }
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
  // PASS 1 + 2 + 3 · 紫藤花架与隐藏的「花园旧痕刻石」 (R9：移至 x=-10.35, z=-6.05 并收跨至 ±1.45 彻底清零餐厅门/礼拜堂蓝幡穿模！)
  // =========================================================================
  const wisteriaGroup = new THREE.Group();
  wisteriaGroup.position.set(-10.35, 0, -6.05);
  group.add(wisteriaGroup);

  // 弧形黑铁艺紫藤连拱花架（立柱扎土 4cm 并补齐铁艺柱脚法兰，杜绝草坪悬空缝）
  const wisteriaPostFootGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.135, 0.10, 8));
  [-1.45, 1.45].forEach((px, pxi) => {
    [-1.08, 1.08].forEach((pz, pzi) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.082, 3.44, 8)), ironMat);
      post.position.set(px, 1.68, pz);
      const foot = new THREE.Mesh(wisteriaPostFootGeo, ironMat);
      foot.position.set(px, 0.01, pz);
      wisteriaGroup.add(post, foot);
      // 顺四根角柱由地面盘旋攀上顶棚的木质老紫藤主干（0 浮空衔接顶叶冠）
      const pVinePts = [];
      for (let k = 0; k <= 14; k++) {
        const t = k / 14;
        const ang = (pxi * 1.9 + pzi * 1.1) + t * Math.PI * 3.2;
        const r = 0.092 + Math.sin(t * Math.PI) * 0.012;
        pVinePts.push(new THREE.Vector3(px + Math.cos(ang) * r, -0.02 + t * 3.52, pz + Math.sin(ang) * r));
      }
      const pVineGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pVinePts), 24, 0.024, 6, false));
      wisteriaGroup.add(new THREE.Mesh(pVineGeo, vineWoodMat));
    });
    const sideArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.08, 0.055, 8, 16, Math.PI)), ironMat);
    sideArch.rotation.y = Math.PI * 0.5;
    sideArch.position.set(px, 3.35, 0);
    wisteriaGroup.add(sideArch);
  });
  const wisteriaBeamAnchors = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 5) * Math.PI;
    const bz = Math.cos(a) * 1.08;
    const by = 3.38 + Math.sin(a) * 1.08;
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.26, 0.06, 0.06)), ironMat);
    beam.position.set(0, by, bz);
    wisteriaGroup.add(beam);
    wisteriaBeamAnchors.push({ y: by, z: bz, a });
  }
  // 贴合拱架曲面的三段式 3A 体积化紫藤冠（顶冠淡紫雪白花云 + 前后斜贴嫩绿藤肩叶带，通透镂空零发黑、紧贴全部 6 根弧梁零悬空！）
  const wisteriaTopCanopy = H.createLayeredFoliageCluster(tracker, {
    variant: 'canopy',
    style: 'wisteria',
    width: 3.30,
    height: 0.66,
    depth: 1.48,
    layers: 8,
    seed: 4621,
    color: 0xf4ecff,
    swayAmp: 0.016,
    withShadow: false,
  });
  wisteriaTopCanopy.position.set(0, 4.18, 0);
  wisteriaGroup.add(wisteriaTopCanopy);
  updatables.push((dt, el, env) => wisteriaTopCanopy.update(el, env));
  [-1, 1].forEach((zSign, sIdx) => {
    const shoulderCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'ivy',
      width: 3.24,
      height: 0.46,
      depth: 0.84,
      layers: 6,
      seed: 4680 + sIdx * 37,
      color: 0xe6f8de,
      swayAmp: 0.015,
      withShadow: false,
    });
    shoulderCanopy.position.set(0, 3.70, zSign * 0.86);
    shoulderCanopy.rotation.x = zSign * 0.58;
    wisteriaGroup.add(shoulderCanopy);
    updatables.push((dt, el, env) => shoulderCanopy.update(el, env));
  });
  // V4 + W2 3A：36 串由粗到细层叠垂落的立体紫藤花簇串 + 立体串珠伴生花序（球面法线 + 透光 SSS 暖背光，通透莹润不发黑！）
  const wisteriaRacemeVariants = [
    createWisteriaRacemeGeo(THREE, tracker, 0.88, 1),
    createWisteriaRacemeGeo(THREE, tracker, 1.08, 2),
    createWisteriaRacemeGeo(THREE, tracker, 1.28, 3),
    createWisteriaRacemeGeo(THREE, tracker, 1.48, 4),
  ];
  const wisteriaRacemeLengths = [0.88, 1.08, 1.28, 1.48];
  const wisteriaTints = [0xffffff, 0xf6eeff, 0xeee4ff, 0xfff9ff];
  const wisteriaClusterMats = wisteriaTints.map((hex, mIdx) => {
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      color: hex,
      vertexColors: true,
      emissive: 0x8b6eff,
      emissiveIntensity: 0.22,
      roughness: 0.44,
      metalness: 0.02,
    }));
    if (typeof H.injectGrazingFadeFoliageShader === 'function') {
      H.injectGrazingFadeFoliageShader(mat, {
        grazingFade: false,
        doubleSideSphericalNormal: false,
        sssColor: 0xf0e4ff,
        sssStrength: 0.44,
        cacheTag: `garden_wisteria_raceme_${mIdx}`,
      });
    }
    return mat;
  });
  // 立体串珠/微弯 3D 花蕾垂缀几何（替代旧交叉 PlaneGeometry 纸片，多枚微弯紫白花苞串珠赋予通透仙气！）
  const wisteriaBeadStrandVariants = wisteriaRacemeLengths.map((totalLen, vIdx) => {
    const bRng = makeRng(93800 + vIdx * 97);
    const positions = [];
    const colors = [];
    const indices = [];
    const dropProto = new THREE.OctahedronGeometry(1.0, 1);
    const dpPos = dropProto.attributes.position;
    const dpIdx = dropProto.index ? dropProto.index.array : null;
    const cHigh = new THREE.Color(0xb89cff);
    const cMid = new THREE.Color(0xe4d6ff);
    const cLow = new THREE.Color(0xfcf8ff);
    const cTmp = new THREE.Color();
    const vTmp = new THREE.Vector3();
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const pV = new THREE.Vector3();
    const sV = new THREE.Vector3();
    // 2 股微弯交错串珠细穗环绕主花序
    for (let strand = 0; strand < 2; strand++) {
      const ang0 = strand * Math.PI + vIdx * 0.7;
      const beadCount = Math.round(7 + totalLen * 3.5);
      for (let bi = 0; bi < beadCount; bi++) {
        const t = (bi + 0.6) / (beadCount + 0.5);
        const by = -t * totalLen * 1.03;
        const spiral = ang0 + t * 4.2 + (bRng() - 0.5) * 0.3;
        const rad = (0.095 - t * 0.062) * (0.85 + bRng() * 0.30);
        const bx = Math.cos(spiral) * rad;
        const bz = Math.sin(spiral) * rad;
        const bs = (0.028 - t * 0.012) * (0.88 + bRng() * 0.28);
        pV.set(bx, by, bz);
        e.set(0.24 * (1 - t), -spiral, (bRng() - 0.5) * 0.25);
        q.setFromEuler(e);
        sV.set(bs * 0.85, bs * 1.55, bs * 0.85);
        m4.compose(pV, q, sV);
        if (t < 0.5) cTmp.copy(cHigh).lerp(cMid, t * 2.0);
        else cTmp.copy(cMid).lerp(cLow, (t - 0.5) * 2.0);
        const vOff = positions.length / 3;
        for (let vi = 0; vi < dpPos.count; vi++) {
          vTmp.set(dpPos.getX(vi), dpPos.getY(vi), dpPos.getZ(vi)).applyMatrix4(m4);
          positions.push(vTmp.x, vTmp.y, vTmp.z);
          colors.push(cTmp.r, cTmp.g, cTmp.b);
        }
        if (dpIdx) {
          for (let ii = 0; ii < dpIdx.length; ii++) indices.push(dpIdx[ii] + vOff);
        } else {
          for (let ii = 0; ii < dpPos.count; ii++) indices.push(ii + vOff);
        }
      }
    }
    dropProto.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return tracker.geo(g);
  });
  const wisteriaBeadMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: 0xb094ff,
    emissiveIntensity: 0.26,
    roughness: 0.32,
    metalness: 0.03,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(wisteriaBeadMat, {
      grazingFade: false,
      doubleSideSphericalNormal: false,
      sssColor: 0xf6ecff,
      sssStrength: 0.40,
      cacheTag: 'garden_wisteria_bead_sss',
    });
  }
  const wisteriaPedicelGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.015, 0.085, 5));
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

  // 补强花架四角铁艺卷草托架与立柱鎏金球饰（同步 R9 紧凑拱跨 ±1.45 × ±1.08）
  [-1.45, 1.45].forEach((px) => {
    [-1.08, 1.08].forEach((pz) => {
      const capOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), goldMat);
      capOrb.position.set(px, 3.44, pz);
      const scrollBr = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.026, 6, 12, Math.PI * 1.1)), ironMat);
      scrollBr.position.set(px - Math.sign(px) * 0.24, 3.16, pz);
      scrollBr.rotation.z = px > 0 ? 0.4 : -Math.PI + 0.4;
      wisteriaGroup.add(capOrb, scrollBr);
    });
  });

  // 36 串紫藤花序全部精准锚定在 6 根弧形铁梁底面（[5,6,7,7,6,5] = 36 串，0cm 悬空！）
  const racemesPerBeam = [5, 6, 7, 7, 6, 5];
  let rGlobalIdx = 0;
  for (let bIdx = 0; bIdx < wisteriaBeamAnchors.length; bIdx++) {
    const beam = wisteriaBeamAnchors[bIdx];
    const cnt = racemesPerBeam[bIdx];
    const isOuterEave = bIdx === 0 || bIdx === wisteriaBeamAnchors.length - 1;
    for (let k = 0; k < cnt; k++) {
      const i = rGlobalIdx++;
      const pivot = new THREE.Group();
      const frac = cnt > 1 ? k / (cnt - 1) : 0.5;
      const wx = THREE.MathUtils.clamp(-1.26 + frac * 2.52 + (rng() - 0.5) * 0.18, -1.38, 1.38);
      const wz = beam.z + (rng() - 0.5) * 0.04;
      const vIdx = isOuterEave ? (i % 2) : (i % wisteriaRacemeVariants.length);
      const scaleY = isOuterEave ? (0.72 + rng() * 0.16) : (0.88 + rng() * 0.24);
      const scaleXZ = 0.92 + rng() * 0.22;
      // 严紧贴合铁梁底面（beam.y - 0.022，梁底在 beam.y - 0.030）并由短木梗扎入梁顶叶冠
      pivot.position.set(wx, beam.y - 0.022, wz);
      pivot.rotation.y = rng() * Math.PI * 2;

      const pedicel = new THREE.Mesh(wisteriaPedicelGeo, vineWoodMat);
      pedicel.position.y = 0.026;
      pivot.add(pedicel);

      const raceme = new THREE.Mesh(wisteriaRacemeVariants[vIdx], wisteriaClusterMats[i % wisteriaClusterMats.length]);
      raceme.scale.set(scaleXZ, scaleY, scaleXZ);
      pivot.add(raceme);

      // 立体 3D 紫白串珠垂缀伴生花序（100% 立体几何替代旧交叉 PlaneGeometry 纸片！）
      const beadStrand = new THREE.Mesh(wisteriaBeadStrandVariants[vIdx], wisteriaBeadMat);
      beadStrand.scale.set(scaleXZ, scaleY, scaleXZ);
      pivot.add(beadStrand);

      // 花穗根部 2 片小巧羽状绿托叶，自然过渡至梁上藤冠
      for (let lf = 0; lf < 2; lf++) {
        const leaf = new THREE.Mesh(wisteriaLeafletGeo, wisteriaLeafletMat);
        leaf.rotation.set(0.55 + lf * 0.15, lf * Math.PI + rng() * 0.6, 0.35);
        leaf.position.set(0, 0.03, 0);
        pivot.add(leaf);
      }

      wisteriaGroup.add(pivot);
      wisteriaClusters.push({ pivot, phase: rng() * Math.PI * 2, amp: 0.042 + rng() * 0.055 });
    }
  }

  // 紫藤荫下的雪瓷旧痕刻石碑（程序化 CanvasTexture + 独立银蓝发光暗纹，底座扎土 4cm 零悬空）
  const steleTex = createOldSteleTextures(THREE, tracker, H);
  const steleFrontMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTex.map,
    emissiveMap: steleTex.emissiveMap,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.08,
    roughness: 0.68,
    metalness: 0.08,
  }));
  const steleBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.38, 0.66)), stoneTrimMat);
  steleBase.position.set(0, 0.15, -0.15);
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

  // W2 3A 主镜头右中景伴生拱形花架（x=5.95, z=-9.85，严避黄杨花圃 ±5.65/-7.85、东围墙 z=-11.2、凉亭与树木，使主镜头 x∈[-8.2,+8.2] 同框呈现银白桦 + 绯红枫 + 淡紫垂藤花架冷暖诗意！）
  {
    const eastPergolaGroup = new THREE.Group();
    eastPergolaGroup.name = 'garden_east_trellis_arch';
    eastPergolaGroup.position.set(5.95, 0, -9.85);
    group.add(eastPergolaGroup);

    const epPostGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.072, 3.24, 8));
    [-1.16, 1.16].forEach((px, pxi) => {
      [-0.38, 0.38].forEach((pz, pzi) => {
        const post = new THREE.Mesh(epPostGeo, ironMat);
        post.position.set(px, 1.58, pz);
        const foot = new THREE.Mesh(wisteriaPostFootGeo, ironMat);
        foot.position.set(px, 0.01, pz);
        const orb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.088, 8, 6)), goldMat);
        orb.position.set(px, 3.22, pz);
        eastPergolaGroup.add(post, foot, orb);

        if (typeof H.createContactShadowDecal === 'function') {
          const pAO = H.createContactShadowDecal(tracker, {
            w: 0.62,
            d: 0.62,
            opacity: 0.34,
            y: 0.012,
            color: 0x20344c,
            shape: 'oval',
          });
          pAO.position.set(px, 0.012, pz);
          eastPergolaGroup.add(pAO);
        }

        const epVinePts = [];
        for (let k = 0; k <= 12; k++) {
          const t = k / 12;
          const ang = (pxi * 1.8 + pzi * 1.3) + t * Math.PI * 2.8;
          const r = 0.082 + Math.sin(t * Math.PI) * 0.010;
          epVinePts.push(new THREE.Vector3(px + Math.cos(ang) * r, -0.02 + t * 3.30, pz + Math.sin(ang) * r));
        }
        eastPergolaGroup.add(new THREE.Mesh(
          tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(epVinePts), 20, 0.020, 6, false)),
          vineWoodMat
        ));
      });
    });

    // 双道前/后优雅弧形铁艺顶拱（跨度 ±1.16m，拱高至 y=3.92m）+ 5 根纵向连梁
    const epBeamAnchors = [];
    [-0.38, 0.38].forEach((pz) => {
      const archPts = [];
      for (let s = 0; s <= 16; s++) {
        const a = (s / 16) * Math.PI;
        archPts.push(new THREE.Vector3(Math.cos(a) * 1.16, 3.18 + Math.sin(a) * 0.72, pz));
      }
      eastPergolaGroup.add(new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 20, 0.044, 7, false)),
        ironMat
      ));
    });
    for (let i = 0; i < 5; i++) {
      const a = 0.22 + (i / 4) * (Math.PI - 0.44);
      const bx = Math.cos(a) * 1.16;
      const by = 3.18 + Math.sin(a) * 0.72;
      const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.052, 0.92)), ironMat);
      beam.position.set(bx, by, 0);
      eastPergolaGroup.add(beam);
      epBeamAnchors.push({ x: bx, y: by });
    }

    // 通透淡紫与嫩绿交织拱顶冠（紧贴铁拱，零遮蔽远景主殿）
    const epTopCrown = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'wisteria',
      width: 2.68,
      height: 0.56,
      depth: 1.06,
      layers: 7,
      seed: 5129,
      color: 0xf4edff,
      swayAmp: 0.015,
      withShadow: false,
    });
    epTopCrown.position.set(0, 3.88, 0);
    eastPergolaGroup.add(epTopCrown);
    updatables.push((dt, el, env) => epTopCrown.update(el, env));

    // 15 串轻盈垂落且随微风摇曳的淡紫雪白花序（严锚定在 5 根拱梁底面，零悬空）
    let epIdx = 0;
    for (let bi = 0; bi < epBeamAnchors.length; bi++) {
      const bAnch = epBeamAnchors[bi];
      const zSlots = [-0.30, 0.0, 0.30];
      for (let zi = 0; zi < zSlots.length; zi++) {
        const i = epIdx++;
        const pivot = new THREE.Group();
        const vz = zSlots[zi] + (rng() - 0.5) * 0.06;
        const vIdx = (i + bi) % wisteriaRacemeVariants.length;
        const scY = (bi === 0 || bi === epBeamAnchors.length - 1) ? (0.76 + rng() * 0.16) : (0.90 + rng() * 0.22);
        const scXZ = 0.88 + rng() * 0.20;
        pivot.position.set(bAnch.x, bAnch.y - 0.020, vz);
        pivot.rotation.y = rng() * Math.PI * 2;

        const ped = new THREE.Mesh(wisteriaPedicelGeo, vineWoodMat);
        ped.position.y = 0.024;
        const rac = new THREE.Mesh(wisteriaRacemeVariants[vIdx], wisteriaClusterMats[i % wisteriaClusterMats.length]);
        rac.scale.set(scXZ, scY, scXZ);
        const bead = new THREE.Mesh(wisteriaBeadStrandVariants[vIdx], wisteriaBeadMat);
        bead.scale.set(scXZ, scY, scXZ);
        pivot.add(ped, rac, bead);
        for (let lf = 0; lf < 2; lf++) {
          const leaf = new THREE.Mesh(wisteriaLeafletGeo, wisteriaLeafletMat);
          leaf.rotation.set(0.55 + lf * 0.14, lf * Math.PI + rng() * 0.6, 0.32);
          leaf.position.set(0, 0.03, 0);
          pivot.add(leaf);
        }
        eastPergolaGroup.add(pivot);
        wisteriaClusters.push({ pivot, phase: rng() * Math.PI * 2, amp: 0.040 + rng() * 0.048 });
      }
    }
  }

  // =========================================================================
  // Fix-Wave-2A + W2 3A · 欧式深青铁艺路灯（含地面暖金光池）、4 盏欧式雪瓷雕花庭院石灯（含双层暖金体积光晕与光池）、雪瓷园林长椅、13 棵多树种冷暖彩林
  // =========================================================================
  const lampSpecs = [
    { x: -16.2, z: 3.78,  dbl: true },
    { x: -11.2, z: 3.78,  dbl: false }, // R9 P0：由餐厅门洞内 (-13.2,-2.92) 移至南侧步道缘，0 穿门 0 穿紫藤架！
    { x: -8.35, z: 2.58,  dbl: true },  // R7 P1-4：外移疏解左侧 4 灯堆叠，让礼拜堂蓝幡与画架花灯通透呼吸
    { x: 14.6,  z: 3.78,  dbl: true },
    { x: 18.4,  z: -2.42, dbl: false },
  ];
  const lampStoneBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.36, 0.45, 0.22, 8));
  const lampStoneCapGeo = tracker.geo(new THREE.CylinderGeometry(0.30, 0.36, 0.10, 8));
  const streetPoolGeo = tracker.geo(new THREE.CircleGeometry(2.15, 28));
  streetPoolGeo.rotateX(-Math.PI * 0.5);
  lampSpecs.forEach((ls, lIdx) => {
    const lpWrap = new THREE.Group();
    lpWrap.position.set(ls.x, 0, ls.z);
    const lb1 = new THREE.Mesh(lampStoneBaseGeo, stoneTrimMat);
    lb1.position.y = 0.07;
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
    const sPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: lampPoolTex || null,
      color: 0xffcf78,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const sPool = new THREE.Mesh(streetPoolGeo, sPoolMat);
    sPool.position.set(0, ls.z === 2.58 ? 0.047 : 0.015, 0);
    lpWrap.add(lb1, lb2, lamp.group, sPool);
    group.add(lpWrap);
    updatables.push((dt, el, env) => {
      lamp.update(el, env);
      const dusk = (env && env.duskFactor) || 0;
      const night = (env && env.nightFactor) || 0;
      const rain = (env && env.rainIntensity) || 0;
      const flk = 0.94 + 0.06 * Math.sin(el * 5.0 + lIdx * 1.9);
      sPoolMat.opacity = Math.min(0.42, (0.06 + dusk * 0.16 + night * 0.26 + rain * 0.08) * flk);
    });
  });

  // 4 盏优雅欧式雪瓷雕花庭院石灯（W3-08：琥珀金 #FFCF70 灯芯 + 晴柔和/雨1.5×暖金光晕 + y=0.047 灯柱周与长椅前石径暖金光池，零穿模！）
  const pedLampMats = { porcelainMat, stoneTrimMat, ironMat, goldMat };
  [
    { x: -5.15,  z: -2.76, benchSpill: { x: 0.30,  z: 1.94, rx: 1.85, rz: 1.32 } },
    { x: 5.45,   z: -2.78, benchSpill: { x: -0.34, z: 1.94, rx: 1.85, rz: 1.32 } },
    { x: -10.65, z: -3.25, benchSpill: null },
    { x: 12.35,  z: -3.55, benchSpill: null },
  ].forEach(({ x: lx, z: lz, benchSpill }) => {
    const pl = createEuropeanPorcelainPedestalLamp(THREE, tracker, pedLampMats, {
      height: 1.68,
      poolY: 0.047,
      haloTex: lampHaloTex,
      poolTex: lampPoolTex,
      coneTex: lampConeTex,
      benchSpill,
      H,
    });
    pl.group.position.set(lx, 0, lz);
    group.add(pl.group);
    updatables.push((dt, el, env) => pl.update(el, env));
  });

  // 2 张雪瓷白铸铁雕花 + 淡暖木条欧式园林长椅（严丝合缝贴合石径 y=0.04，内置四足与椅底接地 AO！）
  [
    { x: -4.98, z: -1.18, ry: -0.52 },
    { x: 4.98,  z: -1.18, ry: 0.52 },
  ].forEach((bc) => {
    const bench = createPorcelainGardenBench(THREE, tracker, worldTex, { scale: 0.96, H });
    bench.position.set(bc.x, 0.04, bc.z);
    bench.rotation.y = bc.ry;
    group.add(bench);
  });

  // 13 棵 3A Zero-片片体积化多树种冷暖彩林（W3-08：右中景红枫左移 0.35m 至 x=2.30 并收紧横向冠幅 scaleX=0.88，与右侧紫藤铁艺拱柱及首束垂花留出干净呼吸间隙！）
  const treeSpecs = [
    { x: -22.2,  z: -7.80, style: 'mapleRed',   scale: 0.86, seed: 11 },
    { x: -16.0,  z: -7.80, style: 'cherry',     scale: 0.72, seed: 23 },
    { x: -12.65, z: -9.15, style: 'birchGold',  scale: 0.68, seed: 38 }, // 偶数 seed：优雅双干银白黑纹白桦，西侧拱卫紫藤花架
    { x: -8.55,  z: -8.95, style: 'mapleRed',   scale: 0.66, seed: 31 }, // 主镜头左翼：紫藤架与礼拜堂后方绯红枫暖色呼应
    { x: -3.65,  z: -9.15, style: 'birchGold',  scale: 0.74, seed: 42 }, // 主镜头左中景：完整展露银白黑纹双干白桦，礼拜堂与喷泉间通透构图
    { x: 2.30,   z: -9.25, style: 'mapleRed',   scale: 0.69, scaleX: 0.88, seed: 53 }, // 主镜头右中景：左移 0.35m + 略收最右外探枝叶，与右侧紫藤拱柱留出干净呼吸间隙
    { x: 10.45,  z: -8.65, style: 'birchGreen', scale: 0.80, seed: 68 }, // 主镜头右翼：白石玫瑰凉亭旁双干银白黑纹春绿白桦
    { x: 13.85,  z: -8.85, style: 'iceViolet',  scale: 0.70, seed: 73 }, // 东侧开阔草坪冰紫雾叶，呼应紫藤花园仙气
    { x: 21.75,  z: -8.10, style: 'birchGreen', scale: 0.78, seed: 80 },
    { x: 27.2,   z: -5.80, style: 'birchGold',  scale: 0.92, seed: 84 },
    { x: -27.2,  z: 6.40,  style: 'mapleBlue',  scale: 0.86, seed: 97 },
    { x: 17.35,  z: 7.80,  style: 'mapleRed',   scale: 0.80, seed: 109 },
    { x: -16.8,  z: 7.40,  style: 'cherry',     scale: 0.82, seed: 121 },
  ];
  treeSpecs.forEach((ts) => {
    const tr = createVolumetricGardenTree(THREE, tracker, worldTex, ts, H);
    tr.group.position.set(ts.x, 0, ts.z);
    if (typeof ts.scaleX === 'number') tr.group.scale.x = ts.scaleX;
    const treeShadow = H.createContactShadowDecal(tracker, {
      w: 3.6 * ts.scale,
      d: 2.6 * ts.scale,
      opacity: 0.30,
      y: 0.012,
      color: 0x223846,
      shape: 'oval',
    });
    tr.group.add(treeShadow);
    group.add(tr.group);
    updatables.push((dt, el, env) => tr.update(el, env));
  });

  // W3-08 P1：中景诗意飘落（红枫冠周五裂红橙小枫叶 + 紫藤/花亭周浪漫白/淡紫花瓣，严守近裁距 z <= -2.8 零贴脸遮挡花亭穹顶）
  const gardenPoeticDrift = createGardenPoeticDrift(THREE, tracker, rng);
  group.add(gardenPoeticDrift.group);
  updatables.push((dt, el, env) => gardenPoeticDrift.update(dt, el, env));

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

      // 深凹窗龛暗框（真实 0.26m 进深 + 公爵府正门正上方主窗 i===0 改用公爵府极简菱格铅条玻璃 manor_minimal！）
      const recessBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 2.52, 0.24)), recessDarkMat);
      recessBox.position.z = -0.04;
      const glass = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(1.18, 2.36)),
        i === 0 ? manorMinimalWinMat : warmGlassMat
      );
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
      // W3-08 P0-1：移除向右悬挑出塔身轮廓的圆管状白色 Torus 胶囊腰线，改为与塔身(20段, y=5.14 处 r=2.149)同轴紧贴的平直石材腰线带，高度(y=4.96/5.14/5.26)与主翼腰线 100% 齐平且严格收束在塔楼半径内！
      const tBeltLower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.156, 2.158, 0.14, 20)), stoneTrimMat);
      tBeltLower.position.y = 4.96;
      const tBelt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.160, 2.162, 0.24, 20)), stoneTrimMat);
      tBelt.position.y = 5.14;
      const tBeltGold = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(2.166, 2.166, 0.055, 20)), goldMat);
      tBeltGold.position.y = 5.26;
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
      tGrp.add(tBase, tShaft, tBeltLower, tBelt, tBeltGold, tCornice, tSpire, tFinialRod, tFinialOrb, tdWin, tdGlass);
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

  // R8 P0-2：东侧锻铁栅栏外缘常绿霜玫瑰树篱（z ≈ -12.6..-14.0）：暗绿内缩哑光核 + 高密 3D 弯曲复叶 + 立体玫瑰，彻底去灰绿棱球与交叉纸片！
  {
    const eastHedgeRng = makeRng(88412);
    const eastHedgeLeaves = [];
    const eastHedgeRoses = [];
    const ehColLow = new THREE.Color(0x1b4632);
    const ehColMid = new THREE.Color(0x366f46);
    const ehColTop = new THREE.Color(0x6ea674);
    const ehColFrost = new THREE.Color(0x8cb8a6);

    // 双排高低错落灌木群（前排 z ≈ -12.65 较矮丰润常绿+玫瑰，后排 z ≈ -13.85 较高松青过渡雪景远山）
    for (let row = 0; row < 2; row++) {
      const count = row === 0 ? 22 : 20;
      const baseZ = row === 0 ? -12.65 : -13.85;
      for (let i = 0; i < count; i++) {
        const cx = 1.8 + (i / (count - 1)) * 24.4 + (eastHedgeRng() - 0.5) * 0.65;
        const cz = baseZ + (eastHedgeRng() - 0.5) * 0.48;
        const bushH = row === 0 ? (1.35 + eastHedgeRng() * 0.72) : (2.00 + eastHedgeRng() * 1.08);
        const bushR = row === 0 ? (0.85 + eastHedgeRng() * 0.34) : (1.08 + eastHedgeRng() * 0.42);
        const clusters = row === 0 ? 18 : 20;
        for (let k = 0; k < clusters; k++) {
          const frac = (k + 0.35) / clusters;
          const ang = k * 2.39996 + eastHedgeRng() * 0.45;
          const rad = bushR * (0.28 + Math.sin(frac * Math.PI * 0.88) * 0.68);
          const py = 0.26 + frac * bushH * 0.88;
          const lx = cx + Math.cos(ang) * rad;
          const lz = cz + Math.sin(ang) * rad * 0.66;
          eastHedgeLeaves.push({
            x: lx,
            y: py,
            z: lz,
            rx: -0.25 + frac * 0.45 + (eastHedgeRng() - 0.5) * 0.42,
            ry: Math.atan2(lx - cx, lz - cz) + (eastHedgeRng() - 0.5) * 0.85,
            rz: (eastHedgeRng() - 0.5) * 0.45,
            sc: (1.55 + eastHedgeRng() * 0.85) * (row === 1 ? 1.22 : 1.02),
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
    // 东侧树篱深暗内缩哑光内芯（严格退缩于浓密 3D 弯曲复叶包覆内部，彻底消除灰绿塑料棱球！）
    const eastCoreCount = 24;
    const eastCoreInst = new THREE.InstancedMesh(sharedShrubAssets.corePartGeo, sharedShrubAssets.darkCoreMat, eastCoreCount);
    for (let cIdx = 0; cIdx < eastCoreCount; cIdx++) {
      const isBackRow = cIdx >= 12;
      const localI = cIdx % 12;
      const cx = 2.4 + (localI / 11) * 23.2;
      const cz = isBackRow ? -13.85 : -12.65;
      const sy = isBackRow ? (1.02 + (localI % 3) * 0.16) : (0.68 + (localI % 3) * 0.12);
      ehDummy.position.set(cx, sy * 0.56, cz);
      ehDummy.rotation.set(0, cIdx * 0.85, 0);
      ehDummy.scale.set(2.45, sy * 1.95, 1.42);
      ehDummy.updateMatrix();
      eastCoreInst.setMatrixAt(cIdx, ehDummy.matrix);
    }
    eastCoreInst.instanceMatrix.needsUpdate = true;
    group.add(eastCoreInst);

    const eastHedgeInst = new THREE.InstancedMesh(curvedRoseLeafGeo, curvedRoseLeafMat, eastHedgeLeaves.length);
    eastHedgeLeaves.forEach((sp, idx) => {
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
        triggerFountainBurstWaves(1.32);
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
          triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.0, x: -10.35, y: 1.6, z: -5.85 });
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
  // R8 P1：加固希尔维亚与爱丽丝双靴正下方深冷石板灰蓝 3 层 Contact Shadow + 同向柔和落地斜影（彻底告别雪瓷地面上的悬浮感！）
  function createCharacterGroundedShadow(bootW, bootD, castLen, castW) {
    const sg = new THREE.Group();
    // 1. 紧贴双靴底面的高浓度深冷石板灰蓝核心压影（双靴落地瞬间咬合感）
    const bootCore = H.createContactShadowDecal(tracker, {
      w: bootW,
      d: bootD,
      opacity: 0.64,
      y: 0.0475,
      color: 0x192a46,
      shape: 'oval',
    });
    // 2. 脚周柔和深冷灰蓝过渡接触晕
    const midHalo = H.createContactShadowDecal(tracker, {
      w: bootW * 1.65,
      d: bootD * 1.80,
      opacity: 0.36,
      y: 0.0465,
      color: 0x223656,
      shape: 'oval',
    });
    // 3. 与日光方向一致的柔和落地斜影（清晨默认自左前射向右后方 +0.79, -0.61）
    const castSlope = H.createContactShadowDecal(tracker, {
      w: castLen,
      d: castW,
      opacity: 0.28,
      y: 0.0455,
      color: 0x213554,
      shape: 'oval',
    });
    castSlope.position.set(0.42, 0.0455, -0.32);
    castSlope.rotation.y = Math.atan2(0.61, 0.79);
    sg.add(castSlope, midHalo, bootCore);
    sg.userData.castSlope = castSlope;
    sg.userData.bootCore = bootCore;
    sg.userData.castOffset = castLen * 0.30;
    return sg;
  }

  const aliceShadow = createCharacterGroundedShadow(0.58, 0.26, 1.42, 0.48);
  aliceShadow.position.set(aliceX, 0, aliceZ);
  group.add(aliceShadow);

  const playerContactShadow = createCharacterGroundedShadow(0.64, 0.28, 1.56, 0.52);
  playerContactShadow.position.set(spawns.default[0], 0, spawns.default[1]);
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

    // R8 P1：同步主角实时双靴接触阴影跟随 & 动态同步两位角色落地斜影与太阳方位
    if (typeof env.playerX === 'number' && typeof env.playerZ === 'number') {
      playerContactShadow.position.x = env.playerX;
      playerContactShadow.position.z = env.playerZ;
    }
    {
      let sx = -18, sz = 14;
      if (Array.isArray(env.sunPos) && env.sunPos.length >= 3) {
        sx = env.sunPos[0]; sz = env.sunPos[2];
      } else if (env.sunPos && typeof env.sunPos.x === 'number') {
        sx = env.sunPos.x; sz = env.sunPos.z;
      } else if (env.duskFactor > 0.45) {
        sx = 22; sz = 11;
      } else if (env.nightFactor > 0.6) {
        sx = 11; sz = -15;
      }
      const sLen = Math.hypot(sx, sz) || 1;
      const dirX = -sx / sLen;
      const dirZ = -sz / sLen;
      const slopeAng = Math.atan2(-dirZ, dirX);
      const nightDim = 1.0 - (env.nightFactor || 0) * 0.45;
      const fogDim = 1.0 - Math.min(0.6, (env.fogDensity || 0) * 0.55);
      const slopeOp = Math.max(0.10, 0.28 * nightDim * fogDim);
      const coreOp = Math.max(0.46, 0.64 * (1.0 - (env.nightFactor || 0) * 0.20));
      [aliceShadow, playerContactShadow].forEach((shGrp) => {
        const cs = shGrp.userData.castSlope;
        const bc = shGrp.userData.bootCore;
        const off = shGrp.userData.castOffset || 0.45;
        if (cs) {
          cs.position.x = dirX * off;
          cs.position.z = dirZ * off;
          cs.rotation.y = slopeAng;
          if (typeof cs.setOpacity === 'function') cs.setOpacity(slopeOp);
        }
        if (bc && typeof bc.setOpacity === 'function') bc.setOpacity(coreOp);
      });
    }

    // 1. 喷泉新版 3A 水面（主池 + 3 层水碗）、周期水弧落点 triggerWave、水流柔雾与【创意亮点 1：冰晶水舞】三阶段奇观
    {
      const duskF = Number(env.duskFactor) || 0;
      const nightF = Number(env.nightFactor) || 0;
      const sunF = env.sunFactor !== undefined
        ? Math.max(0, Math.min(1, Number(env.sunFactor) || 0))
        : Math.max(0, 1 - Math.max(duskF * 0.7, nightF));
      const lotusBoost = state.lotusTimer > 0
        ? Math.sin(Math.min(1, state.lotusTimer / state.lotusDuration) * Math.PI)
        : 0;

      fountainWaterEnv.sunFactor = sunF;
      fountainWaterEnv.duskFactor = duskF;
      fountainWaterEnv.nightFactor = nightF;
      fountainWaterEnv.rainIntensity = Math.max(0, Math.min(1.5, Number(env.rainIntensity) || 0));
      fountainWaterEnv.windStrength = Math.min(0.65, 0.14 + wind * 0.28);

      let sunDx = -0.35, sunDy = 0.58, sunDz = -0.73;
      if (env.sunDir && Number.isFinite(Number(env.sunDir.x)) && Number.isFinite(Number(env.sunDir.y)) && Number.isFinite(Number(env.sunDir.z))) {
        sunDx = Number(env.sunDir.x);
        sunDy = Number(env.sunDir.y);
        sunDz = Number(env.sunDir.z);
      } else if (Array.isArray(env.sunPos) && env.sunPos.length >= 3) {
        sunDx = Number(env.sunPos[0]) || sunDx;
        sunDy = Math.max(2.0, Number(env.sunPos[1]) || 12.0);
        sunDz = Number(env.sunPos[2]) || sunDz;
      } else if (env.sunPos && typeof env.sunPos.x === 'number') {
        sunDx = env.sunPos.x;
        sunDy = Math.max(2.0, Number(env.sunPos.y) || 12.0);
        sunDz = env.sunPos.z;
      } else if (duskF > 0.45) {
        sunDx = 0.46; sunDy = 0.30; sunDz = -0.84;
      } else if (nightF > 0.6) {
        sunDx = 0.22; sunDy = 0.52; sunDz = -0.82;
      }
      fountainWaterEnv.sunDir.set(sunDx, sunDy, sunDz);
      if (fountainWaterEnv.sunDir.lengthSq() > 1e-6) {
        fountainWaterEnv.sunDir.normalize();
      } else {
        fountainWaterEnv.sunDir.set(-0.35, 0.58, -0.73).normalize();
      }

      const fLanternPos = fountainWater.uniforms && fountainWater.uniforms.uLanternPos
        ? fountainWater.uniforms.uLanternPos.value
        : null;
      if (fLanternPos && fLanternPos.length >= 4) {
        fLanternPos[0].w = Math.min(0.68, 0.10 + nightF * 0.24 + lotusBoost * 0.34);
        fLanternPos[1].w = Math.min(0.64, 0.08 + duskF * 0.24 + nightF * 0.34 + state.gazeboWarmBoost * 0.18);
        fLanternPos[2].w = Math.min(0.56, 0.06 + duskF * 0.20 + nightF * 0.30);
        fLanternPos[3].w = Math.min(0.56, 0.06 + duskF * 0.20 + nightF * 0.30);
      }

      fountainWater.update(elapsed, fountainWaterEnv);
      for (let i = 0; i < bowlWaters.length; i++) {
        bowlWaters[i].water.update(elapsed, fountainWaterEnv);
      }

      // 首帧或时间轴回退时预播主池 r=2.38 与 3 层水碗涟漪，确保任意截图时刻水面皆具鲜活落水波纹
      if (!fountainWaveState.seeded || (fountainWaveState.lastElapsed >= 0 && elapsed < fountainWaveState.lastElapsed)) {
        fountainWaveState.seeded = true;
        fountainWaveState.mainTimer = 0.22;
        if (typeof fountainWater.triggerWave === 'function') {
          fountainWater.triggerWave(fountainMainDropPts[0].x, fountainMainDropPts[0].z, { strength: 0.85 });
          fountainWater.triggerWave(fountainMainDropPts[4].x, fountainMainDropPts[4].z, { strength: 0.85 });
        }
        for (let i = 0; i < bowlWaters.length; i++) {
          const bw = bowlWaters[i];
          bw.timer = bw.wavePeriod * (0.35 + i * 0.22);
          const bpt = bw.dropPts[bw.dropIdx];
          if (typeof bw.water.triggerWave === 'function') {
            bw.water.triggerWave(bpt.x, bpt.z, { strength: 0.62 - i * 0.06 });
          }
        }
      }
      fountainWaveState.lastElapsed = elapsed;

      fountainWaveState.mainTimer += clampDt;
      if (fountainWaveState.mainTimer >= 0.46) {
        fountainWaveState.mainTimer %= 0.46;
        const pt = fountainMainDropPts[fountainWaveState.mainIdx];
        fountainWaveState.mainIdx = (fountainWaveState.mainIdx + 1) % fountainMainDropPts.length;
        if (typeof fountainWater.triggerWave === 'function') {
          fountainWater.triggerWave(pt.x, pt.z, { strength: 0.86 + lotusBoost * 0.34 });
        }
      }

      for (let i = 0; i < bowlWaters.length; i++) {
        const bw = bowlWaters[i];
        bw.timer += clampDt;
        if (bw.timer >= bw.wavePeriod) {
          bw.timer %= bw.wavePeriod;
          const bpt = bw.dropPts[bw.dropIdx];
          bw.dropIdx = (bw.dropIdx + 1) % bw.dropPts.length;
          if (typeof bw.water.triggerWave === 'function') {
            bw.water.triggerWave(bpt.x, bpt.z, { strength: (0.62 - i * 0.07) + lotusBoost * 0.24 });
          }
        }
      }
    }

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
        triggerFountainBurstWaves(1.32);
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

    // 4. 凉亭欧式宫灯暖光、体积光晕、亭内地面光池与红茶袅袅热气动画（压制白天过曝，黄昏与互动温和亮起）
    state.gazeboWarmBoost = Math.max(0, state.gazeboWarmBoost - clampDt * 0.05);
    const gLightLv = 0.36 + env.duskFactor * 0.65 + env.nightFactor * 0.95 + state.gazeboWarmBoost * 1.1;
    const gFlicker = 0.95 + 0.05 * Math.sin(elapsed * 4.8);
    gazeboLanternMat.emissiveIntensity = gLightLv * 1.05;
    gazeboHaloMat.opacity = Math.min(0.56, (0.14 + gLightLv * 0.24) * gFlicker);
    gazeboPoolMat.opacity = Math.min(0.42, (0.06 + gLightLv * 0.18 + (env.rainIntensity || 0) * 0.06) * gFlicker);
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
 *   - 挂载高清手绘全景弧幕 assets/world3d/backdrops/garden_far.webp，精准对齐地平线使巴洛克蓝顶庄园、晨曦金阳与晨雪山峦在主镜头与远景镜头均壮阔入画
 *   - 可逆掩隐原场景 z <= -25 处无贴图纯色/顶点色远山山脊墙（nearHillRidge/farMountainRidge 等 PlaneGeometry/ExtrudeGeometry/BufferGeometry）及旧版低模圆锥远山（dispose 100% 还原原可见性）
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
    // 中右段巴洛克主殿与右上晴空处大幅减淡浓度，确保清晨模式右上远景清晰通透不泛白
    const manorClear = u > 0.44 ? 0.28 : 0.85;

    const grad = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    grad.addColorStop(0.0, col);
    grad.addColorStop(0.52, col);
    grad.addColorStop(1.0, 'rgba(216, 235, 255, 0)');

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = density * manorClear * (0.11 + rng() * 0.16);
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
  // 精准呼应 garden_far.webp（y=2.2, height=33 → y∈[-14.3,+18.7]）右中侧巴洛克宫殿窗廊、皇家蓝尖顶与左侧凉亭/花廊灯火
  const clusters = [
    // 主殿中层暖光窗廊与立柱灯（右中，v ≈ 0.56..0.68；白天微隐，黄昏/入夜柔和亮起）
    { cx: 14.5, cy: 6.2, cz: -35.8, sx: 13.5, sy: 2.4, sz: 1.6, count: 22, warmBias: 0.88 },
    // 主殿顶部皇家蓝尖塔与鎏金檐饰反光点
    { cx: 17.5, cy: 11.2, cz: -36.2, sx: 10.0, sy: 2.2, sz: 1.4, count: 10, warmBias: 0.52 },
    // 远东侧花房/侧翼玻璃廊暖灯
    { cx: 33.5, cy: 5.0, cz: -33.2, sx: 7.0, sy: 2.0, sz: 1.8, count: 10, warmBias: 0.72 },
    // 远西侧雪松林与观景亭微光灯火
    { cx: -21.0, cy: 4.2, cz: -34.6, sx: 8.5, sy: 1.8, sz: 1.6, count: 10, warmBias: 0.78 },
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

      sizes[idx] = 2.6 + rng() * 3.8;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 0.85 + rng() * 1.4;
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

// 远景建筑与群山完全交由高清 GPT 手绘全景弧幕 garden_far.webp 与柔和山岚衔接，严禁再叠加纯色圆锥/灰白三角折纸山。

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
   * 1. 可逆掩隐原场景远山挡板（dispose() 100% 还原原可见性）：
   *    - 兼容旧版 z <= -22 低模圆锥远山（ConeGeometry, radius >= 14）
   *    - 精准命中 z <= -25 的无贴图/顶点色纯色远山山脊墙（garden.js nearHillRidge@z=-29.6 width=118、
   *      farMountainRidge@z=-35.6 width=136），绝不触碰草坪(z=-5)、主宅(z=-13.5)、东围墙(z=-11.2)或树木
   * ========================================================================== */
  function hasDiffuseColorMap(material) {
    if (!material) return false;
    if (Array.isArray(material)) {
      for (let i = 0; i < material.length; i++) {
        if (material[i] && material[i].map) return true;
      }
      return false;
    }
    return !!material.map;
  }

  function isTransparentOrShaderMat(material) {
    if (!material) return false;
    if (Array.isArray(material)) {
      for (let i = 0; i < material.length; i++) {
        const m = material[i];
        if (m && (m.isShaderMaterial || m.transparent)) return true;
      }
      return false;
    }
    return !!(material.isShaderMaterial || material.transparent);
  }

  function getMeshWorldSpanX(obj) {
    const geo = obj && obj.geometry;
    if (!geo) return 0;
    if (!geo.boundingBox && typeof geo.computeBoundingBox === 'function') {
      geo.computeBoundingBox();
    }
    const sx = (obj.scale && Number.isFinite(obj.scale.x)) ? Math.abs(obj.scale.x) : 1;
    if (geo.boundingBox) {
      return (geo.boundingBox.max.x - geo.boundingBox.min.x) * sx;
    }
    if (geo.parameters && typeof geo.parameters.width === 'number') {
      return geo.parameters.width * sx;
    }
    return 0;
  }

  function getMeshWorldCenterZ(obj, parentZ) {
    const localZ = (obj && obj.position && Number.isFinite(obj.position.z)) ? obj.position.z : 0;
    const geo = obj && obj.geometry;
    let bbCenterZ = 0;
    if (geo) {
      if (!geo.boundingBox && typeof geo.computeBoundingBox === 'function') {
        geo.computeBoundingBox();
      }
      if (geo.boundingBox) {
        const sz = (obj.scale && Number.isFinite(obj.scale.z)) ? obj.scale.z : 1;
        bbCenterZ = ((geo.boundingBox.min.z + geo.boundingBox.max.z) * 0.5) * sz;
      }
    }
    return parentZ + localZ + bbCenterZ;
  }

  function isFarPureColorRidgeWall(obj, worldZ) {
    if (!obj || !obj.isMesh || obj.isInstancedMesh || !obj.geometry) return false;
    const gType = obj.geometry.type || '';
    if (gType !== 'PlaneGeometry' && gType !== 'ExtrudeGeometry' && gType !== 'BufferGeometry') return false;
    if (worldZ > -25) return false;
    if (hasDiffuseColorMap(obj.material) || isTransparentOrShaderMat(obj.material)) return false;
    return getMeshWorldSpanX(obj) > 20;
  }

  const maskedFarObjs = [];
  function scanAndMaskFarBlockers(container, parentZ = 0, depth = 0) {
    if (!container || !Array.isArray(container.children) || depth > 2) return;
    const children = container.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj || obj === group) continue;
      if (obj.isMesh) {
        const worldZ = getMeshWorldCenterZ(obj, parentZ);
        const isLegacyFarCone =
          obj.geometry &&
          obj.geometry.type === 'ConeGeometry' &&
          worldZ <= -22 &&
          obj.geometry.parameters &&
          obj.geometry.parameters.radius >= 14;
        if (isLegacyFarCone || isFarPureColorRidgeWall(obj, worldZ)) {
          maskedFarObjs.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        }
      } else if (obj.isGroup && depth < 2 && obj.name !== 'garden_far_layer') {
        // 仅向下扫描位于原点的通用容器，绝不深入有位移的宅邸/围墙等建筑组
        if (Math.abs(obj.position.x) < 0.01 && Math.abs(obj.position.y) < 0.01 && Math.abs(obj.position.z) < 0.01) {
          scanAndMaskFarBlockers(obj, parentZ + (obj.position.z || 0), depth + 1);
        }
      }
    }
  }
  if (built && built.group) {
    scanAndMaskFarBlockers(built.group, 0, 0);
  }

  /* ==========================================================================
   * 2. GPT 高清手绘全景远景弧幕（assets/world3d/backdrops/garden_far.webp）
   *    基准：z = -41.5, curveRadius = 62（共享同心弧心 ARC_CENTER_Z = +20.5）
   *    width = 108, height = 33, y = 2.2 → 竖直覆盖 y ∈ [-14.3, +18.7]：
   *      - 底部深埋 y = -14.3，远低于草坪后沿投影(y = -1.68, v = 0.382)，主/远镜头均零空缝断层；
   *      - 庄园雪瓷露台与雪松林(v ≈ 0.43..0.58) 顺接东侧锻铁围墙外视野；
   *      - 左侧晨曦金阳(v ≈ 0.69, y = +8.5m) 与右侧巴洛克皇家蓝主殿屋脊(v ≈ 0.68..0.81, y = +8.1..+12.4m)
   *        完整落入 hero 主镜头上三分之一视野(y_top = +12.36m, v = 0.808)，零提前雾裁；
   *      - 顶缘 18% 柔羽化自 y = +12.76m 起衔接蓝天穹顶，尖塔主顶(v ≈ 0.96, y = +17.4m) 在 far 镜头壮阔直插晴空。
   * ========================================================================== */
  const ARC_CENTER_Z = 20.5;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 2.2, -41.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/garden_far.webp',
    fallbackType: 'garden',
    width: 108,
    height: 33,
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
      yPos: 19.6,
      width: 100,
      height: 10.2,
      tex: cloudTexA,
      repeatX: 1.45,
      speed: 0.0048,
      baseOpacity: 0.22,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -36.8,
      yPos: 15.2,
      width: 94,
      height: 7.4,
      tex: cloudTexB,
      repeatX: 1.75,
      speed: 0.0074,
      baseOpacity: 0.15,
    }));
  }

  /* ==========================================================================
   * 4. 同心多层晨雪山岚雾带（2 层极通透低谷轻雾，柔化草坪后沿且绝不遮白右上庄园与晴空）
   * ========================================================================== */
  const mistConfigs = [
    {
      zPos: -34.4,
      yPos: 3.0,
      width: 94,
      height: 7.2,
      baseOpacity: 0.10,
      parallaxFactor: 0.20,
      dayHex: 0xd4e8fa,
      duskHex: 0xd8b4b8,
      nightHex: 0x304a7d,
      texOpts: { seed: 211, mistColor: '#d4e8fa', warmColor: '#ffedd0', density: 0.46 },
    },
    {
      zPos: -28.8,
      yPos: 1.6,
      width: 86,
      height: 5.4,
      baseOpacity: 0.11,
      parallaxFactor: 0.11,
      dayHex: 0xdfeffc,
      duskHex: 0xc9a8bc,
      nightHex: 0x253b68,
      texOpts: { seed: 479, mistColor: '#dfeffc', warmColor: '#ffe5bf', density: 0.44 },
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
   * 5. 左侧晨曦日光冰晶散射 + 远景巴洛克宫殿窗火星点（黄昏/夜晚亮起）+ 极克制远空微尘
   * ========================================================================== */
  const dawnScatter = createDawnSunScatterGlow(THREE, tracker);
  dawnScatter.mesh.position.set(-25.5, 8.5, -37.6);
  dawnScatter.mesh.rotation.y = 0.30;
  group.add(dawnScatter.mesh);

  const manorStars = createManorGlintStars(THREE, tracker, rng);
  group.add(manorStars.points);

  // 远空极细腻晨曦微芒（克制颗粒密度与体量，杜绝满屏浮噪白点）
  const farSkyDust = H.createSunbeamDustMotes(tracker, {
    count: 26,
    width: 58,
    height: 16,
    depth: 10,
    colors: [0xfff8e6, 0xe0f2fe, 0xffefbf],
    size: 8.5,
    opacity: 0.20,
    speed: 0.18,
    seed: 801,
  });
  farSkyDust.position.set(0, 10.6, -24.5);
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
  const cDayBackdrop = new THREE.Color(0xeef5fc);
  const cDuskBackdrop = new THREE.Color(0xffe8d2);
  const cNightBackdrop = new THREE.Color(0x5272ad);
  const cFogDay = new THREE.Color(0xd6e6f7);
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

      const hazeMix = Math.min(0.28, fog * 0.24 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      // R8 P1：清晨模式收敛远景弧幕与右上雾光亮度，保持巴洛克蓝顶主殿清脆层次不泛白
      const dayLit = 0.56 + sun * 0.10;
      const duskLit = 0.62;
      const nightLit = 0.38;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.16);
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
      mb.mat.opacity = Math.min(0.38, mb.baseOpacity * (0.76 + fog * 0.72 + rain * 0.18) * breathe);
      mb.mesh.position.x = smoothCamX * mb.parallaxFactor + Math.sin(elapsed * 0.15 + mb.phase) * 0.52;
      mb.mesh.position.y = mb.baseY + Math.cos(elapsed * 0.22 + mb.phase) * 0.09;
    }

    // 4. 左侧晨曦日光与月华冰晶散射（清晨柔和收敛防过曝泛白）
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

    const sunStrength = (0.50 * (1 - night * 0.72) + dusk * 0.16 + night * 0.20) * (1 - fog * 0.38 - rain * 0.22);
    uSun.uIntensity.value = THREE.MathUtils.clamp(sunStrength + lightning * 0.35, 0.10, 0.76);
    dawnScatter.mesh.position.x = -25.5 + smoothCamX * 0.24;

    // 5. 远景巴洛克宫殿窗火星点（清晨隐匿不泛黄噪点，黄昏与夜晚温暖亮起）
    manorStars.mat.uniforms.uTime.value = elapsed;
    manorStars.mat.uniforms.uWarmIntensity.value = THREE.MathUtils.clamp(
      (0.02 + dusk * 0.54 + night * 0.88) * (1 - fog * 0.38),
      0.01,
      0.98
    );
    manorStars.mat.uniforms.uIceIntensity.value = THREE.MathUtils.clamp(
      (0.03 + dusk * 0.12 + night * 0.24) * (1 - fog * 0.34) + lightning * 0.28,
      0.02,
      0.48
    );

    // 6. 远空晨曦微尘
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
 * 公爵府 · 雪瓷玫瑰花园（garden）— 电影级前景框景、古典雕线精修与接触阴影层
 *
 * 严格遵循零 import、零新增 PointLight、不挡中央步行区与 hero/near/props/far 四机位铁律：
 *   1. 前景巴洛克雪瓷玫瑰拱架精修：
 *      - 彻底清除拱柱“红皮鸭蛋/白鹅蛋”与“深蓝扁插片”
 *      - 补建古典垂直雕刻凹槽（Fluting）、多层阶梯柱础（Plinth）与柱头收口
 *      - 换用自然贴合柱面的双股藤蔓 + 密集立体深绿月季叶簇 + 绯红/珊瑚粉/奶白多层卷瓣玫瑰小簇
 *   2. 左右上角霜梅白玫瑰探枝体积化：
 *      - 彻底移除大尺寸竖挂纸帘与侧立平面纸片，改用缩小细碎的微穹顶立体交叉小枝叶团（0 侧视扁纸条、0 黑洞花片）
 *   3. 中景建筑立面去重叠：
 *      - 仅对礼拜堂门洞、起居室落地门、餐厅侧门、练武场石拱门施加单一紧贴墙体的古典斜角拱框与拱心石
 *      - 移除撞穿主宅二层窗户的冗余哥特拱与重复彩窗外环
 *   4. 地坪晴雨分层与全场冷灰蓝羽化接触阴影：
 *      - 4 处地面露珠镜滩仅雨天显现，晴天保持干净雪瓷石板漫反射
 *      - 全部建筑、喷泉、凉亭、长椅、欧式柱灯与路灯精准按地坪高度补齐冷灰蓝柔和椭圆接触阴影
 *   5. 大幅精简柔化晨光浮尘，告别满屏浮噪白点
 */

function makeNearRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 圆润贝塞尔勺形弧曲花瓣原型（彻底替代方角折纸 PlaneGeometry） */
function buildNearRoundedPetalProto(THREE, pw, ph, cupDepth, curlBack = 0.0) {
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

/** 精致多环微卷圆润弧形花瓣立体玫瑰花簇（3 环 15 片贝塞尔圆头勺形瓣 + 柔和花心渐变 + 球面法线！） */
function createNearRoseBloomGeo(THREE, tracker, H) {
  const positions = [];
  const colors = [];
  const indices = [];

  const tmpV = new THREE.Vector3();
  const petalMat = new THREE.Matrix4();
  const qRot = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const sVec = new THREE.Vector3(1, 1, 1);
  const tVec = new THREE.Vector3();

  const rings = [
    { count: 4, r: 0.015, pw: 0.056, ph: 0.068, tilt: 0.36, yOff: 0.018, angOff: 0.0, cup: 0.018, shade: 0.78 },
    { count: 5, r: 0.034, pw: 0.078, ph: 0.090, tilt: 0.80, yOff: 0.008, angOff: 0.34, cup: 0.022, shade: 0.94 },
    { count: 6, r: 0.052, pw: 0.094, ph: 0.100, tilt: 1.20, yOff: -0.002, angOff: 0.66, cup: 0.024, shade: 1.05 },
  ];

  // 底部 5 片贴合花托的小绿萼片与短花梗（锚点在原点 y=0，直接稳插实心藤条无浮空断口）
  const calyxProto = new THREE.ConeGeometry(0.026, 0.038, 6);
  calyxProto.rotateX(Math.PI);
  const cPos = calyxProto.attributes.position;
  const cIdx = calyxProto.index ? calyxProto.index.array : null;
  for (let vi = 0; vi < cPos.count; vi++) {
    positions.push(cPos.getX(vi), cPos.getY(vi) - 0.004, cPos.getZ(vi));
    colors.push(0.28, 0.46, 0.24);
  }
  if (cIdx) {
    for (let ii = 0; ii < cIdx.length; ii++) indices.push(cIdx[ii]);
  } else {
    for (let ii = 0; ii < cPos.count; ii++) indices.push(ii);
  }
  calyxProto.dispose();

  for (let ri = 0; ri < rings.length; ri++) {
    const rg = rings[ri];
    const proto = buildNearRoundedPetalProto(THREE, rg.pw, rg.ph, rg.cup, rg.cup * 0.26);
    const bPos = proto.attributes.position;
    const bIdx = proto.index ? proto.index.array : null;
    for (let k = 0; k < rg.count; k++) {
      const ang = (k / rg.count) * Math.PI * 2 + rg.angOff;
      const vOffset = positions.length / 3;
      eul.set(rg.tilt, ang, 0, 'YXZ');
      qRot.setFromEuler(eul);
      tVec.set(Math.sin(ang) * rg.r, rg.yOff, Math.cos(ang) * rg.r);
      petalMat.compose(tVec, qRot, sVec);

      for (let vi = 0; vi < bPos.count; vi++) {
        const ly = bPos.getY(vi);
        const tipT = Math.max(0, Math.min(1, ly / rg.ph));
        tmpV.set(bPos.getX(vi), ly, bPos.getZ(vi)).applyMatrix4(petalMat);
        positions.push(tmpV.x, tmpV.y, tmpV.z);
        const lum = rg.shade * (0.86 + tipT * 0.20);
        colors.push(Math.min(1.12, lum), Math.min(1.12, lum * 0.98), Math.min(1.12, lum * 0.99));
      }
      if (bIdx) {
        for (let ii = 0; ii < bIdx.length; ii++) indices.push(bIdx[ii] + vOffset);
      } else {
        for (let ii = 0; ii < bPos.count; ii++) indices.push(ii + vOffset);
      }
    }
    proto.dispose();
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  if (H && typeof H.applySphericalFoliageNormals === 'function') {
    H.applySphericalFoliageNormals(geo, { x: 0, y: 0.0, z: 0 }, {
      upBias: 0.06,
      writeVertexAO: false,
    });
  } else {
    geo.computeVertexNormals();
  }
  return geo;
}

/** R8 P0-2：圆润弧弯立体三叶月季复叶簇几何（带实体短叶柄锚点于原点 + 3 片圆润自然下垂卵叶 + 叶脉 UV + 球面法线，0 硬边菱形剪纸片！） */
function createNearRoseLeafClusterGeo(THREE, tracker, H) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.bezierCurveTo(0.034, 0.016, 0.054, 0.058, 0.044, 0.106);
  sh.bezierCurveTo(0.034, 0.138, 0.016, 0.156, 0, 0.162);
  sh.bezierCurveTo(-0.016, 0.156, -0.034, 0.138, -0.044, 0.106);
  sh.bezierCurveTo(-0.054, 0.058, -0.034, 0.016, 0, 0);

  const single = new THREE.ShapeGeometry(sh, 6);
  const sPos = single.attributes.position;
  const sUvs = new Float32Array(sPos.count * 2);
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const t = Math.max(0, Math.min(1, y / 0.162));
    sUvs[i * 2] = Math.max(0, Math.min(1, 0.5 + x / 0.112));
    sUvs[i * 2 + 1] = t;
    // 自然弧形杯弯 + 叶尖柔美下垂拱弧（多段真实 3D 曲面）
    const midribFold = -(x * x) * 4.4;
    const archDroop = Math.sin(t * Math.PI * 0.85) * 0.032 - t * t * 0.056;
    sPos.setZ(i, midribFold + archDroop);
  }
  const sIdx = single.index ? single.index.array : null;

  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const tmpV = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pV = new THREE.Vector3();
  const scV = new THREE.Vector3();

  // 实体短叶柄（锚点严格在原点 0,0,0，直接嵌合在实心藤条表面，0 浮空）
  const petiole = new THREE.CylinderGeometry(0.0042, 0.0062, 0.052, 5);
  petiole.translate(0, 0.024, 0);
  const ptPos = petiole.attributes.position;
  const ptIdx = petiole.index ? petiole.index.array : null;
  for (let vi = 0; vi < ptPos.count; vi++) {
    positions.push(ptPos.getX(vi), ptPos.getY(vi), ptPos.getZ(vi));
    uvs.push(0.5, 0.08);
    colors.push(0.52, 0.64, 0.48);
  }
  if (ptIdx) {
    for (let ii = 0; ii < ptIdx.length; ii++) indices.push(ptIdx[ii]);
  } else {
    for (let ii = 0; ii < ptPos.count; ii++) indices.push(ii);
  }
  petiole.dispose();

  const leaflets = [
    { pos: [0, 0.044, 0.006], rot: [0.32, 0, 0], sc: 1.04, shade: 1.04 },
    { pos: [-0.016, 0.024, 0.002], rot: [0.54, 0.38, 0.92], sc: 0.82, shade: 0.90 },
    { pos: [0.016, 0.024, 0.002], rot: [0.54, -0.38, -0.92], sc: 0.82, shade: 0.90 },
  ];

  for (let li = 0; li < leaflets.length; li++) {
    const lf = leaflets[li];
    const vOff = positions.length / 3;
    e.set(lf.rot[0], lf.rot[1], lf.rot[2], 'YXZ');
    q.setFromEuler(e);
    pV.set(lf.pos[0], lf.pos[1], lf.pos[2]);
    scV.setScalar(lf.sc);
    m4.compose(pV, q, scV);

    for (let vi = 0; vi < sPos.count; vi++) {
      tmpV.set(sPos.getX(vi), sPos.getY(vi), sPos.getZ(vi)).applyMatrix4(m4);
      positions.push(tmpV.x, tmpV.y, tmpV.z);
      const u = sUvs[vi * 2];
      const v = sUvs[vi * 2 + 1];
      uvs.push(u, v);
      const grad = lf.shade * (0.76 + v * 0.30);
      colors.push(Math.min(1.10, grad * 0.94), Math.min(1.12, grad * 1.03), Math.min(1.06, grad * 0.92));
    }
    if (sIdx) {
      for (let ii = 0; ii < sIdx.length; ii++) indices.push(sIdx[ii] + vOff);
    } else {
      for (let ii = 0; ii < sPos.count; ii++) indices.push(ii + vOff);
    }
  }

  single.dispose();
  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  if (H && typeof H.applySphericalFoliageNormals === 'function') {
    H.applySphericalFoliageNormals(geo, { x: 0, y: 0.04, z: -0.06 }, {
      upBias: 0.12,
      writeVertexAO: false,
    });
  } else {
    geo.computeVertexNormals();
  }
  return geo;
}

/** 手绘植物叶脉与明暗渐变贴图（用于攀爬玫瑰叶，彻底消除雪瓷柱上的硬边剪纸感！） */
function createNearLeafVeinTex(THREE, tracker) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 128;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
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

/** 缩小细碎的微穹顶立体交叉小枝叶团几何（球面法线转移 + 柔光体积 AO，配合掠角淡隐彻底告别纸片！） */
function createCrossedMicroSprigGeo(THREE, tracker, w = 0.52, h = 0.48, H = null) {
  const planes = [
    { ry: 0, rx: 0.18, rz: 0.08 },
    { ry: 1.26, rx: -0.15, rz: -0.10 },
  ];
  const base = new THREE.PlaneGeometry(w, h, 3, 3);
  const bPos = base.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i) / (w * 0.5);
    const y = bPos.getY(i) / (h * 0.5);
    bPos.setZ(i, (0.32 - (x * x + y * y) * 0.30) * w * 0.30);
  }
  const srcPos = base.attributes.position.array;
  const srcUv = base.attributes.uv.array;
  const srcIdx = base.index.array;
  const vCount = bPos.count;

  const mergedPos = new Float32Array(srcPos.length * planes.length);
  const mergedUv = new Float32Array(srcUv.length * planes.length);
  const mergedIdx = new Uint16Array(srcIdx.length * planes.length);
  const tmpV = new THREE.Vector3();
  const eul = new THREE.Euler();
  const quat = new THREE.Quaternion();

  for (let p = 0; p < planes.length; p++) {
    const cfg = planes[p];
    eul.set(cfg.rx, cfg.ry, cfg.rz, 'YXZ');
    quat.setFromEuler(eul);
    const pOff = p * srcPos.length;
    const uOff = p * srcUv.length;
    const iOff = p * srcIdx.length;
    const vOff = p * vCount;
    for (let vi = 0; vi < vCount; vi++) {
      tmpV.set(srcPos[vi * 3], srcPos[vi * 3 + 1], srcPos[vi * 3 + 2]).applyQuaternion(quat);
      mergedPos[pOff + vi * 3] = tmpV.x;
      mergedPos[pOff + vi * 3 + 1] = tmpV.y;
      mergedPos[pOff + vi * 3 + 2] = tmpV.z;
      mergedUv[uOff + vi * 2] = srcUv[vi * 2];
      mergedUv[uOff + vi * 2 + 1] = srcUv[vi * 2 + 1];
    }
    for (let ii = 0; ii < srcIdx.length; ii++) {
      mergedIdx[iOff + ii] = srcIdx[ii] + vOff;
    }
  }
  base.dispose();

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
  geo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
  if (H && typeof H.applySphericalFoliageNormals === 'function') {
    H.applySphericalFoliageNormals(geo, { x: 0, y: 0, z: 0 }, {
      upBias: h * 0.28,
      innerAO: 0.78,
      outerAO: 1.05,
    });
  } else {
    geo.computeVertexNormals();
  }
  return geo;
}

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

  // 共享 PBR 贴图安全获取（严禁把 worldTex 共享贴图塞进 tracker.tex）
  function safeGetTex(fn) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    try { return fn() || null; } catch (_) { return null; }
  }
  const rawCarvedMarble = safeGetTex(() => worldTex && typeof worldTex.carvedMarble === 'function' && worldTex.carvedMarble());
  const marbleMap = rawCarvedMarble && rawCarvedMarble.isTexture ? rawCarvedMarble : (rawCarvedMarble && rawCarvedMarble.map) || null;
  const marbleNorm = (rawCarvedMarble && (rawCarvedMarble.userData && rawCarvedMarble.userData.normalMap || rawCarvedMarble.normalMap))
    || safeGetTex(() => worldTex && worldTex.normals && worldTex.normals.marble) || null;
  const marbleRough = (rawCarvedMarble && (rawCarvedMarble.userData && rawCarvedMarble.userData.roughnessMap || rawCarvedMarble.roughnessMap))
    || safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble) || null;
  const bumpIron = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.iron);
  const roughIron = safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.iron);
  const bumpWood = safeGetTex(() => worldTex && worldTex.bumps && worldTex.bumps.wood);

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4f8fe,
    map: marbleMap,
    normalMap: marbleNorm,
    normalScale: marbleNorm ? new THREE.Vector2(0.28, 0.28) : undefined,
    roughnessMap: marbleRough,
    roughness: 0.48,
    metalness: 0.05,
  }));

  const stoneTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe2ebf6,
    map: marbleMap,
    normalMap: marbleNorm,
    normalScale: marbleNorm ? new THREE.Vector2(0.32, 0.32) : undefined,
    roughnessMap: marbleRough,
    roughness: 0.56,
    metalness: 0.06,
  }));

  const fluteShadowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcad8eb,
    roughness: 0.62,
    metalness: 0.04,
  }));

  // 深青铁艺 + 温润香槟淡金
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x24344c,
    bumpMap: bumpIron,
    bumpScale: 0.014,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.78,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0d998,
    roughness: 0.30,
    metalness: 0.66,
  }));

  const plumBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x563c32,
    bumpMap: bumpWood,
    bumpScale: 0.022,
    roughness: 0.86,
    metalness: 0.02,
  }));

  const vineStemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x285b35,
    roughness: 0.82,
    metalness: 0.02,
  }));

  const sconceGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff7df,
    emissive: new THREE.Color(0xffd280),
    emissiveIntensity: 0.55,
    roughness: 0.20,
    transparent: true,
    opacity: 0.88,
  }));

  const nearLeafVeinTex = createNearLeafVeinTex(THREE, tracker);
  const roseLeafClusterGeo = createNearRoseLeafClusterGeo(THREE, tracker, H);
  const roseLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: nearLeafVeinTex,
    vertexColors: true,
    alphaTest: 0.28,
    roughness: 0.66,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(roseLeafMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xdff7b8,
      sssStrength: 0.36,
      cacheTag: 'near_arch_leaf_v2',
    });
  }

  const roseBloomGeo = createNearRoseBloomGeo(THREE, tracker, H);
  const roseBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0x521222),
    emissiveIntensity: 0.06,
    roughness: 0.48,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(roseBloomMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xffe4ec,
      sssStrength: 0.34,
      cacheTag: 'near_arch_rose',
    });
  }

  const maskedLowPolyObjs = [];
  const boughSwayers = [];
  const shrubAnimators = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const gothicArchAnimators = [];
  const sconceHaloMats = [];
  const nearGlowTex = safeGetTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());

  /* ==========================================================================
   * 【零】可逆检查并掩隐任何遗留粗糙圆锥占位物（严禁碰交互/出口/NPC，dispose 100% 还原）
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const rootChildren = built.group.children;
    for (let i = 0; i < rootChildren.length; i++) {
      const child = rootChildren[i];
      if (!child || !child.position) continue;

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
    }
  }

  /* ==========================================================================
   * 【一】前景巴洛克雪瓷玫瑰拱架（无红鸭蛋/白鹅蛋/深蓝插片，补全竖向雕刻凹槽与柱础）
   * ========================================================================== */
  const fgGroup = new THREE.Group();
  fgGroup.name = 'garden_foreground_frame';
  group.add(fgGroup);

  const tmpObj = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  function buildInstanced(targetGroup, geo, mat, list, applyFn, trackGeo = true) {
    if (!list.length) return null;
    const gUse = trackGeo ? tracker.geo(geo) : geo;
    const inst = new THREE.InstancedMesh(gUse, mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i], i, inst);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    targetGroup.add(inst);
    return inst;
  }

  // 共享精细雕花凹槽立柱条与阶梯柱础轮廓
  const fluteStripGeo = tracker.geo(new THREE.BoxGeometry(0.032, 1.0, 0.008));
  const colPlinthBotGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.18, 0.72));
  const colPlinthMidGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.14, 0.62));
  const colPlinthTopGeo = tracker.geo(new THREE.BoxGeometry(0.48, 0.09, 0.54));
  const colCapAbacusGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.12, 0.62));
  const colCapNeckGeo = tracker.geo(new THREE.BoxGeometry(0.48, 0.09, 0.54));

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
    const wingRng = makeNearRng(seed * 97 + 13);

    // 1. 斜角精雕雪瓷石拱骨架（关闭 pillarBases，彻底消除圆形柱头/柱础从方柱鼓出穿模！）
    const arch = H.createExtrudedGothicArch(tracker, {
      width,
      height,
      frameWidth,
      depth,
      springRatio: 0.60,
      color: 0xf2f7fd,
      accentColor: 0xf0d998,
      tracery: false,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    wing.add(arch);

    // 精确同步 createExtrudedGothicArch 真实石雕外包络（含斜角与内凹券阶）
    const innerHalfW = Math.max(0.45, width * 0.5);
    const fw = Math.max(0.14, frameWidth);
    const outerHalfW = innerHalfW + fw;
    const springY = Math.max(0.5, height * 0.60);
    const outerApexY = Math.max(springY + 0.6, height);
    const innerApexY = Math.max(springY + 0.35, outerApexY - fw * 1.15);
    const innerRise = innerApexY - springY;
    const halfSpan = innerHalfW + fw * 0.5;
    const bevelX = Math.min(0.055, fw * 0.18);
    const bevelZ = Math.min(0.065, depth * 0.16);
    const stepHalfZ = (depth * 1.16) * 0.5 + 0.032;
    const trueHalfX = fw * 0.5 + bevelX;
    const trueHalfZ = Math.max(depth * 0.5 + bevelZ, stepHalfZ);

    // 2. 双柱古典垂直雕刻凹槽（Fluting）+ 多层阶梯柱础收口 + 柱头线脚
    const fluteBotY = 0.78;
    const fluteTopY = springY - 0.19;
    const fluteH = Math.max(1.2, fluteTopY - fluteBotY);
    const fluteMidY = (fluteBotY + fluteTopY) * 0.5;
    const fluteFaceZ = trueHalfZ + 0.002;
    [-halfSpan, halfSpan].forEach((px) => {
      // 多层阶梯古典柱础收口（Plinth + Base Moldings）
      const pBot = new THREE.Mesh(colPlinthBotGeo, stoneTrimMat);
      pBot.position.set(px, 0.44, 0);
      const pMid = new THREE.Mesh(colPlinthMidGeo, porcelainMat);
      pMid.position.set(px, 0.59, 0);
      const pTop = new THREE.Mesh(colPlinthTopGeo, stoneTrimMat);
      pTop.position.set(px, 0.70, 0);
      const pGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.028, 0.56)), goldMat);
      pGold.position.set(px, 0.755, 0);

      // 古典柱头托盘与淡金颈线
      const cNeck = new THREE.Mesh(colCapNeckGeo, stoneTrimMat);
      cNeck.position.set(px, springY - 0.14, 0);
      const cGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.030, 0.56)), goldMat);
      cGold.position.set(px, springY - 0.08, 0);
      const cAbacus = new THREE.Mesh(colCapAbacusGeo, porcelainMat);
      cAbacus.position.set(px, springY + 0.01, 0);
      wing.add(pBot, pMid, pTop, pGold, cNeck, cGold, cAbacus);

      // 柱身前后两面 4 条古典垂直雕刻凹槽（严格贴合 trueHalfZ + 0.002，起止严避柱础与柱头）
      for (let f = -1.5; f <= 1.5; f += 1) {
        const fx = px + f * 0.072;
        const flFront = new THREE.Mesh(fluteStripGeo, fluteShadowMat);
        flFront.scale.y = fluteH;
        flFront.position.set(fx, fluteMidY, fluteFaceZ);
        const flBack = new THREE.Mesh(fluteStripGeo, fluteShadowMat);
        flBack.scale.y = fluteH;
        flBack.position.set(fx, fluteMidY, -fluteFaceZ);
        wing.add(flFront, flBack);
      }
    });

    // 3. 巴洛克双层雪瓷雕花石墩底座 + 柔和冷灰蓝接触阴影
    const spanW = width + frameWidth * 2 + 0.56;
    const basePlinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.28, depth + 0.54)),
      stoneTrimMat
    );
    basePlinth.position.set(0, 0.14, 0);
    basePlinth.receiveShadow = true;

    const baseCap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.14, 0.10, depth + 0.66)),
      porcelainMat
    );
    baseCap.position.set(0, 0.33, 0);
    baseCap.receiveShadow = true;

    const wingShadow = H.createContactShadowDecal(tracker, {
      w: spanW + 0.95,
      d: depth + 1.35,
      opacity: 0.36,
      y: 0.012,
      color: 0x243859,
      shape: 'oval',
    });
    wing.add(basePlinth, baseCap, wingShadow);

    // 4. 精确匹配哥特二次贝塞尔尖拱的对称双段锻铁内衬肋（内缩 0.03m，彻底取代穿洞半圆铁管！）
    const ironInset = 0.03;
    const ironHalfW = Math.max(0.35, innerHalfW - ironInset);
    const ironApexY = Math.max(springY + 0.30, innerApexY - ironInset);
    const ironRise = ironApexY - springY;
    [-1, 1].forEach((sideSign) => {
      const ribPts = [];
      const p0x = sideSign * ironHalfW;
      const p0y = springY;
      const p1x = sideSign * ironHalfW;
      const p1y = springY + ironRise * 0.62;
      const p2x = 0;
      const p2y = ironApexY;
      const segSamples = 18;
      for (let s = 0; s <= segSamples; s++) {
        const u = s / segSamples;
        const omt = 1 - u;
        const bx = omt * omt * p0x + 2 * omt * u * p1x + u * u * p2x;
        const by = omt * omt * p0y + 2 * omt * u * p1y + u * u * p2y;
        ribPts.push(new THREE.Vector3(bx, by, 0));
      }
      const ribCurve = new THREE.CatmullRomCurve3(ribPts, false, 'centripetal');
      wing.add(new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(ribCurve, 24, 0.024, 8, false)),
        ironMat
      ));
    });
    const apexIronBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 0)), goldMat);
    apexIronBoss.position.set(0, ironApexY, 0);
    wing.add(apexIronBoss);

    const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.048, 0.062)), ironMat);
    railTop.position.set(0, 0.96, 0);
    const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.042, 0.056)), ironMat);
    railBot.position.set(0, 0.48, 0);
    wing.add(railTop, railBot);

    const scrollGeo = tracker.geo(new THREE.TorusGeometry(0.155, 0.016, 6, 16));
    const picketGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, 0.48, 6));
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

    // 5. 圆角矩形 + 三维底座阶梯精确 SDF 贴面攀爬玫瑰藤（从地面 y=0.02 平滑攀援入土，0 穿石柱、0 浮空、0 反扎入大理石叶片！）
    const innerSign = x < 0 ? 1 : -1;
    const jambX = innerSign * halfSpan;
    const cornerR = 0.045;
    const neckHalfX = Math.max(trueHalfX, 0.52 * 0.5);
    const neckHalfZ = Math.max(trueHalfZ, 0.56 * 0.5);
    const capHalfX = Math.max(trueHalfX, 0.58 * 0.5);
    const capHalfZ = Math.max(trueHalfZ, 0.62 * 0.5);
    const plinthBotHalfX = Math.max(trueHalfX, 0.34);
    const plinthBotHalfZ = Math.max(trueHalfZ, 0.37);
    const plinthMidHalfX = Math.max(trueHalfX, 0.29);
    const plinthMidHalfZ = Math.max(trueHalfZ, 0.32);
    const plinthTopHalfX = Math.max(trueHalfX, 0.255);
    const basePlinthHalfZ = (depth + 0.54) * 0.5;
    const baseCapHalfZ = (depth + 0.66) * 0.5;

    // 底部 6 级石雕底座/柱础实心盒包络（含 pBot 0.34×0.37 裕度），用于精确 3D SDF 零穿石外推
    const lowerStoneBoxes = [
      { cx: 0, cy: 0.14, cz: 0, hx: spanW * 0.5, hy: 0.14, hz: basePlinthHalfZ },
      { cx: 0, cy: 0.33, cz: 0, hx: (spanW + 0.14) * 0.5, hy: 0.05, hz: baseCapHalfZ },
      { cx: jambX, cy: 0.44, cz: 0, hx: plinthBotHalfX, hy: 0.095, hz: plinthBotHalfZ },
      { cx: jambX, cy: 0.59, cz: 0, hx: plinthMidHalfX, hy: 0.075, hz: plinthMidHalfZ },
      { cx: jambX, cy: 0.70, cz: 0, hx: 0.25, hy: 0.050, hz: 0.28 },
      { cx: jambX, cy: 0.755, cz: 0, hx: 0.26, hy: 0.018, hz: 0.29 },
    ];

    const evalBoxSDF3D = (px, py, pz, b) => {
      const dx = px - b.cx;
      const dy = py - b.cy;
      const dz = pz - b.cz;
      const qx = Math.abs(dx) - b.hx;
      const qy = Math.abs(dy) - b.hy;
      const qz = Math.abs(dz) - b.hz;
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const oz = Math.max(qz, 0);
      const outLen = Math.hypot(ox, oy, oz);
      const sdf = outLen + Math.min(Math.max(qx, qy, qz), 0);
      let nx = 0, ny = 0, nz = 0;
      if (outLen > 1e-6) {
        nx = (dx >= 0 ? 1 : -1) * (ox / outLen);
        ny = (dy >= 0 ? 1 : -1) * (oy / outLen);
        nz = (dz >= 0 ? 1 : -1) * (oz / outLen);
      } else if (qx >= qy && qx >= qz) {
        nx = dx >= 0 ? 1 : -1;
      } else if (qy >= qz) {
        ny = dy >= 0 ? 1 : -1;
      } else {
        nz = dz >= 0 ? 1 : -1;
      }
      return { sdf, nx, ny, nz };
    };

    // 含下部柱础阶梯外扩段（pBot 0.34×0.37 / pMid / pTop / pGold）与上部柱头外扩段（cNeck / cGold / cAbacus）的精确半宽/半深包络函数
    const pillarHalfExtentsAtY = (yVal) => {
      if (yVal <= 0.535) {
        return { hx: plinthBotHalfX, hz: plinthBotHalfZ };
      }
      if (yVal < 0.565) {
        const u = (yVal - 0.535) / 0.030;
        const s = u * u * (3 - 2 * u);
        return {
          hx: plinthBotHalfX + (plinthMidHalfX - plinthBotHalfX) * s,
          hz: plinthBotHalfZ + (plinthMidHalfZ - plinthBotHalfZ) * s,
        };
      }
      if (yVal <= 0.665) {
        return { hx: plinthMidHalfX, hz: plinthMidHalfZ };
      }
      if (yVal < 0.695) {
        const u = (yVal - 0.665) / 0.030;
        const s = u * u * (3 - 2 * u);
        return {
          hx: plinthMidHalfX + (plinthTopHalfX - plinthMidHalfX) * s,
          hz: plinthMidHalfZ + (trueHalfZ - plinthMidHalfZ) * s,
        };
      }
      if (yVal <= 0.772) {
        return { hx: plinthTopHalfX, hz: trueHalfZ };
      }
      if (yVal < 0.792) {
        const u = (yVal - 0.772) / 0.020;
        const s = u * u * (3 - 2 * u);
        return {
          hx: plinthTopHalfX + (trueHalfX - plinthTopHalfX) * s,
          hz: trueHalfZ,
        };
      }
      if (yVal >= springY - 0.06 && yVal <= springY + 0.085) {
        return { hx: capHalfX, hz: capHalfZ };
      }
      if (yVal >= springY - 0.115 && yVal < springY - 0.06) {
        const u = (yVal - (springY - 0.115)) / 0.055;
        const s = u * u * (3 - 2 * u);
        return {
          hx: neckHalfX + (capHalfX - neckHalfX) * s,
          hz: neckHalfZ + (capHalfZ - neckHalfZ) * s,
        };
      }
      if (yVal >= springY - 0.195 && yVal < springY - 0.115) {
        return { hx: neckHalfX, hz: neckHalfZ };
      }
      if (yVal >= springY - 0.245 && yVal < springY - 0.195) {
        const u = (yVal - (springY - 0.245)) / 0.050;
        const s = u * u * (3 - 2 * u);
        return {
          hx: trueHalfX + (neckHalfX - trueHalfX) * s,
          hz: trueHalfZ + (neckHalfZ - trueHalfZ) * s,
        };
      }
      if (yVal > springY + 0.085 && yVal <= springY + 0.15) {
        const u = 1 - (yVal - (springY + 0.085)) / 0.065;
        const s = u * u * (3 - 2 * u);
        return {
          hx: trueHalfX + (capHalfX - trueHalfX) * s,
          hz: trueHalfZ + (capHalfZ - trueHalfZ) * s,
        };
      }
      return { hx: trueHalfX, hz: trueHalfZ };
    };

    // 精确圆角矩形 SDF 与解析外法线计算
    const evalPillarSDF = (lx, lz, yVal) => {
      const { hx, hz } = pillarHalfExtentsAtY(yVal);
      const bx = Math.max(0.02, hx - cornerR);
      const bz = Math.max(0.02, hz - cornerR);
      const qx = Math.abs(lx) - bx;
      const qz = Math.abs(lz) - bz;
      const ox = Math.max(qx, 0);
      const oz = Math.max(qz, 0);
      const sdf = Math.hypot(ox, oz) + Math.min(Math.max(qx, qz), 0) - cornerR;
      let nx, nz;
      if (ox > 1e-6 || oz > 1e-6) {
        const len = Math.hypot(ox, oz) || 1;
        nx = (lx >= 0 ? 1 : -1) * (ox / len);
        nz = (lz >= 0 ? 1 : -1) * (oz / len);
      } else if (qx > qz) {
        nx = lx >= 0 ? 1 : -1;
        nz = 0;
      } else {
        nx = 0;
        nz = lz >= 0 ? 1 : -1;
      }
      return { sdf, nx, nz };
    };

    // 精确圆角矩形贴面采样：射线与包络矩形求交后沿核心盒外推 cornerR + offset，处处 SDF === offset
    const samplePillarSurface = (ang, yVal, offset) => {
      const { hx, hz } = pillarHalfExtentsAtY(yVal);
      const bx = Math.max(0.02, hx - cornerR);
      const bz = Math.max(0.02, hz - cornerR);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const tx = Math.abs(ca) > 1e-6 ? hx / Math.abs(ca) : 1e9;
      const tz = Math.abs(sa) > 1e-6 ? hz / Math.abs(sa) : 1e9;
      const tBox = Math.min(tx, tz);
      const px0 = ca * tBox;
      const pz0 = sa * tBox;
      const cx = Math.max(-bx, Math.min(bx, px0));
      const cz = Math.max(-bz, Math.min(bz, pz0));
      let dx = px0 - cx;
      let dz = pz0 - cz;
      const dLen = Math.hypot(dx, dz);
      if (dLen > 1e-6) {
        dx /= dLen;
        dz /= dLen;
      } else {
        dx = Math.abs(ca) >= Math.abs(sa) ? (ca >= 0 ? 1 : -1) : 0;
        dz = dx === 0 ? (sa >= 0 ? 1 : -1) : 0;
      }
      const rOut = cornerR + offset;
      return new THREE.Vector3(jambX + cx + dx * rOut, yVal, cz + dz * rOut);
    };

    // 精确匹配哥特二次贝塞尔尖拱中线的拱肩贴面采样（az 严格位于 trueHalfZ + tubeR * 0.92 + 0.006）
    const midArchHalfW = halfSpan;
    const midArchApexY = (outerApexY + innerApexY) * 0.5;
    const midArchRise = midArchApexY - springY;
    const sampleArchShoulder = (u, tubeR = 0.024, radialBias = 0.0) => {
      const s = Math.max(0, Math.min(1, u));
      const omt = 1 - s;
      const p0x = innerSign * (midArchHalfW + radialBias);
      const p0y = springY + 0.085;
      const p1x = innerSign * (midArchHalfW + radialBias);
      const p1y = p0y + (midArchRise + radialBias * 0.45) * 0.62;
      const p2x = 0;
      const p2y = midArchApexY + radialBias * 0.40;
      const ax = omt * omt * p0x + 2 * omt * s * p1x + s * s * p2x;
      const ay = omt * omt * p0y + 2 * omt * s * p1y + s * s * p2y;
      const { hz } = pillarHalfExtentsAtY(ay);
      const az = Math.max(trueHalfZ, hz) + tubeR * 0.92 + 0.006;
      return new THREE.Vector3(ax, ay, az);
    };

    // 后置圆角矩形 + 三维石雕底座阶梯 SDF 外推保护：对样条重采样后逐点校验，数学 100% 保证零穿石！
    const buildSdfProtectedVine = (rawPts, tubeR, resampleCount = 96) => {
      const baseCurve = new THREE.CatmullRomCurve3(rawPts, false, 'centripetal');
      const minPillarClear = tubeR * 0.98 + 0.006;
      const minArchZ = trueHalfZ + tubeR * 0.92 + 0.006;
      const safePts = [];
      for (let i = 0; i <= resampleCount; i++) {
        const pt = baseCurve.getPoint(i / resampleCount);
        if (pt.y <= springY + 0.14) {
          for (let pass = 0; pass < 2; pass++) {
            if (pt.y >= 0.39) {
              const lx = pt.x - jambX;
              const lz = pt.z;
              const { sdf, nx, nz } = evalPillarSDF(lx, lz, pt.y);
              if (sdf < minPillarClear) {
                const push = minPillarClear - sdf;
                pt.x += nx * push;
                pt.z += nz * push;
              }
            }
            if (pt.y <= 0.84) {
              for (let bi = 0; bi < lowerStoneBoxes.length; bi++) {
                const res = evalBoxSDF3D(pt.x, pt.y, pt.z, lowerStoneBoxes[bi]);
                if (res.sdf < minPillarClear) {
                  const push = minPillarClear - res.sdf;
                  pt.x += res.nx * push;
                  pt.y = Math.max(0.02, pt.y + res.ny * push);
                  pt.z += res.nz * push;
                }
              }
            }
          }
        } else {
          const { hz } = pillarHalfExtentsAtY(pt.y);
          const reqZ = Math.max(minArchZ, hz + tubeR * 0.92 + 0.006);
          if (pt.z < reqZ) pt.z = reqZ;
        }
        safePts.push(pt);
      }
      return new THREE.CatmullRomCurve3(safePts, false, 'centripetal');
    };

    // (a) 主粗木藤（自地面 y=0.02 绕柱础正面与阶梯外缘平滑攀援至 y=0.79，再沿圆角矩形 SDF 紧贴螺旋上拱肩）
    const mainTubeR = 0.024;
    const mainPillarClear = mainTubeR * 0.98 + 0.006;
    const mainVinePts = [];
    const mainBaseLx = -innerSign * 0.15;
    mainVinePts.push(
      new THREE.Vector3(jambX + mainBaseLx * 1.00, 0.020, basePlinthHalfZ + mainPillarClear + 0.024),
      new THREE.Vector3(jambX + mainBaseLx * 0.90, 0.105, basePlinthHalfZ + mainPillarClear + 0.008),
      new THREE.Vector3(jambX + mainBaseLx * 0.80, 0.200, basePlinthHalfZ + mainPillarClear + 0.006),
      new THREE.Vector3(jambX + mainBaseLx * 0.72, 0.272, baseCapHalfZ + mainPillarClear + 0.006),
      new THREE.Vector3(jambX + mainBaseLx * 0.64, 0.335, baseCapHalfZ + mainPillarClear + 0.008),
      new THREE.Vector3(jambX + mainBaseLx * 0.58, 0.408, baseCapHalfZ + mainPillarClear - 0.002),
      new THREE.Vector3(jambX + mainBaseLx * 0.52, 0.418, (baseCapHalfZ + plinthBotHalfZ) * 0.5 + mainPillarClear),
      new THREE.Vector3(jambX + mainBaseLx * 0.45, 0.424, plinthBotHalfZ + mainPillarClear + 0.012),
      new THREE.Vector3(jambX + mainBaseLx * 0.36, 0.485, plinthBotHalfZ + mainPillarClear + 0.004),
      new THREE.Vector3(jambX + mainBaseLx * 0.28, 0.548, plinthBotHalfZ + mainPillarClear),
      new THREE.Vector3(jambX + mainBaseLx * 0.22, 0.578, plinthMidHalfZ + mainPillarClear + 0.005),
      new THREE.Vector3(jambX + mainBaseLx * 0.15, 0.650, plinthMidHalfZ + mainPillarClear + 0.003),
      new THREE.Vector3(jambX + mainBaseLx * 0.10, 0.684, plinthMidHalfZ + mainPillarClear),
      new THREE.Vector3(jambX + mainBaseLx * 0.05, 0.725, trueHalfZ + mainPillarClear + 0.004),
      new THREE.Vector3(jambX + mainBaseLx * 0.02, 0.762, trueHalfZ + mainPillarClear + 0.002)
    );
    const mainPillarN = 56;
    const mainStartAng = Math.PI * 0.50;
    const mainEndAng = Math.PI * 0.50 - innerSign * Math.PI * 4.00; // 左右拱镜像对称，严格收于 +Z 正面中心过渡上拱肩
    const mainStartY = 0.79;
    const mainTopY = springY + 0.085;
    for (let k = 0; k <= mainPillarN; k++) {
      const u = k / mainPillarN;
      const ang = mainStartAng + u * (mainEndAng - mainStartAng);
      mainVinePts.push(samplePillarSurface(ang, mainStartY + u * (mainTopY - mainStartY), mainPillarClear));
    }
    const mainArchN = 18;
    for (let k = 1; k <= mainArchN; k++) {
      const u = k / mainArchN;
      mainVinePts.push(sampleArchShoulder(u, mainTubeR, Math.sin(u * Math.PI * 2.0) * 0.035));
    }
    const mainVineCurve = buildSdfProtectedVine(mainVinePts, mainTubeR, 128);
    wing.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainVineCurve, 132, mainTubeR, 7, false)),
      vineStemMat
    ));

    // (b) 交织副木藤（自地面 y=0.02 沿柱础正面外缘平滑绕上阶梯柱础，再反相贴面螺旋至 +Z 拱肩）
    const subTubeR = 0.015;
    const subPillarClear = subTubeR * 0.98 + 0.006;
    const subVinePts = [];
    subVinePts.push(
      new THREE.Vector3(jambX + innerSign * 0.24, 0.020, basePlinthHalfZ + subPillarClear + 0.022),
      new THREE.Vector3(jambX + innerSign * 0.27, 0.110, basePlinthHalfZ + subPillarClear + 0.006),
      new THREE.Vector3(jambX + innerSign * 0.30, 0.205, basePlinthHalfZ + subPillarClear + 0.006),
      new THREE.Vector3(jambX + innerSign * 0.32, 0.274, baseCapHalfZ + subPillarClear + 0.005),
      new THREE.Vector3(jambX + innerSign * 0.34, 0.335, baseCapHalfZ + subPillarClear + 0.006),
      new THREE.Vector3(jambX + innerSign * 0.36, 0.402, baseCapHalfZ + subPillarClear - 0.002),
      new THREE.Vector3(jambX + innerSign * 0.365, 0.410, (baseCapHalfZ + plinthBotHalfZ) * 0.5 + subPillarClear),
      new THREE.Vector3(jambX + innerSign * 0.365, 0.418, plinthBotHalfZ + subPillarClear + 0.010)
    );
    const subPlinthCornerSteps = [
      [0.46, 0.25],
      [0.52, 0.28],
      [0.57, 0.31],
      [0.63, 0.33],
      [0.68, 0.35],
      [0.73, 0.36],
      [0.76, 0.37],
    ];
    for (let k = 0; k < subPlinthCornerSteps.length; k++) {
      const [sy, angOffPi] = subPlinthCornerSteps[k];
      subVinePts.push(samplePillarSurface(Math.PI * (0.50 - innerSign * angOffPi), sy, subPillarClear));
    }
    const subPillarN = 52;
    const subStartAng = Math.PI * (0.50 - innerSign * 0.38);
    const subEndAng = Math.PI * 0.50 - innerSign * (Math.PI * 4.00 + 0.08);
    const subStartY = 0.79;
    for (let k = 0; k <= subPillarN; k++) {
      const u = k / subPillarN;
      const ang = subStartAng + u * (subEndAng - subStartAng);
      subVinePts.push(samplePillarSurface(ang, subStartY + u * (mainTopY - subStartY), subPillarClear));
    }
    const subArchN = 14;
    for (let k = 1; k <= subArchN; k++) {
      const u = (k / subArchN) * 0.74;
      subVinePts.push(sampleArchShoulder(u, subTubeR, -0.055 + Math.sin(u * Math.PI) * 0.03));
    }
    const subVineCurve = buildSdfProtectedVine(subVinePts, subTubeR, 120);
    wing.add(new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subVineCurve, 120, subTubeR, 6, false)),
      vineStemMat
    ));

    // (c) 2 条贴合拱肩与柱身正面的优雅细支藤（同样过 SDF 外推保护，0 穿石 0 浮空）
    const brATubeR = 0.012;
    const branchStartA = sampleArchShoulder(0.06, brATubeR, 0.02);
    const branchCurveA = buildSdfProtectedVine([
      branchStartA,
      sampleArchShoulder(0.28, brATubeR, 0.08),
      sampleArchShoulder(0.58, brATubeR, 0.10),
      sampleArchShoulder(0.86, brATubeR, 0.04),
    ], brATubeR, 28);
    const brBTubeR = 0.011;
    const brBClear = brBTubeR * 0.98 + 0.006;
    const brBPts = [];
    for (let k = 0; k <= 16; k++) {
      const u = k / 16;
      const ang = (innerSign > 0 ? Math.PI * 0.62 : Math.PI * 0.38) - innerSign * u * 0.56;
      brBPts.push(samplePillarSurface(ang, 1.92 + u * 0.92, brBClear));
    }
    const branchCurveB = buildSdfProtectedVine(brBPts, brBTubeR, 24);
    wing.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(branchCurveA, 28, brATubeR, 6, false)), vineStemMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(branchCurveB, 22, brBTubeR, 5, false)), vineStemMat)
    );

    const leafPalette = [0x265f34, 0x337842, 0x428f4e, 0x204f2b, 0x529e58];
    // 清雅雪瓷白 / 柔樱粉 / 珊瑚粉 / 浅绯玫瑰主调，契合雪瓷玫瑰花园审美
    const rosePalette = [0xfff6f2, 0xf7b2c4, 0xfff0ec, 0xe86c8b, 0xfad2dd, 0xd83b62];
    const leafList = [];
    const bloomList = [];

    const upAxis = new THREE.Vector3(0, 1, 0);
    const tmpNormal = new THREE.Vector3();
    const tmpTangent = new THREE.Vector3();
    const tmpSide = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpRollQ = new THREE.Quaternion();
    const tmpTiltQ = new THREE.Quaternion();
    const tmpMat = new THREE.Matrix4();
    const tmpEuler = new THREE.Euler();

    // 严格使用圆角矩形/阶梯石墩三维解析外法线 n（拱肩取 (0, 0, 1)），杜绝叶片反扎入大理石或石阶！
    function computeArchOutNormal(pt, outVec) {
      if (pt.y > springY + 0.14) {
        return outVec.set(0, 0, 1);
      }
      if (pt.y <= 0.80) {
        let sx = 0, sy = 0, sz = 0, wSum = 0;
        for (let bi = 0; bi < lowerStoneBoxes.length; bi++) {
          const res = evalBoxSDF3D(pt.x, pt.y, pt.z, lowerStoneBoxes[bi]);
          if (res.sdf < 0.14) {
            const w = 1 / Math.max(0.015, Math.max(0, res.sdf));
            sx += res.nx * w;
            sy += Math.max(0, res.ny) * w;
            sz += res.nz * w;
            wSum += w;
          }
        }
        if (wSum > 1e-4) {
          return outVec.set(sx, sy, sz).normalize();
        }
      }
      const { nx, nz } = evalPillarSDF(pt.x - jambX, pt.z, pt.y);
      return outVec.set(nx, 0, nz).normalize();
    }

    function populateAlongVine(curve, leafN, bloomN, stemR, tMin = 0.04, tMax = 0.96) {
      for (let k = 0; k < leafN; k++) {
        const t = tMin + (k / Math.max(1, leafN - 1)) * (tMax - tMin);
        const pt = curve.getPoint(t);
        curve.getTangent(t, tmpTangent);
        computeArchOutNormal(pt, tmpNormal);
        // 叶柄根部严格锚定在 pt + n * (stemR * 0.88)，零穿石、零离体浮空！
        const sideSign = k % 2 === 0 ? 1 : -1;
        tmpSide.crossVectors(tmpNormal, tmpTangent);
        if (tmpSide.lengthSq() < 1e-6) tmpSide.set(0, 1, 0);
        else tmpSide.normalize();
        const anchorOff = stemR * 0.88;
        const ax = pt.x + tmpNormal.x * anchorOff;
        const ay = pt.y + tmpNormal.y * anchorOff;
        const az = pt.z + tmpNormal.z * anchorOff;

        // 复叶 +Y 生长轴强制满足 dot(growDir, n) >= 0.65，严禁任何叶片反扎入大理石！
        const growDir = tmpSide.clone().multiplyScalar(sideSign * 0.36)
          .addScaledVector(tmpNormal, 0.88)
          .addScaledVector(tmpTangent, (wingRng() - 0.5) * 0.24)
          .normalize();
        if (pt.y < 0.25 && growDir.y < -0.10) {
          growDir.y = -0.10;
          growDir.normalize();
        }
        const dotN = growDir.dot(tmpNormal);
        if (dotN < 0.65) {
          growDir.addScaledVector(tmpNormal, 0.72 - dotN).normalize();
        }
        tmpQuat.setFromUnitVectors(upAxis, growDir);
        tmpRollQ.setFromAxisAngle(growDir, (wingRng() - 0.5) * 0.60);
        tmpQuat.premultiply(tmpRollQ);
        tmpEuler.setFromQuaternion(tmpQuat, 'XYZ');

        leafList.push({
          x: ax,
          y: ay,
          z: az,
          rx: tmpEuler.x,
          ry: tmpEuler.y,
          rz: tmpEuler.z,
          sc: 0.78 + wingRng() * 0.34,
          col: leafPalette[Math.floor(wingRng() * leafPalette.length)],
        });
      }

      for (let k = 0; k < bloomN; k++) {
        const t = tMin + 0.04 + (k / Math.max(1, bloomN - 1)) * Math.max(0.08, (tMax - tMin) - 0.08);
        const pt = curve.getPoint(t);
        computeArchOutNormal(pt, tmpNormal);
        // 花萼底座严格按解析外法线稳坐于 pt + n * (stemR * 0.88)，零浮空！
        const pushOut = stemR * 0.88;
        const faceDir = tmpNormal.clone();
        faceDir.y += 0.14;
        faceDir.normalize();
        if (faceDir.dot(tmpNormal) < 0.65) {
          faceDir.copy(tmpNormal);
        }
        tmpQuat.setFromUnitVectors(upAxis, faceDir);
        tmpTiltQ.setFromAxisAngle(faceDir, wingRng() * Math.PI * 2);
        tmpQuat.premultiply(tmpTiltQ);
        tmpEuler.setFromQuaternion(tmpQuat, 'XYZ');

        bloomList.push({
          x: pt.x + tmpNormal.x * pushOut,
          y: pt.y + tmpNormal.y * pushOut,
          z: pt.z + tmpNormal.z * pushOut,
          rx: tmpEuler.x,
          ry: tmpEuler.y,
          rz: tmpEuler.z,
          sc: 0.76 + wingRng() * 0.36,
          col: rosePalette[(k + seed) % rosePalette.length],
        });
      }
    }

    populateAlongVine(mainVineCurve, 52, 15, mainTubeR, 0.03, 0.96);
    populateAlongVine(subVineCurve, 36, 9, subTubeR, 0.03, 0.95);
    populateAlongVine(branchCurveA, 16, 5, brATubeR, 0.08, 0.95);
    populateAlongVine(branchCurveB, 10, 2, brBTubeR, 0.10, 0.92);

    // unused temp var guard
    void tmpMat;

    buildInstanced(wing, roseLeafClusterGeo, roseLeafMat, leafList, (o, it, idx, inst) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx, it.ry, it.rz);
      o.scale.setScalar(it.sc);
      tmpColor.setHex(it.col);
      inst.setColorAt(idx, tmpColor);
    }, false);

    buildInstanced(wing, roseBloomGeo, roseBloomMat, bloomList, (o, it, idx, inst) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx, it.ry, it.rz);
      o.scale.setScalar(it.sc);
      tmpColor.setHex(it.col);
      inst.setColorAt(idx, tmpColor);
    }, false);

    // 6. 内侧柱身精致欧式深青铁艺+淡金挂灯（挂臂稳焊于柱面）
    if (hasLantern) {
      const lx = jambX - innerSign * 0.44;
      const lz = depth * 0.34;
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(jambX - innerSign * 0.175, 3.06, lz),
        new THREE.Vector3(jambX - innerSign * 0.32, 3.16, lz),
        new THREE.Vector3(lx, 3.08, lz),
      ]);
      const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 10, 0.018, 6, false)), ironMat);
      const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.145, 0.15, 6)), ironMat);
      hood.position.set(lx, 3.00, lz);
      const crystal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.08, 0.22, 6)), sconceGlowMat);
      crystal.position.set(lx, 2.82, lz);
      const goldTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.013, 6, 14)), goldMat);
      goldTrim.rotation.x = Math.PI * 0.5;
      goldTrim.position.set(lx, 2.92, lz);
      const baseCup = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.085, 0.08, 6)), ironMat);
      baseCup.rotation.x = Math.PI;
      baseCup.position.set(lx, 2.68, lz);
      const sconceHaloMat = tracker.mat(new THREE.SpriteMaterial({
        map: nearGlowTex || null,
        color: 0xffd584,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sconceHalo = new THREE.Sprite(sconceHaloMat);
      sconceHalo.position.set(lx, 2.82, lz);
      sconceHalo.scale.set(1.08, 1.08, 1);
      sconceHaloMats.push(sconceHaloMat);
      wing.add(arm, hood, crystal, goldTrim, baseCup, sconceHalo);
    }

    fgGroup.add(wing);
    gothicArchAnimators.push(arch);
    return wing;
  }

  // 主画面左右对称前景巴洛克玫瑰拱架（守在 16:9 画面外缘框景，中央视线 100% 通透）
  addBaroqueRoseArchWing(-7.15, fgEdgeZ + 1.55, 0.46, { width: 2.32, height: 6.05, seed: 101 });
  addBaroqueRoseArchWing(7.15, fgEdgeZ + 1.55, -0.46, { width: 2.32, height: 6.05, seed: 201 });

  // 东西远端漫游对称收边拱架
  addBaroqueRoseArchWing(-21.8, fgEdgeZ + 1.40, 0.42, { width: 2.25, height: 5.85, hasLantern: false, seed: 301 });
  addBaroqueRoseArchWing(21.8, fgEdgeZ + 1.40, -0.42, { width: 2.25, height: 5.85, hasLantern: false, seed: 401 });

  // 2. 分段精雕雪瓷石础/深青锻铁鎏金前景矮栏（R9 升级：阶梯石墩、凹框线脚、车床鎏金顶饰、0.98m 标准护栏比例与玫瑰拱净空！）
  const lowRailBays = [
    [-10.25, -8.55],
    [8.55, 10.25],
  ];
  const curbTransforms = [];
  const curbStepTransforms = [];
  const barTransforms = [];
  const picketTransforms = [];
  const finialTransforms = [];
  const scrollTransforms = [];
  const rosetteTransforms = [];
  const postTransforms = [];

  const fgRailZ = 5.15;
  for (let b = 0; b < lowRailBays.length; b++) {
    const [x0, x1] = lowRailBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    curbStepTransforms.push({ x: mid, y: 0.055, z: fgRailZ, sx: len + 0.24, sy: 0.11, sz: 0.38 });
    curbTransforms.push({ x: mid, y: 0.19, z: fgRailZ, sx: len + 0.12, sy: 0.18, sz: 0.30 });
    barTransforms.push({ x: mid, y: 0.94, z: fgRailZ, sx: len, sy: 0.048, sz: 0.06 });
    barTransforms.push({ x: mid, y: 0.78, z: fgRailZ, sx: len, sy: 0.036, sz: 0.048 });
    barTransforms.push({ x: mid, y: 0.38, z: fgRailZ, sx: len, sy: 0.040, sz: 0.052 });
    postTransforms.push({ x: x0, y: 0, z: fgRailZ });
    postTransforms.push({ x: x1, y: 0, z: fgRailZ });

    const pickets = Math.max(5, Math.round(len / 0.34));
    const step = (len - 0.22) / Math.max(1, pickets - 1);
    for (let i = 0; i < pickets; i++) {
      const px = x0 + 0.11 + i * step;
      picketTransforms.push({ x: px, y: 0.66, z: fgRailZ });
      finialTransforms.push({ x: px, y: 1.02, z: fgRailZ });
      if (i < pickets - 1) {
        scrollTransforms.push({ x: px + step * 0.5, y: 0.58, z: fgRailZ });
        rosetteTransforms.push({ x: px + step * 0.5, y: 0.58, z: fgRailZ });
      }
    }
  }

  buildInstanced(fgGroup, new THREE.BoxGeometry(1, 1, 1), stoneTrimMat, curbStepTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(1, 1, 1), porcelainMat, curbTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(1, 1, 1), ironMat, barTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(fgGroup, new THREE.CylinderGeometry(0.015, 0.017, 0.56, 6), ironMat, picketTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  const nearSpearGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.036, 0.036),
    new THREE.Vector2(0.018, 0.082),
    new THREE.Vector2(0.002, 0.125),
  ], 10);
  buildInstanced(fgGroup, nearSpearGeo, goldMat, finialTransforms, (o, it) => {
    o.position.set(it.x, it.y - 0.055, it.z);
  });
  buildInstanced(fgGroup, new THREE.TorusGeometry(0.11, 0.015, 7, 16), ironMat, scrollTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(fgGroup, new THREE.OctahedronGeometry(0.028, 0), goldMat, rosetteTransforms, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  // 多级雕花雪瓷柱墩（阶梯底座 + 凹框柱身 + 鎏金领环 + 倒角柱帽 + 车床鎏金顶饰）
  const fgPostFinialGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.095, 0.035),
    new THREE.Vector2(0.062, 0.075),
    new THREE.Vector2(0.098, 0.14),
    new THREE.Vector2(0.078, 0.20),
    new THREE.Vector2(0.028, 0.27),
    new THREE.Vector2(0.002, 0.31),
  ], 16);
  buildInstanced(fgGroup, new THREE.BoxGeometry(0.42, 0.14, 0.42), stoneTrimMat, postTransforms, (o, it) => {
    o.position.set(it.x, 0.07, it.z);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(0.34, 0.80, 0.34), porcelainMat, postTransforms, (o, it) => {
    o.position.set(it.x, 0.54, it.z);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(0.20, 0.52, 0.36), stoneTrimMat, postTransforms, (o, it) => {
    o.position.set(it.x, 0.54, it.z);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(0.37, 0.028, 0.37), goldMat, postTransforms, (o, it) => {
    o.position.set(it.x, 0.94, it.z);
  });
  buildInstanced(fgGroup, new THREE.BoxGeometry(0.42, 0.08, 0.42), porcelainMat, postTransforms, (o, it) => {
    o.position.set(it.x, 0.99, it.z);
  });
  buildInstanced(fgGroup, fgPostFinialGeo, goldMat, postTransforms, (o, it) => {
    o.position.set(it.x, 1.03, it.z);
  });

  // 3. R8 P0-2：左上/右上实心分叉枝干 + 严锚定 3D 弯叶与多层卷瓣白/粉玫瑰（彻底告别浮空交叉纸片！）
  function addVolumetricCornerBough({ rootX, rootY, rootZ, dirSign, seedBase, reach = 2.65 }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);
    const rng = makeNearRng(seedBase * 137 + 29);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.45, 0.18),
      new THREE.Vector3(dirSign * reach * 0.36, 0.18, 0.04),
      new THREE.Vector3(dirSign * reach * 0.72, -0.10, -0.10),
      new THREE.Vector3(dirSign * reach, -0.24, -0.18),
    ]);
    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.28, 0.14, 0.04),
      new THREE.Vector3(dirSign * reach * 0.58, -0.34, -0.22),
      new THREE.Vector3(dirSign * reach * 0.82, -0.52, -0.30),
    ]);
    const twigA = new THREE.CatmullRomCurve3([
      mainCurve.getPoint(0.54),
      new THREE.Vector3(dirSign * reach * 0.74, 0.16, -0.02),
      new THREE.Vector3(dirSign * reach * 0.94, 0.04, -0.08),
    ]);
    const twigB = new THREE.CatmullRomCurve3([
      subCurve.getPoint(0.42),
      new THREE.Vector3(dirSign * reach * 0.56, -0.56, -0.06),
      new THREE.Vector3(dirSign * reach * 0.72, -0.70, -0.10),
    ]);
    pivot.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainCurve, 18, 0.058, 7, false)), plumBarkMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subCurve, 14, 0.036, 6, false)), plumBarkMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(twigA, 10, 0.022, 6, false)), plumBarkMat),
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(twigB, 10, 0.020, 6, false)), plumBarkMat)
    );

    const boughLeaves = [];
    const cornerBlooms = [];
    const greenColors = [0x2a6938, 0x3a8248, 0x529c56, 0x6cb468];
    const roseCols = [0xfff6f4, 0xf8bccb, 0xffecee, 0xe87a98, 0xfff9f6];
    const upV = new THREE.Vector3(0, 1, 0);
    const dirV = new THREE.Vector3();
    const qV = new THREE.Quaternion();
    const eV = new THREE.Euler();

    const branches = [
      { curve: mainCurve, r: 0.045, leaves: 24, blooms: 10 },
      { curve: subCurve, r: 0.030, leaves: 16, blooms: 7 },
      { curve: twigA, r: 0.018, leaves: 12, blooms: 6 },
      { curve: twigB, r: 0.016, leaves: 10, blooms: 5 },
    ];
    for (let bi = 0; bi < branches.length; bi++) {
      const br = branches[bi];
      for (let i = 0; i < br.leaves; i++) {
        const t = 0.14 + (i / Math.max(1, br.leaves - 1)) * 0.84;
        const pt = br.curve.getPoint(t);
        const ang = i * 2.39996 + rng() * 0.5;
        dirV.set(Math.cos(ang) * 0.65, Math.sin(ang) * 0.55 - 0.15, 0.52).normalize();
        qV.setFromUnitVectors(upV, dirV);
        eV.setFromQuaternion(qV, 'XYZ');
        boughLeaves.push({
          x: pt.x + dirV.x * br.r,
          y: pt.y + dirV.y * br.r,
          z: pt.z + dirV.z * br.r,
          rx: eV.x,
          ry: eV.y,
          rz: eV.z,
          sc: 1.05 + rng() * 0.45,
          col: greenColors[Math.floor(rng() * greenColors.length)],
        });
      }
      for (let i = 0; i < br.blooms; i++) {
        const t = 0.18 + (i / Math.max(1, br.blooms - 1)) * 0.80;
        const pt = br.curve.getPoint(t);
        const ang = i * 2.39996 + 0.9;
        dirV.set(Math.cos(ang) * 0.42, Math.sin(ang) * 0.45 - 0.12, 0.78).normalize();
        qV.setFromUnitVectors(upV, dirV);
        eV.setFromQuaternion(qV, 'XYZ');
        cornerBlooms.push({
          x: pt.x + dirV.x * (br.r + 0.014),
          y: pt.y + dirV.y * (br.r + 0.014),
          z: pt.z + dirV.z * (br.r + 0.014),
          rx: eV.x,
          ry: eV.y,
          rz: eV.z,
          sc: 1.05 + rng() * 0.52,
          col: roseCols[(i + bi) % roseCols.length],
        });
      }
    }

    buildInstanced(pivot, roseLeafClusterGeo, roseLeafMat, boughLeaves, (o, it, idx, inst) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx, it.ry, it.rz);
      o.scale.setScalar(it.sc);
      tmpColor.setHex(it.col);
      inst.setColorAt(idx, tmpColor);
    }, false);

    buildInstanced(pivot, roseBloomGeo, roseBloomMat, cornerBlooms, (o, it, idx, inst) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx, it.ry, it.rz);
      o.scale.setScalar(it.sc);
      tmpColor.setHex(it.col);
      inst.setColorAt(idx, tmpColor);
    }, false);

    fgGroup.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上角与右上角精致探枝（严格控制探入深度，远离右侧树冠不产生杂乱垂帘）
  addVolumetricCornerBough({ rootX: -9.10, rootY: 6.45, rootZ: 6.10, dirSign: 1, seedBase: 111, reach: 2.55 });
  addVolumetricCornerBough({ rootX: 9.10, rootY: 6.45, rootZ: 6.10, dirSign: -1, seedBase: 211, reach: 2.55 });
  addVolumetricCornerBough({ rootX: -23.4, rootY: 6.10, rootZ: 5.75, dirSign: 1, seedBase: 311, reach: 2.45 });
  addVolumetricCornerBough({ rootX: 23.4, rootY: 6.10, rootZ: 5.75, dirSign: -1, seedBase: 411, reach: 2.45 });

  // R8 P0-2：前景拱门外侧高密 3D 弯叶花灌木（深绿缩容暗核心 + 92 枚立体弯叶簇 + 20 朵卷瓣白/粉玫瑰，彻底告别塑料球与棱球内核！）
  const shrubDarkCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x245634,
    roughness: 0.94,
    metalness: 0.0,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(shrubDarkCoreMat, {
      grazingFade: false,
      doubleSideSphericalNormal: false,
      sssColor: 0x9fd87a,
      sssStrength: 0.22,
      cacheTag: 'near_shrub_core_sss',
    });
  }
  const shrubCorePartGeo = tracker.geo(new THREE.SphereGeometry(0.18, 12, 8));
  function buildNearLushRoseShrub(bx, bz, palette, seed) {
    const sg = new THREE.Group();
    sg.position.set(bx, 0, bz);
    const sRng = makeNearRng(seed);
    const foliageGrp = new THREE.Group();
    sg.add(foliageGrp);

    // 1. 仅占半径 ~48% 的多小团深林绿哑光内暗核（只遮透光，绝不凸出表层！）
    const coreOffsets = [
      [0, 0.22, 0, 1.35, 0.95, 1.20],
      [-0.20, 0.17, 0.10, 1.05, 0.80, 0.95],
      [0.20, 0.18, -0.08, 1.08, 0.82, 0.96],
      [0.02, 0.20, 0.16, 0.96, 0.78, 0.92],
    ];
    for (let c = 0; c < coreOffsets.length; c++) {
      const [ox, oy, oz, sx, sy, sz] = coreOffsets[c];
      const cm = new THREE.Mesh(shrubCorePartGeo, shrubDarkCoreMat);
      cm.position.set(ox, oy, oz);
      cm.scale.set(sx, sy, sz);
      foliageGrp.add(cm);
    }

    // 2. 高密三层立体弧弯月季复叶（内深绿 -> 中常青 -> 外暖嫩绿，完全包覆并打破球形轮廓）
    const leafSamples = [];
    const roseSamples = [];
    const innerCols = [0x1c4b2b, 0x245c34];
    const midCols = [0x30743f, 0x3c8648];
    const outerCols = [0x509d54, 0x66b060];
    const upV = new THREE.Vector3(0, 1, 0);
    const dirV = new THREE.Vector3();
    const qV = new THREE.Quaternion();
    const eV = new THREE.Euler();
    const golden = 2.399963229728653;

    const totalLeaves = 92;
    for (let i = 0; i < totalLeaves; i++) {
      const tier = i < 28 ? 0 : (i < 62 ? 1 : 2);
      const frac = (i + 0.5) / totalLeaves;
      const uy = 0.08 + (1.0 - frac) * 0.92;
      const sinP = Math.sqrt(Math.max(0, 1.0 - uy * uy));
      const th = i * golden + (sRng() - 0.5) * 0.5;
      const ux = sinP * Math.cos(th);
      const uz = sinP * Math.sin(th);
      const rScale = tier === 0 ? 0.30 : (tier === 1 ? 0.42 : 0.50);
      const rx = 0.98 * rScale * (0.86 + sRng() * 0.28);
      const ry = 0.66 * rScale * (0.88 + sRng() * 0.26);
      const rz = 0.86 * rScale * (0.86 + sRng() * 0.28);
      dirV.set(ux, uy + 0.38, uz).normalize();
      qV.setFromUnitVectors(upV, dirV);
      eV.setFromQuaternion(qV, 'XYZ');
      const pal = tier === 0 ? innerCols : (tier === 1 ? midCols : outerCols);
      leafSamples.push({
        x: ux * rx,
        y: 0.06 + uy * ry,
        z: uz * rz,
        rx: eV.x + (sRng() - 0.5) * 0.25,
        ry: eV.y + (sRng() - 0.5) * 0.45,
        rz: eV.z + (sRng() - 0.5) * 0.25,
        sc: (tier === 0 ? 1.18 : (tier === 1 ? 1.08 : 0.96)) * (0.88 + sRng() * 0.28),
        col: pal[i % pal.length],
      });
    }

    const totalRoses = 20;
    for (let i = 0; i < totalRoses; i++) {
      const frac = (i + 0.5) / totalRoses;
      const uy = 0.28 + (1.0 - frac) * 0.70;
      const sinP = Math.sqrt(Math.max(0, 1.0 - uy * uy));
      const th = i * golden + 0.7 + (sRng() - 0.5) * 0.4;
      const ux = sinP * Math.cos(th);
      const uz = sinP * Math.sin(th);
      dirV.set(ux, uy + 0.42, uz).normalize();
      qV.setFromUnitVectors(upV, dirV);
      eV.setFromQuaternion(qV, 'XYZ');
      roseSamples.push({
        x: ux * (0.34 + sRng() * 0.09),
        y: 0.10 + uy * (0.28 + sRng() * 0.08),
        z: uz * (0.30 + sRng() * 0.08),
        rx: eV.x,
        ry: eV.y,
        rz: eV.z,
        sc: 0.88 + sRng() * 0.42,
        col: palette[i % palette.length],
      });
    }

    buildInstanced(foliageGrp, roseLeafClusterGeo, roseLeafMat, leafSamples, (o, it, idx, inst) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx, it.ry, it.rz);
      o.scale.setScalar(it.sc);
      tmpColor.setHex(it.col);
      inst.setColorAt(idx, tmpColor);
    }, false);
    buildInstanced(foliageGrp, roseBloomGeo, roseBloomMat, roseSamples, (o, it, idx, inst) => {
      o.position.set(it.x, it.y, it.z);
      o.rotation.set(it.rx, it.ry, it.rz);
      o.scale.setScalar(it.sc);
      tmpColor.setHex(it.col);
      inst.setColorAt(idx, tmpColor);
    }, false);

    sg.add(H.createContactShadowDecal(tracker, { w: 1.24, d: 1.08, opacity: 0.34, y: 0.010, color: 0x20364a }));
    sg.update = (elapsed, env) => {
      const w = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28;
      foliageGrp.rotation.z = Math.sin(elapsed * 1.42 + seed) * (0.012 + w * 0.022);
      foliageGrp.rotation.x = Math.cos(elapsed * 1.15 + seed) * (0.008 + w * 0.014);
    };
    return sg;
  }

  [
    { x: -9.90, z: 6.10, palette: [0xfff6f2, 0xf7b2c4, 0xe86c8b] },
    { x: 9.90,  z: 6.10, palette: [0xfff5f0, 0xf5a3b8, 0xd83b62] },
    { x: -9.55, z: 4.18, palette: [0xfff6f2, 0xb8dcff, 0xf5a8be] },
    { x: 9.55,  z: 4.18, palette: [0xfff5f0, 0xf7b2c4, 0xdf587b] },
  ].forEach((fb, idx) => {
    const shrub = buildNearLushRoseShrub(fb.x, fb.z, fb.palette, 5117 + idx * 23);
    fgGroup.add(shrub);
    shrubAnimators.push(shrub);
  });

  /* ==========================================================================
   * 【二】中景建筑紧贴墙体古典拱框、檐线与垂旗（零重复粗白环、零撞穿主宅窗户！）
   * ========================================================================== */
  const midGroup = new THREE.Group();
  midGroup.name = 'garden_midground_architecture';
  group.add(midGroup);

  // 1. 仅为 4 座门廊洞口叠加单一紧贴墙体的斜角雪瓷拱框（同步在 garden.js 移除了旧粗白圆环！）
  const facadeArches = [
    // (a) 小礼拜堂下方侧廊门洞古典雪瓷拱套（深进深稳固衔接后移后的 chapelWall）
    {
      x: -6.8, y: 0.18, z: -4.36, ry: 0,
      opts: { width: 1.96, height: 3.10, frameWidth: 0.22, depth: 0.48, springRatio: 0.66, tracery: false, pillarBases: true, color: 0xf2f7fd, accentColor: 0xf0d998 },
    },
    // (b) 起居室挑高拱形落地窗门雪瓷拱框
    {
      x: -17.4, y: 0.18, z: -3.18, ry: 0,
      opts: { width: 2.38, height: 4.82, frameWidth: 0.24, depth: 0.28, springRatio: 0.68, tracery: false, pillarBases: true, color: 0xf2f7fd, accentColor: 0xf0d998 },
    },
    // (c) 餐厅玻璃配餐侧门雪瓷拱框
    {
      x: -13.6, y: 0.16, z: -3.38, ry: 0,
      opts: { width: 1.92, height: 3.46, frameWidth: 0.20, depth: 0.24, springRatio: 0.68, tracery: false, pillarBases: true, color: 0xf0f6fc, accentColor: 0xf0d998 },
    },
    // (d) 东侧练武场开阔石拱门精雕雪瓷大拱券
    {
      x: 15.6, y: 0.02, z: -3.66, ry: 0,
      opts: { width: 3.92, height: 5.88, frameWidth: 0.32, depth: 0.52, springRatio: 0.64, tracery: false, pillarBases: true, color: 0xf2f7fd, accentColor: 0xf0d998 },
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

  // 2. 侧翼小礼拜堂、起居室、餐厅精雕腰线与檐口（corniceSpecs[0] 上抬至 y=3.44 彻底避开礼拜堂拱心石 Y<=3.32！）
  const corniceSpecs = [
    { x: -6.8, y: 3.44, z: -4.56, w: 4.68, h: 0.18, d: 0.52, mat: stoneTrimMat },
    { x: -6.8, y: 7.52, z: -4.42, w: 4.82, h: 0.26, d: 0.78, mat: porcelainMat },
    { x: -17.4, y: 6.12, z: -3.22, w: 4.14, h: 0.26, d: 0.42, mat: stoneTrimMat },
    { x: -13.6, y: 5.76, z: -3.42, w: 3.72, h: 0.22, d: 0.38, mat: stoneTrimMat },
  ];
  for (let i = 0; i < corniceSpecs.length; i++) {
    const cs = corniceSpecs[i];
    const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cs.w, cs.h, cs.d)), cs.mat);
    m.position.set(cs.x, cs.y, cs.z);
    m.receiveShadow = true;
    midGroup.add(m);
  }

  // 3. 皇家蓝与淡金维斯特利亚庭院垂旗（礼拜堂双旗升级接入新版 banner_vesteria_chapel + 铁艺挂臂入墙零浮空；练武场双旗对齐外移石墩零穿帽！）
  const bannerSpecs = [
    { x: -8.85, y: 6.45, z: -3.57, ry: 0, w: 0.78, h: 2.28, p: '#1658eb', a: '#f0d998', emblem: 'crystal', wallMount: true, wallZ: -3.66, textureKey: 'banner_vesteria_chapel' },
    { x: -4.75, y: 6.45, z: -3.57, ry: 0, w: 0.78, h: 2.28, p: '#1658eb', a: '#f0d998', emblem: 'crystal', wallMount: true, wallZ: -3.66, textureKey: 'banner_vesteria_chapel' },
    { x: 12.52, y: 4.24, z: -3.14, ry: 0, w: 0.70, h: 2.02, p: '#1e40af', a: '#f0d998', emblem: 'crest',   wallMount: true, wallZ: -3.22 },
    { x: 18.68, y: 4.24, z: -3.14, ry: 0, w: 0.70, h: 2.02, p: '#1e40af', a: '#f0d998', emblem: 'fleur',   wallMount: true, wallZ: -3.22 },
    { x: -13.6, y: 9.25, z: -10.82, ry: 0, w: 0.90, h: 2.85, p: '#1658eb', a: '#f0d998', emblem: 'crest' },
    { x: -7.4,  y: 9.25, z: -10.82, ry: 0, w: 0.90, h: 2.85, p: '#1658eb', a: '#f0d998', emblem: 'crystal' },
  ];
  const bannerBracketGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.042, 0.24));
  const bannerFlangeGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.12, 0.032));
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const useHeraldic = Boolean(bs.textureKey) && typeof H.createHeraldicBannerMesh === 'function';
    const banner = useHeraldic
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.textureKey,
          width: bs.w,
          height: bs.h,
          hemStyle: 'pointed',
          pleats: 3,
          foldDepth: 0.042,
          withRod: true,
          withFringe: true,
          withBrackets: false,
          goldColor: 0xf0d998,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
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
    if (bs.wallMount) {
      const mountY = bs.y + (useHeraldic ? 0.032 : 0.02);
      const wallZ = typeof bs.wallZ === 'number' ? bs.wallZ : (bs.z - 0.11);
      const span = Math.max(0.12, (bs.z - wallZ) + 0.06);
      [-bs.w * 0.42, bs.w * 0.42].forEach((ox) => {
        const brk = new THREE.Mesh(bannerBracketGeo, ironMat);
        brk.scale.z = span / 0.24;
        brk.position.set(bs.x + ox, mountY, bs.z - span * 0.5 + 0.01);
        const flg = new THREE.Mesh(bannerFlangeGeo, ironMat);
        flg.position.set(bs.x + ox, mountY, wallZ + 0.012);
        midGroup.add(brk, flg);
      });
    }
    bannerAnimators.push({ banner, phase: i * 1.1 });
  }

  // 4. 左右法式圆润花圃雪瓷鎏金边箍与基座柔影（R4 P0-1：同步 garden.js 喷泉斜后方开阔草坪 ±5.65, -7.85 与 1.15m 围石）
  [-5.65, 5.65].forEach((hx) => {
    const goldHalo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.03, 0.018, 8, 36)), goldMat);
    goldHalo.name = hx < 0 ? 'formalBedGoldHalo_L' : 'formalBedGoldHalo_R';
    goldHalo.rotation.x = Math.PI * 0.5;
    goldHalo.position.set(hx, 0.225, -7.85);
    const bedShadow = H.createContactShadowDecal(tracker, {
      width: 2.75,
      depth: 2.75,
      opacity: 0.26,
      y: 0.012,
      shape: 'oval',
      color: 0x243859,
    });
    bedShadow.position.set(hx, 0.012, -7.85);
    midGroup.add(goldHalo, bedShadow);
  });

  /* ==========================================================================
   * 【三】地坪修边、雨天专属露珠镜滩与全场冷灰蓝羽化接触阴影
   * ========================================================================== */

  // 1. 5 处有机轮廓露珠镜滩 + 毛细潮湿石边带（全量严贴主石径 y=0.0465 绝不跨台悬空；晴天 100% 隐藏 0 积水，雨天自然显现湿润边带与涟漪！）
  const puddleConfigs = [
    { x: 3.35,  z: 0.35, rx: 1.24, rz: 0.62, y: 0.0465, col: 0x99caf7, baseOp: 0.64, seed: 17 },
    { x: -1.35, z: 0.72, rx: 1.28, rz: 0.66, y: 0.0465, col: 0x9ecdf8, baseOp: 0.66, seed: 31 },
    { x: 5.55,  z: 1.15, rx: 1.18, rz: 0.60, y: 0.0465, col: 0xa2cef7, baseOp: 0.62, seed: 47 },
    { x: -5.25, z: 0.95, rx: 1.22, rz: 0.62, y: 0.0465, col: 0xa5cbf6, baseOp: 0.62, seed: 53 },
    { x: -9.65, z: 0.45, rx: 1.28, rz: 0.64, y: 0.0465, col: 0xb0c6f4, baseOp: 0.60, seed: 61 },
  ];

  const capillaryHaloTex = (() => {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const sz = 128;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const g = c.getContext('2d');
    if (!g) return null;
    const cx = sz * 0.5;
    const gr = g.createRadialGradient(cx, cx, sz * 0.14, cx, cx, cx);
    gr.addColorStop(0.0, 'rgba(18, 30, 48, 0.78)');
    gr.addColorStop(0.56, 'rgba(22, 36, 56, 0.48)');
    gr.addColorStop(0.82, 'rgba(28, 44, 68, 0.16)');
    gr.addColorStop(1.0, 'rgba(28, 44, 68, 0.0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, sz, sz);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();
  const capillaryGeo = tracker.geo(new THREE.CircleGeometry(1.0, 32));
  capillaryGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < puddleConfigs.length; i++) {
    const pc = puddleConfigs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: pc.rx,
      radiusZ: pc.rz,
      color: pc.col,
      opacity: 0.0,
      seed: pc.seed,
      ripples: true,
      alwaysRipple: false,
      y: pc.y,
      lampColor: 0xffc86e,
    });
    puddle.position.set(pc.x, 0, pc.z);
    puddle.visible = false;
    midGroup.add(puddle);

    const capMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: capillaryHaloTex || null,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    const capRim = new THREE.Mesh(capillaryGeo, capMat);
    capRim.position.set(pc.x, pc.y - 0.0022, pc.z);
    capRim.scale.set(pc.rx * 1.38, 1.0, pc.rz * 1.38);
    capRim.visible = false;
    midGroup.add(capRim);

    puddleEntries.push({
      puddle,
      capRim,
      capMat,
      x: pc.x,
      z: pc.z,
      rx: pc.rx,
      rz: pc.rz,
      baseOp: pc.baseOp,
      lastStepRipple: -10,
    });
  }

  // 2. R3 P0-2：喷泉星芒圆台外缘齐平雪瓷扁平压边（top y = 0.056 <= 0.058）& 齐平淡金嵌铜环（y = 0.0575），彻底告别 17cm PVC 粗白管！
  const plazaTrimRing = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(4.46, 0.000),
      new THREE.Vector2(4.75, 0.000),
      new THREE.Vector2(4.74, 0.034),
      new THREE.Vector2(4.70, 0.056),
      new THREE.Vector2(4.46, 0.056),
      new THREE.Vector2(4.46, 0.050),
    ], 64)),
    porcelainMat
  );
  plazaTrimRing.name = 'plazaTrimRing';
  plazaTrimRing.position.set(0, 0, -4.2);
  plazaTrimRing.receiveShadow = true;
  const plazaGoldInlay = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(4.50, 4.58, 64)),
    goldMat
  );
  plazaGoldInlay.name = 'plazaGoldInlay';
  plazaGoldInlay.rotation.x = -Math.PI * 0.5;
  plazaGoldInlay.position.set(0, 0.0575, -4.2);
  plazaGoldInlay.receiveShadow = true;
  midGroup.add(plazaTrimRing, plazaGoldInlay);

  // 前景 3 处椭圆雪瓷阶梯倒角花坛缘石 + 香槟金嵌边细线（R9 升级：告别单根粗环管，阶梯基石+圆弧压顶+鎏金细饰+四向雕花角扣！）
  const kerbRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.042, 0));
  [
    { cx: 1.95,  cz: 4.14, rx: 2.95, rz: 0.66, segs: 64 },
    { cx: 10.7,  cz: 4.15, rx: 1.55, rz: 0.62, segs: 48 },
    { cx: -12.6, cz: 4.12, rx: 2.38, rz: 0.66, segs: 56 },
  ].forEach((ed) => {
    const outerStep = new THREE.Mesh(
      tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(1.06, 0.000),
        new THREE.Vector2(1.05, 0.055),
        new THREE.Vector2(1.02, 0.088),
        new THREE.Vector2(1.00, 0.135),
        new THREE.Vector2(0.96, 0.145),
        new THREE.Vector2(0.92, 0.125),
        new THREE.Vector2(0.91, 0.000),
      ], ed.segs)),
      porcelainMat
    );
    outerStep.scale.set(ed.rx, 1.0, ed.rz);
    outerStep.position.set(ed.cx, 0.002, ed.cz);
    outerStep.receiveShadow = true;

    const goldInlay = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.985, 0.013, 8, ed.segs)), goldMat);
    goldInlay.rotation.x = Math.PI * 0.5;
    goldInlay.scale.set(ed.rx, ed.rz, 1.0);
    goldInlay.position.set(ed.cx, 0.146, ed.cz);

    const innerLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.935, 0.022, 8, ed.segs)), stoneTrimMat);
    innerLip.rotation.x = Math.PI * 0.5;
    innerLip.scale.set(ed.rx, ed.rz, 1.0);
    innerLip.position.set(ed.cx, 0.132, ed.cz);

    // 四象限香槟金雕花压角扣饰
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => {
      const ros = new THREE.Mesh(kerbRosetteGeo, goldMat);
      ros.scale.set(1.15, 0.55, 1.15);
      ros.position.set(ed.cx + dx * ed.rx * 0.985, 0.155, ed.cz + dz * ed.rz * 0.985);
      midGroup.add(ros);
    });

    // 花坛缘石外侧极柔和草地接触 AO 环
    const bedAO = H.createContactShadowDecal(tracker, {
      width: ed.rx * 2.24,
      depth: ed.rz * 2.34,
      opacity: 0.24,
      y: 0.006,
      color: 0x1e382a,
      shape: 'oval',
    });
    bedAO.position.set(ed.cx, 0.006, ed.cz);
    midGroup.add(outerStep, goldInlay, innerLip, bedAO);
  });

  // 3. 全场冷灰蓝羽化椭圆接触阴影贴花（精准贴合各建筑/石板/草坪高度，彻底去悬浮！）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x243859,
    });
    sh.position.set(x, y, z);
    midGroup.add(sh);
  }

  // 喷泉八角大基座（星芒圆台顶 y=0.055 之上 -> 0.062）
  addShadow(0, 0.062, -4.2, 8.85, 8.85, 0.36, 'oval');
  // 月季圆顶凉亭双层石阶基座
  addShadow(8.6, 0.014, -4.4, 6.25, 6.25, 0.36, 'oval');
  // 紫藤架四铁柱与旧痕刻石基座（精确对齐 R9 坐标 x=-10.35, z=-6.05，彻底清除旧坐标孤立残影！）
  [[-11.80, -7.13], [-8.90, -7.13], [-11.80, -4.97], [-8.90, -4.97]].forEach(([px, pz]) => {
    addShadow(px, 0.014, pz, 0.74, 0.74, 0.34, 'oval');
  });
  addShadow(-10.35, 0.016, -6.20, 1.66, 1.18, 0.38, 'oval');
  // 2 张雪瓷欧式长椅外围柔和笔晕（与 garden.js 内置四足及椅底接地核心 AO 叠加无硬边）
  [
    { x: -4.98, z: -1.18, ry: -0.52 },
    { x: 4.98,  z: -1.18, ry: 0.52 },
  ].forEach((bc) => {
    const bsh = H.createContactShadowDecal(tracker, {
      width: 2.52,
      depth: 1.28,
      opacity: 0.24,
      y: 0.0462,
      shape: 'oval',
      color: 0x243859,
    });
    bsh.position.set(bc.x, 0.0462, bc.z);
    bsh.rotation.y = bc.ry;
    midGroup.add(bsh);
  });
  // 5 盏主路铁艺路灯基座（同步 R9 坐标：(-11.2, 3.78) 替代旧 (-13.2,-2.92)，彻底零残影！）
  [[-16.2, 3.78], [-11.2, 3.78], [-8.35, 2.58], [14.6, 3.78], [18.4, -2.42]].forEach(([lx, lz]) => {
    addShadow(lx, lz === 2.58 ? 0.046 : 0.016, lz, 1.32, 1.32, 0.38, 'oval');
  });
  // 4 盏欧式雪瓷庭院石灯双层接地 AO 已由 garden.js 内置精确锚定，此处零重复叠影
  // 左下半月雪瓷白石台面基缘柔影（R8 P0-2：同步后移收敛后的 frontBellBed r=1.56）
  addShadow(-3.65, 0.012, 4.08, 3.45, 1.65, 0.28, 'oval');
  // 6 座建筑门廊台阶与柱脚
  addShadow(-21.95, 0.048, 0.2, 2.5, 5.5, 0.36, 'oval');
  addShadow(-17.4, 0.046, -2.85, 3.5, 1.70, 0.34, 'oval');
  addShadow(-13.6, 0.046, -3.05, 3.0, 1.50, 0.34, 'oval');
  addShadow(-6.8, 0.046, -3.65, 4.9, 2.20, 0.38, 'oval');
  addShadow(12.52, 0.046, -3.7, 1.55, 1.75, 0.36, 'oval');
  addShadow(13.55, 0.046, -3.7, 1.45, 1.65, 0.32, 'oval');
  addShadow(17.65, 0.046, -3.7, 1.45, 1.65, 0.32, 'oval');
  addShadow(18.68, 0.046, -3.7, 1.55, 1.75, 0.36, 'oval');
  addShadow(22.65, 0.046, -2.15, 2.0, 2.0, 0.38, 'oval');
  addShadow(22.65, 0.046, 2.95, 2.0, 2.0, 0.38, 'oval');

  /* ==========================================================================
   * 【四】极克制柔和的晨曦微尘（告别满屏浮噪白点）
   * ========================================================================== */
  const dustConfigs = [
    {
      x: 0.0, y: 3.15, z: -1.85, rz: -0.20,
      opts: { count: 18, width: 8.6, height: 5.0, depth: 4.2, colors: [0xfff6d6, 0xe0f2fe, 0xffe4a0], size: 10, opacity: 0.24, speed: 0.22, seed: 901 },
    },
    {
      x: -6.8, y: 3.65, z: -2.55, rz: -0.22,
      opts: { count: 12, width: 3.2, height: 4.4, depth: 2.8, colors: [0xbae6fd, 0xffefbf], size: 9.5, opacity: 0.22, speed: 0.20, seed: 907 },
    },
    {
      x: 8.2, y: 2.95, z: -2.25, rz: -0.18,
      opts: { count: 12, width: 6.2, height: 4.2, depth: 3.6, colors: [0xfff2cc, 0xe0f2fe], size: 9.5, opacity: 0.22, speed: 0.22, seed: 919 },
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
   * 【五】零每帧 GC 动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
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

    // 1. 前景挂灯暖光与体积光晕随昼夜柔和呼吸（白天保持温润暖黄，不炸白）
    sconceGlowMat.emissiveIntensity = 0.42 + dusk * 0.58 + night * 0.96 + lightning * 0.50
      + Math.sin(elapsed * 2.4) * 0.06;
    const scHaloOp = Math.min(0.46, (0.14 + dusk * 0.16 + night * 0.24) * (0.94 + 0.06 * Math.sin(elapsed * 3.8)));
    for (let i = 0; i < sconceHaloMats.length; i++) {
      sconceHaloMats[i].opacity = scHaloOp;
    }

    // 2. 前景体积化霜梅探枝与立体灌木微风轻拂
    const boughAmp = 0.011 + wind * 0.022;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.08 + wind * 1.20) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.78 + bs.seed) * boughAmp * 0.38;
    }
    for (let i = 0; i < shrubAnimators.length; i++) {
      if (typeof shrubAnimators[i].update === 'function') {
        shrubAnimators[i].update(elapsed, safeEnv);
      }
    }

    // 3. 皇家蓝/淡金庭院挂幡随风摇曳
    const bannerStrength = 0.42 + wind * 1.40;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 5 处有机露珠镜滩 + 毛细潮湿石边带：晴天 100% 隐藏 0 积水，雨天自然显现湿润边带与涟漪
    const isRainy = rain > 0.03;
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved = isRainy && px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = isRainy;
      if (pe.capRim) pe.capRim.visible = isRainy;
      if (!isRainy) continue;
      pe.puddle.update(elapsed, safeEnv);
      const rainFade = Math.min(1.0, (rain - 0.03) / 0.30);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.86, pe.baseOp * rainFade * (0.76 + rain * 0.36));
      }
      if (pe.capMat) {
        pe.capMat.opacity = Math.min(0.42, 0.24 * rainFade * (0.82 + rain * 0.28));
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

    // 5. 克制晨光微尘与拱框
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
    boughSwayers.length = 0;
    shrubAnimators.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    gothicArchAnimators.length = 0;
    sconceHaloMats.length = 0;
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

/** 4. 手绘水彩速写草稿纸 CanvasTexture（雪瓷喷泉淡铅笔草图 + 水彩试色晕斑 + 爱丽丝风铃草涂鸦） */
function createSketchSheetTex(THREE, tracker, variant = 0) {
  const w = 256;
  const h = 340;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 象牙冷压水彩纸底色与极淡纸纹
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0.0, '#fbf8ef');
  bg.addColorStop(0.6, '#f6f0e2');
  bg.addColorStop(1.0, '#ede5d4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 极细边框压痕
  ctx.strokeStyle = 'rgba(130, 118, 102, 0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  if (variant === 0) {
    // 淡铅笔喷泉构图速写 + 天蓝水彩试色晕染
    const wash = ctx.createRadialGradient(132, 138, 10, 132, 138, 92);
    wash.addColorStop(0.0, 'rgba(125, 200, 248, 0.34)');
    wash.addColorStop(0.6, 'rgba(176, 218, 250, 0.16)');
    wash.addColorStop(1.0, 'rgba(176, 218, 250, 0)');
    ctx.fillStyle = wash;
    ctx.fillRect(24, 34, w - 48, 210);

    ctx.strokeStyle = 'rgba(66, 84, 114, 0.56)';
    ctx.lineWidth = 1.8;
    // 喷泉轮廓线稿
    ctx.beginPath();
    ctx.ellipse(128, 218, 72, 18, 0, 0, Math.PI * 2);
    ctx.moveTo(116, 214); ctx.lineTo(122, 116);
    ctx.moveTo(140, 214); ctx.lineTo(134, 116);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(128, 174, 44, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(128, 136, 26, 7, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 水弧铅笔虚线
    ctx.strokeStyle = 'rgba(52, 110, 198, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(128, 114); ctx.quadraticCurveTo(86, 90, 74, 172);
    ctx.moveTo(128, 114); ctx.quadraticCurveTo(170, 90, 182, 172);
    ctx.stroke();

    // 右下角 3 枚水彩试色块（普鲁士蓝、蔷薇粉、香槟金）
    const swatches = ['rgba(30,64,175,0.48)', 'rgba(219,88,128,0.44)', 'rgba(220,180,92,0.48)'];
    swatches.forEach((sc, i) => {
      ctx.fillStyle = sc;
      ctx.beginPath();
      ctx.ellipse(64 + i * 54, 286, 18, 9, -0.12, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // 爱丽丝涂鸦：玫瑰拱门草线 + 小风铃草 + 细字笔记线条
    const wash = ctx.createRadialGradient(118, 152, 8, 118, 152, 82);
    wash.addColorStop(0.0, 'rgba(248, 178, 200, 0.28)');
    wash.addColorStop(0.65, 'rgba(166, 204, 250, 0.18)');
    wash.addColorStop(1.0, 'rgba(166, 204, 250, 0)');
    ctx.fillStyle = wash;
    ctx.fillRect(24, 44, w - 48, 220);

    ctx.strokeStyle = 'rgba(72, 82, 108, 0.52)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(128, 154, 62, Math.PI, 0);
    ctx.moveTo(66, 154); ctx.lineTo(66, 236);
    ctx.moveTo(190, 154); ctx.lineTo(190, 236);
    ctx.stroke();

    // 淡蓝风铃草小简笔画
    ctx.strokeStyle = 'rgba(42, 104, 212, 0.58)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(128, 246);
    ctx.quadraticCurveTo(132, 198, 156, 168);
    ctx.stroke();
    [182, 198, 214].forEach((by, bi) => {
      ctx.fillStyle = 'rgba(116, 168, 246, 0.50)';
      ctx.beginPath();
      ctx.arc(150 - bi * 8, by, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    // 底部手写细线
    ctx.strokeStyle = 'rgba(84, 72, 62, 0.34)';
    ctx.lineWidth = 1.2;
    for (let ln = 0; ln < 3; ln++) {
      ctx.beginPath();
      ctx.moveTo(46, 272 + ln * 16);
      ctx.lineTo(198 - ln * 24, 272 + ln * 16);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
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
  const rawCarvedMarble = safeGetTex(() => ctx && ctx.worldTex && ctx.worldTex.carvedMarble && ctx.worldTex.carvedMarble());
  const carvedMarbleTex = rawCarvedMarble && rawCarvedMarble.isTexture ? rawCarvedMarble : (rawCarvedMarble && rawCarvedMarble.map) || null;
  const carvedMarbleNorm = (rawCarvedMarble && (rawCarvedMarble.userData && rawCarvedMarble.userData.normalMap || rawCarvedMarble.normalMap))
    || safeGetTex(() => worldTex && worldTex.normals && worldTex.normals.marble)
    || null;
  const carvedMarbleRough = (rawCarvedMarble && (rawCarvedMarble.userData && rawCarvedMarble.userData.roughnessMap || rawCarvedMarble.roughnessMap))
    || safeGetTex(() => worldTex && worldTex.roughness && worldTex.roughness.marble)
    || null;

  const porcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fe,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.80,
    clearcoatRoughness: 0.14,
  }));

  const whiteStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: carvedMarbleTex ? 0xf2f6fc : 0xeaf1fa,
    map: carvedMarbleTex,
    normalMap: carvedMarbleNorm,
    normalScale: carvedMarbleNorm ? new THREE.Vector2(0.28, 0.28) : undefined,
    roughnessMap: carvedMarbleRough,
    bumpMap: carvedMarbleNorm ? null : ashlarBump,
    bumpScale: 0.016,
    roughness: carvedMarbleTex ? 0.44 : 0.56,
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
    color: 0x24344c,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughnessMap: ironRough,
    roughness: 0.38,
    metalness: 0.78,
  }));

  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0d998,
    roughness: 0.28,
    metalness: 0.68,
  }));

  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9844b,
    roughness: 0.28,
    metalness: 0.84,
  }));

  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c3c28,
    bumpMap: woodBump,
    bumpScale: 0.014,
    roughnessMap: woodRough,
    roughness: 0.68,
    metalness: 0.04,
  }));

  const honeyWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9b6f47,
    bumpMap: woodBump,
    bumpScale: 0.012,
    roughnessMap: woodRough,
    roughness: 0.64,
    metalness: 0.04,
  }));

  const terracottaMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb4694a,
    roughness: 0.82,
    metalness: 0.04,
  }));

  const royalBlueVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.72,
    metalness: 0.06,
  }));

  const creamVelvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbf6ea,
    roughness: 0.78,
    metalness: 0.03,
  }));

  // 共享冷灰蓝柔和羽化接触阴影工厂（彻底去悬浮）
  const SHADOW_COL = 0x243859;
  function makeSoftShadow(w, d, opacity = 0.36, y = 0.006, shape = 'oval') {
    return H.createContactShadowDecal(tracker, { w, d, opacity, y, color: SHADOW_COL, shape });
  }

  // 程序化湿润黑腐殖土贴图（含有机碎粒、微凹凸与粗糙度变化，彻底告别平涂黑棕盘）
  const planterHumusTex = (() => {
    const sz = 256;
    const c = makeSafeCanvas(sz, sz);
    const bc = makeSafeCanvas(sz, sz);
    const rc = makeSafeCanvas(sz, sz);
    if (!c || !bc || !rc) return { map: null, bumpMap: null, roughnessMap: null };
    const ctx = c.getContext('2d');
    const bctx = bc.getContext('2d');
    const rctx = rc.getContext('2d');
    const sRng = makeSeededRng(41827);

    ctx.fillStyle = '#2d2118';
    ctx.fillRect(0, 0, sz, sz);
    bctx.fillStyle = '#787878';
    bctx.fillRect(0, 0, sz, sz);
    rctx.fillStyle = '#e0e0e0';
    rctx.fillRect(0, 0, sz, sz);

    const dirtPalette = ['#231811', '#35261b', '#412f21', '#281d15', '#3d2c1e', '#26341f'];
    for (let i = 0; i < 1400; i++) {
      const px = sRng() * sz;
      const py = sRng() * sz;
      const rx = 1.4 + sRng() * 5.2;
      const ry = 1.1 + sRng() * 3.8;
      const ang = sRng() * Math.PI * 2;
      const col = dirtPalette[Math.floor(sRng() * dirtPalette.length)];
      const bumpV = Math.round(70 + sRng() * 165);
      const roughV = Math.round(188 + sRng() * 64);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const x = px + ox * sz;
          const y = py + oy * sz;
          if (x < -10 || x > sz + 10 || y < -10 || y > sz + 10) continue;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (i % 2 === 0) {
            bctx.fillStyle = `rgb(${bumpV},${bumpV},${bumpV})`;
            bctx.beginPath();
            bctx.arc(x, y, rx * 0.72, 0, Math.PI * 2);
            bctx.fill();
            rctx.fillStyle = `rgb(${roughV},${roughV},${roughV})`;
            rctx.beginPath();
            rctx.arc(x, y, rx * 0.85, 0, Math.PI * 2);
            rctx.fill();
          }
        }
      }
    }
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 2);
    if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;

    const bumpMap = new THREE.CanvasTexture(bc);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(2, 2);
    if ('NoColorSpace' in THREE) bumpMap.colorSpace = THREE.NoColorSpace;
    bumpMap.needsUpdate = true;

    const roughnessMap = new THREE.CanvasTexture(rc);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(2, 2);
    if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
    roughnessMap.needsUpdate = true;

    return {
      map: tracker.tex(map),
      bumpMap: tracker.tex(bumpMap),
      roughnessMap: tracker.tex(roughnessMap),
    };
  })();

  const planterSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: planterHumusTex.map ? 0xffffff : 0x32241a,
    map: planterHumusTex.map,
    bumpMap: planterHumusTex.bumpMap,
    bumpScale: 0.024,
    roughnessMap: planterHumusTex.roughnessMap,
    roughness: 0.94,
    metalness: 0.01,
  }));

  // 共享湿润苔藓垫几何与材质（100% 柔软覆盖盆土顶面，杜绝露出死黑裸土）
  const planterMossGeo = (() => {
    const geo = new THREE.IcosahedronGeometry(0.244, 2);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color(0x284e2b);
    const cMid = new THREE.Color(0x46793b);
    const cTop = new THREE.Color(0x76a84e);
    const tmpC = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const n = Math.sin(x * 26 + z * 19) * 0.016 + Math.cos(x * 17 - z * 24) * 0.012;
      const ny = y < 0 ? y * 0.08 : (y * 0.28 + Math.max(0, n));
      pos.setXYZ(i, x * (1.0 + n * 1.4), ny, z * (1.0 + n * 1.4));
      const t = Math.max(0, Math.min(1, (ny + 0.01) / 0.085));
      if (t < 0.5) tmpC.copy(cLow).lerp(cMid, t * 2.0);
      else tmpC.copy(cMid).lerp(cTop, (t - 0.5) * 2.0);
      cols[i * 3] = tmpC.r;
      cols[i * 3 + 1] = tmpC.g;
      cols[i * 3 + 2] = tmpC.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(geo, { x: 0, y: -0.04, z: 0 }, {
        upBias: 0.14,
        writeVertexAO: false,
      });
    } else {
      geo.computeVertexNormals();
    }
    return tracker.geo(geo);
  })();
  const planterMossMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    bumpMap: planterHumusTex.bumpMap,
    bumpScale: 0.016,
    roughness: 0.90,
    metalness: 0.01,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(planterMossMat, {
      grazingFade: false,
      doubleSideSphericalNormal: false,
      sssColor: 0xcff29c,
      sssStrength: 0.24,
      cacheTag: 'planter_moss',
    });
  }

  // 手绘叶脉渐变贴图（赋予绣球与月季宽大舒展外缘叶片真实植物叶脉与明暗过渡）
  const planterLeafVeinTex = (() => {
    const sz = 128;
    const c = makeSafeCanvas(sz, sz);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, sz, 0, 0);
    bg.addColorStop(0.0, '#2a5a32');
    bg.addColorStop(0.45, '#468448');
    bg.addColorStop(0.85, '#68ab5a');
    bg.addColorStop(1.0, '#88c66e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, sz, sz);
    // 叶缘微深阴影，增强叶片层次立体感
    const edge = ctx.createRadialGradient(sz * 0.5, sz * 0.52, sz * 0.14, sz * 0.5, sz * 0.5, sz * 0.62);
    edge.addColorStop(0.0, 'rgba(220,250,190,0.16)');
    edge.addColorStop(0.75, 'rgba(40,92,46,0.0)');
    edge.addColorStop(1.0, 'rgba(20,54,28,0.34)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, sz, sz);
    // 细腻叶中脉与羽状侧脉
    ctx.strokeStyle = 'rgba(206, 242, 166, 0.48)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sz * 0.5, sz * 0.96);
    ctx.lineTo(sz * 0.5, sz * 0.08);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(196, 236, 158, 0.34)';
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
  })();

  // 宽润微穹顶卵形植物叶片几何（圆润弧肩 + 柔和勺弯 + 球面法线 + 掠角淡隐，彻底告别尖刺小三角！）
  const planterLeafGeo = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.bezierCurveTo(0.052, 0.022, 0.072, 0.082, 0.056, 0.136);
    sh.bezierCurveTo(0.042, 0.172, 0.018, 0.194, 0, 0.205);
    sh.bezierCurveTo(-0.018, 0.194, -0.042, 0.172, -0.056, 0.136);
    sh.bezierCurveTo(-0.072, 0.082, -0.052, 0.022, 0, 0);
    const geo = new THREE.ShapeGeometry(sh, 5);
    const pos = geo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const t = Math.max(0, Math.min(1, y / 0.205));
      const u = Math.max(0, Math.min(1, 0.5 + x / 0.144));
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = t;
      pos.setZ(i, -(x * x) * 3.8 + Math.sin(t * Math.PI) * 0.032 - t * t * 0.038);
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(geo, { x: 0, y: 0.06, z: -0.10 }, {
        upBias: 0.12,
        innerAO: 0.80,
        outerAO: 1.06,
      });
    } else {
      geo.computeVertexNormals();
    }
    return tracker.geo(geo);
  })();
  const planterLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: planterLeafVeinTex,
    vertexColors: true,
    alphaTest: 0.28,
    roughness: 0.68,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(planterLeafMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xdff7b8,
      sssStrength: 0.34,
      cacheTag: 'planter_leaf_v2',
    });
  }

  // 共享圆润卵形弧曲花瓣原型生成器（彻底消灭一切 PlaneGeometry 方块碎纸片！）
  function buildRoundedCuppedPetalProto(pw, ph, cupDepth, curlBack = 0.0) {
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

  // P0-1 立体圆润 3D 绣球花球几何（半球柔光花托核心 + 18 朵圆润 4 瓣碗状小花 + 珍珠花蕊，0 方块碎纸！）
  const hydrangeaDomeGeo = (() => {
    const positions = [];
    const colors = [];
    const indices = [];
    const tmpV = new THREE.Vector3();
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const qSpin = new THREE.Quaternion();
    const e = new THREE.Euler();
    const pV = new THREE.Vector3();
    const scV = new THREE.Vector3();
    const upVec = new THREE.Vector3(0, 1, 0);
    const outN = new THREE.Vector3();
    const cInner = new THREE.Color(0xbfd4f2);
    const cThroat = new THREE.Color(0xd6e2f8);
    const cRim = new THREE.Color(0xffffff);
    const cPearl = new THREE.Color(0xfffbe6);
    const tmpC = new THREE.Color();

    const pushMesh = (srcGeo, matrix, colorFn) => {
      const vOff = positions.length / 3;
      const sp = srcGeo.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        const lx = sp.getX(i), ly = sp.getY(i), lz = sp.getZ(i);
        tmpV.set(lx, ly, lz);
        if (matrix) tmpV.applyMatrix4(matrix);
        positions.push(tmpV.x, tmpV.y, tmpV.z);
        colorFn(lx, ly, lz, tmpC);
        colors.push(tmpC.r, tmpC.g, tmpC.b);
      }
      if (srcGeo.index) {
        const idx = srcGeo.index.array;
        for (let i = 0; i < idx.length; i++) indices.push(idx[i] + vOff);
      } else {
        for (let i = 0; i < sp.count; i++) indices.push(i + vOff);
      }
    };

    // 1. 内部柔光圆润绣球托核（杜绝花瓣间露黑洞）
    const coreSphere = new THREE.SphereGeometry(0.068, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.72);
    coreSphere.scale(1.06, 0.86, 1.06);
    pushMesh(coreSphere, null, (_x, y) => {
      const t = Math.max(0, Math.min(1, (y + 0.04) / 0.11));
      tmpC.copy(cInner).lerp(cThroat, t);
    });
    coreSphere.dispose();

    // 2. 4 瓣圆润碗状绣球小花原型（每瓣为贝塞尔圆头弧形勺瓣 + 中心珍珠花心）
    const singlePetal = buildRoundedCuppedPetalProto(0.032, 0.036, 0.009, 0.002);
    const budDot = new THREE.IcosahedronGeometry(0.0068, 0);
    const fPos = [], fCol = [], fIdx = [];
    {
      const pushLocal = (src, mat, colFn) => {
        const vOff = fPos.length / 3;
        const sp = src.attributes.position;
        for (let i = 0; i < sp.count; i++) {
          const lx = sp.getX(i), ly = sp.getY(i), lz = sp.getZ(i);
          tmpV.set(lx, ly, lz);
          if (mat) tmpV.applyMatrix4(mat);
          fPos.push(tmpV.x, tmpV.y, tmpV.z);
          colFn(lx, ly, lz, tmpC);
          fCol.push(tmpC.r, tmpC.g, tmpC.b);
        }
        if (src.index) {
          const idx = src.index.array;
          for (let i = 0; i < idx.length; i++) fIdx.push(idx[i] + vOff);
        } else {
          for (let i = 0; i < sp.count; i++) fIdx.push(i + vOff);
        }
      };
      for (let p = 0; p < 4; p++) {
        const pa = (p / 4) * Math.PI * 2 + 0.38;
        e.set(1.16, pa, 0, 'YXZ');
        q.setFromEuler(e);
        pV.set(Math.sin(pa) * 0.004, 0.002, Math.cos(pa) * 0.004);
        scV.setScalar(1.0);
        m4.compose(pV, q, scV);
        pushLocal(singlePetal, m4, (_x, y) => {
          const t = Math.max(0, Math.min(1, y / 0.036));
          tmpC.copy(cThroat).lerp(cRim, Math.pow(t, 0.72));
        });
      }
      m4.makeTranslation(0, 0.007, 0);
      pushLocal(budDot, m4, () => tmpC.copy(cPearl));
    }
    singlePetal.dispose();
    budDot.dispose();

    const floretProto = new THREE.BufferGeometry();
    floretProto.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    floretProto.setAttribute('color', new THREE.Float32BufferAttribute(fCol, 3));
    floretProto.setIndex(fIdx);
    const flSrcCol = floretProto.attributes.color;

    // 3. 18 朵绣球小花按黄金螺旋半球紧簇包覆整个球冠
    const floretN = 18;
    const goldenAng = 2.399963229728653;
    const fRng = makeSeededRng(7319);
    for (let i = 0; i < floretN; i++) {
      const frac = (i + 0.5) / floretN;
      const uy = 1.0 - frac * 1.18; // -0.18..1.0 上半球与侧裙饱满覆盖
      const sinP = Math.sqrt(Math.max(0, 1.0 - uy * uy));
      const th = i * goldenAng + (fRng() - 0.5) * 0.25;
      const ux = sinP * Math.cos(th);
      const uz = sinP * Math.sin(th);
      const rSurf = 0.072 + fRng() * 0.014;
      const fx = ux * rSurf * 1.08;
      const fy = uy * rSurf * 0.88;
      const fz = uz * rSurf * 1.08;

      outN.set(ux, uy + 0.22, uz).normalize();
      q.setFromUnitVectors(upVec, outN);
      qSpin.setFromAxisAngle(upVec, fRng() * Math.PI * 2);
      q.multiply(qSpin);
      pV.set(fx, fy, fz);
      scV.setScalar(0.92 + fRng() * 0.28);
      m4.compose(pV, q, scV);

      const sunShade = 0.86 + Math.max(0, Math.min(1, (uy + 0.3) * 0.72)) * 0.20;
      const vOff = positions.length / 3;
      const sp = floretProto.attributes.position;
      for (let vi = 0; vi < sp.count; vi++) {
        tmpV.set(sp.getX(vi), sp.getY(vi), sp.getZ(vi)).applyMatrix4(m4);
        positions.push(tmpV.x, tmpV.y, tmpV.z);
        colors.push(
          Math.min(1.12, flSrcCol.getX(vi) * sunShade),
          Math.min(1.12, flSrcCol.getY(vi) * sunShade),
          Math.min(1.12, flSrcCol.getZ(vi) * sunShade)
        );
      }
      const idx = floretProto.index.array;
      for (let ii = 0; ii < idx.length; ii++) indices.push(idx[ii] + vOff);
    }
    floretProto.dispose();

    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(geo, { x: 0, y: -0.02, z: 0 }, {
        upBias: 0.05,
        writeVertexAO: false,
      });
    } else {
      geo.computeVertexNormals();
    }
    return geo;
  })();

  const hydrangeaFloretMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0x2e4568),
    emissiveIntensity: 0.06,
    roughness: 0.48,
    metalness: 0.01,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(hydrangeaFloretMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xe6f4ff,
      sssStrength: 0.34,
      cacheTag: 'hydrangea_dome',
    });
  }

  // 圆润多环碗状立体月季花几何（3 环 15 片贝塞尔圆头微卷花瓣 + 柔和内心渐变，0 纸片折纸角！）
  const planterRoseGeo = (() => {
    const positions = [];
    const colors = [];
    const indices = [];
    const tmpV = new THREE.Vector3();
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const pV = new THREE.Vector3();
    const scV = new THREE.Vector3(1, 1, 1);

    const ringDefs = [
      { n: 4, r: 0.014, pw: 0.044, ph: 0.056, tilt: 0.38, y: 0.014, off: 0.0, cup: 0.016, shade: 0.78 },
      { n: 5, r: 0.030, pw: 0.062, ph: 0.072, tilt: 0.80, y: 0.005, off: 0.34, cup: 0.020, shade: 0.94 },
      { n: 6, r: 0.046, pw: 0.076, ph: 0.082, tilt: 1.18, y: -0.004, off: 0.66, cup: 0.022, shade: 1.05 },
    ];
    ringDefs.forEach((rg) => {
      const proto = buildRoundedCuppedPetalProto(rg.pw, rg.ph, rg.cup, rg.cup * 0.25);
      const bPos = proto.attributes.position;
      const bIdx = proto.index ? proto.index.array : null;
      for (let k = 0; k < rg.n; k++) {
        const a = (k / rg.n) * Math.PI * 2 + rg.off;
        const vOff = positions.length / 3;
        e.set(rg.tilt, a, 0, 'YXZ');
        q.setFromEuler(e);
        pV.set(Math.sin(a) * rg.r, rg.y, Math.cos(a) * rg.r);
        m4.compose(pV, q, scV);
        for (let vi = 0; vi < bPos.count; vi++) {
          const ly = bPos.getY(vi);
          const tipT = Math.max(0, Math.min(1, ly / rg.ph));
          tmpV.set(bPos.getX(vi), ly, bPos.getZ(vi)).applyMatrix4(m4);
          positions.push(tmpV.x, tmpV.y, tmpV.z);
          const lum = rg.shade * (0.86 + tipT * 0.20);
          colors.push(Math.min(1.12, lum), Math.min(1.12, lum * 0.98), Math.min(1.12, lum * 0.99));
        }
        if (bIdx) {
          for (let ii = 0; ii < bIdx.length; ii++) indices.push(bIdx[ii] + vOff);
        } else {
          for (let ii = 0; ii < bPos.count; ii++) indices.push(ii + vOff);
        }
      }
      proto.dispose();
    });

    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(geo, { x: 0, y: 0.0, z: 0 }, {
        upBias: 0.05,
        writeVertexAO: false,
      });
    } else {
      geo.computeVertexNormals();
    }
    return geo;
  })();
  const planterRoseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0x3a1220),
    emissiveIntensity: 0.06,
    roughness: 0.46,
    metalness: 0.01,
    side: THREE.DoubleSide,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(planterRoseMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xffe4ec,
      sssStrength: 0.34,
      cacheTag: 'planter_rose',
    });
  }

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const rainWetMats = [walnutMat, honeyWoodMat, whiteStoneMat];
  const baseRoughness = [0.68, 0.64, 0.56];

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
  teaTable.position.set(2.15, PATH_Y, 1.92);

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

  // 三爪巴洛克铸铁卷草脚撑 + 车削香槟金贴地脚垫与单足精准接地 AO（严丝合缝贴合石板 PATH_Y，零浮空！）
  const teaFootPadGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.044, 0.000),
    new THREE.Vector2(0.040, 0.016),
    new THREE.Vector2(0.026, 0.030),
  ], 12));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const fx = Math.cos(a) * 0.38;
    const fz = Math.sin(a) * 0.38;
    const footCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.08, 0.16, Math.sin(a) * 0.08),
      new THREE.Vector3(Math.cos(a) * 0.26, 0.10, Math.sin(a) * 0.26),
      new THREE.Vector3(fx, 0.022, fz),
    ]);
    const footPad = new THREE.Mesh(teaFootPadGeo, goldMat);
    footPad.position.set(fx, 0.0, fz);
    const footAO = makeSoftShadow(0.24, 0.24, 0.48, 0.0025, 'oval');
    footAO.position.set(fx, 0.0025, fz);
    teaTable.add(
      new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(footCurve, 10, 0.024, 6, false)), whiteIronMat),
      footPad,
      footAO
    );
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

  const skirtGeo = tracker.geo(new THREE.CylinderGeometry(0.615, 0.648, 0.145, 32, 4, true));
  const skPos = skirtGeo.attributes.position;
  for (let i = 0; i < skPos.count; i++) {
    const sx = skPos.getX(i);
    const sy = skPos.getY(i);
    const sz = skPos.getZ(i);
    const ang = Math.atan2(sz, sx);
    const drop = Math.max(0, (0.0725 - sy) / 0.145);
    const wave = 1.0 + Math.sin(ang * 12.0) * 0.028 * drop;
    skPos.setX(i, sx * wave);
    skPos.setZ(i, sz * wave);
  }
  skPos.needsUpdate = true;
  skirtGeo.computeVertexNormals();
  const clothSkirt = new THREE.Mesh(skirtGeo, laceClothMat);
  clothSkirt.position.y = 0.720;

  teaTable.add(
    pedestalMesh,
    tabletop,
    tableGoldRim,
    clothTop,
    clothSkirt,
    makeSoftShadow(0.78, 0.78, 0.46, 0.0038, 'oval'),
    makeSoftShadow(1.74, 1.74, 0.34, 0.0058, 'oval')
  );
  teaAreaGroup.add(teaTable);

  // 2. R8 P0-1：三姐妹雪瓷下午茶具组（精修重排彻底清零茶杯与茶壶穿模，3 只杯距茶壶心均 >= 0.35m，三层架马卡龙升级真实双壳+奶油夹心+盘面微影！）
  const teaService = (() => {
    const g = new THREE.Group();
    g.name = 'garden_sisters_tea_service';

    const teaPorcelainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf8fbff,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    }));
    const teaGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c472,
      roughness: 0.24,
      metalness: 0.88,
    }));
    const teaBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.32,
      metalness: 0.20,
    }));
    const teaLiquidMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x9a4814,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }));

    // (a) 描金雪瓷茶壶（位于西偏北象限 (-0.17, 0, -0.04)，rotY=-0.35 使壶嘴优雅朝东南、提手朝西北）
    const potGroup = new THREE.Group();
    potGroup.name = 'tea_teapot';
    potGroup.position.set(-0.17, 0, -0.04);
    potGroup.rotation.y = -0.35;

    const potProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.068, 0.0),
      new THREE.Vector2(0.062, 0.015),
      new THREE.Vector2(0.115, 0.055),
      new THREE.Vector2(0.125, 0.105),
      new THREE.Vector2(0.102, 0.155),
      new THREE.Vector2(0.068, 0.185),
      new THREE.Vector2(0.076, 0.198),
      new THREE.Vector2(0.065, 0.205),
    ];
    potGroup.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(potProfile, 28)), teaPorcelainMat));

    const lidProfile = [
      new THREE.Vector2(0.066, 0.198),
      new THREE.Vector2(0.058, 0.222),
      new THREE.Vector2(0.028, 0.238),
      new THREE.Vector2(0.002, 0.242),
    ];
    potGroup.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(lidProfile, 24)), teaPorcelainMat));
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.016, 12, 10)), teaGoldMat);
    finial.position.y = 0.256;
    const potBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.124, 0.0045, 8, 32)), teaGoldMat);
    potBand.rotation.x = Math.PI * 0.5;
    potBand.position.y = 0.102;
    const potBlueBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.074, 0.004, 8, 28)), teaBlueMat);
    potBlueBand.rotation.x = Math.PI * 0.5;
    potBlueBand.position.y = 0.194;
    potGroup.add(finial, potBand, potBlueBand);

    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.095, 0.065, 0),
      new THREE.Vector3(0.155, 0.088, 0),
      new THREE.Vector3(0.175, 0.158, 0),
      new THREE.Vector3(0.208, 0.196, 0),
    ]);
    potGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 18, 0.013, 10, false)), teaPorcelainMat));
    const spoutTip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.014, 0.003, 8, 16)), teaGoldMat);
    spoutTip.position.set(0.208, 0.196, 0);
    spoutTip.rotation.y = Math.PI * 0.4;
    potGroup.add(spoutTip);

    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.072, 0.176, 0),
      new THREE.Vector3(-0.158, 0.188, 0),
      new THREE.Vector3(-0.182, 0.122, 0),
      new THREE.Vector3(-0.146, 0.064, 0),
      new THREE.Vector3(-0.098, 0.056, 0),
    ]);
    potGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(handleCurve, 18, 0.010, 8, false)), teaPorcelainMat));
    potGroup.add(makeSoftShadow(0.29, 0.29, 0.34, 0.002, 'oval'));
    g.add(potGroup);

    // (b) 三层描金点心架（位于东北象限 (0.22, 0, -0.15)，距茶壶心 0.405m，双壳圆顶马卡龙+奶油夹心+盘面微影）
    const standGroup = new THREE.Group();
    standGroup.name = 'tea_pastry_stand';
    standGroup.position.set(0.22, 0, -0.15);

    const stemProfile = [
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.066, 0),
      new THREE.Vector2(0.046, 0.024),
      new THREE.Vector2(0.012, 0.052),
      new THREE.Vector2(0.010, 0.44),
      new THREE.Vector2(0.018, 0.46),
      new THREE.Vector2(0.002, 0.47),
    ];
    standGroup.add(new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(stemProfile, 18)), teaGoldMat));
    const topLoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.006, 8, 22)), teaGoldMat);
    topLoop.position.y = 0.50;
    standGroup.add(topLoop);

    // 真实法式双壳圆顶马卡龙共享 LatheGeometry（下壳 + 奶油夹心层 + 上壳弧顶与酥脆裙边 pied）
    const macBotShellGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.000),
      new THREE.Vector2(0.021, 0.000),
      new THREE.Vector2(0.0255, 0.0032),
      new THREE.Vector2(0.0248, 0.0076),
      new THREE.Vector2(0.0264, 0.0096), // 下壳酥边 pied
      new THREE.Vector2(0.0225, 0.0102),
      new THREE.Vector2(0.002, 0.0102),
    ], 18));
    const macTopShellGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0144),
      new THREE.Vector2(0.0225, 0.0144),
      new THREE.Vector2(0.0264, 0.0154), // 上壳酥边 pied
      new THREE.Vector2(0.0252, 0.0184),
      new THREE.Vector2(0.0222, 0.0224),
      new THREE.Vector2(0.0145, 0.0252),
      new THREE.Vector2(0.002, 0.0262),
    ], 18));
    const macCreamCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.0228, 0.0228, 0.0056, 16));
    const macCreamPipeGeo = tracker.geo(new THREE.TorusGeometry(0.0226, 0.0038, 8, 18));
    macCreamPipeGeo.rotateX(Math.PI * 0.5);

    const macaronSpecs = [
      { shell: 0xf7b2c6, cream: 0xfff8ee }, // 覆盆子樱粉 + 香草奶油
      { shell: 0xa6d2fa, cream: 0xf6fbff }, // 冰晶海盐蓝 + 鲜奶霜
      { shell: 0xfee59e, cream: 0xfffaf0 }, // 柠檬蜂蜜金 + 淡奶酪
      { shell: 0xd8c4f8, cream: 0xfbf7ff }, // 薰衣草淡紫 + 奶油
      { shell: 0xb7dfa8, cream: 0xfdf9ef }, // 开心果嫩绿 + 白巧奶油
      { shell: 0xfbc7a4, cream: 0xfff5ea }, // 白桃蜜杏 + 鲜奶油
    ];
    const creamMats = macaronSpecs.map((ms) => tracker.mat(new THREE.MeshStandardMaterial({
      color: ms.cream,
      roughness: 0.42,
      metalness: 0.02,
    })));
    const shellMats = macaronSpecs.map((ms) => tracker.mat(new THREE.MeshPhysicalMaterial({
      color: ms.shell,
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.32,
      clearcoatRoughness: 0.38,
    })));

    const tiers = [
      { y: 0.06, r: 0.172, treats: 6 },
      { y: 0.22, r: 0.136, treats: 5 },
      { y: 0.37, r: 0.102, treats: 3 },
    ];
    tiers.forEach((tier, ti) => {
      const plateProfile = [
        new THREE.Vector2(0.012, 0),
        new THREE.Vector2(tier.r * 0.78, 0.004),
        new THREE.Vector2(tier.r, 0.022),
        new THREE.Vector2(tier.r * 0.96, 0.024),
        new THREE.Vector2(tier.r * 0.75, 0.008),
        new THREE.Vector2(0.012, 0.008),
      ];
      const plate = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(plateProfile, 32)), teaPorcelainMat);
      plate.position.y = tier.y;
      const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(tier.r * 0.985, 0.0032, 8, 32)), teaGoldMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = tier.y + 0.023;
      standGroup.add(plate, rim);

      for (let m = 0; m < tier.treats; m++) {
        const a = (m / tier.treats) * Math.PI * 2 + ti * 0.55;
        const pr = tier.r * 0.54;
        const mx = Math.cos(a) * pr;
        const mz = Math.sin(a) * pr;
        const specIdx = (m + ti * 2) % macaronSpecs.length;

        const macGrp = new THREE.Group();
        macGrp.position.set(mx, tier.y + 0.0082, mz);
        macGrp.rotation.y = a + 0.4;
        const botShell = new THREE.Mesh(macBotShellGeo, shellMats[specIdx]);
        const topShell = new THREE.Mesh(macTopShellGeo, shellMats[specIdx]);
        const creamCore = new THREE.Mesh(macCreamCoreGeo, creamMats[specIdx]);
        creamCore.position.y = 0.0124;
        const creamPipe = new THREE.Mesh(macCreamPipeGeo, creamMats[specIdx]);
        creamPipe.position.y = 0.0124;
        // 每枚马卡龙正下方紧贴瓷盘面的柔和 Contact Shadow 微影
        const plateShadow = makeSoftShadow(0.072, 0.072, 0.24, 0.0012, 'oval');
        macGrp.add(plateShadow, botShell, creamCore, creamPipe, topShell);
        standGroup.add(macGrp);
      }
    });
    standGroup.add(makeSoftShadow(0.36, 0.36, 0.36, 0.002, 'oval'));
    g.add(standGroup);

    // (c) 3 只雪瓷描金茶杯 + 杯碟 + 鎏金茶匙（全部移至桌沿空闲象限，距茶壶心分别为 0.352m / 0.396m / 0.551m >= 0.30m，零穿模！）
    const saucerGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.044, 0),
      new THREE.Vector2(0.078, 0.016),
      new THREE.Vector2(0.075, 0.019),
      new THREE.Vector2(0.042, 0.005),
      new THREE.Vector2(0.002, 0.005),
    ], 24));
    const cupGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.006),
      new THREE.Vector2(0.026, 0.006),
      new THREE.Vector2(0.038, 0.028),
      new THREE.Vector2(0.048, 0.062),
      new THREE.Vector2(0.045, 0.064),
      new THREE.Vector2(0.035, 0.028),
      new THREE.Vector2(0.023, 0.011),
      new THREE.Vector2(0.002, 0.011),
    ], 24));
    const cupHandleGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.044, 0.056, 0),
      new THREE.Vector3(0.068, 0.052, 0),
      new THREE.Vector3(0.064, 0.024, 0),
      new THREE.Vector3(0.036, 0.020, 0),
    ]), 12, 0.0045, 8, false));
    const cupRimGeo = tracker.geo(new THREE.TorusGeometry(0.0465, 0.0022, 8, 24));
    const saucerRimGeo = tracker.geo(new THREE.TorusGeometry(0.076, 0.0018, 6, 24));
    const teaDiscGeo = tracker.geo(new THREE.CircleGeometry(0.040, 20));
    teaDiscGeo.rotateX(-Math.PI * 0.5);
    const spoonGeo = tracker.geo(new THREE.BoxGeometry(0.088, 0.004, 0.009));

    const cupSpecs = [
      { name: 'tea_cup_north', x: -0.08, z: -0.38, rotY: 0.25 },
      { name: 'tea_cup_south', x: -0.06, z: 0.34,  rotY: -0.55 },
      { name: 'tea_cup_east',  x: 0.31,  z: 0.23,  rotY: 1.05 },
    ];
    for (let i = 0; i < cupSpecs.length; i++) {
      const cs = cupSpecs[i];
      const cg = new THREE.Group();
      cg.name = cs.name;
      cg.position.set(cs.x, 0, cs.z);
      cg.rotation.y = cs.rotY;
      const saucer = new THREE.Mesh(saucerGeo, teaPorcelainMat);
      const saucerRim = new THREE.Mesh(saucerRimGeo, teaGoldMat);
      saucerRim.rotation.x = Math.PI * 0.5;
      saucerRim.position.y = 0.0175;
      const cup = new THREE.Mesh(cupGeo, teaPorcelainMat);
      const handle = new THREE.Mesh(cupHandleGeo, teaPorcelainMat);
      const rim = new THREE.Mesh(cupRimGeo, teaGoldMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = 0.063;
      const tea = new THREE.Mesh(teaDiscGeo, teaLiquidMat);
      tea.position.y = 0.048;
      const spoon = new THREE.Mesh(spoonGeo, teaGoldMat);
      spoon.position.set(-0.01, 0.014, 0.054);
      spoon.rotation.y = 0.25;
      cg.add(saucer, saucerRim, cup, handle, rim, tea, spoon, makeSoftShadow(0.19, 0.19, 0.28, 0.002, 'oval'));
      g.add(cg);
    }

    // (d) 茶壶嘴袅袅升腾的柔和白汽（单调递增时钟驱动）
    const steamWisps = [];
    const steamTex = safeGetTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());
    const spoutWorldX = -0.17 + Math.cos(-0.35) * 0.208;
    const spoutWorldZ = -0.04 - Math.sin(-0.35) * 0.208;
    for (let i = 0; i < 3; i++) {
      const sm = tracker.mat(new THREE.SpriteMaterial({
        map: steamTex,
        color: 0xf4f9ff,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(sm);
      sp.position.set(spoutWorldX, 0.22 + i * 0.07, spoutWorldZ);
      sp.scale.set(0.10, 0.15, 1);
      g.add(sp);
      steamWisps.push({ sprite: sp, mat: sm, phase: i * 2.1 });
    }

    g.scale.setScalar(1.02);
    g.update = (elapsed = 0) => {
      for (let i = 0; i < steamWisps.length; i++) {
        const sw = steamWisps[i];
        const cycle = ((elapsed * 0.32 + sw.phase) % 1.0);
        sw.sprite.position.y = 0.20 + cycle * 0.28;
        sw.sprite.position.x = spoutWorldX + Math.sin(elapsed * 1.8 + sw.phase) * 0.022;
        sw.sprite.position.z = spoutWorldZ + Math.cos(elapsed * 1.4 + sw.phase) * 0.016;
        sw.sprite.scale.set(0.065 + cycle * 0.095, 0.095 + cycle * 0.135, 1);
        sw.mat.opacity = Math.sin(cycle * Math.PI) * 0.24;
      }
    };
    return g;
  })();
  teaService.position.set(2.15, PATH_Y + 0.792, 1.92);
  teaService.rotation.y = 0.28;
  teaAreaGroup.add(teaService);

  // 3. 三把巴洛克白漆铸铁花园茶椅（配皇家蓝天鹅绒软垫与接触阴影，错落围在西/东/南三侧）
  function buildBaroqueGardenChair(x, z, ry) {
    const cg = new THREE.Group();
    cg.position.set(x, PATH_Y, z);
    cg.rotation.y = ry;

    const legGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.019, 0.44, 8));
    const chairFootGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.025, 0.022, 8));
    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, whiteIronMat);
      leg.position.set(lx, 0.22, lz);
      const foot = new THREE.Mesh(chairFootGeo, goldMat);
      foot.position.set(lx, 0.011, lz);
      const lAO = makeSoftShadow(0.14, 0.14, 0.46, 0.0025, 'oval');
      lAO.position.set(lx, 0.0025, lz);
      cg.add(leg, foot, lAO);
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
      makeSoftShadow(0.76, 0.76, 0.34, 0.006, 'oval')
    );
    return cg;
  }
  teaAreaGroup.add(buildBaroqueGardenChair(2.04, 1.06, 0.12));   // 北侧椅（贝阿特丽丝位，与蕾丝桌裙留足净空！）
  teaAreaGroup.add(buildBaroqueGardenChair(2.84, 1.70, -1.36));  // 东侧椅（R9 P1：按实机复核移至 (2.84, 1.70, ry=-1.36)，彻底清零边几穿模！）
  teaAreaGroup.add(buildBaroqueGardenChair(2.04, 2.74, Math.PI + 0.12)); // 南侧椅（爱丽丝位，净离桌裙与南路缘！）

  // 4. 配套欧式巴洛克四弯腿雕花雪瓷边几（R9 P1：缩至 tw=0.32, td=0.24 并移至 (3.48, 2.48)，与东椅/东玫瑰花钵净距 >= 0.25m！）
  const sideTable = new THREE.Group();
  sideTable.position.set(3.48, PATH_Y, 2.48);
  {
    // 圆角倒角优雅雪瓷桌面（ExtrudeGeometry，柔和弧角无生硬方块感）
    const topSh = new THREE.Shape();
    const tw = 0.32, td = 0.24, cr = 0.082;
    topSh.moveTo(-tw + cr, -td);
    topSh.lineTo(tw - cr, -td);
    topSh.quadraticCurveTo(tw, -td, tw, -td + cr);
    topSh.lineTo(tw, td - cr);
    topSh.quadraticCurveTo(tw, td, tw - cr, td);
    topSh.lineTo(-tw + cr, td);
    topSh.quadraticCurveTo(-tw, td, -tw, td - cr);
    topSh.lineTo(-tw, -td + cr);
    topSh.quadraticCurveTo(-tw, -td, -tw + cr, -td);
    const topGeo = tracker.geo(new THREE.ExtrudeGeometry(topSh, {
      depth: 0.034,
      bevelEnabled: true,
      bevelThickness: 0.011,
      bevelSize: 0.011,
      bevelSegments: 3,
      curveSegments: 10,
    }));
    topGeo.rotateX(Math.PI * 0.5);
    const stTop = new THREE.Mesh(topGeo, porcelainMat);
    stTop.position.y = 0.57;
    stTop.castShadow = true;
    stTop.receiveShadow = true;

    // 桌沿香槟淡金线脚裙边与下层置物托盘
    const stApron = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.26, 0.24, 0.048, 24)),
      whiteStoneMat
    );
    stApron.scale.set(1.14, 1, 0.84);
    stApron.position.y = 0.51;

    const stGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.264, 0.009, 8, 32)), goldMat);
    stGoldRing.rotation.x = Math.PI * 0.5;
    stGoldRing.scale.set(1.20, 0.88, 1);
    stGoldRing.position.y = 0.545;

    const lowerShelf = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.195, 0.195, 0.024, 24)),
      porcelainMat
    );
    lowerShelf.scale.set(1.18, 1, 0.86);
    lowerShelf.position.y = 0.18;
    const lowerGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.200, 0.0075, 6, 28)), goldMat);
    lowerGoldRim.rotation.x = Math.PI * 0.5;
    lowerGoldRim.scale.set(1.18, 0.86, 1);
    lowerGoldRim.position.y = 0.19;

    // 4 条巴洛克 S 形雕花弯腿（Cabriole Legs）+ 贴地平底鎏金脚套与单足接触 AO
    const sideFootGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.026, 0.024, 10));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.24, 0.52, sz * 0.17),
        new THREE.Vector3(sx * 0.27, 0.39, sz * 0.195),
        new THREE.Vector3(sx * 0.225, 0.22, sz * 0.16),
        new THREE.Vector3(sx * 0.255, 0.08, sz * 0.185),
        new THREE.Vector3(sx * 0.27, 0.014, sz * 0.20),
      ]);
      const leg = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 14, 0.018, 8, false)), whiteIronMat);
      leg.castShadow = true;
      const foot = new THREE.Mesh(sideFootGeo, goldMat);
      foot.position.set(sx * 0.27, 0.012, sz * 0.20);
      const fAO = makeSoftShadow(0.15, 0.15, 0.44, 0.0025, 'oval');
      fAO.position.set(sx * 0.27, 0.0025, sz * 0.20);
      const kneeBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.021, 8, 6)), goldMat);
      kneeBoss.position.set(sx * 0.265, 0.45, sz * 0.185);
      sideTable.add(leg, foot, fAO, kneeBoss);
    });

    sideTable.add(
      stTop,
      stApron,
      stGoldRing,
      lowerShelf,
      lowerGoldRim,
      makeSoftShadow(0.86, 0.68, 0.36, 0.006, 'oval')
    );
  }
  teaAreaGroup.add(sideTable);

  const floraBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 29,
    withShadow: true,
  });
  floraBooks.position.set(3.44, PATH_Y + 0.586, 2.48);
  floraBooks.rotation.y = -0.32;
  teaAreaGroup.add(floraBooks);

  /* ==========================================================================
   * 【二】英雄道具景 2 · 花园写生画架组（R9：微调画架至 -1.68, 2.24、画凳至 -0.66, 2.36 留足清晰净距！）
   * ========================================================================== */
  const easelAreaGroup = new THREE.Group();
  easelAreaGroup.name = 'garden_easel_area';
  group.add(easelAreaGroup);

  const easelGroup = new THREE.Group();
  easelGroup.position.set(-1.68, PATH_Y, 2.24);
  easelGroup.rotation.y = 0.26;

  // 定制胡桃木三脚画架（双前斜腿 + 后撑腿 + 托画横梁 + 鎏金雕花卡扣）
  const frontLegGeo = tracker.geo(new THREE.BoxGeometry(0.052, 1.78, 0.048));
  [-0.36, 0.36].forEach((lx) => {
    const leg = new THREE.Mesh(frontLegGeo, walnutMat);
    leg.position.set(lx * 0.72, 0.86, 0.08);
    leg.rotation.z = lx > 0 ? 0.14 : -0.14;
    leg.rotation.x = -0.13;
    leg.castShadow = true;
    easelGroup.add(leg);
  });
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 1.72, 0.048)), walnutMat);
  backLeg.position.set(0, 0.805, -0.34);
  backLeg.rotation.x = 0.32;
  backLeg.castShadow = true;

  const midMast = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.056, 1.50, 0.044)), honeyWoodMat);
  midMast.position.set(0, 1.08, -0.02);
  midMast.rotation.x = -0.13;

  const shelfBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.055, 0.115)), honeyWoodMat);
  shelfBar.position.set(0, 0.88, 0.14);
  shelfBar.rotation.x = -0.13;
  const shelfTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.20, 0.018, 0.022)), goldMat);
  shelfTrim.position.set(0, 0.905, 0.195);
  const topClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 0.065, 0.095)), goldMat);
  topClamp.position.set(0, 1.75, -0.04);

  easelGroup.add(
    backLeg,
    midMast,
    shelfBar,
    shelfTrim,
    topClamp,
    makeSoftShadow(1.48, 1.28, 0.38, 0.006, 'oval')
  );

  // 独立精雕巴洛克雕金画框 + 显式绑定 worldTex.artTexture('easel_garden_watercolor') 高清 1:1 UV 水彩画布
  const easelBoard = new THREE.Group();
  easelBoard.position.set(0, 1.32, 0.07);
  easelBoard.rotation.x = -0.13;
  {
    const frameW = 1.08, frameH = 0.82, border = 0.064;
    const hw = frameW * 0.5, hh = frameH * 0.5;
    const iw = hw - border, ih = hh - border;

    // 巴洛克斜角雕金外框（中空开口，绝对零遮挡画布正面！）
    const fShape = new THREE.Shape();
    fShape.moveTo(-hw, -hh);
    fShape.lineTo(hw, -hh);
    fShape.lineTo(hw, hh);
    fShape.lineTo(-hw, hh);
    fShape.closePath();
    const fHole = new THREE.Path();
    fHole.moveTo(-iw, -ih);
    fHole.lineTo(iw, -ih);
    fHole.lineTo(iw, ih);
    fHole.lineTo(-iw, ih);
    fHole.closePath();
    fShape.holes.push(fHole);

    const frameMesh = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(fShape, {
        depth: 0.042,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.016,
        bevelSegments: 2,
      })),
      goldMat
    );
    frameMesh.castShadow = true;

    // 胡桃木画板背衬
    const backBoard = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(frameW - 0.02, frameH - 0.02, 0.022)),
      walnutMat
    );
    backBoard.position.z = -0.012;

    // 四角精雕镀金花结与顶冠饰
    const rosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.022, 10));
    rosetteGeo.rotateX(Math.PI * 0.5);
    [[-hw + 0.036, -hh + 0.036], [hw - 0.036, -hh + 0.036], [-hw + 0.036, hh - 0.036], [hw - 0.036, hh - 0.036]].forEach(([rx, ry]) => {
      const rMesh = new THREE.Mesh(rosetteGeo, goldMat);
      rMesh.position.set(rx, ry, 0.056);
      easelBoard.add(rMesh);
    });

    // 显式绑定高清 GPT 水彩画 worldTex.artTexture('easel_garden_watercolor')，带柔和自发光保鲜与完整 [0..1] UV
    const rawEaselArt = safeGetTex(() => worldTex && typeof worldTex.artTexture === 'function' && worldTex.artTexture('easel_garden_watercolor'));
    const easelArtTex = (rawEaselArt && rawEaselArt.isTexture)
      ? rawEaselArt
      : ((rawEaselArt && rawEaselArt.map) || createGardenWatercolorTex(THREE, tracker));
    if (easelArtTex) {
      easelArtTex.wrapS = THREE.ClampToEdgeWrapping;
      easelArtTex.wrapT = THREE.ClampToEdgeWrapping;
      easelArtTex.repeat.set(1, 1);
      easelArtTex.offset.set(0, 0);
      if ('SRGBColorSpace' in THREE) easelArtTex.colorSpace = THREE.SRGBColorSpace;
      easelArtTex.needsUpdate = true;
    }

    const artCanvasGeo = tracker.geo(new THREE.PlaneGeometry(iw * 2.02, ih * 2.02));
    const artCanvasMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: easelArtTex,
      emissiveMap: easelArtTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.18,
      roughness: 0.65,
      metalness: 0.02,
    }));
    const artCanvas = new THREE.Mesh(artCanvasGeo, artCanvasMat);
    artCanvas.position.set(0, 0, 0.034);

    easelBoard.add(backBoard, frameMesh, artCanvas);
  }
  easelGroup.add(easelBoard);
  easelAreaGroup.add(easelGroup);

  // 精致欧式车床弯腿雕花雪瓷鎏金画凳（R9：移至 -0.66, 2.36 彻底脱离画架斜腿，升级象牙雪瓷+香槟金审美，比例雅致克制！）
  const paintStool = new THREE.Group();
  paintStool.position.set(-0.66, PATH_Y, 2.36);
  paintStool.rotation.y = -0.22;
  {
    // 车床曲线倒角象牙雪瓷坐座框 + 象牙白丝绒软垫与香槟金细滚边
    const seatFrameProfile = [
      new THREE.Vector2(0.002, 0.408),
      new THREE.Vector2(0.215, 0.408),
      new THREE.Vector2(0.238, 0.422),
      new THREE.Vector2(0.246, 0.446),
      new THREE.Vector2(0.234, 0.464),
      new THREE.Vector2(0.210, 0.464),
      new THREE.Vector2(0.002, 0.464),
    ];
    const stoolFrame = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(seatFrameProfile, 28)), porcelainMat);
    stoolFrame.castShadow = true;
    stoolFrame.receiveShadow = true;

    const stoolCushion = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.208, 0.218, 0.034, 24)),
      creamVelvetMat
    );
    stoolCushion.position.y = 0.474;
    stoolCushion.receiveShadow = true;

    const stoolGoldPiping = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.214, 0.008, 8, 28)), goldMat);
    stoolGoldPiping.rotation.x = Math.PI * 0.5;
    stoolGoldPiping.position.y = 0.468;

    // 4 条车床车旋葫芦形欧式雪瓷雕花腿 + 香槟金铜箍/脚套与下部交叉撑环
    const legLatheProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.020, 0.0),
      new THREE.Vector2(0.016, 0.04),
      new THREE.Vector2(0.024, 0.11),
      new THREE.Vector2(0.017, 0.17),
      new THREE.Vector2(0.026, 0.25),
      new THREE.Vector2(0.020, 0.34),
      new THREE.Vector2(0.028, 0.41),
      new THREE.Vector2(0.022, 0.43),
    ];
    const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(legLatheProfile, 12));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const leg = new THREE.Mesh(turnedLegGeo, whiteIronMat);
      leg.position.set(Math.cos(a) * 0.155, 0.0, Math.sin(a) * 0.155);
      leg.rotation.z = Math.cos(a) * 0.07;
      leg.rotation.x = -Math.sin(a) * 0.07;
      leg.castShadow = true;
      // 腿顶淡金铜箍与底部护脚铜套
      const cuff = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.025, 0.005, 6, 12)), goldMat);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(Math.cos(a) * 0.136, 0.39, Math.sin(a) * 0.136);
      const foot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.022, 0.032, 10)), goldMat);
      foot.position.set(Math.cos(a) * 0.156, 0.016, Math.sin(a) * 0.156);
      const sAO = makeSoftShadow(0.14, 0.14, 0.44, 0.0025, 'oval');
      sAO.position.set(Math.cos(a) * 0.156, 0.0025, Math.sin(a) * 0.156);
      paintStool.add(leg, cuff, foot, sAO);
    }

    // 下部车旋撑环与十字鎏金雕花撑架
    const stretcherRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.144, 0.011, 8, 24)), goldMat);
    stretcherRing.rotation.x = Math.PI * 0.5;
    stretcherRing.position.y = 0.15;
    const crossA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.28, 8)), whiteIronMat);
    crossA.rotation.z = Math.PI * 0.5;
    crossA.rotation.y = Math.PI * 0.25;
    crossA.position.y = 0.15;
    const crossB = crossA.clone();
    crossB.rotation.y = -Math.PI * 0.25;
    const centerFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.020, 10, 8)), goldMat);
    centerFinial.position.y = 0.156;

    paintStool.add(stoolFrame, stoolCushion, stoolGoldPiping, stretcherRing, crossA, crossB, centerFinial);
  }

  // R8 P0-3：椭圆手绘木调色盘（收敛至真实手握尺寸并移至左前象限，与右侧 3 只颜料罐与左后洗笔杯留足清晰间隙！）
  const paletteTex = createWatercolorPaletteTex(THREE, tracker);
  const paletteMesh = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.125, 0.125, 0.011, 28)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: paletteTex, color: 0xffffff, roughness: 0.54 }))
  );
  paletteMesh.scale.set(1.18, 1, 0.84);
  paletteMesh.position.set(-0.078, 0.497, 0.062);
  paletteMesh.rotation.y = 0.42;
  const paletteShadow = makeSoftShadow(0.32, 0.24, 0.22, 0.4922, 'oval');
  paletteShadow.position.set(-0.078, 0.4922, 0.062);
  paletteShadow.rotation.y = 0.42;
  paintStool.add(paletteShadow, paletteMesh);

  // R8 P0-3：3 只 LatheGeometry 收颈圆肩玻璃颜料罐（移至圆凳右/右后空白处，距调色盘边缘留白 >= 4.8cm 彻底零穿插！）
  const glassBottleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef8ff,
    roughness: 0.10,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.56,
  }));
  const pigmentSpecs = [
    { x: 0.118, z: -0.095, col: 0x1e40af },
    { x: 0.158, z: -0.022, col: 0xbe123c },
    { x: 0.132, z: 0.058,  col: 0xdcb45c },
  ];
  const bottleLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.022, 0.000),
    new THREE.Vector2(0.024, 0.006),
    new THREE.Vector2(0.024, 0.044),
    new THREE.Vector2(0.019, 0.054),
    new THREE.Vector2(0.013, 0.062),
    new THREE.Vector2(0.015, 0.068),
    new THREE.Vector2(0.012, 0.070),
  ], 18));
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.0125, 0.010, 0.020, 12));
  const inkGeo = tracker.geo(new THREE.CylinderGeometry(0.019, 0.0195, 0.038, 16));
  pigmentSpecs.forEach((ps) => {
    const outer = new THREE.Mesh(bottleLatheGeo, glassBottleMat);
    outer.position.set(ps.x, 0.491, ps.z);
    const ink = new THREE.Mesh(inkGeo, tracker.mat(new THREE.MeshStandardMaterial({ color: ps.col, roughness: 0.32 })));
    ink.position.set(ps.x, 0.513, ps.z);
    const cork = new THREE.Mesh(corkGeo, honeyWoodMat);
    cork.position.set(ps.x, 0.566, ps.z);
    const bSh = makeSoftShadow(0.064, 0.064, 0.24, 0.4922, 'oval');
    bSh.position.set(ps.x, 0.4922, ps.z);
    paintStool.add(bSh, ink, outer, cork);
  });

  // R8 P0-3：带真实 5.5mm 杯壁厚度、圈足与 3cm 可见深内腔的 LatheGeometry 雪瓷洗笔杯 + 2 支带金属笔箍水彩细笔
  const rinseCupGroup = new THREE.Group();
  rinseCupGroup.name = 'paint_rinse_cup';
  rinseCupGroup.position.set(-0.052, 0.491, -0.128);
  const rinseCupProfile = [
    new THREE.Vector2(0.002, 0.000),
    new THREE.Vector2(0.034, 0.000),
    new THREE.Vector2(0.036, 0.005),
    new THREE.Vector2(0.033, 0.011), // 圈足收腰
    new THREE.Vector2(0.043, 0.046),
    new THREE.Vector2(0.0475, 0.092),
    new THREE.Vector2(0.0465, 0.098), // 圆润杯口外唇
    new THREE.Vector2(0.0425, 0.099), // 5.5mm 真实杯壁厚度顶沿
    new THREE.Vector2(0.0405, 0.093), // 内壁入口
    new THREE.Vector2(0.0365, 0.048), // 深入陶瓷内腔
    new THREE.Vector2(0.029, 0.015),
    new THREE.Vector2(0.002, 0.013),
  ];
  const rinseCup = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(rinseCupProfile, 28)), porcelainMat);
  rinseCup.castShadow = true;
  rinseCup.receiveShadow = true;
  const rinseGoldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.0445, 0.0024, 8, 28)), goldMat);
  rinseGoldRim.rotation.x = Math.PI * 0.5;
  rinseGoldRim.position.y = 0.098;
  // 内腔偏下泛蓝清澈洗笔水面（y=0.066，上方露出 3.2cm 真实釉面内壁深度！）
  const rinseWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.0375, 24)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      roughness: 0.10,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    }))
  );
  rinseWater.rotation.x = -Math.PI * 0.5;
  rinseWater.position.y = 0.066;

  // 2 支带黄铜笔箍与柔锥毛尖的水彩细笔（准确斜倚于杯底与内壁口沿之间，零穿杯壁）
  const ferruleGeo = tracker.geo(new THREE.CylinderGeometry(0.0046, 0.0048, 0.026, 10));
  const bristleGeo = tracker.geo(new THREE.ConeGeometry(0.0044, 0.018, 10));
  const bristleMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a6e, roughness: 0.55 }));
  [
    { x: -0.004, z: 0.006, rx: 0.08, rz: 0.20, handleCol: walnutMat },
    { x: 0.006,  z: -0.005, rx: -0.07, rz: -0.17, handleCol: honeyWoodMat },
  ].forEach((bs) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(bs.x, 0.015, bs.z);
    bGrp.rotation.set(bs.rx, 0, bs.rz);
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0032, 0.0048, 0.195, 8)), bs.handleCol);
    shaft.position.y = 0.125;
    const ferrule = new THREE.Mesh(ferruleGeo, goldMat);
    ferrule.position.y = 0.028;
    const tip = new THREE.Mesh(bristleGeo, bristleMat);
    tip.rotation.x = Math.PI;
    tip.position.y = 0.008;
    bGrp.add(shaft, ferrule, tip);
    rinseCupGroup.add(bGrp);
  });
  rinseCupGroup.add(rinseCup, rinseGoldRim, rinseWater, makeSoftShadow(0.11, 0.11, 0.28, 0.0012, 'oval'));

  paintStool.add(
    rinseCupGroup,
    makeSoftShadow(0.84, 0.84, 0.36, 0.006, 'oval')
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
      makeSoftShadow(0.64, 0.50, 0.34, 0.006, 'oval')
    );
    return cg;
  }

  /** 定制 LatheGeometry 釉面雪瓷蓝金雕花盆（P0-1：湿润腐殖土丘+绒绿苔藓盖 + 3A 体积化绿叶内核与弧曲裙叶 + 圆润 3D 绣球花球/月季！） */
  function buildPorcelainRosePlanter(x, y, z, { style = 'frostBloom', scale = 1.0, seed = 61 } = {}) {
    const ug = new THREE.Group();
    ug.position.set(x, y, z);
    const pRng = makeSeededRng(seed * 251 + 19);

    // 圆润盆口厚度与内收瓷壁 + 宽稳雪瓷圆形底盘托座（严丝合缝贴地 y=0.000 零浮空）
    const saucerBase = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.204, 0.222, 0.026, 22)),
      whiteStoneMat
    );
    saucerBase.position.y = 0.013;
    saucerBase.receiveShadow = true;

    const urnProfile = [
      new THREE.Vector2(0.002, 0.018),
      new THREE.Vector2(0.188, 0.018),
      new THREE.Vector2(0.145, 0.08),
      new THREE.Vector2(0.112, 0.18),
      new THREE.Vector2(0.245, 0.34),
      new THREE.Vector2(0.268, 0.48),
      new THREE.Vector2(0.305, 0.54),
      new THREE.Vector2(0.286, 0.56),
      new THREE.Vector2(0.258, 0.552),
      new THREE.Vector2(0.242, 0.492),
    ];
    const urn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(urnProfile, 22)), porcelainMat);
    urn.castShadow = true;

    // 1. 立体微隆湿润腐殖土丘 + 100% 覆土绒绿苔藓垫（彻底消除死黑平土面）
    const soilMound = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.248, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      planterSoilMat
    );
    soilMound.scale.set(1.0, 0.28, 1.0);
    soilMound.position.y = 0.495;
    soilMound.receiveShadow = true;

    const mossCap = new THREE.Mesh(planterMossGeo, planterMossMat);
    mossCap.position.y = 0.522;
    mossCap.rotation.y = pRng() * Math.PI * 2;
    mossCap.receiveShadow = true;

    const blueBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.256, 0.014, 8, 24)), royalBlueVelvetMat);
    blueBand.rotation.x = Math.PI * 0.5;
    blueBand.position.y = 0.42;

    const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.296, 0.011, 8, 24)), goldMat);
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = 0.545;

    // 2. R8 P0-2：缩容深林绿哑光暗核心 + 72 片高密度三层 3D 实体弧弯卵叶包覆（彻底告别光秃塑料球与棱球内核！）
    const shrubCrown = new THREE.Group();
    shrubCrown.position.y = 0.52;

    const planterDarkCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x245634,
      roughness: 0.94,
      metalness: 0.0,
    }));
    const planterCoreGeo = tracker.geo(new THREE.SphereGeometry(0.115, 10, 8));
    [
      [0, 0.14, 0, 1.18, 0.96, 1.18],
      [-0.09, 0.10, 0.07, 0.88, 0.78, 0.88],
      [0.09, 0.11, -0.06, 0.88, 0.78, 0.88],
    ].forEach(([cx, cy, cz, sx, sy, sz]) => {
      const cMesh = new THREE.Mesh(planterCoreGeo, planterDarkCoreMat);
      cMesh.position.set(cx, cy, cz);
      cMesh.scale.set(sx, sy, sz);
      shrubCrown.add(cMesh);
    });

    // 72 片高密三层 3D 弧弯卵形叶片（内层深绿 -> 中层常青 -> 外层暖嫩绿垂裙，完全包裹盆口且打破圆球感！）
    const leafCount = 72;
    const leafInst = new THREE.InstancedMesh(planterLeafGeo, planterLeafMat, leafCount);
    const lDum = new THREE.Object3D();
    const lCol = new THREE.Color();
    const innerLeafTints = [0x92ba8d, 0x82ad82];
    const midLeafTints = [0xbfe2b4, 0xcde9be];
    const outerLeafTints = [0xe4f7d8, 0xf2fce8];
    const golden = 2.399963229728653;
    for (let i = 0; i < leafCount; i++) {
      let rad, ly, tiltX, yawY, sc, tintList;
      if (i < 24) {
        // 环盆底裙宽阔外展叶（严密遮盖盆口与泥土）
        const a = (i / 24) * Math.PI * 2 + (pRng() - 0.5) * 0.24;
        rad = 0.17 + pRng() * 0.075;
        ly = 0.03 + pRng() * 0.065;
        tiltX = 1.12 + pRng() * 0.28;
        yawY = Math.atan2(Math.cos(a), Math.sin(a));
        sc = 1.06 + pRng() * 0.24;
        tintList = midLeafTints;
        lDum.position.set(Math.cos(a) * rad, ly, Math.sin(a) * rad);
      } else if (i < 48) {
        // 中层饱满立体叶冠
        const k = i - 24;
        const a = k * golden + (pRng() - 0.5) * 0.32;
        rad = 0.11 + pRng() * 0.09;
        ly = 0.10 + (k / 24) * 0.16 + (pRng() - 0.5) * 0.03;
        tiltX = 0.72 + pRng() * 0.36;
        yawY = Math.atan2(Math.cos(a), Math.sin(a));
        sc = 0.96 + pRng() * 0.24;
        tintList = i % 3 === 0 ? innerLeafTints : midLeafTints;
        lDum.position.set(Math.cos(a) * rad, ly, Math.sin(a) * rad);
      } else {
        // 外层受光蓬松新叶与花间衬叶
        const k = i - 48;
        const a = k * golden + 0.8 + (pRng() - 0.5) * 0.35;
        rad = 0.07 + pRng() * 0.12;
        ly = 0.18 + (k / 24) * 0.14 + (pRng() - 0.5) * 0.03;
        tiltX = 0.45 + pRng() * 0.42;
        yawY = Math.atan2(Math.cos(a), Math.sin(a));
        sc = 0.84 + pRng() * 0.24;
        tintList = outerLeafTints;
        lDum.position.set(Math.cos(a) * rad, ly, Math.sin(a) * rad);
      }
      lDum.rotation.set(tiltX, yawY, (pRng() - 0.5) * 0.34);
      lDum.scale.setScalar(sc);
      lDum.updateMatrix();
      leafInst.setMatrixAt(i, lDum.matrix);
      lCol.setHex(tintList[i % tintList.length]);
      leafInst.setColorAt(i, lCol);
    }
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    shrubCrown.add(leafInst);

    // 3. 饱满立体花冠：绣球采用 9 团圆润 4 瓣碗状半球花球（冰粉蓝/淡薰衣草/象牙白）；月季采用 14 朵多层弧曲玫瑰
    const isHydrangea = style === 'frostBloom';
    if (isHydrangea) {
      const hydrangeaCols = [0xa2d0ff, 0xc2dfff, 0xc8baff, 0xf2f8ff, 0x92c4fc, 0xd8ccff, 0xe8f3ff, 0xadd6ff, 0xf7fbff];
      const domeSpots = [
        // 顶冠主球 + 5 团中层环抱花球 + 3 团外缘丰润肩球
        { x: 0.00, y: 0.37, z: 0.00, sc: 1.24, tilt: 0.08, yaw: 0.2 },
        { x: 0.16, y: 0.29, z: 0.09, sc: 1.08, tilt: 0.42, yaw: 1.0 },
        { x: -0.15, y: 0.30, z: 0.11, sc: 1.10, tilt: 0.44, yaw: -0.9 },
        { x: 0.02, y: 0.28, z: -0.17, sc: 1.06, tilt: 0.46, yaw: 3.0 },
        { x: -0.17, y: 0.26, z: -0.11, sc: 1.02, tilt: 0.52, yaw: -2.2 },
        { x: 0.17, y: 0.26, z: -0.10, sc: 1.04, tilt: 0.50, yaw: 2.1 },
        { x: 0.00, y: 0.22, z: 0.21, sc: 0.96, tilt: 0.64, yaw: 0.0 },
        { x: -0.22, y: 0.19, z: 0.02, sc: 0.94, tilt: 0.68, yaw: -1.5 },
        { x: 0.22, y: 0.19, z: 0.01, sc: 0.94, tilt: 0.66, yaw: 1.5 },
      ];
      const domeInst = new THREE.InstancedMesh(hydrangeaDomeGeo, hydrangeaFloretMat, domeSpots.length);
      for (let i = 0; i < domeSpots.length; i++) {
        const sp = domeSpots[i];
        const jx = (pRng() - 0.5) * 0.024;
        const jy = (pRng() - 0.5) * 0.018;
        const jz = (pRng() - 0.5) * 0.024;
        lDum.position.set(sp.x + jx, sp.y + jy, sp.z + jz);
        lDum.rotation.set(sp.tilt + (pRng() - 0.5) * 0.14, sp.yaw + pRng() * 0.8, (pRng() - 0.5) * 0.16);
        lDum.scale.setScalar(sp.sc * (0.95 + pRng() * 0.12));
        lDum.updateMatrix();
        domeInst.setMatrixAt(i, lDum.matrix);
        lCol.setHex(hydrangeaCols[(i + seed) % hydrangeaCols.length]);
        domeInst.setColorAt(i, lCol);
      }
      domeInst.instanceMatrix.needsUpdate = true;
      if (domeInst.instanceColor) domeInst.instanceColor.needsUpdate = true;
      shrubCrown.add(domeInst);
    } else {
      const rosePalette = [0xd9264e, 0xf27d95, 0xfff5f0, 0xe6486e, 0xffdde6, 0xfff8f4];
      const roseCount = 14;
      const roseInst = new THREE.InstancedMesh(planterRoseGeo, planterRoseMat, roseCount);
      for (let i = 0; i < roseCount; i++) {
        const frac = (i + 0.5) / roseCount;
        const phi = Math.acos(1 - 1.12 * frac);
        const theta = i * golden + 0.6 + pRng() * 0.35;
        const rad = 0.22 + pRng() * 0.075;
        const fx = Math.sin(phi) * Math.cos(theta) * rad;
        const fy = 0.21 + Math.cos(phi) * rad * 0.84;
        const fz = Math.sin(phi) * Math.sin(theta) * rad;
        lDum.position.set(fx, fy, fz);
        lDum.rotation.set(phi * 0.66, theta, (pRng() - 0.5) * 0.35);
        lDum.scale.setScalar(1.12 + pRng() * 0.34);
        lDum.updateMatrix();
        roseInst.setMatrixAt(i, lDum.matrix);
        lCol.setHex(rosePalette[i % rosePalette.length]);
        roseInst.setColorAt(i, lCol);
      }
      roseInst.instanceMatrix.needsUpdate = true;
      if (roseInst.instanceColor) roseInst.instanceColor.needsUpdate = true;
      shrubCrown.add(roseInst);
    }

    ug.add(
      saucerBase,
      urn,
      soilMound,
      mossCap,
      blueBand,
      goldRim,
      shrubCrown,
      makeSoftShadow(0.56, 0.56, 0.50, 0.0025, 'oval'),
      makeSoftShadow(0.90, 0.90, 0.34, 0.0055, 'oval')
    );
    if (scale !== 1.0) ug.scale.setScalar(scale);
    foliageItems.push({
      update(elapsed, env) {
        const w = (env && typeof env.windStrength === 'number') ? env.windStrength : 0.28;
        shrubCrown.rotation.z = Math.sin(elapsed * 1.55 + seed) * (0.012 + w * 0.020);
        shrubCrown.rotation.x = Math.cos(elapsed * 1.25 + seed) * (0.008 + w * 0.014);
      },
    });
    return ug;
  }

  // A. R4+R9：东侧凉亭南前沿开阔石板坪园艺器物组（彻底移出喷泉范围，全面重铸为枫丹皇家雪瓷鎏金园艺花篮提箱！）
  const eastWateringCan = buildCopperWateringCan(7.62, PATH_Y, 0.38, -0.52);
  eastWateringCan.scale.setScalar(0.84);
  eastWateringCan.name = 'garden_east_watering_can';
  const eastRosePlanter = buildPorcelainRosePlanter(6.32, PATH_Y, -0.48, { style: 'frostBloom', scale: 0.90, seed: 61 });
  eastRosePlanter.name = 'garden_east_rose_planter';
  group.add(eastWateringCan, eastRosePlanter);

  // R9 3A 重铸：枫丹皇家「雪瓷象牙漆木 × 皇家蓝珐琅 × 香槟金镂空菱格雕花园艺提篮箱」（彻底取代旧版粗糙棕色木条箱！）
  const gardenCrate = new THREE.Group();
  gardenCrate.name = 'garden_east_crate';
  gardenCrate.position.set(6.88, PATH_Y, 0.24);
  gardenCrate.rotation.y = 0.30;
  {
    const caddyIvoryMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f7fc,
      roughness: 0.34,
      metalness: 0.08,
    }));
    const caddyEnamelMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e4bb8,
      roughness: 0.32,
      metalness: 0.24,
    }));
    const caddyCeladonMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd9eef4,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    }));
    const crateSoilMat = planterSoilMat;
    rainWetMats.push(caddyIvoryMat, caddyEnamelMat);

    // 1. 4 只车削香槟金球足（Bun Feet）+ 倒角雪瓷底托框与下沉内底板（抬离地坪 0.032m，轻盈优雅零笨重！）
    const bunFootGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.000),
      new THREE.Vector2(0.022, 0.000),
      new THREE.Vector2(0.030, 0.012),
      new THREE.Vector2(0.028, 0.024),
      new THREE.Vector2(0.018, 0.034),
    ], 14));
    const cornerPostGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.020, 0.032),
      new THREE.Vector2(0.024, 0.045),
      new THREE.Vector2(0.021, 0.242),
      new THREE.Vector2(0.026, 0.258),
      new THREE.Vector2(0.020, 0.272),
    ], 14));
    const acornFinialGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.000),
      new THREE.Vector2(0.020, 0.004),
      new THREE.Vector2(0.022, 0.018),
      new THREE.Vector2(0.014, 0.034),
      new THREE.Vector2(0.002, 0.044),
    ], 12));
    [[-0.252, -0.168], [0.252, -0.168], [-0.252, 0.168], [0.252, 0.168]].forEach(([px, pz]) => {
      const foot = new THREE.Mesh(bunFootGeo, goldMat);
      foot.position.set(px, 0, pz);
      const post = new THREE.Mesh(cornerPostGeo, caddyIvoryMat);
      post.position.set(px, 0, pz);
      post.castShadow = true;
      const fin = new THREE.Mesh(acornFinialGeo, goldMat);
      fin.position.set(px, 0.270, pz);
      gardenCrate.add(foot, post, fin);
    });

    // 倒角底托与上沿线脚框（Extrude/分层线脚）+ 下沉雪瓷内底板 y=0.052
    const basePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.548, 0.026, 0.380)), caddyIvoryMat);
    basePlinth.position.y = 0.045;
    basePlinth.receiveShadow = true;
    const baseGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.556, 0.010, 0.388)), goldMat);
    baseGoldTrim.position.y = 0.034;
    const innerFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.490, 0.014, 0.320)), whiteStoneMat);
    innerFloor.position.y = 0.056;
    gardenCrate.add(basePlinth, baseGoldTrim, innerFloor);

    // 2. 四周皇家蓝珐琅凹框栏板 + 香槟金雕花边框与镂空菱格细丝（长边/短边精致通透！）
    const longTopRailGeo = tracker.geo(new THREE.BoxGeometry(0.516, 0.028, 0.026));
    const longPanelGeo = tracker.geo(new THREE.BoxGeometry(0.476, 0.154, 0.012));
    const longGoldLineGeo = tracker.geo(new THREE.BoxGeometry(0.494, 0.008, 0.030));
    const shortTopRailGeo = tracker.geo(new THREE.BoxGeometry(0.026, 0.028, 0.348));
    const shortPanelGeo = tracker.geo(new THREE.BoxGeometry(0.012, 0.154, 0.308));
    const shortGoldLineGeo = tracker.geo(new THREE.BoxGeometry(0.030, 0.008, 0.326));
    const latticeBarGeo = tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.18, 6));
    const latticeGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.014, 0));

    [-0.168, 0.168].forEach((sz) => {
      const topR = new THREE.Mesh(longTopRailGeo, caddyIvoryMat);
      topR.position.set(0, 0.248, sz);
      topR.castShadow = true;
      const topG = new THREE.Mesh(longGoldLineGeo, goldMat);
      topG.position.set(0, 0.264, sz);
      const botG = new THREE.Mesh(longGoldLineGeo, goldMat);
      botG.position.set(0, 0.068, sz);
      const pan = new THREE.Mesh(longPanelGeo, caddyEnamelMat);
      pan.position.set(0, 0.156, sz);
      gardenCrate.add(topR, topG, botG, pan);
      // 3 组香槟金交叉菱格与中心菱形星徽
      [-0.145, 0, 0.145].forEach((lx) => {
        const d1 = new THREE.Mesh(latticeBarGeo, goldMat);
        d1.position.set(lx, 0.156, sz + Math.sign(sz) * 0.009);
        d1.rotation.z = 0.62;
        const d2 = new THREE.Mesh(latticeBarGeo, goldMat);
        d2.position.set(lx, 0.156, sz + Math.sign(sz) * 0.009);
        d2.rotation.z = -0.62;
        const gem = new THREE.Mesh(latticeGemGeo, goldMat);
        gem.scale.set(1.0, 1.0, 0.45);
        gem.position.set(lx, 0.156, sz + Math.sign(sz) * 0.013);
        gardenCrate.add(d1, d2, gem);
      });
    });

    [-0.252, 0.252].forEach((sx) => {
      const topR = new THREE.Mesh(shortTopRailGeo, caddyIvoryMat);
      topR.position.set(sx, 0.248, 0);
      topR.castShadow = true;
      const topG = new THREE.Mesh(shortGoldLineGeo, goldMat);
      topG.position.set(sx, 0.264, 0);
      const botG = new THREE.Mesh(shortGoldLineGeo, goldMat);
      botG.position.set(sx, 0.068, 0);
      const pan = new THREE.Mesh(shortPanelGeo, caddyEnamelMat);
      pan.position.set(sx, 0.156, 0);
      gardenCrate.add(topR, topG, botG, pan);
      [-0.075, 0.075].forEach((lz) => {
        const d1 = new THREE.Mesh(latticeBarGeo, goldMat);
        d1.position.set(sx + Math.sign(sx) * 0.009, 0.156, lz);
        d1.rotation.x = 0.62;
        const d2 = new THREE.Mesh(latticeBarGeo, goldMat);
        d2.position.set(sx + Math.sign(sx) * 0.009, 0.156, lz);
        d2.rotation.x = -0.62;
        gardenCrate.add(d1, d2);
      });
    });

    // 3. 两侧上缘优雅弧形香槟金提柄 + 雪瓷车削握套
    const handleCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.016, 10));
    const handleGripGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.092, 12));
    handleGripGeo.rotateX(Math.PI * 0.5);
    [-1, 1].forEach((side) => {
      const hx = side * 0.252;
      const handleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(hx, 0.260, -0.078),
        new THREE.Vector3(hx + side * 0.018, 0.312, -0.052),
        new THREE.Vector3(hx + side * 0.024, 0.330, 0),
        new THREE.Vector3(hx + side * 0.018, 0.312, 0.052),
        new THREE.Vector3(hx, 0.260, 0.078),
      ]);
      const handleMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(handleCurve, 16, 0.0085, 8, false)),
        goldMat
      );
      handleMesh.castShadow = true;
      const grip = new THREE.Mesh(handleGripGeo, caddyIvoryMat);
      grip.position.set(hx + side * 0.024, 0.330, 0);
      gardenCrate.add(handleMesh, grip);
      [-0.078, 0.078].forEach((hz) => {
        const col = new THREE.Mesh(handleCollarGeo, goldMat);
        col.position.set(hx, 0.264, hz);
        gardenCrate.add(col);
      });
    });

    // 4. 箱内凹槽实装 2 只釉面雪瓷/冰青描金育苗钵（含丰盈嫩叶与粉白小玫瑰蕾）+ 丝带麻绳卷 + 锻钢鎏金修枝剪（稳落于 y=0.063！）
    const finePotProfile = [
      new THREE.Vector2(0.002, 0.000),
      new THREE.Vector2(0.056, 0.000),
      new THREE.Vector2(0.078, 0.130),
      new THREE.Vector2(0.088, 0.136),
      new THREE.Vector2(0.090, 0.162),
      new THREE.Vector2(0.076, 0.164),
      new THREE.Vector2(0.068, 0.128),
      new THREE.Vector2(0.048, 0.028),
      new THREE.Vector2(0.002, 0.028),
    ];
    const finePotGeo = tracker.geo(new THREE.LatheGeometry(finePotProfile, 20));
    const potGoldRingGeo = tracker.geo(new THREE.TorusGeometry(0.088, 0.0045, 6, 20));
    potGoldRingGeo.rotateX(Math.PI * 0.5);
    const sproutLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x458e52, roughness: 0.56, side: THREE.DoubleSide }));
    const miniRoseBudMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7b2c4, roughness: 0.42 }));

    // 育苗钵 1（雪瓷描金 + 丰盈月季幼苗）
    const pot1Group = new THREE.Group();
    pot1Group.position.set(-0.138, 0.063, -0.010);
    const pot1Mesh = new THREE.Mesh(finePotGeo, porcelainMat);
    pot1Mesh.castShadow = true;
    const pot1Rim = new THREE.Mesh(potGoldRingGeo, goldMat);
    pot1Rim.position.y = 0.156;
    const pot1Soil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.062, 0.020, 14)), crateSoilMat);
    pot1Soil.position.y = 0.136;
    const sproutStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.005, 0.082, 6)), sproutLeafMat);
    sproutStem.position.y = 0.175;
    for (let li = 0; li < 5; li++) {
      const la = (li / 5) * Math.PI * 2 + 0.25;
      const lf = new THREE.Mesh(planterLeafGeo, sproutLeafMat);
      lf.position.set(Math.cos(la) * 0.018, 0.175 + (li % 2) * 0.022, Math.sin(la) * 0.018);
      lf.rotation.set(0.68, la, 0.15);
      lf.scale.setScalar(0.46);
      pot1Group.add(lf);
    }
    const miniBud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 10, 8)), miniRoseBudMat);
    miniBud.position.set(0, 0.228, 0);
    pot1Group.add(pot1Mesh, pot1Rim, pot1Soil, sproutStem, miniBud);
    gardenCrate.add(pot1Group);

    // 育苗钵 2（冰青釉瓷描金 + 盛放霜蓝小花簇）
    const pot2Group = new THREE.Group();
    pot2Group.position.set(0.022, 0.063, -0.020);
    pot2Group.scale.setScalar(0.92);
    const pot2Mesh = new THREE.Mesh(finePotGeo, caddyCeladonMat);
    pot2Mesh.castShadow = true;
    const pot2Rim = new THREE.Mesh(potGoldRingGeo, goldMat);
    pot2Rim.position.y = 0.156;
    const pot2Soil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.062, 0.020, 14)), crateSoilMat);
    pot2Soil.position.y = 0.136;
    for (let li = 0; li < 4; li++) {
      const la = (li / 4) * Math.PI * 2 + 0.6;
      const lf = new THREE.Mesh(planterLeafGeo, sproutLeafMat);
      lf.position.set(Math.cos(la) * 0.020, 0.172, Math.sin(la) * 0.020);
      lf.rotation.set(0.75, la, -0.12);
      lf.scale.setScalar(0.42);
      pot2Group.add(lf);
    }
    const frostBud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 10, 8)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0xbfe2ff, roughness: 0.36 })));
    frostBud.position.set(0, 0.215, 0);
    pot2Group.add(pot2Mesh, pot2Rim, pot2Soil, frostBud);
    gardenCrate.add(pot2Group);

    // 冰蓝丝带与园艺线轴（稳落箱内前右角）
    const twineSpool = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.064, 14)), tracker.mat(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.42 })));
    twineSpool.position.set(0.148, 0.095, -0.068);
    const spoolCapT = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.038, 0.008, 14)), goldMat);
    spoolCapT.position.set(0.148, 0.128, -0.068);
    gardenCrate.add(twineSpool, spoolCapT);

    // 欧式锻钢香槟金柄修枝剪（实装放于箱内右侧前凹槽）
    const shears = new THREE.Group();
    shears.position.set(0.145, 0.078, 0.052);
    shears.rotation.set(0.10, -0.58, 0.12);
    const shearPivot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.016, 10)), goldMat);
    shears.add(shearPivot);
    [-1, 1].forEach((side) => {
      const blade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.092, 0.007, 0.016)), forgedIronMat);
      blade.position.set(0.042, side * 0.0035, side * 0.010);
      blade.rotation.y = -side * 0.24;
      const gripCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, side * 0.0035, side * 0.005),
        new THREE.Vector3(-0.048, side * 0.0035, side * 0.022),
        new THREE.Vector3(-0.105, side * 0.0035, side * 0.028),
      ]);
      const grip = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(gripCurve, 10, 0.008, 6, false)), goldMat);
      shears.add(blade, grip);
    });
    gardenCrate.add(shears);
  }
  gardenCrate.add(makeSoftShadow(0.76, 0.56, 0.32, 0.006, 'oval'));
  group.add(gardenCrate);

  // 茶案与画架旁各添一只饱满绣球/月季雪瓷花盆（R9 P1：东盆移至 4.35, 2.52 确保与边几 3D 净距 >=0.26m；西盆移至 -3.04, 2.46 净离画架弯脖灯！）
  group.add(buildPorcelainRosePlanter(4.35, PATH_Y, 2.52, { style: 'rose', scale: 0.80, seed: 73 }));
  group.add(buildPorcelainRosePlanter(-3.04, PATH_Y, 2.46, { style: 'frostBloom', scale: 0.84, seed: 83 }));

  // B. 东侧霜玫瑰白石花钵园艺角（x = 12.35, z = 2.28，R9：升级 3 级倒角凹框雕花石座 + 香槟金腰线，水壶外移至 11.30 零穿模！）
  const eastRoseCorner = new THREE.Group();
  eastRoseCorner.name = 'garden_east_frost_rose_corner';
  group.add(eastRoseCorner);

  const frostUrnBaseStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.10, 0.86)), porcelainMat);
  frostUrnBaseStep.position.set(12.35, PATH_Y + 0.05, 2.28);
  frostUrnBaseStep.receiveShadow = true;
  const frostUrnPedestal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.32, 0.70)), whiteStoneMat);
  frostUrnPedestal.position.set(12.35, PATH_Y + 0.26, 2.28);
  frostUrnPedestal.castShadow = true;
  frostUrnPedestal.receiveShadow = true;
  const frostUrnPanelX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.22, 0.72)), porcelainMat);
  frostUrnPanelX.position.set(12.35, PATH_Y + 0.26, 2.28);
  const frostUrnPanelZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.22, 0.46)), porcelainMat);
  frostUrnPanelZ.position.set(12.35, PATH_Y + 0.26, 2.28);
  const frostUrnGoldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.022, 0.76)), goldMat);
  frostUrnGoldBand.position.set(12.35, PATH_Y + 0.425, 2.28);
  const frostUrnCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.06, 0.84)), porcelainMat);
  frostUrnCap.position.set(12.35, PATH_Y + 0.46, 2.28);
  const frostUrnShadow = makeSoftShadow(1.24, 1.24, 0.34, PATH_Y + 0.006, 'oval');
  frostUrnShadow.position.set(12.35, PATH_Y + 0.006, 2.28);
  eastRoseCorner.add(frostUrnBaseStep, frostUrnPedestal, frostUrnPanelX, frostUrnPanelZ, frostUrnGoldBand, frostUrnCap, frostUrnShadow);

  const heroFrostUrn = buildPorcelainRosePlanter(12.35, PATH_Y + 0.49, 2.28, {
    style: 'frostBloom',
    scale: 1.12,
    seed: 97,
  });
  eastRoseCorner.add(heroFrostUrn);
  const eastCornerWateringCan = buildCopperWateringCan(11.28, PATH_Y, 2.36, 0.55);
  eastCornerWateringCan.scale.setScalar(0.84);
  eastRoseCorner.add(eastCornerWateringCan);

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

  // D. 4 盏车床雕花深青铁艺花灯（W2 3A：新增暖金双层体积光晕 + 内外双环地面暖金光池 + 接地核心 AO，零穿模！）
  const glowDiscTex = safeGetTex(() => worldTex && typeof worldTex.glowDisc === 'function' && worldTex.glowDisc());
  const warmAuraTex = (() => {
    const sz = 128;
    const c = makeSafeCanvas(sz, sz);
    if (!c) return glowDiscTex;
    const ctx = c.getContext('2d');
    if (!ctx) return glowDiscTex;
    const cx = sz * 0.5;
    const gr = ctx.createRadialGradient(cx, cx, 2, cx, cx, cx);
    gr.addColorStop(0.0, 'rgba(255, 224, 146, 0.94)');
    gr.addColorStop(0.24, 'rgba(255, 207, 112, 0.68)');
    gr.addColorStop(0.58, 'rgba(255, 174, 70, 0.26)');
    gr.addColorStop(1.0, 'rgba(255, 150, 48, 0.0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, sz, sz);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();
  const lanternSpecs = [
    { x: 5.62,  z: 2.52,  style: 'curved',   height: 2.68, ry: Math.PI * 0.86, tag: 'tea' },
    { x: -4.32, z: 2.52,  style: 'curved',   height: 2.68, ry: -0.16,          tag: 'easel' },
    { x: 12.25, z: -1.05, style: 'standing', height: 3.05, ry: 0.0,            tag: 'plaza' },
    { x: 13.85, z: 2.38,  style: 'curved',   height: 2.72, ry: Math.PI * 0.82, tag: 'rose' },
  ];

  const lanternPlinthBotGeo = tracker.geo(new THREE.CylinderGeometry(0.36, 0.42, 0.14, 8));
  const lanternPlinthTopGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 0.10, 8));
  const lanternPlinthGoldGeo = tracker.geo(new THREE.TorusGeometry(0.29, 0.012, 8, 16));
  lanternPlinthGoldGeo.rotateX(Math.PI * 0.5);

  const carvedLanterns = [];
  const poolCoreGeo = tracker.geo(new THREE.CircleGeometry(0.98, 24));
  poolCoreGeo.rotateX(-Math.PI * 0.5);
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.88, 28));
  poolGeo.rotateX(-Math.PI * 0.5);

  lanternSpecs.forEach((spec, idx) => {
    const holder = new THREE.Group();
    holder.name = `garden_lantern_${spec.tag}`;
    holder.position.set(spec.x, PATH_Y, spec.z);

    // 完整贴地双层雪瓷八角石基座 + 双层接地接触 AO（稳落于石径 PATH_Y，杜绝灯柱悬空！）
    const pBot = new THREE.Mesh(lanternPlinthBotGeo, whiteStoneMat);
    pBot.position.y = 0.07;
    pBot.receiveShadow = true;
    const pTop = new THREE.Mesh(lanternPlinthTopGeo, porcelainMat);
    pTop.position.y = 0.19;
    pTop.receiveShadow = true;
    const pGold = new THREE.Mesh(lanternPlinthGoldGeo, goldMat);
    pGold.position.y = 0.24;
    holder.add(
      pBot,
      pTop,
      pGold,
      makeSoftShadow(0.94, 0.94, 0.48, 0.003, 'oval'),
      makeSoftShadow(1.36, 1.36, 0.30, 0.0055, 'oval')
    );

    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffcf70,
      glassColor: 0xffd888,
      ironColor: 0x24344c,
      goldTrim: true,
      withLight: false,
      withShadow: false,
      scale: 1.0,
    });
    post.position.y = 0.23;
    post.rotation.y = spec.ry;
    holder.add(post);

    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.68 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.68 : 0;
    const headY = spec.style === 'curved' ? (0.23 + spec.height - 0.34) : (0.23 + spec.height + 0.38);

    // 柔和暖琥珀金(#FFCF70)外层体积光晕（晴天柔和清晰，雨天自动提升 1.5×）
    const auraMat = tracker.mat(new THREE.SpriteMaterial({
      map: warmAuraTex || null,
      color: 0xffcf70,
      transparent: true,
      opacity: 0.30,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const auraSprite = new THREE.Sprite(auraMat);
    auraSprite.position.set(ox, headY, oz);
    auraSprite.scale.set(2.05, 2.05, 1);
    auraSprite.renderOrder = 5;
    holder.add(auraSprite);
    group.add(holder);

    // 双环暖琥珀金地面光池（稳落 y=0.047 石径顶面，晴天可见不过曝、雨天自动提升 1.5×）
    const poolCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: warmAuraTex || glowDiscTex,
      color: 0xffcf70,
      transparent: true,
      opacity: 0.19,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const poolCore = new THREE.Mesh(poolCoreGeo, poolCoreMat);
    poolCore.position.set(spec.x + ox, 0.0474, spec.z + oz);
    poolCore.renderOrder = 3;

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: warmAuraTex || glowDiscTex,
      color: 0xffba48,
      transparent: true,
      opacity: 0.14,
      blending: THREE.NormalBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(spec.x + ox, 0.0468, spec.z + oz);
    pool.renderOrder = 2;
    group.add(pool, poolCore);

    carvedLanterns.push({ post, auraMat, poolCoreMat, poolMat, phase: idx * 1.55, tag: spec.tag });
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
    // 沿南北雪瓷路缘石缝隙的小碎鹅卵石
    { x: -11.5, z: 3.04,  opts: { type: 'pebbles', count: 24, width: 12.0, depth: 0.42, scale: 0.72, color: 0x8b9ab0, seed: 301 } },
    { x: 9.8,   z: 3.04,  opts: { type: 'pebbles', count: 24, width: 12.0, depth: 0.42, scale: 0.72, color: 0x8b9ab0, seed: 307 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  // R8 P0-3：画架旁地面 2 张精雕水彩速写草稿纸（2–3mm 非对称自然卷边微弧 + 手绘铅笔草图纹 + 极淡冷灰蓝接地微影！）
  const sketchSheetSpecs = [
    { x: -1.16, z: 1.72, ry: 0.34, variant: 0, curlCornerX: 1, curlCornerZ: 1, curlH: 0.0028 },
    { x: -0.78, z: 1.84, ry: -0.48, variant: 1, curlCornerX: -1, curlCornerZ: 1, curlH: 0.0024 },
  ];
  sketchSheetSpecs.forEach((sp, si) => {
    const sheetGrp = new THREE.Group();
    sheetGrp.name = `garden_sketch_sheet_${si}`;
    sheetGrp.position.set(sp.x, PATH_Y, sp.z);
    sheetGrp.rotation.y = sp.ry;

    const w = 0.26;
    const h = 0.34;
    const sheetGeo = tracker.geo(new THREE.PlaneGeometry(w, h, 8, 8));
    sheetGeo.rotateX(-Math.PI * 0.5);
    const pAttr = sheetGeo.attributes.position;
    for (let i = 0; i < pAttr.count; i++) {
      const px = pAttr.getX(i);
      const pz = pAttr.getZ(i);
      const nx = px / (w * 0.5); // -1..1
      const nz = pz / (h * 0.5); // -1..1
      // 主角一角自然向上微卷 2.4–2.8mm，其余边角极柔和贴地起伏 ~0.6mm
      const cornerFactor = Math.max(0, (nx * sp.curlCornerX + 1) * 0.5) * Math.max(0, (nz * sp.curlCornerZ + 1) * 0.5);
      const oppFactor = Math.max(0, (-nx * sp.curlCornerX + 1) * 0.5) * Math.max(0, (-nz * sp.curlCornerZ + 1) * 0.5);
      const curlY = Math.pow(cornerFactor, 2.2) * sp.curlH + Math.pow(oppFactor, 2.6) * 0.0009 + Math.sin(nx * 2.1 + nz * 1.4) * 0.0003;
      pAttr.setY(i, 0.0026 + Math.max(0, curlY));
    }
    pAttr.needsUpdate = true;
    sheetGeo.computeVertexNormals();

    const sheetTex = createSketchSheetTex(THREE, tracker, sp.variant);
    const sheetMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: sheetTex,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.01,
      side: THREE.DoubleSide,
    }));
    const sheetMesh = new THREE.Mesh(sheetGeo, sheetMat);
    sheetMesh.receiveShadow = true;

    // 紧贴纸面正下方的极淡接地微影（兼顾卷边处柔阴影）
    const sheetShadow = makeSoftShadow(w + 0.055, h + 0.055, 0.17, 0.0012, 'rect');
    sheetShadow.position.set(0.006 * sp.curlCornerX, 0.0012, 0.006 * sp.curlCornerZ);
    sheetGrp.add(sheetShadow, sheetMesh);
    group.add(sheetGrp);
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
    '茶壶嘴轻轻吐出一缕白汽，混着庭院里湿润的玫瑰与松针气息。趁父亲和姐姐还没忙完公文，先在这里慢悠悠喝完这一壶吧。',
  ];

  const easelLines = [
    '水彩纸上的雪瓷喷泉已经染出晨光，右下角的玫瑰拱廊却只落了几笔淡铅笔线。调色盘边缘的普鲁士蓝还带着微潮，画笔安静地浸在泛蓝的洗笔水里。',
    '翻开落在画架脚边的一张速写草纸，背面多了一幅歪歪扭扭的小人简笔画——银色长发配着一柄比人还高的木剑，落款处画了朵笨拙的小风铃草，一看就是爱丽丝的手笔。',
    '抬头比对了一眼前方的喷泉与远方覆雪的蓝顶尖塔。晨雾散得比预想中快，若是再不落笔，这抹刚好落在水柱上的淡金色就该溜走了。',
  ];

  const frostRoseLines = [
    '高脚雪瓷花钵里的霜玫瑰开得正静，最外圈雪白花瓣上还凝着细碎晨露，内蕊却透出一点沉静的酒红。旁边的锻铜长嘴浇花壶柄仍留着微凉的水珠。',
    '指尖轻拂过一片带着薄霜的花叶，冷意顺着纹路化开，在晨光里折出极淡的冰蓝微光。维斯特利亚的冬天向来漫长，唯独这几株被魔力温养过的玫瑰四季不谢。',
    '铜浇花壶嘴上挂着半片白花瓣，像是早起打理花园的老园丁特意留下的小装饰。往东再走几步便是练武场与府门，这里的清静刚好适合出门前喘一口气。',
  ];

  function addPropMarker(x, z, color) {
    // 严格贴合石板顶面（createFloorMarker 内 ring 位于 y=0.018，故组根置于 PATH_Y - 0.012 使圆环精确紧贴 PATH_Y + 0.006 绝不悬空！）
    const fm = H.createFloorMarker(tracker, { color, radius: 0.58, isPortal: false, opacity: 0.16 });
    fm.group.position.set(x, PATH_Y - 0.012, z);
    group.add(fm.group);
    interactMarkers.push(fm);
  }
  addPropMarker(2.15, 1.44, 0xf3dca0);
  addPropMarker(-1.68, 1.44, 0xf3dca0);
  addPropMarker(12.35, 1.45, 0xe8d9b0);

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
      x: -1.68,
      z: 1.44,
      radius: 1.65,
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

    // 4. 4 盏车床雕花花灯柔和暖琥珀金(#FFCF70)灯罩、外围暖晕与 y=0.047 地面暖金光池（晴天柔和可见、雨天自动提升 1.5×）
    const warmLv = 0.18 + dusk * 0.62 + night * 0.96;
    const rainBoost = 1.0 + Math.min(1.0, rain) * 0.50;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'tea' ? teaBoost
        : cl.tag === 'easel' ? easelBoost
          : cl.tag === 'rose' ? roseBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);
      if (cl.post.glassMat) {
        if (cl.post.glassMat.emissive && typeof cl.post.glassMat.emissive.setHex === 'function') {
          cl.post.glassMat.emissive.setHex(0xffcf70);
        }
        const targetEmit = Math.min(1.55, (0.86 + dusk * 0.42 + night * 0.65 + tagBoost * 0.45) * rainBoost);
        cl.post.glassMat.emissiveIntensity = Math.max(cl.post.glassMat.emissiveIntensity, targetEmit);
      }

      const breath = 0.93 + 0.07 * Math.sin(elapsed * 4.0 + cl.phase);
      if (cl.auraMat) {
        cl.auraMat.opacity = Math.min(0.68, (0.28 + warmLv * 0.22 + tagBoost * 0.18) * rainBoost * breath);
      }
      if (cl.poolCoreMat) {
        cl.poolCoreMat.opacity = Math.min(0.50, (0.18 + warmLv * 0.18 + tagBoost * 0.16) * rainBoost * breath);
      }
      cl.poolMat.opacity = Math.min(
        0.30,
        (0.12 + dusk * 0.06 + night * 0.08 + tagBoost * 0.10) * rainBoost * breath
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
