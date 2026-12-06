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

export const SCENE_META = Object.freeze({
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

export function buildScene(THREE, ctx) {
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
