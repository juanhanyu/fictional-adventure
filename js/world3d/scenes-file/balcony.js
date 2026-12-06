(function(global){
'use strict';
/**
 * balcony.js — 公爵府 · 星夜观景露台
 * 《转生千金～到了异世界就要悠闲地生活》 HD-2D 3D 独占精雕场景模块
 *
 * 5 阶段只增不减创作架构：
 *   1. 精制：高空雪瓷大理石棋盘格大露台、挑檐扶壁托拱、古典车削宝瓶石栏杆、双出口实体建筑
 *   2. 再精细化：三座缠绕夜光星藤与蓝白月季的双柱石拱门、星藤水晶风铃、精密黄铜天文望远镜、
 *               法式铸铁雕花茶桌与红茶马卡龙点心、多面体玻璃星灯、三层远景俯瞰世界
 *   3. 高质量化：体积月光丁达尔光束、3D 许愿流星雨系统、萤光花粉粒子群、热茶雾气、远镇摇曳灯海与星月夜海
 *   4. 创意化：望远镜观星唤流星雨、水晶风铃谐振唤萤光花粉、点燃玻璃风灯驱雾、凭栏远眺领地灯海致意
 *   5. 检查：全 tracker 资源回收、零封顶外景透空、全昼夜与五天气呼吸联动
 */

const SCENE_META = {
  id: 'balcony',
  name: '公爵府 · 星夜观景露台',
  subtitle: '雕花石栏、黄铜望远镜与夜风星藤',
  isInterior: false,
  defaultTime: 'night',
  defaultWeather: 'clear',
  leafType: 'petal',
  walkBounds: { minX: -14.5, maxX: 14.5, minZ: -2.0, maxZ: 2.6 },
  camera: { height: 4.8, dist: 15.5, fov: 38, lookY: 2.55, minX: -9.0, maxX: 9.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['黄铜天文望远镜·3D许愿流星雨', '星藤水晶风铃共振与萤光花粉'],
};

/* ============================================================================
 * 确定性伪随机与程序化 Canvas 贴图工具（所有自建贴图均由 tracker.tex 回收）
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

/** 棋盘格雪瓷与浅青大理石地砖（单砖冷暖微差 + 深缝倒角 Sobel 法线 + 微颗粒粗糙度与湿润星月夜露 roughnessMap） */
function createBalconyTileTextures(THREE, tracker) {
  const sz = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = sz;
  colCanvas.height = sz;
  const ctx = colCanvas.getContext('2d');

  const hSz = 256;
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = hSz;
  heightCanvas.height = hSz;
  const hctx = heightCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = hSz;
  roughCanvas.height = hSz;
  const rctx = roughCanvas.getContext('2d');

  const rng = makeRng(202607);
  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const rgbStr = (r, g, b) => `rgb(${clampByte(r)},${clampByte(g)},${clampByte(b)})`;
  const cells = 4;
  const step = sz / cells;

  // 沉静深凹雪瓷石缝底色（冷岩灰蓝，星夜月光下砖缝层次分明且干净高雅）
  ctx.fillStyle = '#8a9db7';
  ctx.fillRect(0, 0, sz, sz);
  hctx.fillStyle = '#1e1e1e';
  hctx.fillRect(0, 0, hSz, hSz);
  rctx.fillStyle = '#ebebeb';
  rctx.fillRect(0, 0, hSz, hSz);

  // 砖缝极细砂粒微起伏
  for (let i = 0; i < 420; i++) {
    const gx = rng() * sz;
    const gy = rng() * sz;
    const gw = 1.2 + rng() * 2.4;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(176, 194, 218, 0.22)' : 'rgba(92, 110, 136, 0.22)';
    ctx.fillRect(gx, gy, gw, gw);
    const hv = clampByte(24 + rng() * 20);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(gx * 0.5, gy * 0.5, Math.max(1, gw * 0.5), Math.max(1, gw * 0.5));
  }

  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const x = col * step;
      const y = row * step;
      const isLight = (row + col) % 2 === 0;
      const pad = 1.6;
      const tw = step - pad * 2;
      const th = step - pad * 2;

      // 单砖细微明度与冷暖色温微差（打破 4×4 平涂感，严控亮度零过曝）
      const lumShift = (rng() - 0.5) * 11;
      const tempShift = (rng() - 0.5) * 6;
      const r0 = (isLight ? 240 : 216) + lumShift + tempShift * 0.55;
      const g0 = (isLight ? 245 : 228) + lumShift + tempShift * 0.20;
      const b0 = (isLight ? 252 : 242) + lumShift - tempShift * 0.45;

      // 砖缘接触 AO 过渡框
      ctx.fillStyle = 'rgba(104, 124, 152, 0.46)';
      ctx.fillRect(x + pad - 0.6, y + pad - 0.6, tw + 1.2, th + 1.2);

      // 柔和低对比度雪瓷白 vs 浅霜冰蓝大理石底色
      const baseGrad = ctx.createLinearGradient(x + pad, y + pad, x + pad + tw, y + pad + th);
      baseGrad.addColorStop(0, rgbStr(r0 + 4, g0 + 4, b0 + 3));
      baseGrad.addColorStop(0.52, rgbStr(r0, g0, b0));
      baseGrad.addColorStop(1, rgbStr(r0 - 11, g0 - 9, b0 - 7));
      ctx.fillStyle = baseGrad;
      ctx.fillRect(x + pad, y + pad, tw, th);

      // 高度场：砖缘斜切倒角 + 单砖独立微起伏平面
      const hx = (x + pad) * 0.5;
      const hy = (y + pad) * 0.5;
      const hw = tw * 0.5;
      const hh = th * 0.5;
      const hBase = 194 + rng() * 32;
      const hTilt = (rng() - 0.5) * 12;
      const hBevel = clampByte(hBase * 0.68);
      hctx.fillStyle = `rgb(${hBevel},${hBevel},${hBevel})`;
      hctx.fillRect(hx - 0.4, hy - 0.4, hw + 0.8, hh + 0.8);

      const hGrad = hctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
      const ha = clampByte(hBase + hTilt * 0.5);
      const hb = clampByte(hBase - hTilt * 0.5);
      hGrad.addColorStop(0, `rgb(${ha},${ha},${ha})`);
      hGrad.addColorStop(1, `rgb(${hb},${hb},${hb})`);
      hctx.fillStyle = hGrad;
      hctx.fillRect(hx + 1.2, hy + 1.2, hw - 2.4, hh - 2.4);

      // 细腻冰青大理石纹理、微晶脉络与微霜结晶（同步微刻入高度场）
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 2.5, y + 2.5, step - 5, step - 5);
      ctx.clip();
      for (let v = 0; v < 5; v++) {
        const pts = [];
        let vx = x + rng() * step;
        let vy = y;
        pts.push([vx, vy]);
        for (let k = 1; k <= 4; k++) {
          vx += (rng() - 0.5) * 38;
          vy = y + (k / 4) * step;
          pts.push([vx, vy]);
        }
        ctx.strokeStyle = isLight
          ? `rgba(156, 182, 214, ${0.11 + rng() * 0.10})`
          : `rgba(234, 244, 255, ${0.14 + rng() * 0.11})`;
        ctx.lineWidth = 1 + rng() * 1.5;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.stroke();

        // 细脉极浅微凹刻痕
        hctx.strokeStyle = 'rgba(164, 164, 164, 0.34)';
        hctx.lineWidth = 0.85;
        hctx.beginPath();
        hctx.moveTo(pts[0][0] * 0.5, pts[0][1] * 0.5);
        for (let k = 1; k < pts.length; k++) hctx.lineTo(pts[k][0] * 0.5, pts[k][1] * 0.5);
        hctx.stroke();
      }
      // 淡霜星斑
      for (let f = 0; f < 10; f++) {
        const fx = x + 8 + rng() * (step - 16);
        const fy = y + 8 + rng() * (step - 16);
        const fr = 4 + rng() * 12;
        const fg = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, fr);
        fg.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
        fg.addColorStop(1, 'rgba(220, 238, 255, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 贵族石砖斜切受光棱线、右下冷石倒角阴影与极细香槟金嵌线
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + pad + 0.8, y + pad + th - 0.8);
      ctx.lineTo(x + pad + 0.8, y + pad + 0.8);
      ctx.lineTo(x + pad + tw - 0.8, y + pad + 0.8);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(110, 132, 162, 0.34)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x + pad + tw - 0.8, y + pad + 1.0);
      ctx.lineTo(x + pad + tw - 0.8, y + pad + th - 0.8);
      ctx.lineTo(x + pad + 1.0, y + pad + th - 0.8);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(218, 185, 114, 0.19)';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(x + 8, y + 8, step - 16, step - 16);

      // 香槟金嵌线微凹刻槽
      const hInlay = clampByte(hBase - 18);
      hctx.strokeStyle = `rgb(${hInlay},${hInlay},${hInlay})`;
      hctx.lineWidth = 0.8;
      hctx.strokeRect((x + 8) * 0.5, (y + 8) * 0.5, (step - 16) * 0.5, (step - 16) * 0.5);

      // 粗糙度（直编物理 PBR 区间 0.42–0.58，搭配 deckMat.roughness = 1.0 杜绝双重相乘塑料反光）：
      // 砖缘倒角略粗（0.54–0.58），砖面柔光精磨大理石保留单砖冷暖微差（0.45–0.54）
      const rv = isLight ? 116 + Math.floor(rng() * 16) : 124 + Math.floor(rng() * 18);
      const rEdge = clampByte(Math.min(150, rv + 18));
      rctx.fillStyle = `rgb(${rEdge},${rEdge},${rEdge})`;
      rctx.fillRect(hx - 0.4, hy - 0.4, hw + 0.8, hh + 0.8);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(hx + 1.2, hy + 1.2, hw - 2.4, hh - 2.4);
    }
  }

  // 精细多尺度矿物晶粒粗糙度打散（砖面严锁 [107..148] = 0.420..0.580，彻底告别塑料反光与暗油光泽斑）
  for (let i = 0; i < 3200; i++) {
    const sx = rng() * sz;
    const sy = rng() * sz;
    const sw = 1.0 + rng() * 2.6;
    const sh = 1.0 + rng() * 2.4;
    const isPit = rng() < 0.24;
    if (i < 1900) {
      ctx.fillStyle = isPit
        ? 'rgba(122, 144, 174, 0.13)'
        : (rng() > 0.5 ? 'rgba(255, 255, 255, 0.15)' : 'rgba(156, 178, 206, 0.09)');
      ctx.fillRect(sx, sy, sw, sh);
    }

    if (i % 2 === 0) {
      const hv = isPit ? clampByte(142 + rng() * 32) : clampByte(184 + rng() * 52);
      hctx.fillStyle = `rgba(${hv},${hv},${hv},0.34)`;
      hctx.fillRect(sx * 0.5, sy * 0.5, Math.max(1, sw * 0.5), Math.max(1, sh * 0.5));
    }

    const rGrain = isPit ? clampByte(134 + rng() * 14) : clampByte(107 + rng() * 41);
    rctx.fillStyle = `rgba(${rGrain},${rGrain},${rGrain},0.44)`;
    rctx.fillRect(sx * 0.5, sy * 0.5, Math.max(1, sw * 0.55), Math.max(1, sh * 0.55));
  }

  // 有机柔和精磨云斑与步履微磨过渡（严格收束于 108..147 = 0.424..0.576，零镜面塑料感）
  for (let i = 0; i < 18; i++) {
    const px = rng() * hSz;
    const py = rng() * hSz;
    const pr = 16 + rng() * 32;
    const pv = clampByte(108 + rng() * 39);
    const rg = rctx.createRadialGradient(px, py, 2, px, py, pr);
    rg.addColorStop(0, `rgba(${pv},${pv},${pv},0.42)`);
    rg.addColorStop(1, `rgba(${pv},${pv},${pv},0)`);
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }

  // 重强化深凹石缝哑光砂浆（186..202 = 0.73..0.79，避免云斑把砖缝涂亮）
  const rStep = hSz / cells;
  rctx.strokeStyle = 'rgb(194,194,194)';
  rctx.lineWidth = 2.4;
  for (let c = 0; c <= cells; c++) {
    const pos = c * rStep;
    rctx.beginPath();
    rctx.moveTo(pos, 0);
    rctx.lineTo(pos, hSz);
    rctx.stroke();
    rctx.beginPath();
    rctx.moveTo(0, pos);
    rctx.lineTo(hSz, pos);
    rctx.stroke();
  }

  // 3×3 无缝 Sobel 高度场转切线空间法线贴图（砖缝深槽 + 倒角 + 大理石微颗粒）
  const normCanvas = document.createElement('canvas');
  normCanvas.width = hSz;
  normCanvas.height = hSz;
  const nctx = normCanvas.getContext('2d');
  if (typeof hctx.getImageData === 'function' && typeof nctx.createImageData === 'function') {
    const hImg = hctx.getImageData(0, 0, hSz, hSz).data;
    const nImg = nctx.createImageData(hSz, hSz);
    const dst = nImg.data;
    const str = 1.85;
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
        dst[p] = clampByte((nx * inv * 0.5 + 0.5) * 255);
        dst[p + 1] = clampByte((ny * inv * 0.5 + 0.5) * 255);
        dst[p + 2] = clampByte((nz * inv * 0.5 + 0.5) * 255);
        dst[p + 3] = 255;
      }
    }
    nctx.putImageData(nImg, 0, 0);
  } else {
    nctx.fillStyle = '#8080ff';
    nctx.fillRect(0, 0, hSz, hSz);
  }

  const map = tracker.tex(new THREE.CanvasTexture(colCanvas));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(10, 2.5);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const normalMap = tracker.tex(new THREE.CanvasTexture(normCanvas));
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(10, 2.5);
  if ('NoColorSpace' in THREE) normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = 4;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(roughCanvas));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(10, 2.5);
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = 4;

  return { map, normalMap, roughnessMap };
}

/** 建筑雕石 / 宝瓶栏杆 / 罗盘石面专用多尺度无缝颗粒粗糙度贴图（精确锚定物理粗糙度区间，零塑料感） */
function createGranularStoneRoughnessMap(THREE, tracker, opts) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const {
    minR = 0.65,
    maxR = 0.80,
    seed = 202611,
    repeatX = 2,
    repeatY = 2,
    veins = 48,
  } = opts || {};
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const rng = makeRng(seed);
  const lo = Math.max(0, Math.min(255, Math.round(minR * 255)));
  const hi = Math.max(lo + 1, Math.min(255, Math.round(maxR * 255)));
  const mid = Math.round((lo + hi) * 0.5);
  ctx.fillStyle = `rgb(${mid},${mid},${mid})`;
  ctx.fillRect(0, 0, sz, sz);

  // 1) 无缝平铺低频矿物云斑（打破石柱与扶手整片单一高光）
  for (let i = 0; i < 42; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const pr = 16 + rng() * 38;
    const v = Math.round(lo + rng() * (hi - lo));
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const cx = px + ox * sz;
        const cy = py + oy * sz;
        if (cx + pr < 0 || cx - pr > sz || cy + pr < 0 || cy - pr > sz) continue;
        const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, pr);
        g.addColorStop(0, `rgba(${v},${v},${v},0.48)`);
        g.addColorStop(1, `rgba(${v},${v},${v},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 2) 石材微脉与凿面纹理（偏向高粗糙度区段增强干石质感）
  for (let v = 0; v < veins; v++) {
    let vx = rng() * sz;
    let vy = rng() * sz;
    const rv = Math.round(lo + (0.45 + rng() * 0.55) * (hi - lo));
    ctx.strokeStyle = `rgba(${rv},${rv},${rv},0.34)`;
    ctx.lineWidth = 0.8 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    for (let k = 0; k < 4; k++) {
      vx += (rng() - 0.5) * 46;
      vy += (rng() - 0.5) * 46;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  // 3) 高频石晶与微孔砂粒（4400 点细颗粒打散反光）
  for (let i = 0; i < 4400; i++) {
    const gx = rng() * sz;
    const gy = rng() * sz;
    const gw = 1.0 + rng() * 2.2;
    const gh = 1.0 + rng() * 2.0;
    const gv = Math.round(lo + rng() * (hi - lo));
    ctx.fillStyle = `rgba(${gv},${gv},${gv},0.46)`;
    ctx.fillRect(gx, gy, gw, gh);
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** 赤道仪精密倒角刻度齿轮几何体（ExtrudeGeometry 真倒角齿形 + 中心轴孔 + 圆形减重孔） */
function createEqSettingGearGeo(THREE, tracker, opts) {
  const {
    teeth = 30,
    pitchR = 0.165,
    thickness = 0.030,
    bevel = 0.0042,
    boreR = 0.032,
    holeCount = 6,
    holeR = 0.022,
    holeOrbitR = 0.095,
    axis = 'y',
  } = opts || {};
  const p = (Math.PI * 2 * pitchR) / teeth;
  const bev = Math.min(bevel, p * 0.085, thickness * 0.28);
  const ha = Math.min(pitchR * 0.14, p * 0.28);
  const hf = Math.min(pitchR * 0.17, p * 0.34);
  const rOut = pitchR + ha;
  const rRoot = Math.max(boreR + 0.008, pitchR - hf);
  const step = (Math.PI * 2) / teeth;

  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const a0 = a - step * 0.205;
    const a1 = a - step * 0.112;
    const a2 = a + step * 0.112;
    const a3 = a + step * 0.205;
    const a4 = a + step * 0.50;
    const x0 = Math.cos(a0) * rRoot;
    const y0 = Math.sin(a0) * rRoot;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);
    shape.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
    shape.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
    shape.lineTo(Math.cos(a3) * rRoot, Math.sin(a3) * rRoot);
    shape.lineTo(Math.cos(a4) * rRoot, Math.sin(a4) * rRoot);
  }
  shape.closePath();

  if (boreR > 0.004 && boreR < rRoot - 0.006) {
    const bore = new THREE.Path();
    bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(bore);
  }
  if (holeCount > 0 && holeR > 0.005 && holeOrbitR + holeR < rRoot - 0.008 && holeOrbitR - holeR > boreR + 0.008) {
    for (let h = 0; h < holeCount; h++) {
      const haAng = (h / holeCount) * Math.PI * 2;
      const hole = new THREE.Path();
      hole.absarc(Math.cos(haAng) * holeOrbitR, Math.sin(haAng) * holeOrbitR, holeR, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
  }

  const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 2,
    curveSegments: 8,
  }));
  geo.translate(0, 0, -thickness * 0.5);
  if (axis === 'y') geo.rotateX(-Math.PI * 0.5);
  else if (axis === 'x') geo.rotateY(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/** 精密倒角黄铜滚花微调旋钮（车削 45° 倒角轮缘 + InstancedMesh 滚花握齿 + 深蓝钢中心锁紧螺帽） */
function createChamferedKnurledKnob(THREE, tracker, opts) {
  const {
    radius = 0.042,
    length = 0.036,
    shaftRadius = 0.014,
    shaftLength = 0.055,
    knurlCount = 18,
    knobMat,
    accentMat,
    steelMat,
  } = opts;
  const g = new THREE.Group();
  const c = Math.min(0.007, radius * 0.18, length * 0.22);
  const drumProfile = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(radius - c, 0),
    new THREE.Vector2(radius, c),
    new THREE.Vector2(radius, length - c),
    new THREE.Vector2(radius - c, length),
    new THREE.Vector2(radius * 0.55, length),
    new THREE.Vector2(radius * 0.48, length + 0.004),
    new THREE.Vector2(0.002, length + 0.004),
  ];
  const drumGeo = tracker.geo(new THREE.LatheGeometry(drumProfile, 20));
  drumGeo.rotateX(Math.PI * 0.5);
  const drum = new THREE.Mesh(drumGeo, knobMat);
  drum.castShadow = true;
  drum.receiveShadow = true;
  g.add(drum);

  if (shaftLength > 0.005) {
    const shaftGeo = tracker.geo(new THREE.CylinderGeometry(shaftRadius, shaftRadius * 1.12, shaftLength, 12));
    shaftGeo.rotateX(Math.PI * 0.5);
    const shaft = new THREE.Mesh(shaftGeo, accentMat || knobMat);
    shaft.position.z = -shaftLength * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    g.add(shaft);
  }

  const ribGeo = tracker.geo(new THREE.BoxGeometry(0.0052, 0.0048, Math.max(0.010, length - c * 2.1)));
  const ribInst = new THREE.InstancedMesh(ribGeo, accentMat || knobMat, knurlCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < knurlCount; i++) {
    const a = (i / knurlCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * (radius + 0.0012), Math.sin(a) * (radius + 0.0012), length * 0.5);
    dummy.rotation.set(0, 0, a);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ribInst.setMatrixAt(i, dummy.matrix);
  }
  ribInst.instanceMatrix.needsUpdate = true;
  ribInst.castShadow = true;
  ribInst.receiveShadow = true;
  g.add(ribInst);

  if (steelMat) {
    const capGeo = tracker.geo(new THREE.CylinderGeometry(radius * 0.34, radius * 0.38, 0.008, 6));
    capGeo.rotateX(Math.PI * 0.5);
    const cap = new THREE.Mesh(capGeo, steelMat);
    cap.position.z = length + 0.005;
    cap.castShadow = true;
    cap.receiveShadow = true;
    g.add(cap);
  }
  return g;
}

/** 深蓝钢游标卡钳锁紧机构（ExtrudeGeometry 倒角 C 型夹爪 + 游标指示舌片 + 黄铜锁紧指拧螺钉） */
function createBluedVernierClamp(THREE, tracker, opts) {
  const {
    width = 0.088,
    height = 0.064,
    depth = 0.044,
    steelMat,
    brassMat,
  } = opts;
  const g = new THREE.Group();
  const hw = width * 0.5;
  const hh = height * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, hh * 0.55);
  s.lineTo(hw * 0.62, hh);
  s.lineTo(-hw * 0.62, hh);
  s.lineTo(-hw, hh * 0.55);
  s.closePath();

  const bodyGeo = tracker.geo(new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.0045,
    bevelSize: 0.0040,
    bevelSegments: 2,
  }));
  bodyGeo.translate(0, 0, -depth * 0.5);
  const body = new THREE.Mesh(bodyGeo, steelMat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 游标刻度指示舌片（紧贴齿轮端面）
  const pointer = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(width * 0.24, height * 0.56, depth * 0.24)),
    brassMat
  );
  pointer.position.set(0, -hh * 0.45, depth * 0.42);
  pointer.castShadow = true;
  pointer.receiveShadow = true;
  g.add(pointer);

  // 顶部滚花黄铜指拧锁紧螺钉
  const screwStem = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.0075, 0.0075, 0.032, 8)),
    brassMat
  );
  screwStem.position.set(0, hh + 0.015, 0);
  const screwHead = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.016, 0.014, 0.014, 12)),
    brassMat
  );
  screwHead.position.set(0, hh + 0.034, 0);
  screwHead.castShadow = true;
  screwHead.receiveShadow = true;
  g.add(screwStem, screwHead);
  return g;
}

/** 中央观星罗盘星芒地徽贴图（不透明雪瓷大理石基底 + 皇家蓝珐琅星盘 + 控光深蓝月石核，彻底遮盖底层砖缝且不发白过曝） */
function createCompassMedallionTexture(THREE, tracker) {
  const sz = 512;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  const rng = makeRng(20261205);

  // 1. 不透明雪瓷大理石圆盘基底（完全隔断底层棋盘格砖缝）
  const baseGrad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 256);
  baseGrad.addColorStop(0.0, '#dce8f8');
  baseGrad.addColorStop(0.58, '#e8f1fb');
  baseGrad.addColorStop(0.86, '#dce8f6');
  baseGrad.addColorStop(1.0, '#cddcef');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, sz, sz);

  // 大理石细冰纹
  for (let v = 0; v < 14; v++) {
    ctx.strokeStyle = `rgba(146, 174, 212, ${0.11 + rng() * 0.10})`;
    ctx.lineWidth = 1.1 + rng() * 1.6;
    ctx.beginPath();
    let vx = rng() * sz;
    let vy = rng() * sz;
    ctx.moveTo(vx, vy);
    for (let k = 0; k < 5; k++) {
      vx += (rng() - 0.5) * 90;
      vy += (rng() - 0.5) * 90;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  // 2. 深皇家蓝珐琅星象内环（与雪瓷白石面形成高雅贵族镶嵌层次）
  const enamelGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 212);
  enamelGrad.addColorStop(0.0, '#162d68');
  enamelGrad.addColorStop(0.42, '#1d3e8c');
  enamelGrad.addColorStop(0.76, '#264fa8');
  enamelGrad.addColorStop(0.92, '#2d5ab8');
  enamelGrad.addColorStop(1.0, '#1a3678');
  ctx.fillStyle = enamelGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 206, 0, Math.PI * 2);
  ctx.fill();

  // 中层雪瓷石环镶嵌带
  ctx.strokeStyle = '#e7f0fb';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, 176, 0, Math.PI * 2);
  ctx.stroke();

  // 3. 扁平宽刻香槟金刻度圆环与黄道十二宫分隔线
  ctx.strokeStyle = '#dfb966';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#e6c678';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 206, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#d4af5c';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.arc(cx, cy, 186, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 166, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.stroke();

  // 36 道精细星象角度刻度 + 12 道黄道主刻度
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isMajor = i % 3 === 0;
    ctx.strokeStyle = isMajor ? '#c89e48' : 'rgba(182, 146, 74, 0.72)';
    ctx.lineWidth = isMajor ? 2.4 : 1.2;
    const inner = isMajor ? 166 : 172;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 186, cy + Math.sin(a) * 186);
    ctx.stroke();

    if (isMajor) {
      ctx.strokeStyle = 'rgba(230, 198, 120, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 186, cy + Math.sin(a) * 186);
      ctx.lineTo(cx + Math.cos(a) * 206, cy + Math.sin(a) * 206);
      ctx.stroke();
    }
  }

  // 4. 八芒星罗盘指针（柔光鎏金与浅冰蓝切面）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 160 : 114;
    const wid = i % 2 === 0 ? 19 : 13;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = i % 2 === 0 ? '#ebd08a' : '#8ec2f8';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(wid, 0);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? '#b78b3a' : '#2d5fc4';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(-wid, 0);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 5. 沉静星蓝月石核心（严控亮度不发白过曝，让主角双靴接触阴影清晰落脚）
  const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34);
  cg.addColorStop(0.0, '#7ab4f0');
  cg.addColorStop(0.45, '#2b58b8');
  cg.addColorStop(1.0, '#162d68');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e2be6d';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 萤光花粉与星芒微粒柔光精灵贴图 */
function createStarPollenTexture(THREE, tracker) {
  const sz = 128;
  const cx = 64;
  const cy = 64;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 60);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(204,238,255,0.92)');
  g.addColorStop(0.55, 'rgba(125,211,252,0.34)');
  g.addColorStop(1, 'rgba(96,165,250,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  // 十字纤细星芒
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, 12); ctx.lineTo(cx, 116);
  ctx.moveTo(12, cy); ctx.lineTo(116, cy);
  ctx.stroke();

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 羊皮纸古星图卷轴贴图 */
function createStarChartTexture(THREE, tracker) {
  const w = 256;
  const h = 192;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#f4ead2');
  g.addColorStop(0.5, '#ead9b3');
  g.addColorStop(1, '#dcc492');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // 星图天球投影圈
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(w * 0.36, h * 0.5, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w * 0.68, h * 0.5, 42, 0, Math.PI * 2);
  ctx.stroke();

  // 星座连线与金点
  const pts = [
    [66, 74], [92, 62], [116, 86], [98, 114], [74, 122],
    [156, 78], [178, 92], [198, 72], [184, 116],
  ];
  ctx.strokeStyle = 'rgba(30, 64, 175, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
  }
  for (let i = 5; i < 8; i++) {
    ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
  }
  ctx.stroke();

  for (const [px, py] of pts) {
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 植物学级霜绿叶脉与月光银边贴图（颜色贴图 + 叶脉浮雕 bumpMap） */
function createBotanicalLeafTextures(THREE, tracker) {
  const sz = 128;
  const colC = document.createElement('canvas');
  colC.width = sz;
  colC.height = sz;
  const ctx = colC.getContext('2d');

  const bumpC = document.createElement('canvas');
  bumpC.width = sz;
  bumpC.height = sz;
  const bctx = bumpC.getContext('2d');

  // 柔和自然叶面纵向色阶：叶柄端略深沉，叶尖微透浅翠，边缘极淡月光霜银高光
  const lg = ctx.createLinearGradient(0, sz, 0, 0);
  lg.addColorStop(0.0, '#6a827c');
  lg.addColorStop(0.35, '#9ab5ad');
  lg.addColorStop(0.78, '#bdd4cd');
  lg.addColorStop(1.0, '#dcebe8');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, sz, sz);

  // 月光银边微霜晕（外圈提亮，烘托尖叶锯齿轮廓）
  const rimG = ctx.createRadialGradient(sz * 0.5, sz * 0.52, sz * 0.20, sz * 0.5, sz * 0.52, sz * 0.62);
  rimG.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
  rimG.addColorStop(0.72, 'rgba(210, 236, 245, 0.08)');
  rimG.addColorStop(1.0, 'rgba(232, 248, 255, 0.34)');
  ctx.fillStyle = rimG;
  ctx.fillRect(0, 0, sz, sz);

  bctx.fillStyle = '#686868';
  bctx.fillRect(0, 0, sz, sz);

  // 主叶脉（由叶基直达尖端，逐渐收细）
  ctx.strokeStyle = 'rgba(226, 244, 240, 0.42)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(sz * 0.5, sz * 0.98);
  ctx.lineTo(sz * 0.5, sz * 0.06);
  ctx.stroke();

  bctx.strokeStyle = '#ececec';
  bctx.lineWidth = 3.2;
  bctx.beginPath();
  bctx.moveTo(sz * 0.5, sz * 0.98);
  bctx.lineTo(sz * 0.5, sz * 0.08);
  bctx.stroke();

  // 羽状侧脉（人字形向叶尖斜出，赋予夜月下细腻植物法线质感）
  for (let i = 1; i <= 6; i++) {
    const t = i / 7;
    const y0 = sz * (0.90 - t * 0.72);
    const span = sz * (0.44 * Math.sin(t * Math.PI * 0.88 + 0.18));
    const y1 = y0 - span * 0.62;
    [-1, 1].forEach((side) => {
      ctx.strokeStyle = 'rgba(218, 240, 236, 0.30)';
      ctx.lineWidth = 1.35 - t * 0.5;
      ctx.beginPath();
      ctx.moveTo(sz * 0.5, y0);
      ctx.quadraticCurveTo(sz * 0.5 + side * span * 0.55, y0 - span * 0.16, sz * 0.5 + side * span, y1);
      ctx.stroke();

      bctx.strokeStyle = '#c8c8c8';
      bctx.lineWidth = 1.9 - t * 0.6;
      bctx.beginPath();
      bctx.moveTo(sz * 0.5, y0);
      bctx.quadraticCurveTo(sz * 0.5 + side * span * 0.55, y0 - span * 0.16, sz * 0.5 + side * span, y1);
      bctx.stroke();
    });
  }

  const map = tracker.tex(new THREE.CanvasTexture(colC));
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 2;

  const bumpMap = tracker.tex(new THREE.CanvasTexture(bumpC));
  bumpMap.anisotropy = 2;

  return { map, bumpMap };
}

/** 丝绒微透光月光玫瑰花瓣贴图（根部冷影深凹 -> 瓣身象牙银白 -> 瓣缘薄透高光，彻底杜绝纯白塑料棉花团） */
function createRosePetalTexture(THREE, tracker) {
  const sz = 128;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');

  // 根部(y=sz)自然冷调暗影，中段柔和象牙白，瓣尖(y=0)清透月光高光，层叠花瓣自然分开层次
  const g = ctx.createLinearGradient(0, sz, 0, 0);
  g.addColorStop(0.0, '#9db3cf');
  g.addColorStop(0.22, '#c8d7ea');
  g.addColorStop(0.56, '#eaf1fa');
  g.addColorStop(0.86, '#f6f9fe');
  g.addColorStop(1.0, '#ffffff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, sz, sz);

  // 极细丝绸放射瓣纹
  for (let i = -5; i <= 5; i++) {
    const x0 = sz * 0.5 + i * 2.5;
    const x1 = sz * 0.5 + i * 11.5;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(155, 178, 208, 0.18)' : 'rgba(255, 255, 255, 0.26)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x0, sz);
    ctx.quadraticCurveTo(sz * 0.5 + i * 6.5, sz * 0.45, x1, 0);
    ctx.stroke();
  }

  // 瓣缘一圈微薄柔边暗线（增强薄花瓣立体边缘剪影，杜绝叠成一团）
  const edgeGrad = ctx.createLinearGradient(0, 0, sz, 0);
  edgeGrad.addColorStop(0.0, 'rgba(148, 172, 204, 0.24)');
  edgeGrad.addColorStop(0.14, 'rgba(255, 255, 255, 0.0)');
  edgeGrad.addColorStop(0.86, 'rgba(255, 255, 255, 0.0)');
  edgeGrad.addColorStop(1.0, 'rgba(148, 172, 204, 0.24)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, sz, sz);

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */

function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_balcony';

  const rng = makeRng(88421);

  // 安全 PBR 纹理克隆与通道获取（可选链防空，兼容所有运行模式）
  function cloneRepeatTex(baseTex, rx, ry) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  function safePbr(kind, rx = 1, ry = 1) {
    try {
      const pack = worldTex?.pbrMaps?.(kind);
      const rawNormal = pack?.normalMap ?? worldTex?.normals?.[kind] ?? null;
      const rawBump = pack?.bumpMap ?? worldTex?.bumps?.[kind] ?? null;
      const rawRough = pack?.roughnessMap ?? worldTex?.roughness?.[kind] ?? null;
      const useTex = (tex) => {
        if (!tex) return null;
        return (rx !== 1 || ry !== 1) ? cloneRepeatTex(tex, rx, ry) : tex;
      };
      return {
        normalMap: useTex(rawNormal),
        bumpMap: useTex(rawBump),
        roughnessMap: useTex(rawRough),
      };
    } catch (_) {
      return { normalMap: null, bumpMap: null, roughnessMap: null };
    }
  }

  // 共享核心材质库（全壁挂安全 PBR：雪瓷大理石、浅青隅石、香槟金、抛光黄铜、锻铁、胡桃木）
  const tileTex = createBalconyTileTextures(THREE, tracker);
  const compassTex = createCompassMedallionTexture(THREE, tracker);
  const pollenTex = createStarPollenTexture(THREE, tracker);
  const marbleRef = texLib?.marble || {};
  const carvedMarbleRaw = worldTex?.carvedMarble?.() || null;
  const carvedMarbleBaseTex = (carvedMarbleRaw && typeof carvedMarbleRaw.clone === 'function')
    ? carvedMarbleRaw
    : (carvedMarbleRaw?.map && typeof carvedMarbleRaw.map.clone === 'function' ? carvedMarbleRaw.map : null);
  const carvedMarbleNormBase = carvedMarbleRaw?.userData?.normalMap || carvedMarbleRaw?.normalMap || worldTex?.normals?.marble || null;
  const carvedMarbleRoughBase = carvedMarbleRaw?.userData?.roughnessMap || carvedMarbleRaw?.roughnessMap || worldTex?.roughness?.marble || null;
  const marblePbr = safePbr('marble', 2, 2);
  const carvedMarblePbr = {
    map: cloneRepeatTex(carvedMarbleBaseTex, 2, 2),
    normalMap: cloneRepeatTex(carvedMarbleNormBase, 2, 2) || marblePbr.normalMap,
    roughnessMap: cloneRepeatTex(carvedMarbleRoughBase, 2, 2) || marblePbr.roughnessMap,
  };
  const quoinMarblePbr = {
    map: cloneRepeatTex(carvedMarbleBaseTex, 1.4, 1.4),
    normalMap: cloneRepeatTex(carvedMarbleNormBase, 1.4, 1.4) || marblePbr.normalMap,
    roughnessMap: cloneRepeatTex(carvedMarbleRoughBase, 1.4, 1.4) || marblePbr.roughnessMap,
  };
  const walnutPbr = safePbr('walnut', 2, 2);
  const ironPbr = safePbr('iron', 2, 2);

  const balustMainRoughMap = createGranularStoneRoughnessMap(THREE, tracker, {
    minR: 0.65,
    maxR: 0.77,
    seed: 202611,
    repeatX: 2,
    repeatY: 2,
    veins: 48,
  });
  const balustTrimRoughMap = createGranularStoneRoughnessMap(THREE, tracker, {
    minR: 0.68,
    maxR: 0.80,
    seed: 202619,
    repeatX: 2,
    repeatY: 2,
    veins: 56,
  });
  const balustQuoinRoughMap = createGranularStoneRoughnessMap(THREE, tracker, {
    minR: 0.67,
    maxR: 0.79,
    seed: 202627,
    repeatX: 1.4,
    repeatY: 1.4,
    veins: 44,
  });
  const medallionRoughMap = createGranularStoneRoughnessMap(THREE, tracker, {
    minR: 0.42,
    maxR: 0.58,
    seed: 202633,
    repeatX: 1,
    repeatY: 1,
    veins: 36,
  });

  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf1fa,
    map: carvedMarblePbr.map || marbleRef.map || null,
    normalMap: carvedMarblePbr.normalMap || marbleRef.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: balustMainRoughMap || carvedMarblePbr.roughnessMap || marbleRef.roughnessMap,
    roughness: balustMainRoughMap ? 1.0 : 0.72,
    metalness: 0.03,
  }));
  const trimStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4e0ef,
    map: carvedMarblePbr.map || null,
    normalMap: carvedMarblePbr.normalMap,
    normalScale: new THREE.Vector2(0.44, 0.44),
    roughnessMap: balustTrimRoughMap || carvedMarblePbr.roughnessMap,
    roughness: balustTrimRoughMap ? 1.0 : 0.74,
    metalness: 0.03,
  }));
  const quoinStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe7f6,
    map: quoinMarblePbr.map || null,
    normalMap: quoinMarblePbr.normalMap,
    normalScale: new THREE.Vector2(0.44, 0.44),
    roughnessMap: balustQuoinRoughMap || quoinMarblePbr.roughnessMap,
    roughness: balustQuoinRoughMap ? 1.0 : 0.73,
    metalness: 0.03,
  }));
  const darkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8ea0b8,
    map: carvedMarblePbr.map || null,
    normalMap: carvedMarblePbr.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: balustTrimRoughMap || carvedMarblePbr.roughnessMap,
    roughness: balustTrimRoughMap ? 1.0 : 0.76,
    metalness: 0.03,
  }));
  const slateTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263b5e,
    normalMap: quoinMarblePbr.normalMap,
    normalScale: new THREE.Vector2(0.30, 0.30),
    roughness: 0.52,
    metalness: 0.16,
  }));
  const goldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0d58c,
    emissive: new THREE.Color(0x7c5b1e),
    emissiveIntensity: 0.34,
    bumpMap: ironPbr.bumpMap,
    bumpScale: 0.005,
    roughness: 0.28,
    metalness: 0.54,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6c474,
    emissive: new THREE.Color(0x70511a),
    emissiveIntensity: 0.34,
    bumpMap: ironPbr.bumpMap,
    bumpScale: 0.006,
    roughnessMap: ironPbr.roughnessMap,
    roughness: 0.28,
    metalness: 0.52,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4a6288,
    emissive: new THREE.Color(0x1e3354),
    emissiveIntensity: 0.30,
    normalMap: ironPbr.normalMap,
    normalScale: new THREE.Vector2(0.40, 0.40),
    roughnessMap: ironPbr.roughnessMap,
    roughness: 0.40,
    metalness: 0.42,
  }));
  const mahoganyMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8a378,
    emissive: new THREE.Color(0x6e4526),
    emissiveIntensity: 0.38,
    normalMap: walnutPbr.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: walnutPbr.roughnessMap,
    roughness: 0.36,
    metalness: 0.08,
  }));
  const walnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8a5a3c,
    emissive: new THREE.Color(0x2a180d),
    emissiveIntensity: 0.20,
    map: (worldTex?.woodPlanks?.('warm') || worldTex?.woodPlanks?.('dark'))?.map || null,
    normalMap: walnutPbr.normalMap,
    normalScale: new THREE.Vector2(0.46, 0.46),
    roughnessMap: walnutPbr.roughnessMap,
    roughness: 0.44,
    metalness: 0.08,
  }));
  const velvetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2658bc,
    emissive: new THREE.Color(0x102860),
    emissiveIntensity: 0.20,
    roughness: 0.86,
    metalness: 0.04,
  }));
  const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf2fc,
    emissive: new THREE.Color(0x4a648a),
    emissiveIntensity: 0.28,
    roughness: 0.24,
    metalness: 0.50,
  }));

  // ==========================================================================
  // 阶段 1：精制 — 高空雪瓷石雕大露台、挑檐托拱、宝瓶石栏与双出口实体建筑
  // ==========================================================================

  // 1.1 主露台棋盘格雪瓷地砖平台（x: -16.2..16.2, z: -3.3..4.2）
  const deckGeo = tracker.geo(new THREE.BoxGeometry(32.4, 0.38, 7.5));
  const deckMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf2f7ff,
    map: tileTex.map,
    normalMap: tileTex.normalMap,
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughnessMap: tileTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
  }));
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.set(0, -0.19, 0.45);
  deckMesh.receiveShadow = true;
  root.add(deckMesh);

  // 中央观星罗盘星芒地徽（不透明雪瓷大理石圆盘 + 0.42–0.58 颗粒精磨粗糙度，零塑料高光且护阴影）
  const medallionMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: compassTex,
    transparent: false,
    bumpMap: marblePbr.bumpMap || null,
    bumpScale: 0.008,
    roughnessMap: medallionRoughMap || null,
    roughness: medallionRoughMap ? 1.0 : 0.50,
    metalness: 0.08,
    emissive: new THREE.Color(0x3a6ec9),
    emissiveIntensity: 0.07,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const medallion = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(2.22, 64)), medallionMat);
  medallion.rotation.x = -Math.PI * 0.5;
  medallion.position.set(0, 0.011, 0.40);
  medallion.receiveShadow = true;
  medallion.renderOrder = 0;
  root.add(medallion);

  // 厚重古典挑檐线脚、齿饰带与金线压条（营造悬空高台大理石层次）
  const corniceBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.2, 0.24, 0.62)), porcelainMat);
  corniceBack.position.set(0, -0.12, -3.44);
  const corniceMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(32.9, 0.16, 0.56)), quoinStoneMat);
  corniceMid.position.set(0, -0.32, -3.38);
  const corniceSub = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(32.5, 0.32, 0.50)), trimStoneMat);
  corniceSub.position.set(0, -0.56, -3.32);
  const goldTrimBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(32.9, 0.055, 0.08)), goldMat);
  goldTrimBack.position.set(0, -0.02, -3.76);
  root.add(corniceBack, corniceMid, corniceSub, goldTrimBack);

  // 挑檐底部 64 枚古典石雕齿饰（InstancedMesh）
  const deckDentilGeo = tracker.geo(new THREE.BoxGeometry(0.24, 0.18, 0.24));
  const deckDentilInst = new THREE.InstancedMesh(deckDentilGeo, porcelainMat, 64);
  const ddDummy = new THREE.Object3D();
  for (let di = 0; di < 64; di++) {
    ddDummy.position.set(-15.75 + di * 0.50, -0.32, -3.68);
    ddDummy.rotation.set(0, 0, 0);
    ddDummy.scale.set(1, 1, 1);
    ddDummy.updateMatrix();
    deckDentilInst.setMatrixAt(di, ddDummy.matrix);
  }
  deckDentilInst.instanceMatrix.needsUpdate = true;
  root.add(deckDentilInst);

  // 前缘低矮收边石线（不遮镜头）
  const corniceFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(33.0, 0.28, 0.42)), trimStoneMat);
  corniceFront.position.set(0, -0.14, 4.25);
  root.add(corniceFront);

  // 露台下方二楼公爵府宏伟外墙、石材隅石与卷草石牛腿托拱（z ≈ -3.45, y = -0.6..-7.4）
  const lowerWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(32.0, 6.8, 7.1)), darkStoneMat);
  lowerWall.position.set(0, -3.9, 0.35);
  root.add(lowerWall);

  // 雕花 S 卷草石牛腿托座（ExtrudeGeometry）
  const stoneCorbelShape = new THREE.Shape();
  stoneCorbelShape.moveTo(0, 0);
  stoneCorbelShape.lineTo(0.86, 0);
  stoneCorbelShape.lineTo(0.86, -0.22);
  stoneCorbelShape.bezierCurveTo(0.76, -0.45, 0.58, -0.68, 0.44, -1.02);
  stoneCorbelShape.bezierCurveTo(0.32, -1.28, 0.22, -1.48, 0.08, -1.55);
  stoneCorbelShape.lineTo(0, -1.55);
  stoneCorbelShape.closePath();
  const corbelGeo = tracker.geo(new THREE.ExtrudeGeometry(stoneCorbelShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  corbelGeo.translate(0, 0, -0.24);
  const corbelArchGeo = tracker.geo(new THREE.TorusGeometry(1.75, 0.17, 10, 22, Math.PI));
  for (let cx = -14; cx <= 14; cx += 4) {
    const corbel = new THREE.Mesh(corbelGeo, porcelainMat);
    corbel.rotation.y = Math.PI * 0.5;
    corbel.position.set(cx, -0.58, -3.18);
    root.add(corbel);
    if (cx < 14) {
      const arch = new THREE.Mesh(corbelArchGeo, quoinStoneMat);
      arch.position.set(cx + 2, -1.88, -3.50);
      root.add(arch);
    }
  }

  // 1.2 精美古典大理石宝瓶栏杆系统（R9 P1：按 1.65m 主角人体工学标尺校准扶手总高至 1.058m + 四面描金浮雕方墩）
  const balusterPoints = [
    new THREE.Vector2(0.114, 0.0),
    new THREE.Vector2(0.114, 0.05),
    new THREE.Vector2(0.092, 0.08),
    new THREE.Vector2(0.066, 0.125),
    new THREE.Vector2(0.054, 0.175),
    new THREE.Vector2(0.082, 0.235),
    new THREE.Vector2(0.112, 0.31),
    new THREE.Vector2(0.118, 0.38),
    new THREE.Vector2(0.102, 0.45),
    new THREE.Vector2(0.070, 0.52),
    new THREE.Vector2(0.050, 0.575),
    new THREE.Vector2(0.062, 0.605),
    new THREE.Vector2(0.052, 0.635),
    new THREE.Vector2(0.086, 0.68),
    new THREE.Vector2(0.108, 0.715),
    new THREE.Vector2(0.108, 0.75),
  ];
  const balusterGeo = tracker.geo(new THREE.LatheGeometry(balusterPoints, 18));

  // 收集后沿与左右翼所有宝瓶柱坐标（彻底移除 x = 0 中轴方墩，打通中央拱门 → 希尔维亚 → 雪山河谷黄金视野！）
  const balusterPositions = [];
  const pierXs = [-15.6, -12, -8, -4, 4, 8, 12, 15.6];
  const archColumnXs = [-10.25, -6.55, -2.4, 2.4, 6.55, 10.25];
  for (let seg = 0; seg < pierXs.length - 1; seg++) {
    const x0 = pierXs[seg] + 0.54;
    const x1 = pierXs[seg + 1] - 0.54;
    const count = Math.max(5, Math.floor((x1 - x0) / 0.40));
    for (let i = 0; i <= count; i++) {
      const bx = x0 + (i / count) * (x1 - x0);
      let overlapsArch = false;
      for (let a = 0; a < archColumnXs.length; a++) {
        if (Math.abs(bx - archColumnXs[a]) < 0.50) {
          overlapsArch = true;
          break;
        }
      }
      if (!overlapsArch) balusterPositions.push([bx, 0.14, -3.1]);
    }
  }
  // 左右翼前端局部栏杆（位于出口门前侧之外，z = -2.6..-1.1）
  [-15.6, 15.6].forEach((sx) => {
    for (let bz = -2.55; bz <= -1.25; bz += 0.39) {
      balusterPositions.push([sx, 0.14, bz]);
    }
  });

  const balusterInst = new THREE.InstancedMesh(balusterGeo, porcelainMat, balusterPositions.length);
  const dummy = new THREE.Object3D();
  balusterPositions.forEach(([x, y, z], idx) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    balusterInst.setMatrixAt(idx, dummy.matrix);
  });
  balusterInst.instanceMatrix.needsUpdate = true;
  balusterInst.castShadow = true;
  balusterInst.receiveShadow = true;
  root.add(balusterInst);

  // 倒角古典石扶手压顶与梯形底槛截面（ExtrudeGeometry）
  const copingShape = new THREE.Shape();
  copingShape.moveTo(-0.20, 0.0);
  copingShape.lineTo(0.20, 0.0);
  copingShape.lineTo(0.23, 0.035);
  copingShape.lineTo(0.23, 0.095);
  copingShape.lineTo(0.18, 0.145);
  copingShape.lineTo(0.11, 0.165);
  copingShape.lineTo(-0.11, 0.165);
  copingShape.lineTo(-0.18, 0.145);
  copingShape.lineTo(-0.23, 0.095);
  copingShape.lineTo(-0.23, 0.035);
  copingShape.closePath();

  // 按 6 根拱柱方墩分段收口后沿石扶手与底槛，彻底杜绝连续横扶手直接捅穿圆拱柱！
  const backRailSpans = [
    [-15.9, -10.58],
    [-9.92, -6.88],
    [-6.22, -2.73],
    [-2.07, 2.07],
    [2.73, 6.22],
    [6.88, 9.92],
    [10.58, 15.9],
  ];

  const sideCopingGeo = tracker.geo(new THREE.ExtrudeGeometry(copingShape, {
    depth: 2.25,
    bevelEnabled: false,
    curveSegments: 8,
  }));
  sideCopingGeo.translate(0, 0, -1.125);

  const plinthShape = new THREE.Shape();
  plinthShape.moveTo(-0.21, 0.0);
  plinthShape.lineTo(0.21, 0.0);
  plinthShape.lineTo(0.21, 0.10);
  plinthShape.lineTo(0.16, 0.16);
  plinthShape.lineTo(-0.16, 0.16);
  plinthShape.lineTo(-0.21, 0.10);
  plinthShape.closePath();
  const sidePlinthGeo = tracker.geo(new THREE.ExtrudeGeometry(plinthShape, { depth: 2.25, bevelEnabled: false }));
  sidePlinthGeo.translate(0, 0, -1.125);

  for (let s = 0; s < backRailSpans.length; s++) {
    const [x0, x1] = backRailSpans[s];
    const spanLen = x1 - x0;
    const midX = (x0 + x1) * 0.5;
    const segPlinthGeo = tracker.geo(new THREE.ExtrudeGeometry(plinthShape, { depth: spanLen, bevelEnabled: false }));
    segPlinthGeo.rotateY(Math.PI * 0.5);
    segPlinthGeo.translate(x0, 0, 0);
    const segPlinth = new THREE.Mesh(segPlinthGeo, trimStoneMat);
    segPlinth.position.set(0, 0.0, -3.1);

    const segCopingGeo = tracker.geo(new THREE.ExtrudeGeometry(copingShape, {
      depth: spanLen,
      bevelEnabled: false,
      curveSegments: 8,
    }));
    segCopingGeo.rotateY(Math.PI * 0.5);
    segCopingGeo.translate(x0, 0, 0);
    const segRail = new THREE.Mesh(segCopingGeo, porcelainMat);
    segRail.position.set(0, 0.875, -3.1);
    segRail.castShadow = true;

    const segGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(spanLen - 0.02, 0.024, 0.14)), goldMat);
    segGold.position.set(midX, 1.046, -3.1);
    root.add(segPlinth, segRail, segGold);
  }

  [-15.6, 15.6].forEach((sx) => {
    const sidePlinth = new THREE.Mesh(sidePlinthGeo, trimStoneMat);
    sidePlinth.position.set(sx, 0.0, -2.0);
    const sideRail = new THREE.Mesh(sideCopingGeo, porcelainMat);
    sideRail.position.set(sx, 0.875, -2.0);
    const sideGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.024, 2.22)), goldMat);
    sideGold.position.set(sx, 1.046, -2.0);
    root.add(sidePlinth, sideRail, sideGold);
  });

  // 雕花浮雕方柱墩（R9：升级双阶倒角台座 + 四面香槟金嵌丝浮雕画框线脚 + 同步 1.14m 檐冠高度）+ 古典车削美第奇石瓮 / 雪瓷花蕾顶饰
  const pierBaseGeo = tracker.geo(new THREE.BoxGeometry(0.70, 0.16, 0.70));
  const pierPlinthStepGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.06, 0.62));
  const pierBodyGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.78, 0.56));
  const pierPanelGoldFGeo = tracker.geo(new THREE.BoxGeometry(0.41, 0.57, 0.578));
  const pierPanelGoldSGeo = tracker.geo(new THREE.BoxGeometry(0.578, 0.57, 0.41));
  const pierPanelGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.52, 0.594));
  const pierPanelSideGeo = tracker.geo(new THREE.BoxGeometry(0.594, 0.52, 0.36));
  const pierNeckGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.055, 0.62));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.09, 0.72));

  // 古典美第奇大理石花瓮轮廓（LatheGeometry 20 段平滑车削）
  const mediciUrnProfile = [
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.19, 0.045),
    new THREE.Vector2(0.13, 0.08),
    new THREE.Vector2(0.082, 0.14),
    new THREE.Vector2(0.095, 0.18),
    new THREE.Vector2(0.21, 0.24),
    new THREE.Vector2(0.265, 0.33),
    new THREE.Vector2(0.255, 0.43),
    new THREE.Vector2(0.225, 0.51),
    new THREE.Vector2(0.295, 0.565),
    new THREE.Vector2(0.315, 0.60),
    new THREE.Vector2(0.265, 0.605),
    new THREE.Vector2(0.225, 0.52),
  ];
  const urnBowlGeo = tracker.geo(new THREE.LatheGeometry(mediciUrnProfile, 20));
  const urnHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.52, 0),
    new THREE.Vector3(0.35, 0.49, 0),
    new THREE.Vector3(0.34, 0.34, 0),
    new THREE.Vector3(0.22, 0.26, 0),
  ]);
  const urnHandleGeo = tracker.geo(new THREE.TubeGeometry(urnHandleCurve, 14, 0.022, 8, false));

  // 古典车削修长雪瓷花蕾顶饰（替代笨重灰石大圆球）
  const finialUrnProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.15, 0.04),
    new THREE.Vector2(0.095, 0.08),
    new THREE.Vector2(0.068, 0.13),
    new THREE.Vector2(0.115, 0.21),
    new THREE.Vector2(0.128, 0.29),
    new THREE.Vector2(0.098, 0.37),
    new THREE.Vector2(0.045, 0.44),
    new THREE.Vector2(0.018, 0.49),
    new THREE.Vector2(0.002, 0.52),
  ];
  const finialSpireGeo = tracker.geo(new THREE.LatheGeometry(finialUrnProfile, 20));

  // ==========================================================================
  // 植物学级攀援月光玫瑰与星光常春藤材质/几何体系（彻底废除塑料白棉花球与肥厚假绿团！）
  // ==========================================================================
  const botanicalLeafTex = createBotanicalLeafTextures(THREE, tracker);
  const botanicalPetalTex = createRosePetalTexture(THREE, tracker);

  // 丝绒薄透花瓣材质：柔和月白/冰蓝珠光自发光（0.28-0.36 夜光区间），15m 视角下清晰可读且绝不过曝糊白
  const roseWhiteMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf7faff,
    map: botanicalPetalTex,
    emissive: new THREE.Color(0xcce0fa),
    emissiveIntensity: 0.30,
    roughness: 0.50,
    metalness: 0.0,
    sheen: 0.42,
    sheenColor: new THREE.Color(0xeef6ff),
    side: THREE.DoubleSide,
  }));
  const roseIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdff0ff,
    map: botanicalPetalTex,
    emissive: new THREE.Color(0x7cb6f5),
    emissiveIntensity: 0.32,
    roughness: 0.48,
    metalness: 0.0,
    sheen: 0.44,
    sheenColor: new THREE.Color(0xbae6fd),
    side: THREE.DoubleSide,
  }));
  const roseBlueMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xb8d4f6,
    map: botanicalPetalTex,
    emissive: new THREE.Color(0x4b82cc),
    emissiveIntensity: 0.22,
    roughness: 0.56,
    metalness: 0.0,
    side: THREE.DoubleSide,
  }));

  // 3 阶月光冰翠/银灰绿带脉叶片（提亮色阶与月光柔辉，与雪瓷石拱形成丰富画意层次，绝不黑糊）
  const vineLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b7a6a,
    map: botanicalLeafTex.map,
    bumpMap: botanicalLeafTex.bumpMap,
    bumpScale: 0.013,
    emissive: new THREE.Color(0x1f4f46),
    emissiveIntensity: 0.28,
    roughness: 0.44,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const vineLeafSageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5b9b8d,
    map: botanicalLeafTex.map,
    bumpMap: botanicalLeafTex.bumpMap,
    bumpScale: 0.011,
    emissive: new THREE.Color(0x2d5f5b),
    emissiveIntensity: 0.30,
    roughness: 0.46,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const vineLeafLightMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8ac4bb,
    map: botanicalLeafTex.map,
    bumpMap: botanicalLeafTex.bumpMap,
    bumpScale: 0.011,
    emissive: new THREE.Color(0x41747a),
    emissiveIntensity: 0.34,
    roughness: 0.38,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }));
  const vineLeafTiers = [vineLeafMat, vineLeafSageMat, vineLeafLightMat];

  // 石瓮与花钵内湿润沃土与天鹅绒苔藓封顶材质（杜绝任何中空黑洞）
  const urnSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2b241e,
    roughness: 0.96,
    metalness: 0.02,
  }));
  const urnMossMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x38634f,
    emissive: new THREE.Color(0x1c3d30),
    emissiveIntensity: 0.24,
    roughness: 0.88,
    metalness: 0.02,
  }));

  // 蕊心璀璨暖香槟金花蕊（emissiveIntensity ~0.85，令每朵盛放月光玫瑰清晰呈现杯状白瓣托金心）
  const starStamenGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffe9b5,
    emissive: new THREE.Color(0xf0bc54),
    emissiveIntensity: 0.85,
    roughness: 0.26,
  }));
  const starStamenIceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfbeed0,
    emissive: new THREE.Color(0xe6c372),
    emissiveIntensity: 0.78,
    roughness: 0.28,
  }));

  /** 构建真正三维杯状内凹 + 瓣尖轻柔外翻卷曲的月光玫瑰花瓣网格（绝非扁平贴片或球体！） */
  function buildCurvedPetalGeo(maxHalfW, height, cupDepth, curlOut, segU = 6, segV = 6) {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      // 倒卵心形玫瑰瓣轮廓：基部纤细 -> 中上丰满 -> 瓣顶优雅微收
      const baseTap = Math.pow(Math.sin(Math.min(1, v * 1.06) * Math.PI * 0.86), 0.72);
      const topNotch = v > 0.82 ? 1.0 - Math.pow((v - 0.82) / 0.18, 2.0) * 0.42 : 1.0;
      const halfW = maxHalfW * (0.12 + 0.88 * baseTap) * topNotch;
      const curlT = Math.max(0, (v - 0.52) / 0.48);
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const us = u * 2 - 1;
        const px = us * halfW;
        // 瓣顶中央轻微心形弧缺
        const tipDip = v > 0.85 ? (1.0 - us * us) * 0.0022 * ((v - 0.85) / 0.15) : 0;
        const py = v * height - tipDip;
        // 中下部向内成杯状包裹(-z)，上半瓣缘轻柔向外翻卷(+z)形成丝绒花瓣卷边
        const cup = -cupDepth * (1.0 - us * us) * Math.sin(v * Math.PI);
        const curl = curlOut * Math.pow(curlT, 1.8) * (0.62 + 0.38 * us * us);
        const pz = cup + curl;
        positions.push(px, py, pz);
        uvs.push(u, v);
      }
    }
    const row = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * row + iu;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 面向 15m 英雄机位的风格化月光玫瑰尺寸（较写实微距放大 ~2.45x，拱肩主花直径 0.18-0.24m，中段 0.13-0.16m）
  const outerPetalGeo = buildCurvedPetalGeo(0.054, 0.100, 0.021, 0.028, 6, 6);
  const innerPetalGeo = buildCurvedPetalGeo(0.038, 0.074, 0.025, 0.011, 5, 5);

  // 五裂尖萼片绿托（同步 2.45x 比例，从侧面与仰视清晰承托玫瑰花冠）
  const calyxGeo = (() => {
    const pos = [];
    const uvs = [];
    const idx = [];
    let vBase = 0;
    const cs = 2.45;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const tx = -sa;
      const tz = ca;
      const pts = [
        [(ca * 0.003 + tx * 0.0045) * cs, -0.006 * cs, (sa * 0.003 + tz * 0.0045) * cs, 0.2, 0.0],
        [(ca * 0.003 - tx * 0.0045) * cs, -0.006 * cs, (sa * 0.003 - tz * 0.0045) * cs, 0.8, 0.0],
        [(ca * 0.014 + tx * 0.0038) * cs, -0.001 * cs, (sa * 0.014 + tz * 0.0038) * cs, 0.15, 0.55],
        [(ca * 0.014 - tx * 0.0038) * cs, -0.001 * cs, (sa * 0.014 - tz * 0.0038) * cs, 0.85, 0.55],
        [ca * 0.025 * cs, -0.007 * cs, sa * 0.025 * cs, 0.5, 1.0],
      ];
      for (let i = 0; i < pts.length; i++) {
        pos.push(pts[i][0], pts[i][1], pts[i][2]);
        uvs.push(pts[i][3], pts[i][4]);
      }
      idx.push(vBase, vBase + 1, vBase + 3, vBase, vBase + 3, vBase + 2, vBase + 2, vBase + 3, vBase + 4);
      vBase += 5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  })();

  // 璀璨香槟金多层花蕊冠（放大 ~2.55x 与大玫瑰瓣比例协调，远距亦能一眼辨出杯瓣托金心）
  const stamenCrownGeo = (() => {
    const pos = [];
    const idx = [];
    let vBase = 0;
    const ss = 2.55;
    const pushPyramid = (cx, cy, cz, rx, ry, rz, tiltA, tiltR) => {
      const ca = Math.cos(tiltA);
      const sa = Math.sin(tiltA);
      const ox = (cx + ca * tiltR) * ss;
      const oz = (cz + sa * tiltR) * ss;
      const scx = cx * ss;
      const scy = cy * ss;
      const scz = cz * ss;
      const srx = rx * ss;
      const sry = ry * ss;
      const srz = rz * ss;
      const b0 = [scx + srx, scy, scz];
      const b1 = [scx, scy, scz + srz];
      const b2 = [scx - srx, scy, scz];
      const b3 = [scx, scy, scz - srz];
      const tip = [ox, scy + sry, oz];
      const bot = [scx, scy - sry * 0.35, scz];
      const verts = [b0, b1, b2, b3, tip, bot];
      for (let i = 0; i < verts.length; i++) pos.push(verts[i][0], verts[i][1], verts[i][2]);
      idx.push(
        vBase + 0, vBase + 1, vBase + 4,
        vBase + 1, vBase + 2, vBase + 4,
        vBase + 2, vBase + 3, vBase + 4,
        vBase + 3, vBase + 0, vBase + 4,
        vBase + 1, vBase + 0, vBase + 5,
        vBase + 2, vBase + 1, vBase + 5,
        vBase + 3, vBase + 2, vBase + 5,
        vBase + 0, vBase + 3, vBase + 5
      );
      vBase += 6;
    };
    pushPyramid(0, 0.005, 0, 0.0056, 0.0072, 0.0056, 0, 0);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      pushPyramid(Math.cos(a) * 0.0062, 0.006, Math.sin(a) * 0.0062, 0.0025, 0.0075, 0.0025, a, 0.0042);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  })();

  // 精致三裂尖叶常春藤叶片（放大 ~1.9x 令 15m 机位叶冠丰茂优雅 + 保留标准化叶脉 UV 与中肋 V 折）
  const ivyLeafGeo = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.008);
    sh.quadraticCurveTo(0.018, -0.005, 0.036, 0.012);
    sh.quadraticCurveTo(0.052, 0.028, 0.048, 0.048); // 右侧尖裂片
    sh.quadraticCurveTo(0.034, 0.046, 0.025, 0.056); // 裂凹
    sh.quadraticCurveTo(0.024, 0.082, 0, 0.112);     // 纤细中央尖端
    sh.quadraticCurveTo(-0.024, 0.082, -0.025, 0.056);
    sh.quadraticCurveTo(-0.034, 0.046, -0.048, 0.048); // 左侧尖裂片
    sh.quadraticCurveTo(-0.052, 0.028, -0.036, 0.012);
    sh.quadraticCurveTo(-0.018, -0.005, 0, 0.008);
    const geo = new THREE.ShapeGeometry(sh, 4);
    const lp = geo.attributes.position;
    const luv = geo.attributes.uv;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const ly = lp.getY(i);
      const vn = THREE.MathUtils.clamp((ly + 0.005) / 0.117, 0, 1);
      const un = THREE.MathUtils.clamp((lx + 0.052) / 0.104, 0, 1);
      if (luv) luv.setXY(i, un, vn);
      // 中肋微 V 折 + 沿叶长轻拱下垂 + 侧裂片柔卷
      const arch = Math.sin(vn * Math.PI) * 0.015 - vn * vn * 0.013;
      const vFold = -Math.abs(lx) * 0.24;
      lp.setZ(i, arch + vFold);
    }
    lp.needsUpdate = true;
    if (luv) luv.needsUpdate = true;
    geo.scale(1.9, 1.9, 1.9);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  })();

  // 精致尖椭圆微锯齿月季小叶（同步放大 ~1.85x，带标准化叶脉 UV 与三维中肋折弧）
  const sculptedLeafGeo = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(0.016, 0.016);
    sh.lineTo(0.022, 0.032);
    sh.lineTo(0.019, 0.042);
    sh.lineTo(0.023, 0.054);
    sh.lineTo(0.016, 0.068);
    sh.lineTo(0.009, 0.082);
    sh.lineTo(0, 0.098);
    sh.lineTo(-0.009, 0.082);
    sh.lineTo(-0.016, 0.068);
    sh.lineTo(-0.023, 0.054);
    sh.lineTo(-0.019, 0.042);
    sh.lineTo(-0.022, 0.032);
    sh.lineTo(-0.016, 0.016);
    sh.closePath();
    const geo = new THREE.ShapeGeometry(sh, 2);
    const lp = geo.attributes.position;
    const luv = geo.attributes.uv;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const ly = lp.getY(i);
      const vn = THREE.MathUtils.clamp(ly / 0.098, 0, 1);
      const un = THREE.MathUtils.clamp((lx + 0.024) / 0.048, 0, 1);
      if (luv) luv.setXY(i, un, vn);
      lp.setZ(i, Math.sin(vn * Math.PI) * 0.014 - vn * vn * 0.010 - Math.abs(lx) * 0.28);
    }
    lp.needsUpdate = true;
    if (luv) luv.needsUpdate = true;
    geo.scale(1.85, 1.85, 1.85);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  })();

  const BOTANICAL_UP = new THREE.Vector3(0, 1, 0);
  const _botFaceTmp = new THREE.Vector3();
  const _botSpinQuat = new THREE.Quaternion();

  /** 沿路径渐细的有机藤茎管体几何体（从粗壮木质茎基部自然收细至纤细嫩尖） */
  function buildTaperedVineGeo(curve, tubularSegs, rStart, rEnd, radialSegs = 7) {
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();
    const B = new THREE.Vector3();
    const vert = new THREE.Vector3();
    const norm = new THREE.Vector3();

    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      curve.getPointAt(t, P);
      N.copy(frames.normals[i]);
      B.copy(frames.binormals[i]);
      const r = rStart + (rEnd - rStart) * Math.pow(t, 0.85);
      for (let j = 0; j <= radialSegs; j++) {
        const v = (j / radialSegs) * Math.PI * 2;
        const sinV = Math.sin(v);
        const cosV = -Math.cos(v);
        norm.set(
          cosV * N.x + sinV * B.x,
          cosV * N.y + sinV * B.y,
          cosV * N.z + sinV * B.z
        ).normalize();
        vert.copy(P).addScaledVector(norm, r);
        positions.push(vert.x, vert.y, vert.z);
        normals.push(norm.x, norm.y, norm.z);
        uvs.push(t * 4.0, j / radialSegs);
      }
    }
    const stride = radialSegs + 1;
    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return tracker.geo(geo);
  }

  /** 单株精致多瓣层叠月光玫瑰/星光茉莉（内芯紧卷 4 瓣 + 外围舒展 5-6 瓣 + 绿萼托 + 暖香槟金花蕊；拱肩直径 0.18-0.24m，中段 0.13-0.16m） */
  function buildSingleRoseBloom(parent, x, y, z, scale = 0.84, isBlue = false, isGoldCore = true, tiltX = 0, tiltZ = 0, faceDir = null) {
    const bloom = new THREE.Group();
    bloom.position.set(x, y, z);
    if (faceDir && faceDir.lengthSq() > 1e-6) {
      _botFaceTmp.copy(faceDir).normalize();
      bloom.quaternion.setFromUnitVectors(BOTANICAL_UP, _botFaceTmp);
      _botSpinQuat.setFromAxisAngle(BOTANICAL_UP, rng() * Math.PI * 2);
      bloom.quaternion.multiply(_botSpinQuat);
    } else {
      bloom.rotation.set(tiltX, rng() * Math.PI * 2, tiltZ);
    }
    // 风格化英雄可读尺寸：scale 0.56..1.08 对应直径 ~0.128..0.242m
    const s = THREE.MathUtils.clamp(scale, 0.52, 1.10);
    bloom.scale.setScalar(s);

    const outerMat = isBlue ? roseIceMat : roseWhiteMat;
    const innerMat = isBlue ? roseBlueMat : roseIceMat;

    // 1. 底部五裂深翠花萼托
    const calyx = new THREE.Mesh(calyxGeo, vineLeafMat);
    bloom.add(calyx);

    // 2. 外围 5-6 枚舒展微卷丝绒花瓣（外翻瓣唇 + 清晰瓣间空气缝隙）
    const outerCount = rng() > 0.45 ? 6 : 5;
    const phase0 = rng() * Math.PI * 2;
    for (let p = 0; p < outerCount; p++) {
      const a = phase0 + (p / outerCount) * Math.PI * 2 + (rng() - 0.5) * 0.14;
      const pet = new THREE.Mesh(outerPetalGeo, outerMat);
      pet.rotation.y = a;
      pet.rotation.x = 1.00 + (p % 2) * 0.11 + (rng() - 0.5) * 0.07;
      pet.scale.setScalar(0.94 + rng() * 0.12);
      pet.position.set(Math.sin(a) * 0.0135, 0.005, Math.cos(a) * 0.0135);
      bloom.add(pet);
    }

    // 3. 内芯 4 枚紧卷深杯花心瓣（冷珍珠浅影与外瓣形成清晰立体对比）
    for (let p = 0; p < 4; p++) {
      const a = phase0 + 0.48 + (p / 4) * Math.PI * 2 + (rng() - 0.5) * 0.12;
      const pet = new THREE.Mesh(innerPetalGeo, innerMat);
      pet.rotation.y = a;
      pet.rotation.x = 0.34 + (p % 2) * 0.10;
      pet.scale.setScalar(0.84 + rng() * 0.14);
      pet.position.set(Math.sin(a) * 0.008, 0.013, Math.cos(a) * 0.008);
      bloom.add(pet);
    }

    // 4. 蕊心璀璨暖香槟金花蕊冠（清晰坐于内杯花心之中）
    const core = new THREE.Mesh(stamenCrownGeo, isGoldCore ? starStamenGoldMat : starStamenIceMat);
    core.position.y = 0.012;
    bloom.add(core);

    parent.add(bloom);
    return core;
  }

  /** 待放含苞月光玫瑰花蕾（深翠五裂花萼 + 3 枚紧抱螺旋内瓣，尺寸 0.10-0.13m，无任何球体） */
  function buildRoseBud(parent, x, y, z, scale = 0.78, isBlue = false, faceDir = null) {
    const bud = new THREE.Group();
    bud.position.set(x, y, z);
    if (faceDir && faceDir.lengthSq() > 1e-6) {
      _botFaceTmp.copy(faceDir).normalize();
      bud.quaternion.setFromUnitVectors(BOTANICAL_UP, _botFaceTmp);
      _botSpinQuat.setFromAxisAngle(BOTANICAL_UP, rng() * Math.PI * 2);
      bud.quaternion.multiply(_botSpinQuat);
    }
    const s = THREE.MathUtils.clamp(scale, 0.52, 0.98);
    bud.scale.setScalar(s);

    const calyx = new THREE.Mesh(calyxGeo, vineLeafMat);
    calyx.scale.set(0.76, 1.15, 0.76);
    bud.add(calyx);

    const budMat = isBlue ? roseIceMat : roseWhiteMat;
    for (let p = 0; p < 3; p++) {
      const a = (p / 3) * Math.PI * 2 + 0.35;
      const pet = new THREE.Mesh(innerPetalGeo, p === 0 ? roseBlueMat : budMat);
      pet.rotation.y = a;
      pet.rotation.x = 0.18 + p * 0.03;
      pet.scale.set(0.78, 0.96, 0.78);
      pet.position.set(Math.sin(a) * 0.005, 0.007, Math.cos(a) * 0.005);
      bud.add(pet);
    }
    parent.add(bud);
    return bud;
  }

  /** 沿自然舒展方向安放单枚带叶脉 3 阶色差常春藤/月季尖叶 */
  function addBotanicalLeaf(parent, x, y, z, dirVec, scale = 0.85, tierIdx = 0, isIvy = true, roll = 0) {
    const mat = vineLeafTiers[((tierIdx % 3) + 3) % 3];
    const leaf = new THREE.Mesh(isIvy ? ivyLeafGeo : sculptedLeafGeo, mat);
    leaf.position.set(x, y, z);
    if (dirVec && dirVec.lengthSq() > 1e-6) {
      _botFaceTmp.copy(dirVec).normalize();
      leaf.quaternion.setFromUnitVectors(BOTANICAL_UP, _botFaceTmp);
      if (roll) {
        _botSpinQuat.setFromAxisAngle(BOTANICAL_UP, roll);
        leaf.quaternion.multiply(_botSpinQuat);
      }
    }
    leaf.scale.setScalar(scale);
    parent.add(leaf);
    return leaf;
  }

  /** 石瓮与低矮花盆用错落精致月光月季花丛（彻底告别过曝白球与绿块） */
  function buildRoseCluster(parent, cx, cy, cz, count = 6, spread = 0.24, scaleMult = 0.66) {
    const cores = [];
    const leafCnt = Math.max(9, count + 5);
    for (let i = 0; i < leafCnt; i++) {
      const a = (i / leafCnt) * Math.PI * 2 + rng() * 0.45;
      const r = spread * (0.44 + rng() * 0.56);
      const dir = new THREE.Vector3(Math.cos(a) * 0.88, 0.32 + rng() * 0.34, Math.sin(a) * 0.88);
      addBotanicalLeaf(
        parent,
        cx + Math.cos(a) * r * 0.72,
        cy - 0.02 + rng() * 0.05,
        cz + Math.sin(a) * r * 0.72,
        dir,
        (0.72 + rng() * 0.32) * scaleMult,
        i,
        i % 2 === 0,
        (rng() - 0.5) * 0.7
      );
    }
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rng() * 0.42;
      const r = i === 0 ? spread * 0.14 : spread * (0.46 + rng() * 0.50);
      const bx = cx + Math.cos(a) * r;
      const bz = cz + Math.sin(a) * r;
      const by = cy + (i === 0 ? 0.11 : 0.025 + rng() * 0.065) * scaleMult;
      const faceDir = new THREE.Vector3(Math.cos(a) * 0.42, 0.86, Math.sin(a) * 0.42);
      if (i > 0 && i % 3 === 2) {
        buildRoseBud(parent, bx, by, bz, (0.86 + rng() * 0.20) * scaleMult, i % 2 === 1, faceDir);
      } else {
        const core = buildSingleRoseBloom(
          parent,
          bx,
          by,
          bz,
          (0.82 + rng() * 0.28) * scaleMult,
          i % 3 === 1,
          true,
          0,
          0,
          faceDir
        );
        cores.push(core);
      }
    }
    return cores;
  }

  pierXs.forEach((px, idx) => {
    const isCorner = idx === 0 || idx === pierXs.length - 1;
    const pScale = isCorner ? 1.10 : 1.0;
    const isUrnPier = Math.abs(px) >= 11.5;
    const pierG = new THREE.Group();
    pierG.position.set(px, 0, -3.1);

    const pBase = new THREE.Mesh(pierBaseGeo, trimStoneMat);
    pBase.position.y = 0.08;
    pBase.scale.set(pScale, 1, pScale);
    const pStep = new THREE.Mesh(pierPlinthStepGeo, porcelainMat);
    pStep.position.y = 0.19;
    pStep.scale.set(pScale, 1, pScale);
    const pier = new THREE.Mesh(pierBodyGeo, porcelainMat);
    pier.position.y = 0.61;
    pier.scale.set(pScale, 1, pScale);
    pier.castShadow = true;
    const panelGoldF = new THREE.Mesh(pierPanelGoldFGeo, goldMat);
    panelGoldF.position.y = 0.61;
    panelGoldF.scale.set(pScale, 1, pScale);
    const panelGoldS = new THREE.Mesh(pierPanelGoldSGeo, goldMat);
    panelGoldS.position.y = 0.61;
    panelGoldS.scale.set(pScale, 1, pScale);
    const panelF = new THREE.Mesh(pierPanelGeo, quoinStoneMat);
    panelF.position.y = 0.61;
    panelF.scale.set(pScale, 1, pScale);
    const panelS = new THREE.Mesh(pierPanelSideGeo, quoinStoneMat);
    panelS.position.y = 0.61;
    panelS.scale.set(pScale, 1, pScale);
    const pNeck = new THREE.Mesh(pierNeckGeo, goldMat);
    pNeck.position.y = 1.028;
    pNeck.scale.set(pScale, 1, pScale);
    const cap = new THREE.Mesh(pierCapGeo, porcelainMat);
    cap.position.y = 1.095;
    cap.scale.set(pScale, 1, pScale);
    pierG.add(pBase, pStep, pier, panelGoldF, panelGoldS, panelF, panelS, pNeck, cap);
    root.add(pierG);

    if (isUrnPier) {
      // 仅在最外翼 ±15.6 / ±12.0 放置对称古典雪瓷美第奇花瓮与立体月季簇（中央视廊完全通透）
      const urnG = new THREE.Group();
      urnG.position.set(px, 1.14, -3.1);
      if (isCorner) urnG.scale.setScalar(1.08);
      const urn = new THREE.Mesh(urnBowlGeo, porcelainMat);
      const urnSoil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.268, 0.228, 0.07, 18)), urnSoilMat);
      urnSoil.position.y = 0.56;
      const urnMoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.255, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), urnMossMat);
      urnMoss.scale.set(1.0, 0.28, 1.0);
      urnMoss.position.y = 0.578;
      const urnRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.016, 8, 22)), goldMat);
      urnRing.rotation.x = Math.PI * 0.5;
      urnRing.position.y = 0.34;
      const handleL = new THREE.Mesh(urnHandleGeo, trimStoneMat);
      const handleR = new THREE.Mesh(urnHandleGeo, trimStoneMat);
      handleR.rotation.y = Math.PI;
      urnG.add(urn, urnSoil, urnMoss, urnRing, handleL, handleR);
      root.add(urnG);
      buildRoseCluster(root, px, 1.74, -3.1, 6, 0.24);
    } else {
      // ±4.0 / ±8.0 换装精致修长古典车削雪瓷花蕾柱顶饰 + 鎏金星尖（同步 1.14m 柱帽顶面零浮空）
      const spire = new THREE.Mesh(finialSpireGeo, porcelainMat);
      spire.position.set(px, 1.14, -3.1);
      const spireCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.013, 8, 22)), goldMat);
      spireCollar.rotation.x = Math.PI * 0.5;
      spireCollar.position.set(px, 1.42, -3.1);
      const spireApex = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), goldMat);
      spireApex.scale.set(0.85, 1.45, 0.85);
      spireApex.position.set(px, 1.69, -3.1);
      root.add(spire, spireCollar, spireApex);
    }
  });

  // ==========================================================================
  // 宅邸双翼外立面精雕建筑套件：石材隅石（Quoins）、深凹哥特窗套、古典齿饰檐口线脚
  // ==========================================================================
  const quoinLongGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.34, 0.16));
  const quoinShortGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.34, 0.16));
  const facadeDentilGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.26));
  const recessedGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(true) || null,
    emissiveMap: worldTex?.windowPanes?.(true) || null,
    emissive: new THREE.Color(0xffca74),
    emissiveIntensity: 1.05,
    roughness: 0.18,
    metalness: 0.12,
  }));

  // 共享深凹哥特尖拱窗套（ExtrudeGeometry 阶梯倒角石框 + 挑出窗台牛腿 + 窗棂与四叶草花格）
  const winSurroundShape = new THREE.Shape();
  winSurroundShape.moveTo(-0.74, 0);
  winSurroundShape.lineTo(-0.74, 2.05);
  winSurroundShape.quadraticCurveTo(-0.72, 2.75, 0, 3.08);
  winSurroundShape.quadraticCurveTo(0.72, 2.75, 0.74, 2.05);
  winSurroundShape.lineTo(0.74, 0);
  winSurroundShape.lineTo(0.48, 0);
  winSurroundShape.lineTo(0.48, 2.00);
  winSurroundShape.quadraticCurveTo(0.46, 2.54, 0, 2.78);
  winSurroundShape.quadraticCurveTo(-0.46, 2.54, -0.48, 2.00);
  winSurroundShape.lineTo(-0.48, 0);
  winSurroundShape.closePath();
  const winSurroundGeo = tracker.geo(new THREE.ExtrudeGeometry(winSurroundShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  winSurroundGeo.translate(0, 0, -0.22);

  function addManorFacadeDetails(parentGate, wallWidth = 7.4, { windowSides = [-2.45, 2.45] } = {}) {
    const halfW = wallWidth * 0.5;
    // 1. 两侧转角凹凸交错石材隅石（Rusticated Ashlar Quoins，14 层）
    [-halfW + 0.04, halfW - 0.04].forEach((qx) => {
      const sign = qx < 0 ? 1 : -1;
      for (let row = 0; row < 14; row++) {
        const isLong = row % 2 === 0;
        const w = isLong ? 0.56 : 0.36;
        const block = new THREE.Mesh(isLong ? quoinLongGeo : quoinShortGeo, quoinStoneMat);
        block.position.set(qx + sign * (w * 0.5 - 0.06), 0.24 + row * 0.38, 0.06);
        parentGate.add(block);
      }
    });

    // 2. 门廊外侧深凹哥特尖拱窗套（后侧开窗、前侧留出完整雪瓷画廊壁面供星夜挂画贴墙悬挂，零叠窗！）
    windowSides.forEach((wx) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 1.38, 0.04);

      const surround = new THREE.Mesh(winSurroundGeo, porcelainMat);
      // 深凹窗台、双小牛腿与拱心饰石
      const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.64, 0.16, 0.62)), quoinStoneMat);
      sill.position.set(0, -0.06, 0.12);
      [-0.58, 0.58].forEach((cx) => {
        const sc = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.28, 0.38)), trimStoneMat);
        sc.position.set(cx, -0.24, 0.10);
        wg.add(sc);
      });
      const winKey = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.34, 0.52)), quoinStoneMat);
      winKey.position.set(0, 2.94, 0.05);

      // 深凹 0.18m 的暖烛哥特彩玻窗面 + 石窗棂 + 顶部四叶草圆窗花
      const glassPane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.96, 2.55)), recessedGlassMat);
      glassPane.position.set(0, 1.30, -0.14);
      const mullion = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 2.28, 8)), porcelainMat);
      mullion.position.set(0, 1.15, -0.04);
      const transom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.065, 0.10)), porcelainMat);
      transom.position.set(0, 1.98, -0.04);
      const oculus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.035, 8, 20)), porcelainMat);
      oculus.position.set(0, 2.34, -0.02);

      wg.add(surround, sill, winKey, glassPane, mullion, transom, oculus);
      parentGate.add(wg);
    });

    // 3. 顶部多层古典檐口线脚（额枋 + 雕花檐壁 + 齿饰托块 + 挑出倒角檐冠 + 蓝灰石板女儿墙）
    const architrave = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth + 0.3, 0.22, 0.96)), trimStoneMat);
    architrave.position.set(0, 5.56, 0.06);
    const frieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth + 0.2, 0.38, 0.88)), quoinStoneMat);
    frieze.position.set(0, 5.84, 0.04);
    const goldFriezeLine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth + 0.34, 0.055, 0.98)), goldMat);
    goldFriezeLine.position.set(0, 5.66, 0.08);
    const corona = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth + 0.65, 0.24, 1.24)), porcelainMat);
    corona.position.set(0, 6.18, 0.16);
    const parapet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(wallWidth + 0.4, 0.42, 0.82)), slateTrimMat);
    parapet.position.set(0, 6.50, -0.02);
    parentGate.add(architrave, frieze, goldFriezeLine, corona, parapet);

    // 檐口下排密布雕刻齿饰（Dentil Molding）
    for (let dx = -halfW + 0.25; dx <= halfW - 0.25; dx += 0.42) {
      const dent = new THREE.Mesh(facadeDentilGeo, porcelainMat);
      dent.position.set(dx, 6.02, 0.48);
      parentGate.add(dent);
    }
  }

  // 1.3 左出口实体建筑：公爵府雪瓷石雕拱廊侧门（通往 hallway，位于 x = -15.5, z = 0.6）
  const hallwayGate = new THREE.Group();
  hallwayGate.position.set(-15.5, 0, 0.6);
  hallwayGate.rotation.y = Math.PI * 0.5;
  root.add(hallwayGate);

  const hwWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.4, 6.0, 0.72)), porcelainMat);
  hwWall.position.set(0, 3.0, -0.36);
  hallwayGate.add(hwWall);
  addManorFacadeDetails(hallwayGate, 7.4, { windowSides: [2.45] });

  // 门洞凹槽与暖烛内景发光屏
  const hwGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffe4b5,
    emissive: new THREE.Color(0xffb85c),
    emissiveIntensity: 1.12,
    roughness: 0.25,
  }));
  const hwInner = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.05, 3.6)), hwGlowMat);
  hwInner.position.set(0, 1.85, 0.02);
  hallwayGate.add(hwInner);

  // 半掩深蓝胡桃木雕花双门
  const doorWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x243452,
    normalMap: walnutPbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.54,
    metalness: 0.14,
  }));
  const hwDoorL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 3.45, 0.12)), doorWoodMat);
  hwDoorL.position.set(-0.92, 1.78, 0.36);
  hwDoorL.rotation.y = 0.75;
  const hwDoorR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 3.45, 0.12)), doorWoodMat);
  hwDoorR.position.set(0.92, 1.78, 0.36);
  hwDoorR.rotation.y = -0.68;
  hallwayGate.add(hwDoorL, hwDoorR);

  // 双侧罗马雪瓷门柱与圆拱门楣
  [-1.35, 1.35].forEach((px) => {
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.25, 3.9, 16)), porcelainMat);
    col.position.set(px, 1.95, 0.22);
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.28, 0.64)), quoinStoneMat);
    cap.position.set(px, 3.98, 0.22);
    hallwayGate.add(col, cap);
  });
  const hwArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.35, 0.22, 10, 24, Math.PI)), porcelainMat);
  hwArch.position.set(0, 3.95, 0.22);
  const hwPediment = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.5, 0.30, 0.92)), porcelainMat);
  hwPediment.position.set(0, 5.42, 0.16);
  const hwCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.32, 0)), goldMat);
  hwCrest.position.set(0, 5.26, 0.44);
  const hwStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.8, 0.14, 0.88)), trimStoneMat);
  hwStep.position.set(0, 0.07, 0.44);
  hallwayGate.add(hwArch, hwPediment, hwCrest, hwStep);

  const hwLight = new THREE.PointLight(0xffbd66, 3.4, 12, 1.6);
  hwLight.position.set(0, 2.5, 1.15);
  hallwayGate.add(hwLight);

  const hwShaft = H.createVolumetricShaft(tracker, {
    topR: 0.65, botR: 1.95, height: 6.2, color: 0xffd18c, opacity: 0.16,
  });
  hwShaft.mesh.position.set(0, 1.4, 2.1);
  hwShaft.mesh.rotation.set(1.02, 0, 0);
  hallwayGate.add(hwShaft.mesh);

  // 1.4 右出口实体建筑：精致落地雕花彩窗高门（通往 study，位于 x = 15.5, z = 0.6）
  const studyGate = new THREE.Group();
  studyGate.position.set(15.5, 0, 0.6);
  studyGate.rotation.y = -Math.PI * 0.5;
  root.add(studyGate);

  const stWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.4, 6.0, 0.72)), porcelainMat);
  stWall.position.set(0, 3.0, -0.36);
  studyGate.add(stWall);
  addManorFacadeDetails(studyGate, 7.4, { windowSides: [-2.45] });

  // 落地彩窗玻璃高门 + 暖金书灯透光层
  const studyPaneMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(true) || null,
    emissiveMap: worldTex?.windowPanes?.(true) || null,
    emissive: new THREE.Color(0xffc970),
    emissiveIntensity: 1.08,
    roughness: 0.16,
    metalness: 0.12,
  }));
  const stGlass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.2, 4.1)), studyPaneMat);
  stGlass.position.set(0, 2.15, 0.04);
  studyGate.add(stGlass);

  // 半圆星夜彩玻门头
  const stFanlightMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.stainedGlass?.('starry') || null,
    emissiveMap: worldTex?.stainedGlass?.('starry') || null,
    emissive: new THREE.Color(0xffe0a0),
    emissiveIntensity: 1.15,
    roughness: 0.18,
  }));
  const stFanlight = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(1.12, 24, 0, Math.PI)), stFanlightMat);
  stFanlight.position.set(0, 4.2, 0.05);
  studyGate.add(stFanlight);

  // 精致白色法式雕花门棂格 + 黄铜门把手
  const mullionV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 4.15, 0.16)), porcelainMat);
  mullionV.position.set(0, 2.15, 0.1);
  studyGate.add(mullionV);
  [1.05, 2.15, 3.25, 4.2].forEach((my) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.3, 0.09, 0.16)), porcelainMat);
    bar.position.set(0, my, 0.1);
    studyGate.add(bar);
  });
  [-0.18, 0.18].forEach((hx) => {
    const handle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8)), brassMat);
    handle.position.set(hx, 1.38, 0.22);
    studyGate.add(handle);
  });

  // 落地高门双石柱、拱冠与雕花雨篷
  [-1.36, 1.36].forEach((px) => {
    const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 4.4, 0.56)), porcelainMat);
    jamb.position.set(px, 2.2, 0.14);
    studyGate.add(jamb);
  });
  const stArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.32, 0.20, 10, 24, Math.PI)), porcelainMat);
  stArch.position.set(0, 4.22, 0.18);
  const stCanopy = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.4, 0.22, 1.15)), trimStoneMat);
  stCanopy.position.set(0, 5.44, 0.34);
  const stStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.8, 0.14, 0.88)), trimStoneMat);
  stStep.position.set(0, 0.07, 0.44);
  studyGate.add(stArch, stCanopy, stStep);

  const stLight = new THREE.PointLight(0xffcb74, 3.2, 12, 1.6);
  stLight.position.set(0, 2.6, 1.15);
  studyGate.add(stLight);

  // 通过 H.buildPortalsFromMeta 绑定与 world-map-registry.js 严格一致的双出口，并对齐主角默认出生点与中央星盘 z = 0.40 同心
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    {
      hallway: { x: -13.2, z: 0.6, spawnX: -11.4, spawnZ: 0.7, radius: 2.2, color: 0xffcf7d },
      study: { x: 13.2, z: 0.6, spawnX: 11.4, spawnZ: 0.7, radius: 2.2, color: 0x93c5fd },
    },
    SCENE_META.walkBounds
  );
  spawns.default = [0, 0.40];
  const portalMarkerEntries = portalMarkers.map((mk, idx) => {
    let ringMat = null;
    mk.group.userData.isFloorMarker = true;
    mk.group.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.geometry && obj.geometry.type === 'OctahedronGeometry') {
        obj.visible = false;
      } else if (obj.material && obj.material.uniforms && obj.material.uniforms.uOpacity) {
        ringMat = obj.material;
        ringMat.uniforms.uOpacity.value = 0;
        obj.visible = false;
      }
    });
    if (mk.ring) mk.ring.visible = false;
    if (mk.gem) mk.gem.visible = false;
    mk.group.visible = false;
    const pt = portals[idx] || { x: mk.group.position.x, z: mk.group.position.z };
    return { mk, ringMat, x: pt.x, z: pt.z };
  });

  // ==========================================================================
  // 阶段 2：再精细化 — 三座星藤石拱门、水晶风铃、黄铜天文望远镜、铸铁茶桌与远方全景世界
  // ==========================================================================

  // 2.1 唯一精雕 48 段雪瓷花拱门体系（多层阶梯柱头与拱心石 + 外贴零穿柱霜翠银绿星藤 + 立体多瓣月季星蕊）
  const starBloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6f6ff,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 1.15,
    roughness: 0.22,
  }));
  const starBloomGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: new THREE.Color(0xe6c678),
    emissiveIntensity: 1.05,
    roughness: 0.22,
  }));
  // 月光橄榄鼠尾草木质主茎与嫩枝材质（哑光木质粗糙度 >= 0.86，彻底消除柱脚螺旋绿藤塑料软管感）
  const vineBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4d6b58,
    normalMap: walnutPbr.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    emissive: new THREE.Color(0x243c30),
    emissiveIntensity: 0.20,
    roughness: 0.88,
    metalness: 0.01,
    envMapIntensity: 0.35,
  }));
  const vineShootMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5a8c76,
    emissive: new THREE.Color(0x284b3e),
    emissiveIntensity: 0.20,
    roughness: 0.86,
    metalness: 0.01,
    envMapIntensity: 0.35,
  }));
  // 拱心石深皇家蓝宝石多切面晶石材质（压低自发光彻底杜绝过曝亮青，强化深蓝与冰白高光切面反差！）
  const keystoneGemMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x0e2f8a,
    emissive: new THREE.Color(0x1540a8),
    emissiveIntensity: 0.14,
    roughness: 0.05,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    flatShading: true,
  }));
  const keystoneFacetHiMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    emissive: new THREE.Color(0x7cb8ff),
    emissiveIntensity: 0.26,
    roughness: 0.04,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    flatShading: true,
  }));

  // 精雕八面倒角祖母绿阶梯切工蓝宝石菱晶（非索引硬棱法线，暗蓝宝石与上冠冰白反光棱清晰分明）
  const keystoneLozengeGeo = (() => {
    const girdle = [
      [0.0, 0.148],
      [0.066, 0.086],
      [0.098, 0.0],
      [0.066, -0.086],
      [0.0, -0.148],
      [-0.066, -0.086],
      [-0.098, 0.0],
      [-0.066, 0.086],
    ];
    const crownScale = 0.54;
    const crownZ = 0.054;
    const girdleZ = 0.008;
    const backZ = -0.024;
    const pos = [];
    const pushTri = (a, b, c) => {
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    };
    const centerFront = [0, 0, crownZ + 0.008];
    const centerBack = [0, 0, backZ];
    for (let i = 0; i < 8; i++) {
      const n = (i + 1) % 8;
      const g0 = [girdle[i][0], girdle[i][1], girdleZ];
      const g1 = [girdle[n][0], girdle[n][1], girdleZ];
      const c0 = [girdle[i][0] * crownScale, girdle[i][1] * crownScale, crownZ];
      const c1 = [girdle[n][0] * crownScale, girdle[n][1] * crownScale, crownZ];
      // 冠部斜切面（2 三角形构成硬朗倒角切面）
      pushTri(g0, c0, c1);
      pushTri(g0, c1, g1);
      // 顶面微拱星切面
      pushTri(centerFront, c1, c0);
      // 背面亭部收底
      pushTri(centerBack, g0, g1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    return tracker.geo(geo);
  })();
  // 上冠左/右两条锐利冰白折光斜切反光棱（模拟深蓝宝石的高光火彩切面）
  const keystoneCatchlightGeo = (() => {
    const pos = [];
    const pushTri = (a, b, c) => {
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    };
    pushTri([-0.064, 0.084, 0.011], [0.0, 0.146, 0.011], [0.0, 0.080, 0.057]);
    pushTri([-0.064, 0.084, 0.011], [0.0, 0.080, 0.057], [-0.036, 0.046, 0.057]);
    pushTri([0.0, 0.146, 0.011], [0.064, 0.084, 0.011], [0.036, 0.046, 0.057]);
    pushTri([0.0, 0.146, 0.011], [0.036, 0.046, 0.057], [0.0, 0.080, 0.057]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    return tracker.geo(geo);
  })();
  // 四枚由鎏金外环连续弧弯向内扣住宝石切面的真实镶爪（TubeGeometry，彻底消灭 4 个孤立漂浮圆点！）
  const keystoneClawGeos = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((pa) => {
    const ca = Math.cos(pa);
    const sa = Math.sin(pa);
    const isVert = Math.abs(sa) > 0.5;
    const tipR = isVert ? 0.112 : 0.078;
    const elbowR = isVert ? 0.138 : 0.104;
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.164, sa * 0.164, 0.295),
      new THREE.Vector3(ca * 0.152, sa * 0.152, 0.336),
      new THREE.Vector3(ca * elbowR, sa * elbowR, 0.354),
      new THREE.Vector3(ca * tipR, sa * tipR, 0.344),
    ]);
    return tracker.geo(new THREE.TubeGeometry(clawCurve, 12, 0.0115, 7, false));
  });
  const hangingTendrils = [];

  // 共享古典车削柱基（Attic Base）与多层阶梯柱头（Stepped Capital）几何体
  const atticBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.31, 0.0),
    new THREE.Vector2(0.30, 0.06),
    new THREE.Vector2(0.255, 0.11),
    new THREE.Vector2(0.275, 0.155),
    new THREE.Vector2(0.235, 0.205),
    new THREE.Vector2(0.222, 0.24),
  ], 24));
  const capitalEchinusGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.195, 0.0),
    new THREE.Vector2(0.215, 0.04),
    new THREE.Vector2(0.265, 0.13),
    new THREE.Vector2(0.315, 0.22),
    new THREE.Vector2(0.325, 0.26),
  ], 24));
  // 精雕阶梯倒角梯形拱心石（ExtrudeGeometry）
  const keystoneShape = new THREE.Shape();
  keystoneShape.moveTo(-0.17, -0.24);
  keystoneShape.lineTo(0.17, -0.24);
  keystoneShape.lineTo(0.26, 0.28);
  keystoneShape.lineTo(-0.26, 0.28);
  keystoneShape.closePath();
  const keystoneGeo = tracker.geo(new THREE.ExtrudeGeometry(keystoneShape, {
    depth: 0.50,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
  }));
  keystoneGeo.translate(0, 0, -0.25);

  // 古典雪瓷柱座方墩几何体（完美承接分段栏杆横扶手于左右侧面，圆拱柱立于方墩压顶之上，100% 消除栏杆穿柱 + R9 补香槟金嵌丝画框线脚）
  const archPedBaseGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.18, 0.78));
  const archPedBodyGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.96, 0.70));
  const archPedPanelGoldGeo = tracker.geo(new THREE.BoxGeometry(0.51, 0.71, 0.722));
  const archPedPanelGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.66, 0.74));
  const archPedGoldGeo = tracker.geo(new THREE.BoxGeometry(0.72, 0.055, 0.74));
  const archPedCapGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.12, 0.78));

  const archBloomMeshes = [];
  const archSpecs = [
    { x: 0.0, span: 4.8, colH: 3.92, z: -2.88 },
    { x: -8.4, span: 3.7, colH: 3.58, z: -2.88 },
    { x: 8.4, span: 3.7, colH: 3.58, z: -2.88 },
  ];

  archSpecs.forEach((sp, archIdx) => {
    const ag = new THREE.Group();
    ag.position.set(sp.x, 0, sp.z);
    root.add(ag);

    const halfSpan = sp.span * 0.5;
    const shaftBaseY = 1.44;
    const shaftH = sp.colH - 1.02;
    const colBotR = 0.220;
    const colTopR = 0.192;
    const vineTubeR = 0.022;
    const archY = shaftBaseY + shaftH + 0.44;

    // 左右单柱精雕雪瓷方座墩 + 古典柱身（栏杆于方墩两侧干净收口，星藤紧贴柱面 colRAtT + vineTubeR * 0.65）
    [-halfSpan, halfSpan].forEach((sideX) => {
      const sideSign = sideX > 0 ? 1 : -1;
      // 1. 古典雪瓷方柱座墩（y = 0..1.24，居中于 z = -0.06 衔接 -3.1 栏杆与 -2.88 拱柱）
      const pedZ = -0.06;
      const pedBase = new THREE.Mesh(archPedBaseGeo, trimStoneMat);
      pedBase.position.set(sideX, 0.09, pedZ);
      const pedBody = new THREE.Mesh(archPedBodyGeo, porcelainMat);
      pedBody.position.set(sideX, 0.66, pedZ);
      pedBody.castShadow = true;
      pedBody.receiveShadow = true;
      const pedPanelGold = new THREE.Mesh(archPedPanelGoldGeo, goldMat);
      pedPanelGold.position.set(sideX, 0.66, pedZ);
      const pedPanel = new THREE.Mesh(archPedPanelGeo, quoinStoneMat);
      pedPanel.position.set(sideX, 0.66, pedZ);
      const pedGold = new THREE.Mesh(archPedGoldGeo, goldMat);
      pedGold.position.set(sideX, 1.15, pedZ);
      const pedCap = new THREE.Mesh(archPedCapGeo, porcelainMat);
      pedCap.position.set(sideX, 1.21, pedZ);
      const atticBase = new THREE.Mesh(atticBaseGeo, porcelainMat);
      atticBase.position.set(sideX, 1.26, 0);
      const baseGoldRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.242, 0.015, 8, 24)), goldMat);
      baseGoldRing.rotation.x = Math.PI * 0.5;
      baseGoldRing.position.set(sideX, 1.46, 0);
      ag.add(pedBase, pedBody, pedPanelGold, pedPanel, pedGold, pedCap, atticBase, baseGoldRing);

      // 2. 24 段古典微收分雪瓷主柱身
      const colShaft = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(colTopR, colBotR, shaftH, 24)),
        porcelainMat
      );
      colShaft.position.set(sideX, shaftBaseY + shaftH * 0.5, 0);
      colShaft.castShadow = true;
      colShaft.receiveShadow = true;
      ag.add(colShaft);

      // 3. 多层阶梯柱头：鎏金颈环 + 车削爱奥尼式钟形柱头 + 阶梯顶板
      const capY = shaftBaseY + shaftH;
      const astragal = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(colTopR + 0.016, 0.018, 10, 24)), goldMat);
      astragal.rotation.x = Math.PI * 0.5;
      astragal.position.set(sideX, capY - 0.04, 0);
      const echinus = new THREE.Mesh(capitalEchinusGeo, porcelainMat);
      echinus.position.set(sideX, capY - 0.02, 0);
      const abacusLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.11, 0.68)), quoinStoneMat);
      abacusLow.position.set(sideX, capY + 0.27, 0);
      const abacusGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.042, 0.72)), goldMat);
      abacusGold.position.set(sideX, capY + 0.345, 0);
      const abacusTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.12, 0.76)), porcelainMat);
      abacusTop.position.set(sideX, capY + 0.42, 0);
      ag.add(astragal, echinus, abacusLow, abacusGold, abacusTop);

      // 4. 丰润月光橄榄绿木质攀援星藤与伴生副蔓（由柱础顶 y=1.27 贴面起步，全程按柱身/echinus/abacus 真实外包络绕行，0 切穿柱头！）
      const colVineR = 0.024;
      const vinePts = [];
      const tendrilPts = [];
      const turns = 1.75;
      // 终角落在柱头前外侧象限（+Z 面向露台且偏外肩），便于平滑贴面绕过 echinus 与 abacus 前外角！
      const endAng = sideSign > 0 ? 0.68 : (Math.PI - 0.68);
      const startAng = endAng - Math.PI * 2 * turns;
      // (a) 柱础起步段：自方座墩压顶 y=1.275 紧贴 atticBase (r=0.31->0.26) 与 baseGoldRing (r=0.257) 外侧绕升至柱身底 y=1.52
      const baseFootAng = startAng - 0.42;
      const baseMidAng = startAng - 0.18;
      vinePts.push(new THREE.Vector3(
        sideX + Math.cos(baseFootAng) * 0.338,
        1.285,
        Math.sin(baseFootAng) * 0.338
      ));
      vinePts.push(new THREE.Vector3(
        sideX + Math.cos(baseMidAng) * 0.292,
        1.42,
        Math.sin(baseMidAng) * 0.292
      ));
      // (b) 柱身段：y ∈ [1.52, capY - 0.09]，严格按线性收分半径 colRAtT + colVineR + 0.008 贴壁盘旋
      const shaftStartY = shaftBaseY + 0.08;
      const shaftEndY = capY - 0.09;
      for (let k = 0; k <= 22; k++) {
        const t = k / 22;
        const vy = shaftStartY + t * (shaftEndY - shaftStartY);
        const hFrac = Math.max(0, Math.min(1, (vy - shaftBaseY) / shaftH));
        const colRAtT = colBotR + (colTopR - colBotR) * hFrac;
        const pathR = colRAtT + colVineR + 0.008 + Math.sin(t * Math.PI * 3) * 0.004;
        const ang = startAng + t * (endAng - startAng) + Math.sin(t * Math.PI * 2.5) * 0.08;
        vinePts.push(new THREE.Vector3(
          sideX + Math.cos(ang) * pathR,
          vy,
          Math.sin(ang) * pathR
        ));
        if (k % 2 === 0 && k <= 20) {
          const tAng = ang + 0.22 + Math.sin(t * 7.0) * 0.12;
          const tR = pathR + 0.010;
          tendrilPts.push(new THREE.Vector3(
            sideX + Math.cos(tAng) * tR,
            vy + 0.020,
            Math.sin(tAng) * tR
          ));
        }
      }
      // (c) 柱头绕行段：严格绕行 astragal(r=0.226) -> echinus(r=0.325) -> abacusLow(±0.34) -> abacusTop(±0.38, top=capY+0.48) 前外角外侧，再自然汇入拱肩正面！
      vinePts.push(
        new THREE.Vector3(sideX + Math.cos(endAng) * 0.258, capY - 0.02, Math.sin(endAng) * 0.258),
        new THREE.Vector3(sideX + sideSign * 0.295, capY + 0.13, 0.275),
        new THREE.Vector3(sideX + sideSign * 0.398, capY + 0.27, 0.388),
        new THREE.Vector3(sideX + sideSign * 0.415, capY + 0.42, 0.408),
        new THREE.Vector3(sideX + sideSign * 0.355, capY + 0.515, 0.340),
        new THREE.Vector3(sideX + sideSign * 0.190, archY + 0.135, 0.235)
      );
      const vineCurve = new THREE.CatmullRomCurve3(vinePts);
      const vineMesh = new THREE.Mesh(buildTaperedVineGeo(vineCurve, 48, colVineR, 0.015, 7), vineBarkMat);
      const tendrilCurve = new THREE.CatmullRomCurve3(tendrilPts);
      const tendrilMesh = new THREE.Mesh(buildTaperedVineGeo(tendrilCurve, 26, 0.014, 0.0075, 6), vineShootMat);
      ag.add(vineMesh, tendrilMesh);

      // 沿柱身错落点缀轻盈 3 阶色差常春藤尖叶与极少量精致月光玫瑰/含苞花蕾（疏朗有致不堆块）
      const colAccentIdx = [5, 9, 13, 17, 21];
      for (let ci = 0; ci < colAccentIdx.length; ci++) {
        const k = colAccentIdx[ci];
        const pt = vinePts[k];
        const outDirX = pt.x - sideX;
        const outDirZ = pt.z;
        const outLen = Math.hypot(outDirX, outDirZ) || 1;
        const nx = outDirX / outLen;
        const nz = outDirZ / outLen;

        // 2-3 枚角度舒展不重叠的常春藤 / 月季尖叶
        const leafCount = ci % 2 === 0 ? 3 : 2;
        for (let s = 0; s < leafCount; s++) {
          const spreadAng = (s - (leafCount - 1) * 0.5) * 0.85;
          const lx = nx * Math.cos(spreadAng) - nz * Math.sin(spreadAng);
          const lz = nx * Math.sin(spreadAng) + nz * Math.cos(spreadAng);
          const dir = new THREE.Vector3(lx * 0.92, 0.18 + (s - 1) * 0.28, lz * 0.92);
          addBotanicalLeaf(
            ag,
            pt.x + nx * 0.020,
            pt.y + (s - 0.5) * 0.042,
            pt.z + nz * 0.020,
            dir,
            0.70 + rng() * 0.24,
            ci + s,
            s !== 1,
            (rng() - 0.5) * 0.65
          );
        }

        // 仅在视觉正面及外侧间隔绽放 2 朵可读月光玫瑰（0.14-0.18m）与 1 枚花蕾
        if (nz > -0.15 && (ci === 1 || ci === 3 || ci === 4)) {
          const faceDir = new THREE.Vector3(nx * 0.82, 0.24, Math.max(0.36, nz * 0.86));
          if (ci === 1) {
            buildRoseBud(ag, pt.x + nx * 0.042, pt.y + 0.018, pt.z + nz * 0.042, 0.70, (ci + archIdx) % 2 === 0, faceDir);
          } else {
            const bloomCore = buildSingleRoseBloom(
              ag,
              pt.x + nx * 0.048,
              pt.y + 0.015,
              pt.z + nz * 0.048,
              0.64 + rng() * 0.16,
              (ci + archIdx) % 2 === 1,
              true,
              0,
              0,
              faceDir
            );
            archBloomMeshes.push(bloomCore);
          }
        }
      }
    });

    // 48 段高精度雪瓷雕花半圆拱券（主拱 + 外阶梯挑檐线脚 + 内拱腹线脚 + 前后双鎏金细嵌线）
    const archMain = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(halfSpan, 0.21, 16, 48, Math.PI)),
      porcelainMat
    );
    archMain.position.set(0, archY, 0);
    archMain.castShadow = false;

    const archOuterHood = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(halfSpan + 0.19, 0.068, 12, 48, Math.PI)),
      porcelainMat
    );
    archOuterHood.position.set(0, archY, 0);

    const archInnerCoff = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(halfSpan - 0.18, 0.056, 12, 48, Math.PI)),
      trimStoneMat
    );
    archInnerCoff.position.set(0, archY, 0);

    const archGoldFront = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(halfSpan - 0.11, 0.024, 10, 48, Math.PI)),
      goldMat
    );
    archGoldFront.position.set(0, archY, 0.175);

    const archGoldBack = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(halfSpan - 0.11, 0.024, 10, 48, Math.PI)),
      goldMat
    );
    archGoldBack.position.set(0, archY, -0.175);

    // 阶梯倒角拱心石 + 清晰浮出石面的 0.165 鎏金星徽镶框 + 4 枚连续弯曲鎏金镶爪 + 多切面深蓝宝石菱晶
    const keystone = new THREE.Mesh(keystoneGeo, porcelainMat);
    keystone.position.set(0, archY + halfSpan + 0.04, 0.0);
    const keyY = archY + halfSpan + 0.06;
    const keyFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.021, 10, 28)), goldMat);
    keyFrame.position.set(0, keyY, 0.295);
    const keyInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.128, 0.010, 8, 24)), goldMat);
    keyInnerRing.position.set(0, keyY, 0.298);
    const keyGem = new THREE.Mesh(keystoneLozengeGeo, keystoneGemMat);
    keyGem.position.set(0, keyY, 0.298);
    const keyGemGlint = new THREE.Mesh(keystoneCatchlightGeo, keystoneFacetHiMat);
    keyGemGlint.position.set(0, keyY, 0.2995);
    ag.add(archMain, archOuterHood, archInnerCoff, archGoldFront, archGoldBack, keystone, keyFrame, keyInnerRing, keyGem, keyGemGlint);
    // 4 枚自 keyFrame 弧弯扣紧蓝宝石冠部斜面的连续鎏金镶爪（TubeGeometry）
    for (let pi = 0; pi < keystoneClawGeos.length; pi++) {
      const claw = new THREE.Mesh(keystoneClawGeos[pi], goldMat);
      claw.position.set(0, keyY, 0);
      ag.add(claw);
    }

    // ========================================================================
    // 植物学级有机不对称拱门攀援月光玫瑰与星光常春藤
    //   - 拱肩与柱头交界处丰盈舒展，向拱顶渐次纤细收束，拱顶留出雪瓷石拱优雅负空间
    //   - 多股渐细藤茎紧贴石拱边缘自然缠绕 + 向拱腹下轻柔垂落的细嫩卷须与花蕾垂枝
    // ========================================================================

    /** 在拱腹/拱肩处生成一条轻柔垂落的丰润常春藤垂枝与螺旋卷须 */
    function addArchDroopingSpray(ax, ay, az, dropLen, inwardDirX, phaseSeed, withTinyBloom) {
      const pivot = new THREE.Group();
      pivot.position.set(ax, ay, az);
      ag.add(pivot);

      const segPts = [];
      const steps = 6;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const swayX = inwardDirX * (0.04 + t * 0.12) + Math.sin(t * Math.PI * 1.6 + phaseSeed) * 0.032;
        const swayY = -t * dropLen;
        const swayZ = 0.02 + Math.sin(t * Math.PI) * 0.045;
        segPts.push(new THREE.Vector3(swayX, swayY, swayZ));
      }
      const sprayCurve = new THREE.CatmullRomCurve3(segPts);
      const sprayMesh = new THREE.Mesh(buildTaperedVineGeo(sprayCurve, 18, 0.013, 0.006, 5), vineShootMat);
      pivot.add(sprayMesh);

      // 垂枝末梢精致螺旋卷须（1.4 圈柔润卷丝）
      const tipBase = segPts[segPts.length - 1];
      const curlPts = [];
      for (let c = 0; c <= 10; c++) {
        const ct = c / 10;
        const ca = ct * Math.PI * 2.8 + phaseSeed;
        const cr = 0.018 * (1.0 - ct * 0.50);
        curlPts.push(new THREE.Vector3(
          tipBase.x + Math.cos(ca) * cr,
          tipBase.y - ct * 0.078,
          tipBase.z + Math.sin(ca) * cr
        ));
      }
      const curlCurve = new THREE.CatmullRomCurve3(curlPts);
      pivot.add(new THREE.Mesh(buildTaperedVineGeo(curlCurve, 14, 0.006, 0.0032, 4), vineShootMat));

      // 沿垂枝递减分布 4 枚清晰常春藤尖叶（越靠近末梢越银亮纤巧）
      const leafNodes = [0.20, 0.42, 0.64, 0.84];
      for (let li = 0; li < leafNodes.length; li++) {
        const lt = leafNodes[li];
        const lp = sprayCurve.getPointAt(lt);
        const side = li % 2 === 0 ? 1 : -1;
        const lDir = new THREE.Vector3(side * 0.65 + inwardDirX * 0.25, -0.58 - lt * 0.22, 0.35 + (rng() - 0.5) * 0.2);
        addBotanicalLeaf(
          pivot,
          lp.x,
          lp.y,
          lp.z,
          lDir,
          (0.72 - lt * 0.28) * (0.92 + rng() * 0.20),
          li === leafNodes.length - 1 ? 2 : li % 2,
          li % 2 === 0,
          side * 0.35
        );
      }

      // 垂枝中段点缀 1 枚轻垂含苞花蕾或清雅月光玫瑰（0.11-0.14m）
      const midPt = sprayCurve.getPointAt(0.54);
      const midFace = new THREE.Vector3(inwardDirX * 0.38, -0.35, 0.84);
      if (withTinyBloom) {
        const core = buildSingleRoseBloom(pivot, midPt.x, midPt.y, midPt.z + 0.024, 0.54 + rng() * 0.10, rng() > 0.55, true, 0, 0, midFace);
        archBloomMeshes.push(core);
      } else {
        buildRoseBud(pivot, midPt.x, midPt.y, midPt.z + 0.020, 0.62 + rng() * 0.12, rng() > 0.5, midFace);
      }

      hangingTendrils.push({
        pivot,
        phase: phaseSeed,
        amp: 0.045 + dropLen * 0.055,
      });
    }

    /** 沿单侧拱肩向拱顶攀爬的有机渐细藤蔓体系（严格计算 archMain/archOuterHood/archGoldFront 真实管壁曲面外包络，0 穿拱 0 穿柱头！） */
    function archFrontSurfaceZ(r, vineR) {
      const drMain = r - halfSpan;
      const zMain = Math.abs(drMain) < 0.212 ? Math.sqrt(Math.max(0, 0.212 * 0.212 - drMain * drMain)) : 0;
      const drHood = r - (halfSpan + 0.19);
      const zHood = Math.abs(drHood) < 0.070 ? Math.sqrt(Math.max(0, 0.070 * 0.070 - drHood * drHood)) : 0;
      const drGold = r - (halfSpan - 0.11);
      const zGold = Math.abs(drGold) < 0.028 ? (0.175 + Math.sqrt(Math.max(0, 0.028 * 0.028 - drGold * drGold))) : 0;
      return Math.max(zMain, zHood, zGold) + vineR + 0.008;
    }

    function buildAsymmetricArchVineSide(sideSign, maxArcFrac, fullness, seedOffset) {
      // sideSign = -1 表示左柱(a 从 0.968π 向 π/2 递减)，+1 表示右柱(a 从 0.032π 向 π/2 递增)，起于 abacusTop 顶面之上零穿柱头！
      const startAngle = sideSign > 0 ? 0.032 * Math.PI : 0.968 * Math.PI;
      const endAngle = sideSign > 0
        ? (0.032 + 0.43 * maxArcFrac) * Math.PI
        : (0.968 - 0.43 * maxArcFrac) * Math.PI;

      // 主木质攀援藤茎（自柱头外沿平滑衔接，全程紧贴 archMain 前外弧面零切穿！）
      const mainPts = [new THREE.Vector3(sideSign * (halfSpan + 0.190), archY + 0.135, 0.235)];
      const segCount = 20;
      for (let i = 0; i <= segCount; i++) {
        const u = i / segCount;
        const a = startAngle + (endAngle - startAngle) * u;
        const rBase = halfSpan + 0.145 - u * 0.028 + Math.sin(u * Math.PI * 3.5 + seedOffset) * 0.024;
        const vineRAtU = 0.026 + (0.012 - 0.026) * u;
        const zSurf = archFrontSurfaceZ(rBase, vineRAtU);
        mainPts.push(new THREE.Vector3(
          Math.cos(a) * rBase,
          archY + Math.sin(a) * rBase,
          zSurf + Math.max(0, Math.cos(u * Math.PI * 3.2 + seedOffset) * 0.012)
        ));
      }
      const mainCurve = new THREE.CatmullRomCurve3(mainPts);
      ag.add(new THREE.Mesh(buildTaperedVineGeo(mainCurve, 38, 0.026, 0.012, 7), vineBarkMat));

      // 第二股柔润伴生藤蔓（同样严守 archFrontSurfaceZ 零切穿石拱！）
      const subPts = [new THREE.Vector3(sideSign * (halfSpan + 0.155), archY + 0.155, 0.245)];
      const subSegs = 14;
      for (let i = 0; i <= subSegs; i++) {
        const u = (i / subSegs) * 0.72;
        const a = startAngle + (endAngle - startAngle) * u;
        const rSub = halfSpan + 0.105 + Math.cos(u * Math.PI * 4.6 + seedOffset) * 0.032;
        const subRAtU = 0.016 + (0.0075 - 0.016) * (i / subSegs);
        const zSub = archFrontSurfaceZ(rSub, subRAtU) + 0.006;
        subPts.push(new THREE.Vector3(
          Math.cos(a) * rSub,
          archY + Math.sin(a) * rSub,
          zSub
        ));
      }
      const subCurve = new THREE.CatmullRomCurve3(subPts);
      ag.add(new THREE.Mesh(buildTaperedVineGeo(subCurve, 26, 0.016, 0.0075, 6), vineShootMat));

      // 主茎末梢精致卷须轻探拱顶石面
      const tipPt = mainCurve.getPointAt(1.0);
      const tipTan = mainCurve.getTangentAt(1.0).normalize();
      const tipCurlPts = [];
      for (let c = 0; c <= 8; c++) {
        const ct = c / 8;
        const spiral = ct * Math.PI * 2.2;
        tipCurlPts.push(new THREE.Vector3(
          tipPt.x + tipTan.x * ct * 0.12 + Math.cos(spiral) * 0.018 * (1 - ct * 0.4),
          tipPt.y + tipTan.y * ct * 0.12 + Math.sin(spiral) * 0.018 * (1 - ct * 0.4),
          tipPt.z + 0.016 + Math.sin(spiral) * 0.012
        ));
      }
      ag.add(new THREE.Mesh(buildTaperedVineGeo(new THREE.CatmullRomCurve3(tipCurlPts), 12, 0.0085, 0.0042, 4), vineShootMat));

      // 1. 拱肩与柱头交界处丰盈舒展叶片与错落花簇（绝不聚合成圆团！）
      const shoulderLeafCnt = Math.round(9 + fullness * 4);
      for (let li = 0; li < shoulderLeafCnt; li++) {
        const lu = 0.02 + (li / shoulderLeafCnt) * 0.25;
        const lp = mainCurve.getPointAt(lu);
        const a = startAngle + (endAngle - startAngle) * lu;
        const radX = Math.cos(a);
        const radY = Math.sin(a);
        const sideFlip = li % 2 === 0 ? 1 : -1;
        const lDir = new THREE.Vector3(
          radX * (0.55 + sideFlip * 0.28) + (rng() - 0.5) * 0.25,
          radY * 0.45 + sideFlip * 0.34,
          0.42 + rng() * 0.36
        );
        addBotanicalLeaf(
          ag,
          lp.x + sideFlip * 0.032,
          lp.y + (rng() - 0.5) * 0.042,
          lp.z + 0.018,
          lDir,
          0.76 + rng() * 0.28,
          li,
          li % 3 !== 2,
          sideFlip * (0.25 + rng() * 0.4)
        );
      }

      // 拱肩 3-4 朵英雄级可读多瓣月光玫瑰（直径 0.18-0.24m，彼此错落留白）+ 2 枚含苞花蕾（0.10-0.13m）
      const shoulderBlooms = fullness > 0.85
        ? [
          { u: 0.04, sc: 1.04, offR: 0.045, offZ: 0.062, blue: false, bud: false },
          { u: 0.12, sc: 0.84, offR: -0.038, offZ: 0.072, blue: true, bud: false },
          { u: 0.20, sc: 0.92, offR: 0.052, offZ: 0.056, blue: false, bud: false },
          { u: 0.27, sc: 0.78, offR: -0.028, offZ: 0.064, blue: true, bud: false },
          { u: 0.09, sc: 0.76, offR: 0.078, offZ: 0.042, blue: false, bud: true },
          { u: 0.24, sc: 0.68, offR: 0.068, offZ: 0.048, blue: true, bud: true },
        ]
        : [
          { u: 0.05, sc: 0.96, offR: 0.042, offZ: 0.062, blue: false, bud: false },
          { u: 0.15, sc: 0.80, offR: -0.032, offZ: 0.070, blue: true, bud: false },
          { u: 0.24, sc: 0.86, offR: 0.048, offZ: 0.054, blue: false, bud: false },
          { u: 0.10, sc: 0.72, offR: 0.072, offZ: 0.040, blue: true, bud: true },
          { u: 0.28, sc: 0.66, offR: -0.024, offZ: 0.056, blue: false, bud: true },
        ];

      for (let bi = 0; bi < shoulderBlooms.length; bi++) {
        const sb = shoulderBlooms[bi];
        const bp = mainCurve.getPointAt(sb.u);
        const a = startAngle + (endAngle - startAngle) * sb.u;
        const radX = Math.cos(a);
        const radY = Math.sin(a);
        const bx = bp.x + radX * sb.offR;
        const by = bp.y + radY * sb.offR;
        const bz = bp.z + sb.offZ;
        const faceDir = new THREE.Vector3(radX * 0.36 + (rng() - 0.5) * 0.16, radY * 0.28 + 0.10, 0.88);
        if (sb.bud) {
          buildRoseBud(ag, bx, by, bz, sb.sc, sb.blue, faceDir);
        } else {
          const core = buildSingleRoseBloom(ag, bx, by, bz, sb.sc, sb.blue, true, 0, 0, faceDir);
          archBloomMeshes.push(core);
        }
      }

      // 2. 拱腹至拱顶渐疏的交替叶片序列（越往高处越纤小、间距越疏、更多银边新叶）
      const climbUs = [0.31, 0.38, 0.45, 0.53, 0.61, 0.70, 0.79, 0.88, 0.94];
      for (let i = 0; i < climbUs.length; i++) {
        const u = climbUs[i];
        const p = mainCurve.getPointAt(u);
        const a = startAngle + (endAngle - startAngle) * u;
        const radX = Math.cos(a);
        const radY = Math.sin(a);
        const tan = mainCurve.getTangentAt(u).normalize();
        const sideFlip = i % 2 === 0 ? 1 : -1;
        const sizeFade = 1.0 - u * 0.42;
        const tier = u > 0.68 ? 2 : (i % 3);

        // 主叶 + 低段偶尔伴生小叶形成精致羽状叶序
        const dirMain = new THREE.Vector3(
          radX * (0.58 + sideFlip * 0.20) + tan.x * 0.32,
          radY * (0.52 + sideFlip * 0.18) + tan.y * 0.32,
          0.44 + sideFlip * 0.16
        );
        addBotanicalLeaf(ag, p.x, p.y, p.z + 0.016, dirMain, (0.78 + rng() * 0.22) * sizeFade, tier, i % 2 === 0, sideFlip * 0.38);

        if (u < 0.65) {
          const dirOpp = new THREE.Vector3(
            -radX * 0.22 + tan.x * 0.55,
            -radY * 0.18 + tan.y * 0.55,
            0.52
          );
          addBotanicalLeaf(ag, p.x, p.y, p.z + 0.014, dirOpp, (0.60 + rng() * 0.18) * sizeFade, (tier + 1) % 3, false, -sideFlip * 0.45);
        }
      }

      // 3. 中上段有机错落点花（直径 0.13-0.16m 清雅月光玫瑰与 0.10-0.12m 含苞花蕾，保持拱顶雪瓷负空间！）
      const midBlooms = fullness > 0.85
        ? [
          { u: 0.40, sc: 0.72, offR: 0.036, offZ: 0.056, blue: false, bud: false },
          { u: 0.57, sc: 0.64, offR: -0.024, offZ: 0.062, blue: true, bud: false },
          { u: 0.71, sc: 0.58, offR: 0.030, offZ: 0.050, blue: false, bud: false },
          { u: 0.48, sc: 0.68, offR: 0.048, offZ: 0.042, blue: true, bud: true },
          { u: 0.83, sc: 0.58, offR: 0.022, offZ: 0.042, blue: false, bud: true },
        ]
        : [
          { u: 0.43, sc: 0.68, offR: 0.032, offZ: 0.056, blue: true, bud: false },
          { u: 0.64, sc: 0.58, offR: -0.022, offZ: 0.058, blue: false, bud: false },
          { u: 0.53, sc: 0.64, offR: 0.044, offZ: 0.040, blue: false, bud: true },
          { u: 0.81, sc: 0.56, offR: 0.020, offZ: 0.040, blue: true, bud: true },
        ];

      for (let mi = 0; mi < midBlooms.length; mi++) {
        const mb = midBlooms[mi];
        const bp = mainCurve.getPointAt(mb.u);
        const a = startAngle + (endAngle - startAngle) * mb.u;
        const radX = Math.cos(a);
        const radY = Math.sin(a);
        const faceDir = new THREE.Vector3(radX * 0.40, radY * 0.34, 0.84);
        if (mb.bud) {
          buildRoseBud(ag, bp.x + radX * mb.offR, bp.y + radY * mb.offR, bp.z + mb.offZ, mb.sc, mb.blue, faceDir);
        } else {
          const core = buildSingleRoseBloom(ag, bp.x + radX * mb.offR, bp.y + radY * mb.offR, bp.z + mb.offZ, mb.sc, mb.blue, true, 0, 0, faceDir);
          archBloomMeshes.push(core);
        }
      }

      // 4. 2-3 缕向拱腹下轻柔垂落的丰润常春藤垂枝与花蕾（令石拱内轮廓充满浪漫呼吸感）
      const spraySpecs = fullness > 0.85
        ? [
          { u: 0.16, len: 0.52, bloom: true },
          { u: 0.41, len: 0.40, bloom: false },
          { u: 0.66, len: 0.30, bloom: false },
        ]
        : [
          { u: 0.18, len: 0.46, bloom: false },
          { u: 0.48, len: 0.34, bloom: true },
        ];
      for (let si = 0; si < spraySpecs.length; si++) {
        const ss = spraySpecs[si];
        const a = startAngle + (endAngle - startAngle) * ss.u;
        // 锚在拱腹内沿偏前侧，让垂枝自然悬入拱洞轮廓内
        const rInner = halfSpan - 0.155;
        const ax = Math.cos(a) * rInner;
        const ay = archY + Math.sin(a) * rInner;
        addArchDroopingSpray(ax, ay, 0.14, ss.len, -sideSign, seedOffset + si * 2.1 + archIdx * 1.7, ss.bloom);
      }
    }

    // 三座石拱各自呈现自然生长的不对称韵律（主拱左丰右疏、两侧拱外肩丰盈而内侧轻盈留白）
    if (archIdx === 0) {
      buildAsymmetricArchVineSide(-1, 0.88, 1.0, 0.4);
      buildAsymmetricArchVineSide(1, 0.68, 0.76, 2.3);
    } else if (archIdx === 1) {
      buildAsymmetricArchVineSide(-1, 0.84, 0.95, 4.1);
      buildAsymmetricArchVineSide(1, 0.64, 0.72, 5.7);
    } else {
      buildAsymmetricArchVineSide(-1, 0.64, 0.72, 7.2);
      buildAsymmetricArchVineSide(1, 0.84, 0.95, 8.9);
    }
  });

  // 共享鎏金拱腹挂钩（雕花吸顶盘 + 吊环）与交错精工细链构建器
  const ceilingRosetteGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.025),
    new THREE.Vector2(0.115, 0.022),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.065, -0.025),
    new THREE.Vector2(0.032, -0.055),
    new THREE.Vector2(0.002, -0.065),
  ], 16));
  const chainLinkGeo = tracker.geo(new THREE.TorusGeometry(0.018, 0.0048, 6, 12));
  const hookRingGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 8, 16));

  function buildGildedChainAndHook(parent, length, { skipRosette = false } = {}) {
    if (!skipRosette) {
      const rosette = new THREE.Mesh(ceilingRosetteGeo, goldMat);
      parent.add(rosette);
    }
    const hookRing = new THREE.Mesh(hookRingGeo, goldMat);
    hookRing.position.y = -0.072;
    parent.add(hookRing);

    const startY = -0.098;
    const usable = Math.max(0.12, length - 0.10);
    const step = 0.036;
    const count = Math.max(3, Math.round(usable / step));
    const actualStep = usable / count;
    for (let i = 0; i < count; i++) {
      const link = new THREE.Mesh(chainLinkGeo, goldMat);
      link.scale.set(0.70, 1.28, 1.0);
      link.position.y = startY - (i + 0.5) * actualStep;
      if (i % 2 === 1) link.rotation.y = Math.PI * 0.5;
      parent.add(link);
    }
  }

  // 2.2 两串垂吊星藤水晶风铃（挂盘按拱腹法向角紧贴拱弧零悬空 + 透明冰蓝切面泪滴水晶与鎏金四叶星芒托，告别细黑套索圆环！）
  const chimeAssemblies = [];
  const chimeRingGeo = tracker.geo(new THREE.TorusGeometry(0.26, 0.018, 10, 28));
  const chimeInnerRingGeo = tracker.geo(new THREE.TorusGeometry(0.18, 0.011, 8, 24));
  const chimeCrystalTipGeo = tracker.geo(new THREE.ConeGeometry(0.021, 0.065, 6));
  chimeCrystalTipGeo.rotateX(Math.PI);
  // 六棱透明冰蓝切面泪滴水晶几何体（LatheGeometry 6 棱切面）
  const teardropGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.19),
    new THREE.Vector2(0.056, -0.12),
    new THREE.Vector2(0.088, -0.04),
    new THREE.Vector2(0.084, 0.04),
    new THREE.Vector2(0.054, 0.115),
    new THREE.Vector2(0.020, 0.165),
    new THREE.Vector2(0.002, 0.185),
  ], 6));
  const calyxProngCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.014, 0.175, 0),
    new THREE.Vector3(0.064, 0.132, 0),
    new THREE.Vector3(0.095, 0.048, 0),
    new THREE.Vector3(0.082, -0.028, 0),
  ]);
  const calyxProngGeo = tracker.geo(new THREE.TubeGeometry(calyxProngCurve, 12, 0.0065, 6, false));
  const centralArchY = 1.44 + (3.92 - 1.02) + 0.44; // 4.78

  function buildCrystalWindChime(cx, cy, cz, phaseSeed) {
    // 固定于拱腹的鎏金吸顶挂盘（严格沿拱腹法向旋转紧贴拱弧，绝不随风铃摇摆脱离石拱！）
    const mountAnchor = new THREE.Group();
    mountAnchor.position.set(cx, cy, cz);
    root.add(mountAnchor);

    const rosette = new THREE.Mesh(ceilingRosetteGeo, goldMat);
    rosette.rotation.z = Math.atan2(-cx, cy - centralArchY);
    mountAnchor.add(rosette);

    const pivot = new THREE.Group();
    pivot.position.set(0, -0.02, 0);
    mountAnchor.add(pivot);

    // 精工交错细链 + 双层镂空雕金风铃冠环
    const dropLen = 1.12;
    buildGildedChainAndHook(pivot, dropLen, { skipRosette: true });

    const crownOuter = new THREE.Mesh(chimeRingGeo, goldMat);
    crownOuter.rotation.x = Math.PI * 0.5;
    crownOuter.position.y = -dropLen - 0.02;
    const crownInner = new THREE.Mesh(chimeInnerRingGeo, silverMat);
    crownInner.rotation.x = Math.PI * 0.5;
    crownInner.position.y = -dropLen - 0.02;
    pivot.add(crownOuter, crownInner);

    // 3 根鎏金吊丝由细链末环分股拉住风铃冠环
    for (let s = 0; s < 3; s++) {
      const sa = (s / 3) * Math.PI * 2;
      const sx = Math.cos(sa) * 0.24;
      const sz = Math.sin(sa) * 0.24;
      const braceCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -dropLen + 0.22, 0),
        new THREE.Vector3(sx * 0.55, -dropLen + 0.09, sz * 0.55),
        new THREE.Vector3(sx, -dropLen - 0.02, sz),
      ]);
      pivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(braceCurve, 10, 0.0055, 6, false)), goldMat));
    }

    // 环绕 6 根长短递进的六棱折射冰晶音管（含金质顶帽与锥尖冰晶尾端）
    const tubes = [];
    const tubeLengths = [0.56, 0.68, 0.80, 0.88, 0.74, 0.62];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const len = tubeLengths[i];
      const tubePivot = new THREE.Group();
      tubePivot.position.set(Math.cos(a) * 0.23, -dropLen - 0.04, Math.sin(a) * 0.23);

      const cord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 6)), goldMat);
      cord.position.y = -0.08;
      const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.028, 6)), goldMat);
      cap.position.y = -0.165;
      const tMat = tracker.mat(new THREE.MeshPhysicalMaterial({
        color: i % 2 === 0 ? 0xdbf4ff : 0xf0f9ff,
        emissive: new THREE.Color(i % 2 === 0 ? 0x60a5fa : 0xbbe6ff),
        emissiveIntensity: 0.42,
        roughness: 0.04,
        metalness: 0.10,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        reflectivity: 1.0,
        transparent: true,
        opacity: 0.86,
      }));
      const tube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.021, 0.021, len, 6)), tMat);
      tube.position.y = -0.175 - len * 0.5;
      const tip = new THREE.Mesh(chimeCrystalTipGeo, tMat);
      tip.position.y = -0.175 - len - 0.032;
      tubePivot.add(cord, cap, tube, tip);
      pivot.add(tubePivot);
      tubes.push({ pivot: tubePivot, mat: tMat, idx: i, basePhase: phaseSeed + i * 0.85 });
    }

    // 中央细金丝 + 透明冰蓝切面泪滴水晶底坠 + 纤细鎏金四叶星芒托（彻底移除细黑套索圆环！）
    const centerCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0045, 1.18, 6)), goldMat);
    centerCord.position.y = -dropLen - 0.61;
    const starMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xc8eeff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.72,
      roughness: 0.04,
      metalness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.76,
    }));
    const teardropCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4fbff,
      emissive: new THREE.Color(0x93d5ff),
      emissiveIntensity: 1.15,
      roughness: 0.08,
    }));
    const starPendant = new THREE.Group();
    starPendant.position.y = -dropLen - 1.32;
    const teardropShell = new THREE.Mesh(teardropGeo, starMat);
    const teardropCore = new THREE.Mesh(teardropGeo, teardropCoreMat);
    teardropCore.scale.set(0.52, 0.66, 0.52);
    const calyxCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 10, 8)), goldMat);
    calyxCap.position.y = 0.182;
    starPendant.add(teardropCore, teardropShell, calyxCap);
    for (let k = 0; k < 4; k++) {
      const prong = new THREE.Mesh(calyxProngGeo, goldMat);
      prong.rotation.y = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      starPendant.add(prong);
    }
    pivot.add(centerCord, starPendant);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -dropLen - 0.72;
    halo.scale.set(1.65, 1.65, 1);
    pivot.add(halo);

    chimeAssemblies.push({ pivot, tubes, starPendant, starMat, haloMat, phaseSeed });
  }

  // 精确铆接在中央主拱内腹左右两侧（archY 4.78 + sqrt(2.185^2 - 1.55^2) ≈ 6.32）
  buildCrystalWindChime(-1.55, 6.32, -2.88, 0.0);
  buildCrystalWindChime(1.55, 6.32, -2.88, 2.3);

  // 2.3 核心道具 1 · 精雕双联木脚赤道仪黄铜星象望远镜（R9 P0/P1：按 1.65m 主角人体工学缩至 0.76 并移至 (-4.42, -1.50)，彻底消除穿石栏方墩与左侧花钵！）
  const telescopeGroup = new THREE.Group();
  telescopeGroup.position.set(-4.42, 0, -1.50);
  telescopeGroup.scale.setScalar(0.76);
  root.add(telescopeGroup);

  // 精雕车削云台底座（LatheGeometry）+ 辐条黄铜目镜托盘（含 3 只备用铜目镜）
  const hubProfile = [
    new THREE.Vector2(0.27, 0.0),
    new THREE.Vector2(0.27, 0.045),
    new THREE.Vector2(0.22, 0.09),
    new THREE.Vector2(0.24, 0.15),
    new THREE.Vector2(0.21, 0.21),
  ];
  const tripodHub = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(hubProfile, 20)), brassMat);
  tripodHub.position.y = 1.38;
  tripodHub.castShadow = true;
  tripodHub.receiveShadow = true;

  const trayRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.022, 8, 24)), brassMat);
  trayRim.rotation.x = Math.PI * 0.5;
  trayRim.position.y = 0.72;
  trayRim.castShadow = true;
  trayRim.receiveShadow = true;
  const tripodTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.31, 0.29, 0.036, 18)), mahoganyMat);
  tripodTray.position.y = 0.72;
  tripodTray.castShadow = true;
  tripodTray.receiveShadow = true;
  telescopeGroup.add(tripodHub, trayRim, tripodTray);

  // 目镜盘上的 3 只备用香槟古铜金目镜
  for (let oi = 0; oi < 3; oi++) {
    const oa = (oi / 3) * Math.PI * 2 + 0.6;
    const spareOc = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.030, 0.09, 10)), goldMat);
    spareOc.position.set(Math.cos(oa) * 0.18, 0.78, Math.sin(oa) * 0.18);
    telescopeGroup.add(spareOc);
  }

  // 三条精雕双联抛光红木支腿（每条含双木杆 + 香槟古铜金连横档 + 车削铜尖脚 + 三叉中心拉杆）
  const brassSpikeProfile = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.022, 0.06),
    new THREE.Vector2(0.048, 0.14),
    new THREE.Vector2(0.056, 0.18),
    new THREE.Vector2(0.044, 0.22),
  ];
  const brassFootGeo = tracker.geo(new THREE.LatheGeometry(brassSpikeProfile, 12));

  const tripodFootYokeGeo = tracker.geo(new THREE.BoxGeometry(0.068, 0.072, 0.108));
  const tripodFootSocketGeo = tracker.geo(new THREE.CylinderGeometry(0.029, 0.031, 0.095, 10));
  const tripodUpAxis = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.35;
    const legGroup = new THREE.Group();
    legGroup.rotation.y = ang;

    // 双联斜撑抛光红木支杆（自云台向底脚微幅内收，精准汇入底部黄铜双孔套箍，彻底告别木杆外岔！）
    [-1, 1].forEach((zSign) => {
      const topPt = new THREE.Vector3(0.125, 1.44, zSign * 0.066);
      const botPt = new THREE.Vector3(0.638, 0.175, zSign * 0.024);
      const segVec = new THREE.Vector3().subVectors(topPt, botPt);
      const segLen = segVec.length();
      const strut = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, segLen, 10)), mahoganyMat);
      strut.position.copy(botPt).addScaledVector(segVec, 0.5);
      strut.quaternion.setFromUnitVectors(tripodUpAxis, segVec.clone().normalize());
      strut.castShadow = true;
      legGroup.add(strut);
    });
    // 支腿上中下三道黄铜抱箍横档（宽度严格随双杆内收精确贴合）
    [
      [0.23, 1.18, 0.162],
      [0.415, 0.72, 0.132],
      [0.56, 0.36, 0.106],
    ].forEach(([cx, cy, cw]) => {
      const clamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.068, cw)), brassMat);
      clamp.position.set(cx, cy, 0);
      clamp.rotation.z = 0.38;
      legGroup.add(clamp);
    });
    // 底部黄铜双孔套箍 + 车削铜脚锥座 + 中心三叉黄铜撑臂
    const footYoke = new THREE.Mesh(tripodFootYokeGeo, brassMat);
    footYoke.position.set(0.642, 0.185, 0);
    footYoke.rotation.z = 0.34;
    [-0.024, 0.024].forEach((sz) => {
      const socket = new THREE.Mesh(tripodFootSocketGeo, goldMat);
      socket.position.set(0.630, 0.205, sz);
      socket.rotation.z = 0.36;
      legGroup.add(socket);
    });
    const brassFoot = new THREE.Mesh(brassFootGeo, brassMat);
    brassFoot.position.set(0.65, 0.0, 0);
    const footTipShadow = H.createContactShadowDecal(tracker, {
      w: 0.22,
      d: 0.22,
      opacity: 0.54,
      y: 0.012,
      shape: 'oval',
      color: 0x0b1020,
    });
    footTipShadow.name = 'telescope_tripod_foot_shadow_' + i;
    footTipShadow.position.set(0.65, 0.012, 0);
    footTipShadow.renderOrder = 3;
    const spreaderArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.026, 0.036)), brassMat);
    spreaderArm.position.set(0.24, 0.72, 0);
    legGroup.add(footYoke, brassFoot, footTipShadow, spreaderArm);
    telescopeGroup.add(legGroup);
  }

  // 精密赤道仪刻度齿轮云台（防夜色背光变黑：深蓝钢 0x162238 0.18 × 拉丝古铜 0x5c4218 0.22 + 贴身暖金掠射补光）
  const teleBluedSteelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26344a,
    emissive: new THREE.Color(0x162238),
    emissiveIntensity: 0.18,
    normalMap: ironPbr.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: ironPbr.roughnessMap,
    roughness: 0.28,
    metalness: 0.84,
    envMapIntensity: 1.28,
  }));
  const teleAntiqueBrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc6a354,
    emissive: new THREE.Color(0x5c4218),
    emissiveIntensity: 0.22,
    bumpMap: ironPbr.bumpMap,
    bumpScale: 0.006,
    roughnessMap: ironPbr.roughnessMap,
    roughness: 0.30,
    metalness: 0.80,
    envMapIntensity: 1.30,
  }));

  const eqMountYaw = new THREE.Group();
  eqMountYaw.name = 'telescope_equatorial_mount_head';
  eqMountYaw.position.set(0, 1.58, 0);
  eqMountYaw.rotation.y = 0.32;
  telescopeGroup.add(eqMountYaw);
  if (!ctx?.isSoftware) {
    const eqGrazingFill = new THREE.PointLight(0xffdea0, 0.95, 2.8, 2.0);
    eqGrazingFill.position.set(0.48, 0.46, 0.56);
    eqMountYaw.add(eqGrazingFill);
  }

  // (1) 方位基座阶梯深蓝钢法兰 + 32 齿倒角方位刻度主齿轮 + 24 枚径向刻度凸耳 + 双侧深蓝钢游标卡钳
  const azBaseFlange = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.004, -0.008),
      new THREE.Vector2(0.228, -0.008),
      new THREE.Vector2(0.228, 0.012),
      new THREE.Vector2(0.214, 0.024),
      new THREE.Vector2(0.185, 0.026),
      new THREE.Vector2(0.004, 0.026),
    ], 28)),
    teleBluedSteelMat
  );
  const azimuthGear = new THREE.Mesh(
    createEqSettingGearGeo(THREE, tracker, {
      teeth: 32,
      pitchR: 0.205,
      thickness: 0.030,
      bevel: 0.0044,
      boreR: 0.115,
      holeCount: 0,
      axis: 'y',
    }),
    teleAntiqueBrassMat
  );
  azimuthGear.position.y = 0.038;

  const azTickGeo = tracker.geo(new THREE.BoxGeometry(0.014, 0.008, 0.006));
  const azTickInst = new THREE.InstancedMesh(azTickGeo, goldMat, 24);
  const eqDummy = new THREE.Object3D();
  for (let ti = 0; ti < 24; ti++) {
    const a = (ti / 24) * Math.PI * 2;
    const maj = ti % 3 === 0;
    eqDummy.position.set(Math.cos(a) * 0.182, 0.056, -Math.sin(a) * 0.182);
    eqDummy.rotation.set(0, a, 0);
    eqDummy.scale.set(maj ? 1.35 : 0.85, maj ? 1.25 : 0.85, maj ? 1.3 : 0.9);
    eqDummy.updateMatrix();
    azTickInst.setMatrixAt(ti, eqDummy.matrix);
  }
  azTickInst.instanceMatrix.needsUpdate = true;

  const azVernierClampL = createBluedVernierClamp(THREE, tracker, {
    width: 0.078,
    height: 0.058,
    depth: 0.044,
    steelMat: teleBluedSteelMat,
    brassMat: goldMat,
  });
  azVernierClampL.position.set(-0.218, 0.040, 0);
  azVernierClampL.rotation.y = Math.PI * 0.5;
  const azVernierClampR = createBluedVernierClamp(THREE, tracker, {
    width: 0.078,
    height: 0.058,
    depth: 0.044,
    steelMat: teleBluedSteelMat,
    brassMat: goldMat,
  });
  azVernierClampR.position.set(0.218, 0.040, 0);
  azVernierClampR.rotation.y = -Math.PI * 0.5;

  // (2) 车削黄铜赤道主柱 + 深蓝钢抱箍 + 纬度仰角象限弧与滚花锁紧旋钮
  const mountPillar = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.128, 0.050),
      new THREE.Vector2(0.122, 0.095),
      new THREE.Vector2(0.098, 0.145),
      new THREE.Vector2(0.106, 0.215),
      new THREE.Vector2(0.092, 0.295),
      new THREE.Vector2(0.102, 0.355),
      new THREE.Vector2(0.088, 0.382),
    ], 20)),
    brassMat
  );
  const pillarSteelCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.110, 0.114, 0.042, 20)),
    teleBluedSteelMat
  );
  pillarSteelCollar.position.y = 0.215;

  const latQuadShape = new THREE.Shape();
  latQuadShape.absarc(0, 0, 0.145, -Math.PI * 0.42, 0.12, false);
  latQuadShape.absarc(0, 0, 0.106, 0.12, -Math.PI * 0.42, true);
  latQuadShape.closePath();
  const latQuadGeo = tracker.geo(new THREE.ExtrudeGeometry(latQuadShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.0032,
    bevelSize: 0.0028,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  latQuadGeo.translate(0, 0, -0.011);
  latQuadGeo.rotateY(Math.PI * 0.5);
  const latQuadrant = new THREE.Mesh(latQuadGeo, teleAntiqueBrassMat);
  latQuadrant.position.set(-0.088, 0.26, 0.01);

  const latAdjustKnob = createChamferedKnurledKnob(THREE, tracker, {
    radius: 0.036,
    length: 0.030,
    shaftRadius: 0.012,
    shaftLength: 0.048,
    knurlCount: 16,
    knobMat: goldMat,
    accentMat: teleAntiqueBrassMat,
    steelMat: teleBluedSteelMat,
  });
  latAdjustKnob.position.set(-0.125, 0.165, 0.075);
  latAdjustKnob.rotation.y = -Math.PI * 0.5;

  // (3) 倾角赤经（RA）28 齿真倒角刻度齿轮 + 深蓝钢赤经游标卡钳 + 蜗杆箱与滚花微调旋钮
  const raAxisGroup = new THREE.Group();
  raAxisGroup.position.set(0, 0.245, -0.018);
  raAxisGroup.rotation.x = 0.48;
  const raHousingSleeve = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.064, 0.072, 0.21, 18)),
    teleBluedSteelMat
  );
  const raSettingGear = new THREE.Mesh(
    createEqSettingGearGeo(THREE, tracker, {
      teeth: 28,
      pitchR: 0.145,
      thickness: 0.026,
      bevel: 0.0038,
      boreR: 0.046,
      holeCount: 6,
      holeR: 0.018,
      holeOrbitR: 0.088,
      axis: 'y',
    }),
    goldMat
  );
  raSettingGear.position.y = 0.046;

  const raTickInst = new THREE.InstancedMesh(azTickGeo, teleAntiqueBrassMat, 24);
  for (let ti = 0; ti < 24; ti++) {
    const a = (ti / 24) * Math.PI * 2;
    const maj = ti % 4 === 0;
    eqDummy.position.set(Math.cos(a) * 0.125, 0.062, -Math.sin(a) * 0.125);
    eqDummy.rotation.set(0, a, 0);
    eqDummy.scale.set(maj ? 1.15 : 0.75, maj ? 1.1 : 0.8, maj ? 1.1 : 0.8);
    eqDummy.updateMatrix();
    raTickInst.setMatrixAt(ti, eqDummy.matrix);
  }
  raTickInst.instanceMatrix.needsUpdate = true;
  raSettingGear.add(raTickInst);

  const raVernierClamp = createBluedVernierClamp(THREE, tracker, {
    width: 0.076,
    height: 0.056,
    depth: 0.040,
    steelMat: teleBluedSteelMat,
    brassMat: goldMat,
  });
  raVernierClamp.position.set(0, 0.048, -0.158);

  const raWormBlock = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.074, 0.052, 0.135)),
    teleBluedSteelMat
  );
  raWormBlock.position.set(0.115, 0.046, 0.112);
  raWormBlock.rotation.y = -0.45;
  const raWormScrewGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.16, 12));
  raWormScrewGeo.rotateX(Math.PI * 0.5);
  const raWormScrew = new THREE.Mesh(raWormScrewGeo, teleAntiqueBrassMat);
  raWormScrew.position.set(0.115, 0.046, 0.128);
  raWormScrew.rotation.y = -0.45;

  const raAdjustKnob = createChamferedKnurledKnob(THREE, tracker, {
    radius: 0.040,
    length: 0.034,
    shaftRadius: 0.013,
    shaftLength: 0.060,
    knurlCount: 18,
    knobMat: goldMat,
    accentMat: teleAntiqueBrassMat,
    steelMat: teleBluedSteelMat,
  });
  raAdjustKnob.position.set(0.158, 0.046, 0.212);
  raAdjustKnob.rotation.y = -0.45;
  raAxisGroup.add(raHousingSleeve, raSettingGear, raVernierClamp, raWormBlock, raWormScrew, raAdjustKnob);

  // (4) 赤纬（Dec）轴套 + 30 齿真倒角赤纬刻度大齿轮 + 精确啮合 12 齿副齿轮 + 深蓝钢游标桥夹 + 滚花微调大旋钮
  const decAxleHousing = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.058, 0.058, 0.22, 18)),
    teleBluedSteelMat
  );
  decAxleHousing.rotation.z = Math.PI * 0.5;
  decAxleHousing.position.set(0.01, 0.38, 0);

  const decGearZ = 30;
  const decPinionZ = 12;
  const decPitchR = 0.165;
  const decPinionPitchR = decPitchR * (decPinionZ / decGearZ); // 0.066
  const decGear = new THREE.Group();
  decGear.position.set(0.115, 0.38, 0);
  const decGearWheel = new THREE.Mesh(
    createEqSettingGearGeo(THREE, tracker, {
      teeth: decGearZ,
      pitchR: decPitchR,
      thickness: 0.030,
      bevel: 0.0044,
      boreR: 0.034,
      holeCount: 6,
      holeR: 0.022,
      holeOrbitR: 0.094,
      axis: 'x',
    }),
    teleAntiqueBrassMat
  );
  const decVernierInlayRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.132, 0.007, 8, 28)),
    teleBluedSteelMat
  );
  decVernierInlayRing.rotation.y = Math.PI * 0.5;
  decVernierInlayRing.position.x = 0.018;
  const decTickGeo = tracker.geo(new THREE.BoxGeometry(0.007, 0.014, 0.0055));
  const decTickInst = new THREE.InstancedMesh(decTickGeo, goldMat, 30);
  for (let ti = 0; ti < 30; ti++) {
    const a = (ti / 30) * Math.PI * 2;
    const maj = ti % 5 === 0;
    eqDummy.position.set(0.018, Math.cos(a) * 0.145, Math.sin(a) * 0.145);
    eqDummy.rotation.set(a, 0, 0);
    eqDummy.scale.set(1.0, maj ? 1.35 : 0.82, maj ? 1.3 : 0.88);
    eqDummy.updateMatrix();
    decTickInst.setMatrixAt(ti, eqDummy.matrix);
  }
  decTickInst.instanceMatrix.needsUpdate = true;
  const decHubCap = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 0.028, 16)),
    teleBluedSteelMat
  );
  decHubCap.rotation.z = Math.PI * 0.5;
  decHubCap.position.x = 0.018;
  decGear.add(decGearWheel, decVernierInlayRing, decTickInst, decHubCap);

  // 精确啮合赤纬 12 齿副齿轮（中心距 d = 0.165 + 0.066 + 0.003 = 0.234，与 X 轴齿轮极角 (y=sinφ, z=-cosφ) 严格齿谷对齿峰）
  const decMeshPhi = -Math.PI + 0.92;
  const decCenterDist = decPitchR + decPinionPitchR + 0.003;
  const decPinionY = 0.38 + Math.sin(decMeshPhi) * decCenterDist;
  const decPinionZPos = -Math.cos(decMeshPhi) * decCenterDist;
  const decPinionPhase = decMeshPhi + Math.PI - Math.PI / decPinionZ + (decGearZ / decPinionZ) * decMeshPhi;
  const decPinionMesh = new THREE.Mesh(
    createEqSettingGearGeo(THREE, tracker, {
      teeth: decPinionZ,
      pitchR: decPinionPitchR,
      thickness: 0.028,
      bevel: 0.0036,
      boreR: 0.016,
      holeCount: 0,
      axis: 'x',
    }),
    goldMat
  );
  decPinionMesh.position.set(0.115, decPinionY, decPinionZPos);
  decPinionMesh.rotation.x = decPinionPhase;

  // 深蓝钢赤纬游标桥夹 + 蜗杆箱 + 倒角滚花黄铜赤纬微调大旋钮
  const decVernierClamp = createBluedVernierClamp(THREE, tracker, {
    width: 0.092,
    height: 0.066,
    depth: 0.056,
    steelMat: teleBluedSteelMat,
    brassMat: goldMat,
  });
  decVernierClamp.position.set(0.115, 0.535, -0.072);
  decVernierClamp.rotation.y = Math.PI * 0.5;
  decVernierClamp.rotation.z = 0.36;

  const wormHousing = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.068, 0.062, 0.175)),
    teleBluedSteelMat
  );
  wormHousing.position.set(0.115, decPinionY - 0.006, decPinionZPos + 0.048);
  const wormCollarF = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.024, 0.026, 0.022, 12)),
    teleAntiqueBrassMat
  );
  wormCollarF.rotation.x = Math.PI * 0.5;
  wormCollarF.position.set(0.115, decPinionY - 0.006, decPinionZPos + 0.140);

  const slowMotionKnob = createChamferedKnurledKnob(THREE, tracker, {
    radius: 0.046,
    length: 0.038,
    shaftRadius: 0.015,
    shaftLength: 0.058,
    knurlCount: 20,
    knobMat: goldMat,
    accentMat: teleAntiqueBrassMat,
    steelMat: teleBluedSteelMat,
  });
  slowMotionKnob.position.set(0.115, decPinionY - 0.006, decPinionZPos + 0.188);

  // 收紧对齐赤道轴的紧凑黄铜配重杆与双片车削配重锤 + 深蓝钢夹紧领环与滚花锁钉
  const counterRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 10)), brassMat);
  counterRod.position.set(-0.14, 0.26, 0);
  counterRod.rotation.z = 0.42;
  const counterWeightA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.088, 0.076, 18)), teleAntiqueBrassMat);
  counterWeightA.position.set(-0.19, 0.16, 0);
  counterWeightA.rotation.z = 0.42;
  const counterCollarA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.092, 0.092, 0.016, 18)), teleBluedSteelMat);
  counterCollarA.position.set(-0.19, 0.16, 0);
  counterCollarA.rotation.z = 0.42;
  const counterWeightB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.070, 0.070, 0.062, 18)), goldMat);
  counterWeightB.position.set(-0.23, 0.09, 0);
  counterWeightB.rotation.z = 0.42;
  const counterLockKnob = createChamferedKnurledKnob(THREE, tracker, {
    radius: 0.024,
    length: 0.022,
    shaftRadius: 0.009,
    shaftLength: 0.025,
    knurlCount: 12,
    knobMat: goldMat,
    accentMat: teleAntiqueBrassMat,
    steelMat: teleBluedSteelMat,
  });
  counterLockKnob.position.set(-0.19, 0.16, 0.092);

  eqMountYaw.add(
    azBaseFlange, azimuthGear, azTickInst, azVernierClampL, azVernierClampR,
    mountPillar, pillarSteelCollar, latQuadrant, latAdjustKnob,
    raAxisGroup, decAxleHousing, decGear, decPinionMesh, decVernierClamp,
    wormHousing, wormCollarF, slowMotionKnob,
    counterRod, counterWeightA, counterCollarA, counterWeightB, counterLockKnob
  );
  eqMountYaw.traverse((obj) => {
    if (obj && obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  // 可俯仰对焦的黄铜望远镜镜筒组
  const telescopePitch = new THREE.Group();
  telescopePitch.position.set(0, 0.42, 0);
  telescopePitch.rotation.x = 0.44; // 仰角望向星月夜空（-z 上方）
  eqMountYaw.add(telescopePitch);

  // 阶梯车削黄铜主镜筒（LatheGeometry 平滑过渡遮光罩 + 锥形镜身 + 尾部调焦座）
  const tubeProfile = [
    new THREE.Vector2(0.072, -0.92),
    new THREE.Vector2(0.088, -0.84),
    new THREE.Vector2(0.095, -0.64),
    new THREE.Vector2(0.114, 0.42),
    new THREE.Vector2(0.122, 0.44),
    new THREE.Vector2(0.122, 0.52),
    new THREE.Vector2(0.138, 0.56),
    new THREE.Vector2(0.140, 0.94),
    new THREE.Vector2(0.128, 0.94),
  ];
  const tubeMainGeo = tracker.geo(new THREE.LatheGeometry(tubeProfile, 24));
  tubeMainGeo.rotateX(-Math.PI * 0.5); // 使 -Z 为物镜遮光罩端，+Z 为目镜端
  const tubeMain = new THREE.Mesh(tubeMainGeo, brassMat);
  tubeMain.position.z = -0.34;
  tubeMain.castShadow = true;
  tubeMain.receiveShadow = true;

  // 反光深蓝镀膜微凸物镜玻璃
  const lensMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.45,
    roughness: 0.05,
    metalness: 0.2,
    clearcoat: 1.0,
  }));
  const objectiveLens = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.116, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.35)), lensMat);
  objectiveLens.rotation.x = -Math.PI * 0.5;
  objectiveLens.position.z = -1.16;

  // 双抱环深蓝钢燕尾槽卡钳托座 + 双倒角滚花黄铜抱箍手拧旋钮 + 鎏金镜筒箍环
  [-0.86, -0.36, 0.14, 0.44].forEach((rz, ri) => {
    const bandR = ri === 0 ? 0.136 : ri === 3 ? 0.096 : 0.115;
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(bandR, 0.017, 8, 22)), goldMat);
    band.position.z = rz;
    band.castShadow = true;
    band.receiveShadow = true;
    telescopePitch.add(band);
  });
  const dovetailBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.115, 0.048, 0.64)), teleBluedSteelMat);
  dovetailBar.position.set(0, -0.122, -0.10);
  dovetailBar.castShadow = true;
  dovetailBar.receiveShadow = true;
  const dovetailRailTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.088, 0.022, 0.66)), teleAntiqueBrassMat);
  dovetailRailTrim.position.set(0, -0.148, -0.10);
  dovetailRailTrim.castShadow = true;
  dovetailRailTrim.receiveShadow = true;
  telescopePitch.add(dovetailBar, dovetailRailTrim);
  [-0.30, 0.10].forEach((kz) => {
    const clampThumb = createChamferedKnurledKnob(THREE, tracker, {
      radius: 0.028,
      length: 0.024,
      shaftRadius: 0.010,
      shaftLength: 0.030,
      knurlCount: 14,
      knobMat: goldMat,
      accentMat: teleAntiqueBrassMat,
      steelMat: teleBluedSteelMat,
    });
    clampThumb.position.set(-0.072, -0.122, kz);
    clampThumb.rotation.y = -Math.PI * 0.5;
    telescopePitch.add(clampThumb);
  });

  // 后端齿轮齿条调焦筒 + 精雕双侧滚花调焦大旋钮手轮（聚焦时旋转！）
  const focuserTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.056, 0.074, 0.46, 16)), brassMat);
  focuserTube.rotation.x = Math.PI * 0.5;
  focuserTube.position.z = 0.78;
  const rackStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.024, 0.32)), goldMat);
  rackStrip.position.set(0, -0.068, 0.76);

  const focusWheelGroup = new THREE.Group();
  focusWheelGroup.position.set(0, -0.072, 0.74);
  const focusAxle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 10)), silverMat);
  focusAxle.rotation.z = Math.PI * 0.5;
  focusWheelGroup.add(focusAxle);
  [-0.17, 0.17].forEach((wx) => {
    const wheelRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.014, 8, 20)), goldMat);
    wheelRim.rotation.y = Math.PI * 0.5;
    wheelRim.position.x = wx;
    const wheelHub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.028, 12)), brassMat);
    wheelHub.rotation.z = Math.PI * 0.5;
    wheelHub.position.x = wx;
    focusWheelGroup.add(wheelRim, wheelHub);
    // 6 根辐条与轮缘滚花抓纹齿凸
    for (let s = 0; s < 6; s++) {
      const sa = (s / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.13, 6)), brassMat);
      spoke.position.set(wx, 0, 0);
      spoke.rotation.x = sa;
      focusWheelGroup.add(spoke);
    }
    for (let k = 0; k < 10; k++) {
      const ka = (k / 10) * Math.PI * 2;
      const knurl = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.012, 0.012)), goldMat);
      knurl.position.set(wx, Math.cos(ka) * 0.078, Math.sin(ka) * 0.078);
      focusWheelGroup.add(knurl);
    }
  });

  // 天顶棱镜折角座 + 写实阶梯车削黄铜目镜杯（彻底删除青白发光牙膏圆柱与过曝目镜光团！）
  const starDiag = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.074, 0.074, 0.088)), brassMat);
  starDiag.position.set(0, 0, 0.99);
  const eyepieceCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.038, 0.0),
    new THREE.Vector2(0.038, 0.032),
    new THREE.Vector2(0.029, 0.056),
    new THREE.Vector2(0.033, 0.072),
    new THREE.Vector2(0.024, 0.076),
    new THREE.Vector2(0.020, 0.064),
  ], 16));
  eyepieceCupGeo.rotateX(Math.PI * 0.5);
  const eyepieceCup = new THREE.Mesh(eyepieceCupGeo, goldMat);
  eyepieceCup.position.set(0, 0, 1.032);
  const eyepieceGlass = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.020, 14)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1e3a8a,
      roughness: 0.06,
      metalness: 0.15,
      clearcoat: 1.0,
    }))
  );
  eyepieceGlass.position.set(0, 0, 1.098);

  // 上方双环支架并联香槟古铜金寻星镜
  const finderTube = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.022, 0.64, 12)), goldMat);
  finderTube.rotation.x = Math.PI * 0.5;
  finderTube.position.set(0.095, 0.175, 0.04);
  [-0.14, 0.22].forEach((fz) => {
    const fRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.038, 0.008, 6, 14)), brassMat);
    fRing.position.set(0.095, 0.175, fz);
    const fPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.12, 6)), brassMat);
    fPost.position.set(0.068, 0.118, fz);
    fPost.rotation.z = -0.35;
    telescopePitch.add(fRing, fPost);
  });

  telescopePitch.add(
    tubeMain, objectiveLens, focuserTube, rackStrip, focusWheelGroup,
    starDiag, eyepieceCup, eyepieceGlass, finderTube
  );

  // 注：旧版冗余单腿讲台 chartStand 与重复第二套回形针茶桌 teaSetGroup 已清理合并至 props.js 唯一精雕茶歇区与星图矮案。

  // 2.5 三盏镂空鎏金八角宫廷星灯（按拱腹内壁精确高度截断悬链止于内顶面并加贴面顶锚法兰，链尾精准扣合灯顶提环，彻底消除 23–33cm 穿顶捅盖！）
  const starLanterns = [];
  const starLanternSpecs = [
    { x: 0.0,   bodyY: 5.70, z: -2.88, archIdx: 0, scale: 1.14, withLight: true },
    { x: -7.88, bodyY: 4.82, z: -2.88, archIdx: 1, scale: 0.98, withLight: true },
    { x: 7.88,  bodyY: 4.82, z: -2.88, archIdx: 2, scale: 0.98, withLight: true },
  ];

  // 共享镂空鎏金八角宫廷灯冠、底座莲花托与垂坠冰晶几何体
  const palaceCupolaGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.28, 0.045),
    new THREE.Vector2(0.21, 0.12),
    new THREE.Vector2(0.13, 0.21),
    new THREE.Vector2(0.055, 0.28),
    new THREE.Vector2(0.024, 0.34),
    new THREE.Vector2(0.002, 0.37),
  ], 8));
  const palaceBowlGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, -0.22),
    new THREE.Vector2(0.032, -0.17),
    new THREE.Vector2(0.095, -0.10),
    new THREE.Vector2(0.185, -0.02),
    new THREE.Vector2(0.215, 0.0),
  ], 8));
  const palaceGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.235, 0.175, 0.46, 8));
  const palaceRibGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, 0.48, 6));
  const palaceDropGeo = tracker.geo(new THREE.OctahedronGeometry(0.048, 0));
  const palaceEaveRingGeo = tracker.geo(new THREE.TorusGeometry(0.292, 0.010, 8, 24));
  palaceEaveRingGeo.rotateX(Math.PI * 0.5);
  const palaceEaveBeadGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 6));
  const palaceEaveDropGeo = tracker.geo(new THREE.SphereGeometry(0.011, 8, 6));
  const palaceFlameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.055),
    new THREE.Vector2(0.036, -0.045),
    new THREE.Vector2(0.056, -0.008),
    new THREE.Vector2(0.048, 0.042),
    new THREE.Vector2(0.026, 0.088),
    new THREE.Vector2(0.008, 0.125),
    new THREE.Vector2(0.001, 0.142),
  ], 12));
  const lanternTopFlangeGeo = tracker.geo(new THREE.CylinderGeometry(0.135, 0.118, 0.032, 18));

  starLanternSpecs.forEach((sp, idx) => {
    const aSpec = archSpecs[sp.archIdx] || archSpecs[0];
    const halfSpan = aSpec.span * 0.5;
    const archY = 1.44 + (aSpec.colH - 1.02) + 0.44;
    const innerCoffR = halfSpan - 0.18 - 0.056;
    const dx = sp.x - aSpec.x;
    const soffitY = archY + Math.sqrt(Math.max(0.04, innerCoffR * innerCoffR - dx * dx));
    // 灯顶提环 bailRing 中心世界高度 = bodyY + 0.62 * scale，悬链严格起于内顶面止于提环（0 穿顶 0 穿宝盖！）
    const bailWorldY = sp.bodyY + 0.62 * sp.scale;
    const exactChainLen = Math.max(0.24, soffitY - bailWorldY);

    // 固定于拱腹内顶面的贴面鎏金锚定法兰盘（按拱腹法向旋转严贴内壁，绝不随灯摇摆捅穿石拱！）
    const lg = new THREE.Group();
    lg.position.set(sp.x, soffitY, sp.z);
    root.add(lg);

    const anchorFlange = new THREE.Group();
    anchorFlange.rotation.z = Math.atan2(-dx, soffitY - archY);
    const flangeDisc = new THREE.Mesh(lanternTopFlangeGeo, goldMat);
    flangeDisc.position.y = -0.008;
    const rosette = new THREE.Mesh(ceilingRosetteGeo, goldMat);
    rosette.position.y = -0.015;
    anchorFlange.add(flangeDisc, rosette);
    lg.add(anchorFlange);

    const sway = new THREE.Group();
    sway.position.y = -0.015;
    lg.add(sway);

    // 精确截断的交错精细金链（止于灯顶 bailRing 中心，绝不向下刺穿宝盖或向上刺穿穹顶！）
    buildGildedChainAndHook(sway, exactChainLen, { skipRosette: true });

    const lanternBody = new THREE.Group();
    lanternBody.position.y = -exactChainLen - 0.62 * sp.scale + 0.015;
    lanternBody.scale.setScalar(sp.scale);
    sway.add(lanternBody);

    // 顶环、八角鎏金宫廷宝盖冠顶与串珠黄铜檐缘
    const bailRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.009, 8, 16)), goldMat);
    bailRing.position.y = 0.62;
    const cupola = new THREE.Mesh(palaceCupolaGeo, goldMat);
    cupola.position.y = 0.23;
    const eaveRim = new THREE.Mesh(palaceEaveRingGeo, goldMat);
    eaveRim.position.y = 0.234;
    const upperCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.255, 0.014, 8, 24)), goldMat);
    upperCollar.rotation.x = Math.PI * 0.5;
    upperCollar.position.y = 0.23;
    const waistStarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.214, 0.011, 8, 24)), goldMat);
    waistStarRing.rotation.x = Math.PI * 0.5;
    waistStarRing.position.y = 0.01;
    const lowerCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.192, 0.013, 8, 24)), goldMat);
    lowerCollar.rotation.x = Math.PI * 0.5;
    lowerCollar.position.y = -0.22;
    const bowlBot = new THREE.Mesh(palaceBowlGeo, goldMat);
    bowlBot.position.y = -0.22;
    const dropGem = new THREE.Mesh(palaceDropGeo, starBloomMat);
    dropGem.scale.set(0.75, 1.55, 0.75);
    dropGem.position.y = -0.50;
    lanternBody.add(bailRing, cupola, eaveRim, upperCollar, waistStarRing, lowerCollar, bowlBot, dropGem);

    // 16 枚串珠黄铜檐珠环绕宝盖下沿 + 8 枚檐角小垂珠
    for (let b = 0; b < 16; b++) {
      const ba = (b / 16) * Math.PI * 2;
      const bead = new THREE.Mesh(palaceEaveBeadGeo, goldMat);
      bead.position.set(Math.cos(ba) * 0.298, 0.226, Math.sin(ba) * 0.298);
      lanternBody.add(bead);
      if (b % 2 === 0) {
        const dropBead = new THREE.Mesh(palaceEaveDropGeo, goldMat);
        dropBead.scale.set(0.85, 1.45, 0.85);
        dropBead.position.set(Math.cos(ba) * 0.296, 0.204, Math.sin(ba) * 0.296);
        lanternBody.add(dropBead);
      }
    }

    // 8 根纤细镂空鎏金角肋柱与 8 枚星纹腰饰珠（精确校正斜度贴合八角玻璃上宽下窄斜壁！）
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const midR = 0.206;
      const rib = new THREE.Mesh(palaceRibGeo, goldMat);
      rib.position.set(Math.cos(a) * midR, 0.0, Math.sin(a) * midR);
      rib.rotation.z = -Math.cos(a) * 0.13;
      rib.rotation.x = Math.sin(a) * 0.13;
      lanternBody.add(rib);

      const stud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.020, 0)), goldMat);
      stud.position.set(Math.cos(a) * 0.220, 0.01, Math.sin(a) * 0.220);
      lanternBody.add(stud);
    }

    // 半透磨砂暖琉璃灯壁 + 温润琥珀金水滴烛焰与内焰辉光（无额外 PointLight，不爆白）
    const coreMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfff3d4,
      emissive: new THREE.Color(0xffbc58),
      emissiveIntensity: 1.08,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.8,
      transparent: true,
      opacity: 0.74,
    }));
    const glassShade = new THREE.Mesh(palaceGlassGeo, coreMat);
    const flameMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff6d6,
      emissive: new THREE.Color(0xffb442),
      emissiveIntensity: 1.18,
      roughness: 0.16,
    }));
    const innerFlame = new THREE.Mesh(palaceFlameGeo, flameMat);
    innerFlame.position.y = -0.02;
    const innerAuraMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc864,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const innerAura = new THREE.Sprite(innerAuraMat);
    innerAura.position.y = 0.01;
    innerAura.scale.set(0.44, 0.56, 1);
    lanternBody.add(glassShade, innerFlame, innerAura);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffcf74,
      transparent: true,
      opacity: 0.40,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(2.15, 2.15, 1);
    lanternBody.add(halo);

    let light = null;
    if (sp.withLight) {
      light = new THREE.PointLight(0xffca74, 2.2, 14, 1.6);
      light.position.set(0, -0.05, 0.18);
      lanternBody.add(light);
    }

    starLanterns.push({ sway, coreMat, flameMat, innerAuraMat, halo, haloMat, light, idx, boost: 0 });
  });

  // 2 座露台前左右角落贵族深靛蓝灰双头宫灯（R9 P0：移至 ±13.28, z=2.20 并校准高度至 3.05m，彻底远离前景哥特拱、出口侧墙与角落月季盆！）
  const cornerLamps = [];
  const cornerLampGlowMats = [];
  const cornerLampHaloMats = [];
  [-13.28, 13.28].forEach((lx) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: 3.05,
      doubleHead: true,
      color: 0xf0b862,
      withLight: true,
    });
    lamp.group.name = lx < 0 ? 'balcony_corner_standing_lantern_L' : 'balcony_corner_standing_lantern_R';
    // 统一锻铁与黄铜材质至亮银青铁艺（#4a6288）+ 温润香槟金 + 严格控曝暖琥珀玻璃罩与灯芯（<= 0.84）
    lamp.group.traverse((obj) => {
      if (obj.isSprite && obj.material) {
        obj.material.opacity = Math.min(0.22, (obj.material.opacity || 0.35) * 0.55);
        cornerLampHaloMats.push(obj.material);
        return;
      }
      if (!obj.isMesh || !obj.material) return;
      const m = obj.material;
      if (m.isMeshBasicMaterial) {
        m.toneMapped = true;
        if (m.color) m.color.setHex(0xf4c468);
        return;
      }
      if (m.color && !m.transparent && m.metalness > 0.6 && m.color.r < 0.25) {
        m.color.setHex(0x42587c);
        m.emissive = new THREE.Color(0x182a48);
        m.emissiveIntensity = 0.24;
        m.metalness = 0.46;
        m.roughness = 0.42;
      } else if (m.color && !m.transparent && m.metalness > 0.6) {
        m.color.setHex(0xe8c97e);
        m.emissive = new THREE.Color(0x6e4f18);
        m.emissiveIntensity = 0.28;
        m.metalness = 0.56;
        m.roughness = 0.28;
      } else if (m.emissive && typeof m.emissiveIntensity === 'number') {
        if (m.color) m.color.setHex(0xf4cf8c);
        m.emissive.setHex(0xe59838);
        if (m.transparent) {
          m.roughness = 0.36;
          m.opacity = 0.76;
        }
        m.emissiveIntensity = Math.min(0.68, m.emissiveIntensity * 0.42);
        m.userData = Object.assign({}, m.userData, { isStandingLanternGlow: true });
        cornerLampGlowMats.push(m);
      }
    });
    lamp.group.position.set(lx, 0, 2.20);
    root.add(lamp.group);
    cornerLamps.push(lamp);
  });

  // 左右前景低矮雕花月季石盆（带深沃土与苔藓封顶 + 立体多瓣冰白月季）
  [-14.4, 14.4].forEach((fx) => {
    const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.26, 0.56, 20)), porcelainMat);
    pot.position.set(fx, 0.28, 3.25);
    const potSoil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.40, 0.36, 0.06, 18)), urnSoilMat);
    potSoil.position.set(fx, 0.54, 3.25);
    const potMoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.39, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), urnMossMat);
    potMoss.scale.set(1.0, 0.24, 1.0);
    potMoss.position.set(fx, 0.555, 3.25);
    root.add(pot, potSoil, potMoss);
    buildRoseCluster(root, fx, 0.64, 3.25, 7, 0.30, 0.72);
  });

  // 2.6 远方全景俯瞰世界（z = -7 至 -62，经相机俯角射线验算精准分层，完整跃出石栏之外）

  // (A) 近中景：公爵府花园树冠海与微光白石小径（z = -8..-19, y = -6.2）
  const gardenGround = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(76, 18)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e352d, roughness: 0.94 }))
  );
  gardenGround.rotation.x = -Math.PI * 0.5;
  gardenGround.position.set(0, -6.2, -13.2);
  root.add(gardenGround);

  // 蜿蜒花园白石小径（绑定细腻雕石法线与哑光石面质感）
  const gardenPath = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(46, 2.2)),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbacbe0,
      normalMap: carvedMarblePbr.normalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.84,
      metalness: 0.03,
    }))
  );
  gardenPath.rotation.x = -Math.PI * 0.5;
  gardenPath.rotation.z = 0.08;
  gardenPath.position.set(0, -6.14, -12.6);
  root.add(gardenPath);

  const gardenTrees = [];
  const treeStyles = ['mapleBlue', 'oak', 'cherry', 'snowPine'];
  const treeCoords = [
    [-21, -9.5, 1.25], [-16.5, -11.2, 1.38], [-12.2, -9.0, 1.15], [-8.8, -13.5, 1.48],
    [-4.8, -10.2, 1.22], [-1.2, -14.8, 1.44], [2.8, -10.6, 1.28], [6.4, -13.8, 1.52],
    [10.2, -9.4, 1.18], [14.0, -12.6, 1.42], [18.5, -10.0, 1.32], [22.8, -12.4, 1.35],
    [-19.2, -15.8, 1.55], [-10.5, -17.0, 1.62], [-2.5, -17.5, 1.50], [5.2, -17.2, 1.58],
    [13.4, -16.8, 1.60], [20.5, -16.5, 1.52],
  ];
  // 远侧左右两处安全树位点缀标志性银白白桦（birchGold / birch），严格保留原坐标与尺度，零遮挡中央星月海景
  const farBirchOverrides = {
    13: 'birchGold',
    16: 'birch',
  };
  const trunkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b281c,
    normalMap: walnutPbr.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.90,
  }));
  treeCoords.forEach(([tx, tz, sc], idx) => {
    const birchStyle = farBirchOverrides[idx] || null;
    const st = birchStyle || treeStyles[idx % treeStyles.length];
    if (birchStyle && typeof H.createStylizedTree === 'function') {
      const tr = H.createStylizedTree(tracker, { style: st, scale: sc, seed: idx * 7 + 3 });
      tr.group.position.set(tx, -6.2, tz);
      root.add(tr.group);
      gardenTrees.push(tr);
    } else if (typeof H.createLayeredFoliageCluster === 'function') {
      const trG = new THREE.Group();
      trG.position.set(tx, -6.2, tz);
      const trunkH = 2.6 * sc;
      const trunk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14 * sc, 0.28 * sc, trunkH, 8)), trunkMat);
      trunk.position.y = trunkH * 0.5;
      const canopy = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: st,
        width: 3.4 * sc,
        height: 2.8 * sc,
        depth: 2.9 * sc,
        layers: 7,
        swayAmp: 0.032,
        withShadow: false,
        seed: idx * 17 + 5,
      });
      canopy.position.set(0, trunkH + 0.65 * sc, 0);
      trG.add(trunk, canopy);
      root.add(trG);
      gardenTrees.push({ group: trG, update: (elapsed, env) => canopy.update(elapsed, env) });
    } else {
      const tr = H.createStylizedTree(tracker, { style: st, scale: sc, seed: idx * 7 + 3 });
      tr.group.position.set(tx, -6.2, tz);
      root.add(tr.group);
      gardenTrees.push(tr);
    }
  });

  // 花园隐约微光石灯
  const gardenLanterns = [];
  const gardenLanternGlowMats = [];
  [-11, -3.5, 4.5, 12.5].forEach((lx) => {
    const sl = H.createStoneLantern(tracker, { height: 1.85, color: 0xffd584, withLight: false });
    sl.group.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const m = obj.material;
      if (m.emissive && typeof m.emissiveIntensity === 'number' && m.emissiveIntensity > 0.5) {
        m.emissiveIntensity = Math.min(1.18, m.emissiveIntensity);
        gardenLanternGlowMats.push(m);
      }
    });
    sl.group.position.set(lx, -6.2, -11.8);
    root.add(sl.group);
    gardenLanterns.push(sl);
  });

  // (B) 远景中层：起伏绵延丘陵地形网格 + 利维莫尔镇坡顶山墙剪影与数百点摇曳灯火（z = -25..-38，零圆锥）
  const hillMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1a2640,
    roughness: 0.92,
  }));
  const foothillGeo = tracker.geo(new THREE.PlaneGeometry(92, 18, 48, 10));
  foothillGeo.rotateX(-Math.PI * 0.5);
  {
    const fPos = foothillGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i);
      const fz = fPos.getZ(i);
      const edgeZ = Math.max(0, 1 - Math.pow(fz / 9.0, 2));
      const h = (
        Math.sin(fx * 0.085 + 0.4) * 2.1 +
        Math.cos(fx * 0.19 - fz * 0.22) * 1.15 +
        Math.sin(fx * 0.37 + fz * 0.16) * 0.55 +
        2.9
      ) * edgeZ;
      fPos.setY(i, h);
    }
    fPos.needsUpdate = true;
    foothillGeo.computeVertexNormals();
  }
  const foothillMesh = new THREE.Mesh(foothillGeo, hillMat);
  foothillMesh.position.set(0, -6.3, -31.2);
  root.add(foothillMesh);

  // 利维莫尔镇错落坡顶山墙建筑群剪影（全双坡斜顶 + 阶梯哥特钟塔，彻底消灭低模圆锥）
  const townWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263452,
    roughness: 0.86,
  }));
  const townRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x182542,
    roughness: 0.78,
  }));
  const townWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffe6a3,
    emissive: new THREE.Color(0xffb84d),
    emissiveIntensity: 1.18,
    roughness: 0.3,
  }));

  const townGroup = new THREE.Group();
  root.add(townGroup);
  for (let i = 0; i < 28; i++) {
    const tx = -36 + (i / 27) * 72 + (rng() - 0.5) * 2.2;
    const tz = -26 - rng() * 10.5;
    const bw = 1.4 + rng() * 1.9;
    const bh = 2.0 + rng() * 3.1;
    const bd = 1.4 + rng() * 1.4;
    const baseY = -4.6 + Math.sin(tx * 0.09) * 1.1;

    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, bh, bd)), townWallMat);
    body.position.set(tx, baseY + bh * 0.5, tz);
    // 双坡中世纪陡峭石板斜顶 + 山墙脊梁（零圆锥）
    const roofH = 0.85 + rng() * 0.65;
    const slopeLen = Math.hypot(bw * 0.56, roofH);
    const slopeAng = Math.atan2(roofH, bw * 0.54);
    const slopeL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen, 0.14, bd + 0.24)), townRoofMat);
    slopeL.position.set(tx - bw * 0.26, baseY + bh + roofH * 0.48, tz);
    slopeL.rotation.z = slopeAng;
    const slopeR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(slopeLen, 0.14, bd + 0.24)), townRoofMat);
    slopeR.position.set(tx + bw * 0.26, baseY + bh + roofH * 0.48, tz);
    slopeR.rotation.z = -slopeAng;
    const gableFill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw * 0.64, roofH * 0.65, bd * 0.94)), townWallMat);
    gableFill.position.set(tx, baseY + bh + roofH * 0.30, tz);
    townGroup.add(body, slopeL, slopeR, gableFill);

    // 阶梯哥特小钟楼尖塔点缀（零圆锥）
    if (i === 9 || i === 18) {
      const belfry = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 1.55, 0.92)), townWallMat);
      belfry.position.set(tx, baseY + bh + 1.2, tz);
      const lantern = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 1.25, 0.56)), townRoofMat);
      lantern.position.set(tx, baseY + bh + 2.55, tz);
      const finial = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 1.05, 0.24)), townRoofMat);
      finial.position.set(tx, baseY + bh + 3.65, tz);
      townGroup.add(belfry, lantern, finial);
    }

    // 错落亮窗
    const wCount = 1 + Math.floor(rng() * 3);
    for (let w = 0; w < wCount; w++) {
      const win = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.28, 0.38)), townWinMat);
      win.position.set(
        tx + (w - (wCount - 1) * 0.5) * 0.45,
        baseY + bh * (0.45 + rng() * 0.3),
        tz + bd * 0.52
      );
      townGroup.add(win);
    }
  }

  // 340 点摇曳城镇灯海自定义 Shader 粒子（支持凭栏远眺时的光波致意与大雾柔和消隐）
  const townLightCount = 340;
  const tlPos = new Float32Array(townLightCount * 3);
  const tlSeed = new Float32Array(townLightCount);
  const tlSize = new Float32Array(townLightCount);
  for (let i = 0; i < townLightCount; i++) {
    const lx = (rng() - 0.5) * 82;
    const lz = -24.5 - rng() * 13.5;
    const ly = -3.8 + Math.sin(lx * 0.09) * 1.1 + rng() * 3.4;
    tlPos[i * 3] = lx;
    tlPos[i * 3 + 1] = ly;
    tlPos[i * 3 + 2] = lz;
    tlSeed[i] = rng() * 6.283;
    tlSize[i] = 1.6 + rng() * 2.8;
  }
  const tlGeo = tracker.geo(new THREE.BufferGeometry());
  tlGeo.setAttribute('position', new THREE.BufferAttribute(tlPos, 3));
  tlGeo.setAttribute('aSeed', new THREE.BufferAttribute(tlSeed, 1));
  tlGeo.setAttribute('aSize', new THREE.BufferAttribute(tlSize, 1));

  const townLightsMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBrightness: { value: 1.0 },
      uWaveTime: { value: -10.0 },
      uFogFade: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute float aSize;
      uniform float uTime;
      uniform float uWaveTime;
      varying float vTwinkle;
      varying float vSeed;
      void main() {
        vSeed = aSeed;
        float tw = 0.65 + 0.35 * sin(uTime * (1.8 + fract(aSeed) * 2.2) + aSeed * 5.0);
        // 凭栏远眺时从左到右拂过城镇的致意光波
        float waveDt = uTime - uWaveTime;
        float waveBoost = 0.0;
        if (waveDt > 0.0 && waveDt < 4.5) {
          float frontX = -42.0 + waveDt * 22.0;
          float d = abs(position.x - frontX);
          waveBoost = exp(-d * d * 0.025) * (1.0 - waveDt / 4.5) * 1.45;
        }
        vTwinkle = tw + waveBoost;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (1.0 + waveBoost * 0.55) * (150.0 / max(10.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uBrightness;
      uniform float uFogFade;
      varying float vTwinkle;
      varying float vSeed;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float r = length(uv);
        if (r > 0.5) discard;
        float glow = exp(-r * r * 14.0);
        vec3 colA = vec3(1.0, 0.84, 0.48);
        vec3 colB = vec3(1.0, 0.68, 0.38);
        vec3 colC = vec3(0.76, 0.90, 1.0);
        vec3 col = vSeed > 5.4 ? colC : mix(colA, colB, fract(vSeed * 3.7));
        gl_FragColor = vec4(col * (1.1 + vTwinkle * 0.45), glow * uBrightness * uFogFade * min(1.0, vTwinkle));
      }
    `,
  }));
  const townLights = new THREE.Points(tlGeo, townLightsMat);
  townLights.name = 'balcony_legacy_town_lights';
  root.add(townLights);

  // (C) 极远天际：星月夜海与三层雕刻连绵雪山山脊（z = -62..-71，彻底消灭低模圆锥！）
  const distantSea = H.createWaterPlane(tracker, {
    width: 130,
    depth: 24,
    deepColor: 0x091936,
    shallowColor: 0x1c3f78,
    moonPath: true,
  });
  distantSea.mesh.position.set(0, -6.1, -50);
  root.add(distantSea.mesh);

  // 程序化构造三层空气透视绵延山脉脊线（含刀削山脊地形法线与月光霜雪棱线）
  function buildAlpineRidgeRange({ zPos, baseY, width, amp, depth, colorHex, snowHex, seedOffset }) {
    const segX = 64;
    const segZ = 6;
    const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, segX, segZ));
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const baseCol = new THREE.Color(colorHex);
    const snowCol = new THREE.Color(snowHex);
    const tmpC = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const nx = px / (width * 0.5);
      const ridgeEnv = Math.max(0, 1 - Math.pow(pz / (depth * 0.5), 2));
      const endTaper = Math.max(0.15, 1 - Math.pow(nx * 0.92, 4));
      // 多频锯齿褶皱山脊（尖锐脊峰 + 柔缓山谷，严防浮点负值 NaN）
      const r1 = Math.max(0, 1.0 - Math.abs(Math.sin(px * 0.048 + seedOffset)));
      const r2 = Math.max(0, 1.0 - Math.abs(Math.sin(px * 0.115 + seedOffset * 1.9 + pz * 0.08)));
      const r3 = Math.cos(px * 0.24 - seedOffset * 0.7) * 0.5 + 0.5;
      const elevation = (Math.pow(r1, 1.55) * 0.62 + Math.pow(r2, 1.35) * 0.28 + r3 * 0.10) * amp * ridgeEnv * endTaper;
      pos.setY(i, elevation);

      const snowMix = THREE.MathUtils.smoothstep(elevation / Math.max(1, amp), 0.52, 0.88);
      tmpC.copy(baseCol).lerp(snowCol, snowMix * 0.78);
      colors[i * 3] = tmpC.r;
      colors[i * 3 + 1] = tmpC.g;
      colors[i * 3 + 2] = tmpC.b;
    }
    pos.needsUpdate = true;
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.04,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, baseY, zPos);
    root.add(mesh);
    return mesh;
  }

  buildAlpineRidgeRange({ zPos: -62.5, baseY: -6.8, width: 152, amp: 13.5, depth: 11, colorHex: 0x162442, snowHex: 0x6b93c8, seedOffset: 0.9 });
  buildAlpineRidgeRange({ zPos: -67.0, baseY: -6.5, width: 168, amp: 17.8, depth: 13, colorHex: 0x1b2e54, snowHex: 0x9ac2ee, seedOffset: 2.7 });
  buildAlpineRidgeRange({ zPos: -72.0, baseY: -6.2, width: 184, amp: 21.5, depth: 15, colorHex: 0x223866, snowHex: 0xcbe4ff, seedOffset: 4.5 });

  // ==========================================================================
  // 阶段 3：高质量化 — 体积丁达尔星月光束、3D 许愿流星雨、萤光花粉之舞与热茶雾气
  // ==========================================================================

  // 3.1 三道穿越星藤石拱门的体积丁达尔月光/星辉光束（压低可读增益并收束于拱门内圈下方，绝不砸白左上银河）
  const moonShafts = [];
  [-8.2, 0.0, 8.2].forEach((sx, i) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: i === 1 ? 1.05 : 0.82,
      botR: i === 1 ? 3.2 : 2.5,
      height: i === 1 ? 10.5 : 10.2,
      color: 0xa5d8ff,
      opacity: i === 1 ? 0.044 : 0.032,
      readabilityBoost: 0.60,
    });
    sh.mesh.position.set(sx - 1.2, i === 1 ? 2.6 : 2.5, -1.6);
    sh.mesh.rotation.set(0.32, 0, 0.28);
    root.add(sh.mesh);
    moonShafts.push(sh);
  });

  // 3.2 创意奇观① · 3D 许愿流星雨系统（8 颗立体彗星 + 尾迹星尘粒子）
  const meteorGroup = new THREE.Group();
  root.add(meteorGroup);

  const meteorHeadGeo = tracker.geo(new THREE.SphereGeometry(0.18, 10, 10));
  // 翻转锥体使宽端贴紧彗头(y=0)、细尖向反方向拖尾至 y=-5.6，呈现真实炽亮彗尾
  const meteorTailGeo = tracker.geo(new THREE.ConeGeometry(0.17, 5.6, 10, 1, true));
  meteorTailGeo.rotateX(Math.PI);
  meteorTailGeo.translate(0, -2.8, 0);

  const meteors = [];
  for (let i = 0; i < 8; i++) {
    const mg = new THREE.Group();
    const headMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xfff8dc : 0xdbeafe,
      transparent: true,
      opacity: 0,
    }));
    const head = new THREE.Mesh(meteorHeadGeo, headMat);

    const tailMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uOpacity: { value: 0 },
        uHeadCol: { value: new THREE.Color(i % 2 === 0 ? 0xffffff : 0xbae6fd) },
        uTailCol: { value: new THREE.Color(i % 3 === 0 ? 0xfcd34d : 0x60a5fa) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        uniform vec3 uHeadCol;
        uniform vec3 uTailCol;
        varying vec2 vUv;
        void main() {
          float headFrac = 1.0 - vUv.y;
          float fade = pow(headFrac, 1.9);
          vec3 col = mix(uTailCol, uHeadCol, headFrac);
          gl_FragColor = vec4(col * 1.55, fade * uOpacity);
        }
      `,
    }));
    const tail = new THREE.Mesh(meteorTailGeo, tailMat);
    const flareMat = tracker.mat(new THREE.SpriteMaterial({
      map: pollenTex,
      color: i % 3 === 0 ? 0xfef08a : 0xbae6fd,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const flare = new THREE.Sprite(flareMat);
    flare.scale.set(2.35, 2.35, 1);

    mg.add(head, tail, flare);
    mg.visible = false;
    meteorGroup.add(mg);

    meteors.push({
      group: mg,
      headMat,
      tailMat,
      flareMat,
      active: false,
      delay: 0,
      age: 0,
      life: 1.5,
      start: new THREE.Vector3(),
      vel: new THREE.Vector3(),
    });
  }

  // 流星金色星尘尾迹粒子池（96 粒，禁用视锥裁剪避免动态顶点越界被剔除）
  const stardustCount = 96;
  const sdPos = new Float32Array(stardustCount * 3);
  const sdMeta = [];
  for (let i = 0; i < stardustCount; i++) {
    sdPos[i * 3 + 1] = -999;
    sdMeta.push({ vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
  }
  const sdGeo = tracker.geo(new THREE.BufferGeometry());
  sdGeo.setAttribute('position', new THREE.BufferAttribute(sdPos, 3));
  const sdMat = tracker.mat(new THREE.PointsMaterial({
    map: pollenTex,
    color: 0xfde68a,
    size: 0.76,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const stardustPoints = new THREE.Points(sdGeo, sdMat);
  stardustPoints.frustumCulled = false;
  root.add(stardustPoints);
  let sdCursor = 0;

  function spawnStardust(x, y, z) {
    const idx = sdCursor;
    sdCursor = (sdCursor + 1) % stardustCount;
    sdPos[idx * 3] = x + (Math.random() - 0.5) * 0.4;
    sdPos[idx * 3 + 1] = y + (Math.random() - 0.5) * 0.4;
    sdPos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.4;
    sdMeta[idx].vx = (Math.random() - 0.5) * 0.8;
    sdMeta[idx].vy = -0.5 - Math.random() * 1.1;
    sdMeta[idx].vz = (Math.random() - 0.5) * 0.4;
    sdMeta[idx].life = 1.4 + Math.random() * 1.2;
    sdMeta[idx].maxLife = sdMeta[idx].life;
  }

  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpDir = new THREE.Vector3();

  function triggerMeteorShower() {
    meteors.forEach((m, idx) => {
      m.active = true;
      m.delay = idx * 0.24 + Math.random() * 0.14;
      m.age = 0;
      m.life = 1.35 + Math.random() * 0.55;
      m.start.set(
        6.5 + Math.random() * 16.0 - idx * 1.1,
        11.5 + Math.random() * 5.2,
        -13.5 - Math.random() * 12.0
      );
      m.vel.set(
        -14.5 - Math.random() * 5.5,
        -6.8 - Math.random() * 2.8,
        0.5 - Math.random() * 1.6
      );
      tmpDir.copy(m.vel).normalize();
      m.group.quaternion.setFromUnitVectors(upVec, tmpDir);
      m.group.position.copy(m.start);
      m.group.visible = false;
    });
  }

  // 3.3 创意奇观② · 萤光花粉之舞粒子系统（140 粒盘旋闪烁星藤花粉）
  const pollenCount = 140;
  const polPos = new Float32Array(pollenCount * 3);
  const polData = [];
  for (let i = 0; i < pollenCount; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 0.6 + rng() * 6.5;
    const py = 0.8 + rng() * 5.6;
    polData.push({
      baseAngle: ang,
      radius: rad,
      y: py,
      speed: 0.35 + rng() * 0.65,
      lift: 0.22 + rng() * 0.48,
      phase: rng() * Math.PI * 2,
      centerX: (i % 3 === 0 ? 0 : i % 3 === 1 ? -8.2 : 8.2) * 0.55,
    });
    polPos[i * 3] = Math.cos(ang) * rad;
    polPos[i * 3 + 1] = py;
    polPos[i * 3 + 2] = -2.2 + Math.sin(ang) * 1.8;
  }
  const polGeo = tracker.geo(new THREE.BufferGeometry());
  polGeo.setAttribute('position', new THREE.BufferAttribute(polPos, 3));
  const polMat = tracker.mat(new THREE.PointsMaterial({
    map: pollenTex,
    color: 0xa5f3fc,
    size: 0.20,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pollenCloud = new THREE.Points(polGeo, polMat);
  pollenCloud.frustumCulled = false;
  root.add(pollenCloud);

  // 3.4 红茶热气粒子（严控高度于 y = 0.90..1.32m 柔雾贴杯升腾，绝不飘糊后方皇家蓝旗）
  const steamCount = 16;
  const steamSprites = [];
  const steamMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xf1f5f9,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  }));
  for (let i = 0; i < steamCount; i++) {
    const sp = new THREE.Sprite(steamMat);
    const cupSide = i % 2 === 0 ? -0.16 : 0.14;
    const cupZ = i % 2 === 0 ? 0.10 : -0.06;
    sp.position.set(3.95 + cupSide, 0.90 + (i / steamCount) * 0.42, 1.15 + cupZ);
    sp.scale.set(0.11, 0.15, 1);
    root.add(sp);
    steamSprites.push({
      sp,
      baseX: 3.95 + cupSide,
      baseZ: 1.15 + cupZ,
      phase: (i / steamCount) * Math.PI * 2,
      speed: 0.34 + (i % 5) * 0.06,
    });
  }

  // ==========================================================================
  // 阶段 4：创意化 — 4 个高表现力微交互与状态联动机
  // ==========================================================================

  let telescopeFocusTimer = 0;
  let telescopeWishIdx = 0;
  let chimeEnergy = 0;
  let chimeNoteIdx = 0;
  let pollenBurst = 0;
  let lanternsLit = false;
  let lanternIgniteProgress = 0;
  let overlookStep = 0;
  const markerFlashTimers = [0, 0, 0, 0];
  let latestEnv = { timeOfDay: 'night', weather: 'clear', nightFactor: 1, duskFactor: 0, sunFactor: 0, fogDensity: 0, windStrength: 0.25 };
  let lastElapsed = 0;

  const telescopeMonologues = [
    '透过抛光黄铜目镜凝望苍穹，一场璀璨的许愿流星雨划破星夜——希尔维亚悄悄合掌：「愿这一世家人平安，每天都能悠闲地喝红茶晒太阳。」',
    '赤道仪齿轮轻响对焦，冰蓝星轨与遥远的双子座在镜筒中清晰浮现。流星拖着金色尾焰掠过海天之际，仿佛回应了银发少女的低语。',
    '物镜倒映出宛如冰晶宫殿般的幽蓝星云……流光掠过夜空，希尔维亚轻笑一声：「好啦，未来的麻烦留给明天，今晚只管看星星。」',
  ];

  const windChimeMonologues = [
    '指尖轻拨星藤水晶风铃，清越的冰蓝音色随夜风荡开，缠绕石拱的夜光星藤应声飘散出漫天盘旋的萤光花粉。',
    '两串水晶音管发出如雪水击玉般的和声共振，蓝白月季间的星光花粉在希尔维亚裙摆周围旋舞升腾。',
  ];

  const overlookMonologues = [
    '倚靠在微凉的雪瓷宝瓶石栏边俯瞰领地：脚下是公爵府繁茂的玫瑰花园，远方利维莫尔镇的万家灯火如回应般泛起温暖星波。',
    '夜风拂过银发，极远处月光海面波光粼粼。晚霞般的暮色微光在记忆与眼前交织，维斯特利亚领地一片安宁祥和。',
    '晨曦薄光轻漫过远山与树海，清晨的利维莫尔镇渐渐苏醒。希尔维亚托着下巴微笑：「果然，这片领地无论何时都很适合悠闲生活呢。」',
  ];

  const interactables = [
    {
      id: 'telescope_meteor',
      label: '黄铜天文望远镜 · 观测星轨与流星雨',
      prompt: '按 [E] 透过黄铜望远镜观测星夜（唤起许愿流星雨）',
      x: -4.2,
      z: -0.45,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        telescopeFocusTimer = 6.2;
        markerFlashTimers[0] = 1.0;
        triggerMeteorShower();
        playSfx('magic');
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 5.5, x: -4.42, y: 5.5, z: -6 });
        notify(telescopeMonologues[telescopeWishIdx % telescopeMonologues.length], 4800);
        telescopeWishIdx++;
      },
    },
    {
      id: 'windchime_pollen',
      label: '星藤水晶风铃 · 谐振与萤光花粉之舞',
      prompt: '按 [E] 轻拨垂吊星藤水晶风铃',
      x: 0.0,
      z: -1.4,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        chimeEnergy = 1.65;
        pollenBurst = 1.5;
        markerFlashTimers[1] = 1.0;
        playSfx('chime');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.2, x: 0, y: 4.8, z: -2.6 });
        notify(windChimeMonologues[chimeNoteIdx % windChimeMonologues.length], 4400);
        chimeNoteIdx++;
      },
    },
    {
      id: 'star_lanterns_tea',
      label: '宫廷星灯与夜茶歇 · 点亮暖辉驱散寒雾',
      prompt: '按 [E] 点亮露台鎏金宫廷星灯并温热红茶',
      x: 5.5,
      z: -1.1,
      radius: 1.85,
      onInteract({ notify, playSfx, triggerAtmospherePulse, setWeather }) {
        lanternsLit = !lanternsLit;
        markerFlashTimers[2] = 1.0;
        if (lanternsLit) {
          lanternIgniteProgress = 0.01;
          playSfx('fire');
          triggerAtmospherePulse({ color: 0xffcf7d, intensity: 4.8, x: 4.4, y: 2.9, z: 0.6 });
          cornerLamps.forEach((l) => l.setForcedOn(true));
          if (latestEnv.weather === 'fog') {
            setWeather('clear');
            notify('三盏镂空鎏金宫廷星灯依次亮起，暖金色魔导光晕扩张开来，轻柔驱散了露台的夜雾，银壶红茶香气四溢。', 4600);
          } else {
            notify('镂空鎏金宫廷星灯与两翼贵族灯柱相继盛燃，暖金柔辉映亮了雪瓷茶杯与马卡龙，夜露寒意顿时消散。', 4400);
          }
        } else {
          playSfx('wind');
          cornerLamps.forEach((l) => l.setForcedOn(false));
          notify('轻轻调暗了露台宫廷星灯，让清澈的星月银辉重新铺满雪瓷地砖。', 3600);
        }
      },
    },
    {
      id: 'overlook_territory',
      label: '雪瓷宝瓶石栏 · 凭栏远眺维斯特利亚领地',
      prompt: '按 [E] 倚靠雪瓷石栏凭栏远眺领地灯火',
      x: 9.4,
      z: -1.4,
      radius: 2.0,
      onInteract({ notify, playSfx, triggerAtmospherePulse, setTime }) {
        markerFlashTimers[3] = 1.0;
        townLightsMat.uniforms.uWaveTime.value = lastElapsed;
        distantSea.triggerRipple(0.5, 0.42);
        playSfx('wind');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.6, x: 9.4, y: 3.2, z: -4.2 });

        const step = overlookStep % 3;
        if (overlookStep > 0) {
          const cycleTimes = ['night', 'dusk', 'dawn'];
          setTime(cycleTimes[step]);
        }
        notify(overlookMonologues[step], 4800);
        overlookStep++;
      },
    },
  ];

  // 为每个微交互配置极近渐显地面光环（默认静态/巡检态 100% 隐藏 visible=false, uOpacity=0；仅极近 < 1.30m 或触发瞬间柔和微现）
  const interactMarkers = [];
  const markerColors = [0x93c5fd, 0x7dd3fc, 0xffcf7d, 0xfde68a];
  interactables.forEach((item, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: markerColors[idx % markerColors.length],
      radius: 0.64,
      isPortal: false,
      opacity: 0.24,
    });
    let ringMat = null;
    mk.group.userData.isFloorMarker = true;
    mk.group.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.geometry && obj.geometry.type === 'OctahedronGeometry') {
        obj.visible = false;
      } else if (obj.material && obj.material.uniforms && obj.material.uniforms.uOpacity) {
        ringMat = obj.material;
        ringMat.uniforms.uOpacity.value = 0;
        obj.visible = false;
      }
    });
    if (mk.ring) mk.ring.visible = false;
    if (mk.gem) mk.gem.visible = false;
    mk.group.position.set(item.x, 0, item.z);
    mk.group.visible = false;
    root.add(mk.group);
    interactMarkers.push({ id: item.id, mk, ringMat, x: item.x, z: item.z });
  });

  function updateProximityMarker(entry, px, pz, t, flashBoost = 0) {
    const dist = Math.hypot(px - entry.x, pz - entry.z);
    const proxRaw = dist < 1.30 ? Math.max(0, Math.min(1, (1.30 - dist) / 0.85)) : 0;
    const proxFade = proxRaw * proxRaw * (3 - 2 * proxRaw) * 0.72;
    const fade = Math.max(proxFade, flashBoost * 0.65);
    if (fade <= 0.004) {
      if (entry.mk.group.visible) entry.mk.group.visible = false;
      if (entry.mk.ring && entry.mk.ring.visible) entry.mk.ring.visible = false;
      if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = 0;
      return;
    }
    if (!entry.mk.group.visible) entry.mk.group.visible = true;
    if (entry.mk.ring && !entry.mk.ring.visible) entry.mk.ring.visible = true;
    entry.mk.update(t);
    if (entry.ringMat) {
      entry.ringMat.uniforms.uOpacity.value = Math.min(0.20, entry.ringMat.uniforms.uOpacity.value * fade);
    }
  }

  // ==========================================================================
  // 每帧实时动态呼吸更新 update(dt, elapsed, env)
  // ==========================================================================

  function update(dt, elapsed, env) {
    lastElapsed = elapsed;
    latestEnv = env || latestEnv;
    const wind = env.windStrength ?? 0.25;
    const night = env.nightFactor ?? 1.0;
    const dusk = env.duskFactor ?? 0.0;
    const sun = env.sunFactor ?? 0.0;
    const fog = env.fogDensity ?? 0.0;
    const flash = env.lightningFlash ?? 0.0;
    const px = env.playerX ?? 0;
    const pz = env.playerZ ?? 0.40;

    // 1. 仅玩家极近 < 1.30m 或触发交互动画瞬间柔和微现地面光环（默认静态/巡检态 100% 隐藏）
    for (let i = 0; i < portalMarkerEntries.length; i++) {
      updateProximityMarker(portalMarkerEntries[i], px, pz, elapsed, 0);
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      let flashBoost = 0;
      if (markerFlashTimers[i] > 0.001) {
        markerFlashTimers[i] = Math.max(0, markerFlashTimers[i] - dt * 0.85);
        flashBoost = Math.sin(markerFlashTimers[i] * Math.PI);
      }
      updateProximityMarker(interactMarkers[i], px, pz, elapsed + i * 0.7, flashBoost);
    }

    // 2. 出口烛光、书房暖灯与门廊光束呼吸
    const warmFactor = 0.55 + dusk * 0.5 + night * 0.75 + fog * 0.3;
    const candleFlicker = 0.94 + 0.06 * Math.sin(elapsed * 8.2);
    hwLight.intensity = 2.6 * warmFactor * candleFlicker;
    hwGlowMat.emissiveIntensity = Math.min(1.24, 0.72 + warmFactor * 0.32);
    hwShaft.setState(0xffd28e, (0.09 + night * 0.1 + dusk * 0.08) * candleFlicker, elapsed);

    stLight.intensity = 2.5 * warmFactor * (0.95 + 0.05 * Math.cos(elapsed * 6.4));
    studyPaneMat.emissiveIntensity = Math.min(1.24, 0.66 + warmFactor * 0.36);
    stFanlightMat.emissiveIntensity = Math.min(1.28, 0.62 + warmFactor * 0.34 + flash * 0.22);

    // 罗盘地徽夜色星辉呼吸（严控微弱亮度防过曝，保证主角双靴接触阴影清晰落脚）
    medallionMat.emissiveIntensity = 0.04 + night * 0.07 + Math.sin(elapsed * 1.8) * 0.02 + (telescopeFocusTimer > 0 ? 0.07 : 0);

    // 3. 体积星月丁达尔光束随昼夜、天气与流星爆发响应
    const shaftColor = dusk > 0.45 ? 0xffbe82 : night > 0.45 ? 0x93c5fd : 0xfff3d4;
    const meteorBoost = telescopeFocusTimer > 0 ? 0.045 : 0;
    const shaftBaseOp = (0.012 + sun * 0.11 + dusk * 0.10 + night * 0.026 + flash * 0.14 + meteorBoost) * (1 - fog * 0.35);
    moonShafts.forEach((sh, i) => {
      sh.setState(shaftColor, shaftBaseOp * (i === 1 ? 1.0 : 0.82), elapsed + i * 1.1);
    });

    // 4. 香槟古铜金天文望远镜动画（玩家靠近自动微调 + 赤纬/赤经齿轮啮合联动与滚花旋钮微转）
    const distTele = Math.hypot(px - (-3.8), pz - (-0.6));
    const nearTele = distTele < 3.2;
    if (telescopeFocusTimer > 0) {
      telescopeFocusTimer = Math.max(0, telescopeFocusTimer - dt);
      const targetPitch = 0.58 + Math.sin(elapsed * 1.1) * 0.10;
      const targetYaw = 0.22 + Math.sin(elapsed * 0.65) * 0.34;
      telescopePitch.rotation.x += (targetPitch - telescopePitch.rotation.x) * Math.min(1, dt * 3.5);
      eqMountYaw.rotation.y += (targetYaw - eqMountYaw.rotation.y) * Math.min(1, dt * 2.5);
      focusWheelGroup.rotation.x += dt * 2.4;
      slowMotionKnob.rotation.z += dt * 2.8;
      raAdjustKnob.rotation.z -= dt * 2.1;
      lensMat.emissiveIntensity = 0.72 + Math.sin(elapsed * 7.0) * 0.18;
    } else {
      const idlePitch = 0.44 + (nearTele ? 0.06 : 0) + Math.sin(elapsed * 0.45) * 0.025;
      const idleYaw = 0.32 + Math.sin(elapsed * 0.28) * 0.05;
      telescopePitch.rotation.x += (idlePitch - telescopePitch.rotation.x) * Math.min(1, dt * 2.2);
      eqMountYaw.rotation.y += (idleYaw - eqMountYaw.rotation.y) * Math.min(1, dt * 2.0);
      if (nearTele) {
        focusWheelGroup.rotation.x += dt * 0.35;
        slowMotionKnob.rotation.z += dt * 0.48;
      }
      lensMat.emissiveIntensity = (nearTele ? 0.52 : 0.32) + night * 0.15;
    }
    decGear.rotation.x = telescopePitch.rotation.x;
    decPinionMesh.rotation.x = decPinionPhase - telescopePitch.rotation.x * (decGearZ / decPinionZ);
    raSettingGear.rotation.y = eqMountYaw.rotation.y * 1.35;

    // 5. 3D 许愿流星雨飞行与金色星尘飘落
    let sdDirty = false;
    for (let i = 0; i < meteors.length; i++) {
      const m = meteors[i];
      if (!m.active) continue;
      if (m.delay > 0) {
        m.delay -= dt;
        continue;
      }
      m.age += dt;
      if (m.age >= m.life) {
        m.active = false;
        m.group.visible = false;
        continue;
      }
      m.group.visible = true;
      const t = m.age / m.life;
      m.group.position.addScaledVector(m.vel, dt);
      const fade = Math.sin(t * Math.PI);
      m.headMat.opacity = fade;
      m.tailMat.uniforms.uOpacity.value = fade * 0.95;
      m.flareMat.opacity = fade * 0.92;
      if (Math.random() < 0.75) {
        spawnStardust(m.group.position.x, m.group.position.y, m.group.position.z);
        sdDirty = true;
      }
    }

    for (let i = 0; i < stardustCount; i++) {
      const s = sdMeta[i];
      if (s.life > 0) {
        s.life -= dt;
        if (s.life <= 0) {
          sdPos[i * 3 + 1] = -999;
        } else {
          sdPos[i * 3] += s.vx * dt;
          sdPos[i * 3 + 1] += s.vy * dt;
          sdPos[i * 3 + 2] += s.vz * dt;
        }
        sdDirty = true;
      }
    }
    if (sdDirty) sdGeo.attributes.position.needsUpdate = true;

    // 6. 垂吊星藤水晶风铃共振 + 音管荧光涟漪 + 拱门星花脉动
    const distChime = Math.hypot(px, pz - (-1.4));
    const nearChimeBoost = distChime < 3.0 ? 0.22 : 0;
    chimeEnergy = Math.max(0, chimeEnergy - dt * 0.36);
    const totalSwing = 0.045 + wind * 0.14 + nearChimeBoost * 0.18 + chimeEnergy * 0.22;

    chimeAssemblies.forEach((ch) => {
      ch.pivot.rotation.z = Math.sin(elapsed * (2.1 + chimeEnergy * 2.2) + ch.phaseSeed) * totalSwing;
      ch.pivot.rotation.x = Math.cos(elapsed * 1.7 + ch.phaseSeed) * totalSwing * 0.55;
      ch.starPendant.rotation.y = elapsed * (1.2 + chimeEnergy * 3.8);
      ch.starMat.emissiveIntensity = Math.min(1.28, 0.64 + night * 0.34 + chimeEnergy * 0.30);
      ch.haloMat.opacity = Math.min(0.95, 0.26 + night * 0.25 + chimeEnergy * 0.42);

      ch.tubes.forEach((tb) => {
        const wave = Math.sin(elapsed * (4.8 + chimeEnergy * 5.2) - tb.idx * 0.72 + ch.phaseSeed);
        tb.pivot.rotation.z = wave * (0.04 + wind * 0.09 + chimeEnergy * 0.26);
        tb.pivot.rotation.x = Math.cos(elapsed * 3.9 + tb.basePhase) * (0.03 + chimeEnergy * 0.14);
        const noteGlow = chimeEnergy > 0.05 ? Math.max(0, Math.sin(elapsed * 7.5 - tb.idx * 0.85)) * chimeEnergy * 0.45 : 0;
        tb.mat.emissiveIntensity = Math.min(1.28, 0.38 + night * 0.42 + noteGlow);
      });
    });

    // 拱门星藤月光玫瑰柔和月白珠光呼吸（0.28-0.36 区间零过曝；暖金花蕊 ~0.85；深蓝拱心宝石严格压低至 0.14 杜绝亮青漂白）
    const starFlowerGlow = Math.min(1.26, 0.48 + night * 0.46 + dusk * 0.24 + chimeEnergy * 0.26 + Math.sin(elapsed * 2.4) * 0.06);
    starBloomMat.emissiveIntensity = starFlowerGlow;
    starBloomGoldMat.emissiveIntensity = starFlowerGlow * 0.88;
    keystoneGemMat.emissiveIntensity = 0.06 + night * 0.08 + chimeEnergy * 0.14 + Math.sin(elapsed * 2.0) * 0.02;
    starStamenGoldMat.emissiveIntensity = Math.min(1.24, 0.62 + night * 0.24 + chimeEnergy * 0.32 + Math.cos(elapsed * 2.3) * 0.06);
    starStamenIceMat.emissiveIntensity = 0.56 + night * 0.22 + chimeEnergy * 0.34 + Math.sin(elapsed * 2.6) * 0.06;
    roseWhiteMat.emissiveIntensity = 0.16 + night * 0.15 + chimeEnergy * 0.08;
    roseIceMat.emissiveIntensity = 0.18 + night * 0.16 + chimeEnergy * 0.10;
    roseBlueMat.emissiveIntensity = 0.12 + night * 0.12 + chimeEnergy * 0.08;
    for (let i = 0; i < hangingTendrils.length; i++) {
      const ht = hangingTendrils[i];
      const breeze = (0.55 + wind * 1.15 + chimeEnergy * 0.45) * ht.amp;
      ht.pivot.rotation.z = Math.sin(elapsed * 1.65 + ht.phase) * breeze;
      ht.pivot.rotation.x = Math.cos(elapsed * 1.25 + ht.phase * 1.3) * breeze * 0.55;
    }

    // 7. 萤光花粉之舞粒子群盘旋更新（常规态纤细微光，拨响风铃时璀璨绽放）
    pollenBurst = Math.max(0, pollenBurst - dt * 0.24);
    const swirlMult = 1.0 + pollenBurst * 2.4;
    polMat.opacity = Math.min(0.76, 0.14 + night * 0.14 + pollenBurst * 0.42);
    polMat.size = 0.19 + pollenBurst * 0.18;
    for (let i = 0; i < pollenCount; i++) {
      const pd = polData[i];
      const a = pd.baseAngle + elapsed * pd.speed * swirlMult;
      const rad = pd.radius * (0.85 + 0.15 * Math.sin(elapsed * 1.3 + pd.phase)) + pollenBurst * 0.7;
      pd.y += dt * pd.lift * swirlMult;
      if (pd.y > 6.8) pd.y = 0.55;
      polPos[i * 3] = pd.centerX + Math.cos(a) * rad;
      polPos[i * 3 + 1] = pd.y + Math.sin(elapsed * 2.2 + pd.phase) * 0.22;
      polPos[i * 3 + 2] = -2.2 + Math.sin(a) * (1.6 + pollenBurst * 1.4);
    }
    polGeo.attributes.position.needsUpdate = true;

    // 8. 镂空鎏金八角宫廷星灯逐盏点亮与两翼宫灯、热茶雾气呼吸
    if (lanternsLit && lanternIgniteProgress < 1) {
      lanternIgniteProgress = Math.min(1, lanternIgniteProgress + dt * 1.15);
    } else if (!lanternsLit && lanternIgniteProgress > 0) {
      lanternIgniteProgress = Math.max(0, lanternIgniteProgress - dt * 1.4);
    }

    starLanterns.forEach((sl, idx) => {
      const staggered = THREE.MathUtils.clamp((lanternIgniteProgress - idx * 0.16) * 2.2, 0, 1);
      const baseLv = 0.36 + night * 0.68 + dusk * 0.50 + fog * 0.28;
      const litBoost = staggered * 0.94;
      const fl = 0.95 + 0.05 * Math.sin(elapsed * 7.6 + idx * 1.9);
      const total = (baseLv + litBoost) * fl;

      sl.coreMat.emissiveIntensity = Math.min(1.16, 0.42 + total * 0.36);
      if (sl.flameMat) sl.flameMat.emissiveIntensity = Math.min(1.28, 0.78 + total * 0.24);
      if (sl.innerAuraMat) sl.innerAuraMat.opacity = Math.min(0.82, 0.44 + total * 0.26);
      sl.haloMat.opacity = Math.min(0.74, total * 0.38);
      const haloScale = 1.90 + staggered * 1.25;
      sl.halo.scale.set(haloScale, haloScale, 1);
      if (sl.light) {
        sl.light.intensity = total * 2.25;
        sl.light.distance = 13 + staggered * 6.5;
      }
      // 微风轻摆
      sl.sway.rotation.z = Math.sin(elapsed * 1.9 + idx * 1.4) * (0.025 + wind * 0.065);
      sl.sway.rotation.x = Math.cos(elapsed * 1.5 + idx) * (0.015 + wind * 0.035);
    });

    for (let i = 0; i < cornerLamps.length; i++) cornerLamps[i].update(elapsed, env);
    for (let i = 0; i < cornerLampGlowMats.length; i++) {
      cornerLampGlowMats[i].emissiveIntensity = Math.min(0.78, cornerLampGlowMats[i].emissiveIntensity * 0.56);
    }
    for (let i = 0; i < cornerLampHaloMats.length; i++) {
      if (cornerLampHaloMats[i].opacity > 0.22) {
        cornerLampHaloMats[i].opacity = 0.22;
      }
    }

    // 茶杯袅袅热气（严格压低至 y = 0.90..1.32m 轻柔贴杯，绝不糊到后方皇家蓝旗）
    const distTea = Math.hypot(px - 3.95, pz - 1.15);
    const teaSteamBoost = (lanternsLit ? 1.25 : 1.0) + (distTea < 3.0 ? 0.25 : 0);
    steamMat.opacity = Math.min(0.26, (0.09 + night * 0.07) * teaSteamBoost);
    for (let i = 0; i < steamSprites.length; i++) {
      const st = steamSprites[i];
      const cyc = (elapsed * st.speed + st.phase) % 1.0;
      st.sp.position.x = st.baseX + Math.sin(elapsed * 1.8 + st.phase * 3.0) * 0.05 + wind * cyc * 0.08;
      st.sp.position.y = 0.90 + cyc * 0.42;
      st.sp.position.z = st.baseZ + Math.cos(elapsed * 1.4 + st.phase) * 0.03;
      const sc = (0.07 + cyc * 0.11) * teaSteamBoost;
      st.sp.scale.set(sc, sc * 1.22, 1);
    }

    // 9. 远方公爵府花园树海、石灯、利维莫尔镇灯火与极远星月夜海更新
    for (let i = 0; i < gardenTrees.length; i++) gardenTrees[i].update(elapsed, env);
    for (let i = 0; i < gardenLanterns.length; i++) gardenLanterns[i].update(elapsed, env);
    for (let i = 0; i < gardenLanternGlowMats.length; i++) {
      if (gardenLanternGlowMats[i].emissiveIntensity > 1.18) {
        gardenLanternGlowMats[i].emissiveIntensity = 1.18;
      }
    }

    const townGlow = Math.max(0.08, night * 1.05 + dusk * 0.72 + fog * 0.12);
    townLightsMat.uniforms.uTime.value = elapsed;
    townLightsMat.uniforms.uBrightness.value = townGlow;
    townLightsMat.uniforms.uFogFade.value = Math.max(0.22, 1.0 - fog * 0.72);
    townWinMat.emissiveIntensity = Math.min(1.24, 0.24 + townGlow * 0.86);

    distantSea.update(elapsed, env);
  }

  function dispose() {
    tracker.dispose();
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["balcony"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["balcony"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/balcony/far.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 公爵府 · 星夜观景露台（balcony）— 远景精修层（Far Layer · R1 / R7）
 *
 * 视觉构成（严格零外部模块引入，所有依赖由 (THREE, ctx, built) 注入）：
 *   1. 可逆隐藏原场景远景低模占位与非 Cone 纯色远山墙（foothillMesh、z <= -30 的三层 buildAlpineRidgeRange 远山、
 *      旧版粗锥远山/球丘、方盒远镇剪影、暗色平海面及高遮挡杂色庭园树），绝不触及露台石栏、拱门、可走地坪、
 *      流星雨、星尘尾迹、340 点摇曳城镇灯海（及凭栏远眺光波致意）与全部互动；dispose() 100% 复原。
 *   2. 挂载 assets/world3d/backdrops/balcony_far.webp（104×43 微弧星河银月雪峰全景环幕 + 轻柔边缘羽化遮罩）：
 *      精确对齐宝瓶石栏地平线与三座星藤拱门取景框，同步同心下缘大气雾融合幕，完整保留右上满月与银河清澈星辉。
 *   3. 远景银月光晕与十字星芒、银河高空繁星过渡穹帘、山谷雪雾飘带、双翼低矮覆雪冷杉衔接与星海微粒。
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 柔和羽化的山谷雪雾飘带贴图（四边无硬边） */
function createValleyMistRibbonTexture(THREE, tracker) {
  const w = 512;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [0.18, 0.56, 0.19, 0.34, 0.36],
    [0.37, 0.48, 0.25, 0.42, 0.54],
    [0.54, 0.52, 0.27, 0.40, 0.52],
    [0.72, 0.49, 0.23, 0.38, 0.44],
    [0.86, 0.58, 0.16, 0.30, 0.30],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [bx, by, rx, ry, alpha] = puffs[i];
    ctx.save();
    ctx.translate(bx * w, by * h);
    ctx.scale(rx * w, ry * h);
    const grad = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1.0);
    grad.addColorStop(0.0, `rgba(228, 243, 255, ${alpha})`);
    grad.addColorStop(0.52, `rgba(176, 212, 248, ${(alpha * 0.48).toFixed(3)})`);
    grad.addColorStop(1.0, 'rgba(148, 192, 240, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 银月冰蓝纤细十字星芒与柔光核心贴图 */
function createMoonGlintTexture(THREE, tracker) {
  const sz = 256;
  const cx = sz * 0.5;
  const cy = sz * 0.5;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, sz, sz);

  // 柔和银蓝月华外圈
  const rad = ctx.createRadialGradient(cx, cy, 4, cx, cy, cx);
  rad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
  rad.addColorStop(0.18, 'rgba(224, 244, 255, 0.58)');
  rad.addColorStop(0.48, 'rgba(147, 197, 253, 0.22)');
  rad.addColorStop(1.0, 'rgba(96, 165, 250, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, sz, sz);

  // 纤细雅致的水平与垂直冰晶星芒线
  const drawRay = (angle, len, width, alpha) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(-len, 0, len, 0);
    g.addColorStop(0.0, 'rgba(186, 230, 253, 0)');
    g.addColorStop(0.35, `rgba(219, 234, 254, ${(alpha * 0.45).toFixed(3)})`);
    g.addColorStop(0.5, `rgba(255, 255, 255, ${alpha})`);
    g.addColorStop(0.65, `rgba(219, 234, 254, ${(alpha * 0.45).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-len, -width * 0.5, len * 2, width);
    ctx.restore();
  };
  drawRay(0, cx * 0.94, 4.0, 0.65);
  drawRay(Math.PI * 0.5, cy * 0.88, 3.6, 0.58);
  drawRay(Math.PI * 0.25, cx * 0.52, 2.2, 0.30);
  drawRay(-Math.PI * 0.25, cx * 0.52, 2.2, 0.30);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/**
 * 极细四周羽化遮罩：仅在左右最外 6%、顶部 7%、底部 5% 轻柔过渡入夜空与谷雾，
 * 完整保留右上角满月（u≈0.86, v≈0.88）与斜贯银河清澈星辉。
 */
function createBalconyVistaAlphaMask(THREE, tracker) {
  const w = 512;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const lg = ctx.createLinearGradient(0, 0, w * 0.06, 0);
  lg.addColorStop(0, '#000000');
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, w * 0.06, h);

  const rg = ctx.createLinearGradient(w, 0, w * 0.94, 0);
  rg.addColorStop(0, '#000000');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(w * 0.94, 0, w * 0.06, h);

  const tg = ctx.createLinearGradient(0, 0, 0, h * 0.07);
  tg.addColorStop(0, '#000000');
  tg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, w, h * 0.07);

  const bg = ctx.createLinearGradient(0, h, 0, h * 0.95);
  bg.addColorStop(0, '#000000');
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, h * 0.95, w, h * 0.05);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 构建与全景环幕同心弧面，用于下缘大气雾过渡层 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 32, segsY = 4) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.22, Math.min(1.22, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 构建下缘山谷大气雾融合幕（将露台下方悬崖与远方河谷宫殿平滑融入 scene.fog 雾色） */
function createHorizonFogVeil(THREE, tracker, { width, height, radius }) {
  const geo = createConcentricArcGeo(THREE, tracker, width, height, radius, 32, 4);
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uFogColor: { value: new THREE.Color(0x21355e) },
      uOpacity: { value: 0.28 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uFogColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
        float bottomRise = smoothstep(0.0, 0.14, vUv.y);
        float vertical = exp(-pow(max(0.0, vUv.y - 0.12) * 2.55, 1.65)) * bottomRise;
        float alpha = clamp(vertical * sideFade * uOpacity, 0.0, 0.68);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uFogColor, alpha);
      }
    `,
  }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -6;
  return { mesh, mat };
}

/**
 * 可逆隐藏 balcony.js 中与高清全景弧幕冲突的低模远景占位与非 Cone 纯色远山墙：
 *  - z <= -30 的 foothillMesh（z=-31.2）及三层 buildAlpineRidgeRange 顶点色远山（z=-62.5/-67/-72）
 *  - z <= -50 的旧版低模锥形远山、z <= -25 且水平缩放 >= 10 的球形低丘
 *  - z ∈ [-42, -24] 的方盒/圆锥/平面远镇低模建筑剪影（严格保留 THREE.Points 摇曳城镇灯海）
 *  - z <= -40, y <= -4 的远海平面
 *  - z ∈ [-22.5, -7.2], y <= 3.8 的低层杂色花园树冠墙与平铺底盘（杜绝暖红/粉樱色高树遮挡雪峰与星夜宫殿）
 * 所有隐藏项严格要求 wp.z <= -7.2，绝不触及露台建筑/宝瓶栏杆/三座拱门/可走地坪/流星雨/星尘与交互；
 * 完整记录原始 visible，于 dispose() 100% 复原。
 */
function hideLowPolyFarPlaceholders(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') {
    return hidden;
  }
  try {
    built.group.updateMatrixWorld(true);
  } catch (_) {}

  const seen = new Set();
  const wp = new THREE.Vector3();
  built.group.traverse((obj) => {
    if (!obj || obj === built.group || !obj.visible || seen.has(obj)) return;
    // 可逆隐藏与高清皇宫远景脱节的旧版 340 点城镇灯海巨型点云（严格保留流星尾迹星尘与萤光花粉）
    if (obj.isPoints) {
      const isLegacyTownLights =
        obj.name === 'balcony_legacy_town_lights' ||
        !!(obj.material && obj.material.uniforms && 'uWaveTime' in obj.material.uniforms);
      if (isLegacyTownLights) {
        seen.add(obj);
        hidden.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
      return;
    }
    if (!obj.isMesh && !obj.isSprite) return;

    obj.getWorldPosition(wp);
    // 硬性保护带：露台建筑本体、石栏、三座拱门、风铃、望远镜、茶桌与双门均在 z >= -4.2
    if (wp.z > -7.2) return;

    const geoType = obj.geometry ? obj.geometry.type : '';
    const gw = obj.geometry && obj.geometry.parameters ? (obj.geometry.parameters.width || 0) : 0;
    const mat = obj.material;
    const isAdditive = !!(mat && mat.blending === THREE.AdditiveBlending);

    let shouldHide = false;

    // 1. z <= -30 的非 Cone 纯色远山墙（foothillMesh @ z=-31.2 与三层 buildAlpineRidgeRange @ z=-62.5..-72）
    if (
      obj.isMesh &&
      !isAdditive &&
      wp.z <= -30 &&
      (
        (mat && mat.vertexColors) ||
        ((geoType === 'PlaneGeometry' || geoType === 'BufferGeometry') && (gw >= 50 || wp.y <= 0))
      )
    ) {
      shouldHide = true;
    }
    // 1b. 兼容旧版极远低模圆锥远山占位（z <= -50）
    else if (obj.isMesh && !isAdditive && geoType === 'ConeGeometry' && wp.z <= -50) {
      shouldHide = true;
    }
    // 2. 低模球形远丘（z <= -25 且大缩放）
    else if (obj.isMesh && geoType === 'SphereGeometry' && wp.z <= -25 && obj.scale && obj.scale.x >= 10) {
      shouldHide = true;
    }
    // 3. 远镇低模方盒/圆锥/方窗剪影（z ∈ [-42, -24]，排除高空流星与加色光效）
    else if (
      obj.isMesh &&
      !isAdditive &&
      wp.z <= -24 &&
      wp.z >= -42 &&
      wp.y <= 5.5 &&
      (geoType === 'BoxGeometry' || geoType === 'ConeGeometry' || geoType === 'PlaneGeometry')
    ) {
      shouldHide = true;
    }
    // 4. 远方低平海面（z <= -40, y <= -4）
    else if (obj.isMesh && wp.z <= -40 && wp.y <= -4 && mat && mat.isShaderMaterial) {
      shouldHide = true;
    }
    // 5. 露台下方杂色高树冠墙与平铺花园底盘（z ∈ [-22.5, -7.2], y <= 3.8），保留高空流星与前景露台
    else if (obj.isMesh && !isAdditive && wp.z <= -7.2 && wp.z >= -22.5 && wp.y <= 3.8) {
      shouldHide = true;
    }
    // 6. 露台下方低层花园石灯外光晕精灵（z ∈ [-20, -8], y <= -2.5）
    else if (obj.isSprite && wp.z <= -8.0 && wp.z >= -20.0 && wp.y <= -2.5) {
      shouldHide = true;
    }

    if (shouldHide) {
      seen.add(obj);
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });

  return hidden;
}

/** 确定性伪随机生成器 */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ============================================================================
 * 远景精修层主入口 enhanceFar(THREE, ctx, built)
 * ============================================================================ */
function enhanceFar(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'balcony_far_layer';

  // 1. 可逆隐藏与全景环幕穿帮/遮挡的低模远景占位网格
  const hiddenPlaceholders = hideLowPolyFarPlaceholders(THREE, built);

  // 2. 挂载星夜观景露台宽幅微弧全景环幕（balcony_far.webp · 104×43）
  //    y = 4.2, z = -56（纵跨 y ∈ [-17.3, +25.7]）：
  //    - 河谷城镇与宫殿灯海落于 y ∈ [-7.0, +5.1]（跃出 y=1.16 宝瓶石栏并完美穿过三座星藤石拱门）
  //    - 北境连绵雪峰落于 y ∈ [+6.4, +12.8]（雄伟落于 hero 视窗中上区，上方留足璀璨银河）
  //    - 银河斜带落于 y ∈ [+11.9, +23.6]，右上满月位于 y ≈ +20.5（极细羽化遮罩 100% 保留满月亮度）
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/balcony_far.webp',
    fallbackType: 'night',
    width: 104,
    height: 43,
    curveRadius: 68,
    fog: false,
    edgeFade: false,
    opacity: 0.99,
    tint: 0xffffff,
    emissiveIntensity: 0.76,
    parallax: 0.22,
    segsX: 44,
    segsY: 8,
    depthWrite: false,
  });
  const vistaMask = createBalconyVistaAlphaMask(THREE, tracker);
  if (backdrop.material) {
    backdrop.material.color.setHex(0x223254);
    if (vistaMask) {
      backdrop.material.alphaMap = vistaMask;
      backdrop.material.transparent = true;
      backdrop.material.needsUpdate = true;
    }
  }
  backdrop.position.set(0, 4.2, -56);
  if (backdrop.mesh) {
    backdrop.mesh.renderOrder = -10;
  }
  group.add(backdrop);

  // 2.5 同心下缘山谷大气雾融合幕（将露台悬崖与远方河谷宫殿无缝融入 scene.fog 雾色）
  const horizonFogVeil = createHorizonFogVeil(THREE, tracker, {
    width: 98,
    height: 18,
    radius: 62.5,
  });
  horizonFogVeil.mesh.position.set(0, -2.2, -50.5);
  group.add(horizonFogVeil.mesh);

  // 3. 左右极外翼低矮月光雪杉树梢过渡（仅压稳露台两侧最外缘跌落感，严禁侵入中央宫殿与雪峰视野）
  const flankPines = [];
  const pineSpecs = [
    { x: -24.5, y: -7.1, z: -16.8, w: 6.4, h: 6.2, d: 3.4, seed: 701 },
    { x: -18.8, y: -7.4, z: -18.5, w: 5.6, h: 5.8, d: 3.0, seed: 709 },
    { x: 18.8,  y: -7.4, z: -18.5, w: 5.6, h: 5.8, d: 3.0, seed: 719 },
    { x: 24.5,  y: -7.1, z: -16.8, w: 6.4, h: 6.2, d: 3.4, seed: 733 },
  ];
  for (let i = 0; i < pineSpecs.length; i++) {
    const sp = pineSpecs[i];
    const pine = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: sp.w,
      height: sp.h,
      depth: sp.d,
      layers: isSoftware ? 5 : 7,
      color: 0xc2daf8,
      swayAmp: 0.022,
      withShadow: false,
      seed: sp.seed,
    });
    pine.position.set(sp.x, sp.y, sp.z);
    group.add(pine);
    flankPines.push(pine);
  }

  // 4. 冰月银辉双层光晕（精准对齐弧幕右上银月位置，随视差同步微移）
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const moonGlintTex = createMoonGlintTexture(THREE, tracker);
  const moonBaseX = 35.5;
  const moonBaseY = 20.54;
  const moonBaseZ = -45.2;

  let moonOuterAura = null;
  let moonOuterMat = null;
  let moonGlint = null;
  let moonGlintMat = null;

  if (glowTex) {
    moonOuterMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    moonOuterAura = new THREE.Sprite(moonOuterMat);
    moonOuterAura.position.set(moonBaseX, moonBaseY, moonBaseZ);
    moonOuterAura.scale.set(26, 26, 1);
    moonOuterAura.renderOrder = -4;
    group.add(moonOuterAura);
  }

  if (moonGlintTex) {
    moonGlintMat = tracker.mat(new THREE.SpriteMaterial({
      map: moonGlintTex,
      color: 0xf0f9ff,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    moonGlint = new THREE.Sprite(moonGlintMat);
    moonGlint.position.set(moonBaseX, moonBaseY, moonBaseZ + 0.6);
    moonGlint.scale.set(16, 16, 1);
    moonGlint.renderOrder = -3;
    group.add(moonGlint);
  }

  // 注：已移除左上 galaxyAura 叠加精灵与高空 y=17.8 雾带，彻底杜绝左上紫蓝银河死白烧穿。

  // 5. 山谷星河轻云雾飘带（衔接露台下方与远方雪谷，随夜风与雾气缓缓流动）
  const mistRibbonTex = createValleyMistRibbonTexture(THREE, tracker);
  const mistRibbons = [];
  if (mistRibbonTex) {
    const ribbonSpecs = [
      { x: -28, y: -4.2, z: -38.5, w: 38, h: 7.8, baseOp: 0.22, speed: 0.24, phase: 0.4 },
      { x: -4,  y: -4.8, z: -41.0, w: 46, h: 8.6, baseOp: 0.24, speed: 0.20, phase: 1.8 },
      { x: 26,  y: -4.1, z: -39.2, w: 40, h: 7.6, baseOp: 0.21, speed: 0.22, phase: 3.1 },
      { x: -18, y: 1.4,  z: -45.5, w: 36, h: 6.4, baseOp: 0.13, speed: -0.18, phase: 4.2 },
      { x: 16,  y: 2.2,  z: -46.2, w: 38, h: 6.6, baseOp: 0.12, speed: -0.16, phase: 5.5 },
      // 栏杆外侧下方近谷柔和冰蓝星夜薄雾带（z ≈ -4.8..-7.8，拉出石栏与远景雪峰城堡间的 3A 空气透视纵深）
      { x: -9.5, y: -0.78, z: -5.2, w: 22, h: 3.4, baseOp: 0.18, speed: 0.17, phase: 0.9, nearValley: true },
      { x:  1.2, y: -0.96, z: -6.1, w: 28, h: 3.8, baseOp: 0.16, speed: -0.15, phase: 2.3, nearValley: true },
      { x: 10.2, y: -0.74, z: -5.5, w: 22, h: 3.4, baseOp: 0.18, speed: 0.16, phase: 3.8, nearValley: true },
      { x:  0.0, y: -0.35, z: -7.6, w: 36, h: 4.2, baseOp: 0.15, speed: 0.12, phase: 5.1, nearValley: true },
    ];
    for (let i = 0; i < ribbonSpecs.length; i++) {
      const sp = ribbonSpecs[i];
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        map: mistRibbonTex,
        color: sp.nearValley ? 0xaad4ff : 0xdbeeff,
        transparent: true,
        opacity: sp.baseOp,
        depthWrite: false,
        fog: false,
      }));
      const mesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(sp.w, sp.h)), mat);
      mesh.position.set(sp.x, sp.y, sp.z);
      mesh.renderOrder = sp.nearValley ? -2 : -4;
      group.add(mesh);
      mistRibbons.push({ mesh, mat, spec: sp });
    }
  }

  // 6. 苍穹高空银河繁星点阵（衔接弧幕顶部与真实星穹，确保 far 广角仰拍星海浩瀚自然）
  const starCount = isSoftware ? 96 : 180;
  const starRng = makeRng(20261205);
  const stPos = new Float32Array(starCount * 3);
  const stCol = new Float32Array(starCount * 3);
  const stSize = new Float32Array(starCount);
  const stPhase = new Float32Array(starCount);
  const palette = [
    new THREE.Color(0xf8fbff),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0x93c5fd),
    new THREE.Color(0xfef3c7),
    new THREE.Color(0xdbeafe),
  ];

  for (let i = 0; i < starCount; i++) {
    const inGalaxyBand = i < starCount * 0.58;
    let sx;
    let sy;
    let sz;
    if (inGalaxyBand) {
      // 沿左上至中右的斜向银河轴排布
      const t = starRng();
      sx = -42 + t * 58 + (starRng() - 0.5) * 14;
      sy = 34 - t * 18 + (starRng() - 0.5) * 8.5;
      sz = -44 - starRng() * 9;
    } else {
      sx = (starRng() - 0.5) * 96;
      sy = 16 + starRng() * 26;
      sz = -42 - starRng() * 11;
    }
    stPos[i * 3] = sx;
    stPos[i * 3 + 1] = sy;
    stPos[i * 3 + 2] = sz;

    const c = palette[Math.floor(starRng() * palette.length)];
    stCol[i * 3] = c.r;
    stCol[i * 3 + 1] = c.g;
    stCol[i * 3 + 2] = c.b;

    stSize[i] = inGalaxyBand ? (10 + starRng() * 14) : (8 + starRng() * 12);
    stPhase[i] = starRng() * Math.PI * 2;
  }

  const starGeo = tracker.geo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(stPos, 3));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(stCol, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(stSize, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(stPhase, 1));

  const pixelRatio = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const starMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.48 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.42 + 0.58 * sin(uTime * (1.4 + fract(aPhase) * 1.9) + aPhase * 4.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / max(12.0, -mv.z)), 1.5, 18.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float r = length(uv) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 7.5);
        float crossRay = exp(-abs(uv.x) * 22.0) * exp(-abs(uv.y) * 5.0)
          + exp(-abs(uv.y) * 22.0) * exp(-abs(uv.x) * 5.0);
        float alpha = clamp(core + crossRay * 0.28, 0.0, 1.0) * vTwinkle * uOpacity;
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  }));
  const celestialStars = new THREE.Points(starGeo, starMat);
  celestialStars.renderOrder = -3;
  group.add(celestialStars);

  // 7. 远方苍穹微细星海微粒层（严格抬升至纯天空带 y >= 12.8，纤细尺寸 9-12 绝不遮糊远景皇宫原画）
  const farStarMotesLow = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 34 : 68,
    width: 56,
    height: 10,
    depth: 10,
    colors: [0xf0f9ff, 0xbae6fd, 0x93c5fd, 0xfef3c7],
    size: 9.5,
    opacity: 0.12,
    speed: 0.18,
    seed: 317,
  });
  farStarMotesLow.position.set(0, 17.8, -34.0);
  if (farStarMotesLow.points) farStarMotesLow.points.renderOrder = -2;
  group.add(farStarMotesLow);

  const farStarMotesHigh = H.createSunbeamDustMotes(tracker, {
    count: isSoftware ? 28 : 56,
    width: 60,
    height: 12,
    depth: 10,
    colors: [0xe0f2fe, 0x93c5fd, 0xf8fbff, 0xfde68a],
    size: 11.5,
    opacity: 0.12,
    speed: 0.15,
    seed: 449,
  });
  farStarMotesHigh.position.set(0, 23.5, -40.0);
  if (farStarMotesHigh.points) farStarMotesHigh.points.renderOrder = -2;
  group.add(farStarMotesHigh);

  // ==========================================================================
  // 零每帧 GC 动态氛围同步 update(dt, elapsed, env)
  // ==========================================================================
  const bdNightCol = new THREE.Color(0xedf4ff);
  const bdDuskCol = new THREE.Color(0xebd2e4);
  const bdDawnCol = new THREE.Color(0xdfefff);
  const bdDiffuseNightCol = new THREE.Color(0x223254);
  const bdDiffuseDuskCol = new THREE.Color(0x52404d);
  const bdDiffuseDawnCol = new THREE.Color(0x6c809e);
  const fogNightCol = new THREE.Color(0x21355e);
  const fogDuskCol = new THREE.Color(0xb98284);
  const fogDawnCol = new THREE.Color(0xd8e8f8);
  const mistNightCol = new THREE.Color(0x9ec2ec);
  const mistDuskCol = new THREE.Color(0xdcb8cc);
  const mistDawnCol = new THREE.Color(0xe4f1ff);
  const auraNightCol = new THREE.Color(0xbae6fd);
  const auraDuskCol = new THREE.Color(0xffe0b2);
  const auraDawnCol = new THREE.Color(0xe0f2fe);
  const tmpCol = new THREE.Color();
  const tmpDiffCol = new THREE.Color();
  const tmpFogCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const sunF = e.sunFactor ?? 0;
    const duskF = e.duskFactor ?? 0;
    const nightF = e.nightFactor ?? 1;
    const fog = e.fogDensity ?? 0;
    const wind = e.windStrength ?? 0.25;
    const flash = e.lightningFlash ?? 0;

    const camX = typeof e.cameraX === 'number'
      ? e.cameraX
      : Math.max(-9, Math.min(9, e.playerX || 0));

    // 动态同步 world-atmosphere 四时大气雾色
    tmpFogCol.copy(fogNightCol);
    if (duskF > 0.01) tmpFogCol.lerp(fogDuskCol, duskF * 0.72);
    if (sunF > 0.01) tmpFogCol.lerp(fogDawnCol, sunF * 0.80);

    // 1. 全景弧幕视差与星夜保真光度调校（压低漫反射基底防与 emissive 双重叠加顶爆，仅由 emissive 保真还原紫蓝银河）
    backdrop.update(elapsed, null, camX);
    if (backdrop.material) {
      const hazeMix = Math.min(0.44, 0.04 + fog * 0.38);
      tmpDiffCol.copy(bdDiffuseNightCol);
      if (duskF > 0.01) tmpDiffCol.lerp(bdDiffuseDuskCol, duskF * 0.65);
      if (sunF > 0.01) tmpDiffCol.lerp(bdDiffuseDawnCol, sunF * 0.65);
      tmpDiffCol.lerp(tmpFogCol, hazeMix * 0.55);
      backdrop.material.color.copy(tmpDiffCol);

      tmpCol.copy(bdNightCol);
      if (duskF > 0.01) tmpCol.lerp(bdDuskCol, duskF * 0.65);
      if (sunF > 0.01) tmpCol.lerp(bdDawnCol, sunF * 0.55);
      tmpCol.lerp(tmpFogCol, hazeMix);
      backdrop.material.emissive.copy(tmpCol);

      const baseLum = 0.64 + nightF * 0.12 + duskF * 0.12 + sunF * 0.12;
      const fogAtten = Math.max(0.58, 1.0 - fog * 0.30);
      backdrop.material.emissiveIntensity = baseLum * fogAtten + flash * 0.32;
    }

    // 1.5 同心下缘山谷大气雾融合幕
    horizonFogVeil.mat.uniforms.uFogColor.value.copy(tmpFogCol);
    horizonFogVeil.mat.uniforms.uOpacity.value = Math.min(0.62, 0.20 + fog * 0.38);
    horizonFogVeil.mesh.position.x = camX * 0.18;

    // 2. 银月冰华光晕与银河天光呼吸（随弧幕视差同步偏移）
    const parallaxShift = Math.max(-9.3, Math.min(9.3, camX * 0.22));
    const moonVisibility = Math.max(0.18, nightF * 1.0 + duskF * 0.55 + sunF * 0.18) * Math.max(0.35, 1.0 - fog * 0.55);
    const moonBreath = 0.90 + 0.10 * Math.sin(elapsed * 0.85);

    if (moonOuterAura && moonOuterMat) {
      moonOuterAura.position.x = moonBaseX + parallaxShift;
      tmpCol.copy(auraNightCol);
      if (duskF > 0.01) tmpCol.lerp(auraDuskCol, duskF * 0.45);
      if (sunF > 0.01) tmpCol.lerp(auraDawnCol, sunF * 0.4);
      moonOuterMat.color.copy(tmpCol);
      moonOuterMat.opacity = Math.min(0.40, 0.24 * moonVisibility * moonBreath + flash * 0.18);
      const s = 25.5 + 1.8 * moonBreath;
      moonOuterAura.scale.set(s, s, 1);
    }

    if (moonGlint && moonGlintMat) {
      moonGlint.position.x = moonBaseX + parallaxShift;
      moonGlintMat.opacity = Math.min(0.48, 0.32 * moonVisibility * (0.86 + 0.14 * Math.sin(elapsed * 1.65)));
      const gs = 15.5 + 1.2 * Math.sin(elapsed * 1.1);
      moonGlint.scale.set(gs, gs, 1);
    }

    // 3. 山谷轻云雾飘带缓动
    tmpCol.copy(mistNightCol);
    if (duskF > 0.01) tmpCol.lerp(mistDuskCol, duskF * 0.65);
    if (sunF > 0.01) tmpCol.lerp(mistDawnCol, sunF * 0.72);
    const windMult = 0.75 + wind * 1.5;
    for (let i = 0; i < mistRibbons.length; i++) {
      const r = mistRibbons[i];
      const sp = r.spec;
      const driftAmp = sp.nearValley ? 1.8 : 4.5;
      const paraScale = sp.nearValley ? 0.04 : 0.14;
      r.mesh.position.x = sp.x + Math.sin(elapsed * 0.13 * windMult + sp.phase) * driftAmp + camX * paraScale;
      r.mesh.position.y = sp.y + Math.cos(elapsed * 0.21 + sp.phase) * (sp.nearValley ? 0.14 : 0.32);
      r.mat.color.copy(tmpCol);
      if (sp.nearValley) r.mat.color.lerp(auraNightCol, 0.28);
      r.mat.opacity = Math.min(sp.nearValley ? 0.30 : 0.42, sp.baseOp * (0.85 + fog * 1.35 + nightF * 0.15) + flash * 0.08);
    }

    // 4. 极外翼覆雪冷杉微风拂动
    for (let i = 0; i < flankPines.length; i++) {
      flankPines[i].update(elapsed + i * 0.7, e);
    }

    // 5. 高空繁星穹帘与远方星海微粒
    starMat.uniforms.uTime.value = elapsed;
    starMat.uniforms.uOpacity.value = Math.max(0.06, (nightF * 0.48 + duskF * 0.24 + sunF * 0.06) * Math.max(0.28, 1.0 - fog * 0.65));

    farStarMotesLow.update(safeDt, elapsed, e);
    farStarMotesHigh.update(safeDt, elapsed, e);
  }

  function dispose() {
    for (let i = 0; i < hiddenPlaceholders.length; i++) {
      const item = hiddenPlaceholders[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenPlaceholders.length = 0;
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
 * js/world3d/layers/balcony/near.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 公爵府 · 星夜观景露台（balcony）— 近景框景与中景建筑精修层（Near Layer · R2 / R3 / R4 / R7）
 *
 * 契约：
 *   - 严格零外部模块引入，仅导出 enhanceNear(THREE, ctx, built)
 *   - 新增 PointLight = 0（预算全数留予 props.js 精工冰蓝星灯柱）
 *   - 前景框景严格位于 z > walkBounds.maxZ + 0.5（z >= 3.42），中央 x ∈ [-4.9, +4.9] 全净空，
 *     确保 hero / near / props / far 四机位零遮挡且可行走区完全畅通
 *   - 对原场景花钵粗糙多面体低模花团实行可逆隐藏并于 dispose() 100% 复原，原位精换分层冰白月季花丛
 */

function hideChunkyUrnBlobs(THREE, built) {
  const hidden = [];
  if (!built || !built.group || typeof built.group.traverse !== 'function') return hidden;
  try {
    built.group.updateMatrixWorld(true);
  } catch (_) {}

  const wp = new THREE.Vector3();
  built.group.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.visible || !obj.geometry) return;
    if (obj.geometry.type !== 'DodecahedronGeometry') return;
    obj.getWorldPosition(wp);
    // 仅隐藏栏杆 5 座石花盆顶部（z <= -2.65, y ∈ [1.45, 2.05]）与前翼 2 座花盆（|x| >= 13.6, z >= 2.85）的粗糙多面体花团
    const isPierUrnBlob = wp.z <= -2.65 && wp.y >= 1.45 && wp.y <= 2.05;
    const isFrontPotBlob = Math.abs(wp.x) >= 13.6 && wp.z >= 2.85 && wp.y <= 1.15;
    if (isPierUrnBlob || isFrontPotBlob) {
      hidden.push({ obj, prevVisible: obj.visible });
      obj.visible = false;
    }
  });
  return hidden;
}

/** 轻量无缝颗粒石材粗糙度贴图（严格零外部引入；宝瓶石栏 0.65–0.80、精磨地坪饰圈 0.42–0.58，零塑料反光） */
function createNearStoneRoughnessMap(THREE, tracker, minR, maxR, seed, repeatX = 2, repeatY = 2) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const sz = 256;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  let s = (seed >>> 0) || 1;
  const rng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const lo = Math.max(0, Math.min(255, Math.round(minR * 255)));
  const hi = Math.max(lo + 1, Math.min(255, Math.round(maxR * 255)));
  const mid = Math.round((lo + hi) * 0.5);
  ctx.fillStyle = `rgb(${mid},${mid},${mid})`;
  ctx.fillRect(0, 0, sz, sz);

  for (let i = 0; i < 38; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const pr = 14 + rng() * 36;
    const v = Math.round(lo + rng() * (hi - lo));
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const cx = px + ox * sz;
        const cy = py + oy * sz;
        if (cx + pr < 0 || cx - pr > sz || cy + pr < 0 || cy - pr > sz) continue;
        const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, pr);
        g.addColorStop(0, `rgba(${v},${v},${v},0.48)`);
        g.addColorStop(1, `rgba(${v},${v},${v},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (let v = 0; v < 42; v++) {
    let vx = rng() * sz;
    let vy = rng() * sz;
    const rv = Math.round(lo + (0.45 + rng() * 0.55) * (hi - lo));
    ctx.strokeStyle = `rgba(${rv},${rv},${rv},0.32)`;
    ctx.lineWidth = 0.8 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    for (let k = 0; k < 4; k++) {
      vx += (rng() - 0.5) * 44;
      vy += (rng() - 0.5) * 44;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 3800; i++) {
    const gx = rng() * sz;
    const gy = rng() * sz;
    const gw = 1 + rng() * 2.2;
    const gv = Math.round(lo + rng() * (hi - lo));
    ctx.fillStyle = `rgba(${gv},${gv},${gv},0.45)`;
    ctx.fillRect(gx, gy, gw, gw);
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'balcony_near_layer';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -14.5,
    maxX: 14.5,
    minZ: -2.0,
    maxZ: 2.6,
  };
  const fgMinZ = Math.max(3.15, (walkBounds.maxZ || 2.6) + 0.55);

  const hiddenUrnBlobs = hideChunkyUrnBlobs(THREE, built);

  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ashlarBump = worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null;
  const ashlarRough = worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const balustRoughMain = createNearStoneRoughnessMap(THREE, tracker, 0.65, 0.78, 88511, 2, 2);
  const balustRoughPlinth = createNearStoneRoughnessMap(THREE, tracker, 0.68, 0.80, 88523, 2, 2);
  const floorTrimRough = createNearStoneRoughnessMap(THREE, tracker, 0.42, 0.58, 88537, 2, 2);

  // =========================================================================
  // 共享 PBR 微浮雕材质库（全数归 tracker 托管释放；宝瓶石栏 0.65–0.80、地坪石圈 0.42–0.58）
  // =========================================================================
  const mats = {
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f6ff,
      bumpMap: marbleBump,
      bumpScale: 0.028,
      roughnessMap: balustRoughMain || marbleRough,
      roughness: balustRoughMain ? 1.0 : 0.72,
      metalness: 0.03,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe7f6,
      bumpMap: cloneRepeatMap(marbleBump, 2, 2),
      bumpScale: 0.032,
      roughnessMap: balustRoughPlinth || cloneRepeatMap(marbleRough, 2, 2),
      roughness: balustRoughPlinth ? 1.0 : 0.75,
      metalness: 0.03,
    })),
    floorMarbleTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6effa,
      bumpMap: marbleBump,
      bumpScale: 0.016,
      roughnessMap: floorTrimRough || marbleRough,
      roughness: floorTrimRough ? 1.0 : 0.50,
      metalness: 0.04,
    })),
    ashlarTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd6e3f4,
      bumpMap: ashlarBump,
      bumpScale: 0.038,
      roughnessMap: balustRoughPlinth || ashlarRough,
      roughness: balustRoughPlinth ? 1.0 : 0.76,
      metalness: 0.03,
    })),
    ashlarDentil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3edf9,
      bumpMap: cloneRepeatMap(ashlarBump, 2, 1),
      bumpScale: 0.034,
      roughnessMap: balustRoughMain || cloneRepeatMap(ashlarRough, 2, 1),
      roughness: balustRoughMain ? 1.0 : 0.74,
      metalness: 0.03,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4a6288,
      emissive: new THREE.Color(0x1e3354),
      emissiveIntensity: 0.30,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.40,
      metalness: 0.42,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0d58c,
      emissive: new THREE.Color(0x7c5b1e),
      emissiveIntensity: 0.34,
      roughness: 0.28,
      metalness: 0.54,
    })),
    brightGoldFringe: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4dc96,
      emissive: new THREE.Color(0x886420),
      emissiveIntensity: 0.44,
      roughness: 0.32,
      metalness: 0.46,
    })),
    iceCrystalCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4fbff,
      emissive: new THREE.Color(0x93d5ff),
      emissiveIntensity: 0.96,
      roughness: 0.08,
      metalness: 0.06,
    })),
    iceCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xbde6ff,
      emissive: new THREE.Color(0x3b82f6),
      emissiveIntensity: 0.28,
      roughness: 0.04,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 1.0,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })),
    vineStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4d6b58,
      emissive: new THREE.Color(0x243c30),
      emissiveIntensity: 0.20,
      roughness: 0.88,
      metalness: 0.01,
      envMapIntensity: 0.35,
    })),
    vineShoot: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5a8c76,
      emissive: new THREE.Color(0x284b3e),
      emissiveIntensity: 0.20,
      roughness: 0.86,
      metalness: 0.01,
      envMapIntensity: 0.35,
    })),
    vineLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b7a6a,
      emissive: new THREE.Color(0x1f4f46),
      emissiveIntensity: 0.28,
      roughness: 0.44,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    vineLeafSage: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5b9b8d,
      emissive: new THREE.Color(0x2d5f5b),
      emissiveIntensity: 0.30,
      roughness: 0.46,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    vineLeafSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8ac4bb,
      emissive: new THREE.Color(0x41747a),
      emissiveIntensity: 0.34,
      roughness: 0.38,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })),
    whiteRose: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7faff,
      emissive: new THREE.Color(0xcce0fa),
      emissiveIntensity: 0.30,
      roughness: 0.50,
      metalness: 0.0,
      sheen: 0.42,
      sheenColor: new THREE.Color(0xeef6ff),
      side: THREE.DoubleSide,
    })),
    frostBlueRose: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff0ff,
      emissive: new THREE.Color(0x7cb6f5),
      emissiveIntensity: 0.32,
      roughness: 0.48,
      metalness: 0.0,
      sheen: 0.44,
      sheenColor: new THREE.Color(0xbae6fd),
      side: THREE.DoubleSide,
    })),
    innerCupRose: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xb8d4f6,
      emissive: new THREE.Color(0x4b82cc),
      emissiveIntensity: 0.22,
      roughness: 0.56,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })),
    starBudGlow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbeed0,
      emissive: new THREE.Color(0xe6c372),
      emissiveIntensity: 0.78,
      roughness: 0.28,
    })),
    goldStamenGlow: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffe9b5,
      emissive: new THREE.Color(0xf0bc54),
      emissiveIntensity: 0.85,
      roughness: 0.26,
    })),
    silkGoldTassel: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xebd08c,
      emissive: new THREE.Color(0x7c5a1e),
      emissiveIntensity: 0.34,
      roughness: 0.62,
      metalness: 0.16,
      sheen: 0.55,
      sheenColor: new THREE.Color(0xfef0c7),
    })),
  };

  // 为前景月光玫瑰花瓣与三裂常春藤叶片补齐安全程序化叶脉/丝绒纹理（零外部依赖，无 canvas 环境自动退化）
  if (typeof document !== 'undefined' && document.createElement) {
    try {
      const lCol = document.createElement('canvas');
      lCol.width = 128; lCol.height = 128;
      const lCtx = lCol.getContext('2d');
      const lBmp = document.createElement('canvas');
      lBmp.width = 128; lBmp.height = 128;
      const bCtx = lBmp.getContext('2d');
      if (lCtx && bCtx) {
        const lg = lCtx.createLinearGradient(0, 128, 0, 0);
        lg.addColorStop(0.0, '#6a827c');
        lg.addColorStop(0.42, '#9eb8b0');
        lg.addColorStop(0.84, '#c4dbd5');
        lg.addColorStop(1.0, '#dff0ec');
        lCtx.fillStyle = lg;
        lCtx.fillRect(0, 0, 128, 128);
        bCtx.fillStyle = '#686868';
        bCtx.fillRect(0, 0, 128, 128);
        lCtx.strokeStyle = 'rgba(226, 244, 240, 0.40)';
        lCtx.lineWidth = 2.2;
        lCtx.beginPath(); lCtx.moveTo(64, 126); lCtx.lineTo(64, 8); lCtx.stroke();
        bCtx.strokeStyle = '#eaeaea';
        bCtx.lineWidth = 3.0;
        bCtx.beginPath(); bCtx.moveTo(64, 126); bCtx.lineTo(64, 10); bCtx.stroke();
        for (let i = 1; i <= 5; i++) {
          const t = i / 6;
          const y0 = 114 - t * 90;
          const span = 54 * Math.sin(t * Math.PI * 0.88 + 0.18);
          [-1, 1].forEach((side) => {
            lCtx.strokeStyle = 'rgba(218, 240, 236, 0.28)';
            lCtx.lineWidth = 1.25;
            lCtx.beginPath(); lCtx.moveTo(64, y0); lCtx.quadraticCurveTo(64 + side * span * 0.55, y0 - span * 0.16, 64 + side * span, y0 - span * 0.60); lCtx.stroke();
            bCtx.strokeStyle = '#c4c4c4';
            bCtx.lineWidth = 1.7;
            bCtx.beginPath(); bCtx.moveTo(64, y0); bCtx.quadraticCurveTo(64 + side * span * 0.55, y0 - span * 0.16, 64 + side * span, y0 - span * 0.60); bCtx.stroke();
          });
        }
        const leafMap = tracker.tex(new THREE.CanvasTexture(lCol));
        if ('SRGBColorSpace' in THREE) leafMap.colorSpace = THREE.SRGBColorSpace;
        const leafBump = tracker.tex(new THREE.CanvasTexture(lBmp));
        [mats.vineLeaf, mats.vineLeafSage, mats.vineLeafSilver].forEach((m) => {
          m.map = leafMap;
          m.bumpMap = leafBump;
          m.bumpScale = 0.011;
          m.needsUpdate = true;
        });
      }

      const pCol = document.createElement('canvas');
      pCol.width = 128; pCol.height = 128;
      const pCtx = pCol.getContext('2d');
      if (pCtx) {
        const pg = pCtx.createLinearGradient(0, 128, 0, 0);
        pg.addColorStop(0.0, '#9db3cf');
        pg.addColorStop(0.24, '#cad8eb');
        pg.addColorStop(0.60, '#ebf2fa');
        pg.addColorStop(1.0, '#ffffff');
        pCtx.fillStyle = pg;
        pCtx.fillRect(0, 0, 128, 128);
        const petalMap = tracker.tex(new THREE.CanvasTexture(pCol));
        if ('SRGBColorSpace' in THREE) petalMap.colorSpace = THREE.SRGBColorSpace;
        [mats.whiteRose, mats.frostBlueRose, mats.innerCupRose].forEach((m) => {
          m.map = petalMap;
          m.needsUpdate = true;
        });
      }
    } catch (_) {}
  }

  const swayingFabrics = [];
  const foliageClusters = [];
  const wetPuddles = [];
  const starCrystalFinials = [];
  const fgHangingTendrils = [];
  const leafTierMats = [mats.vineLeaf, mats.vineLeafSage, mats.vineLeafSilver];

  function addContactShadow(x, z, w, d, opacity = 0.40, { shape = 'oval', y = 0.009, rotY = 0, color = 0x0e1729 } = {}) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // 植物学级三维微卷月光玫瑰花瓣、五裂花萼、三裂常春藤叶与微锯齿月季叶（与 balcony.js 统一高精语言）
  function buildNearCurvedPetalGeo(maxHalfW, height, cupDepth, curlOut, segU = 5, segV = 5) {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      const baseTap = Math.pow(Math.sin(Math.min(1, v * 1.06) * Math.PI * 0.86), 0.72);
      const topNotch = v > 0.82 ? 1.0 - Math.pow((v - 0.82) / 0.18, 2.0) * 0.42 : 1.0;
      const halfW = maxHalfW * (0.12 + 0.88 * baseTap) * topNotch;
      const curlT = Math.max(0, (v - 0.52) / 0.48);
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const us = u * 2 - 1;
        const px = us * halfW;
        const py = v * height;
        const cup = -cupDepth * (1.0 - us * us) * Math.sin(v * Math.PI);
        const curl = curlOut * Math.pow(curlT, 1.8) * (0.62 + 0.38 * us * us);
        positions.push(px, py, cup + curl);
        uvs.push(u, v);
      }
    }
    const row = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * row + iu;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  // 与 balcony.js 对齐的英雄可读比例（花瓣 ~2.3x、常春藤三裂叶 ~1.85x、花蕊 ~2.4x）
  const nearOuterPetalGeo = buildNearCurvedPetalGeo(0.050, 0.094, 0.019, 0.026, 5, 5);
  const nearInnerPetalGeo = buildNearCurvedPetalGeo(0.036, 0.068, 0.023, 0.010, 4, 4);

  const nearCalyxGeo = (() => {
    const pos = [];
    const idx = [];
    let vBase = 0;
    const cs = 2.3;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const tx = -sa;
      const tz = ca;
      const pts = [
        [(ca * 0.003 + tx * 0.0042) * cs, -0.005 * cs, (sa * 0.003 + tz * 0.0042) * cs],
        [(ca * 0.003 - tx * 0.0042) * cs, -0.005 * cs, (sa * 0.003 - tz * 0.0042) * cs],
        [(ca * 0.014 + tx * 0.0035) * cs, -0.001 * cs, (sa * 0.014 + tz * 0.0035) * cs],
        [(ca * 0.014 - tx * 0.0035) * cs, -0.001 * cs, (sa * 0.014 - tz * 0.0035) * cs],
        [ca * 0.024 * cs, -0.007 * cs, sa * 0.024 * cs],
      ];
      for (let i = 0; i < pts.length; i++) pos.push(pts[i][0], pts[i][1], pts[i][2]);
      idx.push(vBase, vBase + 1, vBase + 3, vBase, vBase + 3, vBase + 2, vBase + 2, vBase + 3, vBase + 4);
      vBase += 5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  })();

  const ivyLeafShape = new THREE.Shape();
  ivyLeafShape.moveTo(0, 0.008);
  ivyLeafShape.quadraticCurveTo(0.018, -0.005, 0.036, 0.012);
  ivyLeafShape.quadraticCurveTo(0.050, 0.028, 0.046, 0.048);
  ivyLeafShape.quadraticCurveTo(0.032, 0.046, 0.024, 0.056);
  ivyLeafShape.quadraticCurveTo(0.022, 0.082, 0, 0.110);
  ivyLeafShape.quadraticCurveTo(-0.022, 0.082, -0.024, 0.056);
  ivyLeafShape.quadraticCurveTo(-0.032, 0.046, -0.046, 0.048);
  ivyLeafShape.quadraticCurveTo(-0.050, 0.028, -0.036, 0.012);
  ivyLeafShape.quadraticCurveTo(-0.018, -0.005, 0, 0.008);
  const sculptedLeafGeo = tracker.geo(new THREE.ShapeGeometry(ivyLeafShape, 4));
  {
    const lp = sculptedLeafGeo.attributes.position;
    const luv = sculptedLeafGeo.attributes.uv;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const ly = lp.getY(i);
      const vn = THREE.MathUtils.clamp((ly + 0.005) / 0.115, 0, 1);
      const un = THREE.MathUtils.clamp((lx + 0.050) / 0.100, 0, 1);
      if (luv) luv.setXY(i, un, vn);
      lp.setZ(i, Math.sin(vn * Math.PI) * 0.014 - vn * vn * 0.012 - Math.abs(lx) * 0.24);
    }
    lp.needsUpdate = true;
    if (luv) luv.needsUpdate = true;
    sculptedLeafGeo.scale(1.85, 1.85, 1.85);
    sculptedLeafGeo.computeVertexNormals();
  }
  const stamenCoreGeo = tracker.geo(new THREE.OctahedronGeometry(0.0185, 0));
  const nearUpAxis = new THREE.Vector3(0, 1, 0);
  const _nearFaceTmp = new THREE.Vector3();
  const _nearSpinQ = new THREE.Quaternion();

  function buildNearTaperedVineGeo(curve, tubularSegs, rStart, rEnd, radialSegs = 6) {
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    const positions = [];
    const normals = [];
    const indices = [];
    const P = new THREE.Vector3();
    const N = new THREE.Vector3();
    const B = new THREE.Vector3();
    const vert = new THREE.Vector3();
    const norm = new THREE.Vector3();
    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      curve.getPointAt(t, P);
      N.copy(frames.normals[i]);
      B.copy(frames.binormals[i]);
      const r = rStart + (rEnd - rStart) * Math.pow(t, 0.85);
      for (let j = 0; j <= radialSegs; j++) {
        const v = (j / radialSegs) * Math.PI * 2;
        const sinV = Math.sin(v);
        const cosV = -Math.cos(v);
        norm.set(
          cosV * N.x + sinV * B.x,
          cosV * N.y + sinV * B.y,
          cosV * N.z + sinV * B.z
        ).normalize();
        vert.copy(P).addScaledVector(norm, r);
        positions.push(vert.x, vert.y, vert.z);
        normals.push(norm.x, norm.y, norm.z);
      }
    }
    const stride = radialSegs + 1;
    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setIndex(indices);
    return tracker.geo(geo);
  }

  function addNearSingleRose(parent, x, y, z, scale = 0.80, isBlue = false, isBud = false, faceVec = null, spinAngle = 0) {
    const bloom = new THREE.Group();
    bloom.position.set(x, y, z);
    if (faceVec && faceVec.lengthSq() > 1e-6) {
      _nearFaceTmp.copy(faceVec).normalize();
      bloom.quaternion.setFromUnitVectors(nearUpAxis, _nearFaceTmp);
      _nearSpinQ.setFromAxisAngle(nearUpAxis, spinAngle);
      bloom.quaternion.multiply(_nearSpinQ);
    } else {
      bloom.rotation.set(Math.sin(spinAngle) * 0.28, spinAngle, -Math.cos(spinAngle) * 0.28);
    }
    bloom.scale.setScalar(scale);

    bloom.add(new THREE.Mesh(nearCalyxGeo, mats.vineLeaf));
    if (isBud) {
      for (let p = 0; p < 3; p++) {
        const pa = (p / 3) * Math.PI * 2 + 0.35;
        const pet = new THREE.Mesh(nearInnerPetalGeo, p === 0 ? mats.innerCupRose : (isBlue ? mats.frostBlueRose : mats.whiteRose));
        pet.rotation.y = pa;
        pet.rotation.x = 0.18 + p * 0.03;
        pet.scale.set(0.78, 0.96, 0.78);
        pet.position.set(Math.sin(pa) * 0.005, 0.007, Math.cos(pa) * 0.005);
        bloom.add(pet);
      }
    } else {
      const outerCnt = (Math.round(spinAngle * 3) & 1) === 0 ? 6 : 5;
      for (let p = 0; p < outerCnt; p++) {
        const pa = (p / outerCnt) * Math.PI * 2;
        const pet = new THREE.Mesh(nearOuterPetalGeo, isBlue ? mats.frostBlueRose : mats.whiteRose);
        pet.rotation.y = pa;
        pet.rotation.x = 1.02 + (p % 2) * 0.10;
        pet.position.set(Math.sin(pa) * 0.012, 0.005, Math.cos(pa) * 0.012);
        bloom.add(pet);
      }
      for (let p = 0; p < 4; p++) {
        const pa = (p / 4) * Math.PI * 2 + 0.45;
        const pet = new THREE.Mesh(nearInnerPetalGeo, isBlue ? mats.innerCupRose : mats.frostBlueRose);
        pet.rotation.y = pa;
        pet.rotation.x = 0.34 + (p % 2) * 0.08;
        pet.position.set(Math.sin(pa) * 0.007, 0.012, Math.cos(pa) * 0.007);
        bloom.add(pet);
      }
      const core = new THREE.Mesh(stamenCoreGeo, isBlue ? mats.starBudGlow : mats.goldStamenGlow);
      core.scale.set(1.08, 0.80, 1.08);
      core.position.y = 0.020;
      bloom.add(core);
    }
    parent.add(bloom);
    return bloom;
  }

  function addSculptedMoonRoses(parent, cx, cy, cz, count = 6, spread = 0.20, seed = 1, faceVec = null, scaleMult = 0.84) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + seed * 0.41;
      const r = spread * (0.36 + ((i * 37 + seed * 13) % 10) * 0.062);
      const rx = cx + Math.cos(a) * r;
      const rz = cz + Math.sin(a) * r;
      const ry = cy + (i % 3) * 0.042;
      const isBlue = i % 3 === 1;
      const isBud = count >= 3 && i % 3 === 2;
      const sc = (0.68 + (i % 3) * 0.13) * scaleMult;
      addNearSingleRose(parent, rx, ry, rz, sc, isBlue, isBud, faceVec, a);

      const lf = new THREE.Mesh(sculptedLeafGeo, leafTierMats[(i + seed) % 3]);
      lf.position.set(rx + Math.cos(a) * 0.038, ry - 0.016, rz + Math.sin(a) * 0.038);
      lf.rotation.set(0.92 + (i % 2) * 0.22, -a + Math.PI * 0.5, (i % 2 === 0 ? 1 : -1) * 0.24);
      lf.scale.setScalar((0.72 + (i % 3) * 0.14) * scaleMult);
      parent.add(lf);
    }
  }

  // 精雕鎏金四爪莲花托座 + 多层六棱切面冰晶柱簇构建器（彻底取代裸八面体水晶！）
  const lotusBowlGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.105, 0.024),
    new THREE.Vector2(0.068, 0.048),
    new THREE.Vector2(0.135, 0.095),
    new THREE.Vector2(0.148, 0.115),
    new THREE.Vector2(0.118, 0.118),
  ], 20));
  const lotusClawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.095, 0.085, 0),
    new THREE.Vector3(0.152, 0.165, 0),
    new THREE.Vector3(0.132, 0.255, 0),
    new THREE.Vector3(0.092, 0.295, 0),
  ]);
  const lotusClawGeo = tracker.geo(new THREE.TubeGeometry(lotusClawCurve, 12, 0.013, 6, false));
  const crystalMainShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.070, 0.25, 6));
  const crystalMainTipGeo = tracker.geo(new THREE.ConeGeometry(0.056, 0.115, 6));
  const crystalShardShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.042, 0.155, 6));
  const crystalShardTipGeo = tracker.geo(new THREE.ConeGeometry(0.032, 0.072, 6));

  function buildLotusCrystalCluster(scale = 1.0) {
    const cg = new THREE.Group();
    cg.scale.setScalar(scale);

    // 鎏金莲花碗座与 4 枚上抱莲瓣鎏金爪
    const bowl = new THREE.Mesh(lotusBowlGeo, mats.champagneGold);
    cg.add(bowl);
    for (let k = 0; k < 4; k++) {
      const claw = new THREE.Mesh(lotusClawGeo, mats.champagneGold);
      claw.rotation.y = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      cg.add(claw);
    }

    // 双层切面折射冰晶柱簇（内芯亮核 + 半透冰蓝外壳 opacity: 0.62，1 根主六棱柱 + 5 根斜生副晶柱）
    const cluster = new THREE.Group();
    cluster.position.y = 0.095;
    const mainCoreShaft = new THREE.Mesh(crystalMainShaftGeo, mats.iceCrystalCore);
    mainCoreShaft.position.y = 0.118;
    mainCoreShaft.scale.set(0.54, 0.86, 0.54);
    mainCoreShaft.renderOrder = 1;
    const mainCoreTip = new THREE.Mesh(crystalMainTipGeo, mats.iceCrystalCore);
    mainCoreTip.position.y = 0.222 + 0.046;
    mainCoreTip.scale.set(0.54, 0.82, 0.54);
    mainCoreTip.renderOrder = 1;

    const mainShaft = new THREE.Mesh(crystalMainShaftGeo, mats.iceCrystal);
    mainShaft.position.y = 0.125;
    mainShaft.renderOrder = 2;
    const mainTip = new THREE.Mesh(crystalMainTipGeo, mats.iceCrystal);
    mainTip.position.y = 0.25 + 0.0575;
    mainTip.renderOrder = 2;
    cluster.add(mainCoreShaft, mainCoreTip, mainShaft, mainTip);

    const shardConfigs = [
      { a: 0.2,  tilt: 0.34, sc: 1.00, r: 0.068 },
      { a: 1.45, tilt: 0.42, sc: 0.86, r: 0.072 },
      { a: 2.75, tilt: 0.30, sc: 0.94, r: 0.065 },
      { a: 4.00, tilt: 0.46, sc: 0.80, r: 0.074 },
      { a: 5.25, tilt: 0.36, sc: 0.90, r: 0.068 },
    ];
    for (let i = 0; i < shardConfigs.length; i++) {
      const scf = shardConfigs[i];
      const sh = new THREE.Group();
      sh.position.set(Math.cos(scf.a) * scf.r, 0.02, Math.sin(scf.a) * scf.r);
      sh.rotation.y = -scf.a;
      sh.rotation.z = -scf.tilt;
      sh.scale.setScalar(scf.sc);

      const sCoreShaft = new THREE.Mesh(crystalShardShaftGeo, mats.iceCrystalCore);
      sCoreShaft.position.y = 0.072;
      sCoreShaft.scale.set(0.50, 0.84, 0.50);
      sCoreShaft.renderOrder = 1;
      const sCoreTip = new THREE.Mesh(crystalShardTipGeo, mats.iceCrystalCore);
      sCoreTip.position.y = 0.136 + 0.028;
      sCoreTip.scale.set(0.50, 0.80, 0.50);
      sCoreTip.renderOrder = 1;

      const sShaft = new THREE.Mesh(crystalShardShaftGeo, mats.iceCrystal);
      sShaft.position.y = 0.0775;
      sShaft.renderOrder = 2;
      const sTip = new THREE.Mesh(crystalShardTipGeo, mats.iceCrystal);
      sTip.position.y = 0.155 + 0.036;
      sTip.renderOrder = 2;
      sh.add(sCoreShaft, sCoreTip, sShaft, sTip);
      cluster.add(sh);
    }

    cg.add(cluster);
    return { group: cg, cluster };
  }

  // =========================================================================
  // R2. 前景电影级框景（严格位于 z > walkBounds.maxZ + 0.5，中央 x ∈ [-4.9, +4.9] 全净空）
  //     左右哥特拱角石柱 + 冰雕雪瓷栏柱墩 + 垂落夜光星藤花蔓 + 晚风冰丝银纱帷幔
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'balcony_near_foreground_frame';
  group.add(fgGroup);

  // 2.1 左右前景哥特拱角石柱（外扩至 x = ±9.4, z = 4.05，内柱中心落于 x = ±6.52, z = 3.585；关闭投射阴影消除 1024px 锯齿黑影）
  const fgArchZ = Math.max(fgMinZ + 0.90, 4.05);
  const fgArchAngle = 0.16;
  const fgArchCos = Math.cos(fgArchAngle);
  const fgArchSin = Math.sin(fgArchAngle);
  const fgArchSpecs = [
    { side: -1, x: -9.4, z: fgArchZ, ry: fgArchAngle },
    { side: 1,  x: 9.4,  z: fgArchZ, ry: -fgArchAngle },
  ];
  for (let i = 0; i < fgArchSpecs.length; i++) {
    const sp = fgArchSpecs[i];
    const arch = H.createExtrudedGothicArch(tracker, {
      width: 5.4,
      height: 8.4,
      frameWidth: 0.44,
      depth: 0.52,
      springRatio: 0.62,
      color: 0xeef5ff,
      accentColor: 0xf0d58c,
      tracery: false,
      stainedGlass: false,
      pillarBases: false,
      withShadow: false,
    });
    // 关闭前景拱门阴影图投射彻底消灭锯齿大弯刀黑影，石面同步 0.65–0.80 颗粒粗糙度，并提亮香槟金嵌饰防夜色发黑
    arch.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = false;
      if (obj.material && obj.material.metalness > 0.65) {
        obj.material.color.setHex(0xf0d58c);
        obj.material.emissive = new THREE.Color(0x7c5b1e);
        obj.material.emissiveIntensity = 0.34;
        obj.material.metalness = 0.54;
        obj.material.roughness = 0.28;
      } else if (obj.material && (obj.material.metalness || 0) <= 0.22) {
        if (balustRoughMain) {
          obj.material.roughnessMap = balustRoughMain;
          obj.material.roughness = 1.0;
        } else {
          obj.material.roughness = 0.72;
        }
        obj.material.metalness = 0.03;
      }
    });
    arch.position.set(sp.x, 0, sp.z);
    arch.rotation.y = sp.ry;
    fgGroup.add(arch);

    // 为外扩后的哥特内/外柱脚补充柔和接触阴影贴片
    const innerWorldX = sp.side * (9.4 - 2.92 * fgArchCos);
    const innerWorldZ = fgArchZ - 2.92 * fgArchSin;
    addContactShadow(innerWorldX, innerWorldZ, 1.24, 1.24, 0.36, { shape: 'oval' });
  }

  // 2.2 左右前景高段数雕刻雪瓷石墩 + 鎏金四爪莲花双层冰晶簇 + 宝瓶石栏/巴洛克鎏金卷草栏板
  const fgPierProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.20, 0.12),
    new THREE.Vector2(0.175, 0.22),
    new THREE.Vector2(0.165, 0.68),
    new THREE.Vector2(0.195, 0.78),
    new THREE.Vector2(0.235, 0.86),
    new THREE.Vector2(0.220, 0.90),
    new THREE.Vector2(0.002, 0.90),
  ];
  const fgPierGeo = tracker.geo(new THREE.LatheGeometry(fgPierProfile, 24));
  const fgPlinthBaseGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.14, 0.58));
  const fgCapBoxGeo = tracker.geo(new THREE.BoxGeometry(0.56, 0.09, 0.56));
  const fgGoldCollarGeo = tracker.geo(new THREE.TorusGeometry(0.205, 0.016, 8, 24));
  fgGoldCollarGeo.rotateX(Math.PI * 0.5);

  const fgPierXs = [-13.6, -10.6, -5.85, 5.85, 10.6, 13.6];
  const fgRailZ = Math.max(fgMinZ + 0.97, 4.12);
  for (let i = 0; i < fgPierXs.length; i++) {
    const px = fgPierXs[i];
    const plinth = new THREE.Mesh(fgPlinthBaseGeo, mats.marblePlinth);
    plinth.position.set(px, 0.07, fgRailZ);
    const pier = new THREE.Mesh(fgPierGeo, mats.marbleRelief);
    pier.position.set(px, 0.10, fgRailZ);
    pier.castShadow = false;
    const capBox = new THREE.Mesh(fgCapBoxGeo, mats.marbleRelief);
    capBox.position.set(px, 1.02, fgRailZ);
    const collarLow = new THREE.Mesh(fgGoldCollarGeo, mats.champagneGold);
    collarLow.position.set(px, 0.24, fgRailZ);
    const collarHigh = new THREE.Mesh(fgGoldCollarGeo, mats.champagneGold);
    collarHigh.position.set(px, 0.93, fgRailZ);

    // 鎏金四爪莲花托座 + 双层折射切面冰晶柱簇
    const crystalUnit = buildLotusCrystalCluster(1.0);
    crystalUnit.group.position.set(px, 1.065, fgRailZ);
    starCrystalFinials.push({ mesh: crystalUnit.cluster, phase: i * 0.85, baseY: 0.095 });

    fgGroup.add(plinth, pier, capBox, collarLow, collarHigh, crystalUnit.group);
    addContactShadow(px, fgRailZ, 0.82, 0.82, 0.40, { shape: 'oval' });
  }

  // 外翼雪瓷雕花宝瓶石栏 + 巴洛克鎏金卷草花饰（彻底废除 Φ 圆圈+竖棍线框！）
  const fgBalusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.088, 0.05),
    new THREE.Vector2(0.068, 0.09),
    new THREE.Vector2(0.048, 0.15),
    new THREE.Vector2(0.088, 0.30),
    new THREE.Vector2(0.092, 0.38),
    new THREE.Vector2(0.062, 0.50),
    new THREE.Vector2(0.046, 0.58),
    new THREE.Vector2(0.072, 0.67),
    new THREE.Vector2(0.086, 0.74),
  ], 18));
  const baroqueScrollCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.22, 0),
    new THREE.Vector3(-0.24, 0.54, 0),
    new THREE.Vector3(-0.08, 0.62, 0),
    new THREE.Vector3(-0.02, 0.48, 0),
    new THREE.Vector3(-0.14, 0.34, 0),
  ]);
  const baroqueScrollGeoL = tracker.geo(new THREE.TubeGeometry(baroqueScrollCurveL, 18, 0.017, 8, false));
  const baroqueScrollCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.34, 0.22, 0),
    new THREE.Vector3(0.24, 0.54, 0),
    new THREE.Vector3(0.08, 0.62, 0),
    new THREE.Vector3(0.02, 0.48, 0),
    new THREE.Vector3(0.14, 0.34, 0),
  ]);
  const baroqueScrollGeoR = tracker.geo(new THREE.TubeGeometry(baroqueScrollCurveR, 18, 0.017, 8, false));
  const baroqueCrestGeo = tracker.geo(new THREE.OctahedronGeometry(0.058, 0));

  const fgRailSpans = [
    { x0: -13.6, x1: -10.6 },
    { x0: -10.6, x1: -5.85 },
    { x0: 5.85,  x1: 10.6 },
    { x0: 10.6,  x1: 13.6 },
  ];
  for (let i = 0; i < fgRailSpans.length; i++) {
    const sp = fgRailSpans[i];
    const len = sp.x1 - sp.x0 - 0.36;
    const midX = (sp.x0 + sp.x1) * 0.5;
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.11, 0.28)), mats.marbleRelief);
    topRail.position.set(midX, 0.90, fgRailZ);
    const botPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.14, 0.26)), mats.marblePlinth);
    botPlinth.position.set(midX, 0.07, fgRailZ);
    const goldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.028, 0.18)), mats.champagneGold);
    goldFillet.position.set(midX, 0.97, fgRailZ);
    fgGroup.add(topRail, botPlinth, goldFillet);

    // 栏板中央嵌入巴洛克鎏金双卷草花饰，两侧排布高段数雪瓷宝瓶石柱
    const scrollG = new THREE.Group();
    scrollG.position.set(midX, 0.09, fgRailZ);
    const sL = new THREE.Mesh(baroqueScrollGeoL, mats.champagneGold);
    const sR = new THREE.Mesh(baroqueScrollGeoR, mats.champagneGold);
    const sCrest = new THREE.Mesh(baroqueCrestGeo, mats.champagneGold);
    sCrest.scale.set(0.95, 1.35, 0.45);
    sCrest.position.set(0, 0.44, 0);
    scrollG.add(sL, sR, sCrest);
    fgGroup.add(scrollG);

    const innerStart = sp.x0 + 0.44;
    const innerEnd = sp.x1 - 0.44;
    const step = 0.38;
    for (let bx = innerStart; bx <= innerEnd + 0.01; bx += step) {
      if (Math.abs(bx - midX) < 0.40) continue;
      const bal = new THREE.Mesh(fgBalusterGeo, mats.marbleRelief);
      bal.position.set(bx, 0.14, fgRailZ);
      fgGroup.add(bal);
    }
  }

  // 精确映射前景哥特拱（width=5.4, height=8.4, frameWidth=0.44, depth=0.52, springRatio=0.62）内拱腹二次贝塞尔曲面到世界坐标
  const FG_INNER_HALF_W = 2.70;
  const FG_SPRING_Y = 8.4 * 0.62; // 5.208
  const FG_INNER_APEX_Y = 8.4 - 0.44 * 1.15; // 7.894
  const FG_INNER_RISE = FG_INNER_APEX_Y - FG_SPRING_Y; // 2.686
  function sampleFgArchIntrados(side, t, zLocal = 0.22, inOff = 0.015) {
    const archCenterX = side * 9.4;
    const ry = -side * fgArchAngle;
    const cosR = Math.cos(ry);
    const sinR = Math.sin(ry);
    const omt = 1 - t;
    const lx = -side * FG_INNER_HALF_W * (1 - t * t) + side * inOff;
    const ly = omt * omt * FG_SPRING_Y + 2 * omt * t * (FG_SPRING_Y + FG_INNER_RISE * 0.62) + t * t * FG_INNER_APEX_Y - inOff;
    const wx = archCenterX + lx * cosR + zLocal * sinR;
    const wz = fgArchZ - lx * sinR + zLocal * cosR;
    return new THREE.Vector3(wx, ly, wz);
  }

  // 2.3 前景左右攀柱深褐绿木质星藤 + 渐细副蔓 + 轻柔垂须与精致月光玫瑰（起于地面 y=0.0 零浮空，拱肩藤严贴哥特拱腹零脱缝！）
  [-1, 1].forEach((side, sIdx) => {
    const archCenterX = side * 9.4;
    const ry = -side * fgArchAngle;
    const cosR = Math.cos(ry);
    const sinR = Math.sin(ry);
    const innerLocalX = -side * 2.92;
    const stemPts = [];
    const shootPts = [];
    for (let k = 0; k <= 18; k++) {
      const t = k / 18;
      // 由柱础地坪 y=0.0 扎地起步，沿内柱朝露台一侧（localZ = -0.342）柔缓 S 弯攀升至拱脚 y=5.24，严守柱壁零浮空零穿帷幔
      const lx = innerLocalX + Math.sin(t * Math.PI * 2.5 + sIdx) * 0.16 + side * t * 0.14;
      const lz = -0.342 + Math.cos(t * Math.PI * 2.5) * 0.012;
      const wx = archCenterX + lx * cosR + lz * sinR;
      const wz = fgArchZ - lx * sinR + lz * cosR;
      stemPts.push(new THREE.Vector3(wx, t * 5.24, wz));
      if (k <= 15) {
        const slx = lx + Math.cos(t * Math.PI * 4.2 + sIdx) * 0.055;
        const slz = lz - 0.014;
        shootPts.push(new THREE.Vector3(
          archCenterX + slx * cosR + slz * sinR,
          0.02 + t * 5.06,
          fgArchZ - slx * sinR + slz * cosR
        ));
      }
    }
    const vineCurve = new THREE.CatmullRomCurve3(stemPts);
    fgGroup.add(new THREE.Mesh(buildNearTaperedVineGeo(vineCurve, 34, 0.026, 0.013, 7), mats.vineStem));
    const shootCurve = new THREE.CatmullRomCurve3(shootPts);
    fgGroup.add(new THREE.Mesh(buildNearTaperedVineGeo(shootCurve, 26, 0.014, 0.007, 5), mats.vineShoot));

    const inwardFace = new THREE.Vector3(-side * 0.35, 0.18, -0.92);
    const fgNodeKs = [3, 6, 10, 14];
    for (let ni = 0; ni < fgNodeKs.length; ni++) {
      const k = fgNodeKs[ni];
      const p = stemPts[k];
      addSculptedMoonRoses(fgGroup, p.x, p.y, p.z - 0.036, ni % 2 === 0 ? 3 : 2, 0.16, k + sIdx * 9, inwardFace, 0.76);
    }

    // 前景柱侧两缕柔润垂落的常春藤垂枝（含三裂带脉尖叶，微风中自然轻摆）
    [8, 13].forEach((dk, di) => {
      const dp = stemPts[dk];
      const tPivot = new THREE.Group();
      tPivot.position.set(dp.x, dp.y, dp.z - 0.025);
      fgGroup.add(tPivot);
      const dropLen = 0.48 - di * 0.08;
      const tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-side * 0.05, -dropLen * 0.45, -0.04),
        new THREE.Vector3(-side * 0.09, -dropLen, -0.02),
      ]);
      tPivot.add(new THREE.Mesh(buildNearTaperedVineGeo(tCurve, 12, 0.011, 0.005, 5), mats.vineShoot));
      [0.30, 0.62, 0.88].forEach((lt, li) => {
        const lp = tCurve.getPointAt(lt);
        const lf = new THREE.Mesh(sculptedLeafGeo, leafTierMats[(li + di) % 3]);
        lf.position.copy(lp);
        lf.rotation.set(1.25, side * 0.5 + (li % 2 === 0 ? 0.5 : -0.5), (li % 2 === 0 ? 1 : -1) * 0.35);
        lf.scale.setScalar(0.62 - lt * 0.20);
        tPivot.add(lf);
      });
      fgHangingTendrils.push({ pivot: tPivot, phase: sIdx * 2.7 + di * 1.9, amp: 0.048 });
    });

    // 上角前景哥特拱肩立体 3D 常春藤藤蔓与弯瓣月光玫瑰垂枝（严格沿哥特内拱腹贝塞尔曲线 sampleFgArchIntrados 贴合，0cm 悬空、距蓝帷幔 >= 0.40m 零穿布！）
    const spandrelMainCurve = new THREE.CatmullRomCurve3([
      sampleFgArchIntrados(side, 0.06, 0.22, 0.012),
      sampleFgArchIntrados(side, 0.34, 0.23, 0.012),
      sampleFgArchIntrados(side, 0.64, 0.23, 0.012),
      sampleFgArchIntrados(side, 0.94, 0.22, 0.012),
    ]);
    fgGroup.add(new THREE.Mesh(buildNearTaperedVineGeo(spandrelMainCurve, 30, 0.026, 0.012, 7), mats.vineStem));

    const spandrelShootCurve = new THREE.CatmullRomCurve3([
      sampleFgArchIntrados(side, 0.10, 0.25, 0.018),
      sampleFgArchIntrados(side, 0.48, 0.25, 0.016),
      sampleFgArchIntrados(side, 0.84, 0.24, 0.014),
    ]);
    fgGroup.add(new THREE.Mesh(buildNearTaperedVineGeo(spandrelShootCurve, 22, 0.015, 0.007, 5), mats.vineShoot));

    const spandrelFace = new THREE.Vector3(-side * 0.22, -0.14, 0.96);
    for (let li = 0; li < 12; li++) {
      const lu = 0.04 + (li / 11) * 0.90;
      const lp = spandrelMainCurve.getPointAt(lu);
      const sideFlip = li % 2 === 0 ? 1 : -1;
      const lf = new THREE.Mesh(sculptedLeafGeo, leafTierMats[(li + sIdx) % 3]);
      lf.position.set(lp.x + side * 0.03 * sideFlip, lp.y + sideFlip * 0.035, lp.z + 0.022);
      lf.rotation.set(1.18 + sideFlip * 0.22, -side * 0.35 + sideFlip * 0.48, sideFlip * 0.34);
      lf.scale.setScalar(0.84 - lu * 0.18 + (li % 3) * 0.08);
      fgGroup.add(lf);
    }

    const spandrelBlooms = [
      { u: 0.14, sc: 0.94, blue: false, bud: false, oy: -0.02, oz: 0.055 },
      { u: 0.32, sc: 0.80, blue: true,  bud: false, oy: 0.03,  oz: 0.058 },
      { u: 0.46, sc: 0.72, blue: false, bud: true,  oy: -0.04, oz: 0.048 },
      { u: 0.62, sc: 0.88, blue: false, bud: false, oy: 0.02,  oz: 0.055 },
      { u: 0.80, sc: 0.74, blue: true,  bud: false, oy: -0.03, oz: 0.052 },
      { u: 0.90, sc: 0.68, blue: true,  bud: true,  oy: 0.02,  oz: 0.046 },
    ];
    for (let bi = 0; bi < spandrelBlooms.length; bi++) {
      const sb = spandrelBlooms[bi];
      const bp = spandrelMainCurve.getPointAt(sb.u);
      addNearSingleRose(
        fgGroup,
        bp.x,
        bp.y + sb.oy,
        bp.z + sb.oz,
        sb.sc,
        sb.blue,
        sb.bud,
        spandrelFace,
        bi * 1.15 + sIdx * 2.1
      );
    }

    // 3 缕自贴拱主藤直接萌发的立体常春藤垂蔓（起点严格取自 spandrelMainCurve 零浮空！）
    const spandrelTendrils = [
      { u: 0.20, len: 1.12, withRose: true },
      { u: 0.48, len: 1.04, withRose: true },
      { u: 0.76, len: 0.90, withRose: false },
    ];
    for (let ti = 0; ti < spandrelTendrils.length; ti++) {
      const st = spandrelTendrils[ti];
      const stAnchor = spandrelMainCurve.getPointAt(st.u);
      const tp = new THREE.Group();
      tp.position.copy(stAnchor);
      fgGroup.add(tp);
      const tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.04, -st.len * 0.34, 0.04),
        new THREE.Vector3(-side * 0.02, -st.len * 0.68, 0.05),
        new THREE.Vector3(side * 0.03, -st.len, 0.02),
      ]);
      tp.add(new THREE.Mesh(buildNearTaperedVineGeo(tCurve, 18, 0.013, 0.0055, 5), mats.vineShoot));

      const tipBase = tCurve.getPointAt(1.0);
      const curlPts = [];
      for (let c = 0; c <= 8; c++) {
        const ct = c / 8;
        const ca = ct * Math.PI * 2.4 + ti * 1.3;
        const cr = 0.020 * (1 - ct * 0.45);
        curlPts.push(new THREE.Vector3(
          tipBase.x + Math.cos(ca) * cr,
          tipBase.y - ct * 0.09,
          tipBase.z + Math.sin(ca) * cr
        ));
      }
      tp.add(new THREE.Mesh(buildNearTaperedVineGeo(new THREE.CatmullRomCurve3(curlPts), 10, 0.0055, 0.0028, 4), mats.vineShoot));

      const leafFracs = [0.16, 0.36, 0.56, 0.74, 0.90];
      for (let li = 0; li < leafFracs.length; li++) {
        const lt = leafFracs[li];
        const lp = tCurve.getPointAt(lt);
        const sFlip = li % 2 === 0 ? 1 : -1;
        const lf = new THREE.Mesh(sculptedLeafGeo, leafTierMats[(li + ti) % 3]);
        lf.position.set(lp.x + sFlip * 0.018, lp.y, lp.z + 0.014);
        lf.rotation.set(1.26, -side * 0.22 + sFlip * 0.55, sFlip * 0.36);
        lf.scale.setScalar(0.76 - lt * 0.24);
        tp.add(lf);
      }

      const midPt = tCurve.getPointAt(0.44);
      if (st.withRose) {
        addNearSingleRose(tp, midPt.x, midPt.y, midPt.z + 0.034, 0.72, ti % 2 === 1, false, spandrelFace, ti * 1.7 + sIdx);
      }
      const lowPt = tCurve.getPointAt(0.76);
      addNearSingleRose(tp, lowPt.x, lowPt.y, lowPt.z + 0.028, 0.64, ti % 2 === 0, true, spandrelFace, ti * 2.3 + sIdx);

      fgHangingTendrils.push({ pivot: tp, phase: sIdx * 3.1 + ti * 1.45, amp: 0.040 + st.len * 0.020 });
    }
  });

  // 2.4 前景晚风冰丝银纱帷幔（R9 P0：内移至 x = ±5.66, z = 3.40 并收幅 0.68，与外扩哥特内柱石壁保留 >= 0.18m 清晰空气净距零穿模！）
  const curtainZ = 3.40;
  const wallBracketGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.088, 0.035),
    new THREE.Vector2(0.048, 0.085),
    new THREE.Vector2(0.056, 0.155),
    new THREE.Vector2(0.032, 0.22),
    new THREE.Vector2(0.002, 0.25),
  ], 14));
  // 丰盈编织金线与簇状柔滑丝绸流苏轮廓（LatheGeometry 织结金珠头 + 柔蓬钟形丝穗裙，彻底取代牙签尖锥！）
  const silkTasselSkirtGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.024, 0.005),
    new THREE.Vector2(0.030, 0.024),
    new THREE.Vector2(0.026, 0.056),
    new THREE.Vector2(0.015, 0.078),
    new THREE.Vector2(0.010, 0.088),
    new THREE.Vector2(0.001, 0.092),
  ], 12));
  const silkTasselKnotGeo = tracker.geo(new THREE.SphereGeometry(0.019, 10, 8));
  const braidCordBeadGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 6));

  function buildWovenBraidAndTassels(width, yPos, tasselCount, pleatWaveAmp = 0.026) {
    const trimG = new THREE.Group();
    trimG.position.set(0, yPos, 0.022);
    // 双股织金嵌边与珠粒编结滚边
    const topBand = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width, 0.026, 0.026)),
      mats.brightGoldFringe
    );
    topBand.position.y = 0.012;
    const lowerCord = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, width, 8)),
      mats.brightGoldFringe
    );
    lowerCord.rotation.z = Math.PI * 0.5;
    lowerCord.position.y = -0.008;
    trimG.add(topBand, lowerCord);

    const beadCount = Math.max(8, Math.round(width * 18));
    for (let b = 0; b < beadCount; b++) {
      const u = b / Math.max(1, beadCount - 1);
      const bx = (u - 0.5) * (width - 0.03);
      const bead = new THREE.Mesh(braidCordBeadGeo, mats.champagneGold);
      bead.scale.set(1.15, 0.72, 0.85);
      bead.position.set(bx, 0.002, Math.sin(u * Math.PI * 4) * pleatWaveAmp * 0.45);
      trimG.add(bead);
    }

    for (let t = 0; t < tasselCount; t++) {
      const u = tasselCount > 1 ? t / (tasselCount - 1) : 0.5;
      const tx = (u - 0.5) * (width - 0.08);
      const tz = Math.sin(t * 1.45) * pleatWaveAmp;
      const knot = new THREE.Mesh(silkTasselKnotGeo, mats.brightGoldFringe);
      knot.scale.set(0.95, 0.85, 0.95);
      knot.position.set(tx, -0.024, tz);
      const skirt = new THREE.Mesh(silkTasselSkirtGeo, mats.silkGoldTassel);
      skirt.position.set(tx, -0.114, tz);
      trimG.add(knot, skirt);
    }
    return trimG;
  }

  [-1, 1].forEach((side, idx) => {
    const curtainX = side * 5.66;
    const pillarInnerFaceX = side * 6.19;
    const pillarInnerFaceZ = 3.52;
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 0.68,
      height: 4.80,
      primaryColor: '#3668bd',
      accentColor: '#f0d58c',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.10,
      tieBack: true,
      fringe: false,
      withRod: false,
      anchor: 'center',
    });
    curtain.position.set(curtainX, 3.00, curtainZ);
    curtain.rotation.y = -side * fgArchAngle;
    if (curtain.clothMesh && curtain.clothMesh.material) {
      curtain.clothMesh.castShadow = false;
      curtain.clothMesh.material.transparent = false;
      curtain.clothMesh.material.opacity = 1.0;
      curtain.clothMesh.material.depthWrite = true;
      curtain.clothMesh.material.emissive = new THREE.Color(0x21447e);
      curtain.clothMesh.material.emissiveIntensity = 0.26;
    }

    // 编织香槟金双股底边滚边与 7 枚蓬松簇状丝绸流苏
    curtain.add(buildWovenBraidAndTassels(0.66, -2.40, 7, 0.028));

    fgGroup.add(curtain);
    swayingFabrics.push({ handle: curtain, phase: 0.9 + idx * 2.1, windScale: 0.72 });

    // 贴柱鎏金壁装悬挑帘杆托（精准铆接于外扩哥特内柱内侧石壁 x = ±6.19，向内悬挑 0.92m 托起内移帷幔，零穿柱零悬空！）
    const topMount = new THREE.Group();
    topMount.position.set(pillarInnerFaceX, 5.42, pillarInnerFaceZ);
    topMount.rotation.y = -side * fgArchAngle;
    const bracket = new THREE.Mesh(wallBracketGeo, mats.champagneGold);
    bracket.rotation.z = side * Math.PI * 0.5;
    const rosette = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.072, 0)), mats.champagneGold);
    rosette.scale.set(0.55, 1.15, 1.15);
    rosette.position.set(-side * 0.015, 0, 0);
    // 悬挑香槟金细帘杆 + 末端鎏金宝珠顶饰（自柱内壁向外延伸 0.92m 完整承托内移至 x=±5.66 的帷幔上沿）
    const cantileverRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.92, 12)), mats.champagneGold);
    cantileverRod.rotation.z = Math.PI * 0.5;
    cantileverRod.position.set(-side * 0.46, 0.0, 0);
    const rodFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.champagneGold);
    rodFinial.scale.set(1.25, 0.88, 0.88);
    rodFinial.position.set(-side * 0.93, 0.0, 0);
    topMount.add(bracket, rosette, cantileverRod, rodFinial);
    fgGroup.add(topMount);

    // 束腰香槟金丝绳环与紧贴内柱侧壁的壁挂拉扣（精确对齐 downT = 0.62 束腰位 y = 2.42）
    const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.022, 8, 18)), mats.brightGoldFringe);
    tie.rotation.x = Math.PI * 0.5;
    tie.scale.set(1.10, 0.54, 1.0);
    tie.position.set(curtainX, 2.42, curtainZ + 0.03);
    const tieHook = new THREE.Mesh(wallBracketGeo, mats.champagneGold);
    tieHook.scale.setScalar(0.68);
    tieHook.rotation.z = side * Math.PI * 0.5;
    tieHook.position.set(pillarInnerFaceX, 2.42, pillarInnerFaceZ);
    const tieCord = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.52, 8)),
      mats.brightGoldFringe
    );
    tieCord.rotation.z = Math.PI * 0.5;
    tieCord.position.set(side * 5.93, 2.42, (curtainZ + pillarInnerFaceZ) * 0.5);
    fgGroup.add(tie, tieHook, tieCord);

    // 上角拱肩后侧斜挂皇家蓝冰纱垂幔（精准贴合 fgArch 内背石面 + 香槟金横杆与双石壁托臂铆接入拱，零浮空零穿柱！）
    const swagAnchor = sampleFgArchIntrados(side, 0.46, -0.355, -0.04);
    const swagGroup = new THREE.Group();
    swagGroup.position.copy(swagAnchor);
    swagGroup.rotation.y = -side * fgArchAngle;
    swagGroup.rotation.z = side * 0.56;

    const swagRod = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.50, 10)),
      mats.champagneGold
    );
    swagRod.rotation.z = Math.PI * 0.5;
    swagRod.position.set(0, 0.012, 0);
    swagGroup.add(swagRod);
    [-0.76, 0.76].forEach((fx) => {
      const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.040, 0)), mats.champagneGold);
      finial.position.set(fx, 0.012, 0);
      swagGroup.add(finial);
    });
    // 双鎏金托臂向 +Z 伸入 fgArch 背面石框 10cm 稳固锚定
    [-0.56, 0.56].forEach((bx) => {
      const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.14, 8)), mats.champagneGold);
      arm.rotation.x = Math.PI * 0.5;
      arm.position.set(bx, 0.012, 0.068);
      const flange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.018, 10)), mats.champagneGold);
      flange.rotation.x = Math.PI * 0.5;
      flange.position.set(bx, 0.012, 0.025);
      swagGroup.add(arm, flange);
    });

    const swag = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: 1.42,
      height: 0.66,
      primaryColor: '#2555b5',
      accentColor: '#f0d58c',
      emblem: 'none',
      pleats: 4,
      foldDepth: 0.048,
      tieBack: false,
      fringe: false,
      withRod: false,
      anchor: 'center',
    });
    if (swag.clothMesh && swag.clothMesh.material) {
      swag.clothMesh.castShadow = false;
      swag.clothMesh.material.emissive = new THREE.Color(0x1b3f88);
      swag.clothMesh.material.emissiveIntensity = 0.24;
    }
    swag.add(buildWovenBraidAndTassels(1.38, -0.33, 6, 0.016));
    swag.position.set(0, -0.33, 0);
    swagGroup.add(swag);
    fgGroup.add(swagGroup);
    swayingFabrics.push({ handle: swag, phase: 2.4 + idx * 1.7, windScale: 0.45 });
  });

  // =========================================================================
  // R3. 中景建筑立面解积木化（双出口建筑立面紧贴 ±15.50 主墙面 + 宝瓶柱帽/齿饰，零浮空零叠窗！）
  // =========================================================================
  const midGroup = new THREE.Group();
  midGroup.name = 'balcony_near_midground_architecture';
  group.add(midGroup);

  // 3.2 左右双出口建筑立面哥特石框、窗花肋与大理石浮雕护墙板精修（精确贴合 ±15.50 墙面，护墙板严格置于窗下与画下零叠窗！）
  const exitFacades = [
    { x: -15.50, rotY: Math.PI * 0.5,  isStudy: false },
    { x:  15.50, rotY: -Math.PI * 0.5, isStudy: true },
  ];
  const dadoLowOuterGeo = tracker.geo(new THREE.BoxGeometry(1.30, 0.78, 0.08));
  const dadoLowInnerGeo = tracker.geo(new THREE.BoxGeometry(1.10, 0.58, 0.10));
  const dadoArtOuterGeo = tracker.geo(new THREE.BoxGeometry(1.22, 1.56, 0.08));
  const dadoArtInnerGeo = tracker.geo(new THREE.BoxGeometry(1.02, 1.36, 0.10));
  const doorDentilGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.16));

  for (let i = 0; i < exitFacades.length; i++) {
    const ef = exitFacades[i];
    const fg = new THREE.Group();
    fg.position.set(ef.x, 0, 0.6);
    fg.rotation.y = ef.rotY;
    midGroup.add(fg);

    // 出口门洞斜角哥特尖拱石框（背面深入主墙 7cm 严丝合缝，零浮空！）
    const portalArch = H.createExtrudedGothicArch(tracker, {
      width: 2.52,
      height: 5.34,
      frameWidth: 0.28,
      depth: 0.42,
      springRatio: 0.66,
      color: 0xeaf2fc,
      accentColor: 0xe6c678,
      tracery: false,
      stainedGlass: false,
      pillarBases: true,
      withShadow: false,
    });
    portalArch.position.set(0, 0, 0.14);
    fg.add(portalArch);

    // 窗下与星夜画下的贴墙大理石微浮雕护墙板（背面严贴 localZ=0.0 主墙，完全避开哥特窗与挂画区域零叠窗！）
    const winBayX = ef.isStudy ? -2.45 : 2.45;
    const artBayX = -winBayX;
    {
      const outer = new THREE.Mesh(dadoLowOuterGeo, mats.marblePlinth);
      outer.position.set(winBayX, 0.54, 0.04);
      const inner = new THREE.Mesh(dadoLowInnerGeo, mats.marbleRelief);
      inner.position.set(winBayX, 0.54, 0.05);
      fg.add(outer, inner);
    }
    {
      const outer = new THREE.Mesh(dadoArtOuterGeo, mats.marblePlinth);
      outer.position.set(artBayX, 0.94, 0.04);
      const inner = new THREE.Mesh(dadoArtInnerGeo, mats.marbleRelief);
      inner.position.set(artBayX, 0.94, 0.05);
      const pin = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), mats.champagneGold);
      pin.position.set(artBayX, 1.54, 0.11);
      fg.add(outer, inner, pin);
    }

    // 门楣檐口下排哥特石雕齿饰（严贴 hwPediment/stCanopy 檐底 y=5.27..5.33）
    for (let dx = -1.56; dx <= 1.57; dx += 0.39) {
      const dent = new THREE.Mesh(doorDentilGeo, mats.ashlarDentil);
      dent.position.set(dx, 5.25, 0.42);
      fg.add(dent);
    }

    // 右出口书房落地彩窗增加手锻铸铁放射状门楣窗肋（严贴 stFanlight 玻璃面 localZ=0.05 -> 0.072，零悬空！）
    if (ef.isStudy) {
      for (let r = 1; r <= 5; r++) {
        const ang = (r / 6) * Math.PI;
        const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 1.12, 6)), mats.wroughtIron);
        rib.position.set(Math.cos(ang) * 0.56, 4.2 + Math.sin(ang) * 0.56, 0.072);
        rib.rotation.z = ang - Math.PI * 0.5;
        fg.add(rib);
      }
      const fanRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.022, 6, 18, Math.PI)), mats.wroughtIron);
      fanRing.position.set(0, 4.2, 0.072);
      fg.add(fanRing);
    }

    // 出口石阶雪瓷斜切压边与香槟金防滑嵌条（严对齐 hwStep/stStep 顶面 localZ=0.44, 前沿 localZ=0.88）
    const stepTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.90, 0.045, 0.90)), mats.marbleRelief);
    stepTrim.position.set(0, 0.145, 0.44);
    const stepGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.92, 0.025, 0.048)), mats.champagneGold);
    stepGold.position.set(0, 0.155, 0.88);
    fg.add(stepTrim, stepGold);
  }

  // 3.3 宝瓶石栏 8 座对称方墩 PBR 大理石浮雕柱帽、基座线脚、鎏金星徽（R9 同步校准至 1.14m 柱帽顶面零浮空！）
  const pierXs = [-15.6, -12, -8, -4, 4, 8, 12, 15.6];
  const pierCollarGeo = tracker.geo(new THREE.BoxGeometry(0.70, 0.16, 0.70));
  const pierCrownGeo = tracker.geo(new THREE.BoxGeometry(0.74, 0.06, 0.74));
  const pierGoldBandGeo = tracker.geo(new THREE.BoxGeometry(0.62, 0.040, 0.62));
  const pierBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.078, 0));

  for (let i = 0; i < pierXs.length; i++) {
    const px = pierXs[i];
    const isUrnPier = Math.abs(px) >= 11.5;
    const baseCollar = new THREE.Mesh(pierCollarGeo, mats.marblePlinth);
    baseCollar.position.set(px, 0.08, -3.1);
    const crown = new THREE.Mesh(pierCrownGeo, mats.marbleRelief);
    crown.position.set(px, 1.115, -3.1);
    const goldBand = new THREE.Mesh(pierGoldBandGeo, mats.champagneGold);
    goldBand.position.set(px, 1.028, -3.1);
    const boss = new THREE.Mesh(pierBossGeo, mats.champagneGold);
    boss.scale.set(1.0, 1.0, 0.35);
    boss.position.set(px, 0.61, -2.81);
    midGroup.add(baseCollar, crown, goldBand, boss);

    // 仅在外翼 ±15.6 / ±12.0 花瓮顶部叠加立体常春藤与月光玫瑰（同步 1.14m 柱帽高度零浮空！）
    if (isUrnPier) {
      addSculptedMoonRoses(midGroup, px, 1.76, -3.1, 4, 0.20, 511 + i * 17, null, 0.64);
    } else {
      // ±4.0 / ±8.0 修长雪瓷花蕾柱顶饰底座镶金颈环（同步 1.18m）
      const finialRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.015, 8, 20)), mats.champagneGold);
      finialRing.rotation.x = Math.PI * 0.5;
      finialRing.position.set(px, 1.18, -3.1);
      midGroup.add(finialRing);
    }
  }

  // 前翼 2 座低矮月季石盆同步精配高精立体月光月季与香槟金口环（零 frostBloom 噪点云！）
  [-14.4, 14.4].forEach((fx, idx) => {
    addSculptedMoonRoses(midGroup, fx, 0.72, 3.25, 5, 0.26, 73 + idx * 11, null, 0.70);

    const potRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.022, 8, 24)), mats.champagneGold);
    potRim.rotation.x = Math.PI * 0.5;
    potRim.position.set(fx, 0.55, 3.25);
    midGroup.add(potRim);
  });

  // 3.4 露台后沿挑檐石雕齿饰（InstancedMesh 52 枚；彻底移除宝瓶石栏后方制造黑线噪点的 filigreeRingGeo 黑铁丝圆环！）
  {
    const dentGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.22));
    const dentCount = 52;
    const dentInst = new THREE.InstancedMesh(dentGeo, mats.ashlarDentil, dentCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dentCount; i++) {
      const dx = -15.3 + (i / (dentCount - 1)) * 30.6;
      dummy.position.set(dx, -0.24, -3.62);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dentInst.setMatrixAt(i, dummy.matrix);
    }
    dentInst.instanceMatrix.needsUpdate = true;
    midGroup.add(dentInst);
  }

  // =========================================================================
  // R4. 扁平嵌地星盘鎏金宽刻环、雨天限定水镜（晴天 0 透明）、主角双靴接触阴影与全场景阴影贴片
  // =========================================================================

  // 4.1 中央观星罗盘扁平嵌地鎏金宽刻环 + 雪瓷石嵌边（与主角出生点 z = 0.40 同心对齐）
  const compassZ = 0.40;
  const compassWideGoldBand = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(2.14, 2.30, 64)),
    mats.champagneGold
  );
  compassWideGoldBand.rotation.x = -Math.PI * 0.5;
  compassWideGoldBand.position.set(0, 0.0135, compassZ);
  compassWideGoldBand.receiveShadow = true;
  compassWideGoldBand.renderOrder = 1;

  const compassInnerTrim = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(2.11, 2.14, 64)),
    mats.floorMarbleTrim
  );
  compassInnerTrim.rotation.x = -Math.PI * 0.5;
  compassInnerTrim.position.set(0, 0.013, compassZ);
  compassInnerTrim.receiveShadow = true;
  compassInnerTrim.renderOrder = 1;

  const compassOuterStone = new THREE.Mesh(
    tracker.geo(new THREE.RingGeometry(2.30, 2.48, 64)),
    mats.floorMarbleTrim
  );
  compassOuterStone.rotation.x = -Math.PI * 0.5;
  compassOuterStone.position.set(0, 0.012, compassZ);
  compassOuterStone.receiveShadow = true;
  compassOuterStone.renderOrder = 1;
  group.add(compassWideGoldBand, compassInnerTrim, compassOuterStone);

  // 4.15 主角希尔维亚双靴高对比双层接地 Contact Shadow（严格压在星盘地砖与金银罗盘指针之上，y = 0.016, renderOrder >= 8, polygonOffsetFactor = -2）
  const sylviaShadowGroup = new THREE.Group();
  sylviaShadowGroup.name = 'balcony_sylvia_boot_contact_shadow';
  sylviaShadowGroup.position.set(0, 0, compassZ);

  // 为双靴内层核心生成紧致实心径向 alphaMap（中心 0..0.44 保持 1.0 实心踩地核心，边缘丝滑羽化，无 canvas 时安全降级）
  let bootCoreAlphaTex = null;
  if (typeof document !== 'undefined' && document.createElement) {
    try {
      const bc = document.createElement('canvas');
      bc.width = 128;
      bc.height = 128;
      const bctx = bc.getContext('2d');
      if (bctx) {
        bctx.fillStyle = '#000000';
        bctx.fillRect(0, 0, 128, 128);
        const bg = bctx.createRadialGradient(64, 64, 2, 64, 64, 60);
        bg.addColorStop(0.0, 'rgba(255,255,255,1.0)');
        bg.addColorStop(0.44, 'rgba(255,255,255,0.98)');
        bg.addColorStop(0.70, 'rgba(255,255,255,0.68)');
        bg.addColorStop(0.88, 'rgba(255,255,255,0.20)');
        bg.addColorStop(1.0, 'rgba(255,255,255,0.0)');
        bctx.fillStyle = bg;
        bctx.fillRect(0, 0, 128, 128);
        bootCoreAlphaTex = tracker.tex(new THREE.CanvasTexture(bc));
        bootCoreAlphaTex.minFilter = THREE.LinearFilter;
        bootCoreAlphaTex.magFilter = THREE.LinearFilter;
        bootCoreAlphaTex.generateMipmaps = false;
        if ('NoColorSpace' in THREE) bootCoreAlphaTex.colorSpace = THREE.NoColorSpace;
        bootCoreAlphaTex.needsUpdate = true;
      }
    } catch (_) {}
  }

  // 外层柔和扩散半影（#0c101d, opacity: 0.26, y = 0.016, renderOrder = 8）
  const sylviaOuterPenumbra = H.createContactShadowDecal(tracker, {
    w: 1.06,
    d: 0.48,
    opacity: 0.26,
    y: 0.016,
    shape: 'oval',
    color: 0x0c101d,
  });
  sylviaOuterPenumbra.name = 'balcony_sylvia_contact_penumbra';
  sylviaOuterPenumbra.position.set(0, 0.016, 0.015);
  sylviaOuterPenumbra.renderOrder = 8;
  if (sylviaOuterPenumbra.material) {
    sylviaOuterPenumbra.material.depthWrite = false;
    sylviaOuterPenumbra.material.polygonOffset = true;
    sylviaOuterPenumbra.material.polygonOffsetFactor = -2;
    sylviaOuterPenumbra.material.polygonOffsetUnits = -2;
  }

  // 内层紧贴左右双靴底缘的双椭圆深蓝黑核心（#0c101d, opacity: 0.62, y = 0.0165, renderOrder = 9）
  function makeBootCoreDecal(name, ox) {
    let mesh;
    if (bootCoreAlphaTex) {
      const geo = tracker.geo(new THREE.PlaneGeometry(0.30, 0.19));
      geo.rotateX(-Math.PI * 0.5);
      const mat = tracker.mat(new THREE.MeshBasicMaterial({
        color: 0x0c101d,
        alphaMap: bootCoreAlphaTex,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }));
      mesh = new THREE.Mesh(geo, mat);
    } else {
      mesh = H.createContactShadowDecal(tracker, {
        w: 0.30,
        d: 0.19,
        opacity: 0.62,
        y: 0.0165,
        shape: 'oval',
        color: 0x0c101d,
      });
      if (mesh.material) {
        mesh.material.depthWrite = false;
        mesh.material.polygonOffset = true;
        mesh.material.polygonOffsetFactor = -2;
        mesh.material.polygonOffsetUnits = -2;
      }
    }
    mesh.name = name;
    mesh.position.set(ox, 0.0165, 0.015);
    mesh.renderOrder = 9;
    mesh.userData.isSylviaBootContactCore = true;
    return mesh;
  }
  const bootShadowL = makeBootCoreDecal('balcony_sylvia_boot_core_L', -0.155);
  const bootShadowR = makeBootCoreDecal('balcony_sylvia_boot_core_R', 0.155);
  sylviaShadowGroup.add(sylviaOuterPenumbra, bootShadowL, bootShadowR);
  group.add(sylviaShadowGroup);

  // 4.2 露台边缘 4 处雨天水镜（严格绑定 weather === 'clear' 透明度为 0，仅雨天渐显，彻底清除晴夜幽蓝油污水洼！）
  const puddleSpecs = [
    { x: -3.25, z: 0.85,  rx: 1.12, rz: 0.62, col: 0x99c8f5, op: 0.58, seed: 101 },
    { x: 5.85,  z: 0.35,  rx: 1.08, rz: 0.60, col: 0xa6d0fa, op: 0.56, seed: 202 },
    { x: -7.95, z: -1.62, rx: 1.38, rz: 0.72, col: 0x8ab8eb, op: 0.54, seed: 303 },
    { x: 8.65,  z: -1.88, rx: 1.28, rz: 0.68, col: 0x93c5fd, op: 0.52, seed: 404 },
  ];
  for (let i = 0; i < puddleSpecs.length; i++) {
    const ps = puddleSpecs[i];
    const puddle = H.createWetPuddleMirror(tracker, {
      radiusX: ps.rx,
      radiusZ: ps.rz,
      color: ps.col,
      opacity: ps.op,
      ripples: true,
      alwaysRipple: false,
      y: 0.011,
      seed: ps.seed,
    });
    puddle.position.set(ps.x, 0, ps.z);
    // 收集水镜与暗边所有子材质，晴天初始化完全隐藏（opacity = 0, visible = false）
    const childMats = [];
    puddle.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const baseOp = typeof obj.material.opacity === 'number' ? obj.material.opacity : ps.op;
        childMats.push({ mat: obj.material, baseOp, isMain: obj.material === puddle.material });
        obj.material.opacity = 0;
      }
    });
    puddle.visible = false;
    group.add(puddle);
    wetPuddles.push({ handle: puddle, childMats, baseOp: ps.op });
  }

  // 4.3 全场景既有柱脚、栏杆墩、望远镜、双出口与前翼花盆接触阴影贴片（同步清理已删除道具的残留阴影）
  // 三座统一 48 段星藤石拱门 6 处单柱基座
  [-10.25, -6.55, -2.4, 2.4, 6.55, 10.25].forEach((ax) => {
    addContactShadow(ax, -2.88, 1.36, 1.26, 0.44, { shape: 'rect' });
  });
  // 后沿 8 座对称宝瓶石墩（无 px=0）与连续栏杆底槛柔和阴影带
  pierXs.forEach((px) => {
    addContactShadow(px, -3.0, 1.05, 0.88, 0.38, { shape: 'rect' });
  });
  for (let sx = -12.0; sx <= 12.01; sx += 6.0) {
    addContactShadow(sx, -2.92, 6.4, 0.48, 0.28, { shape: 'rect', y: 0.007 });
  }
  // 左右双出口石阶与门柱
  addContactShadow(-14.95, 0.6, 1.45, 3.45, 0.42, { shape: 'rect' });
  addContactShadow(14.95, 0.6, 1.45, 3.45, 0.42, { shape: 'rect' });
  // 主香槟古铜金天文望远镜红木三脚架（同步 balcony.js R9 坐标 (-4.42, -1.50) scale 0.76）
  addContactShadow(-4.42, -1.50, 1.36, 1.36, 0.40, { shape: 'oval' });
  // 左右前景铁艺双头宫灯（同步 balcony.js R9 坐标 ±13.28, z=2.20）与月季石盆
  [-13.28, 13.28].forEach((lx) => addContactShadow(lx, 2.20, 1.15, 1.15, 0.42, { shape: 'oval' }));
  [-14.4, 14.4].forEach((fx) => addContactShadow(fx, 3.25, 1.25, 1.25, 0.44, { shape: 'oval' }));

  // =========================================================================
  // 零每帧 GC 动态呼吸更新 update(dt, elapsed, env)
  // =========================================================================
  const breezeEnv = { windStrength: 0.25 };
  let frameTick = 0;
  let puddleWetAlpha = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || {};
    const wind = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
    const night = e.nightFactor ?? 1;
    const weather = e.weather || 'clear';
    const rain = typeof e.rainIntensity === 'number' ? e.rainIntensity : 0;

    // 0. 主角希尔维亚双靴接触阴影实时贴地追踪
    const px = typeof e.playerX === 'number' ? e.playerX : 0;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : compassZ;
    sylviaShadowGroup.position.set(px, 0, pz);

    // 1. 晚风拂动前景冰丝银纱帷幔（软渲染环境隔帧分批更新）
    const fCount = swayingFabrics.length;
    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < fCount; i += stride) {
      const item = swayingFabrics[i];
      breezeEnv.windStrength = (0.24 + wind * 0.65) * item.windScale;
      item.handle.update(elapsed + item.phase, breezeEnv);
    }

    // 2. 前景垂落月光星藤、细嫩卷须垂枝与花钵冰白月季微风摇曳
    for (let i = 0; i < foliageClusters.length; i++) {
      foliageClusters[i].update(elapsed + i * 0.55, e);
    }
    for (let i = 0; i < fgHangingTendrils.length; i++) {
      const ht = fgHangingTendrils[i];
      const bAmp = (0.55 + wind * 1.1) * ht.amp;
      ht.pivot.rotation.z = Math.sin(elapsed * 1.55 + ht.phase) * bAmp;
      ht.pivot.rotation.x = Math.cos(elapsed * 1.2 + ht.phase) * bAmp * 0.5;
    }

    // 3. 莲花托双层冰晶柱簇星芒柔光呼吸（内芯亮核 + 半透外壳）
    const crystalPulse = Math.sin(elapsed * 1.9);
    mats.iceCrystalCore.emissiveIntensity = 0.74 + night * 0.36 + crystalPulse * 0.12;
    mats.iceCrystal.emissiveIntensity = 0.18 + night * 0.20 + crystalPulse * 0.05;
    for (let i = 0; i < starCrystalFinials.length; i++) {
      const sc = starCrystalFinials[i];
      sc.mesh.rotation.y = elapsed * 0.28 + sc.phase;
    }

    // 4. 严格按天气控制水镜：weather === 'clear' 或无雨时强制透明为 0 并隐藏，仅雨天渐显！
    const isRainy = weather !== 'clear' && rain > 0.02;
    const targetWet = isRainy ? Math.min(1.0, rain * 1.25) : 0.0;
    if (targetWet === 0 && puddleWetAlpha < 0.005) {
      puddleWetAlpha = 0;
    } else {
      puddleWetAlpha += (targetWet - puddleWetAlpha) * Math.min(1, safeDt * 3.5);
      if (targetWet === 0 && puddleWetAlpha < 0.005) puddleWetAlpha = 0;
    }

    for (let i = 0; i < wetPuddles.length; i++) {
      const wp = wetPuddles[i];
      if (puddleWetAlpha <= 0.001) {
        if (wp.handle.visible) wp.handle.visible = false;
        for (let m = 0; m < wp.childMats.length; m++) {
          wp.childMats[m].mat.opacity = 0;
        }
      } else {
        if (!wp.handle.visible) wp.handle.visible = true;
        wp.handle.update(elapsed + i * 0.6, e);
        for (let m = 0; m < wp.childMats.length; m++) {
          const cm = wp.childMats[m];
          const targetOp = cm.isMain ? wp.baseOp : cm.mat.opacity;
          cm.mat.opacity = targetOp * puddleWetAlpha;
        }
      }
    }

    frameTick++;
  }

  function dispose() {
    for (let i = 0; i < hiddenUrnBlobs.length; i++) {
      const item = hiddenUrnBlobs[i];
      try {
        if (item.obj) item.obj.visible = item.prevVisible;
      } catch (_) {}
    }
    hiddenUrnBlobs.length = 0;
    swayingFabrics.length = 0;
    foliageClusters.length = 0;
    wetPuddles.length = 0;
    starCrystalFinials.length = 0;
    fgHangingTendrils.length = 0;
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
 * js/world3d/layers/balcony/props.js
 * 《转生千金～到了异世界就要悠闲地生活》
 * 公爵府 · 星夜观景露台（balcony）— 英雄级细致物品景与原著微交互层（Props Layer · R5 / R6 / R7 / R8）
 *
 * 契约：
 *   - 严格零外部模块引入，仅导出 enhanceProps(THREE, ctx, built)
 *   - 新增 PointLight 严格 <= 2（仅两盏立式冰蓝星灯柱在非软渲染模式下启用；isSoftware 下为 0）
 *   - 每件落地家具与花钵均配置 H.createContactShadowDecal 接触阴影，彻底去悬浮
 *   - 新增 2 处原著感 [E] 微交互严格避开 balcony.js 既有 4 处交互与 2 处出口半径（数学零重叠）
 *   - 全部资源经 H.createTracker() 托管并于 dispose() 彻底释放
 */

const STAR_CHART_LINES = [
  '拂去羊皮纸角上的夜露，用冰晶镇纸压稳卷轴：纸面以银蓝细墨绘着北境冬夜的星轨，一旁还留着父亲当年教我辨认天霜星座时画下的小批注。',
  '指尖轻拨矮案上的黄铜寻星仪，三重刻度环在月色下缓缓转开细碎金芒——对照望远镜里的星海，今夜的北风比往年还要柔和些。',
  '卷轴边缘夹着一页被姐妹们画满小星星的观星手记，页尾潦草地记着“看完流星就去喝热白花茶”——果然，比起复杂的宫廷星占，还是这样最让人安心。',
];

const TERRACE_TEA_LINES = [
  '在雪瓷圆案旁落座，夜风里带着微凉的冰月季香气。端起温润的蓝金雪瓷茶杯轻抿一口白花红茶，清甜的余韵正好化开深夜的微寒。',
  '三层点心架上摆着厨房新烤的冰蓝莓与香草马卡龙，配着尚冒柔雾的红茶，抬头便是满天银河——能这样安安静静地发呆，真是不虚此生呀。',
  '翻开桌角那本夹着铜书签的夜话手记，烛火在防风玻璃杯里微微跳动。远处利维莫尔镇灯火如星，露台这一隅却静得只剩茶香与风声。',
];

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 程序化精细黄道十二宫星图羊皮纸卷轴高清贴图（鎏金单一中央天球黄道盘 + 十二宫刻度 + 星座细纬线，彻底告别两个蓝煎蛋！） */
function createNorthernStarScrollTexture(THREE, tracker, H) {
  const w = 512;
  const h = 340;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  // 温润古象牙羊皮纸基底 + 柔缓复古边晕
  const bg = g.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.62);
  bg.addColorStop(0.0, '#fbf4e2');
  bg.addColorStop(0.62, '#efe0be');
  bg.addColorStop(1.0, '#d8c094');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 皇家蓝与香槟金双层巴洛克卷轴装帧框
  g.strokeStyle = '#1b3d8c';
  g.lineWidth = 4.5;
  g.strokeRect(12, 12, w - 24, h - 24);
  g.strokeStyle = '#c89c42';
  g.lineWidth = 2.0;
  g.strokeRect(20, 20, w - 40, h - 40);
  g.strokeStyle = 'rgba(200, 156, 66, 0.55)';
  g.lineWidth = 1.0;
  g.strokeRect(26, 26, w - 52, h - 52);

  // 中央宏大精细黄道星盘（通透星蓝渐层 + 十二宫鎏金环 + 经纬星轨弧线）
  const cx = w * 0.5;
  const cy = h * 0.5;
  const outerR = 122;
  const midR = 98;
  const innerR = 72;

  const skyGrad = g.createRadialGradient(cx, cy, 8, cx, cy, outerR);
  skyGrad.addColorStop(0.0, '#224aa8');
  skyGrad.addColorStop(0.56, '#17357a');
  skyGrad.addColorStop(0.84, '#102458');
  skyGrad.addColorStop(1.0, '#1e3f8f');
  g.fillStyle = skyGrad;
  g.beginPath();
  g.arc(cx, cy, outerR, 0, Math.PI * 2);
  g.fill();

  // 黄道外圈羊皮纸刻度环
  g.strokeStyle = '#f3e5c6';
  g.lineWidth = 16;
  g.beginPath();
  g.arc(cx, cy, (outerR + midR) * 0.5, 0, Math.PI * 2);
  g.stroke();

  // 多重香槟金同心黄道刻度圈
  [outerR, midR, innerR, 44, 18].forEach((r, ri) => {
    g.strokeStyle = ri < 2 ? '#c9993c' : 'rgba(232, 198, 118, 0.72)';
    g.lineWidth = ri === 0 ? 2.6 : ri === 1 ? 2.0 : 1.1;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  });

  // 12 宫放射主线与 72 细刻度
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const isZodiac = i % 6 === 0;
    g.strokeStyle = isZodiac ? '#b6862e' : 'rgba(182, 134, 46, 0.52)';
    g.lineWidth = isZodiac ? 1.8 : 0.85;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * (isZodiac ? 18 : midR), cy + Math.sin(a) * (isZodiac ? 18 : midR));
    g.lineTo(cx + Math.cos(a) * outerR, cy + Math.sin(a) * outerR);
    g.stroke();
  }

  // 斜交黄金黄道椭圆轨
  g.save();
  g.translate(cx, cy);
  g.rotate(-0.36);
  g.strokeStyle = 'rgba(246, 214, 130, 0.88)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.ellipse(0, 0, midR * 0.94, midR * 0.56, 0, 0, Math.PI * 2);
  g.stroke();
  g.restore();

  // 优雅纤细星座连线与银金星点
  const starChains = [
    [[cx - 54, cy - 32], [cx - 28, cy - 48], [cx + 4, cy - 36], [cx + 22, cy - 12], [cx - 10, cy + 4]],
    [[cx + 38, cy - 46], [cx + 62, cy - 22], [cx + 48, cy + 16], [cx + 16, cy + 42], [cx - 24, cy + 48]],
    [[cx - 64, cy + 14], [cx - 42, cy + 36], [cx - 18, cy + 24]],
  ];
  for (let c = 0; c < starChains.length; c++) {
    const pts = starChains[c];
    g.strokeStyle = 'rgba(196, 232, 255, 0.86)';
    g.lineWidth = 1.25;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();
    for (let i = 0; i < pts.length; i++) {
      g.fillStyle = i % 2 === 0 ? '#fef3c7' : '#e0f2fe';
      g.beginPath();
      g.arc(pts[i][0], pts[i][1], i === 0 ? 3.2 : 2.3, 0, Math.PI * 2);
      g.fill();
    }
  }

  // 四角古典鎏金罗盘星饰与花体星占注释短行
  const cornerMarks = [[68, 72], [w - 68, 72], [68, h - 72], [w - 68, h - 72]];
  for (let i = 0; i < cornerMarks.length; i++) {
    const [mx, my] = cornerMarks[i];
    g.strokeStyle = '#c49538';
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(mx, my, 18, 0, Math.PI * 2);
    g.stroke();
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      g.beginPath();
      g.moveTo(mx - Math.cos(a) * 14, my - Math.sin(a) * 14);
      g.lineTo(mx + Math.cos(a) * 14, my + Math.sin(a) * 14);
      g.stroke();
    }
  }
  // 左右边栏提瓦特/枫丹风纯矢量星历花体注释
  if (typeof H?.drawFantasyScript === 'function') {
    for (let r = 0; r < 6; r++) {
      const ly = 122 + r * 17;
      H.drawFantasyScript(g, 38, ly, 68, {
        size: 8.5,
        color: 'rgba(64, 46, 26, 0.72)',
        accentColor: '#c49538',
        align: 'left',
        seed: 1401 + r * 23,
        density: r % 2 === 0 ? 0.86 : 0.68,
      });
      H.drawFantasyScript(g, w - 38, ly, 68, {
        size: 8.5,
        color: 'rgba(64, 46, 26, 0.72)',
        accentColor: '#c49538',
        align: 'right',
        seed: 1507 + r * 29,
        density: r % 2 === 0 ? 0.84 : 0.66,
      });
    }
  } else {
    g.strokeStyle = 'rgba(72, 54, 34, 0.45)';
    g.lineWidth = 1.2;
    for (let r = 0; r < 6; r++) {
      const ly = 122 + r * 16;
      g.beginPath();
      g.moveTo(40, ly);
      g.lineTo(104 - (r % 2) * 14, ly);
      g.moveTo(w - 104 + (r % 2) * 14, ly);
      g.lineTo(w - 40, ly);
      g.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 画架后备高清皇家蓝鎏金十二宫星图艺术画（若 artTexture 未就绪时同步提供高精明艳画质） */
function createGildedZodiacCanvasFallback(THREE, tracker) {
  const w = 384;
  const h = 460;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  const bg = g.createRadialGradient(w * 0.5, h * 0.46, 20, w * 0.5, h * 0.46, h * 0.62);
  bg.addColorStop(0.0, '#2a5bd7');
  bg.addColorStop(0.45, '#193b94');
  bg.addColorStop(0.82, '#11265e');
  bg.addColorStop(1.0, '#0c1b44');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // 鎏金外框与十二宫天文环
  g.strokeStyle = '#efd082';
  g.lineWidth = 4;
  g.strokeRect(14, 14, w - 28, h - 28);
  const cx = w * 0.5;
  const cy = h * 0.48;
  [148, 122, 88, 42].forEach((r, idx) => {
    g.strokeStyle = idx < 2 ? '#f3d586' : 'rgba(186, 230, 253, 0.72)';
    g.lineWidth = idx === 0 ? 3.2 : 1.6;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.strokeStyle = 'rgba(243, 213, 134, 0.78)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42);
    g.lineTo(cx + Math.cos(a) * 148, cy + Math.sin(a) * 148);
    g.stroke();
  }
  // 璀璨银河繁星
  for (let i = 0; i < 72; i++) {
    const sx = 24 + ((i * 73) % (w - 48));
    const sy = 24 + ((i * 131) % (h - 48));
    g.fillStyle = i % 3 === 0 ? '#fef3c7' : '#e0f2fe';
    g.beginPath();
    g.arc(sx, sy, i % 7 === 0 ? 3.2 : 1.7, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 雪瓷青花釉面花钵贴图（纯白雪瓷 + 皇家蓝冰莲纹 + 银金边线） */
function createSnowPorcelainUrnTexture(THREE, tracker) {
  const sz = 256;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  const bg = g.createLinearGradient(0, 0, 0, sz);
  bg.addColorStop(0.0, '#f8fbff');
  bg.addColorStop(0.5, '#edf4fc');
  bg.addColorStop(1.0, '#dbe8f7');
  g.fillStyle = bg;
  g.fillRect(0, 0, sz, sz);

  g.fillStyle = '#1658eb';
  g.fillRect(0, 14, sz, 9);
  g.fillRect(0, 224, sz, 9);
  g.fillStyle = '#e5c16b';
  g.fillRect(0, 24, sz, 3);
  g.fillRect(0, 219, sz, 3);

  g.strokeStyle = 'rgba(22, 88, 235, 0.65)';
  g.lineWidth = 2.0;
  for (let i = 0; i < 4; i++) {
    const cx = 32 + i * 64;
    const cy = 128;
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22);
      g.stroke();
    }
    g.fillStyle = '#bfdbfe';
    g.beginPath();
    g.arc(cx, cy, 6, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 暖琥珀渐变防风烛杯玻璃贴图（底暖琥珀 → 顶清透水晶沿，彻底告别死白方块） */
function createAmberVotiveTexture(THREE, tracker) {
  const w = 64;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  const grad = g.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#d98628');
  grad.addColorStop(0.32, '#efad4e');
  grad.addColorStop(0.68, '#f9d68e');
  grad.addColorStop(0.90, '#fdf0cd');
  grad.addColorStop(1.0, '#fff8e8');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 纤细暖金杯口与竖棱折光细纹
  g.fillStyle = 'rgba(255, 250, 232, 0.26)';
  for (let i = 0; i < 8; i++) {
    g.fillRect(i * 8 + 2, 0, 2, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 落地八角宫灯暖琥珀渐变玻璃罩贴图（底深琥珀 -> 中段温润琥珀金 -> 顶柔和蜜金 + 8道竖棱折光压暗，彻底消除中段烧白） */
function createStandingLanternAmberTexture(THREE, tracker) {
  const w = 128;
  const h = 128;
  const canvas = makeSafeCanvas(w, h);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  const grad = g.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#9c5214');
  grad.addColorStop(0.24, '#cb7b22');
  grad.addColorStop(0.54, '#e5a344');
  grad.addColorStop(0.80, '#efc06a');
  grad.addColorStop(1.0, '#d6973c');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 八面琉璃拼接棱边轻压暗，强化玻璃折面与外部香槟金/深铁竖棂对比
  for (let i = 0; i < 8; i++) {
    const x = i * 16;
    g.fillStyle = 'rgba(72, 36, 10, 0.28)';
    g.fillRect(x, 0, 2, h);
    g.fillStyle = 'rgba(255, 236, 184, 0.14)';
    g.fillRect(x + 7, 0, 2, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 精致法式胡桃木实木木纹拼花贴图（赋予观星矮案下层搁板与边框自然木纹质感） */
function createWalnutGrainTexture(THREE, tracker) {
  const sz = 256;
  const canvas = makeSafeCanvas(sz, sz);
  if (!canvas) return null;
  const g = canvas.getContext('2d');
  if (!g) return null;

  const base = g.createLinearGradient(0, 0, sz, 0);
  base.addColorStop(0.0, '#8d6241');
  base.addColorStop(0.35, '#a87752');
  base.addColorStop(0.68, '#956846');
  base.addColorStop(1.0, '#7f5638');
  g.fillStyle = base;
  g.fillRect(0, 0, sz, sz);

  // 细密胡桃木年轮木丝与深浅导管纹理
  for (let i = 0; i < 64; i++) {
    const y = (i / 64) * sz;
    const wave = Math.sin(i * 0.45) * 4.5;
    g.strokeStyle = i % 3 === 0 ? 'rgba(64, 38, 22, 0.28)' : 'rgba(220, 178, 136, 0.16)';
    g.lineWidth = i % 5 === 0 ? 2.2 : 1.1;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(sz * 0.33, y + wave, sz * 0.66, y - wave, sz, y + wave * 0.4);
    g.stroke();
  }
  // 细雅拼花暗边线
  g.strokeStyle = 'rgba(232, 198, 122, 0.34)';
  g.lineWidth = 2.0;
  g.strokeRect(10, 10, sz - 20, sz - 20);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 陶瓷花钵植物学级带叶脉叶片与丝绒花瓣纹理（零外部依赖，无 canvas 环境自动退化） */
function createUrnBotanicalTextures(THREE, tracker) {
  let leafMap = null;
  let leafBump = null;
  let petalMap = null;
  const lCol = makeSafeCanvas(128, 128);
  const lBmp = makeSafeCanvas(128, 128);
  if (lCol && lBmp) {
    const lCtx = lCol.getContext('2d');
    const bCtx = lBmp.getContext('2d');
    if (lCtx && bCtx) {
      const lg = lCtx.createLinearGradient(0, 128, 0, 0);
      lg.addColorStop(0.0, '#6a827c');
      lg.addColorStop(0.45, '#9eb8b0');
      lg.addColorStop(0.84, '#c4dbd5');
      lg.addColorStop(1.0, '#e0f2ee');
      lCtx.fillStyle = lg;
      lCtx.fillRect(0, 0, 128, 128);
      bCtx.fillStyle = '#686868';
      bCtx.fillRect(0, 0, 128, 128);

      lCtx.strokeStyle = 'rgba(226, 244, 240, 0.44)';
      lCtx.lineWidth = 2.2;
      lCtx.beginPath(); lCtx.moveTo(64, 126); lCtx.lineTo(64, 8); lCtx.stroke();
      bCtx.strokeStyle = '#ececec';
      bCtx.lineWidth = 3.0;
      bCtx.beginPath(); bCtx.moveTo(64, 126); bCtx.lineTo(64, 10); bCtx.stroke();
      for (let i = 1; i <= 5; i++) {
        const t = i / 6;
        const y0 = 114 - t * 90;
        const span = 52 * Math.sin(t * Math.PI * 0.88 + 0.18);
        [-1, 1].forEach((s) => {
          lCtx.strokeStyle = 'rgba(218, 240, 236, 0.30)';
          lCtx.lineWidth = 1.25;
          lCtx.beginPath();
          lCtx.moveTo(64, y0);
          lCtx.quadraticCurveTo(64 + s * span * 0.55, y0 - span * 0.16, 64 + s * span, y0 - span * 0.58);
          lCtx.stroke();
          bCtx.strokeStyle = '#c8c8c8';
          bCtx.lineWidth = 1.7;
          bCtx.beginPath();
          bCtx.moveTo(64, y0);
          bCtx.quadraticCurveTo(64 + s * span * 0.55, y0 - span * 0.16, 64 + s * span, y0 - span * 0.58);
          bCtx.stroke();
        });
      }
      leafMap = tracker.tex(new THREE.CanvasTexture(lCol));
      if ('SRGBColorSpace' in THREE) leafMap.colorSpace = THREE.SRGBColorSpace;
      leafBump = tracker.tex(new THREE.CanvasTexture(lBmp));
    }
  }
  const pCol = makeSafeCanvas(128, 128);
  if (pCol) {
    const pCtx = pCol.getContext('2d');
    if (pCtx) {
      const pg = pCtx.createLinearGradient(0, 128, 0, 0);
      pg.addColorStop(0.0, '#9db4d2');
      pg.addColorStop(0.24, '#cad9ec');
      pg.addColorStop(0.62, '#edf4fc');
      pg.addColorStop(1.0, '#ffffff');
      pCtx.fillStyle = pg;
      pCtx.fillRect(0, 0, 128, 128);
      petalMap = tracker.tex(new THREE.CanvasTexture(pCol));
      if ('SRGBColorSpace' in THREE) petalMap.colorSpace = THREE.SRGBColorSpace;
    }
  }
  return { leafMap, leafBump, petalMap };
}

/** 轻量确定性颗粒石材粗糙度贴图（用于雪瓷大理石台座与桌面柔和颗粒粗糙度，零塑料反光） */
function createHonedStoneRoughnessMap(THREE, tracker, minR, maxR, seed, repeatX = 2, repeatY = 2) {
  const sz = 256;
  const c = makeSafeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  let s = (seed >>> 0) || 1;
  const rng = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const lo = Math.max(0, Math.min(255, Math.round(minR * 255)));
  const hi = Math.max(lo + 1, Math.min(255, Math.round(maxR * 255)));
  const mid = Math.round((lo + hi) * 0.5);
  ctx.fillStyle = `rgb(${mid},${mid},${mid})`;
  ctx.fillRect(0, 0, sz, sz);

  for (let i = 0; i < 32; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const pr = 14 + rng() * 34;
    const v = Math.round(lo + rng() * (hi - lo));
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const cx = px + ox * sz;
        const cy = py + oy * sz;
        if (cx + pr < 0 || cx - pr > sz || cy + pr < 0 || cy - pr > sz) continue;
        const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, pr);
        g.addColorStop(0, `rgba(${v},${v},${v},0.46)`);
        g.addColorStop(1, `rgba(${v},${v},${v},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (let i = 0; i < 2600; i++) {
    const gx = rng() * sz;
    const gy = rng() * sz;
    const gw = 1 + rng() * 2.2;
    const v = Math.round(lo + rng() * (hi - lo));
    ctx.fillStyle = `rgba(${v},${v},${v},0.42)`;
    ctx.fillRect(gx, gy, gw, gw);
  }

  const tex = tracker.tex(new THREE.CanvasTexture(c));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** 精密倒角啮合直齿圆柱齿轮几何体（ExtrudeGeometry 真倒角 + 中心轴孔 + 圆形减重孔） */
function createClockworkGearGeo(THREE, tracker, opts) {
  const {
    teeth = 16,
    pitchR = 0.045,
    thickness = 0.010,
    bevel = 0.0012,
    boreR = 0.007,
    holeCount = 0,
    holeR = 0.007,
    holeOrbitR = 0.026,
    flatXZ = true,
  } = opts || {};

  const p = (Math.PI * 2 * pitchR) / teeth;
  const bev = Math.min(bevel, p * 0.085, thickness * 0.28);
  const ha = Math.min(pitchR * 0.16, p * 0.29);
  const hf = Math.min(pitchR * 0.19, p * 0.35);
  const rOut = pitchR + ha;
  const rRoot = Math.max(boreR + 0.0035, pitchR - hf);
  const step = (Math.PI * 2) / teeth;

  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const a0 = a - step * 0.205;
    const a1 = a - step * 0.112;
    const a2 = a + step * 0.112;
    const a3 = a + step * 0.205;
    const a4 = a + step * 0.50;
    const x0 = Math.cos(a0) * rRoot;
    const y0 = Math.sin(a0) * rRoot;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);
    shape.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
    shape.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
    shape.lineTo(Math.cos(a3) * rRoot, Math.sin(a3) * rRoot);
    shape.lineTo(Math.cos(a4) * rRoot, Math.sin(a4) * rRoot);
  }
  shape.closePath();

  if (boreR > 0.0012 && boreR < rRoot - 0.002) {
    const bore = new THREE.Path();
    bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(bore);
  }
  if (holeCount > 0 && holeR > 0.0018 && holeOrbitR + holeR < rRoot - 0.0028 && holeOrbitR - holeR > boreR + 0.0028) {
    for (let h = 0; h < holeCount; h++) {
      const haAng = (h / holeCount) * Math.PI * 2;
      const hole = new THREE.Path();
      hole.absarc(Math.cos(haAng) * holeOrbitR, Math.sin(haAng) * holeOrbitR, holeR, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
  }

  const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 2,
    curveSegments: 8,
  }));
  geo.translate(0, 0, -thickness * 0.5);
  if (flatXZ) geo.rotateX(-Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/** 精密倒角常平架刻度环（扁平倒角金属环 + 外周放射状主/副刻度凸耳 InstancedMesh） */
function buildClockworkGimbalRing(THREE, tracker, opts) {
  const {
    rInner,
    rOuter,
    depth,
    bevel = 0.0013,
    mat,
    lugMat,
    tickCount = 36,
    majorEvery = 6,
  } = opts;
  const rg = new THREE.Group();
  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, rOuter, 0, Math.PI * 2, false);
  const ringHole = new THREE.Path();
  ringHole.absarc(0, 0, rInner, 0, Math.PI * 2, true);
  ringShape.holes.push(ringHole);

  const ringGeo = tracker.geo(new THREE.ExtrudeGeometry(ringShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 40,
  }));
  ringGeo.translate(0, 0, -depth * 0.5);
  const ringMesh = new THREE.Mesh(ringGeo, mat);
  ringMesh.castShadow = true;
  ringMesh.receiveShadow = true;
  rg.add(ringMesh);

  const lugGeo = tracker.geo(new THREE.BoxGeometry(1, 1, 1));
  const lugInst = new THREE.InstancedMesh(lugGeo, lugMat || mat, tickCount);
  const dummy = new THREE.Object3D();
  const rBase = rOuter + bevel * 0.55;
  for (let i = 0; i < tickCount; i++) {
    const a = (i / tickCount) * Math.PI * 2;
    const isMajor = (i % majorEvery) === 0;
    const lugLen = isMajor ? 0.0110 : 0.0064;
    const lugThick = isMajor ? 0.0040 : 0.0025;
    const lugDepth = depth + bevel * (isMajor ? 1.45 : 0.75);
    const rMid = rBase + lugLen * 0.44;
    dummy.position.set(Math.cos(a) * rMid, Math.sin(a) * rMid, 0);
    dummy.rotation.set(0, 0, a);
    dummy.scale.set(lugLen, lugThick, lugDepth);
    dummy.updateMatrix();
    lugInst.setMatrixAt(i, dummy.matrix);
  }
  lugInst.instanceMatrix.needsUpdate = true;
  lugInst.castShadow = true;
  lugInst.receiveShadow = true;
  rg.add(lugInst);
  return rg;
}

/** 测地线金属线框球笼（基于一阶细分二十面体 120 根独立实体细杆 + 42 枚铆珠，零 NaN 安全四元数） */
function buildGeodesicSunCage(THREE, tracker, radius, strutRadius, rivetRadius, mat) {
  const cageGroup = new THREE.Group();
  const ico = new THREE.IcosahedronGeometry(radius, 1);
  const pos = ico.attributes.position;
  const idx = ico.index;
  const vCount = pos.count;
  const vertMap = new Map();
  const uniqueVerts = [];
  const remap = new Int32Array(vCount);
  const q = (v) => Math.round(v * 10000);
  for (let i = 0; i < vCount; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${q(x)}_${q(y)}_${q(z)}`;
    let ui = vertMap.get(key);
    if (ui === undefined) {
      ui = uniqueVerts.length;
      vertMap.set(key, ui);
      uniqueVerts.push(new THREE.Vector3(x, y, z));
    }
    remap[i] = ui;
  }
  const edgeSet = new Set();
  const edges = [];
  const pushEdge = (a, b) => {
    const ia = remap[a];
    const ib = remap[b];
    if (ia === ib) return;
    const lo = ia < ib ? ia : ib;
    const hi = ia < ib ? ib : ia;
    const ek = `${lo}_${hi}`;
    if (!edgeSet.has(ek)) {
      edgeSet.add(ek);
      edges.push([uniqueVerts[lo], uniqueVerts[hi]]);
    }
  };
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i);
      const b = idx.getX(i + 1);
      const c = idx.getX(i + 2);
      pushEdge(a, b);
      pushEdge(b, c);
      pushEdge(c, a);
    }
  } else {
    for (let i = 0; i < vCount; i += 3) {
      pushEdge(i, i + 1);
      pushEdge(i + 1, i + 2);
      pushEdge(i + 2, i);
    }
  }
  ico.dispose();

  if (edges.length > 0) {
    const strutGeo = tracker.geo(new THREE.CylinderGeometry(strutRadius, strutRadius, 1, 5));
    const strutInst = new THREE.InstancedMesh(strutGeo, mat, edges.length);
    const up = new THREE.Vector3(0, 1, 0);
    const xAxis = new THREE.Vector3(1, 0, 0);
    const dir = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3(1, 1, 1);
    const mtx = new THREE.Matrix4();
    for (let i = 0; i < edges.length; i++) {
      const va = edges[i][0];
      const vb = edges[i][1];
      dir.subVectors(vb, va);
      const len = dir.length();
      if (len < 1e-6) continue;
      mid.addVectors(va, vb).multiplyScalar(0.5);
      dir.multiplyScalar(1 / len);
      if (dir.y < -0.9999) {
        quat.setFromAxisAngle(xAxis, Math.PI);
      } else {
        quat.setFromUnitVectors(up, dir);
      }
      scl.set(1, len, 1);
      mtx.compose(mid, quat, scl);
      strutInst.setMatrixAt(i, mtx);
    }
    strutInst.instanceMatrix.needsUpdate = true;
    cageGroup.add(strutInst);
  }

  if (rivetRadius > 0 && uniqueVerts.length > 0) {
    const rivetGeo = tracker.geo(new THREE.SphereGeometry(rivetRadius, 5, 4));
    const rivetInst = new THREE.InstancedMesh(rivetGeo, mat, uniqueVerts.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < uniqueVerts.length; i++) {
      dummy.position.copy(uniqueVerts[i]);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rivetInst.setMatrixAt(i, dummy.matrix);
    }
    rivetInst.instanceMatrix.needsUpdate = true;
    cageGroup.add(rivetInst);
  }
  return cageGroup;
}

/* ============================================================================
 * 细致物品景与原著微交互主入口 enhanceProps(THREE, ctx, built)
 * ============================================================================ */
function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'balcony_props_layer';

  const updaters = [];
  const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const ironBump = worldTex && worldTex.bumps ? worldTex.bumps.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;
  const walnutNormal = worldTex && worldTex.normals ? worldTex.normals.walnut : null;
  const walnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const walnutBump = worldTex && worldTex.bumps ? worldTex.bumps.walnut : null;

  const scrollTex = createNorthernStarScrollTexture(THREE, tracker, H);
  const amberVotiveTex = createAmberVotiveTexture(THREE, tracker);
  const standingLanternAmberTex = createStandingLanternAmberTexture(THREE, tracker);
  const walnutGrainTex = createWalnutGrainTexture(THREE, tracker);
  const urnBotanicalTex = createUrnBotanicalTextures(THREE, tracker);
  const honedStoneRough = createHonedStoneRoughnessMap(THREE, tracker, 0.44, 0.58, 88461, 2, 2);
  const mats = {
    snowMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f6ff,
      bumpMap: marbleBump,
      bumpScale: 0.020,
      roughnessMap: honedStoneRough || marbleRough,
      roughness: honedStoneRough ? 1.0 : 0.52,
      metalness: 0.03,
    })),
    deskMarbleTop: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef4fb,
      bumpMap: marbleBump,
      bumpScale: 0.014,
      roughnessMap: honedStoneRough,
      roughness: honedStoneRough ? 1.0 : 0.52,
      metalness: 0.03,
      envMapIntensity: 0.42,
    })),
    deskIvoryTop: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f4fb,
      emissive: new THREE.Color(0x263858),
      emissiveIntensity: 0.14,
      roughness: 0.50,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })),
    lanternDarkIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2e3f5b,
      emissive: new THREE.Color(0x0f182a),
      emissiveIntensity: 0.14,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughness: 0.44,
      metalness: 0.56,
    })),
    lanternChampagneRib: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcb866,
      emissive: new THREE.Color(0x5a4012),
      emissiveIntensity: 0.22,
      roughness: 0.30,
      metalness: 0.58,
    })),
    ivoryWood: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf4f8ff,
      emissive: new THREE.Color(0x263858),
      emissiveIntensity: 0.16,
      roughness: 0.30,
      metalness: 0.04,
      clearcoat: 0.55,
      clearcoatRoughness: 0.20,
    })),
    porcelainUrn: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: createSnowPorcelainUrnTexture(THREE, tracker),
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.96,
      clearcoatRoughness: 0.08,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9ae88,
      map: walnutGrainTex,
      normalMap: walnutNormal,
      normalScale: walnutNormal ? new THREE.Vector2(0.45, 0.45) : undefined,
      bumpMap: walnutNormal ? null : walnutBump,
      bumpScale: 0.018,
      roughnessMap: walnutRough,
      emissive: new THREE.Color(0x52341d),
      emissiveIntensity: 0.26,
      roughness: 0.38,
      metalness: 0.06,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb6845c,
      map: walnutGrainTex,
      normalMap: walnutNormal,
      normalScale: walnutNormal ? new THREE.Vector2(0.42, 0.42) : undefined,
      roughnessMap: walnutRough,
      emissive: new THREE.Color(0x462c18),
      emissiveIntensity: 0.24,
      roughness: 0.40,
      metalness: 0.08,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4a6288,
      emissive: new THREE.Color(0x1e3354),
      emissiveIntensity: 0.30,
      bumpMap: ironBump,
      bumpScale: 0.018,
      roughnessMap: ironRough,
      roughness: 0.40,
      metalness: 0.42,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c474,
      emissive: new THREE.Color(0x70511a),
      emissiveIntensity: 0.34,
      roughness: 0.28,
      metalness: 0.52,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0d58c,
      emissive: new THREE.Color(0x7c5b1e),
      emissiveIntensity: 0.34,
      roughness: 0.28,
      metalness: 0.54,
    })),
    orreryBluedSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x26344a,
      emissive: new THREE.Color(0x162238),
      emissiveIntensity: 0.18,
      bumpMap: ironBump,
      bumpScale: 0.005,
      roughnessMap: ironRough,
      roughness: 0.28,
      metalness: 0.84,
      envMapIntensity: 1.28,
    })),
    orreryAntiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc6a354,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.22,
      bumpMap: ironBump,
      bumpScale: 0.006,
      roughnessMap: ironRough,
      roughness: 0.30,
      metalness: 0.80,
      envMapIntensity: 1.30,
    })),
    orreryPolishedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2c276,
      emissive: new THREE.Color(0x5c4218),
      emissiveIntensity: 0.24,
      roughness: 0.23,
      metalness: 0.84,
      envMapIntensity: 1.34,
    })),
    orrerySunGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffeba8,
      emissive: new THREE.Color(0xf4be52),
      emissiveIntensity: 0.58,
      roughness: 0.26,
      metalness: 0.18,
    })),
    orreryCageSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e293c,
      emissive: new THREE.Color(0x162238),
      emissiveIntensity: 0.15,
      roughness: 0.30,
      metalness: 0.85,
      envMapIntensity: 1.24,
    })),
    silkGoldTassel: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xebd08c,
      emissive: new THREE.Color(0x7c5a1e),
      emissiveIntensity: 0.34,
      roughness: 0.62,
      metalness: 0.16,
      sheen: 0.55,
      sheenColor: new THREE.Color(0xfef0c7),
    })),
    velvetBlue: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2658bc,
      emissive: new THREE.Color(0x102860),
      emissiveIntensity: 0.22,
      roughness: 0.86,
      metalness: 0.04,
    })),
    iceCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xcbeeff,
      emissive: new THREE.Color(0x60a5fa),
      emissiveIntensity: 0.52,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    })),
    scrollPaper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: scrollTex,
      emissiveMap: scrollTex,
      emissive: new THREE.Color(0xcce2ff),
      emissiveIntensity: 0.24,
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    dampSoil: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2b241e,
      roughness: 0.96,
      metalness: 0.02,
    })),
    velvetMoss: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x355c4a,
      emissive: new THREE.Color(0x19382d),
      emissiveIntensity: 0.24,
      roughness: 0.88,
      metalness: 0.02,
    })),
    whiteRose: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf7faff,
      map: urnBotanicalTex.petalMap,
      emissive: new THREE.Color(0xcce0fa),
      emissiveIntensity: 0.30,
      roughness: 0.48,
      sheen: 0.42,
      sheenColor: new THREE.Color(0xeef6ff),
      side: THREE.DoubleSide,
    })),
    iceRose: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff0ff,
      map: urnBotanicalTex.petalMap,
      emissive: new THREE.Color(0x7cb6f5),
      emissiveIntensity: 0.32,
      roughness: 0.46,
      sheen: 0.44,
      sheenColor: new THREE.Color(0xbae6fd),
      side: THREE.DoubleSide,
    })),
    innerRoseCup: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xb8d4f6,
      map: urnBotanicalTex.petalMap,
      emissive: new THREE.Color(0x4b82cc),
      emissiveIntensity: 0.22,
      roughness: 0.54,
      side: THREE.DoubleSide,
    })),
    roseStamenGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffe9b5,
      emissive: new THREE.Color(0xf0bc54),
      emissiveIntensity: 0.85,
      roughness: 0.26,
    })),
    frostPlumbago: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb4dcff,
      emissive: new THREE.Color(0x5098f8),
      emissiveIntensity: 0.34,
      roughness: 0.38,
      side: THREE.DoubleSide,
    })),
    deepFrostLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b7a6a,
      map: urnBotanicalTex.leafMap,
      bumpMap: urnBotanicalTex.leafBump,
      bumpScale: 0.012,
      emissive: new THREE.Color(0x1f4f46),
      emissiveIntensity: 0.28,
      roughness: 0.44,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    sageFrostLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5b9b8d,
      map: urnBotanicalTex.leafMap,
      bumpMap: urnBotanicalTex.leafBump,
      bumpScale: 0.011,
      emissive: new THREE.Color(0x2d5f5b),
      emissiveIntensity: 0.30,
      roughness: 0.46,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    silverFrostLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8ac4bb,
      map: urnBotanicalTex.leafMap,
      bumpMap: urnBotanicalTex.leafBump,
      bumpScale: 0.011,
      emissive: new THREE.Color(0x41747a),
      emissiveIntensity: 0.34,
      roughness: 0.38,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })),
    votiveGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffe4aa,
      map: amberVotiveTex,
      emissiveMap: amberVotiveTex,
      emissive: new THREE.Color(0xd98a2b),
      emissiveIntensity: 0.42,
      roughness: 0.16,
      metalness: 0.04,
      transparent: true,
      opacity: 0.62,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })),
    flameMat: tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffe49a,
    })),
  };

  // =========================================================================
  // R5-① 唯一贵族午夜茶歇区（合并去重 + 右移至 x = 3.95, z = 1.15，彻底离开发光金色星盘环 > 0.5m！）
  //      车削大理石圆桌 + 两把立体镂空雕花法式圆背软包椅（告别回形针铁丝椅！）+ 蓝金雪瓷茶具 + 烛杯
  // =========================================================================
  const heroTeaSuite = new THREE.Group();
  heroTeaSuite.name = 'balcony_hero_porcelain_tea_suite';
  heroTeaSuite.position.set(3.95, 0, 1.15);
  group.add(heroTeaSuite);

  // 车削雪瓷大理石圆桌台座（LatheGeometry 柱身 + 斜边圆桌面 + 香槟金嵌边）
  const teaPedestalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.30, 0.0),
    new THREE.Vector2(0.28, 0.05),
    new THREE.Vector2(0.19, 0.11),
    new THREE.Vector2(0.105, 0.18),
    new THREE.Vector2(0.075, 0.42),
    new THREE.Vector2(0.120, 0.48),
    new THREE.Vector2(0.072, 0.55),
    new THREE.Vector2(0.095, 0.68),
    new THREE.Vector2(0.24, 0.74),
    new THREE.Vector2(0.58, 0.745),
    new THREE.Vector2(0.60, 0.768),
    new THREE.Vector2(0.58, 0.785),
    new THREE.Vector2(0.002, 0.785),
  ], 32));
  const teaTableMesh = new THREE.Mesh(teaPedestalGeo, mats.snowMarble);
  teaTableMesh.castShadow = true;
  teaTableMesh.receiveShadow = true;
  heroTeaSuite.add(teaTableMesh);

  const teaTableGoldRim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.596, 0.015, 8, 40)),
    mats.gold
  );
  teaTableGoldRim.rotation.x = Math.PI * 0.5;
  teaTableGoldRim.position.y = 0.772;
  const teaFootRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.29, 0.013, 8, 28)),
    mats.gold
  );
  teaFootRing.rotation.x = Math.PI * 0.5;
  teaFootRing.position.y = 0.032;
  heroTeaSuite.add(teaTableGoldRim, teaFootRing);

  heroTeaSuite.add(H.createContactShadowDecal(tracker, {
    w: 1.32,
    d: 1.32,
    opacity: 0.44,
    y: 0.008,
  }));

  // 立体镂空雕花法式路易十六圆背软包椅（象牙白漆金木雕椭圆形框 + 饱满皇家蓝丝绒圆靠垫 + 弧形扶手 + 雕花锥腿，彻底废除双圆环回形针！）
  const frenchLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.017, 0.0),
    new THREE.Vector2(0.020, 0.06),
    new THREE.Vector2(0.015, 0.14),
    new THREE.Vector2(0.024, 0.34),
    new THREE.Vector2(0.028, 0.41),
    new THREE.Vector2(0.022, 0.45),
  ], 12));
  const frenchSeatDomeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.255, 0.0),
    new THREE.Vector2(0.262, 0.032),
    new THREE.Vector2(0.238, 0.064),
    new THREE.Vector2(0.165, 0.082),
    new THREE.Vector2(0.002, 0.088),
  ], 24));
  // 立体倒角椭圆形木雕靠背外框（ExtrudeGeometry 镂空框）
  const medallionOuter = new THREE.Shape();
  medallionOuter.absellipse(0, 0, 0.255, 0.315, 0, Math.PI * 2, false, 0);
  const medallionHole = new THREE.Path();
  medallionHole.absellipse(0, 0, 0.188, 0.246, 0, Math.PI * 2, true, 0);
  medallionOuter.holes.push(medallionHole);
  const medallionFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(medallionOuter, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 2,
    curveSegments: 28,
  }));
  medallionFrameGeo.translate(0, 0, -0.018);

  // 嵌于圆框内的饱满丝绒椭圆形靠背软垫
  const medallionPadGeo = tracker.geo(new THREE.SphereGeometry(0.192, 20, 14));
  // 两侧雕花扶手曲线
  const armCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.23, 0.72, -0.22),
    new THREE.Vector3(-0.27, 0.69, -0.04),
    new THREE.Vector3(-0.25, 0.66, 0.14),
    new THREE.Vector3(-0.22, 0.48, 0.17),
  ]);
  const armCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.23, 0.72, -0.22),
    new THREE.Vector3(0.27, 0.69, -0.04),
    new THREE.Vector3(0.25, 0.66, 0.14),
    new THREE.Vector3(0.22, 0.48, 0.17),
  ]);
  const armGeoL = tracker.geo(new THREE.TubeGeometry(armCurveL, 18, 0.018, 8, false));
  const armGeoR = tracker.geo(new THREE.TubeGeometry(armCurveR, 18, 0.018, 8, false));

  function buildBalconyTeaChair(ox, oz, rotY) {
    const ch = new THREE.Group();
    ch.position.set(ox, 0, oz);
    ch.rotation.y = rotY;

    // 雕花象牙白座框 + 香槟金饰边 + 饱满皇家蓝丝绒圆座垫
    const apron = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.278, 0.272, 0.056, 24)), mats.ivoryWood);
    apron.position.y = 0.455;
    apron.castShadow = true;
    const goldSeatRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.010, 8, 28)), mats.gold);
    goldSeatRim.rotation.x = Math.PI * 0.5;
    goldSeatRim.position.y = 0.480;
    const cushion = new THREE.Mesh(frenchSeatDomeGeo, mats.velvetBlue);
    cushion.position.y = 0.478;

    // 立体法式椭圆形雕花靠背框 + 鎏金内嵌珠边 + 丝绒软包靠背 + 顶部雕金丝带冠饰
    const backGroup = new THREE.Group();
    backGroup.position.set(0, 0.85, -0.245);
    backGroup.rotation.x = -0.10;
    const frame = new THREE.Mesh(medallionFrameGeo, mats.ivoryWood);
    frame.castShadow = true;
    const goldBead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.008, 8, 28)), mats.gold);
    goldBead.scale.set(0.95, 1.24, 1.0);
    goldBead.position.z = 0.022;
    const backPad = new THREE.Mesh(medallionPadGeo, mats.velvetBlue);
    backPad.scale.set(0.97, 1.27, 0.26);
    const crestBow = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.gold);
    crestBow.scale.set(1.55, 0.68, 0.45);
    crestBow.position.set(0, 0.335, 0.01);
    backGroup.add(frame, goldBead, backPad, crestBow);

    // 连接座框与圆背的双立柱 + 优雅弧形扶手
    [-0.17, 0.17].forEach((sx) => {
      const stile = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.020, 0.22, 8)), mats.ivoryWood);
      stile.position.set(sx, 0.56, -0.235);
      stile.rotation.x = -0.10;
      ch.add(stile);
    });
    const armL = new THREE.Mesh(armGeoL, mats.ivoryWood);
    const armR = new THREE.Mesh(armGeoR, mats.ivoryWood);
    const armPadGeo = tracker.geo(new THREE.CapsuleGeometry(0.022, 0.125, 6, 12));
    armPadGeo.rotateX(Math.PI * 0.5);
    const armTrimGeo = tracker.geo(new THREE.TorusGeometry(0.023, 0.0045, 6, 14));
    [-0.265, 0.265].forEach((ax) => {
      const pad = new THREE.Mesh(armPadGeo, mats.velvetBlue);
      pad.scale.set(1.18, 0.72, 1.0);
      pad.position.set(ax, 0.695, -0.02);
      const trimF = new THREE.Mesh(armTrimGeo, mats.gold);
      trimF.position.set(ax, 0.692, 0.044);
      const trimB = new THREE.Mesh(armTrimGeo, mats.gold);
      trimB.position.set(ax, 0.692, -0.084);
      ch.add(pad, trimF, trimB);
    });

    ch.add(apron, goldSeatRim, cushion, backGroup, armL, armR);

    // 四条古典车削锥形雕花腿 + 香槟金铜脚套
    [[-0.185, -0.185], [0.185, -0.185], [-0.185, 0.185], [0.185, 0.185]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(frenchLegGeo, mats.ivoryWood);
      leg.position.set(lx, 0, lz);
      leg.castShadow = true;
      const sabot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.015, 0.055, 10)), mats.gold);
      sabot.position.set(lx, 0.028, lz);
      const rosette = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 10)), mats.gold);
      rosette.rotation.x = Math.PI * 0.5;
      rosette.position.set(lx, 0.455, lz > 0 ? lz + 0.024 : lz - 0.024);
      ch.add(leg, sabot, rosette);
    });
    ch.add(H.createContactShadowDecal(tracker, { w: 0.84, d: 0.84, opacity: 0.40, y: 0.008 }));
    heroTeaSuite.add(ch);
  }
  buildBalconyTeaChair(-0.88, 0.08, 1.15);
  buildBalconyTeaChair(0.88, 0.08, -1.15);

  // 桌面雪瓷蓝金下午茶具组（R9 P0：微收茶具与手记尺度并拉开间距，彻底消除茶盘边缘与手记贴撞！）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.68,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xf0d58c,
    accentBlue: 0x1658eb,
  });
  teaService.traverse((obj) => {
    if (obj.isMesh && obj.material && obj.material.metalness > 0.7) {
      obj.material.color.setHex(0xf0d58c);
      obj.material.emissive = new THREE.Color(0x7c5b1e);
      obj.material.emissiveIntensity = 0.32;
      obj.material.metalness = 0.54;
      obj.material.roughness = 0.28;
    }
  });
  teaService.position.set(-0.13, 0.788, -0.05);
  heroTeaSuite.add(teaService);

  const teaDiary = H.createDetailedBookstack(tracker, {
    count: 2,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.50,
    seed: 19,
    withShadow: true,
  });
  // 覆写雪瓷白/皇家蓝烫金书封与柔和夜色自发光，令桌面手记在月光下优雅醒目
  const diaryCoverMats = [];
  const diaryHandledMats = new Set();
  teaDiary.traverse((obj) => {
    if (!obj.isMesh || !obj.material || obj.material.transparent) return;
    const m = obj.material;
    if (diaryHandledMats.has(m)) return;
    diaryHandledMats.add(m);
    if (m.metalness > 0.7) {
      m.color.setHex(0xf0d58c);
      m.emissive = new THREE.Color(0x8a6724);
      m.emissiveIntensity = 0.28;
      m.metalness = 0.56;
      m.roughness = 0.26;
    } else if (m.map) {
      m.color.setHex(0xfbf8f0);
      m.emissive = new THREE.Color(0xdce6f5);
      m.emissiveIntensity = 0.22;
    } else if (m.roughness >= 0.8) {
      m.color.setHex(0xf6f2e8);
      m.emissive = new THREE.Color(0xcfdcf0);
      m.emissiveIntensity = 0.20;
    } else if (m.color && m.color.getHex() === 0x991b2e) {
      m.color.setHex(0x2563eb);
      m.emissive = new THREE.Color(0x1658eb);
      m.emissiveIntensity = 0.22;
    } else {
      const idx = diaryCoverMats.length;
      diaryCoverMats.push(m);
      if (idx % 2 === 1) {
        m.color.setHex(0xf3f8ff);
        m.emissive = new THREE.Color(0x8eb4e0);
        m.roughness = 0.36;
      } else {
        m.color.setHex(0x1658eb);
        m.emissive = new THREE.Color(0x1e4fc2);
        m.roughness = 0.42;
      }
      m.emissiveIntensity = 0.22;
    }
  });
  teaDiary.position.set(0.34, 0.788, 0.20);
  teaDiary.rotation.y = -0.45;
  heroTeaSuite.add(teaDiary);

  // 桌面暖琥珀渐变玻璃防风烛杯与互动暖金茶光柔晕（告别死白方块）
  const votive = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.036, 0.095, 16)), mats.votiveGlass);
  votive.position.set(0.06, 0.835, -0.34);
  const votiveBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.041, 0.012, 16)), mats.gold);
  votiveBase.position.set(0.06, 0.793, -0.34);
  const votiveRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.0035, 6, 18)), mats.gold);
  votiveRim.rotation.x = Math.PI * 0.5;
  votiveRim.position.set(0.06, 0.882, -0.34);
  const votiveFlame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.014, 0.038, 8)), mats.flameMat);
  votiveFlame.position.set(0.06, 0.848, -0.34);
  heroTeaSuite.add(votiveBase, votive, votiveRim, votiveFlame);

  const teaPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffdf9a,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const teaPulseHalo = new THREE.Sprite(teaPulseMat);
  teaPulseHalo.position.set(0.04, 1.02, -0.06);
  teaPulseHalo.scale.set(1.15, 1.05, 1);
  heroTeaSuite.add(teaPulseHalo);

  updaters.push((dt, elapsed) => {
    teaService.update(elapsed);
    teaDiary.update(elapsed);
    votiveFlame.scale.y = 0.88 + 0.18 * Math.sin(elapsed * 9.2);
  });

  // =========================================================================
  // R5-② 英雄级核心道具组：象牙雪瓷白漆木 + 香槟金雕花线脚 + 温润浅胡桃嵌板观星矮案（位于 -2.30, 0, 1.95，错开后方望远镜三脚架）
  // =========================================================================
  const starDeskGroup = new THREE.Group();
  starDeskGroup.name = 'balcony_hero_starchart_desk';
  starDeskGroup.position.set(-2.30, 0, 1.95);
  starDeskGroup.rotation.y = 0.16;
  group.add(starDeskGroup);

  // 双弧形倒角象牙雪瓷白漆木观星矮案 + 温润浅胡桃嵌板 + 雪瓷大理石面 + 香槟金雕花桌裙线脚
  const deskW = 1.44;
  const deskD = 0.68;
  const deskH = 0.78;
  function makeSalonTopGeo(wHalf, dVal, thick, bevel) {
    const sh = new THREE.Shape();
    const r = dVal * 0.5;
    const straight = Math.max(0.06, wHalf - r);
    sh.moveTo(-straight, -r);
    sh.lineTo(straight, -r);
    sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    sh.lineTo(-straight, r);
    sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    sh.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 20,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  const deskTop = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5, deskD, 0.044, 0.015), mats.deskIvoryTop);
  deskTop.name = 'starchart_desk_ivory_top';
  deskTop.position.y = deskH - 0.014;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  const deskWalnutBorder = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.032, deskD - 0.032, 0.012, 0.004), mats.walnut);
  deskWalnutBorder.position.y = deskH - 0.005;
  const deskInlay = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.068, deskD - 0.068, 0.010, 0.004), mats.deskMarbleTop);
  deskInlay.name = 'starchart_desk_marble_top';
  deskInlay.position.y = deskH - 0.001;
  const deskApron = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.07, deskD - 0.08, 0.056, 0.006), mats.ivoryWood);
  deskApron.position.y = deskH - 0.058;
  const deskApronPanel = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.064, deskD - 0.074, 0.022, 0.003), mats.walnut);
  deskApronPanel.position.y = deskH - 0.074;
  const deskGoldBead = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.060, deskD - 0.070, 0.013, 0.003), mats.gold);
  deskGoldBead.position.y = deskH - 0.112;
  const deskShelf = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.16, deskD - 0.16, 0.022, 0.005), mats.ivoryWood);
  deskShelf.position.y = 0.21;
  const deskShelfGoldTrim = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.184, deskD - 0.184, 0.009, 0.002), mats.gold);
  deskShelfGoldTrim.position.y = 0.216;
  const deskShelfInlay = new THREE.Mesh(makeSalonTopGeo(deskW * 0.5 - 0.20, deskD - 0.20, 0.009, 0.002), mats.walnut);
  deskShelfInlay.position.y = 0.219;
  starDeskGroup.add(deskTop, deskWalnutBorder, deskInlay, deskApron, deskApronPanel, deskGoldBead, deskShelf, deskShelfGoldTrim, deskShelfInlay);

  // 象牙雪瓷白漆巴洛克车削雕花宝瓶桌腿（与右侧茶椅雪瓷贵族语言完全统一 + 香槟金脚套与卷草托架）
  const deskLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.032, 0.035),
    new THREE.Vector2(0.022, 0.085),
    new THREE.Vector2(0.042, 0.165),
    new THREE.Vector2(0.026, 0.245),
    new THREE.Vector2(0.034, 0.36),
    new THREE.Vector2(0.050, 0.48),
    new THREE.Vector2(0.036, 0.57),
    new THREE.Vector2(0.046, 0.65),
    new THREE.Vector2(0.038, 0.72),
  ], 16));
  const ferruleGeo = tracker.geo(new THREE.TorusGeometry(0.042, 0.007, 8, 18));
  ferruleGeo.rotateX(Math.PI * 0.5);
  const legBracketCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.52, 0),
    new THREE.Vector3(0.075, 0.56, 0),
    new THREE.Vector3(0.115, 0.65, 0),
    new THREE.Vector3(0.14, 0.69, 0),
  ]);
  const legBracketGeo = tracker.geo(new THREE.TubeGeometry(legBracketCurve, 12, 0.009, 6, false));

  [[-0.44, -0.21], [0.44, -0.21], [-0.44, 0.21], [0.44, 0.21]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(deskLegGeo, mats.ivoryWood);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    // 紧贴 0.026-0.028m 桌腿踝部，零空气缝隙
    const f1 = new THREE.Mesh(ferruleGeo, mats.gold);
    f1.scale.setScalar(0.64);
    f1.position.set(lx, 0.055, lz);
    const f2 = new THREE.Mesh(ferruleGeo, mats.gold);
    f2.scale.setScalar(1.06);
    f2.position.set(lx, 0.48, lz);
    const f3 = new THREE.Mesh(ferruleGeo, mats.gold);
    f3.position.set(lx, 0.64, lz);
    const br = new THREE.Mesh(legBracketGeo, mats.gold);
    br.position.set(lx, 0, lz);
    br.rotation.y = lx < 0 ? 0 : Math.PI;
    const legSh = H.createContactShadowDecal(tracker, { w: 0.14, d: 0.14, opacity: 0.42, y: 0.009, shape: 'oval', color: 0x0b1020 });
    legSh.position.set(lx, 0.009, lz);
    starDeskGroup.add(leg, f1, f2, f3, br, legSh);
  });

  // （已移除下层实心板上孤立的金色八面体小陀螺饰件，保持胡桃木嵌板净洁）

  starDeskGroup.add(H.createContactShadowDecal(tracker, {
    w: deskW + 0.34,
    d: deskD + 0.34,
    opacity: 0.42,
    y: 0.008,
  }));

  // 展开的北境星图羊皮纸卷轴 + 两端浅胡桃卷轴木柄与亮黄铜端帽 + 冰晶镇纸
  const scrollGeo = tracker.geo(new THREE.PlaneGeometry(0.64, 0.42, 16, 4));
  scrollGeo.rotateX(-Math.PI * 0.5);
  const sPos = scrollGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const sx = sPos.getX(i);
    const edgeCurl = Math.pow(Math.abs(sx) / 0.32, 3.0) * 0.022;
    sPos.setY(i, 0.006 + edgeCurl);
  }
  sPos.needsUpdate = true;
  scrollGeo.computeVertexNormals();
  const scrollMesh = new THREE.Mesh(scrollGeo, mats.scrollPaper);
  scrollMesh.position.set(-0.08, deskH + 0.003, 0.02);
  scrollMesh.rotation.y = 0.08;
  starDeskGroup.add(scrollMesh);

  const rollerGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 12));
  rollerGeo.rotateX(Math.PI * 0.5);
  const knobGeo = tracker.geo(new THREE.SphereGeometry(0.028, 10, 8));
  [-0.33, 0.33].forEach((rx) => {
    const roller = new THREE.Mesh(rollerGeo, mats.walnut);
    roller.position.set(-0.08 + rx, deskH + 0.026, 0.02);
    const k1 = new THREE.Mesh(knobGeo, mats.brass);
    k1.position.set(-0.08 + rx, deskH + 0.026, -0.22);
    const k2 = new THREE.Mesh(knobGeo, mats.brass);
    k2.position.set(-0.08 + rx, deskH + 0.026, 0.26);
    starDeskGroup.add(roller, k1, k2);
  });

  // 稳稳压在羊皮纸卷轴一角的黄铜包边半圆冰晶穹顶镇纸（y = deskH + 0.008 零悬空，彻底取代悬浮裸八面体！）
  const crystalWeight = new THREE.Group();
  crystalWeight.position.set(0.18, deskH + 0.008, 0.16);
  const paperweightBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.054, 0.009),
    new THREE.Vector2(0.050, 0.015),
    new THREE.Vector2(0.044, 0.017),
    new THREE.Vector2(0.043, 0.008),
    new THREE.Vector2(0.002, 0.008),
  ], 24));
  const paperweightRim = new THREE.Mesh(paperweightBaseGeo, mats.brass);
  const paperweightBead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.051, 0.0038, 8, 24)), mats.gold);
  paperweightBead.rotation.x = Math.PI * 0.5;
  paperweightBead.position.y = 0.0135;
  const paperweightDome = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.047, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    mats.iceCrystal
  );
  paperweightDome.scale.set(1.0, 0.78, 1.0);
  paperweightDome.position.y = 0.010;
  const crystalStarInlay = new THREE.Group();
  crystalStarInlay.position.y = 0.013;
  const starBarA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 0.004, 0.008)), mats.gold);
  const starBarB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.008, 0.004, 0.044)), mats.gold);
  crystalStarInlay.add(starBarA, starBarB);
  crystalWeight.add(paperweightRim, paperweightBead, paperweightDome, crystalStarInlay);
  starDeskGroup.add(crystalWeight);

  // 精密机械发条浑天寻星仪（阶梯蓝钢 #232D3F + 拉丝古黄铜 #C2A054 底座、真倒角啮合齿轮组、
  // 交替黄铜/蓝钢带径向刻度凸耳常平架环、中央主轴、测地线金属笼包覆暖金日核与极细行星轨道）
  const astrolabe = new THREE.Group();
  astrolabe.name = 'balcony_precision_orrery';
  astrolabe.position.set(0.46, deskH + 0.002, -0.06);
  astrolabe.rotation.y = -0.34;

  // 1) 接地阴影 + 阶梯深蓝钢/拉丝古黄铜双阶精密机座 + 8 枚六角铜螺栓
  astrolabe.add(H.createContactShadowDecal(tracker, { w: 0.30, d: 0.30, opacity: 0.38, y: 0.0035 }));
  const bluedPlinthGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.132, 0.0),
    new THREE.Vector2(0.132, 0.008),
    new THREE.Vector2(0.126, 0.015),
    new THREE.Vector2(0.122, 0.022),
    new THREE.Vector2(0.002, 0.022),
  ], 32));
  const bluedPlinthMesh = new THREE.Mesh(bluedPlinthGeo, mats.orreryBluedSteel);
  bluedPlinthMesh.castShadow = true;
  bluedPlinthMesh.receiveShadow = true;

  const brassDeckGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.021),
    new THREE.Vector2(0.119, 0.021),
    new THREE.Vector2(0.118, 0.030),
    new THREE.Vector2(0.113, 0.036),
    new THREE.Vector2(0.002, 0.036),
  ], 32));
  const brassDeckMesh = new THREE.Mesh(brassDeckGeo, mats.orreryAntiqueBrass);
  brassDeckMesh.castShadow = true;
  brassDeckMesh.receiveShadow = true;

  const deckInsetRing = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.104, 0.0028, 8, 36)),
    mats.orreryBluedSteel
  );
  deckInsetRing.rotation.x = Math.PI * 0.5;
  deckInsetRing.position.y = 0.0365;

  const hexBoltGeo = tracker.geo(new THREE.CylinderGeometry(0.0044, 0.0044, 0.007, 6));
  const hexBoltInst = new THREE.InstancedMesh(hexBoltGeo, mats.orreryPolishedBrass, 8);
  const boltDummy = new THREE.Object3D();
  for (let bi = 0; bi < 8; bi++) {
    const ba = (bi / 8) * Math.PI * 2 + Math.PI / 8;
    boltDummy.position.set(Math.cos(ba) * 0.111, 0.038, -Math.sin(ba) * 0.111);
    boltDummy.rotation.set(0, ba, 0);
    boltDummy.scale.set(1, 1, 1);
    boltDummy.updateMatrix();
    hexBoltInst.setMatrixAt(bi, boltDummy.matrix);
  }
  hexBoltInst.instanceMatrix.needsUpdate = true;

  // 中央蓝钢轴承套筒 + 弧形蓝钢 U 型摇篮支臂（精确托接最外圈子午环下枢）
  const centerBushingGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.004, 0.035),
    new THREE.Vector2(0.024, 0.035),
    new THREE.Vector2(0.022, 0.048),
    new THREE.Vector2(0.015, 0.068),
    new THREE.Vector2(0.017, 0.088),
    new THREE.Vector2(0.012, 0.104),
    new THREE.Vector2(0.004, 0.106),
  ], 18));
  const centerBushing = new THREE.Mesh(centerBushingGeo, mats.orreryBluedSteel);
  centerBushing.castShadow = true;
  centerBushing.receiveShadow = true;

  const yokeArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.034, 0.092),
    new THREE.Vector3(0, 0.072, 0.084),
    new THREE.Vector3(0, 0.104, 0.046),
    new THREE.Vector3(0, 0.110, 0.0),
    new THREE.Vector3(0, 0.104, -0.046),
    new THREE.Vector3(0, 0.072, -0.084),
    new THREE.Vector3(0, 0.034, -0.092),
  ]);
  const yokeArchMesh = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(yokeArchCurve, 24, 0.0068, 10, false)),
    mats.orreryBluedSteel
  );
  yokeArchMesh.castShadow = true;
  yokeArchMesh.receiveShadow = true;
  const yokeCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.012, 0.010, 12));
  const yokeFootF = new THREE.Mesh(yokeCollarGeo, mats.orreryPolishedBrass);
  yokeFootF.position.set(0, 0.039, 0.092);
  const yokeFootB = new THREE.Mesh(yokeCollarGeo, mats.orreryPolishedBrass);
  yokeFootB.position.set(0, 0.039, -0.092);
  astrolabe.add(bluedPlinthMesh, brassDeckMesh, deckInsetRing, hexBoltInst, centerBushing, yokeArchMesh, yokeFootF, yokeFootB);

  // 2) 精密倒角啮合齿轮传动组（同模数 m = 0.0045，精确节圆中心距 + 反向啮合角速比，零齿穿插）
  const orreryGears = [];
  const orreryMod = 0.0045;
  const gearGap = 0.0014;
  const arborShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.0052, 0.0058, 0.034, 10));
  const arborCapGeo = tracker.geo(new THREE.CylinderGeometry(0.0074, 0.0074, 0.0045, 10));

  const mainGearZ = 24;
  const mainGearPitch = (orreryMod * mainGearZ) * 0.5;
  const mainGearMesh = new THREE.Mesh(
    createClockworkGearGeo(THREE, tracker, {
      teeth: mainGearZ,
      pitchR: mainGearPitch,
      thickness: 0.0105,
      bevel: 0.0012,
      boreR: 0.014,
      holeCount: 6,
      holeR: 0.0078,
      holeOrbitR: 0.032,
    }),
    mats.orreryAntiqueBrass
  );
  mainGearMesh.position.set(0, 0.045, 0);
  mainGearMesh.castShadow = true;
  mainGearMesh.receiveShadow = true;
  astrolabe.add(mainGearMesh);
  orreryGears.push({ mesh: mainGearMesh, ratio: 1.0, phase: 0 });

  const stage1Specs = [
    { teeth: 12, phi: -2.26, mat: mats.orreryAntiqueBrass, arborMat: mats.orreryBluedSteel, holes: 0 },
    { teeth: 14, phi: -0.60, mat: mats.orreryAntiqueBrass, arborMat: mats.orreryBluedSteel, holes: 4 },
    { teeth: 12, phi: 2.18, mat: mats.orreryBluedSteel, arborMat: mats.orreryPolishedBrass, holes: 0 },
  ];
  for (let gi = 0; gi < stage1Specs.length; gi++) {
    const gs = stage1Specs[gi];
    const pR = (orreryMod * gs.teeth) * 0.5;
    const dist = mainGearPitch + pR + gearGap;
    const gx = Math.cos(gs.phi) * dist;
    const gz = -Math.sin(gs.phi) * dist;
    const gMesh = new THREE.Mesh(
      createClockworkGearGeo(THREE, tracker, {
        teeth: gs.teeth,
        pitchR: pR,
        thickness: 0.010,
        bevel: 0.0011,
        boreR: 0.0056,
        holeCount: gs.holes,
        holeR: 0.0042,
        holeOrbitR: pR * 0.56,
      }),
      gs.mat
    );
    gMesh.position.set(gx, 0.045, gz);
    gMesh.castShadow = true;
    gMesh.receiveShadow = true;
    const shaft = new THREE.Mesh(arborShaftGeo, gs.arborMat);
    shaft.position.set(gx, 0.044, gz);
    const cap = new THREE.Mesh(arborCapGeo, mats.orreryPolishedBrass);
    cap.position.set(gx, 0.056, gz);
    astrolabe.add(gMesh, shaft, cap);
    const ratio = -(mainGearZ / gs.teeth);
    const phase = gs.phi + Math.PI - Math.PI / gs.teeth + (mainGearZ / gs.teeth) * gs.phi;
    gMesh.rotation.y = phase;
    orreryGears.push({ mesh: gMesh, ratio, phase });
  }

  // 二阶上层蓝钢同轴驱动轮 + 偏心黄铜擒纵副齿轮（y = 0.064）
  const upperMainZ = 16;
  const upperMainPitch = (orreryMod * upperMainZ) * 0.5;
  const upperMainMesh = new THREE.Mesh(
    createClockworkGearGeo(THREE, tracker, {
      teeth: upperMainZ,
      pitchR: upperMainPitch,
      thickness: 0.0085,
      bevel: 0.0010,
      boreR: 0.011,
      holeCount: 4,
      holeR: 0.0046,
      holeOrbitR: 0.021,
    }),
    mats.orreryBluedSteel
  );
  upperMainMesh.position.set(0, 0.064, 0);
  upperMainMesh.castShadow = true;
  upperMainMesh.receiveShadow = true;
  astrolabe.add(upperMainMesh);
  orreryGears.push({ mesh: upperMainMesh, ratio: 1.0, phase: 0.25 });

  const escZ = 10;
  const escPitch = (orreryMod * escZ) * 0.5;
  const escPhi = 0.94;
  const escDist = upperMainPitch + escPitch + gearGap;
  const escX = Math.cos(escPhi) * escDist;
  const escZPos = -Math.sin(escPhi) * escDist;
  const escMesh = new THREE.Mesh(
    createClockworkGearGeo(THREE, tracker, {
      teeth: escZ,
      pitchR: escPitch,
      thickness: 0.0085,
      bevel: 0.0010,
      boreR: 0.0046,
    }),
    mats.orreryPolishedBrass
  );
  escMesh.position.set(escX, 0.064, escZPos);
  escMesh.castShadow = true;
  escMesh.receiveShadow = true;
  const escPost = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.0048, 0.0062, 0.044, 10)),
    mats.orreryBluedSteel
  );
  escPost.position.set(escX, 0.056, escZPos);
  astrolabe.add(escMesh, escPost);
  const escRatio = -(upperMainZ / escZ);
  const escPhase = escPhi + Math.PI - Math.PI / escZ + (upperMainZ / escZ) * (escPhi - 0.25);
  escMesh.rotation.y = escPhase;
  orreryGears.push({ mesh: escMesh, ratio: escRatio, phase: escPhase });

  // 3) 四层交替古黄铜/深蓝钢带径向刻度凸耳精密常平架环 + 黄铜枢轴销钉 + 中央黄铜贯通主轴
  const orreryCenterY = 0.270;
  const gimbalPinGeo = tracker.geo(new THREE.CylinderGeometry(0.0034, 0.0034, 0.028, 8));

  // Ring 1（最外固定子午刻度环 · 拉丝古黄铜 #C2A054）
  const astroOuterRing = buildClockworkGimbalRing(THREE, tracker, {
    rInner: 0.155,
    rOuter: 0.168,
    depth: 0.015,
    bevel: 0.0014,
    mat: mats.orreryAntiqueBrass,
    lugMat: mats.orreryPolishedBrass,
    tickCount: 48,
    majorEvery: 6,
  });
  astroOuterRing.position.y = orreryCenterY;

  // 顶/底黄铜子午轴套与精车顶饰尖帽 + 中央垂直主轴
  const centralSpindle = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.0032, 0.0038, 0.435, 10)),
    mats.orreryPolishedBrass
  );
  centralSpindle.position.y = 0.255;
  centralSpindle.castShadow = true;
  const topCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.0095, 0.012, 0.018, 12)),
    mats.orreryBluedSteel
  );
  topCollar.position.y = orreryCenterY + 0.168;
  const topFinial = new THREE.Mesh(
    tracker.geo(new THREE.ConeGeometry(0.0068, 0.024, 10)),
    mats.orreryPolishedBrass
  );
  topFinial.position.y = orreryCenterY + 0.189;
  const botClampCollar = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.012, 0.013, 0.016, 12)),
    mats.orreryPolishedBrass
  );
  botClampCollar.position.y = orreryCenterY - 0.162;

  // Ring 2（外常平架环 · 深蓝钢 #232D3F，绕 Y 轴进动）
  const astroPivot = new THREE.Group();
  astroPivot.position.y = orreryCenterY;
  const astroOuterGimbal = buildClockworkGimbalRing(THREE, tracker, {
    rInner: 0.128,
    rOuter: 0.139,
    depth: 0.013,
    bevel: 0.0013,
    mat: mats.orreryBluedSteel,
    lugMat: mats.orreryBluedSteel,
    tickCount: 40,
    majorEvery: 5,
  });
  astroOuterGimbal.rotation.y = Math.PI * 0.28;
  [-1, 1].forEach((sgn) => {
    const pin = new THREE.Mesh(gimbalPinGeo, mats.orreryPolishedBrass);
    pin.position.set(0, sgn * 0.146, 0);
    astroPivot.add(pin);
  });
  astroPivot.add(astroOuterGimbal);

  // Ring 3（中黄道刻度环 · 拉丝古黄铜 #C2A054，斜倾嵌套于 Ring 2 内）
  const astroEcliptic = new THREE.Group();
  astroEcliptic.rotation.set(0.36, 0.62, 0);
  const astroMidRing = buildClockworkGimbalRing(THREE, tracker, {
    rInner: 0.102,
    rOuter: 0.112,
    depth: 0.012,
    bevel: 0.0012,
    mat: mats.orreryAntiqueBrass,
    lugMat: mats.orreryPolishedBrass,
    tickCount: 36,
    majorEvery: 6,
  });
  [-1, 1].forEach((sgn) => {
    const pin = new THREE.Mesh(gimbalPinGeo, mats.orreryPolishedBrass);
    pin.rotation.z = Math.PI * 0.5;
    pin.position.set(sgn * 0.120, 0, 0);
    astroEcliptic.add(pin);
  });
  astroEcliptic.add(astroMidRing);
  astroPivot.add(astroEcliptic);

  // Ring 4（内赤道刻度环 · 深蓝钢 #232D3F，斜倾嵌套于 Ring 3 内）
  const astroInnerPivot = new THREE.Group();
  astroInnerPivot.rotation.set(-0.44, -0.45, 0.30);
  const astroInnerRing = buildClockworkGimbalRing(THREE, tracker, {
    rInner: 0.078,
    rOuter: 0.087,
    depth: 0.010,
    bevel: 0.0010,
    mat: mats.orreryBluedSteel,
    lugMat: mats.orreryPolishedBrass,
    tickCount: 32,
    majorEvery: 4,
  });
  [-1, 1].forEach((sgn) => {
    const pin = new THREE.Mesh(gimbalPinGeo, mats.orreryPolishedBrass);
    pin.scale.set(0.85, 0.78, 0.85);
    pin.position.set(0, sgn * 0.094, 0);
    astroInnerPivot.add(pin);
  });
  astroInnerPivot.add(astroInnerRing);
  astroEcliptic.add(astroInnerPivot);

  // 4) 中央暖金发光太阳球 + 精密深蓝钢测地线金属球笼 + 3 道发丝级行星轨道与微缩行星
  const orrerySunCore = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.0275, 20, 14)),
    mats.orrerySunGold
  );
  orrerySunCore.position.y = orreryCenterY;
  const orrerySunCage = buildGeodesicSunCage(THREE, tracker, 0.0328, 0.00105, 0.0016, mats.orreryCageSteel);
  orrerySunCage.position.y = orreryCenterY;

  const orreryPlanets = [];
  const orbitSpecs = [
    { r: 0.044, tube: 0.00095, rx: 0.24, rz: -0.18, pR: 0.0046, mat: mats.orreryBluedSteel, speed: 1.05, phase: 0.4, ringed: false, moon: false },
    { r: 0.056, tube: 0.00105, rx: -0.32, rz: 0.22, pR: 0.0066, mat: mats.orreryAntiqueBrass, speed: -0.68, phase: 2.2, ringed: true, moon: false },
    { r: 0.068, tube: 0.00110, rx: 0.40, rz: 0.30, pR: 0.0056, mat: mats.orreryPolishedBrass, speed: 0.46, phase: 4.1, ringed: false, moon: true },
  ];
  for (let oi = 0; oi < orbitSpecs.length; oi++) {
    const os = orbitSpecs[oi];
    const orbitGroup = new THREE.Group();
    orbitGroup.position.y = orreryCenterY;
    orbitGroup.rotation.set(os.rx, 0, os.rz);
    const rail = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(os.r, os.tube, 6, 40)),
      mats.orreryPolishedBrass
    );
    rail.rotation.x = Math.PI * 0.5;
    orbitGroup.add(rail);

    const carrier = new THREE.Group();
    carrier.rotation.y = os.phase;
    const pMesh = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(os.pR, 12, 10)), os.mat);
    pMesh.position.set(os.r, 0, 0);
    carrier.add(pMesh);
    if (os.ringed) {
      const pRing = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(os.pR * 1.75, 0.0011, 6, 20)),
        mats.orreryPolishedBrass
      );
      pRing.rotation.set(Math.PI * 0.38, 0.2, 0.28);
      pRing.position.set(os.r, 0, 0);
      carrier.add(pRing);
    }
    if (os.moon) {
      const mArm = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.0006, 0.0006, 0.012, 5)),
        mats.orreryPolishedBrass
      );
      mArm.rotation.z = Math.PI * 0.5;
      mArm.position.set(os.r + 0.006, 0.002, 0);
      const moonMesh = new THREE.Mesh(
        tracker.geo(new THREE.SphereGeometry(0.0024, 8, 6)),
        mats.orreryBluedSteel
      );
      moonMesh.position.set(os.r + 0.0115, 0.002, 0);
      carrier.add(mArm, moonMesh);
    }
    orbitGroup.add(carrier);
    astrolabe.add(orbitGroup);
    orreryPlanets.push({ carrier, speed: os.speed, phase: os.phase });
  }

  astrolabe.add(
    astroOuterRing, centralSpindle, topCollar, topFinial, botClampCollar,
    astroPivot, orrerySunCore, orrerySunCage
  );
  starDeskGroup.add(astrolabe);

  // 便携黄铜单筒观星小镜（移至卷轴前方净空位，与左木轴柄保持 >= 0.06m 净距）
  const spyglass = new THREE.Group();
  spyglass.position.set(-0.12, deskH + 0.030, 0.27);
  spyglass.rotation.y = 0.06;
  const spTube1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.024, 0.24, 14)), mats.brass);
  spTube1.rotation.z = Math.PI * 0.5;
  const spTube2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.018, 0.18, 12)), mats.gold);
  spTube2.rotation.z = Math.PI * 0.5;
  spTube2.position.x = 0.18;
  const spBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.027, 0.005, 6, 14)), mats.gold);
  spBand.rotation.y = Math.PI * 0.5;
  spBand.position.x = 0.08;
  spyglass.add(spTube1, spTube2, spBand);
  starDeskGroup.add(spyglass);

  // 案头观星手札书叠（H.createDetailedBookstack）
  const astroBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.46,
    seed: 31,
    withShadow: true,
  });
  astroBooks.position.set(-0.48, deskH + 0.002, -0.14);
  astroBooks.rotation.y = 0.28;
  starDeskGroup.add(astroBooks);

  // 互动银蓝星芒柔光晕
  const scrollPulseMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const scrollPulseHalo = new THREE.Sprite(scrollPulseMat);
  scrollPulseHalo.position.set(0.04, deskH + 0.36, 0.02);
  scrollPulseHalo.scale.set(1.45, 1.15, 1);
  starDeskGroup.add(scrollPulseHalo);

  // =========================================================================
  // R5-③ 雪瓷石座 + 亮银青铁艺（#4a6288）+ 香槟金卷草雕花直立八角宫灯
  //      全部摆于前景柱/帷幔完全不遮挡且不挡城堡与画架的净空位（x = ±7.35, z = -2.18 与 x = ±11.4, z = -2.15）
  //      全三层合计新增 PointLight 严格 <= 2（仅两盏主翼灯柱在非软渲染下启用）
  // =========================================================================
  const lanternPosts = [];
  const lanternGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.180, 0.128, 0.38, 8));
  const lanternRibGeo = tracker.geo(new THREE.CylinderGeometry(0.0145, 0.0135, 0.41, 8));
  const lanternOuterIronRibGeo = tracker.geo(new THREE.CylinderGeometry(0.0095, 0.009, 0.41, 6));
  const lanternWaistGoldGeo = tracker.geo(new THREE.TorusGeometry(0.168, 0.011, 8, 24));
  lanternWaistGoldGeo.rotateX(Math.PI * 0.5);
  const lanternWaistIronGeo = tracker.geo(new THREE.TorusGeometry(0.174, 0.0085, 8, 24));
  lanternWaistIronGeo.rotateX(Math.PI * 0.5);
  const lanternCandleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.042),
    new THREE.Vector2(0.028, -0.032),
    new THREE.Vector2(0.040, -0.004),
    new THREE.Vector2(0.033, 0.032),
    new THREE.Vector2(0.017, 0.068),
    new THREE.Vector2(0.005, 0.095),
    new THREE.Vector2(0.001, 0.108),
  ], 10));
  const lanternCradleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.092, 0.02),
    new THREE.Vector2(0.172, 0.105),
    new THREE.Vector2(0.148, 0.138),
  ], 8));
  const lanternHoodGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.19, 0.08),
    new THREE.Vector2(0.115, 0.18),
    new THREE.Vector2(0.048, 0.25),
    new THREE.Vector2(0.018, 0.34),
    new THREE.Vector2(0.002, 0.39),
  ], 8));
  const lanternPorcelainPedestalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.27, 0.0),
    new THREE.Vector2(0.26, 0.09),
    new THREE.Vector2(0.205, 0.18),
    new THREE.Vector2(0.22, 0.24),
    new THREE.Vector2(0.165, 0.44),
    new THREE.Vector2(0.195, 0.52),
    new THREE.Vector2(0.155, 0.56),
    new THREE.Vector2(0.002, 0.56),
  ], 16));

  function buildNobleLanternPost(lc) {
    const g = new THREE.Group();
    g.name = 'balcony_standing_lantern_' + (lc.x < 0 ? 'L' : 'R') + '_' + Math.abs(Math.round(lc.x));
    g.position.set(lc.x, 0, lc.z);
    g.rotation.y = lc.rotY;

    const h = lc.h;
    // 1. 雕刻雪瓷石座底座（明亮优雅，彻底告别煤球底座）
    const plinthMesh = new THREE.Mesh(lanternPorcelainPedestalGeo, mats.snowMarble);
    plinthMesh.castShadow = true;
    plinthMesh.receiveShadow = true;
    g.add(plinthMesh);

    // 2. 亮银青铁艺直立修长柱身（y = 0.52..h）
    const shaftProfile = [
      new THREE.Vector2(0.135, 0.52),
      new THREE.Vector2(0.105, 0.64),
      new THREE.Vector2(0.078, 0.78),
      new THREE.Vector2(0.062, h * 0.58),
      new THREE.Vector2(0.086, h * 0.61),
      new THREE.Vector2(0.056, h * 0.64),
      new THREE.Vector2(0.050, h - 0.28),
      new THREE.Vector2(0.105, h - 0.16),
      new THREE.Vector2(0.138, h - 0.08),
      new THREE.Vector2(0.086, h - 0.02),
      new THREE.Vector2(0.002, h),
    ];
    const postMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(shaftProfile, 16)), mats.wroughtIron);
    postMesh.castShadow = true;
    g.add(postMesh);

    // 香槟金柱座压环、腰环与柱头冠环
    [0.09, 0.54, h * 0.61, h - 0.11].forEach((ry, ri) => {
      const r = ri === 0 ? 0.265 : ri === 1 ? 0.195 : ri === 2 ? 0.090 : 0.140;
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(r, 0.015, 8, 20)), mats.gold);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = ry;
      g.add(ring);
    });

    // 四向对称巴洛克香槟金卷草托耳（托起直立宫灯头，绝无“淋浴花洒”弯头）
    for (let k = 0; k < 4; k++) {
      const ear = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.055, h - 0.34, 0),
          new THREE.Vector3(0.195, h - 0.22, 0),
          new THREE.Vector3(0.155, h - 0.04, 0),
        ]), 12, 0.012, 6, false)),
        mats.gold
      );
      ear.rotation.y = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      g.add(ear);
    }

    // 八角香槟金宝盖与加粗香槟金/深铁双层雕花灯骨 + 控曝暖琥珀渐变琉璃直立宫灯头（emissiveIntensity 严格 <= 0.88）
    const head = new THREE.Group();
    head.position.set(0, h + 0.01, 0);
    const cradle = new THREE.Mesh(lanternCradleGeo, mats.lanternChampagneRib);
    const hood = new THREE.Mesh(lanternHoodGeo, mats.gold);
    hood.position.y = 0.50;
    const hoodCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.017, 8, 20)), mats.lanternDarkIron);
    hoodCollar.rotation.x = Math.PI * 0.5;
    hoodCollar.position.y = 0.50;
    const lowerCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.144, 0.014, 8, 20)), mats.lanternDarkIron);
    lowerCollar.rotation.x = Math.PI * 0.5;
    lowerCollar.position.y = 0.125;
    const waistGoldBand = new THREE.Mesh(lanternWaistGoldGeo, mats.lanternChampagneRib);
    waistGoldBand.position.y = 0.31;
    const waistIronBand = new THREE.Mesh(lanternWaistIronGeo, mats.lanternDarkIron);
    waistIronBand.position.y = 0.31;
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 0)), mats.gold);
    finial.scale.set(0.85, 1.55, 0.85);
    finial.position.y = 0.91;

    const shadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf0c982,
      map: standingLanternAmberTex,
      emissiveMap: standingLanternAmberTex,
      emissive: new THREE.Color(0xe49636),
      emissiveIntensity: 0.54,
      roughness: 0.38,
      metalness: 0.04,
      clearcoat: 0.38,
      clearcoatRoughness: 0.34,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    }));
    shadeMat.userData = { isStandingLanternGlow: true };
    const glassPane = new THREE.Mesh(lanternGlassGeo, shadeMat);
    glassPane.position.y = 0.31;

    const candleMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffd882,
      emissive: new THREE.Color(0xed9d30),
      emissiveIntensity: 0.74,
      roughness: 0.24,
      metalness: 0.02,
    }));
    candleMat.userData = { isStandingLanternGlow: true };
    const innerCandle = new THREE.Mesh(lanternCandleGeo, candleMat);
    innerCandle.position.y = 0.27;

    head.add(cradle, hood, hoodCollar, lowerCollar, waistGoldBand, waistIronBand, finial, glassPane, innerCandle);
    // 加粗 8 根香槟金主竖棂 + 外覆深铁高对比轮廓细肋（严防发光玻璃吃掉竖棂）
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const rib = new THREE.Mesh(lanternRibGeo, mats.lanternChampagneRib);
      rib.position.set(ca * 0.164, 0.31, sa * 0.164);
      rib.rotation.z = -ca * 0.12;
      rib.rotation.x = sa * 0.12;
      const outerIronRib = new THREE.Mesh(lanternOuterIronRibGeo, mats.lanternDarkIron);
      outerIronRib.position.set(ca * 0.175, 0.31, sa * 0.175);
      outerIronRib.rotation.z = -ca * 0.12;
      outerIronRib.rotation.x = sa * 0.12;
      head.add(rib, outerIronRib);
    }

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xf2b454,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.31;
    halo.scale.set(1.12, 1.12, 1);
    head.add(halo);

    let light = null;
    if (lc.withLight) {
      light = new THREE.PointLight(0xffc978, 1.55, 12, 1.65);
      light.position.set(0, 0.28, 0.34);
      head.add(light);
    }

    g.add(head);
    g.add(H.createContactShadowDecal(tracker, { w: 1.02, d: 1.02, opacity: 0.40, y: 0.008 }));
    group.add(g);

    return {
      update(elapsed, env) {
        const night = env ? (env.nightFactor ?? 1) : 1;
        const dusk = env ? (env.duskFactor ?? 0) : 0;
        const breath = 0.94 + 0.06 * Math.sin(elapsed * 4.2 + lc.x);
        const lv = Math.min(1.05, 0.46 + night * 0.44 + dusk * 0.26);
        shadeMat.emissiveIntensity = Math.min(0.66, 0.54 * lv * breath);
        candleMat.emissiveIntensity = Math.min(0.86, 0.74 * lv * breath);
        haloMat.opacity = Math.min(0.22, 0.16 * lv * breath);
        if (light) light.intensity = 1.45 * lv * breath;
      },
    };
  }

  const lanternConfigs = [
    { x: -7.35,  z: -1.96, h: 2.24, style: 'standing', rotY: 0.0, withLight: !isSoftware },
    { x:  7.35,  z: -1.96, h: 2.24, style: 'standing', rotY: 0.0, withLight: !isSoftware },
    { x: -11.35, z: -1.96, h: 2.02, style: 'standing', rotY: 0.0, withLight: false },
    { x:  11.35, z: -1.96, h: 2.02, style: 'standing', rotY: 0.0, withLight: false },
  ];
  for (let i = 0; i < lanternConfigs.length; i++) {
    lanternPosts.push(buildNobleLanternPost(lanternConfigs[i]));
  }

  // 露台左右出口前侧雪瓷画廊壁面描金星夜挂画（画框背面严贴 ±15.50 实体石墙零悬空，居中于 z=3.05 无窗画廊开间零叠窗！）
  const starryPaintings = [];
  const wallPaintingSpecs = [
    { x: -15.465, y: 2.94, z: 3.05, ry: Math.PI * 0.5,  w: 1.02, h: 1.24, seed: 11 },
    { x:  15.465, y: 2.94, z: 3.05, ry: -Math.PI * 0.5, w: 1.02, h: 1.24, seed: 23 },
  ];
  for (let i = 0; i < wallPaintingSpecs.length; i++) {
    const wp = wallPaintingSpecs[i];
    const painting = H.createOrnateFramePainting(tracker, {
      width: wp.w,
      height: wp.h,
      frameWidth: 0.095,
      subject: 'starry',
      seed: wp.seed,
      frameColor: 0xf0d58c,
      withLightBar: false,
      withPointLight: false,
    });
    painting.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      if (obj.material.map) {
        obj.material.emissiveMap = obj.material.map;
        obj.material.emissive = new THREE.Color(0xcce2ff);
        obj.material.emissiveIntensity = 0.48;
      } else if (obj.material.metalness > 0.65) {
        obj.material.color.setHex(0xf0d58c);
        obj.material.emissive = new THREE.Color(0x7c5b1e);
        obj.material.emissiveIntensity = 0.34;
        obj.material.metalness = 0.54;
        obj.material.roughness = 0.28;
      }
    });
    painting.position.set(wp.x, wp.y, wp.z);
    painting.rotation.y = wp.ry;
    group.add(painting);
    starryPaintings.push(painting);
  }

  // 西翼象牙白雕花漆金贵族沙龙画架（加粗 0.086 立柱 + 同轴精对腿脚铜套 + 亮香槟金画框 + 清晰黄铜画灯，彻底离开 -5.4 蓝旗横杆！）
  const starEasel = new THREE.Group();
  starEasel.name = 'balcony_gilded_starchart_easel';
  starEasel.position.set(-6.15, 0, -1.35);
  starEasel.rotation.y = 0.42;
  starEasel.add(H.createContactShadowDecal(tracker, { w: 1.28, d: 1.12, opacity: 0.40, y: 0.008 }));

  // 厚实象牙白雕花双前立柱（0.086）+ 香槟金细嵌线 + 数学同轴精准对齐 legFoot 腿脚铜套与接地脚垫
  const easelTiltZ = 0.11;
  const easelLegLen = 2.08;
  const easelLegCenterY = 1.03;
  [-1, 1].forEach((side) => {
    const cx = side * 0.31;
    const rotZ = side * easelTiltZ;
    const legIvory = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.086, easelLegLen, 0.072)),
      mats.ivoryWood
    );
    legIvory.position.set(cx, easelLegCenterY, 0);
    legIvory.rotation.z = rotZ;
    legIvory.castShadow = true;

    const legGoldFlute = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.018, easelLegLen - 0.18, 0.076)),
      mats.gold
    );
    legGoldFlute.position.set(cx, easelLegCenterY, 0);
    legGoldFlute.rotation.z = rotZ;

    // 精确沿立柱轴线底端计算腿脚铜套坐标（零错位！）
    const footX = cx + side * ((easelLegLen * 0.5 - 0.055) * Math.sin(easelTiltZ));
    const footTipX = cx + side * ((easelLegLen * 0.5) * Math.sin(easelTiltZ));
    const legFoot = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.050, 0.044, 0.11, 14)),
      mats.gold
    );
    legFoot.position.set(footX, 0.055, 0);
    legFoot.rotation.z = rotZ;
    const footPad = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.052, 0.056, 0.018, 14)),
      mats.brass
    );
    footPad.position.set(footTipX, 0.009, 0);

    starEasel.add(legIvory, legGoldFlute, legFoot, footPad);
  });

  // 厚实象牙白后撑腿 + 同轴香槟金脚套
  const backTiltX = 0.28;
  const backLen = 1.98;
  const eBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.074, backLen, 0.068)), mats.ivoryWood);
  eBack.position.set(0, 0.96, -0.34);
  eBack.rotation.x = backTiltX;
  eBack.castShadow = true;
  const backFootZ = -0.34 - (backLen * 0.5 - 0.055) * Math.sin(backTiltX);
  const eBackFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.038, 0.11, 12)), mats.gold);
  eBackFoot.position.set(0, 0.055, backFootZ);
  eBackFoot.rotation.x = backTiltX;

  const eCrossLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.068, 0.052)), mats.ivoryWood);
  eCrossLow.position.set(0, 0.44, 0.0);
  const eCrossGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.016, 0.058)), mats.gold);
  eCrossGold.position.set(0, 0.44, 0.0);
  const eLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.074, 0.17)), mats.ivoryWood);
  eLedge.position.set(0, 0.84, 0.06);
  const eLedgeGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.022, 0.18)), mats.gold);
  eLedgeGold.position.set(0, 0.882, 0.06);
  const eTopCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 0.092, 0.082)), mats.ivoryWood);
  eTopCap.position.set(0, 2.06, -0.02);
  const eTopGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.024, 0.090)), mats.gold);
  eTopGold.position.set(0, 2.11, -0.02);
  const eCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.076, 0)), mats.gold);
  eCrest.scale.set(1.35, 0.92, 0.52);
  eCrest.position.set(0, 2.18, -0.01);
  starEasel.add(eBack, eBackFoot, eCrossLow, eCrossGold, eLedge, eLedgeGold, eTopCap, eTopGold, eCrest);

  // 明亮华贵的皇家蓝鎏金十二宫星图（亮香槟金浮雕画框 + emissiveMap 补亮）
  const easelArtGroup = new THREE.Group();
  easelArtGroup.position.set(0, 1.44, 0.055);
  easelArtGroup.rotation.x = -0.10;
  const eFw = 0.98;
  const eFh = 1.16;
  const eRim = 0.084;
  const frameOuter = new THREE.Shape();
  frameOuter.moveTo(-eFw * 0.5, -eFh * 0.5);
  frameOuter.lineTo(eFw * 0.5, -eFh * 0.5);
  frameOuter.lineTo(eFw * 0.5, eFh * 0.5);
  frameOuter.lineTo(-eFw * 0.5, eFh * 0.5);
  frameOuter.closePath();
  const frameHole = new THREE.Path();
  frameHole.moveTo(-eFw * 0.5 + eRim, -eFh * 0.5 + eRim);
  frameHole.lineTo(eFw * 0.5 - eRim, -eFh * 0.5 + eRim);
  frameHole.lineTo(eFw * 0.5 - eRim, eFh * 0.5 - eRim);
  frameHole.lineTo(-eFw * 0.5 + eRim, eFh * 0.5 - eRim);
  frameHole.closePath();
  frameOuter.holes.push(frameHole);
  const easelFrameMesh = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(frameOuter, {
      depth: 0.058,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.024,
      bevelSegments: 2,
    })),
    mats.gold
  );
  easelFrameMesh.castShadow = true;
  const easelBackBoard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(eFw - 0.04, eFh - 0.04, 0.026)),
    mats.walnut
  );
  easelBackBoard.position.z = 0.008;

  const starchartTex = (worldTex && typeof worldTex.artTexture === 'function'
    ? worldTex.artTexture('painting_gallery_starchart')
    : null) || createGildedZodiacCanvasFallback(THREE, tracker);
  const easelArtMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6faff,
    map: starchartTex,
    emissiveMap: starchartTex,
    emissive: new THREE.Color(0xd2e6ff),
    emissiveIntensity: 0.62,
    roughness: 0.40,
    metalness: 0.04,
  }));
  const easelCanvasMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(eFw - eRim * 2 + 0.02, eFh - eRim * 2 + 0.02)),
    easelArtMat
  );
  easelCanvasMesh.position.z = 0.036;

  // 清晰精致黄铜鹅颈画廊小画灯（亮香槟黄铜底座/弯颈 + 复古钟形灯罩 + 柔暖洗画微光）
  const sconceMount = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.048, 0.030, 14)), mats.brass);
  sconceMount.rotation.x = Math.PI * 0.5;
  sconceMount.position.set(0, eFh * 0.5 - 0.015, 0.070);
  const sconceNeckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, eFh * 0.5 - 0.015, 0.075),
    new THREE.Vector3(0, eFh * 0.5 + 0.13, 0.14),
    new THREE.Vector3(0, eFh * 0.5 + 0.14, 0.26),
    new THREE.Vector3(0, eFh * 0.5 + 0.085, 0.28),
  ]);
  const sconceNeck = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sconceNeckCurve, 14, 0.012, 8, false)), mats.brass);
  const sconceBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.018, 0.082),
    new THREE.Vector2(0.036, 0.060),
    new THREE.Vector2(0.072, 0.016),
    new THREE.Vector2(0.088, 0.0),
  ], 16));
  const sconceBell = new THREE.Mesh(sconceBellGeo, mats.gold);
  sconceBell.position.set(0, eFh * 0.5 + 0.025, 0.275);
  sconceBell.rotation.x = -0.35;
  const sconceBulbMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe4a0 }));
  const sconceBulb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 10, 8)), sconceBulbMat);
  sconceBulb.position.set(0, eFh * 0.5 + 0.028, 0.260);
  const sconceWashMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffdf9e,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sconceWash = new THREE.Sprite(sconceWashMat);
  sconceWash.position.set(0, 0.24, 0.09);
  sconceWash.scale.set(0.92, 0.72, 1);

  easelArtGroup.add(easelFrameMesh, easelBackBoard, easelCanvasMesh, sconceMount, sconceNeck, sconceBell, sconceBulb, sconceWash);
  starEasel.add(easelArtGroup);
  group.add(starEasel);
  starryPaintings.push({
    update(elapsed, env) {
      const night = env ? (env.nightFactor ?? 1) : 1;
      const pulse = 0.96 + 0.04 * Math.sin(elapsed * 3.1);
      easelArtMat.emissiveIntensity = (0.42 + night * 0.26) * pulse;
      sconceWashMat.opacity = (0.14 + night * 0.12) * pulse;
    },
  });

  // =========================================================================
  // R6. 次级微细节与星夜浪漫氛围
  //     雪瓷高脚花钵立体白玫瑰与舒展蓝雪花簇（彻底告别低模蓝花椰菜小球！）+ 栏杆垂旗 + 落瓣微霜晶
  // =========================================================================
  const urnPedestalGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.06),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.095, 0.34),
    new THREE.Vector2(0.16, 0.42),
    new THREE.Vector2(0.29, 0.56),
    new THREE.Vector2(0.32, 0.72),
    new THREE.Vector2(0.35, 0.76),
    new THREE.Vector2(0.28, 0.77),
    new THREE.Vector2(0.24, 0.64),
  ], 24));
  const urnGoldLipGeo = tracker.geo(new THREE.TorusGeometry(0.34, 0.014, 8, 28));
  urnGoldLipGeo.rotateX(Math.PI * 0.5);

  // 封顶雪瓷花钵内部深沃土盘 + 天鹅绒苔藓隆起（r = 0.29..0.305, y = 0.71..0.75，零空碗黑缝！）
  const urnSoilPlugGeo = tracker.geo(new THREE.CylinderGeometry(0.304, 0.252, 0.062, 24));
  const urnMossDomeGeo = tracker.geo(new THREE.SphereGeometry(0.292, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const urnMossTuftGeo = tracker.geo(new THREE.SphereGeometry(0.088, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));

  // 三维杯状外卷月光玫瑰花瓣、五裂萼片、多层金花蕊、三裂带脉常春藤叶与五瓣蓝雪花（彻底清除 frostBloom 纸片云！）
  function buildUrnCurvedPetalGeo(maxHalfW, height, cupDepth, curlOut, segU = 5, segV = 5) {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      const baseTap = Math.pow(Math.sin(Math.min(1, v * 1.06) * Math.PI * 0.86), 0.72);
      const topNotch = v > 0.82 ? 1.0 - Math.pow((v - 0.82) / 0.18, 2.0) * 0.42 : 1.0;
      const halfW = maxHalfW * (0.12 + 0.88 * baseTap) * topNotch;
      const curlT = Math.max(0, (v - 0.52) / 0.48);
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const us = u * 2 - 1;
        const px = us * halfW;
        const py = v * height;
        const cup = -cupDepth * (1.0 - us * us) * Math.sin(v * Math.PI);
        const curl = curlOut * Math.pow(curlT, 1.8) * (0.62 + 0.38 * us * us);
        positions.push(px, py, cup + curl);
        uvs.push(u, v);
      }
    }
    const row = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * row + iu;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  }

  const urnOuterPetalGeo = buildUrnCurvedPetalGeo(0.044, 0.082, 0.017, 0.022, 5, 5);
  const urnInnerPetalGeo = buildUrnCurvedPetalGeo(0.031, 0.060, 0.020, 0.008, 4, 4);
  const urnCalyxGeo = (() => {
    const pos = [];
    const idx = [];
    let vBase = 0;
    const cs = 1.95;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const tx = -sa;
      const tz = ca;
      const pts = [
        [(ca * 0.003 + tx * 0.0042) * cs, -0.005 * cs, (sa * 0.003 + tz * 0.0042) * cs],
        [(ca * 0.003 - tx * 0.0042) * cs, -0.005 * cs, (sa * 0.003 - tz * 0.0042) * cs],
        [(ca * 0.014 + tx * 0.0035) * cs, -0.001 * cs, (sa * 0.014 + tz * 0.0035) * cs],
        [(ca * 0.014 - tx * 0.0035) * cs, -0.001 * cs, (sa * 0.014 - tz * 0.0035) * cs],
        [ca * 0.024 * cs, -0.007 * cs, sa * 0.024 * cs],
      ];
      for (let i = 0; i < pts.length; i++) pos.push(pts[i][0], pts[i][1], pts[i][2]);
      idx.push(vBase, vBase + 1, vBase + 3, vBase, vBase + 3, vBase + 2, vBase + 2, vBase + 3, vBase + 4);
      vBase += 5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return tracker.geo(geo);
  })();

  // 三裂带脉常春藤叶与微弧月季尖叶
  const urnIvyShape = new THREE.Shape();
  urnIvyShape.moveTo(0, 0.012);
  urnIvyShape.quadraticCurveTo(0.032, -0.008, 0.064, 0.020);
  urnIvyShape.quadraticCurveTo(0.092, 0.048, 0.084, 0.084);
  urnIvyShape.quadraticCurveTo(0.058, 0.080, 0.044, 0.098);
  urnIvyShape.quadraticCurveTo(0.040, 0.145, 0, 0.195);
  urnIvyShape.quadraticCurveTo(-0.040, 0.145, -0.044, 0.098);
  urnIvyShape.quadraticCurveTo(-0.058, 0.080, -0.084, 0.084);
  urnIvyShape.quadraticCurveTo(-0.092, 0.048, -0.064, 0.020);
  urnIvyShape.quadraticCurveTo(-0.032, -0.008, 0, 0.012);
  const urnIvyLeafGeo = tracker.geo(new THREE.ShapeGeometry(urnIvyShape, 4));
  {
    const lp = urnIvyLeafGeo.attributes.position;
    const luv = urnIvyLeafGeo.attributes.uv;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const ly = lp.getY(i);
      const vn = THREE.MathUtils.clamp((ly + 0.008) / 0.205, 0, 1);
      const un = THREE.MathUtils.clamp((lx + 0.092) / 0.184, 0, 1);
      if (luv) luv.setXY(i, un, vn);
      lp.setZ(i, Math.sin(vn * Math.PI) * 0.026 - vn * vn * 0.022 - Math.abs(lx) * 0.22);
    }
    lp.needsUpdate = true;
    if (luv) luv.needsUpdate = true;
    urnIvyLeafGeo.computeVertexNormals();
  }

  const urnLeafShape = new THREE.Shape();
  urnLeafShape.moveTo(0, 0);
  urnLeafShape.quadraticCurveTo(0.054, 0.065, 0.032, 0.148);
  urnLeafShape.quadraticCurveTo(0.009, 0.195, 0, 0.215);
  urnLeafShape.quadraticCurveTo(-0.009, 0.195, -0.032, 0.148);
  urnLeafShape.quadraticCurveTo(-0.054, 0.065, 0, 0);
  const urnLeafGeo = tracker.geo(new THREE.ShapeGeometry(urnLeafShape, 5));
  {
    const lp = urnLeafGeo.attributes.position;
    const luv = urnLeafGeo.attributes.uv;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const ly = lp.getY(i);
      const vn = THREE.MathUtils.clamp(ly / 0.215, 0, 1);
      const un = THREE.MathUtils.clamp((lx + 0.054) / 0.108, 0, 1);
      if (luv) luv.setXY(i, un, vn);
      lp.setZ(i, Math.sin(vn * Math.PI) * 0.022 - vn * vn * 0.018 - Math.abs(lx) * 0.24);
    }
    lp.needsUpdate = true;
    if (luv) luv.needsUpdate = true;
    urnLeafGeo.computeVertexNormals();
  }

  const plumbagoPetalShape = new THREE.Shape();
  plumbagoPetalShape.moveTo(0, 0);
  plumbagoPetalShape.quadraticCurveTo(0.022, 0.026, 0.015, 0.060);
  plumbagoPetalShape.quadraticCurveTo(0, 0.074, -0.015, 0.060);
  plumbagoPetalShape.quadraticCurveTo(-0.022, 0.026, 0, 0);
  const plumbagoPetalGeo = tracker.geo(new THREE.ShapeGeometry(plumbagoPetalShape, 4));
  const urnStamenGeo = tracker.geo(new THREE.OctahedronGeometry(0.020, 0));
  const urnStemGeo = tracker.geo(new THREE.CylinderGeometry(0.006, 0.008, 0.16, 5));
  const urnLeafTierMats = [mats.deepFrostLeaf, mats.sageFrostLeaf, mats.silverFrostLeaf];

  function addLushRoseAndPlumbagoBouquet(parent, seed) {
    const bouquetG = new THREE.Group();
    bouquetG.position.set(0, 0, 0);
    parent.add(bouquetG);

    // 1. 三阶色差 18 枚带叶脉常春藤与月季叶片（底垂包口 + 中层丰盈 + 顶层托花，彻底衬托玫瑰与蓝雪花）
    for (let l = 0; l < 10; l++) {
      const a = (l / 10) * Math.PI * 2 + seed * 0.17;
      const lf = new THREE.Mesh(l % 2 === 0 ? urnIvyLeafGeo : urnLeafGeo, urnLeafTierMats[l % 3]);
      lf.position.set(Math.cos(a) * 0.23, 0.77 + (l % 2) * 0.025, Math.sin(a) * 0.23);
      lf.rotation.set(1.22 + (l % 3) * 0.14, -a + Math.PI * 0.5, (l % 2 === 0 ? 1 : -1) * 0.18);
      lf.scale.setScalar(0.95 + (l % 3) * 0.14);
      bouquetG.add(lf);
    }
    for (let l = 0; l < 8; l++) {
      const a = (l / 8) * Math.PI * 2 + 0.32 + seed * 0.29;
      const lf = new THREE.Mesh(l % 2 === 1 ? urnIvyLeafGeo : urnLeafGeo, urnLeafTierMats[(l + 1) % 3]);
      lf.position.set(Math.cos(a) * 0.14, 0.85 + (l % 2) * 0.04, Math.sin(a) * 0.14);
      lf.rotation.set(0.76 + (l % 3) * 0.12, -a + Math.PI * 0.5, (l % 2 === 0 ? -1 : 1) * 0.16);
      lf.scale.setScalar(0.80 + (l % 2) * 0.14);
      bouquetG.add(lf);
    }

    // 2. 7 朵立体三维杯状弯瓣月光玫瑰与含苞花蕾（中心主花 + 4 朵环绕盛开 + 2 枚含苞花蕾，带璀璨暖金花蕊）
    const roseLayouts = [
      { a: 0.0,  r: 0.02, y: 1.02, sc: 1.12, blue: false, bud: false },
      { a: 0.45, r: 0.16, y: 0.93, sc: 0.96, blue: true,  bud: false },
      { a: 1.92, r: 0.18, y: 0.91, sc: 0.92, blue: false, bud: false },
      { a: 3.48, r: 0.17, y: 0.94, sc: 0.98, blue: false, bud: false },
      { a: 4.95, r: 0.16, y: 0.90, sc: 0.90, blue: true,  bud: false },
      { a: 1.18, r: 0.22, y: 0.88, sc: 0.82, blue: false, bud: true  },
      { a: 4.22, r: 0.21, y: 0.87, sc: 0.78, blue: true,  bud: true  },
    ];
    for (let r = 0; r < roseLayouts.length; r++) {
      const rl = roseLayouts[r];
      const a = rl.a + seed * 0.31;
      const rx = Math.cos(a) * rl.r;
      const rz = Math.sin(a) * rl.r;
      const rose = new THREE.Group();
      rose.position.set(rx, rl.y, rz);
      rose.rotation.set(Math.sin(a) * (r === 0 ? 0.08 : 0.34), a, -Math.cos(a) * (r === 0 ? 0.08 : 0.34));
      rose.scale.setScalar(rl.sc);

      const calyx = new THREE.Mesh(urnCalyxGeo, mats.deepFrostLeaf);
      rose.add(calyx);
      const outerMat = rl.blue ? mats.iceRose : mats.whiteRose;
      const innerMat = rl.blue ? mats.innerRoseCup : mats.iceRose;

      if (rl.bud) {
        for (let p = 0; p < 3; p++) {
          const pa = (p / 3) * Math.PI * 2 + 0.35;
          const pet = new THREE.Mesh(urnInnerPetalGeo, p === 0 ? mats.innerRoseCup : outerMat);
          pet.rotation.y = pa;
          pet.rotation.x = 0.20 + p * 0.03;
          pet.scale.set(0.80, 0.98, 0.80);
          pet.position.set(Math.sin(pa) * 0.005, 0.006, Math.cos(pa) * 0.005);
          rose.add(pet);
        }
      } else {
        const outerCnt = r % 2 === 0 ? 6 : 5;
        for (let p = 0; p < outerCnt; p++) {
          const pa = (p / outerCnt) * Math.PI * 2;
          const pet = new THREE.Mesh(urnOuterPetalGeo, outerMat);
          pet.rotation.y = pa;
          pet.rotation.x = 1.00 + (p % 2) * 0.10;
          pet.position.set(Math.sin(pa) * 0.011, 0.004, Math.cos(pa) * 0.011);
          rose.add(pet);
        }
        for (let p = 0; p < 4; p++) {
          const pa = (p / 4) * Math.PI * 2 + 0.42;
          const pet = new THREE.Mesh(urnInnerPetalGeo, innerMat);
          pet.rotation.y = pa;
          pet.rotation.x = 0.34 + (p % 2) * 0.08;
          pet.position.set(Math.sin(pa) * 0.006, 0.011, Math.cos(pa) * 0.006);
          rose.add(pet);
        }
        const center = new THREE.Mesh(urnStamenGeo, mats.roseStamenGold);
        center.scale.set(1.05, 0.78, 1.05);
        center.position.y = 0.020;
        rose.add(center);
      }
      bouquetG.add(rose);
    }

    // 3. 8 簇凌空舒展的五瓣冰蓝雪花（Plumbago）花伞 + 纤细花茎，通透灵动完全取代 alpha-card 噪点云！
    for (let b = 0; b < 8; b++) {
      const a = (b / 8) * Math.PI * 2 + 0.42 + seed * 0.23;
      const rad = 0.20 + (b % 3) * 0.048;
      const spray = new THREE.Group();
      spray.position.set(Math.cos(a) * rad, 0.85 + (b % 3) * 0.058, Math.sin(a) * rad);
      spray.rotation.set(Math.sin(a) * 0.46, a, -Math.cos(a) * 0.46);

      const stem = new THREE.Mesh(urnStemGeo, mats.deepFrostLeaf);
      stem.position.y = -0.075;
      spray.add(stem);

      for (let f = 0; f < 4; f++) {
        const fa = (f / 4) * Math.PI * 2;
        const floret = new THREE.Group();
        floret.position.set(Math.cos(fa) * 0.042, (f % 2) * 0.026, Math.sin(fa) * 0.042);
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          const pet = new THREE.Mesh(plumbagoPetalGeo, mats.frostPlumbago);
          pet.rotation.y = pa;
          pet.rotation.x = 1.18;
          floret.add(pet);
        }
        const dot = new THREE.Mesh(urnStamenGeo, mats.whiteRose);
        dot.scale.setScalar(0.42);
        dot.position.y = 0.012;
        floret.add(dot);
        spray.add(floret);
      }
      bouquetG.add(spray);
    }
    return bouquetG;
  }

  const floralClusters = [];
  // R9 P0：内后侧花钵移至 ±3.26, -2.06（净离中央拱座与望远镜 >=0.30m）；外后侧花钵移至 ±12.68, -2.06（彻底消除穿 ±11.35 立灯！）
  const urnPlacements = [
    { x: -3.26,  z: -2.06, sc: 0.84, seed: 101 },
    { x:  3.26,  z: -2.06, sc: 0.84, seed: 113 },
    { x: -8.65,  z:  2.38, sc: 0.88, seed: 127 },
    { x:  8.65,  z:  2.38, sc: 0.88, seed: 139 },
    { x: -12.68, z: -2.06, sc: 0.84, seed: 151 },
    { x:  12.68, z: -2.06, sc: 0.84, seed: 163 },
  ];
  for (let i = 0; i < urnPlacements.length; i++) {
    const up = urnPlacements[i];
    const ug = new THREE.Group();
    ug.position.set(up.x, 0, up.z);
    ug.scale.setScalar(up.sc);

    const bowl = new THREE.Mesh(urnPedestalGeo, mats.porcelainUrn);
    bowl.castShadow = true;
    const lip = new THREE.Mesh(urnGoldLipGeo, mats.gold);
    lip.position.y = 0.755;

    // 紧实封口的深湿润沃土层 + 隆起天鹅绒苔藓垫（y = 0.71..0.75, r = 0.29..0.304，彻底消除白瓷空腔与黑边缝！）
    const soilPlug = new THREE.Mesh(urnSoilPlugGeo, mats.dampSoil);
    soilPlug.position.y = 0.722;
    const mossDome = new THREE.Mesh(urnMossDomeGeo, mats.velvetMoss);
    mossDome.scale.set(1.0, 0.26, 1.0);
    mossDome.position.y = 0.735;
    ug.add(bowl, lip, soilPlug, mossDome);
    for (let m = 0; m < 4; m++) {
      const ma = (m / 4) * Math.PI * 2 + up.seed * 0.2;
      const tuft = new THREE.Mesh(urnMossTuftGeo, mats.velvetMoss);
      tuft.scale.set(1.15, 0.52, 0.95);
      tuft.position.set(Math.cos(ma) * 0.19, 0.742, Math.sin(ma) * 0.19);
      ug.add(tuft);
    }
    ug.add(H.createContactShadowDecal(tracker, { w: 0.86, d: 0.86, opacity: 0.42, y: 0.008 }));

    const bouquetG = addLushRoseAndPlumbagoBouquet(ug, up.seed);
    floralClusters.push({
      update(t, env) {
        const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.25;
        const amp = 0.014 + wind * 0.022;
        bouquetG.rotation.z = Math.sin(t * 1.45 + up.seed) * amp;
        bouquetG.rotation.x = Math.cos(t * 1.15 + up.seed * 0.7) * amp * 0.65;
      },
    });

    group.add(ug);
  }

  // 栏杆与外翼拱柱星辰纹银边垂旗（禁用牙签柱流苏 fringe: false，改配编织金边 + 柔滑簇状丝绸流苏！）
  const bannerTasselSkirtGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.021, 0.004),
    new THREE.Vector2(0.026, 0.022),
    new THREE.Vector2(0.022, 0.052),
    new THREE.Vector2(0.013, 0.072),
    new THREE.Vector2(0.008, 0.082),
    new THREE.Vector2(0.001, 0.086),
  ], 10));
  const bannerTasselKnotGeo = tracker.geo(new THREE.SphereGeometry(0.016, 8, 6));
  const bannerBraidBeadGeo = tracker.geo(new THREE.SphereGeometry(0.012, 8, 6));

  function buildBannerWovenHem(width, height, isSwallowtail) {
    const trimG = new THREE.Group();
    if (isSwallowtail) {
      const halfW = width * 0.5;
      const notchH = height * 0.13;
      const baseY = -height * 0.5;
      const diagLen = Math.hypot(halfW, notchH);
      const diagAng = Math.atan2(notchH, halfW);
      [-1, 1].forEach((side) => {
        const braid = new THREE.Mesh(
          tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, diagLen, 8)),
          mats.gold
        );
        braid.rotation.z = Math.PI * 0.5 - side * diagAng;
        braid.position.set(side * halfW * 0.5, baseY + notchH * 0.5, 0.014);
        trimG.add(braid);
      });
      // 左右尾尖 + 中央燕尾凹点 + 双斜边中段共 5 枚柔滑丝绸流苏
      const pts = [
        { x: -halfW + 0.02, y: baseY, sc: 1.02 },
        { x: -halfW * 0.5,  y: baseY + notchH * 0.5, sc: 0.80 },
        { x: 0,             y: baseY + notchH, sc: 0.92 },
        { x: halfW * 0.5,   y: baseY + notchH * 0.5, sc: 0.80 },
        { x: halfW - 0.02,  y: baseY, sc: 1.02 },
      ];
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const knot = new THREE.Mesh(bannerTasselKnotGeo, mats.gold);
        knot.position.set(pt.x, pt.y - 0.016, 0.016);
        knot.scale.setScalar(pt.sc);
        const skirt = new THREE.Mesh(bannerTasselSkirtGeo, mats.silkGoldTassel);
        skirt.position.set(pt.x, pt.y - 0.016 - 0.084 * pt.sc, 0.016);
        skirt.scale.setScalar(pt.sc);
        trimG.add(knot, skirt);
      }
    } else {
      const baseY = -height * 0.5;
      const braidBar = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(width - 0.02, 0.022, 0.022)),
        mats.gold
      );
      braidBar.position.set(0, baseY + 0.006, 0.014);
      const cord = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, width - 0.01, 8)),
        mats.gold
      );
      cord.rotation.z = Math.PI * 0.5;
      cord.position.set(0, baseY - 0.008, 0.014);
      trimG.add(braidBar, cord);

      const beads = 11;
      for (let b = 0; b < beads; b++) {
        const u = b / (beads - 1);
        const bd = new THREE.Mesh(bannerBraidBeadGeo, mats.brass);
        bd.scale.set(1.15, 0.72, 0.85);
        bd.position.set((u - 0.5) * (width - 0.04), baseY, 0.018);
        trimG.add(bd);
      }
      const tassels = 7;
      for (let t = 0; t < tassels; t++) {
        const u = t / (tassels - 1);
        const tx = (u - 0.5) * (width - 0.08);
        const tz = 0.016 + Math.sin(u * Math.PI * 6) * 0.016;
        const knot = new THREE.Mesh(bannerTasselKnotGeo, mats.gold);
        knot.position.set(tx, baseY - 0.020, tz);
        const skirt = new THREE.Mesh(bannerTasselSkirtGeo, mats.silkGoldTassel);
        skirt.position.set(tx, baseY - 0.102, tz);
        trimG.add(knot, skirt);
      }
    }
    return trimG;
  }

  const banners = [];
  // 侧翼拱柱双垂旗（x=±10.25 贴紧外拱柱并加鎏金抱柱环与中置横托臂）+ 栏杆双纹章旗（横杆贴紧 z=-2.87 栏板压顶并补鎏金壁座法兰，全员零浮空！）
  const bannerSpecs = [
    { x: -10.25, y: 2.55, z: -2.62,  w: 0.64, h: 1.54, textureKey: 'banner_vesteria_hallway', phase: 0.4, mountType: 'column', colZ: -2.88, foldDepth: 0.036 },
    { x:  10.25, y: 2.55, z: -2.62,  w: 0.64, h: 1.54, textureKey: 'banner_vesteria_hallway', phase: 1.8, mountType: 'column', colZ: -2.88, foldDepth: 0.036 },
    { x:  -5.24, y: 0.555, z: -2.835, w: 0.72, h: 0.72, textureKey: 'crest_vesteria_master',   phase: 3.1, mountType: 'rail',   railFaceZ: -2.87, foldDepth: 0.030 },
    { x:   5.24, y: 0.555, z: -2.835, w: 0.72, h: 0.72, textureKey: 'crest_vesteria_master',   phase: 4.5, mountType: 'rail',   railFaceZ: -2.87, foldDepth: 0.030 },
  ];
  const colBannerCollarGeo = tracker.geo(new THREE.TorusGeometry(0.212, 0.018, 8, 22));
  colBannerCollarGeo.rotateX(Math.PI * 0.5);
  const bannerMountFlangeGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 10));
  bannerMountFlangeGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const isColMount = bs.mountType === 'column';
    const ban = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.textureKey,
          width: bs.w,
          height: bs.h,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: bs.foldDepth || 0.036,
          withRod: true,
          withFringe: false,
          withBrackets: !isColMount,
          goldColor: 0xe6c678,
          anchor: 'center',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: 'banner',
          width: bs.w,
          height: bs.h,
          primaryColor: '#1d4eb8',
          accentColor: '#e6c678',
          emblem: 'crystal',
          pleats: 3,
          foldDepth: bs.foldDepth || 0.036,
          swallowtail: false,
          tieBack: false,
          fringe: false,
          withRod: true,
          anchor: 'center',
        });
    if (ban && ban.clothMat && ban.artTex) {
      ban.clothMat.emissiveMap = ban.artTex;
      ban.clothMat.emissive = new THREE.Color(0xffffff);
      ban.clothMat.emissiveIntensity = 0.16;
      ban.clothMat.needsUpdate = true;
    }
    ban.position.set(bs.x, bs.y, bs.z);
    group.add(ban);

    const rodY = bs.y + bs.h * 0.5 + 0.032;
    if (isColMount) {
      // 抱柱香槟金箍环（严裹柱身 z=-2.88）+ 中置鎏金承力臂直连旗杆中心，彻底消除外悬脱柱托架！
      const collar = new THREE.Mesh(colBannerCollarGeo, mats.gold);
      collar.position.set(bs.x, rodY, bs.colZ);
      const armLen = Math.max(0.08, bs.z - (bs.colZ + 0.19));
      const arm = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, armLen, 8)),
        mats.gold
      );
      arm.rotation.x = Math.PI * 0.5;
      arm.position.set(bs.x, rodY, bs.z - armLen * 0.5);
      const hub = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 10, 8)), mats.gold);
      hub.position.set(bs.x, rodY, bs.z);
      group.add(collar, arm, hub);
    } else if (typeof bs.railFaceZ === 'number') {
      [-bs.w * 0.44, bs.w * 0.44].forEach((ox) => {
        const flg = new THREE.Mesh(bannerMountFlangeGeo, mats.gold);
        flg.position.set(bs.x + ox, rodY, bs.railFaceZ + 0.008);
        group.add(flg);
      });
    }
    banners.push({ handle: ban, hem: null, phase: bs.phase });
  }

  // 微风吹落大理石砖缝的蓝白月季花瓣（H.createGroundScatterCluster，色彩纯化为冰白与浅霜蓝）
  const petalClusters = [];
  const coolPetalPalette = [0xf8fbff, 0xe0f2fe, 0xbfdbfe, 0xdbeafe, 0xf1f5f9];
  const coolTmp = new THREE.Color();
  const petalZones = [
    { x: 3.95,  z: 1.48,  w: 2.2, d: 1.2, count: 14, seed: 41 },
    { x: -2.30, z: 1.48,  w: 2.2, d: 1.2, count: 14, seed: 53 },
    { x: 0.0,   z: -2.32, w: 3.8, d: 0.9, count: 16, seed: 67 },
    { x: 7.4,   z: -2.18, w: 2.8, d: 1.0, count: 12, seed: 79 },
  ];
  for (let i = 0; i < petalZones.length; i++) {
    const pz = petalZones[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: pz.count,
      width: pz.w,
      depth: pz.d,
      scale: 0.74,
      color: 0xf4f9ff,
      y: 0.014,
      seed: pz.seed,
    });
    // 覆写花瓣实例色为纯雪瓷冰白与霜蓝（彻底杜绝任何暖粉色）
    if (pc.mesh && typeof pc.mesh.setColorAt === 'function') {
      for (let k = 0; k < pz.count; k++) {
        coolTmp.setHex(coolPetalPalette[(k + i * 2) % coolPetalPalette.length]);
        pc.mesh.setColorAt(k, coolTmp);
      }
      if (pc.mesh.instanceColor) pc.mesh.instanceColor.needsUpdate = true;
    }
    pc.position.set(pz.x, 0, pz.z);
    group.add(pc);
    petalClusters.push(pc);
  }

  // 砖缝细碎微霜晶粒（单批次 InstancedMesh，24 粒微光冰晶点缀地坪边缘）
  {
    const frostGeo = tracker.geo(new THREE.OctahedronGeometry(0.028, 0));
    const frostInst = new THREE.InstancedMesh(frostGeo, mats.iceCrystal, 24);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const fx = -11.5 + (i / 23) * 23.0 + Math.sin(i * 2.7) * 0.45;
      const fz = (i % 2 === 0 ? -2.42 : 2.38) + Math.cos(i * 3.1) * 0.25;
      dummy.position.set(fx, 0.016, fz);
      dummy.rotation.set(i * 0.4, i * 1.1, i * 0.3);
      dummy.scale.set(1.1, 0.48, 1.1);
      dummy.updateMatrix();
      frostInst.setMatrixAt(i, dummy.matrix);
    }
    frostInst.instanceMatrix.needsUpdate = true;
    group.add(frostInst);
  }

  // =========================================================================
  // R7. 纤细银月冷蓝光尘束（收敛粒径至 11、透明度 0.28，清透星尘绝不挡皇宫原画）
  // =========================================================================
  const dustSpecs = [
    { x: 0.0,  y: 2.6, z: -0.35, w: 5.2, h: 4.8, d: 4.2, count: isSoftware ? 24 : 48, seed: 211 },
    { x: -7.8, y: 2.3, z: -0.55, w: 4.2, h: 4.2, d: 3.6, count: isSoftware ? 18 : 34, seed: 307 },
    { x: 7.8,  y: 2.3, z: -0.55, w: 4.2, h: 4.2, d: 3.6, count: isSoftware ? 18 : 34, seed: 401 },
  ];
  const dustMotes = [];
  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ds.count,
      width: ds.w,
      height: ds.h,
      depth: ds.d,
      colors: [0xe0f2fe, 0xbae6fd, 0x93c5fd, 0xfef3c7],
      size: 11,
      opacity: 0.28,
      speed: 0.22,
      seed: ds.seed,
    });
    dm.position.set(ds.x, ds.y, ds.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // =========================================================================
  // R8. 新增 2 处原著感 [E] 微交互（与 balcony.js 既有 4 交互 & 双出口半径严格零重叠）
  //     ① star_chart_scroll (-1.45, 2.15, r=1.30)：展开观星案上的北境星图卷轴
  //     ② terrace_porcelain_tea (2.85, 1.85, r=1.35)：坐下享用露台白花红茶与马卡龙
  // =========================================================================
  const state = {
    chartIdx: 0,
    chartPulse: 0,
    teaIdx: 0,
    teaPulse: 0,
  };

  const interactDefs = [
    {
      id: 'star_chart_scroll',
      label: '北境星图卷轴与黄铜寻星仪',
      prompt: '按 [E] 展开观星案上的北境星图卷轴',
      x: -1.45,
      z: 2.15,
      radius: 1.30,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = STAR_CHART_LINES[state.chartIdx % STAR_CHART_LINES.length];
        state.chartIdx++;
        state.chartPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('crystal');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.5, x: -2.30, y: 1.35, z: 1.95 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
    {
      id: 'terrace_porcelain_tea',
      label: '露台雪瓷茶案 · 白花红茶与马卡龙',
      prompt: '按 [E] 坐下享用露台白花红茶与马卡龙',
      x: 2.85,
      z: 1.85,
      radius: 1.35,
      markerColor: 0xe6c678,
      onInteract(api) {
        const msg = TERRACE_TEA_LINES[state.teaIdx % TERRACE_TEA_LINES.length];
        state.teaIdx++;
        state.teaPulse = 1.0;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('chime');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffdf9a, intensity: 4.2, x: 3.95, y: 1.25, z: 1.15 });
        }
        if (api && typeof api.notify === 'function') {
          api.notify(msg, 4800);
        }
      },
    },
  ];

  // 地面交互标记：默认静态/巡检态 100% 隐藏（visible=false, uOpacity=0），仅极近交互 < 1.30m 或触发动画瞬间柔和微现
  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.54,
      isPortal: false,
      opacity: 0.24,
    });
    let ringMat = null;
    mk.group.userData.isFloorMarker = true;
    mk.group.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.geometry && obj.geometry.type === 'OctahedronGeometry') {
        obj.visible = false;
      } else if (obj.material && obj.material.uniforms && obj.material.uniforms.uOpacity) {
        ringMat = obj.material;
        ringMat.uniforms.uOpacity.value = 0;
        obj.visible = false;
      }
    });
    if (mk.ring) mk.ring.visible = false;
    if (mk.gem) mk.gem.visible = false;
    mk.group.position.set(d.x, 0, d.z);
    mk.group.visible = false;
    group.add(mk.group);
    interactMarkers.push({ id: d.id, mk, ringMat, x: d.x, z: d.z });
    return {
      id: d.id,
      label: d.label,
      prompt: d.prompt,
      x: d.x,
      z: d.z,
      radius: d.radius,
      onInteract: d.onInteract,
    };
  });

  // =========================================================================
  // 零每帧 GC 动态呼吸更新 update(dt, elapsed, env)
  // =========================================================================
  const fallbackEnv = { sunFactor: 0, duskFactor: 0, nightFactor: 1, fogDensity: 0, windStrength: 0.25 };
  let astroSpin = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || fallbackEnv;
    const playerX = typeof e.playerX === 'number' ? e.playerX : 0;
    const playerZ = typeof e.playerZ === 'number' ? e.playerZ : 0.40;

    // 1. 冰蓝星灯柱与描金观星画灯呼吸
    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.65, e);
    }
    for (let i = 0; i < starryPaintings.length; i++) {
      starryPaintings[i].update(elapsed + i * 0.5, e);
    }

    // 2. 花钵花丛、栏杆垂旗、花瓣微动与银月光尘
    for (let i = 0; i < floralClusters.length; i++) {
      floralClusters[i].update(elapsed + i * 0.6, e);
    }
    for (let i = 0; i < banners.length; i++) {
      const bItem = banners[i];
      const bt = elapsed + bItem.phase;
      bItem.handle.update(bt, e);
      if (bItem.hem) {
        const w = typeof e.windStrength === 'number' ? e.windStrength : 0.25;
        bItem.hem.position.z = Math.sin(bt * 1.9 - 3.1) * 0.040 * (0.5 + w * 1.45);
      }
    }
    for (let i = 0; i < petalClusters.length; i++) {
      petalClusters[i].update(elapsed, e);
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    // 地面交互光环：默认静态/巡检态 100% 隐藏，仅玩家极近 < 1.30m 或触发交互动画瞬间柔和微现
    for (let i = 0; i < interactMarkers.length; i++) {
      const entry = interactMarkers[i];
      const dist = Math.hypot(playerX - entry.x, playerZ - entry.z);
      const pulseVal = entry.id === 'star_chart_scroll' ? state.chartPulse : state.teaPulse;
      const flashBoost = pulseVal > 0.001 ? Math.sin(pulseVal * Math.PI) * 0.65 : 0;
      const proxRaw = dist < 1.30 ? Math.max(0, Math.min(1, (1.30 - dist) / 0.85)) : 0;
      const proxFade = proxRaw * proxRaw * (3 - 2 * proxRaw) * 0.72;
      const fade = Math.max(proxFade, flashBoost);
      if (fade <= 0.004) {
        if (entry.mk.group.visible) entry.mk.group.visible = false;
        if (entry.mk.ring && entry.mk.ring.visible) entry.mk.ring.visible = false;
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = 0;
      } else {
        if (!entry.mk.group.visible) entry.mk.group.visible = true;
        if (entry.mk.ring && !entry.mk.ring.visible) entry.mk.ring.visible = true;
        entry.mk.update(elapsed + i * 0.85);
        if (entry.ringMat) {
          entry.ringMat.uniforms.uOpacity.value = Math.min(0.20, entry.ringMat.uniforms.uOpacity.value * fade);
        }
      }
    }

    // 3. 精密机械浑天仪同步啮合齿轮传动 + 三重常平架进动 + 测地线笼与微缩行星运转
    astroSpin += safeDt * (0.28 + state.chartPulse * 2.6);
    for (let gi = 0; gi < orreryGears.length; gi++) {
      const gg = orreryGears[gi];
      gg.mesh.rotation.y = gg.phase + astroSpin * gg.ratio;
    }
    astroPivot.rotation.y = astroSpin * 0.55;
    astroEcliptic.rotation.z = Math.sin(elapsed * 0.55) * 0.26;
    astroInnerPivot.rotation.x = -0.44 + Math.cos(elapsed * 0.72) * 0.30;
    orrerySunCage.rotation.y = -astroSpin * 0.42;
    orrerySunCage.rotation.x = Math.sin(elapsed * 0.35) * 0.14;
    for (let oi = 0; oi < orreryPlanets.length; oi++) {
      const op = orreryPlanets[oi];
      op.carrier.rotation.y = op.phase + astroSpin * op.speed;
    }
    crystalStarInlay.rotation.y = elapsed * 0.4;

    if (state.chartPulse > 0.001) {
      state.chartPulse = Math.max(0, state.chartPulse - safeDt * 0.58);
      const pulse = Math.sin(state.chartPulse * Math.PI);
      scrollPulseMat.opacity = pulse * 0.54;
      const sc = 1.25 + (1.0 - state.chartPulse) * 0.45;
      scrollPulseHalo.scale.set(sc, sc * 0.82, 1);
      mats.iceCrystal.emissiveIntensity = 0.55 + pulse * 1.15;
      mats.orrerySunGold.emissiveIntensity = 0.58 + pulse * 0.26;
    } else {
      if (scrollPulseMat.opacity > 0) scrollPulseMat.opacity = 0;
      mats.iceCrystal.emissiveIntensity = 0.42 + (e.nightFactor ?? 1) * 0.25 + Math.sin(elapsed * 1.8) * 0.06;
      mats.orrerySunGold.emissiveIntensity = 0.52 + (e.nightFactor ?? 1) * 0.06 + Math.sin(elapsed * 2.1) * 0.03;
    }

    // 4. 茶案暖琥珀烛杯微光脉动（严控 0.42 柔暖琥珀不发白过曝）
    if (state.teaPulse > 0.001) {
      state.teaPulse = Math.max(0, state.teaPulse - safeDt * 0.62);
      const pulse = Math.sin(state.teaPulse * Math.PI);
      teaPulseMat.opacity = 0.20 + pulse * 0.40;
      const sc = 1.15 + pulse * 0.42;
      teaPulseHalo.scale.set(sc, sc * 0.9, 1);
      mats.votiveGlass.emissiveIntensity = 0.42 + pulse * 0.36;
    } else {
      const nightGlow = 0.14 + (e.nightFactor ?? 1) * 0.10 + (e.duskFactor ?? 0) * 0.06;
      teaPulseMat.opacity = nightGlow * (0.9 + 0.1 * Math.sin(elapsed * 4.5));
      teaPulseHalo.scale.set(1.10, 1.00, 1);
      mats.votiveGlass.emissiveIntensity = 0.34 + (e.nightFactor ?? 1) * 0.08;
    }
  }

  function dispose() {
    updaters.length = 0;
    lanternPosts.length = 0;
    starryPaintings.length = 0;
    floralClusters.length = 0;
    banners.length = 0;
    petalClusters.length = 0;
    dustMotes.length = 0;
    interactMarkers.length = 0;
    orreryGears.length = 0;
    orreryPlanets.length = 0;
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
