(function(global){
'use strict';
/**
 * road.js
 * 【区域 8 · 澄岚镇与北境旅途】场景 1：北境旅途 · 冻土官道与阿尔卑斯石砌边防哨卡
 *
 * 高精度升维架构（阿尔卑斯山谷石砌关卡官道标杆）：
 *   1. 全场景 PBR 法线/粗糙度通道（安全可选链世界 PBR + 专属程序化 Sobel 雪地/车辙/石板瓦法线）
 *   2. 彻底消灭 6 边圆锥山与粗糙多面体块：三层连续起伏阿尔卑斯雪峰山脉 + 两侧自然层状地质岩壁 + 坡度雪线着色
 *   3. 北境边防石堡哨卡（立体楔形石拱券 + 悬挑木质斜撑瞭望屋顶 + 外露椽头 + 覆雪石板瓦 + 铁栅齿）与石拱里程碑亭
 *   4. 道路两侧矮石墙（压顶石与覆雪）+ 木栅栏升级（立柱帽 + 锻铁箍 + 双横栏）
 *   5. 100% 保留 6 权威传送门、出生点与 4 处高仪式感 [E] 微交互（热茶炭炉、行途星盘、防风铜铃、眷寒渔雪堆）
 */

const SCENE_META = Object.freeze({
  id: 'road',
  name: '北境旅途 · 冻土官道与雪松驿站',
  subtitle: '白桦霜径、古石里程碑亭、边防石堡哨卡与阿尔卑斯雪山',
  region: 'journey',
  squad: 8,
  isInterior: false,
  defaultTime: 'dawn',
  defaultWeather: 'rain_leaves',
  leafType: 'snow',
  walkBounds: { minX: -24, maxX: 24, minZ: -2.4, maxZ: 2.8 },
  camera: { height: 4.55, dist: 13.8, fov: 36, lookY: 2.35, minX: -18.5, maxX: 18.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['驿站茶棚热茶炭炉与袅袅炊烟', '北境古石里程碑·3D行途星盘光弧'],
});

function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();
  root.name = 'scene_road';

  // 确定性伪随机数生成器，保证每次进入场景的景致排布一致且自然
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 安全克隆共享 worldTex 并按需调整 repeat（绝不修改或释放共享原纹理）
  function cloneTex(baseTex, rx = 1, ry = 1) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 场景级零泄漏 CanvasTexture 构建器
  function makeCanvasTex(width, height, drawFn, { repeat = false, rx = 1, ry = 1, srgb = true } = {}) {
    const cv = document.createElement('canvas');
    cv.width = width;
    cv.height = height;
    const c = cv.getContext('2d');
    drawFn(c, width, height);
    const tex = new THREE.CanvasTexture(cv);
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
    } else if (!srgb && 'NoColorSpace' in THREE) {
      tex.colorSpace = THREE.NoColorSpace;
    }
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return { tex: tracker.tex(tex), canvas: cv };
  }

  // 场景级零泄漏周期性 3x3 Sobel 切线空间法线贴图构建器（所有产出受 tracker.tex 托管）
  function makeSobelNormalTex(srcCanvas, strength = 2.2, { repeat = true, rx = 1, ry = 1 } = {}) {
    if (!srcCanvas || typeof srcCanvas.getContext !== 'function') return null;
    const w = srcCanvas.width || 0;
    const h = srcCanvas.height || 0;
    if (w < 2 || h < 2) return null;
    const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
    const src = sctx.getImageData(0, 0, w, h).data;
    const n = w * h;
    const hf = new Float32Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      hf[i] = (src[p] * 0.299 + src[p + 1] * 0.587 + src[p + 2] * 0.114) / 255;
    }
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const octx = out.getContext('2d');
    const outImg = octx.createImageData(w, h);
    const dst = outImg.data;
    const s = Number.isFinite(strength) ? Math.max(0.1, Math.min(10.0, strength)) : 2.0;

    for (let y = 0; y < h; y++) {
      const ym = ((y - 1 + h) % h) * w;
      const y0 = y * w;
      const yp = ((y + 1) % h) * w;
      for (let x = 0; x < w; x++) {
        const xm = (x - 1 + w) % w;
        const xp = (x + 1) % w;
        const dX = (hf[ym + xp] + 2 * hf[y0 + xp] + hf[yp + xp]) - (hf[ym + xm] + 2 * hf[y0 + xm] + hf[yp + xm]);
        const dY = (hf[yp + xm] + 2 * hf[yp + x] + hf[yp + xp]) - (hf[ym + xm] + 2 * hf[ym + x] + hf[ym + xp]);
        const nx = -dX * s;
        const ny = dY * s;
        const nz = 1.0;
        const inv = 1.0 / Math.max(1e-5, Math.hypot(nx, ny, nz));
        const p = (y0 + x) * 4;
        dst[p] = Math.max(0, Math.min(255, Math.round((nx * inv * 0.5 + 0.5) * 255)));
        dst[p + 1] = Math.max(0, Math.min(255, Math.round((ny * inv * 0.5 + 0.5) * 255)));
        dst[p + 2] = Math.max(0, Math.min(255, Math.round((nz * inv * 0.5 + 0.5) * 255)));
        dst[p + 3] = 255;
      }
    }
    octx.putImageData(outImg, 0, 0);
    const tex = new THREE.CanvasTexture(out);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 安全读取 worldTex PBR 通道并按需克隆独立 repeat（全链路可选链防空）
  function attachPbr(matOpts, kind, { rx = 1, ry = 1, normalScale = 0.85, useRoughness = true } = {}) {
    const pbr = worldTex?.pbrMaps?.(kind);
    if (!pbr) return matOpts;
    const nMap = cloneTex(pbr?.normalMap, rx, ry);
    if (nMap) {
      matOpts.normalMap = nMap;
      matOpts.normalScale = new THREE.Vector2(normalScale, normalScale);
    } else {
      const bMap = cloneTex(pbr?.bumpMap, rx, ry);
      if (bMap) {
        matOpts.bumpMap = bMap;
        matOpts.bumpScale = 0.06 * normalScale;
      }
    }
    if (useRoughness && !matOpts.roughnessMap) {
      const rMap = cloneTex(pbr?.roughnessMap, rx, ry);
      if (rMap) matOpts.roughnessMap = rMap;
    }
    return matOpts;
  }

  // =========================================================================
  // 专属程序化 PBR 纹理套件（冻土车辙官道 / 风蚀雪原 / 覆雪石板瓦 / 看板铭文）
  // =========================================================================

  // 1. 冻土官道车辙 + 嵌入式碎石 + 路缘积雪（漫反射 + 粗糙度 + 切线法线）
  function createFrozenRoadTextures() {
    const rng = makeRng(80119);
    const diffPack = makeCanvasTex(1024, 512, (c, w, h) => {
      const baseGrad = c.createLinearGradient(0, 0, 0, h);
      baseGrad.addColorStop(0.0, '#dce7f3');
      baseGrad.addColorStop(0.12, '#b2bfcc');
      baseGrad.addColorStop(0.22, '#6e6257');
      baseGrad.addColorStop(0.5, '#594e45');
      baseGrad.addColorStop(0.80, '#695c52');
      baseGrad.addColorStop(0.91, '#9eaab8');
      baseGrad.addColorStop(1.0, '#cfdceb');
      c.fillStyle = baseGrad;
      c.fillRect(0, 0, w, h);

      for (let i = 0; i < 4600; i++) {
        const px = rng() * w;
        const py = rng() * h;
        const edge = Math.abs(py / h - 0.5) * 2;
        if (edge > 0.72) {
          c.fillStyle = rng() > 0.35 ? 'rgba(244,250,255,0.44)' : 'rgba(182,198,216,0.34)';
        } else {
          const v = 76 + Math.floor(rng() * 58);
          c.fillStyle = `rgba(${v + 12},${v + 5},${v - 2},${0.22 + rng() * 0.3})`;
        }
        c.fillRect(px, py, 2 + rng() * 6, 1.5 + rng() * 4);
      }

      // 中央两条压实马车车辙印与霜冰反光带
      const rutYs = [h * 0.38, h * 0.62];
      rutYs.forEach((ry) => {
        c.fillStyle = 'rgba(40,33,28,0.56)';
        c.fillRect(0, ry - 18, w, 36);
        c.fillStyle = 'rgba(155,180,210,0.26)';
        c.fillRect(0, ry - 6, w, 12);
        c.fillStyle = 'rgba(222,234,246,0.3)';
        c.fillRect(0, ry - 22, w, 5);
        c.fillRect(0, ry + 17, w, 5);
      });

      // 官道碎石板与路中残雪块
      for (let i = 0; i < 280; i++) {
        const sx = rng() * w;
        const sy = h * 0.18 + rng() * h * 0.64;
        const rw = 5 + rng() * 14;
        const rh = 3 + rng() * 8;
        c.fillStyle = rng() > 0.25 ? 'rgba(132,138,148,0.52)' : 'rgba(232,241,250,0.48)';
        c.beginPath();
        c.ellipse(sx, sy, rw * 0.5, rh * 0.5, (rng() - 0.5) * 0.6, 0, Math.PI * 2);
        c.fill();
      }
    }, { repeat: true, rx: 6, ry: 1, srgb: true });

    const roughPack = makeCanvasTex(512, 256, (c, w, h) => {
      c.fillStyle = '#cfcfcf';
      c.fillRect(0, 0, w, h);
      [h * 0.38, h * 0.62].forEach((ry) => {
        const g = c.createLinearGradient(0, ry - 14, 0, ry + 14);
        g.addColorStop(0, '#c8c8c8');
        g.addColorStop(0.5, '#404040');
        g.addColorStop(1, '#c8c8c8');
        c.fillStyle = g;
        c.fillRect(0, ry - 14, w, 28);
      });
      for (let i = 0; i < 700; i++) {
        const shade = 115 + Math.floor(rng() * 115);
        c.fillStyle = `rgb(${shade},${shade},${shade})`;
        c.fillRect(rng() * w, rng() * h, 4 + rng() * 10, 3 + rng() * 6);
      }
    }, { repeat: true, rx: 6, ry: 1, srgb: false });

    // 官道车辙与石砾高度场 -> Sobel 法线贴图
    const hCanvas = document.createElement('canvas');
    hCanvas.width = 512;
    hCanvas.height = 256;
    const hc = hCanvas.getContext('2d');
    hc.fillStyle = '#808080';
    hc.fillRect(0, 0, 512, 256);
    // 两侧积雪路肩略高
    const shTop = hc.createLinearGradient(0, 0, 0, 56);
    shTop.addColorStop(0, '#c8c8c8');
    shTop.addColorStop(1, '#808080');
    hc.fillStyle = shTop;
    hc.fillRect(0, 0, 512, 56);
    const shBot = hc.createLinearGradient(0, 200, 0, 256);
    shBot.addColorStop(0, '#808080');
    shBot.addColorStop(1, '#c8c8c8');
    hc.fillStyle = shBot;
    hc.fillRect(0, 200, 512, 56);
    // 两条车辙凹沟与隆起边缘
    [256 * 0.38, 256 * 0.62].forEach((ry) => {
      const rg = hc.createLinearGradient(0, ry - 14, 0, ry + 14);
      rg.addColorStop(0, '#a8a8a8');
      rg.addColorStop(0.22, '#585858');
      rg.addColorStop(0.5, '#303030');
      rg.addColorStop(0.78, '#585858');
      rg.addColorStop(1, '#a8a8a8');
      hc.fillStyle = rg;
      hc.fillRect(0, ry - 14, 512, 28);
    });
    const hRng = makeRng(80123);
    for (let i = 0; i < 650; i++) {
      const px = hRng() * 512;
      const py = 46 + hRng() * 164;
      const v = 100 + Math.floor(hRng() * 90);
      hc.fillStyle = `rgb(${v},${v},${v})`;
      hc.beginPath();
      hc.ellipse(px, py, 2 + hRng() * 5, 1.5 + hRng() * 3.5, hRng() * Math.PI, 0, Math.PI * 2);
      hc.fill();
    }
    const normal = makeSobelNormalTex(hCanvas, 2.4, { repeat: true, rx: 6, ry: 1 });

    return { map: diffPack.tex, rough: roughPack.tex, normal };
  }

  // 1b. 阿尔卑斯风蚀雪原 PBR 贴图套件（细微风雪波纹 sastrugi + 冰晶粗糙度 + 法线）
  function createAlpineSnowPbr(rx = 10, ry = 6) {
    const rng = makeRng(91207);
    const heightCv = document.createElement('canvas');
    heightCv.width = 512;
    heightCv.height = 512;
    const hc = heightCv.getContext('2d');
    hc.fillStyle = '#808080';
    hc.fillRect(0, 0, 512, 512);
    // 风吹雪波纹（周期可平铺）
    for (let y = 0; y < 512; y += 2) {
      for (let x = 0; x < 512; x += 4) {
        const u = (x / 512) * Math.PI * 2;
        const v = (y / 512) * Math.PI * 2;
        const wave =
          Math.sin(u * 3 + Math.sin(v * 2) * 0.9) * 26 +
          Math.cos(v * 5 - u * 2) * 14 +
          Math.sin(u * 9 + v * 7) * 6;
        const lum = Math.max(30, Math.min(235, Math.round(128 + wave)));
        hc.fillStyle = `rgb(${lum},${lum},${lum})`;
        hc.fillRect(x, y, 4, 2);
      }
    }
    // 细密雪粒凹凸
    for (let i = 0; i < 2400; i++) {
      const lum = 108 + Math.floor(rng() * 56);
      hc.fillStyle = `rgba(${lum},${lum},${lum},0.35)`;
      hc.fillRect(rng() * 512, rng() * 512, 2 + rng() * 5, 1.5 + rng() * 3);
    }

    const diffPack = makeCanvasTex(512, 512, (c, w, h) => {
      c.fillStyle = '#e7f1fb';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 36; i++) {
        const sx = rng() * w;
        const sy = rng() * h;
        const rw = 44 + rng() * 110;
        const rh = 12 + rng() * 26;
        const g = c.createRadialGradient(sx, sy, 2, sx, sy, rw);
        g.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(186,210,236,0.28)');
        g.addColorStop(1, 'rgba(230,242,255,0)');
        c.fillStyle = g;
        c.save();
        c.translate(sx, sy);
        c.scale(1, rh / rw);
        c.beginPath();
        c.arc(0, 0, rw, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      // 细微冰晶微闪点
      for (let i = 0; i < 1600; i++) {
        c.fillStyle = rng() > 0.45 ? 'rgba(255,255,255,0.55)' : 'rgba(174,202,232,0.25)';
        c.fillRect(rng() * w, rng() * h, 2, 2);
      }
    }, { repeat: true, rx, ry, srgb: true });

    const roughPack = makeCanvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#d8d8d8';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 1200; i++) {
        const s = rng() > 0.85 ? 70 + Math.floor(rng() * 45) : 180 + Math.floor(rng() * 62);
        c.fillStyle = `rgb(${s},${s},${s})`;
        c.fillRect(rng() * w, rng() * h, 2 + rng() * 4, 2 + rng() * 3);
      }
    }, { repeat: true, rx, ry, srgb: false });

    const normal = makeSobelNormalTex(heightCv, 1.85, { repeat: true, rx, ry });
    return { map: diffPack.tex, rough: roughPack.tex, normal };
  }

  // 1c. 叠压石板瓦屋顶法线贴图
  function createSlateNormalTex(rx = 4, ry = 2) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const c = cv.getContext('2d');
    c.fillStyle = '#505050';
    c.fillRect(0, 0, 256, 256);
    const rows = 8;
    const cols = 6;
    const rh = 256 / rows;
    const cw = 256 / cols;
    const rng = makeRng(66107);
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let k = -1; k <= cols; k++) {
        const x = k * cw + off;
        const y = r * rh;
        const g = c.createLinearGradient(0, y, 0, y + rh);
        const topV = 118 + Math.floor(rng() * 24);
        const botV = 198 + Math.floor(rng() * 35);
        g.addColorStop(0, `rgb(${topV},${topV},${topV})`);
        g.addColorStop(0.86, `rgb(${botV},${botV},${botV})`);
        g.addColorStop(1, '#323232');
        c.fillStyle = g;
        c.fillRect(x + 1.5, y + 1, cw - 3, rh - 1.5);
      }
    }
    return makeSobelNormalTex(cv, 2.3, { repeat: true, rx, ry });
  }


  // 3. 多向指路木牌贴图生成器
  function makeSignPlaqueTex(text, tint = '#4a3220') {
    return makeCanvasTex(384, 96, (c, w, h) => {
      c.fillStyle = tint;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        c.fillStyle = i % 2 === 0 ? 'rgba(255,235,205,0.06)' : 'rgba(20,10,4,0.12)';
        c.fillRect(0, i * 6, w, 3);
      }
      c.strokeStyle = '#d6b685';
      c.lineWidth = 4;
      c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#f8efd8';
      c.font = 'bold 31px "Microsoft YaHei", "PingFang SC", serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, w * 0.5, h * 0.52);
      c.fillStyle = 'rgba(235,245,255,0.55)';
      c.fillRect(0, 0, w, 6);
    }).tex;
  }

  // 4. 古石里程碑风化铭文贴图 + 蓝金发光符文贴图（深化凿刻对比与石框线脚）
  const milestoneTex = makeCanvasTex(256, 512, (c, w, h) => {
    const rng = makeRng(44109);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#96a5b6');
    g.addColorStop(0.45, '#7a8898');
    g.addColorStop(1, '#586371');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      const shade = 84 + Math.floor(rng() * 76);
      c.fillStyle = `rgba(${shade},${shade + 6},${shade + 12},0.22)`;
      c.fillRect(rng() * w, rng() * h, 2 + rng() * 7, 2 + rng() * 6);
    }
    // 凹槽双线石框与上下横梁刻纹
    c.strokeStyle = 'rgba(18,26,38,0.68)';
    c.lineWidth = 4;
    c.strokeRect(14, 14, w - 28, h - 28);
    c.strokeStyle = 'rgba(232,244,255,0.58)';
    c.lineWidth = 2;
    c.strokeRect(18, 18, w - 36, h - 36);
    c.strokeStyle = 'rgba(20,30,44,0.55)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(24, 174);
    c.lineTo(w - 24, 174);
    c.moveTo(24, h - 36);
    c.lineTo(w - 24, h - 36);
    c.stroke();

    // 深化星盘同心圆凿刻（受光浅棱 + 阴影深槽）
    c.strokeStyle = 'rgba(226,240,255,0.58)';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(w * 0.5 + 2, 108 + 2, 54, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#111c2b';
    c.lineWidth = 5.5;
    c.beginPath();
    c.arc(w * 0.5, 108, 54, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(w * 0.5, 108, 30, 0, Math.PI * 2);
    c.stroke();

    // 深化阴刻竖排碑文（高反差石槽 + 右下亮边模拟真实凿深）
    c.font = 'bold 31px "KaiTi", "STKaiti", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const chars = ['北', '境', '官', '道', '·', '百', '二', '十', '里'];
    chars.forEach((ch, idx) => {
      const cy = 204 + idx * 30;
      c.fillStyle = 'rgba(230,242,255,0.62)';
      c.fillText(ch, w * 0.5 + 2, cy + 2);
      c.fillStyle = '#0f172a';
      c.fillText(ch, w * 0.5, cy);
    });
  }).tex;

  const milestoneRuneEmissiveTex = makeCanvasTex(256, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = '#7dd3fc';
    c.shadowColor = '#38bdf8';
    c.shadowBlur = 12;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(w * 0.5, 108, 54, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#fde68a';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(w * 0.5, 108, 30, 0, Math.PI * 2);
    c.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.beginPath();
      c.moveTo(w * 0.5 + Math.cos(a) * 18, 108 + Math.sin(a) * 18);
      c.lineTo(w * 0.5 + Math.cos(a) * 58, 108 + Math.sin(a) * 58);
      c.stroke();
    }
    c.fillStyle = '#bae6fd';
    c.font = 'bold 30px "KaiTi", "STKaiti", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const chars = ['北', '境', '官', '道', '·', '百', '二', '十', '里'];
    chars.forEach((ch, idx) => {
      c.fillText(ch, w * 0.5, 200 + idx * 31);
    });
  }).tex;

  // 5. 澄岚镇岔口木拱牌坊匾额
  const chenglanArchTex = makeCanvasTex(512, 144, (c, w, h) => {
    c.fillStyle = '#1e322c';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#6ee7b7';
    c.lineWidth = 5;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.strokeStyle = '#d4af37';
    c.lineWidth = 2;
    c.strokeRect(18, 18, w - 36, h - 36);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ecfdf5';
    c.font = 'bold 48px "KaiTi", "STKaiti", serif';
    c.fillText('澄岚谷道', w * 0.5, h * 0.44);
    c.fillStyle = '#a7f3d0';
    c.font = '20px "Microsoft YaHei", sans-serif';
    c.fillText('清溪水街 · 草叶渡口', w * 0.5, h * 0.78);
  }).tex;

  // 6. 路旁大雪堆「眷寒渔」冰晶墨名贴图
  const snowCalligraphyTex = makeCanvasTex(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'italic bold 118px "KaiTi", "STKaiti", "FangSong", serif';
    c.lineWidth = 10;
    c.strokeStyle = 'rgba(30, 88, 156, 0.75)';
    c.strokeText('眷 寒 渔', w * 0.5 + 3, h * 0.54 + 4);
    const ink = c.createLinearGradient(60, 40, w - 60, h - 40);
    ink.addColorStop(0, '#38bdf8');
    ink.addColorStop(0.5, '#e0f2fe');
    ink.addColorStop(1, '#7dd3fc');
    c.fillStyle = ink;
    c.shadowColor = '#38bdf8';
    c.shadowBlur = 16;
    c.fillText('眷 寒 渔', w * 0.5, h * 0.52);
    c.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(86, h * 0.82);
    c.quadraticCurveTo(w * 0.5, h * 0.74, w - 86, h * 0.83);
    c.stroke();
  }).tex;

  // 7. 柔和炊烟云团精灵贴图
  const smokePuffTex = makeCanvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 6, 64, 64, 60);
    g.addColorStop(0, 'rgba(255,248,238,0.86)');
    g.addColorStop(0.42, 'rgba(226,232,240,0.48)');
    g.addColorStop(0.75, 'rgba(203,213,225,0.16)');
    g.addColorStop(1, 'rgba(203,213,225,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }).tex;


  // =========================================================================
  // 公共全 PBR 材质体系（全部经安全可选链挂载 normalMap + roughnessMap）
  // =========================================================================
  const roadTexSet = createFrozenRoadTextures();
  const snowFieldPbr = createAlpineSnowPbr(12, 6);
  const snowCapPbr = createAlpineSnowPbr(2, 2);
  const slateNormTex = createSlateNormalTex(4, 2);

  const roadMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: roadTexSet.map,
    roughnessMap: roadTexSet.rough,
    ...(roadTexSet.normal ? { normalMap: roadTexSet.normal, normalScale: new THREE.Vector2(1.05, 1.05) } : {}),
    roughness: 0.86,
    metalness: 0.04,
  }));

  const snowGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3eef9,
    map: snowFieldPbr.map,
    roughnessMap: snowFieldPbr.rough,
    ...(snowFieldPbr.normal ? { normalMap: snowFieldPbr.normal, normalScale: new THREE.Vector2(0.75, 0.75) } : {}),
    roughness: 0.88,
    metalness: 0.03,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf2f8ff,
    map: snowCapPbr.map,
    roughnessMap: snowCapPbr.rough,
    ...(snowCapPbr.normal ? { normalMap: snowCapPbr.normal, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    roughness: 0.74,
    metalness: 0.03,
  }));

  const darkWoodMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    map: cloneTex(worldTex?.woodPlanks?.('dark')?.map, 2, 2),
    color: 0x8b674d,
    roughness: 0.82,
    metalness: 0.04,
  }, 'walnut', { rx: 2, ry: 2, normalScale: 0.9 })));

  const warmWoodMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    map: cloneTex(worldTex?.woodPlanks?.('warm')?.map, 2, 1),
    color: 0xb7885e,
    roughness: 0.76,
    metalness: 0.04,
  }, 'walnut', { rx: 2, ry: 1, normalScale: 0.8 })));

  const timberPostMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    map: cloneTex(worldTex?.woodPlanks?.('dark')?.map, 1, 3),
    color: 0x5c3e2b,
    roughness: 0.84,
    metalness: 0.04,
  }, 'walnut', { rx: 1, ry: 3, normalScale: 0.95 })));

  function resolveCarvedStoneSuite(raw, fallbackKind = 'plaster', rx = 1.5, ry = 1.5) {
    const diffuseRaw = raw?.isTexture ? raw : (raw?.map || null);
    const fbPbr = worldTex?.pbrMaps?.(fallbackKind) || null;
    const normRaw = raw?.userData?.normalMap || raw?.normalMap || diffuseRaw?.userData?.normalMap || fbPbr?.normalMap || worldTex?.normals?.[fallbackKind] || null;
    const roughRaw = raw?.userData?.roughnessMap || raw?.roughnessMap || diffuseRaw?.userData?.roughnessMap || fbPbr?.roughnessMap || worldTex?.roughness?.[fallbackKind] || null;
    return {
      map: diffuseRaw ? cloneTex(diffuseRaw, rx, ry) : null,
      normalMap: normRaw ? cloneTex(normRaw, rx, ry) : null,
      roughnessMap: roughRaw ? cloneTex(roughRaw, rx, ry) : null,
    };
  }
  const carvedLimestoneSuite = resolveCarvedStoneSuite(worldTex?.carvedLimestone?.(), 'plaster', 1.5, 1.5);

  const weatheredStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    map: cloneTex(worldTex?.stoneWall?.('dark'), 2, 2),
    color: 0xa2aebc,
    roughness: 0.88,
    metalness: 0.05,
  }, 'ashlar', { rx: 2, ry: 2, normalScale: 1.15 })));

  // 精凿浅色阿尔卑斯花岗岩拱石、柱头、线脚与压顶石（纯净雕刻整石，零砖缝格）
  const dressedStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    color: 0xc2cddb,
    roughness: 0.78,
    metalness: 0.05,
  }));

  // 哨所拱券柱、里程碑亭拱框、石碑与石界墩主体雕刻石材（纯净雕刻整石）
  const carvedArchStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.6, 0.6) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    color: 0x9aa8b8,
    roughness: 0.84,
    metalness: 0.05,
  }));

  const carvedDarkPlinthMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.62, 0.62) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    color: 0x7b8898,
    roughness: 0.88,
    metalness: 0.06,
  }));

  const darkAshlarMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    map: cloneTex(worldTex?.stoneWall?.('dark'), 3, 2),
    color: 0x7c8999,
    roughness: 0.9,
    metalness: 0.06,
  }, 'cobble', { rx: 3, ry: 2, normalScale: 1.25 })));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    color: 0x252c38,
    roughness: 0.44,
    metalness: 0.82,
  }, 'iron', { rx: 2, ry: 2, normalScale: 0.85 })));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    color: 0xd6a64d,
    roughness: 0.34,
    metalness: 0.84,
  }, 'iron', { rx: 2, ry: 2, normalScale: 0.45 })));

  const brickMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    color: 0x8a4230,
    roughness: 0.88,
    metalness: 0.04,
  }, 'ashlar', { rx: 2, ry: 2, normalScale: 0.9 })));

  const roofTex = cloneTex(worldTex?.slateRoof?.('#2c3e55'), 4, 2);
  const roofMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: roofTex,
    ...(slateNormTex ? { normalMap: slateNormTex, normalScale: new THREE.Vector2(1.1, 1.1) } : {}),
    roughness: 0.76,
    metalness: 0.08,
  }));

  // =========================================================================
  // 高精度欧式阿尔卑斯石木建筑通用构造器（立体石拱券 / 斜撑椽头瓦顶 / 矮石墙 / 铁箍木栅）
  // =========================================================================

  /** 构造带隅石、柱础、线脚、11 块楔形拱石与锁石的立体石拱券（沿局部 X 跨度） */
  function buildStoneArchAssembly({
    span = 3.6,
    springH = 2.6,
    depth = 1.05,
    pierW = 0.72,
    archThick = 0.46,
    voussoirCount = 11,
    stoneMat = carvedArchStoneMat,
    trimMat = dressedStoneMat,
    includeSpandrel = true,
  }) {
    const g = new THREE.Group();
    const halfSpan = span * 0.5;
    const archR = halfSpan;
    const midR = archR + archThick * 0.5;

    // 左右石墩 + 柱础 + 隅石（Quoins）+ 拱座线脚（Impost）
    [-1, 1].forEach((side) => {
      const px = side * (halfSpan + pierW * 0.5);
      const plinth = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(pierW + 0.22, 0.36, depth + 0.24)),
        carvedDarkPlinthMat
      );
      plinth.position.set(px, 0.18, 0);
      plinth.castShadow = true;
      plinth.receiveShadow = true;

      const pier = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(pierW, springH - 0.36, depth)),
        stoneMat
      );
      pier.position.set(px, 0.36 + (springH - 0.36) * 0.5, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;

      // 交替外凸粗凿隅石块
      const quoinRows = Math.max(3, Math.floor((springH - 0.5) / 0.48));
      for (let r = 0; r < quoinRows; r++) {
        const qy = 0.58 + r * 0.46;
        if (qy > springH - 0.28) break;
        const longBlock = r % 2 === 0;
        const qw = longBlock ? pierW + 0.12 : pierW + 0.05;
        const qd = longBlock ? depth + 0.08 : depth + 0.14;
        const q = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(qw, 0.28, qd)), trimMat);
        q.position.set(px, qy, 0);
        q.castShadow = true;
        g.add(q);
      }

      // 拱座双层挑檐线脚
      const impost1 = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(pierW + 0.18, 0.14, depth + 0.2)),
        trimMat
      );
      impost1.position.set(px, springH - 0.07, 0);
      const impost2 = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(pierW + 0.26, 0.1, depth + 0.28)),
        trimMat
      );
      impost2.position.set(px, springH + 0.05, 0);
      g.add(plinth, pier, impost1, impost2);
    });

    // 立体楔形拱券石（Voussoirs）与顶部突出雕刻拱顶锁石（Keystone）
    const dTheta = Math.PI / voussoirCount;
    const midIdx = Math.floor(voussoirCount / 2);
    for (let i = 0; i < voussoirCount; i++) {
      const ang = (i + 0.5) * dTheta; // 0..PI
      const isKey = i === midIdx;
      const vLen = isKey ? archThick + 0.18 : archThick + (i % 2 === 0 ? 0.04 : 0);
      const chordW = 2 * midR * Math.sin(dTheta * 0.5) * (isKey ? 1.12 : 1.03);
      const vDepth = isKey ? depth + 0.16 : depth + 0.05;
      const vx = Math.cos(ang) * (midR + (isKey ? 0.06 : 0));
      const vy = springH + Math.sin(ang) * (midR + (isKey ? 0.06 : 0));
      const vMesh = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(vLen, chordW, vDepth)),
        isKey || i % 2 === 0 ? trimMat : stoneMat
      );
      vMesh.position.set(vx, vy, 0);
      vMesh.rotation.z = ang;
      vMesh.castShadow = true;
      vMesh.receiveShadow = true;
      g.add(vMesh);
    }

    // 拱肩砌石填充墙与水平冠石檐口（ExtrudeGeometry 精准挖空半圆拱洞）
    if (includeSpandrel) {
      const outerHalfW = halfSpan + pierW;
      const crownH = halfSpan + archThick + 0.34;
      const spShape = new THREE.Shape();
      spShape.moveTo(-outerHalfW, 0);
      spShape.lineTo(-outerHalfW, crownH);
      spShape.lineTo(outerHalfW, crownH);
      spShape.lineTo(outerHalfW, 0);
      spShape.lineTo(halfSpan, 0);
      spShape.absarc(0, 0, halfSpan, 0, Math.PI, false);
      spShape.lineTo(-outerHalfW, 0);

      const spGeo = tracker.geo(new THREE.ExtrudeGeometry(spShape, {
        depth: depth - 0.08,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.025,
        bevelSegments: 2,
        curveSegments: 20,
      }));
      spGeo.translate(0, 0, -(depth - 0.08) * 0.5);
      const spMesh = new THREE.Mesh(spGeo, stoneMat);
      spMesh.position.y = springH;
      spMesh.castShadow = true;
      spMesh.receiveShadow = true;
      g.add(spMesh);

      // 拱肩顶部压顶石线脚
      const cornice = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(outerHalfW * 2 + 0.24, 0.16, depth + 0.26)),
        trimMat
      );
      cornice.position.y = springH + crownH + 0.08;
      cornice.castShadow = true;
      g.add(cornice);
    }

    return g;
  }

  /** 构造带外露椽头（Rafter Tails）、人字山花木桁架、45°斜撑与覆雪石板瓦的阿尔卑斯双坡屋顶 */
  function buildAlpineSlateRoof({
    width = 5.4,
    depth = 3.8,
    pitch = 0.46,
    eaveY = 3.5,
    rafterCount = 9,
    overhangX = 0.45,
    overhangZ = 0.48,
    includeGableTruss = true,
  }) {
    const g = new THREE.Group();
    const totalW = width + overhangX * 2;
    const halfD = depth * 0.5 + overhangZ;
    const slopeLen = halfD / Math.max(0.35, Math.cos(pitch));
    const rise = halfD * Math.tan(pitch);
    const ridgeY = eaveY + rise;

    // 两侧覆雪石板瓦坡面
    [-1, 1].forEach((side) => {
      const slopeGrp = new THREE.Group();
      slopeGrp.position.set(0, ridgeY, 0);
      slopeGrp.rotation.x = side * pitch;

      const slate = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(totalW, 0.14, slopeLen)),
        roofMat
      );
      slate.position.set(0, 0.02, side * slopeLen * 0.5);
      slate.castShadow = true;
      slate.receiveShadow = true;
      slopeGrp.add(slate);

      // 柔顺连贯积雪覆瓦层（高细分柔和起伏 + 四缘收平防硬弧影缝 + 抬离瓦面杜绝自阴影穿模）
      const snowW = totalW + 0.08;
      const snowD = slopeLen * 0.96;
      const snowGeo = tracker.geo(new THREE.BoxGeometry(snowW, 0.14, snowD, 24, 1, 10));
      const sp = snowGeo.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        const sx = sp.getX(i);
        const sy = sp.getY(i);
        const sz = sp.getZ(i);
        if (sy > 0) {
          const ex = Math.max(0, 1.0 - Math.pow(Math.abs(sx) / (snowW * 0.5), 4));
          const ez = Math.max(0, 1.0 - Math.pow(Math.abs(sz) / (snowD * 0.5), 4));
          const env = ex * ez;
          const wave = (Math.sin(sx * 0.95 + sz * 0.65) * 0.018 + Math.cos(sx * 0.55) * 0.012) * env;
          sp.setY(i, sy + wave);
        }
      }
      snowGeo.computeVertexNormals();
      const snowLayer = new THREE.Mesh(snowGeo, snowCapMat);
      snowLayer.position.set(0, 0.16, side * slopeLen * 0.48);
      snowLayer.castShadow = false;
      snowLayer.receiveShadow = true;
      slopeGrp.add(snowLayer);

      // 檐口滚雪边缘（圆润檐雪卷，与覆雪层平滑过渡）
      const eaveSnowRoll = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.075, 0.085, totalW + 0.06, 10)),
        snowCapMat
      );
      eaveSnowRoll.rotation.z = Math.PI * 0.5;
      eaveSnowRoll.position.set(0, 0.15, side * slopeLen * 0.95);
      eaveSnowRoll.castShadow = false;
      slopeGrp.add(eaveSnowRoll);

      // 外露木质椽头（Exposed Carved Rafter Tails）整齐排布在坡面之下并挑出檐口
      const rGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.16, slopeLen + 0.28));
      for (let r = 0; r < rafterCount; r++) {
        const frac = rafterCount > 1 ? r / (rafterCount - 1) : 0.5;
        const rx = -totalW * 0.47 + frac * totalW * 0.94;
        const rafter = new THREE.Mesh(rGeo, timberPostMat);
        rafter.position.set(rx, -0.1, side * (slopeLen * 0.5 + 0.08));
        rafter.castShadow = true;
        slopeGrp.add(rafter);
      }

      // 檐口挡水封檐板（Fascia Board）
      const fascia = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(totalW + 0.06, 0.14, 0.07)),
        darkWoodMat
      );
      fascia.position.set(0, -0.02, side * slopeLen);
      slopeGrp.add(fascia);

      g.add(slopeGrp);
    });

    // 屋脊圆木大梁 + 脊顶积雪 + 两端雕花脊刹
    const ridgeBeam = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.13, 0.13, totalW + 0.34, 8)),
      timberPostMat
    );
    ridgeBeam.rotation.z = Math.PI * 0.5;
    ridgeBeam.position.set(0, ridgeY + 0.06, 0);
    const ridgeSnow = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, totalW + 0.16, 8)),
      snowCapMat
    );
    ridgeSnow.rotation.z = Math.PI * 0.5;
    ridgeSnow.position.set(0, ridgeY + 0.2, 0);
    g.add(ridgeBeam, ridgeSnow);

    // 两侧山花人字桁架（穿斗中柱 + 系梁 + 斜撑 + 铁包件）
    if (includeGableTruss) {
      [-width * 0.48, width * 0.48].forEach((gx) => {
        const tie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.18, depth + 0.3)), timberPostMat);
        tie.position.set(gx, eaveY + 0.04, 0);
        const kingH = Math.max(0.35, rise - 0.12);
        const king = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, kingH, 0.15)), timberPostMat);
        king.position.set(gx, eaveY + kingH * 0.5 + 0.08, 0);
        const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.13, depth * 0.52)), timberPostMat);
        collar.position.set(gx, eaveY + rise * 0.48, 0);
        const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.14, 0.2)), ironMat);
        strap.position.set(gx, eaveY + 0.06, 0);
        g.add(tie, king, collar, strap);
      });
    }

    return { group: g, ridgeY };
  }

  /** 添加柱梁节点 45° 木质斜撑与锻铁包箍 */
  function addKneeBrace(parent, x, y, z, dirX, dirZ, len = 0.85) {
    const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, len, 0.12)), timberPostMat);
    brace.position.set(x + dirX * len * 0.36, y - len * 0.36, z + dirZ * len * 0.36);
    if (dirX !== 0) brace.rotation.z = dirX * 0.78;
    if (dirZ !== 0) brace.rotation.x = -dirZ * 0.78;
    brace.castShadow = true;
    const ironClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 0.1, 0.16)), ironMat);
    ironClamp.position.set(x + dirX * len * 0.16, y - len * 0.16, z + dirZ * len * 0.16);
    parent.add(brace, ironClamp);
  }

  // =========================================================================
  // PASS 1 · 精制（阿尔卑斯雪峰山脉、层状山谷岩壁、冻土官道与边防建筑群）
  // =========================================================================

  // 1.1 辽阔冻土官道（宽 96 × 深 10.6，确保平移至 ±24 绝不露底）
  const roadMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(96, 10.6, 36, 8)), roadMat);
  roadMesh.rotation.x = -Math.PI * 0.5;
  roadMesh.position.set(0, 0, 0.2);
  roadMesh.receiveShadow = true;
  root.add(roadMesh);

  // 1.2 官道南北两侧连绵覆雪原野（宽 136 × 深 56，自然丘陵与南缘风蚀雪辙起伏）
  const snowGroundZ = -10.5;
  const snowGroundGeo = tracker.geo(new THREE.PlaneGeometry(136, 56, 92, 48));
  snowGroundGeo.rotateX(-Math.PI * 0.5);
  const sgPos = snowGroundGeo.attributes.position;
  for (let i = 0; i < sgPos.count; i++) {
    const x = sgPos.getX(i);
    const wz = sgPos.getZ(i) + snowGroundZ;
    const distFromRoad = Math.max(0, Math.abs(wz - 0.2) - 4.25);
    let h = -0.07;
    if (distFromRoad > 0) {
      const hill = Math.sin(x * 0.09 + wz * 0.14) * 0.72 + Math.cos(x * 0.045 - wz * 0.08) * 1.1;
      const slopeUp = wz < -4.05 ? Math.min(5.8, distFromRoad * 0.16) : Math.min(0.72, distFromRoad * 0.075);
      // 南侧近景路肩风蚀雪辙纹理起伏（消除单调纯白平板带）
      const southDrift = wz > 4.15
        ? (Math.sin(x * 0.48 + wz * 1.25) * 0.11 + Math.cos(x * 0.92 - wz * 0.75) * 0.065) * Math.min(1.0, distFromRoad * 0.9)
        : 0;
      const valleyMask = wz < -3.2 ? (1.0 - Math.exp(-Math.pow((x + 1.5) / 5.6, 2)) * 0.92) : 1.0;
      const stationFlat = 1.0 - Math.exp(-Math.pow((x - 7.8) / 8.2, 2) - Math.pow((wz + 5.0) / 4.8, 2)) * 0.94;
      const mileFlat = 1.0 - Math.exp(-Math.pow((x + 8.5) / 5.4, 2) - Math.pow((wz + 4.4) / 4.0, 2)) * 0.94;
      const driftFlat = 1.0 - Math.exp(-Math.pow((x + 14.2) / 4.2, 2) - Math.pow((wz + 3.2) / 3.2, 2)) * 0.9;
      const bastionFlat = 1.0 - Math.exp(-Math.pow((x - 24.6) / 6.0, 2) - Math.pow((wz + 1.2) / 5.4, 2)) * 0.95;
      h = Math.max(
        -0.05,
        (slopeUp + Math.max(0, hill * 0.52) + southDrift) * valleyMask * stationFlat * mileFlat * driftFlat * bastionFlat
      );
    }
    sgPos.setY(i, h);
  }
  snowGroundGeo.computeVertexNormals();
  const snowGround = new THREE.Mesh(snowGroundGeo, snowGroundMat);
  snowGround.position.set(0, 0, snowGroundZ);
  snowGround.receiveShadow = true;
  root.add(snowGround);

  // 1.3 通往澄岚谷地的青石分岔小径（x = -1.5, z = -1.6 .. -12，挂完整 cobble PBR 法线与粗糙度）
  const wetCobbleSet = worldTex?.wetCobble?.();
  const branchPathMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    map: cloneTex(wetCobbleSet?.map, 1.5, 4),
    roughnessMap: cloneTex(wetCobbleSet?.roughnessMap, 1.5, 4),
    color: 0xcbd5e1,
    roughness: 0.78,
    metalness: 0.05,
  }, 'cobble', { rx: 1.5, ry: 4, normalScale: 1.0, useRoughness: false })));
  const branchPath = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.4, 11.2)), branchPathMat);
  branchPath.rotation.x = -Math.PI * 0.5;
  branchPath.position.set(-1.5, 0.02, -7.2);
  branchPath.receiveShadow = true;
  root.add(branchPath);

  // 1.4 阿尔卑斯自然起伏雪岭群峰 + 两侧层状山谷岩壁（彻底消灭圆锥山与多面体块！）
  const mountainGroup = new THREE.Group();
  root.add(mountainGroup);

  // 连续多重山脊函数（基于多频正弦折叠 Ridged FBM，零圆锥、零 NaN）
  function ridgedHeight(x, z, seed, amp, freqX, freqZ) {
    const a1 = Math.sin(x * freqX + z * freqZ * 0.6 + seed);
    const a2 = Math.cos(x * freqX * 2.13 - z * freqZ * 1.4 + seed * 1.7);
    const a3 = Math.sin(x * freqX * 4.35 + z * freqZ * 2.9 + seed * 2.3);
    const a4 = Math.cos(x * freqX * 8.1 - z * freqZ * 5.2 + seed * 0.6);
    const r1 = 1.0 - Math.abs(a1);
    const r2 = 1.0 - Math.abs(a2);
    const r3 = 1.0 - Math.abs(a3);
    return amp * (r1 * r1 * 0.56 + r2 * r2 * 0.28 + r3 * 0.11 + (a4 * 0.5 + 0.5) * 0.05);
  }

  /** 构建高细分连续阿尔卑斯雪峰脊线网格（顶点色按坡度与海拔自然过渡花岗岩与覆雪） */
  function buildAlpineRidgeStrip({
    width, depth, segX, segZ, baseZ, baseY, seed,
    maxHeight, peaks, rockHex, strataHex, snowHex, snowLine,
  }) {
    const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, segX, segZ));
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    const vCount = pos.count;

    // 1) 塑形自然山峰轮廓、冰斗鞍部与山脊支脉
    for (let i = 0; i < vCount; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i); // -depth/2 (远侧) .. +depth/2 (近侧)
      const zNorm = (lz + depth * 0.5) / Math.max(0.001, depth); // 0..1
      // 主山脊位于 zNorm ≈ 0.42，向前后平滑舒展为冰川山坡与山麓
      const ridgeProfile = Math.exp(-Math.pow((zNorm - 0.42) / 0.34, 2));
      const frontSkirt = Math.min(1.0, (1.0 - zNorm) * 3.8);
      const backSkirt = Math.min(1.0, zNorm * 3.2);
      const edgeTaper = Math.min(1.0, Math.max(0.0, (width * 0.5 - Math.abs(lx)) / 14.0));

      let peakSum = 0;
      for (let p = 0; p < peaks.length; p++) {
        const [px, pw, ph, skew] = peaks[p];
        const dx = (lx - px) + lz * skew;
        const d2 = (dx / Math.max(1.0, pw)) ** 2 + ((lz + depth * 0.08) / (depth * 0.38)) ** 2;
        const shoulder = Math.exp(-d2 * 1.15);
        // 尖锐冰蚀峰脊（arête）叠加流畅宽肩
        const arete = Math.exp(-Math.abs(dx) / (pw * 0.62)) * Math.exp(-Math.abs(lz + depth * 0.08) / (depth * 0.28));
        peakSum = Math.max(peakSum, ph * (shoulder * 0.68 + arete * 0.42));
      }

      const detail = ridgedHeight(lx, lz, seed, maxHeight * 0.26, 0.055, 0.075);
      // 细微层状岩阶纹理（坡面地质褶皱）
      const strataStep = Math.sin(lx * 0.14 + lz * 0.22 + seed) * 0.48;
      const h = Math.max(
        0,
        (peakSum + detail * ridgeProfile + strataStep * ridgeProfile * 0.45) * frontSkirt * backSkirt * (0.25 + 0.75 * edgeTaper)
      );
      pos.setY(i, baseY + h);
    }
    geo.computeVertexNormals();

    // 2) 基于真实法线坡度与海拔写入顶点色（陡峭岩壁露青灰花岗岩，缓坡与雪线以上覆洁白雪盖）
    const norm = geo.attributes.normal;
    const colors = new Float32Array(vCount * 3);
    const cRock = new THREE.Color(rockHex);
    const cStrata = new THREE.Color(strataHex);
    const cSnow = new THREE.Color(snowHex);
    const cOut = new THREE.Color();

    for (let i = 0; i < vCount; i++) {
      const lx = pos.getX(i);
      const ly = pos.getY(i);
      const lz = pos.getZ(i);
      const ny = Math.max(0, Math.min(1, norm.getY(i)));
      const nx = norm.getX(i);
      const strataBand = 0.5 + 0.5 * Math.sin(ly * 0.55 + lx * 0.06 + lz * 0.04);
      cOut.copy(cRock).lerp(cStrata, strataBand * 0.48);

      // 海拔雪线 + 坡度积雪保留 + 阳坡微亮
      const elevMask = Math.max(0, Math.min(1, (ly - snowLine + Math.sin(lx * 0.09) * 2.2) / 9.5));
      const slopeSnow = Math.max(0, Math.min(1, (ny - 0.58) / 0.26));
      const highRidgeSnow = Math.max(0, Math.min(1, (ly - (snowLine + 9.0)) / 8.0));
      const snowMix = Math.max(0, Math.min(1, elevMask * (0.45 + 0.55 * slopeSnow) + highRidgeSnow * 0.55 + (ny > 0.78 ? 0.32 : 0)));
      cOut.lerp(cSnow, snowMix);
      // 朝向晨光轻微冷暖明暗层次
      const sunRim = Math.max(-0.08, Math.min(0.1, -nx * 0.08));
      cOut.offsetHSL(0, 0, sunRim);

      colors[i * 3] = cOut.r;
      colors[i * 3 + 1] = cOut.g;
      colors[i * 3 + 2] = cOut.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.03,
    }, 'plaster', { rx: 10, ry: 4, normalScale: 0.5, useRoughness: false })));

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 0, baseZ);
    return { mesh, mat };
  }

  // 远景第一层：壮丽冰川主脉群峰（连绵阿尔卑斯雪岭，横跨 230m）
  const farAlpine = buildAlpineRidgeStrip({
    width: 230,
    depth: 42,
    segX: 148,
    segZ: 24,
    baseZ: -74,
    baseY: -1.5,
    seed: 1.7,
    maxHeight: 38,
    peaks: [
      [-92, 22, 26, 0.25], [-64, 24, 34, -0.2], [-34, 20, 31, 0.3],
      [-5, 25, 40, -0.15], [26, 23, 36, 0.22], [58, 24, 33, -0.25], [90, 22, 28, 0.18],
    ],
    rockHex: 0x4b698f,
    strataHex: 0x6282a8,
    snowHex: 0xf4f9ff,
    snowLine: 11.5,
  });
  mountainGroup.add(farAlpine.mesh);

  // 中景第二层：层叠雪峰余脉（z = -47）
  const midAlpine = buildAlpineRidgeStrip({
    width: 204,
    depth: 30,
    segX: 128,
    segZ: 20,
    baseZ: -47,
    baseY: -1.2,
    seed: 4.3,
    maxHeight: 23,
    peaks: [
      [-76, 19, 19, -0.2], [-46, 17, 22.5, 0.26], [-21, 16, 17.5, -0.18],
      [14, 18, 23.0, 0.24], [43, 19, 20.5, -0.22], [74, 18, 18.8, 0.2],
    ],
    rockHex: 0x3b5372,
    strataHex: 0x526b8c,
    snowHex: 0xedf5ff,
    snowLine: 6.2,
  });
  mountainGroup.add(midAlpine.mesh);

  // 近中景第三层：官道两侧自然层状地质岩壁（左西翼 x ∈ [-54, -14]，右东翼 x ∈ [13, 56]，中路为澄岚谷口留出开阔山口）
  function buildStratifiedCliffWall({ centerX, width, depth, baseZ, maxH, seed }) {
    const segX = 56;
    const segZ = 18;
    const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, segX, segZ));
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    const vCount = pos.count;

    for (let i = 0; i < vCount; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i); // -depth/2 .. +depth/2
      const nx = lx / Math.max(1, width * 0.5); // -1..1
      const zt = (lz + depth * 0.5) / Math.max(0.001, depth); // 0(背) .. 1(向官道)
      const xMask = Math.pow(Math.max(0, 1.0 - nx * nx * 0.92), 0.72);
      // 向官道一侧呈陡峭层状岩阶与碎石坡麓
      const cliffWall = zt < 0.72
        ? Math.sin((zt / 0.72) * Math.PI * 0.82)
        : Math.max(0, (1.0 - zt) / 0.28) * 0.45;
      const undul =
        Math.sin(lx * 0.14 + seed) * 0.24 +
        Math.cos(lx * 0.31 - lz * 0.19 + seed * 1.4) * 0.16 +
        Math.sin(lx * 0.62 + lz * 0.42) * 0.08;
      let rawH = maxH * xMask * cliffWall * (0.72 + undul);
      // 自然沉积岩层状阶梯（Terraced Rock Strata）
      const strataTilt = lx * 0.055;
      const strataWave = Math.sin((rawH + strataTilt) * 1.65);
      rawH = Math.max(0, rawH + strataWave * 0.24 * xMask);
      pos.setY(i, -0.35 + rawH);
    }
    geo.computeVertexNormals();

    const norm = geo.attributes.normal;
    const colors = new Float32Array(vCount * 3);
    const cDarkSlate = new THREE.Color(0x475569);
    const cWarmGranite = new THREE.Color(0x6b7788);
    const cLedgeSnow = new THREE.Color(0xeef6ff);
    const c = new THREE.Color();

    for (let i = 0; i < vCount; i++) {
      const lx = pos.getX(i);
      const ly = pos.getY(i);
      const ny = Math.max(0, Math.min(1, norm.getY(i)));
      const band = 0.5 + 0.5 * Math.sin((ly + lx * 0.055) * 1.85);
      c.copy(cDarkSlate).lerp(cWarmGranite, band * 0.72);
      // 岩层水平平台与坡顶自然积雪
      const ledgeSnow = Math.max(0, Math.min(1, (ny - 0.62) / 0.24));
      const baseSnow = ly < 1.15 ? Math.max(0, 1.0 - ly / 1.15) * 0.85 : 0;
      c.lerp(cLedgeSnow, Math.min(1, Math.max(ledgeSnow, baseSnow)));
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.04,
    }, 'plaster', { rx: 6, ry: 3, normalScale: 0.9, useRoughness: false })));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(centerX, 0, baseZ);
    mesh.receiveShadow = true;
    return { mesh, mat };
  }

  const leftCliff = buildStratifiedCliffWall({
    centerX: -33.5, width: 42, depth: 18, baseZ: -21.5, maxH: 10.6, seed: 2.1,
  });
  const rightCliff = buildStratifiedCliffWall({
    centerX: 34.5, width: 44, depth: 19, baseZ: -22.2, maxH: 11.4, seed: 5.8,
  });
  mountainGroup.add(leftCliff.mesh, rightCliff.mesh);

  // 谷地层状自然露头岩体（高细分位移岩体 + 顶面覆雪，绝无粗陋低模块！）
  function createStratifiedBoulder(radius, sx, sy, sz, seed) {
    const geo = tracker.geo(new THREE.IcosahedronGeometry(radius, 3));
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const strata = Math.sin(vy * 6.5 + vx * 1.8 + seed) * 0.085;
      const crag = Math.cos(vx * 3.1 - vz * 2.7 + seed) * 0.11;
      const mul = 1.0 + strata + crag;
      const flatTop = vy > radius * 0.45 ? radius * 0.45 + (vy - radius * 0.45) * 0.45 : vy;
      p.setXYZ(i, vx * sx * mul, flatTop * sy * mul, vz * sz * mul);
    }
    geo.computeVertexNormals();
    const nAttr = geo.attributes.normal;
    const cols = new Float32Array(p.count * 3);
    const cr = new THREE.Color(0x5b6778);
    const cl = new THREE.Color(0x7c8a9c);
    const cs = new THREE.Color(0xedf5ff);
    const tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const ny = Math.max(0, Math.min(1, nAttr.getY(i)));
      const band = 0.5 + 0.5 * Math.sin(p.getY(i) * 5.2 + seed);
      tmp.copy(cr).lerp(cl, band * 0.65);
      const snowM = Math.max(0, Math.min(1, (ny - 0.6) / 0.25));
      tmp.lerp(cs, snowM);
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const mesh = new THREE.Mesh(geo, boulderMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  const boulderMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.04,
  }, 'plaster', { rx: 2, ry: 2, normalScale: 0.85, useRoughness: false })));

  [
    [-21.8, 0.65, -9.8, 1.85, 1.35, 0.85, 1.05, 1.1],
    [-14.8, 0.55, -10.8, 1.55, 1.4, 0.72, 0.95, 2.4],
    [15.4, 0.72, -10.2, 2.05, 1.35, 0.88, 1.1, 3.7],
    [22.4, 0.85, -11.4, 2.35, 1.42, 0.95, 1.08, 4.9],
    [-27.5, 0.78, -11.5, 2.2, 1.3, 0.92, 1.05, 6.2],
  ].forEach(([bx, by, bz, br, sx, sy, sz, seed]) => {
    const b = createStratifiedBoulder(br, sx, sy, sz, seed);
    b.position.set(bx, by, bz);
    root.add(b);
  });

  // 远山山腰缓缓飘移的云雾带
  const cloudBands = [];
  const cloudBandMat = tracker.mat(new THREE.SpriteMaterial({
    map: smokePuffTex,
    color: 0xdceafb,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  }));
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(cloudBandMat);
    const bx = -72 + i * 11.5;
    sp.position.set(bx, 6.4 + (i % 3) * 2.5, -39 - (i % 2) * 15);
    sp.scale.set(24 + (i % 4) * 5, 5.2 + (i % 3) * 1.4, 1);
    mountainGroup.add(sp);
    cloudBands.push({ sp, baseX: bx, speed: 0.35 + (i % 4) * 0.14 });
  }

  // 1.5 核心中景建筑①：雪松驿站茶棚（x: 6.5, z: -4.8，升级石砌隅石地基 + 斜撑铁箍 + 椽头覆雪石板瓦顶）
  const teahouse = new THREE.Group();
  teahouse.position.set(6.5, 0, -4.8);
  root.add(teahouse);

  if (typeof H.createContactShadowDecal === 'function') {
    const thShadow = H.createContactShadowDecal(tracker, { w: 8.6, d: 6.0, opacity: 0.36, y: 0.012 });
    thShadow.position.set(6.5, 0.012, -4.8);
    root.add(thShadow);
  }

  const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.35, 0.36, 4.9)), weatheredStoneMat);
  plinth.position.set(0, 0.18, 0);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  teahouse.add(plinth);
  // 石地基转角精凿压边石
  [[-3.62, -2.4], [3.62, -2.4], [-3.62, 2.4], [3.62, 2.4]].forEach(([qx, qz]) => {
    const q = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.4, 0.42)), dressedStoneMat);
    q.position.set(qx, 0.2, qz);
    teahouse.add(q);
  });
  const frontStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.4, 0.18, 0.62)), dressedStoneMat);
  frontStep.position.set(-0.3, 0.09, 2.42);
  frontStep.receiveShadow = true;
  teahouse.add(frontStep);

  // 6 根带柱础石、锻铁箍与 45° 木质斜撑的原木支柱
  const postCoords = [
    [-3.2, -1.95], [0.0, -1.95], [3.2, -1.95],
    [-3.2, 1.95], [0.0, 1.95], [3.2, 1.95],
  ];
  postCoords.forEach(([px, pz]) => {
    const baseStone = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.3, 0.26, 8)), dressedStoneMat);
    baseStone.position.set(px, 0.44, pz);
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 10)), timberPostMat);
    post.position.set(px, 2.04, pz);
    post.castShadow = true;
    const hoopLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.022, 6, 14)), ironMat);
    hoopLow.rotation.x = Math.PI * 0.5;
    hoopLow.position.set(px, 0.78, pz);
    const hoopTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.022, 6, 14)), ironMat);
    hoopTop.rotation.x = Math.PI * 0.5;
    hoopTop.position.set(px, 3.36, pz);
    teahouse.add(baseStone, post, hoopLow, hoopTop);
    if (px < 3.0) addKneeBrace(teahouse, px, 3.45, pz, 1, 0, 0.72);
    if (px > -3.0) addKneeBrace(teahouse, px, 3.45, pz, -1, 0, 0.72);
  });
  [-1.95, 1.95].forEach((bz) => {
    const beam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.35, 0.24, 0.24)), timberPostMat);
    beam.position.set(0, 3.55, bz);
    beam.castShadow = true;
    teahouse.add(beam);
  });
  [-3.2, 0.0, 3.2].forEach((bx) => {
    const tie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 0.22, 4.35)), timberPostMat);
    tie.position.set(bx, 3.55, 0);
    teahouse.add(tie);
  });

  // 背墙石砌矮裙墙 + 厚木挡风墙
  const backSkirt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.72, 0.95, 0.28)), weatheredStoneMat);
  backSkirt.position.set(0, 0.82, -2.02);
  const backWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.6, 2.25, 0.16)), darkWoodMat);
  backWall.position.set(0, 2.38, -2.02);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  const sideWallR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 2.55, 3.92)), darkWoodMat);
  sideWallR.position.set(3.26, 1.64, 0);
  sideWallR.castShadow = true;
  teahouse.add(backSkirt, backWall, sideWallR);

  // 挡风半开窗格（后墙暖窗 + 立体木框）
  const warmWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.windowPanes(true),
    emissiveMap: worldTex.windowPanes(true),
    emissive: new THREE.Color(0xffb85c),
    emissiveIntensity: 0.9,
    roughness: 0.25,
  }));
  const backWin = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.4, 1.05)), warmWinMat);
  backWin.position.set(-1.3, 2.15, -1.92);
  const backWinFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 1.2, 0.08)), timberPostMat);
  backWinFrame.position.set(-1.3, 2.15, -1.97);
  teahouse.add(backWinFrame, backWin);

  // 左侧迎风面挂起的厚实麻布挡风帆帘（随风摆动）
  const curtainGroup = new THREE.Group();
  curtainGroup.position.set(-3.26, 3.42, 0);
  const curtainMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    color: 0xcab698,
    roughness: 0.94,
    side: THREE.DoubleSide,
  }, 'tapestry', { rx: 2, ry: 2, normalScale: 0.65, useRoughness: false })));
  const curtainMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(3.6, 2.25, 6, 4)), curtainMat);
  curtainMesh.rotation.y = Math.PI * 0.5;
  curtainMesh.position.set(0, -1.12, 0);
  curtainGroup.add(curtainMesh);
  teahouse.add(curtainGroup);

  // 茶棚高精度阿尔卑斯双坡覆雪石板瓦屋顶（含 13 根外露椽头与山花桁架）
  const teaRoof = buildAlpineSlateRoof({
    width: 7.4,
    depth: 4.5,
    pitch: 0.38,
    eaveY: 3.66,
    rafterCount: 13,
    overhangX: 0.55,
    overhangZ: 0.58,
    includeGableTruss: true,
  });
  teahouse.add(teaRoof.group);

  // 茶棚正檐悬挂木框黄铜霁馆鹤梅纹章店招（crest_jikan_teahouse 1:1 零拉伸，短吊杆严控 y <= 3.58 绝不穿透雪顶！）
  const teahouseSignGroup = new THREE.Group();
  teahouseSignGroup.name = 'road_teahouse_jikan_sign';
  const signHeaderBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.08, 0.11)), timberPostMat);
  signHeaderBar.position.set(0, 3.47, 2.88);
  const signBrassTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.026, 0.12)), brassMat);
  signBrassTrim.position.set(0, 3.43, 2.88);
  teahouseSignGroup.add(signHeaderBar, signBrassTrim);
  [-0.78, 0.78].forEach((sx) => {
    // 短吊杆严格收于封檐板下缘 y <= 3.58，绝不穿出覆雪坡屋顶
    const hanger = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.11, 6)), ironMat);
    hanger.position.set(sx, 3.53, 2.87);
    const clasp = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.010, 6, 12)), brassMat);
    clasp.position.set(sx, 3.48, 2.88);
    const scrollCap = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 0)), brassMat);
    scrollCap.position.set(sx * 1.12, 3.47, 2.88);
    teahouseSignGroup.add(hanger, clasp, scrollCap);
  });
  let teahouseSignMat = null;
  if (typeof H.createHeraldicPlaqueMesh === 'function') {
    const teaCrestPlaque = H.createHeraldicPlaqueMesh(tracker, {
      textureKey: 'crest_jikan_teahouse',
      width: 0.90,
      height: 0.90,
      depth: 0.08,
      frameStyle: 'wood',
      mounting: 'wall',
      labelPlate: false,
    });
    teaCrestPlaque.position.set(0, 2.98, 2.88);
    const brassBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.95, 0.95, 0.024)), brassMat);
    brassBack.position.set(0, 2.98, 2.845);
    teahouseSignGroup.add(brassBack, teaCrestPlaque);
    teahouseSignMat = teaCrestPlaque?.plateMesh?.material || null;
    if (teahouseSignMat) {
      if (teahouseSignMat.color) teahouseSignMat.color.setHex(0xf4f5f8);
      teahouseSignMat.roughness = 0.56;
      const artTex = teaCrestPlaque.artTex || teahouseSignMat.map || null;
      if (artTex) {
        teahouseSignMat.emissiveMap = artTex;
        teahouseSignMat.emissive = new THREE.Color(0xffe2b0);
        teahouseSignMat.emissiveIntensity = 0.08;
      }
    }
  }
  teahouse.add(teahouseSignGroup);

  // 驿站棚内立体凹嵌砖拱炭火茶炉 + 黑铁大水壶 + 铜烤饼盘 + 石砌方烟囱
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(1.85, 0.36, -0.55);
  teahouse.add(hearthGroup);

  // 3D 凹嵌砖拱炉膛（左右砖墩 + 后壁 + 炉床 + 前拱眉，炽红炉火与炭床清晰外显）
  const stoveLeftPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 1.02, 1.35)), brickMat);
  stoveLeftPier.position.set(-0.595, 0.51, 0);
  stoveLeftPier.castShadow = true;
  const stoveRightPier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 1.02, 1.35)), brickMat);
  stoveRightPier.position.set(0.595, 0.51, 0);
  stoveRightPier.castShadow = true;
  const stoveBackWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 1.02, 0.80)), brickMat);
  stoveBackWall.position.set(0, 0.51, -0.275);
  stoveBackWall.castShadow = true;
  const stoveFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.24, 0.58)), brickMat);
  stoveFloor.position.set(0, 0.12, 0.41);
  const stoveLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.22, 0.56)), brickMat);
  stoveLintel.position.set(0, 0.91, 0.40);
  // 炉口立体楔形砖拱眉与锻铁挡炭栏
  for (let b = 0; b < 5; b++) {
    const ang = ((b - 2) / 2.6) * 0.72;
    const archBrick = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.19, 0.12, 0.14)), dressedStoneMat);
    archBrick.position.set(Math.sin(ang) * 0.39, 0.76 + Math.cos(ang) * 0.08, 0.65);
    archBrick.rotation.z = -ang;
    hearthGroup.add(archBrick);
  }
  const hearthGrate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.045, 0.045)), ironMat);
  hearthGrate.position.set(0, 0.30, 0.66);
  const stoveTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.12, 1.44)), ironMat);
  stoveTop.position.y = 1.04;
  // 炉膛深黑烟熏背板后推至 z_local = 0.22，绝不遮挡前方炭火！
  const fireboxBack = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.84, 0.56, 0.10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x160c08, roughness: 0.95 }))
  );
  fireboxBack.position.set(0, 0.50, 0.22);
  hearthGroup.add(stoveLeftPier, stoveRightPier, stoveBackWall, stoveFloor, stoveLintel, hearthGrate, stoveTop, fireboxBack);

  const emberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    emissive: 0xff5a1f,
    emissiveIntensity: 2.5,
    roughness: 0.58,
  }));
  // 炽红炭床前移至炉口可见区 z_local = 0.46..0.62
  const coalBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.08, 0.32)), emberMat);
  coalBed.position.set(0, 0.27, 0.50);
  hearthGroup.add(coalBed);
  for (let i = 0; i < 6; i++) {
    const coal = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.10 + (i % 2) * 0.024, 8, 6)), emberMat);
    coal.scale.set(1.15, 0.68, 0.95);
    coal.position.set((i - 2.5) * 0.12, 0.33 + (i % 2) * 0.035, 0.54 + (i % 3) * 0.03);
    hearthGroup.add(coal);
  }
  const hearthFlames = [];
  [0xff5722, 0xff9800, 0xffe082].forEach((fc, idx) => {
    const fm = tracker.mat(new THREE.MeshBasicMaterial({
      color: fc,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const fCone = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.17 - idx * 0.032, 0.42 - idx * 0.06, 9)), fm);
    fCone.position.set((idx - 1) * 0.11, 0.52, 0.60 + idx * 0.015);
    hearthGroup.add(fCone);
    hearthFlames.push(fCone);
  });

  const kettleBody = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.26, 14, 12)), ironMat);
  kettleBody.scale.set(1.08, 0.85, 1.08);
  kettleBody.position.set(-0.34, 1.28, 0.05);
  const kettleLid = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.16, 0.08, 12)), ironMat);
  kettleLid.position.set(-0.34, 1.5, 0.05);
  const kettleSpout = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.035, 0.055, 0.24, 8)), ironMat);
  kettleSpout.position.set(-0.56, 1.32, 0.1);
  kettleSpout.rotation.z = 0.82;
  const copperPan = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.28, 0.07, 16)), brassMat);
  copperPan.position.set(0.34, 1.13, 0.12);
  const biscuitMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.72 }));
  [[-0.1, 0.06], [0.11, -0.05], [0.02, 0.14]].forEach(([bx, bz]) => {
    const cake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.1, 0.05, 12)), biscuitMat);
    cake.position.set(0.34 + bx, 1.18, 0.12 + bz);
    hearthGroup.add(cake);
  });

  // P1-1 升级：石砌方烟囱（替代生硬黑铁细管）+ 屋面防雨泛水铁裙 + 叠涩石帽与积雪
  const chimX = 0.28;
  const chimZ = -0.34;
  const chimneyStack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.56, 4.92, 0.56)), weatheredStoneMat);
  chimneyStack.position.set(chimX, 3.52, chimZ);
  chimneyStack.castShadow = true;
  chimneyStack.receiveShadow = true;
  const chimneyFlashing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.12, 0.78)), ironMat);
  chimneyFlashing.position.set(chimX, 4.46, chimZ);
  chimneyFlashing.rotation.x = -0.38;
  const chimneyNeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.14, 0.64)), dressedStoneMat);
  chimneyNeck.position.set(chimX, 5.92, chimZ);
  const chimneyCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.14, 0.74)), dressedStoneMat);
  chimneyCrown.position.set(chimX, 6.06, chimZ);
  [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]].forEach(([px, pz]) => {
    const fluePier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.30, 0.11)), brickMat);
    fluePier.position.set(chimX + px, 6.26, chimZ + pz);
    hearthGroup.add(fluePier);
  });
  const chimneyCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.10, 0.78)), dressedStoneMat);
  chimneyCap.position.set(chimX, 6.44, chimZ);
  const chimneyCapSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.08, 0.74)), snowCapMat);
  chimneyCapSnow.position.set(chimX, 6.53, chimZ);
  hearthGroup.add(
    kettleBody, kettleLid, kettleSpout, copperPan,
    chimneyStack, chimneyFlashing, chimneyNeck, chimneyCrown, chimneyCap, chimneyCapSnow
  );

  const benchInside = H.createWoodenBench(tracker, { scale: 0.95 });
  benchInside.position.set(-1.45, 0.36, -0.78);
  const benchFront = H.createWoodenBench(tracker, { scale: 0.9 });
  benchFront.position.set(-1.4, 0.36, 1.62);
  benchFront.rotation.y = Math.PI;
  teahouse.add(benchInside, benchFront);

  // 驿站左右外檐角悬垂暖橙风灯与摇曳红穗（外移至 lx = ±4.06，严避深蓝纹章布旗 x=3.04/9.96！）
  const eaveLanterns = [];
  [-4.06, 4.06].forEach((lx, idx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 3.54, 2.66);
    const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6)), ironMat);
    chain.position.y = -0.21;
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.2, 0.16, 6)), ironMat);
    cap.position.y = -0.42;
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff7dc,
      emissive: 0xffb347,
      emissiveIntensity: 2.0,
      roughness: 0.18,
    }));
    const body = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.13, 0.1, 0.32, 6)), glassMat);
    body.position.y = -0.62;
    const tassel = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.02, 0.035, 0.24, 6)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 }))
    );
    tassel.position.y = -0.9;
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc069,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.62;
    halo.scale.set(1.65, 1.65, 1);
    lg.add(chain, cap, body, tassel, halo);
    teahouse.add(lg);
    eaveLanterns.push({ group: lg, glassMat, haloMat, phase: idx * 1.8 });
  });

  // 1.6 核心中景建筑②：驿站拴马桩（加柱帽、铁箍与斜撑）、草料槽与防风铜铃（x: 11.8, z: -3.2）
  const hitchGroup = new THREE.Group();
  hitchGroup.position.set(11.8, 0, -3.2);
  root.add(hitchGroup);

  [-1.05, 1.05].forEach((hx) => {
    const p = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.13, 2.25, 10)), timberPostMat);
    p.position.set(hx, 1.12, 0);
    p.castShadow = true;
    const hoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.02, 6, 14)), ironMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.set(hx, 2.02, 0);
    const baseCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.22, 0.18, 8)), dressedStoneMat);
    baseCollar.position.set(hx, 0.09, 0);
    hitchGroup.add(p, hoop, baseCollar);
  });
  addKneeBrace(hitchGroup, -1.05, 2.18, 0, 1, 0, 0.52);
  addKneeBrace(hitchGroup, 1.05, 2.18, 0, -1, 0, 0.52);
  const hitchBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.075, 2.55, 10)), timberPostMat);
  hitchBar.rotation.z = Math.PI * 0.5;
  hitchBar.position.set(0, 1.18, 0);
  const hitchRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.85, 0.12, 1.12)), roofMat);
  hitchRoof.position.set(0, 2.34, 0);
  hitchRoof.rotation.x = 0.24;
  const hitchSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.9, 0.12, 1.08)), snowCapMat);
  hitchSnow.position.set(0, 2.45, 0);
  hitchSnow.rotation.x = 0.24;
  const ringL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.1, 0.022, 8, 16)), ironMat);
  ringL.position.set(-0.58, 1.18, 0.1);
  const ropeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb7996e, roughness: 0.95 }));
  const ropeHang = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 6)), ropeMat);
  ropeHang.position.set(-0.58, 0.82, 0.12);
  ropeHang.rotation.z = 0.08;
  const trough = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.44, 0.64)), warmWoodMat);
  trough.position.set(0, 0.48, 0.35);
  const hayMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd6b057, roughness: 0.92 }));
  for (let i = 0; i < 6; i++) {
    const hay = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.22, 9, 7)), hayMat);
    hay.scale.set(1.25, 0.58, 0.9);
    hay.position.set(-0.55 + i * 0.22, 0.72, 0.35 + ((i % 2) - 0.5) * 0.12);
    hitchGroup.add(hay);
  }
  hitchGroup.add(hitchBar, hitchRoof, hitchSnow, ringL, ropeHang, trough);

  const bellPivot = new THREE.Group();
  bellPivot.position.set(0.32, 2.24, 0.24);
  const bellCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, 0.26, 6)), ironMat);
  bellCord.position.y = -0.13;
  const bellCup = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.16, 0.26, 14, 1, true)), brassMat);
  bellCup.position.y = -0.34;
  const bellRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.155, 0.022, 8, 16)), brassMat);
  bellRim.rotation.x = Math.PI * 0.5;
  bellRim.position.y = -0.46;
  const bellClapper = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.045, 8, 8)), brassMat);
  bellClapper.position.y = -0.48;
  const bellTassel = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.018, 0.032, 0.26, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.85 }))
  );
  bellTassel.position.y = -0.66;
  bellPivot.add(bellCord, bellCup, bellRim, bellClapper, bellTassel);
  hitchGroup.add(bellPivot);

  // 1.7 核心中景建筑③：北境古石里程碑亭（立体石拱券 + 木质斜撑椽头石板瓦亭顶 + 古石碑，x: -8.5, z: -4.2）
  const milestoneGroup = new THREE.Group();
  milestoneGroup.position.set(-8.5, 0, -4.2);
  root.add(milestoneGroup);

  if (typeof H.createContactShadowDecal === 'function') {
    const msShadow = H.createContactShadowDecal(tracker, { w: 4.8, d: 3.6, opacity: 0.36, y: 0.012 });
    msShadow.position.set(-8.5, 0.012, -4.2);
    root.add(msShadow);
  }

  // 里程碑亭双层石砌台基
  const pavStep1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.1, 0.24, 2.9)), darkAshlarMat);
  pavStep1.position.set(0, 0.12, -0.15);
  pavStep1.receiveShadow = true;
  const pavStep2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.6, 0.2, 2.4)), dressedStoneMat);
  pavStep2.position.set(0, 0.34, -0.15);
  pavStep2.receiveShadow = true;
  milestoneGroup.add(pavStep1, pavStep2);

  // 立体石拱券里程碑亭后框（span = 2.05m，优雅拱框环抱古石碑）
  const pavArch = buildStoneArchAssembly({
    span: 2.05,
    springH: 2.38,
    depth: 0.68,
    pierW: 0.56,
    archThick: 0.36,
    voussoirCount: 9,
    stoneMat: carvedArchStoneMat,
    trimMat: dressedStoneMat,
    includeSpandrel: true,
  });
  pavArch.position.set(0, 0.44, -0.68);
  milestoneGroup.add(pavArch);

  // 前排双原木挑檐柱 + 石柱础 + 锻铁箍 + 45° 木质斜撑
  [-1.28, 1.28].forEach((px) => {
    const pBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.36, 0.42)), dressedStoneMat);
    pBase.position.set(px, 0.62, 0.62);
    const pShaft = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.12, 0.14, 3.15, 10)), timberPostMat);
    pShaft.position.set(px, 2.34, 0.62);
    pShaft.castShadow = true;
    const pHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.14, 0.02, 6, 14)), ironMat);
    pHoop.rotation.x = Math.PI * 0.5;
    pHoop.position.set(px, 3.68, 0.62);
    const sideTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.2, 1.5)), timberPostMat);
    sideTie.position.set(px, 3.92, -0.04);
    milestoneGroup.add(pBase, pShaft, pHoop, sideTie);
    addKneeBrace(milestoneGroup, px, 3.84, 0.62, px < 0 ? 1 : -1, 0, 0.62);
    addKneeBrace(milestoneGroup, px, 3.84, 0.62, 0, -1, 0.58);
  });
  const pavFrontBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.35, 0.22, 0.22)), timberPostMat);
  pavFrontBeam.position.set(0, 3.94, 0.62);
  milestoneGroup.add(pavFrontBeam);

  // 里程碑亭覆雪石板瓦双坡屋顶（含 9 根外露椽头）
  const pavRoof = buildAlpineSlateRoof({
    width: 3.45,
    depth: 2.1,
    pitch: 0.48,
    eaveY: 4.02,
    rafterCount: 9,
    overhangX: 0.42,
    overhangZ: 0.44,
    includeGableTruss: true,
  });
  pavRoof.group.position.set(0, 0, -0.05);
  milestoneGroup.add(pavRoof.group);

  // 亭中主石里程碑（P1-2 精雕斜切线脚 + 深凿碑文 + 嵌入式星盘徽章，去除悬浮粗糙八面体）
  const msBase1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.52, 0.22, 1.16)), carvedDarkPlinthMat);
  msBase1.position.set(0, 0.53, -0.08);
  const msBase2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.18, 0.90)), dressedStoneMat);
  msBase2.position.set(0, 0.73, -0.08);
  const msBaseMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.10, 0.72)), carvedArchStoneMat);
  msBaseMolding.position.set(0, 0.87, -0.08);
  const msRuneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    map: milestoneTex,
    emissiveMap: milestoneRuneEmissiveTex,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.22,
    roughness: 0.78,
  }, 'plaster', { rx: 1, ry: 2, normalScale: 0.45, useRoughness: false })));
  const msStoneBody = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.94, 2.18, 0.58)),
    [carvedArchStoneMat, carvedArchStoneMat, carvedArchStoneMat, carvedArchStoneMat, msRuneMat, carvedArchStoneMat]
  );
  msStoneBody.position.set(0, 1.98, -0.08);
  msStoneBody.castShadow = true;
  // 碑身侧棱倒角石柱脚与顶部叠涩檐口线脚
  const msCorniceLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.10, 0.70)), dressedStoneMat);
  msCorniceLow.position.set(0, 3.11, -0.08);
  const msCorniceTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.12, 0.76)), carvedArchStoneMat);
  msCorniceTop.position.set(0, 3.22, -0.08);
  const msCrown = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.60, 0.36, 4)), dressedStoneMat);
  msCrown.rotation.y = Math.PI * 0.25;
  msCrown.position.set(0, 3.45, -0.08);
  const msSnowCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.50, 0.18, 4)), snowCapMat);
  msSnowCap.rotation.y = Math.PI * 0.25;
  msSnowCap.position.set(0, 3.55, -0.08);
  // 嵌入式青铜星盘冰晶圆徽（齐平镶嵌于碑额星环中央，无悬浮硬几何）
  const msBezel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.022, 8, 20)), brassMat);
  msBezel.position.set(0, 2.62, 0.22);
  const msGemMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.65,
    roughness: 0.14,
  }));
  const msGem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.125, 0.032, 16)), msGemMat);
  msGem.rotation.x = Math.PI * 0.5;
  msGem.position.set(0, 2.62, 0.215);
  milestoneGroup.add(
    msBase1, msBase2, msBaseMolding, msStoneBody,
    msCorniceLow, msCorniceTop, msCrown, msSnowCap, msBezel, msGem
  );
  // （旧重复木指路牌已移除，由 props.js 唯一精制北上分岔木石路牌组统一呈现）

  // 1.8 中央通往澄岚镇石木牌坊（x: -1.5, z: -4.8，升级粗石基墩 + 铁箍斜撑 + 双坡椽头石板瓦顶）
  const chenglanArch = new THREE.Group();
  chenglanArch.position.set(-1.5, 0, -4.8);
  root.add(chenglanArch);

  [-2.05, 2.05].forEach((ax) => {
    const colBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.62, 0.68)), carvedArchStoneMat);
    colBase.position.set(ax, 0.31, 0);
    const colCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.14, 0.76)), dressedStoneMat);
    colCap.position.set(ax, 0.68, 0);
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.17, 0.21, 4.15, 10)), timberPostMat);
    col.position.set(ax, 2.74, 0);
    col.castShadow = true;
    const hoop1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.022, 6, 14)), ironMat);
    hoop1.rotation.x = Math.PI * 0.5;
    hoop1.position.set(ax, 1.05, 0);
    const hoop2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.19, 0.022, 6, 14)), ironMat);
    hoop2.rotation.x = Math.PI * 0.5;
    hoop2.position.set(ax, 4.42, 0);
    chenglanArch.add(colBase, colCap, col, hoop1, hoop2);
    addKneeBrace(chenglanArch, ax, 3.84, 0, ax < 0 ? 1 : -1, 0, 0.75);
  });
  const archBeam1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.2, 0.28, 0.32)), timberPostMat);
  archBeam1.position.y = 3.92;
  const archBeam2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.85, 0.24, 0.38)), timberPostMat);
  archBeam2.position.y = 4.68;
  const chenglanRoof = buildAlpineSlateRoof({
    width: 5.7,
    depth: 1.55,
    pitch: 0.44,
    eaveY: 4.84,
    rafterCount: 11,
    overhangX: 0.42,
    overhangZ: 0.38,
    includeGableTruss: true,
  });
  const archPlaque = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(2.35, 0.68, 0.1)),
    [
      timberPostMat, timberPostMat, timberPostMat, timberPostMat,
      tracker.mat(new THREE.MeshStandardMaterial({ map: chenglanArchTex, roughness: 0.62 })),
      timberPostMat,
    ]
  );
  archPlaque.position.set(0, 4.28, 0.2);
  chenglanArch.add(archBeam1, archBeam2, chenglanRoof.group, archPlaque);

  // 澄岚谷道牌坊双侧：六棱锻铁防风罩悬灯 + 暖琥珀烛芯（告别裸露薄荷绿圆柱）
  const archLanternMats = [];
  const archRibGeo = tracker.geo(new THREE.BoxGeometry(0.018, 0.31, 0.018));
  [-1.65, 1.65].forEach((lx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 3.86, 0.22);
    const lHook = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.26, 6)), ironMat);
    lHook.position.y = -0.13;
    const lRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.010, 6, 12)), ironMat);
    lRing.position.y = -0.27;
    const lHood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.22, 0.16, 6)), ironMat);
    lHood.position.y = -0.35;
    const lHoodTop = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 6)), brassMat);
    lHoodTop.position.y = -0.26;
    const lTopCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.015, 6, 6)), ironMat);
    lTopCollar.rotation.x = Math.PI * 0.5;
    lTopCollar.position.y = -0.43;
    const lBotCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.10, 0.015, 6, 6)), ironMat);
    lBotCollar.rotation.x = Math.PI * 0.5;
    lBotCollar.position.y = -0.73;
    const lDrop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.075, 0.11, 6)), ironMat);
    lDrop.rotation.x = Math.PI;
    lDrop.position.y = -0.79;

    const lMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffae42,
      emissiveIntensity: 1.75,
      roughness: 0.20,
    }));
    const lMesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.112, 0.092, 0.29, 6)), lMat);
    lMesh.position.y = -0.58;

    // 6 根锻铁竖肋灯笼骨架
    for (let r = 0; r < 6; r++) {
      const ang = (r / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(archRibGeo, ironMat);
      rib.position.set(Math.cos(ang) * 0.118, -0.58, Math.sin(ang) * 0.118);
      rib.rotation.y = -ang;
      rib.rotation.z = -0.06;
      lg.add(rib);
    }

    const lHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc069,
      transparent: true,
      opacity: 0.40,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    lHalo.position.y = -0.58;
    lHalo.scale.set(1.25, 1.25, 1);

    lg.add(lHook, lRing, lHood, lHoodTop, lTopCollar, lBotCollar, lDrop, lMesh, lHalo);
    chenglanArch.add(lg);
    archLanternMats.push(lMat);
  });

  // 1.9 右侧北境阿尔卑斯边防石堡哨卡（x: 24.8, z: 0.1，呼应 northwind_tavern 出口！）
  // 含：跨官道立体石拱券（11 块楔形拱石 + 拱顶锁石 + 铁闸齿）、北侧石砌瞭望箭楼、
  //     悬挑木质斜撑瞭望回廊、外露椽头覆雪石板瓦瞭望屋顶与迎风军旗！
  const northGate = new THREE.Group();
  northGate.position.set(24.8, 0, 0.1);
  root.add(northGate);

  if (typeof H.createContactShadowDecal === 'function') {
    const ngShadow = H.createContactShadowDecal(tracker, { w: 4.6, d: 8.4, opacity: 0.38, y: 0.012 });
    ngShadow.position.set(24.8, 0.012, -0.4);
    root.add(ngShadow);
  }

  // 跨官道立体石拱门（绕 Y 轴旋转 90° 使拱洞朝向东西官道通行方向，跨度 4.5m 完全避让 walkBounds z ∈ [-2.4, 2.8]）
  const bastionArch = buildStoneArchAssembly({
    span: 4.5,
    springH: 2.95,
    depth: 1.55,
    pierW: 1.05,
    archThick: 0.56,
    voussoirCount: 11,
    stoneMat: carvedArchStoneMat,
    trimMat: dressedStoneMat,
    includeSpandrel: true,
  });
  bastionArch.rotation.y = Math.PI * 0.5;
  northGate.add(bastionArch);

  // 拱门下方收起的锻铁落闸齿（Portcullis）
  const portcullisBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.12, 4.35)), ironMat);
  portcullisBar.position.set(0, 4.52, 0);
  northGate.add(portcullisBar);
  for (let z = -1.75; z <= 1.75; z += 0.5) {
    const spike = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.012, 0.62, 6)), ironMat);
    spike.position.set(0, 4.24, z);
    northGate.add(spike);
  }

  // 拱门上方石砌城垛护墙（Crenellations）与木质斜撑悬挑栈道
  const wallWalkY = 6.18;
  const gateParapet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.3, 6.9)), dressedStoneMat);
  gateParapet.position.set(0, wallWalkY, 0);
  gateParapet.castShadow = true;
  northGate.add(gateParapet);

  // 北侧石砌主瞭望堡体（坐落于 z = -3.65，石墙厚重、带隅石、双层窄箭窗）
  const towerZ = -3.7;
  const towerBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.35, 6.2, 3.2)), weatheredStoneMat);
  towerBody.position.set(0.25, 3.1, towerZ);
  towerBody.castShadow = true;
  towerBody.receiveShadow = true;
  northGate.add(towerBody);

  // 堡体石基台与转角粗凿隅石
  const towerPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.65, 0.72, 3.5)), darkAshlarMat);
  towerPlinth.position.set(0.25, 0.36, towerZ);
  northGate.add(towerPlinth);
  for (let row = 0; row < 8; row++) {
    const qy = 1.05 + row * 0.62;
    const wShift = row % 2 === 0 ? 0.16 : 0.06;
    [[-1.44, -1.62], [-1.44, 1.62], [1.94, -1.62], [1.94, 1.62]].forEach(([cx, cz]) => {
      const q = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.42 + wShift, 0.34, 0.42 + (0.18 - wShift))),
        dressedStoneMat
      );
      q.position.set(cx, qy, towerZ + cz);
      northGate.add(q);
    });
  }
  // 堡体朝西官道一侧的双层立体箭窗（深凹石框 + 内部暖光）
  const slitDarkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.95 }));
  const slitGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffd599,
    emissive: 0xffa94d,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  }));
  [2.55, 4.55].forEach((sy) => {
    const sFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 1.06, 0.56)), dressedStoneMat);
    sFrame.position.set(-1.42, sy, towerZ);
    const sCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.82, 0.16)), slitDarkMat);
    sCore.position.set(-1.45, sy, towerZ);
    const sLight = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.12, 0.54)), slitGlowMat);
    sLight.rotation.y = -Math.PI * 0.5;
    sLight.position.set(-1.57, sy, towerZ);
    northGate.add(sFrame, sCore, sLight);
  });

  // 瞭望层：悬挑木质瞭望回廊（木斜撑承托 + 厚橡木护栏 + 瞭望柱 + 锻铁角码）
  const deckY = 6.22;
  const lookoutDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.15, 0.24, 4.05)), darkWoodMat);
  lookoutDeck.position.set(0.25, deckY, towerZ);
  lookoutDeck.castShadow = true;
  northGate.add(lookoutDeck);

  // 承托悬挑木楼层的 8 根 45° 厚重木质斜撑（朝西/朝南/朝北四面撑出）
  [-1.25, 1.25].forEach((off) => {
    addKneeBrace(northGate, -1.42, deckY - 0.08, towerZ + off, -1, 0, 1.05);
    addKneeBrace(northGate, 0.25 + off, deckY - 0.08, towerZ + 1.56, 0, 1, 1.05);
    addKneeBrace(northGate, 0.25 + off, deckY - 0.08, towerZ - 1.56, 0, -1, 1.05);
  });

  // 瞭望层护墙木板 + 4 根角柱 + 斜撑 + 铁包角
  const railH = 1.02;
  const railF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, railH, 3.85)), darkWoodMat);
  railF.position.set(-1.72, deckY + railH * 0.5, towerZ);
  const railB = railF.clone();
  railB.position.x = 2.22;
  const railS = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.96, railH, 0.16)), darkWoodMat);
  railS.position.set(0.25, deckY + railH * 0.5, towerZ + 1.88);
  const railN = railS.clone();
  railN.position.z = towerZ - 1.88;
  northGate.add(railF, railB, railS, railN);

  const loCorners = [
    [-1.72, towerZ - 1.88], [-1.72, towerZ + 1.88],
    [2.22, towerZ - 1.88], [2.22, towerZ + 1.88],
  ];
  loCorners.forEach(([lx, lz]) => {
    const lp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 2.38, 0.22)), timberPostMat);
    lp.position.set(lx, deckY + 1.24, lz);
    lp.castShadow = true;
    const lClamp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.14, 0.26)), ironMat);
    lClamp.position.set(lx, deckY + 2.22, lz);
    northGate.add(lp, lClamp);
  });
  addKneeBrace(northGate, -1.72, deckY + 2.32, towerZ + 1.88, 0, -1, 0.68);
  addKneeBrace(northGate, -1.72, deckY + 2.32, towerZ - 1.88, 0, 1, 0.68);
  addKneeBrace(northGate, -1.72, deckY + 2.32, towerZ + 1.88, 1, 0, 0.68);

  // 瞭望层木质斜撑屋顶（陡坡覆雪石板瓦 + 11 根外露椽头 + 山花桁架 + 脊顶铁风标）
  const bastionRoof = buildAlpineSlateRoof({
    width: 4.35,
    depth: 4.15,
    pitch: 0.54,
    eaveY: deckY + 2.38,
    rafterCount: 11,
    overhangX: 0.5,
    overhangZ: 0.52,
    includeGableTruss: true,
  });
  bastionRoof.group.position.set(0.25, 0, towerZ);
  northGate.add(bastionRoof.group);

  // 拱门通道顶部延伸遮雪木檐（同样带外露椽头与覆雪石板瓦）
  const gateWalkRoof = buildAlpineSlateRoof({
    width: 5.1,
    depth: 2.1,
    pitch: 0.44,
    eaveY: wallWalkY + 1.55,
    rafterCount: 9,
    overhangX: 0.35,
    overhangZ: 0.35,
    includeGableTruss: true,
  });
  gateWalkRoof.group.rotation.y = Math.PI * 0.5;
  gateWalkRoof.group.position.set(0, 0, 0.72);
  northGate.add(gateWalkRoof.group);
  // 拱门桥廊木立柱与斜撑
  [-1.55, 2.85].forEach((gz) => {
    [-0.72, 0.72].forEach((gx) => {
      const gp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 1.56, 0.18)), timberPostMat);
      gp.position.set(gx, wallWalkY + 0.85, gz);
      northGate.add(gp);
    });
    addKneeBrace(northGate, -0.72, wallWalkY + 1.48, gz, 0, gz < 0 ? 1 : -1, 0.58);
  });

  // 瞭望层暖光哨兵火盆灯光
  const watchLanternMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffb347,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  }));
  const watchLantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.14, 0.38, 8)), watchLanternMat);
  watchLantern.position.set(-1.35, deckY + 1.65, towerZ);
  const watchHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffc66e,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  watchHalo.position.set(-1.35, deckY + 1.65, towerZ);
  watchHalo.scale.set(2.2, 2.2, 1);
  northGate.add(watchLantern, watchHalo);

  // 北境边防哨门澄岚水镇织锦主旗（H.createHeraldicBannerMesh · banner_chenglan_town 1:2 零拉伸）与拱门招牌匾额
  const bannerPole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 1.16, 8)), ironMat);
  bannerPole.rotation.z = Math.PI * 0.5;
  bannerPole.position.set(-1.44, 5.45, towerZ + 0.65);
  const northBanner = typeof H.createHeraldicBannerMesh === 'function'
    ? H.createHeraldicBannerMesh(tracker, {
        textureKey: 'banner_chenglan_town',
        width: 1.00,
        height: 2.00,
        hemStyle: 'straight',
        pleats: 3,
        foldDepth: 0.06,
        withRod: true,
        withFringe: false,
        withBrackets: true,
        goldColor: 0xe5c16c,
        anchor: 'top',
      })
    : new THREE.Group();
  northBanner.position.set(-2.05, 5.42, towerZ + 0.65);
  northBanner.rotation.y = -Math.PI * 0.5;
  const northGatePlaque = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.12, 0.48, 2.35)),
    [
      timberPostMat,
      tracker.mat(new THREE.MeshStandardMaterial({ map: makeSignPlaqueTex('北境哨门 · 往北风堡 →', '#20324c'), roughness: 0.68 })),
      timberPostMat, timberPostMat, timberPostMat, timberPostMat,
    ]
  );
  northGatePlaque.position.set(-0.88, 5.82, 0);
  northGate.add(bannerPole, northBanner, northGatePlaque);

  // 1.10 左侧南来/岔道石界墩群（升级带压顶石与铁箍，呼应 town / market / graveyard_manor / manor_escape_night）
  const southCairn = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.28, 0.4, 1.38, 10)), carvedArchStoneMat);
  southCairn.position.set(-24.2, 0.69, 2.2);
  const southCairnCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.34, 0.24, 10)), snowCapMat);
  southCairnCap.position.set(-24.2, 1.46, 2.2);
  root.add(southCairn, southCairnCap);

  // 王都大道双石界门柱（加阶梯底座、线脚柱帽与铁火炬托）
  [-0.95, 0.85].forEach((cz) => {
    const mpBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.7, 0.3, 0.7)), carvedDarkPlinthMat);
    mpBase.position.set(-24.4, 0.15, cz);
    const mp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.5, 2.1, 0.5)), carvedArchStoneMat);
    mp.position.set(-24.4, 1.3, cz);
    mp.castShadow = true;
    const mpCollar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 0.14, 0.58)), dressedStoneMat);
    mpCollar.position.set(-24.4, 2.36, cz);
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.42, 0.36, 4)), snowCapMat);
    cap.rotation.y = Math.PI * 0.25;
    cap.position.set(-24.4, 2.6, cz);
    root.add(mpBase, mp, mpCollar, cap);
  });
  const westStele = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 2.05, 0.28)), carvedArchStoneMat);
  westStele.position.set(-20.2, 1.02, -3.5);
  westStele.rotation.z = -0.05;
  const escapePost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 2.35, 10)), timberPostMat);
  escapePost.position.set(-24.1, 1.17, -2.85);
  const escapeCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.15, 0.16, 4)), ironMat);
  escapeCap.rotation.y = Math.PI * 0.25;
  escapeCap.position.set(-24.1, 2.42, -2.85);
  const escapeHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.018, 6, 12)), ironMat);
  escapeHoop.rotation.x = Math.PI * 0.5;
  escapeHoop.position.set(-24.1, 2.18, -2.85);
  const westBoard = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(1.75, 0.34, 0.07)),
    [
      timberPostMat, timberPostMat, timberPostMat, timberPostMat,
      tracker.mat(new THREE.MeshStandardMaterial({ map: makeSignPlaqueTex('← 利维莫尔 · 王都 · 西林'), roughness: 0.74 })),
      timberPostMat,
    ]
  );
  westBoard.position.set(-23.6, 2.05, -2.75);
  westBoard.rotation.y = 0.24;
  root.add(westStele, escapePost, escapeCap, escapeHoop, westBoard);

  // 1.11 道路两侧阿尔卑斯矮石墙（压顶石 + 间隔石墩 + 顶面覆雪）与铁箍立柱帽木栅栏
  const wallGroup = new THREE.Group();
  root.add(wallGroup);

  function addDwarfStoneWall(x1, x2, z, seed) {
    const len = x2 - x1;
    if (len < 1.2) return;
    const cx = (x1 + x2) * 0.5;
    const wallH = 0.74;
    const wallD = 0.48;
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, wallH, wallD)), weatheredStoneMat);
    body.position.set(cx, wallH * 0.5, z);
    body.castShadow = true;
    body.receiveShadow = true;
    // 挑檐压顶石板（Coping Slabs）
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.14, 0.12, wallD + 0.16)), dressedStoneMat);
    coping.position.set(cx, wallH + 0.06, z);
    coping.receiveShadow = true;
    // 墙顶自然起伏积雪带
    const swGeo = tracker.geo(new THREE.BoxGeometry(len + 0.04, 0.13, wallD + 0.06, Math.max(4, Math.round(len * 2)), 1, 2));
    const swPos = swGeo.attributes.position;
    for (let i = 0; i < swPos.count; i++) {
      if (swPos.getY(i) > 0) {
        const vx = swPos.getX(i);
        swPos.setY(i, swPos.getY(i) + Math.sin(vx * 1.6 + seed) * 0.045 + Math.cos(vx * 0.7 - seed) * 0.025);
      }
    }
    swGeo.computeVertexNormals();
    const snowTop = new THREE.Mesh(swGeo, snowCapMat);
    snowTop.position.set(cx, wallH + 0.16, z);
    wallGroup.add(body, coping, snowTop);

    // 两端与中段石砌端墩（带四角锥顶石）
    const pierCount = Math.max(2, Math.floor(len / 4.2) + 1);
    for (let i = 0; i < pierCount; i++) {
      const px = x1 + (i / (pierCount - 1)) * len;
      const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, wallH + 0.34, 0.66)), carvedDarkPlinthMat);
      pier.position.set(px, (wallH + 0.34) * 0.5, z);
      pier.castShadow = true;
      const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.12, 0.74)), dressedStoneMat);
      pCap.position.set(px, wallH + 0.38, z);
      const pPyr = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.36, 0.22, 4)), snowCapMat);
      pPyr.rotation.y = Math.PI * 0.25;
      pPyr.position.set(px, wallH + 0.54, z);
      wallGroup.add(pier, pCap, pPyr);
    }
  }

  // 北侧路缘石墙段（避让澄岚岔口、里程碑亭、分岔路牌、雪堆、茶棚、拴马桩与停放手推车）
  addDwarfStoneWall(-23.2, -16.8, -3.48, 1.2);
  addDwarfStoneWall(-6.1, -4.3, -4.35, 2.5);
  addDwarfStoneWall(16.8, 21.8, -3.65, 3.8);
  // 南侧仅保留左右远翼矮石墙段（中央前景 x ∈ [-5.8, +5.8] 彻底清空，绝不遮挡主角双靴与火坑！）
  addDwarfStoneWall(-22.5, -13.2, 3.82, 4.4);
  addDwarfStoneWall(12.6, 21.8, 3.82, 6.3);

  // 1.12 沿线带立柱帽与锻铁箍的阿尔卑斯双横栏木栅栏
  const fenceGroup = new THREE.Group();
  root.add(fenceGroup);
  const fenceRng = makeRng(77421);

  function addTimberFenceRun(x1, x2, z) {
    const len = x2 - x1;
    if (len < 1.4) return;
    const steps = Math.max(2, Math.round(len / 2.6));
    const xs = [];
    for (let i = 0; i <= steps; i++) {
      xs.push(x1 + (i / steps) * len);
    }
    xs.forEach((fx) => {
      const h = 1.06 + (fenceRng() - 0.5) * 0.08;
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.095, h, 8)), timberPostMat);
      post.position.set(fx, h * 0.5, z);
      post.rotation.set((fenceRng() - 0.5) * 0.04, fenceRng() * 2, (fenceRng() - 0.5) * 0.04);
      post.castShadow = true;

      // 立柱雕木/铁皮方锥帽（Post Cap）+ 顶雪微点
      const capRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.055, 0.22)), darkWoodMat);
      capRim.position.set(fx, h + 0.02, z);
      const capTop = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.15, 0.13, 4)), ironMat);
      capTop.rotation.y = Math.PI * 0.25;
      capTop.position.set(fx, h + 0.1, z);
      const capSnow = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.085, 8, 6)), snowCapMat);
      capSnow.scale.set(1.25, 0.45, 1.25);
      capSnow.position.set(fx, h + 0.15, z);

      // 双道锻铁防裂包箍（Iron Hoops）
      const hoopTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.088, 0.017, 6, 14)), ironMat);
      hoopTop.rotation.x = Math.PI * 0.5;
      hoopTop.position.set(fx, h - 0.14, z);
      const hoopMid = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.016, 6, 14)), ironMat);
      hoopMid.rotation.x = Math.PI * 0.5;
      hoopMid.position.set(fx, h * 0.46, z);

      fenceGroup.add(post, capRim, capTop, capSnow, hoopTop, hoopMid);
    });

    // 上下双道实木横栏 + 上栏覆雪条
    for (let i = 0; i < xs.length - 1; i++) {
      const segLen = xs[i + 1] - xs[i];
      const mx = (xs[i] + xs[i + 1]) * 0.5;
      const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segLen, 0.085, 0.065)), warmWoodMat);
      railTop.position.set(mx, 0.84, z);
      railTop.castShadow = true;
      const railBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segLen, 0.075, 0.06)), darkWoodMat);
      railBot.position.set(mx, 0.44, z);
      const railSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segLen - 0.18, 0.05, 0.072)), snowCapMat);
      railSnow.position.set(mx, 0.905, z);
      fenceGroup.add(railTop, railBot, railSnow);
    }
  }

  // （南侧护栏已由 near.js 统一布置于外翼 |x| > 5.8，北侧矮石墙已完整界定路缘，严杜绝平行双层穿模）

  // 1.13 冬日霜桦林与覆雪针叶松（严禁亮春绿！统一覆雪雪松 + 白皮银霜/霜金冬桦）
  const trees = [];
  const treeSpecs = [
    [-28.5, -5.8, 'snowPine', 1.25, 11],
    [-23.5, -6.2, 'winterBirchGold', 1.04, 12],
    [-19.2, -7.4, 'snowPine', 1.28, 13],
    [-16.4, -5.8, 'winterBirchFrost', 1.00, 14],
    [-12.2, -7.2, 'winterBirchGold', 1.08, 15],
    [-10.4, -9.8, 'snowPine', 1.28, 16],
    [-5.6, -7.6, 'winterBirchFrost', 0.98, 17],
    [1.8, -10.8, 'winterBirchGold', 0.96, 18],
    [2.8, -13.2, 'snowPine', 1.05, 19],
    [13.4, -9.2, 'snowPine', 1.15, 20],
    [15.4, -7.4, 'winterBirchFrost', 1.02, 21],
    [17.8, -8.2, 'snowPine', 1.26, 22],
    [20.6, -6.4, 'winterBirchGold', 1.00, 23],
    [24.2, -8.2, 'snowPine', 1.28, 24],
    [29.2, -5.8, 'snowPine', 1.24, 25],
    [-26.2, 6.2, 'winterBirchFrost', 0.90, 26],
    [16.8, 6.4, 'snowPine', 0.94, 27],
    [26.5, 5.8, 'winterBirchGold', 0.92, 28],
  ];
  const birchBarkMap = worldTex?.bark?.('birch') || null;
  treeSpecs.forEach(([tx, tz, style, scale, seed]) => {
    const isWinterBirch = style === 'winterBirchFrost' || style === 'winterBirchGold';
    const baseStyle = isWinterBirch ? 'frost' : style;
    const t = H.createStylizedTree(tracker, { style: baseStyle, scale, seed });
    if (isWinterBirch) {
      // 保留银白桦树干肌理，搭配冰银/淡霜金冬日枝冠（彻底杜绝春绿）
      const leafTint = style === 'winterBirchGold' ? 0xfbf0d8 : 0xf2f8ff;
      t.group.traverse((obj) => {
        if (!obj || !obj.isMesh || !obj.material) return;
        if (obj.isInstancedMesh) {
          obj.material.color.setHex(leafTint);
        } else {
          if (birchBarkMap) obj.material.map = birchBarkMap;
          obj.material.color.setHex(0xf4f7fb);
        }
      });
    }
    t.group.position.set(tx, 0, tz);
    root.add(t.group);
    trees.push(t);
  });

  // 专属冬日枯苇与冰霜芒草贴图（严禁亮黄春花！）
  const winterReedTex = makeCanvasTex(256, 256, (c, w, h) => {
    const rRng = makeRng(88421);
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) {
      const frac = i / 29;
      const bx = 22 + frac * 212 + (rRng() - 0.5) * 14;
      const arch = (bx - 128) * (0.34 + rRng() * 0.28) + (rRng() - 0.5) * 32;
      const tipX = Math.max(10, Math.min(246, bx + arch));
      const tipY = 34 + rRng() * 112;
      const cpX = (bx + tipX) * 0.5 + (rRng() - 0.5) * 18;
      const cpY = (254 + tipY) * 0.48;
      const grad = c.createLinearGradient(bx, h, tipX, tipY);
      grad.addColorStop(0.0, '#4f4940');
      grad.addColorStop(0.45, i % 3 === 0 ? '#857d70' : '#9c9588');
      grad.addColorStop(0.82, '#cbd5e1');
      grad.addColorStop(1.0, '#eef6ff');
      c.strokeStyle = grad;
      c.lineWidth = 3.6 + rRng() * 3.8;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(bx, h);
      c.quadraticCurveTo(cpX, cpY, tipX, tipY);
      c.stroke();
      // 穗尖银白结霜穗绒（零黄花）
      if (i % 3 === 0) {
        c.fillStyle = i % 6 === 0 ? 'rgba(232,244,255,0.88)' : 'rgba(218,224,232,0.82)';
        c.beginPath();
        c.ellipse(tipX, tipY + 4, 4.5 + rRng() * 3, 9 + rRng() * 5, (tipX - bx) * 0.008, 0, Math.PI * 2);
        c.fill();
      }
    }
  }, { repeat: false, srgb: true }).tex;

  // 冬日冰霜枯苇与冻雪芒草丛（严格排除里程碑亭台阶、茶棚、南缘石墙护栏与全部道具占地）
  const frostMeadow = H.createWildflowerMeadow(tracker, {
    minX: -32,
    maxX: 32,
    minZ: -11,
    maxZ: 6.5,
    count: 460,
    grassColor: 0x7b7568,
    flowerColors: [0xe2e8f0, 0xcbd5e1, 0xd8dee9, 0xdbeafe],
    glowStrength: 0.0,
    excludePath: (x, z) => (
      (z > -3.4 && z < 4.55) ||
      (Math.abs(x + 1.5) < 3.1 && z < -1.8) ||
      (x > 0.8 && x < 16.8 && z > -8.2 && z < -1.4) ||
      (x > -17.4 && x < -4.4 && z > -6.8 && z < -1.8) ||
      (z > -4.8 && z < -2.6 && (x < -16.0 || x > 16.0)) ||
      (Math.hypot(x - 4.25, z - 1.25) < 2.2) ||
      (x > 21.5 && z > -6.8 && z < 3.8)
    ),
  });
  frostMeadow.group.traverse((obj) => {
    if (obj && obj.isMesh && obj.material) {
      obj.material.map = winterReedTex;
      obj.material.needsUpdate = true;
    }
  });
  root.add(frostMeadow.group);

  // =========================================================================
  // PASS 2 · 再精细化（匠作道具、细腻路缘鹅卵石、积雪枕、手推车、柴火与雪堆）
  // =========================================================================
  const propRng = makeRng(202608);
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  // 2.1 InstancedMesh：128 块圆润覆霜官道石路牙与散落砾石（高细分圆滑石块 + PBR 法线，告别多面体硬棱）
  const curbGeo = tracker.geo(new THREE.IcosahedronGeometry(0.24, 2));
  const cPos = curbGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const vx = cPos.getX(i);
    const vy = cPos.getY(i);
    const vz = cPos.getZ(i);
    const bump = 1.0 + Math.sin(vx * 9.0 + vy * 7.0) * 0.1 + Math.cos(vz * 8.0) * 0.08;
    cPos.setXYZ(i, vx * bump, vy * 0.72 * bump, vz * bump);
  }
  curbGeo.computeVertexNormals();
  const curbMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.04,
  }, 'cobble', { rx: 1, ry: 1, normalScale: 0.9 })));
  const curbCount = 128;
  const curbMesh = new THREE.InstancedMesh(curbGeo, curbMat, curbCount);
  let cIdx = 0;
  for (let i = 0; i < curbCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = -29 + (i / curbCount) * 58 + (propRng() - 0.5) * 0.9;
    let z = side < 0
      ? (Math.abs(x + 1.5) < 2.4 ? -5.8 - propRng() * 3.0 : -2.85 - propRng() * 0.65)
      : (3.22 + propRng() * 1.48);
    // 避让茶棚石基、里程碑亭台阶与澄岚牌坊通道
    if (side < 0 && ((x > 2.4 && x < 10.6) || (x > -10.8 && x < -6.1))) {
      z = 3.32 + propRng() * 1.38;
    }
    dummy.position.set(x, 0.05 + propRng() * 0.07, z);
    dummy.rotation.set(propRng() * 1.4, propRng() * 3.14, propRng() * 1.4);
    dummy.scale.set(0.75 + propRng() * 0.95, 0.42 + propRng() * 0.42, 0.7 + propRng() * 0.8);
    dummy.updateMatrix();
    curbMesh.setMatrixAt(cIdx, dummy.matrix);
    const v = 0.56 + propRng() * 0.24;
    tmpCol.setRGB(v, v + 0.03, v + 0.09);
    curbMesh.setColorAt(cIdx, tmpCol);
    cIdx++;
  }
  curbMesh.instanceMatrix.needsUpdate = true;
  if (curbMesh.instanceColor) curbMesh.instanceColor.needsUpdate = true;
  root.add(curbMesh);

  // 2.2 InstancedMesh：风蚀起伏自然雪垄（替代圆滑荷包蛋球体 + 严格禁区排除）
  const snowMoundGeo = tracker.geo(new THREE.IcosahedronGeometry(0.46, 3));
  const smPos = snowMoundGeo.attributes.position;
  for (let i = 0; i < smPos.count; i++) {
    const vx = smPos.getX(i);
    const vy = smPos.getY(i);
    const vz = smPos.getZ(i);
    const ridge = Math.sin(vx * 5.2 + vz * 3.1) * 0.065 + Math.cos(vx * 2.8 - vz * 6.4) * 0.045;
    const windSkew = vx * 0.14;
    const ny = vy < 0 ? vy * 0.18 : Math.pow(Math.max(0, vy / 0.46), 1.25) * 0.46 + ridge * Math.max(0, vy / 0.46);
    smPos.setXYZ(i, vx * 1.18 + windSkew * Math.max(0, vy), ny, vz * 0.92 + ridge * 0.35);
  }
  snowMoundGeo.computeVertexNormals();

  function isExcludedSnowbank(x, z) {
    // 1. 中央澄岚谷道视廊与牌坊通道
    if (x > -4.6 && x < 1.6 && z < 4.2) return true;
    // 2. 驿站茶棚全占地
    if (x > 2.0 && x < 11.0 && z > -8.0 && z < -1.5) return true;
    // 3. 里程碑亭全占地
    if (x > -11.2 && x < -5.8 && z > -6.5 && z < -2.0) return true;
    // 4. 中央前景道路与开放区
    if (z > -3.4 && z < 4.15) return true;
    if (Math.abs(x) < 5.6 && z > 3.2 && z < 4.6) return true;
    // 5. 所有核心道具 1.8m 洁净缓冲区
    if (Math.hypot(x + 5.55, z + 3.05) < 1.85) return true; // 分岔路牌
    if (Math.hypot(x - 1.75, z + 2.85) < 1.85) return true; // 露天茶桌
    if (Math.hypot(x - 4.25, z - 1.25) < 2.05) return true; // 余烬篝火坑
    if (Math.hypot(x + 12.05, z + 4.35) < 2.0) return true; // 驿务木榜
    if (Math.hypot(x - 14.85, z + 3.85) < 2.1) return true; // 手推车
    if (Math.hypot(x - 11.8, z + 3.2) < 2.0) return true;   // 拴马桩
    if (Math.hypot(x - 12.2, z + 5.55) < 2.0) return true;  // 柴火垛
    if (Math.hypot(x + 14.2, z + 2.85) < 3.2) return true;  // 眷寒渔大雪堆
    if (x > 21.5 && z > -6.5 && z < 3.8) return true;       // 北境哨门
    return false;
  }

  const moundPlacements = [];
  for (let attempt = 0; attempt < 260 && moundPlacements.length < 38; attempt++) {
    const isFront = attempt % 3 === 0;
    const x = -28 + propRng() * 56;
    const z = isFront ? (4.35 + propRng() * 2.4) : (-4.2 - propRng() * 5.6);
    if (isExcludedSnowbank(x, z)) continue;
    moundPlacements.push({
      x,
      z,
      ry: (propRng() - 0.5) * 0.7,
      sx: 1.35 + propRng() * 1.45,
      sy: 0.22 + propRng() * 0.22,
      sz: 0.95 + propRng() * 0.95,
    });
  }
  const moundMesh = new THREE.InstancedMesh(snowMoundGeo, snowCapMat, Math.max(1, moundPlacements.length));
  for (let i = 0; i < moundPlacements.length; i++) {
    const mp = moundPlacements[i];
    dummy.position.set(mp.x, 0.01, mp.z);
    dummy.rotation.set(0, mp.ry, 0);
    dummy.scale.set(mp.sx, mp.sy, mp.sz);
    dummy.updateMatrix();
    moundMesh.setMatrixAt(i, dummy.matrix);
  }
  moundMesh.count = moundPlacements.length;
  moundMesh.instanceMatrix.needsUpdate = true;
  root.add(moundMesh);

  // 2.3 InstancedMesh：檐下透亮冰凌（严格避让茶棚「北风歇脚茶棚」招牌与牌坊「澄岚谷道」金匾宽度！）
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.042, 0.42, 6));
  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdbf0ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.16,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
  }));
  const iciclePoints = [];
  // 茶棚左右两翼檐口（严避招牌中心 x ∈ [4.95, 8.05]）
  for (let i = 0; i < 8; i++) {
    iciclePoints.push([2.65 + (i / 7) * 2.15, 3.48 - (i % 3) * 0.03, -1.98]);
  }
  for (let i = 0; i < 8; i++) {
    iciclePoints.push([8.20 + (i / 7) * 2.15, 3.48 - (i % 3) * 0.03, -1.98]);
  }
  // 澄岚牌坊左右两翼檐口（严避「澄岚谷道」匾额 x ∈ [-2.85, -0.15]）
  for (let i = 0; i < 4; i++) {
    iciclePoints.push([-4.12 + (i / 3) * 1.15, 4.72, -3.72]);
  }
  for (let i = 0; i < 4; i++) {
    iciclePoints.push([-0.05 + (i / 3) * 1.15, 4.72, -3.72]);
  }
  // 里程碑亭檐口
  for (let i = 0; i < 10; i++) {
    iciclePoints.push([-8.5 - 1.6 + (i / 9) * 3.2, 3.88, -2.82]);
  }
  // 北境边防石堡瞭望檐口
  for (let i = 0; i < 8; i++) {
    iciclePoints.push([22.55, 8.45, -3.7 - 1.9 + (i / 7) * 3.8]);
  }
  const icicleMesh = new THREE.InstancedMesh(icicleGeo, icicleMat, iciclePoints.length);
  for (let i = 0; i < iciclePoints.length; i++) {
    const [ix, iy, iz] = iciclePoints[i];
    dummy.position.set(ix, iy, iz);
    dummy.rotation.set(Math.PI, 0, 0);
    dummy.scale.set(0.75 + propRng() * 0.42, 0.62 + propRng() * 0.85, 0.75 + propRng() * 0.42);
    dummy.updateMatrix();
    icicleMesh.setMatrixAt(i, dummy.matrix);
  }
  icicleMesh.instanceMatrix.needsUpdate = true;
  root.add(icicleMesh);

  // 2.3b InstancedMesh：42 根散落冬日覆霜枯枝
  const twigGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.036, 0.72, 6));
  const twigMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.92 }));
  const twigCount = 42;
  const twigInst = new THREE.InstancedMesh(twigGeo, twigMat, twigCount);
  for (let i = 0; i < twigCount; i++) {
    const isFront = i % 3 === 0;
    const tx = -26 + propRng() * 52;
    const tz = isFront ? (3.5 + propRng() * 2.4) : (-3.3 - propRng() * 5.2);
    dummy.position.set(tx, 0.05, tz);
    dummy.rotation.set(Math.PI * 0.5 + (propRng() - 0.5) * 0.25, propRng() * Math.PI, (propRng() - 0.5) * 0.2);
    dummy.scale.set(1, 0.65 + propRng() * 0.85, 1);
    dummy.updateMatrix();
    twigInst.setMatrixAt(i, dummy.matrix);
  }
  twigInst.instanceMatrix.needsUpdate = true;
  root.add(twigInst);

  // 2.5 旅人半覆雪木手推车与行囊（东侧驿站空场 x: 14.85, z: -3.85，彻底解除三物堆叠）
  const cartGroup = new THREE.Group();
  cartGroup.position.set(14.85, 0, -3.85);
  cartGroup.rotation.y = -0.35;
  root.add(cartGroup);

  const cartBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.22, 1.05)), warmWoodMat);
  cartBed.position.y = 0.62;
  cartBed.rotation.z = -0.1;
  const cartSideF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.75, 0.42, 0.08)), darkWoodMat);
  cartSideF.position.set(0, 0.88, 0.5);
  cartSideF.rotation.z = -0.1;
  const cartSideB = cartSideF.clone();
  cartSideB.position.z = -0.5;
  [-0.58, 0.58].forEach((wz) => {
    const wheelRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.46, 0.055, 8, 18)), darkWoodMat);
    wheelRim.position.set(-0.22, 0.48, wz);
    const ironTire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.505, 0.018, 6, 18)), ironMat);
    ironTire.position.set(-0.22, 0.48, wz);
    const hub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 10)), ironMat);
    hub.rotation.x = Math.PI * 0.5;
    hub.position.set(-0.22, 0.48, wz);
    cartGroup.add(wheelRim, ironTire, hub);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.04, 0.04)), timberPostMat);
      spoke.position.set(-0.22, 0.48, wz);
      spoke.rotation.z = (s / 4) * Math.PI;
      cartGroup.add(spoke);
    }
  });
  [-0.36, 0.36].forEach((hz) => {
    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.15, 0.07, 0.07)), timberPostMat);
    shaft.position.set(1.25, 0.46, hz);
    shaft.rotation.z = -0.22;
    cartGroup.add(shaft);
  });
  const trunkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3622, roughness: 0.72 }));
  const trunk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.44, 0.52)), trunkMat);
  trunk.position.set(-0.25, 0.96, 0.02);
  const sack = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(0.32, 12, 10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc2b296, roughness: 0.95 }))
  );
  sack.scale.set(1.2, 0.85, 0.95);
  sack.position.set(0.36, 0.94, -0.05);
  const cartSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.08, 0.54)), snowCapMat);
  cartSnow.position.set(-0.25, 1.2, 0.02);
  cartGroup.add(cartBed, cartSideF, cartSideB, trunk, sack, cartSnow);

  // 2.6 驿站东侧柴火垛与箍铁橡木桶（东移至 x: 11.95, z: -5.45，劈柴墩严守茶棚东墙与檐口之外！）
  const woodpileGroup = new THREE.Group();
  woodpileGroup.position.set(11.95, 0, -5.45);
  root.add(woodpileGroup);
  const logGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.09, 0.88, 8));
  const logMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    color: 0x6b472d,
    roughness: 0.88,
  }, 'walnut', { rx: 1, ry: 2, normalScale: 0.8 })));
  const logInst = new THREE.InstancedMesh(logGeo, logMat, 24);
  let li = 0;
  for (let row = 0; row < 4; row++) {
    const cols = 7 - row;
    for (let col = 0; col < cols && li < 24; col++) {
      dummy.position.set((col - (cols - 1) * 0.5) * 0.19, 0.1 + row * 0.155, 0);
      dummy.rotation.set(Math.PI * 0.5, 0, (propRng() - 0.5) * 0.08);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      logInst.setMatrixAt(li++, dummy.matrix);
    }
  }
  logInst.count = li;
  logInst.instanceMatrix.needsUpdate = true;
  const pileSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.1, 0.1, 0.82)), snowCapMat);
  pileSnow.position.set(0, 0.68, 0);
  const barrel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.3, 0.78, 12)), darkWoodMat);
  barrel.position.set(1.05, 0.39, 0.25);
  [0.2, 0.6].forEach((hy) => {
    const bh = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.325, 0.018, 6, 16)), ironMat);
    bh.rotation.x = Math.PI * 0.5;
    bh.position.set(1.05, hy, 0.25);
    woodpileGroup.add(bh);
  });
  const barrelIce = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.3, 12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.18, metalness: 0.1 }))
  );
  barrelIce.rotation.x = -Math.PI * 0.5;
  barrelIce.position.set(1.05, 0.79, 0.25);
  const chopStump = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.54, 10)), timberPostMat);
  chopStump.position.set(-0.95, 0.27, 0.42);
  const axeHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.028, 0.62, 6)), warmWoodMat);
  axeHandle.position.set(-0.85, 0.76, 0.44);
  axeHandle.rotation.z = -0.58;
  const axeBlade = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.14, 0.035)), ironMat);
  axeBlade.position.set(-1.02, 0.58, 0.44);
  axeBlade.rotation.z = 0.28;
  woodpileGroup.add(logInst, pileSnow, barrel, barrelIce, chopStump, axeHandle, axeBlade);

  // 2.7 驿站茶桌、粗陶茶壶、茶杯、烤麦饼篮与油纸包
  const teaTable = new THREE.Group();
  teaTable.position.set(-1.35, 0.36, 0.52);
  teahouse.add(teaTable);
  const tblTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.1, 0.96)), warmWoodMat);
  tblTop.position.y = 0.76;
  tblTop.castShadow = true;
  teaTable.add(tblTop);
  [[-0.78, -0.36], [0.78, -0.36], [-0.78, 0.36], [0.78, 0.36]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.1, 0.76, 0.1)), timberPostMat);
    leg.position.set(lx, 0.38, lz);
    teaTable.add(leg);
  });
  // P1-1 升级：雪瓷热茶壶杯组（H.createTeaServiceSet）+ 烤麦饼篮 + 麻绳腊封油纸包
  const interiorTeaService = typeof H.createTeaServiceSet === 'function'
    ? H.createTeaServiceSet(tracker, {
      scale: 0.90,
      includeStand: false,
      cups: 2,
      laceDoily: true,
      withSteam: true,
      porcelainColor: 0xf7fbff,
      goldColor: 0xdcb45c,
      accentBlue: 0x1658eb,
    })
    : null;
  if (interiorTeaService) {
    interiorTeaService.position.set(-0.34, 0.815, 0.02);
    interiorTeaService.rotation.y = 0.18;
    teaTable.add(interiorTeaService);
  }
  const basket = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.24, 0.18, 0.11, 12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb68b52, roughness: 0.9 }))
  );
  basket.position.set(0.32, 0.86, -0.05);
  for (let b = 0; b < 4; b++) {
    const cake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.08, 0.045, 10)), biscuitMat);
    cake.position.set(0.26 + (b % 2) * 0.12, 0.93 + Math.floor(b / 2) * 0.035, -0.09 + Math.floor(b / 2) * 0.08);
    teaTable.add(cake);
  }
  // 十字麻绳捆扎腊封油纸包（告别平板纸盒）
  const oilPackGroup = new THREE.Group();
  oilPackGroup.position.set(0.66, 0.815, 0.20);
  oilPackGroup.rotation.y = 0.35;
  const parcelPaperMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd8bd92, roughness: 0.86 }));
  const twineMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b4c2e, roughness: 0.92 }));
  const waxSealMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.42 }));
  const parcelBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.11, 0.20)), parcelPaperMat);
  parcelBody.position.y = 0.055;
  const parcelFoldL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.025, 0.085, 0.16)), parcelPaperMat);
  parcelFoldL.position.set(-0.142, 0.052, 0);
  const parcelFoldR = parcelFoldL.clone();
  parcelFoldR.position.x = 0.142;
  const twineX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.295, 0.124, 0.016)), twineMat);
  twineX.position.y = 0.058;
  const twineZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.016, 0.124, 0.215)), twineMat);
  twineZ.position.y = 0.058;
  const bowL = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12)), twineMat);
  bowL.position.set(-0.024, 0.128, 0);
  bowL.rotation.set(0.55, 0.2, 0.4);
  const bowR = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.007, 6, 12)), twineMat);
  bowR.position.set(0.024, 0.128, 0);
  bowR.rotation.set(0.55, -0.2, -0.4);
  const waxSeal = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 10)), waxSealMat);
  waxSeal.position.set(0, 0.122, 0);
  oilPackGroup.add(parcelBody, parcelFoldL, parcelFoldR, twineX, twineZ, bowL, bowR, waxSeal);
  teaTable.add(basket, oilPackGroup);

  // 2.8 路旁洁白松软完整大雪堆（x: -14.2, z: -2.85，供写下「眷寒渔」三字墨名）
  const snowDriftGroup = new THREE.Group();
  snowDriftGroup.position.set(-14.2, 0, -2.85);
  root.add(snowDriftGroup);

  const driftMain = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(1.95, 24, 18)), snowCapMat);
  driftMain.scale.set(1.38, 0.44, 0.95);
  driftMain.position.set(0, 0.22, 0);
  driftMain.receiveShadow = true;
  const driftSubL = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(1.15, 18, 14)), snowCapMat);
  driftSubL.scale.set(1.2, 0.38, 0.9);
  driftSubL.position.set(-1.55, 0.12, 0.25);
  const driftSubR = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(1.05, 18, 14)), snowCapMat);
  driftSubR.scale.set(1.15, 0.35, 0.85);
  driftSubR.position.set(1.58, 0.1, 0.18);
  const birchTwig = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.018, 0.032, 1.05, 6)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd8e0ea, roughness: 0.82 }))
  );
  birchTwig.position.set(1.42, 0.56, 0.58);
  birchTwig.rotation.set(0.18, 0.2, -0.34);
  snowDriftGroup.add(driftMain, driftSubL, driftSubR, birchTwig);

  const snowInkMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMap: { value: snowCalligraphyTex },
      uProgress: { value: 0.0 },
      uTime: { value: 0.0 },
      uShimmer: { value: 0.0 },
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
      uniform float uProgress;
      uniform float uTime;
      uniform float uShimmer;
      varying vec2 vUv;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float reveal = smoothstep(vUv.x - 0.08, vUv.x + 0.04, uProgress * 1.12);
        float spark = 0.82 + 0.18 * sin(vUv.x * 26.0 + vUv.y * 18.0 - uTime * 4.5);
        vec3 col = tex.rgb * (1.05 + uShimmer * 0.55) * spark;
        float alpha = tex.a * reveal;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const snowInkGeo = tracker.geo(new THREE.PlaneGeometry(2.45, 1.18, 20, 10));
  const inkPos = snowInkGeo.attributes.position;
  const ellA = 1.95 * 1.38;
  const ellB = 1.95 * 0.44;
  const ellC = 1.95 * 0.95;
  for (let i = 0; i < inkPos.count; i++) {
    const lx = inkPos.getX(i);
    const ly = inkPos.getY(i);
    const pz = 0.88 - ly * 0.68;
    const normSq = (lx / ellA) * (lx / ellA) + (pz / ellC) * (pz / ellC);
    const py = 0.22 + ellB * Math.sqrt(Math.max(0.06, 1.0 - Math.min(0.92, normSq))) + 0.045;
    inkPos.setXYZ(i, lx, py, pz);
  }
  snowInkGeo.computeVertexNormals();
  const snowInkPlane = new THREE.Mesh(snowInkGeo, snowInkMat);
  snowDriftGroup.add(snowInkPlane);

  // =========================================================================
  // PASS 3 · 高质量化（多光源体系、沿路风灯、石灯笼、体积光柱与炊烟粒子）
  // =========================================================================
  const hearthLight = new THREE.PointLight(0xff7b29, 3.6, 15, 1.5);
  hearthLight.position.set(6.5 + 1.85, 1.45, -4.8 + 0.35);
  const teaWarmLight = new THREE.PointLight(0xffcf7d, 2.2, 13, 1.6);
  teaWarmLight.position.set(6.5 - 0.9, 2.9, -4.8 + 1.45);
  const bastionWatchLight = new THREE.PointLight(0xffb95e, 2.1, 14, 1.6);
  bastionWatchLight.position.set(23.2, 7.6, -3.5);
  root.add(hearthLight, teaWarmLight, bastionWatchLight);

  // 沿路铁艺风灯（严避茶棚覆雪屋顶与中央牌坊/路牌视廊）
  const ironLamps = [];
  [
    { x: 13.55, z: -2.75, h: 3.9, doubleHead: false, color: 0xffcf7d, withLight: true },
    { x: -11.25, z: -2.95, h: 3.85, doubleHead: false, color: 0xffd28a, withLight: true },
    { x: 21.8, z: -2.85, h: 4.2, doubleHead: false, color: 0x93c5fd, withLight: true },
  ].forEach((cfg) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: cfg.h,
      doubleHead: cfg.doubleHead,
      color: cfg.color,
      withLight: cfg.withLight,
    });
    lamp.group.position.set(cfg.x, 0, cfg.z);
    root.add(lamp.group);
    ironLamps.push(lamp);
  });

  const stoneLanterns = [];
  [
    { x: -21.8, z: -2.9, h: 1.7, color: 0xffcf7d, withLight: true },
    { x: -16.8, z: -2.95, h: 1.6, color: 0xffd27d, withLight: false },
    { x: 10.65, z: -2.65, h: 1.52, color: 0xffcf7d, withLight: false },
    { x: 16.5, z: -2.85, h: 1.68, color: 0xffcf7d, withLight: true },
    { x: -16.5, z: 3.45, h: 1.5, color: 0xffd27d, withLight: false },
  ].forEach((cfg) => {
    const sl = H.createStoneLantern(tracker, {
      height: cfg.h,
      color: cfg.color,
      withLight: cfg.withLight,
    });
    sl.group.position.set(cfg.x, 0, cfg.z);
    root.add(sl.group);
    stoneLanterns.push(sl);
  });

  // P1-3 柔化后推体积晨光柱（后退至林隙 z = -10.5..-12.5，降低生硬白框感）
  const shafts = [];
  [
    { x: -14.5, y: 8.6, z: -11.2, topR: 0.85, botR: 2.8, h: 16.5, rz: -0.26, rx: 0.20 },
    { x: -1.8, y: 8.8, z: -12.4, topR: 0.95, botR: 3.1, h: 17.5, rz: -0.22, rx: 0.22 },
    { x: 9.2, y: 8.6, z: -11.8, topR: 0.85, botR: 2.9, h: 16.8, rz: -0.25, rx: 0.20 },
    { x: 19.6, y: 8.4, z: -11.0, topR: 0.82, botR: 2.7, h: 16.0, rz: -0.28, rx: 0.20 },
  ].forEach((sc) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: sc.topR,
      botR: sc.botR,
      height: sc.h,
      color: 0xe6f2ff,
      opacity: 0.075,
      readabilityBoost: 0.72,
      streakIntensity: 1.25,
    });
    sh.mesh.position.set(sc.x, sc.y, sc.z);
    sh.mesh.rotation.set(sc.rx, 0, sc.rz);
    root.add(sh.mesh);
    shafts.push(sh);
  });

  // 驿站石砌烟囱袅袅炊烟 + 热茶蒸汽粒子系统
  const smokeGroup = new THREE.Group();
  root.add(smokeGroup);
  const chimneyOrigin = new THREE.Vector3(6.5 + 1.85 + 0.28, 6.40, -4.8 - 0.55 - 0.34);
  const smokePuffs = [];
  for (let i = 0; i < 26; i++) {
    const mat = tracker.mat(new THREE.SpriteMaterial({
      map: smokePuffTex,
      color: 0xebe6df,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mat);
    smokeGroup.add(sp);
    smokePuffs.push({ sp, mat, life: i / 26, driftSeed: i * 1.37 });
  }

  const steamOrigin = new THREE.Vector3(6.5 - 1.35 - 0.35, 1.4, -4.8 + 0.52);
  const teaSteamPuffs = [];
  for (let i = 0; i < 12; i++) {
    const mat = tracker.mat(new THREE.SpriteMaterial({
      map: smokePuffTex,
      color: 0xfff8eb,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(mat);
    smokeGroup.add(sp);
    teaSteamPuffs.push({ sp, mat, life: i / 12, seed: i * 2.1 });
  }

  // =========================================================================
  // PASS 4 · 创意化（4 处高仪式感微交互，100% 保留原坐标与互动演出）
  // =========================================================================
  let hearthBoost = 0.0;
  let hearthInteractCount = 0;
  const sparkCount = 36;
  const sparkParticles = [];
  const sparkGeo = tracker.geo(new THREE.OctahedronGeometry(0.055, 0));
  for (let i = 0; i < sparkCount; i++) {
    const sm = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xffe082 : 0xff7b29,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const m = new THREE.Mesh(sparkGeo, sm);
    m.visible = false;
    root.add(m);
    sparkParticles.push({ mesh: m, mat: sm, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.0 });
  }
  const teaAromaHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffc069,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const teaAromaHalo = new THREE.Sprite(teaAromaHaloMat);
  teaAromaHalo.position.set(6.5, 2.2, -4.1);
  teaAromaHalo.scale.set(6.2, 4.2, 1);
  root.add(teaAromaHalo);

  function burstHearthSparks() {
    hearthBoost = 1.0;
    const ox = 6.5 + 1.85;
    const oy = 1.05;
    const oz = -4.8 - 0.15;
    for (let i = 0; i < sparkCount; i++) {
      const p = sparkParticles[i];
      p.mesh.position.set(ox + (Math.random() - 0.5) * 0.65, oy + Math.random() * 0.3, oz + (Math.random() - 0.5) * 0.4);
      p.vx = (Math.random() - 0.5) * 2.2;
      p.vy = 1.6 + Math.random() * 2.6;
      p.vz = 0.2 + Math.random() * 1.4;
      p.life = 0.001;
      p.maxLife = 1.0 + Math.random() * 1.1;
      p.mesh.visible = true;
    }
  }

  // 创意亮点②：北境古石里程碑·3D 行途星盘光弧（高悬于石拱碑亭正上方与前方，与覆雪瓦顶层次错落）
  const astrolabeGroup = new THREE.Group();
  astrolabeGroup.position.set(-8.5, 5.25, -3.45);
  astrolabeGroup.visible = false;
  root.add(astrolabeGroup);

  let astrolabeActive = false;
  let astrolabeOpen = 0.0;
  let astrolabePulse = 0.0;

  const astroRingMat1 = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astroRingMat2 = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const astroRingOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(2.65, 0.032, 10, 48)), astroRingMat1);
  astroRingOuter.rotation.x = Math.PI * 0.38;
  const astroRingInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(1.72, 0.025, 10, 36)), astroRingMat2);
  astroRingInner.rotation.x = -Math.PI * 0.28;
  astrolabeGroup.add(astroRingOuter, astroRingInner);

  const routeNodes = [
    { name: '维斯特利亚', pos: new THREE.Vector3(-2.6, -0.35, 0.2), col: 0xfbbf24 },
    { name: '王都', pos: new THREE.Vector3(-0.9, 0.35, -0.25), col: 0xfde68a },
    { name: '澄岚', pos: new THREE.Vector3(0.85, 0.15, 0.28), col: 0x34d399 },
    { name: '赫兰', pos: new THREE.Vector3(2.65, 0.78, -0.15), col: 0x7dd3fc },
  ];
  const routeOrbs = [];
  routeNodes.forEach((nd) => {
    const om = tracker.mat(new THREE.MeshBasicMaterial({
      color: nd.col,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const orb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.16, 1)), om);
    orb.position.copy(nd.pos);
    const halo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: nd.col,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    halo.position.copy(nd.pos);
    halo.scale.set(1.15, 1.15, 1);
    astrolabeGroup.add(orb, halo);
    routeOrbs.push({ orb, halo, basePos: nd.pos.clone() });
  });

  const arcShaderMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColorA: { value: new THREE.Color(0xfde68a) },
      uColorB: { value: new THREE.Color(0x7dd3fc) },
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
      uniform float uOpacity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float pulse = exp(-pow(fract(vUv.x - uTime * 0.55) - 0.5, 2.0) * 28.0);
        vec3 col = mix(uColorA, uColorB, vUv.x) * (0.9 + pulse * 1.45);
        float alpha = (0.42 + pulse * 0.58) * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  for (let i = 0; i < routeNodes.length - 1; i++) {
    const a = routeNodes[i].pos;
    const b = routeNodes[i + 1].pos;
    const mid = a.clone().lerp(b, 0.5);
    mid.y += 0.95;
    mid.z += (i % 2 === 0 ? 0.35 : -0.35);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const tubeGeo = tracker.geo(new THREE.TubeGeometry(curve, 24, 0.036, 8, false));
    const tube = new THREE.Mesh(tubeGeo, arcShaderMat);
    astrolabeGroup.add(tube);
  }
  const astroLight = new THREE.PointLight(0x7dd3fc, 0, 14, 1.5);
  astroLight.position.set(-8.5, 5.2, -3.2);
  root.add(astroLight);

  // 微交互③：拴马桩铜铃摆动与 3 道金色声波扩散光环
  let bellAngle = 0;
  let bellVel = 0;
  const bellWaves = [];
  for (let i = 0; i < 3; i++) {
    const wm = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const wMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.18, 0.25, 28)), wm);
    wMesh.position.set(11.8 + 0.32, 1.85, -3.2 + 0.24);
    wMesh.visible = false;
    root.add(wMesh);
    bellWaves.push({ mesh: wMesh, mat: wm, age: -1 });
  }
  function triggerBellChime() {
    bellVel = 5.4;
    bellWaves.forEach((bw, idx) => {
      bw.age = -idx * 0.16;
      bw.mesh.visible = true;
    });
  }

  // 微交互④：「眷寒渔」雪堆墨迹渐现 + 28 颗冰晶闪光粒子
  let snowInkTarget = 0.0;
  let snowInkProgress = 0.0;
  let snowInkShimmer = 0.0;
  const frostCrystals = [];
  for (let i = 0; i < 28; i++) {
    const fm = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.leafSprite('crystal'),
      color: i % 2 === 0 ? 0xbae6fd : 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(fm);
    sp.visible = false;
    root.add(sp);
    frostCrystals.push({ sp, mat: fm, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.2 });
  }
  function burstSnowCalligraphy() {
    snowInkTarget = 1.0;
    snowInkShimmer = 1.0;
    if (snowInkProgress >= 0.98) snowInkProgress = 0.12;
    for (let i = 0; i < frostCrystals.length; i++) {
      const c = frostCrystals[i];
      c.sp.position.set(-14.2 + (Math.random() - 0.5) * 2.2, 0.85 + Math.random() * 0.35, -2.1 + (Math.random() - 0.5) * 0.8);
      c.vx = (Math.random() - 0.5) * 0.65;
      c.vy = 0.55 + Math.random() * 0.95;
      c.vz = (Math.random() - 0.5) * 0.5;
      c.life = 0.001;
      c.maxLife = 1.1 + Math.random() * 1.0;
      c.sp.scale.setScalar(0.24 + Math.random() * 0.22);
      c.sp.visible = true;
    }
  }

  // 4 个微交互地面引导光环 + 交互清单（严格落在 walkBounds 内）
  const interMarkers = [];
  const interactSpecs = [
    {
      id: 'teahouse_hearth',
      label: '拨旺驿站炭炉·品热茶烤饼',
      prompt: '按 [E] 拨旺驿站茶棚炭炉·温一壶热茶',
      x: 6.5,
      z: -1.8,
      radius: 2.3,
      markerColor: 0xffa94d,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        hearthInteractCount++;
        burstHearthSparks();
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xffa94d, intensity: 6.2, x: 6.5, y: 3.2, z: -3.5 });
        const lines = [
          '拨旺赤红炭火，粗陶茶壶立刻咕嘟沸腾——热茶与焦香麦饼的暖意驱散了北境冻土的凛冽寒风。',
          '火星沿着烟囱跃上雪空，驿站老茶棚的烤饼香气四溢：“再远的北境路，歇口热茶便能继续走下去。”',
          '暖橙炭光映亮檐下冰凌，手心捧着滚烫粗陶杯，连眉梢沾染的雪霜也悄悄融化了。',
        ];
        notify(lines[(hearthInteractCount - 1) % lines.length], 4400);
      },
    },
    {
      id: 'milestone_astrolabe',
      label: '轻触古石里程碑·展开北境星盘',
      prompt: '按 [E] 轻触北境古石里程碑·展开3D行途星盘',
      x: -8.5,
      z: -1.6,
      radius: 2.3,
      markerColor: 0x7dd3fc,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        astrolabeActive = true;
        astrolabePulse = 1.0;
        astrolabeGroup.visible = true;
        playSfx('magic');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.4, x: -8.5, y: 5.2, z: -3.4 });
        notify('石拱碑亭中的古界碑骤然亮起蓝金星纹，半空绽开北境行途星盘：维斯特利亚 → 王都 → 澄岚 → 赫兰，一路风霜皆化作流光星弧。', 4800);
      },
    },
    {
      id: 'hitching_post_bell',
      label: '摇响拴马桩防风铜铃',
      prompt: '按 [E] 轻拨拴马桩防风铜铃',
      x: 11.8,
      z: -1.5,
      radius: 2.2,
      markerColor: 0xfde047,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        triggerBellChime();
        playSfx('bell');
        triggerAtmospherePulse({ color: 0xfde047, intensity: 4.2, x: 11.8, y: 2.6, z: -2.8 });
        notify('清越的黄铜铃声荡过冻原白桦林，金色涟漪轻轻震落木檐积雪，为风雪夜归人指引驿站的方向。', 4000);
      },
    },
    {
      id: 'snow_calligraphy',
      label: '在洁白雪堆写下「眷寒渔」',
      prompt: '按 [E] 以白桦枝在雪堆写下「眷寒渔」三字',
      x: -14.2,
      z: -1.4,
      radius: 2.2,
      markerColor: 0xbae6fd,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        burstSnowCalligraphy();
        playSfx('crystal');
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.8, x: -14.2, y: 2.2, z: -2.2 });
        notify('雪面上浮现淡蓝冰晶勾勒的「眷寒渔」三字——辞别旧日姓氏，从此只作悠闲行旅的北境过客。', 4500);
      },
    },
  ];

  const interactables = interactSpecs.map((spec) => {
    const mk = H.createFloorMarker(tracker, { color: spec.markerColor, radius: 0.72, isPortal: false });
    mk.group.position.set(spec.x, 0, spec.z);
    root.add(mk.group);
    interMarkers.push(mk);
    return {
      id: spec.id,
      label: spec.label,
      prompt: spec.prompt,
      x: spec.x,
      z: spec.z,
      radius: spec.radius,
      onInteract: spec.onInteract,
    };
  });

  // =========================================================================
  // 6 个出口传送门精准映射（100% 同步 world-map-registry.js connections）
  // =========================================================================
  const portalOverrides = {
    town: { x: -23.0, z: 1.8, spawnX: -20.8, spawnZ: 1.5, color: 0xf59e0b },
    market: { x: -22.6, z: -0.2, spawnX: -20.4, spawnZ: 0.0, color: 0xfbbf24 },
    graveyard_manor: { x: -20.2, z: -1.9, spawnX: -18.8, spawnZ: -0.7, color: 0x94a3b8 },
    manor_escape_night: { x: -23.2, z: -1.8, spawnX: -21.0, spawnZ: -1.2, color: 0x7dd3fc },
    chenglan_town: { x: -1.5, z: -2.1, spawnX: -1.5, spawnZ: -0.4, color: 0x34d399 },
    northwind_tavern: { x: 22.8, z: 0.4, spawnX: 20.6, spawnZ: 0.5, color: 0x60a5fa },
  };
  const { portals, spawns, markers: portalMarkers } = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    portalOverrides,
    SCENE_META.walkBounds
  );
  spawns.default = [0.0, 0.7];

  // =========================================================================
  // 实时昼夜 / 天气 / 粒子 / 微交互动画主循环 update(dt, elapsed, env)
  // =========================================================================
  const cDawnTint = new THREE.Color(0xf6faff);
  const cDuskTint = new THREE.Color(0xffcdb2);
  const cNightTint = new THREE.Color(0x6c87b8);
  const cSnowDawn = new THREE.Color(0xeef6ff);
  const cSnowDusk = new THREE.Color(0xffd7ba);
  const cSnowNight = new THREE.Color(0x6b85b3);
  const tmpAlpineTint = new THREE.Color();
  const tmpCloudCol = new THREE.Color();

  function update(dt, elapsed, env) {
    const clampDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const wind = env?.windStrength ?? 0.3;
    const dusk = env?.duskFactor ?? 0;
    const night = env?.nightFactor ?? 0;
    const sun = env?.sunFactor ?? 0;
    const flash = env?.lightningFlash ?? 0;
    const fogD = env?.fogDensity ?? 0;

    // 1. 远中景阿尔卑斯雪岭、层状岩壁与山岚云雾色温随昼夜与闪电实时响应
    tmpAlpineTint.copy(cDawnTint).lerp(cDuskTint, dusk * 0.78).lerp(cNightTint, night * 0.85);
    if (flash > 0.05) tmpAlpineTint.lerp(cSnowDawn, flash * 0.48);
    farAlpine.mat.color.copy(tmpAlpineTint);
    midAlpine.mat.color.copy(tmpAlpineTint).multiplyScalar(0.95);
    leftCliff.mat.color.copy(tmpAlpineTint).multiplyScalar(0.92);
    rightCliff.mat.color.copy(tmpAlpineTint).multiplyScalar(0.92);

    tmpCloudCol.copy(cSnowDawn).lerp(cSnowDusk, dusk * 0.72).lerp(cSnowNight, night * 0.82);
    if (flash > 0.05) tmpCloudCol.lerp(cSnowDawn, flash * 0.55);
    cloudBandMat.color.copy(tmpCloudCol);
    cloudBandMat.opacity = (0.26 + fogD * 0.26) * (1.0 - night * 0.22);
    for (const cb of cloudBands) {
      cb.sp.position.x = ((cb.baseX + elapsed * cb.speed * (0.7 + wind * 1.6) + 84) % 168) - 84;
    }

    // 2. 柔化体积晨光/暮光/月光柱响应昼夜与天气
    const shaftCol = dusk > 0.4 ? 0xffc68a : night > 0.45 ? 0x93c5fd : 0xf2f8ff;
    const shaftOp = Math.max(
      0.025,
      (0.062 + sun * 0.036 + dusk * 0.045 + night * 0.025 + flash * 0.12) * (1.0 - fogD * 0.45)
    );
    for (const sh of shafts) sh.setState(shaftCol, shaftOp, elapsed);

    // 3. 沿路铁艺灯、石灯笼、牌坊灯笼、茶棚风灯、边防哨塔灯与暖窗联动
    for (const l of ironLamps) l.update(elapsed, env);
    for (const sl of stoneLanterns) sl.update(elapsed, env);

    const nightWarm = 0.45 + dusk * 0.65 + night * 0.95 + fogD * 0.35;
    warmWinMat.emissiveIntensity = 0.65 + nightWarm * 0.85 + hearthBoost * 0.6;
    slitGlowMat.emissiveIntensity = 0.8 + nightWarm * 0.95 + Math.sin(elapsed * 5.2) * 0.12;
    watchLanternMat.emissiveIntensity = 1.25 + nightWarm * 1.15 + Math.sin(elapsed * 6.8) * 0.14;
    bastionWatchLight.intensity = 1.4 + nightWarm * 1.4 + Math.sin(elapsed * 6.8) * 0.18;

    for (const am of archLanternMats) {
      am.emissiveIntensity = 0.85 + nightWarm * 1.15 + Math.sin(elapsed * 4.2) * 0.12;
    }
    for (const el of eaveLanterns) {
      const sway = Math.sin(elapsed * (2.2 + wind * 3.1) + el.phase) * (0.04 + wind * 0.14);
      el.group.rotation.z = sway;
      const fl = 0.93 + 0.07 * Math.sin(elapsed * 7.8 + el.phase);
      el.glassMat.emissiveIntensity = (1.1 + nightWarm * 1.2 + hearthBoost * 0.4) * fl;
      el.haloMat.opacity = Math.min(0.92, (0.34 + nightWarm * 0.34) * fl);
    }

    // 茶棚挡风帆帘、木框茶牌与边防石堡澄岚织锦主旗随风鼓动
    curtainGroup.rotation.z = 0.04 + Math.sin(elapsed * (2.4 + wind * 3.2)) * (0.04 + wind * 0.13);
    if (teahouseSignMat) {
      teahouseSignMat.emissiveIntensity = Math.min(0.16, 0.02 + night * 0.10 + dusk * 0.05);
    }
    if (northBanner && typeof northBanner.sway === 'function') {
      northBanner.sway(elapsed, 0.52 + wind * 1.65);
    }

    // 4. 白桦林、雪松林与霜雪芒草随风摆动
    for (const t of trees) t.update(elapsed, env);
    frostMeadow.update(elapsed, env);

    // 5. 创意亮点①：驿站炭炉火焰、暖光、火星与袅袅炊烟/茶雾
    hearthBoost = Math.max(0, hearthBoost - clampDt * 0.24);
    const fireScale = 1.0 + hearthBoost * 1.25;
    hearthFlames.forEach((f, idx) => {
      f.scale.set(
        (0.9 + 0.18 * Math.sin(elapsed * 12.2 + idx * 1.9)) * (1 + hearthBoost * 0.45),
        (0.85 + 0.32 * Math.sin(elapsed * 15.1 + idx * 1.4)) * fireScale,
        0.9 + 0.16 * Math.cos(elapsed * 11.3 + idx)
      );
    });
    emberMat.emissiveIntensity = 1.6 + Math.sin(elapsed * 6.5) * 0.3 + hearthBoost * 2.4;
    hearthLight.intensity = (3.2 + nightWarm * 1.3 + Math.sin(elapsed * 13.5) * 0.45) * (1.0 + hearthBoost * 1.15);
    teaWarmLight.intensity = 1.6 + nightWarm * 1.2 + hearthBoost * 1.8;
    teaAromaHaloMat.opacity = hearthBoost * 0.42 * (0.85 + 0.15 * Math.sin(elapsed * 5.0));

    const smokeSpeed = 0.24 + hearthBoost * 0.28;
    for (const sf of smokePuffs) {
      sf.life = (sf.life + clampDt * smokeSpeed) % 1.0;
      const t = sf.life;
      const windPush = (0.8 + wind * 3.2) * t * t;
      sf.sp.position.set(
        chimneyOrigin.x - windPush + Math.sin(elapsed * 1.6 + sf.driftSeed) * (0.18 + t * 0.55),
        chimneyOrigin.y + t * (4.6 + hearthBoost * 1.8),
        chimneyOrigin.z + Math.cos(elapsed * 1.3 + sf.driftSeed) * (0.15 + t * 0.4)
      );
      const sc = 0.48 + t * (2.35 + hearthBoost * 0.95);
      sf.sp.scale.set(sc, sc * 0.92, 1);
      const fade = Math.sin(t * Math.PI);
      sf.mat.opacity = fade * (0.34 + hearthBoost * 0.22);
      sf.mat.color.setHex(hearthBoost > 0.25 ? 0xffe8cc : (night > 0.5 ? 0x94a3b8 : 0xebe8e4));
    }

    if (interiorTeaService && typeof interiorTeaService.update === 'function') {
      interiorTeaService.update(elapsed);
    }
    for (const ts of teaSteamPuffs) {
      ts.life = (ts.life + clampDt * (0.42 + hearthBoost * 0.35)) % 1.0;
      const t = ts.life;
      ts.sp.position.set(
        steamOrigin.x + Math.sin(elapsed * 2.4 + ts.seed) * 0.12 - wind * t * 0.25,
        steamOrigin.y + t * (0.95 + hearthBoost * 0.55),
        steamOrigin.z + Math.cos(elapsed * 2.1 + ts.seed) * 0.08
      );
      const sc = 0.18 + t * (0.42 + hearthBoost * 0.28);
      ts.sp.scale.set(sc, sc, 1);
      ts.mat.opacity = Math.sin(t * Math.PI) * (0.20 + hearthBoost * 0.26);
    }

    for (const p of sparkParticles) {
      if (p.life <= 0) continue;
      p.life += clampDt;
      if (p.life >= p.maxLife) {
        p.life = 0;
        p.mesh.visible = false;
        continue;
      }
      const frac = p.life / p.maxLife;
      p.mesh.position.x += (p.vx - wind * 0.9) * clampDt;
      p.mesh.position.y += p.vy * clampDt;
      p.mesh.position.z += p.vz * clampDt;
      p.vy -= 1.6 * clampDt;
      p.mesh.rotation.x += clampDt * 6;
      p.mesh.rotation.y += clampDt * 8;
      p.mat.opacity = (1.0 - frac) * 0.95;
    }

    // 6. 创意亮点②：古石里程碑亭·3D 行途星盘光弧动画
    if (astrolabeActive) {
      astrolabeOpen = Math.min(1.0, astrolabeOpen + clampDt * 1.45);
    }
    astrolabePulse = Math.max(0, astrolabePulse - clampDt * 0.55);
    msRuneMat.emissiveIntensity = astrolabeActive
      ? (0.95 + Math.sin(elapsed * 3.4) * 0.25 + astrolabePulse * 1.4)
      : (0.14 + night * 0.22);
    msGemMat.emissiveIntensity = astrolabeActive
      ? (2.2 + Math.sin(elapsed * 4.5) * 0.4 + astrolabePulse * 1.5)
      : (0.55 + night * 0.45);
    msGem.rotation.y = elapsed * (astrolabeActive ? 1.8 : 0.4);

    if (astrolabeOpen > 0.005) {
      const ease = 1.0 - Math.pow(1.0 - astrolabeOpen, 3);
      astrolabeGroup.scale.setScalar(0.15 + ease * 0.85);
      astrolabeGroup.position.y = 4.95 + ease * 0.6 + Math.sin(elapsed * 1.4) * 0.1;
      astroRingOuter.rotation.z = elapsed * 0.52;
      astroRingInner.rotation.y = -elapsed * 0.78;
      astroRingMat1.opacity = (0.55 + astrolabePulse * 0.35) * ease;
      astroRingMat2.opacity = (0.48 + astrolabePulse * 0.35) * ease;
      arcShaderMat.uniforms.uTime.value = elapsed;
      arcShaderMat.uniforms.uOpacity.value = ease * (0.82 + astrolabePulse * 0.18);
      routeOrbs.forEach((ro, i) => {
        ro.orb.position.y = ro.basePos.y + Math.sin(elapsed * 2.6 + i * 1.2) * 0.09;
        ro.orb.rotation.y = elapsed * 2.2 + i;
        ro.halo.position.y = ro.orb.position.y;
        const hScale = 1.05 + 0.25 * Math.sin(elapsed * 3.8 - i * 0.9) + astrolabePulse * 0.45;
        ro.halo.scale.set(hScale, hScale, 1);
      });
      astroLight.intensity = (2.6 + astrolabePulse * 3.0) * ease;
    }

    // 7. 微交互③：拴马桩防风铜铃阻尼物理摆动 + 金色音波光环
    const ambientWindForce = Math.sin(elapsed * (2.6 + wind * 3.0)) * (0.35 + wind * 0.85);
    const accel = -14.5 * bellAngle - 1.35 * bellVel + ambientWindForce;
    bellVel += accel * clampDt;
    bellAngle += bellVel * clampDt;
    bellPivot.rotation.z = THREE.MathUtils.clamp(bellAngle, -0.95, 0.95);

    for (const bw of bellWaves) {
      if (!bw.mesh.visible) continue;
      bw.age += clampDt;
      if (bw.age < 0) continue;
      if (bw.age > 1.35) {
        bw.mesh.visible = false;
        bw.mat.opacity = 0;
        continue;
      }
      const f = bw.age / 1.35;
      const sc = 0.6 + f * 7.8;
      bw.mesh.scale.setScalar(sc);
      bw.mat.opacity = (1.0 - f) * 0.68;
    }

    // 8. 微交互④：「眷寒渔」雪堆冰晶墨名渐现 + 冰晶粒子上升
    if (snowInkProgress < snowInkTarget) {
      snowInkProgress = Math.min(snowInkTarget, snowInkProgress + clampDt * 0.58);
    }
    snowInkShimmer = Math.max(0, snowInkShimmer - clampDt * 0.42);
    snowInkMat.uniforms.uProgress.value = snowInkProgress;
    snowInkMat.uniforms.uTime.value = elapsed;
    snowInkMat.uniforms.uShimmer.value = snowInkShimmer;
    birchTwig.rotation.z = -0.34 + Math.sin(elapsed * 6.5) * (snowInkProgress < snowInkTarget ? 0.14 : 0.01);

    for (const c of frostCrystals) {
      if (c.life <= 0) continue;
      c.life += clampDt;
      if (c.life >= c.maxLife) {
        c.life = 0;
        c.sp.visible = false;
        continue;
      }
      const f = c.life / c.maxLife;
      c.sp.position.x += c.vx * clampDt;
      c.sp.position.y += c.vy * clampDt;
      c.sp.position.z += c.vz * clampDt;
      c.mat.opacity = Math.sin(f * Math.PI) * 0.92;
    }

    // 9. 所有地面微交互光环与 6 个传送门光环脉动
    for (const mk of interMarkers) mk.update(elapsed);
    for (const pm of portalMarkers) pm.update(elapsed);
  }

  function dispose() {
    tracker.dispose();
    root.clear();
  }

  return {
    group: root,
    portals,
    spawns,
    interactables,
    update,
    dispose,
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["road"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["road"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/road/far.js
 * 北境旅途 · 冻土官道与雪松驿站（road）— 远景增强层
 *
 * 规范约束：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载全景弧幕 assets/world3d/backdrops/road_far.webp（fallbackType: 'road'），同心弧幕精准对齐雪原官道地平线、晨曦朝阳与北境阿尔卑斯雪峰
 *   - 可逆掩隐 road.js 中 z <= -25 的无贴图/顶点色远山山脊（farAlpine@z=-74、midAlpine@z=-47）、旧版低模圆锥山体与占位云片（z <= -38），绝不触碰雪坡地面、官道、两侧近中景岩壁、雪松白桦、驿站、牌坊、出口与交互；dispose() 100% 恢复
 *   - 3 层低对比北境雪山寒雾同心弧带 + 2 层慢移雪原高空云带（GLSL Shader）+ 远岭哨塔轮廓与暖火星点（GLSL Points）+ 高空风雪微尘雾纱
 *   - 全程零每帧 GC、零新增 PointLight，所有新建资源交由 tracker 统一释放（绝不销毁共享 worldTex）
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
 * 构建共享同心弧心（Z_center = zPos + radius）的远景圆柱弧面，
 * 保证多层雪山雾带与全景弧幕在任意横向漫游与视角切换下永不相交穿模。
 */
function createConcentricArcGeo(THREE, tracker, width, height, radius, segsX = 40, segsY = 2) {
  const geo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
  const r = Math.max(width * 0.48, radius);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const theta = Math.max(-1.26, Math.min(1.26, vx / r));
    pos.setX(i, Math.sin(theta) * r);
    pos.setZ(i, (1 - Math.cos(theta)) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * 绘制低对比北境雪山与寒雾山脊同心弧贴图（柔和四边羽化，绝无生硬矩形边界）
 */
function createNorthernMistRidgeTex(THREE, tracker, {
  seed = 801,
  peaks = [],
  baseYRatio = 0.60,
  ridgeAmp = 0.28,
  ridgeColor = '#5b7aa6',
  snowRimColor = '#eef6ff',
  mistColor = '#cde2fa',
  mistOpacity = 0.74,
  pineEdgeHints = false,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 3.0 + seed * 0.41) * 0.22 +
      Math.sin(u * Math.PI * 7.0 + seed * 1.19) * 0.14 +
      Math.cos(u * Math.PI * 15.0 + seed * 2.03) * 0.06;

    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.6);
    }

    // 中央偏左（澄岚谷口方位 u ≈ 0.47）略留柔和山口豁口，让视距延展更舒朗
    const valleyDip = Math.exp(-Math.pow((u - 0.47) / 0.085, 2)) * 0.16;
    elev -= valleyDip;

    const y = h * (baseYRatio - Math.max(-0.20, Math.min(0.46, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.12, Math.min(h * 0.86, y));
  }

  // 1. 低对比冷蓝雪山主体剪影（下部柔和融入谷底寒雾）
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.14, 0, h);
  bodyGrad.addColorStop(0.0, ridgeColor);
  bodyGrad.addColorStop(0.46, ridgeColor);
  bodyGrad.addColorStop(0.82, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(205, 226, 250, 0.0)');
  ctx.globalAlpha = 0.58;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 山脊高寒覆雪受光银边
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x] + 1.5);
    else ctx.lineTo(x, ridgeYs[x] + 1.5);
  }
  ctx.strokeStyle = snowRimColor;
  ctx.globalAlpha = 0.46;
  ctx.lineWidth = 4.2;
  ctx.stroke();

  // 3. 远坡细微针叶雪松林冠锯齿剪影（仅近远景山麓层启用）
  if (pineEdgeHints) {
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.48;
    for (let x = 24; x < w - 24; x += 11) {
      const u = x / w;
      if (Math.abs(u - 0.47) < 0.065) continue;
      const base = ridgeYs[x] + 3;
      const th = 7 + (rng() * 11);
      const tw = 3.5 + rng() * 3.5;
      ctx.beginPath();
      ctx.moveTo(x - tw, base + 6);
      ctx.lineTo(x, base - th);
      ctx.lineTo(x + tw, base + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. 山腰与冻原交界处的流动寒雾带
  for (let i = 0; i < 32; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.04 + rng() * 0.34);
    const rx = 68 + rng() * 150;
    const ry = 16 + rng() * 34;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(205, 226, 250, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.14 + rng() * 0.20);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. 四周柔边羽化遮罩（destination-in 确保无缝融入穹顶与雾色）
  ctx.globalCompositeOperation = 'destination-in';
  const maskX = ctx.createLinearGradient(0, 0, w, 0);
  maskX.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskX.addColorStop(0.10, 'rgba(255,255,255,1)');
  maskX.addColorStop(0.90, 'rgba(255,255,255,1)');
  maskX.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, w, h);

  const maskY = ctx.createLinearGradient(0, 0, 0, h);
  maskY.addColorStop(0.0, 'rgba(255,255,255,0)');
  maskY.addColorStop(0.14, 'rgba(255,255,255,1)');
  maskY.addColorStop(0.84, 'rgba(255,255,255,1)');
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
 * 绘制无缝水平循环的北境高空雪原云带贴图
 */
function createSnowCloudBandTex(THREE, tracker, seed = 881) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusterCount = 12;
  for (let cl = 0; cl < clusterCount; cl++) {
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 62;
    const baseCy = h * (0.34 + rng() * 0.34);
    const lobes = 5 + Math.floor(rng() * 5);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 38,
        rx: 46 + rng() * 82,
        ry: 15 + rng() * 25,
        alpha: 0.15 + rng() * 0.22,
        warm: 0.32 + rng() * 0.62,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 雪云冷白主体
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.16);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(248, 252, 255, ${(p.alpha * 1.05).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(206, 226, 250, ${(p.alpha * 0.56).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(206, 226, 250, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云底晨曦/暮光微暖镶边
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.30);
      ctx.scale(1, (p.ry * 0.64) / (p.rx * 0.90));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.90);
      gRim.addColorStop(0.0, `rgba(255, 224, 188, ${(p.alpha * p.warm * 0.68).toFixed(3)})`);
      gRim.addColorStop(0.58, `rgba(224, 198, 206, ${(p.alpha * p.warm * 0.28).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(224, 198, 206, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.90, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 仅做上下柔边，左右无缝循环
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.20, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.80, 'rgba(255,255,255,1)');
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
 * 远处雪岭零星哨塔与隘口暖火微光星点（GLSL Shader Points，零每帧 GC）
 */
function createDistantWatchtowerBeacons(THREE, tracker, rng) {
  // 呼应北境官道远山隘口：西侧雪岭哨台、澄岚谷口远灯、北风堡方向山腰烽火与高寒星芒
  const beaconAnchors = [
    // 西北雪岭哨塔与驿道守望火盆
    { cx: -31.5, cy: 6.2, cz: -34.2, sx: 2.2, sy: 0.9, sz: 1.2, count: 10, warmBias: 0.92, big: true },
    { cx: -18.2, cy: 5.1, cz: -35.8, sx: 3.4, sy: 1.1, sz: 1.5, count: 12, warmBias: 0.88, big: false },
    // 澄岚谷地深处点点暮灯（沿中央谷口隐约透出）
    { cx: -1.8,  cy: 3.2, cz: -32.6, sx: 4.5, sy: 0.8, sz: 1.4, count: 16, warmBias: 0.84, big: false },
    // 东侧北风堡方向山脊哨塔暖火
    { cx: 14.6,  cy: 5.8, cz: -34.8, sx: 2.8, sy: 1.0, sz: 1.4, count: 12, warmBias: 0.92, big: true },
    { cx: 28.4,  cy: 6.9, cz: -33.6, sx: 3.2, sy: 1.2, sz: 1.6, count: 14, warmBias: 0.90, big: true },
    { cx: 38.5,  cy: 5.4, cz: -31.8, sx: 3.6, sy: 1.0, sz: 1.4, count: 10, warmBias: 0.86, big: false },
    // 极远山脊高寒霜晶星光微点（匹配 y=2.8, h=32 调整后的雪峰脊线）
    { cx: 0.0,   cy: 9.4, cz: -38.5, sx: 36.0, sy: 2.8, sz: 2.2, count: 24, warmBias: 0.16, big: false },
  ];

  let total = 0;
  for (let i = 0; i < beaconAnchors.length; i++) total += beaconAnchors[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const cEmber = new THREE.Color(0xffa448);
  const cTorch = new THREE.Color(0xffd27a);
  const cIvory = new THREE.Color(0xfff0c8);
  const cFrost = new THREE.Color(0xa6e0ff);
  const tmp = new THREE.Color();

  let idx = 0;
  for (let a = 0; a < beaconAnchors.length; a++) {
    const cl = beaconAnchors[a];
    for (let k = 0; k < cl.count; k++) {
      const isPrimary = cl.big && k === 0;
      positions[idx * 3] = cl.cx + (isPrimary ? 0 : (rng() - 0.5) * 2.0 * cl.sx);
      positions[idx * 3 + 1] = Math.max(1.2, cl.cy + (isPrimary ? 0.35 : (rng() - 0.5) * 2.0 * cl.sy));
      positions[idx * 3 + 2] = cl.cz + (isPrimary ? 0 : (rng() - 0.5) * 2.0 * cl.sz);

      const p = rng();
      if (isPrimary) {
        tmp.copy(cEmber);
      } else if (p > cl.warmBias) {
        tmp.copy(cFrost);
      } else if (p < 0.38) {
        tmp.copy(cEmber);
      } else if (p < 0.76) {
        tmp.copy(cTorch);
      } else {
        tmp.copy(cIvory);
      }
      colors[idx * 3] = tmp.r;
      colors[idx * 3 + 1] = tmp.g;
      colors[idx * 3 + 2] = tmp.b;

      sizes[idx] = isPrimary ? (16.5 + rng() * 4.0) : (5.5 + rng() * 8.5);
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = isPrimary ? (2.6 + rng() * 1.4) : (1.2 + rng() * 2.4);
      idx++;
    }
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.78 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vFlicker;
      void main() {
        vColor = aColor;
        float w1 = sin(uTime * aSpeed + aPhase);
        float w2 = sin(uTime * (aSpeed * 0.53) + aPhase * 1.9);
        vFlicker = 0.64 + 0.24 * w1 + 0.14 * w2;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float dist = max(14.0, -mvPos.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (46.0 / dist) * (0.90 + 0.16 * vFlicker), 2.0, 28.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vFlicker;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float core = exp(-d * d * 26.0);
        float halo = smoothstep(0.5, 0.05, d) * 0.44;
        float starCross = (exp(-abs(p.x) * 24.0) * exp(-abs(p.y) * 6.0) +
                           exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 6.0)) * 0.26;
        float alpha = clamp((core + halo + starCross) * vFlicker * uIntensity, 0.0, 1.0);
        vec3 col = mix(vColor, vec3(1.0, 0.97, 0.90), core * 0.58);
        gl_FragColor = vec4(col * (0.95 + core * 0.45), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 远山隘口零星木石哨塔低对比大气剪影（InstancedMesh 合批）
 */
function createDistantWatchtowerSilhouettes(THREE, tracker) {
  const specs = [
    { x: -31.5, y: 4.5, z: -34.5, w: 0.95, h: 3.1 },
    { x: -18.2, y: 3.6, z: -36.0, w: 0.85, h: 2.7 },
    { x: 14.6,  y: 4.2, z: -35.0, w: 0.98, h: 3.2 },
    { x: 28.4,  y: 5.1, z: -33.9, w: 1.08, h: 3.5 },
    { x: 38.5,  y: 3.9, z: -32.2, w: 0.92, h: 2.8 },
  ];

  const towerGeo = tracker.geo(new THREE.CylinderGeometry(0.42, 0.62, 1.0, 6));
  towerGeo.translate(0, 0.5, 0);
  const roofGeo = tracker.geo(new THREE.ConeGeometry(0.76, 0.48, 6));
  roofGeo.translate(0, 1.22, 0);

  const mat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x45608a,
    transparent: true,
    opacity: 0.40,
    depthWrite: false,
    fog: false,
  }));

  const bodyInst = new THREE.InstancedMesh(towerGeo, mat, specs.length);
  const roofInst = new THREE.InstancedMesh(roofGeo, mat, specs.length);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, i * 0.45, 0);
    dummy.scale.set(s.w, s.h, s.w);
    dummy.updateMatrix();
    bodyInst.setMatrixAt(i, dummy.matrix);
    roofInst.setMatrixAt(i, dummy.matrix);
  }
  bodyInst.instanceMatrix.needsUpdate = true;
  roofInst.instanceMatrix.needsUpdate = true;

  const holder = new THREE.Group();
  holder.add(bodyInst, roofInst);
  return { group: holder, material: mat };
}

/**
 * 远景雪原斜吹细雪流风纱（GLSL Shader Points，随风力横向吹雪，零每帧 GC）
 */
function createDistantSpindriftVeil(THREE, tracker, rng) {
  const count = 120;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rng() - 0.5) * 96.0;
    positions[i * 3 + 1] = 1.6 + rng() * 14.5;
    positions[i * 3 + 2] = -21.0 - rng() * 13.0;
    phases[i] = rng() * 100.0;
    sizes[i] = 4.0 + rng() * 7.5;
  }

  const geo = tracker.geo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.45 },
      uColor: { value: new THREE.Color(0xe2f0ff) },
      uOpacity: { value: 0.36 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform float uWind;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec3 pos = position;
        float speed = 1.4 + uWind * 3.8;
        float driftX = mod(pos.x - uTime * speed + aPhase * 0.7 + 48.0, 96.0) - 48.0;
        float driftY = pos.y + sin(uTime * 0.9 + aPhase) * 0.85 - mod(uTime * 0.38 + aPhase * 0.2, 6.0) * 0.28;
        pos.x = driftX;
        pos.y = max(0.8, driftY);
        vAlpha = 0.55 + 0.45 * sin(uTime * 1.6 + aPhase * 2.1);
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        float dist = max(12.0, -mvPos.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / dist), 1.5, 16.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5)) * 2.0;
        if (d > 1.0) discard;
        float soft = pow(1.0 - d, 2.0);
        gl_FragColor = vec4(uColor, soft * vAlpha * uOpacity);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 北境冻土官道与雪松驿站远景增强入口
 * @param {object} THREE
 * @param {object} ctx - { H, worldTex, texLib, meta, sceneMeta, isSoftware }
 * @param {object} built - buildScene() 返回对象
 */
function enhanceFar(THREE, ctx, built) {
  const { H, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'road_far_layer';

  const rng = makeSeededRng(20260801);

  /* ==========================================================================
   * 1. 可逆掩隐 road.js 中与手绘全景弧幕硬穿帮的远山挡板与占位云片（dispose() 100% 复原）：
   *    - 精准命中 mountainGroup 内 z <= -25 的无贴图/顶点色纯色远山山脊（farAlpine@z=-74 width=230、
   *      midAlpine@z=-47 width=204，防止 midAlpine 前坡直穿 z=-46 弧幕！）
   *    - 兼容旧版 z <= -30 低模 ConeGeometry 与 z <= -38 云片 Sprite
   *    - 绝不触碰雪坡地面(z=-10.5)、两侧岩壁(z=-21.5/-22.2)、雪松白桦、驿站、牌坊、出口与交互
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

  const maskedFarObjects = [];
  function scanAndMaskFarLowPoly(container, parentZ = 0, depth = 0) {
    if (!container || !Array.isArray(container.children) || depth > 2) return;
    const list = container.children;
    for (let i = 0; i < list.length; i++) {
      const obj = list[i];
      if (!obj || obj === group) continue;
      if (obj.isMesh) {
        const worldZ = getMeshWorldCenterZ(obj, parentZ);
        const isLegacyFarCone =
          obj.geometry &&
          obj.geometry.type === 'ConeGeometry' &&
          worldZ <= -30 &&
          obj.geometry.parameters &&
          obj.geometry.parameters.radius >= 5.0;
        if (isLegacyFarCone || isFarPureColorRidgeWall(obj, worldZ)) {
          maskedFarObjects.push({ obj, prevVisible: obj.visible });
          obj.visible = false;
        }
      } else if (
        obj.isSprite &&
        obj.position &&
        (parentZ + obj.position.z) <= -38 &&
        obj.scale &&
        obj.scale.x >= 18
      ) {
        maskedFarObjects.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      } else if (obj.isGroup && depth < 2 && obj.name !== 'road_far_layer') {
        // 仅向下扫描位于原点的容器（road.js 的 mountainGroup position=(0,0,0)）
        if (Math.abs(obj.position.x) < 0.01 && Math.abs(obj.position.y) < 0.01 && Math.abs(obj.position.z) < 0.01) {
          scanAndMaskFarLowPoly(obj, parentZ + (obj.position.z || 0), depth + 1);
        }
      }
    }
  }
  if (built && built.group) {
    scanAndMaskFarLowPoly(built.group, 0, 0);
  }

  /* ==========================================================================
   * 2. 全景手绘远景同心弧幕（assets/world3d/backdrops/road_far.webp）
   *    基准：z = -46.0, curveRadius = 68.0（共享同心弧心 ARC_CENTER_Z = +22.0）
   *    width = 122, height = 32, y = 2.8 → 竖直覆盖 y ∈ [-13.2, +18.8]：
   *      - 底部深埋 y = -13.2，远低于中央雪谷地平投影(y = -0.27, v = 0.404)，主/远镜头均零空缝断层；
   *      - 雪原白桦针叶林线(v ≈ 0.40..0.52) 与两侧雪坡顶(y = +5.88, v = 0.596) 无缝接壤；
   *      - 左侧晨曦金阳(v ≈ 0.65, y = +7.6m) 与右侧阿尔卑斯雪峰主脉(v ≈ 0.60..0.85, y = +6.0..+14.0m)
   *        完整落入 hero 主镜头上三分之一视野(y_top = +13.08m, v = 0.821)，顶缘 18% 自 y = +13.04m 柔羽融入穹顶。
   * ========================================================================== */
  const ARC_CENTER_Z = 22.0;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 3.2, -46.0);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/road_far.webp',
    fallbackType: 'road',
    width: 122,
    height: 32,
    curveRadius: ARC_CENTER_Z - (-46.0),
    fog: false,
    opacity: 0.99,
    tint: 0xffffff,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.72,
    parallax: 0.10,
    segsX: 44,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 慢移雪原高空云带（2 层同心弧幕 GLSL Shader，风速/昼夜/闪电联动）
   * ========================================================================== */
  const cloudTexA = createSnowCloudBandTex(THREE, tracker, 881);
  const cloudTexB = createSnowCloudBandTex(THREE, tracker, 947);

  function buildCloudBand({ zPos, yPos, width, height, tex, repeatX, speed, baseOpacity }) {
    const geo = createConcentricArcGeo(THREE, tracker, width, height, ARC_CENTER_Z - zPos, 36, 2);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMap: { value: tex },
        uOffset: { value: 0 },
        uRepeatX: { value: repeatX },
        uTint: { value: new THREE.Color(0xf0f7ff) },
        uGlowTint: { value: new THREE.Color(0xffe1be) },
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
          float vertFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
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
      zPos: -41.6,
      yPos: 19.2,
      width: 114,
      height: 10.6,
      tex: cloudTexA,
      repeatX: 1.65,
      speed: 0.0052,
      baseOpacity: 0.28,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -37.8,
      yPos: 15.0,
      width: 108,
      height: 8.0,
      tex: cloudTexB,
      repeatX: 1.92,
      speed: 0.0082,
      baseOpacity: 0.22,
    }));
  }

  /* ==========================================================================
   * 4. 3 层克制低矮北境谷雾同心弧带（z: -38.8 / -33.6 / -27.8）
   *    保持通透克制，柔和衔接 z=-38.5 北坡山脚与地平线，绝不盖死全景雪峰与晨曦画幅
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -38.8,
      yPos: 3.1,
      width: 112,
      height: 9.2,
      baseOpacity: 0.14,
      parallaxFactor: 0.24,
      dayHex: 0xcbe2fa,
      duskHex: 0xb79ec8,
      nightHex: 0x354f85,
      texOpts: {
        seed: 811,
        baseYRatio: 0.62,
        ridgeAmp: 0.24,
        ridgeColor: '#6687b8',
        snowRimColor: '#f2f8ff',
        mistColor: '#d0e4fc',
        mistOpacity: 0.62,
        pineEdgeHints: false,
        peaks: [
          { u: 0.12, w: 0.11, h: 0.62 },
          { u: 0.31, w: 0.13, h: 0.50 },
          { u: 0.66, w: 0.12, h: 0.64 },
          { u: 0.86, w: 0.12, h: 0.56 },
        ],
      },
    },
    {
      zPos: -33.6,
      yPos: 2.1,
      width: 104,
      height: 7.8,
      baseOpacity: 0.13,
      parallaxFactor: 0.16,
      dayHex: 0xaac9ef,
      duskHex: 0x8e7fa8,
      nightHex: 0x294070,
      texOpts: {
        seed: 853,
        baseYRatio: 0.64,
        ridgeAmp: 0.20,
        ridgeColor: '#4c6894',
        snowRimColor: '#e6f2ff',
        mistColor: '#b7d4f5',
        mistOpacity: 0.66,
        pineEdgeHints: true,
        peaks: [
          { u: 0.18, w: 0.13, h: 0.44 },
          { u: 0.59, w: 0.13, h: 0.38 },
          { u: 0.80, w: 0.12, h: 0.48 },
        ],
      },
    },
    {
      zPos: -27.8,
      yPos: 1.1,
      width: 98,
      height: 5.4,
      baseOpacity: 0.16,
      parallaxFactor: 0.08,
      dayHex: 0xd9ebff,
      duskHex: 0xb098bc,
      nightHex: 0x263d6a,
      texOpts: {
        seed: 887,
        baseYRatio: 0.68,
        ridgeAmp: 0.14,
        ridgeColor: '#5c78a4',
        snowRimColor: '#eef6ff',
        mistColor: '#d2e6fc',
        mistOpacity: 0.76,
        pineEdgeHints: false,
        peaks: [
          { u: 0.15, w: 0.15, h: 0.24 },
          { u: 0.72, w: 0.16, h: 0.28 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createNorthernMistRidgeTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 36, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(rc.dayHex),
      transparent: true,
      opacity: rc.baseOpacity,
      depthWrite: false,
      fog: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, rc.yPos, rc.zPos);
    group.add(mesh);
    mistRidges.push({
      mesh,
      mat,
      baseY: rc.yPos,
      baseOpacity: rc.baseOpacity,
      parallaxFactor: rc.parallaxFactor,
      dayCol: new THREE.Color(rc.dayHex),
      duskCol: new THREE.Color(rc.duskHex),
      nightCol: new THREE.Color(rc.nightHex),
      phase: i * 2.05,
    });
  }

  /* ==========================================================================
   * 5. 远岭哨塔剪影 + 哨塔暖火星点 + 远景风雪流风纱（全 GLSL，零每帧 GC）
   * ========================================================================== */
  const watchtowers = createDistantWatchtowerSilhouettes(THREE, tracker);
  group.add(watchtowers.group);

  const watchBeacons = createDistantWatchtowerBeacons(THREE, tracker, rng);
  group.add(watchBeacons.points);

  const spindrift = createDistantSpindriftVeil(THREE, tracker, rng);
  group.add(spindrift.points);

  /* ==========================================================================
   * 6. 动态实时更新循环 update(dt, elapsed, env)（零堆内存分配）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -18.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 18.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（热循环零 GC）
  const cDayBackdrop = new THREE.Color(0xf4f9ff);
  const cDuskBackdrop = new THREE.Color(0xffe5d0);
  const cNightBackdrop = new THREE.Color(0x4b6ca8);
  const cFogDay = new THREE.Color(0xdbe9fa);
  const cFogDusk = new THREE.Color(0xc89a9e);
  const cFogNight = new THREE.Color(0x223863);
  const cFlash = new THREE.Color(0xe0f2fe);

  const cCloudDay = new THREE.Color(0xf2f8ff);
  const cCloudDusk = new THREE.Color(0xdccae8);
  const cCloudNight = new THREE.Color(0x4d6ca4);
  const cCloudGlowDay = new THREE.Color(0xfff1dc);
  const cCloudGlowDusk = new THREE.Color(0xffbe88);
  const cCloudGlowNight = new THREE.Color(0x82b0ee);

  const cTowerDay = new THREE.Color(0x5c7aa8);
  const cTowerDusk = new THREE.Color(0x4d507c);
  const cTowerNight = new THREE.Color(0x1b2d56);

  const cDriftDay = new THREE.Color(0xe6f3ff);
  const cDriftDusk = new THREE.Color(0xffdec4);
  const cDriftNight = new THREE.Color(0x9bc4f5);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, typeof e.windStrength === 'number' ? e.windStrength : 0.38);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

    // 相机水平视差平滑同步
    const rawCamX = typeof e.cameraX === 'number'
      ? e.cameraX
      : (typeof e.playerX === 'number' ? e.playerX : 0);
    const targetCamX = THREE.MathUtils.clamp(rawCamX, camMinX, camMaxX);
    if (!hasInitCam || !dt) {
      smoothCamX = targetCamX;
      hasInitCam = true;
    } else {
      smoothCamX += (targetCamX - smoothCamX) * (1 - Math.exp(-dt * 5.0));
    }

    // 1. 全景雪山弧幕昼夜/风雪/雾色融合
    backdropPivot.position.x = smoothCamX * 0.26;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.70);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.84);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.82);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.88);

      const hazeMix = Math.min(0.46, fog * 0.36 + rain * 0.12);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.45);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.66 + sun * 0.12;
      const duskLit = 0.60;
      const nightLit = 0.32;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.14);
      backdrop.material.emissiveIntensity = emit + lightning * 0.45;
    }

    // 2. 慢移雪原云带更新
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.85);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.55);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.85);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.82);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.72 + wind * 1.55)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.26 + dusk * 0.52 + (1 - night) * 0.10;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.74,
        cb.baseOpacity * (0.86 + fog * 0.34 + rain * 0.20) * (1 - night * 0.24) + lightning * 0.18
      );
      cb.mesh.position.x = smoothCamX * (0.22 - i * 0.04);
    }

    // 3. 三层北境雪山寒雾同心弧带更新
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.86);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.90);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.38);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.36 + mr.phase);
      mr.mat.opacity = Math.min(0.64, mr.baseOpacity * (0.86 + fog * 0.72 + rain * 0.24) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.15 + mr.phase) * 0.48;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.21 + mr.phase) * 0.08;
    }

    // 4. 远岭哨塔剪影与暖火微光星点更新
    tmpColA.copy(cTowerDay);
    if (dusk > 0.01) tmpColA.lerp(cTowerDusk, dusk * 0.84);
    if (night > 0.01) tmpColA.lerp(cTowerNight, night * 0.90);
    watchtowers.material.color.copy(tmpColA);
    watchtowers.material.opacity = THREE.MathUtils.clamp(0.36 - fog * 0.14 + night * 0.12, 0.14, 0.54);

    watchBeacons.material.uniforms.uTime.value = elapsed;
    const beaconGlow = (0.28 + dusk * 0.68 + night * 1.02) * (1.0 - fog * 0.38);
    watchBeacons.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(beaconGlow, 0.18, 1.38);

    // 5. 远景风雪流风纱更新
    tmpColA.copy(cDriftDay);
    if (dusk > 0.01) tmpColA.lerp(cDriftDusk, dusk * 0.72);
    if (night > 0.01) tmpColA.lerp(cDriftNight, night * 0.82);
    spindrift.material.uniforms.uTime.value = elapsed;
    spindrift.material.uniforms.uWind.value = wind;
    spindrift.material.uniforms.uColor.value.copy(tmpColA);
    spindrift.material.uniforms.uOpacity.value = THREE.MathUtils.clamp(
      (0.22 + wind * 0.26 + rain * 0.18 + fog * 0.12) * (1.0 - night * 0.18),
      0.14,
      0.62
    );
  }

  function dispose() {
    for (let i = 0; i < maskedFarObjects.length; i++) {
      try {
        maskedFarObjects[i].obj.visible = maskedFarObjects[i].prevVisible;
      } catch (_) {}
    }
    maskedFarObjects.length = 0;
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
 * js/world3d/layers/road/near.js
 * 北境旅途 · 冻土官道与雪松驿站（road）— 前景框景、建筑解积木化、冰洼与接触光影层
 *
 * 严格遵循零 import、只增不减、不遮挡 walkBounds 中央视野与 hero/near/props/far 四机位、零新增 PointLight 铁律：
 *   1. R2 电影级 HD-2D 前景框景（z > walkBounds.maxZ + 0.6 = 3.40）：
 *      - 左侧苍劲寒风枯松斜枝与积雪松针冠簇（TubeGeometry 扭曲枯枝 + H.createLayeredFoliageCluster snowPine/frostBloom）+ 风化雪帽古石里程碑框景墩
 *      - 右侧驿站南缘粗石路界护桩与拴马横木栏（InstancedMesh 合批）+ 右上角斜探霜枝与雪松冠簇
 *      - 东西漫游远端续接枯松框景，始终留空中央 [-5.4, +5.4] 视锥
 *   2. R3 中景主建筑解积木化：
 *      - 雪松驿站茶棚：双跨斜角木石尖拱（H.createExtrudedGothicArch）、后墙凹嵌暖窗石框、木构斜撑檐托与夯实台基线脚、北境深蓝纹章布旗与粗呢暖帘（H.createDrapedFabricBanner）
 *      - 澄岚谷道牌坊：斜角青石拱券、柱础线脚、檐下斜撑与翠金谷道垂旗（严避「澄岚谷道」匾额）
 *      - 北境雪松哨门与西端王都石界柱：斜角石拱与迎风深蓝驿旗
 *   3. R4 冻土马车辙融雪冰洼（4 处 H.createWetPuddleMirror，带主角踏水涟漪）+ 全场景柱基/驿站/牌坊/里程碑/路灯/手推车接触阴影贴花（H.createContactShadowDecal）
 *   4. R7 林隙斜射冷暖体积风雪光尘（H.createSunbeamDustMotes）与迎风摇曳动画（零每帧 GC）
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta, sceneMeta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'road_near_layer';

  const walkBounds =
    (sceneMeta && sceneMeta.walkBounds) ||
    (meta && meta.walkBounds) ||
    { minX: -24, maxX: 24, minZ: -2.4, maxZ: 2.8 };
  const fgEdgeZ = walkBounds.maxZ + 0.72; // 3.52（严守 walkBounds.maxZ + 0.6 外侧）

  // 共用 PBR 凹凸/粗糙度贴图（严禁将 worldTex 共享贴图加入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWood = (worldTex && worldTex.bumps && (worldTex.bumps.walnut || worldTex.bumps.wood)) || null;
  const roughWood = (worldTex && worldTex.roughness && (worldTex.roughness.walnut || worldTex.roughness.wood)) || null;
  const bumpIron = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const roughIron = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;

  const coldStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xaab9cc,
    bumpMap: bumpAshlar,
    bumpScale: 0.028,
    roughnessMap: roughAshlar,
    roughness: 0.78,
    metalness: 0.06,
  }));

  const frostPorcelainStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd9e6f4,
    bumpMap: bumpAshlar,
    bumpScale: 0.020,
    roughnessMap: roughAshlar,
    roughness: 0.68,
    metalness: 0.05,
  }));

  const darkBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b2a20,
    bumpMap: bumpWood,
    bumpScale: 0.030,
    roughnessMap: roughWood,
    roughness: 0.88,
    metalness: 0.02,
  }));

  const timberTrimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x523724,
    bumpMap: bumpWood,
    bumpScale: 0.024,
    roughnessMap: roughWood,
    roughness: 0.80,
    metalness: 0.04,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf1f7ff,
    roughness: 0.56,
    metalness: 0.02,
    clearcoat: 0.32,
    clearcoatRoughness: 0.45,
  }));

  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1e2633,
    bumpMap: bumpIron,
    bumpScale: 0.016,
    roughnessMap: roughIron,
    roughness: 0.38,
    metalness: 0.84,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    roughness: 0.30,
    metalness: 0.86,
  }));

  const fgLanternGlowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff6dc,
    emissive: new THREE.Color(0xffbd59),
    emissiveIntensity: 1.45,
    roughness: 0.16,
  }));

  // 动画集合
  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];

  /* ==========================================================================
   * 【R2】电影级 HD-2D 前景框景（z: 3.52 ~ 6.95，严避中央视锥 [-5.4, +5.4]）
   * ========================================================================== */

  // 1. 左侧主景 & 远端枯松斜枝冠簇 + 右上角斜探霜枝（供移轴景深吃足前景虚化）
  function addFrostPineOverhang({
    rootX,
    rootY,
    rootZ,
    dirSign,
    reach = 3.25,
    withTrunk = false,
    seedBase = 101,
  }) {
    const holder = new THREE.Group();
    holder.position.set(rootX, 0, rootZ);

    // 左侧前景配苍劲扭曲老雪松主干落地
    if (withTrunk) {
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.25, 0.18),
        new THREE.Vector3(-dirSign * 0.22, rootY * 0.34, 0.10),
        new THREE.Vector3(dirSign * 0.12, rootY * 0.68, -0.02),
        new THREE.Vector3(dirSign * 0.35, rootY + 0.35, -0.08),
      ]);
      const trunk = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(trunkCurve, 14, 0.24, 8, false)),
        darkBarkMat
      );
      holder.add(trunk);

      // 树根雪枕与暗角接触影
      const rootSnow = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.68, 12, 8)), snowCapMat);
      rootSnow.scale.set(1.35, 0.36, 1.05);
      rootSnow.position.set(0, 0.08, 0.14);
      holder.add(rootSnow);
    }

    const pivot = new THREE.Group();
    pivot.position.set(0, rootY, 0);

    // 主斜枝（扭曲寒风老松枝）
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.32, 0.16),
      new THREE.Vector3(dirSign * reach * 0.36, 0.04, 0.02),
      new THREE.Vector3(dirSign * reach * 0.72, -0.28, -0.14),
      new THREE.Vector3(dirSign * reach, -0.48, -0.28),
    ]);
    const mainBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.095, 7, false)),
      darkBarkMat
    );
    // 枯枝上沿覆雪积脊
    const snowRidgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.10, 0.30, 0.12),
      new THREE.Vector3(dirSign * reach * 0.42, 0.07, 0.01),
      new THREE.Vector3(dirSign * reach * 0.76, -0.22, -0.14),
    ]);
    const snowRidge = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(snowRidgeCurve, 10, 0.048, 6, false)),
      snowCapMat
    );
    pivot.add(mainBranch, snowRidge);

    // 次级枯松斜杈
    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.32, 0.06, 0.04),
      new THREE.Vector3(dirSign * reach * 0.62, -0.62, -0.26),
      new THREE.Vector3(dirSign * reach * 0.88, -0.96, -0.42),
    ]);
    const subBranch = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.052, 6, false)),
      darkBarkMat
    );
    pivot.add(subBranch);

    // 积雪松针冠簇（H.createLayeredFoliageCluster snowPine）
    const canopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.85,
      height: 1.75,
      depth: 1.65,
      layers: 8,
      swayAmp: 0.052,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopyA.position.set(dirSign * reach * 0.78, -0.24, -0.18);
    pivot.add(canopyA);
    foliageAnimators.push(canopyA);

    const canopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'snowPine',
      width: 2.10,
      height: 1.38,
      depth: 1.32,
      layers: 6,
      swayAmp: 0.058,
      seed: seedBase + 2,
      withShadow: false,
    });
    canopyB.position.set(dirSign * reach * 0.44, -0.64, -0.34);
    pivot.add(canopyB);
    foliageAnimators.push(canopyB);

    // 垂落冰霜藤蔓（frostBloom + ivy，柔和框住画面上角）
    const vineA = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: 'frostBloom',
      width: 1.42,
      height: 1.98,
      depth: 0.42,
      layers: 5,
      swayAmp: 0.068,
      seed: seedBase + 3,
      withShadow: false,
    });
    vineA.position.set(dirSign * reach * 0.86, -0.22, -0.24);
    pivot.add(vineA);
    foliageAnimators.push(vineA);

    holder.add(pivot);
    group.add(holder);
    boughSwayers.push({ pivot, seed: seedBase * 0.67, dirSign });
  }

  // 主画面左上枯松落地框景 + 右上霜枝斜探入镜（中心视锥 [-5.4, +5.4] 完全清空且严避顶部 UI 条）
  addFrostPineOverhang({
    rootX: -8.85,
    rootY: 6.45,
    rootZ: fgEdgeZ + 2.65, // 6.17
    dirSign: 1,
    reach: 3.05,
    withTrunk: true,
    seedBase: 801,
  });
  addFrostPineOverhang({
    rootX: 9.05,
    rootY: 6.60,
    rootZ: fgEdgeZ + 2.75, // 6.27
    dirSign: -1,
    reach: 2.95,
    withTrunk: false,
    seedBase: 811,
  });

  // 东西远端漫游续接枯松框景
  addFrostPineOverhang({
    rootX: -24.8,
    rootY: 5.85,
    rootZ: fgEdgeZ + 2.15,
    dirSign: 1,
    reach: 2.95,
    withTrunk: true,
    seedBase: 821,
  });
  addFrostPineOverhang({
    rootX: 24.8,
    rootY: 5.95,
    rootZ: fgEdgeZ + 2.15,
    dirSign: -1,
    reach: 2.95,
    withTrunk: true,
    seedBase: 831,
  });

  // 2. 左侧前景风化雪帽古石里程碑框景墩（x = -6.55, z = 5.05，稳踞左下角吃景深虚化）
  function buildForegroundMilestonePier(x, z, rotY, withLanternNiche = true) {
    const pg = new THREE.Group();
    pg.position.set(x, -0.05, z);
    pg.rotation.y = rotY;

    const plinthProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.72, 0.0),
      new THREE.Vector2(0.68, 0.24),
      new THREE.Vector2(0.56, 0.42),
      new THREE.Vector2(0.46, 0.56),
      new THREE.Vector2(0.42, 1.56),
      new THREE.Vector2(0.52, 1.72),
      new THREE.Vector2(0.48, 1.88),
      new THREE.Vector2(0.002, 2.02),
    ];
    const shaft = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(plinthProfile, 8)), coldStoneMat);
    shaft.rotation.y = Math.PI / 8;
    pg.add(shaft);

    // 碑顶厚实雪帽
    const capSnow = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.50, 12, 8)), snowCapMat);
    capSnow.scale.set(1.06, 0.46, 1.06);
    capSnow.position.y = 1.98;
    pg.add(capSnow);

    // 锻铁铭牌箍环与暖琥珀风灯小龛（零 PointLight，纯自发光点亮底角冷暖对比）
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.44, 0.025, 6, 16)), ironMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 1.48;
    pg.add(band);

    if (withLanternNiche) {
      const hook = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.045, 0.045)), ironMat);
      hook.position.set(0.44, 1.48, 0.06);
      const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.14, 6)), ironMat);
      hood.position.set(0.56, 1.40, 0.06);
      const lanternCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.075, 0.22, 6)), fgLanternGlowMat);
      lanternCore.position.set(0.56, 1.24, 0.06);
      pg.add(hook, hood, lanternCore);
    }

    // 碑脚低矮耐寒霜花灌丛（柔化石墩底缘）
    const baseBush = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: 'frostBloom',
      width: 1.28,
      height: 0.78,
      depth: 0.96,
      layers: 6,
      swayAmp: 0.04,
      seed: Math.round(Math.abs(x) * 19),
      withShadow: false,
    });
    baseBush.position.set(x < 0 ? -0.52 : 0.52, 0.02, -0.25);
    pg.add(baseBush);
    foliageAnimators.push(baseBush);

    group.add(pg);
  }

  // P1-4 外移前景古石里程碑框景墩至外翼栏口缺口（x = -9.0 / +9.5，彻底消除左缘半切悬浮石墩！）
  buildForegroundMilestonePier(-9.00, fgEdgeZ + 1.03, 0.30, true);
  buildForegroundMilestonePier(9.50, fgEdgeZ + 1.03, -0.34, true);

  // 3. 南缘唯一粗糙石砌路界护桩与拴马横木栏（严格收于外翼 |x| > 5.8 且严避远端矮石墙，零 2cm 双重穿模）
  const railSpans = [
    [-12.7, -9.4],
    [-8.6, -6.0],
    [6.2, 9.2],
    [9.8, 12.1],
  ];
  const stonePierList = [];
  const timberPostList = [];
  const timberRailList = [];
  const ironStrapList = [];
  const snowStripList = [];

  const guardZ = fgEdgeZ + 0.38; // 3.90
  for (let s = 0; s < railSpans.length; s++) {
    const [x0, x1] = railSpans[s];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    // 每段两端粗石界墩 + 中间拴马木桩
    stonePierList.push({ x: x0, y: 0.44, z: guardZ });
    stonePierList.push({ x: x1, y: 0.44, z: guardZ });

    const innerPosts = Math.max(1, Math.floor(len / 2.2) - 1);
    for (let k = 1; k <= innerPosts; k++) {
      const px = x0 + (len * k) / (innerPosts + 1);
      timberPostList.push({ x: px, y: 0.48, z: guardZ });
      ironStrapList.push({ x: px, y: 0.72, z: guardZ });
    }

    // 上下双道粗糙拴马横木 + 顶面薄雪条
    timberRailList.push({ x: mid, y: 0.74, z: guardZ, len: len - 0.24 });
    timberRailList.push({ x: mid, y: 0.40, z: guardZ, len: len - 0.24 });
    snowStripList.push({ x: mid, y: 0.80, z: guardZ, len: len - 0.32 });
  }

  const tmpObj = new THREE.Object3D();
  function addInstancedBatch(geo, mat, list, applyFn) {
    if (!list.length) return null;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i], i);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    return inst;
  }

  addInstancedBatch(new THREE.CylinderGeometry(0.20, 0.27, 0.92, 7), coldStoneMat, stonePierList, (o, it, i) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.y = i * 0.65;
  });
  addInstancedBatch(new THREE.CylinderGeometry(0.075, 0.095, 0.96, 7), timberTrimMat, timberPostList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  addInstancedBatch(new THREE.BoxGeometry(1, 0.09, 0.11), timberTrimMat, timberRailList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.len, 1, 1);
  });
  addInstancedBatch(new THREE.BoxGeometry(0.18, 0.11, 0.13), ironMat, ironStrapList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  addInstancedBatch(new THREE.BoxGeometry(1, 0.055, 0.10), snowCapMat, snowStripList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.len, 1, 1);
  });

  /* ==========================================================================
   * 【R3】中景主建筑解积木化（驿站茶棚 / 澄岚谷道牌坊 / 北境哨门 / 西界柱）
   * ========================================================================== */

  // 1. 雪松驿站茶棚（世界原点 6.5, 0, -4.8）：
  //    双跨精雕木石尖拱（置于 z=-2.85，严避前檐招牌 z=-2.48）+ 后墙凹窗拱套 + 斜撑檐托 + 压顶石线脚
  const facadeArches = [
    // (a) 驿站茶棚左跨木石尖拱（x=4.90, z=-2.85, 顶高 0.34+3.10=3.44 收于横梁下方）
    {
      x: 4.90, y: 0.34, z: -2.85, ry: 0,
      opts: { width: 2.58, height: 3.12, frameWidth: 0.21, depth: 0.26, springRatio: 0.72, tracery: false, pillarBases: true, color: 0x6f513b, accentColor: 0xdcb45c },
    },
    // (b) 驿站茶棚右跨木石尖拱（x=8.10, z=-2.85）
    {
      x: 8.10, y: 0.34, z: -2.85, ry: 0,
      opts: { width: 2.58, height: 3.12, frameWidth: 0.21, depth: 0.26, springRatio: 0.72, tracery: false, pillarBases: true, color: 0x6f513b, accentColor: 0xdcb45c },
    },
    // (c) 驿站后墙暖窗凹嵌石木拱窗框（围合 road.js (5.2, 2.0, -6.72) 平板暖窗）
    {
      x: 5.20, y: 1.42, z: -6.70, ry: 0,
      opts: { width: 1.44, height: 1.38, frameWidth: 0.14, depth: 0.20, springRatio: 0.64, tracery: false, pillarBases: false, color: 0xcbd7e6, accentColor: 0xdcb45c },
    },
    // (d) 澄岚谷道牌坊斜角木石拱券（统一做旧深雪松木与淡金线脚，告别突兀薄荷绿内框）
    {
      x: -1.50, y: 0.02, z: -4.82, ry: 0,
      opts: { width: 3.44, height: 3.80, frameWidth: 0.26, depth: 0.34, springRatio: 0.68, tracery: false, pillarBases: true, color: 0x6b4e38, accentColor: 0xdcb45c },
    },
    // (e) 北境雪松哨门斜角石拱（x=24.42, z=-1.4, ry=-PI/2 严避西面匾额 x=24.08）
    {
      x: 24.42, y: 0.02, z: -1.40, ry: -Math.PI * 0.5,
      opts: { width: 3.16, height: 4.18, frameWidth: 0.26, depth: 0.34, springRatio: 0.68, tracery: false, pillarBases: true, color: 0xb2c2d6, accentColor: 0x93c5fd },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const arch = H.createExtrudedGothicArch(tracker, fa.opts);
    arch.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) arch.rotation.y = fa.ry;
    group.add(arch);
  }

  // 驿站茶棚木构桁架斜撑、屋脊端饰与夯石台基斜切石缘（消灭平板方块感）
  const kneeBraceCoords = [
    // 茶棚前排立柱斜撑
    { x: 3.62, y: 3.22, z: -2.85, rz: 0.72 },
    { x: 6.18, y: 3.22, z: -2.85, rz: -0.72 },
    { x: 6.82, y: 3.22, z: -2.85, rz: 0.72 },
    { x: 9.38, y: 3.22, z: -2.85, rz: -0.72 },
    // 澄岚牌坊双柱内侧斜撑
    { x: -3.20, y: 3.62, z: -4.80, rz: 0.68 },
    { x: 0.20, y: 3.62, z: -4.80, rz: -0.68 },
  ];
  const braceGeo = tracker.geo(new THREE.BoxGeometry(0.12, 0.78, 0.14));
  for (let i = 0; i < kneeBraceCoords.length; i++) {
    const kb = kneeBraceCoords[i];
    const m = new THREE.Mesh(braceGeo, timberTrimMat);
    m.position.set(kb.x, kb.y, kb.z);
    m.rotation.z = kb.rz;
    group.add(m);
  }

  // 驿站台基前缘斜切石饰条 + 屋脊两端锻铁尖饰
  const plinthTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.38, 0.08, 0.22)), frostPorcelainStoneMat);
  plinthTrim.position.set(6.5, 0.34, -2.38);
  const windowSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.10, 0.26)), frostPorcelainStoneMat);
  windowSill.position.set(5.2, 1.42, -6.68);
  group.add(plinthTrim, windowSill);

  const finialGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  [2.32, 10.68].forEach((fx) => {
    const fin = new THREE.Mesh(finialGeo, brassMat);
    fin.scale.set(0.75, 1.55, 0.75);
    fin.position.set(fx, 4.95, -4.80);
    group.add(fin);
  });

  // 西端王都大道双石柱（x=-24.4, z=-0.95 / +0.85）加装精雕石座与铜箍线脚
  [-0.95, 0.85].forEach((cz) => {
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.12, 0.60)), frostPorcelainStoneMat);
    collar.position.set(-24.4, 2.16, cz);
    const base = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.22, 0.68)), coldStoneMat);
    base.position.set(-24.4, 0.11, cz);
    group.add(collar, base);
  });

  // 2. 驿站霁馆鹤梅方旗 + 避风粗呢暖帘 + 澄岚牌坊与哨门迎风澄岚织锦长旗（H.createHeraldicBannerMesh，零拉伸）
  const bannerSpecs = [
    // 雪松驿站左右前柱外侧霁馆鹤梅纹章方旗（crest_jikan_teahouse 1:1 零拉伸，严避正中木招牌）
    { x: 3.04, y: 3.38, z: -2.62, ry: 0.08,  style: 'heraldic', key: 'crest_jikan_teahouse', w: 0.86, h: 0.88, fringe: true },
    { x: 9.96, y: 3.38, z: -2.62, ry: -0.08, style: 'heraldic', key: 'crest_jikan_teahouse', w: 0.86, h: 0.88, fringe: true },
    // 驿站棚内右侧避风粗呢暖帘（褐红粗呢+淡金系带，增添旅途暖意）
    { x: 9.48, y: 3.36, z: -3.55, ry: -Math.PI * 0.42, style: 'curtain', w: 1.32, h: 2.82, p: '#6b3226', a: '#ddb66d', emblem: 'none', swallowtail: false, fringe: true },
    // 澄岚谷道牌坊双侧澄岚水镇织锦长旗（banner_chenglan_town 1:2 零拉伸，底边自带织锦流苏）
    { x: -3.96, y: 3.88, z: -4.68, ry: 0.12,  style: 'heraldic', key: 'banner_chenglan_town', w: 0.86, h: 1.72, fringe: false },
    { x: 0.96,  y: 3.88, z: -4.68, ry: -0.12, style: 'heraldic', key: 'banner_chenglan_town', w: 0.86, h: 1.72, fringe: false },
    // 北境哨门迎风双澄岚卫戍长旗（banner_chenglan_town 1:2 零拉伸）
    { x: 24.08, y: 4.18, z: -3.56, ry: -Math.PI * 0.5, style: 'heraldic', key: 'banner_chenglan_town', w: 0.90, h: 1.80, fringe: false },
    { x: 24.08, y: 4.18, z: 0.76,  ry: -Math.PI * 0.5, style: 'heraldic', key: 'banner_chenglan_town', w: 0.90, h: 1.80, fringe: false },
  ];

  const useHeraldicBanner = typeof H.createHeraldicBannerMesh === 'function';
  for (let i = 0; i < bannerSpecs.length; i++) {
    const bs = bannerSpecs[i];
    const b = (bs.style === 'heraldic' && useHeraldicBanner)
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: bs.key,
          width: bs.w,
          height: bs.h,
          hemStyle: 'straight',
          pleats: 3,
          foldDepth: 0.055,
          withRod: true,
          withFringe: bs.fringe,
          withBrackets: true,
          goldColor: 0xe5c16b,
          anchor: 'top',
        })
      : H.createDrapedFabricBanner(tracker, {
          style: bs.style === 'curtain' ? 'curtain' : 'banner',
          width: bs.w,
          height: bs.h,
          primaryColor: bs.p || '#164296',
          accentColor: bs.a || '#e5c16b',
          emblem: bs.emblem || 'none',
          swallowtail: !!bs.swallowtail,
          tieBack: bs.style === 'curtain',
          fringe: bs.fringe,
          withRod: true,
          anchor: 'top',
        });
    b.position.set(bs.x, bs.y, bs.z);
    if (bs.ry) b.rotation.y = bs.ry;
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 1.05 });
  }

  /* ==========================================================================
   * 【R4】沿官道车辙融雪冰洼倒影镜（4 处）+ 全场景建筑与道具接触阴影贴花
   * ========================================================================== */

  // 1. 4 处冷清透亮冻土融雪 / 马车辙冰洼倒影镜（精准沿车辙 z ≈ -1.00 / +1.40 分布，严避所有出口与交互）
  const puddleConfigs = [
    { x: -11.35, z: 1.38, rx: 1.92, rz: 0.72, col: 0xa6d2f8, baseOp: 0.74, seed: 81 },
    { x: -3.85,  z: 1.42, rx: 2.08, rz: 0.76, col: 0x9ccaf5, baseOp: 0.76, seed: 82 },
    { x: 4.10,   z: -0.96, rx: 2.12, rz: 0.74, col: 0xb4d6f6, baseOp: 0.76, seed: 83 },
    { x: 15.85,  z: 1.38, rx: 2.05, rz: 0.74, col: 0x96c5f2, baseOp: 0.72, seed: 84 },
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
      y: 0.020, // 高于 roadMesh y=0 与 contactShadow y=0.012，绝无 Z-fighting
    });
    puddle.position.set(pc.x, 0, pc.z);
    group.add(puddle);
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

  // 2. 全场景建筑立柱、里程碑、拴马桩、茶棚桌凳、手推车、路灯与界柱接触阴影（y = 0.012 / 0.352）
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x0f1a2d,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const roadY = 0.012;
  const plinthTopY = 0.352;

  // 驿站茶棚石基台、前阶与棚内炭炉/茶桌/双长凳接触影
  addShadow(6.5, roadY, -4.8, 7.85, 5.45, 0.42, 'rect');
  addShadow(6.2, roadY, -2.54, 4.75, 0.88, 0.38, 'rect');
  addShadow(8.35, plinthTopY, -5.35, 1.95, 1.75, 0.44, 'rect'); // 炭炉
  addShadow(5.15, plinthTopY, -4.28, 2.25, 1.32, 0.38, 'rect'); // 茶桌
  addShadow(5.05, plinthTopY, -5.58, 1.95, 0.86, 0.36, 'rect'); // 内凳
  addShadow(5.10, plinthTopY, -3.18, 1.90, 0.84, 0.36, 'rect'); // 前凳

  // 拴马桩 + 东移柴火垛 + 储水桶 + 劈柴墩
  addShadow(11.8, roadY, -3.15, 2.95, 1.55, 0.42, 'rect');
  addShadow(11.95, roadY, -5.45, 2.15, 1.45, 0.40, 'rect');
  addShadow(13.00, roadY, -5.20, 0.96, 0.96, 0.38, 'oval');
  addShadow(11.00, roadY, -5.03, 0.78, 0.78, 0.36, 'oval');

  // 古石里程碑 + 东移旅人木手推车 + 「眷寒渔」大雪堆基部（旧重复路牌残影已清理）
  addShadow(-8.5, roadY, -4.2, 2.30, 1.98, 0.44, 'rect');
  addShadow(14.85, roadY, -3.85, 2.45, 1.65, 0.42, 'oval');
  addShadow(-14.2, 0.011, -2.85, 5.4, 3.6, 0.24, 'oval');

  // 澄岚谷道牌坊双柱 + 北境雪松哨门双柱 + 西端界碑与石柱
  addShadow(-3.55, roadY, -4.8, 1.35, 1.35, 0.44, 'rect');
  addShadow(0.55, roadY, -4.8, 1.35, 1.35, 0.44, 'rect');
  addShadow(24.4, roadY, -3.3, 1.25, 1.25, 0.42, 'oval');
  addShadow(24.4, roadY, 0.5, 1.25, 1.25, 0.42, 'oval');
  addShadow(-24.2, roadY, 2.2, 1.15, 1.15, 0.38, 'oval');
  addShadow(-24.4, roadY, -0.95, 1.08, 1.08, 0.40, 'rect');
  addShadow(-24.4, roadY, 0.85, 1.08, 1.08, 0.40, 'rect');
  addShadow(-20.2, roadY, -3.5, 1.05, 0.85, 0.38, 'rect');
  addShadow(-24.1, roadY, -2.85, 0.86, 0.86, 0.34, 'oval');

  // 迁移后 3 盏铁艺风灯 + 5 座古旧石灯笼底座
  [[13.55, -2.75], [-11.25, -2.95], [21.8, -2.85]].forEach(([lx, lz]) => {
    addShadow(lx, roadY, lz, 1.12, 1.12, 0.38, 'oval');
  });
  [[-21.8, -2.9], [-16.8, -2.95], [10.65, -2.65], [16.5, -2.85], [-16.5, 3.45]].forEach(([lx, lz]) => {
    addShadow(lx, roadY, lz, 1.05, 1.05, 0.38, 'oval');
  });

  // 前景外翼左右里程碑框景墩
  addShadow(-9.00, roadY, fgEdgeZ + 1.03, 1.72, 1.72, 0.42, 'oval');
  addShadow(9.50, roadY, fgEdgeZ + 1.03, 1.72, 1.72, 0.42, 'oval');

  /* ==========================================================================
   * 【R7】林隙斜射冷暖交错体积风雪光尘（H.createSunbeamDustMotes）
   * ========================================================================== */
  const dustSpecs = [
    // 中央分岔口与澄岚牌坊斜光风雪微尘
    {
      x: -1.2, y: 3.45, z: -2.6, rz: -0.22,
      opts: { count: 78, width: 8.6, height: 5.8, depth: 4.8, colors: [0xe0f2fe, 0xbae6fd, 0xffe8a8, 0xfff8e6], size: 20, opacity: 0.68, speed: 0.34, seed: 841 },
    },
    // 驿站茶棚暖光与林隙冷光交汇微尘
    {
      x: 6.8, y: 3.25, z: -2.9, rz: -0.24,
      opts: { count: 72, width: 8.4, height: 5.4, depth: 4.6, colors: [0xffe4a8, 0xffd180, 0xbae6fd, 0xe0f2fe], size: 20, opacity: 0.70, speed: 0.32, seed: 842 },
    },
    // 西侧里程碑与白桦雪堆寒光微尘
    {
      x: -11.8, y: 3.35, z: -2.8, rz: -0.25,
      opts: { count: 56, width: 7.4, height: 5.2, depth: 4.2, colors: [0xbae6fd, 0x93c5fd, 0xe0f2fe, 0xfff6dd], size: 19, opacity: 0.64, speed: 0.36, seed: 843 },
    },
    // 东侧北境哨门风雪光尘
    {
      x: 18.2, y: 3.30, z: -2.6, rz: -0.26,
      opts: { count: 54, width: 7.2, height: 5.2, depth: 4.2, colors: [0x93c5fd, 0xe0f2fe, 0xffe9b0], size: 19, opacity: 0.64, speed: 0.38, seed: 844 },
    },
  ];

  for (let i = 0; i < dustSpecs.length; i++) {
    const ds = dustSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, ds.opts);
    dm.position.set(ds.x, ds.y, ds.z);
    if (ds.rz) dm.rotation.z = ds.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 动态更新循环 update(dt, elapsed, env) 与 100% 释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.36;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 前景石墩小灯暖光呼吸（零 PointLight）
    fgLanternGlowMat.emissiveIntensity =
      0.80 + dusk * 0.85 + night * 1.45 + lightning * 0.85 + Math.sin(elapsed * 3.1) * 0.14;

    // 2. 前景枯松斜枝、松针冠簇与垂藤随风摇曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.015 + wind * 0.036;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.2 + wind * 1.45) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.88 + bs.seed) * boughAmp * 0.45;
    }

    // 3. 驿站深蓝纹章旗、避风粗呢帘与牌坊/哨门旗帜随风鼓动
    const bannerStrength = 0.48 + wind * 1.65;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 4 处官道车辙融雪冰洼：雨雪透明度联动 + 主角踏水涟漪
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    const playerMoved =
      px !== null &&
      pz !== null &&
      prevPlayerX !== null &&
      Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.92, pe.baseOp * (0.68 + rain * 0.42));
      }
      if (playerMoved && elapsed - pe.lastStepRipple > 0.40) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.90) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 林隙斜射风雪体积微尘粒子动态更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
  }

  function dispose() {
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    if (group.parent) group.parent.remove(group);
    tracker.dispose();
  }

  return { group, update, dispose };
}

return { "enhanceNear": enhanceNear };
  })(),
  props: (function(){
'use strict';
/**
 * js/world3d/layers/road/props.js
 * 北境旅途 · 冻土官道与雪松驿站（road）— 英雄级核心道具景、次级雪松植被与原著微交互层
 *
 * 严格遵循零 import、零新增 PointLight、零每帧 GC、100% 可逆释放铁律：
 *   1. 可逆替换 road.js 驿站炭炉内 3 枚生硬圆锥火焰（dispose() 100% 复原），原位升级为层次感余烬火舌与火星
 *   2. R5 驿站暖灯体系：4 盏车床雕花防风锻铁驿灯柱（H.createCarvedLanternPost, withLight: false）+ 暖金雪面反光碟片
 *   3. R5 驿站露天避风茶歇角：粗犷实木旅人方桌 + H.createTeaServiceSet 热红茶雪瓷具 + H.createDetailedBookstack 驿站路引手札/车马登记簿 + 粗木矮凳
 *   4. R5 定制场景招牌物：
 *      ① 北上分岔木石路牌组（车床石基 + 覆雪檐帽 + 3 块手绘 CanvasTexture 木牌「南→利维莫尔镇 / 中→澄岚镇 / 北→北风堡与赫兰雪原」+ 垂冰棱）
 *      ② 驿站余烬石砌篝火坑与铁吊锅架（黑曜石圈 + 炽红炭床 + 锻铁三脚架 + LatheGeometry 炖汤铁锅 + 上升火星与汤雾，零 PointLight）
 *      ③ 驿站雪山路线油画与驿务木榜（H.createOrnateFramePainting 'alpine' + 手绘北境驿路简图告示）
 *   5. R6 墙根耐寒雪松矮灌木与冻霜花簇（H.createLayeredFoliageCluster）+ 官道自然散落物（snow/stones/leaves/papers）
 *   6. R8 2 处《转生千金》第三卷北上旅途克制轻小说口吻 [E] 微交互（严避既有 6 出口 + 4 交互，间距均 >= 3.0m）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 绘制北上分岔木牌手绘文字贴图（覆霜木纹 + 锻铁角钉 + 清晰指向字样） */
function createDirectionalBoardTex(THREE, tracker, labelText, subText, accentHex = '#93c5fd', bgHex = '#3d281a') {
  const c = makeSafeCanvas(512, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, bgHex);
  grad.addColorStop(1, '#26180f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  // 水平木纹肌理
  for (let y = 6; y < 128; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(255,235,205,0.06)' : 'rgba(12,6,2,0.14)';
    ctx.fillRect(0, y, 512, 3);
  }

  // 外框线脚与四角铁铆钉
  ctx.strokeStyle = '#d4b178';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.strokeStyle = 'rgba(224,242,254,0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14, 14, 484, 100);
  [[22, 22], [490, 22], [22, 106], [490, 106]].forEach(([rx, ry]) => {
    ctx.fillStyle = '#c8a464';
    ctx.beginPath();
    ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // 主方向汉字与小字里数注释
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbf4e2';
  ctx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", Georgia, serif';
  ctx.fillText(labelText, 256, 52);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 19px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.fillText(subText, 256, 94);

  // 牌檐顶部积雪霜线
  ctx.fillStyle = 'rgba(235,246,255,0.72)';
  ctx.fillRect(8, 0, 496, 9);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 绘制驿站北境驿路简图与雪情公告板 CanvasTexture（高反差羊皮纸+深皇家蓝+粗路线墨迹） */
function createNorthernRouteNoticeTex(THREE, tracker) {
  const c = makeSafeCanvas(512, 680);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润微旧羊皮纸底 + 四周柔和压边
  const bg = ctx.createLinearGradient(0, 0, 512, 680);
  bg.addColorStop(0, '#faf5e8');
  bg.addColorStop(0.55, '#f2e8d2');
  bg.addColorStop(1, '#e1d0b0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 680);

  // 羊皮纸细腻纤维暗纹
  ctx.fillStyle = 'rgba(120, 92, 56, 0.05)';
  for (let y = 18; y < 660; y += 16) {
    ctx.fillRect(20, y, 472, 2);
  }

  // 顶部北境驿路深皇家蓝纹章头
  const hdr = ctx.createLinearGradient(0, 18, 512, 162);
  hdr.addColorStop(0, '#0d224d');
  hdr.addColorStop(0.5, '#1658eb');
  hdr.addColorStop(1, '#0f2759');
  ctx.fillStyle = hdr;
  ctx.fillRect(18, 18, 476, 138);

  // 外层深蓝+内层鎏金双框
  ctx.strokeStyle = '#142d5e';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 476, 644);
  ctx.strokeStyle = '#dfb85c';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(26, 26, 460, 628);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff9e6';
  ctx.font = 'bold 36px "Microsoft YaHei", "PingFang SC", serif';
  ctx.fillText('北境冻土驿路简图', 256, 70);
  ctx.fillStyle = '#bae6fd';
  ctx.font = 'bold 21px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.fillText('雪松驿站 · 冬季车马雪情告示', 256, 122);

  // 地图区淡淡山脉轮廓线描 + 右上角简化罗盘星标
  ctx.strokeStyle = 'rgba(30, 58, 118, 0.24)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(46, 266);
  ctx.lineTo(96, 212);
  ctx.lineTo(138, 250);
  ctx.lineTo(192, 198);
  ctx.lineTo(240, 238);
  ctx.stroke();

  // 罗盘北向标
  ctx.save();
  ctx.translate(432, 212);
  ctx.strokeStyle = '#163875';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1658eb';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(7, 0);
  ctx.lineTo(0, -6);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0f2552';
  ctx.font = 'bold 14px serif';
  ctx.fillText('北', 0, -32);
  ctx.restore();

  // 加粗清晰北上双轨路线（外白光晕 + 粗深蓝实虚驿道）
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(86, 422);
  ctx.quadraticCurveTo(182, 382, 248, 330);
  ctx.quadraticCurveTo(318, 274, 412, 224);
  ctx.stroke();

  ctx.strokeStyle = '#1646a8';
  ctx.lineWidth = 5.5;
  ctx.setLineDash([14, 9]);
  ctx.beginPath();
  ctx.moveTo(86, 422);
  ctx.quadraticCurveTo(182, 382, 248, 330);
  ctx.quadraticCurveTo(318, 274, 412, 224);
  ctx.stroke();
  ctx.setLineDash([]);

  const stops = [
    { x: 86,  y: 422, col: '#c2410c', label: '利维莫尔镇', dx: 18, dy: 28 },
    { x: 248, y: 330, col: '#047857', label: '澄岚镇（谷道）', dx: 0, dy: 30 },
    { x: 338, y: 266, col: '#1658eb', label: '北风堡', dx: 8, dy: 28 },
    { x: 412, y: 224, col: '#0284c7', label: '赫兰雪原', dx: -16, dy: -26 },
  ];
  stops.forEach((st) => {
    ctx.fillStyle = st.col;
    ctx.beginPath();
    ctx.arc(st.x, st.y, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px "Microsoft YaHei", "PingFang SC", serif';
    ctx.fillText(st.label, st.x + st.dx, st.y + st.dy);
  });

  // 驿站高反差手写路况备注分隔线
  ctx.strokeStyle = '#1d4088';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(44, 478);
  ctx.lineTo(468, 478);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 21px "Microsoft YaHei", "PingFang SC", serif';
  [
    '• 澄岚谷道晴好，青石小径无积冰',
    '• 往北风堡山道晨间薄霜，马车缓行',
    '• 驿站余烬炭锅全天温热，过客自取',
    '• 封雪前末班货车定于三日后启程',
  ].forEach((ln, idx) => {
    ctx.fillText(ln, 44, 514 + idx * 36);
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔和分层火焰与汤雾粒子共享软圆精灵贴图 */
function createSoftFlameTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(64, 72, 6, 64, 64, 58);
  g.addColorStop(0.0, 'rgba(255, 252, 232, 0.96)');
  g.addColorStop(0.28, 'rgba(255, 192, 92, 0.78)');
  g.addColorStop(0.62, 'rgba(255, 96, 32, 0.34)');
  g.addColorStop(1.0, 'rgba(180, 36, 12, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, interactables: [], dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'road_props_layer';

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // PBR 共用精制材质（绝不将共享 worldTex 加入 tracker.tex）
  const woodBump = (worldTex && worldTex.bumps && (worldTex.bumps.walnut || worldTex.bumps.wood)) || null;
  const woodRough = (worldTex && worldTex.roughness && (worldTex.roughness.walnut || worldTex.roughness.wood)) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarRough = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const ironBump = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.5, 1.5)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5)
    : null;

  const cedarDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3222,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.018,
    roughnessMap: woodRough,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const cedarWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x7d5536,
    map: warmPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.015,
    roughnessMap: woodRough,
    roughness: 0.74,
    metalness: 0.04,
  }));

  const frostStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9aa9bc,
    bumpMap: ashlarBump,
    bumpScale: 0.026,
    roughnessMap: ashlarRough,
    roughness: 0.80,
    metalness: 0.06,
  }));

  const basaltMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x262d38,
    bumpMap: ashlarBump,
    bumpScale: 0.032,
    roughness: 0.86,
    metalness: 0.10,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x1d232e,
    bumpMap: ironBump,
    bumpScale: 0.018,
    roughnessMap: ironRough,
    roughness: 0.40,
    metalness: 0.84,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    roughness: 0.28,
    metalness: 0.88,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xf0f7ff,
    roughness: 0.52,
    metalness: 0.02,
    clearcoat: 0.36,
    clearcoatRoughness: 0.42,
  }));

  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf0ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.18,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
  }));

  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const softFlameTex = createSoftFlameTex(THREE, tracker);

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const rainWetMats = [cedarDarkMat, cedarWarmMat, basaltMat];
  const baseRoughness = [0.78, 0.74, 0.86];

  /* ==========================================================================
   * 【1080p 审图纠偏】可逆替换 road.js 驿站炭炉内 3 枚硬圆锥火焰为层次感柔和余烬火舌
   * ========================================================================== */
  const maskedRoughProps = [];
  if (built && built.group) {
    built.group.traverse((obj) => {
      if (
        obj &&
        obj.isMesh &&
        obj.geometry &&
        obj.geometry.type === 'ConeGeometry' &&
        obj.material &&
        obj.material.blending === THREE.AdditiveBlending &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radius <= 0.22 &&
        obj.geometry.parameters.height <= 0.50
      ) {
        maskedRoughProps.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    });
  }

  // 在凹嵌砖拱炭炉灶口前方（世界坐标 8.35, 0.85, -4.68，即 z_local ≈ +0.67）构建炽亮分层炉火舌
  const hearthTongues = [];
  const hearthOriginX = 8.35;
  const hearthOriginY = 0.85;
  const hearthOriginZ = -4.69;
  const hearthColors = [0xff4e14, 0xff8a24, 0xffcc52, 0xfff0b2, 0xff6e1e];
  for (let i = 0; i < 5; i++) {
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: softFlameTex || glowDiscTex,
      color: hearthColors[i],
      transparent: true,
      opacity: 0.90 - i * 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.position.set(hearthOriginX + (i - 2.0) * 0.11, hearthOriginY + (i % 3) * 0.045, hearthOriginZ + (i % 2) * 0.035);
    sp.scale.set(0.50 - i * 0.04, 0.64 - i * 0.05, 1);
    group.add(sp);
    hearthTongues.push({
      sp,
      mat: sm,
      baseX: sp.position.x,
      baseY: sp.position.y,
      baseW: 0.50 - i * 0.04,
      baseH: 0.64 - i * 0.05,
      phase: i * 1.45,
    });
  }

  /* ==========================================================================
   * 【R5 · 一】4 盏车床雕花防风锻铁驿灯柱（withLight: false，零新增 PointLight！）
   * 全部退守中央前景 x ∈ [-6, +7] 之外的左右外翼路肩，绝不切割路牌文字与茶棚入口
   * ========================================================================== */
  const carvedLanternSpecs = [
    { x: -9.8,  z: 3.38,  style: 'curved',   height: 2.85, ry: Math.PI * 0.55, tag: 'signpost' },
    { x: 10.2,  z: 3.38,  style: 'curved',   height: 2.85, ry: Math.PI * 0.45, tag: 'firepit' },
    { x: -17.2, z: -2.65, style: 'standing', height: 3.15, ry: 0.0, tag: 'west' },
    { x: 17.6,  z: -2.65, style: 'standing', height: 3.15, ry: 0.0, tag: 'east' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.42, 24));
  poolGeo.rotateX(-Math.PI * 0.5);

  carvedLanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffc666,
      ironColor: 0x1c2330,
      goldTrim: true,
      withLight: false, // 严格遵守零新增 PointLight 预算！
      withShadow: true,
      scale: 1.0,
    });
    post.position.set(spec.x, 0, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffca72,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    const ox = spec.style === 'curved' ? Math.cos(spec.ry) * 0.56 : 0;
    const oz = spec.style === 'curved' ? -Math.sin(spec.ry) * 0.56 : 0;
    pool.position.set(spec.x + ox, 0.014, spec.z + oz);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.55, tag: spec.tag });
  });

  /* ==========================================================================
   * 【R5 · 二】驿站露天避风茶歇角（x: +1.75, z: -2.85，独立留白严避牌坊与茶棚台基）
   * 实木粗犷旅人方桌 + H.createTeaServiceSet + H.createDetailedBookstack + 双粗木方凳
   * ========================================================================== */
  const outdoorTeaGroup = new THREE.Group();
  outdoorTeaGroup.name = 'road_outdoor_tea_corner';
  outdoorTeaGroup.position.set(1.75, 0, -2.85);
  outdoorTeaGroup.rotation.y = -0.06;
  group.add(outdoorTeaGroup);

  // 粗犷实木旅人方桌（桌高 0.78，带横撑与锻铁角码 + 接触阴影）
  const tblTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.28, 0.075, 0.80)), cedarWarmMat);
  tblTop.position.y = 0.75;
  tblTop.castShadow = true;
  tblTop.receiveShadow = true;
  outdoorTeaGroup.add(tblTop);

  const tblApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.11, 0.66)), cedarDarkMat);
  tblApron.position.y = 0.67;
  outdoorTeaGroup.add(tblApron);

  const legGeo = tracker.geo(new THREE.BoxGeometry(0.085, 0.72, 0.085));
  [[-0.52, -0.29], [0.52, -0.29], [-0.52, 0.29], [0.52, 0.29]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, cedarDarkMat);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    const bracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.105, 0.07, 0.105)), forgedIronMat);
    bracket.position.set(lx, 0.65, lz);
    outdoorTeaGroup.add(leg, bracket);
  });
  const stretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.04, 0.06, 0.07)), cedarDarkMat);
  stretcher.position.set(0, 0.22, 0);
  outdoorTeaGroup.add(
    stretcher,
    H.createContactShadowDecal(tracker, { w: 1.64, d: 1.16, opacity: 0.44, y: 0.012, shape: 'rect' })
  );

  // 热红茶暖壶与雪瓷杯（H.createTeaServiceSet，自带袅袅白气）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.88,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf4f9ff,
    goldColor: 0xdcb45c,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(0.28, 0.79, 0.02);
  teaService.rotation.y = 0.22;
  outdoorTeaGroup.add(teaService);

  // 北境驿站路引手札、车马登记簿与折角地图（H.createDetailedBookstack）
  const ledgerBookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.78,
    seed: 88,
    withShadow: true,
  });
  ledgerBookstack.position.set(-0.36, 0.79, -0.02);
  ledgerBookstack.rotation.y = 0.16;
  outdoorTeaGroup.add(ledgerBookstack);

  // 桌旁两只粗木旅人矮凳（各自接触阴影接地）
  function buildTimberStool(sx, sz, ry) {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    sg.rotation.y = ry;
    const seat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.055, 0.36)), cedarWarmMat);
    seat.position.y = 0.44;
    seat.castShadow = true;
    sg.add(seat);
    const sLegGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.032, 0.44, 6));
    [[-0.16, -0.11], [0.16, -0.11], [-0.16, 0.11], [0.16, 0.11]].forEach(([lx, lz]) => {
      const l = new THREE.Mesh(sLegGeo, cedarDarkMat);
      l.position.set(lx, 0.22, lz);
      sg.add(l);
    });
    sg.add(H.createContactShadowDecal(tracker, { w: 0.66, d: 0.56, opacity: 0.36, y: 0.012, shape: 'rect' }));
    return sg;
  }
  outdoorTeaGroup.add(buildTimberStool(-0.82, 0.08, 0.22));
  outdoorTeaGroup.add(buildTimberStool(0.32, 0.62, -0.18));

  /* ==========================================================================
   * 【R5 · 三】定制场景招牌物①：全场景唯一北上分岔木石路牌组（x: -5.55, z: -3.05）
   * 利落深青石八角阶梯基座（暗灰缝+锻铁柱箍，告别融化雪团感）+ 覆雪檐帽 + 3 块清晰指向木牌
   * ========================================================================== */
  const signpostGroup = new THREE.Group();
  signpostGroup.name = 'road_bifurcation_signpost';
  signpostGroup.position.set(-5.55, 0, -3.05);
  signpostGroup.rotation.y = 0.12;
  group.add(signpostGroup);

  // 利落深青灰石（0x5e6e82）八角阶梯石座 + 暗色灰浆缝线 + 锻铁柱脚箍
  const slatePlinthMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5e6e82,
    bumpMap: ashlarBump,
    bumpScale: 0.028,
    roughnessMap: ashlarRough,
    roughness: 0.76,
    metalness: 0.08,
    flatShading: true,
  }));
  const slateMortarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a3444,
    roughness: 0.90,
    metalness: 0.05,
  }));

  const spBaseStone = new THREE.Group();
  const spTierSpecs = [
    { rt: 0.41, rb: 0.44, h: 0.15, y: 0.075, mat: slatePlinthMat },
    { rt: 0.365, rb: 0.365, h: 0.024, y: 0.162, mat: slateMortarMat },
    { rt: 0.33, rb: 0.36, h: 0.22, y: 0.284, mat: slatePlinthMat },
    { rt: 0.29, rb: 0.29, h: 0.022, y: 0.405, mat: slateMortarMat },
    { rt: 0.27, rb: 0.31, h: 0.13, y: 0.48, mat: slatePlinthMat },
    { rt: 0.19, rb: 0.25, h: 0.10, y: 0.595, mat: slatePlinthMat },
  ];
  spTierSpecs.forEach((ts) => {
    const tier = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(ts.rt, ts.rb, ts.h, 8)), ts.mat);
    tier.rotation.y = Math.PI / 8;
    tier.position.y = ts.y;
    tier.castShadow = true;
    tier.receiveShadow = true;
    spBaseStone.add(tier);
  });
  // 锻铁八角柱脚包箍与四颗角螺栓
  const spIronCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.155, 0.17, 0.16, 8)), forgedIronMat);
  spIronCollar.rotation.y = Math.PI / 8;
  spIronCollar.position.y = 0.72;
  spBaseStone.add(spIronCollar);

  // 铁箍加固厚实雪松主柱
  const spPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.132, 2.74, 10)), cedarDarkMat);
  spPost.position.y = 2.04;
  spPost.castShadow = true;
  [0.86, 1.48, 2.95].forEach((ry) => {
    const band = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.128, 0.018, 6, 16)), forgedIronMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = ry;
    signpostGroup.add(band);
  });

  // 顶部双坡避雪檐帽 + 厚雪顶 + 挂冰棱
  const spEaveL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.08, 0.62)), cedarDarkMat);
  spEaveL.position.set(-0.44, 3.38, 0);
  spEaveL.rotation.z = 0.38;
  const spEaveR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.08, 0.62)), cedarDarkMat);
  spEaveR.position.set(0.44, 3.38, 0);
  spEaveR.rotation.z = -0.38;
  const spSnowL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.09, 0.60)), snowCapMat);
  spSnowL.position.set(-0.44, 3.46, 0);
  spSnowL.rotation.z = 0.38;
  const spSnowR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.14, 0.09, 0.60)), snowCapMat);
  spSnowR.position.set(0.44, 3.46, 0);
  spSnowR.rotation.z = -0.38;
  const spFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.10, 0)), brassMat);
  spFinial.position.set(0, 3.74, 0);
  signpostGroup.add(spBaseStone, spPost, spEaveL, spEaveR, spSnowL, spSnowR, spFinial);

  // 檐下 6 枚晶莹冰棱
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.028, 0.28, 5));
  for (let i = 0; i < 6; i++) {
    const ic = new THREE.Mesh(icicleGeo, icicleMat);
    const ix = -0.78 + (i / 5) * 1.56;
    ic.position.set(ix, 3.16 - (i % 2) * 0.04, 0.28);
    ic.rotation.x = Math.PI;
    ic.scale.setScalar(0.85 + (i % 3) * 0.22);
    signpostGroup.add(ic);
  }

  // 3 块箭头切角木指路牌（ExtrudeGeometry 箭尾造型 + 清晰手绘 CanvasTexture）
  const boardDefs = [
    {
      y: 2.74, offX: -0.22, dir: -1, ry: 0.06,
      title: '南 → 利维莫尔镇', sub: '领地滨水主街 · 王都大道', accent: '#fde68a', bg: '#462c1c',
    },
    {
      y: 2.26, offX: 0.06, dir: 1, ry: -0.05,
      title: '中 → 澄岚镇', sub: '清溪草叶渡 · 霁馆剑道庭院', accent: '#6ee7b7', bg: '#273a32',
    },
    {
      y: 1.78, offX: 0.24, dir: 1, ry: 0.08,
      title: '北 → 北风堡与赫兰雪原', sub: '极北冻土哨道 · 霜林驿站', accent: '#93c5fd', bg: '#22334c',
    },
  ];

  const signpostGlowMats = [];
  boardDefs.forEach((bd) => {
    const tex = createDirectionalBoardTex(THREE, tracker, bd.title, bd.sub, bd.accent, bd.bg);
    const faceMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(bd.accent),
      emissiveIntensity: 0.06,
      roughness: 0.68,
    }));
    signpostGlowMats.push(faceMat);

    // 切角木牌体 + 箭头尾端
    const plank = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.76, 0.36, 0.075)),
      [cedarDarkMat, cedarDarkMat, cedarDarkMat, cedarDarkMat, faceMat, cedarDarkMat]
    );
    plank.position.set(bd.offX, bd.y, 0.09);
    plank.rotation.y = bd.ry;
    plank.castShadow = true;

    const tipShape = new THREE.Shape();
    tipShape.moveTo(0, -0.18);
    tipShape.lineTo(0.24 * bd.dir, 0);
    tipShape.lineTo(0, 0.18);
    tipShape.closePath();
    const tipGeo = tracker.geo(new THREE.ExtrudeGeometry(tipShape, {
      depth: 0.072,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    }));
    tipGeo.translate(0, 0, -0.036);
    const tipMesh = new THREE.Mesh(tipGeo, cedarDarkMat);
    tipMesh.position.set(bd.offX + bd.dir * 0.87, bd.y, 0.09);
    tipMesh.rotation.y = bd.ry;

    // 牌顶覆霜条
    const frostStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.72, 0.042, 0.078)), snowCapMat);
    frostStrip.position.set(bd.offX, bd.y + 0.195, 0.09);
    frostStrip.rotation.y = bd.ry;

    signpostGroup.add(plank, tipMesh, frostStrip);
  });

  signpostGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.56, d: 1.48, opacity: 0.46, y: 0.013, shape: 'oval' })
  );

  /* ==========================================================================
   * 【R5 · 四】定制场景招牌物②：驿站余烬石砌篝火坑与铁吊锅架（移至无遮挡开阔歇脚空地 x: +4.25, z: +1.25）
   * 黑曜石圈 + 炽红炭床 + 锻铁三脚架 + LatheGeometry 铸铁炖汤锅 + 上升火星与汤雾（零 PointLight！）
   * ========================================================================== */
  const firepitGroup = new THREE.Group();
  firepitGroup.name = 'road_ember_cauldron_pit';
  firepitGroup.position.set(4.25, 0, 1.25);
  group.add(firepitGroup);

  firepitGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.38, d: 2.24, opacity: 0.48, y: 0.012, shape: 'oval' })
  );

  // 12 块不规则黑曜石/玄武岩围坑石块
  const stoneGeo = tracker.geo(new THREE.DodecahedronGeometry(0.22, 1));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = 0.72 + (i % 2) * 0.05;
    const st = new THREE.Mesh(stoneGeo, basaltMat);
    st.position.set(Math.cos(a) * r, 0.14 + (i % 3) * 0.025, Math.sin(a) * r);
    st.rotation.set(i * 0.5, a, i * 0.3);
    st.scale.set(1.18, 0.76 + (i % 2) * 0.20, 0.96);
    st.castShadow = true;
    firepitGroup.add(st);
  }

  // 炽红余烬炭床 + 交叉焦炭木柴
  const pitEmberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b1208,
    emissive: new THREE.Color(0xff521b),
    emissiveIntensity: 2.1,
    roughness: 0.72,
  }));
  const emberBed = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.62, 0.68, 0.12, 14)), pitEmberMat);
  emberBed.position.y = 0.07;
  firepitGroup.add(emberBed);

  const charLogGeo = tracker.geo(new THREE.CylinderGeometry(0.055, 0.068, 0.76, 7));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI + 0.3;
    const lg = new THREE.Mesh(charLogGeo, basaltMat);
    lg.position.set(Math.cos(a) * 0.12, 0.16, Math.sin(a) * 0.12);
    lg.rotation.set(Math.PI * 0.44, a, 0.24);
    firepitGroup.add(lg);
  }

  // 坑心暖光柔晕精灵（零 PointLight，纯自发光+加色混合提供柔和暖光氛围）
  const pitGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: softFlameTex || glowDiscTex,
    color: 0xff8a30,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pitGlowSprite = new THREE.Sprite(pitGlowMat);
  pitGlowSprite.position.set(0, 0.34, 0);
  pitGlowSprite.scale.set(1.35, 1.10, 1);
  firepitGroup.add(pitGlowSprite);

  const pitFloorWashMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xff8228,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pitFloorWash = new THREE.Mesh(poolGeo, pitFloorWashMat);
  pitFloorWash.scale.setScalar(1.35);
  pitFloorWash.position.y = 0.015;
  firepitGroup.add(pitFloorWash);

  // 锻铁三脚吊锅架（3 根斜铁杆 + 顶部铁环 + 垂挂铁链）
  const legLen = 1.98;
  const tripodLegGeo = tracker.geo(new THREE.CylinderGeometry(0.024, 0.032, legLen, 8));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const pole = new THREE.Mesh(tripodLegGeo, forgedIronMat);
    pole.position.set(Math.cos(a) * 0.46, 0.86, Math.sin(a) * 0.46);
    pole.rotation.z = Math.cos(a) * 0.44;
    pole.rotation.x = -Math.sin(a) * 0.44;
    pole.castShadow = true;
    firepitGroup.add(pole);
  }
  const apexRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.10, 0.02, 8, 16)), forgedIronMat);
  apexRing.position.set(0, 1.66, 0);
  apexRing.rotation.x = Math.PI * 0.5;
  const chainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 6)), forgedIronMat);
  chainRod.position.set(0, 1.35, 0);
  firepitGroup.add(apexRing, chainRod);

  // 车床旋削铸铁炖汤大吊锅（LatheGeometry 锅腹 + 弧形铁提梁 + 浓汤液面 + 木柄汤勺）
  const cauldronPivot = new THREE.Group();
  cauldronPivot.position.set(0, 1.06, 0);
  const cauldronProfile = [
    new THREE.Vector2(0.002, -0.44),
    new THREE.Vector2(0.18, -0.43),
    new THREE.Vector2(0.32, -0.34),
    new THREE.Vector2(0.36, -0.20),
    new THREE.Vector2(0.30, -0.06),
    new THREE.Vector2(0.34, -0.01),
    new THREE.Vector2(0.28, -0.01),
    new THREE.Vector2(0.26, -0.08),
  ];
  const cauldronBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(cauldronProfile, 18)), forgedIronMat);
  cauldronBody.castShadow = true;
  const bailArc = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.31, 0.016, 6, 18, Math.PI)), forgedIronMat);
  bailArc.position.y = -0.02;
  const stewSurface = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.275, 16)),
    tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xb96a2a,
      emissive: new THREE.Color(0x522108),
      emissiveIntensity: 0.35,
      roughness: 0.16,
      clearcoat: 0.85,
    }))
  );
  stewSurface.rotation.x = -Math.PI * 0.5;
  stewSurface.position.y = -0.05;
  const ladleHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.015, 0.48, 6)), cedarWarmMat);
  ladleHandle.position.set(0.18, 0.08, 0.06);
  ladleHandle.rotation.z = -0.52;
  cauldronPivot.add(cauldronBody, bailArc, stewSurface, ladleHandle);
  firepitGroup.add(cauldronPivot);

  // 篝火旁半截原木歇脚坐墩（x: +1.18, z: +0.18）
  const seatLog = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.20, 0.22, 1.18, 10)), cedarDarkMat);
  seatLog.rotation.z = Math.PI * 0.5;
  seatLog.rotation.y = -0.32;
  seatLog.position.set(1.26, 0.21, 0.22);
  seatLog.castShadow = true;
  const seatShadow = H.createContactShadowDecal(tracker, { w: 1.38, d: 0.68, opacity: 0.38, y: 0.012, shape: 'rect' });
  seatShadow.position.set(1.26, 0.012, 0.22);
  seatShadow.rotation.y = -0.32;
  firepitGroup.add(seatLog, seatShadow);

  // 篝火坑持续飘升余烬火星粒子 + 铁锅氤氲炖汤白气（对象池，零每帧 GC）
  const pitSparks = [];
  const sparkGeo = tracker.geo(new THREE.OctahedronGeometry(0.028, 0));
  for (let i = 0; i < 18; i++) {
    const sm = tracker.mat(new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xffe494 : 0xff7e26,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const mesh = new THREE.Mesh(sparkGeo, sm);
    firepitGroup.add(mesh);
    pitSparks.push({
      mesh,
      mat: sm,
      life: i / 18,
      seed: i * 1.93,
      rad: 0.08 + (i % 5) * 0.075,
    });
  }

  const brothSteam = [];
  for (let i = 0; i < 6; i++) {
    const bm = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xfff5e4,
      transparent: true,
      opacity: 0.20,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(bm);
    firepitGroup.add(sp);
    brothSteam.push({ sp, mat: bm, life: i / 6, seed: i * 2.15 });
  }

  /* ==========================================================================
   * 【R5 · 五】定制场景招牌物③：驿站雪山路线油画与驿务木榜（西移至里程碑亭西侧 x: -12.05, z: -4.35）
   * 让澄岚谷道牌坊与双翠金垂旗彻底对称舒朗！H.createOrnateFramePainting 'alpine' seed: 1 真雪山油画
   * ========================================================================== */
  const boardGroup = new THREE.Group();
  boardGroup.name = 'road_alpine_route_board';
  boardGroup.position.set(-12.05, 0, -4.35);
  boardGroup.rotation.y = 0.22;
  group.add(boardGroup);

  boardGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.66, d: 1.18, opacity: 0.44, y: 0.012, shape: 'rect' })
  );

  // 左右石砌柱础 + 雪松木立柱 + 背板与覆雪小檐
  [-1.08, 1.08].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.22, 0.30)), frostStoneMat);
    plinth.position.set(px, 0.11, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 2.28, 0.13)), cedarDarkMat);
    post.position.set(px, 1.24, 0);
    post.castShadow = true;
    boardGroup.add(plinth, post);
  });
  const backing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.12, 1.30, 0.08)), cedarDarkMat);
  backing.position.set(0, 1.44, 0);
  backing.castShadow = true;
  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.26, 0.07, 0.20)), cedarWarmMat);
  ledge.position.set(0, 0.76, 0.04);
  const eaveF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.08, 0.54)), cedarDarkMat);
  eaveF.position.set(0, 2.44, 0.18);
  eaveF.rotation.x = 0.44;
  const eaveB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.08, 0.50)), cedarDarkMat);
  eaveB.position.set(0, 2.44, -0.16);
  eaveB.rotation.x = -0.44;
  const eaveSnowF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.60, 0.07, 0.50)), snowCapMat);
  eaveSnowF.position.set(0, 2.51, 0.18);
  eaveSnowF.rotation.x = 0.44;
  boardGroup.add(backing, ledge, eaveF, eaveB, eaveSnowF);

  // 左侧：H.createOrnateFramePainting 'alpine' seed: 1 -> painting_gallery_alpine 真雪山油画
  const alpinePainting = H.createOrnateFramePainting(tracker, {
    width: 1.18,
    height: 0.94,
    frameWidth: 0.085,
    subject: 'alpine',
    seed: 1,
    frameColor: 0xdcb45c,
    withLightBar: true,
    withPointLight: false, // 严格零新增 PointLight
    scale: 1.0,
  });
  alpinePainting.position.set(-0.36, 1.44, 0.055);
  boardGroup.add(alpinePainting);

  // 右侧：北境冻土驿路简图手绘木榜
  const noticeTex = createNorthernRouteNoticeTex(THREE, tracker);
  const noticeFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.96, 0.04)), brassMat);
  noticeFrame.position.set(0.62, 1.44, 0.06);
  const noticePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.68, 0.90)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: noticeTex, roughness: 0.72 }))
  );
  noticePlane.position.set(0.62, 1.44, 0.084);
  boardGroup.add(noticeFrame, noticePlane);

  /* ==========================================================================
   * 【R6】次级微细节：耐寒雪松矮灌木/冻霜花簇 + 官道边缘自然散落物（严避茶棚转角与室内地坪）
   * ========================================================================== */
  const shrubSpecs = [
    { x: 2.15,  z: -4.85, variant: 'bush',      style: 'snowPine',   w: 1.05, h: 0.74, d: 0.88, seed: 851 },
    { x: 11.00, z: -3.55, variant: 'bush',      style: 'snowPine',   w: 0.98, h: 0.70, d: 0.84, seed: 852 },
    { x: -6.25, z: -4.45, variant: 'flowerbed', style: 'frostBloom', w: 1.04, h: 0.54, d: 0.74, seed: 853 },
    { x: -9.52, z: -3.72, variant: 'bush',      style: 'snowPine',   w: 1.24, h: 0.80, d: 0.94, seed: 854 },
    { x: -3.96, z: -4.46, variant: 'flowerbed', style: 'frostBloom', w: 1.14, h: 0.58, d: 0.78, seed: 855 },
    { x: 0.98,  z: -4.46, variant: 'flowerbed', style: 'frostBloom', w: 1.14, h: 0.58, d: 0.78, seed: 856 },
    { x: 6.55,  z: 3.62,  variant: 'bush',      style: 'snowPine',   w: 1.12, h: 0.62, d: 0.82, seed: 857 },
    { x: 16.85, z: -3.20, variant: 'bush',      style: 'snowPine',   w: 1.26, h: 0.84, d: 0.96, seed: 858 },
    // 南缘近景路肩低矮雪松灌丛（点缀风蚀雪辙层次，严避中央视廊）
    { x: -4.85, z: 4.18,  variant: 'bush',      style: 'snowPine',   w: 1.18, h: 0.52, d: 0.78, seed: 859 },
    { x: 5.25,  z: 4.22,  variant: 'bush',      style: 'snowPine',   w: 1.14, h: 0.50, d: 0.76, seed: 860 },
  ];

  shrubSpecs.forEach((sh) => {
    const cluster = H.createLayeredFoliageCluster(tracker, {
      variant: sh.variant,
      style: sh.style,
      width: sh.w,
      height: sh.h,
      depth: sh.d,
      layers: 6,
      seed: sh.seed,
      swayAmp: 0.042,
      withShadow: true,
    });
    cluster.position.set(sh.x, 0, sh.z);
    group.add(cluster);
    foliageItems.push(cluster);
  });

  // 官道边缘自然散落物（snow 积雪块 / stones 冻土碎石 / leaves 枯桦落叶 / papers 旧驿报与马车票根）
  const scatterSpecs = [
    // 积雪块（沿路缘自然收边）
    { x: -10.2, z: -2.68, opts: { type: 'snow', count: 14, width: 4.8, depth: 0.95, scale: 0.82, seed: 901 } },
    { x: -3.1,  z: 2.86,  opts: { type: 'snow', count: 16, width: 6.4, depth: 0.88, scale: 0.78, seed: 902 } },
    { x: 7.4,   z: 2.88,  opts: { type: 'snow', count: 16, width: 6.8, depth: 0.88, scale: 0.80, seed: 903 } },
    { x: 15.6,  z: -2.76, opts: { type: 'snow', count: 14, width: 5.2, depth: 0.95, scale: 0.82, seed: 904 } },
    // 冻土碎石（沿马车辙边缘散落）
    { x: -7.8,  z: -2.08, opts: { type: 'stones', count: 24, width: 8.6, depth: 0.72, scale: 0.78, color: 0x7b889c, seed: 911 } },
    { x: 0.6,   z: 2.38,  opts: { type: 'stones', count: 26, width: 10.5, depth: 0.68, scale: 0.76, color: 0x758296, seed: 912 } },
    { x: 10.2,  z: -2.18, opts: { type: 'stones', count: 24, width: 9.0, depth: 0.72, scale: 0.78, color: 0x7a879a, seed: 913 } },
    // 枯桦落叶（路牌、茶歇角与澄岚谷口）
    { x: -5.3,  z: -2.15, opts: { type: 'leaves', count: 18, width: 3.4, depth: 1.4, scale: 0.84, color: 0xe6c87a, seed: 921 } },
    { x: 1.75,  z: -2.05, opts: { type: 'leaves', count: 16, width: 3.2, depth: 1.2, scale: 0.82, color: 0xdcb464, seed: 922 } },
    { x: -1.4,  z: -3.25, opts: { type: 'leaves', count: 18, width: 3.6, depth: 1.8, scale: 0.84, color: 0xe8cc82, seed: 923 } },
    // 被风卷落的旧驿报与马车票根（木榜与路牌下方干燥路面）
    { x: -11.65, z: -3.25, opts: { type: 'papers', count: 5, radius: 0.95, scale: 0.86, color: 0x1658eb, y: 0.024, seed: 931 } },
    { x: -5.15,  z: -2.18, opts: { type: 'papers', count: 4, radius: 0.88, scale: 0.82, color: 0x9b1c2c, y: 0.024, seed: 932 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  /* ==========================================================================
   * 【R8】2 处原著第三卷北上旅途气质 [E] 微交互（严避既有 6 出口 + 4 交互）
   *   1. road_fork_signpost          @ (-5.45, -1.55) r=1.75 (距最近里程碑 3.05m, 澄岚出口 3.99m)
   *   2. road_ember_cauldron_ledger  @ ( 2.65,  1.45) r=1.75 (距茶棚炭炉 5.04m, 澄岚出口 5.46m)
   * ========================================================================== */
  const fxState = {
    signTimer: 0,
    signTotal: 4.0,
    signDialogIdx: 0,

    pitTimer: 0,
    pitTotal: 4.4,
    pitDialogIdx: 0,
  };

  const signpostLines = [
    '木牌漆面被北风刮得发白，三行地名倒还清楚——「南往利维莫尔镇」「中入澄岚镇」「北抵北风堡与赫兰雪原」。……回头看一眼，利维莫尔的方向早就被白桦林挡严实了。',
    '最底下那块指往赫兰雪原的松木板挂着一排细冰棱，侧面还刻着半截驿夫留下的记号：「雪封山道前尚可通车」。算算时日，刚好够先去澄岚镇歇上几天。',
    '石座背阴面卡着半张被冻硬的旧马车票根，墨迹化开了一半，只能辨出「王都东门」几个字。大概是哪位赶路的商贩掏口袋时漏掉的吧。',
    '风穿过分岔口时总带着一股干冷的松脂味。往北走的路越往后越静，不过只要包里还有干粮和暖手用的魔导暖石，慢慢走倒也不算难熬。',
  ];

  const cauldronLedgerLines = [
    '黑石火坑里还压着一层暗红的松炭，铁吊锅里炖着洋葱根茎汤，锅盖边偶尔噗地冒出一缕白气。驿站老板倒是实诚，连路边这口添柴的余烬火都一直温着。',
    '翻了翻路边茶桌上的车马登记簿，最近几页尽是运送冬麦与皮毛的商队，墨水字迹冻得有些发涩。我在末行随便画了个小雪花印子，姑且算作来过一趟。',
    '折了角的北境驿路简图上，北风堡与赫兰之间用炭笔圈出几处避风石屋。真要一路走到极北，看来还是得先在澄岚把厚斗篷和靴底再检查一遍。',
    '摊开掌心在铁锅边烤了片刻，指尖总算回过点暖意。远处的雪松林安静得很，只有炭火偶尔噼啪轻响一声，倒让人有点舍不得立刻起身赶路。',
  ];

  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, 0, z);
    group.add(m.group);
    interactMarkers.push(m);
  }
  addPropMarker(-5.55, -1.65, 0x93c5fd);
  addPropMarker(3.20, 0.65, 0xfdba74);

  const interactables = [
    {
      id: 'road_fork_signpost',
      label: '查验北上分岔路牌与冻土里程刻痕',
      prompt: '按 [E] 查验北境分岔木石路牌与旧马车票根',
      x: -5.55,
      z: -1.65,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.signTimer = fxState.signTotal;
        playSfx('paper');
        scheduleEvent(0.22, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: -5.55, y: 2.3, z: -3.05 });

        const msg = signpostLines[fxState.signDialogIdx % signpostLines.length];
        fxState.signDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'road_ember_cauldron_ledger',
      label: '靠近驿站余烬铁锅与旅人登记簿',
      prompt: '按 [E] 烤火靠近余烬铁锅 · 翻看旅人登记簿',
      x: 3.20,
      z: 0.65,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.pitTimer = fxState.pitTotal;
        playSfx('fire');
        scheduleEvent(0.26, () => playSfx('paper'));
        triggerAtmospherePulse({ color: 0xffb05c, intensity: 3.8, x: 4.25, y: 1.35, z: 1.25 });

        const msg = cauldronLedgerLines[fxState.pitDialogIdx % cauldronLedgerLines.length];
        fxState.pitDialogIdx++;
        notify(msg, 4800);
      },
    },
  ];

  /* ==========================================================================
   * 【R7】每帧动态呼吸更新 update(dt, elapsed, env)（零堆内存分配 / 零 GC）
   * ========================================================================== */
  const flutterEnvScratch = { windStrength: 0.35 };
  let steamClock = 0;

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.12);
    const safeEnv = env || {};
    const rain = safeEnv.rainIntensity || 0;
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.35;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;

    // 1. 安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 微交互脉冲衰减
    let signBoost = 0;
    if (fxState.signTimer > 0) {
      fxState.signTimer = Math.max(0, fxState.signTimer - safeDt);
      signBoost = Math.sin((1 - fxState.signTimer / fxState.signTotal) * Math.PI);
    }
    let pitBoost = 0;
    if (fxState.pitTimer > 0) {
      fxState.pitTimer = Math.max(0, fxState.pitTimer - safeDt);
      pitBoost = Math.sin((1 - fxState.pitTimer / fxState.pitTotal) * Math.PI);
    }

    // 3. 雨雪打湿露天木石面轻微高光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.52, rain);
    }

    // 4. 替换后的驿站炭炉分层火舌呼吸
    for (let i = 0; i < hearthTongues.length; i++) {
      const ht = hearthTongues[i];
      const f = 0.88 + 0.18 * Math.sin(elapsed * 9.5 + ht.phase);
      const sway = Math.sin(elapsed * (6.2 + wind * 2.0) + ht.phase) * 0.03;
      ht.sp.position.set(ht.baseX + sway, ht.baseY + (f - 0.88) * 0.18, hearthOriginZ + (i % 2) * 0.04);
      ht.sp.scale.set(ht.baseW * (0.94 + 0.10 * Math.cos(elapsed * 7.8 + ht.phase)), ht.baseH * f, 1);
      ht.mat.opacity = Math.min(0.95, (0.68 + dusk * 0.12 + night * 0.16) * f);
    }

    // 5. 4 盏车床雕花防风锻铁驿灯呼吸闪烁 + 雪面暖金反光碟片
    const nightWarm = 0.34 + dusk * 0.68 + night * 1.05;
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = (cl.tag === 'signpost' ? signBoost : cl.tag === 'firepit' ? pitBoost : 0);
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);

      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.9 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.60,
        (0.12 + nightWarm * 0.17 + rain * 0.10 + tagBoost * 0.22) * breath
      );
    }

    // 6. 分岔路牌细微霜光与风颤
    for (let i = 0; i < signpostGlowMats.length; i++) {
      signpostGlowMats[i].emissiveIntensity = 0.05 + night * 0.10 + signBoost * 0.38;
    }

    // 7. 驿站余烬石砌篝火坑：炭床发光、吊锅微晃、上升火星与炖汤白气
    const emberWave = 0.88 + 0.14 * Math.sin(elapsed * 6.4) + 0.08 * Math.sin(elapsed * 13.2);
    pitEmberMat.emissiveIntensity = (1.75 + nightWarm * 0.55 + pitBoost * 1.85) * emberWave;
    pitGlowMat.opacity = Math.min(0.94, (0.48 + nightWarm * 0.22 + pitBoost * 0.32) * emberWave);
    pitGlowSprite.scale.set(1.28 + pitBoost * 0.42, (1.04 + pitBoost * 0.48) * emberWave, 1);
    pitFloorWashMat.opacity = Math.min(0.62, (0.20 + nightWarm * 0.14 + pitBoost * 0.22) * emberWave);

    cauldronPivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.2)) * (0.015 + wind * 0.032 + pitBoost * 0.025);
    cauldronPivot.rotation.x = Math.cos(elapsed * 1.45) * (0.010 + wind * 0.018);

    const sparkRate = 0.32 + pitBoost * 0.46;
    for (let i = 0; i < pitSparks.length; i++) {
      const sp = pitSparks[i];
      sp.life = (sp.life + safeDt * sparkRate) % 1.0;
      const t = sp.life;
      const ang = sp.seed + elapsed * 1.4;
      const driftX = -wind * t * 0.55;
      sp.mesh.position.set(
        Math.cos(ang) * sp.rad * (1.0 + t * 0.8) + driftX,
        0.16 + t * (1.45 + pitBoost * 0.72),
        Math.sin(ang) * sp.rad * (1.0 + t * 0.8)
      );
      sp.mesh.rotation.y = elapsed * 4.5 + sp.seed;
      const s = (1.0 - t * 0.65) * (0.85 + pitBoost * 0.45);
      sp.mesh.scale.setScalar(s);
      sp.mat.opacity = Math.sin(t * Math.PI) * (0.68 + pitBoost * 0.30);
    }

    const steamRate = 0.36 + pitBoost * 0.34;
    for (let i = 0; i < brothSteam.length; i++) {
      const bs = brothSteam[i];
      bs.life = (bs.life + safeDt * steamRate) % 1.0;
      const t = bs.life;
      bs.sp.position.set(
        Math.sin(elapsed * 2.0 + bs.seed) * 0.09 - wind * t * 0.32,
        1.04 + t * (0.88 + pitBoost * 0.42),
        Math.cos(elapsed * 1.7 + bs.seed) * 0.08
      );
      const sc = 0.20 + t * (0.44 + pitBoost * 0.22);
      bs.sp.scale.set(sc, sc * 1.15, 1);
      bs.mat.opacity = Math.sin(t * Math.PI) * (0.20 + pitBoost * 0.18);
    }

    // 8. 露天茶歇热茶白气、登记簿书签微动、雪山路线油画顶灯条联动
    steamClock += safeDt * (1.0 + pitBoost * 0.85);
    teaService.update(steamClock);
    ledgerBookstack.update(elapsed);
    alpinePainting.update(elapsed, safeEnv);
    if (alpinePainting.lampMat && signBoost > 0.02) {
      alpinePainting.lampMat.emissiveIntensity += signBoost * 1.4;
    }

    // 9. 次级灌木花簇与路面散落物风摆（零分配复用 scratch）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    flutterEnvScratch.windStrength =
      (signBoost > 0.05 || pitBoost > 0.05) ? Math.max(wind, 0.58) : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnvScratch);
    }

    // 10. 新增 2 处微交互地面提示环脉动
    for (let i = 0; i < interactMarkers.length; i++) {
      interactMarkers[i].update(elapsed);
    }
  }

  function dispose() {
    scheduledEvents.length = 0;
    for (let i = 0; i < maskedRoughProps.length; i++) {
      try {
        maskedRoughProps[i].obj.visible = maskedRoughProps[i].prevVisible;
      } catch (_) {}
    }
    maskedRoughProps.length = 0;
    foliageItems.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
    carvedLanterns.length = 0;
    hearthTongues.length = 0;
    pitSparks.length = 0;
    brothSteam.length = 0;
    if (group.parent) group.parent.remove(group);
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
