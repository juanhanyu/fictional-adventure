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

export const SCENE_META = {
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

export function buildScene(THREE, ctx) {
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
