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

export const SCENE_META = Object.freeze({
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

export function buildScene(THREE, ctx) {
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

  // 通用辅助：绘制中式/边陲木质匾额与店招
  function makePlaqueTex({
    title,
    sub = '',
    bg = '#3b2416',
    frame = '#d4a656',
    ink = '#fff7e0',
    badge = null,
    w = 512,
    h = 192,
  }) {
    return makeCanvasTex(w, h, (c, cw, ch) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, cw, ch);
      // 木纹细丝
      for (let y = 0; y < ch; y += 6) {
        c.fillStyle = y % 12 === 0 ? 'rgba(255,235,200,0.04)' : 'rgba(12,6,2,0.09)';
        c.fillRect(0, y, cw, 3);
      }
      c.strokeStyle = frame;
      c.lineWidth = 10;
      c.strokeRect(10, 10, cw - 20, ch - 20);
      c.lineWidth = 3;
      c.strokeRect(22, 22, cw - 44, ch - 44);
      // 角钉装饰
      c.fillStyle = frame;
      [[30, 30], [cw - 30, 30], [30, ch - 30], [cw - 30, ch - 30]].forEach(([px, py]) => {
        c.beginPath();
        c.arc(px, py, 5, 0, Math.PI * 2);
        c.fill();
      });
      if (badge === 'axes') {
        // 冒险者公会交叉双斧纹章
        const cx = 74;
        const cy = ch * 0.5;
        c.save();
        c.strokeStyle = '#f5d07a';
        c.fillStyle = '#cbd5e1';
        c.lineWidth = 6;
        [-0.65, 0.65].forEach((ang) => {
          c.save();
          c.translate(cx, cy);
          c.rotate(ang);
          c.beginPath();
          c.moveTo(0, -36);
          c.lineTo(0, 36);
          c.stroke();
          c.beginPath();
          c.arc(10, -18, 16, -Math.PI * 0.45, Math.PI * 0.45);
          c.lineTo(2, -18);
          c.closePath();
          c.fill();
          c.restore();
        });
        c.restore();
      } else if (badge === 'bamboo') {
        // 霁馆素雅竹枝纹
        c.strokeStyle = '#7dd3fc';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(58, ch - 32);
        c.lineTo(66, 36);
        c.stroke();
        c.fillStyle = '#bae6fd';
        [[70, 74, 0.4], [52, 92, -0.5], [72, 114, 0.35]].forEach(([bx, by, rot]) => {
          c.save();
          c.translate(bx, by);
          c.rotate(rot);
          c.beginPath();
          c.ellipse(0, 0, 14, 4, 0, 0, Math.PI * 2);
          c.fill();
          c.restore();
        });
      }
      c.fillStyle = ink;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const tx = badge ? cw * 0.56 : cw * 0.5;
      c.font = `bold ${sub ? 48 : 62}px "STKaiti", "KaiTi", "SimSun", Georgia, serif`;
      c.fillText(title, tx, sub ? ch * 0.41 : ch * 0.52);
      if (sub) {
        c.fillStyle = '#fde68a';
        c.font = 'bold 26px "Microsoft YaHei", sans-serif';
        c.fillText(sub, tx, ch * 0.74);
      }
    });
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

  // 1.2 青石板主街（P1-2：晴天强制干爽温润石板质感 roughness >= 0.84, metalness <= 0.04, envMapIntensity <= 0.25，雨天再开启湿滑与湿地面反光！）
  const cobbleSrc = worldTex?.wetCobble?.();
  const streetMap = cobbleSrc?.map ? cloneTex(cobbleSrc.map, 16, 2.2) : null;
  const streetWetRough = cloneOptTex(cobbleSrc?.roughnessMap || worldTex?.roughness?.cobble, 16, 2.2);
  const streetNorm = cloneOptTex(cobbleSrc?.map?.userData?.normalMap || worldTex?.normals?.cobble, 16, 2.2);
  const streetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc8c5be,
    ...(streetMap ? { map: streetMap } : {}),
    ...(streetNorm ? { normalMap: streetNorm, normalScale: new THREE.Vector2(0.72, 0.72) } : {}),
    roughnessMap: null, // 晴天不挂 wetCobble 的 0.09 镜面水洼粗糙度图，彻底告别晴天油腻反光！
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.22,
  }));
  const mainStreet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 0.12, 6.4)), streetMat);
  mainStreet.name = 'chenglan_main_street';
  mainStreet.position.set(0, -0.05, -0.05);
  mainStreet.receiveShadow = true;
  root.add(mainStreet);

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
      streetMat.roughness = 0.88;
      streetMat.metalness = 0.02;
      streetMat.envMapIntensity = 0.22;
      if (streetWetStateIsRain) {
        streetWetStateIsRain = false;
        streetMat.roughnessMap = null;
        streetMat.needsUpdate = true;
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
      streetMat.roughness = THREE.MathUtils.lerp(0.84, 0.38, rClamped);
      streetMat.metalness = THREE.MathUtils.lerp(0.02, 0.06, rClamped);
      streetMat.envMapIntensity = THREE.MathUtils.lerp(0.24, 0.72, rClamped);
      if (!streetWetStateIsRain && streetWetRough) {
        streetWetStateIsRain = true;
        streetMat.roughnessMap = streetWetRough;
        streetMat.needsUpdate = true;
      }
    }
  }
  if (controlledWetOverlay) {
    controlledWetOverlay.update = syncStreetWeatherWetness;
    controlledWetOverlay.userData.update = syncStreetWeatherWetness;
  }

  // 石砌路缘与运河石砌堤岸驳墙（全挂高精手绘灰岩驳岸/踏步漫反射贴图 + Sobel 法线 + 世界米制 UV 映射，彻底告别灰塑料拉伸！）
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
  limestoneQuayCanvas.width = 256;
  limestoneQuayCanvas.height = 256;
  {
    const lc = limestoneQuayCanvas.getContext('2d');
    lc.fillStyle = '#585f66';
    lc.fillRect(0, 0, 256, 256);
    let ls = 33819;
    const lr = () => { ls = (ls * 16807) % 2147483647; return (ls - 1) / 2147483646; };
    const rows = 5;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      let x = -(r % 2) * 34;
      const wetTint = r >= 3 ? 0.84 : 1.0;
      while (x < 256) {
        const bw = 54 + Math.floor(lr() * 34);
        const base = Math.round((158 + (lr() - 0.5) * 28) * wetTint);
        const warm = Math.round((lr() - 0.35) * 14);
        const gCol = lc.createLinearGradient(x, r * rh, x, (r + 1) * rh);
        gCol.addColorStop(0.0, `rgb(${base + warm + 8}, ${base + 8}, ${base - warm + 10})`);
        gCol.addColorStop(0.55, `rgb(${base + warm}, ${base + 2}, ${base - warm + 5})`);
        gCol.addColorStop(1.0, `rgb(${base + warm - 14}, ${base - 10}, ${base - warm - 6})`);
        lc.fillStyle = gCol;
        lc.fillRect(x + 2, r * rh + 2, bw - 4, rh - 4);
        // 精细凿石微纹理与浅灰岩晶斑
        for (let k = 0; k < 10; k++) {
          lc.fillStyle = k % 2 === 0 ? 'rgba(235,242,248,0.14)' : 'rgba(32,40,48,0.18)';
          lc.fillRect(x + 5 + lr() * (bw - 12), r * rh + 5 + lr() * (rh - 12), 4 + lr() * 10, 2 + lr() * 4);
        }
        // 上沿受光倒角高光与底缝暗槽
        lc.fillStyle = 'rgba(242,247,252,0.22)';
        lc.fillRect(x + 3, r * rh + 3, bw - 6, 3);
        lc.fillStyle = 'rgba(22,28,34,0.38)';
        lc.fillRect(x + 3, (r + 1) * rh - 5, bw - 6, 3);
        x += bw;
      }
    }
    // 水际潮润青苔与石灰水渍纹理
    for (let i = 0; i < 36; i++) {
      const mx = lr() * 256;
      const my = 148 + lr() * 108;
      const rad = 10 + lr() * 24;
      const mg = lc.createRadialGradient(mx, my, 2, mx, my, rad);
      mg.addColorStop(0, i % 3 === 0 ? 'rgba(54, 92, 60, 0.34)' : 'rgba(42, 58, 66, 0.28)');
      mg.addColorStop(1, 'rgba(42, 58, 66, 0)');
      lc.fillStyle = mg;
      lc.beginPath();
      lc.arc(mx, my, rad, 0, Math.PI * 2);
      lc.fill();
    }
  }
  const limestoneQuayTex = new THREE.CanvasTexture(limestoneQuayCanvas);
  limestoneQuayTex.wrapS = THREE.RepeatWrapping;
  limestoneQuayTex.wrapT = THREE.RepeatWrapping;
  if ('SRGBColorSpace' in THREE) limestoneQuayTex.colorSpace = THREE.SRGBColorSpace;
  limestoneQuayTex.anisotropy = 4;
  limestoneQuayTex.needsUpdate = true;
  tracker.tex(limestoneQuayTex);
  const limestoneQuayNorm = createSobelNormalTex(limestoneQuayCanvas, 3.0, 1, 1);

  const limestoneStepTex = cloneTex(limestoneQuayTex, 1, 1);
  const limestoneStepNorm = cloneOptTex(limestoneQuayNorm, 1, 1);
  const limestoneStepRough = cloneOptTex(worldTex?.roughness?.ashlar || worldTex?.roughness?.cobble, 1.4, 1.4);
  const limestoneStepMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd0d6dc,
    map: limestoneStepTex,
    ...(limestoneStepNorm ? { normalMap: limestoneStepNorm, normalScale: new THREE.Vector2(0.92, 0.92) } : {}),
    ...(limestoneStepRough ? { roughnessMap: limestoneStepRough } : {}),
    roughness: 0.86,
    metalness: 0.03,
    envMapIntensity: 0.24,
  }));
  const wetLimestoneStepMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb6c0c6,
    map: limestoneStepTex,
    ...(limestoneStepNorm ? { normalMap: limestoneStepNorm, normalScale: new THREE.Vector2(0.96, 0.96) } : {}),
    ...(limestoneStepRough ? { roughnessMap: limestoneStepRough } : {}),
    roughness: 0.74,
    metalness: 0.04,
    envMapIntensity: 0.28,
  }));

  const quayBankRough = cloneOptTex(worldTex?.roughness?.ashlar, 1.2, 1.2);
  const stoneBankMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc2bab0,
    map: limestoneQuayTex,
    ...(limestoneQuayNorm ? { normalMap: limestoneQuayNorm, normalScale: new THREE.Vector2(0.96, 0.96) } : {}),
    ...(quayBankRough ? { roughnessMap: quayBankRough } : {}),
    roughness: 0.86,
    metalness: 0.03,
    envMapIntensity: 0.24,
  }));
  const bluestoneCurbTex = cloneTex(limestoneQuayTex, 1, 1);
  const bluestoneCurbNorm = cloneOptTex(limestoneQuayNorm, 1, 1);
  const curbMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xbac4ce,
    map: bluestoneCurbTex,
    ...(bluestoneCurbNorm ? { normalMap: bluestoneCurbNorm, normalScale: new THREE.Vector2(0.84, 0.84) } : {}),
    ...(quayBankRough ? { roughnessMap: quayBankRough } : {}),
    roughness: 0.86,
    metalness: 0.03,
    envMapIntensity: 0.24,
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
  // ExtrudeGeometry 使用世界米制 UV（0..length），故压顶灰岩贴图 repeat 取 0.58×0.85（每块约 1.7m），彻底消除 936 倍 Mipmap 灰糊！
  const copingGraniteTex = cloneTex(limestoneQuayTex, 0.58, 0.85);
  const copingGraniteNorm = cloneOptTex(limestoneQuayNorm, 0.58, 0.85);
  const copingGraniteRough = cloneOptTex(worldTex?.roughness?.ashlar, 0.58, 0.85);
  const copingGraniteMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xc8d0d8,
    map: copingGraniteTex,
    ...(copingGraniteNorm ? { normalMap: copingGraniteNorm, normalScale: new THREE.Vector2(0.88, 0.88) } : {}),
    ...(copingGraniteRough ? { roughnessMap: copingGraniteRough } : {}),
    roughness: 0.85,
    metalness: 0.03,
    envMapIntensity: 0.24,
  }));
  const darkMortarMat = makePbrMat({
    color: 0x7b8591,
    roughness: 0.90,
    metalness: 0.04,
  }, 'ashlar', 4, 2, 0.35);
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

  const pierGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(0.46, 1.12, 0.18)), 0.46, 1.12, 0.18, 1.1, 1.1);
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
    // [0..3] 木拱桥四盏纺锤和纸灯笼（悬臂灯芯精确世界坐标，温润琥珀丝缎竖向倒影柱）
    { x: -1.80, y: 1.26, z: 3.12, color: 0xff8c2b, baseIntensity: 0.92, bridgeIdx: 0 },
    { x:  1.80, y: 1.26, z: 3.12, color: 0xff8c2b, baseIntensity: 0.92, bridgeIdx: 1 },
    { x: -1.80, y: 1.26, z: 9.35, color: 0xff8c2b, baseIntensity: 0.62, bridgeIdx: 2 },
    { x:  1.80, y: 1.26, z: 9.35, color: 0xff8c2b, baseIntensity: 0.62, bridgeIdx: 3 },
    // [4..7] props.js 4 艘泊岸编织草叶小船船头暖橘小纸灯精确坐标（同步泊位 z = 4.30..4.76）
    { x: -4.13, y: -0.06, z: 4.11, color: 0xff9234, baseIntensity: 0.34, bridgeIdx: -1 },
    { x: -2.87, y: -0.06, z: 4.80, color: 0xff9234, baseIntensity: 0.34, bridgeIdx: -1 },
    { x:  5.55, y: -0.06, z: 4.52, color: 0xff9234, baseIntensity: 0.34, bridgeIdx: -1 },
    { x:  7.02, y: -0.06, z: 4.65, color: 0xff9234, baseIntensity: 0.34, bridgeIdx: -1 },
    // [8..10] 3 艘常驻漂流草叶小船动态船头灯槽位（每帧实时跟随船头移动）
    { x: -3.15, y: -0.06, z: 5.55, color: 0xff9a3c, baseIntensity: 0.38, bridgeIdx: -1, driftSlot: 0 },
    { x:  3.60, y: -0.06, z: 5.45, color: 0xff9a3c, baseIntensity: 0.38, bridgeIdx: -1, driftSlot: 1 },
    { x:  6.65, y: -0.06, z: 5.85, color: 0xff9a3c, baseIntensity: 0.38, bridgeIdx: -1, driftSlot: 2 },
    // [11] 东侧渡口立式雕花提灯
    { x:  13.45, y: 2.45, z: 2.62, color: 0xff9e44, baseIntensity: 0.44, bridgeIdx: -1 },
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

  // 水2方案：物理镜面微风清溪水体 + 真实 3D 岸灯竖向丝缎倒影（lightPositions）+ 尖头苇叶船水波（boats / setBoats）
  const water = H.createWaterPlane(tracker, {
    width: 80,
    depth: 6.7,
    preset: 'creek',
    shallowColor: 0x116662,
    deepColor: 0x052834,
    bedStyle: 'pebble',
    bedColor: 0x103c3c,
    banks: { left: false, right: false, near: true, far: true },
    flowDir: [1.0, 0.0],
    flowSpeed: 0.36,
    maxDepth: 2.05,
    waveAmp: 0.18,
    moonPath: true,
    lightPositions: creekLanternSpecs.map((l) => ({
      x: l.x,
      y: l.y,
      z: l.z,
      color: l.color,
      intensity: l.baseIntensity * 0.72,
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
    if (water.uniforms.uReflStrength) water.uniforms.uReflStrength.value = 0.54;
    if (water.uniforms.uNormalStrength) water.uniforms.uNormalStrength.value = 0.56;
    if (water.uniforms.uFoamStrength) water.uniforms.uFoamStrength.value = 0.28;
    if (water.uniforms.uCausticStrength) water.uniforms.uCausticStrength.value = 0.62;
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
  const bridgeApron = new THREE.Mesh(bridgeApronGeo, limestoneStepMat);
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
    // 转角交替长短隅石（欧式古城立面标志细节）
    if (quoinsH > h + 0.4) {
      const rows = Math.floor((quoinsH - h - 0.18) / 0.42);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
        for (let r = 0; r < rows; r++) {
          const isLongX = r % 2 === 0;
          const qx = isLongX ? 0.36 : 0.22;
          const qz = isLongX ? 0.22 : 0.36;
          const q = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(qx, 0.34, qz)), r % 2 === 0 ? copingGraniteMat : curbMat);
          q.position.set(sx * (w * 0.5 - qx * 0.5 + 0.05), h + 0.28 + r * 0.42, sz * (d * 0.5 - qz * 0.5 + 0.05));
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

  // 辅助函数：厚实雕刻木框招牌 + 锻铁吊环与侧挂暖透毛玻璃壁灯（全镇招牌统一精工规格！）
  const signFrostedGlassMats = [];
  function buildCarvedSignboard({
    tex,
    w = 2.4,
    h = 0.86,
    depth = 0.16,
    doubleSided = false,
    withChains = false,
    chainH = 0.28,
    withSconces = false,
  }) {
    const sg = new THREE.Group();
    const back = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.12, h + 0.12, depth)), darkTimberMat);
    back.castShadow = true;
    sg.add(back);

    // 厚实凸起雕刻外框四边框 + 顶部压檐帽 + 四角黄铜角钉
    const trimD = depth + 0.07;
    const railH = 0.09;
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.26, railH, trimD + 0.04)), darkTimberMat);
    topRail.position.y = h * 0.5 + railH * 0.5;
    const topCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.34, 0.055, trimD + 0.09)), warmWoodMat);
    topCrown.position.y = h * 0.5 + railH + 0.02;
    const botRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w + 0.22, railH * 0.9, trimD)), darkTimberMat);
    botRail.position.y = -(h * 0.5 + railH * 0.45);
    const leftStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.10, h + 0.16, trimD)), darkTimberMat);
    leftStile.position.x = -(w * 0.5 + 0.05);
    const rightStile = leftStile.clone();
    rightStile.position.x = w * 0.5 + 0.05;
    sg.add(topRail, topCrown, botRail, leftStile, rightStile);

    const bossGeo = tracker.geo(new THREE.SphereGeometry(0.036, 8, 6));
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => {
      const b = new THREE.Mesh(bossGeo, brassFittingsMat);
      b.position.set(sx * (w * 0.5 + 0.05), sy * (h * 0.5 + 0.04), trimD * 0.5);
      sg.add(b);
    });

    const faceMat = tracker.mat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.50, metalness: 0.04 }));
    const frontFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w, h)), faceMat);
    frontFace.position.z = depth * 0.5 + 0.008;
    sg.add(frontFace);
    if (doubleSided) {
      const backFace = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(w, h)), faceMat);
      backFace.position.z = -(depth * 0.5 + 0.008);
      backFace.rotation.y = Math.PI;
      sg.add(backFace);
    }

    // 锻铁吊环与挂链
    if (withChains) {
      const ringGeo = tracker.geo(new THREE.TorusGeometry(0.045, 0.013, 6, 12));
      [-w * 0.38, w * 0.38].forEach((cx) => {
        const ring = new THREE.Mesh(ringGeo, quayIronMat);
        ring.position.set(cx, h * 0.5 + railH + 0.06, 0);
        const link = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.014, chainH, 6)), quayIronMat);
        link.position.set(cx, h * 0.5 + railH + 0.08 + chainH * 0.5, 0);
        sg.add(ring, link);
      });
    }

    // 左右两侧锻铁弯臂毛玻璃壁灯（P0-2：严控自发光 <= 0.78 + 锻铁竖笼肋 + 压低光晕 <= 0.14，杜绝死白光斑！）
    if (withSconces) {
      const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xe6b472,
        emissive: new THREE.Color(0xdc7e22),
        emissiveIntensity: 0.62,
        transparent: true,
        opacity: 0.88,
        roughness: 0.42,
      }));
      const wickMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xf2a43c }));
      const scRibGeoSmall = tracker.geo(new THREE.CylinderGeometry(0.0065, 0.0065, 0.23, 4));
      [-1, 1].forEach((side) => {
        const sx = side * (w * 0.5 + 0.30);
        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * (w * 0.5 + 0.08), 0.10, -0.02),
          new THREE.Vector3(sx, 0.22, 0.14),
          new THREE.Vector3(sx, 0.12, 0.20),
        ]);
        sg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 10, 0.018, 6, false)), quayIronMat));
        const loop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.032, 0.009, 5, 10)), brassFittingsMat);
        loop.position.set(sx, 0.09, 0.20);
        const hood = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.125, 0.09, 6)), quayIronMat);
        hood.position.set(sx, 0.03, 0.20);
        const glass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.088, 0.068, 0.22, 6)), glassMat);
        glass.position.set(sx, -0.10, 0.20);
        const wick = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 8, 6)), wickMat);
        wick.position.set(sx, -0.11, 0.20);
        const base = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.072, 0.06, 6)), quayIronMat);
        base.rotation.x = Math.PI;
        base.position.set(sx, -0.24, 0.20);
        for (let rk = 0; rk < 4; rk++) {
          const ra = (rk / 4) * Math.PI * 2 + Math.PI * 0.25;
          const rib = new THREE.Mesh(scRibGeoSmall, quayIronMat);
          rib.position.set(sx + Math.cos(ra) * 0.082, -0.10, 0.20 + Math.sin(ra) * 0.082);
          sg.add(rib);
        }
        const haloMat = tracker.mat(new THREE.SpriteMaterial({
          map: worldTex.glowDisc(),
          color: 0xe89034,
          transparent: true,
          opacity: 0.12,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const halo = new THREE.Sprite(haloMat);
        halo.position.set(sx, -0.10, 0.20);
        halo.scale.set(0.54, 0.54, 1);
        sg.add(loop, hood, glass, wick, base, halo);
        signFrostedGlassMats.push({ glassMat, haloMat });
      });
    }
    return sg;
  }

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
  // 「澄岚镇」游戏内统一画风中世纪町门浮雕门牌（接入 plaque_medieval_town，双面朝向东西官道）
  const townPlaqueBoard = typeof H.createHeraldicPlaqueMesh === 'function'
    ? (() => {
        const grp = new THREE.Group();
        const frontP = H.createHeraldicPlaqueMesh(tracker, {
          textureKey: 'plaque_medieval_town',
          width: 2.36,
          height: 0.84,
          depth: 0.08,
          title: '澄 岚 镇',
          subtitle: 'CHENGLAN TOWN',
          frameStyle: 'wood',
          mounting: 'wall',
        });
        frontP.position.z = 0.05;
        const backP = H.createHeraldicPlaqueMesh(tracker, {
          textureKey: 'plaque_medieval_town',
          width: 2.36,
          height: 0.84,
          depth: 0.08,
          title: '澄 岚 镇',
          subtitle: 'CHENGLAN TOWN',
          frameStyle: 'wood',
          mounting: 'wall',
        });
        backP.position.z = -0.05;
        backP.rotation.y = Math.PI;
        grp.add(frontP, backP);
        return grp;
      })()
    : buildCarvedSignboard({
        tex: makePlaqueTex({
          title: '澄 岚 镇',
          bg: '#341f14',
          frame: '#e2b661',
          ink: '#fff7e0',
        }),
        w: 2.36,
        h: 0.84,
        depth: 0.16,
        doubleSided: true,
        withChains: true,
        chainH: 0.22,
      });
  townPlaqueBoard.position.set(0, 5.05, 0.02);
  townGate.add(gateBeamMain, gateBeamTop, gateRoof, townPlaqueBoard);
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
  // 店门与二层暖窗（双开百叶 + 铁艺花篮）
  const grDoor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.45, 2.35, 0.14)), darkWoodMat);
  grDoor.position.set(0, 1.18, 2.42);
  addWarmWindow(grocery, -1.8, 3.65, 2.51, 1.12, 1.22, 0, { shutterMat: shutterBlueMat });
  addWarmWindow(grocery, 1.8, 3.65, 2.51, 1.12, 1.22, 0, { shutterMat: shutterBlueMat });
  addWarmWindow(grocery, -1.85, 1.45, 2.42, 1.02, 1.02, 0, { shutters: false, flowerBox: true });
  // 杂货铺统一画风中世纪门牌（接入 plaque_medieval_town）
  const grSign = typeof H.createHeraldicPlaqueMesh === 'function'
    ? H.createHeraldicPlaqueMesh(tracker, {
        textureKey: 'plaque_medieval_town',
        width: 2.38,
        height: 0.84,
        depth: 0.14,
        title: '澄 岚 杂 货',
        subtitle: '药草 · 粗盐 · 旅途补给',
        frameStyle: 'wood',
        mounting: 'wall',
      })
    : buildCarvedSignboard({
        tex: makePlaqueTex({
          title: '澄 岚 杂 货',
          sub: '药草 · 粗盐 · 旅途补给',
          bg: '#1e3a5f',
          frame: '#e2c275',
          ink: '#f8fafc',
        }),
        w: 2.38,
        h: 0.84,
        depth: 0.14,
        withSconces: true,
      });
  grSign.position.set(0, 3.08, 3.92);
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
  grocery.add(grBase, grUpper, grRoof, porchRoof, grDoor, grSign);
  root.add(grocery);

  // 1.9 樟木村古井重塑（x: -7.0, z: -3.6，多级八角石阶 + 错缝石砌青苔法线 + 厚楔形石沿 + 斜撑榫卯手摇辘轳实木铁箍桶，告别救生圈/白圆饼/塑料桶！）
  const mossyMasonryCanvas = document.createElement('canvas');
  mossyMasonryCanvas.width = 256;
  mossyMasonryCanvas.height = 256;
  {
    const mc = mossyMasonryCanvas.getContext('2d');
    mc.fillStyle = '#4e504b';
    mc.fillRect(0, 0, 256, 256);
    let ms = 90211;
    const mr = () => { ms = (ms * 16807) % 2147483647; return (ms - 1) / 2147483646; };
    const rows = 6;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      let x = -(r % 2) * 28;
      while (x < 256) {
        const bw = 44 + Math.floor(mr() * 28);
        const shade = 132 + Math.floor((mr() - 0.5) * 34);
        const warm = Math.floor(mr() * 14);
        mc.fillStyle = `rgb(${shade + warm}, ${shade + 4}, ${shade - 8})`;
        mc.fillRect(x + 2, r * rh + 2, bw - 4, rh - 4);
        // 块石凿面微高光与底影
        mc.fillStyle = 'rgba(255,250,235,0.14)';
        mc.fillRect(x + 3, r * rh + 3, bw - 6, 4);
        mc.fillStyle = 'rgba(20,22,18,0.28)';
        mc.fillRect(x + 3, (r + 1) * rh - 5, bw - 6, 3);
        x += bw;
      }
    }
    // 底部与石缝湿润青苔斑痕
    for (let i = 0; i < 42; i++) {
      const mx = mr() * 256;
      const my = 128 + mr() * 128;
      const rad = 10 + mr() * 26;
      const mg = mc.createRadialGradient(mx, my, 2, mx, my, rad);
      mg.addColorStop(0, 'rgba(62, 102, 54, 0.56)');
      mg.addColorStop(0.6, 'rgba(54, 88, 48, 0.28)');
      mg.addColorStop(1, 'rgba(54, 88, 48, 0)');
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
  const mossyMasonryNorm = createSobelNormalTex(mossyMasonryCanvas, 3.0, 2.4, 1.2);

  const wellStoneLightMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: mossyMasonryTex,
    ...(mossyMasonryNorm ? { normalMap: mossyMasonryNorm, normalScale: new THREE.Vector2(0.85, 0.85) } : {}),
    color: 0xc8c2b6,
    roughness: 0.84,
    metalness: 0.04,
  }));
  const wellStoneDarkMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: mossyMasonryTex,
    ...(mossyMasonryNorm ? { normalMap: mossyMasonryNorm, normalScale: new THREE.Vector2(0.92, 0.92) } : {}),
    color: 0xa39f94,
    roughness: 0.88,
    metalness: 0.05,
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
  wellGroup.position.set(-7.0, 0, -3.6);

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

  const wellStep1 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.64, 1.72, 0.14, 8)), wellStoneDarkMat);
  wellStep1.rotation.y = Math.PI / 8;
  wellStep1.position.y = 0.07;
  wellStep1.receiveShadow = true;
  const wellStep2 = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(1.32, 1.38, 0.14, 8)), wellStoneLightMat);
  wellStep2.rotation.y = Math.PI / 8;
  wellStep2.position.y = 0.20;
  wellStep2.receiveShadow = true;
  wellGroup.add(wellStep1, wellStep2);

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
  const wellCrossBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.16, 0.18)), darkTimberMat);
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
  const wellRoof = buildGableRoof(2.55, 1.80, 0.88, wellRoofMat, { eaveZ: 0.28, eaveX: 0.30, withCresting: false });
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
  // 灰岩正门二级倒角石阶（世界米制灰岩 PBR 块石肌理）与贴合石拱曲线的圆拱双开橡木包铁大门
  const gStep1Geo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(3.2, 0.22, 1.15)), 3.2, 0.22, 1.15, 1.5, 1.0);
  const gStep1 = new THREE.Mesh(gStep1Geo, limestoneStepMat);
  gStep1.position.set(0, 0.11, 3.35);
  gStep1.receiveShadow = true;
  const gStep2Geo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(2.7, 0.22, 0.72)), 2.7, 0.22, 0.72, 1.5, 1.0);
  const gStep2 = new THREE.Mesh(gStep2Geo, limestoneStepMat);
  gStep2.position.set(0, 0.33, 3.12);
  gStep2.receiveShadow = true;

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

  // 公会正门横匾（接入动漫精饰雕木门牌 plaque_medieval_town，完美适配 3.36×1.00 宽匾比例、零双层重影！）
  const guildPlaqueBoard = typeof H.createHeraldicPlaqueMesh === 'function'
    ? H.createHeraldicPlaqueMesh(tracker, {
        textureKey: 'plaque_medieval_town',
        width: 3.36,
        height: 1.08,
        depth: 0.14,
        title: '澄岚冒险者公会',
        subtitle: 'CHENGLAN GUILD',
        frameStyle: 'oak',
        mounting: 'wall',
      })
    : buildCarvedSignboard({
        tex: makePlaqueTex({
          title: '澄岚冒险者公会',
          sub: 'CHENGLAN GUILD',
          bg: '#342014',
          frame: '#eab308',
          ink: '#fef3c7',
          badge: 'axes',
          w: 640,
          h: 200,
        }),
        w: 3.40,
        h: 0.98,
        depth: 0.16,
        withSconces: true,
      });
  guildPlaqueBoard.position.set(0, 3.86, 3.24);

  // 公会正立面木框纹章盾牌（优先读取 GPT 定制贴图 crest_adventurer_guild，无图时优雅回退手绘双斧星盾！）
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
  guild.add(gFloor1, gFloor2, gRoof, gStep1, gStep2, gDoorGroup, guildPlaqueBoard, guildCrestGroup, gChimney, gChimCap);
  root.add(guild);

  // 1.11 热气肉饼烤炉铺（方案 A：3A 中世纪半木石板瓦烤炉铺 H.createMedievalTimberKiosk，彻底消灭现代红白条纹遮阳棚！）
  // 精准落位于 (4.05, 0, -4.45)：y = 0 稳坐石基，西距公会东墙 >= 0.30m，东距古樟花台 >= 1.60m，南让北路缘零挡道！
  const pieStall = H.createMedievalTimberKiosk(tracker, {
    width: 3.10,
    depth: 1.85,
    height: 3.18,
    withOven: true,
    waresType: 'pie',
    signTextureKey: 'sign_pie_stall',
    bannerTextureKey: 'banner_chenglan_town',
    roofTint: 0x3b4858,
    woodTint: 0x5a3820,
    scale: 1.0,
    withLight: false,
    withShadow: true,
  });
  pieStall.name = 'chenglan_meat_pie_stall';
  pieStall.position.set(4.30, 0, -4.45);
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
        st === strandCount - 1 ? redRopeMat : hempBraidMat
      );
      grp.add(strand);
    }
    if (withShide) {
      // 5 片清晰雪白锯齿纸垂，沿古樟正面弧面紧贴注连绳垂悬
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

  camphorSquare.add(
    buildTrunkHuggingShimenawa(3.36, 3, 0.032, true),
    buildTrunkHuggingShimenawa(3.08, 2, 0.021, false)
  );

  // 8 枚暖木色毛笔汉字祈福绘马木牌 + 同轮廓五角木框（精准贴合古樟中上主干表皮 y ∈ [2.74, 3.39]，0 悬空清晰入画！）
  const emaBlessings = [
    { col1: '澄岚平安', col2: '岁岁安澜', stamp: '澄' },
    { col1: '风顺舟安', col2: '百病皆消', stamp: '祈' },
    { col1: '北林归安', col2: '丰年康乐', stamp: '福' },
  ];
  const wishMats = emaBlessings.map((bl) => {
    const tex = makeCanvasTex(256, 256, (c, cw, ch) => {
      // 温润明朗暖桧木底色（#d8aa6c -> #b07f46，在树干暗褐表皮上清晰醒目，保留浓墨反差）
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
      // 贴合五角绘马轮廓的内饰深褐细边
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
      // 加粗高反差浓墨竖排汉字祈福词
      c.fillStyle = '#140904';
      c.strokeStyle = 'rgba(20, 9, 4, 0.55)';
      c.lineWidth = 1.4;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '900 38px "STKaiti", "KaiTi", "FangSong", "Noto Serif CJK SC", "Microsoft YaHei", serif';
      for (let i = 0; i < bl.col1.length; i++) {
        c.fillText(bl.col1[i], cw * 0.66, 86 + i * 39);
        c.strokeText(bl.col1[i], cw * 0.66, 86 + i * 39);
      }
      c.font = '900 31px "STKaiti", "KaiTi", "FangSong", "Noto Serif CJK SC", "Microsoft YaHei", serif';
      c.fillStyle = '#1e0e06';
      for (let i = 0; i < bl.col2.length; i++) {
        c.fillText(bl.col2[i], cw * 0.36, 92 + i * 35);
        c.strokeText(bl.col2[i], cw * 0.36, 92 + i * 35);
      }
      // 左下朱红篆印落款
      c.fillStyle = '#9f1d14';
      c.fillRect(34, ch - 64, 32, 32);
      c.fillStyle = '#fef3c7';
      c.font = 'bold 19px "STKaiti", "KaiTi", serif';
      c.fillText(bl.stamp, 50, ch - 48);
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
    const knot = new THREE.Mesh(emaKnotGeo, redRopeMat);
    knot.scale.setScalar(knotScale);
    knot.rotation.y = Math.PI * 0.5;
    const string = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.006, 0.006, cordLen, 5)), redRopeMat);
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

  // R9 P2-1：8 枚暖木色贴干祈愿绘马上移至古樟主干中上可见黄金段（主注连绳 y = 3.36 + 辅麻绳 y = 3.08，精确表面吸附，maxMinSurfDist <= 0.020m，0 悬空！）
  const trunkEmaRings = [
    // 上环主注连绳 y = 3.36（4 枚错位于 5 片雪白锯齿纸垂之间，正面醒目入画）
    { y: 3.36, a: -0.74, cord: 0.046, tilt: -0.5 },
    { y: 3.36, a: -0.32, cord: 0.052, tilt:  0.4 },
    { y: 3.36, a:  0.23, cord: 0.046, tilt: -0.4 },
    { y: 3.36, a:  0.70, cord: 0.052, tilt:  0.5 },
    // 下环辅麻绳 y = 3.08（4 枚错缝排布，底部严格 >= 2.74m，完整落于 [2.70, 3.60] 区间）
    { y: 3.08, a: -0.96, cord: 0.044, tilt:  0.5 },
    { y: 3.08, a: -0.44, cord: 0.050, tilt: -0.4 },
    { y: 3.08, a:  0.04, cord: 0.044, tilt:  0.3 },
    { y: 3.08, a:  0.54, cord: 0.050, tilt: -0.5 },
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
  // 「霁馆」厚实雕刻木框靛蓝竹韵木匾
  const jikanPlaqueTex = makePlaqueTex({
    title: '霁  馆',
    bg: '#1c2f42',
    frame: '#93c5fd',
    ink: '#f0f9ff',
    badge: 'bamboo',
  });
  const jikanPlaque = buildCarvedSignboard({
    tex: jikanPlaqueTex,
    w: 1.75,
    h: 0.66,
    depth: 0.12,
  });
  jikanPlaque.position.set(0, 3.08, 0.18);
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

  jikanGate.add(jRoof, jikanPlaque, bambooCluster, jikanHall, jhPlinthWrap, jhTimberFrame, jikanHallRoof);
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
  const ngSignTex = makePlaqueTex({
    title: '北 林 闸 口',
    sub: '防兽木栅 · 结伴通行',
    bg: '#2c1e15',
    frame: '#34d399',
    ink: '#ecfdf5',
  });
  const ngSign = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.85, 0.66)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: ngSignTex, roughness: 0.6 }))
  );
  ngSign.position.set(0, 3.65, 0.18);
  northGate.add(ngCross, ngSign);
  root.add(northGate);

  // 1.15 通往萤尾羊山丘的春夜花径石阶（出口 glow_sheep_hill: x: 18.2, z: 2.0 对应地标，补齐灰岩 PBR）
  const hillPath = new THREE.Group();
  hillPath.position.set(19.0, 0, 2.25);
  const hillStepGeo = scaleBoxUvs(tracker.geo(new THREE.BoxGeometry(0.85, 0.14, 1.35)), 0.85, 0.14, 1.35, 1.2, 0.9);
  for (let s = 0; s < 3; s++) {
    const st = new THREE.Mesh(hillStepGeo, limestoneStepMat);
    st.position.set(s * 0.65, s * 0.08, s * 0.22);
    st.receiveShadow = true;
    hillPath.add(st);
  }
  const hillPost = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.07, 1.9, 6)), darkTimberMat);
  hillPost.position.set(0.3, 0.95, 0.85);
  const hillSignTex = makePlaqueTex({
    title: '萤尾羊山丘 ↗',
    bg: '#1c3b36',
    frame: '#a7f3d0',
    ink: '#ecfdf5',
    w: 384,
    h: 128,
  });
  const hillSign = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(1.32, 0.44)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: hillSignTex, roughness: 0.55 }))
  );
  hillSign.position.set(0.32, 1.62, 0.92);
  hillSign.rotation.y = -0.38;
  hillPath.add(hillPost, hillSign);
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

  // 外科精修：北岸 4 株垂柳微调前移 (+Z) 并收敛水平冠幅（spreadXZ = 0.72~0.76），确保完全脱离左侧木屋竖招牌/斜支架、左双头路灯与右侧木长椅！
  createWeepingWillow(-14.65, 2.34, 0.86, 1, { withStonePit: true, liftCanopy: 0.24, trimSignSide: 1, spreadXZ: 0.74 });
  createWeepingWillow(-9.15,  2.38, 0.74, 2, { withStonePit: true, liftCanopy: 0.40, trimSignSide: -1, spreadXZ: 0.65 });
  createWeepingWillow(9.45,   2.34, 0.82, 3, { withStonePit: true, liftCanopy: 0.28, spreadXZ: 0.72 });
  createWeepingWillow(14.85,  2.34, 0.86, 4, { withStonePit: true, liftCanopy: 0.24, spreadXZ: 0.74 });
  createWeepingWillow(-12.8,  10.35, 1.08, 5, { withStonePit: false });
  createWeepingWillow(12.2,   10.35, 1.05, 6, { withStonePit: false });

  // 镇外林木点缀（利用 H.createStylizedTree）
  [
    [-23.5, -5.8, 'oak', 1.15, 11],
    [-22.2, 3.6, 'mapleRed', 0.95, 12],
    [22.8, -5.2, 'birch', 1.1, 13],
    [23.5, 4.0, 'oak', 1.05, 14],
    [16.8, -11.5, 'birch', 1.25, 15],
    [-14.5, -13.0, 'mapleRed', 1.2, 16],
  ].forEach(([tx, tz, style, scale, seed]) => {
    const tr = H.createStylizedTree(tracker, { style, scale, seed, inPlanter: false });
    tr.group.position.set(tx, 0, tz);
    root.add(tr.group);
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
      (Math.hypot(x + 7.0, z + 3.6) < 2.25) ||
      (Math.abs(x + 2.6) < 5.0 && z < -2.8) ||
      (Math.abs(x - 4.2) < 2.95 && z > -6.3 && z < -2.6) ||
      (Math.abs(x - 4.5) < 3.4 && z < -6.4) ||
      (Math.hypot(x - 9.8, z + 5.15) < 2.15) ||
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
    new THREE.Vector2(0.062, 0.95),
    new THREE.Vector2(0.076, 1.00),
    new THREE.Vector2(0.056, 1.05),
    new THREE.Vector2(0.048, 1.66),
    new THREE.Vector2(0.068, 1.72),
    new THREE.Vector2(0.042, 1.82),
    new THREE.Vector2(0.002, 1.88),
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
    lg.position.set(lc.x, 0, lc.z);

    const plinth = new THREE.Mesh(blPlinthGeo, copingGraniteMat);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const post = new THREE.Mesh(blPostGeo, quayIronMat);
    post.castShadow = true;
    const collarRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.012, 6, 14)), brassFittingsMat);
    collarRing.rotation.x = Math.PI * 0.5;
    collarRing.position.y = 1.00;
    const finialBall = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.044, 10, 8)), brassFittingsMat);
    finialBall.position.y = 1.88;

    // P0-3：悬臂加长至 0.35m（灯帽距桥栏仍 >= 15cm）+ 卷草铁臂内收至 x <= 0.082m，彻底脱离铜宝塔帽 >= 6.1cm（大风摆动仍 >= 4.6cm）！
    const armDir = lc.x < 0 ? 1 : -1;
    const armReach = 0.35;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.72, 0),
      new THREE.Vector3(armDir * 0.11, 1.87, 0),
      new THREE.Vector3(armDir * 0.26, 1.89, 0),
      new THREE.Vector3(armDir * armReach, 1.79, 0),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.018, 7, false)), quayIronMat);
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.48, 0),
      new THREE.Vector3(armDir * 0.042, 1.56, 0),
      new THREE.Vector3(armDir * 0.078, 1.69, 0),
      new THREE.Vector3(armDir * 0.082, 1.79, 0),
      new THREE.Vector3(armDir * 0.048, 1.75, 0),
    ]);
    const scrollMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.011, 6, false)), quayIronMat);
    const hookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.008, 5, 10)), brassFittingsMat);
    hookRing.position.set(armDir * armReach, 1.77, 0);

    const paperMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: paperLanternTex,
      emissiveMap: paperLanternEmissiveTex,
      color: 0xe6b472,
      emissive: new THREE.Color(0xd9761c),
      emissiveIntensity: 0.64,
      roughness: 0.64,
    }));
    const swayPivot = new THREE.Group();
    swayPivot.position.set(armDir * armReach, 1.75, 0);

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
      color: 0xe88d32,
      transparent: true,
      opacity: 0.13,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.39;
    halo.scale.set(0.82, 0.82, 1);
    swayPivot.add(copperCap, topCollar, lanternBody, bambooCage, botCollar, tasselBead, tassel, halo);

    let ptLight = null;
    if (lc.withLight) {
      ptLight = new THREE.PointLight(0xffa448, 1.15, 11.0, 1.8);
      ptLight.position.set(armDir * armReach, 1.38, 0.28);
      lg.add(ptLight);
    }

    lg.add(plinth, post, collarRing, finialBall, armMesh, scrollMesh, hookRing, swayPivot);
    root.add(lg);
    bridgeLanternList.push({
      idx,
      paperMat,
      haloMat,
      halo,
      ptLight,
      swayPivot,
      boost: 0,
    });
  });

  // 2.5 沿街 3 盏铁艺暖灯（P0-2：修复双头路灯共享玻璃材质被二次衰减变暗的 Bug，黄昏点亮克制暖橘微光 <= 0.84，彻底告别像没通电的黑模型！）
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

  // 外科精修：左双头高路灯向右 (+X) 平移 +1.00m 至 [-4.75, -2.05]，双灯头外廓 100% 脱离左侧垂柳树冠；用 Set 去重 glassMat，黄昏稳亮克制暖橘微光 0.78 (<= 0.84)！
  [[-14.6, -2.85], [-4.75, -2.05], [12.6, -2.85]].forEach(([lx, lz], i) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: 3.85,
      doubleHead: i === 1,
      color: 0xf4a448,
      withLight: true,
    });
    lamp.group.name = i === 1 ? 'guild_left_double_head_streetlamp' : `chenglan_streetlamp_${i}`;
    lamp.group.position.set(lx, 0, lz);
    const lampGlassMats = new Set();
    const lampHaloMats = new Set();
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
        obj.material.color.setHex(0xf09c3e);
        obj.material.opacity = 0.14;
        obj.scale.set(0.92, 0.92, 1);
        lampHaloMats.add(obj.material);
      }
    });
    const origUpdate = lamp.update;
    lamp.update = (elapsed, env) => {
      origUpdate(elapsed, env);
      const e = env || {};
      const fl = 0.95 + 0.05 * Math.sin(elapsed * 6.8 + lx * 1.3);
      const duskF = e.duskFactor || 0;
      const nightF = e.nightFactor || 0;
      const targetEm = THREE.MathUtils.clamp((0.40 + duskF * 0.40 + nightF * 0.44) * fl, 0.36, 0.84);
      const targetHalo = THREE.MathUtils.clamp((0.06 + duskF * 0.08 + nightF * 0.09) * fl, 0.05, 0.16);
      for (const gm of lampGlassMats) {
        gm.emissiveIntensity = targetEm;
      }
      for (const hm of lampHaloMats) {
        hm.opacity = targetHalo;
      }
    };
    root.add(lamp.group);
    animLamps.push(lamp);
  });
  [[17.2, 2.55], [19.4, 2.85]].forEach(([lx, lz]) => {
    const sl = H.createStoneLantern(tracker, { height: 1.5, color: 0xa7f3d0, withLight: true });
    sl.group.position.set(lx, 0, lz);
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
      dummy.position.set(-7.0 + Math.cos(a) * 1.28, 0.14, -3.6 + Math.sin(a) * 1.28);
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

  // 橡木酒桶叠放（公会西侧与杂货铺旁）
  const barrelMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.75 }));
  [[-6.1, 0.42, -5.6], [-5.4, 0.42, -5.6], [-5.75, 1.18, -5.6], [-14.2, 0.42, -3.9]].forEach(([bx, by, bz]) => {
    const br = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.34, 0.84, 12)), barrelMat);
    br.position.set(bx, by, bz);
    root.add(br);
  });

  // 溪边晾晒药草与咸鱼木架（同步西移至 x: -11.20, z: 2.55 远离左垂柳 #2 树池）
  const rack = new THREE.Group();
  rack.position.set(-11.20, 0, 2.55);
  [-0.95, 0.95].forEach((rx) => {
    const rp = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.055, 1.75, 6)), darkTimberMat);
    rp.position.set(rx, 0.88, 0);
    rack.add(rp);
  });
  const rackBar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.04, 2.15, 6)), darkTimberMat);
  rackBar.rotation.z = Math.PI * 0.5;
  rackBar.position.y = 1.65;
  rack.add(rackBar);
  for (let i = 0; i < 5; i++) {
    const bundle = new THREE.Mesh(
      tracker.geo(new THREE.ConeGeometry(0.11, 0.46, 6)),
      i % 2 === 0 ? herbGreenMat : tracker.mat(new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.6 }))
    );
    bundle.position.set(-0.68 + i * 0.34, 1.32, 0);
    rack.add(bundle);
  }
  root.add(rack);

  // 街边盆栽木花箱（P0-1：升级为 3D 体积花叶团 + 腐殖土面，彻底废除交叉纸片 winBotanicalCrossGeo！）
  [[-12.6, -2.9], [13.25, -3.25]].forEach(([fx, fz], idx) => {
    const fg = new THREE.Group();
    fg.position.set(fx, 0, fz);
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
    { x: -4.85, z: 4.18, ry:  0.26, scale: 1.24, phase: 0.2 },
    { x: -3.55, z: 4.55, ry: -0.22, scale: 1.16, phase: 1.9 },
    { x:  4.85, z: 4.22, ry: -0.28, scale: 1.22, phase: 4.7 },
    { x:  6.36, z: 4.68, ry:  0.16, scale: 1.12, phase: 5.8 },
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
      x: -7.0,
      z: -1.7,
      radius: 2.1,
      onInteract({ notify, playSfx, triggerAtmospherePulse }) {
        wellState.active = true;
        wellState.timer = 0;
        wellState.splashed = false;
        playSfx('water');
        triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 3.8, x: -7.0, y: 2.0, z: -3.6 });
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
    for (const sc of wallSconceMats) {
      sc.mat.emissiveIntensity = Math.min(0.74, 0.34 + warmNeed * 0.32);
      sc.haloMat.opacity = Math.min(0.14, 0.06 + warmNeed * 0.06);
    }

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

    // 5. 桥头 4 盏和纸灯笼（P0-2：严控 emissiveIntensity <= 0.85, halo <= 0.15，清晰保留 3D 竹骨与宣纸纹理！）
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
      bl.haloMat.opacity = Math.min(0.15, (0.07 + lv * 0.08) * fl);
      const hs = 0.78 + bl.boost * 0.14;
      bl.halo.scale.set(hs, hs, 1);
      if (bl.ptLight) bl.ptLight.intensity = (0.85 + lv * 0.85) * fl;
      bl.swayPivot.rotation.z = Math.sin(elapsed * (2.0 + wind * 2.0) + bl.idx) * (0.03 + wind * 0.07);
    }
    bridgeLanternState.globalBoost = avgBoost;

    // 6. 肉饼烤炉铺（方案 A）灯笼微摇、炉火呼吸与烟囱/案台持续炊烟
    if (pieState.boost > 0.005) pieState.boost = Math.max(0, pieState.boost - dt * 0.35);
    if (typeof pieStall.update === 'function') pieStall.update(elapsed, safeEnv);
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
          spawnBurst({ x: -7.0, y: 1.72, z: -3.6, count: 14, color: 0xbae6fd, speedY: 2.6, spread: 1.35, grav: -6.2, maxAge: 1.05, scale: 0.72 });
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
    const lanternEnvGain = THREE.MathUtils.clamp(0.46 + duskVal * 0.42 + nightVal * 0.58, 0.44, 1.12);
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
