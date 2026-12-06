(function(global){
'use strict';
/**
 * training_field.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 场景：阿斯拉 · 结界演武训练场 (Ultra-Detailed HD-2D 3D Scene)
 *
 * 5 阶段打磨：精制 -> 再精细化 -> 高质量化 -> 创意化 -> 检查
 * 创意亮点：
 *   1. 三击冰上切磋·动态霜阵展开（GLSL 六芒星霜阵铺展 + 3 座霜晶冰靶破土 + 银蓝冰棱斩与 3D 冰屑爆破）
 *   2. 风系移动靶魔导校准（黄铜齿轮拉杆 + 3 阶段 3D 魔导风轨穿梭 + 气流拖影与锁定准星）
 */

const SCENE_META = {
  id: 'training_field',
  walkBounds: { minX: -18, maxX: 18, minZ: -2.8, maxZ: 3.0 },
  camera: { height: 5.2, dist: 15.6, fov: 37, lookY: 2.3, minX: -12, maxX: 12 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['三击冰上切磋·动态霜阵展开', '风系移动靶魔导校准'],
};

/* ============================================================================
 * 内部辅助：确定性伪随机 & 高精度专属 Canvas 纹理绘制工厂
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

function createSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function registerCanvasTex(THREE, tracker, canvas, {
  repeat = false,
  rx = 1,
  ry = 1,
  srgb = true,
} = {}) {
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
  if (srgb && 'SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 细白演武沙地纹理（沙粒肌理、浅步辙与细微剑气划痕） */
function createArenaSandTexture(THREE, tracker) {
  const sz = 512;
  const c = createSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeRng(202607);

  ctx.fillStyle = '#dfe5ee';
  ctx.fillRect(0, 0, sz, sz);

  // 微弱起伏沙波底纹
  for (let y = 0; y < sz; y += 6) {
    const lum = 224 + Math.sin(y * 0.08) * 7;
    ctx.fillStyle = `rgba(${lum}, ${lum + 4}, ${lum + 10}, 0.28)`;
    ctx.fillRect(0, y, sz, 4);
  }

  // 细砂颗粒点缀
  for (let i = 0; i < 4200; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const bright = rng() > 0.45;
    ctx.fillStyle = bright
      ? `rgba(255, 255, 255, ${0.14 + rng() * 0.2})`
      : `rgba(148, 163, 184, ${0.12 + rng() * 0.16})`;
    ctx.fillRect(x, y, 1.5 + rng() * 2.2, 1.5 + rng() * 2.2);
  }

  // 演武留下的微弧剑痕与冰靴划迹
  ctx.strokeStyle = 'rgba(130, 152, 182, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const sx = rng() * sz;
    const sy = rng() * sz;
    ctx.beginPath();
    ctx.arc(sx, sy, 28 + rng() * 64, rng() * Math.PI, rng() * Math.PI + 1.1);
    ctx.stroke();
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 5, ry: 2.4 });
}

/** 霜雪石土外围地面纹理 */
function createSnowGroundTexture(THREE, tracker) {
  const sz = 512;
  const c = createSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeRng(88421);

  ctx.fillStyle = '#c8d5e5';
  ctx.fillRect(0, 0, sz, sz);

  for (let i = 0; i < 160; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 18 + rng() * 58;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    if (rng() > 0.35) {
      g.addColorStop(0, 'rgba(244, 249, 255, 0.48)');
      g.addColorStop(1, 'rgba(244, 249, 255, 0)');
    } else {
      g.addColorStop(0, 'rgba(145, 164, 186, 0.34)');
      g.addColorStop(1, 'rgba(145, 164, 186, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 9, ry: 6 });
}

/** 欧式错缝风化花岗青石板铺装 PBR 套件（漫反射 ±8.5% 逐砖微差 + 深凹砖缝 AO + Sobel 法线 + 高对比颗粒粗糙度） */
function createFlagstoneStepSuite(THREE, tracker, rx = 1.8, ry = 1.4) {
  const sz = 512;
  const mapC = createSafeCanvas(sz, sz);
  const roughC = createSafeCanvas(sz, sz);
  const normC = createSafeCanvas(sz, sz);
  if (!mapC || !roughC || !normC) {
    return { map: null, normalMap: null, roughnessMap: null };
  }
  const mapCtx = mapC.getContext('2d');
  const roughCtx = roughC.getContext('2d');
  const normCtx = normC.getContext('2d');
  if (!mapCtx || !roughCtx || !normCtx || typeof mapCtx.createImageData !== 'function') {
    return { map: null, normalMap: null, roughnessMap: null };
  }

  const mapImg = mapCtx.createImageData(sz, sz);
  const roughImg = roughCtx.createImageData(sz, sz);
  const normImg = normCtx.createImageData(sz, sz);
  const mapData = mapImg.data;
  const roughData = roughImg.data;
  const normData = normImg.data;
  const height = new Float32Array(sz * sz);

  const rows = 6;
  const cols = 4;
  const cellCount = rows * cols;
  const rng = makeRng(20261206);
  const bLum = new Float32Array(cellCount);
  const bWarm = new Float32Array(cellCount);
  const bElev = new Float32Array(cellCount);
  const bTiltX = new Float32Array(cellCount);
  const bTiltY = new Float32Array(cellCount);
  for (let i = 0; i < cellCount; i++) {
    // 单砖 ±8.5% 随机明暗微差与冷暖花岗岩微偏
    bLum[i] = 0.915 + rng() * 0.17;
    bWarm[i] = (rng() - 0.5) * 16;
    bElev[i] = (rng() - 0.5) * 0.08;
    bTiltX[i] = (rng() - 0.5) * 0.07;
    bTiltY[i] = (rng() - 0.5) * 0.07;
  }

  const hash2 = (x, y) => {
    const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const smoothstep = (e0, e1, v) => {
    const t = Math.max(0, Math.min(1, (v - e0) / Math.max(1e-5, e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));

  for (let y = 0; y < sz; y++) {
    const v = y / sz;
    const vf = v * rows;
    const r = Math.floor(vf) % rows;
    const lv = vf - Math.floor(vf);
    const rowOff = (r % 2) * 0.5;
    const rowBase = y * sz;

    for (let x = 0; x < sz; x++) {
      const u = x / sz;
      const uf = u * cols + rowOff;
      const cIdx = ((Math.floor(uf) % cols) + cols) % cols;
      const lu = uf - Math.floor(uf);
      const bid = r * cols + cIdx;

      // 细微不规则石边扰动（告别纯直线瓷砖感）
      const edgeJit = (hash2(Math.floor(x / 6), Math.floor(y / 6)) - 0.5) * 0.016;
      const dLeft = lu + edgeJit;
      const dRight = 1.0 - lu - edgeJit;
      const dTop = lv - edgeJit;
      const dBot = 1.0 - lv + edgeJit;
      const dX = Math.min(dLeft, dRight);
      const dY = Math.min(dTop, dBot);
      const edgeDist = Math.min(dX * 1.15, dY);

      const groutW = 0.048;
      const bevelW = 0.056;
      const stoneMask = smoothstep(groutW * 0.72, groutW + bevelW, edgeDist);
      const innerFlat = smoothstep(groutW + bevelW * 0.6, groutW + bevelW * 2.1, edgeDist);
      const creviceAO = smoothstep(groutW * 0.45, groutW + bevelW * 2.4, edgeDist);

      // 粗粝石面双频颗粒与矿物麻孔
      const nMacro = hash2(Math.floor(x / 8), Math.floor(y / 8));
      const nFine = hash2(x, y);
      const nMid = hash2(Math.floor(x / 3), Math.floor(y / 3));
      const pit = nMid < 0.22 ? (0.22 - nMid) * 3.2 : 0.0;
      const quartz = nFine > 0.90 ? (nFine - 0.90) * 4.5 : 0.0;

      // 高度场：深凹砂浆砖缝 (0.10..0.18) vs 略微拱起且带微倾斜/麻孔的石面 (0.64..0.86)
      const tilt = (lu - 0.5) * bTiltX[bid] + (lv - 0.5) * bTiltY[bid];
      const mortarH = 0.12 + nFine * 0.05;
      const crownH = 0.72 + bElev[bid] + tilt + innerFlat * 0.06
        + (nMacro - 0.5) * 0.06 + (nMid - 0.5) * 0.05 - pit * 0.12;
      const hVal = mortarH + (crownH - mortarH) * stoneMask;
      height[rowBase + x] = Math.max(0, Math.min(1, hVal));

      // 漫反射：高贵冷青灰花岗石板 + 单砖 ±8.5% 微差 + 深凹暗色砖缝 AO
      const surfVar = (nMacro - 0.5) * 16 + (nMid - 0.5) * 14 + (nFine - 0.5) * 9;
      const baseR = (176 + bWarm[bid] * 0.65) * bLum[bid] + surfVar - pit * 26 + quartz * 14;
      const baseG = (188 + bWarm[bid] * 0.15) * bLum[bid] + surfVar - pit * 24 + quartz * 15;
      const baseB = (206 - bWarm[bid] * 0.55) * bLum[bid] + surfVar - pit * 20 + quartz * 16;

      // 左上受光磨损倒角高光 vs 右下背光阴影 + 砖缘接触 AO
      const topLeft = (1.0 - smoothstep(groutW, groutW + bevelW * 1.4, Math.min(dTop, dLeft * 1.15))) * stoneMask;
      const botRight = (1.0 - smoothstep(groutW, groutW + bevelW * 1.4, Math.min(dBot, dRight * 1.15))) * stoneMask;
      const edgeRim = topLeft * 16 - botRight * 14;
      const aoMul = 0.74 + creviceAO * 0.26;

      const sr = (baseR + edgeRim) * aoMul;
      const sg = (baseG + edgeRim) * aoMul;
      const sb = (baseB + edgeRim * 1.05) * aoMul;

      // 深色砂浆砖缝（比砖面低 ~48% 亮度）
      const mGrit = (nFine - 0.5) * 16;
      const mr = 86 + mGrit;
      const mg = 94 + mGrit;
      const mb = 108 + mGrit;

      const p = (rowBase + x) << 2;
      mapData[p] = clampByte(mr + (sr - mr) * stoneMask);
      mapData[p + 1] = clampByte(mg + (sg - mg) * stoneMask);
      mapData[p + 2] = clampByte(mb + (sb - mb) * stoneMask);
      mapData[p + 3] = 255;

      // 高对比颗粒粗糙度：砖心踩踏磨损微润 (0.62..0.74) vs 颗粒麻孔 (0.80..0.90) vs 深砖缝 (0.94..0.98)
      const stoneRough = Math.max(
        0.60,
        Math.min(0.92, 0.74 - innerFlat * 0.10 + (nMid - 0.5) * 0.14 + pit * 0.18 - quartz * 0.08 + (1 - creviceAO) * 0.12)
      );
      const groutRough = Math.max(0.93, Math.min(0.98, 0.955 + (nFine - 0.5) * 0.04));
      const rb = clampByte((groutRough + (stoneRough - groutRough) * stoneMask) * 255);
      roughData[p] = rb;
      roughData[p + 1] = rb;
      roughData[p + 2] = rb;
      roughData[p + 3] = 255;
    }
  }

  // Sobel 高度场转切线空间法线贴图（无缝循环取样）
  const strength = 3.4;
  const hAt = (x, y) => height[((y + sz) % sz) * sz + ((x + sz) % sz)];
  for (let y = 0; y < sz; y++) {
    const rowBase = y * sz;
    for (let x = 0; x < sz; x++) {
      const tl = hAt(x - 1, y - 1), tc = hAt(x, y - 1), tr = hAt(x + 1, y - 1);
      const ml = hAt(x - 1, y),                         mr = hAt(x + 1, y);
      const bl = hAt(x - 1, y + 1), bc = hAt(x, y + 1), br = hAt(x + 1, y + 1);
      const dx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      const dy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;
      const p = (rowBase + x) << 2;
      normData[p] = clampByte(nx * 127.5 + 127.5);
      normData[p + 1] = clampByte(ny * 127.5 + 127.5);
      normData[p + 2] = clampByte(nz * 127.5 + 127.5);
      normData[p + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  normCtx.putImageData(normImg, 0, 0);

  return {
    map: registerCanvasTex(THREE, tracker, mapC, { repeat: true, rx, ry, srgb: true }),
    normalMap: registerCanvasTex(THREE, tracker, normC, { repeat: true, rx, ry, srgb: false }),
    roughnessMap: registerCanvasTex(THREE, tracker, roughC, { repeat: true, rx, ry, srgb: false }),
  };
}

/** 观礼看台皇家蓝提花大马士革丝绒华盖纹理（512×512 皇家蓝提花织锦 + 暗金菱格百合纹 + 香槟金宽编织饰带与垂坠金穗，彻底告别蓝白糖果条纹！） */
function createCanopyStripeTexture(THREE, tracker) {
  const sz = 512;
  const c = createSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 1. 皇家蓝提花丝绒主底色（柔和布幅垂褶明暗，彻底消除刺眼蓝白条纹感）
  const baseGrad = ctx.createLinearGradient(0, 0, 0, sz);
  baseGrad.addColorStop(0.0, '#102863');
  baseGrad.addColorStop(0.28, '#163b8e');
  baseGrad.addColorStop(0.65, '#1945a8');
  baseGrad.addColorStop(0.88, '#123179');
  baseGrad.addColorStop(1.0, '#0d2359');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, sz, sz);

  // 2. 细腻暗影布幅拼缝（4 幅同色皇家蓝丝绒，仅靠微弱明暗与极细金丝滚线区分，典雅高贵）
  const panels = 4;
  const pw = sz / panels;
  for (let i = 0; i < panels; i++) {
    const x0 = i * pw;
    const fold = ctx.createLinearGradient(x0, 0, x0 + pw, 0);
    fold.addColorStop(0.0, 'rgba(6, 14, 38, 0.24)');
    fold.addColorStop(0.14, 'rgba(255, 255, 255, 0.04)');
    fold.addColorStop(0.50, 'rgba(147, 197, 253, 0.09)');
    fold.addColorStop(0.86, 'rgba(255, 255, 255, 0.03)');
    fold.addColorStop(1.0, 'rgba(6, 14, 38, 0.24)');
    ctx.fillStyle = fold;
    ctx.fillRect(x0, 0, pw, sz);

    // 拼接处细腻暗金双针线
    ctx.strokeStyle = 'rgba(229, 193, 107, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x0 + 4, 0); ctx.lineTo(x0 + 4, sz - 76);
    ctx.moveTo(x0 + pw - 4, 0); ctx.lineTo(x0 + pw - 4, sz - 76);
    ctx.stroke();
  }

  // 3. 大马士革暗纹菱格 + 阿斯拉八芒星/冰晶百合提花纹样
  const step = 64;
  ctx.strokeStyle = 'rgba(186, 218, 255, 0.13)';
  ctx.lineWidth = 1.4;
  for (let y = -step; y < sz - 56; y += step) {
    for (let x = -step; x < sz + step; x += step) {
      const cx = x + step * 0.5;
      const cy = y + step * 0.5;
      // 菱格藤蔓框
      ctx.beginPath();
      ctx.moveTo(cx, cy - 28);
      ctx.quadraticCurveTo(cx + 14, cy - 14, cx + 28, cy);
      ctx.quadraticCurveTo(cx + 14, cy + 14, cx, cy + 28);
      ctx.quadraticCurveTo(cx - 14, cy + 14, cx - 28, cy);
      ctx.quadraticCurveTo(cx - 14, cy - 14, cx, cy - 28);
      ctx.closePath();
      ctx.stroke();

      // 中心精致淡金提花四瓣鸢尾星徽
      ctx.fillStyle = 'rgba(229, 193, 107, 0.22)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 11);
      ctx.lineTo(cx + 4, cy - 4);
      ctx.lineTo(cx + 11, cy);
      ctx.lineTo(cx + 4, cy + 4);
      ctx.lineTo(cx, cy + 11);
      ctx.lineTo(cx - 4, cy + 4);
      ctx.lineTo(cx - 11, cy);
      ctx.lineTo(cx - 4, cy - 4);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 4. 丝绒经纬织纹光泽
  ctx.fillStyle = 'rgba(255, 255, 255, 0.028)';
  for (let y = 0; y < sz; y += 5) ctx.fillRect(0, y, sz, 1.2);
  ctx.fillStyle = 'rgba(8, 16, 40, 0.032)';
  for (let x = 0; x < sz; x += 5) ctx.fillRect(x, 0, 1.2, sz);

  // 5. 檐口典雅雪瓷白细线 + 宽幅香槟金织锦滚边 + 深蓝底托 + 精致刺绣金穗边
  const hemShade = ctx.createLinearGradient(0, sz - 108, 0, sz);
  hemShade.addColorStop(0, 'rgba(8, 18, 48, 0)');
  hemShade.addColorStop(1, 'rgba(8, 18, 48, 0.34)');
  ctx.fillStyle = hemShade;
  ctx.fillRect(0, sz - 108, sz, 108);

  // 雪瓷细滚线
  ctx.fillStyle = 'rgba(241, 247, 255, 0.72)';
  ctx.fillRect(0, sz - 66, sz, 4);

  // 香槟金宽幅提花边带
  const goldGrad = ctx.createLinearGradient(0, sz - 56, 0, sz - 24);
  goldGrad.addColorStop(0.0, '#c89e47');
  goldGrad.addColorStop(0.35, '#f2d98e');
  goldGrad.addColorStop(0.65, '#e5c16b');
  goldGrad.addColorStop(1.0, '#b78932');
  ctx.fillStyle = goldGrad;
  ctx.fillRect(0, sz - 56, sz, 28);

  // 金带内暗蓝几何回纹点缀
  ctx.fillStyle = 'rgba(18, 43, 105, 0.55)';
  for (let gx = 10; gx < sz; gx += 24) {
    ctx.beginPath();
    ctx.moveTo(gx, sz - 42);
    ctx.lineTo(gx + 6, sz - 48);
    ctx.lineTo(gx + 12, sz - 42);
    ctx.lineTo(gx + 6, sz - 36);
    ctx.closePath();
    ctx.fill();
  }

  // 底部深宝蓝绒边 + 垂穗暗金丝线
  ctx.fillStyle = '#0e245c';
  ctx.fillRect(0, sz - 28, sz, 28);
  ctx.strokeStyle = 'rgba(235, 202, 118, 0.78)';
  ctx.lineWidth = 2;
  for (let fx = 4; fx < sz; fx += 8) {
    ctx.beginPath();
    ctx.moveTo(fx, sz - 26);
    ctx.lineTo(fx, sz - 4);
    ctx.stroke();
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 1, ry: 1 });
}

/** 实木镶铜风系魔导标靶纹理（512×512 温润橡木底盘 + 雕花黄铜嵌圈 + 皇家蓝雪瓷同心环 + 符文罗盘） */
function createWindTargetTexture(THREE, tracker) {
  const sz = 512;
  const cx = 256;
  const cy = 256;
  const c = createSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);

  // 1. 实木底盘剪裁圆与温润木纹底色
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.clip();

  const woodBg = ctx.createRadialGradient(cx - 28, cy - 32, 18, cx, cy, 250);
  woodBg.addColorStop(0, '#6e492e');
  woodBg.addColorStop(0.72, '#4f3320');
  woodBg.addColorStop(1, '#311f13');
  ctx.fillStyle = woodBg;
  ctx.fillRect(0, 0, sz, sz);

  // 细腻实木年轮/板纹
  ctx.strokeStyle = 'rgba(255, 228, 196, 0.07)';
  ctx.lineWidth = 2;
  for (let y = 0; y < sz; y += 9) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + Math.sin(y * 0.04) * 8, 340, y - Math.cos(y * 0.03) * 8, sz, y);
    ctx.stroke();
  }

  // 2. 阶梯釉面同心靶环（外铜圈 -> 雪瓷白 -> 深蓝釉 -> 象牙白 -> 冰青魔导环 -> 金心）
  const rings = [
    [244, '#b88c38'],
    [232, '#f2f7fc'],
    [194, '#1b479e'],
    [154, '#eef6ff'],
    [114, '#2f8cc4'],
    [76,  '#fbf8ec'],
    [42,  '#d8ab4c'],
    [22,  '#fef3c7'],
  ];
  for (const [r, col] of rings) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 镶嵌黄铜细环分隔线
  const brassLines = [232, 194, 154, 114, 76, 42];
  for (const r of brassLines) {
    ctx.strokeStyle = 'rgba(218, 174, 82, 0.85)';
    ctx.lineWidth = r > 180 ? 4 : 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 3. 精细风系星盘罗盘刻线与 12 处风翼符点
  ctx.strokeStyle = 'rgba(20, 42, 86, 0.45)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const inner = i % 2 === 0 ? 44 : 78;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 228, cy + Math.sin(a) * 228);
    ctx.stroke();
  }

  // 外环 12 枚黄铜铆钉与纤细风弧刻度
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rx = cx + Math.cos(a) * 213;
    const ry = cy + Math.sin(a) * 213;
    ctx.fillStyle = '#e5c16b';
    ctx.beginPath();
    ctx.arc(rx, ry, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6b4d16';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // 靶心四芒星风纹
  ctx.fillStyle = '#1b479e';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
    ctx.lineTo(cx + Math.cos(a + 0.35) * 12, cy + Math.sin(a + 0.35) * 12);
    ctx.lineTo(cx + Math.cos(a - 0.35) * 12, cy + Math.sin(a - 0.35) * 12);
    ctx.closePath();
    ctx.fill();
  }

  // 柔和表面做旧与球面高光过渡
  const vig = ctx.createRadialGradient(cx - 48, cy - 52, 20, cx, cy, 248);
  vig.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  vig.addColorStop(0.75, 'rgba(15, 23, 42, 0.0)');
  vig.addColorStop(1, 'rgba(15, 23, 42, 0.30)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, sz, sz);
  ctx.restore();

  return registerCanvasTex(THREE, tracker, c, { repeat: false });
}

/** 霜晶石柱纤细星盘魔导符文环纹理（1024×128 柔边羽化 + 精致天文刻度与手写星纹，彻底消除刺眼白铁丝网感） */
function createRuneBandTexture(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const c = createSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 上下柔化辉带底衬（上下边缘 alpha 柔和淡入淡出）
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.00, 'rgba(147, 197, 253, 0.0)');
  vGrad.addColorStop(0.22, 'rgba(147, 197, 253, 0.10)');
  vGrad.addColorStop(0.50, 'rgba(186, 230, 253, 0.18)');
  vGrad.addColorStop(0.78, 'rgba(147, 197, 253, 0.10)');
  vGrad.addColorStop(1.00, 'rgba(147, 197, 253, 0.0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  // 上下双道纤细星盘轨线（细金 + 冰青）
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.52)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 24); ctx.lineTo(w, 24);
  ctx.moveTo(0, h - 24); ctx.lineTo(w, h - 24);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(229, 193, 107, 0.44)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(0, 31); ctx.lineTo(w, 31);
  ctx.moveTo(0, h - 31); ctx.lineTo(w, h - 31);
  ctx.stroke();

  // 64 等分极细星盘刻度
  for (let i = 0; i < 64; i++) {
    const x = (i / 64) * w;
    const major = i % 4 === 0;
    const tick = major ? 10 : 5;
    ctx.strokeStyle = major ? 'rgba(229, 193, 107, 0.58)' : 'rgba(147, 197, 253, 0.36)';
    ctx.lineWidth = major ? 1.4 : 0.9;
    ctx.beginPath();
    ctx.moveTo(x, 24); ctx.lineTo(x, 24 + tick);
    ctx.moveTo(x, h - 24); ctx.lineTo(x, h - 24 - tick);
    ctx.stroke();
  }

  // 16 组错落雅致的星盘魔导书法符印（新月/四芒星/六角晶/星轨弧交替，细笔触低饱和）
  const cy = h * 0.5;
  const segW = w / 16;
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const cx = (i + 0.5) * segW;
    const kind = i % 4;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(224, 242, 254, 0.72)' : 'rgba(245, 224, 158, 0.66)';
    ctx.lineWidth = 1.6;

    if (kind === 0) {
      // 精致四芒星 + 虚圆
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 18); ctx.lineTo(cx, cy + 18);
      ctx.moveTo(cx - 18, cy); ctx.lineTo(cx + 18, cy);
      ctx.stroke();
    } else if (kind === 1) {
      // 双新月星弧
      ctx.beginPath();
      ctx.arc(cx - 4, cy, 13, -Math.PI * 0.65, Math.PI * 0.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 5, cy, 9, Math.PI * 0.45, Math.PI * 1.55);
      ctx.stroke();
    } else if (kind === 2) {
      // 纤细菱星 + 上下呼应点
      ctx.beginPath();
      ctx.moveTo(cx, cy - 15);
      ctx.quadraticCurveTo(cx + 4, cy - 4, cx + 15, cy);
      ctx.quadraticCurveTo(cx + 4, cy + 4, cx, cy + 15);
      ctx.quadraticCurveTo(cx - 4, cy + 4, cx - 15, cy);
      ctx.quadraticCurveTo(cx - 4, cy - 4, cx, cy - 15);
      ctx.stroke();
    } else {
      // 古典星盘双环斜轴
      ctx.beginPath();
      ctx.ellipse(cx, cy, 15, 7, 0.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy, 15, 7, -0.42, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 字符间距微小光点
    ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.beginPath();
    ctx.arc(i * segW, cy, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }

  return registerCanvasTex(THREE, tracker, c, { repeat: true, rx: 2, ry: 1 });
}

/** 动态翻页「艾诺比试记录板」Canvas 绘制器 */
const RECORD_PAGES = [
  {
    header: '阿斯拉 · 冰系演武优胜榜',
    sub: '霜剑首席 · 艾诺学姐 42 连胜纪要',
    lines: [
      '01. 艾诺 · 冻华三叠斩    [完胜 · 0失误]',
      '02. 艾诺 · 零度镜界演武  [38秒终结]',
      '03. 艾诺 · 逆风六靶瞬封  [校准 S+]',
      '备注：切磋讲究收放自如，切忌贪功。',
    ],
    badge: '首席印鉴 · 冰晶徽记',
    toast: '【比试记录板 · 第1页】上面工整记录着艾诺学姐 42 连胜的演武战绩，木板边角还留着一道清冽的寒冰剑气划痕。',
  },
  {
    header: '新星演武评鉴 · 希尔维亚',
    sub: '三击碎冰切磋 · 特别批注页',
    lines: [
      '演武者：希尔维亚（维斯特利亚）',
      '凝霜速度：0.9 秒全域展开六芒星阵',
      '精准度评定：三击连破霜晶靶 [S+]',
      '艾诺批注：很优雅的冰控，已得精髓。',
    ],
    badge: '优等评鉴 · 霜花银印',
    toast: '【比试记录板 · 第2页】艾诺学姐用冰蓝墨水写着评语：“凝霜瞬发、三棱破靶、精准度 S+——很优雅的冰系掌控。”',
  },
  {
    header: '魔导风轨 · 移靶校准纪录',
    sub: '三阶疾风螺旋演练 · 最高校靶榜',
    lines: [
      '一阶 [静止巡检]：5/5 靶心全中',
      '二阶 [风轨穿梭]：平均锁定 0.62s',
      '三阶 [疾风螺旋]：首席保持 4.8s 清靶',
      '提示：扳动东侧黄铜拉杆可切换风轨！',
    ],
    badge: '风系魔导署 · 校准封章',
    toast: '【比试记录板 · 第3页】详录着右侧风系移动靶场的三阶校准纪录——据说三阶疾风螺旋模式连高年级生都会手忙脚乱。',
  },
];

function drawRecordBoardPage(canvas, pageIdx, H) {
  if (!canvas || typeof canvas.getContext !== 'function') return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const idx = pageIdx % RECORD_PAGES.length;

  // 复古羊皮纸底色
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f7efd8');
  g.addColorStop(1, '#e4d3ae');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 皇家蓝 + 香槟金古典双边框
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = '#b48a3c';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  // 顶部皇家蓝金边徽饰横带 + 居中《原神》枫丹风鎏金异世界花体榜题（零汉字/英文/数字）
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(36, 36, w - 72, 46);
  ctx.strokeStyle = '#e5c16b';
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, w - 80, 38);

  const drawFrostStar = (cx, cy, rOuter, rInner, fillHex, strokeHex) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
      const r = i % 2 === 0 ? rOuter : rInner;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fillHex;
    ctx.fill();
    if (strokeHex) {
      ctx.strokeStyle = strokeHex;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  };

  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, w * 0.5, 59, w - 120, {
      size: 19,
      color: '#fef3c7',
      accentColor: '#e5c16b',
      align: 'center',
      seed: 2101 + idx * 37,
      density: 0.74,
      withFlourish: true,
    });
  } else {
    drawFrostStar(w * 0.5, 59, 15, 6, '#f8e3a0', '#b48a3c');
  }

  // 左侧大号纯星霜徽章纹章（按页切换不同星霜剑徽/六芒阵/风轨星环图案，零文字）
  const crestX = 128;
  const crestY = 196;
  ctx.save();
  ctx.fillStyle = '#17347a';
  ctx.beginPath();
  ctx.arc(crestX, crestY, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d4aa52';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(crestX, crestY, 52, 0, Math.PI * 2);
  ctx.stroke();

  if (idx === 0) {
    // 第1页：霜剑双交叉 + 八芒星霜徽
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(crestX - 30, crestY + 30); ctx.lineTo(crestX + 30, crestY - 30);
    ctx.moveTo(crestX + 30, crestY + 30); ctx.lineTo(crestX - 30, crestY - 30);
    ctx.stroke();
    drawFrostStar(crestX, crestY, 26, 9, '#f8e3a0', '#7dd3fc');
  } else if (idx === 1) {
    // 第2页：冰系六芒星霜花雪纹
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2.6;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(crestX, crestY);
      ctx.lineTo(crestX + Math.cos(a) * 42, crestY + Math.sin(a) * 42);
      ctx.stroke();
    }
    drawFrostStar(crestX, crestY, 22, 8, '#7dd3fc', '#f8e3a0');
  } else {
    // 第3页：三阶风轨同心靶环
    [38, 25, 12].forEach((r, ri) => {
      ctx.strokeStyle = ri === 1 ? '#f8e3a0' : '#7dd3fc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(crestX, crestY, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    drawFrostStar(crestX, crestY, 14, 5, '#fef08a', '#1e3a8a');
  }
  ctx.restore();

  // 右侧抽象战绩刻度条组 + 枫丹风异世界花体条目铭标（随页动态变化，零汉字/英文/数字！）
  const barSets = [
    [
      { ratio: 0.96, col: '#1e40af', stars: 5 },
      { ratio: 0.88, col: '#0284c7', stars: 5 },
      { ratio: 0.92, col: '#2563eb', stars: 4 },
      { ratio: 0.78, col: '#b48a3c', stars: 4 },
    ],
    [
      { ratio: 0.94, col: '#0284c7', stars: 5 },
      { ratio: 0.90, col: '#38bdf8', stars: 5 },
      { ratio: 0.84, col: '#1e3a8a', stars: 4 },
      { ratio: 0.98, col: '#d4aa52', stars: 5 },
    ],
    [
      { ratio: 0.74, col: '#1d4ed8', stars: 3 },
      { ratio: 0.86, col: '#0ea5e9', stars: 4 },
      { ratio: 0.95, col: '#b48a3c', stars: 5 },
      { ratio: 0.82, col: '#3b82f6', stars: 4 },
    ],
  ];
  const bars = barSets[idx];
  const bx = 216;
  const bw = 246;
  bars.forEach((b, bi) => {
    const by = 114 + bi * 46;
    if (typeof H?.drawFantasyScript === 'function') {
      H.drawFantasyScript(ctx, bx, by - 10, bw * 0.78, {
        size: 11,
        color: '#2c3d5c',
        accentColor: '#b48a3c',
        align: 'left',
        seed: 2200 + idx * 53 + bi * 19,
        density: 0.72,
      });
    }
    // 槽底
    ctx.fillStyle = 'rgba(30, 58, 138, 0.14)';
    ctx.fillRect(bx, by, bw, 14);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, bw, 14);
    // 战绩进度填充条
    ctx.fillStyle = b.col;
    ctx.fillRect(bx + 2, by + 2, (bw - 4) * b.ratio, 10);
    // 10 等分刻度细线
    ctx.strokeStyle = 'rgba(247, 239, 216, 0.55)';
    ctx.lineWidth = 1;
    for (let t = 1; t < 10; t++) {
      const tx = bx + (bw * t) / 10;
      ctx.beginPath();
      ctx.moveTo(tx, by + 1);
      ctx.lineTo(tx, by + 13);
      ctx.stroke();
    }
    // 刻度条下方菱形星标
    for (let s = 0; s < 5; s++) {
      const sx = bx + 10 + s * 18;
      const sy = by + 24;
      ctx.fillStyle = s < b.stars ? '#c9963b' : 'rgba(100, 116, 139, 0.35)';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 4.5);
      ctx.lineTo(sx + 4.5, sy);
      ctx.lineTo(sx, sy + 4.5);
      ctx.lineTo(sx - 4.5, sy);
      ctx.closePath();
      ctx.fill();
    }
  });

  // 底部分隔线 + 3 枚菱形页码指示点 + 枫丹花体印记 + 霜晶火漆六芒星印章（零文字）
  ctx.strokeStyle = 'rgba(180, 138, 60, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, h - 88);
  ctx.lineTo(w - 46, h - 88);
  ctx.stroke();

  for (let p = 0; p < RECORD_PAGES.length; p++) {
    const px = 72 + p * 32;
    const py = h - 58;
    const active = p === idx;
    ctx.fillStyle = active ? '#1e3a8a' : 'rgba(100, 116, 139, 0.35)';
    ctx.strokeStyle = active ? '#d4aa52' : '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py - (active ? 10 : 7));
    ctx.lineTo(px + (active ? 10 : 7), py);
    ctx.lineTo(px, py + (active ? 10 : 7));
    ctx.lineTo(px - (active ? 10 : 7), py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (typeof H?.drawFantasyScript === 'function') {
    H.drawFantasyScript(ctx, 180, h - 58, 198, {
      size: 13,
      color: '#475569',
      accentColor: '#b48a3c',
      align: 'left',
      seed: 2310 + idx * 29,
      density: 0.78,
    });
  }

  // 右下霜晶火漆印章
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(w - 86, h - 58, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 3;
  ctx.stroke();
  drawFrostStar(w - 86, h - 58, 12, 5, '#f8fafc', null);

  // 标志性清冽冰痕斜划伤（贯穿右上角）
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w - 130, 22);
  ctx.lineTo(w - 22, 128);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w - 126, 25);
  ctx.lineTo(w - 25, 125);
  ctx.stroke();
}

/* ============================================================================
 * 专属 GLSL 着色器工厂（结界霜阵 / 迎风校旗 / 星辉光柱）
 * ============================================================================ */

/** GLSL 皇家蓝结界圆阵 & 动态六芒星霜阵着色器 */
function createFrostArenaShaderMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uFrostProgress: { value: 0 },
      uFrostBurst: { value: 0 },
      uNight: { value: 0 },
      uDusk: { value: 0 },
      uRain: { value: 0 },
      uLightning: { value: 0 },
      uPlayerUv: { value: new THREE.Vector2(0.5, 0.5) },
      uResonance: { value: 0 },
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
      uniform float uFrostProgress;
      uniform float uFrostBurst;
      uniform float uNight;
      uniform float uDusk;
      uniform float uRain;
      uniform float uLightning;
      uniform vec2 uPlayerUv;
      uniform float uResonance;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float sdSegment(vec2 p, vec2 a, vec2 b) {
        vec2 pa = p - a, ba = b - a;
        float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
        return length(pa - ba * h);
      }

      // 等边三角形线框距离场（用于合成精确六芒星霜阵）
      float triOutline(vec2 p, float rad, float rot) {
        float c = cos(rot), s = sin(rot);
        p = mat2(c, -s, s, c) * p;
        vec2 v0 = vec2(0.0, rad);
        vec2 v1 = vec2(rad * 0.8660254, -rad * 0.5);
        vec2 v2 = vec2(-rad * 0.8660254, -rad * 0.5);
        float d = min(sdSegment(p, v0, v1), min(sdSegment(p, v1, v2), sdSegment(p, v2, v0)));
        return d;
      }

      void main() {
        // 映射到标准圆形坐标 [-1, 1]（适配宽 22 x 深 9.4 的椭圆或圆形结界，令结界保持正圆比例）
        vec2 centered = (vUv - 0.5) * vec2(2.35, 1.0) * 2.0;
        float r = length(centered);
        float ang = atan(centered.y, centered.x);

        // 1. 常驻皇家蓝演武结界圆环与刻度线
        float outerRing = smoothstep(0.028, 0.005, abs(r - 0.92));
        float midRing = smoothstep(0.022, 0.004, abs(r - 0.76));
        float innerRing = smoothstep(0.018, 0.004, abs(r - 0.44));
        float tickWave = pow(max(0.0, cos(ang * 24.0 + uTime * 0.18)), 10.0);
        float tickBand = tickWave * smoothstep(0.75, 0.78, r) * smoothstep(0.92, 0.89, r);

        float runeWave = pow(max(0.0, sin(ang * 12.0 - uTime * 0.35)), 6.0);
        float runeRing = runeWave * smoothstep(0.45, 0.49, r) * smoothstep(0.73, 0.69, r) * 0.55;

        float baseGlyph = clamp(outerRing + midRing * 0.85 + innerRing * 0.9 + tickBand * 0.85 + runeRing, 0.0, 1.0);
        float pulse = 0.72 + 0.28 * sin(uTime * 1.9 - r * 5.0);
        float envBoost = 1.0 + uNight * 0.85 + uDusk * 0.35 + uResonance * 1.25 + uLightning * 1.1;

        vec3 royalBlue = mix(vec3(0.18, 0.46, 0.96), vec3(0.45, 0.82, 1.0), 0.35 + 0.35 * pulse);
        vec3 color = royalBlue * baseGlyph * (0.78 * envBoost);
        float alpha = baseGlyph * (0.44 + uNight * 0.26 + uResonance * 0.28);

        // 2. 创意亮点①：动态六芒星寒冰霜阵铺展（uFrostProgress 0 -> 1）
        if (uFrostProgress > 0.005) {
          float maxRad = 2.38;
          float front = uFrostProgress * maxRad;
          // 边缘带冰晶分叉锯齿
          float crystalNoise = sin(ang * 12.0 + r * 8.0) * 0.06 + cos(ang * 6.0 - uTime * 1.4) * 0.04;
          float frostMask = smoothstep(front + 0.12, front - 0.08, r + crystalNoise);
          float edgeGlow = smoothstep(0.14, 0.0, abs(r + crystalNoise - front)) * smoothstep(0.02, 0.15, uFrostProgress);

          // 透亮冰面底泽 + 六角晶格反光
          float hexPat = abs(sin(centered.x * 9.0 + centered.y * 5.2)) * abs(cos(centered.x * 4.5 - centered.y * 8.5));
          float sheen = pow(max(0.0, sin(centered.x * 2.2 - centered.y * 1.8 + uTime * 0.7)), 4.0);
          float wetRef = 0.32 + uRain * 0.42 + uNight * 0.22 + uLightning * 0.65;
          vec3 iceSurface = mix(vec3(0.48, 0.80, 0.98), vec3(0.90, 0.98, 1.0), 0.35 + hexPat * 0.45 + sheen * wetRef);

          // 双等边三角形旋转合成六芒星霜阵
          float rotA = uTime * 0.14;
          float dTri1 = triOutline(centered, 0.86, rotA);
          float dTri2 = triOutline(centered, 0.86, rotA + 1.0471975);
          float hexagram = smoothstep(0.028, 0.005, min(dTri1, dTri2));

          // 6 条辐射雪花冰棱轴
          float spokes = smoothstep(0.018, 0.003, abs(sin((ang - rotA) * 3.0)) * r) * smoothstep(1.65, 0.12, r);
          float outerHexRing = smoothstep(0.026, 0.004, abs(r - 1.38));

          // 全破华彩绽放雪花光波
          float burstWave = 0.0;
          if (uFrostBurst > 0.01) {
            float br = (1.0 - uFrostBurst) * 2.3;
            burstWave = smoothstep(0.22, 0.0, abs(r - br)) * uFrostBurst * (0.7 + 0.3 * cos(ang * 12.0));
          }

          vec3 frostCol = iceSurface * 0.58
            + vec3(0.75, 0.95, 1.0) * (hexagram * 1.15 + spokes * 0.55 + outerHexRing * 0.8)
            + vec3(0.88, 0.99, 1.0) * (edgeGlow * 1.35 + burstWave * 1.6);

          float frostAlpha = frostMask * (0.34 + hexPat * 0.16 + uRain * 0.14)
            + frostMask * clamp(hexagram * 0.65 + spokes * 0.3 + outerHexRing * 0.45, 0.0, 0.72)
            + edgeGlow * 0.75
            + burstWave * 0.85;

          // 砂场边缘柔和羽化，确保不硬切石砌界沿
          float rectFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x)
                         * smoothstep(0.0, 0.10, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
          color = mix(color, frostCol, clamp(frostMask * 0.82 + edgeGlow, 0.0, 1.0));
          alpha = max(alpha, frostAlpha * rectFade);
        }

        // 3. 玩家足下魔纹 / 冰面动态涟漪感应
        vec2 pDiff = (vUv - uPlayerUv) * vec2(2.35, 1.0);
        float pDist = length(pDiff);
        float footRipple = smoothstep(0.032, 0.004, abs(pDist - (0.08 + fract(uTime * 0.65) * 0.16)))
                         * (1.0 - fract(uTime * 0.65))
                         * smoothstep(0.28, 0.04, pDist);
        float footAura = exp(-pDist * pDist * 45.0) * (0.28 + uFrostProgress * 0.45);
        color += vec3(0.68, 0.93, 1.0) * (footRipple * 0.9 + footAura);
        alpha = clamp(alpha + footRipple * 0.42 + footAura * 0.32, 0.0, 0.94);

        // 雨天结界湿面微光
        if (uRain > 0.05) {
          float sparkle = pow(max(0.0, sin(vWorldPos.x * 7.5 + uTime * 2.8) * cos(vWorldPos.z * 7.5 - uTime * 2.1)), 8.0);
          color += vec3(0.75, 0.88, 1.0) * sparkle * uRain * 0.35;
        }

        if (alpha < 0.01) discard;
        gl_FragColor = vec4(color, alpha);
      }
    `,
  }));
}

/** GLSL 霜晶石柱星辉上升光柱着色器 */
function createPillarBeamMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.14 },
      uColor: { value: new THREE.Color(0x60a5fa) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vView = -mv.xyz;
        vNorm = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        float fres = pow(abs(dot(normalize(vNorm), normalize(vView))), 1.5);
        float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float stream = 0.65 + 0.35 * sin(vUv.y * 24.0 - uTime * 5.2 + vUv.x * 12.566);
        float a = fres * vFade * stream * uIntensity;
        gl_FragColor = vec4(uColor * (1.0 + stream * 0.35), a);
      }
    `,
  }));
}

/* ============================================================================
 * 场景主构建入口
 * ============================================================================ */
function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // --------------------------------------------------------------------------
  // 安全 PBR 法线/粗糙度通道解析器 & 共享高精度材质
  // --------------------------------------------------------------------------
  function cloneRepeatTex(baseTex, rx = 1, ry = 1) {
    if (!baseTex) return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }
  function resolveNormalTex(baseTex, key, rx = 1, ry = 1) {
    const raw = baseTex?.userData?.normalMap || worldTex?.normals?.[key] || null;
    return raw ? cloneRepeatTex(raw, rx, ry) : null;
  }
  function resolveRoughTex(baseTex, key, rx = 1, ry = 1) {
    const raw = baseTex?.userData?.roughnessMap || worldTex?.roughness?.[key] || null;
    return raw ? cloneRepeatTex(raw, rx, ry) : null;
  }

  function createBeveledBoxGeo(w, h, d, bevel = 0.045) {
    const b = Math.min(bevel, Math.min(w, h, d) * 0.28);
    const iw = Math.max(0.04, w - b * 2);
    const ih = Math.max(0.04, h - b * 2);
    const id = Math.max(0.04, d - b * 2);
    const sh = new THREE.Shape();
    sh.moveTo(-iw * 0.5, -ih * 0.5);
    sh.lineTo(iw * 0.5, -ih * 0.5);
    sh.lineTo(iw * 0.5, ih * 0.5);
    sh.lineTo(-iw * 0.5, ih * 0.5);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: id,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 2,
      curveSegments: 4,
    });
    g.center();
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  function createStoneBalusterGeo() {
    // 古典瓶式石栏杆立柱（LatheGeometry，高度 0.78m）
    const pts = [
      new THREE.Vector2(0.085, 0.0),
      new THREE.Vector2(0.085, 0.08),
      new THREE.Vector2(0.055, 0.14),
      new THREE.Vector2(0.095, 0.28),
      new THREE.Vector2(0.082, 0.42),
      new THREE.Vector2(0.048, 0.54),
      new THREE.Vector2(0.068, 0.64),
      new THREE.Vector2(0.088, 0.72),
      new THREE.Vector2(0.088, 0.78),
    ];
    const g = new THREE.LatheGeometry(pts, 10);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  function createStoneFinialGeo(scale = 1.0) {
    const pts = [
      new THREE.Vector2(0.18 * scale, 0.0),
      new THREE.Vector2(0.19 * scale, 0.05 * scale),
      new THREE.Vector2(0.11 * scale, 0.13 * scale),
      new THREE.Vector2(0.18 * scale, 0.25 * scale),
      new THREE.Vector2(0.16 * scale, 0.36 * scale),
      new THREE.Vector2(0.09 * scale, 0.46 * scale),
      new THREE.Vector2(0.015 * scale, 0.54 * scale),
    ];
    const g = new THREE.LatheGeometry(pts, 12);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  function createGothicPointedArchGeo(span, springH, apexH, frameW, depth) {
    // 倒角哥特尖拱石框（ExtrudeGeometry，原点于地面中央）
    const ih = Math.max(0.4, span * 0.5);
    const oh = ih + frameW;
    const outerApex = Math.max(springH + 0.55, apexH);
    const innerApex = Math.max(springH + 0.32, outerApex - frameW * 1.15);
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

    const g = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.12, depth - 0.08),
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 2,
      curveSegments: 14,
    });
    g.translate(0, 0, -(depth - 0.08) * 0.5);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  function createGothicPointedWindowGeo(span, springH, apexH, frameW, sillY = 1.00) {
    // 严格贴合 createGothicPointedArchGeo 内拱曲线的真尖拱彩窗 ShapeGeometry（零矩形暗角溢白墙！）
    const ih = Math.max(0.4, span * 0.5);
    const outerApex = Math.max(springH + 0.55, apexH);
    const innerApex = Math.max(springH + 0.32, outerApex - frameW * 1.15);
    const iRise = innerApex - springH;
    const inset = 0.03;
    const wHalf = Math.max(0.32, ih + inset);
    const topY = innerApex + inset;

    const sh = new THREE.Shape();
    sh.moveTo(-wHalf, sillY);
    sh.lineTo(wHalf, sillY);
    sh.lineTo(wHalf, springH);
    sh.quadraticCurveTo(wHalf, springH + iRise * 0.62, 0, topY);
    sh.quadraticCurveTo(-wHalf, springH + iRise * 0.62, -wHalf, springH);
    sh.closePath();

    const g = new THREE.ShapeGeometry(sh, 18);
    const pos = g.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    const hSpan = Math.max(0.1, topY - sillY);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) + wHalf) / (wHalf * 2);
      uvs[i * 2 + 1] = (pos.getY(i) - sillY) / hSpan;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  function createCurvedGothicSpireGeo(baseR, height, radialSegs = 8) {
    // 优雅八棱微内收哥特石板尖顶（取代死板四棱圆锥！）
    const pts = [];
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const flare = t < 0.14 ? (1.08 - t * 0.6) : 1.0;
      const r = Math.max(0.02, baseR * Math.pow(1 - t, 1.18) * flare);
      pts.push(new THREE.Vector2(r, t * height));
    }
    const g = new THREE.LatheGeometry(pts, radialSegs);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  function createAlpineMountainRange(width, depth, maxH, seed, rockHex, snowHex) {
    // 多频 FBM 平滑阿尔卑斯雪岭远山（彻底消灭低模圆锥远山！）
    const segX = 88;
    const segZ = 14;
    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const rockCol = new THREE.Color(rockHex);
    const snowCol = new THREE.Color(snowHex);
    const ridgeCol = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const nx = (x / (width * 0.5)); // -1..1
      const nz = (z + depth * 0.5) / depth; // 0(rear)..1(front)
      // 前后柔和落脚（避免边缘硬切）
      const envZ = Math.sin(Math.max(0, Math.min(1, nz)) * Math.PI);
      const envX = 1.0 - Math.pow(Math.max(0, Math.abs(nx) - 0.72) / 0.28, 2.0) * 0.7;
      // 多重自然山脊起伏 + 冰川鞍部
      const w1 = Math.sin(x * 0.055 + seed) * 0.42 + 0.58;
      const w2 = Math.cos(x * 0.115 - seed * 1.3 + z * 0.09) * 0.28 + 0.34;
      const w3 = Math.sin(x * 0.23 + z * 0.18 + seed * 2.1) * 0.12;
      const ridge = Math.pow(Math.max(0.05, w1 * 0.62 + w2 * 0.38 + w3), 1.25);
      // 中央钟塔身后略微舒展形成雪山垭口，衬托哥特钟塔剪影
      const saddle = 1.0 - 0.22 * Math.exp(-Math.pow((x + 4.0) * 0.07, 2));
      const h = Math.max(0, maxH * ridge * Math.pow(Math.max(0, envZ), 0.75) * Math.max(0.15, envX) * saddle);
      pos.setY(i, h);

      const snowMask = THREE.MathUtils.smoothstep(h / Math.max(1, maxH), 0.36, 0.74);
      ridgeCol.copy(rockCol).lerp(snowCol, snowMask);
      colors[i * 3] = ridgeCol.r;
      colors[i * 3 + 1] = ridgeCol.g;
      colors[i * 3 + 2] = ridgeCol.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const sandTex = createArenaSandTexture(THREE, tracker);
  const snowGroundTex = createSnowGroundTexture(THREE, tracker);
  const canopyTex = createCanopyStripeTexture(THREE, tracker);
  const targetTex = createWindTargetTexture(THREE, tracker);
  const runeBandTex = createRuneBandTexture(THREE, tracker);
  const cobblePack = worldTex.wetCobble();
  const stonePorcelainTex = worldTex.stoneWall('porcelain');
  const stoneDarkTex = worldTex.stoneWall('dark');
  const woodWarmPack = worldTex.woodPlanks('warm');
  const woodDarkPack = worldTex.woodPlanks('dark');
  const woodWarmTex = woodWarmPack?.map || null;
  const woodDarkTex = woodDarkPack?.map || null;
  const slateTex = worldTex.slateRoof('#2c3a52');

  function resolveCarvedStoneSuite(raw, fallbackKey, rx = 1.5, ry = 1.5) {
    const diffuseRaw = raw?.isTexture ? raw : (raw?.map || null);
    const normRaw = raw?.userData?.normalMap || raw?.normalMap || diffuseRaw?.userData?.normalMap || worldTex?.normals?.[fallbackKey] || null;
    const roughRaw = raw?.userData?.roughnessMap || raw?.roughnessMap || diffuseRaw?.userData?.roughnessMap || worldTex?.roughness?.[fallbackKey] || null;
    return {
      map: diffuseRaw ? cloneRepeatTex(diffuseRaw, rx, ry) : null,
      normalMap: normRaw ? cloneRepeatTex(normRaw, rx, ry) : null,
      roughnessMap: roughRaw ? cloneRepeatTex(roughRaw, rx, ry) : null,
    };
  }

  const carvedMarbleSuite = resolveCarvedStoneSuite(worldTex?.carvedMarble?.(), 'marble', 1.5, 1.5);
  const carvedLimestoneSuite = resolveCarvedStoneSuite(worldTex?.carvedLimestone?.(), 'plaster', 1.5, 1.5);

  const ashlarNorm = resolveNormalTex(stonePorcelainTex, 'ashlar', 2, 2);
  const ashlarRough = resolveRoughTex(stonePorcelainTex, 'ashlar', 2, 2);
  const darkStoneNorm = resolveNormalTex(stoneDarkTex, 'ashlar', 2, 2);
  const darkStoneRough = resolveRoughTex(stoneDarkTex, 'ashlar', 2, 2);
  const marbleNorm = carvedMarbleSuite.normalMap || resolveNormalTex(null, 'marble', 2, 2);
  const marbleRough = carvedMarbleSuite.roughnessMap || resolveRoughTex(null, 'marble', 2, 2);
  // 严格 1:1 对齐四向青石引道的漫反射 / 法线 / 粗糙度 Repeat，消除砖缝错位并强化深凹石缝质感
  const cobbleMapAligned = cloneRepeatTex(cobblePack?.map, 2.8, 1.4);
  const cobbleNorm = cloneRepeatTex(cobblePack?.normalMap, 2.8, 1.4) || resolveNormalTex(cobblePack?.map, 'cobble', 2.8, 1.4);
  const cobbleRoughAligned = cloneRepeatTex(cobblePack?.roughnessMap, 2.8, 1.4) || resolveRoughTex(cobblePack?.map, 'cobble', 2.8, 1.4);
  const flagstoneStepSuite = createFlagstoneStepSuite(THREE, tracker, 1.8, 1.4);
  const ironNorm = resolveNormalTex(null, 'iron', 2, 2);
  const ironRough = resolveRoughTex(null, 'iron', 2, 2);
  const oakNorm = resolveNormalTex(woodWarmTex, 'walnut', 2, 1);
  const oakRough = resolveRoughTex(woodWarmTex, 'walnut', 2, 1);
  const slateNorm = resolveNormalTex(slateTex, 'plaster', 3, 2);

  const matPorcelainStone = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe1eaf6,
    map: stonePorcelainTex,
    ...(ashlarNorm ? { normalMap: ashlarNorm, normalScale: new THREE.Vector2(0.62, 0.62) } : {}),
    ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
    roughness: 0.68,
    metalness: 0.06,
  }));
  const matCarvedMarble = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f6fd,
    ...(carvedMarbleSuite.map ? { map: carvedMarbleSuite.map } : {}),
    ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    ...(marbleRough ? { roughnessMap: marbleRough } : {}),
    roughness: 0.46,
    metalness: 0.08,
  }));
  const matCarvedLimestone = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa2b0c4,
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    roughness: 0.66,
    metalness: 0.06,
  }));
  const matCurbStone = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa8bc,
    map: stoneDarkTex,
    ...(darkStoneNorm ? { normalMap: darkStoneNorm, normalScale: new THREE.Vector2(0.68, 0.68) } : {}),
    ...(darkStoneRough ? { roughnessMap: darkStoneRough } : {}),
    roughness: 0.72,
    metalness: 0.1,
  }));
  const matCobble = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd0dae6,
    map: cobbleMapAligned || cobblePack?.map || null,
    ...(cobbleRoughAligned ? { roughnessMap: cobbleRoughAligned } : {}),
    ...(cobbleNorm ? { normalMap: cobbleNorm, normalScale: new THREE.Vector2(0.92, 0.92) } : {}),
    roughness: 0.82,
    metalness: 0.06,
  }));
  const matFlagstoneStep = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe6f4,
    ...(flagstoneStepSuite.map ? { map: flagstoneStepSuite.map } : (stonePorcelainTex ? { map: stonePorcelainTex } : {})),
    ...(flagstoneStepSuite.normalMap
      ? { normalMap: flagstoneStepSuite.normalMap, normalScale: new THREE.Vector2(0.88, 0.88) }
      : (ashlarNorm ? { normalMap: ashlarNorm, normalScale: new THREE.Vector2(0.76, 0.76) } : {})),
    ...(flagstoneStepSuite.roughnessMap ? { roughnessMap: flagstoneStepSuite.roughnessMap } : (ashlarRough ? { roughnessMap: ashlarRough } : {})),
    roughness: 0.80,
    metalness: 0.06,
  }));
  const matSnowCap = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f7ff,
    ...(marbleNorm ? { normalMap: marbleNorm, normalScale: new THREE.Vector2(0.18, 0.18) } : {}),
    roughness: 0.58,
    metalness: 0.04,
  }));
  const matBrass = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.22, 0.22) } : {}),
    roughness: 0.28,
    metalness: 0.86,
  }));
  const matIron = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x222938,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    roughness: 0.42,
    metalness: 0.84,
  }));
  const matOak = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7c5335,
    map: woodWarmTex,
    ...(oakNorm ? { normalMap: oakNorm, normalScale: new THREE.Vector2(0.48, 0.48) } : {}),
    ...(oakRough ? { roughnessMap: oakRough } : {}),
    roughness: 0.76,
  }));
  const matDarkWood = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3120,
    map: woodDarkTex,
    ...(oakNorm ? { normalMap: oakNorm, normalScale: new THREE.Vector2(0.52, 0.52) } : {}),
    roughness: 0.8,
  }));
  const matSlate = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4d68,
    map: slateTex,
    ...(slateNorm ? { normalMap: slateNorm, normalScale: new THREE.Vector2(0.72, 0.72) } : {}),
    roughness: 0.62,
    metalness: 0.15,
  }));

  // ==========================================================================
  // 阶段 1【精制】：地貌基底、演武白砂场、青灰石砌界沿、4 条连通引道与出口建筑
  // ==========================================================================
  // 1.1 广袤雪景学院基底
  const outerGround = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(86, 62)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe7f5,
      ...(snowGroundTex ? { map: snowGroundTex } : {}),
      roughness: 0.84,
      metalness: 0.04,
    }))
  );
  outerGround.rotation.x = -Math.PI * 0.5;
  outerGround.position.set(0, 0, -6);
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // 1.2 中央细白演武沙场（宽 28 x 深 10.6）
  const sandMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf1fa,
    ...(sandTex ? { map: sandTex } : {}),
    roughness: 0.86,
    metalness: 0.04,
  }));
  const sandField = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(28.0, 0.08, 10.6)), sandMat);
  sandField.position.set(0, -0.02, -0.4);
  sandField.receiveShadow = true;
  group.add(sandField);

  // 1.3 古典倒角青灰石砌界沿（留出四向进出口豁口，配石雕收口与球饰墩头）
  const addCurb = (x, z, w, d, h = 0.26) => {
    const m = new THREE.Mesh(createBeveledBoxGeo(w, h, d, 0.038), matCurbStone);
    m.position.set(x, h * 0.5 - 0.02, z);
    m.receiveShadow = true;
    m.castShadow = true;
    const cap = new THREE.Mesh(createBeveledBoxGeo(w + 0.08, 0.08, d + 0.08, 0.024), matCarvedMarble);
    cap.position.set(x, h + 0.01, z);
    cap.receiveShadow = true;
    group.add(m, cap);
  };
  // 后缘界沿（中央留开 6.7m 宽宏演武晶碑通道，与角墩、灯柱舒展错距）
  addCurb(-8.78, -5.85, 10.85, 0.52, 0.30);
  addCurb(8.78, -5.85, 10.85, 0.52, 0.30);
  // 前缘界沿
  addCurb(0, 5.05, 28.4, 0.52, 0.28);
  // 左右侧界沿（留出通向宿舍、食堂、纪念林的入口通道）
  addCurb(-14.2, -4.1, 0.52, 3.6, 0.28);
  addCurb(-14.2, 3.85, 0.52, 2.5, 0.28);
  addCurb(14.2, -3.5, 0.52, 4.7, 0.28);
  addCurb(14.2, 3.3, 0.52, 3.6, 0.28);

  // 界沿雕刻石墩 + 古典石雕顶冠（消灭棱锥帽！）
  const stoneFinialGeo = createStoneFinialGeo(1.0);
  const cornerPierBaseGeo = createBeveledBoxGeo(0.84, 0.22, 0.84, 0.035);
  const cornerPierShaftGeo = createBeveledBoxGeo(0.70, 0.72, 0.70, 0.038);
  const cornerPierCapGeo = createBeveledBoxGeo(0.86, 0.14, 0.86, 0.03);
  const cornerPosts = [
    [-14.2, -5.85], [14.2, -5.85], [-14.2, 5.05], [14.2, 5.05],
    [-3.35, -5.85], [3.35, -5.85],
  ];
  cornerPosts.forEach(([px, pz]) => {
    const pBase = new THREE.Mesh(cornerPierBaseGeo, matCarvedLimestone);
    pBase.position.set(px, 0.11, pz);
    const post = new THREE.Mesh(cornerPierShaftGeo, matCarvedMarble);
    post.position.set(px, 0.54, pz);
    post.castShadow = true;
    const pCap = new THREE.Mesh(cornerPierCapGeo, matCarvedMarble);
    pCap.position.set(px, 0.96, pz);
    const finial = new THREE.Mesh(stoneFinialGeo, matCarvedMarble);
    finial.position.set(px, 1.02, pz);
    group.add(pBase, post, pCap, finial);
  });

  // 1.4 连通四个出口的青石引道
  const addCobblePath = (x, z, w, d) => {
    const p = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.06, d)), matCobble);
    p.position.set(x, -0.02, z);
    p.receiveShadow = true;
    group.add(p);
  };
  addCobblePath(-16.8, -1.4, 5.8, 2.2); // 宿舍回廊道
  addCobblePath(-16.8, 1.5, 5.8, 2.2);  // 食堂东门道
  addCobblePath(16.8, 0.2, 6.2, 2.6);   // 纪念林林荫石道
  addCobblePath(0.0, -4.4, 5.4, 3.2);   // 演武晶碑正道

  // 1.5 GLSL 地面巨大「皇家蓝魔法结界圆阵 & 动态六芒星霜阵」
  const frostArenaMat = createFrostArenaShaderMaterial(THREE, tracker);
  const frostArenaPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(25.2, 9.8, 1, 1)), frostArenaMat);
  frostArenaPlane.rotation.x = -Math.PI * 0.5;
  frostArenaPlane.position.set(0, 0.032, -0.35);
  group.add(frostArenaPlane);

  // 1.6 出口哥特建筑化地标（倒角尖拱门楼：左后宿舍石拱廊 / 左前食堂东门 / 右侧纪念林石拱阶梯；零门匾零文字）
  function buildArchwayGate(x, z, rotY, {
    width = 2.6,
    height = 3.8,
    accentColor = 0x60a5fa,
    roof = false,
  } = {}) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    // 倒角哥特尖拱主门框 + 贯通承重边柱 + 齐平门楣（零悬挑无支撑）
    const apexH = height + width * 0.42;
    const archGeo = createGothicPointedArchGeo(width, height - 0.55, apexH, 0.52, 0.78);
    const archMesh = new THREE.Mesh(archGeo, matCarvedMarble);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    g.add(archMesh);

    const lintelCenterY = apexH + 0.04;
    const lintelH = 0.36;
    const lintelBotY = lintelCenterY - lintelH * 0.5;
    const sidePierH = Math.max(1.2, lintelBotY - 0.36);

    [-1, 1].forEach((side) => {
      const px = side * (width * 0.5 + 0.26);
      const pl = new THREE.Mesh(createBeveledBoxGeo(0.76, 0.36, 0.96, 0.04), matCarvedLimestone);
      pl.position.set(px, 0.18, 0);
      // 实体哥特承重方柱直抵门楣底沿，彻底消除门楣悬挑无支撑
      const sidePier = new THREE.Mesh(createBeveledBoxGeo(0.56, sidePierH, 0.84, 0.036), matCarvedMarble);
      sidePier.position.set(px, 0.36 + sidePierH * 0.5, 0);
      sidePier.castShadow = true;
      sidePier.receiveShadow = true;
      const cap = new THREE.Mesh(createBeveledBoxGeo(0.74, 0.18, 0.92, 0.03), matCarvedMarble);
      cap.position.set(px, height - 0.52, 0);
      const topCap = new THREE.Mesh(createBeveledBoxGeo(0.68, 0.14, 0.92, 0.028), matCarvedLimestone);
      topCap.position.set(px, lintelBotY - 0.05, 0);
      const pin = new THREE.Mesh(stoneFinialGeo, matCarvedMarble);
      pin.position.set(px, lintelCenterY + lintelH * 0.5 - 0.02, 0);
      pin.scale.setScalar(0.82);
      g.add(pl, sidePier, cap, topCap, pin);
    });

    // 门楣宽度严格收窄至 width + 1.14，与左右承重方柱外缘齐平零悬挑
    const lintel = new THREE.Mesh(createBeveledBoxGeo(width + 1.14, lintelH, 0.96, 0.042), matCarvedLimestone);
    lintel.position.set(0, lintelCenterY, 0);
    lintel.castShadow = true;
    lintel.receiveShadow = true;
    g.add(lintel);

    // 门楣正下方实心哥特拱额石板（洁净石面，零门匾零空框）
    const friezeW = Math.min(width + 0.96, width * 0.86);
    const frieze = new THREE.Mesh(createBeveledBoxGeo(friezeW, 0.56, 0.92, 0.03), matCarvedMarble);
    frieze.position.set(0, apexH - 0.28, 0);
    frieze.receiveShadow = true;
    g.add(frieze);

    if (roof) {
      const rMesh = new THREE.Mesh(createCurvedGothicSpireGeo(width * 0.68, 1.38, 8), matSlate);
      rMesh.scale.set(1.0, 1.0, 0.28);
      rMesh.position.set(0, lintelCenterY + lintelH * 0.5, 0);
      g.add(rMesh);
    }

    // 拱心魔晶徽石与门廊提灯光晕（克制自发光防过曝）
    const gemMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(accentColor),
      emissiveIntensity: 0.95,
      roughness: 0.15,
    }));
    const keystoneY = apexH + 0.03;
    const keystoneZ = roof ? 0.50 : 0.46;
    const keystone = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), gemMat);
    keystone.position.set(0, keystoneY, keystoneZ);
    g.add(keystone);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: accentColor,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, keystoneY, keystoneZ + 0.06);
    halo.scale.set(2.0, 2.0, 1);
    g.add(halo);

    group.add(g);
    return { group: g, gemMat, haloMat };
  }

  const gateHalos = [
    buildArchwayGate(-18.4, -1.4, Math.PI * 0.5, {
      width: 2.3, height: 3.7, accentColor: 0x93c5fd, roof: false,
    }),
    buildArchwayGate(-18.4, 1.5, Math.PI * 0.5, {
      width: 2.3, height: 3.4, accentColor: 0xfbbf24, roof: true,
    }),
    buildArchwayGate(18.5, 0.2, -Math.PI * 0.5, {
      width: 2.7, height: 3.9, accentColor: 0x6ee7b7, roof: false,
    }),
  ];

  // 右侧通往纪念林的三级青石踏阶（采用专属错缝花岗石板 PBR 铺装，强化砖缝凹槽与颗粒粗糙度对比）
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 0.14 * (i + 1), 2.8)), matFlagstoneStep);
    step.position.set(17.9 + i * 0.72, 0.07 * (i + 1) - 0.02, 0.2);
    step.receiveShadow = true;
    group.add(step);
  }

  // 1.7 八方魔导结界雕花石方尖碑（后排两柱精准外收至 z=-7.12 彻底告别微跨后缘路缘石 -5.85；原穿刺看台顶篷的 ±10.2,-6.65 外移至 ±17.10,-7.75 零穿看台、零碰拱廊与校旗！）
  const pillarCoords = [
    { x: -12.0,  z: -3.60, h: 5.5, phase: 0.0 },
    { x: -5.55,  z: -7.12, h: 6.2, phase: 0.8 },
    { x:  5.55,  z: -7.12, h: 6.2, phase: 1.6 },
    { x:  12.0,  z: -3.60, h: 5.5, phase: 2.4 },
    { x: -17.10, z: -7.75, h: 6.7, phase: 3.2 },
    { x:  17.10, z: -7.75, h: 6.7, phase: 4.0 },
    // 前侧外翼一对（完整落于白砂平台实面 |x|<=14.0, z<=4.9 之内，远离路缘石、角墩与步行通道且完整落底）
    { x: -12.88, z:  3.80, h: 4.6, phase: 4.8 },
    { x:  12.88, z:  3.80, h: 4.6, phase: 5.6 },
  ];

  const runeRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(runeBandTex ? { map: runeBandTex } : {}),
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const obeliskRuneLineMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  // 复用的柱顶弧形鎏金卷草承晶爪几何体（TubeGeometry 曲线爪，告别直条木棍！）
  const pillarScrollProngCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, -0.02, 0),
    new THREE.Vector3(0.55, 0.24, 0),
    new THREE.Vector3(0.49, 0.54, 0),
    new THREE.Vector3(0.32, 0.76, 0),
  ]);
  const pillarScrollProngGeo = tracker.geo(new THREE.TubeGeometry(pillarScrollProngCurve, 14, 0.030, 8, false));
  const pillarProngTipGeo = tracker.geo(new THREE.SphereGeometry(0.044, 8, 6));

  // 复用的雕花方尖碑基座与浮雕件几何体
  const obBase1Geo = createBeveledBoxGeo(1.78, 0.34, 1.78, 0.055);
  const obBase2Geo = createBeveledBoxGeo(1.42, 0.44, 1.42, 0.05);
  const obBase3Geo = createBeveledBoxGeo(1.12, 0.28, 1.12, 0.04);
  const obButtressGeo = createBeveledBoxGeo(0.24, 0.62, 0.38, 0.032);
  const obCollarBossGeo = createBeveledBoxGeo(0.14, 0.14, 0.10, 0.02);
  const obCrownCapGeo = createBeveledBoxGeo(1.26, 0.18, 1.26, 0.04);
  const obPyramidionGeo = tracker.geo(new THREE.CylinderGeometry(0.14, 0.42, 0.56, 4));
  obPyramidionGeo.rotateY(Math.PI * 0.25);

  const frostPillars = [];
  pillarCoords.forEach((pc) => {
    const pg = new THREE.Group();
    pg.position.set(pc.x, 0, pc.z);

    // 1) 三阶倒角方尖碑石坛基座 + 四隅斜撑雕花扶壁
    const base1 = new THREE.Mesh(obBase1Geo, matCarvedLimestone);
    base1.position.y = 0.17;
    base1.castShadow = true;
    base1.receiveShadow = true;
    const base2 = new THREE.Mesh(obBase2Geo, matCarvedMarble);
    base2.position.y = 0.56;
    base2.castShadow = true;
    const base3 = new THREE.Mesh(obBase3Geo, matCarvedMarble);
    base3.position.y = 0.92;
    pg.add(base1, base2, base3);

    for (let c = 0; c < 4; c++) {
      const a = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
      const but = new THREE.Mesh(obButtressGeo, matCarvedLimestone);
      but.position.set(Math.cos(a) * 0.72, 0.52, Math.sin(a) * 0.72);
      but.rotation.y = -a + Math.PI * 0.5;
      pg.add(but);
    }

    // 2) 收分切角雕花石方尖碑身（四面扁平切角八棱收分体 + 四面发光魔导铭槽）
    const shaftH = pc.h - 1.55;
    const shaft = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.32, 0.54, shaftH, 8)),
      matCarvedMarble
    );
    shaft.rotation.y = Math.PI / 8;
    shaft.position.y = 1.04 + shaftH * 0.5;
    shaft.castShadow = true;
    pg.add(shaft);

    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2;
      const rMid = 0.415;
      const flute = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.11, shaftH * 0.86, 0.06)),
        matCarvedLimestone
      );
      flute.position.set(Math.cos(a) * rMid, 1.04 + shaftH * 0.5, Math.sin(a) * rMid);
      flute.rotation.y = -a + Math.PI * 0.5;
      const runeStrip = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.036, shaftH * 0.76, 0.025)),
        obeliskRuneLineMat
      );
      runeStrip.position.set(Math.cos(a) * (rMid + 0.035), 1.04 + shaftH * 0.5, Math.sin(a) * (rMid + 0.035));
      runeStrip.rotation.y = -a + Math.PI * 0.5;
      pg.add(flute, runeStrip);
    }

    // 3) 三道雕花浮雕环箍（下 / 中 / 上三段黄铜双线箍 + 石雕浮雕凸饰铆钉）
    const collarT = [0.16, 0.50, 0.84];
    collarT.forEach((ct) => {
      const cy = 1.04 + shaftH * ct;
      const rad = THREE.MathUtils.lerp(0.54, 0.32, ct);
      const band = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(rad + 0.075, rad + 0.085, 0.24, 8)),
        matCarvedMarble
      );
      band.rotation.y = Math.PI / 8;
      band.position.y = cy;
      const trimUp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rad + 0.065, 0.032, 6, 20)), matBrass);
      trimUp.rotation.x = Math.PI * 0.5;
      trimUp.position.y = cy + 0.13;
      const trimLo = trimUp.clone();
      trimLo.position.y = cy - 0.13;
      pg.add(band, trimUp, trimLo);

      for (let b = 0; b < 8; b++) {
        const ba = (b / 8) * Math.PI * 2;
        const boss = new THREE.Mesh(obCollarBossGeo, matBrass);
        boss.position.set(Math.cos(ba) * (rad + 0.08), cy, Math.sin(ba) * (rad + 0.08));
        boss.rotation.y = -ba + Math.PI * 0.5;
        pg.add(boss);
      }
    });

    // 4) 雕花托盘柱头 + 四爪黄铜托冠 + 切面石金字塔帽 + 悬浮多面晶体顶冠！
    const capFlare = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.64, 0.34, 0.36, 8)), matCarvedMarble);
    capFlare.rotation.y = Math.PI / 8;
    capFlare.position.y = pc.h - 0.34;
    const capAbacus = new THREE.Mesh(obCrownCapGeo, matCarvedLimestone);
    capAbacus.position.y = pc.h - 0.08;
    const pyrCap = new THREE.Mesh(obPyramidionGeo, matCarvedMarble);
    pyrCap.position.y = pc.h + 0.28;
    pg.add(capFlare, capAbacus, pyrCap);

    // 四枚优雅弧形 TubeGeometry 鎏金卷草承晶爪（严密衔接柱头压顶，环抱顶冠晶簇）
    for (let pr = 0; pr < 4; pr++) {
      const pa = (pr / 4) * Math.PI * 2 + Math.PI * 0.25;
      const prongWrap = new THREE.Group();
      prongWrap.position.y = pc.h;
      prongWrap.rotation.y = pa;
      const claw = new THREE.Mesh(pillarScrollProngGeo, matBrass);
      const tip = new THREE.Mesh(pillarProngTipGeo, matBrass);
      tip.position.set(0.32, 0.76, 0);
      prongWrap.add(claw, tip);
      pg.add(prongWrap);
    }

    const crystal = H.createCrystalCluster(tracker, { scale: 0.94, color: 0x93e5ff, emissive: 0x0284c7 });
    crystal.group.position.y = pc.h + 0.46;
    pg.add(crystal.group);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.50,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = pc.h + 1.32;
    halo.scale.set(2.9, 2.9, 1);
    pg.add(halo);

    // 轻透双层星盘符文微光环（柔和半透星盘书法环，绝不刺眼如白铁丝网）
    const ringOuter = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.92, 0.92, 0.32, 32, 1, true)),
      runeRingMat
    );
    ringOuter.position.y = pc.h * 0.64;
    const ringInner = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(0.80, 0.016, 8, 32)),
      tracker.mat(new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }))
    );
    ringInner.rotation.x = Math.PI * 0.5;
    ringInner.position.y = pc.h * 0.64;
    pg.add(ringOuter, ringInner);

    // GLSL 星辉上升光柱（共鸣或三击全破时直冲云霄）
    const beamMat = createPillarBeamMaterial(THREE, tracker);
    const beam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.64, 11.5, 16, 1, true)), beamMat);
    beam.position.y = pc.h + 6.4;
    pg.add(beam);

    group.add(pg);
    frostPillars.push({
      group: pg,
      ringOuter,
      ringInner,
      crystalMat: crystal.mat,
      haloMat,
      beamMat,
      beam,
      baseY: pc.h * 0.64,
      phase: pc.phase,
    });
  });

  // 1.8 中央后方标志性地标「演武晶碑」（精雕复合冰晶尖塔簇 + 刻度浑天黄铜星环轴 + 双翼雕花石座托灯）
  const monolithGroup = new THREE.Group();
  monolithGroup.position.set(0, 0, -5.2);
  group.add(monolithGroup);

  const matMonolithBlue = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.36,
    metalness: 0.22,
  }));

  // 三层倒角八角雪瓷石阶基座 + 皇家蓝凹槽饰带 + 香槟金细嵌环 + 八角转角浮雕金铆珠（告别素白蛋糕圆饼！）
  const stepCornerStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 0));
  for (let i = 0; i < 3; i++) {
    const rad = 2.68 - i * 0.48;
    const yBase = i * 0.28;
    const step = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad - 0.07, rad, 0.24, 8)), matCarvedMarble);
    step.rotation.y = Math.PI / 8;
    step.position.y = yBase + 0.12;
    step.receiveShadow = true;
    step.castShadow = true;
    const nosing = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad - 0.03, rad - 0.04, 0.055, 8)), matCarvedMarble);
    nosing.rotation.y = Math.PI / 8;
    nosing.position.y = yBase + 0.255;
    const blueRiser = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(rad - 0.052, rad - 0.042, 0.068, 8)), matMonolithBlue);
    blueRiser.rotation.y = Math.PI / 8;
    blueRiser.position.y = yBase + 0.13;
    const brassRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rad - 0.042, 0.022, 8, 32)), matBrass);
    brassRing.rotation.x = Math.PI * 0.5;
    brassRing.position.y = yBase + 0.285;
    const brassFoot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(rad - 0.005, 0.015, 6, 8)), matBrass);
    brassFoot.rotation.set(Math.PI * 0.5, 0, Math.PI / 8);
    brassFoot.position.y = yBase + 0.032;
    monolithGroup.add(step, nosing, blueRiser, brassRing, brassFoot);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const stud = new THREE.Mesh(stepCornerStudGeo, matBrass);
      stud.scale.set(0.85, 1.1, 0.85);
      stud.position.set(Math.cos(a) * (rad - 0.055), yBase + 0.295, Math.sin(a) * (rad - 0.055));
      monolithGroup.add(stud);
    }
  }

  // 中心雕花石坛底座 + 四道卷花黄铜浑天支臂（稳托悬浮复合晶簇与枢轴）
  const altarPedestal = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(1.06, 0.00),
      new THREE.Vector2(0.98, 0.14),
      new THREE.Vector2(0.76, 0.28),
      new THREE.Vector2(0.70, 0.56),
      new THREE.Vector2(0.92, 0.72),
      new THREE.Vector2(0.84, 0.80),
    ], 8)),
    matCarvedMarble
  );
  altarPedestal.rotation.y = Math.PI / 8;
  altarPedestal.position.y = 0.84;
  altarPedestal.castShadow = true;
  monolithGroup.add(altarPedestal);

  const altarVoluteCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.84, 1.56, 0),
    new THREE.Vector3(1.16, 1.88, 0),
    new THREE.Vector3(1.12, 2.34, 0),
    new THREE.Vector3(0.78, 2.52, 0),
  ]);
  const altarVoluteGeo = tracker.geo(new THREE.TubeGeometry(altarVoluteCurve, 16, 0.042, 8, false));
  for (let v = 0; v < 4; v++) {
    const vol = new THREE.Mesh(altarVoluteGeo, matBrass);
    vol.rotation.y = (v / 4) * Math.PI * 2 + Math.PI * 0.25;
    monolithGroup.add(vol);
  }

  // 晶碑两侧精雕倒角石座 + 实体四爪铜托水晶护碑灯（彻底消除光秃灰方墩与悬空八面体！）
  const flankShaftGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.32, 0.00),
    new THREE.Vector2(0.28, 0.12),
    new THREE.Vector2(0.23, 0.58),
    new THREE.Vector2(0.26, 0.66),
    new THREE.Vector2(0.35, 0.82),
  ], 8));
  const flankClawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.11, 0.00, 0),
    new THREE.Vector3(0.21, 0.16, 0),
    new THREE.Vector3(0.17, 0.34, 0),
    new THREE.Vector3(0.09, 0.44, 0),
  ]);
  const flankClawGeo = tracker.geo(new THREE.TubeGeometry(flankClawCurve, 12, 0.018, 6, false));
  const flankLampCrystalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.00),
    new THREE.Vector2(0.135, 0.12),
    new THREE.Vector2(0.145, 0.28),
    new THREE.Vector2(0.004, 0.44),
  ], 6));
  const flankLampMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff6ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.92,
    roughness: 0.10,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  }));

  [-2.45, 2.45].forEach((sx) => {
    const fg = new THREE.Group();
    fg.position.set(sx, 0, 0.80);

    const pBase = new THREE.Mesh(createBeveledBoxGeo(0.84, 0.22, 0.84, 0.036), matCarvedLimestone);
    pBase.position.y = 0.11;
    pBase.castShadow = true;
    pBase.receiveShadow = true;

    const pShaft = new THREE.Mesh(flankShaftGeo, matCarvedMarble);
    pShaft.rotation.y = Math.PI / 8;
    pShaft.position.y = 0.22;
    pShaft.castShadow = true;

    const pBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.245, 0.245, 0.10, 8)), matMonolithBlue);
    pBlue.rotation.y = Math.PI / 8;
    pBlue.position.y = 0.56;

    const pCap = new THREE.Mesh(createBeveledBoxGeo(0.80, 0.14, 0.80, 0.032), matCarvedMarble);
    pCap.position.y = 1.10;
    pCap.castShadow = true;

    // 实体焊接黄铜灯托与四爪抱持冰晶灯芯（零间隙、零浮空）
    const pCalyx = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.15, 0.22, 0.10, 8)), matBrass);
    pCalyx.position.y = 1.22;
    for (let k = 0; k < 4; k++) {
      const claw = new THREE.Mesh(flankClawGeo, matBrass);
      claw.position.y = 1.25;
      claw.rotation.y = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      fg.add(claw);
    }
    const lampCrystal = new THREE.Mesh(flankLampCrystalGeo, flankLampMat);
    lampCrystal.position.y = 1.25;
    const lampFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.06, 0.14, 6)), matBrass);
    lampFinial.position.y = 1.72;

    fg.add(pBase, pShaft, pBlue, pCap, pCalyx, lampCrystal, lampFinial);
    monolithGroup.add(fg);
  });

  // 复合多面冰晶尖塔主簇 + 刻度黄铜浑天星环枢轴（取代光秃拉伸八面体！）
  const monolithFloat = new THREE.Group();
  monolithFloat.position.y = 3.22;
  monolithGroup.add(monolithFloat);

  const monolithCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbceeff,
    emissive: 0x0284c7,
    emissiveIntensity: 0.72,
    roughness: 0.07,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    flatShading: true,
    transparent: true,
    opacity: 0.90,
  }));
  const monolithCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe8f9ff,
    transparent: true,
    opacity: 0.88,
  }));

  // 复合多面主晶簇组（主六棱阶梯尖塔 + 6 枚交错伴生棱柱晶簇 + 鎏金底冠莲座）
  const mainObelisk = new THREE.Group();
  const mainSpireGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.008, -1.68),
    new THREE.Vector2(0.46,  -1.08),
    new THREE.Vector2(0.68,  -0.36),
    new THREE.Vector2(0.62,   0.48),
    new THREE.Vector2(0.46,   1.32),
    new THREE.Vector2(0.22,   1.92),
    new THREE.Vector2(0.008,  2.36),
  ], 6));
  const mainSpire = new THREE.Mesh(mainSpireGeo, monolithCrystalMat);
  mainObelisk.add(mainSpire);

  const innerCoreGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -1.10),
    new THREE.Vector2(0.24,  -0.25),
    new THREE.Vector2(0.22,   0.78),
    new THREE.Vector2(0.004,  1.58),
  ], 6));
  const innerCore = new THREE.Mesh(innerCoreGeo, monolithCoreMat);
  mainObelisk.add(innerCore);

  // 6 枚交错斜生副晶针簇与中腰黄铜束箍，赋予雕塑级晶体层级
  const clusterPrismGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.58),
    new THREE.Vector2(0.22,  -0.18),
    new THREE.Vector2(0.19,   0.52),
    new THREE.Vector2(0.004,  1.06),
  ], 6));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const hScale = i % 2 === 0 ? 1.05 : 0.78;
    const sub = new THREE.Mesh(clusterPrismGeo, monolithCrystalMat);
    sub.scale.set(0.88, hScale, 0.88);
    sub.position.set(Math.cos(a) * 0.44, -0.34 + (i % 2) * 0.14, Math.sin(a) * 0.44);
    sub.rotation.set(Math.sin(a) * 0.24, a, -Math.cos(a) * 0.24);
    mainObelisk.add(sub);
  }
  // 拉丝黄铜 × 深烤蓝钢双色精密浑天仪材质（与演武场晶碑双环及束腰卡环统一形成高对比冷暖金属层次）
  const armBrushedBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe5c168,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.26, 0.26) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    roughness: ironRough ? 0.72 : 0.30,
    metalness: 0.92,
    envMapIntensity: 1.22,
  }));
  const armBluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a2940,
    ...(ironNorm ? { normalMap: ironNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
    ...(ironRough ? { roughnessMap: ironRough } : {}),
    roughness: ironRough ? 0.60 : 0.25,
    metalness: 0.92,
    envMapIntensity: 1.18,
  }));

  const obeliskWaistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.68, 0.042, 10, 32)), armBrushedBrassMat);
  obeliskWaistRing.rotation.x = Math.PI * 0.5;
  obeliskWaistRing.position.y = -0.32;
  const obeliskWaistClampGeo = tracker.geo(new THREE.TorusGeometry(0.695, 0.017, 8, 32));
  const obeliskWaistTop = new THREE.Mesh(obeliskWaistClampGeo, armBluedSteelMat);
  obeliskWaistTop.rotation.x = Math.PI * 0.5;
  obeliskWaistTop.position.y = -0.274;
  const obeliskWaistBot = new THREE.Mesh(obeliskWaistClampGeo, armBluedSteelMat);
  obeliskWaistBot.rotation.x = Math.PI * 0.5;
  obeliskWaistBot.position.y = -0.366;
  mainObelisk.add(obeliskWaistRing, obeliskWaistTop, obeliskWaistBot);
  monolithFloat.add(mainObelisk);

  // 4 枚精雕六棱卫星副晶
  const satShardGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, -0.44),
    new THREE.Vector2(0.15,  -0.12),
    new THREE.Vector2(0.13,   0.26),
    new THREE.Vector2(0.004,  0.54),
  ], 6));
  const subShards = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const shard = new THREE.Mesh(satShardGeo, monolithCrystalMat);
    shard.position.set(Math.cos(a) * 1.38, Math.sin(i * 1.5) * 0.45, Math.sin(a) * 1.38);
    monolithFloat.add(shard);
    subShards.push(shard);
  }

  // 刻度雕刻双色拉丝黄铜 × 深烤蓝钢浑天仪星环 + 双沿冷钢压轨 + 象限游标卡座 + 阶梯极轴枢钉
  function buildArmillaryRing(radius, tubeR, tickCount, primaryTone = 'brass') {
    const primaryMat = primaryTone === 'steel' ? armBluedSteelMat : armBrushedBrassMat;
    const contrastMat = primaryTone === 'steel' ? armBrushedBrassMat : armBluedSteelMat;
    const rg = new THREE.Group();
    const radialSegs = primaryTone === 'steel' ? 56 : 60;

    // 主星环主体 + 内外双沿对比色精雕锁边轨道（清晰勾勒亮铜/冷钢双金属轮廓）
    const torus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(radius, tubeR, 12, radialSegs)), primaryMat);
    const outerRail = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius + tubeR * 0.78, tubeR * 0.30, 8, radialSegs)),
      contrastMat
    );
    const innerRail = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius - tubeR * 0.78, tubeR * 0.30, 8, radialSegs)),
      contrastMat
    );
    rg.add(torus, outerRail, innerRail);

    // 刻度凸榫 + 象限游标卡座与撞色中铆钉 + 内缘细刻度齿
    const tickGeo = tracker.geo(new THREE.BoxGeometry(tubeR * 1.65, tubeR * 2.1, tubeR * 1.75));
    const majorHousingGeo = tracker.geo(new THREE.BoxGeometry(tubeR * 2.35, tubeR * 2.9, tubeR * 2.45));
    const majorRivetGeo = tracker.geo(new THREE.CylinderGeometry(tubeR * 0.44, tubeR * 0.44, tubeR * 2.75, 10));
    majorRivetGeo.rotateX(Math.PI * 0.5);
    const innerPipGeo = tracker.geo(new THREE.BoxGeometry(tubeR * 1.05, tubeR * 0.95, tubeR * 1.15));
    const majorStep = tickCount >= 12 ? 3 : 2;
    for (let t = 0; t < tickCount; t++) {
      const a = (t / tickCount) * Math.PI * 2;
      const isMajor = (t % majorStep) === 0;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const tk = new THREE.Mesh(isMajor ? majorHousingGeo : tickGeo, contrastMat);
      tk.position.set(ca * (radius + tubeR * (isMajor ? 0.72 : 1.02)), sa * (radius + tubeR * (isMajor ? 0.72 : 1.02)), 0);
      tk.rotation.z = a;
      rg.add(tk);
      if (isMajor) {
        const rivet = new THREE.Mesh(majorRivetGeo, primaryMat);
        rivet.position.set(ca * (radius + tubeR * 0.72), sa * (radius + tubeR * 0.72), 0);
        rg.add(rivet);
      }
      const pip = new THREE.Mesh(innerPipGeo, isMajor ? primaryMat : contrastMat);
      pip.position.set(ca * (radius - tubeR * 1.05), sa * (radius - tubeR * 1.05), 0);
      pip.rotation.z = a;
      rg.add(pip);
    }

    // 两侧双色阶梯极轴枢钉（对比色轴承套筒 + 轴销 + 主色球冠端帽与锁紧环）
    const collarGeo = tracker.geo(new THREE.CylinderGeometry(tubeR * 1.08, tubeR * 1.24, tubeR * 1.8, 12));
    const axleGeo = tracker.geo(new THREE.CylinderGeometry(tubeR * 0.52, tubeR * 0.58, tubeR * 4.8, 10));
    const retainRingGeo = tracker.geo(new THREE.TorusGeometry(tubeR * 0.88, tubeR * 0.24, 8, 16));
    retainRingGeo.rotateX(Math.PI * 0.5);
    const knobGeo = tracker.geo(new THREE.SphereGeometry(tubeR * 1.12, 10, 8));
    [-1, 1].forEach((sgn) => {
      const collar = new THREE.Mesh(collarGeo, contrastMat);
      collar.position.set(0, sgn * (radius + tubeR * 0.88), 0);
      const ax = new THREE.Mesh(axleGeo, contrastMat);
      ax.position.set(0, sgn * (radius + tubeR * 2.15), 0);
      const retain = new THREE.Mesh(retainRingGeo, primaryMat);
      retain.position.set(0, sgn * (radius + tubeR * 2.85), 0);
      const knob = new THREE.Mesh(knobGeo, primaryMat);
      knob.position.set(0, sgn * (radius + tubeR * 4.15), 0);
      rg.add(collar, ax, retain, knob);
    });
    return rg;
  }

  const monoRingOuter = buildArmillaryRing(1.80, 0.052, 12, 'brass');
  const monoRingInner = buildArmillaryRing(1.40, 0.038, 8, 'steel');
  monoRingOuter.rotation.set(0.45, 0.2, 0);
  monoRingInner.rotation.set(-0.62, 0.4, 0.3);
  monolithFloat.add(monoRingOuter, monoRingInner);

  // 晶碑顶部柔和体积光柱 + 实时核心点光源（光源 1/6）
  const monolithShaft = H.createVolumetricShaft(tracker, {
    topR: 0.9,
    botR: 2.45,
    height: 15.5,
    color: 0x7dd3fc,
    opacity: 0.22,
  });
  monolithShaft.mesh.position.set(0, 7.6, 0);
  monolithGroup.add(monolithShaft.mesh);

  const monolithLight = new THREE.PointLight(0x60a5fa, 3.2, 18, 1.6);
  monolithLight.position.set(0, 3.4, 0.8);
  monolithGroup.add(monolithLight);

  // ==========================================================================
  // 阶段 2【再精细化】：观礼看台、迎风校旗、风系移动靶与风轨、炼金人偶、记录板与远前景
  // ==========================================================================

  // 2.1 多层弧形古典石砌观礼看台（左右双翼环抱演武场，配瓶式雕花石栏杆、石阶过道与蓝白遮阳帐幔）
  const balusterGeo = createStoneBalusterGeo();
  const balusterMatrices = [];
  const balusterDummy = new THREE.Object3D();
  const pushBalusterWorld = (parentGroup, lx, ly, lz) => {
    parentGroup.updateMatrixWorld(true);
    balusterDummy.position.set(lx, ly, lz);
    balusterDummy.rotation.set(0, 0, 0);
    balusterDummy.scale.setScalar(1.0);
    balusterDummy.updateMatrix();
    const wm = new THREE.Matrix4().multiplyMatrices(parentGroup.matrixWorld, balusterDummy.matrix);
    balusterMatrices.push(wm);
  };

  const canopyMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(canopyTex ? { map: canopyTex } : { color: 0x163b8e }),
    roughness: 0.78,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));

  function buildClassicalGrandstandBay(cx, cz, rotY, bayW = 4.6) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    g.rotation.y = rotY;
    group.add(g);

    // 4 层古典倒角石砌阶梯座席（精炼阶深 0.72m 确保后退后距哥特拱廊留足 >= 0.53m 通透廊道！加香槟金阶沿嵌条与倒角实木座椅）
    const tiers = 4;
    const tierStep = 0.72;
    for (let i = 0; i < tiers; i++) {
      const h = 0.68 + i * 0.54;
      const d = 0.76;
      const tier = new THREE.Mesh(createBeveledBoxGeo(bayW, h, d, 0.032), matPorcelainStone);
      tier.position.set(0, h * 0.5, -i * tierStep);
      tier.castShadow = true;
      tier.receiveShadow = true;
      const nosing = new THREE.Mesh(createBeveledBoxGeo(bayW + 0.08, 0.08, 0.16, 0.02), matCarvedMarble);
      nosing.position.set(0, h + 0.02, -i * tierStep + d * 0.5);
      const seat = new THREE.Mesh(createBeveledBoxGeo(bayW - 0.34, 0.09, 0.42, 0.016), matOak);
      seat.position.set(0, h + 0.065, -i * tierStep + 0.08);
      const seatGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bayW - 0.36, 0.018, 0.022)), matBrass);
      seatGold.position.set(0, h + 0.068, -i * tierStep + 0.295);
      g.add(tier, nosing, seat, seatGold);
    }

    // 前排古典雕花石栏杆（底槛 + 瓶式石柱阵列 + 倒角顶扶手 + 香槟金嵌线 + 侧方柱墩石饰）
    const frontZ = 0.44;
    const baseY = 0.68;
    const railBase = new THREE.Mesh(createBeveledBoxGeo(bayW + 0.06, 0.12, 0.24, 0.025), matCarvedMarble);
    railBase.position.set(0, baseY + 0.06, frontZ);
    const railHand = new THREE.Mesh(createBeveledBoxGeo(bayW + 0.12, 0.14, 0.28, 0.03), matCarvedMarble);
    railHand.position.set(0, baseY + 0.92, frontZ);
    const railGoldLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bayW + 0.04, 0.022, 0.29)), matBrass);
    railGoldLine.position.set(0, baseY + 0.87, frontZ);
    g.add(railBase, railHand, railGoldLine);

    const balCount = 9;
    for (let k = 0; k < balCount; k++) {
      const bx = -bayW * 0.43 + (k / (balCount - 1)) * (bayW * 0.86);
      pushBalusterWorld(g, bx, baseY + 0.10, frontZ);
    }

    // 两侧雕花石护壁与柱墩
    [-bayW * 0.5, bayW * 0.5].forEach((sx) => {
      const newel = new THREE.Mesh(createBeveledBoxGeo(0.42, 1.72, 0.42, 0.035), matCarvedLimestone);
      newel.position.set(sx, 0.86, frontZ);
      const nCap = new THREE.Mesh(createBeveledBoxGeo(0.50, 0.12, 0.50, 0.025), matCarvedMarble);
      nCap.position.set(sx, 1.76, frontZ);
      const nFin = new THREE.Mesh(stoneFinialGeo, matCarvedMarble);
      nFin.position.set(sx, 1.82, frontZ);
      nFin.scale.setScalar(0.65);
      const cheek = new THREE.Mesh(createBeveledBoxGeo(0.32, 2.70, 3.02, 0.035), matCurbStone);
      cheek.position.set(sx, 1.35, -1.04);
      g.add(newel, nCap, nFin, cheek);
    });

    // 阿斯拉皇家蓝大马士革提花丝绒华盖（配鎏金卷草撑架、香槟金垂穗球饰与完整锻铁承重顶框，彻底告别海滩条纹棚！）
    const canopyW = bayW - 0.50;
    const canopyD = 1.92;
    const canopyFrontZ = -0.78;
    const canopyBackZ = -2.44;
    const canopyFrontY = 4.76;
    const canopyBackY = 5.30;
    const postHalfX = canopyW * 0.455;
    const frontSeatBaseY = 1.22; // 第 2 阶石座顶面
    const backSeatBaseY = 2.30;  // 顶阶石座顶面

    // 4 根加粗锻铁承重立柱（扎根石阶柱础、顶端稳承顶框横梁下方，严禁刺穿帆布！）
    const postConfigs = [
      [-postHalfX, canopyFrontZ, frontSeatBaseY, canopyFrontY - 0.04, 1],
      [ postHalfX, canopyFrontZ, frontSeatBaseY, canopyFrontY - 0.04, -1],
      [-postHalfX, canopyBackZ,  backSeatBaseY,  canopyBackY - 0.04,  1],
      [ postHalfX, canopyBackZ,  backSeatBaseY,  canopyBackY - 0.04,  -1],
    ];
    const postPlinthGeo = createBeveledBoxGeo(0.28, 0.16, 0.28, 0.02);
    const postCollarGeo = tracker.geo(new THREE.TorusGeometry(0.11, 0.022, 6, 12));
    const postCapFinGeo = tracker.geo(new THREE.OctahedronGeometry(0.082, 0));
    postConfigs.forEach(([px, pz, yBot, yTop, inX]) => {
      const hSpan = Math.max(1.2, yTop - yBot);
      const plinth = new THREE.Mesh(postPlinthGeo, matCarvedMarble);
      plinth.position.set(px, yBot + 0.06, pz);
      const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.105, hSpan, 10)), matIron);
      pole.position.set(px, yBot + hSpan * 0.5, pz);
      pole.castShadow = true;
      const collarTop = new THREE.Mesh(postCollarGeo, matBrass);
      collarTop.rotation.x = Math.PI * 0.5;
      collarTop.position.set(px, yTop - 0.14, pz);
      const collarBot = new THREE.Mesh(postCollarGeo, matBrass);
      collarBot.rotation.x = Math.PI * 0.5;
      collarBot.position.set(px, yBot + 0.18, pz);
      g.add(plinth, pole, collarTop, collarBot);

      // 优雅弧形锻铁卷草横向斜撑（连接立柱与前后承重横梁）
      const braceCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(px, yTop - 0.56, pz),
        new THREE.Vector3(px + inX * 0.16, yTop - 0.24, pz),
        new THREE.Vector3(px + inX * 0.52, yTop - 0.05, pz),
      ]);
      const braceX = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 12, 0.028, 8, false)), matBrass);
      braceX.castShadow = true;
      g.add(braceX);

      // 纵向 45° 锻铁斜撑支架（连接立柱与左右倾斜椽梁，确保前后/侧向均受力闭合）
      const inZ = pz > -1.6 ? -1 : 1;
      const braceZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.064, 0.064, 0.62)), matIron);
      braceZ.position.set(px, yTop - 0.26 + (inZ < 0 ? 0.05 : -0.05), pz + inZ * 0.24);
      braceZ.rotation.x = -inZ * (Math.PI * 0.25 - 0.12);
      braceZ.castShadow = true;
      g.add(braceZ);

      // 前檐柱顶优雅香槟金小尖饰
      if (pz > -1.6) {
        const capFin = new THREE.Mesh(postCapFinGeo, matBrass);
        capFin.scale.set(0.85, 1.45, 0.85);
        capFin.position.set(px, canopyFrontY + 0.12, canopyFrontZ + 0.06);
        g.add(capFin);
      }
    });

    // 完整四边锻铁承重顶框（前横梁 / 后横梁 / 左右与中央 3 根斜椽梁，100% 托实丝绒华盖）
    const frontBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(canopyW + 0.06, 0.11, 0.12)), matIron);
    frontBeam.position.set(0, canopyFrontY - 0.04, canopyFrontZ);
    frontBeam.castShadow = true;
    const backBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(canopyW + 0.06, 0.12, 0.12)), matIron);
    backBeam.position.set(0, canopyBackY - 0.04, canopyBackZ);
    backBeam.castShadow = true;
    g.add(frontBeam, backBeam);

    const rafterDx = canopyBackZ - canopyFrontZ;
    const rafterDy = canopyBackY - canopyFrontY;
    const rafterLen = Math.hypot(rafterDx, rafterDy) + 0.18;
    const rafterPitch = Math.atan2(rafterDy, -rafterDx);
    [-postHalfX, 0, postHalfX].forEach((rx) => {
      const rafter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.095, rafterLen)), matIron);
      rafter.position.set(rx, (canopyFrontY + canopyBackY) * 0.5 - 0.05, (canopyFrontZ + canopyBackZ) * 0.5);
      rafter.rotation.x = rafterPitch;
      rafter.castShadow = true;
      g.add(rafter);
    });

    const canopyGeo = tracker.geo(new THREE.PlaneGeometry(canopyW, canopyD, 18, 10));
    const cPos = canopyGeo.attributes.position;
    for (let vi = 0; vi < cPos.count; vi++) {
      const lx = cPos.getX(vi);
      const ly = cPos.getY(vi);
      const u = (lx / canopyW) + 0.5;
      const v = (ly / canopyD) + 0.5;
      const sagSpan = Math.sin(u * Math.PI);
      const sagDepth = Math.sin(v * Math.PI);
      const zDrop = -(sagDepth * 0.045 + sagSpan * sagDepth * 0.035);
      cPos.setZ(vi, zDrop);
    }
    cPos.needsUpdate = true;
    canopyGeo.computeVertexNormals();
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.set(0, (canopyFrontY + canopyBackY) * 0.5 + 0.04, (canopyFrontZ + canopyBackZ) * 0.5);
    canopy.rotation.x = -Math.PI * 0.5 + rafterPitch;
    canopy.castShadow = true;

    // 精致波浪荷叶边皇家丝绒前垂幔 + 7 枚垂坠香槟金流苏穗珠（严密挂于前横梁下缘！）
    const valSegs = 44;
    const valH = 0.34;
    const valGeo = tracker.geo(new THREE.PlaneGeometry(canopyW, valH, valSegs, 3));
    const vPos = valGeo.attributes.position;
    const scallopCount = 6;
    for (let vi = 0; vi < vPos.count; vi++) {
      const lx = vPos.getX(vi);
      const ly = vPos.getY(vi);
      const u = (lx / canopyW) + 0.5;
      const down = 0.5 - (ly / valH);
      const wave = Math.abs(Math.sin(u * scallopCount * Math.PI));
      const newY = ly + down * (1.0 - wave) * 0.12;
      const flutterZ = Math.sin(u * scallopCount * Math.PI * 2) * 0.012 * down;
      vPos.setXYZ(vi, lx, newY, flutterZ);
    }
    vPos.needsUpdate = true;
    valGeo.computeVertexNormals();
    const valance = new THREE.Mesh(valGeo, canopyMat);
    valance.position.set(0, canopyFrontY - 0.18, canopyFrontZ + 0.06);
    valance.castShadow = true;

    const tasselBallGeo = tracker.geo(new THREE.SphereGeometry(0.026, 8, 6));
    const tasselConeGeo = tracker.geo(new THREE.ConeGeometry(0.024, 0.085, 8));
    for (let ti = 0; ti <= scallopCount; ti++) {
      const tx = -canopyW * 0.5 + (ti / scallopCount) * canopyW;
      const tb = new THREE.Mesh(tasselBallGeo, matBrass);
      tb.position.set(tx, canopyFrontY - 0.25, canopyFrontZ + 0.068);
      const tc = new THREE.Mesh(tasselConeGeo, matBrass);
      tc.position.set(tx, canopyFrontY - 0.305, canopyFrontZ + 0.068);
      g.add(tb, tc);
    }

    // 顶篷前檐黄铜压条与后脊微覆雪饰带（紧扣前横梁与后脊梁）
    const eavesBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.034, canopyW + 0.10, 10)), matBrass);
    eavesBar.rotation.z = Math.PI * 0.5;
    eavesBar.position.set(0, canopyFrontY, canopyFrontZ + 0.06);
    const snowTrim = new THREE.Mesh(createBeveledBoxGeo(canopyW - 0.14, 0.075, 0.22, 0.022), matSnowCap);
    snowTrim.position.set(0, canopyBackY + 0.06, canopyBackZ);
    g.add(canopy, valance, eavesBar, snowTrim);
  }

  // 沿演武场北弧后退排布 4 跨皇家蓝华盖观礼看台（与 8 座方尖碑、后缘路缘石、后方哥特拱廊全部严格零穿模！）
  const grandstandBays = [
    { x: -13.10, z: -7.70, rotY:  0.42, w: 4.4 },
    { x:  -8.35, z: -9.85, rotY:  0.18, w: 4.7 },
    { x:   8.35, z: -9.85, rotY: -0.18, w: 4.7 },
    { x:  13.10, z: -7.70, rotY: -0.42, w: 4.4 },
  ];
  grandstandBays.forEach((b) => buildClassicalGrandstandBay(b.x, b.z, b.rotY, b.w));

  // 2.2 环绕外圈的 7 面高大迎风 GPT 阿斯拉演武与总院纹章旗（H.createHeraldicBannerMesh · banner_asra_combat + banner_asra_grand，零穿杆、零穿墙！）
  const flagCoords = [
    { x: -16.6, z: -5.9,   phase: 0.0, scale: 1.0,  poleH: 9.0,  key: 'banner_asra_grand',  w: 1.66, h: 2.49, hem: 'straight' },
    { x: -4.2,  z: -8.9,   phase: 1.4, scale: 1.04, poleH: 9.35, key: 'banner_asra_combat', w: 1.44, h: 2.88, hem: 'pointed'  },
    { x: 4.2,   z: -8.9,   phase: 2.8, scale: 1.04, poleH: 9.35, key: 'banner_asra_grand',  w: 1.70, h: 2.55, hem: 'straight' },
    { x: 16.6,  z: -5.9,   phase: 4.2, scale: 1.0,  poleH: 9.0,  key: 'banner_asra_combat', w: 1.44, h: 2.88, hem: 'pointed'  },
    // 哥特拱廊后方高耸天际线旗杆（底座退至拱廊背墙之外 0.85m+，旗摆高悬于 y=6.99 女儿墙上方 >= 0.85m，绝对零穿墙！）
    { x: -11.4, z: -14.55, phase: 0.9, scale: 0.94, poleH: 11.2, key: 'banner_asra_combat', w: 1.44, h: 2.88, hem: 'pointed'  },
    { x: 0.0,   z: -16.65, phase: 2.1, scale: 1.05, poleH: 11.8, key: 'banner_asra_grand',  w: 1.72, h: 2.58, hem: 'straight' },
    { x: 11.4,  z: -14.55, phase: 3.6, scale: 0.94, poleH: 11.2, key: 'banner_asra_combat', w: 1.44, h: 2.88, hem: 'pointed'  },
  ];
  const heraldicFlagHandles = [];
  const flagSpearGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.06, 0.0),
    new THREE.Vector2(0.11, 0.12),
    new THREE.Vector2(0.08, 0.24),
    new THREE.Vector2(0.035, 0.42),
    new THREE.Vector2(0.006, 0.56),
  ], 10));
  const poleStemArmGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.24, 8));
  poleStemArmGeo.rotateX(Math.PI * 0.5);
  flagCoords.forEach((fc) => {
    const fg = new THREE.Group();
    fg.position.set(fc.x, 0, fc.z);
    const s = fc.scale || 1.0;

    const plinth = new THREE.Mesh(createBeveledBoxGeo(0.72, 0.68, 0.72, 0.045), matCarvedLimestone);
    plinth.position.y = 0.34;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.04, 8, 16)), matBrass);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.70;
    const poleH = fc.poleH || (9.0 * s);
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.105, poleH, 8)), matIron);
    pole.position.y = poleH * 0.5;
    const spear = new THREE.Mesh(flagSpearGeo, matBrass);
    spear.position.y = poleH;
    // 前挑锻铁横托臂（将旗面稳定前移至 z=0.24，远离铁杆本体与摆动波谷，彻底零穿杆！）
    const stemArm = new THREE.Mesh(poleStemArmGeo, matIron);
    stemArm.position.set(0, poleH - 0.62, 0.12);
    fg.add(plinth, collar, pole, spear, stemArm);

    if (typeof H.createHeraldicBannerMesh === 'function') {
      const banner = H.createHeraldicBannerMesh(tracker, {
        textureKey: fc.key,
        width: fc.w * s,
        height: fc.h * s,
        hemStyle: fc.hem,
        pleats: 3,
        foldDepth: 0.068,
        withRod: true,
        withFringe: true,
        withBrackets: false,
        goldColor: 0xdcb65e,
        anchor: 'top',
      });
      banner.position.set(0, poleH - 0.65, 0.24);
      fg.add(banner);
      heraldicFlagHandles.push({ banner, phase: fc.phase });
    }

    group.add(fg);
  });

  // 2.3 右侧 3D 魔导风轨 + 5 枚可移动发光风系靶标 + 风尾拖影 + 锁定准星
  const windRangeGroup = new THREE.Group();
  group.add(windRangeGroup);

  // 风轨轨迹数学函数（3D 优雅双弧波浪轨，支持 3 种模式；横向间距舒展至 9.04m 确保相邻羽翼在主视角下清晰留白）
  function sampleWindTrack(u, mode, elapsed) {
    // u ∈ [0, 1] 沿场地右侧从 x=4.82 到 x=13.86
    const x = 4.82 + u * 9.04;
    const arcZ = -1.95 - Math.sin(u * Math.PI) * 1.15;
    if (mode === 0) {
      return {
        x,
        y: 2.05 + Math.sin(u * Math.PI) * 0.38 + Math.sin(elapsed * 1.8 + u * 6.0) * 0.06,
        z: arcZ,
      };
    }
    if (mode === 1) {
      return {
        x,
        y: 2.05 + Math.sin(u * Math.PI * 2.0 + elapsed * 1.4) * 0.55,
        z: arcZ + Math.cos(u * Math.PI * 2.0) * 0.32,
      };
    }
    // 模式 2：疾风螺旋演练（立体三维螺旋高速穿梭）
    const spin = u * Math.PI * 4.0 + elapsed * 4.2;
    return {
      x,
      y: 2.2 + Math.sin(spin) * 0.78,
      z: arcZ + Math.cos(spin) * 0.62,
    };
  }

  // 构建后置双轨黄铜魔导风轨支架（严格后偏 RAIL_Z_OFFSET = -0.32m 位于靶盘背后，绝对零铜管刺穿靶心！）
  const RAIL_Z_OFFSET = -0.32;
  const railPoints = [];
  const subRailPoints = [];
  for (let i = 0; i <= 28; i++) {
    const u = i / 28;
    const rx = 4.82 + u * 9.04;
    const ry = 2.05 + Math.sin(u * Math.PI) * 0.38;
    const rz = -1.95 - Math.sin(u * Math.PI) * 1.15 + RAIL_Z_OFFSET;
    railPoints.push(new THREE.Vector3(rx, ry, rz));
    subRailPoints.push(new THREE.Vector3(rx, ry - 0.18, rz));
  }
  const railCurve = new THREE.CatmullRomCurve3(railPoints);
  const subRailCurve = new THREE.CatmullRomCurve3(subRailPoints);
  const railTube = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(railCurve, 40, 0.038, 8, false)),
    matBrass
  );
  railTube.castShadow = true;
  railTube.receiveShadow = true;
  const subRailTube = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(subRailCurve, 40, 0.022, 8, false)),
    matIron
  );
  subRailTube.castShadow = true;
  windRangeGroup.add(railTube, subRailTube);

  const railGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7fe2ff,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const railGlowTube = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(railCurve, 40, 0.048, 8, false)),
    railGlowMat
  );
  windRangeGroup.add(railGlowTube);

  // 5 根青铜魔导轨道支柱（精准对位主视左右双靶 u=0.0/0.25/0.50 及外侧 u=0.64/1.0，配统一加重石/金属多层圆盘底座与投射阴影）
  const postFootStoneGeo = tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.16, 16));
  const postFootTierGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.38, 0.16, 16));
  const postFootFlangeGeo = tracker.geo(new THREE.CylinderGeometry(0.20, 0.27, 0.12, 12));
  const postFootRingGeo = tracker.geo(new THREE.TorusGeometry(0.37, 0.022, 8, 24));
  const postGaugeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8b66e,
    emissive: new THREE.Color(0x7fe2ff),
    emissiveIntensity: 0.38,
    roughness: 0.24,
    metalness: 0.65,
  }));
  [0.0, 0.25, 0.50, 0.64, 1.0].forEach((u) => {
    const pt = railCurve.getPoint(u);
    const pFoot = new THREE.Mesh(postFootStoneGeo, matCarvedLimestone);
    pFoot.position.set(pt.x, 0.08, pt.z);
    pFoot.castShadow = true;
    pFoot.receiveShadow = true;
    const pTier = new THREE.Mesh(postFootTierGeo, matCarvedMarble);
    pTier.position.set(pt.x, 0.24, pt.z);
    pTier.castShadow = true;
    pTier.receiveShadow = true;
    const pFlange = new THREE.Mesh(postFootFlangeGeo, matIron);
    pFlange.position.set(pt.x, 0.38, pt.z);
    pFlange.castShadow = true;
    pFlange.receiveShadow = true;
    const pBrassRing = new THREE.Mesh(postFootRingGeo, matBrass);
    pBrassRing.rotation.x = Math.PI * 0.5;
    pBrassRing.position.set(pt.x, 0.17, pt.z);
    pBrassRing.castShadow = true;
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.060, 0.086, pt.y + 0.08, 10)), matIron);
    post.position.set(pt.x, (pt.y + 0.08) * 0.5, pt.z);
    post.castShadow = true;
    post.receiveShadow = true;
    const collarTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.115, 0.026, 8, 16)), matBrass);
    collarTop.rotation.x = Math.PI * 0.5;
    collarTop.position.set(pt.x, pt.y, pt.z);
    const collarLo = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.10, 0.020, 8, 14)), matBrass);
    collarLo.rotation.x = Math.PI * 0.5;
    collarLo.position.set(pt.x, pt.y - 0.18, pt.z);
    const gaugeBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.082, 0.082, 0.055, 12)), postGaugeMat);
    gaugeBand.position.set(pt.x, pt.y - 0.09, pt.z);
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 8, 6)), matBrass);
    finial.position.set(pt.x, pt.y + 0.12, pt.z);
    windRangeGroup.add(pFoot, pTier, pFlange, pBrassRing, post, collarTop, collarLo, gaugeBand, finial);
  });

  // 5 枚精雕实木镶铜风系标靶 + 后背滑轮车架臂 + 倒角羽翼风叶 + 冰晶青风尾拖影 + 锁定准星
  const targetFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(targetTex ? { map: targetTex, emissiveMap: targetTex } : { color: 0xeef6ff }),
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.22,
    roughness: 0.36,
    metalness: 0.16,
    transparent: true,
  }));
  const reticleMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7fe2ff,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const windTrailMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7fe2ff,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const targetBackMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a281d,
    roughness: 0.62,
    metalness: 0.25,
  }));
  const targetWingMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff6ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.34,
    roughness: 0.16,
    metalness: 0.18,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.84,
  }));

  // 定制倒角后掠羽翼风叶几何体（ExtrudeGeometry 优雅三层羽尖，收束外展尺幅至 0.36m 确保左右双靶翼尖留出通透呼吸空隙）
  const featherWingShape = new THREE.Shape();
  featherWingShape.moveTo(0.0, 0.04);
  featherWingShape.quadraticCurveTo(0.13, 0.16, 0.36, 0.19);
  featherWingShape.quadraticCurveTo(0.29, 0.085, 0.23, 0.065);
  featherWingShape.lineTo(0.32, 0.022);
  featherWingShape.quadraticCurveTo(0.24, -0.042, 0.17, -0.032);
  featherWingShape.lineTo(0.25, -0.088);
  featherWingShape.quadraticCurveTo(0.12, -0.12, 0.0, -0.052);
  featherWingShape.closePath();
  const featherWingGeo = tracker.geo(new THREE.ExtrudeGeometry(featherWingShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  featherWingGeo.translate(0, 0, -0.009);
  featherWingGeo.computeVertexNormals();

  // 后背黄铜鹅颈滑轮托臂与双滚轮滑车（严格于靶面背后 z = -0.03..-0.32 衔扣轨道）
  const carriageArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, -0.03),
    new THREE.Vector3(0, 0.06, -0.16),
    new THREE.Vector3(0, 0.02, RAIL_Z_OFFSET),
  ]);
  const carriageArmGeo = tracker.geo(new THREE.TubeGeometry(carriageArmCurve, 12, 0.028, 8, false));
  const carriageYokeGeo = createBeveledBoxGeo(0.18, 0.24, 0.10, 0.018);
  const pulleyWheelGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.042, 12));
  const wingSpineGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.024, 0.026));
  const wingHingeGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.075, 8));

  const windTargets = [];
  for (let i = 0; i < 5; i++) {
    const tg = new THREE.Group();

    // 后背黄铜滑车组件（稳扣后置双轨，永不穿破靶盘）
    const rearHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 10)), matBrass);
    rearHub.rotation.x = Math.PI * 0.5;
    rearHub.position.z = -0.045;
    const arm = new THREE.Mesh(carriageArmGeo, matBrass);
    const yoke = new THREE.Mesh(carriageYokeGeo, matBrass);
    yoke.position.set(0, -0.07, RAIL_Z_OFFSET);
    const wheelTop = new THREE.Mesh(pulleyWheelGeo, matIron);
    wheelTop.rotation.x = Math.PI * 0.5;
    wheelTop.position.set(0, 0.01, RAIL_Z_OFFSET);
    const wheelBot = new THREE.Mesh(pulleyWheelGeo, matIron);
    wheelBot.rotation.x = Math.PI * 0.5;
    wheelBot.position.set(0, -0.17, RAIL_Z_OFFSET);
    tg.add(rearHub, arm, yoke, wheelTop, wheelBot);

    // 可微幅摆动的前置靶头组（避免连带后滑车甩离导轨）
    const discHead = new THREE.Group();
    const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.55, 0.048, 10, 32)), matBrass);
    rim.castShadow = true;
    const discBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.535, 0.535, 0.046, 28)), targetBackMat);
    discBody.rotation.x = Math.PI * 0.5;
    discBody.castShadow = true;
    discBody.receiveShadow = true;
    const disc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.532, 32)), targetFaceMat);
    disc.position.z = 0.026;
    const backDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.532, 24)), targetBackMat);
    backDisc.rotation.y = Math.PI;
    backDisc.position.z = -0.026;

    // 左右倒角羽翼风叶 + 黄铜翼脊与铰链节
    const wingR = new THREE.Group();
    wingR.position.set(0.56, 0.02, 0);
    const wingRMesh = new THREE.Mesh(featherWingGeo, targetWingMat);
    const wingRSpine = new THREE.Mesh(wingSpineGeo, matBrass);
    wingRSpine.position.set(0.14, 0.055, 0);
    wingRSpine.rotation.z = 0.24;
    const wingRHinge = new THREE.Mesh(wingHingeGeo, matBrass);
    wingR.add(wingRMesh, wingRSpine, wingRHinge);

    const wingL = new THREE.Group();
    wingL.position.set(-0.56, 0.02, 0);
    const wingLMesh = new THREE.Mesh(featherWingGeo, targetWingMat);
    wingLMesh.scale.x = -1;
    const wingLSpine = new THREE.Mesh(wingSpineGeo, matBrass);
    wingLSpine.position.set(-0.14, 0.055, 0);
    wingLSpine.rotation.z = -0.24;
    const wingLHinge = new THREE.Mesh(wingHingeGeo, matBrass);
    wingL.add(wingLMesh, wingLSpine, wingLHinge);

    // 靶心锁定准星环（穿梭与螺旋模式点亮旋转）
    const reticle = new THREE.Group();
    reticle.position.z = 0.12;
    const retRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.28, 0.34, 24)), reticleMat);
    const retCross1 = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.82, 0.03)), reticleMat);
    const retCross2 = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.03, 0.82)), reticleMat);
    reticle.add(retRing, retCross1, retCross2);

    discHead.add(rim, discBody, disc, backDisc, wingL, wingR, reticle);
    tg.add(discHead);
    windRangeGroup.add(tg);

    // 6 节冰晶青风尾拖影粒子球（复用水晶向量池，零每帧 GC 分配）
    const trailNodes = [];
    const trailHistory = [];
    for (let k = 0; k < 6; k++) {
      const sz = 0.20 * (1 - k * 0.14);
      const node = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(sz, 8, 8)), windTrailMat);
      node.visible = false;
      windRangeGroup.add(node);
      trailNodes.push(node);
      trailHistory.push(new THREE.Vector3(4.82 + (i / 4) * 9.04, 2.05, -2.2));
    }

    windTargets.push({
      group: tg,
      discHead,
      reticle,
      wingL,
      wingR,
      baseU: i / 4,
      u: i / 4,
      dir: i % 2 === 0 ? 1 : -1,
      trailNodes,
      trailHistory,
    });
  }

  // 右侧靶场黄铜魔导风向标（风轮转速联动靶场校准模式与实时风力）
  const weathervaneGroup = new THREE.Group();
  weathervaneGroup.position.set(13.9, 0, -0.6);
  const vanePole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.075, 3.6, 8)), matIron);
  vanePole.position.y = 1.8;
  const vaneBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.3, 0.38, 8)), matCarvedLimestone);
  vaneBase.position.y = 0.19;
  const vaneRotor = new THREE.Group();
  vaneRotor.position.set(0, 3.62, 0);
  const vaneHub = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 8, 8)), matBrass);
  vaneRotor.add(vaneHub);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.55, 0.035, 0.035)), matBrass);
    arm.position.set(Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28);
    arm.rotation.y = -a;
    const cup = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.1, 8, 6, 0, Math.PI)), targetWingMat);
    cup.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
    cup.rotation.y = -a;
    vaneRotor.add(arm, cup);
  }
  weathervaneGroup.add(vaneBase, vanePole, vaneRotor);
  windRangeGroup.add(weathervaneGroup);

  // 右侧靶场魔导风轨专属点光源（光源 2/6，统一冰晶青学院色系）
  const windRangeLight = new THREE.PointLight(0x7fe2ff, 1.35, 12, 1.8);
  windRangeLight.position.set(9.4, 2.5, -1.6);
  windRangeGroup.add(windRangeLight);

  // 2.4 黄铜魔导校准拉杆台（倒角雪瓷底座 + 香槟金框边 + 真实 10 齿立体黄铜齿轮，稳落南沿 walkBounds 外侧 x: 9.60, z: 3.46！）
  const calibratorGroup = new THREE.Group();
  calibratorGroup.position.set(9.60, 0, 3.46);
  group.add(calibratorGroup);

  const calFoot = new THREE.Mesh(createBeveledBoxGeo(1.12, 0.14, 0.88, 0.03), matCarvedMarble);
  calFoot.position.y = 0.07;
  calFoot.receiveShadow = true;
  const calPedestal = new THREE.Mesh(createBeveledBoxGeo(0.94, 0.90, 0.72, 0.034), matCarvedLimestone);
  calPedestal.position.y = 0.56;
  calPedestal.castShadow = true;
  calPedestal.receiveShadow = true;
  const calGoldBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.032, 0.76)), matBrass);
  calGoldBelt.position.y = 0.96;
  const calPlate = new THREE.Mesh(createBeveledBoxGeo(1.06, 0.12, 0.82, 0.025), matBrass);
  calPlate.position.y = 1.06;
  calibratorGroup.add(calFoot, calPedestal, calGoldBelt, calPlate);

  // 3 枚咬合真实轮齿黄铜齿轮（ExtrudeGeometry 10 齿轮廓 + 中心铆轴）
  const calGears = [];
  const gearSpecs = [
    [-0.28, 1.08, 0.39, 0.17, 1],
    [0.02, 1.02, 0.41, 0.135, -1.3],
    [0.27, 1.12, 0.39, 0.155, 1.1],
  ];
  gearSpecs.forEach(([gx, gy, gz, gr, ratio]) => {
    const gg = new THREE.Group();
    gg.position.set(gx, gy, gz);
    const gShape = new THREE.Shape();
    const teeth = 10;
    const step = (Math.PI * 2) / teeth;
    const rIn = gr * 0.84;
    const rOut = gr * 1.14;
    for (let t = 0; t < teeth; t++) {
      const a0 = t * step;
      const p0x = Math.cos(a0) * rIn, p0y = Math.sin(a0) * rIn;
      if (t === 0) gShape.moveTo(p0x, p0y); else gShape.lineTo(p0x, p0y);
      gShape.lineTo(Math.cos(a0 + step * 0.18) * rIn, Math.sin(a0 + step * 0.18) * rIn);
      gShape.lineTo(Math.cos(a0 + step * 0.30) * rOut, Math.sin(a0 + step * 0.30) * rOut);
      gShape.lineTo(Math.cos(a0 + step * 0.56) * rOut, Math.sin(a0 + step * 0.56) * rOut);
      gShape.lineTo(Math.cos(a0 + step * 0.68) * rIn, Math.sin(a0 + step * 0.68) * rIn);
    }
    gShape.closePath();
    const bore = new THREE.Path();
    bore.absarc(0, 0, gr * 0.28, 0, Math.PI * 2, true);
    gShape.holes.push(bore);
    const gGeo = tracker.geo(new THREE.ExtrudeGeometry(gShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
    }));
    gGeo.translate(0, 0, -0.018);
    const gearMesh = new THREE.Mesh(gGeo, matBrass);
    const hub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(gr * 0.24, gr * 0.24, 0.068, 10)), matIron);
    hub.rotation.x = Math.PI * 0.5;
    gg.add(gearMesh, hub);
    calibratorGroup.add(gg);
    calGears.push({ group: gg, ratio });
  });

  // 3 颗模式指示魔晶（冰晶青 / 天晶蓝 / 香槟金，100% 统一学院四色审美）
  const modeLampMats = [0x7fe2ff, 0x93c5fd, 0xd8b66e].map((hex, idx) => {
    const lm = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(hex),
      emissiveIntensity: idx === 0 ? 1.15 : 0.22,
      roughness: 0.15,
    }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.075, 10, 10)), lm);
    bulb.position.set(-0.26 + idx * 0.26, 1.18, 0.22);
    calibratorGroup.add(bulb);
    return lm;
  });

  // 可扳动倾转的黄铜魔导拉杆
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0, 1.12, -0.05);
  const leverRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.045, 0.88, 8)), matBrass);
  leverRod.position.y = 0.44;
  const leverGrip = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.11, 10, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7fe2ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.95,
      roughness: 0.16,
    }))
  );
  leverGrip.position.y = 0.92;
  leverPivot.add(leverRod, leverGrip);
  leverPivot.rotation.x = -0.52;
  calibratorGroup.add(leverPivot);

  // 2.5 3 座阿斯拉皇家骑士演武甲人桩（LatheGeometry 束腰板甲躯干 + 哥特骑士头盔面甲 + ExtrudeGeometry 倒角皇家蓝金鸢盾 + 菱形截面十字练剑！）
  //     彻底解除首桩盾牌撞穿护碑灯石座 (2.45,-4.40) 与右剑擦碰方尖柱，并全部远离后缘路缘石 -5.59 与风轨 >= 0.49m！
  const dummyScaleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcf6ff,
    emissive: new THREE.Color(0x7fe2ff),
    emissiveIntensity: 0.52,
    roughness: 0.18,
    metalness: 0.16,
  }));
  const dummyShieldBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1646a8,
    roughness: 0.36,
    metalness: 0.24,
  }));
  const dummySteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b4860,
    roughness: 0.34,
    metalness: 0.82,
  }));

  // 共享高精度几何体：八角加重底座 + LatheGeometry 束腰板甲躯干 + 哥特头盔 + 倒角鸢盾 + 菱形练剑
  const dummyBaseOctGeo = tracker.geo(new THREE.CylinderGeometry(0.46, 0.54, 0.14, 8));
  const dummyBaseTierGeo = tracker.geo(new THREE.CylinderGeometry(0.30, 0.38, 0.10, 8));
  const dummyBaseRimGeo = tracker.geo(new THREE.TorusGeometry(0.48, 0.022, 8, 16));
  const dummyCuirassGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.08, 0.00),
    new THREE.Vector2(0.24, 0.06), // 甲裙底缘
    new THREE.Vector2(0.18, 0.20), // 收束细腰
    new THREE.Vector2(0.17, 0.30),
    new THREE.Vector2(0.27, 0.54), // 饱满宽阔胸甲
    new THREE.Vector2(0.28, 0.68),
    new THREE.Vector2(0.17, 0.80), // 护颈领口
    new THREE.Vector2(0.13, 0.84),
  ], 18));
  const dummyHelmGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.14, 0.00),
    new THREE.Vector2(0.17, 0.08),
    new THREE.Vector2(0.18, 0.22),
    new THREE.Vector2(0.15, 0.33),
    new THREE.Vector2(0.08, 0.40),
    new THREE.Vector2(0.015, 0.44),
  ], 16));

  // 经典哥特倒角鸢形骑士盾（Kite Shield）
  const kiteShape = new THREE.Shape();
  kiteShape.moveTo(0, -0.44);
  kiteShape.quadraticCurveTo(0.26, -0.22, 0.31, 0.12);
  kiteShape.quadraticCurveTo(0.32, 0.28, 0.24, 0.34);
  kiteShape.quadraticCurveTo(0.0, 0.38, -0.24, 0.34);
  kiteShape.quadraticCurveTo(-0.32, 0.28, -0.31, 0.12);
  kiteShape.quadraticCurveTo(-0.26, -0.22, 0, -0.44);
  kiteShape.closePath();
  const kiteShieldGeo = tracker.geo(new THREE.ExtrudeGeometry(kiteShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  kiteShieldGeo.translate(0, 0, -0.0225);

  // 菱形截面练习长剑刃几何体
  const dBladeVerts = new Float32Array([
    0, 0.78, 0,   -0.036, 0.0, 0,    0, 0.0, 0.014,
    0, 0.78, 0,    0, 0.0, 0.014,    0.036, 0.0, 0,
    0, 0.78, 0,    0.036, 0.0, 0,    0, 0.0, -0.014,
    0, 0.78, 0,    0, 0.0, -0.014,  -0.036, 0.0, 0,
  ]);
  const dummyBladeGeo = tracker.geo(new THREE.BufferGeometry());
  dummyBladeGeo.setAttribute('position', new THREE.BufferAttribute(dBladeVerts, 3));
  dummyBladeGeo.computeVertexNormals();

  const trainingDummies = [];
  const dummyCoords = [
    { x:  6.20, z: -4.48, baseRotY: -0.42, phase: 0.2 },
    { x:  8.85, z: -4.55, baseRotY: -0.22, phase: 1.7 },
    { x: 10.45, z: -4.55, baseRotY: -0.32, phase: 3.1 },
  ];
  dummyCoords.forEach((dc, idx) => {
    const dg = new THREE.Group();
    dg.name = `training_calibration_dummy_${idx}`;
    dg.position.set(dc.x, 0, dc.z);
    dg.rotation.y = dc.baseRotY || 0;

    // 精雕八角加重胡桃木包铜底座 + 4 道斜撑肋板 + 车旋立轴
    const baseOct = new THREE.Mesh(dummyBaseOctGeo, matDarkWood);
    baseOct.position.y = 0.07;
    baseOct.rotation.y = Math.PI / 8;
    baseOct.castShadow = true;
    baseOct.receiveShadow = true;
    const baseTier = new THREE.Mesh(dummyBaseTierGeo, matOak);
    baseTier.position.y = 0.19;
    baseTier.rotation.y = Math.PI / 8;
    const baseRim = new THREE.Mesh(dummyBaseRimGeo, matBrass);
    baseRim.rotation.x = Math.PI * 0.5;
    baseRim.position.y = 0.135;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.088, 0.96, 12)), matDarkWood);
    pole.position.y = 0.64;
    pole.castShadow = true;
    const poleRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.085, 0.016, 6, 16)), matBrass);
    poleRing.rotation.x = Math.PI * 0.5;
    poleRing.position.y = 1.02;
    dg.add(baseOct, baseTier, baseRim, pole, poleRing);

    for (let s = 0; s < 4; s++) {
      const sa = (s / 4) * Math.PI * 2 + Math.PI * 0.25;
      const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.36, 0.14)), matDarkWood);
      strut.position.set(Math.cos(sa) * 0.20, 0.32, Math.sin(sa) * 0.20);
      strut.rotation.y = -sa + Math.PI * 0.5;
      strut.rotation.x = 0.52;
      dg.add(strut);
    }

    // 可旋转骑士板甲上半身（对齐 1.65m 实战身高：总高约 2.15m 挺拔威武）
    const upper = new THREE.Group();
    upper.position.y = 1.04;
    dg.add(upper);

    // 束腰精工骑士胸甲 + 前胸香槟金 V 形饰脊 + 雕花皮带与铜扣
    const cuirass = new THREE.Mesh(dummyCuirassGeo, dummySteelMat);
    cuirass.scale.set(1.06, 1.0, 0.84);
    cuirass.castShadow = true;
    cuirass.receiveShadow = true;
    const chestRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.44, 0.055)), matBrass);
    chestRidge.position.set(0, 0.54, 0.22);
    const belt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.21, 0.09, 14)), matDarkWood);
    belt.scale.set(1.06, 1.0, 0.86);
    belt.position.y = 0.22;
    const buckle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.10, 0.05)), matBrass);
    buckle.position.set(0, 0.22, 0.185);
    const skirtTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.245, 0.014, 8, 20)), matBrass);
    skirtTrim.rotation.x = Math.PI * 0.5;
    skirtTrim.scale.set(1.06, 0.84, 1.0);
    skirtTrim.position.y = 0.06;

    // 横向臂杆 + 肘护甲套
    const armBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.044, 1.32, 10)), matDarkWood);
    armBar.rotation.z = Math.PI * 0.5;
    armBar.position.y = 0.64;
    armBar.castShadow = true;

    // 双层叠片圆弧骑士肩甲（Pauldrons）+ 香槟金滚边
    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(
        tracker.geo(new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
        dummySteelMat
      );
      pauldron.position.set(side * 0.34, 0.68, 0);
      pauldron.rotation.z = -side * 0.32;
      pauldron.castShadow = true;
      const pEdge = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.175, 0.014, 6, 18)), matBrass);
      pEdge.rotation.x = Math.PI * 0.5;
      pEdge.rotation.y = side * 0.32;
      pEdge.position.set(side * 0.35, 0.62, 0);
      upper.add(pauldron, pEdge);
    });

    // 冰晶青 (#7FE2FF) 魔导刻度护颈灯带 + 香槟金双箍
    const gaugeCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.016, 8, 20)), matBrass);
    gaugeCollar.rotation.x = Math.PI * 0.5;
    gaugeCollar.position.y = 0.86;
    const gaugeStrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.188, 0.198, 0.062, 14)), dummyScaleMat);
    gaugeStrip.position.y = 0.82;
    const gaugeLowerTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.014, 8, 20)), matBrass);
    gaugeLowerTrim.rotation.x = Math.PI * 0.5;
    gaugeLowerTrim.position.y = 0.785;

    // LatheGeometry 哥特骑士头盔 + 鎏金盔脊 + V 形呼吸面甲
    const helm = new THREE.Mesh(dummyHelmGeo, dummySteelMat);
    helm.position.y = 0.87;
    helm.castShadow = true;
    const helmCrest = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.16, 0.018, 6, 16, Math.PI)), matBrass);
    helmCrest.rotation.y = Math.PI * 0.5;
    helmCrest.position.set(0, 1.15, 0);
    const visorBar = new THREE.Mesh(createBeveledBoxGeo(0.24, 0.065, 0.16, 0.012), matBrass);
    visorBar.position.set(0, 1.07, 0.09);

    // 左手精雕倒角皇家蓝金鸢盾（带香槟金外框 + 立体十字徽 + 盾脐）
    const shieldG = new THREE.Group();
    shieldG.position.set(-0.68, 0.62, 0.10);
    shieldG.rotation.y = 0.18;
    const shieldRim = new THREE.Mesh(kiteShieldGeo, matBrass);
    shieldRim.scale.set(1.07, 1.05, 0.72);
    shieldRim.position.z = -0.008;
    const shieldFace = new THREE.Mesh(kiteShieldGeo, dummyShieldBlueMat);
    shieldFace.castShadow = true;
    const shieldCrossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.56, 0.025)), matBrass);
    shieldCrossV.position.set(0, -0.02, 0.032);
    const shieldCrossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.055, 0.025)), matBrass);
    shieldCrossH.position.set(0, 0.10, 0.032);
    const shieldBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.075, 0)), matBrass);
    shieldBoss.scale.set(1.0, 1.0, 0.55);
    shieldBoss.position.set(0, 0.10, 0.048);
    shieldG.add(shieldRim, shieldFace, shieldCrossV, shieldCrossH, shieldBoss);

    // 右手阿斯拉菱形脊刃十字练习长剑
    const swordG = new THREE.Group();
    swordG.position.set(0.68, 0.62, 0.08);
    swordG.rotation.z = -0.22;
    const sGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.020, 0.22, 10)), matDarkWood);
    sGrip.position.y = -0.04;
    const sPommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.038, 0)), matBrass);
    sPommel.position.y = -0.17;
    const sGuard = new THREE.Mesh(createBeveledBoxGeo(0.24, 0.032, 0.042, 0.008), matBrass);
    sGuard.position.y = 0.08;
    const sBlade = new THREE.Mesh(dummyBladeGeo, matCarvedMarble);
    sBlade.position.y = 0.095;
    sBlade.castShadow = true;
    swordG.add(sGrip, sPommel, sGuard, sBlade);

    upper.add(
      cuirass, chestRidge, belt, buckle, skirtTrim, armBar,
      gaugeCollar, gaugeStrip, gaugeLowerTrim, helm, helmCrest, visorBar, shieldG, swordG
    );
    group.add(dg);
    trainingDummies.push({ upper, x: dc.x, z: dc.z, phase: dc.phase, spinBoost: 0 });
  });

  // 2.6 西侧冰水试炼木桶与舒展排布的观战长椅（已删除重复积木旧兵器架，全场景仅保留 props.js 精雕演武武器架！）
  // 冰系魔法控温训练用「冰水试炼木桶」（内含微光澄蓝水面与漂浮冰片）
  const iceTubGroup = new THREE.Group();
  iceTubGroup.position.set(-13.35, 0, -0.35);
  const tubBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.46, 0.78, 12)), matOak);
  tubBody.position.y = 0.39;
  tubBody.castShadow = true;
  const tubHoop1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.54, 0.025, 6, 20)), matIron);
  tubHoop1.rotation.x = Math.PI * 0.5;
  tubHoop1.position.y = 0.62;
  const tubHoop2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.49, 0.025, 6, 20)), matIron);
  tubHoop2.rotation.x = Math.PI * 0.5;
  tubHoop2.position.y = 0.24;
  const tubWater = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.5, 16)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      clearcoat: 1.0,
    }))
  );
  tubWater.rotation.x = -Math.PI * 0.5;
  tubWater.position.y = 0.74;
  const iceFloat1 = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), matSnowCap);
  iceFloat1.scale.set(1.2, 0.4, 0.9);
  iceFloat1.position.set(-0.14, 0.76, 0.1);
  const iceFloat2 = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.09, 0)), matSnowCap);
  iceFloat2.scale.set(1.0, 0.4, 1.1);
  iceFloat2.position.set(0.18, 0.76, -0.12);
  iceTubGroup.add(tubBody, tubHoop1, tubHoop2, tubWater, iceFloat1, iceFloat2);
  group.add(iceTubGroup);

  // 东侧观战木质长椅（避让前排右方尖碑与校准台，稳落白砂平台前缘）
  const benchR = H.createWoodenBench(tracker, { scale: 1.08 });
  benchR.position.set(4.75, 0, 3.95);
  benchR.rotation.y = Math.PI - 0.12;
  group.add(benchR);

  // 2.7 「艾诺比试记录板」（交互点③地标，x: -8.8, z: -1.6，动态翻页 Canvas）
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-8.8, 0, -2.45);
  boardGroup.rotation.y = 0.22;
  group.add(boardGroup);

  const boardCanvas = createSafeCanvas(512, 384);
  if (boardCanvas) drawRecordBoardPage(boardCanvas, 0, H);
  const boardTex = boardCanvas ? registerCanvasTex(THREE, tracker, boardCanvas, { repeat: false }) : null;

  // 精雕雪瓷石础 + 胡桃木立柱 + 铜箍 + 立体倒角画框 + 优雅双坡蓝灰琉璃瓦檐（告别工地直方架，零顶匾零文字！）
  const boardPlinthGeo = createBeveledBoxGeo(0.34, 0.26, 0.34, 0.025);
  const boardPlinthCapGeo = createBeveledBoxGeo(0.26, 0.08, 0.26, 0.018);
  const boardBraceCurve = (sgn) => new THREE.CatmullRomCurve3([
    new THREE.Vector3(sgn * 1.02, 2.16, 0),
    new THREE.Vector3(sgn * 0.88, 2.34, 0),
    new THREE.Vector3(sgn * 0.68, 2.46, 0),
  ]);
  [-1.08, 1.08].forEach((px) => {
    const sgn = Math.sign(px);
    const plinth = new THREE.Mesh(boardPlinthGeo, matCarvedMarble);
    plinth.position.set(px, 0.13, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const pCap = new THREE.Mesh(boardPlinthCapGeo, matCarvedLimestone);
    pCap.position.set(px, 0.29, 0);
    const leg = new THREE.Mesh(createBeveledBoxGeo(0.15, 2.30, 0.15, 0.018), matDarkWood);
    leg.position.set(px, 1.44, 0);
    leg.castShadow = true;
    const collarLo = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.04, 0.19)), matBrass);
    collarLo.position.set(px, 0.35, 0);
    const collarHi = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.04, 0.19)), matBrass);
    collarHi.position.set(px, 2.42, 0);
    const brace = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(boardBraceCurve(sgn), 10, 0.022, 6, false)), matBrass);
    boardGroup.add(plinth, pCap, leg, collarLo, collarHi, brace);
  });
  const boardBack = new THREE.Mesh(createBeveledBoxGeo(2.14, 1.58, 0.12, 0.02), matDarkWood);
  boardBack.position.set(0, 1.58, 0);
  boardBack.castShadow = true;
  // 四周边框鎏金镶条与四角雕花铜铆钉
  const frameTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 0.045, 0.045)), matBrass);
  frameTop.position.set(0, 2.34, 0.058);
  const frameBot = frameTop.clone();
  frameBot.position.y = 0.82;
  const frameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 1.54, 0.045)), matBrass);
  frameL.position.set(-1.02, 1.58, 0.058);
  const frameR = frameL.clone();
  frameR.position.x = 1.02;
  boardGroup.add(frameTop, frameBot, frameL, frameR);
  [[-1.02, 2.34], [1.02, 2.34], [-1.02, 0.82], [1.02, 0.82]].forEach(([rx, ry]) => {
    const stud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.038, 0)), matBrass);
    stud.position.set(rx, ry, 0.075);
    boardGroup.add(stud);
  });

  const boardFace = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.96, 1.44)),
    tracker.mat(new THREE.MeshStandardMaterial({
      ...(boardTex ? { map: boardTex } : { color: 0xf0e5c8 }),
      roughness: 0.56,
      emissive: new THREE.Color(0xfff5d6),
      emissiveIntensity: 0.08,
    }))
  );
  boardFace.position.set(0, 1.58, 0.074);

  // 优雅双坡哥特琉璃瓦小檐 + 香槟金脊梁与三枚雕花脊尖（彻底告别平板顶！）
  const roofFront = new THREE.Mesh(createBeveledBoxGeo(2.68, 0.09, 0.58, 0.018), matSlate);
  roofFront.position.set(0, 2.66, 0.25);
  roofFront.rotation.x = 0.34;
  roofFront.castShadow = true;
  const roofBack = new THREE.Mesh(createBeveledBoxGeo(2.68, 0.09, 0.58, 0.018), matSlate);
  roofBack.position.set(0, 2.66, -0.25);
  roofBack.rotation.x = -0.34;
  roofBack.castShadow = true;
  const roofRidge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.046, 2.74, 10)), matBrass);
  roofRidge.rotation.z = Math.PI * 0.5;
  roofRidge.position.set(0, 2.78, 0);
  const roofSnowF = new THREE.Mesh(createBeveledBoxGeo(2.58, 0.055, 0.48, 0.016), matSnowCap);
  roofSnowF.position.set(0, 2.72, 0.24);
  roofSnowF.rotation.x = 0.34;
  const roofSnowB = new THREE.Mesh(createBeveledBoxGeo(2.58, 0.055, 0.48, 0.016), matSnowCap);
  roofSnowB.position.set(0, 2.72, -0.24);
  roofSnowB.rotation.x = -0.34;
  [-1.24, 0, 1.24].forEach((fx, fi) => {
    const fin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(fi === 1 ? 0.088 : 0.064, 0)), matBrass);
    fin.scale.set(0.85, 1.55, 0.85);
    fin.position.set(fx, fi === 1 ? 2.94 : 2.90, 0);
    boardGroup.add(fin);
  });
  // 零顶匾、零文字牌：仅保留雅致贵族展板框架 + 正面星霜徽章与抽象战绩刻度条（[E] 交互 100% 保留）
  boardGroup.add(boardBack, boardFace, roofFront, roofBack, roofRidge, roofSnowF, roofSnowB);

  // 记录板旁暖光小提灯 + 锻铁 L 形锚柱灯臂与顶棚吊杆 + 点光源（光源 3/6，彻底消除悬空并严控自发光防过曝）
  const boardLampMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffc864,
    emissiveIntensity: 0.85,
    roughness: 0.15,
  }));
  const boardLampPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.24, 0.12)), matIron);
  boardLampPlate.position.set(1.15, 2.30, 0.02);
  const boardLampArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.08, 2.36, 0.02),
    new THREE.Vector3(1.18, 2.39, 0.08),
    new THREE.Vector3(1.24, 2.40, 0.16),
    new THREE.Vector3(1.24, 2.38, 0.22),
  ]);
  const boardLampArm = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(boardLampArmCurve, 12, 0.016, 6, false)),
    matIron
  );
  const boardLampBraceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.14, 2.20, 0.04),
    new THREE.Vector3(1.20, 2.30, 0.12),
    new THREE.Vector3(1.24, 2.38, 0.19),
  ]);
  const boardLampBrace = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(boardLampBraceCurve, 8, 0.012, 6, false)),
    matIron
  );
  const boardLampHangRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.18, 6)), matIron);
  boardLampHangRod.position.set(1.24, 2.45, 0.22);
  const boardLampCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.13, 0.10, 6)), matIron);
  boardLampCap.position.set(1.24, 2.34, 0.22);
  const boardLampCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.065, 0.05, 6)), matIron);
  boardLampCup.position.set(1.24, 2.05, 0.22);
  const boardLamp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.1, 0.08, 0.24, 6)), boardLampMat);
  boardLamp.position.set(1.24, 2.18, 0.22);
  const boardLampHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffd078,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const boardLampHalo = new THREE.Sprite(boardLampHaloMat);
  boardLampHalo.position.set(1.24, 2.18, 0.24);
  boardLampHalo.scale.set(1.55, 1.55, 1);
  const boardLight = new THREE.PointLight(0xffcf78, 1.25, 8.5, 1.8);
  boardLight.position.set(0.7, 2.1, 0.9);
  boardGroup.add(
    boardLampPlate, boardLampArm, boardLampBrace, boardLampHangRod,
    boardLampCap, boardLampCup, boardLamp, boardLampHalo, boardLight
  );

  // 2.8 环弧哥特拱廊柱列（带簇柱、石栏杆女儿墙与尖拱彩窗）+ 阿斯拉哥特钟塔 + 多层阿尔卑斯远山
  const backdropGroup = new THREE.Group();
  group.add(backdropGroup);

  const frostGlassTex = worldTex?.stainedGlass?.('cathedral_violet') || null;
  const frostGlassEmissive = frostGlassTex?.userData?.emissiveMap || frostGlassTex;
  const frostGlassNormal = frostGlassTex?.userData?.normalMap || null;
  const frostGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(frostGlassTex ? { map: frostGlassTex } : { color: 0x93c5fd }),
    ...(frostGlassEmissive ? { emissiveMap: frostGlassEmissive } : {}),
    ...(frostGlassNormal ? { normalMap: frostGlassNormal, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.48,
    roughness: 0.2,
  }));

  // 2.8A 环抱式哥特拱廊柱列（12 跨弧形拱廊，每跨由哥特簇柱、倒角尖拱、四叶玫瑰窗花、石栏杆女儿墙构成）
  const arcadeBays = 12;
  const arcadeSpanRad = Math.PI * 0.62;
  const arcCenterZ = 6.2;
  const arcRadiusX = 25.4;
  const arcRadiusZ = 21.4;
  const arcadePierPts = [];
  for (let i = 0; i <= arcadeBays; i++) {
    const frac = i / arcadeBays;
    const ang = -Math.PI * 0.5 + (frac - 0.5) * arcadeSpanRad;
    arcadePierPts.push({
      x: Math.cos(ang) * arcRadiusX,
      z: arcCenterZ + Math.sin(ang) * arcRadiusZ,
      ang,
    });
  }

  // 共享哥特簇柱（核心八角石柱 + 4 根附壁细柱 + 柱础 + 腰箍 + 柱头 + 顶帽小尖塔）
  const clusterCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.32, 4.9, 8));
  const clusterShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.088, 0.095, 4.8, 8));
  const clusterPlinthGeo = createBeveledBoxGeo(1.06, 0.52, 1.06, 0.045);
  const clusterBandGeo = tracker.geo(new THREE.TorusGeometry(0.36, 0.048, 6, 16));
  const clusterCapGeo = tracker.geo(new THREE.CylinderGeometry(0.54, 0.30, 0.42, 8));
  const clusterAbacusGeo = createBeveledBoxGeo(1.12, 0.20, 1.12, 0.035);
  const pinnacleGeo = createCurvedGothicSpireGeo(0.24, 1.25, 8);
  const spandrelRingGeo = tracker.geo(new THREE.TorusGeometry(0.34, 0.045, 6, 16));

  arcadePierPts.forEach((pt, idx) => {
    const pg = new THREE.Group();
    pg.position.set(pt.x, 0, pt.z);
    pg.rotation.y = -(pt.ang + Math.PI * 0.5);

    const pl = new THREE.Mesh(clusterPlinthGeo, matCarvedLimestone);
    pl.position.y = 0.26;
    const core = new THREE.Mesh(clusterCoreGeo, matCarvedMarble);
    core.position.y = 2.95;
    core.castShadow = true;
    const bandMid = new THREE.Mesh(clusterBandGeo, matCarvedMarble);
    bandMid.rotation.x = Math.PI * 0.5;
    bandMid.position.y = 2.85;
    const cap = new THREE.Mesh(clusterCapGeo, matCarvedMarble);
    cap.position.y = 5.42;
    const ab = new THREE.Mesh(clusterAbacusGeo, matCarvedMarble);
    ab.position.y = 5.72;
    pg.add(pl, core, bandMid, cap, ab);

    // 4 根哥特附壁簇柱（engaged colonnettes）
    for (let s = 0; s < 4; s++) {
      const sa = (s / 4) * Math.PI * 2;
      const col = new THREE.Mesh(clusterShaftGeo, matCarvedMarble);
      col.position.set(Math.cos(sa) * 0.31, 2.92, Math.sin(sa) * 0.31);
      pg.add(col);
    }

    // 柱顶哥特雕花小尖塔（隔跨加高配黄铜小旗杆，拉出壮丽天际线韵律）
    const pinBase = new THREE.Mesh(createBeveledBoxGeo(0.54, 1.15, 0.54, 0.035), matCarvedMarble);
    pinBase.position.y = 6.38;
    const pinSpire = new THREE.Mesh(pinnacleGeo, matCarvedMarble);
    pinSpire.position.y = 6.96;
    pg.add(pinBase, pinSpire);

    if (idx % 3 === 0) {
      const miniPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.045, 2.2, 6)), matIron);
      miniPole.position.y = 8.95;
      const miniSpear = new THREE.Mesh(flagSpearGeo, matBrass);
      miniSpear.position.y = 10.05;
      miniSpear.scale.setScalar(0.62);
      pg.add(miniPole, miniSpear);
    }
    backdropGroup.add(pg);
  });

  // 连接相邻两根簇柱之间的倒角哥特尖拱、彩窗、背墙与上层石栏杆女儿墙
  for (let i = 0; i < arcadeBays; i++) {
    const pA = arcadePierPts[i];
    const pB = arcadePierPts[i + 1];
    const mx = (pA.x + pB.x) * 0.5;
    const mz = (pA.z + pB.z) * 0.5;
    const span = Math.hypot(pB.x - pA.x, pB.z - pA.z);
    const yaw = -Math.atan2(pB.z - pA.z, pB.x - pA.x);

    const bayG = new THREE.Group();
    bayG.position.set(mx, 0, mz);
    bayG.rotation.y = yaw;
    backdropGroup.add(bayG);

    // 底层厚重石砌墙裙 + 倒角哥特尖拱石框 + 完整雪瓷拱肩背墙
    const archInnerSpan = Math.max(1.8, span - 0.82);
    const dado = new THREE.Mesh(createBeveledBoxGeo(span, 1.15, 0.72, 0.04), matCurbStone);
    dado.position.set(0, 0.58, -0.18);
    const backWallSeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span + 0.14, 4.78, 0.40)), matCarvedMarble);
    backWallSeg.position.set(0, 3.48, -0.44);
    const archGeo = createGothicPointedArchGeo(archInnerSpan, 3.75, 5.45, 0.42, 0.68);
    const archMesh = new THREE.Mesh(archGeo, matCarvedMarble);
    archMesh.position.set(0, 0.15, 0.08);
    bayG.add(dado, backWallSeg, archMesh);

    // 真哥特尖拱彩绘玻璃窗（精准契合内拱曲线，零暗角溢出雪瓷拱肩）+ 精雕石窗棂与四叶圆玫瑰花饰
    const archWinGeo = createGothicPointedWindowGeo(archInnerSpan, 3.75, 5.45, 0.42, 1.00);
    const archWin = new THREE.Mesh(archWinGeo, frostGlassMat);
    archWin.position.set(0, 0.15, -0.14);

    const mullionV = new THREE.Mesh(createBeveledBoxGeo(0.11, 3.25, 0.14, 0.018), matCarvedMarble);
    mullionV.position.set(0, 2.76, -0.06);
    const transomH = new THREE.Mesh(createBeveledBoxGeo(archInnerSpan + 0.04, 0.11, 0.14, 0.018), matCarvedMarble);
    transomH.position.set(0, 2.86, -0.06);
    const lancetW = archInnerSpan * 0.24;
    const traceryL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(lancetW, 0.045, 6, 16, Math.PI)), matCarvedMarble);
    traceryL.position.set(-lancetW, 3.72, -0.05);
    const traceryR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(lancetW, 0.045, 6, 16, Math.PI)), matCarvedMarble);
    traceryR.position.set(lancetW, 3.72, -0.05);
    const oculus = new THREE.Mesh(spandrelRingGeo, matCarvedMarble);
    oculus.scale.setScalar(0.84);
    oculus.position.set(0, 4.38, -0.04);
    bayG.add(archWin, mullionV, transomH, traceryL, traceryR, oculus);

    // 拱廊顶部挑出雕花檐口 + 上层古典石栏杆女儿墙 + 覆雪压顶
    const cornice = new THREE.Mesh(createBeveledBoxGeo(span + 0.24, 0.26, 1.08, 0.04), matCarvedMarble);
    cornice.position.set(0, 5.86, 0.0);
    const parapetBase = new THREE.Mesh(createBeveledBoxGeo(span - 0.4, 0.12, 0.28, 0.02), matCarvedMarble);
    parapetBase.position.set(0, 6.06, 0.32);
    const parapetHand = new THREE.Mesh(createBeveledBoxGeo(span - 0.25, 0.14, 0.34, 0.028), matCarvedMarble);
    parapetHand.position.set(0, 6.92, 0.32);
    const snowEdge = new THREE.Mesh(createBeveledBoxGeo(span + 0.18, 0.10, 0.96, 0.02), matSnowCap);
    snowEdge.position.set(0, 6.02, -0.05);
    bayG.add(cornice, parapetBase, parapetHand, snowEdge);

    // 上层石栏杆瓶式石柱（合批入全局 balusterInstancedMesh）
    const uCount = 6;
    for (let u = 0; u < uCount; u++) {
      const ux = -(span - 1.1) * 0.45 + (u / (uCount - 1)) * ((span - 1.1) * 0.90);
      pushBalusterWorld(bayG, ux, 6.10, 0.32);
    }
  }

  // 合批渲染全部古典石砌看台与哥特拱廊的瓶式石栏杆（单个 InstancedMesh，零额外 DrawCall！）
  if (balusterMatrices.length > 0) {
    const balusterInst = new THREE.InstancedMesh(balusterGeo, matCarvedMarble, balusterMatrices.length);
    for (let i = 0; i < balusterMatrices.length; i++) {
      balusterInst.setMatrixAt(i, balusterMatrices[i]);
    }
    balusterInst.instanceMatrix.needsUpdate = true;
    balusterInst.castShadow = true;
    balusterInst.receiveShadow = true;
    group.add(balusterInst);
  }

  // 2.8B 远景巍峨阿斯拉哥特钟塔（精准校准天际线高度与位置，令发光钟盘、钟楼角塔与八棱尖顶完整入画！）
  const clockTower = new THREE.Group();
  clockTower.position.set(-7.4, 0, -29.5);
  backdropGroup.add(clockTower);

  const towerBody = new THREE.Mesh(createBeveledBoxGeo(4.4, 11.2, 4.4, 0.07), matPorcelainStone);
  towerBody.position.y = 5.6;
  const towerMidCornice = new THREE.Mesh(createBeveledBoxGeo(5.0, 0.40, 5.0, 0.05), matCarvedMarble);
  towerMidCornice.position.y = 7.75;
  const towerCornice = new THREE.Mesh(createBeveledBoxGeo(5.1, 0.46, 5.1, 0.05), matCarvedMarble);
  towerCornice.position.y = 11.2;
  const towerUpper = new THREE.Mesh(createBeveledBoxGeo(3.6, 2.8, 3.6, 0.05), matPorcelainStone);
  towerUpper.position.y = 12.6;
  const towerBelfryCap = new THREE.Mesh(createBeveledBoxGeo(4.2, 0.42, 4.2, 0.045), matCarvedMarble);
  towerBelfryCap.position.y = 14.05;
  const towerSpire = new THREE.Mesh(createCurvedGothicSpireGeo(2.35, 7.6, 8), matSlate);
  towerSpire.position.y = 14.20;
  const towerFinial = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.08, 1.9, 8)), matBrass);
  towerFinial.position.y = 22.45;
  clockTower.add(towerBody, towerMidCornice, towerCornice, towerUpper, towerBelfryCap, towerSpire, towerFinial);

  // 钟塔四隅哥特角塔尖顶
  [[-1.85, -1.85], [1.85, -1.85], [-1.85, 1.85], [1.85, 1.85]].forEach(([tx, tz]) => {
    const turret = new THREE.Mesh(createBeveledBoxGeo(0.64, 1.95, 0.64, 0.035), matCarvedMarble);
    turret.position.set(tx, 14.9, tz);
    const tSpire = new THREE.Mesh(createCurvedGothicSpireGeo(0.38, 1.75, 8), matSlate);
    tSpire.position.set(tx, 15.85, tz);
    clockTower.add(turret, tSpire);
  });

  const clockTex = worldTex?.clockFace?.() || null;
  const clockMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(clockTex ? { map: clockTex, emissiveMap: clockTex } : { color: 0xfef3c7 }),
    emissive: new THREE.Color(0xffe7b8),
    emissiveIntensity: 0.52,
    roughness: 0.28,
  }));
  const clockDial = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.36, 32)), clockMat);
  clockDial.position.set(0, 9.48, 2.24);
  const clockRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.40, 0.12, 10, 32)), matBrass);
  clockRim.position.set(0, 9.48, 2.26);
  const handHour = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.76, 0.05)), matIron);
  handHour.geometry.translate(0, 0.30, 0);
  handHour.position.set(0, 9.48, 2.32);
  const handMin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 1.08, 0.05)), matIron);
  handMin.geometry.translate(0, 0.46, 0);
  handMin.position.set(0, 9.48, 2.35);
  clockTower.add(clockDial, clockRim, handHour, handMin);

  // 远景右侧教学殿堂辅塔（与钟塔呼应平衡天际线构图）
  const eastTower = new THREE.Group();
  eastTower.position.set(14.8, 0, -29.0);
  const eBody = new THREE.Mesh(createBeveledBoxGeo(5.6, 9.6, 4.4, 0.07), matPorcelainStone);
  eBody.position.y = 4.8;
  const eCornice = new THREE.Mesh(createBeveledBoxGeo(6.15, 0.42, 4.95, 0.05), matCarvedMarble);
  eCornice.position.y = 9.65;
  const eRoof = new THREE.Mesh(createCurvedGothicSpireGeo(3.45, 5.6, 8), matSlate);
  eRoof.position.y = 9.8;
  const eLantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.46, 0.56, 1.35, 8)), matCarvedMarble);
  eLantern.position.y = 15.25;
  eastTower.add(eBody, eCornice, eRoof, eLantern);
  backdropGroup.add(eastTower);

  // 2.8C 远景双层平滑阿尔卑斯雪岭远山（高精 FBM 冰川山脊与雪线过渡，零圆锥低模山！）
  const nearAlpineMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  }));
  const farAlpineMat = tracker.mat(new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02,
  }));
  const nearAlpine = new THREE.Mesh(
    createAlpineMountainRange(136, 22, 16.5, 1.35, 0x5c7394, 0xdbeafe),
    nearAlpineMat
  );
  nearAlpine.position.set(0, -0.4, -39.0);
  const farAlpine = new THREE.Mesh(
    createAlpineMountainRange(176, 30, 29.0, 4.15, 0x7490b8, 0xf1f7ff),
    farAlpineMat
  );
  farAlpine.position.set(0, -0.5, -54.0);
  backdropGroup.add(nearAlpine, farAlpine);

  // 2.9 阿斯拉学院多层次秋林天际线（银白白桦 birch/birchGold/birchGreen + 冰紫树 iceViolet + 绯红枫 mapleRed + 雪松 snowPine）
  // 全部后排林木严格退至 z <= -21.6（距拱廊背墙 >= 5.5m 零枝穿窗），侧翼严格位于 |x| >= 22.4（零碰看台/方尖柱/拱廊/拱门！）
  const trees = [];
  const treeSpecs = [
    // 后排弧形林带天际线（左雪松锚边 -> 绯红枫 -> 金桦 -> 冰紫树烘托钟塔 -> 中央绯红枫点睛 -> 银白桦 -> 雪松 -> 冰紫树 -> 青桦）
    { style: 'snowPine',   x: -24.5, z: -21.8, scale: 1.48, seed: 11 },
    { style: 'mapleRed',   x: -21.8, z: -24.2, scale: 1.24, seed: 83 },
    { style: 'birchGold',  x: -18.6, z: -22.4, scale: 1.34, seed: 17 },
    { style: 'iceViolet',  x: -13.2, z: -23.6, scale: 1.38, seed: 23 },
    { style: 'mapleRed',   x: -1.8,  z: -24.2, scale: 1.34, seed: 31 },
    { style: 'birch',      x: 5.2,   z: -23.2, scale: 1.38, seed: 37 },
    { style: 'snowPine',   x: 12.6,  z: -22.8, scale: 1.48, seed: 43 },
    { style: 'iceViolet',  x: 16.8,  z: -23.8, scale: 1.30, seed: 89 },
    { style: 'birchGreen', x: 20.4,  z: -21.6, scale: 1.36, seed: 51 },
    // 东西外翼过渡林景（东纪念林拱门外绯红枫 + 银白金桦；西宿舍拱门外银白桦 + 冰紫树，严守 |x| >= 22.4 净空）
    { style: 'mapleRed',   x: 22.8,  z: -1.8,  scale: 1.22, seed: 59 },
    { style: 'birchGold',  x: 22.4,  z: 3.6,   scale: 1.24, seed: 67 },
    { style: 'birch',      x: -23.2, z: -2.6,  scale: 1.26, seed: 97 },
    { style: 'iceViolet',  x: -22.6, z: 3.8,   scale: 1.22, seed: 73 },
  ];
  treeSpecs.forEach((ts) => {
    const t = H.createStylizedTree(tracker, { style: ts.style, scale: ts.scale, seed: ts.seed });
    t.group.position.set(ts.x, 0, ts.z);
    group.add(t.group);
    trees.push(t);
  });

  // 2.10 欧式铁艺风灯、欧式雕花雪瓷铁艺学院座灯（彻底替代日式石灯笼！）与前景微景深点缀
  const lamps = [];
  const lampSpecs = [
    { x: -14.8, z: 4.6, height: 4.1, doubleHead: true, withLight: true, color: 0xffcf7d },  // 光源 4/6
    { x: 14.8, z: 4.6, height: 4.1, doubleHead: true, withLight: true, color: 0xffcf7d },   // 光源 5/6
    { x: -15.6, z: -3.95, height: 3.25, doubleHead: false, withLight: false, color: 0x93c5fd },
    { x: 15.6, z: -3.95, height: 3.25, doubleHead: false, withLight: false, color: 0x93c5fd },
  ];
  lampSpecs.forEach((ls) => {
    const l = H.createWroughtIronLamp(tracker, {
      height: ls.height || 4.1,
      doubleHead: ls.doubleHead,
      color: ls.color,
      withLight: ls.withLight,
    });
    const glowMats = [];
    if (l.group && typeof l.group.traverse === 'function') {
      l.group.traverse((obj) => {
        if (!obj || !obj.isMesh || !obj.material) return;
        const mList = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (let mi = 0; mi < mList.length; mi++) {
          const mat = mList[mi];
          if (mat && typeof mat.emissiveIntensity === 'number' && mat.emissiveIntensity > 0 && !glowMats.includes(mat)) {
            mat.emissiveIntensity = Math.min(1.15, mat.emissiveIntensity);
            glowMats.push(mat);
          }
        }
      });
    }
    l._glowMats = glowMats;
    l.group.position.set(ls.x, 0, ls.z);
    group.add(l.group);
    lamps.push(l);
  });

  // 欧式雪瓷石座 + 六棱锻铁磨砂玻笼学院座灯（100% 西幻学院风，告别和风石灯笼！）
  const euLanternPedGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.32, 0.00),
    new THREE.Vector2(0.30, 0.14),
    new THREE.Vector2(0.22, 0.24),
    new THREE.Vector2(0.18, 0.76),
    new THREE.Vector2(0.26, 0.90),
    new THREE.Vector2(0.28, 0.98),
  ], 8));
  const euLanternCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.27, 0.00),
    new THREE.Vector2(0.20, 0.12),
    new THREE.Vector2(0.08, 0.28),
    new THREE.Vector2(0.015, 0.40),
  ], 6));
  const euLanternRibGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.44, 6));
  const euLanternGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.14, 0.40, 6));

  function buildEuropeanAcademyLantern(colorHex, idx) {
    const lg = new THREE.Group();
    const ped = new THREE.Mesh(euLanternPedGeo, matCarvedMarble);
    ped.rotation.y = Math.PI / 8;
    ped.castShadow = true;
    ped.receiveShadow = true;
    const blueCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.195, 0.195, 0.09, 8)), matMonolithBlue);
    blueCollar.rotation.y = Math.PI / 8;
    blueCollar.position.y = 0.56;
    const goldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.018, 8, 16)), matBrass);
    goldRing.rotation.x = Math.PI * 0.5;
    goldRing.position.y = 0.98;

    const baseCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.21, 0.08, 6)), matIron);
    baseCup.position.y = 1.03;

    const glowCol = new THREE.Color(colorHex);
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      emissive: glowCol,
      emissiveIntensity: 0.88,
      roughness: 0.16,
      metalness: 0.05,
      transparent: true,
      opacity: 0.86,
    }));
    const glass = new THREE.Mesh(euLanternGlassGeo, glassMat);
    glass.position.y = 1.26;

    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(euLanternRibGeo, matIron);
      rib.position.set(Math.sin(a) * 0.175, 1.26, Math.cos(a) * 0.175);
      lg.add(rib);
    }

    const hood = new THREE.Mesh(euLanternCapGeo, matIron);
    hood.position.y = 1.46;
    const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 6)), matBrass);
    finial.position.y = 1.88;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: colorHex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 1.28;
    halo.scale.set(1.55, 1.55, 1);

    lg.add(ped, blueCollar, goldRing, baseCup, glass, hood, finial, halo);
    return {
      group: lg,
      update(elapsed, env = {}) {
        const nightF = env.nightFactor || 0;
        const duskF = env.duskFactor || 0;
        const flash = env.lightningFlash || 0;
        const breath = 0.88 + 0.12 * Math.sin(elapsed * 2.3 + idx * 1.4);
        const lv = (0.48 + duskF * 0.55 + nightF * 0.95) * breath + flash * 0.6;
        glassMat.emissiveIntensity = Math.min(1.30, lv * 0.62);
        haloMat.opacity = Math.min(0.45, (0.16 + duskF * 0.16 + nightF * 0.24) * breath);
      },
    };
  }

  const stoneLanterns = [];
  const lanternCoords = [
    [-3.85, -7.25, 0x93c5fd], [3.85, -7.25, 0x93c5fd],
    [16.6, -1.85, 0xffd27d],  [16.6, 2.25, 0xffd27d],
  ];
  lanternCoords.forEach(([lx, lz, lcol], idx) => {
    const sl = buildEuropeanAcademyLantern(lcol, idx);
    sl.group.position.set(lx, 0, lz);
    group.add(sl.group);
    stoneLanterns.push(sl);
  });

  // 前景界沿规范石栏柱头（倒角方石柱础 + 八角凹槽柱身 + 皇家蓝与香槟金细线收口 + 古典石雕顶冠，告别孤立光秃圆柱与白雪帽）
  const fgPierPlinthGeo = createBeveledBoxGeo(0.70, 0.22, 0.70, 0.032);
  const fgPierCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.34, 0.11, 8));
  const fgPierShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.225, 0.245, 0.48, 8));
  const fgPierFluteGeo = tracker.geo(new THREE.BoxGeometry(0.068, 0.40, 0.042));
  const fgPierBlueBandGeo = tracker.geo(new THREE.CylinderGeometry(0.236, 0.236, 0.056, 8));
  const fgPierGoldLoGeo = tracker.geo(new THREE.TorusGeometry(0.268, 0.014, 8, 24));
  const fgPierGoldHiGeo = tracker.geo(new THREE.TorusGeometry(0.252, 0.014, 8, 24));
  const fgPierCapGeo = createBeveledBoxGeo(0.60, 0.11, 0.60, 0.026);

  const fgBollards = [-11.5, -7.2, 7.2, 11.5];
  fgBollards.forEach((bx, idx) => {
    const pg = new THREE.Group();
    pg.name = `foreground_balustrade_pier_${idx}`;
    pg.position.set(bx, 0, 5.05);

    const plinth = new THREE.Mesh(fgPierPlinthGeo, matCarvedLimestone);
    plinth.position.y = 0.11;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const collar = new THREE.Mesh(fgPierCollarGeo, matCarvedMarble);
    collar.rotation.y = Math.PI / 8;
    collar.position.y = 0.275;
    collar.castShadow = true;
    collar.receiveShadow = true;

    const shaft = new THREE.Mesh(fgPierShaftGeo, matCarvedMarble);
    shaft.rotation.y = Math.PI / 8;
    shaft.position.y = 0.56;
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    for (let f = 0; f < 4; f++) {
      const fa = (f / 4) * Math.PI * 2;
      const flute = new THREE.Mesh(fgPierFluteGeo, matCarvedLimestone);
      flute.position.set(Math.cos(fa) * 0.215, 0.56, Math.sin(fa) * 0.215);
      flute.rotation.y = -fa + Math.PI * 0.5;
      flute.castShadow = true;
      flute.receiveShadow = true;
      pg.add(flute);
    }

    const blueBand = new THREE.Mesh(fgPierBlueBandGeo, matMonolithBlue);
    blueBand.rotation.y = Math.PI / 8;
    blueBand.position.y = 0.56;

    const goldLo = new THREE.Mesh(fgPierGoldLoGeo, matBrass);
    goldLo.rotation.x = Math.PI * 0.5;
    goldLo.position.y = 0.335;

    const goldHi = new THREE.Mesh(fgPierGoldHiGeo, matBrass);
    goldHi.rotation.x = Math.PI * 0.5;
    goldHi.position.y = 0.785;

    const cap = new THREE.Mesh(fgPierCapGeo, matCarvedMarble);
    cap.position.y = 0.855;
    cap.castShadow = true;
    cap.receiveShadow = true;

    const finial = new THREE.Mesh(stoneFinialGeo, matCarvedMarble);
    finial.scale.setScalar(0.56);
    finial.position.y = 0.905;
    finial.castShadow = true;
    finial.receiveShadow = true;

    pg.add(plinth, collar, shaft, blueBand, goldLo, goldHi, cap, finial);
    group.add(pg);

    if (idx === 0 || idx === 3) {
      const miniIce = H.createCrystalCluster(tracker, { scale: 0.42, color: 0xbae6fd, emissive: 0x0284c7 });
      miniIce.group.position.set(bx + (idx === 0 ? -0.62 : 0.62), 0, 5.28);
      group.add(miniIce.group);
    }
  });

  // ==========================================================================
  // 阶段 3【高质量化】：飘浮冰晶星尘粒子 & 霜阵动态脉冲点光源
  // ==========================================================================
  const dustCount = 140;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount);
  const dustRng = makeRng(71239);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (dustRng() - 0.5) * 34;
    dustPos[i * 3 + 1] = 0.4 + dustRng() * 7.5;
    dustPos[i * 3 + 2] = -9.0 + dustRng() * 14.5;
    dustSeed[i] = dustRng() * Math.PI * 2;
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xbae6fd,
    size: 0.24,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // 中央动态霜阵演出点光源（光源 6/6，平时休眠微弱，冰上切磋时骤然亮起）
  const arenaFxLight = new THREE.PointLight(0x7dd3fc, 0.4, 16, 1.6);
  arenaFxLight.position.set(0, 2.2, -0.5);
  group.add(arenaFxLight);

  // ==========================================================================
  // 阶段 4【创意化】：三击冰上切磋组件 + 冰棱斩光束 + 3D 冰屑粒子爆炸系统 + 4 大微交互
  // ==========================================================================

  // 4.1 3 座可破土升起并被击碎的切面「霜晶冰靶」
  const iceTargetCoords = [
    { x: -3.5, z: -1.5, name: '左翼霜晶靶' },
    { x: 0.0, z: -0.35, name: '中枢霜晶靶' },
    { x: 3.5, z: -1.5, name: '右翼霜晶靶' },
  ];
  const iceTargetMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbef2ff,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  }));
  const iceRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const iceGlowSpriteMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  const iceTargets = iceTargetCoords.map((tc, idx) => {
    const tg = new THREE.Group();
    tg.position.set(tc.x, -2.2, tc.z);
    tg.visible = false;

    const baseIce = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.68, 0.42, 6)), iceTargetMat);
    baseIce.position.y = 0.21;
    const bodyPrism = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.56, 1.75, 6)), iceTargetMat);
    bodyPrism.position.y = 1.08;
    const crownGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.42, 0)), iceTargetMat);
    crownGem.scale.set(0.9, 1.35, 0.9);
    crownGem.position.y = 2.05;
    const haloRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.46, 0.56, 20)), iceRingMat);
    haloRing.position.set(0, 1.35, 0.42);
    const glowSp = new THREE.Sprite(iceGlowSpriteMat);
    glowSp.position.y = 1.4;
    glowSp.scale.set(2.2, 2.2, 1);

    tg.add(baseIce, bodyPrism, crownGem, haloRing, glowSp);
    group.add(tg);
    return {
      group: tg,
      crownGem,
      haloRing,
      x: tc.x,
      z: tc.z,
      name: tc.name,
      idx,
      alive: false,
      rise: 0,
    };
  });

  // 4.2 银蓝冰棱斩光束 + 命中扩张冲击环
  const lanceMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdff6ff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const iceLanceMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.16, 1.0, 8)), lanceMat);
  iceLanceMesh.visible = false;
  group.add(iceLanceMesh);

  const shockRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const shockRingMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.65, 1.0, 28)), shockRingMat);
  shockRingMesh.rotation.x = -Math.PI * 0.5;
  shockRingMesh.visible = false;
  group.add(shockRingMesh);

  // 4.3 高效 InstancedMesh 3D 冰屑爆炸粒子池（126 枚多面体冰屑，支持连续三击叠加爆发！）
  const SHARD_MAX = 126;
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  const shardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.75,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  }));
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_MAX);
  shardInst.frustumCulled = false;
  const shardDummy = new THREE.Object3D();
  const shardColor = new THREE.Color();
  const shards = [];
  for (let i = 0; i < SHARD_MAX; i++) {
    shards.push({
      active: false,
      x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      vrx: 0, vry: 0, vrz: 0,
      scale: 0,
      life: 0,
      maxLife: 1.4,
    });
    shardDummy.position.set(0, -10, 0);
    shardDummy.scale.setScalar(0.001);
    shardDummy.updateMatrix();
    shardInst.setMatrixAt(i, shardDummy.matrix);
    shardColor.setHex(i % 3 === 0 ? 0xe0f7ff : i % 3 === 1 ? 0x7dd3fc : 0xbae6fd);
    shardInst.setColorAt(i, shardColor);
  }
  shardInst.instanceMatrix.needsUpdate = true;
  if (shardInst.instanceColor) shardInst.instanceColor.needsUpdate = true;
  group.add(shardInst);

  let shardCursor = 0;
  function spawnIceExplosion(ox, oy, oz, count = 42) {
    for (let i = 0; i < count; i++) {
      const s = shards[shardCursor];
      shardCursor = (shardCursor + 1) % SHARD_MAX;
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 5.2;
      s.active = true;
      s.x = ox + (Math.random() - 0.5) * 0.45;
      s.y = oy + (Math.random() - 0.5) * 0.75;
      s.z = oz + (Math.random() - 0.5) * 0.45;
      s.vx = Math.cos(ang) * spd;
      s.vy = 2.4 + Math.random() * 4.8;
      s.vz = Math.sin(ang) * spd;
      s.rx = Math.random() * Math.PI;
      s.ry = Math.random() * Math.PI;
      s.rz = Math.random() * Math.PI;
      s.vrx = (Math.random() - 0.5) * 11;
      s.vry = (Math.random() - 0.5) * 11;
      s.vrz = (Math.random() - 0.5) * 11;
      s.scale = 0.65 + Math.random() * 1.15;
      s.life = 0;
      s.maxLife = 1.15 + Math.random() * 0.65;
    }
  }

  // ==========================================================================
  // 交互演出状态机变量（零 setTimeout，100% 帧驱动安全可靠）
  // ==========================================================================
  let sparringStage = 0; // 0:未激活 1:三靶已升(0破) 2:(1破) 3:(2破) 4:三击全破展示态
  let frostTargetVal = 0.0;
  let frostCurrent = 0.0;
  let frostBurst = 0.0;
  let fxLightBoost = 0.0;
  let lanceAnim = { active: false, t: 0, start: new THREE.Vector3(), end: new THREE.Vector3() };
  let shockAnim = { active: false, t: 0, x: 0, z: 0 };
  let delayedChime = { pending: false, timer: 0, playFn: null };

  let windMode = 0; // 0:静止巡检 1:风轨穿梭巡航 2:疾风螺旋演练
  let leverAngleTarget = -0.52;
  let leverAngleCurrent = -0.52;
  let trailSampleAcc = 0.0;

  let recordPageIdx = 0;
  let boardLampBoost = 0.0;

  let resonanceTimer = 0.0;

  // --------------------------------------------------------------------------
  // 连通出口（严格调用 H.buildPortalsFromMeta，精准防重叠位置与收敛触发半径）
  // --------------------------------------------------------------------------
  const portalOverrides = {
    dorm: { x: -17.0, z: -1.4, spawnX: -14.8, spawnZ: -1.2, radius: 1.35, color: 0x93c5fd },
    cafeteria: { x: -17.0, z: 1.5, spawnX: -14.8, spawnZ: 1.4, radius: 1.35, color: 0xfcd34d },
    dream_duel_arena: { x: 0.0, z: -2.2, spawnX: 0.0, spawnZ: -0.6, radius: 1.30, color: 0x38bdf8 },
    memorial: { x: 17.0, z: 0.2, spawnX: 14.8, spawnZ: 0.2, radius: 1.75, color: 0x6ee7b7 },
  };
  const portalPack = H.buildPortalsFromMeta(tracker, group, meta, portalOverrides, SCENE_META.walkBounds);
  // 优化默认出生点：落于砂场前中偏左，入眼即览晶碑、霜阵、艾诺学姐与风系靶场
  portalPack.spawns.default = [-3.2, 1.65];

  // --------------------------------------------------------------------------
  // 4 个微交互热点 & 近距淡现地面导引光环（远离时 opacity=0 且隐藏悬浮八面体菱晶，洁净护砂！）
  // --------------------------------------------------------------------------
  const interMarkers = [];
  function addInterMarker(x, z, color, radius = 0.72) {
    const mk = H.createFloorMarker(tracker, { color, radius, isPortal: false });
    mk.group.position.set(x, 0, z);
    let ringMat = null;
    mk.group.traverse((child) => {
      if (!child || !child.isMesh) return;
      if (child.geometry && child.geometry.type === 'OctahedronGeometry') {
        child.visible = false;
      } else if (child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
        ringMat = child.material;
        ringMat.uniforms.uOpacity.value = 0;
      }
    });
    mk.group.visible = false;
    group.add(mk.group);
    interMarkers.push({ mk, x, z, ringMat });
    return mk;
  }

  addInterMarker(-1.8, 0.9, 0x38bdf8, 0.82);   // ① 三击冰上切磋
  addInterMarker(9.60, 2.55, 0x7fe2ff, 0.74);  // ② 风系移靶校准（对应南沿拉杆台 (9.60, 3.46)）
  addInterMarker(-8.8, -1.6, 0xfbbf24, 0.68);  // ③ 艾诺比试记录板
  addInterMarker(2.75, -1.85, 0x818cf8, 0.68); // ④ 演武晶碑·梦境共鸣

  const interactables = [
    {
      id: 'frost_sparring',
      label: '三击冰上切磋·动态霜阵展开',
      prompt: '按 [E] 激活六芒星霜阵 / 施展三击碎冰切磋',
      x: -1.8,
      z: 0.9,
      radius: 1.55,
      onInteract(api) {
        if (sparringStage === 0 || sparringStage === 4) {
          // 启动或重新凝结霜阵 + 升起三座霜晶冰靶
          sparringStage = 1;
          frostTargetVal = 1.0;
          frostBurst = 0.35;
          fxLightBoost = 2.6;
          iceTargets.forEach((t) => {
            t.alive = true;
            t.rise = 0.0;
            t.group.visible = true;
            t.group.position.y = -2.2;
          });
          api.playSfx('magic');
          api.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 2.6, x: 0, y: 1.8, z: -0.6 });
          api.notify('✦ 霜阵展开！六芒星寒冰结界瞬息铺满砂场，三座霜晶冰靶破冰升起——再次按 [E] 施展冰棱三连击！', 4200);
          return;
        }

        // 第 1 / 2 / 3 击：依次发射银蓝冰棱斩击碎对应冰靶
        const hitIdx = sparringStage - 1;
        const target = iceTargets[hitIdx];
        if (target && target.alive) {
          target.alive = false;
          target.group.visible = false;

          // 发射银蓝冰棱斩光束
          const px = api.playerPos ? api.playerPos.x : -1.8;
          const pz = api.playerPos ? api.playerPos.z : 0.9;
          lanceAnim.active = true;
          lanceAnim.t = 0;
          lanceAnim.start.set(px, 1.38, pz);
          lanceAnim.end.set(target.x, 1.35, target.z);

          shockAnim.active = true;
          shockAnim.t = 0;
          shockAnim.x = target.x;
          shockAnim.z = target.z;

          spawnIceExplosion(target.x, 1.42, target.z, 42);
          fxLightBoost = 3.2;
          api.playSfx('crystal');
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 2.8, x: target.x, y: 1.5, z: target.z });

          if (sparringStage === 1) {
            sparringStage = 2;
            api.notify('【第一击 · 破左靶】银蓝冰棱精准贯穿左翼霜晶靶，碎冰飞溅！（1/3）', 3200);
          } else if (sparringStage === 2) {
            sparringStage = 3;
            api.notify('【第二击 · 裂中枢】寒芒折光疾斩中枢冰靶，霜纹激荡全场！（2/3）', 3200);
          } else {
            sparringStage = 4;
            frostBurst = 1.0;
            resonanceTimer = Math.max(resonanceTimer, 3.6);
            delayedChime.pending = true;
            delayedChime.timer = 0.24;
            delayedChime.playFn = api.playSfx;
            api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 3.6, x: 0, y: 2.6, z: -1.0 });
            api.notify('✦ 三击全破！寒冰霜阵绽放华丽雪花辉光，艾诺学姐微微颔首：「精准而优雅，希尔维亚。」（再按 [E] 可重凝冰靶）', 4800);
          }
        }
      },
    },
    {
      id: 'wind_target_calibrator',
      label: '风系移动靶魔导校准',
      prompt: '按 [E] 扳动黄铜魔导拉杆·切换风系标靶模式',
      x: 9.60,
      z: 2.55,
      radius: 1.50,
      onInteract(api) {
        windMode = (windMode + 1) % 3;
        leverAngleTarget = windMode === 0 ? -0.52 : windMode === 1 ? 0.0 : 0.56;
        modeLampMats.forEach((m, idx) => {
          m.emissiveIntensity = idx === windMode ? 1.25 : 0.22;
        });
        trainingDummies.forEach((d) => { d.spinBoost = windMode === 2 ? 6.5 : windMode === 1 ? 3.2 : 1.0; });

        if (windMode === 0) {
          api.playSfx('wood');
          api.notify('【风轨校准 · 静止巡检】黄铜齿轮缓停，五枚风系标靶回归基准悬停位，便于校核准星。', 3600);
        } else if (windMode === 1) {
          api.playSfx('wind');
          api.triggerAtmospherePulse({ color: 0x7fe2ff, intensity: 2.1, x: 9.4, y: 2.0, z: -2.0 });
          api.notify('【风轨校准 · 风轨穿梭巡航】魔导气流灌注轨道！五枚标靶拖出冰青风尾高速穿梭，靶心准星已点亮！', 4000);
        } else {
          api.playSfx('magic');
          api.triggerAtmospherePulse({ color: 0xd8b66e, intensity: 2.8, x: 9.4, y: 2.2, z: -2.2 });
          api.notify('【风轨校准 · 疾风螺旋演练】三阶高速螺旋轨迹开启！风刃呼啸，炼金训练人偶亦随狂风旋身戒备！', 4200);
        }
      },
    },
    {
      id: 'aino_record_board',
      label: '艾诺比试记录板',
      prompt: '按 [E] 翻阅艾诺比试记录板战报',
      x: -8.8,
      z: -1.6,
      radius: 1.35,
      onInteract(api) {
        recordPageIdx = (recordPageIdx + 1) % RECORD_PAGES.length;
        if (boardCanvas && boardTex) {
          drawRecordBoardPage(boardCanvas, recordPageIdx, H);
          boardTex.needsUpdate = true;
        }
        boardLampBoost = 2.4;
        api.playSfx('paper');
        api.notify(RECORD_PAGES[recordPageIdx].toast, 4400);
      },
    },
    {
      id: 'monolith_resonance',
      label: '演武晶碑·梦境共鸣',
      prompt: '按 [E] 触碰演武晶碑·激发梦境演武共鸣',
      x: 2.75,
      z: -1.85,
      radius: 1.25,
      onInteract(api) {
        resonanceTimer = 6.2;
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x60a5fa, intensity: 3.4, x: 0, y: 3.6, z: -5.2 });
        api.notify('✦ 梦境共鸣激活！八座霜晶石柱符文环疾转并喷涌冰蓝星辉光柱——步入中央晶碑前即可前往「梦境虚拟决斗场」！', 4600);
      },
    },
  ];

  // --------------------------------------------------------------------------
  // 权威 NPC 彩蛋：艾诺学姐
  // --------------------------------------------------------------------------
  const npcs = [
    {
      spriteId: 'aino',
      name: '艾诺学姐',
      x: -6.8,
      z: -1.3,
      facing: 1,
      height: 2.4,
      greeting: '希尔维亚，冰系魔力的精准度比蛮力重要得多——来试试三击震碎冰靶吧。',
    },
  ];

  // 临时向量（避免每帧分配对象）
  const _dirVec = new THREE.Vector3();
  const _midVec = new THREE.Vector3();
  const _upVec = new THREE.Vector3(0, 1, 0);
  const _flagTint = new THREE.Color();

  // ==========================================================================
  // 实时帧更新循环（全天候昼夜/五种天气 + 玩家感应 + 创意交互演出）
  // ==========================================================================
  function update(dt, elapsed, env) {
    const night = env.nightFactor || 0;
    const dusk = env.duskFactor || 0;
    const sun = env.sunFactor || 0;
    const rain = env.rainIntensity || 0;
    const wind = env.windStrength || 0.35;
    const flash = env.lightningFlash || 0;
    const px = env.playerX !== undefined ? env.playerX : 0;
    const pz = env.playerZ !== undefined ? env.playerZ : 0;

    // 1. 延迟和弦音效安全触发（用于三击全破）
    if (delayedChime.pending) {
      delayedChime.timer -= dt;
      if (delayedChime.timer <= 0) {
        delayedChime.pending = false;
        if (typeof delayedChime.playFn === 'function') delayedChime.playFn('chime');
      }
    }

    // 2. 结界霜阵 GLSL 更新 & 玩家足下坐标映射
    frostCurrent += (frostTargetVal - frostCurrent) * Math.min(1, dt * 2.15);
    frostBurst = Math.max(0, frostBurst - dt * 0.55);
    resonanceTimer = Math.max(0, resonanceTimer - dt);
    const resNorm = Math.min(1, resonanceTimer / 3.0);

    frostArenaMat.uniforms.uTime.value = elapsed;
    frostArenaMat.uniforms.uFrostProgress.value = frostCurrent;
    frostArenaMat.uniforms.uFrostBurst.value = frostBurst;
    frostArenaMat.uniforms.uNight.value = night;
    frostArenaMat.uniforms.uDusk.value = dusk;
    frostArenaMat.uniforms.uRain.value = rain;
    frostArenaMat.uniforms.uLightning.value = flash;
    frostArenaMat.uniforms.uResonance.value = resNorm;
    // 将玩家世界坐标映射到霜阵 UV (宽 25.2, 深 9.8, 中心 (0, -0.35))
    frostArenaMat.uniforms.uPlayerUv.value.set(
      THREE.MathUtils.clamp((px / 25.2) + 0.5, -0.2, 1.2),
      THREE.MathUtils.clamp((-(pz + 0.35) / 9.8) + 0.5, -0.2, 1.2)
    );

    // 雨雪天气自动提升砂地与青石板湿面光泽（保持砖缝颗粒与湿面对比）
    sandMat.roughness = THREE.MathUtils.lerp(0.86, 0.32, Math.max(rain * 0.85, frostCurrent * 0.72));
    matCobble.roughness = THREE.MathUtils.lerp(0.82, 0.36, rain);
    matFlagstoneStep.roughness = THREE.MathUtils.lerp(0.80, 0.36, rain);

    // 3. 三击冰靶升起动画 + 冰棱斩光束 + 3D 冰屑粒子物理更新
    for (const t of iceTargets) {
      if (t.alive) {
        t.rise = Math.min(1, t.rise + dt * 2.6);
        const ease = 1 - Math.pow(1 - t.rise, 3);
        t.group.position.y = -2.2 + ease * 2.22;
        t.crownGem.rotation.y = elapsed * 1.9 + t.idx;
        t.haloRing.rotation.z = -elapsed * 2.2 + t.idx;
      }
    }

    if (lanceAnim.active) {
      lanceAnim.t += dt * 4.8;
      if (lanceAnim.t >= 1) {
        lanceAnim.active = false;
        iceLanceMesh.visible = false;
      } else {
        iceLanceMesh.visible = true;
        _dirVec.subVectors(lanceAnim.end, lanceAnim.start);
        const len = Math.max(0.1, _dirVec.length());
        _midVec.addVectors(lanceAnim.start, lanceAnim.end).multiplyScalar(0.5);
        iceLanceMesh.position.copy(_midVec);
        iceLanceMesh.scale.set(1.2 - lanceAnim.t * 0.7, len, 1.2 - lanceAnim.t * 0.7);
        iceLanceMesh.quaternion.setFromUnitVectors(_upVec, _dirVec.normalize());
        lanceMat.opacity = (1 - lanceAnim.t) * 0.95;
      }
    }

    if (shockAnim.active) {
      shockAnim.t += dt * 2.8;
      if (shockAnim.t >= 1) {
        shockAnim.active = false;
        shockRingMesh.visible = false;
      } else {
        shockRingMesh.visible = true;
        shockRingMesh.position.set(shockAnim.x, 0.08, shockAnim.z);
        const sc = 0.4 + shockAnim.t * 3.4;
        shockRingMesh.scale.set(sc, sc, 1);
        shockRingMat.opacity = (1 - shockAnim.t) * 0.85;
      }
    }

    let anyShardDirty = false;
    for (let i = 0; i < SHARD_MAX; i++) {
      const s = shards[i];
      if (!s.active) continue;
      anyShardDirty = true;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        shardDummy.position.set(0, -10, 0);
        shardDummy.scale.setScalar(0.001);
        shardDummy.updateMatrix();
        shardInst.setMatrixAt(i, shardDummy.matrix);
        continue;
      }
      s.vy -= 11.8 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      // 落至冰面轻弹
      if (s.y < 0.09) {
        s.y = 0.09;
        s.vy = Math.abs(s.vy) * 0.42;
        s.vx *= 0.76;
        s.vz *= 0.76;
      }
      s.rx += s.vrx * dt;
      s.ry += s.vry * dt;
      s.rz += s.vrz * dt;
      const fade = 1 - Math.pow(s.life / s.maxLife, 1.8);
      shardDummy.position.set(s.x, s.y, s.z);
      shardDummy.rotation.set(s.rx, s.ry, s.rz);
      shardDummy.scale.setScalar(Math.max(0.01, s.scale * fade));
      shardDummy.updateMatrix();
      shardInst.setMatrixAt(i, shardDummy.matrix);
    }
    if (anyShardDirty) shardInst.instanceMatrix.needsUpdate = true;

    fxLightBoost = Math.max(0, fxLightBoost - dt * 1.9);
    arenaFxLight.intensity = 0.25 + frostCurrent * (1.25 + night * 0.8) + fxLightBoost + frostBurst * 2.5;

    // 4. 八方雕花魔导结界方尖碑 + 悬浮符文环 + GLSL 星辉光柱
    const pillarSpeed = 1.0 + resNorm * 4.8 + frostBurst * 3.5;
    obeliskRuneLineMat.opacity = Math.min(1.0, 0.42 + night * 0.34 + resNorm * 0.48 + frostBurst * 0.38);
    for (const p of frostPillars) {
      p.ringOuter.rotation.y += dt * 0.75 * pillarSpeed;
      p.ringInner.rotation.z -= dt * 1.25 * pillarSpeed;
      const hover = Math.sin(elapsed * 2.1 + p.phase) * 0.14;
      p.ringOuter.position.y = p.baseY + hover;
      p.ringInner.position.y = p.baseY - hover * 0.6;
      p.crystalMat.emissiveIntensity = Math.min(1.32, 0.44 + night * 0.34 + resNorm * 0.42 + frostBurst * 0.30);
      p.haloMat.opacity = Math.min(0.62, 0.34 + night * 0.20 + resNorm * 0.22 + flash * 0.14);
      p.beamMat.uniforms.uTime.value = elapsed;
      p.beamMat.uniforms.uIntensity.value = 0.08 + night * 0.09 + resNorm * 0.56 + frostBurst * 0.42;
      p.beam.scale.set(1 + resNorm * 0.35, 0.7 + resNorm * 0.55, 1 + resNorm * 0.35);
    }

    // 5. 中央「演武晶碑」旋转悬浮与星辉体积光柱
    const monoSpeed = 1.0 + resNorm * 3.8;
    monolithFloat.position.y = 3.18 + Math.sin(elapsed * 1.65) * 0.16 + resNorm * 0.38;
    mainObelisk.rotation.y += dt * 0.42 * monoSpeed;
    monoRingOuter.rotation.z += dt * 0.55 * monoSpeed;
    monoRingOuter.rotation.y += dt * 0.32 * monoSpeed;
    monoRingInner.rotation.x -= dt * 0.78 * monoSpeed;
    monoRingInner.rotation.y -= dt * 0.46 * monoSpeed;
    subShards.forEach((sh, i) => {
      const a = elapsed * (0.65 * monoSpeed) + (i / 4) * Math.PI * 2;
      sh.position.set(Math.cos(a) * 1.42, Math.sin(elapsed * 2.2 + i) * 0.36, Math.sin(a) * 1.42);
      sh.rotation.y = -a;
    });
    monolithCrystalMat.emissiveIntensity = Math.min(1.35, 0.56 + night * 0.36 + resNorm * 0.44 + flash * 0.25);
    monolithLight.intensity = 2.4 + night * 1.6 + resNorm * 2.8 + Math.sin(elapsed * 3.0) * 0.25;
    monolithShaft.setState(
      dusk > 0.45 ? 0x93c5fd : 0x7dd3fc,
      0.16 + night * 0.14 + resNorm * 0.28 + flash * 0.15,
      elapsed
    );

    // 6. 创意亮点②：风系移动靶 + 3D 魔导风轨 + 齿轮拉杆 + 炼金木人偶
    leverAngleCurrent += (leverAngleTarget - leverAngleCurrent) * Math.min(1, dt * 8.5);
    leverPivot.rotation.x = leverAngleCurrent;
    const gearSpd = windMode === 0 ? 0.25 : windMode === 1 ? 2.4 : 6.2;
    for (const g of calGears) g.group.rotation.z += dt * gearSpd * g.ratio;

    const targetRetOpacity = windMode === 0 ? 0.0 : windMode === 1 ? 0.68 : 0.95;
    reticleMat.opacity += (targetRetOpacity - reticleMat.opacity) * Math.min(1, dt * 6.0);
    railGlowMat.opacity = (windMode === 0 ? 0.24 : windMode === 1 ? 0.56 : 0.85) + night * 0.2;
    windRangeLight.intensity = (windMode === 0 ? 0.9 : windMode === 1 ? 2.0 : 3.2) + night * 0.8;

    const speedU = windMode === 0 ? 0.0 : windMode === 1 ? 0.34 : 0.68;
    trailSampleAcc += dt;
    const shouldSampleTrail = trailSampleAcc >= 0.028;
    if (shouldSampleTrail) trailSampleAcc = 0;
    vaneRotor.rotation.y += dt * (1.2 + wind * 3.8 + windMode * 3.2);
    iceFloat1.rotation.y = elapsed * 0.4;
    iceFloat2.rotation.y = -elapsed * 0.55;

    for (const wt of windTargets) {
      if (windMode === 0) {
        wt.u += (wt.baseU - wt.u) * Math.min(1, dt * 3.8);
      } else {
        wt.u += wt.dir * speedU * dt;
        if (wt.u > 0.98) { wt.u = 0.98; wt.dir = -1; }
        if (wt.u < 0.02) { wt.u = 0.02; wt.dir = 1; }
      }
      const pos = sampleWindTrack(wt.u, windMode, elapsed);
      wt.group.position.set(pos.x, pos.y, pos.z);
      wt.discHead.rotation.y = Math.sin(elapsed * (windMode === 2 ? 4.2 : 1.4) + wt.baseU * 5) * 0.16;
      wt.reticle.rotation.z += dt * (windMode === 2 ? 5.2 : 2.1);
      const wingFlap = Math.sin(elapsed * (4.0 + windMode * 5.0) + wt.baseU * 8) * (0.10 + windMode * 0.12);
      wt.wingL.rotation.y = wingFlap;
      wt.wingR.rotation.y = -wingFlap;

      // 定频更新 6 节风尾拖影（复用 Vector3，零 GC 且全帧率长度一致）
      if (shouldSampleTrail) {
        const reused = wt.trailHistory.pop();
        reused.set(pos.x, pos.y, pos.z);
        wt.trailHistory.unshift(reused);
      }
      for (let k = 0; k < wt.trailNodes.length; k++) {
        const tn = wt.trailNodes[k];
        tn.visible = windMode > 0;
        if (tn.visible) tn.position.copy(wt.trailHistory[k]);
      }
    }

    // 炼金木人偶受风速、靶场模式与玩家接近反应
    for (const d of trainingDummies) {
      d.spinBoost = Math.max(0, d.spinBoost - dt * 1.4);
      const nearDist = Math.hypot(px - d.x, pz - d.z);
      const nearReact = nearDist < 4.0 ? (1 - nearDist / 4.0) * 2.2 : 0;
      const sway = Math.sin(elapsed * (2.2 + wind * 2.6) + d.phase) * (0.14 + wind * 0.24 + windMode * 0.16);
      d.upper.rotation.y = sway + Math.sin(elapsed * 7.5 + d.phase) * (d.spinBoost * 0.16 + nearReact * 0.22);
      d.upper.rotation.z = Math.cos(elapsed * 3.1 + d.phase) * (0.04 + windMode * 0.04);
    }

    // 7. 迎风 GPT 演武与总院纹章旗风摆与昼夜色温更新
    if (dusk > 0.45) _flagTint.setHex(0xffd2a8);
    else if (night > 0.45) _flagTint.setHex(0x9ab8e8);
    else _flagTint.setHex(0xffffff);
    const flagSwayStrength = 0.52 + (wind + windMode * 0.26) * 1.42;
    for (let fi = 0; fi < heraldicFlagHandles.length; fi++) {
      const fh = heraldicFlagHandles[fi];
      if (fh.banner && typeof fh.banner.sway === 'function') {
        fh.banner.sway(elapsed + fh.phase, flagSwayStrength);
      }
      if (fh.banner && fh.banner.clothMat && fh.banner.clothMat.color) {
        fh.banner.clothMat.color.copy(_flagTint);
      }
    }

    // 8. 艾诺比试记录板提灯脉冲 + 远景钟塔指针与彩窗昼夜亮度（严格防过曝烧白）
    boardLampBoost = Math.max(0, boardLampBoost - dt * 1.15);
    const bLvl = 0.55 + dusk * 0.65 + night * 0.95 + boardLampBoost;
    boardLampMat.emissiveIntensity = Math.min(1.15, bLvl * 0.42);
    boardLampHaloMat.opacity = Math.min(0.48, bLvl * 0.24);
    boardLight.intensity = Math.min(2.2, bLvl * 0.85);

    clockMat.emissiveIntensity = Math.min(1.25, 0.28 + dusk * 0.38 + night * 0.56 + flash * 0.30);
    frostGlassMat.emissiveIntensity = Math.min(1.20, 0.32 + sun * 0.24 + dusk * 0.34 + night * 0.48 + flash * 0.35);
    handMin.rotation.z = -elapsed * 0.08 - 0.6;
    handHour.rotation.z = -elapsed * 0.008 - 2.1;
    nearAlpineMat.color.copy(_flagTint);
    farAlpineMat.color.copy(_flagTint);

    // 9. 出口拱门徽晶、路灯、石灯笼、树木、地面引导光环、飘浮冰晶更新
    for (const gh of gateHalos) {
      const glv = 0.75 + night * 0.75 + dusk * 0.35 + Math.sin(elapsed * 2.4) * 0.15;
      gh.gemMat.emissiveIntensity = Math.min(1.30, glv * 0.72);
      gh.haloMat.opacity = Math.min(0.48, glv * 0.28);
    }
    for (const l of lamps) {
      l.update(elapsed, env);
      if (l._glowMats) {
        for (let gi = 0; gi < l._glowMats.length; gi++) {
          if (l._glowMats[gi].emissiveIntensity > 1.32) {
            l._glowMats[gi].emissiveIntensity = 1.32;
          }
        }
      }
    }
    for (const sl of stoneLanterns) sl.update(elapsed, env);
    for (const t of trees) t.update(elapsed, env);
    for (const m of portalPack.markers) m.update(elapsed);
    const hasPlayerPos = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    for (const im of interMarkers) {
      const dist = hasPlayerPos ? Math.hypot(px - im.x, pz - im.z) : 999;
      const fade = dist < 1.52 ? THREE.MathUtils.clamp((1.52 - dist) / 0.72, 0, 1) : 0;
      if (fade > 0.005) {
        im.mk.group.visible = true;
        im.mk.update(elapsed);
        if (im.ringMat) im.ringMat.uniforms.uOpacity.value *= fade * 0.78;
      } else {
        im.mk.group.visible = false;
        if (im.ringMat) im.ringMat.uniforms.uOpacity.value = 0;
      }
    }

    const posAttr = dustGeo.attributes.position;
    const windDrift = 0.35 + wind * 1.35 + windMode * 0.35;
    for (let i = 0; i < dustCount; i++) {
      let x = posAttr.getX(i) + windDrift * dt * 0.65;
      let y = posAttr.getY(i) + Math.sin(elapsed * 1.2 + dustSeed[i]) * dt * 0.28 + resNorm * dt * 0.8;
      if (x > 18) x = -18;
      if (y > 8.4) y = 0.4;
      posAttr.setXYZ(i, x, y, posAttr.getZ(i));
    }
    posAttr.needsUpdate = true;
    dustMat.opacity = Math.min(0.95, 0.38 + night * 0.32 + frostCurrent * 0.24 + resNorm * 0.25);
  }

  return {
    group,
    portals: portalPack.portals,
    spawns: portalPack.spawns,
    interactables,
    npcs,
    update,
    dispose() {
      delayedChime.pending = false;
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["training_field"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["training_field"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/training_field/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 结界演武训练场 — 远景精修层（Far Layer）
 *
 * 视觉构成（严格零模块导入语句、零新增点光源、全 Canvas 兜底与全 tracker 回收）：
 *   1. 雪峰结界全景环幕（H.createPaintedBackdropPlane · 96×33 弧形环幕）
 *      挂载 assets/world3d/backdrops/training_field_far.webp（fallbackType: 'alpine'），
 *      结合 1080p 英雄视角（height 5.2 / dist 15.6 / fov 37 / lookY 2.3）与远景仰拍精确校准
 *      position.y = 8.2 / z = -54 / curveRadius = 62，使雪峰群岭、远景钟塔与魔导结界在哥特拱廊上方壮阔露头；
 *      同时遍历 built.group 可逆隐藏 nearAlpine/farAlpine（z=-39/-54 无贴图纯色远山）与旧圆锥占位（dispose 100% 复原 prevVisible）。
 *   2. 高空双层结界魔导穹顶星环（冰青 #93c5fd × 淡金 #e5c16b）：
 *      - 主演武结界穹顶星环：缓倾 0.14 rad，360° 完整闪耀于 1080p 英雄视角上空，
 *        配程序化符文星盘环带、12 枚冰晶菱星、8 枚淡金星钻、4 道极细穹顶结界经弧与星芒微粒。
 *      - 高空雪峰苍穹星冠双环：呼应远景雪峰与学院主钟塔尖顶，贯通极细冰青天穹光丝。
 *   3. 飘逸冰青/淡金远景光雾飘带 + 双纵深体积雪晶与淡金魔力尘（H.createSunbeamDustMotes）。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化结界星盘符文环带贴图（冰青 + 淡金六角结界印，Node 无 DOM 安全降级返回 null） */
function createBarrierRuneBandTexture(THREE, tracker) {
  const w = 1024;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  // 上下双层纤细冰青/香槟金结界轨道线
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 16); ctx.lineTo(w, 16);
  ctx.moveTo(0, h - 16); ctx.lineTo(w, h - 16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(229, 193, 107, 0.62)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 24); ctx.lineTo(w, 24);
  ctx.moveTo(0, h - 24); ctx.lineTo(w, h - 24);
  ctx.stroke();

  // 72 等分魔导星盘细刻度
  for (let i = 0; i < 72; i++) {
    const x = (i / 72) * w;
    const major = i % 6 === 0;
    const mid = i % 3 === 0;
    const tickH = major ? 16 : mid ? 10 : 5;
    ctx.strokeStyle = major
      ? 'rgba(254, 243, 199, 0.88)'
      : 'rgba(147, 197, 253, 0.64)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, 16); ctx.lineTo(x, 16 + tickH);
    ctx.moveTo(x, h - 16); ctx.lineTo(x, h - 16 - tickH);
    ctx.stroke();
  }

  // 12 组阿斯拉演武结界六角菱星徽记
  const segCount = 12;
  const segW = w / segCount;
  const cy = h * 0.5;
  for (let i = 0; i < segCount; i++) {
    const cx = (i + 0.5) * segW;
    const isGold = i % 2 === 1;

    ctx.strokeStyle = isGold
      ? 'rgba(229, 193, 107, 0.90)'
      : 'rgba(186, 230, 253, 0.94)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - Math.PI * 0.5;
      const rx = cx + Math.cos(a) * 20;
      const ry = cy + Math.sin(a) * 20;
      if (k === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.stroke();

    // 内层冰晶星芒十字
    ctx.strokeStyle = isGold
      ? 'rgba(254, 249, 195, 0.96)'
      : 'rgba(238, 246, 255, 0.96)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy); ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 16); ctx.lineTo(cx, cy + 16);
    ctx.stroke();

    // 两侧魔力节点圆环
    const leftX = i * segW + 18;
    const rightX = (i + 1) * segW - 18;
    ctx.fillStyle = isGold
      ? 'rgba(229, 193, 107, 0.78)'
      : 'rgba(147, 197, 253, 0.80)';
    for (const gx of [leftX, rightX]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(gx, cy, 7.0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔和远景水平光雾飘带贴图（四边羽化无硬边） */
function createMistRibbonTexture(THREE, tracker, warm = false) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const blobs = [
    [0.20, 0.54, 0.22, 0.34, 0.40],
    [0.42, 0.48, 0.28, 0.42, 0.56],
    [0.62, 0.50, 0.26, 0.38, 0.48],
    [0.80, 0.55, 0.20, 0.32, 0.35],
  ];
  const coreRgb = warm ? '254, 243, 206' : '238, 246, 255';
  const midRgb = warm ? '229, 193, 107' : '147, 197, 253';

  for (const [bx, by, rx, ry, alpha] of blobs) {
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(${coreRgb}, ${alpha})`);
    grad.addColorStop(0.52, `rgba(${midRgb}, ${(alpha * 0.46).toFixed(3)})`);
    grad.addColorStop(1.0, `rgba(${midRgb}, 0)`);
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

/**
 * 构建双层逆向旋转结界魔导穹顶星环组件（冰青外环 + 香槟淡金内环 + 可选穹顶结界经弧 + 轨迹光点）
 */
function buildBarrierDomeRingAssembly(THREE, tracker, {
  outerRadius = 15.0,
  innerRadius = 11.8,
  innerOffsetY = 0.88,
  outerTube = 0.072,
  innerTube = 0.056,
  outerStarCount = 12,
  innerGemCount = 8,
  sparkCount = 36,
  withRuneBand = true,
  withDomeRibs = false,
  runeBandTex = null,
  glowTex = null,
  outerSpeed = 0.064,
  innerSpeed = -0.092,
} = {}) {
  const root = new THREE.Group();
  const outerPivot = new THREE.Group();
  const innerPivot = new THREE.Group();
  innerPivot.position.y = innerOffsetY;
  root.add(outerPivot, innerPivot);

  const animatedMats = [];
  const registerMat = (mat, baseOp, isGold = false) => {
    animatedMats.push({ mat, baseOp, isGold });
    return mat;
  };

  // --- 外层冰青结界主环与伴生细环（白昼轻透淡冰金微光，暮夜华丽亮起） ---
  const cyanMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.38, false);

  const cyanFineMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.28, false);

  const cyanRingMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius, outerTube, 10, 96)),
    cyanMainMat
  );
  cyanRingMain.rotation.x = Math.PI * 0.5;
  cyanRingMain.renderOrder = 1;

  const cyanRingOut = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius + 0.64, outerTube * 0.42, 8, 96)),
    cyanFineMat
  );
  cyanRingOut.rotation.x = Math.PI * 0.5;
  cyanRingOut.renderOrder = 1;

  const cyanRingIn = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(outerRadius - 0.56, outerTube * 0.36, 8, 84)),
    cyanFineMat
  );
  cyanRingIn.rotation.x = Math.PI * 0.5;
  cyanRingIn.renderOrder = 1;

  outerPivot.add(cyanRingMain, cyanRingOut, cyanRingIn);

  // 可选：精致星盘符文透光环带
  if (withRuneBand && runeBandTex) {
    const bandMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
      map: runeBandTex,
      color: 0xeef6ff,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.28, false);
    const bandMesh = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(outerRadius - 1.38, outerRadius - 1.38, 0.88, 72, 1, true)),
      bandMat
    );
    bandMesh.position.y = innerOffsetY * 0.44;
    bandMesh.renderOrder = 1;
    outerPivot.add(bandMesh);
  }

  // 可选：结界穹顶 4 道纤细弧形光肋（勾勒演武结界半穹顶轮廓，极低不透明度保持天际通透）
  if (withDomeRibs) {
    const ribMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })), 0.16, false);
    const ribGeo = tracker.geo(new THREE.TorusGeometry(outerRadius * 0.99, outerTube * 0.38, 6, 48, Math.PI));
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(ribGeo, ribMat);
      rib.rotation.y = (r / 4) * Math.PI;
      rib.scale.set(1, 0.38, 1);
      rib.renderOrder = 0;
      outerPivot.add(rib);
    }
  }

  // 外环菱星冰晶节点
  const starGeo = tracker.geo(new THREE.OctahedronGeometry(0.25, 0));
  const starWhiteMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.54, false);

  const starCyanHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.34, false) : null;

  const outerStars = [];
  for (let i = 0; i < outerStarCount; i++) {
    const angle = (i / outerStarCount) * Math.PI * 2;
    const isCardinal = i % Math.max(1, Math.round(outerStarCount / 4)) === 0;
    const sx = Math.cos(angle) * outerRadius;
    const sz = Math.sin(angle) * outerRadius;

    const star = new THREE.Mesh(starGeo, isCardinal ? starWhiteMat : cyanMainMat);
    const scaleBase = isCardinal ? 1.25 : 0.80;
    star.scale.set(0.72 * scaleBase, 1.82 * scaleBase, 0.72 * scaleBase);
    star.position.set(sx, 0, sz);
    star.renderOrder = 1;
    outerPivot.add(star);
    outerStars.push({ mesh: star, phase: i * 0.79, scaleBase });

    if (starCyanHaloMat) {
      const sp = new THREE.Sprite(starCyanHaloMat);
      sp.position.set(sx, 0, sz);
      const spSize = isCardinal ? 2.75 : 1.70;
      sp.scale.set(spSize, spSize, 1);
      sp.renderOrder = 1;
      outerPivot.add(sp);
    }
  }

  // --- 内层香槟淡金魔导星环（逆向缓转） ---
  const goldMainMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe5c16b,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.36, true);

  const goldFineMat = registerMat(tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.26, true);

  const goldRingMain = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius, innerTube, 10, 84)),
    goldMainMat
  );
  goldRingMain.rotation.x = Math.PI * 0.5;
  goldRingMain.renderOrder = 1;

  const goldRingIn = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(innerRadius - 0.52, innerTube * 0.42, 8, 72)),
    goldFineMat
  );
  goldRingIn.rotation.x = Math.PI * 0.5;
  goldRingIn.renderOrder = 1;
  innerPivot.add(goldRingMain, goldRingIn);

  // 6 段淡金外弧刻度段
  const arcGeo = tracker.geo(new THREE.TorusGeometry(innerRadius + 0.50, innerTube * 0.44, 8, 18, Math.PI * 0.21));
  for (let a = 0; a < 6; a++) {
    const arc = new THREE.Mesh(arcGeo, goldFineMat);
    arc.rotation.x = Math.PI * 0.5;
    arc.rotation.z = (a / 6) * Math.PI * 2;
    arc.renderOrder = 1;
    innerPivot.add(arc);
  }

  // 内环淡金星钻节点
  const gemGeo = tracker.geo(new THREE.OctahedronGeometry(0.20, 0));
  const goldHaloMat = glowTex ? registerMat(tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })), 0.30, true) : null;

  for (let i = 0; i < innerGemCount; i++) {
    const angle = (i / innerGemCount) * Math.PI * 2 + Math.PI / innerGemCount;
    const gx = Math.cos(angle) * innerRadius;
    const gz = Math.sin(angle) * innerRadius;

    const gem = new THREE.Mesh(gemGeo, goldMainMat);
    gem.scale.set(0.84, 1.52, 0.84);
    gem.position.set(gx, 0, gz);
    gem.renderOrder = 1;
    innerPivot.add(gem);

    if (goldHaloMat) {
      const sp = new THREE.Sprite(goldHaloMat);
      sp.position.set(gx, 0, gz);
      sp.scale.set(1.85, 1.85, 1);
      sp.renderOrder = 1;
      innerPivot.add(sp);
    }
  }

  // 双轨悬浮星芒微粒点阵
  const pPos = new Float32Array(sparkCount * 3);
  const pCol = new Float32Array(sparkCount * 3);
  const cIce = new THREE.Color(0x93c5fd);
  const cWhite = new THREE.Color(0xeef6ff);
  const cGold = new THREE.Color(0xe5c16b);
  for (let i = 0; i < sparkCount; i++) {
    const onInner = i % 3 === 0;
    const rad = onInner
      ? innerRadius + ((i % 5) - 2) * 0.24
      : outerRadius + ((i % 7) - 3) * 0.22;
    const ang = (i / sparkCount) * Math.PI * 2 + (onInner ? 0.31 : 0);
    pPos[i * 3] = Math.cos(ang) * rad;
    pPos[i * 3 + 1] = (onInner ? innerOffsetY : 0) + Math.sin(i * 1.9) * 0.32;
    pPos[i * 3 + 2] = Math.sin(ang) * rad;
    const pick = onInner ? cGold : (i % 2 === 0 ? cIce : cWhite);
    pCol[i * 3] = pick.r;
    pCol[i * 3 + 1] = pick.g;
    pCol[i * 3 + 2] = pick.b;
  }
  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const sparkMat = registerMat(tracker.mat(new THREE.PointsMaterial({
    size: 0.62,
    ...(glowTex ? { map: glowTex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
  })), 0.48, false);
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  sparkPoints.renderOrder = 1;
  outerPivot.add(sparkPoints);

  function update(elapsed, env = {}) {
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const fog = env.fogDensity ?? 0;
    const flash = env.lightningFlash ?? 0;

    outerPivot.rotation.y = elapsed * outerSpeed;
    innerPivot.rotation.y = elapsed * innerSpeed;
    root.rotation.z = Math.sin(elapsed * 0.22) * 0.022;

    // 白昼克制为淡雅冰金薄辉（0.34×），黄昏与夜晚优雅点亮（0.76×..1.28×）
    const dayScale = 0.34 + duskF * 0.42 + nightF * 0.94;
    const fogAtten = Math.max(0.42, 1.0 - fog * 0.40);
    const pulse = 0.92 + 0.08 * Math.sin(elapsed * 1.48);
    const lum = Math.min(1.42, dayScale * fogAtten * pulse + flash * 0.55);

    for (let i = 0; i < animatedMats.length; i++) {
      const entry = animatedMats[i];
      const goldBoost = entry.isGold ? (1.12 + duskF * 0.24 + nightF * 0.14) : 1.0;
      entry.mat.opacity = Math.min(0.92, entry.baseOp * lum * goldBoost);
    }

    for (let i = 0; i < outerStars.length; i++) {
      const s = outerStars[i];
      const tw = 0.88 + 0.18 * Math.sin(elapsed * 2.15 + s.phase);
      s.mesh.rotation.y = elapsed * 0.88 + s.phase;
      s.mesh.scale.set(0.72 * s.scaleBase * tw, 1.82 * s.scaleBase * tw, 0.72 * s.scaleBase * tw);
    }
  }

  return { group: root, update };
}

/**
 * 判断材质是否具备漫反射贴图（用于严格区分带纹理建筑/雪地地面与无贴图纯色远山墙）
 */
function materialHasDiffuseMap(mat) {
  if (!mat) return false;
  if (Array.isArray(mat)) {
    for (let i = 0; i < mat.length; i++) {
      if (mat[i] && mat[i].map) return true;
    }
    return false;
  }
  return Boolean(mat.map);
}

/**
 * 可逆扫描并隐藏 built.group 中挡在 GPT 弧幕前方的纯色/顶点色远山墙与旧锥体占位：
 *   - training_field.js 中的 nearAlpine（z=-39, 136×13.4×22）与 farAlpine（z=-54, 176×26×30）无贴图宽山脊
 *   - 兼容历史低模圆锥占位（世界坐标 z <= -32 的 ConeGeometry）
 * 严格保留 3D 哥特大钟塔（z=-25.5）、辅塔（z=-24.5）、环弧哥特拱廊（z>=-16）、看台、outerGround 地面与交互标的。
 */
function hidePlaceholderFarCones(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  const hiddenSet = new Set();
  const tmpWorldPos = new THREE.Vector3();
  const tmpBox = new THREE.Box3();
  const tmpSize = new THREE.Vector3();
  const tmpCenter = new THREE.Vector3();

  if (typeof built.group.updateMatrixWorld === 'function') {
    built.group.updateMatrixWorld(true);
  }
  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || obj.isInstancedMesh || !obj.geometry || hiddenSet.has(obj)) {
      return;
    }
    const gType = obj.geometry.type;
    obj.getWorldPosition(tmpWorldPos);

    const isLegacyCone = gType === 'ConeGeometry' && tmpWorldPos.z <= -32.0;
    let isAlpineWall = false;
    if (
      !isLegacyCone &&
      (gType === 'PlaneGeometry' || gType === 'BufferGeometry') &&
      !materialHasDiffuseMap(obj.material)
    ) {
      if (!obj.geometry.boundingBox && typeof obj.geometry.computeBoundingBox === 'function') {
        obj.geometry.computeBoundingBox();
      }
      if (obj.geometry.boundingBox) {
        tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
        tmpBox.getSize(tmpSize);
        tmpBox.getCenter(tmpCenter);
        if (
          tmpCenter.z <= -32.0 &&
          tmpBox.max.z <= -26.0 &&
          tmpSize.x >= 50.0 &&
          tmpSize.y >= 4.0
        ) {
          isAlpineWall = true;
        }
      }
    }

    if (isLegacyCone || isAlpineWall) {
      hiddenSet.add(obj);
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });
  return hidden;
}

/* ============================================================================
 * 远景精修主入口：enhanceFar(THREE, ctx, built)
 * ============================================================================ */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'training_field_far_layer';

  // 1. 可逆扫描远山纯色挡板（nearAlpine / farAlpine）与低模占位（dispose() 100% 复原 prevVisible）
  const hiddenCones = hidePlaceholderFarCones(THREE, built);

  // 2. 挂载雪峰结界全景弧形环幕（96×33，curveRadius 62，y = 8.2 → y ∈ [-8.3, +24.7]）
  //    outerGround 后沿（y ≈ -1.8）稳落于画底柔雾裙带 v ≈ 0.20；
  //    3D 拱廊女儿墙上方（y ≈ 9.3..14.9 → v ≈ 0.53..0.70）清晰展现完整雪峰群岭、远方钟塔与冰蓝魔导尖塔
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/training_field_far.webp',
    fallbackType: 'alpine',
    width: 96,
    height: 33,
    curveRadius: 62,
    fog: false,
    edgeFade: true,
    opacity: 0.99,
    tint: 0xf4f9ff,
    emissiveIntensity: 0.56,
    parallax: 0.24,
    segsX: 40,
    segsY: 6,
  });
  backdrop.position.set(0, 8.2, -54.0);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 远景雪原过渡裙带（柔和衔接 outerGround 后沿 z=-37 与环幕画底冰雾带 z=-54，杜绝地平线缝隙）
  const horizonSnowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdce8f7,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    fog: true,
  }));
  const horizonSnowSkirt = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(92, 20)),
    horizonSnowMat
  );
  horizonSnowSkirt.rotation.x = -Math.PI * 0.5;
  horizonSnowSkirt.position.set(0, -0.07, -45.5);
  horizonSnowSkirt.renderOrder = -8;
  group.add(horizonSnowSkirt);

  // 3. 飘逸冰青 / 淡金远景光雾飘带与天穹圣晶辉光（克制轻透，让 GPT 雪峰与结界穹顶清朗显影）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const cyanMistTex = createMistRibbonTexture(THREE, tracker, false);
  const goldMistTex = createMistRibbonTexture(THREE, tracker, true);
  const mistRibbons = [];

  const ribbonSpecs = [
    { x: -24, y: 4.2, z: -45.5, w: 34, h: 6.0, baseOp: 0.13, warm: false, phase: 0.4 },
    { x: 0,   y: 4.8, z: -46.8, w: 44, h: 6.8, baseOp: 0.13, warm: false, phase: 1.8 },
    { x: 25,  y: 4.4, z: -45.2, w: 34, h: 6.0, baseOp: 0.12, warm: false, phase: 3.2 },
    { x: -14, y: 9.2, z: -48.0, w: 36, h: 6.0, baseOp: 0.09, warm: true,  phase: 4.4 },
    { x: 16,  y: 9.6, z: -47.6, w: 36, h: 6.0, baseOp: 0.09, warm: true,  phase: 5.6 },
    { x: 0,   y: 13.0, z: -49.2, w: 46, h: 6.6, baseOp: 0.08, warm: false, phase: 2.5 },
  ];

  for (let i = 0; i < ribbonSpecs.length; i++) {
    const sp = ribbonSpecs[i];
    const tex = sp.warm ? goldMistTex : cyanMistTex;
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      ...(tex ? { map: tex } : {}),
      color: sp.warm ? 0xfef3c7 : 0xeef6ff,
      transparent: true,
      opacity: tex ? sp.baseOp : sp.baseOp * 0.38,
      blending: sp.warm ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
    mesh.position.set(sp.x, sp.y, sp.z);
    mesh.renderOrder = -4;
    group.add(mesh);
    mistRibbons.push({ mesh, mat, spec: sp, hasTex: !!tex });
  }

  // 天穹柔和冰青圣晶光晕
  let zenithAura = null;
  let zenithAuraMat = null;
  if (glowTex) {
    zenithAuraMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    zenithAura = new THREE.Sprite(zenithAuraMat);
    zenithAura.position.set(0, 17.5, -48.5);
    zenithAura.scale.set(42, 22, 1);
    zenithAura.renderOrder = -4;
    group.add(zenithAura);
  }

  // 4. 高空双层结界魔导穹顶星环
  const runeBandTex = createBarrierRuneBandTexture(THREE, tracker);

  // 4.1 主演武结界穹顶星环（微前倾 0.14 rad，白昼轻透冰金轮廓，暮夜熠熠生辉）
  const primaryDomeRings = buildBarrierDomeRingAssembly(THREE, tracker, {
    outerRadius: 15.0,
    innerRadius: 11.8,
    innerOffsetY: 0.85,
    outerTube: 0.056,
    innerTube: 0.044,
    outerStarCount: 12,
    innerGemCount: 8,
    sparkCount: isSoftware ? 20 : 36,
    withRuneBand: true,
    withDomeRibs: true,
    runeBandTex,
    glowTex,
    outerSpeed: 0.064,
    innerSpeed: -0.094,
  });
  primaryDomeRings.group.position.set(0, 10.6, -36.0);
  primaryDomeRings.group.rotation.x = 0.14;
  group.add(primaryDomeRings.group);

  // 4.2 高空雪峰星冠副环（广角远景聚焦雪峰苍穹结界顶冠）
  const crownRings = buildBarrierDomeRingAssembly(THREE, tracker, {
    outerRadius: 11.2,
    innerRadius: 8.4,
    innerOffsetY: 0.90,
    outerTube: 0.048,
    innerTube: 0.038,
    outerStarCount: 8,
    innerGemCount: 6,
    sparkCount: isSoftware ? 14 : 24,
    withRuneBand: false,
    withDomeRibs: false,
    glowTex,
    outerSpeed: -0.052,
    innerSpeed: 0.084,
  });
  crownRings.group.position.set(0, 21.6, -42.5);
  group.add(crownRings.group);

  // 贯通上下结界星环的极细冰青天穹光丝（白昼极微隐约，夜晚清亮辉映）
  const spireFilamentMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.055,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const spireFilament = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.045, 0.16, 14.5, 10, 1, true)),
    spireFilamentMat
  );
  spireFilament.position.set(0, 18.8, -41.5);
  spireFilament.renderOrder = 1;
  group.add(spireFilament);

  // 5. 高空双纵深体积雪晶与淡金魔力尘（H.createSunbeamDustMotes）
  const farMotesMain = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 56 : 124,
    width: 48,
    height: 15,
    depth: 14,
    colors: [0xeef6ff, 0x93c5fd, 0xbae6fd, 0xfef3c7, 0xe5c16b],
    size: 26,
    opacity: 0.72,
    speed: 0.24,
    seed: 317,
  });
  farMotesMain.position.set(0, 10.2, -28.0);
  if (farMotesMain.points) {
    farMotesMain.points.renderOrder = 2;
  }
  group.add(farMotesMain);

  const farMotesUpper = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 38 : 84,
    width: 36,
    height: 14,
    depth: 10,
    colors: [0xeef6ff, 0x93c5fd, 0xe5c16b, 0xbae6fd],
    size: 28,
    opacity: 0.66,
    speed: 0.20,
    seed: 509,
  });
  farMotesUpper.position.set(0, 19.2, -40.5);
  if (farMotesUpper.points) {
    farMotesUpper.points.renderOrder = 2;
  }
  group.add(farMotesUpper);

  // ==========================================================================
  // 预分配临时色值对象，确保 update() 全程零 GC 分配
  // ==========================================================================
  const mistDayCol = new THREE.Color(0xeef6ff);
  const mistDuskCol = new THREE.Color(0xffd7b0);
  const mistNightCol = new THREE.Color(0x5d86d6);
  const goldDayCol = new THREE.Color(0xfef3c7);
  const goldDuskCol = new THREE.Color(0xfde68a);
  const goldNightCol = new THREE.Color(0x93c5fd);
  const auraDayCol = new THREE.Color(0x93c5fd);
  const auraDuskCol = new THREE.Color(0xfde68a);
  const auraNightCol = new THREE.Color(0x60a5fa);
  const snowDayCol = new THREE.Color(0xdce8f7);
  const snowDuskCol = new THREE.Color(0xcfbcd0);
  const snowNightCol = new THREE.Color(0x476294);
  const tmpCol = new THREE.Color();
  const tmpGoldCol = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const duskF = env.duskFactor ?? 0;
    const nightF = env.nightFactor ?? 0;
    const fog = env.fogDensity ?? 0;
    const wind = env.windStrength ?? 0.24;
    const flash = env.lightningFlash ?? 0;

    // 1. 全景雪峰环幕视差、昼夜调色与雾气柔融
    const camX = typeof env.cameraX === 'number'
      ? env.cameraX
      : Math.max(-12, Math.min(12, env.playerX || 0));
    backdrop.update(safeElapsed, env, camX);

    if (backdrop.material) {
      if (fog > 0.02) {
        tmpCol.copy(mistDayCol);
        if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.60);
        if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.72);
        backdrop.material.color.lerp(tmpCol, Math.min(0.32, fog * 0.32));
      }
      if (flash > 0.01) {
        backdrop.material.emissiveIntensity = Math.min(1.10, backdrop.material.emissiveIntensity + flash * 0.35);
      }
    }

    // 远景雪原过渡裙带同步昼夜色温
    tmpCol.copy(snowDayCol);
    if (duskF > 0.01) tmpCol.lerp(snowDuskCol, duskF * 0.65);
    if (nightF > 0.01) tmpCol.lerp(snowNightCol, nightF * 0.78);
    horizonSnowMat.color.copy(tmpCol);

    // 2. 飘逸冰青 / 淡金光雾飘带漂移与色温联动
    tmpCol.copy(mistDayCol);
    if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.62);
    if (nightF > 0.01) tmpCol.lerp(mistNightCol, nightF * 0.68);

    tmpGoldCol.copy(goldDayCol);
    if (duskF > 0.01) tmpGoldCol.lerp(goldDuskCol, duskF * 0.55);
    if (nightF > 0.01) tmpGoldCol.lerp(goldNightCol, nightF * 0.58);

    const windBoost = 0.78 + wind * 1.45;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      const drift = Math.sin(safeElapsed * 0.14 * windBoost + sp.phase) * 4.4;
      r.mesh.position.x = sp.x + drift + camX * 0.16;
      r.mesh.position.y = sp.y + Math.cos(safeElapsed * 0.22 + sp.phase) * 0.32;
      r.mat.color.copy(sp.warm ? tmpGoldCol : tmpCol);
      const texScale = r.hasTex ? 1.0 : 0.38;
      const mistTarget = sp.baseOp * texScale * (0.86 + fog * 1.45 + duskF * 0.24 + nightF * 0.16);
      r.mat.opacity = Math.min(0.36, mistTarget + flash * 0.12);
    }

    if (zenithAura && zenithAuraMat) {
      tmpCol.copy(auraDayCol);
      if (duskF > 0.01) tmpCol.lerp(auraDuskCol, duskF * 0.65);
      if (nightF > 0.01) tmpCol.lerp(auraNightCol, nightF * 0.55);
      zenithAuraMat.color.copy(tmpCol);
      const breath = 0.88 + 0.12 * Math.sin(safeElapsed * 0.92);
      zenithAuraMat.opacity = Math.min(0.42, (0.15 + duskF * 0.08 + nightF * 0.13 + flash * 0.22) * breath);
      zenithAura.position.x = camX * 0.18;
    }

    // 3. 高空双层结界魔导穹顶星环旋流与呼吸
    primaryDomeRings.group.position.y = 10.6 + Math.sin(safeElapsed * 0.52) * 0.20;
    primaryDomeRings.group.rotation.x = 0.14 + Math.cos(safeElapsed * 0.20) * 0.018;
    crownRings.group.position.y = 21.6 + Math.cos(safeElapsed * 0.46) * 0.26;
    primaryDomeRings.update(safeElapsed, env);
    crownRings.update(safeElapsed, env);

    spireFilamentMat.opacity = Math.min(
      0.34,
      (0.045 + duskF * 0.065 + nightF * 0.17 + flash * 0.20)
        * (0.86 + 0.14 * Math.sin(safeElapsed * 1.85))
        * Math.max(0.40, 1.0 - fog * 0.42)
    );

    // 4. 高空体积雪晶与淡金魔力尘
    farMotesMain.update(safeDt, safeElapsed, env);
    farMotesUpper.update(safeDt, safeElapsed, env);
  }

  function dispose() {
    for (let i = 0; i < hiddenCones.length; i++) {
      try {
        if (hiddenCones[i].obj) hiddenCones[i].obj.visible = hiddenCones[i].prevVisible;
      } catch (_) {}
    }
    hiddenCones.length = 0;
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
 * js/world3d/layers/training_field/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 结界演武训练场 — 近景框景、中景立面解积木化与水镜/接触阴影层（Near Layer）
 *
 * 设计铁律：
 *   1. 绝对零模块导入语句、绝对零新增点光源、零每帧 GC 对象分配
 *   2. 严守雪瓷冰白 (#eef6ff) · 皇家蓝 (#1658eb) · 冰青 (#93c5fd) · 香槟金 (#e5c16b) 统一学院色系
 *   3. 前景框景严格布置于 z > walkBounds.maxZ + 0.55（实布 z = 5.35..6.05，左右外沿 |x| >= 5.75m），
 *      绝不遮挡中央行走通道与 hero / near / props / far 四机位视野，绝不干扰基底霜阵与风系移动靶
 *   4. 全场 PBR ashlar/marble 凹凸质感解积木化 + 3 处融雪反光冰水镜滩（含主角踏水涟漪）+ 全场接触阴影扎根
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, texLib, sceneMeta } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'training_field_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -18,
    maxX: 18,
    minZ: -2.8,
    maxZ: 3.0,
  };
  const fgMinZ = walkBounds.maxZ + 0.55; // 3.55m，前景框景严格布于前界沿之外（5.35..6.05m）

  // --------------------------------------------------------------------------
  // 纯净整石 carvedMarble / marble PBR 材质（彻底移除 stoneWall 砖缝与 ashlar 凹凸）
  // --------------------------------------------------------------------------
  const safeTex = (fn) => {
    try { return fn(); } catch (_) { return null; }
  };
  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? safeTex(() => worldTex.carvedMarble()) : null;
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('marble')) : null;
  const marbleLib = texLib && texLib.marble ? texLib.marble : null;
  const carvedMarbleMap = (carvedMarbleRaw && (carvedMarbleRaw.isTexture ? carvedMarbleRaw : carvedMarbleRaw.map))
    || (marbleLib && marbleLib.map) || null;
  const marbleNormal = (carvedMarbleRaw && (carvedMarbleRaw.normalMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.normalMap)))
    || (marblePbr && marblePbr.normalMap) || (marbleLib && marbleLib.normalMap) || null;
  const marbleBump = (carvedMarbleRaw && (carvedMarbleRaw.bumpMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.bumpMap)))
    || (marblePbr && marblePbr.bumpMap) || null;
  const marbleRough = (carvedMarbleRaw && (carvedMarbleRaw.roughnessMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.roughnessMap)))
    || (marblePbr && marblePbr.roughnessMap) || (marbleLib && marbleLib.roughnessMap) || null;

  function applyCarvedMarbleToArch(archGroup) {
    if (!archGroup || typeof archGroup.traverse !== 'function') return archGroup;
    archGroup.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.material) return;
      const mat = obj.material;
      if (mat.transparent || mat.metalness >= 0.5) return;
      if (carvedMarbleMap && !mat.map) mat.map = carvedMarbleMap;
      if (marbleNormal) {
        mat.normalMap = marbleNormal;
        if (mat.normalScale && typeof mat.normalScale.set === 'function') mat.normalScale.set(0.36, 0.36);
        mat.bumpMap = null;
      } else if (marbleBump) {
        mat.bumpMap = marbleBump;
        mat.bumpScale = 0.018;
      }
      if (marbleRough) mat.roughnessMap = marbleRough;
      mat.roughness = 0.44;
      mat.needsUpdate = true;
    });
    return archGroup;
  }

  const sharedMats = {
    marblePorcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.36, 0.36) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.018 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.40,
      metalness: 0.06,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e4f2,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.42, 0.42) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.020 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.48,
      metalness: 0.07,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.18,
    })),
    iceAccent: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x1e60d5),
      emissiveIntensity: 0.26,
      roughness: 0.24,
      metalness: 0.14,
    })),
    goldTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x8a641c),
      emissiveIntensity: 0.06,
    })),
    ironBracket: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.38,
      metalness: 0.84,
    })),
    snowCap: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.64,
      metalness: 0.02,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.05,
    })),
    pineBark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3a2d26,
      roughness: 0.90,
      metalness: 0.03,
    })),
  };

  const foliageClusters = [];
  const gothicArches = [];
  const drapedBanners = [];
  const wetPuddles = [];
  const contactShadows = [];

  // ==========================================================================
  // R2：电影级远翼前景框景（|x| >= 13.4m，彻底避让 spawnX = -3.2 英雄主视野，
  //     让艾诺、比试记录板、武器架与演武场全景 100% 畅通无遮挡；零横杆穿石、零柱刺灌木）
  // ==========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'training_field_foreground_frame';
  group.add(fgGroup);

  const fgZArch = Math.max(fgMinZ + 2.30, 5.85);
  const snowRidgeGeo = tracker.geo(new THREE.SphereGeometry(1, 10, 8));
  const finialGeo = tracker.geo(new THREE.OctahedronGeometry(0.16, 0));
  const bracketPlateGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.34, 0.05));
  const bracketArmGeo = tracker.geo(new THREE.BoxGeometry(0.065, 0.065, 0.38));
  const bracketBraceGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.36, 6));

  // 2.1 左右外翼雕花结界拱框（中心 |x| = 15.2m，内柱 |x| = 13.42m >= 12.2m，完全处于英雄视锥外侧）
  const fgArchSpecs = [
    { side: -1, x: -15.2, z: fgZArch, ry: 0.16 },
    { side: 1,  x: 15.2,  z: fgZArch, ry: -0.16 },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const spec = fgArchSpecs[i];
    const archW = 3.2;
    const archFrameW = 0.36;
    const archDepth = 0.48;
    const fgArch = H.createExtrudedGothicArch(tracker, {
      width: archW,
      height: 7.4,
      frameWidth: archFrameW,
      depth: archDepth,
      springRatio: 0.64,
      color: 0xeef6ff,
      accentColor: 0xe5c16b,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: true,
    });
    applyCarvedMarbleToArch(fgArch);
    fgArch.position.set(spec.x, 0.0, spec.z);
    fgArch.rotation.y = spec.ry;

    // 内侧石柱檐枕覆雪与香槟金垂饰（尺寸严格收束于石柱正面，零穿插）
    const innerPierX = -spec.side * (archW * 0.5 + archFrameW * 0.5);
    const snowPillow = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
    snowPillow.scale.set(0.36, 0.11, 0.32);
    snowPillow.position.set(innerPierX, 4.78, 0.02);

    const shoulderSnow = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
    shoulderSnow.scale.set(0.42, 0.11, 0.28);
    shoulderSnow.position.set(innerPierX * 0.82, 6.08, 0.02);
    shoulderSnow.rotation.z = spec.side * 0.36;

    const goldDrop = new THREE.Mesh(finialGeo, sharedMats.goldTrim);
    goldDrop.scale.set(0.68, 1.32, 0.68);
    goldDrop.position.set(innerPierX, 4.46, archDepth * 0.5 + 0.06);

    // 外挂锻铁托架（背板平贴石柱 +Z 外立面，横杆平行于石面悬垂，绝对零横杆刺穿石柱！）
    const fgBannerMount = new THREE.Group();
    const faceZ = archDepth * 0.5;
    fgBannerMount.position.set(innerPierX, 4.32, faceZ + 0.36);

    const backPlate = new THREE.Mesh(bracketPlateGeo, sharedMats.ironBracket);
    backPlate.position.set(0, -0.06, -0.34);
    const arm = new THREE.Mesh(bracketArmGeo, sharedMats.ironBracket);
    arm.position.set(0, 0.03, -0.17);
    const brace = new THREE.Mesh(bracketBraceGeo, sharedMats.ironBracket);
    brace.position.set(0, -0.12, -0.22);
    brace.rotation.x = 0.78;
    fgBannerMount.add(backPlate, arm, brace);

    const isLeftFg = i === 0;
    const fgBanner = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: isLeftFg ? 'banner_asra_combat' : 'banner_asra_grand',
          width: isLeftFg ? 0.82 : 1.00,
          height: isLeftFg ? 1.64 : 1.50,
          hemStyle: isLeftFg ? 'pointed' : 'straight',
          pleats: 3,
          foldDepth: 0.060,
          withRod: true,
          withFringe: true,
          withBrackets: false,
          goldColor: 0xdcb65e,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: 0.68,
          height: 2.05,
          primaryColor: '#1658eb',
          accentColor: '#e5c16b',
          emblem: 'crystal',
          pleats: 3,
          foldDepth: 0.062,
          swallowtail: true,
          fringe: true,
          withRod: true,
          anchor: 'top',
        });
    fgBannerMount.add(fgBanner);
    drapedBanners.push({ banner: fgBanner, phase: isLeftFg ? 0.4 : 2.1 });

    fgArch.add(snowPillow, shoulderSnow, goldDrop, fgBannerMount);
    fgGroup.add(fgArch);
    gothicArches.push(fgArch);
  }

  // 2.2 外翼引擎级 3D 体积雪松与霜花灌木簇（H.createSculptedBush / H.createLayeredFoliageCluster，彻底废除低模塑料几何体）
  // 严格分布于左右外翼石沿外侧（远离前景拱框柱脚 |x|=13.42, z=5.85，零穿刺、零遮挡中轴！）
  const fgBushSpecs = [
    { x: -15.4, y: 0.0,   z: 4.15, style: 'snowPine',   w: 1.78, h: 0.96, d: 1.46, layers: 9, scale: 1.02, seed: 701, sway: 0.032 },
    { x: -16.8, y: 0.0,   z: 3.35, style: 'snowPine',   w: 1.56, h: 0.86, d: 1.32, layers: 8, scale: 0.92, seed: 709, sway: 0.030 },
    { x: -7.55, y: 0.02,  z: 4.35, style: 'frostBloom', w: 1.32, h: 0.74, d: 1.10, layers: 8, scale: 0.88, seed: 719, sway: 0.036 },
    { x: 15.4,  y: 0.0,   z: 4.15, style: 'snowPine',   w: 1.78, h: 0.96, d: 1.46, layers: 9, scale: 1.02, seed: 809, sway: 0.032 },
    { x: 16.8,  y: 0.0,   z: 3.35, style: 'snowPine',   w: 1.56, h: 0.86, d: 1.32, layers: 8, scale: 0.92, seed: 821, sway: 0.030 },
    { x: 10.95, y: 0.02,  z: 4.35, style: 'frostBloom', w: 1.42, h: 0.78, d: 1.18, layers: 8, scale: 0.88, seed: 827, sway: 0.036 },
  ];
  const useSculptedBush = typeof H.createSculptedBush === 'function';
  for (let i = 0; i < fgBushSpecs.length; i++) {
    const b = fgBushSpecs[i];
    const bush = useSculptedBush
      ? H.createSculptedBush(tracker, {
          style: b.style,
          shape: 'mound',
          width: b.w,
          height: b.h,
          depth: b.d,
          layers: b.layers,
          scale: b.scale,
          seed: b.seed,
          color: b.style === 'frostBloom' ? 0xeef6ff : 0xffffff,
          swayAmp: b.sway,
          withShadow: true,
        })
      : H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: b.style,
          width: b.w,
          height: b.h,
          depth: b.d,
          layers: b.layers,
          scale: b.scale,
          seed: b.seed,
          color: b.style === 'frostBloom' ? 0xeef6ff : 0xffffff,
          swayAmp: b.sway,
          withShadow: true,
        });
    bush.position.set(b.x, b.y, b.z);
    fgGroup.add(bush);
    foliageClusters.push(bush);
  }

  // 2.3 外翼高悬覆雪松枝（外移至 |x| >= 12.2m 依托外翼拱框，彻底让出英雄机位中轴与天空视野）
  function addPineBough(points, radiusStart) {
    const curve = new THREE.CatmullRomCurve3(points.map(([px, py, pz]) => new THREE.Vector3(px, py, pz)));
    const boughGeo = tracker.geo(new THREE.TubeGeometry(curve, 14, radiusStart, 7, false));
    const boughMesh = new THREE.Mesh(boughGeo, sharedMats.pineBark);
    fgGroup.add(boughMesh);

    for (let i = 1; i < points.length; i++) {
      const [px, py, pz] = points[i];
      const frostBit = new THREE.Mesh(snowRidgeGeo, sharedMats.snowCap);
      frostBit.scale.set(0.22, 0.06, 0.13);
      frostBit.position.set(px, py + radiusStart + 0.025, pz);
      fgGroup.add(frostBit);
    }
  }

  // 2.3 外翼高悬覆雪松枝（起点深锚入左右前景实心拱柱外侧石壁 |x|=13.44, y=5.35, z=5.56，彻底离开空拱洞零悬空！）
  const fgZHigh = Math.max(fgMinZ + 2.01, 5.56);
  addPineBough([
    [-13.44, 5.35, fgZHigh],
    [-12.65, 6.15, fgZHigh + 0.10],
    [-11.85, 6.68, fgZHigh + 0.20],
  ], 0.072);
  addPineBough([
    [13.44, 5.35, fgZHigh],
    [12.65, 6.20, fgZHigh + 0.10],
    [11.85, 6.72, fgZHigh + 0.20],
  ], 0.072);

  const fgCanopySpecs = [
    { x: -12.35, y: 6.55, z: fgZHigh + 0.14, style: 'snowPine', variant: 'canopy', w: 2.45, h: 1.45, d: 1.35, layers: 7, seed: 907, sway: 0.042 },
    { x: 12.35,  y: 6.60, z: fgZHigh + 0.14, style: 'snowPine', variant: 'canopy', w: 2.45, h: 1.45, d: 1.35, layers: 7, seed: 941, sway: 0.042 },
  ];
  for (let i = 0; i < fgCanopySpecs.length; i++) {
    const c = fgCanopySpecs[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: c.variant,
      style: c.style,
      width: c.w,
      height: c.h,
      depth: c.d,
      layers: c.layers,
      seed: c.seed,
      color: c.color ?? 0xffffff,
      swayAmp: c.sway,
      withShadow: false,
    });
    cluster.position.set(c.x, c.y, c.z);
    fgGroup.add(cluster);
    foliageClusters.push(cluster);
  }

  // ==========================================================================
  // R3：与 training_field.js 精确同步的环弧哥特拱廊仪旗
  //     （已彻底清除所有过时方柱托盘、直条看台梁与平直假后拱，100% 锚接真实 12 跨弧形拱廊簇柱！）
  // ==========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'training_field_midground_architecture';
  group.add(midGroup);

  const arcadeBays = 12;
  const arcadeSpanRad = Math.PI * 0.62;
  const arcCenterZ = 6.2;
  const arcRadiusX = 25.4;
  const arcRadiusZ = 21.4;
  const rearBannerPiers = [
    { idx: 2,  key: 'banner_asra_grand',  w: 1.02, h: 1.54, hem: 'straight', phase: 1.2 },
    { idx: 4,  key: 'banner_asra_combat', w: 0.86, h: 1.72, hem: 'pointed',  phase: 3.4 },
    { idx: 8,  key: 'banner_asra_grand',  w: 1.02, h: 1.54, hem: 'straight', phase: 0.9 },
    { idx: 10, key: 'banner_asra_combat', w: 0.86, h: 1.72, hem: 'pointed',  phase: 2.8 },
  ];

  const useRearHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < rearBannerPiers.length; i++) {
    const spec = rearBannerPiers[i];
    const frac = spec.idx / arcadeBays;
    const ang = -Math.PI * 0.5 + (frac - 0.5) * arcadeSpanRad;
    const pierX = Math.cos(ang) * arcRadiusX;
    const pierZ = arcCenterZ + Math.sin(ang) * arcRadiusZ;
    const pierRotY = -(ang + Math.PI * 0.5);

    const pierMount = new THREE.Group();
    pierMount.position.set(pierX, 4.62, pierZ);
    pierMount.rotation.y = pierRotY;

    // 簇柱朝向演武场内侧的 +Z 立面半径 0.405m，锻铁背板紧贴石面，挂臂前伸 0.44m 垂挂仪旗
    const plate = new THREE.Mesh(bracketPlateGeo, sharedMats.ironBracket);
    plate.position.set(0, -0.06, 0.42);
    const arm = new THREE.Mesh(bracketArmGeo, sharedMats.ironBracket);
    arm.position.set(0, 0.03, 0.61);
    const brace = new THREE.Mesh(bracketBraceGeo, sharedMats.ironBracket);
    brace.position.set(0, -0.12, 0.55);
    brace.rotation.x = 0.78;

    const banner = useRearHeraldicBanner
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: spec.key,
          width: spec.w,
          height: spec.h,
          hemStyle: spec.hem,
          pleats: 3,
          foldDepth: 0.062,
          withRod: true,
          withFringe: true,
          withBrackets: false,
          goldColor: 0xdcb65e,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: 0.72,
          height: 2.12,
          primaryColor: '#1658eb',
          accentColor: '#e5c16b',
          emblem: 'crest',
          pleats: 3,
          foldDepth: 0.064,
          swallowtail: true,
          fringe: true,
          withRod: true,
          anchor: 'top',
        });
    banner.position.set(0, 0, 0.80);

    pierMount.add(plate, arm, brace, banner);
    midGroup.add(pierMount);
    drapedBanners.push({ banner, phase: spec.phase });
  }

  // ==========================================================================
  // R4：地坪雪融反光冰水镜滩（3 处安全外缘位 + 主角踏水涟漪）与全场精确同步接触阴影
  // ==========================================================================
  // 4.1 3 处雨雪湿态冰水镜滩（仅雨天 rainIntensity >= 0.05 淡入显现，晴朗操场默认 visible = false 彻底杜绝油斑）
  const puddleSpecs = [
    { x: -12.45, z: 2.35, rx: 1.36, rz: 0.84, ry: 0.22,  color: 0x9ec8f4, opacity: 0.66, seed: 401 },
    { x: -7.65,  z: 2.35, rx: 1.24, rz: 0.76, ry: -0.18, color: 0x93c5fd, opacity: 0.68, seed: 503 },
    { x: 12.25,  z: 1.75, rx: 1.38, rz: 0.84, ry: 0.28,  color: 0x99c6f2, opacity: 0.66, seed: 607 },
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
      y: 0.036,
    });
    let dampRimMat = null;
    for (let c = 0; c < puddle.children.length; c++) {
      const ch = puddle.children[c];
      if (ch && ch.isMesh && ch.material && ch.material !== puddle.material && ch.position && ch.position.y < 0.036) {
        dampRimMat = ch.material;
        dampRimMat.opacity = 0;
        break;
      }
    }
    puddle.position.set(ps.x, 0, ps.z);
    puddle.rotation.y = ps.ry;
    puddle.visible = false;
    if (puddle.material) puddle.material.opacity = 0;
    midGroup.add(puddle);
    wetPuddles.push({
      puddle,
      dampRimMat,
      baseOp: ps.opacity,
      x: ps.x,
      z: ps.z,
      rx: ps.rx,
      rz: ps.rz,
      cosR: Math.cos(-ps.ry),
      sinR: Math.sin(-ps.ry),
      lastStepTime: -10,
    });
  }

  // 4.2 全场接触阴影（100% 精准同步 training_field.js 真实 8 柱、4 跨后退弧形看台、后移风轨、3 座骑士甲人桩、长椅与欧式灯柱）
  const shadowColor = 0x101c34;
  const shadowSpecs = [
    // 8 座真实魔导结界方尖碑石柱基座（与 scenes/training_field.js 零跨路缘石、零穿看台新坐标 100% 同步）
    { x: -12.0,  z: -3.60, w: 2.65, d: 2.65, op: 0.44, y: 0.026,  shape: 'oval' },
    { x: -5.55,  z: -7.12, w: 2.65, d: 2.65, op: 0.44, y: 0.012,  shape: 'oval' },
    { x:  5.55,  z: -7.12, w: 2.65, d: 2.65, op: 0.44, y: 0.012,  shape: 'oval' },
    { x:  12.0,  z: -3.60, w: 2.65, d: 2.65, op: 0.44, y: 0.026,  shape: 'oval' },
    { x: -17.10, z: -7.75, w: 2.75, d: 2.75, op: 0.42, y: 0.012,  shape: 'oval' },
    { x:  17.10, z: -7.75, w: 2.75, d: 2.75, op: 0.42, y: 0.012,  shape: 'oval' },
    { x: -12.88, z:  3.80, w: 2.55, d: 2.55, op: 0.42, y: 0.026,  shape: 'oval' },
    { x:  12.88, z:  3.80, w: 2.55, d: 2.55, op: 0.42, y: 0.026,  shape: 'oval' },
    // 中央演武晶碑三层石基与雕花护碑灯墩
    { x: 0.0,   z: -5.2,  w: 6.10, d: 6.10, op: 0.46, y: 0.026,  shape: 'oval' },
    { x: -2.45, z: -4.40, w: 1.25, d: 1.25, op: 0.42, y: 0.026,  shape: 'oval' },
    { x: 2.45,  z: -4.40, w: 1.25, d: 1.25, op: 0.42, y: 0.026,  shape: 'oval' },
    // 4 跨后退弧形古典石砌看台基座接触阴影（同步 scenes/training_field.js 新中心与收紧 3.0m 进深）
    { x: -13.52, z: -8.62, w: 5.05, d: 3.65, op: 0.38, y: 0.012,  shape: 'rect', ry:  0.42 },
    { x:  -8.54, z: -10.88, w: 5.35, d: 3.65, op: 0.38, y: 0.012, shape: 'rect', ry:  0.18 },
    { x:   8.54, z: -10.88, w: 5.35, d: 3.65, op: 0.38, y: 0.012, shape: 'rect', ry: -0.18 },
    { x:  13.52, z: -8.62, w: 5.05, d: 3.65, op: 0.38, y: 0.012,  shape: 'rect', ry: -0.42 },
    // 东侧后置魔导风轨 5 根加重底座立柱（u=0/0.25/0.50/0.64/1.0，左右双靶底座接触影统一补足）+ 风向标 + 黄铜校准拉杆台
    { x: 4.82,  z: -2.27, w: 1.34, d: 1.34, op: 0.48, y: 0.028, shape: 'oval' },
    { x: 7.08,  z: -3.08, w: 1.34, d: 1.34, op: 0.48, y: 0.028, shape: 'oval' },
    { x: 9.34,  z: -3.42, w: 1.34, d: 1.34, op: 0.48, y: 0.028, shape: 'oval' },
    { x: 10.61, z: -3.31, w: 1.34, d: 1.34, op: 0.48, y: 0.028, shape: 'oval' },
    { x: 13.86, z: -2.27, w: 1.34, d: 1.34, op: 0.48, y: 0.028, shape: 'oval' },
    { x: 13.90, z: -0.60, w: 0.96, d: 0.96, op: 0.40, y: 0.028, shape: 'oval' },
    { x: 9.60,  z: 3.46,  w: 1.56, d: 1.32, op: 0.44, y: 0.028, shape: 'rect' },
    // 3 座解耦错落皇家骑士演武甲人桩底座（彻底远离护碑灯石座与后缘路缘石！）
    { x:  6.20, z: -4.48, w: 1.56, d: 1.56, op: 0.44, y: 0.028, shape: 'oval' },
    { x:  8.85, z: -4.55, w: 1.56, d: 1.56, op: 0.44, y: 0.028, shape: 'oval' },
    { x: 10.45, z: -4.55, w: 1.56, d: 1.56, op: 0.44, y: 0.028, shape: 'oval' },
    // 西侧冰水桶、艾诺记录板与东侧观战长椅（与 scenes/training_field.js 精确同步）
    { x: -13.35, z: -0.35, w: 1.48, d: 1.48, op: 0.44, y: 0.026, shape: 'oval' },
    { x: -8.8,   z: -2.45, w: 2.75, d: 1.15, op: 0.44, y: 0.026, shape: 'rect', ry: 0.22 },
    { x: 4.75,   z: 3.95,  w: 2.45, d: 1.15, op: 0.40, y: 0.026, shape: 'rect', ry: Math.PI - 0.12 },
    // 7 根高大校旗石座、4 盏欧式路灯与 4 座欧式学院石柱风灯（同步抬平后的 outerGround y=0.00）
    { x: -16.6, z: -5.9,   w: 1.22, d: 1.22, op: 0.40, y: 0.012, shape: 'oval' },
    { x: -4.2,  z: -8.9,   w: 1.22, d: 1.22, op: 0.40, y: 0.012, shape: 'oval' },
    { x: 4.2,   z: -8.9,   w: 1.22, d: 1.22, op: 0.40, y: 0.012, shape: 'oval' },
    { x: 16.6,  z: -5.9,   w: 1.22, d: 1.22, op: 0.40, y: 0.012, shape: 'oval' },
    { x: -11.4, z: -14.55, w: 1.22, d: 1.22, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 0.0,   z: -16.65, w: 1.28, d: 1.28, op: 0.36, y: 0.012, shape: 'oval' },
    { x: 11.4,  z: -14.55, w: 1.22, d: 1.22, op: 0.36, y: 0.012, shape: 'oval' },
    { x: -14.8, z: 4.6,    w: 1.35, d: 1.35, op: 0.38, y: 0.012, shape: 'oval' },
    { x: 14.8,  z: 4.6,    w: 1.35, d: 1.35, op: 0.38, y: 0.012, shape: 'oval' },
    { x: -15.6, z: -3.95,  w: 1.35, d: 1.35, op: 0.38, y: 0.012, shape: 'oval' },
    { x: 15.6,  z: -3.95,  w: 1.35, d: 1.35, op: 0.38, y: 0.012, shape: 'oval' },
    { x: -3.85, z: -7.25,  w: 1.15, d: 1.15, op: 0.38, y: 0.012, shape: 'oval' },
    { x: 3.85,  z: -7.25,  w: 1.15, d: 1.15, op: 0.38, y: 0.012, shape: 'oval' },
    { x: 16.6,  z: -1.85,  w: 1.15, d: 1.15, op: 0.38, y: 0.016, shape: 'oval' },
    { x: 16.6,  z: 2.25,   w: 1.15, d: 1.15, op: 0.38, y: 0.016, shape: 'oval' },
    // 6 座界沿角墩、4 座前景雪护墩与 3 处出口门柱
    { x: -14.2, z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: 0.012, shape: 'rect' },
    { x: 14.2,  z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: 0.012, shape: 'rect' },
    { x: -14.2, z: 5.05,  w: 1.30, d: 1.30, op: 0.38, y: 0.012, shape: 'rect' },
    { x: 14.2,  z: 5.05,  w: 1.30, d: 1.30, op: 0.38, y: 0.012, shape: 'rect' },
    { x: -3.35, z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: 0.012, shape: 'rect' },
    { x: 3.35,  z: -5.85, w: 1.30, d: 1.30, op: 0.38, y: 0.012, shape: 'rect' },
    { x: -11.5, z: 5.05,  w: 1.18, d: 1.18, op: 0.40, y: 0.012, shape: 'rect' },
    { x: -7.2,  z: 5.05,  w: 1.18, d: 1.18, op: 0.40, y: 0.012, shape: 'rect' },
    { x: 7.2,   z: 5.05,  w: 1.18, d: 1.18, op: 0.40, y: 0.012, shape: 'rect' },
    { x: 11.5,  z: 5.05,  w: 1.18, d: 1.18, op: 0.40, y: 0.012, shape: 'rect' },
    { x: -18.4, z: -2.55, w: 1.35, d: 1.35, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: -18.4, z: -0.25, w: 1.35, d: 1.35, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: -18.4, z: 0.35,  w: 1.35, d: 1.35, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: -18.4, z: 2.65,  w: 1.35, d: 1.35, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: 18.5,  z: -1.15, w: 1.45, d: 1.45, op: 0.40, y: 0.016,  shape: 'rect' },
    { x: 18.5,  z: 1.55,  w: 1.45, d: 1.45, op: 0.40, y: 0.016,  shape: 'rect' },
  ];

  for (let i = 0; i < shadowSpecs.length; i++) {
    const s = shadowSpecs[i];
    const decal = H.createContactShadowDecal(tracker, {
      w: s.w,
      d: s.d,
      opacity: s.op,
      y: s.y,
      color: shadowColor,
      shape: s.shape,
    });
    decal.position.x = s.x;
    decal.position.z = s.z;
    if (s.ry) decal.rotation.y = s.ry;
    midGroup.add(decal);
    contactShadows.push({ decal, baseOp: s.op });
  }

  // ==========================================================================
  // R7：每帧动态联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  let lastPlayerX = null;
  let lastPlayerZ = null;

  function update(dt, elapsed, env = {}) {
    const safeElapsed = elapsed || 0;
    const wind = typeof env.windStrength === 'number' ? env.windStrength : 0.28;
    const sunF = typeof env.sunFactor === 'number' ? env.sunFactor : 1.0;
    const nightF = typeof env.nightFactor === 'number' ? env.nightFactor : 0;
    const flash = typeof env.lightningFlash === 'number' ? env.lightningFlash : 0;

    // 1. 外翼雪松枝簇与体积雪灌木随风轻曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(safeElapsed, env);
    }

    // 2. 哥特拱券石框昼夜/闪电响应
    for (let i = 0; i < gothicArches.length; i++) {
      gothicArches[i].update(safeElapsed, env);
    }

    // 3. 皇家蓝金演武战旗随风错相摆动
    const bannerStrength = 0.44 + wind * 1.55;
    for (let i = 0; i < drapedBanners.length; i++) {
      const item = drapedBanners[i];
      item.banner.sway(safeElapsed + item.phase, bannerStrength);
    }

    // 4. 雨天湿态冰水镜滩门控（晴天与干雪天严格 visible = false，仅雨天 rainIntensity >= 0.05 平滑淡入 + 主角踏水涟漪）
    const rain = typeof env.rainIntensity === 'number' ? env.rainIntensity : 0;
    const weatherStr = String(env.weather || '').toLowerCase();
    const isWet = weatherStr !== 'clear' && weatherStr !== 'snow' && rain >= 0.05;
    const wetBlend = isWet ? Math.min(1, (rain - 0.04) / 0.46) : 0;

    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    const playerMoved =
      hasPlayer &&
      (lastPlayerX === null || Math.hypot(env.playerX - lastPlayerX, env.playerZ - lastPlayerZ) > 0.04);

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      wp.puddle.visible = isWet;
      if (!isWet) {
        if (wp.puddle.material) wp.puddle.material.opacity = 0;
        if (wp.dampRimMat) wp.dampRimMat.opacity = 0;
        continue;
      }
      wp.puddle.update(safeElapsed, env);
      if (wp.puddle.material) {
        wp.puddle.material.opacity = Math.min(0.68, wp.baseOp * wetBlend);
      }
      if (wp.dampRimMat) {
        wp.dampRimMat.opacity *= wetBlend;
      }
      if (playerMoved && safeElapsed - wp.lastStepTime > 0.32) {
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
    if (hasPlayer) {
      lastPlayerX = env.playerX;
      lastPlayerZ = env.playerZ;
    }

    // 5. 接触阴影昼夜响应与覆雪/冰晶饰面微光
    const shadowScale = 0.76 + 0.24 * sunF;
    for (let i = 0; i < contactShadows.length; i++) {
      const cs = contactShadows[i];
      cs.decal.setOpacity(cs.baseOp * shadowScale);
    }
    sharedMats.snowCap.emissiveIntensity = Math.min(0.45, 0.05 + flash * 0.32);
    sharedMats.iceAccent.emissiveIntensity = Math.min(1.10, 0.22 + nightF * 0.42 + flash * 0.38);
  }

  function dispose() {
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
 * js/world3d/layers/training_field/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 阿斯拉 · 结界演武训练场 — 英雄级细致物品景、次级微细节与原著感微交互层（Props Layer）
 *
 * 严格遵循零模块导入、零新增点光源、全 Canvas 兜底、零每帧 GC 与全器物配接触阴影铁律：
 *   1. 精雕演武武器架（定制 LatheGeometry / ExtrudeGeometry 骑士练习长剑、冰晶仪典矛、实木魔杖与黄铜护手槽架）
 *   2. 符文地阵光环外圈雕石嵌纹与微颤冰青/淡金流光（与基底中心 (0, -0.35) 大阵同心协调）
 *   3. 碎冰击痕与斜插寒霜冰簇（含程序化霜裂剑痕贴图、斜插晶棱与交互冰波响应）
 *   4. 备战实木铸铁长椅 + 伴生雕花小茶几 + 精装《魔导演武守则》书堆（H.createDetailedBookstack）+ 温热备战茶组（H.createTeaServiceSet）
 *   5. 4 盏对称银蓝结界魔晶灯柱（H.createCarvedLanternPost，严格 withLight: false，晶核呼吸微颤）
 *   6. 4 座石砌寒霜花坛（H.createLayeredFoliageCluster flowerbed）、散落残雪/演武石砾/书笺（H.createGroundScatterCluster）与体积雪晶光尘
 *   7. 3 处严格位于 walkBounds 内且与所有既有出口/交互点间距 >= 2.4m 的原著感 [E] 微交互
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeCanvasTex(THREE, tracker, canvas) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 程序化绘制：冰上切磋弯弧碎冰击痕贴图（白砂浅裂 + 冰晶霜花边缘，无 DOM 自动降级 null） */
function createFrostScarTexture(THREE, tracker) {
  const sz = 512;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);

  const cx = sz * 0.5;
  const cy = sz * 0.5;

  // 外圈柔白寒霜晕染
  const aura = ctx.createRadialGradient(cx, cy, 24, cx, cy, 232);
  aura.addColorStop(0.0, 'rgba(186, 230, 253, 0.56)');
  aura.addColorStop(0.42, 'rgba(147, 197, 253, 0.28)');
  aura.addColorStop(0.78, 'rgba(238, 246, 255, 0.10)');
  aura.addColorStop(1.0, 'rgba(238, 246, 255, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, sz, sz);

  // 主弯弧剑气霜裂沟壑
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(22, 88, 235, 0.42)';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx - 26, cy + 54, 152, -Math.PI * 0.72, -Math.PI * 0.16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(147, 197, 253, 0.85)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx - 26, cy + 54, 152, -Math.PI * 0.72, -Math.PI * 0.16);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(244, 250, 255, 0.96)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx - 26, cy + 54, 152, -Math.PI * 0.70, -Math.PI * 0.18);
  ctx.stroke();

  // 放射状细微冰晶裂纹分支
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.76)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const ang = -Math.PI * 0.70 + t * (Math.PI * 0.52);
    const sx = cx - 26 + Math.cos(ang) * 152;
    const sy = cy + 54 + Math.sin(ang) * 152;
    const dir = (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 3) * 0.22);
    const len = 26 + (i % 4) * 14;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang + dir) * len, sy + Math.sin(ang + dir) * len);
    ctx.stroke();
  }
  ctx.restore();

  return finalizeCanvasTex(THREE, tracker, canvas);
}

/**
 * 1. 英雄道具①：精雕阿斯拉演武武器架
 *    定制立体菱形中脊长剑（配皮革/黄铜护鞘托靴）+ LatheGeometry 冰晶仪典矛 & 加粗镶金演武长杖 + 黄铜护手槽架
 */
function createDiamondSwordBladeGeo(THREE, tracker) {
  // 立体菱形中脊折面剑身（剑肩 y=1.04 向下优雅收束至底部剑尖 y=0.03，独立分面法线呈现锋利折光中脊）
  const sections = [
    { y: 1.04, hw: 0.032, hd: 0.015 },
    { y: 0.84, hw: 0.029, hd: 0.0135 },
    { y: 0.50, hw: 0.025, hd: 0.0115 },
    { y: 0.24, hw: 0.019, hd: 0.0090 },
    { y: 0.12, hw: 0.011, hd: 0.0055 },
  ];
  const tip = [0, 0.03, 0];
  const positions = [];
  const pushTri = (a, b, c) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const ringPts = (s) => [
    [-s.hw, s.y, 0],
    [0, s.y, s.hd],
    [s.hw, s.y, 0],
    [0, s.y, -s.hd],
  ];

  // 顶面封口（衔接剑格下沿）
  const topR = ringPts(sections[0]);
  pushTri(topR[0], topR[1], topR[2]);
  pushTri(topR[0], topR[2], topR[3]);

  // 4 道立体菱形折面沿剑身向下收束
  for (let i = 0; i < sections.length - 1; i++) {
    const r0 = ringPts(sections[i]);
    const r1 = ringPts(sections[i + 1]);
    for (let k = 0; k < 4; k++) {
      const kn = (k + 1) % 4;
      pushTri(r0[k], r1[k], r1[kn]);
      pushTri(r0[k], r1[kn], r0[kn]);
    }
  }

  // 底部四棱剑尖收束三角面
  const botR = ringPts(sections[sections.length - 1]);
  for (let k = 0; k < 4; k++) {
    const kn = (k + 1) % 4;
    pushTri(botR[k], tip, botR[kn]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

function buildOrnateWeaponRack(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  root.name = 'asra_training_weapon_rack';

  // 接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 3.05,
    d: 1.32,
    opacity: 0.46,
    y: 0.008,
    color: 0x101c34,
    shape: 'rect',
  });
  shadow.userData.isContactShadow = true;
  root.add(shadow);

  // 左右阶梯雪瓷石脚与锻铁卷花 A 字立架
  const trestleFootGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.14, 0.76));
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.11, 1.72, 0.11));
  const topCapGeo = tracker.geo(new THREE.OctahedronGeometry(0.11, 0));

  [-1.14, 1.14].forEach((sx) => {
    const foot = new THREE.Mesh(trestleFootGeo, mats.porcelainStone);
    foot.position.set(sx, 0.07, 0);
    foot.receiveShadow = true;
    foot.castShadow = true;

    const frontLeg = new THREE.Mesh(postGeo, mats.walnut);
    frontLeg.position.set(sx, 0.96, 0.14);
    frontLeg.rotation.x = -0.11;
    frontLeg.castShadow = true;
    frontLeg.receiveShadow = true;

    const backLeg = new THREE.Mesh(postGeo, mats.walnut);
    backLeg.position.set(sx, 0.96, -0.14);
    backLeg.rotation.x = 0.11;
    backLeg.castShadow = true;
    backLeg.receiveShadow = true;

    // 侧方铸铁卷花支撑弧
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.18, -0.32),
      new THREE.Vector3(sx, 0.44, -0.18),
      new THREE.Vector3(sx, 0.44, 0.18),
      new THREE.Vector3(sx, 0.18, 0.32),
    ]);
    const scroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 14, 0.022, 6, false)), mats.iron);
    scroll.castShadow = true;

    const finial = new THREE.Mesh(topCapGeo, mats.gold);
    finial.scale.set(0.82, 1.45, 0.82);
    finial.position.set(sx, 1.92, 0);
    finial.castShadow = true;

    root.add(foot, frontLeg, backLeg, scroll, finial);
  });

  // 上中下胡桃木横梁 + 皇家蓝纹饰牌 + 黄铜护手槽架
  const lowTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.10, 0.48)), mats.walnut);
  lowTray.position.set(0, 0.24, 0);
  lowTray.receiveShadow = true;
  lowTray.castShadow = true;

  const midBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.34, 0.09, 0.12)), mats.walnut);
  midBar.position.set(0, 1.35, 0.0);
  midBar.castShadow = true;
  midBar.receiveShadow = true;

  const topCrestBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.46, 0.12, 0.18)), mats.walnut);
  topCrestBar.position.set(0, 1.78, 0);
  topCrestBar.castShadow = true;
  topCrestBar.receiveShadow = true;

  // 黄铜护手托槽横轨（前表面 z=0.1425 与顶面 y=1.3945 精准承托剑身背部与护手下沿，彻底错开 midBar z∈[-0.06,+0.06]！）
  const brassRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.18, 0.045, 0.085)), mats.gold);
  brassRail.position.set(0, 1.372, 0.10);
  brassRail.castShadow = true;
  root.add(lowTray, midBar, topCrestBar, brassRail);

  const notchGeo = tracker.geo(new THREE.BoxGeometry(0.036, 0.08, 0.115));
  const notchXs = [-1.03, -0.725, -0.415, -0.09, 0.22, 0.51, 0.795, 1.05];
  for (let n = 0; n < notchXs.length; n++) {
    const notch = new THREE.Mesh(notchGeo, mats.gold);
    notch.position.set(notchXs[n], 1.395, 0.155);
    root.add(notch);
  }

  // 顶额倒角哥特盾徽（皇家蓝盾牌 + 香槟金镶边与冰晶纹章，取代扁平八面体）
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, -0.22);
  shieldShape.quadraticCurveTo(0.18, -0.10, 0.17, 0.14);
  shieldShape.lineTo(0.13, 0.20);
  shieldShape.lineTo(-0.13, 0.20);
  shieldShape.lineTo(-0.17, 0.14);
  shieldShape.quadraticCurveTo(-0.18, -0.10, 0, -0.22);
  shieldShape.closePath();
  const crestShieldGeo = tracker.geo(new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  }));
  crestShieldGeo.center();
  const crestShield = new THREE.Mesh(crestShieldGeo, mats.royalBlue);
  crestShield.position.set(0, 1.82, 0.105);

  const crestRim = new THREE.Mesh(crestShieldGeo, mats.gold);
  crestRim.scale.set(1.12, 1.10, 0.72);
  crestRim.position.set(0, 1.82, 0.095);

  const crestEmblem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.065, 0.065, 0.024, 6)), mats.gold);
  crestEmblem.rotation.x = Math.PI * 0.5;
  crestEmblem.position.set(0, 1.84, 0.132);
  root.add(crestRim, crestShield, crestEmblem);

  // --- 3 柄定制立体菱形中脊阿斯拉骑士练习长剑（横护手收窄 ~19%、槽距拓宽至 0.31m 并错开挂高，绝不粘连！）---
  const bladeGeo = createDiamondSwordBladeGeo(THREE, tracker);
  const fullerGeo = tracker.geo(new THREE.BoxGeometry(0.012, 0.54, 0.025));

  // 底部皮革护鞘托靴 + 黄铜剑尖护靴箍（稳托收束剑尖并优雅落于下托槽）
  const scabbardBootGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.00),
    new THREE.Vector2(0.015, 0.045),
    new THREE.Vector2(0.023, 0.12),
    new THREE.Vector2(0.027, 0.21),
    new THREE.Vector2(0.024, 0.22),
  ], 8));
  const chapeTipGeo = tracker.geo(new THREE.ConeGeometry(0.018, 0.055, 8));
  const chapeCollarGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.006, 6, 14));
  const throatCollarGeo = tracker.geo(new THREE.BoxGeometry(0.072, 0.032, 0.038));

  const gripProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.030, 0.018),
    new THREE.Vector2(0.018, 0.045),
    new THREE.Vector2(0.020, 0.14),
    new THREE.Vector2(0.022, 0.24),
    new THREE.Vector2(0.018, 0.27),
  ];
  const gripGeo = tracker.geo(new THREE.LatheGeometry(gripProfile, 12));
  // 香槟金横护手较初版 0.24m 收窄 ~21% 至 0.188m，端球 r=0.017m 落位于 ±0.096m（总宽 0.226m < 槽距 0.310m，净空 8.4cm）
  const guardGeo = tracker.geo(new THREE.BoxGeometry(0.188, 0.028, 0.038));
  const guardCenterGeo = tracker.geo(new THREE.BoxGeometry(0.054, 0.042, 0.046));
  const guardTipGeo = tracker.geo(new THREE.SphereGeometry(0.017, 10, 8));
  const pommelGeo = tracker.geo(new THREE.OctahedronGeometry(0.034, 0));

  const swordXs = [-0.88, -0.57, -0.26];
  const swordRestZ = 0.195;
  const swordRestBaseGeo = tracker.geo(new THREE.BoxGeometry(0.115, 0.058, 0.11));
  const swordRestRimGeo = tracker.geo(new THREE.BoxGeometry(0.125, 0.016, 0.12));
  const swordRigs = [];
  for (let i = 0; i < 3; i++) {
    // 底部深棕实心横木顶面 (y=0.29) 前排专属胡桃木镶黄铜剑尖托槽（z=0.195，使剑身完全靠于黄铜槽前、零切穿 midBar）
    const restBase = new THREE.Mesh(swordRestBaseGeo, mats.walnut);
    restBase.position.set(swordXs[i], 0.319, swordRestZ);
    restBase.castShadow = true;
    restBase.receiveShadow = true;
    const restRim = new THREE.Mesh(swordRestRimGeo, mats.gold);
    restRim.position.set(swordXs[i], 0.348, swordRestZ);
    root.add(restBase, restRim);

    const sg = new THREE.Group();
    sg.name = `rack_training_sword_${i}`;

    const blade = new THREE.Mesh(bladeGeo, mats.steelBlade);
    blade.castShadow = true;
    blade.receiveShadow = true;

    const fuller = new THREE.Mesh(fullerGeo, mats.iron);
    fuller.position.y = 0.72;

    const throat = new THREE.Mesh(throatCollarGeo, mats.gold);
    throat.position.y = 1.03;

    const boot = new THREE.Mesh(scabbardBootGeo, mats.leather);
    boot.scale.set(1.22, 1.0, 0.68);
    boot.position.y = 0.02;
    boot.castShadow = true;
    const chapeTip = new THREE.Mesh(chapeTipGeo, mats.gold);
    chapeTip.rotation.x = Math.PI;
    chapeTip.position.y = 0.018;
    const chapeBand = new THREE.Mesh(chapeCollarGeo, mats.gold);
    chapeBand.rotation.x = Math.PI * 0.5;
    chapeBand.scale.set(1.24, 0.70, 1.0);
    chapeBand.position.y = 0.22;

    const guardGroup = new THREE.Group();
    guardGroup.name = `sword_guard_${i}`;
    guardGroup.position.y = 1.06;
    const guard = new THREE.Mesh(guardGeo, mats.gold);
    guard.castShadow = true;
    const guardCenter = new THREE.Mesh(guardCenterGeo, mats.gold);
    const tipL = new THREE.Mesh(guardTipGeo, mats.gold);
    tipL.position.set(-0.096, 0, 0);
    const tipR = new THREE.Mesh(guardTipGeo, mats.gold);
    tipR.position.set(0.096, 0, 0);
    guardGroup.add(guard, guardCenter, tipL, tipR);

    const grip = new THREE.Mesh(gripGeo, mats.leather);
    grip.position.y = 1.075;
    grip.castShadow = true;

    const pommel = new THREE.Mesh(pommelGeo, mats.gold);
    pommel.position.y = 1.37;

    sg.add(blade, fuller, throat, boot, chapeTip, chapeBand, guardGroup, grip, pommel);
    // 全部 3 把长剑按剑尖精确坐实托槽顶面（baseY=0.356，零悬空）、护手下沿稳压黄铜托轨 y=1.395、剑身靠于槽前零切穿 midBar
    const baseY = 0.356;
    sg.position.set(swordXs[i], baseY, swordRestZ);
    sg.rotation.x = -0.036;
    root.add(sg);
    swordRigs.push({ group: sg, baseY });
  }

  // --- 2 柄 LatheGeometry + 晶体矛头 冰晶仪典矛 ---
  const spearShaftProfile = [
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.026, 0.16),
    new THREE.Vector2(0.022, 1.15),
    new THREE.Vector2(0.027, 1.54),
    new THREE.Vector2(0.036, 1.62),
    new THREE.Vector2(0.018, 1.68),
  ];
  const spearShaftGeo = tracker.geo(new THREE.LatheGeometry(spearShaftProfile, 10));
  const spearHeadGeo = tracker.geo(new THREE.OctahedronGeometry(0.088, 0));
  const spearFlangeGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.028, 0.028));

  const iceCrystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbfe9ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.56,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.90,
  }));

  const spearRigs = [];
  for (let i = 0; i < 2; i++) {
    const spg = new THREE.Group();
    const shaft = new THREE.Mesh(spearShaftGeo, mats.porcelainStone);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    const collar = new THREE.Mesh(spearFlangeGeo, mats.gold);
    collar.position.y = 1.64;
    const tassel = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.048, 0.18, 8)), mats.royalBlue);
    tassel.position.set(0, 1.50, 0.03);
    const head = new THREE.Mesh(spearHeadGeo, iceCrystalMat);
    head.scale.set(0.68, 2.55, 0.48);
    head.position.y = 1.88;

    spg.add(shaft, collar, tassel, head);
    const sx = 0.08 + i * 0.28;
    spg.position.set(sx, 0.295, 0.205);
    spg.rotation.x = -0.036;
    root.add(spg);
    spearRigs.push({ group: spg, baseY: 0.295 });
  }

  // --- 2 柄加粗实木镶香槟金杖箍与端帽演武长杖（直径强化 ~48%，增补三道香槟金杖箍、黄铜底端帽与托晶冠座）---
  const wandProfile = [
    new THREE.Vector2(0.022, 0.08),
    new THREE.Vector2(0.034, 0.24),
    new THREE.Vector2(0.028, 0.78),
    new THREE.Vector2(0.026, 1.38),
    new THREE.Vector2(0.038, 1.49),
    new THREE.Vector2(0.028, 1.56),
  ];
  const wandGeo = tracker.geo(new THREE.LatheGeometry(wandProfile, 12));
  const wandEndCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.008, 0.00),
    new THREE.Vector2(0.025, 0.035),
    new THREE.Vector2(0.030, 0.10),
    new THREE.Vector2(0.026, 0.13),
  ], 12));
  const wandBandSleeveGeo = tracker.geo(new THREE.CylinderGeometry(0.033, 0.033, 0.055, 12));
  const wandBandRimGeo = tracker.geo(new THREE.TorusGeometry(0.035, 0.007, 6, 16));
  const wandCrownCupGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.028, 0.085, 10));
  const wandGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.072, 0));
  const wandRingGeo = tracker.geo(new THREE.TorusGeometry(0.102, 0.013, 8, 20));

  const wandGems = [];
  for (let i = 0; i < 2; i++) {
    const wg = new THREE.Group();
    wg.name = `rack_training_staff_${i}`;
    const body = new THREE.Mesh(wandGeo, mats.oak);
    body.castShadow = true;
    body.receiveShadow = true;

    const endCap = new THREE.Mesh(wandEndCapGeo, mats.gold);
    endCap.castShadow = true;

    // 3 道香槟金杖箍（握柄下箍 / 中段饰箍 / 上颈承托箍）
    const bandYs = [0.42, 0.94, 1.44];
    for (let b = 0; b < bandYs.length; b++) {
      const sleeve = new THREE.Mesh(wandBandSleeveGeo, mats.gold);
      sleeve.position.y = bandYs[b];
      const rimTop = new THREE.Mesh(wandBandRimGeo, mats.gold);
      rimTop.rotation.x = Math.PI * 0.5;
      rimTop.position.y = bandYs[b] + 0.028;
      const rimBot = new THREE.Mesh(wandBandRimGeo, mats.gold);
      rimBot.rotation.x = Math.PI * 0.5;
      rimBot.position.y = bandYs[b] - 0.028;
      wg.add(sleeve, rimTop, rimBot);
    }

    const crownCup = new THREE.Mesh(wandCrownCupGeo, mats.gold);
    crownCup.position.y = 1.56;
    const ring = new THREE.Mesh(wandRingGeo, mats.gold);
    ring.position.y = 1.68;
    const gem = new THREE.Mesh(wandGemGeo, iceCrystalMat);
    gem.position.y = 1.68;

    wg.add(body, endCap, crownCup, ring, gem);
    wg.position.set(0.66 + i * 0.27, 0.295, 0.208);
    wg.rotation.x = -0.036;
    root.add(wg);
    wandGems.push(gem);
  }

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const rackHaloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let rackHalo = null;
  if (rackHaloMat) {
    rackHalo = new THREE.Sprite(rackHaloMat);
    rackHalo.position.set(0.18, 1.95, 0.08);
    rackHalo.scale.set(1.8, 1.1, 1);
    root.add(rackHalo);
  }

  let inspectPulse = 0;

  return {
    group: root,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      inspectPulse = Math.max(0, inspectPulse - dt * 0.65);
      const lift = Math.sin(inspectPulse * Math.PI);
      const nightF = (env && env.nightFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;

      // 领衔练习剑与冰晶仪典矛响应交互微颤轻升
      swordRigs[1].group.position.y = swordRigs[1].baseY + lift * 0.14;
      spearRigs[0].group.position.y = spearRigs[0].baseY + lift * 0.11;

      for (let i = 0; i < wandGems.length; i++) {
        wandGems[i].rotation.y = elapsed * (1.2 + lift * 3.0) + i;
      }

      iceCrystalMat.emissiveIntensity = Math.min(1.30, 0.48 + nightF * 0.32 + lift * 0.48 + flash * 0.28);
      if (rackHaloMat && rackHalo) {
        rackHaloMat.opacity = Math.min(0.46, 0.12 + nightF * 0.16 + lift * 0.24);
        const sc = 1.65 + lift * 0.72;
        rackHalo.scale.set(sc, sc * 0.62, 1);
      }
    },
  };
}

/**
 * 2. 英雄道具②：平滑 64 段倒角雕石嵌纹椭圆环与微颤冰青/淡金流光
 *    连续扫掠平滑贴砂石环（rx=5.18 / rz=4.72），零 16 边直条与凸起方贴纸，与基底霜阵完美同心
 */
function buildOuterRuneStoneRing(THREE, tracker, mats) {
  const root = new THREE.Group();
  root.position.set(0, 0.018, -0.35);

  const rx = 5.18;
  const rz = 4.72;
  const segCount = 64;

  // 连续 64 段倒角石雕椭圆截面扫掠体（内斜面 -> 平面石顶 -> 外斜面，完全平滑无折角）
  const profile = [
    { dr: -0.22, y: 0.000 },
    { dr: -0.17, y: 0.022 },
    { dr: 0.17,  y: 0.022 },
    { dr: 0.22,  y: 0.000 },
  ];
  const pCount = profile.length;
  const ringPos = [];
  const ringUvs = [];
  const ringIdx = [];
  for (let i = 0; i <= segCount; i++) {
    const u = i / segCount;
    const ang = u * Math.PI * 2;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    // 椭圆单位外法向
    let nx = c / rx;
    let nz = s / rz;
    const nLen = Math.hypot(nx, nz) || 1;
    nx /= nLen;
    nz /= nLen;
    const bx = c * rx;
    const bz = s * rz;
    for (let k = 0; k < pCount; k++) {
      const pt = profile[k];
      ringPos.push(bx + nx * pt.dr, pt.y, bz + nz * pt.dr);
      ringUvs.push(u * 12, k / (pCount - 1));
    }
    if (i < segCount) {
      for (let k = 0; k < pCount - 1; k++) {
        const a = i * pCount + k;
        const b = a + 1;
        const d = (i + 1) * pCount + k;
        const e = d + 1;
        ringIdx.push(a, d, b, b, d, e);
      }
    }
  }
  const stoneRingGeo = tracker.geo(new THREE.BufferGeometry());
  stoneRingGeo.setAttribute('position', new THREE.Float32BufferAttribute(ringPos, 3));
  stoneRingGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ringUvs, 2));
  stoneRingGeo.setIndex(ringIdx);
  stoneRingGeo.computeVertexNormals();
  const stoneRingMesh = new THREE.Mesh(stoneRingGeo, mats.porcelainStone);
  stoneRingMesh.receiveShadow = true;
  root.add(stoneRingMesh);

  // 连续 64 段嵌入式香槟金细铜嵌线（紧贴雕石表面 y=0.024，精细勾勒演武界环）
  const inlayPos = [];
  const inlayIdx = [];
  const inlayHalfW = 0.028;
  for (let i = 0; i <= segCount; i++) {
    const ang = (i / segCount) * Math.PI * 2;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    let nx = c / rx;
    let nz = s / rz;
    const nLen = Math.hypot(nx, nz) || 1;
    nx /= nLen;
    nz /= nLen;
    const bx = c * rx;
    const bz = s * rz;
    inlayPos.push(bx - nx * inlayHalfW, 0.0245, bz - nz * inlayHalfW);
    inlayPos.push(bx + nx * inlayHalfW, 0.0245, bz + nz * inlayHalfW);
    if (i < segCount) {
      const base = i * 2;
      inlayIdx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }
  const inlayGeo = tracker.geo(new THREE.BufferGeometry());
  inlayGeo.setAttribute('position', new THREE.Float32BufferAttribute(inlayPos, 3));
  inlayGeo.setIndex(inlayIdx);
  inlayGeo.computeVertexNormals();
  const inlayMesh = new THREE.Mesh(inlayGeo, mats.gold);
  root.add(inlayMesh);

  // 12 枚平嵌式圆形铜饰方位锚钉（与石面齐平，告别棱角方贴纸）
  const rivetGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.095, 0.008, 12));
  const rivetBlueGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.052, 0.010, 12));
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const kx = Math.cos(ang) * rx;
    const kz = Math.sin(ang) * rz;
    const rivet = new THREE.Mesh(rivetGeo, mats.gold);
    rivet.position.set(kx, 0.024, kz);
    const jewel = new THREE.Mesh(rivetBlueGeo, i % 3 === 0 ? mats.royalBlue : mats.ashlarStone);
    jewel.position.set(kx, 0.025, kz);
    root.add(rivet, jewel);
  }

  // 椭圆流光着色器细带（冰青 × 淡金顺逆交替微辉，贴合雕石内槽）
  const segRing = 96;
  const innerR = 0.968;
  const outerR = 1.032;
  const verts = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segRing; i++) {
    const u = i / segRing;
    const ang = u * Math.PI * 2;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    verts.push(c * rx * innerR, 0.027, s * rz * innerR);
    uvs.push(u, 0);
    verts.push(c * rx * outerR, 0.027, s * rz * outerR);
    uvs.push(u, 1);
    if (i < segRing) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const flowGeo = tracker.geo(new THREE.BufferGeometry());
  flowGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  flowGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  flowGeo.setIndex(indices);

  const flowMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0.72 },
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
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        float radial = 1.0 - abs(vUv.y - 0.5) * 2.0;
        radial = pow(max(0.0, radial), 2.1);
        float w1 = 0.5 + 0.5 * sin(vUv.x * 50.265 - uTime * 2.0);
        float w2 = 0.5 + 0.5 * sin(vUv.x * 100.53 + uTime * 2.8);
        float ticks = pow(max(0.0, cos(vUv.x * 75.398)), 10.0);
        vec3 cyan = vec3(0.576, 0.773, 0.992);
        vec3 gold = vec3(0.898, 0.757, 0.420);
        vec3 col = mix(cyan, gold, 0.28 + 0.42 * w2);
        float a = radial * (0.14 + 0.26 * w1 + 0.18 * ticks) * uBoost;
        gl_FragColor = vec4(col, min(0.76, a));
      }
    `,
  }));
  const flowMesh = new THREE.Mesh(flowGeo, flowMat);
  flowMesh.renderOrder = 2;
  root.add(flowMesh);

  return {
    group: root,
    update(elapsed, env) {
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;
      flowMat.uniforms.uTime.value = elapsed;
      flowMat.uniforms.uBoost.value = 0.72 + duskF * 0.28 + nightF * 0.58 + flash * 0.75;
    },
  };
}

/**
 * 3. 英雄道具③：碎冰击痕与斜插寒霜冰簇（支持交互霜波激发）
 */
function buildFrostScarCluster(THREE, tracker, H, worldTex, mats, { scale = 1.0, interactive = true } = {}) {
  const root = new THREE.Group();

  // 接地接触阴影
  const shadow = H.createContactShadowDecal(tracker, {
    w: 2.15 * scale,
    d: 1.85 * scale,
    opacity: 0.34,
    y: 0.006,
    color: 0x101c34,
    shape: 'oval',
  });
  root.add(shadow);

  // 弯弧碎冰击痕贴花（带无 DOM 纯色降级）
  const scarTex = createFrostScarTexture(THREE, tracker);
  const scarMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(scarTex ? { map: scarTex } : {}),
    color: 0xcbe8ff,
    transparent: true,
    opacity: scarTex ? 0.88 : 0.38,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  }));
  const scarMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.35 * scale, 2.15 * scale)), scarMat);
  scarMesh.rotation.x = -Math.PI * 0.5;
  scarMesh.position.y = 0.018;
  scarMesh.renderOrder = 2;
  root.add(scarMesh);

  // 3.1 柔和凝霜雪裙底座（有机交叠低矮雪丘，让寒霜晶刃自然破雪而出，绝不裸插光秃砂面）
  const snowSkirtMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef6ff,
    roughness: 0.62,
    metalness: 0.02,
    emissive: new THREE.Color(0xcbe8ff),
    emissiveIntensity: 0.08,
  }));
  const snowMoundGeo = tracker.geo(new THREE.SphereGeometry(0.46 * scale, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const skirtSpecs = [
    { x: 0.02,  z: 0.0,   sx: 1.55, sy: 0.28, sz: 1.38, ry: 0.2 },
    { x: -0.34, z: 0.16,  sx: 1.05, sy: 0.22, sz: 0.92, ry: 1.1 },
    { x: 0.36,  z: 0.08,  sx: 1.00, sy: 0.20, sz: 0.88, ry: -0.6 },
    { x: -0.08, z: -0.30, sx: 0.96, sy: 0.19, sz: 0.86, ry: 0.8 },
  ];
  for (let i = 0; i < skirtSpecs.length; i++) {
    const sk = skirtSpecs[i];
    const mound = new THREE.Mesh(snowMoundGeo, snowSkirtMat);
    mound.position.set(sk.x * scale, 0.004, sk.z * scale);
    mound.scale.set(sk.sx, sk.sy, sk.sz);
    mound.rotation.y = sk.ry;
    mound.receiveShadow = true;
    root.add(mound);
  }

  // 3.2 多面削切寒霜冰晶刃簇（flatShading 棱面折光 + 六棱锥顶 LatheGeometry 晶体）
  const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd4f1ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.48,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    flatShading: true,
    transparent: true,
    opacity: 0.90,
  }));

  function createFacetedShardGeo(r, h) {
    const pts = [
      new THREE.Vector2(r * 0.84, 0.0),
      new THREE.Vector2(r * 1.04, h * 0.22),
      new THREE.Vector2(r * 0.88, h * 0.68),
      new THREE.Vector2(r * 0.42, h * 0.86),
      new THREE.Vector2(0.004,    h),
    ];
    const g = new THREE.LatheGeometry(pts, 6);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  const shardSpecs = [
    { x: 0.04,  z: -0.02, r: 0.135, h: 0.82, rx: 0.30,  rz: -0.24 },
    { x: -0.24, z: 0.12,  r: 0.108, h: 0.60, rx: 0.38,  rz: 0.26 },
    { x: 0.28,  z: 0.08,  r: 0.098, h: 0.54, rx: -0.24, rz: -0.40 },
    { x: -0.10, z: -0.24, r: 0.092, h: 0.48, rx: -0.36, rz: 0.18 },
    { x: 0.19,  z: -0.20, r: 0.080, h: 0.40, rx: 0.20,  rz: -0.48 },
    { x: -0.34, z: -0.08, r: 0.072, h: 0.34, rx: -0.18, rz: 0.44 },
  ];
  const crystalMeshes = [];
  for (let i = 0; i < shardSpecs.length; i++) {
    const sp = shardSpecs[i];
    const geo = createFacetedShardGeo(sp.r * scale, sp.h * scale);
    const mesh = new THREE.Mesh(geo, crystalMat);
    mesh.position.set(sp.x * scale, 0.02 * scale, sp.z * scale);
    mesh.rotation.set(sp.rx, i * 0.92, sp.rz);
    mesh.castShadow = true;
    root.add(mesh);
    crystalMeshes.push(mesh);
  }

  // 散落于雪裙外沿的锋锐多面碎冰碴
  const chipGeo = tracker.geo(new THREE.TetrahedronGeometry(0.075 * scale, 0));
  const chipCoords = [
    [-0.56, 0.24, 0.95], [-0.40, -0.32, 1.05], [0.54, 0.26, 0.88],
    [0.46, -0.34, 0.98], [0.06, 0.48, 0.90], [-0.18, 0.42, 0.78],
    [0.68, -0.06, 0.72],
  ];
  for (let i = 0; i < chipCoords.length; i++) {
    const [cx, cz, sc] = chipCoords[i];
    const chip = new THREE.Mesh(chipGeo, crystalMat);
    chip.scale.set(sc * 1.35, sc * 0.42, sc * 0.92);
    chip.position.set(cx * scale, 0.028 * scale, cz * scale);
    chip.rotation.set(0.35 + i * 0.2, i * 1.15, 0.22);
    root.add(chip);
  }

  // 霜气柔光 Halo 与交互扩张冰环
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const mistMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let mistSprite = null;
  if (mistMat) {
    mistSprite = new THREE.Sprite(mistMat);
    mistSprite.position.set(0, 0.34 * scale, 0);
    mistSprite.scale.set(1.65 * scale, 1.10 * scale, 1);
    root.add(mistSprite);
  }

  let ringMesh = null;
  let ringMat = null;
  if (interactive) {
    ringMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    ringMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.62, 28)), ringMat);
    ringMesh.rotation.x = -Math.PI * 0.5;
    ringMesh.position.y = 0.04;
    ringMesh.visible = false;
    root.add(ringMesh);
  }

  let pulseT = 0;

  return {
    group: root,
    triggerInspect() {
      pulseT = 1.0;
    },
    update(dt, elapsed, env) {
      pulseT = Math.max(0, pulseT - dt * 0.72);
      const nightF = (env && env.nightFactor) || 0;
      const flash = (env && env.lightningFlash) || 0;
      const shimmer = 0.92 + 0.08 * Math.sin(elapsed * 2.4);

      crystalMat.emissiveIntensity = Math.min(1.30, (0.42 + nightF * 0.34) * shimmer + pulseT * 0.52 + flash * 0.28);
      if (mistMat && mistSprite) {
        mistMat.opacity = Math.min(0.50, (0.18 + nightF * 0.16) * shimmer + pulseT * 0.24);
        const sc = (1.55 + pulseT * 0.75) * scale;
        mistSprite.scale.set(sc, sc * 0.68, 1);
      }
      if (ringMesh && ringMat) {
        if (pulseT > 0.01) {
          ringMesh.visible = true;
          const prog = 1.0 - pulseT;
          const rSc = 0.55 + prog * 2.45;
          ringMesh.scale.set(rSc, rSc, 1);
          ringMat.opacity = pulseT * 0.78;
        } else {
          ringMesh.visible = false;
        }
      }
    },
  };
}

/**
 * 4. 英雄道具④：备战实木铸铁长椅 + 伴生雕花茶几 + 精装《魔导演武守则》书堆 + 温热备战茶组
 *    全量子网强制 castShadow = true & receiveShadow = true，独立接地接触阴影组含四腿独立 AO 压暗贴片，
 *    白色小茶几沿 X 向左外移 0.36m 并与右侧深棕木长椅拉开 ~0.29m 通透间隙。
 */
function buildWarmupBenchAndTeaNook(THREE, tracker, H, worldTex, mats) {
  const root = new THREE.Group();
  root.name = 'prep_bench_tea_codex';

  const shadowGroup = new THREE.Group();
  shadowGroup.name = 'prep_bench_tea_codex_contact_shadows';

  const addGroundAoDecal = (parent, opts) => {
    const decal = H.createContactShadowDecal(tracker, opts);
    decal.renderOrder = 3;
    decal.userData.isContactShadow = true;
    parent.add(decal);
    return decal;
  };

  // --- 4A. 备战实木铸铁长椅（位于局部 (0.80, 0, 0.06)，与左侧茶几拉开清晰透气间隙）---
  const bench = new THREE.Group();
  bench.name = 'prep_bench';
  bench.position.set(0.80, 0, 0.06);
  bench.rotation.y = Math.PI - 0.10;

  // 长椅底座与 4 条铸铁腿正下方独立接地接触影 / AO 贴片（位于独立阴影组，避免透明片自投硬影）
  const benchShadowPivot = new THREE.Group();
  benchShadowPivot.position.copy(bench.position);
  benchShadowPivot.rotation.copy(bench.rotation);
  addGroundAoDecal(benchShadowPivot, {
    w: 2.34,
    d: 1.08,
    opacity: 0.56,
    y: 0.015,
    color: 0x0d172c,
    shape: 'rect',
  });
  const benchCastSoft = addGroundAoDecal(benchShadowPivot, {
    w: 2.12,
    d: 0.94,
    opacity: 0.32,
    y: 0.014,
    color: 0x101c34,
    shape: 'oval',
  });
  benchCastSoft.position.set(-0.20, 0.014, 0.14);

  // 两侧精致铸铁曲线卷花腿架、加强底脚垫、优雅弧形卷草扶手与香槟金铆钉（彻底告别生硬直方铁棍腿！）
  const legFrontCurve = (lx) => new THREE.CatmullRomCurve3([
    new THREE.Vector3(lx, 0.02, 0.25),
    new THREE.Vector3(lx, 0.14, 0.21),
    new THREE.Vector3(lx, 0.32, 0.23),
    new THREE.Vector3(lx, 0.46, 0.20),
  ]);
  const legBackCurve = (lx) => new THREE.CatmullRomCurve3([
    new THREE.Vector3(lx, 0.02, -0.25),
    new THREE.Vector3(lx, 0.16, -0.20),
    new THREE.Vector3(lx, 0.34, -0.21),
    new THREE.Vector3(lx, 0.47, -0.20),
  ]);
  const benchFootPadGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.068, 0.028, 10));
  [-0.86, 0.86].forEach((lx) => {
    const legF = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legFrontCurve(lx), 12, 0.032, 8, false)), mats.iron);
    const footF = new THREE.Mesh(benchFootPadGeo, mats.gold);
    footF.position.set(lx, 0.014, 0.25);

    const legB = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legBackCurve(lx), 12, 0.032, 8, false)), mats.iron);
    const footB = new THREE.Mesh(benchFootPadGeo, mats.gold);
    footB.position.set(lx, 0.014, -0.25);

    // 每条铸铁椅腿正下方紧凑深邃 AO 接地贴片
    [0.24, -0.24].forEach((lz) => {
      const legAo = addGroundAoDecal(benchShadowPivot, {
        w: 0.36,
        d: 0.36,
        opacity: 0.64,
        y: 0.016,
        color: 0x0a1224,
        shape: 'oval',
      });
      legAo.position.set(lx, 0.016, lz);
    });

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.45, 0.22),
      new THREE.Vector3(lx, 0.67, 0.26),
      new THREE.Vector3(lx, 0.69, 0.04),
      new THREE.Vector3(lx, 0.68, -0.15),
      new THREE.Vector3(lx, 0.96, -0.28),
    ]);
    const armScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 18, 0.026, 8, false)), mats.iron);

    // 侧框铁艺 S 形雕花加强卷草（替代生硬水平方条）
    const sideScrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.16, 0.20),
      new THREE.Vector3(lx, 0.28, 0.08),
      new THREE.Vector3(lx, 0.24, -0.06),
      new THREE.Vector3(lx, 0.18, -0.20),
    ]);
    const sideScroll = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sideScrollCurve, 14, 0.018, 6, false)), mats.iron);

    const rivet = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 8, 8)), mats.gold);
    rivet.position.set(lx, 0.67, 0.26);
    const backTip = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 8, 8)), mats.gold);
    backTip.position.set(lx, 0.96, -0.28);

    bench.add(legF, footF, legB, footB, armScroll, sideScroll, rivet, backTip);
  });
  shadowGroup.add(benchShadowPivot);

  // 温润倒角实木座板（3 条）与微仰雕花靠背木条（2 条 + 中央香槟金星徽支撑肋）
  const seatSlatGeo = tracker.geo(new THREE.BoxGeometry(1.94, 0.052, 0.145));
  for (let s = 0; s < 3; s++) {
    const slat = new THREE.Mesh(seatSlatGeo, mats.oak);
    slat.position.set(0, 0.47, -0.15 + s * 0.16);
    bench.add(slat);
  }
  const backSlatGeo = tracker.geo(new THREE.BoxGeometry(1.94, 0.125, 0.044));
  for (let b = 0; b < 2; b++) {
    const bSlat = new THREE.Mesh(backSlatGeo, mats.oak);
    bSlat.position.set(0, 0.72 + b * 0.17, -0.24 - b * 0.03);
    bSlat.rotation.x = -0.16;
    bench.add(bSlat);
  }
  const backCenterRib = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.44, 0.032)), mats.iron);
  backCenterRib.position.set(0, 0.74, -0.24);
  backCenterRib.rotation.x = -0.16;
  const backCrestGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), mats.gold);
  backCrestGem.scale.set(1.2, 0.85, 0.5);
  backCrestGem.position.set(0, 0.89, -0.25);
  bench.add(backCenterRib, backCrestGem);

  // 椅端自然搭垂的柔和折叠皇家蓝鎏金丝绒披风（带软褶曲面与前垂边，告别硬方盒！）
  const cloakGroup = new THREE.Group();
  cloakGroup.position.set(0.56, 0.505, 0.02);
  cloakGroup.rotation.y = -0.14;
  const cloakTopGeo = tracker.geo(new THREE.PlaneGeometry(0.46, 0.44, 10, 8));
  cloakTopGeo.rotateX(-Math.PI * 0.5);
  const ctPos = cloakTopGeo.attributes.position;
  for (let i = 0; i < ctPos.count; i++) {
    const cx = ctPos.getX(i), cz = ctPos.getZ(i);
    const fold = 0.016 + Math.sin(cx * 22 + cz * 6) * 0.009 + Math.cos(cx * 11) * 0.008;
    ctPos.setY(i, fold);
  }
  ctPos.needsUpdate = true;
  cloakTopGeo.computeVertexNormals();
  const cloakTop = new THREE.Mesh(cloakTopGeo, mats.royalBlue);
  const cloakDrapeGeo = tracker.geo(new THREE.PlaneGeometry(0.46, 0.24, 10, 6));
  const cdPos = cloakDrapeGeo.attributes.position;
  for (let i = 0; i < cdPos.count; i++) {
    const cx = cdPos.getX(i), cy = cdPos.getY(i);
    const wave = Math.sin(cx * 20) * 0.014 * (0.5 - cy / 0.24);
    cdPos.setZ(i, wave);
  }
  cdPos.needsUpdate = true;
  cloakDrapeGeo.computeVertexNormals();
  const cloakDrape = new THREE.Mesh(cloakDrapeGeo, mats.royalBlue);
  cloakDrape.position.set(0, -0.105, 0.225);
  cloakDrape.rotation.x = 0.08;
  const cloakTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.024, 0.018)), mats.gold);
  cloakTrim.position.set(0, -0.215, 0.234);
  cloakGroup.add(cloakTop, cloakDrape, cloakTrim);
  bench.add(cloakGroup);

  // 长椅座面上摆放的精装《魔导演武守则》书堆（H.createDetailedBookstack）
  const benchBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.88,
    seed: 42,
    withShadow: false,
  });
  benchBooks.position.set(-0.42, 0.495, -0.02);
  benchBooks.rotation.y = 0.34;
  bench.add(benchBooks);

  root.add(bench);

  // --- 4B. 伴生雕花实木雪瓷备战小茶几（向左外移 0.36m 至局部 (-1.06, 0, -0.06)，与长椅清晰分离）---
  const table = new THREE.Group();
  table.name = 'prep_tea_table';
  table.position.set(-1.06, 0, -0.06);
  table.rotation.y = 0.12;

  const tableShadowPivot = new THREE.Group();
  tableShadowPivot.position.copy(table.position);
  tableShadowPivot.rotation.copy(table.rotation);
  addGroundAoDecal(tableShadowPivot, {
    w: 1.44,
    d: 1.08,
    opacity: 0.54,
    y: 0.015,
    color: 0x0d172c,
    shape: 'rect',
  });
  const tableCastSoft = addGroundAoDecal(tableShadowPivot, {
    w: 1.32,
    d: 0.94,
    opacity: 0.32,
    y: 0.014,
    color: 0x101c34,
    shape: 'oval',
  });
  tableCastSoft.position.set(0.20, 0.014, -0.14);

  // 加固车旋实木桌腿（4 根精校高度至 0.66m 对齐 1.65m 角色比例 + 底座黄铜护脚箍 + 顶部铜项圈 + 四腿正下方独立接触阴影贴片）
  const tLegProfile = [
    new THREE.Vector2(0.052, 0.00),
    new THREE.Vector2(0.050, 0.045),
    new THREE.Vector2(0.038, 0.09),
    new THREE.Vector2(0.032, 0.21),
    new THREE.Vector2(0.048, 0.42),
    new THREE.Vector2(0.036, 0.56),
    new THREE.Vector2(0.048, 0.65),
  ];
  const tLegGeo = tracker.geo(new THREE.LatheGeometry(tLegProfile, 14));
  const tLegFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.051, 0.054, 0.038, 12));
  [[-0.43, -0.28], [0.43, -0.28], [-0.43, 0.28], [0.43, 0.28]].forEach(([tx, tz]) => {
    const leg = new THREE.Mesh(tLegGeo, mats.walnut);
    leg.position.set(tx, 0, tz);
    const ferrule = new THREE.Mesh(tLegFerruleGeo, mats.gold);
    ferrule.position.set(tx, 0.019, tz);
    table.add(leg, ferrule);

    const footAo = addGroundAoDecal(tableShadowPivot, {
      w: 0.32,
      d: 0.32,
      opacity: 0.64,
      y: 0.016,
      color: 0x0a1224,
      shape: 'oval',
    });
    footAo.position.set(tx, 0.016, tz);
  });
  shadowGroup.add(tableShadowPivot);

  const lowShelf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.90, 0.046, 0.58)), mats.walnut);
  lowShelf.position.y = 0.20;
  const topApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.02, 0.088, 0.72)), mats.walnut);
  topApron.position.y = 0.640;
  // 圆角倒角雪瓷大理石桌面（告别硬尖直角板！）
  const slabShape = new THREE.Shape();
  const sW = 0.54, sD = 0.40, sR = 0.07;
  slabShape.moveTo(-sW + sR, -sD);
  slabShape.lineTo(sW - sR, -sD);
  slabShape.quadraticCurveTo(sW, -sD, sW, -sD + sR);
  slabShape.lineTo(sW, sD - sR);
  slabShape.quadraticCurveTo(sW, sD, sW - sR, sD);
  slabShape.lineTo(-sW + sR, sD);
  slabShape.quadraticCurveTo(-sW, sD, -sW, sD - sR);
  slabShape.lineTo(-sW, -sD + sR);
  slabShape.quadraticCurveTo(-sW, -sD, -sW + sR, -sD);
  slabShape.closePath();
  const topSlabGeo = tracker.geo(new THREE.ExtrudeGeometry(slabShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  topSlabGeo.rotateX(Math.PI * 0.5);
  const topSlab = new THREE.Mesh(topSlabGeo, mats.porcelain);
  topSlab.position.y = 0.715;
  const topGoldEdge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.018, 0.76)), mats.gold);
  topGoldEdge.position.y = 0.680;
  table.add(lowShelf, topApron, topSlab, topGoldEdge);

  // 温热备战茶组（H.createTeaServiceSet：雪瓷茶壶、双茶杯与袅袅热雾，稳落新桌面 y = 0.726！）
  const teaSet = H.createTeaServiceSet(tracker, {
    scale: 0.92,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xe5c16b,
    accentBlue: 0x1658eb,
  });
  teaSet.position.set(-0.06, 0.726, 0.02);
  teaSet.rotation.y = 0.28;
  table.add(teaSet);

  // 桌面角落微光暖茶符石小杯垫 + 互动淡金辉光
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const warmHaloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xfde68a,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let warmHalo = null;
  if (warmHaloMat) {
    warmHalo = new THREE.Sprite(warmHaloMat);
    warmHalo.position.set(-0.16, 0.96, 0.04);
    warmHalo.scale.set(0.92, 0.92, 1);
    table.add(warmHalo);
  }

  // 原地面三册精装手札整齐收纳于茶几下层木隔板之上（告别雪地抛书，构图精致生活化！）
  const shelfStack = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: true,
    leaning: 0,
    scale: 0.76,
    seed: 77,
    withShadow: false,
  });
  shelfStack.position.set(0.04, 0.224, 0.02);
  shelfStack.rotation.y = 0.26;
  table.add(shelfStack);

  root.add(table);

  // 全量强制 prep_bench_tea_codex 全部子网格开启完整投射阴影与阴影接收（彻底消除前景抠图漂浮感）
  root.traverse((obj) => {
    if (obj && obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  let inspectPulse = 0;

  return {
    group: root,
    shadowGroup,
    triggerInspect() {
      inspectPulse = 1.0;
    },
    update(dt, elapsed, env) {
      inspectPulse = Math.max(0, inspectPulse - dt * 0.68);
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;

      teaSet.update(elapsed + inspectPulse * 1.4);
      benchBooks.update(elapsed);
      shelfStack.update(elapsed);

      if (warmHaloMat && warmHalo) {
        const breath = 0.86 + 0.14 * Math.sin(elapsed * 2.1);
        warmHaloMat.opacity = Math.min(0.72, (0.14 + duskF * 0.14 + nightF * 0.24) * breath + inspectPulse * 0.42);
        const sc = 0.90 + inspectPulse * 0.55 + breath * 0.08;
        warmHalo.scale.set(sc, sc, 1);
      }
    },
  };
}

/**
 * 5. 英雄道具⑤：银蓝结界魔晶灯柱（H.createCarvedLanternPost, withLight: false + 呼吸晶核 + 接触阴影）
 */
function buildBarrierCrystalLantern(THREE, tracker, H, worldTex, mats, { height = 3.45, idx = 0 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: 1.48,
    d: 1.48,
    opacity: 0.44,
    y: 0.006,
    color: 0x101c34,
    shape: 'oval',
  }));

  // 八角雪瓷石础 + 皇家蓝嵌带 + 香槟金腰环
  const plinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.44, 0.24, 8)), mats.porcelain);
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const plinthBlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.38, 0.07, 8)), mats.royalBlue);
  plinthBlue.position.y = 0.15;
  const plinthGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.33, 0.020, 8, 8)), mats.gold);
  plinthGold.rotation.x = Math.PI * 0.5;
  plinthGold.rotation.z = Math.PI / 8;
  plinthGold.position.y = 0.24;
  root.add(plinth, plinthBlue, plinthGold);

  // 严格 withLight: false（零新增点光源）
  const lantern = H.createCarvedLanternPost(tracker, {
    height,
    style: 'standing',
    color: 0x93c5fd,
    ironColor: 0x263f6d,
    goldTrim: true,
    withLight: false,
    withShadow: false,
  });
  lantern.position.y = 0.24;
  root.add(lantern);

  // 实体焊接四爪鎏金冠托（严丝合缝卡接于灯顶尖顶颈部 y = 0.24 + height + 0.84，稳托冰晶尖芯，绝对零悬空与浮环！）
  const cradleBaseY = 0.24 + height + 0.82;
  const crownGroup = new THREE.Group();
  crownGroup.position.y = cradleBaseY;

  const calyxGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.038, 0.00),
    new THREE.Vector2(0.068, 0.025),
    new THREE.Vector2(0.056, 0.065),
    new THREE.Vector2(0.112, 0.135),
    new THREE.Vector2(0.092, 0.155),
    new THREE.Vector2(0.042, 0.130),
  ], 10));
  const calyx = new THREE.Mesh(calyxGeo, mats.gold);
  crownGroup.add(calyx);

  const prongCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.082, 0.11, 0),
    new THREE.Vector3(0.122, 0.22, 0),
    new THREE.Vector3(0.096, 0.34, 0),
    new THREE.Vector3(0.060, 0.39, 0),
  ]);
  const prongGeo = tracker.geo(new THREE.TubeGeometry(prongCurve, 12, 0.013, 6, false));
  for (let p = 0; p < 4; p++) {
    const prong = new THREE.Mesh(prongGeo, mats.gold);
    prong.rotation.y = (p / 4) * Math.PI * 2 + Math.PI * 0.25;
    crownGroup.add(prong);
  }

  const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xcbeeff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.72,
    roughness: 0.08,
    metalness: 0.10,
    clearcoat: 1.0,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  }));
  const coreGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.00),
    new THREE.Vector2(0.092, 0.10),
    new THREE.Vector2(0.086, 0.26),
    new THREE.Vector2(0.004, 0.42),
  ], 6));
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.y = 0.095;
  crownGroup.add(core);

  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const haloMat = glowTex ? tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })) : null;
  let halo = null;
  if (haloMat) {
    halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.28;
    halo.scale.set(1.35, 1.35, 1);
    crownGroup.add(halo);
  }

  root.add(crownGroup);

  return {
    group: root,
    update(elapsed, env) {
      lantern.update(elapsed, env);
      const isDawn = env && env.timeOfDay === 'dawn' ? 1.0 : 0.0;
      const nightF = (env && env.nightFactor) || 0;
      const duskF = (env && env.duskFactor) || 0;
      const fogF = (env && env.fogDensity) || 0;
      const flash = (env && env.lightningFlash) || 0;

      const autoBoost = Math.min(1.25, Math.max(nightF * 1.15, isDawn * 0.88, duskF * 0.72) + fogF * 0.35);
      const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.1 + idx * 1.5);
      const tremor = 0.94 + 0.06 * Math.sin(elapsed * 6.2 + idx * 2.1);

      const level = (0.38 + breath * 0.22) + autoBoost * (0.88 + breath * 0.78);
      coreMat.emissiveIntensity = Math.min(1.32, level * 0.46 * tremor + flash * 0.32);
      if (haloMat && halo) {
        haloMat.opacity = Math.min(0.46, (0.16 + autoBoost * 0.20) * (0.72 + breath * 0.34) * tremor);
        const hSc = 1.18 + autoBoost * 0.44 + breath * (0.12 + autoBoost * 0.18);
        halo.scale.set(hSc, hSc, 1);
      }
    },
  };
}

/**
 * 6. 次级微细节：石砌寒霜花坛（雪瓷台座 + 矮雪松 + 冰蓝霜花簇 + 接触阴影）
 */
function buildFrostFlowerbed(THREE, tracker, H, mats, { width = 1.75, depth = 0.94, height = 0.42, seed = 1 } = {}) {
  const root = new THREE.Group();

  root.add(H.createContactShadowDecal(tracker, {
    w: width + 0.52,
    d: depth + 0.52,
    opacity: 0.40,
    y: 0.006,
    color: 0x101c34,
    shape: 'rect',
  }));

  const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.12, 0.09, depth + 0.12)), mats.porcelainStone);
  foot.position.y = 0.045;
  foot.receiveShadow = true;

  const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, height - 0.09, depth)), mats.porcelain);
  body.position.y = 0.09 + (height - 0.09) * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;

  // 雅致香槟金细线腰箍与居中八面菱星浮雕饰件（无牌匾无文字）
  const goldTrimBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.024, 0.032, depth + 0.024)), mats.gold);
  goldTrimBand.position.y = height * 0.56;
  const centerGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.068, 0)), mats.gold);
  centerGem.scale.set(1.15, 0.85, 0.45);
  centerGem.position.set(0, height * 0.56, depth * 0.5 + 0.014);

  const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.12, 0.075, depth + 0.12)), mats.porcelain);
  coping.position.y = height;
  coping.receiveShadow = true;

  const soil = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width - 0.16, 0.04, depth - 0.16)),
    mats.soil
  );
  soil.position.y = height + 0.015;
  root.add(foot, body, goldTrimBand, centerGem, coping, soil);

  // 四角淡金小铆饰与边沿积雪
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const stud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.030, 8, 6)), mats.gold);
    stud.position.set(sx * (width * 0.5 + 0.03), height * 0.56, sz * (depth * 0.5 + 0.03));
    root.add(stud);
  });

  const bedY = height + 0.02;
  const pine = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'snowPine',
    width: Math.min(1.12, width * 0.62),
    height: 0.94,
    depth: Math.min(0.78, depth * 0.78),
    layers: 7,
    seed: seed * 19 + 5,
    swayAmp: 0.036,
    withShadow: false,
  });
  pine.position.set(-width * 0.20, bedY, -depth * 0.04);

  const frostBloom = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'frostBloom',
    width: Math.min(1.18, width * 0.68),
    height: 0.62,
    depth: Math.min(0.74, depth * 0.76),
    layers: 7,
    seed: seed * 31 + 13,
    color: 0xeef6ff,
    swayAmp: 0.052,
    withShadow: false,
  });
  frostBloom.position.set(width * 0.16, bedY, depth * 0.05);
  root.add(pine, frostBloom);

  return {
    group: root,
    update(elapsed, env) {
      pine.update(elapsed, env);
      frostBloom.update(elapsed, env);
    },
  };
}

/* ============================================================================
 * 物品景增强层主入口：enhanceProps(THREE, ctx, built)
 * ============================================================================ */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, texLib, isSoftware, notify, playSfx, triggerAtmospherePulse } = ctx || {};
  if (!H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'training_field_props_layer';

  const safeNotify = typeof notify === 'function' ? notify : () => {};
  const safeSfx = typeof playSfx === 'function' ? playSfx : () => {};
  const safePulse = typeof triggerAtmospherePulse === 'function' ? triggerAtmospherePulse : () => {};

  // 共享材质库（纯净 carvedMarble / marble PBR，彻底移除 stoneWall 与 ashlar 砖缝）
  const safeTex = (fn) => {
    try { return fn(); } catch (_) { return null; }
  };
  const carvedMarbleRaw = worldTex && typeof worldTex.carvedMarble === 'function' ? safeTex(() => worldTex.carvedMarble()) : null;
  const marblePbr = worldTex && typeof worldTex.pbrMaps === 'function' ? safeTex(() => worldTex.pbrMaps('marble')) : null;
  const marbleLib = texLib && texLib.marble ? texLib.marble : null;
  const carvedMarbleMap = (carvedMarbleRaw && (carvedMarbleRaw.isTexture ? carvedMarbleRaw : carvedMarbleRaw.map))
    || (marbleLib && marbleLib.map) || null;
  const marbleNormal = (carvedMarbleRaw && (carvedMarbleRaw.normalMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.normalMap)))
    || (marblePbr && marblePbr.normalMap) || (marbleLib && marbleLib.normalMap) || null;
  const marbleBump = (carvedMarbleRaw && (carvedMarbleRaw.bumpMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.bumpMap)))
    || (marblePbr && marblePbr.bumpMap) || null;
  const marbleRough = (carvedMarbleRaw && (carvedMarbleRaw.roughnessMap || (carvedMarbleRaw.userData && carvedMarbleRaw.userData.roughnessMap)))
    || (marblePbr && marblePbr.roughnessMap) || (marbleLib && marbleLib.roughnessMap) || null;
  const woodWarm = worldTex && typeof worldTex.woodPlanks === 'function' ? safeTex(() => worldTex.woodPlanks('warm')) : null;
  const woodDark = worldTex && typeof worldTex.woodPlanks === 'function' ? safeTex(() => worldTex.woodPlanks('dark')) : null;

  const mats = {
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.32, 0.32) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.016 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.34,
      metalness: 0.06,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.03,
    })),
    porcelainStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4eef9,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.40, 0.40) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.020 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.46,
      metalness: 0.06,
    })),
    ashlarStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd0ddec,
      ...(carvedMarbleMap ? { map: carvedMarbleMap } : {}),
      ...(marbleNormal ? { normalMap: marbleNormal, normalScale: new THREE.Vector2(0.44, 0.44) } : (marbleBump ? { bumpMap: marbleBump, bumpScale: 0.022 } : {})),
      ...(marbleRough ? { roughnessMap: marbleRough } : {}),
      roughness: 0.52,
      metalness: 0.07,
    })),
    royalBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1658eb,
      roughness: 0.36,
      metalness: 0.16,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5c16b,
      roughness: 0.24,
      metalness: 0.86,
      emissive: new THREE.Color(0x9a7020),
      emissiveIntensity: 0.07,
    })),
    steelBlade: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce8f8,
      roughness: 0.20,
      metalness: 0.90,
    })),
    iron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x222c3e,
      roughness: 0.40,
      metalness: 0.84,
    })),
    oak: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7c5436,
      ...(woodWarm && woodWarm.map ? { map: woodWarm.map } : {}),
      roughness: 0.72,
      metalness: 0.04,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b3120,
      ...(woodDark && woodDark.map ? { map: woodDark.map } : {}),
      roughness: 0.74,
      metalness: 0.04,
    })),
    leather: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c341d,
      roughness: 0.70,
      metalness: 0.08,
    })),
    soil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b332f,
      roughness: 0.94,
    })),
  };

  // ==========================================================================
  // R5-1：精雕演武武器架（落位于 (-4.65, 0.02, -3.55)，位于艾诺与晶碑之间，视线与走道全通透）
  // ==========================================================================
  const weaponRack = buildOrnateWeaponRack(THREE, tracker, H, worldTex, mats);
  weaponRack.group.position.set(-4.65, 0.02, -3.55);
  weaponRack.group.rotation.y = 0.22;
  group.add(weaponRack.group);

  // ==========================================================================
  // R5-2：符文地阵光环外圈雕石嵌纹与微颤冰青/淡金流光（同心包覆基底圆阵）
  // ==========================================================================
  const outerRuneRing = buildOuterRuneStoneRing(THREE, tracker, mats);
  group.add(outerRuneRing.group);

  // ==========================================================================
  // R5-3：碎冰击痕与斜插寒霜冰簇（移至 walkBounds 外侧边缘，彻底杜绝行走区穿模！）
  // ==========================================================================
  const primaryFrostScar = buildFrostScarCluster(THREE, tracker, H, worldTex, mats, {
    scale: 1.0,
    interactive: true,
  });
  primaryFrostScar.group.position.set(2.85, 0.02, 3.72);
  primaryFrostScar.group.rotation.y = -0.35;
  group.add(primaryFrostScar.group);

  const secondaryFrostScar = buildFrostScarCluster(THREE, tracker, H, worldTex, mats, {
    scale: 0.58,
    interactive: false,
  });
  secondaryFrostScar.group.position.set(-6.65, 0.02, -3.55);
  secondaryFrostScar.group.rotation.y = 0.92;
  group.add(secondaryFrostScar.group);

  // ==========================================================================
  // R5-4：备战实木铸铁长椅 + 伴生雕花茶几 + 《魔导演武守则》书堆 + 温热备战茶组
  //       （落位于 (-5.35, 0.02, 3.82)，完整收纳于默认出生与中轴两套 1080p 画幅内，绝不被画边裁切！）
  // ==========================================================================
  const warmupNook = buildWarmupBenchAndTeaNook(THREE, tracker, H, worldTex, mats);
  warmupNook.group.position.set(-5.35, 0.02, 3.82);
  warmupNook.group.rotation.y = 0.10;
  group.add(warmupNook.group);
  if (warmupNook.shadowGroup) {
    warmupNook.shadowGroup.position.copy(warmupNook.group.position);
    warmupNook.shadowGroup.rotation.copy(warmupNook.group.rotation);
    group.add(warmupNook.shadowGroup);
  }

  // ==========================================================================
  // R5-5：4 盏对称银蓝结界魔晶灯柱（后排左灯移至 x=-6.80 彻底摆脱公告板 -8.8,-2.45 遮挡！前排双灯外扩至 ±9.65 与矮石栏柱 ±7.2 及茶几拉足净距！）
  // ==========================================================================
  const lanternSpecs = [
    { x: -9.65, z:  4.35, height: 3.35 },
    { x:  9.65, z:  4.35, height: 3.35 },
    { x: -6.80, z: -4.85, height: 2.45 },
    { x:  7.55, z: -4.85, height: 2.45 },
  ];
  const crystalLanterns = lanternSpecs.map((spec, idx) => {
    const lp = buildBarrierCrystalLantern(THREE, tracker, H, worldTex, mats, {
      height: spec.height,
      idx,
    });
    lp.group.position.set(spec.x, 0.02, spec.z);
    group.add(lp.group);
    return lp;
  });

  // ==========================================================================
  // R6：次级微细节（4 座石砌寒霜花坛 + 场边残雪 + 紧贴石沿的棱角界边碎石，彻底清除地面散纸与圆豆石子）
  // ==========================================================================
  const flowerbedSpecs = [
    { x: -11.20, y: 0.02, z: 4.28,  width: 1.56, depth: 0.86, height: 0.42, seed: 19 },
    { x: 7.45,   y: 0.02, z: 4.35,  width: 1.72, depth: 0.90, height: 0.42, seed: 37 },
    { x: -15.6,  y: 0.0,  z: -3.35, width: 1.90, depth: 0.96, height: 0.44, seed: 53 },
    { x: 15.6,   y: 0.0,  z: -2.85, width: 1.90, depth: 0.96, height: 0.44, seed: 71 },
  ];
  const flowerbeds = flowerbedSpecs.map((spec) => {
    const fb = buildFrostFlowerbed(THREE, tracker, H, mats, spec);
    fb.group.position.set(spec.x, spec.y, spec.z);
    group.add(fb.group);
    return fb;
  });

  const scatters = [];
  // 场地边缘自然残雪堆
  const snowScatters = [
    { x: -12.2, y: 0.02, z: 4.20,  count: 11, radius: 1.35, scale: 0.76, seed: 103 },
    { x: 4.80,  y: 0.02, z: 4.35,  count: 11, radius: 1.35, scale: 0.76, seed: 113 },
    { x: -12.6, y: 0.02, z: -4.95, count: 10, radius: 1.30, scale: 0.74, seed: 127 },
    { x: 12.6,  y: 0.02, z: -4.95, count: 10, radius: 1.30, scale: 0.74, seed: 139 },
  ];
  for (let i = 0; i < snowScatters.length; i++) {
    const sp = snowScatters[i];
    const sc = H.createGroundScatterCluster(tracker, {
      type: 'snow',
      count: sp.count,
      radius: sp.radius,
      scale: sp.scale,
      seed: sp.seed,
      color: 0xf2f8ff,
      y: sp.y,
    });
    sc.position.set(sp.x, 0, sp.z);
    group.add(sc);
    scatters.push(sc);
  }

  // 紧贴青灰石砌界沿内缘的棱角界石碎块（低矮半埋贴砂，绝不散落场地中央，彻底取代均匀灰圆豆）
  const borderStoneGeo = tracker.geo(new THREE.DodecahedronGeometry(0.068, 0));
  const borderStoneMatA = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa8bc,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true,
  }));
  const borderStoneMatB = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2cfe0,
    roughness: 0.82,
    metalness: 0.05,
    flatShading: true,
  }));
  const curbBorderRuns = [
    { x0: -12.8, x1: -4.2, z: -5.50, count: 12, seed: 211 },
    { x0: 4.2,   x1: 12.8, z: -5.50, count: 12, seed: 223 },
    { x0: -12.8, x1: -6.8, z: 4.70,  count: 9,  seed: 239 },
    { x0: 5.2,   x1: 12.8, z: 4.70,  count: 10, seed: 251 },
  ];
  for (let r = 0; r < curbBorderRuns.length; r++) {
    const run = curbBorderRuns[r];
    let stSeed = run.seed;
    const nextR = () => {
      stSeed = (stSeed * 1664525 + 1013904223) >>> 0;
      return stSeed / 4294967296;
    };
    for (let k = 0; k < run.count; k++) {
      const t = (k + 0.15 + nextR() * 0.7) / run.count;
      const sx = run.x0 + (run.x1 - run.x0) * t;
      const sz = run.z + (nextR() - 0.5) * 0.24;
      const st = new THREE.Mesh(borderStoneGeo, k % 3 === 0 ? borderStoneMatB : borderStoneMatA);
      const scX = 0.65 + nextR() * 0.95;
      const scY = 0.26 + nextR() * 0.24;
      const scZ = 0.55 + nextR() * 0.85;
      st.scale.set(scX, scY, scZ);
      st.position.set(sx, 0.014, sz);
      st.rotation.set(nextR() * 0.4, nextR() * Math.PI * 2, nextR() * 0.4);
      st.receiveShadow = true;
      group.add(st);
    }
  }

  // R7：场地近中景体积雪晶与淡金魔力尘（H.createSunbeamDustMotes）
  const arenaDustMotes = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 46 : 96,
    width: 24,
    height: 5.4,
    depth: 8.6,
    colors: [0xeef6ff, 0x93c5fd, 0xbae6fd, 0xfef3c7, 0xe5c16b],
    size: 18,
    opacity: 0.62,
    speed: 0.22,
    seed: 613,
  });
  arenaDustMotes.position.set(0, 2.75, 0.35);
  group.add(arenaDustMotes);

  // ==========================================================================
  // R8：3 处原著感 [E] 微交互（坐标严格在 walkBounds [-18,18]×[-2.8,3.0] 内，与全部既有出口/交互点间距 >= 2.4m）
  // ==========================================================================
  const weaponRackLore = [
    '架上三柄阿斯拉练习长剑皆去了锋口，胡桃木握柄已被历届晨训磨得温润发亮，配重恰贴合单手起势的回转重心。',
    '一旁的冰晶仪典矛矛尖嵌着低阶导魔冰髓——只需注入极微的魔力，便能在霜阵里勾勒出不伤同窗的清冷剑路。',
    '最右侧的实木演武杖留着细微的霜痕，杖尾刻着学院制式编号；看来晨课散场不久，连木纹间都还带着微凉的雪气。',
  ];

  const iceScarLore = [
    '白砂上斜掠着一道干净利落的弯弧霜裂，边缘凝出细密的六角霜晶——落刃处寒意凝而不散，周围半尺外的沙粒却几乎未被掀动。',
    '蹲下细看，几枚斜插的寒霜冰棱仍透着清澈的冰蓝微光；这是收束魔力至一线的标准“凝霜斩”痕迹，丝毫没有浪费多余魔力。',
    '指尖轻触冰棱，清冽的魔力余韵轻轻一颤，在砂面漾开一圈淡蓝霜纹——比起声势浩大的轰击，这样克制而精准的控制反倒更难修习。',
  ];

  const teaCodexLore = [
    '雕花小几上的雪瓷茶壶被一枚温热小符石托着，壶口正悠悠冒着细白茶雾——姜蜜红茶的暖香散进寒冬演武场，刚好驱散指尖的霜意。',
    '长椅上摊开着一册皮面精装的《魔导演武守则》，扉页旁用清秀字迹补注着：“连步踏阵时宁缓半拍，先稳气息，再续冰核。”',
    '两只烫金雪瓷茶杯已经温好，旁侧还搭着叠齐的蓝边演武披风；高强度切磋之后坐下喝一口热茶，才算得上悠闲而从容的学院日常。',
  ];

  let weaponIdx = 0;
  let scarIdx = 0;
  let teaIdx = 0;

  const interactables = [
    {
      id: 'asra_training_weapon_rack',
      label: '演武武器架·阿斯拉训练剑',
      prompt: '按 [E] 检视 · 演武武器架与阿斯拉训练剑',
      x: -4.65,
      z: -2.45,
      radius: 1.35,
      onInteract(api) {
        const sfx = (api && typeof api.playSfx === 'function') ? api.playSfx : safeSfx;
        const pulse = (api && typeof api.triggerAtmospherePulse === 'function') ? api.triggerAtmospherePulse : safePulse;
        const msg = (api && typeof api.notify === 'function') ? api.notify : safeNotify;
        sfx('crystal');
        weaponRack.triggerInspect();
        pulse({ color: 0x93c5fd, intensity: 2.8, x: -4.65, y: 1.6, z: -3.55 });
        msg(weaponRackLore[weaponIdx % weaponRackLore.length], 4600);
        weaponIdx++;
      },
    },
    {
      id: 'frost_sparring_ice_scar',
      label: '冰上切磋碎冰击痕',
      prompt: '按 [E] 细察 · 冰上切磋碎冰击痕',
      x: 2.85,
      z: 2.65,
      radius: 1.45,
      onInteract(api) {
        const sfx = (api && typeof api.playSfx === 'function') ? api.playSfx : safeSfx;
        const pulse = (api && typeof api.triggerAtmospherePulse === 'function') ? api.triggerAtmospherePulse : safePulse;
        const msg = (api && typeof api.notify === 'function') ? api.notify : safeNotify;
        sfx('magic');
        primaryFrostScar.triggerInspect();
        pulse({ color: 0xbae6fd, intensity: 3.1, x: 2.85, y: 0.7, z: 3.72 });
        msg(iceScarLore[scarIdx % iceScarLore.length], 4600);
        scarIdx++;
      },
    },
    {
      id: 'prep_bench_tea_codex',
      label: '备战长椅·温茶与演武手札',
      prompt: '按 [E] 驻足 · 备战长椅、温茶与演武手札',
      x: -5.35,
      z: 2.55,
      radius: 1.45,
      onInteract(api) {
        const sfx = (api && typeof api.playSfx === 'function') ? api.playSfx : safeSfx;
        const pulse = (api && typeof api.triggerAtmospherePulse === 'function') ? api.triggerAtmospherePulse : safePulse;
        const msg = (api && typeof api.notify === 'function') ? api.notify : safeNotify;
        sfx('paper');
        warmupNook.triggerInspect();
        pulse({ color: 0xfde68a, intensity: 2.6, x: -5.35, y: 1.0, z: 3.78 });
        msg(teaCodexLore[teaIdx % teaCodexLore.length], 4600);
        teaIdx++;
      },
    },
  ];

  // 为 3 处微交互配置近距淡现地面导引环（远离时 opacity=0 且隐藏悬浮八面体菱晶，绝不污染白砂地阵！）
  const markerColors = [0x93c5fd, 0xbae6fd, 0xe5c16b];
  const interactMarkers = interactables.map((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.54,
      isPortal: false,
    });
    mk.group.position.set(item.x, 0.022, item.z);
    let ringMat = null;
    mk.group.traverse((child) => {
      if (!child || !child.isMesh) return;
      if (child.geometry && child.geometry.type === 'OctahedronGeometry') {
        child.visible = false;
      } else if (child.material && child.material.uniforms && child.material.uniforms.uOpacity) {
        ringMat = child.material;
        ringMat.uniforms.uOpacity.value = 0;
      }
    });
    mk.group.visible = false;
    group.add(mk.group);
    return { mk, x: item.x, z: item.z, ringMat };
  });

  // ==========================================================================
  // 每帧动画联动 update(dt, elapsed, env) 与零泄漏 dispose()
  // ==========================================================================
  function update(dt, elapsed, env = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    const safeElapsed = elapsed || 0;
    const hasPlayer = typeof env.playerX === 'number' && typeof env.playerZ === 'number';

    weaponRack.update(safeDt, safeElapsed, env);
    outerRuneRing.update(safeElapsed, env);
    primaryFrostScar.update(safeDt, safeElapsed, env);
    secondaryFrostScar.update(safeDt, safeElapsed, env);
    warmupNook.update(safeDt, safeElapsed, env);

    for (let i = 0; i < crystalLanterns.length; i++) {
      crystalLanterns[i].update(safeElapsed, env);
    }
    for (let i = 0; i < flowerbeds.length; i++) {
      flowerbeds[i].update(safeElapsed, env);
    }
    for (let i = 0; i < scatters.length; i++) {
      scatters[i].update(safeElapsed, env);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      const dist = hasPlayer ? Math.hypot(env.playerX - im.x, env.playerZ - im.z) : 999;
      const fade = dist < 1.52 ? THREE.MathUtils.clamp((1.52 - dist) / 0.72, 0, 1) : 0;
      if (fade > 0.005) {
        im.mk.group.visible = true;
        im.mk.update(safeElapsed);
        if (im.ringMat) im.ringMat.uniforms.uOpacity.value *= fade * 0.78;
      } else {
        im.mk.group.visible = false;
        if (im.ringMat) im.ringMat.uniforms.uOpacity.value = 0;
      }
    }
    arenaDustMotes.update(safeDt, safeElapsed, env);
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
