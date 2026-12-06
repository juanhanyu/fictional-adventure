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
  defaultWeather: 'clear',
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

  // 雪地干爽官道守卫节点：显式声明受管湿面占位，禁止引擎自动叠加雨夜油腻黑湿面与巨型白圈雨滴肥皂泡涟漪
  const snowDryGroundGuard = new THREE.Group();
  snowDryGroundGuard.name = 'road_snow_dry_ground_guard';
  snowDryGroundGuard.visible = false;
  snowDryGroundGuard.userData.isWetGroundOverlay = true;
  snowDryGroundGuard.userData.isWetGroundSheenOverlay = true;
  snowDryGroundGuard.userData.update = () => {};
  root.add(snowDryGroundGuard);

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

  // 1. 霜冻冷灰石板官道 + 压实积雪路肩 + 清晰车辙（漫反射 + 高粗糙度防油腻 + 切线法线）
  function createFrozenRoadTextures() {
    const rng = makeRng(80119);
    const diffPack = makeCanvasTex(1024, 512, (c, w, h) => {
      const baseGrad = c.createLinearGradient(0, 0, 0, h);
      baseGrad.addColorStop(0.0, '#e8f1fa');
      baseGrad.addColorStop(0.11, '#d3e1ef');
      baseGrad.addColorStop(0.20, '#9aa6b4');
      baseGrad.addColorStop(0.32, '#8692a0');
      baseGrad.addColorStop(0.50, '#7d8997');
      baseGrad.addColorStop(0.68, '#85909e');
      baseGrad.addColorStop(0.80, '#9ba7b5');
      baseGrad.addColorStop(0.90, '#d0deec');
      baseGrad.addColorStop(1.0, '#e6f0fa');
      c.fillStyle = baseGrad;
      c.fillRect(0, 0, w, h);

      // 霜冻冷灰粗糙石板铺装分缝、风化崩边与自然色差（告别黑泥与油亮暗褐，强化粗石砖缝与冻土砾石感）
      const rowH = 38;
      const startRowY = Math.floor(h * 0.17);
      const endRowY = Math.floor(h * 0.83);
      for (let ry = startRowY, rowIdx = 0; ry < endRowY; ry += rowH, rowIdx++) {
        const offset = (rowIdx % 2) * 38;
        for (let rx = -offset; rx < w + 80; rx += 76) {
          const bw = 71 + (rng() - 0.5) * 11;
          const bh = rowH - 5;
          const tone = 114 + Math.floor(rng() * 38);
          const warmDirt = rng() > 0.65 ? Math.floor(rng() * 14) : 0;
          const cool = Math.floor(rng() * 14);
          c.fillStyle = `rgba(${tone - 2 + warmDirt},${tone + 2 + Math.floor(warmDirt * 0.6)},${tone + 10 + cool - Math.floor(warmDirt * 0.4)},0.64)`;
          c.fillRect(rx + 2.5, ry + 2.5, bw, bh);
          // 石板粗糙风化内斑与微裂纹
          if (rng() > 0.35) {
            c.fillStyle = `rgba(${tone - 26},${tone - 20},${tone - 12},0.28)`;
            c.fillRect(rx + 6 + rng() * 16, ry + 5 + rng() * 12, 14 + rng() * 24, 5 + rng() * 10);
          }
          // 深凹冻泥与碎砾石缝双层 AO（外深沟 + 内暗沿）
          c.strokeStyle = 'rgba(34,42,54,0.78)';
          c.lineWidth = 4.0;
          c.strokeRect(rx + 1.5, ry + 1.5, bw + 1.5, bh + 1.5);
          c.strokeStyle = 'rgba(24,30,40,0.42)';
          c.lineWidth = 1.6;
          c.strokeRect(rx + 3.2, ry + 3.2, bw - 1.5, bh - 1.5);
          // 受光上沿石棱微霜高光
          if (rng() > 0.32) {
            c.fillStyle = 'rgba(226,238,250,0.34)';
            c.fillRect(rx + 3, ry + 2, bw * (0.45 + rng() * 0.48), 2.5);
          }
        }
      }

      // 路肩与石缝间的冻土粗砂、碎砾石与压实积雪过渡
      for (let i = 0; i < 4800; i++) {
        const px = rng() * w;
        const py = rng() * h;
        const edge = Math.abs(py / h - 0.5) * 2;
        if (edge > 0.66) {
          const snowA = Math.min(0.68, (edge - 0.62) * 1.48);
          c.fillStyle = rng() > 0.28
            ? `rgba(242,248,255,${snowA.toFixed(2)})`
            : `rgba(176,194,214,${(snowA * 0.76).toFixed(2)})`;
        } else if (rng() > 0.72) {
          // 冻土深灰褐砾石颗粒与车辙碾碎泥砂
          const dv = 76 + Math.floor(rng() * 38);
          c.fillStyle = `rgba(${dv + 8},${dv + 3},${dv - 2},${0.22 + rng() * 0.24})`;
        } else {
          const v = 108 + Math.floor(rng() * 62);
          c.fillStyle = `rgba(${v},${v + 5},${v + 12},${0.18 + rng() * 0.24})`;
        }
        c.fillRect(px, py, 2 + rng() * 6, 1.5 + rng() * 4);
      }

      // 中央两条清晰压实马车车辙印与霜雪棱边（哑光冷灰凹槽 + 两侧浅雪脊）
      const rutYs = [h * 0.38, h * 0.62];
      rutYs.forEach((ry) => {
        c.fillStyle = 'rgba(84,94,108,0.44)';
        c.fillRect(0, ry - 16, w, 32);
        c.fillStyle = 'rgba(64,74,88,0.34)';
        c.fillRect(0, ry - 7, w, 14);
        c.fillStyle = 'rgba(232,242,252,0.48)';
        c.fillRect(0, ry - 21, w, 6);
        c.fillRect(0, ry + 15, w, 6);
      });

      // 路中薄霜残雪斑块（柔边自然过渡）
      for (let i = 0; i < 180; i++) {
        const sx = rng() * w;
        const sy = h * 0.20 + rng() * h * 0.60;
        const rw = 8 + rng() * 20;
        const rh = 4 + rng() * 9;
        c.fillStyle = rng() > 0.42 ? 'rgba(228,239,250,0.30)' : 'rgba(138,149,162,0.34)';
        c.beginPath();
        c.ellipse(sx, sy, rw * 0.5, rh * 0.5, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
        c.fill();
      }
    }, { repeat: true, rx: 6, ry: 1, srgb: true });

    // 哑光霜冻粗糙度贴图：全图亮度严格 198..240（配合 roadMat.roughness=0.98 保证干地实效粗糙度严格落于 0.76–0.92，零油亮反光！）
    const roughPack = makeCanvasTex(512, 256, (c, w, h) => {
      c.fillStyle = '#dcdcdc';
      c.fillRect(0, 0, w, h);
      // 砖缝深槽粗糙度拉高至 0.92 (#eaeaea)
      for (let ry = 44, rIdx = 0; ry < 212; ry += 19, rIdx++) {
        const off = (rIdx % 2) * 19;
        for (let rx = -off; rx < 530; rx += 38) {
          c.strokeStyle = '#eaeaea';
          c.lineWidth = 2.6;
          c.strokeRect(rx + 1, ry + 1, 36, 17);
        }
      }
      [h * 0.38, h * 0.62].forEach((ry) => {
        const g = c.createLinearGradient(0, ry - 14, 0, ry + 14);
        g.addColorStop(0, '#e4e4e4');
        g.addColorStop(0.5, '#c8c8c8');
        g.addColorStop(1, '#e4e4e4');
        c.fillStyle = g;
        c.fillRect(0, ry - 14, w, 28);
      });
      for (let i = 0; i < 850; i++) {
        const shade = 198 + Math.floor(rng() * 42);
        c.fillStyle = `rgb(${shade},${shade},${shade})`;
        c.fillRect(rng() * w, rng() * h, 3 + rng() * 9, 2 + rng() * 6);
      }
    }, { repeat: true, rx: 6, ry: 1, srgb: false });

    // 官道石板缝、车辙与雪肩高度场 -> Sobel 法线贴图
    const hCanvas = document.createElement('canvas');
    hCanvas.width = 512;
    hCanvas.height = 256;
    const hc = hCanvas.getContext('2d');
    hc.fillStyle = '#888888';
    hc.fillRect(0, 0, 512, 256);
    // 两侧积雪路肩略高
    const shTop = hc.createLinearGradient(0, 0, 0, 54);
    shTop.addColorStop(0, '#d0d0d0');
    shTop.addColorStop(1, '#888888');
    hc.fillStyle = shTop;
    hc.fillRect(0, 0, 512, 54);
    const shBot = hc.createLinearGradient(0, 202, 0, 256);
    shBot.addColorStop(0, '#888888');
    shBot.addColorStop(1, '#d0d0d0');
    hc.fillStyle = shBot;
    hc.fillRect(0, 202, 512, 54);
    // 石板微凹缝线与粗糙碎砾凹凸高度场
    const hRng = makeRng(80123);
    for (let ry = 44, rIdx = 0; ry < 212; ry += 19, rIdx++) {
      const off = (rIdx % 2) * 19;
      for (let rx = -off; rx < 530; rx += 38) {
        const v = 136 + Math.floor(hRng() * 28);
        hc.fillStyle = `rgb(${v},${v},${v})`;
        hc.fillRect(rx + 1.5, ry + 1.5, 35, 16);
        hc.strokeStyle = '#3c3c3c';
        hc.lineWidth = 2.2;
        hc.strokeRect(rx + 1, ry + 1, 36, 17);
      }
    }
    // 细碎石砾与车辙边霜粒凹凸
    for (let i = 0; i < 1400; i++) {
      const gv = 92 + Math.floor(hRng() * 84);
      hc.fillStyle = `rgba(${gv},${gv},${gv},0.45)`;
      hc.fillRect(hRng() * 512, 36 + hRng() * 184, 1.5 + hRng() * 3.5, 1.5 + hRng() * 3.0);
    }
    // 两条车辙凹沟与隆起霜雪边缘
    [256 * 0.38, 256 * 0.62].forEach((ry) => {
      const rg = hc.createLinearGradient(0, ry - 14, 0, ry + 14);
      rg.addColorStop(0, '#c0c0c0');
      rg.addColorStop(0.24, '#6a6a6a');
      rg.addColorStop(0.5, '#3e3e3e');
      rg.addColorStop(0.76, '#6a6a6a');
      rg.addColorStop(1, '#c0c0c0');
      hc.fillStyle = rg;
      hc.fillRect(0, ry - 14, 512, 28);
    });
    const normal = makeSobelNormalTex(hCanvas, 2.75, { repeat: true, rx: 6, ry: 1 });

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


  // 4. 古石里程碑风化几何符文贴图 + 蓝金发光星环贴图（纯几何刻纹，零文字）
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

    // 提瓦特/枫丹风纯矢量异世界碑文铭刻（受光浅棱 + 阴影深槽，零汉字/字母/数字）
    const cx = w * 0.5;
    if (H && typeof H.drawFantasyScript === 'function') {
      [212, 256, 300, 344, 388, 432].forEach((cy, idx) => {
        const lineW = idx === 0 || idx === 5 ? 148 : 178;
        H.drawFantasyScript(c, cx + 2, cy + 2, lineW, {
          size: idx === 0 ? 22 : 18,
          color: 'rgba(230,242,255,0.58)',
          accentColor: 'rgba(230,242,255,0.58)',
          align: 'center',
          seed: 4410 + idx * 19,
          density: 0.80,
          withFlourish: idx === 0 || idx === 5,
        });
        H.drawFantasyScript(c, cx, cy, lineW, {
          size: idx === 0 ? 22 : 18,
          color: '#0f172a',
          accentColor: '#1e3a5f',
          align: 'center',
          seed: 4410 + idx * 19,
          density: 0.80,
          withFlourish: idx === 0 || idx === 5,
        });
      });
    }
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
    const cx = w * 0.5;
    if (H && typeof H.drawFantasyScript === 'function') {
      [212, 256, 300, 344, 388, 432].forEach((cy, idx) => {
        const lineW = idx === 0 || idx === 5 ? 148 : 178;
        H.drawFantasyScript(c, cx, cy, lineW, {
          size: idx === 0 ? 22 : 18,
          color: '#bae6fd',
          accentColor: '#fde68a',
          align: 'center',
          seed: 4410 + idx * 19,
          density: 0.80,
          withFlourish: idx === 0 || idx === 5,
          glowColor: '#38bdf8',
        });
      });
    }
  }).tex;

  // 6. 路旁大雪堆纯几何冰晶霜花纹贴图（零文字）
  const snowCalligraphyTex = makeCanvasTex(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.50;
    const ink = c.createLinearGradient(60, 40, w - 60, h - 40);
    ink.addColorStop(0, '#38bdf8');
    ink.addColorStop(0.5, '#e0f2fe');
    ink.addColorStop(1, '#7dd3fc');
    c.strokeStyle = ink;
    c.shadowColor = '#38bdf8';
    c.shadowBlur = 14;
    c.lineCap = 'round';
    // 中央六瓣冰晶雪花纹 + 两侧飘逸霜花弧纹
    c.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ex = cx + Math.cos(a) * 70;
      const ey = cy + Math.sin(a) * 62;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(ex, ey);
      c.stroke();
      const bx = cx + Math.cos(a) * 44;
      const by = cy + Math.sin(a) * 39;
      [-0.55, 0.55].forEach((da) => {
        c.beginPath();
        c.moveTo(bx, by);
        c.lineTo(bx + Math.cos(a + da) * 20, by + Math.sin(a + da) * 18);
        c.stroke();
      });
    }
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(cx, cy, 24, 0, Math.PI * 2);
    c.stroke();
    [-1, 1].forEach((side) => {
      c.beginPath();
      c.moveTo(cx + side * 86, cy);
      c.quadraticCurveTo(cx + side * 145, cy - 36, cx + side * 196, cy - 8);
      c.moveTo(cx + side * 86, cy + 12);
      c.quadraticCurveTo(cx + side * 142, cy + 44, cx + side * 188, cy + 18);
      c.stroke();
    });
    c.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(86, h * 0.84);
    c.quadraticCurveTo(w * 0.5, h * 0.76, w - 86, h * 0.85);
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
    ...(roadTexSet.normal ? { normalMap: roadTexSet.normal, normalScale: new THREE.Vector2(1.36, 1.36) } : {}),
    roughness: 0.98,
    metalness: 0.015,
  }));

  const snowGroundMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe3eef9,
    map: snowFieldPbr.map,
    roughnessMap: snowFieldPbr.rough,
    ...(snowFieldPbr.normal ? { normalMap: snowFieldPbr.normal, normalScale: new THREE.Vector2(0.75, 0.75) } : {}),
    roughness: 0.88,
    metalness: 0.02,
  }));

  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f6fe,
    map: snowCapPbr.map,
    roughnessMap: snowCapPbr.rough,
    ...(snowCapPbr.normal ? { normalMap: snowCapPbr.normal, normalScale: new THREE.Vector2(0.62, 0.62) } : {}),
    roughness: 0.80,
    metalness: 0.02,
  }));

  // 带雪面微噪点与冷蓝暗部顶点着色的柔化积雪材质（用于雪檐厚边与路缘贴地雪垄）
  const snowSculptMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: snowCapPbr.map,
    roughnessMap: snowCapPbr.rough,
    ...(snowCapPbr.normal ? { normalMap: snowCapPbr.normal, normalScale: new THREE.Vector2(0.72, 0.72) } : {}),
    roughness: 0.86,
    metalness: 0.02,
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

  // 精凿风化阿尔卑斯青灰花岗岩拱石、柱头、线脚与压顶石（杜绝惨白无倒角素面感）
  const dressedStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(carvedLimestoneSuite.map ? { map: carvedLimestoneSuite.map } : {}),
    ...(carvedLimestoneSuite.normalMap ? { normalMap: carvedLimestoneSuite.normalMap, normalScale: new THREE.Vector2(0.75, 0.75) } : {}),
    ...(carvedLimestoneSuite.roughnessMap ? { roughnessMap: carvedLimestoneSuite.roughnessMap } : {}),
    color: 0x9eacc0,
    roughness: 0.84,
    metalness: 0.04,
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

      // 檐口自然起伏厚雪檐边（高频有机波纹厚滚雪 + 冷蓝暗部顶点着色，告别笔直圆柱条）
      const eaveRollGeo = tracker.geo(new THREE.CylinderGeometry(0.095, 0.11, totalW + 0.14, 12, 28));
      eaveRollGeo.rotateZ(Math.PI * 0.5);
      const erPos = eaveRollGeo.attributes.position;
      const erCols = new Float32Array(erPos.count * 3);
      const cSnowHi = new THREE.Color(0xf4f9ff);
      const cSnowLo = new THREE.Color(0xb8d1ec);
      const cSnowTmp = new THREE.Color();
      for (let i = 0; i < erPos.count; i++) {
        const vx = erPos.getX(i);
        const vy = erPos.getY(i);
        const vz = erPos.getZ(i);
        const bulge = 1.0 + Math.sin(vx * 2.1 + side * 1.4) * 0.24 + Math.cos(vx * 4.7 - side) * 0.12;
        const sag = vy < 0 ? Math.abs(Math.sin(vx * 1.85 + side)) * 0.038 : 0;
        const ny = vy * bulge * 0.88 - sag;
        const nz = vz * bulge * 1.12 + (vz * side > 0 ? Math.sin(vx * 2.6) * 0.025 * side : 0);
        erPos.setXYZ(i, vx, ny, nz);
        const upT = Math.max(0, Math.min(1, (ny + 0.11) / 0.21));
        cSnowTmp.copy(cSnowLo).lerp(cSnowHi, upT);
        erCols[i * 3] = cSnowTmp.r;
        erCols[i * 3 + 1] = cSnowTmp.g;
        erCols[i * 3 + 2] = cSnowTmp.b;
      }
      eaveRollGeo.setAttribute('color', new THREE.BufferAttribute(erCols, 3));
      eaveRollGeo.computeVertexNormals();
      const eaveSnowRoll = new THREE.Mesh(eaveRollGeo, snowSculptMat);
      eaveSnowRoll.position.set(0, 0.145, side * slopeLen * 0.96);
      eaveSnowRoll.castShadow = false;
      eaveSnowRoll.receiveShadow = true;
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

  // 1.2 官道南北两侧连绵覆雪原野（宽 136 × 深 56，压低牌坊后方光秃雪包并打通澄岚雪谷纵深）
  function valleyCenterX(wz) {
    const t = Math.max(0, -wz - 4.8);
    return -1.5 - Math.sin(t * 0.088) * 2.35 - Math.min(2.6, t * 0.045);
  }
  function sampleSnowGroundY(x, wz) {
    const distFromRoad = Math.max(0, Math.abs(wz - 0.2) - 4.25);
    if (distFromRoad <= 0) return -0.07;
    const hill = Math.sin(x * 0.09 + wz * 0.14) * 0.62 + Math.cos(x * 0.045 - wz * 0.08) * 0.92;
    const slopeUp = wz < -4.05 ? Math.min(5.2, distFromRoad * 0.145) : Math.min(0.68, distFromRoad * 0.072);
    // 南侧近景路肩风蚀雪辙纹理起伏（消除单调纯白平板带）
    const southDrift = wz > 4.15
      ? (Math.sin(x * 0.48 + wz * 1.25) * 0.10 + Math.cos(x * 0.92 - wz * 0.75) * 0.06) * Math.min(1.0, distFromRoad * 0.9)
      : 0;
    // 牌坊正后方开阔雪谷通道：沿蜿蜒谷道中心显著压低光秃大雪包，打通向远景雪谷的纵深透视
    const vx = valleyCenterX(wz);
    const valleySpan = 6.2 + Math.max(0, -wz - 6.0) * 0.12;
    const valleyMask = wz < -3.0 ? (1.0 - Math.exp(-Math.pow((x - vx) / valleySpan, 2)) * 0.96) : 1.0;
    const stationFlat = 1.0 - Math.exp(-Math.pow((x - 8.2) / 8.4, 2) - Math.pow((wz + 5.1) / 4.8, 2)) * 0.94;
    const mileFlat = 1.0 - Math.exp(-Math.pow((x + 8.5) / 5.4, 2) - Math.pow((wz + 4.4) / 4.0, 2)) * 0.94;
    const driftFlat = 1.0 - Math.exp(-Math.pow((x + 14.2) / 4.2, 2) - Math.pow((wz + 3.2) / 3.2, 2)) * 0.9;
    const pitFlat = 1.0 - Math.exp(-Math.pow((x - 3.65) / 2.8, 2) - Math.pow((wz - 3.85) / 2.6, 2)) * 0.96;
    const bastionFlat = 1.0 - Math.exp(-Math.pow((x - 24.6) / 6.0, 2) - Math.pow((wz + 1.2) / 5.4, 2)) * 0.95;
    return Math.max(
      -0.05,
      (slopeUp + Math.max(0, hill * 0.48) + southDrift) * valleyMask * stationFlat * mileFlat * driftFlat * pitFlat * bastionFlat
    );
  }

  const snowGroundZ = -10.5;
  const snowGroundGeo = tracker.geo(new THREE.PlaneGeometry(136, 56, 92, 48));
  snowGroundGeo.rotateX(-Math.PI * 0.5);
  const sgPos = snowGroundGeo.attributes.position;
  for (let i = 0; i < sgPos.count; i++) {
    const x = sgPos.getX(i);
    const wz = sgPos.getZ(i) + snowGroundZ;
    sgPos.setY(i, sampleSnowGroundY(x, wz));
  }
  snowGroundGeo.computeVertexNormals();
  const snowGround = new THREE.Mesh(snowGroundGeo, snowGroundMat);
  snowGround.position.set(0, 0, snowGroundZ);
  snowGround.receiveShadow = true;
  root.add(snowGround);

  // 1.3 通往澄岚雪谷深处的蜿蜒雪地车辙分岔官道（从牌坊口 z=-1.6 一直蜿蜒延展至 z=-33.5，打通纵深透视）
  function createValleySnowRoadTex() {
    const rng = makeRng(80417);
    const diff = makeCanvasTex(512, 1024, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const gradX = c.createLinearGradient(0, 0, w, 0);
      gradX.addColorStop(0.0, 'rgba(232,242,252,0.0)');
      gradX.addColorStop(0.10, 'rgba(226,237,248,0.88)');
      gradX.addColorStop(0.22, 'rgba(156,168,182,0.96)');
      gradX.addColorStop(0.50, 'rgba(138,150,164,0.98)');
      gradX.addColorStop(0.78, 'rgba(156,168,182,0.96)');
      gradX.addColorStop(0.90, 'rgba(226,237,248,0.88)');
      gradX.addColorStop(1.0, 'rgba(232,242,252,0.0)');
      c.fillStyle = gradX;
      c.fillRect(0, 0, w, h);

      // 冻霜石块肌理与中央薄雪带
      for (let i = 0; i < 1200; i++) {
        const px = w * (0.14 + rng() * 0.72);
        const py = rng() * h;
        const v = 128 + Math.floor(rng() * 52);
        c.fillStyle = `rgba(${v},${v + 6},${v + 14},${0.16 + rng() * 0.24})`;
        c.fillRect(px, py, 4 + rng() * 14, 3 + rng() * 10);
      }
      // 两条深压雪地车辙与两侧压实雪垄
      [w * 0.35, w * 0.65].forEach((rx) => {
        c.fillStyle = 'rgba(74,86,102,0.52)';
        c.fillRect(rx - 20, 0, 40, h);
        c.fillStyle = 'rgba(104,118,136,0.34)';
        c.fillRect(rx - 10, 0, 20, h);
        c.fillStyle = 'rgba(236,245,255,0.62)';
        c.fillRect(rx - 26, 0, 7, h);
        c.fillRect(rx + 19, 0, 7, h);
      });
      // 中央压雪脊微亮带
      c.fillStyle = 'rgba(226,238,250,0.42)';
      c.fillRect(w * 0.45, 0, w * 0.10, h);
    }, { repeat: true, rx: 1, ry: 5, srgb: true });
    return diff.tex;
  }

  const valleyRoadTex = createValleySnowRoadTex();
  const branchPathMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    map: valleyRoadTex,
    color: 0xdbe6f2,
    transparent: true,
    roughness: 0.86,
    metalness: 0.02,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }, 'cobble', { rx: 1.4, ry: 8, normalScale: 0.65, useRoughness: false })));

  const branchSegZ = 44;
  const branchStartZ = -1.6;
  const branchEndZ = -33.6;
  const branchGeo = tracker.geo(new THREE.PlaneGeometry(1, 1, 6, branchSegZ));
  const bPos = branchGeo.attributes.position;
  const bUv = branchGeo.attributes.uv;
  for (let i = 0; i < bPos.count; i++) {
    const u = bPos.getX(i) + 0.5; // 0..1 across width
    const v = 0.5 - bPos.getY(i); // 0 (near) .. 1 (far)
    const wz = branchStartZ + (branchEndZ - branchStartZ) * v;
    const cx = valleyCenterX(wz);
    const halfW = THREE.MathUtils.lerp(1.75, 0.92, Math.pow(v, 0.85));
    const wx = cx + (u - 0.5) * halfW * 2;
    const groundY = wz > -4.2 ? 0.0 : Math.max(0.0, sampleSnowGroundY(wx, wz));
    bPos.setXYZ(i, wx, groundY + 0.032, wz);
    bUv.setXY(i, u, v * 5.2);
  }
  branchGeo.computeVertexNormals();
  const branchPath = new THREE.Mesh(branchGeo, branchPathMat);
  branchPath.receiveShadow = true;
  branchPath.renderOrder = 1;
  root.add(branchPath);

  // 牌坊后方蜿蜒谷道两旁低矮覆雪引路木桩（强化纵深透视线，严避牌坊柱与近景视野）
  const guideZList = [-9.2, -13.6, -18.4, -23.6, -28.8];
  const guidePostGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.062, 0.78, 7));
  const guideSnowGeo = tracker.geo(new THREE.SphereGeometry(0.072, 8, 6));
  guideZList.forEach((gz, idx) => {
    const v = (gz - branchStartZ) / (branchEndZ - branchStartZ);
    const cx = valleyCenterX(gz);
    const halfW = THREE.MathUtils.lerp(1.75, 0.92, Math.pow(v, 0.85));
    const sc = THREE.MathUtils.lerp(1.0, 0.68, v);
    [-1, 1].forEach((side) => {
      if ((idx + (side > 0 ? 1 : 0)) % 2 === 1 && idx > 2) return;
      const px = cx + side * (halfW + 0.24);
      const py = Math.max(0, sampleSnowGroundY(px, gz));
      const post = new THREE.Mesh(guidePostGeo, timberPostMat);
      post.position.set(px, py + 0.36 * sc, gz);
      post.scale.setScalar(sc);
      post.rotation.z = side * 0.04;
      const cap = new THREE.Mesh(guideSnowGeo, snowCapMat);
      cap.scale.set(sc * 1.15, sc * 0.48, sc * 1.15);
      cap.position.set(px, py + 0.76 * sc, gz);
      root.add(post, cap);
    });
  });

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
    [-21.8, 0.65, -10.4, 1.85, 1.35, 0.85, 1.05, 1.1],
    [-15.2, 0.55, -11.4, 1.55, 1.4, 0.72, 0.95, 2.4],
    [15.6, 0.72, -11.8, 2.05, 1.35, 0.88, 1.1, 3.7],
    [22.4, 0.85, -11.8, 2.35, 1.42, 0.95, 1.08, 4.9],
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

  // 1.5 核心中景建筑①：雪松驿站茶棚（x: 6.90, z: -4.90，拉开与澄岚牌坊屋檐间距 + 多级倒角风化青石转角墩 + 椽头覆雪石板瓦顶）
  const teahouseX = 6.90;
  const teahouseZ = -4.90;
  const teahouse = new THREE.Group();
  teahouse.position.set(teahouseX, 0, teahouseZ);
  root.add(teahouse);

  if (typeof H.createContactShadowDecal === 'function') {
    const thShadow = H.createContactShadowDecal(tracker, { w: 8.6, d: 6.0, opacity: 0.36, y: 0.012 });
    thShadow.position.set(teahouseX, 0.012, teahouseZ);
    root.add(thShadow);
  }

  const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(7.35, 0.36, 4.9)), weatheredStoneMat);
  plinth.position.set(0, 0.18, 0);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  teahouse.add(plinth);
  // 石地基转角精模多级倒角风化青石墩（带粗石底座 + 斜角挤出雕刻石身 + 冠石线脚 + 自然覆雪顶盖，彻底消除惨白裸立方体！）
  const cornerStoneMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    map: cloneTex(worldTex?.stoneWall?.('dark'), 1.2, 1.2),
    color: 0x768496,
    roughness: 0.90,
    metalness: 0.04,
  }, 'ashlar', { rx: 1.2, ry: 1.2, normalScale: 1.25 })));
  const cornerOctShape = new THREE.Shape();
  const csR = 0.185;
  const csC = 0.055;
  cornerOctShape.moveTo(-csR + csC, -csR);
  cornerOctShape.lineTo(csR - csC, -csR);
  cornerOctShape.lineTo(csR, -csR + csC);
  cornerOctShape.lineTo(csR, csR - csC);
  cornerOctShape.lineTo(csR - csC, csR);
  cornerOctShape.lineTo(-csR + csC, csR);
  cornerOctShape.lineTo(-csR, csR - csC);
  cornerOctShape.lineTo(-csR, -csR + csC);
  cornerOctShape.closePath();
  const cornerPierMidGeo = tracker.geo(new THREE.ExtrudeGeometry(cornerOctShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  cornerPierMidGeo.rotateX(-Math.PI * 0.5);
  const cornerSnowGeo = tracker.geo(new THREE.IcosahedronGeometry(0.18, 2));
  const csp = cornerSnowGeo.attributes.position;
  for (let i = 0; i < csp.count; i++) {
    const vx = csp.getX(i), vy = csp.getY(i), vz = csp.getZ(i);
    const wv = Math.sin(vx * 14 + vz * 11) * 0.014;
    csp.setXYZ(i, vx * 1.06, vy < 0 ? vy * 0.14 : vy * 0.34 + wv, vz * 1.06);
  }
  cornerSnowGeo.computeVertexNormals();
  [[-3.62, -2.4], [3.62, -2.4], [-3.62, 2.4], [3.62, 2.4]].forEach(([qx, qz], idx) => {
    const qGrp = new THREE.Group();
    qGrp.position.set(qx, 0, qz);
    const qFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.27, 0.11, 8)), carvedDarkPlinthMat);
    qFoot.rotation.y = Math.PI / 8;
    qFoot.position.y = 0.055;
    qFoot.castShadow = true;
    qFoot.receiveShadow = true;
    const qMid = new THREE.Mesh(cornerPierMidGeo, cornerStoneMat);
    qMid.position.y = 0.125;
    qMid.castShadow = true;
    qMid.receiveShadow = true;
    const qCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.225, 0.20, 0.065, 8)), carvedArchStoneMat);
    qCap.rotation.y = Math.PI / 8;
    qCap.position.y = 0.395;
    qCap.castShadow = true;
    const qSnow = new THREE.Mesh(cornerSnowGeo, snowCapMat);
    qSnow.position.set(0, 0.425, 0);
    qSnow.rotation.y = idx * 1.1;
    qGrp.add(qFoot, qMid, qCap, qSnow);
    teahouse.add(qGrp);
  });
  const frontStep = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(4.4, 0.18, 0.62)), carvedArchStoneMat);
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
  const warmWinTex = worldTex?.windowPanes?.(true) || null;
  const warmWinMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(warmWinTex ? { map: warmWinTex, emissiveMap: warmWinTex } : {}),
    emissive: new THREE.Color(0xffb85c),
    emissiveIntensity: 0.78,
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

  // 茶棚高精度阿尔卑斯双坡覆雪石板瓦屋顶（含 13 根外露椽头、自然起伏厚雪檐与山花桁架）
  const teaRoof = buildAlpineSlateRoof({
    width: 7.3,
    depth: 4.5,
    pitch: 0.38,
    eaveY: 3.66,
    rafterCount: 13,
    overhangX: 0.42,
    overhangZ: 0.56,
    includeGableTruss: true,
  });
  teahouse.add(teaRoof.group);

  // 茶棚正檐：遵循全域零招牌门匾规范，不悬挂任何木匾/店招（两侧霁馆鹤梅挂旗由 near.js 保留）
  const teahouseSignMat = null;

  // 驿站棚内 3A 精雕倒角石砌炭火茶炉 + 托石烟罩 + LatheGeometry 铸铁大茶壶 + 铜烤饼煎盘 + 裂纹余烬 + 石砌方烟囱
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(1.85, 0.36, -0.55);
  teahouse.add(hearthGroup);

  // 通用倒角长石/砖块构造器（ExtrudeGeometry 真实倒角边缘，彻底消灭光面直棱砖盒！）
  function createChamferSlabGeo(w, h, d, bevel = 0.026) {
    const bv = Math.min(bevel, w * 0.16, h * 0.22, d * 0.22);
    const hw = Math.max(0.015, w * 0.5 - bv);
    const hh = Math.max(0.015, h * 0.5 - bv);
    const innerD = Math.max(0.015, d - bv * 2);
    const sh = new THREE.Shape();
    sh.moveTo(-hw, -hh);
    sh.lineTo(hw, -hh);
    sh.lineTo(hw, hh);
    sh.lineTo(-hw, hh);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: innerD,
      bevelEnabled: true,
      bevelThickness: bv,
      bevelSize: bv,
      bevelSegments: 2,
      curveSegments: 4,
    });
    g.translate(0, 0, -innerD * 0.5);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  // 1) 倒角石台基座 + 错缝倒角砌石炉墩 + 凹嵌砖拱炉膛 + 锻铁灰门与格栅
  const hearthBaseSlab = new THREE.Mesh(createChamferSlabGeo(1.78, 0.12, 1.54, 0.028), carvedDarkPlinthMat);
  hearthBaseSlab.position.set(0, 0.06, 0);
  hearthBaseSlab.castShadow = true;
  hearthBaseSlab.receiveShadow = true;
  hearthGroup.add(hearthBaseSlab);

  const stovePierGeo = createChamferSlabGeo(0.38, 0.88, 1.38, 0.032);
  const stoveLeftPier = new THREE.Mesh(stovePierGeo, brickMat);
  stoveLeftPier.position.set(-0.59, 0.56, 0);
  stoveLeftPier.castShadow = true;
  stoveLeftPier.receiveShadow = true;
  const stoveRightPier = new THREE.Mesh(stovePierGeo, brickMat);
  stoveRightPier.position.set(0.59, 0.56, 0);
  stoveRightPier.castShadow = true;
  stoveRightPier.receiveShadow = true;
  // 炉墩前角错缝青石隅块（强化风化砖石层次）
  [[-0.74, 0.34], [-0.74, 0.64], [0.74, 0.34], [0.74, 0.64]].forEach(([qx, qy], idx) => {
    const qBlk = new THREE.Mesh(createChamferSlabGeo(0.16, 0.18, 0.24, 0.02), idx % 2 === 0 ? dressedStoneMat : carvedArchStoneMat);
    qBlk.position.set(qx, qy, 0.62);
    qBlk.castShadow = true;
    hearthGroup.add(qBlk);
  });

  const stoveBackWall = new THREE.Mesh(createChamferSlabGeo(0.88, 0.90, 0.80, 0.024), brickMat);
  stoveBackWall.position.set(0, 0.56, -0.28);
  stoveBackWall.castShadow = true;
  const stoveFloor = new THREE.Mesh(createChamferSlabGeo(0.88, 0.16, 0.64, 0.022), carvedDarkPlinthMat);
  stoveFloor.position.set(0, 0.18, 0.38);
  const stoveLintel = new THREE.Mesh(createChamferSlabGeo(0.92, 0.20, 0.58, 0.026), dressedStoneMat);
  stoveLintel.position.set(0, 0.90, 0.40);
  stoveLintel.castShadow = true;

  // 炉口顺滑烟熏砖拱眉 + 锻铁防烟檐 + 多根锻铁炉栅栏条
  const hearthTrimMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    color: 0x5c362a,
    roughness: 0.90,
    metalness: 0.06,
  }, 'ashlar', { rx: 1, ry: 1, normalScale: 0.85 })));
  const hearthArchRim = new THREE.Mesh(
    tracker.geo(new THREE.TorusGeometry(0.41, 0.055, 8, 18, Math.PI)),
    hearthTrimMat
  );
  hearthArchRim.position.set(0, 0.66, 0.65);
  hearthArchRim.scale.set(1.02, 0.46, 0.85);
  const hearthIronHood = new THREE.Mesh(createChamferSlabGeo(0.92, 0.06, 0.16, 0.014), ironMat);
  hearthIronHood.position.set(0, 0.85, 0.67);
  hearthGroup.add(hearthArchRim, hearthIronHood);

  // 锻铁多条炉栅（底横条 + 5 根竖格栅防落炭）
  const hearthGrate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.036, 0.04)), ironMat);
  hearthGrate.position.set(0, 0.30, 0.67);
  for (let g = -2; g <= 2; g++) {
    const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6)), ironMat);
    bar.position.set(g * 0.15, 0.25, 0.67);
    hearthGroup.add(bar);
  }

  // 倒角厚石台面（双层：挑出精凿石台边 + 内嵌厚铸铁炉灶板）
  const stoneCounterSlab = new THREE.Mesh(createChamferSlabGeo(1.76, 0.11, 1.52, 0.028), dressedStoneMat);
  stoneCounterSlab.position.set(0, 1.035, 0);
  stoneCounterSlab.castShadow = true;
  stoneCounterSlab.receiveShadow = true;
  const stoveTop = new THREE.Mesh(createChamferSlabGeo(1.48, 0.06, 1.24, 0.016), ironMat);
  stoveTop.position.set(0, 1.09, 0.02);
  stoveTop.receiveShadow = true;
  // 炉膛深黑烟熏背板后推至 z_local = 0.22，绝不遮挡前方炭火
  const fireboxBack = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.84, 0.56, 0.10)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x160c08, roughness: 0.95 }))
  );
  fireboxBack.position.set(0, 0.50, 0.22);
  hearthGroup.add(
    stoveLeftPier, stoveRightPier, stoveBackWall, stoveFloor, stoveLintel,
    hearthGrate, stoneCounterSlab, stoveTop, fireboxBack
  );

  // 2) 托石烟罩（Corbelled Stone-Bracket Smoke Hood，自炉台上方优雅收束衔接至石砌烟囱）
  [-0.58, 0.58].forEach((cx) => {
    const corbelBot = new THREE.Mesh(createChamferSlabGeo(0.22, 0.20, 0.44, 0.024), carvedDarkPlinthMat);
    corbelBot.position.set(cx, 1.98, -0.34);
    const corbelTop = new THREE.Mesh(createChamferSlabGeo(0.26, 0.22, 0.68, 0.026), dressedStoneMat);
    corbelTop.position.set(cx, 2.18, -0.22);
    corbelTop.castShadow = true;
    hearthGroup.add(corbelBot, corbelTop);
  });
  const hoodMantleBeam = new THREE.Mesh(createChamferSlabGeo(1.62, 0.16, 1.06, 0.026), timberPostMat);
  hoodMantleBeam.position.set(0.06, 2.34, -0.18);
  hoodMantleBeam.castShadow = true;
  const hoodIronTrim = new THREE.Mesh(createChamferSlabGeo(1.66, 0.055, 1.10, 0.012), ironMat);
  hoodIronTrim.position.set(0.06, 2.26, -0.18);
  // 四棱梯形收束石砌烟罩（连接托梁与烟囱主柱）
  const hoodCanopyGeo = tracker.geo(new THREE.CylinderGeometry(0.42, 0.96, 1.12, 4));
  hoodCanopyGeo.rotateY(Math.PI * 0.25);
  const hoodCanopy = new THREE.Mesh(hoodCanopyGeo, weatheredStoneMat);
  hoodCanopy.scale.set(1.08, 1.0, 0.78);
  hoodCanopy.position.set(0.18, 2.96, -0.26);
  hoodCanopy.castShadow = true;
  hoodCanopy.receiveShadow = true;
  const hoodCollarBand = new THREE.Mesh(createChamferSlabGeo(0.74, 0.09, 0.72, 0.018), ironMat);
  hoodCollarBand.position.set(0.26, 3.48, -0.32);
  hearthGroup.add(hoodMantleBeam, hoodIronTrim, hoodCanopy, hoodCollarBand);

  // 倚靠在炉墩左侧的锻铁拨火钩（增添生活匠作细节）
  const pokerRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.96, 6)), ironMat);
  pokerRod.position.set(-0.84, 0.48, 0.32);
  pokerRod.rotation.z = -0.16;
  const pokerHook = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.045, 0.011, 5, 10, Math.PI * 1.3)), ironMat);
  pokerHook.position.set(-0.91, 0.95, 0.32);
  hearthGroup.add(pokerRod, pokerHook);

  // 3) 不规则多面体裂纹余烬块 + 交错焦炭木块（彻底告别光圆球炭火！）
  const emberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    emissive: new THREE.Color(0xff5a1f),
    emissiveIntensity: 1.08,
    roughness: 0.74,
    metalness: 0.04,
    flatShading: true,
  }));

  function createCrackedEmberGeo(rad, seed) {
    const raw = new THREE.DodecahedronGeometry(rad, 1);
    const geo = raw.index ? raw.toNonIndexed() : raw;
    if (geo !== raw) raw.dispose();
    tracker.geo(geo);
    const p = geo.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const cAsh = new THREE.Color(0x28140d);
    const cGlow = new THREE.Color(0xff7828);
    const cCore = new THREE.Color(0xffc966);
    const ct = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const qx = Math.round(vx * 40) / 40;
      const qy = Math.round(vy * 40) / 40;
      const qz = Math.round(vz * 40) / 40;
      const jag = 1.0 + Math.sin(qx * 29 + qy * 23 + seed) * 0.24 + Math.cos(qz * 31 - qx * 19 + seed * 1.7) * 0.18;
      const ny = vy < -rad * 0.25 ? -rad * 0.34 : vy * 0.72 * jag;
      p.setXYZ(i, vx * 1.15 * jag, ny, vz * 0.92 * jag);
      // 凹裂纹带炽亮橙金，凸壳表暗焦炭灰
      const crack = Math.max(0, 1.0 - (jag - 0.72) / 0.56);
      ct.copy(cAsh).lerp(cGlow, Math.min(1, crack * 1.18)).lerp(cCore, Math.max(0, crack - 0.65) * 1.6);
      cols[i * 3] = ct.r;
      cols[i * 3 + 1] = ct.g;
      cols[i * 3 + 2] = ct.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return geo;
  }

  const coalBedGeo = createCrackedEmberGeo(0.24, 1.4);
  const coalBed = new THREE.Mesh(coalBedGeo, emberMat);
  coalBed.scale.set(1.55, 0.32, 0.76);
  coalBed.position.set(0, 0.27, 0.50);
  hearthGroup.add(coalBed);

  const emberChunkGeos = [
    createCrackedEmberGeo(0.095, 2.7),
    createCrackedEmberGeo(0.112, 5.1),
    createCrackedEmberGeo(0.088, 8.3),
  ];
  for (let i = 0; i < 8; i++) {
    const coal = new THREE.Mesh(emberChunkGeos[i % emberChunkGeos.length], emberMat);
    coal.scale.set(1.12 + (i % 3) * 0.14, 0.62 + (i % 2) * 0.22, 0.88 + ((i + 1) % 3) * 0.12);
    coal.position.set((i - 3.5) * 0.092, 0.30 + (i % 3) * 0.028, 0.46 + (i % 3) * 0.048);
    coal.rotation.set(i * 0.7, i * 1.1, i * 0.5);
    hearthGroup.add(coal);
  }
  // 炉口内交错微焦木柴段
  const charredLogMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.94 }));
  [[-0.14, 0.35, 0.52, 0.28, 0.55], [0.15, 0.36, 0.51, -0.32, -0.48]].forEach(([lx, ly, lz, rx, ry]) => {
    const clog = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.044, 0.38, 7)), charredLogMat);
    clog.position.set(lx, ly, lz);
    clog.rotation.set(Math.PI * 0.42 + rx * 0.2, ry, Math.PI * 0.35 * Math.sign(rx));
    hearthGroup.add(clog);
  });

  // 保留 3 枚可被 props.js 可逆掩隐替换的原始炉火锥引用（零破坏 props.js 兼容性）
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

  // 4) LatheGeometry 精雕铸铁大茶壶（带纹肩壶腹、阶梯壶盖与黄铜钮、S形弯曲壶嘴、锻铁拱形提梁，告别光球水壶！）
  const kettleGroup = new THREE.Group();
  kettleGroup.position.set(-0.34, 1.12, 0.06);
  const kettleProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.175, 0.0),
    new THREE.Vector2(0.245, 0.055),
    new THREE.Vector2(0.275, 0.145),
    new THREE.Vector2(0.268, 0.215),
    new THREE.Vector2(0.228, 0.275),
    new THREE.Vector2(0.165, 0.312),
    new THREE.Vector2(0.142, 0.326),
    new THREE.Vector2(0.158, 0.346),
    new THREE.Vector2(0.125, 0.348),
  ];
  const kettleBody = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(kettleProfile, 18)), ironMat);
  kettleBody.castShadow = true;
  const kettleShoulderBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.238, 0.014, 6, 18)), brassMat);
  kettleShoulderBand.rotation.x = Math.PI * 0.5;
  kettleShoulderBand.position.y = 0.245;
  const kettleLidProfile = [
    new THREE.Vector2(0.140, 0.345),
    new THREE.Vector2(0.122, 0.376),
    new THREE.Vector2(0.068, 0.398),
    new THREE.Vector2(0.018, 0.405),
    new THREE.Vector2(0.002, 0.408),
  ];
  const kettleLid = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(kettleLidProfile, 14)), ironMat);
  const kettleKnob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 10, 8)), brassMat);
  kettleKnob.position.y = 0.428;
  // S 形弯曲铸铁壶嘴（TubeGeometry）
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, 0.14, 0.02),
    new THREE.Vector3(-0.33, 0.21, 0.04),
    new THREE.Vector3(-0.38, 0.33, 0.05),
    new THREE.Vector3(-0.43, 0.37, 0.06),
  ]);
  const kettleSpout = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(spoutCurve, 12, 0.032, 8, false)), ironMat);
  // 锻铁拱形提梁 + 双侧壶耳 + 顶段隔热铜环
  const bailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.31, -0.175),
    new THREE.Vector3(0, 0.54, -0.12),
    new THREE.Vector3(0, 0.60, 0),
    new THREE.Vector3(0, 0.54, 0.12),
    new THREE.Vector3(0, 0.31, 0.175),
  ]);
  const kettleBail = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bailCurve, 16, 0.014, 6, false)), ironMat);
  const bailGrip = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 0.13, 8)), warmWoodMat);
  bailGrip.rotation.x = Math.PI * 0.5;
  bailGrip.position.set(0, 0.60, 0);
  [-0.175, 0.175].forEach((ez) => {
    const lug = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.009, 6, 10)), brassMat);
    lug.position.set(0, 0.305, ez);
    kettleGroup.add(lug);
  });
  kettleGroup.add(kettleBody, kettleShoulderBand, kettleLid, kettleKnob, kettleSpout, kettleBail, bailGrip);
  hearthGroup.add(kettleGroup);

  // 5) LatheGeometry 锤纹铜烤饼煎盘 + 锻铁长柄 + 金黄麦饼
  const panProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.32, 0.058),
    new THREE.Vector2(0.335, 0.078),
    new THREE.Vector2(0.305, 0.078),
    new THREE.Vector2(0.26, 0.022),
    new THREE.Vector2(0.002, 0.022),
  ];
  const copperPan = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(panProfile, 18)), brassMat);
  copperPan.position.set(0.34, 1.12, 0.12);
  copperPan.castShadow = true;
  const panHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.022, 0.36, 7)), ironMat);
  panHandle.rotation.z = -1.28;
  panHandle.position.set(0.78, 1.22, 0.12);
  hearthGroup.add(copperPan, panHandle);

  const biscuitMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.72 }));
  [[-0.10, 0.06], [0.11, -0.05], [0.02, 0.14]].forEach(([bx, bz], bi) => {
    const cake = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.095, 12, 8)), biscuitMat);
    cake.scale.set(1.06, 0.42, 1.02);
    cake.position.set(0.34 + bx, 1.175 + (bi % 2) * 0.006, 0.12 + bz);
    hearthGroup.add(cake);
  });

  // P1-4 精修升级：石砌方烟囱 + 屋面防雨泛水铁裙 + 顶部多级挑出石檐冠线、角托齿饰与自然覆雪收口
  const chimX = 0.28;
  const chimZ = -0.34;
  const chimneyStack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.58, 4.92, 0.58)), weatheredStoneMat);
  chimneyStack.position.set(chimX, 3.52, chimZ);
  chimneyStack.castShadow = true;
  chimneyStack.receiveShadow = true;
  const chimneyFlashing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.12, 0.80)), ironMat);
  chimneyFlashing.position.set(chimX, 4.46, chimZ);
  chimneyFlashing.rotation.x = -0.38;
  // 三级叠涩石檐冠线与暗缝收口
  const chimneyNeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.11, 0.66)), carvedArchStoneMat);
  chimneyNeck.position.set(chimX, 5.90, chimZ);
  const chimneyShadowReveal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.04, 0.62)), carvedDarkPlinthMat);
  chimneyShadowReveal.position.set(chimX, 5.975, chimZ);
  const chimneyCrownLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.11, 0.76)), dressedStoneMat);
  chimneyCrownLow.position.set(chimX, 6.04, chimZ);
  const chimneyCrownTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.12, 0.86)), carvedArchStoneMat);
  chimneyCrownTop.position.set(chimX, 6.15, chimZ);
  chimneyCrownTop.castShadow = true;
  // 冠线下方四角与四面中段石托齿饰（Corbel Dentils）
  [
    [-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34],
    [0, -0.36], [0, 0.36], [-0.36, 0], [0.36, 0],
  ].forEach(([dx, dz]) => {
    const dentil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.11, 0.10)), carvedDarkPlinthMat);
    dentil.position.set(chimX + dx, 5.97, chimZ + dz);
    hearthGroup.add(dentil);
  });
  // 烟道角柱 + 烟熏暗口 + 挑檐滴水石帽盖 + 自然柔化雪枕
  [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].forEach(([px, pz]) => {
    const fluePier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.28, 0.11)), brickMat);
    fluePier.position.set(chimX + px, 6.34, chimZ + pz);
    hearthGroup.add(fluePier);
  });
  const flueThroat = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(0.38, 0.08, 0.38)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1a1e26, roughness: 0.96 }))
  );
  flueThroat.position.set(chimX, 6.23, chimZ);
  const chimneyCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.90, 0.11, 0.90)), dressedStoneMat);
  chimneyCap.position.set(chimX, 6.53, chimZ);
  chimneyCap.castShadow = true;
  const chimneyCapSnowGeo = tracker.geo(new THREE.IcosahedronGeometry(0.42, 2));
  const ccsPos = chimneyCapSnowGeo.attributes.position;
  for (let i = 0; i < ccsPos.count; i++) {
    const vx = ccsPos.getX(i), vy = ccsPos.getY(i), vz = ccsPos.getZ(i);
    const wave = Math.sin(vx * 7.5 + vz * 6.2) * 0.025;
    ccsPos.setXYZ(i, vx * 1.12, vy < 0 ? vy * 0.12 : vy * 0.36 + wave, vz * 1.12);
  }
  chimneyCapSnowGeo.computeVertexNormals();
  const chimneyCapSnow = new THREE.Mesh(chimneyCapSnowGeo, snowCapMat);
  chimneyCapSnow.position.set(chimX, 6.60, chimZ);
  hearthGroup.add(
    chimneyStack, chimneyFlashing, chimneyNeck, chimneyShadowReveal,
    chimneyCrownLow, chimneyCrownTop, flueThroat, chimneyCap, chimneyCapSnow
  );

  const benchInside = H.createWoodenBench(tracker, { scale: 0.95 });
  benchInside.position.set(-1.45, 0.36, -0.78);
  const benchFront = H.createWoodenBench(tracker, { scale: 0.9 });
  benchFront.position.set(-1.4, 0.36, 1.62);
  benchFront.rotation.y = Math.PI;
  teahouse.add(benchInside, benchFront);

  // 驿站左右外檐角悬垂暖橙风灯与摇曳红穗（经檐角独立锻铁挑臂外移至 lx = ±4.40, z = 2.74，彻底与蓝鹤纹暖帘留出清晰空气间隙、零穿插零浮空！）
  const eaveLanterns = [];
  [-1, 1].forEach((side, idx) => {
    const anchorX = side * 3.64;
    const lanternX = side * 4.40;
    const bracketZ = 2.74;
    // 檐角独立锻铁水平挑臂 + 45° 卷草斜撑 + 终端挂钩环（稳锚于茶棚檐角横梁）
    const armLen = Math.abs(lanternX - anchorX) + 0.14;
    const eaveArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(armLen, 0.048, 0.048)), ironMat);
    eaveArm.position.set((anchorX + lanternX) * 0.5, 3.56, bracketZ);
    const eaveTieBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.052, 0.84)), ironMat);
    eaveTieBack.position.set(anchorX, 3.56, 2.34);
    const eaveBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.036, 0.036)), ironMat);
    eaveBrace.position.set(anchorX + side * 0.16, 3.39, bracketZ);
    eaveBrace.rotation.z = side * Math.PI * 0.25;
    const eaveHookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.011, 6, 12)), brassMat);
    eaveHookRing.position.set(lanternX, 3.53, bracketZ);
    teahouse.add(eaveArm, eaveTieBack, eaveBrace, eaveHookRing);

    const lg = new THREE.Group();
    lg.position.set(lanternX, 3.52, bracketZ);
    const chain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6)), ironMat);
    chain.position.y = -0.21;
    const cap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.2, 0.16, 6)), ironMat);
    cap.position.y = -0.42;
    const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff7dc,
      emissive: 0xffb347,
      emissiveIntensity: 1.05,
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
      map: worldTex?.glowDisc?.() || null,
      color: 0xffc069,
      transparent: true,
      opacity: 0.42,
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

  // 1.6 核心中景建筑②：驿站拴马桩（加柱帽、铁箍与斜撑）、草料槽与防风铜铃（x: 12.15, z: -3.2）
  const hitchGroup = new THREE.Group();
  hitchGroup.position.set(12.15, 0, -3.2);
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
  // P1 升级：带落地交叉木支架、五板梯形空腔、锻铁包箍与木边沿的立体草料马槽（告别悬空裸方块）
  const troughGroup = new THREE.Group();
  troughGroup.position.set(0, 0, 0.35);
  [-0.64, 0.64].forEach((tx) => {
    [-1, 1].forEach((dir) => {
      const trestleLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.54, 0.085)), timberPostMat);
      trestleLeg.position.set(tx, 0.23, dir * 0.11);
      trestleLeg.rotation.x = dir * 0.44;
      trestleLeg.castShadow = true;
      troughGroup.add(trestleLeg);
    });
    const footShoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.06, 0.54)), timberPostMat);
    footShoe.position.set(tx, 0.03, 0);
    troughGroup.add(footShoe);
  });
  const troughStretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.07, 0.08)), timberPostMat);
  troughStretcher.position.set(0, 0.18, 0);
  const troughFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.66, 0.065, 0.46)), darkWoodMat);
  troughFloor.position.set(0, 0.36, 0);
  troughFloor.castShadow = true;
  troughFloor.receiveShadow = true;
  troughGroup.add(troughStretcher, troughFloor);

  // 前后外倾梯形槽壁与顶部压边木条
  [-1, 1].forEach((side) => {
    const wall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.38, 0.055)), warmWoodMat);
    wall.position.set(0, 0.53, side * 0.26);
    wall.rotation.x = side * 0.16;
    wall.castShadow = true;
    wall.receiveShadow = true;
    const rim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.80, 0.048, 0.082)), timberPostMat);
    rim.position.set(0, 0.72, side * 0.29);
    troughGroup.add(wall, rim);
  });
  // 左右端板与四角锻铁包角
  [-0.84, 0.84].forEach((ex) => {
    const endWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.38, 0.56)), darkWoodMat);
    endWall.position.set(ex, 0.53, 0);
    endWall.castShadow = true;
    const endCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.085, 0.05, 0.64)), timberPostMat);
    endCap.position.set(ex, 0.72, 0);
    troughGroup.add(endWall, endCap);
    [-0.27, 0.27].forEach((ez) => {
      const cornerIron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.38, 0.095)), ironMat);
      cornerIron.position.set(ex, 0.53, ez);
      troughGroup.add(cornerIron);
    });
  });
  // 三道锻铁加固包箍（槽底 + 前后外贴铁带）
  [-0.52, 0, 0.52].forEach((bx) => {
    const botStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.026, 0.50)), ironMat);
    botStrap.position.set(bx, 0.325, 0);
    troughGroup.add(botStrap);
    [-1, 1].forEach((side) => {
      const sideStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.39, 0.024)), ironMat);
      sideStrap.position.set(bx, 0.53, side * 0.295);
      sideStrap.rotation.x = side * 0.16;
      troughGroup.add(sideStrap);
    });
  });
  // 槽内分层金黄干草簇与边沿微雪
  const hayMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd6b057, roughness: 0.92 }));
  const hayInnerMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb58d3e, roughness: 0.94 }));
  const hayBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.18, 0.44)), hayInnerMat);
  hayBase.position.set(0, 0.48, 0);
  troughGroup.add(hayBase);
  for (let i = 0; i < 7; i++) {
    const hay = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.20 + (i % 2) * 0.025, 9, 7)), i % 2 === 0 ? hayMat : hayInnerMat);
    hay.scale.set(1.22, 0.55, 0.86);
    hay.position.set(-0.60 + i * 0.20, 0.62 + (i % 3) * 0.025, ((i % 2) - 0.5) * 0.12);
    troughGroup.add(hay);
  }
  const troughSnowL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.036, 0.075)), snowCapMat);
  troughSnowL.position.set(-0.62, 0.755, 0.29);
  const troughSnowR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.036, 0.075)), snowCapMat);
  troughSnowR.position.set(0.64, 0.755, -0.29);
  troughGroup.add(troughSnowL, troughSnowR);
  hitchGroup.add(hitchBar, hitchRoof, hitchSnow, ringL, ropeHang, troughGroup);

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

  // 亭中主石里程碑（P1-2 精雕斜切线脚 + 倒角青石底座 + 苔霜基石 + 深凿碑文 + 嵌入式星盘徽章）
  const msBase1 = new THREE.Mesh(createChamferSlabGeo(1.56, 0.24, 1.20, 0.032), carvedDarkPlinthMat);
  msBase1.position.set(0, 0.54, -0.08);
  const msBase2 = new THREE.Mesh(createChamferSlabGeo(1.26, 0.19, 0.94, 0.028), dressedStoneMat);
  msBase2.position.set(0, 0.74, -0.08);
  const msBaseMolding = new THREE.Mesh(createChamferSlabGeo(1.10, 0.11, 0.76, 0.022), carvedArchStoneMat);
  msBaseMolding.position.set(0, 0.88, -0.08);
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
  // 碑身四角倒角护棱石肋与顶部叠涩倒角檐口线脚
  [[-0.46, -0.35], [0.46, -0.35], [-0.46, 0.19], [0.46, 0.19]].forEach(([rx, rz]) => {
    const rib = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.056, 2.16, 6)), dressedStoneMat);
    rib.position.set(rx, 1.98, rz);
    milestoneGroup.add(rib);
  });
  const msMossMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b5c4f, roughness: 0.94, metalness: 0.02 }));
  [[-0.64, 0.65, 0.34, 0.18], [0.60, 0.65, 0.30, 0.16], [-0.52, 0.84, -0.44, 0.15]].forEach(([mx, my, mz, mr], mi) => {
    const msMoss = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(mr, 1)), msMossMat);
    msMoss.scale.set(1.25, 0.42, 0.96);
    msMoss.position.set(mx, my, mz);
    msMoss.rotation.y = mi * 1.1;
    milestoneGroup.add(msMoss);
  });
  const msCorniceLow = new THREE.Mesh(createChamferSlabGeo(1.08, 0.11, 0.72, 0.022), dressedStoneMat);
  msCorniceLow.position.set(0, 3.11, -0.08);
  const msCorniceTop = new THREE.Mesh(createChamferSlabGeo(1.18, 0.13, 0.80, 0.025), carvedArchStoneMat);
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

  // 1.8 中央通往澄岚镇石木牌坊（x: -1.5, z: -4.8，适度收拢挑檐跨度以与右侧驿站茶棚留出 >= 1.4m 清晰天空留白！）
  const chenglanArch = new THREE.Group();
  chenglanArch.position.set(-1.5, 0, -4.8);
  root.add(chenglanArch);

  [-1.85, 1.85].forEach((ax) => {
    const colFoot = new THREE.Mesh(createChamferSlabGeo(0.80, 0.18, 0.80, 0.03), carvedDarkPlinthMat);
    colFoot.position.set(ax, 0.09, 0);
    const colBase = new THREE.Mesh(createChamferSlabGeo(0.66, 0.48, 0.66, 0.03), carvedArchStoneMat);
    colBase.position.set(ax, 0.41, 0);
    const colCap = new THREE.Mesh(createChamferSlabGeo(0.74, 0.13, 0.74, 0.025), dressedStoneMat);
    colCap.position.set(ax, 0.70, 0);
    const colDrum = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.16, 8)), dressedStoneMat);
    colDrum.rotation.y = Math.PI / 8;
    colDrum.position.set(ax, 0.84, 0);
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.165, 0.20, 4.15, 12)), timberPostMat);
    col.position.set(ax, 2.74, 0);
    col.castShadow = true;
    const hoop1 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.022, 6, 14)), ironMat);
    hoop1.rotation.x = Math.PI * 0.5;
    hoop1.position.set(ax, 1.05, 0);
    const hoop2 = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.185, 0.022, 6, 14)), ironMat);
    hoop2.rotation.x = Math.PI * 0.5;
    hoop2.position.set(ax, 4.42, 0);
    // 柱箍四面黄铜铆钉饰珠
    for (let s = 0; s < 4; s++) {
      const sa = (s / 4) * Math.PI * 2;
      const stud = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.022, 6, 6)), brassMat);
      stud.position.set(ax + Math.cos(sa) * 0.215, 1.05, Math.sin(sa) * 0.215);
      chenglanArch.add(stud);
    }
    chenglanArch.add(colFoot, colBase, colCap, colDrum, col, hoop1, hoop2);
    addKneeBrace(chenglanArch, ax, 3.84, 0, ax < 0 ? 1 : -1, 0, 0.70);
  });
  const archBeam1 = new THREE.Mesh(createChamferSlabGeo(4.68, 0.28, 0.34, 0.024), timberPostMat);
  archBeam1.position.y = 3.92;
  const archBeam2 = new THREE.Mesh(createChamferSlabGeo(5.18, 0.24, 0.40, 0.024), timberPostMat);
  archBeam2.position.y = 4.68;
  // 额枋间三组雕木榫卯斗拱托块 + 透空竖棂（纯建筑雕饰，零文字）
  [-1.25, 0, 1.25].forEach((bx) => {
    const corbel = new THREE.Mesh(createChamferSlabGeo(0.24, 0.52, 0.26, 0.02), darkWoodMat);
    corbel.position.set(bx, 4.30, 0);
    const capBlock = new THREE.Mesh(createChamferSlabGeo(0.42, 0.10, 0.34, 0.016), warmWoodMat);
    capBlock.position.set(bx, 4.54, 0);
    const brassPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.14, 0.28)), brassMat);
    brassPlate.position.set(bx, 4.30, 0);
    chenglanArch.add(corbel, capBlock, brassPlate);
  });
  const chenglanRoof = buildAlpineSlateRoof({
    width: 4.95,
    depth: 1.50,
    pitch: 0.44,
    eaveY: 4.84,
    rafterCount: 11,
    overhangX: 0.34,
    overhangZ: 0.36,
    includeGableTruss: true,
  });
  // 澄岚谷道石木牌坊：遵循全域零门匾规范，仅保留优雅双梁与覆雪板瓦屋顶（两侧迎风澄岚垂旗由 near.js 保留）
  chenglanArch.add(archBeam1, archBeam2, chenglanRoof.group);

  // 澄岚谷道牌坊双侧：六棱锻铁防风罩悬灯 + 暖琥珀烛芯（告别裸露薄荷绿圆柱）
  const archLanternMats = [];
  const archRibGeo = tracker.geo(new THREE.BoxGeometry(0.018, 0.31, 0.018));
  [-1.48, 1.48].forEach((lx) => {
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
      emissiveIntensity: 1.00,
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
      map: worldTex?.glowDisc?.() || null,
      color: 0xffc069,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    lHalo.position.y = -0.58;
    lHalo.scale.set(1.25, 1.25, 1);

    lg.add(lHook, lRing, lHood, lHoodTop, lTopCollar, lBotCollar, lDrop, lMesh, lHalo);
    chenglanArch.add(lg);
    archLanternMats.push(lMat);
    if (typeof worldTex?.glowDisc === 'function') {
      const archPoolGeo = tracker.geo(new THREE.CircleGeometry(1.35, 20));
      archPoolGeo.rotateX(-Math.PI * 0.5);
      const archPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
        map: worldTex.glowDisc(),
        color: 0xffc46a,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }));
      const archPool = new THREE.Mesh(archPoolGeo, archPoolMat);
      archPool.position.set(lx, 0.016, 0.26);
      archPool.renderOrder = 2;
      chenglanArch.add(archPool);
    }
  });

  // 1.9 右侧北境阿尔卑斯边防石堡哨卡（x: 24.8, z: 0.1，呼应 northwind_tavern 出口！）
  // 含：跨官道立体石拱券（11 块楔形拱石 + 拱顶锁石 + 铁闸齿）、北侧石砌瞭望箭楼、
  //     悬挑木质斜撑瞭望回廊、外露椽头覆雪石板瓦瞭望屋顶与迎风军旗！
  const northGate = new THREE.Group();
  northGate.position.set(24.8, 0, 0.1);
  root.add(northGate);

  if (typeof H.createContactShadowDecal === 'function') {
    // 仅覆盖北侧石砌主瞭望堡体基底，拱门南北双石墩接触影由 near.js 精准对齐 z=-2.68/+2.88 渲染，避免跨路黑影与重叠 Z-fighting
    const ngShadow = H.createContactShadowDecal(tracker, { w: 4.4, d: 4.2, opacity: 0.36, y: 0.012 });
    ngShadow.position.set(25.05, 0.012, -3.6);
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
    emissiveIntensity: 1.00,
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
    emissiveIntensity: 1.05,
    roughness: 0.2,
  }));
  const watchLantern = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.14, 0.38, 8)), watchLanternMat);
  watchLantern.position.set(-1.35, deckY + 1.65, towerZ);
  const watchHalo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
    map: worldTex?.glowDisc?.() || null,
    color: 0xffc66e,
    transparent: true,
    opacity: 0.42,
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
  northGate.add(bannerPole, northBanner);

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
  // P1 升级：西林古石界碑（两级阶梯石座 + 尖拱斜角挤出碑身 + 凹嵌铭牌框 + 铜徽 + 铁箍 + 坡顶雪帽，告别裸方块）
  const westSteleGroup = new THREE.Group();
  westSteleGroup.position.set(-20.2, 0, -3.5);
  westSteleGroup.rotation.z = -0.04;
  const wsPlinthLow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.22, 0.58)), carvedDarkPlinthMat);
  wsPlinthLow.position.y = 0.11;
  wsPlinthLow.castShadow = true;
  wsPlinthLow.receiveShadow = true;
  const wsPlinthMid = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.14, 0.44)), dressedStoneMat);
  wsPlinthMid.position.y = 0.29;
  wsPlinthMid.castShadow = true;

  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.30, 0);
  steleShape.lineTo(0.30, 0);
  steleShape.lineTo(0.26, 1.38);
  steleShape.quadraticCurveTo(0.24, 1.62, 0, 1.76);
  steleShape.quadraticCurveTo(-0.24, 1.62, -0.26, 1.38);
  steleShape.closePath();
  const steleBodyGeo = tracker.geo(new THREE.ExtrudeGeometry(steleShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.026,
    bevelSegments: 2,
    curveSegments: 12,
  }));
  steleBodyGeo.translate(0, 0, -0.12);
  const wsBody = new THREE.Mesh(steleBodyGeo, carvedArchStoneMat);
  wsBody.position.y = 0.36;
  wsBody.castShadow = true;
  wsBody.receiveShadow = true;

  // 正面凹嵌石刻线脚边框 + 青铜圆徽 + 锻铁加固箍带
  const wsInsetRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.96, 0.035)), dressedStoneMat);
  wsInsetRim.position.set(0, 1.10, 0.145);
  const wsInsetCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.84, 0.025)), carvedDarkPlinthMat);
  wsInsetCore.position.set(0, 1.10, 0.158);
  const wsMedallion = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.018, 6, 16)), brassMat);
  wsMedallion.position.set(0, 1.76, 0.155);
  const wsCrestDot = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), brassMat);
  wsCrestDot.position.set(0, 1.76, 0.16);
  const wsIronBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.62, 0.055, 0.32)), ironMat);
  wsIronBand.position.set(0, 0.56, 0);
  // 双坡石压顶帽 + 覆雪
  const wsCapL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.075, 0.38)), dressedStoneMat);
  wsCapL.position.set(-0.15, 2.08, 0);
  wsCapL.rotation.z = 0.42;
  const wsCapR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.075, 0.38)), dressedStoneMat);
  wsCapR.position.set(0.15, 2.08, 0);
  wsCapR.rotation.z = -0.42;
  const wsSnowL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.055, 0.36)), snowCapMat);
  wsSnowL.position.set(-0.15, 2.14, 0);
  wsSnowL.rotation.z = 0.42;
  const wsSnowR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.055, 0.36)), snowCapMat);
  wsSnowR.position.set(0.15, 2.14, 0);
  wsSnowR.rotation.z = -0.42;
  westSteleGroup.add(
    wsPlinthLow, wsPlinthMid, wsBody, wsInsetRim, wsInsetCore,
    wsMedallion, wsCrestDot, wsIronBand, wsCapL, wsCapR, wsSnowL, wsSnowR
  );
  const escapePost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 2.35, 10)), timberPostMat);
  escapePost.position.set(-24.1, 1.17, -2.85);
  const escapeCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.15, 0.16, 4)), ironMat);
  escapeCap.rotation.y = Math.PI * 0.25;
  escapeCap.position.set(-24.1, 2.42, -2.85);
  const escapeHoop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.018, 6, 12)), ironMat);
  escapeHoop.rotation.x = Math.PI * 0.5;
  escapeHoop.position.set(-24.1, 2.18, -2.85);
  root.add(westSteleGroup, escapePost, escapeCap, escapeHoop);

  // 1.11 道路两侧阿尔卑斯矮石墙（压顶石 + 间隔石墩 + 顶面覆雪）与铁箍立柱帽木栅栏
  const wallGroup = new THREE.Group();
  root.add(wallGroup);

  function addDwarfStoneWall(x1, x2, z, seed) {
    const len = x2 - x1;
    if (len < 1.2) return;
    const cx = (x1 + x2) * 0.5;
    const wallH = 0.74;
    const wallD = 0.48;
    const baseY = Math.max(0, sampleSnowGroundY(cx, z), sampleSnowGroundY(x1, z), sampleSnowGroundY(x2, z));
    const bodyH = wallH + baseY + 0.08;
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, bodyH, wallD)), weatheredStoneMat);
    body.position.set(cx, baseY + wallH - bodyH * 0.5, z);
    body.castShadow = true;
    body.receiveShadow = true;
    // 挑檐压顶石板（Coping Slabs）
    const coping = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.14, 0.12, wallD + 0.16)), dressedStoneMat);
    coping.position.set(cx, baseY + wallH + 0.06, z);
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
    snowTop.position.set(cx, baseY + wallH + 0.16, z);
    wallGroup.add(body, coping, snowTop);

    // 两端与中段石砌端墩（带四角锥顶石）
    const pierCount = Math.max(2, Math.floor(len / 4.2) + 1);
    for (let i = 0; i < pierCount; i++) {
      const px = x1 + (i / (pierCount - 1)) * len;
      const pierH = wallH + 0.34 + baseY + 0.08;
      const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, pierH, 0.66)), carvedDarkPlinthMat);
      pier.position.set(px, baseY + wallH + 0.34 - pierH * 0.5, z);
      pier.castShadow = true;
      const pCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.12, 0.74)), dressedStoneMat);
      pCap.position.set(px, baseY + wallH + 0.38, z);
      const pPyr = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.36, 0.22, 4)), snowCapMat);
      pPyr.rotation.y = Math.PI * 0.25;
      pPyr.position.set(px, baseY + wallH + 0.54, z);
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
  if (typeof H.createContactShadowDecal === 'function') {
    [
      [-20.0, -3.48, 6.8], [-5.2, -4.35, 2.2], [19.3, -3.65, 5.4],
      [-17.85, 3.82, 9.6], [17.2, 3.82, 9.6],
    ].forEach(([wx, wz, wl]) => {
      const wy = Math.max(0, sampleSnowGroundY(wx, wz)) + 0.012;
      const wSh = H.createContactShadowDecal(tracker, { w: wl, d: 1.05, opacity: 0.34, y: wy, shape: 'rect', color: 0x0f1a2d });
      wSh.position.set(wx, wy, wz);
      wallGroup.add(wSh);
    });
  }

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

  // 1.13 3A 多树种北境高山混交林（主视野 x∈[-8.5,+8.5] 至少 3 棵银皮黑纹白桦 + 红枫 + 冰紫错落呼应，严避建筑/谷道/巨岩穿模）
  const trees = [];
  const treeSpecs = [
    [-28.5, -5.8, 'snowPine', 1.26, 11],
    [-23.8, -6.5, 'birchGold', 1.08, 12],
    [-19.2, -7.6, 'snowPine', 1.28, 13],
    [-16.6, -6.1, 'mapleRed', 1.04, 14],
    [-12.6, -8.3, 'birchFrost', 1.12, 15],
    [-10.2, -10.4, 'snowPine', 1.30, 16],
    [-7.65, -9.85, 'mapleRed', 1.12, 32],
    [-6.25, -11.85, 'iceViolet', 1.08, 34],
    [-5.8, -8.4, 'birch', 1.06, 17],
    [1.85, -8.15, 'birch', 1.08, 31],
    [1.9, -11.2, 'autumn', 1.04, 18],
    [3.0, -13.6, 'snowPine', 1.16, 19],
    [7.45, -9.65, 'birchGold', 1.16, 33],
    [12.8, -8.9, 'cedar', 1.18, 20],
    [15.4, -7.5, 'birchFrost', 1.08, 21],
    [18.8, -8.3, 'snowPine', 1.26, 22],
    [20.8, -6.6, 'mapleRed', 1.04, 23],
    [27.4, -9.2, 'snowPine', 1.32, 24],
    [29.4, -5.8, 'birchGold', 1.14, 25],
    [-26.2, 6.2, 'birchFrost', 0.96, 26],
    [16.8, 6.4, 'snowPine', 0.98, 27],
    [26.5, 5.8, 'mapleRed', 0.96, 28],
  ];
  const birchBarkMap = worldTex?.bark?.('birch') || null;
  treeSpecs.forEach(([tx, tz, style, scale, seed]) => {
    const isBirchFrost = style === 'birchFrost';
    const baseStyle = isBirchFrost ? 'birch' : style;
    const t = H.createStylizedTree(tracker, { style: baseStyle, scale, seed });
    if (isBirchFrost) {
      // 保留真实银白剥落白桦树皮与横向黑褐皮孔，同时赋予细密霜白冬桦叶簇色阶
      const leafTint = 0xeff6ff;
      const coreTint = 0xe4f0fa;
      t.group.traverse((obj) => {
        if (!obj || !obj.isMesh || !obj.material) return;
        const mat = obj.material;
        const cacheKey = typeof mat.customProgramCacheKey === 'function'
          ? String(mat.customProgramCacheKey() || '')
          : '';
        const objName = String(obj.name || '').toLowerCase();
        const isCanopyChild = Boolean(obj.parent && obj.parent !== t.group);
        const isFoliageCore = Boolean(
          mat.vertexColors ||
          /tree_core|foliage|grazing|w3d_gf|planA/i.test(cacheKey) ||
          /core|canopy|leaf|foliage/i.test(objName) ||
          isCanopyChild
        );
        if (obj.isInstancedMesh) {
          mat.color.setHex(leafTint);
        } else if (isFoliageCore) {
          mat.color.setHex(coreTint);
        } else {
          if (birchBarkMap && !mat.map) {
            mat.map = birchBarkMap;
            if (birchBarkMap.userData?.normalMap) mat.normalMap = birchBarkMap.userData.normalMap;
            if (birchBarkMap.userData?.roughnessMap) mat.roughnessMap = birchBarkMap.userData.roughnessMap;
          }
          mat.color.setHex(0xf6f6f2);
          mat.needsUpdate = true;
        }
      });
    }
    const treeGroundY = Math.max(0, sampleSnowGroundY(tx, tz));
    t.group.position.set(tx, treeGroundY - 0.06, tz);
    root.add(t.group);
    trees.push(t);
    if (Math.abs(tx) <= 13 && tz >= -12.5 && typeof H.createContactShadowDecal === 'function') {
      const sh = H.createContactShadowDecal(tracker, {
        w: 2.25 * scale,
        d: 1.95 * scale,
        opacity: 0.36,
        y: treeGroundY + 0.014,
        color: 0x0f1a2d,
        shape: 'oval',
      });
      sh.position.set(tx, treeGroundY + 0.014, tz);
      root.add(sh);
    }
  });
  if (typeof H.createGroundScatterCluster === 'function') {
    [
      { x: -5.8,  z: -8.4,  type: 'leaves', color: 0xdcb868, count: 14, radius: 1.35, seed: 931 },
      { x: 1.85,  z: -8.15, type: 'leaves', color: 0xdcb868, count: 14, radius: 1.35, seed: 932 },
      { x: -7.65, z: -9.85, type: 'leaves', color: 0xc84c36, count: 16, radius: 1.40, seed: 933 },
      { x: 7.45,  z: -9.65, type: 'leaves', color: 0xe6be58, count: 14, radius: 1.40, seed: 934 },
      { x: 1.85,  z: -8.05, type: 'pebbles', color: 0x7b8998, count: 6, radius: 0.85, seed: 935 },
      { x: -5.8,  z: -8.3,  type: 'pebbles', color: 0x7b8998, count: 6, radius: 0.85, seed: 936 },
    ].forEach((rs) => {
      const gy = Math.max(0, sampleSnowGroundY(rs.x, rs.z));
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

  // P0-1 修复：冬日冰霜枯苇与冻雪芒草丛保留 3D 弯草原生顶点色阶，并逐实例精准贴合 sampleSnowGroundY 地形高程！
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
      (Math.hypot(x - 3.65, z - 3.85) < 2.2) ||
      (x > 21.5 && z > -6.8 && z < 3.8)
    ),
  });
  {
    const meadowMat4 = new THREE.Matrix4();
    frostMeadow.group.traverse((obj) => {
      if (!obj || !obj.isInstancedMesh) return;
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, meadowMat4);
        const mx = meadowMat4.elements[12];
        const mz = meadowMat4.elements[14];
        meadowMat4.elements[13] = Math.max(0, sampleSnowGroundY(mx, mz)) - 0.015;
        obj.setMatrixAt(i, meadowMat4);
      }
      obj.instanceMatrix.needsUpdate = true;
    });
  }
  root.add(frostMeadow.group);

  // =========================================================================
  // PASS 2 · 再精细化（匠作道具、细腻路缘鹅卵石、积雪枕、手推车、柴火与雪堆）
  // =========================================================================
  const propRng = makeRng(202608);
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  // 2.1 InstancedMesh：贴地低矮棱角覆霜路缘青灰砾石（彻底消灭竖立惨白椭球“白鸡蛋”，严格避让全部家具/柱基/火坑/路标！）
  const curbGeo = tracker.geo(new THREE.DodecahedronGeometry(0.18, 0));
  const cPos = curbGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const vx = cPos.getX(i);
    const vy = cPos.getY(i);
    const vz = cPos.getZ(i);
    const facet = 1.0 + Math.sin(vx * 11.0 + vz * 8.0) * 0.14 + Math.cos(vy * 9.0 - vx * 6.0) * 0.10;
    const ny = vy < 0 ? vy * 0.22 : vy * 0.44 * facet;
    cPos.setXYZ(i, vx * 1.18 * facet, ny, vz * 0.96 * facet);
  }
  curbGeo.computeVertexNormals();
  const curbMat = tracker.mat(new THREE.MeshStandardMaterial(attachPbr({
    color: 0x627082,
    roughness: 0.92,
    metalness: 0.03,
    flatShading: true,
  }, 'cobble', { rx: 1, ry: 1, normalScale: 1.05 })));

  function isExcludedRoadsideProp(x, z) {
    // 1. 中央澄岚谷道分岔口与牌坊双柱（-3.35/-4.8 与 +0.35/-4.8）
    if (x > -4.65 && x < 1.55 && z < -1.2) return true;
    if (Math.hypot(x + 3.35, z + 4.8) < 1.85) return true;
    if (Math.hypot(x - 0.35, z + 4.8) < 1.85) return true;
    // 2. 露天茶桌与两张木凳 >= 2.2m 绝对净空圈（桌 (1.75,-2.85), 左凳 (0.93,-2.82), 右凳 (2.11,-2.25)）
    if (Math.hypot(x - 1.75, z + 2.85) < 2.25) return true;
    if (Math.hypot(x - 0.93, z + 2.82) < 1.85) return true;
    if (Math.hypot(x - 2.11, z + 2.25) < 1.85) return true;
    // 3. 驿站茶棚全占地与左前柱转角墩
    if (x > 2.35 && x < 11.35 && z > -8.1 && z < -1.5) return true;
    // 4. 里程碑亭全占地与矮石墙端墩
    if (x > -11.3 && x < -5.8 && z > -6.6 && z < -1.9) return true;
    if (x > -6.5 && x < -3.7 && z > -5.1 && z < -3.4) return true;
    // 5. 三向分岔路标（-4.92, -2.72）>= 2.0m 净空
    if (Math.hypot(x + 4.92, z + 2.72) < 2.05) return true;
    // 6. 前景余烬篝火坑（3.65, 3.85）>= 2.5m 净空
    if (Math.hypot(x - 3.65, z - 3.85) < 2.55) return true;
    // 7. 其他核心道具缓冲
    if (Math.hypot(x + 12.05, z + 4.35) < 2.0) return true;
    if (Math.hypot(x - 15.10, z + 3.85) < 2.1) return true;
    if (Math.hypot(x - 12.15, z + 3.2) < 2.0) return true;
    if (Math.hypot(x - 12.35, z + 5.45) < 2.0) return true;
    if (Math.hypot(x + 14.2, z + 2.85) < 3.2) return true;
    if (x > 21.5 && z > -6.5 && z < 3.8) return true;
    return false;
  }

  const curbPlacements = [];
  for (let i = 0; i < 128; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = -29 + (i / 128) * 58 + (propRng() - 0.5) * 0.9;
    const z = side < 0
      ? (-3.05 - propRng() * 0.72)
      : (3.35 + propRng() * 1.42);
    const ry = propRng() * Math.PI * 2;
    const rx = (propRng() - 0.5) * 0.16;
    const rz = (propRng() - 0.5) * 0.16;
    const sx = 0.68 + propRng() * 0.65;
    const sy = 0.55 + propRng() * 0.35;
    const sz = 0.64 + propRng() * 0.62;
    const shade = 0.44 + propRng() * 0.20;
    if (isExcludedRoadsideProp(x, z)) continue;
    curbPlacements.push({ x, y: Math.max(0, sampleSnowGroundY(x, z)) + 0.02, z, rx, ry, rz, sx, sy, sz, shade });
  }
  const curbMesh = new THREE.InstancedMesh(curbGeo, curbMat, Math.max(1, curbPlacements.length));
  for (let i = 0; i < curbPlacements.length; i++) {
    const cp = curbPlacements[i];
    dummy.position.set(cp.x, cp.y, cp.z);
    dummy.rotation.set(cp.rx, cp.ry, cp.rz);
    dummy.scale.set(cp.sx, cp.sy, cp.sz);
    dummy.updateMatrix();
    curbMesh.setMatrixAt(i, dummy.matrix);
    tmpCol.setRGB(cp.shade * 0.92, cp.shade * 0.98, cp.shade * 1.08);
    curbMesh.setColorAt(i, tmpCol);
  }
  curbMesh.count = curbPlacements.length;
  curbMesh.instanceMatrix.needsUpdate = true;
  if (curbMesh.instanceColor) curbMesh.instanceColor.needsUpdate = true;
  root.add(curbMesh);

  // 2.2 InstancedMesh：贴地扁平自然起伏柔化雪垄（带雪面微噪点与冷蓝暗部，彻底消灭竖立白鸡蛋雪块！）
  const snowMoundGeo = tracker.geo(new THREE.IcosahedronGeometry(0.46, 3));
  const smPos = snowMoundGeo.attributes.position;
  const smCols = new Float32Array(smPos.count * 3);
  const cDriftHi = new THREE.Color(0xf0f6fe);
  const cDriftLo = new THREE.Color(0xb8d0ea);
  const cDriftTmp = new THREE.Color();
  for (let i = 0; i < smPos.count; i++) {
    const vx = smPos.getX(i);
    const vy = smPos.getY(i);
    const vz = smPos.getZ(i);
    const ridge = Math.sin(vx * 5.2 + vz * 3.1) * 0.045 + Math.cos(vx * 2.8 - vz * 6.4) * 0.032;
    const windSkew = vx * 0.16;
    const ny = vy < 0 ? vy * 0.08 : Math.pow(Math.max(0, vy / 0.46), 1.35) * 0.34 + ridge * Math.max(0, vy / 0.46);
    smPos.setXYZ(i, vx * 1.32 + windSkew * Math.max(0, vy), ny, vz * 1.02 + ridge * 0.28);
    const hMix = Math.max(0, Math.min(1, ny / 0.32));
    cDriftTmp.copy(cDriftLo).lerp(cDriftHi, hMix);
    smCols[i * 3] = cDriftTmp.r;
    smCols[i * 3 + 1] = cDriftTmp.g;
    smCols[i * 3 + 2] = cDriftTmp.b;
  }
  snowMoundGeo.setAttribute('color', new THREE.BufferAttribute(smCols, 3));
  snowMoundGeo.computeVertexNormals();

  function isExcludedSnowbank(x, z) {
    if (isExcludedRoadsideProp(x, z)) return true;
    // 中央前景道路与开放区
    if (z > -3.5 && z < 4.25) return true;
    if (Math.abs(x) < 5.6 && z > 3.2 && z < 4.7) return true;
    // 牌坊正后方蜿蜒雪谷通道净空
    if (z < -3.2 && Math.abs(x - valleyCenterX(z)) < 3.4) return true;
    return false;
  }

  const moundPlacements = [];
  for (let attempt = 0; attempt < 260 && moundPlacements.length < 34; attempt++) {
    const isFront = attempt % 3 === 0;
    const x = -28 + propRng() * 56;
    const z = isFront ? (4.45 + propRng() * 2.3) : (-4.4 - propRng() * 5.5);
    const ry = (propRng() - 0.5) * 0.7;
    const sx = 1.65 + propRng() * 1.35;
    const sy = 0.16 + propRng() * 0.14;
    const sz = 1.15 + propRng() * 0.85;
    if (isExcludedSnowbank(x, z)) continue;
    moundPlacements.push({ x, z, ry, sx, sy, sz });
  }
  const moundMesh = new THREE.InstancedMesh(snowMoundGeo, snowSculptMat, Math.max(1, moundPlacements.length));
  for (let i = 0; i < moundPlacements.length; i++) {
    const mp = moundPlacements[i];
    const moundGroundY = Math.max(0, sampleSnowGroundY(mp.x, mp.z));
    dummy.position.set(mp.x, moundGroundY - 0.01, mp.z);
    dummy.rotation.set(0, mp.ry, 0);
    dummy.scale.set(mp.sx, mp.sy, mp.sz);
    dummy.updateMatrix();
    moundMesh.setMatrixAt(i, dummy.matrix);
  }
  moundMesh.count = moundPlacements.length;
  moundMesh.instanceMatrix.needsUpdate = true;
  root.add(moundMesh);

  // 2.3 InstancedMesh：檐下长短错落半透明冰凌（对齐新茶棚 x=6.90、收拢牌坊与堡垒山墙双坡屋檐，严避店招与金匾，零 transmission）
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.038, 0.44, 6));
  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf1ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.14,
    roughness: 0.12,
    clearcoat: 0.92,
    transparent: true,
    opacity: 0.74,
  }));
  const iciclePoints = [];
  // 茶棚左右两翼厚雪檐口（长短错落双疏密，严避中央霁馆纹章店招 x ∈ [5.90, 7.90]）
  for (let i = 0; i < 12; i++) {
    const ix = 2.95 + (i / 11) * 2.75;
    const drop = (i % 3 === 0) ? 1.28 : (i % 2 === 0 ? 0.88 : 0.56);
    iciclePoints.push([ix, 3.49 - drop * 0.05, -2.10, drop, false]);
  }
  for (let i = 0; i < 12; i++) {
    const ix = 8.10 + (i / 11) * 2.75;
    const drop = (i % 3 === 1) ? 1.32 : (i % 2 === 0 ? 0.84 : 0.52);
    iciclePoints.push([ix, 3.49 - drop * 0.05, -2.10, drop, false]);
  }
  // 茶棚烟囱石檐冠线微挂 2 枚短冰凌
  iciclePoints.push([teahouseX + 1.85 + 0.28 - 0.34, 6.46, teahouseZ - 0.55 - 0.34 + 0.40, 0.54, false]);
  iciclePoints.push([teahouseX + 1.85 + 0.28 + 0.34, 6.48, teahouseZ - 0.55 - 0.34 + 0.40, 0.46, false]);
  // 澄岚牌坊左右两翼檐口（严避「澄岚谷道」匾额 x ∈ [-2.72, -0.28]）
  for (let i = 0; i < 5; i++) {
    const drop = i % 2 === 0 ? 1.05 : 0.65;
    iciclePoints.push([-4.16 + (i / 4) * 1.24, 4.72, -3.72, drop, false]);
  }
  for (let i = 0; i < 5; i++) {
    const drop = i % 2 === 1 ? 1.08 : 0.64;
    iciclePoints.push([-0.10 + (i / 4) * 1.24, 4.72, -3.72, drop, false]);
  }
  // 里程碑亭檐口
  for (let i = 0; i < 10; i++) {
    const drop = i % 3 === 0 ? 1.12 : 0.72;
    iciclePoints.push([-8.5 - 1.6 + (i / 9) * 3.2, 3.88, -2.82, drop, false]);
  }
  // 北境边防石堡瞭望箭楼西山墙双坡屋檐（精确按 buildAlpineSlateRoof 双坡方程算出瓦底高程，根部 100% 嵌入檐底！）
  // bastionRoof: centerZ = 0.1 + (-3.7) = -3.60, pitch = 0.54, halfD = 4.15*0.5 + 0.52 = 2.595, eaveY = deckY + 2.38 = 8.60
  const bastionRoofCenterZ = 0.1 + towerZ;
  const bastionRoofPitch = 0.54;
  const bastionRoofHalfD = 4.15 * 0.5 + 0.52;
  const bastionRoofRidgeY = (deckY + 2.38) + bastionRoofHalfD * Math.tan(bastionRoofPitch);
  const bastionSlateUnderOffset = 0.05 / Math.cos(bastionRoofPitch);
  for (let i = 0; i < 8; i++) {
    const drop = i % 2 === 0 ? 1.15 : 0.76;
    const dz = -2.0 + (i / 7) * 4.0;
    const iz = bastionRoofCenterZ + dz;
    const eaveUnderY = bastionRoofRidgeY - Math.abs(dz) * Math.tan(bastionRoofPitch) - bastionSlateUnderOffset;
    iciclePoints.push([22.55, eaveUnderY, iz, drop, true]);
  }
  const icicleMesh = new THREE.InstancedMesh(icicleGeo, icicleMat, iciclePoints.length);
  for (let i = 0; i < iciclePoints.length; i++) {
    const [ix, iy, iz, lenFactor, pinTop] = iciclePoints[i];
    const sx = 0.66 + propRng() * 0.38;
    const sy = (lenFactor || 0.9) * (0.82 + propRng() * 0.34);
    // pinTop=true 时 iy 为屋檐瓦底高程，按倒挂冰凌半高 0.22*sy 将冰凌顶面精准嵌入瓦底 2.5cm 零悬空
    const centerY = pinTop ? (iy + 0.025 - 0.22 * sy) : iy;
    dummy.position.set(ix, centerY, iz);
    dummy.rotation.set(Math.PI, 0, 0);
    dummy.scale.set(sx, sy, sx);
    dummy.updateMatrix();
    icicleMesh.setMatrixAt(i, dummy.matrix);
  }
  icicleMesh.instanceMatrix.needsUpdate = true;
  root.add(icicleMesh);

  // 2.3b InstancedMesh：远缘雪原平躺枯枝（严格排除茶桌/木凳/路标/篝火坑/牌坊/茶棚 >= 2.2m 净空圈，绝不斜插穿桌！）
  const twigGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.032, 0.64, 6));
  const twigMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.92 }));
  const twigPlacements = [];
  for (let i = 0; i < 42; i++) {
    const isFront = i % 3 === 0;
    const tx = -26 + propRng() * 52;
    const tz = isFront ? (4.35 + propRng() * 2.1) : (-4.6 - propRng() * 4.8);
    const rx = Math.PI * 0.5 + (propRng() - 0.5) * 0.06;
    const ry = propRng() * Math.PI;
    const rz = (propRng() - 0.5) * 0.06;
    const sy = 0.62 + propRng() * 0.72;
    if (isExcludedRoadsideProp(tx, tz)) continue;
    if (tz < -3.0 && Math.abs(tx - valleyCenterX(tz)) < 2.8) continue;
    twigPlacements.push({ tx, tz, rx, ry, rz, sy });
  }
  const twigInst = new THREE.InstancedMesh(twigGeo, twigMat, Math.max(1, twigPlacements.length));
  for (let i = 0; i < twigPlacements.length; i++) {
    const tp = twigPlacements[i];
    const twigGroundY = Math.max(0, sampleSnowGroundY(tp.tx, tp.tz));
    dummy.position.set(tp.tx, twigGroundY + 0.024, tp.tz);
    dummy.rotation.set(tp.rx, tp.ry, tp.rz);
    dummy.scale.set(1, tp.sy, 1);
    dummy.updateMatrix();
    twigInst.setMatrixAt(i, dummy.matrix);
  }
  twigInst.count = twigPlacements.length;
  twigInst.instanceMatrix.needsUpdate = true;
  root.add(twigInst);

  // 2.5 旅人半覆雪木手推车与行囊（东侧驿站空场 x: 15.10, z: -3.85）
  const cartGroup = new THREE.Group();
  cartGroup.position.set(15.10, 0, -3.85);
  cartGroup.rotation.y = -0.35;
  root.add(cartGroup);

  // 车轮与贯通铁车轴
  const cartAxle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 1.30, 8)), ironMat);
  cartAxle.rotation.x = Math.PI * 0.5;
  cartAxle.position.set(-0.22, 0.48, 0);
  cartGroup.add(cartAxle);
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
  // 前端着地驻车木支脚（稳妥承托倾斜车厢前端）
  [-0.36, 0.36].forEach((sz) => {
    const restLeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.52, 0.075)), timberPostMat);
    restLeg.position.set(0.76, 0.25, sz);
    restLeg.rotation.z = 0.08;
    restLeg.castShadow = true;
    cartGroup.add(restLeg);
  });

  // 倾斜车厢与全部车载货物统一归入 cartBodyGroup（同步倾角 -0.10，严防货物穿模悬空）
  const cartBodyGroup = new THREE.Group();
  cartBodyGroup.position.set(0, 0.62, 0);
  cartBodyGroup.rotation.z = -0.10;
  cartGroup.add(cartBodyGroup);

  const cartBed = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.14, 1.06)), warmWoodMat);
  cartBed.position.y = 0;
  cartBed.castShadow = true;
  cartBed.receiveShadow = true;
  cartBodyGroup.add(cartBed);

  // 左右纵侧板 + 前后端板 + 压顶木沿
  [-0.50, 0.50].forEach((sz) => {
    const sideBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.42, 0.065)), darkWoodMat);
    sideBoard.position.set(0, 0.27, sz);
    sideBoard.castShadow = true;
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.82, 0.052, 0.095)), timberPostMat);
    topRail.position.set(0, 0.49, sz);
    cartBodyGroup.add(sideBoard, topRail);
  });
  [-0.86, 0.86].forEach((ex) => {
    const endBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.065, 0.42, 0.96)), darkWoodMat);
    endBoard.position.set(ex, 0.27, 0);
    endBoard.castShadow = true;
    const endRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.052, 1.08)), timberPostMat);
    endRail.position.set(ex, 0.49, 0);
    cartBodyGroup.add(endBoard, endRail);
  });
  // 外贴加固竖木条肋板与四角锻铁包角
  [-0.58, 0, 0.58].forEach((rx) => {
    [-0.545, 0.545].forEach((rz) => {
      const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.46, 0.032)), timberPostMat);
      slat.position.set(rx, 0.26, rz);
      cartBodyGroup.add(slat);
    });
  });
  [[-0.87, -0.51], [-0.87, 0.51], [0.87, -0.51], [0.87, 0.51]].forEach(([cx, cz]) => {
    const cornerPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.50, 0.09)), timberPostMat);
    cornerPost.position.set(cx, 0.27, cz);
    const ironCornerTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.115, 0.11, 0.115)), ironMat);
    ironCornerTop.position.set(cx, 0.46, cz);
    const ironCornerBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.115, 0.12, 0.115)), ironMat);
    ironCornerBot.position.set(cx, 0.04, cz);
    cartBodyGroup.add(cornerPost, ironCornerTop, ironCornerBot);
  });
  // 两根前伸推车木辕杆（与车厢同步倾斜）
  [-0.36, 0.36].forEach((hz) => {
    const shaft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.07, 0.07)), timberPostMat);
    shaft.position.set(1.26, -0.02, hz);
    shaft.rotation.z = -0.10;
    const shaftCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.085, 0.085)), ironMat);
    shaftCap.position.set(1.80, -0.075, hz);
    cartBodyGroup.add(shaft, shaftCap);
  });

  // 车厢内随倾角稳坐的包铁行旅木箱 + 捆口粗麻行囊 + 覆雪
  const trunkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x5c3622, roughness: 0.72 }));
  const trunk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.44, 0.54)), trunkMat);
  trunk.position.set(-0.28, 0.29, 0.02);
  trunk.castShadow = true;
  [-0.24, 0.24].forEach((bx) => {
    const trunkStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.46, 0.565)), ironMat);
    trunkStrap.position.set(-0.28 + bx, 0.29, 0.02);
    cartBodyGroup.add(trunkStrap);
  });
  const trunkLock = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.10, 0.03)), brassMat);
  trunkLock.position.set(-0.28, 0.36, 0.30);

  const sackMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc2b296, roughness: 0.95 }));
  const sack = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.30, 12, 10)), sackMat);
  sack.scale.set(1.18, 0.84, 0.94);
  sack.position.set(0.36, 0.31, -0.04);
  sack.castShadow = true;
  const sackNeck = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.06, 0.14, 8)), sackMat);
  sackNeck.position.set(0.38, 0.56, -0.04);
  const sackTie = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.016, 6, 12)), ropeMat);
  sackTie.rotation.x = Math.PI * 0.5;
  sackTie.position.set(0.38, 0.52, -0.04);

  const cartSnow = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.78, 0.08, 0.56)), snowCapMat);
  cartSnow.position.set(-0.28, 0.55, 0.02);
  const railSnowF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.56, 0.045, 0.085)), snowCapMat);
  railSnowF.position.set(0, 0.535, 0.50);
  cartBodyGroup.add(trunk, trunkLock, sack, sackNeck, sackTie, cartSnow, railSnowF);

  // 2.6 驿站东侧柴火垛与箍铁橡木桶（东移至 x: 12.35, z: -5.45，精准贴合雪面高程，劈柴墩严守茶棚东墙与檐口之外！）
  const woodpileGroup = new THREE.Group();
  woodpileGroup.position.set(12.35, Math.max(0, sampleSnowGroundY(12.35, -5.45)), -5.45);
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

  // 2.7 驿站茶桌（倒角拼接厚木板 + 端头封边 + 榫卯方锥腿 + 双层横枨）、雪瓷茶壶杯组、烤麦饼篮与腊封油纸包
  const teaTable = new THREE.Group();
  teaTable.position.set(-1.35, 0.36, 0.52);
  teahouse.add(teaTable);
  const plankGeoIn = createChamferSlabGeo(1.74, 0.088, 0.225, 0.014);
  for (let p = 0; p < 4; p++) {
    const plank = new THREE.Mesh(plankGeoIn, p % 2 === 0 ? warmWoodMat : darkWoodMat);
    plank.position.set(0, 0.765, -0.352 + p * 0.235);
    plank.castShadow = true;
    plank.receiveShadow = true;
    teaTable.add(plank);
  }
  [-0.91, 0.91].forEach((ex) => {
    const cleat = new THREE.Mesh(createChamferSlabGeo(0.085, 0.094, 0.96, 0.015), timberPostMat);
    cleat.position.set(ex, 0.765, 0);
    cleat.castShadow = true;
    teaTable.add(cleat);
  });
  const tblApronIn = new THREE.Mesh(createChamferSlabGeo(1.56, 0.11, 0.72, 0.014), darkWoodMat);
  tblApronIn.position.y = 0.68;
  teaTable.add(tblApronIn);
  const taperedLegGeoIn = tracker.geo(new THREE.CylinderGeometry(0.068, 0.048, 0.73, 4));
  taperedLegGeoIn.rotateY(Math.PI * 0.25);
  [[-0.78, -0.36], [0.78, -0.36], [-0.78, 0.36], [0.78, 0.36]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(taperedLegGeoIn, timberPostMat);
    leg.position.set(lx, 0.365, lz);
    leg.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.065, 0.11)), ironMat);
    collar.position.set(lx, 0.66, lz);
    teaTable.add(leg, collar);
  });
  [-0.78, 0.78].forEach((sx) => {
    const endRail = new THREE.Mesh(createChamferSlabGeo(0.065, 0.065, 0.72, 0.01), timberPostMat);
    endRail.position.set(sx, 0.22, 0);
    teaTable.add(endRail);
  });
  const centerStretcherIn = new THREE.Mesh(createChamferSlabGeo(1.58, 0.068, 0.078, 0.01), timberPostMat);
  centerStretcherIn.position.set(0, 0.22, 0);
  teaTable.add(centerStretcherIn);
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

  // 2.8 路旁洁白松软完整大雪堆（x: -14.2, z: -2.85，自然风蚀柔化雪垄 + 冷蓝底影，供写下「眷寒渔」三字墨名）
  const snowDriftGroup = new THREE.Group();
  snowDriftGroup.position.set(-14.2, 0, -2.85);
  root.add(snowDriftGroup);

  function buildSoftDriftMesh(rad, sx, sy, sz, seedVal) {
    const geo = tracker.geo(new THREE.SphereGeometry(rad, 24, 16));
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cTop = new THREE.Color(0xf2f8ff);
    const cBot = new THREE.Color(0xbcd3ed);
    const cTmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const und = Math.sin(vx * 2.2 + vz * 1.9 + seedVal) * 0.045 + Math.cos(vx * 3.7 - vz * 2.6) * 0.028;
      const ny = vy < 0 ? vy * sy * 0.24 : vy * sy + und * Math.max(0, vy / rad);
      pos.setXYZ(i, vx * sx, ny, vz * sz);
      const t = Math.max(0, Math.min(1, (ny + 0.1) / (rad * sy + 0.1)));
      cTmp.copy(cBot).lerp(cTop, t);
      cols[i * 3] = cTmp.r;
      cols[i * 3 + 1] = cTmp.g;
      cols[i * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, snowSculptMat);
    m.receiveShadow = true;
    return m;
  }

  const driftMain = buildSoftDriftMesh(1.95, 1.38, 0.42, 0.96, 1.1);
  driftMain.position.set(0, 0.20, 0);
  const driftSubL = buildSoftDriftMesh(1.15, 1.24, 0.34, 0.92, 2.7);
  driftSubL.position.set(-1.55, 0.10, 0.25);
  const driftSubR = buildSoftDriftMesh(1.05, 1.18, 0.32, 0.88, 4.3);
  driftSubR.position.set(1.58, 0.08, 0.18);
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
  // PASS 3 · 高质量化（精简多光源预算 <= 7 盏、沿路风灯、石灯笼、体积光柱与炊烟粒子）
  // =========================================================================
  const hearthLight = new THREE.PointLight(0xff7b29, 3.0, 15, 1.5);
  hearthLight.position.set(teahouseX + 1.85, 1.45, teahouseZ + 0.35);
  const teaWarmLight = new THREE.PointLight(0xffcf7d, 1.8, 13, 1.6);
  teaWarmLight.position.set(teahouseX - 0.9, 2.9, teahouseZ + 1.45);
  const bastionWatchLight = new THREE.PointLight(0xffb95e, 1.75, 14, 1.6);
  bastionWatchLight.position.set(23.2, 7.6, -3.5);
  root.add(hearthLight, teaWarmLight, bastionWatchLight);

  // 沿路铁艺风灯（严避茶棚覆雪屋顶与中央牌坊/路牌视廊；21.8 哨门邻灯关闭 PointLight 以控全场景 <= 7 盏）
  const ironLamps = [];
  const lampEmissiveMats = [];
  function collectAndClampLampEmissive(grp) {
    if (!grp) return;
    grp.traverse((ch) => {
      if (!ch || !ch.isMesh || !ch.material) return;
      const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
      for (let i = 0; i < mats.length; i++) {
        const m = mats[i];
        if (m && typeof m.emissiveIntensity === 'number' && m.emissiveIntensity > 0) {
          m.emissiveIntensity = Math.min(1.25, m.emissiveIntensity);
          lampEmissiveMats.push(m);
        }
      }
    });
  }
  const roadGlowTex = typeof worldTex?.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const roadLampPoolGeo = roadGlowTex ? tracker.geo(new THREE.CircleGeometry(1.42, 22)) : null;
  if (roadLampPoolGeo) roadLampPoolGeo.rotateX(-Math.PI * 0.5);
  function addRoadLampGroundPool(px, pz, colHex, op = 0.22) {
    if (!roadGlowTex || !roadLampPoolGeo) return;
    const pMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: roadGlowTex,
      color: colHex,
      transparent: true,
      opacity: op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const pMesh = new THREE.Mesh(roadLampPoolGeo, pMat);
    pMesh.position.set(px, 0.016, pz);
    pMesh.renderOrder = 2;
    root.add(pMesh);
  }
  [
    { x: 13.55, z: -2.75, h: 3.9, doubleHead: false, color: 0xffcf7d, withLight: true },
    { x: -11.25, z: -2.95, h: 3.85, doubleHead: false, color: 0xffd28a, withLight: true },
    { x: 21.8, z: -2.85, h: 4.2, doubleHead: false, color: 0x93c5fd, withLight: false },
  ].forEach((cfg) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: cfg.h,
      doubleHead: cfg.doubleHead,
      color: cfg.color,
      withLight: cfg.withLight,
    });
    lamp.group.position.set(cfg.x, 0, cfg.z);
    collectAndClampLampEmissive(lamp.group);
    root.add(lamp.group);
    ironLamps.push(lamp);
    addRoadLampGroundPool(cfg.x, cfg.z, cfg.color, 0.22);
  });

  const stoneLanterns = [];
  // 全量避让拴马桩草料槽、茶棚檐灯、矮石墙、雪堆与 props.js 锻铁驿灯（零重叠零穿模）
  [
    { x: -21.8, z: -2.9, h: 1.7, color: 0xffcf7d, withLight: true },
    { x: -17.65, z: -2.85, h: 1.6, color: 0xffd27d, withLight: false },
    { x: 14.35, z: 3.08, h: 1.54, color: 0xffcf7d, withLight: false },
    { x: 19.4, z: -2.85, h: 1.68, color: 0xffcf7d, withLight: false },
    { x: -16.5, z: 3.08, h: 1.52, color: 0xffd27d, withLight: false },
  ].forEach((cfg) => {
    const sl = H.createStoneLantern(tracker, {
      height: cfg.h,
      color: cfg.color,
      withLight: cfg.withLight,
    });
    sl.group.position.set(cfg.x, 0, cfg.z);
    collectAndClampLampEmissive(sl.group);
    root.add(sl.group);
    stoneLanterns.push(sl);
    addRoadLampGroundPool(cfg.x, cfg.z, cfg.color, 0.20);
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
  const chimneyOrigin = new THREE.Vector3(teahouseX + 1.85 + 0.28, 6.72, teahouseZ - 0.55 - 0.34);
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

  const steamOrigin = new THREE.Vector3(teahouseX - 1.35 - 0.35, 1.4, teahouseZ + 0.52);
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
    map: worldTex?.glowDisc?.() || null,
    color: 0xffc069,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const teaAromaHalo = new THREE.Sprite(teaAromaHaloMat);
  teaAromaHalo.position.set(teahouseX, 2.2, teahouseZ + 0.7);
  teaAromaHalo.scale.set(6.2, 4.2, 1);
  root.add(teaAromaHalo);

  function burstHearthSparks() {
    hearthBoost = 1.0;
    const ox = teahouseX + 1.85;
    const oy = 1.05;
    const oz = teahouseZ - 0.15;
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
      map: worldTex?.glowDisc?.() || null,
      color: nd.col,
      transparent: true,
      opacity: 0.62,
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
        vec3 col = mix(uColorA, uColorB, vUv.x) * (0.85 + pulse * 0.50);
        float alpha = (0.42 + pulse * 0.52) * uOpacity;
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
    wMesh.position.set(12.15 + 0.32, 1.85, -3.2 + 0.24);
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
      map: worldTex?.leafSprite?.('crystal') || null,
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

  // =========================================================================
  // P1-2 主角希尔维亚双靴接地 Contact AO（默认站位 (0.0, 0.7) 双椭圆深色柔和接触影，随脚步实时跟脚）
  // =========================================================================
  const bootShadowTex = makeCanvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w * 0.5, h * 0.5, 3, w * 0.5, h * 0.5, w * 0.48);
    g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.42, 'rgba(255,255,255,0.86)');
    g.addColorStop(0.72, 'rgba(255,255,255,0.38)');
    g.addColorStop(0.92, 'rgba(255,255,255,0.06)');
    g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }, { repeat: false, srgb: false }).tex;

  const sylviaBootContactGroup = new THREE.Group();
  sylviaBootContactGroup.name = 'road_sylvia_boot_contact_ao';
  sylviaBootContactGroup.userData.isPlayerBootContactAO = true;
  function makeBootShadowOval(w, d, opacity, order, yOff = 0) {
    const geo = tracker.geo(new THREE.PlaneGeometry(w, d));
    geo.rotateX(-Math.PI * 0.5);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x091224,
      alphaMap: bootShadowTex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }));
    const m = new THREE.Mesh(geo, mat);
    m.position.y = yOff;
    m.renderOrder = order;
    return m;
  }
  const bootPenumbra = makeBootShadowOval(0.92, 0.46, 0.34, 5, 0.0);
  bootPenumbra.position.set(0.0, 0.0, -0.02);
  const bootLeftOval = makeBootShadowOval(0.36, 0.22, 0.62, 6, 0.001);
  bootLeftOval.position.set(-0.16, 0.001, -0.02);
  bootLeftOval.name = 'sylvia_left_boot_ao';
  const bootRightOval = makeBootShadowOval(0.36, 0.22, 0.62, 6, 0.001);
  bootRightOval.position.set(0.16, 0.001, 0.01);
  bootRightOval.name = 'sylvia_right_boot_ao';
  sylviaBootContactGroup.add(bootPenumbra, bootLeftOval, bootRightOval);
  sylviaBootContactGroup.position.set(0.0, 0.012, 0.70);
  root.add(sylviaBootContactGroup);

  // P0-2 彻底隐藏全部地面传送门与交互发光法阵圈（默认站位与静态视态 100% 隐藏 visible=false / uOpacity=0，100% 保留传送门与 [E] 交互）
  function hideFloorMarkerByDefault(mk, x, z) {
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
    return { mk, ringMat, x, z };
  }

  const hiddenMarkerEntries = [];
  const interactables = interactSpecs.map((spec) => {
    const mk = H.createFloorMarker(tracker, { color: spec.markerColor, radius: 0.72, isPortal: false });
    mk.group.position.set(spec.x, 0, spec.z);
    root.add(mk.group);
    interMarkers.push(mk);
    hiddenMarkerEntries.push(hideFloorMarkerByDefault(mk, spec.x, spec.z));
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
  // 6 个出口传送门精准映射（100% 同步 world-map-registry.js connections；西端 4 门两两间距均 >= 2.93m）
  // =========================================================================
  const portalOverrides = {
    town: { x: -22.8, z: 2.35, spawnX: -21.2, spawnZ: 2.1, color: 0xf59e0b },
    market: { x: -20.0, z: 0.85, spawnX: -18.0, spawnZ: 0.7, color: 0xfbbf24 },
    graveyard_manor: { x: -19.6, z: -2.05, spawnX: -17.8, spawnZ: -1.1, color: 0x94a3b8 },
    manor_escape_night: { x: -23.1, z: -2.05, spawnX: -21.4, spawnZ: -0.9, color: 0x7dd3fc },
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
  portalMarkers.forEach((pm) => {
    hiddenMarkerEntries.push(hideFloorMarkerByDefault(pm, pm.group.position.x, pm.group.position.z));
  });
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

    // 3. 沿路铁艺灯、石灯笼、牌坊灯笼、茶棚风灯、边防哨塔灯与暖窗联动（全部自发光严控 <= 1.35 防过曝烧白）
    for (const l of ironLamps) l.update(elapsed, env);
    for (const sl of stoneLanterns) sl.update(elapsed, env);
    for (let i = 0; i < lampEmissiveMats.length; i++) {
      if (lampEmissiveMats[i].emissiveIntensity > 1.30) {
        lampEmissiveMats[i].emissiveIntensity = 1.30;
      }
    }

    const nightWarm = 0.45 + dusk * 0.65 + night * 0.95 + fogD * 0.35;
    warmWinMat.emissiveIntensity = Math.min(1.25, 0.55 + nightWarm * 0.38 + hearthBoost * 0.28);
    slitGlowMat.emissiveIntensity = Math.min(1.25, 0.68 + nightWarm * 0.32 + Math.sin(elapsed * 5.2) * 0.08);
    watchLanternMat.emissiveIntensity = Math.min(1.30, 0.80 + nightWarm * 0.28 + Math.sin(elapsed * 6.8) * 0.08);
    bastionWatchLight.intensity = Math.min(2.8, 1.15 + nightWarm * 0.85 + Math.sin(elapsed * 6.8) * 0.14);

    for (const am of archLanternMats) {
      am.emissiveIntensity = Math.min(1.30, 0.72 + nightWarm * 0.32 + Math.sin(elapsed * 4.2) * 0.08);
    }
    for (const el of eaveLanterns) {
      const sway = Math.sin(elapsed * (2.2 + wind * 3.1) + el.phase) * (0.04 + wind * 0.14);
      el.group.rotation.z = sway;
      const fl = 0.93 + 0.07 * Math.sin(elapsed * 7.8 + el.phase);
      el.glassMat.emissiveIntensity = Math.min(1.30, (0.78 + nightWarm * 0.30 + hearthBoost * 0.18) * fl);
      el.haloMat.opacity = Math.min(0.52, (0.24 + nightWarm * 0.16) * fl);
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
    emberMat.emissiveIntensity = Math.min(1.35, 0.92 + Math.sin(elapsed * 6.5) * 0.12 + hearthBoost * 0.30);
    hearthLight.intensity = Math.min(
      4.45,
      (2.15 + nightWarm * 0.85 + Math.sin(elapsed * 13.5) * 0.22) * (1.0 + hearthBoost * 0.35)
    );
    teaWarmLight.intensity = Math.min(3.0, 1.25 + nightWarm * 0.72 + hearthBoost * 0.75);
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
      ? Math.min(1.30, 0.78 + Math.sin(elapsed * 3.4) * 0.12 + astrolabePulse * 0.40)
      : Math.min(0.45, 0.14 + night * 0.22);
    msGemMat.emissiveIntensity = astrolabeActive
      ? Math.min(1.35, 0.92 + Math.sin(elapsed * 4.5) * 0.12 + astrolabePulse * 0.30)
      : Math.min(0.90, 0.48 + night * 0.32);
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
      astroLight.intensity = Math.min(3.2, (1.8 + astrolabePulse * 1.4) * ease);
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

    // 9. 主角双靴接地接触阴影实时跟脚 + 全部地面传送门/交互法阵圈在默认站位 100% 保持隐藏
    const playerX = typeof env?.playerX === 'number' ? env.playerX : 0.0;
    const playerZ = typeof env?.playerZ === 'number' ? env.playerZ : 0.70;
    sylviaBootContactGroup.position.set(playerX, 0.012, playerZ);

    const hasLivePlayer = typeof env?.playerX === 'number' && typeof env?.playerZ === 'number';
    for (let i = 0; i < hiddenMarkerEntries.length; i++) {
      const entry = hiddenMarkerEntries[i];
      const dist = hasLivePlayer ? Math.hypot(playerX - entry.x, playerZ - entry.z) : 999;
      if (!hasLivePlayer || dist >= 1.15) {
        if (entry.mk.group.visible) entry.mk.group.visible = false;
        if (entry.mk.ring && entry.mk.ring.visible) entry.mk.ring.visible = false;
        if (entry.mk.gem && entry.mk.gem.visible) entry.mk.gem.visible = false;
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = 0;
      } else {
        const prox = Math.max(0, Math.min(1, (1.15 - dist) / 0.75));
        const smooth = prox * prox * (3 - 2 * prox);
        entry.mk.group.visible = true;
        if (entry.mk.ring) entry.mk.ring.visible = true;
        entry.mk.update(elapsed);
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = Math.min(0.18, smooth * 0.18);
      }
    }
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
      backdrop.material.emissiveIntensity = Math.min(1.28, emit + lightning * 0.42);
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

  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f6fe,
    roughness: 0.82,
    metalness: 0.02,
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
    emissiveIntensity: 0.95,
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
   * 【R3】中景主建筑细部补强（严禁与 road.js 茶棚前柱斜撑 / 澄岚牌坊 / 北境哨门石拱 / 西界柱重影穿模）
   * ========================================================================== */

  // 仅保留茶棚后墙暖窗外围凹嵌石木拱窗套（同步茶棚 x=6.90, z=-4.90 后窗中心 5.60, 2.15, -6.82，零穿模）
  const facadeArches = [
    {
      x: 5.60, y: 1.52, z: -6.85, ry: 0,
      opts: { width: 1.68, height: 1.30, frameWidth: 0.12, depth: 0.14, springRatio: 0.68, tracery: false, pillarBases: false, color: 0xcbd7e6, accentColor: 0xdcb45c },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const arch = H.createExtrudedGothicArch(tracker, fa.opts);
    arch.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) arch.rotation.y = fa.ry;
    group.add(arch);
  }

  // 驿站后墙暖窗窗台石条 + 屋脊两端黄铜脊刹（精准落在茶棚新屋脊端头 x=2.68/11.12, y=5.08, z=-4.90）
  const windowSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.08, 0.24)), frostPorcelainStoneMat);
  windowSill.position.set(5.60, 1.52, -6.80);
  group.add(windowSill);

  const finialGeo = tracker.geo(new THREE.OctahedronGeometry(0.14, 0));
  [2.68, 11.12].forEach((fx) => {
    const fin = new THREE.Mesh(finialGeo, brassMat);
    fin.scale.set(0.75, 1.55, 0.75);
    fin.position.set(fx, 5.08, -4.90);
    group.add(fin);
  });

  // 2. 驿站霁馆鹤梅方旗 + 避风粗呢暖帘 + 澄岚牌坊与哨门迎风澄岚织锦长旗（H.createHeraldicBannerMesh，零拉伸）
  const bannerSpecs = [
    // 雪松驿站左右前柱外侧霁馆鹤梅纹章方旗（同步茶棚 x=6.90, z=-4.90，严避正中木招牌）
    { x: 3.44, y: 3.38, z: -2.72, ry: 0.08,  style: 'heraldic', key: 'crest_jikan_teahouse', w: 0.86, h: 0.88, fringe: true },
    { x: 10.36, y: 3.38, z: -2.72, ry: -0.08, style: 'heraldic', key: 'crest_jikan_teahouse', w: 0.86, h: 0.88, fringe: true },
    // 驿站棚内右侧避风粗呢暖帘（褐红粗呢+淡金系带，增添旅途暖意）
    { x: 9.88, y: 3.36, z: -3.65, ry: -Math.PI * 0.42, style: 'curtain', w: 1.32, h: 2.82, p: '#6b3226', a: '#ddb66d', emblem: 'none', swallowtail: false, fringe: true },
    // 澄岚谷道牌坊双侧澄岚水镇织锦长旗（同步牌坊收拢双柱 -3.35/+0.35，零拉伸）
    { x: -3.76, y: 3.88, z: -4.68, ry: 0.12,  style: 'heraldic', key: 'banner_chenglan_town', w: 0.84, h: 1.68, fringe: false },
    { x: 0.76,  y: 3.88, z: -4.68, ry: -0.12, style: 'heraldic', key: 'banner_chenglan_town', w: 0.84, h: 1.68, fringe: false },
    // 北境哨门迎风双风暴苍蓝银翼卫戍长旗（P0-2 对齐 northGate z=+0.1 南北石墩外侧 z=-2.68/+2.88，严避拱洞通路！）
    { x: 23.86, y: 4.18, z: -2.68, ry: -Math.PI * 0.5, style: 'heraldic', key: 'banner_wind_altar', w: 0.90, h: 1.80, fringe: false },
    { x: 23.86, y: 4.18, z: 2.88,  ry: -Math.PI * 0.5, style: 'heraldic', key: 'banner_wind_altar', w: 0.90, h: 1.80, fringe: false },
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
   * 【R4】极寒冻土哑光霜雪压痕斑块（严禁油腻湿黑水洼与肥皂泡涟漪！）+ 全场景接触阴影贴花
   * ========================================================================== */

  // 1. 4 处柔和羽化冻霜薄雪车辙压痕斑块（哑光 roughness >= 0.78，零 RingGeometry 雨滴白圈、零黑边湿反光）
  function createFrostPatchTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const cx = c.getContext('2d');
    if (!cx) return null;
    cx.clearRect(0, 0, 256, 128);
    const g = cx.createRadialGradient(128, 64, 10, 128, 64, 118);
    g.addColorStop(0.0, 'rgba(226, 239, 252, 0.52)');
    g.addColorStop(0.45, 'rgba(206, 224, 244, 0.32)');
    g.addColorStop(0.78, 'rgba(186, 208, 234, 0.10)');
    g.addColorStop(1.0, 'rgba(186, 208, 234, 0.0)');
    cx.save();
    cx.translate(128, 64);
    cx.scale(1.0, 0.52);
    cx.fillStyle = g;
    cx.beginPath();
    cx.arc(0, 0, 118, 0, Math.PI * 2);
    cx.fill();
    cx.restore();
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const frostPatchTex = createFrostPatchTex();
  const frostPatchMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: frostPatchTex,
    color: 0xdceafb,
    transparent: true,
    opacity: 0.42,
    roughness: 0.84,
    metalness: 0.02,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  const frostPatchConfigs = [
    { x: -11.35, z: 1.42, rx: 1.85, rz: 0.68 },
    { x: -3.85,  z: 1.46, rx: 1.95, rz: 0.70 },
    { x: 4.55,   z: -0.96, rx: 1.95, rz: 0.68 },
    { x: 15.85,  z: 1.42, rx: 1.90, rz: 0.70 },
  ];
  for (let i = 0; i < frostPatchConfigs.length; i++) {
    const fc = frostPatchConfigs[i];
    const patchGeo = tracker.geo(new THREE.PlaneGeometry(fc.rx * 2.0, fc.rz * 2.0));
    patchGeo.rotateX(-Math.PI * 0.5);
    const patchMesh = new THREE.Mesh(patchGeo, frostPatchMat);
    patchMesh.position.set(fc.x, 0.015, fc.z);
    patchMesh.renderOrder = 2;
    group.add(patchMesh);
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

  // 驿站茶棚室内炭炉/茶桌/双长凳接触影（同步茶棚 x=6.90, z=-4.90）
  addShadow(8.75, plinthTopY, -5.45, 1.95, 1.75, 0.44, 'rect'); // 炭炉
  addShadow(5.55, plinthTopY, -4.38, 2.25, 1.32, 0.38, 'rect'); // 茶桌
  addShadow(5.45, plinthTopY, -5.68, 1.95, 0.86, 0.36, 'rect'); // 内凳
  addShadow(5.50, plinthTopY, -3.28, 1.90, 0.84, 0.36, 'rect'); // 前凳

  // 拴马桩 + 东移柴火垛 + 储水桶 + 劈柴墩（同步雪坡高程 y=0.152，杜绝沉入雪面下不可见）
  const snowShoulderY = 0.152;
  addShadow(12.15, roadY, -3.15, 2.95, 1.55, 0.42, 'rect');
  addShadow(12.35, snowShoulderY, -5.45, 2.15, 1.45, 0.40, 'rect');
  addShadow(13.40, snowShoulderY, -5.20, 0.96, 0.96, 0.38, 'oval');
  addShadow(11.40, snowShoulderY, -5.03, 0.78, 0.78, 0.36, 'oval');

  // 东移旅人木手推车 + 「眷寒渔」大雪堆基部
  addShadow(15.10, roadY, -3.85, 2.45, 1.65, 0.42, 'oval');
  addShadow(-14.2, 0.011, -2.85, 5.4, 3.6, 0.24, 'oval');

  // 澄岚谷道牌坊双柱（收拢至 -3.35/+0.35）+ 北境哨门南北双石墩 + 西端界碑与石柱
  addShadow(-3.35, roadY, -4.8, 1.30, 1.30, 0.44, 'rect');
  addShadow(0.35, roadY, -4.8, 1.30, 1.30, 0.44, 'rect');
  addShadow(24.8, roadY, -2.68, 2.10, 1.65, 0.40, 'rect');
  addShadow(24.8, roadY, 2.88, 2.10, 1.65, 0.40, 'rect');
  addShadow(-24.2, roadY, 2.2, 1.15, 1.15, 0.38, 'oval');
  addShadow(-24.4, roadY, -0.95, 1.08, 1.08, 0.40, 'rect');
  addShadow(-24.4, roadY, 0.85, 1.08, 1.08, 0.40, 'rect');
  addShadow(-20.2, roadY, -3.5, 1.05, 0.85, 0.38, 'rect');
  addShadow(-24.1, roadY, -2.85, 0.86, 0.86, 0.34, 'oval');

  // 迁移后 3 盏铁艺风灯 + 5 座古旧石灯笼底座（与 road.js 校准后坐标 1:1 对齐，彻底清除穿模）
  [[13.55, -2.75], [-11.25, -2.95], [21.8, -2.85]].forEach(([lx, lz]) => {
    addShadow(lx, roadY, lz, 1.12, 1.12, 0.38, 'oval');
  });
  [[-21.8, -2.9], [-17.65, -2.85], [14.35, 3.08], [19.4, -2.85], [-16.5, 3.08]].forEach(([lx, lz]) => {
    addShadow(lx, roadY, lz, 1.05, 1.05, 0.38, 'oval');
  });

  // 前景外翼左右里程碑框景墩
  addShadow(-9.00, roadY, fgEdgeZ + 1.03, 1.72, 1.72, 0.42, 'oval');
  addShadow(9.50, roadY, fgEdgeZ + 1.03, 1.72, 1.72, 0.42, 'oval');

  /* ==========================================================================
   * 【R7】林隙斜射冷暖交错体积风雪光尘（H.createSunbeamDustMotes）
   *       + 轻量化 GPU 白桦金叶 / 红枫飘叶与冰晶微光层（0 每帧 GC、0 PointLight）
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

  // 轻量化 GPU 飘叶与寒霜冰晶微光（72 粒：白桦浅金叶、秋红枫叶、霜青微光各三分之一）
  const leafCount = 72;
  const leafPos = new Float32Array(leafCount * 3);
  const leafCol = new Float32Array(leafCount * 3);
  const leafSeed = new Float32Array(leafCount * 3);
  const leafPalette = [
    [0.92, 0.76, 0.34], // 白桦浅金叶
    [0.84, 0.34, 0.22], // 秋枫丹红叶
    [0.95, 0.56, 0.24], // 琥珀暖橙叶
    [0.72, 0.90, 0.98], // 霜青冰晶微光
  ];
  let lSeed = 40917;
  const lRand = () => {
    lSeed = (lSeed * 1664525 + 1013904223) >>> 0;
    return lSeed / 4294967296;
  };
  for (let i = 0; i < leafCount; i++) {
    leafPos[i * 3] = -21.0 + lRand() * 43.0;
    leafPos[i * 3 + 1] = 0.55 + lRand() * 5.6;
    leafPos[i * 3 + 2] = -7.2 + lRand() * 9.8;
    const isGlint = i % 3 === 2;
    const pal = isGlint ? leafPalette[3] : leafPalette[i % 3];
    leafCol[i * 3] = pal[0];
    leafCol[i * 3 + 1] = pal[1];
    leafCol[i * 3 + 2] = pal[2];
    leafSeed[i * 3] = lRand() * 6.2831;          // 相位
    leafSeed[i * 3 + 1] = 0.24 + lRand() * 0.42; // 飘落速率
    leafSeed[i * 3 + 2] = isGlint ? 0.0 : 1.0;   // 0=微光星点, 1=叶形薄片
  }
  const driftLeafGeo = tracker.geo(new THREE.BufferGeometry());
  driftLeafGeo.setAttribute('position', new THREE.BufferAttribute(leafPos, 3));
  driftLeafGeo.setAttribute('aColor', new THREE.BufferAttribute(leafCol, 3));
  driftLeafGeo.setAttribute('aSeed', new THREE.BufferAttribute(leafSeed, 3));
  const driftLeafMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.36 },
      uOpacity: { value: 0.72 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uWind;
      varying vec3 vColor;
      varying float vKind;
      varying float vSpin;
      varying float vAlpha;
      void main() {
        float ph = aSeed.x;
        float spd = aSeed.y;
        vKind = aSeed.z;
        vec3 p = position;
        float spanH = 5.8;
        if (vKind > 0.5) {
          float fall = mod(uTime * (0.38 + spd * 0.45) + ph, spanH);
          p.y = 6.25 - fall;
          p.x += sin(uTime * (0.85 + spd) + ph) * (0.75 + uWind * 0.85) + mod(uTime * (0.45 + uWind * 0.65) + ph * 3.1, 14.0) - 7.0;
          p.z += cos(uTime * (0.72 + spd * 0.8) + ph * 1.3) * 0.45;
          vSpin = uTime * (1.8 + spd * 2.1) + ph;
          vAlpha = smoothstep(0.25, 0.95, p.y) * smoothstep(6.25, 5.15, p.y) * 0.82;
        } else {
          p.x += sin(uTime * 0.55 + ph) * 0.52;
          p.y += sin(uTime * 0.82 + ph * 1.7) * 0.34;
          p.z += cos(uTime * 0.48 + ph * 1.1) * 0.38;
          vSpin = 0.0;
          vAlpha = (0.45 + 0.55 * sin(uTime * 2.4 + ph * 2.0)) * 0.68;
        }
        vColor = aColor;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        float basePt = vKind > 0.5 ? 11.5 : 8.5;
        gl_PointSize = clamp(basePt * (14.0 / max(-mvPosition.z, 2.0)), 2.5, 16.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vKind;
      varying float vSpin;
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float alpha = 0.0;
        if (vKind > 0.5) {
          float cs = cos(vSpin);
          float sn = sin(vSpin);
          vec2 ruv = vec2(uv.x * cs - uv.y * sn, uv.x * sn + uv.y * cs);
          float leafMask = length(vec2(ruv.x * 1.45, ruv.y * 2.45 + abs(ruv.x) * 0.55));
          alpha = smoothstep(0.52, 0.24, leafMask);
        } else {
          float d = length(uv);
          alpha = exp(-d * d * 18.0);
        }
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(vColor, alpha * vAlpha * uOpacity);
      }
    `,
  }));
  const driftLeafPoints = new THREE.Points(driftLeafGeo, driftLeafMat);
  driftLeafPoints.name = 'road_drifting_leaves_and_frost';
  driftLeafPoints.frustumCulled = false;
  driftLeafPoints.renderOrder = 4;
  group.add(driftLeafPoints);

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

    // 1. 前景石墩小灯暖光呼吸（零 PointLight，严控 emissiveIntensity <= 1.35 防过曝）
    fgLanternGlowMat.emissiveIntensity = Math.min(
      1.30,
      0.72 + dusk * 0.25 + night * 0.35 + lightning * 0.20 + Math.sin(elapsed * 3.1) * 0.08
    );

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

    // 4. 冻霜薄雪车辙压痕斑块昼夜与雨天联动（晴天哑光霜雪，降雨时渐隐以让位于雨天动态水洼）
    const rainFade = rain >= 0.05 ? Math.max(0.28, 1.0 - rain * 0.72) : 1.0;
    frostPatchMat.opacity = Math.max(0.12, (0.40 - night * 0.14 - dusk * 0.06) * rainFade);

    // 5. 林隙斜射风雪体积微尘粒子与飘叶冰晶微光动态更新
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(dt, elapsed, safeEnv);
    }
    driftLeafMat.uniforms.uTime.value = elapsed;
    driftLeafMat.uniforms.uWind.value = wind;
    driftLeafMat.uniforms.uOpacity.value = Math.max(0.45, 0.76 - night * 0.14);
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

/** 绘制驿站北境驿路羊皮纸图 CanvasTexture（提瓦特/枫丹风纯矢量异世界花体铭文，零汉字/英文字母） */
function createNorthernRouteNoticeTex(THREE, tracker, H) {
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

  // 顶部北境驿路深皇家蓝纹章带（纯鎏金星环与装饰线脚，零文字）
  const hdr = ctx.createLinearGradient(0, 18, 512, 136);
  hdr.addColorStop(0, '#0d224d');
  hdr.addColorStop(0.5, '#1658eb');
  hdr.addColorStop(1, '#0f2759');
  ctx.fillStyle = hdr;
  ctx.fillRect(18, 18, 476, 114);

  // 外层深蓝+内层鎏金双框
  ctx.strokeStyle = '#142d5e';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 476, 644);
  ctx.strokeStyle = '#dfb85c';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(26, 26, 460, 628);

  // 顶栏中央纯几何北境八芒星徽与左右卷草饰线
  ctx.save();
  ctx.translate(256, 75);
  ctx.strokeStyle = '#f3d991';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI * 0.5;
    const r = i % 2 === 0 ? 24 : 9;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  [-1, 1].forEach((side) => {
    ctx.strokeStyle = '#dfb85c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(side * 46, 0);
    ctx.lineTo(side * 186, 0);
    ctx.moveTo(side * 60, -10);
    ctx.lineTo(side * 150, -10);
    ctx.moveTo(side * 60, 10);
    ctx.lineTo(side * 150, 10);
    ctx.stroke();
  });
  ctx.restore();

  // 地图区层叠雪峰轮廓线描 + 林地/河谷小图标
  ctx.strokeStyle = 'rgba(30, 58, 118, 0.30)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(46, 256);
  ctx.lineTo(96, 198);
  ctx.lineTo(138, 240);
  ctx.lineTo(192, 184);
  ctx.lineTo(240, 228);
  ctx.lineTo(298, 178);
  ctx.lineTo(348, 224);
  ctx.stroke();

  // 蜿蜒冰溪水脉
  ctx.strokeStyle = 'rgba(56, 152, 226, 0.42)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 340);
  ctx.bezierCurveTo(154, 304, 212, 378, 314, 336);
  ctx.bezierCurveTo(372, 314, 412, 362, 460, 338);
  ctx.stroke();

  // 右上角纯几何罗盘星标（无字母/汉字）
  ctx.save();
  ctx.translate(428, 196);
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
  ctx.fillStyle = '#b48a3e';
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.lineTo(5, 0);
  ctx.lineTo(0, 5);
  ctx.lineTo(-5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 加粗清晰北上双轨路线（外白光晕 + 粗深蓝实虚驿道）
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(86, 434);
  ctx.quadraticCurveTo(182, 388, 248, 332);
  ctx.quadraticCurveTo(318, 274, 412, 228);
  ctx.stroke();

  ctx.strokeStyle = '#1646a8';
  ctx.lineWidth = 5.5;
  ctx.setLineDash([14, 9]);
  ctx.beginPath();
  ctx.moveTo(86, 434);
  ctx.quadraticCurveTo(182, 388, 248, 332);
  ctx.quadraticCurveTo(318, 274, 412, 228);
  ctx.stroke();
  ctx.setLineDash([]);

  const stops = [
    { x: 86,  y: 434, col: '#c2410c', dx: 12, dy: 24, seed: 301 },
    { x: 248, y: 332, col: '#047857', dx: 0,  dy: 26, seed: 302 },
    { x: 338, y: 270, col: '#1658eb', dx: 8,  dy: 24, seed: 303 },
    { x: 412, y: 228, col: '#0284c7', dx: -14, dy: -22, seed: 304 },
  ];
  stops.forEach((st) => {
    ctx.fillStyle = st.col;
    ctx.beginPath();
    ctx.arc(st.x, st.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    if (H && typeof H.drawFantasyScript === 'function') {
      H.drawFantasyScript(ctx, st.x + st.dx, st.y + st.dy, 108, {
        size: 13,
        color: '#0f172a',
        accentColor: st.col,
        align: 'center',
        seed: st.seed,
        density: 0.78,
      });
    }
  });

  // 底部装饰分隔线 + 提瓦特/枫丹风花体路况手记块 + 红蜡封章印
  ctx.strokeStyle = '#1d4088';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(44, 484);
  ctx.lineTo(468, 484);
  ctx.stroke();

  if (H && typeof H.drawFantasyGlyphBlock === 'function') {
    H.drawFantasyGlyphBlock(ctx, 48, 502, 416, 138, {
      size: 15,
      lineHeight: 26,
      lines: 4,
      color: '#1b2638',
      titleColor: '#0d224d',
      accentColor: '#c89e4b',
      seed: 4419,
      withHeader: false,
      withDivider: false,
      withInitialCrest: true,
      withWaxSeal: true,
      sealColor: '#991b1b',
    });
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 柔和分层火焰精灵贴图（收尖水滴火舌形态，金橙内芯+暖红边缘，绝无生硬圆斑或灰白剪纸感） */
function createSoftFlameTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 160);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 160);

  // 外层柔和橘红火舌轮廓
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(64, 144);
  ctx.bezierCurveTo(106, 138, 108, 86, 84, 52);
  ctx.bezierCurveTo(74, 38, 68, 22, 64, 10);
  ctx.bezierCurveTo(58, 24, 52, 40, 42, 54);
  ctx.bezierCurveTo(20, 88, 22, 138, 64, 144);
  ctx.closePath();
  const outerG = ctx.createRadialGradient(64, 104, 8, 64, 92, 62);
  outerG.addColorStop(0.0, 'rgba(255, 212, 118, 0.92)');
  outerG.addColorStop(0.42, 'rgba(255, 136, 46, 0.72)');
  outerG.addColorStop(0.76, 'rgba(218, 62, 20, 0.30)');
  outerG.addColorStop(1.0, 'rgba(160, 28, 10, 0.0)');
  ctx.fillStyle = outerG;
  ctx.fill();

  // 内层温润琥珀金焰芯
  ctx.beginPath();
  ctx.moveTo(64, 136);
  ctx.bezierCurveTo(86, 130, 86, 94, 72, 66);
  ctx.quadraticCurveTo(64, 48, 56, 66);
  ctx.bezierCurveTo(42, 94, 42, 130, 64, 136);
  ctx.closePath();
  const coreG = ctx.createRadialGradient(64, 110, 4, 64, 104, 34);
  coreG.addColorStop(0.0, 'rgba(255, 244, 204, 0.92)');
  coreG.addColorStop(0.55, 'rgba(255, 198, 98, 0.62)');
  coreG.addColorStop(1.0, 'rgba(255, 140, 44, 0.0)');
  ctx.fillStyle = coreG;
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 轻盈半透明暖色炉口微烟精灵贴图 */
function createSoftSmokeWispTex(THREE, tracker) {
  const c = makeSafeCanvas(128, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 128);
  const blobs = [
    [64, 68, 46, 0.42],
    [52, 54, 34, 0.32],
    [76, 58, 32, 0.28],
    [62, 42, 28, 0.22],
  ];
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, br, ba] = blobs[i];
    const g = ctx.createRadialGradient(bx, by, 4, bx, by, br);
    g.addColorStop(0.0, `rgba(244, 232, 218, ${ba})`);
    g.addColorStop(0.55, `rgba(218, 208, 198, ${(ba * 0.45).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(200, 194, 188, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 篝火围石霜冷灰褐花岗岩粗糙纹理 */
function createFrostGraniteTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#6f737a';
  ctx.fillRect(0, 0, 256, 256);
  let s = 48271;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 1800; i++) {
    const px = rng() * 256;
    const py = rng() * 256;
    const pick = rng();
    if (pick < 0.35) ctx.fillStyle = 'rgba(72, 66, 62, 0.42)';
    else if (pick < 0.68) ctx.fillStyle = 'rgba(116, 122, 132, 0.40)';
    else if (pick < 0.88) ctx.fillStyle = 'rgba(148, 142, 134, 0.34)';
    else ctx.fillStyle = 'rgba(214, 228, 244, 0.42)';
    ctx.fillRect(px, py, 2 + rng() * 8, 2 + rng() * 7);
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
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
  const darkPlankMap = cloneTex(worldTex?.woodPlanks?.('dark')?.map, 1.5, 1.5);
  const warmPlankMap = cloneTex(worldTex?.woodPlanks?.('warm')?.map, 1.5, 1.5);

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

  const snowCapMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf0f6fe,
    roughness: 0.84,
    metalness: 0.02,
  }));

  const frostGraniteTex = createFrostGraniteTex(THREE, tracker);
  const frostPitStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    ...(frostGraniteTex ? { map: frostGraniteTex } : {}),
    bumpMap: ashlarBump,
    bumpScale: 0.042,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
  }));

  const icicleMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xdcf0ff,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.14,
    roughness: 0.12,
    clearcoat: 0.92,
    transparent: true,
    opacity: 0.74,
  }));

  const glowDiscTex = worldTex?.glowDisc?.() || null;
  const softFlameTex = createSoftFlameTex(THREE, tracker);
  const softSmokeWispTex = createSoftSmokeWispTex(THREE, tracker);

  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const rainWetMats = [cedarDarkMat, cedarWarmMat];
  const baseRoughness = [0.80, 0.76];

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

  // P1-4 在凹嵌砖拱炭炉灶口前方（同步新茶棚 x=6.90, z=-4.90 -> 灶口 8.75, 0.79, -4.80）构建柔和半透明暖焰与轻盈微烟
  const hearthTongues = [];
  const hearthSmokeWisps = [];
  const hearthOriginX = 8.75;
  const hearthOriginY = 0.79;
  const hearthOriginZ = -4.80;
  const hearthSpecs = [
    { dx: -0.18, dy: -0.02, dz: 0.00, w: 0.34, h: 0.46, col: 0xea581c, op: 0.68, add: false },
    { dx: 0.00,  dy: 0.03,  dz: 0.02, w: 0.42, h: 0.54, col: 0xff8b2e, op: 0.76, add: false },
    { dx: 0.17,  dy: -0.02, dz: 0.01, w: 0.34, h: 0.44, col: 0xf46822, op: 0.66, add: false },
    { dx: -0.05, dy: -0.03, dz: 0.04, w: 0.28, h: 0.36, col: 0xffc862, op: 0.56, add: true },
    { dx: 0.06,  dy: -0.04, dz: 0.04, w: 0.24, h: 0.32, col: 0xffe49c, op: 0.48, add: true },
  ];
  for (let i = 0; i < hearthSpecs.length; i++) {
    const hs = hearthSpecs[i];
    const sm = tracker.mat(new THREE.SpriteMaterial({
      map: softFlameTex || glowDiscTex,
      color: hs.col,
      transparent: true,
      opacity: hs.op,
      blending: hs.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(sm);
    sp.position.set(hearthOriginX + hs.dx, hearthOriginY + hs.dy, hearthOriginZ + hs.dz);
    sp.scale.set(hs.w, hs.h, 1);
    group.add(sp);
    hearthTongues.push({
      sp,
      mat: sm,
      baseX: sp.position.x,
      baseY: sp.position.y,
      baseZ: sp.position.z,
      baseW: hs.w,
      baseH: hs.h,
      baseOp: hs.op,
      phase: i * 1.45,
    });
  }
  // 炉口上缘 3 缕轻盈半透明暖色微烟
  for (let i = 0; i < 3; i++) {
    const wm = tracker.mat(new THREE.SpriteMaterial({
      map: softSmokeWispTex || glowDiscTex,
      color: 0xece1d4,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(wm);
    sp.position.set(hearthOriginX + (i - 1) * 0.12, hearthOriginY + 0.26, hearthOriginZ + 0.04);
    sp.scale.set(0.32, 0.36, 1);
    group.add(sp);
    hearthSmokeWisps.push({
      sp,
      mat: wm,
      life: i / 3,
      seed: i * 2.3 + 0.7,
    });
  }

  /* ==========================================================================
   * 【R5 · 一】4 盏车床雕花防风锻铁驿灯柱（withLight: false，零新增 PointLight！）
   * 全部退守中央前景 x ∈ [-6, +7] 之外的左右外翼路肩，绝不切割路牌文字与茶棚入口
   * ========================================================================== */
  const carvedLanternSpecs = [
    { x: -10.55, z: 3.22,  style: 'curved',   height: 2.85, ry: 0.24, tag: 'signpost' },
    { x: 10.65,  z: 3.22,  style: 'curved',   height: 2.85, ry: Math.PI - 0.24, tag: 'firepit' },
    { x: -19.60, z: 3.08,  style: 'standing', height: 3.15, ry: 0.0, tag: 'west' },
    { x: 17.60,  z: -2.65, style: 'standing', height: 3.15, ry: 0.0, tag: 'east' },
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
   * 3A 精修：倒角拼接厚木板方桌 + 端头企口封边 + 方锥榫卯腿 + 双层横枨 + 2 张榫卯厚板矮凳
   * ========================================================================== */
  function createBeveledTimberGeo(w, h, d, bevel = 0.012) {
    const bv = Math.min(bevel, w * 0.16, h * 0.24, d * 0.24);
    const hw = Math.max(0.008, w * 0.5 - bv);
    const hh = Math.max(0.008, h * 0.5 - bv);
    const innerD = Math.max(0.008, d - bv * 2);
    const sh = new THREE.Shape();
    sh.moveTo(-hw, -hh);
    sh.lineTo(hw, -hh);
    sh.lineTo(hw, hh);
    sh.lineTo(-hw, hh);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: innerD,
      bevelEnabled: true,
      bevelThickness: bv,
      bevelSize: bv,
      bevelSegments: 2,
      curveSegments: 4,
    });
    g.translate(0, 0, -innerD * 0.5);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  const outdoorTeaGroup = new THREE.Group();
  outdoorTeaGroup.name = 'road_outdoor_tea_corner';
  outdoorTeaGroup.position.set(1.75, 0, -2.85);
  outdoorTeaGroup.rotation.y = -0.06;
  group.add(outdoorTeaGroup);

  // 1. 倒角拼接 4 块实木厚桌面 + 两端企口木封边（Breadboard Ends）+ 锻铁角包铁与圆头钉
  const tblPlankGeo = createBeveledTimberGeo(1.16, 0.072, 0.188, 0.012);
  for (let p = 0; p < 4; p++) {
    const plank = new THREE.Mesh(tblPlankGeo, p % 2 === 0 ? cedarWarmMat : cedarDarkMat);
    plank.position.set(0, 0.752, -0.296 + p * 0.197);
    plank.castShadow = true;
    plank.receiveShadow = true;
    outdoorTeaGroup.add(plank);
  }
  const endCleatGeo = createBeveledTimberGeo(0.078, 0.078, 0.80, 0.013);
  [-0.612, 0.612].forEach((ex) => {
    const cleat = new THREE.Mesh(endCleatGeo, cedarDarkMat);
    cleat.position.set(ex, 0.752, 0);
    cleat.castShadow = true;
    cleat.receiveShadow = true;
    outdoorTeaGroup.add(cleat);
    // 企口榫卯销钉
    [-0.28, 0, 0.28].forEach((pz) => {
      const peg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.084, 6)), forgedIronMat);
      peg.position.set(ex, 0.753, pz);
      outdoorTeaGroup.add(peg);
    });
  });

  // 内收倒角四面围牙裙板（Apron Rails）
  const apronLongGeo = createBeveledTimberGeo(1.06, 0.105, 0.048, 0.009);
  const apronShortGeo = createBeveledTimberGeo(0.048, 0.105, 0.56, 0.009);
  [-0.29, 0.29].forEach((az) => {
    const rail = new THREE.Mesh(apronLongGeo, cedarDarkMat);
    rail.position.set(0, 0.665, az);
    outdoorTeaGroup.add(rail);
  });
  [-0.52, 0.52].forEach((ax) => {
    const rail = new THREE.Mesh(apronShortGeo, cedarDarkMat);
    rail.position.set(ax, 0.665, 0);
    outdoorTeaGroup.add(rail);
  });

  // 2. 四根方锥榫卯实木桌腿 + 锻铁抱箍角码 + 腿底防潮铁靴 + 透榫端头
  const taperedTblLegGeo = tracker.geo(new THREE.CylinderGeometry(0.064, 0.044, 0.72, 4));
  taperedTblLegGeo.rotateY(Math.PI * 0.25);
  const tblLegFootGeo = tracker.geo(new THREE.CylinderGeometry(0.048, 0.052, 0.055, 4));
  tblLegFootGeo.rotateY(Math.PI * 0.25);
  const tblBracketGeo = createBeveledTimberGeo(0.106, 0.072, 0.106, 0.01);
  [[-0.52, -0.29], [0.52, -0.29], [-0.52, 0.29], [0.52, 0.29]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(taperedTblLegGeo, cedarDarkMat);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    const foot = new THREE.Mesh(tblLegFootGeo, forgedIronMat);
    foot.position.set(lx, 0.028, lz);
    const bracket = new THREE.Mesh(tblBracketGeo, forgedIronMat);
    bracket.position.set(lx, 0.662, lz);
    outdoorTeaGroup.add(leg, foot, bracket);
  });

  // 3. 双层榫卯横枨（下层稳固 H 型踩脚横枨 + 上层加固纵横拉档 + 外露楔榫头）
  const lowerCenterStretcher = new THREE.Mesh(createBeveledTimberGeo(1.12, 0.058, 0.068, 0.009), cedarDarkMat);
  lowerCenterStretcher.position.set(0, 0.18, 0);
  const upperCenterStretcher = new THREE.Mesh(createBeveledTimberGeo(1.06, 0.046, 0.054, 0.008), cedarWarmMat);
  upperCenterStretcher.position.set(0, 0.40, 0);
  const lowerEndStretcherGeo = createBeveledTimberGeo(0.058, 0.056, 0.62, 0.009);
  const upperEndStretcherGeo = createBeveledTimberGeo(0.048, 0.046, 0.58, 0.008);
  [-0.52, 0.52].forEach((sx) => {
    const lowEnd = new THREE.Mesh(lowerEndStretcherGeo, cedarDarkMat);
    lowEnd.position.set(sx, 0.18, 0);
    const upEnd = new THREE.Mesh(upperEndStretcherGeo, cedarWarmMat);
    upEnd.position.set(sx, 0.40, 0);
    // 透出腿侧的榫头与木楔
    const tenonTip = new THREE.Mesh(createBeveledTimberGeo(0.045, 0.036, 0.046, 0.006), cedarWarmMat);
    tenonTip.position.set(sx + Math.sign(sx) * 0.048, 0.18, 0);
    outdoorTeaGroup.add(lowEnd, upEnd, tenonTip);
  });
  outdoorTeaGroup.add(
    lowerCenterStretcher,
    upperCenterStretcher,
    H.createContactShadowDecal(tracker, { w: 1.66, d: 1.18, opacity: 0.44, y: 0.012, shape: 'rect' })
  );

  // 热红茶暖壶与雪瓷杯（H.createTeaServiceSet，自带袅袅白气；与左侧书堆拉开净距零穿模）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.84,
    includeStand: false,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf4f9ff,
    goldColor: 0xdcb45c,
    accentBlue: 0x1658eb,
  });
  teaService.position.set(0.34, 0.79, 0.03);
  teaService.rotation.y = 0.22;
  outdoorTeaGroup.add(teaService);

  // 北境驿站路引手札、车马登记簿与折角地图（H.createDetailedBookstack）
  const ledgerBookstack = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.68,
    seed: 88,
    withShadow: true,
  });
  ledgerBookstack.position.set(-0.43, 0.79, -0.02);
  ledgerBookstack.rotation.y = 0.16;
  outdoorTeaGroup.add(ledgerBookstack);

  // 桌旁两只 3A 榫卯拼接粗木旅人矮凳（倒角双板凳面 + 微外八方锥榫卯腿 + 双层四面横枨）
  const stoolPlankGeo = createBeveledTimberGeo(0.47, 0.052, 0.172, 0.011);
  const stoolLegGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.025, 0.43, 4));
  stoolLegGeo.rotateY(Math.PI * 0.25);
  const stoolRailXGeo = createBeveledTimberGeo(0.32, 0.038, 0.034, 0.006);
  const stoolRailZGeo = createBeveledTimberGeo(0.034, 0.038, 0.22, 0.006);
  function buildTimberStool(sx, sz, ry) {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    sg.rotation.y = ry;
    // 双块倒角厚木板拼接凳面
    [-0.09, 0.09].forEach((pz, pi) => {
      const plank = new THREE.Mesh(stoolPlankGeo, pi === 0 ? cedarWarmMat : cedarDarkMat);
      plank.position.set(0, 0.435, pz);
      plank.castShadow = true;
      plank.receiveShadow = true;
      sg.add(plank);
    });
    // 凳面下方穿带木托
    [-0.14, 0.14].forEach((bx) => {
      const batten = new THREE.Mesh(createBeveledTimberGeo(0.048, 0.036, 0.31, 0.006), cedarDarkMat);
      batten.position.set(bx, 0.395, 0);
      sg.add(batten);
    });
    // 4 根略外八的方锥榫卯木腿 + 顶面穿透榫楔
    [[-0.16, -0.11], [0.16, -0.11], [-0.16, 0.11], [0.16, 0.11]].forEach(([lx, lz]) => {
      const l = new THREE.Mesh(stoolLegGeo, cedarDarkMat);
      l.position.set(lx, 0.21, lz);
      l.rotation.z = -Math.sign(lx) * 0.065;
      l.rotation.x = Math.sign(lz) * 0.065;
      l.castShadow = true;
      const wedge = new THREE.Mesh(createBeveledTimberGeo(0.028, 0.012, 0.028, 0.003), cedarDarkMat);
      wedge.position.set(lx * 0.92, 0.462, lz * 0.92);
      sg.add(l, wedge);
    });
    // 双层四面横枨（上层紧靠凳肚 + 下层脚踏横枨）
    [0.14, 0.32].forEach((ryH) => {
      [-0.11, 0.11].forEach((rz) => {
        const rx = new THREE.Mesh(stoolRailXGeo, cedarDarkMat);
        rx.position.set(0, ryH, rz);
        sg.add(rx);
      });
      [-0.16, 0.16].forEach((rx) => {
        const rz = new THREE.Mesh(stoolRailZGeo, cedarWarmMat);
        rz.position.set(rx, ryH, 0);
        sg.add(rz);
      });
    });
    sg.add(H.createContactShadowDecal(tracker, { w: 0.68, d: 0.58, opacity: 0.36, y: 0.012, shape: 'rect' }));
    return sg;
  }
  outdoorTeaGroup.add(buildTimberStool(-0.82, 0.08, 0.22));
  outdoorTeaGroup.add(buildTimberStool(0.32, 0.62, -0.18));

  /* ==========================================================================
   * 【R5 · 三】定制场景招牌物①：全场景唯一北上分岔木石路牌组（P0-3 右移前移至 x: -4.92, z: -2.72）
   * 利落深青石八角阶梯基座 + 覆雪檐帽 + 3 块清晰指向木牌，确保左尖端与里程碑亭立柱留出 >= 0.75m 清晰空隙！
   * ========================================================================== */
  const signpostGroup = new THREE.Group();
  signpostGroup.name = 'road_bifurcation_signpost';
  signpostGroup.position.set(-4.92, 0, -2.72);
  signpostGroup.rotation.y = -0.04;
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

  // 顶部双坡避雪檐帽 + 厚雪顶 + 挂冰棱（收束檐宽确保与左侧里程碑亭立柱零贴死）
  const spEaveL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.08, 0.58)), cedarDarkMat);
  spEaveL.position.set(-0.38, 3.38, 0);
  spEaveL.rotation.z = 0.38;
  const spEaveR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.96, 0.08, 0.58)), cedarDarkMat);
  spEaveR.position.set(0.38, 3.38, 0);
  spEaveR.rotation.z = -0.38;
  const spSnowL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.09, 0.56)), snowCapMat);
  spSnowL.position.set(-0.38, 3.46, 0);
  spSnowL.rotation.z = 0.38;
  const spSnowR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.98, 0.09, 0.56)), snowCapMat);
  spSnowR.position.set(0.38, 3.46, 0);
  spSnowR.rotation.z = -0.38;
  const spFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.10, 0)), brassMat);
  spFinial.position.set(0, 3.72, 0);
  signpostGroup.add(spBaseStone, spPost, spEaveL, spEaveR, spSnowL, spSnowR, spFinial);

  // 檐下 6 枚晶莹冰棱（按双坡人字檐板倾角 0.38rad 精确推算每根冰凌处的檐底高程，令根部紧贴嵌入檐底 1.2cm 彻底零浮空！）
  const icicleGeo = tracker.geo(new THREE.ConeGeometry(0.026, 0.26, 5));
  const spEaveSlope = Math.tan(0.38);
  const spEaveHalfThickProj = 0.04 / Math.cos(0.38);
  for (let i = 0; i < 6; i++) {
    const ic = new THREE.Mesh(icicleGeo, icicleMat);
    const ix = -0.66 + (i / 5) * 1.32;
    const sc = 0.82 + (i % 3) * 0.22;
    const eaveUnderY = 3.38 + (0.38 - Math.abs(ix)) * spEaveSlope - spEaveHalfThickProj;
    ic.position.set(ix, eaveUnderY + 0.012 - 0.13 * sc, 0.25);
    ic.rotation.x = Math.PI;
    ic.scale.setScalar(sc);
    signpostGroup.add(ic);
  }

  // 全域零文字木牌：移除三块指路文字木牌，保留屋檐石基引路立柱并挂载锻铁雪原提灯与三色皇家蓝/翠青/霜白风向布带
  const signpostGlowMats = [];
  const lanternArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.045, 0.045)), forgedIronMat);
  lanternArm.position.set(0.24, 2.72, 0.04);
  const lanternBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.032, 0.032)), forgedIronMat);
  lanternBrace.position.set(0.18, 2.56, 0.04);
  lanternBrace.rotation.z = 0.72;
  const lanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.14, 0.14, 6)), forgedIronMat);
  lanternCap.position.set(0.42, 2.60, 0.04);
  const lanternGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: new THREE.Color(0xffbe66),
    emissiveIntensity: 0.25,
    roughness: 0.28,
    metalness: 0.05,
  }));
  signpostGlowMats.push(lanternGlassMat);
  const lanternCore = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.072, 0.22, 6)), lanternGlassMat);
  lanternCore.position.set(0.42, 2.43, 0.04);
  const lanternFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.095, 0.06, 0.06, 6)), forgedIronMat);
  lanternFoot.position.set(0.42, 2.30, 0.04);
  signpostGroup.add(lanternArm, lanternBrace, lanternCap, lanternCore, lanternFoot);
  if (glowDiscTex) {
    const spHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffc668,
      transparent: true,
      opacity: 0.30,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const spHalo = new THREE.Sprite(spHaloMat);
    spHalo.position.set(0.42, 2.43, 0.04);
    spHalo.scale.set(1.08, 1.08, 1);
    const spPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffca72,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const spPool = new THREE.Mesh(poolGeo, spPoolMat);
    spPool.position.set(0.42, 0.016, 0.04);
    spPool.scale.setScalar(0.86);
    spPool.renderOrder = 2;
    signpostGroup.add(spHalo, spPool);
  }

  // 三条系于立柱铁环的彩布风向飘带（非文字牌，象征南/中/北三路旅途风向）
  [
    { y: 2.34, color: 0x2b5096, angle: -0.26, len: 0.44 },
    { y: 2.14, color: 0x2f7d6e, angle: 0.18, len: 0.40 },
    { y: 1.94, color: 0x89c4eb, angle: 0.42, len: 0.46 },
  ].forEach((rb) => {
    const ribbonMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: rb.color,
      roughness: 0.84,
      side: THREE.DoubleSide,
    }));
    const ribbon = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(rb.len, 0.085)), ribbonMat);
    ribbon.position.set(-rb.len * 0.48, rb.y, 0.06);
    ribbon.rotation.set(0.08, rb.angle, -0.18);
    signpostGroup.add(ribbon);
  });

  signpostGroup.add(
    H.createContactShadowDecal(tracker, { w: 1.56, d: 1.48, opacity: 0.46, y: 0.013, shape: 'oval' })
  );

  /* ==========================================================================
   * 【R5 · 四】定制场景招牌物②：驿站余烬棱角霜石篝火坑与精确落脚三脚吊锅架（x: +3.65, z: +3.85）
   * P0-4 彻底告别光滑黑气球围石！采用 3 套不规则多面棱角置换霜冷灰褐岩石（roughness=0.92）自然围圈 +
   * 三脚架铁腿严格落脚于围石外侧雪地（r=1.08m，零穿石零穿木柴）+ 交错叠放木柴 + 分层火苗（零 PointLight！）
   * ========================================================================== */
  const firepitGroup = new THREE.Group();
  firepitGroup.name = 'road_ember_cauldron_pit';
  firepitGroup.position.set(3.65, 0, 3.95);
  group.add(firepitGroup);

  firepitGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.48, d: 2.34, opacity: 0.48, y: 0.012, shape: 'oval' })
  );

  // 3 套多面棱角风化置换岩石几何（底面压平稳坐雪地，顶棱带轻霜冷灰褐顶点色，绝非光滑黑球！）
  function buildAngularFrostRockGeo(rad, seed) {
    const raw = new THREE.DodecahedronGeometry(rad, 0);
    const geo = raw.index ? raw.toNonIndexed() : raw;
    if (geo !== raw) raw.dispose();
    tracker.geo(geo);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cSide = new THREE.Color(0x5d5b5a);
    const cGrey = new THREE.Color(0x7c8490);
    const cFrost = new THREE.Color(0xcbd8e8);
    const cTmp = new THREE.Color();
    // 按空间坐标确定性哈希位移，保证相邻面共顶点无缝裂开同时保持锐利棱角
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const qx = Math.round(vx * 50) / 50;
      const qy = Math.round(vy * 50) / 50;
      const qz = Math.round(vz * 50) / 50;
      const h1 = Math.sin(qx * 19.7 + qy * 23.1 + qz * 17.3 + seed * 3.1);
      const h2 = Math.cos(qx * 13.3 - qz * 21.7 + seed * 5.7);
      const disp = 1.0 + h1 * 0.18 + h2 * 0.12;
      const ny = vy < -rad * 0.25 ? -rad * 0.32 : vy * 0.72 * disp;
      pos.setXYZ(i, vx * 1.08 * disp, ny, vz * 0.90 * disp);
    }
    geo.computeVertexNormals();
    const norm = geo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const ny = Math.max(0, Math.min(1, norm.getY(i)));
      const warmMix = 0.5 + 0.5 * Math.sin(pos.getX(i) * 9.0 + seed);
      cTmp.copy(cSide).lerp(cGrey, warmMix * 0.72);
      // 仅顶面迎霜棱角薄敷一层寒霜
      const frostAmt = Math.max(0, (ny - 0.62) / 0.38) * 0.52;
      cTmp.lerp(cFrost, frostAmt);
      cols[i * 3] = cTmp.r;
      cols[i * 3 + 1] = cTmp.g;
      cols[i * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  }

  const pitRockGeos = [
    buildAngularFrostRockGeo(0.138, 1.3),
    buildAngularFrostRockGeo(0.148, 2.9),
    buildAngularFrostRockGeo(0.132, 4.7),
  ];
  const pitRingCount = 12;
  for (let i = 0; i < pitRingCount; i++) {
    const a = (i / pitRingCount) * Math.PI * 2 + (i % 2) * 0.04;
    const r = 0.58 + (i % 3) * 0.022; // 围石外缘严格 <= 0.85m，与三脚架铁腿落脚 r=1.12m 留出 >= 0.26m 清晰雪地净距
    const st = new THREE.Mesh(pitRockGeos[i % pitRockGeos.length], frostPitStoneMat);
    st.name = `firepit_frost_rock_${i}`;
    st.position.set(Math.cos(a) * r, 0.075 + (i % 2) * 0.018, Math.sin(a) * r);
    st.rotation.set((i % 3 - 1) * 0.14, a + (i % 2) * 0.6, ((i + 1) % 3 - 1) * 0.12);
    st.scale.set(1.02 + (i % 2) * 0.12, 0.82 + (i % 3) * 0.14, 0.92 + (i % 2) * 0.08);
    st.castShadow = true;
    st.receiveShadow = true;
    firepitGroup.add(st);
  }

  // 炽红余烬炭床 + 6 根交错星形叠放带炭火端头的劈柴木（绝不穿石、绝不穿铁腿）
  const pitEmberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b1208,
    emissive: new THREE.Color(0xff521b),
    emissiveIntensity: 1.08,
    roughness: 0.78,
  }));
  const emberBed = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.48, 0.54, 0.09, 14)), pitEmberMat);
  emberBed.position.y = 0.05;
  firepitGroup.add(emberBed);

  const firewoodBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b3324,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.022,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const charTipMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a140c,
    emissive: new THREE.Color(0xff4c18),
    emissiveIntensity: 0.85,
    roughness: 0.82,
  }));
  const firewoodGeo = tracker.geo(new THREE.CylinderGeometry(0.042, 0.054, 0.56, 7));
  const charTipGeo = tracker.geo(new THREE.CylinderGeometry(0.038, 0.044, 0.16, 7));
  const upVec = new THREE.Vector3(0, 1, 0);
  const logStart = new THREE.Vector3();
  const logEnd = new THREE.Vector3();
  const logDir = new THREE.Vector3();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + (i % 2) * 0.22;
    const outerR = 0.42 - (i % 2) * 0.04;
    const innerR = 0.06;
    const topY = 0.24 + (i % 3) * 0.045;
    logStart.set(Math.cos(a) * outerR, 0.07, Math.sin(a) * outerR);
    logEnd.set(-Math.cos(a + 0.35) * innerR, topY, -Math.sin(a + 0.35) * innerR);
    logDir.subVectors(logEnd, logStart);
    const len = logDir.length();
    const lg = new THREE.Mesh(firewoodGeo, firewoodBarkMat);
    lg.position.copy(logStart).addScaledVector(logDir, 0.5);
    lg.quaternion.setFromUnitVectors(upVec, logDir.clone().normalize());
    lg.scale.set(1, len / 0.56, 1);
    lg.castShadow = true;
    // 内端炽炭焦红木心
    const tip = new THREE.Mesh(charTipGeo, charTipMat);
    tip.position.copy(logStart).addScaledVector(logDir, 0.84);
    tip.quaternion.copy(lg.quaternion);
    firepitGroup.add(lg, tip);
  }

  // 分层灵动篝火火苗（3 层水滴火舌精灵：橘红底座 + 亮橙主焰 + 金黄焰芯，零过曝烧白）
  const pitFlameSpecs = [
    { x: -0.08, y: 0.34, z: 0.03, w: 0.44, h: 0.58, col: 0xea4c14, op: 0.78, add: false },
    { x: 0.06,  y: 0.38, z: -0.02, w: 0.46, h: 0.64, col: 0xff8c28, op: 0.80, add: false },
    { x: 0.00,  y: 0.33, z: 0.05, w: 0.34, h: 0.46, col: 0xffd268, op: 0.70, add: true },
  ];
  const pitFlameTongues = [];
  for (let i = 0; i < pitFlameSpecs.length; i++) {
    const fs = pitFlameSpecs[i];
    const fm = tracker.mat(new THREE.SpriteMaterial({
      map: softFlameTex || glowDiscTex,
      color: fs.col,
      transparent: true,
      opacity: fs.op,
      blending: fs.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(fm);
    sp.position.set(fs.x, fs.y, fs.z);
    sp.scale.set(fs.w, fs.h, 1);
    firepitGroup.add(sp);
    pitFlameTongues.push({ sp, mat: fm, baseX: fs.x, baseY: fs.y, baseW: fs.w, baseH: fs.h, baseOp: fs.op, phase: i * 2.1 });
  }
  const pitGlowMat = pitFlameTongues[1].mat;
  const pitGlowSprite = pitFlameTongues[1].sp;

  const pitFloorWashMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: glowDiscTex,
    color: 0xff8228,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const pitFloorWash = new THREE.Mesh(poolGeo, pitFloorWashMat);
  pitFloorWash.scale.setScalar(1.22);
  pitFloorWash.position.y = 0.015;
  firepitGroup.add(pitFloorWash);

  // 锻铁三脚吊锅架（精确 Vector3 向量校准：3 根铁腿严格落脚于围石外侧雪地 r=1.12m，顶部精准交汇于 y=1.72m 铁环，零穿石零穿木柴！）
  const apexPos = new THREE.Vector3(0, 1.72, 0);
  const footPos = new THREE.Vector3();
  const legVec = new THREE.Vector3();
  const tripodLegUnitGeo = tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 1.0, 8));
  const tripodShoeGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.056, 0.05, 8));
  const tripodAngles = [0.28, 0.28 + (Math.PI * 2) / 3, 0.28 + (Math.PI * 4) / 3];
  for (let i = 0; i < 3; i++) {
    const a = tripodAngles[i];
    const rFoot = 1.12;
    footPos.set(Math.cos(a) * rFoot, 0.02, Math.sin(a) * rFoot);
    legVec.subVectors(apexPos, footPos);
    const fullLen = legVec.length();
    const pole = new THREE.Mesh(tripodLegUnitGeo, forgedIronMat);
    pole.name = `firepit_tripod_leg_${i}`;
    pole.position.copy(footPos).addScaledVector(legVec, 0.5);
    pole.quaternion.setFromUnitVectors(upVec, legVec.clone().normalize());
    pole.scale.set(1, fullLen, 1);
    pole.castShadow = true;
    const shoe = new THREE.Mesh(tripodShoeGeo, forgedIronMat);
    shoe.position.set(footPos.x, 0.025, footPos.z);
    firepitGroup.add(pole, shoe);
  }
  const apexRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.09, 0.02, 8, 16)), forgedIronMat);
  apexRing.position.set(0, 1.71, 0);
  apexRing.rotation.x = Math.PI * 0.5;
  const chainRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.64, 6)), forgedIronMat);
  chainRod.position.set(0, 1.38, 0);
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

  // 篝火旁 3A 凹凸树皮置换原木坐墩 + 双端年轮断面 + 两块风化稳固垫石 + 顶缘薄雪脊（彻底告别光滑10棱圆柱！）
  const seatLogGroup = new THREE.Group();
  seatLogGroup.position.set(-1.52, 0, 0.16);
  seatLogGroup.rotation.y = 0.28;

  // 手绘雪松年轮断面纹理（同心木轮 + 放射干裂 + 深色粗树皮环）
  const seatRingTex = (() => {
    const c = makeSafeCanvas(192, 192);
    if (!c) return null;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const cx = 96, cy = 96;
    const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 92);
    bg.addColorStop(0.0, '#7c583a');
    bg.addColorStop(0.55, '#a47d56');
    bg.addColorStop(0.84, '#c49d72');
    bg.addColorStop(0.90, '#442c1d');
    bg.addColorStop(1.0, '#2a1b12');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, 94, 0, Math.PI * 2);
    ctx.fill();
    for (let r = 8; r < 80; r += 5.5) {
      ctx.strokeStyle = r % 11 < 5.5 ? 'rgba(54,32,18,0.52)' : 'rgba(86,56,34,0.34)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let a = 0; a <= 36; a++) {
        const ang = (a / 36) * Math.PI * 2;
        const wob = Math.sin(ang * 3 + r * 0.22) * 2.0 + Math.cos(ang * 5) * 1.1;
        const px = cx + Math.cos(ang) * (r + wob);
        const py = cy + Math.sin(ang) * (r + wob);
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(26,16,10,0.68)';
    ctx.lineWidth = 1.8;
    for (let k = 0; k < 5; k++) {
      const ang = k * 1.24 + 0.3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 6, cy + Math.sin(ang) * 6);
      ctx.lineTo(cx + Math.cos(ang) * (62 + (k % 3) * 8), cy + Math.sin(ang) * (62 + (k % 3) * 8));
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return tracker.tex(t);
  })();
  const seatRingMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(seatRingTex ? { map: seatRingTex } : { color: 0xa68058 }),
    bumpMap: woodBump,
    bumpScale: 0.018,
    roughness: 0.84,
    metalness: 0.02,
  }));

  // 凹凸纵沟树皮置换空口原木柱身（带自然微弯与结疤起伏）
  const seatLen = 1.16;
  const seatLogGeo = tracker.geo(new THREE.CylinderGeometry(0.188, 0.214, seatLen, 20, 14, true));
  seatLogGeo.rotateZ(Math.PI * 0.5);
  const slPos = seatLogGeo.attributes.position;
  const slCols = new Float32Array(slPos.count * 3);
  const cBarkLo = new THREE.Color(0x523927);
  const cBarkHi = new THREE.Color(0x886446);
  const cMossHint = new THREE.Color(0x4c6852);
  const cBarkTmp = new THREE.Color();
  for (let i = 0; i < slPos.count; i++) {
    const vx = slPos.getX(i);
    const vy = slPos.getY(i);
    const vz = slPos.getZ(i);
    const ang = Math.atan2(vz, vy);
    const u = vx / (seatLen * 0.5);
    const ridge = Math.sin(ang * 9.0 + vx * 3.4) * 0.013 + Math.cos(ang * 15.0 - vx * 5.1) * 0.007;
    const knot = Math.exp(-Math.pow((vx - 0.18) / 0.14, 2) - Math.pow(ang - 0.6, 2) * 3.0) * 0.024;
    const bowY = Math.cos(u * Math.PI * 0.5) * 0.022;
    const scaleR = 1.0 + (ridge + knot) / 0.19;
    // 上坐面略微削平（斧劈平滑坐感）
    let ny = vy * scaleR + bowY;
    if (ny > 0.155) ny = 0.155 + (ny - 0.155) * 0.35;
    slPos.setXYZ(i, vx, ny, vz * scaleR);
    const rMix = Math.max(0, Math.min(1, 0.5 + ridge * 32));
    cBarkTmp.copy(cBarkLo).lerp(cBarkHi, rMix);
    if (vz < -0.06 && vy < 0.05) cBarkTmp.lerp(cMossHint, 0.28);
    slCols[i * 3] = cBarkTmp.r;
    slCols[i * 3 + 1] = cBarkTmp.g;
    slCols[i * 3 + 2] = cBarkTmp.b;
  }
  seatLogGeo.setAttribute('color', new THREE.BufferAttribute(slCols, 3));
  seatLogGeo.computeVertexNormals();
  const seatBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: darkPlankMap,
    bumpMap: woodBump,
    bumpScale: 0.032,
    roughnessMap: woodRough,
    roughness: 0.90,
    metalness: 0.02,
  }));
  const seatLog = new THREE.Mesh(seatLogGeo, seatBarkMat);
  seatLog.position.set(0, 0.23, 0);
  seatLog.castShadow = true;
  seatLog.receiveShadow = true;
  seatLogGroup.add(seatLog);

  // 左右双端年轮截面盖
  const endCapL = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.208, 18)), seatRingMat);
  endCapL.rotation.y = -Math.PI * 0.5;
  endCapL.position.set(-seatLen * 0.5, 0.23, 0);
  const endCapR = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.188, 18)), seatRingMat);
  endCapR.rotation.y = Math.PI * 0.5;
  endCapR.position.set(seatLen * 0.5, 0.23, 0);
  seatLogGroup.add(endCapL, endCapR);

  // 两块压实风化棱角垫石稳固楔住坐木底腹（零悬空、零滚动感）
  [-0.36, 0.34].forEach((cx, ci) => {
    const chock = new THREE.Mesh(pitRockGeos[ci % pitRockGeos.length], frostPitStoneMat);
    chock.scale.set(1.18, 0.72, 1.55);
    chock.position.set(cx, 0.068, ci === 0 ? 0.02 : -0.02);
    chock.rotation.y = ci * 1.1 + 0.2;
    chock.castShadow = true;
    chock.receiveShadow = true;
    seatLogGroup.add(chock);
  });

  // 坐木背火一侧端头的柔化薄雪脊
  const logSnowGeo = tracker.geo(new THREE.IcosahedronGeometry(0.16, 2));
  const lsp = logSnowGeo.attributes.position;
  for (let i = 0; i < lsp.count; i++) {
    const vx = lsp.getX(i), vy = lsp.getY(i), vz = lsp.getZ(i);
    lsp.setXYZ(i, vx * 1.85, vy < 0 ? vy * 0.14 : vy * 0.28 + Math.sin(vx * 9) * 0.012, vz * 0.85);
  }
  logSnowGeo.computeVertexNormals();
  const logSnowPatch = new THREE.Mesh(logSnowGeo, snowCapMat);
  logSnowPatch.position.set(-0.24, 0.39, -0.07);
  logSnowPatch.rotation.z = 0.04;
  seatLogGroup.add(logSnowPatch);

  const seatShadow = H.createContactShadowDecal(tracker, { w: 1.40, d: 0.72, opacity: 0.40, y: 0.012, shape: 'rect' });
  seatShadow.position.set(0, 0.012, 0);
  seatLogGroup.add(seatShadow);
  firepitGroup.add(seatLogGroup);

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
  boardGroup.position.set(-12.25, 0, -4.75);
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
  if (alpinePainting.lampMat) {
    alpinePainting.lampMat.emissiveIntensity = 1.05;
  }
  boardGroup.add(alpinePainting);

  // 右侧：北境冻土驿路简图手绘木榜
  const noticeTex = createNorthernRouteNoticeTex(THREE, tracker, H);
  const noticeFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.74, 0.96, 0.04)), brassMat);
  noticeFrame.position.set(0.62, 1.44, 0.06);
  const noticePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.68, 0.90)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: noticeTex, roughness: 0.72 }))
  );
  noticePlane.position.set(0.62, 1.44, 0.084);
  boardGroup.add(noticeFrame, noticePlane);

  /* ==========================================================================
   * 【R6】次级微细节：木质枝干锚定雪松矮灌木（杜绝悬空漂浮绿叶簇！）+ 严避茶桌 >= 1.75m 净空圈 +
   * 官道贴地柔化雪垄与干燥散落物（彻底清除红枫落叶与光滑半球雪蛋！）
   * ========================================================================== */
  const shrubBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3e2a1e,
    bumpMap: woodBump,
    bumpScale: 0.024,
    roughness: 0.90,
    metalness: 0.02,
  }));

  /** 构建带多叉落地木质主枝干骨架的紧致雪松灌木，使全部绿叶簇稳固锚定于枝干，彻底消除最右缘悬空漂浮绿叶 */
  function buildAnchoredSnowPineShrub(sh) {
    const sg = new THREE.Group();
    sg.position.set(sh.x, 0, sh.z);

    // 1. 落地木质根茎 + 5 根放射状深褐分叉枝干（覆盖叶冠外缘，为所有外侧针叶提供真实枝干锚点）
    const rootBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.088, 0.22, 7)), shrubBarkMat);
    rootBase.position.y = 0.11;
    sg.add(rootBase);

    const branchCount = 5;
    const branchSpanX = sh.w * 0.30;
    const branchSpanZ = sh.d * 0.28;
    const branchTopY = sh.h * 0.62;
    const bUp = new THREE.Vector3(0, 1, 0);
    const bStart = new THREE.Vector3();
    const bEnd = new THREE.Vector3();
    const bDir = new THREE.Vector3();
    const stemUnitGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.036, 1.0, 6));
    for (let k = 0; k < branchCount; k++) {
      const ang = (k / branchCount) * Math.PI * 2 + (sh.seed % 7) * 0.4;
      bStart.set(Math.cos(ang) * 0.03, 0.10, Math.sin(ang) * 0.03);
      bEnd.set(Math.cos(ang) * branchSpanX, branchTopY * (0.76 + (k % 2) * 0.22), Math.sin(ang) * branchSpanZ);
      bDir.subVectors(bEnd, bStart);
      const len = bDir.length();
      const limb = new THREE.Mesh(stemUnitGeo, shrubBarkMat);
      limb.position.copy(bStart).addScaledVector(bDir, 0.5);
      limb.quaternion.setFromUnitVectors(bUp, bDir.clone().normalize());
      limb.scale.set(1, len, 1);
      limb.castShadow = true;
      sg.add(limb);
    }

    // 2. 紧凑聚焦叶冠（收束宽度至枝干承载范围，杜绝外缘脱离枝干的游离悬浮碎叶）
    const compactCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'bush',
      style: sh.style,
      width: sh.w * 0.74,
      height: sh.h * 0.80,
      depth: sh.d * 0.74,
      layers: 6,
      seed: sh.seed,
      swayAmp: 0.032,
      withShadow: true,
    });
    compactCluster.position.set(0, 0.05, 0);
    sg.add(compactCluster);
    group.add(sg);
    foliageItems.push(compactCluster);
  }

  const shrubSpecs = [
    // 茶桌右后方雪松灌木后移至 (2.18, -5.45)，与茶桌背缘净距 > 1.75m 且带木质枝干锚点零浮叶！
    { x: 2.18,  z: -5.45, variant: 'bush',      style: 'snowPine',   w: 0.94, h: 0.68, d: 0.78, seed: 851 },
    { x: 14.35, z: -5.85, variant: 'bush',      style: 'snowPine',   w: 0.94, h: 0.68, d: 0.80, seed: 852 },
    // 移至矮石墙与里程碑亭后方净空，彻底杜绝穿墙穿台基！
    { x: -5.95, z: -5.65, variant: 'flowerbed', style: 'frostBloom', w: 0.96, h: 0.48, d: 0.68, seed: 853 },
    { x: -11.45, z: -3.55, variant: 'bush',     style: 'snowPine',   w: 1.04, h: 0.68, d: 0.82, seed: 854 },
    { x: -3.88, z: -5.55, variant: 'flowerbed', style: 'frostBloom', w: 0.86, h: 0.44, d: 0.66, seed: 855 },
    // 原切入茶桌左后角的白色雪灌木远移至牌坊右柱后方 (0.62, -5.85)，与茶桌零穿模！
    { x: 0.62,  z: -5.85, variant: 'flowerbed', style: 'frostBloom', w: 0.78, h: 0.42, d: 0.62, seed: 856 },
    // 移至南缘拴马护栏外侧 (6.95, 4.42)，彻底杜绝穿木栏！
    { x: 6.95,  z: 4.42,  variant: 'bush',      style: 'snowPine',   w: 1.06, h: 0.58, d: 0.78, seed: 857 },
    // 移至北侧矮石墙后方 (18.45, -4.45)，彻底避开石灯与石墙端墩！
    { x: 18.45, z: -4.45, variant: 'bush',      style: 'snowPine',   w: 1.18, h: 0.78, d: 0.88, seed: 858 },
    // 南缘近景路肩低矮雪松灌丛（远离篝火坑 >= 2.0m 且严避中央视廊）
    { x: -4.95, z: 4.25,  variant: 'bush',      style: 'snowPine',   w: 1.12, h: 0.50, d: 0.74, seed: 859 },
    { x: 5.85,  z: 4.42,  variant: 'bush',      style: 'snowPine',   w: 1.08, h: 0.48, d: 0.72, seed: 860 },
  ];

  shrubSpecs.forEach((sh) => {
    if (sh.variant === 'bush') {
      buildAnchoredSnowPineShrub(sh);
    } else {
      const cluster = H.createLayeredFoliageCluster(tracker, {
        variant: sh.variant,
        style: sh.style,
        width: sh.w,
        height: sh.h,
        depth: sh.d,
        layers: 5,
        seed: sh.seed,
        swayAmp: 0.036,
        withShadow: true,
      });
      cluster.position.set(sh.x, 0, sh.z);
      group.add(cluster);
      foliageItems.push(cluster);
    }
  });

  // 贴地柔化路缘雪垄构造器（替代光滑纯白半球雪蛋，带雪面微起伏与冷蓝底影，与石柱/火坑/茶桌零穿模）
  const softDriftMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
  }));
  function buildSoftSnowDriftPatch(cx, cz, count, spanX, spanZ, seedVal) {
    let s = (seedVal * 9301 + 49297) >>> 0;
    const rng = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const driftGeo = tracker.geo(new THREE.IcosahedronGeometry(0.45, 2));
    const p = driftGeo.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const cHi = new THREE.Color(0xf0f6fe);
    const cLo = new THREE.Color(0xbcd2ec);
    const cTmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const wave = Math.sin(vx * 5.8 + vz * 4.2 + seedVal) * 0.025;
      const ny = vy < 0 ? vy * 0.05 : Math.pow(Math.max(0, vy / 0.45), 1.45) * 0.14 + wave * Math.max(0, vy / 0.45);
      p.setXYZ(i, vx * 1.45, ny, vz * 0.98);
      const t = Math.max(0, Math.min(1, ny / 0.13));
      cTmp.copy(cLo).lerp(cHi, t);
      cols[i * 3] = cTmp.r;
      cols[i * 3 + 1] = cTmp.g;
      cols[i * 3 + 2] = cTmp.b;
    }
    driftGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    driftGeo.computeVertexNormals();

    const pts = [];
    for (let i = 0; i < count; i++) {
      const lx = cx + (rng() - 0.5) * spanX;
      const lz = cz + (rng() - 0.5) * spanZ;
      const ry = (rng() - 0.5) * 0.6;
      const scx = 0.85 + rng() * 0.85;
      const scy = 0.65 + rng() * 0.45;
      const scz = 0.78 + rng() * 0.72;
      // 严避露天茶桌、篝火坑、三向路标、牌坊双柱与里程碑亭
      if (Math.hypot(lx - 1.75, lz + 2.85) < 2.2) continue;
      if (Math.hypot(lx - 3.65, lz - 3.85) < 2.5) continue;
      if (Math.hypot(lx + 4.92, lz + 2.72) < 2.0) continue;
      if (Math.hypot(lx + 3.35, lz + 4.8) < 1.8) continue;
      if (Math.hypot(lx - 0.35, lz + 4.8) < 1.8) continue;
      pts.push({ lx, lz, ry, scx, scy, scz });
    }
    if (!pts.length) return;
    const inst = new THREE.InstancedMesh(driftGeo, softDriftMat, pts.length);
    const dObj = new THREE.Object3D();
    for (let i = 0; i < pts.length; i++) {
      const it = pts[i];
      dObj.position.set(it.lx, 0.004, it.lz);
      dObj.rotation.set(0, it.ry, 0);
      dObj.scale.set(it.scx, it.scy, it.scz);
      dObj.updateMatrix();
      inst.setMatrixAt(i, dObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }
  buildSoftSnowDriftPatch(-10.8, -2.92, 9, 4.2, 0.72, 901);
  buildSoftSnowDriftPatch(-3.2,  3.15,  9, 5.2, 0.65, 902);
  buildSoftSnowDriftPatch(8.2,   3.18,  9, 4.8, 0.65, 903);
  buildSoftSnowDriftPatch(15.8,  -2.96, 9, 4.6, 0.72, 904);

  // 官道边缘自然散落物（仅保留冻土碎石与旧驿报/马车票根，严禁红枫落叶飘入极寒厚雪冻土！）
  const scatterSpecs = [
    // 冻土碎石（沿马车辙边缘散落，严避茶桌与篝火坑）
    { x: -8.6,  z: -2.18, opts: { type: 'stones', count: 18, width: 6.2, depth: 0.62, scale: 0.72, color: 0x6f7c8e, seed: 911 } },
    { x: -1.4,  z: 2.52,  opts: { type: 'stones', count: 18, width: 6.4, depth: 0.56, scale: 0.70, color: 0x6b788a, seed: 912 } },
    { x: 11.4,  z: -2.18, opts: { type: 'stones', count: 18, width: 6.8, depth: 0.62, scale: 0.72, color: 0x707d90, seed: 913 } },
    // 被风卷落的旧驿报与马车票根（干爽石板干净接地，木榜与分岔路牌下方）
    { x: -11.65, z: -3.25, opts: { type: 'papers', count: 5, radius: 0.92, scale: 0.84, color: 0x1658eb, y: 0.018, seed: 931 } },
    { x: -4.55,  z: -2.12, opts: { type: 'papers', count: 4, radius: 0.82, scale: 0.80, color: 0x9b1c2c, y: 0.018, seed: 932 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, 0, sc.z);
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  /* ==========================================================================
   * 【R8】2 处原著第三卷北上旅途气质 [E] 微交互（严避既有 6 出口 + 4 交互）
   *   1. road_fork_signpost          @ (-4.92, -1.65) r=1.75 (距里程碑 3.58m, 澄岚出口 3.45m)
   *   2. road_ember_cauldron_ledger  @ ( 3.65,  2.45) r=1.85 (距茶棚炭炉 5.12m, 澄岚出口 6.87m)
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
    '霜石火坑里还压着一层暗红的松炭，铁吊锅里炖着洋葱根茎汤，锅盖边偶尔噗地冒出一缕白气。驿站老板倒是实诚，连路边这口添柴的余烬火都一直温着。',
    '翻了翻路边茶桌上的车马登记簿，最近几页尽是运送冬麦与皮毛的商队，墨水字迹冻得有些发涩。我在末行随便画了个小雪花印子，姑且算作来过一趟。',
    '折了角的北境驿路简图上，北风堡与赫兰之间用炭笔圈出几处避风石屋。真要一路走到极北，看来还是得先在澄岚把厚斗篷和靴底再检查一遍。',
    '摊开掌心在铁锅边烤了片刻，指尖总算回过点暖意。远处的雪松林安静得很，只有炭火偶尔噼啪轻响一声，倒让人有点舍不得立刻起身赶路。',
  ];

  // P0-2 默认完全隐藏地面交互发光圈（visible=false / uOpacity=0），100% 保留 [E] 交互触发
  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.64, isPortal: false });
    m.group.position.set(x, 0, z);
    m.group.userData.isFloorMarker = true;
    let ringMat = null;
    m.group.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.geometry && obj.geometry.type === 'OctahedronGeometry') {
        obj.visible = false;
      } else if (obj.material && obj.material.uniforms && obj.material.uniforms.uOpacity) {
        ringMat = obj.material;
        ringMat.uniforms.uOpacity.value = 0;
        obj.visible = false;
      }
    });
    if (m.ring) m.ring.visible = false;
    if (m.gem) m.gem.visible = false;
    m.group.visible = false;
    group.add(m.group);
    interactMarkers.push({ mk: m, ringMat, x, z });
  }
  addPropMarker(-4.92, -1.65, 0x93c5fd);
  addPropMarker(3.65, 2.45, 0xfdba74);

  const interactables = [
    {
      id: 'road_fork_signpost',
      label: '查验北上分岔路牌与冻土里程刻痕',
      prompt: '按 [E] 查验北境分岔木石路牌与旧马车票根',
      x: -4.92,
      z: -1.65,
      radius: 1.75,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.signTimer = fxState.signTotal;
        playSfx('paper');
        scheduleEvent(0.22, () => playSfx('crystal'));
        triggerAtmospherePulse({ color: 0x93c5fd, intensity: 3.4, x: -4.92, y: 2.3, z: -2.72 });

        const msg = signpostLines[fxState.signDialogIdx % signpostLines.length];
        fxState.signDialogIdx++;
        notify(msg, 4800);
      },
    },
    {
      id: 'road_ember_cauldron_ledger',
      label: '靠近驿站余烬铁锅与旅人登记簿',
      prompt: '按 [E] 烤火靠近余烬铁锅 · 翻看旅人登记簿',
      x: 3.65,
      z: 2.45,
      radius: 1.85,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.pitTimer = fxState.pitTotal;
        playSfx('fire');
        scheduleEvent(0.26, () => playSfx('paper'));
        triggerAtmospherePulse({ color: 0xffb05c, intensity: 3.2, x: 3.65, y: 1.35, z: 3.85 });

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

    // 3. 严寒雪地露天木面保持干爽哑光（roughness 严控 >= 0.72，严禁油腻湿反光）
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = Math.max(0.72, THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.92, rain));
    }

    // 4. 替换后的驿站炭炉柔和半透明暖焰 + 轻盈微烟动态呼吸
    for (let i = 0; i < hearthTongues.length; i++) {
      const ht = hearthTongues[i];
      const f = 0.88 + 0.16 * Math.sin(elapsed * 8.6 + ht.phase);
      const sway = Math.sin(elapsed * (5.4 + wind * 1.8) + ht.phase) * 0.025;
      ht.sp.position.set(ht.baseX + sway, ht.baseY + (f - 0.88) * 0.14, ht.baseZ);
      ht.sp.scale.set(ht.baseW * (0.94 + 0.09 * Math.cos(elapsed * 7.2 + ht.phase)), ht.baseH * f, 1);
      ht.mat.opacity = Math.min(0.84, ht.baseOp * (0.86 + dusk * 0.08 + night * 0.12) * f);
    }
    for (let i = 0; i < hearthSmokeWisps.length; i++) {
      const hw = hearthSmokeWisps[i];
      hw.life = (hw.life + safeDt * 0.34) % 1.0;
      const t = hw.life;
      hw.sp.position.set(
        hearthOriginX + Math.sin(elapsed * 1.9 + hw.seed) * (0.06 + t * 0.14) - wind * t * 0.12,
        hearthOriginY + 0.22 + t * 0.56,
        hearthOriginZ + 0.04 + Math.cos(elapsed * 1.6 + hw.seed) * 0.04
      );
      const sc = 0.24 + t * 0.34;
      hw.sp.scale.set(sc, sc * 1.15, 1);
      hw.mat.opacity = Math.sin(t * Math.PI) * 0.20;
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
      signpostGlowMats[i].emissiveIntensity = Math.min(0.45, 0.05 + night * 0.10 + signBoost * 0.30);
    }

    // 7. 驿站余烬棱角霜石篝火坑：炭床发光（严控 <= 1.30）、分层灵动火苗、吊锅微晃、上升火星与炖汤白气
    const emberWave = 0.88 + 0.14 * Math.sin(elapsed * 6.4) + 0.08 * Math.sin(elapsed * 13.2);
    pitEmberMat.emissiveIntensity = Math.min(1.30, (0.85 + nightWarm * 0.16 + pitBoost * 0.28) * emberWave);
    for (let i = 0; i < pitFlameTongues.length; i++) {
      const pf = pitFlameTongues[i];
      const fl = 0.88 + 0.16 * Math.sin(elapsed * (8.2 + i * 1.3) + pf.phase);
      const sw = Math.sin(elapsed * (4.8 + wind * 2.0) + pf.phase) * 0.028;
      pf.sp.position.set(pf.baseX + sw, pf.baseY + (fl - 0.88) * 0.12 + pitBoost * 0.05, pf.sp.position.z);
      pf.sp.scale.set(
        pf.baseW * (0.94 + 0.08 * Math.cos(elapsed * 7.1 + pf.phase) + pitBoost * 0.18),
        pf.baseH * (fl + pitBoost * 0.28),
        1
      );
      pf.mat.opacity = Math.min(0.88, pf.baseOp * (0.86 + nightWarm * 0.12 + pitBoost * 0.18) * fl);
    }
    pitFloorWashMat.opacity = Math.min(0.48, (0.16 + nightWarm * 0.12 + pitBoost * 0.18) * emberWave);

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
    if (alpinePainting.lampMat) {
      const baseLamp = Math.min(1.08, alpinePainting.lampMat.emissiveIntensity * 0.55);
      alpinePainting.lampMat.emissiveIntensity = Math.min(
        1.30,
        baseLamp + (signBoost > 0.02 ? signBoost * 0.22 : 0)
      );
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

    // 10. 新增 2 处微交互地面法阵圈默认 100% 隐藏（仅极近 < 1.15m 靠近时柔和微现）
    const hasLivePlayer = typeof safeEnv.playerX === 'number' && typeof safeEnv.playerZ === 'number';
    for (let i = 0; i < interactMarkers.length; i++) {
      const entry = interactMarkers[i];
      const dist = hasLivePlayer ? Math.hypot(safeEnv.playerX - entry.x, safeEnv.playerZ - entry.z) : 999;
      if (!hasLivePlayer || dist >= 1.15) {
        if (entry.mk.group.visible) entry.mk.group.visible = false;
        if (entry.mk.ring && entry.mk.ring.visible) entry.mk.ring.visible = false;
        if (entry.mk.gem && entry.mk.gem.visible) entry.mk.gem.visible = false;
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = 0;
      } else {
        const prox = Math.max(0, Math.min(1, (1.15 - dist) / 0.75));
        const smooth = prox * prox * (3 - 2 * prox);
        entry.mk.group.visible = true;
        if (entry.mk.ring) entry.mk.ring.visible = true;
        entry.mk.update(elapsed);
        if (entry.ringMat) entry.ringMat.uniforms.uOpacity.value = Math.min(0.18, smooth * 0.18);
      }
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
    hearthSmokeWisps.length = 0;
    pitFlameTongues.length = 0;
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
