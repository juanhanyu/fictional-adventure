(function(global){
'use strict';
/**
 * dining.js — 场景 #5：公爵府 · 贵族宴会餐厅（对标《药神的宴会》华贵名场面）
 * 《转生千金～到了异世界就要悠闲地生活》HD-2D 3D World Scene
 *
 * 严格遵循 5 阶段打磨：精制 -> 再精细化 -> 高质量化 -> 创意化 -> 检查
 */

const SCENE_META = {
  id: 'dining',
  walkBounds: { minX: -15, maxX: 15, minZ: -2.4, maxZ: 2.6 },
  camera: { height: 4.8, dist: 14.4, fov: 36, lookY: 2.1, minX: -9.5, maxX: 9.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '药神赠礼·鎏金秘药瓶翠绿琥珀治愈光环与草药光尘',
    '银质多头烛台12支蜡烛连锁波浪共鸣点火',
  ],
};

function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta, playSfx } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'scene_dining';

  // 安全克隆共享贴图并设置独立平铺，避免污染全局贴图库（异步图片纹理直接复用）
  function cloneRepeat(baseTex, rx, ry) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    if (baseTex.userData?.url) return baseTex;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全可选链 PBR 通道装填（绝不污染共享贴图，缺失时优雅降级）
  function safePbr(kind, rx = 1, ry = 1, normalScaleVal = 0.85) {
    const out = {};
    try {
      const maps = typeof worldTex?.pbrMaps === 'function' ? worldTex.pbrMaps(kind) : null;
      const nSrc = maps?.normalMap || worldTex?.normals?.[kind] || null;
      const rSrc = maps?.roughnessMap || worldTex?.roughness?.[kind] || null;
      const bSrc = maps?.bumpMap || worldTex?.bumps?.[kind] || null;
      const nTex = cloneRepeat(nSrc, rx, ry);
      const rTex = cloneRepeat(rSrc, rx, ry);
      if (nTex) {
        out.normalMap = nTex;
        out.normalScale = new THREE.Vector2(normalScaleVal, normalScaleVal);
      } else {
        const bTex = cloneRepeat(bSrc, rx, ry);
        if (bTex) {
          out.bumpMap = bTex;
          out.bumpScale = 0.024 * normalScaleVal;
        }
      }
      if (rTex) out.roughnessMap = rTex;
    } catch (_) {}
    return out;
  }

  // 安全 LatheGeometry 构造器（严格防零半径/重复点导致 NaN 法线）
  function makeSafeLathe(pairs, segments = 16) {
    const pts = [];
    for (let i = 0; i < pairs.length; i++) {
      const rx = Math.max(0.002, Number(pairs[i][0]) || 0.002);
      const ry = Number(pairs[i][1]) || 0;
      if (pts.length > 0) {
        const prev = pts[pts.length - 1];
        if (Math.hypot(rx - prev.x, ry - prev.y) < 1e-4) continue;
      }
      pts.push(new THREE.Vector2(rx, ry));
    }
    return tracker.geo(new THREE.LatheGeometry(pts, Math.max(6, segments)));
  }

  // 程序化绘制皇家蓝鎏金织锦桌旗贴图（雪瓷冰莲与双道香槟金滚边）
  function makeRoyalBlueRunnerTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0, '#0f2c7a');
    bg.addColorStop(0.5, '#1646b8');
    bg.addColorStop(1, '#0f2c7a');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 128);

    // 锦缎暗纹菱格
    g.strokeStyle = 'rgba(147, 197, 253, 0.16)';
    g.lineWidth = 1.5;
    for (let x = -128; x < 640; x += 32) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 128, 128); g.stroke();
      g.beginPath(); g.moveTo(x + 128, 0); g.lineTo(x, 128); g.stroke();
    }
    // 双道香槟金织金边线与回纹
    g.fillStyle = '#ecc973';
    g.fillRect(0, 6, 512, 7);
    g.fillRect(0, 115, 512, 7);
    g.fillStyle = '#c99b42';
    g.fillRect(0, 17, 512, 2.5);
    g.fillRect(0, 108.5, 512, 2.5);

    // 中轴雪瓷冰莲鎏金纹章阵列
    for (let i = 0; i < 4; i++) {
      const cx = 64 + i * 128;
      const cy = 64;
      g.save();
      g.translate(cx, cy);
      g.strokeStyle = '#f3d485';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(0, -28); g.lineTo(28, 0); g.lineTo(0, 28); g.lineTo(-28, 0);
      g.closePath();
      g.stroke();
      g.fillStyle = 'rgba(232, 199, 118, 0.72)';
      for (let p = 0; p < 8; p++) {
        g.save();
        g.rotate((p * Math.PI) / 4);
        g.beginPath();
        g.moveTo(0, -20); g.lineTo(4, -5); g.lineTo(0, 0); g.lineTo(-4, -5);
        g.closePath();
        g.fill();
        g.restore();
      }
      g.fillStyle = '#e0f2fe';
      g.beginPath(); g.arc(0, 0, 4.5, 0, Math.PI * 2); g.fill();
      g.restore();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(5, 1);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 程序化绘制皇家蓝桌旗垂帘贴图（将双道香槟金滚边与中央鎏金菱形冰莲直接织入锦缎，彻底消除共面 Z-fighting）
  function makeRunnerTailTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 384;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 256, 0);
    bg.addColorStop(0.0, '#0c2364');
    bg.addColorStop(0.24, '#1646b8');
    bg.addColorStop(0.5, '#1d52cc');
    bg.addColorStop(0.76, '#1646b8');
    bg.addColorStop(1.0, '#0c2364');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 384);

    // 锦缎斜向暗纹菱格
    g.strokeStyle = 'rgba(147, 197, 253, 0.14)';
    g.lineWidth = 1.4;
    for (let y = -256; y < 512; y += 28) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y + 256); g.stroke();
      g.beginPath(); g.moveTo(256, y); g.lineTo(0, y + 256); g.stroke();
    }

    // 两侧香槟金双道织金滚边（完整贴合垂帘左右外缘，永不穿模）
    g.fillStyle = '#ecc973';
    g.fillRect(8, 0, 11, 384);
    g.fillRect(237, 0, 11, 384);
    g.fillStyle = '#c4943a';
    g.fillRect(24, 0, 3.5, 384);
    g.fillRect(228.5, 0, 3.5, 384);

    // 底部燕尾斜角织金收口边
    g.strokeStyle = '#ecc973';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(12, 286);
    g.lineTo(128, 372);
    g.lineTo(244, 286);
    g.stroke();
    g.strokeStyle = '#f8e5a8';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(26, 282);
    g.lineTo(128, 358);
    g.lineTo(230, 282);
    g.stroke();

    // 中央香槟金菱形冰莲徽章（直绘于织锦，清晰华贵且零斜切撕裂）
    g.save();
    g.translate(128, 206);
    // 外层香槟金双菱框
    g.strokeStyle = '#f2d382';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, -64); g.lineTo(48, 0); g.lineTo(0, 64); g.lineTo(-48, 0);
    g.closePath();
    g.stroke();
    g.strokeStyle = 'rgba(248, 229, 168, 0.72)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -52); g.lineTo(38, 0); g.lineTo(0, 52); g.lineTo(-38, 0);
    g.closePath();
    g.stroke();
    // 实心鎏金菱芯
    const dGrad = g.createLinearGradient(-26, -34, 26, 34);
    dGrad.addColorStop(0.0, '#f7e19c');
    dGrad.addColorStop(0.5, '#ddb558');
    dGrad.addColorStop(1.0, '#b98932');
    g.fillStyle = dGrad;
    g.beginPath();
    g.moveTo(0, -38); g.lineTo(27, 0); g.lineTo(0, 38); g.lineTo(-27, 0);
    g.closePath();
    g.fill();
    // 内嵌雪瓷星点
    g.fillStyle = '#e0f2fe';
    g.beginPath();
    g.moveTo(0, -14); g.lineTo(9, 0); g.lineTo(0, 14); g.lineTo(-9, 0);
    g.closePath();
    g.fill();
    g.restore();

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 程序化绘制象牙丝缎提花桌布贴图（严格 256px 周期无缝平铺，消除任何横向拼接竖缝与硬纸盒死白感）
  function makeDamaskSilkClothTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    // 均匀柔和象牙丝缎底色（无边界跳变，100% Seamless Tileable）
    g.fillStyle = '#f1ebe0';
    g.fillRect(0, 0, 256, 256);

    // 严格整除 256 的周期微光丝绸经纬织纹（步长 4px / 8px，零平铺断缝）
    g.fillStyle = 'rgba(182, 168, 145, 0.075)';
    for (let y = 0; y < 256; y += 4) {
      g.fillRect(0, y, 256, 1);
    }
    g.fillStyle = 'rgba(255, 252, 245, 0.13)';
    for (let x = 0; x < 256; x += 8) {
      g.fillRect(x, 0, 1.5, 256);
    }

    // 柔和巴洛克菱花暗纹提花（64px 严格四等分周期无缝平铺）
    g.strokeStyle = 'rgba(176, 158, 130, 0.13)';
    g.lineWidth = 1.3;
    for (let y = 32; y < 256; y += 64) {
      for (let x = 32; x < 256; x += 64) {
        g.beginPath();
        g.moveTo(x, y - 20); g.lineTo(x + 20, y); g.lineTo(x, y + 20); g.lineTo(x - 20, y);
        g.closePath();
        g.stroke();
        g.beginPath();
        g.arc(x, y, 5, 0, Math.PI * 2);
        g.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 2);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 程序化绘制三层柔暖渐变烛火贴图（根部琥珀橙 -> 中段暖金黄 -> 芯尖淡米黄，彻底杜绝纯白过曝）
  function makeCandleFlameTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 128, 0, 0);
    grad.addColorStop(0.0, '#c85010');
    grad.addColorStop(0.24, '#e6781c');
    grad.addColorStop(0.58, '#f6b13c');
    grad.addColorStop(0.86, '#fae09a');
    grad.addColorStop(1.0, '#f3c368');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 128);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 程序化绘制主角双靴接地阴影贴图（高实度柔和径向羽化，压实红金地毯上的双靴脚感）
  function makeBootShadowTex(isCore = false) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, isCore ? 10 : 4, 64, 64, 60);
    if (isCore) {
      grad.addColorStop(0.0, 'rgba(255,255,255,0.96)');
      grad.addColorStop(0.38, 'rgba(255,255,255,0.78)');
      grad.addColorStop(0.72, 'rgba(255,255,255,0.28)');
      grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    } else {
      grad.addColorStop(0.0, 'rgba(255,255,255,0.78)');
      grad.addColorStop(0.36, 'rgba(255,255,255,0.52)');
      grad.addColorStop(0.70, 'rgba(255,255,255,0.18)');
      grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }


  // 程序化绘制凡尔赛贵族深胡桃红木拼花地板三通道 512×512 无缝 PBR 套件（单板 ±9.5% 明暗冷暖微差 + V 形深木缝 AO/Sobel 法线 + 丝缎木蜡错落粗糙度）
  function makeVersaillesWalnutParquetSuite(rx = 10.4, ry = 3.23) {
    if (typeof document === 'undefined' || !document.createElement) {
      return { map: null, normalMap: null, roughnessMap: null };
    }
    const sz = 512;
    const invSz = 1 / sz;
    const cMap = document.createElement('canvas');
    cMap.width = sz; cMap.height = sz;
    const mCtx = cMap.getContext('2d');
    const cRough = document.createElement('canvas');
    cRough.width = sz; cRough.height = sz;
    const rCtx = cRough.getContext('2d');
    const cNorm = document.createElement('canvas');
    cNorm.width = sz; cNorm.height = sz;
    const nCtx = cNorm.getContext('2d');
    if (!mCtx || !rCtx || !nCtx || typeof mCtx.createImageData !== 'function') {
      return { map: null, normalMap: null, roughnessMap: null };
    }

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

    const fiberN = makePeriodicNoise(8, 48, 61103);
    const poreN = makePeriodicNoise(16, 96, 61129);
    const waxCloudN = makePeriodicNoise(8, 8, 61153);

    const mImg = mCtx.createImageData(sz, sz);
    const rImg = rCtx.createImageData(sz, sz);
    const nImg = nCtx.createImageData(sz, sz);
    const mDst = mImg.data;
    const rDst = rImg.data;
    const nDst = nImg.data;
    const height = new Float32Array(sz * sz);

    // 2×2 凡尔赛贵族拼花方盘（每盘外围 45° 斜切框条 + 内部 45° 斜交错编织木板条）
    const panels = 2;
    const frameW = 0.125;
    const grooveW = 0.0085; // 纤细深陷 V 形拼花木缝 (~2.2px)
    const bevelW = 0.0175;

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowBase = y * sz;
      const pfY = v * panels;
      const py = Math.floor(pfY) % panels;
      const ly = pfY - Math.floor(pfY);

      for (let x = 0; x < sz; x++) {
        const u = x * invSz;
        const pfX = u * panels;
        const px = Math.floor(pfX) % panels;
        const lx = pfX - Math.floor(pfX);

        const dLeft = lx;
        const dRight = 1.0 - lx;
        const dTop = ly;
        const dBot = 1.0 - ly;
        const outerMin = Math.min(Math.min(dLeft, dRight), Math.min(dTop, dBot));

        let pieceId = 0;
        let grainU = 0;
        let grainV = 0;
        let edgeDist = 1.0;
        let dirSign = 1; // 控制正交/斜交错编织木纹的自然丝缎光感差
        let isTopLeftEdge = 0;

        if (outerMin < frameW) {
          // 凡尔赛方盘外围四条 45° 斜角切框木条（上/下/左/右独立木板）
          const inTop = dTop <= dLeft && dTop <= dRight && dTop <= dBot;
          const inBot = !inTop && dBot <= dLeft && dBot <= dRight;
          const inLeft = !inTop && !inBot && dLeft <= dRight;

          // 到 45° 斜接拼角缝的距离
          const miterDiag1 = Math.abs(lx - ly) * 0.7071;
          const miterDiag2 = Math.abs((1.0 - lx) - ly) * 0.7071;
          const miterDist = Math.min(miterDiag1, miterDiag2);
          const innerBorderDist = frameW - outerMin;
          edgeDist = Math.min(Math.min(outerMin, innerBorderDist), miterDist);

          if (inTop) {
            pieceId = 1; grainU = lx; grainV = dTop / frameW; dirSign = 1;
            isTopLeftEdge = dTop < innerBorderDist ? 1 : -1;
          } else if (inBot) {
            pieceId = 2; grainU = lx; grainV = dBot / frameW; dirSign = 1;
            isTopLeftEdge = innerBorderDist < dBot ? 1 : -1;
          } else if (inLeft) {
            pieceId = 3; grainU = ly; grainV = dLeft / frameW; dirSign = -1;
            isTopLeftEdge = dLeft < innerBorderDist ? 1 : -1;
          } else {
            pieceId = 4; grainU = ly; grainV = dRight / frameW; dirSign = -1;
            isTopLeftEdge = innerBorderDist < dRight ? 1 : -1;
          }
        } else {
          // 核心区：经典 45° 交错编织凡尔赛木板条（带十字编织条与斜拼短板）
          const cx = lx - 0.5;
          const cy = ly - 0.5;
          const innerSpan = 0.5 - frameW;
          const innerFrameDist = Math.min(innerSpan - Math.abs(cx), innerSpan - Math.abs(cy));

          // 45° 旋转坐标系（每格宽 1/4 核心斜跨）
          const rotScale = 3.2;
          const rxC = (cx + cy) * 0.7071 * rotScale + 4.0;
          const ryC = (cx - cy) * 0.7071 * rotScale + 4.0;
          const ix = Math.floor(rxC);
          const iy = Math.floor(ryC);
          const fx = rxC - ix;
          const fy = ryC - iy;

          // 编织交替规则：每隔一格在 +45° 与 -45° 木板方向之间编织交错
          const weaveA = ((ix + iy) & 1) === 0;
          const subBars = 2; // 每编织方格内含 2 条精裁红木拼板
          let subIdx, sU, sV, dSubA, dSubB;
          if (weaveA) {
            const sf = fy * subBars;
            subIdx = Math.floor(sf);
            sU = fx;
            sV = sf - subIdx;
            dSubA = Math.min(sV, 1.0 - sV) / (rotScale * subBars);
            dSubB = Math.min(fx, 1.0 - fx) / rotScale;
            dirSign = 1;
            isTopLeftEdge = sV < 0.5 ? 1 : -1;
          } else {
            const sf = fx * subBars;
            subIdx = Math.floor(sf);
            sU = fy;
            sV = sf - subIdx;
            dSubA = Math.min(sV, 1.0 - sV) / (rotScale * subBars);
            dSubB = Math.min(fy, 1.0 - fy) / rotScale;
            dirSign = -1;
            isTopLeftEdge = sV < 0.5 ? 1 : -1;
          }
          pieceId = 10 + ((ix * 7 + iy * 13 + subIdx * 3) & 63);
          grainU = sU;
          grainV = sV;
          edgeDist = Math.min(innerFrameDist, Math.min(dSubA, dSubB));
        }

        // 每块拼板独立随机明暗 (±9.5%)、红木/暗胡桃冷暖微差、丝缎木蜡光泽与高差
        const h1 = hash2i(px * 31 + pieceId, py * 17 + (dirSign > 0 ? 1 : 2), 61211);
        const h2 = hash2i(px * 31 + pieceId, py * 17 + (dirSign > 0 ? 1 : 2), 61253);
        const h3 = hash2i(px * 31 + pieceId, py * 17 + (dirSign > 0 ? 1 : 2), 61297);
        const h4 = hash2i(px * 31 + pieceId, py * 17 + (dirSign > 0 ? 1 : 2), 61331);
        const boardTone = 1.0 + (h1 - 0.5) * 0.19;  // ±9.5% 单板明暗差
        const boardWarm = (h2 - 0.5) * 16.0;        // 深红棕 vs 醇核桃褐微差
        const boardGloss = (h3 - 0.5) * 0.095;      // 抛蜡光泽错落差
        const boardHeight = (h4 - 0.5) * 0.036;

        const plankMask = smoothstep(grooveW * 0.55, grooveW * 1.18, edgeDist);
        const bevelRamp = smoothstep(grooveW, grooveW + bevelW, edgeDist);
        const seamAO = smoothstep(grooveW * 0.4, grooveW + bevelW * 2.2, edgeDist);

        // 顺板长轴走向的深胡桃红木细纹与导管微孔
        const lu = (grainU * 0.8 + h1 * 0.67) % 1.0;
        const lv = (grainV * 0.9 + h2 * 0.59) % 1.0;
        const fNoise = fiberN(lu, lv);
        const pNoise = poreN(lu, lv);
        const waxMod = waxCloudN(u, v);
        const speck = hash2i(x, y, 61379);

        const cathedral = Math.sin(lv * 10.5 + Math.sin(lu * Math.PI * 2.0 + h3 * 6.28) * 1.35 + (fNoise - 0.5) * 3.2);
        const ringBand = smoothstep(-0.35, 0.72, cathedral);
        const darkPore = pNoise < 0.18 ? (0.18 - pNoise) / 0.18 : 0.0;
        const fineStreak = (fNoise - 0.5) * 1.0;

        // 1) 真实几何高度场
        const grainH = (ringBand - 0.5) * 0.048 + fineStreak * 0.028 - darkPore * 0.068 + (speck - 0.5) * 0.012;
        const boardH = 0.72 + boardHeight + bevelRamp * 0.14 + grainH;
        const grooveH = 0.11 + (speck - 0.5) * 0.02;
        height[rowBase + x] = clamp01(lerp(grooveH, boardH, plankMask));

        // 2) 漫反射（华贵深醇胡桃红木基底 + 编织交错丝缎光感 + 单板 ±9.5% 明暗冷暖差 + 深 V 缝 AO）
        const dirSheen = dirSign > 0 ? 1.035 : 0.965;
        const grainCol = (ringBand - 0.5) * 18 + fineStreak * 9 - darkPore * 22;
        let wr = (108 + boardWarm * 0.62) * boardTone * dirSheen + grainCol * 1.02;
        let wg = (64 + boardWarm * 0.24) * boardTone * dirSheen + grainCol * 0.68;
        let wb = (46 - boardWarm * 0.26) * boardTone * dirSheen + grainCol * 0.48;

        const rimMask = (1.0 - smoothstep(grooveW, grooveW + bevelW * 1.15, edgeDist)) * plankMask;
        const rimDelta = isTopLeftEdge * rimMask * 10.5;
        const aoMul = 0.72 + seamAO * 0.28;
        wr = (wr + rimDelta) * aoMul;
        wg = (wg + rimDelta * 0.72) * aoMul;
        wb = (wb + rimDelta * 0.55) * aoMul;

        // 深陷木缝细槽底色
        const r = lerp(24, wr, plankMask);
        const g = lerp(14, wg, plankMask);
        const b = lerp(10, wb, plankMask);

        // 3) 温润哑光木蜡粗糙度贴图（哑光板面 0.56–0.74 错落有致，导管与倒角 0.68–0.86，深 V 木缝 0.91–0.97，彻底告别烛光塑料反光）
        let woodFaceRough =
          0.625 +
          boardGloss * 0.92 +
          (dirSign > 0 ? -0.022 : 0.022) +
          (1.0 - ringBand) * 0.068 +
          (waxMod - 0.5) * 0.054 +
          (speck - 0.5) * 0.022;
        woodFaceRough = Math.max(0.56, Math.min(0.74, woodFaceRough));
        const woodRough = Math.min(0.86, woodFaceRough + darkPore * 0.15 + (1.0 - seamAO) * 0.14);
        const grooveRough = Math.max(0.91, Math.min(0.97, 0.945 + (speck - 0.5) * 0.032));
        const finalRough = lerp(grooveRough, woodRough, plankMask);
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

    // 4) 周期无缝 3×3 Sobel 切线空间法线贴图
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

    const wrapTex = (canvas, isColor) => {
      const t = tracker.tex(new THREE.CanvasTexture(canvas));
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      if (isColor && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      else if (!isColor && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    };

    return {
      map: wrapTex(cMap, true),
      normalMap: wrapTex(cNorm, false),
      roughnessMap: wrapTex(cRough, false),
    };
  }

  // 程序化绘制宴会厅外周温润象牙雪瓷石砖镶边三通道 512×512 PBR 套件（单砖 ±8% 明暗微差 + 深陷砖缝 AO/法线 + 高对比磨石粗糙度，彻底消除前景白反光带与纵横拉伸）
  function makeDiningMarbleBorderSuite() {
    if (typeof document === 'undefined' || !document.createElement) {
      return { map: null, normalMap: null, roughnessMap: null };
    }
    const sz = 512;
    const invSz = 1 / sz;
    const cMap = document.createElement('canvas');
    cMap.width = sz; cMap.height = sz;
    const mCtx = cMap.getContext('2d');
    const cRough = document.createElement('canvas');
    cRough.width = sz; cRough.height = sz;
    const rCtx = cRough.getContext('2d');
    const cNorm = document.createElement('canvas');
    cNorm.width = sz; cNorm.height = sz;
    const nCtx = cNorm.getContext('2d');
    if (!mCtx || !rCtx || !nCtx || typeof mCtx.createImageData !== 'function') {
      return { map: null, normalMap: null, roughnessMap: null };
    }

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

    const warpN = makePeriodicNoise(6, 6, 62111);
    const cloudN = makePeriodicNoise(12, 12, 62137);
    const grainN = makePeriodicNoise(32, 32, 62171);
    const pitN = makePeriodicNoise(48, 48, 62191);

    const mImg = mCtx.createImageData(sz, sz);
    const rImg = rCtx.createImageData(sz, sz);
    const nImg = nCtx.createImageData(sz, sz);
    const mDst = mImg.data;
    const rDst = rImg.data;
    const nDst = nImg.data;
    const height = new Float32Array(sz * sz);

    const cells = 2; // 2×2 大块暖雪瓷切石（平铺 15.3×0.675 / 0.875×3.32 => 每砖精确 1.0m × 1.0m）
    const groutHalf = 0.014;
    const bevelW = 0.028;

    for (let y = 0; y < sz; y++) {
      const v = y * invSz;
      const rowBase = y * sz;
      const fy = v * cells;
      const gy = Math.floor(fy) % cells;
      const ly = fy - Math.floor(fy);

      for (let x = 0; x < sz; x++) {
        const u = x * invSz;
        const fx = u * cells;
        const gx = Math.floor(fx) % cells;
        const lx = fx - Math.floor(fx);

        const h1 = hash2i(gx, gy, 62213);
        const h2 = hash2i(gx, gy, 62233);
        const h3 = hash2i(gx, gy, 62273);
        const tone = 1.0 + (h1 - 0.5) * 0.16; // ±8% 单砖明暗微差
        const warm = (h2 - 0.5) * 12.0;

        const gNoise = grainN(u, v);
        const pNoise = pitN(u, v);
        const speck = hash2i(x, y, 62297);
        const eJit = (gNoise - 0.5) * 0.004;
        const distL = lx + eJit;
        const distR = (1.0 - lx) - eJit;
        const distT = ly + eJit;
        const distB = (1.0 - ly) - eJit;
        const edgeDist = Math.min(Math.min(distL, distR), Math.min(distT, distB));

        const tileMask = smoothstep(groutHalf - 0.003, groutHalf + 0.0045, edgeDist);
        const bevelRamp = smoothstep(groutHalf, groutHalf + bevelW, edgeDist);
        const creviceAO = smoothstep(groutHalf * 0.5, groutHalf + bevelW * 2.2, edgeDist);

        const tu = (lx * 0.65 + h1 * 0.71) % 1.0;
        const tv = (ly * 0.65 + h2 * 0.63) % 1.0;
        const wv = warpN(tu, tv);
        const cloud = cloudN(tu, tv);
        const phase = (tu * 1.6 + tv * (h3 > 0.5 ? 1.1 : -1.1)) * Math.PI * 2.0 + wv * Math.PI * 2.6;
        const vein = Math.pow(1.0 - Math.abs(Math.sin(phase)), 10) * 0.58;
        const pitDepth = pNoise < 0.22 ? Math.pow((0.22 - pNoise) / 0.22, 1.8) : 0.0;

        const slabH = 0.70 + (h3 - 0.5) * 0.04 + bevelRamp * 0.13 + (cloud - 0.5) * 0.036 + (gNoise - 0.5) * 0.028 - vein * 0.05 - pitDepth * 0.12;
        const groutH = 0.14 + (gNoise - 0.5) * 0.035 + (speck - 0.5) * 0.025;
        height[rowBase + x] = clamp01(lerp(groutH, slabH, tileMask));

        let sr = (224 + warm * 0.45) * tone + (cloud - 0.5) * 12 + (gNoise - 0.5) * 10 - pitDepth * 20;
        let sg = (219 + warm * 0.22) * tone + (cloud - 0.5) * 11 + (gNoise - 0.5) * 10 - pitDepth * 19;
        let sb = (212 - warm * 0.42) * tone + (cloud - 0.5) * 10 + (gNoise - 0.5) * 10 - pitDepth * 17;
        sr = lerp(sr, 174, vein * 0.48);
        sg = lerp(sg, 172, vein * 0.46);
        sb = lerp(sb, 176, vein * 0.38);

        const topLeft = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.15, Math.min(distT, distL))) * tileMask;
        const botRight = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.15, Math.min(distB, distR))) * tileMask;
        const eL = topLeft * 10.0 - botRight * 13.0;
        const aoMul = 0.76 + creviceAO * 0.24;
        sr = (sr + eL) * aoMul;
        sg = (sg + eL) * aoMul;
        sb = (sb + eL) * aoMul;

        const gg = (gNoise - 0.5) * 14 + (speck - 0.5) * 10;
        const r = lerp(118 + gg, sr, tileMask);
        const g = lerp(114 + gg, sg, tileMask);
        const b = lerp(110 + gg, sb, tileMask);

        const wear = smoothstep(0.05, 0.25, edgeDist) * (0.45 + h3 * 0.55);
        let stoneFaceRough = 0.600 - wear * 0.062 + vein * 0.090 + (1.0 - cloud) * 0.045 + (gNoise - 0.5) * 0.052 + (speck - 0.5) * 0.018;
        stoneFaceRough = Math.max(0.52, Math.min(0.70, stoneFaceRough));
        const stoneRough = Math.min(0.84, stoneFaceRough + pitDepth * 0.12 + (1.0 - creviceAO) * 0.14);
        const groutRough = Math.max(0.91, Math.min(0.97, 0.945 + (speck - 0.5) * 0.032));
        const rb = (clamp01(lerp(groutRough, stoneRough, tileMask)) * 255 + 0.5) | 0;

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

    const nStrength = 3.0;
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

    const mk = (canvas, isColor) => {
      const t = tracker.tex(new THREE.CanvasTexture(canvas));
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      if (isColor && 'SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
      else if (!isColor && 'NoColorSpace' in THREE) t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    };
    return { map: mk(cMap, true), normalMap: mk(cNorm, false), roughnessMap: mk(cRough, false) };
  }

  // =========================================================================
  // 共享 PBR 材质调色盘（深醇酒红 + 抛光红木 + 皇家蓝金 + 鎏金香槟 + 雪瓷柔白 + 翡翠琥珀）
  // =========================================================================
  const parquetSuite = makeVersaillesWalnutParquetSuite(10.4, 3.23);
  const marbleBorderSuite = makeDiningMarbleBorderSuite();
  const darkWoodMap = parquetSuite.map || cloneRepeat(worldTex?.woodPlanks?.('dark')?.map, 10.4, 3.23);
  const carvedMarbleRaw = worldTex?.carvedMarble?.();
  const carvedMarbleBase = carvedMarbleRaw?.isTexture ? carvedMarbleRaw : (carvedMarbleRaw?.map || texLib?.marble?.map || null);
  const marbleFloorMapX = cloneRepeat(marbleBorderSuite.map || texLib?.marble?.map || carvedMarbleBase, 15.3, 0.675);
  const marbleFloorNormX = cloneRepeat(marbleBorderSuite.normalMap || texLib?.marble?.normalMap || worldTex?.normals?.marble, 15.3, 0.675);
  const marbleFloorRoughX = cloneRepeat(marbleBorderSuite.roughnessMap || worldTex?.roughness?.marble, 15.3, 0.675);
  const marbleFloorMapZ = cloneRepeat(marbleBorderSuite.map || texLib?.marble?.map || carvedMarbleBase, 0.875, 3.32);
  const marbleFloorNormZ = cloneRepeat(marbleBorderSuite.normalMap || texLib?.marble?.normalMap || worldTex?.normals?.marble, 0.875, 3.32);
  const marbleFloorRoughZ = cloneRepeat(marbleBorderSuite.roughnessMap || worldTex?.roughness?.marble, 0.875, 3.32);
  const marblePillarMap = cloneRepeat(carvedMarbleBase, 1, 2.2);
  const damaskMap = cloneRepeat(worldTex?.damaskWallpaper?.('#efe6d8', '#d5c1a1'), 9, 2.6);
  const damaskSideMap = cloneRepeat(worldTex?.damaskWallpaper?.('#efe6d8', '#d5c1a1'), 3.2, 2.6);
  const carpetMap = cloneRepeat(worldTex?.royalCarpet?.('#731926', '#ecc973'), 2.4, 1.2);
  const blueGoldRunnerTex = makeRoyalBlueRunnerTex();
  const runnerTailTex = makeRunnerTailTex();
  const damaskSilkClothTex = makeDamaskSilkClothTex();
  const candleFlameTex = makeCandleFlameTex();

  const matFloorWood = tracker.mat(new THREE.MeshStandardMaterial({
    ...(darkWoodMap ? { map: darkWoodMap } : {}),
    ...(parquetSuite.normalMap
      ? { normalMap: parquetSuite.normalMap, normalScale: new THREE.Vector2(0.86, 0.86) }
      : safePbr('walnut', 10.4, 3.23, 0.78)),
    ...(parquetSuite.roughnessMap ? { roughnessMap: parquetSuite.roughnessMap } : {}),
    color: parquetSuite.map ? 0xf6ece6 : 0x704133,
    roughness: parquetSuite.roughnessMap ? 1.0 : 0.66,
    metalness: 0.015,
    envMapIntensity: 0.30,
  }));
  // 宴会厅四周雪瓷石砖镶边（横/纵条各自严格 1:1 世界米制平铺 + 哑光磨石 0.52–0.70 粗糙度，零塑料反光带与 UV 拉伸）
  const matMarbleFloor = tracker.mat(new THREE.MeshStandardMaterial({
    ...(marbleFloorMapX ? { map: marbleFloorMapX } : {}),
    ...(marbleFloorNormX ? { normalMap: marbleFloorNormX, normalScale: new THREE.Vector2(0.76, 0.76) } : {}),
    ...(marbleFloorRoughX ? { roughnessMap: marbleFloorRoughX } : {}),
    color: marbleBorderSuite.map ? 0xf5f2ec : 0xe6e2da,
    roughness: marbleBorderSuite.roughnessMap ? 1.0 : 0.62,
    metalness: 0.015,
    envMapIntensity: 0.32,
  }));
  const matMarbleFloorZ = tracker.mat(new THREE.MeshStandardMaterial({
    ...(marbleFloorMapZ ? { map: marbleFloorMapZ } : {}),
    ...(marbleFloorNormZ ? { normalMap: marbleFloorNormZ, normalScale: new THREE.Vector2(0.76, 0.76) } : {}),
    ...(marbleFloorRoughZ ? { roughnessMap: marbleFloorRoughZ } : {}),
    color: marbleBorderSuite.map ? 0xf5f2ec : 0xe6e2da,
    roughness: marbleBorderSuite.roughnessMap ? 1.0 : 0.62,
    metalness: 0.015,
    envMapIntensity: 0.32,
  }));
  const matMarbleTrim = tracker.mat(new THREE.MeshStandardMaterial({
    ...(marblePillarMap ? { map: marblePillarMap } : {}),
    ...safePbr('marble', 1.5, 2.5, 0.45),
    color: 0xf4f7fc,
    roughness: 0.34,
    metalness: 0.08,
  }));
  const matVaultStone = tracker.mat(new THREE.MeshStandardMaterial({
    ...(marblePillarMap ? { map: marblePillarMap } : {}),
    ...safePbr('marble', 2.0, 2.0, 0.42),
    color: 0xeee9df,
    roughness: 0.42,
    metalness: 0.06,
  }));
  const matMahogany = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('walnut', 2.5, 2.0, 0.68),
    color: 0x5c241e,
    roughness: 0.36,
    metalness: 0.1,
  }));
  const matMahoganyDark = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('walnut', 2.2, 1.8, 0.75),
    color: 0x3b1612,
    roughness: 0.44,
    metalness: 0.08,
  }));
  const matDamaskBack = tracker.mat(new THREE.MeshStandardMaterial({
    ...(damaskMap ? { map: damaskMap } : {}),
    ...safePbr('tapestry', 8, 2.4, 0.55),
    color: 0xf5ebd8,
    roughness: 0.74,
    metalness: 0.04,
  }));
  const matDamaskSide = tracker.mat(new THREE.MeshStandardMaterial({
    ...(damaskSideMap ? { map: damaskSideMap } : {}),
    ...safePbr('tapestry', 3.2, 2.4, 0.55),
    color: 0xf2e7d2,
    roughness: 0.74,
    metalness: 0.04,
  }));
  const matGold = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2, 2, 0.22),
    color: 0xe8c776,
    roughness: 0.28,
    metalness: 0.86,
  }));
  // 专供餐椅金框与冠顶使用的柔缎香槟金，避免受烛光烤白高光爆裂
  const matChairGold = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2, 2, 0.24),
    color: 0xdab664,
    roughness: 0.38,
    metalness: 0.76,
    envMapIntensity: 0.78,
  }));
  const matBrass = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2, 2, 0.28),
    color: 0xd49c48,
    roughness: 0.3,
    metalness: 0.86,
  }));
  const matSilver = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2, 2, 0.16),
    color: 0xe6ecf4,
    roughness: 0.20,
    metalness: 0.90,
  }));
  const matVelvetCrimson = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 3, 3, 0.48),
    color: 0x7f1d28,
    roughness: 0.86,
    metalness: 0.04,
  }));
  const matVelvetDeep = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 3, 3, 0.48),
    color: 0x5c111b,
    roughness: 0.88,
    metalness: 0.04,
  }));
  const matVelvetRoyalBlue = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 3, 3, 0.52),
    color: 0x1644ad,
    roughness: 0.82,
    metalness: 0.08,
  }));
  const matBlueGoldRunner = tracker.mat(new THREE.MeshStandardMaterial({
    map: blueGoldRunnerTex,
    ...safePbr('tapestry', 6, 1.2, 0.45),
    roughness: 0.72,
    metalness: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const matRunnerGoldTrim = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('iron', 2, 2, 0.22),
    color: 0xe8c776,
    roughness: 0.28,
    metalness: 0.86,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const matRunnerTail = tracker.mat(new THREE.MeshStandardMaterial({
    ...(runnerTailTex ? { map: runnerTailTex } : {}),
    ...safePbr('tapestry', 1, 1.6, 0.38),
    color: 0xffffff,
    roughness: 0.74,
    metalness: 0.12,
    side: THREE.DoubleSide,
  }));
  const matSilkCloth = tracker.mat(new THREE.MeshStandardMaterial({
    ...(damaskSilkClothTex ? { map: damaskSilkClothTex } : {}),
    ...safePbr('tapestry', 6, 2, 0.24),
    color: 0xf7f5ef,
    roughness: 0.72,
    metalness: 0.01,
  }));
  const matSilkSkirt = tracker.mat(new THREE.MeshStandardMaterial({
    ...(damaskSilkClothTex ? { map: damaskSilkClothTex } : {}),
    ...safePbr('tapestry', 6, 2, 0.26),
    color: 0xf5f2eb,
    roughness: 0.76,
    metalness: 0.01,
    vertexColors: true,
    side: THREE.DoubleSide,
  }));
  const matPorcelain = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf5f8fd,
    roughness: 0.16,
    metalness: 0.06,
  }));
  const matCrystal = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xeef8ff,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.34,
    envMapIntensity: 1.4,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  }));
  const matWine = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x6b0f26,
    emissive: 0x2a040e,
    emissiveIntensity: 0.35,
    roughness: 0.1,
    transparent: true,
    opacity: 0.88,
  }));

  // =========================================================================
  // 阶段 1（精制）：完整无穿帮的贵族宴会厅建筑壳体、地板拼花、藻井天花与窗外透视盒
  // =========================================================================
  const HALL_W = 31.2;
  const HALL_H = 8.4;
  const BACK_Z = -5.1;
  const FRONT_Z = 4.6;
  const HALL_D = FRONT_Z - BACK_Z;

  // 1.1 双拼地板（深胡桃抛光木基底 + 外周雪瓷大理石镶框 + 绯红金边宴会大地毯）
  const mainFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(HALL_W, HALL_D)), matFloorWood);
  mainFloor.rotation.x = -Math.PI * 0.5;
  mainFloor.position.set(0, 0, (BACK_Z + FRONT_Z) * 0.5);
  mainFloor.receiveShadow = true;
  group.add(mainFloor);

  // 雪瓷大理石外围镶边拼接带（精确分段零同高重叠，彻底消除四角 Z-fighting，位于 y = 0.004 低于地毯顶面）
  const marbleStripGeoX = tracker.geo(new THREE.PlaneGeometry(HALL_W - 0.6, 1.35));
  const marbleBackStrip = new THREE.Mesh(marbleStripGeoX, matMarbleFloor);
  marbleBackStrip.rotation.x = -Math.PI * 0.5;
  marbleBackStrip.position.set(0, 0.004, BACK_Z + 0.75);
  marbleBackStrip.receiveShadow = true;
  const marbleFrontStrip = marbleBackStrip.clone();
  marbleFrontStrip.position.z = FRONT_Z - 0.95;
  group.add(marbleBackStrip, marbleFrontStrip);

  // 左右纵条精确夹在后条内缘 (-3.675) 与前条内缘 (+2.975) 之间（净长 6.64m，中点 z = -0.35），使用纵条等比材质零重叠防闪烁
  const marbleStripGeoZ = tracker.geo(new THREE.PlaneGeometry(1.75, 6.64));
  [-HALL_W * 0.5 + 0.95, HALL_W * 0.5 - 0.95].forEach((mx) => {
    const s = new THREE.Mesh(marbleStripGeoZ, matMarbleFloorZ);
    s.rotation.x = -Math.PI * 0.5;
    s.position.set(mx, 0.0045, -0.35);
    s.receiveShadow = true;
    group.add(s);
  });

  // 镶嵌黄铜分隔压条（顶面 y = 0.008，齐平贴地）
  const brassFloorLineX = tracker.geo(new THREE.BoxGeometry(HALL_W - 2.8, 0.008, 0.06));
  [BACK_Z + 1.44, FRONT_Z - 1.64].forEach((bz) => {
    const bar = new THREE.Mesh(brassFloorLineX, matGold);
    bar.position.set(0, 0.004, bz);
    group.add(bar);
  });

  // 绯红金边超大宴会地毯（覆盖长桌与整个走道中心，压薄至顶面 y = 0.010m <= 0.012m，彻底让出阴影/焦散/主角靴影层序）
  const carpetMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: carpetMap,
    roughness: 0.88,
    metalness: 0.06,
  }));
  const carpetW = 20.6;
  const carpetD = 5.9;
  const carpetZ = -0.35;
  const mainCarpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(carpetW, 0.008, carpetD)), carpetMat);
  mainCarpet.position.set(0, 0.006, carpetZ);
  mainCarpet.receiveShadow = true;
  group.add(mainCarpet);

  // 地毯两侧金色短流苏排饰（顶面 y = 0.009m 与超薄地毯齐平）
  const fringeGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.006, 0.04));
  for (let i = 0; i < 42; i++) {
    const fz = carpetZ - carpetD * 0.48 + (i / 41) * carpetD * 0.96;
    const fL = new THREE.Mesh(fringeGeo, matGold);
    fL.position.set(-carpetW * 0.5 - 0.09, 0.006, fz);
    const fR = new THREE.Mesh(fringeGeo, matGold);
    fR.position.set(carpetW * 0.5 + 0.09, 0.006, fz);
    group.add(fL, fR);
  }

  // 通往正中花园侧门的纵贯红毯迎宾引道（z ∈ [-4.91, -3.31]，北端止于花园石门槛前缘、南端精准衔接主毯北缘，零重叠穿插！）
  const runnerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: cloneRepeat(worldTex.royalCarpet('#731926', '#ecc973'), 0.6, 0.8),
    roughness: 0.88,
  }));
  const gardenRunner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 0.008, 1.60)), runnerMat);
  gardenRunner.position.set(0, 0.006, -4.11);
  gardenRunner.receiveShadow = true;
  group.add(gardenRunner);

  // 1.2 后墙、西墙、东墙架构（3D 立体凹框雕花护墙板 + 齿饰古典檐口 + 上部酒金锦缎壁纸）
  // 后墙在正中花园门 (x: -1.25 ~ +1.25, y: 0 ~ 4.4) 处真正掏空留洞，严格保留主墙体尺寸供 far.js 探针识别
  const dadoRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));
  const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.1, 0.12));

  function buildWallSegment(xCenter, width, yBottom, height, zPos, rotY, isSide = false) {
    const wg = new THREE.Group();
    const wall = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(width, height, 0.24)),
      isSide ? matDamaskSide : matDamaskBack
    );
    wall.position.set(0, yBottom + height * 0.5, 0);
    wall.receiveShadow = true;
    wg.add(wall);

    // 3D 多层凹框线脚护墙板（仅对从地面起建的墙段生成）
    if (yBottom < 0.1) {
      const dadoH = Math.min(1.74, height);
      const dado = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.02, dadoH, 0.28)), matMahogany);
      dado.position.set(0, dadoH * 0.5, 0.03);
      dado.receiveShadow = true;
      wg.add(dado);

      // 每格护墙板精雕：凸起四边红木外框 + 立体鎏金内珠线 + 深凹红木心板 + 四角浮雕菱花钉
      const panels = Math.max(1, Math.floor(width / 1.75));
      const pw = (width - 0.44) / panels;
      const frameThick = 0.09;
      const boxW = Math.max(0.45, pw * 0.82);
      const boxH = 1.06;
      const frameHGeo = tracker.geo(new THREE.BoxGeometry(boxW, frameThick, 0.068));
      const frameVGeo = tracker.geo(new THREE.BoxGeometry(frameThick, boxH - frameThick * 2, 0.068));
      const goldHGeo = tracker.geo(new THREE.BoxGeometry(boxW - frameThick * 1.4, 0.024, 0.052));
      const goldVGeo = tracker.geo(new THREE.BoxGeometry(0.024, boxH - frameThick * 1.6, 0.052));
      const recessGeo = tracker.geo(new THREE.BoxGeometry(boxW - frameThick * 2.1, boxH - frameThick * 2.1, 0.026));
      const centerBossGeo = tracker.geo(new THREE.BoxGeometry((boxW - frameThick * 2.1) * 0.62, (boxH - frameThick * 2.1) * 0.56, 0.044));

      for (let i = 0; i < panels; i++) {
        const px = -width * 0.5 + 0.22 + (i + 0.5) * pw;
        const cy = 0.94;
        // 凹槽底板 + 中央微凸雕花芯板（真 3D 凹凸双层次）
        const recess = new THREE.Mesh(recessGeo, matMahoganyDark);
        recess.position.set(px, cy, 0.175);
        const centerBoss = new THREE.Mesh(centerBossGeo, matMahogany);
        centerBoss.position.set(px, cy, 0.188);
        wg.add(recess, centerBoss);

        // 四边立体凸起外框线脚
        const fTop = new THREE.Mesh(frameHGeo, matMahogany);
        fTop.position.set(px, cy + boxH * 0.5 - frameThick * 0.5, 0.196);
        const fBot = new THREE.Mesh(frameHGeo, matMahogany);
        fBot.position.set(px, cy - boxH * 0.5 + frameThick * 0.5, 0.196);
        const fL = new THREE.Mesh(frameVGeo, matMahogany);
        fL.position.set(px - boxW * 0.5 + frameThick * 0.5, cy, 0.196);
        const fR = new THREE.Mesh(frameVGeo, matMahogany);
        fR.position.set(px + boxW * 0.5 - frameThick * 0.5, cy, 0.196);
        wg.add(fTop, fBot, fL, fR);

        // 内圈四边鎏金细线脚
        const gTop = new THREE.Mesh(goldHGeo, matGold);
        gTop.position.set(px, cy + boxH * 0.5 - frameThick - 0.014, 0.192);
        const gBot = new THREE.Mesh(goldHGeo, matGold);
        gBot.position.set(px, cy - boxH * 0.5 + frameThick + 0.014, 0.192);
        const gL = new THREE.Mesh(goldVGeo, matGold);
        gL.position.set(px - boxW * 0.5 + frameThick + 0.014, cy, 0.192);
        const gR = new THREE.Mesh(goldVGeo, matGold);
        gR.position.set(px + boxW * 0.5 - frameThick - 0.014, cy, 0.192);
        wg.add(gTop, gBot, gL, gR);

        // 四角菱形金玫瑰铆花
        const rx = boxW * 0.5 - frameThick * 0.55;
        const ry = boxH * 0.5 - frameThick * 0.55;
        [[-rx, ry], [rx, ry], [-rx, -ry], [rx, -ry]].forEach(([ox, oy]) => {
          const ros = new THREE.Mesh(dadoRosetteGeo, matGold);
          ros.scale.set(1, 1, 0.45);
          ros.position.set(px + ox, cy + oy, 0.232);
          wg.add(ros);
        });
      }

      // 三阶古典踢脚线（底石座 + 红木基座 + 鎏金收口线）
      const plinthStone = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.14, 0.4)), matMarbleTrim);
      plinthStone.position.set(0, 0.07, 0.07);
      const baseBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.04, 0.18, 0.35)), matMahoganyDark);
      baseBoard.position.set(0, 0.22, 0.06);
      const baseBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.05, 0.04, 0.37)), matGold);
      baseBead.position.set(0, 0.32, 0.065);

      // 双阶凸出护墙板腰线帽檐（Chair Rail）
      const railLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.06, 0.09, 0.38)), matMahoganyDark);
      railLower.position.set(0, dadoH - 0.02, 0.07);
      const railCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.08, 0.44)), matMahogany);
      railCap.position.set(0, dadoH + 0.06, 0.1);
      const railGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.09, 0.036, 0.46)), matGold);
      railGold.position.set(0, dadoH + 0.11, 0.11);
      wg.add(plinthStone, baseBoard, baseBead, railLower, railCap, railGold);
    }

    // 顶部多阶雕花檐口 + 古典齿饰阵列（Dentil Cornice）
    if (yBottom + height >= HALL_H - 0.2) {
      const corniceCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.22, 0.56)), matMarbleTrim);
      corniceCrown.position.set(0, HALL_H - 0.11, 0.18);
      const corniceMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.16, 0.44)), matVaultStone);
      corniceMid.position.set(0, HALL_H - 0.3, 0.13);
      const goldTrimTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.09, 0.055, 0.58)), matGold);
      goldTrimTop.position.set(0, HALL_H - 0.22, 0.2);
      const goldTrimBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.08, 0.055, 0.46)), matGold);
      goldTrimBot.position.set(0, HALL_H - 0.4, 0.15);
      wg.add(corniceCrown, corniceMid, goldTrimTop, goldTrimBot);

      const dentilCount = Math.max(2, Math.floor(width / 0.36));
      for (let d = 0; d < dentilCount; d++) {
        const dx = -width * 0.5 + 0.18 + (d / Math.max(1, dentilCount - 1)) * Math.max(0.1, width - 0.36);
        const dent = new THREE.Mesh(dentilGeo, matMarbleTrim);
        dent.position.set(dx, HALL_H - 0.3, 0.36);
        wg.add(dent);
      }
    }

    wg.position.set(xCenter, 0, zPos);
    wg.rotation.y = rotY;
    group.add(wg);
  }

  // 中央「雪瓷玫瑰花园」半圆拱门统一几何基准（后墙拱肩、石拱门框与拱形玻璃严格同心，0 像素露角）
  const GARDEN_ARCH_SPRING_Y = 3.18;
  const GARDEN_ARCH_INNER_R = 1.18;
  const GARDEN_ARCH_OUTER_R = 1.43;
  const GARDEN_ARCH_WALL_CUT_R = 1.24; // 严格介于内径 1.18m 与外径 1.43m 之间，完全隐藏于石拱门框后方

  // 后墙左段与右段保持 14.35×8.4×0.24 规格供 far.js 探针无损开窗；正中段采用底部同心半圆拱洞实心墙严密封死左右三角形拱肩
  buildWallSegment(-8.425, 14.35, 0, HALL_H, BACK_Z, 0, false);
  buildWallSegment(8.425, 14.35, 0, HALL_H, BACK_Z, 0, false);
  {
    const wg = new THREE.Group();
    const hw = 1.27; // 左右各外搭 2cm 并退后 2mm 藏于主墙后方，杜绝接缝漏光与 Z-fighting
    const cutR = GARDEN_ARCH_WALL_CUT_R;
    const archHeaderShape = new THREE.Shape();
    archHeaderShape.moveTo(-hw, HALL_H);
    archHeaderShape.lineTo(-hw, GARDEN_ARCH_SPRING_Y);
    archHeaderShape.lineTo(-cutR, GARDEN_ARCH_SPRING_Y);
    archHeaderShape.absarc(0, GARDEN_ARCH_SPRING_Y, cutR, Math.PI, 0, true);
    archHeaderShape.lineTo(hw, GARDEN_ARCH_SPRING_Y);
    archHeaderShape.lineTo(hw, HALL_H);
    archHeaderShape.closePath();

    const archHeaderGeo = tracker.geo(new THREE.ExtrudeGeometry(archHeaderShape, {
      depth: 0.24,
      bevelEnabled: false,
      curveSegments: 32,
    }));
    archHeaderGeo.computeVertexNormals();
    const ahPos = archHeaderGeo.attributes.position;
    const ahUv = archHeaderGeo.attributes.uv;
    const ahNorm = archHeaderGeo.attributes.normal;
    for (let i = 0; i < ahPos.count; i++) {
      const px = ahPos.getX(i);
      const py = ahPos.getY(i);
      const pz = ahPos.getZ(i);
      if (ahNorm && Math.abs(ahNorm.getZ(i)) > 0.5) {
        ahUv.setXY(i, (px + 1.25) / 14.35, py / HALL_H);
      } else {
        ahUv.setXY(i, pz / 14.35, py / HALL_H);
      }
    }
    ahUv.needsUpdate = true;

    const archHeaderWall = new THREE.Mesh(archHeaderGeo, matDamaskBack);
    archHeaderWall.name = 'dining_garden_arch_spandrel_wall';
    archHeaderWall.position.set(0, 0, -0.122); // 前面位于 BACK_Z + 0.118 (-4.982)，严密衔接左右主墙
    archHeaderWall.receiveShadow = true;
    wg.add(archHeaderWall);

    // 顶部多阶雕花檐口 + 古典齿饰阵列（与左右主墙檐口严格齐平连续）
    const headerW = 2.5;
    const corniceCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(headerW + 0.08, 0.22, 0.56)), matMarbleTrim);
    corniceCrown.position.set(0, HALL_H - 0.11, 0.18);
    const corniceMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(headerW + 0.08, 0.16, 0.44)), matVaultStone);
    corniceMid.position.set(0, HALL_H - 0.3, 0.13);
    const goldTrimTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(headerW + 0.09, 0.055, 0.58)), matGold);
    goldTrimTop.position.set(0, HALL_H - 0.22, 0.2);
    const goldTrimBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(headerW + 0.08, 0.055, 0.46)), matGold);
    goldTrimBot.position.set(0, HALL_H - 0.4, 0.15);
    wg.add(corniceCrown, corniceMid, goldTrimTop, goldTrimBot);

    const dentilCount = Math.max(2, Math.floor(headerW / 0.36));
    for (let d = 0; d < dentilCount; d++) {
      const dx = -headerW * 0.5 + 0.18 + (d / Math.max(1, dentilCount - 1)) * Math.max(0.1, headerW - 0.36);
      const dent = new THREE.Mesh(dentilGeo, matMarbleTrim);
      dent.position.set(dx, HALL_H - 0.3, 0.36);
      wg.add(dent);
    }

    wg.position.set(0, 0, BACK_Z);
    group.add(wg);
  }

  // 西墙与东墙
  buildWallSegment(-HALL_W * 0.5, HALL_D, 0, HALL_H, (BACK_Z + FRONT_Z) * 0.5, Math.PI * 0.5, true);
  buildWallSegment(HALL_W * 0.5, HALL_D, 0, HALL_H, (BACK_Z + FRONT_Z) * 0.5, -Math.PI * 0.5, true);

  // 1.3 镀金藻井天花板 + Gloucester 风格立体哥特肋拱穹顶线脚
  const ceilBase = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(HALL_W + 0.4, HALL_D + 0.4)), matMahoganyDark);
  ceilBase.rotation.x = Math.PI * 0.5;
  ceilBase.position.set(0, HALL_H, (BACK_Z + FRONT_Z) * 0.5);
  group.add(ceilBase);

  // 纵横藻井大梁与鎏金镶槽
  const cofferCols = [-13.6, -9.9, -6.0, -1.9, 1.9, 5.1, 8.8, 13.6];
  cofferCols.forEach((bx) => {
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.44, 0.38, HALL_D)), matMahogany);
    beam.position.set(bx, HALL_H - 0.19, (BACK_Z + FRONT_Z) * 0.5);
    const beamGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.06, HALL_D)), matGold);
    beamGold.position.set(bx, HALL_H - 0.39, (BACK_Z + FRONT_Z) * 0.5);
    group.add(beam, beamGold);
  });
  [-4.4, -1.4, 1.6, 4.1].forEach((bz) => {
    const cross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(HALL_W, 0.34, 0.36)), matMahogany);
    cross.position.set(0, HALL_H - 0.17, bz);
    const crossGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(HALL_W, 0.06, 0.4)), matGold);
    crossGold.position.set(0, HALL_H - 0.35, bz);
    group.add(cross, crossGold);
  });

  // 藻井天花中心香槟象牙凹板 + 立体鎏金阶梯凹框线脚
  const ceilInsetMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('plaster', 2, 2, 0.42),
    color: 0xe6dac5,
    roughness: 0.62,
  }));
  const vaultBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.18, 1));
  const vaultBossRingGeo = tracker.geo(new THREE.TorusGeometry(0.22, 0.036, 8, 18));

  for (let i = 0; i < cofferCols.length - 1; i++) {
    const cx = (cofferCols[i] + cofferCols[i + 1]) * 0.5;
    const cw = Math.max(1.2, cofferCols[i + 1] - cofferCols[i] - 0.72);
    [-2.9, 0.1, 2.85].forEach((cz) => {
      const panel = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(cw, 2.35)), ceilInsetMat);
      panel.rotation.x = Math.PI * 0.5;
      panel.position.set(cx, HALL_H - 0.04, cz);
      group.add(panel);
    });
  }

  // 立体哥特交叉肋拱与拱心花结（自每根柱头生发横向肋拱 + X形斜交叉肋拱，营造大教堂宫殿穹顶韵律）
  const vaultZStart = BACK_Z + 0.32;
  const vaultZMid = -0.35;
  const vaultZFront = FRONT_Z - 0.25;
  const springY = HALL_H - 1.38;
  const apexY = HALL_H - 0.34;

  // 横向主石肋拱（每根后墙壁柱沿 Z 轴拱起跨越天花）
  cofferCols.forEach((px) => {
    const transCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, springY, vaultZStart),
      new THREE.Vector3(px, apexY - 0.34, vaultZStart + 1.45),
      new THREE.Vector3(px, apexY - 0.04, vaultZMid),
      new THREE.Vector3(px, apexY - 0.34, vaultZFront - 1.45),
      new THREE.Vector3(px, springY, vaultZFront),
    ]);
    const mainRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(transCurve, 22, 0.115, 8, false)), matVaultStone);
    group.add(mainRib);
    // 肋拱底缘双道纤细鎏金装饰线脚
    [-0.095, 0.095].forEach((ox) => {
      const goldCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(px + ox, springY - 0.02, vaultZStart),
        new THREE.Vector3(px + ox, apexY - 0.42, vaultZStart + 1.45),
        new THREE.Vector3(px + ox, apexY - 0.13, vaultZMid),
        new THREE.Vector3(px + ox, apexY - 0.42, vaultZFront - 1.45),
        new THREE.Vector3(px + ox, springY - 0.02, vaultZFront),
      ]);
      const gRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(goldCurve, 18, 0.028, 6, false)), matGold);
      group.add(gRib);
    });
  });

  // 跨间 X 形交叉对角肋拱 + 中心鎏金雕花拱心石花结（Bosses）+ 后墙连拱壁肋
  for (let i = 0; i < cofferCols.length - 1; i++) {
    const x0 = cofferCols[i];
    const x1 = cofferCols[i + 1];
    const xm = (x0 + x1) * 0.5;
    const span = x1 - x0;
    if (span < 2.2) continue;

    // 两条斜交对角石肋在跨间中央 (xm, apexY - 0.05, vaultZMid) 交汇
    [
      [new THREE.Vector3(x0, springY, vaultZStart), new THREE.Vector3(xm, apexY - 0.04, vaultZMid), new THREE.Vector3(x1, springY, vaultZFront)],
      [new THREE.Vector3(x1, springY, vaultZStart), new THREE.Vector3(xm, apexY - 0.04, vaultZMid), new THREE.Vector3(x0, springY, vaultZFront)],
    ].forEach((pts) => {
      const mid1 = pts[0].clone().lerp(pts[1], 0.5); mid1.y = apexY - 0.38;
      const mid2 = pts[1].clone().lerp(pts[2], 0.5); mid2.y = apexY - 0.38;
      const diagCurve = new THREE.CatmullRomCurve3([pts[0], mid1, pts[1], mid2, pts[2]]);
      const diagRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(diagCurve, 22, 0.072, 7, false)), matVaultStone);
      group.add(diagRib);
    });

    // 肋拱交汇处雕花鎏金拱心花结（Vault Boss）
    const bossRing = new THREE.Mesh(vaultBossRingGeo, matGold);
    bossRing.rotation.x = Math.PI * 0.5;
    bossRing.position.set(xm, apexY - 0.08, vaultZMid);
    const bossCore = new THREE.Mesh(vaultBossGeo, matGold);
    bossCore.scale.set(1, 0.55, 1);
    bossCore.position.set(xm, apexY - 0.14, vaultZMid);
    group.add(bossRing, bossCore);

    // 贴后墙顶部柱间优雅哥特尖拱壁肋（Wall Arcade Rib，位于高窗上方檐下）
    const wallArchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, springY + 0.06, vaultZStart + 0.05),
      new THREE.Vector3(x0 + span * 0.24, HALL_H - 0.68, vaultZStart + 0.1),
      new THREE.Vector3(xm, HALL_H - 0.44, vaultZStart + 0.12),
      new THREE.Vector3(x1 - span * 0.24, HALL_H - 0.68, vaultZStart + 0.1),
      new THREE.Vector3(x1, springY + 0.06, vaultZStart + 0.05),
    ]);
    const wallArchRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(wallArchCurve, 18, 0.075, 7, false)), matMarbleTrim);
    const wallArchGold = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(wallArchCurve, 16, 0.032, 6, false)), matGold);
    wallArchGold.position.z = 0.05;
    group.add(wallArchRib, wallArchGold);
  }

  // 后墙哥特簇柱 / 凹槽古典柱列阵 + Lathe 柱头柱础（避开三扇高窗、花园正门与银器酒柜）
  const shaftH = HALL_H - 1.98;
  const plinthGeo = tracker.geo(new THREE.BoxGeometry(0.84, 0.48, 0.76));
  const plinthCapGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.1, 0.68));
  // Lathe 阿提卡古典三环柱础（Torus - Scotia - Torus）
  const atticBaseGeo = makeSafeLathe([
    [0.37, 0.0],
    [0.37, 0.07],
    [0.33, 0.11],
    [0.36, 0.16],
    [0.29, 0.22],
    [0.32, 0.28],
    [0.265, 0.34],
  ], 18);
  // 中央凹槽古典主柱（16 棱细密柱身）+ 4 根环抱哥特细附柱（Clustered Colonnettes）
  const flutedMainGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 0.255, shaftH, 16));
  const colonnetteGeo = tracker.geo(new THREE.CylinderGeometry(0.062, 0.068, shaftH, 10));
  const shaftBandGeo = tracker.geo(new THREE.TorusGeometry(0.275, 0.032, 8, 20));
  // 精雕高分段古典科林斯钟状柱头（带颈箍、弧钟、棘盘线脚，彻底去除尖刺五棱圆锥叶！）
  const capitalBellGeo = makeSafeLathe([
    [0.222, 0.0],
    [0.258, 0.045],
    [0.232, 0.095],
    [0.246, 0.165],
    [0.286, 0.275],
    [0.342, 0.395],
    [0.392, 0.485],
    [0.415, 0.535],
    [0.365, 0.568],
  ], 24);
  const abacusGeo = tracker.geo(new THREE.BoxGeometry(0.86, 0.16, 0.78));
  const abacusSubGeo = tracker.geo(new THREE.BoxGeometry(0.76, 0.1, 0.68));
  const capRingGeo = tracker.geo(new THREE.TorusGeometry(0.248, 0.032, 10, 22));
  const capUpperRingGeo = tracker.geo(new THREE.TorusGeometry(0.355, 0.024, 10, 24));
  const voluteScrollGeo = tracker.geo(new THREE.TorusGeometry(0.068, 0.022, 8, 16));

  function addPilaster(x, z) {
    const pg = new THREE.Group();
    const plinth = new THREE.Mesh(plinthGeo, matVaultStone);
    plinth.position.y = 0.24;
    const plinthCap = new THREE.Mesh(plinthCapGeo, matMarbleTrim);
    plinthCap.position.y = 0.53;
    const atticBase = new THREE.Mesh(atticBaseGeo, matMarbleTrim);
    atticBase.position.y = 0.58;

    const shaftStartY = 0.92;
    const mainShaft = new THREE.Mesh(flutedMainGeo, matMarbleTrim);
    mainShaft.position.y = shaftStartY + shaftH * 0.5;
    mainShaft.castShadow = true;
    mainShaft.receiveShadow = true;
    pg.add(plinth, plinthCap, atticBase, mainShaft);

    // 4 根哥特簇柱环抱细附柱 + 柱间金饰凹槽竖筋
    const colAngles = [Math.PI * 0.18, Math.PI * 0.5, Math.PI * 0.82, -Math.PI * 0.18, -Math.PI * 0.82];
    colAngles.forEach((ang, idx) => {
      const rOff = idx === 1 ? 0.235 : 0.225;
      const col = new THREE.Mesh(colonnetteGeo, idx === 1 ? matMarbleTrim : matVaultStone);
      col.position.set(Math.cos(ang) * rOff, shaftStartY + shaftH * 0.5, Math.sin(ang) * rOff);
      pg.add(col);
    });

    // 中腰与上下三道鎏金束柱箍环（Gothic Shaft Rings）
    [shaftStartY + 0.08, shaftStartY + shaftH * 0.42, shaftStartY + shaftH - 0.06].forEach((ry) => {
      const band = new THREE.Mesh(shaftBandGeo, matGold);
      band.rotation.x = Math.PI * 0.5;
      band.position.y = ry;
      pg.add(band);
    });

    // 光滑古典钟状柱头 + 双道鎏金颈环/棘盘环 + 四角古典涡卷（Volutes）
    const capY = shaftStartY + shaftH;
    const capBell = new THREE.Mesh(capitalBellGeo, matMarbleTrim);
    capBell.position.y = capY;
    const capRing = new THREE.Mesh(capRingGeo, matGold);
    capRing.rotation.x = Math.PI * 0.5;
    capRing.position.y = capY + 0.045;
    const capUpperRing = new THREE.Mesh(capUpperRingGeo, matGold);
    capUpperRing.rotation.x = Math.PI * 0.5;
    capUpperRing.position.y = capY + 0.43;
    pg.add(capBell, capRing, capUpperRing);

    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const vol = new THREE.Mesh(voluteScrollGeo, matGold);
      vol.position.set(Math.cos(a) * 0.34, capY + 0.48, Math.sin(a) * 0.34);
      vol.rotation.y = -a + Math.PI * 0.5;
      pg.add(vol);
    }

    const abSub = new THREE.Mesh(abacusSubGeo, matVaultStone);
    abSub.position.y = capY + 0.59;
    const abTop = new THREE.Mesh(abacusGeo, matMarbleTrim);
    abTop.position.y = capY + 0.72;
    const abGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.045, 0.8)), matGold);
    abGold.position.y = capY + 0.65;
    pg.add(abSub, abTop, abGold);

    if (typeof H?.createContactShadowDecal === 'function') {
      const sh = H.createContactShadowDecal(tracker, 1.35, 1.15, 0.32);
      sh.position.set(0, 0.009, 0.08);
      pg.add(sh);
    }

    pg.position.set(x, 0, z);
    group.add(pg);
  }
  cofferCols.forEach((px) => addPilaster(px, BACK_Z + 0.32));

  // 1.4 门外玫瑰庭院远景透视盒（含实时昼夜渐变自定义 GLSL 着色器天幕！）
  const gardenDiorama = new THREE.Group();
  const skyBoxMat = tracker.mat(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTopCol: { value: new THREE.Color(0x28325f) },
      uHorCol: { value: new THREE.Color(0xffb574) },
      uFlash: { value: 0 },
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
      uniform vec3 uTopCol;
      uniform vec3 uHorCol;
      uniform float uFlash;
      varying vec2 vUv;
      void main() {
        vec3 col = mix(uHorCol, uTopCol, smoothstep(0.08, 0.92, vUv.y));
        float cloud = 0.5 + 0.5 * sin(vUv.x * 11.0 + uTime * 0.25) * cos(vUv.y * 7.0 - uTime * 0.14);
        col = mix(col, col + vec3(0.14, 0.11, 0.1), cloud * 0.25 * smoothstep(0.2, 0.8, vUv.y));
        col += vec3(0.8, 0.88, 1.0) * uFlash * 0.75;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }));
  const gardenSkyPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(8.4, 6.2)), skyBoxMat);
  gardenSkyPlane.position.set(0, 2.9, BACK_Z - 3.6);
  gardenDiorama.add(gardenSkyPlane);

  // 庭院远景地面、白石栏杆、玫瑰花拱与暖灯剪影
  const extGround = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(8.4, 3.8)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2a4534, roughness: 0.9 }))
  );
  extGround.rotation.x = -Math.PI * 0.5;
  extGround.position.set(0, 0.01, BACK_Z - 1.9);
  gardenDiorama.add(extGround);

  const extRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.14, 0.24)), matMarbleTrim);
  extRail.position.set(0, 0.96, BACK_Z - 2.32);
  const extPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.16, 0.26)), matMarbleTrim);
  extPlinth.position.set(0, 0.10, BACK_Z - 2.32);
  gardenDiorama.add(extRail, extPlinth);
  const extBalusterGeo = makeSafeLathe([
    [0.002, 0.0],
    [0.062, 0.0],
    [0.044, 0.14],
    [0.068, 0.36],
    [0.042, 0.64],
    [0.058, 0.78],
    [0.002, 0.80],
  ], 10);
  for (let i = -4; i <= 4; i++) {
    const bal = new THREE.Mesh(extBalusterGeo, matMarbleTrim);
    bal.position.set(i * 0.62, 0.14, BACK_Z - 2.32);
    gardenDiorama.add(bal);
  }
  const extLantern = H.createStoneLantern(tracker, { height: 1.5, color: 0xffd27d, withLight: false });
  extLantern.group.position.set(1.75, 0, BACK_Z - 2.5);
  let extLanternCoreMat = null;
  let extLanternHaloMat = null;
  extLantern.group.traverse((obj) => {
    if (obj && obj.isMesh && obj.material && obj.material.isMeshStandardMaterial && obj.material.emissiveIntensity > 1.0) {
      extLanternCoreMat = obj.material;
      extLanternCoreMat.emissiveIntensity = 0.92;
    } else if (obj && obj.isSprite && obj.material) {
      extLanternHaloMat = obj.material;
      extLanternHaloMat.opacity = 0.20;
    }
  });
  gardenDiorama.add(extLantern.group);
  group.add(gardenDiorama);

  // =========================================================================
  // 1.5 4 个权威出口独立雕花 3D 门扉（无门牌极简贵族建筑立面）
  // =========================================================================
  const doorGlowMats = [];

  function buildOrnateDoor({
    x, z, rotY, width, height, leafColor, trimMat, glowColor,
    style = 'arch',
  }) {
    const dg = new THREE.Group();
    const leafMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: leafColor,
      roughness: 0.36,
      metalness: 0.14,
    }));

    if (style === 'garden') {
      // 统一精雕雪瓷标准半圆单拱法式玫瑰花园玻璃双开门（门框、玻璃与墙体拱肩严格同心，0 露角、0 双框！）
      const innerHalfW = width * 0.5; // 1.18m (= GARDEN_ARCH_INNER_R)
      const archFW = GARDEN_ARCH_OUTER_R - GARDEN_ARCH_INNER_R; // 0.25m
      const outerHalfW = innerHalfW + archFW; // 1.43m
      const springY = GARDEN_ARCH_SPRING_Y; // 3.18m
      const innerApexY = springY + innerHalfW; // 4.36m
      const outerApexY = springY + outerHalfW; // 4.61m

      const portalShape = new THREE.Shape();
      portalShape.moveTo(-outerHalfW, 0);
      portalShape.lineTo(-outerHalfW, springY);
      portalShape.absarc(0, springY, outerHalfW, Math.PI, 0, true);
      portalShape.lineTo(outerHalfW, 0);
      portalShape.lineTo(innerHalfW, 0);
      portalShape.lineTo(innerHalfW, springY);
      portalShape.absarc(0, springY, innerHalfW, 0, Math.PI, false);
      portalShape.lineTo(-innerHalfW, 0);
      portalShape.closePath();

      const archPortalGeo = tracker.geo(new THREE.ExtrudeGeometry(portalShape, {
        depth: 0.30,
        bevelEnabled: true,
        bevelThickness: 0.036,
        bevelSize: 0.032,
        bevelSegments: 3,
        curveSegments: 32,
      }));
      const archPortalMesh = new THREE.Mesh(archPortalGeo, matMarbleTrim);
      archPortalMesh.name = 'dining_garden_arch_frame';
      archPortalMesh.position.z = -0.02;
      archPortalMesh.castShadow = true;
      archPortalMesh.receiveShadow = true;
      dg.add(archPortalMesh);

      // 拱门两侧柱础、起拱鎏金冠带与拱顶雕花拱心石
      const jambBaseGeo = tracker.geo(new THREE.BoxGeometry(0.36, 0.34, 0.42));
      const impostGeo = tracker.geo(new THREE.BoxGeometry(0.38, 0.12, 0.42));
      const impostGoldGeo = tracker.geo(new THREE.BoxGeometry(0.40, 0.036, 0.44));
      for (const side of [-1, 1]) {
        const cx = side * (innerHalfW + archFW * 0.5);
        const jb = new THREE.Mesh(jambBaseGeo, matVaultStone);
        jb.position.set(cx, 0.17, 0.13);
        const imp = new THREE.Mesh(impostGeo, matMarbleTrim);
        imp.position.set(cx, springY, 0.13);
        const impG = new THREE.Mesh(impostGoldGeo, matGold);
        impG.position.set(cx, springY - 0.07, 0.14);
        dg.add(jb, imp, impG);
      }
      const keystone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.09, 0.34, 6)), matMarbleTrim);
      keystone.position.set(0, (outerApexY + innerApexY) * 0.5 + 0.02, 0.18);
      keystone.scale.set(1.0, 1.0, 0.65);
      const keyGold = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.065, 0)), matGold);
      keyGold.scale.set(0.85, 1.25, 0.45);
      keyGold.position.set(0, (outerApexY + innerApexY) * 0.5 + 0.02, 0.31);
      dg.add(keystone, keyGold);

      // 拱内严格半圆拱形清透法式玻璃双开门扇与细腻古铜法式窗棂（外径严守内径 1.16m < 1.18m，绝不方正穿出！）
      const frameMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x2a3342,
        roughness: 0.34,
        metalness: 0.72,
      }));
      const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
        color: 0xf4faff,
        emissive: new THREE.Color(0xdbeafe),
        emissiveIntensity: 0.04,
        roughness: 0.06,
        metalness: 0.05,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      }));
      doorGlowMats.push({ mat: glassMat, base: 0.04 });

      // 上方整幅标准半圆拱 ShapeGeometry 清透玻璃面（下矩形 + 上半圆弧，UV 严格归一化 [0,1]）
      const glassR = innerHalfW - 0.02; // 1.16m
      const glassBotY = 0.62;
      const glassTopY = springY + glassR;
      const glassShape = new THREE.Shape();
      glassShape.moveTo(-glassR, glassBotY);
      glassShape.lineTo(glassR, glassBotY);
      glassShape.lineTo(glassR, springY);
      glassShape.absarc(0, springY, glassR, 0, Math.PI, false);
      glassShape.lineTo(-glassR, glassBotY);
      glassShape.closePath();
      const glassGeo = tracker.geo(new THREE.ShapeGeometry(glassShape, 32));
      const gPos = glassGeo.attributes.position;
      const gUv = glassGeo.attributes.uv;
      const gW = glassR * 2;
      const gH = glassTopY - glassBotY;
      for (let i = 0; i < gPos.count; i++) {
        gUv.setXY(i, (gPos.getX(i) + glassR) / gW, (gPos.getY(i) - glassBotY) / gH);
      }
      gUv.needsUpdate = true;
      const glassPane = new THREE.Mesh(glassGeo, glassMat);
      glassPane.name = 'dining_garden_arch_glass';
      glassPane.position.z = 0.08;
      dg.add(glassPane);

      // 底部精致雕花挡踢板 + 中缝纤细双立挺 + 3 道纤细法式横棂 + 优雅黄铜门执手
      const transomBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(innerHalfW * 2 - 0.02, 0.055, 0.09)), frameMat);
      transomBar.position.set(0, springY, 0.09);
      const transomGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(innerHalfW * 2 - 0.02, 0.018, 0.105)), matGold);
      transomGold.position.set(0, springY, 0.095);
      dg.add(transomBar, transomGold);

      // 拱形扇窗内侧贴合标准半圆弧线的细鎏金/铁艺放射窗格
      const fanCenterY = springY;
      const fanAngles = [-0.62, 0.0, 0.62];
      const rayLen = innerHalfW - 0.04;
      for (let fi = 0; fi < fanAngles.length; fi++) {
        const ang = fanAngles[fi];
        const ray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, rayLen, 8)), frameMat);
        ray.position.set(Math.sin(ang) * rayLen * 0.5, fanCenterY + Math.cos(ang) * rayLen * 0.5, 0.09);
        ray.rotation.z = -ang;
        dg.add(ray);
      }
      const fanInnerArcPts = [];
      for (let k = 0; k <= 20; k++) {
        const t = k / 20;
        const a = Math.PI * (1 - t);
        fanInnerArcPts.push(new THREE.Vector3(Math.cos(a) * 0.58, fanCenterY + Math.sin(a) * 0.58, 0.09));
      }
      dg.add(new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fanInnerArcPts), 20, 0.014, 6, false)),
        matGold
      ));

      [-1, 1].forEach((side) => {
        const panelW = innerHalfW - 0.04;
        const kick = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(panelW, 0.62, 0.10)), frameMat);
        kick.position.set(side * (innerHalfW * 0.5), 0.31, 0.09);
        const kickGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(panelW - 0.16, 0.38, 0.02)), matGold);
        kickGold.position.set(side * (innerHalfW * 0.5), 0.31, 0.145);
        const kickInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(panelW - 0.22, 0.32, 0.024)), frameMat);
        kickInset.position.set(side * (innerHalfW * 0.5), 0.31, 0.15);
        const centerStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, springY, 0.095)), frameMat);
        centerStile.position.set(side * 0.036, springY * 0.5, 0.09);
        const midMullion = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, springY - 0.62, 0.06)), frameMat);
        midMullion.position.set(side * (innerHalfW * 0.52), 0.62 + (springY - 0.62) * 0.5, 0.09);
        dg.add(kick, kickGold, kickInset, centerStile, midMullion);

        [1.32, 2.02, 2.66].forEach((hy) => {
          const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(panelW, 0.03, 0.065)), frameMat);
          bar.position.set(side * (innerHalfW * 0.5), hy, 0.09);
          dg.add(bar);
        });

        // 精雕黄铜弧形门执手（含椭圆玫瑰底板）
        const escutcheon = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 12)), matGold);
        escutcheon.rotation.x = Math.PI * 0.5;
        escutcheon.scale.set(0.75, 1.0, 1.5);
        escutcheon.position.set(side * 0.11, 1.24, 0.145);
        const leverCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.11, 1.24, 0.15),
          new THREE.Vector3(side * 0.11, 1.24, 0.215),
          new THREE.Vector3(side * 0.21, 1.23, 0.21),
        ]);
        const lever = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(leverCurve, 10, 0.011, 8, false)), matGold);
        dg.add(escutcheon, lever);
      });
    } else {
      // 两侧立柱与过梁（供东西三扇木门使用）
      const jambGeo = tracker.geo(new THREE.BoxGeometry(0.28, height + 0.2, 0.38));
      const jL = new THREE.Mesh(jambGeo, trimMat);
      jL.position.set(-width * 0.5 - 0.12, (height + 0.2) * 0.5, 0.08);
      const jR = jL.clone();
      jR.position.x = width * 0.5 + 0.12;
      const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.72, 0.34, 0.48)), trimMat);
      lintel.position.set(0, height + 0.22, 0.12);
      dg.add(jL, jR, lintel);

      // 实木双开门扇 + 鎏金雕花嵌框 + 门缝暖透光条
      const glowMat = tracker.mat(new THREE.MeshBasicMaterial({
        color: glowColor,
        transparent: true,
        opacity: 0.52,
      }));
      doorGlowMats.push({ mat: glowMat, base: 0.52, isBasic: true });
      const seamGlow = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.08, height - 0.16)), glowMat);
      seamGlow.position.set(0, height * 0.5, 0.09);
      dg.add(seamGlow);

      [-1, 1].forEach((side) => {
        const lw = width * 0.47;
        const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lw, height, 0.14)), leafMat);
        leaf.position.set(side * (width * 0.25), height * 0.5, 0.04);
        const trimBox = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lw * 0.72, height * 0.36, 0.05)), matGold);
        trimBox.position.set(side * (width * 0.25), height * 0.68, 0.11);
        const inset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lw * 0.62, height * 0.3, 0.06)), leafMat);
        inset.position.set(side * (width * 0.25), height * 0.68, 0.12);
        const handle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.07, 0.02, 8, 12)), matGold);
        handle.position.set(side * 0.16, 1.38, 0.16);
        dg.add(leaf, trimBox, inset, handle);

        if (style === 'kitchen') {
          const portholeRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.045, 8, 18)), matBrass);
          portholeRim.position.set(side * (width * 0.25), 2.18, 0.13);
          const portholeGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
            color: 0xffdfa8,
            emissive: new THREE.Color(0xe69538),
            emissiveIntensity: 0.52,
            roughness: 0.24,
            metalness: 0.08,
          }));
          doorGlowMats.push({ mat: portholeGlassMat, base: 0.52 });
          const portholeGlass = new THREE.Mesh(
            tracker.geo(new THREE.CircleGeometry(0.22, 16)),
            portholeGlassMat
          );
          portholeGlass.position.set(side * (width * 0.25), 2.18, 0.12);
          const kickPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lw - 0.06, 0.52, 0.04)), matBrass);
          kickPlate.position.set(side * (width * 0.25), 0.3, 0.12);
          dg.add(portholeRim, portholeGlass, kickPlate);
        }
      });

      if (style === 'arch') {
        const fanlightMat = tracker.mat(new THREE.MeshStandardMaterial({
          color: 0xfff2d6,
          emissive: new THREE.Color(0xf4c97a),
          emissiveIntensity: 0.48,
          roughness: 0.22,
          metalness: 0.06,
          transparent: true,
          opacity: 0.84,
        }));
        doorGlowMats.push({ mat: fanlightMat, base: 0.48 });
        const fanlight = new THREE.Mesh(
          tracker.geo(new THREE.CircleGeometry(width * 0.5, 20, 0, Math.PI)),
          fanlightMat
        );
        fanlight.position.set(0, height + 0.15, 0.08);
        const archRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(width * 0.52, 0.14, 10, 22, Math.PI)), matGold);
        archRim.position.set(0, height + 0.15, 0.14);
        dg.add(fanlight, archRim);
      } else if (style === 'pediment') {
        const ped = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(width * 0.72, 0.72, 3)), matGold);
        ped.rotation.y = Math.PI * 0.5;
        ped.scale.set(0.24, 1, 1.35);
        ped.position.set(0, height + 0.7, 0.18);
        dg.add(ped);
      }
    }

    dg.position.set(x, 0, z);
    dg.rotation.y = rotY;
    group.add(dg);
  }

  // 建造全部 4 扇独立门扉
  buildOrnateDoor({
    x: -HALL_W * 0.5 + 0.15, z: 1.1, rotY: Math.PI * 0.5,
    width: 1.9, height: 3.45, leafColor: 0x6b2b20, trimMat: matGold, glowColor: 0xfde68a,
    style: 'arch',
  });
  buildOrnateDoor({
    x: -HALL_W * 0.5 + 0.15, z: -1.4, rotY: Math.PI * 0.5,
    width: 1.9, height: 3.55, leafColor: 0x5c1a24, trimMat: matMarbleTrim, glowColor: 0x93c5fd,
    style: 'pediment',
  });
  buildOrnateDoor({
    x: 0.0, z: BACK_Z + 0.08, rotY: 0,
    width: 2.36, height: 4.30, leafColor: 0x224034, trimMat: matMarbleTrim, glowColor: 0xdbeafe,
    style: 'garden',
  });
  buildOrnateDoor({
    x: HALL_W * 0.5 - 0.15, z: 0.3, rotY: -Math.PI * 0.5,
    width: 2.15, height: 3.5, leafColor: 0x6e351c, trimMat: matBrass, glowColor: 0xfb923c,
    style: 'kitchen',
  });

  // =========================================================================
  // 阶段 2（再精细化）：华贵长宴餐桌、12把餐椅、12支银烛台、秘药小瓶、吊灯、酒柜、壁龛与彩窗
  // =========================================================================

  // 2.1 三扇维斯特利亚贵族府邸极简铅条冰晶高窗（避开正中 x=0 花园门）+ 丝绒垂褶窗帘 + 地面微光焦散
  const windowDefs = [
    { x: -8.0, theme: 'manor_minimal', angleZ: 0.24, shaftCol: 0xebf5ff },
    { x: -3.7, theme: 'manor_minimal', angleZ: 0.16, shaftCol: 0xfff3de },
    { x: 6.9, theme: 'manor_minimal', angleZ: -0.2, shaftCol: 0xe8f3ff },
  ];
  const manorGlassTex = (typeof worldTex?.artTexture === 'function'
    ? worldTex.artTexture('stained_lancet_manor_minimal')
    : null) || (typeof worldTex?.stainedGlass === 'function'
    ? worldTex.stainedGlass('manor_minimal')
    : null);
  const gothicWindows = [];
  const windowLightPools = [];

  windowDefs.forEach((wd) => {
    // 禁用 createGothicWindow 原生大半径过曝白光柱，改配前移纤细柔纱斜阳光束，统一绑定极简府邸铅条冰晶玻璃贴图
    const win = H.createGothicWindow(tracker, {
      width: 2.25,
      height: 5.35,
      theme: 'manor_minimal',
      shaft: false,
      shaftAngleX: 0.46,
      shaftAngleZ: wd.angleZ,
      frameColor: 0xe6e0d4,
    });
    if (manorGlassTex && win.glassMat) {
      win.glassMat.map = manorGlassTex;
      if (manorGlassTex.userData?.emissiveMap) win.glassMat.emissiveMap = manorGlassTex.userData.emissiveMap;
      if (manorGlassTex.userData?.normalMap) {
        win.glassMat.normalMap = manorGlassTex.userData.normalMap;
        win.glassMat.normalScale = new THREE.Vector2(0.55, 0.55);
      }
      if (manorGlassTex.userData?.roughnessMap) win.glassMat.roughnessMap = manorGlassTex.userData.roughnessMap;
      win.glassMat.emissive = new THREE.Color(0xe6f2ff);
      win.glassMat.roughness = 0.20;
      win.glassMat.metalness = 0.06;
      win.glassMat.needsUpdate = true;
    }
    win.group.traverse((child) => {
      if (child && child.isMesh && child.material === win.glassMat) {
        child.name = 'dining_gothic_window_pane';
      }
    });
    win.group.position.set(wd.x, 4.45, BACK_Z + 0.18);
    const sheerShaft = H.createVolumetricShaft(tracker, {
      topR: 0.56,
      botR: 1.28,
      height: 6.1,
      color: wd.shaftCol,
      opacity: 0.065,
      readabilityBoost: 0.62,
      streakIntensity: 0.80,
      tintWeight: 0.18,
    });
    sheerShaft.mesh.position.set(Math.sin(wd.angleZ) * 1.45, -1.65, 2.25);
    sheerShaft.mesh.rotation.set(0.52, 0, wd.angleZ);
    win.group.add(sheerShaft.mesh);
    win.shaft = sheerShaft;
    group.add(win.group);
    gothicWindows.push({ handle: win, theme: wd.theme, shaftCol: wd.shaftCol });

    // 窗帘鎏金挂杆（前移至 BACK_Z + 0.66，宽 2.60 净避两侧壁柱，含贴墙回转挂架）
    const rodZ = BACK_Z + 0.66;
    const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 2.60, 10)), matGold);
    rod.rotation.z = Math.PI * 0.5;
    rod.position.set(wd.x, 7.55, rodZ);
    group.add(rod);
    [-1.32, 1.32].forEach((fx) => {
      const finial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.072, 10, 10)), matGold);
      finial.position.set(wd.x + fx, 7.55, rodZ);
      const bracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.06, 0.54)), matGold);
      bracket.position.set(wd.x + fx * 0.94, 7.55, BACK_Z + 0.39);
      group.add(finial, bracket);
    });

    // 基础占位帘（供 near.js 可逆探测替换；单跑 dining.js 时亦避墙避柱不穿模）
    [-1, 1].forEach((side) => {
      const drapeUpper = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.22, 0.15, 3.8, 10)),
        matVelvetCrimson
      );
      drapeUpper.position.set(wd.x + side * 1.06, 5.65, rodZ);
      drapeUpper.scale.set(1.1, 1, 0.55);
      const drapeLower = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.15, 0.28, 3.4, 10)),
        matVelvetDeep
      );
      drapeLower.position.set(wd.x + side * 1.06, 2.15, rodZ);
      drapeLower.scale.set(1.08, 1, 0.58);
      const tieback = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.2, 0.038, 8, 14)), matGold);
      tieback.rotation.x = Math.PI * 0.5;
      tieback.position.set(wd.x + side * 1.06, 3.78, rodZ);
      group.add(drapeUpper, drapeLower, tieback);
    });

    // 地面高窗激亮辅助晕斑（闲置完全隐藏零油污光斑，仅 [E] 观赏高窗或闪电时柔现清透日光微辉）
    const poolCol = wd.shaftCol;
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: worldTex.glowDisc(),
      color: poolCol,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.6, 3.4)), poolMat);
    pool.rotation.x = -Math.PI * 0.5;
    pool.position.set(wd.x + wd.angleZ * 3.0, 0.020, -1.6);
    pool.visible = false;
    group.add(pool);
    windowLightPools.push({ mesh: pool, mat: poolMat, baseCol: poolCol });
  });

  // 2.1b 贵族宴会厅地面日光菱格焦散光斑（manor_minimal 极简冰晶铅棱，世界高度精确置于 y = 0.019m，稳居地毯 0.010m 与桌影 0.016-0.018m 之上且严格低于主角靴影 0.030m）
  const manorCaustics = [];
  if (typeof H.createStainedGlassCaustics === 'function') {
    const westCaustic = H.createStainedGlassCaustics(tracker, {
      palette: 'manor_minimal',
      width: 7.4,
      length: 4.6,
      skewX: 0.20,
      opacity: 0.25,
      windowCount: 2,
      hasRoseCenter: false,
      elevation: 0.019,
    });
    westCaustic.position.set(-5.4, 0, 0.15);
    group.add(westCaustic);
    manorCaustics.push(westCaustic);

    const eastCaustic = H.createStainedGlassCaustics(tracker, {
      palette: 'manor_minimal',
      width: 3.6,
      length: 4.6,
      skewX: -0.18,
      opacity: 0.25,
      windowCount: 1,
      hasRoseCenter: false,
      elevation: 0.019,
    });
    eastCaustic.position.set(6.3, 0, 0.15);
    group.add(eastCaustic);
    manorCaustics.push(eastCaustic);
  }

  // 后墙右中段 (x = 3.5) 挂放维斯特利亚家族官方 GPT 纹章挂毯（宽收至 1.52m / 挂杆 ~1.82m，彻底退让两侧壁柱 x=1.9 与 5.1！）
  let backHallTapestry = null;
  if (typeof H.createHeraldicBannerMesh === 'function') {
    backHallTapestry = H.createHeraldicBannerMesh(tracker, {
      textureKey: 'banner_vesteria_hallway',
      width: 1.52,
      height: 2.58,
      hemStyle: 'straight',
      pleats: 3,
      foldDepth: 0.045,
      withRod: true,
      withFringe: true,
      withBrackets: true,
      goldColor: 0xe8c776,
      anchor: 'center',
    });
    backHallTapestry.position.set(3.5, 4.45, BACK_Z + 0.28);
    group.add(backHallTapestry);
  } else {
    const tapestryTex = typeof worldTex?.heraldryTexture === 'function'
      ? worldTex.heraldryTexture('banner_vesteria_hallway')
      : worldTex?.artTexture?.('banner_vesteria_hallway');
    const tapestryMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tapestryTex,
      ...safePbr('tapestry', 1, 1, 0.42),
      color: 0xffffff,
      roughness: 0.80,
      metalness: 0.06,
      side: THREE.DoubleSide,
    }));
    const tapestry = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.52, 2.58)), tapestryMat);
    tapestry.position.set(3.5, 4.45, BACK_Z + 0.24);
    group.add(tapestry);
  }

  // 2.2 两盏大型华丽水晶枝形吊灯 + 多层水晶棱镜垂饰（微降至 y = 6.02，令双灯完整对称纳入主镜头构图，且光晕收缩 <= 1/3 防过曝！）
  const chandeliers = [];
  const crystalRings = [];
  const chandCanopyGeo = tracker.geo(new THREE.CylinderGeometry(0.45, 0.62, 0.18, 16));
  const chandSubRingGeos = [1.52, 1.02, 0.54].map((rad) => tracker.geo(new THREE.TorusGeometry(rad, 0.024, 6, 24)));
  const chandSpokeGeos = [1.52, 1.02, 0.54].map((rad) => {
    const g = new THREE.CylinderGeometry(0.0085, 0.0085, rad, 6);
    g.rotateZ(Math.PI * 0.5);
    g.translate(rad * 0.5, 0, 0);
    return tracker.geo(g);
  });
  const chandStemGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.56, 8));
  const chandHubGeo = tracker.geo(new THREE.SphereGeometry(0.048, 10, 8));
  const chandDropGeos = [0.085, 0.075, 0.065].map((sz) => tracker.geo(new THREE.OctahedronGeometry(sz, 0)));
  const chandPinGeo = tracker.geo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.10, 5));
  const chandPinRingGeo = tracker.geo(new THREE.TorusGeometry(0.013, 0.0038, 5, 8));

  [-4.2, 4.2].forEach((cx, idx) => {
    const ch = H.createChandelier(tracker, { radius: 1.55, candles: 10, withLight: true });
    ch.group.position.set(cx, 6.02, -1.25);
    // 柔化吊灯内部烛火与点光源，防止顶区高光过曝烧白
    ch.group.traverse((obj) => {
      if (obj && obj.isMesh && obj.material && obj.material.toneMapped === false) {
        obj.material.toneMapped = true;
        if (obj.material.color) obj.material.color.setHex(0xffe4a8);
      } else if (obj && obj.isPointLight) {
        obj.intensity *= 0.78;
      }
    });

    // 吊灯天花鎏金花盘（精确贴合 y = 8.40 天花：6.02 + 2.34 = 8.36）
    const canopy = new THREE.Mesh(chandCanopyGeo, matGold);
    canopy.position.y = 2.34;
    ch.group.add(canopy);

    // 额外叠加三层多面切割水晶棱镜垂饰环：补齐中心立轴、每层 6 根放射细铜辐条与 38 枚挂针（删除与 createChandelier 重复悬空的 centerDrop）
    const ringGroup = new THREE.Group();
    const centerStem = new THREE.Mesh(chandStemGeo, matGold);
    centerStem.position.y = -0.34;
    ringGroup.add(centerStem);

    [1.52, 1.02, 0.54].forEach((rad, ri) => {
      const count = ri === 0 ? 18 : ri === 1 ? 12 : 8;
      const yOff = -0.22 - ri * 0.24;
      const ringY = yOff + 0.12;
      const dropY = yOff - 0.05;

      const hub = new THREE.Mesh(chandHubGeo, matGold);
      hub.position.y = ringY;
      const subRing = new THREE.Mesh(chandSubRingGeos[ri], matGold);
      subRing.rotation.x = Math.PI * 0.5;
      subRing.position.y = ringY;
      ringGroup.add(hub, subRing);

      // 6 根水平放射细铜辐条严密锁紧主轴轮毂与外圈
      for (let s = 0; s < 6; s++) {
        const sa = (s / 6) * Math.PI * 2 + ri * (Math.PI / 6);
        const spoke = new THREE.Mesh(chandSpokeGeos[ri], matGold);
        spoke.position.y = ringY;
        spoke.rotation.y = sa;
        ringGroup.add(spoke);
      }

      // 每枚多面切割水晶经黄铜挂环与细吊针牢靠垂挂于金属环下缘（零悬空）
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const dx = Math.cos(a) * rad;
        const dz = Math.sin(a) * rad;
        const eyelet = new THREE.Mesh(chandPinRingGeo, matGold);
        eyelet.position.set(dx, ringY - 0.022, dz);
        eyelet.rotation.y = a;
        const pin = new THREE.Mesh(chandPinGeo, matGold);
        pin.position.set(dx, ringY - 0.068, dz);
        const drop = new THREE.Mesh(chandDropGeos[ri], matCrystal);
        drop.scale.set(0.75, 1.65, 0.75);
        drop.position.set(dx, dropY, dz);
        ringGroup.add(eyelet, pin, drop);
      }
    });

    const haloSp = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd788,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    haloSp.scale.set(1.55, 1.55, 1);
    haloSp.position.y = -0.18;
    ch.group.add(ringGroup, haloSp);
    group.add(ch.group);
    chandeliers.push({ handle: ch, halo: haloSp.material, idx });
    crystalRings.push(ringGroup);
  });

  // 2.3 华贵长宴红木餐桌（x: -6.2 ~ +6.8, 中心 x = +0.3, z = -1.10, 深度 1.44m，占 z ∈ [-1.82, -0.38]）
  // 前移至 TABLE_CZ = -1.10 宽敞让出中央玫瑰花园玻璃门后廊动线，对照 1.65m 主角校准标准宴会桌高 TABLE_H = 0.78m！
  const TABLE_CX = 0.3;
  const TABLE_CZ = -1.10;
  const TABLE_W = 13.0;
  const TABLE_D = 1.44;
  const TABLE_H = 0.78;
  const CLOTH_TOP_Y = TABLE_H + 0.018;   // 0.798m 丝缎桌布顶面
  const CROSS_TOP_Y = TABLE_H + 0.025;   // 0.805m 横向礼仪桌带顶面（相对桌布抬高 7mm，跳过中轴零重叠）
  const RUNNER_TOP_Y = TABLE_H + 0.028;  // 0.808m 皇家蓝中轴桌旗顶面（相对桌布抬高 10mm，彻底 0 Z-fighting）

  const tableGroup = new THREE.Group();
  tableGroup.position.set(TABLE_CX, 0, TABLE_CZ);
  group.add(tableGroup);

  // 雕花红木桌板（双阶斜角线脚桌沿）+ 精雕凹格鎏金卷草桌围（Carved Apron Frieze）
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(TABLE_W, 0.068, TABLE_D)), matMahogany);
  tableTop.position.y = TABLE_H - 0.034;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableEdgeLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(TABLE_W - 0.08, 0.036, TABLE_D - 0.08)), matMahoganyDark);
  tableEdgeLower.position.y = TABLE_H - 0.084;
  const tableApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(TABLE_W - 0.24, 0.135, TABLE_D - 0.2)), matMahoganyDark);
  tableApron.position.y = TABLE_H - 0.168;
  const apronBeadBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(TABLE_W - 0.2, 0.024, TABLE_D - 0.16)), matGold);
  apronBeadBot.position.y = TABLE_H - 0.236;
  tableGroup.add(tableTop, tableEdgeLower, tableApron, apronBeadBot);

  // 前后雕花桌围嵌格
  const friezePanelGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.076, 0.028));
  const friezeMedallionGeo = tracker.geo(new THREE.OctahedronGeometry(0.038, 0));
  for (let side of [-1, 1]) {
    const fz = side * (TABLE_D * 0.5 - 0.11);
    for (let i = -3; i <= 3; i++) {
      const fx = i * 1.72;
      const fp = new THREE.Mesh(friezePanelGeo, matMahogany);
      fp.position.set(fx, TABLE_H - 0.158, fz);
      const med = new THREE.Mesh(friezeMedallionGeo, matGold);
      med.scale.set(1.15, 0.8, 0.35);
      med.position.set(fx, TABLE_H - 0.158, fz + side * 0.016);
      tableGroup.add(fp, med);
    }
  }

  // 8 根 Lathe 古典车花瓶形红木鎏金桌腿 + 纵横联梁 + 中心车花莲瓣宝瓶饰（高度严格匹配 0.78m 桌体）
  const legXs = [-5.8, -2.0, 2.0, 5.8];
  const legZs = [-TABLE_D * 0.38, TABLE_D * 0.38];
  const turnedLegGeo = makeSafeLathe([
    [0.038, 0.0],
    [0.064, 0.036],
    [0.048, 0.088],
    [0.076, 0.145],
    [0.048, 0.205],
    [0.088, 0.335],
    [0.082, 0.425],
    [0.050, 0.500],
    [0.072, 0.560],
    [0.058, 0.645],
  ], 16);
  const legFootCapGeo = makeSafeLathe([
    [0.042, 0.0],
    [0.068, 0.040],
    [0.052, 0.092],
  ], 14);
  const legCollarRingGeo = tracker.geo(new THREE.TorusGeometry(0.060, 0.013, 8, 16));
  const stretcherUrnGeo = makeSafeLathe([
    [0.028, 0.0],
    [0.068, 0.052],
    [0.082, 0.120],
    [0.044, 0.185],
    [0.056, 0.228],
    [0.016, 0.268],
  ], 14);

  legXs.forEach((lx) => {
    legZs.forEach((lz) => {
      const leg = new THREE.Mesh(turnedLegGeo, matMahogany);
      leg.position.set(lx, 0.0, lz);
      leg.castShadow = true;
      const footBrass = new THREE.Mesh(legFootCapGeo, matGold);
      footBrass.position.set(lx, 0.0, lz);
      const midRing = new THREE.Mesh(legCollarRingGeo, matGold);
      midRing.rotation.x = Math.PI * 0.5;
      midRing.position.set(lx, 0.205, lz);
      const topBlock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.12, 0.14)), matMahoganyDark);
      topBlock.position.set(lx, TABLE_H - 0.17, lz);
      tableGroup.add(leg, footBrass, midRing, topBlock);
    });
    const stretcherZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.075, TABLE_D * 0.78)), matMahoganyDark);
    stretcherZ.position.set(lx, 0.175, 0);
    const urn = new THREE.Mesh(stretcherUrnGeo, matGold);
    urn.position.set(lx, 0.21, 0);
    tableGroup.add(stretcherZ, urn);
  });
  const stretcherX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.6, 0.08, 0.09)), matMahoganyDark);
  stretcherX.position.set(0, 0.175, 0);
  const stretcherGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(11.6, 0.02, 0.104)), matGold);
  stretcherGold.position.set(0, 0.218, 0);
  tableGroup.add(stretcherX, stretcherGold);

  if (typeof H?.createContactShadowDecal === 'function') {
    const tblShadow = H.createContactShadowDecal(tracker, {
      w: TABLE_W + 0.7,
      d: TABLE_D + 0.95,
      opacity: 0.44,
      y: 0.013,
      shape: 'rect',
      color: 0x0a0408,
    });
    tableGroup.add(tblShadow);
  }

  // 垂褶象牙丝缎提花桌布（大圆角柔倒角桌面 + 四边无缝垂折滚边 + 四角柔和垂褶 + 零内穿/零竖黑缝的丝缎波浪裙摆）
  const clothTopShape = new THREE.Shape();
  {
    const chw = TABLE_W * 0.5 + 0.028;
    const chd = TABLE_D * 0.5 + 0.028;
    const cr = 0.11;
    clothTopShape.moveTo(-chw + cr, -chd);
    clothTopShape.lineTo(chw - cr, -chd);
    clothTopShape.quadraticCurveTo(chw, -chd, chw, -chd + cr);
    clothTopShape.lineTo(chw, chd - cr);
    clothTopShape.quadraticCurveTo(chw, chd, chw - cr, chd);
    clothTopShape.lineTo(-chw + cr, chd);
    clothTopShape.quadraticCurveTo(-chw, chd, -chw, chd - cr);
    clothTopShape.lineTo(-chw, -chd + cr);
    clothTopShape.quadraticCurveTo(-chw, -chd, -chw + cr, -chd);
    clothTopShape.closePath();
  }
  const clothTopGeo = tracker.geo(new THREE.ExtrudeGeometry(clothTopShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.020,
    bevelSegments: 5,
    curveSegments: 12,
  }));
  clothTopGeo.rotateX(Math.PI * 0.5);
  const clothTop = new THREE.Mesh(clothTopGeo, matSilkCloth);
  clothTop.position.y = TABLE_H + 0.004; // 顶面精确位于 TABLE_H + 0.018 = 0.798m
  clothTop.receiveShadow = true;
  tableGroup.add(clothTop);

  // 四边柔弧垂落过渡包边（精准隐入 clothTop 0.798m 倒角下方 1.5mm，无缝衔接裙摆顶缘）
  const edgeRollLongGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, TABLE_W - 0.02, 14));
  edgeRollLongGeo.rotateZ(Math.PI * 0.5);
  const edgeRollShortGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, TABLE_D - 0.02, 14));
  edgeRollShortGeo.rotateX(Math.PI * 0.5);
  for (const sz of [-1, 1]) {
    const roll = new THREE.Mesh(edgeRollLongGeo, matSilkCloth);
    roll.position.set(0, TABLE_H - 0.006, sz * (TABLE_D * 0.5 + 0.032));
    roll.receiveShadow = true;
    tableGroup.add(roll);
  }
  for (const sx of [-1, 1]) {
    const roll = new THREE.Mesh(edgeRollShortGeo, matSilkCloth);
    roll.position.set(sx * (TABLE_W * 0.5 + 0.032), TABLE_H - 0.006, 0);
    roll.receiveShadow = true;
    tableGroup.add(roll);
  }

  // 四角自然垂落褶瓣（柔和垂角平滑包覆四转角接缝）
  const cornerDrapeGeo = makeSafeLathe([
    [0.028, 0.0],
    [0.046, 0.042],
    [0.056, 0.12],
    [0.048, 0.21],
    [0.028, 0.285],
    [0.004, 0.315],
  ], 14);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cDrape = new THREE.Mesh(cornerDrapeGeo, matSilkCloth);
      cDrape.position.set(sx * (TABLE_W * 0.5 + 0.030), TABLE_H - 0.305, sz * (TABLE_D * 0.5 + 0.030));
      cDrape.receiveShadow = true;
      tableGroup.add(cDrape);
    }
  }

  // 构建带有柔和丝缎褶皱 AO 顶点色的自然垂裙（基准外移至 +0.044m，最深波谷仍严格位于红木桌板外侧，杜绝任何穿木竖黑缝！）
  function makePleatedSkirt(length, height, segsX = 96) {
    const sg = new THREE.Group();
    const geo = tracker.geo(new THREE.PlaneGeometry(length, height, segsX, 8));
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const halfL = length * 0.5;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const fall = Math.max(0, Math.min(1, (height * 0.5 - py) / height));
      const edgeDist = Math.max(0, 1.0 - (halfL - Math.abs(px)) / 0.24);
      const cornerEase = edgeDist * edgeDist;
      const waveVal = Math.sin(px * 4.2) * 0.72 + Math.cos(px * 8.4 + 0.4) * 0.28;
      const pleat = waveVal * 0.011 * Math.pow(fall, 0.85) * (1.0 - cornerEase * 0.65);
      const drapeOut = fall * fall * (0.011 + cornerEase * 0.008);
      pos.setZ(i, pleat + drapeOut - cornerEase * 0.010);
      pos.setY(i, py - cornerEase * fall * 0.022);

      // 细腻柔润丝缎明暗，绝不发灰发黑
      const valley = Math.max(0, -waveVal) * fall;
      const topShade = Math.exp(-fall * 8.0) * 0.032;
      const shade = Math.max(0.89, 1.0 - valley * 0.072 - topShade - fall * 0.028);
      cols[i * 3] = shade;
      cols[i * 3 + 1] = shade * 0.994;
      cols[i * 3 + 2] = shade * 0.988;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, matSilkSkirt);
    mesh.receiveShadow = true;
    sg.add(mesh);

    // 紧贴裙摆波浪起伏的纤细香槟金织金下摆线
    const hemGeo = tracker.geo(new THREE.PlaneGeometry(length, 0.020, segsX, 1));
    const hPos = hemGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const px = hPos.getX(i);
      const edgeDist = Math.max(0, 1.0 - (halfL - Math.abs(px)) / 0.24);
      const cornerEase = edgeDist * edgeDist;
      const fall = 0.89;
      const waveVal = Math.sin(px * 4.2) * 0.72 + Math.cos(px * 8.4 + 0.4) * 0.28;
      const pleat = waveVal * 0.011 * Math.pow(fall, 0.85) * (1.0 - cornerEase * 0.65);
      const drapeOut = fall * fall * (0.011 + cornerEase * 0.008);
      hPos.setZ(i, pleat + drapeOut - cornerEase * 0.010 + 0.005);
      hPos.setY(i, hPos.getY(i) - height * 0.39 - cornerEase * fall * 0.022);
    }
    hemGeo.computeVertexNormals();
    const hemMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6c472,
      roughness: 0.32,
      metalness: 0.84,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    const hemMesh = new THREE.Mesh(hemGeo, hemMat);
    sg.add(hemMesh);
    return sg;
  }

  // 裙摆高 0.31m（底缘 y = 0.475m，完整展露下方车花红木桌腿与宝瓶联梁），最远波峰 <= +0.066m，绝不穿蓝桌旗
  const frontSkirt = makePleatedSkirt(TABLE_W + 0.04, 0.31, 144);
  frontSkirt.position.set(0, TABLE_H - 0.150, TABLE_D * 0.5 + 0.044);
  const backSkirt = makePleatedSkirt(TABLE_W + 0.04, 0.31, 144);
  backSkirt.rotation.y = Math.PI;
  backSkirt.position.set(0, TABLE_H - 0.150, -TABLE_D * 0.5 - 0.044);
  const leftSkirt = makePleatedSkirt(TABLE_D + 0.04, 0.31, 24);
  leftSkirt.rotation.y = -Math.PI * 0.5;
  leftSkirt.position.set(-TABLE_W * 0.5 - 0.044, TABLE_H - 0.150, 0);
  const rightSkirt = makePleatedSkirt(TABLE_D + 0.04, 0.31, 24);
  rightSkirt.rotation.y = Math.PI * 0.5;
  rightSkirt.position.set(TABLE_W * 0.5 + 0.044, TABLE_H - 0.150, 0);
  tableGroup.add(frontSkirt, backSkirt, leftSkirt, rightSkirt);

  // 精致车削丝穗几何体（供皇家蓝桌旗垂尾复用，零僵硬圆锥）
  const tasselKnotGeo = tracker.geo(new THREE.SphereGeometry(0.022, 10, 8));
  const tasselSkirtGeo = makeSafeLathe([
    [0.002, 0.0],
    [0.022, 0.010],
    [0.025, 0.036],
    [0.017, 0.078],
    [0.011, 0.104],
    [0.017, 0.120],
    [0.002, 0.132],
  ], 12);

  // 垂褶皇家蓝金织锦桌旗（严密错层零重叠：clothTop=0.798 -> crossBand=0.805 -> runnerTop=0.808 + 外侧非重叠金边 0.809）
  const runnerLen = TABLE_W + 0.12;
  const runnerBodyH = RUNNER_TOP_Y - CLOTH_TOP_Y; // 0.010m
  const runnerTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(runnerLen, runnerBodyH, 0.40)), matBlueGoldRunner);
  runnerTop.position.y = CLOTH_TOP_Y + runnerBodyH * 0.5;
  runnerTop.receiveShadow = true;
  const runnerTrimH = runnerBodyH + 0.001;
  const runnerTrim1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(runnerLen, runnerTrimH, 0.024)), matRunnerGoldTrim);
  runnerTrim1.position.set(0, CLOTH_TOP_Y + runnerTrimH * 0.5, 0.212);
  const runnerTrim2 = runnerTrim1.clone();
  runnerTrim2.position.z = -0.212;
  tableGroup.add(runnerTop, runnerTrim1, runnerTrim2);

  // 垂帘表面微凸菱芯浮雕材质（严格法向偏移 >= 0.009m + polygonOffset 双保险杜绝 Z-fighting）
  const runnerEmblemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xedd082,
    roughness: 0.28,
    metalness: 0.86,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  // 构建零穿模皇家蓝金织锦垂帘（顶部弧形过肩桥精确齐平所属桌旗顶面，仅桥接桌沿外侧空隙绝不伸回桌面重叠！）
  function buildDrapedRunnerTail(tailW, tailH, capBridgeDepth = 0.020) {
    const tg = new THREE.Group();
    const bridgeR = 0.016;
    const foldBridge = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(bridgeR, bridgeR, tailW, 10, 1, false, 0, Math.PI)),
      matVelvetRoyalBlue
    );
    foldBridge.rotation.z = Math.PI * 0.5;
    foldBridge.position.set(0, -bridgeR, -bridgeR);
    tg.add(foldBridge);

    if (capBridgeDepth > 0.002) {
      const foldCap = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(tailW, 0.007, capBridgeDepth)),
        matVelvetRoyalBlue
      );
      foldCap.position.set(0, -0.004, -bridgeR - capBridgeDepth * 0.5);
      tg.add(foldCap);
    }

    const clothGeo = tracker.geo(new THREE.PlaneGeometry(tailW, tailH, 14, 10));
    const pos = clothGeo.attributes.position;
    const waveAt = (px, t) => Math.sin(px * 12.0) * 0.007 * t + t * t * 0.014;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const t = (tailH * 0.5 - py) / tailH;
      const nx = Math.abs(px) / (tailW * 0.5);
      if (t > 0.72) {
        const shrink = (t - 0.72) / 0.28;
        pos.setY(i, py + nx * shrink * 0.105);
      }
      pos.setZ(i, waveAt(px, t));
    }
    clothGeo.computeVertexNormals();
    const drapeMesh = new THREE.Mesh(clothGeo, matRunnerTail);
    drapeMesh.position.y = -bridgeR - tailH * 0.5;
    drapeMesh.castShadow = true;

    const embT = 0.535;
    const embZ = waveAt(0, embT) + 0.011;
    const embStud = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.020, 0)), runnerEmblemMat);
    embStud.scale.set(0.85, 1.25, 0.24);
    embStud.position.set(0, -bridgeR - tailH * embT, embZ);

    const tipZ = waveAt(0, 1.0) + 0.006;
    const tipKnot = new THREE.Mesh(tasselKnotGeo, matGold);
    tipKnot.position.set(0, -bridgeR - tailH + 0.008, tipZ);
    const tipSkirt = new THREE.Mesh(tasselSkirtGeo, matGold);
    tipSkirt.position.set(0, -bridgeR - tailH - 0.128, tipZ);
    tg.add(drapeMesh, embStud, tipKnot, tipSkirt);
    return tg;
  }

  // 东西两端垂褶蓝金桌旗尾（置于 ±(TABLE_W*0.5 + 0.084)，净离裙摆波峰 >= 0.018m，零穿模！）
  [-1, 1].forEach((side) => {
    const endTail = buildDrapedRunnerTail(0.42, 0.39, 0.008);
    endTail.position.set(side * (TABLE_W * 0.5 + 0.084), RUNNER_TOP_Y, 0);
    endTail.rotation.y = side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    tableGroup.add(endTail);
  });
  // 前排三处横向礼仪蓝金垂旗（跳过中轴 runnerTop，零重叠、零 Z-fighting）
  const crossBandMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...safePbr('tapestry', 2, 4, 0.48),
    color: 0x1644ad,
    roughness: 0.80,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const crossBandH = CROSS_TOP_Y - CLOTH_TOP_Y;
  const crossSegInnerZ = 0.226;
  const crossSegOuterZ = TABLE_D * 0.5 + 0.052;
  const crossSegLen = crossSegOuterZ - crossSegInnerZ;
  const crossSegMidZ = (crossSegInnerZ + crossSegOuterZ) * 0.5;
  const crossSegGeo = tracker.geo(new THREE.BoxGeometry(0.36, crossBandH, crossSegLen));
  [-3.92, 0.0, 3.84].forEach((rx) => {
    const crossFront = new THREE.Mesh(crossSegGeo, crossBandMat);
    crossFront.position.set(rx, CLOTH_TOP_Y + crossBandH * 0.5, crossSegMidZ);
    const crossBack = new THREE.Mesh(crossSegGeo, crossBandMat);
    crossBack.position.set(rx, CLOTH_TOP_Y + crossBandH * 0.5, -crossSegMidZ);
    const frontTail = buildDrapedRunnerTail(0.36, 0.36, 0.016);
    frontTail.position.set(rx, CROSS_TOP_Y, TABLE_D * 0.5 + 0.084);
    tableGroup.add(crossFront, crossBack, frontTail);
  });

  // 2.4 12 把高背雕花丝绒贵族餐椅（精准校准座高 0.46m + 精细多节车花 Lathe 椅腿 + 柔倒角饱满软垫 + 巴洛克弓形雕花冠顶）
  const chairTurnedLegGeo = makeSafeLathe([
    [0.016, 0.0],
    [0.029, 0.032],
    [0.020, 0.075],
    [0.032, 0.155],
    [0.021, 0.235],
    [0.033, 0.315],
    [0.025, 0.365],
    [0.028, 0.395],
  ], 14);
  const chairFootBrassGeo = makeSafeLathe([
    [0.018, 0.0],
    [0.031, 0.035],
    [0.022, 0.068],
  ], 12);
  const chairFinialGeo = makeSafeLathe([
    [0.020, 0.0],
    [0.038, 0.032],
    [0.044, 0.070],
    [0.026, 0.106],
    [0.008, 0.135],
  ], 12);

  function makeRoundedCushionGeo(w, d, h) {
    const s = new THREE.Shape();
    const hw = w * 0.5;
    const hd = d * 0.5;
    const r = 0.055;
    s.moveTo(-hw + r, -hd);
    s.lineTo(hw - r, -hd);
    s.quadraticCurveTo(hw, -hd, hw, -hd + r);
    s.lineTo(hw, hd - r);
    s.quadraticCurveTo(hw, hd, hw - r, hd);
    s.lineTo(-hw + r, hd);
    s.quadraticCurveTo(-hw, hd, -hw, hd - r);
    s.lineTo(-hw, -hd + r);
    s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    s.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(s, {
      depth: h,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
      curveSegments: 10,
    }));
    g.rotateX(Math.PI * 0.5);
    return g;
  }

  function makeCarvedCrestGeo(w, h) {
    const s = new THREE.Shape();
    const hw = w * 0.5;
    s.moveTo(-hw, 0);
    s.lineTo(hw, 0);
    s.quadraticCurveTo(hw * 0.85, h * 0.65, hw * 0.36, h * 0.72);
    s.quadraticCurveTo(0, h * 1.28, -hw * 0.36, h * 0.72);
    s.quadraticCurveTo(-hw * 0.85, h * 0.65, -hw, 0);
    s.closePath();
    const geo = tracker.geo(new THREE.ExtrudeGeometry(s, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 2,
      curveSegments: 14,
    }));
    geo.translate(0, 0, -0.024);
    return geo;
  }

  const headArmCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.66, -0.24),
    new THREE.Vector3(0, 0.68, 0.0),
    new THREE.Vector3(0, 0.63, 0.21),
    new THREE.Vector3(0, 0.43, 0.23),
  ]);
  const chairSharedGeo = {
    leg: chairTurnedLegGeo,
    footCap: chairFootBrassGeo,
    finial: chairFinialGeo,
    headArmTube: tracker.geo(new THREE.TubeGeometry(headArmCurveL, 16, 0.026, 8, false)),
    headCrestGem: tracker.geo(new THREE.OctahedronGeometry(0.072, 0)),
    tuftButton: tracker.geo(new THREE.SphereGeometry(0.012, 8, 6)),
    std: {
      frame: tracker.geo(new THREE.BoxGeometry(0.50, 0.068, 0.46)),
      frameGold: tracker.geo(new THREE.BoxGeometry(0.51, 0.016, 0.47)),
      cushion: makeRoundedCushionGeo(0.43, 0.40, 0.024),
      stretcherX: tracker.geo(new THREE.BoxGeometry(0.41, 0.028, 0.028)),
      stretcherZ: tracker.geo(new THREE.BoxGeometry(0.028, 0.028, 0.38)),
      post: makeSafeLathe([
        [0.024, 0.0], [0.032, 0.12], [0.022, 0.34], [0.032, 0.56], [0.024, 0.74],
      ], 12),
      backFrame: tracker.geo(new THREE.BoxGeometry(0.43, 0.64, 0.052)),
      backPad: tracker.geo(new THREE.BoxGeometry(0.36, 0.56, 0.076)),
      backGoldTrim: tracker.geo(new THREE.BoxGeometry(0.39, 0.59, 0.062)),
      crest: makeCarvedCrestGeo(0.46, 0.17),
    },
    head: {
      frame: tracker.geo(new THREE.BoxGeometry(0.60, 0.076, 0.54)),
      frameGold: tracker.geo(new THREE.BoxGeometry(0.61, 0.018, 0.55)),
      cushion: makeRoundedCushionGeo(0.52, 0.47, 0.026),
      stretcherX: tracker.geo(new THREE.BoxGeometry(0.49, 0.032, 0.032)),
      stretcherZ: tracker.geo(new THREE.BoxGeometry(0.032, 0.032, 0.45)),
      post: makeSafeLathe([
        [0.028, 0.0], [0.037, 0.17], [0.024, 0.48], [0.037, 0.76], [0.028, 0.96],
      ], 12),
      backFrame: tracker.geo(new THREE.BoxGeometry(0.53, 0.86, 0.060)),
      backPad: tracker.geo(new THREE.BoxGeometry(0.45, 0.77, 0.086)),
      backGoldTrim: tracker.geo(new THREE.BoxGeometry(0.48, 0.81, 0.070)),
      crest: makeCarvedCrestGeo(0.56, 0.23),
    },
  };

  function buildNobleChair({ isHead = false } = {}) {
    const cg = new THREE.Group();
    const seatW = isHead ? 0.60 : 0.50;
    const seatD = isHead ? 0.54 : 0.46;
    const backH = isHead ? 1.36 : 1.14;
    const spec = isHead ? chairSharedGeo.head : chairSharedGeo.std;

    // 4 条精细车花椅腿 + 鎏金脚套 + 底部 H 型联撑
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const lx = sx * (seatW * 0.42);
      const lz = sz * (seatD * 0.42);
      const leg = new THREE.Mesh(chairSharedGeo.leg, matMahogany);
      leg.position.set(lx, 0, lz);
      const cap = new THREE.Mesh(chairSharedGeo.footCap, matChairGold);
      cap.position.set(lx, 0, lz);
      cg.add(leg, cap);
    });
    [-1, 1].forEach((sx) => {
      const stZ = new THREE.Mesh(spec.stretcherZ, matMahoganyDark);
      stZ.position.set(sx * (seatW * 0.42), 0.145, 0);
      cg.add(stZ);
    });
    const stX = new THREE.Mesh(spec.stretcherX, matMahoganyDark);
    stX.position.set(0, 0.145, 0);
    cg.add(stX);

    // 雕花红木座框 + 柔金嵌线 + 饱满倒角丝绒软垫（顶面精确位于 y = 0.460m 标准餐椅座高！）
    const padMat = isHead ? matVelvetRoyalBlue : matVelvetCrimson;
    const frame = new THREE.Mesh(spec.frame, matMahogany);
    frame.position.y = 0.398;
    const frameGold = new THREE.Mesh(spec.frameGold, matChairGold);
    frameGold.position.y = 0.382;
    const cushion = new THREE.Mesh(spec.cushion, padMat);
    cushion.position.y = 0.442; // 含顶部 bevel 0.018 => 顶面精确 0.460m
    cg.add(frame, frameGold, cushion);

    // 高背雕花车旋立柱 + 镂空镶金框 + 丝绒菱格拉扣靠背 + Extrude 巴洛克弓形雕花冠顶
    [-1, 1].forEach((sx) => {
      const post = new THREE.Mesh(spec.post, matMahogany);
      post.position.set(sx * (seatW * 0.44), 0.395, -seatD * 0.44);
      const finial = new THREE.Mesh(chairSharedGeo.finial, matChairGold);
      finial.position.set(sx * (seatW * 0.44), backH - 0.02, -seatD * 0.44);
      cg.add(post, finial);
    });
    const backMidY = isHead ? 0.90 : 0.78;
    const backFrame = new THREE.Mesh(spec.backFrame, matMahoganyDark);
    backFrame.position.set(0, backMidY, -seatD * 0.45);
    const backGold = new THREE.Mesh(spec.backGoldTrim, matChairGold);
    backGold.position.set(0, backMidY, -seatD * 0.44);
    const backPad = new THREE.Mesh(spec.backPad, padMat);
    backPad.position.set(0, backMidY, -seatD * 0.435);
    const crest = new THREE.Mesh(spec.crest, matMahogany);
    crest.position.set(0, backH - 0.04, -seatD * 0.44);
    const crestGold = new THREE.Mesh(spec.crest, matChairGold);
    crestGold.scale.set(0.76, 0.76, 1.25);
    crestGold.position.set(0, backH - 0.03, -seatD * 0.435);
    cg.add(backFrame, backGold, backPad, crest, crestGold);

    // 靠背丝绒菱格拉扣鎏金饰钉（显著提升近景精致度）
    const tuftRows = isHead ? [-0.20, 0.0, 0.20] : [-0.14, 0.0, 0.14];
    for (let r = 0; r < tuftRows.length; r++) {
      const xs = r === 1 ? [-0.08, 0.08] : [0];
      for (let k = 0; k < xs.length; k++) {
        const btn = new THREE.Mesh(chairSharedGeo.tuftButton, matChairGold);
        btn.scale.set(1, 1, 0.5);
        btn.position.set(xs[k], backMidY + tuftRows[r], -seatD * 0.435 + (isHead ? 0.044 : 0.039));
        cg.add(btn);
      }
    }

    if (isHead) {
      // 主位天鹅颈曲线雕花扶手与皇冠金徽
      [-1, 1].forEach((sx) => {
        const arm = new THREE.Mesh(chairSharedGeo.headArmTube, matMahogany);
        arm.position.set(sx * (seatW * 0.46), 0, 0);
        const armCollar = new THREE.Mesh(chairSharedGeo.footCap, matChairGold);
        armCollar.position.set(sx * (seatW * 0.46), 0.425, 0.23);
        cg.add(arm, armCollar);
      });
      const crestGem = new THREE.Mesh(chairSharedGeo.headCrestGem, matChairGold);
      crestGem.scale.set(1.15, 1.4, 0.42);
      crestGem.position.set(0, backH + 0.125, -seatD * 0.43);
      cg.add(crestGem);
    }
    return cg;
  }

  // 西主位公爵椅 + 东贵宾椅（严格与桌布垂尾保持 >= 0.30m 礼仪净距，零穿模）
  const headChairWest = buildNobleChair({ isHead: true });
  headChairWest.position.set(-6.88, 0, TABLE_CZ);
  headChairWest.rotation.y = Math.PI * 0.5;
  group.add(headChairWest);

  const headChairEast = buildNobleChair({ isHead: true });
  headChairEast.position.set(7.48, 0, TABLE_CZ);
  headChairEast.rotation.y = -Math.PI * 0.5;
  group.add(headChairEast);

  // 后排 10 把餐椅（退至 TABLE_CZ - 1.12 = -2.60，座前缘 -2.37 距桌布后裙摆波峰 -2.27 净距 10cm，彻底零贴擦穿模！）
  const backChairXs = [-5.18, -4.16, -3.14, -2.12, -1.10, 1.46, 2.52, 3.58, 4.64, 5.70];
  backChairXs.forEach((cx) => {
    const chair = buildNobleChair({ isHead: false });
    chair.position.set(cx, 0, TABLE_CZ - 1.12);
    group.add(chair);
  });

  // 2.5 12 支精雕银质多头烛台列阵（4 座纯银巴洛克 S 形三叉枝形烛台 × 3 支独立可控蜡烛，比例精致缩至 ~0.60x 协调适配 0.78m 宴会长桌，增垂挂水晶珠）
  const candelabraXs = [-4.20, -0.98, 1.68, 4.46];
  const candelabraZ = TABLE_CZ + 0.04; // -1.06m，与后排餐盘(TABLE_CZ - 0.49)留出 >= 0.22m 安全净距
  const candelabraYaws = [0.055, -0.045, 0.04, -0.055];
  const CAND_SCALE = 0.84;
  const candleHeightScales = [
    [0.88, 1.08, 0.94],
    [1.00, 1.12, 0.86],
    [0.88, 1.04, 0.96],
    [0.95, 1.10, 0.88],
  ];
  const candles = []; // { index, worldX, worldY, worldZ, flameOuter, flameInner, fOuterMat, fInnerMat, halo, haloMat, lit, level, targetLevel, surge, phase, freq }
  const candelabraLights = [];

  const waxMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1e4ca,
    roughness: 0.68,
    metalness: 0.02,
    emissive: 0x2b1806,
    emissiveIntensity: 0.04,
  }));
  // 严格保留火焰基础高度 (0.16 / 0.095) 供 layers/dining/props.js 探针可逆置换为水滴柔焰
  const flameOuterGeo = tracker.geo(new THREE.ConeGeometry(0.028, 0.16, 8));
  const flameInnerGeo = tracker.geo(new THREE.ConeGeometry(0.014, 0.095, 7));

  // 共享 Lathe 精雕镀金纯银烛台构件与巴洛克双 S 枝臂（高度校准至 0.37m 主杆 + 0.17m 蜡烛 ≈ 0.62m，与 0.78m 桌体黄金比例协调！）
  const candFootGeo = makeSafeLathe([
    [0.118, 0.0], [0.118, 0.018], [0.096, 0.032], [0.104, 0.048],
    [0.064, 0.072], [0.038, 0.098], [0.024, 0.145], [0.050, 0.195],
    [0.042, 0.225], [0.020, 0.268], [0.032, 0.325], [0.026, 0.385],
  ], 20);
  const candFootBeadGeo = tracker.geo(new THREE.TorusGeometry(0.110, 0.0085, 8, 22));
  const candBobecheGeo = makeSafeLathe([
    [0.018, 0.0], [0.036, 0.012], [0.052, 0.026], [0.042, 0.034], [0.024, 0.042],
  ], 16);
  const candArmCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.265, 0),
    new THREE.Vector3(-0.065, 0.225, 0),
    new THREE.Vector3(-0.145, 0.248, 0),
    new THREE.Vector3(-0.185, 0.302, 0),
    new THREE.Vector3(-0.185, 0.348, 0),
  ]);
  const candArmCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.265, 0),
    new THREE.Vector3(0.065, 0.225, 0),
    new THREE.Vector3(0.145, 0.248, 0),
    new THREE.Vector3(0.185, 0.302, 0),
    new THREE.Vector3(0.185, 0.348, 0),
  ]);
  const candArmGeoL = tracker.geo(new THREE.TubeGeometry(candArmCurveL, 18, 0.011, 8, false));
  const candArmGeoR = tracker.geo(new THREE.TubeGeometry(candArmCurveR, 18, 0.011, 8, false));
  const candScrollGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.0068, 7, 14, Math.PI * 1.45));
  const candCrystalDropGeo = tracker.geo(new THREE.OctahedronGeometry(0.015, 0));
  const candWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.175, 12));

  candelabraXs.forEach((wx, cIdx) => {
    const cg = new THREE.Group();
    cg.name = `dining_candelabra_${cIdx}`;
    cg.position.set(wx, RUNNER_TOP_Y, candelabraZ);
    cg.rotation.y = candelabraYaws[cIdx] || 0;
    cg.scale.setScalar(CAND_SCALE);

    // 精雕纯银车花底座立杆 + 鎏金珠饰底座圈 + 双 S 形巴洛克枝臂与卷草水晶耳饰
    const body = new THREE.Mesh(candFootGeo, matSilver);
    body.castShadow = true;
    const footBead = new THREE.Mesh(candFootBeadGeo, matGold);
    footBead.rotation.x = Math.PI * 0.5;
    footBead.position.y = 0.019;
    const waistBead = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.006, 7, 18)), matGold);
    waistBead.rotation.x = Math.PI * 0.5;
    waistBead.position.y = 0.195;
    const armL = new THREE.Mesh(candArmGeoL, matSilver);
    const armR = new THREE.Mesh(candArmGeoR, matSilver);
    const scrL = new THREE.Mesh(candScrollGeo, matGold);
    scrL.position.set(-0.088, 0.268, 0);
    const scrR = new THREE.Mesh(candScrollGeo, matGold);
    scrR.rotation.y = Math.PI;
    scrR.position.set(0.088, 0.268, 0);
    const dropL = new THREE.Mesh(candCrystalDropGeo, matCrystal);
    dropL.scale.set(0.7, 1.55, 0.7);
    dropL.position.set(-0.145, 0.205, 0);
    const dropR = dropL.clone();
    dropR.position.x = 0.145;
    cg.add(body, footBead, waistBead, armL, armR, scrL, scrR, dropL, dropR);

    // 3 支独立蜡烛（左、中、右按 X 递增严格排序，每支独立燃烧高度与柔暖渐变火焰）
    const branchOffsets = [
      { ox: -0.185, oy: 0.348 },
      { ox: 0.0, oy: 0.398 },
      { ox: 0.185, oy: 0.348 },
    ];
    const hScales = candleHeightScales[cIdx] || [0.92, 1.05, 0.90];
    branchOffsets.forEach((bo, bIdx) => {
      const hSc = hScales[bIdx] || 1.0;
      const waxH = 0.175 * hSc;
      const cup = new THREE.Mesh(candBobecheGeo, matSilver);
      cup.position.set(bo.ox, bo.oy - 0.015, 0);
      const cupRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.049, 0.0052, 6, 16)), matGold);
      cupRim.rotation.x = Math.PI * 0.5;
      cupRim.position.set(bo.ox, bo.oy + 0.012, 0);
      const wax = new THREE.Mesh(candWaxGeo, waxMat);
      wax.scale.set(1.0, hSc, 1.0);
      wax.position.set(bo.ox, bo.oy + 0.008 + waxH * 0.5, 0);

      // 三层柔暖渐变烛火材质（emissiveIntensity 严格 <= 1.25，杜绝死白过曝与烤白椅背！）
      const fOuterMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xe67e22,
        ...(candleFlameTex ? { map: candleFlameTex, emissiveMap: candleFlameTex } : {}),
        emissive: new THREE.Color(0xf08524),
        emissiveIntensity: 0.96,
        roughness: 0.92,
        metalness: 0.0,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      }));
      const fInnerMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xf7cf7c,
        ...(candleFlameTex ? { map: candleFlameTex, emissiveMap: candleFlameTex } : {}),
        emissive: new THREE.Color(0xf8c358),
        emissiveIntensity: 1.08,
        roughness: 0.92,
        metalness: 0.0,
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
      }));
      const flameBaseY = bo.oy + 0.008 + waxH;
      const fOuter = new THREE.Mesh(flameOuterGeo, fOuterMat);
      fOuter.position.set(bo.ox, flameBaseY + 0.056, 0);
      const fInner = new THREE.Mesh(flameInnerGeo, fInnerMat);
      fInner.position.set(bo.ox, flameBaseY + 0.042, 0);

      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xffa844,
        transparent: true,
        opacity: 0.11,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(bo.ox, flameBaseY + 0.062, 0);
      halo.scale.set(0.18, 0.18, 1);

      cg.add(cup, cupRim, wax, fOuter, fInner, halo);

      const idx = candles.length;
      candles.push({
        index: idx,
        candelabraIdx: cIdx,
        worldX: wx + bo.ox * CAND_SCALE,
        worldY: RUNNER_TOP_Y + (flameBaseY + 0.056) * CAND_SCALE,
        worldZ: candelabraZ,
        flameOuter: fOuter,
        flameInner: fInner,
        fOuterMat,
        fInnerMat,
        halo,
        haloMat,
        lit: true,
        level: 0.85,
        targetLevel: 0.85,
        surge: 0,
        phase: cIdx * 2.13 + bIdx * 1.47 + 0.3,
        freq: 9.2 + (idx % 5) * 1.15,
      });
    });

    // 克制暖色局部点光源（前移远离后排红椅金框，低强度柔和照亮桌席绝不烤白！）
    const pLight = new THREE.PointLight(0xffb454, 0.64, 6.2, 2.0);
    pLight.position.set(0, 0.92, 0.42);
    cg.add(pLight);
    candelabraLights.push(pLight);
    group.add(cg);
  });

  // 2.6 「药神赠礼·巴洛克翡翠圣晶秘药瓶」（高分段 Lathe 精雕翡翠切面香精瓶 + 鎏金圣杯花丝托座，校准至 0.42m 稀世珍宝尺度）
  const VIAL_X = -3.12;
  const VIAL_Z = TABLE_CZ + 0.02;
  const vialPedestalGroup = new THREE.Group();
  vialPedestalGroup.name = 'dining_medicine_vial';
  vialPedestalGroup.position.set(VIAL_X, RUNNER_TOP_Y, VIAL_Z);
  vialPedestalGroup.scale.setScalar(0.84);
  group.add(vialPedestalGroup);

  // 鎏金车削礼仪底盘 + 丝绒内垫 + 巴洛克四爪花丝圣杯托座（底盘外径 0.185m，100% 落在中轴桌旗宽 ±0.224m 内，与相邻器物净距 >= 0.30m）
  const vialTrayGeo = makeSafeLathe([
    [0.002, 0.0],
    [0.155, 0.0],
    [0.176, 0.014],
    [0.185, 0.024],
    [0.165, 0.019],
    [0.142, 0.013],
    [0.002, 0.013],
  ], 24);
  const vialTray = new THREE.Mesh(vialTrayGeo, matGold);
  const vialVelvet = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.142, 0.146, 0.015, 22)), matVelvetDeep);
  vialVelvet.position.y = 0.018;

  const chaliceCradleGeo = makeSafeLathe([
    [0.002, 0.022],
    [0.088, 0.022],
    [0.072, 0.044],
    [0.034, 0.072],
    [0.048, 0.105],
    [0.028, 0.132],
    [0.086, 0.168],
    [0.114, 0.198],
    [0.102, 0.206],
    [0.068, 0.172],
  ], 22);
  const chaliceCradle = new THREE.Mesh(chaliceCradleGeo, matGold);
  const cradleRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.110, 0.0085, 8, 22)), matGold);
  cradleRing.rotation.x = Math.PI * 0.5;
  cradleRing.position.y = 0.20;
  vialPedestalGroup.add(vialTray, vialVelvet, chaliceCradle, cradleRing);

  // 4 支精雕花丝卷草金爪优雅托抱秘药瓶底腹
  for (let p = 0; p < 4; p++) {
    const a = (p / 4) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    const prongCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.065, 0.165, sa * 0.065),
      new THREE.Vector3(ca * 0.125, 0.215, sa * 0.125),
      new THREE.Vector3(ca * 0.132, 0.275, sa * 0.132),
      new THREE.Vector3(ca * 0.110, 0.305, sa * 0.110),
    ]);
    vialPedestalGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(prongCurve, 12, 0.008, 7, false)), matGold));
  }

  // 仅在 [E] 互动时柔现的草药翠绿符文环（闲置 opacity = 0，无绿光圈污染桌面）
  const vialRuneRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const vialRuneRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.145, 0.185, 24)), vialRuneRingMat);
  vialRuneRing.rotation.x = -Math.PI * 0.5;
  vialRuneRing.position.y = 0.030;
  vialPedestalGroup.add(vialRuneRing);

  // 可浮升微旋的巴洛克翡翠圣晶秘药瓶主体（24 段 Lathe 晶瓶 + 内腔翡翠流光圣液 + 雕花金颈与双耳 + 切面金晶塞）
  const vialFloatGroup = new THREE.Group();
  vialFloatGroup.position.y = 0.195;
  vialPedestalGroup.add(vialFloatGroup);

  const vialLiquidMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.72,
    roughness: 0.14,
    metalness: 0.12,
  }));
  const vialLiquidGeo = makeSafeLathe([
    [0.002, 0.022],
    [0.056, 0.035],
    [0.092, 0.088],
    [0.096, 0.135],
    [0.072, 0.175],
    [0.002, 0.180],
  ], 22);
  const vialLiquidCore = new THREE.Mesh(vialLiquidGeo, vialLiquidMat);

  const vialAmberBand = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.118, 0.0075, 8, 24)),
    matGold
  );
  vialAmberBand.rotation.x = Math.PI * 0.5;
  vialAmberBand.position.y = 0.125;

  const vialGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xd8faec,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.32,
    envMapIntensity: 1.4,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  }));
  const vialBottleGeo = makeSafeLathe([
    [0.002, 0.0],
    [0.048, 0.006],
    [0.072, 0.026],
    [0.108, 0.078],
    [0.116, 0.130],
    [0.092, 0.182],
    [0.042, 0.218],
    [0.036, 0.255],
    [0.052, 0.272],
    [0.044, 0.280],
  ], 24);
  const vialBottle = new THREE.Mesh(vialBottleGeo, vialGlassMat);

  // 雕花鎏金肩环、双耳卷草提柄与切面晶钻瓶塞
  const vialNeck = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.046, 0.009, 8, 18)), matGold);
  vialNeck.rotation.x = Math.PI * 0.5;
  vialNeck.position.y = 0.224;
  const vialCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.0085, 8, 18)), matGold);
  vialCollar.rotation.x = Math.PI * 0.5;
  vialCollar.position.y = 0.274;
  for (const side of [-1, 1]) {
    const earCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.042, 0.245, 0),
      new THREE.Vector3(side * 0.125, 0.235, 0),
      new THREE.Vector3(side * 0.132, 0.165, 0),
      new THREE.Vector3(side * 0.108, 0.132, 0),
    ]);
    vialFloatGroup.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(earCurve, 12, 0.007, 7, false)), matGold));
  }
  const vialStopperGeo = makeSafeLathe([
    [0.002, 0.0],
    [0.026, 0.012],
    [0.046, 0.042],
    [0.032, 0.074],
    [0.002, 0.096],
  ], 12);
  const vialStopper = new THREE.Mesh(
    vialStopperGeo,
    tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xd97706,
      emissiveIntensity: 0.42,
      roughness: 0.16,
      metalness: 0.65,
    }))
  );
  vialStopper.position.y = 0.276;

  const vialHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x34d399,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const vialHalo = new THREE.Sprite(vialHaloMat);
  vialHalo.position.y = 0.14;
  vialHalo.scale.set(0.36, 0.36, 1);

  vialFloatGroup.add(vialLiquidCore, vialAmberBand, vialBottle, vialNeck, vialCollar, vialStopper, vialHalo);

  const vialLight = new THREE.PointLight(0x34d399, 0.55, 4.2, 1.8);
  vialLight.position.set(0, 0.42, 0.22);
  vialPedestalGroup.add(vialLight);

  // 2.7 满桌精雕宴席道具矩阵（12套镀金骨瓷餐具 + 双层斜折口袋丝缎折巾 + Lathe 水晶郁金香酒杯 + 精雕银刀叉）
  // 严格按平面 CAD 净距排布：后排席位 z = -1.97（前缘止于 -1.795），与中轴陈列区净距 >= 0.10m 零互插！
  const chargerPlateGeo = makeSafeLathe([
    [0.004, 0.0], [0.130, 0.0], [0.168, 0.012], [0.176, 0.018], [0.136, 0.010], [0.004, 0.007],
  ], 22);
  const plateGeo = makeSafeLathe([
    [0.004, 0.0], [0.095, 0.0], [0.134, 0.019], [0.142, 0.023], [0.106, 0.013], [0.004, 0.011],
  ], 20);
  const goldRimGeo = tracker.geo(new THREE.TorusGeometry(0.140, 0.0075, 6, 22));
  const knifeHandleGeo = tracker.geo(new THREE.BoxGeometry(0.013, 0.008, 0.095));
  const knifeBladeGeo = tracker.geo(new THREE.BoxGeometry(0.011, 0.004, 0.115));
  const forkTineGeo = tracker.geo(new THREE.BoxGeometry(0.0035, 0.0035, 0.048));
  const spoonBowlGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 6));

  // 立体双层斜折口袋餐巾几何体（彻底取代扁平砖块！）
  const napkinBaseShape = new THREE.Shape();
  napkinBaseShape.moveTo(-0.060, -0.046);
  napkinBaseShape.lineTo(0.060, -0.046);
  napkinBaseShape.quadraticCurveTo(0.068, -0.046, 0.068, -0.036);
  napkinBaseShape.lineTo(0.068, 0.036);
  napkinBaseShape.quadraticCurveTo(0.068, 0.046, 0.060, 0.046);
  napkinBaseShape.lineTo(-0.060, 0.046);
  napkinBaseShape.quadraticCurveTo(-0.068, 0.046, -0.068, 0.036);
  napkinBaseShape.lineTo(-0.068, -0.036);
  napkinBaseShape.quadraticCurveTo(-0.068, -0.046, -0.060, -0.046);
  napkinBaseShape.closePath();
  const napkinBaseGeo = tracker.geo(new THREE.ExtrudeGeometry(napkinBaseShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 8,
  }));
  napkinBaseGeo.rotateX(Math.PI * 0.5);

  const napkinFlapShape = new THREE.Shape();
  napkinFlapShape.moveTo(-0.056, -0.038);
  napkinFlapShape.lineTo(0.056, -0.038);
  napkinFlapShape.lineTo(0.056, 0.006);
  napkinFlapShape.lineTo(-0.056, 0.032);
  napkinFlapShape.closePath();
  const napkinFlapGeo = tracker.geo(new THREE.ExtrudeGeometry(napkinFlapShape, {
    depth: 0.007,
    bevelEnabled: true,
    bevelThickness: 0.0035,
    bevelSize: 0.0035,
    bevelSegments: 2,
  }));
  napkinFlapGeo.rotateX(Math.PI * 0.5);

  const napkinRingGeo = tracker.geo(new THREE.TorusGeometry(0.028, 0.0048, 8, 18));
  // Lathe 郁金香水晶高脚红酒杯（修长法式杯型，高 19.5cm、杯肚纤盈优雅）
  const gobletCrystalGeo = makeSafeLathe([
    [0.036, 0.0], [0.036, 0.006], [0.010, 0.013], [0.0055, 0.048],
    [0.009, 0.092], [0.040, 0.132], [0.042, 0.168], [0.034, 0.195],
  ], 16);
  const wineFillGeo = makeSafeLathe([
    [0.004, 0.106], [0.033, 0.130], [0.035, 0.154], [0.004, 0.154],
  ], 14);

  function addPlaceSetting(wx, wz, rotY = 0, baseY = CLOTH_TOP_Y, isHead = false) {
    const pg = new THREE.Group();
    pg.name = 'dining_place_setting';
    const charger = new THREE.Mesh(chargerPlateGeo, matGold);
    charger.position.y = 0.002;
    const plate = new THREE.Mesh(plateGeo, matPorcelain);
    plate.position.y = 0.011;
    const gRim = new THREE.Mesh(goldRimGeo, matGold);
    gRim.rotation.x = Math.PI * 0.5;
    gRim.position.y = 0.032;

    // 主位/宾位坐落于中轴皇家蓝桌旗（宽 0.448m）上，略微收拢刀叉勺至 ±0.212m 内，100% 稳坐桌旗零悬边零下陷
    const forkX = isHead ? -0.186 : -0.205;
    const knifeX = isHead ? 0.186 : 0.205;
    const spoonX = isHead ? 0.212 : 0.242;
    const gobX = isHead ? 0.174 : 0.182;

    // 精雕纯银餐叉（三齿叉头 + 雕花柄）
    const forkHandle = new THREE.Mesh(knifeHandleGeo, matSilver);
    forkHandle.position.set(forkX, 0.007, 0.042);
    const forkNeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.019, 0.004, 0.022)), matSilver);
    forkNeck.position.set(forkX, 0.007, -0.018);
    [-0.007, 0, 0.007].forEach((tx) => {
      const tine = new THREE.Mesh(forkTineGeo, matSilver);
      tine.position.set(forkX + tx, 0.007, -0.052);
      pg.add(tine);
    });

    // 精雕纯银餐刀 + 甜品银勺
    const knifeHandle = new THREE.Mesh(knifeHandleGeo, matSilver);
    knifeHandle.position.set(knifeX, 0.007, 0.048);
    const knifeBlade = new THREE.Mesh(knifeBladeGeo, matSilver);
    knifeBlade.position.set(knifeX, 0.007, -0.052);
    const spoonHandle = new THREE.Mesh(knifeHandleGeo, matSilver);
    spoonHandle.scale.set(0.74, 0.74, 0.78);
    spoonHandle.position.set(spoonX, 0.006, 0.036);
    const spoonBowl = new THREE.Mesh(spoonBowlGeo, matSilver);
    spoonBowl.scale.set(0.88, 0.35, 1.5);
    spoonBowl.position.set(spoonX, 0.008, -0.022);

    // 立体双层斜折口袋丝缎餐巾 + 鎏金雕花餐巾环（落于骨瓷餐盘中央）
    const napBase = new THREE.Mesh(napkinBaseGeo, matSilkCloth);
    napBase.position.set(0, 0.034, 0);
    const napFlap = new THREE.Mesh(napkinFlapGeo, matSilkCloth);
    napFlap.position.set(0.003, 0.045, -0.004);
    napFlap.rotation.z = -0.08;
    const napPiping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.114, 0.003, 0.006)), matGold);
    napPiping.position.set(0.002, 0.047, 0.015);
    napPiping.rotation.y = 0.22;
    const napRing = new THREE.Mesh(napkinRingGeo, matGold);
    napRing.rotation.y = Math.PI * 0.5;
    napRing.scale.set(1.22, 0.52, 1.0);
    napRing.position.set(0, 0.036, 0);

    // Lathe 郁金香水晶高脚酒杯与紫红葡萄酿（置于餐盘右后侧，严守纵深界限）
    const gob = new THREE.Group();
    gob.position.set(gobX, 0, -0.140);
    const glassMesh = new THREE.Mesh(gobletCrystalGeo, matCrystal);
    const wine = new THREE.Mesh(wineFillGeo, matWine);
    gob.add(glassMesh, wine);

    pg.add(charger, plate, gRim, forkHandle, forkNeck, knifeHandle, knifeBlade, spoonHandle, spoonBowl, napBase, napFlap, napPiping, napRing, gob);
    pg.position.set(wx, baseY, wz);
    pg.rotation.y = rotY;
    group.add(pg);
  }

  // 后排 10 席（z = TABLE_CZ - 0.49，稳坐白色桌布 CLOTH_TOP_Y）+ 西主位 (-5.88, TABLE_CZ) 与东宾位 (+6.48, TABLE_CZ) 稳坐中轴皇家蓝桌旗 RUNNER_TOP_Y
  backChairXs.forEach((cx) => addPlaceSetting(cx, TABLE_CZ - 0.49, 0, CLOTH_TOP_Y, false));
  addPlaceSetting(-5.88, TABLE_CZ, Math.PI * 0.5, RUNNER_TOP_Y, true);
  addPlaceSetting(6.48, TABLE_CZ, -Math.PI * 0.5, RUNNER_TOP_Y, true);

  // 主位旁精致增补：24段 Lathe 鹅颈水晶红酒醒酒器（Decanter，彻底淘汰球+圆柱拼接！）+ 鎏金火漆《药神的宴会》羊皮纸请柬卷轴
  const decanterGroup = new THREE.Group();
  decanterGroup.name = 'dining_west_decanter';
  decanterGroup.position.set(-4.64, CLOTH_TOP_Y, TABLE_CZ + 0.52);
  const decFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.058, 0.064, 0.010, 20)), matGold);
  decFoot.position.y = 0.005;
  const decBodyGeo = makeSafeLathe([
    [0.002, 0.010],
    [0.056, 0.010],
    [0.088, 0.042],
    [0.092, 0.082],
    [0.068, 0.125],
    [0.026, 0.165],
    [0.021, 0.220],
    [0.032, 0.244],
    [0.027, 0.248],
  ], 24);
  const decBody = new THREE.Mesh(decBodyGeo, matCrystal);
  const decWineGeo = makeSafeLathe([
    [0.002, 0.018],
    [0.052, 0.018],
    [0.080, 0.046],
    [0.083, 0.078],
    [0.064, 0.102],
    [0.002, 0.104],
  ], 20);
  const decWine = new THREE.Mesh(decWineGeo, matWine);
  const decNeckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.025, 0.0045, 8, 18)), matGold);
  decNeckRing.rotation.x = Math.PI * 0.5;
  decNeckRing.position.y = 0.185;
  const decStopper = new THREE.Mesh(
    makeSafeLathe([
      [0.002, 0.0], [0.014, 0.008], [0.024, 0.024], [0.016, 0.042], [0.002, 0.052],
    ], 12),
    matGold
  );
  decStopper.position.y = 0.244;
  decanterGroup.add(decFoot, decBody, decWine, decNeckRing, decStopper);
  group.add(decanterGroup);

  const inviteGroup = new THREE.Group();
  inviteGroup.name = 'dining_banquet_invite';
  inviteGroup.position.set(-5.42, CLOTH_TOP_Y + 0.005, TABLE_CZ + 0.54);
  inviteGroup.rotation.y = 0.24;
  const parchmentMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7ecd2, roughness: 0.78 }));
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0x3f0808,
    emissiveIntensity: 0.22,
    roughness: 0.38,
  }));
  const scrollBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.009, 0.155)), parchmentMat);
  const scrollRoll = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.165, 10)), parchmentMat);
  scrollRoll.rotation.x = Math.PI * 0.5;
  scrollRoll.position.set(-0.11, 0.011, 0);
  const waxSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.022, 0.010, 12)), waxSealMat);
  waxSeal.position.set(0.032, 0.008, 0.016);
  inviteGroup.add(scrollBody, scrollRoll, waxSeal);
  group.add(inviteGroup);

  // 3 座精雕 Lathe 银质宫廷覆菜钟罩（真实法式精致直径 37cm，托盘外径 0.186m，稳坐中轴皇家蓝桌旗 z = TABLE_CZ + 0.02，零穿模！）
  const clocheCenters = [-2.36, 0.74, 3.28];
  const clocheZ = TABLE_CZ + 0.02;
  const clocheLids = [];
  const clochePlatterGeo = makeSafeLathe([
    [0.004, 0.0],
    [0.142, 0.0],
    [0.176, 0.013],
    [0.186, 0.020],
    [0.178, 0.023],
    [0.146, 0.010],
    [0.004, 0.010],
  ], 28);
  const clocheRimGeo = tracker.geo(new THREE.TorusGeometry(0.183, 0.0055, 8, 28));
  const clocheDomeGeo = makeSafeLathe([
    [0.146, 0.0],
    [0.150, 0.018],
    [0.138, 0.068],
    [0.112, 0.118],
    [0.072, 0.156],
    [0.028, 0.174],
    [0.004, 0.178],
  ], 28);
  const clocheDomeBandGeo = tracker.geo(new THREE.TorusGeometry(0.148, 0.0048, 8, 28));
  const clocheCrownBaseGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.024, 0.016, 12));
  const clocheHandleRingGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.0055, 8, 18));

  clocheCenters.forEach((cx, idx) => {
    const cg = new THREE.Group();
    cg.name = `dining_cloche_${idx}`;
    cg.position.set(cx, RUNNER_TOP_Y, clocheZ);
    const platter = new THREE.Mesh(clochePlatterGeo, matSilver);
    const platterRim = new THREE.Mesh(clocheRimGeo, matGold);
    platterRim.rotation.x = Math.PI * 0.5;
    platterRim.position.y = 0.022;

    const lidGroup = new THREE.Group();
    lidGroup.position.y = 0.022;
    const dome = new THREE.Mesh(clocheDomeGeo, matSilver);
    const domeBand = new THREE.Mesh(clocheDomeBandGeo, matGold);
    domeBand.rotation.x = Math.PI * 0.5;
    domeBand.position.y = 0.013;
    const crownBase = new THREE.Mesh(clocheCrownBaseGeo, matGold);
    crownBase.position.y = 0.186;
    const handleRing = new THREE.Mesh(clocheHandleRingGeo, matGold);
    handleRing.position.y = 0.212;
    lidGroup.add(dome, domeBand, crownBase, handleRing);
    cg.add(platter, platterRim, lidGroup);
    group.add(cg);
    clocheLids.push({ group: lidGroup, worldX: cx, worldY: RUNNER_TOP_Y + 0.22, worldZ: clocheZ });
  });

  // 3 组立体 3D 宫廷果碗（保留 centerBowlGeo 尺寸供 props.js 探针无缝升级为华贵镀金雕花丰饶果盘，同时自身亦 100% 立体水果零纸片草叶！）
  const roseLeafMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b6e4c, roughness: 0.62, side: THREE.DoubleSide }));
  const centerBowlGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.09, 0.12, 16));
  const fallbackGrapeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5b216e, roughness: 0.28, metalness: 0.04 }));
  const fallbackPeachMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf4a582, roughness: 0.44 }));
  const fallbackPearMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd9c26b, roughness: 0.38 }));
  const fallbackGrapeGeo = tracker.geo(new THREE.SphereGeometry(0.019, 8, 7));
  const fallbackPeachGeo = tracker.geo(new THREE.SphereGeometry(0.042, 12, 10));
  const fallbackPearGeo = makeSafeLathe([
    [0.002, 0.0], [0.036, 0.014], [0.040, 0.038], [0.025, 0.072], [0.018, 0.095], [0.002, 0.105],
  ], 12);

  [[-5.10, TABLE_CZ + 0.06], [-0.22, TABLE_CZ + 0.06], [5.42, TABLE_CZ + 0.04]].forEach(([fx, fz], idx) => {
    const fg = new THREE.Group();
    fg.name = `dining_center_fruit_bowl_${idx}`;
    fg.position.set(fx, RUNNER_TOP_Y, fz);
    const bowl = new THREE.Mesh(centerBowlGeo, matGold);
    bowl.position.y = 0.06;
    fg.add(bowl);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + idx * 0.8;
      const peach = new THREE.Mesh(fallbackPeachGeo, fallbackPeachMat);
      peach.position.set(Math.cos(a) * 0.055, 0.135, Math.sin(a) * 0.055);
      fg.add(peach);
    }
    const pear = new THREE.Mesh(fallbackPearGeo, fallbackPearMat);
    pear.position.set(0.01, 0.125, -0.01);
    pear.rotation.z = 0.18;
    fg.add(pear);
    for (let g = 0; g < 8; g++) {
      const a = (g / 8) * Math.PI * 2;
      const gr = new THREE.Mesh(fallbackGrapeGeo, fallbackGrapeMat);
      gr.position.set(Math.cos(a) * 0.088, 0.125 + (g % 2) * 0.018, Math.sin(a) * 0.088);
      fg.add(gr);
    }
    group.add(fg);
  });

  // 2 座 3A 贵族三层下午茶甜点架（香槟金车花中柱与雕花提环 + 荷叶弧边金边雪瓷盘 + 立体夹心马卡龙/挤花奶油泡芙/树莓/巧克力甘纳许挞，两座完全差异化配色与旋转角！）
  const standSpindleGeo = makeSafeLathe([
    [0.002, 0.0],
    [0.086, 0.0],
    [0.082, 0.016],
    [0.044, 0.036],
    [0.018, 0.068],
    [0.026, 0.115],
    [0.014, 0.195],
    [0.024, 0.235],
    [0.013, 0.325],
    [0.022, 0.365],
    [0.012, 0.435],
    [0.002, 0.445],
  ], 16);
  const standHandleGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.006, 8, 20));
  const standTierGeos = [0.172, 0.132, 0.090].map((r) => makeSafeLathe([
    [0.004, 0.0],
    [r * 0.72, 0.0],
    [r * 0.94, 0.012],
    [r, 0.022],
    [r * 0.96, 0.024],
    [r * 0.74, 0.009],
    [0.004, 0.009],
  ], 24));
  const standRimGeos = [0.170, 0.130, 0.088].map((r) => tracker.geo(new THREE.TorusGeometry(r, 0.0042, 6, 26)));

  // 精致法式甜点几何体：双片夹心马卡龙、挤花奶油泡芙、树莓/蓝莓、巧克力甘纳许挞、顶层小蛋糕
  const macShellGeo = tracker.geo(new THREE.SphereGeometry(0.022, 12, 8));
  const macFillGeo = tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.008, 12));
  const tartShellGeo = makeSafeLathe([
    [0.002, 0.0], [0.024, 0.0], [0.030, 0.016], [0.026, 0.018], [0.020, 0.006], [0.002, 0.006],
  ], 14);
  const tartFillGeo = tracker.geo(new THREE.CylinderGeometry(0.025, 0.023, 0.009, 14));
  const creamSwirlGeo = makeSafeLathe([
    [0.002, 0.0], [0.020, 0.003], [0.017, 0.012], [0.012, 0.021], [0.005, 0.029], [0.002, 0.034],
  ], 12);
  const berryGeo = tracker.geo(new THREE.SphereGeometry(0.009, 8, 7));
  const miniCakeGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, 0.032, 16));
  const chocoCurlGeo = tracker.geo(new THREE.BoxGeometry(0.024, 0.018, 0.004));

  const pastryMats = {
    cream: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfff8ee, roughness: 0.56 })),
    crust: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc98b44, roughness: 0.64 })),
    ganache: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b1b12, roughness: 0.22, metalness: 0.06 })),
    raspberry: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb91c3c, roughness: 0.36 })),
    blueberry: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x26356b, roughness: 0.34 })),
    roseMac: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf497a9, roughness: 0.38 })),
    pistachioMac: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9ec79b, roughness: 0.40 })),
    vanillaMac: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf5e8c8, roughness: 0.38 })),
    lemonMac: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf3d274, roughness: 0.36 })),
    iceBlueMac: tracker.mat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.38 })),
    caramel: tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc87a2a, roughness: 0.24, metalness: 0.05 })),
  };

  function makeDualMacaron(shellMat, fillMat) {
    const mg = new THREE.Group();
    const bot = new THREE.Mesh(macShellGeo, shellMat);
    bot.scale.set(1.0, 0.42, 1.0);
    bot.position.y = 0.007;
    const fill = new THREE.Mesh(macFillGeo, fillMat);
    fill.position.y = 0.014;
    const top = new THREE.Mesh(macShellGeo, shellMat);
    top.scale.set(1.0, 0.45, 1.0);
    top.position.y = 0.021;
    mg.add(bot, fill, top);
    return mg;
  }

  function makeFrenchTart(fillMat, berryMat, withCream = true) {
    const fg = new THREE.Group();
    fg.add(new THREE.Mesh(tartShellGeo, pastryMats.crust));
    const fill = new THREE.Mesh(tartFillGeo, fillMat);
    fill.position.y = 0.011;
    fg.add(fill);
    if (withCream) {
      const cr = new THREE.Mesh(creamSwirlGeo, pastryMats.cream);
      cr.position.y = 0.015;
      fg.add(cr);
    }
    const b1 = new THREE.Mesh(berryGeo, berryMat);
    b1.position.set(0.005, withCream ? 0.043 : 0.021, 0.003);
    const b2 = new THREE.Mesh(berryGeo, berryMat);
    b2.scale.setScalar(0.82);
    b2.position.set(-0.008, withCream ? 0.032 : 0.020, -0.006);
    fg.add(b1, b2);
    return fg;
  }

  const dessertStandSpecs = [
    { x: -1.66, z: TABLE_CZ + 0.44, rotY: 0.35, theme: 'berry_cream' },
    { x: 2.46, z: TABLE_CZ + 0.44, rotY: -0.58, theme: 'choco_citrus' },
  ];

  dessertStandSpecs.forEach((ds, idx) => {
    const tg = new THREE.Group();
    tg.name = `dining_dessert_stand_${idx}`;
    // 严格坐落于白色丝缎桌布（CLOTH_TOP_Y = 0.798m），等比精致校准至 0.40m 高，零悬空、零跨缝、零穿模！
    tg.position.set(ds.x, CLOTH_TOP_Y, ds.z);
    tg.rotation.y = ds.rotY;
    tg.scale.setScalar(0.86);

    const spindle = new THREE.Mesh(standSpindleGeo, matGold);
    const handle = new THREE.Mesh(standHandleGeo, matGold);
    handle.position.y = 0.472;
    handle.scale.set(0.88, 1.18, 1.0);
    tg.add(spindle, handle);

    if (typeof H?.createContactShadowDecal === 'function') {
      tg.add(H.createContactShadowDecal(tracker, { w: 0.32, d: 0.32, opacity: 0.28, y: 0.003 }));
    }

    const tierYs = [0.068, 0.215, 0.345];
    const tierRadii = [0.172, 0.132, 0.090];
    const isBerry = ds.theme === 'berry_cream';
    const macPal = isBerry
      ? [pastryMats.roseMac, pastryMats.vanillaMac, pastryMats.pistachioMac]
      : [pastryMats.lemonMac, pastryMats.iceBlueMac, pastryMats.caramel];

    tierRadii.forEach((r, ti) => {
      const ty = tierYs[ti];
      const plate = new THREE.Mesh(standTierGeos[ti], matPorcelain);
      plate.position.y = ty;
      const rim = new THREE.Mesh(standRimGeos[ti], matGold);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = ty + 0.023;
      tg.add(plate, rim);

      const surfaceY = ty + 0.011;
      if (ti === 0) {
        // 底层：5 枚精致法式果挞/奶油泡芙与黑巧甘纳许挞交错陈列
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 + (isBerry ? 0.15 : 0.45);
          const tart = isBerry
            ? makeFrenchTart(k % 2 === 0 ? pastryMats.cream : pastryMats.caramel, pastryMats.raspberry, true)
            : makeFrenchTart(k % 2 === 0 ? pastryMats.ganache : pastryMats.caramel, k % 2 === 0 ? pastryMats.blueberry : pastryMats.raspberry, k % 2 === 1);
          tart.position.set(Math.cos(a) * (r * 0.62), surfaceY, Math.sin(a) * (r * 0.62));
          tart.rotation.y = a;
          tg.add(tart);
        }
      } else if (ti === 1) {
        // 中层：5 枚双片夹心法式马卡龙（倾斜/平放差异化，色彩清新高级）
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 + (isBerry ? 0.35 : -0.2);
          const mac = makeDualMacaron(macPal[k % macPal.length], isBerry ? pastryMats.cream : pastryMats.ganache);
          mac.position.set(Math.cos(a) * (r * 0.58), surfaceY, Math.sin(a) * (r * 0.58));
          mac.rotation.set(k % 2 === 0 ? 0.14 : 0.0, a, k % 2 === 1 ? -0.10 : 0.0);
          tg.add(mac);
        }
      } else {
        // 顶层：精致双份招牌小蛋糕 + 挤花奶油与树莓/金箔巧克力片
        for (let k = 0; k < 2; k++) {
          const a = k * Math.PI + 0.55;
          const cg = new THREE.Group();
          const base = new THREE.Mesh(miniCakeGeo, isBerry ? pastryMats.cream : pastryMats.ganache);
          base.position.y = 0.016;
          const swirl = new THREE.Mesh(creamSwirlGeo, isBerry ? pastryMats.cream : pastryMats.caramel);
          swirl.position.y = 0.032;
          const topBerry = new THREE.Mesh(berryGeo, isBerry ? pastryMats.raspberry : pastryMats.blueberry);
          topBerry.position.set(0.004, 0.060, 0.002);
          const flake = new THREE.Mesh(chocoCurlGeo, isBerry ? matGold : pastryMats.ganache);
          flake.position.set(-0.012, 0.044, 0);
          flake.rotation.set(0.25, 0.4, -0.35);
          cg.add(base, swirl, topBerry, flake);
          cg.position.set(Math.cos(a) * 0.046, surfaceY, Math.sin(a) * 0.046);
          tg.add(cg);
        }
      }
    });
    group.add(tg);
  });

  // 餐桌东端纯银摇铃（微交互 #3 真实摇摆震颤对象，LatheGeometry 精车喇叭钟身，校准至 15cm 优雅法式餐铃尺度！）
  const silverBellPivot = new THREE.Group();
  silverBellPivot.name = 'dining_silver_bell';
  silverBellPivot.position.set(5.94, CLOTH_TOP_Y, TABLE_CZ + 0.54);
  const bellCoaster = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.074, 0.010, 20)), matGold);
  bellCoaster.position.y = 0.005;
  silverBellPivot.add(bellCoaster);

  const silverBellBody = new THREE.Group();
  silverBellBody.position.y = 0.011;
  const bellCupGeo = makeSafeLathe([
    [0.052, 0.0],
    [0.054, 0.008],
    [0.044, 0.024],
    [0.032, 0.048],
    [0.020, 0.066],
    [0.012, 0.076],
    [0.004, 0.080],
  ], 20);
  const bellCup = new THREE.Mesh(bellCupGeo, matSilver);
  const bellLip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.0055, 8, 20)), matGold);
  bellLip.rotation.x = Math.PI * 0.5;
  bellLip.position.y = 0.004;
  const bellHandleGeo = makeSafeLathe([
    [0.004, 0.078],
    [0.012, 0.084],
    [0.009, 0.106],
    [0.013, 0.128],
    [0.009, 0.144],
    [0.004, 0.148],
  ], 12);
  const bellHandle = new THREE.Mesh(bellHandleGeo, matMahogany);
  const bellTopGem = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.013, 10, 8)), matGold);
  bellTopGem.position.y = 0.154;
  silverBellBody.add(bellCup, bellLip, bellHandle, bellTopGem);
  silverBellPivot.add(silverBellBody);
  group.add(silverBellPivot);

  // 2.8 东侧百年红木银器酒柜（x = 10.6, z = BACK_Z + 0.76 = -4.34 净避护墙腰线，全 Lathe 精车陈酒/高壶/浮雕纪念银盘！）
  const cabinetGroup = new THREE.Group();
  cabinetGroup.position.set(10.6, 0, BACK_Z + 0.76);
  group.add(cabinetGroup);

  const cabW = 2.65;
  const cabH = 4.35;
  const cabD = 0.74;
  // 柜体背板、顶底板、两侧板与下层木柜（加底座收口脚线与黄铜拉手）
  const cabBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cabW, cabH, 0.1)), matMahoganyDark);
  cabBack.position.set(0, cabH * 0.5, -cabD * 0.5 + 0.05);
  const cabPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cabW + 0.18, 0.12, cabD + 0.08)), matMahoganyDark);
  cabPlinth.position.set(0, 0.06, 0.02);
  const cabBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cabW + 0.12, 1.28, cabD)), matMahogany);
  cabBase.position.set(0, 0.74, 0);
  const cabCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cabW + 0.26, 0.28, cabD + 0.16)), matMahogany);
  cabCrown.position.set(0, cabH + 0.12, 0.04);
  const cabGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cabW + 0.28, 0.06, cabD + 0.18)), matGold);
  cabGoldTrim.position.set(0, cabH - 0.02, 0.05);
  cabinetGroup.add(cabBack, cabPlinth, cabBase, cabCrown, cabGoldTrim);

  [-1, 1].forEach((side) => {
    const sideWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, cabH - 1.38, cabD)), matMahogany);
    sideWall.position.set(side * (cabW * 0.5 - 0.06), 1.38 + (cabH - 1.38) * 0.5, 0);
    const lowerTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cabW * 0.42, 0.9, 0.04)), matGold);
    lowerTrim.position.set(side * (cabW * 0.24), 0.74, cabD * 0.5 + 0.02);
    const lowerPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(cabW * 0.36, 0.8, 0.05)), matMahoganyDark);
    lowerPanel.position.set(side * (cabW * 0.24), 0.74, cabD * 0.5 + 0.03);
    const lowerKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 8, 8)), matGold);
    lowerKnob.position.set(side * 0.14, 0.78, cabD * 0.5 + 0.075);
    cabinetGroup.add(sideWall, lowerTrim, lowerPanel, lowerKnob);
  });

  // 3 层展示隔板 + 真实尺度精车银壶、鎏金浮雕大盘、北境冰酿陈酒瓶
  const shelfYs = [1.42, 2.38, 3.34];
  const cabinetShinyItems = [];
  const iceWineMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.18,
    clearcoat: 1.0,
  }));
  const vintageWineMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0x065f46,
    emissive: 0x064e3b,
    emissiveIntensity: 0.28,
    roughness: 0.14,
    metalness: 0.12,
  }));
  const cabSilverMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0xfff5db,
    emissiveIntensity: 0.08,
    roughness: 0.14,
    metalness: 0.96,
  }));
  const cabGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf2d07b,
    emissive: 0xffd578,
    emissiveIntensity: 0.08,
    roughness: 0.2,
    metalness: 0.92,
  }));
  cabinetShinyItems.push(cabSilverMat, cabGoldMat, iceWineMat);

  const cabShelfGeo = tracker.geo(new THREE.BoxGeometry(cabW - 0.22, 0.06, cabD - 0.16));
  // 真实 34cm 收肩长颈葡萄酒瓶 LatheGeometry
  const cabBottleGeo = makeSafeLathe([
    [0.002, 0.0], [0.044, 0.0], [0.046, 0.185], [0.040, 0.225],
    [0.018, 0.258], [0.017, 0.325], [0.021, 0.336], [0.016, 0.342],
  ], 16);
  const bottleFoilGeo = tracker.geo(new THREE.CylinderGeometry(0.0185, 0.019, 0.056, 12));
  // 巴洛克精车银壶 LatheGeometry + 鹅颈嘴 + S形弯柄
  const cabEwerGeo = makeSafeLathe([
    [0.002, 0.0], [0.068, 0.0], [0.056, 0.024], [0.032, 0.058],
    [0.095, 0.145], [0.102, 0.205], [0.062, 0.265], [0.046, 0.305],
    [0.064, 0.335], [0.056, 0.342],
  ], 20);
  const ewerHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.052, 0.31, 0),
    new THREE.Vector3(0.132, 0.30, 0),
    new THREE.Vector3(0.145, 0.21, 0),
    new THREE.Vector3(0.092, 0.14, 0),
  ]);
  const ewerHandleGeo = tracker.geo(new THREE.TubeGeometry(ewerHandleCurve, 14, 0.011, 8, false));
  const ewerSpoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.088, 0.16, 0),
    new THREE.Vector3(-0.142, 0.21, 0),
    new THREE.Vector3(-0.156, 0.30, 0),
    new THREE.Vector3(-0.175, 0.33, 0),
  ]);
  const ewerSpoutGeo = tracker.geo(new THREE.TubeGeometry(ewerSpoutCurve, 14, 0.012, 8, false));
  // 凹碟雕花纪念大银盘 LatheGeometry（直径 44cm + 木托架）
  const cabDishGeo = makeSafeLathe([
    [0.004, 0.0], [0.135, 0.0], [0.195, 0.022], [0.220, 0.032],
    [0.212, 0.036], [0.145, 0.014], [0.004, 0.014],
  ], 26);
  const dishStandGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.035, 0.06));

  shelfYs.forEach((sy, sIdx) => {
    const shelf = new THREE.Mesh(cabShelfGeo, matMahogany);
    shelf.position.set(0, sy, -0.02);
    cabinetGroup.add(shelf);
    const shelfTopY = sy + 0.03;

    if (sIdx === 0) {
      // 底层：北境冰酿与祖母绿年份陈酒瓶列阵（精车收肩长颈瓶，坐实隔板零悬浮）
      for (let b = 0; b < 6; b++) {
        const bx = -0.92 + b * 0.37;
        const bz = -0.03 + (b % 2) * 0.07;
        const bMat = b % 2 === 0 ? iceWineMat : vintageWineMat;
        const bottle = new THREE.Mesh(cabBottleGeo, bMat);
        bottle.position.set(bx, shelfTopY, bz);
        const foil = new THREE.Mesh(bottleFoilGeo, matGold);
        foil.position.set(bx, shelfTopY + 0.306, bz);
        cabinetGroup.add(bottle, foil);
      }
    } else if (sIdx === 1) {
      // 中层：巴洛克纯银与鎏金高壶（鹅颈壶嘴 + S 弯柄，坐实隔板）
      [-0.72, 0.0, 0.72].forEach((px, pIdx) => {
        const sc = pIdx === 1 ? 1.12 : 0.96;
        const pMat = pIdx === 1 ? cabGoldMat : cabSilverMat;
        const eg = new THREE.Group();
        eg.position.set(px, shelfTopY, 0.02);
        eg.scale.setScalar(sc);
        eg.add(
          new THREE.Mesh(cabEwerGeo, pMat),
          new THREE.Mesh(ewerHandleGeo, pMat),
          new THREE.Mesh(ewerSpoutGeo, pMat)
        );
        cabinetGroup.add(eg);
      });
    } else {
      // 顶层：立式凹面鎏金浮雕纪念大银盘（配底座托架稳立隔板，零悬空）
      [-0.72, 0.0, 0.72].forEach((dx, dIdx) => {
        const stand = new THREE.Mesh(dishStandGeo, matMahoganyDark);
        stand.position.set(dx, shelfTopY + 0.017, -0.05);
        const dish = new THREE.Mesh(cabDishGeo, dIdx === 1 ? cabGoldMat : cabSilverMat);
        dish.rotation.x = Math.PI * 0.44;
        dish.position.set(dx, shelfTopY + 0.215, -0.08);
        const dishRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.215, 0.006, 6, 26)), dIdx === 1 ? cabSilverMat : cabGoldMat);
        dishRim.rotation.x = Math.PI * 0.94;
        dishRim.position.set(dx, shelfTopY + 0.218, -0.048);
        cabinetGroup.add(stand, dish, dishRim);
      });
    }
  });

  // 酒柜可开合玻璃展示双门（交互 #5 时优雅微启！）
  const cabDoorPivots = [];
  const cabGlassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe6f2ff,
    roughness: 0.08,
    metalness: 0.06,
    transparent: true,
    opacity: 0.26,
  }));
  [-1, 1].forEach((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (cabW * 0.5 - 0.12), 1.4, cabD * 0.5 - 0.02);
    const dw = cabW * 0.5 - 0.14;
    const dh = cabH - 1.46;
    const glass = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(dw - 0.12, dh - 0.14)), cabGlassMat);
    glass.position.set(-side * (dw * 0.5), dh * 0.5, 0);
    const topF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(dw, 0.09, 0.06)), matMahogany);
    topF.position.set(-side * (dw * 0.5), dh - 0.045, 0);
    const botF = topF.clone();
    botF.position.y = 0.045;
    const edgeF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, dh, 0.06)), matMahogany);
    edgeF.position.set(-side * (dw - 0.04), dh * 0.5, 0);
    const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), matGold);
    knob.position.set(-side * (dw - 0.12), dh * 0.42, 0.06);
    pivot.add(glass, topF, botF, edgeF, knob);
    cabinetGroup.add(pivot);
    cabDoorPivots.push({ pivot, side });
  });

  // 酒柜内嵌可控展柜暖灯
  const cabinetLight = new THREE.PointLight(0xffd282, 0.65, 6.5, 1.5);
  cabinetLight.position.set(0, 3.65, 0.2);
  cabinetGroup.add(cabinetLight);

  // 2.9 鲜花白瓷壁龛（西后 x = -11.6 与 东侧 x = 14.9）+ 复古壁灯（共享几何体与材质复用）
  const alcoveBackGeo = tracker.geo(new THREE.BoxGeometry(1.45, 3.3, 0.22));
  const alcoveArchGeo = tracker.geo(new THREE.TorusGeometry(0.72, 0.11, 8, 18, Math.PI));
  const alcovePlinthGeo = tracker.geo(new THREE.BoxGeometry(0.92, 1.15, 0.72));
  const alcoveCapGeo = tracker.geo(new THREE.BoxGeometry(1.04, 0.1, 0.82));
  const vaseBodyGeo = tracker.geo(new THREE.CylinderGeometry(0.12, 0.16, 0.68, 14));
  const vaseRingGeo = tracker.geo(new THREE.TorusGeometry(0.145, 0.018, 8, 16));
  const alcoveBloomGeo = tracker.geo(new THREE.DodecahedronGeometry(0.085, 0));
  const alcoveFoliageGeo = tracker.geo(new THREE.SphereGeometry(0.24, 10, 8));
  const alcoveBloomMats = [0xfef2f2, 0xfda4af, 0xf43f5e, 0xfef08a].map(
    (col) => tracker.mat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }))
  );

  function buildFloralAlcove(x, z, rotY = 0) {
    const ag = new THREE.Group();
    const back = new THREE.Mesh(alcoveBackGeo, matMarbleTrim);
    back.position.set(0, 2.35, -0.1);
    const arch = new THREE.Mesh(alcoveArchGeo, matGold);
    arch.position.set(0, 3.9, 0.04);
    const plinth = new THREE.Mesh(alcovePlinthGeo, matMarbleTrim);
    plinth.position.set(0, 0.575, 0.18);
    const plinthCap = new THREE.Mesh(alcoveCapGeo, matGold);
    plinthCap.position.set(0, 1.18, 0.18);

    // 青花白瓷高花瓶与绯白月季花束
    const vaseBody = new THREE.Mesh(vaseBodyGeo, matPorcelain);
    vaseBody.position.set(0, 1.56, 0.22);
    const vaseRing = new THREE.Mesh(vaseRingGeo, matGold);
    vaseRing.rotation.x = Math.PI * 0.5;
    vaseRing.position.set(0, 1.72, 0.22);
    ag.add(back, arch, plinth, plinthCap, vaseBody, vaseRing);

    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = 0.09 + (i % 3) * 0.07;
      const fl = new THREE.Mesh(alcoveBloomGeo, alcoveBloomMats[i % alcoveBloomMats.length]);
      fl.position.set(Math.cos(a) * r, 2.02 + (i % 3) * 0.11, 0.22 + Math.sin(a) * r);
      ag.add(fl);
    }
    const foliage = new THREE.Mesh(alcoveFoliageGeo, roseLeafMat);
    foliage.scale.set(1.2, 0.65, 1.1);
    foliage.position.set(0, 1.94, 0.22);
    ag.add(foliage);

    ag.position.set(x, 0, z);
    ag.rotation.y = rotY;
    group.add(ag);
  }
  buildFloralAlcove(-11.6, BACK_Z + 0.3, 0);
  buildFloralAlcove(HALL_W * 0.5 - 0.32, -2.4, -Math.PI * 0.5);

  // 6 盏巴洛克曲颈鹅脖双头壁灯（精雕椭圆黄铜背板 + S 形鹅颈曲臂 + 磨砂暖白郁金香玻璃灯罩，微光晕 <= 0.22 防过曝！）
  const sconces = [];
  const sconcePlateShape = new THREE.Shape();
  sconcePlateShape.absellipse(0, 0, 0.105, 0.22, 0, Math.PI * 2, false, 0);
  const sconcePlateGeo = tracker.geo(new THREE.ExtrudeGeometry(sconcePlateShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  const sconceCupGeo = makeSafeLathe([
    [0.002, 0.0],
    [0.026, 0.008],
    [0.056, 0.032],
    [0.044, 0.044],
  ], 14);
  const sconceTulipGeo = makeSafeLathe([
    [0.028, 0.0],
    [0.058, 0.038],
    [0.078, 0.095],
    [0.068, 0.155],
    [0.092, 0.205],
    [0.084, 0.215],
  ], 20);
  const sconceArmGeos = [-1, 1].map((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.03, -0.02, 0.02),
      new THREE.Vector3(side * 0.11, -0.10, 0.11),
      new THREE.Vector3(side * 0.20, -0.06, 0.18),
      new THREE.Vector3(side * 0.20, 0.02, 0.17),
    ]);
    return tracker.geo(new THREE.TubeGeometry(curve, 14, 0.013, 8, false));
  });

  [-13.6, -9.9, -6.0, -1.9, 1.9, 8.8].forEach((sx) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 3.65, BACK_Z + 0.56);
    const plate = new THREE.Mesh(sconcePlateGeo, matGold);
    const boss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 10, 8)), matBrass);
    boss.scale.set(0.9, 1.25, 0.55);
    boss.position.set(0, 0, 0.035);
    sg.add(plate, boss);
    const bulbMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: 0xffc66e,
      emissiveIntensity: 0.90,
      roughness: 0.30,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    }));
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffca74,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    [-1, 1].forEach((side, ai) => {
      const ox = side * 0.20;
      const arm = new THREE.Mesh(sconceArmGeos[ai], matGold);
      const cup = new THREE.Mesh(sconceCupGeo, matGold);
      cup.position.set(ox, 0.018, 0.17);
      const shade = new THREE.Mesh(sconceTulipGeo, bulbMat);
      shade.position.set(ox, 0.042, 0.17);
      const sp = new THREE.Sprite(haloMat);
      sp.position.set(ox, 0.15, 0.21);
      sp.scale.set(0.34, 0.34, 1);
      sg.add(arm, cup, shade, sp);
    });
    group.add(sg);
    sconces.push({ bulbMat, haloMat, phase: sx * 0.7 });
  });

  // 柔和厅堂前排暖金补光与后墙酒金氛围补光（确保黄昏/夜晚画面通透明艳）
  const fillLightWest = new THREE.PointLight(0xffcf8b, 1.35, 19, 1.5);
  fillLightWest.position.set(-7.5, 4.4, 2.2);
  const fillLightEast = new THREE.PointLight(0xffcf8b, 1.35, 19, 1.5);
  fillLightEast.position.set(7.5, 4.4, 2.2);
  group.add(fillLightWest, fillLightEast);

  // =========================================================================
  // 阶段 3（高质量化）：药神治愈双层 GLSL 光环（仅 [E] 互动时柔现，闲置零绿油污）+ 4 套高频动态粒子系统
  // =========================================================================

  // 3.1 药神秘药治愈双层扩张光环（自定义 GLSL ShaderMaterial）
  function makeHealingRingShader(primaryHex, secondaryHex) {
    return tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColA: { value: new THREE.Color(primaryHex) },
        uColB: { value: new THREE.Color(secondaryHex) },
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
        uniform float uPulse;
        uniform vec3 uColA;
        uniform vec3 uColB;
        varying vec2 vUv;
        void main() {
          if (uPulse <= 0.002) discard;
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float ang = atan(p.y, p.x);
          // 双层扩张涟漪 + 药草几何符文刻度（彻底移除闲置绿油污底光）
          float wave1 = exp(-pow((r - (0.2 + uPulse * 0.72)) * 12.0, 2.0));
          float wave2 = exp(-pow((r - (0.12 + uPulse * 0.48)) * 15.0, 2.0));
          float runes = 0.65 + 0.35 * sin(ang * 12.0 + uTime * 3.2) * cos(ang * 6.0 - uTime * 2.1);
          float burstAlpha = (wave1 * 0.72 + wave2 * 0.54) * runes * smoothstep(1.0, 0.15, uPulse) * smoothstep(0.0, 0.08, uPulse);
          float alpha = clamp(burstAlpha * (1.0 - smoothstep(0.88, 1.0, r)), 0.0, 0.78);
          if (alpha < 0.004) discard;
          vec3 col = mix(uColA, uColB, 0.5 + 0.5 * sin(ang * 4.0 - uTime * 2.5 + r * 6.0));
          gl_FragColor = vec4(col * (1.05 + burstAlpha * 0.4), alpha);
        }
      `,
    }));
  }

  const healRingMatFloor = makeHealingRingShader(0x10b981, 0xfbbf24);
  const healRingFloor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(5.8, 5.8)), healRingMatFloor);
  healRingFloor.rotation.x = -Math.PI * 0.5;
  healRingFloor.position.set(VIAL_X, 0.024, 0.2);
  healRingFloor.visible = false;
  group.add(healRingFloor);

  const healRingMatTable = makeHealingRingShader(0x34d399, 0xfde68a);
  const healRingTable = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.8, 3.8)), healRingMatTable);
  healRingTable.rotation.x = -Math.PI * 0.5;
  healRingTable.position.set(VIAL_X, TABLE_H + 0.16, VIAL_Z);
  healRingTable.visible = false;
  group.add(healRingTable);

  // 3.2 粒子系统 A：大厅鎏金浮尘（90 颗）
  const dustCount = 90;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount * 2);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 26;
    dustPos[i * 3 + 1] = 0.6 + Math.random() * 6.8;
    dustPos[i * 3 + 2] = -4.2 + Math.random() * 6.8;
    dustSeed[i * 2] = Math.random() * Math.PI * 2;
    dustSeed[i * 2 + 1] = 0.4 + Math.random() * 0.8;
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffe6a3,
    size: 0.24,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // 3.3 粒子系统 B：药神翡翠/金珀双螺旋治愈光尘（84 颗，支持彩色顶点）
  const herbCount = 84;
  const herbPos = new Float32Array(herbCount * 3);
  const herbCol = new Float32Array(herbCount * 3);
  const herbMeta = [];
  const colEmerald = new THREE.Color(0x10b981);
  const colAmber = new THREE.Color(0xfbbf24);
  const colMint = new THREE.Color(0x6ee7b7);
  for (let i = 0; i < herbCount; i++) {
    const c = i % 3 === 0 ? colAmber : i % 3 === 1 ? colEmerald : colMint;
    herbCol[i * 3] = c.r;
    herbCol[i * 3 + 1] = c.g;
    herbCol[i * 3 + 2] = c.b;
    herbMeta.push({
      angle: (i / herbCount) * Math.PI * 4,
      rad: 0.14 + (i % 7) * 0.045,
      speed: 1.2 + Math.random() * 1.4,
      rise: 0.35 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      burstOff: Math.random(),
    });
    herbPos[i * 3] = VIAL_X;
    herbPos[i * 3 + 1] = TABLE_H + 0.3;
    herbPos[i * 3 + 2] = VIAL_Z;
  }
  const herbGeo = tracker.geo(new THREE.BufferGeometry());
  herbGeo.setAttribute('position', new THREE.BufferAttribute(herbPos, 3));
  herbGeo.setAttribute('color', new THREE.BufferAttribute(herbCol, 3));
  const herbMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    size: 0.28,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const herbPoints = new THREE.Points(herbGeo, herbMat);
  group.add(herbPoints);

  // 3.4 粒子系统 C：烛台连锁点火迸发火星（48 颗池化复用）
  const sparkCount = 48;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparks = [];
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3 + 1] = -99;
    sparks.push({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
  }
  const sparkGeo = tracker.geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffb347,
    size: 0.26,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  group.add(sparkPoints);

  let sparkCursor = 0;
  function spawnCandleSparks(wx, wy, wz, burst = 6) {
    for (let k = 0; k < burst; k++) {
      const sp = sparks[sparkCursor];
      sparkCursor = (sparkCursor + 1) % sparkCount;
      sp.x = wx + (Math.random() - 0.5) * 0.06;
      sp.y = wy;
      sp.z = wz + (Math.random() - 0.5) * 0.06;
      sp.vx = (Math.random() - 0.5) * 0.7;
      sp.vy = 0.95 + Math.random() * 1.1;
      sp.vz = (Math.random() - 0.5) * 0.7;
      sp.maxLife = 0.55 + Math.random() * 0.45;
      sp.life = sp.maxLife;
    }
  }

  // 3.5 粒子系统 D：热汤香气蒸汽 & 彩窗香料星尘（64 颗）
  const steamCount = 64;
  const steamPos = new Float32Array(steamCount * 3);
  const steamData = [];
  for (let i = 0; i < steamCount; i++) {
    const src = clocheLids[i % clocheLids.length];
    steamData.push({
      baseX: src.worldX,
      baseY: src.worldY,
      baseZ: src.worldZ,
      age: Math.random(),
      speed: 0.22 + Math.random() * 0.26,
      drift: (Math.random() - 0.5) * 0.35,
      phase: Math.random() * Math.PI * 2,
    });
  }
  const steamGeo = tracker.geo(new THREE.BufferGeometry());
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff5e4,
    size: 0.58,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const steamPoints = new THREE.Points(steamGeo, steamMat);
  group.add(steamPoints);

  // 公爵府极简菱格高窗雪瓷冰蓝与香槟金星尘（40 颗）
  const spiceCount = 40;
  const spicePos = new Float32Array(spiceCount * 3);
  const spiceCol = new Float32Array(spiceCount * 3);
  const spicePalette = [
    new THREE.Color(0xf4f9ff),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0xf3dfad),
  ];
  const spiceMeta = [];
  for (let i = 0; i < spiceCount; i++) {
    const winX = windowDefs[i % windowDefs.length].x;
    const col = spicePalette[i % spicePalette.length];
    spiceCol[i * 3] = col.r;
    spiceCol[i * 3 + 1] = col.g;
    spiceCol[i * 3 + 2] = col.b;
    spiceMeta.push({
      winX,
      ox: (Math.random() - 0.5) * 2.4,
      y: 0.8 + Math.random() * 5.2,
      z: -4.2 + Math.random() * 3.0,
      spd: 0.35 + Math.random() * 0.45,
      ph: Math.random() * Math.PI * 2,
    });
    spicePos[i * 3] = winX;
    spicePos[i * 3 + 1] = 2.0;
    spicePos[i * 3 + 2] = -3.0;
  }
  const spiceGeo = tracker.geo(new THREE.BufferGeometry());
  spiceGeo.setAttribute('position', new THREE.BufferAttribute(spicePos, 3));
  spiceGeo.setAttribute('color', new THREE.BufferAttribute(spiceCol, 3));
  const spiceMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xffffff,
    size: 0.28,
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const spicePoints = new THREE.Points(spiceGeo, spiceMat);
  group.add(spicePoints);

  // =========================================================================
  // 阶段 4（创意化）：权威 4 出口 + 5 个深度 3D 联动微交互与光圈地标
  // =========================================================================
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    {
      parlor: { x: -13.8, z: 1.1, spawnX: -11.8, spawnZ: 1.1, radius: 1.75, color: 0xfde68a },
      hallway: { x: -13.8, z: -1.4, spawnX: -11.8, spawnZ: -1.2, radius: 1.75, color: 0x93c5fd },
      garden: { x: 0.0, z: 0.42, spawnX: 0.0, spawnZ: 1.98, radius: 1.50, color: 0x6ee7b7 },
      kitchen: { x: 13.8, z: 0.3, spawnX: 11.8, spawnZ: 0.5, radius: 1.85, color: 0xfb923c },
    },
    SCENE_META.walkBounds
  );
  // 默认出生点置于正中红毯前廊净空处（避开 garden 传送门半径与长餐桌）
  spawns.default = [0.0, 2.02];

  // 主角希尔维亚双靴专属双层贴地阴影（外扩柔边投影 + 紧贴左右靴底的深核心 Contact AO，严格置于日光焦散 0.019m 之上、引擎柔影 0.030m 之下）
  const BOOT_SHADOW_CARPET_Y = 0.021;
  const BOOT_SHADOW_FLOOR_Y = 0.012;
  const bootOuterTex = makeBootShadowTex(false);
  const bootCoreTex = makeBootShadowTex(true);
  const playerShadowGroup = new THREE.Group();
  playerShadowGroup.name = 'dining_player_boot_shadow';

  const playerOuterMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x090307,
    ...(bootOuterTex ? { alphaMap: bootOuterTex } : {}),
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const playerCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x040104,
    ...(bootCoreTex ? { alphaMap: bootCoreTex } : {}),
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }));
  const playerOuterGeo = tracker.geo(new THREE.PlaneGeometry(1.44, 0.70));
  playerOuterGeo.rotateX(-Math.PI * 0.5);
  const playerOuterMesh = new THREE.Mesh(playerOuterGeo, playerOuterMat);
  playerOuterMesh.position.set(0.01, 0.001, -0.04); // 世界 y = 0.021 + 0.001 = 0.022
  playerOuterMesh.renderOrder = 5;

  const bootSoloGeo = tracker.geo(new THREE.PlaneGeometry(0.42, 0.24));
  bootSoloGeo.rotateX(-Math.PI * 0.5);
  const bootLeftMesh = new THREE.Mesh(bootSoloGeo, playerCoreMat);
  bootLeftMesh.position.set(-0.18, 0.003, 0.03); // 世界 y = 0.024
  bootLeftMesh.renderOrder = 6;
  const bootRightMesh = new THREE.Mesh(bootSoloGeo, playerCoreMat);
  bootRightMesh.position.set(0.20, 0.003, 0.01); // 世界 y = 0.024
  bootRightMesh.renderOrder = 6;
  const bootBridgeGeo = tracker.geo(new THREE.PlaneGeometry(0.76, 0.34));
  bootBridgeGeo.rotateX(-Math.PI * 0.5);
  const bootBridgeMesh = new THREE.Mesh(bootBridgeGeo, playerCoreMat);
  bootBridgeMesh.position.set(0.01, 0.002, 0.01); // 世界 y = 0.023
  bootBridgeMesh.renderOrder = 6;

  playerShadowGroup.add(playerOuterMesh, bootBridgeMesh, bootLeftMesh, bootRightMesh);
  playerShadowGroup.position.set(spawns.default[0], BOOT_SHADOW_CARPET_Y, spawns.default[1]);
  group.add(playerShadowGroup);

  // 统一收敛地标圆环：全部改为古典微弱香槟金光晕、永久隐藏悬浮菱晶、默认出生态完全隐退（仅主角 < 1.30m 时柔显）
  const subtleGoldCol = new THREE.Color(0xdcb868);
  const subtleAccentCol = new THREE.Color(0xfbf0cc);
  function configureSubtleMarker(markerObj, x, z) {
    const onCarpet = Math.abs(x) <= 10.4 && z >= -3.35 && z <= 2.65;
    markerObj.group.position.y = onCarpet ? 0.013 : 0.008;
    const ring = markerObj.ring || markerObj.group.children[0] || null;
    if (ring) {
      ring.position.y = 0.003;
      ring.visible = false;
      if (ring.material && ring.material.uniforms) {
        if (ring.material.uniforms.uColor) ring.material.uniforms.uColor.value.copy(subtleGoldCol);
        if (ring.material.uniforms.uAccent) ring.material.uniforms.uAccent.value.copy(subtleAccentCol);
        if (ring.material.uniforms.uOpacity) ring.material.uniforms.uOpacity.value = 0.0;
      }
    }
    const gem = markerObj.gem || markerObj.group.children[1] || null;
    if (gem) gem.visible = false;
    return { ring, gem };
  }

  const portalMarkerMeta = portalMarkers.map((pm, idx) => {
    const p = portals[idx] || { x: pm.group.position.x, z: pm.group.position.z };
    const { ring, gem } = configureSubtleMarker(pm, p.x, p.z);
    return { pm, x: p.x, z: p.z, ring, gem };
  });

  // 全部微交互运行时动画状态（无 setTimeout 依赖，100% 帧驱动零泄漏）
  const animState = {
    elapsed: 0,
    // 1) 药神秘药小瓶状态
    vialPulse: 0,      // 0..1 扩张涟漪进度
    vialActive: false,
    vialGlow: 0,
    vialCrystalPending: false,
    vialCrystalAt: 0,
    vialLoreIdx: 0,
    // 2) 12 支银烛台波浪点火状态
    candleMode: 0,     // 0=日常微光 -> 1=连锁盛焰 -> 2=连锁熄灯 -> 3=连锁重燃
    waveActive: false,
    waveStart: 0,
    waveTargetLevel: 1.0,
    waveTriggered: new Array(12).fill(false),
    // 3) 纯银摇铃与热汤蒸汽状态
    bellShake: 0,
    steamSurge: 0,
    menuIdx: 0,
    // 4) 公爵府极简菱格高窗激亮状态
    windowBoost: 0,
    windowLoreIdx: 0,
    // 5) 百年银器酒柜检视状态
    cabinetOpen: false,
    cabinetAnim: 0,
    cabinetLoreIdx: 0,
  };

  const vialLores = [
    '轻触鎏金秘药小瓶——翠绿与琥珀星辉如治愈涟漪层层漾开！那是巴依药神在宴会上亲手赠予维斯特利亚公爵府的珍奇圣药。',
    '瓶中流光轻轻旋转，淡淡草木清芳漫过红木长桌：据说只须一滴，便能抚平凛冬旅途的疲惫与魔力透支。',
    '翡翠微光映照在雪白丝缎桌布上，宛如《药神的宴会》那夜令人屏息的奇迹瞬间。',
  ];
  const feastMenus = [
    '叮铃——主厨揭开银盖：「今夜头盘：黑松露白菌奶油浓汤，配现烤蜂蜜黑麦软包！」',
    '叮铃——浓醇热气腾空而起：「主菜奉上：迷迭香蜂蜜炙烤北境雪雉，佐赤霞珠红酒酱汁！」',
    '叮铃——异域辛香四溢：「特供佳肴：巴依王国藏红花秘料烩鲜蔬，向远道而来的药神使团致敬！」',
    '叮铃——甜点侍者微笑致意：「压轴甜品：冰露白桃千层酥与焦糖奶布丁——希尔维亚小姐的最爱！」',
  ];
  const windowLores = [
    '三扇公爵府极简菱格铅条高窗骤然映亮雪瓷冰蓝与香槟金辉！清透柔纱光束斜切长桌，窗外玫瑰庭院的暮色微光随之流淌入厅。',
    '素雅的冰晶菱格玻璃不以繁复彩绘喧宾夺主，只以细密铅棱折出清冽天光与香槟金边，正是维斯特利亚公爵府一贯的克制气度。',
    '每当黄昏余晖穿透三扇极简菱格高窗，雪瓷石套与银质烛台便一同泛起冰蓝与暖金交织的典雅清辉。',
  ];
  const cabinetLores = [
    '百年红木银器酒柜内灯亮起，玻璃门优雅微启：顶层鎏金浮雕大银盘乃初代公爵受封时王室御赐。',
    '中层纯银高壶上镌刻着细密冰莲徽记，历经三代贵族家宴依然光可鉴人。',
    '底层陈列着七十年前的北境冰酿——霜蓝酒液在暖灯下泛着冰晶般剔透的微光。',
  ];

  const interMarkers = [];
  function addInterMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.62, isPortal: false });
    m.group.position.set(x, 0.013, z);
    const { ring, gem } = configureSubtleMarker(m, x, z);
    group.add(m.group);
    interMarkers.push({ m, x, z, ring, gem });
  }

  // 全部 5 个微交互置于玩家走道侧且全部配旋转光圈
  const interactables = [
    {
      id: 'medicine_god_vial',
      label: '触碰药神赠礼·鎏金秘药小瓶',
      prompt: '按 [E] 触碰「药神赠礼·鎏金秘药小瓶」',
      x: -3.2,
      z: 1.0,
      radius: 2.05,
      onInteract(api) {
        animState.vialActive = true;
        animState.vialPulse = 0.001;
        animState.vialGlow = 1.0;
        animState.vialCrystalPending = true;
        animState.vialCrystalAt = animState.elapsed + 0.38;
        api.playSfx('magic');
        api.triggerAtmospherePulse({ color: 0x34d399, intensity: 6.4, x: VIAL_X, y: 2.3, z: VIAL_Z });
        api.notify(vialLores[animState.vialLoreIdx % vialLores.length], 4200);
        animState.vialLoreIdx++;
      },
    },
    {
      id: 'candelabra_ignition',
      label: '共鸣点亮12支银质多头烛台',
      prompt: '按 [E] 触发「银质多头烛台连锁波浪点火」',
      x: 2.45,
      z: 1.05,
      radius: 2.0,
      onInteract(api) {
        animState.candleMode = (animState.candleMode + 1) % 3;
        animState.waveActive = true;
        animState.waveStart = animState.elapsed;
        animState.waveTriggered.fill(false);

        if (animState.candleMode === 1) {
          animState.waveTargetLevel = 1.45;
          api.playSfx('fire');
          api.triggerAtmospherePulse({ color: 0xffb347, intensity: 6.0, x: 0.3, y: 2.8, z: -1.0 });
          api.notify('自西向东连锁点燃！12支纯银多头烛台如金色潮汐次第腾起盛焰，满厅暖光熠熠生辉！', 3800);
        } else if (animState.candleMode === 2) {
          animState.waveTargetLevel = 0.0;
          api.playSfx('wind');
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: 0.3, y: 2.8, z: -1.0 });
          api.notify('轻拂烛风——12支银烛自西向东次第敛息，只余极简菱格高窗外的雪瓷天光静静洒落长桌。', 3600);
        } else {
          animState.waveTargetLevel = 0.92;
          api.playSfx('fire');
          api.triggerAtmospherePulse({ color: 0xffcf70, intensity: 4.8, x: 0.3, y: 2.8, z: -1.0 });
          api.notify('星火复燃——12支银烛沿长桌波浪般重新亮起，回归公爵府晚宴的温柔烛影。', 3600);
        }
      },
    },
    {
      id: 'silver_service_bell',
      label: '摇响餐桌银质摇铃',
      prompt: '按 [E] 摇响「餐桌纯银摇铃」传菜',
      x: 6.4,
      z: 1.0,
      radius: 2.0,
      onInteract(api) {
        animState.bellShake = 1.0;
        animState.steamSurge = 1.0;
        api.playSfx('bell');
        api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.4, x: 3.2, y: 2.1, z: -0.6 });
        api.notify(feastMenus[animState.menuIdx % feastMenus.length], 4200);
        animState.menuIdx++;
      },
    },
    {
      id: 'baiyi_stained_window',
      label: '观赏公爵府极简菱格高窗',
      prompt: '按 [E] 观赏「公爵府极简菱格高窗」',
      x: -7.8,
      z: -1.1,
      radius: 2.15,
      onInteract(api) {
        animState.windowBoost = 1.0;
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xbfe2ff, intensity: 4.4, x: -5.8, y: 4.2, z: -2.8 });
        api.notify(windowLores[animState.windowLoreIdx % windowLores.length], 4200);
        animState.windowLoreIdx++;
      },
    },
    {
      id: 'silverware_cabinet',
      label: '检视百年银器酒柜',
      prompt: '按 [E] 检视「百年红木银器酒柜」',
      x: 10.4,
      z: -1.4,
      radius: 2.15,
      onInteract(api) {
        animState.cabinetOpen = !animState.cabinetOpen;
        api.playSfx('crystal');
        api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 4.5, x: 10.6, y: 2.8, z: -3.2 });
        api.notify(cabinetLores[animState.cabinetLoreIdx % cabinetLores.length], 4200);
        animState.cabinetLoreIdx++;
      },
    },
  ];

  addInterMarker(-3.2, 1.0, 0x34d399);
  addInterMarker(2.45, 1.05, 0xfbbf24);
  addInterMarker(6.4, 1.0, 0xfde68a);
  addInterMarker(-7.8, -1.1, 0xbae6fd);
  addInterMarker(10.4, -1.4, 0x93c5fd);

  // =========================================================================
  // 实时帧循环（昼夜天气联动 + 5 项 3D 机关状态变换 + 4 套粒子更新）
  // =========================================================================
  const tmpTopSky = new THREE.Color();
  const tmpHorSky = new THREE.Color();

  function update(dt, elapsed, env) {
    animState.elapsed = elapsed;
    const clampDt = Math.min(dt, 0.08);
    const sunF = env.sunFactor || 0;
    const duskF = env.duskFactor || 0;
    const nightF = env.nightFactor || 0;
    const flash = env.lightningFlash || 0;
    const wind = env.windStrength || 0.25;

    // 1. 门外玫瑰庭院远景天幕与石灯随昼夜与闪电实时联动
    if (duskF > 0.45) {
      tmpTopSky.setHex(0x272a5c);
      tmpHorSky.setHex(0xffa968);
    } else if (nightF > 0.45) {
      tmpTopSky.setHex(0x0b142c);
      tmpHorSky.setHex(0x264070);
    } else {
      tmpTopSky.setHex(0x4b89e2);
      tmpHorSky.setHex(0xffe9d2);
    }
    skyBoxMat.uniforms.uTime.value = elapsed;
    skyBoxMat.uniforms.uTopCol.value.lerp(tmpTopSky, 0.08);
    skyBoxMat.uniforms.uHorCol.value.lerp(tmpHorSky, 0.08);
    skyBoxMat.uniforms.uFlash.value = flash;
    extLantern.update(elapsed, env);
    if (extLanternCoreMat) extLanternCoreMat.emissiveIntensity = Math.min(1.12, extLanternCoreMat.emissiveIntensity * 0.48);
    if (extLanternHaloMat) extLanternHaloMat.opacity = Math.min(0.24, extLanternHaloMat.opacity * 0.42);

    // 2. 三扇贵族府邸极简冰晶铅条高窗 + 柔纱斜阳光束 + 地面日光焦散 + 后墙挂毯微摆
    animState.windowBoost = Math.max(0, animState.windowBoost - clampDt * 0.28);
    const wBoost = animState.windowBoost;
    for (let i = 0; i < gothicWindows.length; i++) {
      const gw = gothicWindows[i];
      gw.handle.update(elapsed, env);
      gw.handle.glassMat.emissiveIntensity = Math.min(0.88, gw.handle.glassMat.emissiveIntensity * 0.72 + wBoost * 0.28);
      if (gw.handle.shaft) {
        const boostCol = gw.shaftCol || 0xebf5ff;
        const baseOp = 0.05 + sunF * 0.02 + duskF * 0.015 + wBoost * 0.11 + flash * 0.07;
        gw.handle.shaft.setState(boostCol, Math.min(0.18, baseOp), elapsed);
      }
      const poolObj = windowLightPools[i];
      if (wBoost > 0.02 || flash > 0.05) {
        poolObj.mesh.visible = true;
        poolObj.mat.opacity = Math.min(0.12, wBoost * 0.09 + flash * 0.06);
      } else {
        poolObj.mesh.visible = false;
        poolObj.mat.opacity = 0.0;
      }
    }
    for (let i = 0; i < manorCaustics.length; i++) {
      const mc = manorCaustics[i];
      if (mc && typeof mc.setOpacity === 'function') {
        mc.setOpacity(Math.min(0.44, 0.25 + wBoost * 0.14 + flash * 0.07));
      }
      if (mc && typeof mc.update === 'function') {
        mc.update(elapsed, env);
      }
    }
    if (backHallTapestry && typeof backHallTapestry.sway === 'function') {
      backHallTapestry.sway(elapsed + 0.65, 0.24 + wind * 0.28);
    }

    // 3. 12 支银质多头烛台连锁波浪式点火（每支严格间隔 0.12s）
    if (animState.waveActive) {
      let allDone = true;
      for (let i = 0; i < candles.length; i++) {
        const delay = i * 0.12;
        if (elapsed >= animState.waveStart + delay) {
          if (!animState.waveTriggered[i]) {
            animState.waveTriggered[i] = true;
            const c = candles[i];
            c.targetLevel = animState.waveTargetLevel;
            c.lit = animState.waveTargetLevel > 0.05;
            c.surge = c.lit ? 1.0 : 0.0;
            if (c.lit) {
              spawnCandleSparks(c.worldX, c.worldY, c.worldZ, 6);
              if (i % 3 === 0) playSfx('fire');
              else if (i === candles.length - 1) playSfx('chime');
            }
          }
        } else {
          allDone = false;
        }
      }
      if (allDone) animState.waveActive = false;
    }

    // 更新全部 12 支蜡烛火舌（独立相位/频率破除克隆，emissiveIntensity 严格 <= 1.25 防死白过曝）、柔微光晕与柔和烛台点光源
    const cabLightSums = [0, 0, 0, 0];
    for (let i = 0; i < candles.length; i++) {
      const c = candles[i];
      c.level += (c.targetLevel - c.level) * Math.min(1, clampDt * 9.5);
      c.surge = Math.max(0, c.surge - clampDt * 2.4);
      const flick = 0.91 + 0.11 * Math.sin(elapsed * c.freq + c.phase) + 0.05 * Math.cos(elapsed * (c.freq * 1.62) + c.phase * 1.4);
      const sc = Math.max(0.001, (c.level * 0.95 + c.surge * 0.45) * flick);
      const vis = c.level > 0.02;
      c.flameOuter.visible = vis;
      c.flameInner.visible = vis;
      c.halo.visible = vis;
      if (vis) {
        c.flameOuter.scale.set(0.86 + c.level * 0.18, sc, 0.86 + c.level * 0.18);
        c.flameInner.scale.set(0.86 + c.level * 0.15, sc * 0.94, 0.86 + c.level * 0.15);
        if (c.fOuterMat) {
          c.fOuterMat.emissiveIntensity = Math.min(1.16, (0.82 + c.level * 0.15 + c.surge * 0.12) * (0.94 + 0.06 * flick));
        }
        if (c.fInnerMat) {
          c.fInnerMat.emissiveIntensity = Math.min(1.24, (0.92 + c.level * 0.16 + c.surge * 0.12) * (0.94 + 0.06 * flick));
        }
        c.haloMat.opacity = Math.min(0.16, (0.095 * c.level + c.surge * 0.05) * flick);
        const hSize = 0.17 + c.level * 0.04 + c.surge * 0.06;
        c.halo.scale.set(hSize, hSize, 1);
      }
      cabLightSums[c.candelabraIdx] += c.level;
    }
    const nightWarmMult = 0.82 + duskF * 0.20 + nightF * 0.34;
    for (let k = 0; k < candelabraLights.length; k++) {
      const avg = cabLightSums[k] / 3;
      const fl = 0.95 + 0.05 * Math.sin(elapsed * 7.8 + k * 2.3);
      candelabraLights[k].intensity = avg * 0.64 * nightWarmMult * fl;
    }

    // 4. 吊灯与壁灯、出口微光呼吸联动（严控 Additive 光晕 opacity <= 0.18，零白片过曝！）
    const overallCandleFactor = (cabLightSums[0] + cabLightSums[1] + cabLightSums[2] + cabLightSums[3]) / 12;
    const chandBoost = (0.68 + nightF * 0.32 + duskF * 0.18) * (0.65 + overallCandleFactor * 0.42);
    chandeliers.forEach((ch, idx) => {
      ch.handle.setBoost(chandBoost);
      ch.handle.update(elapsed);
      ch.halo.opacity = Math.min(0.16, 0.11 * chandBoost);
      crystalRings[idx].rotation.y = Math.sin(elapsed * 0.45 + idx * 1.5) * 0.14;
    });
    sconces.forEach((sc) => {
      const fl = 0.93 + 0.07 * Math.sin(elapsed * 6.8 + sc.phase);
      sc.bulbMat.emissiveIntensity = Math.min(1.12, (0.76 + nightF * 0.26 + duskF * 0.16) * fl);
      sc.haloMat.opacity = Math.min(0.18, (0.12 + nightF * 0.04 + duskF * 0.03) * fl);
    });
    doorGlowMats.forEach((dg) => {
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 2.2);
      if (dg.isBasic) dg.mat.opacity = dg.base * pulse;
      else dg.mat.emissiveIntensity = Math.min(1.05, dg.base * (0.9 + duskF * 0.35 + nightF * 0.45) * pulse);
    });
    fillLightWest.intensity = 0.92 + duskF * 0.28 + nightF * 0.22 + overallCandleFactor * 0.24;
    fillLightEast.intensity = fillLightWest.intensity;

    // 5. 药神赠礼·巴洛克翡翠圣晶秘药瓶微旋 + 仅互动显影的双层治愈光环涟漪 + 延迟晶鸣
    if (animState.vialCrystalPending && elapsed >= animState.vialCrystalAt) {
      animState.vialCrystalPending = false;
      playSfx('crystal');
    }
    if (animState.vialActive) {
      animState.vialPulse += clampDt * 0.42;
      if (animState.vialPulse >= 1.0) {
        animState.vialPulse = 0;
        animState.vialActive = false;
      }
    }
    animState.vialGlow = Math.max(0, animState.vialGlow - clampDt * 0.32);
    const vGlow = animState.vialGlow;
    const lift = Math.sin(elapsed * 2.0) * 0.008 + Math.sin(Math.min(1, animState.vialPulse) * Math.PI) * 0.36;
    vialFloatGroup.position.y = 0.195 + lift;
    vialFloatGroup.rotation.y += clampDt * (0.35 + vGlow * 4.5);
    vialLiquidMat.emissiveIntensity = Math.min(1.22, 0.76 + vGlow * 0.42 + Math.sin(elapsed * 3.0) * 0.06);
    vialHaloMat.opacity = Math.min(0.36, 0.14 + vGlow * 0.22 + Math.sin(elapsed * 3.0) * 0.03);
    const vHaloSc = 0.40 + vGlow * 0.45;
    vialHalo.scale.set(vHaloSc, vHaloSc, 1);
    vialRuneRing.rotation.z = -elapsed * (0.6 + vGlow * 3.5);
    vialRuneRingMat.opacity = vGlow * 0.65;
    vialLight.intensity = 0.55 + vGlow * 2.2;

    const showHealRipple = animState.vialActive && animState.vialPulse > 0.002;
    healRingFloor.visible = showHealRipple;
    healRingTable.visible = showHealRipple;
    if (showHealRipple) {
      healRingMatFloor.uniforms.uTime.value = elapsed;
      healRingMatFloor.uniforms.uPulse.value = animState.vialPulse;
      healRingMatTable.uniforms.uTime.value = elapsed;
      healRingMatTable.uniforms.uPulse.value = animState.vialPulse;
    }

    // 6. 纯银摇铃摇摆震颤 + 精雕银罩微颤涌香（无 UFO 橙圈）
    if (animState.bellShake > 0.001) {
      animState.bellShake = Math.max(0, animState.bellShake - clampDt * 0.65);
      const s = animState.bellShake;
      silverBellBody.rotation.z = Math.sin(elapsed * 34.0) * 0.38 * s;
      silverBellBody.position.y = 0.011 + Math.abs(Math.sin(elapsed * 17.0)) * 0.06 * s;
    } else {
      silverBellBody.rotation.z *= 0.85;
      silverBellBody.position.y = 0.011;
    }
    animState.steamSurge = Math.max(0, animState.steamSurge - clampDt * 0.24);
    clocheLids.forEach((cl, idx) => {
      const vib = animState.bellShake * 0.020 * Math.sin(elapsed * 26 + idx);
      cl.group.position.y = 0.022 + Math.abs(vib);
      cl.group.rotation.z = vib * 1.4;
    });

    // 7. 百年银器酒柜门开合插值与内灯高光联动
    const targetCab = animState.cabinetOpen ? 1 : 0;
    animState.cabinetAnim += (targetCab - animState.cabinetAnim) * Math.min(1, clampDt * 4.8);
    cabDoorPivots.forEach((dp) => {
      dp.pivot.rotation.y = -dp.side * animState.cabinetAnim * 0.68;
    });
    cabinetLight.intensity = 0.65 + animState.cabinetAnim * 2.85 + nightF * 0.35;
    cabinetShinyItems.forEach((m) => {
      m.emissiveIntensity = 0.08 + animState.cabinetAnim * 0.42;
    });

    // 8. 更新全部 4 套粒子系统
    // 8A 浮尘
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const ph = dustSeed[i * 2];
      const sp = dustSeed[i * 2 + 1];
      dArr[i * 3] += Math.sin(elapsed * 0.45 + ph) * clampDt * (0.14 + wind * 0.2);
      dArr[i * 3 + 1] += Math.cos(elapsed * 0.38 + ph) * clampDt * 0.1 * sp;
      if (dArr[i * 3] > 13.5) dArr[i * 3] = -13.5;
      if (dArr[i * 3] < -13.5) dArr[i * 3] = 13.5;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = 0.34 + duskF * 0.22 + sunF * 0.16 + wBoost * 0.25;

    // 8B 药神翡翠/金珀双螺旋治愈光尘
    const hArr = herbGeo.attributes.position.array;
    for (let i = 0; i < herbCount; i++) {
      const hm = herbMeta[i];
      if (vGlow > 0.02 || animState.vialActive) {
        const prog = (animState.vialPulse * 1.35 + hm.burstOff * 0.65) % 1.0;
        const spiralRad = 0.16 + prog * (1.85 + vGlow * 1.15);
        const theta = hm.angle + elapsed * hm.speed * 1.9 + prog * 5.2;
        hArr[i * 3] = VIAL_X + Math.cos(theta) * spiralRad;
        hArr[i * 3 + 1] = TABLE_H + 0.22 + prog * (3.6 + hm.rise);
        hArr[i * 3 + 2] = VIAL_Z + Math.sin(theta) * spiralRad;
      } else {
        // 平时仅前 18 颗在瓶身周围悠然盘旋，其余静默藏于瓶芯
        if (i < 18) {
          const theta = hm.angle + elapsed * hm.speed * 0.7;
          const r = hm.rad;
          hArr[i * 3] = VIAL_X + Math.cos(theta) * r;
          hArr[i * 3 + 1] = TABLE_H + 0.18 + ((elapsed * 0.32 + hm.phase) % 0.95);
          hArr[i * 3 + 2] = VIAL_Z + Math.sin(theta) * r;
        } else {
          hArr[i * 3] = VIAL_X;
          hArr[i * 3 + 1] = -99;
          hArr[i * 3 + 2] = VIAL_Z;
        }
      }
    }
    herbGeo.attributes.position.needsUpdate = true;
    herbMat.size = 0.22 + vGlow * 0.2;
    herbMat.opacity = 0.55 + vGlow * 0.4;

    // 8C 烛台点火迸发火星
    const spArr = sparkGeo.attributes.position.array;
    for (let i = 0; i < sparkCount; i++) {
      const sp = sparks[i];
      if (sp.life > 0) {
        sp.life -= clampDt;
        sp.x += sp.vx * clampDt;
        sp.y += sp.vy * clampDt;
        sp.z += sp.vz * clampDt;
        sp.vy -= 1.25 * clampDt;
        spArr[i * 3] = sp.x;
        spArr[i * 3 + 1] = sp.life > 0 ? sp.y : -99;
        spArr[i * 3 + 2] = sp.z;
      } else {
        spArr[i * 3 + 1] = -99;
      }
    }
    sparkGeo.attributes.position.needsUpdate = true;

    // 8D 热汤香气蒸汽 + 公爵府极简菱格高窗雪瓷冰蓝香槟金光尘
    const stArr = steamGeo.attributes.position.array;
    const surge = animState.steamSurge;
    for (let i = 0; i < steamCount; i++) {
      const sd = steamData[i];
      sd.age = (sd.age + clampDt * sd.speed * (1.0 + surge * 1.85)) % 1.0;
      const spread = 0.14 + sd.age * (0.42 + surge * 0.58);
      stArr[i * 3] = sd.baseX + Math.sin(elapsed * 1.4 + sd.phase) * spread + sd.drift * sd.age;
      stArr[i * 3 + 1] = sd.baseY + sd.age * (1.25 + surge * 1.9);
      stArr[i * 3 + 2] = sd.baseZ + Math.cos(elapsed * 1.2 + sd.phase) * spread * 0.7;
    }
    steamGeo.attributes.position.needsUpdate = true;
    steamMat.opacity = 0.16 + surge * 0.58;
    steamMat.size = 0.48 + surge * 0.52;

    const spcArr = spiceGeo.attributes.position.array;
    for (let i = 0; i < spiceCount; i++) {
      const sm = spiceMeta[i];
      sm.y -= clampDt * sm.spd * (0.45 + wBoost * 1.6);
      if (sm.y < 0.3) sm.y = 5.8 + Math.random() * 1.1;
      spcArr[i * 3] = sm.winX + sm.ox + Math.sin(elapsed * 1.5 + sm.ph) * 0.35;
      spcArr[i * 3 + 1] = sm.y;
      spcArr[i * 3 + 2] = sm.z + Math.cos(elapsed * 1.1 + sm.ph) * 0.25;
    }
    spiceGeo.attributes.position.needsUpdate = true;
    spiceMat.opacity = wBoost * 0.85;

    // 9. 更新主角双靴双层贴地阴影 + 收敛出口与微交互光环（默认出生态 100% 隐退，仅主角 < 1.30m 时柔现微弱香槟金光晕；悬浮菱晶永久隐藏）
    const playerX = typeof env.playerX === 'number' ? env.playerX : spawns.default[0];
    const playerZ = typeof env.playerZ === 'number' ? env.playerZ : spawns.default[1];
    const playerOnCarpet = Math.abs(playerX) <= 10.35 && playerZ >= -3.32 && playerZ <= 2.62;
    playerShadowGroup.position.set(playerX, playerOnCarpet ? BOOT_SHADOW_CARPET_Y : BOOT_SHADOW_FLOOR_Y, playerZ);
    const shDim = 1.0 - nightF * 0.14;
    playerOuterMat.opacity = 0.58 * shDim;
    playerCoreMat.opacity = 0.88 * shDim;

    for (let i = 0; i < portalMarkerMeta.length; i++) {
      const item = portalMarkerMeta[i];
      if (item.gem) item.gem.visible = false;
      const dist = Math.hypot(playerX - item.x, playerZ - item.z);
      if (dist < 1.30) {
        item.pm.update(elapsed);
        const prox = THREE.MathUtils.clamp((1.30 - dist) / 0.55, 0, 1);
        const smooth = prox * prox * (3 - 2 * prox);
        if (item.ring) {
          item.ring.visible = smooth > 0.01;
          if (item.ring.material && item.ring.material.uniforms && item.ring.material.uniforms.uOpacity) {
            item.ring.material.uniforms.uOpacity.value = smooth * (0.20 + 0.025 * Math.sin(elapsed * 2.4));
          }
        }
      } else if (item.ring) {
        item.ring.visible = false;
        if (item.ring.material && item.ring.material.uniforms && item.ring.material.uniforms.uOpacity) {
          item.ring.material.uniforms.uOpacity.value = 0.0;
        }
      }
    }
    for (let i = 0; i < interMarkers.length; i++) {
      const item = interMarkers[i];
      if (item.gem) item.gem.visible = false;
      const dist = Math.hypot(playerX - item.x, playerZ - item.z);
      if (dist < 1.30) {
        item.m.update(elapsed);
        const prox = THREE.MathUtils.clamp((1.30 - dist) / 0.55, 0, 1);
        const smooth = prox * prox * (3 - 2 * prox);
        if (item.ring) {
          item.ring.visible = smooth > 0.01;
          if (item.ring.material && item.ring.material.uniforms && item.ring.material.uniforms.uOpacity) {
            item.ring.material.uniforms.uOpacity.value = smooth * (0.18 + 0.02 * Math.sin(elapsed * 2.4));
          }
        }
      } else if (item.ring) {
        item.ring.visible = false;
        if (item.ring.material && item.ring.material.uniforms && item.ring.material.uniforms.uOpacity) {
          item.ring.material.uniforms.uOpacity.value = 0.0;
        }
      }
    }
  }

  return {
    group,
    portals,
    spawns,
    interactables,
    npcs: [],
    update,
    dispose() {
      for (let i = 0; i < manorCaustics.length; i++) {
        if (manorCaustics[i] && typeof manorCaustics[i].dispose === 'function') {
          manorCaustics[i].dispose();
        }
      }
      manorCaustics.length = 0;
      if (backHallTapestry && typeof backHallTapestry.dispose === 'function') {
        backHallTapestry.dispose();
      }
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["dining"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["dining"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/dining/far.js
 * 场景 #5「公爵府 · 贵族宴会餐厅（dining）」远景层精修增强（R1 / R7）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 无损探测 dining.js 后墙左右墙段、三扇公爵府极简菱格高窗玻璃及门外平片天幕，精准开透窗并在 dispose() 100% 复原；
 * 2. 补建厚重雪瓷石砌深窗洞内衬、外层哥特石棂与花园门深石过梁内壁，彻底消除单面穿帮；
 * 3. 窗外全弧严格位于 z < BACK_Z - 1.2 (-6.3) 处挂载微弧全景画幅 assets/world3d/backdrops/garden_far.webp，
 *    搭配延伸雪瓷观景露台栏杆、庭院暖金石灯柱、暮色玫瑰绿篱与 GLSL 大气薄雾层，塑造真实户外庭院景深；
 * 4. 沿三扇宴会高窗与玫瑰花园玻璃门斜射入厅的雪瓷冰蓝香槟金体积光尘（H.createSunbeamDustMotes）、窗外轻盈星尘与微雪，
 *    实时响应 dawn / noon / dusk / night / wind / lightning，全程零每帧 GC。
 */

const BACK_WALL_Z = -5.1;

// 与 dining.js 三扇公爵府极简菱格铅条高窗精确对齐（pane: w=2.25, h=5.35, center y=4.45, z=-4.92）
const DINING_WINDOWS = [
  { x: -8.0, y: 4.45, w: 2.25, h: 5.35, theme: 'manor_ice', az: 0.24, side: 'left' },
  { x: -3.7, y: 4.45, w: 2.25, h: 5.35, theme: 'manor_champagne', az: 0.16, side: 'left' },
  { x: 6.9, y: 4.45, w: 2.25, h: 5.35, theme: 'manor_porcelain', az: -0.2, side: 'right' },
];

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -9.5, maxX: 9.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dining_layer_far';

  // 用于 dispose() 时 100% 无损恢复 dining.js 原始可见性与材质属性
  const restorers = [];

  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  function remapWallUv(geo, minX, width, minY, height) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / width, (pos.getY(i) - minY) / height);
    }
    uv.needsUpdate = true;
  }

  // =========================================================================
  // 1. 无损探测 dining.js 后墙墙段、三扇高窗玻璃与原门外平片天幕
  // =========================================================================
  const found = {
    leftWall: null,
    rightWall: null,
    gothicPanes: [],
    gardenSkyPlane: null,
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      // 后墙左右主墙体：BoxGeometry(14.35, 8.4, 0.24)，位于 x = ±8.425, y = 4.2, z = -5.1
      if (
        gType === 'BoxGeometry' &&
        Math.abs((params.width || 0) - 14.35) < 0.15 &&
        Math.abs((params.height || 0) - 8.4) < 0.15 &&
        Math.abs((params.depth || 0) - 0.24) < 0.08 &&
        Math.abs(tmpWorld.z - BACK_WALL_Z) < 0.15
      ) {
        if (tmpWorld.x < -1.0) found.leftWall = obj;
        else if (tmpWorld.x > 1.0) found.rightWall = obj;
        return;
      }

      // 三扇公爵府极简菱格高窗玻璃面：createGothicWindow 使用 ShapeGeometry（亦兼容 PlaneGeometry 与命名标签），位于各窗位 y ≈ 4.45, z ≈ -4.965
      const matchesDiningWinPos = DINING_WINDOWS.some(
        (ws) => Math.abs(tmpWorld.x - ws.x) < 0.25 && Math.abs(tmpWorld.y - ws.y) < 0.45
      );
      if (
        obj.name === 'dining_gothic_window_pane' ||
        ((gType === 'ShapeGeometry' || gType === 'PlaneGeometry') &&
          matchesDiningWinPos &&
          obj.material &&
          (obj.material.isMeshStandardMaterial || obj.material.isMeshPhysicalMaterial) &&
          (obj.material.emissiveMap || obj.material.map || obj.material.side === THREE.DoubleSide) &&
          Math.abs(tmpWorld.z - (BACK_WALL_Z + 0.14)) < 0.28)
      ) {
        found.gothicPanes.push(obj);
        return;
      }

      // 门外原有单色渐变天幕平片（PlaneGeometry(8.4, 6.2), z = -8.7），会遮挡右半扇中窗与全景画幅
      if (
        gType === 'PlaneGeometry' &&
        Math.abs((params.width || 0) - 8.4) < 0.2 &&
        Math.abs((params.height || 0) - 6.2) < 0.2 &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uTopCol &&
        obj.material.uniforms.uHorCol
      ) {
        found.gardenSkyPlane = obj;
      }
    });
  }

  // 共享深石窗框内壁与鎏金窗棂材质
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6e0d4,
    bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.ashlar : null,
    bumpScale: 0.024,
    roughnessMap: worldTex && worldTex.roughness ? worldTex.roughness.ashlar : null,
    roughness: 0.58,
    metalness: 0.06,
  }));
  const revealGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe8c776,
    roughness: 0.26,
    metalness: 0.86,
  }));
  const revealDarkStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc8c3ba,
    roughness: 0.68,
    metalness: 0.06,
  }));

  // 1a. 为后墙左段（开 2 扇高窗：-8.0, -3.7）与右段（开 1 扇高窗：+6.9）无损开孔并保留原锦缎壁纸 UV
  const wallCutDefs = [
    {
      mesh: found.leftWall,
      minX: -15.6,
      width: 14.35,
      windows: DINING_WINDOWS.filter((w) => w.side === 'left'),
    },
    {
      mesh: found.rightWall,
      minX: 1.25,
      width: 14.35,
      windows: DINING_WINDOWS.filter((w) => w.side === 'right'),
    },
  ];

  const revealDepth = 0.56;
  const revealCenterZ = BACK_WALL_Z - 0.14;
  const revealThick = 0.095;

  for (let wIdx = 0; wIdx < wallCutDefs.length; wIdx++) {
    const def = wallCutDefs[wIdx];
    if (!def.mesh) continue;
    hideTemporarily(def.mesh);

    const wallShape = new THREE.Shape();
    wallShape.moveTo(def.minX, 0);
    wallShape.lineTo(def.minX + def.width, 0);
    wallShape.lineTo(def.minX + def.width, 8.4);
    wallShape.lineTo(def.minX, 8.4);
    wallShape.closePath();

    for (let i = 0; i < def.windows.length; i++) {
      const ws = def.windows[i];
      // 孔洞四周精准内缩 0.035m，严密隐藏于窗框石套内侧，任意侧视角度零漏缝
      const x0 = ws.x - ws.w * 0.5 + 0.035;
      const x1 = ws.x + ws.w * 0.5 - 0.035;
      const y0 = ws.y - ws.h * 0.5 + 0.035; // 1.81m，严格高于护墙腰线(1.775m)
      const y1 = ws.y + ws.h * 0.5 - 0.035; // 7.09m，严格低于顶角檐口与窗帘挂杆(7.55m)

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, y1);
      hole.lineTo(x1, y1);
      hole.lineTo(x1, y0);
      hole.closePath();
      wallShape.holes.push(hole);

      // 补建厚重深石窗洞四壁内衬（消除墙面纸片感）
      const openW = x1 - x0;
      const openH = y1 - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, openH + 0.12, revealDepth));
      const horizGeo = tracker.geo(new THREE.BoxGeometry(openW + 0.18, revealThick, revealDepth));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.44, (y0 + y1) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.44, (y0 + y1) * 0.5, revealCenterZ);
      const topRev = new THREE.Mesh(horizGeo, revealStoneMat);
      topRev.position.set(ws.x, y1 + revealThick * 0.44, revealCenterZ);
      const botRev = new THREE.Mesh(horizGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.44, revealCenterZ);

      // 窗洞外侧石砌垂棂、鎏金横楣与外部石雕窗台滴水沿（前后双层窗格视差）
      const outerMullion = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.06, openH, 0.08)),
        revealStoneMat
      );
      outerMullion.position.set(ws.x, (y0 + y1) * 0.5, BACK_WALL_Z - 0.34);

      const outerTransomHigh = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.06, 0.08)),
        revealStoneMat
      );
      outerTransomHigh.position.set(ws.x, y0 + openH * 0.68, BACK_WALL_Z - 0.34);

      const outerTransomMid = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.05, 0.075)),
        revealStoneMat
      );
      outerTransomMid.position.set(ws.x, y0 + openH * 0.34, BACK_WALL_Z - 0.34);

      const goldBarHigh = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW + 0.02, 0.026, 0.095)),
        revealGoldMat
      );
      goldBarHigh.position.set(ws.x, y0 + openH * 0.68, BACK_WALL_Z - 0.31);

      const outerSill = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW + 0.48, 0.16, 0.34)),
        revealDarkStoneMat
      );
      outerSill.position.set(ws.x, y0 - 0.1, BACK_WALL_Z - 0.42);

      group.add(
        leftRev,
        rightRev,
        topRev,
        botRev,
        outerMullion,
        outerTransomHigh,
        outerTransomMid,
        goldBarHigh,
        outerSill
      );
    }

    const wallGeo = tracker.geo(new THREE.ShapeGeometry(wallShape, 12));
    remapWallUv(wallGeo, def.minX, def.width, 0, 8.4);
    // 复用 dining.js 原锦缎壁纸材质（绝不加入 tracker.mat，避免 dispose 销毁主场景材质）
    const cutWallMesh = new THREE.Mesh(wallGeo, def.mesh.material);
    cutWallMesh.position.set(0, 0, BACK_WALL_Z + 0.12);
    cutWallMesh.receiveShadow = true;
    group.add(cutWallMesh);
  }

  // 后墙背侧外立面石砌遮光衬板（严格使用原孔洞形状 + BackSide，零镜像、杜绝斜向穿帮）
  const backShellMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x262c3d,
    roughness: 0.9,
    side: THREE.BackSide,
  }));
  for (let wIdx = 0; wIdx < wallCutDefs.length; wIdx++) {
    const def = wallCutDefs[wIdx];
    if (!def.mesh) continue;
    const bs = new THREE.Shape();
    bs.moveTo(def.minX, 0);
    bs.lineTo(def.minX + def.width, 0);
    bs.lineTo(def.minX + def.width, 8.4);
    bs.lineTo(def.minX, 8.4);
    bs.closePath();
    for (let i = 0; i < def.windows.length; i++) {
      const ws = def.windows[i];
      const hole = new THREE.Path();
      const x0 = ws.x - ws.w * 0.5 + 0.035;
      const x1 = ws.x + ws.w * 0.5 - 0.035;
      const y0 = ws.y - ws.h * 0.5 + 0.035;
      const y1 = ws.y + ws.h * 0.5 - 0.035;
      hole.moveTo(x0, y0);
      hole.lineTo(x0, y1);
      hole.lineTo(x1, y1);
      hole.lineTo(x1, y0);
      hole.closePath();
      bs.holes.push(hole);
    }
    const bsGeo = tracker.geo(new THREE.ShapeGeometry(bs, 8));
    const bsMesh = new THREE.Mesh(bsGeo, backShellMat);
    bsMesh.position.set(0, 0, BACK_WALL_Z - 0.22);
    group.add(bsMesh);
  }

  // 为正中玫瑰花园半圆拱玻璃双开门（springY=3.18, innerR=1.18, outerR=1.43）增补严格贴合半圆拱的深石门洞内衬
  // 彻底移除凸出于石拱外弧顶部的直角矩形横梁与高位竖条，内衬外径严格收敛至 1.30m < 石拱外径 1.43m 且退居壁纸墙面后方
  {
    const springY = 3.18;
    const innerR = 1.18;
    const revealOuterR = 1.30;
    const jambThick = revealOuterR - innerR; // 0.12m
    const jambDepth = 0.50; // z ∈ [-5.54, -5.04]，咬合石拱背面(-5.076)且严格退居壁纸表面(-4.982)后 5.8cm
    const jambZ = BACK_WALL_Z - 0.19; // -5.29

    const doorSideGeo = tracker.geo(new THREE.BoxGeometry(jambThick, springY, jambDepth));
    const dLeft = new THREE.Mesh(doorSideGeo, revealStoneMat);
    dLeft.name = 'dining_garden_arch_reveal_left';
    dLeft.position.set(-(innerR + jambThick * 0.5), springY * 0.5, jambZ);
    const dRight = new THREE.Mesh(doorSideGeo, revealStoneMat);
    dRight.name = 'dining_garden_arch_reveal_right';
    dRight.position.set(innerR + jambThick * 0.5, springY * 0.5, jambZ);

    const archRevealShape = new THREE.Shape();
    archRevealShape.moveTo(-revealOuterR, springY);
    archRevealShape.absarc(0, springY, revealOuterR, Math.PI, 0, true);
    archRevealShape.lineTo(innerR, springY);
    archRevealShape.absarc(0, springY, innerR, 0, Math.PI, false);
    archRevealShape.closePath();
    const dArchHeadGeo = tracker.geo(new THREE.ExtrudeGeometry(archRevealShape, {
      depth: jambDepth,
      bevelEnabled: false,
      curveSegments: 32,
    }));
    const dArchHead = new THREE.Mesh(dArchHeadGeo, revealStoneMat);
    dArchHead.name = 'dining_garden_arch_reveal_top';
    dArchHead.position.set(0, 0, jambZ - jambDepth * 0.5);

    const dThreshold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(2.64, 0.08, 0.72)),
      revealStoneMat
    );
    dThreshold.name = 'dining_garden_arch_threshold';
    dThreshold.position.set(0, 0.04, BACK_WALL_Z - 0.18);
    group.add(dLeft, dRight, dArchHead, dThreshold);
  }

  // 1b. 对三扇公爵府极简菱格高窗玻璃设置可逆半透（transparent: true, opacity: 0.48, depthWrite: false），
  //     透出窗外 garden_far.webp 玫瑰庭院全景与雪瓷观景露台，dispose() 100% 复原；同时暂隐原门外单色平片天幕
  const seenGlassMats = new Set();
  for (let i = 0; i < found.gothicPanes.length; i++) {
    const pane = found.gothicPanes[i];
    const mat = pane && pane.material;
    if (!mat || seenGlassMats.has(mat)) continue;
    seenGlassMats.add(mat);
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = 0.48;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }
  if (found.gardenSkyPlane) {
    hideTemporarily(found.gardenSkyPlane);
  }

  // 1c. 门外雪瓷露台两侧层次常春藤与玫瑰园绿篱框景（彻底移除粗绿管拱与多面体白球，框出开阔户外庭院视廊）
  const exteriorFoliageClusters = [];
  if (built && built.group) {
    const tmpBloomPos = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      if (obj.geometry.type !== 'DodecahedronGeometry') return;
      const r = (obj.geometry.parameters && obj.geometry.parameters.radius) || 0;
      if (Math.abs(r - 0.14) > 0.015) return;
      obj.getWorldPosition(tmpBloomPos);
      if (tmpBloomPos.z < BACK_WALL_Z - 1.2) {
        hideTemporarily(obj);
      }
    });
  }

  const vineTrellisMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x262d3a,
    roughness: 0.52,
    metalness: 0.78,
  }));
  const trellisFrameGeo = tracker.geo(new THREE.BoxGeometry(0.84, 2.20, 0.036));
  const trellisPinGeo = tracker.geo(new THREE.BoxGeometry(0.05, 0.05, 0.16));

  for (const side of [-1, 1]) {
    // 室外垂壁常春藤回退贴实后墙外立面（bsMesh z=-5.32 / 门洞外衬 z=-5.54），配锻铁攀爬架彻底消除 1.82m 悬空！
    const vx = side * 1.62;
    const trellis = new THREE.Mesh(trellisFrameGeo, vineTrellisMat);
    trellis.position.set(vx, 2.65, BACK_WALL_Z - 0.28);
    group.add(trellis);
    [-0.85, 0.85].forEach((dy) => {
      const pin = new THREE.Mesh(trellisPinGeo, vineTrellisMat);
      pin.position.set(vx, 2.65 + dy, BACK_WALL_Z - 0.22);
      group.add(pin);
    });

    const vine = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'ivy',
      width: 0.88,
      height: 2.30,
      depth: 0.28,
      layers: isSoftware ? 4 : 5,
      color: 0xd8efe2,
      swayAmp: 0.026,
      withShadow: false,
      seed: side < 0 ? 71 : 83,
    });
    vine.position.set(vx, 2.65, BACK_WALL_Z - 0.40);
    group.add(vine);
    exteriorFoliageClusters.push(vine);

    const terraceHedge = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'ivy',
      width: 1.55,
      height: 1.18,
      depth: 0.95,
      layers: isSoftware ? 4 : 6,
      color: 0xcbe8d6,
      swayAmp: 0.022,
      withShadow: false,
      seed: side < 0 ? 97 : 107,
    });
    terraceHedge.position.set(side * 2.15, 0.08, BACK_WALL_Z - 2.65);
    group.add(terraceHedge);
    exteriorFoliageClusters.push(terraceHedge);
  }

  // =========================================================================
  // 2. 窗外微弧全景画幅 garden_far.webp（真实户外玫瑰庭院远景，全弧严格 z < BACK_Z - 1.2 = -6.3）
  // =========================================================================
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/garden_far.webp',
    fallbackType: 'garden',
    width: 48,
    height: 13.8,
    curveRadius: 86,
    fog: true,
    opacity: 1.0,
    tint: 0xf8fbff,
    edgeFade: false,
    emissiveIntensity: 0.42,
    parallax: 0.1,
    segsX: 38,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 5.15, -13.6);
  group.add(backdrop.group);

  // =========================================================================
  // 3. 窗外中远景立体视差层次：延伸雪瓷观景露台、暖金庭院灯柱、手绘层次灌木与霜松剪影
  //    全部构件严格布置于 z ∈ [-9.6, -6.5]（严格 < BACK_Z - 1.2 = -6.3），
  //    且高度控制在 y <= 3.15 以内，让三扇高窗中上段无遮挡尽览远山古堡与暮色宫廷！
  // =========================================================================
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'dining_exterior_terrace_far';
  group.add(exteriorGroup);

  const extMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6edf8,
    bumpMap: worldTex && worldTex.bumps ? worldTex.bumps.marble : null,
    bumpScale: 0.018,
    roughness: 0.46,
    metalness: 0.08,
  }));
  const extGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3be67,
    roughness: 0.3,
    metalness: 0.85,
  }));
  const extLampGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 0.92,
    roughness: 0.24,
  }));
  const extIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x222836,
    roughness: 0.44,
    metalness: 0.82,
  }));

  // 3a. 左右延伸雪瓷观景露台石板与石雕护栏（无缝衔接 dining.js 既有中央 extRail x∈[-2.8,+2.8], z=-7.4）
  const wingSpans = [
    { x0: -12.6, x1: -2.8 },
    { x0: 2.8, x1: 11.8 },
  ];
  const balusterProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.044, 0.14),
    new THREE.Vector2(0.068, 0.36),
    new THREE.Vector2(0.042, 0.64),
    new THREE.Vector2(0.058, 0.78),
    new THREE.Vector2(0.002, 0.8),
  ];
  const balusterGeo = tracker.geo(new THREE.LatheGeometry(balusterProfile, 8));

  for (let s = 0; s < wingSpans.length; s++) {
    const sp = wingSpans[s];
    const spanW = sp.x1 - sp.x0;
    const midX = (sp.x0 + sp.x1) * 0.5;

    const deck = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW, 0.22, 2.2)),
      extMarbleMat
    );
    deck.position.set(midX, -0.08, -6.65);

    const railCoping = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.1, 0.14, 0.24)),
      extMarbleMat
    );
    railCoping.position.set(midX, 0.96, -7.42);

    const railPlinth = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(spanW + 0.1, 0.16, 0.26)),
      extMarbleMat
    );
    railPlinth.position.set(midX, 0.1, -7.42);

    exteriorGroup.add(deck, railCoping, railPlinth);

    for (let bx = sp.x0 + 0.45; bx <= sp.x1 - 0.35; bx += 0.62) {
      const bal = new THREE.Mesh(balusterGeo, extMarbleMat);
      bal.position.set(bx, 0.14, -7.42);
      exteriorGroup.add(bal);
    }
  }

  // 3b. 露台石雕灯柱与暖金宫廷玻璃灯笼（零 PointLight，由自发光与柔辉精灵表达夜色灯火）
  const extLampHalos = [];
  const pierGeo = tracker.geo(new THREE.BoxGeometry(0.38, 1.18, 0.38));
  const pierCapGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.1, 0.46));
  const lanternPoleGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.048, 0.68, 8));
  const lanternCageGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.11, 0.36, 6));
  const lanternRoofGeo = tracker.geo(new THREE.ConeGeometry(0.22, 0.2, 6));
  const lanternFinialGeo = tracker.geo(new THREE.SphereGeometry(0.04, 8, 8));

  const terraceLampXs = [-10.2, -6.4, -2.85, 2.85, 5.4, 8.8];
  for (let i = 0; i < terraceLampXs.length; i++) {
    const lx = terraceLampXs[i];
    const lg = new THREE.Group();
    lg.position.set(lx, 0, -7.42);

    const pier = new THREE.Mesh(pierGeo, extMarbleMat);
    pier.position.y = 0.59;
    const cap = new THREE.Mesh(pierCapGeo, extMarbleMat);
    cap.position.y = 1.22;
    const pole = new THREE.Mesh(lanternPoleGeo, extIronMat);
    pole.position.y = 1.58;
    const collar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.07, 0.015, 6, 12)), extGoldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 1.88;
    const cage = new THREE.Mesh(lanternCageGeo, extLampGlassMat);
    cage.position.y = 2.08;
    const roof = new THREE.Mesh(lanternRoofGeo, extIronMat);
    roof.position.y = 2.34;
    const fin = new THREE.Mesh(lanternFinialGeo, extGoldMat);
    fin.position.y = 2.47;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd27a,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 2.1, 0.08);
    halo.scale.set(0.85, 0.85, 1);
    extLampHalos.push({ mat: haloMat, sprite: halo, phase: i * 1.45 });

    lg.add(pier, cap, pole, collar, cage, roof, fin, halo);
    exteriorGroup.add(lg);
  }

  // 3c. 窗外庭院手绘多叶层霜松与银叶霜花灌木（H.createLayeredFoliageCluster，彻底消除球体/纸锥感，高 <= 3.1m）
  const gardenSpots = [
    { x: -9.5, z: -8.6, w: 2.2, h: 1.9, style: 'snowPine', seed: 101 },
    { x: -6.8, z: -8.9, w: 1.9, h: 1.35, style: 'frostBloom', seed: 113 },
    { x: -4.4, z: -8.7, w: 2.1, h: 1.85, style: 'snowPine', seed: 127 },
    { x: -1.9, z: -9.1, w: 1.8, h: 1.25, style: 'frostBloom', seed: 139 },
    { x: 1.9, z: -9.1, w: 1.8, h: 1.25, style: 'frostBloom', seed: 151 },
    { x: 4.5, z: -8.7, w: 2.1, h: 1.85, style: 'snowPine', seed: 163 },
    { x: 7.4, z: -8.9, w: 1.9, h: 1.4, style: 'frostBloom', seed: 179 },
    { x: 9.8, z: -8.6, w: 2.2, h: 1.95, style: 'snowPine', seed: 191 },
  ];
  for (let i = 0; i < gardenSpots.length; i++) {
    const sp = gardenSpots[i];
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: sp.style,
      width: sp.w,
      height: sp.h,
      depth: 1.45,
      layers: isSoftware ? 5 : 7,
      color: sp.style === 'frostBloom' ? 0xe8f3ff : 0xd0e3ef,
      swayAmp: 0.036,
      withShadow: false,
      seed: sp.seed,
    });
    cluster.position.set(sp.x, 0.08, sp.z);
    exteriorGroup.add(cluster);
    exteriorFoliageClusters.push(cluster);
  }

  // 3d. 窗外暮金/深蓝柔雾大气过渡幕（z = -6.45，严格 < BACK_Z - 1.2）
  const extAtmosphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uLowCol: { value: new THREE.Color(0xffbe7c) },
      uHighCol: { value: new THREE.Color(0x2d4a8a) },
      uOpacity: { value: 0.16 },
      uLightning: { value: 0.0 },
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
      uniform vec3 uLowCol;
      uniform vec3 uHighCol;
      uniform float uOpacity;
      uniform float uLightning;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float drift = noise(vec2(vUv.x * 5.2 + uTime * 0.07, vUv.y * 3.1));
        vec3 col = mix(uLowCol, uHighCol, smoothstep(0.12, 0.85, vUv.y));
        float band = smoothstep(0.98, 0.08, vUv.y) * (0.62 + 0.38 * drift);
        float alpha = band * uOpacity;
        if (uLightning > 0.01) {
          col += vec3(0.84, 0.92, 1.0) * uLightning * 0.65;
          alpha = min(0.88, alpha + uLightning * 0.24);
        }
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const extAtmosphereMesh = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(34, 12.2)),
    extAtmosphereMat
  );
  extAtmosphereMesh.position.set(0, 4.9, -6.45);
  group.add(extAtmosphereMesh);

  // =========================================================================
  // 4. R7 沿宴会高窗斜射入厅的体积光尘（H.createSunbeamDustMotes）+ 窗外星尘微雪 + 窗框折射柔辉
  // =========================================================================
  const moteHandles = [];
  const densityScale = isSoftware ? 0.66 : 1.0;

  // 4a. 三扇公爵府极简菱格高窗斜射入厅的雪瓷白/冰晶蓝/香槟金体积光尘束
  for (let i = 0; i < DINING_WINDOWS.length; i++) {
    const ws = DINING_WINDOWS[i];
    const palette = ws.theme === 'manor_champagne'
      ? [0xf8fbff, 0xf3dfad, 0xd8eeff, 0xffeec4]
      : ws.theme === 'manor_porcelain'
        ? [0xf4f9ff, 0xc7e6ff, 0xf1dca8, 0xa8d5ff]
        : [0xeff7ff, 0xbae6fd, 0xf5e2b5, 0xdbeafe];

    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round(34 * densityScale),
      width: ws.w * 0.95,
      height: 4.8,
      depth: 2.8,
      colors: palette,
      size: 13,
      opacity: 0.32,
      speed: 0.24,
      seed: 411 + i * 37,
    });
    beamMotes.group.position.set(
      ws.x + Math.sin(ws.az) * 1.65,
      ws.y - 1.45,
      -2.35
    );
    beamMotes.group.rotation.set(0.46, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.32, kind: 'interior' });
  }

  // 4b. 正中玫瑰花园玻璃门斜洒入厅的雪瓷冰蓝与香槟金柔润光尘
  const gardenDoorMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(28 * densityScale),
    width: 2.2,
    height: 3.4,
    depth: 2.4,
    colors: [0xf4f9ff, 0xbae6fd, 0xf3dfad, 0xfff8e6],
    size: 12,
    opacity: 0.28,
    speed: 0.20,
    seed: 619,
  });
  gardenDoorMotes.group.position.set(0, 2.15, -2.75);
  gardenDoorMotes.group.rotation.set(0.32, 0, 0);
  group.add(gardenDoorMotes.group);
  moteHandles.push({ handle: gardenDoorMotes, baseOpacity: 0.28, kind: 'interior' });

  // 4c. 窗外庭院星芒流光层（H.createSunbeamDustMotes，位于 z = -8.4，严格在窗外）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(64 * densityScale),
    width: 28,
    height: 8.6,
    depth: 3.2,
    colors: [0xffe7a3, 0xbae6fd, 0xfff5d6, 0x93c5fd],
    size: 16,
    opacity: 0.38,
    speed: 0.18,
    seed: 827,
  });
  extStarMotes.group.position.set(0, 4.8, -8.4);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.38, kind: 'exterior' });

  // 4d. 窗外轻盈漂浮雪尘/花萤（池化 TypedArray，零每帧 GC，z ∈ [-6.6, -9.6]）
  const driftCount = Math.round(110 * densityScale);
  const driftPos = new Float32Array(driftCount * 3);
  const driftVel = new Float32Array(driftCount * 3);
  const driftPhase = new Float32Array(driftCount);
  let rngState = 27481;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let i = 0; i < driftCount; i++) {
    const i3 = i * 3;
    driftPos[i3] = (nextRand() - 0.5) * 28;
    driftPos[i3 + 1] = 0.25 + nextRand() * 9.2;
    driftPos[i3 + 2] = -6.6 - nextRand() * 3.0;
    driftVel[i3] = -0.18 - nextRand() * 0.24;
    driftVel[i3 + 1] = -0.34 - nextRand() * 0.42;
    driftVel[i3 + 2] = (nextRand() - 0.5) * 0.06;
    driftPhase[i] = nextRand() * Math.PI * 2;
  }
  const driftGeo = tracker.geo(new THREE.BufferGeometry());
  driftGeo.setAttribute('position', new THREE.BufferAttribute(driftPos, 3));
  const driftMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff0d4,
    size: 0.22,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const driftPoints = new THREE.Points(driftGeo, driftMat);
  group.add(driftPoints);

  // =========================================================================
  // 5. 零 GC 预分配颜色 Scratch 与实时昼夜天气响应
  // =========================================================================
  const colMistLowDay = new THREE.Color(0xfff1dc);
  const colMistLowDusk = new THREE.Color(0xffb878);
  const colMistLowNight = new THREE.Color(0x2c4b85);

  const colMistHighDay = new THREE.Color(0x93c5fd);
  const colMistHighDusk = new THREE.Color(0x4b4a8c);
  const colMistHighNight = new THREE.Color(0x13224a);

  const colDriftDay = new THREE.Color(0xfff7e2);
  const colDriftDusk = new THREE.Color(0xffd9a0);
  const colDriftNight = new THREE.Color(0xcde8ff);

  const colWinDay = new THREE.Color(0xfff4d8);
  const colWinDusk = new THREE.Color(0xffc98e);
  const colWinNight = new THREE.Color(0x8bc5ff);

  const colBackdropEmissiveDay = new THREE.Color(0xfff6e5);
  const colBackdropEmissiveDusk = new THREE.Color(0xffd6a5);
  const colBackdropEmissiveNight = new THREE.Color(0x88b2f8);

  const tmpLow = new THREE.Color();
  const tmpHigh = new THREE.Color();
  const tmpWin = new THREE.Color();
  const tmpEm = new THREE.Color();

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;

    // 5a. 更新微弧全景画幅视差与昼夜/闪电自发光氛围
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -9.5, camMeta.maxX ?? 9.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      tmpEm.copy(colBackdropEmissiveDay);
      if (dusk > 0.01) tmpEm.lerp(colBackdropEmissiveDusk, dusk * 0.78);
      if (night > 0.01) tmpEm.lerp(colBackdropEmissiveNight, night * 0.85);
      backdrop.material.emissive.copy(tmpEm);
      backdrop.material.emissiveIntensity =
        0.36 + sun * 0.2 + dusk * 0.16 + night * 0.12 + lightning * 0.42;
    }

    // 5c. 窗外暮金/深蓝柔雾薄幕
    tmpLow.copy(colMistLowDay);
    tmpHigh.copy(colMistHighDay);
    if (dusk > 0.01) {
      tmpLow.lerp(colMistLowDusk, dusk * 0.82);
      tmpHigh.lerp(colMistHighDusk, dusk * 0.76);
    }
    if (night > 0.01) {
      tmpLow.lerp(colMistLowNight, night * 0.88);
      tmpHigh.lerp(colMistHighNight, night * 0.9);
    }
    extAtmosphereMat.uniforms.uTime.value = elapsed;
    extAtmosphereMat.uniforms.uLowCol.value.copy(tmpLow);
    extAtmosphereMat.uniforms.uHighCol.value.copy(tmpHigh);
    extAtmosphereMat.uniforms.uOpacity.value =
      0.09 + (e.fogDensity || 0) * 0.2 + dusk * 0.07 + night * 0.08;
    extAtmosphereMat.uniforms.uLightning.value = lightning;

    // 5d. 窗外露台暖金灯柱随夜色亮起并柔和微颤（严控自发光 <= 1.15 防过曝烧白）
    const lampLevel = 0.34 + dusk * 0.42 + night * 0.58;
    extLampGlassMat.emissiveIntensity = Math.min(1.12, 0.58 + lampLevel * 0.52);
    for (let i = 0; i < extLampHalos.length; i++) {
      const lh = extLampHalos[i];
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 5.4 + lh.phase);
      lh.mat.opacity = Math.min(0.24, lampLevel * 0.22 * flk);
      const sc = 0.78 + 0.12 * flk + night * 0.1;
      lh.sprite.scale.set(sc, sc, 1);
    }

    // 5e. 室内外体积光尘束更新
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          const extMult = 0.68 + dusk * 0.34 + night * 0.46 + sun * 0.14;
          uOp.value = Math.min(0.94, item.baseOpacity * extMult);
        } else {
          const intMult = 0.72 + sun * 0.28 + dusk * 0.36 + night * 0.18 + lightning * 0.32;
          uOp.value = Math.min(0.95, item.baseOpacity * intMult);
        }
      }
    }

    // 5f. 窗外轻盈漂浮雪尘/星芒更新（零每帧分配）
    tmpLow.copy(colDriftDay);
    if (dusk > 0.01) tmpLow.lerp(colDriftDusk, dusk * 0.68);
    if (night > 0.01) tmpLow.lerp(colDriftNight, night * 0.8);
    driftMat.color.copy(tmpLow);
    driftMat.opacity = Math.min(0.86, 0.44 + dusk * 0.22 + night * 0.28);

    const posAttr = driftGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.25;
    for (let i = 0; i < driftCount; i++) {
      const i3 = i * 3;
      const ph = driftPhase[i];
      let x = arr[i3] + (driftVel[i3] * gust + Math.sin(elapsed * 0.88 + ph) * 0.22) * safeDt;
      let y = arr[i3 + 1] + driftVel[i3 + 1] * safeDt;
      let z = arr[i3 + 2] + (driftVel[i3 + 2] + Math.cos(elapsed * 0.62 + ph) * 0.06) * safeDt;

      if (y < 0.15) y = 9.45;
      else if (y > 9.6) y = 0.2;
      if (x < -14.2) x = 14.2;
      else if (x > 14.2) x = -14.2;
      if (z < -9.7) z = -6.6;
      else if (z > -6.55) z = -9.6;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 5g. 窗外常春藤蔓与霜松霜花灌木随风微摆
    for (let i = 0; i < exteriorFoliageClusters.length; i++) {
      exteriorFoliageClusters[i].update(elapsed + i * 0.55, e);
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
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
 * js/world3d/layers/dining/near.js
 * 场景 #5「公爵府 · 贵族宴会餐厅（dining）」前景框景、中景建筑精修与全接地阴影层（R2 / R3 / R4）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心职责：
 * 1. R2 前景电影级移轴框景（严格置于 z > walkBounds.maxZ + 0.5，留空中央长餐桌与主通道）：
 *    三跨宏伟斜角哥特宴会拱廊（H.createExtrudedGothicArch）+ 紧贴拱柱鎏金挂架的皇家蓝鎏金丝绒垂幔
 *    （H.createDrapedFabricBanner，无梳齿吊棍，配 Lathe 编织丝穗束腰）；
 * 2. R3 中景宴会厅立面精修：
 *    - 保留 dining.js 单一精致哥特彩窗石套与统一弧拱花园玻璃门，绝不叠套双窗框/双门拱；
 *    - 可逆替换三扇高窗旧圆柱帘与悬空束带环，前移避墙避壁柱并精准对齐腰线束带；
 *    - 正中花园门上方与东西翼墙悬垂高精雪晶鸢尾纹章大挂毯（远离拱顶且绝不与主挂毯碰撞）；
 * 3. R4 地坪礼仪修饰与全场景精准接触阴影（H.createContactShadowDecal）：
 *    - 绯红宴会大地毯四周保留极薄齐平织金压边（移除湿滑反光层、平地压毯杆与方盒卡扣）；
 *    - 覆盖长餐桌及 8 条桌腿、12 把餐椅、百年银器酒柜、2 座鲜花壁龛、8 根壁柱、4 扇门扉与前景拱柱。
 */

function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dining_layer_near';

  // 用于 dispose() 时 100% 无损恢复 dining.js 原始低模窗帘圆柱可见性
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  const BACK_Z = -5.1;
  const HALL_W = 31.2;
  const HALL_H = 8.4;
  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -15,
    maxX: 15,
    minZ: -2.4,
    maxZ: 2.6,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5 = 3.1），且稳落于主地坪 z <= 4.6 之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.6) + 1.55, 4.15);

  // 安全克隆共享 PBR 微浮雕贴图以配置独立平铺倍率，绝不污染全局贴图库
  function cloneRepeatMap(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return null;
    const c = tex.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return tracker.tex(c);
  }

  const plasterNormal = worldTex && worldTex.normals ? worldTex.normals.plaster : null;
  const plasterBump = worldTex && worldTex.bumps ? worldTex.bumps.plaster : null;
  const plasterRough = worldTex && worldTex.roughness ? worldTex.roughness.plaster : null;
  const marbleNormal = worldTex && worldTex.normals ? worldTex.normals.marble : null;
  const marbleBump = worldTex && worldTex.bumps ? worldTex.bumps.marble : null;
  const marbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;

  function makeStoneSurface(kind = 'plaster', rx = 1, ry = 1, ns = 0.30, bumpScale = 0.018) {
    const isMarble = kind === 'marble';
    const baseN = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const baseB = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const baseR = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    const tiled = rx !== 1 || ry !== 1;
    const nMap = baseN ? (tiled ? cloneRepeatMap(baseN, rx, ry) : baseN) : null;
    const bMap = !nMap && baseB ? (tiled ? cloneRepeatMap(baseB, rx, ry) : baseB) : null;
    const rMap = baseR ? (tiled ? cloneRepeatMap(baseR, rx, ry) : baseR) : null;
    const out = {};
    if (nMap) {
      out.normalMap = nMap;
      out.normalScale = new THREE.Vector2(ns, ns);
    } else if (bMap) {
      out.bumpMap = bMap;
      out.bumpScale = bumpScale;
    }
    if (rMap) out.roughnessMap = rMap;
    return out;
  }

  function refineArchStone(arch, kind = 'plaster') {
    if (!arch || !arch.stoneMat) return arch;
    const sm = arch.stoneMat;
    const isMarble = kind === 'marble';
    const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    if (nMap) {
      sm.normalMap = nMap;
      sm.normalScale = new THREE.Vector2(isMarble ? 0.24 : 0.30, isMarble ? 0.24 : 0.30);
      sm.bumpMap = null;
      sm.bumpScale = 0;
    } else {
      sm.normalMap = null;
      sm.bumpMap = bMap || null;
      sm.bumpScale = 0.016;
    }
    sm.roughnessMap = rMap || null;
    sm.roughness = isMarble ? 0.62 : 0.72;
    sm.needsUpdate = true;
    return arch;
  }

  // =========================================================================
  // 共享 PBR 纯净整石与雪瓷大理石微颗粒建筑材质库（全归 tracker 托管）
  // =========================================================================
  const mats = {
    carvedCream: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xece6da,
      ...makeStoneSurface('plaster', 1.5, 1.5, 0.30, 0.018),
      roughness: 0.72,
      metalness: 0.06,
    })),
    carvedStoneTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2dbcf,
      ...makeStoneSurface('plaster', 2, 1, 0.32, 0.018),
      roughness: 0.68,
      metalness: 0.07,
    })),
    carvedStoneFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6dfd2,
      ...makeStoneSurface('plaster', 12, 1, 0.30, 0.018),
      roughness: 0.72,
      metalness: 0.06,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4f7fc,
      ...makeStoneSurface('marble', 2, 2, 0.24, 0.016),
      roughness: 0.26,
      metalness: 0.08,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe4ebf6,
      ...makeStoneSurface('marble', 2, 1, 0.26, 0.018),
      roughness: 0.34,
      metalness: 0.07,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecd084,
      roughness: 0.23,
      metalness: 0.9,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc99c47,
      roughness: 0.32,
      metalness: 0.86,
    })),
    deepMahogany: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b1d17,
      roughness: 0.38,
      metalness: 0.08,
    })),
  };

  // 高精度程序化皇家蓝丝绒织金边窗帘贴图（优雅织金下摆，彻底取代僵硬圆柱梳齿流苏）
  function makeVelvetCurtainTex(primaryHex = '#133a94', accentHex = '#e8c776') {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 256, 0);
    bg.addColorStop(0.0, '#0a2159');
    bg.addColorStop(0.25, primaryHex);
    bg.addColorStop(0.5, '#1d4fc2');
    bg.addColorStop(0.75, primaryHex);
    bg.addColorStop(1.0, '#0a2159');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 512);

    // 柔和锦缎菱格暗纹
    g.strokeStyle = 'rgba(232, 199, 118, 0.11)';
    g.lineWidth = 1.4;
    for (let y = 24; y < 460; y += 36) {
      for (let x = 24; x < 256; x += 36) {
        g.beginPath();
        g.moveTo(x, y - 12); g.lineTo(x + 12, y); g.lineTo(x, y + 12); g.lineTo(x - 12, y);
        g.closePath();
        g.stroke();
      }
    }

    // 侧边织金滚边与底部重工织金云纹下摆
    g.fillStyle = accentHex;
    g.fillRect(6, 0, 6, 512);
    g.fillRect(244, 0, 6, 512);
    g.fillRect(0, 488, 256, 12);
    g.fillStyle = 'rgba(232, 199, 118, 0.78)';
    g.fillRect(0, 476, 256, 4);
    g.fillRect(0, 466, 256, 2);

    // 底部绣金小菱星点缀
    g.fillStyle = '#fef3c7';
    for (let x = 18; x < 248; x += 22) {
      g.beginPath();
      g.moveTo(x, 479); g.lineTo(x + 4, 483); g.lineTo(x, 487); g.lineTo(x - 4, 483);
      g.closePath();
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const velvetCurtainTex = makeVelvetCurtainTex('#133a94', '#e8c776');

  function applyCustomFabricTex(bannerHandle, tex) {
    if (!bannerHandle || !tex || !bannerHandle.clothMesh || !bannerHandle.clothMesh.material) return;
    bannerHandle.clothMesh.material.map = tex;
    bannerHandle.clothMesh.material.needsUpdate = true;
  }

  // 收集全部可动垂坠帷幕/挂毯用于室内暖气流微摆
  const swayingFabrics = [];
  function registerFabric(handle, phase, draftScale = 1.0) {
    if (handle && typeof handle.update === 'function') {
      swayingFabrics.push({ handle, phase, draftScale });
    }
  }

  function addContactShadow(
    x,
    z,
    w,
    d,
    opacity = 0.42,
    { shape = 'oval', y = 0.011, rotY = 0, color = 0x101420 } = {}
  ) {
    const decal = H.createContactShadowDecal(tracker, { w, d, opacity, y, shape, color });
    decal.position.set(x, y, z);
    if (rotY) decal.rotation.y = rotY;
    group.add(decal);
    return decal;
  }

  // =========================================================================
  // 1. R2 前景电影级移轴框景（z = frontArchZ = 4.15 > walkBounds.maxZ + 0.5）
  //    三跨哥特宴会拱廊：中央主跨净宽 11.4m（内缘 ±5.70m），完整留空中央长餐桌、
  //    双水晶吊灯与玫瑰花园正门，hero / near / props / far 四机位零遮挡！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'dining_near_foreground_arcade';
  group.add(fgGroup);

  const frontArchSpecs = [
    { x: -11.15, width: 7.82 },
    { x: 0.0, width: 12.4 },
    { x: 11.15, width: 7.82 },
  ];

  for (let i = 0; i < frontArchSpecs.length; i++) {
    const spec = frontArchSpecs[i];
    const arch = refineArchStone(H.createExtrudedGothicArch(tracker, {
      width: spec.width,
      height: 8.12,
      frameWidth: 0.52,
      depth: 0.54,
      springRatio: 0.63,
      color: 0xe8e2d6,
      accentColor: 0xe8c776,
      tracery: false,
      pillarBases: true,
      withShadow: true,
    }), 'plaster');
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  }

  // 双联石柱接缝处增设雪瓷大理石线脚柱身、拱肩实心壁柱、鎏金柱头带、拱肩纹章宝石与顶部托架
  const coupledPierXs = [-6.72, 6.72];
  const seamShaftGeo = tracker.geo(new THREE.BoxGeometry(0.18, 4.96, 0.72));
  const seamSpandrelGeo = tracker.geo(new THREE.BoxGeometry(0.84, 2.50, 0.56));
  const seamBaseGeo = tracker.geo(new THREE.BoxGeometry(1.36, 0.24, 0.84));
  const seamCapGeo = tracker.geo(new THREE.BoxGeometry(1.42, 0.24, 0.84));
  const seamGoldBandGeo = tracker.geo(new THREE.BoxGeometry(1.48, 0.07, 0.88));
  const seamCorbelGeo = tracker.geo(new THREE.BoxGeometry(0.46, 0.44, 0.78));
  const seamGemGeo = tracker.geo(new THREE.OctahedronGeometry(0.21, 0));

  for (let i = 0; i < coupledPierXs.length; i++) {
    const px = coupledPierXs[i];
    const shaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    shaft.position.set(px, 2.48, frontArchZ);
    // 拱肩实心壁柱：前面 4.51 严密承托宝石，背面 3.95 供高悬仪仗吊旗(z=3.86, rotY=PI)托架牢靠插入
    const spandrelPier = new THREE.Mesh(seamSpandrelGeo, mats.marbleRelief);
    spandrelPier.position.set(px, 6.45, frontArchZ + 0.08);
    const base = new THREE.Mesh(seamBaseGeo, mats.marblePlinth);
    base.position.set(px, 0.12, frontArchZ);
    const cap = new THREE.Mesh(seamCapGeo, mats.carvedStoneTrim);
    cap.position.set(px, 5.02, frontArchZ);
    const goldBand = new THREE.Mesh(seamGoldBandGeo, mats.champagneGold);
    goldBand.position.set(px, 5.18, frontArchZ);
    const corbel = new THREE.Mesh(seamCorbelGeo, mats.carvedStoneTrim);
    corbel.position.set(px, 7.86, frontArchZ);
    const gem = new THREE.Mesh(seamGemGeo, mats.champagneGold);
    gem.position.set(px, 7.18, frontArchZ + 0.36);
    gem.scale.set(0.84, 1.32, 0.44);
    fgGroup.add(shaft, spandrelPier, base, cap, goldBand, corbel, gem);
  }

  // 前景顶部连续雕花檐口横梁与鎏金饰带，严密衔接 y = 8.4 藻井天花（高仰角亦无悬浮）
  const fgFrieze = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(HALL_W - 0.1, 0.42, 0.72)),
    mats.carvedStoneFrieze
  );
  fgFrieze.position.set(0, 8.2, frontArchZ);
  const fgGoldLine = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(HALL_W, 0.075, 0.78)),
    mats.champagneGold
  );
  fgGoldLine.position.set(0, 7.98, frontArchZ);
  const fgCrown = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(HALL_W, 0.14, 0.82)),
    mats.carvedStoneTrim
  );
  fgCrown.position.set(0, 8.38, frontArchZ);
  fgGroup.add(fgFrieze, fgGoldLine, fgCrown);

  // 前景皇家蓝鎏金丝绒礼仪束腰垂幔（移至拱内净面 z=3.84、面向室内 rotY=PI、收至拱洞净空并补鎏金墙柱杆托，彻底消除切穿前景石拱！）
  const fgCurtainZ = frontArchZ - 0.31; // 3.84m，净避实心前景石拱
  const fgCurtainH = 4.84;
  const fgCurtainCenterY = 2.45; // 顶杆 4.87 < 柱头底 4.90，底缘 0.03（优雅垂地）
  const fgWaistY = fgCurtainCenterY - 0.12 * fgCurtainH; // 严格对齐 createDrapedFabricBanner downT=0.62 束腰位
  const fgCurtainSpecs = [
    { x: -14.60, w: 0.80, side: -1, pierX: -15.06, phase: 0.3 },
    { x: -7.68, w: 0.80, side: 1, pierX: -7.24, phase: 1.1 },
    { x: -5.74, w: 0.80, side: -1, pierX: -6.20, phase: 1.9 },
    { x: 5.74, w: 0.80, side: 1, pierX: 6.20, phase: 2.7 },
    { x: 7.68, w: 0.80, side: -1, pierX: 7.24, phase: 3.5 },
    { x: 14.60, w: 0.80, side: 1, pierX: 15.06, phase: 4.3 },
  ];

  const tieRingGeo = tracker.geo(new THREE.TorusGeometry(0.24, 0.022, 8, 20));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.052, 12, 10));
  // 精雕 Lathe 编织宫廷丝穗（多层束节与自然垂瓣，彻底替代粗糙圆锥）
  const tieTasselGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.044, 0.012),
    new THREE.Vector2(0.048, 0.058),
    new THREE.Vector2(0.036, 0.135),
    new THREE.Vector2(0.024, 0.178),
    new THREE.Vector2(0.038, 0.205),
    new THREE.Vector2(0.034, 0.232),
    new THREE.Vector2(0.014, 0.252),
    new THREE.Vector2(0.002, 0.265),
  ], 14));
  const bracketMountGeo = tracker.geo(new THREE.CylinderGeometry(0.068, 0.074, 0.055, 14));
  bracketMountGeo.rotateZ(Math.PI * 0.5);
  const bracketArmGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.16, 10));
  bracketArmGeo.rotateX(Math.PI * 0.5);
  const swagPinPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.058, 0.030, 12));
  swagPinPlateGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < fgCurtainSpecs.length; i++) {
    const cc = fgCurtainSpecs[i];
    const curtain = H.createDrapedFabricBanner(tracker, {
      style: 'curtain',
      width: cc.w,
      height: fgCurtainH,
      primaryColor: '#133a94',
      accentColor: '#e8c776',
      emblem: 'none',
      pleats: 5,
      foldDepth: 0.060,
      tieBack: true,
      fringe: false,
      withRod: false,
      anchor: 'center',
    });
    applyCustomFabricTex(curtain, velvetCurtainTex);
    curtain.position.set(cc.x, fgCurtainCenterY, fgCurtainZ);
    curtain.rotation.y = Math.PI;
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.42);

    // 统一单杆锚定拱柱内壁与石拱背面的鎏金挂杆、精致球形端头与回转托架（彻底告别双杆叠错与突兀悬伸）
    const rodY = fgCurtainCenterY + fgCurtainH * 0.5 + 0.02;
    const mountPlate = new THREE.Mesh(bracketMountGeo, mats.champagneGold);
    mountPlate.position.set(cc.pierX, rodY, fgCurtainZ + 0.02);
    const outerEndX = cc.x - cc.side * (cc.w * 0.5 + 0.04);
    const sideTieLen = Math.abs(cc.pierX - outerEndX);
    const sideTie = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, sideTieLen, 10)), mats.champagneGold);
    sideTie.rotation.z = Math.PI * 0.5;
    sideTie.position.set((cc.pierX + outerEndX) * 0.5, rodY, fgCurtainZ);
    const rodFinial = new THREE.Mesh(tieBossGeo, mats.champagneGold);
    rodFinial.scale.setScalar(0.86);
    rodFinial.position.set(outerEndX, rodY, fgCurtainZ);
    const rearArm = new THREE.Mesh(bracketArmGeo, mats.antiqueBrass);
    rearArm.position.set(cc.pierX, rodY, fgCurtainZ + 0.08);
    fgGroup.add(mountPlate, sideTie, rodFinial, rearArm);

    // 严格对齐束腰高度（fgWaistY）的鎏金绳环与 Lathe 编织丝穗（位于面向室内的 -Z 侧）
    const ring = new THREE.Mesh(tieRingGeo, mats.champagneGold);
    ring.rotation.x = Math.PI * 0.5;
    ring.scale.set(1.06, 0.50, 1.0);
    ring.position.set(cc.x, fgWaistY, fgCurtainZ - 0.04);
    const boss = new THREE.Mesh(tieBossGeo, mats.antiqueBrass);
    boss.position.set(cc.x + cc.side * 0.26, fgWaistY, fgCurtainZ - 0.07);
    const tassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tassel.position.set(cc.x + cc.side * 0.26, fgWaistY - 0.28, fgCurtainZ - 0.07);
    fgGroup.add(ring, boss, tassel);
  }

  // 上缘拱肩斜挂皇家蓝鎏金丝绒垂幔（移至拱内净面 z=3.84，按拱肩斜率反置 rotZ，配挂杆与双端鎏金墙花托座钉牢实心石拱）
  const swagBays = [
    { bayX: -11.15, offX: 2.98, w: 1.48, y: 6.36, slope: 0.52 },
    { bayX: 0.0, offX: 5.06, w: 1.72, y: 6.22, slope: 0.38 },
    { bayX: 11.15, offX: 2.98, w: 1.48, y: 6.36, slope: 0.52 },
  ];
  for (let b = 0; b < swagBays.length; b++) {
    const sb = swagBays[b];
    for (const side of [-1, 1]) {
      const swag = H.createDrapedFabricBanner(tracker, {
        style: 'curtain',
        width: sb.w,
        height: 0.72,
        primaryColor: '#133a94',
        accentColor: '#e8c776',
        emblem: 'none',
        pleats: 4,
        foldDepth: 0.045,
        tieBack: false,
        fringe: false,
        withRod: true,
        anchor: 'center',
      });
      applyCustomFabricTex(swag, velvetCurtainTex);
      const sx = sb.bayX + side * sb.offX;
      const rotZ = -side * sb.slope;
      swag.position.set(sx, sb.y, fgCurtainZ);
      swag.rotation.order = 'ZYX';
      swag.rotation.set(0, Math.PI, rotZ);
      fgGroup.add(swag);
      registerFabric(swag, b * 1.7 + (side > 0 ? 0.65 : 0.0), 0.24);

      // 双端鎏金垂幔固定托座（直连实心前景石拱背面 z=3.92）
      const halfSpan = sb.w * 0.40;
      const topH = 0.36;
      [-1, 1].forEach((endS) => {
        const lx = endS * halfSpan;
        const ly = topH;
        const wx = sx + lx * Math.cos(rotZ) - ly * Math.sin(rotZ);
        const wy = sb.y + lx * Math.sin(rotZ) + ly * Math.cos(rotZ);
        const pinArm = new THREE.Mesh(bracketArmGeo, mats.antiqueBrass);
        pinArm.position.set(wx, wy, fgCurtainZ + 0.08);
        const pinPlate = new THREE.Mesh(swagPinPlateGeo, mats.champagneGold);
        pinPlate.position.set(wx, wy, fgCurtainZ + 0.12);
        const pinBoss = new THREE.Mesh(tieBossGeo, mats.champagneGold);
        pinBoss.scale.setScalar(0.68);
        pinBoss.position.set(wx, wy, fgCurtainZ - 0.01);
        fgGroup.add(pinArm, pinPlate, pinBoss);
      });
    }
  }

  // =========================================================================
  // 2. R3 中景宴会厅立面精修（单一彩窗石套与统一花园弧拱 + 前移避墙窗帘 + 高精皇家纹章挂毯）
  // =========================================================================
  const midFacadeGroup = new THREE.Group();
  midFacadeGroup.name = 'dining_near_midground_facade';
  group.add(midFacadeGroup);

  // 2a. 保留 dining.js createGothicWindow 单一精致哥特彩窗石套（已移除重复 winArch，消除双框叠模）
  //     可逆隐藏三扇高窗旧圆柱占位帘与悬空旧束带环，改换前移避墙避柱的皇家蓝丝绒长幔
  const highWindowXs = [-8.0, -3.7, 6.9];
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpDrapePos = new THREE.Vector3();
    let hiddenOldDrapes = 0;
    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpDrapePos);
      if (tmpDrapePos.z < BACK_Z + 0.24 || tmpDrapePos.z > BACK_Z + 0.88) return;

      // 隐藏旧圆柱窗帘（height 3.8 / 3.4）
      if (gType === 'CylinderGeometry') {
        const h = p.height || 0;
        if (Math.abs(h - 3.8) <= 0.08 || Math.abs(h - 3.4) <= 0.08) {
          hideTemporarily(obj);
          hiddenOldDrapes++;
        }
        return;
      }

      // 隐藏旧悬空金色束带环（TorusGeometry radius=0.20, tube=0.038）
      if (
        gType === 'TorusGeometry' &&
        Math.abs((p.radius || 0) - 0.2) < 0.02 &&
        Math.abs((p.tube || 0) - 0.038) < 0.01 &&
        tmpDrapePos.y > 2.4 &&
        tmpDrapePos.y < 4.6
      ) {
        hideTemporarily(obj);
      }
    });

    if (hiddenOldDrapes > 0) {
      const winDrapeZ = BACK_Z + 0.66; // 前移避开后墙(-4.98)、护墙腰线(-4.78)及彩窗石套与窗台(-4.54)
      const winDrapeH = 7.46;
      const winDrapeCenterY = 3.78; // 顶缘 7.51（严密收于帘盒下），底缘 0.05（优雅垂地）
      const winWaistY = winDrapeCenterY - 0.12 * winDrapeH; // 精确束腰高度 2.885m

      const valanceFrontGeo = tracker.geo(new THREE.BoxGeometry(2.66, 0.2, 0.16));
      const valanceGoldGeo = tracker.geo(new THREE.BoxGeometry(2.70, 0.046, 0.20));
      const valanceReturnGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.2, 0.56));
      const winTieRingGeo = tracker.geo(new THREE.TorusGeometry(0.185, 0.018, 8, 18));

      for (let i = 0; i < highWindowXs.length; i++) {
        const wx = highWindowXs[i];
        // 顶部雕花鎏金帘盒及贴墙侧挡板（总宽 2.66m => 半宽 1.33 < 1.38，彻底避开全部壁柱！）
        const valance = new THREE.Mesh(valanceFrontGeo, mats.carvedStoneTrim);
        valance.position.set(wx, 7.62, winDrapeZ);
        const valGold = new THREE.Mesh(valanceGoldGeo, mats.champagneGold);
        valGold.position.set(wx, 7.51, winDrapeZ + 0.02);
        const retL = new THREE.Mesh(valanceReturnGeo, mats.carvedStoneTrim);
        retL.position.set(wx - 1.28, 7.62, BACK_Z + 0.42);
        const retR = new THREE.Mesh(valanceReturnGeo, mats.carvedStoneTrim);
        retR.position.set(wx + 1.28, 7.62, BACK_Z + 0.42);
        midFacadeGroup.add(valance, valGold, retL, retR);

        for (const side of [-1, 1]) {
          // 宽 0.56m 居中 wx ± 1.06 => 外缘 ±1.34 < 1.38（零穿壁柱 x=5.1/-1.9/-6.0）
          const cx = wx + side * 1.06;
          const wDrape = H.createDrapedFabricBanner(tracker, {
            style: 'curtain',
            width: 0.56,
            height: winDrapeH,
            primaryColor: '#133a94',
            accentColor: '#e8c776',
            emblem: 'none',
            pleats: 4,
            foldDepth: 0.065,
            tieBack: true,
            fringe: false,
            withRod: false,
            anchor: 'center',
          });
          applyCustomFabricTex(wDrape, velvetCurtainTex);
          wDrape.position.set(cx, winDrapeCenterY, winDrapeZ);
          midFacadeGroup.add(wDrape);
          registerFabric(wDrape, i * 1.4 + (side > 0 ? 0.6 : 0.0), 0.16);

          // 严格贴合新窗帘束腰（winWaistY = 2.885m）的鎏金束带环与 Lathe 编织丝穗
          const wRing = new THREE.Mesh(winTieRingGeo, mats.champagneGold);
          wRing.rotation.x = Math.PI * 0.5;
          wRing.scale.set(1.06, 0.44, 1.0);
          wRing.position.set(cx, winWaistY, winDrapeZ + 0.055);
          const wBoss = new THREE.Mesh(tieBossGeo, mats.antiqueBrass);
          wBoss.scale.setScalar(0.84);
          wBoss.position.set(cx + side * 0.21, winWaistY, winDrapeZ + 0.07);
          const wTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
          wTassel.scale.setScalar(0.84);
          wTassel.position.set(cx + side * 0.21, winWaistY - 0.23, winDrapeZ + 0.07);
          midFacadeGroup.add(wRing, wBoss, wTassel);
        }
      }
    }
  }

  // 2b. 正中玫瑰花园弧拱玻璃门由 dining.js 统一构建单一精雕石拱（彻底零叠框）
  // 2c. 8 根后墙壁柱与红木护墙板由 dining.js 真 3D 雕花完整呈现（已删除冗余壁柱肋条与护墙板白色贴片，彻底零 Z-fighting）
  const pilasterXs = [-13.6, -9.9, -6.0, -1.9, 1.9, 5.1, 8.8, 13.6];

  // 2d. 后墙顶檐下连续石雕齿饰（plaster 整石 PBR 微浮雕，InstancedMesh 单批次绘制）
  {
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.16, 0.14, 0.2));
    const xs = [];
    for (let dx = -15.0; dx <= 15.0; dx += 0.54) {
      xs.push(dx);
    }
    const dentils = new THREE.InstancedMesh(dentilGeo, mats.carvedStoneTrim, xs.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < xs.length; i++) {
      dummy.position.set(xs[i], HALL_H - 0.48, BACK_Z + 0.26);
      dummy.updateMatrix();
      dentils.setMatrixAt(i, dummy.matrix);
    }
    dentils.instanceMatrix.needsUpdate = true;
    midFacadeGroup.add(dentils);
  }

  // 2e. 维斯特利亚家族官方 GPT 皇家蓝鎏金纹章挂毯与礼仪吊旗（统一 H.createHeraldicBannerMesh：crest_vesteria_master & banner_vesteria_hallway）
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'dining_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const heraldicBanners = [];
  const tapestrySpecs = [
    // 正中花园门牌匾上方（x=0, y=6.76, h=1.66 => 底缘 y=5.93，净高出拱顶 1.27m、净高出门牌 0.59m！1:1 搭载主纹章）
    {
      x: 0.0, y: 6.76, z: BACK_Z + 0.27, rotY: 0,
      textureKey: 'crest_vesteria_master', w: 1.72, h: 1.66, hemStyle: 'straight', withFringe: false,
      pleats: 3, fold: 0.045, phase: 0.4, draftScale: 0.24,
    },
    // 西端墙高区（避开起居室/长廊门扉与两幅侧墙油画，长轴挂旗搭载 banner_vesteria_hallway）
    {
      x: -HALL_W * 0.5 + 0.28, y: 6.18, z: -0.15, rotY: Math.PI * 0.5,
      textureKey: 'banner_vesteria_hallway', w: 1.48, h: 2.28, hemStyle: 'straight', withFringe: true,
      pleats: 3, fold: 0.055, phase: 2.4, draftScale: 0.28,
    },
    // 东端墙高区（厨房门上方，1:1 端庄呈现维斯特利亚家族主徽）
    {
      x: HALL_W * 0.5 - 0.28, y: 6.18, z: 0.3, rotY: -Math.PI * 0.5,
      textureKey: 'crest_vesteria_master', w: 1.80, h: 1.86, hemStyle: 'straight', withFringe: false,
      pleats: 3, fold: 0.05, phase: 3.1, draftScale: 0.28,
    },
    // 前景双联拱柱高处维斯特利亚皇家蓝仪仗燕尾吊旗（翻正 rotY: Math.PI 贴靠 z=3.86，托架向 +Z 严密插入拱肩石柱背面 z=3.95）
    {
      x: -6.72, y: 6.24, z: 3.86, rotY: Math.PI,
      textureKey: 'banner_vesteria_hallway', w: 0.72, h: 1.88, hemStyle: 'swallowtail', withFringe: true,
      pleats: 3, fold: 0.045, phase: 3.9, draftScale: 0.42,
    },
    {
      x: 6.72, y: 6.24, z: 3.86, rotY: Math.PI,
      textureKey: 'banner_vesteria_hallway', w: 0.72, h: 1.88, hemStyle: 'swallowtail', withFringe: true,
      pleats: 3, fold: 0.045, phase: 4.6, draftScale: 0.42,
    },
  ];

  for (let i = 0; i < tapestrySpecs.length; i++) {
    const ts = tapestrySpecs[i];
    let tap = null;
    if (typeof H.createHeraldicBannerMesh === 'function') {
      tap = H.createHeraldicBannerMesh(tracker, {
        textureKey: ts.textureKey,
        width: ts.w,
        height: ts.h,
        hemStyle: ts.hemStyle,
        pleats: ts.pleats,
        foldDepth: ts.fold,
        withRod: true,
        withFringe: ts.withFringe,
        withBrackets: true,
        goldColor: 0xe8c776,
        anchor: 'center',
      });
    } else {
      const hTex = typeof worldTex?.heraldryTexture === 'function'
        ? worldTex.heraldryTexture(ts.textureKey)
        : worldTex?.artTexture?.(ts.textureKey);
      tap = H.createDrapedFabricBanner(tracker, {
        style: ts.hemStyle === 'swallowtail' ? 'banner' : 'tapestry',
        width: ts.w,
        height: ts.h,
        primaryColor: '#1658eb',
        accentColor: '#e8c776',
        emblem: 'crystal',
        pleats: ts.pleats,
        foldDepth: ts.fold,
        swallowtail: ts.hemStyle === 'swallowtail',
        tieBack: false,
        fringe: ts.withFringe,
        withRod: true,
        anchor: 'center',
      });
      if (hTex) applyCustomFabricTex(tap, hTex);
    }
    tap.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) tap.rotation.y = ts.rotY;
    tapestryGroup.add(tap);
    heraldicBanners.push(tap);
    registerFabric(tap, ts.phase, ts.draftScale);
  }

  // =========================================================================
  // 3. R4 地坪礼仪修饰（极薄齐平织金压边，已移除湿滑镜面叠片、平地压毯杆与方盒卡扣）+ 全覆盖精准接触阴影
  // =========================================================================
  const floorTrimGroup = new THREE.Group();
  floorTrimGroup.name = 'dining_near_floor_refinement';
  group.add(floorTrimGroup);

  // 3a. 绯红宴会大地毯（w=20.6, d=5.9, z=-0.35 => x∈[-10.3,+10.3], z∈[-3.30,+2.60], 顶面 y=0.010m）
  //     保留极薄齐平织金压边（顶面 y=0.012m，低于接触阴影 0.016-0.018m 与主角靴影 0.030m）
  const CARPET_W = 20.6;
  const CARPET_D = 5.9;
  const CARPET_Z = -0.35;
  const carpetEdgeXGeo = tracker.geo(new THREE.BoxGeometry(CARPET_W + 0.04, 0.004, 0.042));
  // 左右织金压边精准夹在南北压边内缘之间（长度 CARPET_D - 0.102），四角零共面重叠 Z-fighting
  const carpetEdgeZGeo = tracker.geo(new THREE.BoxGeometry(0.042, 0.004, CARPET_D - 0.102));

  for (const sz of [-1, 1]) {
    const bar = new THREE.Mesh(carpetEdgeXGeo, mats.champagneGold);
    bar.position.set(0, 0.010, CARPET_Z + sz * (CARPET_D * 0.5 - 0.03));
    floorTrimGroup.add(bar);
  }
  for (const sx of [-1, 1]) {
    const bar = new THREE.Mesh(carpetEdgeZGeo, mats.champagneGold);
    bar.position.set(sx * (CARPET_W * 0.5 - 0.03), 0.010, CARPET_Z);
    floorTrimGroup.add(bar);
  }

  // 3c. 全场景精准接触阴影（落于大地毯 y=0.010m 上方的桌椅双层接触 AO，彻底压实长桌腿与 12 把高背餐椅腿在红地毯上的接地感！）
  const TABLE_CX = 0.3;
  const TABLE_CZ = -1.10;
  const TABLE_D = 1.44;

  // 1) 中央大长餐桌整体底部软环境光遮蔽 + 8 根红木鎏金桌腿柔和双层接触 AO（近景清晰贴地、杜绝生硬黑圆斑）
  addContactShadow(TABLE_CX, TABLE_CZ, 13.85, 2.32, 0.40, { shape: 'rect', y: 0.014, color: 0x120912 });
  const legXs = [-5.8, -2.0, 2.0, 5.8];
  const legZs = [-TABLE_D * 0.38, TABLE_D * 0.38];
  for (let ix = 0; ix < legXs.length; ix++) {
    for (let iz = 0; iz < legZs.length; iz++) {
      const wx = TABLE_CX + legXs[ix];
      const wz = TABLE_CZ + legZs[iz];
      addContactShadow(wx, wz, 0.48, 0.48, 0.30, {
        shape: 'oval',
        y: 0.015,
        color: 0x140a14,
      });
      const legCore = addContactShadow(wx, wz, 0.24, 0.24, 0.44, {
        shape: 'oval',
        y: 0.0165,
        color: 0x0f0810,
      });
      legCore.renderOrder = 3;
    }
  }

  // 2) 全部 12 把贵族高背餐椅柔和双层接触阴影（精准同步校准后的椅位与四条车花椅腿世界偏移，柔和羽化无硬圈）
  const headChairXs = [-6.88, 7.48];
  for (let h = 0; h < headChairXs.length; h++) {
    const hcx = headChairXs[h];
    addContactShadow(hcx, TABLE_CZ, 0.96, 0.96, 0.36, { shape: 'rect', y: 0.015, color: 0x120912 });
    // 主椅旋转 ±90° 后 4 条腿世界偏移为 (±0.227, ±0.252)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const lx = hcx + sx * 0.227;
        const lz = TABLE_CZ + sz * 0.252;
        addContactShadow(lx, lz, 0.30, 0.30, 0.26, { shape: 'oval', y: 0.0155, color: 0x140a14 });
        const footCore = addContactShadow(lx, lz, 0.19, 0.19, 0.42, { shape: 'oval', y: 0.0165, color: 0x0f0810 });
        footCore.renderOrder = 3;
      }
    }
  }
  const backChairXs = [-5.18, -4.16, -3.14, -2.12, -1.10, 1.46, 2.52, 3.58, 4.64, 5.70];
  const backChairZ = TABLE_CZ - 1.12;
  for (let i = 0; i < backChairXs.length; i++) {
    const bcx = backChairXs[i];
    addContactShadow(bcx, backChairZ, 0.78, 0.78, 0.34, { shape: 'rect', y: 0.015, color: 0x120912 });
    // 宾椅 4 条独立椅腿脚套偏移 (±0.210, ±0.193)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const footCore = addContactShadow(bcx + sx * 0.210, backChairZ + sz * 0.193, 0.22, 0.22, 0.40, {
          shape: 'oval',
          y: 0.0165,
          color: 0x0f0810,
        });
        footCore.renderOrder = 3;
      }
    }
  }

  // 3) 百年红木银器酒柜（x=10.6, z=-4.34）与 2 座鲜花白瓷壁龛
  addContactShadow(10.6, BACK_Z + 0.76, 3.12, 1.16, 0.48, { shape: 'rect', y: 0.012 });
  addContactShadow(-11.6, BACK_Z + 0.52, 1.42, 1.1, 0.44, { shape: 'rect', y: 0.012 });
  addContactShadow(HALL_W * 0.5 - 0.56, -2.4, 1.1, 1.42, 0.44, { shape: 'rect', y: 0.012 });

  // 4) 8 根后墙科林斯壁柱底座接触阴影
  for (let i = 0; i < pilasterXs.length; i++) {
    addContactShadow(pilasterXs[i], BACK_Z + 0.36, 1.18, 1.04, 0.42, { shape: 'rect', y: 0.012 });
  }

  // 5) 4 扇雕花出口门扉门槛接地软影
  addContactShadow(-HALL_W * 0.5 + 0.42, 1.1, 0.72, 2.35, 0.36, { shape: 'rect', y: 0.012 });
  addContactShadow(-HALL_W * 0.5 + 0.42, -1.4, 0.72, 2.35, 0.36, { shape: 'rect', y: 0.012 });
  addContactShadow(0.0, BACK_Z + 0.35, 3.05, 0.85, 0.36, { shape: 'rect', y: 0.016 });
  addContactShadow(HALL_W * 0.5 - 0.42, 0.3, 0.72, 2.55, 0.36, { shape: 'rect', y: 0.012 });

  // 6) 前景拱廊双联石柱与端柱增强接触阴影
  const fgPierShadowXs = [-15.22, -6.72, 6.72, 15.22];
  for (let i = 0; i < fgPierShadowXs.length; i++) {
    addContactShadow(fgPierShadowXs[i], frontArchZ, 1.88, 1.28, 0.46, { shape: 'rect', y: 0.012 });
  }

  // 7) 绯红大地毯四边落地软影带与后墙踢脚线阴影带（让地毯与建筑墙脚厚重咬合地面）
  for (let i = 0; i < 4; i++) {
    const sx = -7.65 + i * 5.1;
    addContactShadow(sx, CARPET_Z - CARPET_D * 0.5 - 0.14, 5.4, 0.42, 0.3, { shape: 'rect', y: 0.01 });
    addContactShadow(sx, CARPET_Z + CARPET_D * 0.5 + 0.14, 5.4, 0.42, 0.3, { shape: 'rect', y: 0.01 });
    addContactShadow(sx * 1.45, BACK_Z + 0.32, 7.6, 0.38, 0.28, { shape: 'rect', y: 0.01 });
  }
  addContactShadow(-CARPET_W * 0.5 - 0.18, CARPET_Z, 0.48, CARPET_D + 0.3, 0.3, { shape: 'rect', y: 0.01 });
  addContactShadow(CARPET_W * 0.5 + 0.18, CARPET_Z, 0.48, CARPET_D + 0.3, 0.3, { shape: 'rect', y: 0.01 });

  // =========================================================================
  // 4. 实时帧循环（零 GC 室内暖气流丝绒垂幔与挂毯微摆）
  // =========================================================================
  const draftEnv = { windStrength: 0.2 };
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.22;
    const baseDraft = 0.14 + rawWind * 0.32;
    const n = swayingFabrics.length;
    if (n === 0) return;

    const stride = isSoftware && frameTick > 0 ? 2 : 1;
    const start = stride > 1 ? (frameTick & 1) : 0;
    for (let i = start; i < n; i += stride) {
      const item = swayingFabrics[i];
      draftEnv.windStrength = baseDraft * item.draftScale;
      item.handle.update(elapsed + item.phase, draftEnv);
    }
    frameTick++;
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    for (let i = 0; i < heraldicBanners.length; i++) {
      if (heraldicBanners[i] && typeof heraldicBanners[i].dispose === 'function') {
        heraldicBanners[i].dispose();
      }
    }
    heraldicBanners.length = 0;
    swayingFabrics.length = 0;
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
 * js/world3d/layers/dining/props.js
 * 场景 #5「公爵府 · 贵族宴会餐厅（dining）」英雄级贵族器物、次级微细节与原著感微交互层（R5 / R6 / R7 / R8）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心内容：
 * 1. R5 英雄级定制贵族宴会器物组（严密对齐长餐桌 y=0.882/0.892 与对称前/后边台空位，零穿模）：
 *    - 冰雕水晶酒桶与醒酒器水晶高脚杯阵列（多面冰块、斜插北境冰酿、天鹅颈醒酒器与 4 支水晶高脚杯）；
 *    - 三座胡桃木雕花传菜侍酒边台（两座前景边台对称外移至 x=±5.60 让出中央红毯礼仪通道，下层配哑光象牙褶叠桌布与蓝丝带结），
 *      配可交互掀盖式镜面银质覆菜钟罩（Cloche）与切片酱汁鹿肉排、烤无花果与迷迭香枝主菜热盘；
 *    - 餐后雪瓷皇家蓝银边茶具组（H.createTeaServiceSet）、晚宴菜单礼仪册与公爵酒窖年份录（H.createDetailedBookstack）、
 *      7 幅庄园丰饶静物/领地风物巴洛克描金油画（H.createOrnateFramePainting，严选古典油画素材）、
 *      4 座大厅四角雪瓷大理石鎏金宫廷立式高烛台（Palace Floor Torchieres，全局新增 PointLight 严控为 1，isSoftware 时为 0）；
 * 2. R6 次级微细节：长形青花雪瓷层瓣白玫瑰弧叶花艺盆、平折丝绸餐巾金环与鎏金菜单牌，每件摆件均配 H.createContactShadowDecal；
 * 3. R7 动态呼吸：宫廷立式高烛台与桌面银烛火柔颤、银罩热菜与红茶雾气轻升、水晶酒器微光流转、光尘流动（零每帧 GC）；
 * 4. R8 新增 2 处原著克制西幻贵族日常感 [E] 微交互（地标抬至 y=0.032 且闲置隐藏悬浮菱晶）。
 */

const CLOCHE_MENU_NOTES = [
  '掀开覆菜银罩，迷迭香与奶油白菌的香气立刻漫了出来。盘边压着今晚的家宴菜单：慢炖北境鹿肉、烤蜂蜜无花果，还有特意少糖的冰露白桃布丁。',
  '银罩内侧还留着厨房刚端上来时的细密水汽。管家大概记着我最近偏爱清淡些的汤品，把黑松露奶油浓汤换成了一盅清甜的百合鸡汤。',
  '菜单末行用细钢笔添了一句附注——“希尔维亚小姐今日课业辛苦，餐后红茶已换作安神的洋甘菊蜜茶。”光是看到这行字，就觉得晚饭会格外合胃口。',
];

const CELLAR_LEDGER_NOTES = [
  '翻开侍酒边台上的皮面年份录：最前几页工整记着南境赤霞珠与北境冰酿的窖藏编号，冰桶里正镇着一瓶十六年前秋收的霜葡萄白酿。',
  '夹在铜书签旁的那一页写着去年接待远客时的开瓶记录，父亲还在页角顺手勾了一行小字：“酸度偏高，下次家宴改配甜雪莉酒。”',
  '年份录最后几页反而记满了无酒精的果露与花茶配方——接骨木花汽水、白桃冰露、桂花蜂蜜酿，倒像是专程为了爱喝甜饮的姐妹们留的。',
];

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'dining_layer_props';

  const updaters = [];
  // 用于 dispose() 时 100% 无损恢复 dining.js 原始粗糙占位几何体与可见性
  const restorers = [];
  function hideTemporarily(mesh) {
    if (!mesh) return;
    const prevVisible = mesh.visible;
    mesh.visible = false;
    restorers.push(() => { mesh.visible = prevVisible; });
  }

  // 与 dining.js 长宴红木餐桌完全对齐的桌面基准常量（精准校准至 TABLE_CZ = -1.10 与 0.78m 标准宴会桌高）
  const BACK_Z = -5.1;
  const HALL_W = 31.2;
  const TABLE_CZ = -1.10;
  const TABLE_H = 0.78;
  const CLOTH_Y = TABLE_H + 0.018;  // 0.798m（丝缎桌布顶面）
  const RUNNER_Y = TABLE_H + 0.028; // 0.808m（中轴皇家蓝桌旗顶面，与 dining.js 严格同步）

  // =========================================================================
  // 共享精雕材质与程序化纹理（全部纳入 tracker 托管）
  // =========================================================================
  function makeBlueWhitePorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0.0, '#fafdff');
    bg.addColorStop(0.55, '#edf4fc');
    bg.addColorStop(1.0, '#dae8f7');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 128);

    g.fillStyle = '#1658eb';
    g.fillRect(0, 8, 256, 6);
    g.fillRect(0, 112, 256, 7);
    g.fillStyle = '#e5c16b';
    g.fillRect(0, 15, 256, 3);
    g.fillRect(0, 108, 256, 3);

    g.strokeStyle = '#1d4ed8';
    g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const cx = 22 + i * 42;
      const cy = 62;
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.72)' : 'rgba(96,165,250,0.56)';
        g.beginPath();
        g.ellipse(0, -11, 3.2, 7.5, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.beginPath();
      g.arc(cx, cy, 3.5, 0, Math.PI * 2);
      g.fillStyle = '#fafdff';
      g.fill();
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function makeMenuCardTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 256;
    const g = c.getContext('2d');

    g.fillStyle = '#faf3e2';
    g.fillRect(0, 0, 192, 256);
    g.strokeStyle = '#d4aa52';
    g.lineWidth = 6;
    g.strokeRect(8, 8, 176, 240);
    g.strokeStyle = '#1658eb';
    g.lineWidth = 1.6;
    g.strokeRect(16, 16, 160, 224);

    if (typeof H?.drawFantasyGlyphBlock === 'function') {
      H.drawFantasyGlyphBlock(g, 24, 28, 144, 200, {
        size: 11,
        lineHeight: 20,
        lines: 5,
        color: '#473628',
        titleColor: '#7f1d28',
        accentColor: '#d4aa52',
        seed: 628,
        withHeader: true,
        withDivider: true,
        withInitialCrest: false,
        withWaxSeal: true,
        sealColor: '#9f1d2c',
      });
    } else {
      g.fillStyle = '#d4aa52';
      g.fillRect(46, 72, 100, 2);
      g.fillStyle = '#473628';
      for (let r = 0; r < 5; r++) {
        const y = 96 + r * 22;
        const w = r % 2 === 0 ? 108 : 80;
        g.fillRect(96 - w * 0.5, y, w, 3);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  const darkWoodTex = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function'
    ? worldTex.glowDisc()
    : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x52291c,
      map: darkWoodTex || null,
      roughness: 0.4,
      metalness: 0.08,
    })),
    walnutDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x381911,
      roughness: 0.42,
      metalness: 0.09,
    })),
    snowMarble: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf6f9fe,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe8c776,
      roughness: 0.22,
      metalness: 0.9,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcf9e48,
      roughness: 0.3,
      metalness: 0.86,
    })),
    silverMirror: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf1f5fb,
      roughness: 0.1,
      metalness: 0.96,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
    })),
    crystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.12,
      roughness: 0.08,
      metalness: 0.12,
      transparent: true,
      opacity: 0.34,
      envMapIntensity: 1.4,
      depthWrite: false,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })),
    iceCube: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xdff4ff,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.18,
      roughness: 0.08,
      metalness: 0.06,
      transparent: true,
      opacity: 0.72,
      clearcoat: 1.0,
    })),
    frostWineBottle: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1d6fa3,
      emissive: new THREE.Color(0x0c4a6e),
      emissiveIntensity: 0.32,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 1.0,
    })),
    redWine: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x6f0f26,
      emissive: new THREE.Color(0x300510),
      emissiveIntensity: 0.32,
      roughness: 0.08,
      transparent: true,
      opacity: 0.9,
    })),
    wax: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf1e4ca,
      emissive: new THREE.Color(0x2b1806),
      emissiveIntensity: 0.04,
      roughness: 0.68,
    })),
    grapePurple: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x521d6b,
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
    })),
    grapeGreen: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x89b35b,
      roughness: 0.26,
      metalness: 0.02,
      clearcoat: 0.6,
      clearcoatRoughness: 0.24,
    })),
    peach: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf29f7c,
      roughness: 0.56,
      metalness: 0.0,
    })),
    pear: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd9c264,
      roughness: 0.36,
      metalness: 0.02,
    })),
    appleRed: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xa62034,
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    })),
    citrus: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe69538,
      roughness: 0.42,
      metalness: 0.0,
    })),
    fruitStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b311d,
      roughness: 0.82,
    })),
    bayLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b6c4a,
      roughness: 0.54,
      metalness: 0.04,
    })),
    cardBack: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf5ecd6,
      roughness: 0.74,
    })),
    porcelain: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeBlueWhitePorcelainTex(),
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })),
    royalSilk: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1847b2,
      roughness: 0.7,
      metalness: 0.06,
    })),
    crimsonVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7b1b27,
      roughness: 0.84,
      metalness: 0.04,
    })),
    menuCard: tracker.mat(new THREE.MeshStandardMaterial({
      map: makeMenuCardTex(),
      color: 0xffffff,
      roughness: 0.72,
    })),
    whiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffcf6,
      emissive: new THREE.Color(0xf8fafc),
      emissiveIntensity: 0.05,
      roughness: 0.56,
      side: THREE.DoubleSide,
    })),
    roseBlush: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfdece8,
      roughness: 0.54,
      side: THREE.DoubleSide,
    })),
    roseCenter: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf7e1bf,
      roughness: 0.52,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b8f7a,
      roughness: 0.58,
      metalness: 0.06,
      side: THREE.DoubleSide,
    })),
    matteLinen: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf3ede2,
      roughness: 0.91,
      metalness: 0.0,
    })),
    venisonCrust: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c2716,
      roughness: 0.28,
      metalness: 0.06,
    })),
    venisonCenter: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8f3326,
      roughness: 0.36,
      metalness: 0.04,
    })),
    figSkin: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b1d3b,
      roughness: 0.42,
      metalness: 0.05,
    })),
    figPulp: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd46a4e,
      roughness: 0.32,
      metalness: 0.04,
    })),
    shallotGlaze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc68a42,
      roughness: 0.30,
      metalness: 0.05,
    })),
    herbGarnish: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x356b40,
      roughness: 0.7,
      side: THREE.DoubleSide,
    })),
  };

  // =========================================================================
  // R5 定制招牌器物工厂 #1：五头鎏金雕花水晶枝形桌面大烛台（Lathe + Tube + 水晶垂饰）
  // =========================================================================
  const candBaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.112, 0.022),
    new THREE.Vector2(0.072, 0.052),
    new THREE.Vector2(0.036, 0.095),
    new THREE.Vector2(0.052, 0.145),
    new THREE.Vector2(0.028, 0.195),
    new THREE.Vector2(0.044, 0.27),
    new THREE.Vector2(0.024, 0.34),
    new THREE.Vector2(0.038, 0.405),
    new THREE.Vector2(0.022, 0.45),
  ], 18));
  const candCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.026, 0.006),
    new THREE.Vector2(0.052, 0.026),
    new THREE.Vector2(0.044, 0.038),
    new THREE.Vector2(0.024, 0.032),
  ], 14));
  const candWaxGeo = tracker.geo(new THREE.CylinderGeometry(0.017, 0.02, 0.21, 10));
  const candFlameGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.022, 0.028),
    new THREE.Vector2(0.018, 0.068),
    new THREE.Vector2(0.006, 0.105),
    new THREE.Vector2(0.001, 0.125),
  ], 8));
  const prismDropGeo = tracker.geo(new THREE.OctahedronGeometry(0.022, 0));

  const customCandleFlames = [];
  const crystalShimmerMeshes = [];

  function createFiveBranchCrystalCandelabra({ scale = 1.0, seed = 1, withShadow = true } = {}) {
    const cg = new THREE.Group();

    const stem = new THREE.Mesh(candBaseGeo, mats.gold);
    stem.castShadow = true;
    cg.add(stem);

    // 底座接触阴影（紧贴丝缎桌布/桌旗；立式高烛台柱顶调用时传 withShadow: false 消除悬空黑影）
    if (withShadow) {
      cg.add(H.createContactShadowDecal(tracker, {
        w: 0.32,
        d: 0.32,
        opacity: 0.34,
        y: 0.004,
      }));
    }

    // 中央水晶切面宝珠节
    const centerOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.046, 1)), mats.crystal);
    centerOrb.position.y = 0.27;
    cg.add(centerOrb);
    crystalShimmerMeshes.push({ mesh: centerOrb, baseY: 0.27, phase: seed * 1.1 });

    // 4 条 S 形巴洛克卷草鎏金烛臂 + 中央高顶第 5 烛杯（总半径 <= 0.205m，绝不碰撞相邻器物）
    const branchSpecs = [{ x: 0, y: 0.45, z: 0, isCenter: true }];
    for (let b = 0; b < 4; b++) {
      const ang = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
      const dx = Math.cos(ang);
      const dz = Math.sin(ang);
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dx * 0.026, 0.34, dz * 0.026),
        new THREE.Vector3(dx * 0.11, 0.295, dz * 0.11),
        new THREE.Vector3(dx * 0.195, 0.355, dz * 0.195),
        new THREE.Vector3(dx * 0.19, 0.415, dz * 0.19),
      ]);
      const armMesh = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.0095, 7, false)),
        mats.gold
      );
      cg.add(armMesh);

      // 烛臂下悬切面水晶泪滴垂饰
      const drop = new THREE.Mesh(prismDropGeo, mats.crystal);
      drop.scale.set(0.65, 1.65, 0.65);
      drop.position.set(dx * 0.14, 0.265, dz * 0.14);
      cg.add(drop);
      crystalShimmerMeshes.push({ mesh: drop, baseY: 0.265, phase: seed + b * 1.4 });

      branchSpecs.push({ x: dx * 0.19, y: 0.41, z: dz * 0.19, isCenter: false });
    }

    for (let i = 0; i < branchSpecs.length; i++) {
      const bs = branchSpecs[i];
      const hScale = bs.isCenter ? 1.06 : (0.86 + ((seed + i * 3) % 4) * 0.055);
      const waxH = 0.21 * hScale;
      const cup = new THREE.Mesh(candCupGeo, mats.gold);
      cup.position.set(bs.x, bs.y, bs.z);
      const wax = new THREE.Mesh(candWaxGeo, mats.wax);
      wax.scale.set(1.0, hScale, 1.0);
      wax.position.set(bs.x, bs.y + 0.02 + waxH * 0.5, bs.z);

      const flameMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: bs.isCenter ? 0xf6c96c : 0xe88a2e,
        emissive: new THREE.Color(bs.isCenter ? 0xf5b84c : 0xe67c22),
        emissiveIntensity: bs.isCenter ? 1.10 : 1.00,
        roughness: 0.92,
        metalness: 0.0,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      }));
      const flame = new THREE.Mesh(candFlameGeo, flameMat);
      const flameY = bs.y + 0.02 + waxH;
      flame.position.set(bs.x, flameY, bs.z);

      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xffa848,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(bs.x, flameY + 0.055, bs.z);
      halo.scale.set(0.20, 0.20, 1);

      cg.add(cup, wax, flame, halo);
      customCandleFlames.push({
        flame,
        flameMat,
        halo,
        haloMat,
        phase: seed * 2.3 + i * 1.37,
        freq: 8.8 + ((seed + i) % 5) * 0.9,
        isCenter: bs.isCenter,
      });
    }

    if (scale !== 1.0) cg.scale.setScalar(scale);
    return cg;
  }

  // =========================================================================
  // R5 定制招牌器物工厂 #2：冰雕水晶酒桶 + 醒酒器与水晶高脚杯阵列
  // =========================================================================
  const bucketGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.088, 0.032),
    new THREE.Vector2(0.122, 0.095),
    new THREE.Vector2(0.145, 0.225),
    new THREE.Vector2(0.156, 0.258),
    new THREE.Vector2(0.138, 0.264),
    new THREE.Vector2(0.125, 0.22),
    new THREE.Vector2(0.082, 0.055),
    new THREE.Vector2(0.002, 0.055),
  ], 22));
  const bottleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.046, 0.175),
    new THREE.Vector2(0.036, 0.225),
    new THREE.Vector2(0.016, 0.265),
    new THREE.Vector2(0.015, 0.345),
    new THREE.Vector2(0.019, 0.355),
    new THREE.Vector2(0.014, 0.362),
  ], 14));
  const carafeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.105, 0.055),
    new THREE.Vector2(0.092, 0.12),
    new THREE.Vector2(0.032, 0.18),
    new THREE.Vector2(0.024, 0.255),
    new THREE.Vector2(0.038, 0.285),
    new THREE.Vector2(0.032, 0.288),
  ], 18));
  const fluteGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.028, 0.008),
    new THREE.Vector2(0.0055, 0.018),
    new THREE.Vector2(0.005, 0.095),
    new THREE.Vector2(0.026, 0.125),
    new THREE.Vector2(0.034, 0.205),
    new THREE.Vector2(0.031, 0.208),
    new THREE.Vector2(0.022, 0.13),
    new THREE.Vector2(0.002, 0.115),
  ], 14));
  const iceShardGeo = tracker.geo(new THREE.DodecahedronGeometry(0.026, 0));

  function createCrystalWineChillerArray({ includeBucket = true, glasses = 4, scale = 1.0 } = {}) {
    const wg = new THREE.Group();

    // 银边托盘基底与接触阴影
    const trayW = includeBucket ? 0.68 : 0.42;
    const trayD = includeBucket ? 0.38 : 0.28;
    const tray = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(trayW * 0.5, trayW * 0.46, 0.016, 24)),
      mats.silverMirror
    );
    tray.scale.set(1.0, 1.0, trayD / trayW);
    tray.position.y = 0.008;
    const trayRim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(trayW * 0.495, 0.006, 6, 28)),
      mats.gold
    );
    trayRim.rotation.x = Math.PI * 0.5;
    trayRim.scale.set(1.0, trayD / trayW, 1.0);
    trayRim.position.y = 0.016;
    wg.add(tray, trayRim);
    wg.add(H.createContactShadowDecal(tracker, {
      w: trayW + 0.12,
      d: trayD + 0.1,
      opacity: 0.34,
      y: 0.003,
    }));

    const baseY = 0.016;
    if (includeBucket) {
      // 冰雕水晶酒桶（含两侧鎏金兽耳提环 + 堆叠碎冰晶块 + 斜插北境霜葡萄冰酿）
      const bGroup = new THREE.Group();
      bGroup.position.set(-0.15, baseY, -0.01);
      const bucket = new THREE.Mesh(bucketGeo, mats.crystal);
      const rimGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.148, 0.0065, 8, 24)), mats.gold);
      rimGold.rotation.x = Math.PI * 0.5;
      rimGold.position.y = 0.258;
      const baseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.094, 0.006, 8, 22)), mats.gold);
      baseGold.rotation.x = Math.PI * 0.5;
      baseGold.position.y = 0.012;
      bGroup.add(bucket, rimGold, baseGold);

      for (const side of [-1, 1]) {
        const earRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.006, 6, 14)), mats.gold);
        earRing.rotation.y = Math.PI * 0.5;
        earRing.position.set(side * 0.152, 0.185, 0);
        bGroup.add(earRing);
      }

      // 桶内闪烁冰晶块
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2;
        const r = k === 0 ? 0 : 0.048 + (k % 3) * 0.024;
        const cube = new THREE.Mesh(iceShardGeo, mats.iceCube);
        cube.position.set(Math.cos(a) * r, 0.215 + (k % 2) * 0.024, Math.sin(a) * r);
        cube.rotation.set(k * 0.7, k * 1.1, k * 0.4);
        bGroup.add(cube);
      }

      // 斜插其中的北境冰酿酒瓶 + 鎏金锡封
      const bottleG = new THREE.Group();
      bottleG.position.set(0.02, 0.06, 0);
      bottleG.rotation.z = -0.24;
      const bBody = new THREE.Mesh(bottleGeo, mats.frostWineBottle);
      const bFoil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.017, 0.018, 0.065, 10)), mats.gold);
      bFoil.position.y = 0.325;
      bottleG.add(bBody, bFoil);
      bGroup.add(bottleG);

      // 冰桶微冷晶芒精灵
      const chillGlowMat = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const chillGlow = new THREE.Sprite(chillGlowMat);
      chillGlow.position.set(0, 0.24, 0.04);
      chillGlow.scale.set(0.55, 0.46, 1);
      bGroup.add(chillGlow);
      crystalShimmerMeshes.push({ mesh: chillGlow, mat: chillGlowMat, baseY: 0.24, phase: 2.2, isGlow: true });

      wg.add(bGroup);
    }

    // 优雅水晶醒酒器（内盛深红葡萄酒 + 金晶塞）
    const decX = includeBucket ? 0.09 : -0.07;
    const decG = new THREE.Group();
    decG.position.set(decX, baseY, -0.02);
    const decShell = new THREE.Mesh(carafeGeo, mats.crystal);
    const decWine = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.078, 12, 8)), mats.redWine);
    decWine.scale.set(1.0, 0.62, 1.0);
    decWine.position.y = 0.056;
    const decStopper = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), mats.gold);
    decStopper.position.y = 0.305;
    decG.add(decShell, decWine, decStopper);
    wg.add(decG);

    // 水晶高脚杯列阵
    const glassOffsets = includeBucket
      ? [[0.23, 0.06], [0.23, -0.06], [0.14, 0.1], [0.02, 0.11]]
      : [[0.07, 0.05], [0.11, -0.05]];
    const gCount = Math.min(glasses, glassOffsets.length);
    for (let i = 0; i < gCount; i++) {
      const [gx, gz] = glassOffsets[i];
      const fg = new THREE.Group();
      fg.position.set(gx, baseY, gz);
      const flute = new THREE.Mesh(fluteGeo, mats.crystal);
      const wineIn = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.015, 0.052, 10)), mats.redWine);
      wineIn.position.y = 0.155;
      fg.add(flute, wineIn);
      wg.add(fg);
    }

    if (scale !== 1.0) wg.scale.setScalar(scale);
    return wg;
  }

  // =========================================================================
  // R5 定制招牌器物工厂 #3：胡桃木雕花传菜侍酒边台 + 可交互掀盖式银质覆菜钟罩（Cloche）
  // =========================================================================
  const legGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.045),
    new THREE.Vector2(0.028, 0.088),
    new THREE.Vector2(0.035, 0.24),
    new THREE.Vector2(0.048, 0.285),
    new THREE.Vector2(0.032, 0.335),
    new THREE.Vector2(0.04, 0.58),
    new THREE.Vector2(0.052, 0.66),
    new THREE.Vector2(0.044, 0.76),
  ], 12));
  const legRingGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.0068, 6, 14));
  legRingGeo.rotateX(Math.PI * 0.5);
  const rosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.03, 0.036, 0.02, 8));
  rosetteGeo.rotateX(Math.PI * 0.5);

  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.015) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 22,
    }));
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  function createCarvedCredenza({ width = 2.08, depth = 0.66, height = 0.84, style = 'salon' } = {}) {
    const cg = new THREE.Group();
    const hw = width * 0.5;
    const bevel = 0.014;
    const topThick = 0.046;
    const apronH = 0.125;

    function makeContour(wHalf, dVal) {
      const sh = new THREE.Shape();
      if (style === 'wall') {
        sh.moveTo(-wHalf, 0);
        sh.lineTo(wHalf, 0);
        sh.lineTo(wHalf, dVal * 0.72);
        sh.quadraticCurveTo(wHalf, dVal, wHalf * 0.78, dVal);
        sh.lineTo(-wHalf * 0.78, dVal);
        sh.quadraticCurveTo(-wHalf, dVal, -wHalf, dVal * 0.72);
        sh.closePath();
      } else {
        const r = dVal * 0.5;
        const straight = Math.max(0.08, wHalf - r);
        sh.moveTo(-straight, -r);
        sh.lineTo(straight, -r);
        sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
        sh.lineTo(-straight, r);
        sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
        sh.closePath();
      }
      return sh;
    }

    // 倒角胡桃木桌面边框 + 嵌入式雪瓷抛光大理石台面
    const topMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeContour(hw, depth), topThick, bevel),
      mats.walnut
    );
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;

    const marbleInlay = new THREE.Mesh(
      buildExtrudedPlanGeo(makeContour(hw - 0.055, depth - 0.055), 0.012, 0.004),
      mats.snowMarble
    );
    marbleInlay.position.y = height - 0.002;
    marbleInlay.receiveShadow = true;

    const apronMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeContour(hw - 0.06, depth - 0.06), apronH, 0.008),
      mats.walnutDark
    );
    apronMesh.position.y = height - topThick - bevel - 0.006;

    const shelfMesh = new THREE.Mesh(
      buildExtrudedPlanGeo(makeContour(hw - 0.14, depth - 0.14), 0.026, 0.006),
      mats.walnutDark
    );
    shelfMesh.position.y = 0.22;

    cg.add(topMesh, marbleInlay, apronMesh, shelfMesh);

    // 裙边鎏金玫瑰饰钉
    const apronY = height - topThick - bevel - apronH * 0.54;
    if (style === 'wall') {
      for (const ox of [-0.56, 0, 0.56]) {
        const ros = new THREE.Mesh(rosetteGeo, mats.gold);
        ros.position.set(ox, apronY, depth - 0.02);
        cg.add(ros);
      }
    } else {
      for (const sz of [-1, 1]) {
        for (const ox of [-0.52, 0, 0.52]) {
          const ros = new THREE.Mesh(rosetteGeo, mats.gold);
          ros.position.set(ox, apronY, sz * (depth * 0.5 - 0.018));
          cg.add(ros);
        }
      }
    }

    // 4 根车削胡桃木桌腿与上下黄铜套环
    const legTopY = height - topThick - bevel - 0.02;
    const legScaleY = legTopY / 0.76;
    const legPos = style === 'wall'
      ? [[-hw + 0.16, 0.12], [hw - 0.16, 0.12], [-hw + 0.18, depth - 0.14], [hw - 0.18, depth - 0.14]]
      : [[-hw + 0.34, -depth * 0.32], [hw - 0.34, -depth * 0.32], [-hw + 0.34, depth * 0.32], [hw - 0.34, depth * 0.32]];
    for (let i = 0; i < legPos.length; i++) {
      const [lx, lz] = legPos[i];
      const leg = new THREE.Mesh(legGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      leg.castShadow = true;
      const rBot = new THREE.Mesh(legRingGeo, mats.gold);
      rBot.position.set(lx, 0.055 * legScaleY, lz);
      const rTop = new THREE.Mesh(legRingGeo, mats.gold);
      rTop.position.set(lx, 0.65 * legScaleY, lz);
      cg.add(leg, rBot, rTop);
    }

    // 下层搁板 3 层柔和交错哑光暖象牙褶叠桌布 + 细皇家蓝丝带蝴蝶结（柔和软叠彻底告别硬白礼盒感！）+ 银托杯垫
    const shelfZ = style === 'wall' ? depth * 0.48 : 0;
    const linenFoldShape = new THREE.Shape();
    const lw = 0.195;
    const ld = 0.132;
    const lr = 0.046;
    linenFoldShape.moveTo(-lw + lr, -ld);
    linenFoldShape.lineTo(lw - lr, -ld);
    linenFoldShape.quadraticCurveTo(lw, -ld, lw, -ld + lr);
    linenFoldShape.lineTo(lw, ld - lr);
    linenFoldShape.quadraticCurveTo(lw, ld, lw - lr, ld);
    linenFoldShape.lineTo(-lw + lr, ld);
    linenFoldShape.quadraticCurveTo(-lw, ld, -lw, ld - lr);
    linenFoldShape.lineTo(-lw, -ld + lr);
    linenFoldShape.quadraticCurveTo(-lw, -ld, -lw + lr, -ld);
    linenFoldShape.closePath();
    const linenLayerGeo = tracker.geo(new THREE.ExtrudeGeometry(linenFoldShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.009,
      bevelSegments: 3,
      curveSegments: 12,
    }));
    linenLayerGeo.rotateX(Math.PI * 0.5);

    const linenGroup = new THREE.Group();
    linenGroup.position.set(-0.32, 0.226, shelfZ);
    const layerOffsets = [
      { dy: 0.009, dx: 0.0, dz: 0.0, ry: 0.06, sc: 1.02 },
      { dy: 0.036, dx: 0.008, dz: -0.006, ry: -0.08, sc: 0.98 },
      { dy: 0.062, dx: -0.006, dz: 0.005, ry: 0.05, sc: 0.94 },
    ];
    for (let li = 0; li < layerOffsets.length; li++) {
      const lo = layerOffsets[li];
      const fold = new THREE.Mesh(linenLayerGeo, mats.matteLinen);
      fold.position.set(lo.dx, lo.dy + 0.012, lo.dz);
      fold.rotation.y = lo.ry;
      fold.scale.set(lo.sc, 1.0, lo.sc);
      linenGroup.add(fold);
    }
    // 纤细皇家蓝丝绒束带与小巧双环蝴蝶结
    const ribbonTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.006, ld * 2 + 0.022)), mats.royalSilk);
    ribbonTop.position.set(0, 0.088, 0);
    const ribbonSideF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, 0.084, 0.006)), mats.royalSilk);
    ribbonSideF.position.set(0, 0.044, ld + 0.010);
    const ribbonSideB = ribbonSideF.clone();
    ribbonSideB.position.z = -(ld + 0.010);
    const bowKnot = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.014, 10, 8)), mats.royalSilk);
    bowKnot.scale.set(1.15, 0.68, 0.85);
    bowKnot.position.set(0, 0.095, 0);
    const bowLoopGeo = tracker.geo(new THREE.TorusGeometry(0.025, 0.0065, 6, 14));
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(bowLoopGeo, mats.royalSilk);
      loop.scale.set(1.22, 0.62, 0.78);
      loop.position.set(side * 0.028, 0.098, 0);
      loop.rotation.set(0.30, side * 0.24, -side * 0.22);
      linenGroup.add(loop);
    }
    linenGroup.add(ribbonTop, ribbonSideF, ribbonSideB, bowKnot);
    cg.add(linenGroup);

    // 搁板另一侧银质侍酒托盘（厚 0.012m，底面精准坐落搁板顶面 0.226m，0mm 悬空）
    if (width >= 1.85) {
      const lowerTray = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.17, 0.15, 0.012, 22)), mats.silverMirror);
      lowerTray.position.set(0.32, 0.232, shelfZ);
      const lowerTrayRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.168, 0.005, 6, 22)), mats.gold);
      lowerTrayRim.rotation.x = Math.PI * 0.5;
      lowerTrayRim.position.set(0.32, 0.238, shelfZ);
      cg.add(lowerTray, lowerTrayRim);
    }

    // 落地接触阴影
    const sh = H.createContactShadowDecal(tracker, {
      w: width + 0.34,
      d: depth + 0.34,
      opacity: 0.46,
      y: 0.012,
    });
    sh.position.z = shelfZ;
    cg.add(sh);

    // 大理石嵌板顶面精确位于 height + 0.002m
    return { group: cg, surfaceY: height + 0.002 };
  }

  // 可交互掀盖式银质覆菜钟罩（Cloche）+ 切片酱汁鹿肉排、烤蜂蜜无花果与迷迭香枝热盘
  function createHeroSilverCloche() {
    const cg = new THREE.Group();

    const platterGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.21, 0.0),
      new THREE.Vector2(0.255, 0.018),
      new THREE.Vector2(0.278, 0.028),
      new THREE.Vector2(0.268, 0.032),
      new THREE.Vector2(0.215, 0.014),
      new THREE.Vector2(0.002, 0.014),
    ], 28));
    const platter = new THREE.Mesh(platterGeo, mats.silverMirror);
    const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.272, 0.007, 8, 28)), mats.gold);
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = 0.03;
    cg.add(platter, goldRim);

    cg.add(H.createContactShadowDecal(tracker, {
      w: 0.62,
      d: 0.62,
      opacity: 0.36,
      y: 0.004,
    }));

    // 银罩内部精烹主菜：5 片斜叠焦香酱汁鹿肉排 + 3 颗对半烤蜂蜜无花果 + 焦糖珍珠葱 + 细枝迷迭香
    const dishGroup = new THREE.Group();
    dishGroup.position.y = 0.016;

    // 红酒酱汁镜面底盘
    const jusPool = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.145, 0.15, 0.005, 22)),
      mats.venisonCrust
    );
    jusPool.position.y = 0.004;
    dishGroup.add(jusPool);

    // 5 片斜叠炙烤鹿肉排（焦香外圈 + 嫩红芯肉）
    const sliceCrustGeo = tracker.geo(new THREE.CylinderGeometry(0.052, 0.054, 0.018, 16));
    const sliceCoreGeo = tracker.geo(new THREE.CylinderGeometry(0.041, 0.042, 0.019, 14));
    for (let s = 0; s < 5; s++) {
      const sliceG = new THREE.Group();
      const crust = new THREE.Mesh(sliceCrustGeo, mats.venisonCrust);
      crust.scale.set(1.22, 1.0, 0.84);
      const core = new THREE.Mesh(sliceCoreGeo, mats.venisonCenter);
      core.scale.set(1.18, 1.0, 0.80);
      sliceG.add(crust, core);
      // 严密坐落于银盘内底红酒酱汁上方（彻底消除旧版斜切角穿透银盘与大理石台面 10mm 问题）
      sliceG.position.set(-0.072 + s * 0.036, 0.044 + (s % 2) * 0.004, -0.012 + (s - 2) * 0.006);
      sliceG.rotation.set(0.24, 0.14 * (s - 2), -0.32);
      dishGroup.add(sliceG);
    }

    // 3 颗对半烤蜂蜜无花果（紫褐果皮 + 琥珀红果肉切面）
    const figBodyGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.024, 0.008),
      new THREE.Vector2(0.028, 0.024),
      new THREE.Vector2(0.016, 0.042),
      new THREE.Vector2(0.002, 0.048),
    ], 12));
    const figCutGeo = tracker.geo(new THREE.CircleGeometry(0.023, 12));
    const figCoords = [[-0.085, 0.088, 0.4], [0.095, 0.075, -0.5], [0.02, -0.105, 0.8]];
    for (let f = 0; f < figCoords.length; f++) {
      const [fx, fz, fry] = figCoords[f];
      const fg = new THREE.Group();
      fg.position.set(fx, 0.014, fz);
      fg.rotation.set(0.55, fry, 0.25);
      const body = new THREE.Mesh(figBodyGeo, mats.figSkin);
      const pulp = new THREE.Mesh(figCutGeo, mats.figPulp);
      pulp.rotation.x = -Math.PI * 0.5;
      pulp.position.y = 0.026;
      fg.add(body, pulp);
      dishGroup.add(fg);
    }

    // 4 颗烤金褐珍珠葱球
    const shallotGeo = tracker.geo(new THREE.SphereGeometry(0.018, 10, 8));
    [[-0.11, -0.055], [-0.045, -0.10], [0.115, -0.045], [0.045, 0.105]].forEach(([sx, sz]) => {
      const shM = new THREE.Mesh(shallotGeo, mats.shallotGlaze);
      shM.scale.set(1.15, 0.82, 0.95);
      shM.position.set(sx, 0.018, sz);
      dishGroup.add(shM);
    });

    // 3 支拱弯鲜翠迷迭香枝叶（纤细枝茎 + 对生细针叶，零多面体碎块）
    const needleGeo = tracker.geo(new THREE.BoxGeometry(0.004, 0.002, 0.024));
    for (let r = 0; r < 3; r++) {
      const sprig = new THREE.Group();
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.06, 0.01, 0),
        new THREE.Vector3(0.0, 0.032, 0.008),
        new THREE.Vector3(0.065, 0.022, -0.005),
      ]);
      sprig.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.0022, 5, false)), mats.herbGarnish));
      for (let n = 0; n < 7; n++) {
        const t = 0.12 + (n / 6) * 0.78;
        const pt = stemCurve.getPoint(t);
        for (const side of [-1, 1]) {
          const nd = new THREE.Mesh(needleGeo, mats.herbGarnish);
          nd.position.set(pt.x, pt.y + 0.002, pt.z + side * 0.009);
          nd.rotation.y = side * 0.65;
          sprig.add(nd);
        }
      }
      const ang = r * 2.1 + 0.35;
      sprig.position.set(Math.cos(ang) * 0.055, 0.028, Math.sin(ang) * 0.055);
      sprig.rotation.y = ang;
      dishGroup.add(sprig);
    }

    cg.add(dishGroup);

    // 掀盖式镜面银质圆顶钟罩（LatheGeometry + 顶部鎏金环柄）
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.03, 0);
    const domeGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.218, 0.0),
      new THREE.Vector2(0.222, 0.022),
      new THREE.Vector2(0.205, 0.088),
      new THREE.Vector2(0.165, 0.155),
      new THREE.Vector2(0.102, 0.205),
      new THREE.Vector2(0.038, 0.228),
      new THREE.Vector2(0.002, 0.232),
    ], 26));
    const dome = new THREE.Mesh(domeGeo, mats.silverMirror);
    const domeBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.219, 0.006, 8, 28)), mats.gold);
    domeBand.rotation.x = Math.PI * 0.5;
    domeBand.position.y = 0.018;
    const crownBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.032, 0.024, 12)), mats.gold);
    crownBase.position.y = 0.242;
    const handleRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.034, 0.0075, 8, 16)), mats.gold);
    handleRing.position.y = 0.278;
    lidPivot.add(dome, domeBand, crownBase, handleRing);
    cg.add(lidPivot);

    // 盘旁精致晚宴菜单卡片与鎏金夹座
    const cardHolder = new THREE.Group();
    cardHolder.position.set(0.32, 0.0, 0.1);
    cardHolder.rotation.y = -0.35;
    const holderFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, 0.016, 10)), mats.gold);
    holderFoot.position.y = 0.008;
    const cardMesh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.125, 0.168, 0.006)), mats.menuCard);
    cardMesh.position.y = 0.095;
    cardMesh.rotation.x = -0.18;
    cardHolder.add(holderFoot, cardMesh);
    cg.add(cardHolder);

    // 轻升热菜香气雾气精灵
    const steamWisps = [];
    for (let i = 0; i < 4; i++) {
      const sm = tracker.mat(new THREE.SpriteMaterial({
        map: glowDiscTex,
        color: 0xfff6e5,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }));
      const sp = new THREE.Sprite(sm);
      sp.position.set((i - 1.5) * 0.05, 0.14 + i * 0.07, 0);
      sp.scale.set(0.16, 0.22, 1);
      cg.add(sp);
      steamWisps.push({ sprite: sp, mat: sm, phase: i * 1.65 });
    }

    return { group: cg, lidPivot, steamWisps };
  }

  // =========================================================================
  // R6 次级微细节子组件：立体 3D 宫廷丰饶果盘 & 厚实实体 3D 层瓣白玫瑰果艺盆（严禁任何 alpha 纸片草叶！）
  // =========================================================================
  const roseOuterCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.022, 0.005),
    new THREE.Vector2(0.038, 0.020),
    new THREE.Vector2(0.043, 0.034),
    new THREE.Vector2(0.036, 0.038),
  ], 16));
  const roseMidCupGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.006),
    new THREE.Vector2(0.018, 0.012),
    new THREE.Vector2(0.027, 0.028),
    new THREE.Vector2(0.021, 0.038),
  ], 14));
  const roseInnerBudGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.012),
    new THREE.Vector2(0.013, 0.022),
    new THREE.Vector2(0.010, 0.036),
    new THREE.Vector2(0.002, 0.042),
  ], 12));

  // 厚实 3D 实体立体月桂/银叶几何体（带倒角实体厚度与优雅外弯弧度，零 alpha 裁切、零纸片锯齿！）
  const curvedLeafGeo = (() => {
    const ls = new THREE.Shape();
    ls.moveTo(0, 0);
    ls.quadraticCurveTo(0.026, 0.032, 0.020, 0.078);
    ls.quadraticCurveTo(0.009, 0.106, 0, 0.118);
    ls.quadraticCurveTo(-0.009, 0.106, -0.020, 0.078);
    ls.quadraticCurveTo(-0.026, 0.032, 0, 0);
    const geo = tracker.geo(new THREE.ExtrudeGeometry(ls, {
      depth: 0.0045,
      bevelEnabled: true,
      bevelThickness: 0.0022,
      bevelSize: 0.002,
      bevelSegments: 2,
      curveSegments: 8,
    }));
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const t = Math.max(0, Math.min(1, py / 0.118));
      pos.setZ(i, pz + Math.sin(t * Math.PI) * 0.018 - Math.abs(px) * 0.12 - t * t * 0.022);
    }
    geo.computeVertexNormals();
    return geo;
  })();

  // 立体 3D 宫廷水果共享几何体（饱满葡萄珠、圆润蜜桃、香槟雪梨、脆苹果、木质果梗）
  const grapeBerryGeo = tracker.geo(new THREE.SphereGeometry(0.0145, 10, 8));
  const peachFruitGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.028, 0.008),
    new THREE.Vector2(0.039, 0.026),
    new THREE.Vector2(0.038, 0.048),
    new THREE.Vector2(0.024, 0.066),
    new THREE.Vector2(0.009, 0.074),
    new THREE.Vector2(0.002, 0.076),
  ], 16));
  const pearFruitGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.031, 0.009),
    new THREE.Vector2(0.037, 0.030),
    new THREE.Vector2(0.030, 0.056),
    new THREE.Vector2(0.019, 0.076),
    new THREE.Vector2(0.014, 0.094),
    new THREE.Vector2(0.002, 0.100),
  ], 16));
  const appleFruitGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.004),
    new THREE.Vector2(0.028, 0.002),
    new THREE.Vector2(0.038, 0.024),
    new THREE.Vector2(0.036, 0.050),
    new THREE.Vector2(0.024, 0.064),
    new THREE.Vector2(0.002, 0.058),
  ], 16));
  const citrusGeo = tracker.geo(new THREE.SphereGeometry(0.027, 12, 10));
  const stemMiniGeo = tracker.geo(new THREE.CylinderGeometry(0.0022, 0.0032, 0.022, 6));

  function createGrapeCluster(matGrape, count = 15, scale = 1.0) {
    const gg = new THREE.Group();
    const layers = [
      { y: 0.0, r: 0.022, n: 6 },
      { y: -0.020, r: 0.018, n: 5 },
      { y: -0.038, r: 0.012, n: 3 },
      { y: -0.054, r: 0.0, n: 1 },
    ];
    let made = 0;
    for (let li = 0; li < layers.length && made < count; li++) {
      const ly = layers[li];
      for (let k = 0; k < ly.n && made < count; k++) {
        const a = (k / Math.max(1, ly.n)) * Math.PI * 2 + li * 0.55;
        const berry = new THREE.Mesh(grapeBerryGeo, matGrape);
        berry.position.set(Math.cos(a) * ly.r, ly.y, Math.sin(a) * ly.r);
        berry.scale.set(1.0, 1.12, 1.0);
        gg.add(berry);
        made++;
      }
    }
    const stem = new THREE.Mesh(stemMiniGeo, mats.fruitStem);
    stem.position.set(0, 0.018, 0);
    stem.rotation.z = 0.28;
    gg.add(stem);
    if (scale !== 1.0) gg.scale.setScalar(scale);
    return gg;
  }

  function createLayeredRoseRosette(scale = 1.0, blush = false) {
    const rg = new THREE.Group();
    const outer = new THREE.Mesh(roseOuterCupGeo, blush ? mats.roseBlush : mats.whiteRose);
    const mid = new THREE.Mesh(roseMidCupGeo, mats.whiteRose);
    mid.rotation.y = 0.55;
    const inner = new THREE.Mesh(roseInnerBudGeo, mats.roseCenter);
    rg.add(outer, mid, inner);
    if (scale !== 1.0) rg.scale.setScalar(scale);
    return rg;
  }

  // 青花雪瓷长形立体花果盆（100% 实体 3D 层瓣白玫瑰 + 厚实立体 3D 银叶 + 立体葡萄/蜜桃小果，彻底零 alpha 纸片！）
  function createElongatedFloralBasin({ width = 0.46, depth = 0.20, scale = 1.0, seed = 13 } = {}) {
    const fg = new THREE.Group();
    fg.name = 'dining_props_porcelain_floral_basin';

    const bowlGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.105, 0.0),
      new THREE.Vector2(0.092, 0.022),
      new THREE.Vector2(0.135, 0.075),
      new THREE.Vector2(0.156, 0.115),
      new THREE.Vector2(0.142, 0.122),
      new THREE.Vector2(0.105, 0.065),
    ], 22));
    const bowl = new THREE.Mesh(bowlGeo, mats.porcelain);
    bowl.scale.set(width / 0.31, 1.0, depth / 0.31);
    const lipGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.152, 0.0055, 8, 24)), mats.gold);
    lipGold.rotation.x = Math.PI * 0.5;
    lipGold.scale.set(width / 0.31, depth / 0.31, 1.0);
    lipGold.position.y = 0.118;
    // 盆内圆润立体苔绿花泥托垫（完全实体，杜绝透空与碎叶卡片）
    const mossMound = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.11, 14, 10)),
      mats.bayLeaf
    );
    mossMound.scale.set(width / 0.26, 0.32, depth / 0.26);
    mossMound.position.y = 0.105;
    fg.add(bowl, lipGold, mossMound);

    fg.add(H.createContactShadowDecal(tracker, {
      w: width + 0.08,
      d: depth + 0.08,
      opacity: 0.30,
      y: 0.003,
    }));

    const bloomCrown = new THREE.Group();
    bloomCrown.position.y = 0.120;
    // 7 朵饱满立体 3D 层瓣白玫瑰/香槟浅粉玫瑰
    const roseCount = 7;
    for (let i = 0; i < roseCount; i++) {
      const t = (i / (roseCount - 1)) - 0.5;
      const rx = t * width * 0.62;
      const rz = (i % 2 === 0 ? 1 : -1) * depth * 0.15;
      const ry = 0.025 + (1 - Math.abs(t * 2)) * 0.048;
      const sc = 0.90 + (1 - Math.abs(t * 2)) * 0.24;
      const rose = createLayeredRoseRosette(sc, i % 3 === 1);
      rose.position.set(rx, ry, rz);
      rose.rotation.set(rz * 1.1, i * 0.9 + seed, -t * 0.32);
      bloomCrown.add(rose);
    }
    // 两侧垂挂小串立体青玉白葡萄与点缀金柑，丰富贵族宴会质感
    const miniClusterL = createGrapeCluster(seed % 2 === 0 ? mats.grapeGreen : mats.grapePurple, 8, 0.72);
    miniClusterL.position.set(-width * 0.38, 0.02, depth * 0.22);
    miniClusterL.rotation.set(0.55, 0.3, 0.52);
    const miniClusterR = createGrapeCluster(seed % 2 === 0 ? mats.grapePurple : mats.grapeGreen, 8, 0.72);
    miniClusterR.position.set(width * 0.38, 0.02, -depth * 0.18);
    miniClusterR.rotation.set(-0.48, -0.4, -0.52);
    bloomCrown.add(miniClusterL, miniClusterR);

    // 10 片厚实 3D 实体弧弯银叶环绕托衬花冠（零锯齿、零 alpha 卡片）
    for (let s = 0; s < 10; s++) {
      const a = (s / 10) * Math.PI * 2 + 0.25;
      const lf = new THREE.Mesh(curvedLeafGeo, s % 2 === 0 ? mats.silverLeaf : mats.bayLeaf);
      lf.position.set(Math.cos(a) * width * 0.30, 0.012, Math.sin(a) * depth * 0.32);
      lf.rotation.set(0.92, -a + Math.PI * 0.5, 0);
      lf.scale.setScalar(0.86);
      bloomCrown.add(lf);
    }
    fg.add(bloomCrown);

    if (scale !== 1.0) fg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      bloomCrown.rotation.z = Math.sin(elapsed * 1.05 + seed) * 0.008;
    });
    return fg;
  }

  // 镀金雕花高脚 3D 宫廷丰饶果盘工厂（彻底替换沙拉碗锯齿碎叶，每座差异化配色组合与角度！）
  const compoteGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.092, 0.0),
    new THREE.Vector2(0.080, 0.018),
    new THREE.Vector2(0.032, 0.056),
    new THREE.Vector2(0.046, 0.086),
    new THREE.Vector2(0.146, 0.132),
    new THREE.Vector2(0.166, 0.158),
    new THREE.Vector2(0.152, 0.164),
    new THREE.Vector2(0.110, 0.112),
  ], 24));
  const compoteBeadGeo = tracker.geo(new THREE.SphereGeometry(0.0075, 8, 6));

  function createRoyalFruitCompote(variantIdx = 0) {
    const cg = new THREE.Group();
    cg.name = `dining_props_royal_fruit_compote_${variantIdx}`;
    const bowl = new THREE.Mesh(compoteGeo, mats.gold);
    cg.add(bowl);
    // 碗沿 14 颗雕花鎏金连珠
    for (let b = 0; b < 14; b++) {
      const a = (b / 14) * Math.PI * 2;
      const bead = new THREE.Mesh(compoteBeadGeo, mats.gold);
      bead.position.set(Math.cos(a) * 0.162, 0.159, Math.sin(a) * 0.162);
      cg.add(bead);
    }
    cg.add(H.createContactShadowDecal(tracker, { w: 0.28, d: 0.28, opacity: 0.30, y: 0.003 }));

    // 碗内底部厚实 3D 实体月桂叶盘衬（零 alpha 纸片！）
    const leafRing = new THREE.Group();
    leafRing.position.y = 0.146;
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2 + variantIdx * 0.4;
      const lf = new THREE.Mesh(curvedLeafGeo, s % 2 === 0 ? mats.bayLeaf : mats.silverLeaf);
      lf.position.set(Math.cos(a) * 0.105, 0.0, Math.sin(a) * 0.105);
      lf.rotation.set(1.08, -a + Math.PI * 0.5, 0);
      lf.scale.setScalar(0.88);
      leafRing.add(lf);
    }
    cg.add(leafRing);

    // 立体 3D 宫廷丰饶水果堆叠（3 座采用不同配色、组合与偏角破除克隆）
    const fruitPile = new THREE.Group();
    fruitPile.position.y = 0.132;
    fruitPile.rotation.y = variantIdx * 1.15;

    // 底层主果：圆润蜜桃 + 黄金雪梨 + 红宝石苹果 / 金柑
    const mainSpecs = variantIdx === 0
      ? [
          { geo: peachFruitGeo, mat: mats.peach, x: -0.056, y: 0.008, z: 0.036, rx: 0.18, rz: 0.22 },
          { geo: pearFruitGeo, mat: mats.pear, x: 0.050, y: 0.004, z: 0.025, rx: -0.12, rz: -0.24 },
          { geo: appleFruitGeo, mat: mats.appleRed, x: -0.006, y: 0.010, z: -0.055, rx: -0.14, rz: 0.08 },
          { geo: peachFruitGeo, mat: mats.peach, x: 0.010, y: 0.052, z: -0.006, rx: 0.08, rz: -0.10 },
        ]
      : variantIdx === 1
        ? [
            { geo: appleFruitGeo, mat: mats.appleRed, x: -0.052, y: 0.008, z: 0.028, rx: 0.16, rz: 0.18 },
            { geo: peachFruitGeo, mat: mats.peach, x: 0.052, y: 0.010, z: 0.032, rx: 0.12, rz: -0.16 },
            { geo: pearFruitGeo, mat: mats.pear, x: 0.004, y: 0.012, z: -0.048, rx: -0.20, rz: 0.14 },
            { geo: pearFruitGeo, mat: mats.pear, x: -0.008, y: 0.046, z: 0.005, rx: 0.15, rz: 0.22 },
          ]
        : [
            { geo: pearFruitGeo, mat: mats.pear, x: -0.050, y: 0.006, z: -0.022, rx: -0.15, rz: 0.22 },
            { geo: appleFruitGeo, mat: mats.appleRed, x: 0.052, y: 0.008, z: -0.025, rx: -0.10, rz: -0.18 },
            { geo: peachFruitGeo, mat: mats.peach, x: 0.0, y: 0.010, z: 0.052, rx: 0.22, rz: 0.05 },
            { geo: appleFruitGeo, mat: mats.appleRed, x: 0.008, y: 0.054, z: -0.005, rx: -0.08, rz: 0.10 },
          ];

    for (let m = 0; m < mainSpecs.length; m++) {
      const ms = mainSpecs[m];
      const fMesh = new THREE.Mesh(ms.geo, ms.mat);
      fMesh.position.set(ms.x, ms.y, ms.z);
      fMesh.rotation.set(ms.rx, m * 1.3, ms.rz);
      const st = new THREE.Mesh(stemMiniGeo, mats.fruitStem);
      st.position.set(0, ms.geo === pearFruitGeo ? 0.104 : 0.072, 0);
      st.rotation.z = 0.2;
      fMesh.add(st);
      fruitPile.add(fMesh);
    }

    // 2 颗饱满琥珀金柑点缀空隙
    for (let c = 0; c < 2; c++) {
      const cit = new THREE.Mesh(citrusGeo, mats.citrus);
      cit.scale.set(1.04, 0.90, 1.04);
      cit.position.set(c === 0 ? -0.068 : 0.066, 0.028, c === 0 ? -0.044 : 0.042);
      fruitPile.add(cit);
    }

    // 双色立体葡萄串优雅垂挂碗沿（紫水晶黑提 + 翡翠青玉白提）
    const primaryGrape = variantIdx === 1 ? mats.grapeGreen : mats.grapePurple;
    const secondaryGrape = variantIdx === 1 ? mats.grapePurple : mats.grapeGreen;
    const grapeMain = createGrapeCluster(primaryGrape, 15, 0.96);
    grapeMain.position.set(0.088, 0.052, 0.068);
    grapeMain.rotation.set(0.58, 0.52, -0.45);
    const grapeSub = createGrapeCluster(secondaryGrape, 11, 0.84);
    grapeSub.position.set(-0.084, 0.046, -0.054);
    grapeSub.rotation.set(-0.54, -0.42, 0.48);
    fruitPile.add(grapeMain, grapeSub);

    cg.add(fruitPile);
    return cg;
  }

  // =========================================================================
  // 0. 可逆升级 dining.js 既有几何体（水滴烛火几何体、壁龛双耳花瓶、镀金立体宫廷果盘）
  //    仅对视觉网格做可逆隐藏/替换几何体，dispose() 时 100% 复原，绝不触碰交互与出口！
  // =========================================================================
  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpPos = new THREE.Vector3();

    // 0a. 柔化 4 座银烛台(24枚)与 2 盏吊灯的硬圆锥火焰：
    //     可逆置换为平滑车削水滴火焰几何体（银烛台不重复挂第二层 Additive 光晕，严防过曝死白！）
    function makeCenteredTeardropGeo(radius, height) {
      const hh = height * 0.5;
      const g = tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.001, -hh),
        new THREE.Vector2(radius * 0.88, -hh + height * 0.22),
        new THREE.Vector2(radius * 0.96, -hh + height * 0.42),
        new THREE.Vector2(radius * 0.55, -hh + height * 0.72),
        new THREE.Vector2(radius * 0.16, -hh + height * 0.92),
        new THREE.Vector2(0.001, hh),
      ], 10));
      return g;
    }

    const softOuterFlameGeo = makeCenteredTeardropGeo(0.020, 0.115);
    const softInnerFlameGeo = makeCenteredTeardropGeo(0.011, 0.068);
    const softChandFlameGeo = makeCenteredTeardropGeo(0.028, 0.120);
    const softFlameHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffd078,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));

    const flameTargets = [];
    const alcoveTargets = [];
    const tableCenterpieceGroups = new Set();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const p = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpPos);

      // 银烛台 12 支内外火焰（z ≈ -1.44, 校准后 y ∈ [1.15, 2.2]）-> 仅升级平滑水滴曲面，不叠加二次 Additive 光晕
      if (gType === 'ConeGeometry' && Math.abs(tmpPos.z - TABLE_CZ) < 0.28 && tmpPos.y > 1.15 && tmpPos.y < 2.25) {
        if (Math.abs((p.height || 0) - 0.16) < 0.015) {
          flameTargets.push({ mesh: obj, geo: softOuterFlameGeo, addHalo: false });
          return;
        }
        if (Math.abs((p.height || 0) - 0.095) < 0.015) {
          flameTargets.push({ mesh: obj, geo: softInnerFlameGeo, addHalo: false });
          return;
        }
      }

      // 两盏吊灯 20 支硬圆锥烛火（y > 5.5）
      if (gType === 'ConeGeometry' && Math.abs((p.height || 0) - 0.14) < 0.015 && Math.abs((p.radius || 0) - 0.045) < 0.008 && tmpPos.y > 5.5) {
        flameTargets.push({ mesh: obj, geo: softChandFlameGeo, addHalo: true, haloSize: 0.18 });
        return;
      }

      // 2 座鲜花壁龛内的简陋圆柱花瓶、扁球叶团与 18 枚亮玫红/黄多面体花球
      const nearWestAlcove = Math.abs(tmpPos.x - (-11.6)) < 0.75 && Math.abs(tmpPos.z - (BACK_Z + 0.52)) < 0.75;
      const nearEastAlcove = Math.abs(tmpPos.x - (HALL_W * 0.5 - 0.54)) < 0.75 && Math.abs(tmpPos.z - (-2.4)) < 0.75;
      if ((nearWestAlcove || nearEastAlcove) && tmpPos.y > 1.2 && tmpPos.y < 2.65) {
        if (
          (gType === 'CylinderGeometry' && Math.abs((p.height || 0) - 0.68) < 0.03) ||
          (gType === 'TorusGeometry' && Math.abs((p.radius || 0) - 0.145) < 0.02) ||
          (gType === 'SphereGeometry' && Math.abs((p.radius || 0) - 0.24) < 0.02) ||
          (gType === 'DodecahedronGeometry' && Math.abs((p.radius || 0) - 0.085) < 0.01)
        ) {
          alcoveTargets.push(obj);
          return;
        }
      }

      // 长餐桌既有 3 组中心碗（x = -5.10, -0.22, +5.34, z = -1.36）
      if (
        gType === 'CylinderGeometry' &&
        Math.abs((p.height || 0) - 0.12) < 0.01 &&
        Math.abs((p.radiusTop || 0) - 0.16) < 0.01 &&
        Math.abs(tmpPos.y - (RUNNER_Y + 0.06)) < 0.08 &&
        obj.parent
      ) {
        tableCenterpieceGroups.add(obj.parent);
      }
    });

    // 执行火焰几何体可逆升级
    for (let i = 0; i < flameTargets.length; i++) {
      const ft = flameTargets[i];
      const prevGeo = ft.mesh.geometry;
      ft.mesh.geometry = ft.geo;
      let haloChild = null;
      if (ft.addHalo) {
        haloChild = new THREE.Sprite(softFlameHaloMat);
        haloChild.scale.set(ft.haloSize, ft.haloSize * 1.15, 1);
        haloChild.position.set(0, 0.01, 0);
        ft.mesh.add(haloChild);
      }
      restorers.push(() => {
        ft.mesh.geometry = prevGeo;
        if (haloChild && haloChild.parent) haloChild.parent.remove(haloChild);
      });
    }

    // 0b. 可逆替换两座鲜花壁龛：精工青花雪瓷高双耳花瓶 + 100% 立体 3D 层瓣白玫瑰与厚实实体银叶簇（零 alpha 纸片）
    if (alcoveTargets.length > 0) {
      for (let i = 0; i < alcoveTargets.length; i++) {
        hideTemporarily(alcoveTargets[i]);
      }

      const amphoraGeo = tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.145, 0.0),
        new THREE.Vector2(0.132, 0.042),
        new THREE.Vector2(0.088, 0.11),
        new THREE.Vector2(0.185, 0.28),
        new THREE.Vector2(0.205, 0.42),
        new THREE.Vector2(0.152, 0.56),
        new THREE.Vector2(0.096, 0.64),
        new THREE.Vector2(0.128, 0.71),
        new THREE.Vector2(0.114, 0.725),
        new THREE.Vector2(0.082, 0.63),
      ], 24));

      const alcoveSpots = [
        { x: -11.6, z: BACK_Z + 0.52, rotY: 0, seed: 401 },
        { x: HALL_W * 0.5 - 0.54, z: -2.4, rotY: -Math.PI * 0.5, seed: 419 },
      ];
      for (let i = 0; i < alcoveSpots.length; i++) {
        const as = alcoveSpots[i];
        const ag = new THREE.Group();
        ag.position.set(as.x, 1.23, as.z);
        ag.rotation.y = as.rotY;

        const amp = new THREE.Mesh(amphoraGeo, mats.porcelain);
        const lipR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.008, 8, 22)), mats.gold);
        lipR.rotation.x = Math.PI * 0.5;
        lipR.position.y = 0.718;
        const footR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.142, 0.008, 8, 22)), mats.gold);
        footR.rotation.x = Math.PI * 0.5;
        footR.position.y = 0.018;
        ag.add(amp, lipR, footR);

        for (const side of [-1, 1]) {
          const earCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.115, 0.64, 0),
            new THREE.Vector3(side * 0.245, 0.58, 0),
            new THREE.Vector3(side * 0.245, 0.44, 0),
            new THREE.Vector3(side * 0.188, 0.38, 0),
          ]);
          ag.add(new THREE.Mesh(
            tracker.geo(new THREE.TubeGeometry(earCurve, 14, 0.012, 8, false)),
            mats.gold
          ));
        }

        ag.add(H.createContactShadowDecal(tracker, { w: 0.44, d: 0.44, opacity: 0.36, y: 0.005 }));

        const crown = new THREE.Group();
        crown.position.y = 0.72;
        const baseMoss = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.17, 14, 10)), mats.bayLeaf);
        baseMoss.scale.set(1.15, 0.65, 1.15);
        baseMoss.position.y = 0.07;
        crown.add(baseMoss);

        const rcCoords = [
          [0, 0.24, 0, 1.50],
          [-0.14, 0.16, 0.11, 1.24],
          [0.14, 0.17, 0.10, 1.24],
          [-0.12, 0.14, -0.12, 1.16],
          [0.12, 0.15, -0.11, 1.16],
          [0, 0.10, 0.18, 1.12],
          [0.02, 0.18, -0.15, 1.10],
          [-0.18, 0.08, 0.0, 1.05],
          [0.18, 0.09, 0.0, 1.05],
        ];
        for (let k = 0; k < rcCoords.length; k++) {
          const [rx, ry, rz, rs] = rcCoords[k];
          const rose = createLayeredRoseRosette(rs, k % 2 === 1);
          rose.position.set(rx, ry, rz);
          rose.rotation.set(rz * 1.4, k * 0.9, -rx * 1.4);
          crown.add(rose);
        }
        for (let s = 0; s < 14; s++) {
          const a = (s / 14) * Math.PI * 2 + 0.2;
          const lf = new THREE.Mesh(curvedLeafGeo, s % 2 === 0 ? mats.silverLeaf : mats.bayLeaf);
          lf.position.set(Math.cos(a) * 0.18, 0.06 + (s % 2) * 0.05, Math.sin(a) * 0.18);
          lf.rotation.set(0.95, -a + Math.PI * 0.5, 0);
          lf.scale.setScalar(1.38);
          crown.add(lf);
        }
        ag.add(crown);
        group.add(ag);
        updaters.push((dt, elapsed) => {
          crown.rotation.z = Math.sin(elapsed * 1.05 + as.seed) * 0.010;
        });
      }
    }

    // 0c. 可逆替换长餐桌 3 组中心碗：3 座 100% 立体 3D 镀金雕花宫廷丰饶果盘（立体葡萄串/蜜桃/雪梨/苹果/实体月桂叶，零纸片草叶！）
    if (tableCenterpieceGroups.size > 0) {
      let cpIdx = 0;
      tableCenterpieceGroups.forEach((origGroup) => {
        hideTemporarily(origGroup);
        origGroup.getWorldPosition(tmpPos);
        const compote = createRoyalFruitCompote(cpIdx);
        compote.position.copy(tmpPos);
        group.add(compote);
        cpIdx++;
      });
    }
  }

  // =========================================================================
  // 1. 布置长宴餐桌新增英雄器物与微细节（全部精确对齐 CAD 防碰撞坐标，最小水平净距 >= 0.10m！）
  // =========================================================================
  // 1a. 餐桌东段精美水晶醒酒器与高脚杯双杯组（x = +5.08, z = TABLE_CZ + 0.52，距桌布前缘留足 8cm 安全边且避开烛台/果盘/摇铃 >= 0.14m）
  const tableCarafe = createCrystalWineChillerArray({ includeBucket: false, glasses: 2, scale: 0.76 });
  tableCarafe.name = 'dining_props_east_carafe';
  tableCarafe.position.set(5.08, CLOTH_Y, TABLE_CZ + 0.52);
  tableCarafe.rotation.y = -0.25;
  group.add(tableCarafe);

  // 1b. 餐桌前缘空位两座青花雪瓷长形立体花果盆（-4.08 与 +3.58 @ z = TABLE_CZ + 0.54，严格避开横向蓝金桌带，零纸片、零碰撞）
  const tableFloralWest = createElongatedFloralBasin({ width: 0.44, depth: 0.19, scale: 0.90, seed: 19 });
  tableFloralWest.position.set(-4.08, CLOTH_Y, TABLE_CZ + 0.54);
  const tableFloralEast = createElongatedFloralBasin({ width: 0.44, depth: 0.19, scale: 0.90, seed: 29 });
  tableFloralEast.position.set(3.58, CLOTH_Y, TABLE_CZ + 0.54);
  group.add(tableFloralWest, tableFloralEast);

  // 1c. 餐桌前缘 4 组立体双层斜折皇家蓝锦缎折巾 + 鎏金餐巾环 + 带顶脊折角的 A 字形立式菜单名牌（彻底取代方块餐巾与单纸片！）
  const flatNapkinShape = new THREE.Shape();
  flatNapkinShape.moveTo(-0.062, -0.044);
  flatNapkinShape.lineTo(0.062, -0.044);
  flatNapkinShape.quadraticCurveTo(0.070, -0.044, 0.070, -0.035);
  flatNapkinShape.lineTo(0.070, 0.035);
  flatNapkinShape.quadraticCurveTo(0.070, 0.044, 0.062, 0.044);
  flatNapkinShape.lineTo(-0.062, 0.044);
  flatNapkinShape.quadraticCurveTo(-0.070, 0.044, -0.070, 0.035);
  flatNapkinShape.lineTo(-0.070, -0.035);
  flatNapkinShape.quadraticCurveTo(-0.070, -0.044, -0.062, -0.044);
  flatNapkinShape.closePath();
  const flatNapkinGeo = tracker.geo(new THREE.ExtrudeGeometry(flatNapkinShape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 8,
  }));
  flatNapkinGeo.rotateX(Math.PI * 0.5);

  const foldPocketShape = new THREE.Shape();
  foldPocketShape.moveTo(-0.058, -0.036);
  foldPocketShape.lineTo(0.058, -0.036);
  foldPocketShape.lineTo(0.058, 0.008);
  foldPocketShape.lineTo(-0.058, 0.032);
  foldPocketShape.closePath();
  const foldPocketGeo = tracker.geo(new THREE.ExtrudeGeometry(foldPocketShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.0035,
    bevelSize: 0.0035,
    bevelSegments: 2,
  }));
  foldPocketGeo.rotateX(Math.PI * 0.5);

  const napRingGeo = tracker.geo(new THREE.TorusGeometry(0.030, 0.005, 8, 18));
  const tentFaceGeo = tracker.geo(new THREE.BoxGeometry(0.088, 0.108, 0.004));
  const tentRidgeGeo = tracker.geo(new THREE.CylinderGeometry(0.0032, 0.0032, 0.090, 8));
  tentRidgeGeo.rotateZ(Math.PI * 0.5);

  // 严格摆在烛台与果盘正前方的宽阔纯白桌布净空带（z = TABLE_CZ + 0.58），完全避开 3 条横向蓝金桌带与全部银罩/甜点架/烛台（净距 >= 0.18m！）
  const frontPlaceXs = [-1.00, -0.22, 1.68, 4.54];

  for (let i = 0; i < frontPlaceXs.length; i++) {
    const px = frontPlaceXs[i];
    const ng = new THREE.Group();
    ng.name = `dining_props_front_napkin_card_${i}`;
    ng.position.set(px, CLOTH_Y, TABLE_CZ + 0.58);

    // 立体双层斜折皇家蓝锦缎餐巾 + 鎏金镶边与雕花餐巾环
    const napBase = new THREE.Mesh(flatNapkinGeo, mats.royalSilk);
    napBase.position.set(-0.042, 0.013, 0.004);
    const napFlap = new THREE.Mesh(foldPocketGeo, mats.royalSilk);
    napFlap.position.set(-0.040, 0.024, 0.0);
    napFlap.rotation.z = -0.07;
    const napTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.114, 0.003, 0.0055)), mats.gold);
    napTrim.position.set(-0.040, 0.026, 0.018);
    napTrim.rotation.y = 0.20;
    const nRing = new THREE.Mesh(napRingGeo, mats.gold);
    nRing.rotation.y = Math.PI * 0.5;
    nRing.scale.set(1.24, 0.50, 1.0);
    nRing.position.set(-0.042, 0.016, 0.004);

    // 带顶脊折角的 A 字形立体人字名牌（前印刷面 + 后支撑面 + 顶脊圆折，补偿倾角底缘 +0.002m 做到 0mm 坐落零下陷）
    const tentCard = new THREE.Group();
    tentCard.position.set(0.088, 0.0, -0.006);
    tentCard.rotation.y = -0.26 + (i % 2) * 0.14;
    const tilt = 0.28;
    const halfSpan = Math.sin(tilt) * 0.054;
    const cardH = Math.cos(tilt) * 0.108;
    const cardLiftY = 0.002;
    const frontFace = new THREE.Mesh(tentFaceGeo, mats.menuCard);
    frontFace.position.set(0, cardH * 0.5 + cardLiftY, halfSpan);
    frontFace.rotation.x = -tilt;
    const backFace = new THREE.Mesh(tentFaceGeo, mats.cardBack);
    backFace.position.set(0, cardH * 0.5 + cardLiftY, -halfSpan);
    backFace.rotation.x = tilt;
    const topRidge = new THREE.Mesh(tentRidgeGeo, mats.gold);
    topRidge.position.set(0, cardH + cardLiftY + 0.001, 0);
    tentCard.add(frontFace, backFace, topRidge);

    ng.add(napBase, napFlap, napTrim, nRing, tentCard);
    ng.add(H.createContactShadowDecal(tracker, { w: 0.27, d: 0.16, opacity: 0.24, y: 0.003 }));
    group.add(ng);
  }

  // =========================================================================
  // 2. 布置三座胡桃木雕花传菜侍酒边台（严格位于 walkBounds 通道之外，零阻塞、零侵入椅前红毯视野！）
  // =========================================================================

  // 2A. 西前沿对称内收·传菜银罩与餐后茶叙英雄边台（x = -4.95, z = +3.02, w = 1.98, d = 0.66, h = 0.76；彻底避开前景左蓝窗帘并留 8m 中央红毯主道！）
  const servingCredenza = createCarvedCredenza({
    width: 1.98,
    depth: 0.66,
    height: 0.76,
    style: 'salon',
  });
  servingCredenza.group.name = 'dining_props_serving_credenza';
  servingCredenza.group.position.set(-4.95, 0, 3.02);

  const heroCloche = createHeroSilverCloche();
  heroCloche.group.name = 'dining_props_hero_cloche';
  heroCloche.group.scale.setScalar(0.78);
  heroCloche.group.position.set(-0.42, servingCredenza.surfaceY, 0.0);
  servingCredenza.group.add(heroCloche.group);

  const heroTeaSet = H.createTeaServiceSet(tracker, {
    scale: 1.0,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xdce6f5,
    accentBlue: 0x1658eb,
  });
  heroTeaSet.position.set(0.42, servingCredenza.surfaceY, 0.02);
  servingCredenza.group.add(heroTeaSet);

  // 掀开银罩交互时的柔和暖金光晕
  const clocheGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffe29a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const clocheGlow = new THREE.Sprite(clocheGlowMat);
  clocheGlow.position.set(-0.42, servingCredenza.surfaceY + 0.28, 0.0);
  clocheGlow.scale.set(0.90, 0.76, 1);
  servingCredenza.group.add(clocheGlow);

  group.add(servingCredenza.group);
  updaters.push((dt, elapsed) => {
    heroTeaSet.update(elapsed);
  });

  // 2B. 东前沿对称内收·冰雕水晶酒桶与酒窖年份录侍酒边台（x = +4.95, z = +3.02, w = 1.98, d = 0.66, h = 0.76，与西侧完全镜像对称！）
  const sommelierCredenza = createCarvedCredenza({
    width: 1.98,
    depth: 0.66,
    height: 0.76,
    style: 'salon',
  });
  sommelierCredenza.group.name = 'dining_props_sommelier_credenza';
  sommelierCredenza.group.position.set(4.95, 0, 3.02);

  const heroWineChiller = createCrystalWineChillerArray({
    includeBucket: true,
    glasses: 4,
    scale: 0.88,
  });
  heroWineChiller.name = 'dining_props_hero_wine_chiller';
  heroWineChiller.position.set(-0.38, sommelierCredenza.surfaceY, 0.0);
  sommelierCredenza.group.add(heroWineChiller);

  const cellarLedgerBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.64,
    seed: 11,
    withShadow: true,
  });
  cellarLedgerBooks.name = 'dining_props_cellar_ledger';
  cellarLedgerBooks.position.set(0.28, sommelierCredenza.surfaceY + 0.003, -0.01);
  sommelierCredenza.group.add(cellarLedgerBooks);

  // 查阅年份录交互时的暖金书页光晕
  const ledgerGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: glowDiscTex,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const ledgerGlow = new THREE.Sprite(ledgerGlowMat);
  ledgerGlow.position.set(0.36, sommelierCredenza.surfaceY + 0.30, 0.02);
  ledgerGlow.scale.set(0.92, 0.78, 1);
  sommelierCredenza.group.add(ledgerGlow);

  group.add(sommelierCredenza.group);
  updaters.push((dt, elapsed) => {
    cellarLedgerBooks.update(elapsed);
  });

  // 2C. 后墙纹章挂毯下方·极简雅致大理石靠墙玄关台（前移至 BACK_Z + 0.42 = -4.68 彻底净避护墙板腰线 -4.76，零穿墙！）
  const backCredenza = createCarvedCredenza({
    width: 1.72,
    depth: 0.46,
    height: 0.78,
    style: 'wall',
  });
  backCredenza.group.position.set(3.5, 0, BACK_Z + 0.42);

  const backFloralBasin = createElongatedFloralBasin({ width: 0.54, depth: 0.21, scale: 0.90, seed: 37 });
  backFloralBasin.position.set(0.0, backCredenza.surfaceY, 0.23);
  backCredenza.group.add(backFloralBasin);

  const slimStickGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.050, 0.0),
    new THREE.Vector2(0.038, 0.016),
    new THREE.Vector2(0.014, 0.050),
    new THREE.Vector2(0.020, 0.130),
    new THREE.Vector2(0.012, 0.205),
    new THREE.Vector2(0.032, 0.232),
    new THREE.Vector2(0.020, 0.242),
  ], 14));
  for (const side of [-1, 1]) {
    const stick = new THREE.Mesh(slimStickGeo, mats.gold);
    stick.position.set(side * 0.52, backCredenza.surfaceY, 0.23);
    const taper = new THREE.Mesh(candWaxGeo, mats.wax);
    taper.scale.set(0.80, 0.72, 0.80);
    taper.position.set(side * 0.52, backCredenza.surfaceY + 0.312, 0.23);
    backCredenza.group.add(stick, taper);
  }
  group.add(backCredenza.group);

  // =========================================================================
  // 3. 7 幅巴洛克描金油画（H.createOrnateFramePainting，7 幅全去重严选古典油画/先祖肖像/星图海景，零重复、零壁柱擦边！）
  // =========================================================================
  const paintingSpecs = [
    // 后墙百年酒柜正上方空墙（x=10.6, cabTop=4.61）-> painting_gallery_alpine（北境雪峰横幅）
    { x: 10.6, y: 6.26, z: BACK_Z + 0.16, rotY: 0, w: 2.12, h: 1.38, subject: 'alpine', seed: 1 },
    // 后墙西鲜花壁龛正上方空墙（x=-11.6, alcoveTop=4.62）-> painting_gallery_stilllife（偶数 seed，丰饶静物油画）
    { x: -11.6, y: 6.24, z: BACK_Z + 0.16, rotY: 0, w: 1.84, h: 1.32, subject: 'stilllife', seed: 6 },
    // 后墙最西翼与最东翼窄跨（壁柱 ±13.6 外侧）-> 收宽至 1.12m，净避壁柱外缘 >= 0.09m 雅致留白
    { x: -14.66, y: 4.32, z: BACK_Z + 0.16, rotY: 0, w: 1.12, h: 1.48, subject: 'portrait', seed: 1 },
    { x: 14.66, y: 4.32, z: BACK_Z + 0.16, rotY: 0, w: 1.12, h: 1.48, subject: 'portrait', seed: 2 },
    // 西墙南北两侧空墙段 -> painting_gallery_starchart（皇家蓝金古典星图） / painting_gallery_seascape（北境海景）
    { x: -HALL_W * 0.5 + 0.16, y: 3.45, z: 3.22, rotY: Math.PI * 0.5, w: 1.46, h: 1.66, subject: 'starchart', seed: 5 },
    { x: -HALL_W * 0.5 + 0.16, y: 3.45, z: -3.48, rotY: Math.PI * 0.5, w: 1.46, h: 1.66, subject: 'seascape', seed: 4 },
    // 东墙南侧空墙段 -> portrait_duke_3（维斯特利亚先祖竖幅油画肖像，全 7 幅无一重复且零年龄穿帮）
    { x: HALL_W * 0.5 - 0.16, y: 3.45, z: 2.86, rotY: -Math.PI * 0.5, w: 1.52, h: 1.68, subject: 'portrait', seed: 3 },
  ];

  const paintings = [];
  for (let i = 0; i < paintingSpecs.length; i++) {
    const ps = paintingSpecs[i];
    const p = H.createOrnateFramePainting(tracker, {
      width: ps.w,
      height: ps.h,
      frameWidth: 0.11,
      subject: ps.subject,
      seed: ps.seed,
      frameColor: 0xe3be67,
      withLightBar: true,
      withPointLight: false,
    });
    if (p.lampMat) {
      p.lampMat.emissiveIntensity = Math.min(1.12, p.lampMat.emissiveIntensity);
    }
    p.position.set(ps.x, ps.y, ps.z);
    if (ps.rotY) p.rotation.y = ps.rotY;
    group.add(p);
    paintings.push(p);
  }

  // =========================================================================
  // 4. 4 座宫廷雪瓷大理石鎏金立式高烛台（Palace Floor Torchieres）
  //    彻底取代户外黑铁铸铁路灯，契合皇家宴会殿堂材质美学；全局仅 1 处 !isSoftware PointLight！
  // =========================================================================
  const torchPlinthGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.245, 0.07),
    new THREE.Vector2(0.205, 0.12),
    new THREE.Vector2(0.185, 0.24),
    new THREE.Vector2(0.215, 0.29),
    new THREE.Vector2(0.155, 0.34),
  ], 8));
  const torchColumnGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.128, 0.34),
    new THREE.Vector2(0.105, 0.44),
    new THREE.Vector2(0.088, 0.62),
    new THREE.Vector2(0.115, 0.78),
    new THREE.Vector2(0.072, 0.96),
    new THREE.Vector2(0.068, 1.48),
    new THREE.Vector2(0.095, 1.62),
    new THREE.Vector2(0.138, 1.76),
    new THREE.Vector2(0.155, 1.84),
    new THREE.Vector2(0.115, 1.88),
  ], 18));
  const torchRingGeo = tracker.geo(new THREE.TorusGeometry(0.112, 0.014, 8, 20));
  torchRingGeo.rotateX(Math.PI * 0.5);

  function createPalaceFloorTorchiere({ withLight = false, seed = 1 } = {}) {
    const tg = new THREE.Group();

    const plinth = new THREE.Mesh(torchPlinthGeo, mats.snowMarble);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const baseBrass = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.228, 0.014, 8, 24)), mats.gold);
    baseBrass.rotation.x = Math.PI * 0.5;
    baseBrass.position.y = 0.075;
    const column = new THREE.Mesh(torchColumnGeo, mats.snowMarble);
    column.castShadow = true;
    const midRing = new THREE.Mesh(torchRingGeo, mats.gold);
    midRing.position.y = 0.78;
    const neckRing = new THREE.Mesh(torchRingGeo, mats.gold);
    neckRing.scale.setScalar(0.86);
    neckRing.position.y = 1.62;
    const capRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.152, 0.014, 8, 22)), mats.gold);
    capRing.rotation.x = Math.PI * 0.5;
    capRing.position.y = 1.84;

    const crownCandelabra = createFiveBranchCrystalCandelabra({ scale: 0.94, seed, withShadow: false });
    crownCandelabra.position.y = 1.87;
    tg.add(plinth, baseBrass, column, midRing, neckRing, capRing, crownCandelabra);

    if (withLight) {
      const pLight = new THREE.PointLight(0xffcf80, 1.35, 9.5, 1.6);
      pLight.position.set(0, 2.38, 0);
      tg.add(pLight);
    }

    tg.add(H.createContactShadowDecal(tracker, {
      w: 0.78,
      d: 0.78,
      opacity: 0.44,
      y: 0.012,
    }));

    return tg;
  }

  const torchiereSpecs = [
    { x: -8.4, z: 2.98, withLight: false, seed: 31 },
    { x: 8.4, z: 2.98, withLight: !isSoftware, seed: 37 },
    { x: -10.2, z: -3.72, withLight: false, seed: 41 },
    { x: 12.65, z: -3.72, withLight: false, seed: 43 },
  ];
  for (let i = 0; i < torchiereSpecs.length; i++) {
    const ts = torchiereSpecs[i];
    const torchiere = createPalaceFloorTorchiere({ withLight: ts.withLight, seed: ts.seed });
    torchiere.position.set(ts.x, 0, ts.z);
    group.add(torchiere);
  }

  // =========================================================================
  // 5. R6 / R7 宴会厅中央暖金浮光尘（H.createSunbeamDustMotes，已清除地板白色干花瓣碎点）
  // =========================================================================
  const dustMoteZones = [
    { x: -1.8, y: 2.15, z: -0.65, w: 4.8, h: 3.4, d: 3.0, count: isSoftware ? 24 : 34, seed: 211 },
    { x: 3.4, y: 2.15, z: -0.55, w: 4.8, h: 3.4, d: 3.0, count: isSoftware ? 24 : 34, seed: 317 },
  ];
  const dustMotes = [];
  for (let i = 0; i < dustMoteZones.length; i++) {
    const dz = dustMoteZones[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: dz.count,
      width: dz.w,
      height: dz.h,
      depth: dz.d,
      colors: [0xfff4c8, 0xffe299, 0xbae6fd, 0xfef3c7],
      size: 13,
      opacity: 0.34,
      speed: 0.22,
      seed: dz.seed,
    });
    dm.position.set(dz.x, dz.y, dz.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // =========================================================================
  // 6. R8 新增 2 处原著克制西幻贵族日常感 [E] 微交互（与对称外移后的两座前景边台完全对齐！）
  // =========================================================================
  const interState = {
    clocheOpen: false,
    clocheAnim: 0,
    clocheIdx: 0,
    clochePulse: 0,
    ledgerIdx: 0,
    ledgerPulse: 0,
  };

  const interactDefs = [
    {
      id: 'banquet_cloche_menu',
      label: '掀开银质钟罩查看今晚菜单',
      prompt: '按 [E] 掀开银质钟罩查看今晚菜单',
      x: -4.95,
      z: 2.22,
      radius: 1.5,
      markerColor: 0xe8c776,
      onInteract(api) {
        interState.clocheOpen = !interState.clocheOpen;
        interState.clochePulse = 1.0;
        const msg = CLOCHE_MENU_NOTES[interState.clocheIdx % CLOCHE_MENU_NOTES.length];
        interState.clocheIdx++;
        if (api && typeof api.playSfx === 'function') api.playSfx('chime');
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0xffe29a, intensity: 4.0, x: -5.29, y: 1.25, z: 2.96 });
        }
        if (api && typeof api.notify === 'function') api.notify(msg, 4800);
      },
    },
    {
      id: 'sommelier_cellar_ledger',
      label: '查阅侍酒边台上的公爵酒窖年份录',
      prompt: '按 [E] 查阅侍酒边台上的公爵酒窖年份录',
      x: 4.95,
      z: 2.22,
      radius: 1.5,
      markerColor: 0x93c5fd,
      onInteract(api) {
        interState.ledgerPulse = 1.0;
        const msg = CELLAR_LEDGER_NOTES[interState.ledgerIdx % CELLAR_LEDGER_NOTES.length];
        interState.ledgerIdx++;
        if (api && typeof api.playSfx === 'function') {
          api.playSfx('paper');
          api.playSfx('crystal');
        }
        if (api && typeof api.triggerAtmospherePulse === 'function') {
          api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.2, x: 4.95, y: 1.25, z: 2.96 });
        }
        if (api && typeof api.notify === 'function') api.notify(msg, 4800);
      },
    },
  ];

  const subtleGoldCol = new THREE.Color(0xdcb868);
  const subtleAccentCol = new THREE.Color(0xfbf0cc);
  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: 0xdcb868,
      radius: 0.56,
      isPortal: false,
    });
    // 默认出生态完全隐退（仅主角极近距 < 1.30m 时柔和显影香槟金微光），悬浮菱晶永久隐藏
    mk.group.position.set(d.x, 0.013, d.z);
    const ringMesh = mk.ring || mk.group.children[0] || null;
    if (ringMesh) {
      ringMesh.position.y = 0.003;
      ringMesh.visible = false;
      if (ringMesh.material && ringMesh.material.uniforms) {
        if (ringMesh.material.uniforms.uColor) ringMesh.material.uniforms.uColor.value.copy(subtleGoldCol);
        if (ringMesh.material.uniforms.uAccent) ringMesh.material.uniforms.uAccent.value.copy(subtleAccentCol);
        if (ringMesh.material.uniforms.uOpacity) ringMesh.material.uniforms.uOpacity.value = 0.0;
      }
    }
    const gemMesh = mk.gem || mk.group.children[1] || null;
    if (gemMesh) gemMesh.visible = false;
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: d.z, ring: ringMesh, gem: gemMesh });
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
  // 7. 实时帧循环（R7 动态呼吸，全程零每帧 GC 对象分配）
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.45,
    duskFactor: 0.5,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.14,
  };

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;

    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.44);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength || 0.14;

    // 7a. 宫廷立式高烛台 20 支独立烛焰柔和摇曳（emissiveIntensity 严格 <= 1.22，低晕防过曝）
    const nightWarm = 0.88 + indoorEnv.duskFactor * 0.14 + indoorEnv.nightFactor * 0.20;
    for (let i = 0; i < customCandleFlames.length; i++) {
      const cf = customCandleFlames[i];
      const fRate = cf.freq || 10.2;
      const flk = 0.91 + 0.10 * Math.sin(elapsed * fRate + cf.phase) + 0.04 * Math.cos(elapsed * (fRate * 1.55) + cf.phase);
      const sx = 0.94 + 0.07 * Math.cos(elapsed * 7.6 + cf.phase);
      cf.flame.scale.set(sx, flk * (cf.isCenter ? 1.04 : 0.94), sx);
      if (cf.flameMat) {
        cf.flameMat.emissiveIntensity = Math.min(1.22, (cf.isCenter ? 1.08 : 0.98) * (0.94 + 0.06 * flk));
      }
      cf.haloMat.opacity = Math.min(0.15, 0.11 * nightWarm * flk);
      const hSc = (cf.isCenter ? 0.22 : 0.18) * (0.94 + 0.07 * flk);
      cf.halo.scale.set(hSc, hSc, 1);
    }

    // 7b. 水晶酒桶冰芒与烛台水晶垂饰轻盈微光
    for (let i = 0; i < crystalShimmerMeshes.length; i++) {
      const cs = crystalShimmerMeshes[i];
      if (cs.isGlow) {
        const pulse = 0.78 + 0.22 * Math.sin(elapsed * 2.4 + cs.phase) + interState.ledgerPulse * 0.65;
        cs.mat.opacity = Math.min(0.32, 0.16 * pulse);
      } else {
        cs.mesh.rotation.y = elapsed * 0.35 + cs.phase;
      }
    }
    mats.crystal.emissiveIntensity = 0.11 + 0.05 * Math.sin(elapsed * 2.8) + interState.ledgerPulse * 0.24;

    // 7c. 掀盖式银质覆菜钟罩平滑 3D 开合动画 + 热菜香气雾气轻升
    const targetOpen = interState.clocheOpen ? 1.0 : 0.0;
    interState.clocheAnim += (targetOpen - interState.clocheAnim) * Math.min(1, safeDt * 5.2);
    const oa = interState.clocheAnim;
    heroCloche.lidPivot.position.set(-oa * 0.16, 0.03 + oa * 0.21, -oa * 0.06);
    heroCloche.lidPivot.rotation.z = oa * 0.46;

    for (let i = 0; i < heroCloche.steamWisps.length; i++) {
      const sw = heroCloche.steamWisps[i];
      const cyc = (elapsed * (0.28 + oa * 0.14) + sw.phase) % 1.0;
      sw.sprite.position.y = 0.1 + cyc * (0.28 + oa * 0.22);
      sw.sprite.position.x = (i - 1.5) * 0.035 + Math.sin(elapsed * 1.6 + sw.phase) * 0.03;
      const wSc = 0.11 + cyc * (0.14 + oa * 0.08);
      sw.sprite.scale.set(wSc, wSc * 1.35, 1);
      sw.mat.opacity = Math.sin(cyc * Math.PI) * (0.12 + oa * 0.24 + interState.clochePulse * 0.18);
    }

    // 7d. 巴洛克油画灯条（严控自发光 <= 1.15 防过曝）、浮光尘、花艺茶具与极近距(<1.30m)香槟金地标更新
    for (let i = 0; i < paintings.length; i++) {
      paintings[i].update(elapsed + i * 0.5, indoorEnv);
      if (paintings[i].lampMat) {
        paintings[i].lampMat.emissiveIntensity = Math.min(1.12, paintings[i].lampMat.emissiveIntensity);
      }
    }
    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }
    const px = typeof e.playerX === 'number' ? e.playerX : 0.0;
    const pz = typeof e.playerZ === 'number' ? e.playerZ : 2.02;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      if (im.gem) im.gem.visible = false;
      const dist = Math.hypot(px - im.x, pz - im.z);
      if (dist < 1.30) {
        im.mk.update(elapsed + i * 0.9);
        const prox = THREE.MathUtils.clamp((1.30 - dist) / 0.55, 0, 1);
        const smooth = prox * prox * (3 - 2 * prox);
        if (im.ring) {
          im.ring.visible = smooth > 0.01;
          if (im.ring.material && im.ring.material.uniforms && im.ring.material.uniforms.uOpacity) {
            im.ring.material.uniforms.uOpacity.value = smooth * (0.18 + 0.02 * Math.sin(elapsed * 2.4));
          }
        }
      } else if (im.ring) {
        im.ring.visible = false;
        if (im.ring.material && im.ring.material.uniforms && im.ring.material.uniforms.uOpacity) {
          im.ring.material.uniforms.uOpacity.value = 0.0;
        }
      }
    }

    // 7e. 两处微交互光脉动平滑衰减
    if (interState.clochePulse > 0.001) {
      interState.clochePulse = Math.max(0, interState.clochePulse - safeDt * 0.72);
      const p = Math.sin(interState.clochePulse * Math.PI);
      clocheGlowMat.opacity = p * 0.46;
      const sc = 1.1 + (1.0 - interState.clochePulse) * 0.45;
      clocheGlow.scale.set(sc, sc * 0.85, 1);
    } else if (clocheGlowMat.opacity > 0) {
      clocheGlowMat.opacity = 0;
    }

    if (interState.ledgerPulse > 0.001) {
      interState.ledgerPulse = Math.max(0, interState.ledgerPulse - safeDt * 0.72);
      const p = Math.sin(interState.ledgerPulse * Math.PI);
      ledgerGlowMat.opacity = p * 0.48;
      const sc = 1.1 + (1.0 - interState.ledgerPulse) * 0.42;
      ledgerGlow.scale.set(sc, sc * 0.85, 1);
    } else if (ledgerGlowMat.opacity > 0) {
      ledgerGlowMat.opacity = 0;
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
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
