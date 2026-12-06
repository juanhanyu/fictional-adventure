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

/** 数学 100% 周期无缝 2D Value-Noise 与 FBM（保证 wrapS/wrapT 拼接处零透视拼缝） */
function createPeriodicNoise2D(seed) {
  const s0 = (seed >>> 0) || 1;
  const hashInt = (ix, iy, period) => {
    const px = ((ix % period) + period) % period;
    const py = ((iy % period) + period) % period;
    let h = Math.imul(px, 374761393) ^ Math.imul(py, 668265263) ^ Math.imul(s0 + period * 131, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const samplePeriodic = (u, v, period) => {
    const fx = u * period;
    const fy = v * period;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const n00 = hashInt(ix, iy, period);
    const n10 = hashInt(ix + 1, iy, period);
    const n01 = hashInt(ix, iy + 1, period);
    const n11 = hashInt(ix + 1, iy + 1, period);
    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  };
  return (u, v, basePeriod = 4, octaves = 4) => {
    let val = 0;
    let amp = 0.52;
    let norm = 0;
    let p = basePeriod;
    for (let o = 0; o < octaves; o++) {
      val += amp * samplePeriodic(u, v, p);
      norm += amp;
      p *= 2;
      amp *= 0.5;
    }
    return val / Math.max(0.001, norm);
  };
}

function createForestFloorTextures(THREE, tracker) {
  const sz = 1024;
  const nSz = 256; // 像素级周期无缝 FBM 栅格，经双线性平滑放大至 1024 无缝底图
  const ncv = document.createElement('canvas');
  ncv.width = nSz;
  ncv.height = nSz;
  const nctx = ncv.getContext('2d');
  const img = nctx.createImageData(nSz, nSz);
  const data = img.data;

  const rcv = document.createElement('canvas');
  rcv.width = 512;
  rcv.height = 512;
  const rctx = rcv.getContext('2d');
  const rncv = document.createElement('canvas');
  rncv.width = nSz;
  rncv.height = nSz;
  const rnctx = rncv.getContext('2d');
  const rImg = rnctx.createImageData(nSz, nSz);
  const rData = rImg.data;

  const fbmMoss = createPeriodicNoise2D(8052026);
  const fbmSnow = createPeriodicNoise2D(8052099);
  const fbmDetail = createPeriodicNoise2D(8052177);
  const heightGrid = new Float32Array(nSz * nSz);

  for (let py = 0; py < nSz; py++) {
    const v = py / nSz;
    for (let px = 0; px < nSz; px++) {
      const u = px / nSz;
      const mVal = fbmMoss(u, v, 4, 4);
      const sVal = fbmSnow(u, v, 3, 4);
      const dVal = fbmDetail(u, v, 12, 3);
      const fineVal = fbmDetail(u, v, 24, 2);

      // 提润月照北林冻土 (#2e3a46) -> 幽润冷苔 (#2a4a44) -> 自然残雪斑 (#9ab2c8)，彻底消除前景死黑虚空
      const mossMix = Math.max(0, Math.min(1, (mVal - 0.32) * 2.15));
      const dirtMix = Math.max(0, Math.min(1, (0.48 - mVal) * 2.0));
      let r = 42 + dirtMix * 20 - mossMix * 4;
      let g = 56 + mossMix * 26 + dirtMix * 10;
      let b = 64 + mossMix * 16 + dirtMix * 4;

      // 细微微起伏层次（零波点、零圆斑）+ 粗砺冻土颗粒
      const grain = (dVal - 0.5) * 22 + (fineVal - 0.5) * 14;
      r += grain * 0.85;
      g += grain * 0.95;
      b += grain * 1.05;

      // 柔和自然冻霜残雪斑（多尺度 FBM 软过渡，把路地明暗比拉顺至 ~2:1）
      const snowField = sVal * 0.70 + dVal * 0.30;
      const snowMix = Math.max(0, Math.min(0.72, (snowField - 0.48) * 2.30));
      r = r + (154 - r) * snowMix;
      g = g + (178 - g) * snowMix;
      b = b + (200 - b) * snowMix;

      const idx = (py * nSz + px) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      data[idx + 3] = 255;

      // 高度场：残雪鼓丘 > 苔藓绒垫 > 粗砺冻土坑洼，供周期无缝 Sobel 法线烘焙
      heightGrid[py * nSz + px] = snowMix * 0.52 + mossMix * 0.24 + dVal * 0.36 + fineVal * 0.28 - dirtMix * 0.14;

      // 哑光冻雪与寒苔粗糙度严格落在 0.84 - 0.96（214 - 245），彻底杜绝油漆圆斑反光
      const roughNorm = 0.84 + (0.06 * mossMix + 0.05 * (1 - snowMix) + 0.03 * (dVal - 0.5));
      const rByte = Math.max(214, Math.min(246, Math.round(roughNorm * 255)));
      rData[idx] = rByte;
      rData[idx + 1] = rByte;
      rData[idx + 2] = rByte;
      rData[idx + 3] = 255;
    }
  }
  nctx.putImageData(img, 0, 0);
  rnctx.putImageData(rImg, 0, 0);

  // 周期无缝 Sobel 法线贴图（赋予荒野林地真实粗糙泥土/冻苔/雪堆颗粒立体起伏）
  const normCv = document.createElement('canvas');
  normCv.width = nSz;
  normCv.height = nSz;
  const normCtx = normCv.getContext('2d');
  const normImg = normCtx.createImageData(nSz, nSz);
  const nd = normImg.data;
  const nStrength = 2.65;
  const sampleH = (x, y) => heightGrid[(((y % nSz) + nSz) % nSz) * nSz + (((x % nSz) + nSz) % nSz)];
  for (let py = 0; py < nSz; py++) {
    for (let px = 0; px < nSz; px++) {
      const tl = sampleH(px - 1, py - 1);
      const tc = sampleH(px, py - 1);
      const tr = sampleH(px + 1, py - 1);
      const ml = sampleH(px - 1, py);
      const mr = sampleH(px + 1, py);
      const bl = sampleH(px - 1, py + 1);
      const bc = sampleH(px, py + 1);
      const br = sampleH(px + 1, py + 1);
      const dx = (tr + 2 * mr + br - tl - 2 * ml - bl) * nStrength;
      const dy = (bl + 2 * bc + br - tl - 2 * tc - tr) * nStrength;
      const dz = 1.0;
      const inv = 1.0 / Math.hypot(dx, dy, dz);
      const idx = (py * nSz + px) * 4;
      nd[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      nd[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      nd[idx + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255);
      nd[idx + 3] = 255;
    }
  }
  normCtx.putImageData(normImg, 0, 0);

  const cv = document.createElement('canvas');
  cv.width = sz;
  cv.height = sz;
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(ncv, 0, 0, sz, sz);

  rctx.imageSmoothingEnabled = true;
  rctx.drawImage(rncv, 0, 0, 512, 512);

  // 细碎交叉落松针、秋枫残叶碎与微霜纤丝（全部 3x3 [-sz, 0, +sz] 无缝循环绘制，杜绝跨边裁切拼缝）
  const rng = makeRng(8052026);
  const drawWrappedLine = (target, size, x0, y0, x1, y1) => {
    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        const ax = x0 + ox;
        const ay = y0 + oy;
        const bx = x1 + ox;
        const by = y1 + oy;
        if ((ax < -24 && bx < -24) || (ax > size + 24 && bx > size + 24)) continue;
        if ((ay < -24 && by < -24) || (ay > size + 24 && by > size + 24)) continue;
        target.beginPath();
        target.moveTo(ax, ay);
        target.lineTo(bx, by);
        target.stroke();
      }
    }
  };

  ctx.lineCap = 'round';
  for (let i = 0; i < 2400; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const ang = rng() * Math.PI * 2;
    const len = 5 + rng() * 12;
    const kind = rng();
    ctx.lineWidth = kind > 0.78 ? 1.15 : 1.5;
    if (kind < 0.42) {
      ctx.strokeStyle = 'rgba(66, 54, 38, 0.40)';
    } else if (kind < 0.74) {
      ctx.strokeStyle = 'rgba(32, 62, 52, 0.38)';
    } else if (kind < 0.84) {
      ctx.strokeStyle = 'rgba(116, 62, 44, 0.34)'; // 零星红枫枯叶细丝点缀
    } else {
      ctx.strokeStyle = 'rgba(164, 190, 212, 0.24)';
    }
    drawWrappedLine(ctx, sz, x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
  }

  // 林地微砾碎石（3x3 无缝循环绘制，增强粗砺荒野地面层次）
  for (let i = 0; i < 420; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const rx = 2.0 + rng() * 4.2;
    const ry = 1.4 + rng() * 2.8;
    const ang = rng() * Math.PI;
    const shade = 68 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgba(${shade}, ${shade + 8}, ${shade + 16}, 0.36)`;
    for (let ox = -sz; ox <= sz; ox += sz) {
      for (let oy = -sz; oy <= sz; oy += sz) {
        const ax = px + ox;
        const ay = py + oy;
        if (ax < -12 || ax > sz + 12 || ay < -12 || ay > sz + 12) continue;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // 枯枝碎纤细纹理（3x3 无缝循环，零圆点）
  rctx.lineCap = 'round';
  for (let i = 0; i < 360; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const ang = rng() * Math.PI * 2;
    const len = 4 + rng() * 9;
    rctx.strokeStyle = 'rgba(238, 238, 238, 0.35)';
    rctx.lineWidth = 1.4;
    drawWrappedLine(rctx, 512, x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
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

  const normalMap = tracker.tex(new THREE.CanvasTexture(normCv));
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(9, 6);

  return { map, roughnessMap, normalMap };
}

/** 有机蜿蜒踩踏冻泥/残雪/碎石松针林径贴图（四周噪声柔边羽化 Alpha + 嵌入风化步道踏石 + 法线凹凸，彻底消灭平滑纸片路感） */
function createOrganicTrailTextures(THREE, tracker) {
  const w = 512;
  const h = 256;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const tHeight = new Float32Array(w * h);

  const fbmMain = createPeriodicNoise2D(91041);
  const fbmEdge = createPeriodicNoise2D(91089);
  const fbmFine = createPeriodicNoise2D(91153);

  for (let py = 0; py < h; py++) {
    const v = py / (h - 1); // 0 = 北侧边, 0.5 = 路心, 1 = 南侧边
    const edgeDist = Math.abs(v - 0.5) * 2.0; // 0(中心) -> 1(边缘)
    for (let px = 0; px < w; px++) {
      const u = px / w;
      const nMain = fbmMain(u, v, 4, 4);
      const nEdge = fbmEdge(u, v, 6, 3);
      const nFine = fbmFine(u, v, 14, 3);
      const nGrit = fbmFine(u, v, 28, 2);

      // 路心压润踩实冷雪冻泥（反照率下压 30%，路地明暗比收敛至 ~2:1 彻底破除通屏亮白跑道感）
      const rut = Math.exp(-Math.pow((edgeDist - 0.28) * 5.2, 2)) * 0.28;
      const centerSnow = Math.max(0, 1.0 - edgeDist * 1.18);
      const snowBias = Math.max(0, Math.min(1, centerSnow * 0.52 + (nMain - 0.36) * 0.86 - rut));

      // 冻泥冷棕灰 (#3c4652) -> 踩实霜雪冷灰蓝 (#748a9e)
      let r = 58 + (116 - 58) * snowBias + (nFine - 0.5) * 18 + (nGrit - 0.5) * 12 - rut * 16;
      let g = 68 + (134 - 68) * snowBias + (nFine - 0.5) * 18 + (nGrit - 0.5) * 11 - rut * 15;
      let b = 80 + (152 - 80) * snowBias + (nFine - 0.5) * 16 + (nGrit - 0.5) * 10 - rut * 12;

      // 大幅有机噪声锯齿扰动羽化边缘 Alpha（彻底粉碎水平跑道分界直线）
      const warpedEdge = edgeDist + (nEdge - 0.5) * 0.56 + (nFine - 0.5) * 0.16;
      const tA = Math.max(0, Math.min(1, (1.0 - warpedEdge) / 0.58));
      const softA = tA * tA * (3 - 2 * tA);
      const alpha = Math.max(0, Math.min(1, softA * (0.68 + 0.18 * nMain)));

      const idx = (py * w + px) * 4;
      d[idx] = Math.max(0, Math.min(255, Math.round(r)));
      d[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      d[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      d[idx + 3] = Math.round(alpha * 255);

      tHeight[py * w + px] = 0.45 + snowBias * 0.28 - rut * 0.55 + nFine * 0.32 + nGrit * 0.24;
    }
  }
  ctx.putImageData(img, 0, 0);

  // 嵌入半埋风化步道石块与碎砾（在颜色层和高度场同步刻出凹凸石缝，横向无缝）
  const rng = makeRng(91207);
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 42; i++) {
    const sx = rng() * w;
    const sy = h * (0.26 + rng() * 0.48);
    const rx = 7 + rng() * 14;
    const ry = 4.5 + rng() * 8.5;
    const ang = (rng() - 0.5) * 0.7;
    const base = 74 + Math.floor(rng() * 34);
    for (const ox of [-w, 0, w]) {
      if (sx + ox < -24 || sx + ox > w + 24) continue;
      ctx.save();
      ctx.translate(sx + ox, sy);
      ctx.rotate(ang);
      ctx.fillStyle = `rgba(${base - 34}, ${base - 26}, ${base - 18}, 0.72)`;
      ctx.beginPath();
      ctx.ellipse(0, 1.8, rx + 2.2, ry + 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${base}, ${base + 9}, ${base + 18}, 0.68)`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(182, 208, 228, 0.26)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, -0.8, rx * 0.85, ry * 0.72, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.restore();
    }
    // 同步压印到高度场供法线贴图呈现立体踏石感
    const cs = Math.cos(-ang);
    const sn = Math.sin(-ang);
    const y0 = Math.max(1, Math.floor(sy - ry - 4));
    const y1 = Math.min(h - 2, Math.ceil(sy + ry + 4));
    for (let py = y0; py <= y1; py++) {
      for (let dx = Math.floor(-rx - 4); dx <= Math.ceil(rx + 4); dx++) {
        const px = ((Math.floor(sx) + dx) % w + w) % w;
        const lx = dx * cs - (py - sy) * sn;
        const ly = dx * sn + (py - sy) * cs;
        const r2 = (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry);
        if (r2 < 1.0) {
          tHeight[py * w + px] += (1.0 - r2) * 0.42;
        } else if (r2 < 1.35) {
          tHeight[py * w + px] -= (1.35 - r2) * 0.22;
        }
      }
    }
  }

  // 沿路径边缘散落细碎松针、霜尘与细砾（横向无缝）
  ctx.lineCap = 'round';
  for (let i = 0; i < 660; i++) {
    const x = rng() * w;
    const edgePick = rng() > 0.35 ? (rng() > 0.5 ? 0.14 + rng() * 0.24 : 0.62 + rng() * 0.24) : 0.25 + rng() * 0.5;
    const y = edgePick * h;
    const ang = rng() * Math.PI * 2;
    const len = 4 + rng() * 8;
    ctx.strokeStyle = rng() > 0.42 ? 'rgba(54, 46, 36, 0.40)' : 'rgba(28, 52, 46, 0.34)';
    ctx.lineWidth = 1.25;
    for (const ox of [-w, 0, w]) {
      ctx.beginPath();
      ctx.moveTo(x + ox, y);
      ctx.lineTo(x + ox + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 从林径高度场烘焙 Sobel 法线贴图（X 轴周期无缝，Y 轴 Clamp）
  const tNormCv = document.createElement('canvas');
  tNormCv.width = w;
  tNormCv.height = h;
  const tNormCtx = tNormCv.getContext('2d');
  const tNormImg = tNormCtx.createImageData(w, h);
  const tnd = tNormImg.data;
  const tStrength = 2.4;
  const sampleTH = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = Math.max(0, Math.min(h - 1, y));
    return tHeight[wy * w + wx];
  };
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const dx = (sampleTH(px + 1, py - 1) + 2 * sampleTH(px + 1, py) + sampleTH(px + 1, py + 1)
        - sampleTH(px - 1, py - 1) - 2 * sampleTH(px - 1, py) - sampleTH(px - 1, py + 1)) * tStrength;
      const dy = (sampleTH(px - 1, py + 1) + 2 * sampleTH(px, py + 1) + sampleTH(px + 1, py + 1)
        - sampleTH(px - 1, py - 1) - 2 * sampleTH(px, py - 1) - sampleTH(px + 1, py - 1)) * tStrength;
      const inv = 1.0 / Math.hypot(dx, dy, 1.0);
      const idx = (py * w + px) * 4;
      tnd[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      tnd[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      tnd[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      tnd[idx + 3] = 255;
    }
  }
  tNormCtx.putImageData(tNormImg, 0, 0);

  // 生成与林径高度场对齐的干地哑光粗糙度图（踏石石面 0.78–0.88，石缝/冻泥/松针 0.90–0.96）
  const tRoughCv = document.createElement('canvas');
  tRoughCv.width = w;
  tRoughCv.height = h;
  const tRoughCtx = tRoughCv.getContext('2d');
  const tRoughImg = tRoughCtx.createImageData(w, h);
  const trd = tRoughImg.data;
  for (let i = 0; i < w * h; i++) {
    const hv = tHeight[i];
    const stoneMask = Math.max(0, Math.min(1, (hv - 0.66) * 2.8));
    const rVal = 0.92 - stoneMask * 0.11 + ((i % 7) - 3) * 0.004;
    const rb = Math.max(198, Math.min(244, Math.round(rVal * 255)));
    const p = i * 4;
    trd[p] = rb;
    trd[p + 1] = rb;
    trd[p + 2] = rb;
    trd[p + 3] = 255;
  }
  tRoughCtx.putImageData(tRoughImg, 0, 0);

  const map = tracker.tex(new THREE.CanvasTexture(cv));
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const normalMap = tracker.tex(new THREE.CanvasTexture(tNormCv));
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.ClampToEdgeWrapping;

  const roughnessMap = tracker.tex(new THREE.CanvasTexture(tRoughCv));
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;

  return { map, normalMap, roughnessMap };
}

/** 保留树桩顶面：温暖风化雪松年轮断面 + 放射干裂 + 边沿柔霜贴图 */
function createStumpCrossSectionTex(THREE, tracker) {
  const sz = 256;
  const cv = document.createElement('canvas');
  cv.width = sz;
  cv.height = sz;
  const ctx = cv.getContext('2d');
  const rng = makeRng(61423);
  const cx = 128;
  const cy = 128;

  ctx.fillStyle = '#382a20';
  ctx.fillRect(0, 0, sz, sz);

  const bg = ctx.createRadialGradient(cx, cy, 6, cx, cy, 122);
  bg.addColorStop(0.0, '#6e5038');
  bg.addColorStop(0.45, '#8c694a');
  bg.addColorStop(0.80, '#ab8967');
  bg.addColorStop(0.90, '#4a3627');
  bg.addColorStop(1.0, '#2a1f18');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  for (let r = 10; r < 108; r += 6) {
    ctx.strokeStyle = r % 12 < 6 ? 'rgba(54, 34, 20, 0.52)' : 'rgba(92, 62, 38, 0.34)';
    ctx.lineWidth = 1.2 + rng() * 1.1;
    ctx.beginPath();
    for (let a = 0; a <= 42; a++) {
      const ang = (a / 42) * Math.PI * 2;
      const wob = Math.sin(ang * 3 + r * 0.18) * 2.4 + Math.cos(ang * 5) * 1.2;
      const px = cx + Math.cos(ang) * (r + wob);
      const py = cy + Math.sin(ang) * (r + wob);
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 放射状风化木裂
  ctx.strokeStyle = 'rgba(28, 18, 12, 0.65)';
  ctx.lineWidth = 2.0;
  for (let k = 0; k < 5; k++) {
    const ang = k * 1.26 + 0.35;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 8, cy + Math.sin(ang) * 8);
    ctx.lineTo(cx + Math.cos(ang) * (76 + rng() * 26), cy + Math.sin(ang) * (76 + rng() * 26));
    ctx.stroke();
  }

  // 偏侧自然薄霜残雪（让树桩顶面层次鲜明，绝不死黑）
  const frost = ctx.createRadialGradient(cx - 28, cy - 26, 8, cx - 18, cy - 16, 86);
  frost.addColorStop(0.0, 'rgba(202, 222, 238, 0.58)');
  frost.addColorStop(0.55, 'rgba(176, 202, 224, 0.24)');
  frost.addColorStop(1.0, 'rgba(176, 202, 224, 0.0)');
  ctx.fillStyle = frost;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.fill();

  const tex = tracker.tex(new THREE.CanvasTexture(cv));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 北境风化青灰花岗岩 PBR 纹理（层理、矿物颗粒、寒苔渍与风化裂纹，彻底告别无纹理煤块石） */
function createWeatheredForestRockTex(THREE, tracker) {
  const sz = 256;
  const cv = document.createElement('canvas');
  cv.width = sz;
  cv.height = sz;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(sz, sz);
  const d = img.data;
  const fbmA = createPeriodicNoise2D(55213);
  const fbmB = createPeriodicNoise2D(55291);

  for (let py = 0; py < sz; py++) {
    const v = py / sz;
    for (let px = 0; px < sz; px++) {
      const u = px / sz;
      const n1 = fbmA(u, v, 4, 4);
      const n2 = fbmB(u, v, 10, 3);
      const streak = Math.sin((v * 5.0 + n1 * 2.2) * Math.PI * 2) * 0.5 + 0.5;
      const moss = Math.max(0, (n1 - 0.58) * 1.9);

      let r = 82 + n1 * 42 + (n2 - 0.5) * 28 + streak * 10 - moss * 26;
      let g = 98 + n1 * 44 + (n2 - 0.5) * 28 + streak * 12 + moss * 6;
      let b = 114 + n1 * 46 + (n2 - 0.5) * 26 + streak * 12 - moss * 14;

      const idx = (py * sz + px) * 4;
      d[idx] = Math.max(0, Math.min(255, Math.round(r)));
      d[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      d[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // 细微石裂纹
  const rng = makeRng(55331);
  ctx.strokeStyle = 'rgba(26, 36, 48, 0.42)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 14; i++) {
    let x = rng() * sz;
    let y = rng() * sz;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rng() - 0.5) * 26;
      y += 8 + rng() * 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = tracker.tex(new THREE.CanvasTexture(cv));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createBoundarySteleTextures(THREE, tracker, H) {
  const w = 512;
  const h = 768;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');

  const bcv = document.createElement('canvas');
  bcv.width = w;
  bcv.height = h;
  const bctx = bcv.getContext('2d');

  const ecv = document.createElement('canvas');
  ecv.width = w;
  ecv.height = h;
  const ectx = ecv.getContext('2d');
  const rng = makeRng(4419);

  // 1. 风化北境青岩基底（提润中灰层理肌理，保证夜间石质可读、绝不死黑）
  const sg = ctx.createLinearGradient(0, 0, 0, h);
  sg.addColorStop(0, '#667687');
  sg.addColorStop(0.45, '#4d5d6e');
  sg.addColorStop(0.82, '#3a4857');
  sg.addColorStop(1, '#2a3642');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // 石材天然颗粒、矿物脉与风化微坑
  for (let i = 0; i < 1200; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const pw = 2 + rng() * 16;
    const ph = 2 + rng() * 10;
    const kind = rng();
    if (kind < 0.36) {
      ctx.fillStyle = `rgba(18, 26, 36, ${(0.08 + rng() * 0.14).toFixed(3)})`;
      bctx.fillStyle = `rgba(60, 60, 60, ${(0.12 + rng() * 0.16).toFixed(3)})`;
    } else if (kind < 0.68) {
      ctx.fillStyle = `rgba(148, 170, 192, ${(0.05 + rng() * 0.10).toFixed(3)})`;
      bctx.fillStyle = `rgba(180, 180, 180, ${(0.10 + rng() * 0.14).toFixed(3)})`;
    } else if (kind < 0.86) {
      // 寒苔浸染（底部与边角偏浓）
      const mossBias = py > h * 0.55 ? 0.24 : 0.10;
      ctx.fillStyle = `rgba(34, 62, 54, ${(mossBias * rng()).toFixed(3)})`;
      bctx.fillStyle = 'rgba(138, 138, 138, 0.08)';
    } else {
      // 缝隙浅霜斑
      ctx.fillStyle = `rgba(206, 224, 240, ${(0.08 + rng() * 0.10).toFixed(3)})`;
      bctx.fillStyle = 'rgba(165, 165, 165, 0.10)';
    }
    ctx.fillRect(px, py, pw, ph);
    bctx.fillRect(px, py, pw, ph);
  }

  // 纵向风化水痕与细微石裂
  for (let i = 0; i < 18; i++) {
    const sx = 24 + rng() * (w - 48);
    const sy = 10 + rng() * 220;
    const len = 120 + rng() * 340;
    const grad = ctx.createLinearGradient(sx, sy, sx, sy + len);
    grad.addColorStop(0, 'rgba(14, 20, 28, 0.22)');
    grad.addColorStop(1, 'rgba(14, 20, 28, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2 + rng() * 5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (rng() - 0.5) * 14, sy + len);
    ctx.stroke();
  }

  // 2. 凿刻石质内嵌双框（上左深阴影 + 下右冷月受光倒角，呈现真实浮雕凹槽）
  const drawChiseledRect = (x, y, rw, rh, lw) => {
    ctx.save();
    ctx.lineWidth = lw;
    // 凹槽背阴
    ctx.strokeStyle = 'rgba(12, 18, 26, 0.78)';
    ctx.strokeRect(x, y, rw, rh);
    // 受光石唇
    ctx.strokeStyle = 'rgba(182, 204, 224, 0.42)';
    ctx.lineWidth = Math.max(1.5, lw * 0.55);
    ctx.strokeRect(x + 2, y + 2, rw, rh);
    ctx.restore();

    bctx.save();
    bctx.strokeStyle = '#323232';
    bctx.lineWidth = lw + 1;
    bctx.strokeRect(x, y, rw, rh);
    bctx.restore();
  };
  drawChiseledRect(20, 20, w - 40, h - 40, 5);
  drawChiseledRect(34, 34, w - 68, h - 68, 2.5);

  // 3. 凿刻北境猎人星盘警戒浮雕（真实石雕阴阳面，告别生硬矢量线与黄色PPT菱形）
  const drawEngravedPath = (drawFn, lineW, emissiveCol, emissiveAlpha = 0.65) => {
    // (a) 漫反射下右石唇冷光倒角
    ctx.save();
    ctx.translate(2.2, 2.2);
    ctx.strokeStyle = 'rgba(190, 212, 232, 0.44)';
    ctx.fillStyle = 'rgba(190, 212, 232, 0.36)';
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawFn(ctx);
    ctx.restore();

    // (b) 漫反射深凿阴影槽
    ctx.save();
    ctx.strokeStyle = 'rgba(16, 24, 34, 0.88)';
    ctx.fillStyle = 'rgba(18, 26, 36, 0.86)';
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawFn(ctx);
    ctx.restore();

    // (c) 槽底古铜/冷银嵌石微纹
    ctx.save();
    ctx.strokeStyle = 'rgba(166, 174, 152, 0.42)';
    ctx.fillStyle = 'rgba(176, 182, 158, 0.38)';
    ctx.lineWidth = Math.max(1.2, lineW * 0.36);
    drawFn(ctx);
    ctx.restore();

    // (d) 凹凸深槽贴图
    bctx.save();
    bctx.strokeStyle = '#242424';
    bctx.fillStyle = '#282828';
    bctx.lineWidth = lineW + 1.5;
    bctx.lineCap = 'round';
    bctx.lineJoin = 'round';
    drawFn(bctx);
    bctx.restore();

    // (e) 克制柔和的刻槽微光（仅槽底细线，净雪后优雅唤醒）
    if (emissiveCol) {
      ectx.save();
      ectx.globalAlpha = emissiveAlpha;
      ectx.strokeStyle = emissiveCol;
      ectx.fillStyle = emissiveCol;
      ectx.shadowColor = emissiveCol;
      ectx.shadowBlur = 10;
      ectx.lineWidth = Math.max(1.8, lineW * 0.55);
      ectx.lineCap = 'round';
      ectx.lineJoin = 'round';
      drawFn(ectx);
      ectx.restore();
    }
  };

  // 上方北境猎人古星盾纹章
  drawEngravedPath((t) => {
    t.beginPath();
    t.arc(256, 156, 74, 0, Math.PI * 2);
    t.stroke();
    t.beginPath();
    t.arc(256, 156, 58, 0, Math.PI * 2);
    t.stroke();
    // 八芒罗盘刻度线
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rIn = i % 2 === 0 ? 32 : 46;
      const rOut = 72;
      t.beginPath();
      t.moveTo(256 + Math.cos(a) * rIn, 156 + Math.sin(a) * rIn);
      t.lineTo(256 + Math.cos(a) * rOut, 156 + Math.sin(a) * rOut);
      t.stroke();
    }
    // 中心北星尖盾
    t.beginPath();
    t.moveTo(256, 108);
    t.lineTo(294, 156);
    t.lineTo(256, 204);
    t.lineTo(218, 156);
    t.closePath();
    t.stroke();
  }, 4.2, '#e2c97e', 0.72);

  // 提瓦特/枫丹风纯矢量异世界警戒古碑铭文（受光冷月石唇 + 极深凿槽 + 微暖自发光符文，零汉字/英文字母/数字！）
  drawEngravedPath((t) => {
    t.beginPath();
    t.moveTo(256, 260);
    t.lineTo(256, 596);
    t.stroke();
  }, 3.6, '#e8d8a2', 0.66);

  if (H && typeof H.drawFantasyScript === 'function') {
    const runeRows = [292, 356, 420, 484, 548];
    runeRows.forEach((ry, idx) => {
      [148, 364].forEach((rx, col) => {
        const seed = 6401 + idx * 31 + col * 17;
        // 漫反射下右冷月亮石唇
        H.drawFantasyScript(ctx, rx + 2.2, ry + 2.2, 160, {
          size: 24, color: 'rgba(218, 234, 248, 0.70)', accentColor: 'rgba(218, 234, 248, 0.70)', align: 'center', seed, density: 0.80,
        });
        // 深黑阴刻槽
        H.drawFantasyScript(ctx, rx, ry, 160, {
          size: 24, color: '#090e15', accentColor: '#1a2534', align: 'center', seed, density: 0.80, weight: 3.4,
        });
        // 刻底微浅古金岩色
        H.drawFantasyScript(ctx, rx - 0.5, ry - 0.5, 160, {
          size: 24, color: 'rgba(216, 206, 174, 0.54)', accentColor: 'rgba(226, 204, 148, 0.58)', align: 'center', seed, density: 0.80, weight: 1.6,
        });
        // 凹凸通道深槽
        H.drawFantasyScript(bctx, rx + 2, ry + 2, 160, {
          size: 24, color: '#dcdcdc', accentColor: '#dcdcdc', align: 'center', seed, density: 0.80,
        });
        H.drawFantasyScript(bctx, rx, ry, 160, {
          size: 24, color: '#141414', accentColor: '#141414', align: 'center', seed, density: 0.80, weight: 3.2,
        });
        // 自发光暖金符文槽
        H.drawFantasyScript(ectx, rx, ry, 160, {
          size: 24, color: 'rgba(232, 216, 162, 0.68)', accentColor: 'rgba(186, 230, 253, 0.72)', align: 'center', seed, density: 0.80, glowColor: '#e8d8a2',
        });
      });
    });
  }

  // 底部古典北境石刻山字折线纹（取代廉价黄色PPT菱形）
  drawEngravedPath((t) => {
    t.beginPath();
    t.moveTo(64, 650);
    t.lineTo(448, 650);
    t.moveTo(64, 706);
    t.lineTo(448, 706);
    t.stroke();
    t.beginPath();
    const segs = 12;
    const stepX = (448 - 64) / segs;
    for (let i = 0; i <= segs; i++) {
      const rx = 64 + i * stepX;
      const ry = i % 2 === 0 ? 696 : 660;
      if (i === 0) t.moveTo(rx, ry);
      else t.lineTo(rx, ry);
    }
    t.stroke();
  }, 3.2, '#9ec5d8', 0.34);

  // 4. P0-3: 三道粗粝凶猛巨兽撕裂爪痕（深黑宽裂沟 + 粗粝崩落碎岩碴 + 极克制断续晶光，彻底告别匀速青色霓虹线）
  const clawPaths = [
    { x0: 92, y0: 242, cx: 232, cy: 360, x1: 426, y1: 486, maxW: 24 },
    { x0: 66, y0: 318, cx: 218, cy: 434, x1: 410, y1: 564, maxW: 28 },
    { x0: 100, y0: 396, cx: 248, cy: 508, x1: 432, y1: 622, maxW: 21 },
  ];
  const quadPt = (p, t) => {
    const u = 1 - t;
    return {
      x: u * u * p.x0 + 2 * u * t * p.cx + t * t * p.x1,
      y: u * u * p.y0 + 2 * u * t * p.cy + t * t * p.y1,
    };
  };
  clawPaths.forEach((cp, cIdx) => {
    const steps = 46;
    const leftPts = [];
    const rightPts = [];
    const centerPts = [];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const pt = quadPt(cp, t);
      const ptNext = quadPt(cp, Math.min(1, t + 0.02));
      const dx = ptNext.x - pt.x;
      const dy = ptNext.y - pt.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      // 入爪猛裂、中段深宽、尾端撕裂收尖 + 粗粝崩岩锯齿缺口
      const envW = Math.pow(Math.sin(t * Math.PI), 0.68) * (1.22 - 0.56 * t);
      const jagL = (Math.sin(t * 49 + cIdx * 3.1) * 0.24 + Math.cos(t * 97 + cIdx) * 0.16);
      const jagR = (Math.cos(t * 57 + cIdx * 2.4) * 0.24 + Math.sin(t * 89 - cIdx) * 0.16);
      const halfW = cp.maxW * 0.5 * envW;
      centerPts.push(pt);
      leftPts.push({ x: pt.x + nx * halfW * (1 + jagL), y: pt.y + ny * halfW * (1 + jagL) });
      rightPts.push({ x: pt.x - nx * halfW * (1 + jagR), y: pt.y - ny * halfW * (1 + jagR) });
    }

    const traceGouge = (target, ox = 0, oy = 0, scaleW = 1.0) => {
      target.beginPath();
      for (let s = 0; s <= steps; s++) {
        const cx = centerPts[s].x;
        const cy = centerPts[s].y;
        const lx = cx + (leftPts[s].x - cx) * scaleW + ox;
        const ly = cy + (leftPts[s].y - cy) * scaleW + oy;
        if (s === 0) target.moveTo(lx, ly);
        else target.lineTo(lx, ly);
      }
      for (let s = steps; s >= 0; s--) {
        const cx = centerPts[s].x;
        const cy = centerPts[s].y;
        const rx = cx + (rightPts[s].x - cx) * scaleW + ox;
        const ry = cy + (rightPts[s].y - cy) * scaleW + oy;
        target.lineTo(rx, ry);
      }
      target.closePath();
    };

    // (a) 粗粝崩落碎岩碴外缘（亮灰砸碎石屑唇）
    ctx.save();
    traceGouge(ctx, 2.8, 3.4, 1.36);
    ctx.fillStyle = 'rgba(188, 208, 226, 0.50)';
    ctx.fill();
    ctx.restore();

    // 沿爪槽边缘点凿不规则崩落碎岩碴棱角块
    ctx.save();
    for (let ch = 4; ch < steps - 4; ch += 3) {
      const sidePt = ch % 2 === 0 ? leftPts[ch] : rightPts[ch];
      const chipR = 3.5 + rng() * 6.0;
      ctx.fillStyle = rng() > 0.45 ? 'rgba(202, 220, 236, 0.54)' : 'rgba(22, 30, 42, 0.72)';
      ctx.beginPath();
      ctx.moveTo(sidePt.x - chipR, sidePt.y - chipR * 0.4);
      ctx.lineTo(sidePt.x + chipR * 0.8, sidePt.y - chipR * 0.7);
      ctx.lineTo(sidePt.x + chipR, sidePt.y + chipR * 0.6);
      ctx.lineTo(sidePt.x - chipR * 0.5, sidePt.y + chipR * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // (b) 深黑宽裂沟主体 + 极深中脊裂底
    ctx.save();
    traceGouge(ctx, 0, 0, 1.0);
    ctx.fillStyle = '#070c13';
    ctx.fill();
    traceGouge(ctx, 0, 0, 0.46);
    ctx.fillStyle = '#020408';
    ctx.fill();
    ctx.restore();

    // (c) 崩裂侧向放射微石裂纹
    ctx.save();
    ctx.strokeStyle = 'rgba(10, 16, 24, 0.84)';
    ctx.lineWidth = 1.9;
    for (let k = 0; k < 8; k++) {
      const idx = 5 + k * 5;
      const p = centerPts[Math.min(steps, idx)];
      const ang = (k % 2 === 0 ? -1 : 1) * (0.62 + rng() * 0.55) + 0.58;
      const clen = 14 + rng() * 24;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(ang) * clen, p.y + Math.sin(ang) * clen);
      ctx.stroke();
    }
    ctx.restore();

    // (d) 凹凸贴图粗粝深凿宽沟壑 + 亮唇
    bctx.save();
    traceGouge(bctx, 2.2, 2.6, 1.32);
    bctx.fillStyle = '#cccccc';
    bctx.fill();
    traceGouge(bctx, 0, 0, 1.06);
    bctx.fillStyle = '#060606';
    bctx.fill();
    bctx.restore();

    // (e) 极克制断续残霜冰晶微光（彻底取消贯穿整沟的匀速青色霓虹带，仅留 4 段短促碎晶光）
    ectx.save();
    ectx.strokeStyle = 'rgba(128, 198, 232, 0.34)';
    ectx.shadowColor = '#38bdf8';
    ectx.shadowBlur = 4;
    ectx.lineCap = 'round';
    for (let seg = 0; seg < 4; seg++) {
      const s0 = 7 + seg * 9 + (cIdx % 2) * 2;
      const s1 = Math.min(steps - 4, s0 + 3);
      ectx.lineWidth = 2.0 + (seg % 2) * 1.1;
      ectx.beginPath();
      for (let s = s0; s <= s1; s++) {
        if (s === s0) ectx.moveTo(centerPts[s].x, centerPts[s].y);
        else ectx.lineTo(centerPts[s].x, centerPts[s].y);
      }
      ectx.stroke();
    }
    ectx.restore();
  });

  const map = tracker.tex(new THREE.CanvasTexture(cv));
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = tracker.tex(new THREE.CanvasTexture(bcv));
  bumpMap.anisotropy = 4;

  const emissiveMap = tracker.tex(new THREE.CanvasTexture(ecv));
  if ('SRGBColorSpace' in THREE) emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap, emissiveMap };
}

/** P0-3: 碑面受光照薄冰霜材质（彻底废除四边矩形 rimFrost 发光白框，仅在顶肩与底脚自然落霜，吃真实光照与雾） */
function createSteleFrostCoatMat(THREE, tracker) {
  const w = 512;
  const h = 768;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  const rng = makeRng(78413);
  ctx.clearRect(0, 0, w, h);

  // 1. 仅在顶肩弧线下方自然滴落几缕不规则冰霜挂霜（零左右竖边矩形框！）
  for (let i = 0; i < 18; i++) {
    const fx = 64 + rng() * (w - 128);
    const fy = 10 + rng() * 64;
    const rx = 22 + rng() * 44;
    const ry = 18 + rng() * 42;
    const g = ctx.createRadialGradient(fx, fy, 2, fx, fy + ry * 0.25, Math.max(rx, ry));
    g.addColorStop(0.0, 'rgba(198, 220, 238, 0.42)');
    g.addColorStop(0.55, 'rgba(164, 194, 218, 0.18)');
    g.addColorStop(1.0, 'rgba(150, 184, 212, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. 仅在底脚溅雪区自然积附不规则微霜（y > 88%）
  for (let i = 0; i < 16; i++) {
    const fx = 52 + rng() * (w - 104);
    const fy = h - 18 - rng() * 54;
    const rx = 24 + rng() * 48;
    const ry = 14 + rng() * 28;
    const g = ctx.createRadialGradient(fx, fy, 2, fx, fy, Math.max(rx, ry));
    g.addColorStop(0.0, 'rgba(186, 210, 230, 0.36)');
    g.addColorStop(0.60, 'rgba(156, 186, 212, 0.14)');
    g.addColorStop(1.0, 'rgba(148, 178, 206, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. 零星极细微霜晶划痕（不遮挡碑心文字与爪痕）
  ctx.strokeStyle = 'rgba(208, 228, 244, 0.16)';
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 22; k++) {
    const isTop = k < 12;
    const sx = 86 + rng() * (w - 172);
    const sy = isTop ? (18 + rng() * 90) : (h - 22 - rng() * 78);
    const ang = rng() * Math.PI * 2;
    const len = 8 + rng() * 18;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    ctx.stroke();
  }

  const frostTex = tracker.tex(new THREE.CanvasTexture(cv));
  if ('SRGBColorSpace' in THREE) frostTex.colorSpace = THREE.SRGBColorSpace;
  frostTex.needsUpdate = true;

  return tracker.mat(new THREE.MeshStandardMaterial({
    map: frostTex,
    color: 0xa4bed4,
    roughness: 0.78,
    metalness: 0.04,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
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

/** 光滑有机风化溪石/林间巨岩（无缝方向噪声位移 + 可选顶面法线薄雪顶点色，告别尖锐多面体与死黑煤块） */
function createOrganicBoulderGeo(THREE, tracker, {
  radius = 0.46,
  segW = 18,
  segH = 13,
  seed = 1,
  flattenBottom = 0.34,
  roughAmp = 0.16,
  withSnowVertexColor = false,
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

  if (withSnowVertexColor) {
    const norm = geo.attributes.normal;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const ny = norm.getY(i);
      const nx = norm.getX(i);
      const nz = norm.getZ(i);
      const snowNoise = 0.08 * Math.sin(nx * 5.2 + s1) * Math.cos(nz * 4.7 - s2);
      const snowT = Math.max(0, Math.min(1, (ny + snowNoise - 0.42) / 0.36));
      const ao = Math.max(0.58, Math.min(1.0, 0.78 + ny * 0.24));
      // 侧面风化青灰 -> 顶面法线薄雪（柔灰冰白，不刺眼）
      const r = (0.76 * ao) * (1 - snowT) + 0.92 * snowT;
      const g = (0.82 * ao) * (1 - snowT) + 0.96 * snowT;
      const b = (0.88 * ao) * (1 - snowT) + 1.00 * snowT;
      cols[i * 3] = r;
      cols[i * 3 + 1] = g;
      cols[i * 3 + 2] = b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  }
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

/** 高精手绘覆霜羽状冰蕨贴图（精细对生羽片 + 中肋寒霜 + Alpha 镂空，彻底消灭低模锯齿三角） */
function createFrostedFernFrondTex(THREE, tracker) {
  const w = 256;
  const h = 512;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // 柔和纤细的中肋叶轴（底 y=496 -> 顶 y=18）
  const stemGrad = ctx.createLinearGradient(128, 496, 128, 18);
  stemGrad.addColorStop(0, '#1d3b32');
  stemGrad.addColorStop(0.55, '#3b6d5e');
  stemGrad.addColorStop(1, '#98c7c4');
  ctx.strokeStyle = stemGrad;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 498);
  ctx.quadraticCurveTo(130, 260, 128, 22);
  ctx.stroke();

  // 18 对细腻羽状小叶（基部略短 -> 中下宽展 -> 顶端柔美收尖，带叶脉与覆霜叶缘）
  const pairs = 18;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1); // 0=底 1=顶
    const py = 468 - t * 432;
    const span = Math.sin(Math.pow(t * 0.92 + 0.08, 0.78) * Math.PI) * 108 * (1.0 - 0.16 * t);
    const leafW = Math.max(5.5, (14.5 - t * 7.5));
    const lift = 14 + t * 24;

    for (const side of [-1, 1]) {
      const tipX = 128 + side * span;
      const tipY = py - lift;
      const midX = 128 + side * span * 0.52;
      const midY = py - lift * 0.42;

      const grad = ctx.createLinearGradient(128, py, tipX, tipY);
      grad.addColorStop(0, '#22473c');
      grad.addColorStop(0.58, '#467d6c');
      grad.addColorStop(0.86, '#7cb0a6');
      grad.addColorStop(1.0, '#cfe8f0');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(128, py + 2);
      ctx.quadraticCurveTo(midX, midY - leafW * 0.82, tipX, tipY);
      ctx.quadraticCurveTo(midX, midY + leafW * 0.68, 128, py - 2);
      ctx.closePath();
      ctx.fill();

      // 细微锯齿裂片与冷霜高光脉
      ctx.strokeStyle = 'rgba(205, 234, 245, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(128 + side * 4, py);
      ctx.quadraticCurveTo(midX, midY - 1, tipX - side * 3, tipY + 1);
      ctx.stroke();
    }
  }

  // 顶芽细羽尖
  ctx.fillStyle = '#a8d6d6';
  ctx.beginPath();
  ctx.moveTo(122, 38);
  ctx.quadraticCurveTo(128, 6, 134, 38);
  ctx.closePath();
  ctx.fill();

  const tex = tracker.tex(new THREE.CanvasTexture(cv));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** 细腻弧垂覆霜蕨丛几何（8 片光滑弯曲拱卡 + 精准 UV 映射羽状透明贴图，零低模三角锯齿） */
function createArchedFernClusterGeo(THREE, tracker) {
  const frondGeos = [];
  const frondSpecs = [
    { ang: 0.0, len: 0.56, width: 0.25, arch: 0.28, pitch: 0.42 },
    { ang: 0.82, len: 0.50, width: 0.23, arch: 0.25, pitch: 0.48 },
    { ang: 1.68, len: 0.58, width: 0.26, arch: 0.30, pitch: 0.38 },
    { ang: 2.52, len: 0.48, width: 0.22, arch: 0.24, pitch: 0.52 },
    { ang: 3.38, len: 0.54, width: 0.25, arch: 0.28, pitch: 0.44 },
    { ang: 4.22, len: 0.52, width: 0.24, arch: 0.26, pitch: 0.46 },
    { ang: 5.10, len: 0.46, width: 0.21, arch: 0.22, pitch: 0.54 },
    // 中央 2 片略挺拔嫩蕨
    { ang: 1.18, len: 0.36, width: 0.18, arch: 0.28, pitch: 0.72 },
    { ang: 4.45, len: 0.38, width: 0.19, arch: 0.30, pitch: 0.68 },
  ];
  const segs = 8;

  for (let f = 0; f < frondSpecs.length; f++) {
    const sp = frondSpecs[f];
    const cosA = Math.cos(sp.ang);
    const sinA = Math.sin(sp.ang);
    const sideX = -sinA;
    const sideZ = cosA;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const horiz = sp.len * Math.pow(t, 0.90) * (1.0 - 0.16 * sp.pitch);
      const y = sp.arch * Math.sin(t * Math.PI * 0.80) + sp.pitch * 0.26 * t * (1 - t * 0.55);
      const halfW = sp.width * 0.5;
      const cx = cosA * horiz;
      const cz = sinA * horiz;
      const cupLift = halfW * 0.14 * (1 - t * 0.4);

      positions.push(
        cx - sideX * halfW, y + cupLift, cz - sideZ * halfW,
        cx, y, cz,
        cx + sideX * halfW, y + cupLift, cz + sideZ * halfW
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
    fg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    fg.setIndex(indices);
    fg.computeVertexNormals();
    frondGeos.push(fg);
  }
  return tracker.geo(mergeGeometries(THREE, frondGeos));
}

/** 3A 主角巨根古松体积核无缝针叶贴图（冷松墨绿 + 霜蓝过渡，绝不外挂 90° X 平板补丁） */
function createAncientPineCoreTex(THREE, tracker) {
  const sz = 256;
  const cv = document.createElement('canvas');
  cv.width = sz;
  cv.height = sz;
  const ctx = cv.getContext('2d');
  const rng = makeRng(9031);
  ctx.fillStyle = '#1b383d';
  ctx.fillRect(0, 0, sz, sz);

  const pal = [
    'rgba(22, 52, 56, 0.85)',
    'rgba(34, 72, 74, 0.82)',
    'rgba(52, 96, 94, 0.78)',
    'rgba(132, 176, 198, 0.56)',
    'rgba(212, 232, 246, 0.42)',
  ];
  // 周期性无缝铺陈细密云杉松针团（上下左右镜像包绕，彻底消除体积核贴图接缝）
  for (let i = 0; i < 240; i++) {
    const cx = rng() * sz;
    const cy = rng() * sz;
    const ang = rng() * Math.PI * 2;
    const len = 10 + rng() * 18;
    const col = pal[Math.min(pal.length - 1, Math.floor(rng() * rng() * pal.length))];
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.8 + rng() * 1.6;
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const px = cx + ox * sz;
        const py = cy + oy * sz;
        if (px < -24 || px > sz + 24 || py < -24 || py > sz + 24) continue;
        ctx.beginPath();
        ctx.moveTo(px - Math.cos(ang) * len * 0.45, py - Math.sin(ang) * len * 0.45);
        ctx.lineTo(px + Math.cos(ang) * len * 0.55, py + Math.sin(ang) * len * 0.55);
        ctx.stroke();
      }
    }
  }

  const tex = tracker.tex(new THREE.CanvasTexture(cv));
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.0, 2.0);
  tex.anisotropy = 4;
  return tex;
}

/** 3A 拱弯球冠松针叶卡几何（3x3 细分凸弧面，零平直 PlaneGeometry 刀片侧缝） */
function createCurvedPineFrondGeo(THREE, {
  width = 1.0,
  height = 1.0,
  segX = 3,
  segY = 3,
  domeDepth = 0.26,
  archBend = 0.07,
} = {}) {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;
  const hw = Math.max(1e-4, width * 0.5);
  const hh = Math.max(1e-4, height * 0.5);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / hw;
    const v = y / hh;
    const r2 = Math.min(1.45, u * u + v * v);
    const z = (1.0 - r2 * 0.76) * domeDepth + (1.0 - v * v) * archBend;
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** 3A 有机蓬松针叶体积核瓣（平滑三角波起伏二十面体，内嵌树冠根芯彻底消灭镂空穿帮） */
function createVolumetricPineLobeGeo(THREE, {
  cx = 0,
  cy = 0,
  cz = 0,
  rx = 0.7,
  ry = 0.45,
  rz = 0.7,
  seed = 1,
  detail = 1,
  noiseAmp = 0.16,
} = {}) {
  const g = new THREE.IcosahedronGeometry(1.0, detail);
  const pos = g.attributes.position;
  const ph = seed * 1.37;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const len = Math.hypot(vx, vy, vz) || 1.0;
    const nx = vx / len;
    const ny = vy / len;
    const nz = vz / len;
    const n1 = Math.sin(nx * 2.9 + ph) * Math.cos(ny * 2.5 - ph * 0.7) * Math.sin(nz * 2.7 + ph * 0.4);
    const n2 = Math.sin(nx * 4.3 + nz * 3.7 + ph * 1.4) * Math.cos(ny * 3.9 - ph * 0.5);
    const disp = 1.0 + (n1 * 0.68 + n2 * 0.32) * noiseAmp;
    pos.setXYZ(i, cx + vx * rx * disp, cy + vy * ry * disp, cz + vz * rz * disp);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/** 北欧/西幻哥特石雕锻铁引路灯柱（P0-4: 风化粗石柱身 + 灯室/灯芯/辉晕/雪面反光池全显式 fog:false 浓郁暖琥珀金，零新增 PointLight） */
function buildNordicWayfarerLantern(THREE, tracker, worldTex, pbr, {
  height = 1.95,
  color = 0xff9a2e,
  withLight = false,
} = {}) {
  const g = new THREE.Group();
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const ironMat = pbr.ironMat;
  const snowMat = pbr.fittedSnowMat;
  const lanternBaseMat = pbr.lanternBaseMat || pbr.stoneDarkMat;
  const lanternShaftMat = pbr.lanternStoneMat || pbr.stoneMat;

  const h = Math.max(1.65, height);
  const plinthH = 0.24;
  const shaftTop = h * 0.68;
  const sillTop = shaftTop + 0.11;
  const chamberH = 0.36;
  const chamberCenterY = sillTop + chamberH * 0.5;
  const roofBaseY = sillTop + chamberH;
  const roofH = 0.34;

  // 1. 八角阶梯倒角风化粗石座 + 凹槽雕花粗石柱 + 挑檐石台（告别塑料国际象棋子感）
  const baseBlock = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.62, plinthH, 0.62, 0.035), lanternBaseMat);
  baseBlock.position.y = plinthH * 0.5;
  baseBlock.receiveShadow = true;
  baseBlock.castShadow = true;
  g.add(baseBlock);

  const postProfile = [
    new THREE.Vector2(0.002, plinthH - 0.01),
    new THREE.Vector2(0.24, plinthH - 0.01),
    new THREE.Vector2(0.22, plinthH + 0.08),
    new THREE.Vector2(0.155, plinthH + 0.18),
    new THREE.Vector2(0.135, shaftTop - 0.16),
    new THREE.Vector2(0.165, shaftTop - 0.08),
    new THREE.Vector2(0.14, shaftTop),
    new THREE.Vector2(0.24, shaftTop + 0.06),
    new THREE.Vector2(0.25, sillTop),
    new THREE.Vector2(0.002, sillTop),
  ];
  const shaftMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(postProfile, 8)), lanternShaftMat);
  shaftMesh.rotation.y = Math.PI / 8;
  shaftMesh.castShadow = true;
  shaftMesh.receiveShadow = true;
  g.add(shaftMesh);

  // 柱颈锻铁箍环
  const collarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.162, 0.016, 6, 12)), ironMat);
  collarRing.rotation.x = Math.PI * 0.5;
  collarRing.position.y = shaftTop - 0.08;
  g.add(collarRing);

  // 2. 单层六角锻铁霜璃灯室（P1 收口：暖灯玻璃 emissiveIntensity 下调 ~18% 严格 <= 1.02，消除中轴准过曝白核）
  const glassCol = new THREE.Color(color);
  const isCool = glassCol.b > glassCol.r + 0.12;
  const amberGlassHex = isCool ? color : 0xff9a2e;
  const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: isCool ? 0xdcf4ff : 0xf4a83a,
    emissive: new THREE.Color(amberGlassHex),
    emissiveIntensity: isCool ? 0.86 : 0.98,
    roughness: 0.16,
    metalness: 0.04,
    clearcoat: 0.82,
    transparent: true,
    opacity: isCool ? 0.84 : 0.88,
    fog: false,
  }));
  const glassMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.158, 0.132, chamberH - 0.02, 6)), glassMat);
  glassMesh.position.y = chamberCenterY;
  g.add(glassMesh);

  const rimBot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.162, 0.168, 0.035, 6)), ironMat);
  rimBot.position.y = sillTop + 0.018;
  const rimTop = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.195, 0.172, 0.042, 6)), ironMat);
  rimTop.position.y = roofBaseY - 0.015;
  g.add(rimBot, rimTop);

  const mullionGeo = tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, chamberH + 0.02, 5));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const mul = new THREE.Mesh(mullionGeo, ironMat);
    mul.position.set(Math.sin(a) * 0.155, chamberCenterY, Math.cos(a) * 0.155);
    mul.rotation.x = Math.cos(a) * -0.06;
    mul.rotation.z = Math.sin(a) * 0.06;
    g.add(mul);
  }

  const flameMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: isCool ? 0xd4f4ff : 0xf2b852,
    toneMapped: true,
    fog: false,
  }));
  const flameMesh = new THREE.Mesh(
    tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.046, 0.042),
      new THREE.Vector2(0.038, 0.112),
      new THREE.Vector2(0.016, 0.176),
      new THREE.Vector2(0.002, 0.212),
    ], 8)),
    flameMat
  );
  flameMesh.position.y = sillTop + 0.062;
  g.add(flameMesh);

  // 灯室柔和加色 Sprite 暖辉晕（压柔不透明度与外径，杜绝糊白核心与铁框）
  let haloMat = null;
  let haloSprite = null;
  if (glowDiscTex) {
    haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: isCool ? 0x7dd3fc : 0xff9a2e,
      transparent: true,
      opacity: isCool ? 0.34 : 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    haloSprite = new THREE.Sprite(haloMat);
    haloSprite.position.set(0, chamberCenterY + 0.01, 0);
    haloSprite.scale.set(isCool ? 0.96 : 1.32, isCool ? 0.96 : 1.32, 1);
    g.add(haloSprite);
  }

  // 3. 欧式哥特六棱锻铁尖坡屋顶 + 锻铁斜脊肋条 + 顶环（露出乌黑锻铁尖檐金属高光）
  const roofProfile = [
    new THREE.Vector2(0.285, 0.0),
    new THREE.Vector2(0.245, 0.032),
    new THREE.Vector2(0.165, 0.15),
    new THREE.Vector2(0.078, 0.25),
    new THREE.Vector2(0.028, 0.32),
    new THREE.Vector2(0.002, roofH),
  ];
  const roofMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(roofProfile, 6)), ironMat);
  roofMesh.position.y = roofBaseY;
  roofMesh.castShadow = true;
  g.add(roofMesh);

  const ridgeGeo = tracker.geo(new THREE.CylinderGeometry(0.007, 0.012, 0.37, 5));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ridge = new THREE.Mesh(ridgeGeo, ironMat);
    ridge.position.set(Math.sin(a) * 0.145, roofBaseY + 0.165, Math.cos(a) * 0.145);
    ridge.rotation.x = Math.cos(a) * -0.66;
    ridge.rotation.z = Math.sin(a) * 0.66;
    g.add(ridge);
  }

  const finialRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.042, 0.011, 6, 12)), ironMat);
  finialRing.position.y = roofBaseY + roofH + 0.036;
  g.add(finialRing);

  // 4. 削薄的局部斜坡融雪覆层
  const snowProfile = [
    new THREE.Vector2(0.212, 0.072),
    new THREE.Vector2(0.218, 0.092),
    new THREE.Vector2(0.172, 0.156),
    new THREE.Vector2(0.106, 0.222),
    new THREE.Vector2(0.056, 0.258),
  ];
  const snowCap = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(snowProfile, 6)), snowMat);
  snowCap.position.y = roofBaseY;
  g.add(snowCap);

  // 5. 柔和地面反光池（零额外 PointLight，显式 fog:false 令暖金光池清晰映在雪面）
  const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: amberGlassHex,
    transparent: true,
    opacity: isCool ? 0.28 : 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  }));
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.64, 20));
  poolGeo.rotateX(-Math.PI * 0.5);
  const pool = new THREE.Mesh(poolGeo, poolMat);
  pool.position.y = 0.020;
  g.add(pool);

  let light = null;
  if (withLight) {
    light = new THREE.PointLight(amberGlassHex, isCool ? 1.35 : 1.75, 10.2, 1.68);
    light.position.set(0, chamberCenterY, 0.18);
    g.add(light);
  }

  const phase = (color % 17) * 0.63;
  return {
    group: g,
    update(elapsed, env = {}) {
      const night = env.nightFactor ?? 1.0;
      const dusk = env.duskFactor ?? 0.0;
      const fog = env.fogDensity ?? 0.85;
      const lv = 0.52 + night * 0.98 + dusk * 0.62 + fog * 0.24;
      const flick = 0.93 + 0.04 * Math.sin(elapsed * 4.8 + phase) + 0.03 * Math.cos(elapsed * 9.3 + phase);
      glassMat.emissiveIntensity = Math.min(1.02, ((isCool ? 0.52 : 0.59) + (lv - 0.52) * (isCool ? 0.28 : 0.32)) * flick);
      flameMesh.scale.set(
        0.95 + 0.06 * Math.cos(elapsed * 6.4 + phase),
        (0.92 + 0.14 * Math.sin(elapsed * 7.8 + phase)) * Math.max(0.75, lv * 0.76),
        0.95 + 0.06 * Math.sin(elapsed * 6.0 + phase)
      );
      if (haloMat && haloSprite) {
        haloMat.opacity = Math.min(isCool ? 0.40 : 0.52, (isCool ? 0.18 : 0.30 + lv * 0.12) * flick);
        const hs = (isCool ? 0.94 : 1.30) * (0.95 + 0.06 * flick);
        haloSprite.scale.set(hs, hs, 1);
      }
      poolMat.opacity = Math.min(0.56, (isCool ? 0.16 : 0.24 + lv * 0.15) * flick);
      if (light) light.intensity = (0.85 + lv * 0.98) * flick;
    },
  };
}

/** 雕塑感雕刻多向木质林道指路牌（尖尾错层木箭板 + 锻铁包角 + 锁链吊挂带顶铁提灯，绝无遮字圆柱） */
function buildSculpturalTrailSignpost(THREE, tracker, worldTex, pbr, {
  x,
  z,
  rotY = 0,
  arrows = [],
  lampColor = 0xf59e0b,
  lampSide = 1,
} = {}) {
  const sg = new THREE.Group();
  sg.position.set(x, 0, z);
  sg.rotation.y = rotY;
  const ironMat = pbr.ironMat;
  const snowMat = pbr.fittedSnowMat;

  // 1. 夯实倒角暗石础 + 环绕小苔石
  const footA = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.58, 0.22, 0.58, 0.038), pbr.stoneDarkMat);
  footA.position.y = 0.11;
  footA.receiveShadow = true;
  const footB = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.42, 0.16, 0.42, 0.03), pbr.stoneMat);
  footB.position.y = 0.29;
  sg.add(footA, footB);

  // 2. 削棱渐变粗杉木主立柱 + 铁箍 + 斜檐顶帽与覆雪
  const postH = 3.18;
  const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.132, postH, 8)), pbr.barkMat);
  pole.position.y = 0.24 + postH * 0.5;
  pole.castShadow = true;
  pole.receiveShadow = true;
  sg.add(pole);

  [0.62, 2.74, 3.12].forEach((ry) => {
    const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.106, 0.112, 0.055, 8)), ironMat);
    band.position.y = ry;
    sg.add(band);
  });

  // 立柱顶四坡木帽 + 贴合雪顶
  const capRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.16, 4)), pbr.heartwoodMat);
  capRoof.rotation.y = Math.PI * 0.25;
  capRoof.position.y = 0.24 + postH + 0.07;
  const capSnow = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.21, 0.11, 4)), snowMat);
  capSnow.rotation.y = Math.PI * 0.25;
  capSnow.position.y = 0.24 + postH + 0.105;
  sg.add(capRoof, capSnow);

  // 3. 遵循全域零路牌文字板规范：移除所有指路木牌，改挂林道探路者深蓝/香槟金系结风向布条（保留石基、木柱、覆雪帽与顶挑锻铁提灯）
  const ribbonColors = [0x1e407a, 0xd4a94c, 0x62a4cf];
  (arrows.length ? arrows : [{ y: 2.38, dir: -lampSide }]).forEach((ar, idx) => {
    const dir = ar.dir || -lampSide;
    const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: ribbonColors[idx % ribbonColors.length],
      roughness: 0.84,
      side: THREE.DoubleSide,
    }));
    const ribbon = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.42, 0.085)), ribbonMat);
    ribbon.position.set(dir * 0.24, ar.y || (2.45 - idx * 0.24), 0.05);
    ribbon.rotation.set(0.06, ar.yaw || (dir * 0.18), -dir * 0.16);
    sg.add(ribbon);
  });

  // 4. 顶部高挑锻铁横臂（高于所有箭板，完全不遮挡文字）+ 锁链 + 带铁帽六棱吊灯
  const armY = 3.06;
  const armLen = 0.86;
  const arm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(armLen, 0.065, 0.065)), pbr.heartwoodMat);
  arm.position.set(lampSide * (armLen * 0.46), armY, 0);
  const braceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(lampSide * 0.09, armY - 0.36, 0),
    new THREE.Vector3(lampSide * 0.28, armY - 0.18, 0),
    new THREE.Vector3(lampSide * 0.46, armY - 0.02, 0),
  ]);
  const brace = new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, braceCurve, { tubularSegs: 10, radialSegs: 6, rStart: 0.022, rEnd: 0.018 }),
    ironMat
  );
  const hookX = lampSide * (armLen * 0.84);
  const endCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.09, 0.09)), ironMat);
  endCap.position.set(hookX, armY, 0);
  sg.add(arm, brace, endCap);

  // 三环铁链
  const chainGeo = tracker.geo(new THREE.TorusGeometry(0.024, 0.007, 5, 10));
  for (let c = 0; c < 3; c++) {
    const link = new THREE.Mesh(chainGeo, ironMat);
    link.position.set(hookX, armY - 0.075 - c * 0.038, 0);
    link.rotation.y = (c % 2) * Math.PI * 0.5;
    sg.add(link);
  }

  // 带铁帽与护棱的六棱锻铁吊灯（P0-4: 玻璃/灯芯/辉晕/地面光池全显式 fog:false，浓郁暖琥珀金透雾）
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const lcObj = new THREE.Color(lampColor);
  const isCoolLamp = lcObj.b > lcObj.r + 0.10 || lcObj.g > lcObj.r + 0.15;
  const resolvedLampHex = isCoolLamp ? lampColor : 0xff9a2e;
  const lGroup = new THREE.Group();
  lGroup.position.set(hookX, armY - 0.44, 0);
  const lHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.165, 0.14, 6)), ironMat);
  lHood.position.y = 0.19;
  const lSnow = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.155, 0.085, 6)), snowMat);
  lSnow.position.y = 0.22;
  const lBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.115, 0.075, 0.055, 6)), ironMat);
  lBase.position.y = -0.14;
  const lGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: isCoolLamp ? 0xdffef2 : 0xf4a83a,
    emissive: new THREE.Color(resolvedLampHex),
    emissiveIntensity: isCoolLamp ? 0.86 : 0.96,
    roughness: 0.16,
    clearcoat: 0.78,
    transparent: true,
    opacity: 0.88,
    fog: false,
  }));
  const lGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.085, 0.24, 6)), lGlassMat);
  lGlass.position.y = 0.005;
  const lFlameMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: isCoolLamp ? 0xd6fbf0 : 0xf2b852,
    toneMapped: true,
    fog: false,
  }));
  const lFlame = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 1)), lFlameMat);
  lFlame.scale.set(0.72, 1.55, 0.72);
  lFlame.position.y = 0.0;
  lGroup.add(lHood, lSnow, lBase, lGlass, lFlame);
  if (glowDiscTex) {
    const lHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: resolvedLampHex,
      transparent: true,
      opacity: isCoolLamp ? 0.36 : 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    const lHalo = new THREE.Sprite(lHaloMat);
    lHalo.position.set(0, 0.01, 0);
    lHalo.scale.set(isCoolLamp ? 0.92 : 1.32, isCoolLamp ? 0.92 : 1.32, 1);
    lGroup.add(lHalo);

    const lPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: resolvedLampHex,
      transparent: true,
      opacity: isCoolLamp ? 0.24 : 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    const lPoolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 18));
    lPoolGeo.rotateX(-Math.PI * 0.5);
    const lPool = new THREE.Mesh(lPoolGeo, lPoolMat);
    lPool.position.set(hookX, 0.022, 0);
    sg.add(lPool);
  }
  const ribGeo = tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 5));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, ironMat);
    rib.position.set(Math.sin(a) * 0.102, 0.005, Math.cos(a) * 0.102);
    lGroup.add(rib);
  }
  sg.add(lGroup);

  return { group: sg, lampMat: lGlassMat, lanternPivot: lGroup };
}

/** 与 northforest 雕刻地形 100% 同源的世界地表高度采样函数 */
function sampleForestGroundY(wx, wz) {
  const riverCx = 2.2 + Math.sin(wz * 0.13) * 0.65;
  const distRiver = Math.abs(wx - riverCx);
  let y = 0;
  if (distRiver < 4.5) {
    const t = Math.cos((distRiver / 4.5) * Math.PI * 0.5);
    y -= t * t * 0.74;
  }
  if (wz < -4.2) {
    const backH = Math.min(1, (-wz - 4.2) / 20);
    y += backH * backH * 2.6 + Math.sin(wx * 0.22 + wz * 0.18) * 0.28 * backH;
  } else if (wz > 3.6) {
    const fgT = Math.min(1, (wz - 3.6) / 10);
    y += fgT * 0.52 + Math.sin(wx * 0.35 + wz * 0.2) * 0.08 * fgT;
  }
  return y;
}

/**
 * 远景 36 棵轻量化 3D 立体分层雪松剪影几何（零 X 交叉纸片卡！）
 * 返回 { canopyGeo, trunkGeo }，配合 2 个 InstancedMesh 合并为仅 2 DrawCall：
 * - 4 层有机微偏斜波浪雪松冠裙（带底裙收口与层次覆雪顶点色）
 * - 1 根微弯细干（基部自然入地）
 */
function createFarSilhouetteCedarGeos(THREE, tracker) {
  // 1. 轻量化微弯细干（6 边 x 4 段）
  const trunkSegR = 6;
  const trunkSegH = 4;
  const trunkRing = trunkSegR + 1;
  const tPos = [];
  const tUvs = [];
  const tCols = [];
  const tIdx = [];
  for (let iy = 0; iy <= trunkSegH; iy++) {
    const v = iy / trunkSegH;
    const py = -0.35 + v * 8.55;
    const rad = (0.30 * (1.0 - v * 0.84)) + (iy === 0 ? 0.08 : 0);
    const leanX = Math.sin(v * Math.PI) * 0.09;
    const leanZ = Math.cos(v * Math.PI * 0.85) * 0.05 - 0.05;
    const lum = 0.52 + 0.24 * Math.sin(v * Math.PI);
    for (let ir = 0; ir <= trunkSegR; ir++) {
      const u = ir / trunkSegR;
      const ang = u * Math.PI * 2;
      tPos.push(
        leanX + Math.cos(ang) * rad,
        py,
        leanZ + Math.sin(ang) * rad
      );
      tUvs.push(u, v * 3.0);
      tCols.push(lum * 1.06, lum * 0.90, lum * 0.80);
    }
  }
  for (let iy = 0; iy < trunkSegH; iy++) {
    for (let ir = 0; ir < trunkSegR; ir++) {
      const a = iy * trunkRing + ir;
      const b = (iy + 1) * trunkRing + ir;
      const c = (iy + 1) * trunkRing + (ir + 1);
      const d = iy * trunkRing + (ir + 1);
      tIdx.push(a, b, d, b, c, d);
    }
  }
  const trunkGeo = new THREE.BufferGeometry();
  trunkGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
  trunkGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tUvs, 2));
  trunkGeo.setAttribute('color', new THREE.Float32BufferAttribute(tCols, 3));
  trunkGeo.setIndex(tIdx);
  trunkGeo.computeVertexNormals();

  // 2. 4 层有机微偏斜波浪雪松冠裙（垂枝波浪剖面 + 底裙收口 + 分层冷雾覆雪顶点色）
  const tierSpecs = [
    { y0: 2.05, y1: 4.58, r0: 2.24, r1: 0.46, ox: 0.09, oz: -0.06, tiltX: 0.044, tiltZ: -0.032, lobes: 6, ph: 0.40, snowAmt: 0.36 },
    { y0: 3.74, y1: 6.24, r0: 1.84, r1: 0.38, ox: -0.08, oz: 0.07, tiltX: -0.038, tiltZ: 0.036, lobes: 5, ph: 1.85, snowAmt: 0.50 },
    { y0: 5.34, y1: 7.74, r0: 1.38, r1: 0.24, ox: 0.06, oz: 0.05, tiltX: 0.034, tiltZ: 0.028, lobes: 5, ph: 3.30, snowAmt: 0.66 },
    { y0: 6.84, y1: 9.55, r0: 0.90, r1: 0.035, ox: -0.03, oz: -0.04, tiltX: -0.022, tiltZ: -0.020, lobes: 4, ph: 4.75, snowAmt: 0.84 },
  ];
  const segR = 14;
  const segH = 3;
  const ringLen = segR + 1;
  const tierGeos = [];

  for (let ti = 0; ti < tierSpecs.length; ti++) {
    const sp = tierSpecs[ti];
    const positions = [];
    const uvs = [];
    const indices = [];
    const tierH = sp.y1 - sp.y0;

    // 环 0: 底裙内收封底点环（防止仰视露空） + 环 1..(segH+1): 波浪雪松外裙
    const totalRings = segH + 2;
    for (let ih = 0; ih < totalRings; ih++) {
      const isUnderCap = ih === 0;
      const v = isUnderCap ? 0.0 : (ih - 1) / segH;
      const baseY = isUnderCap ? (sp.y0 + 0.14) : (sp.y0 + v * tierH);
      // 柔和凹弧雪松裙剖面（非直棱圆锥）
      const prof = Math.pow(Math.max(0, 1.0 - v), 0.80) + 0.085 * Math.sin(v * Math.PI);
      const baseR = isUnderCap ? Math.max(0.16, sp.r1 * 0.45) : (sp.r1 + (sp.r0 - sp.r1) * prof);

      for (let ir = 0; ir <= segR; ir++) {
        const u = ir / segR;
        const ang = u * Math.PI * 2;
        const waveEnv = isUnderCap ? 0.15 : (1.0 - v * 0.78);
        const scallop = 1.0 + waveEnv * (
          0.16 * Math.sin(ang * sp.lobes + sp.ph) +
          0.075 * Math.cos(ang * (sp.lobes + 2) - sp.ph * 1.35) +
          0.04 * Math.sin(ang * 3.0 + sp.ph * 0.7)
        );
        const droop = isUnderCap
          ? 0.0
          : (1.0 - v) * (1.0 - v) * (
            0.22 * Math.sin(ang * sp.lobes + sp.ph + 0.45) -
            0.10 * Math.cos(ang * (sp.lobes + 1) - sp.ph)
          );
        const r = Math.max(0.02, baseR * scallop);
        const lx = Math.cos(ang) * r;
        const lz = Math.sin(ang) * r;
        const ly = baseY + droop + lx * sp.tiltX + lz * sp.tiltZ;
        positions.push(sp.ox + lx, ly, sp.oz + lz);
        uvs.push(u * 2.0, v);
      }
    }

    for (let ih = 0; ih < totalRings - 1; ih++) {
      for (let ir = 0; ir < segR; ir++) {
        const a = ih * ringLen + ir;
        const b = (ih + 1) * ringLen + ir;
        const c = (ih + 1) * ringLen + (ir + 1);
        const d = ih * ringLen + (ir + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();

    // 逐顶点写入分层夜雾雪松青 -> 肩顶冷霜雪白渐变（拒绝死黑与烧白）
    const pAttr = g.attributes.position;
    const nAttr = g.attributes.normal;
    const colors = new Float32Array(pAttr.count * 3);
    const tierFrac = ti / Math.max(1, tierSpecs.length - 1);
    for (let k = 0; k < pAttr.count; k++) {
      const py = pAttr.getY(k);
      const ny = nAttr.getY(k);
      const vLocal = Math.max(0, Math.min(1, (py - sp.y0) / Math.max(0.1, tierH)));
      const upDot = Math.max(0, Math.min(1, ny * 0.5 + 0.5));
      const shadeT = Math.max(0, Math.min(1, vLocal * 0.58 + upDot * 0.42));
      // 深幽雪松阴影 -> 冰雾针叶中调
      let cr = 0.13 + (0.24 - 0.13) * shadeT + tierFrac * 0.04;
      let cg = 0.25 + (0.42 - 0.25) * shadeT + tierFrac * 0.06;
      let cb = 0.33 + (0.49 - 0.33) * shadeT + tierFrac * 0.06;
      // 枝裙朝上受雪肩部柔和积霜
      const snowRaw = Math.max(0, Math.min(1, (vLocal * 0.62 + Math.max(0, ny) * 0.64 - 0.34) / 0.54));
      const snowMix = snowRaw * snowRaw * (3 - 2 * snowRaw) * sp.snowAmt;
      cr = cr + (0.68 - cr) * snowMix;
      cg = cg + (0.81 - cg) * snowMix;
      cb = cb + (0.91 - cb) * snowMix;
      colors[k * 3] = cr;
      colors[k * 3 + 1] = cg;
      colors[k * 3 + 2] = cb;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    tierGeos.push(g);
  }

  return {
    trunkGeo: tracker.geo(trunkGeo),
    canopyGeo: tracker.geo(mergeGeometries(THREE, tierGeos)),
  };
}

/** 优先解析 worldTex?.barkFlutedCedar?.() 暖雪松纵沟树皮 PBR 套件（直接复用共享引用以支持异步 WebP 升级，绝不误销毁） */
function resolveAncientCedarBarkSuite(worldTex, barkLib, walnutPbr) {
  const rawFluted = (worldTex && typeof worldTex.barkFlutedCedar === 'function')
    ? worldTex.barkFlutedCedar()
    : null;
  const rawCedar = rawFluted
    || (worldTex && typeof worldTex.bark === 'function' ? (worldTex.bark('cedar') || worldTex.bark('pine')) : null);
  const map = rawCedar?.isTexture ? rawCedar : (rawCedar?.map || barkLib?.map || null);
  const normalMap = rawCedar?.userData?.normalMap
    || rawCedar?.normalMap
    || map?.userData?.normalMap
    || barkLib?.normalMap
    || walnutPbr?.normalMap
    || null;
  const roughnessMap = rawCedar?.userData?.roughnessMap
    || rawCedar?.roughnessMap
    || map?.userData?.roughnessMap
    || barkLib?.roughnessMap
    || walnutPbr?.roughnessMap
    || null;
  const bumpMap = rawCedar?.userData?.bumpMap
    || rawCedar?.bumpMap
    || map?.userData?.bumpMap
    || walnutPbr?.bumpMap
    || null;
  return {
    map,
    normalMap,
    roughnessMap,
    bumpMap: normalMap ? null : bumpMap,
    isFlutedCedar: Boolean(rawFluted),
  };
}

/** 自动兼容 worldTex?.foliageAtlas?.('pine') 针叶图集（若当前仅注册阔叶则安全回退至 snowPine 针叶贴图） */
function resolveAncientPineLeafSuite(worldTex) {
  let atlasTex = null;
  if (worldTex && typeof worldTex.foliageAtlas === 'function') {
    const candidate = worldTex.foliageAtlas('pine');
    if (candidate) {
      const aKey = String(candidate.userData?.atlasKey || candidate.userData?.url || '').toLowerCase();
      if (/pine|cedar|spruce|conifer|needle|fir|cypress/.test(aKey)) {
        atlasTex = candidate;
      }
    }
  }
  const map = atlasTex
    || (worldTex && typeof worldTex.serratedLeafCluster === 'function' ? worldTex.serratedLeafCluster('snowPine') : null)
    || (worldTex && typeof worldTex.foliageCluster === 'function' ? worldTex.foliageCluster('snowPine') : null);
  const rawGrid = atlasTex && Array.isArray(atlasTex.userData?.atlasGrid) ? atlasTex.userData.atlasGrid : null;
  const cols = rawGrid && rawGrid[0] > 1 ? Math.floor(rawGrid[0]) : 1;
  const rows = rawGrid && rawGrid[1] > 1 ? Math.floor(rawGrid[1]) : 1;
  return { map, cols, rows, isAtlas: Boolean(atlasTex) && (cols > 1 || rows > 1) };
}

/** 为 4 棵主角古松的暖雪松树皮材质注入世界法线顶部柔和积雪渐变 + 暗部防死炭保护 */
function injectAncientCedarBarkShader(mat) {
  if (!mat || !mat.isMaterial) return mat;
  const prevCompile = typeof mat.onBeforeCompile === 'function' ? mat.onBeforeCompile : null;
  const prevKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey : null;
  mat.customProgramCacheKey = () => `${prevKey ? prevKey.call(mat) : 'std'}_nf_ancient_cedar_bark_v1`;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile.call(mat, shader, renderer);
    if (shader.fragmentShader.includes('/* NF_ANCIENT_CEDAR_BARK */')) return;

    if (
      shader.vertexShader.includes('#include <common>') &&
      shader.vertexShader.includes('#include <beginnormal_vertex>') &&
      shader.vertexShader.includes('#include <project_vertex>')
    ) {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vCedarWorldN;\nvarying vec3 vCedarWorldPos;\n'
        )
        .replace(
          '#include <beginnormal_vertex>',
          /* glsl */ `
          #include <beginnormal_vertex>
          vCedarWorldN = normalize(mat3(modelMatrix) * objectNormal);
          `
        )
        .replace(
          '#include <project_vertex>',
          /* glsl */ `
          {
            vec4 cedarLocalPos = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              cedarLocalPos = instanceMatrix * cedarLocalPos;
            #endif
            vCedarWorldPos = (modelMatrix * cedarLocalPos).xyz;
          }
          #include <project_vertex>
          `
        );
    }

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\n/* NF_ANCIENT_CEDAR_BARK */\nvarying vec3 vCedarWorldN;\nvarying vec3 vCedarWorldPos;\n'
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        // 暖雪松栗木暗部托底（拒绝夜间背光死黑糊炭）
        diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.052, 0.035, 0.024));
        // 板根肩部、巨根脊顶与松枝上表面的世界法线柔和积雪覆霜
        vec3 cedarN = normalize(vCedarWorldN);
        float cSnowN1 = sin(vCedarWorldPos.x * 2.1 + vCedarWorldPos.z * 1.9) * cos(vCedarWorldPos.y * 1.7 - vCedarWorldPos.x * 1.3);
        float cSnowN2 = sin(vCedarWorldPos.x * 5.1 - vCedarWorldPos.z * 4.6 + vCedarWorldPos.y * 2.9);
        float nfCedarTopSnow = smoothstep(0.46, 0.84, cedarN.y + cSnowN1 * 0.11 + cSnowN2 * 0.045);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.68, 0.80, 0.90), nfCedarTopSnow * 0.72);
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.74, nfCedarTopSnow * 0.52);
        `
      );
  };
  return mat;
}

/** 写入暖雪松栗木 + 根领苔藓 + 朝上微霜三层自然顶点色（确保任何光照与材质模式下绝不死黑） */
function applyCedarBarkVertexColors(THREE, geo, {
  baseGroundY = 0,
  scale = 1.0,
  worldX = 0,
  worldZ = 0,
  cosY = 1,
  sinY = 0,
  seed = 1,
  isLimb = false,
  ridgeWeights = null,
} = {}) {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const cols = new Float32Array(pos.count * 3);
  const ph = seed * 1.73;

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const ly = pos.getY(i);
    const lz = pos.getZ(i);
    const ny = norm.getY(i);
    const wx = worldX + lx * cosY + lz * sinY;
    const wz = worldZ - lx * sinY + lz * cosY;
    const gy = isLimb ? baseGroundY : sampleForestGroundY(wx, wz);
    const hAbove = ly - gy;

    const grain = 0.5 + 0.5 * Math.sin(wx * 2.7 + ly * 1.9 + wz * 2.3 + ph);
    const ridgeBoost = ridgeWeights ? ridgeWeights[i] : 0.5;

    // 1. 暖雪松栗木基底（纵脊微提亮，沟谷微沉但严守明度防黑糊）
    const ridgeShade = 0.86 + 0.22 * ridgeBoost + 0.06 * grain;
    let r = 1.08 * ridgeShade;
    let g = 0.88 * ridgeShade;
    let b = 0.72 * ridgeShade;

    // 2. 根领与贴地根槽寒苔渐变（离地 < 0.95*scale，凹槽与侧阴面苔意更丰润）
    if (!isLimb) {
      const mossNoise = 0.14 * Math.sin(wx * 3.8 - wz * 3.3 + ph) + 0.08 * Math.cos(ly * 4.5 + wx * 2.2);
      const hT = Math.max(0, Math.min(1, (0.98 * scale - hAbove + mossNoise * scale) / (1.05 * scale)));
      const grooveBias = 0.52 + 0.48 * (1.0 - Math.min(1, ridgeBoost));
      const sideBias = Math.max(0.28, 1.0 - Math.max(0, ny - 0.58) * 1.5);
      const mossMix = Math.max(0, Math.min(0.76, hT * hT * (3 - 2 * hT) * grooveBias * sideBias * 0.86));
      r = r + (0.50 - r) * mossMix;
      g = g + (0.82 - g) * mossMix;
      b = b + (0.62 - b) * mossMix;
    }

    // 3. 根背/板根肩/松枝朝上面柔和微霜高光渐变
    const frostNoise = 0.09 * Math.sin(wx * 3.1 + wz * 2.9 + ly * 1.7 + ph);
    const frostRaw = Math.max(0, Math.min(1, (ny + frostNoise - 0.44) / 0.40));
    const frostMix = frostRaw * frostRaw * (3 - 2 * frostRaw) * (isLimb ? 0.56 : 0.62);
    r = r + (1.00 - r) * frostMix;
    g = g + (1.08 - g) * frostMix;
    b = b + (1.16 - b) * frostMix;

    cols[i * 3] = r;
    cols[i * 3 + 1] = g;
    cols[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}

/**
 * 连续一体板根张口主干几何（Harmonic Fluted Buttress Trunk）
 * 使用世界一致平行传输正交基（零 Frenet 扭转），6 条板根脊与外部巨根方位角 100% 精准对齐，
 * 最底裙环随真实坡地吃入地下，彻底终结“圆柱插章鱼腿”。
 */
function createButtressedAncientTrunkGeo(THREE, trunkCurve, {
  tubularSegs = 28,
  radialSegs = 36,
  rStart = 0.64,
  rEnd = 0.21,
  scale = 1.0,
  baseGroundY = 0,
  worldX = 0,
  worldZ = 0,
  cosY = 1,
  sinY = 0,
  buttressAngles = [],
  buttressWeights = [],
  seed = 1,
} = {}) {
  const segT = Math.max(8, Math.floor(tubularSegs));
  const segR = Math.max(12, Math.floor(radialSegs));
  const ringVerts = segR + 1;
  const positions = [];
  const uvs = [];
  const ridgeWeights = [];
  const indices = [];

  const pt = new THREE.Vector3();
  const T = new THREE.Vector3();
  const N = new THREE.Vector3(1, 0, 0);
  const B = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i <= segT; i++) {
    const t = i / segT;
    trunkCurve.getPointAt(t, pt);
    trunkCurve.getTangentAt(t, T);
    if (T.lengthSq() < 1e-8) T.set(0, 1, 0);
    else T.normalize();

    // 固定以局部 +X 为基准正交化，使 theta=0 严格对准 +X、theta=PI/2 严格对准 +Z
    N.set(1, 0, 0).addScaledVector(T, -T.x);
    if (N.lengthSq() < 1e-6) N.set(0, 0, 1).addScaledVector(T, -T.z);
    N.normalize();
    B.crossVectors(N, T).normalize();

    const baseR = rStart + (rEnd - rStart) * Math.pow(t, 0.86);
    const hAbove = pt.y - baseGroundY;
    const hNorm = Math.max(0, Math.min(1, (hAbove + 0.12 * scale) / (3.15 * scale)));
    const flareEnv = Math.pow(1.0 - hNorm, 2.05);

    for (let j = 0; j <= segR; j++) {
      const u = j / segR;
      const theta = u * Math.PI * 2;

      // 6 条主板根平滑谐波脊（高次余弦核与巨根方位角 1:1 咬合）
      let ridge = 0;
      for (let k = 0; k < buttressAngles.length; k++) {
        const c = Math.cos(theta - buttressAngles[k]);
        if (c > 0) {
          const lobe = Math.pow(c, 4.6) * (buttressWeights[k] || 1.0);
          if (lobe > ridge) ridge = lobe;
        }
      }
      // 雪松纵深天然棱沟（fluted cedar ribs）
      const fluteWave =
        0.068 * Math.sin(theta * 12.0 + t * 2.2 + seed * 1.7) +
        0.042 * Math.cos(theta * 6.0 - t * 1.4 + seed * 0.9);
      const buttressBoost = flareEnv * (0.34 + 0.86 * ridge - 0.10 * (1.0 - Math.min(1, ridge)));
      const rad = Math.max(0.05, baseR * (1.0 + buttressBoost + fluteWave * (1.0 - t * 0.42)));

      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const vx = pt.x + rad * (cosT * N.x + sinT * B.x);
      let vy = pt.y + rad * (cosT * N.y + sinT * B.y);
      const vz = pt.z + rad * (cosT * N.z + sinT * B.z);

      // 底部裙环顺真实斜坡扎入雪土以下，绝无露底黑缝
      if (i <= 2) {
        const wx = worldX + vx * cosY + vz * sinY;
        const wz = worldZ - vx * sinY + vz * cosY;
        const gy = sampleForestGroundY(wx, wz);
        const buryFloor = gy - (i === 0 ? 0.36 : i === 1 ? 0.10 : -0.14) * scale;
        if (i === 0) vy = Math.min(vy, buryFloor);
        else if (i === 1) vy = vy * 0.55 + Math.min(vy, buryFloor) * 0.45;
      }

      positions.push(vx, vy, vz);
      uvs.push(u * 2.8, t * 4.8);
      ridgeWeights.push(Math.max(0, Math.min(1, 0.45 + ridge * 0.42 + fluteWave * 2.4)));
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

  // 顶梢柔和封盖
  const tipIdx = positions.length / 3;
  const pEnd = trunkCurve.getPointAt(1);
  positions.push(pEnd.x, pEnd.y + 0.04 * scale, pEnd.z);
  uvs.push(0.5, 4.9);
  ridgeWeights.push(0.6);
  const lastRing = segT * ringVerts;
  for (let j = 0; j < segR; j++) {
    indices.push(tipIdx, lastRing + j + 1, lastRing + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return applyCedarBarkVertexColors(THREE, geo, {
    baseGroundY,
    scale,
    worldX,
    worldZ,
    cosY,
    sinY,
    seed,
    isLimb: false,
    ridgeWeights,
  });
}

/**
 * 贴地半埋板根巨根几何（Buttress Root with Ground-Hugging Buried Skirt）
 * 起点深嵌板根脊呈竖扁翼脊、中段顺坡化为半埋拱背、底缘吃入真实雪土以下，绝无悬空蜘蛛腿与硬接缝。
 */
function createButtressRootGeo(THREE, rootCurve, {
  tubularSegs = 18,
  radialSegs = 10,
  rStart = 0.34,
  rEnd = 0.06,
  scale = 1.0,
  baseGroundY = 0,
  worldX = 0,
  worldZ = 0,
  cosY = 1,
  sinY = 0,
  seed = 1,
  isSecondary = false,
} = {}) {
  const segT = Math.max(6, Math.floor(tubularSegs));
  const segR = Math.max(6, Math.floor(radialSegs));
  const ringVerts = segR + 1;
  const positions = [];
  const uvs = [];
  const ridgeWeights = [];
  const indices = [];

  const pt = new THREE.Vector3();
  const T = new THREE.Vector3();
  const S = new THREE.Vector3();
  const U = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segT; i++) {
    const t = i / segT;
    rootCurve.getPointAt(t, pt);
    rootCurve.getTangentAt(t, T);
    if (T.lengthSq() < 1e-8) T.set(1, 0, 0);
    else T.normalize();

    S.crossVectors(T, worldUp);
    if (S.lengthSq() < 1e-6) S.set(0, 0, 1);
    else S.normalize();
    U.crossVectors(S, T).normalize();

    const rBase = rStart + (rEnd - rStart) * Math.pow(t, 0.78);
    const blend = Math.max(0, Math.min(1, t / 0.52));
    const smoothB = blend * blend * (3 - 2 * blend);
    // 起点与主干板根融合成竖高翼脊，落地后自然过渡为宽厚半埋拱背
    const upScale = isSecondary ? 0.84 : (1.52 + (0.82 - 1.52) * smoothB);
    const sideScale = isSecondary ? 1.12 : (0.84 + (1.18 - 0.84) * smoothB);

    for (let j = 0; j <= segR; j++) {
      const u = j / segR;
      const ang = u * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);

      const barkFlute = 1.0 + 0.085 * Math.sin(ang * 5.0 + t * 3.8 + seed * 1.9);
      const rSide = rBase * sideScale * barkFlute;
      let rUp = rBase * upScale * barkFlute;
      // 朝下底缘延伸实心埋土裙脚，彻底消灭树根底缝悬空
      if (sinA < 0) {
        const downWeight = -sinA;
        rUp += (isSecondary ? 0.12 : 0.28) * scale * downWeight * (1.0 - t * 0.45);
      }

      const vx = pt.x + cosA * rSide * S.x + sinA * rUp * U.x;
      let vy = pt.y + cosA * rSide * S.y + sinA * rUp * U.y;
      const vz = pt.z + cosA * rSide * S.z + sinA * rUp * U.z;

      // 落地段以后将朝下底缘顶点压入真实地表之下，100% 实心贴地半埋
      if (sinA < -0.15 && t > 0.16) {
        const wx = worldX + vx * cosY + vz * sinY;
        const wz = worldZ - vx * sinY + vz * cosY;
        const gy = sampleForestGroundY(wx, wz);
        const groundSnap = Math.min(1, (t - 0.16) / 0.24);
        const buriedY = gy - (0.12 + 0.10 * (-sinA)) * scale;
        vy = vy * (1.0 - groundSnap) + Math.min(vy, buriedY) * groundSnap;
      }

      positions.push(vx, vy, vz);
      uvs.push(u * 1.6, t * (isSecondary ? 2.0 : 3.2));
      ridgeWeights.push(Math.max(0, Math.min(1, 0.48 + sinA * 0.28 + (barkFlute - 1.0) * 2.2)));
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

  // 末梢封盖（埋于土下，外法线指向 +T）
  const endIdx = positions.length / 3;
  const pEnd = rootCurve.getPointAt(1);
  positions.push(pEnd.x, pEnd.y - 0.02 * scale, pEnd.z);
  uvs.push(0.5, 3.3);
  ridgeWeights.push(0.45);
  const lastRing = segT * ringVerts;
  for (let j = 0; j < segR; j++) {
    indices.push(endIdx, lastRing + j + 1, lastRing + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return applyCedarBarkVertexColors(THREE, geo, {
    baseGroundY,
    scale,
    worldX,
    worldZ,
    cosY,
    sinY,
    seed,
    isLimb: false,
    ridgeWeights,
  });
}

/** 根裙外扩的风化矮树桩侧壁（LatheGeometry + 微斜断口，配合独立年轮断面顶盖） */
function createFlutedStumpGeo(THREE, tracker) {
  const prof = [
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.35, 0.10),
    new THREE.Vector2(0.28, 0.24),
    new THREE.Vector2(0.25, 0.44),
    new THREE.Vector2(0.23, 0.58),
  ];
  const geo = new THREE.LatheGeometry(prof, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const rootFlute = 1 + 0.16 * Math.sin(ang * 5.0) * Math.max(0, 1 - y / 0.42);
    const topTilt = y > 0.46 ? x * 0.24 : 0;
    pos.setXYZ(i, x * rootFlute, y + topTilt, z * rootFlute);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/** 配套风化矮树桩顶面微斜年轮断面圆盘几何（与 createFlutedStumpGeo 严丝合缝） */
function createStumpTopCapGeo(THREE, tracker) {
  const geo = new THREE.CircleGeometry(0.232, 14);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, 0.582 + x * 0.24);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return tracker.geo(geo);
}

/**
 * 盘根错节苍老古松（连续一体板根张口主干 + 地形贴合半埋巨根/支根 + 暖雪松栗木树皮与根领苔藓/顶部柔雪渐变
 * + 3A 体积核心与自动兼容 worldTex?.foliageAtlas?.('pine') 的拱弯球冠松针叶簇；严格保持古拱净空）
 */
function buildAncientRootTree(THREE, tracker, H, worldTex, pbr, {
  scale = 1.0,
  hasClawMarks = false,
  seed = 1,
  worldX = 0,
  worldZ = 0,
  yaw = 0,
  maxWorldX = Infinity,
} = {}) {
  const g = new THREE.Group();
  const rng = makeRng(seed * 733 + 19);
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const baseGroundY = sampleForestGroundY(worldX, worldZ);

  const toWorldXZ = (lx, lz) => ({
    wx: worldX + lx * cosY + lz * sinY,
    wz: worldZ - lx * sinY + lz * cosY,
  });
  const groundAtLocal = (lx, lz) => {
    const { wx, wz } = toWorldXZ(lx, lz);
    return sampleForestGroundY(wx, wz);
  };

  // 专属暖雪松栗木纵沟树皮材质（带根领苔藓顶点色 + 顶部法线柔和积雪渐变，绝不发黑死炭）
  const barkMat = pbr.ancientCedarBarkMat || (() => {
    const cedarSuite = resolveAncientCedarBarkSuite(worldTex, null, null);
    const m = tracker.mat(new THREE.MeshStandardMaterial({
      color: cedarSuite.map ? 0xe8d9ca : 0x865d42,
      map: cedarSuite.map || null,
      normalMap: cedarSuite.normalMap || null,
      normalScale: new THREE.Vector2(0.88, 0.88),
      bumpMap: cedarSuite.bumpMap || null,
      bumpScale: 0.042,
      roughnessMap: cedarSuite.roughnessMap || null,
      roughness: 0.88,
      metalness: 0.02,
      vertexColors: true,
      emissive: new THREE.Color(0x160f0a),
      emissiveIntensity: 0.14,
    }));
    return injectAncientCedarBarkShader(m);
  })();
  const mossMat = pbr.snowMossMat || pbr.mossMat;

  // 1. 规划 6 条板根方位角、权重与贴地延伸长度（与主干底部 harmonic fluted buttress 1:1 严密对齐）
  const buttressCount = 6;
  const buttressAngles = [];
  const buttressWeights = [];
  const buttressLengths = [];
  for (let i = 0; i < buttressCount; i++) {
    const ang = (i / buttressCount) * Math.PI * 2 + 0.24 + seed * 0.42 + (rng() - 0.5) * 0.24;
    const weight = 0.88 + rng() * 0.26;
    const dirXLocal = Math.cos(ang);
    const dirZLocal = Math.sin(ang);
    const dirXWorld = dirXLocal * cosY + dirZLocal * sinY;
    let rLen = (2.68 + rng() * 0.62) * scale;
    // 严格遵守东侧古拱净空（如 ancientSpecs[0] maxWorldX = -8.63），避免树根穿拱
    if (Number.isFinite(maxWorldX) && dirXWorld > 0.14) {
      const allowX = Math.max(1.02 * scale, maxWorldX - worldX - 0.20);
      rLen = Math.min(rLen, allowX / dirXWorld);
    }
    // 避免西溪岸古松（ancientSpecs[1]）巨根横悬至溪流正中心，贴湿岸柔和收潜入河岸土
    const probeTip = toWorldXZ(dirXLocal * rLen, dirZLocal * rLen);
    const riverCx = 2.2 + Math.sin(probeTip.wz * 0.13) * 0.65;
    if (Math.abs(probeTip.wx - riverCx) < 2.15) {
      rLen = Math.min(rLen, 2.05 * scale);
    }
    buttressAngles.push(ang);
    buttressWeights.push(weight);
    buttressLengths.push(rLen);
  }

  // 2. 连续一体板根张口主干 + 6 条从板根脊柔和贴地半埋延展的巨根 + 4 条贴地次级支根（合并为单网格零硬接缝）
  const trunkRootGeos = [];
  const lean = (seed % 2 === 0 ? 1 : -1) * 0.26 * scale;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, baseGroundY - 0.36 * scale, 0),
    new THREE.Vector3(lean * 0.42, baseGroundY + 2.25 * scale, 0.11 * scale),
    new THREE.Vector3(-lean * 0.24, baseGroundY + 4.95 * scale, -0.13 * scale),
    new THREE.Vector3(lean * 0.32, baseGroundY + 7.62 * scale, 0.05 * scale),
  ]);
  trunkRootGeos.push(createButtressedAncientTrunkGeo(THREE, trunkCurve, {
    tubularSegs: 28,
    radialSegs: 36,
    rStart: 0.64 * scale,
    rEnd: 0.21 * scale,
    scale,
    baseGroundY,
    worldX,
    worldZ,
    cosY,
    sinY,
    buttressAngles,
    buttressWeights,
    seed,
  }));

  for (let i = 0; i < buttressCount; i++) {
    const a = buttressAngles[i];
    const w = buttressWeights[i];
    const rLen = buttressLengths[i];
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const px = -sa;
    const pz = ca;
    const bend = ((i % 2 === 0 ? 1 : -1) * 0.16 + (rng() - 0.5) * 0.10) * scale;

    // 5 个逐点贴合真实斜坡地形的控制点：起点深嵌板根脊内部 -> 顺肩滑落 -> 半埋拱背蜿蜒 -> 平滑潜入雪土
    const d0 = 0.46 * scale;
    const d1 = rLen * 0.34;
    const d2 = rLen * 0.62;
    const d3 = rLen * 0.84;
    const d4 = rLen * 1.03;

    const p0x = ca * d0;
    const p0z = sa * d0;
    const p1x = ca * d1 + px * bend * 0.35;
    const p1z = sa * d1 + pz * bend * 0.35;
    const p2x = ca * d2 + px * bend * 0.95;
    const p2z = sa * d2 + pz * bend * 0.95;
    const p3x = ca * d3 + px * bend * 0.42;
    const p3z = sa * d3 + pz * bend * 0.42;
    const p4x = ca * d4 - px * bend * 0.18;
    const p4z = sa * d4 - pz * bend * 0.18;

    const gy1 = groundAtLocal(p1x, p1z);
    const gy2 = groundAtLocal(p2x, p2z);
    const gy3 = groundAtLocal(p3x, p3z);
    const gy4 = groundAtLocal(p4x, p4z);

    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(p0x, baseGroundY + 0.72 * scale, p0z),
      new THREE.Vector3(p1x, gy1 + 0.25 * scale, p1z),
      new THREE.Vector3(p2x, gy2 + 0.08 * scale, p2z),
      new THREE.Vector3(p3x, gy3 - 0.02 * scale, p3z),
      new THREE.Vector3(p4x, gy4 - 0.24 * scale, p4z),
    ]);
    trunkRootGeos.push(createButtressRootGeo(THREE, rootCurve, {
      tubularSegs: 18,
      radialSegs: 10,
      rStart: 0.34 * scale * w,
      rEnd: 0.058 * scale,
      scale,
      baseGroundY,
      worldX,
      worldZ,
      cosY,
      sinY,
      seed: seed * 17 + i * 5,
      isSecondary: false,
    }));

    // 4 条贴地分叉次级匍匐支根（从主根中段自然侧叉并迅速潜入雪土，增加盘根苍劲层次）
    if (i < 4 && rLen > 1.75 * scale) {
      const forkStart = rootCurve.getPointAt(0.42);
      const forkSign = i % 2 === 0 ? 1 : -1;
      const forkAng = a + forkSign * (0.48 + rng() * 0.22);
      const fDirX = Math.cos(forkAng);
      const fDirZ = Math.sin(forkAng);
      let fLen = (0.95 + rng() * 0.38) * scale;
      const fDirWorldX = fDirX * cosY + fDirZ * sinY;
      if (Number.isFinite(maxWorldX) && fDirWorldX > 0.14) {
        const startWX = worldX + forkStart.x * cosY + forkStart.z * sinY;
        const allowFX = Math.max(0.42 * scale, maxWorldX - startWX - 0.18);
        fLen = Math.min(fLen, allowFX / fDirWorldX);
      }
      const f1x = forkStart.x + fDirX * fLen * 0.52;
      const f1z = forkStart.z + fDirZ * fLen * 0.52;
      const f2x = forkStart.x + fDirX * fLen;
      const f2z = forkStart.z + fDirZ * fLen;
      const fGy1 = groundAtLocal(f1x, f1z);
      const fGy2 = groundAtLocal(f2x, f2z);
      const forkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(forkStart.x, Math.min(forkStart.y, groundAtLocal(forkStart.x, forkStart.z) + 0.12 * scale), forkStart.z),
        new THREE.Vector3(f1x, fGy1 + 0.03 * scale, f1z),
        new THREE.Vector3(f2x, fGy2 - 0.18 * scale, f2z),
      ]);
      trunkRootGeos.push(createButtressRootGeo(THREE, forkCurve, {
        tubularSegs: 10,
        radialSegs: 7,
        rStart: 0.145 * scale,
        rEnd: 0.032 * scale,
        scale,
        baseGroundY,
        worldX,
        worldZ,
        cosY,
        sinY,
        seed: seed * 29 + i * 7,
        isSecondary: true,
      }));
    }

    // 在相邻板根脊之间的根槽地表铺设贴地柔和苔雪垫（彻底取代旧版 y=0.42 悬空圆球）
    if (i % 2 === 0) {
      const nextA = buttressAngles[(i + 1) % buttressCount];
      let midA = a + 0.52;
      const deltaA = Math.atan2(Math.sin(nextA - a), Math.cos(nextA - a));
      if (Math.abs(deltaA) > 0.25) midA = a + deltaA * 0.5;
      const padR = 1.02 * scale;
      const padX = Math.cos(midA) * padR;
      const padZ = Math.sin(midA) * padR;
      const padWX = worldX + padX * cosY + padZ * sinY;
      if (!Number.isFinite(maxWorldX) || padWX + 0.42 * scale <= maxWorldX) {
        const padGy = groundAtLocal(padX, padZ);
        const mossPad = new THREE.Mesh(
          createOrganicBoulderGeo(THREE, tracker, {
            radius: 0.36 * scale,
            segW: 12,
            segH: 8,
            seed: seed * 19 + i,
            flattenBottom: 0.68,
            withSnowVertexColor: false,
          }),
          mossMat
        );
        mossPad.position.set(padX, padGy + 0.015 * scale, padZ);
        mossPad.scale.set(1.38, 0.30, 1.16);
        mossPad.receiveShadow = true;
        g.add(mossPad);
      }
    }
  }

  const mergedTrunkRootGeo = tracker.geo(mergeGeometries(THREE, trunkRootGeos));
  const enforceMaxWorldX = (geo, limitX) => {
    const pAttr = geo && geo.attributes && geo.attributes.position;
    if (!pAttr) return;
    for (let i = 0; i < pAttr.count; i++) {
      const vx = pAttr.getX(i);
      const vz = pAttr.getZ(i);
      const wx = worldX + vx * cosY + vz * sinY;
      if (wx > limitX) {
        const ov = wx - limitX;
        pAttr.setX(i, vx - cosY * ov);
        pAttr.setZ(i, vz - sinY * ov);
      }
    }
    pAttr.needsUpdate = true;
  };
  if (Number.isFinite(maxWorldX)) {
    enforceMaxWorldX(mergedTrunkRootGeo, maxWorldX - 0.004);
  }
  const trunkAndRootsMesh = new THREE.Mesh(mergedTrunkRootGeo, barkMat);
  trunkAndRootsMesh.castShadow = true;
  trunkAndRootsMesh.receiveShadow = true;
  g.add(trunkAndRootsMesh);

  // 3. 伸展粗壮松枝 + 3A 体积核心 + 拱弯球冠松针叶壳（自动兼容 worldTex?.foliageAtlas?.('pine')）+ 严守 maxWorldX 古拱净空！
  const canopy = new THREE.Group();
  const crownCenterY = baseGroundY + 5.35 * scale;

  const coreMat = pbr.ancientPineCoreMat || tracker.mat(new THREE.MeshStandardMaterial({
    map: createAncientPineCoreTex(THREE, tracker),
    color: 0xdcebf6,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.01,
  }));
  const pineLeafMeta = pbr.ancientPineLeafMeta || resolveAncientPineLeafSuite(worldTex);
  const pineLeafMat = pbr.ancientPineLeafMat || (() => {
    const m = tracker.mat(new THREE.MeshStandardMaterial({
      map: pineLeafMeta.map,
      color: 0xe2f2fc,
      vertexColors: true,
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      roughness: 0.78,
      metalness: 0.02,
    }));
    if (H && typeof H.injectGrazingFadeFoliageShader === 'function') {
      H.injectGrazingFadeFoliageShader(m, {
        grazingFade: true,
        edgeMin: 0.14,
        edgeMax: 0.36,
        doubleSideSphericalNormal: true,
        sssColor: 0xdcf2ff,
        sssStrength: 0.36,
        cacheTag: 'nf_ancient_frond',
      });
    }
    return m;
  })();

  const limbGeos = [];
  const coreGeos = [];
  const frondGeos = [];
  const tempNoTrack = { geo: (x) => x };
  const unitDome = createCurvedPineFrondGeo(THREE, {
    width: 1.0,
    height: 1.0,
    segX: 3,
    segY: 3,
    domeDepth: 0.26,
    archBend: 0.07,
  });
  const atlasCols = Math.max(1, pineLeafMeta.cols || 1);
  const atlasRows = Math.max(1, pineLeafMeta.rows || 1);
  const hasAtlasGrid = atlasCols > 1 || atlasRows > 1;
  const remapFrondAtlasUv = (geo, tileIdx) => {
    if (!hasAtlasGrid) return;
    const uvAttr = geo.attributes && geo.attributes.uv;
    if (!uvAttr) return;
    const cell = Math.abs(Math.floor(tileIdx)) % (atlasCols * atlasRows);
    const col = cell % atlasCols;
    const row = Math.floor(cell / atlasCols);
    const padU = 0.014 / atlasCols;
    const padV = 0.014 / atlasRows;
    const u0 = col / atlasCols + padU;
    const v0 = row / atlasRows + padV;
    const uSpan = 1 / atlasCols - padU * 2;
    const vSpan = 1 / atlasRows - padV * 2;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setXY(i, u0 + uvAttr.getX(i) * uSpan, v0 + uvAttr.getY(i) * vSpan);
    }
    uvAttr.needsUpdate = true;
  };

  const goldenAngle = 2.399963229728653;
  const zAxis = new THREE.Vector3(0, 0, 1);
  const outDir = new THREE.Vector3();
  const qAlign = new THREE.Quaternion();
  const qRoll = new THREE.Quaternion();
  const qJitter = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler();
  const fDummy = new THREE.Object3D();

  // 将任意局部叶簇中心与半径裁剪在 maxWorldX 净空内，确保距古拱 >= 0.59m 零穿拱
  const clampCluster = (px, pz, rad) => {
    if (!Number.isFinite(maxWorldX)) return { px, pz, tighten: 1.0 };
    const wx = worldX + px * cosY + pz * sinY;
    const limitX = maxWorldX - 0.10;
    const excess = (wx + rad) - limitX;
    if (excess <= 0) return { px, pz, tighten: 1.0 };
    const tighten = Math.max(0.56, 1.0 - (excess / Math.max(0.55, rad * 2.4)));
    return {
      px: px - cosY * excess,
      pz: pz - sinY * excess,
      tighten,
    };
  };

  // 在给定局部叶团中心铺设 1 枚有机体积核 + N 张朝外凸拱球冠针叶卡
  const addVolumetricBoughCluster = (cx, cy, cz, rx, ry, rz, frondCount, clSeed) => {
    const safeR = Math.max(rx, rz);
    const clamped = clampCluster(cx, cz, safeR * 1.15);
    const lx = clamped.px;
    const lz = clamped.pz;
    const srx = rx * clamped.tighten;
    const sry = ry * Math.max(0.76, clamped.tighten);
    const srz = rz * clamped.tighten;

    coreGeos.push(createVolumetricPineLobeGeo(THREE, {
      cx: lx,
      cy,
      cz: lz,
      rx: srx * 0.62,
      ry: sry * 0.60,
      rz: srz * 0.62,
      seed: clSeed,
      detail: 1,
      noiseAmp: 0.16,
    }));

    for (let f = 0; f < frondCount; f++) {
      const frac = (f + 0.5) / frondCount;
      const cosPhi = 0.94 - frac * 1.32; // 主要覆裹上半球及枝裙外沿
      const sinPhi = Math.sqrt(Math.max(0, 1.0 - cosPhi * cosPhi));
      const theta = f * goldenAngle + clSeed * 1.17 + rng() * 0.45;
      const ux = sinPhi * Math.cos(theta);
      const uy = cosPhi;
      const uz = sinPhi * Math.sin(theta);

      const shellR = 0.68 + rng() * 0.28;
      let fx = lx + ux * srx * shellR;
      const fy = cy + uy * sry * shellR;
      let fz = lz + uz * srz * shellR;
      const fScale = ((srx + sry + srz) / 3.0) * (1.38 + rng() * 0.36);
      const fc = clampCluster(fx, fz, fScale * 0.68);
      fx = fc.px;
      fz = fc.pz;

      outDir.set(
        ux * 0.72 + (fx / Math.max(0.4, safeR * 3.0)) * 0.28,
        uy * 0.74 + 0.26,
        uz * 0.72 + (fz / Math.max(0.4, safeR * 3.0)) * 0.28
      );
      if (outDir.lengthSq() < 1e-6) outDir.set(0, 1, 0);
      else outDir.normalize();

      qAlign.setFromUnitVectors(zAxis, outDir);
      qRoll.setFromAxisAngle(zAxis, rng() * Math.PI * 2);
      tmpEuler.set((rng() - 0.5) * 0.34, (rng() - 0.5) * 0.34, 0);
      qJitter.setFromEuler(tmpEuler);

      fDummy.position.set(fx, fy, fz);
      fDummy.quaternion.copy(qAlign).multiply(qRoll).multiply(qJitter);
      fDummy.scale.set(
        fScale * (0.96 + rng() * 0.22) * fc.tighten,
        fScale * (0.86 + rng() * 0.18) * Math.max(0.75, fc.tighten),
        fScale * 0.85
      );
      fDummy.updateMatrix();
      const piece = unitDome.clone();
      remapFrondAtlasUv(piece, clSeed + f);
      piece.applyMatrix4(fDummy.matrix);
      frondGeos.push(piece);
    }
  };

  for (let tier = 0; tier < 5; tier++) {
    const ty = baseGroundY + (2.88 + tier * 1.20) * scale;
    const baseReach = (2.68 - tier * 0.38) * scale;
    const boughs = tier < 3 ? 5 : 4;
    for (let b = 0; b < boughs; b++) {
      const a = (b / boughs) * Math.PI * 2 + tier * 0.85 + seed * 0.6;
      // 计算该枝干沿世界 +X 方向的分量，若配置了 maxWorldX 则严格裁剪东侧伸展长度避免刺穿古拱！
      const dirXLocal = Math.cos(a);
      const dirZLocal = Math.sin(a);
      const dirXWorld = dirXLocal * cosY + dirZLocal * sinY;
      let reach = baseReach;
      let leafTighten = 1.0;
      if (Number.isFinite(maxWorldX) && dirXWorld > 0.12) {
        const allowX = Math.max(0.55, maxWorldX - worldX - 0.58);
        const maxR = allowX / dirXWorld;
        if (reach > maxR) {
          reach = Math.max(0.58 * scale, maxR);
          leafTighten = Math.max(0.58, reach / baseReach);
        }
      }
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, ty, 0),
        new THREE.Vector3(dirXLocal * reach * 0.45, ty - 0.14 * scale, dirZLocal * reach * 0.45),
        new THREE.Vector3(dirXLocal * reach * 0.86, ty + 0.06 * scale, dirZLocal * reach * 0.86),
      ]);
      const limbGeo = createTaperedTubeGeo(THREE, tempNoTrack, bCurve, {
        tubularSegs: 8,
        radialSegs: 6,
        rStart: (0.14 - tier * 0.015) * scale,
        rEnd: 0.032 * scale,
        uvRepeatU: 1.2,
        uvRepeatV: 2.2,
      });
      applyCedarBarkVertexColors(THREE, limbGeo, {
        baseGroundY,
        scale,
        worldX,
        worldZ,
        cosY,
        sinY,
        seed: seed * 11 + tier * 3 + b,
        isLimb: true,
      });
      limbGeos.push(limbGeo);

      // 每条主枝配置内中/外梢双体积松针团（替代旧版 90° X 平板卡片）
      const midPt = bCurve.getPointAt(0.36);
      const tipPt = bCurve.getPointAt(0.72);
      const baseRx = (0.92 - tier * 0.10) * scale * leafTighten;
      const baseRy = (0.58 - tier * 0.05) * scale * Math.max(0.78, leafTighten);
      addVolumetricBoughCluster(
        midPt.x,
        midPt.y + 0.10 * scale,
        midPt.z,
        baseRx,
        baseRy,
        baseRx * 0.92,
        4,
        seed * 37 + tier * 13 + b * 3
      );
      addVolumetricBoughCluster(
        tipPt.x,
        tipPt.y + 0.08 * scale,
        tipPt.z,
        baseRx * 0.78,
        baseRy * 0.76,
        baseRx * 0.74,
        4,
        seed * 53 + tier * 17 + b * 5
      );
    }

    // 贴干主冠层体积核 + 凸拱针叶裙
    const crownR = (1.36 - tier * 0.19) * scale;
    const crownH = (0.78 - tier * 0.07) * scale;
    addVolumetricBoughCluster(
      0,
      ty + 0.34 * scale,
      0,
      crownR,
      crownH,
      crownR * 0.96,
      tier < 3 ? 6 : 5,
      seed * 89 + tier * 23
    );
  }

  // 顶冠苍松尖簇收梢（立体饱满，告别截顶）
  addVolumetricBoughCluster(
    0,
    baseGroundY + 8.25 * scale,
    0,
    0.74 * scale,
    0.72 * scale,
    0.74 * scale,
    5,
    seed * 131 + 7
  );
  unitDome.dispose();

  const mergedLimbGeo = tracker.geo(mergeGeometries(THREE, limbGeos));
  const mergedCoreGeo = tracker.geo(mergeGeometries(THREE, coreGeos));
  const mergedFrondGeo = tracker.geo(mergeGeometries(THREE, frondGeos));
  if (Number.isFinite(maxWorldX)) {
    const safeLimitX = maxWorldX - 0.002;
    enforceMaxWorldX(mergedLimbGeo, safeLimitX);
    enforceMaxWorldX(mergedCoreGeo, safeLimitX);
    enforceMaxWorldX(mergedFrondGeo, safeLimitX);
  }
  if (H && typeof H.applySphericalFoliageNormals === 'function') {
    H.applySphericalFoliageNormals(mergedCoreGeo, { x: 0, y: crownCenterY, z: 0 }, {
      upBias: 0.36 * scale,
      innerAO: 0.70,
      outerAO: 1.02,
      innerTint: [0.88, 0.97, 1.08],
    });
    H.applySphericalFoliageNormals(mergedFrondGeo, { x: 0, y: crownCenterY, z: 0 }, {
      upBias: 0.38 * scale,
      innerAO: 0.72,
      outerAO: 1.05,
      innerTint: [0.88, 0.97, 1.08],
    });
  }
  const limbsMesh = new THREE.Mesh(mergedLimbGeo, barkMat);
  limbsMesh.castShadow = true;
  limbsMesh.receiveShadow = true;
  const coreMesh = new THREE.Mesh(mergedCoreGeo, coreMat);
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  const frondMesh = new THREE.Mesh(mergedFrondGeo, pineLeafMat);
  frondMesh.castShadow = true;
  frondMesh.receiveShadow = true;
  canopy.add(limbsMesh, coreMesh, frondMesh);
  g.add(canopy);

  // P0-2: 彻底移除树干 3D 浮空爪痕管道（避免任意视角下离体悬浮或穿插，爪痕叙事由寒霜界碑深凿浮雕承载）
  void hasClawMarks;
  return { group: g, canopy, clawGlowMat: null };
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
  const ruinGroundY = sampleForestGroundY(x, z);
  g.position.set(x, ruinGroundY - 0.04, z);
  g.rotation.y = rotY;
  const rng = makeRng(seed * 7331);
  const foliageClusters = [];

  const halfSpan = span * 0.5;
  const pierW = 0.84;
  const pierD = 0.88;

  // 1. 覆苔倒角石阶基座与散落铺地古石板（基座向下延伸 0.24m 稳固扎根林地坡面，防坡侧露底）
  const plinthGeo = createChamferedBlockGeo(THREE, tracker, pierW + 0.42, 0.58, pierD + 0.42, 0.05);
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
    pBase.position.set(px, 0.02, 0);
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

    // 缠绕方柱表面攀爬的圆角方框路径古藤（严格贴合矩形柱面与 45° 倒角，避开柱础 y<=0.52 与柱头 y>=curY-0.08，零平面浮空/零转角切穿！）
    const vinePts = [];
    const hx = pierW * 0.5 + 0.028;
    const hz = pierD * 0.5 + 0.028;
    const cr = 0.055;
    const ix = hx - cr;
    const iz = hz - cr;
    // 按顺时针沿圆角矩形 4 条直边 + 4 个圆角精确采样 16 个锚点/圈，确保 CatmullRom 绝不拉弦切角或离面鼓出
    const ringTemplate = [
      [ix, hz], [0, hz], [-ix, hz],
      [-ix - cr * 0.707, iz + cr * 0.707],
      [-hx, iz], [-hx, 0], [-hx, -iz],
      [-ix - cr * 0.707, -iz - cr * 0.707],
      [-ix, -hz], [0, -hz], [ix, -hz],
      [ix + cr * 0.707, -iz - cr * 0.707],
      [hx, -iz], [hx, 0], [hx, iz],
      [ix + cr * 0.707, iz + cr * 0.707],
    ];
    const vineYStart = 0.56;
    const vineYEnd = Math.max(1.35, curY - 0.14);
    const totalSteps = 22; // 约 1.375 圈，舒展攀绕整段柱身
    const startIdx = sIdx === 0 ? 0 : 8;
    for (let k = 0; k <= totalSteps; k++) {
      const vt = k / totalSteps;
      const rpt = ringTemplate[(startIdx + k) % ringTemplate.length];
      vinePts.push(new THREE.Vector3(
        px + rpt[0],
        vineYStart + vt * (vineYEnd - vineYStart),
        rpt[1]
      ));
    }
    const climbVine = new THREE.Mesh(
      createTaperedTubeGeo(THREE, tracker, new THREE.CatmullRomCurve3(vinePts), {
        tubularSegs: 40,
        radialSegs: 6,
        rStart: 0.044,
        rEnd: 0.015,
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

  // 3. 稀疏自然垂挂常春藤（去厚重绿幕窗帘感）
  if (H && typeof H.createLayeredFoliageCluster === 'function') {
    const pTipL = samplePointedArch(-1, Math.min(0.68, leftEndT));
    const vineDrapeL = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.76,
      height: 1.42,
      depth: 0.34,
      layers: 3,
      color: 0x345a4e,
      swayAmp: 0.038,
      seed: 610 + seed * 13,
      withShadow: false,
    });
    vineDrapeL.position.set(pTipL.x, pTipL.y, 0.30);
    g.add(vineDrapeL);
    foliageClusters.push(vineDrapeL);

    const pTipR = samplePointedArch(1, Math.min(0.50, rightEndT));
    const vineDrapeR = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.66,
      height: 1.24,
      depth: 0.30,
      layers: 3,
      color: 0x2d5048,
      swayAmp: 0.036,
      seed: 640 + seed * 19,
      withShadow: false,
    });
    vineDrapeR.position.set(pTipR.x, pTipR.y, -0.26);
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
  g.position.set(x, sampleForestGroundY(x, z), z);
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
  const cobblePbr = worldTex?.pbrMaps?.('cobble') || null;
  const walnutPbr = worldTex?.pbrMaps?.('walnut') || null;
  const marblePbr = worldTex?.pbrMaps?.('marble') || null;
  const plasterPbr = worldTex?.pbrMaps?.('plaster') || null;
  const barkLib = texLib?.darkBark || null;
  const resolveCarvedStoneSuite = (raw, fallbackPbr, rx = 1.5, ry = 1.5) => {
    const diffuseRaw = raw?.isTexture ? raw : (raw?.map || null);
    const normRaw = raw?.userData?.normalMap || raw?.normalMap || diffuseRaw?.userData?.normalMap || fallbackPbr?.normalMap || null;
    const roughRaw = raw?.userData?.roughnessMap || raw?.roughnessMap || diffuseRaw?.userData?.roughnessMap || fallbackPbr?.roughnessMap || null;
    return {
      map: diffuseRaw ? safeCloneTex(THREE, tracker, diffuseRaw, rx, ry) : null,
      normalMap: normRaw ? safeCloneTex(THREE, tracker, normRaw, rx, ry) : null,
      roughnessMap: roughRaw ? safeCloneTex(THREE, tracker, roughRaw, rx, ry) : null,
    };
  };
  const carvedLimestoneSuite = resolveCarvedStoneSuite(worldTex?.carvedLimestone?.(), plasterPbr || marblePbr, 1.5, 1.5);
  const carvedMarbleSuite = resolveCarvedStoneSuite(worldTex?.carvedMarble?.(), marblePbr || plasterPbr, 1.5, 1.5);
  const barkMapTex = safeCloneTex(THREE, tracker, barkLib?.map, 1, 2);
  const barkNormTex = safeCloneTex(THREE, tracker, barkLib?.normalMap, 1, 2);
  const barkRoughTex = safeCloneTex(THREE, tracker, barkLib?.roughnessMap, 1, 2);
  const ancientCedarBarkSuite = resolveAncientCedarBarkSuite(worldTex, barkLib, walnutPbr);
  const ancientPineLeafSuite = resolveAncientPineLeafSuite(worldTex);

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
    ancientCedarBarkMat: injectAncientCedarBarkShader(tracker.mat(new THREE.MeshStandardMaterial({
      color: ancientCedarBarkSuite.map ? 0xe8d9ca : 0x865d42,
      map: ancientCedarBarkSuite.map || null,
      normalMap: ancientCedarBarkSuite.normalMap || null,
      normalScale: new THREE.Vector2(0.88, 0.88),
      bumpMap: ancientCedarBarkSuite.bumpMap || null,
      bumpScale: 0.042,
      roughnessMap: ancientCedarBarkSuite.roughnessMap || null,
      roughness: 0.88,
      metalness: 0.02,
      vertexColors: true,
      emissive: new THREE.Color(0x160f0a),
      emissiveIntensity: 0.14,
    }))),
    ancientPineLeafMeta: ancientPineLeafSuite,
    heartwoodMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c4432,
      bumpMap: walnutPbr?.bumpMap || null,
      bumpScale: 0.025,
      roughnessMap: walnutPbr?.roughnessMap || null,
      roughness: 0.88,
      metalness: 0.02,
    })),
    stoneMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c6e80,
      ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
      ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
      ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
      roughness: 0.82,
      metalness: 0.06,
    })),
    stoneDarkMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x415062,
      ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
      ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.58, 0.58) } : {}),
      ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
      roughness: 0.86,
      metalness: 0.06,
    })),
    stonePaleMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8699ad,
      ...(carvedMarbleSuite.map ? { map: carvedMarbleSuite.map } : {}),
      ...(carvedMarbleSuite.normalMap ? { normalMap: carvedMarbleSuite.normalMap, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
      ...(carvedMarbleSuite.roughnessMap ? { roughnessMap: carvedMarbleSuite.roughnessMap } : {}),
      roughness: 0.74,
      metalness: 0.05,
    })),
    stoneMossMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x43645d,
      ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
      ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.6, 0.6) } : {}),
      ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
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
    ironMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1c2536,
      emissive: 0x000000,
      emissiveIntensity: 0,
      bumpMap: worldTex?.bumps?.iron || null,
      bumpScale: 0.016,
      roughnessMap: worldTex?.roughness?.iron || null,
      roughness: 0.42,
      metalness: 0.72,
    })),
    fittedSnowMat: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcfe0f0,
      roughness: 0.86,
      metalness: 0.02,
    })),
    ancientPineCoreMat: tracker.mat(new THREE.MeshStandardMaterial({
      map: createAncientPineCoreTex(THREE, tracker),
      color: 0xdcebf6,
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.01,
    })),
    ancientPineLeafMat: tracker.mat(new THREE.MeshStandardMaterial({
      map: ancientPineLeafSuite.map || null,
      color: 0xe2f2fc,
      vertexColors: true,
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      roughness: 0.78,
      metalness: 0.02,
    })),
  };
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(pbr.ancientPineCoreMat, {
      grazingFade: false,
      doubleSideSphericalNormal: false,
      sssColor: 0xdcf2ff,
      sssStrength: 0.24,
      cacheTag: 'nf_ancient_core',
    });
    H.injectGrazingFadeFoliageShader(pbr.ancientPineLeafMat, {
      grazingFade: true,
      edgeMin: 0.14,
      edgeMax: 0.36,
      doubleSideSphericalNormal: true,
      sssColor: 0xdcf2ff,
      sssStrength: 0.36,
      cacheTag: 'nf_ancient_frond',
    });
  }
  // P0-4: 为石灯柱身与底座挂载风化粗石纹理 PBR（彻底去除塑料国际象棋子质感）
  const lanternRoughRockTex = createWeatheredForestRockTex(THREE, tracker);
  pbr.lanternStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xaabcc9,
    map: lanternRoughRockTex,
    normalMap: cobblePbr?.normalMap || plasterPbr?.normalMap || null,
    normalScale: new THREE.Vector2(0.62, 0.62),
    bumpMap: cobblePbr?.bumpMap || null,
    bumpScale: 0.055,
    roughness: 0.94,
    metalness: 0.02,
  }));
  pbr.lanternBaseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8295a6,
    map: lanternRoughRockTex,
    normalMap: cobblePbr?.normalMap || plasterPbr?.normalMap || null,
    normalScale: new THREE.Vector2(0.65, 0.65),
    bumpMap: cobblePbr?.bumpMap || null,
    bumpScale: 0.06,
    roughness: 0.95,
    metalness: 0.02,
  }));

  // ==========================================================================
  // Pass 1 · 精制（Architecture, Sculpted Terrain, River & Spatial Composition）
  // ==========================================================================

  // 1.1 雕刻覆霜苔藓松针林地（宽 86 深 52，修复 wz = gz - 6 坐标偏置，保证可走带 wz ∈ [-2.8, +3.2] 100% 平缓连贯！）
  const floorTex = createForestFloorTextures(THREE, tracker);
  const groundGeo = tracker.geo(new THREE.PlaneGeometry(86, 52, 72, 34));
  groundGeo.rotateX(-Math.PI * 0.5);
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const gx = gPos.getX(i);
    const gz = gPos.getZ(i);
    const wz = gz - 6; // ground 位于 z = -6，统一按世界坐标 wz 判定地形起伏！
    gPos.setY(i, sampleForestGroundY(gx, wz));
  }
  groundGeo.computeVertexNormals();
  const groundMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: floorTex.map,
    normalMap: floorTex.normalMap,
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: floorTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.02,
  }));
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(0, 0, -6);
  ground.receiveShadow = true;
  root.add(ground);

  // 显式接管并关闭荒野林地上的城市砖缝 wetGroundOverlay（彻底消灭城砖缝与假橙斑，仅保留 near.js 有机融雪暗镜水洼）
  const wetGroundDisabledSentinel = new THREE.Group();
  wetGroundDisabledSentinel.name = 'northforest_disable_city_wet_overlay';
  wetGroundDisabledSentinel.visible = false;
  wetGroundDisabledSentinel.userData = {
    isWetGroundOverlay: true,
    isWetGroundSheenOverlay: true,
    update: null,
  };
  root.add(wetGroundDisabledSentinel);

  // P0-5: 压低雪径反照率 30% + 加大 S 弯蜿蜒曲率与宽窄起伏 + 跨径残雪漂斑 + 粗糙踏石法线凹凸，彻底打破通屏水平跑道断层！
  const trailTex = createOrganicTrailTextures(THREE, tracker);
  const trailMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: trailTex.map,
    normalMap: trailTex.normalMap,
    normalScale: new THREE.Vector2(0.86, 0.86),
    roughnessMap: trailTex.roughnessMap || null,
    color: 0x9eb4c8,
    roughness: trailTex.roughnessMap ? 1.0 : 0.90,
    metalness: 0.02,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const buildOrganicTrailRibbon = (xStart, xEnd, baseZ, halfWidth, fadeEndL, fadeEndR) => {
    const segsX = 56;
    const segsZ = 8;
    const positions = [];
    const uvs = [];
    const colors = [];
    const indices = [];
    const span = xEnd - xStart;
    for (let ix = 0; ix <= segsX; ix++) {
      const fx = ix / segsX;
      const wx = xStart + span * fx;
      // 增强自然 S 弯蜿蜒曲率与宽窄呼吸，彻底打破笔直水平跑道感
      const meander = Math.sin(wx * 0.26 + 0.55) * 0.66 + Math.cos(wx * 0.13 - 0.7) * 0.34;
      const wMod = 0.88 + 0.26 * Math.sin(wx * 0.38 + 1.1) + 0.14 * Math.cos(wx * 0.19 - 0.4);
      const hw = halfWidth * wMod;
      const cz = baseZ + meander;
      const endFadeL = fadeEndL > 0 ? Math.min(1, (wx - xStart) / fadeEndL) : 1;
      const endFadeR = fadeEndR > 0 ? Math.min(1, (xEnd - wx) / fadeEndR) : 1;
      const endFade = Math.min(endFadeL, endFadeR);
      const smoothEnd = endFade * endFade * (3 - 2 * endFade);

      for (let iz = 0; iz <= segsZ; iz++) {
        const fz = iz / segsZ;
        const localZ = (fz - 0.5) * 2.0 * hw;
        const wz = cz + localZ;
        const riverCx = 2.2 + Math.sin(wz * 0.13) * 0.65;
        const distRiver = Math.abs(wx - riverCx);
        let ty = 0.011;
        if (distRiver < 4.5) {
          const rt = Math.cos((distRiver / 4.5) * Math.PI * 0.5);
          ty -= rt * rt * 0.74;
        }
        positions.push(wx, ty, wz);
        uvs.push((wx - xStart) * 0.18, fz);
        const shade = 0.76 + 0.24 * smoothEnd;
        colors.push(shade, shade, shade, smoothEnd);
      }
    }
    const rowLen = segsZ + 1;
    for (let ix = 0; ix < segsX; ix++) {
      for (let iz = 0; iz < segsZ; iz++) {
        const a = ix * rowLen + iz;
        const b = (ix + 1) * rowLen + iz;
        const c = (ix + 1) * rowLen + (iz + 1);
        const d = ix * rowLen + (iz + 1);
        indices.push(a, d, b, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(tracker.geo(geo), trailMat);
    mesh.receiveShadow = true;
    mesh.renderOrder = 0;
    return mesh;
  };
  const trailLeft = buildOrganicTrailRibbon(-22.4, -0.55, 0.22, 1.66, 1.8, 1.9);
  const trailRight = buildOrganicTrailRibbon(5.1, 23.6, 0.28, 1.62, 1.9, 1.8);
  root.add(trailLeft, trailRight);

  // 叠加有机羽化残雪斑贴花自然横跨路缘与前景林地（打破通屏水平分界线并提润前景地面）
  const organicSnowPatchTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    const prng = makeRng(29521);
    ctx.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) {
      const a = prng() * Math.PI * 2;
      const dist = prng() * 52;
      const cx = 128 + Math.cos(a) * dist;
      const cy = 128 + Math.sin(a) * dist;
      const rad = 36 + prng() * 58;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      g.addColorStop(0.0, 'rgba(182, 206, 226, 0.24)');
      g.addColorStop(0.55, 'rgba(148, 176, 202, 0.11)');
      g.addColorStop(1.0, 'rgba(130, 162, 190, 0.0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    const t = tracker.tex(new THREE.CanvasTexture(cv));
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const snowBridgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: organicSnowPatchTex,
    color: 0xaec4d8,
    transparent: true,
    opacity: 0.72,
    roughness: 0.94,
    metalness: 0.01,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const snowBridgeGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  snowBridgeGeo.rotateX(-Math.PI * 0.5);
  const snowBridgeInst = new THREE.InstancedMesh(snowBridgeGeo, snowBridgeMat, 28);
  const sbDummy = new THREE.Object3D();
  for (let i = 0; i < 28; i++) {
    const side = i % 3 === 0 ? -1 : 1; // 偏重前景 z > 1.5 提润林地，打破下缘死黑
    const sx = -20.5 + (i / 27) * 39.0 + (rng() - 0.5) * 2.4;
    if (Math.abs(sx - 2.2) < 3.6) {
      sbDummy.scale.set(0, 0, 0);
      sbDummy.position.set(0, -10, 0);
    } else {
      const sz = side > 0 ? (1.55 + rng() * 3.1) : (-1.65 - rng() * 2.4);
      const sy = sz > 3.6 ? ((Math.min(1, (sz - 3.6) / 10) * 0.52) + 0.025) : 0.016;
      sbDummy.position.set(sx, sy, sz);
      sbDummy.rotation.set(0, rng() * Math.PI * 2, 0);
      sbDummy.scale.set(2.4 + rng() * 2.6, 1, 1.5 + rng() * 1.8);
    }
    sbDummy.updateMatrix();
    snowBridgeInst.setMatrixAt(i, sbDummy.matrix);
  }
  snowBridgeInst.instanceMatrix.needsUpdate = true;
  snowBridgeInst.receiveShadow = true;
  root.add(snowBridgeInst);

  // 1.2 幽蓝冰冽溪涧与古根木拱桥（3A 溪流着色器 + 5 盏北欧路灯与公会灯实时倒影 + 桥墩溪石水波交互 + 河岸湿石着色）
  const lanternSpecs = [
    { x: -13.8, z: -2.25, color: 0xff9a2e, height: 1.92, withLight: true }, // 浓郁暖琥珀指归澄岚
    { x: -8.35, z: -1.95, color: 0x7dd3fc, height: 1.84, withLight: false }, // 界碑西前寒辉灯
    { x: -3.35, z: -1.95, color: 0xff9a2e, height: 1.88, withLight: true },  // 溪桥西头暖琥珀灯
    { x: 9.60, z: -2.55, color: 0x7dd3fc, height: 1.90, withLight: true },   // 溪桥东侧冰青灯（东移彻底避让魔光菌与桥门挂旗）
    { x: 15.6, z: -2.35, color: 0x6ee7b7, height: 1.95, withLight: true },   // 右侧秘境萤光灯
  ];
  const creekWaterLanterns = [
    ...lanternSpecs.map((ls) => ({
      x: ls.x,
      y: Math.max(1.65, ls.height) * 0.68 + 0.29,
      z: ls.z,
      color: ls.color,
      intensity: ls.x >= -4.5 && ls.x <= 10.0 ? 1.08 : 0.90,
    })),
    { x: -16.6, y: 3.45, z: -3.1, color: 0xff9a2e, intensity: 1.02 }, // 公会猎人林道口铸铁街灯 (guildLamp)
  ];
  const creekEmergentStoneSpecs = [
    { x: 0.45, y: -0.32, z: -4.45, sx: 1.15, sy: 0.66, sz: 0.98, ry: 0.42, r: 0.50 },
    { x: 3.92, y: -0.30, z: -2.95, sx: 1.08, sy: 0.62, sz: 0.92, ry: 1.85, r: 0.46 },
    { x: 1.12, y: -0.32, z: 2.55, sx: 1.02, sy: 0.58, sz: 0.88, ry: 2.60, r: 0.44 },
  ];
  const bridgeCenterZ = 0.15;
  const archRootOffsetZ = 2.02;
  const baseCreekObstacles = [
    // 4 座盘曲古树根拱桥墩（严格围绕 bridgeCenterZ = 0.15 对称位于桥外安全净空处，与实景拱脚坐标 1:1 同步）
    { x: -0.95, z: bridgeCenterZ - archRootOffsetZ, r: 0.68, kind: 0 },
    { x: -0.95, z: bridgeCenterZ + archRootOffsetZ, r: 0.68, kind: 0 },
    { x: 5.35, z: bridgeCenterZ - archRootOffsetZ, r: 0.68, kind: 0 },
    { x: 5.35, z: bridgeCenterZ + archRootOffsetZ, r: 0.68, kind: 0 },
    // 探入西溪岸的倒伏长苔古树干东梢（同步 fallenTrunkA 新位 (0.35,-8.4)）
    { x: 2.35, z: -9.10, r: 0.52, kind: 0 },
    // 露出寒溪水面的风化湿润溪石
    ...creekEmergentStoneSpecs.map((st) => ({ x: st.x, z: st.z, r: st.r, kind: 0 })),
  ];
  const creekWaterY = -0.22;
  const water = H.createWaterPlane(tracker, {
    preset: 'creek',
    bedStyle: 'pebble',
    width: 9.5,
    depth: 24,
    deepColor: 0x091e3a,
    shallowColor: 0x164e63,
    moonPath: true,
    banks: { left: true, right: true, near: false, far: false },
    flowDir: [0, 1],
    maxDepth: 1.35,
    lanterns: creekWaterLanterns,
    obstacles: baseCreekObstacles,
  });
  water.mesh.position.set(2.2, creekWaterY, -3.5);
  root.add(water.mesh);

  const bridge = H.createArchedBridge(tracker, {
    length: 7.4,
    width: 3.1,
    archHeight: 0.85,
    style: 'timber',
  });
  bridge.position.set(2.2, -0.14, 0.15);
  const coldTimberTint = new THREE.Color(0x7c8794);
  bridge.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i];
      if (!m || !m.color) continue;
      // 压暗去黄，令风化木桥自然融入冷蓝雪松幽林，绝不在树根缝里露出一截鲜黄木条
      m.color.multiply(coldTimberTint);
      if (typeof m.roughness === 'number') m.roughness = Math.max(m.roughness, 0.86);
    }
  });
  root.add(bridge);

  // 西桥头风化青石桥台收口 + 湿润水线着色 + 覆霜厚苔垫（紧密衔接河岸与古根拱脚，严密遮蔽树根缝隙）
  const abutDarkMat = tracker.mat(pbr.stoneDarkMat.clone());
  const abutMossMat = tracker.mat(pbr.stoneMossMat.clone());
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(abutDarkMat, {
      waterY: creekWaterY,
      below: 0.30,
      above: 0.46,
      darken: 0.45,
      wetRoughness: 0.16,
      mossColor: 0x22463f,
      mossStrength: 0.28,
      noiseAmp: 0.08,
      noiseFreq: 0.78,
      cacheTag: 'nf_abut_dark',
    });
    H.applyWetShoreShader(abutMossMat, {
      waterY: creekWaterY,
      below: 0.30,
      above: 0.46,
      darken: 0.46,
      wetRoughness: 0.17,
      mossColor: 0x244a40,
      mossStrength: 0.30,
      noiseAmp: 0.08,
      noiseFreq: 0.78,
      cacheTag: 'nf_abut_moss',
    });
  }
  // 西桥头外侧迎岸翼墙青石桥台（围绕 bridgeCenterZ=0.15 对称，x=-2.28 紧接西界门外缘、z=0.15±2.04 彻底清越桥身与枕木，零嵌入！）
  [-1, 1].forEach((dir, sIdx) => {
    const abutX = -2.28;
    const abutZ = bridgeCenterZ + dir * 2.04;
    const abutGroundY = sampleForestGroundY(abutX, abutZ);
    const abut = new THREE.Mesh(
      createChamferedBlockGeo(THREE, tracker, 0.76, 0.64, 0.72, 0.05),
      sIdx === 0 ? abutDarkMat : abutMossMat
    );
    abut.position.set(abutX, abutGroundY + 0.18, abutZ);
    abut.rotation.y = dir > 0 ? 0.10 : -0.10;
    abut.receiveShadow = true;
    abut.castShadow = true;
    const mossX = -2.42;
    const mossZ = bridgeCenterZ + dir * 2.38;
    const rootMoss = new THREE.Mesh(
      createOrganicBoulderGeo(THREE, tracker, { radius: 0.42, segW: 12, segH: 9, seed: 301 + sIdx * 17, flattenBottom: 0.52, withSnowVertexColor: true }),
      pbr.mossMat
    );
    rootMoss.position.set(mossX, sampleForestGroundY(mossX, mossZ) + 0.10, mossZ);
    rootMoss.scale.set(1.28, 0.48, 1.10);
    root.add(abut, rootMoss);
  });

  // 桥旁盘曲古树根拱架（围绕 bridgeCenterZ=0.15 对称外移至 ±2.02、跨度收束至 [-0.95..+5.35]，彻底避开南/北桥扶手、桥面与东西石界门！）
  [-1, 1].forEach((dir, sIdx) => {
    const sideZ = bridgeCenterZ + dir * archRootOffsetZ;
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.95, sampleForestGroundY(-0.95, sideZ) - 0.16, sideZ),
      new THREE.Vector3(0.45, 2.35, bridgeCenterZ + dir * (archRootOffsetZ + 0.05)),
      new THREE.Vector3(2.2, 3.15, bridgeCenterZ + dir * (archRootOffsetZ - 0.06)),
      new THREE.Vector3(3.95, 2.25, bridgeCenterZ + dir * (archRootOffsetZ + 0.05)),
      new THREE.Vector3(5.35, sampleForestGroundY(5.35, sideZ) - 0.16, sideZ),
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

  // 远景 36 棵轻量化 3D 立体分层雪松剪影（2 个 InstancedMesh DrawCall：4 层波浪冠裙 + 微弯细干，零 X 交叉纸片卡，完整保留 V 形远山冷月视窗！）
  const farCedarGeos = createFarSilhouetteCedarGeos(THREE, tracker);
  const silPineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2d8e8,
    vertexColors: true,
    roughness: 0.93,
    metalness: 0.02,
  }));
  const silTrunkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4c3c32,
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.02,
  }));
  const silPines = new THREE.InstancedMesh(farCedarGeos.canopyGeo, silPineMat, 36);
  const silPineTrunks = new THREE.InstancedMesh(farCedarGeos.trunkGeo, silTrunkMat, 36);
  silPines.name = 'northforest_far_silhouette_cedars';
  silPineTrunks.name = 'northforest_far_silhouette_cedar_trunks';
  silPines.frustumCulled = false;
  silPineTrunks.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const silCol = new THREE.Color();
  for (let i = 0; i < 36; i++) {
    const sx = -46 + i * 2.55 + (rng() - 0.5) * 1.4;
    // P0-1: 彻底隐藏 hero V 形豁口（x ∈ [-16.4, -8.6]）内的远松，100% 释放冷月雪峰峡谷远景！
    if (sx >= -16.4 && sx <= -8.6) {
      dummy.position.set(sx, -20.0, -24.0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      silPines.setMatrixAt(i, dummy.matrix);
      silPineTrunks.setMatrixAt(i, dummy.matrix);
      silCol.setRGB(0.8, 0.88, 0.95);
      silPines.setColorAt(i, silCol);
      continue;
    }
    const steleVistaDist = Math.abs(sx + 7.2);
    const steleVNotch = steleVistaDist < 5.5
      ? 0.42 + 0.58 * Math.pow(steleVistaDist / 5.5, 1.35)
      : 1.0;
    const bridgeVistaDist = Math.abs(sx - 1.8);
    const bridgeVNotch = bridgeVistaDist < 6.0
      ? 0.54 + 0.46 * Math.pow(bridgeVistaDist / 6.0, 1.3)
      : 1.0;
    const eastGap = sx > 15.5 && sx < 26.5 ? 0.52 : 1.0;
    const openGap = Math.min(steleVNotch, bridgeVNotch, eastGap);
    const sc = (0.76 + rng() * 0.52) * openGap;
    const sz = -20.0 - rng() * 9.0;
    const yawSil = rng() * Math.PI * 2;
    const widthVar = 0.88 + ((i * 37) % 13) * 0.014;
    const leanTiltX = (((i * 19) % 11) - 5) * 0.008;
    const leanTiltZ = (((i * 23) % 11) - 5) * 0.008;
    const silGroundY = sampleForestGroundY(sx, sz);
    dummy.position.set(sx, silGroundY, sz);
    dummy.rotation.set(leanTiltX, yawSil, leanTiltZ);
    dummy.scale.set(sc * widthVar, sc, sc * widthVar);
    dummy.updateMatrix();
    silPines.setMatrixAt(i, dummy.matrix);
    silPineTrunks.setMatrixAt(i, dummy.matrix);
    // 随景深轻微向远山蓝雾过渡，强化林海前后纵深层次
    const depthFade = Math.max(0, Math.min(1, (-sz - 20.0) / 9.0));
    silCol.setRGB(
      0.86 - depthFade * 0.14,
      0.92 - depthFade * 0.08,
      1.00 - depthFade * 0.02
    );
    silPines.setColorAt(i, silCol);
  }
  silPines.instanceMatrix.needsUpdate = true;
  if (silPines.instanceColor) silPines.instanceColor.needsUpdate = true;
  silPineTrunks.instanceMatrix.needsUpdate = true;
  root.add(silPines, silPineTrunks);

  // 1.4 参天多树种北境密林（默认出生视域与主镜头 x∈[-8.5,+8.5] 均可见银皮黑纹白桦 + 红枫 + 冰紫 + 雪松错落呼应，严守 V 豁口净空、溪道与遗迹避让！）
  const swayTrees = [];
  const pineSpecs = [
    // 左翼与左后深林（x <= -17.4，避开 ruinPlacements[0](-19.0,-10.6) 并撤出月缘左上角）
    [-25.5, -6.8, 1.36, 'snowPine'], [-24.2, -11.6, 1.42, 'cedar'], [-22.6, -6.8, 1.18, 'birch'], [-19.8, -6.8, 1.22, 'snowPine'],
    [-17.4, -7.8, 1.18, 'mapleRed'], [-18.4, -14.6, 1.26, 'snowPine'],
    // 默认出生与主视野中景银白白桦 + 丹红枫 + 冰紫（严避溪道 x∈[-0.5,4.9]、V豁口轴心、界碑(-6.8,-4.2)、古根树与遗迹(8.4,-5.2)！）
    [-14.25, -7.15, 1.08, 'birch'], [-5.45, -9.85, 1.06, 'mapleRed'], [-4.25, -7.55, 1.12, 'birch'],
    [6.15, -8.35, 1.10, 'birchGold'], [7.55, -10.05, 1.04, 'iceViolet'],
    // 远景谷肩多树种轮廓（移出 x ∈ [-15.5, -9.5] 豁口正轴，绝不遮挡冷月与雪峰）
    [-16.4, -18.2, 0.82, 'snowPine'], [-7.4, -17.2, 0.86, 'birch'], [-3.6, -15.8, 0.90, 'cedar'], [3.6, -15.6, 0.92, 'snowPine'],
    // 界碑右后与东翼多树种林海门廊（严格避让 ruinPlacements[1](8.4,-5.2) 与 ancientSpecs[2](12.8,-6.2)）
    [-8.2, -12.8, 1.12, 'birch'],
    [7.4, -12.4, 1.28, 'snowPine'], [9.8, -9.6, 1.20, 'birch'], [11.8, -12.4, 1.38, 'cedar'],
    [14.8, -8.8, 1.16, 'birch'], [16.4, -6.4, 1.14, 'mapleRed'], [15.8, -11.2, 1.18, 'snowPine'],
    [19.0, -5.2, 1.08, 'birch'], [22.6, -5.4, 1.18, 'autumn'], [24.8, -10.4, 1.36, 'snowPine'],
    // 极远外缘压景高树
    [-24.8, 3.8, 1.14, 'snowPine'], [24.6, 3.8, 1.10, 'snowPine'],
  ];
  pineSpecs.forEach(([tx, tz, sc, style], idx) => {
    const t = H.createStylizedTree(tracker, { style: style || 'snowPine', scale: sc, seed: 31 + idx * 7 });
    const ty = sampleForestGroundY(tx, tz);
    t.group.position.set(tx, ty - 0.06, tz);
    root.add(t.group);
    swayTrees.push(t);
    if (Math.abs(tx) <= 15 && tz >= -11 && typeof H.createContactShadowDecal === 'function') {
      const sh = H.createContactShadowDecal(tracker, {
        w: 2.35 * sc,
        d: 2.05 * sc,
        opacity: 0.42,
        y: ty + 0.014,
        color: 0x0a1424,
        shape: 'oval',
      });
      sh.position.set(tx, ty + 0.014, tz);
      root.add(sh);
    }
  });
  if (typeof H.createGroundScatterCluster === 'function') {
    [
      { x: -14.25, z: -7.15,  type: 'leaves', color: 0xcab06a, count: 14, radius: 1.35, seed: 861 },
      { x: -4.25,  z: -7.55,  type: 'leaves', color: 0xcab06a, count: 14, radius: 1.35, seed: 862 },
      { x: -5.45,  z: -9.85,  type: 'leaves', color: 0xb84632, count: 16, radius: 1.40, seed: 863 },
      { x: 6.15,   z: -8.35,  type: 'leaves', color: 0xd8b860, count: 14, radius: 1.35, seed: 864 },
      { x: 7.55,   z: -10.05, type: 'petals', color: 0xc4b5fd, count: 12, radius: 1.30, seed: 865 },
      { x: -4.25,  z: -7.45,  type: 'pebbles', color: 0x627284, count: 6, radius: 0.85, seed: 866 },
      { x: 6.15,   z: -8.25,  type: 'pebbles', color: 0x627284, count: 6, radius: 0.85, seed: 867 },
    ].forEach((rs) => {
      const gy = sampleForestGroundY(rs.x, rs.z);
      const cl = H.createGroundScatterCluster(tracker, {
        type: rs.type,
        count: rs.count,
        radius: rs.radius,
        scale: 0.82,
        color: rs.color,
        seed: rs.seed,
        y: 0.018,
      });
      cl.position.set(rs.x, gy, rs.z);
      root.add(cl);
    });
  }

  // 4 棵巨型盘根苍老古树（一体板根张口 + 贴地半埋巨根 + 暖雪松树皮 + 3A 体积核心与松针叶壳）
  // ancientSpecs[0] 后移并西收至 (-10.95,-7.15, maxWorldX:-9.85) 彻底避让拓宽后退的界碑护拱及左侧挂旗；ancientSpecs[2] 东移至 (12.8,-6.2) 避让遗迹！
  const ancientSpecs = [
    { x: -10.95, z: -7.15, scale: 0.96, yaw: 0.36, hasClawMarks: true, maxWorldX: -9.85, seed: 1 },
    { x: -1.9, z: -5.65, scale: 1.06, yaw: -0.35, hasClawMarks: false, seed: 2 },
    { x: 12.8, z: -6.2, scale: 0.96, yaw: 0.75, hasClawMarks: false, seed: 3 },
    { x: -17.2, z: -5.55, scale: 1.0, yaw: -0.5, hasClawMarks: false, seed: 4 },
  ];
  const ancientTrees = ancientSpecs.map((sp) => {
    const at = buildAncientRootTree(THREE, tracker, H, worldTex, pbr, { ...sp, worldX: sp.x, worldZ: sp.z });
    at.group.position.set(sp.x, 0, sp.z);
    at.group.rotation.y = sp.yaw;
    root.add(at.group);
    return at;
  });

  // 1.45 吉卜力幽深密林古石遗迹群（P0-1: 将堵在 V 豁口正轴心 x=-12.5 的 ruinPlacements[0] 移至西林深处 (-19.0, -10.6)，彻底释放雪峰峡谷视野！）
  const ruinPlacements = [
    { x: -19.0, z: -10.6, rotY: 0.28, span: 3.1, leftHeight: 4.3, rightHeight: 3.7, brokenCrown: true, withSideWall: true, seed: 1 },
    { x: 8.4, z: -5.2, rotY: -0.32, span: 3.4, leftHeight: 4.7, rightHeight: 4.1, brokenCrown: true, withSideWall: false, seed: 2 },
    { x: 16.8, z: 0.35, rotY: Math.PI * 0.5, span: 4.6, leftHeight: 4.4, rightHeight: 4.2, brokenCrown: true, withSideWall: false, seed: 3 },
  ];
  ruinPlacements.forEach((rp) => {
    const ruin = buildGothicWoodlandRuins(THREE, tracker, H, pbr, rp);
    root.add(ruin.group);
    ruin.foliageClusters.forEach((fc) => foliageSwayers.push(fc));
  });

  // 1.5 核心地标①：寒霜爪痕界碑（x: -6.8, z: -4.2）精雕石刻浮雕 + 受光照薄霜层 + 水平石台贴合积雪
  const steleGroup = new THREE.Group();
  steleGroup.position.set(-6.8, 0, -4.2);
  const steleTex = createBoundarySteleTextures(THREE, tracker, H);
  const steleFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: steleTex.map,
    bumpMap: steleTex.bumpMap,
    bumpScale: 0.078,
    emissiveMap: steleTex.emissiveMap,
    emissive: new THREE.Color(0x88c4f4),
    emissiveIntensity: 0.24,
    roughness: 0.86,
    metalness: 0.04,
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

  // 精简碑顶紧凑哥特棱尖石饰（总顶高 <= 4.56m，与外拱尖顶/拱心石保持充足清晰净空，绝不顶撞！）
  const finialBase = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 0.24, 0.10, 0.22, 0.024), pbr.stoneMat);
  finialBase.position.set(0, 4.38, 0);
  const finialSpire = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.115, 0)), pbr.stonePaleMat);
  finialSpire.scale.set(0.85, 1.35, 0.78);
  finialSpire.position.set(0, 4.49, 0);

  // 攀附界碑台阶、左侧附柱与碑体正面的曲线苔藤（逐段内收紧贴实体表面，彻底消除 14cm 离碑浮空！）
  const steleVineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.14, 0.38, 0.62),
    new THREE.Vector3(-1.04, 0.64, 0.34),
    new THREE.Vector3(-0.98, 1.05, 0.16),
    new THREE.Vector3(-0.88, 1.62, 0.27),
    new THREE.Vector3(-0.78, 2.18, 0.295),
    new THREE.Vector3(-0.72, 2.74, 0.295),
  ]);
  const steleVine = new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, steleVineCurve, { tubularSegs: 20, radialSegs: 6, rStart: 0.036, rEnd: 0.013 }),
    pbr.vineMat
  );

  const steleFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.52, 2.95)), steleFaceMat);
  steleFace.position.set(0, 2.15, 0.30);

  // 平滑贴合竖直碑面的程序化寒霜薄层（夜色绝不发白，碑心仅留<=12%薄霜晶纹，宽缘柔化无矩形白框）
  const steleFrostMat = createSteleFrostCoatMat(THREE, tracker);
  const steleFrostOverlay = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.52, 2.95)), steleFrostMat);
  steleFrostOverlay.position.set(0, 2.15, 0.306);

  steleGroup.add(plinthA, plinthB, steleBody, steleFace, steleFrostOverlay, finialBase, finialSpire, steleVine);

  // 柔和夜色融雪材质（去刺眼高亮纯白）
  const steleSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2d6e8,
    roughness: 0.88,
    metalness: 0.01,
    transparent: true,
    opacity: 0.90,
  }));
  const steleSnowChunks = [];
  // 1) 贴合台阶 plinthA 前缘水平石台（plinthA 顶面 y = 0.36）
  const stepSnowA = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 2.24, 0.052, 0.24, 0.022), steleSnowMat);
  stepSnowA.position.set(0, 0.382, 0.62);
  steleGroup.add(stepSnowA);
  steleSnowChunks.push({ mesh: stepSnowA, baseY: 0.382, halfH: 0.026, baseScale: new THREE.Vector3(1, 1, 1) });

  // 2) 贴合台阶 plinthB 前缘水平石台（plinthB 顶面 y = 0.62）
  const stepSnowB = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, 1.76, 0.046, 0.20, 0.020), steleSnowMat);
  stepSnowB.position.set(0, 0.640, 0.46);
  steleGroup.add(stepSnowB);
  steleSnowChunks.push({ mesh: stepSnowB, baseY: 0.640, halfH: 0.023, baseScale: new THREE.Vector3(1, 1, 1) });

  // 3) 两侧附柱小方顶柔和薄雪覆层（fin 顶面 y = 3.52）
  [-0.92, 0.92].forEach((cx, fIdx) => {
    const finSnow = new THREE.Mesh(
      createOrganicBoulderGeo(THREE, tracker, { radius: 0.13, segW: 10, segH: 7, seed: 511 + fIdx * 9, flattenBottom: 0.65, roughAmp: 0.12 }),
      steleSnowMat
    );
    finSnow.scale.set(1.05, 0.26, 1.05);
    finSnow.position.set(cx, 3.532, 0.06);
    steleGroup.add(finSnow);
    steleSnowChunks.push({ mesh: finSnow, baseY: 3.532, halfH: 0.020, baseScale: new THREE.Vector3(1.05, 0.26, 1.05) });
  });

  // 4) 碑顶尖拱左右斜肩：几何体围绕拱肩中心 anchorY=3.96 构造（严禁对非原点几何做 scale.y 造成 1.55–1.89m 错位穿碑！）
  const shoulderAnchorY = 3.96;
  [-1, 1].forEach((side) => {
    const drapeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.85, 3.58 - shoulderAnchorY, 0.0),
      new THREE.Vector3(side * 0.68, 3.92 - shoulderAnchorY, 0.01),
      new THREE.Vector3(side * 0.41, 4.18 - shoulderAnchorY, 0.005),
      new THREE.Vector3(side * 0.17, 4.33 - shoulderAnchorY, 0.0),
    ]);
    const drapeGeo = createTaperedTubeGeo(THREE, tracker, drapeCurve, {
      tubularSegs: 12,
      radialSegs: 7,
      radiusFn: (t) => Math.max(0.014, Math.sin(t * Math.PI) * 0.052 + 0.015),
      capStart: true,
      capEnd: true,
    });
    // 仅沿碑厚 Z 方向展宽贴合顶肩，保持 Y 弧线 1:1 贴合石碑哥特尖拱外缘，融雪动画围绕 anchorY 原地消融不穿碑！
    drapeGeo.scale(1.0, 1.0, 3.2);
    const shoulderMelt = new THREE.Mesh(drapeGeo, steleSnowMat);
    shoulderMelt.position.set(0, shoulderAnchorY, 0);
    steleGroup.add(shoulderMelt);
    steleSnowChunks.push({ mesh: shoulderMelt, baseY: shoulderAnchorY, halfH: 0.04, baseScale: new THREE.Vector3(1.0, 1.0, 1.0) });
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

  // 1.6 核心地标②：沿途 5 座北欧/西幻哥特石雕锻铁引路灯柱（复用 lanternSpecs，接入地形高程稳固贴地）
  const stoneLanterns = [];
  lanternSpecs.forEach((ls) => {
    const sl = buildNordicWayfarerLantern(THREE, tracker, worldTex, pbr, ls);
    sl.group.position.set(ls.x, sampleForestGroundY(ls.x, ls.z), ls.z);
    root.add(sl.group);
    stoneLanterns.push(sl);
  });

  // 1.7 核心地标③：深林暗影 4 处潜伏魔兽狼眸 + 3D 暖红/琥珀热源剪影
  const lurkingBeasts = [
    buildLurkingBeastThermal(THREE, tracker, { x: -16.4, z: -12.2, yaw: -1.05, eyeColor: 0x38bdf8, scale: 1.06, phase: 0.4 }),
    buildLurkingBeastThermal(THREE, tracker, { x: -4.2, z: -10.8, yaw: -1.65, eyeColor: 0xfbbf24, scale: 1.16, phase: 2.1 }),
    buildLurkingBeastThermal(THREE, tracker, { x: 4.8, z: -9.4, yaw: -1.85, eyeColor: 0x38bdf8, scale: 1.02, phase: 3.7 }),
    buildLurkingBeastThermal(THREE, tracker, { x: 11.4, z: -8.2, yaw: -2.15, eyeColor: 0xf59e0b, scale: 1.12, phase: 5.0 }),
  ];
  lurkingBeasts.forEach((b) => {
    b.eyeMat.opacity = 0.0;
    b.eyeGroup.visible = false;
    root.add(b.group);
  });

  // 1.8 核心地标④：溪桥西岸松树巨根旁的「发光寒雾草」（严格采样 sampleForestGroundY 贴合河岸下坡，彻底根治 27.8cm 浮空！）
  const herbWorldX = -0.65;
  const herbWorldZ = -2.9;
  const herbBaseY = sampleForestGroundY(herbWorldX, herbWorldZ);
  const herbGroup = new THREE.Group();
  herbGroup.position.set(herbWorldX, herbBaseY, herbWorldZ);
  const herbCrystal = H.createCrystalCluster(tracker, { scale: 0.54, color: 0x7ec8ea, emissive: 0x0369a1 });
  const crystalLocalY = sampleForestGroundY(herbWorldX - 0.42, herbWorldZ - 0.25) - herbBaseY - 0.03;
  herbCrystal.group.position.set(-0.42, crystalLocalY, -0.25);
  herbGroup.add(herbCrystal.group);

  const stemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c6e8f,
    emissive: 0x0e6a94,
    emissiveIntensity: 0.36,
    roughness: 0.52,
  }));
  const herbPetalTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0.0, '#366894');
    g.addColorStop(0.50, '#6bb8df');
    g.addColorStop(0.85, '#a8dff8');
    g.addColorStop(1.0, '#cfeefe');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 128);
    ctx.strokeStyle = 'rgba(30, 64, 96, 0.28)';
    ctx.lineWidth = 1.5;
    for (let x = 8; x < 64; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
    const t = tracker.tex(new THREE.CanvasTexture(cv));
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const bloomMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: herbPetalTex,
    color: 0xc2e6fa,
    emissive: 0x38a5e0,
    emissiveIntensity: 0.72,
    roughness: 0.38,
    transparent: true,
    opacity: 0.88,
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
    const sx = Math.cos(ang) * r;
    const sz = Math.sin(ang) * r;
    const stalkLocalY = sampleForestGroundY(herbWorldX + sx, herbWorldZ + sz) - herbBaseY - 0.025;
    const stalk = new THREE.Group();
    stalk.position.set(sx, stalkLocalY, sz);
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
    const trackGroundY = sampleForestGroundY(tx, tz);
    decal.position.set(tx, trackGroundY + 0.04, tz);
    root.add(decal);
    wolfTrackMats.push(tMat);
    trackCurvePts.push(new THREE.Vector3(tx, trackGroundY + 0.28 + Math.sin(idx * 0.6) * 0.08, tz));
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

  // 1.10 4 个出口传送门 + 统一雕塑感多向木质指路牌（零悬空传送菱形、零裸露霓虹触发圈）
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

  // 压隐传送门与交互点的生硬浮空八面体菱形和裸露地板圆环，改为「近距离浮现 + 纤细寒霜微尘」
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const proximityMarkerEntries = [];
  const registerRefinedMarker = (mk, mx, mz, colorHex, revealDist = 2.6, moteCount = 6) => {
    let ringUniform = null;
    if (mk && mk.group && Array.isArray(mk.group.children)) {
      for (let i = 0; i < mk.group.children.length; i++) {
        const ch = mk.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          // 彻底隐藏悬空多边形钻石占位
          ch.visible = false;
        } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringUniform = ch.material.uniforms.uOpacity;
          ringUniform.value = 0.0;
        }
      }
    }
    // 柔美寒霜微尘精灵簇（仅作自然奇幻视觉牵引，零调试圈观感）
    const motes = [];
    if (glowDiscTex) {
      const mMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: colorHex,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      for (let k = 0; k < moteCount; k++) {
        const sp = new THREE.Sprite(mMat);
        const a = (k / moteCount) * Math.PI * 2 + mx * 0.3;
        const rad = 0.22 + (k % 3) * 0.16;
        const sc = 0.11 + (k % 3) * 0.04;
        sp.scale.set(sc, sc, 1);
        sp.position.set(mx + Math.cos(a) * rad, 0.28 + (k / moteCount) * 0.72, mz + Math.sin(a) * rad);
        root.add(sp);
        motes.push({ sprite: sp, baseX: mx, baseZ: mz, ang: a, rad, phase: k * 1.13 + mx * 0.2, speed: 0.45 + (k % 3) * 0.18 });
      }
    }
    proximityMarkerEntries.push({ mk, x: mx, z: mz, ringUniform, revealDist, motes });
  };
  for (let i = 0; i < portalMarkers.length; i++) {
    const pm = portalMarkers[i];
    const p = portals[i];
    const col = p && p.to === 'glow_sheep_hill' ? 0x6ee7b7 : (p && p.to === 'jikan' ? 0x93c5fd : 0xf6c77a);
    registerRefinedMarker(pm, pm.group.position.x, pm.group.position.z, col, 3.2, 5);
  }

  // P0-6 & P2: 雕塑感三向雕刻木箭路标（29px 提亮清晰副标 + 锁链吊挂 fog:false 浓郁暖琥珀金提灯）
  const westSignpost = buildSculpturalTrailSignpost(THREE, tracker, worldTex, pbr, {
    x: -18.8,
    z: -0.35,
    rotY: 0.22,
    lampColor: 0xff9a2e,
    lampSide: 1,
    arrows: [
      { y: 2.52, dir: -1, yaw: 0.22, len: 1.54, h: 0.44, title: '← 澄岚水街', sub: '南归林道', accentHex: '#ffe09e' },
      { y: 2.02, dir: -1, yaw: 0.02, len: 1.50, h: 0.44, title: '← 霁馆后院', sub: '雪梅小径', accentHex: '#c2ebff' },
      { y: 1.52, dir: -1, yaw: -0.22, len: 1.56, h: 0.44, title: '← 冒险者公会', sub: '悬赏归途', accentHex: '#fae4a4' },
    ],
  });
  root.add(westSignpost.group);

  // 公会猎人林道口暖琥珀铸铁街灯（P1 收口：灯玻璃/灯芯下调 ~18% 严格 <= 1.02 防中轴过曝，金属杆件显式 emissiveIntensity = 0）
  const guildLamp = H.createWroughtIronLamp(tracker, { height: 3.6, doubleHead: false, color: 0xff9a2e, withLight: true });
  guildLamp.group.name = 'northforest_guild_lamp';
  guildLamp.group.position.set(-16.6, -0.02, -3.1);
  const guildLampGlassMats = [];
  const guildLampHaloMats = [];
  let guildLampPoolMat = null;
  guildLamp.group.traverse((obj) => {
    if (!obj || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (let mi = 0; mi < mats.length; mi++) {
      const m = mats[mi];
      if (!m) continue;
      if (obj.isSprite && m.isSpriteMaterial) {
        m.fog = false;
        m.color.setHex(0xff9a2e);
        m.opacity = 0.48;
        m.needsUpdate = true;
        obj.scale.set(1.50, 1.50, 1);
        guildLampHaloMats.push(m);
      } else if (m.isMeshBasicMaterial && !m.transparent && !m.alphaMap) {
        m.fog = false;
        m.color.setHex(0xf2b852);
        m.toneMapped = true;
        m.needsUpdate = true;
      } else if (m.transparent && m.emissive && m.emissive.getHex() !== 0) {
        m.fog = false;
        m.color.setHex(0xf4a83a);
        m.emissive.setHex(0xff9a2e);
        m.emissiveIntensity = 0.96;
        m.opacity = 0.86;
        m.needsUpdate = true;
        guildLampGlassMats.push(m);
      } else if (!m.transparent && m.emissive && m.emissive.getHex() === 0) {
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
        m.fog = true;
        m.needsUpdate = true;
      }
    }
  });
  if (glowDiscTex) {
    guildLampPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xff9a2e,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }));
    const glPoolGeo = tracker.geo(new THREE.CircleGeometry(1.75, 20));
    glPoolGeo.rotateX(-Math.PI * 0.5);
    const glPool = new THREE.Mesh(glPoolGeo, guildLampPoolMat);
    glPool.position.set(0, 0.036, 0);
    guildLamp.group.add(glPool);
  }
  root.add(guildLamp.group);

  // P0-3 + SCALE: 霁馆雪梅小径虬曲高挑寒冬雪梅（升格至 ~4.7m 自然高树尺度，多级分枝舒展，移至 (-22.2, -4.4) 脱离路牌轮廓 + 素雅冷霜浅梅色）
  const plumGroup = new THREE.Group();
  plumGroup.position.set(-22.2, sampleForestGroundY(-22.2, -4.4) - 0.04, -4.4);
  const plumTrunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.28, 1.45, 0.10),
    new THREE.Vector3(0.68, 2.95, -0.06),
    new THREE.Vector3(1.22, 3.88, 0.14),
    new THREE.Vector3(1.62, 4.35, 0.24),
  ]);
  plumGroup.add(new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, plumTrunkCurve, { tubularSegs: 18, radialSegs: 8, rStart: 0.24, rEnd: 0.052, baseFlare: 0.11, fluteAmp: 0.08, fluteFreq: 5, capEnd: true }),
    pbr.barkMat
  ));
  const plumSubCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, 2.05, 0.04),
    new THREE.Vector3(-0.28, 2.95, 0.26),
    new THREE.Vector3(-0.92, 3.68, 0.16),
    new THREE.Vector3(-1.26, 3.98, 0.06),
  ]);
  plumGroup.add(new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, plumSubCurve, { tubularSegs: 12, radialSegs: 6, rStart: 0.125, rEnd: 0.032, capEnd: true }),
    pbr.barkMat
  ));
  const plumSideCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.76, 3.05, -0.04),
    new THREE.Vector3(0.32, 3.72, -0.42),
    new THREE.Vector3(-0.08, 4.24, -0.58),
  ]);
  plumGroup.add(new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, plumSideCurve, { tubularSegs: 10, radialSegs: 6, rStart: 0.092, rEnd: 0.026, capEnd: true }),
    pbr.barkMat
  ));
  if (H && typeof H.createLayeredFoliageCluster === 'function') {
    const plumCanopy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.95,
      height: 1.85,
      depth: 2.15,
      layers: 7,
      color: 0xc2d2e0,
      swayAmp: 0.040,
      seed: 317,
      withShadow: false,
    });
    plumCanopy.position.set(0.42, 3.72, 0.06);
    plumGroup.add(plumCanopy);
    foliageSwayers.push(plumCanopy);

    const plumBlush = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'birch',
      width: 2.18,
      height: 1.42,
      depth: 1.65,
      layers: 5,
      color: 0xd0d6de,
      swayAmp: 0.038,
      seed: 319,
      withShadow: false,
    });
    plumBlush.position.set(1.18, 3.98, 0.18);
    plumGroup.add(plumBlush);
    foliageSwayers.push(plumBlush);

    const plumLeftCrown = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'birch',
      width: 1.92,
      height: 1.24,
      depth: 1.48,
      layers: 4,
      color: 0xc9d6e4,
      swayAmp: 0.038,
      seed: 323,
      withShadow: false,
    });
    plumLeftCrown.position.set(-0.92, 3.62, 0.14);
    plumGroup.add(plumLeftCrown);
    foliageSwayers.push(plumLeftCrown);
  }
  root.add(plumGroup);

  // 右侧秘境林隙门廊（通往萤尾羊山丘：青绿星辉雾幕 + 雕塑感单向木箭路标）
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

  const eastSignpost = buildSculpturalTrailSignpost(THREE, tracker, worldTex, pbr, {
    x: 17.9,
    z: -2.55,
    rotY: -0.32,
    lampColor: 0x6ee7b7,
    lampSide: -1,
    arrows: [
      { y: 2.15, dir: 1, yaw: 0.0, len: 1.54, h: 0.46, title: '萤尾羊山丘 →', sub: '翠绿萤光林隙', accentHex: '#86efac' },
    ],
  });
  root.add(eastSignpost.group);
  const exitLampMats = [westSignpost.lampMat, eastSignpost.lampMat];
  const exitLanternPivots = [westSignpost.lanternPivot, eastSignpost.lanternPivot];

  // ==========================================================================
  // Pass 2 · 再精细化（Artisan Props, Instanced Flora & Storytelling Micro-Details）
  // ==========================================================================

  // 2.1 高精林地植物与地表细节（P0-4 高精透明镂空手绘覆霜冰蕨，严格限制 z <= 3.2 & scale <= 1.12）
  const fernTex = createFrostedFernFrondTex(THREE, tracker);
  const fernGeo = createArchedFernClusterGeo(THREE, tracker);
  const fernMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: fernTex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.35,
    roughness: 0.82,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const fernInst = new THREE.InstancedMesh(fernGeo, fernMat, 84);
  const colTmp = new THREE.Color();
  const fernPalette = [0xa8ccc2, 0xbed8d4, 0x8fb8b0, 0xc8e0e6, 0x9ec4b8];
  let placed = 0;
  for (let i = 0; i < 240 && placed < 84; i++) {
    const fx = -22 + rng() * 44;
    // 严格近镜排除：所有蕨丛全部限制在 z ∈ [-11.4, 3.2]（绝对禁止 z > 3.4 贴屏幕底边放大）
    const fz = -11.4 + rng() * 14.6;
    if (fz > 3.2) continue;
    if (Math.abs(fz - 0.25) < 2.05 && fx > -19 && fx < 19) continue; // 留出主路与主角视域
    if (Math.abs(fx - 2.2) < 3.4) continue; // 避开河心
    if (Math.hypot(fx + 6.8, fz + 4.2) < 2.2) continue; // 避开界碑正面
    const nearLimit = fz > 1.8 ? 0.84 : 1.10;
    const sc = Math.min(nearLimit, 0.56 + rng() * 0.52);
    const fernGroundY = sampleForestGroundY(fx, fz);
    dummy.position.set(fx, fernGroundY - 0.02, fz);
    dummy.rotation.set((rng() - 0.5) * 0.14, rng() * Math.PI * 2, (rng() - 0.5) * 0.14);
    dummy.scale.set(sc, sc * 0.92, sc);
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
  // (b) 原重复刷出的塑料图钉蘑菇 shroomInst 已移除（由 props.js 单一权威高精魔光菌簇群渲染，杜绝双份重叠）

  // (c) 风化青岩 PBR + 顶面法线薄雪溪石与林岩（溪岸石块独立挂载 H.applyWetShoreShader 湿润水线着色，并同步溪石障碍给水波交互！）
  const rockDiffuseTex = createWeatheredForestRockTex(THREE, tracker);
  const rockGeo = createOrganicBoulderGeo(THREE, tracker, {
    radius: 0.44,
    segW: 16,
    segH: 12,
    seed: 77,
    flattenBottom: 0.38,
    roughAmp: 0.16,
    withSnowVertexColor: true,
  });
  const rockMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: rockDiffuseTex,
    normalMap: cobblePbr?.normalMap || plasterPbr?.normalMap || null,
    normalScale: new THREE.Vector2(0.52, 0.52),
    bumpMap: cobblePbr?.bumpMap || null,
    bumpScale: 0.032,
    roughnessMap: cobblePbr?.roughnessMap || plasterPbr?.roughnessMap || null,
    roughness: 0.90,
    metalness: 0.03,
    vertexColors: true,
  }));
  const bankRockMat = tracker.mat(rockMat.clone());
  if (typeof H.applyWetShoreShader === 'function') {
    H.applyWetShoreShader(bankRockMat, {
      waterY: creekWaterY,
      below: 0.30,
      above: 0.46,
      darken: 0.45,
      wetRoughness: 0.16,
      mossColor: 0x22463f,
      mossStrength: 0.28,
      noiseAmp: 0.08,
      noiseFreq: 0.78,
      cacheTag: 'nf_creek_bank_rock',
    });
  }
  const bankRockInst = new THREE.InstancedMesh(rockGeo, bankRockMat, 30 + creekEmergentStoneSpecs.length);
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, 26);
  let bPlaced = 0;
  let rPlaced = 0;
  const bankStoneObstacleCandidates = [];

  // 先布设 3 块露出寒溪水面的湿润溪石（与 baseCreekObstacles 坐标一一严格对齐）
  for (let i = 0; i < creekEmergentStoneSpecs.length; i++) {
    const st = creekEmergentStoneSpecs[i];
    dummy.position.set(st.x, st.y, st.z);
    dummy.rotation.set(0.06 * (i - 1), st.ry, -0.05 * (i - 1));
    dummy.scale.set(st.sx, st.sy, st.sz);
    dummy.updateMatrix();
    bankRockInst.setMatrixAt(bPlaced, dummy.matrix);
    colTmp.setHex(i % 2 === 0 ? 0x9ab0c2 : 0xaec2d2);
    bankRockInst.setColorAt(bPlaced, colTmp);
    bPlaced++;
  }

  for (let i = 0; i < 120 && (bPlaced < 30 + creekEmergentStoneSpecs.length || rPlaced < 26); i++) {
    const alongBank = bPlaced < 30 + creekEmergentStoneSpecs.length;
    const rx = alongBank
      ? (bPlaced % 2 === 0 ? -1.4 : 5.7) + (rng() - 0.5) * 1.5
      : -21 + rng() * 42;
    const rz = alongBank
      ? -12.5 + rng() * 14.5
      : -3.5 - rng() * 7.8; // 清空 z > 2.6 中央前景孤立煤块石
    if (rz > 2.4) continue;
    // 清空主角正脑后负空间走廊（留出洁净人物剪影）
    if (rx >= -13.6 && rx <= -10.8 && rz >= -5.6 && rz <= -1.6) continue;
    const sx = 0.55 + rng() * 1.35;
    const sy = 0.35 + rng() * 0.68;
    const sz = 0.55 + rng() * 1.22;
    const rockGroundY = sampleForestGroundY(rx, rz);
    const ry = rockGroundY + sy * 0.14 - (alongBank ? 0.06 : 0.02);
    dummy.position.set(rx, ry, rz);
    dummy.rotation.set((rng() - 0.5) * 0.18, rng() * Math.PI * 2, (rng() - 0.5) * 0.18);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    colTmp.setHex(rng() > 0.42 ? 0x9ab0c2 : 0xb2c5d4);
    if (alongBank) {
      bankRockInst.setMatrixAt(bPlaced, dummy.matrix);
      bankRockInst.setColorAt(bPlaced, colTmp);
      if (rx > -2.35 && rx < 6.75 && rz > -13.5 && rz < 4.5) {
        bankStoneObstacleCandidates.push({
          x: rx,
          z: rz,
          r: Math.max(0.28, Math.min(0.68, 0.44 * Math.max(sx, sz) * 0.78)),
          kind: 0,
          distScore: Math.abs(rz + 1.8) + Math.abs(rx - 2.2) * 0.35,
        });
      }
      if (rz > -6.5 && sx > 0.95 && bPlaced % 2 === 0) {
        const rSh = H.createContactShadowDecal(tracker, {
          width: sx * 1.15,
          depth: sz * 1.15,
          opacity: 0.36,
          y: rockGroundY + 0.014,
          color: 0x0a1422,
        });
        rSh.position.set(rx, rockGroundY + 0.014, rz);
        root.add(rSh);
      }
      bPlaced++;
    } else if (rPlaced < 26) {
      rockInst.setMatrixAt(rPlaced, dummy.matrix);
      rockInst.setColorAt(rPlaced, colTmp);
      if (rz > -6.5 && sx > 0.95 && rPlaced % 2 === 0) {
        const rSh = H.createContactShadowDecal(tracker, {
          width: sx * 1.15,
          depth: sz * 1.15,
          opacity: 0.36,
          y: rockGroundY + 0.014,
          color: 0x0a1422,
        });
        rSh.position.set(rx, rockGroundY + 0.014, rz);
        root.add(rSh);
      }
      rPlaced++;
    }
  }
  bankRockInst.count = bPlaced;
  bankRockInst.instanceMatrix.needsUpdate = true;
  if (bankRockInst.instanceColor) bankRockInst.instanceColor.needsUpdate = true;
  rockInst.count = rPlaced;
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  root.add(bankRockInst, rockInst);

  // 将树根桥墩 + 露出溪石 + 紧邻溪水的实景河岸石块同步至 3A 水面障碍物数组（最多 16 处接触泡沫与同心波纹）
  if (water && typeof water.setObstacles === 'function' && bankStoneObstacleCandidates.length > 0) {
    bankStoneObstacleCandidates.sort((a, b) => a.distScore - b.distScore);
    const mergedObstacles = baseCreekObstacles.concat(
      bankStoneObstacleCandidates.slice(0, Math.max(0, 16 - baseCreekObstacles.length)).map(({ x, z, r, kind }) => ({ x, z, r, kind }))
    );
    water.setObstacles(mergedObstacles);
  }

  // (d) 保留风化木桩（P2: 严格清空主角正脑后 x ∈ [-13.6, -10.8], z ∈ [-5.6, -1.6] 锯平灰树桩，留洁净负空间！）
  const stumpGeo = createFlutedStumpGeo(THREE, tracker);
  const stumpTopGeo = createStumpTopCapGeo(THREE, tracker);
  const stumpBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: barkMapTex ? 0x826c5a : 0x524034,
    map: barkMapTex || null,
    normalMap: barkNormTex || walnutPbr?.normalMap || null,
    roughnessMap: barkRoughTex || walnutPbr?.roughnessMap || null,
    roughness: 0.91,
    metalness: 0.02,
  }));
  const stumpTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createStumpCrossSectionTex(THREE, tracker),
    color: 0xe2eaf2,
    roughness: 0.86,
    metalness: 0.02,
  }));
  const stumpMax = 28;
  const stumpInst = new THREE.InstancedMesh(stumpGeo, stumpBarkMat, stumpMax);
  const stumpTopInst = new THREE.InstancedMesh(stumpTopGeo, stumpTopMat, stumpMax);
  let sPlaced = 0;
  for (let i = 0; i < 100 && sPlaced < stumpMax; i++) {
    const sx = -22 + rng() * 44;
    const sz = -3.6 - rng() * 8.8;
    if (Math.abs(sx - 2.2) < 4.2) continue;
    if (Math.hypot(sx + 6.8, sz + 4.2) < 2.8) continue;
    // P2: 清空主角正脑后（涵盖 x ∈ [-12.3, -11.3], z ∈ [-3.6, -1.9] 及外延缓冲）树桩留洁净负空间
    if (sx >= -13.6 && sx <= -10.8 && sz >= -5.6 && sz <= -1.6) continue;
    const stumpGroundY = sampleForestGroundY(sx, sz);
    dummy.position.set(sx, stumpGroundY - 0.03, sz);
    dummy.rotation.set((rng() - 0.5) * 0.10, rng() * Math.PI * 2, (rng() - 0.5) * 0.10);
    const sc = 0.65 + rng() * 0.92;
    dummy.scale.set(sc, sc * (0.72 + rng() * 0.58), sc);
    dummy.updateMatrix();
    stumpInst.setMatrixAt(sPlaced, dummy.matrix);
    stumpTopInst.setMatrixAt(sPlaced, dummy.matrix);
    if (sz > -7.2) {
      const sSh = H.createContactShadowDecal(tracker, {
        width: sc * 1.15,
        depth: sc * 1.15,
        opacity: 0.38,
        y: stumpGroundY + 0.014,
        color: 0x0a1422,
      });
      sSh.position.set(sx, stumpGroundY + 0.014, sz);
      root.add(sSh);
    }
    sPlaced++;
  }
  stumpInst.count = sPlaced;
  stumpInst.instanceMatrix.needsUpdate = true;
  stumpTopInst.count = sPlaced;
  stumpTopInst.instanceMatrix.needsUpdate = true;
  root.add(stumpInst, stumpTopInst);

  // 2.2 溪岸倒伏长苔古树干（曲线渐变主干 + 树皮 PBR + 裸露树根 + 苔藓垫 + 荧光木耳，避让 ancientSpecs[1] 与 ruinPlacements[1] 零穿插！）
  const fallenTrunkA = buildMossyFallenTrunk(THREE, tracker, H, pbr, {
    x: 0.35,
    z: -8.4,
    rotY: 0.34,
    length: 5.0,
    baseRadius: 0.54,
    seed: 1,
  });
  fallenTrunkA.group.position.y = sampleForestGroundY(0.35, -8.4) - 0.12;
  root.add(fallenTrunkA.group);
  if (fallenTrunkA.foliage) foliageSwayers.push(fallenTrunkA.foliage);

  const fallenTrunkB = buildMossyFallenTrunk(THREE, tracker, H, pbr, {
    x: 5.6,
    z: -8.8,
    rotY: -0.45,
    length: 4.0,
    baseRadius: 0.44,
    seed: 2,
  });
  fallenTrunkB.group.position.y = sampleForestGroundY(5.6, -8.8) - 0.04;
  root.add(fallenTrunkB.group);
  if (fallenTrunkB.foliage) foliageSwayers.push(fallenTrunkB.foliage);

  // 2.3 P1-1: 荒野浅灰哑光花岗岩干垒侦察石冢（去黑油湿亮高光 + 顶面薄雪 + 嵌缝微雕符文青石，彻底删除 3 根纯白牙签锥！）
  const scoutCairn = new THREE.Group();
  scoutCairn.position.set(-10.8, 0, -2.35);

  const cairnStoneMats = [
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb8c8d8,
      map: rockDiffuseTex,
      normalMap: cobblePbr?.normalMap || plasterPbr?.normalMap || null,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.96,
      metalness: 0.01,
      vertexColors: true,
    })),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xa6b7c8,
      map: rockDiffuseTex,
      normalMap: cobblePbr?.normalMap || plasterPbr?.normalMap || null,
      normalScale: new THREE.Vector2(0.48, 0.48),
      roughness: 0.96,
      metalness: 0.01,
      vertexColors: true,
    })),
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x9ab0b8,
      map: rockDiffuseTex,
      normalMap: cobblePbr?.normalMap || plasterPbr?.normalMap || null,
      normalScale: new THREE.Vector2(0.48, 0.48),
      roughness: 0.97,
      metalness: 0.01,
      vertexColors: true,
    })),
  ];

  // 14 块厚实浅灰哑光花岗岩自然干垒（增厚 sy 告别黑油薄煎饼）
  const cairnFlatStones = [
    { x: -0.34, y: 0.13, z: 0.24, r: 0.31, sx: 1.32, sy: 0.58, sz: 1.12, rx: 0.05, ry: 0.35, rz: -0.06, m: 0, s: 811 },
    { x: 0.28, y: 0.13, z: 0.28, r: 0.30, sx: 1.28, sy: 0.56, sz: 1.16, rx: -0.04, ry: 1.25, rz: 0.05, m: 1, s: 817 },
    { x: 0.44, y: 0.12, z: -0.16, r: 0.29, sx: 1.24, sy: 0.55, sz: 1.08, rx: 0.03, ry: 2.15, rz: 0.07, m: 2, s: 823 },
    { x: 0.06, y: 0.14, z: -0.38, r: 0.32, sx: 1.36, sy: 0.60, sz: 1.05, rx: -0.06, ry: 2.95, rz: -0.04, m: 0, s: 829 },
    { x: -0.40, y: 0.13, z: -0.22, r: 0.30, sx: 1.26, sy: 0.58, sz: 1.12, rx: 0.04, ry: 3.85, rz: -0.05, m: 1, s: 839 },
    { x: -0.02, y: 0.17, z: 0.02, r: 0.36, sx: 1.32, sy: 0.62, sz: 1.26, rx: 0.02, ry: 0.80, rz: 0.02, m: 2, s: 853 },
    { x: -0.20, y: 0.38, z: 0.16, r: 0.27, sx: 1.32, sy: 0.55, sz: 1.14, rx: 0.04, ry: 0.65, rz: -0.05, m: 1, s: 859 },
    { x: 0.22, y: 0.39, z: 0.12, r: 0.26, sx: 1.28, sy: 0.54, sz: 1.10, rx: -0.03, ry: 1.85, rz: 0.04, m: 0, s: 863 },
    { x: 0.10, y: 0.40, z: -0.20, r: 0.27, sx: 1.30, sy: 0.55, sz: 1.08, rx: -0.05, ry: 2.75, rz: -0.03, m: 2, s: 877 },
    { x: -0.22, y: 0.39, z: -0.14, r: 0.26, sx: 1.24, sy: 0.54, sz: 1.08, rx: 0.05, ry: 4.15, rz: 0.04, m: 0, s: 881 },
    { x: -0.11, y: 0.63, z: 0.09, r: 0.24, sx: 1.28, sy: 0.52, sz: 1.12, rx: 0.03, ry: 0.42, rz: -0.04, m: 0, s: 887 },
    { x: 0.14, y: 0.64, z: 0.04, r: 0.23, sx: 1.24, sy: 0.50, sz: 1.08, rx: -0.04, ry: 2.05, rz: 0.05, m: 2, s: 907 },
    { x: -0.01, y: 0.66, z: -0.12, r: 0.23, sx: 1.26, sy: 0.52, sz: 1.06, rx: -0.03, ry: 3.45, rz: -0.03, m: 1, s: 911 },
    { x: 0.01, y: 0.88, z: 0.01, r: 0.22, sx: 1.32, sy: 0.48, sz: 1.18, rx: 0.02, ry: 0.92, rz: -0.03, m: 0, s: 919 },
  ];
  cairnFlatStones.forEach((st) => {
    const stone = new THREE.Mesh(
      createOrganicBoulderGeo(THREE, tracker, {
        radius: st.r,
        segW: 14,
        segH: 10,
        seed: st.s,
        flattenBottom: 0.56,
        roughAmp: 0.19,
        withSnowVertexColor: true,
      }),
      cairnStoneMats[st.m]
    );
    stone.position.set(st.x, st.y, st.z);
    stone.scale.set(st.sx, st.sy, st.sz);
    stone.rotation.set(st.rx, st.ry, st.rz);
    stone.castShadow = true;
    stone.receiveShadow = true;
    scoutCairn.add(stone);
  });

  // 顶面与肩台自然薄雪覆层（哑光柔雪）
  const cairnSnowCapA = new THREE.Mesh(
    createOrganicBoulderGeo(THREE, tracker, { radius: 0.22, segW: 12, segH: 8, seed: 941, flattenBottom: 0.68, roughAmp: 0.10 }),
    pbr.fittedSnowMat
  );
  cairnSnowCapA.scale.set(1.22, 0.22, 1.08);
  cairnSnowCapA.position.set(0.01, 0.96, 0.02);
  const cairnSnowCapB = new THREE.Mesh(
    createOrganicBoulderGeo(THREE, tracker, { radius: 0.18, segW: 10, segH: 7, seed: 947, flattenBottom: 0.68, roughAmp: 0.10 }),
    pbr.fittedSnowMat
  );
  cairnSnowCapB.scale.set(1.25, 0.20, 0.95);
  cairnSnowCapB.position.set(-0.22, 0.50, 0.18);
  scoutCairn.add(cairnSnowCapA, cairnSnowCapB);

  // 石缝间自然嵌生的柔软寒苔垫
  const cairnMossA = new THREE.Mesh(
    createOrganicBoulderGeo(THREE, tracker, { radius: 0.16, segW: 10, segH: 7, seed: 842, flattenBottom: 0.55 }),
    pbr.mossMat
  );
  cairnMossA.position.set(0.32, 0.30, 0.26);
  cairnMossA.scale.set(1.25, 0.34, 0.88);
  const cairnMossB = new THREE.Mesh(
    createOrganicBoulderGeo(THREE, tracker, { radius: 0.14, segW: 10, segH: 7, seed: 849, flattenBottom: 0.55 }),
    pbr.mossMat
  );
  cairnMossB.position.set(-0.28, 0.46, 0.18);
  cairnMossB.scale.set(1.12, 0.32, 0.82);
  scoutCairn.add(cairnMossA, cairnMossB);

  // P1-1: 彻底删除 3 根廉价纯白牙签 ConeGeometry，改为嵌入石缝的微雕符文青石块（保留雷达脉冲响应脉动）
  const cairnRuneTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#4e6274';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#92d8f8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, 22); ctx.lineTo(94, 64); ctx.lineTo(64, 106); ctx.lineTo(34, 64); ctx.closePath();
    ctx.moveTo(64, 34); ctx.lineTo(64, 94);
    ctx.moveTo(46, 64); ctx.lineTo(82, 64);
    ctx.stroke();
    const t = tracker.tex(new THREE.CanvasTexture(cv));
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const runeRingMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cairnRuneTex,
    color: 0x8ea8be,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.32,
    roughness: 0.90,
    metalness: 0.04,
  }));
  const runeStoneSpecs = [
    { x: 0.15, y: 0.48, z: 0.25, w: 0.15, h: 0.19, d: 0.08, rx: 0.18, ry: 0.32, rz: -0.14 },
    { x: -0.13, y: 0.70, z: 0.18, w: 0.13, h: 0.16, d: 0.07, rx: 0.12, ry: -0.26, rz: 0.16 },
    { x: 0.03, y: 0.26, z: 0.34, w: 0.16, h: 0.14, d: 0.08, rx: -0.14, ry: 0.08, rz: -0.06 },
  ];
  runeStoneSpecs.forEach((rs) => {
    const tablet = new THREE.Mesh(createChamferedBlockGeo(THREE, tracker, rs.w, rs.h, rs.d, 0.018), runeRingMat);
    tablet.position.set(rs.x, rs.y, rs.z);
    tablet.rotation.set(rs.rx, rs.ry, rs.rz);
    tablet.castShadow = true;
    tablet.receiveShadow = true;
    scoutCairn.add(tablet);
  });

  // 石冢落地柔和接触阴影
  const cairnShadow = H.createContactShadowDecal(tracker, {
    width: 1.92,
    depth: 1.76,
    opacity: 0.44,
    y: 0.013,
    shape: 'oval',
    color: 0x091322,
  });
  scoutCairn.add(cairnShadow);

  // 斜插虬曲枯松侦察木杆 + 绑皮绳 + 提亮酒红猎人燕尾旗（整体左移 0.24m 远离叠石堆左侧底缘，彻底零紧擦！）
  const scoutPoleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.86, 0.0, -0.22),
    new THREE.Vector3(-0.80, 1.15, -0.18),
    new THREE.Vector3(-0.66, 2.34, -0.20),
  ]);
  const scoutPole = new THREE.Mesh(
    createTaperedTubeGeo(THREE, tracker, scoutPoleCurve, { tubularSegs: 12, radialSegs: 6, rStart: 0.050, rEnd: 0.024, capEnd: true }),
    pbr.barkMat
  );
  scoutPole.castShadow = true;
  scoutCairn.add(scoutPole);

  const tieMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3e2a1d, roughness: 0.88 }));
  [2.16, 1.90].forEach((ty) => {
    const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.009, 5, 10)), tieMat);
    tie.rotation.x = Math.PI * 0.5;
    tie.position.set(-0.68 - (2.16 - ty) * 0.10, ty, -0.20);
    scoutCairn.add(tie);
  });

  // P1-1: 侦察石冢巡林战旗升级接入 GPT 二次元动漫长旗（banner_chenglan_town，横向展开保留刚修好的旗杆坐标与迎风波浪！）
  const scoutArtTex = worldTex && typeof worldTex.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('banner_chenglan_town')
    : null;
  if (scoutArtTex) {
    scoutArtTex.wrapS = THREE.ClampToEdgeWrapping;
    scoutArtTex.wrapT = THREE.ClampToEdgeWrapping;
    scoutArtTex.repeat.set(1, 1);
    scoutArtTex.offset.set(0, 0);
    scoutArtTex.anisotropy = Math.max(scoutArtTex.anisotropy || 1, 8);
  }
  const pennantTex = scoutArtTex || (() => {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, '#164296');
    g.addColorStop(0.55, '#2563eb');
    g.addColorStop(1, '#123370');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = 'rgba(240, 212, 138, 0.88)';
    ctx.lineWidth = 4.5;
    ctx.strokeRect(10, 14, 212, 100);
    const t = tracker.tex(new THREE.CanvasTexture(cv));
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const penW = 0.78;
  const penH = 0.36;
  const penGeo = tracker.geo(new THREE.PlaneGeometry(penW, penH, 14, 6));
  const penPos = penGeo.attributes.position;
  const penUv = penGeo.attributes.uv;
  const penRest = new Float32Array(penPos.array.length);
  for (let i = 0; i < penPos.count; i++) {
    const rawX = penPos.getX(i);
    const rawY = penPos.getY(i);
    const u = (rawX / penW) + 0.5;
    const vNorm = rawY / (penH * 0.5);
    let x = u * penW;
    const taper = 1.0 - u * 0.16;
    const droop = -u * u * 0.22;
    const y = rawY * taper + droop;
    const z = Math.sin(u * Math.PI * 2.4) * 0.042 * u + Math.cos(vNorm * Math.PI) * 0.012 * u;
    penPos.setXYZ(i, x, y, z);
    penRest[i * 3] = x;
    penRest[i * 3 + 1] = y;
    penRest[i * 3 + 2] = z;
    // 将 1:2 竖幅 banner_chenglan_town 纹理顺旗杆方向 90° 映射至 2:1 横飘旗面（旗顶贴旗杆 u=0，流苏朝风尾 u=1）
    if (scoutArtTex && penUv) {
      penUv.setXY(i, 1.0 - (vNorm * 0.5 + 0.5), 1.0 - u);
    }
  }
  penPos.needsUpdate = true;
  if (penUv) penUv.needsUpdate = true;
  penGeo.computeVertexNormals();

  const clothMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: pennantTex,
    normalMap: (scoutArtTex && scoutArtTex.userData && scoutArtTex.userData.normalMap) || null,
    normalScale: new THREE.Vector2(0.40, 0.40),
    roughnessMap: (scoutArtTex && scoutArtTex.userData && scoutArtTex.userData.roughnessMap) || null,
    emissive: new THREE.Color(0x12264a),
    emissiveIntensity: 0.14,
    roughness: 0.78,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }));
  const scoutCloth = new THREE.Mesh(penGeo, clothMat);
  scoutCloth.position.set(-0.68, 2.04, -0.20);
  scoutCloth.rotation.y = 0.18;
  scoutCloth.castShadow = true;
  scoutCairn.add(scoutCloth);
  root.add(scoutCairn);

  // P1-3: 主角双靴原点正下方紧贴椭圆深蓝灰接触 AO 软贴花（实时跟随主角位置，令双靴牢牢踩实雪径！）
  const playerBootAoTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 64;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 128, 64);
    ctx.save();
    ctx.translate(64, 32);
    ctx.scale(1.0, 0.5);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 58);
    g.addColorStop(0.0, 'rgba(6, 14, 28, 0.88)');
    g.addColorStop(0.38, 'rgba(9, 20, 38, 0.64)');
    g.addColorStop(0.72, 'rgba(12, 26, 48, 0.24)');
    g.addColorStop(1.0, 'rgba(12, 26, 48, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const t = tracker.tex(new THREE.CanvasTexture(cv));
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const playerBootAoGeo = tracker.geo(new THREE.PlaneGeometry(0.96, 0.40));
  playerBootAoGeo.rotateX(-Math.PI * 0.5);
  const playerBootAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: playerBootAoTex,
    transparent: true,
    opacity: 0.90,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const playerBootAo = new THREE.Mesh(playerBootAoGeo, playerBootAoMat);
  playerBootAo.position.set(spawns.default[0], 0.026, spawns.default[1]);
  playerBootAo.renderOrder = 3;
  root.add(playerBootAo);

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

  // 3.1 四道后移至林隙背景的柔散清冷月光体积柱（降 opacity 至 0.09-0.11 并柔化边缘，严禁硬直斜线劈树冠）
  const moonShaftSpecs = [
    { x: -12.2, y: 7.2, z: -10.8, topR: 1.45, botR: 4.3, height: 16.5, rx: 0.14, rz: -0.14, col: 0xbae6fd },
    { x: -6.4, y: 7.4, z: -11.6, topR: 1.50, botR: 4.5, height: 16.8, rx: 0.13, rz: -0.12, col: 0xa5f3fc },
    { x: 2.6, y: 7.2, z: -10.4, topR: 1.55, botR: 4.6, height: 16.6, rx: 0.14, rz: -0.12, col: 0xdbeafe },
    { x: 18.6, y: 7.0, z: -8.8, topR: 1.65, botR: 4.8, height: 16.6, rx: 0.12, rz: -0.10, col: 0x6ee7b7 },
  ];
  const moonShafts = moonShaftSpecs.map((ms) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: ms.topR,
      botR: ms.botR,
      height: ms.height,
      color: ms.col,
      opacity: 0.098,
      readabilityBoost: 0.68,
      streakIntensity: 0.42,
    });
    sh.mesh.position.set(ms.x, ms.y, ms.z);
    sh.mesh.rotation.set(ms.rx, 0, ms.rz);
    root.add(sh.mesh);
    return { handle: sh, spec: ms };
  });

  // 3.2 P1-3: 柔和径向+竖向羽化林间游雾精灵云团（彻底替代在界碑/路标上硬切牛奶线的水平雾板！）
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
        // 柔和径向高斯 + 贴地渐变羽化（无任何横切直线边缘）
        vec2 p = (vUv - vec2(0.5, 0.44)) * vec2(2.05, 2.25);
        float radial = exp(-dot(p, p) * 2.15);
        float vertSoft = smoothstep(0.0, 0.26, vUv.y) * smoothstep(1.0, 0.24, vUv.y);
        float w1 = 0.5 + 0.5 * sin(vWorldPos.x * 0.42 + uTime * 0.34 + vUv.y * 2.6);
        float w2 = 0.5 + 0.5 * cos(vWorldPos.z * 0.36 - uTime * 0.22 + vUv.x * 3.1);
        float wisp = 0.55 + 0.45 * (w1 * 0.6 + w2 * 0.4);
        float distClear = length(vWorldPos.xz - uClearCenter);
        float clearMask = 1.0 - (1.0 - smoothstep(uClearRadius * 0.45, max(0.2, uClearRadius), distClear)) * uClearStrength;
        float alpha = radial * vertSoft * wisp * (0.045 + uFogLevel * 0.088) * clearMask;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  }));
  const mistPuffGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  const mistPuffs = [];
  const mistSlots = [
    // 深林与溪谷低空柔雾团（分散于林间景深，严避界碑/路标/主角正前方，杜绝水平白带切割）
    [-21.5, 1.05, -7.8, 7.6, 2.4], [-16.2, 1.15, -9.2, 8.2, 2.6], [-11.8, 1.05, -8.4, 7.2, 2.3],
    [-6.5, 1.20, -10.8, 8.4, 2.6], [-2.2, 1.00, -7.6, 7.8, 2.4], [2.4, 0.88, -6.2, 8.6, 2.3],
    [2.6, 0.95, -2.4, 6.8, 1.9], [7.2, 1.08, -8.2, 7.8, 2.5], [12.4, 1.12, -9.4, 8.4, 2.6],
    [17.5, 1.05, -7.6, 7.6, 2.4], [21.8, 1.15, -6.4, 7.2, 2.3],
    [-15.4, 0.82, -4.6, 5.6, 1.7], [-3.8, 0.78, -4.8, 5.4, 1.6], [8.8, 0.84, -4.4, 5.8, 1.7],
    [14.6, 0.86, -4.2, 5.6, 1.7], [-9.2, 0.90, -13.6, 9.2, 2.8], [0.6, 0.95, -13.8, 9.6, 2.9],
    [10.2, 0.95, -13.5, 9.2, 2.8], [-19.4, 0.88, -12.6, 8.8, 2.6], [19.6, 0.92, -12.4, 8.6, 2.6],
  ];
  mistSlots.forEach(([mx, my, mz, mw, mh], idx) => {
    const m = new THREE.Mesh(mistPuffGeo, groundFogMat);
    m.position.set(mx, my, mz);
    m.scale.set(mw, mh, 1);
    m.rotation.y = ((idx % 5) - 2) * 0.08;
    root.add(m);
    mistPuffs.push({ mesh: m, baseX: mx, baseY: my, phase: idx * 0.87, speed: 0.16 + (idx % 4) * 0.05 });
  });

  // 3.3 场景层次点光源（P0-4: exitWarmLight 精准对齐西侧路标吊灯世界坐标 (-18.04, 2.58, -0.52)，消除木柱错位烤焦黄点！）
  const gladeLight = new THREE.PointLight(0x34d399, 2.8, 18, 1.5);
  gladeLight.position.set(19.2, 3.2, -0.6);
  const creekLight = new THREE.PointLight(0x60a5fa, 1.9, 14, 1.6);
  creekLight.position.set(2.2, 2.6, -1.2);
  const exitWarmLight = new THREE.PointLight(0xff9a2e, 1.9, 13, 1.6);
  exitWarmLight.position.set(-18.04, 2.58, -0.52);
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
  sporeInst.position.set(-0.65, 0.25, -2.9);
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

  // P0-5: 为 4 个微交互安放近距轻显指引标 + 纤细寒霜浮尘（寒雾草同步东移至 x=-0.65）
  const interMarkers = [
    { x: -10.8, z: -1.2, color: 0x7dd3fc },
    { x: -6.8, z: -1.6, color: 0xa5f3fc },
    { x: 5.8, z: -1.2, color: 0x93c5fd },
    { x: -0.65, z: -1.4, color: 0xbae6fd },
  ].map((m) => {
    const mk = H.createFloorMarker(tracker, { color: m.color, radius: 0.68, isPortal: false, opacity: 0.04 });
    mk.group.position.set(m.x, 0, m.z);
    root.add(mk.group);
    registerRefinedMarker(mk, m.x, m.z, m.color, 2.6, 6);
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
      x: -0.65,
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
          x: -0.65,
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

    // 1. 溪水、北欧引路灯、铸铁灯、草甸、雪松与近距柔显地标更新
    water.update(elapsed, env);
    gladeMeadow.update(elapsed, env);
    guildLamp.update(elapsed, env);
    const glWarmLv = 0.52 + night * 0.98 + dusk * 0.62 + fog * 0.24;
    const glFlick = 0.94 + 0.06 * Math.sin(elapsed * 6.8 - 1.4);
    const glGlassInt = Math.min(1.02, (0.56 + night * 0.34 + dusk * 0.21 + fog * 0.11) * glFlick);
    for (let i = 0; i < guildLampGlassMats.length; i++) {
      guildLampGlassMats[i].emissiveIntensity = glGlassInt;
    }
    for (let i = 0; i < guildLampHaloMats.length; i++) {
      guildLampHaloMats[i].opacity = Math.min(0.52, (0.28 + glWarmLv * 0.12) * glFlick);
    }
    if (guildLampPoolMat) {
      guildLampPoolMat.opacity = Math.min(0.54, (0.22 + glWarmLv * 0.14) * glFlick);
    }
    for (const sl of stoneLanterns) sl.update(elapsed, env);
    for (const pm of portalMarkers) pm.update(elapsed);
    for (const im of interMarkers) im.update(elapsed);

    // 近距渐显地板微光环 + P1-3 主角双靴原点紧贴深蓝灰接触 AO 贴花实时跟随
    const hasPlayerPos = typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    if (hasPlayerPos) {
      const px = env.playerX;
      const pz = env.playerZ;
      const onBridge = px > -1.5 && px < 5.9 && Math.abs(pz - 0.15) < 1.65;
      if (onBridge) {
        const bt = (px + 1.5) / 7.4;
        const archY = Math.sin(Math.max(0, Math.min(1, bt)) * Math.PI) * 0.85 - 0.12;
        playerBootAo.position.set(px, Math.max(0.026, archY + 0.03), pz);
      } else {
        playerBootAo.position.set(px, 0.026, pz);
      }
      playerBootAo.visible = true;
    }
    for (let i = 0; i < proximityMarkerEntries.length; i++) {
      const pe = proximityMarkerEntries[i];
      let prox = 0;
      if (hasPlayerPos) {
        const d = Math.hypot(env.playerX - pe.x, env.playerZ - pe.z);
        prox = Math.max(0, Math.min(1, 1 - (d - 0.85) / Math.max(0.5, pe.revealDist - 0.85)));
      }
      if (pe.ringUniform) {
        pe.ringUniform.value = 0.02 + prox * 0.22;
      }
      for (let k = 0; k < pe.motes.length; k++) {
        const mt = pe.motes[k];
        const a = mt.ang + elapsed * mt.speed;
        const hCycle = ((elapsed * 0.28 + mt.phase) % 1.0);
        mt.sprite.position.set(
          mt.baseX + Math.cos(a) * mt.rad,
          0.18 + hCycle * 0.78,
          mt.baseZ + Math.sin(a) * mt.rad
        );
      }
    }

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

    // 侦察石冢燕尾布幡柔性波浪风动（预分配 rest 坐标零 GC）& 路标吊灯轻摆
    const clothAmp = 0.028 + wind * 0.055;
    for (let i = 0; i < penPos.count; i++) {
      const rx = penRest[i * 3];
      const ry = penRest[i * 3 + 1];
      const rz = penRest[i * 3 + 2];
      const u = Math.max(0, Math.min(1, rx / penW));
      const w = u * u;
      const wave = Math.sin(elapsed * (3.4 + wind * 4.2) - u * 5.2) * clothAmp * w;
      penPos.setXYZ(i, rx, ry + Math.cos(elapsed * 2.6 - u * 3.8) * clothAmp * 0.28 * w, rz + wave);
    }
    penPos.needsUpdate = true;

    runeRingMat.emissiveIntensity = 0.24 + 0.18 * Math.sin(elapsed * 2.6) + (fxState.radarActive ? 1.35 : 0);
    const lampBoost = Math.min(1.02, 0.58 + night * 0.30 + dusk * 0.20 + fog * 0.10);
    for (let i = 0; i < exitLampMats.length; i++) {
      exitLampMats[i].emissiveIntensity = lampBoost;
    }
    for (let i = 0; i < exitLanternPivots.length; i++) {
      exitLanternPivots[i].rotation.z = Math.sin(elapsed * (1.6 + wind * 1.8) + i * 1.9) * (0.03 + wind * 0.05);
    }

    // 2. 月光体积柱 & 右侧萤光秘境薄雾随昼夜变化（严格控制柔散通透度 0.09-0.11，严禁硬直光锥）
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
      const baseOp = isGlade ? 0.105 : 0.092;
      const op = Math.min(0.115, baseOp * (0.76 + night * 0.22 + dusk * 0.14 + fog * 0.10 + flash * 0.45));
      handle.setState(col, op, elapsed);
    }
    gladeGlowMat.uniforms.uTime.value = elapsed;
    gladeGlowMat.uniforms.uIntensity.value = 0.72 + night * 0.55 + dusk * 0.28;
    gladeLight.intensity = (2.1 + night * 1.45 + Math.sin(elapsed * 2.2) * 0.25);
    creekLight.intensity = 1.2 + night * 1.1 + flash * 1.6;
    exitWarmLight.intensity = 0.95 + night * 1.30 + dusk * 0.85;

    // 3. 界碑净雪与驱雾状态演进（P0-3: 受光照 MeshStandardMaterial 薄霜贴花自然消融，零矩形发光白框）
    if (fxState.steleCleared && fxState.steleClearProgress < 1) {
      fxState.steleClearProgress = Math.min(1, fxState.steleClearProgress + cDt * 1.35);
    }
    const clearP = fxState.steleClearProgress;
    steleFrostMat.opacity = Math.max(0, 0.46 * (1 - clearP * 1.15));
    steleFrostOverlay.visible = clearP < 0.96;

    for (const sc of steleSnowChunks) {
      const rem = Math.max(0, 1 - clearP * 1.25);
      sc.mesh.visible = rem > 0.02;
      if (sc.mesh.visible) {
        sc.mesh.scale.set(sc.baseScale.x * (0.7 + 0.3 * rem), sc.baseScale.y * rem, sc.baseScale.z * (0.7 + 0.3 * rem));
        sc.mesh.position.y = sc.baseY - (1 - rem) * sc.halfH;
      }
    }
    steleSnowMat.opacity = Math.max(0, 0.90 * (1 - clearP));

    // 碑身猎人符文发光与苍金光环脉动（常态极克制压低避免青色霓虹线，净雪后唤醒苍金）
    const runePulse = 0.94 + 0.06 * Math.sin(elapsed * 3.2);
    steleFaceMat.emissive.setHex(clearP > 0.2 ? 0xe8cd78 : 0x7ec2ea);
    steleFaceMat.emissiveIntensity = (0.20 + clearP * 1.28 + night * 0.08) * runePulse;
    steleLight.color.setHex(clearP > 0.2 ? 0x6ee7b7 : 0x7dd3fc);
    steleLight.intensity = (1.15 + clearP * 2.8 + night * 0.50) * runePulse;
    steleAuraMat.opacity = clearP * (0.38 + 0.20 * Math.sin(elapsed * 3.1));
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

    // 4. 林底羽化柔雾云团 Shader 与缓慢横移更新（受界碑净雪驱雾半径控制）
    groundFogMat.uniforms.uTime.value = elapsed * (0.7 + wind * 0.9);
    groundFogMat.uniforms.uFogLevel.value = fog;
    groundFogMat.uniforms.uColor.value.setHex(
      dusk > 0.45 ? 0x7a6378 : sun > 0.5 ? 0xb4cbe2 : 0x4b749f
    );
    groundFogMat.uniforms.uClearRadius.value = clearP * 14.8;
    groundFogMat.uniforms.uClearStrength.value = clearP * 0.88;
    for (let i = 0; i < mistPuffs.length; i++) {
      const mp = mistPuffs[i];
      mp.mesh.position.x = mp.baseX + Math.sin(elapsed * mp.speed + mp.phase) * 1.15;
      mp.mesh.position.y = mp.baseY + Math.cos(elapsed * mp.speed * 0.7 + mp.phase) * 0.14;
    }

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

      // 常态严格隐藏狼眸杜绝林间突兀发光孤岛像素；寒息感知扫过时随热源轮廓一同闪现睁眼
      const blinkCycle = (elapsed * 0.72 + beast.phase) % 4.6;
      const isBlinking = blinkCycle > 4.32 && blinkCycle < 4.48;
      const eyeVis = revealAlpha > 0.02;
      beast.eyeGroup.visible = eyeVis;
      beast.eyeMat.opacity = eyeVis ? Math.min(1, revealAlpha * (isBlinking ? 0.12 : 0.95)) : 0.0;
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
