(function(global){
'use strict';
/**
 * chenglan_town.js
 * 【区域 8 · 澄岚镇与北境旅途】澄岚镇 · 草叶船溪街
 * 卷三第二章《草叶船》全新补建 Ultra-Detailed HD-2D 3D 名场景
 *
 * 5 阶段只增不减打磨：
 *   Pass 1 · 精制：清溪水道、古朴木拱桥、北街半木石民居群、五大门户地标与远山天际线
 *   Pass 2 · 再精细化：鹅卵石河床、芦苇菖蒲、自绘招牌匾额与公告栏、桥头灯柱、晒架与酒桶
 *   Pass 3 · 高质量化：暮色暖冷对比光源、丁达尔斜光、溪面灯影 Shader、炊烟微粒与全天候动态
 *   Pass 4 · 创意化：放流发光草叶小船、樟木老井辘轳打水、热气肉饼烟火摊、古樟祈福牌与桥灯点亮
 *   Pass 5 · 检查：零共享纹理误销毁、完整 tracker 回收、无顶层 DOM 依赖、语法严格校验（含 1920×1080 视觉精修与 V3 细节升级：大樟木古树、全部溪边垂柳与霁馆竹叶全面替换为多层交叉 Alpha 镂空手绘碎叶卡片簇并补齐分叉枝干、前景溪水增补自定义 GLSL 柔和横向波光高光层、溪岸直绿棍升级为柔和多叶手绘岸草丛；抬高肉饼摊篷檐与挂牌彻底消除第一行字穿模、外移双前景柳树露出老井与清溪、常驻3只柔光草叶船、纸灯笼收敛Bloom呈暖杏透纸质感）
 */

const SCENE_META = Object.freeze({
  id: 'chenglan_town',
  name: '澄岚镇 · 草叶船溪街',
  subtitle: '清溪木桥、漂流草叶小船、肉饼烟火摊与樟木古檐',
  region: 'journey',
  squad: 8,
  isInterior: false,
  defaultTime: 'dusk',
  defaultWeather: 'clear',
  leafType: 'firefly',
  walkBounds: { minX: -20, maxX: 20, minZ: -2.5, maxZ: 2.8 },
  camera: { height: 6.5, dist: 16.8, fov: 39, lookY: 1.5, minX: -14.5, maxX: 14.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: ['清溪木桥放流发光草叶小船', '樟木老井辘轳打水与热气肉饼烟火摊'],
});

function buildScene(THREE, ctx) {
  const { worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const root = new THREE.Group();

  // 通用辅助：克隆共享纹理并注册至 tracker（严格遵守纹理所有权铁律）
  function cloneTex(baseTex, rx = 1, ry = 1) {
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全可选链纹理克隆（用于 PBR 法线/粗糙度通道，缺失时优雅返回 null 绝不报错）
  function cloneOptTex(baseTex, rx = 1, ry = 1) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 从自绘 Canvas 安全生成无缝 3x3 Sobel 切线空间法线贴图（仅登记 tracker，绝不与 worldTex 冲突）
  function createSobelNormalTex(srcCanvas, strength = 2.2, rx = 1, ry = 1) {
    if (!srcCanvas || !srcCanvas.width || !srcCanvas.height) return null;
    const w = srcCanvas.width;
    const h = srcCanvas.height;
    const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
    if (!sctx) return null;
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
    const img = octx.createImageData(w, h);
    const dst = img.data;
    const s = Number.isFinite(strength) ? Math.max(0.2, Math.min(8.0, strength)) : 2.2;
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
        const len = Math.hypot(nx, ny, nz);
        const inv = len > 1e-6 ? 1.0 / len : 1.0;
        const p = (y0 + x) * 4;
        dst[p] = Math.max(0, Math.min(255, Math.round((nx * inv * 0.5 + 0.5) * 255)));
        dst[p + 1] = Math.max(0, Math.min(255, Math.round((ny * inv * 0.5 + 0.5) * 255)));
        dst[p + 2] = Math.max(0, Math.min(255, Math.round((nz * inv * 0.5 + 0.5) * 255)));
        dst[p + 3] = 255;
      }
    }
    octx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(out);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 安全组装带 PBR 法线与粗糙度通道的标准材质（全通道可选链防空）
  function makePbrMat(opts, pbrKind, rx = 1, ry = 1, normalStrength = 0.55) {
    const cfg = Object.assign({}, opts);
    if (pbrKind && !cfg.normalMap) {
      const nTex = cloneOptTex(worldTex?.normals?.[pbrKind], rx, ry);
      if (nTex) {
        cfg.normalMap = nTex;
        cfg.normalScale = new THREE.Vector2(normalStrength, normalStrength);
      }
    }
    if (pbrKind && !cfg.roughnessMap) {
      const rTex = cloneOptTex(worldTex?.roughness?.[pbrKind], rx, ry);
      if (rTex) cfg.roughnessMap = rTex;
    }
    return tracker.mat(new THREE.MeshStandardMaterial(cfg));
  }

  // 通用辅助：自建程序化 CanvasTexture 并注册至 tracker
  function makeCanvasTex(w, h, drawFn, { srgb = true } = {}) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    drawFn(cv.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if (srgb && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 安全读取 GPT 定制艺术纹理（异步 WebP 就绪前 isFallback 为 true，因此只要已注册有效 url 即采用并在加载后原地热升级；共享纹理绝不入 tracker.tex）
  function resolveArtTex(key, fallbackTex) {
    if (worldTex) {
      const t = typeof worldTex.heraldryTexture === 'function'
        ? worldTex.heraldryTexture(key)
        : (typeof worldTex.artTexture === 'function' ? worldTex.artTexture(key) : null);
      if (t && t.userData && t.userData.url) {
        return t;
      }
    }
    return fallbackTex;
  }

  // 确定性伪随机（保证每次进入场景布景精致一致）
  let rngSeed = 80421;
  const rnd = () => {
    rngSeed = (rngSeed * 16807) % 2147483647;
    return (rngSeed - 1) / 2147483646;
  };

  // 动态对象收集器
  const animWindows = [];
  const animCurtains = [];
  const animFoliageClusters = [];
  const animTrees = [];
  const animLamps = [];
  const animLanterns = [];
  const animShafts = [];
  const animSailboats = [];
  const markers = [];

  // =========================================================================
  // PASS 1 · 精制（Architecture & Spatial Composition）
  // 地形、欧式石砌运河堤岸、青石板溪街、澄岚清溪、木拱桥、滨水半木商屋群、港口帆船与远山
  // =========================================================================

  // 1.1 街北陆地草坡基底（严格裁剪至 z ∈ [-14.0, 3.12]，挂接真实无缝草地/苔石漫反射与法线贴图！）
  const baseGroundCanvas = document.createElement('canvas');
  baseGroundCanvas.width = 256;
  baseGroundCanvas.height = 256;
  {
    const gc = baseGroundCanvas.getContext('2d');
    gc.fillStyle = '#48633e';
    gc.fillRect(0, 0, 256, 256);
    let gs = 60217;
    const gr = () => { gs = (gs * 16807) % 2147483647; return (gs - 1) / 2147483646; };
    const drawWrap = (x, y, fn) => {
      for (const ox of [-256, 0, 256]) {
        for (const oy of [-256, 0, 256]) {
          fn(x + ox, y + oy);
        }
      }
    };
    // 斑驳草甸沃土与青苔柔和底色团块（无缝循环平铺）
    for (let i = 0; i < 68; i++) {
      const cx = gr() * 256;
      const cy = gr() * 256;
      const rad = 14 + gr() * 26;
      const pick = i % 4;
      const col = pick === 0
        ? 'rgba(54, 78, 45, 0.34)'
        : pick === 1
          ? 'rgba(92, 118, 66, 0.28)'
          : pick === 2
            ? 'rgba(84, 76, 56, 0.22)'
            : 'rgba(66, 96, 54, 0.28)';
      drawWrap(cx, cy, (wx, wy) => {
        const rg = gc.createRadialGradient(wx, wy, 2, wx, wy, rad);
        rg.addColorStop(0, col);
        rg.addColorStop(1, 'rgba(68, 94, 56, 0)');
        gc.fillStyle = rg;
        gc.beginPath();
        gc.arc(wx, wy, rad, 0, Math.PI * 2);
        gc.fill();
      });
    }
    // 零星嵌入式青石小卵石点缀草坡肌理
    for (let i = 0; i < 24; i++) {
      const px = gr() * 256;
      const py = gr() * 256;
      const rx = 3.5 + gr() * 5.0;
      const ry = 2.4 + gr() * 3.5;
      const rot = gr() * Math.PI;
      const shade = 108 + Math.floor(gr() * 26);
      drawWrap(px, py, (wx, wy) => {
        gc.save();
        gc.translate(wx, wy);
        gc.rotate(rot);
        gc.fillStyle = `rgba(${shade - 6}, ${shade}, ${shade + 6}, 0.42)`;
        gc.beginPath();
        gc.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        gc.fill();
        gc.restore();
      });
    }
    // 细腻自然草叶短笔触
    for (let i = 0; i < 420; i++) {
      const bx = gr() * 256;
      const by = gr() * 256;
      const len = 5 + gr() * 9;
      const ang = -Math.PI * 0.5 + (gr() - 0.5) * 1.1;
      gc.strokeStyle = i % 3 === 0
        ? 'rgba(130, 158, 86, 0.36)'
        : i % 2 === 0
          ? 'rgba(46, 72, 38, 0.40)'
          : 'rgba(94, 126, 68, 0.34)';
      gc.lineWidth = 1.2 + gr() * 0.8;
      drawWrap(bx, by, (wx, wy) => {
        gc.beginPath();
        gc.moveTo(wx, wy);
        gc.lineTo(wx + Math.cos(ang) * len, wy + Math.sin(ang) * len);
        gc.stroke();
      });
    }
  }
  const baseGroundTex = new THREE.CanvasTexture(baseGroundCanvas);
  baseGroundTex.wrapS = THREE.RepeatWrapping;
  baseGroundTex.wrapT = THREE.RepeatWrapping;
  baseGroundTex.repeat.set(22, 4.2);
  if ('SRGBColorSpace' in THREE) baseGroundTex.colorSpace = THREE.SRGBColorSpace;
  baseGroundTex.anisotropy = 4;
  baseGroundTex.needsUpdate = true;
  tracker.tex(baseGroundTex);
  const baseGroundNorm = createSobelNormalTex(baseGroundCanvas, 1.8, 22, 4.2);

  const baseGroundMat = makePbrMat({
    color: 0xd4dec8,
    map: baseGroundTex,
    ...(baseGroundNorm ? { normalMap: baseGroundNorm, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
    roughness: 0.94,
    metalness: 0.02,
  }, 'plaster', 16, 4, 0.25);
  const baseGround = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(98, 17.12)), baseGroundMat);
  baseGround.name = 'chenglan_base_ground';
  baseGround.rotation.x = -Math.PI * 0.5;
  baseGround.position.set(0, -0.05, -5.44);
  baseGround.receiveShadow = true;
  root.add(baseGround);

  // 1.2 青石板主街（Ultra-3A 精修：512×512 无缝错缝青石板漫反射 + 高对比 Sobel 法线 + 颗粒粗糙度微差图，
  // 深凹砂浆 AO + 哑光粗粒干石 0.74–0.92 + 阴角潮润边缘 0.50–0.64 鲜明分层，零平泥塑料感！）
  const cobbleSrc = worldTex?.wetCobble?.();
  const streetWetRough = cloneOptTex(cobbleSrc?.roughnessMap || worldTex?.roughness?.cobble, 16, 2.2);

  const streetStoneCanvas = document.createElement('canvas');
  streetStoneCanvas.width = 512;
  streetStoneCanvas.height = 512;
  const streetRoughCanvas = document.createElement('canvas');
  streetRoughCanvas.width = 512;
  streetRoughCanvas.height = 512;
  {
    const sc = streetStoneCanvas.getContext('2d');
    const rc = streetRoughCanvas.getContext('2d');
    // 深邃凹陷砂浆石缝 AO 底色 (#161b22) + 石缝极致哑光粗糙度 (0.98)
    sc.fillStyle = '#161b22';
    sc.fillRect(0, 0, 512, 512);
    rc.fillStyle = 'rgb(250,250,250)';
    rc.fillRect(0, 0, 512, 512);

    let ss = 61729;
    const sr = () => { ss = (ss * 16807) % 2147483647; return (ss - 1) / 2147483646; };
    const rows = 8;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y0 = Math.round(r * rh);
      const h = Math.round(rh);
      // 生成无缝水平循环的错缝石块宽度队列（总和精确 = 512，彻底消除拼缝竖线）
      const widths = [];
      let sumW = 0;
      while (sumW < 512) {
        const rem = 512 - sumW;
        if (rem <= 118) {
          widths.push(rem);
          sumW = 512;
        } else {
          const bw = Math.min(rem - 64, 66 + Math.floor(sr() * 52));
          widths.push(bw);
          sumW += bw;
        }
      }
      const rowShift = ((r % 2) * 38 + Math.floor(sr() * 22)) % 512;
      let cursor = -rowShift;
      for (let bi = 0; bi < widths.length; bi++) {
        const bw = widths[bi];
        const gap = 4;
        const w = Math.max(12, bw - gap * 2);
        const bh = h - gap * 2;

        // 单块青石板 4 档港口矿石色差（暖砂灰岩 / 雪瓷青石 / 潮青海岩 / 微赭古石，严格钳制 <= 214 绝不过曝）
        const tone = 144 + Math.round((sr() - 0.5) * 62);
        const stoneTintPick = (r * 7 + bi * 3) % 4;
        const cool = Math.round((sr() - 0.30) * 26) + (stoneTintPick === 1 ? 10 : stoneTintPick === 2 ? 6 : -4);
        const warm = Math.round((sr() - 0.48) * 18) + (stoneTintPick === 0 ? 12 : stoneTintPick === 3 ? 16 : -4);
        const rC = Math.max(76, Math.min(212, tone + warm - Math.round(cool * 0.25)));
        const gC = Math.max(82, Math.min(214, tone + (stoneTintPick === 2 ? 5 : 2)));
        const bC = Math.max(88, Math.min(220, tone + cool + (stoneTintPick === 0 ? -2 : 7)));

        // 哑光粗粒干石粗糙度分层：磨润石心 0.74–0.83 (189..212)，手凿粗粒石边 0.85–0.92 (217..235)
        const blockRough = Math.round(189 + sr() * 24);
        const edgeRough = Math.min(235, Math.max(217, blockRough + 24));
        const hasDampCorner = sr() < 0.30;
        const dampSideRight = sr() < 0.5;
        const hasCrack = sr() < 0.28;
        const crackU = 0.22 + sr() * 0.56;
        const crackMidDx = (sr() - 0.5) * 10;
        const crackEndDx = (sr() - 0.5) * 16;

        // 预抽每块石砖的凿痕与矿物砂砾粒子（确保跨边界无缝复绘 100% 一致）
        const flecks = [];
        for (let k = 0; k < 26; k++) {
          flecks.push({
            fx: 3 + sr() * Math.max(2, w - 10),
            fy: 3 + sr() * Math.max(2, bh - 8),
            fw: 2.5 + sr() * 12,
            fh: 1.4 + sr() * 4.2,
            light: k % 3 === 0,
            rDot: k % 2 === 0 ? Math.max(188, blockRough - 10) : Math.min(242, edgeRough + 6),
          });
        }
        const grits = [];
        for (let g = 0; g < 34; g++) {
          grits.push({
            gx: 2 + sr() * Math.max(2, w - 4),
            gy: 2 + sr() * Math.max(2, bh - 4),
            gs: 1.1 + sr() * 2.2,
            light: g % 2 === 0,
            rGr: g % 2 === 0 ? Math.max(188, blockRough - 12) : Math.min(244, edgeRough + 8),
          });
        }

        const drawStoneAt = (xOff) => {
          const bx = cursor + xOff + gap;
          const by = y0 + gap;
          if (bx + w < -16 || bx > 528) return;

          // 外围深凹砂浆 AO 压边（强化石砖立体嵌入感）
          sc.fillStyle = 'rgba(10, 14, 20, 0.72)';
          sc.fillRect(bx - 2, by - 2, w + 4, bh + 4);

          const bg = sc.createLinearGradient(bx, by, bx + w * 0.25, by + bh);
          bg.addColorStop(0.0, `rgb(${Math.min(220, rC + 10)}, ${Math.min(222, gC + 10)}, ${Math.min(226, bC + 10)})`);
          bg.addColorStop(0.55, `rgb(${rC}, ${gC}, ${bC})`);
          bg.addColorStop(1.0, `rgb(${Math.max(58, rC - 18)}, ${Math.max(60, gC - 18)}, ${Math.max(66, bC - 16)})`);
          sc.fillStyle = bg;
          sc.fillRect(bx, by, w, bh);

          // 干石粗糙度底层（外缘手凿哑光 0.85..0.92，中腹粗粒干石 0.74..0.83）
          rc.fillStyle = `rgb(${edgeRough}, ${edgeRough}, ${edgeRough})`;
          rc.fillRect(bx, by, w, bh);
          rc.fillStyle = `rgb(${blockRough}, ${blockRough}, ${blockRough})`;
          rc.fillRect(bx + 5, by + 4, Math.max(4, w - 10), Math.max(4, bh - 8));

          // 凿痕矿斑、微凹凸砂砾与石英颗粒（同步映射漫反射 + 粗糙度微差）
          for (let k = 0; k < flecks.length; k++) {
            const fl = flecks[k];
            sc.fillStyle = fl.light ? 'rgba(236,243,252,0.18)' : 'rgba(16,22,30,0.22)';
            sc.fillRect(bx + fl.fx, by + fl.fy, fl.fw, fl.fh);
            rc.fillStyle = `rgb(${fl.rDot},${fl.rDot},${fl.rDot})`;
            rc.fillRect(bx + fl.fx, by + fl.fy, fl.fw, fl.fh);
          }
          for (let g = 0; g < grits.length; g++) {
            const gr = grits[g];
            sc.fillStyle = gr.light ? 'rgba(228,236,246,0.16)' : 'rgba(18,24,32,0.25)';
            sc.fillRect(bx + gr.gx, by + gr.gy, gr.gs, gr.gs);
            rc.fillStyle = `rgb(${gr.rGr},${gr.rGr},${gr.rGr})`;
            rc.fillRect(bx + gr.gx, by + gr.gy, gr.gs, gr.gs);
          }

          // 极细自然岩石微裂纹（同步加深法线与高哑光缝槽）
          if (hasCrack) {
            const cx0 = bx + w * crackU;
            sc.strokeStyle = 'rgba(16, 20, 26, 0.44)';
            sc.lineWidth = 1.25;
            sc.beginPath();
            sc.moveTo(cx0, by + 2);
            sc.lineTo(cx0 + crackMidDx, by + bh * 0.52);
            sc.lineTo(cx0 + crackEndDx, by + bh - 2);
            sc.stroke();
            rc.strokeStyle = 'rgb(246,246,246)';
            rc.lineWidth = 1.6;
            rc.beginPath();
            rc.moveTo(cx0, by + 2);
            rc.lineTo(cx0 + crackMidDx, by + bh * 0.52);
            rc.lineTo(cx0 + crackEndDx, by + bh - 2);
            rc.stroke();
          }

          // 受光手凿斜边高光 & 底/右侧深邃凹缝 AO 压影
          sc.fillStyle = 'rgba(238,244,252,0.25)';
          sc.fillRect(bx + 1, by + 1, w - 2, 3);
          sc.fillRect(bx + 1, by + 1, 2, bh - 2);
          sc.fillStyle = 'rgba(10,14,20,0.54)';
          sc.fillRect(bx + 1, by + bh - 3, w - 2, 3);
          sc.fillRect(bx + w - 3, by + 1, 2, bh - 2);

          // 溪风阴角微潮润石缝边缘（深青微润低粗糙度 0.52..0.64，与 0.74..0.92 干石面拉开材质反差！）
          if (hasDampCorner) {
            const dx = dampSideRight ? bx + w - 4 : bx + 4;
            const dy = by + bh - 2;
            const mg = sc.createRadialGradient(dx, dy, 1, dx, dy, 15);
            mg.addColorStop(0.0, 'rgba(42, 66, 52, 0.34)');
            mg.addColorStop(0.55, 'rgba(30, 44, 52, 0.22)');
            mg.addColorStop(1.0, 'rgba(30, 44, 52, 0)');
            sc.fillStyle = mg;
            sc.fillRect(dx - 15, dy - 15, 30, 22);

            const drg = rc.createRadialGradient(dx, dy, 1, dx, dy, 14);
            drg.addColorStop(0.0, 'rgba(134, 134, 134, 0.85)');
            drg.addColorStop(0.60, 'rgba(162, 162, 162, 0.55)');
            drg.addColorStop(1.0, 'rgba(204, 204, 204, 0)');
            rc.fillStyle = drg;
            rc.fillRect(dx - 14, dy - 14, 28, 20);
          }
        };

        drawStoneAt(0);
        if (cursor < 0) drawStoneAt(512);
        if (cursor + bw > 512) drawStoneAt(-512);
        cursor += bw;
      }
    }
  }
  const streetMap = new THREE.CanvasTexture(streetStoneCanvas);
  streetMap.wrapS = THREE.RepeatWrapping;
  streetMap.wrapT = THREE.RepeatWrapping;
  streetMap.repeat.set(16, 2.0);
  if ('SRGBColorSpace' in THREE) streetMap.colorSpace = THREE.SRGBColorSpace;
  streetMap.anisotropy = 4;
  streetMap.needsUpdate = true;
  tracker.tex(streetMap);

  const streetNorm = createSobelNormalTex(streetStoneCanvas, 4.2, 16, 2.0);

  const streetDryRough = new THREE.CanvasTexture(streetRoughCanvas);
  streetDryRough.wrapS = THREE.RepeatWrapping;
  streetDryRough.wrapT = THREE.RepeatWrapping;
  streetDryRough.repeat.set(16, 2.0);
  if ('NoColorSpace' in THREE) streetDryRough.colorSpace = THREE.NoColorSpace;
  streetDryRough.anisotropy = 4;
  streetDryRough.needsUpdate = true;
  tracker.tex(streetDryRough);

  const streetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcfcdd0,
    map: streetMap,
    ...(streetNorm ? { normalMap: streetNorm, normalScale: new THREE.Vector2(1.22, 1.22) } : {}),
    roughnessMap: streetDryRough, // 晴天挂专属干爽石板粗糙度微差图（干石 0.74–0.92 / 凹缝 AO 0.98 / 阴角微潮 0.52–0.64，零泥塑感！）
    roughness: 1.0,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));
  const mainStreet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 0.12, 6.4)), streetMat);
  mainStreet.name = 'chenglan_main_street';
  mainStreet.position.set(0, -0.05, -0.05);
  mainStreet.receiveShadow = true;
  root.add(mainStreet);

  // 1.2b 桥头与放船码头广场拼花花岗岩地砖 PBR（512×512 独立每砖色差 + 深缝 AO + Sobel 法线 + 粗糙度微差，晴天干爽哑光、雨天同步湿润反光，严避 Z-fighting）
  const pierPlazaCanvas = document.createElement('canvas');
  pierPlazaCanvas.width = 512;
  pierPlazaCanvas.height = 512;
  const pierPlazaRoughCanvas = document.createElement('canvas');
  pierPlazaRoughCanvas.width = 512;
  pierPlazaRoughCanvas.height = 512;
  {
    const pc = pierPlazaCanvas.getContext('2d');
    const prc = pierPlazaRoughCanvas.getContext('2d');
    pc.fillStyle = '#141920';
    pc.fillRect(0, 0, 512, 512);
    prc.fillStyle = 'rgb(252,252,252)';
    prc.fillRect(0, 0, 512, 512);
    let ps = 74913;
    const pr = () => { ps = (ps * 16807) % 2147483647; return (ps - 1) / 2147483646; };
    const cols = 8;
    const rows = 8;
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = Math.round(c * cw + shift) + 3;
        const by = Math.round(r * rh) + 3;
        const bw = Math.round(cw) - 6;
        const bh = Math.round(rh) - 6;
        const isBorderBand = r === 0 || r === rows - 1;
        const base = (isBorderBand ? 154 : 146) + Math.round((pr() - 0.5) * 46);
        const warm = Math.round((pr() - 0.42) * 20) + (isBorderBand ? 8 : 0);
        const cool = Math.round((pr() - 0.35) * 22);
        const rV = Math.max(82, Math.min(208, base + warm));
        const gV = Math.max(86, Math.min(210, base + 3));
        const bV = Math.max(92, Math.min(216, base + cool + 6));
        const rMid = Math.round(192 + pr() * 26); // 0.75..0.85
        const rRim = Math.min(238, rMid + 20);    // 0.84..0.93

        pc.fillStyle = 'rgba(10, 14, 20, 0.76)';
        pc.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
        const bg = pc.createLinearGradient(bx, by, bx + bw * 0.35, by + bh);
        bg.addColorStop(0.0, `rgb(${Math.min(216, rV + 10)}, ${Math.min(218, gV + 10)}, ${Math.min(222, bV + 10)})`);
        bg.addColorStop(0.55, `rgb(${rV}, ${gV}, ${bV})`);
        bg.addColorStop(1.0, `rgb(${Math.max(58, rV - 20)}, ${Math.max(60, gV - 20)}, ${Math.max(66, bV - 18)})`);
        pc.fillStyle = bg;
        pc.fillRect(bx, by, bw, bh);

        prc.fillStyle = `rgb(${rRim},${rRim},${rRim})`;
        prc.fillRect(bx, by, bw, bh);
        prc.fillStyle = `rgb(${rMid},${rMid},${rMid})`;
        prc.fillRect(bx + 4, by + 4, Math.max(4, bw - 8), Math.max(4, bh - 8));

        // 细凿矿斑与石英微粒
        for (let k = 0; k < 14; k++) {
          const fx = bx + 3 + pr() * Math.max(2, bw - 6);
          const fy = by + 3 + pr() * Math.max(2, bh - 6);
          pc.fillStyle = k % 2 === 0 ? 'rgba(238,244,252,0.17)' : 'rgba(14,20,28,0.24)';
          pc.fillRect(fx, fy, 1.8 + pr() * 4.2, 1.4 + pr() * 2.4);
        }
        // 受光手凿倒角边与底/右深凹缝 AO
        pc.fillStyle = 'rgba(240,246,254,0.26)';
        pc.fillRect(bx + 1, by + 1, bw - 2, 2.5);
        pc.fillRect(bx + 1, by + 1, 2, bh - 2);
        pc.fillStyle = 'rgba(10,14,20,0.58)';
        pc.fillRect(bx + 1, by + bh - 3, bw - 2, 3);
        pc.fillRect(bx + bw - 3, by + 1, 2, bh - 2);
      }
    }
  }
  const pierPlazaMap = new THREE.CanvasTexture(pierPlazaCanvas);
  pierPlazaMap.wrapS = THREE.RepeatWrapping;
  pierPlazaMap.wrapT = THREE.RepeatWrapping;
  pierPlazaMap.repeat.set(3.4, 1.15);
  if ('SRGBColorSpace' in THREE) pierPlazaMap.colorSpace = THREE.SRGBColorSpace;
  pierPlazaMap.anisotropy = 4;
  pierPlazaMap.needsUpdate = true;
  tracker.tex(pierPlazaMap);
  const pierPlazaNorm = createSobelNormalTex(pierPlazaCanvas, 4.4, 3.4, 1.15);
  const pierPlazaDryRough = new THREE.CanvasTexture(pierPlazaRoughCanvas);
  pierPlazaDryRough.wrapS = THREE.RepeatWrapping;
  pierPlazaDryRough.wrapT = THREE.RepeatWrapping;
  pierPlazaDryRough.repeat.set(3.4, 1.15);
  if ('NoColorSpace' in THREE) pierPlazaDryRough.colorSpace = THREE.NoColorSpace;
  pierPlazaDryRough.anisotropy = 4;
  pierPlazaDryRough.needsUpdate = true;
  tracker.tex(pierPlazaDryRough);
  const pierPlazaWetRough = cloneOptTex(cobbleSrc?.roughnessMap || worldTex?.roughness?.cobble, 3.4, 1.15);

  const pierPlazaMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4d6da,
    map: pierPlazaMap,
    ...(pierPlazaNorm ? { normalMap: pierPlazaNorm, normalScale: new THREE.Vector2(1.24, 1.24) } : {}),
    roughnessMap: pierPlazaDryRough,
    roughness: 1.0,
    metalness: 0.02,
    envMapIntensity: 0.24,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const pierPlazaGeo = tracker.geo(new THREE.PlaneGeometry(7.6, 2.28));
  pierPlazaGeo.rotateX(-Math.PI * 0.5);
  const pierPlazaMesh = new THREE.Mesh(pierPlazaGeo, pierPlazaMat);
  pierPlazaMesh.name = 'chenglan_pier_plaza_paving';
  pierPlazaMesh.position.set(0.55, 0.013, 1.84); // 严格位于 mainStreet (0.010) 之上且低于阴影 (0.020) / 光池 (0.022) / 雨天水洼 (0.026)
  pierPlazaMesh.receiveShadow = true;
  root.add(pierPlazaMesh);

  // P1-2：显式接管场景湿地面反光层（阻断引擎自动挂载默认 waterfront 露水反光层），晴天强制 visible = false / wetness = 0，雨天再自然启用
  let streetWetStateIsRain = false;
  let controlledWetOverlay = null;
  let origWetOverlayUpdate = null;
  if (typeof H.createWetGroundSheenOverlay === 'function') {
    controlledWetOverlay = H.createWetGroundSheenOverlay(tracker, {
      width: 58,
      depth: 7.4,
      y: 0.018,
      centerX: 0,
      centerZ: 0.0,
      waterfront: false,
      alwaysWet: false,
      baseWetness: 0.0,
      seed: 804,
    });
    if (controlledWetOverlay) {
      controlledWetOverlay.name = 'chenglan_weather_wet_ground_overlay';
      controlledWetOverlay.userData = controlledWetOverlay.userData || {};
      controlledWetOverlay.userData.isWetGroundOverlay = true;
      controlledWetOverlay.userData.isWetGroundSheenOverlay = true;
      origWetOverlayUpdate = typeof controlledWetOverlay.update === 'function'
        ? controlledWetOverlay.update.bind(controlledWetOverlay)
        : null;
      if (typeof controlledWetOverlay.setWetness === 'function') controlledWetOverlay.setWetness(0);
      controlledWetOverlay.visible = false;
      if (controlledWetOverlay.mesh) controlledWetOverlay.mesh.visible = false;
      root.add(controlledWetOverlay);
    }
  }
  const wetOverlaySafeEnv = {};
  function syncStreetWeatherWetness(elapsed, env) {
    const e = env && typeof env === 'object' ? env : {};
    const weatherStr = String(e.weather || 'clear').toLowerCase();
    const rain = Number.isFinite(Number(e.rainIntensity)) ? Math.max(0, Number(e.rainIntensity)) : 0;
    const isClear = weatherStr === 'clear' || rain <= 0.02;

    if (isClear) {
      if (controlledWetOverlay) {
        if (typeof controlledWetOverlay.setWetness === 'function') controlledWetOverlay.setWetness(0);
        controlledWetOverlay.visible = false;
        if (controlledWetOverlay.mesh) controlledWetOverlay.mesh.visible = false;
      }
      streetMat.roughness = 1.0;
      streetMat.metalness = 0.02;
      streetMat.envMapIntensity = 0.25;
      pierPlazaMat.roughness = 1.0;
      pierPlazaMat.metalness = 0.02;
      pierPlazaMat.envMapIntensity = 0.25;
      if (streetWetStateIsRain) {
        streetWetStateIsRain = false;
        streetMat.roughnessMap = streetDryRough;
        streetMat.needsUpdate = true;
        pierPlazaMat.roughnessMap = pierPlazaDryRough;
        pierPlazaMat.needsUpdate = true;
      }
    } else {
      const rClamped = Math.min(1, rain);
      if (controlledWetOverlay && origWetOverlayUpdate) {
        if (typeof controlledWetOverlay.setWetness === 'function') controlledWetOverlay.setWetness(null);
        Object.assign(wetOverlaySafeEnv, e, { waterfront: false, isWaterfront: false });
        origWetOverlayUpdate(elapsed, wetOverlaySafeEnv);
        const showWet = controlledWetOverlay.mesh ? Boolean(controlledWetOverlay.mesh.visible) : rClamped > 0.02;
        controlledWetOverlay.visible = showWet;
      }
      const wetRoughVal = THREE.MathUtils.lerp(0.86, 0.36, rClamped);
      const wetMetalVal = THREE.MathUtils.lerp(0.02, 0.06, rClamped);
      const wetEnvVal = THREE.MathUtils.lerp(0.25, 0.74, rClamped);
      streetMat.roughness = wetRoughVal;
      streetMat.metalness = wetMetalVal;
      streetMat.envMapIntensity = wetEnvVal;
      pierPlazaMat.roughness = wetRoughVal;
      pierPlazaMat.metalness = wetMetalVal;
      pierPlazaMat.envMapIntensity = wetEnvVal;
      if (!streetWetStateIsRain && streetWetRough) {
        streetWetStateIsRain = true;
        streetMat.roughnessMap = streetWetRough;
        streetMat.needsUpdate = true;
        if (pierPlazaWetRough) {
          pierPlazaMat.roughnessMap = pierPlazaWetRough;
          pierPlazaMat.needsUpdate = true;
        }
      }
    }
  }
  if (controlledWetOverlay) {
    controlledWetOverlay.update = syncStreetWeatherWetness;
    controlledWetOverlay.userData.update = syncStreetWeatherWetness;
  }

  // 石砌路缘与运河石砌堤岸驳墙（512×512 高精灰岩砌块漫反射 + Sobel 法线 + 专属粗糙度微差图 + 世界米制 UV 映射，凸显层次石缝与块面粗糙差异！）
  function scaleBoxUvs(geo, sx, sy, sz, tileU = 1.8, tileV = 1.4) {
    const uv = geo.attributes.uv;
    const norm = geo.attributes.normal;
    if (!uv || !norm) return geo;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      const u = uv.getX(i);
      const v = uv.getY(i);
      if (ny > 0.5) {
        uv.setXY(i, u * (sx / tileU), v * (sz / tileV));
      } else if (nx > 0.5) {
        uv.setXY(i, u * (sz / tileU), v * (sy / tileV));
      } else {
        uv.setXY(i, u * (sx / tileU), v * (sy / tileV));
      }
    }
    uv.needsUpdate = true;
    return geo;
  }

  const limestoneQuayCanvas = document.createElement('canvas');
  limestoneQuayCanvas.width = 512;
  limestoneQuayCanvas.height = 512;
  const limestoneRoughCanvas = document.createElement('canvas');
  limestoneRoughCanvas.width = 512;
  limestoneRoughCanvas.height = 512;
  {
    const lc = limestoneQuayCanvas.getContext('2d');
    const lrc = limestoneRoughCanvas.getContext('2d');
    // 深凹砂浆石缝 AO 底色 (#181e26) + 极致哑光砂浆 (0.98)
    lc.fillStyle = '#181e26';
    lc.fillRect(0, 0, 512, 512);
    lrc.fillStyle = 'rgb(250,250,250)';
    lrc.fillRect(0, 0, 512, 512);
    let ls = 33819;
    const lr = () => { ls = (ls * 16807) % 2147483647; return (ls - 1) / 2147483646; };
    const rows = 6;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const wetTint = r >= 4 ? 0.74 : r === 3 ? 0.89 : 1.0;
      const y0 = Math.round(r * rh);
      const bhFull = Math.round(rh);
      const widths = [];
      let sumW = 0;
      while (sumW < 512) {
        const rem = 512 - sumW;
        if (rem <= 156) {
          widths.push(rem);
          sumW = 512;
        } else {
          const bw = Math.min(rem - 86, 94 + Math.floor(lr() * 64));
          widths.push(bw);
          sumW += bw;
        }
      }
      const rowShift = ((r % 2) * 58 + Math.floor(lr() * 20)) % 512;
      let cursor = -rowShift;
      for (let bi = 0; bi < widths.length; bi++) {
        const bw = widths[bi];
        const w = Math.max(16, bw - 8);
        const h = bhFull - 8;
        const base = Math.round((156 + (lr() - 0.5) * 48) * wetTint);
        const warm = Math.round((lr() - 0.35) * 18);

        // 干湿分层粗糙度：上部手凿干灰岩 0.76–0.92 (194..235)，中层潮润过渡 0.62–0.76 (158..194)，水际浸湿 0.42–0.58 (108..148)
        const rBase = r >= 4
          ? Math.round(108 + lr() * 38)
          : r === 3
            ? Math.round(158 + lr() * 34)
            : Math.round(194 + lr() * 30);
        const rRim = r >= 4 ? Math.min(182, rBase + 22) : Math.min(238, rBase + 22);

        const flecks = [];
        for (let k = 0; k < 26; k++) {
          flecks.push({
            fx: 5 + lr() * Math.max(2, w - 14),
            fy: 5 + lr() * Math.max(2, h - 12),
            fw: 4 + lr() * 16,
            fh: 2.2 + lr() * 5.2,
            light: k % 2 === 0,
            rd: k % 2 === 0 ? Math.max(r >= 4 ? 96 : 188, rBase - 14) : Math.min(246, rRim + 10),
          });
        }
        const grits = [];
        for (let g = 0; g < 28; g++) {
          grits.push({
            gx: 3 + lr() * Math.max(2, w - 6),
            gy: 3 + lr() * Math.max(2, h - 6),
            gs: 1.3 + lr() * 2.4,
            light: g % 2 === 0,
            rGr: g % 2 === 0 ? Math.max(r >= 4 ? 98 : 188, rBase - 12) : Math.min(246, rRim + 10),
          });
        }

        const drawBlock = (xOff) => {
          const bx = cursor + xOff + 4;
          const by = y0 + 4;
          if (bx + w < -16 || bx > 528) return;

          lc.fillStyle = 'rgba(10, 14, 20, 0.72)';
          lc.fillRect(bx - 2, by - 2, w + 4, h + 4);

          const gCol = lc.createLinearGradient(bx, by, bx, by + h);
          gCol.addColorStop(0.0, `rgb(${Math.min(220, base + warm + 10)}, ${Math.min(222, base + 10)}, ${Math.min(226, base - warm + 12)})`);
          gCol.addColorStop(0.55, `rgb(${Math.min(212, base + warm)}, ${Math.min(214, base + 2)}, ${Math.min(218, base - warm + 5)})`);
          gCol.addColorStop(1.0, `rgb(${Math.max(46, base + warm - 20)}, ${Math.max(48, base - 16)}, ${Math.max(54, base - warm - 12)})`);
          lc.fillStyle = gCol;
          lc.fillRect(bx, by, w, h);

          lrc.fillStyle = `rgb(${rRim}, ${rRim}, ${rRim})`;
          lrc.fillRect(bx, by, w, h);
          lrc.fillStyle = `rgb(${rBase}, ${rBase}, ${rBase})`;
          lrc.fillRect(bx + 6, by + 5, Math.max(4, w - 12), Math.max(4, h - 10));

          for (let k = 0; k < flecks.length; k++) {
            const fl = flecks[k];
            lc.fillStyle = fl.light ? 'rgba(234,242,248,0.17)' : 'rgba(16,22,30,0.25)';
            lc.fillRect(bx + fl.fx, by + fl.fy, fl.fw, fl.fh);
            lrc.fillStyle = `rgb(${fl.rd},${fl.rd},${fl.rd})`;
            lrc.fillRect(bx + fl.fx, by + fl.fy, fl.fw, fl.fh);
          }
          for (let g = 0; g < grits.length; g++) {
            const gr = grits[g];
            lc.fillStyle = gr.light ? 'rgba(228,236,246,0.16)' : 'rgba(14,20,28,0.26)';
            lc.fillRect(bx + gr.gx, by + gr.gy, gr.gs, gr.gs);
            lrc.fillStyle = `rgb(${gr.rGr},${gr.rGr},${gr.rGr})`;
            lrc.fillRect(bx + gr.gx, by + gr.gy, gr.gs, gr.gs);
          }
          // 上沿受光倒角高光与底/右深凹砂浆压槽
          lc.fillStyle = 'rgba(238,244,252,0.26)';
          lc.fillRect(bx + 2, by + 2, w - 4, 4);
          lc.fillRect(bx + 2, by + 2, 2, h - 4);
          lc.fillStyle = 'rgba(10,16,22,0.56)';
          lc.fillRect(bx + 2, by + h - 5, w - 4, 4);
          lc.fillRect(bx + w - 4, by + 2, 2, h - 4);
        };

        drawBlock(0);
        if (cursor < 0) drawBlock(512);
        if (cursor + bw > 512) drawBlock(-512);
        cursor += bw;
      }
    }
    // 水际潮润青苔与石灰水渍纹理（同步映射水膜低粗糙度与青苔微哑光对比）
    for (let i = 0; i < 64; i++) {
      const mx = lr() * 512;
      const my = 290 + lr() * 222;
      const rad = 16 + lr() * 42;
      const isMoss = i % 3 === 0;
      const mg = lc.createRadialGradient(mx, my, 3, mx, my, rad);
      mg.addColorStop(0, isMoss ? 'rgba(46, 86, 52, 0.42)' : 'rgba(24, 40, 48, 0.36)');
      mg.addColorStop(1, 'rgba(24, 40, 48, 0)');
      lc.fillStyle = mg;
      lc.beginPath();
      lc.arc(mx, my, rad, 0, Math.PI * 2);
      lc.fill();

      const mrg = lrc.createRadialGradient(mx, my, 2, mx, my, rad);
      mrg.addColorStop(0, isMoss ? 'rgba(218, 218, 218, 0.55)' : 'rgba(104, 104, 104, 0.72)');
      mrg.addColorStop(1, 'rgba(150, 150, 150, 0)');
      lrc.fillStyle = mrg;
      lrc.beginPath();
      lrc.arc(mx, my, rad, 0, Math.PI * 2);
      lrc.fill();
    }
  }
  const limestoneQuayTex = new THREE.CanvasTexture(limestoneQuayCanvas);
  limestoneQuayTex.wrapS = THREE.RepeatWrapping;
  limestoneQuayTex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) limestoneQuayTex.colorSpace = THREE.SRGBColorSpace;
  limestoneQuayTex.anisotropy = 4;
  limestoneQuayTex.needsUpdate = true;
  tracker.tex(limestoneQuayTex);
  const limestoneQuayNorm = createSobelNormalTex(limestoneQuayCanvas, 4.2, 1, 1);
  const limestoneQuayRough = new THREE.CanvasTexture(limestoneRoughCanvas);
  limestoneQuayRough.wrapS = THREE.RepeatWrapping;
  limestoneQuayRough.wrapT = THREE.RepeatWrapping;
  if ('NoColorSpace' in THREE) limestoneQuayRough.colorSpace = THREE.NoColorSpace;
  limestoneQuayRough.anisotropy = 4;
  limestoneQuayRough.needsUpdate = true;
  tracker.tex(limestoneQuayRough);

  // 专属手凿规整灰岩条石贴图（供公会石阶、桥头石板引道、春夜石阶与运河花岗岩压顶使用：深凹砂浆 AO + 干石 0.75–0.92 + 阴湿踏沿微差）
  const cutAshlarCanvas = document.createElement('canvas');
  cutAshlarCanvas.width = 512;
  cutAshlarCanvas.height = 512;
  const cutAshlarRoughCanvas = document.createElement('canvas');
  cutAshlarRoughCanvas.width = 512;
  cutAshlarRoughCanvas.height = 512;
  {
    const ac = cutAshlarCanvas.getContext('2d');
    const arc = cutAshlarRoughCanvas.getContext('2d');
    ac.fillStyle = '#151a22';
    ac.fillRect(0, 0, 512, 512);
    arc.fillStyle = 'rgb(250,250,250)';
    arc.fillRect(0, 0, 512, 512);
    let as = 52489;
    const ar = () => { as = (as * 16807) % 2147483647; return (as - 1) / 2147483646; };
    const rows = 6;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y0 = Math.round(r * rh);
      const hFull = Math.round(rh);
      const widths = [];
      let sumW = 0;
      while (sumW < 512) {
        const rem = 512 - sumW;
        if (rem <= 148) {
          widths.push(rem);
          sumW = 512;
        } else {
          const bw = Math.min(rem - 78, 86 + Math.floor(ar() * 58));
          widths.push(bw);
          sumW += bw;
        }
      }
      const rowShift = ((r % 2) * 52 + Math.floor(ar() * 18)) % 512;
      let cursor = -rowShift;
      for (let bi = 0; bi < widths.length; bi++) {
        const bw = widths[bi];
        const w = Math.max(16, bw - 8);
        const h = hFull - 8;
        const base = 158 + Math.round((ar() - 0.5) * 42);
        const warm = Math.round((ar() - 0.42) * 18);
        // 哑光干岩面 0.76–0.86 (194..220)，手凿粗粒倒角边 0.86–0.92 (220..235)
        const rMid = Math.round(194 + ar() * 24);
        const rEdge = Math.min(235, rMid + 20);
        const dampMargin = ar() < 0.26;

        const strokes = [];
        for (let k = 0; k < 28; k++) {
          strokes.push({
            fx: 4 + ar() * Math.max(2, w - 12),
            fy: 4 + ar() * Math.max(2, h - 10),
            fw: 3 + ar() * 14,
            fh: 1.4 + ar() * 4.0,
            light: k % 3 === 0,
            rv: k % 2 === 0 ? Math.max(189, rMid - 10) : Math.min(242, rEdge + 7),
          });
        }
        const grains = [];
        for (let g = 0; g < 30; g++) {
          grains.push({
            gx: 2 + ar() * Math.max(2, w - 4),
            gy: 2 + ar() * Math.max(2, h - 4),
            gs: 1.2 + ar() * 2.1,
            light: g % 2 === 0,
            rv: g % 2 === 0 ? Math.max(189, rMid - 10) : Math.min(244, rEdge + 9),
          });
        }

        const drawAshlar = (xOff) => {
          const bx = cursor + xOff + 4;
          const by = y0 + 4;
          if (bx + w < -16 || bx > 528) return;

          ac.fillStyle = 'rgba(10, 14, 20, 0.74)';
          ac.fillRect(bx - 2, by - 2, w + 4, h + 4);

          const gCol = ac.createLinearGradient(bx, by, bx + w * 0.2, by + h);
          gCol.addColorStop(0.0, `rgb(${Math.min(222, base + warm + 10)}, ${Math.min(224, base + 9)}, ${Math.min(228, base - warm + 11)})`);
          gCol.addColorStop(0.55, `rgb(${Math.min(214, base + warm)}, ${Math.min(216, base + 2)}, ${Math.min(220, base - warm + 5)})`);
          gCol.addColorStop(1.0, `rgb(${Math.max(58, base + warm - 18)}, ${Math.max(60, base - 16)}, ${Math.max(66, base - warm - 12)})`);
          ac.fillStyle = gCol;
          ac.fillRect(bx, by, w, h);

          arc.fillStyle = `rgb(${rEdge}, ${rEdge}, ${rEdge})`;
          arc.fillRect(bx, by, w, h);
          arc.fillStyle = `rgb(${rMid}, ${rMid}, ${rMid})`;
          arc.fillRect(bx + 6, by + 5, Math.max(4, w - 12), Math.max(4, h - 10));

          for (let k = 0; k < strokes.length; k++) {
            const st = strokes[k];
            ac.fillStyle = st.light ? 'rgba(238,244,252,0.18)' : 'rgba(18,24,32,0.22)';
            ac.fillRect(bx + st.fx, by + st.fy, st.fw, st.fh);
            arc.fillStyle = `rgb(${st.rv},${st.rv},${st.rv})`;
            arc.fillRect(bx + st.fx, by + st.fy, st.fw, st.fh);
          }
          for (let g = 0; g < grains.length; g++) {
            const gr = grains[g];
            ac.fillStyle = gr.light ? 'rgba(232,240,248,0.16)' : 'rgba(16,22,30,0.24)';
            ac.fillRect(bx + gr.gx, by + gr.gy, gr.gs, gr.gs);
            arc.fillStyle = `rgb(${gr.rv},${gr.rv},${gr.rv})`;
            arc.fillRect(bx + gr.gx, by + gr.gy, gr.gs, gr.gs);
          }
          // 锐利手凿石棱高光与底/右深缝阴影
          ac.fillStyle = 'rgba(240,246,252,0.27)';
          ac.fillRect(bx + 2, by + 2, w - 4, 3.5);
          ac.fillRect(bx + 2, by + 2, 2.5, h - 4);
          ac.fillStyle = 'rgba(10,14,20,0.56)';
          ac.fillRect(bx + 2, by + h - 4.5, w - 4, 4);
          ac.fillRect(bx + w - 4, by + 2, 2.5, h - 4);

          // 极克制阴湿接缝微润边缘（0.54–0.65，衬托干石面哑光粗粒质感）
          if (dampMargin) {
            const dg = ac.createLinearGradient(bx, by + h - 14, bx, by + h);
            dg.addColorStop(0.0, 'rgba(26, 36, 44, 0)');
            dg.addColorStop(1.0, 'rgba(26, 36, 44, 0.26)');
            ac.fillStyle = dg;
            ac.fillRect(bx + 2, by + h - 14, w - 4, 14);
            const drg = arc.createLinearGradient(bx, by + h - 14, bx, by + h);
            drg.addColorStop(0.0, 'rgba(196, 196, 196, 0)');
            drg.addColorStop(1.0, 'rgba(142, 142, 142, 0.85)');
            arc.fillStyle = drg;
            arc.fillRect(bx + 2, by + h - 14, w - 4, 14);
          }
        };

        drawAshlar(0);
        if (cursor < 0) drawAshlar(512);
        if (cursor + bw > 512) drawAshlar(-512);
        cursor += bw;
      }
    }
  }
  const cutAshlarTex = new THREE.CanvasTexture(cutAshlarCanvas);
  cutAshlarTex.wrapS = THREE.RepeatWrapping;
  cutAshlarTex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) cutAshlarTex.colorSpace = THREE.SRGBColorSpace;
  cutAshlarTex.anisotropy = 4;
  cutAshlarTex.needsUpdate = true;
  tracker.tex(cutAshlarTex);
  const cutAshlarNorm = createSobelNormalTex(cutAshlarCanvas, 4.2, 1, 1);
  const cutAshlarRough = new THREE.CanvasTexture(cutAshlarRoughCanvas);
  cutAshlarRough.wrapS = THREE.RepeatWrapping;
  cutAshlarRough.wrapT = THREE.RepeatWrapping;
  if ('NoColorSpace' in THREE) cutAshlarRough.colorSpace = THREE.NoColorSpace;
  cutAshlarRough.anisotropy = 4;
  cutAshlarRough.needsUpdate = true;
  tracker.tex(cutAshlarRough);

  const guildStepMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4d0c8,
    map: cutAshlarTex,
    ...(cutAshlarNorm ? { normalMap: cutAshlarNorm, normalScale: new THREE.Vector2(1.14, 1.14) } : {}),
    roughnessMap: cutAshlarRough,
    roughness: 1.0,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));

  const limestoneStepTex = cloneTex(limestoneQuayTex, 1, 1);
  const limestoneStepNorm = cloneOptTex(limestoneQuayNorm, 1, 1);
  const limestoneStepRough = cloneOptTex(limestoneQuayRough, 1, 1);
  const limestoneStepMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xcfd5db,
    map: limestoneStepTex,
    ...(limestoneStepNorm ? { normalMap: limestoneStepNorm, normalScale: new THREE.Vector2(1.14, 1.14) } : {}),
    ...(limestoneStepRough ? { roughnessMap: limestoneStepRough } : {}),
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.25,
  }));
  const wetLimestoneStepMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb2bcc4,
    map: limestoneStepTex,
    ...(limestoneStepNorm ? { normalMap: limestoneStepNorm, normalScale: new THREE.Vector2(1.18, 1.18) } : {}),
    ...(limestoneStepRough ? { roughnessMap: limestoneStepRough } : {}),
    roughness: 0.84,
    metalness: 0.04,
    envMapIntensity: 0.34,
  }));

  const quayBankRough = cloneOptTex(limestoneQuayRough, 1, 1);
  const stoneBankMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2bab0,
    map: limestoneQuayTex,
    ...(limestoneQuayNorm ? { normalMap: limestoneQuayNorm, normalScale: new THREE.Vector2(1.18, 1.18) } : {}),
    ...(quayBankRough ? { roughnessMap: quayBankRough } : {}),
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.26,
  }));
  const bluestoneCurbTex = cloneTex(limestoneQuayTex, 1, 1);
  const bluestoneCurbNorm = cloneOptTex(limestoneQuayNorm, 1, 1);
  const curbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbac4ce,
    map: bluestoneCurbTex,
    ...(bluestoneCurbNorm ? { normalMap: bluestoneCurbNorm, normalScale: new THREE.Vector2(1.08, 1.08) } : {}),
    ...(quayBankRough ? { roughnessMap: quayBankRough } : {}),
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.25,
  }));

  // 挂接大厂 3A 物理毛细湿岸着色器（南北灰岩驳岸、下水灰岩台阶与岸际扶壁墩自然变暗 + 水膜反光 + 噪声破边）
  if (typeof H.applyWetShoreShader === 'function') {
    const wetShoreBase = {
      waterY: -0.42,
      above: 0.42,
      below: 0.26,
      darken: 0.48,
      wetRoughness: 0.16,
      mossColor: 0x22403a,
      mossStrength: 0.24,
      noiseAmp: 0.085,
      noiseFreq: 0.72,
    };
    H.applyWetShoreShader(stoneBankMat, Object.assign({ cacheTag: 'chenglan_bank' }, wetShoreBase));
    H.applyWetShoreShader(limestoneStepMat, Object.assign({ cacheTag: 'chenglan_step', above: 0.22, darken: 0.56, noiseAmp: 0.055 }, wetShoreBase));
    H.applyWetShoreShader(wetLimestoneStepMat, Object.assign({ cacheTag: 'chenglan_wetstep', above: 0.22, darken: 0.62, noiseAmp: 0.055 }, wetShoreBase));
    H.applyWetShoreShader(curbMat, Object.assign({ cacheTag: 'chenglan_curb', noiseAmp: 0.075 }, wetShoreBase));
  }
  // ExtrudeGeometry 使用世界米制 UV（0..length），压顶灰岩贴图、法线与粗糙度三通道同源匹配 repeat 0.58×0.85，干爽哑光绝不灰糊！
  const copingGraniteTex = cloneTex(cutAshlarTex, 0.58, 0.85);
  const copingGraniteNorm = cloneOptTex(cutAshlarNorm, 0.58, 0.85);
  const copingGraniteRough = cloneOptTex(cutAshlarRough, 0.58, 0.85);
  const copingGraniteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc8d0d8,
    map: copingGraniteTex,
    ...(copingGraniteNorm ? { normalMap: copingGraniteNorm, normalScale: new THREE.Vector2(1.06, 1.06) } : {}),
    ...(copingGraniteRough ? { roughnessMap: copingGraniteRough } : {}),
    roughness: 1.0,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));
  const darkMortarMat = makePbrMat({
    color: 0x2b323b,
    roughness: 0.98,
    metalness: 0.01,
  }, 'ashlar', 4, 2, 0.42);
  const quayIronMat = makePbrMat({
    color: 0x202630,
    roughness: 0.38,
    metalness: 0.84,
  }, 'iron', 2, 2, 0.42);
  const copperRingMat = makePbrMat({
    color: 0xc27a48,
    roughness: 0.34,
    metalness: 0.86,
  }, 'iron', 2, 2, 0.32);
  const brassFittingsMat = makePbrMat({
    color: 0xd9ad54,
    roughness: 0.28,
    metalness: 0.88,
  }, 'iron', 2, 2, 0.26);

  // 街道北侧倒角石路缘（世界米制 UV）
  const northCurbGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(56, 0.16, 0.34)), 56, 0.16, 0.34, 1.8, 1.0);
  const northCurb = new THREE.Mesh(northCurbGeo, curbMat);
  northCurb.position.set(0, 0.04, -3.25);
  northCurb.receiveShadow = true;
  root.add(northCurb);

  // 溪北岸块石驳墙（左右两段，世界米制灰岩 PBR 块石肌理，中间留出木桥头与放船石埠开口）
  const northBankLGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(36.5, 1.15, 0.55)), 36.5, 1.15, 0.55, 2.0, 1.25);
  const northBankL = new THREE.Mesh(northBankLGeo, stoneBankMat);
  northBankL.position.set(-20.0, -0.45, 3.12);
  northBankL.receiveShadow = true;
  const northBankRGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(34.5, 1.15, 0.55)), 34.5, 1.15, 0.55, 2.0, 1.25);
  const northBankR = new THREE.Mesh(northBankRGeo, stoneBankMat);
  northBankR.position.set(20.9, -0.45, 3.12);
  northBankR.receiveShadow = true;
  root.add(northBankL, northBankR);

  // 欧式运河堤岸倒角花岗灰岩压顶（截面倒角 ExtrudeGeometry + 世界米制灰岩 PBR，顶面精确 y = 0.19 与近景护栏无缝咬合）
  function buildBeveledCoping(length, depth = 0.74, height = 0.17) {
    const halfD = depth * 0.5;
    const bev = 0.055;
    const shp = new THREE.Shape();
    shp.moveTo(-halfD, 0);
    shp.lineTo(halfD, 0);
    shp.lineTo(halfD, height - bev);
    shp.lineTo(halfD - bev, height);
    shp.lineTo(-halfD + bev, height);
    shp.lineTo(-halfD, height - bev);
    shp.closePath();
    const g = tracker.geo(new THREE.ExtrudeGeometry(shp, { depth: length, bevelEnabled: false }));
    g.rotateY(Math.PI * 0.5);
    g.translate(-length * 0.5, 0, 0);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, copingGraniteMat);
    m.receiveShadow = true;
    m.castShadow = true;
    return m;
  }

  const capL = buildBeveledCoping(36.6, 0.74, 0.17);
  capL.position.set(-20.0, 0.02, 3.14);
  const capR = buildBeveledCoping(34.6, 0.74, 0.17);
  capR.position.set(20.9, 0.02, 3.14);
  root.add(capL, capR);

  // 倒角石压顶石缝刻槽 + 护岸块石扶壁墩 + 水际石拱排水涵口
  const copingJointList = [];
  const bankPierList = [];
  const sluiceCoords = [];
  for (let x = -22; x <= 22; x += 1.8) {
    if (x < -2.2 || x > 3.9) copingJointList.push({ x, y: 0.104, z: 3.14 });
    copingJointList.push({ x, y: 0.104, z: 9.46 });
  }
  for (let x = -20; x <= 20; x += 4.2) {
    if (x < -2.6 || x > 4.4) bankPierList.push({ x, y: -0.44, z: 3.43 });
    if (Math.abs(x) > 2.4) bankPierList.push({ x, y: -0.44, z: 9.17 });
  }
  [-15.6, -6.8, 7.6, 15.8].forEach((sx) => {
    sluiceCoords.push({ x: sx, z: 3.41, dir: 1 });
    sluiceCoords.push({ x: sx + 1.2, z: 9.19, dir: -1 });
  });
  const tmpCanalObj = new THREE.Object3D();
  const jointInst = new THREE.InstancedMesh(tracker.geo(new THREE.BoxGeometry(0.022, 0.168, 0.74)), darkMortarMat, copingJointList.length);
  copingJointList.forEach((it, idx) => {
    tmpCanalObj.position.set(it.x, it.y, it.z);
    tmpCanalObj.rotation.set(0, 0, 0);
    tmpCanalObj.scale.set(1, 1, 1);
    tmpCanalObj.updateMatrix();
    jointInst.setMatrixAt(idx, tmpCanalObj.matrix);
  });
  jointInst.instanceMatrix.needsUpdate = true;
  root.add(jointInst);

  // Ultra-3A 精雕运河收分石扶壁墩（斜坡底座 + 顶部倒角滴水帽石，告别平直方盒！）
  const pierProfile = new THREE.Shape();
  pierProfile.moveTo(-0.24, -0.56);
  pierProfile.lineTo(0.24, -0.56);
  pierProfile.lineTo(0.22, -0.26);
  pierProfile.lineTo(0.20, 0.44);
  pierProfile.lineTo(0.245, 0.48);
  pierProfile.lineTo(0.23, 0.56);
  pierProfile.lineTo(-0.23, 0.56);
  pierProfile.lineTo(-0.245, 0.48);
  pierProfile.lineTo(-0.20, 0.44);
  pierProfile.lineTo(-0.22, -0.26);
  pierProfile.closePath();
  const pierGeo = tracker.geo(new THREE.ExtrudeGeometry(pierProfile, {
    depth: 0.17,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  }));
  pierGeo.translate(0, 0, -0.085);
  const pierInst = new THREE.InstancedMesh(pierGeo, curbMat, bankPierList.length);
  bankPierList.forEach((it, idx) => {
    tmpCanalObj.position.set(it.x, it.y, it.z);
    tmpCanalObj.rotation.set(0, 0, 0);
    tmpCanalObj.scale.set(1, 1, 1);
    tmpCanalObj.updateMatrix();
    pierInst.setMatrixAt(idx, tmpCanalObj.matrix);
  });
  pierInst.instanceMatrix.needsUpdate = true;
  root.add(pierInst);

  // 运河水际石拱排水涵口（带黑铁栅条）
  const sluiceDarkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0b151e, roughness: 0.95 }));
  sluiceCoords.forEach(({ x, z, dir }) => {
    const sg = new THREE.Group();
    sg.position.set(x, -0.34, z);
    const archRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.065, 8, 14, Math.PI)), curbMat);
    archRim.position.set(0, 0.04, dir * 0.02);
    const hole = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.24, 14, 0, Math.PI)), sluiceDarkMat);
    hole.position.set(0, 0.04, dir * 0.015);
    if (dir < 0) hole.rotation.y = Math.PI;
    sg.add(archRim, hole);
    [-0.1, 0, 0.1].forEach((bx) => {
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 5)), quayIronMat);
      bar.position.set(bx, 0.14, dir * 0.03);
      sg.add(bar);
    });
    root.add(sg);
  });

  // 亲水洗衣石埠（放流草叶小船灰岩台阶，x: 1.5..3.7，三级倒角 PBR 灰岩踏步直抵水面 + 下级湿润深石）
  const stepCoreGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(2.16, 0.19, 0.52)), 2.16, 0.19, 0.52, 1.4, 0.9);
  const stepTreadGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(2.24, 0.06, 0.58)), 2.24, 0.06, 0.58, 1.4, 0.9);
  for (let s = 0; s < 3; s++) {
    const sMat = s === 2 ? wetLimestoneStepMat : limestoneStepMat;
    const step = new THREE.Mesh(stepCoreGeo, sMat);
    step.position.set(2.55, -0.08 - s * 0.20, 3.15 + s * 0.42);
    step.receiveShadow = true;
    step.castShadow = true;
    const tread = new THREE.Mesh(stepTreadGeo, sMat);
    tread.position.set(2.55, 0.04 - s * 0.20, 3.16 + s * 0.42);
    tread.receiveShadow = true;
    root.add(step, tread);
  }
  const landingSlabGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(2.3, 0.2, 0.72)), 2.3, 0.2, 0.72, 1.4, 0.9);
  const landingSlab = new THREE.Mesh(landingSlabGeo, wetLimestoneStepMat);
  landingSlab.position.set(2.55, -0.5, 4.38);
  landingSlab.receiveShadow = true;
  root.add(landingSlab);

  // P2-3：亲水石阶水面交界处补加 15cm 深（y ∈ [-0.43, -0.28]）湿润压暗毛细水位带（wet waterline band）
  const wetWaterlineTex = makeCanvasTex(256, 64, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    const g = c.createLinearGradient(0, ch, 0, 0);
    g.addColorStop(0.0, 'rgba(14, 28, 32, 0.88)');   // 水面交界深浸润湿石暗带
    g.addColorStop(0.45, 'rgba(20, 38, 40, 0.72)');  // 毛细深青苔湿石过渡
    g.addColorStop(0.76, 'rgba(32, 48, 50, 0.36)');  // 潮润上沿
    g.addColorStop(1.0, 'rgba(32, 48, 50, 0.0)');    // 柔边渐消
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
    // 微细有机毛细水痕与青苔渗斑
    for (let i = 0; i < 48; i++) {
      const wx = (i / 48) * cw;
      const waveH = 12 + Math.sin(i * 0.9) * 5 + Math.cos(i * 2.1) * 3;
      const rg = c.createRadialGradient(wx, ch - waveH * 1.4, 1, wx, ch - waveH * 1.4, 10);
      rg.addColorStop(0, i % 3 === 0 ? 'rgba(24, 52, 40, 0.36)' : 'rgba(12, 22, 26, 0.34)');
      rg.addColorStop(1, 'rgba(12, 22, 26, 0)');
      c.fillStyle = rg;
      c.beginPath();
      c.arc(wx, ch - waveH * 1.4, 10, 0, Math.PI * 2);
      c.fill();
    }
  });
  const wetWaterlineMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: wetWaterlineTex,
    transparent: true,
    opacity: 0.92,
    roughness: 0.18,
    metalness: 0.08,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
  }));
  const stepWaterlineGroup = new THREE.Group();
  stepWaterlineGroup.name = 'chenglan_steps_wet_waterline_band';
  // 第 2 级与第 3 级石阶正面 + 两侧立面 15cm 湿润水位带（覆盖 y ∈ [-0.43, -0.28]）
  const step2FrontBand = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.26, 0.15)), wetWaterlineMat);
  step2FrontBand.position.set(2.55, -0.355, 4.258);
  const step1LowBand = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.26, 0.15)), wetWaterlineMat);
  step1LowBand.position.set(2.55, -0.355, 3.838);
  const landingFrontBand = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.32, 0.15)), wetWaterlineMat);
  landingFrontBand.position.set(2.55, -0.405, 4.748);
  const landingTopDamp = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.28, 0.68)), wetWaterlineMat);
  landingTopDamp.rotation.x = -Math.PI * 0.5;
  landingTopDamp.position.set(2.55, -0.394, 4.38);
  stepWaterlineGroup.add(step2FrontBand, step1LowBand, landingFrontBand, landingTopDamp);
  [-1, 1].forEach((side) => {
    const cheekBand = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.36, 0.15)), wetWaterlineMat);
    cheekBand.rotation.y = side * Math.PI * 0.5;
    cheekBand.position.set(2.55 + side * 1.158, -0.355, 4.06);
    stepWaterlineGroup.add(cheekBand);
  });
  root.add(stepWaterlineGroup);

  // 溪南岸块石护坡、倒角石压顶与青草堤岸（世界米制灰岩 PBR 块石肌理）
  const southBankGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(78, 1.1, 0.6)), 78, 1.1, 0.6, 2.0, 1.25);
  const southBank = new THREE.Mesh(southBankGeo, stoneBankMat);
  southBank.position.set(0, -0.46, 9.5);
  southBank.receiveShadow = true;
  const southCap = buildBeveledCoping(78, 0.76, 0.17);
  southCap.position.set(0, 0.02, 9.46);
  const southGrass = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(82, 0.4, 7.5)), baseGroundMat);
  southGrass.position.set(0, -0.1, 13.4);
  southGrass.receiveShadow = true;
  root.add(southBank, southCap, southGrass);

  // （已移除南北岸重复铁桩与铁链，统一由石砌条石河堤 + near.js 单一干净矮木栏呈现，彻底消除四套资产叠穿！）

  // 运河石壁重型古铜系缆环（南北两岸沿水际均匀铆装，含铜圆盘底座 + U型环扣 + 垂挂大铜环）
  const ringPlateGeo = tracker.geo(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 10));
  ringPlateGeo.rotateX(Math.PI * 0.5);
  const ringEyeGeo = tracker.geo(new THREE.TorusGeometry(0.045, 0.016, 6, 10));
  const mooringRingGeo = tracker.geo(new THREE.TorusGeometry(0.125, 0.024, 8, 18));
  const mooringRingXs = [-18.2, -14.8, -11.4, -8.2, -5.0, 5.2, 8.2, 11.4, 14.8, 18.2];
  mooringRingXs.forEach((rx) => {
    // 北岸铜系缆环
    const ng = new THREE.Group();
    ng.position.set(rx, -0.02, 3.41);
    const np = new THREE.Mesh(ringPlateGeo, quayIronMat);
    const ne = new THREE.Mesh(ringEyeGeo, brassFittingsMat);
    ne.position.set(0, 0.02, 0.045);
    ne.rotation.y = Math.PI * 0.5;
    const nr = new THREE.Mesh(mooringRingGeo, copperRingMat);
    nr.position.set(0, -0.10, 0.065);
    nr.rotation.x = 0.16;
    ng.add(np, ne, nr);
    root.add(ng);

    // 南岸铜系缆环
    const sg = new THREE.Group();
    sg.position.set(rx, -0.02, 9.18);
    sg.rotation.y = Math.PI;
    const sp = new THREE.Mesh(ringPlateGeo, quayIronMat);
    const se = new THREE.Mesh(ringEyeGeo, brassFittingsMat);
    se.position.set(0, 0.02, 0.045);
    se.rotation.y = Math.PI * 0.5;
    const sr = new THREE.Mesh(mooringRingGeo, copperRingMat);
    sr.position.set(0, -0.10, 0.065);
    sr.rotation.x = 0.16;
    sg.add(sp, se, sr);
    root.add(sg);
  });

  // 1.3 贯穿澄岚镇的清透活水清溪（细化鹅卵石砂砾河床 + 大厂 3A 离线实时水面引擎 H.createWaterPlane）
  let creekBedTex = null;
  if (typeof document !== 'undefined' && document.createElement) {
    const bedCanvas = document.createElement('canvas');
    bedCanvas.width = 256;
    bedCanvas.height = 256;
    const bc = bedCanvas.getContext('2d');
    if (bc) {
      bc.fillStyle = '#0f3c3c';
      bc.fillRect(0, 0, 256, 256);
      let bs = 51923;
      const br = () => { bs = (bs * 16807) % 2147483647; return (bs - 1) / 2147483646; };
      const drawWrapBed = (x, y, fn) => {
        for (const ox of [-256, 0, 256]) {
          for (const oy of [-256, 0, 256]) fn(x + ox, y + oy);
        }
      };
      // 深邃翡翠青苔与清溪砂砾斑块（彻底去除泥褐暖灰，呼应 Beer-Lambert 清透翡翠层次）
      for (let i = 0; i < 42; i++) {
        const cx = br() * 256;
        const cy = br() * 256;
        const rad = 16 + br() * 28;
        const jadeTone = i % 3 === 0;
        drawWrapBed(cx, cy, (wx, wy) => {
          const rg = bc.createRadialGradient(wx, wy, 2, wx, wy, rad);
          rg.addColorStop(0, jadeTone ? 'rgba(22, 84, 78, 0.34)' : 'rgba(10, 48, 52, 0.34)');
          rg.addColorStop(1, 'rgba(14, 58, 58, 0)');
          bc.fillStyle = rg;
          bc.beginPath();
          bc.arc(wx, wy, rad, 0, Math.PI * 2);
          bc.fill();
        });
      }
      // 细腻圆润溪底翡翠青灰鹅卵石群（冷青玉色调，杜绝泥褐色底）
      for (let i = 0; i < 160; i++) {
        const px = br() * 256;
        const py = br() * 256;
        const rx = 4 + br() * 7;
        const ry = 3 + br() * 5;
        const rot = br() * Math.PI;
        const base = 36 + Math.floor(br() * 34);
        const jadeLift = 18 + Math.floor(br() * 20);
        drawWrapBed(px, py, (wx, wy) => {
          bc.save();
          bc.translate(wx, wy);
          bc.rotate(rot);
          bc.fillStyle = `rgba(${base}, ${base + jadeLift}, ${base + jadeLift + 6}, 0.56)`;
          bc.beginPath();
          bc.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          bc.fill();
          bc.restore();
        });
      }
      creekBedTex = new THREE.CanvasTexture(bedCanvas);
      creekBedTex.wrapS = THREE.RepeatWrapping;
      creekBedTex.wrapT = THREE.RepeatWrapping;
      creekBedTex.repeat.set(22, 2.2);
      if ('SRGBColorSpace' in THREE) creekBedTex.colorSpace = THREE.SRGBColorSpace;
      creekBedTex.anisotropy = 4;
      creekBedTex.needsUpdate = true;
      tracker.tex(creekBedTex);
    }
  }
  const bedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x164e4c,
    ...(creekBedTex ? { map: creekBedTex } : {}),
    roughness: 0.94,
    metalness: 0.02,
  }));
  const creekBed = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(80, 7.2)), bedMat);
  creekBed.rotation.x = -Math.PI * 0.5;
  creekBed.position.set(0, -0.94, 6.3);
  creekBed.receiveShadow = true;
  root.add(creekBed);

  // 真实 3D 溪畔与渡口灯源清单（水2方案：真实世界坐标 lightPositions + 软肩防过曝竖向丝缎倒影柱）
  const creekLanternSpecs = [
    // [0..3] 木拱桥四盏纺锤和纸灯笼（悬臂灯芯精确世界坐标，温润琥珀丝缎竖向倒影柱，收敛强度零过曝）
    { x: -1.80, y: 1.26, z: 3.12, color: 0xff9030, baseIntensity: 0.78, bridgeIdx: 0 },
    { x:  1.80, y: 1.26, z: 3.12, color: 0xff9030, baseIntensity: 0.78, bridgeIdx: 1 },
    { x: -1.80, y: 1.26, z: 9.35, color: 0xff9030, baseIntensity: 0.54, bridgeIdx: 2 },
    { x:  1.80, y: 1.26, z: 9.35, color: 0xff9030, baseIntensity: 0.54, bridgeIdx: 3 },
    // [4..7] props.js 4 艘泊岸编织草叶小船船头暖橘小纸灯精确坐标（同步泊位 z = 4.30..4.76）
    { x: -4.13, y: -0.06, z: 4.11, color: 0xff9438, baseIntensity: 0.30, bridgeIdx: -1 },
    { x: -2.87, y: -0.06, z: 4.80, color: 0xff9438, baseIntensity: 0.30, bridgeIdx: -1 },
    { x:  5.55, y: -0.06, z: 4.52, color: 0xff9438, baseIntensity: 0.30, bridgeIdx: -1 },
    { x:  7.02, y: -0.06, z: 4.65, color: 0xff9438, baseIntensity: 0.30, bridgeIdx: -1 },
    // [8..10] 3 艘常驻漂流草叶小船动态船头灯槽位（每帧实时跟随船头移动）
    { x: -3.15, y: -0.06, z: 5.55, color: 0xff9a3c, baseIntensity: 0.34, bridgeIdx: -1, driftSlot: 0 },
    { x:  3.60, y: -0.06, z: 5.45, color: 0xff9a3c, baseIntensity: 0.34, bridgeIdx: -1, driftSlot: 1 },
    { x:  6.65, y: -0.06, z: 5.85, color: 0xff9a3c, baseIntensity: 0.34, bridgeIdx: -1, driftSlot: 2 },
    // [11] 东侧渡口立式雕花提灯
    { x:  12.92, y: 2.45, z: 2.15, color: 0xff9e44, baseIntensity: 0.40, bridgeIdx: -1 },
  ];

  // 静态水体障碍物（桥墩水际石基 kind: 0 + 3 艘港口木帆船 kind: 1；泊岸/漂流苇叶舟改由水2方案 boats/setBoats 尖头船 SDF 驱动）
  const staticWaterObstacles = [
    { x: -1.05, z: 3.22, r: 0.34, kind: 0 },
    { x:  1.05, z: 3.22, r: 0.34, kind: 0 },
    { x: -1.05, z: 9.28, r: 0.34, kind: 0 },
    { x:  1.05, z: 9.28, r: 0.34, kind: 0 },
    // 运河东西两侧 3 艘港口木帆船（柔和船底 AO + 水花 + 波纹环）
    { x: -12.6, z: 7.20, r: 1.15, kind: 1 },
    { x:  12.4, z: 7.25, r: 1.18, kind: 1 },
    { x: -18.2, z: 6.85, r: 1.04, kind: 1 },
  ];
  // 4 艘泊岸编织苇叶舟基础姿态（供水2方案 boats / setBoats 渲染真实尖头船水波与微沫项圈）
  const mooredLeafBoatSpecs = [
    { x: -4.85, z: 4.30, yaw: 0.26,  halfLen: 0.46, beam: 0.16, phase: 0.2 },
    { x: -3.55, z: 4.65, yaw: -0.22, halfLen: 0.43, beam: 0.15, phase: 1.9 },
    { x:  4.85, z: 4.32, yaw: -0.28, halfLen: 0.45, beam: 0.16, phase: 4.7 },
    { x:  6.36, z: 4.76, yaw: 0.16,  halfLen: 0.42, beam: 0.15, phase: 5.8 },
  ];
  const MAX_WATER_BOATS = 6;
  const waterBoatPool = [];
  for (let i = 0; i < MAX_WATER_BOATS; i++) {
    waterBoatPool.push({ x: 0, z: 5.5, yaw: 0, halfLen: 0.44, beam: 0.15 });
  }
  const waterBoatFrameList = [];
  const MAX_DRIFT_OBSTACLES = 5;
  const driftObstaclePool = [];
  for (let i = 0; i < MAX_DRIFT_OBSTACLES; i++) {
    driftObstaclePool.push({ x: 0, z: 5.5, r: 0.26, kind: 1 });
  }
  const waterObstacleFrameList = staticWaterObstacles.slice();

  // 水2方案：物理镜面微风港口清溪（岸边通透浅翡翠渐变 -> 深邃海港蓝绿 + 柔润不过曝波光 + 3D 岸灯竖向丝缎倒影 + 尖头苇叶船水波）
  const water = H.createWaterPlane(tracker, {
    width: 80,
    depth: 6.7,
    preset: 'creek',
    shallowColor: 0x187a74,
    deepColor: 0x052636,
    bedStyle: 'pebble',
    bedColor: 0x124444,
    banks: { left: false, right: false, near: true, far: true },
    flowDir: [1.0, 0.0],
    flowSpeed: 0.34,
    maxDepth: 2.15,
    waveAmp: 0.16,
    moonPath: true,
    lightPositions: creekLanternSpecs.map((l) => ({
      x: l.x,
      y: l.y,
      z: l.z,
      color: l.color,
      intensity: l.baseIntensity * 0.68,
    })),
    boats: [
      { x: -3.80, z: 5.55, yaw: 0.0,   halfLen: 0.48, beam: 0.17 },
      { x:  2.95, z: 5.45, yaw: 0.0,   halfLen: 0.48, beam: 0.17 },
      { x:  6.00, z: 5.85, yaw: 0.0,   halfLen: 0.48, beam: 0.17 },
      { x: -4.85, z: 4.30, yaw: 0.26,  halfLen: 0.46, beam: 0.16 },
      { x:  4.85, z: 4.32, yaw: -0.28, halfLen: 0.45, beam: 0.16 },
      { x:  6.36, z: 4.76, yaw: 0.16,  halfLen: 0.42, beam: 0.15 },
    ],
    obstacles: staticWaterObstacles,
  });
  if (water.uniforms) {
    if (water.uniforms.uReflStrength) water.uniforms.uReflStrength.value = 0.48;
    if (water.uniforms.uNormalStrength) water.uniforms.uNormalStrength.value = 0.54;
    if (water.uniforms.uFoamStrength) water.uniforms.uFoamStrength.value = 0.24;
    if (water.uniforms.uCausticStrength) water.uniforms.uCausticStrength.value = 0.58;
  }
  water.mesh.position.set(0, -0.42, 6.3);
  root.add(water.mesh);

  // 1.4 定制精雕古朴木拱桥（位于 x: 0.0, z: 6.25，弧形平滑顶扶手 + 护栏竖条严密止于扶手下沿，100% 消灭三角尖刺穿模！）
  const darkTimberMat = makePbrMat({
    color: 0x432b1c,
    roughness: 0.76,
    metalness: 0.04,
  }, 'walnut', 2, 1, 0.48);
  const bridgeDeckMat = makePbrMat({
    color: 0x865d3d,
    map: cloneTex(worldTex.woodPlanks('warm').map, 2.5, 4.0),
    roughness: 0.72,
    metalness: 0.04,
  }, 'walnut', 2.5, 4.0, 0.52);

  const bridge = new THREE.Group();
  bridge.position.set(0.0, -0.06, 6.25);
  {
    const L = 7.4;
    const W = 2.9;
    const H_arch = 1.05;
    const halfW = W * 0.5;
    const archY = (t) => Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * H_arch;
    const archSlope = (t) => Math.cos(Math.max(0, Math.min(1, t)) * Math.PI) * H_arch * Math.PI / L;

    function buildZArchRibbon(segs, yTopFn, yBotFn, xCenter, ribbonW) {
      const halfRW = ribbonW * 0.5;
      const x0 = xCenter - halfRW;
      const x1 = xCenter + halfRW;
      const pos = [];
      const uv = [];
      const idx = [];
      const pushQ = (a, b, c, d, u0, u1, v0, v1) => {
        const base = pos.length / 3;
        pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
        uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      };
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs;
        const t1 = (i + 1) / segs;
        const z0 = (t0 - 0.5) * L;
        const z1 = (t1 - 0.5) * L;
        const yt0 = yTopFn(t0), yt1 = yTopFn(t1);
        const yb0 = yBotFn(t0), yb1 = yBotFn(t1);
        const u0 = t0 * 3.0, u1 = t1 * 3.0;
        // 顶面 (+Y)
        pushQ([x0, yt0, z0], [x0, yt1, z1], [x1, yt1, z1], [x1, yt0, z0], 0, 1, u0, u1);
        // 底面 (-Y)
        pushQ([x1, yb0, z0], [x1, yb1, z1], [x0, yb1, z1], [x0, yb0, z0], 0, 1, u0, u1);
        // 右侧 (+X)
        pushQ([x1, yb0, z0], [x1, yt0, z0], [x1, yt1, z1], [x1, yb1, z1], u0, u1, 0, 1);
        // 左侧 (-X)
        pushQ([x0, yb1, z1], [x0, yt1, z1], [x0, yt0, z0], [x0, yb0, z0], u0, u1, 0, 1);
        if (i === 0) pushQ([x0, yb0, z0], [x0, yt0, z0], [x1, yt0, z0], [x1, yb0, z0], 0, 1, 0, 1);
        if (i === segs - 1) pushQ([x1, yb1, z1], [x1, yt1, z1], [x0, yt1, z1], [x0, yb1, z1], 0, 1, 0, 1);
      }
      const g = tracker.geo(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }

    // 1. 连续平滑拱形木桥面 + 立体木桥板防滑条
    const deckRibbon = new THREE.Mesh(
      buildZArchRibbon(32, (t) => archY(t) + 0.08, (t) => archY(t) - 0.07, 0, W * 0.94),
      bridgeDeckMat
    );
    deckRibbon.receiveShadow = true;
    deckRibbon.castShadow = true;
    bridge.add(deckRibbon);

    const plankCount = 24;
    const plankStep = L / plankCount;
    const plankGeo = tracker.geo(new THREE.BoxGeometry(W * 0.92, 0.032, plankStep * 0.78));
    for (let i = 0; i < plankCount; i++) {
      const t = (i + 0.5) / plankCount;
      const pz = (t - 0.5) * L;
      const py = archY(t) + 0.086;
      const pl = new THREE.Mesh(plankGeo, bridgeDeckMat);
      pl.position.set(0, py, pz);
      pl.rotation.x = -Math.atan(archSlope(t));
      pl.receiveShadow = true;
      bridge.add(pl);
    }

    // 2. 三道拱腹重型叠合樟木主拱梁 + 两端木枕基座
    [-halfW + 0.24, 0, halfW - 0.24].forEach((bx) => {
      const beam = new THREE.Mesh(
        buildZArchRibbon(28, (t) => archY(t) - 0.05, (t) => archY(t) - 0.36 - Math.pow(Math.abs(t - 0.5) * 2, 2) * 0.14, bx, 0.22),
        darkTimberMat
      );
      beam.castShadow = true;
      bridge.add(beam);
    });

    // 3. 左右两侧圆润连续拱形木扶手 + 严密止于扶手下沿的竖条护栏（零尖刺、零角锥！）
    const newelCapGeo = tracker.geo(new THREE.SphereGeometry(0.092, 12, 8));
    newelCapGeo.scale(1.0, 0.52, 1.0);

    for (const side of [-1, 1]) {
      const rx = side * (halfW - 0.11);
      // 桥缘挡水边木（y: +0.08..+0.19）
      bridge.add(new THREE.Mesh(buildZArchRibbon(28, (t) => archY(t) + 0.19, (t) => archY(t) + 0.08, rx, 0.15), darkTimberMat));
      // 连续平滑弧形上扶手（底面 +0.86，顶面 +0.96，圆润一气呵成！）
      const topRail = new THREE.Mesh(buildZArchRibbon(32, (t) => archY(t) + 0.96, (t) => archY(t) + 0.86, rx, 0.15), darkTimberMat);
      topRail.castShadow = true;
      bridge.add(topRail);
      // 中层弧形横枨（+0.47..+0.53）
      bridge.add(new THREE.Mesh(buildZArchRibbon(28, (t) => archY(t) + 0.53, (t) => archY(t) + 0.47, rx, 0.085), darkTimberMat));

      // 7 根主立柱：严格按实际柱位 tz = pz / L + 0.5 计算 archY(tz)（修复 Bug #7），四角望柱 capWood 抬高于 topRail 上沿绝不切穿！
      const mainCount = 7;
      for (let i = 0; i < mainCount; i++) {
        const t = i / (mainCount - 1);
        const pz = (t - 0.5) * (L - 0.26);
        const tz = pz / L + 0.5;
        const baseY = archY(tz) + 0.10;
        const isEnd = i === 0 || i === mainCount - 1;
        if (isEnd) {
          // 四角望柱：柱顶抬高至 archY(tz) + 1.08，capWood 底面严高于内侧坡面 topRail 顶沿（零切穿！）
          const topY = archY(tz) + 1.08;
          const hPost = topY - baseY;
          const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, hPost, 0.16)), darkTimberMat);
          post.position.set(rx, baseY + hPost * 0.5, pz);
          post.castShadow = true;
          const capWood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.045, 0.20)), darkTimberMat);
          capWood.position.set(rx, topY + 0.0225, pz);
          const capBrass = new THREE.Mesh(newelCapGeo, brassFittingsMat);
          capBrass.position.set(rx, topY + 0.056, pz);
          bridge.add(post, capWood, capBrass);
        } else {
          const topY = archY(tz) + 0.865; // 严密贴合弧形扶手下沿 (+0.86)
          const hPost = topY - baseY;
          const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, hPost, 0.11)), darkTimberMat);
          post.position.set(rx, baseY + hPost * 0.5, pz);
          post.castShadow = true;
          const ironStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.08, 0.13)), quayIronMat);
          ironStrap.position.set(rx, baseY + 0.12, pz);
          bridge.add(post, ironStrap);
        }
      }

      // 柱间竖向细木栏条（每跨 3 根，按实际位置 tz = pz / L + 0.5 精确裁短至 archY(tz) + 0.86，100% 严密不刺出！）
      for (let seg = 0; seg < mainCount - 1; seg++) {
        for (let sub = 1; sub <= 3; sub++) {
          const t = (seg + sub / 4) / (mainCount - 1);
          const pz = (t - 0.5) * (L - 0.26);
          const tz = pz / L + 0.5;
          const botY = archY(tz) + 0.18;
          const topY = archY(tz) + 0.86;
          const bH = Math.max(0.2, topY - botY);
          const bal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, bH, 0.048)), bridgeDeckMat);
          bal.position.set(rx, botY + bH * 0.5, pz);
          bridge.add(bal);
        }
      }
    }
  }
  root.add(bridge);

  // 柔和桥下暖金补光（柔和照亮木拱桥腹与桥下清溪及过桥草叶小船，消除桥底死黑）
  const underBridgeFillLight = new THREE.PointLight(0xffb86c, 1.35, 9.5, 1.8);
  underBridgeFillLight.position.set(0.0, 0.28, 6.25);
  root.add(underBridgeFillLight);

  const bridgeApronGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(3.2, 0.14, 0.9)), 3.2, 0.14, 0.9, 1.6, 1.0);
  const bridgeApron = new THREE.Mesh(bridgeApronGeo, guildStepMat);
  bridgeApron.position.set(0, 0.01, 2.72);
  bridgeApron.receiveShadow = true;
  root.add(bridgeApron);

  // 1.5 公共建筑材质（全套安全 PBR 法线+粗糙度，标杆阿姆斯特丹/安纳西欧式运河石岸古城）
  const halfTimberTex = cloneTex(worldTex.halfTimberWall('#e6dec8', '#3e291d'), 2, 1.2);
  const halfTimberMat = makePbrMat({
    map: halfTimberTex,
    roughness: 0.82,
    metalness: 0.03,
  }, 'plaster', 2, 1.2, 0.52);
  const guildStoneTex = cloneTex(worldTex.stoneWall('warm'), 2.4, 1.4);
  const guildStoneMat = makePbrMat({
    map: guildStoneTex,
    color: 0xc8bba7,
    roughness: 0.84,
    metalness: 0.04,
  }, 'ashlar', 2.4, 1.4, 0.72);
  const plinthStoneTex = cloneTex(worldTex.stoneWall('dark'), 2.2, 0.9);
  const plinthStoneMat = makePbrMat({
    map: plinthStoneTex,
    color: 0x8e939b,
    roughness: 0.84,
    metalness: 0.06,
  }, 'ashlar', 2.2, 0.9, 0.82);

  // 欧式精雕鱼鳞石板瓦纹理 + 同源 Sobel 法线贴图
  const euroSlateCanvas = document.createElement('canvas');
  euroSlateCanvas.width = 256;
  euroSlateCanvas.height = 256;
  {
    const sc = euroSlateCanvas.getContext('2d');
    sc.fillStyle = '#253447';
    sc.fillRect(0, 0, 256, 256);
    const rows = 8;
    const cols = 8;
    const rh = 256 / rows;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let k = -1; k <= cols; k++) {
        const x = k * cw + off;
        const y = r * rh;
        const shade = ((r * 7 + k * 13) & 3) * 7;
        sc.fillStyle = `rgb(${40 + shade}, ${56 + shade}, ${76 + shade})`;
        sc.beginPath();
        sc.moveTo(x + 1, y);
        sc.lineTo(x + cw - 1, y);
        sc.lineTo(x + cw - 1, y + rh * 0.62);
        sc.arc(x + cw * 0.5, y + rh * 0.62, cw * 0.5 - 1, 0, Math.PI);
        sc.closePath();
        sc.fill();
        sc.strokeStyle = 'rgba(10,16,28,0.68)';
        sc.lineWidth = 2;
        sc.stroke();
        sc.fillStyle = 'rgba(210,228,255,0.11)';
        sc.fillRect(x + 3, y + 2, cw - 6, 3);
      }
    }
  }
  const euroSlateTex = new THREE.CanvasTexture(euroSlateCanvas);
  euroSlateTex.wrapS = THREE.RepeatWrapping;
  euroSlateTex.wrapT = THREE.RepeatWrapping;
  euroSlateTex.repeat.set(3.2, 2.2);
  if ('SRGBColorSpace' in THREE) euroSlateTex.colorSpace = THREE.SRGBColorSpace;
  euroSlateTex.anisotropy = 4;
  euroSlateTex.needsUpdate = true;
  tracker.tex(euroSlateTex);
  const euroSlateNorm = createSobelNormalTex(euroSlateCanvas, 2.8, 3.2, 2.2);

  const roofMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: euroSlateTex,
    ...(euroSlateNorm ? { normalMap: euroSlateNorm, normalScale: new THREE.Vector2(0.85, 0.85) } : {}),
    ...(worldTex?.roughness?.ashlar ? { roughnessMap: cloneOptTex(worldTex.roughness.ashlar, 3.2, 2.2) } : {}),
    roughness: 0.66,
    metalness: 0.14,
  }));
  const roofMatWarm = tracker.mat(new THREE.MeshStandardMaterial({
    map: euroSlateTex,
    ...(euroSlateNorm ? { normalMap: euroSlateNorm, normalScale: new THREE.Vector2(0.82, 0.82) } : {}),
    ...(worldTex?.roughness?.ashlar ? { roughnessMap: cloneOptTex(worldTex.roughness.ashlar, 3.2, 2.2) } : {}),
    color: 0x8f8880,
    roughness: 0.70,
    metalness: 0.11,
  }));
  const warmWoodTex = cloneTex(worldTex.woodPlanks('warm').map, 2, 1);
  const warmWoodMat = makePbrMat({
    map: warmWoodTex,
    roughness: 0.74,
    metalness: 0.04,
  }, 'walnut', 2, 1, 0.45);
  const darkWoodTex = cloneTex(worldTex.woodPlanks('dark').map, 2, 1);
  const darkWoodMat = makePbrMat({
    map: darkWoodTex,
    roughness: 0.76,
    metalness: 0.05,
  }, 'walnut', 2, 1, 0.48);
  const rafterWoodMat = makePbrMat({
    color: 0x5c3d28,
    roughness: 0.76,
    metalness: 0.04,
  }, 'walnut', 2, 1, 0.52);
  const plasterCreamMat = makePbrMat({
    color: 0xe8e0cd,
    roughness: 0.86,
    metalness: 0.02,
  }, 'plaster', 2, 2, 0.48);
  const leadZincMat = makePbrMat({
    color: 0x5d6e82,
    roughness: 0.42,
    metalness: 0.66,
  }, 'iron', 2, 2, 0.34);
  const shutterBlueMat = makePbrMat({
    color: 0x3b6487,
    roughness: 0.60,
    metalness: 0.06,
  }, 'walnut', 1.5, 2, 0.38);
  const shutterOliveMat = makePbrMat({
    color: 0x3b5c47,
    roughness: 0.62,
    metalness: 0.05,
  }, 'walnut', 1.5, 2, 0.38);
  const shutterWineMat = makePbrMat({
    color: 0x7a342c,
    roughness: 0.62,
    metalness: 0.05,
  }, 'walnut', 1.5, 2, 0.38);
  const terracottaMat = makePbrMat({
    color: 0xb86d4b,
    roughness: 0.78,
    metalness: 0.03,
  }, 'plaster', 2, 2, 0.42);
  const mullionCreamMat = makePbrMat({
    color: 0xf4eee0,
    roughness: 0.52,
    metalness: 0.04,
  }, 'walnut', 1, 1, 0.22);

  // （已全面废除旧版平直交叉纸片 winFlowerCrossGeo / winBotanicalCrossGeo，统一升级为下方 3D 体积花叶团构建器）

  // 辅助函数：欧式粗石勒脚基座 + 斜坡滴水石檐 + 转角隅石（彻底夯实所有滨水商屋建筑脚感）
  function addStonePlinth(parent, w, d, h = 0.76, { doorGapW = 0, quoinsH = 0 } = {}) {
    const pg = new THREE.Group();
    const pad = 0.14;
    const pw = w + pad;
    const pd = d + pad;
    const capH = 0.11;
    if (doorGapW > 0.1) {
      const sideW = Math.max(0.4, (pw - doorGapW) * 0.5);
      [-1, 1].forEach((side) => {
        const cx = side * (doorGapW * 0.5 + sideW * 0.5);
        const frontSeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sideW, h, 0.24)), plinthStoneMat);
        frontSeg.position.set(cx, h * 0.5, d * 0.5 + 0.01);
        frontSeg.receiveShadow = true;
        const frontCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sideW + 0.04, capH, 0.30)), copingGraniteMat);
        frontCap.position.set(cx, h + capH * 0.5, d * 0.5 + 0.03);
        pg.add(frontSeg, frontCap);
      });
      // 其余三面整圈勒脚
      const backSeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, h, 0.24)), plinthStoneMat);
      backSeg.position.set(0, h * 0.5, -d * 0.5 - 0.01);
      const backCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw + 0.06, capH, 0.30)), copingGraniteMat);
      backCap.position.set(0, h + capH * 0.5, -d * 0.5 - 0.03);
      pg.add(backSeg, backCap);
      [-1, 1].forEach((sx) => {
        const sSeg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, h, pd)), plinthStoneMat);
        sSeg.position.set(sx * (w * 0.5 + 0.01), h * 0.5, 0);
        const sCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, capH, pd + 0.06)), copingGraniteMat);
        sCap.position.set(sx * (w * 0.5 + 0.03), h + capH * 0.5, 0);
        pg.add(sSeg, sCap);
      });
    } else {
      const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, h, pd)), plinthStoneMat);
      plinth.position.y = h * 0.5;
      plinth.receiveShadow = true;
      const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw + 0.08, capH, pd + 0.08)), copingGraniteMat);
      cap.position.y = h + capH * 0.5;
      pg.add(plinth, cap);
    }
    // 转角交替长短斜边倒角隅石（Ultra-3A 欧式古城立面精雕砌石，告别生硬灰白直角方块！）
    if (quoinsH > h + 0.4) {
      const makeBevelQuoinGeo = (qx, qy, qz) => {
        const sh = new THREE.Shape();
        const hw = qx * 0.5 - 0.018;
        const hh = qy * 0.5 - 0.018;
        sh.moveTo(-hw, -hh);
        sh.lineTo(hw, -hh);
        sh.lineTo(hw, hh);
        sh.lineTo(-hw, hh);
        sh.closePath();
        const g = tracker.geo(new THREE.ExtrudeGeometry(sh, {
          depth: Math.max(0.06, qz - 0.036),
          bevelEnabled: true,
          bevelThickness: 0.018,
          bevelSize: 0.018,
          bevelSegments: 2,
        }));
        g.translate(0, 0, -(Math.max(0.06, qz - 0.036)) * 0.5);
        return g;
      };
      const quoinLongGeo = makeBevelQuoinGeo(0.36, 0.34, 0.22);
      const quoinShortGeo = makeBevelQuoinGeo(0.22, 0.34, 0.36);
      const rows = Math.floor((quoinsH - h - 0.18) / 0.42);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
        for (let r = 0; r < rows; r++) {
          const isLongX = r % 2 === 0;
          const qx = isLongX ? 0.36 : 0.22;
          const qz = isLongX ? 0.22 : 0.36;
          const q = new THREE.Mesh(isLongX ? quoinLongGeo : quoinShortGeo, r % 2 === 0 ? copingGraniteMat : curbMat);
          q.position.set(sx * (w * 0.5 - qx * 0.5 + 0.05), h + 0.28 + r * 0.42, sz * (d * 0.5 - qz * 0.5 + 0.05));
          q.castShadow = true;
          q.receiveShadow = true;
          pg.add(q);
        }
      });
    }
    parent.add(pg);
    return pg;
  }

  // 专属手绘暖琥珀内透视铅条花窗纹理（消除荧光惨白过曝 + 廉价斜菱格，绘出室内暖灯纵深与精雕铅条！）
  function makeWarmAmberWindowMaps(arched = false) {
    const sz = 256;
    const mapC = document.createElement('canvas');
    mapC.width = sz;
    mapC.height = sz;
    const emisC = document.createElement('canvas');
    emisC.width = sz;
    emisC.height = sz;

    const drawPass = (c, isEmis) => {
      c.fillStyle = isEmis ? '#000000' : '#241710';
      c.fillRect(0, 0, sz, sz);

      // 暖琥珀室内透视渐变（顶部微深暖褐木梁影 -> 中下柔暖琥珀烛灯晕 -> 底缘微暗窗帘影）
      const bg = c.createRadialGradient(sz * 0.50, sz * 0.58, 12, sz * 0.50, sz * 0.54, sz * 0.62);
      bg.addColorStop(0.0, isEmis ? '#f5b858' : '#f8ca72');
      bg.addColorStop(0.42, isEmis ? '#c97222' : '#d27f2a');
      bg.addColorStop(0.78, isEmis ? '#763610' : '#7c3d16');
      bg.addColorStop(1.0, isEmis ? '#341608' : '#3d1c0c');
      c.fillStyle = bg;
      c.fillRect(10, 10, sz - 20, sz - 20);

      // 室内透视剪影层次（两侧垂坠微弧暖绒窗帘 + 柔和室内木架轮廓）
      c.fillStyle = isEmis ? 'rgba(18, 8, 4, 0.62)' : 'rgba(38, 18, 10, 0.56)';
      c.beginPath();
      c.moveTo(10, 10);
      c.lineTo(54, 10);
      c.quadraticCurveTo(38, sz * 0.52, 48, sz - 10);
      c.lineTo(10, sz - 10);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(sz - 10, 10);
      c.lineTo(sz - 54, 10);
      c.quadraticCurveTo(sz - 38, sz * 0.52, sz - 48, sz - 10);
      c.lineTo(sz - 10, sz - 10);
      c.closePath();
      c.fill();

      // 精雕垂直与水平细铅条（纯正欧式矩形分格 + 拱顶放射扇棂，零廉价斜菱格！）
      c.strokeStyle = isEmis ? '#000000' : '#2b1e16';
      c.lineWidth = 7;
      c.strokeRect(10, 10, sz - 20, sz - 20);
      c.lineWidth = 5;
      // 纵铅条
      [sz * 0.34, sz * 0.50, sz * 0.66].forEach((lx, i) => {
        c.lineWidth = i === 1 ? 6 : 3.5;
        c.beginPath();
        c.moveTo(lx, arched ? sz * 0.36 : 10);
        c.lineTo(lx, sz - 10);
        c.stroke();
      });
      // 横铅条
      [sz * 0.36, sz * 0.62, sz * 0.82].forEach((ly, i) => {
        c.lineWidth = i === 0 ? 6 : 3.5;
        c.beginPath();
        c.moveTo(10, ly);
        c.lineTo(sz - 10, ly);
        c.stroke();
      });
      if (arched) {
        // 拱窗顶部精致半圆扇形铅条与玫瑰花环
        c.lineWidth = 4;
        c.beginPath();
        c.arc(sz * 0.5, sz * 0.36, sz * 0.24, Math.PI, 0);
        c.stroke();
        c.lineWidth = 3;
        [-0.55, 0, 0.55].forEach((ang) => {
          c.beginPath();
          c.moveTo(sz * 0.5, sz * 0.36);
          c.lineTo(sz * 0.5 + Math.sin(ang) * sz * 0.44, sz * 0.36 - Math.cos(ang) * sz * 0.34);
          c.stroke();
        });
      }
    };
    drawPass(mapC.getContext('2d'), false);
    drawPass(emisC.getContext('2d'), true);

    const map = new THREE.CanvasTexture(mapC);
    if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    map.needsUpdate = true;
    const emissiveMap = new THREE.CanvasTexture(emisC);
    if ('SRGBColorSpace' in THREE) emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.anisotropy = 4;
    emissiveMap.needsUpdate = true;
    return { map: tracker.tex(map), emissiveMap: tracker.tex(emissiveMap) };
  }
  const warmRectWinMaps = makeWarmAmberWindowMaps(false);
  const warmArchWinMaps = makeWarmAmberWindowMaps(true);

  // 高精 Alpha 镂空圆润绣球/天竺葵窗花与阔叶簇（宽穹隆轮廓，彻底打破三角饭团齿！）
  function makeBotanicalFlowerTex(flowerHexes, seedVal = 1) {
    return makeCanvasTex(256, 256, (c, cw, ch) => {
      c.clearRect(0, 0, cw, ch);
      let s = (seedVal * 8191 + 37) % 2147483647;
      const pr = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
      const shadeHex = (hex, mult) => {
        const r = Math.max(0, Math.min(255, Math.round(((hex >> 16) & 255) * mult)));
        const g = Math.max(0, Math.min(255, Math.round(((hex >> 8) & 255) * mult)));
        const b = Math.max(0, Math.min(255, Math.round((hex & 255) * mult)));
        return `rgba(${r},${g},${b},0.96)`;
      };
      // 圆润心形/扇贝边天竺葵与绣球阔叶（无尖刺三角形！）
      const drawRoundLeaf = (cx, cy, rx, ry, ang, c0, c1, c2) => {
        c.save();
        c.translate(cx, cy);
        c.rotate(ang);
        const lg = c.createRadialGradient(0, -ry * 0.35, rx * 0.12, 0, -ry * 0.25, Math.max(rx, ry) * 1.1);
        lg.addColorStop(0, c2);
        lg.addColorStop(0.55, c1);
        lg.addColorStop(1, c0);
        c.fillStyle = lg;
        c.beginPath();
        c.moveTo(0, 2);
        c.bezierCurveTo(rx * 0.95, 0, rx * 1.12, -ry * 0.72, rx * 0.54, -ry * 1.15);
        c.bezierCurveTo(rx * 0.22, -ry * 1.38, -rx * 0.22, -ry * 1.38, -rx * 0.54, -ry * 1.15);
        c.bezierCurveTo(-rx * 1.12, -ry * 0.72, -rx * 0.95, 0, 0, 2);
        c.closePath();
        c.fill();
        c.strokeStyle = 'rgba(218, 245, 190, 0.34)';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(0, -2);
        c.lineTo(0, -ry * 1.05);
        c.moveTo(0, -ry * 0.45);
        c.lineTo(rx * 0.48, -ry * 0.75);
        c.moveTo(0, -ry * 0.45);
        c.lineTo(-rx * 0.48, -ry * 0.75);
        c.stroke();
        c.restore();
      };
      // 宽弧铺底深荫阔叶（左右延展，饱满丰盈）
      for (let i = 0; i < 18; i++) {
        const frac = i / 17;
        const bx = 34 + frac * 188 + (pr() - 0.5) * 18;
        const by = 228 - Math.sin(frac * Math.PI) * 32 - pr() * 26;
        const ang = (frac - 0.5) * 1.75 + (pr() - 0.5) * 0.28;
        drawRoundLeaf(bx, by, 24 + pr() * 14, 34 + pr() * 18, ang, '#163d22', '#286636', '#46924a');
      }
      // 中层受光嫩绿圆叶
      for (let i = 0; i < 14; i++) {
        const frac = i / 13;
        const bx = 46 + frac * 164 + (pr() - 0.5) * 18;
        const by = 198 - Math.sin(frac * Math.PI) * 38 - pr() * 20;
        const ang = (frac - 0.5) * 1.45 + (pr() - 0.5) * 0.25;
        drawRoundLeaf(bx, by, 20 + pr() * 11, 28 + pr() * 14, ang, '#245830', '#3d8644', '#6eb85e');
      }
      // 7 团蓬松圆润的绣球/天竺葵拱顶花团（宽软云垫轮廓，无尖顶三角！）
      const centers = [
        [62, 126, 44], [128, 102, 50], [194, 126, 44],
        [94, 150, 38], [162, 150, 38], [42, 158, 30], [214, 158, 30],
      ];
      centers.forEach(([cx, cy, rad], ci) => {
        const hex = flowerHexes[ci % flowerHexes.length];
        // 花团柔和深色阴影托底增强立体圆润感
        const bgGrad = c.createRadialGradient(cx, cy - rad * 0.15, rad * 0.12, cx, cy, rad * 0.92);
        bgGrad.addColorStop(0, shadeHex(hex, 0.82));
        bgGrad.addColorStop(0.75, shadeHex(hex, 0.56));
        bgGrad.addColorStop(1, 'rgba(30, 56, 32, 0)');
        c.fillStyle = bgGrad;
        c.beginPath();
        c.arc(cx, cy, rad * 0.88, 0, Math.PI * 2);
        c.fill();

        for (let f = 0; f < 14; f++) {
          const fa = (f / 14) * Math.PI * 2 + pr() * 0.55;
          const fr = Math.sqrt(pr()) * rad * 0.78;
          const fx = cx + Math.cos(fa) * fr;
          const fy = cy + Math.sin(fa) * fr * 0.86;
          const pRad = 7.4 + pr() * 4.0;
          const petals = f % 2 === 0 ? 5 : 4;
          const sh = 0.78 + (1 - (fy - (cy - rad)) / (rad * 2.1)) * 0.32;
          c.save();
          c.translate(fx, fy);
          c.rotate(pr() * Math.PI);
          for (let p = 0; p < petals; p++) {
            c.save();
            c.rotate((p / petals) * Math.PI * 2);
            c.fillStyle = shadeHex(f % 4 === 0 ? flowerHexes[(ci + 1) % flowerHexes.length] : hex, sh);
            c.beginPath();
            c.ellipse(pRad * 0.52, 0, pRad * 0.56, pRad * 0.44, 0, 0, Math.PI * 2);
            c.fill();
            c.restore();
          }
          c.fillStyle = '#fef3c7';
          c.beginPath();
          c.arc(0, 0, 2.2, 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
      });
    });
  }

  // P1-4：彻底替换公会 6 扇窗台与街边花箱的纯白锯齿糊块！全面升级为层次丰富的 3D 立体双层绿叶 + 淡冰蓝风铃草 / 香槟金小花 / 柔和奶油白花苞簇（反照率严格 <= 0.82）
  const winFlowerPalettes = [
    [0x76aed8, 0xd4ae62, 0xd0c6b2],
    [0x86bae0, 0xcba052, 0xcdc4b2],
    [0x6a9ed0, 0xd6b46c, 0xd2c8b6],
    [0x80b4dc, 0xd0a658, 0xcfc5b2],
  ];

  const winSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x332418,
    roughness: 0.96,
    metalness: 0.01,
  }));

  // 合并共享 3D 体积绿叶底座（有机深荫多瓣团核 + 双层 18 片外展与上扬弧弯立体绿叶，清晰衬托花间绿叶层次！）
  const volFoliageBaseGeo = (() => {
    const pos = [];
    const uv = [];
    const col = [];
    const idx = [];
    let vOff = 0;

    // 1) 多瓣有机体积内叶核（饱满圆润叶垫，夯实深翠底色）
    const tmpCol = new THREE.Color();
    const lobes = [
      [0.0, 0.092, 0.0, 0.148, 0.084, 0.122, 1.0],
      [-0.088, 0.070, 0.022, 0.105, 0.066, 0.092, 2.3],
      [0.090, 0.072, -0.018, 0.106, 0.066, 0.092, 3.7],
    ];
    for (let li = 0; li < lobes.length; li++) {
      const [cx, cy, cz, rx, ry, rz, sd] = lobes[li];
      const sph = new THREE.IcosahedronGeometry(1.0, 1);
      const sp = sph.attributes.position;
      const su = sph.attributes.uv;
      for (let i = 0; i < sp.count; i++) {
        const vx = sp.getX(i);
        const vy = sp.getY(i);
        const vz = sp.getZ(i);
        const wave = 1.0 + 0.14 * Math.sin(vx * 3.8 + sd) * Math.cos(vz * 3.5 - sd);
        const px = cx + vx * rx * wave;
        const py = Math.max(0.0, cy + vy * ry * wave);
        const pz = cz + vz * rz * wave;
        pos.push(px, py, pz);
        uv.push(su ? su.getX(i) : 0.5, su ? su.getY(i) : 0.5);
        const shade = 0.68 + Math.max(0, (py / 0.18)) * 0.30;
        tmpCol.setRGB(0.18 * shade, 0.44 * shade, 0.22 * shade);
        col.push(tmpCol.r, tmpCol.g, tmpCol.b);
      }
      if (sph.index) {
        for (let k = 0; k < sph.index.count; k++) idx.push(sph.index.getX(k) + vOff);
      } else {
        for (let k = 0; k < sp.count; k++) idx.push(k + vOff);
      }
      vOff += sp.count;
      sph.dispose();
    }

    // 2) 双层 18 片外放与上扬弧弯立体绿叶（12 片外围舒展圆梢叶 + 6 片穿插花间的上扬嫩绿心叶）
    const pushLeafBlade = (ang, r0, len, wid, y0, arch, drop, hexCol) => {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const tx = -sa;
      const tz = ca;
      tmpCol.setHex(hexCol);
      const pushV = (rad, side, yOff, u, v, mult) => {
        pos.push(ca * rad + tx * side, y0 + yOff, sa * rad + tz * side);
        uv.push(u, v);
        col.push(tmpCol.r * mult, tmpCol.g * mult, tmpCol.b * mult);
        return vOff++;
      };
      const v0 = pushV(r0, 0, 0.0, 0.5, 0.0, 0.68);
      const v1L = pushV(r0 + len * 0.34, -wid * 0.92, arch * 0.84, 0.1, 0.35, 0.88);
      const v1M = pushV(r0 + len * 0.36, 0, arch * 0.66, 0.5, 0.38, 0.94);
      const v1R = pushV(r0 + len * 0.34, wid * 0.92, arch * 0.84, 0.9, 0.35, 0.88);
      const v2L = pushV(r0 + len * 0.74, -wid * 0.72, arch * 0.62, 0.18, 0.76, 1.00);
      const v2M = pushV(r0 + len * 0.76, 0, arch * 0.48, 0.5, 0.78, 1.04);
      const v2R = pushV(r0 + len * 0.74, wid * 0.72, arch * 0.62, 0.82, 0.76, 1.00);
      const vTip = pushV(r0 + len, 0, drop, 0.5, 1.0, 1.04);

      idx.push(
        v0, v1L, v1M, v0, v1M, v1R,
        v1L, v2L, v2M, v1L, v2M, v1M,
        v1M, v2M, v2R, v1M, v2R, v1R,
        v2L, vTip, v2M, v2M, vTip, v2R
      );
    };

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + (i % 2) * 0.16;
      pushLeafBlade(
        ang,
        0.048 + (i % 3) * 0.014,
        0.155 + (i % 3) * 0.024,
        0.064 + (i % 2) * 0.013,
        0.070 + (i % 2) * 0.024,
        0.052 + (i % 3) * 0.011,
        -0.018 - (i % 2) * 0.012,
        i % 3 === 0 ? 0x4d8c46 : i % 2 === 0 ? 0x34723b : 0x255a30
      );
    }
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.36;
      pushLeafBlade(
        ang,
        0.020,
        0.125 + (i % 2) * 0.020,
        0.052,
        0.100 + (i % 2) * 0.016,
        0.114,
        0.064,
        i % 2 === 0 ? 0x5c9d50 : 0x3e7e42
      );
    }

    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (typeof H.applySphericalFoliageNormals === 'function') {
      // 注意：writeVertexAO: false 避免 helper 的 Math.max(0.50, ch) 把深绿叶色冲白成灰白！保留手绘分层叶色与自带内荫 AO
      H.applySphericalFoliageNormals(g, { x: 0, y: 0.06, z: 0 }, { upBias: 0.42, writeVertexAO: false });
    }
    return g;
  })();

  const volFoliageBaseMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.01,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(volFoliageBaseMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xb8dca2,
      sssStrength: 0.22,
      cacheTag: 'chenglan_win_foliage',
    });
  }

  // 4 套共享 3D 立体淡冰蓝风铃草 + 香槟金圆瓣小花 + 柔和奶油白花苞簇（严格控白 <= 0.82 反照率，零锯齿死白！）
  const volBlossomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6e6e6,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.68,
    metalness: 0.01,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(volBlossomMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xb4cad8,
      sssStrength: 0.14,
      cacheTag: 'chenglan_win_blossom',
    });
  }

  const volBlossomGeos = winFlowerPalettes.map((pal, palIdx) => {
    const pos = [];
    const uv = [];
    const col = [];
    const idx = [];
    let vOff = 0;
    const tmpCol = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    const outN = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const pVec = new THREE.Vector3();

    const floretSpecs = [
      [0.000, 0.205, 0.008, 0.042, 0, 'bell'],
      [-0.068, 0.178, 0.044, 0.036, 1, 'cup'],
      [0.070, 0.182, 0.038, 0.036, 0, 'bell'],
      [0.010, 0.180, -0.052, 0.032, 2, 'bud'],
      [-0.112, 0.144, 0.020, 0.034, 0, 'bell'],
      [-0.056, 0.138, 0.082, 0.030, 2, 'bud'],
      [0.110, 0.146, 0.016, 0.034, 1, 'cup'],
      [0.060, 0.138, 0.078, 0.030, 2, 'bud'],
      [0.002, 0.148, 0.088, 0.034, 1, 'cup'],
    ];

    for (let fi = 0; fi < floretSpecs.length; fi++) {
      const [fx, fy, fz, rad, cSlot, kind] = floretSpecs[fi];
      tmpCol.setHex(pal[(cSlot + palIdx) % pal.length]);
      const pk = Math.max(tmpCol.r, tmpCol.g, tmpCol.b);
      if (pk > 0.60) tmpCol.multiplyScalar(0.60 / pk);
      outN.set(fx * 2.1, 0.72 + fy * 1.3, fz * 2.1).normalize();
      q.setFromUnitVectors(up, outN);

      const pushLocal = (lx, ly, lz, u, v, cr, cg, cb) => {
        pVec.set(lx, ly, lz).applyQuaternion(q);
        pos.push(fx + pVec.x, fy + pVec.y, fz + pVec.z);
        uv.push(u, v);
        col.push(Math.min(0.62, cr), Math.min(0.62, cg), Math.min(0.62, cb));
        return vOff++;
      };

      if (kind === 'bud') {
        const segs = 6;
        const baseV = pushLocal(0, -rad * 0.18, 0, 0.5, 0.0, 0.18, 0.38, 0.18);
        const topV = pushLocal(0, rad * 1.05, 0, 0.5, 1.0, tmpCol.r * 0.96, tmpCol.g * 0.96, tmpCol.b * 0.96);
        const rLow = [];
        const rMid = [];
        for (let k = 0; k < segs; k++) {
          const ka = (k / segs) * Math.PI * 2 + fi * 0.5;
          rLow.push(pushLocal(Math.cos(ka) * rad * 0.44, rad * 0.14, Math.sin(ka) * rad * 0.44, 0.5, 0.25, tmpCol.r * 0.76, tmpCol.g * 0.76, tmpCol.b * 0.76));
          rMid.push(pushLocal(Math.cos(ka) * rad * 0.62, rad * 0.58, Math.sin(ka) * rad * 0.62, 0.5, 0.70, tmpCol.r * 0.94, tmpCol.g * 0.94, tmpCol.b * 0.94));
        }
        for (let k = 0; k < segs; k++) {
          const kn = (k + 1) % segs;
          idx.push(baseV, rLow[k], rLow[kn], rLow[k], rMid[k], rMid[kn], rLow[k], rMid[kn], rLow[kn], rMid[k], topV, rMid[kn]);
        }
      } else if (kind === 'bell') {
        const segs = 6;
        const calyxV = pushLocal(0, -rad * 0.22, 0, 0.5, 0.0, 0.18, 0.40, 0.20);
        const rNeck = [];
        const rRim = [];
        for (let k = 0; k < segs; k++) {
          const ka = (k / segs) * Math.PI * 2 + fi * 0.4;
          rNeck.push(pushLocal(Math.cos(ka) * rad * 0.42, rad * 0.22, Math.sin(ka) * rad * 0.42, 0.5, 0.35, tmpCol.r * 0.74, tmpCol.g * 0.74, tmpCol.b * 0.74));
          rRim.push(pushLocal(Math.cos(ka) * rad * 0.92, rad * 0.74, Math.sin(ka) * rad * 0.92, 0.5, 0.95, tmpCol.r * 0.96, tmpCol.g * 0.96, tmpCol.b * 0.96));
        }
        for (let k = 0; k < segs; k++) {
          const kn = (k + 1) % segs;
          idx.push(calyxV, rNeck[k], rNeck[kn], rNeck[k], rRim[k], rRim[kn], rNeck[k], rRim[kn], rNeck[kn]);
        }
        const stTop = pushLocal(0, rad * 0.52, 0, 0.5, 0.8, 0.56, 0.46, 0.22);
        for (let k = 0; k < segs; k++) {
          const kn = (k + 1) % segs;
          idx.push(rNeck[k], stTop, rNeck[kn]);
        }
      } else {
        const petals = 5;
        const rotOff = fi * 0.72 + palIdx * 0.4;
        for (let p = 0; p < petals; p++) {
          const pa = rotOff + (p / petals) * Math.PI * 2;
          const ca = Math.cos(pa);
          const sa = Math.sin(pa);
          const paL = pa - 0.38;
          const paR = pa + 0.38;
          const p0 = pushLocal(ca * rad * 0.14, 0.0, sa * rad * 0.14, 0.5, 0.15, tmpCol.r * 0.76, tmpCol.g * 0.76, tmpCol.b * 0.76);
          const p1 = pushLocal(Math.cos(paL) * rad * 0.74, rad * 0.34, Math.sin(paL) * rad * 0.74, 0.18, 0.72, tmpCol.r * 0.92, tmpCol.g * 0.92, tmpCol.b * 0.92);
          const p2 = pushLocal(ca * rad * 0.86, rad * 0.42, sa * rad * 0.86, 0.5, 0.96, tmpCol.r * 0.96, tmpCol.g * 0.96, tmpCol.b * 0.96);
          const p3 = pushLocal(Math.cos(paR) * rad * 0.74, rad * 0.34, Math.sin(paR) * rad * 0.74, 0.82, 0.72, tmpCol.r * 0.92, tmpCol.g * 0.92, tmpCol.b * 0.92);
          idx.push(p0, p1, p2, p0, p2, p3);
        }
        const stTop = pushLocal(0, rad * 0.28, 0, 0.5, 1.0, 0.56, 0.46, 0.20);
        const sr = rad * 0.24;
        const ring = [];
        for (let k = 0; k < 4; k++) {
          const ka = (k / 4) * Math.PI * 2;
          ring.push(pushLocal(Math.cos(ka) * sr, rad * 0.08, Math.sin(ka) * sr, 0.5, 0.8, 0.48, 0.38, 0.16));
        }
        for (let k = 0; k < 4; k++) idx.push(ring[k], ring[(k + 1) % 4], stTop);
      }
    }

    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (typeof H.applySphericalFoliageNormals === 'function') {
      // 注意：writeVertexAO: false 防止 helper 把风铃蓝/香槟金花瓣强行抬亮至 >= 0.50 变成死白糊块！
      H.applySphericalFoliageNormals(g, { x: 0, y: 0.12, z: 0 }, { upBias: 0.45, writeVertexAO: false });
    }
    return g;
  });

  function buildVolumetricFlowerTuft(paletteIdx = 0) {
    const tg = new THREE.Group();
    const baseMesh = new THREE.Mesh(volFoliageBaseGeo, volFoliageBaseMat);
    baseMesh.name = 'window_box_foliage';
    const blGeo = volBlossomGeos[Math.abs(paletteIdx) % volBlossomGeos.length];
    const blossomMesh = new THREE.Mesh(blGeo, volBlossomMat);
    blossomMesh.name = 'window_box_blossom';
    tg.add(baseMesh, blossomMesh);
    return tg;
  }

  const winVineTex = makeCanvasTex(128, 256, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    c.strokeStyle = '#2d6134';
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    c.beginPath();
    for (let y = 0; y <= 236; y += 6) {
      const t = y / 236;
      const x = 64 + Math.sin(t * Math.PI * 1.6) * 14;
      if (y === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    for (let i = 1; i <= 12; i++) {
      const t = i / 12.8;
      const ly = t * 236;
      const lx = 64 + Math.sin(t * Math.PI * 1.6) * 14;
      const side = i % 2 === 0 ? 1 : -1;
      const sz = (1.0 - t * 0.48) * 17;
      c.save();
      c.translate(lx, ly);
      c.rotate(side * 0.85 + 0.2);
      c.fillStyle = i % 3 === 0 ? '#5ba450' : '#33753a';
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(side * sz * 0.4, -sz * 0.65, side * sz * 1.1, -sz * 0.35, side * sz * 1.4, sz * 0.12);
      c.bezierCurveTo(side * sz * 0.95, sz * 0.62, side * sz * 0.3, sz * 0.5, 0, 0);
      c.closePath();
      c.fill();
      c.restore();
    }
  });
  const winVineMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: winVineTex,
    transparent: true,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.78,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(winVineMat, {
      grazingFade: true,
      edgeMin: 0.14,
      edgeMax: 0.34,
      doubleSideSphericalNormal: true,
      sssColor: 0xd8f4b4,
      sssStrength: 0.32,
      cacheTag: 'chenglan_win_vine',
    });
  }
  const winArchedVineGeo = (() => {
    const g = tracker.geo(new THREE.PlaneGeometry(0.18, 0.26, 2, 4));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = 0.5 - p.getY(i) / 0.26;
      p.setY(i, -t * 0.26);
      p.setZ(i, Math.sin(t * Math.PI * 0.85) * 0.045 + t * 0.015);
    }
    g.computeVertexNormals();
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(g, { x: 0, y: -0.10, z: -0.22 }, { upBias: 0.32, innerAO: 0.80, outerAO: 1.04 });
    }
    return g;
  })();

  // 辅助函数：真 3D 凹进木格花窗 / 暖琥珀拱窗 + 双开百叶窗 + 立体木花槽（严格控曝，绝不荧光白！）
  let windowCounter = 0;
  function addWarmWindow(parent, x, y, z, w = 1.15, h = 1.35, rotY = 0, opts = {}) {
    const {
      shutters = true,
      flowerBox = true,
      arched = false,
      shutterMat = shutterBlueMat,
      shutterOpen = 0.24,
      flowerIdx = windowCounter,
    } = opts;
    windowCounter++;

    const wMaps = arched ? warmArchWinMaps : warmRectWinMaps;
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      map: wMaps.map,
      emissiveMap: wMaps.emissiveMap,
      emissive: new THREE.Color(0xe89232),
      emissiveIntensity: 0.62,
      roughness: 0.24,
      metalness: 0.08,
    }));
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    grp.rotation.y = rotY;

    const frameT = 0.092;
    const revealD = 0.18;

    if (arched) {
      // 真拱形玻璃窗洞（精准贴合 near.js 楔形拱石框架，绝无直角边漏出！）
      const hw = w * 0.5;
      const hh = h * 0.5;
      const springLocalY = hh * 0.24;
      const archRise = hh - springLocalY;
      const paneShape = new THREE.Shape();
      paneShape.moveTo(-hw, -hh);
      paneShape.lineTo(hw, -hh);
      paneShape.lineTo(hw, springLocalY);
      paneShape.quadraticCurveTo(hw, springLocalY + archRise * 0.65, 0, hh + 0.06);
      paneShape.quadraticCurveTo(-hw, springLocalY + archRise * 0.65, -hw, springLocalY);
      paneShape.closePath();

      const paneGeo = tracker.geo(new THREE.ShapeGeometry(paneShape, 18));
      // 归一化拱形 UV 至 [0..1]
      const pAttr = paneGeo.attributes.position;
      const uArr = new Float32Array(pAttr.count * 2);
      for (let i = 0; i < pAttr.count; i++) {
        uArr[i * 2] = (pAttr.getX(i) + hw) / Math.max(0.01, w);
        uArr[i * 2 + 1] = (pAttr.getY(i) + hh) / Math.max(0.01, h + 0.06);
      }
      paneGeo.setAttribute('uv', new THREE.BufferAttribute(uArr, 2));

      const backGeo = paneGeo;
      const backReveal = new THREE.Mesh(
        backGeo,
        tracker.mat(new THREE.MeshStandardMaterial({ color: 0x160f0a, roughness: 0.92 }))
      );
      backReveal.position.z = -0.012;
      const pane = new THREE.Mesh(paneGeo, mat);
      pane.position.z = 0.016;

      // 精雕深铜铅条窗棂（纵横铅条 + 拱形上框条）
      const leadMat = quayIronMat;
      const leadV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, h * 0.96, 0.032)), leadMat);
      leadV.position.set(0, 0, 0.040);
      const leadH1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.04, 0.036, 0.032)), leadMat);
      leadH1.position.set(0, springLocalY, 0.040);
      const leadH2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.04, 0.028, 0.028)), leadMat);
      leadH2.position.set(0, -hh * 0.22, 0.040);
      const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.34, 0.11, 0.28)), copingGraniteMat);
      sill.position.set(0, -hh - 0.06, 0.09);
      grp.add(backReveal, pane, leadV, leadH1, leadH2, sill);
    } else {
      // 深凹矩形窗洞暗色背衬与外凸四边精雕实木窗框
      const backReveal = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.04)),
        tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1a130e, roughness: 0.9 }))
      );
      backReveal.position.z = -0.015;
      const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w - 0.04, h - 0.04)), mat);
      pane.position.z = 0.012;

      const jambL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameT, h + frameT * 2, revealD)), darkTimberMat);
      jambL.position.set(-w * 0.5 - frameT * 0.45, 0, revealD * 0.35);
      const jambR = jambL.clone();
      jambR.position.x = w * 0.5 + frameT * 0.45;
      const headFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + frameT * 2.4, frameT * 1.15, revealD + 0.04)), darkTimberMat);
      headFrame.position.set(0, h * 0.5 + frameT * 0.5, revealD * 0.38);
      const headCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + frameT * 3.4, 0.075, revealD + 0.12)), copingGraniteMat);
      headCornice.position.set(0, h * 0.5 + frameT * 1.32, revealD * 0.48);

      const sill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.34, 0.11, 0.28)), copingGraniteMat);
      sill.position.set(0, -h * 0.5 - 0.06, 0.09);
      [-w * 0.38, w * 0.38].forEach((cx) => {
        const corb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.15, 0.18)), darkTimberMat);
        corb.position.set(cx, -h * 0.5 - 0.17, 0.05);
        grp.add(corb);
      });

      const mullV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.046, h - 0.02, 0.042)), darkTimberMat);
      mullV.position.set(0, 0, 0.044);
      const mullH1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.02, 0.042, 0.042)), darkTimberMat);
      mullH1.position.set(0, h * 0.16, 0.044);
      const mullH2 = mullH1.clone();
      mullH2.position.y = -h * 0.18;
      grp.add(backReveal, pane, jambL, jambR, headFrame, headCornice, sill, mullV, mullH1, mullH2);
    }

    // 欧式双开百叶木窗扇（拱窗默认不挂矩形百叶，彻底消除拱框/竖旗穿模！）
    if (shutters && !arched) {
      const sw = Math.min(0.46, w * 0.38);
      const sh = h - 0.02;
      [-1, 1].forEach((side) => {
        const sPiv = new THREE.Group();
        sPiv.position.set(side * (w * 0.5 + frameT * 0.9), 0, 0.12);
        sPiv.rotation.y = side * -shutterOpen;
        const sBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw, sh, 0.036)), shutterMat);
        sBody.position.x = side * (sw * 0.5);
        const sTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw + 0.01, 0.07, 0.048)), shutterMat);
        sTop.position.set(side * (sw * 0.5), sh * 0.5 - 0.035, 0.004);
        const sBot = sTop.clone();
        sBot.position.y = -sh * 0.5 + 0.035;
        sPiv.add(sBody, sTop, sBot);
        for (let lv = 0; lv < 5; lv++) {
          const slat = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw - 0.08, 0.032, 0.048)), shutterMat);
          slat.position.set(side * (sw * 0.5), -sh * 0.34 + lv * (sh * 0.17), 0.014);
          slat.rotation.x = 0.42;
          sPiv.add(slat);
        }
        [-sh * 0.32, sh * 0.32].forEach((hy) => {
          const hinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(sw * 0.55, 0.035, 0.018)), quayIronMat);
          hinge.position.set(side * (sw * 0.28), hy, 0.024);
          sPiv.add(hinge);
        });
        grp.add(sPiv);
      });
    }

    // 窗下欧式锻铁艺花篮 + 倒角实木花槽 + 立体圆润鲜花绿叶簇（告别塑料毛刷花盆！）
    if (flowerBox) {
      const fg = new THREE.Group();
      fg.position.set(0, -h * 0.5 - 0.22, 0.21);
      const bw = w * 0.86;
      const pot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw, 0.17, 0.18)), darkTimberMat);
      const potLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw + 0.06, 0.036, 0.22)), warmWoodMat);
      potLip.position.y = 0.085;
      fg.add(pot, potLip);
      const railTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw + 0.08, 0.022, 0.022)), quayIronMat);
      railTop.position.set(0, 0.11, 0.105);
      const railBot = railTop.clone();
      railBot.position.y = -0.09;
      fg.add(railTop, railBot);
      const barCount = Math.max(4, Math.round(bw / 0.18));
      for (let bi = 0; bi <= barCount; bi++) {
        const bx = -bw * 0.5 + (bi / barCount) * bw;
        const vbar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.016, 0.21, 0.016)), quayIronMat);
        vbar.position.set(bx, 0.01, 0.105);
        fg.add(vbar);
      }
      // 3D 体积腐殖土隆起 + 立体圆瓣花球与弧弯绿叶团（100% 废除交叉纸片！）
      const potSoil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bw - 0.04, 0.04, 0.15)), winSoilMat);
      potSoil.position.y = 0.082;
      fg.add(potSoil);
      const tuftN = Math.max(3, Math.round(bw * 3.4));
      for (let fi = 0; fi < tuftN; fi++) {
        const frac = tuftN > 1 ? fi / (tuftN - 1) : 0.5;
        const fx = (frac - 0.5) * (bw * 0.72);
        const tuft = buildVolumetricFlowerTuft(flowerIdx + fi);
        tuft.position.set(fx, 0.082, (fi % 2 === 0 ? 0.014 : -0.010));
        const sc = 0.84 + ((fi + flowerIdx) % 3) * 0.12;
        tuft.scale.set(sc, sc * (fi === Math.floor(tuftN / 2) ? 1.12 : 0.96), sc * 0.88);
        tuft.rotation.y = (fi * 1.15 + flowerIdx * 0.7);
        fg.add(tuft);
      }
      [-bw * 0.28, bw * 0.28].forEach((vx, vi) => {
        const vn = new THREE.Mesh(winArchedVineGeo, winVineMat);
        vn.position.set(vx, 0.08, 0.105);
        vn.rotation.y = (vi === 0 ? -0.18 : 0.18);
        fg.add(vn);
      });
      grp.add(fg);
    }

    parent.add(grp);
    animWindows.push({ mat, phase: x * 0.7 + y });
    return grp;
  }

  // 全域零招牌门匾规范：保留空壁灯材质列表兼容 update 循环
  const signFrostedGlassMats = [];

  // 辅助函数：欧式老虎窗（实心嵌入前坡屋面绝不穿背坡、人字石板瓦小顶、3D 木格暖窗与屋脊小尖饰）
  function buildDormerWindow(w = 1.02, h = 0.88, mat = roofMat, shutterMat = shutterBlueMat, dDepth = 1.05) {
    const dg = new THREE.Group();
    const depthUse = Math.max(0.72, Math.min(1.38, dDepth));
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, depthUse)), plasterCreamMat);
    body.position.set(0, h * 0.5, -depthUse * 0.5 + 0.12);
    body.castShadow = true;
    // 两侧立面半木镶边柱
    [-w * 0.5, w * 0.5].forEach((sx) => {
      const trim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, h + 0.04, 0.10)), darkTimberMat);
      trim.position.set(sx, h * 0.5, 0.12);
      dg.add(trim);
    });
    // 老虎窗人字石板瓦小顶 + 实心三角山墙封堵
    const dh = Math.min(0.48, w * 0.44);
    const dHalfW = w * 0.5 + 0.16;
    const dSlopeLen = Math.hypot(dHalfW, dh) + 0.06;
    const dAng = Math.atan2(dh, dHalfW);
    const dSlabGeo = tracker.geo(new THREE.BoxGeometry(dSlopeLen, 0.085, depthUse + 0.28));
    const slopeL = new THREE.Mesh(dSlabGeo, mat);
    slopeL.position.set(-dHalfW * 0.5, h + dh * 0.5 + 0.03, -depthUse * 0.5 + 0.16);
    slopeL.rotation.z = dAng;
    const slopeR = new THREE.Mesh(dSlabGeo, mat);
    slopeR.position.set(dHalfW * 0.5, h + dh * 0.5 + 0.03, -depthUse * 0.5 + 0.16);
    slopeR.rotation.z = -dAng;

    const dTri = new THREE.Shape();
    dTri.moveTo(-w * 0.5, 0);
    dTri.lineTo(w * 0.5, 0);
    dTri.lineTo(0, dh + 0.02);
    dTri.closePath();
    const dGableGeo = tracker.geo(new THREE.ExtrudeGeometry(dTri, { depth: depthUse, bevelEnabled: false }));
    dGableGeo.translate(0, h, -depthUse + 0.12);
    const dGable = new THREE.Mesh(dGableGeo, plasterCreamMat);

    // 老虎窗锌铜屋脊与尖饰
    const dRidge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.052, 0.052, depthUse + 0.34, 8)), leadZincMat);
    dRidge.rotation.x = Math.PI * 0.5;
    dRidge.position.set(0, h + dh + 0.055, -depthUse * 0.5 + 0.16);
    const dFinial = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.042, 0.32, 6)), quayIronMat);
    dFinial.position.set(0, h + dh + 0.22, 0.32);
    const dFinialBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.042, 8, 8)), brassFittingsMat);
    dFinialBall.position.set(0, h + dh + 0.11, 0.32);

    // 真 3D 凹进老虎窗格 + 微型花槽
    addWarmWindow(dg, 0, h * 0.50, 0.13, w * 0.68, h * 0.66, 0, {
      shutters: false,
      flowerBox: true,
      shutterMat,
    });
    dg.add(body, dGable, slopeL, slopeR, dRidge, dFinial, dFinialBall);
    return dg;
  }

  // 辅助函数：水密欧式双坡屋顶（100% 实心挤出三角形山墙封堵壁绝无空洞 + 暴露挑檐木椽头 + 石板瓦屋脊饰件 + 可选老虎窗）
  function buildGableRoof(width, depth, height, mat = roofMat, opts = {}) {
    const {
      eaveZ = 0.50,
      eaveX = 0.44,
      withRafters = true,
      withCresting = true,
      dormers = null,
      gableTimber = true,
    } = opts;
    const rg = new THREE.Group();
    const halfD = depth * 0.5;
    const slabT = 0.17;
    const theta = Math.atan2(height, Math.max(0.25, halfD));
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const tanT = Math.tan(theta);

    // 精确沿墙顶 (z = ±halfD, y = 0) 至屋脊 (0, height) 的坡面延伸挑檐（底面严密贴合墙顶，零缝隙！）
    const eaveDrop = eaveZ * tanT;
    const slopeLen = Math.hypot(halfD + eaveZ, height + eaveDrop) + 0.10;
    const midZ = (halfD + eaveZ) * 0.5;
    const midY = (height - eaveDrop) * 0.5;
    const roofW = width + eaveX * 2;
    const pGeo = tracker.geo(new THREE.BoxGeometry(roofW, slabT, slopeLen));

    const frontSlope = new THREE.Mesh(pGeo, mat);
    frontSlope.position.set(0, midY + cosT * slabT * 0.5, midZ + sinT * slabT * 0.5);
    frontSlope.rotation.x = theta;
    frontSlope.castShadow = true;
    frontSlope.receiveShadow = true;

    const backSlope = new THREE.Mesh(pGeo, mat);
    backSlope.position.set(0, midY + cosT * slabT * 0.5, -(midZ + sinT * slabT * 0.5));
    backSlope.rotation.x = -theta;
    backSlope.castShadow = true;

    // 100% 水密实心三角形山墙封堵体（沿整宽挤出，从任意侧视/仰视绝无侧屋顶空洞！）
    const triShape = new THREE.Shape();
    triShape.moveTo(-halfD - 0.02, -0.08);
    triShape.lineTo(halfD + 0.02, -0.08);
    triShape.lineTo(halfD + 0.02, 0.01);
    triShape.lineTo(0, height + 0.05);
    triShape.lineTo(-halfD - 0.02, 0.01);
    triShape.closePath();
    const gableW = Math.max(0.3, width - 0.04);
    const gableGeo = tracker.geo(new THREE.ExtrudeGeometry(triShape, { depth: gableW, bevelEnabled: false }));
    gableGeo.rotateY(Math.PI * 0.5);
    gableGeo.translate(-gableW * 0.5, 0, 0);
    gableGeo.computeVertexNormals();
    const gableSolid = new THREE.Mesh(gableGeo, plasterCreamMat);
    gableSolid.castShadow = true;
    gableSolid.receiveShadow = true;
    rg.add(gableSolid, frontSlope, backSlope);

    // 两侧山墙面暴露半木构人字桁架木梁 + 挑檐斜封檐板（阿姆斯特丹/安纳西风味）
    if (gableTimber) {
      const bLen = Math.hypot(halfD + eaveZ, height + eaveDrop) + 0.08;
      [-1, 1].forEach((side) => {
        const gx = side * (gableW * 0.5 + 0.025);
        // 水平底梁、中系梁与中柱
        const baseTie = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.14, depth + 0.04)), darkTimberMat);
        baseTie.position.set(gx, 0.04, 0);
        const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.12, depth * 0.52)), darkTimberMat);
        collar.position.set(gx, height * 0.48, 0);
        const king = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, height * 0.94, 0.12)), darkTimberMat);
        king.position.set(gx, height * 0.48, 0);
        rg.add(baseTie, collar, king);

        // 山墙外挑斜封檐板（bargeboards）
        const bx = side * (roofW * 0.5 - 0.04);
        const bf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.22, bLen)), darkTimberMat);
        bf.position.set(bx, midY - cosT * 0.04, midZ - sinT * 0.04);
        bf.rotation.x = theta;
        const bb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.22, bLen)), darkTimberMat);
        bb.position.set(bx, midY - cosT * 0.04, -(midZ - sinT * 0.04));
        bb.rotation.x = -theta;
        rg.add(bf, bb);
      });
    }

    // 暴露挑檐木椽头（沿前后檐口整齐出挑 + 铜质檐沟）
    if (withRafters && width >= 2.2) {
      const rafterStep = width > 6.5 ? 0.62 : 0.56;
      const rCount = Math.max(4, Math.floor((roofW - 0.4) / rafterStep));
      const rLen = eaveZ + 0.48;
      const rGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.13, rLen));
      const rCenterZ = halfD + eaveZ - rLen * 0.5 + 0.04;
      const rCenterY = (halfD - rCenterZ) * tanT - 0.07;
      for (let i = 0; i <= rCount; i++) {
        const rx = -roofW * 0.5 + 0.22 + (i / rCount) * (roofW - 0.44);
        const rf = new THREE.Mesh(rGeo, rafterWoodMat);
        rf.position.set(rx, rCenterY, rCenterZ);
        rf.rotation.x = theta;
        const rb = new THREE.Mesh(rGeo, rafterWoodMat);
        rb.position.set(rx, rCenterY, -rCenterZ);
        rb.rotation.x = -theta;
        rg.add(rf, rb);
      }
      // 前檐半圆铜质落水槽
      const gutter = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.065, 0.065, roofW + 0.04, 8, 1, false, 0, Math.PI)),
        copperRingMat
      );
      gutter.rotation.z = Math.PI * 0.5;
      gutter.rotation.x = Math.PI;
      gutter.position.set(0, -eaveDrop + 0.02, halfD + eaveZ + 0.05);
      rg.add(gutter);
    }

    // 石板瓦圆弧脊瓦 + 欧式锻铁屋脊花饰 + 两端尖顶宝珠饰件
    const ridgeY = height + slabT * 0.55;
    const ridge = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, roofW + 0.10, 8)), leadZincMat);
    ridge.rotation.z = Math.PI * 0.5;
    ridge.position.set(0, ridgeY, 0);
    rg.add(ridge);

    if (withCresting) {
      // 屋脊铁艺花冠横栏与竖尖饰
      const crestLen = Math.max(1.2, width - 0.2);
      const crestRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(crestLen, 0.035, 0.035)), quayIronMat);
      crestRail.position.set(0, ridgeY + 0.24, 0);
      rg.add(crestRail);
      const spCount = Math.max(5, Math.floor(crestLen / 0.44));
      for (let si = 0; si <= spCount; si++) {
        const sx = -crestLen * 0.5 + (si / spCount) * crestLen;
        const spike = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.028, 0.26, 4)), quayIronMat);
        spike.position.set(sx, ridgeY + 0.22, 0);
        rg.add(spike);
        if (si % 2 === 0) {
          const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.012, 5, 10)), quayIronMat);
          ring.position.set(sx, ridgeY + 0.16, 0);
          rg.add(ring);
        }
      }
      // 山墙两端高挑欧式屋脊尖塔宝珠饰件
      [-roofW * 0.5 + 0.10, roofW * 0.5 - 0.10].forEach((fx) => {
        const fBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.085, 0.18, 8)), leadZincMat);
        fBase.position.set(fx, ridgeY + 0.14, 0);
        const fRod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.026, 0.62, 6)), quayIronMat);
        fRod.position.set(fx, ridgeY + 0.50, 0);
        const fOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068, 10, 8)), brassFittingsMat);
        fOrb.position.set(fx, ridgeY + 0.36, 0);
        const fTip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.04, 0.18, 6)), brassFittingsMat);
        fTip.position.set(fx, ridgeY + 0.86, 0);
        rg.add(fBase, fRod, fOrb, fTip);
      });
    }

    // 欧式斜屋面老虎窗阵列（精准坐落前坡面，后缘严格止于主脊前侧绝不穿出背坡）
    if (Array.isArray(dormers) && dormers.length > 0) {
      dormers.forEach((dm) => {
        const dz = halfD * (dm.zFrac ?? 0.64);
        const safeDepth = Math.min(1.28, Math.max(0.75, dz - 0.18));
        const dH = Math.min(dm.h || 0.90, height * 0.42);
        const dObj = buildDormerWindow(dm.w || 1.02, dH, mat, dm.shutterMat || shutterBlueMat, safeDepth);
        const dy = Math.max(0.14, (halfD - dz) * tanT - 0.16);
        dObj.position.set(dm.x || 0, dy, dz);
        rg.add(dObj);
      });
    }

    return rg;
  }

  // 1.6 澄岚镇口木石界牌坊（左出口 road: x: -18.8, z: 0.4 对应地标）
  const townGate = new THREE.Group();
  townGate.position.set(-19.4, 0, 0.25);
  townGate.rotation.y = Math.PI * 0.5; // 面向东西官道
  [-2.1, 2.1].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.85, 0.76)), guildStoneMat);
    plinth.position.set(px, 0.42, 0);
    const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.2, 0.24, 5.1, 10)), darkTimberMat);
    col.position.set(px, 2.95, 0);
    col.castShadow = true;
    const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, 1.1, 0.16)), darkTimberMat);
    brace.position.set(px > 0 ? px - 0.42 : px + 0.42, 4.1, 0);
    brace.rotation.z = px > 0 ? 0.58 : -0.58;
    townGate.add(plinth, col, brace);
  });
  const gateBeamMain = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 0.36, 0.38)), darkTimberMat);
  gateBeamMain.position.set(0, 4.75, 0);
  const gateBeamTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.1, 0.26, 0.34)), darkTimberMat);
  gateBeamTop.position.set(0, 5.45, 0);
  const gateRoof = buildGableRoof(6.2, 1.55, 1.05, roofMat, { eaveZ: 0.22, eaveX: 0.30 });
  gateRoof.position.set(0, 5.72, 0);
  townGate.add(gateBeamMain, gateBeamTop, gateRoof);
  root.add(townGate);

  // 1.7 镇西边陲滨水半木商屋（x: -17.0, z: -7.4，石砌勒脚 + 实心山墙 + 老虎窗 + 百叶花窗）
  const westHouse = new THREE.Group();
  westHouse.position.set(-17.0, 0, -7.4);
  const whBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.4, 4.4, 4.6)), halfTimberMat);
  whBody.position.y = 2.2;
  whBody.castShadow = true;
  whBody.receiveShadow = true;
  addStonePlinth(westHouse, 5.4, 4.6, 0.78, { quoinsH: 4.35 });
  const whRoof = buildGableRoof(5.4, 4.6, 2.35, roofMatWarm, {
    eaveZ: 0.38,
    dormers: [{ x: 0, w: 1.04, h: 0.88, shutterMat: shutterOliveMat }],
  });
  whRoof.position.y = 4.4;
  addWarmWindow(westHouse, -1.28, 2.75, 2.31, 1.0, 1.15, 0, { shutterMat: shutterOliveMat });
  addWarmWindow(westHouse, 1.28, 2.75, 2.31, 1.0, 1.15, 0, { shutterMat: shutterOliveMat });
  westHouse.add(whBody, whRoof);
  root.add(westHouse);

  // 1.8 澄岚杂货铺（x: -10.8, z: -6.2，石砌勒脚 + 实心山墙 + 老虎窗 + 真3D凹窗百叶花篮 + 靛蓝米白风动布帘）
  const grocery = new THREE.Group();
  grocery.position.set(-10.8, 0, -6.2);
  const grBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.2, 1.6, 4.8)), guildStoneMat);
  grBase.position.y = 0.8;
  grBase.receiveShadow = true;
  const grUpper = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.4, 3.2, 5.0)), halfTimberMat);
  grUpper.position.y = 3.2;
  grUpper.castShadow = true;
  grUpper.receiveShadow = true;
  addStonePlinth(grocery, 6.2, 4.8, 0.72, { doorGapW: 1.7, quoinsH: 1.62 });
  // 二层悬挑橡木托梁（对齐一楼三拱柱间，避免与 near.js 底层拱套干涉）
  [-2.92, -0.94, 0.94, 2.92].forEach((tx) => {
    const jet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.22, 0.42)), rafterWoodMat);
    jet.position.set(tx, 1.64, 2.46);
    grocery.add(jet);
  });
  const grRoof = buildGableRoof(6.4, 5.0, 2.55, roofMat, {
    eaveZ: 0.36,
    dormers: [{ x: 0, w: 1.08, h: 0.92, shutterMat: shutterBlueMat }],
  });
  grRoof.position.y = 4.8;
  // 门廊挑檐与支柱（补齐门廊木椽头）
  const porchRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(6.4, 0.16, 1.8)), roofMatWarm);
  porchRoof.position.set(0, 2.75, 3.15);
  porchRoof.rotation.x = 0.24;
  for (let pr = 0; pr < 9; pr++) {
    const px = -2.9 + pr * 0.725;
    const pRaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.11, 1.85)), rafterWoodMat);
    pRaf.position.set(px, 2.66, 3.16);
    pRaf.rotation.x = 0.24;
    grocery.add(pRaf);
  }
  // P2-1：多层斜面倒角精雕石柱础几何体构建器（供杂货铺廊柱、古井木柱与肉饼摊立柱共用，告别浅灰生硬裸方块！）
  function buildSculptedStonePlinthGeo(baseR = 0.18, topR = 0.115, height = 0.28, sides = 8) {
    const h = Math.max(0.12, height);
    const pts = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(baseR, 0.0),
      new THREE.Vector2(baseR, h * 0.24),
      new THREE.Vector2(baseR * 0.90, h * 0.36), // 底层 45° 斜面倒角
      new THREE.Vector2(baseR * 0.86, h * 0.56), // 束腰凹槽
      new THREE.Vector2(baseR * 0.92, h * 0.68), // 中层石环凸线
      new THREE.Vector2(topR * 1.12, h * 0.84),  // 上层斜坡滴水倒角
      new THREE.Vector2(topR, h),
      new THREE.Vector2(0.002, h),
    ];
    const g = tracker.geo(new THREE.LatheGeometry(pts, sides));
    g.rotateY(Math.PI / sides);
    g.computeVertexNormals();
    return g;
  }
  const groceryPorchPlinthGeo = buildSculptedStonePlinthGeo(0.20, 0.12, 0.30, 8);
  const wellPostPlinthGeo = buildSculptedStonePlinthGeo(0.175, 0.115, 0.24, 8);
  const stallPostPlinthGeo = buildSculptedStonePlinthGeo(0.165, 0.105, 0.18, 8);

  [-2.8, -0.9, 0.9, 2.8].forEach((px) => {
    const postPlinth = new THREE.Mesh(groceryPorchPlinthGeo, plinthStoneMat);
    postPlinth.position.set(px, 0.0, 3.85);
    postPlinth.castShadow = true;
    postPlinth.receiveShadow = true;
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.1, 2.46, 8)), darkTimberMat);
    post.position.set(px, 1.46, 3.85);
    grocery.add(postPlinth, post);
  });
  // Ultra-3A 精雕杂货铺拼板双扇木门（阶梯石槛 + 雕木门框与门楣 + 镶板拼缝 + 锻铁铆钉长合页 + 黄铜圆环门把）
  const grDoor = new THREE.Group();
  grDoor.position.set(0, 0, 2.42);
  const grSill = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.74, 0.11, 0.28)), copingGraniteMat);
  grSill.position.set(0, 0.055, 0.03);
  const grPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 2.34, 0.11)), darkWoodMat);
  grPanel.position.set(0, 1.24, 0);
  const grCenterSeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.03, 2.30, 0.13)), darkTimberMat);
  grCenterSeam.position.set(0, 1.24, 0.01);
  grDoor.add(grSill, grPanel, grCenterSeam);
  [-0.78, 0.78].forEach((jx) => {
    const jamb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 2.46, 0.20)), darkTimberMat);
    jamb.position.set(jx, 1.28, 0.03);
    grDoor.add(jamb);
  });
  const grLintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.78, 0.18, 0.24)), darkTimberMat);
  grLintel.position.set(0, 2.52, 0.04);
  const grLintelCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.07, 0.28)), copingGraniteMat);
  grLintelCap.position.set(0, 2.63, 0.05);
  grDoor.add(grLintel, grLintelCap);
  // 门扇上下浮雕框板 + 4 条锻铁长合页 + 双黄铜门环
  [-0.36, 0.36].forEach((px, pi) => {
    const upInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.78, 0.035)), warmWoodMat);
    upInset.position.set(px, 1.82, 0.06);
    const loInset = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.52, 0.84, 0.035)), warmWoodMat);
    loInset.position.set(px, 0.72, 0.06);
    const handlePlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 10)), brassFittingsMat);
    handlePlate.rotation.x = Math.PI * 0.5;
    handlePlate.position.set(pi === 0 ? -0.14 : 0.14, 1.18, 0.065);
    const handleRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.012, 6, 14)), brassFittingsMat);
    handleRing.position.set(pi === 0 ? -0.14 : 0.14, 1.13, 0.088);
    grDoor.add(upInset, loInset, handlePlate, handleRing);
    [0.58, 1.96].forEach((hy) => {
      const hinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.06, 0.025)), quayIronMat);
      hinge.position.set(pi === 0 ? -0.50 : 0.50, hy, 0.068);
      grDoor.add(hinge);
    });
  });
  addWarmWindow(grocery, -1.8, 3.65, 2.51, 1.12, 1.22, 0, { shutterMat: shutterBlueMat });
  addWarmWindow(grocery, 1.8, 3.65, 2.51, 1.12, 1.22, 0, { shutterMat: shutterBlueMat });
  addWarmWindow(grocery, -1.85, 1.45, 2.42, 1.02, 1.02, 0, { shutters: false, flowerBox: true });
  // 门廊 5 片深靛蓝古法亚麻风动布帘 + 暖金下摆滚边（零现代蓝白条纹！）
  const indigoCloth = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1e3a63, roughness: 0.88, side: THREE.DoubleSide }));
  const indigoClothAlt = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x264878, roughness: 0.88, side: THREE.DoubleSide }));
  const curtainTrimMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xdcb464, roughness: 0.56, metalness: 0.35, side: THREE.DoubleSide }));
  for (let i = 0; i < 5; i++) {
    const piv = new THREE.Group();
    piv.position.set(-2.1 + i * 1.05, 2.58, 3.82);
    const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.86, 0.92)), i % 2 === 0 ? indigoCloth : indigoClothAlt);
    cloth.position.y = -0.46;
    const hemTrim = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.86, 0.055)), curtainTrimMat);
    hemTrim.position.set(0, -0.87, 0.004);
    piv.add(cloth, hemTrim);
    grocery.add(piv);
    animCurtains.push({ group: piv, phase: i * 1.15 });
  }
  // 杂货铺前加固条框木箱与药草竹篮
  const herbGreenMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3f7d42, roughness: 0.88 }));
  const basketMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb68b54, roughness: 0.9 }));
  [-2.1, 2.0].forEach((bx, bi) => {
    const crateGrp = new THREE.Group();
    crateGrp.position.set(bx, 0, 3.15);
    const crate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.64, 0.68)), warmWoodMat);
    crate.position.y = 0.34;
    const crateTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.88, 0.06, 0.74)), darkTimberMat);
    crateTop.position.y = 0.66;
    const crateBot = crateTop.clone();
    crateBot.position.y = 0.04;
    crateGrp.add(crate, crateTop, crateBot);
    [-0.39, 0.39].forEach((cx) => {
      const stile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.07, 0.64, 0.74)), darkTimberMat);
      stile.position.set(cx, 0.35, 0);
      crateGrp.add(stile);
    });
    const bsk = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.36, 0.28, 0.42, 12)), basketMat);
    bsk.position.set(bx + (bi === 0 ? 0.75 : -0.78), 0.21, 3.25);
    const herbs = new THREE.Mesh(tracker.geo(new THREE.DodecahedronGeometry(0.32, 0)), herbGreenMat);
    herbs.position.set(bsk.position.x, 0.46, bsk.position.z);
    herbs.scale.set(1.1, 0.65, 1.1);
    grocery.add(crateGrp, bsk, herbs);
  });
  grocery.add(grBase, grUpper, grRoof, porchRoof, grDoor);
  root.add(grocery);

  // 1.9 澄岚樟木老井重塑（多级八角石阶 + 错缝石砌青苔法线与粗糙度分层 + 厚楔形石沿 + 斜撑榫卯手摇辘轳实木铁箍桶）
  const mossyMasonryCanvas = document.createElement('canvas');
  mossyMasonryCanvas.width = 256;
  mossyMasonryCanvas.height = 256;
  const mossyMasonryRoughCanvas = document.createElement('canvas');
  mossyMasonryRoughCanvas.width = 256;
  mossyMasonryRoughCanvas.height = 256;
  {
    const mc = mossyMasonryCanvas.getContext('2d');
    const mrc = mossyMasonryRoughCanvas.getContext('2d');
    mc.fillStyle = '#202422';
    mc.fillRect(0, 0, 256, 256);
    mrc.fillStyle = 'rgb(250,250,250)';
    mrc.fillRect(0, 0, 256, 256);
    let ms = 90211;
    const mr = () => { ms = (ms * 16807) % 2147483647; return (ms - 1) / 2147483646; };
    const rows = 6;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      let x = -(r % 2) * 28;
      const dampRow = r >= 4;
      while (x < 256) {
        const bw = 44 + Math.floor(mr() * 28);
        const shade = Math.round((134 + (mr() - 0.5) * 38) * (dampRow ? 0.86 : 1.0));
        const warm = Math.floor(mr() * 14);
        mc.fillStyle = `rgb(${shade + warm}, ${shade + 4}, ${shade - 8})`;
        mc.fillRect(x + 2, r * rh + 2, bw - 4, rh - 4);
        // 干石 0.78–0.92 vs 下沿潮润青苔石 0.56–0.70 粗糙度分层
        const rStone = dampRow ? Math.round(146 + mr() * 34) : Math.round(198 + mr() * 34);
        mrc.fillStyle = `rgb(${Math.min(242, rStone + 16)}, ${Math.min(242, rStone + 16)}, ${Math.min(242, rStone + 16)})`;
        mrc.fillRect(x + 2, r * rh + 2, bw - 4, rh - 4);
        mrc.fillStyle = `rgb(${rStone}, ${rStone}, ${rStone})`;
        mrc.fillRect(x + 5, r * rh + 5, Math.max(4, bw - 10), Math.max(4, rh - 10));
        // 细粒凿痕点斑
        for (let k = 0; k < 10; k++) {
          const sx = x + 4 + mr() * Math.max(2, bw - 8);
          const sy = r * rh + 4 + mr() * Math.max(2, rh - 8);
          mc.fillStyle = k % 2 === 0 ? 'rgba(244,240,228,0.15)' : 'rgba(18,20,16,0.24)';
          mc.fillRect(sx, sy, 2.2, 2.2);
          const rv = k % 2 === 0 ? Math.max(138, rStone - 12) : Math.min(246, rStone + 16);
          mrc.fillStyle = `rgb(${rv},${rv},${rv})`;
          mrc.fillRect(sx, sy, 2.4, 2.4);
        }
        // 块石凿面微高光与底缝深凹 AO
        mc.fillStyle = 'rgba(255,250,235,0.18)';
        mc.fillRect(x + 3, r * rh + 3, bw - 6, 3.5);
        mc.fillStyle = 'rgba(12,14,12,0.46)';
        mc.fillRect(x + 3, (r + 1) * rh - 5, bw - 6, 3.5);
        x += bw;
      }
    }
    // 底部与石缝湿润青苔斑痕
    for (let i = 0; i < 42; i++) {
      const mx = mr() * 256;
      const my = 128 + mr() * 128;
      const rad = 10 + mr() * 26;
      const mg = mc.createRadialGradient(mx, my, 2, mx, my, rad);
      mg.addColorStop(0, 'rgba(54, 94, 48, 0.56)');
      mg.addColorStop(0.6, 'rgba(46, 78, 42, 0.28)');
      mg.addColorStop(1, 'rgba(46, 78, 42, 0)');
      mc.fillStyle = mg;
      mc.beginPath();
      mc.arc(mx, my, rad, 0, Math.PI * 2);
      mc.fill();
    }
  }
  const mossyMasonryTex = new THREE.CanvasTexture(mossyMasonryCanvas);
  mossyMasonryTex.wrapS = THREE.RepeatWrapping;
  mossyMasonryTex.wrapT = THREE.RepeatWrapping;
  mossyMasonryTex.repeat.set(2.4, 1.2);
  if ('SRGBColorSpace' in THREE) mossyMasonryTex.colorSpace = THREE.SRGBColorSpace;
  mossyMasonryTex.anisotropy = 4;
  mossyMasonryTex.needsUpdate = true;
  tracker.tex(mossyMasonryTex);
  const mossyMasonryNorm = createSobelNormalTex(mossyMasonryCanvas, 3.6, 2.4, 1.2);
  const mossyMasonryRough = new THREE.CanvasTexture(mossyMasonryRoughCanvas);
  mossyMasonryRough.wrapS = THREE.RepeatWrapping;
  mossyMasonryRough.wrapT = THREE.RepeatWrapping;
  mossyMasonryRough.repeat.set(2.4, 1.2);
  if ('NoColorSpace' in THREE) mossyMasonryRough.colorSpace = THREE.NoColorSpace;
  mossyMasonryRough.anisotropy = 4;
  mossyMasonryRough.needsUpdate = true;
  tracker.tex(mossyMasonryRough);

  const wellStoneLightMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: mossyMasonryTex,
    ...(mossyMasonryNorm ? { normalMap: mossyMasonryNorm, normalScale: new THREE.Vector2(1.02, 1.02) } : {}),
    roughnessMap: mossyMasonryRough,
    color: 0xc8c2b6,
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.24,
  }));
  const wellStoneDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: mossyMasonryTex,
    ...(mossyMasonryNorm ? { normalMap: mossyMasonryNorm, normalScale: new THREE.Vector2(1.08, 1.08) } : {}),
    roughnessMap: mossyMasonryRough,
    color: 0xa39f94,
    roughness: 1.0,
    metalness: 0.03,
    envMapIntensity: 0.24,
  }));

  // 实木桶板纹理 + 法线（告别塑料桶！）
  const staveCanvas = document.createElement('canvas');
  staveCanvas.width = 256;
  staveCanvas.height = 128;
  {
    const sc = staveCanvas.getContext('2d');
    const staves = 12;
    const sw = 256 / staves;
    for (let i = 0; i < staves; i++) {
      const v = (i * 19) % 24;
      sc.fillStyle = `rgb(${112 + v}, ${74 + Math.floor(v * 0.7)}, ${44 + Math.floor(v * 0.4)})`;
      sc.fillRect(i * sw, 0, sw, 128);
      sc.fillStyle = 'rgba(20, 10, 4, 0.55)';
      sc.fillRect(i * sw, 0, 2.5, 128);
      sc.fillStyle = 'rgba(245, 222, 188, 0.09)';
      sc.fillRect(i * sw + 3, 0, 3, 128);
    }
  }
  const staveTex = new THREE.CanvasTexture(staveCanvas);
  if ('SRGBColorSpace' in THREE) staveTex.colorSpace = THREE.SRGBColorSpace;
  staveTex.needsUpdate = true;
  tracker.tex(staveTex);
  const staveNorm = createSobelNormalTex(staveCanvas, 2.4, 1, 1);
  const staveBucketMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: staveTex,
    ...(staveNorm ? { normalMap: staveNorm, normalScale: new THREE.Vector2(0.75, 0.75) } : {}),
    roughness: 0.74,
    metalness: 0.04,
  }));

  const wellGroup = new THREE.Group();
  wellGroup.position.set(-5.85, 0, -2.55);

  // 多级八角石阶底座（二级错层八角石台 + P2-1 贴地柔和八角接触阴影 Contact AO，彻底消除古井台漂浮感！）
  const wellBaseAoTex = makeCanvasTex(256, 256, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    const rg = c.createRadialGradient(cw * 0.5, ch * 0.5, cw * 0.26, cw * 0.5, ch * 0.5, cw * 0.49);
    rg.addColorStop(0.0, 'rgba(18, 22, 30, 0.62)');
    rg.addColorStop(0.58, 'rgba(18, 22, 30, 0.54)');
    rg.addColorStop(0.82, 'rgba(18, 22, 30, 0.22)');
    rg.addColorStop(1.0, 'rgba(18, 22, 30, 0.0)');
    c.fillStyle = rg;
    c.fillRect(0, 0, cw, ch);
  }, { srgb: false });
  const wellBaseAoGeo = tracker.geo(new THREE.PlaneGeometry(4.36, 4.36));
  wellBaseAoGeo.rotateX(-Math.PI * 0.5);
  const wellBaseAo = new THREE.Mesh(wellBaseAoGeo, tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x141822,
    alphaMap: wellBaseAoTex,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })));
  wellBaseAo.name = 'ancient_well_base_contact_ao';
  wellBaseAo.position.y = 0.017; // 高于 mainStreet 0.010，贴地柔和环绕八角井台
  wellBaseAo.renderOrder = 3;
  wellGroup.add(wellBaseAo);

  const wellFoundation = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.74, 1.80, 0.14, 8)), stoneBankMat);
  wellFoundation.rotation.y = Math.PI / 8;
  wellFoundation.position.y = -0.05; // 深扎北侧草坡 baseGround (-0.05) 以下，100% 杜绝北沿悬缝
  wellFoundation.receiveShadow = true;
  const wellStep1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.64, 1.72, 0.14, 8)), wellStoneDarkMat);
  wellStep1.rotation.y = Math.PI / 8;
  wellStep1.position.y = 0.07;
  wellStep1.receiveShadow = true;
  const wellStep2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.32, 1.38, 0.14, 8)), wellStoneLightMat);
  wellStep2.rotation.y = Math.PI / 8;
  wellStep2.position.y = 0.20;
  wellStep2.receiveShadow = true;
  wellGroup.add(wellFoundation, wellStep1, wellStep2);

  // 3 层错缝手工石砌井壁（每层 10 块立体错缝弧石 + 内部暗石井筒，配青苔法线）
  const wellInnerCore = new THREE.Mesh(
    tracker.geo(new THREE.CylinderGeometry(0.84, 0.88, 0.86, 12)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b3d38, roughness: 0.96 }))
  );
  wellInnerCore.position.y = 0.68;
  wellGroup.add(wellInnerCore);

  const courseCount = 3;
  const stonesPerCourse = 10;
  for (let c = 0; c < courseCount; c++) {
    const cy = 0.39 + c * 0.255;
    const rad = 0.94 - c * 0.015;
    const angOff = (c % 2) * (Math.PI / stonesPerCourse);
    for (let s = 0; s < stonesPerCourse; s++) {
      const a = (s / stonesPerCourse) * Math.PI * 2 + angOff;
      const bw = 0.52 + ((s + c) % 2) * 0.04;
      const bd = 0.26 + (s % 3 === 0 ? 0.025 : 0);
      const blk = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(bw, 0.225, bd)),
        (s + c) % 2 === 0 ? wellStoneLightMat : wellStoneDarkMat
      );
      blk.position.set(Math.sin(a) * rad, cy, Math.cos(a) * rad);
      blk.rotation.y = a;
      blk.castShadow = true;
      blk.receiveShadow = true;
      wellGroup.add(blk);
    }
  }

  // 8 块厚实雕凿梯形石沿压顶（彻底取代光滑灰白救生圈！）
  const copingSegs = 8;
  const copeShape = new THREE.Shape();
  copeShape.moveTo(-0.36, -0.18);
  copeShape.lineTo(0.36, -0.18);
  copeShape.lineTo(0.46, 0.18);
  copeShape.lineTo(-0.46, 0.18);
  copeShape.closePath();
  const copeGeo = tracker.geo(new THREE.ExtrudeGeometry(copeShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 2,
  }));
  copeGeo.rotateX(Math.PI * 0.5);
  for (let i = 0; i < copingSegs; i++) {
    const a = (i / copingSegs) * Math.PI * 2 + Math.PI / copingSegs;
    const slab = new THREE.Mesh(copeGeo, i % 2 === 0 ? wellStoneLightMat : wellStoneDarkMat);
    slab.position.set(Math.sin(a) * 0.94, 1.18, Math.cos(a) * 0.94);
    slab.rotation.y = a;
    slab.castShadow = true;
    slab.receiveShadow = true;
    wellGroup.add(slab);
  }

  // 深邃静谧井底水镜（克制金属度 metalness = 0.22，自然清泉微光）
  const wellInterior = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.76, 16)),
    tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0d2730, roughness: 0.18, metalness: 0.22 }))
  );
  wellInterior.rotation.x = -Math.PI * 0.5;
  wellInterior.position.y = 0.52;
  wellGroup.add(wellInterior);

  // 榫卯斜撑樟木井架（P2-1 多层斜面倒角精雕石柱础 + 立柱 + 45° 双斜撑 + 过梁 + 精工低频鱼鳞瓦顶防锯齿！）
  [-0.98, 0.98].forEach((wx) => {
    const sideSign = wx < 0 ? 1 : -1;
    const shoe = new THREE.Mesh(wellPostPlinthGeo, wellStoneDarkMat);
    shoe.position.set(wx, 1.12, 0);
    shoe.castShadow = true;
    shoe.receiveShadow = true;
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 1.98, 0.15)), darkTimberMat);
    post.position.set(wx, 2.27, 0);
    post.castShadow = true;
    // 斜撑榫卯（内倾托住顶横梁 + 前后小斜撑托檐）
    const knee = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, 0.66, 0.10)), darkTimberMat);
    knee.position.set(wx + sideSign * 0.24, 2.86, 0);
    knee.rotation.z = sideSign * -0.78;
    // 铁箍轴承托架
    const brk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.16, 0.19)), quayIronMat);
    brk.position.set(wx, 2.32, 0);
    wellGroup.add(shoe, post, knee, brk);
  });
  const wellCrossBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.16, 0.16, 0.18)), darkTimberMat);
  wellCrossBeam.position.set(0, 3.10, 0);
  // 老井小瓦顶专用低重复度鱼鳞瓦材质（1.4×1.0，彻底消除高频摩尔纹锯齿！）
  const wellSlateTex = cloneTex(euroSlateTex, 1.4, 1.0);
  wellSlateTex.generateMipmaps = true;
  wellSlateTex.minFilter = THREE.LinearMipmapLinearFilter;
  wellSlateTex.anisotropy = 4;
  const wellSlateNorm = cloneOptTex(euroSlateNorm, 1.4, 1.0);
  const wellRoofMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: wellSlateTex,
    ...(wellSlateNorm ? { normalMap: wellSlateNorm, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
    ...(worldTex?.roughness?.ashlar ? { roughnessMap: cloneOptTex(worldTex.roughness.ashlar, 1.4, 1.0) } : {}),
    roughness: 0.68,
    metalness: 0.12,
  }));
  const wellRoof = buildGableRoof(2.10, 1.80, 0.88, wellRoofMat, { eaveZ: 0.28, eaveX: 0.20, withCresting: false });
  wellRoof.position.set(0, 3.16, 0);
  wellGroup.add(wellCrossBeam, wellRoof);

  // 可真实旋转的手摇木辘轳（带缠绕麻绳圈 + 铁轴 + 曲柄铁臂 + 车削木握把）
  const ropeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xbda074, roughness: 0.94 }));
  const wellWindlass = new THREE.Group();
  wellWindlass.position.set(0, 2.32, 0);
  const drum = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.125, 0.125, 1.78, 12)), warmWoodMat);
  drum.rotation.z = Math.PI * 0.5;
  const axle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.032, 0.032, 2.24, 8)), quayIronMat);
  axle.rotation.z = Math.PI * 0.5;
  wellWindlass.add(drum, axle);
  // 辘轳卷筒上缠绕 7 圈麻绳纹理细节
  for (let rc = -3; rc <= 3; rc++) {
    const coil = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.018, 6, 16)), ropeMat);
    coil.rotation.y = Math.PI * 0.5;
    coil.position.x = rc * 0.042;
    wellWindlass.add(coil);
  }
  const crankArm = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.045, 0.42, 0.06)), quayIronMat);
  crankArm.position.set(1.12, 0.18, 0);
  const crankHandle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.044, 0.28, 10)), warmWoodMat);
  crankHandle.rotation.z = Math.PI * 0.5;
  crankHandle.position.set(1.26, 0.36, 0);
  wellWindlass.add(crankArm, crankHandle);

  // 垂直麻绳与实木双铁箍水桶（自然清泉暗反光水面，彻底告别塑料桶！）
  const wellRope = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 1.0, 6)), ropeMat);
  wellRope.scale.y = 1.18;
  wellRope.position.set(0, 1.73, 0);
  const wellBucket = new THREE.Group();
  wellBucket.position.set(0, 0.96, 0);
  const bucketBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.185, 0.38, 14)), staveBucketMat);
  bucketBody.castShadow = true;
  // 上下两道铆钉黑铁桶箍
  [-0.09, 0.09].forEach((hy, hi) => {
    const hoop = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(hi === 0 ? 0.205 : 0.228, 0.014, 6, 18)),
      quayIronMat
    );
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = hy;
    wellBucket.add(hoop);
  });
  const bucketWaterMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b7888,
    roughness: 0.16,
    metalness: 0.22,
  }));
  const bucketWater = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(0.215, 14)), bucketWaterMat);
  bucketWater.rotation.x = -Math.PI * 0.5;
  bucketWater.position.y = 0.145;
  const bucketHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.22, 0.015, 6, 16, Math.PI)), quayIronMat);
  bucketHandle.position.y = 0.17;
  wellBucket.add(bucketBody, bucketWater, bucketHandle);
  wellGroup.add(wellWindlass, wellRope, wellBucket);
  root.add(wellGroup);

  // 1.10 澄岚冒险者公会门面楼（中央出口 chenglan_guild: x: -2.6, z: -2.1，真拱暖琥珀铅条窗 + 实木窗间竖旗柱 + 厚雕木框招牌壁灯，已移除堵死右窗的小木告示板！）
  const guild = new THREE.Group();
  guild.position.set(-2.6, 0, -6.8);
  const gFloor1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(8.6, 3.4, 5.8)), guildStoneMat);
  gFloor1.position.y = 1.7;
  gFloor1.castShadow = true;
  gFloor1.receiveShadow = true;
  addStonePlinth(guild, 8.6, 5.8, 0.82, { doorGapW: 3.1, quoinsH: 3.4 });
  const gFloor2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.0, 3.3, 6.2)), halfTimberMat);
  gFloor2.position.y = 5.0;
  gFloor2.castShadow = true;
  gFloor2.receiveShadow = true;
  const gRoof = buildGableRoof(9.0, 6.2, 3.15, roofMat, {
    eaveZ: 0.42,
    dormers: [
      { x: -2.25, w: 1.12, h: 0.96, shutterMat: shutterWineMat },
      { x: 2.25, w: 1.12, h: 0.96, shutterMat: shutterWineMat },
    ],
  });
  gRoof.position.y = 6.65;
  // 二层腰线木挑檐、窗间实木挂旗立柱（x=-1.4, +1.4 对应世界 x=-4.00, -1.20）与原木斜撑
  const gBelt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(9.18, 0.18, 6.38)), darkTimberMat);
  gBelt.position.y = 3.40;
  guild.add(gBelt);
  [-1.40, 1.40].forEach((px) => {
    // 立柱底部严格止于招牌顶檐之上（y = 4.56..6.56），100% 彻底杜绝劈穿公会双斧招牌！
    const pierCol = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 2.00, 0.22)), darkTimberMat);
    pierCol.position.set(px, 5.56, 3.12);
    pierCol.castShadow = true;
    const pierBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.10, 0.26)), darkTimberMat);
    pierBase.position.set(px, 4.58, 3.14);
    const pierCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.12, 0.28)), darkTimberMat);
    pierCap.position.set(px, 6.56, 3.14);
    guild.add(pierCol, pierBase, pierCap);
  });
  [-3.9, -2.05, 2.05, 3.9].forEach((bx) => {
    const strut = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 1.15, 0.22)), darkTimberMat);
    strut.position.set(bx, 2.98, 3.00);
    strut.rotation.x = -0.48;
    guild.add(strut);
  });
  // 灰岩正门二级倒角石阶（专属手凿灰岩条石 PBR + 悬挑踏沿石板 + 踏下深凹砂浆暗槽 AO，严守 y=0.22/0.44 零穿模）与圆拱双开橡木包铁大门
  const gStep1Geo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(3.2, 0.17, 1.13)), 3.2, 0.17, 1.13, 1.5, 1.0);
  const gStep1 = new THREE.Mesh(gStep1Geo, guildStepMat);
  gStep1.position.set(0, 0.085, 3.34);
  gStep1.receiveShadow = true;
  const gStep1NosingGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(3.28, 0.055, 1.20)), 3.28, 0.055, 1.20, 1.5, 1.0);
  const gStep1Nosing = new THREE.Mesh(gStep1NosingGeo, copingGraniteMat);
  gStep1Nosing.position.set(0, 0.1075, 0.025);
  gStep1Nosing.castShadow = true;
  gStep1Nosing.receiveShadow = true;
  const gStep1RiserAo = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.22, 0.022, 1.15)), darkMortarMat);
  gStep1RiserAo.position.set(0, 0.073, 0.006);
  gStep1.add(gStep1Nosing, gStep1RiserAo);

  const gStep2Geo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(2.7, 0.17, 0.70)), 2.7, 0.17, 0.70, 1.5, 1.0);
  const gStep2 = new THREE.Mesh(gStep2Geo, guildStepMat);
  gStep2.position.set(0, 0.305, 3.11);
  gStep2.receiveShadow = true;
  const gStep2NosingGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(2.78, 0.055, 0.77)), 2.78, 0.055, 0.77, 1.5, 1.0);
  const gStep2Nosing = new THREE.Mesh(gStep2NosingGeo, copingGraniteMat);
  gStep2Nosing.position.set(0, 0.1075, 0.025);
  gStep2Nosing.castShadow = true;
  gStep2Nosing.receiveShadow = true;
  const gStep2RiserAo = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.72, 0.022, 0.72)), darkMortarMat);
  gStep2RiserAo.position.set(0, 0.073, 0.006);
  gStep2.add(gStep2Nosing, gStep2RiserAo);

  const gDoorGroup = new THREE.Group();
  const doorSpringY = 1.92;
  const doorApexY = 2.88;
  const doorHalfW = 1.13;
  // 圆拱内凹深木门洞背框（精准贴合 near.js 楔形拱石内弧，零矩形黑角！）
  const archRevealShape = new THREE.Shape();
  archRevealShape.moveTo(-doorHalfW - 0.04, 0.42);
  archRevealShape.lineTo(doorHalfW + 0.04, 0.42);
  archRevealShape.lineTo(doorHalfW + 0.04, doorSpringY);
  archRevealShape.absellipse(0, doorSpringY, doorHalfW + 0.04, doorApexY - doorSpringY + 0.04, 0, Math.PI, false, 0);
  archRevealShape.closePath();
  const gDoorReveal = new THREE.Mesh(
    tracker.geo(new THREE.ExtrudeGeometry(archRevealShape, { depth: 0.18, bevelEnabled: false, curveSegments: 20 })),
    darkTimberMat
  );
  gDoorReveal.position.set(0, 0, 2.84);

  // 圆拱双开竖纹拼接实木橡木门板（自绘 8 条竖向拼板木纹 + Sobel 法线 + 铆钉锻铁包边铰链！）
  const archDoorShape = new THREE.Shape();
  archDoorShape.moveTo(-doorHalfW + 0.02, 0.44);
  archDoorShape.lineTo(doorHalfW - 0.02, 0.44);
  archDoorShape.lineTo(doorHalfW - 0.02, doorSpringY);
  archDoorShape.absellipse(0, doorSpringY, doorHalfW - 0.02, doorApexY - doorSpringY - 0.02, 0, Math.PI, false, 0);
  archDoorShape.closePath();
  const archDoorGeo = tracker.geo(new THREE.ExtrudeGeometry(archDoorShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  // 归一化门板 UV 至 [0..1] 确保 8 条竖向拼接橡木板笔直立纹呈现
  {
    const pa = archDoorGeo.attributes.position;
    const ua = new Float32Array(pa.count * 2);
    const doorSpanW = (doorHalfW - 0.02) * 2;
    const doorSpanH = doorApexY - 0.44;
    for (let i = 0; i < pa.count; i++) {
      ua[i * 2] = (pa.getX(i) + (doorHalfW - 0.02)) / Math.max(0.01, doorSpanW);
      ua[i * 2 + 1] = (pa.getY(i) - 0.44) / Math.max(0.01, doorSpanH);
    }
    archDoorGeo.setAttribute('uv', new THREE.BufferAttribute(ua, 2));
  }
  const guildDoorCanvas = document.createElement('canvas');
  guildDoorCanvas.width = 256;
  guildDoorCanvas.height = 256;
  {
    const dc = guildDoorCanvas.getContext('2d');
    const planks = 8;
    const pw = 256 / planks;
    let ds = 48133;
    const dr = () => { ds = (ds * 16807) % 2147483647; return (ds - 1) / 2147483646; };
    for (let p = 0; p < planks; p++) {
      const x0 = p * pw;
      const tone = 74 + Math.floor(dr() * 20);
      const grad = dc.createLinearGradient(x0, 0, x0 + pw, 0);
      grad.addColorStop(0.0, `rgb(${tone - 16}, ${Math.floor(tone * 0.62) - 10}, ${Math.floor(tone * 0.38) - 6})`);
      grad.addColorStop(0.18, `rgb(${tone + 8}, ${Math.floor(tone * 0.68) + 4}, ${Math.floor(tone * 0.42) + 2})`);
      grad.addColorStop(0.84, `rgb(${tone}, ${Math.floor(tone * 0.64)}, ${Math.floor(tone * 0.40)})`);
      grad.addColorStop(1.0, `rgb(${tone - 22}, ${Math.floor(tone * 0.56) - 12}, ${Math.floor(tone * 0.34) - 8})`);
      dc.fillStyle = grad;
      dc.fillRect(x0, 0, pw, 256);
      // 竖向橡木细纤维纹理与木节
      for (let s = 0; s < 14; s++) {
        const sx = x0 + 3 + dr() * (pw - 6);
        dc.strokeStyle = s % 2 === 0 ? 'rgba(22, 11, 5, 0.24)' : 'rgba(218, 174, 120, 0.10)';
        dc.lineWidth = 1.0 + dr() * 0.8;
        dc.beginPath();
        dc.moveTo(sx, 0);
        dc.bezierCurveTo(sx + (dr() - 0.5) * 4, 85, sx + (dr() - 0.5) * 4, 170, sx, 256);
        dc.stroke();
      }
      // 竖向拼缝暗槽 + 右沿微高光倒角
      dc.fillStyle = 'rgba(14, 7, 3, 0.72)';
      dc.fillRect(x0, 0, 2.4, 256);
      dc.fillStyle = 'rgba(235, 198, 146, 0.14)';
      dc.fillRect(x0 + 2.6, 0, 1.6, 256);
    }
    // 双开门中央深暗中缝阴影
    dc.fillStyle = 'rgba(10, 5, 2, 0.85)';
    dc.fillRect(126, 0, 4, 256);
  }
  const guildDoorTex = new THREE.CanvasTexture(guildDoorCanvas);
  if ('SRGBColorSpace' in THREE) guildDoorTex.colorSpace = THREE.SRGBColorSpace;
  guildDoorTex.anisotropy = 4;
  guildDoorTex.needsUpdate = true;
  tracker.tex(guildDoorTex);
  const guildDoorNorm = createSobelNormalTex(guildDoorCanvas, 2.6, 1, 1);
  const guildOakDoorMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: guildDoorTex,
    ...(guildDoorNorm ? { normalMap: guildDoorNorm, normalScale: new THREE.Vector2(0.82, 0.82) } : {}),
    roughness: 0.70,
    metalness: 0.05,
  }));
  const gDoorPanel = new THREE.Mesh(archDoorGeo, guildOakDoorMat);
  gDoorPanel.position.set(0, 0, 2.94);

  // 中缝锻铁压条 + 左右对称铆钉包铁铰链带 + 双黄铜门环
  const doorSeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.064, doorApexY - 0.48, 0.048)), quayIronMat);
  doorSeam.position.set(0, (doorApexY + 0.44) * 0.5, 3.075);
  gDoorGroup.add(gDoorReveal, gDoorPanel, doorSeam);

  const doorRivetGeo = tracker.geo(new THREE.SphereGeometry(0.017, 6, 5));
  const ironFinialGeo = tracker.geo(new THREE.ConeGeometry(0.048, 0.11, 4));
  // 底部包铁防踢护板（带一排铁铆钉）
  const kickPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.14, 0.16, 0.032)), quayIronMat);
  kickPlate.position.set(0, 0.53, 3.08);
  gDoorGroup.add(kickPlate);
  for (let rx = -0.96; rx <= 0.961; rx += 0.24) {
    const kr = new THREE.Mesh(doorRivetGeo, brassFittingsMat);
    kr.position.set(rx, 0.56, 3.096);
    gDoorGroup.add(kr);
  }
  // 三道左右对开锻铁长合页带 + 枪头尾饰 + 锻铁铆钉阵列
  [0.92, 1.56, 2.16].forEach((hy, si) => {
    const halfSpan = si === 2 ? 0.84 : 1.02;
    const strapW = halfSpan - 0.10;
    [-1, 1].forEach((side) => {
      const cx = side * (halfSpan - strapW * 0.5);
      const strap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(strapW, 0.082, 0.036)), quayIronMat);
      strap.position.set(cx, hy, 3.08);
      const tip = new THREE.Mesh(ironFinialGeo, quayIronMat);
      tip.rotation.z = side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      tip.scale.set(1.0, 1.0, 0.45);
      tip.position.set(side * 0.09, hy, 3.08);
      gDoorGroup.add(strap, tip);
      for (let k = 0; k < 4; k++) {
        const rv = new THREE.Mesh(doorRivetGeo, quayIronMat);
        rv.position.set(side * (0.18 + k * (strapW * 0.24)), hy, 3.102);
        gDoorGroup.add(rv);
      }
    });
  });
  // 中缝垂直铁铆钉与双黄铜门环
  for (let ry = 0.72; ry <= 2.62; ry += 0.30) {
    const sr = new THREE.Mesh(doorRivetGeo, brassFittingsMat);
    sr.position.set(0, ry, 3.102);
    gDoorGroup.add(sr);
  }
  [-0.28, 0.28].forEach((kx) => {
    const plate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.032, 10)), brassFittingsMat);
    plate.rotation.x = Math.PI * 0.5;
    plate.position.set(kx, 1.48, 3.085);
    const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.095, 0.018, 8, 14)), brassFittingsMat);
    ring.position.set(kx, 1.39, 3.115);
    gDoorGroup.add(plate, ring);
  });

  // 公会正立面纯图案纹章盾牌（100% 保留 crest_adventurer_guild，移除正门文字横匾）
  const guildCrestFallbackTex = makeCanvasTex(256, 256, (c, cw, ch) => {
    const bg = c.createRadialGradient(cw * 0.5, ch * 0.45, 16, cw * 0.5, ch * 0.5, cw * 0.52);
    bg.addColorStop(0.0, '#8f2424');
    bg.addColorStop(0.75, '#591616');
    bg.addColorStop(1.0, '#360d0d');
    c.fillStyle = bg;
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#e8c068';
    c.lineWidth = 12;
    c.strokeRect(12, 12, cw - 24, ch - 24);
    c.lineWidth = 3;
    c.strokeRect(26, 26, cw - 52, ch - 52);
    // 交叉战斧与星霜徽记
    c.save();
    c.translate(cw * 0.5, ch * 0.52);
    [-0.68, 0.68].forEach((ang) => {
      c.save();
      c.rotate(ang);
      c.strokeStyle = '#f2cf7e';
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(0, -68);
      c.lineTo(0, 68);
      c.stroke();
      c.fillStyle = '#dbe4ee';
      c.beginPath();
      c.arc(16, -34, 28, -Math.PI * 0.45, Math.PI * 0.45);
      c.lineTo(4, -34);
      c.closePath();
      c.fill();
      c.restore();
    });
    c.fillStyle = '#fef3c7';
    c.beginPath();
    c.arc(0, -8, 14, 0, Math.PI * 2);
    c.fill();
    c.restore();
  });
  const guildCrestTex = resolveArtTex('crest_adventurer_guild', guildCrestFallbackTex);
  const guildCrestGroup = new THREE.Group();
  // P1-6：屋顶公会徽下移至 y = 6.94（前檐前推至 z = 3.46 并配后置深木承座 anchored 至屋面），1080p Hero 视角顶部 NDC ≈ +0.97 完整入画且距二楼拱心石留足 10cm 净空！
  guildCrestGroup.position.set(0, 6.94, 3.46);
  const crestPedestal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.34, 0.62)), darkTimberMat);
  crestPedestal.position.set(0, -0.04, -0.34);
  const crestFrame = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.48, 0.48, 0.10, 20)), brassFittingsMat);
  crestFrame.rotation.x = Math.PI * 0.5;
  const crestBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.43, 0.43, 0.12, 20)), darkTimberMat);
  crestBack.rotation.x = Math.PI * 0.5;
  const crestFace = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.405, 22)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: guildCrestTex, roughness: 0.46, metalness: 0.08 }))
  );
  crestFace.position.z = 0.068;
  guildCrestGroup.add(crestPedestal, crestFrame, crestBack, crestFace);

  // 公会二楼三扇真拱暖琥珀铅条窗上移至 y=5.42（中窗取消花箱彻底释放招牌顶檐，左右窗保花箱）+ 一楼左右拱窗
  [-2.8, 0, 2.8].forEach((wx) =>
    addWarmWindow(guild, wx, 5.42, 3.11, 1.32, 1.40, 0, {
      arched: true,
      shutters: false,
      flowerBox: wx !== 0,
    })
  );
  [-2.8, 2.8].forEach((wx) =>
    addWarmWindow(guild, wx, 1.85, 2.91, 1.24, 1.34, 0, {
      arched: true,
      shutters: false,
      flowerBox: true,
    })
  );
  // 公会石烟囱（阶梯挑檐帽 + 双陶土烟囱筒）
  const gChimney = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.05, 2.8, 1.05)), guildStoneMat);
  gChimney.position.set(-2.9, 8.3, -1.2);
  const gChimCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.18, 1.26)), copingGraniteMat);
  gChimCap.position.set(-2.9, 9.75, -1.2);
  [-0.24, 0.24].forEach((cx) => {
    const pot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.18, 0.42, 10)), terracottaMat);
    pot.position.set(-2.9 + cx, 10.04, -1.2);
    guild.add(pot);
  });
  guild.add(gFloor1, gFloor2, gRoof, gStep1, gStep2, gDoorGroup, guildCrestGroup, gChimney, gChimCap);
  root.add(guild);

  // 1.11 热气肉饼烤炉铺（方案 A：3A 中世纪半木石板瓦烤炉铺 H.createMedievalTimberKiosk，彻底消灭现代红白条纹遮阳棚！）
  // 下方配手凿青石板基座台（深扎草坡 y = -0.05 至 -0.088，顶面 y = +0.004 严密承托摊体与附建烤炉，100% 消除 5cm 浮空！）
  const piePlinthGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(4.86, 0.092, 2.48)), 4.86, 0.092, 2.48, 1.6, 1.0);
  const piePlinth = new THREE.Mesh(piePlinthGeo, guildStepMat);
  piePlinth.name = 'chenglan_meat_pie_stone_plinth';
  piePlinth.position.set(4.86, -0.042, -4.45);
  piePlinth.receiveShadow = true;
  piePlinth.castShadow = true;
  root.add(piePlinth);

  const pieStallW = 3.10;
  const pieStallD = 1.85;
  const pieStallH = 3.18;
  const piePostH = pieStallH * 0.705;
  const piePostX = pieStallW * 0.5 - 0.16;
  const piePostZ = pieStallD * 0.5 - 0.16;

  const pieStall = H.createMedievalTimberKiosk(tracker, {
    width: pieStallW,
    depth: pieStallD,
    height: pieStallH,
    withOven: true,
    waresType: 'pie',
    bannerTextureKey: '', // 蓝金垂幔独立移挂至摊位左柱，彻底远离右侧石烤炉穹顶与炉口，留出完整空气净空！
    roofTint: 0x3b4858,
    woodTint: 0x5a3820,
    scale: 1.0,
    withLight: false,
    withShadow: true,
  });
  pieStall.name = 'chenglan_meat_pie_stall';
  pieStall.position.set(4.30, 0.004, -4.45);

  // 将蓝金垂幔移挂至摊位左前柱（world x ≈ 2.58, z ≈ -3.73，距公会右墙 >= 0.44m、距橡木桶垂直净空 >= 0.44m、距烤炉 > 3.5m 零穿模！）
  let pieSideBanner = null;
  {
    const bracketLen = 0.56;
    const bannerRod = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.015, 0.015, bracketLen, 8)),
      quayIronMat
    );
    bannerRod.rotation.z = Math.PI * 0.5;
    bannerRod.position.set(-piePostX - 0.04 - bracketLen * 0.5, piePostH - 0.02, piePostZ - 0.04);
    const bannerFinial = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.028, 8, 8)),
      brassFittingsMat
    );
    bannerFinial.position.set(-piePostX - 0.04 - bracketLen, piePostH - 0.02, piePostZ - 0.04);
    pieStall.add(bannerRod, bannerFinial);

    if (typeof H.createHeraldicBannerMesh === 'function') {
      pieSideBanner = H.createHeraldicBannerMesh(tracker, {
        textureKey: 'banner_chenglan_town',
        width: 0.48,
        height: 1.04,
        hemStyle: 'swallowtail',
        withBrackets: false,
      });
      pieSideBanner.name = 'chenglan_meat_pie_left_banner';
      pieSideBanner.position.set(-piePostX - 0.33, piePostH - 0.06, piePostZ - 0.04);
      pieSideBanner.rotation.y = 0.20;
      pieStall.add(pieSideBanner);
    }
  }

  // 升级摊前两只平滑白色圆罐/料袋材质：自绘哑光陶土粗麻微粒纹理 + Sobel 颗粒法线 + 贴地深色底圈接触 AO（零塑料惨白！）
  {
    const sackCanvas = document.createElement('canvas');
    sackCanvas.width = 256;
    sackCanvas.height = 256;
    const sc = sackCanvas.getContext('2d');
    const vg = sc.createLinearGradient(0, 0, 0, 256);
    vg.addColorStop(0.0, '#c6b08c');
    vg.addColorStop(0.55, '#b69d78');
    vg.addColorStop(0.84, '#927958');
    vg.addColorStop(1.0, '#5a4733');
    sc.fillStyle = vg;
    sc.fillRect(0, 0, 256, 256);

    // 粗麻经纬编织与哑光陶土砂砾微粒
    let sr = 42917;
    const sRnd = () => { sr = (sr * 16807) % 2147483647; return (sr - 1) / 2147483646; };
    for (let y = 0; y < 256; y += 4) {
      sc.fillStyle = y % 8 === 0 ? 'rgba(64, 46, 28, 0.22)' : 'rgba(232, 214, 182, 0.14)';
      sc.fillRect(0, y, 256, 2);
    }
    for (let x = 0; x < 256; x += 4) {
      sc.fillStyle = x % 8 === 0 ? 'rgba(58, 42, 26, 0.20)' : 'rgba(226, 206, 174, 0.12)';
      sc.fillRect(x, 0, 2, 256);
    }
    for (let i = 0; i < 620; i++) {
      const gx = sRnd() * 256;
      const gy = sRnd() * 256;
      const gs = 1.2 + sRnd() * 2.6;
      const pick = i % 3;
      sc.fillStyle = pick === 0
        ? 'rgba(72, 48, 30, 0.28)'
        : pick === 1
          ? 'rgba(154, 96, 62, 0.24)'
          : 'rgba(224, 204, 172, 0.20)';
      sc.fillRect(gx, gy, gs, gs);
    }
    // 袋口束绳横带与手工粗针缝线
    sc.fillStyle = 'rgba(78, 52, 32, 0.42)';
    sc.fillRect(0, 44, 256, 10);
    sc.strokeStyle = 'rgba(56, 36, 20, 0.46)';
    sc.lineWidth = 2;
    sc.setLineDash([6, 4]);
    sc.beginPath();
    sc.moveTo(0, 49);
    sc.lineTo(256, 49);
    sc.stroke();
    sc.setLineDash([]);

    const sackMap = new THREE.CanvasTexture(sackCanvas);
    sackMap.wrapS = THREE.RepeatWrapping;
    sackMap.wrapT = THREE.ClampToEdgeWrapping;
    sackMap.repeat.set(2, 1);
    if ('SRGBColorSpace' in THREE) sackMap.colorSpace = THREE.SRGBColorSpace;
    sackMap.anisotropy = 4;
    sackMap.needsUpdate = true;
    tracker.tex(sackMap);
    const sackNorm = createSobelNormalTex(sackCanvas, 3.4, 2, 1);

    pieStall.traverse((obj) => {
      if (!obj.isMesh || !obj.material || !obj.material.color) return;
      const hex = obj.material.color.getHex();
      if (!obj.material.map && hex === 0xd2c0a0) {
        obj.material.map = sackMap;
        if (sackNorm) {
          obj.material.normalMap = sackNorm;
          obj.material.normalScale = new THREE.Vector2(1.08, 1.08);
        }
        obj.material.color.setHex(0xd8c8ae);
        obj.material.roughness = 0.96;
        obj.material.metalness = 0.0;
        obj.material.envMapIntensity = 0.16;
        obj.material.needsUpdate = true;
      } else if (!obj.material.map && (hex === 0xd98a2b || hex === 0xa83824)) {
        if (sackNorm) {
          obj.material.normalMap = sackNorm;
          obj.material.normalScale = new THREE.Vector2(0.75, 0.75);
        }
        obj.material.roughness = 0.96;
        obj.material.metalness = 0.0;
        obj.material.needsUpdate = true;
      }
    });

    // 贴地深色底圈接触 AO（alphaMap 采样绿色通道：黑底白核，local y = 0.017 -> world y = 0.021，严格高于石台 0.004 与主街石板 0.010！）
    const sackAoTex = makeCanvasTex(128, 128, (c, cw, ch) => {
      c.fillStyle = '#000000';
      c.fillRect(0, 0, cw, ch);
      const rg = c.createRadialGradient(cw * 0.5, ch * 0.5, cw * 0.10, cw * 0.5, ch * 0.5, cw * 0.49);
      rg.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
      rg.addColorStop(0.46, 'rgba(255, 255, 255, 0.88)');
      rg.addColorStop(0.68, 'rgba(255, 255, 255, 0.38)');
      rg.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      c.fillStyle = rg;
      c.fillRect(0, 0, cw, ch);
    }, { srgb: false });
    const sackAoMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x0e0c0a,
      alphaMap: sackAoTex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }));
    const sackRimAoMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x261e16,
      roughness: 0.98,
      metalness: 0.0,
    }));
    [
      { x: -0.64, z: piePostZ + 0.42, sc: 0.94 },
      { x: -0.22, z: piePostZ + 0.46, sc: 0.82 },
    ].forEach((sk, idx) => {
      const aoSize = 0.66 * sk.sc;
      const aoGeo = tracker.geo(new THREE.PlaneGeometry(aoSize, aoSize));
      aoGeo.rotateX(-Math.PI * 0.5);
      const aoDisc = new THREE.Mesh(aoGeo, sackAoMat);
      aoDisc.name = `chenglan_pie_sack_contact_ao_${idx}`;
      aoDisc.position.set(sk.x, 0.017, sk.z);
      aoDisc.renderOrder = 5;
      // 紧咬袋底的深褐接地暗圈环，消除底缘浮白缝
      const footCollar = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.162 * sk.sc, 0.014 * sk.sc, 6, 16)),
        sackRimAoMat
      );
      footCollar.rotation.x = Math.PI * 0.5;
      footCollar.position.set(sk.x, 0.012, sk.z);
      pieStall.add(aoDisc, footCollar);
    });
  }

  // 烤炉暖炭点光（精确安置于附建石烤炉炉口前方，温润克制防台面过曝）
  const pieLight = new THREE.PointLight(0xff8c38, 1.1, 6.5, 2.0);
  pieLight.position.set(2.11, 1.08, 0.52);
  pieStall.add(pieLight);
  root.add(pieStall);

  // 肉饼摊后方烘焙暖屋（石砌勒脚 + 实心山墙 + 老虎窗 + 百叶花窗，夯实中右段街景层次）
  const backBakery = new THREE.Group();
  backBakery.position.set(4.5, 0, -9.2);
  const bbBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 4.2, 4.4)), halfTimberMat);
  bbBody.position.y = 2.1;
  bbBody.castShadow = true;
  bbBody.receiveShadow = true;
  addStonePlinth(backBakery, 5.6, 4.4, 0.76, { quoinsH: 4.1 });
  const bbRoof = buildGableRoof(5.6, 4.4, 2.35, roofMatWarm, {
    dormers: [{ x: 0, w: 1.04, h: 0.94, shutterMat: shutterBlueMat }],
  });
  bbRoof.position.y = 4.2;
  addWarmWindow(backBakery, -1.32, 2.85, 2.21, 1.0, 1.15, 0, { shutterMat: shutterBlueMat });
  addWarmWindow(backBakery, 1.32, 2.85, 2.21, 1.0, 1.15, 0, { shutterMat: shutterBlueMat });
  backBakery.add(bbBody, bbRoof);
  root.add(backBakery);

  // 1.11b 后巷水岸青石矮驳墙 + 倒角石压顶（顶面 y = 0.45）+ 矮木栏/系船桩 + 3A 立体灌木花丛（彻底包住 z = -14.0 刀切断崖！）
  {
    const backQuay = new THREE.Group();
    backQuay.name = 'chenglan_back_alley_quay';
    const quayCenterX = 8.9;
    const quayLen = 9.2; // 覆盖 x ∈ [4.3, 13.5]，严密包住 [5.0, 12.5] 后巷水岸缺口并衔接烘焙屋与霁馆后院
    // 块石矮驳墙（世界米制灰岩 PBR，扎入后巷远溪水面 y = -0.86 至 +0.295，彻底遮蔽 z = -14.0 水平断崖）
    const bqWallGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(quayLen, 1.16, 0.64)), quayLen, 1.16, 0.64, 2.0, 1.25);
    const bqWall = new THREE.Mesh(bqWallGeo, stoneBankMat);
    bqWall.position.set(quayCenterX, -0.285, -13.86);
    bqWall.receiveShadow = true;
    bqWall.castShadow = true;
    // 倒角花岗石压顶（顶面严格 y = 0.29 + 0.16 = 0.45）
    const bqCap = buildBeveledCoping(quayLen + 0.16, 0.76, 0.16);
    bqCap.position.set(quayCenterX, 0.29, -13.82);
    backQuay.add(bqWall, bqCap);

    // 水际石砌扶壁墩
    [5.3, 7.7, 10.1, 12.5].forEach((px) => {
      const pier = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 1.12, 0.22)), curbMat);
      pier.position.set(px, -0.32, -14.20);
      pier.receiveShadow = true;
      backQuay.add(pier);
    });

    // 矮木栏杆（坐落压顶顶面 y = 0.45，左右两段留出系船观水口）
    const bqRailZ = -13.78;
    const bqRailY = 0.45;
    [[4.9, 8.3], [9.7, 12.7]].forEach(([x0, x1]) => {
      const len = x1 - x0;
      const mid = (x0 + x1) * 0.5;
      const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len + 0.12, 0.068, 0.10)), darkTimberMat);
      topRail.position.set(mid, bqRailY + 0.56, bqRailZ);
      const lowRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(len, 0.045, 0.065)), darkTimberMat);
      lowRail.position.set(mid, bqRailY + 0.16, bqRailZ);
      backQuay.add(topRail, lowRail);
      const posts = Math.max(2, Math.round(len / 1.65) + 1);
      for (let i = 0; i < posts; i++) {
        const px = x0 + (i / (posts - 1)) * len;
        const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 0.62, 0.11)), darkTimberMat);
        post.position.set(px, bqRailY + 0.31, bqRailZ);
        post.castShadow = true;
        backQuay.add(post);
      }
      const spindles = Math.max(4, Math.round(len / 0.44));
      for (let s = 1; s < spindles; s++) {
        const sx = x0 + (s / spindles) * len;
        const sp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.38, 0.042)), warmWoodMat);
        sp.position.set(sx, bqRailY + 0.36, bqRailZ);
        backQuay.add(sp);
      }
    });

    // 水际木系船桩（扎入后巷河床，顶部缠绕麻绳圈）
    [6.15, 9.0, 11.85].forEach((bx) => {
      const bollard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.085, 0.105, 1.48, 8)), darkTimberMat);
      bollard.position.set(bx, -0.14, -14.24);
      bollard.castShadow = true;
      const bRope = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.020, 6, 12)), ropeMat);
      bRope.rotation.x = Math.PI * 0.5;
      bRope.position.set(bx, 0.44, -14.24);
      backQuay.add(bollard, bRope);
    });

    // 3A 层次立体灌木丛与繁花丛（H.createLayeredFoliageCluster / H.createFloweringShrub，自然包覆矮墙内侧墙根，零交叉纸片！）
    const backShrubSpecs = [
      [5.2, -0.04, -13.18, 1.85, 1.32, 'oak'],
      [6.4, -0.04, -13.28, 1.55, 1.10, 'birch'],
      [7.6, -0.04, -13.15, 1.90, 1.38, 'oak'],
      [8.5, -0.04, -13.25, 1.35, 0.96, 'birch'],
      [10.3, -0.04, -13.22, 1.65, 1.18, 'oak'],
      [11.5, -0.04, -13.12, 1.85, 1.34, 'birch'],
      [12.6, -0.04, -13.24, 1.60, 1.16, 'oak'],
    ];
    backShrubSpecs.forEach(([sx, sy, sz, sw, sh, st], si) => {
      const shrub = si % 2 === 1
        ? H.createFloweringShrub(tracker, {
            style: 'rose',
            width: sw * 0.92,
            height: sh * 0.84,
            depth: sw * 0.72,
            layers: 7,
            seed: 701 + si,
            blossomColors: [0xfef08a, 0xfff7ed, 0xbae6fd, 0xfbcfe8],
            blossomCount: 10,
            withShadow: true,
          })
        : H.createLayeredFoliageCluster(tracker, {
            variant: 'bush',
            style: st,
            width: sw * 0.95,
            height: sh * 0.88,
            depth: sw * 0.78,
            layers: 7,
            seed: 701 + si,
            withShadow: true,
          });
      shrub.position.set(sx, sy, sz);
      backQuay.add(shrub);
      animFoliageClusters.push(shrub);
    });
    [5.85, 7.1, 8.2, 10.65, 11.9].forEach((fx, fi) => {
      const fl = buildVolumetricFlowerTuft(fi);
      fl.position.set(fx, 0.02, -12.92 - (fi % 2) * 0.22);
      const sc = 1.68 + (fi % 3) * 0.24;
      fl.scale.set(sc, sc * 1.12, sc);
      fl.rotation.y = fi * 0.95;
      backQuay.add(fl);
    });

    root.add(backQuay);
  }

  // 1.12 镇东古樟树广场（外移至 z: -5.15 彻底腾出街面与长椅空间，手工错缝石砌矮花台 + H.createStylizedTree(broadleaf, inPlanter:true) + 物理实绑注连绳与真毛笔汉字绘马！）
  const camphorSquare = new THREE.Group();
  camphorSquare.position.set(9.8, 0, -5.15);

  // 手工错缝石砌八角矮花台（半径 1.54m，前缘 z = -3.61 远离长椅与茶摊，彻底告别光滑白泳圈与暗棕穿模弧！）
  const planterSides = 8;
  const planterRad = 1.48;
  for (let row = 0; row < 2; row++) {
    const ry = 0.14 + row * 0.22;
    const angOff = row * (Math.PI / planterSides);
    for (let s = 0; s < planterSides; s++) {
      const a = (s / planterSides) * Math.PI * 2 + angOff;
      const stone = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(1.06, 0.20, 0.28)),
        (s + row) % 2 === 0 ? wellStoneLightMat : wellStoneDarkMat
      );
      stone.position.set(Math.sin(a) * planterRad, ry, Math.cos(a) * planterRad);
      stone.rotation.y = a;
      stone.castShadow = true;
      stone.receiveShadow = true;
      camphorSquare.add(stone);
    }
  }
  for (let s = 0; s < planterSides; s++) {
    const a = (s / planterSides) * Math.PI * 2;
    const cap = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(1.18, 0.085, 0.36)),
      s % 2 === 0 ? wellStoneLightMat : wellStoneDarkMat
    );
    cap.position.set(Math.sin(a) * planterRad, 0.49, Math.cos(a) * planterRad);
    cap.rotation.y = a;
    cap.receiveShadow = true;
    camphorSquare.add(cap);
  }
  // 真实腐殖土与带苔藓颗粒法线的树穴地表贴图（供古樟土丘与北岸垂柳石穴共用，告别无纹褐饼与台球绿垫！）
  const humusSoilCanvas = document.createElement('canvas');
  humusSoilCanvas.width = 256;
  humusSoilCanvas.height = 256;
  {
    const sc = humusSoilCanvas.getContext('2d');
    sc.fillStyle = '#3a2d20';
    sc.fillRect(0, 0, 256, 256);
    let hs = 44711;
    const hr = () => { hs = (hs * 16807) % 2147483647; return (hs - 1) / 2147483646; };
    const drawSoilWrap = (x, y, fn) => {
      for (const ox of [-256, 0, 256]) {
        for (const oy of [-256, 0, 256]) fn(x + ox, y + oy);
      }
    };
    // 斑驳腐殖黑土、干褐泥块与湿润青苔斑块
    for (let i = 0; i < 88; i++) {
      const cx = hr() * 256;
      const cy = hr() * 256;
      const rad = 10 + hr() * 24;
      const col = i % 5 === 0
        ? 'rgba(64, 92, 48, 0.42)'
        : i % 3 === 0
          ? 'rgba(34, 24, 16, 0.48)'
          : 'rgba(84, 65, 44, 0.34)';
      drawSoilWrap(cx, cy, (wx, wy) => {
        const rg = sc.createRadialGradient(wx, wy, 2, wx, wy, rad);
        rg.addColorStop(0, col);
        rg.addColorStop(1, 'rgba(58, 45, 32, 0)');
        sc.fillStyle = rg;
        sc.beginPath();
        sc.arc(wx, wy, rad, 0, Math.PI * 2);
        sc.fill();
      });
    }
    // 细密颗粒土砾、枯叶碎屑与细小苔绒
    for (let i = 0; i < 480; i++) {
      const gx = hr() * 256;
      const gy = hr() * 256;
      const rx = 1.4 + hr() * 3.8;
      const ry = 1.0 + hr() * 2.6;
      const rot = hr() * Math.PI;
      const pick = i % 6;
      const fill = pick === 0
        ? 'rgba(92, 118, 62, 0.48)'
        : pick === 1
          ? 'rgba(128, 102, 70, 0.42)'
          : pick === 2
            ? 'rgba(28, 20, 13, 0.56)'
            : 'rgba(72, 54, 36, 0.48)';
      drawSoilWrap(gx, gy, (wx, wy) => {
        sc.save();
        sc.translate(wx, wy);
        sc.rotate(rot);
        sc.fillStyle = fill;
        sc.beginPath();
        sc.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        sc.fill();
        sc.restore();
      });
    }
  }
  const humusSoilTex = new THREE.CanvasTexture(humusSoilCanvas);
  humusSoilTex.wrapS = THREE.RepeatWrapping;
  humusSoilTex.wrapT = THREE.RepeatWrapping;
  humusSoilTex.repeat.set(2.4, 2.4);
  if ('SRGBColorSpace' in THREE) humusSoilTex.colorSpace = THREE.SRGBColorSpace;
  humusSoilTex.anisotropy = 4;
  humusSoilTex.needsUpdate = true;
  tracker.tex(humusSoilTex);
  const humusSoilNorm = createSobelNormalTex(humusSoilCanvas, 2.6, 2.4, 2.4);

  const mossyTurfCanvas = document.createElement('canvas');
  mossyTurfCanvas.width = 256;
  mossyTurfCanvas.height = 256;
  {
    const mc = mossyTurfCanvas.getContext('2d');
    mc.fillStyle = '#3d5833';
    mc.fillRect(0, 0, 256, 256);
    let ms = 61823;
    const mr = () => { ms = (ms * 16807) % 2147483647; return (ms - 1) / 2147483646; };
    const drawMossWrap = (x, y, fn) => {
      for (const ox of [-256, 0, 256]) {
        for (const oy of [-256, 0, 256]) fn(x + ox, y + oy);
      }
    };
    // 苔藓深浅绒簇 + 露土腐殖斑块，彻底打破纯色台球绿感
    for (let i = 0; i < 96; i++) {
      const cx = mr() * 256;
      const cy = mr() * 256;
      const rad = 9 + mr() * 22;
      const pick = i % 5;
      const col = pick === 0
        ? 'rgba(58, 44, 30, 0.56)'
        : pick === 1
          ? 'rgba(98, 126, 62, 0.44)'
          : pick === 2
            ? 'rgba(38, 66, 36, 0.48)'
            : 'rgba(72, 98, 50, 0.38)';
      drawMossWrap(cx, cy, (wx, wy) => {
        const rg = mc.createRadialGradient(wx, wy, 1.5, wx, wy, rad);
        rg.addColorStop(0, col);
        rg.addColorStop(1, 'rgba(61, 88, 51, 0)');
        mc.fillStyle = rg;
        mc.beginPath();
        mc.arc(wx, wy, rad, 0, Math.PI * 2);
        mc.fill();
      });
    }
    for (let i = 0; i < 520; i++) {
      const bx = mr() * 256;
      const by = mr() * 256;
      const rx = 1.2 + mr() * 3.0;
      const ry = 1.0 + mr() * 2.4;
      const fill = i % 5 === 0
        ? 'rgba(56, 42, 28, 0.52)'
        : i % 3 === 0
          ? 'rgba(128, 152, 78, 0.46)'
          : 'rgba(42, 70, 38, 0.50)';
      drawMossWrap(bx, by, (wx, wy) => {
        mc.fillStyle = fill;
        mc.beginPath();
        mc.ellipse(wx, wy, rx, ry, mr() * Math.PI, 0, Math.PI * 2);
        mc.fill();
      });
    }
  }
  const mossyTurfTex = new THREE.CanvasTexture(mossyTurfCanvas);
  mossyTurfTex.wrapS = THREE.RepeatWrapping;
  mossyTurfTex.wrapT = THREE.RepeatWrapping;
  mossyTurfTex.repeat.set(2.0, 2.0);
  if ('SRGBColorSpace' in THREE) mossyTurfTex.colorSpace = THREE.SRGBColorSpace;
  mossyTurfTex.anisotropy = 4;
  mossyTurfTex.needsUpdate = true;
  tracker.tex(mossyTurfTex);
  const mossyTurfNorm = createSobelNormalTex(mossyTurfCanvas, 2.8, 2.0, 2.0);

  // 矮花台内部起伏苔藓腐殖泥土丘（严格收于石墙内部 r <= 1.38）
  const camphorSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8d0c4,
    map: humusSoilTex,
    ...(humusSoilNorm ? { normalMap: humusSoilNorm, normalScale: new THREE.Vector2(0.95, 0.95) } : {}),
    roughness: 0.95,
    metalness: 0.01,
  }));
  const soilMound = new THREE.Mesh(
    tracker.geo(new THREE.SphereGeometry(1.38, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    camphorSoilMat
  );
  soilMound.scale.set(1.0, 0.34, 1.0);
  soilMound.position.y = 0.24;
  soilMound.receiveShadow = true;
  camphorSquare.add(soilMound);

  // 3A 镇东古樟树（全面迁移至 H.createStylizedTree broadleaf + inPlanter:true，板根自然贴合八角石花台土丘、零交叉叶卡！）
  const camphorTreeBaseY = 0.46;
  const camphorTree = H.createStylizedTree(tracker, {
    style: 'broadleaf',
    scale: 1.35,
    seed: 707,
    inPlanter: true,
  });
  camphorTree.group.position.set(0, camphorTreeBaseY, 0);
  camphorSquare.add(camphorTree.group);

  // R9 P2-1：古樟树主干精确三角面轮廓采样与表皮吸附器（覆盖 y ∈ [0.70, 4.30]，自动剔除分支离群点，保证中上可见段注连绳与全部绘马 100% 贴干 <= 0.025m、0 悬空！）
  function createCamphorTrunkSampler(treeGroup, baseY) {
    treeGroup.updateMatrixWorld(true);
    let barkMesh = null;
    treeGroup.traverse((obj) => {
      if (barkMesh) return;
      if (!obj || !obj.isMesh || obj.isInstancedMesh) return;
      if (!obj.geometry || !obj.geometry.attributes || !obj.geometry.attributes.position) return;
      if (obj.material && obj.material.alphaTest > 0) return;
      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      const bb = obj.geometry.boundingBox;
      if (bb && bb.min.y < 0.55) barkMesh = obj;
    });

    const tMeta = barkMesh && barkMesh.userData && barkMesh.userData.trunkMeta ? barkMesh.userData.trunkMeta : null;
    const metaBaseR = tMeta && Number.isFinite(tMeta.baseRadius) ? tMeta.baseRadius : 0.39;
    const metaTopR = tMeta && Number.isFinite(tMeta.topRadius) ? tMeta.topRadius : 0.20;
    const metaH = tMeta && Number.isFinite(tMeta.height) ? tMeta.height : 3.85;
    const expectedTrunkR = (sy) => {
      const f = THREE.MathUtils.clamp((sy - baseY) / Math.max(0.5, metaH), 0, 1);
      return THREE.MathUtils.lerp(metaBaseR, metaTopR, f);
    };

    const trunkVerts = [];
    const barkTris = [];
    if (barkMesh) {
      const invTree = new THREE.Matrix4().copy(treeGroup.matrixWorld).invert();
      const localMat = new THREE.Matrix4().multiplyMatrices(invTree, barkMesh.matrixWorld);
      const posAttr = barkMesh.geometry.attributes.position;
      const vTmp = new THREE.Vector3();
      const allPts = new Array(posAttr.count);
      for (let i = 0; i < posAttr.count; i++) {
        vTmp.fromBufferAttribute(posAttr, i).applyMatrix4(localMat);
        const sy = vTmp.y + baseY;
        allPts[i] = new THREE.Vector3(vTmp.x, sy, vTmp.z);
        if (sy >= 0.7 && sy <= 4.30 && Math.hypot(vTmp.x, vTmp.z) <= 0.78) {
          trunkVerts.push({ x: vTmp.x, y: sy, z: vTmp.z });
        }
      }
      const idxAttr = barkMesh.geometry.index;
      const triCount = idxAttr ? idxAttr.count : posAttr.count;
      for (let i = 0; i < triCount; i += 3) {
        const i0 = idxAttr ? idxAttr.getX(i) : i;
        const i1 = idxAttr ? idxAttr.getX(i + 1) : i + 1;
        const i2 = idxAttr ? idxAttr.getX(i + 2) : i + 2;
        const a = allPts[i0];
        const b = allPts[i1];
        const c = allPts[i2];
        const minY = Math.min(a.y, b.y, c.y);
        const maxY = Math.max(a.y, b.y, c.y);
        if (maxY < 2.20 || minY > 4.10) continue;
        const maxHoriz = Math.max(Math.hypot(a.x, a.z), Math.hypot(b.x, b.z), Math.hypot(c.x, c.z));
        if (maxHoriz > 0.72) continue;
        barkTris.push({ tri: new THREE.Triangle(a, b, c), minY, maxY });
      }
    }

    function getBandCenter(yTarget, halfH = 0.16) {
      const expR = expectedTrunkR(yTarget);
      let sx = 0;
      let sz = 0;
      let cnt = 0;
      for (let i = 0; i < trunkVerts.length; i++) {
        const v = trunkVerts[i];
        if (Math.abs(v.y - yTarget) <= halfH && Math.hypot(v.x, v.z) <= expR * 1.65 + 0.16) {
          sx += v.x;
          sz += v.z;
          cnt++;
        }
      }
      if (cnt < 4) return { cx: 0.10, cz: 0.08 };
      let cx = sx / cnt;
      let cz = sz / cnt;
      // 二次中心剔除离群分叉顶点，锁定纯主干轴心
      let sx2 = 0;
      let sz2 = 0;
      let cnt2 = 0;
      const rGate = expR * 1.28;
      for (let i = 0; i < trunkVerts.length; i++) {
        const v = trunkVerts[i];
        if (Math.abs(v.y - yTarget) <= halfH && Math.hypot(v.x - cx, v.z - cz) <= rGate) {
          sx2 += v.x;
          sz2 += v.z;
          cnt2++;
        }
      }
      if (cnt2 >= 4) {
        cx = sx2 / cnt2;
        cz = sz2 / cnt2;
      }
      return { cx, cz };
    }

    const rayOrigin = new THREE.Vector3();
    const rayDir = new THREE.Vector3();
    const rayObj = new THREE.Ray();
    const hitPt = new THREE.Vector3();
    const tmpClosest = new THREE.Vector3();

    function sampleRadiusAt(yTarget, theta, halfH = 0.16) {
      const { cx, cz } = getBandCenter(yTarget, halfH);
      const expR = expectedTrunkR(yTarget);
      const dirX = Math.sin(theta);
      const dirZ = Math.cos(theta);
      const maxTrunkR = expR * 1.28;

      // 优先使用主干三角面水平射线精确求交，避开分叉枝离群点，保证 100% 紧贴实心树皮！
      rayOrigin.set(cx, yTarget, cz);
      rayDir.set(dirX, 0, dirZ);
      rayObj.set(rayOrigin, rayDir);
      let hitR = Infinity;
      for (let i = 0; i < barkTris.length; i++) {
        const bt = barkTris[i];
        if (yTarget < bt.minY - 0.01 || yTarget > bt.maxY + 0.01) continue;
        if (rayObj.intersectTriangle(bt.tri.a, bt.tri.b, bt.tri.c, false, hitPt)) {
          const dist = Math.hypot(hitPt.x - cx, hitPt.z - cz);
          if (dist >= expR * 0.62 && dist <= maxTrunkR && dist < hitR) {
            hitR = dist;
          }
        }
      }
      if (Number.isFinite(hitR)) {
        return { cx, cz, r: hitR };
      }

      // 回退：主干扇区顶点均值（严滤掉超出主干半径的分叉枝）
      let bestCount = 0;
      let sumR = 0;
      for (let i = 0; i < trunkVerts.length; i++) {
        const v = trunkVerts[i];
        if (Math.abs(v.y - yTarget) > halfH) continue;
        const dx = v.x - cx;
        const dz = v.z - cz;
        const hr = Math.hypot(dx, dz);
        if (hr < expR * 0.60 || hr > maxTrunkR) continue;
        const dot = (dx * dirX + dz * dirZ) / hr;
        if (dot >= 0.90) {
          sumR += hr;
          bestCount++;
        }
      }
      const r = bestCount > 0 ? (sumR / bestCount) : expR;
      return { cx, cz, r: THREE.MathUtils.clamp(r, 0.16, 0.48) };
    }

    // 精确表皮最近点吸附（仅沿水平径向留出 margin，确保每个挂件实测距表皮 <= 0.020m）
    function snapPointToBark(px, py, pz, margin = 0.009) {
      const target = new THREE.Vector3(px, py, pz);
      let bestSq = Infinity;
      const bestPt = new THREE.Vector3(px, py, pz);
      for (let i = 0; i < barkTris.length; i++) {
        const bt = barkTris[i];
        if (py < bt.minY - 0.25 || py > bt.maxY + 0.25) continue;
        bt.tri.closestPointToPoint(target, tmpClosest);
        const d2 = target.distanceToSquared(tmpClosest);
        if (d2 < bestSq) {
          bestSq = d2;
          bestPt.copy(tmpClosest);
        }
      }
      if (!Number.isFinite(bestSq)) return target;
      const { cx, cz } = getBandCenter(py, 0.16);
      const ox = bestPt.x - cx;
      const oz = bestPt.z - cz;
      const len = Math.hypot(ox, oz) || 1;
      return new THREE.Vector3(bestPt.x + (ox / len) * margin, py, bestPt.z + (oz / len) * margin);
    }

    return { getBandCenter, sampleRadiusAt, snapPointToBark };
  }

  const trunkSampler = createCamphorTrunkSampler(camphorTree.group, camphorTreeBaseY);

  // 两道紧贴古樟中上可见主干（y = 3.36 / 3.08，主树冠下沿 3.47m 正下方，远高于前景灌木/茶摊/右垂柳）的粗麻注连绳环
  const redRopeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xaa2824, roughness: 0.76 }));
  const hempBraidMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xd4b682, roughness: 0.90 }));

  // 真实日式神社之字形（锯齿折纸）雪白纸垂几何
  const shideZigzagShape = new THREE.Shape();
  shideZigzagShape.moveTo(-0.022, 0.0);
  shideZigzagShape.lineTo(0.022, 0.0);
  shideZigzagShape.lineTo(0.044, -0.068);
  shideZigzagShape.lineTo(0.010, -0.072);
  shideZigzagShape.lineTo(0.056, -0.152);
  shideZigzagShape.lineTo(0.014, -0.156);
  shideZigzagShape.lineTo(0.048, -0.245);
  shideZigzagShape.lineTo(-0.008, -0.245);
  shideZigzagShape.lineTo(-0.044, -0.156);
  shideZigzagShape.lineTo(-0.006, -0.152);
  shideZigzagShape.lineTo(-0.048, -0.072);
  shideZigzagShape.lineTo(-0.012, -0.068);
  shideZigzagShape.closePath();
  const shideZigzagGeo = tracker.geo(new THREE.ShapeGeometry(shideZigzagShape));
  const shideSnowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf6f3ea,
    emissive: new THREE.Color(0xfff6e5),
    emissiveIntensity: 0.08,
    roughness: 0.84,
    metalness: 0.0,
    side: THREE.DoubleSide,
  }));

  function buildTrunkHuggingShimenawa(yLevel, strandCount = 3, tubeR = 0.032, withShide = false) {
    const grp = new THREE.Group();
    const steps = 44;
    const contour = [];
    for (let k = 0; k < steps; k++) {
      const ang = (k / steps) * Math.PI * 2;
      const sample = trunkSampler.sampleRadiusAt(yLevel, ang, 0.14);
      contour.push({ ang, cx: sample.cx, cz: sample.cz, r: sample.r + tubeR * 0.45 });
    }
    for (let st = 0; st < strandCount; st++) {
      const pts = [];
      for (let k = 0; k <= steps; k++) {
        const c = contour[k % steps];
        const twistAng = (k / steps) * Math.PI * 2 * 9.0 + (st / strandCount) * Math.PI * 2;
        const rr = c.r + Math.cos(twistAng) * (tubeR * 0.44);
        const py = yLevel + Math.sin(twistAng) * (tubeR * 0.48);
        pts.push(new THREE.Vector3(c.cx + Math.sin(c.ang) * rr, py, c.cz + Math.cos(c.ang) * rr));
      }
      const braidCurve = new THREE.CatmullRomCurve3(pts, true);
      const strand = new THREE.Mesh(
        tracker.geo(new THREE.TubeGeometry(braidCurve, 56, tubeR, 7, true)),
        hempBraidMat
      );
      grp.add(strand);
    }
    if (withShide) {
      // 保留扩展接口，默认关闭纸垂避免主视野最右缘出现被画框截断的碎白片
      [-0.92, -0.46, 0.0, 0.46, 0.92].forEach((ang, idx) => {
        const sTop = trunkSampler.sampleRadiusAt(yLevel - 0.02, ang, 0.14);
        const anchor = trunkSampler.snapPointToBark(
          sTop.cx + Math.sin(ang) * (sTop.r + 0.018),
          yLevel - 0.015,
          sTop.cz + Math.cos(ang) * (sTop.r + 0.018),
          0.020
        );
        const shide = new THREE.Mesh(shideZigzagGeo, shideSnowMat);
        shide.name = `camphor_shide_${idx}`;
        shide.position.copy(anchor);
        shide.rotation.y = ang;
        shide.rotation.z = idx % 2 === 0 ? 0.05 : -0.05;
        grp.add(shide);
      });
    }
    return grp;
  }

  // 仅保留单道温润素麻注连绳（移除最右画框边缘截断突兀的锯齿白纸垂与第二道细绳）
  camphorSquare.add(
    buildTrunkHuggingShimenawa(3.24, 2, 0.028, false)
  );

  // 8 枚暖桧木纯彩绘风物祈福挂饰（草叶船、古樟枝叶、星月灯纹，严守全域零文字规范）
  const emaMotifs = ['boat', 'blossom', 'moon'];
  const wishMats = emaMotifs.map((motif) => {
    const tex = makeCanvasTex(256, 256, (c, cw, ch) => {
      // 温润明朗暖桧木底色
      const wg = c.createLinearGradient(0, 0, cw, ch);
      wg.addColorStop(0.0, '#d8aa6c');
      wg.addColorStop(0.5, '#c49354');
      wg.addColorStop(1.0, '#ad7c42');
      c.fillStyle = wg;
      c.fillRect(0, 0, cw, ch);
      for (let y = 0; y < ch; y += 5) {
        c.fillStyle = y % 10 === 0 ? 'rgba(68, 36, 12, 0.14)' : 'rgba(244, 214, 162, 0.06)';
        c.fillRect(0, y, cw, 2);
      }
      // 贴合五角轮廓的内饰深褐细边
      c.strokeStyle = '#4a2510';
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(22, ch - 18);
      c.lineTo(cw - 22, ch - 18);
      c.lineTo(cw - 22, ch * 0.34);
      c.lineTo(cw * 0.5, 20);
      c.lineTo(22, ch * 0.34);
      c.closePath();
      c.stroke();
      // 顶部穿绳小孔
      c.fillStyle = '#331b0c';
      c.beginPath();
      c.arc(cw * 0.5, 44, 7, 0, Math.PI * 2);
      c.fill();
      if (motif === 'boat') {
        // 清溪草叶小船 + 船头暖光灯
        c.strokeStyle = '#24587e';
        c.lineWidth = 5;
        for (let r = 0; r < 3; r++) {
          c.beginPath();
          c.moveTo(46, 168 + r * 20);
          c.quadraticCurveTo(128, 156 + r * 20, 210, 168 + r * 20);
          c.stroke();
        }
        c.fillStyle = '#2f7a4e';
        c.beginPath();
        c.moveTo(58, 146);
        c.quadraticCurveTo(128, 182, 198, 142);
        c.quadraticCurveTo(128, 120, 58, 146);
        c.fill();
        c.fillStyle = '#fde68a';
        c.beginPath();
        c.arc(178, 126, 14, 0, Math.PI * 2);
        c.fill();
      } else if (motif === 'blossom') {
        // 古樟枝叶与淡白花苞
        c.strokeStyle = '#4a2812';
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(56, 206);
        c.quadraticCurveTo(118, 152, 196, 112);
        c.stroke();
        [[92, 164], [134, 136], [176, 118], [148, 174]].forEach(([bx, by]) => {
          c.fillStyle = '#2c6c42';
          c.beginPath();
          c.ellipse(bx, by, 22, 10, -0.4, 0, Math.PI * 2);
          c.fill();
        });
        [[114, 112], [162, 142], [96, 192]].forEach(([fx, fy]) => {
          c.fillStyle = '#fff5e0';
          c.beginPath();
          c.arc(fx, fy, 11, 0, Math.PI * 2);
          c.fill();
        });
      } else {
        // 弯月与星芒纹章
        c.fillStyle = '#1b355c';
        c.beginPath();
        c.arc(cw * 0.5, 146, 56, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fde68a';
        c.beginPath();
        c.arc(cw * 0.46, 144, 34, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#1b355c';
        c.beginPath();
        c.arc(cw * 0.56, 136, 30, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fff7d6';
        c.beginPath();
        c.arc(158, 126, 8, 0, Math.PI * 2);
        c.fill();
      }
    });
    return tracker.mat(new THREE.MeshStandardMaterial({
      map: tex,
      color: 0xffffff,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0.0,
      roughness: 0.68,
    }));
  });
  const wishBaseMat = wishMats[0];
  const wishPlaques = [];

  // 五角绘马本体 + 严格同轮廓五角深木外框（彻底删除错位矩形 frameRim！）
  const emaShape = new THREE.Shape();
  emaShape.moveTo(-0.11, -0.14);
  emaShape.lineTo(0.11, -0.14);
  emaShape.lineTo(0.11, 0.08);
  emaShape.lineTo(0, 0.16);
  emaShape.lineTo(-0.11, 0.08);
  emaShape.closePath();
  const emaGeo = tracker.geo(new THREE.ExtrudeGeometry(emaShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
  }));
  emaGeo.translate(0, 0, -0.011);
  {
    const pa = emaGeo.attributes.position;
    const ua = new Float32Array(pa.count * 2);
    for (let i = 0; i < pa.count; i++) {
      ua[i * 2] = (pa.getX(i) + 0.115) / 0.23;
      ua[i * 2 + 1] = (pa.getY(i) + 0.145) / 0.31;
    }
    emaGeo.setAttribute('uv', new THREE.BufferAttribute(ua, 2));
  }

  const emaFrameShape = new THREE.Shape();
  emaFrameShape.moveTo(-0.128, -0.158);
  emaFrameShape.lineTo(0.128, -0.158);
  emaFrameShape.lineTo(0.128, 0.090);
  emaFrameShape.lineTo(0, 0.180);
  emaFrameShape.lineTo(-0.128, 0.090);
  emaFrameShape.closePath();
  const emaFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(emaFrameShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
  }));
  emaFrameGeo.translate(0, 0, -0.016);

  const emaKnotGeo = tracker.geo(new THREE.TorusGeometry(0.024, 0.008, 6, 12));
  const emaEyeletGeo = tracker.geo(new THREE.TorusGeometry(0.014, 0.004, 5, 10));
  const emaBackAoTex = makeCanvasTex(64, 64, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    const rg = c.createRadialGradient(cw * 0.5, ch * 0.5, 4, cw * 0.5, ch * 0.5, cw * 0.48);
    rg.addColorStop(0.0, 'rgba(12, 8, 5, 0.72)');
    rg.addColorStop(0.65, 'rgba(12, 8, 5, 0.36)');
    rg.addColorStop(1.0, 'rgba(12, 8, 5, 0.0)');
    c.fillStyle = rg;
    c.fillRect(0, 0, cw, ch);
  }, { srgb: false });
  const emaBackAoGeo = tracker.geo(new THREE.PlaneGeometry(0.24, 0.30));
  const emaBackAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x100c08,
    alphaMap: emaBackAoTex,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  function buildMountedEma(cordLen, matIdx, tiltSign, knotScale = 1.0, plaqueScale = 0.94) {
    const piv = new THREE.Group();
    piv.name = 'camphor_trunk_ema_plaque';
    const knot = new THREE.Mesh(emaKnotGeo, hempBraidMat);
    knot.scale.setScalar(knotScale);
    knot.rotation.y = Math.PI * 0.5;
    const string = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, cordLen, 6)), hempBraidMat);
    string.position.y = -cordLen * 0.5;
    const eyelet = new THREE.Mesh(emaEyeletGeo, brassFittingsMat);
    eyelet.position.y = -cordLen;
    const plaqueCenterY = -cordLen - 0.145 * plaqueScale;
    // 微弱贴树背侧 Contact AO（锚在绘马背面，衬托紧贴树干实心表皮的扎实接地感）
    const backAo = new THREE.Mesh(emaBackAoGeo, emaBackAoMat);
    backAo.scale.setScalar(plaqueScale);
    backAo.position.set(0, plaqueCenterY, -0.017);
    const pentFrame = new THREE.Mesh(emaFrameGeo, darkTimberMat);
    pentFrame.position.y = plaqueCenterY;
    pentFrame.rotation.z = tiltSign * 0.04;
    const tag = new THREE.Mesh(emaGeo, wishMats[matIdx % wishMats.length]);
    tag.scale.setScalar(plaqueScale);
    pentFrame.scale.setScalar(plaqueScale);
    tag.position.y = plaqueCenterY;
    tag.rotation.z = tiltSign * 0.04;
    piv.add(knot, string, eyelet, backAo, pentFrame, tag);
    return piv;
  }

  // 祈福绘马规整集中挂于古樟朝东广场一侧（a >= 0.72，hero 右缘外洁净无截断杂乱小挂件/细线，步入古樟广场 [E] 交互清晰完整可见！）
  const trunkEmaRings = [
    { y: 3.24, a: 0.74, cord: 0.028, tilt: -0.35 },
    { y: 3.24, a: 1.04, cord: 0.030, tilt:  0.30 },
    { y: 3.24, a: 1.34, cord: 0.028, tilt: -0.30 },
    { y: 3.24, a: 1.64, cord: 0.030, tilt:  0.35 },
  ];

  trunkEmaRings.forEach((em, i) => {
    const plaqueScale = 0.94;
    const dropDist = em.cord + 0.145 * plaqueScale;
    const sKnot = trunkSampler.sampleRadiusAt(em.y, em.a, 0.14);
    const sPlaque = trunkSampler.sampleRadiusAt(em.y - dropDist, em.a, 0.14);
    const knotPt = trunkSampler.snapPointToBark(
      sKnot.cx + Math.sin(em.a) * (sKnot.r + 0.008),
      em.y,
      sKnot.cz + Math.cos(em.a) * (sKnot.r + 0.008),
      0.008
    );
    const plaquePt = trunkSampler.snapPointToBark(
      sPlaque.cx + Math.sin(em.a) * (sPlaque.r + 0.008),
      em.y - dropDist,
      sPlaque.cz + Math.cos(em.a) * (sPlaque.r + 0.008),
      0.006
    );
    const piv = buildMountedEma(em.cord, i, em.tilt, 0.95, plaqueScale);
    piv.position.copy(knotPt);
    piv.rotation.order = 'YXZ';
    piv.rotation.y = em.a;
    // 按实测表皮两点径向落差微倾绘马（考虑 backAo 局部偏移 -0.017），确保绳结与牌背中心均严格贴干 <= 0.022m！
    const dr = ((plaquePt.x - knotPt.x) * Math.sin(em.a) + (plaquePt.z - knotPt.z) * Math.cos(em.a)) + 0.014;
    piv.rotation.x = THREE.MathUtils.clamp(-Math.atan2(dr, dropDist), -0.38, 0.38);
    camphorSquare.add(piv);
    wishPlaques.push({ group: piv, phase: i * 0.96, baseRx: piv.rotation.x });
  });

  const camphorWarmLight = new THREE.PointLight(0xffd78c, 1.05, 8.8, 2.0);
  camphorWarmLight.position.set(0, 3.18, 1.65);
  camphorSquare.add(camphorWarmLight);
  root.add(camphorSquare);

  // 1.13 霁馆清幽木栅竹巷门楼（出口 jikan: x: 14.8, z: -2.0 对应地标，全套半木构框架 + 木格花窗 + 爬藤彻底消除粉白素墙！）
  const jikanGate = new THREE.Group();
  jikanGate.position.set(14.8, 0, -4.6);
  [-1.35, 1.35].forEach((px) => {
    const pBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.34, 0.38, 0.34)), plinthStoneMat);
    pBase.position.set(px, 0.19, 0);
    const pillar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 3.55, 0.24)), darkTimberMat);
    pillar.position.set(px, 1.85, 0);
    jikanGate.add(pBase, pillar);
  });
  const jRoof = buildGableRoof(3.8, 1.45, 0.9, roofMat, { eaveZ: 0.20, eaveX: 0.28 });
  jRoof.position.set(0, 3.68, 0);
  // 左右院墙精工升级：石砌基脚 + 深木半木立柱横梁 + 中央雕花木格漏窗 + 屋瓦顶檐 + 攀墙藤蔓
  [-3.0, 2.8].forEach((wx, wi) => {
    const fwGroup = new THREE.Group();
    fwGroup.position.set(wx, 0, -0.05);
    const fencePlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.68, 0.44, 0.34)), plinthStoneMat);
    fencePlinth.position.y = 0.22;
    const fenceDrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.74, 0.065, 0.38)), copingGraniteMat);
    fenceDrip.position.y = 0.46;
    const fenceWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.60, 1.42, 0.26)), halfTimberMat);
    fenceWall.position.y = 1.18;
    const fenceCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.80, 0.16, 0.44)), roofMat);
    fenceCap.position.y = 1.94;
    fwGroup.add(fencePlinth, fenceDrip, fenceWall, fenceCap);

    // 院墙三道深木立柱与上下横梁
    [-1.24, 0.0, 1.24].forEach((px, pi) => {
      if (pi === 1) return; // 中央留给木格花窗
      const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 1.46, 0.31)), darkTimberMat);
      post.position.set(px, 1.18, 0);
      fwGroup.add(post);
    });
    const topBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.64, 0.11, 0.32)), darkTimberMat);
    topBeam.position.set(0, 1.84, 0);
    const midBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.64, 0.085, 0.30)), darkTimberMat);
    midBeam.position.set(0, 0.62, 0);
    fwGroup.add(topBeam, midBeam);

    // 院墙中央精雕木格漏窗（暗影背板 + 四边框 + 井字细木格）
    const latBack = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(0.96, 0.82, 0.29)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: 0x1a262c, roughness: 0.92 }))
    );
    latBack.position.set(0, 1.24, 0);
    const latFrameT = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.075, 0.34)), darkTimberMat);
    latFrameT.position.set(0, 1.66, 0);
    const latFrameB = latFrameT.clone();
    latFrameB.position.y = 0.82;
    const latFrameL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, 0.86, 0.34)), darkTimberMat);
    latFrameL.position.set(-0.50, 1.24, 0);
    const latFrameR = latFrameL.clone();
    latFrameR.position.x = 0.50;
    fwGroup.add(latBack, latFrameT, latFrameB, latFrameL, latFrameR);
    [-0.24, 0, 0.24].forEach((lx) => {
      const bar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.78, 0.32)), warmWoodMat);
      bar.position.set(lx, 1.24, 0);
      fwGroup.add(bar);
    });
    [-0.18, 0.18].forEach((ly) => {
      const hbar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.92, 0.032, 0.32)), warmWoodMat);
      hbar.position.set(0, 1.24 + ly, 0);
      fwGroup.add(hbar);
    });
    // 院墙檐角攀爬常春藤（3A 体积叶簇，零交叉纸片！）
    const wallIvy = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: 'ivy',
      width: 0.95,
      height: 0.76,
      depth: 0.44,
      layers: 6,
      seed: 211 + wi,
      withShadow: false,
    });
    wallIvy.position.set(wi === 0 ? -0.92 : 0.92, 1.72, 0.18);
    fwGroup.add(wallIvy);
    animFoliageClusters.push(wallIvy);
    const wallVine = new THREE.Mesh(winArchedVineGeo, winVineMat);
    wallVine.position.set(wi === 0 ? -0.78 : 0.78, 1.82, 0.18);
    wallVine.scale.set(1.35, 1.65, 1);
    fwGroup.add(wallVine);

    jikanGate.add(fwGroup);
  });
  // 院墙深处内收翠竹丛（收于霁馆院内 x=15.4, z=-6.8，彻底消除古樟树干右侧多余绿棍！）
  const bambooMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x3b7a4a, roughness: 0.65 }));
  const bambooCluster = new THREE.Group();
  bambooCluster.position.set(0.6, 0, -2.2);
  for (let b = 0; b < 6; b++) {
    const stalk = new THREE.Group();
    const h = 4.4 + (b % 3) * 0.9;
    const bend = (b % 2 === 0 ? 1 : -1) * 0.22;
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(bend * 0.4, h * 0.5, -0.05),
      new THREE.Vector3(bend, h, 0.08),
    ]);
    const pole = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(bCurve, 10, 0.042, 7, false)), bambooMat);
    stalk.position.set((b - 2.5) * 0.55 + (b % 2) * 0.18, 0, -(b % 3) * 0.42);
    stalk.add(pole);
    for (let l = 0; l < 3; l++) {
      const bambooLeaf = H.createLayeredFoliageCluster(tracker, {
        variant: 'canopy',
        style: l === 2 ? 'birch' : 'oak',
        width: 1.18,
        height: 0.80,
        depth: 0.96,
        layers: 5,
        seed: 310 + b * 5 + l,
        color: l === 2 ? 0xeef9d8 : 0xd4f0cc,
        withShadow: false,
      });
      bambooLeaf.position.set(
        bend + (l - 1) * 0.28,
        h - 0.65 + l * 0.30,
        (l % 2 - 0.5) * 0.14
      );
      stalk.add(bambooLeaf);
      animFoliageClusters.push(bambooLeaf);
    }
    bambooCluster.add(stalk);
  }
  // 霁馆檐后半木构宅院主屋（石砌基脚 + 南/西墙全套深木梁柱框架 + 木格花窗 + 爬藤，彻底消灭粉白大平墙！）
  const jikanHall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.6, 3.8, 3.8)), halfTimberMat);
  jikanHall.position.set(0.4, 1.9, -3.5);
  jikanHall.castShadow = true;
  jikanHall.receiveShadow = true;
  const jhPlinthWrap = new THREE.Group();
  jhPlinthWrap.position.set(0.4, 0, -3.5);
  addStonePlinth(jhPlinthWrap, 5.6, 3.8, 0.78, { quoinsH: 3.7 });

  // 主屋南面与西面（Hero 机位正视面！）立体深色半木梁柱骨架、腰梁与斜撑
  const jhTimberFrame = new THREE.Group();
  jhTimberFrame.position.set(0.4, 0, -3.5);
  // 水平腰梁与檐下承梁（环绕四面）
  [1.82, 3.68].forEach((by) => {
    const belt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(5.74, 0.14, 3.94)), darkTimberMat);
    belt.position.y = by;
    jhTimberFrame.add(belt);
  });
  // 南面 4 根半木立柱 + 檐下斜撑
  [-2.74, -0.92, 0.92, 2.74].forEach((tx) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 3.02, 0.14)), darkTimberMat);
    post.position.set(tx, 2.26, 1.90);
    jhTimberFrame.add(post);
  });
  // 西面（x = -2.80，面对古樟与街区！）3 根半木立柱 + 对角木斜撑 + 攀墙爬藤枝叶
  [-1.84, 0.0, 1.84].forEach((tz) => {
    const wPost = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 3.02, 0.14)), darkTimberMat);
    wPost.position.set(-2.80, 2.26, tz);
    jhTimberFrame.add(wPost);
  });
  [-1.42, 1.42].forEach((tz) => {
    const brace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.12, 0.78, 0.12)), darkTimberMat);
    brace.position.set(-2.82, 3.36, tz);
    brace.rotation.x = tz < 0 ? 0.62 : -0.62;
    jhTimberFrame.add(brace);
  });
  // 西南石墙角向上蜿蜒的爬藤茎与翠叶簇
  const jhVineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.86, 0.45, 1.55),
    new THREE.Vector3(-2.88, 1.55, 1.32),
    new THREE.Vector3(-2.88, 2.65, 1.62),
    new THREE.Vector3(-2.86, 3.52, 1.18),
  ]);
  jhTimberFrame.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(jhVineCurve, 12, 0.032, 6, false)), bambooMat));
  [
    [-2.90, 1.35, 1.38, 1.15, 0.95],
    [-2.90, 2.38, 1.54, 1.25, 1.05],
    [-2.90, 3.35, 1.22, 1.35, 0.98],
    [-2.18, 3.36, 1.96, 1.15, 0.90],
  ].forEach(([vx, vy, vz, vw, vh], vi) => {
    const wallCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: vi % 2 === 0 ? 'ivy' : 'birch',
      width: vi < 3 ? 0.50 : vw * 0.90,
      height: vh * 0.90,
      depth: vi < 3 ? vw * 0.90 : 0.48,
      layers: 6,
      seed: 241 + vi,
      withShadow: false,
    });
    wallCluster.position.set(vx, vy, vz);
    jhTimberFrame.add(wallCluster);
    animFoliageClusters.push(wallCluster);
  });

  const jikanHallRoof = buildGableRoof(5.6, 3.8, 2.05, roofMat, {
    dormers: [{ x: 0, w: 0.98, h: 0.88, shutterMat: shutterBlueMat }],
  });
  jikanHallRoof.position.set(0.4, 3.8, -3.5);
  // 南面三扇木格暖窗 + 西面两扇上层暖窗与一扇下层花窗（零白墙！）
  [-1.25, 0.40, 2.05].forEach((wx) => {
    addWarmWindow(jikanGate, wx, 2.58, -1.59, 1.04, 1.12, 0, { shutterMat: shutterBlueMat });
  });
  addWarmWindow(jikanGate, -2.41, 2.58, -2.62, 1.02, 1.10, -Math.PI * 0.5, { shutterMat: shutterBlueMat });
  addWarmWindow(jikanGate, -2.41, 2.58, -4.38, 1.02, 1.10, -Math.PI * 0.5, { shutterMat: shutterBlueMat });
  addWarmWindow(jikanGate, -2.41, 1.26, -3.50, 0.96, 0.82, -Math.PI * 0.5, { shutters: false, flowerBox: true });

  jikanGate.add(jRoof, bambooCluster, jikanHall, jhPlinthWrap, jhTimberFrame, jikanHallRoof);
  root.add(jikanGate);

  // 1.14 镇东防兽木栅北闸口（出口 northforest: x: 18.9, z: -0.3 对应地标）
  const northGate = new THREE.Group();
  northGate.position.set(20.4, 0, -0.45);
  northGate.rotation.y = -Math.PI * 0.5;
  // 削尖防兽原木排栅
  for (let i = -5; i <= 5; i++) {
    if (Math.abs(i) < 2) continue;
    const stake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.14, 2.9 + (i % 2) * 0.25, 7)), darkTimberMat);
    stake.position.set(i * 0.42, 1.45, 0);
    const tip = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.12, 0.45, 7)), darkTimberMat);
    tip.position.set(i * 0.42, 3.12 + (i % 2) * 0.25, 0);
    northGate.add(stake, tip);
  }
  [-1.15, 1.15].forEach((px) => {
    const gPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.22, 4.4, 8)), darkTimberMat);
    gPost.position.set(px, 2.2, 0);
    northGate.add(gPost);
  });
  const ngCross = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.28, 0.28)), darkTimberMat);
  ngCross.position.set(0, 4.15, 0);
  northGate.add(ngCross);
  root.add(northGate);

  // 1.15 通往萤尾羊山丘的春夜花径石阶（出口 glow_sheep_hill: x: 18.2, z: 2.0 对应地标，手凿干灰岩条石 PBR）
  const hillPath = new THREE.Group();
  hillPath.position.set(19.0, 0, 2.25);
  const hillStepGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(0.85, 0.14, 1.35)), 0.85, 0.14, 1.35, 1.2, 0.9);
  for (let s = 0; s < 3; s++) {
    const st = new THREE.Mesh(hillStepGeo, guildStepMat);
    st.position.set(s * 0.65, s * 0.08, s * 0.22);
    st.receiveShadow = true;
    hillPath.add(st);
  }
  const hillPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.07, 1.9, 6)), darkTimberMat);
  hillPost.position.set(0.3, 0.95, 0.85);
  hillPath.add(hillPost);
  root.add(hillPath);

  // 1.16 溪岸 6 株 3A 垂柳（全面迁移至 H.createStylizedTree(willow) + 保留北岸八角石砌树穴与 inPlanter 防撑破边缘，彻底告别 X 交叉叶卡与平板柳条！）

  const willowSoilMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd0c6b8,
    map: humusSoilTex,
    ...(humusSoilNorm ? { normalMap: humusSoilNorm, normalScale: new THREE.Vector2(0.92, 0.92) } : {}),
    roughness: 0.96,
    metalness: 0.01,
  }));
  const willowMossMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8e0cf,
    map: mossyTurfTex,
    ...(mossyTurfNorm ? { normalMap: mossyTurfNorm, normalScale: new THREE.Vector2(1.05, 1.05) } : {}),
    roughness: 0.92,
    metalness: 0.01,
  }));

  function createWeepingWillow(x, z, scale = 1.0, seed = 1, { withStonePit = false, liftCanopy = 0, trimSignSide = 0, spreadXZ = 1.0 } = {}) {
    const wg = new THREE.Group();
    wg.name = withStonePit ? `chenglan_north_willow_${seed}` : `chenglan_south_willow_${seed}`;
    wg.position.set(x, 0, z);

    // 北岸垂柳专属紧凑八角错缝石砌树穴（缩径至 r = 0.50m + 稳扎北岸石街基层绝不悬空 + 远离栏杆 z = 3.14！）
    if (withStonePit) {
      const pitRad = 0.50;
      const pitSegs = 8;
      // 向下扎入河岸基层的实心八角青石基墩承托，100% 杜绝悬空感
      const pitSubPier = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(pitRad + 0.05, pitRad + 0.08, 0.72, 8)),
        stoneBankMat
      );
      pitSubPier.rotation.y = Math.PI / 8;
      pitSubPier.position.y = -0.34;
      pitSubPier.receiveShadow = true;
      wg.add(pitSubPier);

      // 两层错缝手工八角石块围壁
      for (let row = 0; row < 2; row++) {
        const ry = 0.11 + row * 0.19;
        const angOff = row * (Math.PI / pitSegs);
        for (let i = 0; i < pitSegs; i++) {
          const a = (i / pitSegs) * Math.PI * 2 + angOff;
          const st = new THREE.Mesh(
            tracker.geo(new THREE.BoxGeometry(0.39, 0.18, 0.15)),
            (i + row) % 2 === 0 ? wellStoneLightMat : wellStoneDarkMat
          );
          st.position.set(Math.sin(a) * pitRad, ry, Math.cos(a) * pitRad);
          st.rotation.y = a;
          st.castShadow = true;
          st.receiveShadow = true;
          wg.add(st);
        }
      }
      // 8 块错缝八角倒角石块压顶（彻底取代白泳圈 TorusGeometry！）
      for (let i = 0; i < pitSegs; i++) {
        const a = (i / pitSegs) * Math.PI * 2;
        const capBlk = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(0.43, 0.072, 0.19)),
          i % 2 === 0 ? wellStoneLightMat : wellStoneDarkMat
        );
        capBlk.position.set(Math.sin(a) * pitRad, 0.425, Math.cos(a) * pitRad);
        capBlk.rotation.y = a;
        capBlk.castShadow = true;
        capBlk.receiveShadow = true;
        wg.add(capBlk);
      }
      const pitSoil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(pitRad - 0.05, pitRad - 0.03, 0.36, 10)), willowSoilMat);
      pitSoil.position.y = 0.20;
      pitSoil.receiveShadow = true;
      const pitMossGeo = tracker.geo(new THREE.SphereGeometry(pitRad - 0.075, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42));
      const pPos = pitMossGeo.attributes.position;
      for (let vi = 0; vi < pPos.count; vi++) {
        const vx = pPos.getX(vi);
        const vy = pPos.getY(vi);
        const vz = pPos.getZ(vi);
        const lump = 1.0 + 0.12 * Math.sin(vx * 9.5 + seed * 1.7) * Math.cos(vz * 8.5 - seed);
        pPos.setY(vi, vy * lump);
      }
      pitMossGeo.computeVertexNormals();
      const pitMossMound = new THREE.Mesh(pitMossGeo, willowMossMat);
      pitMossMound.scale.set(1.0, 0.27, 1.0);
      pitMossMound.position.y = 0.34;
      pitMossMound.receiveShadow = true;
      wg.add(pitSoil, pitMossMound);
    }

    // 3A 方案 A 垂柳（R9 P0 根治：北岸垂柳整体北退脱离栏杆带、取消向栏杆扑倒前倾角、全部柳丝卡片与垂枝最低世界高度强制 >= 1.56m，0 穿栏杆 0 穿长椅！）
    const treeScale = (withStonePit ? scale * 0.90 : scale * 0.96) + liftCanopy * 0.06;
    const willowTree = H.createStylizedTree(tracker, {
      style: 'willow',
      scale: treeScale,
      seed: 100 + seed * 17,
      inPlanter: withStonePit,
    });
    // 北岸稳扎树池苔藓腐殖土丘（y = 0.36）并保持挺拔微舒展（收紧水平冠幅彻底脱离建筑、竖招牌、双头路灯与长椅），南岸稳扎草坡顶面（y = 0.08）
    willowTree.group.position.set(0, withStonePit ? 0.36 : 0.08, 0);
    if (spreadXZ !== 1.0) {
      willowTree.group.scale.set(spreadXZ, 1.0, spreadXZ);
    }
    willowTree.group.rotation.x = withStonePit ? -0.02 : -0.075;
    willowTree.group.rotation.y = (trimSignSide !== 0 ? trimSignSide * 0.42 : 0) + seed * 1.15;
    wg.add(willowTree.group);
    root.add(wg);

    // R9 P0：对北岸全部垂柳（含垂枝顶点与每一张 InstancedMesh 柳丝卡片）进行两轮收敛强制抬升 + 南缘透视防挡内收：
    //   - 无论方位角或 Z 位置，全部柳丝卡片最低世界 Y 严格 >= 1.56m（高于河岸木栏杆顶梁 0.90m 与长椅靠背 1.00m 逾 +0.56m！留足风摆余量仍远超 1.35m）
    //   - 凡伸向栏杆南侧 (z > 3.05) 的柳丝卡片同步按 hero 俯视视线方程抬升并柔收 Z 探幅，确保整排红木栏杆、花箱与长椅 100% 完整清晰露出！
    if (withStonePit) {
      wg.updateMatrixWorld(true);
      const mInst = new THREE.Matrix4();
      const mWorld = new THREE.Matrix4();
      const mInvParent = new THREE.Matrix4();
      const posW = new THREE.Vector3();
      const quatW = new THREE.Quaternion();
      const sclW = new THREE.Vector3();
      const instBox = new THREE.Box3();
      const vW = new THREE.Vector3();
      const vL = new THREE.Vector3();

      willowTree.group.traverse((obj) => {
        // 1) 检查非主干垂枝顶点，确保枝干外缘同样高于 1.56m 且不向下探入栏杆视线
        if (obj.isMesh && !obj.isInstancedMesh && obj.userData && obj.userData.trunkMeta && obj.geometry?.attributes?.position) {
          // 顺手润色：左主垂柳（seed === 2）树皮材质略压暗收沉，柔化叶隙露出的偏亮赤褐直枝（绝不动垂柳高度与栏杆间隙）
          if (seed === 2 && obj.material && obj.material.color) {
            obj.material.color.multiplyScalar(0.76);
          }
          const posAttr = obj.geometry.attributes.position;
          mInvParent.copy(obj.matrixWorld).invert();
          let barkDirty = false;
          for (let vi = 0; vi < posAttr.count; vi++) {
            vW.fromBufferAttribute(posAttr, vi).applyMatrix4(obj.matrixWorld);
            const hDist = Math.hypot(vW.x - x, vW.z - z);
            if (hDist > 0.50) {
              const southEx = Math.max(0, vW.z - 3.05);
              const safeBranchY = 1.62 + southEx * 0.44;
              if (vW.y < safeBranchY) {
                vW.y = safeBranchY;
                vL.copy(vW).applyMatrix4(mInvParent);
                posAttr.setXYZ(vi, vL.x, vL.y, vL.z);
                barkDirty = true;
              }
            }
          }
          if (barkDirty) {
            posAttr.needsUpdate = true;
            obj.geometry.computeBoundingBox();
            obj.geometry.computeBoundingSphere();
          }
        }

        // 2) 全部垂柳柳丝卡片两轮精确 Box3 收敛抬升 + 栏杆南侧柔收
        if (!obj.isInstancedMesh || !obj.geometry) return;
        obj.geometry.computeBoundingBox();
        const geoBB = obj.geometry.boundingBox;
        if (!geoBB) return;
        mInvParent.copy(obj.matrixWorld).invert();
        let dirty = false;
        for (let ii = 0; ii < obj.count; ii++) {
          obj.getMatrixAt(ii, mInst);
          mWorld.multiplyMatrices(obj.matrixWorld, mInst);
          let modified = false;
          for (let pass = 0; pass < 2; pass++) {
            instBox.copy(geoBB).applyMatrix4(mWorld);
            // 若垂枝过度向南 (+Z) 探越河岸栏杆或向北 (-Z) 靠近建筑/竖招牌，柔和收紧树冠包络零穿模
            const maxAllowedZ = z + 1.38; // z = 2.34..2.36 -> 最大南探 ~3.74m（紧贴树冠南沿，绝不垂幕遮栏杆）
            const minAllowedZ = z - 1.50; // 北侧严守 z >= 0.84，彻底远离北街商屋、斜木支架与竖招牌！
            const pullNorth = instBox.max.z > maxAllowedZ ? (instBox.max.z - maxAllowedZ) * 0.78 : 0;
            const pullSouth = instBox.min.z < minAllowedZ ? (minAllowedZ - instBox.min.z) * 0.85 : 0;
            const maxRadX = 1.85 * Math.min(1.0, spreadXZ + 0.12);
            const pullInLeft = (instBox.min.x < x - maxRadX) ? ((x - maxRadX) - instBox.min.x) * 0.82 : 0;
            const pullInRight = (instBox.max.x > x + maxRadX) ? (instBox.max.x - (x + maxRadX)) * 0.82 : 0;
            const effectiveMaxZ = instBox.max.z - pullNorth + pullSouth;
            const southBeyondRail = Math.max(0, effectiveMaxZ - 3.05);
            const minSafeY = 1.62 + southBeyondRail * 0.46;

            if (instBox.min.y < minSafeY || pullNorth > 0.005 || pullSouth > 0.005 || pullInLeft > 0.005 || pullInRight > 0.005) {
              mWorld.decompose(posW, quatW, sclW);
              if (pullNorth > 0.005) posW.z -= pullNorth;
              if (pullSouth > 0.005) posW.z += pullSouth;
              if (pullInLeft > 0.005) posW.x += pullInLeft;
              if (pullInRight > 0.005) posW.x -= pullInRight;
              if (instBox.min.y < minSafeY) {
                const needLift = (minSafeY - instBox.min.y) + 0.04;
                posW.y += needLift;
                if (pass === 0 && instBox.min.y < 1.38) {
                  sclW.y *= 0.84;
                }
              }
              mWorld.compose(posW, quatW, sclW);
              modified = true;
            }
          }
          if (modified) {
            mInst.multiplyMatrices(mInvParent, mWorld);
            obj.setMatrixAt(ii, mInst);
            dirty = true;
          }
        }
        if (dirty) obj.instanceMatrix.needsUpdate = true;
      });
    }

    animTrees.push(willowTree);
  }

  // Ultra-3A 比例校准：保留东西远端北岸垂柳与南岸垂柳，并将默认主镜头左右中景码头两翼升级为银白黑纹白桦 + 冰紫树（居中于栏杆留白开口、八角青石砌树池稳扎基层零穿模！）
  createWeepingWillow(-14.65, 2.34, 0.98, 1, { withStonePit: true, liftCanopy: 0.28, trimSignSide: 1, spreadXZ: 0.78 });
  createWeepingWillow(14.95,  2.34, 1.00, 4, { withStonePit: true, liftCanopy: 0.28, spreadXZ: 0.76 });
  createWeepingWillow(-12.8,  10.35, 1.08, 5, { withStonePit: false });
  createWeepingWillow(12.2,   10.35, 1.05, 6, { withStonePit: false });

  // 码头两翼专属多树种（八角错缝青石树池 + 树冠底沿 >= 1.72m 收敛护栏零穿模 + 沃土苔丘）
  function createShorelineSpecimenTree({ x, z, style, scale = 0.94, seed = 20, ry = 0, spreadXZ = 0.84, name }) {
    const tg = new THREE.Group();
    tg.name = name || `chenglan_shore_${style}_${seed}`;
    tg.position.set(x, 0, z);

    const pitRad = 0.48;
    const pitSegs = 8;
    const pitSubPier = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(pitRad + 0.05, pitRad + 0.08, 0.70, 8)),
      stoneBankMat
    );
    pitSubPier.rotation.y = Math.PI / 8;
    pitSubPier.position.y = -0.34;
    pitSubPier.receiveShadow = true;
    tg.add(pitSubPier);

    for (let row = 0; row < 2; row++) {
      const ryBlock = 0.10 + row * 0.185;
      const angOff = row * (Math.PI / pitSegs);
      for (let i = 0; i < pitSegs; i++) {
        const a = (i / pitSegs) * Math.PI * 2 + angOff;
        const st = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(0.37, 0.175, 0.145)),
          (i + row) % 2 === 0 ? wellStoneLightMat : wellStoneDarkMat
        );
        st.position.set(Math.sin(a) * pitRad, ryBlock, Math.cos(a) * pitRad);
        st.rotation.y = a;
        st.castShadow = true;
        st.receiveShadow = true;
        tg.add(st);
      }
    }
    for (let i = 0; i < pitSegs; i++) {
      const a = (i / pitSegs) * Math.PI * 2;
      const capBlk = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.41, 0.070, 0.185)),
        i % 2 === 0 ? wellStoneLightMat : wellStoneDarkMat
      );
      capBlk.position.set(Math.sin(a) * pitRad, 0.405, Math.cos(a) * pitRad);
      capBlk.rotation.y = a;
      capBlk.castShadow = true;
      capBlk.receiveShadow = true;
      tg.add(capBlk);
    }
    const pitSoil = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(pitRad - 0.05, pitRad - 0.03, 0.34, 10)), willowSoilMat);
    pitSoil.position.y = 0.19;
    pitSoil.receiveShadow = true;
    const pitMoss = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(pitRad - 0.075, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.42)),
      willowMossMat
    );
    pitMoss.scale.set(1.0, 0.25, 1.0);
    pitMoss.position.y = 0.33;
    pitMoss.receiveShadow = true;
    tg.add(pitSoil, pitMoss);

    const specTree = H.createStylizedTree(tracker, {
      style,
      scale,
      seed,
      inPlanter: true,
    });
    specTree.group.position.set(0, 0.34, 0);
    if (spreadXZ !== 1.0) specTree.group.scale.set(spreadXZ, 1.0, spreadXZ);
    specTree.group.rotation.y = ry;
    tg.add(specTree.group);
    root.add(tg);

    // 严格收敛树冠低垂叶卡与南向伸幅，确保 100% 高于河岸木栏杆 (y=0.90) 与石花箱，零穿模零遮挡！
    tg.updateMatrixWorld(true);
    const mInst = new THREE.Matrix4();
    const mWorld = new THREE.Matrix4();
    const mInvParent = new THREE.Matrix4();
    const posW = new THREE.Vector3();
    const quatW = new THREE.Quaternion();
    const sclW = new THREE.Vector3();
    const instBox = new THREE.Box3();
    specTree.group.traverse((obj) => {
      if (!obj.isInstancedMesh || !obj.geometry) return;
      obj.geometry.computeBoundingBox();
      const geoBB = obj.geometry.boundingBox;
      if (!geoBB) return;
      mInvParent.copy(obj.matrixWorld).invert();
      let dirty = false;
      for (let ii = 0; ii < obj.count; ii++) {
        obj.getMatrixAt(ii, mInst);
        mWorld.multiplyMatrices(obj.matrixWorld, mInst);
        instBox.copy(geoBB).applyMatrix4(mWorld);
        const maxAllowedZ = z + 1.28;
        const pullNorth = instBox.max.z > maxAllowedZ ? (instBox.max.z - maxAllowedZ) * 0.78 : 0;
        const minSafeY = 1.72 + Math.max(0, (instBox.max.z - pullNorth) - 3.05) * 0.42;
        if (instBox.min.y < minSafeY || pullNorth > 0.005) {
          mWorld.decompose(posW, quatW, sclW);
          if (pullNorth > 0.005) posW.z -= pullNorth;
          if (instBox.min.y < minSafeY) posW.y += (minSafeY - instBox.min.y) + 0.04;
          mWorld.compose(posW, quatW, sclW);
          mInst.multiplyMatrices(mInvParent, mWorld);
          obj.setMatrixAt(ii, mInst);
          dirty = true;
        }
      }
      if (dirty) obj.instanceMatrix.needsUpdate = true;
    });
    animTrees.push(specTree);
  }

  // 中左码头栏杆留白正中 (-7.35, 2.34)：挺拔银白黑纹金叶白桦；中右码头栏杆留白正中 (+8.42, 2.34)：清雅冰紫树（均配八角青石树池！）
  createShorelineSpecimenTree({
    x: -7.35, z: 2.34, style: 'birchGold', scale: 0.96, seed: 21, ry: 0.65, spreadXZ: 0.86,
    name: 'chenglan_pier_west_birchGold',
  });
  createShorelineSpecimenTree({
    x: 8.42, z: 2.34, style: 'iceViolet', scale: 0.90, seed: 42, ry: -0.48, spreadXZ: 0.80,
    name: 'chenglan_pier_east_iceViolet',
  });

  // 草坡自然河卵石 + 苔土过渡环辅助（给近中景草坡多树种根部提供自然草土收口，零浮空、零生硬插地！）
  const rootMoundGeo = tracker.geo(new THREE.SphereGeometry(0.68, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42));
  const rootRockGeo = tracker.geo(new THREE.DodecahedronGeometry(0.14, 1));
  function addGrassTreeTransition(x, y, z, seed, rad = 0.62) {
    const rg = new THREE.Group();
    rg.position.set(x, y, z);
    const mound = new THREE.Mesh(rootMoundGeo, willowMossMat);
    mound.scale.set(rad / 0.68, 0.22, rad / 0.68);
    mound.position.y = -0.02;
    mound.receiveShadow = true;
    rg.add(mound);
    const rockCount = 7;
    for (let k = 0; k < rockCount; k++) {
      const a = (k / rockCount) * Math.PI * 2 + seed * 0.47;
      const distR = rad * (0.78 + ((k * 37 + seed) % 7) * 0.03);
      const rk = new THREE.Mesh(rootRockGeo, k % 2 === 0 ? wellStoneLightMat : wellStoneDarkMat);
      rk.position.set(Math.cos(a) * distR, 0.035, Math.sin(a) * distR);
      rk.rotation.set(k * 0.5, a, seed * 0.3);
      const sxy = 0.78 + ((k * 13 + seed) % 5) * 0.12;
      rk.scale.set(sxy, 0.46, sxy * 0.82);
      rk.receiveShadow = true;
      rg.add(rk);
    }
    root.add(rg);
  }

  // 镇内中景视野 + 镇外林木多树种自然生态（银白黑纹白桦 birchGold/birchGreen + 绯红秋枫 mapleRed + 冰紫树 iceViolet）
  // 核心 5 棵中景树经 1080p 视锥投影与屋顶 Box3 净空核验，自然落入默认视野左右与中景两翼，零穿模建筑/路灯/码头栏杆！
  const outerPerimeterTrees = [
    // 【默认视野黄金中景群：白桦 + 红枫 + 冰紫清晰入画 + 根部河卵石苔土过渡】
    { x: 10.15,  y: -0.04, z: -10.05, style: 'birchGold',  scale: 1.02, seed: 26, ry: 0.72, grassBorder: true, clearBakeryRoof: true }, // 中右开阔庭院：双干银白黑纹金叶白桦（向右后平移脱离右侧老虎窗瓦顶 >= 0.58m！）
    { x: -8.35,  y: -0.04, z: -10.85, style: 'mapleRed',   scale: 1.24, seed: 16, ry: 0.85, grassBorder: true }, // 中左天际线：杂货铺与公会双屋脊间探出绯红秋枫
    { x: 12.15,  y: -0.04, z: -11.55, style: 'iceViolet',  scale: 1.06, seed: 38, ry: 1.54, grassBorder: true }, // 中右后巷水岸：清雅冰紫树
    { x: -5.25,  y: -0.04, z: -12.25, style: 'birchGreen', scale: 1.20, seed: 24, ry: 2.32, grassBorder: true }, // 公会西后高挑双干银白桦露冠
    { x:  1.85,  y: -0.04, z: -13.05, style: 'mapleRed',   scale: 1.18, seed: 29, ry: 1.18, grassBorder: true }, // 公会东后与烘焙屋间探出绯红枫冠
    // 【南岸中景东西两翼：零挡木桥与帆船，标准视角与漫游丰满前岸层次】
    { x: -7.20,  y:  0.08, z:  10.65, style: 'mapleRed',   scale: 0.96, seed: 12, ry: 2.05, grassBorder: true },
    { x:  7.35,  y:  0.08, z:  10.65, style: 'birchGreen', scale: 0.98, seed: 24, ry: 1.42, grassBorder: true },
    // 【外围环镇四色交错林：完整覆盖东西漫游视域】
    { x: -26.80, y: -0.04, z: -4.60,  style: 'mapleRed',   scale: 0.94, seed: 27, ry: 0.42 },
    { x: -23.50, y: -0.04, z: -6.40,  style: 'birchGold',  scale: 1.04, seed: 11, ry: 1.05 },
    { x: -21.80, y: -0.04, z: -13.00, style: 'birchGreen', scale: 1.00, seed: 22, ry: 2.15 },
    { x: -15.20, y: -0.04, z: -12.40, style: 'iceViolet',  scale: 1.04, seed: 34, ry: 0.96, grassBorder: true },
    { x: 16.80,  y: -0.04, z: -12.65, style: 'iceViolet',  scale: 1.04, seed: 36, ry: 1.92, grassBorder: true },
    { x: 22.40,  y: -0.04, z: -11.20, style: 'mapleRed',   scale: 0.94, seed: 25, ry: 2.38 },
    { x: 24.40,  y: -0.04, z: -5.80,  style: 'birchGold',  scale: 1.00, seed: 13, ry: 0.54 },
    { x: 28.00,  y: -0.04, z: -4.60,  style: 'birchGreen', scale: 1.02, seed: 28, ry: 1.74 },
    { x: -19.60, y:  0.08, z:  12.65, style: 'birchGold',  scale: 0.96, seed: 30, ry: 0.88 },
    { x: 19.60,  y:  0.08, z:  12.75, style: 'birchGold',  scale: 0.96, seed: 32, ry: 2.28 },
  ];

  // 计算右侧烘焙暖屋老虎窗瓦顶精确世界 Box3，为屋后银白桦提供 >= 0.58m 刚性净空护栏
  backBakery.updateMatrixWorld(true);
  const bakeryRoofBox = new THREE.Box3().setFromObject(bbRoof);
  const mapleCrimsonDeep = new THREE.Color(0x9a1826);
  const mapleScarletMid = new THREE.Color(0xdc2824);
  const mapleCoralSun = new THREE.Color(0xf65632);
  const mapleWorkCol = new THREE.Color();
  const treeTmpMat = new THREE.Matrix4();
  const treeWorldMat = new THREE.Matrix4();
  const treeInvMat = new THREE.Matrix4();
  const treePos = new THREE.Vector3();
  const treeQuat = new THREE.Quaternion();
  const treeScl = new THREE.Vector3();
  const treeCardBox = new THREE.Box3();

  outerPerimeterTrees.forEach((ts, idx) => {
    if (ts.grassBorder) {
      addGrassTreeTransition(ts.x, ts.y, ts.z, ts.seed, 0.62 * Math.min(1.15, ts.scale));
    }
    const tr = H.createStylizedTree(tracker, { style: ts.style, scale: ts.scale, seed: ts.seed, inPlanter: false });
    tr.group.name = `chenglan_outer_${ts.style}_${idx}`;
    tr.group.position.set(ts.x, ts.y, ts.z);
    tr.group.rotation.y = ts.ry;
    root.add(tr.group);

    // P0-1：对右侧烘焙屋后银白桦树冠叶卡执行 Box3 精确验明与微收，保证距屋顶瓦面严格 >= 0.58m 净空零穿模！
    if (ts.clearBakeryRoof) {
      tr.group.updateMatrixWorld(true);
      const safeMinX = bakeryRoofBox.max.x + 0.58;
      tr.group.traverse((obj) => {
        if (!obj.isInstancedMesh || !obj.geometry) return;
        obj.geometry.computeBoundingBox();
        const geoBB = obj.geometry.boundingBox;
        if (!geoBB) return;
        treeInvMat.copy(obj.matrixWorld).invert();
        let dirty = false;
        for (let ii = 0; ii < obj.count; ii++) {
          obj.getMatrixAt(ii, treeTmpMat);
          treeWorldMat.multiplyMatrices(obj.matrixWorld, treeTmpMat);
          treeCardBox.copy(geoBB).applyMatrix4(treeWorldMat);
          const nearRoofZ = treeCardBox.max.z > bakeryRoofBox.min.z - 0.58 && treeCardBox.min.z < bakeryRoofBox.max.z + 0.58;
          const nearRoofY = treeCardBox.min.y < bakeryRoofBox.max.y + 0.45;
          if (nearRoofZ && nearRoofY && treeCardBox.min.x < safeMinX) {
            const pushX = (safeMinX - treeCardBox.min.x) + 0.04;
            treeWorldMat.decompose(treePos, treeQuat, treeScl);
            treePos.x += pushX;
            treeScl.multiplyScalar(0.88);
            treeWorldMat.compose(treePos, treeQuat, treeScl);
            treeTmpMat.multiplyMatrices(treeInvMat, treeWorldMat);
            obj.setMatrixAt(ii, treeTmpMat);
            dirty = true;
          }
        }
        if (dirty) obj.instanceMatrix.needsUpdate = true;
      });
    }

    // P1-3：拉正全部红枫树冠至清澈绯红/珊瑚橙色相（抵消暮色暖黄光与基础叶图残余绿意，彻底告别黄赭！）
    if (ts.style === 'mapleRed') {
      tr.group.traverse((obj) => {
        if (!obj.isInstancedMesh || !obj.instanceColor) return;
        if (obj.material && obj.material.color) {
          obj.material.color.setHex(0xffcdc0);
          obj.material.needsUpdate = true;
        }
        let minY = Infinity;
        let maxY = -Infinity;
        for (let ii = 0; ii < obj.count; ii++) {
          obj.getMatrixAt(ii, treeTmpMat);
          const py = treeTmpMat.elements[13];
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
        }
        const spanY = Math.max(0.5, maxY - minY);
        for (let ii = 0; ii < obj.count; ii++) {
          obj.getMatrixAt(ii, treeTmpMat);
          const px = treeTmpMat.elements[12];
          const py = treeTmpMat.elements[13];
          const pz = treeTmpMat.elements[14];
          const hFrac = THREE.MathUtils.clamp((py - minY) / spanY, 0, 1);
          const radial = Math.min(1, Math.hypot(px, pz) / (1.85 * ts.scale));
          const varSeed = Math.sin(ii * 12.9898 + ts.seed * 78.233) * 43758.5453;
          const jitter = (varSeed - Math.floor(varSeed)) - 0.5;
          const t = THREE.MathUtils.clamp(hFrac * 0.64 + radial * 0.28 + jitter * 0.14, 0, 1);
          if (t < 0.45) {
            mapleWorkCol.copy(mapleCrimsonDeep).lerp(mapleScarletMid, t / 0.45);
          } else {
            mapleWorkCol.copy(mapleScarletMid).lerp(mapleCoralSun, (t - 0.45) / 0.55);
          }
          mapleWorkCol.offsetHSL(jitter * 0.014, 0.06, jitter * 0.03);
          obj.setColorAt(ii, mapleWorkCol);
        }
        obj.instanceColor.needsUpdate = true;
      });
    }

    animTrees.push(tr);
  });

  // 1.17 澄岚运河港口帆船群（流线型弧底实木船身 + 船肋座板 + 桅杆索具 + 卷帆 + 船尾铜灯）
  const hullOakMat = makePbrMat({
    color: 0x6b4428,
    map: cloneTex(worldTex.woodPlanks('warm').map, 3, 1.4),
    roughness: 0.68,
    metalness: 0.05,
    side: THREE.DoubleSide,
  }, 'walnut', 3, 1.4, 0.56);
  const hullDarkOakMat = makePbrMat({
    color: 0x3f2718,
    map: cloneTex(worldTex.woodPlanks('dark').map, 2.5, 1.2),
    roughness: 0.72,
    metalness: 0.06,
  }, 'walnut', 2.5, 1.2, 0.52);
  // 暖米亚麻褶皱卷帆自绘贴图 + 同源布褶法线（告别惨白塑料萝卜！）
  const furledSailCanvas = document.createElement('canvas');
  furledSailCanvas.width = 256;
  furledSailCanvas.height = 256;
  {
    const fc = furledSailCanvas.getContext('2d');
    const bg = fc.createLinearGradient(0, 0, 256, 0);
    bg.addColorStop(0.0, '#d8c5a2');
    bg.addColorStop(0.35, '#ebe0c6');
    bg.addColorStop(0.70, '#dfcea9');
    bg.addColorStop(1.0, '#d2be96');
    fc.fillStyle = bg;
    fc.fillRect(0, 0, 256, 256);
    // 亚麻经纬粗织纹 + 纵向折叠阴影沟槽
    for (let x = 0; x < 256; x += 4) {
      fc.fillStyle = x % 8 === 0 ? 'rgba(92, 68, 42, 0.08)' : 'rgba(255, 248, 232, 0.06)';
      fc.fillRect(x, 0, 2, 256);
    }
    for (let y = 0; y < 256; y += 5) {
      fc.fillStyle = y % 10 === 0 ? 'rgba(84, 60, 36, 0.09)' : 'rgba(255, 250, 236, 0.05)';
      fc.fillRect(0, y, 256, 2);
    }
    for (let k = 0; k < 10; k++) {
      const fx = 12 + k * 25;
      const g = fc.createLinearGradient(fx - 9, 0, fx + 9, 0);
      g.addColorStop(0.0, 'rgba(92, 68, 42, 0)');
      g.addColorStop(0.45, 'rgba(84, 58, 34, 0.28)');
      g.addColorStop(0.65, 'rgba(255, 248, 230, 0.22)');
      g.addColorStop(1.0, 'rgba(92, 68, 42, 0)');
      fc.fillStyle = g;
      fc.fillRect(fx - 9, 0, 18, 256);
    }
    // 细密双线帆布拼接缝线
    fc.strokeStyle = 'rgba(110, 82, 50, 0.30)';
    fc.setLineDash([5, 4]);
    fc.lineWidth = 1.5;
    [64, 128, 192].forEach((sy) => {
      fc.beginPath();
      fc.moveTo(0, sy);
      fc.lineTo(256, sy);
      fc.stroke();
    });
    fc.setLineDash([]);
  }
  const furledSailTex = new THREE.CanvasTexture(furledSailCanvas);
  furledSailTex.wrapS = THREE.RepeatWrapping;
  furledSailTex.wrapT = THREE.RepeatWrapping;
  furledSailTex.repeat.set(2, 2);
  if ('SRGBColorSpace' in THREE) furledSailTex.colorSpace = THREE.SRGBColorSpace;
  furledSailTex.anisotropy = 4;
  furledSailTex.needsUpdate = true;
  tracker.tex(furledSailTex);
  const furledSailNorm = createSobelNormalTex(furledSailCanvas, 2.4, 2, 2);

  const sailLinenMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: furledSailTex,
    ...(furledSailNorm ? { normalMap: furledSailNorm, normalScale: new THREE.Vector2(0.75, 0.75) } : {}),
    color: 0xf4ead4,
    roughness: 0.90,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }));
  const riggingRopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2a376,
    roughness: 0.92,
  }));

  // 构造流线型弧底木船身 BufferGeometry（U 型弧底船壳，头尖尾收，零低模圆锥、零 NaN）
  function createCurvedBoatHullGeo(length = 4.6, beam = 1.46, depth = 0.78) {
    const segU = 26;
    const segV = 14;
    const cols = segV + 1;
    const vertCount = (segU + 1) * cols;
    const pos = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = [];

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU; // 0 = 船尾, 1 = 船首
      const x = (u - 0.5) * length;
      // 欧洲运河帆船流线型船宽分布：船尾适度收拢、中舱丰满、船首流畅尖收
      const sProfile = Math.sin(Math.pow(u, 0.86) * Math.PI);
      const sternBias = 0.24 + 0.76 * Math.pow(Math.max(0, sProfile), 0.66);
      const bowTaper = u > 0.85 ? Math.max(0.03, (1.0 - u) / 0.15) : 1.0;
      const halfB = (beam * 0.5) * Math.min(1.0, sternBias) * (0.14 + 0.86 * Math.sqrt(bowTaper));
      // 船舷起翘（sheer line）与龙骨弧底（rocker）
      const endCurve = Math.pow(2 * u - 1, 2);
      const sheerY = depth * (0.48 + 0.26 * endCurve);
      const keelY = -depth * (0.44 - 0.24 * endCurve);

      for (let iv = 0; iv <= segV; iv++) {
        const v = (iv / segV) * 2 - 1; // -1..+1 (左舷经龙骨到右舷)
        const phi = v * Math.PI * 0.5;
        // 弧底 U 型横剖面（平滑龙骨底部与外飘船舷）
        const z = Math.sin(phi) * halfB;
        const tArc = 1.0 - Math.cos(phi); // 龙骨为 0，舷顶为 1
        const y = keelY + Math.pow(Math.max(0, tArc), 0.82) * (sheerY - keelY);
        const idx = iu * cols + iv;
        pos[idx * 3] = x;
        pos[idx * 3 + 1] = y;
        pos[idx * 3 + 2] = z;
        uvs[idx * 2] = u * 3.0;
        uvs[idx * 2 + 1] = (v + 1) * 0.5;
      }
    }
    for (let iu = 0; iu < segU; iu++) {
      for (let iv = 0; iv < segV; iv++) {
        const a = iu * cols + iv;
        const b = (iu + 1) * cols + iv;
        const c = (iu + 1) * cols + (iv + 1);
        const d = iu * cols + (iv + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geo = tracker.geo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function createCanalSailboat({
    x,
    z,
    ry = 0,
    scale = 1.0,
    length = 4.6,
    beam = 1.48,
    mastH = 3.85,
    trimHex = 0x1e4068,
    pennantHex = 0xb91c1c,
    moorX = null,
    moorZ = null,
    phase = 0,
  }) {
    const boat = new THREE.Group();
    boat.position.set(x, -0.38, z);
    boat.rotation.y = ry;
    boat.scale.setScalar(scale);

    const depth = 0.78;
    const trimMat = makePbrMat({ color: trimHex, roughness: 0.55, metalness: 0.08 }, 'walnut', 2, 1, 0.34);

    // 1. 流线型弧底实木主船身
    const hullMesh = new THREE.Mesh(createCurvedBoatHullGeo(length, beam, depth), hullOakMat);
    hullMesh.castShadow = true;
    hullMesh.receiveShadow = true;
    boat.add(hullMesh);

    // 2. 船舷厚木压条（左右舷护舷曲线 TubeGeometry）+ 彩色装饰护舷带
    [-1, 1].forEach((side) => {
      const gunwalePts = [];
      const stripePts = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const px = (u - 0.5) * length;
        const sProf = Math.sin(Math.pow(u, 0.86) * Math.PI);
        const sternBias = 0.24 + 0.76 * Math.pow(Math.max(0, sProf), 0.66);
        const bowTaper = u > 0.85 ? Math.max(0.03, (1.0 - u) / 0.15) : 1.0;
        const halfB = (beam * 0.5) * Math.min(1.0, sternBias) * (0.14 + 0.86 * Math.sqrt(bowTaper));
        const endC = Math.pow(2 * u - 1, 2);
        const sy = depth * (0.48 + 0.26 * endC);
        gunwalePts.push(new THREE.Vector3(px, sy + 0.02, side * halfB));
        stripePts.push(new THREE.Vector3(px, sy - 0.13, side * (halfB + 0.015)));
      }
      const gCurve = new THREE.CatmullRomCurve3(gunwalePts);
      const sCurve = new THREE.CatmullRomCurve3(stripePts);
      boat.add(
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(gCurve, 22, 0.052, 7, false)), hullDarkOakMat),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sCurve, 20, 0.036, 6, false)), trimMat)
      );
    });

    // 3. 弧形龙骨、弯翘船首柱、尾封板、实木船舵与舵柄
    const keelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-length * 0.5, depth * 0.52, 0),
      new THREE.Vector3(-length * 0.44, -depth * 0.22, 0),
      new THREE.Vector3(0, -depth * 0.46, 0),
      new THREE.Vector3(length * 0.43, -depth * 0.22, 0),
      new THREE.Vector3(length * 0.54, depth * 0.82, 0),
    ]);
    boat.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(keelCurve, 20, 0.058, 7, false)), hullDarkOakMat));

    const sternTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, depth * 0.72, beam * 0.44)), hullDarkOakMat);
    sternTransom.position.set(-length * 0.48, depth * 0.22, 0);
    sternTransom.rotation.z = -0.18;
    const rudder = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.66, 0.055)), hullDarkOakMat);
    rudder.position.set(-length * 0.54, 0.06, 0);
    const tiller = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.03, 0.78, 6)), warmWoodMat);
    tiller.rotation.z = Math.PI * 0.45;
    tiller.position.set(-length * 0.38, depth * 0.66, 0);
    boat.add(sternTransom, rudder, tiller);

    // 4. 船舱木甲板、前后舱板、横向船肋与坐凳
    const deck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length * 0.78, 0.06, beam * 0.68)), warmWoodMat);
    deck.position.set(-0.04, 0.08, 0);
    const foreDeck = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length * 0.24, 0.07, beam * 0.56)), hullDarkOakMat);
    foreDeck.position.set(length * 0.30, depth * 0.42, 0);
    const aftCabin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length * 0.22, 0.34, beam * 0.62)), trimMat);
    aftCabin.position.set(-length * 0.30, depth * 0.30, 0);
    const aftCabinRoof = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(length * 0.25, 0.06, beam * 0.66)), hullDarkOakMat);
    aftCabinRoof.position.set(-length * 0.30, depth * 0.50, 0);
    boat.add(deck, foreDeck, aftCabin, aftCabinRoof);

    [-0.7, 0.0, 0.7].forEach((tx) => {
      const thwart = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.28, 0.055, beam * 0.84)), warmWoodMat);
      thwart.position.set(tx, depth * 0.34, 0);
      boat.add(thwart);
    });

    // 5. 锥形主桅杆、斜桅（bowsprit）、横桁与帆桁
    const mastX = length * 0.08;
    const mast = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.038, 0.082, mastH, 10)), warmWoodMat);
    mast.position.set(mastX, mastH * 0.5 + 0.05, 0);
    mast.castShadow = true;
    const mastCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 10)), hullDarkOakMat);
    mastCollar.position.set(mastX, depth * 0.38, 0);
    const crosstree = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.05, 0.05, 0.86)), hullDarkOakMat);
    crosstree.position.set(mastX, mastH * 0.72, 0);
    const mastOrb = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.06, 8, 8)), brassFittingsMat);
    mastOrb.position.set(mastX, mastH + 0.08, 0);
    // 前伸斜桅
    const bowsprit = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.025, 0.052, 1.45, 8)), warmWoodMat);
    bowsprit.position.set(length * 0.58, depth * 0.74, 0);
    bowsprit.rotation.z = -Math.PI * 0.42;
    // 主帆下桁（boom）与斜上桁（gaff yard）
    const boomLen = length * 0.52;
    const boom = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.042, boomLen, 8)), warmWoodMat);
    boom.rotation.z = Math.PI * 0.5;
    boom.position.set(mastX - boomLen * 0.48, 1.18, 0);
    const yardLen = length * 0.46;
    const yard = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.028, 0.036, yardLen, 8)), warmWoodMat);
    yard.rotation.z = Math.PI * 0.5 + 0.24;
    yard.position.set(mastX - yardLen * 0.44, mastH * 0.74, 0);
    boat.add(mast, mastCollar, crosstree, mastOrb, bowsprit, boom, yard);

    // 6. 暖米亚麻褶皱卷帆 + 细麻绳斜绕捆扎（彻底告别黑橡皮筋白萝卜！）
    function addFurledSail(len, cx, cy, rotZ, radMax) {
      const fPts = [];
      for (let i = 0; i <= 22; i++) {
        const t = i / 22;
        const env = Math.sin(t * Math.PI);
        const fold = 0.86 + 0.11 * Math.sin(t * Math.PI * 7 + 0.4) + 0.06 * Math.cos(t * Math.PI * 13);
        const r = Math.max(0.014, radMax * Math.pow(Math.max(0, env), 0.40) * fold);
        fPts.push(new THREE.Vector2(r, (t - 0.5) * len));
      }
      const fg = new THREE.Group();
      fg.position.set(cx, cy, 0);
      fg.rotation.z = rotZ;
      const sailRoll = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(fPts, 14)), sailLinenMat);
      sailRoll.scale.set(1.06, 1.0, 0.86); // 微扁自然垂坠亚麻布卷
      sailRoll.castShadow = true;
      fg.add(sailRoll);

      // 连续细麻绳斜缠绕卷帆（自然暖麻绳色 + 纤细绳径，零黑粗胶圈！）
      const turns = 4.5;
      const lashingPts = [];
      const steps = 42;
      for (let k = 0; k <= steps; k++) {
        const t = 0.10 + (k / steps) * 0.80;
        const ang = (k / steps) * Math.PI * 2 * turns;
        const env = Math.sin(t * Math.PI);
        const rr = Math.max(0.02, radMax * Math.pow(Math.max(0, env), 0.40) * 0.96);
        lashingPts.push(new THREE.Vector3(Math.cos(ang) * rr * 1.08, (t - 0.5) * len, Math.sin(ang) * rr * 0.90));
      }
      const lashCurve = new THREE.CatmullRomCurve3(lashingPts);
      fg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(lashCurve, 44, 0.0085, 5, false)), riggingRopeMat));
      boat.add(fg);
    }
    addFurledSail(boomLen * 0.94, mastX - boomLen * 0.48, 1.29, Math.PI * 0.5, 0.135);
    addFurledSail(yardLen * 0.88, mastX - yardLen * 0.44, mastH * 0.72, Math.PI * 0.5 + 0.24, 0.088);

    // 7. 桅杆索具系统（前支索、后支索、左右侧支索、绳梯横档与升帆索）
    function addRopeSeg(p0, p1, r = 0.011) {
      const dist = p0.distanceTo(p1);
      if (!Number.isFinite(dist) || dist < 0.05) return;
      const mesh = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(r, r, dist, 5)), riggingRopeMat);
      mesh.position.copy(p0).add(p1).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
      boat.add(mesh);
    }
    const mastTop = new THREE.Vector3(mastX, mastH - 0.05, 0);
    const mastSpread = new THREE.Vector3(mastX, mastH * 0.72, 0);
    const bowTip = new THREE.Vector3(length * 0.72, depth * 0.92, 0);
    const bowDeck = new THREE.Vector3(length * 0.44, depth * 0.60, 0);
    const sternPt = new THREE.Vector3(-length * 0.46, depth * 0.58, 0);
    addRopeSeg(mastTop, bowTip, 0.012);
    addRopeSeg(mastSpread, bowDeck, 0.010);
    addRopeSeg(mastTop, sternPt, 0.011);
    addRopeSeg(new THREE.Vector3(mastX, mastH * 0.92, 0), new THREE.Vector3(mastX - boomLen * 0.90, 1.22, 0), 0.009);
    // 左右支索与绳梯横档
    [-1, 1].forEach((side) => {
      const shTop = new THREE.Vector3(mastX, mastH * 0.84, side * 0.04);
      const shMidA = new THREE.Vector3(mastX - 0.16, depth * 0.50, side * (beam * 0.47));
      const shMidB = new THREE.Vector3(mastX + 0.16, depth * 0.50, side * (beam * 0.47));
      addRopeSeg(shTop, shMidA, 0.010);
      addRopeSeg(shTop, shMidB, 0.010);
      for (let rl = 1; rl <= 5; rl++) {
        const f = rl / 6.5;
        const ra = new THREE.Vector3().lerpVectors(shMidA, shTop, f);
        const rb = new THREE.Vector3().lerpVectors(shMidB, shTop, f);
        addRopeSeg(ra, rb, 0.007);
      }
    });

    // 8. 桅顶风向燕尾旗 + 船尾暖光黄铜提灯
    const pennantPiv = new THREE.Group();
    pennantPiv.position.set(mastX, mastH - 0.10, 0);
    const pShape = new THREE.Shape();
    pShape.moveTo(0, 0.09);
    pShape.lineTo(-0.78, 0.04);
    pShape.lineTo(-0.60, 0);
    pShape.lineTo(-0.78, -0.04);
    pShape.lineTo(0, -0.09);
    pShape.closePath();
    const pennantMesh = new THREE.Mesh(
      tracker.geo(new THREE.ShapeGeometry(pShape)),
      tracker.mat(new THREE.MeshStandardMaterial({ color: pennantHex, roughness: 0.8, side: THREE.DoubleSide }))
    );
    pennantPiv.add(pennantMesh);
    boat.add(pennantPiv);

    const sternLanternMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6b672,
      emissive: new THREE.Color(0xdc7e22),
      emissiveIntensity: 0.72,
      roughness: 0.42,
    }));
    const lPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.02, 0.025, 0.72, 6)), quayIronMat);
    lPost.position.set(-length * 0.45, depth * 0.76, 0);
    const lGlass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.06, 0.18, 6)), sternLanternMat);
    lGlass.position.set(-length * 0.45, depth * 0.76 + 0.38, 0);
    const lRoof = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.10, 0.10, 6)), brassFittingsMat);
    lRoof.position.set(-length * 0.45, depth * 0.76 + 0.51, 0);
    boat.add(lPost, lGlass, lRoof);

    root.add(boat);

    // 9. 系往运河岸壁铜系缆环的悬垂麻缆
    if (typeof moorX === 'number' && typeof moorZ === 'number') {
      const bowWorldX = x + Math.cos(ry) * (length * 0.44 * scale);
      const bowWorldZ = z - Math.sin(ry) * (length * 0.44 * scale);
      const mCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bowWorldX, -0.38 + depth * 0.62 * scale, bowWorldZ),
        new THREE.Vector3((bowWorldX + moorX) * 0.5, -0.40, (bowWorldZ + moorZ) * 0.5),
        new THREE.Vector3(moorX, -0.06, moorZ),
      ]);
      root.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mCurve, 12, 0.018, 6, false)), riggingRopeMat));
    }

    animSailboats.push({
      group: boat,
      pennantPiv,
      sternLanternMat,
      baseY: -0.38,
      baseRy: ry,
      phase,
    });
    return boat;
  }

  // 在运河东西两侧宽阔港湾泊位停靠 3 艘港口帆船（|x| >= 12.4，彻底避开 Hero 视口边角残切！）
  createCanalSailboat({
    x: -12.6, z: 7.20, ry: 0.12, scale: 0.96, length: 4.5, beam: 1.44, mastH: 3.75,
    trimHex: 0x1e4068, pennantHex: 0x1658eb, moorX: -11.4, moorZ: 9.16, phase: 0.4,
  });
  createCanalSailboat({
    x: 12.4, z: 7.25, ry: -0.18, scale: 0.98, length: 4.6, beam: 1.48, mastH: 3.85,
    trimHex: 0x7c2d26, pennantHex: 0xd97706, moorX: 11.4, moorZ: 9.16, phase: 2.1,
  });
  createCanalSailboat({
    x: -18.2, z: 6.85, ry: 0.08, scale: 0.88, length: 4.2, beam: 1.38, mastH: 3.45,
    trimHex: 0x2d5a42, pennantHex: 0xf59e0b, moorX: -18.2, moorZ: 9.16, phase: 3.9,
  });

  // 1.18 连绵起伏青黛远山脉（彻底消灭低模圆锥！多倍频 FBM 地形脊线 + 顶点高程雾化着色）
  function buildSculptedMountainRange({
    width,
    depth,
    segX,
    segZ,
    zCenter,
    baseH,
    ampH,
    valleyDip = 0.48,
    seed = 1,
    colFoot = 0x2a4152,
    colMid = 0x37526c,
    colRidge = 0x5c7592,
  }) {
    const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, segX, segZ));
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    const count = pos.count;
    const colors = new Float32Array(count * 3);
    const cFoot = new THREE.Color(colFoot);
    const cMid = new THREE.Color(colMid);
    const cRidge = new THREE.Color(colRidge);
    const cOut = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const u = (px / (width * 0.5)); // -1..1
      const v = (pz / (depth * 0.5)); // -1..1
      // 前后柔顺落脚至地面以下，绝无生硬切边
      const zEnv = Math.pow(Math.max(0, Math.cos(v * Math.PI * 0.5)), 1.35);
      // 中央谷地适度收低，让运河古镇天际线与晚霞天空开阔呼吸
      const valleyFactor = 1.0 - valleyDip * Math.exp(-u * u * 5.2);
      // 多倍频山脊谐波叠加（连绵起伏、柔和山鞍、零尖刺圆锥）
      const w1 = 0.5 + 0.5 * Math.sin(px * 0.085 + seed * 1.9 + pz * 0.07);
      const w2 = 1.0 - Math.abs(Math.sin(px * 0.17 - seed * 2.7 + pz * 0.14));
      const w3 = 0.5 + 0.5 * Math.cos(px * 0.34 + seed * 4.1 - pz * 0.22);
      const ridge = w1 * 0.52 + w2 * 0.34 + w3 * 0.14;
      const edgeFade = Math.max(0.15, 1.0 - Math.pow(Math.abs(u), 3.4));
      const h = (baseH + ridge * ampH) * valleyFactor * zEnv * edgeFade - 1.25;
      pos.setY(i, h);

      const hNorm = THREE.MathUtils.clamp((h + 1.25) / Math.max(1.0, baseH + ampH), 0, 1);
      if (hNorm < 0.55) {
        cOut.copy(cFoot).lerp(cMid, hNorm / 0.55);
      } else {
        cOut.copy(cMid).lerp(cRidge, (hNorm - 0.55) / 0.45);
      }
      colors[i * 3] = cOut.r;
      colors[i * 3 + 1] = cOut.g;
      colors[i * 3 + 2] = cOut.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = tracker.mat(new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02,
      flatShading: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 0, zCenter);
    mesh.receiveShadow = false;
    root.add(mesh);
    return mesh;
  }

  // 三重层次感欧洲阿尔卑斯/安纳西湖畔远山山脉（近麓、中脊、远黛）
  buildSculptedMountainRange({
    width: 156, depth: 18, segX: 84, segZ: 14, zCenter: -27.5,
    baseH: 3.4, ampH: 6.2, valleyDip: 0.58, seed: 1.3,
    colFoot: 0x2c443c, colMid: 0x3b5664, colRidge: 0x5c778b,
  });
  buildSculptedMountainRange({
    width: 172, depth: 22, segX: 88, segZ: 14, zCenter: -44.0,
    baseH: 6.2, ampH: 10.5, valleyDip: 0.46, seed: 3.7,
    colFoot: 0x263b52, colMid: 0x354d6e, colRidge: 0x627c9e,
  });
  buildSculptedMountainRange({
    width: 190, depth: 26, segX: 92, segZ: 14, zCenter: -60.0,
    baseH: 9.5, ampH: 14.0, valleyDip: 0.34, seed: 6.1,
    colFoot: 0x1f3047, colMid: 0x2d4363, colRidge: 0x738cb2,
  });

  // =========================================================================
  // PASS 2 · 再精细化（Artisan Props & Storytelling Micro-Details）
  // 河床鹅卵石、溪岸芦苇菖蒲、桥头四盏纸灯笼柱、长木凳、晒架、酒桶与野花草甸
  // =========================================================================

  // 2.1 InstancedMesh 河床鹅卵石（180 颗）
  const pebbleGeo = tracker.geo(new THREE.DodecahedronGeometry(0.24, 1));
  const pebbleMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }));
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, 180);
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const pebblePalette = [0x6b7280, 0x8b7e6d, 0x526570, 0x9ca3af, 0x736357];
  for (let i = 0; i < 180; i++) {
    dummy.position.set(-30 + rnd() * 60, -0.9 + rnd() * 0.14, 3.5 + rnd() * 5.6);
    dummy.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    const sx = 0.7 + rnd() * 1.3;
    dummy.scale.set(sx, 0.35 + rnd() * 0.35, sx * (0.7 + rnd() * 0.5));
    dummy.updateMatrix();
    pebbleInst.setMatrixAt(i, dummy.matrix);
    tmpCol.setHex(pebblePalette[Math.floor(rnd() * pebblePalette.length)]);
    pebbleInst.setColorAt(i, tmpCol);
  }
  pebbleInst.instanceMatrix.needsUpdate = true;
  if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;
  root.add(pebbleInst);

  // 2.2 256×256 纤细尖梢水际岸草与轻羽芦花簇（精准外移至水际湿石脚 z >= 3.58 成簇生长，零穿岸壁！）
  const bankGrassTex = makeCanvasTex(256, 256, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    let bs = 41927;
    const brnd = () => { bs = (bs * 16807) % 2147483647; return (bs - 1) / 2147483646; };
    const bladeCols = ['#163b22', '#266134', '#3d8244', '#63a856', '#8ec470'];
    // 28 枚基部宽、尖梢锐细的自然弧弯莎草/菖蒲叶
    for (let i = 0; i < 28; i++) {
      const bx = 44 + (i / 27) * 168 + (brnd() - 0.5) * 12;
      const spread = (bx - cw * 0.5) * (0.78 + brnd() * 0.52);
      const tipX = Math.max(10, Math.min(cw - 10, bx + spread + (brnd() - 0.5) * 32));
      const tipY = 22 + brnd() * 96;
      const ctrlX = bx + spread * 0.42;
      const ctrlY = (ch + tipY) * 0.44;
      const baseHalfW = 2.6 + brnd() * 2.8;
      const g = c.createLinearGradient(bx, ch, tipX, tipY);
      g.addColorStop(0.0, '#12301b');
      g.addColorStop(0.42, bladeCols[1 + (i % 3)]);
      g.addColorStop(1.0, bladeCols[Math.min(4, 2 + (i % 3))]);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(bx - baseHalfW, ch);
      c.quadraticCurveTo(ctrlX - baseHalfW * 0.45, ctrlY, tipX, tipY);
      c.quadraticCurveTo(ctrlX + baseHalfW * 0.45, ctrlY, bx + baseHalfW, ch);
      c.closePath();
      c.fill();
    }
    // 4 支轻盈羽状淡金芦花穗（纤细花茎 + 柔羽丝穗，绝无圆团硬棍）
    for (let p = 0; p < 4; p++) {
      const px = 66 + p * 40 + (brnd() - 0.5) * 10;
      const tx = px + (p - 1.5) * 26;
      const ty = 18 + brnd() * 24;
      const cx = (px + tx) * 0.5;
      const cy = ch * 0.52;
      c.strokeStyle = 'rgba(130, 158, 92, 0.85)';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(px, ch);
      c.quadraticCurveTo(cx, cy, tx, ty + 28);
      c.stroke();

      // 细羽状丝穗
      for (let f = 0; f < 16; f++) {
        const ft = f / 15;
        const fy = ty + 4 + ft * 34;
        const fx = tx + (p - 1.5) * (1 - ft) * 4;
        const plumeLen = Math.sin(ft * Math.PI) * 16 + 4;
        c.strokeStyle = f % 2 === 0 ? 'rgba(238, 224, 182, 0.78)' : 'rgba(206, 184, 134, 0.65)';
        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(fx, fy);
        c.lineTo(fx - plumeLen * 0.7, fy - plumeLen * 0.45);
        c.moveTo(fx, fy);
        c.lineTo(fx + plumeLen * 0.7, fy - plumeLen * 0.45);
        c.stroke();
      }
    }
  });

  // P1-5：曲面 3D 弯曲水草簇 + 球面法线 + injectGrazingFadeFoliageShader + 深埋水下根部（底沿深入 y = -0.87..-1.03m 扎入河床，零悬浮齐边！）
  function makeCrossedBankTuftGeo(width, height) {
    const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
    const baseP = new THREE.PlaneGeometry(width, height, 3, 4);
    const bp = baseP.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const vx = bp.getX(i);
      const vy = bp.getY(i);
      const yFrac = (vy + height * 0.5) / Math.max(0.01, height); // 0(水下根部)..1(草尖)
      const xNorm = vx / Math.max(0.01, width * 0.5);
      // 上部自然外弯弧垂，根部垂直深扎河床
      bp.setZ(i, Math.pow(yFrac, 1.65) * (0.095 - 0.055 * xNorm * xNorm));
    }
    // 局部范围 y ∈ [-0.35, +0.83]（高 1.18m），确保水下根部延伸 35cm+ 深埋河床绝不露底边！
    baseP.translate(0, height * 0.5 - 0.35, 0);
    const sp = baseP.attributes.position.array;
    const su = baseP.attributes.uv.array;
    const si = baseP.index.array;
    const vp = baseP.attributes.position.count;
    const mp = new Float32Array(sp.length * angles.length);
    const mu = new Float32Array(su.length * angles.length);
    const mi = new Uint16Array(si.length * angles.length);
    for (let a = 0; a < angles.length; a++) {
      const ca = Math.cos(angles[a]);
      const sa = Math.sin(angles[a]);
      for (let v = 0; v < vp; v++) {
        const x = sp[v * 3];
        const y = sp[v * 3 + 1];
        const z = sp[v * 3 + 2];
        mp[a * sp.length + v * 3] = x * ca + z * sa;
        mp[a * sp.length + v * 3 + 1] = y;
        mp[a * sp.length + v * 3 + 2] = -x * sa + z * ca;
        mu[a * su.length + v * 2] = su[v * 2];
        mu[a * su.length + v * 2 + 1] = su[v * 2 + 1];
      }
      for (let i = 0; i < si.length; i++) mi[a * si.length + i] = si[i] + a * vp;
    }
    baseP.dispose();
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(mu, 2));
    g.setIndex(new THREE.BufferAttribute(mi, 1));
    g.computeVertexNormals();
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(g, { x: 0, y: 0.10, z: 0 }, { upBias: 0.42, innerAO: 0.78, outerAO: 1.06 });
    }
    return g;
  }

  const reedGroup = new THREE.Group();
  const bankTuftGeo = makeCrossedBankTuftGeo(0.96, 1.18);
  const bankGrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bankGrassTex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.24,
    side: THREE.DoubleSide,
    roughness: 0.84,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(bankGrassMat, {
      grazingFade: true,
      edgeMin: 0.12,
      edgeMax: 0.30,
      doubleSideSphericalNormal: true,
      sssColor: 0xd4f4b4,
      sssStrength: 0.28,
      cacheTag: 'cl_bank_reed',
    });
  }
  const bankFlowerTex = worldTex.wildflowerTuft('#fef08a', '#3b7844');
  const bankFlowerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bankFlowerTex,
    color: 0xf4fce8,
    transparent: true,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.84,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(bankFlowerMat, {
      grazingFade: true,
      edgeMin: 0.12,
      edgeMax: 0.30,
      doubleSideSphericalNormal: true,
      sssColor: 0xf6f8c4,
      sssStrength: 0.30,
      cacheTag: 'cl_bank_flower',
    });
  }

  // 沿南北水际湿石脚自然聚簇分布（北岸东侧草丛外让至 x = 7.25 为东岸 4 号船缆桩 x = 6.58 留足净水！）
  const bankClumpCenters = [
    [-21.2, 3.68], [-17.0, 3.70], [-12.2, 3.68], [-8.6, 3.66], [-6.2, 3.68],
    [7.25, 3.68], [9.6, 3.68], [12.4, 3.70], [16.2, 3.68], [20.6, 3.70],
    [-20.5, 8.96], [-15.4, 8.95], [-9.8, 8.96], [-5.2, 8.95], [4.8, 8.95],
    [8.8, 8.96], [15.4, 8.95], [20.4, 8.96],
  ];
  const bankGrassCount = 108;
  const reedInst = new THREE.InstancedMesh(bankTuftGeo, bankGrassMat, bankGrassCount);
  for (let i = 0; i < bankGrassCount; i++) {
    const cl = bankClumpCenters[i % bankClumpCenters.length];
    let rx = cl[0] + (rnd() - 0.5) * 1.35;
    const isNorth = cl[1] < 6.0;
    if (isNorth && rx > -2.8 && rx < 6.9) rx = rx < 1.2 ? -6.0 - rnd() * 1.2 : 7.1 + rnd() * 1.4;
    const rz = isNorth
      ? Math.max(3.58, cl[1] + (rnd() - 0.5) * 0.18)
      : Math.min(9.05, cl[1] + (rnd() - 0.5) * 0.18);
    // y = -0.62 配合 -0.35 根部延伸 → 实测水草底边深埋 y = -0.87..-1.03m 直插河床(-0.94)，彻底消除悬浮齐边！
    dummy.position.set(rx, -0.62, rz);
    dummy.rotation.set((rnd() - 0.5) * 0.08, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.08);
    const sc = 0.72 + rnd() * 0.44;
    dummy.scale.set(sc, sc * (0.86 + rnd() * 0.24), sc);
    dummy.updateMatrix();
    reedInst.setMatrixAt(i, dummy.matrix);
    tmpCol.setHex(i % 3 === 0 ? 0xe4f7d8 : (i % 2 === 0 ? 0xd2efc8 : 0xf2f7db));
    reedInst.setColorAt(i, tmpCol);
  }
  reedInst.instanceMatrix.needsUpdate = true;
  if (reedInst.instanceColor) reedInst.instanceColor.needsUpdate = true;

  const bankFlowerCount = 30;
  const bankFlowerInst = new THREE.InstancedMesh(bankTuftGeo, bankFlowerMat, bankFlowerCount);
  for (let i = 0; i < bankFlowerCount; i++) {
    const cl = bankClumpCenters[(i * 3) % bankClumpCenters.length];
    let rx = cl[0] + (rnd() - 0.5) * 1.20;
    const isNorth = cl[1] < 6.0;
    if (isNorth && rx > -2.8 && rx < 6.9) rx = 7.2 + rnd() * 1.4;
    const rz = isNorth
      ? Math.max(3.60, cl[1] + (rnd() - 0.5) * 0.16)
      : Math.min(9.04, cl[1] + (rnd() - 0.5) * 0.16);
    dummy.position.set(rx, -0.58, rz);
    dummy.rotation.set(0, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.06);
    const sc = 0.68 + rnd() * 0.30;
    dummy.scale.set(sc, sc * 0.88, sc);
    dummy.updateMatrix();
    bankFlowerInst.setMatrixAt(i, dummy.matrix);
  }
  bankFlowerInst.instanceMatrix.needsUpdate = true;
  reedGroup.add(reedInst, bankFlowerInst);
  root.add(reedGroup);

  // 2.3 野花与青草甸（严密排除全部建筑、肉饼摊、茶点摊、老井、古樟花台与主街河槽，杜绝野草长穿烤炉和案台！）
  const meadow = H.createWildflowerMeadow(tracker, {
    minX: -24,
    maxX: 24,
    minZ: -8.5,
    maxZ: 12.2,
    count: 420,
    grassColor: 0x457d40,
    flowerColors: [0xfef08a, 0xbae6fd, 0xfbcfe8, 0xa7f3d0, 0xffffff],
    excludePath: (x, z) =>
      (z > -3.45 && z < 9.85) ||
      (Math.abs(x + 17.0) < 3.3 && z < -4.6) ||
      (Math.abs(x + 10.8) < 3.8 && z < -2.8) ||
      (Math.hypot(x + 5.85, z + 2.55) < 2.25) ||
      (Math.abs(x + 2.6) < 5.0 && z < -2.8) ||
      (Math.abs(x - 4.2) < 2.95 && z > -6.3 && z < -2.6) ||
      (Math.abs(x - 4.5) < 3.4 && z < -6.4) ||
      (Math.hypot(x - 9.8, z + 5.15) < 2.15) ||
      (Math.hypot(x - 10.15, z + 10.05) < 1.05) ||
      (Math.hypot(x + 7.20, z - 10.65) < 1.05) ||
      (Math.hypot(x - 7.35, z - 10.65) < 1.05) ||
      (Math.abs(x - 14.8) < 4.4 && z < -3.8),
  });
  root.add(meadow.group);

  // 2.4 溪畔木桥四角 4 盏传统木构暖琥珀和纸灯笼柱（P0-2：深琥珀蜜橘宣纸 + 独立遮黑竹骨发光贴图 + 真实 3D 不发光深棕竹骨竖筋与箍环 + 压低光晕 <= 0.15，2× 放大清晰保留竹骨纸纹！）
  const paperLanternTex = makeCanvasTex(256, 256, (c, cw, ch) => {
    // 深暖琥珀蜜橘手揉宣纸底色渐变（绝不冲白，上下深琥珀收边）
    const g = c.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0.0, '#7c3610');
    g.addColorStop(0.22, '#bc651d');
    g.addColorStop(0.50, '#df9436');
    g.addColorStop(0.78, '#b8601a');
    g.addColorStop(1.0, '#75310e');
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);

    // 柔和宣纸植物纤维微纹
    let ps = 55123;
    const pr = () => { ps = (ps * 16807) % 2147483647; return (ps - 1) / 2147483646; };
    for (let i = 0; i < 160; i++) {
      const fx = pr() * cw;
      const fy = 18 + pr() * (ch - 36);
      c.strokeStyle = i % 2 === 0 ? 'rgba(92, 42, 12, 0.16)' : 'rgba(248, 206, 134, 0.12)';
      c.lineWidth = 1.0 + pr() * 0.8;
      c.beginPath();
      c.moveTo(fx, fy);
      c.lineTo(fx + (pr() - 0.5) * 18, fy + (pr() - 0.5) * 8);
      c.stroke();
    }

    // 清晰深棕竹骨横肋与 8 根竖筋格纹
    c.strokeStyle = '#2d1508';
    c.lineWidth = 4.2;
    for (let y = 32; y < ch - 20; y += 32) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(cw, y);
      c.stroke();
    }
    c.lineWidth = 6.5;
    for (let x = 0; x <= cw; x += 32) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, ch);
      c.stroke();
    }
    // 上下深棕木箍收口
    c.fillStyle = '#2a1308';
    c.fillRect(0, 0, cw, 18);
    c.fillRect(0, ch - 18, cw, 18);
  });

  // 桥头灯笼专属自发光掩膜贴图（竹骨竖筋、横肋与上下木箍纯黑 #000000 绝不发光，保留立体清晰竹骨轮廓！）
  const paperLanternEmissiveTex = makeCanvasTex(256, 256, (c, cw, ch) => {
    const g = c.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0.0, '#5a2206');
    g.addColorStop(0.24, '#b85c14');
    g.addColorStop(0.50, '#df8c2c');
    g.addColorStop(0.76, '#b05612');
    g.addColorStop(1.0, '#521e05');
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#000000';
    c.lineWidth = 5.0;
    for (let y = 32; y < ch - 20; y += 32) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(cw, y);
      c.stroke();
    }
    c.lineWidth = 7.5;
    for (let x = 0; x <= cw; x += 32) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, ch);
      c.stroke();
    }
    c.fillStyle = '#000000';
    c.fillRect(0, 0, cw, 20);
    c.fillRect(0, ch - 20, cw, 20);
  });

  // 桥头主灯笼真实 3D 深棕不发光竹骨材质与 8 根贴合纺锤曲面的立体竖筋 + 3 道横箍环
  const darkBambooRibMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2c160a,
    roughness: 0.84,
    metalness: 0.04,
  }));
  const blRibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.090, 0.015, 0),
    new THREE.Vector3(0.142, 0.095, 0),
    new THREE.Vector3(0.162, 0.210, 0),
    new THREE.Vector3(0.146, 0.325, 0),
    new THREE.Vector3(0.094, 0.395, 0),
  ]);
  const blVertRibGeo = tracker.geo(new THREE.TubeGeometry(blRibCurve, 12, 0.0068, 5, false));
  const blMidHoopGeo = tracker.geo(new THREE.TorusGeometry(0.161, 0.0055, 5, 20));
  blMidHoopGeo.rotateX(Math.PI * 0.5);
  const blSubHoopGeo = tracker.geo(new THREE.TorusGeometry(0.144, 0.0050, 5, 20));
  blSubHoopGeo.rotateX(Math.PI * 0.5);

  // 桥头 4 盏低矮铁艺纺锤纸灯笼柱（外移柱心至 ±2.15 且收短挑臂至 0.28m 防流苏穿桥栏；右上灯下补落地青石方墩台顶面严齐 y = +0.19！）
  const bridgeLanternCoords = [
    { x: -2.15, z: 3.05, withLight: true,  needPier: false },
    { x:  2.15, z: 3.05, withLight: true,  needPier: true },
    { x: -2.15, z: 9.35, withLight: false, needPier: false },
    { x:  2.15, z: 9.35, withLight: false, needPier: false },
  ];
  const bridgeLanternState = {
    enhanced: false,
    waveStart: -10,
    globalBoost: 0,
  };
  const bridgeLanternList = [];

  // 共享精细雕琢几何体（零 4 边锥与光方棍！）
  const blPlinthGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.19, 0.22),
    new THREE.Vector2(0.15, 0.34),
    new THREE.Vector2(0.002, 0.36),
  ], 8));
  const blPostGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.072, 0.34),
    new THREE.Vector2(0.062, 1.08),
    new THREE.Vector2(0.076, 1.14),
    new THREE.Vector2(0.056, 1.20),
    new THREE.Vector2(0.048, 1.92),
    new THREE.Vector2(0.068, 1.98),
    new THREE.Vector2(0.042, 2.08),
    new THREE.Vector2(0.002, 2.14),
  ], 12));
  const blSpindleGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.015),
    new THREE.Vector2(0.138, 0.095),
    new THREE.Vector2(0.158, 0.21),
    new THREE.Vector2(0.142, 0.325),
    new THREE.Vector2(0.092, 0.395),
    new THREE.Vector2(0.002, 0.41),
  ], 16));
  const blPagodaCapGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.235, 0.015), // 翘檐铜边
    new THREE.Vector2(0.210, 0.000),
    new THREE.Vector2(0.165, 0.042),
    new THREE.Vector2(0.105, 0.098),
    new THREE.Vector2(0.048, 0.150),
    new THREE.Vector2(0.022, 0.195),
    new THREE.Vector2(0.002, 0.235),
  ], 6));
  const blCollarGeo = tracker.geo(new THREE.TorusGeometry(0.088, 0.014, 6, 16));
  blCollarGeo.rotateX(Math.PI * 0.5);

  bridgeLanternCoords.forEach((lc, idx) => {
    // 右上桥灯下补建落地灰岩方墩台 + 倒角石压顶（顶面严齐 y = +0.19，与左灯压顶 100% 对称！）
    if (lc.needPier) {
      const pierBodyGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(0.66, 0.84, 0.72)), 0.66, 0.84, 0.72, 1.2, 1.0);
      const pierBody = new THREE.Mesh(pierBodyGeo, stoneBankMat);
      pierBody.position.set(lc.x, -0.40, 3.14);
      pierBody.castShadow = true;
      pierBody.receiveShadow = true;
      const pierCap = buildBeveledCoping(0.74, 0.76, 0.17);
      pierCap.position.set(lc.x, 0.02, 3.14); // 0.02 + 0.17 = +0.19 严齐 capL 顶面
      root.add(pierBody, pierCap);
    }

    const lg = new THREE.Group();
    lg.position.set(lc.x, 0.19, lc.z); // Ultra-3A：严密落座于 y = +0.19 灰岩压顶石面（零下沉穿模，与 near.js 阴影 100% 对齐！）

    const plinth = new THREE.Mesh(blPlinthGeo, copingGraniteMat);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const post = new THREE.Mesh(blPostGeo, quayIronMat);
    post.castShadow = true;
    const collarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.012, 6, 14)), brassFittingsMat);
    collarRing.rotation.x = Math.PI * 0.5;
    collarRing.position.y = 1.14;
    const finialBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 10, 8)), brassFittingsMat);
    finialBall.position.y = 2.14;

    // P0-3 + Ultra-3A：悬臂随柱身抬升 +0.26m，灯笼中心落于 y ≈ 1.75m 优雅高于 1.65m 角色，且卷草铁臂彻底脱离宝塔帽！
    const armDir = lc.x < 0 ? 1 : -1;
    const armReach = 0.35;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.98, 0),
      new THREE.Vector3(armDir * 0.11, 2.13, 0),
      new THREE.Vector3(armDir * 0.26, 2.15, 0),
      new THREE.Vector3(armDir * armReach, 2.05, 0),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.018, 7, false)), quayIronMat);
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.74, 0),
      new THREE.Vector3(armDir * 0.042, 1.82, 0),
      new THREE.Vector3(armDir * 0.078, 1.95, 0),
      new THREE.Vector3(armDir * 0.082, 2.05, 0),
      new THREE.Vector3(armDir * 0.048, 2.01, 0),
    ]);
    const scrollMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.011, 6, false)), quayIronMat);
    const hookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.008, 5, 10)), brassFittingsMat);
    hookRing.position.set(armDir * armReach, 2.03, 0);

    const paperMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: paperLanternTex,
      emissiveMap: paperLanternEmissiveTex,
      color: 0xe6b472,
      emissive: new THREE.Color(0xd9761c),
      emissiveIntensity: 0.64,
      roughness: 0.64,
    }));
    const swayPivot = new THREE.Group();
    swayPivot.position.set(armDir * armReach, 2.01, 0);

    const copperCap = new THREE.Mesh(blPagodaCapGeo, copperRingMat);
    copperCap.position.y = -0.20;
    const topCollar = new THREE.Mesh(blCollarGeo, brassFittingsMat);
    topCollar.position.y = -0.21;
    const lanternBody = new THREE.Mesh(blSpindleGeo, paperMat);
    lanternBody.name = 'bridge_main_lantern_paper';
    lanternBody.position.y = -0.61;
    // 8 根真实 3D 不发光深棕竹骨竖筋 + 3 道竹骨横箍环，2× 放大下竹骨与宣纸纹理分毫毕现！
    const bambooCage = new THREE.Group();
    bambooCage.position.y = -0.61;
    for (let rk = 0; rk < 8; rk++) {
      const rib = new THREE.Mesh(blVertRibGeo, darkBambooRibMat);
      rib.rotation.y = (rk / 8) * Math.PI * 2;
      bambooCage.add(rib);
    }
    const midHoop = new THREE.Mesh(blMidHoopGeo, darkBambooRibMat);
    midHoop.position.y = 0.21;
    const lowHoop = new THREE.Mesh(blSubHoopGeo, darkBambooRibMat);
    lowHoop.position.y = 0.105;
    const highHoop = new THREE.Mesh(blSubHoopGeo, darkBambooRibMat);
    highHoop.position.y = 0.315;
    bambooCage.add(midHoop, lowHoop, highHoop);

    const botCollar = new THREE.Mesh(blCollarGeo, brassFittingsMat);
    botCollar.position.y = -0.61;
    // 精致细雅暗酒红丝穗 + 黄铜小珠（告别宽大鲜红圆锥！）
    const tasselBead = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.018, 8, 6)), brassFittingsMat);
    tasselBead.position.y = -0.64;
    const tasselMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6e2420, roughness: 0.86 }));
    const tassel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.017, 0.16, 8)), tasselMat);
    tassel.position.y = -0.73;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xf4a242,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.39;
    halo.scale.set(0.84, 0.84, 1);

    // 外层宽幅暖金体积大气散射晕（保持内部竹骨宣纸清透绝不冲白，烘托海港黄昏/清晨立体光感）
    const outerHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffb858,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const outerHalo = new THREE.Sprite(outerHaloMat);
    outerHalo.position.y = -0.39;
    outerHalo.scale.set(1.78, 1.78, 1);

    swayPivot.add(copperCap, topCollar, lanternBody, bambooCage, botCollar, tasselBead, tassel, halo, outerHalo);

    let ptLight = null;
    if (lc.withLight) {
      ptLight = new THREE.PointLight(0xffa448, 1.15, 11.0, 1.8);
      ptLight.position.set(armDir * armReach, 1.64, 0.28);
      lg.add(ptLight);
    }

    lg.add(plinth, post, collarRing, finialBall, armMesh, scrollMesh, hookRing, swayPivot);
    root.add(lg);
    bridgeLanternList.push({
      idx,
      x: lc.x,
      z: lc.z,
      armX: lc.x + armDir * armReach,
      paperMat,
      haloMat,
      halo,
      outerHaloMat,
      outerHalo,
      ptLight,
      swayPivot,
      boost: 0,
      poolMat: null,
      coneMat: null,
    });
  });

  // 2.4b 码头路灯与桥头灯暖金体积光锥 + 石板地面暖光池共享贴图（零新增 PointLight，拉升黄昏/清晨立体明暗对比！）
  const lampBeamConeTex = makeCanvasTex(128, 256, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    const vg = c.createLinearGradient(0, 0, 0, ch);
    vg.addColorStop(0.0, 'rgba(255, 224, 154, 0.0)');
    vg.addColorStop(0.14, 'rgba(255, 210, 126, 0.42)');
    vg.addColorStop(0.45, 'rgba(248, 174, 78, 0.20)');
    vg.addColorStop(0.80, 'rgba(232, 134, 42, 0.06)');
    vg.addColorStop(1.0, 'rgba(232, 134, 42, 0.0)');
    c.fillStyle = vg;
    c.fillRect(0, 0, cw, ch);
  });
  const lampGroundPoolTex = makeCanvasTex(256, 256, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    const rg = c.createRadialGradient(cw * 0.5, ch * 0.5, 4, cw * 0.5, ch * 0.5, cw * 0.49);
    rg.addColorStop(0.0, 'rgba(255, 232, 172, 0.82)');
    rg.addColorStop(0.28, 'rgba(255, 198, 108, 0.48)');
    rg.addColorStop(0.62, 'rgba(242, 150, 58, 0.18)');
    rg.addColorStop(0.86, 'rgba(220, 114, 34, 0.05)');
    rg.addColorStop(1.0, 'rgba(220, 114, 34, 0.0)');
    c.fillStyle = rg;
    c.fillRect(0, 0, cw, ch);
  });

  // 为北桥头两盏主码头灯补建柔和下垂暖金体积光锥 + 投向码头广场石板的地面暖光池（y = 0.022 严避 Z-fighting）
  const bridgeConeGeo = tracker.geo(new THREE.CylinderGeometry(0.18, 0.92, 1.62, 16, 1, true));
  const bridgePoolGeo = tracker.geo(new THREE.PlaneGeometry(3.45, 3.10));
  bridgePoolGeo.rotateX(-Math.PI * 0.5);
  for (let i = 0; i < 2; i++) {
    const bl = bridgeLanternList[i];
    if (!bl) continue;
    const coneMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: lampBeamConeTex,
      color: 0xffc268,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const coneMesh = new THREE.Mesh(bridgeConeGeo, coneMat);
    coneMesh.position.set(bl.armX, 0.98, bl.z);
    coneMesh.renderOrder = 4;
    root.add(coneMesh);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: lampGroundPoolTex,
      color: 0xffc062,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const poolMesh = new THREE.Mesh(bridgePoolGeo, poolMat);
    poolMesh.position.set(bl.x < 0 ? -1.68 : 1.68, 0.022, 2.38);
    poolMesh.renderOrder = 4;
    root.add(poolMesh);

    bl.coneMat = coneMat;
    bl.poolMat = poolMat;
  }

  // 公会正门双壁灯迎宾暖金石板光池（烘托中景公会主门廊层次感，随壁灯同步呼吸）
  const guildPorchPoolGeo = tracker.geo(new THREE.PlaneGeometry(4.4, 2.35));
  guildPorchPoolGeo.rotateX(-Math.PI * 0.5);
  const guildPorchPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: lampGroundPoolTex,
    color: 0xffbd64,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const guildPorchPool = new THREE.Mesh(guildPorchPoolGeo, guildPorchPoolMat);
  guildPorchPool.position.set(-2.6, 0.022, -2.52);
  guildPorchPool.renderOrder = 4;
  root.add(guildPorchPool);

  // 2.5 沿街 3 盏铁艺暖灯（P0-2：修复双头路灯共享玻璃材质被二次衰减变暗的 Bug + 增强暖金体积光晕/光锥 + 石板地面暖光池，并微调两翼南移至 z = -2.72 彻底脱离北路缘石！）
  const lampApricotGlassTex = makeCanvasTex(128, 128, (c, cw, ch) => {
    const g = c.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0.0, '#cf7d2c');
    g.addColorStop(0.24, '#eeaa4c');
    g.addColorStop(0.50, '#ffd47e');
    g.addColorStop(0.76, '#ea9e44');
    g.addColorStop(1.0, '#c27124');
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
    const rg = c.createRadialGradient(cw * 0.5, ch * 0.5, 4, cw * 0.5, ch * 0.5, cw * 0.46);
    rg.addColorStop(0, 'rgba(255, 224, 152, 0.52)');
    rg.addColorStop(0.65, 'rgba(242, 168, 72, 0.18)');
    rg.addColorStop(1, 'rgba(180, 96, 26, 0)');
    c.fillStyle = rg;
    c.fillRect(0, 0, cw, ch);
  });

  const streetLampConeGeo = tracker.geo(new THREE.CylinderGeometry(0.22, 1.48, 3.35, 16, 1, true));
  const streetLampPoolGeo = tracker.geo(new THREE.PlaneGeometry(4.8, 3.9));
  streetLampPoolGeo.rotateX(-Math.PI * 0.5);

  // Ultra-3A 精修：右双头高路灯 [-3.95, -2.05] 与两翼路灯 [-14.6, -2.72] / [12.6, -2.72] 均配双层暖金体积光晕 + 下射柔光锥 + 石板暖金光池！
  [[-14.6, -2.72], [-3.95, -2.05], [12.6, -2.72]].forEach(([lx, lz], i) => {
    const isDouble = i === 1;
    const lamp = H.createWroughtIronLamp(tracker, {
      height: 3.55,
      doubleHead: isDouble,
      color: 0xf4a448,
      withLight: true,
    });
    lamp.group.name = isDouble ? 'guild_left_double_head_streetlamp' : `chenglan_streetlamp_${i}`;
    lamp.group.position.set(lx, 0, lz);
    const lampGlassMats = new Set();
    const lampHaloMats = new Set();
    const lampOuterHaloMats = [];
    lamp.group.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        if (obj.material.transparent && obj.material.emissive) {
          obj.material.map = lampApricotGlassTex;
          obj.material.emissiveMap = lampApricotGlassTex;
          obj.material.color.setHex(0xf6c986);
          obj.material.emissive.setHex(0xf29a38);
          obj.material.emissiveIntensity = 0.78;
          obj.material.opacity = 0.88;
          obj.material.needsUpdate = true;
          lampGlassMats.add(obj.material);
        } else if (obj.material.type === 'MeshBasicMaterial') {
          obj.material.color.setHex(0xffd272);
          obj.material.toneMapped = true;
        } else if (
          obj.material.type === 'MeshStandardMaterial' &&
          !obj.material.transparent &&
          obj.material.metalness >= 0.85 &&
          obj.material.roughness < 0.35
        ) {
          obj.material.color.setHex(0x9a7d46);
          obj.material.roughness = 0.56;
          obj.material.metalness = 0.58;
          if (typeof obj.material.envMapIntensity === 'number') obj.material.envMapIntensity = 0.52;
          obj.material.needsUpdate = true;
        }
      } else if (obj.isSprite && obj.material) {
        obj.material.color.setHex(0xf8b654);
        obj.material.opacity = isDouble ? 0.24 : 0.18;
        const innerScale = isDouble ? 1.38 : 1.16;
        obj.scale.set(innerScale, innerScale, 1);
        lampHaloMats.add(obj.material);
      }
    });

    // 为灯头增配宽幅柔润外层暖金体积光晕（双头路灯玻璃罩外圈补建柔和暖金空气光晕）+ 下射暖金体积光锥 + 石板地面暖光池
    const lampAirAuraMats = [];
    const headXs = isDouble ? [-0.52, 0.52] : [0];
    headXs.forEach((hx) => {
      const oMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: isDouble ? 0xffc468 : 0xffba5c,
        transparent: true,
        opacity: isDouble ? 0.22 : 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const oSp = new THREE.Sprite(oMat);
      oSp.position.set(hx, 3.68, 0);
      const outerScale = isDouble ? 3.10 : 2.45;
      oSp.scale.set(outerScale, outerScale, 1);
      lamp.group.add(oSp);
      lampOuterHaloMats.push(oMat);

      if (isDouble) {
        const airMat = tracker.mat(new THREE.SpriteMaterial({
          map: worldTex.glowDisc(),
          color: 0xffba5c,
          transparent: true,
          opacity: 0.10,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const airSp = new THREE.Sprite(airMat);
        airSp.position.set(hx, 3.66, 0.04);
        airSp.scale.set(4.35, 4.35, 1);
        lamp.group.add(airSp);
        lampAirAuraMats.push(airMat);
      }
    });

    const sConeMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: lampBeamConeTex,
      color: 0xffbe64,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const sCone = new THREE.Mesh(streetLampConeGeo, sConeMat);
    sCone.position.set(0, 1.82, 0);
    sCone.scale.set(isDouble ? 1.24 : 0.96, 1.0, isDouble ? 1.06 : 0.96);
    sCone.renderOrder = 4;
    lamp.group.add(sCone);

    const sPoolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: lampGroundPoolTex,
      color: 0xffbc5e,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const sPool = new THREE.Mesh(streetLampPoolGeo, sPoolMat);
    sPool.position.set(0, 0.022, 0.35);
    sPool.scale.set(isDouble ? 1.28 : 0.96, 1.0, isDouble ? 1.08 : 0.92);
    sPool.renderOrder = 4;
    lamp.group.add(sPool);

    const origUpdate = lamp.update;
    lamp.update = (elapsed, env) => {
      origUpdate(elapsed, env);
      const e = env || {};
      const fl = 0.95 + 0.05 * Math.sin(elapsed * 6.8 + lx * 1.3);
      const duskF = e.duskFactor || 0;
      const nightF = e.nightFactor || 0;
      const fogF = e.fogDensity || 0;
      const rainF = e.rainIntensity || 0;
      const warmDrive = THREE.MathUtils.clamp(0.18 + duskF * 0.72 + nightF * 0.96 + fogF * 0.24, 0.16, 1.24);
      const targetEm = THREE.MathUtils.clamp((0.40 + duskF * 0.40 + nightF * 0.44) * fl, 0.36, 0.84);
      const targetHalo = isDouble
        ? THREE.MathUtils.clamp((0.11 + warmDrive * 0.18) * fl, 0.09, 0.31)
        : THREE.MathUtils.clamp((0.08 + warmDrive * 0.14) * fl, 0.06, 0.24);
      const targetOuter = isDouble
        ? THREE.MathUtils.clamp((0.08 + warmDrive * 0.16 + fogF * 0.06) * fl, 0.07, 0.27)
        : THREE.MathUtils.clamp((0.05 + warmDrive * 0.11 + fogF * 0.05) * fl, 0.04, 0.20);
      const targetAir = THREE.MathUtils.clamp((0.04 + warmDrive * 0.075 + fogF * 0.04) * fl, 0.035, 0.13);
      const targetCone = THREE.MathUtils.clamp((0.025 + warmDrive * 0.075 + fogF * 0.045) * fl, 0.02, 0.13);
      const targetPool = THREE.MathUtils.clamp((0.06 + warmDrive * 0.24) * (1.0 + rainF * 0.28) * fl, 0.05, 0.44);
      for (const gm of lampGlassMats) {
        gm.emissiveIntensity = targetEm;
      }
      for (const hm of lampHaloMats) {
        hm.opacity = targetHalo;
      }
      for (let oi = 0; oi < lampOuterHaloMats.length; oi++) {
        lampOuterHaloMats[oi].opacity = targetOuter;
      }
      for (let ai = 0; ai < lampAirAuraMats.length; ai++) {
        lampAirAuraMats[ai].opacity = targetAir;
      }
      sConeMat.opacity = targetCone;
      sPoolMat.opacity = targetPool;
    };
    root.add(lamp.group);
    animLamps.push(lamp);
  });
  [[17.35, 2.18], [18.65, 0.95]].forEach(([lx, lz]) => {
    const sl = H.createStoneLantern(tracker, { height: 1.5, color: 0xa7f3d0, withLight: true });
    sl.group.position.set(lx, 0.01, lz);
    const slEmMats = new Set();
    const slHaloMats = new Set();
    sl.group.traverse((obj) => {
      if (obj.isMesh && obj.material && obj.material.emissive && (obj.material.emissive.r + obj.material.emissive.g + obj.material.emissive.b) > 0.01) {
        slEmMats.add(obj.material);
      } else if (obj.isSprite && obj.material) {
        slHaloMats.add(obj.material);
      }
    });
    const origSlUp = sl.update;
    sl.update = (elapsed, env) => {
      origSlUp(elapsed, env);
      for (const em of slEmMats) em.emissiveIntensity = Math.min(0.84, em.emissiveIntensity * 0.56);
      for (const hm of slHaloMats) hm.opacity = Math.min(0.16, hm.opacity * 0.32);
    };
    root.add(sl.group);
    animLanterns.push(sl);
  });

  // 2.6 长木凳（外科精修：bench1 西移并北收至 4.75, 1.52 彻底移出右垂柳 9.45, 2.34 树池与树冠投影区，bench2 位于 -16.1, 2.12，与 near.js 阴影 100% 同步）
  const applyHoneyOakBench = (bGrp) => {
    bGrp.traverse((obj) => {
      if (obj.isMesh && obj.material && typeof obj.material.metalness === 'number' && obj.material.metalness < 0.2) {
        obj.material.color.setHex(0xc88d4e);
        obj.material.roughness = 0.62;
        obj.material.needsUpdate = true;
      }
    });
  };
  const bench1 = H.createWoodenBench(tracker, { scale: 1.0 });
  bench1.name = 'chenglan_east_bench';
  bench1.position.set(4.75, 0, 1.52);
  bench1.rotation.y = Math.PI;
  applyHoneyOakBench(bench1);
  const bench2 = H.createWoodenBench(tracker, { scale: 0.95 });
  bench2.name = 'chenglan_west_bench';
  bench2.position.set(-16.1, 0, 2.12);
  bench2.rotation.y = Math.PI;
  applyHoneyOakBench(bench2);
  root.add(bench1, bench2);

  // 2.7 （P2-2：已彻底清理桥栏两侧栏杆缝隙脚底透出的 8 枚不明鲜红/青绿六棱锥体 bridgeTassels，还木拱桥纯粹优雅的雕木剪影！）+ 溪岸与井台青苔石贴片（InstancedMesh）

  const mossGeo = tracker.geo(new THREE.DodecahedronGeometry(0.28, 0));
  const mossMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }));
  const mossInst = new THREE.InstancedMesh(mossGeo, mossMat, 28);
  for (let i = 0; i < 28; i++) {
    if (i < 20) {
      let mx = -22 + rnd() * 44;
      if (mx > -1.8 && mx < 3.6) mx += 5.5;
      dummy.position.set(mx, -0.08 + rnd() * 0.22, 3.05 + (rnd() - 0.5) * 0.35);
    } else {
      const a = ((i - 20) / 8) * Math.PI * 2;
      dummy.position.set(-5.85 + Math.cos(a) * 1.28, 0.14, -2.55 + Math.sin(a) * 1.28);
    }
    dummy.rotation.set(rnd(), rnd() * 3, rnd());
    dummy.scale.set(0.9 + rnd() * 0.9, 0.22 + rnd() * 0.18, 0.7 + rnd() * 0.7);
    dummy.updateMatrix();
    mossInst.setMatrixAt(i, dummy.matrix);
    tmpCol.setHex(i % 2 === 0 ? 0x2f5e35 : 0x427a3e);
    mossInst.setColorAt(i, tmpCol);
  }
  mossInst.instanceMatrix.needsUpdate = true;
  if (mossInst.instanceColor) mossInst.instanceColor.needsUpdate = true;
  root.add(mossInst);

  // 2.8 镇口牌坊与公会门廊精工锻铁壁灯（补锻铁墙挂支架、铜顶帽、6 根铁笼肋，压低自发光 <= 0.72 彻底告别过曝白柱！）
  const wallSconceMats = [];
  const scBackplateGeo = tracker.geo(new THREE.BoxGeometry(0.11, 0.36, 0.036));
  const scArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.18, -0.22),
    new THREE.Vector3(0, 0.28, -0.09),
    new THREE.Vector3(0, 0.25, 0.0),
    new THREE.Vector3(0, 0.20, 0.0),
  ]);
  const scArmGeo = tracker.geo(new THREE.TubeGeometry(scArmCurve, 12, 0.015, 6, false));
  const scScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.08, -0.21),
    new THREE.Vector3(0, 0.06, -0.14),
    new THREE.Vector3(0, 0.19, -0.06),
  ]);
  const scScrollGeo = tracker.geo(new THREE.TubeGeometry(scScrollCurve, 10, 0.011, 5, false));
  const scCapGeo = tracker.geo(new THREE.ConeGeometry(0.18, 0.12, 6));
  const scLoopGeo = tracker.geo(new THREE.TorusGeometry(0.026, 0.007, 5, 10));
  const scTopRingGeo = tracker.geo(new THREE.TorusGeometry(0.128, 0.011, 5, 6));
  scTopRingGeo.rotateX(Math.PI * 0.5);
  const scBotRingGeo = tracker.geo(new THREE.TorusGeometry(0.098, 0.011, 5, 6));
  scBotRingGeo.rotateX(Math.PI * 0.5);
  const scRibGeo = tracker.geo(new THREE.CylinderGeometry(0.0085, 0.0085, 0.31, 4));
  const scBotCapGeo = tracker.geo(new THREE.ConeGeometry(0.102, 0.085, 6));
  scBotCapGeo.rotateX(Math.PI);
  const scGlassGeo = tracker.geo(new THREE.CylinderGeometry(0.12, 0.092, 0.30, 6));
  const scWickGeo = tracker.geo(new THREE.SphereGeometry(0.030, 8, 6));
  const scWickMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf0a038 }));

  [
    // 镇口牌坊双柱东面（柱心 x=-19.4, z=-1.85 / +2.35，东表面 x=-19.185，背板位于 local z=-0.22 -> sx=-18.98 贴实柱面）
    { x: -18.98, y: 3.6,  z: -1.85, ry: Math.PI * 0.5 },
    { x: -18.98, y: 3.6,  z:  2.35, ry: Math.PI * 0.5 },
    // 公会一楼正立面（墙面 z=-3.90，背板 z=-3.69-0.22=-3.91 贴实石墙）
    { x: -4.10,  y: 2.55, z: -3.69, ry: 0 },
    { x: -1.10,  y: 2.55, z: -3.69, ry: 0 },
    // 霁馆门楼左立柱正面（柱心 x=13.45, z=-4.60，前面 z=-4.48，背板 z=-4.26-0.22=-4.48 贴实木柱）
    { x: 13.45,  y: 2.85, z: -4.26, ry: 0 },
  ].forEach(({ x: sx, y: sy, z: sz, ry }) => {
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = ry;

    const backplate = new THREE.Mesh(scBackplateGeo, quayIronMat);
    backplate.position.set(0, 0.04, -0.22);
    const arm = new THREE.Mesh(scArmGeo, quayIronMat);
    const scroll = new THREE.Mesh(scScrollGeo, quayIronMat);
    const loop = new THREE.Mesh(scLoopGeo, brassFittingsMat);
    loop.position.set(0, 0.22, 0);
    const cap = new THREE.Mesh(scCapGeo, copperRingMat);
    cap.position.set(0, 0.19, 0);
    const topRing = new THREE.Mesh(scTopRingGeo, quayIronMat);
    topRing.position.set(0, 0.135, 0);
    const botRing = new THREE.Mesh(scBotRingGeo, quayIronMat);
    botRing.position.set(0, -0.155, 0);
    const botCap = new THREE.Mesh(scBotCapGeo, quayIronMat);
    botCap.position.set(0, -0.20, 0);

    const sm = tracker.mat(new THREE.MeshStandardMaterial({
      map: lampApricotGlassTex,
      emissiveMap: lampApricotGlassTex,
      color: 0xe6b474,
      emissive: new THREE.Color(0xdc7e22),
      emissiveIntensity: 0.58,
      transparent: true,
      opacity: 0.90,
      roughness: 0.42,
    }));
    const lampGlass = new THREE.Mesh(scGlassGeo, sm);
    lampGlass.position.set(0, -0.01, 0);
    const wick = new THREE.Mesh(scWickGeo, scWickMat);
    wick.position.set(0, -0.02, 0);

    // 6 根锻铁护灯笼肋
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(scRibGeo, quayIronMat);
      rib.position.set(Math.sin(a) * 0.112, -0.01, Math.cos(a) * 0.112);
      rib.rotation.z = Math.sin(a) * -0.09;
      rib.rotation.x = Math.cos(a) * 0.09;
      sg.add(rib);
    }

    const halo = new THREE.Sprite(tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xe89034,
      transparent: true,
      opacity: 0.13,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    halo.position.set(0, -0.01, 0);
    halo.scale.set(0.58, 0.58, 1);

    sg.add(backplate, arm, scroll, loop, cap, topRing, botRing, botCap, lampGlass, wick, halo);
    root.add(sg);
    wallSconceMats.push({ mat: sm, haloMat: halo.material });
  });

  // Ultra-3A 精雕鼓腹橡木酒桶（LatheGeometry 18 段鼓腹轮廓 + 木板缝纹理与法线 + 3 道暗锻铁箍 + 上下凹陷桶盖 + 黄铜塞，迁至室外 100% 净空位且零上下桶互穿！）
  const barrelStaveMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: staveTex,
    ...(staveNorm ? { normalMap: staveNorm, normalScale: new THREE.Vector2(0.82, 0.82) } : {}),
    color: 0xa47449,
    roughness: 0.72,
    metalness: 0.04,
  }));
  const barrelLidMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: staveTex,
    ...(staveNorm ? { normalMap: staveNorm, normalScale: new THREE.Vector2(0.65, 0.65) } : {}),
    color: 0x7d5330,
    roughness: 0.78,
    metalness: 0.03,
  }));
  const barrelHoopMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x262a32,
    roughness: 0.44,
    metalness: 0.82,
  }));
  // 原点在桶底 y = 0，总高 h = 0.84m，上下桶盖真实凹陷 3.5cm，彻底告别无贴图 12 棱裸圆柱！
  const oakBarrelBodyGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.028),
    new THREE.Vector2(0.265, 0.028),
    new THREE.Vector2(0.275, 0.000),
    new THREE.Vector2(0.300, 0.000),
    new THREE.Vector2(0.332, 0.16),
    new THREE.Vector2(0.354, 0.34),
    new THREE.Vector2(0.356, 0.42),
    new THREE.Vector2(0.354, 0.50),
    new THREE.Vector2(0.332, 0.68),
    new THREE.Vector2(0.300, 0.840),
    new THREE.Vector2(0.275, 0.840),
    new THREE.Vector2(0.265, 0.805),
    new THREE.Vector2(0.002, 0.805),
  ], 18));
  const oakBarrelLidGeo = tracker.geo(new THREE.CircleGeometry(0.268, 18));
  oakBarrelLidGeo.rotateX(-Math.PI * 0.5);
  const barrelHoopSpecs = [
    { y: 0.11, r: 0.324, h: 0.036 },
    { y: 0.42, r: 0.359, h: 0.042 },
    { y: 0.73, r: 0.324, h: 0.036 },
  ];
  const barrelHoopGeos = barrelHoopSpecs.map((hs) => tracker.geo(new THREE.CylinderGeometry(hs.r, hs.r, hs.h, 18, 1, true)));
  const barrelBungGeo = tracker.geo(new THREE.CylinderGeometry(0.026, 0.022, 0.032, 10));

  function buildSculptedOakBarrel(yaw = 0) {
    const bg = new THREE.Group();
    bg.name = 'chenglan_sculpted_oak_barrel';
    bg.rotation.y = yaw;
    const body = new THREE.Mesh(oakBarrelBodyGeo, barrelStaveMat);
    body.castShadow = true;
    body.receiveShadow = true;
    const topLid = new THREE.Mesh(oakBarrelLidGeo, barrelLidMat);
    topLid.position.y = 0.807;
    const bung = new THREE.Mesh(barrelBungGeo, brassFittingsMat);
    bung.position.set(0.11, 0.818, 0.06);
    bg.add(body, topLid, bung);
    for (let hi = 0; hi < barrelHoopSpecs.length; hi++) {
      const hoop = new THREE.Mesh(barrelHoopGeos[hi], barrelHoopMat);
      hoop.position.y = barrelHoopSpecs[hi].y;
      bg.add(hoop);
    }
    return bg;
  }

  // 迁出公会石墙内与杂货铺隅石：严格落座于 baseGround 草坡顶面 (y = -0.052)，上桶底面 y = 0.788 严齐下桶顶面（零 6cm 浮空、零互穿！）
  [
    [-17.45, -0.052, -4.25, 0.35],
    [-16.70, -0.052, -4.25, 1.45],
    [-17.075, 0.788, -4.25, 0.82],
    [-14.85, -0.052, -4.18, 2.15],
  ].forEach(([bx, by, bz, yaw]) => {
    const br = buildSculptedOakBarrel(yaw);
    br.position.set(bx, by, bz);
    root.add(br);
  });

  // 溪边晾晒药草与咸鱼木架（Ultra-3A 精修：升级八角倒角石柱础 + 榫卯斜撑 + 10 棱打磨木柱与铜箍，完整保留 props.js 可逆挂件联动！）
  const rack = new THREE.Group();
  rack.position.set(-11.20, 0, 2.55);
  [-0.95, 0.95].forEach((rx) => {
    const sideSign = rx < 0 ? 1 : -1;
    const rPlinth = new THREE.Mesh(stallPostPlinthGeo, wellStoneDarkMat);
    rPlinth.position.set(rx, 0.01, 0);
    rPlinth.castShadow = true;
    rPlinth.receiveShadow = true;
    const rp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.046, 0.056, 1.72, 10)), darkTimberMat);
    rp.position.set(rx, 0.96, 0);
    rp.castShadow = true;
    const rCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.064, 0.056, 0.06, 10)), brassFittingsMat);
    rCap.position.set(rx, 1.81, 0);
    const rBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.38, 0.055)), darkTimberMat);
    rBrace.position.set(rx + sideSign * 0.14, 1.50, 0);
    rBrace.rotation.z = sideSign * -0.78;
    rack.add(rPlinth, rp, rCap, rBrace);
  });
  const rackBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.042, 2.18, 10)), darkTimberMat);
  rackBar.rotation.z = Math.PI * 0.5;
  rackBar.position.y = 1.65;
  rackBar.castShadow = true;
  rack.add(rackBar);
  [-1.06, 1.06].forEach((ex) => {
    const ferrule = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.048, 0.048, 0.05, 10)), brassFittingsMat);
    ferrule.rotation.z = Math.PI * 0.5;
    ferrule.position.set(ex, 1.65, 0);
    rack.add(ferrule);
  });
  for (let i = 0; i < 5; i++) {
    const bundle = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.11, 0.46, 6)),
      i % 2 === 0 ? herbGreenMat : tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.6 }))
    );
    bundle.position.set(-0.68 + i * 0.34, 1.32, 0);
    rack.add(bundle);
  }
  root.add(rack);

  // 街边盆栽木花箱（Ultra-3A 净空校准：贴靠北侧石路缘南沿 [0.75, -2.84] 与 [14.25, -2.84]，稳坐 mainStreet 石板 y = 0.01，100% 脱离 northCurb 零穿模！）
  [[0.75, -2.84], [14.25, -2.84]].forEach(([fx, fz], idx) => {
    const fg = new THREE.Group();
    fg.position.set(fx, 0.01, fz);
    const box = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.40, 0.46)), warmWoodMat);
    box.position.y = 0.20;
    const rim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.055, 0.54)), darkTimberMat);
    rim.position.y = 0.41;
    const baseSk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.06, 0.52)), darkTimberMat);
    baseSk.position.y = 0.03;
    const boxSoil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 0.05, 0.40)), winSoilMat);
    boxSoil.position.y = 0.405;
    fg.add(box, rim, baseSk, boxSoil);
    [-0.34, 0.0, 0.34].forEach((ox, k) => {
      const tuft = buildVolumetricFlowerTuft(idx * 2 + k);
      tuft.position.set(ox, 0.41, (k % 2 === 0 ? 0.02 : -0.02));
      const sc = 1.10 + (k === 1 ? 0.16 : 0);
      tuft.scale.set(sc, sc * 1.12, sc);
      tuft.rotation.y = idx * 0.9 + k * 0.85;
      fg.add(tuft);
    });
    root.add(fg);
  });

  // =========================================================================
  // PASS 3 · 高质量化（Cinema Lighting, Volumetric Shaders & Live Atmosphere）
  // 薄暮丁达尔斜光柱、溪面灯笼柔波倒影 Shader、烤炉炊烟香气微粒
  // =========================================================================

  // 3.1 3 道薄暮丁达尔斜光体积柱（穿林过桥）
  [
    { x: -1.2, y: 7.5, z: 2.2, rx: 0.25, rz: -0.34, topR: 0.9, botR: 3.1 },
    { x: 9.2, y: 7.8, z: -2.0, rx: 0.22, rz: -0.32, topR: 1.0, botR: 3.3 },
    { x: -11.5, y: 7.4, z: -1.5, rx: 0.2, rz: -0.36, topR: 0.8, botR: 2.7 },
  ].forEach((sc) => {
    const sh = H.createVolumetricShaft(tracker, {
      topR: sc.topR,
      botR: sc.botR,
      height: 15,
      color: 0xffc688,
      opacity: 0.18,
    });
    sh.mesh.position.set(sc.x, sc.y, sc.z);
    sh.mesh.rotation.set(sc.rx, 0, sc.rz);
    root.add(sh.mesh);
    animShafts.push(sh);
  });

  // （已彻底移除旧版 bridgeWaterReflection 与低频糊斑元凶 creekShimmerMesh，全面交由 3A 主水面引擎 H.createWaterPlane 真实 3D 灯柱倒影与 GGX 微波高光呈现）

  // 3.3 肉饼摊持续炊烟（煎锅热气 + 新建弯头烟囱防雨帽排烟口）与公会烟囱微烟（软羽化 Sprite 池）
  const smokeSprites = [];
  const smokeTex = worldTex.glowDisc(); // 共享纹理不入 tracker.tex
  for (let i = 0; i < 18; i++) {
    const isPie = i < 12;
    const isPieFlue = i >= 6 && i < 12;
    const smMat = tracker.mat(new THREE.SpriteMaterial({
      map: smokeTex,
      color: isPieFlue ? 0xe5e0d4 : isPie ? 0xffe4b5 : 0xdbe4f0,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(smMat);
    const ox = isPieFlue ? 6.41 : isPie ? 4.30 : -5.5;
    const oy = isPieFlue ? 2.92 : isPie ? 1.28 : 9.4;
    const oz = isPieFlue ? -4.43 : isPie ? -3.85 : -8.0;
    sp.position.set(ox, oy, oz);
    root.add(sp);
    smokeSprites.push({
      sp,
      mat: smMat,
      isPie,
      ox,
      oy,
      oz,
      life: (i % 12) / 12,
      speed: isPie ? (0.34 + (i % 4) * 0.06) : (0.22 + (i % 3) * 0.05),
    });
  }

  // =========================================================================
  // PASS 4 · 创意化（Signature Innovations & 5 Micro-Interactions）
  // 创意① 放流发光草叶小船（最多 6 艘同时摇曳漂流 + 萤火微光 + 水波涟漪）
  // 创意②-A 樟木老井辘轳旋转打水 + 飞溅水珠粒子
  // 创意②-B 热气肉饼摊炭火旺燃 + 肉饼欢跃 + 金黄香气光尘爆发
  // 微交互④ 古樟树祈福木牌风拂生辉 + 樟叶飘落
  // 微交互⑤ 溪畔木桥四灯笼依次点亮 + 水面金红倒影
  // =========================================================================

  // 4.1 【创意亮点①】3D 精工编织草叶小船池（弯曲宽草叶 ExtrudeGeometry 空心舟壳 + TubeGeometry 中脊叶脉 + 手绘叶脉贴图 + 莲瓣迷你折纸灯笼！）
  const boatPool = [];
  const MAX_BOATS = 6;

  // 手绘宽草叶人字叶脉漫反射贴图 + Sobel 法线贴图（与 props.js 泊岸舟同源一脉）
  const driftLeafCanvas = document.createElement('canvas');
  driftLeafCanvas.width = 256;
  driftLeafCanvas.height = 128;
  {
    const lc = driftLeafCanvas.getContext('2d');
    const grad = lc.createLinearGradient(0, 0, 256, 128);
    grad.addColorStop(0.0, '#266b41');
    grad.addColorStop(0.5, '#3f9656');
    grad.addColorStop(1.0, '#235e3a');
    lc.fillStyle = grad;
    lc.fillRect(0, 0, 256, 128);
    lc.strokeStyle = 'rgba(186, 236, 156, 0.78)';
    lc.lineWidth = 4;
    lc.beginPath();
    lc.moveTo(0, 64);
    lc.lineTo(256, 64);
    lc.stroke();
    lc.strokeStyle = 'rgba(164, 220, 138, 0.40)';
    lc.lineWidth = 1.6;
    for (let x = 12; x < 248; x += 14) {
      lc.beginPath();
      lc.moveTo(x, 64);
      lc.lineTo(x + 14, 14);
      lc.moveTo(x, 64);
      lc.lineTo(x + 14, 114);
      lc.stroke();
    }
  }
  const driftLeafTex = new THREE.CanvasTexture(driftLeafCanvas);
  if ('SRGBColorSpace' in THREE) driftLeafTex.colorSpace = THREE.SRGBColorSpace;
  driftLeafTex.anisotropy = 4;
  driftLeafTex.needsUpdate = true;
  tracker.tex(driftLeafTex);
  const driftLeafNorm = createSobelNormalTex(driftLeafCanvas, 2.0, 1, 1);

  const leafBoatMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: driftLeafTex,
    ...(driftLeafNorm ? { normalMap: driftLeafNorm, normalScale: new THREE.Vector2(0.58, 0.58) } : {}),
    color: 0x76ca82,
    emissive: 0x134a2e,
    emissiveIntensity: 0.16,
    roughness: 0.46,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const leafVeinMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ce28f,
    emissive: 0x226640,
    emissiveIntensity: 0.18,
    roughness: 0.44,
  }));
  const boatSlatMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb78f58,
    roughness: 0.70,
    metalness: 0.03,
  }));
  const boatLotusPetalMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xf7e6d6,
    emissive: 0xd98a54,
    emissiveIntensity: 0.14,
    roughness: 0.54,
    side: THREE.DoubleSide,
  }));
  const boatGlowCoreMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: paperLanternTex,
    emissiveMap: paperLanternEmissiveTex,
    color: 0xe8b674,
    emissive: 0xdc7a20,
    emissiveIntensity: 0.72,
    roughness: 0.56,
  }));

  // R10：漂流（6 艘）与泊岸（4 艘）草叶小船正下方深墨翡翠 #021214 贴水接触暗影椭圆（不透明度 0.58~0.64 吃水饱满，稳贴水面不发飘！）
  const driftUnderHullAoTex = makeCanvasTex(128, 64, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    c.save();
    c.translate(cw * 0.5, ch * 0.5);
    c.scale(1.0, 0.50);
    const rg = c.createRadialGradient(0, 0, 5, 0, 0, cw * 0.46);
    rg.addColorStop(0.0, 'rgba(2, 18, 20, 1.00)');
    rg.addColorStop(0.48, 'rgba(2, 18, 20, 0.84)');
    rg.addColorStop(0.78, 'rgba(2, 18, 20, 0.34)');
    rg.addColorStop(1.0, 'rgba(2, 18, 20, 0.00)');
    c.fillStyle = rg;
    c.beginPath();
    c.arc(0, 0, cw * 0.46, 0, Math.PI * 2);
    c.fill();
    c.restore();
  });
  const driftUnderHullAoGeo = tracker.geo(new THREE.PlaneGeometry(1.44, 0.50));
  driftUnderHullAoGeo.rotateX(-Math.PI * 0.5);
  const driftUnderHullAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: driftUnderHullAoTex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  // 4 艘泊岸草叶小船（props.js）正下方补齐同源水平深墨翡翠 #021214 吃水接触影（叠加原有阴影后中圈吃水达 ~0.64，且水平贴水零翘边）
  const mooredUnderHullAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: driftUnderHullAoTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const mooredBoatWaterShadows = [
    { x: -4.85, z: 4.30, ry:  0.26, scale: 1.24, phase: 0.2 },
    { x: -3.55, z: 4.65, ry: -0.22, scale: 1.16, phase: 1.9 },
    { x:  4.85, z: 4.32, ry: -0.28, scale: 1.22, phase: 4.7 },
    { x:  6.36, z: 4.76, ry:  0.16, scale: 1.12, phase: 5.8 },
  ].map((sp, idx) => {
    const sh = new THREE.Mesh(driftUnderHullAoGeo, mooredUnderHullAoMat);
    sh.name = `moored_leaf_boat_water_contact_ao_${idx}`;
    sh.position.set(sp.x + Math.cos(sp.ry) * 0.02 * sp.scale, -0.414, sp.z - Math.sin(sp.ry) * 0.02 * sp.scale);
    sh.rotation.y = sp.ry;
    sh.scale.setScalar(sp.scale);
    sh.renderOrder = 3;
    root.add(sh);
    return {
      mesh: sh,
      baseX: sp.x + Math.cos(sp.ry) * 0.02 * sp.scale,
      baseZ: sp.z - Math.sin(sp.ry) * 0.02 * sp.scale,
      baseRy: sp.ry,
      phase: sp.phase,
    };
  });

  // P0-4：真·收尖外展弯曲草叶空心舟壳（左右叶舷从龙骨外展并在首尾优雅收尖拼合，内舱底板与坐板严缩入壳内 >= 1.5cm 绝不戳出绿叶船壳！）
  const driftLeafWallShape = new THREE.Shape();
  driftLeafWallShape.moveTo(-0.56, 0.14);
  driftLeafWallShape.quadraticCurveTo(-0.26, -0.02, 0.0, -0.03);
  driftLeafWallShape.quadraticCurveTo(0.28, -0.02, 0.58, 0.16);
  driftLeafWallShape.quadraticCurveTo(0.26, 0.125, 0.0, 0.125);
  driftLeafWallShape.quadraticCurveTo(-0.24, 0.125, -0.56, 0.14);
  function buildPinchedDriftLeafSideGeo(sideSign) {
    const g = tracker.geo(new THREE.ExtrudeGeometry(driftLeafWallShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
      curveSegments: 16,
    }));
    g.translate(0, 0, -0.009);
    const pa = g.attributes.position;
    const ua = new Float32Array(pa.count * 2);
    for (let i = 0; i < pa.count; i++) {
      const vx = pa.getX(i);
      const vy = pa.getY(i);
      const vz = pa.getZ(i);
      const u = THREE.MathUtils.clamp((vx - 0.01) / 0.57, -1, 1);
      const belly = Math.pow(Math.max(0, 1.0 - u * u), 0.74);
      const keelY = -0.022 + 0.175 * u * u;
      const yNorm = THREE.MathUtils.clamp((vy - keelY) / 0.145, 0, 1);
      const flareZ = (0.040 + 0.105 * Math.pow(yNorm, 0.72)) * belly;
      pa.setXYZ(i, vx, vy + 0.015, vz + sideSign * flareZ);
      ua[i * 2] = (vx + 0.56) / 1.14;
      ua[i * 2 + 1] = (vy + 0.04) / 0.22;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(ua, 2));
    pa.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  }
  const driftLeafLeftGeo = buildPinchedDriftLeafSideGeo(-1);
  const driftLeafRightGeo = buildPinchedDriftLeafSideGeo(1);
  const driftKeelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.15, 0),
    new THREE.Vector3(-0.22, 0.01, 0),
    new THREE.Vector3(0.0, -0.01, 0),
    new THREE.Vector3(0.24, 0.02, 0),
    new THREE.Vector3(0.58, 0.17, 0),
  ]);
  const driftKeelGeo = tracker.geo(new THREE.TubeGeometry(driftKeelCurve, 16, 0.024, 7, false));
  // 船头弧形竹灯钩（与 props.js 泊岸叶舟统一规格，挂暖橘小纸灯于钩尖正下方！）
  const driftProwCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, 0.11, 0),
    new THREE.Vector3(0.48, 0.30, 0),
    new THREE.Vector3(0.56, 0.36, 0),
    new THREE.Vector3(0.60, 0.30, 0),
  ]);
  const driftProwGeo = tracker.geo(new THREE.TubeGeometry(driftProwCurve, 12, 0.011, 6, false));
  // 梭形收缩内舱竹底板（长 0.40m、宽 0.105m 随首尾弧收，y=0.044 严格内收于绿叶舟壳内绝不穿底戳舷！）
  const driftFloorShape = new THREE.Shape();
  driftFloorShape.moveTo(-0.20, 0);
  driftFloorShape.quadraticCurveTo(-0.10, 0.052, 0.0, 0.054);
  driftFloorShape.quadraticCurveTo(0.10, 0.052, 0.20, 0);
  driftFloorShape.quadraticCurveTo(0.10, -0.052, 0.0, -0.054);
  driftFloorShape.quadraticCurveTo(-0.10, -0.052, -0.20, 0);
  const driftFloorGeo = tracker.geo(new THREE.ExtrudeGeometry(driftFloorShape, { depth: 0.016, bevelEnabled: false, curveSegments: 10 }));
  driftFloorGeo.rotateX(Math.PI * 0.5);
  driftFloorGeo.translate(0, 0.008, 0);
  // 收缩内舱座板（x=-0.16 处船舷内净宽 0.184m，坐板缩至 0.148m 严格留足 >= 1.8cm 边距零戳舷！）
  const driftThwartGeo = tracker.geo(new THREE.BoxGeometry(0.078, 0.018, 0.148));

  // 迷你折纸灯笼（10 瓣 Lathe 折纸筒 + 6 瓣莲花底座 + 暗木小帽）
  const driftLanternGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.040, 0.010),
    new THREE.Vector2(0.062, 0.056),
    new THREE.Vector2(0.058, 0.110),
    new THREE.Vector2(0.036, 0.140),
    new THREE.Vector2(0.002, 0.148),
  ], 8));
  const driftLanternCapGeo = tracker.geo(new THREE.ConeGeometry(0.058, 0.036, 6));
  const lotusPetalShape = new THREE.Shape();
  lotusPetalShape.moveTo(0, 0);
  lotusPetalShape.quadraticCurveTo(0.038, 0.032, 0, 0.088);
  lotusPetalShape.quadraticCurveTo(-0.038, 0.032, 0, 0);
  const lotusPetalGeo = tracker.geo(new THREE.ShapeGeometry(lotusPetalShape, 6));

  // P1-1：统一暖橘叶舟水光（改克制暖琥珀点光，彻底告别船舱白绿球！）
  const activeBoatLight = new THREE.PointLight(0xffb45c, 0.38, 3.8, 2.2);
  activeBoatLight.position.set(2.95, -0.08, 5.45);
  root.add(activeBoatLight);

  function createLeafBoatMesh() {
    const bg = new THREE.Group();
    bg.name = 'drifting_leaf_boat';
    // 左右外展收尖弯曲宽草叶围合成水密空心舟舱（底板与坐板完全内收，零穿底零戳舷！）
    const leftSide = new THREE.Mesh(driftLeafLeftGeo, leafBoatMat);
    const rightSide = new THREE.Mesh(driftLeafRightGeo, leafBoatMat);
    // 弯曲管状中脊叶脉 + 梭形内舱竹底板与收缩座板 + 船头小弯竹钩
    const keel = new THREE.Mesh(driftKeelGeo, leafVeinMat);
    const floorSlat = new THREE.Mesh(driftFloorGeo, boatSlatMat);
    floorSlat.position.set(0, 0.044, 0);
    const thwart = new THREE.Mesh(driftThwartGeo, darkTimberMat);
    thwart.position.set(-0.10, 0.088, 0);
    const prowStem = new THREE.Mesh(driftProwGeo, boatSlatMat);

    // P1-1 + P0-2：统一叶舟灯位！将柔和暖橘竹骨小纸灯直接悬挂在船头弯钩正下方（钩尖 y = 0.30 → 短绳垂挂 y ∈ [0.125, 0.273]），船舱保持整洁清爽，零白绿球！
    const lanternMount = new THREE.Group();
    lanternMount.position.set(0.60, 0.125, 0);
    const lanternCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.004, 0.004, 0.044, 4)), darkTimberMat);
    lanternCord.position.y = 0.170;
    const lanternBody = new THREE.Mesh(driftLanternGeo, boatGlowCoreMat);
    lanternBody.name = 'drifting_boat_prow_lantern';
    lanternBody.position.y = 0.0;
    const lanternCap = new THREE.Mesh(driftLanternCapGeo, darkTimberMat);
    lanternCap.position.y = 0.148;
    lanternMount.add(lanternCord, lanternBody, lanternCap);

    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xe89034,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(spMat);
    halo.position.set(0.60, 0.200, 0);
    halo.scale.set(0.28, 0.28, 1);

    // P1-1：正下方贴近水面的深翡翠暗影椭圆（under-hull depth AO，depthWrite: false，紧贴船底消除漂浮感）
    const hullShadow = new THREE.Mesh(driftUnderHullAoGeo, driftUnderHullAoMat);
    hullShadow.name = 'drifting_leaf_boat_under_hull_ao';
    hullShadow.position.set(0.02, -0.004, 0);
    hullShadow.renderOrder = 3;

    bg.add(leftSide, rightSide, keel, floorSlat, thwart, prowStem, lanternMount, halo, hullShadow);
    bg.scale.setScalar(1.12);
    return { group: bg, spMat, halo };
  }

  let nextBoatIdx = 0;
  let totalBoatsLaunched = 0;
  for (let i = 0; i < MAX_BOATS; i++) {
    const b = createLeafBoatMesh();
    b.group.visible = false;
    root.add(b.group);
    boatPool.push({
      ...b,
      active: false,
      x: 0,
      z: 5.55,
      speed: 1.0,
      age: 0,
      phase: i * 1.4,
      launchPop: 0,
    });
  }

  function launchLeafBoat(startX = 2.95, startZ = 5.45, isPreload = false) {
    const slot = boatPool[nextBoatIdx];
    nextBoatIdx = (nextBoatIdx + 1) % MAX_BOATS;
    slot.active = true;
    slot.x = startX;
    slot.z = Math.max(5.42, startZ); // 保证全漂流轨道 z >= 5.20，距石埠外缘 4.74 恒 >= 0.45m！
    slot.speed = 0.56 + (nextBoatIdx % 3) * 0.12;
    slot.age = 0;
    slot.launchPop = isPreload ? 0 : 1.0;
    slot.group.visible = true;
    slot.group.position.set(slot.x, -0.40, slot.z);
    if (!isPreload) {
      if (typeof water.triggerWave === 'function') {
        water.triggerWave(slot.x, slot.z, { strength: 1.15 });
      } else {
        const u = THREE.MathUtils.clamp((slot.x + 40) / 80, 0.05, 0.95);
        const v = THREE.MathUtils.clamp(1.0 - (slot.z - 2.95) / 6.7, 0.05, 0.95);
        water.triggerRipple(u, v);
      }
    }
    return slot;
  }

  // 零 GC 同步漂流草叶小船（含常驻 #5/#6/#7）的 Kelvin V 形尾迹与船底 AO 障碍物
  const activeDriftIndices = new Int8Array(MAX_BOATS);
  function syncWaterBoatDynamics(elapsed = 0, focusX = 0) {
    let activeCount = 0;
    for (let i = 0; i < MAX_BOATS; i++) {
      const b = boatPool[i];
      if (!b.active) {
        if (typeof water.setWake === 'function') water.setWake(i, 0, 0, 1, 0, 0);
        continue;
      }
      const bx = b.group.position.x;
      const bz = b.group.position.z;
      const vz = Math.cos(elapsed * 0.65 + b.phase) * 0.13;
      if (typeof water.setWake === 'function') {
        water.setWake(i, bx, bz, b.speed, vz, b.speed * 1.15);
      }
      activeDriftIndices[activeCount++] = i;
    }

    // 最多挑出距镜头最近的 MAX_DRIFT_OBSTACLES(5) 艘并入静态 11 障碍物（总计 <= 16）
    let skipIdx = -1;
    if (activeCount > MAX_DRIFT_OBSTACLES) {
      let maxDist = -1;
      for (let k = 0; k < activeCount; k++) {
        const bi = activeDriftIndices[k];
        const d = Math.abs(boatPool[bi].group.position.x - focusX);
        if (d > maxDist) {
          maxDist = d;
          skipIdx = bi;
        }
      }
    }

    waterObstacleFrameList.length = staticWaterObstacles.length;
    let poolCursor = 0;
    for (let k = 0; k < activeCount && poolCursor < MAX_DRIFT_OBSTACLES; k++) {
      const bi = activeDriftIndices[k];
      if (bi === skipIdx) continue;
      const b = boatPool[bi];
      const slot = driftObstaclePool[poolCursor++];
      slot.x = b.group.position.x;
      slot.z = b.group.position.z;
      slot.r = 0.26;
      slot.kind = 1;
      waterObstacleFrameList.push(slot);
    }
    if (typeof water.setObstacles === 'function') {
      water.setObstacles(waterObstacleFrameList);
    }
    // 水2方案：零 GC 同步活跃漂流苇叶船 + 泊岸苇叶船至水体尖头船 SDF（boats / setBoats）
    if (typeof water.setBoats === 'function') {
      waterBoatFrameList.length = 0;
      let bCursor = 0;
      for (let k = 0; k < activeCount && bCursor < 3; k++) {
        const bi = activeDriftIndices[k];
        if (bi === skipIdx) continue;
        const b = boatPool[bi];
        const bSlot = waterBoatPool[bCursor++];
        bSlot.x = b.group.position.x;
        bSlot.z = b.group.position.z;
        bSlot.yaw = b.group.rotation.y || 0;
        bSlot.halfLen = 0.48;
        bSlot.beam = 0.17;
        waterBoatFrameList.push(bSlot);
      }
      for (let m = 0; m < mooredLeafBoatSpecs.length && bCursor < MAX_WATER_BOATS; m++) {
        const ms = mooredLeafBoatSpecs[m];
        const bSlot = waterBoatPool[bCursor++];
        bSlot.x = ms.x;
        bSlot.z = ms.z + Math.cos(elapsed * 1.15 + ms.phase) * 0.032;
        bSlot.yaw = ms.yaw + Math.sin(elapsed * 0.9 + ms.phase) * 0.050;
        bSlot.halfLen = ms.halfLen;
        bSlot.beam = ms.beam;
        waterBoatFrameList.push(bSlot);
      }
      water.setBoats(waterBoatFrameList);
    }
  }

  // 常驻预放 3 艘精工弯曲草叶小船（全轨道严格 z >= 5.20，距放船石埠 >= 0.45m！）
  launchLeafBoat(-3.8, 5.55, true);
  launchLeafBoat(2.95, 5.45, true);
  launchLeafBoat(6.0, 5.85, true);
  syncWaterBoatDynamics(0, 0);

  // 4.2 可复用爆发粒子池（水珠飞溅 / 肉饼金黄香气光尘 / 飘落樟叶）
  const burstParticles = [];
  const burstGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  for (let i = 0; i < 42; i++) {
    const bm = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }));
    const m = new THREE.Mesh(burstGeo, bm);
    m.visible = false;
    root.add(m);
    burstParticles.push({
      mesh: m,
      mat: bm,
      active: false,
      vx: 0,
      vy: 0,
      vz: 0,
      grav: -4.5,
      age: 0,
      maxAge: 1.5,
      spin: 2.0,
    });
  }
  let burstCursor = 0;
  function spawnBurst({ x, y, z, count = 14, color = 0x7dd3fc, speedY = 2.6, spread = 1.4, grav = -5.2, maxAge = 1.35, scale = 1.0 }) {
    for (let i = 0; i < count; i++) {
      const p = burstParticles[burstCursor];
      burstCursor = (burstCursor + 1) % burstParticles.length;
      p.active = true;
      p.age = 0;
      p.maxAge = maxAge * (0.75 + rnd() * 0.5);
      p.grav = grav;
      p.spin = (rnd() - 0.5) * 6.5;
      p.mat.color.setHex(color);
      p.mat.opacity = 0.95;
      p.mesh.visible = true;
      p.mesh.scale.setScalar(scale * (0.65 + rnd() * 0.7));
      p.mesh.position.set(x + (rnd() - 0.5) * 0.6, y + rnd() * 0.25, z + (rnd() - 0.5) * 0.6);
      p.vx = (rnd() - 0.5) * spread;
      p.vy = speedY * (0.65 + rnd() * 0.7);
      p.vz = (rnd() - 0.5) * spread;
    }
  }

  // 微交互运行态
  const wellState = { active: false, timer: 0, splashed: false };
  const pieState = { boost: 0, count: 0 };
  const camphorState = { boost: 0, idx: 0 };

  // 4.3 五个深度微交互清单（坐标精准匹配设计并配地面符印 H.createFloorMarker）
  const boatLines = [
    '你折好一片沾着溪露的青草叶，轻轻放入澄岚清溪。微光载着心愿穿桥而去，涟漪层层散开。',
    '又一艘草叶小船离岸起航——“到了异世界，也要像这片草叶一样，顺水悠闲地漂呀。”',
    '萤火微光映在碧青溪水上，草叶小船微微摇晃着向镇东远去，连晚风也温柔了几分。',
  ];
  const wishLines = [
    '风拂古樟，祈福木牌叮当轻响：“愿北林冬雪早融，镇上猎手与旅人皆平安归来。”',
    '一枚崭新的樟木牌在微风中泛起暖金光泽：“愿澄岚的肉饼摊日日飘香，今年秋谷满仓。”',
    '古樟老叶沙沙作响，一块字迹清秀的祈福牌上写着：“愿漂向远方的草叶船，都能抵达宁静港湾。”',
  ];

  const interactables = [
    {
      id: 'launch_leaf_boat',
      label: '放流草叶小船',
      prompt: '按 [E] 在清溪石埠放流一艘发光草叶小船',
      x: 1.2,
      z: 2.1,
      radius: 1.85,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        totalBoatsLaunched++;
        launchLeafBoat(2.85 + (totalBoatsLaunched % 3) * 0.25, 5.45 + (totalBoatsLaunched % 2) * 0.35, false);
        playSfx('water');
        triggerAtmospherePulse({ color: 0x6ee7b7, intensity: 4.8, x: 2.95, y: 1.2, z: 5.45 });
        spawnBurst({ x: 2.95, y: -0.25, z: 5.45, count: 12, color: 0x6ee7b7, speedY: 1.8, spread: 1.2, grav: -3.2, maxAge: 1.1, scale: 0.85 });
        notify(boatLines[(totalBoatsLaunched - 1) % boatLines.length], 4200);
      },
    },
    {
      id: 'draw_camphor_well',
      label: '摇动樟木老井辘轳打水',
      prompt: '按 [E] 摇动樟木老井辘轳打一桶清泉',
      x: -5.85,
      z: -0.75,
      radius: 2.1,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        wellState.active = true;
        wellState.timer = 0;
        wellState.splashed = false;
        playSfx('water');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 3.8, x: -5.85, y: 2.0, z: -2.55 });
        notify('樟木辘轳吱呀转动，麻绳拉起满满一桶澄岚古井水——井水清冽甘甜，还带着淡淡樟木清香。', 4000);
      },
    },
    {
      id: 'meat_pie_stall',
      label: '光顾热气肉饼小摊',
      prompt: '按 [E] 花五铜买一块刚出锅的热气肉饼',
      x: 4.2,
      z: -1.9,
      radius: 2.1,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        pieState.boost = 1.0;
        pieState.count++;
        playSfx('fire');
        triggerAtmospherePulse({ color: 0xfbbf24, intensity: 5.2, x: 4.30, y: 2.2, z: -4.1 });
        spawnBurst({ x: 4.30, y: 1.35, z: -3.85, count: 16, color: 0xfbbf24, speedY: 2.3, spread: 1.5, grav: 0.4, maxAge: 1.65, scale: 0.9 });
        const msg = pieState.count % 2 === 1
          ? '铁锅滋滋作响，炭火一旺！摊主用油纸包好一块滚烫金黄的肉饼——咬开满口焦香肉汁，这才是澄岚的人间烟火！'
          : '热腾腾的肉饼香气混着暮风飘散整条溪街，摊主笑着多撒了一撮北境秘制香料：“慢点吃，小心烫嘴呀！”';
        notify(msg, 4200);
      },
    },
    {
      id: 'camphor_wish_plaques',
      label: '查看古樟树祈福木牌',
      prompt: '按 [E] 在古樟树下查看镇民祈福木牌',
      x: 9.8,
      z: -1.8,
      radius: 2.2,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        camphorState.boost = 1.0;
        camphorState.idx++;
        playSfx('wind');
        triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.4, x: 9.8, y: 3.8, z: -4.4 });
        spawnBurst({ x: 9.8, y: 5.2, z: -3.6, count: 14, color: 0x86efac, speedY: 0.5, spread: 2.8, grav: -1.1, maxAge: 2.4, scale: 1.1 });
        notify(wishLines[(camphorState.idx - 1) % wishLines.length], 4200);
      },
    },
    {
      id: 'light_bridge_lanterns',
      label: '点亮溪畔木桥暖色灯笼',
      prompt: '按 [E] 点亮溪畔木桥四盏暖色纸灯笼',
      x: -1.35,
      z: 2.35,
      radius: 1.85,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        bridgeLanternState.enhanced = !bridgeLanternState.enhanced;
        bridgeLanternState.waveStart = -1; // 在下一帧 update 锁定为当前 elapsed
        playSfx('chime');
        triggerAtmospherePulse({
          color: bridgeLanternState.enhanced ? 0xffcf7d : 0x7dd3fc,
          intensity: bridgeLanternState.enhanced ? 5.4 : 3.2,
          x: 0.0,
          y: 2.8,
          z: 5.8,
        });
        notify(
          bridgeLanternState.enhanced
            ? '四盏和纸灯笼沿着木拱桥依次燃亮暖杏光辉，澄岚溪面顿时铺开一片温柔摇曳的金红倒影。'
            : '你将桥头纸灯笼调回柔和微光，暮色溪流与漂流草叶船的萤火微光显得更加澄澈动人。',
          4000
        );
      },
    },
  ];

  // 永久隐藏全部 10 处交互与传送门悬浮硬棱八面体（Debug 灰菱形浮标），地环仅在玩家靠近时柔显、远离 opacity = 0！
  function registerProximityMarker(mk, x, z, isPortal) {
    let ringMesh = null;
    let ringMat = null;
    if (mk.group && Array.isArray(mk.group.children)) {
      for (let i = 0; i < mk.group.children.length; i++) {
        const ch = mk.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          ch.visible = false;
        } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMesh = ch;
          ringMat = ch.material;
          ringMat.uniforms.uOpacity.value = 0;
          ringMesh.visible = false;
        }
      }
    }
    markers.push({ marker: mk, x, z, isPortal, ringMesh, ringMat });
  }

  const interMarkerColors = [0x6ee7b7, 0x7dd3fc, 0xfbbf24, 0xfde68a, 0xffcf7d];
  interactables.forEach((inter, idx) => {
    const mk = H.createFloorMarker(tracker, {
      color: interMarkerColors[idx % interMarkerColors.length],
      radius: 0.72,
      isPortal: false,
    });
    mk.group.position.set(inter.x, 0, inter.z);
    root.add(mk.group);
    registerProximityMarker(mk, inter.x, inter.z, false);
  });

  // 4.4 权威 5 出口传送门（与 world-map-registry.js 100% 双向同步）
  const portalPack = H.buildPortalsFromMeta(
    tracker,
    root,
    meta,
    {
      road: { x: -18.8, z: 0.4, spawnX: -16.6, spawnZ: 0.5, color: 0xf59e0b },
      chenglan_guild: { x: -2.6, z: -2.1, spawnX: -2.6, spawnZ: -0.5, color: 0xfbbf24 },
      jikan: { x: 14.8, z: -2.0, spawnX: 13.8, spawnZ: -0.6, color: 0x7dd3fc },
      northforest: { x: 18.9, z: -0.3, spawnX: 16.8, spawnZ: -0.2, color: 0x34d399, radius: 1.75 },
      glow_sheep_hill: { x: 18.2, z: 2.0, spawnX: 16.0, spawnZ: 1.7, color: 0xa7f3d0, radius: 1.75 },
    },
    SCENE_META.walkBounds
  );
  portalPack.spawns.default = [-0.2, 0.8];
  portalPack.markers.forEach((m) => {
    registerProximityMarker(m, m.group.position.x, m.group.position.z, true);
  });

  // =========================================================================
  // PASS 5 · 实时动态循环与零泄漏资源回收（Audit & Zero-Leak Verification）
  // =========================================================================
  function update(dt, elapsed, env) {
    const safeEnv = env && typeof env === 'object' ? env : {};
    const wind = safeEnv.windStrength || 0.25;
    const duskVal = safeEnv.duskFactor || 0;
    const nightVal = safeEnv.nightFactor || 0;
    const fogVal = safeEnv.fogDensity || 0;
    const warmNeed = 0.25 + duskVal * 0.75 + nightVal * 1.1 + fogVal * 0.4;

    // 1. 天气驱动干爽/湿润青石板街与湿地面层（晴天强制干燥关闭湿反光！）+ 树木、立体灌木/花藤、草甸、路灯、石灯与地面符印
    syncStreetWeatherWetness(elapsed, safeEnv);
    meadow.update(elapsed, safeEnv);
    for (const tr of animTrees) tr.update(elapsed, safeEnv);
    for (const fc of animFoliageClusters) fc.update(elapsed, safeEnv);
    for (const lp of animLamps) lp.update(elapsed, safeEnv);
    for (const sl of animLanterns) sl.update(elapsed, safeEnv);
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -0.2;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 0.8;
    for (const mk of markers) {
      mk.marker.update(elapsed);
      if (mk.ringMat) {
        const dist = Math.hypot(px - mk.x, pz - mk.z);
        const fade = THREE.MathUtils.clamp((1.35 - dist) / 0.70, 0, 1);
        const smooth = fade * fade * (3 - 2 * fade);
        const op = smooth * (mk.isPortal ? 0.30 : 0.26);
        mk.ringMat.uniforms.uOpacity.value = op;
        if (mk.ringMesh) mk.ringMesh.visible = op > 0.004;
      }
    }

    // 2. 民居与公会暖窗亮度 + 招牌壁灯 + 牌坊/门廊壁灯（P0-2 全场严控防烧白！）
    for (const w of animWindows) {
      w.mat.emissiveIntensity = Math.min(0.92, (0.30 + warmNeed * 0.56) * (0.95 + 0.05 * Math.sin(elapsed * 2.4 + w.phase)));
    }
    for (const sf of signFrostedGlassMats) {
      sf.glassMat.emissiveIntensity = Math.min(0.80, 0.34 + warmNeed * 0.38);
      sf.haloMat.opacity = Math.min(0.14, 0.06 + warmNeed * 0.06);
    }
    const rainVal = Number.isFinite(Number(safeEnv.rainIntensity)) ? Math.max(0, Math.min(1, Number(safeEnv.rainIntensity))) : 0;
    for (const sc of wallSconceMats) {
      sc.mat.emissiveIntensity = Math.min(0.76, 0.34 + warmNeed * 0.34);
      sc.haloMat.opacity = Math.min(0.18, 0.07 + warmNeed * 0.08);
    }
    guildPorchPoolMat.opacity = THREE.MathUtils.clamp((0.05 + warmNeed * 0.14) * (1.0 + rainVal * 0.25), 0.04, 0.30);

    // 3. 杂货铺风动布帘 & 霁馆翠竹 & 芦苇菖蒲
    for (const c of animCurtains) {
      c.group.rotation.x = 0.08 + Math.sin(elapsed * (2.2 + wind * 2.5) + c.phase) * (0.09 + wind * 0.14);
    }
    bambooCluster.rotation.z = Math.sin(elapsed * (1.6 + wind * 2.0)) * (0.03 + wind * 0.06);
    // P1-5：废除绕世界原点旋转 reedGroup.rotation.z（避免 ±20m 水草跷跷板离水悬浮！），改零垂向抬升轻柔横向微摆
    reedGroup.position.x = Math.sin(elapsed * (1.9 + wind * 1.8)) * (0.008 + wind * 0.012);

    // 4. 薄暮丁达尔斜光柱响应昼夜
    const shaftCol = duskVal > 0.45 ? 0xffb36b : nightVal > 0.5 ? 0x7dd3fc : 0xfff1d0;
    const shaftOp = (0.1 + (safeEnv.sunFactor || 0) * 0.12 + duskVal * 0.16 + nightVal * 0.06) * (1 - fogVal * 0.45);
    for (const sh of animShafts) sh.setState(shaftCol, shaftOp, elapsed);

    // 5. 桥头 4 盏和纸灯笼（P0-2：严控内部纸面 <= 0.86 保留 3D 竹骨宣纸纹理 + 外层暖金大气晕/柔和光锥/码头地面光池立体呼应！）
    if (bridgeLanternState.waveStart === -1) bridgeLanternState.waveStart = elapsed;
    let avgBoost = 0;
    for (const bl of bridgeLanternList) {
      const wavePassed = (elapsed - bridgeLanternState.waveStart) >= bl.idx * 0.22;
      const target = (bridgeLanternState.enhanced && wavePassed) ? 1.0 : 0.0;
      bl.boost += (target - bl.boost) * (1 - Math.exp(-dt * 4.5));
      avgBoost += bl.boost * 0.25;
      const fl = 0.96 + 0.04 * Math.sin(elapsed * 6.8 + bl.idx * 1.9);
      const lv = warmNeed * 0.52 + bl.boost * 0.42;
      bl.paperMat.emissiveIntensity = Math.min(0.86, (0.48 + lv * 0.46) * fl);
      bl.haloMat.opacity = Math.min(0.18, (0.08 + lv * 0.09) * fl);
      const hs = 0.82 + bl.boost * 0.14;
      bl.halo.scale.set(hs, hs, 1);
      if (bl.outerHaloMat) {
        bl.outerHaloMat.opacity = THREE.MathUtils.clamp((0.05 + lv * 0.11 + fogVal * 0.04) * fl, 0.04, 0.20);
        const ohs = 1.72 + bl.boost * 0.32;
        bl.outerHalo.scale.set(ohs, ohs, 1);
      }
      if (bl.coneMat) {
        bl.coneMat.opacity = THREE.MathUtils.clamp((0.025 + lv * 0.075 + fogVal * 0.035) * fl, 0.02, 0.12);
      }
      if (bl.poolMat) {
        bl.poolMat.opacity = THREE.MathUtils.clamp((0.06 + lv * 0.24) * (1.0 + rainVal * 0.28) * fl, 0.05, 0.38);
      }
      if (bl.ptLight) bl.ptLight.intensity = (0.85 + lv * 0.85) * fl;
      bl.swayPivot.rotation.z = Math.sin(elapsed * (2.0 + wind * 2.0) + bl.idx) * (0.03 + wind * 0.07);
    }
    bridgeLanternState.globalBoost = avgBoost;

    // 6. 肉饼烤炉铺（方案 A）灯笼微摇、炉火呼吸与烟囱/案台持续炊烟
    if (pieState.boost > 0.005) pieState.boost = Math.max(0, pieState.boost - dt * 0.35);
    if (typeof pieStall.update === 'function') pieStall.update(elapsed, safeEnv);
    if (pieSideBanner && typeof pieSideBanner.update === 'function') pieSideBanner.update(elapsed, safeEnv);
    pieLight.intensity = (1.10 + warmNeed * 0.50 + pieState.boost * 1.65) * (0.94 + 0.06 * Math.sin(elapsed * 11));
    for (const sm of smokeSprites) {
      const speedMult = sm.isPie ? (1.0 + pieState.boost * 1.35) : 1.0;
      sm.life = (sm.life + dt * sm.speed * speedMult) % 1.0;
      const rise = sm.life * (sm.isPie ? 2.8 : 4.2);
      sm.sp.position.set(
        sm.ox + Math.sin(elapsed * 1.4 + sm.life * 6.0) * 0.25 + sm.life * (0.45 + wind * 1.5),
        sm.oy + rise,
        sm.oz + Math.cos(elapsed * 1.1 + sm.life * 5.0) * 0.18
      );
      const sc = (sm.isPie ? 0.55 : 0.95) + sm.life * (sm.isPie ? 1.55 : 2.6);
      sm.sp.scale.set(sc, sc, 1);
      const fade = Math.sin(sm.life * Math.PI);
      sm.mat.opacity = fade * (sm.isPie ? (0.22 + pieState.boost * 0.26) : 0.16);
    }

    // 7. 樟木老井辘轳旋转打水动画状态机
    if (wellState.active) {
      wellState.timer += dt;
      const t = wellState.timer;
      if (t < 1.5) {
        // 顺转拉起水桶
        const p = t / 1.5;
        const ease = 1 - Math.pow(1 - p, 2);
        wellWindlass.rotation.x = ease * Math.PI * 6.0;
        wellBucket.position.y = 0.52 + ease * 1.08;
      } else if (t < 2.35) {
        // 停在井口微晃并飞溅水珠
        if (!wellState.splashed) {
          wellState.splashed = true;
          spawnBurst({ x: -5.85, y: 1.72, z: -2.55, count: 14, color: 0xbae6fd, speedY: 2.6, spread: 1.35, grav: -6.2, maxAge: 1.05, scale: 0.72 });
        }
        wellBucket.position.y = 1.6 + Math.sin((t - 1.5) * 14) * 0.03;
        wellBucket.rotation.z = Math.sin((t - 1.5) * 12) * 0.08;
      } else if (t < 3.45) {
        // 缓缓放回井内
        const p = (t - 2.35) / 1.1;
        wellWindlass.rotation.x = (1 - p) * Math.PI * 6.0;
        wellBucket.position.y = 1.6 - p * 0.68;
        wellBucket.rotation.z *= 0.85;
      } else {
        wellState.active = false;
        wellBucket.position.y = 0.92;
        wellBucket.rotation.z = 0;
      }
      const ropeLen = Math.max(0.25, 2.32 - (wellBucket.position.y + 0.22));
      wellRope.scale.y = ropeLen;
      wellRope.position.y = 2.32 - ropeLen * 0.5;
    }

    // 8. 古樟树树冠与祈福木牌摇曳发光
    if (camphorState.boost > 0.005) camphorState.boost = Math.max(0, camphorState.boost - dt * 0.3);
    camphorTree.update(
      elapsed,
      camphorState.boost > 0.005
        ? Object.assign({}, safeEnv, { windStrength: wind + camphorState.boost * 0.95 })
        : safeEnv
    );
    const wishGlow = camphorState.boost > 0.01 ? Math.min(0.72, camphorState.boost * 0.72) : 0.0;
    for (const wm of wishMats) wm.emissiveIntensity = wishGlow;
    camphorWarmLight.intensity = 1.0 + warmNeed * 0.8 + camphorState.boost * 2.2;
    for (const wp of wishPlaques) {
      const amp = 0.022 + wind * 0.036 + camphorState.boost * 0.10;
      wp.group.rotation.z = Math.sin(elapsed * (2.4 + camphorState.boost * 3.5) + wp.phase) * amp;
    }

    // 9. 发光草叶小船清溪漂流物理（自然贴合 y = -0.412 水面与船底深翡翠 AO，船头暖橘小纸灯严控 <= 0.82）
    boatGlowCoreMat.emissiveIntensity = Math.min(0.82, 0.46 + warmNeed * 0.30);
    let latestBoat = null;
    for (const b of boatPool) {
      if (!b.active) continue;
      b.age += dt;
      b.x += b.speed * dt;
      if (b.x > 26) b.x = -26; // 顺流循环，生生不息
      const driftZ = Math.sin(elapsed * 0.65 + b.phase) * 0.20;
      const safeZ = Math.max(5.22, b.z + driftZ);
      const bobY = -0.412 + Math.sin(elapsed * 2.4 + b.phase) * 0.014;
      let popOffset = 0;
      if (b.launchPop > 0) {
        b.launchPop = Math.max(0, b.launchPop - dt * 2.2);
        popOffset = Math.sin(b.launchPop * Math.PI) * 0.22;
      }
      b.group.position.set(b.x, bobY + popOffset, safeZ);
      b.group.rotation.z = Math.sin(elapsed * 2.1 + b.phase) * 0.055;
      b.group.rotation.x = Math.cos(elapsed * 1.8 + b.phase) * 0.040;
      b.group.rotation.y = Math.cos(elapsed * 0.65 + b.phase) * 0.12;
      const glowPulse = 0.90 + 0.10 * Math.sin(elapsed * 3.8 + b.phase);
      b.spMat.opacity = Math.min(0.14, (0.07 + warmNeed * 0.05) * glowPulse);
      const hs = (0.28 + warmNeed * 0.04) * glowPulse;
      b.halo.scale.set(hs, hs, 1);
      if (!latestBoat || b.age < latestBoat.age) latestBoat = b;
    }
    if (latestBoat) {
      activeBoatLight.position.set(latestBoat.group.position.x + 0.60, -0.14, latestBoat.group.position.z);
      activeBoatLight.intensity = Math.min(0.55, 0.26 + warmNeed * 0.22);
    }

    // 9a. 水2方案实时同步：Kelvin V 形尾迹、尖头苇叶船 SDF 水波（setBoats）、桥灯与叶舟竖向暖灯丝缎倒影柱（内置软肩防过曝）
    const waterFocusX = typeof safeEnv.cameraX === 'number' ? safeEnv.cameraX : px;
    syncWaterBoatDynamics(elapsed, waterFocusX);
    for (let i = 0; i < mooredBoatWaterShadows.length; i++) {
      const ms = mooredBoatWaterShadows[i];
      ms.mesh.position.z = ms.baseZ + Math.cos(elapsed * 1.15 + ms.phase) * 0.032;
      ms.mesh.rotation.y = ms.baseRy + Math.sin(elapsed * 0.9 + ms.phase) * 0.050;
    }
    const lanternEnvGain = THREE.MathUtils.clamp(0.42 + duskVal * 0.36 + nightVal * 0.48, 0.40, 0.94);
    const lanternPosUniform = water.uniforms && water.uniforms.uLanternPos && water.uniforms.uLanternPos.value;
    if (Array.isArray(lanternPosUniform)) {
      let driftCursor = 0;
      for (let i = 0; i < creekLanternSpecs.length && i < lanternPosUniform.length; i++) {
        const sp = creekLanternSpecs[i];
        if (typeof sp.driftSlot === 'number') {
          let matchedBoat = null;
          while (driftCursor < boatPool.length) {
            const cand = boatPool[driftCursor++];
            if (cand && cand.active) {
              matchedBoat = cand;
              break;
            }
          }
          if (matchedBoat) {
            lanternPosUniform[i].set(
              matchedBoat.group.position.x + 0.65,
              -0.06,
              matchedBoat.group.position.z,
              sp.baseIntensity * lanternEnvGain
            );
          } else {
            lanternPosUniform[i].w = 0;
          }
        } else {
          const bBoost = sp.bridgeIdx >= 0 && bridgeLanternList[sp.bridgeIdx] ? bridgeLanternList[sp.bridgeIdx].boost : 0;
          lanternPosUniform[i].w = sp.baseIntensity * lanternEnvGain + bBoost * 0.14;
        }
      }
    }
    water.update(elapsed, safeEnv);

    // 9b. 运河港口帆船柔波浮摇 + 桅顶燕尾旗飘拂 + 船尾黄铜灯严控防烧白 (<= 0.84)
    for (const sb of animSailboats) {
      sb.group.position.y = sb.baseY + Math.sin(elapsed * 1.45 + sb.phase) * 0.042;
      sb.group.rotation.x = Math.sin(elapsed * 1.25 + sb.phase) * 0.028;
      sb.group.rotation.z = Math.cos(elapsed * 1.05 + sb.phase * 1.3) * 0.022;
      sb.group.rotation.y = sb.baseRy + Math.sin(elapsed * 0.55 + sb.phase) * 0.02;
      sb.pennantPiv.rotation.y = Math.sin(elapsed * (3.2 + wind * 4.0) + sb.phase) * (0.18 + wind * 0.25);
      sb.sternLanternMat.emissiveIntensity = Math.min(0.84, 0.36 + warmNeed * 0.42);
    }

    // 10. 通用爆发粒子物理（水珠、香气光尘、樟叶）
    for (const p of burstParticles) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy += p.grav * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * 0.8 * dt;
      p.mat.opacity = 1.0 - p.age / p.maxAge;
    }
  }

  return {
    group: root,
    portals: portalPack.portals,
    spawns: portalPack.spawns,
    interactables,
    update,
    dispose() {
      tracker.dispose();
    },
  };
}

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["chenglan_town"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["chenglan_town"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/chenglan_town/far.js
 * 澄岚镇 · 草叶船溪街（chenglan_town）— 远景增强层（R1 + R7）
 *
 * 规范约束：
 *   - 零 import 语句；统一通过 enhanceFar(THREE, ctx, built) 注入依赖
 *   - 挂载高清手绘全景弧幕 assets/world3d/backdrops/chenglan_town_far.webp（fallbackType: 'town'），
 *     精准对齐澄岚水面与青石街地平线，让澄岚溪街桥巷全景在两岸屋脊与柳冠之间清晰、明朗展现
 *   - 精准按几何特征可逆掩隐原场景 z <= -24 处的 48 座低模 6 边圆锥占位远山（绝不触碰中景建筑/桥/出口/交互，dispose 100% 还原）
 *   - 温润青黛水汽薄岚山影同心弧带（克制透明，绝不遮暗全景主体）+ 暮色柔光云带 + 远岸溪桥万家暖黄灯火星点（GLSL）
 *     + 远溪延伸与两岸水波灯影反射光带（与主澄岚溪无缝衔接）+ 高空暮色水汽微光尘
 *   - 零新增 PointLight，零共享 worldTex 入 tracker.tex，热循环零 GC，dispose() 100% 清理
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
 * 构建与全景弧幕共享弧心（ARC_CENTER_Z = zPos + radius）的同心圆柱弧面，
 * 确保多层远景在任意机位与左右漫游横移下零穿模、零相交。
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
 * 绘制温润江南西幻青黛水汽薄岚山影贴图
 * 保持下半部山岚柔润、上半部通透，绝不遮暗澄岚全景桥巷与屋脊主体
 */
function createQingdaiMistRidgeTex(THREE, tracker, {
  seed = 211,
  peaks = [],
  baseYRatio = 0.68,
  ridgeAmp = 0.24,
  ridgeColor = '#466474',
  mistColor = '#b8d3d4',
  rimColor = '#f4d9b8',
  mistOpacity = 0.56,
  eaveHints = false,
} = {}) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  // 1. 温婉连绵青黛山影轮廓（中央谷地略收低，给澄岚溪街远景全景留足开阔露头）
  const ridgeYs = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    let elev =
      Math.sin(u * Math.PI * 2.6 + seed * 0.31) * 0.20 +
      Math.sin(u * Math.PI * 6.2 + seed * 1.07) * 0.12 +
      Math.cos(u * Math.PI * 11.0 + seed * 1.91) * 0.05;

    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const du = (u - pk.u) / pk.w;
      elev += pk.h * Math.exp(-du * du * 2.6);
    }

    // 中央河谷微凹，保障画幅中轴桥巷与远塔明朗露头
    const centerValley = Math.exp(-Math.pow((u - 0.50) / 0.22, 2.0));
    elev -= centerValley * 0.16;

    const y = h * (baseYRatio - Math.max(-0.18, Math.min(0.42, elev * ridgeAmp)));
    ridgeYs[x] = Math.max(h * 0.22, Math.min(h * 0.88, y));
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x < w; x += 2) {
    ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.lineTo(w, ridgeYs[w - 1]);
  ctx.lineTo(w, h);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, h * 0.24, 0, h);
  bodyGrad.addColorStop(0.0, ridgeColor);
  bodyGrad.addColorStop(0.46, ridgeColor);
  bodyGrad.addColorStop(0.82, mistColor);
  bodyGrad.addColorStop(1.0, 'rgba(184, 211, 212, 0.0)');
  ctx.globalAlpha = 0.52;
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 暮色暖杏山脊散射柔边
  ctx.beginPath();
  for (let x = 0; x < w; x += 3) {
    if (x === 0) ctx.moveTo(x, ridgeYs[x]);
    else ctx.lineTo(x, ridgeYs[x]);
  }
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // 3. 可选极两侧淡墨青瓦飞檐与拱桥远影（仅在左右侧翼点缀，绝不干扰中轴）
  if (eaveHints) {
    ctx.fillStyle = ridgeColor;
    ctx.globalAlpha = 0.44;
    const flankSites = [0.14, 0.21, 0.27, 0.74, 0.81, 0.88];
    for (let i = 0; i < flankSites.length; i++) {
      const sx = Math.floor(flankSites[i] * w);
      const base = ridgeYs[Math.min(w - 1, sx)] + 10;
      const rw = 16 + (i % 3) * 6;
      const rh = 11 + (i % 2) * 5;
      // 柔和双坡黛瓦屋脊剪影
      ctx.beginPath();
      ctx.moveTo(sx - rw, base + 12);
      ctx.lineTo(sx - rw * 1.12, base);
      ctx.lineTo(sx, base - rh);
      ctx.lineTo(sx + rw * 1.12, base);
      ctx.lineTo(sx + rw, base + 12);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. 绵软清溪谷底薄岚（低饱和水汽柔云，透光透气）
  for (let i = 0; i < 22; i++) {
    const cx = rng() * w;
    const uIdx = Math.max(0, Math.min(w - 1, Math.floor(cx)));
    const cy = ridgeYs[uIdx] + h * (0.08 + rng() * 0.26);
    const rx = 68 + rng() * 135;
    const ry = 16 + rng() * 28;
    const g = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
    g.addColorStop(0.0, mistColor);
    g.addColorStop(0.55, mistColor);
    g.addColorStop(1.0, 'rgba(184, 211, 212, 0.0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.globalAlpha = mistOpacity * (0.12 + rng() * 0.15);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. 四周柔边羽化遮罩（零生硬矩形边）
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
  maskY.addColorStop(0.18, 'rgba(255,255,255,1)');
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
 * 绘制无缝水平循环的暮色温润晚霞柔云带贴图
 */
function createDuskCloudBandTex(THREE, tracker, seed = 613) {
  const w = 1024;
  const h = 256;
  const c = makeSafeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = makeSeededRng(seed);

  ctx.clearRect(0, 0, w, h);

  const puffs = [];
  const clusterCount = 10;
  for (let cl = 0; cl < clusterCount; cl++) {
    const baseCx = (cl / clusterCount) * w + (rng() - 0.5) * 64;
    const baseCy = h * (0.38 + rng() * 0.30);
    const lobes = 5 + Math.floor(rng() * 4);
    for (let k = 0; k < lobes; k++) {
      puffs.push({
        cx: ((baseCx + (rng() - 0.5) * 130) % w + w) % w,
        cy: baseCy + (rng() - 0.5) * 38,
        rx: 46 + rng() * 82,
        ry: 15 + rng() * 24,
        alpha: 0.14 + rng() * 0.22,
        warm: 0.42 + rng() * 0.58,
      });
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    const offsets = [0, -w, w];
    for (let oi = 0; oi < offsets.length; oi++) {
      const ox = p.cx + offsets[oi];
      if (ox + p.rx < 0 || ox - p.rx > w) continue;

      // 云顶米白柔光层
      ctx.save();
      ctx.translate(ox, p.cy - p.ry * 0.16);
      ctx.scale(1, p.ry / p.rx);
      const gTop = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
      gTop.addColorStop(0.0, `rgba(255, 249, 238, ${(p.alpha * 1.02).toFixed(3)})`);
      gTop.addColorStop(0.55, `rgba(232, 236, 244, ${(p.alpha * 0.52).toFixed(3)})`);
      gTop.addColorStop(1.0, 'rgba(232, 236, 244, 0)');
      ctx.fillStyle = gTop;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 云腹暮金暖杏镶边层
      ctx.save();
      ctx.translate(ox, p.cy + p.ry * 0.30);
      ctx.scale(1, (p.ry * 0.66) / (p.rx * 0.92));
      const gRim = ctx.createRadialGradient(0, 0, p.rx * 0.05, 0, 0, p.rx * 0.92);
      gRim.addColorStop(0.0, `rgba(255, 214, 158, ${(p.alpha * p.warm * 0.78).toFixed(3)})`);
      gRim.addColorStop(0.6, `rgba(238, 178, 148, ${(p.alpha * p.warm * 0.34).toFixed(3)})`);
      gRim.addColorStop(1.0, 'rgba(238, 178, 148, 0)');
      ctx.fillStyle = gRim;
      ctx.beginPath();
      ctx.arc(0, 0, p.rx * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.22, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.78, 'rgba(255,255,255,1)');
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
 * 构建远岸溪桥与万家屋檐暖黄灯火星点（GLSL Shader Points）
 * 严格走暖黄/琥珀/蜜杏色系 + 极少柔碧萤点，拒绝刺眼冷霓虹
 */
function createDistantLanternStars(THREE, tracker, rng) {
  const clusters = [
    // 西远岸错落屋檐与溪桥灯火
    { cx: -25.5, cy: 3.4, cz: -30.2, sx: 6.8, sy: 2.2, sz: 2.0, count: 22, jadeBias: 0.08 },
    { cx: -14.8, cy: 4.2, cz: -31.0, sx: 5.8, sy: 2.6, sz: 1.8, count: 22, jadeBias: 0.06 },
    // 中远岸溪街石桥与古塔轮廓窗灯（透出肉饼摊、公会与古樟间隙）
    { cx: -3.2,  cy: 3.0, cz: -29.4, sx: 5.6, sy: 1.8, sz: 1.8, count: 18, jadeBias: 0.10 },
    { cx: 5.8,   cy: 3.6, cz: -29.8, sx: 6.4, sy: 2.3, sz: 2.0, count: 24, jadeBias: 0.10 },
    // 东远岸山麓民居与萤尾羊坡道远灯
    { cx: 16.4,  cy: 3.9, cz: -30.2, sx: 6.2, sy: 2.4, sz: 1.9, count: 22, jadeBias: 0.16 },
    { cx: 26.8,  cy: 4.4, cz: -28.8, sx: 5.8, sy: 2.5, sz: 2.0, count: 18, jadeBias: 0.18 },
    // 近远岸水巷倒影灯檐（衔接中景民居后方巷道）
    { cx: -16.5, cy: 1.8, cz: -24.4, sx: 7.5, sy: 1.1, sz: 1.2, count: 12, jadeBias: 0.05 },
    { cx: 14.5,  cy: 1.9, cz: -24.6, sx: 8.2, sy: 1.1, sz: 1.2, count: 14, jadeBias: 0.12 },
  ];

  let total = 0;
  for (let i = 0; i < clusters.length; i++) total += clusters[i].count;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  const phases = new Float32Array(total);
  const speeds = new Float32Array(total);

  const warmGold = new THREE.Color(0xffd078);
  const warmAmber = new THREE.Color(0xffaa4c);
  const softApricot = new THREE.Color(0xffe9b8);
  const softFireflyJade = new THREE.Color(0xa6e8c8);
  const tmpCol = new THREE.Color();

  let idx = 0;
  for (let cIdx = 0; cIdx < clusters.length; cIdx++) {
    const cl = clusters[cIdx];
    for (let k = 0; k < cl.count; k++) {
      positions[idx * 3] = cl.cx + (rng() - 0.5) * 2.0 * cl.sx;
      positions[idx * 3 + 1] = Math.max(0.75, cl.cy + (rng() - 0.5) * 2.0 * cl.sy);
      positions[idx * 3 + 2] = cl.cz + (rng() - 0.5) * 2.0 * cl.sz;

      const pick = rng();
      if (pick < cl.jadeBias) {
        tmpCol.copy(softFireflyJade);
      } else if (pick < 0.42) {
        tmpCol.copy(warmAmber);
      } else if (pick < 0.78) {
        tmpCol.copy(warmGold);
      } else {
        tmpCol.copy(softApricot);
      }
      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      sizes[idx] = 5.2 + rng() * 8.4;
      phases[idx] = rng() * Math.PI * 2;
      speeds[idx] = 1.0 + rng() * 2.2;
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
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        float waveA = sin(uTime * aSpeed + aPhase);
        float waveB = sin(uTime * (aSpeed * 0.43) + aPhase * 1.9);
        vTwinkle = 0.66 + 0.22 * waveA + 0.12 * waveB;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(12.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (40.0 / dist) * (0.92 + 0.14 * vTwinkle), 2.0, 22.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        // 温润暖黄灯笼芯与柔圆晕光（无尖锐机械十字刺光）
        float core = exp(-d * d * 24.0);
        float halo = smoothstep(0.5, 0.04, d) * 0.44;
        float alpha = clamp((core + halo) * vTwinkle * uIntensity, 0.0, 0.95);
        vec3 col = mix(vColor, vec3(1.0, 0.96, 0.86), core * 0.50);
        gl_FragColor = vec4(col * (0.92 + core * 0.34), alpha);
      }
    `,
  }));

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, material: mat };
}

/**
 * 构建远溪延伸水波灯影反射光带（GLSL Shader）
 * 包含：① 镇后远溪曲水反射带（z: -16.5 ~ -33.5，穿透街巷屋隙衔接远景全景溪岸）
 *       ② 主清溪东西极远端延伸水面光带（x: -44..-24 与 +24..+44，z = 6.3, y = -0.415，消除主溪水平边界）
 */
function createFarCreekReflections(THREE, tracker) {
  const mat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 0.32 },
      uWarmStrength: { value: 0.92 },
      uWaterDeep: { value: new THREE.Color(0x062d30) },
      uSkyReflect: { value: new THREE.Color(0x224b58) },
      uWarmGlow: { value: new THREE.Color(0xff9638) },
      uJadeGlow: { value: new THREE.Color(0x168074) },
      uOpacity: { value: 0.72 },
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
      uniform float uWind;
      uniform float uWarmStrength;
      uniform vec3 uWaterDeep;
      uniform vec3 uSkyReflect;
      uniform vec3 uWarmGlow;
      uniform vec3 uJadeGlow;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        float distFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
        float sideFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

        float spd = 0.62 + uWind * 1.1;
        // 低频 X/Z 交叉涡动相位扰动，彻底打散远溪机械平行横纹
        float warpX = sin(vWorldPos.x * 0.23 + vWorldPos.z * 0.31 + uTime * 0.24) * 1.45
                    + cos(vWorldPos.x * 0.11 - vWorldPos.z * 0.19 - uTime * 0.18) * 1.15;
        float warpZ = cos(vWorldPos.x * 0.29 - vWorldPos.z * 0.27 + uTime * 0.21) * 1.35
                    + sin(vWorldPos.x * 0.17 + vWorldPos.z * 0.14 - uTime * 0.15) * 1.10;
        float px = vWorldPos.x + warpX * 0.62;
        float pz = vWorldPos.z + warpZ * 0.54;

        float rippleA = sin(pz * 2.35 + px * 0.68 + uTime * (1.45 * spd) + sin(px * 0.46 - pz * 0.38 - uTime * 0.52) * 1.55);
        float rippleB = cos(pz * 3.85 - px * 1.12 - uTime * (1.95 * spd) + sin(px * 0.82 + pz * 0.54 + uTime * 0.44) * 1.25);
        float crossPatch = 0.5 + 0.5 * sin(px * 0.34 - pz * 0.41 + uTime * 0.32) * cos(px * 0.51 + pz * 0.33 - uTime * 0.27);
        float wave = clamp(0.48 + 0.26 * rippleA + 0.18 * rippleB + (crossPatch - 0.5) * 0.24, 0.0, 1.0);

        // 沿远岸溪桥与民居分布的暖黄灯影倒影带
        float wx = vWorldPos.x + rippleA * 0.26 + warpX * 0.16;
        float colRefl = 0.0;
        colRefl += exp(-pow((wx + 21.0) * 0.22, 2.0)) * 0.82;
        colRefl += exp(-pow((wx + 8.5)  * 0.26, 2.0)) * 0.92;
        colRefl += exp(-pow((wx - 2.2)  * 0.24, 2.0)) * 0.96;
        colRefl += exp(-pow((wx - 11.4) * 0.26, 2.0)) * 0.88;
        colRefl += exp(-pow((wx - 22.0) * 0.22, 2.0)) * 0.80;

        float shimmerLine = smoothstep(0.52, 0.94, wave) * colRefl;
        float horizonBand = exp(-pow((vUv.y - 0.36 + warpZ * 0.025) * 3.6, 2.0));
        float jadeGlint = smoothstep(0.64, 0.95, 0.5 + 0.5 * sin(px * 1.28 - uTime * 1.5 + pz * 2.15 + warpX * 0.4)) * horizonBand;

        vec3 col = mix(uWaterDeep, uSkyReflect, 0.28 + 0.38 * (1.0 - vUv.y));
        col += uWarmGlow * (shimmerLine * 0.72 + horizonBand * colRefl * 0.20) * uWarmStrength;
        col += uJadeGlow * jadeGlint * (0.22 + (1.0 - uWarmStrength) * 0.20);

        float alpha = distFade * sideFade * clamp(uOpacity * (0.50 + shimmerLine * 0.32 + horizonBand * 0.15), 0.0, 0.88);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));

  const farBandGeo = tracker.geo(new THREE.PlaneGeometry(94, 21, 1, 1));
  farBandGeo.rotateX(-Math.PI * 0.5);
  const farBand = new THREE.Mesh(farBandGeo, mat);
  farBand.position.set(0, -0.43, -24.5);

  // 主清溪东西极远端延伸水波反射光带（与主清溪 y = -0.42, z = 6.3 顺滑衔接）
  const wingGeo = tracker.geo(new THREE.PlaneGeometry(24, 6.5, 1, 1));
  wingGeo.rotateX(-Math.PI * 0.5);
  const westWing = new THREE.Mesh(wingGeo, mat);
  westWing.position.set(-34.0, -0.405, 6.3);
  const eastWing = new THREE.Mesh(wingGeo, mat);
  eastWing.position.set(34.0, -0.405, 6.3);

  const grp = new THREE.Group();
  grp.add(farBand, westWing, eastWing);
  return { group: grp, material: mat };
}

/**
 * 澄岚镇远景增强入口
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
  group.name = 'chenglan_town_far_layer';

  const rng = makeSeededRng(20260802);

  /* ==========================================================================
   * 1. 可逆掩隐原场景 z <= -24 处的 48 座低模 6 边圆锥占位远山
   *    （严格按几何特征精确匹配，绝不触碰中景民居/木桥/出口/交互，dispose 100% 恢复）
   * ========================================================================== */
  const maskedFarCones = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const children = built.group.children;
    for (let i = 0; i < children.length; i++) {
      const obj = children[i];
      if (!obj || !obj.isMesh || !obj.geometry) continue;
      const isOldFarCone =
        obj.geometry.type === 'ConeGeometry' &&
        obj.geometry.parameters &&
        obj.geometry.parameters.radius >= 9 &&
        obj.position &&
        obj.position.z <= -24;
      const isFarMountainBand =
        (obj.userData && obj.userData.isFarMountainPlaceholder) ||
        (obj.geometry.type === 'PlaneGeometry' &&
          obj.geometry.parameters &&
          obj.geometry.parameters.width >= 100 &&
          obj.position &&
          obj.position.z <= -24);
      if (isOldFarCone || isFarMountainBand) {
        maskedFarCones.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  /* ==========================================================================
   * 2. 高清手绘全景弧幕（assets/world3d/backdrops/chenglan_town_far.webp）
   *    基准：z = -39.5, curveRadius = 60（共享同心弧心 ARC_CENTER_Z = +20.5）
   *    y = 3.6, height = 36 → 地平水岸线（v ≈ 0.395）对齐澄岚水面与石街，
   *    澄岚溪街桥巷、远岸飞檐与苍翠暮山在两岸屋脊与柳冠之间清晰、明朗展现
   * ========================================================================== */
  const ARC_CENTER_Z = 20.5;
  const backdropPivot = new THREE.Group();
  backdropPivot.position.set(0, 6.1, -39.5);

  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/chenglan_town_far.webp',
    fallbackType: 'town',
    width: 102,
    height: 36,
    curveRadius: ARC_CENTER_Z - (-39.5),
    fog: false,
    opacity: 0.99,
    tint: 0xfff8ee,
    edgeFade: true,
    emissiveMap: null,
    emissiveIntensity: 0.78,
    parallax: 0.12,
    segsX: 40,
    segsY: 6,
    depthWrite: false,
  });
  backdropPivot.add(backdrop);
  group.add(backdropPivot);

  /* ==========================================================================
   * 3. 暮色高空柔光云带（2 层同心弧幕 GLSL，高悬于天际绝不遮蔽远景桥巷）
   * ========================================================================== */
  const cloudTexA = createDuskCloudBandTex(THREE, tracker, 613);
  const cloudTexB = createDuskCloudBandTex(THREE, tracker, 947);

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
        uTint: { value: new THREE.Color(0xfff6ea) },
        uGlowTint: { value: new THREE.Color(0xffc98e) },
        uGlowMix: { value: 0.52 },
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
          float vertFade = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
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
      zPos: -36.4,
      yPos: 18.8,
      width: 96,
      height: 10.6,
      tex: cloudTexA,
      repeatX: 1.5,
      speed: 0.0052,
      baseOpacity: 0.34,
    }));
  }
  if (cloudTexB) {
    cloudBands.push(buildCloudBand({
      zPos: -34.8,
      yPos: 14.8,
      width: 90,
      height: 8.2,
      tex: cloudTexB,
      repeatX: 1.8,
      speed: 0.0078,
      baseOpacity: 0.26,
    }));
  }

  /* ==========================================================================
   * 4. 温润青黛水汽薄岚山影同心弧带（2 层低位轻透薄雾，克制透明绝不遮暗全景主体！）
   * ========================================================================== */
  const ridgeConfigs = [
    {
      zPos: -35.8,
      yPos: 1.85,
      width: 92,
      height: 5.6,
      baseOpacity: 0.10,
      parallaxFactor: 0.20,
      dayHex: 0xc2dce2,
      duskHex: 0xb8a6b2,
      nightHex: 0x2c4260,
      texOpts: {
        seed: 419,
        baseYRatio: 0.72,
        ridgeAmp: 0.18,
        ridgeColor: '#4e6f82',
        mistColor: '#cbe0e4',
        rimColor: '#f8d8b2',
        mistOpacity: 0.42,
        eaveHints: false,
        peaks: [
          { u: 0.12, w: 0.11, h: 0.44 },
          { u: 0.88, w: 0.11, h: 0.42 },
        ],
      },
    },
    {
      zPos: -31.5,
      yPos: 1.15,
      width: 84,
      height: 4.2,
      baseOpacity: 0.07,
      parallaxFactor: 0.12,
      dayHex: 0xd0e4e6,
      duskHex: 0xc4aba4,
      nightHex: 0x243852,
      texOpts: {
        seed: 733,
        baseYRatio: 0.78,
        ridgeAmp: 0.12,
        ridgeColor: '#567484',
        mistColor: '#d8e8ea',
        rimColor: '#fce0bc',
        mistOpacity: 0.46,
        eaveHints: false,
        peaks: [
          { u: 0.14, w: 0.12, h: 0.28 },
          { u: 0.86, w: 0.12, h: 0.28 },
        ],
      },
    },
  ];

  const mistRidges = [];
  for (let i = 0; i < ridgeConfigs.length; i++) {
    const rc = ridgeConfigs[i];
    const tex = createQingdaiMistRidgeTex(THREE, tracker, rc.texOpts);
    if (!tex) continue;
    const geo = createConcentricArcGeo(THREE, tracker, rc.width, rc.height, ARC_CENTER_Z - rc.zPos, 32, 2);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(rc.duskHex),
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
      phase: i * 2.1,
    });
  }

  /* ==========================================================================
   * 5. 远岸溪桥万家暖黄灯火星点（GLSL Shader）+ 远溪延伸水波灯影反射光带
   * ========================================================================== */
  const lanternStars = createDistantLanternStars(THREE, tracker, rng);
  group.add(lanternStars.points);

  const farCreek = createFarCreekReflections(THREE, tracker);
  group.add(farCreek.group);

  // 远巷暮色水汽微光尘（温暖杏金低透明柔晕，告别死白星点）
  const farMistMotes = H.createSunbeamDustMotes(tracker, {
    count: 48,
    width: 34.0,
    height: 7.0,
    depth: 8.5,
    colors: [0xf0be72, 0xe4a454, 0xf2cf8a, 0x9ecdb8],
    size: 9,
    opacity: 0.26,
    speed: 0.22,
    seed: 801,
  });
  farMistMotes.position.set(0, 5.4, -15.8);
  group.add(farMistMotes);

  /* ==========================================================================
   * 6. 实时动态循环 update(dt, elapsed, env)（零每帧 GC）
   * ========================================================================== */
  const camCfg = (sceneMeta && sceneMeta.camera) || {};
  const camMinX = Number.isFinite(camCfg.minX) ? camCfg.minX : -14.5;
  const camMaxX = Number.isFinite(camCfg.maxX) ? camCfg.maxX : 14.5;
  let smoothCamX = 0;
  let hasInitCam = false;

  // 预分配复用色值（杜绝 update 热路径创建新对象）
  const cDayBackdrop = new THREE.Color(0xfffaf2);
  const cDuskBackdrop = new THREE.Color(0xfff0dc);
  const cNightBackdrop = new THREE.Color(0x526b96);
  const cFogDay = new THREE.Color(0xdce9e6);
  const cFogDusk = new THREE.Color(0xd4a48c);
  const cFogNight = new THREE.Color(0x233858);
  const cFlash = new THREE.Color(0xe6f2ff);

  const cCloudDay = new THREE.Color(0xfffaf2);
  const cCloudDusk = new THREE.Color(0xf2d9c6);
  const cCloudNight = new THREE.Color(0x506a94);
  const cCloudGlowDay = new THREE.Color(0xfff1d6);
  const cCloudGlowDusk = new THREE.Color(0xffbe7c);
  const cCloudGlowNight = new THREE.Color(0x7ea2d4);

  const cWaterDeepDay = new THREE.Color(0x094446);
  const cWaterDeepDusk = new THREE.Color(0x062d30);
  const cWaterDeepNight = new THREE.Color(0x031a22);
  const cSkyReflDay = new THREE.Color(0x2c6674);
  const cSkyReflDusk = new THREE.Color(0x224b58);
  const cSkyReflNight = new THREE.Color(0x122b3a);

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();

  function update(dt, elapsed, env) {
    const e = env || {};
    const dusk = THREE.MathUtils.clamp(e.duskFactor || 0, 0, 1);
    const night = THREE.MathUtils.clamp(e.nightFactor || 0, 0, 1);
    const sun = THREE.MathUtils.clamp(e.sunFactor || 0, 0, 1);
    const fog = THREE.MathUtils.clamp(e.fogDensity || 0, 0, 1);
    const wind = Math.max(0, e.windStrength ?? 0.30);
    const rain = THREE.MathUtils.clamp(e.rainIntensity || 0, 0, 1);
    const lightning = THREE.MathUtils.clamp(e.lightningFlash || 0, 0, 1);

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

    // 1. 澄岚全景弧幕同步视差与明朗温润昼夜色彩（严保清晰通透、绝不发灰偏暗）
    backdropPivot.position.x = smoothCamX * 0.26;
    if (typeof backdrop.update === 'function') {
      backdrop.update(elapsed, e, smoothCamX);
    }
    if (backdrop.material) {
      tmpColA.copy(cDayBackdrop);
      if (dusk > 0.01) tmpColA.lerp(cDuskBackdrop, dusk * 0.72);
      if (night > 0.01) tmpColA.lerp(cNightBackdrop, night * 0.82);

      tmpColB.copy(cFogDay);
      if (dusk > 0.01) tmpColB.lerp(cFogDusk, dusk * 0.82);
      if (night > 0.01) tmpColB.lerp(cFogNight, night * 0.88);

      const hazeMix = Math.min(0.34, fog * 0.28 + rain * 0.06);
      tmpColA.lerp(tmpColB, hazeMix);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.42);

      backdrop.material.color.copy(tmpColA);
      backdrop.material.emissive.copy(tmpColA);

      const dayLit = 0.78 + sun * 0.10;
      const duskLit = 0.76;
      const nightLit = 0.38;
      let emit = THREE.MathUtils.lerp(dayLit, duskLit, dusk);
      emit = THREE.MathUtils.lerp(emit, nightLit, night);
      emit *= (1.0 - fog * 0.12);
      backdrop.material.emissiveIntensity = emit + lightning * 0.45;
    }

    // 2. 暮色柔光云带缓行
    tmpColA.copy(cCloudDay);
    if (dusk > 0.01) tmpColA.lerp(cCloudDusk, dusk * 0.78);
    if (night > 0.01) tmpColA.lerp(cCloudNight, night * 0.84);
    if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.50);

    tmpColB.copy(cCloudGlowDay);
    if (dusk > 0.01) tmpColB.lerp(cCloudGlowDusk, dusk * 0.86);
    if (night > 0.01) tmpColB.lerp(cCloudGlowNight, night * 0.80);

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.25);
    for (let i = 0; i < cloudBands.length; i++) {
      const cb = cloudBands[i];
      cb.offset = (cb.offset + safeDt * cb.speed * (0.68 + wind * 1.35)) % 1.0;
      cb.mat.uniforms.uOffset.value = cb.offset;
      cb.mat.uniforms.uTint.value.copy(tmpColA);
      cb.mat.uniforms.uGlowTint.value.copy(tmpColB);
      cb.mat.uniforms.uGlowMix.value = 0.30 + dusk * 0.54 + (1 - night) * 0.10;
      cb.mat.uniforms.uOpacity.value = Math.min(
        0.58,
        cb.baseOpacity * (0.88 + fog * 0.26 + rain * 0.16) * (1 - night * 0.26) + lightning * 0.16
      );
      cb.mesh.position.x = smoothCamX * (0.22 - i * 0.04);
    }

    // 3. 青黛水汽薄岚山影（克制透明，烘托空气透视而不遮暗全景桥巷）
    for (let i = 0; i < mistRidges.length; i++) {
      const mr = mistRidges[i];
      tmpColA.copy(mr.dayCol);
      if (dusk > 0.01) tmpColA.lerp(mr.duskCol, dusk * 0.84);
      if (night > 0.01) tmpColA.lerp(mr.nightCol, night * 0.88);
      if (lightning > 0.01) tmpColA.lerp(cFlash, lightning * 0.34);
      mr.mat.color.copy(tmpColA);

      const breathe = 0.94 + 0.06 * Math.sin(elapsed * 0.36 + mr.phase);
      mr.mat.opacity = Math.min(0.42, mr.baseOpacity * (0.86 + fog * 0.62 + rain * 0.18) * breathe);
      mr.mesh.position.x = smoothCamX * mr.parallaxFactor + Math.sin(elapsed * 0.14 + mr.phase) * 0.40;
      mr.mesh.position.y = mr.baseY + Math.cos(elapsed * 0.20 + mr.phase) * 0.06;
    }

    // 4. 远岸溪桥暖黄灯火星点闪烁
    lanternStars.material.uniforms.uTime.value = elapsed;
    const starGlow = (0.22 + dusk * 0.72 + night * 0.98) * (1.0 - fog * 0.38);
    lanternStars.material.uniforms.uIntensity.value = THREE.MathUtils.clamp(starGlow, 0.14, 1.22);

    // 5. 远溪延伸水波与灯影反射带
    const uCreek = farCreek.material.uniforms;
    uCreek.uTime.value = elapsed;
    uCreek.uWind.value = wind;
    uCreek.uWarmStrength.value = THREE.MathUtils.clamp(0.24 + dusk * 0.56 + night * 0.72, 0.18, 0.96);

    tmpColA.copy(cWaterDeepDay);
    if (dusk > 0.01) tmpColA.lerp(cWaterDeepDusk, dusk * 0.84);
    if (night > 0.01) tmpColA.lerp(cWaterDeepNight, night * 0.90);
    uCreek.uWaterDeep.value.copy(tmpColA);

    tmpColB.copy(cSkyReflDay);
    if (dusk > 0.01) tmpColB.lerp(cSkyReflDusk, dusk * 0.84);
    if (night > 0.01) tmpColB.lerp(cSkyReflNight, night * 0.90);
    if (lightning > 0.01) tmpColB.lerp(cFlash, lightning * 0.58);
    uCreek.uSkyReflect.value.copy(tmpColB);
    uCreek.uOpacity.value = THREE.MathUtils.clamp(0.78 - fog * 0.20, 0.42, 0.86);

    // 6. 远巷暮色微光尘
    farMistMotes.update(safeDt, elapsed, e);
  }

  function dispose() {
    for (let i = 0; i < maskedFarCones.length; i++) {
      try {
        maskedFarCones[i].obj.visible = maskedFarCones[i].prevVisible;
      } catch (_) {}
    }
    maskedFarCones.length = 0;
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
 * js/world3d/layers/chenglan_town/near.js
 * 澄岚镇 · 草叶船溪街（chenglan_town）— 前景框景、中景建筑解积木化与湿石水镜层（R2 + R3 + R4 + R7）
 *
 * 严格遵循零 import、只增不减、零新增 PointLight、不挡四机位中心视锥、热循环零 GC 铁律：
 *   - R2 电影级前景框景（z > walkBounds.maxZ + 0.6 = 3.4）：
 *     * 左右青石雕花小桥拱角与水岸石栏柱（H.createExtrudedGothicArch + 扎入水底 y = -1.15 石墩）
 *     * 北溪岸低矮木石栏杆与南岸外侧石桩（InstancedMesh 合批，留空中央木桥与放船石埠）
 *     * 左右上方斜探入镜的手绘青柳丝枝与秋枫垂藤（TubeGeometry + H.createLayeredFoliageCluster canopy/vine）
 *   - R3 中景溪街立面与湿石木桥解积木化：
 *     * 公会/杂货铺/霁馆斜角青石木雕门窗拱框（H.createExtrudedGothicArch + worldTex.bumps/roughness PBR）
 *     * 檐下樟木雕花檐托（InstancedMesh）+ 木桥水下石墩/桥腹雕木拱肋/湿润青石防滑踏阶刻边
 *     * 屋檐与桥头蓝染布幔、暖金町市招幌与节庆垂旗（H.createDrapedFabricBanner）
 *     * 水际湿石浸润带 + 可逆替换原场景 28 块低模十二面体岸石青苔为柔和有机青苔带
 *   - R4 4 处高反光有机溪雾水渍/湿石倒影洼（H.createWetPuddleMirror，y = 0.026 严避 Z-fighting 与出口通行线）
 *     + 全场景所有柱脚/桥墩/灯柱/摊架/古井/花箱接触阴影贴花（y = 0.020 高于 mainStreet 顶面 0.010）
 *   - R7 4 道暮色暖金水汽丁达尔微光尘（H.createSunbeamDustMotes）与风摆呼吸动画
 */

function enhanceNear(THREE, ctx, built) {
  const { H, worldTex, meta } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_town_near_layer';

  const walkBounds = (meta && meta.walkBounds) || { minX: -20, maxX: 20, minZ: -2.5, maxZ: 2.8 };
  const fgEdgeZ = walkBounds.maxZ + 0.64; // 3.44（紧贴北溪岸压顶石外缘，严格位于可行走区外）

  // 安全纹理克隆工具（仅注册至 tracker，绝不修改或误销毁 worldTex 共享贴图）
  function cloneNearTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }
  function scaleBoxUvsNear(geo, sx, sy, sz, tileU = 1.6, tileV = 1.2) {
    const uv = geo.attributes.uv;
    const norm = geo.attributes.normal;
    if (!uv || !norm) return geo;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      const u = uv.getX(i);
      const v = uv.getY(i);
      if (ny > 0.5) uv.setXY(i, u * (sx / tileU), v * (sz / tileV));
      else if (nx > 0.5) uv.setXY(i, u * (sz / tileU), v * (sy / tileV));
      else uv.setXY(i, u * (sx / tileU), v * (sy / tileV));
    }
    uv.needsUpdate = true;
    return geo;
  }

  // 共享 PBR 凹凸、法线与粗糙度贴图（严禁直接将原共享贴图放入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const normAshlar = (worldTex && worldTex.normals && worldTex.normals.ashlar) || null;
  const bumpWalnut = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const roughWalnut = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const bumpCobble = (worldTex && worldTex.bumps && worldTex.bumps.cobble) || null;
  const roughCobble = (worldTex && worldTex.roughness && worldTex.roughness.cobble) || null;
  const normCobble = (worldTex && worldTex.normals && worldTex.normals.cobble) || null;

  const porcelainStoneMap = worldTex && typeof worldTex.stoneWall === 'function' ? cloneNearTex(worldTex.stoneWall('porcelain'), 1, 1) : null;
  const warmStoneMap = worldTex && typeof worldTex.stoneWall === 'function' ? cloneNearTex(worldTex.stoneWall('warm'), 1, 1) : null;
  const darkStoneMap = worldTex && typeof worldTex.stoneWall === 'function' ? cloneNearTex(worldTex.stoneWall('dark'), 1, 1) : null;
  const ashlarNorm1 = cloneNearTex(normAshlar, 1, 1);
  const ashlarRough1 = cloneNearTex(roughAshlar, 1, 1);
  const cobbleNorm1 = cloneNearTex(normCobble || normAshlar, 1, 1);
  const cobbleRough1 = cloneNearTex(roughCobble || roughAshlar, 1, 1);

  // P1-4：温润江南西幻灰岩/湿石驳岸全通道 PBR 材质（哑光粗粒干石 0.76–0.94 vs 湿石驳岸 0.48–0.68，彻底告别纯色灰塑料！）
  const bluestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2cbd4,
    ...(porcelainStoneMap ? { map: porcelainStoneMap } : {}),
    ...(ashlarNorm1 ? { normalMap: ashlarNorm1, normalScale: new THREE.Vector2(0.94, 0.94) } : { bumpMap: bumpAshlar, bumpScale: 0.030 }),
    roughnessMap: ashlarRough1 || roughAshlar,
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));

  const wetStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xa7b3bc,
    ...(darkStoneMap ? { map: darkStoneMap } : {}),
    ...(ashlarNorm1 ? { normalMap: ashlarNorm1, normalScale: new THREE.Vector2(1.04, 1.04) } : { bumpMap: bumpCobble || bumpAshlar, bumpScale: 0.036 }),
    roughnessMap: cobbleRough1 || roughCobble || roughAshlar,
    roughness: 0.68,
    metalness: 0.05,
    envMapIntensity: 0.34,
  }));

  // 挂接 3A 物理毛细湿岸着色器至木桥墩石基、墩帽与下水石阶刻边（高处护栏柱础 y>=0.19 自动保持干爽）
  if (typeof H.applyWetShoreShader === 'function') {
    const nearWetOpts = {
      waterY: -0.42,
      above: 0.42,
      below: 0.28,
      darken: 0.46,
      wetRoughness: 0.16,
      mossColor: 0x26443d,
      mossStrength: 0.22,
      noiseAmp: 0.085,
      noiseFreq: 0.72,
    };
    H.applyWetShoreShader(wetStoneMat, Object.assign({ cacheTag: 'chenglan_near_pier' }, nearWetOpts));
    H.applyWetShoreShader(bluestoneMat, Object.assign({ cacheTag: 'chenglan_near_cap' }, nearWetOpts));
  }

  const camphorTimberMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4a2f1e,
    bumpMap: bumpWalnut,
    bumpScale: 0.022,
    roughnessMap: roughWalnut,
    roughness: 0.74,
    metalness: 0.04,
  }));

  const warmCedarMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x764f33,
    bumpMap: bumpWalnut,
    bumpScale: 0.018,
    roughnessMap: roughWalnut,
    roughness: 0.72,
    metalness: 0.04,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcb464,
    roughness: 0.30,
    metalness: 0.84,
  }));

  const willowBarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b291d,
    bumpMap: bumpWalnut,
    bumpScale: 0.026,
    roughness: 0.88,
    metalness: 0.02,
  }));

  const warmLimestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xddd1be,
    ...(warmStoneMap ? { map: warmStoneMap } : {}),
    ...(ashlarNorm1 ? { normalMap: ashlarNorm1, normalScale: new THREE.Vector2(0.92, 0.92) } : { bumpMap: bumpAshlar, bumpScale: 0.030 }),
    roughnessMap: ashlarRough1 || roughAshlar,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));

  const deepStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2b5a2,
    ...(warmStoneMap ? { map: warmStoneMap } : {}),
    ...(ashlarNorm1 ? { normalMap: ashlarNorm1, normalScale: new THREE.Vector2(0.98, 0.98) } : { bumpMap: bumpAshlar, bumpScale: 0.034 }),
    roughnessMap: ashlarRough1 || roughAshlar,
    roughness: 0.96,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));

  const mortarShadowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x221f1b,
    roughness: 0.98,
    metalness: 0.01,
  }));

  // 可逆掩隐原场景 28 块低模粗糙十二面体青苔（mossInst: detail=0 DodecahedronGeometry），交由精细水际苔带与柔和苔枕替换
  const maskedCrudeObjects = [];
  if (built && built.group && Array.isArray(built.group.children)) {
    const ch = built.group.children;
    for (let i = 0; i < ch.length; i++) {
      const obj = ch[i];
      if (
        obj &&
        obj.isInstancedMesh &&
        obj.count === 28 &&
        obj.geometry &&
        obj.geometry.type === 'DodecahedronGeometry' &&
        obj.geometry.parameters &&
        obj.geometry.parameters.detail === 0
      ) {
        maskedCrudeObjects.push({ obj, prevVisible: obj.visible });
        obj.visible = false;
      }
    }
  }

  const foliageAnimators = [];
  const boughSwayers = [];
  const bannerAnimators = [];
  const puddleEntries = [];
  const dustAnimators = [];
  const archAnimators = [];

  const tmpObj = new THREE.Object3D();
  function buildInstanced(geo, mat, list, applyFn) {
    if (!list.length) return null;
    const inst = new THREE.InstancedMesh(tracker.geo(geo), mat, list.length);
    for (let i = 0; i < list.length; i++) {
      tmpObj.position.set(0, 0, 0);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.scale.set(1, 1, 1);
      applyFn(tmpObj, list[i]);
      tmpObj.updateMatrix();
      inst.setMatrixAt(i, tmpObj.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    return inst;
  }

  /* ==========================================================================
   * 【R2】统一滨水驳岸矮木栏杆（严禁前景白石半拱门挡船、严禁四套资产叠穿！）
   *   - 唯一干净的樟木矮护栏精准坐落北岸倒角花岗石压顶中线（z = 3.14, y = 0.19），
   *     总高仅 0.74m（扶手顶 y = 0.90），通透露出清溪、泊岸帆船与漂流草叶小船！
   *   - 南岸保持整洁条石压顶 + 自然垂柳水草，零阻挡前景视野的石墩或孤立石拱！
   * ========================================================================== */
  const railZ = 3.14; // 精准居中于北岸花岗石压顶 capL / capR 中线
  const railBaseY = 0.19; // 北岸压顶石顶面高程
  const northRailBays = [
    [-18.5, -15.35],
    [-13.05, -8.35],
    [-6.35, -2.75],
    [4.25, 7.40],
    [9.50, 13.65],
    [15.85, 17.8],
  ];

  const railBeamList = [];
  const railPostList = [];
  const railCollarList = [];
  const railSpindleList = [];

  for (let b = 0; b < northRailBays.length; b++) {
    const [x0, x1] = northRailBays[b];
    const len = x1 - x0;
    const mid = (x0 + x1) * 0.5;

    // 倒角樟木顶扶手 + 细下横枨（通透低矮，完整露出水面与浮舟）
    railBeamList.push({ x: mid, y: railBaseY + 0.67, z: railZ, sx: len + 0.12, sy: 0.072, sz: 0.115 });
    railBeamList.push({ x: mid, y: railBaseY + 0.16, z: railZ, sx: len, sy: 0.048, sz: 0.072 });

    // 均匀分节樟木立柱 + 矮青石柱础（每 2.4m 一柱，清爽利落）
    const spans = Math.max(1, Math.round(len / 2.45));
    for (let s = 0; s <= spans; s++) {
      const px = x0 + (s / spans) * len;
      railPostList.push({ x: px, y: railBaseY + 0.36, z: railZ });
      railCollarList.push({ x: px, y: railBaseY + 0.06, z: railZ });
    }

    // 细雅竖木棂条（严密咬合在上下横枨之间，绝不刺穿顶扶手！）
    const count = Math.max(4, Math.round(len / 0.42));
    const step = (len - 0.28) / Math.max(1, count - 1);
    for (let i = 0; i < count; i++) {
      const px = x0 + 0.14 + i * step;
      railSpindleList.push({ x: px, y: railBaseY + 0.415, z: railZ });
    }
  }

  // Ultra-3A 精雕北岸护栏：斜面倒角石柱础 + 雕花木柱帽 + 香槟鎏金黄铜顶珠（全走 InstancedMesh 零额外 DrawCall！）
  const railPlinthGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.118, 0.045),
    new THREE.Vector2(0.102, 0.078),
    new THREE.Vector2(0.088, 0.135),
    new THREE.Vector2(0.002, 0.145),
  ], 8);
  railPlinthGeo.rotateY(Math.PI / 8);
  const railCapGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.096, 0.025),
    new THREE.Vector2(0.072, 0.055),
    new THREE.Vector2(0.002, 0.068),
  ], 8);
  railCapGeo.rotateY(Math.PI / 8);
  const railFinialGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.024, 0.018),
    new THREE.Vector2(0.040, 0.044),
    new THREE.Vector2(0.034, 0.068),
    new THREE.Vector2(0.002, 0.088),
  ], 10);

  buildInstanced(new THREE.BoxGeometry(1, 1, 1), camphorTimberMat, railBeamList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.BoxGeometry(0.12, 0.72, 0.12), camphorTimberMat, railPostList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(railPlinthGeo, bluestoneMat, railCollarList, (o, it) => {
    o.position.set(it.x, it.y - 0.06, it.z);
  });
  buildInstanced(railCapGeo, camphorTimberMat, railPostList, (o, it) => {
    o.position.set(it.x, it.y + 0.36, it.z);
  });
  buildInstanced(railFinialGeo, brassMat, railPostList, (o, it) => {
    o.position.set(it.x, it.y + 0.425, it.z);
  });
  buildInstanced(new THREE.BoxGeometry(0.042, 0.46, 0.042), warmCedarMat, railSpindleList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });

  // 3. 上方左右角柔垂入镜的手绘青柳丝枝与秋枫垂藤（TubeGeometry + H.createLayeredFoliageCluster）
  //    根部位于 z = 10.45, y = 7.25, |x| = 7.45，轻探入 hero 左右上角，100% 避开 near/props/far 主视野
  function addOverhangingWillowMapleCorner({
    rootX,
    rootY,
    rootZ,
    dirSign,
    canopyStyleA,
    canopyStyleB,
    vineStyleA,
    vineStyleB,
    seedBase,
    reach = 3.15,
    vineScaleY = 1.0,
  }) {
    const pivot = new THREE.Group();
    pivot.position.set(rootX, rootY, rootZ);

    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.42, 0.22),
      new THREE.Vector3(dirSign * reach * 0.36, 0.10, 0.02),
      new THREE.Vector3(dirSign * reach * 0.72, -0.24, -0.18),
      new THREE.Vector3(dirSign * reach, -0.46, -0.32),
    ]);
    pivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainCurve, 14, 0.085, 7, false)), willowBarkMat));

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dirSign * reach * 0.34, 0.06, 0.0),
      new THREE.Vector3(dirSign * reach * 0.64, -0.56, -0.34),
      new THREE.Vector3(dirSign * reach * 0.88, -0.86, -0.48),
    ]);
    pivot.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subCurve, 10, 0.05, 6, false)), willowBarkMat));

    const canopyA = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleA,
      width: 2.75,
      height: 1.78,
      depth: 1.55,
      layers: 8,
      color: canopyStyleA === 'birch' ? 0xe4f7d8 : (canopyStyleA === 'mapleRed' ? 0xffa088 : 0xffebd6),
      swayAmp: 0.062,
      seed: seedBase + 1,
      withShadow: false,
    });
    canopyA.position.set(dirSign * reach * 0.82, -0.22, -0.22);
    pivot.add(canopyA);
    foliageAnimators.push(canopyA);

    const canopyB = H.createLayeredFoliageCluster(tracker, {
      variant: 'canopy',
      style: canopyStyleB,
      width: 2.10,
      height: 1.42,
      depth: 1.32,
      layers: 7,
      color: canopyStyleB === 'mapleRed' ? 0xff9a82 : 0xdcf4d2,
      swayAmp: 0.068,
      seed: seedBase + 2,
      withShadow: false,
    });
    canopyB.position.set(dirSign * reach * 0.48, -0.62, -0.40);
    pivot.add(canopyB);
    foliageAnimators.push(canopyB);

    // 轻盈垂柳藤丝（柔垂画幅上角，随暮风摇曳）
    const vineA = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyleA,
      width: 1.52,
      height: 2.25 * vineScaleY,
      depth: 0.48,
      layers: 6,
      color: 0xdcf6d4,
      swayAmp: 0.078,
      seed: seedBase + 3,
      withShadow: false,
    });
    vineA.position.set(dirSign * reach * 0.90, -0.20, -0.32);
    pivot.add(vineA);
    foliageAnimators.push(vineA);

    const vineB = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: vineStyleB,
      width: 1.24,
      height: 1.92 * vineScaleY,
      depth: 0.40,
      layers: 5,
      color: 0xe6f2d8,
      swayAmp: 0.072,
      seed: seedBase + 4,
      withShadow: false,
    });
    vineB.position.set(dirSign * reach * 0.56, -0.58, -0.46);
    pivot.add(vineB);
    foliageAnimators.push(vineB);

    group.add(pivot);
    boughSwayers.push({ pivot, seed: seedBase * 0.71, dirSign });
  }

  // 主画面左上角轻柔垂枝框景（经 FOV 35.5° 与 39° 双视锥校准：绯红秋枫 + 冰紫垂藤于左上角自然垂露，根部严格藏于视锥外绝不露断根、不遮挡中央公会/木桥/主角！）
  addOverhangingWillowMapleCorner({
    rootX: -6.55,
    rootY: 5.95,
    rootZ: 7.45,
    dirSign: 1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'birch',
    vineStyleA: 'wisteria',
    vineStyleB: 'ivy',
    seedBase: 811,
    reach: 3.55,
    vineScaleY: 0.58,
  });
  addOverhangingWillowMapleCorner({
    rootX: 7.95,
    rootY: 6.95,
    rootZ: 6.25,
    dirSign: -1,
    canopyStyleA: 'wisteria',
    canopyStyleB: 'mapleRed',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 911,
    reach: 2.38,
  });

  // 街区东西端远翼垂柳入镜角
  addOverhangingWillowMapleCorner({
    rootX: -23.4,
    rootY: 7.45,
    rootZ: 9.85,
    dirSign: 1,
    canopyStyleA: 'birch',
    canopyStyleB: 'oak',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 1011,
    reach: 2.45,
  });
  addOverhangingWillowMapleCorner({
    rootX: 23.6,
    rootY: 7.45,
    rootZ: 9.85,
    dirSign: -1,
    canopyStyleA: 'oak',
    canopyStyleB: 'mapleRed',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 1111,
    reach: 2.45,
  });

  /* ==========================================================================
   * 【R3】中景溪街立面、木桥桥腹与湿石阶解积木化
   * ========================================================================== */

  // 1. 杂货铺门窗与霁馆巷口精雕斜角石拱门窗框（公会门窗改由下方单一楔形拱石分段承接，100% 消灭拱窗双层套娃！）
  const facadeArches = [
    // (a) 澄岚杂货铺底层三连精雕石拱套（拱顶严格收于 y <= 2.62，彻底避让二楼窗台 y=2.98、托木与百叶窗，零穿模！）
    {
      x: -10.80, y: 0.02, z: -3.76, ry: 0,
      opts: { width: 1.48, height: 2.46, frameWidth: 0.14, depth: 0.22, springRatio: 0.64, tracery: false, pillarBases: true, color: 0xc2b6a4, accentColor: 0xdcb464 },
    },
    {
      x: -12.65, y: 0.02, z: -3.76, ry: 0,
      opts: { width: 1.38, height: 2.60, frameWidth: 0.14, depth: 0.20, springRatio: 0.78, tracery: false, pillarBases: false, color: 0xd2c6b4, accentColor: 0xdcb464 },
    },
    {
      x: -8.95, y: 0.02, z: -3.76, ry: 0,
      opts: { width: 1.38, height: 2.60, frameWidth: 0.14, depth: 0.20, springRatio: 0.78, tracery: false, pillarBases: false, color: 0xd2c6b4, accentColor: 0xdcb464 },
    },
    // (e) 霁馆木栅竹巷门楼石木券门（精准收于「霁馆」竹韵木匾 y = 3.15 下沿）
    {
      x: 14.8, y: 0.02, z: -4.58, ry: 0,
      opts: { width: 2.34, height: 2.74, frameWidth: 0.20, depth: 0.28, springRatio: 0.64, tracery: false, pillarBases: true, color: 0xc6beb2, accentColor: 0x93c5fd },
    },
  ];

  for (let i = 0; i < facadeArches.length; i++) {
    const fa = facadeArches[i];
    const archObj = H.createExtrudedGothicArch(tracker, fa.opts);
    archObj.position.set(fa.x, fa.y, fa.z);
    if (fa.ry) archObj.rotation.y = fa.ry;
    group.add(archObj);
    if (typeof archObj.update === 'function') archAnimators.push(archObj);
  }

  // 1b. 为公会主石拱门与二楼三扇拱窗加装真实 3D 楔形拱石分段（Voussoirs + 梯形拱心石 + 深灰石缝）
  function addSegmentedArchVoussoirs(cx, baseY, cz, innerHalfW, springY, apexY, count = 11, stoneDepth = 0.28, blockThick = 0.24) {
    const vg = new THREE.Group();
    vg.position.set(cx, baseY, cz);
    const midIdx = Math.floor(count / 2);
    const rise = Math.max(0.35, apexY - springY);
    const radX = innerHalfW + blockThick * 0.56;
    const radY = rise + blockThick * 0.30;

    // 拱门两侧垂直块石门柱分段（交替长短块石）
    const jambRows = Math.max(3, Math.floor((springY - 0.16) / 0.34));
    const rowH = (springY - 0.16) / jambRows;
    for (const side of [-1, 1]) {
      for (let r = 0; r < jambRows; r++) {
        const bw = r % 2 === 0 ? blockThick * 1.18 : blockThick * 0.96;
        const jStone = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(bw, rowH - 0.022, stoneDepth)),
          r % 2 === 0 ? warmLimestoneMat : deepStoneMat
        );
        jStone.position.set(side * (innerHalfW + bw * 0.5), 0.16 + (r + 0.5) * rowH, 0.04);
        jStone.castShadow = true;
        jStone.receiveShadow = true;
        vg.add(jStone);
      }
    }

    // 放射状楔形拱石分段（带微错层厚薄与突出拱心石 Keystone）
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const ang = Math.PI * (1.0 - t); // 左(PI) -> 顶(PI/2) -> 右(0)
      const px = Math.cos(ang) * radX;
      const py = springY + Math.sin(ang) * radY;
      const isKey = i === midIdx;

      const vW = (Math.PI * radX / count) * (isKey ? 1.14 : 0.88);
      const vH = isKey ? blockThick * 1.34 : blockThick * (i % 2 === 0 ? 1.06 : 0.94);
      const vD = isKey ? stoneDepth + 0.09 : stoneDepth + (i % 2 === 0 ? 0.035 : 0.01);

      // 真实梯形楔块截面
      const topW = vW * (isKey ? 0.64 : 0.58);
      const botW = vW * 0.42;
      const wShape = new THREE.Shape();
      wShape.moveTo(-botW, -vH * 0.5);
      wShape.lineTo(botW, -vH * 0.5);
      wShape.lineTo(topW, vH * 0.5);
      wShape.lineTo(-topW, vH * 0.5);
      wShape.closePath();
      const wGeo = tracker.geo(new THREE.ExtrudeGeometry(wShape, {
        depth: vD,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 2,
      }));
      wGeo.translate(0, 0, -vD * 0.5);

      const vMesh = new THREE.Mesh(wGeo, isKey ? warmLimestoneMat : (i % 2 === 0 ? warmLimestoneMat : deepStoneMat));
      vMesh.position.set(px, py + (isKey ? 0.03 : 0), isKey ? 0.075 : 0.045);
      vMesh.rotation.z = ang - Math.PI * 0.5;
      vMesh.castShadow = true;
      vMesh.receiveShadow = true;
      vg.add(vMesh);

      // 拱石间暗影砂浆刻缝
      if (i < count - 1) {
        const sAng = Math.PI * (1.0 - (i + 1) / count);
        const seam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, blockThick * 0.92, stoneDepth + 0.02)), mortarShadowMat);
        seam.position.set(Math.cos(sAng) * radX, springY + Math.sin(sAng) * radY, 0.035);
        seam.rotation.z = sAng - Math.PI * 0.5;
        vg.add(seam);
      }
    }

    group.add(vg);
  }

  // 公会主石拱门单一平滑 13 块楔形拱石分段 + 拱心石（严密贴合圆拱木门，拱顶止于 y=3.14 彻底让开招牌底沿 y=3.29）
  addSegmentedArchVoussoirs(-2.6, 0.22, -3.82, 1.13, 1.70, 2.66, 13, 0.32, 0.22);
  // 公会一楼左右拱窗各配单一 9 块楔形拱石分段（零双层套娃）
  [-5.4, 0.2].forEach((wx) => {
    addSegmentedArchVoussoirs(wx, 1.18, -3.86, 0.63, 0.83, 1.40, 9, 0.22, 0.16);
  });
  // 公会二楼三扇拱窗（上移至 y=5.42）各配单一 9 块精致楔形拱石分段（零双层套娃，零触碰招牌顶檐）
  [-5.4, -2.6, 0.2].forEach((wx) => {
    addSegmentedArchVoussoirs(wx, 4.72, -3.66, 0.67, 0.87, 1.46, 9, 0.20, 0.15);
  });

  // 2. 溪街两岸屋檐雕花樟木檐托（InstancedMesh 批处理，移除旧肉饼摊独立檐托避免冲突）
  const corbelCoords = [
    // 杂货铺门廊柱顶檐托
    [-13.6, 2.52, -2.35], [-11.7, 2.52, -2.35], [-9.9, 2.52, -2.35], [-8.0, 2.52, -2.35],
    // 公会二楼悬挑檐托
    [-6.6, 6.45, -3.65], [-4.6, 6.45, -3.65], [-2.6, 6.45, -3.65], [-0.6, 6.45, -3.65], [1.4, 6.45, -3.65],
    // 霁馆门楼挑檐托
    [13.45, 3.38, -4.45], [16.15, 3.38, -4.45],
  ];
  buildInstanced(new THREE.BoxGeometry(0.18, 0.34, 0.42), camphorTimberMat, corbelCoords, (o, c) => {
    o.position.set(c[0], c[1], c[2]);
    o.rotation.x = 0.32;
  });

  // 3. 木拱桥水下青石桥墩台 + 放船灰岩埠踏步防滑刻边（全部挂世界米制 PBR UV）
  const bridgeAbutGeo = scaleBoxUvsNear(tracker.geo(new THREE.BoxGeometry(3.38, 0.96, 1.05)), 3.38, 0.96, 1.05, 1.6, 1.0);
  const bridgeAbutCapGeo = scaleBoxUvsNear(tracker.geo(new THREE.BoxGeometry(3.54, 0.14, 1.18)), 3.54, 0.14, 1.18, 1.6, 1.0);
  [2.95, 9.55].forEach((bz) => {
    const body = new THREE.Mesh(bridgeAbutGeo, wetStoneMat);
    body.position.set(0, -0.58, bz);
    body.receiveShadow = true;
    const cap = new THREE.Mesh(bridgeAbutCapGeo, bluestoneMat);
    cap.position.set(0, -0.05, bz);
    cap.receiveShadow = true;
    group.add(body, cap);
  });

  // 放船青石埠踏步防滑刻边与水际浸湿石面（世界米制 UV）
  const nosingGeo = scaleBoxUvsNear(tracker.geo(new THREE.BoxGeometry(2.24, 0.045, 0.12)), 2.24, 0.045, 0.12, 1.2, 0.6);
  for (let s = 0; s < 3; s++) {
    const nosing = new THREE.Mesh(nosingGeo, wetStoneMat);
    nosing.position.set(2.55, 0.075 - s * 0.20, 3.38 + s * 0.42);
    nosing.receiveShadow = true;
    group.add(nosing);
  }

  // 4. （已彻底移除水线笔直 BoxGeometry 拼接的直尺湿石条与绿苔条 waterLineStrips，改由 H.applyWetShoreShader 呈现自然有机破边湿岸与水膜反光）

  // 5. 屋檐与桥头蓝染布幔、暖金町市招幌与节庆旗饰（激活 GPT 定制 1:2 澄岚镇旗，严配纵横比零竖向拉伸！）
  function resolveNearArtTex(key) {
    if (key && worldTex) {
      const t = typeof worldTex.heraldryTexture === 'function'
        ? worldTex.heraldryTexture(key)
        : (typeof worldTex.artTexture === 'function' ? worldTex.artTexture(key) : null);
      if (t && t.userData && t.userData.url) return t;
    }
    return null;
  }

  const bannerConfigs = [
    // 镇口木石界牌坊主梁外翼双侧迎风幌（锚固于 gateBeamMain 东面 x=-19.21, y=4.75，彻底错开双立柱 z=-1.85/+2.35 与壁灯 0–1！）
    { x: -19.09, y: 4.73, z: -2.46, ry: Math.PI * 0.5, w: 0.52, h: 1.24, p: '#20446e', a: '#e8c272', emblem: 'fleur', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    { x: -19.09, y: 4.73, z:  2.96, ry: Math.PI * 0.5, w: 0.52, h: 1.24, p: '#20446e', a: '#e8c272', emblem: 'fleur', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    // 澄岚杂货铺二层窗间实墙双侧迎风幌（锚固于 grUpper 正面 z=-3.70，零离墙缝、零越墙角、零切百叶窗！）
    { x: -11.20, y: 4.48, z: -3.60, ry: 0, w: 0.50, h: 1.12, p: '#1f4368', a: '#f2e4c4', emblem: 'fleur', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    { x: -10.40, y: 4.48, z: -3.60, ry: 0, w: 0.50, h: 1.12, p: '#1f4368', a: '#f2e4c4', emblem: 'fleur', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    // 澄岚冒险者公会二楼窗间实木立柱竖旗（H.createHeraldicBannerMesh 挂载 banner_chenglan_town，锚固于立柱 z=-3.57，左右距拱石净空 >= 0.21m！）
    { x: -4.00,  y: 6.24, z: -3.44, ry: 0, w: 0.52, h: 1.08, p: '#9e2a2b', a: '#f5d27a', emblem: 'crest', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    { x: -1.20,  y: 6.24, z: -3.44, ry: 0, w: 0.52, h: 1.08, p: '#9e2a2b', a: '#f5d27a', emblem: 'crest', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    // 霁馆竹院门楼两侧院墙实段靛青素雅垂幔（降落锚固于院墙顶横梁 y=1.84, z=-4.49 下沿，零悬空、零切瓦顶与花窗！）
    { x: 12.74,  y: 1.78, z: -4.36, ry: 0, w: 0.48, h: 1.04, p: '#234a66', a: '#cfe8f8', emblem: 'crystal', fringe: true, compactRod: true },
    { x: 16.66,  y: 1.78, z: -4.36, ry: 0, w: 0.48, h: 1.04, p: '#234a66', a: '#cfe8f8', emblem: 'crystal', fringe: true, compactRod: true },
  ];

  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    let b;
    const customArtTex = resolveNearArtTex(bc.artKey);
    if (bc.useHeraldicMesh && typeof H.createHeraldicBannerMesh === 'function') {
      b = H.createHeraldicBannerMesh(tracker, {
        textureKey: bc.artKey,
        width: bc.w,
        height: bc.h,
        hemStyle: 'swallowtail',
        pleats: 2,
        foldDepth: bc.compactRod ? 0.028 : 0.036,
        withRod: !bc.compactRod,
        withFringe: bc.fringe !== false,
        withBrackets: !bc.compactRod,
        anchor: 'top',
      });
    } else {
      b = H.createDrapedFabricBanner(tracker, {
        style: 'banner',
        width: bc.w,
        height: bc.h,
        primaryColor: bc.p,
        accentColor: bc.a,
        emblem: bc.emblem,
        swallowtail: true,
        fringe: bc.fringe,
        withRod: !bc.compactRod,
        anchor: 'top',
      });
      if (customArtTex) {
        b.traverse((obj) => {
          if (obj.isMesh && obj.material && obj.material.map && obj.material.side === THREE.DoubleSide) {
            obj.material.map = customArtTex;
            obj.material.needsUpdate = true;
          }
        });
      }
    }
    b.position.set(bc.x, bc.y, bc.z);
    if (bc.ry) b.rotation.y = bc.ry;
    if (bc.compactRod) {
      // 紧凑雕花黄铜壁挂杆（总宽 0.66m，左右距拱石净空 >= 0.21m，零穿模）
      const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, bc.w + 0.14, 10)), brassMat);
      rod.rotation.z = Math.PI * 0.5;
      rod.position.set(0, 0.02, 0);
      const bkt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.08, 0.22)), camphorTimberMat);
      bkt.position.set(0, 0.02, -0.10);
      const knobGeo = tracker.geo(new THREE.SphereGeometry(0.036, 8, 8));
      const kL = new THREE.Mesh(knobGeo, brassMat);
      kL.position.set(-(bc.w * 0.5 + 0.08), 0.02, 0);
      const kR = new THREE.Mesh(knobGeo, brassMat);
      kR.position.set(bc.w * 0.5 + 0.08, 0.02, 0);
      b.add(rod, bkt, kL, kR);
    }
    group.add(b);
    bannerAnimators.push({ banner: b, phase: i * 0.92 });
  }

  /* ==========================================================================
   * 【R4】湿石街面有机倒影洼（H.createWetPuddleMirror）与全场景接触阴影扎根
   *  注：mainStreet 顶面精确为 y = +0.010！因此水洼统一抬至 y = 0.026，接触阴影统一抬至 y = 0.020，零穿模零 Z-fighting！
   * ========================================================================== */

  // 1. 5 处雨雾驱动湿青石与码头广场倒影洼（晴天彻底隐退，雨雾天自然浮现水光；严避全部出口、出生点、木桥中心线与交互符印）
  const puddleConfigs = [
    { x: -4.85,  z: -0.45, rx: 0.96, rz: 0.50, col: 0x1b2b3c, baseOp: 0.70, seed: 31 },
    { x:  2.35,  z:  0.42, rx: 0.92, rz: 0.48, col: 0x1b2b3c, baseOp: 0.72, seed: 47 },
    { x: -1.65,  z:  1.85, rx: 0.78, rz: 0.40, col: 0x1b2b3c, baseOp: 0.68, seed: 55 },
    { x: -11.45, z:  0.68, rx: 1.04, rz: 0.55, col: 0x1b2b3c, baseOp: 0.66, seed: 63 },
    { x:  11.85, z:  0.55, rx: 0.98, rz: 0.52, col: 0x1b2b3c, baseOp: 0.68, seed: 79 },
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
      y: 0.026, // 严格高于 mainStreet 顶面 0.010（dampRim 位于 0.023）
    });
    puddle.name = `chenglan_rain_puddle_${i}`;
    puddle.position.set(pc.x, 0, pc.z);
    puddle.visible = false;
    if (puddle.material) puddle.material.opacity = 0;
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

  // 2. 全场景柱脚、灯柱、屋檐立柱、摊位木架、古井、古樟、桥头柱与长椅接触阴影贴花
  function addShadow(x, y, z, w, d, opacity, shape = 'oval') {
    const sh = H.createContactShadowDecal(tracker, {
      width: w,
      depth: d,
      opacity,
      y,
      shape,
      color: 0x121922,
    });
    sh.position.set(x, y, z);
    group.add(sh);
  }

  const streetShY = 0.020; // mainStreet 顶面 y = 0.010 之上
  const groundShY = -0.036; // baseGround 草坡顶面 y = -0.05 之上

  // 镇口牌坊双石墩
  addShadow(-19.4, streetShY, -1.85, 1.35, 1.35, 0.44, 'rect');
  addShadow(-19.4, streetShY, 2.35, 1.35, 1.35, 0.44, 'rect');
  // 澄岚杂货铺 4 根门廊立柱与货箱篮筐
  [-13.6, -11.7, -9.9, -8.0].forEach((px) => addShadow(px, streetShY, -2.35, 0.72, 0.72, 0.36, 'oval'));
  addShadow(-12.5, streetShY, -3.02, 2.1, 1.05, 0.38, 'rect');
  addShadow(-9.2, streetShY, -3.02, 2.1, 1.05, 0.38, 'rect');
  // 樟木老井圆石基座（同步 Ultra-3A 净空迁位至 -5.85, -2.55）
  addShadow(-5.85, streetShY, -2.55, 3.65, 3.65, 0.34, 'oval');
  // 冒险者公会门廊石阶与橡木酒桶（同步迁至镇西商屋前与杂货铺西侧净空位）
  addShadow(-2.6, groundShY, -3.55, 3.85, 1.75, 0.42, 'rect');
  addShadow(-17.075, groundShY, -4.25, 1.85, 1.10, 0.40, 'oval');
  addShadow(-14.85, groundShY, -4.18, 1.05, 1.05, 0.36, 'oval');
  // 肉饼烤炉铺石砌基座台贴地柔和接触阴影（托住摊体与附建烤炉零浮空）
  addShadow(4.86, groundShY, -4.45, 5.25, 2.85, 0.36, 'rect');
  // 古樟树八角石砌花台（外移至 z=-5.15，清爽不侵街）
  addShadow(9.8, groundShY, -5.15, 3.75, 3.75, 0.44, 'oval');
  // 中左码头金叶白桦树池 (-7.35, 2.34) 与中右码头冰紫树池 (8.42, 2.34) 贴地柔和接触阴影
  addShadow(-7.35, streetShY, 2.34, 1.38, 1.38, 0.38, 'oval');
  addShadow(8.42,  streetShY, 2.34, 1.38, 1.38, 0.38, 'oval');
  // 霁馆门楼双柱与院墙脚
  addShadow(13.45, groundShY, -4.6, 0.95, 0.95, 0.40, 'rect');
  addShadow(16.15, groundShY, -4.6, 0.95, 0.95, 0.40, 'rect');
  // 北林闸口双门柱
  addShadow(20.4, streetShY, -1.6, 1.05, 1.05, 0.40, 'oval');
  addShadow(20.4, streetShY, 0.7, 1.05, 1.05, 0.40, 'oval');
  // 桥头 4 盏外扩低矮铁艺纺锤纸灯笼柱（全部对齐 ±2.15, 3.05 / 9.35，右上灯与左灯严齐 y = 0.205 对称等高！）
  addShadow(-2.15, 0.205, 3.05, 0.86, 0.86, 0.38, 'rect');
  addShadow(2.15, 0.205, 3.05, 0.86, 0.86, 0.38, 'rect');
  addShadow(-2.15, 0.205, 9.35, 0.86, 0.86, 0.36, 'rect');
  addShadow(2.15, 0.205, 9.35, 0.86, 0.86, 0.36, 'rect');
  // 沿街 3 盏铁艺路灯（同步两侧路灯南移至 z = -2.72 脱离北路缘石）+ 2 盏萤尾羊小径石灯笼
  [[-14.6, -2.72], [-3.95, -2.05], [12.6, -2.72]].forEach(([lx, lz]) => {
    addShadow(lx, streetShY, lz, 0.92, 0.92, 0.38, 'oval');
  });
  [[17.35, 2.18], [18.65, 0.95]].forEach(([lx, lz]) => addShadow(lx, streetShY, lz, 1.02, 1.02, 0.38, 'oval'));
  // 2 座长木凳 + 晾晒木架 + 2 组净空街边花箱（同步南移至 [0.75, -2.84] 与 [14.25, -2.84] 彻底脱离北路缘石！）
  addShadow(4.75, streetShY, 1.52, 2.30, 1.08, 0.38, 'rect');
  addShadow(-16.1, streetShY, 2.12, 2.25, 1.06, 0.38, 'rect');
  addShadow(-11.20, streetShY, 2.55, 2.35, 0.88, 0.36, 'rect');
  [[0.75, -2.84], [14.25, -2.84]].forEach(([fx, fz]) => {
    addShadow(fx, streetShY, fz, 1.44, 0.78, 0.38, 'rect');
  });

  // 3. 主角希尔维亚双靴贴地清晰柔和椭圆接触阴影（R9 P2-2：前移 +0.06m 朝向靴尖并微压实双靴核不透明度至 0.54，右靴前掌彻底咬实干燥石板！）
  const playerShadowGroup = new THREE.Group();
  playerShadowGroup.name = 'sylvia_boot_contact_shadow_group';
  playerShadowGroup.position.set(-0.2, 0, 0.8); // 初始精准对齐默认出生点 [-0.2, 0.8]
  const bootShadowTex = (() => {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g2 = c.getContext('2d');
    if (!g2) return null;
    g2.clearRect(0, 0, 128, 128);
    // 柔和广域身躯椭圆底影
    g2.save();
    g2.translate(64, 64);
    g2.scale(1.0, 0.62);
    const bodyG = g2.createRadialGradient(0, 0, 6, 0, 0, 58);
    bodyG.addColorStop(0.0, 'rgba(255,255,255,0.86)');
    bodyG.addColorStop(0.45, 'rgba(255,255,255,0.54)');
    bodyG.addColorStop(0.78, 'rgba(255,255,255,0.16)');
    bodyG.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    g2.fillStyle = bodyG;
    g2.beginPath();
    g2.arc(0, 0, 58, 0, Math.PI * 2);
    g2.fill();
    g2.restore();
    // 双靴落地扎实锚影（左右靴跟与前掌偏心深核，右靴前掌加压咬实干燥石板）
    [
      { bx: 48, by: 68, r: 23, peak: 1.0 },
      { bx: 80, by: 70, r: 24, peak: 1.0 },
      { bx: 82, by: 76, r: 16, peak: 0.96 },
    ].forEach(({ bx, by, r, peak }) => {
      g2.save();
      g2.translate(bx, by);
      g2.scale(1.0, 0.66);
      const bG = g2.createRadialGradient(0, 0, 2, 0, 0, r);
      bG.addColorStop(0.0, `rgba(255,255,255,${peak})`);
      bG.addColorStop(0.58, 'rgba(255,255,255,0.62)');
      bG.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      g2.fillStyle = bG;
      g2.beginPath();
      g2.arc(0, 0, r, 0, Math.PI * 2);
      g2.fill();
      g2.restore();
    });
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();
  const playerShadowGeo = tracker.geo(new THREE.PlaneGeometry(1.18, 0.66));
  playerShadowGeo.rotateX(-Math.PI * 0.5);
  const playerShadowMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x181a24,
    ...(bootShadowTex ? { alphaMap: bootShadowTex } : {}),
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  }));
  const playerBootShadow = new THREE.Mesh(playerShadowGeo, playerShadowMat);
  playerBootShadow.name = 'sylvia_boot_contact_shadow';
  playerBootShadow.position.set(0, 0.018, 0.06); // groundY (0.010) + 0.008，前移 +0.06m 朝向靴尖咬实前掌
  playerBootShadow.renderOrder = 6;
  playerShadowGroup.add(playerBootShadow);
  group.add(playerShadowGroup);

  /* ==========================================================================
   * 【R7】暮色柔边暖金萤火微光点（H.createSunbeamDustMotes，柔和圆润绝非硬棱菱形）
   * ========================================================================== */
  const dustConfigs = [
    // 清溪木桥与草叶船水面暖金低透明微尘柔晕（size 7-9，告别死白硬点）
    {
      x: 0.4, y: 2.60, z: 4.55, rz: -0.16,
      opts: { count: 56, width: 10.6, height: 4.4, depth: 5.0, colors: [0xf4c474, 0xe8a852, 0xf2d28c, 0x9ed4b4], size: 9, opacity: 0.32, speed: 0.22, seed: 821 },
    },
    // 公会与肉饼摊溪街斜照暮色暖金微光
    {
      x: 2.0, y: 2.75, z: -1.65, rz: -0.20,
      opts: { count: 42, width: 8.8, height: 4.2, depth: 3.6, colors: [0xf2c278, 0xe6a650, 0xf0ce8a, 0xa8d4b8], size: 8, opacity: 0.28, speed: 0.20, seed: 822 },
    },
    // 镇东古樟广场穿叶暖金微光
    {
      x: 9.6, y: 3.15, z: -2.20, rz: -0.18,
      opts: { count: 38, width: 7.0, height: 4.4, depth: 3.8, colors: [0xf4c676, 0xe8ad58, 0x9ed4b8, 0xedc882], size: 8, opacity: 0.30, speed: 0.20, seed: 823 },
    },
    // 镇西杂货铺与老井柔暖微光
    {
      x: -9.8, y: 2.65, z: -1.45, rz: -0.16,
      opts: { count: 34, width: 7.4, height: 4.0, depth: 3.4, colors: [0xf2c074, 0xe6a452, 0x9ecdb8, 0xedc682], size: 7, opacity: 0.28, speed: 0.20, seed: 824 },
    },
  ];

  for (let i = 0; i < dustConfigs.length; i++) {
    const dc = dustConfigs[i];
    const dm = H.createSunbeamDustMotes(tracker, dc.opts);
    dm.position.set(dc.x, dc.y, dc.z);
    if (dc.rz) dm.rotation.z = dc.rz;
    group.add(dm);
    dustAnimators.push(dm);
  }

  /* ==========================================================================
   * 实时动态更新循环 update(dt, elapsed, env) 与完整释放 dispose()
   * ========================================================================== */
  let prevPlayerX = null;
  let prevPlayerZ = null;

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const wind = typeof safeEnv.windStrength === 'number' ? safeEnv.windStrength : 0.30;
    const rain = typeof safeEnv.rainIntensity === 'number' ? safeEnv.rainIntensity : 0;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const lightning = safeEnv.lightningFlash || 0;

    // 1. 主角双靴接地柔和接触阴影实时跟随（R9 P2-2：前移 +0.06m 且核中心不透明度微增至 0.54，#181a24, renderOrder = 6）
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    if (px !== null && pz !== null) {
      playerShadowGroup.position.set(px, 0, pz);
    }
    const shScale = 1.0 - night * 0.10;
    playerShadowMat.opacity = THREE.MathUtils.clamp(0.54 + dusk * 0.02 - night * 0.04, 0.48, 0.58);
    playerBootShadow.scale.set(shScale, 1, shScale);

    // 2. 前景垂柳/枫枝与灌丛随风柔和摇曳
    for (let i = 0; i < foliageAnimators.length; i++) {
      foliageAnimators[i].update(elapsed, safeEnv);
    }
    const boughAmp = 0.014 + wind * 0.030;
    for (let i = 0; i < boughSwayers.length; i++) {
      const bs = boughSwayers[i];
      bs.pivot.rotation.z = Math.sin(elapsed * (1.12 + wind * 1.32) + bs.seed) * boughAmp * bs.dirSign;
      bs.pivot.rotation.x = Math.cos(elapsed * 0.82 + bs.seed) * boughAmp * 0.42;
    }

    // 3. 蓝染布幔与节庆招幌随风摆动
    const bannerStrength = 0.42 + wind * 1.45;
    for (let i = 0; i < bannerAnimators.length; i++) {
      const ba = bannerAnimators[i];
      ba.banner.sway(elapsed + ba.phase, bannerStrength);
    }

    // 4. 4 处湿石倒影水洼：联动雨势与主角踏水波纹
    const playerMoved = px !== null && pz !== null && prevPlayerX !== null
      && Math.hypot(px - prevPlayerX, pz - prevPlayerZ) > 0.015;
    prevPlayerX = px;
    prevPlayerZ = pz;

    const weatherStr = String(safeEnv.weather || '').toLowerCase();
    const isClearWeather = weatherStr === 'clear' || rain <= 0.02;
    const puddleWet = isClearWeather ? 0 : Math.max(0, Math.min(1, rain * 1.15));
    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.visible = !isClearWeather && puddleWet > 0.02;
      if (pe.puddle.visible) {
        pe.puddle.update(elapsed, safeEnv);
      }
      if (pe.puddle.material) {
        pe.puddle.material.opacity = pe.puddle.visible ? Math.min(0.72, pe.baseOp * puddleWet) : 0;
      }
      if (pe.puddle.visible && playerMoved && (elapsed - pe.lastStepRipple) > 0.42) {
        const lx = px - pe.x;
        const lz = pz - pe.z;
        if ((lx * lx) / (pe.rx * pe.rx) + (lz * lz) / (pe.rz * pe.rz) < 0.88) {
          pe.puddle.triggerRipple(lx * 0.65, lz * 0.65);
          pe.lastStepRipple = elapsed;
        }
      }
    }

    // 5. 暮色水汽微光尘与拱框更新
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    for (let i = 0; i < dustAnimators.length; i++) {
      dustAnimators[i].update(safeDt, elapsed, safeEnv);
    }
    for (let i = 0; i < archAnimators.length; i++) {
      archAnimators[i].update(elapsed, safeEnv);
    }
  }

  function dispose() {
    for (let i = 0; i < maskedCrudeObjects.length; i++) {
      try {
        maskedCrudeObjects[i].obj.visible = maskedCrudeObjects[i].prevVisible;
      } catch (_) {}
    }
    maskedCrudeObjects.length = 0;
    foliageAnimators.length = 0;
    boughSwayers.length = 0;
    bannerAnimators.length = 0;
    puddleEntries.length = 0;
    dustAnimators.length = 0;
    archAnimators.length = 0;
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
 * js/world3d/layers/chenglan_town/props.js
 * 澄岚镇 · 草叶船溪街（chenglan_town）— 英雄级器物景、溪街烟火与剧情微交互层（R4 + R5 + R6 + R7 + R8）
 *
 * 严格遵循零 import、零新增 PointLight、不与既有 5 出口 / 5 交互重叠、热循环零 GC 铁律：
 *   - 可逆替换原场景粗糙低模占位：杂货铺 2 团十二面体药草球与溪岸晒架 5 枚硬圆锥，替换为手绘草簇、药草束与细雕银鱼（dispose 100% 恢复）
 *   - R5-1 溪街暖黄灯笼阵：4 盏雕花木铁混构提灯柱（H.createCarvedLanternPost，withLight: false + 湿石暖黄倒影光池）
 *   - R5-2 定制招牌物 ① 溪畔编织草叶小船泊岸小景（5 艘 ExtrudeGeometry/TubeGeometry/LatheGeometry 精雕泊岸草叶小船 + 船头暖光纸灯 + 麻绳木桩 + 水面涟漪 + 岸边编船草篮）
 *   - R5-3 定制招牌物 ② 暖黄灯笼茶点/编织烟火小摊（青蓝染布挑帘 + 手绘价目与折船图谱木牌 + H.createTeaServiceSet 暖瓷茶点 + 冒热气竹蒸笼/烤饼铜盘 + H.createDetailedBookstack 镇志图谱）
 *   - R5-4 定制招牌物 ③ 溪桥头手绘风物木画廊（H.createOrnateFramePainting 澄岚水乡画卷 + 手绘风物布告与霁馆杂记）
 *   - R6 岸边绣球/水鸢尾/垂藤花箱 + 湿石岸缘自然散落物（petals / leaves / pebbles / moss）
 *   - R8 2 处原著澄岚旅居日常 [E] 微交互（与既有 5 出口、5 交互间距均 >= 2.88m，配 H.createFloorMarker）
 */

function makeSafeCanvas(w, h) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 编织草叶小船手绘叶脉纹理（暖翠绿 + 金绿中脉） */
function createLeafBoatTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 128);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  grad.addColorStop(0.0, '#2a6f45');
  grad.addColorStop(0.5, '#3e9255');
  grad.addColorStop(1.0, '#25613d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // 中央主叶脉与两侧细密人字叶纹
  ctx.strokeStyle = 'rgba(182, 232, 152, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(256, 64);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(164, 218, 138, 0.36)';
  ctx.lineWidth = 1.6;
  for (let x = 12; x < 248; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 14, 14);
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 14, 114);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 溪桥头手绘风物木画廊右侧：澄岚镇提瓦特/枫丹风异世界花体风物便览 CanvasTexture */
function createChenglanChronicleTex(THREE, tracker, H) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#f6efe0');
  bg.addColorStop(1, '#e6d8be');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 顶部靛青水乡纹头栏（纯草叶舟徽记与鎏金几何线，零文字）
  const hdr = ctx.createLinearGradient(0, 0, 384, 132);
  hdr.addColorStop(0, '#1c3c56');
  hdr.addColorStop(0.55, '#26536e');
  hdr.addColorStop(1, '#1a384c');
  ctx.fillStyle = hdr;
  ctx.fillRect(14, 14, 356, 118);

  ctx.strokeStyle = '#d9b060';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 356, 484);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 22, 340, 102);

  // 澄岚草叶水纹徽标 + 两侧鎏金装饰线
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(192, 72, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#a7e8be';
  ctx.beginPath();
  ctx.moveTo(164, 74);
  ctx.quadraticCurveTo(192, 92, 220, 72);
  ctx.quadraticCurveTo(192, 56, 164, 74);
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(210, 62, 5, 0, Math.PI * 2);
  ctx.fill();
  [-1, 1].forEach((side) => {
    ctx.strokeStyle = 'rgba(229, 193, 108, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(192 + side * 48, 72);
    ctx.lineTo(192 + side * 144, 72);
    ctx.stroke();
  });

  // 中段：澄岚清溪拱桥与古樟水彩风物插画
  ctx.fillStyle = '#edf5f8';
  ctx.fillRect(36, 150, 312, 168);
  ctx.strokeStyle = '#8b6e48';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 150, 312, 168);
  // 远山与溪水
  ctx.fillStyle = '#9ac0d8';
  ctx.beginPath();
  ctx.moveTo(36, 232);
  ctx.lineTo(106, 186);
  ctx.lineTo(176, 218);
  ctx.lineTo(256, 178);
  ctx.lineTo(348, 228);
  ctx.lineTo(348, 248);
  ctx.lineTo(36, 248);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5bb5cc';
  ctx.fillRect(36, 248, 312, 70);
  // 石拱桥轮廓
  ctx.fillStyle = '#73573d';
  ctx.beginPath();
  ctx.arc(192, 276, 56, Math.PI, 0);
  ctx.lineTo(260, 276);
  ctx.lineTo(260, 294);
  ctx.lineTo(228, 294);
  ctx.arc(192, 294, 36, 0, Math.PI, true);
  ctx.lineTo(124, 294);
  ctx.lineTo(124, 276);
  ctx.closePath();
  ctx.fill();
  // 岸畔绿冠与灯点
  ctx.fillStyle = '#3c7a4c';
  ctx.beginPath();
  ctx.arc(92, 234, 28, 0, Math.PI * 2);
  ctx.arc(298, 236, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(166, 286, 6, 0, Math.PI * 2);
  ctx.arc(224, 292, 5, 0, Math.PI * 2);
  ctx.fill();

  // 右下角斜贴一张带红蜡钉的纯手绘草叶小船折法图解便笺（零汉字/字母、零横线伪文字块！）
  ctx.save();
  ctx.translate(196, 408);
  ctx.rotate(-0.045);
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(-138, -56, 276, 112);
  ctx.strokeStyle = '#c8b490';
  ctx.lineWidth = 2;
  ctx.strokeRect(-138, -56, 276, 112);
  ctx.fillStyle = '#b4532a';
  ctx.beginPath();
  ctx.arc(0, -44, 7, 0, Math.PI * 2);
  ctx.fill();
  // 三步草叶船手绘插图：宽叶 -> 对折叶舟 -> 点灯漂舟（纯自然图形）
  ctx.strokeStyle = '#3b7a52';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-116, 12);
  ctx.quadraticCurveTo(-86, -16, -54, 10);
  ctx.quadraticCurveTo(-86, 24, -116, 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-26, 8);
  ctx.quadraticCurveTo(4, -12, 34, 8);
  ctx.quadraticCurveTo(4, 24, -26, 8);
  ctx.stroke();
  ctx.strokeStyle = '#c89e4b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-42, 8);
  ctx.lineTo(-34, 8);
  ctx.moveTo(46, 8);
  ctx.lineTo(54, 8);
  ctx.stroke();
  ctx.fillStyle = '#2d7a46';
  ctx.beginPath();
  ctx.moveTo(62, 12);
  ctx.quadraticCurveTo(92, 28, 122, 10);
  ctx.quadraticCurveTo(92, -4, 62, 12);
  ctx.fill();
  ctx.fillStyle = '#f5b841';
  ctx.beginPath();
  ctx.arc(108, -2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 从自绘 Canvas 生成 3x3 Sobel 切线空间法线贴图（零外部依赖，仅登记 tracker） */
function createPropsSobelNormal(THREE, tracker, srcCanvas, strength = 2.6) {
  if (!srcCanvas || !srcCanvas.width || !srcCanvas.height) return null;
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!sctx) return null;
  const src = sctx.getImageData(0, 0, w, h).data;
  const n = w * h;
  const hf = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    hf[i] = (src[p] * 0.299 + src[p + 1] * 0.587 + src[p + 2] * 0.114) / 255;
  }
  const out = makeSafeCanvas(w, h);
  if (!out) return null;
  const octx = out.getContext('2d');
  const img = octx.createImageData(w, h);
  const dst = img.data;
  for (let y = 0; y < h; y++) {
    const ym = ((y - 1 + h) % h) * w;
    const y0 = y * w;
    const yp = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const dX = (hf[ym + xp] + 2 * hf[y0 + xp] + hf[yp + xp]) - (hf[ym + xm] + 2 * hf[y0 + xm] + hf[yp + xm]);
      const dY = (hf[yp + xm] + 2 * hf[yp + x] + hf[yp + xp]) - (hf[ym + xm] + 2 * hf[ym + x] + hf[ym + xp]);
      const nx = -dX * strength;
      const ny = dY * strength;
      const nz = 1.0;
      const inv = 1.0 / Math.hypot(nx, ny, nz);
      const p = (y0 + x) * 4;
      dst[p] = Math.max(0, Math.min(255, Math.round((nx * inv * 0.5 + 0.5) * 255)));
      dst[p + 1] = Math.max(0, Math.min(255, Math.round((ny * inv * 0.5 + 0.5) * 255)));
      dst[p + 2] = Math.max(0, Math.min(255, Math.round((nz * inv * 0.5 + 0.5) * 255)));
      dst[p + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(out);
  if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 焦糖褐烘焙酥皮肉饼贴图 + 同源酥皮法线贴图（告别橙色塑料象棋子！） */
function createBakedPastryMaps(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return { map: null, normalMap: null };
  const ctx = c.getContext('2d');
  if (!ctx) return { map: null, normalMap: null };

  // LatheGeometry V 方向：底部(y=256)焦褐酥底 -> 鼓肚侧壁金黄起酥 -> 顶部(y=0)焦糖褐烘焙高光
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#7c3310');   // 顶心焦糖褐烤斑
  g.addColorStop(0.24, '#b85c1e');  // 暖焦糖金酥顶
  g.addColorStop(0.52, '#d88a32');  // 酥皮鼓肚金黄层
  g.addColorStop(0.76, '#b36120');  // 褶边烘烤脆沿
  g.addColorStop(1.0, '#6a3114');   // 烤盘焦脆底面
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // 千层起酥细微烤斑与脆裂纹
  let s = 31415;
  const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 65; i++) {
    const px = r() * 256;
    const py = r() * 190;
    const rx = 6 + r() * 18;
    const ry = 3 + r() * 8;
    ctx.fillStyle = r() > 0.45 ? 'rgba(92, 34, 8, 0.24)' : 'rgba(248, 204, 122, 0.20)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, (r() - 0.5) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // 边缘手工捏花酥褶纹理
  for (let x = 0; x < 256; x += 14) {
    ctx.strokeStyle = 'rgba(72, 28, 8, 0.34)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.quadraticCurveTo(x + 5, 152, x + 2, 178);
    ctx.stroke();
  }
  // 烤香白芝麻与黑芝麻颗粒
  for (let i = 0; i < 95; i++) {
    const sx = r() * 256;
    const sy = 6 + r() * 116;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(r() * Math.PI);
    ctx.fillStyle = i % 5 === 0 ? '#2b1b12' : '#f7e6bd';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.0, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const map = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = 4;
  map.needsUpdate = true;
  tracker.tex(map);

  const normalMap = createPropsSobelNormal(THREE, tracker, c, 2.8);
  return { map, normalMap };
}

/** 清晰重绘澄岚水镇手绘水路图与提瓦特/枫丹风异世界花体悬赏羊皮卷（768x512） */
function createChenglanBountyMapTex(THREE, tracker, H) {
  const c = makeSafeCanvas(768, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 温润古羊皮纸底
  const bg = ctx.createLinearGradient(0, 0, 768, 512);
  bg.addColorStop(0.0, '#f4e7c8');
  bg.addColorStop(0.55, '#ebd9b2');
  bg.addColorStop(1.0, '#dcc393');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 512);

  // 古纸纤维纹理与柔暗边角
  ctx.strokeStyle = '#6b4222';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 740, 484);
  ctx.strokeStyle = '#b4833e';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(26, 26, 716, 460);

  // 顶栏深蓝鎏金装饰带（纯菱星徽记与对称卷饰线，零文字）
  const hdr = ctx.createLinearGradient(26, 26, 742, 94);
  hdr.addColorStop(0, '#1c3a56');
  hdr.addColorStop(0.5, '#274f72');
  hdr.addColorStop(1, '#1a354e');
  ctx.fillStyle = hdr;
  ctx.fillRect(28, 28, 712, 64);
  ctx.strokeStyle = '#e5bd66';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, 700, 52);
  ctx.save();
  ctx.translate(384, 60);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(14, 0);
  ctx.lineTo(0, 16);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.fill();
  [-1, 1].forEach((side) => {
    ctx.strokeStyle = '#e5bd66';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(side * 28, 0);
    ctx.quadraticCurveTo(side * 128, -10, side * 268, 0);
    ctx.stroke();
    [76, 152, 228].forEach((dx) => {
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(side * dx, -4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  });
  ctx.restore();

  // 左侧（x: 42..444）：澄岚溪镇手绘水路地图
  ctx.save();
  ctx.fillStyle = '#f8f0dc';
  ctx.fillRect(42, 108, 404, 362);
  ctx.strokeStyle = '#8b633a';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(42, 108, 404, 362);

  // 手绘蜿蜒澄岚清溪（浅青蓝水带 + 浪纹）
  ctx.strokeStyle = '#48a9c4';
  ctx.lineWidth = 46;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(54, 362);
  ctx.bezierCurveTo(160, 326, 275, 396, 434, 346);
  ctx.stroke();
  ctx.strokeStyle = '#8ad8eb';
  ctx.lineWidth = 24;
  ctx.stroke();

  // 中央拱桥轮廓
  ctx.fillStyle = '#6e4223';
  ctx.fillRect(212, 328, 44, 62);
  ctx.strokeStyle = '#fef0c7';
  ctx.lineWidth = 2;
  ctx.strokeRect(216, 332, 36, 54);

  // 溪街石路 + 纯图形地标圆点（零文字）
  ctx.strokeStyle = '#bfa682';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(56, 266);
  ctx.lineTo(432, 266);
  ctx.stroke();

  const marks = [
    { x: 108, y: 218, col: '#3b6ea5', seed: 611 },
    { x: 204, y: 204, col: '#9e2a2b', seed: 612 },
    { x: 298, y: 214, col: '#2d7a46', seed: 613 },
    { x: 392, y: 186, col: '#b45309', seed: 614 },
    { x: 374, y: 418, col: '#15803d', seed: 615 },
  ];
  marks.forEach((m) => {
    ctx.fillStyle = m.col;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff9eb';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = m.col;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 16, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 东北角红圈标注魔兽警戒区
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.arc(386, 174, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 左下角纯几何罗盘玫瑰（无字母）
  ctx.translate(92, 424);
  ctx.strokeStyle = '#7c532d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#9e2a2b';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 6);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7c532d';
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.lineTo(5, 0);
  ctx.lineTo(0, -4);
  ctx.lineTo(-5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 右侧（x: 466..726）：两张斜钉彩色蜡封羊皮卷图卡（纯狼首/灯舟剪影图标与装饰笔迹线，零文字）
  const posters = [
    { x: 468, y: 112, w: 256, h: 170, rot: -0.025, seal: '#b91c1c', icon: 'wolf' },
    { x: 470, y: 298, w: 254, h: 170, rot: 0.02, seal: '#1d4ed8', icon: 'boat' },
  ];
  posters.forEach((ps) => {
    ctx.save();
    ctx.translate(ps.x + ps.w * 0.5, ps.y + ps.h * 0.5);
    ctx.rotate(ps.rot);
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(-ps.w * 0.5, -ps.h * 0.5, ps.w, ps.h);
    ctx.strokeStyle = '#9c7848';
    ctx.lineWidth = 3;
    ctx.strokeRect(-ps.w * 0.5, -ps.h * 0.5, ps.w, ps.h);
    // 顶部彩色蜡封钉
    ctx.fillStyle = ps.seal;
    ctx.beginPath();
    ctx.arc(0, -ps.h * 0.5 + 18, 11, 0, Math.PI * 2);
    ctx.fill();
    // 剪影图徽（左侧）+ 装饰性笔迹横纹（右侧，零文字）
    if (ps.icon === 'wolf') {
      ctx.fillStyle = '#4c1d18';
      ctx.beginPath();
      ctx.moveTo(-78, -28);
      ctx.lineTo(-66, -46);
      ctx.lineTo(-54, -24);
      ctx.lineTo(-34, -24);
      ctx.lineTo(-22, -46);
      ctx.lineTo(-10, -28);
      ctx.lineTo(-24, 18);
      ctx.lineTo(-44, 30);
      ctx.lineTo(-64, 18);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-88, 6);
      ctx.quadraticCurveTo(-48, 28, -8, 4);
      ctx.quadraticCurveTo(-48, -10, -88, 6);
      ctx.stroke();
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(-22, -8, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    // 纯纹章插画图卡：右侧补绘对称星月徽章与海港罗盘纹（零文字、零横线伪文字块！）
    ctx.save();
    ctx.translate(52, -8);
    ctx.strokeStyle = ps.icon === 'wolf' ? '#8c3224' : '#24588a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#d99b38';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(6, -5);
    ctx.lineTo(18, 0);
    ctx.lineTo(6, 5);
    ctx.lineTo(0, 18);
    ctx.lineTo(-6, 5);
    ctx.lineTo(-18, 0);
    ctx.lineTo(-6, -5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // 底部赏金金币图标三枚
    ctx.strokeStyle = 'rgba(156,120,72,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-104, 36);
    ctx.lineTo(104, 36);
    ctx.stroke();
    [-26, 0, 26].forEach((gx) => {
      ctx.fillStyle = '#d99b38';
      ctx.beginPath();
      ctx.arc(gx, 58, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    });
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex } = ctx || {};
  if (!THREE || !H) {
    return { group: new THREE.Group(), interactables: [], update() {}, dispose() {} };
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'chenglan_town_props_layer';

  function cloneTex(srcTex, rx = 1, ry = 1) {
    if (!srcTex || typeof srcTex.clone !== 'function') return null;
    const t = srcTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全延迟事件队列（由 update 驱动，dispose 清空，零定时器泄漏）
  const scheduledEvents = [];
  function scheduleEvent(delaySec, fn) {
    scheduledEvents.push({ timeLeft: delaySec, fn });
  }

  // 共享 PBR 凹凸与粗糙度贴图（严禁放进 tracker.tex）
  const walnutBump = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const walnutRough = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const ironBump = (worldTex && worldTex.bumps && worldTex.bumps.iron) || null;
  const ironRough = (worldTex && worldTex.roughness && worldTex.roughness.iron) || null;
  const ashlarBump = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const ashlarNorm = cloneTex(worldTex && worldTex.normals && worldTex.normals.ashlar, 1, 1);
  const ashlarRough = cloneTex(worldTex && worldTex.roughness && worldTex.roughness.ashlar, 1, 1);
  const porcelainStoneMap = worldTex && typeof worldTex.stoneWall === 'function'
    ? cloneTex(worldTex.stoneWall('porcelain'), 1, 1)
    : null;

  const darkPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('dark').map, 1.5, 1.5)
    : null;
  const warmPlankMap = worldTex && typeof worldTex.woodPlanks === 'function'
    ? cloneTex(worldTex.woodPlanks('warm').map, 1.5, 1.5)
    : null;

  // 温润江南西幻器物材质
  const camphorDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4b2f1f,
    map: darkPlankMap,
    bumpMap: walnutBump,
    bumpScale: 0.016,
    roughnessMap: walnutRough,
    roughness: 0.72,
    metalness: 0.05,
  }));

  const cedarWarmMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x825737,
    map: warmPlankMap,
    bumpMap: walnutBump,
    bumpScale: 0.014,
    roughnessMap: walnutRough,
    roughness: 0.70,
    metalness: 0.04,
  }));

  const bambooMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc9a86c,
    bumpMap: walnutBump,
    bumpScale: 0.010,
    roughness: 0.74,
    metalness: 0.03,
  }));

  const bambooRimMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9b7642,
    roughness: 0.78,
    metalness: 0.04,
  }));

  const bluestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc0c8d0,
    ...(porcelainStoneMap ? { map: porcelainStoneMap } : {}),
    ...(ashlarNorm ? { normalMap: ashlarNorm, normalScale: new THREE.Vector2(0.94, 0.94) } : { bumpMap: ashlarBump, bumpScale: 0.028 }),
    ...(ashlarRough ? { roughnessMap: ashlarRough } : {}),
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));

  const slateEaveMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x35485a,
    roughness: 0.62,
    metalness: 0.10,
  }));

  const forgedIronMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x26262a,
    bumpMap: ironBump,
    bumpScale: 0.014,
    roughnessMap: ironRough,
    roughness: 0.42,
    metalness: 0.82,
  }));

  const copperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc97b42,
    roughness: 0.30,
    metalness: 0.86,
  }));

  const brassMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdfb662,
    roughness: 0.28,
    metalness: 0.86,
  }));

  const hempRopeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbca178,
    roughness: 0.94,
    metalness: 0.02,
  }));

  const pastryMaps = createBakedPastryMaps(THREE, tracker);
  const pastryGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pastryMaps.map,
    ...(pastryMaps.normalMap ? { normalMap: pastryMaps.normalMap, normalScale: new THREE.Vector2(0.85, 0.85) } : {}),
    roughness: 0.62,
    metalness: 0.03,
  }));

  // 高精 Alpha 镂空锯齿叶片簇 + 多瓣绣球/天竺葵花簇 + 细弯枝叶垂藤构建器（100% 废除塑料圆球与毛毛虫豆荚！）
  const soilDarkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x322217, roughness: 0.96 }));
  const planterVines = [];

  function hexToRgbCss(hex, alpha = 1) {
    const r = (hex >> 16) & 255;
    const g = (hex >> 8) & 255;
    const b = hex & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function shadeHexCss(hex, mult = 1, alpha = 1) {
    const r = Math.max(0, Math.min(255, Math.round(((hex >> 16) & 255) * mult)));
    const g = Math.max(0, Math.min(255, Math.round(((hex >> 8) & 255) * mult)));
    const b = Math.max(0, Math.min(255, Math.round((hex & 255) * mult)));
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function createBotanicalClusterTex(flowerHexes, seed = 1) {
    const c = makeSafeCanvas(256, 256);
    if (!c) return null;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, 256, 256);

    let s = (seed * 9311 + 47) % 2147483647;
    const pr = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    // 圆润宽瓣绣球/天竺葵叶片（彻底打破三角饭团锯齿尖刺轮廓！）
    const drawRoundLeaf = (cx, cy, rx, ry, ang, colDark, colMid, colLight) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      const lg = ctx.createRadialGradient(0, -ry * 0.36, rx * 0.14, 0, -ry * 0.25, Math.max(rx, ry) * 1.12);
      lg.addColorStop(0.0, colLight);
      lg.addColorStop(0.55, colMid);
      lg.addColorStop(1.0, colDark);
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.bezierCurveTo(rx * 0.96, 0, rx * 1.14, -ry * 0.72, rx * 0.56, -ry * 1.16);
      ctx.bezierCurveTo(rx * 0.22, -ry * 1.38, -rx * 0.22, -ry * 1.38, -rx * 0.56, -ry * 1.16);
      ctx.bezierCurveTo(-rx * 1.14, -ry * 0.72, -rx * 0.96, 0, 0, 2);
      ctx.closePath();
      ctx.fill();

      // 柔和主叶脉与圆叶侧脉
      ctx.strokeStyle = 'rgba(218, 245, 190, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(0, -ry * 1.05);
      ctx.moveTo(0, -ry * 0.45);
      ctx.lineTo(rx * 0.50, -ry * 0.76);
      ctx.moveTo(0, -ry * 0.45);
      ctx.lineTo(-rx * 0.50, -ry * 0.76);
      ctx.stroke();
      ctx.restore();
    };

    // 1. 底层宽弧深荫圆润阔叶簇（横向舒展铺满花箱口沿）
    for (let i = 0; i < 18; i++) {
      const frac = i / 17;
      const bx = 32 + frac * 192 + (pr() - 0.5) * 18;
      const by = 228 - Math.sin(frac * Math.PI) * 32 - pr() * 24;
      const ang = (frac - 0.5) * 1.75 + (pr() - 0.5) * 0.26;
      drawRoundLeaf(bx, by, 24 + pr() * 14, 34 + pr() * 18, ang, '#163d22', '#266335', '#428e48');
    }
    // 2. 中上层受光嫩绿圆叶（14 片）
    for (let i = 0; i < 14; i++) {
      const frac = i / 13;
      const bx = 44 + frac * 168 + (pr() - 0.5) * 18;
      const by = 198 - Math.sin(frac * Math.PI) * 36 - pr() * 20;
      const ang = (frac - 0.5) * 1.45 + (pr() - 0.5) * 0.24;
      drawRoundLeaf(bx, by, 20 + pr() * 12, 28 + pr() * 14, ang, '#245830', '#3d8644', '#6db85c');
    }

    // 3. 7 团蓬松圆润多瓣绣球/天竺葵拱顶花簇（宽穹隆云团轮廓，零尖顶三角！）
    const palette = flowerHexes && flowerHexes.length ? flowerHexes : [0xf4a896, 0xffe49e, 0xfff5e4];
    const clusterCenters = [
      [62, 124, 46], [128, 100, 52], [194, 124, 46],
      [94, 150, 40], [162, 150, 40], [42, 158, 32], [214, 158, 32],
    ];
    for (let ci = 0; ci < clusterCenters.length; ci++) {
      const [cx, cy, rad] = clusterCenters[ci];
      const baseHex = palette[ci % palette.length];
      // 柔和花团暗部托底增强绣球团圆立体感
      const domeGrad = ctx.createRadialGradient(cx, cy - rad * 0.14, rad * 0.12, cx, cy, rad * 0.92);
      domeGrad.addColorStop(0, shadeHexCss(baseHex, 0.84, 0.90));
      domeGrad.addColorStop(0.75, shadeHexCss(baseHex, 0.56, 0.72));
      domeGrad.addColorStop(1, 'rgba(30, 56, 32, 0)');
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.88, 0, Math.PI * 2);
      ctx.fill();

      const florets = 14 + (ci % 3) * 2;
      for (let f = 0; f < florets; f++) {
        const fa = (f / florets) * Math.PI * 2 + pr() * 0.55;
        const fr = Math.sqrt(pr()) * rad * 0.78;
        const fx = cx + Math.cos(fa) * fr;
        const fy = cy + Math.sin(fa) * fr * 0.86;
        const petals = f % 2 === 0 ? 5 : 4;
        const pRad = 7.4 + pr() * 4.2;
        const pHex = f % 4 === 0 ? palette[(ci + 1) % palette.length] : baseHex;
        const shade = 0.78 + (1 - (fy - (cy - rad)) / (rad * 2.1)) * 0.34;

        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(pr() * Math.PI);
        for (let p = 0; p < petals; p++) {
          const pa = (p / petals) * Math.PI * 2;
          ctx.save();
          ctx.rotate(pa);
          ctx.fillStyle = shadeHexCss(pHex, shade, 0.96);
          ctx.beginPath();
          ctx.ellipse(pRad * 0.52, 0, pRad * 0.56, pRad * 0.44, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = shadeHexCss(pHex, shade * 0.74, 0.36);
          ctx.lineWidth = 0.75;
          ctx.stroke();
          ctx.restore();
        }
        // 暖金细花蕊
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  function createTrailingVineTex(seed = 1) {
    const c = makeSafeCanvas(128, 256);
    if (!c) return null;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, 128, 256);

    let s = (seed * 6151 + 19) % 2147483647;
    const pr = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    // 2 根交错自然弯曲的细绿藤蔓茎枝
    const vines = [
      { sx: 54, amp: 14, len: 242, freq: 1.5, w: 2.6 },
      { sx: 78, amp: -12, len: 196, freq: 1.8, w: 2.0 },
    ];
    vines.forEach((vn, vi) => {
      ctx.strokeStyle = vi === 0 ? '#2b5e32' : '#3a723d';
      ctx.lineWidth = vn.w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let y = 0; y <= vn.len; y += 6) {
        const t = y / vn.len;
        const x = vn.sx + Math.sin(t * Math.PI * vn.freq) * vn.amp;
        if (y === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // 沿藤茎交替伸展的尖梢心形/锯齿常春藤小叶
      const leafCount = vi === 0 ? 13 : 9;
      for (let i = 1; i <= leafCount; i++) {
        const t = i / (leafCount + 0.6);
        const ly = t * vn.len;
        const lx = vn.sx + Math.sin(t * Math.PI * vn.freq) * vn.amp;
        const side = i % 2 === 0 ? 1 : -1;
        const sz = (1.0 - t * 0.50) * (15 + pr() * 5);

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(side * (0.65 + pr() * 0.42) + 0.22);
        const lg = ctx.createLinearGradient(0, 0, side * sz * 1.4, sz * 0.4);
        lg.addColorStop(0, '#1f4f28');
        lg.addColorStop(0.6, i % 3 === 0 ? '#5aa34f' : '#3a8040');
        lg.addColorStop(1, '#79bf64');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(side * sz * 0.4, -sz * 0.65, side * sz * 1.15, -sz * 0.35, side * sz * 1.45, sz * 0.12);
        ctx.bezierCurveTo(side * sz * 1.0, sz * 0.65, side * sz * 0.32, sz * 0.52, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(218, 245, 190, 0.40)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(side * sz * 1.15, sz * 0.08);
        ctx.stroke();
        ctx.restore();
      }
    });

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // P1-4：彻底根除纯白锯齿糊块！升级为层次丰富的 3D 立体双层绿叶（外展阔叶 + 上扬心叶）+ 3D 立体淡冰蓝风铃草 / 香槟金小花 / 柔和奶油白花苞簇（反照率严格 <= 0.82）！
  const volPlanterFoliageGeo = (() => {
    const pos = [];
    const uv = [];
    const col = [];
    const idx = [];
    let vOff = 0;
    const tmpCol = new THREE.Color();

    // 1) 多瓣有机深荫绿叶内核（饱满圆润叶垫，夯实底层翠绿层次）
    const lobes = [
      [0.0, 0.095, 0.0, 0.155, 0.088, 0.128, 1.1],
      [-0.095, 0.072, 0.024, 0.112, 0.070, 0.098, 2.5],
      [0.096, 0.074, -0.022, 0.114, 0.070, 0.098, 3.9],
    ];
    for (let li = 0; li < lobes.length; li++) {
      const [cx, cy, cz, rx, ry, rz, sd] = lobes[li];
      const sph = new THREE.IcosahedronGeometry(1.0, 1);
      const sp = sph.attributes.position;
      const su = sph.attributes.uv;
      for (let i = 0; i < sp.count; i++) {
        const vx = sp.getX(i);
        const vy = sp.getY(i);
        const vz = sp.getZ(i);
        const wave = 1.0 + 0.14 * Math.sin(vx * 3.8 + sd) * Math.cos(vz * 3.5 - sd);
        const px = cx + vx * rx * wave;
        const py = Math.max(0.0, cy + vy * ry * wave);
        const pz = cz + vz * rz * wave;
        pos.push(px, py, pz);
        uv.push(su ? su.getX(i) : 0.5, su ? su.getY(i) : 0.5);
        const shade = 0.68 + Math.max(0, (py / 0.19)) * 0.30;
        tmpCol.setRGB(0.18 * shade, 0.44 * shade, 0.22 * shade);
        col.push(tmpCol.r, tmpCol.g, tmpCol.b);
      }
      if (sph.index) {
        for (let k = 0; k < sph.index.count; k++) idx.push(sph.index.getX(k) + vOff);
      } else {
        for (let k = 0; k < sp.count; k++) idx.push(k + vOff);
      }
      vOff += sp.count;
      sph.dispose();
    }

    // 2) 双层 18 片外展与上扬弧弯立体绿叶（12 片外围舒展圆梢叶 + 6 片穿插花间的上扬嫩绿心叶，清晰展现花间绿叶层次！）
    const pushLeafBlade = (ang, r0, len, wid, y0, arch, drop, hexCol) => {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const tx = -sa;
      const tz = ca;
      tmpCol.setHex(hexCol);
      const pushV = (rad, side, yOff, u, v, mult) => {
        pos.push(ca * rad + tx * side, y0 + yOff, sa * rad + tz * side);
        uv.push(u, v);
        col.push(tmpCol.r * mult, tmpCol.g * mult, tmpCol.b * mult);
        return vOff++;
      };
      const v0 = pushV(r0, 0, 0.0, 0.5, 0.0, 0.68);
      const v1L = pushV(r0 + len * 0.34, -wid * 0.92, arch * 0.84, 0.1, 0.35, 0.88);
      const v1M = pushV(r0 + len * 0.36, 0, arch * 0.66, 0.5, 0.38, 0.94);
      const v1R = pushV(r0 + len * 0.34, wid * 0.92, arch * 0.84, 0.9, 0.35, 0.88);
      const v2L = pushV(r0 + len * 0.74, -wid * 0.72, arch * 0.62, 0.18, 0.76, 1.00);
      const v2M = pushV(r0 + len * 0.76, 0, arch * 0.48, 0.5, 0.78, 1.04);
      const v2R = pushV(r0 + len * 0.74, wid * 0.72, arch * 0.62, 0.82, 0.76, 1.00);
      const vTip = pushV(r0 + len, 0, drop, 0.5, 1.0, 1.04);

      idx.push(
        v0, v1L, v1M, v0, v1M, v1R,
        v1L, v2L, v2M, v1L, v2M, v1M,
        v1M, v2M, v2R, v1M, v2R, v1R,
        v2L, vTip, v2M, v2M, vTip, v2R
      );
    };

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + (i % 2) * 0.16;
      pushLeafBlade(
        ang,
        0.050 + (i % 3) * 0.014,
        0.165 + (i % 3) * 0.026,
        0.068 + (i % 2) * 0.014,
        0.072 + (i % 2) * 0.026,
        0.056 + (i % 3) * 0.012,
        -0.020 - (i % 2) * 0.012,
        i % 3 === 0 ? 0x4d8c46 : i % 2 === 0 ? 0x34723b : 0x255a30
      );
    }
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.38;
      pushLeafBlade(
        ang,
        0.022,
        0.132 + (i % 2) * 0.022,
        0.056,
        0.105 + (i % 2) * 0.018,
        0.118,
        0.068,
        i % 2 === 0 ? 0x5c9d50 : 0x3e7e42
      );
    }

    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (typeof H.applySphericalFoliageNormals === 'function') {
      // 注意：writeVertexAO: false 防止 helper 的 Math.max(0.50, ch) 把深绿叶簇洗白！保留手绘立体分层叶色与自带内荫 AO
      H.applySphericalFoliageNormals(g, { x: 0, y: 0.06, z: 0 }, { upBias: 0.42, writeVertexAO: false });
    }
    return g;
  })();

  const volPlanterFoliageMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.01,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(volPlanterFoliageMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xb8dca2,
      sssStrength: 0.22,
      cacheTag: 'cl_props_foliage',
    });
  }

  const volPlanterBlossomMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6e6e6,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.68,
    metalness: 0.01,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(volPlanterBlossomMat, {
      grazingFade: false,
      doubleSideSphericalNormal: true,
      sssColor: 0xb4cad8,
      sssStrength: 0.14,
      cacheTag: 'cl_props_blossom',
    });
  }

  function buildPlanterBlossomClusterGeo(palette, seedVal) {
    const pos = [];
    const uv = [];
    const col = [];
    const idx = [];
    let vOff = 0;
    const tmpCol = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    const outN = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const pVec = new THREE.Vector3();

    // 错落排布 3D 立体淡冰蓝风铃草杯花、香槟金圆瓣小花与柔和奶油白饱满花苞（留出叶间呼吸缝，零尖刺白块！）
    const floretSpecs = [
      [0.000, 0.212, 0.008, 0.044, 0, 'bell'],
      [-0.072, 0.184, 0.046, 0.038, 1, 'cup'],
      [0.074, 0.188, 0.040, 0.038, 0, 'bell'],
      [0.012, 0.186, -0.056, 0.034, 2, 'bud'],
      [-0.118, 0.148, 0.022, 0.036, 0, 'bell'],
      [-0.058, 0.142, 0.088, 0.032, 2, 'bud'],
      [0.116, 0.152, 0.018, 0.036, 1, 'cup'],
      [0.064, 0.144, 0.082, 0.032, 2, 'bud'],
      [0.002, 0.154, 0.092, 0.036, 1, 'cup'],
    ];

    const clampMaxAlbedo = (c) => {
      // 严控最高单通道反照率 <= 0.80 sRGB（线性空间约 <= 0.60），彻底杜绝死白过曝！
      const maxLin = 0.60;
      const pk = Math.max(c.r, c.g, c.b);
      if (pk > maxLin) c.multiplyScalar(maxLin / pk);
      return c;
    };

    for (let fi = 0; fi < floretSpecs.length; fi++) {
      const [fx, fy, fz, rad, cSlot, kind] = floretSpecs[fi];
      tmpCol.setHex(palette[(cSlot + seedVal) % palette.length]);
      clampMaxAlbedo(tmpCol);
      outN.set(fx * 2.1, 0.72 + fy * 1.3, fz * 2.1).normalize();
      q.setFromUnitVectors(up, outN);
      const pushLocal = (lx, ly, lz, u, v, cr, cg, cb) => {
        pVec.set(lx, ly, lz).applyQuaternion(q);
        pos.push(fx + pVec.x, fy + pVec.y, fz + pVec.z);
        uv.push(u, v);
        col.push(Math.min(0.62, cr), Math.min(0.62, cg), Math.min(0.62, cb));
        return vOff++;
      };

      if (kind === 'bud') {
        // 饱满柔和奶油白立体圆花苞（6 棱微闭柔瓣花苞，零锯齿）
        const segs = 6;
        const baseV = pushLocal(0, -rad * 0.18, 0, 0.5, 0.0, 0.18, 0.38, 0.18);
        const topV = pushLocal(0, rad * 1.05, 0, 0.5, 1.0, tmpCol.r * 0.96, tmpCol.g * 0.96, tmpCol.b * 0.96);
        const rLow = [];
        const rMid = [];
        for (let k = 0; k < segs; k++) {
          const ka = (k / segs) * Math.PI * 2 + fi * 0.5;
          rLow.push(pushLocal(Math.cos(ka) * rad * 0.44, rad * 0.14, Math.sin(ka) * rad * 0.44, 0.5, 0.25, tmpCol.r * 0.76, tmpCol.g * 0.76, tmpCol.b * 0.76));
          rMid.push(pushLocal(Math.cos(ka) * rad * 0.62, rad * 0.58, Math.sin(ka) * rad * 0.62, 0.5, 0.70, tmpCol.r * 0.94, tmpCol.g * 0.94, tmpCol.b * 0.94));
        }
        for (let k = 0; k < segs; k++) {
          const kn = (k + 1) % segs;
          idx.push(baseV, rLow[k], rLow[kn], rLow[k], rMid[k], rMid[kn], rLow[k], rMid[kn], rLow[kn], rMid[k], topV, rMid[kn]);
        }
      } else if (kind === 'bell') {
        // 3D 立体淡冰蓝风铃草钟形花冠（绿萼托 + 圆弧钟口 + 柔润 6 瓣微翻边缘）
        const segs = 6;
        const calyxV = pushLocal(0, -rad * 0.22, 0, 0.5, 0.0, 0.18, 0.40, 0.20);
        const rNeck = [];
        const rRim = [];
        for (let k = 0; k < segs; k++) {
          const ka = (k / segs) * Math.PI * 2 + fi * 0.4;
          rNeck.push(pushLocal(Math.cos(ka) * rad * 0.42, rad * 0.22, Math.sin(ka) * rad * 0.42, 0.5, 0.35, tmpCol.r * 0.74, tmpCol.g * 0.74, tmpCol.b * 0.74));
          rRim.push(pushLocal(Math.cos(ka) * rad * 0.92, rad * 0.74, Math.sin(ka) * rad * 0.92, 0.5, 0.95, tmpCol.r * 0.96, tmpCol.g * 0.96, tmpCol.b * 0.96));
        }
        for (let k = 0; k < segs; k++) {
          const kn = (k + 1) % segs;
          idx.push(calyxV, rNeck[k], rNeck[kn], rNeck[k], rRim[k], rRim[kn], rNeck[k], rRim[kn], rNeck[kn]);
        }
        // 钟心淡香槟金小花蕊
        const stTop = pushLocal(0, rad * 0.52, 0, 0.5, 0.8, 0.56, 0.46, 0.22);
        for (let k = 0; k < segs; k++) {
          const kn = (k + 1) % segs;
          idx.push(rNeck[k], stTop, rNeck[kn]);
        }
      } else {
        // 圆瓣香槟金杯状小花（5 枚钝圆弧瓣 + 暖金花心）
        const petals = 5;
        const rotOff = fi * 0.72 + seedVal * 0.35;
        for (let p = 0; p < petals; p++) {
          const pa = rotOff + (p / petals) * Math.PI * 2;
          const ca = Math.cos(pa);
          const sa = Math.sin(pa);
          const paL = pa - 0.38;
          const paR = pa + 0.38;
          const p0 = pushLocal(ca * rad * 0.14, 0.0, sa * rad * 0.14, 0.5, 0.15, tmpCol.r * 0.76, tmpCol.g * 0.76, tmpCol.b * 0.76);
          const p1 = pushLocal(Math.cos(paL) * rad * 0.74, rad * 0.34, Math.sin(paL) * rad * 0.74, 0.18, 0.72, tmpCol.r * 0.92, tmpCol.g * 0.92, tmpCol.b * 0.92);
          const p2 = pushLocal(ca * rad * 0.86, rad * 0.42, sa * rad * 0.86, 0.5, 0.96, tmpCol.r * 0.96, tmpCol.g * 0.96, tmpCol.b * 0.96);
          const p3 = pushLocal(Math.cos(paR) * rad * 0.74, rad * 0.34, Math.sin(paR) * rad * 0.74, 0.82, 0.72, tmpCol.r * 0.92, tmpCol.g * 0.92, tmpCol.b * 0.92);
          idx.push(p0, p1, p2, p0, p2, p3);
        }
        const stTop = pushLocal(0, rad * 0.28, 0, 0.5, 1.0, 0.56, 0.46, 0.20);
        const sr = rad * 0.24;
        const ring = [];
        for (let k = 0; k < 4; k++) {
          const ka = (k / 4) * Math.PI * 2;
          ring.push(pushLocal(Math.cos(ka) * sr, rad * 0.08, Math.sin(ka) * sr, 0.5, 0.8, 0.48, 0.38, 0.16));
        }
        for (let k = 0; k < 4; k++) idx.push(ring[k], ring[(k + 1) % 4], stTop);
      }
    }
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (typeof H.applySphericalFoliageNormals === 'function') {
      // 注意：writeVertexAO: false 防止 helper 把冰蓝风铃草与香槟金花瓣冲成纯白雪团！
      H.applySphericalFoliageNormals(g, { x: 0, y: 0.12, z: 0 }, { upBias: 0.45, writeVertexAO: false });
    }
    return g;
  }

  // 自然外弯垂挂藤条曲面片（顶部锚定花箱口缘，向外柔和弧垂 + 球面法线与掠角消隐）
  const archedVineGeo = (() => {
    const g = tracker.geo(new THREE.PlaneGeometry(0.24, 0.36, 2, 5));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const t = 0.5 - y / 0.36; // 0 = 顶部, 1 = 垂梢
      p.setY(i, -t * 0.36);
      p.setZ(i, Math.sin(t * Math.PI * 0.85) * 0.065 + t * 0.025);
    }
    g.computeVertexNormals();
    if (typeof H.applySphericalFoliageNormals === 'function') {
      H.applySphericalFoliageNormals(g, { x: 0, y: -0.14, z: -0.28 }, { upBias: 0.34, innerAO: 0.80, outerAO: 1.05 });
    }
    return g;
  })();

  const sharedPlanterVineMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createTrailingVineTex(77),
    transparent: true,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.78,
  }));
  if (typeof H.injectGrazingFadeFoliageShader === 'function') {
    H.injectGrazingFadeFoliageShader(sharedPlanterVineMat, {
      grazingFade: true,
      edgeMin: 0.14,
      edgeMax: 0.34,
      doubleSideSphericalNormal: true,
      sssColor: 0xd8f4b4,
      sssStrength: 0.34,
      cacheTag: 'cl_props_vine',
    });
  }

  function buildSculptedFlowerPlanter({ w = 1.36, h = 0.34, d = 0.40, flowerHexes = [0xf4a896, 0xffe49e, 0xfff5e4], seed = 1 } = {}) {
    const pg = new THREE.Group();
    let s = (seed * 7919 + 13) % 2147483647;
    const pr = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    // 凹板镶框实木箱体 + 四角立柱 + 倒角顶沿 + 暗土层
    const body = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w - 0.06, h - 0.04, d - 0.06)), cedarWarmMat);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    const baseSkirt = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.04, 0.065, d + 0.04)), camphorDarkMat);
    baseSkirt.position.y = 0.032;
    const topRim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.08, 0.055, d + 0.08)), camphorDarkMat);
    topRim.position.y = h + 0.015;
    const soil = new THREE.Mesh(
      tracker.geo(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      soilDarkMat
    );
    soil.scale.set(w - 0.10, 0.068, d - 0.10);
    soil.position.y = h + 0.022; // 穹隆抬升内土面 4.5cm，零方砖穿帮并托起圆润花冠漫出木箱口沿
    pg.add(body, baseSkirt, topRim, soil);

    // 四角精雕木立柱
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.075, h + 0.04, 0.075)), camphorDarkMat);
      post.position.set(sx * (w * 0.5 - 0.02), h * 0.5 + 0.01, sz * (d * 0.5 - 0.02));
      pg.add(post);
    });

    // P1-4：3D 体积双层绿叶 + 淡冰蓝风铃草 / 香槟金小花 / 柔和奶油白花苞簇（零锯齿纯白糊块！）
    const palette = flowerHexes && flowerHexes.length ? flowerHexes : [0x76aed8, 0xd4ae62, 0xd0c6b2];
    const blossomGeoA = buildPlanterBlossomClusterGeo(palette, seed);
    const blossomGeoB = buildPlanterBlossomClusterGeo(palette, seed + 1);
    const tuftCount = Math.max(4, Math.round(w * 3.8));
    for (let i = 0; i < tuftCount; i++) {
      const frac = tuftCount > 1 ? i / (tuftCount - 1) : 0.5;
      const tx = (frac - 0.5) * (w - 0.28) + (pr() - 0.5) * 0.07;
      const tz = (pr() - 0.5) * (d - 0.20);
      const tuft = new THREE.Group();
      const folMesh = new THREE.Mesh(volPlanterFoliageGeo, volPlanterFoliageMat);
      folMesh.name = 'planter_box_foliage';
      const blMesh = new THREE.Mesh(i % 2 === 0 ? blossomGeoA : blossomGeoB, volPlanterBlossomMat);
      blMesh.name = 'planter_box_blossom';
      tuft.add(folMesh, blMesh);
      tuft.position.set(tx, h + 0.036, tz);
      const sc = 0.88 + pr() * 0.30;
      tuft.scale.set(sc, sc * (0.90 + pr() * 0.26), sc * 0.94);
      tuft.rotation.set((pr() - 0.5) * 0.12, pr() * Math.PI * 2, (pr() - 0.5) * 0.12);
      pg.add(tuft);
    }

    // 沿前沿自然弧垂的 4 缕高精 Alpha 镂空常春藤枝叶（微收前探弧度严防穿出北岸红木护栏档！）
    const vineCount = 4;
    for (let vi = 0; vi < vineCount; vi++) {
      const vf = (vi + 0.5) / vineCount - 0.5;
      const vx = vf * (w - 0.22) + (pr() - 0.5) * 0.06;
      const vpiv = new THREE.Group();
      vpiv.position.set(vx, h + 0.02, d * 0.5 + 0.005);
      const vMesh = new THREE.Mesh(archedVineGeo, sharedPlanterVineMat);
      const vsc = 0.72 + pr() * 0.34;
      vMesh.scale.set(vsc * 0.88, vsc * (0.82 + (vi % 2) * 0.24), 0.72);
      vMesh.rotation.y = (pr() - 0.5) * 0.35;
      vpiv.add(vMesh);
      pg.add(vpiv);
      planterVines.push({ pivot: vpiv, phase: seed * 0.7 + vi * 1.4 });
    }
    return pg;
  }

  const glowDiscTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
  const streetY = 0.01; // mainStreet 顶面精确高程
  const streetShadowY = 0.020; // 严格高于 mainStreet 顶面，零 Z-fighting

  const rainWetMats = [camphorDarkMat, cedarWarmMat, slateEaveMat];
  const baseRoughness = [0.72, 0.70, 0.62];
  const foliageItems = [];
  const scatterClusters = [];
  const interactMarkers = [];
  const maskedCrudePlaceholders = [];

  /* ==========================================================================
   * 【零】可逆替换原场景粗糙低模占位（总控 1080p 审图即时纠偏 #1）
   *   1. 杂货铺篮筐顶部 2 团低模 DodecahedronGeometry(0.32, 0) 药草球 → 替换手绘多层药草花叶簇
   *   2. 溪岸晾晒木架上 5 枚硬圆锥 ConeGeometry(0.11, 0.46, 6) → 替换细雕捆束药草与银鱼 + 编织竹匾
   * ========================================================================== */
  if (built && built.group && Array.isArray(built.group.children)) {
    const ch = built.group.children;
    for (let i = 0; i < ch.length; i++) {
      const grp = ch[i];
      if (!grp || !grp.position || !Array.isArray(grp.children)) continue;

      // 定位杂货铺 (-10.8, 0, -6.2) 内的 2 团低模药草多面体
      if (Math.abs(grp.position.x + 10.8) < 0.25 && Math.abs(grp.position.z + 6.2) < 0.25) {
        for (let k = 0; k < grp.children.length; k++) {
          const child = grp.children[k];
          if (
            child &&
            child.isMesh &&
            child.geometry &&
            child.geometry.type === 'DodecahedronGeometry' &&
            child.geometry.parameters &&
            child.geometry.parameters.radius <= 0.36
          ) {
            maskedCrudePlaceholders.push({ obj: child, prevVisible: child.visible });
            child.visible = false;
          }
        }
      }

      // 定位溪边晾晒架 (-11.20, 0, 2.55) 内的 5 枚低模硬圆锥
      if (Math.abs(grp.position.x + 11.20) < 0.25 && Math.abs(grp.position.z - 2.55) < 0.25) {
        for (let k = 0; k < grp.children.length; k++) {
          const child = grp.children[k];
          if (
            child &&
            child.isMesh &&
            child.geometry &&
            child.geometry.type === 'ConeGeometry' &&
            child.geometry.parameters &&
            child.geometry.parameters.radius <= 0.15
          ) {
            maskedCrudePlaceholders.push({ obj: child, prevVisible: child.visible });
            child.visible = false;
          }
        }
      }
    }
  }

  // 原位替换杂货铺 2 只竹篮顶部的繁茂手绘药草与洋甘菊束
  [
    { x: -12.15, z: -2.95, style: 'birch', seed: 901 },
    { x: -9.58,  z: -2.95, style: 'frostBloom', seed: 902 },
  ].forEach((hb) => {
    const herbCluster = H.createLayeredFoliageCluster(tracker, {
      variant: 'flowerbed',
      style: hb.style,
      width: 0.68,
      height: 0.44,
      depth: 0.68,
      layers: 6,
      color: 0xdff6d4,
      swayAmp: 0.032,
      seed: hb.seed,
      withShadow: false,
    });
    herbCluster.position.set(hb.x, 0.34, hb.z);
    group.add(herbCluster);
    foliageItems.push(herbCluster);
  });

  // 原位替换晾晒架 (-11.20, 0, 2.55) 上的精细药草倒挂束、银鱼干与架下竹筛匾
  const rackUpgradeGroup = new THREE.Group();
  rackUpgradeGroup.position.set(-11.20, 0, 2.55);
  const silverFishMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2ccd4,
    roughness: 0.36,
    metalness: 0.52,
  }));
  const fishShape = new THREE.Shape();
  fishShape.moveTo(0, 0.20);
  fishShape.quadraticCurveTo(0.065, 0.08, 0.042, -0.10);
  fishShape.lineTo(0.085, -0.22);
  fishShape.lineTo(0, -0.16);
  fishShape.lineTo(-0.085, -0.22);
  fishShape.lineTo(-0.042, -0.10);
  fishShape.quadraticCurveTo(-0.065, 0.08, 0, 0.20);
  const fishGeo = tracker.geo(new THREE.ExtrudeGeometry(fishShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  }));
  fishGeo.translate(0, 0, -0.012);

  const rackHangItems = [];
  for (let i = 0; i < 5; i++) {
    const piv = new THREE.Group();
    piv.position.set(-0.68 + i * 0.34, 1.64, 0);
    const twine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 5)), hempRopeMat);
    twine.position.y = -0.11;
    piv.add(twine);
    if (i % 2 === 0) {
      const herb = H.createLayeredFoliageCluster(tracker, {
        variant: 'vine',
        style: 'ivy',
        width: 0.28,
        height: 0.44,
        depth: 0.18,
        layers: 4,
        color: 0xcce8b8,
        swayAmp: 0.03,
        seed: 910 + i,
        withShadow: false,
      });
      herb.position.y = -0.18;
      piv.add(herb);
      foliageItems.push(herb);
    } else {
      const fish = new THREE.Mesh(fishGeo, silverFishMat);
      fish.position.y = -0.36;
      fish.rotation.y = (i - 2) * 0.22;
      piv.add(fish);
    }
    rackUpgradeGroup.add(piv);
    rackHangItems.push({ piv, phase: i * 1.1 });
  }
  // 架下浅口竹筛匾（配接触阴影）
  const trayGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.40, 0.08),
    new THREE.Vector2(0.38, 0.095),
    new THREE.Vector2(0.30, 0.025),
    new THREE.Vector2(0.002, 0.025),
  ], 18));
  const dryingTray = new THREE.Mesh(trayGeo, bambooMat);
  dryingTray.position.set(0, streetY + 0.01, 0.04);
  rackUpgradeGroup.add(dryingTray);
  group.add(rackUpgradeGroup);

  /* ==========================================================================
   * 【R5-1】精简东侧溪畔立式提灯（彻底清除挡住蓝白茶摊的弯颈黑灯与桥侧挤堆冗余灯！）
   * ========================================================================== */
  const carvedLanternSpecs = [
    { x: 12.92, z: 2.15, style: 'standing', height: 2.78, ry: 0.0, tag: 'east' },
  ];

  const carvedLanterns = [];
  const poolGeo = tracker.geo(new THREE.CircleGeometry(1.22, 22));
  poolGeo.rotateX(-Math.PI * 0.5);

  carvedLanternSpecs.forEach((spec, idx) => {
    const post = H.createCarvedLanternPost(tracker, {
      height: spec.height,
      style: spec.style,
      color: 0xffc668,
      glassColor: 0xffe9be,
      ironColor: 0x262932,
      goldTrim: true,
      withLight: false, // 严格遵守零新增 PointLight 铁律！
      withShadow: false,
      scale: 0.94,
    });
    post.position.set(spec.x, streetY, spec.z);
    post.rotation.y = spec.ry;
    group.add(post);

    // 显式铺设位于 mainStreet 顶面 0.010 之上的接触阴影（y = 0.020）
    const sh = H.createContactShadowDecal(tracker, { w: 1.05, d: 1.05, opacity: 0.40, y: streetShadowY });
    sh.position.set(spec.x, streetShadowY, spec.z);
    group.add(sh);

    // 外层宽幅暖金体积光晕 + 下垂柔光锥 + 双核石板暖金光池（零新增 PointLight！）
    const outerHaloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffbc5e,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const outerHalo = new THREE.Sprite(outerHaloMat);
    outerHalo.position.set(spec.x, streetY + spec.height * 0.88, spec.z);
    outerHalo.scale.set(2.25, 2.25, 1);
    group.add(outerHalo);

    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffc668,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.scale.set(1.52, 1, 1.52);
    pool.position.set(spec.x, 0.022, spec.z);
    pool.renderOrder = 4;
    group.add(pool);

    // 收集雕花提灯的发光玻璃与光晕材质，严格控曝 <= 0.84 绝不烧白
    const postEmissiveMats = new Set();
    const postHaloMats = new Set();
    post.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        if (obj.material.emissive && (obj.material.emissive.r + obj.material.emissive.g + obj.material.emissive.b) > 0.01) {
          postEmissiveMats.add(obj.material);
        } else if (obj.material.type === 'MeshBasicMaterial') {
          obj.material.color.setHex(0xf4b656);
          obj.material.toneMapped = true;
        }
      } else if (obj.isSprite && obj.material) {
        postHaloMats.add(obj.material);
      }
    });

    carvedLanterns.push({ post, poolMat, outerHaloMat, postEmissiveMats, postHaloMats, phase: idx * 1.4, tag: spec.tag });
  });

  /* ==========================================================================
   * 【R5-2】定制招牌物 ①：溪畔编织草叶小船泊岸小景（致敬原著澄岚草叶船！）
   *   - 4 艘高精编织草叶小船（ExtrudeGeometry 弯翘叶壳 + TubeGeometry 叶脉龙骨与提灯竹钩 + 控曝暖橘纸灯 + 深翡翠船底水影 AO）
   *   - 扎入河床 y = -1.10 的樟木拴船桩 + 悬垂麻绳（TubeGeometry 悬链线）
   *   - 岸边草叶编织竹篮、半成品草叶小船与油灯陶罐（位于 -4.72, 2.48）
   * ========================================================================== */
  const leafBoatTex = createLeafBoatTex(THREE, tracker);
  const boatLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: leafBoatTex,
    color: 0x70c67c,
    emissive: new THREE.Color(0x14482a),
    emissiveIntensity: 0.22,
    roughness: 0.48,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const boatRibMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ce28f,
    roughness: 0.52,
  }));

  // 泊岸草叶小船与茶点摊专用暖琥珀竹骨宣纸灯笼贴图（深棕竹骨不发光，严控防烧白！）
  const miniLanternMaps = (() => {
    const cMap = makeSafeCanvas(128, 128);
    const cEm = makeSafeCanvas(128, 128);
    if (!cMap || !cEm) return { map: null, emissiveMap: null };
    const drawPass = (ctx2, isEm) => {
      const g = ctx2.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0.0, isEm ? '#6b2c0a' : '#8b4214');
      g.addColorStop(0.26, isEm ? '#c96d1e' : '#d6822c');
      g.addColorStop(0.50, isEm ? '#e69838' : '#ebb254');
      g.addColorStop(0.74, isEm ? '#c4661a' : '#d27c28');
      g.addColorStop(1.0, isEm ? '#642808' : '#823b12');
      ctx2.fillStyle = g;
      ctx2.fillRect(0, 0, 128, 128);
      // 深棕竹骨横肋与竖骨（emissiveMap 涂纯黑绝不发光）
      ctx2.strokeStyle = isEm ? '#000000' : '#2d1609';
      ctx2.lineWidth = 2.4;
      for (let y = 22; y < 114; y += 22) {
        ctx2.beginPath(); ctx2.moveTo(0, y); ctx2.lineTo(128, y); ctx2.stroke();
      }
      ctx2.lineWidth = 3.2;
      for (let x = 0; x <= 128; x += 32) {
        ctx2.beginPath(); ctx2.moveTo(x, 0); ctx2.lineTo(x, 128); ctx2.stroke();
      }
      ctx2.fillStyle = isEm ? '#000000' : '#32190b';
      ctx2.fillRect(0, 0, 128, 10);
      ctx2.fillRect(0, 118, 128, 10);
    };
    drawPass(cMap.getContext('2d'), false);
    drawPass(cEm.getContext('2d'), true);
    const mTex = new THREE.CanvasTexture(cMap);
    if ('SRGBColorSpace' in THREE) mTex.colorSpace = THREE.SRGBColorSpace;
    mTex.needsUpdate = true;
    const eTex = new THREE.CanvasTexture(cEm);
    if ('SRGBColorSpace' in THREE) eTex.colorSpace = THREE.SRGBColorSpace;
    eTex.needsUpdate = true;
    return { map: tracker.tex(mTex), emissiveMap: tracker.tex(eTex) };
  })();

  const miniLanternPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    ...(miniLanternMaps.map ? { map: miniLanternMaps.map } : {}),
    ...(miniLanternMaps.emissiveMap ? { emissiveMap: miniLanternMaps.emissiveMap } : {}),
    color: 0xe6b676,
    emissive: new THREE.Color(0xdc7e22),
    emissiveIntensity: 0.72,
    roughness: 0.56,
  }));

  // P1-1：叶舟正下方深翡翠水面暗影椭圆（under-hull depth AO，depthWrite: false，紧贴船底消除漂浮感）
  const underHullAoTex = (() => {
    const c = makeSafeCanvas(128, 64);
    if (!c) return null;
    const ctx2 = c.getContext('2d');
    if (!ctx2) return null;
    ctx2.clearRect(0, 0, 128, 64);
    ctx2.save();
    ctx2.translate(64, 32);
    ctx2.scale(1.0, 0.50);
    const rg = ctx2.createRadialGradient(0, 0, 6, 0, 0, 58);
    rg.addColorStop(0.0, 'rgba(2, 22, 24, 0.80)');
    rg.addColorStop(0.45, 'rgba(3, 28, 30, 0.52)');
    rg.addColorStop(0.78, 'rgba(4, 34, 36, 0.16)');
    rg.addColorStop(1.0, 'rgba(4, 34, 36, 0.0)');
    ctx2.fillStyle = rg;
    ctx2.beginPath();
    ctx2.arc(0, 0, 58, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.restore();
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();
  const underHullAoGeo = tracker.geo(new THREE.PlaneGeometry(1.36, 0.44));
  underHullAoGeo.rotateX(-Math.PI * 0.5);
  const underHullAoMat = tracker.mat(new THREE.MeshBasicMaterial({
    ...(underHullAoTex ? { map: underHullAoTex } : { color: 0x021618 }),
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));

  // P0-4：真·外展收尖编织草叶船舷壳（从龙骨自然外展并在首尾优雅收尖拼合，舱底板与坐板严缩入壳内 >= 1.5cm 绝不戳出绿叶船壳！）
  const leafWallShape = new THREE.Shape();
  leafWallShape.moveTo(-0.56, 0.14);
  leafWallShape.quadraticCurveTo(-0.26, -0.02, 0.0, -0.03);
  leafWallShape.quadraticCurveTo(0.28, -0.02, 0.58, 0.16);
  leafWallShape.quadraticCurveTo(0.26, 0.125, 0.0, 0.125);
  leafWallShape.quadraticCurveTo(-0.24, 0.125, -0.56, 0.14);
  function buildPinchedLeafSideGeo(sideSign) {
    const g = tracker.geo(new THREE.ExtrudeGeometry(leafWallShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
      curveSegments: 16,
    }));
    g.translate(0, 0, -0.009);
    const pa = g.attributes.position;
    const ua = new Float32Array(pa.count * 2);
    for (let i = 0; i < pa.count; i++) {
      const vx = pa.getX(i);
      const vy = pa.getY(i);
      const vz = pa.getZ(i);
      const u = THREE.MathUtils.clamp((vx - 0.01) / 0.57, -1, 1);
      const belly = Math.pow(Math.max(0, 1.0 - u * u), 0.74);
      const keelY = -0.022 + 0.175 * u * u;
      const yNorm = THREE.MathUtils.clamp((vy - keelY) / 0.145, 0, 1);
      const flareZ = (0.040 + 0.105 * Math.pow(yNorm, 0.72)) * belly;
      pa.setXYZ(i, vx, vy + 0.015, vz + sideSign * flareZ);
      ua[i * 2] = (vx + 0.56) / 1.14;
      ua[i * 2 + 1] = (vy + 0.04) / 0.22;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(ua, 2));
    pa.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  }
  const leafLeftGeo = buildPinchedLeafSideGeo(-1);
  const leafRightGeo = buildPinchedLeafSideGeo(1);

  const keelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.15, 0),
    new THREE.Vector3(-0.22, 0.01, 0),
    new THREE.Vector3(0.0, -0.01, 0),
    new THREE.Vector3(0.24, 0.02, 0),
    new THREE.Vector3(0.58, 0.17, 0),
  ]);
  const keelGeo = tracker.geo(new THREE.TubeGeometry(keelCurve, 16, 0.024, 7, false));

  const prowHookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, 0.11, 0),
    new THREE.Vector3(0.48, 0.30, 0),
    new THREE.Vector3(0.56, 0.36, 0),
    new THREE.Vector3(0.60, 0.30, 0),
  ]);
  const prowHookGeo = tracker.geo(new THREE.TubeGeometry(prowHookCurve, 12, 0.011, 6, false));

  const miniLanternGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.01),
    new THREE.Vector2(0.056, 0.055),
    new THREE.Vector2(0.052, 0.105),
    new THREE.Vector2(0.030, 0.135),
    new THREE.Vector2(0.002, 0.142),
  ], 10));

  // 梭形收缩内舱竹底板（长 0.40m、宽 0.105m 随首尾弧收，y=0.044 严收于船壳内零穿底戳舷！）
  const boatFloorShape = new THREE.Shape();
  boatFloorShape.moveTo(-0.20, 0);
  boatFloorShape.quadraticCurveTo(-0.10, 0.052, 0.0, 0.054);
  boatFloorShape.quadraticCurveTo(0.10, 0.052, 0.20, 0);
  boatFloorShape.quadraticCurveTo(0.10, -0.052, 0.0, -0.054);
  boatFloorShape.quadraticCurveTo(-0.10, -0.052, -0.20, 0);
  const boatFloorGeo = tracker.geo(new THREE.ExtrudeGeometry(boatFloorShape, { depth: 0.016, bevelEnabled: false, curveSegments: 10 }));
  boatFloorGeo.rotateX(Math.PI * 0.5);
  boatFloorGeo.translate(0, 0.008, 0);
  // 收缩内舱竹坐板（宽 0.172m 严格内收于船舷净宽 0.206m 内，留足 >= 1.7cm 安全边距！）
  const boatSeatGeo = tracker.geo(new THREE.BoxGeometry(0.084, 0.018, 0.172));

  function buildMooredLeafBoat({ x, z, ry, scale = 1.0, stakeX, stakeZ, phase }) {
    const boatRoot = new THREE.Group();
    boatRoot.position.set(x, -0.412, z);
    boatRoot.rotation.y = ry;
    boatRoot.scale.setScalar(scale);

    // 左右外展收尖围合成水密空心舟形的编织草叶船舷
    const leftSide = new THREE.Mesh(leafLeftGeo, boatLeafMat);
    const rightSide = new THREE.Mesh(leafRightGeo, boatLeafMat);

    const keel = new THREE.Mesh(keelGeo, boatRibMat);
    const floorSlat = new THREE.Mesh(boatFloorGeo, bambooMat);
    floorSlat.position.set(0, 0.044, 0);
    const seat = new THREE.Mesh(boatSeatGeo, bambooRimMat);
    seat.position.set(-0.04, 0.088, 0);

    // 船头弧形竹灯钩 + 控曝暖橘竹骨纸灯 + 克制柔晕
    const hook = new THREE.Mesh(prowHookGeo, bambooRimMat);
    const lantern = new THREE.Mesh(miniLanternGeo, miniLanternPaperMat);
    lantern.position.set(0.60, 0.16, 0);
    const lanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.056, 0.038, 6)), camphorDarkMat);
    lanternCap.position.set(0.60, 0.31, 0);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xe89034,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0.60, 0.23, 0);
    halo.scale.set(0.28, 0.28, 1);

    // P1-1：贴近水面的船底深翡翠暗影椭圆（under-hull depth AO，depthWrite: false，紧贴船底消除漂浮感）
    const hullShadow = new THREE.Mesh(underHullAoGeo, underHullAoMat);
    hullShadow.name = 'moored_leaf_boat_under_hull_ao';
    hullShadow.position.set(0.02, -0.004, 0);
    hullShadow.renderOrder = 3;

    boatRoot.add(leftSide, rightSide, keel, floorSlat, seat, hook, lantern, lanternCap, halo, hullShadow);
    group.add(boatRoot);

    // 扎实嵌入水际河床与石岸的樟木拴船木桩 + 顶部锻铁护箍 + 铆固石岸铸铁系缆环 + 7 点自然重力悬链线麻绳（零悬空直插石壁缝！）
    if (typeof stakeX === 'number' && typeof stakeZ === 'number') {
      const stakeTopY = 0.20;
      const stakeH = 1.32;
      const stake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.092, stakeH, 10)), camphorDarkMat);
      stake.position.set(stakeX, stakeTopY - stakeH * 0.5, stakeZ);
      stake.castShadow = true;
      // 桩顶倒角铸铁护帽与箍环
      const stakeCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.062, 0.076, 0.04, 10)), forgedIronMat);
      stakeCap.position.set(stakeX, stakeTopY + 0.02, stakeZ);
      const ironBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.076, 0.014, 6, 14)), forgedIronMat);
      ironBand.rotation.x = Math.PI * 0.5;
      ironBand.position.set(stakeX, 0.13, stakeZ);
      // 紧铆于木桩临水侧的铸铁系缆圆盘座与 U 型铁环
      const ringMount = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.044, 0.052, 0.032, 10)), forgedIronMat);
      ringMount.rotation.x = Math.PI * 0.5;
      ringMount.position.set(stakeX, 0.06, stakeZ + 0.068);
      const mooringIronRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.056, 0.013, 6, 14)), forgedIronMat);
      mooringIronRing.position.set(stakeX, 0.03, stakeZ + 0.095);
      // 石岸立面同步铆入加固铸铁墙环（z = 3.405 严密贴合北岸块石驳墙外立面，视觉稳固咬合）
      const wallPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.102, 0.045, 10)), forgedIronMat);
      wallPlate.rotation.x = Math.PI * 0.5;
      wallPlate.position.set(stakeX, -0.02, 3.405);
      const wallRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.016, 6, 14)), forgedIronMat);
      wallRing.position.set(stakeX, -0.06, 3.445);
      const wrapRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.017, 6, 12)), hempRopeMat);
      wrapRing.rotation.x = Math.PI * 0.5;
      wrapRing.position.set(stakeX, 0.08, stakeZ);
      group.add(stake, stakeCap, ironBand, ringMount, mooringIronRing, wallPlate, wallRing, wrapRing);

      // 小船尾部系缆铜扣环与绕结
      const sternX = x - Math.cos(ry) * 0.48 * scale;
      const sternZ = z + Math.sin(ry) * 0.48 * scale;
      const sternEye = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.028, 0.008, 6, 10)), brassMat);
      sternEye.position.set(sternX, -0.285, sternZ);
      group.add(sternEye);

      // 7 点自然重力松弛悬链线麻绳（从木桩铸铁环垂弧轻掠水面再上翘系紧船尾铜扣，告别生硬笔直斜杆！）
      const p0 = new THREE.Vector3(stakeX, 0.02, stakeZ + 0.095);
      const pEnd = new THREE.Vector3(sternX, -0.285, sternZ);
      const ropePts = [];
      for (let s = 0; s <= 6; s++) {
        const u = s / 6;
        const px = THREE.MathUtils.lerp(p0.x, pEnd.x, u);
        const pz = THREE.MathUtils.lerp(p0.z, pEnd.z, u);
        const linY = THREE.MathUtils.lerp(p0.y, pEnd.y, u);
        const sag = 4.0 * u * (1.0 - u) * 0.24; // 清晰柔和的自然重力垂弧（最低点贴近水面 y ≈ -0.37）
        ropePts.push(new THREE.Vector3(px, Math.max(-0.375, linY - sag), pz));
      }
      const ropeCurve = new THREE.CatmullRomCurve3(ropePts);
      const ropeMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ropeCurve, 18, 0.013, 6, false)), hempRopeMat);
      group.add(ropeMesh);
    }

    return {
      root: boatRoot,
      baseX: x,
      baseY: -0.412,
      baseZ: z,
      baseRy: ry,
      haloMat,
      phase,
    };
  }

  const mooredBoats = [
    // 西泊岸主景（木桩外置 z = 3.74 清晰脱离北岸压顶石沿 3.51，配铸铁系缆环 + 悬链垂弧麻绳）
    buildMooredLeafBoat({ x: -4.85, z: 4.30, ry: 0.26, scale: 1.24, stakeX: -5.32, stakeZ: 3.74, phase: 0.2 }),
    buildMooredLeafBoat({ x: -3.55, z: 4.65, ry: -0.22, scale: 1.16, stakeX: -3.95, stakeZ: 3.74, phase: 1.9 }),
    // 东泊岸对称呼应景（木桩统一外置 z = 3.74，彻底避开 3 号船头灯与缆绳穿石）
    buildMooredLeafBoat({ x: 4.85, z: 4.32, ry: -0.28, scale: 1.22, stakeX: 4.52, stakeZ: 3.74, phase: 4.7 }),
    buildMooredLeafBoat({ x: 6.36, z: 4.76, ry: 0.16, scale: 1.12, stakeX: 6.58, stakeZ: 3.74, phase: 5.8 }),
  ];

  // 岸边编船竹篮小景（位于 x = -4.72, z = 2.48，紧靠北溪岸）
  const weavingNook = new THREE.Group();
  weavingNook.position.set(-4.72, streetY, 2.48);
  const basketGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.32, 0.18),
    new THREE.Vector2(0.35, 0.34),
    new THREE.Vector2(0.31, 0.36),
    new THREE.Vector2(0.28, 0.16),
    new THREE.Vector2(0.20, 0.03),
    new THREE.Vector2(0.002, 0.03),
  ], 16));
  const reedBasket = new THREE.Mesh(basketGeo, bambooMat);
  reedBasket.castShadow = true;
  const basketRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.335, 0.018, 6, 20)), bambooRimMat);
  basketRim.rotation.x = Math.PI * 0.5;
  basketRim.position.y = 0.35;
  weavingNook.add(reedBasket, basketRim);

  // 竹篮内斜插新鲜青绿菖蒲/草叶原料簇
  const reedBundle = H.createLayeredFoliageCluster(tracker, {
    variant: 'flowerbed',
    style: 'birch',
    width: 0.56,
    height: 0.54,
    depth: 0.56,
    layers: 5,
    color: 0xc2eab4,
    swayAmp: 0.03,
    seed: 931,
    withShadow: false,
  });
  reedBundle.position.set(0, 0.26, 0);
  weavingNook.add(reedBundle);
  foliageItems.push(reedBundle);

  // 篮旁矮竹凳 + 刚折好的小巧草叶模型舟与油纸小罐
  const lowBench = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.68, 0.06, 0.34)), cedarWarmMat);
  lowBench.position.set(0.62, 0.32, 0.04);
  [-0.24, 0.24].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.32, 0.28)), camphorDarkMat);
    leg.position.set(0.62 + lx, 0.16, 0.04);
    weavingNook.add(leg);
  });
  const sampleBoat = new THREE.Mesh(leafLeftGeo, boatLeafMat);
  sampleBoat.scale.setScalar(0.46);
  sampleBoat.position.set(0.56, 0.38, 0.04);
  sampleBoat.rotation.set(0.25, 0.35, 0);
  const oilPot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.055, 0.072, 0.12, 10)), copperMat);
  oilPot.position.set(0.84, 0.41, 0.02);
  const nookShadow = H.createContactShadowDecal(tracker, { w: 1.65, d: 0.92, opacity: 0.42, y: streetShadowY - streetY, shape: 'rect' });
  nookShadow.position.set(0.32, streetShadowY - streetY, 0.02);
  weavingNook.add(lowBench, sampleBoat, oilPot, nookShadow);
  group.add(weavingNook);

  /* ==========================================================================
   * 【R5-3】定制招牌物 ②：方案 C 12辐木轮麻布篷匠人花艺手推车 + 伴生茶点矮案（x = 10.95, z = -2.42）
   *   彻底消灭旧版蓝白条纹遮阳棚，与烤炉肉饼铺（方案 A）实现 A+C 层次混搭！
   *   避开古樟石台(z <= -3.61)与东侧路灯(12.6, -2.85)，完整保留交互点 ② @ (11.35, -0.70)
   * ========================================================================== */
  const teaStallGroup = new THREE.Group();
  teaStallGroup.name = 'chenglan_tea_weaving_stall';
  teaStallGroup.position.set(10.42, streetY, -2.42);
  group.add(teaStallGroup);

  const teaWagon = H.createArtisanWagonStall(tracker, {
    width: 2.30,
    depth: 1.40,
    tarpColor: 0xeae0cc,
    accentColor: 0x264c78,
    waresType: 'florist',
    scale: 0.90,
    withLight: false,
    withShadow: true,
  });
  teaWagon.name = 'chenglan_artisan_florist_wagon';
  teaStallGroup.add(teaWagon);

  // 车前伴生樟木茶点案台（Ultra-3A 比例校准：桌面顶高精确 0.75m 贴合 1.65m 角色人体工程学，居中于 z_local = +1.22 -> world z = -1.20，避开推车前檐与交互点！）
  const teaTableGroup = new THREE.Group();
  teaTableGroup.position.set(0, 0, 1.22);
  const tableTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.36, 0.055, 0.54)), cedarWarmMat);
  tableTop.position.set(0, 0.7225, 0);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const tableApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.085, 0.44)), camphorDarkMat);
  tableApron.position.set(0, 0.66, 0);
  [[-0.58, -0.20], [0.58, -0.20], [-0.58, 0.20], [0.58, 0.20]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.70, 0.06)), camphorDarkMat);
    leg.position.set(lx, 0.35, lz);
    leg.castShadow = true;
    const footShoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.072, 0.045, 0.072)), brassMat);
    footShoe.position.set(lx, 0.0225, lz);
    teaTableGroup.add(leg, footShoe);
  });
  const tableStretcher = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.04, 0.04)), camphorDarkMat);
  tableStretcher.position.set(0, 0.20, 0);
  teaTableGroup.add(
    tableTop,
    tableApron,
    tableStretcher,
    H.createContactShadowDecal(tracker, { w: 1.50, d: 0.68, opacity: 0.38, y: streetShadowY - streetY, shape: 'rect' })
  );
  teaStallGroup.add(teaTableGroup);

  // 桌面器物 ①：H.createTeaServiceSet 暖瓷茶碗点心组（精确落座桌面 y = 0.752）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.78,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf1e8d6,
    goldColor: 0xd9ad56,
    accentBlue: 0x245276,
  });
  teaService.position.set(-0.42, 0.752, 0.02);
  teaService.rotation.y = 0.18;
  teaTableGroup.add(teaService);

  // 桌面器物 ②：冒细白热气的双层竹蒸笼（LatheGeometry）+ 锤纹烤饼铜盘（LatheGeometry）
  const steamerGroup = new THREE.Group();
  steamerGroup.position.set(0.02, 0.752, -0.10);
  const tierGeo = tracker.geo(new THREE.CylinderGeometry(0.145, 0.145, 0.085, 18));
  const bandGeo = tracker.geo(new THREE.TorusGeometry(0.148, 0.009, 6, 20));
  for (let t = 0; t < 2; t++) {
    const tier = new THREE.Mesh(tierGeo, bambooMat);
    tier.position.y = 0.043 + t * 0.088;
    const band = new THREE.Mesh(bandGeo, bambooRimMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.082 + t * 0.088;
    steamerGroup.add(tier, band);
  }
  const lidGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.15, 0.0),
    new THREE.Vector2(0.138, 0.028),
    new THREE.Vector2(0.068, 0.052),
    new THREE.Vector2(0.002, 0.062),
  ], 18));
  const steamerLid = new THREE.Mesh(lidGeo, bambooMat);
  steamerLid.position.y = 0.176;
  const lidHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.008, 6, 12, Math.PI)), bambooRimMat);
  lidHandle.position.y = 0.232;
  steamerGroup.add(steamerLid, lidHandle);

  // 竹蒸笼袅袅细白热气 Sprite 池
  const steamerWisps = [];
  for (let i = 0; i < 6; i++) {
    const isPan = i >= 4;
    const wm = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: isPan ? 0xfff3de : 0xf7fbff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }));
    const ws = new THREE.Sprite(wm);
    if (isPan) {
      ws.position.set(0.06 + (i - 4.5) * 0.045, 0.12, 0.24);
    } else {
      ws.position.set((i - 1.5) * 0.025, 0.28 + i * 0.07, 0);
    }
    ws.scale.set(0.14, 0.18, 1);
    steamerGroup.add(ws);
    steamerWisps.push({ sprite: ws, mat: wm, phase: i * 1.35, isPan });
  }
  teaTableGroup.add(steamerGroup);

  // 烤饼铜盘与 5 枚焦糖褐立体鼓肚酥饼（紧贴 0.75m 桌面）
  const copperTrayGroup = new THREE.Group();
  copperTrayGroup.position.set(0.08, 0.752, 0.13);
  const copperPanGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.135, 0.0),
    new THREE.Vector2(0.168, 0.028),
    new THREE.Vector2(0.158, 0.032),
    new THREE.Vector2(0.125, 0.007),
    new THREE.Vector2(0.002, 0.007),
  ], 18));
  copperTrayGroup.add(new THREE.Mesh(copperPanGeo, copperMat));

  const puffedPieGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.054, 0.008),
    new THREE.Vector2(0.058, 0.018),
    new THREE.Vector2(0.054, 0.026),
    new THREE.Vector2(0.038, 0.033),
    new THREE.Vector2(0.018, 0.036),
    new THREE.Vector2(0.002, 0.038),
  ], 16));
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2 + 0.22;
    const pie = new THREE.Mesh(puffedPieGeo, pastryGoldMat);
    pie.position.set(Math.cos(a) * 0.062, 0.008 + (p % 2) * 0.010, Math.sin(a) * 0.062);
    pie.rotation.set((p % 2 === 0 ? 0.08 : -0.06), a, (p - 2) * 0.05);
    pie.castShadow = true;
    copperTrayGroup.add(pie);
  }
  teaTableGroup.add(copperTrayGroup);

  // 桌面器物 ③：H.createDetailedBookstack 澄岚镇志手抄册与草叶编织图谱
  const weavingBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.64,
    seed: 82,
    withShadow: true,
  });
  weavingBooks.position.set(0.42, 0.752, 0.02);
  weavingBooks.rotation.y = -0.28;
  teaTableGroup.add(weavingBooks);

  // 摊前两张提亮暖蜜橡木茶凳（精准对齐茶桌 z = -1.20，座高精确校准至 0.44m！）
  const stoolHoneyTopMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc28f58,
    map: warmPlankMap,
    bumpMap: walnutBump,
    bumpScale: 0.012,
    roughnessMap: walnutRough,
    roughness: 0.62,
    metalness: 0.03,
  }));
  const stoolHoneyLegMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8f623c,
    map: warmPlankMap,
    bumpMap: walnutBump,
    bumpScale: 0.012,
    roughness: 0.68,
    metalness: 0.03,
  }));
  [[9.48, -1.20], [11.36, -1.20]].forEach(([sx, sz]) => {
    const sg = new THREE.Group();
    sg.position.set(sx, streetY, sz);
    const seat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.19, 0.045, 14)), stoolHoneyTopMat);
    seat.position.y = 0.418;
    seat.castShadow = true;
    seat.receiveShadow = true;
    sg.add(seat);
    // 三腿加固矮横拉档圆环（严密咬合在三根斜腿中下部 y = 0.15）
    const stretcher = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.122, 0.015, 6, 18)), stoolHoneyLegMat);
    stretcher.rotation.x = Math.PI * 0.5;
    stretcher.position.y = 0.15;
    stretcher.castShadow = true;
    sg.add(stretcher);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.3;
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 8)), stoolHoneyLegMat);
      leg.position.set(Math.cos(a) * 0.13, 0.21, Math.sin(a) * 0.13);
      leg.rotation.z = -Math.cos(a) * 0.12;
      leg.rotation.x = Math.sin(a) * 0.12;
      sg.add(leg);
    }
    sg.add(H.createContactShadowDecal(tracker, { w: 0.64, d: 0.64, opacity: 0.38, y: streetShadowY - streetY }));
    group.add(sg);
  });

  /* ==========================================================================
   * 【R5-4】定制招牌物 ③：大公告栏与《澄岚水镇悬赏图》迁至镇西空墙净空位（x = -16.85, z = -3.05, ry = 0）
   *   彻底撤离公会右窗与肉饼摊左柱/烤炉间的窄缝，坐落镇西半木商屋前空墙净空位，零挡窗零碰撞！
   * ========================================================================== */
  const galleryGroup = new THREE.Group();
  galleryGroup.name = 'chenglan_scenic_gallery';
  galleryGroup.position.set(-16.85, streetY, -2.84);
  galleryGroup.rotation.y = 0;
  group.add(galleryGroup);

  galleryGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.68, d: 1.15, opacity: 0.44, y: streetShadowY - streetY, shape: 'rect' })
  );

  // Ultra-3A 八角斜面倒角青石柱础（告别简陋方砖！）
  const galPlinthGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.185, 0.07),
    new THREE.Vector2(0.162, 0.11),
    new THREE.Vector2(0.155, 0.18),
    new THREE.Vector2(0.125, 0.24),
    new THREE.Vector2(0.002, 0.25),
  ], 8));
  galPlinthGeo.rotateY(Math.PI / 8);
  [-1.08, 1.08].forEach((px) => {
    const plinth = new THREE.Mesh(galPlinthGeo, bluestoneMat);
    plinth.position.set(px, 0, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 2.22, 0.13)), camphorDarkMat);
    post.position.set(px, 1.22, 0);
    post.castShadow = true;
    const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.18, 0.045, 0.18)), brassMat);
    collar.position.set(px, 2.26, 0);
    galleryGroup.add(plinth, post, collar);
  });

  const galBack = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.08, 1.28, 0.09)), camphorDarkMat);
  galBack.position.set(0, 1.44, 0);
  galBack.castShadow = true;
  const galLedge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.075, 0.20)), cedarWarmMat);
  galLedge.position.set(0, 0.78, 0.04);
  const galTopBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.10, 0.22)), camphorDarkMat);
  galTopBeam.position.set(0, 2.16, 0);
  galleryGroup.add(galBack, galLedge, galTopBeam);

  // 青瓦双坡防雨小檐
  const eaveF = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.56, 0.075, 0.52)), slateEaveMat);
  eaveF.position.set(0, 2.40, 0.18);
  eaveF.rotation.x = 0.44;
  eaveF.castShadow = true;
  const eaveB = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.56, 0.075, 0.48)), slateEaveMat);
  eaveB.position.set(0, 2.40, -0.16);
  eaveB.rotation.x = -0.44;
  const eaveRidge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.58, 0.065, 0.085)), brassMat);
  eaveRidge.position.set(0, 2.54, 0.01);
  galleryGroup.add(eaveF, eaveB, eaveRidge);

  // 左侧主画卷：清晰重绘《澄岚水镇悬赏图》+ 雕刻金边木框 + 顶部暖黄黄铜展画灯杆
  const bountyMapTex = createChenglanBountyMapTex(THREE, tracker, H);
  const mapFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.94, 0.055)), brassMat);
  mapFrame.position.set(-0.34, 1.44, 0.055);
  const mapPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.16, 0.86)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: bountyMapTex, roughness: 0.62, metalness: 0.04 }))
  );
  mapPlane.position.set(-0.34, 1.44, 0.086);
  const lightBarStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6)), brassMat);
  lightBarStem.rotation.x = Math.PI * 0.5;
  lightBarStem.position.set(-0.34, 1.98, 0.12);
  const lightBarHood = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.54, 8)), brassMat);
  lightBarHood.rotation.z = Math.PI * 0.5;
  lightBarHood.position.set(-0.34, 1.98, 0.20);
  const galGlowStripMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffdf9a }));
  const galGlowStrip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.014, 0.02)), galGlowStripMat);
  galGlowStrip.position.set(-0.34, 1.96, 0.20);
  galleryGroup.add(mapFrame, mapPlane, lightBarStem, lightBarHood, galGlowStrip);

  // 右侧展区：手绘澄岚镇风物布告
  const chronTex = createChenglanChronicleTex(THREE, tracker, H);
  const chronFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.94, 0.045)), brassMat);
  chronFrame.position.set(0.62, 1.44, 0.055);
  const chronPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.65, 0.87)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: chronTex, roughness: 0.68, metalness: 0.04 }))
  );
  chronPlane.position.set(0.62, 1.44, 0.082);
  galleryGroup.add(chronFrame, chronPlane);

  // 公告栏下方立体雕花木花箱 + 3D 绿叶/淡冰蓝风铃草/香槟金/柔和奶油白花苞（严控反照率 <= 0.82）
  const galPlanter = buildSculptedFlowerPlanter({
    w: 1.48,
    h: 0.30,
    d: 0.36,
    flowerHexes: [0x7cb0d8, 0xd4ae62, 0xd0c6b2],
    seed: 941,
  });
  galPlanter.position.set(0, 0, 0.24);
  galleryGroup.add(galPlanter);

  /* ==========================================================================
   * 【R6】次级微细节：岸边立体雕木花箱 + 湿石岸缘自然散落物
   * ========================================================================== */

  // 1. 溪岸 3 组立体雕木花箱（西花箱微调至 -5.82, w=1.10 为左码头白桦树池 (-7.35, 2.34) 留足 >= 0.46m 净空，零穿模！）
  [
    { x: -5.82, z: 2.32, w: 1.10, hexes: [0x76aed8, 0xd4ae62, 0xd0c6b2], seed: 951 },
    { x:  6.22, z: 2.38, w: 1.16, hexes: [0x82b6dc, 0xcfa458, 0xd2c8b6], seed: 952 },
    { x: 11.45, z: 2.34, w: 1.24, hexes: [0x6a9cd0, 0xd4b064, 0xcdc4b2], seed: 953 },
  ].forEach((pb) => {
    const pg = buildSculptedFlowerPlanter({
      w: pb.w,
      h: 0.34,
      d: 0.38,
      flowerHexes: pb.hexes,
      seed: pb.seed,
    });
    pg.position.set(pb.x, streetY, pb.z);
    pg.add(
      H.createContactShadowDecal(tracker, { w: pb.w + 0.24, d: 0.62, opacity: 0.40, y: streetShadowY - streetY, shape: 'rect' })
    );
    group.add(pg);
  });

  // 2. 为保留的 2 组街边净空花箱补缀清爽绿藤（同步南移至 [0.75, -2.62] 与 [14.25, -2.62] 严密贴合脱离北路缘石的花箱前沿！）
  [
    { x: 0.75,  z: -2.62, style: 'ivy', seed: 961 },
    { x: 14.25, z: -2.62, style: 'ivy', seed: 964 },
  ].forEach((eb) => {
    const fl = H.createLayeredFoliageCluster(tracker, {
      variant: 'vine',
      style: eb.style,
      width: 0.92,
      height: 0.38,
      depth: 0.15,
      layers: 4,
      seed: eb.seed,
      swayAmp: 0.042,
      withShadow: false,
    });
    fl.position.set(eb.x, 0.44, eb.z);
    group.add(fl);
    foliageItems.push(fl);
  });

  // 3. 湿石岸缘自然散落物（H.createGroundScatterCluster：花瓣、枫柳落叶、湿润溪卵石、柔和岸石青苔）
  const scatterSpecs = [
    // 飘落花瓣：散落于茶点摊、镇西画廊与溪岸花箱周边（y = 0.024 严高于 mainStreet 0.010）
    { x: 11.05, z: -1.45, opts: { type: 'petals', count: 22, width: 3.2, depth: 1.5, scale: 0.98, y: 0.024, seed: 201 } },
    { x: -16.85, z: -2.45, opts: { type: 'petals', count: 18, radius: 1.6, scale: 0.94, y: 0.024, seed: 202 } },
    { x: -5.45, z: 2.10,  opts: { type: 'petals', count: 20, radius: 2.0, scale: 0.96, y: 0.024, seed: 203 } },
    // 枫柳落叶：沿着桥头石板、古樟树前与溪岸飘散
    { x: 9.65,  z: -1.65, opts: { type: 'leaves', count: 24, width: 4.8, depth: 2.2, scale: 0.92, y: 0.024, seed: 301 } },
    { x: -0.25, z: 2.15,  opts: { type: 'leaves', count: 18, width: 5.2, depth: 1.1, scale: 0.88, y: 0.024, seed: 302 } },
    { x: -13.2, z: 1.95,  opts: { type: 'leaves', count: 18, width: 4.6, depth: 1.2, scale: 0.90, y: 0.024, seed: 303 } },
    // （P1-2：已彻底移除石板主街与肉饼摊前无底影的扁灰椭圆石片贴纸 pebbles，还青石板街干净干爽的石材铺装质感）
    // 柔和岸石青苔枕（自然替代原场景 28 块粗糙十二面体青苔；井台青苔同步迁至 -5.85, -2.55）
    { x: -10.5, z: 3.12,  opts: { type: 'moss', count: 18, width: 14.0, depth: 0.46, scale: 0.72, color: 0x3a6b42, y: 0.16, seed: 501 } },
    { x: 11.2,  z: 3.12,  opts: { type: 'moss', count: 16, width: 13.0, depth: 0.46, scale: 0.72, color: 0x3f7044, y: 0.16, seed: 502 } },
    { x: -5.85, z: -2.55, opts: { type: 'moss', count: 10, radius: 1.55, scale: 0.56, color: 0x3b6c40, y: 0.12, seed: 503 } },
  ];

  scatterSpecs.forEach((sc) => {
    const cluster = H.createGroundScatterCluster(tracker, sc.opts);
    cluster.position.set(sc.x, sc.yOff || 0, sc.z);
    if (sc.flattenY) cluster.scale.y = sc.flattenY;
    group.add(cluster);
    scatterClusters.push(cluster);
  });

  /* ==========================================================================
   * 【R8】2 处原著澄岚旅居日常 [E] 微交互（间距全部 >= 2.88m，严格位于 walkBounds 内）
   *   1. chenglan_moored_leaf_boats @ (-4.65, +1.55) r = 1.70
   *   2. chenglan_tea_weaving_stall @ (+7.05, -0.95) r = 1.65
   * ========================================================================== */
  const fxState = {
    boatBurstTimer: 0,
    boatBurstTotal: 4.4,
    boatDialogIdx: 0,

    teaBurstTimer: 0,
    teaBurstTotal: 4.2,
    teaDialogIdx: 0,
  };

  const mooredBoatLines = [
    '几艘用新鲜菖蒲与宽叶折好的草叶小船静静泊在岸边，船头系着小巧的暖黄油纸灯。麻绳随水波一紧一松，映得整条澄岚溪都软和下来。',
    '竹篮里还留着半折好的宽叶和一卷细麻线。……白天在北林和影豺周旋，傍晚蹲在溪边看人折草叶小船，这种反差倒意外地让人安心。',
    '水面上几盏迷你纸灯轻轻晃着，把岸石的倒影扯成一缕缕暖金色。不用压着魔力算计魔兽的扑击路线，只听溪水声发会儿呆，其实挺奢侈的。',
    '折草叶船的手艺看着简单，可要让船身在溪里漂得稳又不进水，叶脉的折痕得掐得很准。改天回霁馆，顺手折两只带给霁岚看看吧。',
  ];

  const teaWeavingLines = [
    '木牌上画着草叶船的三步折法，旁边写着「桂花芝麻烤饼四铜，青梅温茶两铜」。竹蒸笼掀开一角，白气混着桂花香往鼻尖直钻。',
    '案头上摊着一本翻旧了的《澄岚风物志》，书页里夹着干枯的樟树叶。页边有人用炭笔记着：暮色放船最宜从北岸石埠顺流送出。',
    '铜盘里的芝麻烤饼烤得焦黄酥脆。……霁岚今早又在院里扫完砂地就盯着空账本叹气，一会儿不如多买两块热饼带回霁馆当晚点。',
    '端起青花暖瓷杯吹了吹热气，青梅茶微酸带甜，正好压住春风里的干燥尘味。在澄岚住下的这三个月，大概是逃离王都后最平静的一段日子了。',
  ];

  // 永久隐藏全部悬浮硬棱八面体，地环仅在玩家靠近（< 2.15m）时柔显，远离严格 opacity = 0
  function addPropMarker(x, z, color) {
    const m = H.createFloorMarker(tracker, { color, radius: 0.66, isPortal: false });
    let ringMesh = null;
    let ringMat = null;
    if (m.group && Array.isArray(m.group.children)) {
      for (let i = 0; i < m.group.children.length; i++) {
        const ch = m.group.children[i];
        if (!ch || !ch.isMesh) continue;
        if (ch.geometry && ch.geometry.type === 'OctahedronGeometry') {
          ch.visible = false;
        } else if (ch.material && ch.material.uniforms && ch.material.uniforms.uOpacity) {
          ringMesh = ch;
          ringMat = ch.material;
          ringMat.uniforms.uOpacity.value = 0;
          ringMesh.visible = false;
        }
      }
    }
    m.group.position.set(x, 0.015, z); // 严格浮于 mainStreet 0.010 之上
    group.add(m.group);
    interactMarkers.push({ marker: m, x, z, ringMesh, ringMat });
  }
  addPropMarker(-4.65, 1.55, 0x86efac);
  addPropMarker(11.35, -0.70, 0xfcd34d);

  const interactables = [
    {
      id: 'chenglan_moored_leaf_boats',
      label: '细看溪畔泊岸的草叶小船与纸灯',
      prompt: '按 [E] 俯身细看溪畔泊岸的草叶小船与暖纸灯',
      x: -4.65,
      z: 1.55,
      radius: 1.70,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.boatBurstTimer = fxState.boatBurstTotal;
        playSfx('water');
        scheduleEvent(0.24, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xffcf78, intensity: 4.0, x: -4.55, y: 0.6, z: 4.25 });

        const msg = mooredBoatLines[fxState.boatDialogIdx % mooredBoatLines.length];
        fxState.boatDialogIdx++;
        notify(msg, 4600);
      },
    },
    {
      id: 'chenglan_tea_weaving_stall',
      label: '驻足茶点小摊翻看草叶编织图谱与价目',
      prompt: '按 [E] 驻足暖灯茶点摊 · 翻看草叶编织图谱与价目',
      x: 11.35,
      z: -0.70,
      radius: 1.65,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        fxState.teaBurstTimer = fxState.teaBurstTotal;
        playSfx('paper');
        scheduleEvent(0.26, () => playSfx('chime'));
        triggerAtmospherePulse({ color: 0xfde08a, intensity: 3.8, x: 11.05, y: 1.6, z: -2.32 });

        const msg = teaWeavingLines[fxState.teaDialogIdx % teaWeavingLines.length];
        fxState.teaDialogIdx++;
        notify(msg, 4600);
      },
    },
  ];

  /* ==========================================================================
   * 实时动态更新循环 update(dt, elapsed, env)（零每帧 GC）与完整释放 dispose()
   * ========================================================================== */
  let steamClock = 0;
  const flutterEnv = { windStrength: 0.3 };

  function update(dt, elapsed, env) {
    const safeEnv = env || {};
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const rain = safeEnv.rainIntensity || 0;
    const wind = safeEnv.windStrength ?? 0.30;
    const dusk = safeEnv.duskFactor || 0;
    const night = safeEnv.nightFactor || 0;
    const warmLv = 0.32 + dusk * 0.66 + night * 1.02;

    // 1. 驱动安全延迟事件队列
    for (let i = scheduledEvents.length - 1; i >= 0; i--) {
      scheduledEvents[i].timeLeft -= safeDt;
      if (scheduledEvents[i].timeLeft <= 0) {
        const fn = scheduledEvents[i].fn;
        scheduledEvents.splice(i, 1);
        try { fn(); } catch (_) {}
      }
    }

    // 2. 交互高亮衰减
    let boatBoost = 0;
    if (fxState.boatBurstTimer > 0) {
      fxState.boatBurstTimer = Math.max(0, fxState.boatBurstTimer - safeDt);
      boatBoost = Math.sin((1 - fxState.boatBurstTimer / fxState.boatBurstTotal) * Math.PI);
    }
    let teaBoost = 0;
    if (fxState.teaBurstTimer > 0) {
      fxState.teaBurstTimer = Math.max(0, fxState.teaBurstTimer - safeDt);
      teaBoost = Math.sin((1 - fxState.teaBurstTimer / fxState.teaBurstTotal) * Math.PI);
    }

    // 3. 雨天露天木面/瓦檐微湿高光
    for (let i = 0; i < rainWetMats.length; i++) {
      rainWetMats[i].roughness = THREE.MathUtils.lerp(baseRoughness[i], baseRoughness[i] * 0.46, rain);
    }

    // 4. 溪街雕花木铁提灯柱烛芯微颤 + 湿石暖黄倒影光池（严格控曝 <= 0.84 零烧白）
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'boat' ? boatBoost : cl.tag === 'tea' ? teaBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);
      for (const em of cl.postEmissiveMats) {
        em.emissiveIntensity = Math.min(0.84, em.emissiveIntensity);
      }
      for (const hm of cl.postHaloMats) {
        hm.opacity = Math.min(0.15, hm.opacity);
      }
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + cl.phase);
      if (cl.outerHaloMat) {
        cl.outerHaloMat.opacity = Math.min(0.20, (0.05 + warmLv * 0.09 + tagBoost * 0.06) * breath);
      }
      cl.poolMat.opacity = Math.min(
        0.38,
        (0.08 + warmLv * 0.16 + rain * 0.10 + tagBoost * 0.10) * breath
      );
    }

    // 5. 泊岸草叶小船随水波轻浮摇摆与船头纸灯微颤（严格控曝 <= 0.86，外层光晕 <= 0.14）
    miniLanternPaperMat.emissiveIntensity = Math.min(
      0.86,
      (0.46 + warmLv * 0.28 + boatBoost * 0.12 + teaBoost * 0.08) * (0.95 + 0.05 * Math.sin(elapsed * 5.2))
    );
    for (let i = 0; i < mooredBoats.length; i++) {
      const b = mooredBoats[i];
      const waveAmp = 1.0 + wind * 0.35 + boatBoost * 0.35;
      b.root.position.y = b.baseY + Math.sin(elapsed * 2.1 + b.phase) * 0.014 * waveAmp;
      b.root.position.z = b.baseZ + Math.cos(elapsed * 1.15 + b.phase) * 0.032;
      b.root.rotation.z = Math.sin(elapsed * 1.85 + b.phase) * 0.042 * waveAmp;
      b.root.rotation.x = Math.cos(elapsed * 1.55 + b.phase) * 0.030 * waveAmp;
      b.root.rotation.y = b.baseRy + Math.sin(elapsed * 0.9 + b.phase) * 0.050;

      const glowFlicker = 0.92 + 0.08 * Math.sin(elapsed * 5.4 + b.phase);
      b.haloMat.opacity = Math.min(0.14, (0.07 + warmLv * 0.05 + boatBoost * 0.03) * glowFlicker);
    }

    // 6. 茶点摊热气（单调时钟）、竹蒸笼与烤盘细白炊气、蓝染布帘、书堆铜书签与晾晒架微摆
    steamClock += safeDt * (1.0 + teaBoost * 0.95);
    teaService.update(steamClock);
    weavingBooks.update(elapsed);

    for (let i = 0; i < steamerWisps.length; i++) {
      const sw = steamerWisps[i];
      const cyc = ((steamClock * 0.38 + sw.phase) % 1.0);
      if (sw.isPan) {
        sw.sprite.position.y = 0.08 + cyc * 0.36;
        sw.sprite.position.x = 0.08 + Math.sin(elapsed * 1.8 + sw.phase) * 0.05 + cyc * wind * 0.12;
        const sc = 0.12 + cyc * (0.20 + teaBoost * 0.08);
        sw.sprite.scale.set(sc, sc * 1.2, 1);
        sw.mat.opacity = Math.sin(cyc * Math.PI) * (0.22 + teaBoost * 0.16);
      } else {
        sw.sprite.position.y = 0.28 + cyc * 0.42;
        sw.sprite.position.x = Math.sin(elapsed * 1.6 + sw.phase) * 0.045 + cyc * wind * 0.14;
        const sc = 0.10 + cyc * (0.18 + teaBoost * 0.08);
        sw.sprite.scale.set(sc, sc * 1.25, 1);
        sw.mat.opacity = Math.sin(cyc * Math.PI) * (0.24 + teaBoost * 0.18);
      }
    }

    if (typeof teaWagon.update === 'function') teaWagon.update(elapsed, safeEnv);
    for (let i = 0; i < rackHangItems.length; i++) {
      const rh = rackHangItems[i];
      rh.piv.rotation.z = Math.sin(elapsed * (2.1 + wind * 2.2) + rh.phase) * (0.04 + wind * 0.09);
    }

    // 7. 花箱垂藤、岸缘散落物与玩家靠近才柔显的地环（零悬浮菱形 Debug 标、零每帧临时对象分配）
    for (let i = 0; i < foliageItems.length; i++) {
      foliageItems[i].update(elapsed, safeEnv);
    }
    const vineAmp = 0.045 + wind * 0.085;
    for (let i = 0; i < planterVines.length; i++) {
      const pv = planterVines[i];
      pv.pivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 1.6) + pv.phase) * vineAmp;
      pv.pivot.rotation.x = Math.cos(elapsed * 1.3 + pv.phase) * vineAmp * 0.45;
    }
    flutterEnv.windStrength = (boatBoost > 0.05 || teaBoost > 0.05) ? Math.max(wind, 0.56) : wind;
    for (let i = 0; i < scatterClusters.length; i++) {
      scatterClusters[i].update(elapsed, flutterEnv);
    }
    const playerX = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : -0.2;
    const playerZ = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : 0.8;
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.marker.update(elapsed);
      if (im.ringMat) {
        const dist = Math.hypot(playerX - im.x, playerZ - im.z);
        const fade = THREE.MathUtils.clamp((2.15 - dist) / 1.15, 0, 1);
        const smooth = fade * fade * (3 - 2 * fade);
        const op = smooth * 0.28;
        im.ringMat.uniforms.uOpacity.value = op;
        if (im.ringMesh) im.ringMesh.visible = op > 0.004;
      }
    }
  }

  function dispose() {
    for (let i = 0; i < maskedCrudePlaceholders.length; i++) {
      try {
        maskedCrudePlaceholders[i].obj.visible = maskedCrudePlaceholders[i].prevVisible;
      } catch (_) {}
    }
    maskedCrudePlaceholders.length = 0;
    scheduledEvents.length = 0;
    foliageItems.length = 0;
    planterVines.length = 0;
    scatterClusters.length = 0;
    interactMarkers.length = 0;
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
