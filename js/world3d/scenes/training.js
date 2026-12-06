/**
 * scenes/training.js
 * 场景 2：公爵府 · 砂地练武场（Vesteria Manor Sand Training Ground）
 *
 * 五阶段打磨记录：
 * - Pass 1 精制：搭建三层景深空间（近景条石与碎石苔带 / 中景白沙演武场、靶场、兵器架、测力墩、长椅与三处精确实体出口 / 远景红蓝枫林与公爵府高塔剪影）
 * - Pass 2 再精细化：雕琢雪瓷矮墙线脚与铁艺卷纹、包铁木桩与稻草人护肩、长椅磨刀石与擦剑布、墙角铁艺火盆与路灯昼夜雨雾联动
 * - Pass 3 高质量化：定制 4 套高清程序化 CanvasTexture（耙沙法阵地面、蓝银雪花剑徽军旗、雷纳德剑术手札、靶心木牌）、3 套 GLSL ShaderMaterial（迎风猎猎军旗、凝神晶碑呼吸符文光柱、弯月风压剑气）与 70 枚 InstancedMesh 红枫旋涡
 * - Pass 4 创意化：实现 4 项高完成度微交互（含「魔力冰靶试炼机关」连击与十连三靶齐发彩蛋、「木剑架拔剑挥斩·风压落叶」剑气沙浪枫涡奇观、「水冰测力石墩」三阶点亮、「雷纳德剑术手札」翻页回忆）与贝阿特丽丝 NPC 彩蛋
 * - Pass 5 检查：完整语法、出口/交互可达性、共享贴图零污染与资源回收自检
 */

export const SCENE_META = {
  id: 'training',
  walkBounds: { minX: -18, maxX: 18, minZ: -2.6, maxZ: 3.0 },
  camera: { height: 5.0, dist: 14.8, fov: 36, lookY: 2.2, minX: -13.0, maxX: 13.0 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['魔力冰靶试炼机关', '木剑架拔剑挥斩·风压落叶'],
};

/* ============================================================================
 * 场景专属程序化 CanvasTexture 工具集（均由场景 tracker 独占管理与回收）
 * ============================================================================ */

function makeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 1. 定制哑光干白砂演武地坪 PBR 纹理套件（细腻干砂颗粒噪点 + 柔和自然砂痕，彻底消除瓦楞反光） */
function createSandArenaTexture(THREE, tracker) {
  const w = 1024;
  const h = 512;
  const c = makeCanvas(w, h);
  if (!c) return { map: null, normalMap: null, roughnessMap: null };
  const ctx = c.getContext('2d');
  if (!ctx) return { map: null, normalMap: null, roughnessMap: null };
  const rng = makeRng(202605);

  // 温润晨光象牙干白砂基底（柔和自然明暗过渡，哑光颗粒感）
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.52, 56, w * 0.5, h * 0.52, w * 0.60);
  bg.addColorStop(0.0, '#f5eee0');
  bg.addColorStop(0.50, '#ede2ce');
  bg.addColorStop(0.84, '#e3d5bd');
  bg.addColorStop(1.0, '#d8c7ac');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 大尺度松软沙面微起伏与自然踩踏斑驳（非规则有机分布，绝无机械直条纹）
  for (let i = 0; i < 42; i++) {
    const sx = rng() * w;
    const sy = rng() * h;
    const rx = 44 + rng() * 135;
    const ry = 22 + rng() * 64;
    const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, rx);
    const warm = rng() > 0.48;
    g.addColorStop(0, warm ? 'rgba(255, 249, 236, 0.13)' : 'rgba(174, 151, 121, 0.10)');
    g.addColorStop(1, 'rgba(235, 224, 204, 0)');
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate((rng() - 0.5) * 0.65);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 极柔和、断续且宽幅的自然扫砂与练步弧痕（彻底去除高频 7px 瓦楞横纹）
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const startX = rng() * w * 0.9;
    const startY = 30 + rng() * (h - 60);
    const span = 90 + rng() * 190;
    const bend = (rng() - 0.5) * 32;
    ctx.strokeStyle = 'rgba(164, 144, 118, 0.085)';
    ctx.lineWidth = 3.0 + rng() * 3.5;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(startX + span * 0.5, startY + bend, startX + span, startY + (rng() - 0.5) * 14);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 251, 244, 0.08)';
    ctx.lineWidth = 2.0 + rng() * 2.0;
    ctx.beginPath();
    ctx.moveTo(startX, startY - 2.2);
    ctx.quadraticCurveTo(startX + span * 0.5, startY + bend - 2.2, startX + span, startY - 2.2);
    ctx.stroke();
  }

  // 温润嵌入式石灰石演武界石环（逐块扇形手工切石：单石 ±8.5% 明暗冷暖微差 + 深陷砖缝 AO + 飘砂半掩）
  const cx = w * 0.5;
  const cy = h * 0.52;
  const OUTER_STONE_R = 174;
  const OUTER_STONE_W = 10;
  const OUTER_STONE_SEGS = 48;
  const INNER_STONE_R = 102;
  const INNER_STONE_W = 7;
  const INNER_STONE_SEGS = 28;
  const drawInlaidStoneRing = (rad, bandW, segs) => {
    ctx.save();
    // 环向内外深陷砖缝 AO 槽（界石与干砂交界凹沟）
    ctx.strokeStyle = 'rgba(104, 90, 72, 0.42)';
    ctx.lineWidth = bandW + 4.4;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();

    const stepA = (Math.PI * 2) / segs;
    const gapA = 0.011 * (174 / rad); // 清晰深陷径向石缝
    for (let i = 0; i < segs; i++) {
      const a0 = i * stepA + gapA;
      const a1 = (i + 1) * stepA - gapA;
      const rIn = rad - bandW * 0.5;
      const rOut = rad + bandW * 0.5;
      const tone = 1.0 + (rng() - 0.5) * 0.175; // ±8.75% 单石明暗微差
      const warm = (rng() - 0.5) * 14.0;        // 淡冷石灰 vs 暖米石灰冷暖微差
      const sr = Math.min(242, Math.max(158, Math.round((214 + warm * 0.45) * tone)));
      const sg = Math.min(238, Math.max(152, Math.round((206 + warm * 0.20) * tone)));
      const sb = Math.min(232, Math.max(144, Math.round((194 - warm * 0.48) * tone)));

      ctx.beginPath();
      ctx.arc(cx, cy, rOut, a0, a1);
      ctx.arc(cx, cy, rIn, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, 0.78)`;
      ctx.fill();

      // 块石受光内棱高光与暗咬缝描边
      ctx.strokeStyle = 'rgba(248, 244, 234, 0.28)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, rIn + 1.0, a0 + 0.004, a1 - 0.004);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(82, 70, 56, 0.48)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn);
      ctx.lineTo(cx + Math.cos(a1) * rOut, cy + Math.sin(a1) * rOut);
      ctx.stroke();
    }
    ctx.restore();
  };

  drawInlaidStoneRing(OUTER_STONE_R, OUTER_STONE_W, OUTER_STONE_SEGS);
  drawInlaidStoneRing(INNER_STONE_R, INNER_STONE_W, INNER_STONE_SEGS);

  // 极克制的石雕方位刻度
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(132, 148, 166, 0.18)';
  ctx.lineWidth = 2.0;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 158, Math.sin(a) * 158);
    ctx.lineTo(Math.cos(a) * 169, Math.sin(a) * 169);
    ctx.stroke();
  }
  ctx.restore();

  // 飘砂轻覆石环边缘（让石环与干沙真实融合）
  for (let i = 0; i < 24; i++) {
    const a = rng() * Math.PI * 2;
    const rad = rng() > 0.5 ? 174 : 102;
    const dx = cx + Math.cos(a) * rad;
    const dy = cy + Math.sin(a) * rad;
    const sr = 22 + rng() * 38;
    const sg = ctx.createRadialGradient(dx, dy, 2, dx, dy, sr);
    sg.addColorStop(0, 'rgba(239, 228, 208, 0.58)');
    sg.addColorStop(1, 'rgba(239, 228, 208, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(dx, dy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 左右两侧自然练步浅沙弧痕与轻微脚印松砂斑
  ctx.strokeStyle = 'rgba(164, 144, 118, 0.16)';
  ctx.lineWidth = 3.0;
  [215, 809].forEach((ox) => {
    ctx.beginPath();
    ctx.arc(ox, cy, 78, -0.62, 0.62);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ox, cy, 56, Math.PI - 0.54, Math.PI + 0.54);
    ctx.stroke();
  });

  // 海量细腻干砂颗粒噪点（石英白粒 + 浅米褐矿屑，营造松软真实干沙肌理）
  for (let i = 0; i < 15000; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const r = 0.65 + rng() * 1.45;
    const pick = rng();
    ctx.fillStyle = pick > 0.56
      ? `rgba(255, 252, 245, ${(0.14 + rng() * 0.22).toFixed(2)})`
      : pick > 0.16
        ? `rgba(158, 138, 112, ${(0.09 + rng() * 0.16).toFixed(2)})`
        : `rgba(128, 108, 86, ${(0.08 + rng() * 0.13).toFixed(2)})`;
    ctx.fillRect(px, py, r, r);
  }

  const mapTex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = 8;
  mapTex.needsUpdate = true;

  // 细腻哑光干砂颗粒法线贴图（柔和颗粒感 + 极缓低频沙丘起伏，彻底消灭瓦楞条纹反光）与高哑光粗糙度贴图
  const nw = 512;
  const nh = 256;
  const heightField = new Float32Array(nw * nh);
  const roughC = makeCanvas(nw, nh);
  const normC = makeCanvas(nw, nh);
  let normalMap = null;
  let roughnessMap = null;

  if (roughC && normC) {
    const rCtx = roughC.getContext('2d');
    const nCtx = normC.getContext('2d');
    if (rCtx && nCtx && typeof rCtx.createImageData === 'function') {
      const rImg = rCtx.createImageData(nw, nh);
      const nImg = nCtx.createImageData(nw, nh);
      const rDst = rImg.data;
      const nDst = nImg.data;
      const hRng = makeRng(202699);
      const outerWear = new Float32Array(OUTER_STONE_SEGS);
      const innerWear = new Float32Array(INNER_STONE_SEGS);
      for (let i = 0; i < OUTER_STONE_SEGS; i++) outerWear[i] = (hRng() - 0.5) * 0.12;
      for (let i = 0; i < INNER_STONE_SEGS; i++) innerWear[i] = (hRng() - 0.5) * 0.12;

      for (let y = 0; y < nh; y++) {
        const wyBase = y * 2;
        for (let x = 0; x < nw; x++) {
          const wx = x * 2;
          // 柔和低频沙面起伏 + 细腻各向同性砂粒，严禁高频直线波纹
          const softDune =
            Math.sin(wx * 0.014 + wyBase * 0.019) * 0.14 +
            Math.cos(wx * 0.029 - wyBase * 0.023) * 0.10 +
            Math.sin((wx + wyBase) * 0.045) * 0.05;
          const fineGrain = (hRng() - 0.5) * 0.58;
          const dxC = wx - cx;
          const dyC = wyBase - cy;
          const dCenter = Math.hypot(dxC, dyC);
          const dOuter = Math.abs(dCenter - OUTER_STONE_R);
          const dInner = Math.abs(dCenter - INNER_STONE_R);
          const onOuterBand = dOuter < OUTER_STONE_W * 0.5 + 1.4;
          const onInnerBand = dInner < INNER_STONE_W * 0.5 + 1.2;

          let hVal = softDune + fineGrain;
          let roughF = 0.945 + (hRng() - 0.5) * 0.055; // 干砂高哑光 0.915..0.975

          if (onOuterBand || onInnerBand) {
            const rad = onOuterBand ? OUTER_STONE_R : INNER_STONE_R;
            const halfW = (onOuterBand ? OUTER_STONE_W : INNER_STONE_W) * 0.5;
            const segs = onOuterBand ? OUTER_STONE_SEGS : INNER_STONE_SEGS;
            const dRad = onOuterBand ? dOuter : dInner;
            const ang = (Math.atan2(dyC, dxC) + Math.PI * 2) % (Math.PI * 2);
            const segF = (ang / (Math.PI * 2)) * segs;
            const segIdx = Math.floor(segF) % segs;
            const segFrac = segF - Math.floor(segF);
            const radGapPx = Math.min(segFrac, 1.0 - segFrac) * ((Math.PI * 2 * rad) / segs);
            const ringEdgePx = halfW - dRad;
            const isGrout = radGapPx < 1.8 || ringEdgePx < 0.7;
            if (isGrout) {
              hVal = -0.34 + fineGrain * 0.12; // 深陷界石砖缝凹槽
              roughF = 0.955 + (hRng() - 0.5) * 0.035; // 砖缝深哑光 0.94..0.97
            } else {
              const bevelT = Math.min(1.0, Math.min(radGapPx - 1.8, ringEdgePx - 0.7) / 2.2);
              const wBias = onOuterBand ? outerWear[segIdx] : innerWear[segIdx];
              const stonePit = hRng() < 0.07 ? 0.12 : 0.0;
              const macroBreakup =
                Math.sin(wx * 0.043 + wyBase * 0.037) * 0.035 +
                Math.cos(wx * 0.097 - wyBase * 0.083) * 0.028;
              hVal = 0.22 + bevelT * 0.28 + fineGrain * 0.18 - stonePit * 0.5;
              // 界石砖面：哑光颗粒石灰石粗糙度分层 0.68..0.88（零塑料反光，边缘与微坑更粗）
              roughF = Math.max(
                0.68,
                Math.min(0.88, 0.785 - bevelT * 0.045 + wBias * 0.80 + macroBreakup + stonePit * 0.85 + (hRng() - 0.5) * 0.065)
              );
            }
          }
          heightField[y * nw + x] = hVal;

          const roughVal = Math.max(0, Math.min(255, Math.round(roughF * 255)));
          const idx4 = (y * nw + x) << 2;
          rDst[idx4] = roughVal;
          rDst[idx4 + 1] = roughVal;
          rDst[idx4 + 2] = roughVal;
          rDst[idx4 + 3] = 255;
        }
      }

      const strength = 0.92;
      for (let y = 0; y < nh; y++) {
        const ym = Math.max(0, y - 1);
        const yp = Math.min(nh - 1, y + 1);
        for (let x = 0; x < nw; x++) {
          const xm = Math.max(0, x - 1);
          const xp = Math.min(nw - 1, x + 1);
          const dx = (heightField[y * nw + xp] - heightField[y * nw + xm]) * strength;
          const dy = (heightField[yp * nw + x] - heightField[ym * nw + x]) * strength;
          const invLen = 1 / Math.hypot(dx, dy, 1.0);
          const idx4 = (y * nw + x) << 2;
          nDst[idx4] = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
          nDst[idx4 + 1] = Math.round(((-dy * invLen) * 0.5 + 0.5) * 255);
          nDst[idx4 + 2] = Math.round(((1.0 * invLen) * 0.5 + 0.5) * 255);
          nDst[idx4 + 3] = 255;
        }
      }

      rCtx.putImageData(rImg, 0, 0);
      nCtx.putImageData(nImg, 0, 0);

      normalMap = new THREE.CanvasTexture(normC);
      if ('NoColorSpace' in THREE) normalMap.colorSpace = THREE.NoColorSpace;
      normalMap.anisotropy = 8;
      normalMap.needsUpdate = true;
      tracker.tex(normalMap);

      roughnessMap = new THREE.CanvasTexture(roughC);
      if ('NoColorSpace' in THREE) roughnessMap.colorSpace = THREE.NoColorSpace;
      roughnessMap.anisotropy = 8;
      roughnessMap.needsUpdate = true;
      tracker.tex(roughnessMap);
    }
  }

  return {
    map: tracker.tex(mapTex),
    normalMap,
    roughnessMap,
  };
}

/** 1c. 演武场南北石砌路缘压顶专属 512×512 手工凿石 PBR 套件（单石 ±9% 明暗冷暖差 + 深陷条石接缝 AO/法线 + 微坑粗糙度） */
function createArenaCurbStoneSuite(THREE, tracker) {
  const sz = 512;
  const invSz = 1 / sz;
  const cMap = makeCanvas(sz, sz);
  const cNorm = makeCanvas(sz, sz);
  const cRough = makeCanvas(sz, sz);
  if (!cMap || !cNorm || !cRough) return { map: null, normalMap: null, roughnessMap: null };
  const mCtx = cMap.getContext('2d');
  const nCtx = cNorm.getContext('2d');
  const rCtx = cRough.getContext('2d');
  if (!mCtx || !nCtx || !rCtx || typeof mCtx.createImageData !== 'function') {
    return { map: null, normalMap: null, roughnessMap: null };
  }

  const rng = makeRng(202633);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const hash2i = (ix, iy, s) => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const makePeriodicNoise = (px, py, s) => {
    const stride = px + 1;
    const tbl = new Float32Array(stride * (py + 1));
    for (let y = 0; y < py; y++) {
      for (let x = 0; x < px; x++) tbl[y * stride + x] = hash2i(x, y, s);
      tbl[y * stride + px] = tbl[y * stride];
    }
    for (let x = 0; x <= px; x++) tbl[py * stride + x] = tbl[x];
    return (u, v) => {
      const fx = u * px;
      const fy = v * py;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const tx = fx - x0;
      const ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      const ix = ((x0 % px) + px) % px;
      const iy = ((y0 % py) + py) % py;
      const i0 = iy * stride + ix;
      const a = tbl[i0] + (tbl[i0 + 1] - tbl[i0]) * sx;
      const b = tbl[i0 + stride] + (tbl[i0 + stride + 1] - tbl[i0 + stride]) * sx;
      return a + (b - a) * sy;
    };
  };

  const macroN = makePeriodicNoise(6, 12, 202641);
  const grainN = makePeriodicNoise(24, 32, 202657);
  const fineN = makePeriodicNoise(48, 64, 202673);
  const pitN = makePeriodicNoise(32, 48, 202691);
  const edgeN = makePeriodicNoise(16, 32, 202703);

  // 沿挤压长轴 V 排布 4 块手工凿刻条石（与 ExtrudeGeometry 沿 V 的米制 UV 严格对应）
  const segsV = 4;
  const blkTone = new Float32Array(segsV);
  const blkWarm = new Float32Array(segsV);
  const blkHeight = new Float32Array(segsV);
  const blkWear = new Float32Array(segsV);
  for (let i = 0; i < segsV; i++) {
    blkTone[i] = 1.0 + (rng() - 0.5) * 0.185; // ±9.25% 单石明暗微差
    blkWarm[i] = (rng() - 0.5) * 14.0;
    blkHeight[i] = (rng() - 0.5) * 0.065;
    blkWear[i] = 0.4 + rng() * 0.6;
  }

  const mImg = mCtx.createImageData(sz, sz);
  const rImg = rCtx.createImageData(sz, sz);
  const nImg = nCtx.createImageData(sz, sz);
  const mDst = mImg.data;
  const rDst = rImg.data;
  const nDst = nImg.data;
  const height = new Float32Array(sz * sz);

  const jointHalf = 0.022;
  const bevelW = 0.044;

  for (let y = 0; y < sz; y++) {
    const v = y * invSz;
    const rowBase = y * sz;
    const vf = v * segsV;
    const sid = Math.floor(vf) % segsV;
    const lv = vf - Math.floor(vf);

    for (let x = 0; x < sz; x++) {
      const u = x * invSz;
      const mN = macroN(u, v);
      const gN = grainN(u, v);
      const fN = fineN(u, v);
      const pN = pitN(u, v);
      const speck = hash2i(x, y, 202717);

      const eJit = (edgeN(u, v) - 0.5) * 0.012 + (fN - 0.5) * 0.005;
      const dTop = lv + eJit;
      const dBot = (1.0 - lv) - eJit;
      const edgeDist = Math.min(dTop, dBot);

      const stoneMask = smoothstep(jointHalf - 0.005, jointHalf + 0.007, edgeDist);
      const bevelRamp = smoothstep(jointHalf, jointHalf + bevelW, edgeDist);
      const creviceAO = smoothstep(jointHalf * 0.5, jointHalf + bevelW * 2.4, edgeDist);

      const pitDepth = pN < 0.24 ? Math.pow((0.24 - pN) / 0.24, 1.75) : 0.0;
      const darkFleck = speck < 0.05 ? (0.05 - speck) / 0.05 : 0.0;
      const quartz = speck > 0.962 ? (speck - 0.962) / 0.038 : 0.0;

      const microH =
        (mN - 0.5) * 0.060 +
        (gN - 0.5) * 0.048 +
        (fN - 0.5) * 0.032 +
        (speck - 0.5) * 0.020 -
        pitDepth * 0.16;
      const stoneH = 0.68 + blkHeight[sid] + bevelRamp * 0.16 + microH;
      const jointH = 0.12 + (gN - 0.5) * 0.045 + (speck - 0.5) * 0.03;
      height[rowBase + x] = clamp01(lerp(jointH, stoneH, stoneMask));

      // 公爵府冷灰青雪瓷石灰岩路缘石 + 单石 ±9.25% 明暗冷暖差
      const tone = blkTone[sid];
      const warm = blkWarm[sid];
      const surfVar = (mN - 0.5) * 18 + (gN - 0.5) * 14 + (fN - 0.5) * 9;
      let sr = (182 + warm * 0.45) * tone + surfVar - pitDepth * 26 - darkFleck * 26 + quartz * 14;
      let sg = (191 + warm * 0.18) * tone + surfVar * 0.98 - pitDepth * 25 - darkFleck * 25 + quartz * 14;
      let sb = (204 - warm * 0.48) * tone + surfVar * 0.96 - pitDepth * 22 - darkFleck * 22 + quartz * 15;

      const rimHi = (1.0 - smoothstep(jointHalf, jointHalf + bevelW * 1.15, dTop)) * stoneMask;
      const rimLo = (1.0 - smoothstep(jointHalf, jointHalf + bevelW * 1.15, dBot)) * stoneMask;
      const edgeLight = rimHi * 13.0 - rimLo * 16.0;
      const aoMul = 0.74 + creviceAO * 0.26;
      sr = (sr + edgeLight) * aoMul;
      sg = (sg + edgeLight) * aoMul;
      sb = (sb + edgeLight * 1.04) * aoMul;

      const jGrit = (gN - 0.5) * 16 + (speck - 0.5) * 12;
      const mr = 94 + jGrit;
      const mg = 98 + jGrit;
      const mb = 108 + jGrit * 1.05;

      const r = lerp(mr, sr, stoneMask);
      const g = lerp(mg, sg, stoneMask);
      const b = lerp(mb, sb, stoneMask);

      const wear = smoothstep(0.06, 0.28, edgeDist) * blkWear[sid];
      let stoneRough =
        0.79 -
        wear * 0.065 +
        (1.0 - mN) * 0.075 +
        (gN - 0.5) * 0.11 +
        (fN - 0.5) * 0.065 +
        (speck - 0.5) * 0.040 +
        pitDepth * 0.14 +
        darkFleck * 0.06 -
        quartz * 0.04 +
        (1.0 - creviceAO) * 0.095;
      stoneRough = Math.max(0.68, Math.min(0.88, stoneRough));
      const jointRough = Math.max(0.93, Math.min(0.98, 0.955 + (speck - 0.5) * 0.035 + (1.0 - gN) * 0.02));
      const finalRough = lerp(jointRough, stoneRough, stoneMask);
      const rb = (clamp01(finalRough) * 255 + 0.5) | 0;

      const p = (rowBase + x) << 2;
      mDst[p] = clamp255(r) | 0;
      mDst[p + 1] = clamp255(g) | 0;
      mDst[p + 2] = clamp255(b) | 0;
      mDst[p + 3] = 255;

      rDst[p] = rb;
      rDst[p + 1] = rb;
      rDst[p + 2] = rb;
      rDst[p + 3] = 255;
    }
  }

  const nStrength = 3.2;
  for (let y = 0; y < sz; y++) {
    const ym = (y - 1 + sz) & (sz - 1);
    const yp = (y + 1) & (sz - 1);
    const rowM = ym * sz;
    const rowC = y * sz;
    const rowP = yp * sz;
    for (let x = 0; x < sz; x++) {
      const xm = (x - 1 + sz) & (sz - 1);
      const xp = (x + 1) & (sz - 1);
      const gx =
        (height[rowM + xp] + 2 * height[rowC + xp] + height[rowP + xp]) -
        (height[rowM + xm] + 2 * height[rowC + xm] + height[rowP + xm]);
      const gy =
        (height[rowP + xm] + 2 * height[rowP + x] + height[rowP + xp]) -
        (height[rowM + xm] + 2 * height[rowM + x] + height[rowM + xp]);
      let nx = -gx * nStrength;
      let ny = -gy * nStrength;
      let nz = 1.0;
      const invL = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invL; ny *= invL; nz *= invL;
      const p = (rowC + x) << 2;
      nDst[p] = clamp255((nx * 0.5 + 0.5) * 255 + 0.5) | 0;
      nDst[p + 1] = clamp255((ny * 0.5 + 0.5) * 255 + 0.5) | 0;
      nDst[p + 2] = clamp255((nz * 0.5 + 0.5) * 255 + 0.5) | 0;
      nDst[p + 3] = 255;
    }
  }

  mCtx.putImageData(mImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);

  const mkTex = (canvas, isColor) => {
    const t = tracker.tex(new THREE.CanvasTexture(canvas));
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    // ExtrudeGeometry 沿 V 轴为世界米（0..40.8），0.42 => 每块条石 ~0.60m 精确比例
    t.repeat.set(0.85, 0.42);
    if (isColor && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    else if (!isColor && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };

  return {
    map: mkTex(cMap, true),
    normalMap: mkTex(cNorm, false),
    roughnessMap: mkTex(cRough, false),
  };
}

/** 1d. 演武场庭院碎石/条石铺装带专属 512×512 哑光颗粒粗糙度贴图（严控 0.68–0.88 颗粒分层，彻底零塑料反光） */
function createCourtyardPavingRoughnessMap(THREE, tracker, { repeatX = 18, repeatY = 1.0, seed = 202819 } = {}) {
  const sz = 512;
  const invSz = 1 / sz;
  const cRough = makeCanvas(sz, sz);
  if (!cRough) return null;
  const rCtx = cRough.getContext('2d');
  if (!rCtx || typeof rCtx.createImageData !== 'function') return null;

  const hash2i = (ix, iy, s) => {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const makePeriodic = (p, s) => {
    const stride = p + 1;
    const tbl = new Float32Array(stride * stride);
    for (let y = 0; y < p; y++) {
      for (let x = 0; x < p; x++) tbl[y * stride + x] = hash2i(x, y, s);
      tbl[y * stride + p] = tbl[y * stride];
    }
    for (let x = 0; x <= p; x++) tbl[p * stride + x] = tbl[x];
    const mask = p - 1;
    return (u, v) => {
      const fx = u * p;
      const fy = v * p;
      const x0 = fx | 0;
      const y0 = fy | 0;
      const tx = fx - x0;
      const ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      const i0 = (y0 & mask) * stride + (x0 & mask);
      const a = tbl[i0] + (tbl[i0 + 1] - tbl[i0]) * sx;
      const b = tbl[i0 + stride] + (tbl[i0 + stride + 1] - tbl[i0 + stride]) * sx;
      return a + (b - a) * sy;
    };
  };

  const nMacro = makePeriodic(8, seed + 17);
  const nMid = makePeriodic(32, seed + 41);
  const nFine = makePeriodic(64, seed + 83);
  const nPit = makePeriodic(32, seed + 127);

  const img = rCtx.createImageData(sz, sz);
  const dst = img.data;
  for (let y = 0; y < sz; y++) {
    const v = y * invSz;
    const rowOff = y * sz;
    for (let x = 0; x < sz; x++) {
      const u = x * invSz;
      const mac = nMacro(u, v);
      const mid = nMid(u, v);
      const fin = nFine(u, v);
      const pit = nPit(u, v);
      const speck = hash2i(x, y, seed + 199);
      const pitBoost = pit < 0.22 ? ((0.22 - pit) / 0.22) * 0.085 : 0.0;
      let rVal =
        0.78 +
        (mac - 0.5) * 0.095 +
        (mid - 0.5) * 0.085 +
        (fin - 0.5) * 0.055 +
        (speck - 0.5) * 0.045 +
        pitBoost;
      rVal = Math.max(0.68, Math.min(0.88, rVal));
      const rb = (rVal * 255 + 0.5) | 0;
      const p = (rowOff + x) << 2;
      dst[p] = rb;
      dst[p + 1] = rb;
      dst[p + 2] = rb;
      dst[p + 3] = 255;
    }
  }
  rCtx.putImageData(img, 0, 0);

  const tex = tracker.tex(new THREE.CanvasTexture(cRough));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** 1b. 外围霜雪草甸过渡地坪贴图（从近墙覆霜冬绿草坡无痕过渡至远方雪白山麓，彻底告别单色深绿纸板断层） */
function createFrostMeadowGroundTexture(THREE, tracker) {
  const sz = 1024;
  const c = makeCanvas(sz, sz);
  if (!c) return { map: null };
  const ctx = c.getContext('2d');
  if (!ctx) return { map: null };
  const rng = makeRng(202619);

  // PlaneGeometry(130, 88) rotated -PI/2 around X at z=-16:
  // v = 0 (canvas top y=0) -> z = -60 (远山雪地); v = 1 (canvas bottom y=sz) -> z = +28 (近景前沿)
  // 北墙在 z = -5.55 -> yRatio ≈ (-5.55 - (-60)) / 88 ≈ 0.619
  const grad = ctx.createLinearGradient(0, 0, 0, sz);
  grad.addColorStop(0.00, '#e3ebf5'); // 远方雪地高光（精准衔接 training_far.webp 雪地基线）
  grad.addColorStop(0.28, '#dce5f0'); // 雪堡山麓薄雪过渡
  grad.addColorStop(0.46, '#c5d4dc'); // 霜雪交融冻土
  grad.addColorStop(0.58, '#8ea396'); // 覆霜北境寒绿草甸
  grad.addColorStop(0.68, '#778f7c'); // 墙脚冬青草苔
  grad.addColorStop(1.00, '#6a7f6f'); // 近景南缘暗苔草坡
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);

  // 柔和积雪斑块与霜风雪舌（沿北墙外侧自然延展至远景）
  for (let i = 0; i < 160; i++) {
    const x = rng() * sz;
    const y = rng() * sz * 0.72;
    const snowWeight = Math.max(0, 1.0 - y / (sz * 0.68));
    const rx = 28 + rng() * 96;
    const ry = 14 + rng() * 44;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    const col = rng() < (0.35 + snowWeight * 0.55)
      ? `rgba(236, 243, 252, ${(0.18 + snowWeight * 0.34).toFixed(2)})`
      : `rgba(116, 140, 126, ${(0.12 + (1 - snowWeight) * 0.18).toFixed(2)})`;
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(220, 232, 244, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 细腻覆霜草簇与淡冰蓝雪影微粒
  for (let i = 0; i < 3800; i++) {
    const x = rng() * sz;
    const y = rng() * sz;
    const r = 1.0 + rng() * 2.4;
    const north = y < sz * 0.56;
    ctx.fillStyle = north
      ? (rng() > 0.4 ? 'rgba(246, 250, 255, 0.24)' : 'rgba(176, 198, 222, 0.18)')
      : (rng() > 0.5 ? 'rgba(218, 232, 224, 0.16)' : 'rgba(78, 98, 84, 0.18)');
    ctx.fillRect(x, y, r, r);
  }

  const mapTex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = 4;
  mapTex.needsUpdate = true;
  return { map: tracker.tex(mapTex) };
}


/** 3. 雷纳德叔叔留下的摊开羊皮剑术手札贴图 */
function createSwordNotesTexture(THREE, tracker, helpers = null) {
  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 羊皮纸底色与中缝折影
  const paper = ctx.createLinearGradient(0, 0, w, 0);
  paper.addColorStop(0, '#ebd8b2');
  paper.addColorStop(0.47, '#f5e7c8');
  paper.addColorStop(0.5, '#bda174');
  paper.addColorStop(0.53, '#f4e5c4');
  paper.addColorStop(1, '#e6d0a6');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#8b6a42';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // 左页：剑招弧线与步法方位示意
  ctx.strokeStyle = '#3e2b1d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(124, 128, 66, -2.3, 0.85);
  ctx.stroke();
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(74, 178);
  ctx.quadraticCurveTo(132, 92, 198, 72);
  ctx.stroke();
  // 步法圆点
  ctx.fillStyle = '#991b1b';
  [[92, 186], [134, 152], [176, 126]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // 右页：提瓦特/枫丹风手写剑术笔记花体行 + 红墨批注圈
  if (typeof helpers?.drawFantasyGlyphBlock === 'function') {
    helpers.drawFantasyGlyphBlock(ctx, 282, 24, 198, 178, {
      size: 11,
      lineHeight: 19,
      lines: 7,
      color: '#3a271a',
      titleColor: '#1e3a8a',
      accentColor: '#b08642',
      seed: 9103,
      withHeader: true,
      withDivider: true,
      withInitialCrest: true,
      withWaxSeal: false,
    });
  } else {
    ctx.fillStyle = '#3a271a';
    for (let r = 0; r < 9; r++) {
      const ry = 36 + r * 20;
      const len = r % 3 === 2 ? 128 : 176 - (r % 2) * 18;
      ctx.fillRect(286, ry, len, 3.2);
    }
  }
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(358, 98, 44, 14, -0.06, 0, Math.PI * 2);
  ctx.stroke();
  // 雷纳德落款印章
  ctx.strokeStyle = '#1e40af';
  ctx.lineWidth = 2;
  ctx.strokeRect(422, 188, 34, 34);
  ctx.beginPath();
  ctx.moveTo(428, 216);
  ctx.lineTo(450, 194);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 4. 高清定制包铁木桩靶心圆牌贴图（512×512 三套差异化变体：木板纹理 + 真实霜裂剑痕 + 箭孔木刺） */
function createTargetDiscTexture(THREE, tracker, variantIdx = 0) {
  const sz = 512;
  const cx = 256;
  const cy = 256;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeRng(202641 + variantIdx * 7919);

  // 老橡木拼板底色与竖向木纹
  ctx.fillStyle = '#c4a47b';
  ctx.fillRect(0, 0, sz, sz);
  const plankCount = 5;
  const pw = sz / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const shade = (p % 2 === 0) ? 'rgba(142, 102, 62, 0.14)' : 'rgba(225, 198, 158, 0.12)';
    ctx.fillStyle = shade;
    ctx.fillRect(p * pw, 0, pw, sz);
    // 细腻年轮木纤维
    ctx.strokeStyle = 'rgba(92, 62, 34, 0.15)';
    ctx.lineWidth = 1.6;
    for (let gx = p * pw + 8; gx < (p + 1) * pw - 4; gx += 11) {
      ctx.beginPath();
      for (let y = 0; y <= sz; y += 32) {
        const ox = gx + Math.sin(y * 0.022 + p * 1.4 + variantIdx) * 3.5;
        if (y === 0) ctx.moveTo(ox, y);
        else ctx.lineTo(ox, y);
      }
      ctx.stroke();
    }
    // 拼板暗缝
    if (p > 0) {
      ctx.fillStyle = 'rgba(42, 26, 14, 0.42)';
      ctx.fillRect(p * pw - 1.5, 0, 3, sz);
    }
  }

  // 经典皇家演武彩绘靶环（叠加半透明彩漆以透出底层真实木纹）
  const rings = [
    [244, 'rgba(56, 38, 24, 0.92)'],
    [216, 'rgba(236, 240, 246, 0.88)'],
    [166, 'rgba(26, 68, 174, 0.86)'],
    [114, 'rgba(246, 248, 252, 0.90)'],
    [62,  'rgba(196, 38, 38, 0.88)'],
    [22,  'rgba(244, 212, 118, 0.94)'],
  ];
  rings.forEach(([r, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // 轻微实木旧化刷纹
  ctx.strokeStyle = 'rgba(130, 96, 60, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const x = rng() * sz;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (rng() - 0.5) * 14, sz);
    ctx.stroke();
  }

  // 差异化霜裂剑痕（精准画在木靶表面：露白木茬 + 深凿刃口 + 淡蓝白凝霜边缘）
  const slashPatterns = [
    [
      [138, 174, 342, 294, 7.5],
      [318, 148, 212, 342, 5.2],
    ],
    [
      [152, 308, 362, 186, 8.0],
      [194, 152, 298, 276, 4.8],
    ],
    [
      [142, 224, 356, 266, 7.2],
      [284, 134, 228, 356, 5.6],
    ],
  ];
  const slashes = slashPatterns[variantIdx % slashPatterns.length];
  slashes.forEach(([x0, y0, x1, y1, width]) => {
    // 霜花外晕
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 232, 255, 0.46)';
    ctx.lineCap = 'round';
    ctx.lineWidth = width * 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    // 崩裂浅木茬缘
    ctx.strokeStyle = 'rgba(232, 214, 184, 0.85)';
    ctx.lineWidth = width * 1.15;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    // 深凿刃槽
    ctx.strokeStyle = 'rgba(42, 24, 12, 0.86)';
    ctx.lineWidth = width * 0.48;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    // 刃口细白冰晶霜花纹
    ctx.strokeStyle = 'rgba(238, 250, 255, 0.90)';
    ctx.lineWidth = 1.6;
    const steps = 6;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const mx = x0 + (x1 - x0) * t;
      const my = y0 + (y1 - y0) * t;
      const ang = Math.atan2(y1 - y0, x1 - x0) + (s % 2 === 0 ? 1.1 : -1.1);
      const fl = 8 + rng() * 10;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + Math.cos(ang) * fl, my + Math.sin(ang) * fl);
      ctx.stroke();
    }
    ctx.restore();
  });

  // 差异化箭矢穿透孔洞与木刺边缘
  const holeCounts = 5 + variantIdx;
  for (let h = 0; h < holeCounts; h++) {
    const ang = rng() * Math.PI * 2;
    const rad = 24 + rng() * 142;
    const hx = cx + Math.cos(ang) * rad;
    const hy = cy + Math.sin(ang) * rad;
    const hr = 4.2 + rng() * 3.0;
    ctx.fillStyle = 'rgba(224, 200, 165, 0.82)';
    ctx.beginPath();
    ctx.arc(hx, hy, hr + 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#23160d';
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 外缘包铁铆钉装饰点
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rx = cx + Math.cos(a) * 230;
    const ry = cy + Math.sin(a) * 230;
    ctx.fillStyle = '#536072';
    ctx.beginPath();
    ctx.arc(rx, ry, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(rx - 1.5, ry - 1.5, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 5. 魔法冰靶三套差异化高清霜晶雪花纹理（512×512：独立冰面辐射裂纹网 + 晶面缺口 + 霜蚀雾斑） */
function createIceTargetCrystalTexture(THREE, tracker, variantIdx = 0) {
  const sz = 512;
  const cx = 256;
  const cy = 256;
  const c = makeCanvas(sz, sz);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeRng(202677 + variantIdx * 4391);

  ctx.clearRect(0, 0, sz, sz);

  // 通透冰晶折射底盘（三座靶面带微差冷蓝/冰青色阶，绝不千篇一律）
  const tintPalette = [
    ['rgba(242, 251, 255, 0.94)', 'rgba(170, 230, 255, 0.74)', 'rgba(72, 186, 245, 0.48)'],
    ['rgba(236, 249, 255, 0.95)', 'rgba(148, 218, 255, 0.78)', 'rgba(56, 166, 238, 0.54)'],
    ['rgba(240, 252, 255, 0.93)', 'rgba(162, 234, 250, 0.72)', 'rgba(66, 194, 240, 0.46)'],
  ][variantIdx % 3];

  const discGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 236);
  discGrad.addColorStop(0.0, tintPalette[0]);
  discGrad.addColorStop(0.24, tintPalette[1]);
  discGrad.addColorStop(0.62, tintPalette[2]);
  discGrad.addColorStop(0.88, 'rgba(154, 224, 255, 0.74)');
  discGrad.addColorStop(1.0, 'rgba(186, 236, 255, 0.0)');
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 238, 0, Math.PI * 2);
  ctx.fill();

  // 12 道冰晶折射棱面扇区高光
  ctx.save();
  ctx.translate(cx, cy);
  const facetRot = [0.0, 0.24, -0.18][variantIdx % 3];
  ctx.rotate(facetRot);
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2;
    const a1 = ((i + 1) / 12) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.16)' : 'rgba(42, 154, 232, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 218, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  // 双层冰霜星环与细刻符文刻度
  ctx.strokeStyle = 'rgba(240, 250, 255, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 198, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(186, 234, 255, 0.75)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, 152, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 繁复六瓣冰晶雪花枝杈
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i / 6) * Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 5.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -190);
    ctx.stroke();

    [[72, 34, 0.64], [122, 42, 0.58], [160, 24, 0.55]].forEach(([dist, blen, ang]) => {
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(0, -dist);
      ctx.lineTo(Math.sin(ang) * blen, -dist - Math.cos(ang) * blen);
      ctx.moveTo(0, -dist);
      ctx.lineTo(-Math.sin(ang) * blen, -dist - Math.cos(ang) * blen);
      ctx.stroke();
    });

    ctx.fillStyle = 'rgba(244, 252, 255, 0.95)';
    ctx.beginPath();
    ctx.moveTo(0, -212);
    ctx.lineTo(10, -194);
    ctx.lineTo(0, -176);
    ctx.lineTo(-10, -194);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 差异化战损冰面撞击裂纹网（0: 左上偏心星裂 / 1: 中心重击放射霜裂 / 2: 右下斜劈龟裂）
  const impactCenters = [
    [-64, -52, 7],
    [18, -14, 9],
    [58, 48, 8],
  ];
  const [ix, iy, rayCnt] = impactCenters[variantIdx % 3];
  // 撞击霜白核点与碎冰内圈
  const impGrad = ctx.createRadialGradient(ix, iy, 2, ix, iy, 54);
  impGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.88)');
  impGrad.addColorStop(0.45, 'rgba(186, 236, 255, 0.42)');
  impGrad.addColorStop(1.0, 'rgba(186, 236, 255, 0)');
  ctx.fillStyle = impGrad;
  ctx.beginPath();
  ctx.arc(ix, iy, 54, 0, Math.PI * 2);
  ctx.fill();

  for (let r = 0; r < rayCnt; r++) {
    const baseA = (r / rayCnt) * Math.PI * 2 + (rng() - 0.5) * 0.45;
    const len = 82 + rng() * 96;
    const segs = 4;
    // 深蓝暗裂影线 + 亮白折射裂纹双线描绘
    let px = ix;
    let py = iy;
    const pts = [[px, py]];
    for (let s = 1; s <= segs; s++) {
      const a = baseA + (rng() - 0.5) * 0.34;
      const step = len / segs;
      px += Math.cos(a) * step;
      py += Math.sin(a) * step;
      if (Math.hypot(px, py) > 218) {
        const k = 216 / Math.hypot(px, py);
        px *= k;
        py *= k;
      }
      pts.push([px, py]);
    }
    ctx.strokeStyle = 'rgba(14, 62, 128, 0.62)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    pts.forEach(([x, y], pi) => (pi === 0 ? ctx.moveTo(x + 1.4, y + 1.4) : ctx.lineTo(x + 1.4, y + 1.4)));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248, 253, 255, 0.94)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    pts.forEach(([x, y], pi) => (pi === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();

    // 二级分叉细裂纹
    if (pts.length > 2) {
      const [bx, by] = pts[2];
      const ba = baseA + (r % 2 === 0 ? 0.72 : -0.72);
      const bl = 34 + rng() * 32;
      ctx.strokeStyle = 'rgba(224, 246, 255, 0.82)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(ba) * bl, by + Math.sin(ba) * bl);
      ctx.stroke();
    }
  }

  // 边缘差异化碎冰小缺口（模拟实射崩碎的边沿）
  const chipAngles = [
    [-2.45, 0.42],
    [0.08, -1.95],
    [0.85, -2.85],
  ][variantIdx % 3];
  ctx.globalCompositeOperation = 'destination-out';
  chipAngles.forEach((ca) => {
    const ex = Math.cos(ca) * 224;
    const ey = Math.sin(ca) * 224;
    ctx.fillStyle = 'rgba(0,0,0,0.88)';
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex + Math.cos(ca + 0.35) * 34, ey + Math.sin(ca + 0.35) * 34);
    ctx.lineTo(ex - Math.cos(ca) * 26, ey - Math.sin(ca) * 26);
    ctx.lineTo(ex + Math.cos(ca - 0.35) * 34, ey + Math.sin(ca - 0.35) * 34);
    ctx.closePath();
    ctx.fill();
  });
  ctx.globalCompositeOperation = 'source-over';

  // 中心六芒冰星靶心
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rad = i % 2 === 0 ? 44 : 19;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 6. 左侧蓝鸢盾（Heater Shield）高清纹章战损贴图（皇家蓝烤漆 + 维斯特利亚百合盾徽 + 战损划痕） */
function createHeaterShieldTexture(THREE, tracker) {
  const sz = 512;
  const c = makeCanvas(sz, sz);
  if (!c) return { map: null, bumpMap: null };
  const ctx = c.getContext('2d');
  if (!ctx) return { map: null, bumpMap: null };
  const rng = makeRng(202688);

  // 皇家深海蓝烤漆基底（带顶部受光渐变与边角微暗旧化）
  const bg = ctx.createRadialGradient(sz * 0.5, sz * 0.34, 24, sz * 0.5, sz * 0.50, sz * 0.62);
  bg.addColorStop(0.0, '#2358c8');
  bg.addColorStop(0.55, '#163f9e');
  bg.addColorStop(1.0, '#0d2666');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, sz, sz);

  // 细微金属烤漆拉丝与木盾蒙皮纤维底纹
  for (let y = 0; y < sz; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255, 255, 255, 0.025)' : 'rgba(6, 14, 38, 0.04)';
    ctx.fillRect(0, y, sz, 1.5);
  }

  // 香槟金双道内框边线与四叶角纹
  ctx.strokeStyle = 'rgba(226, 192, 108, 0.82)';
  ctx.lineWidth = 7;
  ctx.strokeRect(30, 30, sz - 60, sz - 60);
  ctx.strokeStyle = 'rgba(244, 224, 158, 0.52)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(46, 46, sz - 92, sz - 92);

  // 居中银白+香槟金十字衬带（精致骑士礼仪比例）
  ctx.fillStyle = 'rgba(218, 232, 248, 0.24)';
  ctx.fillRect(sz * 0.5 - 24, 36, 48, sz - 72);
  ctx.fillRect(36, sz * 0.38 - 22, sz - 72, 44);
  ctx.strokeStyle = 'rgba(226, 192, 108, 0.68)';
  ctx.lineWidth = 3;
  ctx.strokeRect(sz * 0.5 - 24, 36, 48, sz - 72);
  ctx.strokeRect(36, sz * 0.38 - 22, sz - 72, 44);

  // 维斯特利亚百合（Fleur-de-lis）小盾徽（银白主瓣 + 香槟金束环与花蕊）
  const cx = sz * 0.5;
  const cy = sz * 0.44;
  ctx.save();
  ctx.translate(cx, cy);
  // 内嵌皇家小菱盾衬底
  ctx.fillStyle = 'rgba(13, 36, 98, 0.82)';
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.lineTo(94, -36);
  ctx.lineTo(72, 64);
  ctx.lineTo(0, 128);
  ctx.lineTo(-72, 64);
  ctx.lineTo(-94, -36);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e4c270';
  ctx.lineWidth = 5;
  ctx.stroke();

  // 中央挺拔百合主瓣
  const drawPetal = () => {
    ctx.beginPath();
    ctx.moveTo(0, -92);
    ctx.bezierCurveTo(26, -54, 24, -10, 10, 26);
    ctx.lineTo(-10, 26);
    ctx.bezierCurveTo(-24, -10, -26, -54, 0, -92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  ctx.fillStyle = '#f1f7ff';
  ctx.strokeStyle = '#d8b263';
  ctx.lineWidth = 3.2;
  drawPetal();

  // 左右外卷优雅百合侧瓣
  [-1, 1].forEach((s) => {
    ctx.beginPath();
    ctx.moveTo(s * 10, 24);
    ctx.bezierCurveTo(s * 42, 8, s * 76, -18, s * 64, -56);
    ctx.bezierCurveTo(s * 54, -76, s * 32, -62, s * 36, -42);
    ctx.bezierCurveTo(s * 40, -26, s * 22, -8, s * 10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 下垂花萼尖
    ctx.beginPath();
    ctx.moveTo(s * 9, 42);
    ctx.quadraticCurveTo(s * 34, 58, s * 28, 86);
    ctx.quadraticCurveTo(s * 14, 72, s * 6, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // 底部花茎尖与香槟金束花腰带
  ctx.beginPath();
  ctx.moveTo(-10, 42);
  ctx.lineTo(10, 42);
  ctx.lineTo(0, 96);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e5c16a';
  ctx.fillRect(-34, 24, 68, 16);
  ctx.strokeStyle = '#8b6a28';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(-34, 24, 68, 16);
  ctx.restore();

  // 真实演武剑劈划痕与磨损露铁斑痕
  const scratches = [
    [98, 128, 224, 198, 4.2],
    [310, 140, 412, 232, 3.6],
    [134, 344, 266, 396, 3.4],
    [296, 304, 386, 358, 2.8],
    [146, 222, 188, 274, 2.4],
  ];
  scratches.forEach(([x0, y0, x1, y1, lw]) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(10, 18, 38, 0.72)';
    ctx.lineWidth = lw + 1.8;
    ctx.beginPath();
    ctx.moveTo(x0 + 1.5, y0 + 2);
    ctx.lineTo(x1 + 1.5, y1 + 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(206, 218, 234, 0.85)';
    ctx.lineWidth = lw * 0.72;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  });

  // 边缘轻度实战磕碰微斑
  for (let i = 0; i < 65; i++) {
    const ex = rng() * sz;
    const ey = rng() * sz;
    const edgeDist = Math.min(ex, sz - ex, ey, sz - ey);
    if (edgeDist < 68) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(182, 198, 218, 0.24)' : 'rgba(12, 20, 42, 0.28)';
      ctx.beginPath();
      ctx.arc(ex, ey, 1.5 + rng() * 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const mapTex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = 8;
  mapTex.needsUpdate = true;

  // 同步划痕与盾徽浮雕凹凸贴图
  const bc = makeCanvas(256, 256);
  let bumpTex = null;
  if (bc) {
    const bCtx = bc.getContext('2d');
    if (bCtx) {
      bCtx.fillStyle = '#808080';
      bCtx.fillRect(0, 0, 256, 256);
      bCtx.fillStyle = '#b4b4b4';
      bCtx.fillRect(128 - 12, 18, 24, 220);
      bCtx.fillRect(18, 97 - 11, 220, 22);
      scratches.forEach(([x0, y0, x1, y1, lw]) => {
        bCtx.strokeStyle = '#383838';
        bCtx.lineWidth = lw * 0.6;
        bCtx.beginPath();
        bCtx.moveTo(x0 * 0.5, y0 * 0.5);
        bCtx.lineTo(x1 * 0.5, y1 * 0.5);
        bCtx.stroke();
      });
      bumpTex = new THREE.CanvasTexture(bc);
      bumpTex.needsUpdate = true;
      tracker.tex(bumpTex);
    }
  }
  return { map: tracker.tex(mapTex), bumpMap: bumpTex };
}

/** 7. 粗糙麻布织纹贴图与法线凹凸（供左侧帆布沙袋与稻草人躯干使用，告别单色塑料筒） */
function createBurlapFabricTexture(THREE, tracker) {
  const sz = 256;
  const c = makeCanvas(sz, sz);
  const bc = makeCanvas(sz, sz);
  if (!c) return { map: null, bumpMap: null };
  const ctx = c.getContext('2d');
  if (!ctx) return { map: null, bumpMap: null };
  const rng = makeRng(202655);

  ctx.fillStyle = '#977b58';
  ctx.fillRect(0, 0, sz, sz);

  // 粗麻布十字经纬交织纹理
  const step = 4;
  for (let y = 0; y < sz; y += step) {
    const shade = (rng() - 0.5) * 20;
    ctx.fillStyle = `rgb(${Math.round(150 + shade)}, ${Math.round(123 + shade * 0.85)}, ${Math.round(88 + shade * 0.7)})`;
    ctx.fillRect(0, y, sz, step - 1);
  }
  for (let x = 0; x < sz; x += step) {
    const shade = (rng() - 0.5) * 22;
    ctx.fillStyle = `rgba(${Math.round(138 + shade)}, ${Math.round(110 + shade * 0.85)}, ${Math.round(76 + shade * 0.7)}, 0.52)`;
    ctx.fillRect(x, 0, step - 1, sz);
  }
  // 编织暗孔点阵与杂麻纤维丝
  for (let y = 0; y < sz; y += step) {
    for (let x = 0; x < sz; x += step) {
      if (((x + y) / step) % 2 === 0) {
        ctx.fillStyle = 'rgba(54, 38, 22, 0.24)';
        ctx.fillRect(x + 2, y + 2, 1.8, 1.8);
      } else {
        ctx.fillStyle = 'rgba(226, 204, 168, 0.16)';
        ctx.fillRect(x, y, 2, 1.5);
      }
    }
  }
  // 缝合针脚竖线与局部旧化暗尘斑
  for (let i = 0; i < 16; i++) {
    const px = rng() * sz;
    const py = rng() * sz;
    const pr = 18 + rng() * 34;
    const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(72, 52, 32, 0.18)' : 'rgba(218, 198, 164, 0.14)');
    g.addColorStop(1, 'rgba(140, 114, 80, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(56, 36, 18, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(sz * 0.5, 0);
  ctx.lineTo(sz * 0.5, sz);
  ctx.stroke();
  ctx.setLineDash([]);

  const mapTex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.wrapS = THREE.RepeatWrapping;
  mapTex.wrapT = THREE.RepeatWrapping;
  mapTex.repeat.set(2.5, 2.0);
  mapTex.anisotropy = 4;
  mapTex.needsUpdate = true;

  let bumpTex = null;
  if (bc) {
    const bCtx = bc.getContext('2d');
    if (bCtx) {
      bCtx.fillStyle = '#787878';
      bCtx.fillRect(0, 0, sz, sz);
      for (let y = 0; y < sz; y += step) {
        bCtx.fillStyle = '#a8a8a8';
        bCtx.fillRect(0, y, sz, 2);
      }
      for (let x = 0; x < sz; x += step) {
        bCtx.fillStyle = 'rgba(190,190,190,0.45)';
        bCtx.fillRect(x, 0, 2, sz);
        for (let y = 0; y < sz; y += step) {
          if (((x + y) / step) % 2 === 0) {
            bCtx.fillStyle = '#383838';
            bCtx.fillRect(x + 2, y + 2, 2, 2);
          }
        }
      }
      bumpTex = new THREE.CanvasTexture(bc);
      bumpTex.wrapS = THREE.RepeatWrapping;
      bumpTex.wrapT = THREE.RepeatWrapping;
      bumpTex.repeat.set(2.5, 2.0);
      bumpTex.needsUpdate = true;
      tracker.tex(bumpTex);
    }
  }
  return { map: tracker.tex(mapTex), bumpMap: bumpTex };
}

/** GLSL 4：悬浮魔法冰靶冰晶折射与焦散流光盘着色器 */
function createIceTargetPaneMaterial(THREE, tracker, crystalTex, phaseOffset = 0) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: crystalTex },
      uTime: { value: 0 },
      uPhase: { value: phaseOffset },
      uPulse: { value: 1.0 },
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
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uPhase;
      uniform float uPulse;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        if (tex.a < 0.02) discard;
        vec3 V = normalize(vViewPos);
        float rim = pow(1.0 - abs(dot(normalize(vNormalV), V)), 1.6);
        vec2 p = (vUv - 0.5) * 2.0;
        float sweep = exp(-pow((p.x * 0.72 + p.y * 0.68) - sin(uTime * 1.45 + uPhase) * 1.15, 2.0) * 14.0);
        float sparkle = pow(0.5 + 0.5 * sin(atan(p.y, p.x) * 6.0 + uTime * 2.2 + uPhase), 4.0) * 0.25;
        vec3 frostCol = mix(vec3(0.45, 0.84, 1.0), vec3(0.95, 0.99, 1.0), clamp(tex.r * 0.8 + rim * 0.45 + sweep * 0.55, 0.0, 1.0));
        vec3 col = tex.rgb * (0.95 + uPulse * 0.25) + frostCol * (sweep * 0.42 + rim * 0.35 + sparkle);
        gl_FragColor = vec4(col, clamp(tex.a * 0.92, 0.0, 0.96));
      }
    `,
  }));
}

/* ============================================================================
 * 场景定制 GLSL ShaderMaterial 构建器（高规格自定义着色器）
 * ============================================================================ */

/** GLSL 2：右侧「演武凝神晶碑」呼吸符文光柱（旋转符文带 + Fresnel 柔边 + 靠近感应） */
function createMonolithBeamMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uProximity: { value: 0 },
      uColorA: { value: new THREE.Color(0x38bdf8) },
      uColorB: { value: new THREE.Color(0xe0f2fe) },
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
      uniform float uProximity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec3 V = normalize(vViewPos);
        float rim = pow(1.0 - abs(dot(normalize(vNormalV), V)), 1.45);
        float core = pow(abs(dot(normalize(vNormalV), V)), 1.2);
        float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.62, vUv.y);
        float helixA = smoothstep(0.76, 0.96, sin(vUv.x * 18.8495 + vUv.y * 16.0 - uTime * (2.6 + uProximity * 2.2)));
        float helixB = smoothstep(0.82, 0.98, sin(vUv.x * 12.5663 - vUv.y * 22.0 + uTime * 2.0));
        float pulse = 0.72 + 0.28 * sin(uTime * (2.2 + uProximity * 2.5) - vUv.y * 6.0);
        float energy = (core * 0.36 + rim * 0.55 + helixA * 0.65 + helixB * 0.45) * vFade * pulse;
        float boost = 0.48 + uProximity * 0.58;
        vec3 col = mix(uColorA, uColorB, clamp(helixA * 0.7 + rim * 0.4, 0.0, 1.0));
        gl_FragColor = vec4(col * (1.0 + uProximity * 0.45), clamp(energy * boost, 0.0, 0.92));
      }
    `,
  }));
}

/** GLSL 3：拔剑挥斩「弯月风压剑气光弧」着色器 */
function createSwordSlashMaterial(THREE, tracker) {
  return tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uProgress: { value: 1.0 },
      uTime: { value: 0.0 },
      uEdgeColor: { value: new THREE.Color(0xf0f9ff) },
      uWindColor: { value: new THREE.Color(0x5fd4ff) },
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
      uniform vec3 uEdgeColor;
      uniform vec3 uWindColor;
      varying vec2 vUv;
      void main() {
        // 弯月形状遮罩：外缘锋利、内缘渐柔、两端尖削
        float radial = smoothstep(0.0, 0.26, vUv.y) * smoothstep(1.0, 0.48, vUv.y);
        float tipFade = sin(vUv.x * 3.14159265);
        float streaks = 0.72 + 0.28 * sin(vUv.x * 28.0 - uTime * 18.0) * sin(vUv.y * 16.0);
        float sweep = smoothstep(uProgress - 0.55, uProgress + 0.08, vUv.x + 0.35);
        float fadeOut = 1.0 - smoothstep(0.55, 1.0, uProgress);
        float alpha = radial * pow(max(tipFade, 0.0), 0.7) * streaks * sweep * fadeOut;
        vec3 col = mix(uWindColor, uEdgeColor, smoothstep(0.35, 0.92, vUv.y));
        gl_FragColor = vec4(col * 1.45, clamp(alpha * 1.25, 0.0, 0.96));
      }
    `,
  }));
}

/* ============================================================================
 * 主场景构建函数 buildScene(THREE, ctx)
 * ============================================================================ */

export function buildScene(THREE, ctx) {
  const { H, worldTex, texLib, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();

  // 安全读取共享 PBR 纹理通道（可选链兜底，共享贴图绝不写入 tracker.tex）
  const cloneTiledTex = (srcTex, rx = 1, ry = 1) => {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if ('SRGBColorSpace' in THREE && srcTex.colorSpace) {
      t.colorSpace = srcTex.colorSpace;
    }
    t.needsUpdate = true;
    return tracker.tex(t);
  };
  const extractBaseTex = (raw) => (
    raw && typeof raw.clone === 'function'
      ? raw
      : (raw?.map && typeof raw.map.clone === 'function' ? raw.map : null)
  );
  const safePbr = (kind) => (typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null) || {};
  const ashlarPbr = safePbr('ashlar');
  const marblePbr = safePbr('marble');
  const walnutPbr = safePbr('walnut');
  const cobblePbr = safePbr('cobble');
  const ironPbr = safePbr('iron');
  const stoneNormFallback = texLib?.courtyardStone?.normalMap || null;

  const carvedMarbleRaw = worldTex?.carvedMarble?.() || null;
  const carvedLimestoneRaw = worldTex?.carvedLimestone?.() || carvedMarbleRaw;
  const carvedMarbleBase = extractBaseTex(carvedMarbleRaw) || extractBaseTex(carvedLimestoneRaw);
  const carvedLimestoneBase = extractBaseTex(carvedLimestoneRaw) || carvedMarbleBase;
  const carvedMarbleNormSrc = carvedMarbleRaw?.userData?.normalMap || carvedMarbleRaw?.normalMap || worldTex?.normals?.marble || marblePbr?.normalMap || null;
  const carvedMarbleRoughSrc = carvedMarbleRaw?.userData?.roughnessMap || carvedMarbleRaw?.roughnessMap || worldTex?.roughness?.marble || marblePbr?.roughnessMap || null;
  const carvedLimestoneNormSrc = carvedLimestoneRaw?.userData?.normalMap || carvedLimestoneRaw?.normalMap || carvedMarbleNormSrc;
  const carvedLimestoneRoughSrc = carvedLimestoneRaw?.userData?.roughnessMap || carvedLimestoneRaw?.roughnessMap || carvedMarbleRoughSrc;

  const carvedStoneProps = (kind, rx = 2, ry = 2, normalScale = 0.34) => {
    const isLimestone = kind === 'limestone';
    const mapSrc = isLimestone ? carvedLimestoneBase : carvedMarbleBase;
    const normSrc = isLimestone ? carvedLimestoneNormSrc : carvedMarbleNormSrc;
    const roughSrc = isLimestone ? carvedLimestoneRoughSrc : carvedMarbleRoughSrc;
    const out = {};
    const m = cloneTiledTex(mapSrc, rx, ry);
    if (m) out.map = m;
    const n = cloneTiledTex(normSrc, rx, ry);
    if (n) {
      out.normalMap = n;
      out.normalScale = new THREE.Vector2(normalScale, normalScale);
    }
    const r = cloneTiledTex(roughSrc, rx, ry);
    if (r) out.roughnessMap = r;
    return out;
  };

  const pbrProps = (pbr, { normalScale = 0.55, useRoughness = true, fallbackNorm = null } = {}) => {
    const out = {};
    const nm = pbr?.normalMap || fallbackNorm;
    if (nm) {
      out.normalMap = nm;
      out.normalScale = new THREE.Vector2(normalScale, normalScale);
    }
    if (useRoughness && pbr?.roughnessMap) {
      out.roughnessMap = pbr.roughnessMap;
    }
    return out;
  };

  // 共享通用材质（全由 tracker 托管回收，拱柱/立柱墩/压顶/壁龛柱框统一采用纯净整石雕刻石灰石与雪瓷大理石 PBR，杜绝 roughness×roughnessMap 叠乘发亮）
  const porcelainMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfe7f2,
    ...carvedStoneProps('limestone', 2, 2, 0.36),
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.42,
  }));
  const porcelainTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeef4fb,
    ...carvedStoneProps('marble', 2, 2, 0.32),
    roughness: 0.86,
    metalness: 0.03,
    envMapIntensity: 0.48,
  }));
  const nicheRecessMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b8da6,
    ...carvedStoneProps('limestone', 1.5, 1.5, 0.40),
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.40,
  }));
  const quoinStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd2deee,
    ...carvedStoneProps('limestone', 1.5, 1.5, 0.38),
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.42,
  }));
  const darkWalnutMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5a3b25,
    map: worldTex?.woodPlanks?.('dark')?.map || null,
    ...pbrProps(walnutPbr, { normalScale: 0.58 }),
    roughness: 0.74,
    metalness: 0.05,
  }));
  const warmWoodMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8b623f,
    map: worldTex?.woodPlanks?.('warm')?.map || null,
    ...pbrProps(walnutPbr, { normalScale: 0.48 }),
    roughness: 0.68,
  }));
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1f2733,
    ...pbrProps(ironPbr, { normalScale: 0.42 }),
    roughness: 0.36,
    metalness: 0.86,
  }));
  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8b263,
    ...pbrProps(ironPbr, { normalScale: 0.25 }),
    roughness: 0.3,
    metalness: 0.86,
  }));
  const silverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe6f4,
    ...pbrProps(ironPbr, { normalScale: 0.2 }),
    roughness: 0.22,
    metalness: 0.88,
  }));
  const royalBlueMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1658eb,
    roughness: 0.42,
    metalness: 0.2,
  }));
  const slateRoofTex = worldTex?.slateRoof?.('#243b67') || null;
  const slateRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x263c66,
    map: slateRoofTex,
    ...(slateRoofTex?.userData?.normalMap
      ? { normalMap: slateRoofTex.userData.normalMap, normalScale: new THREE.Vector2(0.52, 0.52) }
      : pbrProps(marblePbr, { normalScale: 0.32 })),
    ...(slateRoofTex?.userData?.roughnessMap ? { roughnessMap: slateRoofTex.userData.roughnessMap } : {}),
    roughness: 0.58,
    metalness: 0.16,
  }));
  const hempRopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb69567,
    ...pbrProps(walnutPbr, { normalScale: 0.68 }),
    roughness: 0.94,
    metalness: 0.02,
  }));
  const leatherWrapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2316,
    roughness: 0.62,
    metalness: 0.12,
  }));

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 地面三层铺装：哑光干白砂 PBR 地坪 + 统一倒角石边 + 霜雪草甸过渡坡
   * -------------------------------------------------------------------------- */
  const sandSuite = createSandArenaTexture(THREE, tracker);
  const sandMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: sandSuite.map,
    ...(sandSuite.normalMap ? { normalMap: sandSuite.normalMap, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    ...(sandSuite.roughnessMap ? { roughnessMap: sandSuite.roughnessMap } : {}),
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.34,
  }));
  const sandGround = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(40, 10.6)), sandMat);
  sandGround.name = 'training_sand_ground';
  sandGround.rotation.x = -Math.PI * 0.5;
  sandGround.position.set(0, 0, -0.4);
  sandGround.receiveShadow = true;
  // 干砂地坪哨兵：阻止引擎对干燥砂地自动挂载砖缝湿光膜（仅在雨天由下方 sandMat 与水洼控制湿润）
  sandGround.userData.isWetGroundOverlay = true;
  sandGround.userData.isWetGroundSheenOverlay = true;
  group.add(sandGround);

  // 外围霜雪草甸过渡地坪（从覆霜冬绿草坡无痕淡入远方雪堡山麓，告别生硬深绿纸板感）
  const frostMeadowSuite = createFrostMeadowGroundTexture(THREE, tracker);
  const lawnMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: frostMeadowSuite.map,
    color: frostMeadowSuite.map ? 0xffffff : 0x7a9182,
    roughness: 0.94,
    metalness: 0.02,
  }));
  const outerGroundShape = new THREE.Shape();
  outerGroundShape.moveTo(-65, -44);
  outerGroundShape.lineTo(65, -44);
  outerGroundShape.lineTo(65, 44);
  outerGroundShape.lineTo(-65, 44);
  outerGroundShape.closePath();
  // 中央为砂地演武场（世界 x∈[-20,20], z∈[-5.7,4.9] -> 局部 y∈[-20.9,-10.3]）精准挖空，抬平至 y=0 零 Z-fighting
  const sandCutout = new THREE.Path();
  sandCutout.moveTo(-20.0, -20.9);
  sandCutout.lineTo(20.0, -20.9);
  sandCutout.lineTo(20.0, -10.3);
  sandCutout.lineTo(-20.0, -10.3);
  sandCutout.closePath();
  outerGroundShape.holes.push(sandCutout);
  const outerGroundGeo = tracker.geo(new THREE.ShapeGeometry(outerGroundShape, 1));
  const ogPos = outerGroundGeo.attributes.position;
  const ogUv = outerGroundGeo.attributes.uv;
  if (ogPos && ogUv) {
    for (let i = 0; i < ogPos.count; i++) {
      ogUv.setXY(i, (ogPos.getX(i) + 65) / 130, (ogPos.getY(i) + 44) / 88);
    }
    ogUv.needsUpdate = true;
  }
  const outerGround = new THREE.Mesh(outerGroundGeo, lawnMat);
  outerGround.rotation.x = -Math.PI * 0.5;
  outerGround.position.set(0, 0, -16);
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // 演武场南北统一倒角整石压顶地边（和谐一体斜角青灰石灰石，彻底告别斑马条纹叠加）
  const curbShape = new THREE.Shape();
  curbShape.moveTo(-0.30, 0);
  curbShape.lineTo(0.30, 0);
  curbShape.lineTo(0.30, 0.08);
  curbShape.lineTo(0.22, 0.145);
  curbShape.lineTo(-0.22, 0.145);
  curbShape.lineTo(-0.30, 0.08);
  curbShape.closePath();
  const curbGeo = tracker.geo(new THREE.ExtrudeGeometry(curbShape, {
    depth: 40.8,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
  }));
  curbGeo.rotateY(Math.PI * 0.5);
  curbGeo.translate(-20.4, 0, 0);

  const arenaCurbSuite = createArenaCurbStoneSuite(THREE, tracker);
  const arenaCurbStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: arenaCurbSuite.map ? 0xf2f6fb : 0xd2deee,
    ...(arenaCurbSuite.map ? { map: arenaCurbSuite.map } : {}),
    ...(arenaCurbSuite.normalMap ? { normalMap: arenaCurbSuite.normalMap, normalScale: new THREE.Vector2(0.92, 0.92) } : {}),
    ...(arenaCurbSuite.roughnessMap ? { roughnessMap: arenaCurbSuite.roughnessMap } : {}),
    roughness: arenaCurbSuite.roughnessMap ? 1.0 : 0.80,
    metalness: 0.01,
    envMapIntensity: 0.38,
  }));

  const curbFront = new THREE.Mesh(curbGeo, arenaCurbStoneMat);
  curbFront.position.set(0, 0, 4.95);
  curbFront.receiveShadow = true;
  const curbBack = new THREE.Mesh(curbGeo, arenaCurbStoneMat);
  curbBack.position.set(0, 0.01, -5.65);
  curbBack.receiveShadow = true;
  group.add(curbFront, curbBack);

  // 外缘南北碎石石板铺装带：严格按 44×2.2m 世界比例 18×1 平铺克隆 + 专属 0.68–0.88 哑光颗粒粗糙度贴图（彻底零塑料反光）
  const wetCobbleSrc = worldTex?.wetCobble?.() || null;
  const gravelMap = cloneTiledTex(wetCobbleSrc?.map || null, 18, 1.0);
  const gravelNorm = cloneTiledTex(wetCobbleSrc?.normalMap || cobblePbr?.normalMap || stoneNormFallback, 18, 1.0);
  const courtyardPavingRough = createCourtyardPavingRoughnessMap(THREE, tracker, { repeatX: 18, repeatY: 1.0, seed: 202819 });
  const gravelRough = courtyardPavingRough || cloneTiledTex(wetCobbleSrc?.roughnessMap || cobblePbr?.roughnessMap || null, 18, 1.0);
  const gravelMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa2aca8,
    ...(gravelMap ? { map: gravelMap } : {}),
    ...(gravelNorm ? { normalMap: gravelNorm, normalScale: new THREE.Vector2(0.92, 0.92) } : {}),
    ...(gravelRough ? { roughnessMap: gravelRough } : {}),
    roughness: gravelRough ? 1.0 : 0.82,
    metalness: 0.01,
    envMapIntensity: 0.36,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const mossStripFront = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(44, 2.2)), gravelMat);
  mossStripFront.rotation.x = -Math.PI * 0.5;
  mossStripFront.position.set(0, 0.006, 6.2);
  const mossStripBack = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(46, 2.6)), gravelMat);
  mossStripBack.rotation.x = -Math.PI * 0.5;
  mossStripBack.position.set(0, 0.006, -6.9);
  group.add(mossStripFront, mossStripBack);

  // 近景两侧低矮演武木桩与优雅垂坠护绳（车床雕花柱头 + 石柱础 + 锻铁箍环铆钉 + 黄铜绳环，唯一前景护栏）
  const ropeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xa68a64, roughness: 0.92 }));
  const frontPostXs = [-13.5, -9.2, -4.8, 4.8, 9.2, 13.5];
  const postPlinthGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.175, 0.13, 8));
  const postLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.106, 0.12),
    new THREE.Vector2(0.098, 0.56),
    new THREE.Vector2(0.112, 0.62),
    new THREE.Vector2(0.088, 0.67),
    new THREE.Vector2(0.104, 0.72),
    new THREE.Vector2(0.068, 0.77),
    new THREE.Vector2(0.002, 0.79),
  ], 14));
  const postCollarGeo = tracker.geo(new THREE.TorusGeometry(0.105, 0.013, 6, 16));
  const postEyeGeo = tracker.geo(new THREE.TorusGeometry(0.040, 0.010, 6, 12));
  const postKnotGeo = tracker.geo(new THREE.TorusGeometry(0.036, 0.013, 6, 10));
  frontPostXs.forEach((px) => {
    const plinth = new THREE.Mesh(postPlinthGeo, quoinStoneMat);
    plinth.position.set(px, 0.065, 4.65);
    plinth.receiveShadow = true;
    const post = new THREE.Mesh(postLatheGeo, darkWalnutMat);
    post.position.set(px, 0.04, 4.65);
    post.castShadow = true;
    const bandLow = new THREE.Mesh(postCollarGeo, ironMat);
    bandLow.rotation.x = Math.PI * 0.5;
    bandLow.position.set(px, 0.24, 4.65);
    const bandTop = new THREE.Mesh(postCollarGeo, ironMat);
    bandTop.rotation.x = Math.PI * 0.5;
    bandTop.position.set(px, 0.62, 4.65);
    const finialPin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.026, 8, 6)), brassMat);
    finialPin.position.set(px, 0.83, 4.65);
    const eyelet = new THREE.Mesh(postEyeGeo, brassMat);
    eyelet.position.set(px, 0.56, 4.65);
    const knot = new THREE.Mesh(postKnotGeo, ropeMat);
    knot.rotation.y = Math.PI * 0.5;
    knot.position.set(px, 0.56, 4.65);
    group.add(plinth, post, bandLow, bandTop, finialPin, eyelet, knot);
  });
  // 左右两侧木桩间自然垂坠的弧形麻绳（中间留出开阔视觉入口）
  [[-13.5, -9.2], [-9.2, -4.8], [4.8, 9.2], [9.2, 13.5]].forEach(([x0, x1]) => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x0, 0.56, 4.65),
      new THREE.Vector3((x0 + x1) * 0.5, 0.34, 4.68),
      new THREE.Vector3(x1, 0.56, 4.65)
    );
    const rope = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(curve, 16, 0.025, 7, false)), ropeMat);
    group.add(rope);
  });

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 环场雪瓷校场石墙：倒角石压顶 + 石拱壁龛 + 哥特立柱墩 + 铁艺卷草矛头护栏
   * -------------------------------------------------------------------------- */
  const wallGroup = new THREE.Group();
  // 主墙阶梯式花岗岩勒脚与墙体主体
  const backWallPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(37.4, 0.28, 0.72)), quoinStoneMat);
  backWallPlinth.position.set(0, 0.14, -5.55);
  backWallPlinth.receiveShadow = true;
  const backWallBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.8, 1.38, 0.54)), porcelainMat);
  backWallBase.position.set(0, 0.82, -5.55);
  backWallBase.castShadow = true;
  backWallBase.receiveShadow = true;

  // 真正倒角斜面石压顶（五边形双坡截面倒角压顶，带下方滴水线凹槽）
  const copingShape = new THREE.Shape();
  copingShape.moveTo(-0.38, 0);
  copingShape.lineTo(0.38, 0);
  copingShape.lineTo(0.38, 0.08);
  copingShape.lineTo(0.24, 0.21);
  copingShape.lineTo(-0.24, 0.21);
  copingShape.lineTo(-0.38, 0.08);
  copingShape.closePath();
  const copingGeo = tracker.geo(new THREE.ExtrudeGeometry(copingShape, {
    depth: 37.4,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 2,
  }));
  copingGeo.rotateY(Math.PI * 0.5);
  copingGeo.translate(-18.7, 1.5, -5.55);
  const backWallCoping = new THREE.Mesh(copingGeo, porcelainTrimMat);
  backWallCoping.castShadow = true;
  backWallCoping.receiveShadow = true;

  const dripCourse = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(37.1, 0.06, 0.64)), quoinStoneMat);
  dripCourse.position.set(0, 1.46, -5.55);
  wallGroup.add(backWallPlinth, backWallBase, dripCourse, backWallCoping);

  // 哥特立柱墩（带阶梯底座、克制扶壁翼、束柱棱边、外挑蓝金颈线与稳重雕石方尖宝珠顶饰）
  const pillarXs = [-18.2, -13.2, -8.2, -3.2, 1.8, 6.8, 11.8, 16.8];
  const pierBaseLowerGeo = tracker.geo(new THREE.BoxGeometry(1.12, 0.24, 1.14));
  const pierBaseUpperGeo = tracker.geo(new THREE.BoxGeometry(0.94, 0.22, 0.96));
  const pierCoreGeo = tracker.geo(new THREE.BoxGeometry(0.76, 1.82, 0.78));
  const pierShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.105, 1.78, 8));
  const pierButtressGeo = tracker.geo(new THREE.BoxGeometry(0.36, 1.28, 0.22));
  const pierButtressCapGeo = tracker.geo(new THREE.BoxGeometry(0.38, 0.11, 0.28));
  const pierBlueBandGeo = tracker.geo(new THREE.BoxGeometry(0.84, 0.075, 0.86));
  const pierGoldBandGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.042, 0.90));
  const pierNeckGeo = tracker.geo(new THREE.BoxGeometry(0.88, 0.12, 0.9));
  const pierCorniceGeo = tracker.geo(new THREE.BoxGeometry(1.06, 0.18, 1.08));
  // 稳重雕花石阶四棱覆帽 + 车床基座颈 + 皇家石雕金箍宝珠（完全落座零悬空）
  const pierPyramidCapGeo = tracker.geo(new THREE.CylinderGeometry(0.15, 0.44, 0.24, 4));
  const pierOrbNeckGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.15, 0.0),
    new THREE.Vector2(0.13, 0.05),
    new THREE.Vector2(0.09, 0.10),
    new THREE.Vector2(0.12, 0.14),
  ], 14));
  const pierFinialOrbGeo = tracker.geo(new THREE.SphereGeometry(0.145, 14, 12));
  const pierOrbBeltGeo = tracker.geo(new THREE.TorusGeometry(0.148, 0.016, 8, 18));
  const pierOrbBudGeo = tracker.geo(new THREE.ConeGeometry(0.048, 0.11, 8));

  // 壁龛与铁艺复用几何体（高度严收于 1.46m 滴水线下沿，与墙顶压顶零穿模）
  const nicheBackGeo = tracker.geo(new THREE.BoxGeometry(1.04, 0.78, 0.08));
  const nicheJambGeo = tracker.geo(new THREE.CylinderGeometry(0.058, 0.068, 0.62, 8));
  const nicheArchGeo = tracker.geo(new THREE.TorusGeometry(0.45, 0.064, 8, 18, Math.PI));
  const nicheKeystoneGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.19, 0.14));
  const nicheSillGeo = tracker.geo(new THREE.BoxGeometry(1.26, 0.10, 0.20));
  const nicheCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.14));
  const nicheCrestGeo = tracker.geo(new THREE.CylinderGeometry(0.19, 0.13, 0.055, 6));

  const fenceBarGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.82, 6));
  const spearHeadGeo = tracker.geo(new THREE.ConeGeometry(0.044, 0.15, 4));
  const scrollGeo = tracker.geo(new THREE.TorusGeometry(0.15, 0.02, 6, 14, Math.PI * 1.45));
  const centerDiamondGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));

  pillarXs.forEach((px, idx) => {
    const pier = new THREE.Group();
    pier.position.set(px, 0, -5.55);

    const pBase1 = new THREE.Mesh(pierBaseLowerGeo, quoinStoneMat);
    pBase1.position.y = 0.12;
    pBase1.receiveShadow = true;
    const pBase2 = new THREE.Mesh(pierBaseUpperGeo, porcelainTrimMat);
    pBase2.position.y = 0.34;
    const pCore = new THREE.Mesh(pierCoreGeo, porcelainMat);
    pCore.position.y = 1.24;
    pCore.castShadow = true;
    pCore.receiveShadow = true;

    // 柱身四角哥特附柱（形成精致束柱轮廓）
    [[-0.34, 0.34], [0.34, 0.34], [-0.34, -0.34], [0.34, -0.34]].forEach(([cx, cz]) => {
      const sh = new THREE.Mesh(pierShaftGeo, porcelainTrimMat);
      sh.position.set(cx, 1.24, cz);
      pier.add(sh);
    });

    // 正面克制阶梯扶壁翼墩（front z = -5.03，与柱位路灯零碰触）
    const buttress = new THREE.Mesh(pierButtressGeo, quoinStoneMat);
    buttress.position.set(0, 0.68, 0.41);
    buttress.castShadow = true;
    const buttressSlope = new THREE.Mesh(pierButtressCapGeo, porcelainTrimMat);
    buttressSlope.position.set(0, 1.34, 0.41);
    buttressSlope.rotation.x = 0.42;

    // 柱颈外凸皇家蓝与淡金线脚（宽于 pCore 0.08m，彻底杜绝 Z-fighting）
    const pBlueBand = new THREE.Mesh(pierBlueBandGeo, royalBlueMat);
    pBlueBand.position.y = 1.98;
    const pGoldBand = new THREE.Mesh(pierGoldBandGeo, brassMat);
    pGoldBand.position.y = 2.045;

    // 檐口颈线、外挑倒角帽盖与稳重雕花四棱石帽 + 蓝金纹章宝珠
    const pNeck = new THREE.Mesh(pierNeckGeo, quoinStoneMat);
    pNeck.position.y = 2.18;
    const pCornice = new THREE.Mesh(pierCorniceGeo, porcelainTrimMat);
    pCornice.position.y = 2.32;
    pCornice.castShadow = true;
    const pCapSlope = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 0.12, 0.86)), quoinStoneMat);
    pCapSlope.position.y = 2.45;
    const pyramidCap = new THREE.Mesh(pierPyramidCapGeo, porcelainTrimMat);
    pyramidCap.position.y = 2.62;
    pyramidCap.rotation.y = Math.PI * 0.25;
    pyramidCap.castShadow = true;
    const orbNeck = new THREE.Mesh(pierOrbNeckGeo, quoinStoneMat);
    orbNeck.position.y = 2.72;
    const orb = new THREE.Mesh(pierFinialOrbGeo, porcelainTrimMat);
    orb.position.y = 2.95;
    orb.castShadow = true;
    const orbBelt = new THREE.Mesh(pierOrbBeltGeo, brassMat);
    orbBelt.rotation.x = Math.PI * 0.5;
    orbBelt.position.y = 2.95;
    const orbBud = new THREE.Mesh(pierOrbBudGeo, brassMat);
    orbBud.position.y = 3.13;

    pier.add(
      pBase1, pBase2, pCore, buttress, buttressSlope,
      pBlueBand, pGoldBand, pNeck, pCornice, pCapSlope,
      pyramidCap, orbNeck, orb, orbBelt, orbBud
    );
    wallGroup.add(pier);

    // 柱间：唯一连贯古典石拱壁龛 + 精雕卷草矛头铁艺护栏
    if (idx < pillarXs.length - 1) {
      const nextX = pillarXs[idx + 1];
      const midX = (px + nextX) * 0.5;
      const span = nextX - px - 0.82;

      // (A) 墙体正面石拱壁龛（严收于压顶下沿，唯一壁龛拱门设计零叠加冲突）
      const niche = new THREE.Group();
      niche.position.set(midX, 0, -5.28);
      const nBack = new THREE.Mesh(nicheBackGeo, nicheRecessMat);
      nBack.position.set(0, 0.74, -0.02);
      const nSill = new THREE.Mesh(nicheSillGeo, porcelainTrimMat);
      nSill.position.set(0, 0.30, 0.08);
      const nCorbelL = new THREE.Mesh(nicheCorbelGeo, quoinStoneMat);
      nCorbelL.position.set(-0.42, 0.20, 0.06);
      const nCorbelR = new THREE.Mesh(nicheCorbelGeo, quoinStoneMat);
      nCorbelR.position.set(0.42, 0.20, 0.06);
      const nJambL = new THREE.Mesh(nicheJambGeo, porcelainTrimMat);
      nJambL.position.set(-0.45, 0.63, 0.05);
      const nJambR = new THREE.Mesh(nicheJambGeo, porcelainTrimMat);
      nJambR.position.set(0.45, 0.63, 0.05);
      const nArch = new THREE.Mesh(nicheArchGeo, porcelainTrimMat);
      nArch.position.set(0, 0.92, 0.055);
      const nKey = new THREE.Mesh(nicheKeystoneGeo, quoinStoneMat);
      nKey.position.set(0, 1.37, 0.08);
      const nCrest = new THREE.Mesh(nicheCrestGeo, idx % 2 === 0 ? royalBlueMat : brassMat);
      nCrest.rotation.x = Math.PI * 0.5;
      nCrest.position.set(0, 0.76, 0.04);
      const nCrestRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.020, 6, 12)), brassMat);
      nCrestRim.position.set(0, 0.76, 0.06);
      niche.add(nBack, nSill, nCorbelL, nCorbelR, nJambL, nJambR, nArch, nKey, nCrest, nCrestRim);
      wallGroup.add(niche);

      // (B) 柱间哥特铁艺护栏（上下横轨 + 9 根立杆 + 矛头 + 对称卷草涡纹 + 中心蓝金菱结）
      const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span, 0.055, 0.055)), ironMat);
      topRail.position.set(midX, 2.38, -5.55);
      const midRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(span, 0.04, 0.045)), ironMat);
      midRail.position.set(midX, 1.76, -5.55);
      wallGroup.add(topRail, midRail);

      for (let b = -4; b <= 4; b++) {
        const bx = midX + b * (span / 9.2);
        const bar = new THREE.Mesh(fenceBarGeo, ironMat);
        bar.position.set(bx, 2.04, -5.55);
        const spear = new THREE.Mesh(spearHeadGeo, b === 0 ? brassMat : ironMat);
        spear.position.set(bx, 2.52, -5.55);
        wallGroup.add(bar, spear);
      }
      // 中央对称锻铁卷草与菱形铜徽
      [-0.22, 0.22].forEach((sx) => {
        const sc = new THREE.Mesh(scrollGeo, ironMat);
        sc.position.set(midX + sx, 2.08, -5.55);
        sc.rotation.z = sx < 0 ? 0.55 : -2.6;
        wallGroup.add(sc);
      });
      const cDiamond = new THREE.Mesh(centerDiamondGeo, brassMat);
      cDiamond.position.set(midX, 2.08, -5.55);
      cDiamond.scale.set(0.85, 1.25, 0.5);
      wallGroup.add(cDiamond);
    }
  });

  // 东西两侧转角矮石墙翼段（升级统一倒角石压顶 + 花岗岩勒脚 + 滴水线 + 矮锻铁矛头护栏 + 末端收口柱墩，严避连廊门檐与晶碑）
  [
    { x: -18.2, z: -4.40, len: 2.10, endSign: 1 },
    { x: 16.8,  z: -4.05, len: 2.90, endSign: 1 },
    { x: 18.6,  z: 3.55,  len: 2.60, endSign: -1 },
  ].forEach((sw) => {
    const swGrp = new THREE.Group();
    swGrp.position.set(sw.x, 0, sw.z);
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.26, sw.len + 0.08)), quoinStoneMat);
    plinth.position.y = 0.13;
    plinth.receiveShadow = true;
    const seg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 1.24, sw.len)), porcelainMat);
    seg.position.y = 0.82;
    seg.castShadow = true;
    seg.receiveShadow = true;
    const drip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.06, sw.len + 0.06)), quoinStoneMat);
    drip.position.y = 1.44;
    // 与北主墙同制式的五边形倒角石压顶
    const wingCopingGeo = tracker.geo(new THREE.ExtrudeGeometry(copingShape, {
      depth: sw.len + 0.10,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 2,
    }));
    wingCopingGeo.translate(0, 1.47, -(sw.len + 0.10) * 0.5);
    const wingCoping = new THREE.Mesh(wingCopingGeo, porcelainTrimMat);
    wingCoping.castShadow = true;
    // 顶部精雕锻铁护栏
    const wRailTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.05, sw.len - 0.18)), ironMat);
    wRailTop.position.y = 2.24;
    const wRailMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.04, 0.04, sw.len - 0.18)), ironMat);
    wRailMid.position.y = 1.76;
    swGrp.add(plinth, seg, drip, wingCoping, wRailTop, wRailMid);
    const barCnt = Math.max(4, Math.round(sw.len / 0.42));
    for (let bi = 0; bi < barCnt; bi++) {
      const bz = -sw.len * 0.5 + 0.24 + (bi / Math.max(1, barCnt - 1)) * (sw.len - 0.48);
      const bMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.68, 6)), ironMat);
      bMesh.position.set(0, 1.98, bz);
      const sp = new THREE.Mesh(spearHeadGeo, bi === Math.floor(barCnt / 2) ? brassMat : ironMat);
      sp.position.set(0, 2.38, bz);
      swGrp.add(bMesh, sp);
    }
    // 自由端小雕石收口柱墩（含蓝金腰带与宝珠）
    const endZ = sw.endSign * (sw.len * 0.5);
    const endPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 1.88, 0.68)), porcelainMat);
    endPier.position.set(0, 0.94, endZ);
    const endCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.14, 0.80)), porcelainTrimMat);
    endCap.position.set(0, 1.95, endZ);
    const endBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.73, 0.06, 0.73)), royalBlueMat);
    endBand.position.set(0, 1.76, endZ);
    const endOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.115, 12, 10)), porcelainTrimMat);
    endOrb.position.set(0, 2.16, endZ);
    const endOrbRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.013, 6, 16)), brassMat);
    endOrbRing.rotation.x = Math.PI * 0.5;
    endOrbRing.position.set(0, 2.16, endZ);
    swGrp.add(endPier, endCap, endBand, endOrb, endOrbRing);
    wallGroup.add(swGrp);
  });
  group.add(wallGroup);

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 三处权威出口实体建筑/地标 + buildPortalsFromMeta 精准衔接
   * -------------------------------------------------------------------------- */
  const portalOverrides = {
    hallway: { x: -16.8, z: -1.4, spawnX: -14.8, spawnZ: -0.6, color: 0x93c5fd },
    garden: { x: -16.6, z: 1.4, spawnX: -14.6, spawnZ: 1.2, color: 0xf472b6 },
    dream_duel_arena: { x: 16.4, z: 0.0, spawnX: 14.2, spawnZ: 0.4, color: 0x7dd3fc },
  };
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );

  // [出口实体 1] 左侧雪瓷拱门连廊入口（hallway，北移至 z = -1.68 并按 1.65m 主角礼仪比例精收，与南侧花园拱门净距 >= 0.45m 彻底零穿模！）
  const hallwayGate = new THREE.Group();
  hallwayGate.name = 'training_hallway_gate';
  hallwayGate.position.set(-18.2, 0, -1.68);
  hallwayGate.rotation.y = Math.PI * 0.5;
  const hgColGeo = tracker.geo(new THREE.BoxGeometry(0.46, 3.15, 0.72));
  [-1.12, 1.12].forEach((ox) => {
    const col = new THREE.Mesh(hgColGeo, porcelainMat);
    col.name = 'hallway_orig_col';
    col.position.set(ox, 1.575, 0);
    col.castShadow = true;
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.30, 0.84)), porcelainTrimMat);
    base.name = 'hallway_orig_base';
    base.position.set(ox, 0.15, 0);
    hallwayGate.add(col, base);
  });
  const hgArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.12, 0.21, 10, 24, Math.PI)), porcelainTrimMat);
  hgArch.name = 'hallway_orig_arch';
  hgArch.position.set(0, 2.98, 0);
  const hgKeystone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.48, 0.40)), porcelainTrimMat);
  hgKeystone.name = 'hallway_orig_keystone';
  hgKeystone.position.set(0, 4.10, 0.06);
  // 精雕遮雨青瓦斜檐 + 檐底木椽托架 + 屋脊石饰（宽严格收敛至 3.16m，Z ∈ [-3.26, -0.10] 彻底避让西矮墙与花园拱门！）
  const hgRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.16, 0.18, 1.62)), slateRoofMat);
  hgRoof.position.set(0, 4.42, 0.20);
  hgRoof.rotation.x = 0.24;
  hgRoof.castShadow = true;
  const hgRoofTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.22, 0.08, 0.14)), porcelainTrimMat);
  hgRoofTrim.position.set(0, 4.62, -0.52);
  [-1.25, -0.62, 0.62, 1.25].forEach((rx) => {
    const corb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.18, 0.42)), darkWalnutMat);
    corb.position.set(rx, 4.24, 0.46);
    corb.rotation.x = 0.24;
    hallwayGate.add(corb);
  });
  // 深木镶铜双开门扉（1.84 × 2.96m 贴合 1.65m 主角尺度，带立体边框、双铜门环与门缝压条）
  const hgDoor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.84, 2.96, 0.15)), darkWalnutMat);
  hgDoor.position.set(0, 1.48, -0.20);
  const hgDoorSeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 2.94, 0.18)), ironMat);
  hgDoorSeam.position.set(0, 1.48, -0.18);
  [-0.22, 0.22].forEach((hx) => {
    const pullPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 10)), brassMat);
    pullPlate.rotation.x = Math.PI * 0.5;
    pullPlate.position.set(hx, 1.26, -0.11);
    const pullRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.065, 0.012, 6, 14)), brassMat);
    pullRing.position.set(hx, 1.19, -0.09);
    hallwayGate.add(pullPlate, pullRing);
  });
  [0.52, 2.42].forEach((hy) => {
    const hinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.80, 0.07, 0.18)), ironMat);
    hinge.position.set(0, hy, -0.19);
    hallwayGate.add(hinge);
  });
  const hgDoorGlow = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffe8b6,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.7,
    roughness: 0.25,
  }));
  const hgTransom = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.86, 20, 0, Math.PI)), hgDoorGlow);
  hgTransom.position.set(0, 2.96, -0.10);
  // 半圆气窗扇形锻铁放射窗棂
  for (let m = 1; m <= 3; m++) {
    const ma = (m / 4) * Math.PI;
    const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.86, 0.04)), ironMat);
    spoke.position.set(Math.cos(ma) * 0.43, 2.96 + Math.sin(ma) * 0.43, -0.08);
    spoke.rotation.z = ma - Math.PI * 0.5;
    hallwayGate.add(spoke);
  }
  // 拱顶中央精雕六角锻铁吊灯（吸顶铁座 + 环扣吊链 + 六角尖盖 + 6 根护笼细柱 + 底垂铁饰；自发光 <= 1.15 防过曝）
  const hgLampMount = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.056, 0.06, 8)), ironMat);
  hgLampMount.position.set(0, 4.28, 0.44);
  hgLampMount.rotation.x = 0.24;
  const hgLampChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 6)), ironMat);
  hgLampChain.position.set(0, 3.98, 0.44);
  const hgLampCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.20, 0.16, 6)), ironMat);
  hgLampCap.position.set(0, 3.68, 0.44);
  const hgLampRingTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.014, 6, 12)), brassMat);
  hgLampRingTop.rotation.x = Math.PI * 0.5;
  hgLampRingTop.position.set(0, 3.60, 0.44);
  const hgLampBot = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.12, 0.12, 6)), ironMat);
  hgLampBot.rotation.x = Math.PI;
  hgLampBot.position.set(0, 3.24, 0.44);
  const hgLampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffc864,
    emissiveIntensity: 0.85,
    roughness: 0.15,
  }));
  const hgLampGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.095, 0.30, 6)), hgLampGlassMat);
  hgLampGlass.position.set(0, 3.44, 0.44);
  for (let lc = 0; lc < 6; lc++) {
    const la = (lc / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.32, 5)), ironMat);
    rib.position.set(Math.cos(la) * 0.145, 3.44, 0.44 + Math.sin(la) * 0.145);
    hallwayGate.add(rib);
  }
  const hgLampLight = new THREE.PointLight(0xffcb78, 2.0, 11, 1.7);
  hgLampLight.position.set(0, 3.35, 0.62);
  hallwayGate.add(
    hgArch, hgKeystone, hgRoof, hgRoofTrim, hgDoor, hgDoorSeam, hgTransom,
    hgLampMount, hgLampChain, hgLampCap, hgLampRingTop, hgLampBot, hgLampGlass, hgLampLight
  );
  group.add(hallwayGate);

  // [出口实体 2] 左前蔷薇攀援石拱门（garden，南移至 z = +1.78 与北侧连廊门净距 >= 0.45m，完全零穿模！）
  const gardenArch = new THREE.Group();
  gardenArch.name = 'training_garden_arch';
  gardenArch.position.set(-18.0, 0, 1.78);
  gardenArch.rotation.y = Math.PI * 0.5;
  [-0.96, 0.96].forEach((ox) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 2.58, 0.42)), porcelainMat);
    post.name = 'garden_orig_post';
    post.position.set(ox, 1.29, 0);
    post.castShadow = true;
    gardenArch.add(post);
  });
  const gaTorus = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.96, 0.16, 10, 22, Math.PI)), porcelainTrimMat);
  gaTorus.name = 'garden_orig_arch';
  gaTorus.position.set(0, 2.58, 0);
  gardenArch.add(gaTorus);

  // 蜿蜒攀援蔷薇藤蔓与绯红/粉白月季花簇（由 near.js 可逆接管升级为高精藤叶霜花）
  const vineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x265c33, roughness: 0.82 }));
  const roseRedMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.52 }));
  const rosePinkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.52 }));
  const leafClumpGeo = tracker.geo(new THREE.IcosahedronGeometry(0.22, 0));
  const roseBudGeo = tracker.geo(new THREE.DodecahedronGeometry(0.10, 0));
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const ang = t * Math.PI;
    const vx = Math.cos(ang) * 0.98;
    const vy = 2.58 + Math.sin(ang) * 0.98;
    const cl = new THREE.Mesh(leafClumpGeo, vineMat);
    cl.position.set(vx, vy, (i % 2 === 0 ? 0.16 : -0.12));
    cl.scale.set(1.05, 0.74, 0.85);
    gardenArch.add(cl);
    if (i % 2 === 0) {
      const rose = new THREE.Mesh(roseBudGeo, i % 4 === 0 ? roseRedMat : rosePinkMat);
      rose.position.set(vx * 1.04, vy + 0.05, 0.25);
      gardenArch.add(rose);
    }
  }
  [-0.96, 0.96].forEach((sideX) => {
    for (let j = 0; j < 4; j++) {
      const cl = new THREE.Mesh(leafClumpGeo, vineMat);
      cl.position.set(sideX + (sideX < 0 ? -0.12 : 0.12), 0.68 + j * 0.52, 0.18);
      gardenArch.add(cl);
      const rose = new THREE.Mesh(roseBudGeo, j % 2 === 0 ? roseRedMat : rosePinkMat);
      rose.position.set(sideX + (sideX < 0 ? -0.16 : 0.16), 0.74 + j * 0.52, 0.30);
      gardenArch.add(rose);
    }
  });
  group.add(gardenArch);

  // [出口实体 3] 右侧宏伟「演武凝神晶碑」（dream_duel_arena，位于 x: 17.5, z: -0.2；八角石阶底径精收至 1.88m，与外围护角石墩净空 >= 0.14m 零穿模！）
  const monolithGroup = new THREE.Group();
  monolithGroup.position.set(17.5, 0, -0.2);

  // 双层八角雪瓷阶座（加香槟金阶沿镶边环）
  const monoStep1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.68, 1.88, 0.24, 8)), porcelainMat);
  monoStep1.position.y = 0.12;
  monoStep1.receiveShadow = true;
  const monoStep2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.24, 1.42, 0.24, 8)), porcelainTrimMat);
  monoStep2.position.y = 0.36;
  const monoStepRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.28, 0.024, 6, 8)), brassMat);
  monoStepRim.rotation.x = Math.PI * 0.5;
  monoStepRim.rotation.z = Math.PI / 8;
  monoStepRim.position.y = 0.48;
  // 中心铭文石柱基座
  const monoPlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.54, 0.72, 1.24, 6)), porcelainMat);
  monoPlinth.position.y = 1.10;
  monoPlinth.castShadow = true;
  const monoTrimRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.66, 0.048, 8, 24)), silverMat);
  monoTrimRing.rotation.x = Math.PI * 0.5;
  monoTrimRing.position.y = 1.70;
  monolithGroup.add(monoStep1, monoStep2, monoStepRim, monoPlinth, monoTrimRing);

  // 高耸蓝冰晶簇（调用 H.createCrystalCluster）
  const monolithCrystal = H.createCrystalCluster(tracker, { scale: 1.42, color: 0x7dd3fc, emissive: 0x0284c7 });
  monolithCrystal.group.position.set(0, 1.56, 0);
  monolithGroup.add(monolithCrystal.group);

  // 悬浮双层斜倾符文星环（压制自发光 <= 1.35 防过曝烧白）
  const starRingMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.18,
    roughness: 0.18,
    metalness: 0.72,
  }));
  const outerStarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.24, 0.042, 10, 40)), starRingMat);
  outerStarRing.position.y = 2.95;
  outerStarRing.rotation.set(0.52, 0.2, 0.35);
  const innerStarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.86, 0.032, 10, 32)), starRingMat);
  innerStarRing.position.y = 2.95;
  innerStarRing.rotation.set(-0.62, 0.4, -0.45);
  monolithGroup.add(outerStarRing, innerStarRing);

  // 定制 GLSL 呼吸符文光柱
  const monolithBeamMat = createMonolithBeamMaterial(THREE, tracker);
  const monolithBeam = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.88, 1.18, 7.2, 28, 1, true)),
    monolithBeamMat
  );
  monolithBeam.position.y = 3.9;
  monolithGroup.add(monolithBeam);

  const monolithLight = new THREE.PointLight(0x5fd4ff, 2.8, 15, 1.5);
  monolithLight.position.set(-0.6, 2.8, 0.5);
  monolithGroup.add(monolithLight);
  group.add(monolithGroup);

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 中景核心设施 1：木桩靶场 + Y 型支架差异化魔力冰靶 + 稻草人/木人桩
   *   对照 1.65m 主角校准比例；靶桩前移至 z = -3.52 与后方防箭挡墙留足 >= 0.48m 净空零穿模
   * -------------------------------------------------------------------------- */
  // 3 套差异化高清木靶心贴图（每座靶面有独立霜裂剑痕、木纹与箭孔）
  const targetDiscMats = [0, 1, 2].map((vi) => tracker.mat(new THREE.MeshStandardMaterial({
    map: createTargetDiscTexture(THREE, tracker, vi),
    roughness: 0.76,
  })));

  // 3 座包铁缠绳木桩靶台（x: 5.8, 7.6, 9.4, z: -3.52，差异化偏航角 -4°/+2°/+6° + Y 型锻铁香槟金卷草冰靶支架）
  const stakePositions = [5.8, 7.6, 9.4];
  const stakeZ = -3.52;
  const stakeYaws = [-0.070, 0.035, 0.105]; // -4° / +2° / +6°
  const stakeBoardYs = [0.98, 1.06, 0.96];
  const targetLocalYs = [2.05, 2.24, 2.04];
  const targetLocalZ = 0.12;
  const iceRingRadius = 0.37;
  const rivetGeo = tracker.geo(new THREE.SphereGeometry(0.015, 6, 5));
  const ropeCoilGeo = tracker.geo(new THREE.TorusGeometry(0.172, 0.022, 6, 16));
  const ropeCoilUpperGeo = tracker.geo(new THREE.TorusGeometry(0.164, 0.021, 6, 16));
  const upAxis = new THREE.Vector3(0, 1, 0);

  // 实体 3D 练习箭矢复用几何（木箭杆 + 锻铁箭簇 + 白/蓝双色箭羽）
  const stuckShaftGeo = tracker.geo(new THREE.CylinderGeometry(0.0075, 0.0085, 0.40, 6));
  stuckShaftGeo.rotateX(Math.PI * 0.5);
  const stuckFletchGeo = tracker.geo(new THREE.BoxGeometry(0.046, 0.0045, 0.088));
  const stuckFletchWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xeff6ff, roughness: 0.72 }));
  const stuckFrostGlazeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xc2ecff,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.34,
    roughness: 0.12,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
    flatShading: true,
  }));

  // 每座靶盘的差异化插箭落点与霜冻挂渍分布（适配 0.38m 靶面半径）
  const boardArrowConfigs = [
    [
      { x: -0.11, y: 0.10, rx: 0.16, ry: -0.14, blue: true },
      { x: -0.04, y: 0.17, rx: 0.12, ry: 0.08, blue: false },
    ],
    [
      { x: 0.06, y: 0.03, rx: 0.10, ry: -0.06, blue: true },
    ],
    [
      { x: 0.15, y: -0.09, rx: 0.19, ry: 0.15, blue: false },
      { x: -0.13, y: 0.06, rx: 0.14, ry: -0.12, blue: true },
    ],
  ];
  const boardFrostConfigs = [
    [{ x: 0.19, y: -0.13, s: 0.78, rz: -0.42 }, { x: 0.14, y: -0.19, s: 0.56, rz: 0.28 }],
    [{ x: -0.06, y: 0.26, s: 0.88, rz: 0.18 }, { x: 0.10, y: 0.22, s: 0.62, rz: -0.35 }],
    [{ x: -0.20, y: -0.05, s: 0.84, rz: 0.55 }, { x: -0.15, y: -0.14, s: 0.60, rz: -0.22 }],
  ];
  const frostPatchGeo = tracker.geo(new THREE.OctahedronGeometry(0.058, 0));

  stakePositions.forEach((sx, idx) => {
    const st = new THREE.Group();
    st.name = `training_target_stake_${idx}`;
    st.position.set(sx, 0, stakeZ);
    st.rotation.y = stakeYaws[idx];

    // 十字厚重倒角方木底座 + 四端锻铁护靴铆钉（跨度 0.82m，彻底远离后方挡墙）
    const baseBeamX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.82, 0.11, 0.21)), darkWalnutMat);
    baseBeamX.position.y = 0.055;
    baseBeamX.receiveShadow = true;
    const baseBeamZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.21, 0.11, 0.82)), darkWalnutMat);
    baseBeamZ.position.y = 0.055;
    baseBeamZ.receiveShadow = true;
    st.add(baseBeamX, baseBeamZ);
    [[-0.38, 0], [0.38, 0], [0, -0.38], [0, 0.38]].forEach(([ex, ez]) => {
      const capShoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ex !== 0 ? 0.08 : 0.23, 0.12, ez !== 0 ? 0.08 : 0.23)), ironMat);
      capShoe.position.set(ex, 0.06, ez);
      const bolt = new THREE.Mesh(rivetGeo, brassMat);
      bolt.position.set(ex, 0.125, ez);
      st.add(capShoe, bolt);
    });

    // 主木桩体（高 1.42m 匹配 1.65m 主角黄金射界）+ 顶部包铁防裂帽箍与铆钉
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.152, 0.178, 1.40, 14)), darkWalnutMat);
    post.position.y = 0.72;
    post.castShadow = true;
    const postTopCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.162, 0.162, 0.048, 14)), ironMat);
    postTopCap.name = `stake_top_cap_${idx}`;
    postTopCap.position.y = 1.43;
    st.add(post, postTopCap);

    // 锻铁 + 香槟金 Y 型冰靶承托支架（牢固插入顶帽，双叉爪精准咬合冰靶外环 r=0.37m 之 5/7 点位，零穿模）
    const tgtY = targetLocalYs[idx];
    const yBracket = new THREE.Group();
    yBracket.name = `ice_target_y_bracket_${idx}`;
    const socketBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.095, 0.085, 12)), ironMat);
    socketBase.position.set(0, 1.47, 0);
    const socketCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.080, 0.013, 8, 18)), brassMat);
    socketCollar.rotation.x = Math.PI * 0.5;
    socketCollar.position.set(0, 1.51, 0);

    const hubY = tgtY - 0.48;
    const hubZ = targetLocalZ * 0.72;
    const stemBot = new THREE.Vector3(0, 1.48, 0);
    const stemTop = new THREE.Vector3(0, hubY, hubZ);
    const stemVec = stemTop.clone().sub(stemBot);
    const stemMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.038, Math.max(0.05, stemVec.length()), 10)), ironMat);
    stemMesh.position.copy(stemBot).add(stemTop).multiplyScalar(0.5);
    stemMesh.quaternion.setFromUnitVectors(upAxis, stemVec.clone().normalize());
    stemMesh.castShadow = true;

    const hubNode = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.046, 12, 10)), brassMat);
    hubNode.position.copy(stemTop);
    const hubRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.010, 6, 16)), ironMat);
    hubRing.position.copy(stemTop);
    yBracket.add(socketBase, socketCollar, stemMesh, hubNode, hubRing);

    // Y 型左右双斜叉臂 + 锻铁卷草饰环 + 香槟金 U 型外环托爪（精准咬合 r=0.37m 的 5/7 点位）
    [-1, 1].forEach((side) => {
      const tipPos = new THREE.Vector3(side * (iceRingRadius * 0.51), tgtY - iceRingRadius * 0.86, targetLocalZ);
      const armVec = tipPos.clone().sub(stemTop);
      const armMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.027, armVec.length(), 8)), ironMat);
      armMesh.position.copy(stemTop).add(tipPos).multiplyScalar(0.5);
      armMesh.quaternion.setFromUnitVectors(upAxis, armVec.clone().normalize());
      armMesh.castShadow = true;

      const armMid = stemTop.clone().lerp(tipPos, 0.52);
      const armBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.007, 6, 12)), brassMat);
      armBand.position.copy(armMid);
      armBand.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), armVec.clone().normalize());

      // 内侧对称小卷草锻铁护翼
      const scrollWing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.050, 0.0085, 6, 12, Math.PI * 1.25)), ironMat);
      scrollWing.position.set(side * 0.068, hubY + 0.065, hubZ);
      scrollWing.rotation.z = side < 0 ? 0.65 : -2.65;

      const saddle = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.060, 0.038, 0.056)), brassMat);
      saddle.position.copy(tipPos);
      saddle.rotation.z = side * 0.52;
      const saddleCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.020, 0.064)), ironMat);
      saddleCap.position.set(tipPos.x, tipPos.y - 0.015, tipPos.z);
      saddleCap.rotation.z = side * 0.52;

      yBracket.add(armMesh, armBand, scrollWing, saddle, saddleCap);
    });
    st.add(yBracket);

    // 多圈紧密螺旋缠绕粗麻护绳段
    for (let r = 0; r < 6; r++) {
      const coil = new THREE.Mesh(r < 3 ? ropeCoilGeo : ropeCoilUpperGeo, hempRopeMat);
      coil.rotation.x = Math.PI * 0.5 + 0.05;
      coil.position.y = 0.44 + r * 0.040;
      st.add(coil);
    }
    for (let r = 0; r < 3; r++) {
      const coilTop = new THREE.Mesh(ropeCoilUpperGeo, hempRopeMat);
      coilTop.rotation.x = Math.PI * 0.5 - 0.04;
      coilTop.position.y = 1.20 + r * 0.038;
      st.add(coilTop);
    }

    // 四道带立体锻铁铆钉的厚重包铁箍
    [0.37, 0.74, 1.14, 1.36].forEach((by, bIdx) => {
      const bandR = bIdx === 0 ? 0.184 : 0.175;
      const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(bandR, bandR, 0.064, 14)), ironMat);
      band.position.y = by;
      st.add(band);
      for (let rv = 0; rv < 8; rv++) {
        const ra = (rv / 8) * Math.PI * 2;
        const rivet = new THREE.Mesh(rivetGeo, silverMat);
        rivet.position.set(Math.cos(ra) * (bandR + 0.007), by, Math.sin(ra) * (bandR + 0.007));
        st.add(rivet);
      }
    });

    // 四向严密榫接斜撑木条 + 锻铁托靴（零悬浮外撇）
    for (let leg = 0; leg < 4; leg++) {
      const a = (leg / 4) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const pBot = new THREE.Vector3(ca * 0.30, 0.095, sa * 0.30);
      const pTop = new THREE.Vector3(ca * 0.12, 0.42, sa * 0.12);
      const bVec = pTop.clone().sub(pBot);
      const bLen = bVec.length();
      const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.072, bLen, 0.072)), warmWoodMat);
      brace.position.copy(pBot).add(pTop).multiplyScalar(0.5);
      brace.quaternion.setFromUnitVectors(upAxis, bVec.normalize());
      brace.castShadow = true;
      const shoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.04, 0.11)), ironMat);
      shoe.position.set(ca * 0.31, 0.115, sa * 0.31);
      st.add(brace, shoe);
    }

    // 圆形木靶牌（直径 0.76m，每座独立手绘差异化霜痕靶面）+ 背面加固木衬 + 包铁外环与铆钉
    const boardY = stakeBoardYs[idx];
    const board = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.38, 0.075, 24)), targetDiscMats[idx % targetDiscMats.length]);
    board.name = `stake_target_board_${idx}`;
    board.rotation.x = Math.PI * 0.5;
    board.position.set(0, boardY, 0.215);
    board.castShadow = true;
    const boardRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.385, 0.022, 8, 28)), ironMat);
    boardRim.position.set(0, boardY, 0.215);
    const boardBackCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.095, 0.055)), darkWalnutMat);
    boardBackCross.position.set(0, boardY, 0.165);
    st.add(board, boardRim, boardBackCross);

    // 差异化实插 3D 练习箭矢
    boardArrowConfigs[idx].forEach((ar) => {
      const ag = new THREE.Group();
      ag.position.set(ar.x, boardY + ar.y, 0.245);
      ag.rotation.set(ar.rx, ar.ry, 0);
      const sh = new THREE.Mesh(stuckShaftGeo, warmWoodMat);
      sh.position.z = 0.18;
      const fMat = ar.blue ? royalBlueMat : stuckFletchWhiteMat;
      const f1 = new THREE.Mesh(stuckFletchGeo, fMat);
      f1.position.z = 0.33;
      const f2 = new THREE.Mesh(stuckFletchGeo, fMat);
      f2.position.z = 0.33;
      f2.rotation.z = Math.PI * 0.5;
      const nock = new THREE.Mesh(rivetGeo, brassMat);
      nock.scale.setScalar(0.52);
      nock.position.z = 0.375;
      ag.add(sh, f1, f2, nock);
      st.add(ag);
    });

    // 差异化靶盘边缘凝结薄霜挂渍
    boardFrostConfigs[idx].forEach((fr) => {
      const fm = new THREE.Mesh(frostPatchGeo, stuckFrostGlazeMat);
      fm.position.set(fr.x, boardY + fr.y, 0.255);
      fm.rotation.set(0.3, 0.4, fr.rz);
      fm.scale.set(fr.s * 1.25, fr.s * 0.72, fr.s * 0.35);
      st.add(fm);
    });

    group.add(st);
  });

  // 粗糙麻布织纹材质（供稻草人与左侧帆布沙袋共用）
  const burlapSuite = createBurlapFabricTexture(THREE, tracker);
  const burlapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: burlapSuite.map ? 0xffffff : 0x8f7454,
    ...(burlapSuite.map ? { map: burlapSuite.map } : {}),
    ...(burlapSuite.bumpMap ? { bumpMap: burlapSuite.bumpMap, bumpScale: 0.024 } : {}),
    roughness: 0.92,
    metalness: 0.02,
  }));

  // 中世纪骑士精雕缠绳练剑木人桩（Pell / 击打桩，高 1.84m 对齐 1.65m 主角实战高度，位于 x: 13.55, z: -3.55）
  const pellDummy = new THREE.Group();
  pellDummy.name = 'training_pell_dummy';
  pellDummy.position.set(13.55, 0, -3.55);
  const pellPlinthLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.42, 0.48, 0.12, 8)), quoinStoneMat);
  pellPlinthLow.position.y = 0.06;
  pellPlinthLow.receiveShadow = true;
  const pellBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.40, 0.10, 8)), porcelainTrimMat);
  pellBase.position.y = 0.17;
  const pellCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.145, 0.175, 1.56, 14)), darkWalnutMat);
  pellCore.position.y = 0.96;
  pellCore.castShadow = true;
  const pellCap = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), ironMat);
  pellCap.position.y = 1.72;
  const pellCapSpike = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.11, 6)), brassMat);
  pellCapSpike.position.y = 1.86;
  pellDummy.add(pellPlinthLow, pellBase, pellCore, pellCap, pellCapSpike);
  // 四向锻铁地锚护靴与斜撑
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.34, 0.06)), ironMat);
    brace.position.set(ca * 0.22, 0.34, sa * 0.22);
    brace.rotation.set(sa * 0.52, 0, -ca * 0.52);
    const boot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.05, 0.10)), ironMat);
    boot.position.set(ca * 0.31, 0.23, sa * 0.31);
    pellDummy.add(brace, boot);
  }
  // 双段厚实麻绳缠绕击打区 + 带铆钉包铁箍
  [0.64, 1.12].forEach((baseY) => {
    for (let r = 0; r < 5; r++) {
      const rc = new THREE.Mesh(ropeCoilUpperGeo, hempRopeMat);
      rc.rotation.x = Math.PI * 0.5 + (r % 2 === 0 ? 0.05 : -0.04);
      rc.position.y = baseY + r * 0.039;
      pellDummy.add(rc);
    }
  });
  [0.52, 0.94, 1.44, 1.69].forEach((by) => {
    const band = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.172, 0.172, 0.056, 14)), ironMat);
    band.position.y = by;
    pellDummy.add(band);
    for (let rv = 0; rv < 6; rv++) {
      const ra = (rv / 6) * Math.PI * 2;
      const riv = new THREE.Mesh(rivetGeo, brassMat);
      riv.position.set(Math.cos(ra) * 0.176, by, Math.sin(ra) * 0.176);
      pellDummy.add(riv);
    }
  });
  // 斜插格挡训练木臂（带护套铁箍 + 缠革打击垫 + 端头包铁帽）
  [[-0.31, 1.32, 0.13, 0.38, 0.22], [0.31, 1.08, 0.15, -0.32, -0.26]].forEach(([ax, ay, az, rz, rx]) => {
    const armGrp = new THREE.Group();
    armGrp.position.set(ax, ay, az);
    armGrp.rotation.set(rx, 0, rz + Math.PI * 0.5);
    const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.048, 0.58, 10)), warmWoodMat);
    arm.castShadow = true;
    const armPad = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.049, 0.22, 10)), leatherWrapMat);
    armPad.position.y = 0.04;
    const armCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.042, 0.05, 10)), ironMat);
    armCap.position.y = ax < 0 ? 0.28 : -0.28;
    const armSocket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.054, 0.054, 0.06, 10)), ironMat);
    armSocket.position.y = ax < 0 ? -0.22 : 0.22;
    armGrp.add(arm, armPad, armCap, armSocket);
    pellDummy.add(armGrp);
  });
  group.add(pellDummy);

  // 3A 精雕束腰麻袋稻草人靶（LatheGeometry 束腰起伏麻袋躯干与头部 + 十字木座斜撑 + 多层散射稻草流苏 + 铆钉曲弧护肩 + 包铁斜纹护胸牌；高 1.78m 匹配 1.65m 主角，位于 x: 11.75, z: -3.35）
  const scarecrow = new THREE.Group();
  scarecrow.name = 'training_scarecrow';
  scarecrow.position.set(11.75, 0, -3.35);
  const strawMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9a96e,
    ...(burlapSuite.bumpMap ? { bumpMap: burlapSuite.bumpMap, bumpScale: 0.020 } : {}),
    roughness: 0.92,
  }));
  const strawBrightMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdcc084, roughness: 0.90 }));
  const leatherMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x4b2f1d, roughness: 0.65, metalness: 0.15 }));

  // 十字稳固木底座 + 4 根斜撑 + 底部锻铁柱靴
  const scFootX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.09, 0.16)), darkWalnutMat);
  scFootX.position.y = 0.045;
  const scFootZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.09, 0.68)), darkWalnutMat);
  scFootZ.position.y = 0.045;
  const scPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.082, 1.72, 10)), darkWalnutMat);
  scPole.position.y = 0.88;
  scPole.castShadow = true;
  const scPoleBand = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.092, 0.075, 10)), ironMat);
  scPoleBand.position.y = 0.42;
  scarecrow.add(scFootX, scFootZ, scPole, scPoleBand);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const sb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.32, 0.052)), warmWoodMat);
    sb.position.set(Math.cos(a) * 0.16, 0.20, Math.sin(a) * 0.16);
    sb.rotation.set(Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62);
    scarecrow.add(sb);
  }

  // 横木肩梁（总宽 1.12m，贴合人类肩臂比例）
  const scCross = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.046, 1.12, 10)), darkWalnutMat);
  scCross.rotation.z = Math.PI * 0.5;
  scCross.position.y = 1.32;
  scarecrow.add(scCross);

  // 定制 LatheGeometry 束腰填充麻袋躯干（肩宽-胸鼓-腰束-臀展-下摆收口，施加有机褶皱顶点微扰！）
  const torsoProfile = [
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.195, 0.04),
    new THREE.Vector2(0.225, 0.14),
    new THREE.Vector2(0.168, 0.29), // 麻绳紧勒收腰
    new THREE.Vector2(0.185, 0.39),
    new THREE.Vector2(0.245, 0.56), // 鼓实稻草胸膛
    new THREE.Vector2(0.238, 0.70),
    new THREE.Vector2(0.152, 0.79),
    new THREE.Vector2(0.105, 0.84), // 颈口扎束
  ];
  const scTorsoGeo = tracker.geo(new THREE.LatheGeometry(torsoProfile, 22));
  const stPos = scTorsoGeo.attributes.position;
  for (let vi = 0; vi < stPos.count; vi++) {
    const x = stPos.getX(vi);
    const y = stPos.getY(vi);
    const z = stPos.getZ(vi);
    const r = Math.hypot(x, z);
    if (r > 0.02) {
      const ang = Math.atan2(z, x);
      const waistW = Math.exp(-Math.pow((y - 0.29) / 0.10, 2));
      const pleat = (Math.sin(ang * 7.0) * 0.011 + Math.cos(ang * 4.0 + y * 5.0) * 0.008) * (0.35 + waistW * 1.15);
      // 略微前后压扁呈自然人躯椭圆截面
      const scaleR = (r + pleat) / r;
      stPos.setX(vi, x * scaleR * 1.08);
      stPos.setZ(vi, z * scaleR * 0.88);
    }
  }
  stPos.needsUpdate = true;
  scTorsoGeo.computeVertexNormals();
  const scTorso = new THREE.Mesh(scTorsoGeo, burlapMat);
  scTorso.position.y = 0.68;
  scTorso.castShadow = true;
  scTorso.receiveShadow = true;

  // 定制 LatheGeometry 扎口麻袋头部（带顶部收口褶皱帽顶 + 皇家蓝演武训练额带，彻底告别裸球！）
  const headProfile = [
    new THREE.Vector2(0.085, 0.0),
    new THREE.Vector2(0.145, 0.05),
    new THREE.Vector2(0.168, 0.14),
    new THREE.Vector2(0.158, 0.24),
    new THREE.Vector2(0.112, 0.31),
    new THREE.Vector2(0.058, 0.34), // 顶部扎绳口
    new THREE.Vector2(0.088, 0.39), // 顶部蓬起麻袋布耳
    new THREE.Vector2(0.042, 0.41),
    new THREE.Vector2(0.002, 0.36),
  ];
  const scHeadGeo = tracker.geo(new THREE.LatheGeometry(headProfile, 18));
  const shPos = scHeadGeo.attributes.position;
  for (let vi = 0; vi < shPos.count; vi++) {
    const x = shPos.getX(vi);
    const y = shPos.getY(vi);
    const z = shPos.getZ(vi);
    const r = Math.hypot(x, z);
    if (r > 0.01) {
      const ang = Math.atan2(z, x);
      const topPinch = y > 0.30 ? Math.sin(ang * 6.0) * 0.014 : Math.sin(ang * 5.0 + y * 8.0) * 0.005;
      const sr = (r + topPinch) / r;
      shPos.setX(vi, x * sr);
      shPos.setZ(vi, z * sr * 0.94);
    }
  }
  shPos.needsUpdate = true;
  scHeadGeo.computeVertexNormals();
  const scHead = new THREE.Mesh(scHeadGeo, burlapMat);
  scHead.position.y = 1.49;
  scHead.rotation.z = 0.05;
  scHead.castShadow = true;
  const scHeadTopTie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.014, 6, 14)), hempRopeMat);
  scHeadTopTie.rotation.x = Math.PI * 0.5;
  scHeadTopTie.position.set(-0.016, 1.83, 0);
  // 头部皇家蓝演武绑带（与公爵府色系呼应）
  const scHeadband = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.158, 0.016, 6, 18)), royalBlueMat);
  scHeadband.rotation.x = Math.PI * 0.5 + 0.08;
  scHeadband.position.set(-0.008, 1.67, 0);

  // 腰部多圈粗麻绳束带 + 斜挎麻绳肩带 + 颈部扎绳
  [0.95, 0.99, 1.03].forEach((ry) => {
    const rBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.180, 0.022, 6, 18)), hempRopeMat);
    rBand.rotation.x = Math.PI * 0.5;
    rBand.scale.set(1.06, 0.88, 1);
    rBand.position.y = ry;
    scarecrow.add(rBand);
  });
  const neckRope = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.106, 0.020, 6, 16)), hempRopeMat);
  neckRope.rotation.x = Math.PI * 0.5;
  neckRope.position.y = 1.50;
  scarecrow.add(neckRope);

  // 下摆 + 双袖口多层散射稻草流苏束（每束 5 根错落角度稻草簇，取代单一实心圆锥！）
  const strawStalkGeo = tracker.geo(new THREE.ConeGeometry(0.028, 0.24, 5));
  [-1, 1].forEach((side) => {
    // 麻布衣袖筒
    const sleeve = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.086, 0.34, 10)), burlapMat);
    sleeve.rotation.z = Math.PI * 0.5;
    sleeve.position.set(side * 0.36, 1.32, 0);
    const cuffTie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.074, 0.014, 6, 14)), hempRopeMat);
    cuffTie.rotation.y = Math.PI * 0.5;
    cuffTie.position.set(side * 0.50, 1.32, 0);
    scarecrow.add(sleeve, cuffTie);
    for (let t = 0; t < 6; t++) {
      const ta = (t / 6) * Math.PI * 2;
      const stalk = new THREE.Mesh(strawStalkGeo, t % 2 === 0 ? strawMat : strawBrightMat);
      stalk.position.set(side * 0.59, 1.32 + Math.sin(ta) * 0.038, Math.cos(ta) * 0.038);
      stalk.rotation.set(Math.cos(ta) * 0.26, 0, side * (-Math.PI * 0.5 + 0.14 + Math.sin(ta) * 0.18));
      scarecrow.add(stalk);
    }
  });
  // 下摆一圈垂落稻草流苏
  for (let b = 0; b < 10; b++) {
    const ba = (b / 10) * Math.PI * 2;
    const hemStalk = new THREE.Mesh(strawStalkGeo, b % 2 === 0 ? strawMat : strawBrightMat);
    hemStalk.scale.set(0.9, 0.85, 0.9);
    hemStalk.position.set(Math.cos(ba) * 0.16, 0.62, Math.sin(ba) * 0.13);
    hemStalk.rotation.set(Math.PI + Math.sin(ba) * 0.22, 0, -Math.cos(ba) * 0.22);
    scarecrow.add(hemStalk);
  }

  // 精雕微弧包铁护胸木靶盾（替代平板方盒胸甲）+ 交叉皮背带
  const scChestGrp = new THREE.Group();
  scChestGrp.position.set(0, 1.22, 0.215);
  const scChestWood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.165, 0.165, 0.036, 12)), warmWoodMat);
  scChestWood.rotation.x = Math.PI * 0.5;
  scChestWood.scale.set(0.95, 1.0, 1.15);
  const scChestRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.014, 6, 16)), ironMat);
  scChestRim.scale.set(0.95, 1.15, 1.0);
  const scChestBoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 8, 6)), brassMat);
  scChestBoss.scale.set(1, 1, 0.45);
  scChestBoss.position.z = 0.022;
  scChestGrp.add(scChestWood, scChestRim, scChestBoss);
  scarecrow.add(scChestGrp);

  // 弧形双层铆钉皮革护肩
  [-1, 1].forEach((side) => {
    const pauldron = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.185, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)), leatherMat);
    pauldron.position.set(side * 0.25, 1.38, 0);
    pauldron.rotation.z = -side * 0.48;
    const pRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.182, 0.010, 6, 16)), ironMat);
    pRim.position.set(side * 0.25, 1.38, 0);
    pRim.rotation.set(Math.PI * 0.5, 0, -side * 0.48);
    const pStud = new THREE.Mesh(rivetGeo, brassMat);
    pStud.position.set(side * 0.29, 1.44, 0.12);
    scarecrow.add(pauldron, pRim, pStud);
  });
  scarecrow.add(scTorso, scHead, scHeadTopTie, scHeadband);
  group.add(scarecrow);

  // 3 面精雕 Y 支架承托星霜魔力标靶（精修至 r=0.37m 黄金演武比例，3 套差异化裂纹旋转角 + 底部零下插冰刺防穿模！）
  const iceTargets = [];
  const iceOuterRingGeo = tracker.geo(new THREE.TorusGeometry(iceRingRadius, 0.018, 12, 44));
  const iceInnerRingGeo = tracker.geo(new THREE.TorusGeometry(iceRingRadius * 0.82, 0.012, 10, 36));
  const iceDiscGeo = tracker.geo(new THREE.CircleGeometry(iceRingRadius * 0.95, 32));
  const icePrimarySpireGeo = tracker.geo(new THREE.CylinderGeometry(0.003, 0.024, 0.175, 6));
  const iceSecondarySpireGeo = tracker.geo(new THREE.CylinderGeometry(0.003, 0.017, 0.105, 6));
  const iceChipStubGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.021, 0.058, 5));
  const iceClawGeo = tracker.geo(new THREE.BoxGeometry(0.044, 0.062, 0.038));
  const iceCoreShardGeo = tracker.geo(new THREE.CylinderGeometry(0.0035, 0.030, 0.155, 6));
  const iceRingRegenGeo = tracker.geo(new THREE.RingGeometry(0.38, 0.56, 28));
  const targetGlowTex = typeof worldTex?.glowDisc === 'function' ? worldTex.glowDisc() : null;

  // 三座靶各自独立的裂纹旋转角（0° / 115° / 235°）与上半圆差异化冰刺/碎断分布（5/6/7 点下弧彻底零冰刺！）
  const targetCrackRots = [0, (115 * Math.PI) / 180, (235 * Math.PI) / 180];
  const targetSpireProfiles = [
    [
      { deg: -10, len: 0.88, primary: false },
      { deg: 18,  len: 1.04, primary: true },
      { deg: 48,  len: 1.16, primary: true },
      { deg: 82,  len: 0.96, primary: true },
      { deg: 112, len: 0.78, primary: false },
      { deg: 146, len: 0.42, broken: true },
      { deg: 176, len: 0.95, primary: true },
    ],
    [
      { deg: 4,   len: 0.38, broken: true },
      { deg: 36,  len: 1.02, primary: true },
      { deg: 68,  len: 1.12, primary: true },
      { deg: 90,  len: 1.20, primary: true },
      { deg: 114, len: 1.08, primary: true },
      { deg: 148, len: 0.86, primary: false },
      { deg: 182, len: 1.00, primary: true },
    ],
    [
      { deg: -6,  len: 0.92, primary: true },
      { deg: 26,  len: 0.82, primary: false },
      { deg: 58,  len: 0.36, broken: true },
      { deg: 94,  len: 1.08, primary: true },
      { deg: 126, len: 0.94, primary: true },
      { deg: 158, len: 1.12, primary: true },
      { deg: 188, len: 1.04, primary: true },
    ],
  ];

  const targetSpecs = stakePositions.map((sx, idx) => {
    const yaw = stakeYaws[idx];
    return {
      x: sx + Math.sin(yaw) * targetLocalZ,
      y: targetLocalYs[idx],
      z: stakeZ + Math.cos(yaw) * targetLocalZ,
      yaw,
      phase: idx * 2.1,
    };
  });

  targetSpecs.forEach((spec, idx) => {
    const tg = new THREE.Group();
    tg.name = `training_ice_target_${idx}`;
    tg.position.set(spec.x, spec.y, spec.z);
    tg.rotation.y = spec.yaw;

    const frameColors = [0xc2f0ff, 0x9ee2ff, 0xb8eeff];
    const frameEmissives = [0x0ea5e9, 0x0284c7, 0x06b6d4];
    const frameMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: frameColors[idx % 3],
      emissive: new THREE.Color(frameEmissives[idx % 3]),
      emissiveIntensity: 0.68,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.88,
      flatShading: true,
    }));
    const variantCrystalTex = createIceTargetCrystalTexture(THREE, tracker, idx);
    const paneMat = createIceTargetPaneMaterial(THREE, tracker, variantCrystalTex, spec.phase);

    const outerFocusRing = new THREE.Mesh(iceOuterRingGeo, silverMat);
    const innerFocusRing = new THREE.Mesh(iceInnerRingGeo, brassMat);
    tg.add(outerFocusRing, innerFocusRing);

    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const claw = new THREE.Mesh(iceClawGeo, k === 4 || k === 5 ? brassMat : silverMat);
      claw.position.set(Math.cos(a) * (iceRingRadius * 0.97), Math.sin(a) * (iceRingRadius * 0.97), 0);
      claw.rotation.z = a - Math.PI * 0.5;
      tg.add(claw);
    }

    const body = new THREE.Group();
    body.name = `ice_target_body_${idx}`;

    const spiresGroup = new THREE.Group();
    spiresGroup.name = `ice_target_spires_${idx}`;
    targetSpireProfiles[idx].forEach((sp) => {
      const a = (sp.deg * Math.PI) / 180;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      if (sp.broken) {
        const stub = new THREE.Mesh(iceChipStubGeo, frameMat);
        stub.position.set(ca * (iceRingRadius + 0.028), sa * (iceRingRadius + 0.028), 0);
        stub.rotation.z = a - Math.PI * 0.5 + 0.14;
        spiresGroup.add(stub);
      } else {
        const isMain = !!sp.primary;
        const baseLen = isMain ? 0.175 : 0.105;
        const spire = new THREE.Mesh(isMain ? icePrimarySpireGeo : iceSecondarySpireGeo, frameMat);
        spire.scale.set(1, sp.len, 1);
        const radDist = iceRingRadius + (baseLen * sp.len) * 0.48;
        spire.position.set(ca * radDist, sa * radDist, 0);
        spire.rotation.z = a - Math.PI * 0.5;
        spiresGroup.add(spire);
      }
    });
    body.add(spiresGroup);

    const pane = new THREE.Mesh(iceDiscGeo, paneMat);
    pane.rotation.z = targetCrackRots[idx];
    body.add(pane);

    const coreCluster = new THREE.Group();
    coreCluster.rotation.z = targetCrackRots[idx] * 0.5;
    [
      [0, 0, 0],
      [0.35, 0, Math.PI / 3],
      [-0.35, 0, -Math.PI / 3],
    ].forEach(([rx, ry, rz]) => {
      const shA = new THREE.Mesh(iceCoreShardGeo, frameMat);
      shA.position.y = 0.058;
      const shB = new THREE.Mesh(iceCoreShardGeo, frameMat);
      shB.rotation.z = Math.PI;
      shB.position.y = -0.058;
      const pair = new THREE.Group();
      pair.add(shA, shB);
      pair.rotation.set(rx, ry, rz);
      coreCluster.add(pair);
    });
    if (targetGlowTex) {
      const heartSp = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
        map: targetGlowTex,
        color: 0xd8f3ff,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })));
      heartSp.scale.set(0.32, 0.32, 1);
      coreCluster.add(heartSp);
    }
    body.add(coreCluster);
    tg.add(body);

    // 底部再生法阵流光环（碎裂重构期间闪烁）
    const regenMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x5fd4ff,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const regenRing = new THREE.Mesh(iceRingRegenGeo, regenMat);
    regenRing.rotation.x = -Math.PI * 0.5;
    regenRing.position.set(spec.x, 0.06, spec.z);
    group.add(regenRing);
    group.add(tg);

    iceTargets.push({
      idx,
      group: tg,
      body,
      pane,
      coreCluster,
      baseCrackRot: targetCrackRots[idx],
      frameMat,
      paneMat,
      regenRing,
      regenMat,
      baseX: spec.x,
      baseY: spec.y,
      baseZ: spec.z,
      phase: spec.phase,
      state: 'alive', // 'alive' | 'shattered' | 'regen'
      timer: 0,
    });
  });

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 中景核心设施 2：精雕榫卯木质兵器架阵列（按 1.65m 主角黄金比例重铸 + 锻铁角码铆钉 + 零穿地剑桶，x: -7.8, z: -3.6）
   * -------------------------------------------------------------------------- */
  const rackGroup = new THREE.Group();
  rackGroup.name = 'training_weapon_rack';
  rackGroup.position.set(-7.8, 0, -3.6);

  // 橡木榫卯双层主架（宽 2.50m × 高 1.88m，A字双腿 + 锻铁底靴与角码铆钉 + 45°斜撑 + 背面交叉X撑 + 双竖向 U 槽剑托立柱）
  [-1.06, 1.06].forEach((rx) => {
    const foot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.11, 0.88)), darkWalnutMat);
    foot.position.set(rx, 0.055, 0);
    foot.castShadow = true;
    foot.receiveShadow = true;
    // 底脚前后锻铁包靴与黄铜锚栓
    [-0.41, 0.41].forEach((fz) => {
      const fShoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.12, 0.08)), ironMat);
      fShoe.position.set(rx, 0.06, fz);
      const fPin = new THREE.Mesh(rivetGeo, brassMat);
      fPin.scale.setScalar(0.8);
      fPin.position.set(rx, 0.125, fz);
      rackGroup.add(fShoe, fPin);
    });
    // 前后微倾 A 字形立柱腿
    const legFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.125, 1.80, 0.125)), darkWalnutMat);
    legFront.position.set(rx, 0.90, 0.16);
    legFront.rotation.x = -0.085;
    legFront.castShadow = true;
    const legBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.125, 1.80, 0.125)), darkWalnutMat);
    legBack.position.set(rx, 0.90, -0.16);
    legBack.rotation.x = 0.085;
    legBack.castShadow = true;
    // 侧面木横档与前后角斜撑
    const sideTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.09, 0.48)), warmWoodMat);
    sideTie.position.set(rx, 0.94, 0);
    const kneeFront = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.42, 0.08)), warmWoodMat);
    kneeFront.position.set(rx, 0.27, 0.29);
    kneeFront.rotation.x = 0.68;
    const kneeBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.42, 0.08)), warmWoodMat);
    kneeBack.position.set(rx, 0.27, -0.29);
    kneeBack.rotation.x = -0.68;
    // 顶部包铁加固箍、铆钉与雕花立柱帽
    const capBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.11, 0.32)), darkWalnutMat);
    capBlock.position.set(rx, 1.82, 0);
    const ironBracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.165, 0.14, 0.34)), ironMat);
    ironBracket.position.set(rx, 1.66, 0);
    const brkRivet = new THREE.Mesh(rivetGeo, brassMat);
    brkRivet.scale.setScalar(0.85);
    brkRivet.position.set(rx, 1.66, 0.175);
    rackGroup.add(foot, legFront, legBack, sideTie, kneeFront, kneeBack, capBlock, ironBracket, brkRivet);
  });

  // 三道主横梁 + 顶部雕花檐梁 + 底部兵器承托板
  const bottomTray = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.18, 0.075, 0.54)), darkWalnutMat);
  bottomTray.position.set(0, 0.17, 0);
  bottomTray.receiveShadow = true;
  rackGroup.add(bottomTray);

  [0.46, 1.08, 1.70].forEach((ry, idx) => {
    const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.42, 0.11, 0.135)), warmWoodMat);
    bar.position.set(0, ry, 0);
    bar.castShadow = true;
    rackGroup.add(bar);
    // 横梁两端角斜撑（knee braces）+ 端头铁箍
    if (idx > 0) {
      [-0.84, 0.84].forEach((bx) => {
        const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.072, 0.072)), darkWalnutMat);
        brace.position.set(bx, ry - 0.155, 0);
        brace.rotation.z = bx < 0 ? 0.72 : -0.72;
        rackGroup.add(brace);
      });
    }
  });
  // 顶部雕花檐板与中央维斯特利亚官方主徽鎏金圆牌（直绑 crest_vesteria_master）
  const crestBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.50, 0.145, 0.18)), darkWalnutMat);
  crestBeam.position.set(0, 1.88, 0);
  [-1.18, 1.18].forEach((ex) => {
    const endStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.16, 0.20)), ironMat);
    endStrap.position.set(ex, 1.88, 0);
    const endPin = new THREE.Mesh(rivetGeo, brassMat);
    endPin.scale.setScalar(0.8);
    endPin.position.set(ex, 1.88, 0.105);
    rackGroup.add(endStrap, endPin);
  });
  const rackCrestTex = typeof worldTex?.heraldryTexture === 'function'
    ? worldTex.heraldryTexture('crest_vesteria_master')
    : worldTex?.artTexture?.('crest_vesteria_master');
  const rackCrestMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: rackCrestTex || null,
    ...(rackCrestTex?.userData?.normalMap ? { normalMap: rackCrestTex.userData.normalMap, normalScale: new THREE.Vector2(0.40, 0.40) } : {}),
    ...(rackCrestTex?.userData?.roughnessMap ? { roughnessMap: rackCrestTex.userData.roughnessMap } : {}),
    color: rackCrestTex ? 0xffffff : 0x1658eb,
    roughness: 0.42,
    metalness: 0.18,
  }));
  const rackEmblem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.16, 0.17, 0.045, 20)), darkWalnutMat);
  rackEmblem.rotation.x = Math.PI * 0.5;
  rackEmblem.position.set(0, 1.88, 0.10);
  const rackEmblemFace = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.145, 24)), rackCrestMat);
  rackEmblemFace.position.set(0, 1.88, 0.126);
  const rackEmblemRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.016, 8, 20)), brassMat);
  rackEmblemRim.position.set(0, 1.88, 0.122);
  rackGroup.add(crestBeam, rackEmblem, rackEmblemFace, rackEmblemRim);

  // 背面交叉 X 型稳固木斜撑 + 中心铁铆钉压板（严格后置于 z = -0.16，与前方长剑清晰隔离 >= 0.34m）
  const xBraceGroup = new THREE.Group();
  xBraceGroup.name = 'rack_x_brace_group';
  [-0.54, 0.54].forEach((rotZ) => {
    const xBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.36, 0.076, 0.055)), darkWalnutMat);
    xBrace.position.set(0, 1.08, -0.16);
    xBrace.rotation.z = rotZ;
    xBraceGroup.add(xBrace);
  });
  const xPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.18, 0.072)), ironMat);
  xPlate.position.set(0, 1.08, -0.16);
  [[-0.055, -0.055], [0.055, -0.055], [-0.055, 0.055], [0.055, 0.055]].forEach(([rx, ry]) => {
    const xr = new THREE.Mesh(rivetGeo, brassMat);
    xr.scale.setScalar(0.65);
    xr.position.set(rx, 1.08 + ry, -0.12);
    xBraceGroup.add(xr);
  });
  xBraceGroup.add(xPlate);
  rackGroup.add(xBraceGroup);

  // 两根对称贯通式竖向带 U 型缺口剑托立柱（x = ±0.26，精准承托每把 1.04-1.14m 骑士长剑护手内侧与剑身中后段，零悬空！）
  const swordRowYs = [0.64, 0.89, 1.28, 1.53];
  const swordRowZ = 0.225;
  const contactShadeMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x160f0a,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  }));

  [-0.26, 0.26].forEach((px, pIdx) => {
    const postGrp = new THREE.Group();
    postGrp.name = pIdx === 0 ? 'rack_sword_post_L' : 'rack_sword_post_R';

    // 主竖向剑托立柱（坐实底托板 y=0.19，贯通至顶横梁 y=1.70）
    const upright = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.088, 1.54, 0.095)), darkWalnutMat);
    upright.position.set(px, 0.95, 0.14);
    upright.castShadow = true;
    upright.receiveShadow = true;
    postGrp.add(upright);

    // 立柱底脚包铁靴与上中下三道前后榫接拉梁
    const footCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.115, 0.06, 0.135)), ironMat);
    footCollar.position.set(px, 0.225, 0.14);
    postGrp.add(footCollar);
    [0.46, 1.08, 1.70].forEach((ty) => {
      const tie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.084, 0.175)), warmWoodMat);
      tie.position.set(px, ty, 0.068);
      const bolt = new THREE.Mesh(rivetGeo, brassMat);
      bolt.position.set(px, ty, 0.194);
      postGrp.add(tie, bolt);
    });

    // 4 组 U 型缺口剑托槽（底承面高度精确 = sy - 0.026，与剑刃底缘 0mm 实体压合 + 接触暗影压条！）
    swordRowYs.forEach((sy) => {
      const seatTopY = sy - 0.026; // 剑身 bladeBody 高 0.052，底缘严格落于 sy - 0.026
      const cradleBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.084, 0.040, 0.125)), warmWoodMat);
      cradleBase.position.set(px, seatTopY - 0.020, swordRowZ - 0.012);
      cradleBase.castShadow = true;
      const backCheek = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.084, 0.074, 0.022)), darkWalnutMat);
      backCheek.position.set(px, seatTopY + 0.024, swordRowZ - 0.030);
      const frontLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.084, 0.056, 0.022)), ironMat);
      frontLip.position.set(px, seatTopY + 0.016, swordRowZ + 0.036);
      const sidePin = new THREE.Mesh(rivetGeo, brassMat);
      sidePin.scale.setScalar(0.68);
      sidePin.position.set(px, seatTopY - 0.020, swordRowZ + 0.052);
      const contactStrip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.080, 0.044)), contactShadeMat);
      contactStrip.rotation.x = -Math.PI * 0.5;
      contactStrip.position.set(px, seatTopY + 0.0015, swordRowZ);

      postGrp.add(cradleBase, backCheek, frontLip, sidePin, contactStrip);
    });

    rackGroup.add(postGrp);
  });

  // 精钢骑士剑专属冷银精钢刃与香槟金护手材质（与深棕胡桃木剑架拉开高明度质感对比）
  const knightSteelBladeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc8d4e3,
    ...pbrProps(ironPbr, { normalScale: 0.14 }),
    roughness: 0.24,
    metalness: 0.82,
  }));
  const knightSteelFullerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ab0c8,
    ...pbrProps(ironPbr, { normalScale: 0.18 }),
    roughness: 0.30,
    metalness: 0.84,
  }));
  const champagneGuardMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3c270,
    ...pbrProps(ironPbr, { normalScale: 0.18 }),
    roughness: 0.26,
    metalness: 0.88,
  }));

  // 构建精雕立体训练剑 / 冷银精钢骑士剑（按 1.65m 主角比例重铸：收窄双棱剑刃 + 雕花弧翼护手 + 纹章护手芯 + 缠革棱柄 + 多面配重球）
  function buildPracticeSword(len = 1.08, { steel = false } = {}) {
    const sw = new THREE.Group();
    const bladeLen = len * 0.76;
    const bladeMainMat = steel ? knightSteelBladeMat : warmWoodMat;
    const bladeCenterMat = steel ? knightSteelFullerMat : darkWalnutMat;
    const guardMainMat = steel ? champagneGuardMat : ironMat;
    const guardAccMat = steel ? champagneGuardMat : brassMat;

    // 剑刃主体（紧接护手起始至锥尖，双棱脊线 + 血槽层次）
    const bodySpan = bladeLen * 0.82;
    const bladeStart = -len * 0.105;
    const bladeBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bodySpan, 0.052, 0.018)), bladeMainMat);
    bladeBody.name = 'sword_blade_body';
    bladeBody.position.x = bladeStart + bodySpan * 0.5;
    const bladeSpine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bodySpan * 0.90, 0.022, 0.028)), bladeCenterMat);
    bladeSpine.name = 'sword_blade_spine';
    bladeSpine.position.x = bladeStart + bodySpan * 0.46;
    const tipLen = bladeLen * 0.22;
    const bladeTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.030, tipLen, 4)), bladeMainMat);
    bladeTip.name = 'sword_blade_tip';
    bladeTip.rotation.z = -Math.PI * 0.5;
    bladeTip.rotation.x = Math.PI * 0.25;
    bladeTip.scale.set(1, 1, 0.44);
    bladeTip.position.x = bladeStart + bodySpan + tipLen * 0.48;
    const safetyTip = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(steel ? 0.011 : 0.016, 6, 6)),
      steel ? knightSteelBladeMat : leatherWrapMat
    );
    safetyTip.position.x = bladeStart + bodySpan + tipLen * 0.96;

    // 弧形翼状精雕护手（带护手箍、微弯双翼、圆珠收头与中央皇家蓝/黄铜纹章盾芯）
    const guardCenter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.098, 0.058)), guardMainMat);
    guardCenter.name = 'sword_guard_center';
    guardCenter.position.x = -len * 0.12;
    const guardWingUp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.034, 0.105, 0.038)), guardMainMat);
    guardWingUp.position.set(-len * 0.105, 0.088, 0);
    guardWingUp.rotation.z = -0.26;
    const guardWingDn = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.034, 0.105, 0.038)), guardMainMat);
    guardWingDn.position.set(-len * 0.105, -0.088, 0);
    guardWingDn.rotation.z = 0.26;
    const guardKnobUp = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.025, 8, 8)), guardAccMat);
    guardKnobUp.position.set(-len * 0.090, 0.142, 0);
    const guardKnobDn = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.025, 8, 8)), guardAccMat);
    guardKnobDn.position.set(-len * 0.090, -0.142, 0);
    const ecusson = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.034, 0)), steel ? royalBlueMat : brassMat);
    ecusson.position.set(-len * 0.115, 0, 0);
    ecusson.scale.set(0.6, 1.0, 1.15);

    // 梭形缠革剑柄 + 4 道缠皮/金丝凸棱环
    const gripLen = len * 0.21;
    const hilt = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.025, gripLen, 8)), royalBlueMat);
    hilt.rotation.z = Math.PI * 0.5;
    hilt.position.x = -len * 0.245;
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.024, 0.0055, 6, 10)),
        steel ? champagneGuardMat : leatherWrapMat
      );
      rib.rotation.y = Math.PI * 0.5;
      rib.position.x = -len * 0.180 - r * (gripLen * 0.22);
      sw.add(rib);
    }

    // 多面菱形银铜配重球（faceted pommel）+ 尾部铆钉珠
    const pommelCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.026, 0.020, 0.028, 8)), guardAccMat);
    pommelCollar.rotation.z = Math.PI * 0.5;
    pommelCollar.position.x = -len * 0.352;
    const pommel = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 1)), steel ? knightSteelBladeMat : silverMat);
    pommel.position.x = -len * 0.392;
    pommel.scale.set(1.18, 0.92, 0.85);
    const peen = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.015, 6, 6)), guardAccMat);
    peen.position.x = -len * 0.442;

    sw.add(
      bladeBody, bladeSpine, bladeTip, safetyTip,
      guardCenter, guardWingUp, guardWingDn, guardKnobUp, guardKnobDn, ecusson,
      hilt, pommelCollar, pommel, peen
    );
    return sw;
  }

  // 4 把水平骑士/训练长剑（1.04–1.14m 贴合 1.65m 角色比例，木-冷银钢交错陈列，剑刃跨坐双 U 托槽零悬空！）
  const rackSwords = [];
  [
    { sy: swordRowYs[0], sl: 1.12, steel: false },
    { sy: swordRowYs[1], sl: 1.06, steel: true },
    { sy: swordRowYs[2], sl: 1.14, steel: false },
    { sy: swordRowYs[3], sl: 1.04, steel: true },
  ].forEach(({ sy, sl, steel }, sIdx) => {
    const sw = buildPracticeSword(sl, { steel });
    sw.name = `rack_sword_${sIdx}`;
    sw.position.set(-0.24, sy, swordRowZ);
    rackGroup.add(sw);
    rackSwords.push(sw);
  });
  // 第 2 柄作为挥斩互动时隐藏/抽出的主角木剑
  const heroRackSword = rackSwords[2];

  // 两柄斜立银饰长枪（校准至 2.28m 骑士长枪比例，向内倾靠实武器架顶檐横梁 crestBeam x=±1.25，枪镦底尖 y >= 0.002 零穿地！）
  [-1.40, 1.40].forEach((sx, i) => {
    const spear = new THREE.Group();
    const shaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 1.94, 8)), darkWalnutMat);
    shaft.position.y = 1.05;
    const buttCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.029, 0.11, 6)), ironMat);
    buttCap.rotation.x = Math.PI;
    buttCap.position.y = 0.058;
    const collar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.034, 0.085, 8)), brassMat);
    collar.position.y = 1.99;
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.052, 0.30, 4)), silverMat);
    tip.position.y = 2.16;
    const wing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.145, 0.034, 0.024)), ironMat);
    wing.position.y = 2.02;
    const tassel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.018, 0.18, 6)), royalBlueMat);
    tassel.position.y = 1.89;
    spear.add(shaft, buttCap, collar, tip, wing, tassel);
    spear.position.set(sx, 0.004, -0.04);
    spear.rotation.z = i === 0 ? -0.080 : 0.080;
    rackGroup.add(spear);
  });

  // 左侧升级版精雕微弧骑士蓝鸢盾（Heater Shield：按 1.65m 主角比例重铸为 0.56×0.78m + 完整香槟金锻铁包边 + 14 枚铆钉 + 稳落沙面零穿地！）
  const heaterShape = new THREE.Shape();
  heaterShape.moveTo(-0.265, 0.36);
  heaterShape.lineTo(0.265, 0.36);
  heaterShape.lineTo(0.265, 0.06);
  heaterShape.quadraticCurveTo(0.235, -0.22, 0, -0.38);
  heaterShape.quadraticCurveTo(-0.235, -0.22, -0.265, 0.06);
  heaterShape.closePath();
  const heaterGeo = tracker.geo(new THREE.ExtrudeGeometry(heaterShape, {
    depth: 0.038,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.011,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  const hPos = heaterGeo.attributes.position;
  const hUv = heaterGeo.attributes.uv;
  const shieldCurveZ = (x) => (1.0 - Math.min(1.0, (x / 0.28) * (x / 0.28))) * 0.052;
  for (let i = 0; i < hPos.count; i++) {
    const px = hPos.getX(i);
    const py = hPos.getY(i);
    const pz = hPos.getZ(i);
    hPos.setZ(i, pz + shieldCurveZ(px));
    if (hUv) {
      hUv.setXY(i, (px + 0.28) / 0.56, (py + 0.39) / 0.76);
    }
  }
  hPos.needsUpdate = true;
  if (hUv) hUv.needsUpdate = true;
  heaterGeo.computeVertexNormals();

  const heaterSuite = createHeaterShieldTexture(THREE, tracker);
  const heaterFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: heaterSuite.map ? 0xffffff : 0x1658eb,
    ...(heaterSuite.map ? { map: heaterSuite.map } : {}),
    ...(heaterSuite.bumpMap ? { bumpMap: heaterSuite.bumpMap, bumpScale: 0.014 } : {}),
    roughness: 0.42,
    metalness: 0.28,
  }));

  const heaterShield = new THREE.Group();
  heaterShield.name = 'training_heater_shield';
  const hBody = new THREE.Mesh(heaterGeo, heaterFaceMat);
  hBody.castShadow = true;
  hBody.receiveShadow = true;

  const rimPts2D = heaterShape.getSpacedPoints(36);
  const rimPts3D = rimPts2D.map((pt) => new THREE.Vector3(pt.x, pt.y, 0.025 + shieldCurveZ(pt.x)));
  const rimCurve = new THREE.CatmullRomCurve3(rimPts3D, true, 'catmullrom', 0.15);
  const hIronBorder = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(rimCurve, 52, 0.020, 8, true)), ironMat);
  hIronBorder.castShadow = true;
  const goldTrimPts3D = rimPts2D.map((pt) => new THREE.Vector3(pt.x * 0.94, pt.y * 0.94, 0.048 + shieldCurveZ(pt.x * 0.94)));
  const goldTrimCurve = new THREE.CatmullRomCurve3(goldTrimPts3D, true, 'catmullrom', 0.15);
  const hGoldFillet = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(goldTrimCurve, 44, 0.0085, 6, true)), brassMat);

  const rivetRingPts = heaterShape.getSpacedPoints(14);
  for (let i = 0; i < 14; i++) {
    const pt = rivetRingPts[i];
    const rx = pt.x * 0.89;
    const ry = pt.y * 0.89;
    const rv = new THREE.Mesh(rivetGeo, i % 2 === 0 ? brassMat : silverMat);
    rv.scale.setScalar(0.68);
    rv.position.set(rx, ry, 0.052 + shieldCurveZ(rx));
    heaterShield.add(rv);
  }

  const hBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.056, 1)), brassMat);
  hBoss.position.set(0, 0.03, 0.068 + shieldCurveZ(0));
  hBoss.scale.set(0.92, 1.15, 0.42);
  const hBossRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.060, 0.008, 6, 18)), silverMat);
  hBossRing.position.set(0, 0.03, 0.058 + shieldCurveZ(0));
  const hBackStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.045, 0.034)), leatherWrapMat);
  hBackStrap.position.set(0, 0.06, -0.008 + shieldCurveZ(0) * 0.5);
  heaterShield.add(hBody, hIronBorder, hGoldFillet, hBoss, hBossRing, hBackStrap);
  heaterShield.position.set(-1.58, 0.402, 0.22);
  heaterShield.rotation.set(-0.28, 0.22, -0.02);
  rackGroup.add(heaterShield);

  // 凸面实木锻铁包边黄铜盾心圆盾 Buckler（校准为 0.58m 直径真实手盾比例，底缘精确落沙 y >= 0.002，与蓝鸢盾清晰分离！）
  const buckler = new THREE.Group();
  buckler.name = 'training_buckler_shield';
  const bucklerWoodGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.054),
    new THREE.Vector2(0.095, 0.049),
    new THREE.Vector2(0.195, 0.032),
    new THREE.Vector2(0.270, 0.008),
    new THREE.Vector2(0.282, -0.014),
    new THREE.Vector2(0.002, -0.014),
  ], 26));
  bucklerWoodGeo.rotateX(Math.PI * 0.5);
  const bBody = new THREE.Mesh(bucklerWoodGeo, warmWoodMat);
  bBody.castShadow = true;

  const bPaintRingGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.110, 0.050),
    new THREE.Vector2(0.185, 0.036),
    new THREE.Vector2(0.240, 0.020),
  ], 26));
  bPaintRingGeo.rotateX(Math.PI * 0.5);
  const bPaintRing = new THREE.Mesh(bPaintRingGeo, royalBlueMat);

  const bRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.278, 0.022, 10, 28)), ironMat);
  bRim.position.z = 0.0;

  const umboGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.105),
    new THREE.Vector2(0.040, 0.098),
    new THREE.Vector2(0.068, 0.075),
    new THREE.Vector2(0.080, 0.052),
    new THREE.Vector2(0.104, 0.048),
    new THREE.Vector2(0.104, 0.040),
  ], 20));
  umboGeo.rotateX(Math.PI * 0.5);
  const bBoss = new THREE.Mesh(umboGeo, brassMat);
  buckler.add(bBody, bPaintRing, bRim, bBoss);
  for (let rv = 0; rv < 6; rv++) {
    const ra = (rv / 6) * Math.PI * 2;
    const bossStud = new THREE.Mesh(rivetGeo, silverMat);
    bossStud.position.set(Math.cos(ra) * 0.090, Math.sin(ra) * 0.090, 0.050);
    bossStud.scale.setScalar(0.62);
    buckler.add(bossStud);
  }
  for (let rv = 0; rv < 12; rv++) {
    const ra = (rv / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(rivetGeo, brassMat);
    stud.scale.setScalar(0.76);
    stud.position.set(Math.cos(ra) * 0.252, Math.sin(ra) * 0.252, 0.018);
    buckler.add(stud);
  }
  buckler.position.set(-2.22, 0.330, 0.38);
  buckler.rotation.set(-0.30, 0.48, 0.02);
  rackGroup.add(buckler);

  // 右侧真正中空壁双箍铆钉木制剑鞘桶（h=0.62m，内部 3 柄 0.90m 备用剑精准坐实桶内底 y=0.14 彻底杜绝 21cm 穿地！）
  const caskProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.220, 0.0),
    new THREE.Vector2(0.246, 0.19),
    new THREE.Vector2(0.268, 0.44),
    new THREE.Vector2(0.275, 0.62),
    new THREE.Vector2(0.238, 0.62),
    new THREE.Vector2(0.230, 0.42),
    new THREE.Vector2(0.200, 0.12),
    new THREE.Vector2(0.002, 0.12),
  ];
  const bucket = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(caskProfile, 22)), darkWalnutMat);
  bucket.position.set(1.68, 0, 0.22);
  bucket.castShadow = true;
  bucket.receiveShadow = true;
  [[0.16, 0.247], [0.48, 0.272]].forEach(([by, br]) => {
    const bBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(br, 0.014, 8, 24)), ironMat);
    bBand.rotation.x = Math.PI * 0.5;
    bBand.position.set(1.68, by, 0.22);
    rackGroup.add(bBand);
    for (let rk = 0; rk < 6; rk++) {
      const ra = (rk / 6) * Math.PI * 2;
      const bRiv = new THREE.Mesh(rivetGeo, brassMat);
      bRiv.scale.setScalar(0.55);
      bRiv.position.set(1.68 + Math.cos(ra) * (br + 0.011), by, 0.22 + Math.sin(ra) * (br + 0.011));
      rackGroup.add(bRiv);
    }
  });
  rackGroup.add(bucket);
  // 3 柄自然斜插在空心木桶内的练习剑（origin y=0.80, len=0.90 -> 剑尖实坐桶底 y≈0.14，零穿桶底零穿地！）
  [
    { ox: -0.04, oz: -0.03, rz: -Math.PI * 0.5 + 0.15, rx: 0.10, ry: 0.35 },
    { ox: 0.04,  oz: 0.03,  rz: -Math.PI * 0.5 - 0.14, rx: -0.10, ry: 1.45 },
    { ox: 0.01,  oz: -0.04, rz: -Math.PI * 0.5 + 0.11, rx: -0.12, ry: -0.85 },
  ].forEach((sp) => {
    const spareSw = buildPracticeSword(0.90);
    spareSw.position.set(1.68 + sp.ox, 0.80, 0.22 + sp.oz);
    spareSw.rotation.set(sp.rx, sp.ry, sp.rz);
    rackGroup.add(spareSw);
  });

  // 鼓腹沉实束口粗麻布沙袋（缩放至 0.64m 真实演武沙袋比例，底面紧贴地面零穿地）
  const sandbagProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.205, 0.0),
    new THREE.Vector2(0.255, 0.075),
    new THREE.Vector2(0.260, 0.20),
    new THREE.Vector2(0.232, 0.33),
    new THREE.Vector2(0.172, 0.44),
    new THREE.Vector2(0.094, 0.52),
    new THREE.Vector2(0.132, 0.595),
    new THREE.Vector2(0.152, 0.645),
    new THREE.Vector2(0.118, 0.658),
    new THREE.Vector2(0.074, 0.54),
    new THREE.Vector2(0.002, 0.53),
  ];
  const sandbagGeo = tracker.geo(new THREE.LatheGeometry(sandbagProfile, 28));
  const sbPos = sandbagGeo.attributes.position;
  for (let i = 0; i < sbPos.count; i++) {
    const x = sbPos.getX(i);
    const y = sbPos.getY(i);
    const z = sbPos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.02) {
      const ang = Math.atan2(z, x);
      const neckWeight = Math.exp(-Math.pow((y - 0.525) / 0.12, 2));
      const mouthWeight = y > 0.55 ? (y - 0.55) * 6.5 : 0;
      const bellySlump = y > 0.05 && y < 0.44 ? Math.sin(y * 12.5 + ang * 2.0) * 0.010 : 0;
      const cinchPleat = (Math.sin(ang * 9.0) * 0.013 + Math.cos(ang * 5.0 + 0.7) * 0.009) * (neckWeight * 1.15 + mouthWeight * 0.65 + 0.18);
      const nr = Math.max(0.02, r + cinchPleat + bellySlump);
      const scaleR = nr / r;
      sbPos.setX(i, x * scaleR);
      sbPos.setZ(i, z * scaleR);
    }
  }
  sbPos.needsUpdate = true;
  sandbagGeo.computeVertexNormals();

  const sandbagGroup = new THREE.Group();
  sandbagGroup.position.set(2.24, 0.012, 0.14);
  sandbagGroup.rotation.z = 0.055;
  const sandbag = new THREE.Mesh(sandbagGeo, burlapMat);
  sandbag.castShadow = true;
  sandbag.receiveShadow = true;
  [0.508, 0.534].forEach((ty) => {
    const tie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.015, 8, 22)), hempRopeMat);
    tie.rotation.x = Math.PI * 0.5;
    tie.position.y = ty;
    sandbagGroup.add(tie);
  });
  const ropeTailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.10, 0.525, 0.02),
    new THREE.Vector3(0.16, 0.455, 0.05),
    new THREE.Vector3(0.175, 0.38, 0.04),
  ]);
  const ropeTail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ropeTailCurve, 8, 0.011, 6, false)), hempRopeMat);
  sandbagGroup.add(sandbag, ropeTail);
  rackGroup.add(sandbagGroup);
  group.add(rackGroup);

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 中景核心设施 3：三座 12 槽纹车床石柱 + 银莲晶托 + 多棱霜晶簇测力石墩（校准 1.65m 优雅石墩比例，x: -0.6, 1.4, 3.4, z: -4.2）
   * -------------------------------------------------------------------------- */
  const manaPillars = [];
  const pillarConfigs = [
    { x: -0.6, h: 0.78, tierName: '初级·碧水微澜', col: 0x2baae8, em: 0x0284c7, coreCol: 0x0c63b8, coreEm: 0x0369a1 },
    { x: 1.4,  h: 1.06, tierName: '中阶·霜晶共鸣', col: 0x2590ea, em: 0x0b6bcb, coreCol: 0x104eb8, coreEm: 0x1d4ed8 },
    // 第 3 根最高白石柱顶冰晶：通透冰晶青外棱 + 皇家蓝深冷芯，与远景雪白城堡清晰拉开高对比层次！
    { x: 3.4,  h: 1.38, tierName: '大魔导·冰蓝圣域', col: 0x1874dc, em: 0x1246b8, coreCol: 0x0a2b8c, coreEm: 0x1e40af },
  ];

  // 金属莲瓣晶托花瓣几何体（微弧尖瓣，6 片环绕托举悬浮冰晶簇）
  const lotusPetalShape = new THREE.Shape();
  lotusPetalShape.moveTo(0, 0);
  lotusPetalShape.quadraticCurveTo(0.068, 0.065, 0.052, 0.175);
  lotusPetalShape.quadraticCurveTo(0.020, 0.25, 0, 0.285);
  lotusPetalShape.quadraticCurveTo(-0.020, 0.25, -0.052, 0.175);
  lotusPetalShape.quadraticCurveTo(-0.068, 0.065, 0, 0);
  const lotusPetalGeo = tracker.geo(new THREE.ExtrudeGeometry(lotusPetalShape, {
    depth: 0.015,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  }));

  // 辅助构建双尖六棱霜晶柱几何（真实自然晶柱而非粗暴八面体）
  function buildDoublePointHexCrystal(rad, bodyH, tipH) {
    const profile = [
      new THREE.Vector2(0.002, -(bodyH * 0.5 + tipH)),
      new THREE.Vector2(rad, -bodyH * 0.5),
      new THREE.Vector2(rad * 0.94, bodyH * 0.5),
      new THREE.Vector2(0.002, bodyH * 0.5 + tipH),
    ];
    return tracker.geo(new THREE.LatheGeometry(profile, 6));
  }

  pillarConfigs.forEach((cfg, idx) => {
    const pg = new THREE.Group();
    pg.position.set(cfg.x, 0, -4.2);

    // 1. 车床旋削古典线脚石柱座（收纤至 0.86m 底径，阶梯柱础 + 收腰柱身 + 倒角挑檐柱头）
    const topY = 0.20 + cfg.h + 0.14;
    const pedProfile = [
      new THREE.Vector2(0.43, 0.0),
      new THREE.Vector2(0.43, 0.09),
      new THREE.Vector2(0.38, 0.13),
      new THREE.Vector2(0.36, 0.20),
      new THREE.Vector2(0.30, 0.26),
      new THREE.Vector2(0.27, 0.28 + cfg.h * 0.12),
      new THREE.Vector2(0.24, 0.20 + cfg.h * 0.84),
      new THREE.Vector2(0.27, 0.20 + cfg.h * 0.94),
      new THREE.Vector2(0.34, 0.20 + cfg.h + 0.05),
      new THREE.Vector2(0.36, topY),
      new THREE.Vector2(0.24, topY),
      new THREE.Vector2(0.20, topY - 0.04),
      new THREE.Vector2(0.002, topY - 0.04),
    ];
    const pedestal = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 18)), porcelainMat);
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    pg.add(pedestal);

    // 12 道古典垂直石雕凹槽肋棱 + 中腰鎏金环带与皇家蓝菱形徽饰
    const fluteGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.027, cfg.h * 0.76, 8));
    for (let f = 0; f < 12; f++) {
      const fa = (f / 12) * Math.PI * 2;
      const flute = new THREE.Mesh(fluteGeo, porcelainTrimMat);
      flute.position.set(Math.cos(fa) * 0.255, 0.20 + cfg.h * 0.50, Math.sin(fa) * 0.255);
      pg.add(flute);
    }
    const waistRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.270, 0.015, 8, 22)), brassMat);
    waistRing.rotation.x = Math.PI * 0.5;
    waistRing.position.y = 0.20 + cfg.h * 0.50;
    const frontGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.052, 0)), royalBlueMat);
    frontGem.scale.set(0.85, 1.25, 0.36);
    frontGem.position.set(0, 0.20 + cfg.h * 0.50, 0.280);
    pg.add(waistRing, frontGem);

    // 柱颈银金双箍环
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.275, 0.020, 8, 22)), silverMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.20 + cfg.h * 0.88;
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.015, 8, 22)), brassMat);
    goldBand.rotation.x = Math.PI * 0.5;
    goldBand.position.y = topY - 0.01;
    pg.add(band, goldBand);

    // 2. 银金 6 瓣金属莲华晶托（托举悬浮冰晶簇）
    const cradleCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.14, 0.085, 14)), silverMat);
    cradleCup.position.y = topY + 0.035;
    pg.add(cradleCup);
    for (let k = 0; k < 6; k++) {
      const pa = (k / 6) * Math.PI * 2;
      const petalHolder = new THREE.Group();
      petalHolder.position.set(Math.cos(pa) * 0.155, topY + 0.035, Math.sin(pa) * 0.155);
      petalHolder.rotation.y = -pa + Math.PI * 0.5;
      const petal = new THREE.Mesh(lotusPetalGeo, k % 2 === 0 ? silverMat : brassMat);
      petal.rotation.x = 0.54;
      petalHolder.add(petal);
      pg.add(petalHolder);
    }

    // 3. 多棱面霜晶簇核心（通透冰晶青外棱 + 嵌套皇家蓝冷芯内晶）
    const crystalMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: cfg.col,
      emissive: new THREE.Color(cfg.em),
      emissiveIntensity: idx === 2 ? 0.42 : 0.34,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: idx === 2 ? 0.94 : 0.90,
      flatShading: true,
    }));
    const crystalCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: cfg.coreCol,
      emissive: new THREE.Color(cfg.coreEm),
      emissiveIntensity: idx === 2 ? 0.62 : 0.42,
      roughness: 0.16,
      metalness: 0.24,
      flatShading: true,
    }));
    const sc = 0.92 + idx * 0.12;
    const crystal = new THREE.Group();
    const mainShard = new THREE.Mesh(buildDoublePointHexCrystal(0.105 * sc, 0.26 * sc, 0.16 * sc), crystalMat);
    const innerCore = new THREE.Mesh(buildDoublePointHexCrystal(0.062 * sc, 0.18 * sc, 0.12 * sc), crystalCoreMat);
    crystal.add(mainShard, innerCore);
    const satSpecs = [
      [0.105, -0.04, 0.035, 0.056, 0.16, 0.10, 0.14, 0.4, -0.34],
      [-0.095, -0.035, 0.055, 0.052, 0.15, 0.09, 0.22, 1.8, 0.32],
      [0.035, -0.05, -0.105, 0.050, 0.14, 0.09, -0.34, 3.1, -0.12],
      [-0.070, -0.06, -0.080, 0.045, 0.13, 0.08, -0.26, 4.7, 0.28],
    ];
    satSpecs.forEach(([sx, sy, sz, r, bh, th, rx, ry, rz], sIdx) => {
      const satMat = (idx === 2 && sIdx < 2) ? crystalCoreMat : crystalMat;
      const sat = new THREE.Mesh(buildDoublePointHexCrystal(r * sc, bh * sc, th * sc), satMat);
      sat.position.set(sx * sc, sy * sc, sz * sc);
      sat.rotation.set(rx, ry, rz);
      crystal.add(sat);
    });
    if (targetGlowTex) {
      const coreSp = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
        map: targetGlowTex,
        color: idx === 2 ? 0x1e6ce8 : cfg.col,
        transparent: true,
        opacity: idx === 2 ? 0.34 : 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })));
      coreSp.scale.set(0.50 * sc, 0.62 * sc, 1);
      crystal.add(coreSp);
    }
    const crystalBaseY = topY + 0.30;
    crystal.position.y = crystalBaseY;

    // 激活时亮起的垂直符文光柱与双层旋转魔力环
    const haloRingMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: cfg.col,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const haloRing1 = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.40, 0.52, 28)), haloRingMat);
    haloRing1.rotation.x = -Math.PI * 0.5;
    haloRing1.position.y = topY + 0.20;

    const haloRing2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46 + idx * 0.07, 0.020, 8, 32)), haloRingMat);
    haloRing2.position.y = crystalBaseY + 0.06;

    const beamMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: cfg.col,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const beamH = 2.2 + idx * 1.05;
    const beam = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.34, beamH, 16, 1, true)), beamMat);
    beam.position.y = topY + beamH * 0.5;

    const pLight = new THREE.PointLight(cfg.col, 0, 9.5, 1.6);
    pLight.position.y = crystalBaseY + 0.24;

    pg.add(crystal, haloRing1, haloRing2, beam, pLight);
    group.add(pg);

    manaPillars.push({
      idx,
      cfg,
      crystal,
      crystalMat,
      haloRing1,
      haloRing2,
      haloRingMat,
      beam,
      beamMat,
      pLight,
      baseY: crystalBaseY,
      level: 0,
      targetLevel: 0,
    });
  });

  // 测力石墩间的霜晶共鸣连桥光束（阶位 2 与 阶位 3 激活时依次连通）
  const manaBridgeLinks = [];
  for (let bi = 0; bi < 2; bi++) {
    const a = pillarConfigs[bi];
    const b = pillarConfigs[bi + 1];
    const pA = new THREE.Vector3(a.x, 0.20 + a.h + 0.44, -4.2);
    const pB = new THREE.Vector3(b.x, 0.20 + b.h + 0.44, -4.2);
    const mid = pA.clone().lerp(pB, 0.5);
    mid.y += 0.24;
    const linkCurve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
    const linkMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: bi === 0 ? 0x5fd4ff : 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const linkMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(linkCurve, 18, 0.032, 6, false)), linkMat);
    group.add(linkMesh);
    manaBridgeLinks.push({ mesh: linkMesh, mat: linkMat, requireIdx: bi + 1 });
  }

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 中景核心设施 4：4 面高杆迎风维斯特利亚官方 GPT 纹章军旗（H.createHeraldicBannerMesh，位于开间后侧 z = -6.02，与柱位路灯错开 >= 2.5m！）
   * -------------------------------------------------------------------------- */
  const courtyardBanners = [];
  const flagPositions = [-10.7, -5.7, 4.3, 14.3];
  const poleCollarGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.10, 0.24));

  flagPositions.forEach((fx, idx) => {
    const fg = new THREE.Group();
    fg.position.set(fx, 0, -6.02);

    const poleBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.26, 0.52, 8)), porcelainTrimMat);
    poleBase.position.y = 0.26;
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.075, 6.5, 8)), ironMat);
    pole.position.y = 3.25;
    pole.castShadow = true;
    const spearFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.11, 0.34, 6)), silverMat);
    spearFinial.position.y = 6.62;
    const collarArm = new THREE.Mesh(poleCollarGeo, ironMat);
    collarArm.position.set(0, 6.02, 0.09);

    // 统一接入 H.createHeraldicBannerMesh（外翼公爵府皇家蓝银莲旗 banner_vesteria_hallway 与演武核心绯红金剑战旗 banner_asra_combat 交错，完整展现动漫精绘丝绸与底边金流苏！）
    const bannerTexKey = (idx === 1 || idx === 2) ? 'banner_asra_combat' : 'banner_vesteria_hallway';
    if (typeof H.createHeraldicBannerMesh === 'function') {
      const bHandle = H.createHeraldicBannerMesh(tracker, {
        textureKey: bannerTexKey,
        width: 1.24,
        height: 2.52,
        hemStyle: 'straight',
        pleats: 3,
        foldDepth: 0.055,
        withRod: true,
        withFringe: false,
        withBrackets: false,
        goldColor: 0xe2d09c,
        anchor: 'top',
      });
      bHandle.position.set(0, 5.99, 0.20);
      fg.add(poleBase, pole, spearFinial, collarArm, bHandle);
      courtyardBanners.push({ handle: bHandle, phase: idx * 1.55 });
    } else {
      const hTex = typeof worldTex?.heraldryTexture === 'function'
        ? worldTex.heraldryTexture(bannerTexKey)
        : worldTex?.artTexture?.(bannerTexKey);
      const flagMat = tracker.mat(new THREE.MeshStandardMaterial({
        map: hTex,
        color: 0xffffff,
        roughness: 0.80,
        metalness: 0.06,
        side: THREE.DoubleSide,
      }));
      const flagMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.24, 2.52)), flagMat);
      flagMesh.position.set(0, 4.73, 0.20);
      fg.add(poleBase, pole, spearFinial, collarArm, flagMesh);
    }
    group.add(fg);
  });

  /* --------------------------------------------------------------------------
   * PASS 1 & 2 · 中景核心设施 5：雷纳德叔叔留下的长椅、旧木剑、擦剑布与羊皮手札
   * -------------------------------------------------------------------------- */
  const benchArea = new THREE.Group();
  benchArea.position.set(-11.6, 0, -2.2);

  const bench = H.createWoodenBench(tracker, { scale: 1.08 });
  benchArea.add(bench);

  // 斜倚在长椅右侧的雷纳德旧木剑（校准 1.06m 比例，配重球底缘稳落沙面 y >= 0.005）
  const reynardSword = buildPracticeSword(1.06);
  reynardSword.position.set(0.95, 0.50, 0.16);
  reynardSword.rotation.set(0.14, -0.35, 1.28);
  benchArea.add(reynardSword);

  // 局部圆角矩形轮廓工具（用于擦剑布叠层、圆角矮凳面与倒角磨刀石精雕）
  const makeRoundedRectShape = (w, d, r) => {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const rad = Math.min(r, hw * 0.9, hd * 0.9);
    const sh = new THREE.Shape();
    sh.moveTo(-hw + rad, -hd);
    sh.lineTo(hw - rad, -hd);
    sh.quadraticCurveTo(hw, -hd, hw, -hd + rad);
    sh.lineTo(hw, hd - rad);
    sh.quadraticCurveTo(hw, hd, hw - rad, hd);
    sh.lineTo(-hw + rad, hd);
    sh.quadraticCurveTo(-hw, hd, -hw, hd - rad);
    sh.lineTo(-hw, -hd + rad);
    sh.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
    return sh;
  };

  // 折好的亚麻擦剑布（置在长椅左端：双层圆角倒角软布叠层 + 卷边褶皱 + 皇家蓝滚边丝条与铜扣）
  const clothBump = worldTex?.bumps?.tapestry || null;
  const clothMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6dec8,
    ...(clothBump ? { bumpMap: clothBump, bumpScale: 0.012 } : {}),
    roughness: 0.90,
    metalness: 0.02,
  }));
  const clothGroup = new THREE.Group();
  clothGroup.position.set(-0.62, 0.514, 0.04);
  clothGroup.rotation.y = 0.22;

  const clothBaseGeo = tracker.geo(new THREE.ExtrudeGeometry(makeRoundedRectShape(0.34, 0.24, 0.042), {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 3,
  }));
  clothBaseGeo.rotateX(Math.PI * 0.5);
  const clothBase = new THREE.Mesh(clothBaseGeo, clothMat);
  clothBase.position.y = 0.024;
  clothBase.castShadow = true;

  const clothTopGeo = tracker.geo(new THREE.ExtrudeGeometry(makeRoundedRectShape(0.28, 0.19, 0.036), {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    bevelSegments: 3,
  }));
  clothTopGeo.rotateX(Math.PI * 0.5);
  const clothTop = new THREE.Mesh(clothTopGeo, clothMat);
  clothTop.position.set(0.01, 0.049, -0.006);
  clothTop.rotation.y = 0.08;
  clothTop.castShadow = true;

  // 柔和折边卷褶与皇家蓝织边滚条 + 香槟金微绣扣
  const clothCreaseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.155, 0.022, -0.095),
    new THREE.Vector3(-0.168, 0.028, -0.025),
    new THREE.Vector3(-0.164, 0.024, 0.055),
    new THREE.Vector3(-0.145, 0.018, 0.105),
  ]);
  const clothCrease = new THREE.Mesh(
    tracker.geo(new THREE.TubeGeometry(clothCreaseCurve, 10, 0.013, 7, false)),
    clothMat
  );
  clothCrease.scale.set(1.0, 0.55, 1.0);
  const clothTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.004, 0.014)), royalBlueMat);
  clothTrim.position.set(0.012, 0.057, 0.064);
  clothTrim.rotation.y = 0.08;
  const clothClasp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.005, 10)), brassMat);
  clothClasp.position.set(0.10, 0.058, 0.062);
  clothGroup.add(clothBase, clothTop, clothCrease, clothTrim, clothClasp);
  benchArea.add(clothGroup);

  // 长椅旁精雕低木矮凳（圆角倒角实木凳面 + 车削纺锤外撇四腿 + H 型横撑 + 锻铁包角铆钉）
  const stoolGroup = new THREE.Group();
  stoolGroup.position.set(-1.35, 0, 0.15);

  const stoolSeatGeo = tracker.geo(new THREE.ExtrudeGeometry(makeRoundedRectShape(0.56, 0.40, 0.048), {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.009,
    bevelSegments: 3,
  }));
  stoolSeatGeo.rotateX(Math.PI * 0.5);
  const stoolSeat = new THREE.Mesh(stoolSeatGeo, warmWoodMat);
  stoolSeat.position.y = 0.331;
  stoolSeat.castShadow = true;
  stoolSeat.receiveShadow = true;
  stoolGroup.add(stoolSeat);

  // 四面收腰裙板框 + 四角锻铁包角铁码与黄铜铆钉
  const apronFBGeo = tracker.geo(new THREE.BoxGeometry(0.42, 0.052, 0.024));
  const apronLRGeo = tracker.geo(new THREE.BoxGeometry(0.024, 0.052, 0.27));
  [-0.135, 0.135].forEach((az) => {
    const ap = new THREE.Mesh(apronFBGeo, darkWalnutMat);
    ap.position.set(0, 0.264, az);
    stoolGroup.add(ap);
  });
  [-0.21, 0.21].forEach((ax) => {
    const ap = new THREE.Mesh(apronLRGeo, darkWalnutMat);
    ap.position.set(ax, 0.264, 0);
    stoolGroup.add(ap);
  });

  const stoolLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.023, 0.0),
    new THREE.Vector2(0.026, 0.022),
    new THREE.Vector2(0.018, 0.048),
    new THREE.Vector2(0.024, 0.095),
    new THREE.Vector2(0.032, 0.125),
    new THREE.Vector2(0.024, 0.155),
    new THREE.Vector2(0.027, 0.235),
    new THREE.Vector2(0.033, 0.268),
    new THREE.Vector2(0.028, 0.295),
  ], 14));
  const stoolFootFerruleGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.025, 0.024, 12));
  const stoolBracketXGeo = tracker.geo(new THREE.BoxGeometry(0.056, 0.056, 0.012));
  const stoolBracketZGeo = tracker.geo(new THREE.BoxGeometry(0.012, 0.056, 0.056));
  const tinyRivetGeo = tracker.geo(new THREE.SphereGeometry(0.0075, 6, 5));

  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const leg = new THREE.Mesh(stoolLegGeo, darkWalnutMat);
    leg.position.set(sx * 0.23, 0, sz * 0.155);
    leg.rotation.set(-sz * 0.075, 0, sx * 0.075);
    leg.castShadow = true;
    const ferrule = new THREE.Mesh(stoolFootFerruleGeo, ironMat);
    ferrule.position.set(sx * 0.23, 0.012, sz * 0.155);
    const brX = new THREE.Mesh(stoolBracketXGeo, ironMat);
    brX.position.set(sx * 0.196, 0.264, sz * 0.149);
    const brZ = new THREE.Mesh(stoolBracketZGeo, ironMat);
    brZ.position.set(sx * 0.224, 0.264, sz * 0.121);
    const rv = new THREE.Mesh(tinyRivetGeo, brassMat);
    rv.position.set(sx * 0.226, 0.264, sz * 0.151);
    stoolGroup.add(leg, ferrule, brX, brZ, rv);
  });

  // H 型车削穿档横撑（牢固拉结四腿）
  const stretcherSideGeo = tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.285, 10));
  stretcherSideGeo.rotateX(Math.PI * 0.5);
  [-0.222, 0.222].forEach((sx) => {
    const stSide = new THREE.Mesh(stretcherSideGeo, darkWalnutMat);
    stSide.position.set(sx, 0.10, 0);
    stoolGroup.add(stSide);
  });
  const stretcherMidGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.445, 10));
  stretcherMidGeo.rotateZ(Math.PI * 0.5);
  const stretcherMid = new THREE.Mesh(stretcherMidGeo, warmWoodMat);
  stretcherMid.position.set(0, 0.10, 0);
  stoolGroup.add(stretcherMid);

  // 精雕木托双层倒角磨刀石（严密落座于矮凳面 y = 0.34）
  const whetstoneGroup = new THREE.Group();
  whetstoneGroup.position.set(-1.42, 0.34, 0.14);
  whetstoneGroup.rotation.y = 0.18;

  const whetHolderBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.018, 0.116)), darkWalnutMat);
  whetHolderBase.position.y = 0.009;
  whetHolderBase.castShadow = true;
  whetstoneGroup.add(whetHolderBase);
  [-0.137, 0.137].forEach((ex) => {
    const stopBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.036, 0.116)), darkWalnutMat);
    stopBlock.position.set(ex, 0.024, 0);
    whetstoneGroup.add(stopBlock);
  });
  const clampBarGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.016, 0.010));
  [-0.058, 0.058].forEach((cz) => {
    const clamp = new THREE.Mesh(clampBarGeo, ironMat);
    clamp.position.set(0, 0.022, cz);
    whetstoneGroup.add(clamp);
    [-0.115, 0.115].forEach((bx) => {
      const bolt = new THREE.Mesh(tinyRivetGeo, brassMat);
      bolt.position.set(bx, 0.022, cz + (cz > 0 ? 0.006 : -0.006));
      whetstoneGroup.add(bolt);
    });
  });

  const whetCoarseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    ...pbrProps(ashlarPbr, { normalScale: 0.36 }),
    roughness: 0.88,
  }));
  const whetFineMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7b8798,
    ...pbrProps(ashlarPbr, { normalScale: 0.22 }),
    roughness: 0.62,
  }));
  const whetCoarseGeo = tracker.geo(new THREE.ExtrudeGeometry(makeRoundedRectShape(0.244, 0.088, 0.012), {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  }));
  whetCoarseGeo.rotateX(Math.PI * 0.5);
  const whetCoarse = new THREE.Mesh(whetCoarseGeo, whetCoarseMat);
  whetCoarse.position.y = 0.044;
  whetCoarse.castShadow = true;

  const whetFineGeo = tracker.geo(new THREE.ExtrudeGeometry(makeRoundedRectShape(0.240, 0.084, 0.011), {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  }));
  whetFineGeo.rotateX(Math.PI * 0.5);
  const whetFine = new THREE.Mesh(whetFineGeo, whetFineMat);
  whetFine.position.y = 0.069;
  whetFine.castShadow = true;

  const whetWetMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x9ec5e8,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.36,
  }));
  const whetWetFilm = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.18, 0.056)), whetWetMat);
  whetWetFilm.rotation.x = -Math.PI * 0.5;
  whetWetFilm.position.y = 0.075;
  whetstoneGroup.add(whetCoarse, whetFine, whetWetFilm);

  // 车床中空锻铜清水碗 + 清澈水镜面（严密落座于矮凳面 y = 0.34）
  const waterBowlGroup = new THREE.Group();
  waterBowlGroup.position.set(-1.18, 0.34, 0.18);
  const bowlProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.076, 0.012),
    new THREE.Vector2(0.098, 0.042),
    new THREE.Vector2(0.110, 0.078),
    new THREE.Vector2(0.116, 0.088),
    new THREE.Vector2(0.104, 0.090),
    new THREE.Vector2(0.098, 0.076),
    new THREE.Vector2(0.084, 0.036),
    new THREE.Vector2(0.058, 0.014),
    new THREE.Vector2(0.002, 0.012),
  ];
  const waterBowlMesh = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(bowlProfile, 24)), brassMat);
  waterBowlMesh.castShadow = true;
  waterBowlMesh.receiveShadow = true;
  const bowlBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.104, 0.004, 6, 22)), silverMat);
  bowlBand.rotation.x = Math.PI * 0.5;
  bowlBand.position.y = 0.056;
  const bowlWaterMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x7ec8f0,
    emissive: new THREE.Color(0x164e63),
    emissiveIntensity: 0.14,
    roughness: 0.06,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.85,
  }));
  const bowlWaterDisc = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.095, 20)), bowlWaterMat);
  bowlWaterDisc.rotation.x = -Math.PI * 0.5;
  bowlWaterDisc.position.y = 0.070;
  waterBowlGroup.add(waterBowlMesh, bowlBand, bowlWaterDisc);

  benchArea.add(stoolGroup, whetstoneGroup, waterBowlGroup);

  // 摊开在长椅中央偏右的羊皮剑术手札（含独立翻页动画书页 + 暖黄聚焦微光）
  const notesTex = createSwordNotesTexture(THREE, tracker, H);
  const notesMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: notesTex,
    roughness: 0.78,
    emissive: new THREE.Color(0xfde68a),
    emissiveIntensity: 0.12,
  }));
  const bookCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.032, 0.34)), leatherMat);
  bookCover.position.set(0.14, 0.525, 0.02);
  bookCover.rotation.y = -0.14;
  const bookPages = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.48, 0.30)), notesMat);
  bookPages.rotation.set(-Math.PI * 0.5, 0, -0.14);
  bookPages.position.set(0.14, 0.545, 0.02);

  // 翻页动画叶（轴心位于书脊处）
  const flipPivot = new THREE.Group();
  flipPivot.position.set(0.14, 0.548, 0.02);
  flipPivot.rotation.y = -0.14;
  const flipLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.23, 0.29));
  flipLeafGeo.translate(0.115, 0, 0);
  const flipLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf4e4c1,
    roughness: 0.76,
    side: THREE.DoubleSide,
  }));
  const flipLeaf = new THREE.Mesh(flipLeafGeo, flipLeafMat);
  flipLeaf.rotation.x = -Math.PI * 0.5;
  flipLeaf.visible = false;
  flipPivot.add(flipLeaf);

  const notesFocusLight = new THREE.PointLight(0xffd685, 0.25, 4.8, 1.8);
  notesFocusLight.position.set(0.14, 1.05, 0.15);
  benchArea.add(bookCover, bookPages, flipPivot, notesFocusLight);
  group.add(benchArea);

  /* --------------------------------------------------------------------------
   * PASS 2 · 北墙演武路灯（彻底清零石柱/扶壁/靶场挡墙穿模！4 盏灯座后缘与柱础/墙脚保持 >= 0.12m 净距，且避开靶场挡墙夹缝）
   * -------------------------------------------------------------------------- */
  const lamps = [];
  const lampGlowMats = [];
  [[-13.20, -4.56], [-3.20, -4.56], [10.72, -4.60], [15.88, -4.60]].forEach(([lx, lz], i) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: 3.85,
      doubleHead: i === 1,
      color: 0xffcf7d,
      withLight: i === 0 || i === 2,
    });
    lamp.group.name = `training_north_lamp_${i}`;
    lamp.group.position.set(lx, 0, lz);
    lamp.group.traverse((child) => {
      if (child && child.isMesh && child.material && typeof child.material.emissiveIntensity === 'number' && child.material.emissiveIntensity > 0) {
        if (!lampGlowMats.includes(child.material)) {
          child.material.emissiveIntensity = Math.min(1.15, child.material.emissiveIntensity);
          lampGlowMats.push(child.material);
        }
      }
    });
    group.add(lamp.group);
    lamps.push(lamp);
  });

  // 两座 3A 哥特锻铁三足雕花演武火盆（阶梯八角石座 + 3 根 S 卷铁腿 + 车床瓣纹铁碗 + 8 根火焰护栏矛尖 + 保留 3 枚 ConeGeometry 占位与 PointLight 供 near.js 柔光火可逆接管）
  const braziers = [];
  const brazierBowlProfile = [
    new THREE.Vector2(0.002, 0.94),
    new THREE.Vector2(0.16, 0.95),
    new THREE.Vector2(0.28, 1.02),
    new THREE.Vector2(0.41, 1.14),
    new THREE.Vector2(0.47, 1.28),
    new THREE.Vector2(0.50, 1.33),
    new THREE.Vector2(0.45, 1.34),
    new THREE.Vector2(0.41, 1.24),
    new THREE.Vector2(0.28, 1.14),
    new THREE.Vector2(0.002, 1.12),
  ];
  const brazierBowlGeo = tracker.geo(new THREE.LatheGeometry(brazierBowlProfile, 16));
  const brazierCoreProfile = [
    new THREE.Vector2(0.002, 0.16),
    new THREE.Vector2(0.12, 0.18),
    new THREE.Vector2(0.085, 0.34),
    new THREE.Vector2(0.115, 0.56),
    new THREE.Vector2(0.075, 0.78),
    new THREE.Vector2(0.145, 0.94),
  ];
  const brazierCoreGeo = tracker.geo(new THREE.LatheGeometry(brazierCoreProfile, 12));
  const brazierLegCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.16, 0),
    new THREE.Vector3(0.36, 0.34, 0),
    new THREE.Vector3(0.22, 0.56, 0),
    new THREE.Vector3(0.27, 0.80, 0),
    new THREE.Vector3(0.42, 1.08, 0),
  ]);
  const brazierLegGeo = tracker.geo(new THREE.TubeGeometry(brazierLegCurve, 14, 0.028, 8, false));
  const brazierRibGeo = tracker.geo(new THREE.BoxGeometry(0.028, 0.28, 0.036));
  const brazierProngGeo = tracker.geo(new THREE.ConeGeometry(0.022, 0.11, 4));
  const brazierCoalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b180b,
    emissive: 0xea580c,
    emissiveIntensity: 1.05,
    roughness: 0.78,
  }));

  [[-15.4, -4.5], [14.8, -4.5]].forEach(([bx, bz], bIdx) => {
    const bg = new THREE.Group();
    bg.name = `training_brazier_${bIdx}`;
    bg.position.set(bx, 0, bz);

    // 阶梯八角青石底座 + 黄铜嵌边环
    const stonePlinth = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.38, 0.43, 0.11, 8)), slateRoofMat);
    stonePlinth.position.y = 0.055;
    stonePlinth.receiveShadow = true;
    const stoneStep = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.36, 0.06, 8)), porcelainTrimMat);
    stoneStep.position.y = 0.14;
    const brassTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.355, 0.012, 6, 16)), brassMat);
    brassTrim.rotation.x = Math.PI * 0.5;
    brassTrim.position.y = 0.165;
    bg.add(stonePlinth, stoneStep, brassTrim);

    // 中心车削铁柱 + 3 根 S 卷锻铁三足 + 中腰铆钉环 + 上托箍
    const core = new THREE.Mesh(brazierCoreGeo, ironMat);
    core.castShadow = true;
    const waistHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.235, 0.020, 8, 18)), ironMat);
    waistHoop.rotation.x = Math.PI * 0.5;
    waistHoop.position.y = 0.56;
    const upperHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.485, 0.022, 8, 22)), ironMat);
    upperHoop.rotation.x = Math.PI * 0.5;
    upperHoop.position.y = 1.29;
    const brassRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.465, 0.012, 6, 22)), brassMat);
    brassRim.rotation.x = Math.PI * 0.5;
    brassRim.position.y = 1.22;
    bg.add(core, waistHoop, upperHoop, brassRim);

    for (let li = 0; li < 3; li++) {
      const la = (li / 3) * Math.PI * 2 + Math.PI / 6;
      const legHolder = new THREE.Group();
      legHolder.rotation.y = la;
      const leg = new THREE.Mesh(brazierLegGeo, ironMat);
      leg.castShadow = true;
      const paw = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 6)), ironMat);
      paw.scale.set(1.2, 0.72, 1.0);
      paw.position.set(0.32, 0.18, 0);
      const waistStud = new THREE.Mesh(rivetGeo, brassMat);
      waistStud.position.set(0.248, 0.56, 0);
      legHolder.add(leg, paw, waistStud);
      bg.add(legHolder);
    }

    // 车床锻铁瓣纹火碗 + 8 根护栏肋条与上扬矛尖（归入子组，避免被 near.js 按 ConeGeometry 火焰占位规则误隐藏）
    const bowl = new THREE.Mesh(brazierBowlGeo, ironMat);
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    const basketGrp = new THREE.Group();
    basketGrp.name = `training_brazier_basket_${bIdx}`;
    for (let ri = 0; ri < 8; ri++) {
      const ra = (ri / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(brazierRibGeo, ironMat);
      rib.position.set(Math.cos(ra) * 0.45, 1.19, Math.sin(ra) * 0.45);
      rib.rotation.y = -ra;
      rib.rotation.z = -0.26;
      const prong = new THREE.Mesh(brazierProngGeo, ri % 2 === 0 ? brassMat : ironMat);
      prong.position.set(Math.cos(ra) * 0.495, 1.385, Math.sin(ra) * 0.495);
      const stud = new THREE.Mesh(rivetGeo, brassMat);
      stud.scale.setScalar(0.75);
      stud.position.set(Math.cos(ra) * 0.505, 1.29, Math.sin(ra) * 0.505);
      basketGrp.add(rib, prong, stud);
    }
    bg.add(bowl, basketGrp);

    // 灼热炭火床 + 散落炭块
    const embers = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.40, 0.34, 0.12, 12)), brazierCoalMat);
    embers.position.y = 1.25;
    bg.add(embers);

    const flameCones = [];
    [0xff5722, 0xf59e0b, 0xfef08a].forEach((fc, idx) => {
      const fMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: fc,
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const cone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.24 - idx * 0.055, 0.68 - idx * 0.11, 7)), fMat);
      cone.position.set((idx - 1) * 0.08, 1.58, (idx - 1) * 0.04);
      bg.add(cone);
      flameCones.push(cone);
    });
    const bLight = new THREE.PointLight(0xff8c38, 2.0, 13, 1.6);
    bLight.position.y = 1.9;
    bg.add(bLight);
    group.add(bg);
    braziers.push({ flames: flameCones, light: bLight, x: bx });
  });

  // 墙外疏朗错落的苍雪松与红蓝枫林（间距 >= 6.8m，中央留出宏阔景窗展示手绘雪堡拱廊，告别树冠冲突与浮叶！）
  const trees = [];
  const treeSpecs = [
    { x: -22.2, z: -9.8,  style: 'snowPine',  scale: 1.08, seed: 11 },
    { x: -15.6, z: -11.4, style: 'mapleRed',  scale: 0.98, seed: 37 },
    { x: -9.2,  z: -13.2, style: 'snowPine',  scale: 0.96, seed: 51 },
    { x: 9.4,   z: -13.4, style: 'snowPine',  scale: 0.98, seed: 79 },
    { x: 15.8,  z: -11.2, style: 'mapleBlue', scale: 0.96, seed: 109 },
    { x: 22.4,  z: -9.6,  style: 'mapleRed',  scale: 1.02, seed: 127 },
    { x: -21.8, z: 3.6,   style: 'mapleRed',  scale: 0.92, seed: 157 },
  ];
  treeSpecs.forEach((ts) => {
    const tr = H.createStylizedTree(tracker, { style: ts.style, scale: ts.scale, seed: ts.seed });
    tr.group.position.set(ts.x, 0, ts.z);
    group.add(tr.group);
    trees.push(tr);
  });

  // 远景外围霜蓝冬草野花带（低饱和北境覆霜色调，柔和贴合矮墙北侧）
  const outerMeadow = H.createWildflowerMeadow(tracker, {
    minX: -22,
    maxX: 22,
    minZ: -9.6,
    maxZ: -6.3,
    count: 180,
    grassColor: 0x6c8778,
    flowerColors: [0xcbe4ff, 0xf4f8ff, 0xe8d5a8, 0xa8c8e8],
  });
  group.add(outerMeadow.group);

  // 远景：维斯特利亚公爵府哥特主堡立体建筑立面（窗套 + 交错隅石 + 曼萨德石板瓦屋顶 + 老虎窗，z: -24.5）
  const manorSilhouette = new THREE.Group();
  manorSilhouette.position.set(-4.5, 0, -24.5);
  const distWallBaseTex = worldTex?.stoneWall?.('porcelain') || null;
  const distWallMap = cloneTiledTex(distWallBaseTex, 4, 2);
  const distWallNorm = cloneTiledTex(distWallBaseTex?.userData?.normalMap || ashlarPbr?.normalMap || stoneNormFallback, 4, 2);
  const distWallRough = cloneTiledTex(distWallBaseTex?.userData?.roughnessMap || ashlarPbr?.roughnessMap, 4, 2);
  const distWallMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd3dfef,
    ...(distWallMap ? { map: distWallMap } : {}),
    ...(distWallNorm ? { normalMap: distWallNorm, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
    ...(distWallRough ? { roughnessMap: distWallRough } : {}),
    roughness: 0.72,
    metalness: 0.06,
  }));
  const distTowerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8e3f2,
    ...carvedStoneProps('limestone', 2, 2, 0.32),
    roughness: 0.64,
    metalness: 0.06,
  }));
  const distTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xeaf1fa,
    ...carvedStoneProps('marble', 2, 2, 0.28),
    roughness: 0.50,
    metalness: 0.1,
  }));
  const distPlinthMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aaec7,
    ...carvedStoneProps('limestone', 2, 2, 0.34),
    roughness: 0.74,
    metalness: 0.06,
  }));
  const distWindowMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex?.windowPanes?.(true) || null,
    emissiveMap: worldTex?.windowPanes?.(true) || null,
    emissive: new THREE.Color(0xffcf70),
    emissiveIntensity: 0.45,
    roughness: 0.25,
  }));

  // 辅助函数：立面立体交错隅石列（alternating long-and-short ashlar quoins）
  const addQuoinColumn = (parent, x, z, yStart, yEnd, sideX = 1, sideZ = 1) => {
    const step = 0.78;
    const count = Math.floor((yEnd - yStart) / step);
    for (let i = 0; i < count; i++) {
      const longX = i % 2 === 0;
      const qW = longX ? 0.62 : 0.38;
      const qD = longX ? 0.38 : 0.62;
      const q = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(qW, 0.58, qD)), distTrimMat);
      q.position.set(x + sideX * (0.08 - qW * 0.5), yStart + i * step + 0.32, z + sideZ * (0.08 - qD * 0.5));
      parent.add(q);
    }
  };

  // 辅助函数：带深凹窗洞、石窗台、双侧窗套柱、尖拱眉檐与十字窗棂的立体哥特窗
  const addManorWindow = (parent, x, y, z, w = 1.25, h = 2.25) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    // 深嵌玻璃窗格
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w, h)), distWindowMat);
    pane.position.z = -0.06;
    // 立体石窗框与双侧附柱
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.18, h + 0.14, 0.26));
    const jL = new THREE.Mesh(jambGeo, distTrimMat);
    jL.position.set(-w * 0.5 - 0.08, 0, 0.04);
    const jR = new THREE.Mesh(jambGeo, distTrimMat);
    jR.position.set(w * 0.5 + 0.08, 0, 0.04);
    // 凸出窗台与双托座
    const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.48, 0.18, 0.34)), distTrimMat);
    sill.position.set(0, -h * 0.5 - 0.1, 0.1);
    [-w * 0.38, w * 0.38].forEach((bx) => {
      const br = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.18, 0.22)), distPlinthMat);
      br.position.set(bx, -h * 0.5 - 0.26, 0.08);
      wg.add(br);
    });
    // 顶部石过梁 + 尖拱滴水眉檐 + 锁心石
    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.44, 0.2, 0.3)), distTrimMat);
    lintel.position.set(0, h * 0.5 + 0.1, 0.08);
    const hoodL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.68, 0.14, 0.24)), distTrimMat);
    hoodL.position.set(-w * 0.26, h * 0.5 + 0.34, 0.1);
    hoodL.rotation.z = 0.46;
    const hoodR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.68, 0.14, 0.24)), distTrimMat);
    hoodR.position.set(w * 0.26, h * 0.5 + 0.34, 0.1);
    hoodR.rotation.z = -0.46;
    const key = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 0.3, 0.26)), distTrimMat);
    key.position.set(0, h * 0.5 + 0.42, 0.12);
    // 立体十字石窗棂
    const mullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, h, 0.12)), distTrimMat);
    mullion.position.z = 0.02;
    const transom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, 0.08, 0.12)), distTrimMat);
    transom.position.set(0, h * 0.14, 0.02);
    wg.add(pane, jL, jR, sill, lintel, hoodL, hoodR, key, mullion, transom);
    parent.add(wg);
  };

  // (1) 主堡长翼底座勒脚 + 墙体 + 水平层间腰线 + 多层挑出雕花檐口
  const mainPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(23.2, 1.45, 5.8)), distPlinthMat);
  mainPlinth.position.set(0, 0.72, 0);
  const mainWing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(22.4, 8.6, 5.4)), distWallMat);
  mainWing.position.set(0, 5.4, 0);
  const mainStringcourse = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(22.9, 0.28, 5.8)), distTrimMat);
  mainStringcourse.position.set(0, 5.35, 0);
  const mainCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(23.4, 0.42, 6.1)), distTrimMat);
  mainCornice.position.set(0, 9.78, 0);
  manorSilhouette.add(mainPlinth, mainWing, mainStringcourse, mainCornice);

  // 檐口下密集石托座（corbel table）
  const corbelUnitGeo = tracker.geo(new THREE.BoxGeometry(0.28, 0.34, 0.36));
  for (let cx = -10.8; cx <= 10.8; cx += 0.9) {
    const cb = new THREE.Mesh(corbelUnitGeo, distPlinthMat);
    cb.position.set(cx, 9.42, 2.84);
    manorSilhouette.add(cb);
  }

  // (2) 中心前凸礼仪主廊（Avant-corps pavilion）+ 三角雕花山墙 + 玫瑰花窗
  const centerPavilion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.6, 10.6, 6.5)), distWallMat);
  centerPavilion.position.set(0, 5.3, 0.55);
  const centerCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.2, 0.38, 7.0)), distTrimMat);
  centerCornice.position.set(0, 10.65, 0.55);
  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-4.0, 0);
  pedimentShape.lineTo(4.0, 0);
  pedimentShape.lineTo(0, 3.1);
  pedimentShape.closePath();
  const pedimentGeo = tracker.geo(new THREE.ExtrudeGeometry(pedimentShape, {
    depth: 1.4,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 2,
  }));
  const pediment = new THREE.Mesh(pedimentGeo, distTrimMat);
  pediment.position.set(0, 10.75, 2.45);
  // 山墙中央哥特玫瑰窗
  const roseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.95, 0.14, 10, 24)), distTrimMat);
  roseRing.position.set(0, 12.05, 3.92);
  const roseGlass = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.86, 20)), distWindowMat);
  roseGlass.position.set(0, 12.05, 3.88);
  const roseCrossA = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.09, 0.12)), distTrimMat);
  roseCrossA.position.set(0, 12.05, 3.94);
  const roseCrossB = roseCrossA.clone();
  roseCrossB.rotation.z = Math.PI * 0.5;
  manorSilhouette.add(centerPavilion, centerCornice, pediment, roseRing, roseGlass, roseCrossA, roseCrossB);

  // 主翼与前凸主廊四角立体交错隅石
  addQuoinColumn(manorSilhouette, -11.2, 2.7, 1.4, 9.5, -1, 1);
  addQuoinColumn(manorSilhouette, 11.2, 2.7, 1.4, 9.5, 1, 1);
  addQuoinColumn(manorSilhouette, -3.8, 3.8, 1.4, 10.5, -1, 1);
  addQuoinColumn(manorSilhouette, 3.8, 3.8, 1.4, 10.5, 1, 1);

  // (3) 真正多层坡面曼萨德石板瓦屋顶（告别大圆锥！）+ 屋脊铁艺脊饰 + 5 座老虎窗 + 石砌烟囱
  const mansardProfile = new THREE.Shape();
  mansardProfile.moveTo(-3.2, 0);
  mansardProfile.lineTo(3.2, 0);
  mansardProfile.lineTo(2.15, 2.85);
  mansardProfile.lineTo(0, 4.15);
  mansardProfile.lineTo(-2.15, 2.85);
  mansardProfile.closePath();
  const mainRoofGeo = tracker.geo(new THREE.ExtrudeGeometry(mansardProfile, {
    depth: 22.8,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.12,
    bevelSegments: 2,
  }));
  mainRoofGeo.rotateY(Math.PI * 0.5);
  mainRoofGeo.translate(-11.4, 9.92, 0);
  const mainRoof = new THREE.Mesh(mainRoofGeo, slateRoofMat);
  const ridgeCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(22.6, 0.24, 0.34)), distTrimMat);
  ridgeCap.position.set(0, 14.12, 0);
  const ridgeCrest = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(22.2, 0.42, 0.08)), ironMat);
  ridgeCrest.position.set(0, 14.42, 0);
  manorSilhouette.add(mainRoof, ridgeCap, ridgeCrest);

  // 坡面 4 座对称哥特老虎窗（Dormers）+ 2 座高耸石砌雕花烟囱
  [-8.6, -5.8, 5.8, 8.6].forEach((dx) => {
    const dorm = new THREE.Group();
    dorm.position.set(dx, 10.75, 2.48);
    const dBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 1.72, 1.55)), distWallMat);
    const dRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(1.12, 1.25, 4)), slateRoofMat);
    dRoof.rotation.y = Math.PI * 0.25;
    dRoof.position.set(0, 1.46, 0);
    const dWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.76, 1.12)), distWindowMat);
    dWin.position.set(0, -0.05, 0.79);
    const dFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 1.32, 0.12)), distTrimMat);
    dFrame.position.set(0, -0.05, 0.72);
    dorm.add(dBody, dRoof, dFrame, dWin);
    manorSilhouette.add(dorm);
  });
  [-7.2, 7.2].forEach((chx) => {
    const chim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 3.6, 1.15)), distPlinthMat);
    chim.position.set(chx, 14.2, -0.6);
    const chimCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.26, 1.42)), distTrimMat);
    chimCap.position.set(chx, 16.05, -0.6);
    manorSilhouette.add(chim, chimCap);
  });

  // (4) 三座精雕八角哥特塔楼（带腰线、挑檐石托雉堞、立体窗套、石板瓦尖顶与银风标）
  [[-11.8, 14.4, 2.35], [0.4, 18.2, 2.75], [11.8, 13.4, 2.2]].forEach(([tx, th, tr]) => {
    const tGrp = new THREE.Group();
    tGrp.position.set(tx, 0, -0.75);
    const tBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tr * 1.08, tr * 1.18, 2.0, 8)), distPlinthMat);
    tBase.position.y = 1.0;
    const tower = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tr * 0.9, tr * 1.04, th, 8)), distTowerMat);
    tower.position.y = th * 0.5;
    const tBand1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tr * 1.04, tr * 1.04, 0.26, 8)), distTrimMat);
    tBand1.position.y = th * 0.48;
    const tCorbelRim = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(tr * 1.12, tr * 0.94, 0.78, 8)), distTrimMat);
    tCorbelRim.position.y = th - 0.15;
    const spire = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(tr * 1.18, tr * 2.85, 8)), slateRoofMat);
    spire.position.y = th + tr * 1.42 + 0.15;
    const finialRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.08, 1.45, 6)), silverMat);
    finialRod.position.y = th + tr * 2.85 + 0.68;
    const finialOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.24, 0)), brassMat);
    finialOrb.position.y = th + tr * 2.85 + 0.42;
    tGrp.add(tBase, tower, tBand1, tCorbelRim, spire, finialRod, finialOrb);
    addManorWindow(tGrp, 0, th * 0.68, tr * 0.92, 1.1, 2.2);
    manorSilhouette.add(tGrp);
  });

  // (5) 两层主翼与前凸主廊立体石窗套阵列
  [-8.6, -5.8, 5.8, 8.6].forEach((wx) => {
    addManorWindow(manorSilhouette, wx, 3.25, 2.74, 1.18, 2.05);
    addManorWindow(manorSilhouette, wx, 7.45, 2.74, 1.18, 2.25);
  });
  [-2.0, 0, 2.0].forEach((wx) => {
    addManorWindow(manorSilhouette, wx, 7.65, 3.84, 1.18, 2.35);
    if (wx !== 0) addManorWindow(manorSilhouette, wx, 3.3, 3.84, 1.12, 2.05);
  });
  // 中央礼仪石拱大门洞
  const manorDoorArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.1, 0.24, 8, 18, Math.PI)), distTrimMat);
  manorDoorArch.position.set(0, 3.25, 3.86);
  const manorDoorLeaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.9, 3.3, 0.2)), darkWalnutMat);
  manorDoorLeaf.position.set(0, 1.65, 3.74);
  manorSilhouette.add(manorDoorArch, manorDoorLeaf);
  group.add(manorSilhouette);

  /* --------------------------------------------------------------------------
   * PASS 3 & 4 · 创意亮点 1 系统：3D 冰晶光锥箭矢 + 24 块飞溅弹跳冰屑 + 冲击冰环
   * -------------------------------------------------------------------------- */
  const iceArrowPool = [];
  const iceShardPool = [];
  const iceMistPool = [];

  const arrowConeGeo = tracker.geo(new THREE.ConeGeometry(0.14, 1.05, 6));
  arrowConeGeo.rotateX(Math.PI * 0.5);
  const arrowRingGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.025, 6, 16));
  const arrowTrailGeo = tracker.geo(new THREE.CylinderGeometry(0.02, 0.13, 1.35, 8, 1, true));
  arrowTrailGeo.rotateX(Math.PI * 0.5);
  const shardGeo = tracker.geo(new THREE.OctahedronGeometry(0.12, 0));
  const mistSparkGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));
  const impactRingGeo = tracker.geo(new THREE.RingGeometry(0.18, 0.38, 24));

  const iceArrowMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.28,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
  }));
  const iceTrailMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x5fd4ff,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const shardMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.9,
    roughness: 0.1,
    transparent: true,
    opacity: 0.92,
  }));
  const mistSparkMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));

  // 预分配 6 槽位冲击冰环池（长期连射零材质堆积）
  const impactWavePool = [];
  let impactWaveCursor = 0;
  for (let wi = 0; wi < 6; wi++) {
    const wMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const wMesh = new THREE.Mesh(impactRingGeo, wMat);
    wMesh.visible = false;
    group.add(wMesh);
    impactWavePool.push({ mesh: wMesh, mat: wMat, active: false, life: 0, maxLife: 0.55 });
  }

  function spawnIceImpactBurst(tx, ty, tz) {
    // 24 块飞溅弹跳的 3D 晶棱碎片
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(shardGeo, shardMat);
      m.position.set(tx + (Math.random() - 0.5) * 0.25, ty + (Math.random() - 0.5) * 0.25, tz);
      const sc = 0.55 + Math.random() * 1.05;
      m.scale.set(sc * 0.7, sc * 1.45, sc * 0.7);
      group.add(m);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.4;
      iceShardPool.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 1.8 + Math.random() * 3.8,
        vz: Math.sin(ang) * spd * 0.8 + 1.4,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        life: 0,
        maxLife: 1.15 + Math.random() * 0.45,
      });
    }
    // 命中点爆开的霜蓝冲击冰环（从预分配对象池复用）
    const slot = impactWavePool[impactWaveCursor % impactWavePool.length];
    impactWaveCursor += 1;
    slot.active = true;
    slot.life = 0;
    slot.mesh.visible = true;
    slot.mesh.scale.setScalar(1);
    slot.mesh.position.set(tx, ty, tz + 0.12);
    slot.mat.opacity = 0.92;
  }

  function launchIceArrow(startX, startY, startZ, targetObj, onHit) {
    const ag = new THREE.Group();
    const cone = new THREE.Mesh(arrowConeGeo, iceArrowMat);
    const finRing = new THREE.Mesh(arrowRingGeo, iceArrowMat);
    finRing.position.z = -0.25;
    const trail = new THREE.Mesh(arrowTrailGeo, iceTrailMat);
    trail.position.z = -0.95;
    ag.add(cone, finRing, trail);
    ag.position.set(startX, startY, startZ);
    group.add(ag);

    iceArrowPool.push({
      mesh: ag,
      start: new THREE.Vector3(startX, startY, startZ),
      end: new THREE.Vector3(targetObj.baseX, targetObj.baseY, targetObj.baseZ),
      targetObj,
      t: 0,
      dur: 0.24,
      onHit,
    });
  }

  /* --------------------------------------------------------------------------
   * PASS 3 & 4 · 创意亮点 2 系统：凌空拔剑弧线 + GLSL 弯月剑气 + 白沙尘浪 + 70 枚红枫旋涡
   * -------------------------------------------------------------------------- */
  const slashSword = buildPracticeSword(1.14);
  slashSword.visible = false;
  group.add(slashSword);

  // 弯月剑气几何（双层立体风压弧）
  const slashMatMain = createSwordSlashMaterial(THREE, tracker);
  const slashGeo = tracker.geo(new THREE.RingGeometry(1.15, 2.55, 32, 1, -Math.PI * 0.42, Math.PI * 0.84));
  const slashMeshMain = new THREE.Mesh(slashGeo, slashMatMain);
  slashMeshMain.visible = false;
  group.add(slashMeshMain);

  const slashMeshEcho = new THREE.Mesh(slashGeo, slashMatMain);
  slashMeshEcho.visible = false;
  group.add(slashMeshEcho);

  // 地面扩张环形白沙尘浪（双环叠加）
  const dustRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xefe7d6,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const dustRingMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.65, 1.38, 36)), dustRingMat);
  dustRingMesh.rotation.x = -Math.PI * 0.5;
  dustRingMesh.position.set(-7.8, 0.06, -1.2);
  dustRingMesh.visible = false;
  group.add(dustRingMesh);

  // 70 枚急速旋转升腾的红枫落叶旋涡（InstancedMesh）
  const VORTEX_LEAVES = 70;
  const vortexLeafGeo = tracker.geo(new THREE.PlaneGeometry(0.42, 0.42));
  const vortexLeafMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex.leafSprite('maple'),
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const vortexLeafInst = new THREE.InstancedMesh(vortexLeafGeo, vortexLeafMat, VORTEX_LEAVES);
  vortexLeafInst.visible = false;
  group.add(vortexLeafInst);

  const vortexLeafSeeds = [];
  for (let i = 0; i < VORTEX_LEAVES; i++) {
    vortexLeafSeeds.push({
      ang: (i / VORTEX_LEAVES) * Math.PI * 2 + Math.random() * 0.4,
      rad: 0.45 + Math.random() * 1.9,
      rise: 1.6 + Math.random() * 3.1,
      spin: 5.5 + Math.random() * 6.0,
      scale: 0.6 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
    });
  }
  const leafDummy = new THREE.Object3D();

  const slashFxState = {
    active: false,
    timer: 0,
    dur: 2.35,
    originX: -7.8,
    originZ: -1.2,
    count: 0,
  };

  /* --------------------------------------------------------------------------
   * PASS 4 · 4 项高完成度微交互与近距渐显地面光环指引（远距 > 2.6m 彻底隐藏悬浮八面体与发光环）
   * -------------------------------------------------------------------------- */
  function applyMarkerProximity(marker, px, pz, isPortal) {
    const gx = marker.group.position.x;
    const gz = marker.group.position.z;
    const dist = Math.hypot(px - gx, pz - gz);
    const ring = marker.group.children[0];
    const gem = marker.group.children[1];
    const ringMaxDist = isPortal ? 3.2 : 2.40;
    const ringFadeSpan = isPortal ? 1.4 : 1.05;
    const ringT = THREE.MathUtils.clamp((ringMaxDist - dist) / ringFadeSpan, 0, 1);
    const ringSmooth = ringT * ringT * (3 - 2 * ringT);
    if (ring) {
      ring.visible = ringSmooth > 0.01;
      if (ring.material && ring.material.uniforms && ring.material.uniforms.uOpacity) {
        ring.material.uniforms.uOpacity.value *= ringSmooth;
      }
    }
    if (gem) {
      const gemMaxDist = isPortal ? 2.6 : 2.40;
      const gemT = dist <= gemMaxDist ? THREE.MathUtils.clamp((gemMaxDist - dist) / 1.0, 0, 1) : 0;
      const gemSmooth = gemT * gemT * (3 - 2 * gemT);
      gem.visible = gemSmooth > 0.01;
      if (gem.material && typeof gem.material.opacity === 'number') {
        gem.material.opacity *= gemSmooth;
      }
    }
  }

  // 默认开场在出生点 (0, 0.5) 隐藏远距传送光环与八面体
  for (let i = 0; i < markers.length; i++) {
    applyMarkerProximity(markers[i], 0, 0.5, true);
  }

  const interactMarkers = [];
  function addInteractMarker(x, z, color) {
    const fm = H.createFloorMarker(tracker, { color, radius: 0.68, isPortal: false });
    fm.group.position.set(x, 0, z);
    applyMarkerProximity(fm, 0, 0.5, false);
    group.add(fm.group);
    interactMarkers.push(fm);
    return fm;
  }

  addInteractMarker(5.2, 0.4, 0x5fd4ff);    // 魔力冰靶试炼机关
  addInteractMarker(-7.8, -1.2, 0xfbbf24);  // 木剑架拔剑挥斩
  addInteractMarker(1.4, -1.6, 0x7dd3fc);   // 水冰测力石墩
  addInteractMarker(-11.6, -0.6, 0xfde68a); // 雷纳德剑术手札

  // 交互状态寄存器
  let iceCombo = 0;
  let lastIceShotAt = -99;
  let nextTargetCursor = 0;
  let manaTier = 0;
  let noteIdx = 0;
  let noteFlipAnim = 0;

  const REYNARD_NOTES = [
    '手札残页（一）：「挥剑不在蛮力，而在吐息与足底的沉静。小希尔，若是手臂酸了，就先停下来喝口温茶，切莫勉强。」',
    '手札残页（二）：「维斯特利亚流的收势要如霜雪落阶——轻盈、利落、不留破绽。你的水冰魔力世所罕见，但剑在手时，心要更稳。」',
    '手札残页（三）：「今天贝阿特丽丝又偷偷在矮墙边替你准备了手帕。有家人守望的练武场，连秋日的红枫也显得温柔许多。」',
  ];

  const SLASH_STYLES = [
    '正手直劈 · 拂砂！练习木剑破空而出，霜蓝风压掀起一圈细白沙浪，数十枚红枫落叶随剑势盘旋升空。',
    '逆风斜斩 · 卷枫！剑锋顺势挑起凌厉弯月气弧，满地秋枫被无形风眼卷作绯红旋涡，久久不散。',
    '维斯特利亚流 · 断流圆月斩！希尔维亚轻盈收剑入架，清冽风压掠过砂地，连远处的蓝银军旗都为之一振。',
  ];

  const interactables = [
    {
      id: 'ice_target_trial',
      label: '凝结冰晶箭矢·试射悬浮冰靶',
      prompt: '按 [E] 凝结冰晶箭矢 · 试射魔力冰靶',
      x: 5.2,
      z: 0.4,
      radius: 2.5,
      onInteract(api) {
        const now = currentElapsed;
        if (now - lastIceShotAt > 10.5) iceCombo = 0;
        lastIceShotAt = now;
        iceCombo += 1;

        const px = api.playerPos ? api.playerPos.x : 5.2;
        const pz = api.playerPos ? api.playerPos.z : 0.4;

        // 10 连击彩蛋：冰棱连珠·瞬发无咏唱，三靶齐发！
        if (iceCombo >= 10) {
          iceTargets.forEach((tg) => {
            tg.state = 'alive';
            tg.body.visible = true;
            tg.body.scale.setScalar(1);
            launchIceArrow(px + (tg.idx - 1) * 0.45, 1.55, pz, tg, () => {
              tg.state = 'shattered';
              tg.timer = 0;
              tg.body.visible = false;
              spawnIceImpactBurst(tg.baseX, tg.baseY, tg.baseZ);
            });
          });
          api.playSfx('crystal');
          api.playSfx('magic');
          api.triggerAtmospherePulse({ color: 0x5fd4ff, intensity: 7.5, x: 7.6, y: 2.8, z: -2.8 });
          api.notify(`✦ Combo ${iceCombo} · 「冰棱连珠 · 瞬发无咏唱！」三道冰晶光锥齐发贯碎三靶，漫天霜屑如星雨纷落！`, 4400);
          return;
        }

        // 寻找下一个可用冰靶（若全碎则立刻急冻重构当前指针靶，保证连击流畅不断档）
        let chosen = null;
        for (let k = 0; k < iceTargets.length; k++) {
          const cand = iceTargets[(nextTargetCursor + k) % iceTargets.length];
          if (cand.state === 'alive') {
            chosen = cand;
            nextTargetCursor = (cand.idx + 1) % iceTargets.length;
            break;
          }
        }
        if (!chosen) {
          chosen = iceTargets[nextTargetCursor];
          chosen.state = 'alive';
          chosen.body.visible = true;
          chosen.body.scale.setScalar(1);
          nextTargetCursor = (chosen.idx + 1) % iceTargets.length;
        }

        const fireTarget = (tg, delayOffset = 0) => {
          launchIceArrow(px + delayOffset, 1.52, pz, tg, () => {
            tg.state = 'shattered';
            tg.timer = 0;
            tg.body.visible = false;
            spawnIceImpactBurst(tg.baseX, tg.baseY, tg.baseZ);
            api.playSfx('crystal');
            api.triggerAtmospherePulse({ color: 0x5fd4ff, intensity: 5.8, x: tg.baseX, y: tg.baseY, z: -3.0 });
          });
        };

        fireTarget(chosen, 0);

        // Combo 5–9：额外折射一道副冰箭攻击邻靶
        if (iceCombo >= 5) {
          const bonus = iceTargets.find((t) => t !== chosen && t.state === 'alive');
          if (bonus) fireTarget(bonus, 0.32);
        }

        if (iceCombo === 1) {
          api.notify('✦ Combo 1 · 冰晶光锥精准贯碎六角冰靶，碎屑四溅，1.8 秒后将在法阵中重新凝结。', 3400);
        } else if (iceCombo < 3) {
          api.notify(`✦ Combo ${iceCombo} · 准度与凝冰速度都很理想，保持呼吸继续连击。`, 3200);
        } else if (iceCombo < 5) {
          api.notify(`✦ Combo ${iceCombo} · 霜语连击！冰箭轨迹干脆利落，距离双箭折射近在咫尺。`, 3400);
        } else {
          api.notify(`✦ Combo ${iceCombo} · 「霜语连奏」触发折射双箭！冲向 10 连击即可解放瞬发无咏唱三靶齐发！`, 3800);
        }
      },
    },
    {
      id: 'sword_rack_slash',
      label: '拔出练习木剑·挥斩卷起风压落叶',
      prompt: '按 [E] 拔剑挥斩 · 卷起风压剑气与红枫旋涡',
      x: -7.8,
      z: -1.2,
      radius: 2.3,
      onInteract(api) {
        slashFxState.active = true;
        slashFxState.timer = 0;
        slashFxState.originX = api.playerPos ? api.playerPos.x : -7.8;
        slashFxState.originZ = api.playerPos ? api.playerPos.z : -1.2;
        const msg = SLASH_STYLES[slashFxState.count % SLASH_STYLES.length];
        slashFxState.count += 1;

        heroRackSword.visible = false;
        slashSword.visible = true;
        slashMeshMain.visible = true;
        slashMeshEcho.visible = true;
        dustRingMesh.visible = true;
        vortexLeafInst.visible = true;

        api.playSfx('wind');
        api.playSfx('wood');
        api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 4.8, x: slashFxState.originX + 1.2, y: 2.2, z: slashFxState.originZ });
        api.notify(msg, 4000);
      },
    },
    {
      id: 'mana_pillars_test',
      label: '向测力符文石墩注入水冰魔力',
      prompt: '按 [E] 注入水冰魔力 · 点亮试炼石墩阶位',
      x: 1.4,
      z: -1.6,
      radius: 2.4,
      onInteract(api) {
        manaTier = (manaTier + 1) % 4;
        manaPillars.forEach((p, idx) => {
          p.targetLevel = idx < manaTier ? 1.0 : 0.0;
        });

        if (manaTier === 1) {
          api.playSfx('water');
          api.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 3.6, x: -0.6, y: 2.0, z: -4.0 });
          api.notify('「第一阶 · 碧水微澜」点亮。水系魔力如晨露般温顺，用来热身恰到好处。', 3600);
        } else if (manaTier === 2) {
          api.playSfx('crystal');
          api.triggerAtmospherePulse({ color: 0x5fd4ff, intensity: 5.2, x: 1.4, y: 2.6, z: -4.0 });
          api.notify('「第二阶 · 霜晶共鸣」双墩同辉！冰蓝魔力在石墩间共振，已远超寻常中阶水准。', 3800);
        } else if (manaTier === 3) {
          api.playSfx('magic');
          api.triggerAtmospherePulse({ color: 0xbae6fd, intensity: 7.4, x: 3.4, y: 3.5, z: -3.8 });
          api.notify('「第三阶 · 大魔导冰蓝圣域」全阶冲天亮起！希尔维亚轻呼一口气：这般魔力在人前还是妥善藏锋为妙。', 4400);
        } else {
          api.playSfx('water');
          api.notify('希尔维亚缓缓收敛魔力，三座测力石墩的霜环渐归沉寂。', 3000);
        }
      },
    },
    {
      id: 'reynard_notes',
      label: '翻阅雷纳德叔叔留下的剑术笔记',
      prompt: '按 [E] 翻阅长椅上的雷纳德叔叔剑术笔记',
      x: -11.6,
      z: -0.6,
      radius: 2.2,
      onInteract(api) {
        const text = REYNARD_NOTES[noteIdx % REYNARD_NOTES.length];
        noteIdx += 1;
        noteFlipAnim = 1.0;
        flipLeaf.visible = true;
        api.playSfx('paper');
        api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 3.2, x: -11.6, y: 1.4, z: -2.0 });
        api.notify(text, 4600);
      },
    },
  ];

  // NPC 彩蛋：贝阿特丽丝（温和守望妹妹练剑）
  const npcs = [
    {
      spriteId: 'beatrice',
      name: '贝阿特丽丝',
      x: -3.6,
      z: -0.8,
      facing: 1,
      height: 2.42,
      greeting: '希尔维亚，雷纳德叔叔常说练剑要懂得劳逸结合呢。等会儿别练得太晚，姐姐在长椅旁替你准备了擦汗的亚麻巾和热红茶哦。',
    },
  ];

  /* --------------------------------------------------------------------------
   * 帧更新循环 update(dt, elapsed, env)
   * -------------------------------------------------------------------------- */
  let currentElapsed = 0;
  const flagTintTmp = new THREE.Color();

  function update(dt, elapsed, env = {}) {
    currentElapsed = elapsed;
    const wind = env.windStrength !== undefined ? env.windStrength : 0.3;
    const rain = env.rainIntensity || 0;
    const night = env.nightFactor || 0;
    const dusk = env.duskFactor || 0;

    const px = env.playerX !== undefined ? env.playerX : 0;
    const pz = env.playerZ !== undefined ? env.playerZ : 0.5;

    // 1. 更新全部出口光环与微交互地面指引标（严格近距渐显，远距隐藏八面体与发光环）
    for (const m of markers) {
      m.update(elapsed);
      applyMarkerProximity(m, px, pz, true);
    }
    for (const im of interactMarkers) {
      im.update(elapsed);
      applyMarkerProximity(im, px, pz, false);
    }

    // 2. 更新远景红蓝枫树与草带、演武路灯、火盆、雨湿砂地联动
    for (const tr of trees) tr.update(elapsed, env);
    outerMeadow.update(elapsed, env);
    for (const lp of lamps) lp.update(elapsed, env);
    for (let i = 0; i < lampGlowMats.length; i++) {
      if (lampGlowMats[i].emissiveIntensity > 1.15) {
        lampGlowMats[i].emissiveIntensity = 1.15;
      }
    }

    // 晴朗干燥时白砂与嵌入界石环由 roughnessMap 直驱（0.68–0.88 哑光颗粒界石 + 0.91–0.97 干砂）；仅雨天微润降低粗糙度
    const wetSand = rain > 0.05 ? Math.min(1, (rain - 0.05) / 0.95) : 0;
    sandMat.roughness = 1.0 - wetSand * 0.22;
    sandMat.metalness = wetSand * 0.02;

    // 连廊挂灯与远景公爵府窗灯随昼夜自动点亮（严格防过曝：挂灯与窗灯自发光 <= 1.15）
    const warmNight = 0.35 + dusk * 0.65 + night * 1.15;
    const lampWarm = Math.min(1.0, 0.32 + dusk * 0.42 + night * 0.68);
    hgLampGlassMat.emissiveIntensity = Math.min(1.15, 0.42 + lampWarm * 0.70);
    hgLampLight.intensity = warmNight * 2.2;
    distWindowMat.emissiveIntensity = Math.min(1.15, 0.20 + dusk * 0.52 + night * 0.92);

    // 铁艺火盆火焰跃动
    for (const br of braziers) {
      const fl = 0.92 + 0.12 * Math.sin(elapsed * 11.4 + br.x);
      br.flames.forEach((f, idx) => {
        f.scale.set(
          0.9 + 0.16 * Math.sin(elapsed * 10.5 + idx * 1.9 + br.x),
          (0.85 + 0.32 * Math.sin(elapsed * 13.8 + idx * 1.4)) * (0.75 + warmNight * 0.32),
          0.9 + 0.14 * Math.cos(elapsed * 9.8 + idx)
        );
      });
      br.light.intensity = (1.5 + warmNight * 1.9) * fl;
    }

    // 稻草人随风轻微摆动
    scarecrow.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.5)) * (0.02 + wind * 0.055);

    // 3. 迎风猎猎维斯特利亚 GPT 纹章军旗实时同步风力微摆与天光色调
    flagTintTmp.setHex(dusk > 0.45 ? 0xffdfc2 : night > 0.5 ? 0x9ab8e8 : 0xffffff);
    const flagSwayStrength = 0.55 + wind * 1.85;
    for (let i = 0; i < courtyardBanners.length; i++) {
      const cb = courtyardBanners[i];
      if (cb.handle && typeof cb.handle.sway === 'function') {
        cb.handle.sway(elapsed + cb.phase, flagSwayStrength);
      }
      if (cb.handle && cb.handle.clothMat) {
        cb.handle.clothMat.color.copy(flagTintTmp);
      }
    }

    // 4. 右侧「演武凝神晶碑」星环自转与靠近魔力共鸣
    const distMono = Math.hypot(px - 16.4, pz - 0.0);
    const monoProx = THREE.MathUtils.clamp(1.0 - distMono / 7.5, 0, 1);
    const ringSpd = 0.65 + monoProx * 1.9;
    outerStarRing.rotation.y += dt * ringSpd;
    outerStarRing.rotation.z += dt * ringSpd * 0.45;
    innerStarRing.rotation.y -= dt * ringSpd * 1.35;
    innerStarRing.rotation.x += dt * ringSpd * 0.35;
    monolithCrystal.mat.emissiveIntensity = Math.min(1.35, 0.52 + monoProx * 0.68 + Math.sin(elapsed * 3.1) * 0.12);
    monolithBeamMat.uniforms.uTime.value = elapsed;
    monolithBeamMat.uniforms.uProximity.value = monoProx;
    monolithLight.intensity = 2.2 + monoProx * 3.4 + night * 1.1;

    // 5. 三座魔力测力石墩动态阶位动画 + 石墩间霜晶共鸣连桥
    for (const p of manaPillars) {
      p.level += (p.targetLevel - p.level) * (1 - Math.exp(-dt * 4.8));
      p.crystal.position.y = p.baseY + Math.sin(elapsed * 2.6 + p.idx) * (0.04 + p.level * 0.09);
      p.crystal.rotation.y = elapsed * (0.9 + p.level * 2.4) + p.idx;
      p.crystalMat.emissiveIntensity = Math.min(1.35, 0.25 + p.level * 1.05);
      p.haloRingMat.opacity = p.level * (0.68 + 0.22 * Math.sin(elapsed * 4.2 + p.idx));
      p.haloRing1.rotation.z = elapsed * (1.2 + p.idx * 0.35);
      p.haloRing2.rotation.x = Math.PI * 0.38 + Math.sin(elapsed * 1.9 + p.idx) * 0.25;
      p.haloRing2.rotation.y = -elapsed * (1.6 + p.idx * 0.3);
      p.beamMat.opacity = p.level * (0.34 + 0.1 * Math.sin(elapsed * 5.0 + p.idx));
      p.pLight.intensity = p.level * (2.6 + p.idx * 0.85);
    }
    for (const lk of manaBridgeLinks) {
      const lv = manaPillars[lk.requireIdx].level;
      lk.mat.opacity = lv * (0.58 + 0.24 * Math.sin(elapsed * 6.2 + lk.requireIdx));
    }

    // 6. Y 型支架承托星霜魔力标靶（外环稳坐托爪零穿模，冰盘流光与靶心晶簇呼吸脉动 + 碎裂 1.8 秒后炫酷重构）
    for (const tg of iceTargets) {
      if (tg.paneMat && tg.paneMat.uniforms) {
        tg.paneMat.uniforms.uTime.value = elapsed;
        tg.paneMat.uniforms.uPulse.value = 0.85 + 0.25 * Math.sin(elapsed * 3.4 + tg.phase);
      }
      if (tg.state === 'alive') {
        tg.group.position.y = tg.baseY;
        tg.body.rotation.z = 0;
        if (tg.pane) tg.pane.rotation.z = tg.baseCrackRot + Math.sin(elapsed * 0.9 + tg.phase) * 0.04;
        if (tg.coreCluster) tg.coreCluster.rotation.z = tg.baseCrackRot * 0.5 + Math.sin(elapsed * 1.4 + tg.phase) * 0.14;
        tg.frameMat.emissiveIntensity = Math.min(1.10, 0.66 + 0.22 * Math.sin(elapsed * 3.6 + tg.phase));
        tg.regenMat.opacity = Math.max(0, tg.regenMat.opacity - dt * 2.5);
      } else if (tg.state === 'shattered') {
        tg.timer += dt;
        // 碎裂期间底部法阵流光蓄能
        const charge = THREE.MathUtils.clamp(tg.timer / 1.8, 0, 1);
        tg.regenMat.opacity = 0.22 + charge * 0.65;
        tg.regenRing.rotation.z = elapsed * 3.8;
        if (tg.timer >= 1.8) {
          tg.state = 'regen';
          tg.timer = 0;
          tg.body.visible = true;
          tg.body.scale.setScalar(0.08);
        }
      } else if (tg.state === 'regen') {
        tg.timer += dt;
        const p = THREE.MathUtils.clamp(tg.timer / 0.38, 0, 1);
        const elastic = 1 - Math.pow(1 - p, 3);
        tg.body.scale.setScalar(0.08 + elastic * 0.92);
        tg.body.rotation.z = (1 - elastic) * Math.PI * 1.5;
        tg.regenMat.opacity = (1 - p) * 0.85;
        if (p >= 1) {
          tg.state = 'alive';
          tg.body.scale.setScalar(1);
          tg.body.rotation.z = 0;
        }
      }
    }

    // 7. 飞行中的 3D 冰晶光锥箭矢与尾迹寒雾星点更新
    for (let i = iceArrowPool.length - 1; i >= 0; i--) {
      const ar = iceArrowPool[i];
      ar.t += dt / ar.dur;
      const frac = Math.min(ar.t, 1);
      ar.mesh.position.lerpVectors(ar.start, ar.end, frac);
      ar.mesh.position.y += Math.sin(frac * Math.PI) * 0.38;
      ar.mesh.lookAt(ar.end);
      ar.mesh.rotateZ(elapsed * 22);
      // 沿箭迹播撒微光寒雾晶点
      if (iceMistPool.length < 48) {
        const spark = new THREE.Mesh(mistSparkGeo, mistSparkMat);
        spark.position.copy(ar.mesh.position);
        spark.position.x += (Math.random() - 0.5) * 0.18;
        spark.position.y += (Math.random() - 0.5) * 0.18;
        group.add(spark);
        iceMistPool.push({ mesh: spark, life: 0, maxLife: 0.36 });
      }
      if (ar.t >= 1) {
        group.remove(ar.mesh);
        iceArrowPool.splice(i, 1);
        if (typeof ar.onHit === 'function') ar.onHit();
      }
    }
    for (let i = iceMistPool.length - 1; i >= 0; i--) {
      const ms = iceMistPool[i];
      ms.life += dt;
      const p = ms.life / ms.maxLife;
      ms.mesh.position.y += dt * 0.55;
      ms.mesh.rotation.y += dt * 7;
      ms.mesh.scale.setScalar(Math.max(0.01, (1 - p) * 1.15));
      if (p >= 1) {
        group.remove(ms.mesh);
        iceMistPool.splice(i, 1);
      }
    }

    // 8. 飞溅弹跳的 24 块 3D 冰屑更新
    for (let i = iceShardPool.length - 1; i >= 0; i--) {
      const sh = iceShardPool[i];
      sh.life += dt;
      sh.vy -= 11.8 * dt;
      sh.mesh.position.x += sh.vx * dt;
      sh.mesh.position.y += sh.vy * dt;
      sh.mesh.position.z += sh.vz * dt;
      if (sh.mesh.position.y < 0.08) {
        sh.mesh.position.y = 0.08;
        sh.vy = Math.abs(sh.vy) * 0.42;
        sh.vx *= 0.68;
        sh.vz *= 0.68;
      }
      sh.mesh.rotation.x += sh.rx * dt;
      sh.mesh.rotation.y += sh.ry * dt;
      const remain = 1 - sh.life / sh.maxLife;
      sh.mesh.scale.setScalar(Math.max(0.01, remain * 0.95));
      if (sh.life >= sh.maxLife) {
        group.remove(sh.mesh);
        iceShardPool.splice(i, 1);
      }
    }

    // 9. 命中冰环波扩散更新（预分配 6 槽位复用池）
    for (const rw of impactWavePool) {
      if (!rw.active) continue;
      rw.life += dt;
      const p = rw.life / rw.maxLife;
      rw.mesh.scale.setScalar(1 + p * 3.8);
      rw.mat.opacity = Math.max(0, (1 - p) * 0.9);
      if (p >= 1) {
        rw.active = false;
        rw.mesh.visible = false;
      }
    }

    // 10. 创意亮点 2：拔剑挥斩 + 弯月风压剑气 + 环形沙尘浪 + 70 枚红枫旋涡动画
    if (slashFxState.active) {
      slashFxState.timer += dt;
      const t = slashFxState.timer;
      const ox = slashFxState.originX;
      const oz = slashFxState.originZ;

      // 练习木剑 0.48s 凌厉挥弧后归架
      if (t < 0.52) {
        const sp = t / 0.52;
        const ang = -1.35 + sp * 2.75;
        slashSword.visible = true;
        slashSword.position.set(ox + 0.55 + Math.cos(ang) * 0.85, 1.38 + Math.sin(ang) * 0.25, oz + Math.sin(ang) * 0.72);
        slashSword.rotation.set(0.18, -ang, 0.24 - sp * 0.45);
      } else {
        slashSword.visible = false;
        heroRackSword.visible = true;
      }

      // 弯月风压剑气（0.08s..0.95s 向前掠出扩散）
      if (t >= 0.06 && t < 0.98) {
        const kp = (t - 0.06) / 0.92;
        slashMatMain.uniforms.uProgress.value = kp;
        slashMatMain.uniforms.uTime.value = elapsed;
        const flyDist = kp * 6.8;
        slashMeshMain.visible = true;
        slashMeshMain.position.set(ox + 1.15 + flyDist, 1.42 + kp * 0.22, oz - 0.25);
        slashMeshMain.rotation.set(0.32, 0.28, -0.25);
        slashMeshMain.scale.setScalar(0.75 + kp * 0.85);

        slashMeshEcho.visible = true;
        slashMeshEcho.position.set(ox + 0.65 + flyDist * 0.82, 1.32 + kp * 0.14, oz - 0.12);
        slashMeshEcho.rotation.set(0.45, 0.22, -0.18);
        slashMeshEcho.scale.setScalar(0.62 + kp * 0.72);
      } else {
        slashMeshMain.visible = false;
        slashMeshEcho.visible = false;
      }

      // 地面扩张环形白沙尘浪（0..1.25s）
      if (t < 1.25) {
        const dp = t / 1.25;
        dustRingMesh.visible = true;
        dustRingMesh.position.set(ox + 0.8 + dp * 1.4, 0.06, oz);
        dustRingMesh.scale.setScalar(0.6 + dp * 4.4);
        dustRingMat.opacity = Math.sin(dp * Math.PI) * 0.62;
      } else {
        dustRingMesh.visible = false;
      }

      // 70 枚红枫落叶旋涡（螺旋升腾扩散后优雅飘落）
      const vp = THREE.MathUtils.clamp(t / slashFxState.dur, 0, 1);
      vortexLeafMat.opacity = Math.sin(vp * Math.PI) * 0.95;
      for (let i = 0; i < VORTEX_LEAVES; i++) {
        const s = vortexLeafSeeds[i];
        const swirl = s.ang + t * s.spin;
        const r = s.rad + vp * 3.4 + Math.sin(t * 3.0 + s.phase) * 0.3;
        const y = Math.max(0.12, Math.sin(vp * Math.PI) * s.rise + Math.cos(t * 2.4 + s.phase) * 0.22);
        leafDummy.position.set(ox + 0.9 + vp * 2.2 + Math.cos(swirl) * r, y, oz + Math.sin(swirl) * r * 0.72);
        leafDummy.rotation.set(t * 4.5 + s.phase, swirl, Math.sin(t * 3.2 + s.phase));
        leafDummy.scale.setScalar(s.scale * (0.65 + Math.sin(vp * Math.PI) * 0.55));
        leafDummy.updateMatrix();
        vortexLeafInst.setMatrixAt(i, leafDummy.matrix);
      }
      vortexLeafInst.instanceMatrix.needsUpdate = true;

      if (t >= slashFxState.dur) {
        slashFxState.active = false;
        slashSword.visible = false;
        heroRackSword.visible = true;
        slashMeshMain.visible = false;
        slashMeshEcho.visible = false;
        dustRingMesh.visible = false;
        vortexLeafInst.visible = false;
      }
    }

    // 11. 雷纳德长椅手札翻页微动画与聚焦暖光
    if (noteFlipAnim > 0) {
      noteFlipAnim = Math.max(0, noteFlipAnim - dt * 1.45);
      const flipProgress = 1 - noteFlipAnim;
      flipPivot.rotation.z = flipProgress * Math.PI;
      notesFocusLight.intensity = 0.25 + Math.sin(flipProgress * Math.PI) * 2.4;
      notesMat.emissiveIntensity = 0.12 + Math.sin(flipProgress * Math.PI) * 0.65;
      if (noteFlipAnim <= 0.001) {
        flipLeaf.visible = false;
        flipPivot.rotation.z = 0;
        notesFocusLight.intensity = 0.25;
        notesMat.emissiveIntensity = 0.12;
      }
    }
  }

  function dispose() {
    for (let i = 0; i < courtyardBanners.length; i++) {
      if (courtyardBanners[i].handle && typeof courtyardBanners[i].handle.dispose === 'function') {
        courtyardBanners[i].handle.dispose();
      }
    }
    courtyardBanners.length = 0;
    tracker.dispose();
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs,
    update,
    dispose,
  };
}
