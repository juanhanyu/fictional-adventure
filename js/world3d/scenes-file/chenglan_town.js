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
  const animWillows = [];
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

  // 1.2 青石板主街（平坦可行走区 z: -3.2..3.1，延伸至镇外两端，全挂 PBR 鹅卵石法线+粗糙度）
  const cobbleSrc = worldTex?.wetCobble?.();
  const streetMap = cobbleSrc?.map ? cloneTex(cobbleSrc.map, 16, 2.2) : null;
  const streetRough = cloneOptTex(cobbleSrc?.roughnessMap || worldTex?.roughness?.cobble, 16, 2.2);
  const streetNorm = cloneOptTex(cobbleSrc?.map?.userData?.normalMap || worldTex?.normals?.cobble, 16, 2.2);
  const streetMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb9c2cc,
    ...(streetMap ? { map: streetMap } : {}),
    ...(streetNorm ? { normalMap: streetNorm, normalScale: new THREE.Vector2(0.72, 0.72) } : {}),
    ...(streetRough ? { roughnessMap: streetRough } : {}),
    roughness: 0.76,
    metalness: 0.06,
  }));
  const mainStreet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(58, 0.12, 6.4)), streetMat);
  mainStreet.position.set(0, -0.05, -0.05);
  mainStreet.receiveShadow = true;
  root.add(mainStreet);

  // 石砌路缘与运河石砌堤岸驳墙（全挂真实青石花岗岩漫反射贴图 + PBR Ashlar 法线+粗糙度）
  const warmStoneTex = cloneTex(worldTex.stoneWall('warm'), 14, 1);
  const bluestoneCurbTex = cloneTex(worldTex.stoneWall('porcelain'), 10, 1.0);
  const graniteCopingTex = cloneTex(worldTex.stoneWall('porcelain'), 12, 1.2);
  const stoneBankMat = makePbrMat({
    color: 0xb4a796,
    map: warmStoneTex,
    roughness: 0.86,
    metalness: 0.04,
  }, 'ashlar', 14, 1.4, 0.78);
  const curbMat = makePbrMat({
    color: 0xa6b1be,
    map: bluestoneCurbTex,
    roughness: 0.78,
    metalness: 0.06,
  }, 'ashlar', 10, 1.0, 0.58);
  const copingGraniteMat = makePbrMat({
    color: 0xbac3ce,
    map: graniteCopingTex,
    roughness: 0.72,
    metalness: 0.08,
  }, 'ashlar', 12, 1.2, 0.62);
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

  // 街道北侧倒角石路缘
  const northCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(56, 0.16, 0.34)), curbMat);
  northCurb.position.set(0, 0.04, -3.25);
  northCurb.receiveShadow = true;
  root.add(northCurb);

  // 溪北岸块石驳墙（左右两段，中间留出木桥头与放船石埠开口）
  const northBankL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(36.5, 1.15, 0.55)), stoneBankMat);
  northBankL.position.set(-20.0, -0.45, 3.12);
  northBankL.receiveShadow = true;
  const northBankR = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(34.5, 1.15, 0.55)), stoneBankMat);
  northBankR.position.set(20.9, -0.45, 3.12);
  northBankR.receiveShadow = true;
  root.add(northBankL, northBankR);

  // 欧式运河堤岸倒角花岗石压顶（截面倒角 ExtrudeGeometry，顶面精确 y = 0.19 与近景护栏无缝咬合）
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

  const pierInst = new THREE.InstancedMesh(tracker.geo(new THREE.BoxGeometry(0.46, 1.12, 0.18)), curbMat, bankPierList.length);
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

  // 亲水洗衣石埠（放流草叶小船台阶，x: 1.5..3.7，三级倒角青石踏步直抵水面）
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.2, 0.24, 0.55)), curbMat);
    step.position.set(2.55, -0.06 - s * 0.2, 3.15 + s * 0.42);
    step.receiveShadow = true;
    root.add(step);
  }
  const landingSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.3, 0.2, 0.72)), curbMat);
  landingSlab.position.set(2.55, -0.5, 4.38);
  root.add(landingSlab);

  // 溪南岸块石护坡、倒角石压顶与青草堤岸（前景层，丰富欧式运河石岸纵深）
  const southBank = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(78, 1.1, 0.6)), stoneBankMat);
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

  // 1.3 贯穿澄岚镇的清透活水清溪（微蓝青清澈河床 + 黄昏金橙天光与灯笼长倒影自定义流动溪水着色器！）
  const bedMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b6770,
    roughness: 0.92,
    metalness: 0.02,
  }));
  const creekBed = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(80, 7.2)), bedMat);
  creekBed.rotation.x = -Math.PI * 0.5;
  creekBed.position.set(0, -0.94, 6.3);
  root.add(creekBed);

  const water = (() => {
    const width = 80;
    const depth = 6.7;
    const geo = tracker.geo(new THREE.PlaneGeometry(width, depth, 64, 24));
    geo.rotateX(-Math.PI * 0.5);
    const mat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: new THREE.Vector2(width, depth) },
        uShallowColor: { value: new THREE.Color(0x52cbe0) },
        uDeepColor: { value: new THREE.Color(0x1f6e92) },
        uSkyZenith: { value: new THREE.Color(0x7ab4df) },
        uSkySunset: { value: new THREE.Color(0xffb86b) },
        uLanternCol: { value: new THREE.Color(0xffbe5c) },
        uSun: { value: 0.35 },
        uDusk: { value: 0.85 },
        uNight: { value: 0.0 },
        uRain: { value: 0.0 },
        uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uRippleTime: { value: -10.0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        varying vec2 vLocalXZ;
        varying vec3 vWorldPos;
        varying float vWave;
        void main() {
          vUv = uv;
          vec3 p = position;
          vLocalXZ = p.xz;
          float w1 = sin(p.x * 0.95 - uTime * 1.95 + p.z * 0.45) * 0.024;
          float w2 = cos(p.z * 1.55 - p.x * 0.55 - uTime * 1.45) * 0.018;
          float w3 = sin((p.x - p.z * 0.8) * 2.2 - uTime * 2.4) * 0.009;
          p.y += (w1 + w2 + w3);
          vWave = w1 + w2 + w3;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec2 uSize;
        uniform vec3 uShallowColor;
        uniform vec3 uDeepColor;
        uniform vec3 uSkyZenith;
        uniform vec3 uSkySunset;
        uniform vec3 uLanternCol;
        uniform float uSun;
        uniform float uDusk;
        uniform float uNight;
        uniform float uRain;
        uniform vec2 uRippleCenter;
        uniform float uRippleTime;
        varying vec2 vUv;
        varying vec2 vLocalXZ;
        varying vec3 vWorldPos;
        varying float vWave;

        void main() {
          vec2 p = vLocalXZ;
          float t = uTime;

          // 1. 清透微蓝青溪水主体：靠岸更清浅透亮、中泓微深澄蓝，绝不发黑变淤泥沟
          float edgeZ = min(vUv.y, 1.0 - vUv.y) * uSize.y;
          float channelDepth = smoothstep(0.0, 2.35, edgeZ);
          vec3 baseWater = mix(uShallowColor, uDeepColor, channelDepth * 0.68);
          float nightDim = mix(1.0, 0.46, clamp(uNight, 0.0, 1.0));
          baseWater *= mix(0.86, 1.0, smoothstep(0.0, 0.42, edgeZ)) * nightDim;

          // 2. 顺溪东流的清澈多频水波法线 + 水底阳光焦散网纹
          float ph1 = p.x * 1.55 - t * 1.85 + p.y * 0.65;
          float ph2 = p.x * -0.92 - t * 1.35 + p.y * 2.15;
          float ph3 = p.x * 3.20 - t * 2.55 - p.y * 2.85;
          float ph4 = p.x * 5.60 - t * 3.30 + p.y * 4.40;
          float dHx = 1.55 * cos(ph1) - 0.92 * sin(ph2) + 3.20 * 0.52 * cos(ph3) - 5.60 * 0.28 * sin(ph4);
          float dHz = 0.65 * cos(ph1) - 2.15 * sin(ph2) - 2.85 * 0.52 * cos(ph3) - 4.40 * 0.28 * sin(ph4);
          float detail = mix(0.058, 0.105, uRain);
          vec3 N = normalize(vec3(-dHx * detail, 1.0, -dHz * detail));

          float caust = pow(max(0.0, sin(p.x * 1.75 - t * 1.2 + sin(p.y * 1.65 + t * 0.8)) * cos(p.y * 1.85 - t * 0.9 + cos(p.x * 1.2 - t * 0.7))), 2.0);
          baseWater += vec3(0.55, 0.92, 0.98) * caust * (1.0 - channelDepth * 0.45) * (0.14 + 0.12 * uSun + 0.08 * uDusk);

          // 3. Schlick Fresnel 黄昏金橙晚霞与天光镜面反射
          vec3 V = normalize(cameraPosition - vWorldPos);
          float ndotv = clamp(dot(N, V), 0.0, 1.0);
          float fresnel = 0.14 + 0.66 * pow(1.0 - ndotv, 2.75);
          float sunsetBand = exp(-pow((vUv.y - 0.56) * 2.2, 2.0)) * (0.55 + 0.45 * sin(p.x * 0.14 + 0.8));
          vec3 skyRefl = mix(uSkyZenith, uSkySunset, clamp(uDusk * (0.52 + 0.48 * sunsetBand) + 0.15, 0.0, 1.0));
          vec3 col = mix(baseWater, skyRefl, fresnel * 0.68);

          // 4. 溪面斜阳/暮光细碎高光星点（清溪左段柔化波光，消除西侧斜阳过曝炫光）
          float westSoft = mix(0.60, 1.0, smoothstep(-16.0, 1.8, vWorldPos.x));
          vec3 L = normalize(mix(vec3(-0.35, 0.55, -0.76), vec3(-0.52, 0.28, -0.80), clamp(uDusk, 0.0, 1.0)));
          vec3 Hvec = normalize(L + V);
          float specBroad = pow(max(dot(N, Hvec), 0.0), 22.0) * 0.20 * westSoft;
          float specCrisp = pow(max(dot(N, Hvec), 0.0), 68.0) * 0.46 * westSoft;
          col += mix(vec3(1.0, 0.95, 0.84), uSkySunset, uDusk * 0.65) * (specBroad + specCrisp);

          // 5. 桥头四灯笼(x=±2.15)、溪畔对称主灯(x=-5.6,+6.4)及暖窗拉长水纹金橙倒影带
          float warmMask = clamp(0.32 + uDusk * 0.85 + uNight * 1.0, 0.0, 1.15);
          float wx = vWorldPos.x + N.x * 2.4 + sin(p.y * 3.8 - t * 2.8) * 0.14;
          float lCol = 0.0;
          lCol += exp(-pow((wx + 2.15) * 0.92, 2.0)) * 1.08;
          lCol += exp(-pow((wx - 2.15) * 0.92, 2.0)) * 1.12;
          lCol += exp(-pow((wx + 5.60) * 0.72, 2.0)) * 0.74;
          lCol += exp(-pow((wx - 6.40) * 0.72, 2.0)) * 0.90;
          lCol += exp(-pow((wx + 11.0) * 0.42, 2.0)) * 0.48;
          lCol += exp(-pow((wx - 12.6) * 0.42, 2.0)) * 0.58;
          lCol += exp(-pow((wx + 2.60) * 0.36, 2.0)) * 0.42;

          float stripA = 0.5 + 0.5 * sin(p.y * 8.4 - t * 3.1 + N.z * 9.0 + wx * 0.7);
          float stripB = 0.5 + 0.5 * cos(p.y * 14.5 + t * 3.6 - N.x * 11.0);
          float ribbon = smoothstep(0.18, 0.88, stripA * 0.62 + stripB * 0.46);
          float sparkle = pow(max(0.0, stripA * stripB), 2.8) * 0.56 * westSoft;
          float zFade = smoothstep(0.02, 0.16, vUv.y) * smoothstep(0.02, 0.14, 1.0 - vUv.y);
          vec3 glowTone = mix(uLanternCol, vec3(1.0, 0.93, 0.76), clamp(sparkle, 0.0, 0.64));
          col += glowTone * lCol * (ribbon * 0.48 + sparkle * 0.58) * zFade * warmMask * 0.66;

          // 6. 靠岸柔白清澈水波亮边（增强水石交界灵动通透感）
          float lip = exp(-edgeZ * 4.2) * smoothstep(0.0, 0.08, edgeZ);
          float lipWave = 0.45 + 0.55 * sin(p.x * 2.6 - t * 2.2 + p.y * 2.4);
          col += vec3(0.86, 0.96, 1.0) * lip * lipWave * 0.24;

          // 7. 放船交互水波涟漪圈
          float dtR = t - uRippleTime;
          if (dtR > 0.0 && dtR < 3.2) {
            vec2 deltaM = (vUv - uRippleCenter) * uSize;
            float d = length(deltaM) / 5.5;
            float rad = dtR * 0.30;
            float fade = 1.0 - dtR / 3.2;
            float r1 = smoothstep(0.032, 0.0, abs(d - rad)) * fade;
            float r2 = smoothstep(0.022, 0.0, abs(d - rad * 0.66)) * fade * 0.58;
            col += vec3(0.90, 0.98, 1.0) * (r1 + r2) * 0.90;
          }

          float alpha = clamp(mix(0.64, 0.82, channelDepth) + fresnel * 0.10, 0.64, 0.88);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    let lastTime = 0;
    const cZenDay = new THREE.Color(0x88c9e8);
    const cZenDusk = new THREE.Color(0x78aedc);
    const cZenNight = new THREE.Color(0x213d68);
    const cSunDay = new THREE.Color(0xfff3d8);
    const cSunDusk = new THREE.Color(0xffb76a);
    const cSunNight = new THREE.Color(0x6488b8);
    return {
      mesh,
      triggerRipple(u = 0.5, v = 0.5) {
        mat.uniforms.uRippleCenter.value.set(u, v);
        mat.uniforms.uRippleTime.value = lastTime;
      },
      update(elapsed, env) {
        lastTime = elapsed;
        const e = env || {};
        const sun = e.sunFactor !== undefined ? e.sunFactor : 0.4;
        const dusk = e.duskFactor !== undefined ? e.duskFactor : 0.85;
        const night = e.nightFactor !== undefined ? e.nightFactor : 0.0;
        mat.uniforms.uTime.value = elapsed;
        mat.uniforms.uSun.value = sun;
        mat.uniforms.uDusk.value = dusk;
        mat.uniforms.uNight.value = night;
        mat.uniforms.uRain.value = e.rainIntensity || 0;
        mat.uniforms.uSkyZenith.value.copy(cZenDay).lerp(cZenDusk, Math.min(1, dusk)).lerp(cZenNight, Math.min(1, night));
        mat.uniforms.uSkySunset.value.copy(cSunDay).lerp(cSunDusk, Math.min(1, dusk)).lerp(cSunNight, Math.min(1, night));
      },
    };
  })();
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

      // 7 根主立柱：中间 5 根顶面精确止于 archY(t) + 0.865（严密承托在扶手下沿，绝不捅穿顶面！）
      const mainCount = 7;
      for (let i = 0; i < mainCount; i++) {
        const t = i / (mainCount - 1);
        const pz = (t - 0.5) * (L - 0.26);
        const baseY = archY(t) + 0.10;
        const isEnd = i === 0 || i === mainCount - 1;
        if (isEnd) {
          // 四角望柱：略高出扶手 4cm，配圆润古铜半圆顶帽（零尖刺！）
          const topY = archY(t) + 1.00;
          const hPost = topY - baseY;
          const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.16, hPost, 0.16)), darkTimberMat);
          post.position.set(rx, baseY + hPost * 0.5, pz);
          post.castShadow = true;
          const capWood = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.20, 0.045, 0.20)), darkTimberMat);
          capWood.position.set(rx, topY + 0.02, pz);
          const capBrass = new THREE.Mesh(newelCapGeo, brassFittingsMat);
          capBrass.position.set(rx, topY + 0.055, pz);
          bridge.add(post, capWood, capBrass);
        } else {
          const topY = archY(t) + 0.865; // 严密贴合弧形扶手下沿 (+0.86)
          const hPost = topY - baseY;
          const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, hPost, 0.11)), darkTimberMat);
          post.position.set(rx, baseY + hPost * 0.5, pz);
          post.castShadow = true;
          const ironStrap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.13, 0.08, 0.13)), quayIronMat);
          ironStrap.position.set(rx, baseY + 0.12, pz);
          bridge.add(post, ironStrap);
        }
      }

      // 柱间竖向细木栏条（每跨 3 根，顶面精确裁短至 archY(t) + 0.86，100% 严密不刺出！）
      for (let seg = 0; seg < mainCount - 1; seg++) {
        for (let sub = 1; sub <= 3; sub++) {
          const t = (seg + sub / 4) / (mainCount - 1);
          const pz = (t - 0.5) * (L - 0.26);
          const botY = archY(t) + 0.18;
          const topY = archY(t) + 0.86;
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

  const bridgeApron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.14, 0.9)), curbMat);
  bridgeApron.position.set(0, 0.01, 2.72);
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

  // 预建窗下花篮花卉手绘卡片材质（复用，零重复纹理创建）
  const winFlowerMats = ['#f43f5e', '#fbbf24', '#60a5fa', '#f472b6'].map((hex) =>
    tracker.mat(new THREE.MeshStandardMaterial({
      map: worldTex.wildflowerTuft(hex, '#2f6d3c'),
      transparent: true,
      alphaTest: 0.28,
      side: THREE.DoubleSide,
      roughness: 0.82,
    }))
  );
  const winFlowerCrossGeo = (() => {
    const g1 = new THREE.PlaneGeometry(0.42, 0.36);
    g1.translate(0, 0.16, 0);
    const sp = g1.attributes.position.array;
    const su = g1.attributes.uv.array;
    const si = g1.index.array;
    const vp = g1.attributes.position.count;
    const angs = [0, Math.PI * 0.5];
    const mp = new Float32Array(sp.length * 2);
    const mu = new Float32Array(su.length * 2);
    const mi = new Uint16Array(si.length * 2);
    for (let a = 0; a < 2; a++) {
      const ca = Math.cos(angs[a]);
      const sa = Math.sin(angs[a]);
      for (let v = 0; v < vp; v++) {
        const px = sp[v * 3];
        const py = sp[v * 3 + 1];
        const pz = sp[v * 3 + 2];
        mp[a * sp.length + v * 3] = px * ca + pz * sa;
        mp[a * sp.length + v * 3 + 1] = py;
        mp[a * sp.length + v * 3 + 2] = -px * sa + pz * ca;
        mu[a * su.length + v * 2] = su[v * 2];
        mu[a * su.length + v * 2 + 1] = su[v * 2 + 1];
      }
      for (let i = 0; i < si.length; i++) mi[a * si.length + i] = si[i] + a * vp;
    }
    g1.dispose();
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(mu, 2));
    g.setIndex(new THREE.BufferAttribute(mi, 1));
    g.computeVertexNormals();
    return g;
  })();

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

  const winBotanicalCrossGeo = (() => {
    const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
    const base = new THREE.PlaneGeometry(0.45, 0.34, 3, 3);
    const bp = base.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const vx = bp.getX(i);
      const vy = bp.getY(i);
      bp.setZ(i, -0.036 * (vx * vx * 5.8 + vy * vy * 3.0));
    }
    base.translate(0, 0.16, 0);
    const sp = base.attributes.position.array;
    const su = base.attributes.uv.array;
    const si = base.index.array;
    const vp = base.attributes.position.count;
    const mp = new Float32Array(sp.length * angles.length);
    const mu = new Float32Array(su.length * angles.length);
    const mi = new Uint16Array(si.length * angles.length);
    for (let a = 0; a < angles.length; a++) {
      const ca = Math.cos(angles[a]);
      const sa = Math.sin(angles[a]);
      for (let v = 0; v < vp; v++) {
        const px = sp[v * 3];
        const py = sp[v * 3 + 1];
        const pz = sp[v * 3 + 2];
        mp[a * sp.length + v * 3] = px * ca + pz * sa;
        mp[a * sp.length + v * 3 + 1] = py;
        mp[a * sp.length + v * 3 + 2] = -px * sa + pz * ca;
        mu[a * su.length + v * 2] = su[v * 2];
        mu[a * su.length + v * 2 + 1] = su[v * 2 + 1];
      }
      for (let i = 0; i < si.length; i++) mi[a * si.length + i] = si[i] + a * vp;
    }
    base.dispose();
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(mu, 2));
    g.setIndex(new THREE.BufferAttribute(mi, 1));
    g.computeVertexNormals();
    return g;
  })();

  const winBotanicalMats = [
    [0xf48fb1, 0xffd57e, 0xfff3dd],
    [0xffd57e, 0xf8a68a, 0xfff6e5],
    [0x90caf9, 0xe8f4fd, 0xffe4a0],
    [0xfb7185, 0xfde68a, 0xfff1f2],
  ].map((pal, idx) =>
    tracker.mat(new THREE.MeshStandardMaterial({
      map: makeBotanicalFlowerTex(pal, 301 + idx * 17),
      transparent: true,
      alphaTest: 0.30,
      side: THREE.DoubleSide,
      roughness: 0.78,
      metalness: 0.02,
    }))
  );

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
  const winArchedVineGeo = (() => {
    const g = tracker.geo(new THREE.PlaneGeometry(0.18, 0.26, 2, 4));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = 0.5 - p.getY(i) / 0.26;
      p.setY(i, -t * 0.26);
      p.setZ(i, Math.sin(t * Math.PI * 0.85) * 0.045 + t * 0.015);
    }
    g.computeVertexNormals();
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
      // 高精 Alpha 镂空锯齿叶片 + 多瓣绣球/天竺葵花簇交叉曲面片 + 细弯常春藤垂枝（零塑料圆球！）
      const bMat = winBotanicalMats[flowerIdx % winBotanicalMats.length];
      const tuftN = Math.max(3, Math.round(bw * 3.4));
      for (let fi = 0; fi < tuftN; fi++) {
        const frac = tuftN > 1 ? fi / (tuftN - 1) : 0.5;
        const fx = (frac - 0.5) * (bw * 0.72);
        const tuft = new THREE.Mesh(winBotanicalCrossGeo, bMat);
        tuft.position.set(fx, 0.075, (fi % 2 === 0 ? 0.012 : -0.012));
        const sc = 0.78 + ((fi + flowerIdx) % 3) * 0.12;
        tuft.scale.set(sc, sc * (fi === Math.floor(tuftN / 2) ? 1.10 : 0.94), sc);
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

    // 左右两侧锻铁弯臂毛玻璃壁灯（零额外 PointLight，暖透毛玻璃+灯芯辉光）
    if (withSconces) {
      const glassMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: 0xffecd0,
        emissive: new THREE.Color(0xf6a642),
        emissiveIntensity: 0.68,
        transparent: true,
        opacity: 0.86,
        roughness: 0.34,
      }));
      const wickMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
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
        const wick = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.032, 8, 6)), wickMat);
        wick.position.set(sx, -0.11, 0.20);
        const base = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.072, 0.06, 6)), quayIronMat);
        base.rotation.x = Math.PI;
        base.position.set(sx, -0.24, 0.20);
        const haloMat = tracker.mat(new THREE.SpriteMaterial({
          map: worldTex.glowDisc(),
          color: 0xffc870,
          transparent: true,
          opacity: 0.38,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const halo = new THREE.Sprite(haloMat);
        halo.position.set(sx, -0.10, 0.20);
        halo.scale.set(0.92, 0.92, 1);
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
  // 「澄岚镇」厚实雕刻木框双面匾额
  const townPlaqueTex = makePlaqueTex({
    title: '澄 岚 镇',
    bg: '#341f14',
    frame: '#e2b661',
    ink: '#fff7e0',
  });
  const townPlaqueBoard = buildCarvedSignboard({
    tex: townPlaqueTex,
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
  // 二层悬挑橡木托梁
  [-2.6, -0.9, 0.9, 2.6].forEach((tx) => {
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
  [-2.8, -0.9, 0.9, 2.8].forEach((px) => {
    const postPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.28, 0.24)), plinthStoneMat);
    postPlinth.position.set(px, 0.14, 3.85);
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.09, 0.1, 2.5, 8)), darkTimberMat);
    post.position.set(px, 1.4, 3.85);
    grocery.add(postPlinth, post);
  });
  // 店门与二层暖窗（双开百叶 + 铁艺花篮）
  const grDoor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.45, 2.35, 0.14)), darkWoodMat);
  grDoor.position.set(0, 1.18, 2.42);
  addWarmWindow(grocery, -1.8, 3.65, 2.51, 1.12, 1.22, 0, { shutterMat: shutterBlueMat });
  addWarmWindow(grocery, 1.8, 3.65, 2.51, 1.12, 1.22, 0, { shutterMat: shutterBlueMat });
  addWarmWindow(grocery, -1.85, 1.45, 2.42, 1.02, 1.02, 0, { shutters: false, flowerBox: true });
  // 杂货铺厚实雕刻木框招牌 + 两侧锻铁吊环暖透毛玻璃壁灯
  const grSignTex = makePlaqueTex({
    title: '澄 岚 杂 货',
    sub: '药草 · 粗盐 · 旅途补给',
    bg: '#1e3a5f',
    frame: '#e2c275',
    ink: '#f8fafc',
  });
  const grSign = buildCarvedSignboard({
    tex: grSignTex,
    w: 2.38,
    h: 0.84,
    depth: 0.14,
    withSconces: true,
  });
  grSign.position.set(0, 3.08, 3.92);
  // 门廊 5 片靛蓝与米白交替风动布帘
  const indigoCloth = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x26466d, roughness: 0.9, side: THREE.DoubleSide }));
  const creamCloth = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf1ead8, roughness: 0.9, side: THREE.DoubleSide }));
  for (let i = 0; i < 5; i++) {
    const piv = new THREE.Group();
    piv.position.set(-2.1 + i * 1.05, 2.58, 3.82);
    const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.86, 0.92)), i % 2 === 0 ? indigoCloth : creamCloth);
    cloth.position.y = -0.46;
    piv.add(cloth);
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

  // 多级八角石阶底座（二级错层八角石台 + 边石刻缝，彻底消除白大圆饼！）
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

  // 榫卯斜撑樟木井架（石柱础 + 八角倒角立柱 + 45° 双斜撑 + 过梁 + 精工低频鱼鳞瓦顶防锯齿！）
  [-0.98, 0.98].forEach((wx) => {
    const sideSign = wx < 0 ? 1 : -1;
    const shoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.24, 0.24)), wellStoneDarkMat);
    shoe.position.set(wx, 1.24, 0);
    const post = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.15, 2.02, 0.15)), darkTimberMat);
    post.position.set(wx, 2.25, 0);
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
  // 石阶与贴合石拱曲线的圆拱双开橡木包铁大门（彻底移除露黑角的矩形外门框！）
  const gStep1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.2, 0.22, 1.15)), copingGraniteMat);
  gStep1.position.set(0, 0.11, 3.35);
  const gStep2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.7, 0.22, 0.72)), copingGraniteMat);
  gStep2.position.set(0, 0.33, 3.12);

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

  // 公会双斧厚实雕刻木框招牌前移清朗展示（z = 3.24, y = 3.86，100% 零遮挡零穿模！）
  const guildPlaqueTex = makePlaqueTex({
    title: '澄岚冒险者公会',
    sub: 'CHENGLAN GUILD',
    bg: '#342014',
    frame: '#eab308',
    ink: '#fef3c7',
    badge: 'axes',
    w: 640,
    h: 200,
  });
  const guildPlaqueBoard = buildCarvedSignboard({
    tex: guildPlaqueTex,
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
  guildCrestGroup.position.set(0, 7.36, 3.16);
  const crestFrame = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.56, 0.56, 0.10, 16)), brassFittingsMat);
  crestFrame.rotation.x = Math.PI * 0.5;
  const crestBack = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.50, 0.50, 0.12, 16)), darkTimberMat);
  crestBack.rotation.x = Math.PI * 0.5;
  const crestFace = new THREE.Mesh(
    tracker.geo(new THREE.CircleGeometry(0.47, 20)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: guildCrestTex, roughness: 0.46, metalness: 0.08 }))
  );
  crestFace.position.z = 0.068;
  guildCrestGroup.add(crestFrame, crestBack, crestFace);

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

  // 1.11 热气肉饼小摊（x: 4.2, z: -4.4，立柱严密收在雨棚下配木斜撑、石炉与木台零重叠消除 Z-fighting、焦糖鼓肚酥饼 + 收敛炭火光防过曝！）
  const pieStall = new THREE.Group();
  pieStall.position.set(4.2, 0, -4.4);
  const pieBackPostH = 3.20;
  const pieFrontPostH = 2.87;
  const pieSlopeAng = Math.atan2(pieBackPostH - pieFrontPostH, 2.10);
  // 四根精准收短木柱 + 底部石础 + 8 道 45° 实木斜撑（100% 承托在棚顶下绝不捅穿帆布！）
  [
    [-1.85, -1.05, pieBackPostH],
    [1.85,  -1.05, pieBackPostH],
    [-1.85,  1.05, pieFrontPostH],
    [1.85,   1.05, pieFrontPostH],
  ].forEach(([px, pz, ph]) => {
    const shoe = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.16, 0.24)), wellStoneDarkMat);
    shoe.position.set(px, 0.08, pz);
    const pole = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.072, 0.086, ph, 8)), darkTimberMat);
    pole.position.set(px, ph * 0.5, pz);
    pole.castShadow = true;
    const sx = px < 0 ? 1 : -1;
    const sz = pz < 0 ? 1 : -1;
    const braceX = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.54, 0.068)), darkTimberMat);
    braceX.position.set(px + sx * 0.19, ph - 0.19, pz);
    braceX.rotation.z = sx * -0.78;
    const braceZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.068, 0.50, 0.068)), darkTimberMat);
    braceZ.position.set(px, ph - 0.18, pz + sz * 0.18);
    braceZ.rotation.x = sz * 0.78;
    pieStall.add(shoe, pole, braceX, braceZ);
  });
  // 棚下前后横檩 + 两侧斜椽
  const pieBackBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.96, 0.10, 0.10)), darkTimberMat);
  pieBackBeam.position.set(0, pieBackPostH + 0.01, -1.05);
  const pieFrontBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.96, 0.10, 0.10)), darkTimberMat);
  pieFrontBeam.position.set(0, pieFrontPostH + 0.01, 1.05);
  const pieRafterLen = Math.hypot(pieBackPostH - pieFrontPostH, 2.65);
  [-1.85, 0, 1.85].forEach((rx) => {
    const rft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.09, pieRafterLen)), darkTimberMat);
    rft.position.set(rx, (pieBackPostH + pieFrontPostH) * 0.5 + 0.03, 0.06);
    rft.rotation.x = pieSlopeAng;
    pieStall.add(rft);
  });
  pieStall.add(pieBackBeam, pieFrontBeam);

  const awningTex = makeCanvasTex(256, 256, (c, cw, ch) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 === 0 ? '#9a3412' : '#f2e4ca';
      c.fillRect((i * cw) / 8, 0, cw / 8 + 1, ch);
    }
    // 帆布织纹与暖金边线
    c.fillStyle = '#d4a14c';
    c.fillRect(0, ch - 20, cw, 6);
    c.fillStyle = '#6f220a';
    c.fillRect(0, ch - 14, cw, 14);
  });
  const awningMat = tracker.mat(new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.88, side: THREE.DoubleSide }));
  const awning = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(4.36, 0.09, 2.74)),
    awningMat
  );
  awning.position.set(0, (pieBackPostH + pieFrontPostH) * 0.5 + 0.13, 0.08);
  awning.rotation.x = pieSlopeAng;
  awning.castShadow = true;

  // 雨棚前檐与两侧波浪垂坠帆布裙（12 瓣圆润波浪弧边 + 暖金织带边线，严控下沿 y = 2.76 绝不遮挡肉饼招牌！）
  const valanceTex = makeCanvasTex(256, 64, (c, cw, ch) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 === 0 ? '#9a3412' : '#f2e4ca';
      c.fillRect((i * cw) / 8, 0, cw / 8 + 1, ch);
    }
    c.fillStyle = '#d4a14c';
    c.fillRect(0, ch - 14, cw, 6);
    c.fillStyle = '#6f220a';
    c.fillRect(0, ch - 8, cw, 8);
  });
  const valanceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: valanceTex,
    roughness: 0.86,
    side: THREE.DoubleSide,
  }));
  function buildScallopedValance(spanW, dropH, scallopCount) {
    const shp = new THREE.Shape();
    const halfW = spanW * 0.5;
    shp.moveTo(-halfW, 0);
    shp.lineTo(halfW, 0);
    shp.lineTo(halfW, -dropH * 0.52);
    const step = spanW / scallopCount;
    for (let i = scallopCount - 1; i >= 0; i--) {
      const x1 = -halfW + (i + 1) * step;
      const x0 = -halfW + i * step;
      const xm = (x0 + x1) * 0.5;
      shp.quadraticCurveTo(xm + step * 0.28, -dropH, xm, -dropH);
      shp.quadraticCurveTo(xm - step * 0.28, -dropH, x0, -dropH * 0.52);
    }
    shp.closePath();
    const g = tracker.geo(new THREE.ShapeGeometry(shp, 6));
    const pa = g.attributes.position;
    const ua = new Float32Array(pa.count * 2);
    for (let i = 0; i < pa.count; i++) {
      const vx = pa.getX(i);
      const vy = pa.getY(i);
      const down = Math.min(1, Math.max(0, -vy / Math.max(0.01, dropH)));
      // 细腻织布垂坠波浪起伏
      pa.setZ(i, Math.sin((vx / spanW) * scallopCount * Math.PI * 2) * 0.018 * down + down * 0.016);
      ua[i * 2] = (vx + halfW) / Math.max(0.01, spanW);
      ua[i * 2 + 1] = 1.0 - down;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(ua, 2));
    g.computeVertexNormals();
    return new THREE.Mesh(g, valanceMat);
  }
  const awningFrontValance = buildScallopedValance(4.36, 0.17, 12);
  awningFrontValance.position.set(
    0,
    (pieBackPostH + pieFrontPostH) * 0.5 + 0.13 - 1.37 * Math.sin(pieSlopeAng) - 0.035,
    0.08 + 1.37 * Math.cos(pieSlopeAng)
  );
  pieStall.add(awningFrontValance);
  [-1, 1].forEach((side) => {
    const sideVal = buildScallopedValance(2.74, 0.15, 7);
    sideVal.rotation.y = side * Math.PI * 0.5;
    sideVal.rotation.z = side * pieSlopeAng;
    sideVal.position.set(side * 2.175, (pieBackPostH + pieFrontPostH) * 0.5 + 0.095, 0.08);
    pieStall.add(sideVal);
  });

  // 左侧精工圆拱石烤炉（x: -1.52..-0.14）与右侧实木镶板案台（x: -0.10..+1.78）完全分离，100% 根除左下浅黄 Z-fighting！
  const brickOvenGroup = new THREE.Group();
  brickOvenGroup.position.set(-0.83, 0, 0.42);
  const ovenPlinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.42, 0.18, 1.24)), wellStoneDarkMat);
  ovenPlinth.position.y = 0.09;
  const ovenBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.34, 0.86, 1.14)), wellStoneLightMat);
  ovenBody.position.y = 0.61;
  ovenBody.castShadow = true;
  ovenBody.receiveShadow = true;
  const ovenTopSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.44, 0.09, 1.24)), copingGraniteMat);
  ovenTopSlab.position.y = 1.07;
  // 凹陷加厚深黑炉膛内壁 + 焦黑炉底石板 + 红橙旺炭块堆（彻底封死底部白缝！）+ 后置铸铁排烟管
  const sootBlackMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0c0604, roughness: 0.98 }));
  const fireboxDark = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.70, 0.56, 0.28)), sootBlackMat);
  fireboxDark.position.set(0, 0.44, 0.46);
  const hearthFloor = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.06, 0.30)), sootBlackMat);
  hearthFloor.position.set(0, 0.19, 0.50);
  const hearthArch = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.068, 8, 14, Math.PI)), wellStoneDarkMat);
  hearthArch.position.set(0, 0.50, 0.59);
  const hearthMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xff6e1a,
    emissive: new THREE.Color(0xe63e0c),
    emissiveIntensity: 1.55,
    roughness: 0.52,
  }));
  const emberCharMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x2a140e,
    emissive: new THREE.Color(0x9a2808),
    emissiveIntensity: 0.65,
    roughness: 0.88,
  }));
  const coalGeo = tracker.geo(new THREE.DodecahedronGeometry(0.062, 0));
  const emberBed = new THREE.Group();
  const coalSpecs = [
    [-0.22, 0.24, 0.52, 1.15, 0.72, 1.0, false], [-0.12, 0.26, 0.56, 1.25, 0.85, 1.1, true],
    [0.0,   0.27, 0.55, 1.35, 0.90, 1.1, true],  [0.13,  0.25, 0.56, 1.20, 0.80, 1.0, true],
    [0.23,  0.24, 0.52, 1.08, 0.72, 0.95, false],[-0.18, 0.31, 0.50, 1.05, 0.76, 0.9, true],
    [-0.05, 0.33, 0.51, 1.18, 0.86, 1.0, true],  [0.08,  0.32, 0.51, 1.12, 0.82, 0.95, true],
    [0.18,  0.29, 0.50, 0.98, 0.70, 0.9, false], [-0.08, 0.25, 0.60, 0.92, 0.62, 0.85, false],
    [0.06,  0.24, 0.61, 0.95, 0.64, 0.85, true], [0.0,   0.37, 0.49, 0.90, 0.70, 0.85, true],
    [-0.25, 0.22, 0.57, 0.88, 0.58, 0.82, false],[0.25,  0.22, 0.57, 0.86, 0.58, 0.82, false],
  ];
  coalSpecs.forEach(([cx, cy, cz, sx, sy, sz, hot], ci) => {
    const cMesh = new THREE.Mesh(coalGeo, hot ? hearthMat : emberCharMat);
    cMesh.position.set(cx, cy, cz);
    cMesh.scale.set(sx, sy, sz);
    cMesh.rotation.set(ci * 0.7, ci * 1.1, ci * 0.5);
    emberBed.add(cMesh);
  });
  const ironMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.42, metalness: 0.78 }));
  const ovenFlue = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.11, 0.13, 1.95, 10)), ironMat);
  ovenFlue.position.set(-0.46, 2.02, -0.36);
  const ovenFlueCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.18, 0.12, 10)), ironMat);
  ovenFlueCap.position.set(-0.46, 3.04, -0.36);
  brickOvenGroup.add(ovenPlinth, ovenBody, ovenTopSlab, fireboxDark, hearthFloor, hearthArch, emberBed, ovenFlue, ovenFlueCap);

  // 右侧独立实木镶板案台（x: -0.10..+1.78，带深木立框、厚木台面与底层架）
  const counterGroup = new THREE.Group();
  counterGroup.position.set(0.84, 0, 0.44);
  const counterCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.80, 0.94, 1.06)), warmWoodMat);
  counterCore.position.y = 0.49;
  counterCore.castShadow = true;
  counterCore.receiveShadow = true;
  const counterSlab = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.085, 1.20)), darkTimberMat);
  counterSlab.position.y = 1.00;
  counterSlab.receiveShadow = true;
  const counterBaseTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.88, 0.09, 1.12)), darkTimberMat);
  counterBaseTrim.position.y = 0.045;
  [-0.88, 0.0, 0.88].forEach((sx) => {
    const stile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.94, 1.10)), darkTimberMat);
    stile.position.set(sx, 0.49, 0);
    counterGroup.add(stile);
  });
  counterGroup.add(counterCore, counterSlab, counterBaseTrim);

  // 乌黑平底铸铁煎锅（稳坐烤炉石台面 y = 1.12）
  const griddle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.60, 0.56, 0.075, 20)), ironMat);
  griddle.position.set(-0.82, 1.15, 0.42);
  const griddleRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.58, 0.025, 8, 22)), ironMat);
  griddleRim.rotation.x = Math.PI * 0.5;
  griddleRim.position.set(-0.82, 1.185, 0.42);

  // 焦糖褐烘焙酥皮贴图 + 法线（10 枚鼓肚倒角立体酥饼，彻底告别橙色塑料象棋子！）
  const bakedPieCanvas = document.createElement('canvas');
  bakedPieCanvas.width = 256;
  bakedPieCanvas.height = 256;
  {
    const pc = bakedPieCanvas.getContext('2d');
    const pg = pc.createLinearGradient(0, 0, 0, 256);
    pg.addColorStop(0.0, '#78310e');   // 烤焦焦糖顶心
    pg.addColorStop(0.24, '#b85b1c');  // 酥香焦糖棕
    pg.addColorStop(0.52, '#d88c34');  // 鼓肚金黄起酥
    pg.addColorStop(0.78, '#ae5c1e');  // 边缘褶皱焦脆边
    pg.addColorStop(1.0, '#622b10');   // 烤底焦褐
    pc.fillStyle = pg;
    pc.fillRect(0, 0, 256, 256);
    let ps = 7731;
    const pr = () => { ps = (ps * 16807) % 2147483647; return (ps - 1) / 2147483646; };
    for (let i = 0; i < 64; i++) {
      pc.fillStyle = pr() > 0.45 ? 'rgba(84, 30, 8, 0.25)' : 'rgba(250, 206, 128, 0.20)';
      pc.beginPath();
      pc.ellipse(pr() * 256, pr() * 192, 6 + pr() * 16, 3 + pr() * 7, (pr() - 0.5) * 0.6, 0, Math.PI * 2);
      pc.fill();
    }
    for (let x = 0; x < 256; x += 14) {
      pc.strokeStyle = 'rgba(68, 24, 6, 0.34)';
      pc.lineWidth = 2.4;
      pc.beginPath();
      pc.moveTo(x, 128);
      pc.quadraticCurveTo(x + 5, 152, x + 2, 178);
      pc.stroke();
    }
    for (let i = 0; i < 88; i++) {
      pc.save();
      pc.translate(pr() * 256, 8 + pr() * 112);
      pc.rotate(pr() * Math.PI);
      pc.fillStyle = i % 5 === 0 ? '#2a1a10' : '#f8e9c2';
      pc.beginPath();
      pc.ellipse(0, 0, 3.0, 1.5, 0, 0, Math.PI * 2);
      pc.fill();
      pc.restore();
    }
  }
  const bakedPieTex = new THREE.CanvasTexture(bakedPieCanvas);
  if ('SRGBColorSpace' in THREE) bakedPieTex.colorSpace = THREE.SRGBColorSpace;
  bakedPieTex.wrapS = THREE.RepeatWrapping;
  bakedPieTex.wrapT = THREE.ClampToEdgeWrapping;
  bakedPieTex.needsUpdate = true;
  tracker.tex(bakedPieTex);
  const bakedPieNorm = createSobelNormalTex(bakedPieCanvas, 2.8, 1, 1);

  const pieMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: bakedPieTex,
    ...(bakedPieNorm ? { normalMap: bakedPieNorm, normalScale: new THREE.Vector2(0.88, 0.88) } : {}),
    roughness: 0.58,
    metalness: 0.03,
  }));
  const sculptedPieGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.148, 0.018),
    new THREE.Vector2(0.160, 0.044), // 饱满鼓肚倒角
    new THREE.Vector2(0.146, 0.068),
    new THREE.Vector2(0.105, 0.086),
    new THREE.Vector2(0.048, 0.095), // 微隆焦糖酥顶
    new THREE.Vector2(0.002, 0.097),
  ], 18));

  const pieDiscs = [];
  for (let i = 0; i < 10; i++) {
    const isOnPan = i < 6;
    const pie = new THREE.Mesh(sculptedPieGeo, pieMat);
    let px;
    let py;
    let pz;
    if (isOnPan) {
      const a = (i / 6) * Math.PI * 2 + 0.18;
      px = -0.82 + Math.cos(a) * 0.30;
      py = 1.19;
      pz = 0.42 + Math.sin(a) * 0.30;
    } else {
      const k = i - 6;
      px = 0.44 + (k % 2) * 0.36;
      py = 1.045 + Math.floor(k / 2) * 0.088;
      pz = 0.46;
    }
    pie.position.set(px, py, pz);
    pie.rotation.y = i * 1.1;
    pie.castShadow = true;
    pieStall.add(pie);
    pieDiscs.push({ mesh: pie, baseY: py, idx: i });
  }
  // 精工 LatheGeometry 鼓肚釉面调料陶罐 + 多孔软木塞 + 麻绳颈结（稳坐案台 y = 1.042）
  const spiceJarTex = makeCanvasTex(128, 128, (c, cw, ch) => {
    const g = c.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0.0, '#6e391e');
    g.addColorStop(0.28, '#9b5732');
    g.addColorStop(0.62, '#824424');
    g.addColorStop(1.0, '#5a2d17');
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
    // 陶罐腰身暖赭釉带与细白陶饰线
    c.fillStyle = '#c9884c';
    c.fillRect(0, 44, cw, 16);
    c.fillStyle = '#ead8b8';
    c.fillRect(0, 42, cw, 2.5);
    c.fillRect(0, 60, cw, 2.5);
  });
  const jarMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: spiceJarTex,
    roughness: 0.38,
    metalness: 0.06,
  }));
  const corkMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xb78e5c, roughness: 0.94, metalness: 0.02 }));
  const jarLatheGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.098, 0.045),
    new THREE.Vector2(0.114, 0.115), // 饱满鼓肚
    new THREE.Vector2(0.096, 0.180),
    new THREE.Vector2(0.056, 0.215), // 细颈收口
    new THREE.Vector2(0.068, 0.242), // 外翻陶唇
    new THREE.Vector2(0.048, 0.246),
  ], 16));
  const corkGeo = tracker.geo(new THREE.CylinderGeometry(0.046, 0.036, 0.062, 10));
  const jarTwineGeo = tracker.geo(new THREE.TorusGeometry(0.060, 0.008, 6, 14));
  jarTwineGeo.rotateX(Math.PI * 0.5);
  [[1.24, 0.35, 1.0], [1.52, 0.59, 0.88]].forEach(([jx, jz, jScale]) => {
    const jg = new THREE.Group();
    jg.position.set(jx, 1.042, jz);
    jg.scale.setScalar(jScale);
    const jarBody = new THREE.Mesh(jarLatheGeo, jarMat);
    jarBody.castShadow = true;
    const cork = new THREE.Mesh(corkGeo, corkMat);
    cork.position.y = 0.262;
    const twine = new THREE.Mesh(jarTwineGeo, ropeMat);
    twine.position.y = 0.214;
    jg.add(jarBody, cork, twine);
    pieStall.add(jg);
  });

  // 「热气肉饼 · 外酥里嫩 · 五铜一个」厚实雕刻木框招牌 + 双锻铁吊环挂链（下移 10cm 与波浪布裙留足净空！）
  const pieSignTex = makePlaqueTex({
    title: '热 气 肉 饼',
    sub: '外酥里嫩 · 五铜一个',
    bg: '#4b1f12',
    frame: '#f59e0b',
    ink: '#fef08a',
  });
  const pieSignBoard = buildCarvedSignboard({
    tex: pieSignTex,
    w: 2.34,
    h: 0.78,
    depth: 0.11,
    withChains: true,
    chainH: 0.30,
  });
  pieSignBoard.position.set(0.10, 2.30, 1.24);

  // 肉饼摊东侧锻铁悬臂小挂牌（优先读取 GPT 定制贴图 sign_pie_stall，无图优雅回退手绘烤饼徽记！）
  const pieSideFallbackTex = makeCanvasTex(256, 192, (c, cw, ch) => {
    c.fillStyle = '#472013';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#e5a844';
    c.lineWidth = 8;
    c.strokeRect(8, 8, cw - 16, ch - 16);
    // 手绘热气金黄肉饼图徽
    c.fillStyle = '#d4862e';
    c.beginPath();
    c.ellipse(cw * 0.5, ch * 0.56, 56, 30, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#783210';
    c.lineWidth = 4;
    c.stroke();
    c.strokeStyle = '#fde68a';
    c.lineWidth = 3;
    [-22, 0, 22].forEach((sx) => {
      c.beginPath();
      c.moveTo(cw * 0.5 + sx, ch * 0.36);
      c.quadraticCurveTo(cw * 0.5 + sx + 8, ch * 0.24, cw * 0.5 + sx - 4, ch * 0.14);
      c.stroke();
    });
    c.fillStyle = '#fef3c7';
    c.font = 'bold 26px "STKaiti", "Microsoft YaHei", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('热气肉饼', cw * 0.5, ch * 0.82);
  });
  const pieSideArtTex = resolveArtTex('sign_pie_stall', pieSideFallbackTex);
  const pieSideSignGroup = new THREE.Group();
  pieSideSignGroup.position.set(1.85, 2.38, 1.05);
  const sideBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.86, 0.036, 0.036)), quayIronMat);
  sideBar.position.set(0.43, 0.26, 0);
  const sideBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.48, 0.026, 0.026)), quayIronMat);
  sideBrace.position.set(0.20, 0.12, 0);
  sideBrace.rotation.z = 0.68;
  const sideBoard = buildCarvedSignboard({
    tex: pieSideArtTex,
    w: 0.62,
    h: 0.42,
    depth: 0.06,
    doubleSided: true,
    withChains: true,
    chainH: 0.10,
  });
  sideBoard.position.set(0.46, -0.08, 0);
  pieSideSignGroup.add(sideBar, sideBrace, sideBoard);

  // 收敛烤炉暖炭点光（低置于炉口，绝不把木台面照成死白过曝！）
  const pieLight = new THREE.PointLight(0xff8c38, 1.1, 6.5, 2.0);
  pieLight.position.set(-0.82, 0.72, 1.02);
  pieStall.add(awning, brickOvenGroup, counterGroup, griddle, griddleRim, pieSignBoard, pieSideSignGroup, pieLight);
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

  // V3+ 精修：共享 HD-2D 多层交叉 Alpha 镂空手绘碎叶卡片材质（含暖金夕阳 SSS 透光边材质！共享纹理绝不入 tracker.tex）
  const oakLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.foliageCluster('oak'),
    color: 0xdcf4d4,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.02,
  }));
  const birchLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.foliageCluster('birch'),
    color: 0xf4f9dc,
    transparent: true,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.02,
  }));
  const sunsetRimLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: worldTex.foliageCluster('birch'),
    color: 0xffe6b2,
    emissive: new THREE.Color(0xd47624),
    emissiveIntensity: 0.24,
    transparent: true,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.02,
  }));

  const foliageCardGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  function addFoliageCardCluster(parent, ox, oy, oz, cw, ch, mat, seedVal = 0, layers = 3) {
    const angles = layers === 2 ? [0, Math.PI * 0.42] : [0, Math.PI * 0.35, -Math.PI * 0.34];
    for (let k = 0; k < angles.length; k++) {
      const card = new THREE.Mesh(foliageCardGeo, mat);
      const j = (k - 1) * 0.09;
      card.position.set(ox + j * 0.7, oy + (k === 1 ? 0.08 : -0.05), oz - j * 0.6);
      const sc = k === 0 ? 1.0 : k === 1 ? 0.92 : 0.85;
      card.scale.set(cw * sc, ch * sc, 1);
      card.rotation.set(
        ((seedVal + k) % 2 === 0 ? 1 : -1) * 0.07,
        seedVal * 0.63 + angles[k],
        ((seedVal + k) % 3 - 1) * 0.06
      );
      parent.add(card);
    }
  }

  // 1.11b 后巷水岸青石矮驳墙 + 倒角石压顶（顶面 y = 0.45）+ 矮木栏/系船桩 + 层次灌木花丛（彻底包住 z = -14.0 刀切断崖！）
  {
    const backQuay = new THREE.Group();
    backQuay.name = 'chenglan_back_alley_quay';
    const quayCenterX = 8.9;
    const quayLen = 9.2; // 覆盖 x ∈ [4.3, 13.5]，严密包住 [5.0, 12.5] 后巷水岸缺口并衔接烘焙屋与霁馆后院
    // 块石矮驳墙（扎入后巷远溪水面 y = -0.86 至 +0.295，彻底遮蔽 z = -14.0 水平断崖）
    const bqWall = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(quayLen, 1.16, 0.64)), stoneBankMat);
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

    // 层次灌木丛与繁花丛（自然包覆矮墙内侧墙根，柔和衔接草坡与远溪水岸）
    const backShrubSpecs = [
      [5.2, 0.48, -13.18, 1.85, 1.32, 'oak'],
      [6.4, 0.38, -13.28, 1.55, 1.10, 'birch'],
      [7.6, 0.52, -13.15, 1.90, 1.38, 'oak'],
      [8.5, 0.34, -13.25, 1.35, 0.96, 'birch'],
      [10.3, 0.42, -13.22, 1.65, 1.18, 'oak'],
      [11.5, 0.50, -13.12, 1.85, 1.34, 'birch'],
      [12.6, 0.44, -13.24, 1.60, 1.16, 'oak'],
    ];
    backShrubSpecs.forEach(([sx, sy, sz, sw, sh, st], si) => {
      addFoliageCardCluster(
        backQuay,
        sx,
        sy,
        sz,
        sw,
        sh,
        st === 'birch' ? birchLeafMat : oakLeafMat,
        701 + si,
        3
      );
    });
    [5.85, 7.1, 8.2, 10.65, 11.9].forEach((fx, fi) => {
      const fl = new THREE.Mesh(winBotanicalCrossGeo, winBotanicalMats[fi % winBotanicalMats.length]);
      fl.position.set(fx, -0.02, -12.92 - (fi % 2) * 0.22);
      const sc = 1.65 + (fi % 3) * 0.24;
      fl.scale.set(sc, sc * 1.12, sc);
      fl.rotation.y = fi * 0.95;
      backQuay.add(fl);
    });

    root.add(backQuay);
  }

  // 有机 Root Flare 树干/苍劲收细树叉几何构造器（Bishop 平行移动标架 + 6 瓣盘根起伏 + 纵裂树皮沟槽 + 封闭尖梢，绝无光滑圆筒与平切断面！）
  function buildTaperedBarkBranch(curve, rStart, rEnd, tSegs = 14, rSegs = 10, rootFlare = 0, opts = {}) {
    const barkRidge = opts.barkRidge !== undefined ? opts.barkRidge : 0.068;
    const twist = opts.twist !== undefined ? opts.twist : 1.35;
    const rootLobes = opts.rootLobes || 6;
    const seedPhase = opts.seedPhase || 0;
    const uvScaleU = opts.uvScaleU || 2.0;
    const uvScaleV = opts.uvScaleV || 3.2;

    const ringVerts = rSegs + 1;
    const rings = tSegs + 1;
    const vertCount = rings * ringVerts + 1;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = [];

    const P = new THREE.Vector3();
    const T = new THREE.Vector3();
    const N = new THREE.Vector3();
    const B = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    const tipP = new THREE.Vector3();
    const tipT = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= tSegs; i++) {
      const t = i / tSegs;
      curve.getPoint(t, P);
      curve.getTangent(t, T);
      if (T.lengthSq() < 1e-8) T.set(0, 1, 0);
      else T.normalize();

      if (i === 0) {
        tmp.set(Math.abs(T.y) < 0.9 ? 0 : 1, Math.abs(T.y) < 0.9 ? 1 : 0, 0);
        N.crossVectors(tmp, T).normalize();
        B.crossVectors(T, N).normalize();
      } else {
        N.addScaledVector(T, -N.dot(T));
        if (N.lengthSq() < 1e-8) {
          tmp.set(Math.abs(T.y) < 0.9 ? 0 : 1, Math.abs(T.y) < 0.9 ? 1 : 0, 0);
          N.crossVectors(tmp, T).normalize();
        } else {
          N.normalize();
        }
        B.crossVectors(T, N).normalize();
      }
      if (i === tSegs) {
        tipP.copy(P);
        tipT.copy(T);
      }

      const ratio = Math.max(1e-3, rEnd / Math.max(0.01, rStart));
      const baseR = rStart * Math.pow(ratio, Math.pow(t, 0.86));
      for (let j = 0; j <= rSegs; j++) {
        const u = j / rSegs;
        const theta = u * Math.PI * 2;
        let rad = baseR * (1.0 + 0.04 * Math.sin(t * Math.PI * 3.0 + seedPhase));
        if (rootFlare > 0 && t < 0.42) {
          const ft = 1.0 - t / 0.42;
          const fPow = ft * ft * ft;
          const lobe = 0.5 + 0.5 * Math.cos(theta * rootLobes + seedPhase + t * 1.4);
          rad *= 1.0 + rootFlare * fPow * (0.35 + 0.95 * Math.pow(lobe, 1.4));
        }
        if (barkRidge > 0) {
          const fur = Math.sin(theta * 6.0 + t * twist * Math.PI + seedPhase) * 0.65
            + Math.cos(theta * 3.0 - t * twist * 0.7 * Math.PI + seedPhase * 1.5) * 0.35;
          rad *= 1.0 + barkRidge * fur * (1.0 - 0.5 * t);
        }
        const c = Math.cos(theta);
        const s = Math.sin(theta);
        const vi = i * ringVerts + j;
        positions[vi * 3] = P.x + (N.x * c + B.x * s) * rad;
        positions[vi * 3 + 1] = P.y + (N.y * c + B.y * s) * rad;
        positions[vi * 3 + 2] = P.z + (N.z * c + B.z * s) * rad;
        uvs[vi * 2] = u * uvScaleU;
        uvs[vi * 2 + 1] = t * uvScaleV;
      }
    }
    // 封闭圆钝枝梢顶点
    const tipIdx = rings * ringVerts;
    positions[tipIdx * 3] = tipP.x + tipT.x * Math.max(0.02, rEnd * 0.6);
    positions[tipIdx * 3 + 1] = tipP.y + tipT.y * Math.max(0.02, rEnd * 0.6);
    positions[tipIdx * 3 + 2] = tipP.z + tipT.z * Math.max(0.02, rEnd * 0.6);
    uvs[tipIdx * 2] = 0.5;
    uvs[tipIdx * 2 + 1] = uvScaleV;

    for (let i = 0; i < tSegs; i++) {
      for (let j = 0; j < rSegs; j++) {
        const a = i * ringVerts + j;
        const b = (i + 1) * ringVerts + j;
        const c = (i + 1) * ringVerts + (j + 1);
        const d = i * ringVerts + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const lastRing = tSegs * ringVerts;
    for (let j = 0; j < rSegs; j++) {
      indices.push(lastRing + j, tipIdx, lastRing + j + 1);
    }

    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }

  // 高精深裂古樟树皮 PBR 材质（复用 worldTex.bark('ancient') 共享纹理 + 法线 + 粗糙度，绝不入 tracker.tex）
  const sharedBarkTex = typeof worldTex?.bark === 'function' ? worldTex.bark('ancient') : null;
  const camphorBark = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x8e725a,
    ...(sharedBarkTex ? { map: sharedBarkTex } : {}),
    ...(sharedBarkTex?.userData?.normalMap ? { normalMap: sharedBarkTex.userData.normalMap, normalScale: new THREE.Vector2(1.15, 1.15) } : {}),
    ...(sharedBarkTex?.userData?.roughnessMap ? { roughnessMap: sharedBarkTex.userData.roughnessMap } : {}),
    roughness: 0.92,
    metalness: 0.02,
  }));

  // 1.12 镇东古樟树广场（外移至 z: -5.15 彻底腾出街面与长椅空间，手工错缝石砌矮花台 + Root Flare 古树干 + 编织麻绳与木框微倾绘马！）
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

  // 带 6 瓣 Root Flare 根盘起伏与高精深裂树皮法线的苍劲古樟主干（自然微弯向上分叉，零橡胶直圆筒！）
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.18, 0.0),
    new THREE.Vector3(-0.08, 1.45, 0.06),
    new THREE.Vector3(0.06, 2.95, -0.04),
    new THREE.Vector3(-0.04, 4.35, 0.04),
    new THREE.Vector3(0.02, 5.25, 0.0),
  ]);
  const cTrunk = new THREE.Mesh(
    buildTaperedBarkBranch(trunkCurve, 0.68, 0.38, 18, 14, 0.72, { rootLobes: 6, barkRidge: 0.075, uvScaleU: 2.5, uvScaleV: 3.4 }),
    camphorBark
  );
  cTrunk.castShadow = true;
  cTrunk.receiveShadow = true;
  camphorSquare.add(cTrunk);

  // 5 条盘曲抓入土丘的柔和立体裸露板根（提高分段至 16×12，起势圆润贴合主干根盘并深扎腐殖土丘，严格 r <= 1.26 去三角尖刺感！）
  for (let r = 0; r < 5; r++) {
    const a = (r / 5) * Math.PI * 2 + 0.45;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const tx = -sa;
    const tz = ca;
    const bend = (r % 2 === 0 ? 1 : -1) * 0.075;
    const rCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.26, 1.02, sa * 0.26),
      new THREE.Vector3(ca * 0.50 + tx * bend * 0.4, 0.70, sa * 0.50 + tz * bend * 0.4),
      new THREE.Vector3(ca * 0.80 + tx * bend, 0.48, sa * 0.80 + tz * bend),
      new THREE.Vector3(ca * 1.06 + tx * bend * 0.5, 0.35, sa * 1.06 + tz * bend * 0.5),
      new THREE.Vector3(ca * 1.24, 0.18, sa * 1.24),
    ]);
    const rMesh = new THREE.Mesh(
      buildTaperedBarkBranch(rCurve, 0.24, 0.055, 16, 12, 0.22, {
        rootLobes: 4,
        barkRidge: 0.036,
        uvScaleU: 1.5,
        uvScaleV: 2.1,
        seedPhase: r * 1.3,
      }),
      camphorBark
    );
    rMesh.castShadow = true;
    rMesh.receiveShadow = true;
    camphorSquare.add(rMesh);
  }

  // 多股螺旋编织天然麻绳（3 股交织注连绳 + 朱红仪节绳结 + 纸垂饰，告别塑料红环！）
  const redRopeMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xa62626, roughness: 0.78 }));
  const hempBraidMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xc5a87a, roughness: 0.92 }));
  const shimenawaGroup = new THREE.Group();
  shimenawaGroup.position.set(-0.04, 1.82, 0.04);
  for (let st = 0; st < 3; st++) {
    const pts = [];
    const steps = 36;
    for (let k = 0; k <= steps; k++) {
      const ang = (k / steps) * Math.PI * 2;
      const twistAng = ang * 8.0 + (st / 3) * Math.PI * 2;
      const baseR = 0.67 + Math.cos(twistAng) * 0.026;
      const py = Math.sin(twistAng) * 0.028;
      pts.push(new THREE.Vector3(Math.cos(ang) * baseR, py, Math.sin(ang) * baseR));
    }
    const braidCurve = new THREE.CatmullRomCurve3(pts, true);
    const strand = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(braidCurve, 44, 0.028, 6, true)),
      st === 2 ? redRopeMat : hempBraidMat
    );
    shimenawaGroup.add(strand);
  }
  // 绳前四枚小巧纸垂（Shide）
  const shideMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.85, side: THREE.DoubleSide }));
  [-0.55, -0.18, 0.18, 0.55].forEach((ang) => {
    const shide = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.08, 0.24)), shideMat);
    shide.position.set(Math.sin(ang) * 0.73, -0.15, Math.cos(ang) * 0.73);
    shide.rotation.y = ang;
    shide.rotation.z = (ang > 0 ? -0.14 : 0.14);
    shimenawaGroup.add(shide);
  });
  camphorSquare.add(shimenawaGroup);

  // 自然收细苍劲主枝与二级细枝 + 多层次繁茂古樟树冠（保留枝干曲线数组以供上圈 8 枚绘马 100% 物理实体挂载！）
  const camphorCanopy = new THREE.Group();
  camphorCanopy.position.y = 4.65;
  const camphorBoughs = [
    { pts: [[0, -0.55, 0], [-1.25, 0.45, 0.35], [-2.75, 1.15, 0.68]], r0: 0.30, r1: 0.06 },
    { pts: [[0, -0.45, 0], [1.35, 0.55, -0.20], [2.85, 1.25, -0.42]], r0: 0.28, r1: 0.06 },
    { pts: [[0, -0.35, 0], [-0.42, 0.82, -1.18], [-1.18, 1.78, -2.05]], r0: 0.24, r1: 0.05 },
    { pts: [[0, -0.35, 0], [0.52, 0.24, 0.96], [1.26, 0.46, 1.76]], r0: 0.23, r1: 0.05 },
    { pts: [[0, 0.0, 0], [0.10, 1.38, 0.06], [-0.22, 2.65, -0.14]], r0: 0.26, r1: 0.05 },
    { pts: [[-1.25, 0.45, 0.35], [-2.05, 1.58, -0.38], [-2.75, 2.25, -0.78]], r0: 0.16, r1: 0.04 },
    { pts: [[1.35, 0.55, -0.20], [2.15, 1.68, 0.62], [2.78, 2.35, 0.95]], r0: 0.16, r1: 0.04 },
    { pts: [[-1.25, 0.45, 0.35], [-1.48, 0.22, 0.92], [-1.76, 0.04, 1.46]], r0: 0.15, r1: 0.04 },
    { pts: [[1.35, 0.55, -0.20], [1.62, 0.30, 0.54], [1.88, 0.12, 1.24]], r0: 0.15, r1: 0.04 },
    { pts: [[0, -0.38, 0], [-0.52, 0.16, 0.96], [-1.16, 0.34, 1.70]], r0: 0.21, r1: 0.05 },
  ];
  const camphorBoughCurves = [];
  camphorBoughs.forEach((b, bi) => {
    const curve = new THREE.CatmullRomCurve3(b.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    camphorBoughCurves.push(curve);
    const bMesh = new THREE.Mesh(
      buildTaperedBarkBranch(curve, b.r0, b.r1, 10, 8, 0, { barkRidge: 0.045, uvScaleU: 1.5, uvScaleV: 2.2, seedPhase: bi * 0.9 }),
      camphorBark
    );
    bMesh.castShadow = true;
    camphorCanopy.add(bMesh);
  });

  // [ox, oy, oz, cw, ch, style]: oak 深荫 + birch 嫩绿 + rim 暖金夕阳 SSS 透光边（前低冠适度抬高以露出枝干与绘马挂绳）
  const crownClusters = [
    // 深绿樟荫内层与主翼（oak）
    [0.0, 1.68, 0.15, 5.1, 3.85, 'oak'],
    [-2.45, 1.25, 0.60, 4.25, 3.30, 'oak'],
    [2.52, 1.28, -0.45, 4.30, 3.35, 'oak'],
    [-1.45, 2.24, -1.05, 3.95, 3.18, 'oak'],
    [1.55, 2.22, 0.88, 3.98, 3.20, 'oak'],
    [0.12, 1.48, 1.75, 3.65, 2.75, 'oak'],
    [-2.65, 1.56, -1.25, 3.70, 2.98, 'oak'],
    [2.60, 1.62, 1.26, 3.65, 2.90, 'oak'],
    [-0.15, 1.32, -1.90, 3.90, 3.10, 'oak'],
    [-3.25, 0.96, -0.18, 3.25, 2.55, 'oak'],
    [3.28, 1.02, 0.25, 3.25, 2.58, 'oak'],
    // 中上层翠梢（birch）
    [0.05, 2.88, 0.10, 4.10, 3.22, 'birch'],
    [1.52, 2.70, -0.40, 3.55, 2.80, 'birch'],
    [2.82, 2.08, 0.15, 3.20, 2.52, 'birch'],
    [0.0, 2.30, 1.50, 3.15, 2.50, 'birch'],
    // 西向冠顶与受光外缘：暖金夕阳 SSS 透光边（rim）
    [-1.48, 2.88, 0.58, 3.65, 2.85, 'rim'],
    [-2.85, 2.10, 0.42, 3.35, 2.62, 'rim'],
    [-0.65, 3.30, -0.45, 3.45, 2.70, 'rim'],
    [0.85, 3.20, 0.48, 3.25, 2.55, 'rim'],
    [-3.45, 1.44, 0.55, 2.85, 2.30, 'rim'],
  ];
  crownClusters.forEach(([ox, oy, oz, cw, ch, st], idx) => {
    const matUse = st === 'rim' ? sunsetRimLeafMat : st === 'birch' ? birchLeafMat : oakLeafMat;
    addFoliageCardCluster(camphorCanopy, ox, oy, oz, cw, ch, matUse, idx + 31, 3);
  });

  // 14 枚真实毛笔汉字祈福绘马木牌 + 同轮廓五角木框（下圈 6 枚实绑注连绳，上圈 8 枚精准取 camphorBoughCurves 曲线锚点零悬空！）
  const emaBlessings = [
    { col1: '澄岚平安', col2: '岁岁安澜', stamp: '澄' },
    { col1: '风顺舟安', col2: '百病皆消', stamp: '祈' },
    { col1: '北林归安', col2: '丰年康乐', stamp: '福' },
  ];
  const wishMats = emaBlessings.map((bl) => {
    const tex = makeCanvasTex(256, 256, (c, cw, ch) => {
      // 压深温润古桧木底色（#c69658 -> #9e713c，增强木牌质感与墨字反差）
      const wg = c.createLinearGradient(0, 0, cw, ch);
      wg.addColorStop(0.0, '#c69658');
      wg.addColorStop(0.5, '#b28349');
      wg.addColorStop(1.0, '#9e713c');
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
      roughness: 0.72,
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

  const emaKnotGeo = tracker.geo(new THREE.TorusGeometry(0.032, 0.010, 6, 12));
  const emaEyeletGeo = tracker.geo(new THREE.TorusGeometry(0.016, 0.004, 5, 10));

  function buildMountedEma(cordLen, matIdx, tiltSign, knotScale = 1.0) {
    const piv = new THREE.Group();
    const knot = new THREE.Mesh(emaKnotGeo, redRopeMat);
    knot.scale.setScalar(knotScale);
    knot.rotation.y = Math.PI * 0.5;
    const string = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.007, 0.007, cordLen, 5)), redRopeMat);
    string.position.y = -cordLen * 0.5;
    const eyelet = new THREE.Mesh(emaEyeletGeo, brassFittingsMat);
    eyelet.position.y = -cordLen;
    const plaqueCenterY = -cordLen - 0.155;
    const pentFrame = new THREE.Mesh(emaFrameGeo, darkTimberMat);
    pentFrame.position.y = plaqueCenterY;
    pentFrame.rotation.z = tiltSign * 0.07;
    const tag = new THREE.Mesh(emaGeo, wishMats[matIdx % wishMats.length]);
    tag.position.y = plaqueCenterY;
    tag.rotation.z = tiltSign * 0.07;
    piv.add(knot, string, eyelet, pentFrame, tag);
    return piv;
  }

  // 下圈精简至 5 枚错落挂放绘马（高低绳长与偏角自然呼吸，严绑注连绳环）
  const lowerEmaSpecs = [
    { a: -0.84, cord: 0.18, tilt: -1 },
    { a: -0.40, cord: 0.26, tilt: 1 },
    { a:  0.04, cord: 0.17, tilt: -0.5 },
    { a:  0.46, cord: 0.25, tilt: 1 },
    { a:  0.86, cord: 0.19, tilt: -1 },
  ];
  lowerEmaSpecs.forEach((em, i) => {
    const piv = buildMountedEma(em.cord, i, em.tilt, 1.05);
    piv.position.set(-0.04 + Math.sin(em.a) * 0.70, 1.82, 0.04 + Math.cos(em.a) * 0.70);
    piv.rotation.y = em.a;
    camphorSquare.add(piv);
    wishPlaques.push({ group: piv, phase: i * 0.96 });
  });

  // 上圈 8 枚绘马：精确取 4 条前低主枝曲线 curve.getPoint(t) 实体绑挂在木枝上，零悬空且随枝摇曳！
  const upperBoughMounts = [
    { boughIdx: 7, t: 0.42, cordLen: 0.34, ry: -0.25 },
    { boughIdx: 7, t: 0.80, cordLen: 0.30, ry: -0.10 },
    { boughIdx: 9, t: 0.46, cordLen: 0.34, ry: -0.14 },
    { boughIdx: 9, t: 0.80, cordLen: 0.32, ry: 0.08 },
    { boughIdx: 3, t: 0.46, cordLen: 0.36, ry: 0.12 },
    { boughIdx: 3, t: 0.80, cordLen: 0.32, ry: 0.24 },
    { boughIdx: 8, t: 0.48, cordLen: 0.34, ry: 0.18 },
    { boughIdx: 8, t: 0.82, cordLen: 0.30, ry: 0.30 },
  ];
  const mountPt = new THREE.Vector3();
  upperBoughMounts.forEach((m, idx) => {
    const curve = camphorBoughCurves[m.boughIdx];
    curve.getPoint(m.t, mountPt);
    const piv = buildMountedEma(m.cordLen, idx + 6, ((idx + 1) % 3) - 1, 1.25);
    piv.position.copy(mountPt);
    piv.rotation.y = m.ry;
    camphorCanopy.add(piv);
    wishPlaques.push({ group: piv, phase: (idx + 6) * 0.82 });
  });

  const camphorWarmLight = new THREE.PointLight(0xffd78c, 0.95, 8.5, 2.0);
  camphorWarmLight.position.set(0, 2.8, 1.6);
  camphorSquare.add(camphorCanopy, camphorWarmLight);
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
    // 院墙檐角攀爬常春藤
    addFoliageCardCluster(fwGroup, wi === 0 ? -0.92 : 0.92, 1.72, 0.18, 0.95, 0.78, oakLeafMat, 211 + wi, 2);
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
      addFoliageCardCluster(
        stalk,
        bend + (l - 1) * 0.28,
        h - 0.65 + l * 0.30,
        (l % 2 - 0.5) * 0.14,
        1.25,
        0.96,
        l === 2 ? birchLeafMat : oakLeafMat,
        b * 5 + l,
        2
      );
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
    addFoliageCardCluster(jhTimberFrame, vx, vy, vz, vw, vh, vi % 2 === 0 ? oakLeafMat : birchLeafMat, 241 + vi, 2);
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

  // 1.15 通往萤尾羊山丘的春夜花径石阶（出口 glow_sheep_hill: x: 18.2, z: 2.0 对应地标）
  const hillPath = new THREE.Group();
  hillPath.position.set(19.0, 0, 2.25);
  for (let s = 0; s < 3; s++) {
    const st = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.85, 0.14, 1.35)), curbMat);
    st.position.set(s * 0.65, s * 0.08, s * 0.22);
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

  // 1.16 溪岸 6 株有机盘根曲干垂柳（256×256 轻盈羽状垂柳贴图 + 柳丝外推至冠缘 rr >= 0.98 + 北岸专属石砌半圆树穴零捅穿花岗石压顶！）
  const willowStrandTex = makeCanvasTex(256, 256, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    let ws = 51349;
    const wr = () => { ws = (ws * 16807) % 2147483647; return (ws - 1) / 2147483646; };
    const stems = [
      { x: cw * 0.22, sway: -10, col: 'rgba(92, 162, 90, 0.78)', len: ch * 0.84 },
      { x: cw * 0.42, sway: 7,   col: 'rgba(118, 188, 108, 0.88)', len: ch * 0.95 },
      { x: cw * 0.62, sway: -6,  col: 'rgba(136, 202, 118, 0.86)', len: ch * 0.90 },
      { x: cw * 0.80, sway: 8,   col: 'rgba(86, 154, 88, 0.74)', len: ch * 0.78 },
    ];
    stems.forEach((st) => {
      const grad = c.createLinearGradient(st.x, 0, st.x, st.len);
      grad.addColorStop(0.0, 'rgba(96, 152, 82, 0.15)');
      grad.addColorStop(0.15, st.col);
      grad.addColorStop(0.82, st.col);
      grad.addColorStop(1.0, 'rgba(148, 206, 122, 0.0)');
      c.strokeStyle = grad;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(st.x, 4);
      c.quadraticCurveTo(st.x + st.sway, st.len * 0.52, st.x + st.sway * 0.35, st.len);
      c.stroke();

      for (let y = 14; y < st.len - 8; y += 9) {
        const t = y / st.len;
        const bx = st.x + st.sway * Math.sin(t * Math.PI);
        const vertFade = Math.sin(Math.min(1, t * 1.12) * Math.PI * 0.90) * (t > 0.74 ? Math.max(0, 1 - (t - 0.74) / 0.26) : 1.0);
        const alpha = Math.max(0.04, vertFade * 0.86);
        const leafLen = (11.0 - t * 5.2) * (0.85 + wr() * 0.30);
        const leafWid = (2.1 - t * 0.55) + wr() * 0.8;
        [-1, 1].forEach((side) => {
          c.save();
          c.translate(bx + side * 2.6, y);
          c.rotate(side * (0.42 + wr() * 0.25));
          c.fillStyle = (Math.floor(y) + (side > 0 ? 1 : 0)) % 3 === 0
            ? `rgba(170, 220, 134, ${alpha.toFixed(2)})`
            : `rgba(98, 174, 100, ${alpha.toFixed(2)})`;
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(side * leafWid, leafLen * 0.45, 0, leafLen);
          c.quadraticCurveTo(-side * leafWid * 0.7, leafLen * 0.45, 0, 0);
          c.closePath();
          c.fill();
          c.restore();
        });
      }
    });
  });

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

  function createWeepingWillow(x, z, scale = 1.0, seed = 1, { withStonePit = false, liftCanopy = 0, trimSignSide = 0 } = {}) {
    const wg = new THREE.Group();
    wg.position.set(x, 0, z);
    const leanX = (seed % 2 === 0 ? 1 : -1) * 0.28 * scale;
    const leanZ = z < 6.0 ? 0.52 * scale : -0.46 * scale; // 优雅倾向清溪水面

    // 北岸垂柳专属紧凑八角错缝石砌树穴（缩径至 r = 0.50m + 落地青石基墩承托绝不悬空 + 废除 TorusGeometry 白泳圈！）
    let trunkBaseY = -0.04;
    if (withStonePit) {
      trunkBaseY = 0.24;
      const pitRad = 0.50;
      const pitSegs = 8;
      // 向下扎入河岸基层的实心八角青石水墩承托，100% 杜绝悬空感
      const pitSubPier = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(pitRad + 0.06, pitRad + 0.09, 0.92, 8)),
        stoneBankMat
      );
      pitSubPier.rotation.y = Math.PI / 8;
      pitSubPier.position.y = -0.42;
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

    // 有机 Root Flare 盘根曲干（buildTaperedBarkBranch，零僵硬直圆筒！）
    const canopyLift = liftCanopy * scale;
    const wTrunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, trunkBaseY, 0),
      new THREE.Vector3(leanX * 0.35, trunkBaseY + (1.05 * scale + canopyLift * 0.35), leanZ * 0.24),
      new THREE.Vector3(leanX * 0.85, trunkBaseY + (2.15 * scale + canopyLift * 0.72), leanZ * 0.62),
      new THREE.Vector3(leanX, trunkBaseY + 3.08 * scale + canopyLift, leanZ),
    ]);
    const trunk = new THREE.Mesh(
      buildTaperedBarkBranch(wTrunkCurve, 0.23 * scale, 0.11 * scale, 14, 10, 0.62, {
        rootLobes: 5,
        barkRidge: 0.068,
        seedPhase: seed * 1.7,
        uvScaleU: 1.8,
        uvScaleV: 2.8,
      }),
      camphorBark
    );
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    wg.add(trunk);

    const canopy = new THREE.Group();
    canopy.position.set(leanX, trunkBaseY + 2.95 * scale + canopyLift, leanZ);

    // 3 根自然收细弯曲柳枝主干骨架（buildTaperedBarkBranch）
    [
      [[0, -0.15, 0], [-0.58, 0.26, 0.16], [-1.18, 0.56, 0.32]],
      [[0, -0.12, 0], [0.62, 0.30, -0.14], [1.24, 0.62, -0.26]],
      [[0, -0.10, 0], [0.08, 0.42, 0.52], [0.16, 0.72, 1.02]],
    ].forEach((pts, bi) => {
      const bc = new THREE.CatmullRomCurve3(pts.map(([px, py, pz]) => new THREE.Vector3(px * scale, py * scale, pz * scale)));
      const bough = new THREE.Mesh(
        buildTaperedBarkBranch(bc, 0.092 * scale, 0.032 * scale, 8, 7, 0, { barkRidge: 0.04, seedPhase: seed * 3 + bi }),
        camphorBark
      );
      canopy.add(bough);
    });

    // 7 组多层交叉 Alpha 镂空手绘碎叶卡片簇（针对杂货铺匾额视线侧微抬局部低冠以畅通字牌视野）
    const willowClusters = [
      [0.0, 0.72, 0.06, 2.95, 2.25, 'birch'],
      [-1.08, trimSignSide < 0 ? 0.62 : 0.34, 0.32, 2.4, 1.85, 'birch'],
      [1.1, trimSignSide > 0 ? 0.58 : 0.38, -0.26, 2.45, 1.88, 'birch'],
      [-0.52, 1.12, -0.35, 2.25, 1.78, 'birch'],
      [0.62, 1.06, 0.38, 2.22, 1.75, 'birch'],
      [-0.18, 0.22, 0.72, 2.15, 1.65, 'oak'],
      [0.24, trimSignSide !== 0 ? 0.50 : 0.28, -0.68, 2.18, 1.68, 'oak'],
    ];
    willowClusters.forEach(([cx, cy, cz, cw, ch, st], ci) => {
      addFoliageCardCluster(
        canopy,
        cx * scale,
        cy * scale,
        cz * scale,
        cw * scale,
        ch * scale,
        st === 'birch' ? birchLeafMat : oakLeafMat,
        seed * 11 + ci,
        2
      );
    });

    // 22 缕轻盈纤细垂柳软枝：严格外推至树冠外缘 rr >= 0.98 * scale（告别紧贴树干垂挂！并在遮挡杂货铺匾额侧疏松微抬）
    const strandMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: willowStrandTex,
      color: 0xe6f8dc,
      transparent: true,
      alphaTest: 0.12,
      roughness: 0.84,
      side: THREE.DoubleSide,
    }));
    const strands = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (i % 2) * 0.08;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const inSignSight =
        (trimSignSide < 0 && ca < 0.25 && sa < 0.45) ||
        (trimSignSide > 0 && ca > 0.30 && sa < 0.35);
      if (inSignSight && i % 2 === 0) continue;
      const rr = (0.98 + (i % 3) * 0.26) * scale;
      // 垂柳垂丝收敛至 0.95..1.34m，杂货铺招牌视线侧再收短 32% 并微抬，完整露出「澄岚杂货」匾额！
      const len = (0.95 + (i % 4) * 0.13) * scale * (inSignSight ? 0.68 : 1.0);
      const piv = new THREE.Group();
      piv.position.set(ca * rr, (inSignSight ? 0.42 : 0.22) * scale, sa * rr);
      const ribbon = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.31 * scale, len)), strandMat);
      ribbon.position.y = -len * 0.5;
      ribbon.rotation.y = a + (i % 2 === 0 ? 0.35 : -0.35);
      piv.add(ribbon);
      canopy.add(piv);
      strands.push({ group: piv, phase: seed * 1.7 + i * 0.58 });
    }
    wg.add(canopy);
    root.add(wg);
    animWillows.push({ canopy, strands, seed });
  }

  // 北岸 4 株垂柳缩径落墩北移至 z = 2.86（稳坐北岸压顶石与落地石墩内绝不悬空；左二株微抬并疏松匾额视线侧低垂枝），南岸 2 株退入南岸坡土（z = 10.35）！
  createWeepingWillow(-14.2, 2.86, 1.00, 1, { withStonePit: true, liftCanopy: 0.20, trimSignSide: 1 });
  createWeepingWillow(-7.35, 2.86, 0.88, 2, { withStonePit: true, liftCanopy: 0.38, trimSignSide: -1 });
  createWeepingWillow(8.45, 2.86, 0.92, 3, { withStonePit: true });
  createWeepingWillow(14.75, 2.86, 0.94, 4, { withStonePit: true });
  createWeepingWillow(-12.8, 10.35, 1.08, 5, { withStonePit: false });
  createWeepingWillow(12.2, 10.35, 1.05, 6, { withStonePit: false });

  // 镇外林木点缀（利用 H.createStylizedTree）
  [
    [-23.5, -5.8, 'oak', 1.15, 11],
    [-22.2, 3.6, 'mapleRed', 0.95, 12],
    [22.8, -5.2, 'birch', 1.1, 13],
    [23.5, 4.0, 'oak', 1.05, 14],
    [16.8, -11.5, 'birch', 1.25, 15],
    [-14.5, -13.0, 'mapleRed', 1.2, 16],
  ].forEach(([tx, tz, style, scale, seed]) => {
    const tr = H.createStylizedTree(tracker, { style, scale, seed });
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
      color: 0xffebc2,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 0.9,
      roughness: 0.3,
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

  function makeCrossedBankTuftGeo(width, height) {
    const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
    const baseP = new THREE.PlaneGeometry(width, height);
    baseP.translate(0, height * 0.48, 0);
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
    return g;
  }

  const reedGroup = new THREE.Group();
  const bankTuftGeo = makeCrossedBankTuftGeo(0.96, 0.80);
  const bankGrassMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bankGrassTex,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.24,
    side: THREE.DoubleSide,
    roughness: 0.84,
  }));
  const bankFlowerTex = worldTex.wildflowerTuft('#fef08a', '#3b7844');
  const bankFlowerMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: bankFlowerTex,
    color: 0xf4fce8,
    transparent: true,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.84,
  }));

  // 沿南北水际湿石脚自然聚簇分布（北岸严格 z >= 3.58 避开压顶石与泊岸船，南岸严格 z <= 9.05）
  const bankClumpCenters = [
    [-21.2, 3.68], [-17.0, 3.70], [-12.2, 3.68], [-8.6, 3.66], [-6.2, 3.68],
    [6.6, 3.68], [9.4, 3.68], [12.4, 3.70], [16.2, 3.68], [20.6, 3.70],
    [-20.5, 8.96], [-15.4, 8.95], [-9.8, 8.96], [-5.2, 8.95], [4.8, 8.95],
    [8.8, 8.96], [15.4, 8.95], [20.4, 8.96],
  ];
  const bankGrassCount = 108;
  const reedInst = new THREE.InstancedMesh(bankTuftGeo, bankGrassMat, bankGrassCount);
  for (let i = 0; i < bankGrassCount; i++) {
    const cl = bankClumpCenters[i % bankClumpCenters.length];
    let rx = cl[0] + (rnd() - 0.5) * 1.45;
    const isNorth = cl[1] < 6.0;
    if (isNorth && rx > -2.8 && rx < 5.8) rx = rx < 1.2 ? -6.0 - rnd() * 1.2 : 6.4 + rnd() * 1.4;
    const rz = isNorth
      ? Math.max(3.58, cl[1] + (rnd() - 0.5) * 0.18)
      : Math.min(9.05, cl[1] + (rnd() - 0.5) * 0.18);
    dummy.position.set(rx, -0.45, rz);
    dummy.rotation.set((rnd() - 0.5) * 0.10, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.10);
    const sc = 0.68 + rnd() * 0.50;
    dummy.scale.set(sc, sc * (0.78 + rnd() * 0.34), sc);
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
    let rx = cl[0] + (rnd() - 0.5) * 1.25;
    const isNorth = cl[1] < 6.0;
    if (isNorth && rx > -2.8 && rx < 5.8) rx = 6.6 + rnd() * 1.4;
    const rz = isNorth
      ? Math.max(3.60, cl[1] + (rnd() - 0.5) * 0.16)
      : Math.min(9.04, cl[1] + (rnd() - 0.5) * 0.16);
    dummy.position.set(rx, -0.44, rz);
    dummy.rotation.set(0, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.08);
    const sc = 0.58 + rnd() * 0.34;
    dummy.scale.set(sc, sc * 0.84, sc);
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

  // 2.4 溪畔木桥四角 4 盏传统木构暖杏黄和纸灯笼柱（自绘透纸竹骨纹理，收敛 Bloom 过曝，呈现温润透纸质感！）
  const paperLanternTex = makeCanvasTex(256, 256, (c, cw, ch) => {
    // 暖杏黄手揉宣纸透光底色渐变（中间暖烛芯、上下微暗收边）
    const g = c.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0.0, '#b56d2c');
    g.addColorStop(0.22, '#e8a855');
    g.addColorStop(0.5, '#f9d48b');
    g.addColorStop(0.78, '#e6a04c');
    g.addColorStop(1.0, '#a85f22');
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);

    // 柔和烛火芯内透暖斑
    const core = c.createRadialGradient(cw * 0.5, ch * 0.5, 8, cw * 0.5, ch * 0.5, cw * 0.48);
    core.addColorStop(0, 'rgba(255, 240, 198, 0.65)');
    core.addColorStop(0.6, 'rgba(246, 184, 92, 0.18)');
    core.addColorStop(1, 'rgba(180, 96, 30, 0)');
    c.fillStyle = core;
    c.fillRect(0, 0, cw, ch);

    // 细腻手揉和纸纤维与竹骨灯肋格纹
    c.strokeStyle = 'rgba(72, 36, 14, 0.42)';
    c.lineWidth = 3;
    for (let y = 26; y < ch; y += 34) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(cw, y);
      c.stroke();
    }
    c.lineWidth = 5;
    for (let x = 0; x <= cw; x += 64) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, ch);
      c.stroke();
    }
    // 上下收口木箍
    c.fillStyle = '#472816';
    c.fillRect(0, 0, cw, 16);
    c.fillRect(0, ch - 16, cw, 16);
  });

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
    // 右上桥灯下补建落地青石方墩台 + 倒角石压顶（顶面严齐 y = +0.19，与左灯压顶 100% 对称！）
    if (lc.needPier) {
      const pierBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.84, 0.72)), stoneBankMat);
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

    // 锻铁 S 形卷草挑臂收至 0.28m（灯心距桥栏 >= 0.34m，大风摆动绝不穿桥栏！）
    const armDir = lc.x < 0 ? 1 : -1;
    const armReach = 0.28;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.72, 0),
      new THREE.Vector3(armDir * 0.10, 1.85, 0),
      new THREE.Vector3(armDir * 0.22, 1.87, 0),
      new THREE.Vector3(armDir * armReach, 1.79, 0),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 14, 0.018, 7, false)), quayIronMat);
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.44, 0),
      new THREE.Vector3(armDir * 0.10, 1.54, 0),
      new THREE.Vector3(armDir * 0.17, 1.70, 0),
      new THREE.Vector3(armDir * 0.11, 1.74, 0),
      new THREE.Vector3(armDir * 0.07, 1.66, 0),
    ]);
    const scrollMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(scrollCurve, 12, 0.012, 6, false)), quayIronMat);
    const hookRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.026, 0.008, 5, 10)), brassFittingsMat);
    hookRing.position.set(armDir * armReach, 1.77, 0);

    const paperMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: paperLanternTex,
      emissiveMap: paperLanternTex,
      color: 0xffdeb0,
      emissive: new THREE.Color(0xe68c2e),
      emissiveIntensity: 0.62,
      roughness: 0.60,
    }));
    const swayPivot = new THREE.Group();
    swayPivot.position.set(armDir * armReach, 1.75, 0);

    const copperCap = new THREE.Mesh(blPagodaCapGeo, copperRingMat);
    copperCap.position.y = -0.18;
    const topCollar = new THREE.Mesh(blCollarGeo, brassFittingsMat);
    topCollar.position.y = -0.19;
    const lanternBody = new THREE.Mesh(blSpindleGeo, paperMat);
    lanternBody.position.y = -0.59;
    const botCollar = new THREE.Mesh(blCollarGeo, brassFittingsMat);
    botCollar.position.y = -0.59;
    const tassel = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.036, 0.20, 6)), redRopeMat);
    tassel.position.y = -0.71;

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xf4a94e,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.39;
    halo.scale.set(1.12, 1.12, 1);
    swayPivot.add(copperCap, topCollar, lanternBody, botCollar, tassel, halo);

    let ptLight = null;
    if (lc.withLight) {
      ptLight = new THREE.PointLight(0xffb85c, 1.45, 12.0, 1.7);
      ptLight.position.set(armDir * armReach, 1.48, 0.18);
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

  // 2.5 沿街 3 盏铁艺暖灯（全部对齐 near.js 阴影：[12.6, -2.85] 迁出茶摊、[-7.85, -1.88] 双头灯迁至老井与杂货铺间净空位 + 柔化暖杏玻璃渐变！）
  const lampApricotGlassTex = makeCanvasTex(128, 128, (c, cw, ch) => {
    const g = c.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0.0, '#b86c28');
    g.addColorStop(0.24, '#e69f48');
    g.addColorStop(0.50, '#f8ce82');
    g.addColorStop(0.76, '#e29842');
    g.addColorStop(1.0, '#a65c20');
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
    const rg = c.createRadialGradient(cw * 0.5, ch * 0.5, 4, cw * 0.5, ch * 0.5, cw * 0.46);
    rg.addColorStop(0, 'rgba(255, 236, 186, 0.55)');
    rg.addColorStop(0.65, 'rgba(242, 178, 88, 0.16)');
    rg.addColorStop(1, 'rgba(160, 82, 24, 0)');
    c.fillStyle = rg;
    c.fillRect(0, 0, cw, ch);
  });

  // 沿街 3 盏铁艺路灯：双头路灯西移至 [-9.15, -1.95] 彻底释放老井剪影且避开杂货铺门廊檐（z = -2.15）！
  [[-14.6, -2.85], [-9.15, -1.95], [12.6, -2.85]].forEach(([lx, lz], i) => {
    const lamp = H.createWroughtIronLamp(tracker, {
      height: 3.85,
      doubleHead: i === 1,
      color: 0xf4b25c,
      withLight: true,
    });
    lamp.group.position.set(lx, 0, lz);
    // 柔化暖杏玻璃渐变材质与限幅更新，彻底告别死白过曝！
    const lampGlassMats = [];
    const lampHaloMats = [];
    lamp.group.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        if (obj.material.transparent && obj.material.emissive) {
          obj.material.map = lampApricotGlassTex;
          obj.material.emissiveMap = lampApricotGlassTex;
          obj.material.color.setHex(0xffddb0);
          obj.material.emissive.setHex(0xe89236);
          obj.material.opacity = 0.86;
          obj.material.needsUpdate = true;
          lampGlassMats.push(obj.material);
        } else if (obj.material.type === 'MeshBasicMaterial') {
          obj.material.color.setHex(0xffe2a2);
          obj.material.toneMapped = true;
        } else if (
          obj.material.type === 'MeshStandardMaterial' &&
          !obj.material.transparent &&
          obj.material.metalness >= 0.85 &&
          obj.material.roughness < 0.35
        ) {
          // 微压双头灯中央黄铜尖顶与饰环金属高光，化刺眼镜斑为温润做旧古铜质感
          obj.material.color.setHex(0x9a7d46);
          obj.material.roughness = 0.56;
          obj.material.metalness = 0.58;
          if (typeof obj.material.envMapIntensity === 'number') obj.material.envMapIntensity = 0.52;
          obj.material.needsUpdate = true;
        }
      } else if (obj.isSprite && obj.material) {
        obj.material.color.setHex(0xf4b05a);
        lampHaloMats.push(obj.material);
      }
    });
    const origUpdate = lamp.update;
    lamp.update = (elapsed, env) => {
      origUpdate(elapsed, env);
      for (const gm of lampGlassMats) {
        gm.emissiveIntensity = Math.min(0.96, gm.emissiveIntensity * 0.52);
      }
      for (const hm of lampHaloMats) {
        hm.opacity = Math.min(0.40, hm.opacity * 0.55);
      }
    };
    root.add(lamp.group);
    animLamps.push(lamp);
  });
  [[17.2, 2.55], [19.4, 2.85]].forEach(([lx, lz]) => {
    const sl = H.createStoneLantern(tracker, { height: 1.5, color: 0xa7f3d0, withLight: true });
    sl.group.position.set(lx, 0, lz);
    root.add(sl.group);
    animLanterns.push(sl);
  });

  // 2.6 长木凳（bench1 微北移至 6.65, 2.05，bench2 西移避开北移垂柳石穴，木条统一暖蜜橡木色，与 near.js 阴影 100% 同步）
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
  bench1.position.set(6.65, 0, 2.05);
  bench1.rotation.y = Math.PI;
  applyHoneyOakBench(bench1);
  const bench2 = H.createWoodenBench(tracker, { scale: 0.95 });
  bench2.position.set(-16.1, 0, 2.12);
  bench2.rotation.y = Math.PI;
  applyHoneyOakBench(bench2);
  root.add(bench1, bench2);

  // 2.7 桥栏两侧彩穗挂饰（8 枚随风轻晃）+ 溪岸与井台青苔石贴片（InstancedMesh）
  const bridgeTassels = [];
  const tealClothMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.82 }));
  [-1.36, 1.36].forEach((tx, sideIdx) => {
    for (let k = 0; k < 4; k++) {
      const tFrac = 0.22 + k * 0.185;
      const tz = 6.25 + (tFrac - 0.5) * 7.2;
      const ty = -0.06 + Math.sin(tFrac * Math.PI) * 1.05 + 0.82;
      const piv = new THREE.Group();
      piv.position.set(tx, ty, tz);
      const ribbon = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.025, 0.055, 0.34, 6)),
        (k + sideIdx) % 2 === 0 ? redRopeMat : tealClothMat
      );
      ribbon.position.y = -0.18;
      piv.add(ribbon);
      root.add(piv);
      bridgeTassels.push({ group: piv, phase: k * 1.1 + sideIdx * 2.0 });
    }
  });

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
  const scWickMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe4a8 }));

  [
    { x: -19.2, y: 3.6,  z: -1.6,  ry: Math.PI * 0.5 },
    { x: -19.2, y: 3.6,  z:  2.1,  ry: Math.PI * 0.5 },
    { x: -4.1,  y: 2.55, z: -3.65, ry: 0 },
    { x: -1.1,  y: 2.55, z: -3.65, ry: 0 },
    { x: 13.7,  y: 2.85, z: -4.35, ry: 0 },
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
      color: 0xffddb4,
      emissive: new THREE.Color(0xe69236),
      emissiveIntensity: 0.58,
      transparent: true,
      opacity: 0.90,
      roughness: 0.36,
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
      color: 0xf6b862,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })));
    halo.position.set(0, -0.01, 0);
    halo.scale.set(0.96, 0.96, 1);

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

  // 溪边晾晒药草与咸鱼木架（x: -9.8, z: 2.55 旁）
  const rack = new THREE.Group();
  rack.position.set(-10.2, 0, 2.55);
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

  // 街边盆栽木花箱（已移除穿插公会石阶的 [-0.8, -3.2] 花箱，保留 2 组净空位花箱！）
  [[-12.6, -2.9], [13.25, -3.25]].forEach(([fx, fz], idx) => {
    const fg = new THREE.Group();
    fg.position.set(fx, 0, fz);
    const box = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.16, 0.40, 0.46)), warmWoodMat);
    box.position.y = 0.20;
    const rim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.24, 0.055, 0.54)), darkTimberMat);
    rim.position.y = 0.41;
    const baseSk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.06, 0.52)), darkTimberMat);
    baseSk.position.y = 0.03;
    fg.add(box, rim, baseSk);
    const fMat = winBotanicalMats[idx % winBotanicalMats.length];
    [-0.32, 0.0, 0.32].forEach((ox, k) => {
      const tuft = new THREE.Mesh(winBotanicalCrossGeo, fMat);
      tuft.position.set(ox, 0.40, (k % 2 === 0 ? 0.02 : -0.02));
      const sc = 1.05 + (k === 1 ? 0.16 : 0);
      tuft.scale.set(sc, sc * 1.08, sc);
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

  // 3.2 溪面灯笼倒影柔波自定义 GLSL Shader（随桥灯亮起映射金红水纹倒影）
  const reflGeo = tracker.geo(new THREE.PlaneGeometry(8.5, 6.2));
  reflGeo.rotateX(-Math.PI * 0.5);
  const reflMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0.35 },
      uColor: { value: new THREE.Color(0xffb454) },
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
      uniform float uBoost;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float shimmer = 0.55 + 0.45 * sin(vUv.y * 46.0 - uTime * 3.8 + sin(vUv.x * 16.0 + uTime * 2.1));
        vec2 p1 = (vUv - vec2(0.32, 0.22)) * vec2(1.8, 1.2);
        vec2 p2 = (vUv - vec2(0.68, 0.22)) * vec2(1.8, 1.2);
        vec2 p3 = (vUv - vec2(0.32, 0.78)) * vec2(1.8, 1.2);
        vec2 p4 = (vUv - vec2(0.68, 0.78)) * vec2(1.8, 1.2);
        float g = exp(-dot(p1, p1) * 7.5) + exp(-dot(p2, p2) * 7.5) + exp(-dot(p3, p3) * 6.5) + exp(-dot(p4, p4) * 6.5);
        float alpha = clamp(g * shimmer * uBoost * 0.55, 0.0, 0.85);
        gl_FragColor = vec4(uColor * (1.0 + uBoost * 0.5), alpha);
      }
    `,
  }));
  const bridgeWaterReflection = new THREE.Mesh(reflGeo, reflMat);
  bridgeWaterReflection.position.set(0.0, -0.405, 6.25);
  root.add(bridgeWaterReflection);

  // 3.2b V3 精修：前景清溪柔和横向波光高光层（自定义 GLSL 横向流动细波纹，赋予水岸通透呼吸质感）
  const creekShimmerGeo = tracker.geo(new THREE.PlaneGeometry(54, 6.1));
  creekShimmerGeo.rotateX(-Math.PI * 0.5);
  const creekShimmerMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xffe1b8) },
      uCoolColor: { value: new THREE.Color(0xa5f3fc) },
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
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uCoolColor;
      uniform float uOpacity;
      varying vec2 vUv;

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash2(i);
        float b = hash2(i + vec2(1.0, 0.0));
        float c = hash2(i + vec2(0.0, 1.0));
        float d = hash2(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        // 横向拉伸坐标，形成顺溪东流的柔长横向波光高光带
        vec2 p1 = vec2(vUv.x * 18.0 - uTime * 0.42, vUv.y * 34.0 + sin(vUv.x * 22.0 - uTime * 1.1) * 0.55);
        vec2 p2 = vec2(vUv.x * 32.0 - uTime * 0.72 + 4.3, vUv.y * 58.0 - cos(vUv.x * 30.0 + uTime * 0.85) * 0.45);
        float w1 = vnoise(p1);
        float w2 = vnoise(p2);
        // 细腻横向细条波光闪耀
        float streak1 = smoothstep(0.56, 0.86, w1) * (0.55 + 0.45 * sin(vUv.y * 78.0 + uTime * 2.2 + w2 * 4.0));
        float streak2 = smoothstep(0.64, 0.92, w2) * 0.7;
        // 靠岸柔和浅水亮边
        float bankRim = (smoothstep(0.22, 0.05, vUv.y) + smoothstep(0.78, 0.95, vUv.y)) * (0.35 + 0.65 * w1) * 0.28;

        // 四周柔羽化避免硬接缝，同时柔化清溪左段（vUv.x < 0.56）波光防止过曝炫白
        float edgeX = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        float edgeY = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        float leftSoft = mix(0.54, 1.0, smoothstep(0.16, 0.56, vUv.x));
        float intensity = (streak1 * 0.56 + streak2 * 0.42 + bankRim) * edgeX * edgeY * leftSoft;

        vec3 col = mix(uCoolColor, uColor, clamp(0.45 + 0.55 * w1, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(intensity * uOpacity, 0.0, 0.30));
      }
    `,
  }));
  const creekShimmerMesh = new THREE.Mesh(creekShimmerGeo, creekShimmerMat);
  creekShimmerMesh.position.set(0.0, -0.402, 6.3);
  root.add(creekShimmerMesh);

  // 3.3 肉饼摊持续炊烟与公会烟囱微烟（软羽化 Sprite 池）
  const smokeSprites = [];
  const smokeTex = worldTex.glowDisc(); // 共享纹理不入 tracker.tex
  for (let i = 0; i < 18; i++) {
    const isPie = i < 12;
    const smMat = tracker.mat(new THREE.SpriteMaterial({
      map: smokeTex,
      color: isPie ? 0xffe4b5 : 0xdbe4f0,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(smMat);
    const ox = isPie ? 3.45 : -5.5;
    const oy = isPie ? 1.45 : 9.4;
    const oz = isPie ? -3.95 : -8.0;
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
    emissiveMap: paperLanternTex,
    color: 0xfff0ce,
    emissive: 0xffb854,
    emissiveIntensity: 0.72,
    roughness: 0.42,
  }));

  // 共享弯曲宽草叶空心舟壳几何体（彻底告别 4 边圆锥飞镖与乒乓球！）
  const driftLeafWallShape = new THREE.Shape();
  driftLeafWallShape.moveTo(-0.56, 0.14);
  driftLeafWallShape.quadraticCurveTo(-0.26, -0.02, 0.0, -0.03);
  driftLeafWallShape.quadraticCurveTo(0.28, -0.02, 0.58, 0.16);
  driftLeafWallShape.quadraticCurveTo(0.26, 0.11, 0.0, 0.11);
  driftLeafWallShape.quadraticCurveTo(-0.24, 0.11, -0.56, 0.14);
  const driftLeafWallGeo = tracker.geo(new THREE.ExtrudeGeometry(driftLeafWallShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  driftLeafWallGeo.translate(0, 0, -0.011);
  {
    const pa = driftLeafWallGeo.attributes.position;
    const ua = new Float32Array(pa.count * 2);
    for (let i = 0; i < pa.count; i++) {
      ua[i * 2] = (pa.getX(i) + 0.56) / 1.14;
      ua[i * 2 + 1] = (pa.getY(i) + 0.04) / 0.22;
    }
    driftLeafWallGeo.setAttribute('uv', new THREE.BufferAttribute(ua, 2));
  }
  const driftKeelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.15, 0),
    new THREE.Vector3(-0.22, 0.01, 0),
    new THREE.Vector3(0.0, -0.01, 0),
    new THREE.Vector3(0.24, 0.02, 0),
    new THREE.Vector3(0.58, 0.17, 0),
  ]);
  const driftKeelGeo = tracker.geo(new THREE.TubeGeometry(driftKeelCurve, 16, 0.024, 7, false));
  const driftProwCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, 0.11, 0),
    new THREE.Vector3(0.48, 0.27, 0),
    new THREE.Vector3(0.55, 0.31, 0),
    new THREE.Vector3(0.58, 0.26, 0),
  ]);
  const driftProwGeo = tracker.geo(new THREE.TubeGeometry(driftProwCurve, 12, 0.010, 6, false));
  const driftFloorGeo = tracker.geo(new THREE.BoxGeometry(0.64, 0.018, 0.19));
  const driftThwartGeo = tracker.geo(new THREE.BoxGeometry(0.09, 0.020, 0.25));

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

  // 收敛最新放流草叶船的水面暖翠萤火点光（克制距离与亮度，绝不在溪面打过亮绿斑！）
  const activeBoatLight = new THREE.PointLight(0xc2f0cc, 0.52, 4.2, 2.2);
  activeBoatLight.position.set(2.95, -0.08, 5.45);
  root.add(activeBoatLight);

  function createLeafBoatMesh() {
    const bg = new THREE.Group();
    // 左右弯曲宽草叶围合成真实空心舟舱
    const leftSide = new THREE.Mesh(driftLeafWallGeo, leafBoatMat);
    leftSide.position.set(0, 0.02, -0.10);
    leftSide.rotation.x = 0.32;
    const rightSide = new THREE.Mesh(driftLeafWallGeo, leafBoatMat);
    rightSide.position.set(0, 0.02, 0.10);
    rightSide.rotation.x = -0.32;
    // 弯曲管状中脊叶脉 + 竹片舱底与座板 + 船头小弯竹钩
    const keel = new THREE.Mesh(driftKeelGeo, leafVeinMat);
    const floorSlat = new THREE.Mesh(driftFloorGeo, boatSlatMat);
    floorSlat.position.set(0, 0.032, 0);
    const thwart = new THREE.Mesh(driftThwartGeo, darkTimberMat);
    thwart.position.set(-0.16, 0.082, 0);
    const prowStem = new THREE.Mesh(driftProwGeo, boatSlatMat);

    // 船心 6 瓣莲花底座 + 迷你折纸纸灯笼（零乒乓球！）
    const lanternMount = new THREE.Group();
    lanternMount.position.set(0.06, 0.052, 0);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const pet = new THREE.Mesh(lotusPetalGeo, boatLotusPetalMat);
      pet.position.set(Math.sin(a) * 0.032, 0.005, Math.cos(a) * 0.032);
      pet.rotation.order = 'YXZ';
      pet.rotation.y = a;
      pet.rotation.x = 0.62;
      lanternMount.add(pet);
    }
    const lanternBody = new THREE.Mesh(driftLanternGeo, boatGlowCoreMat);
    lanternBody.position.y = 0.015;
    const lanternCap = new THREE.Mesh(driftLanternCapGeo, darkTimberMat);
    lanternCap.position.y = 0.172;
    lanternMount.add(lanternBody, lanternCap);

    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffd68e,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(spMat);
    halo.position.set(0.06, 0.15, 0);
    halo.scale.set(0.42, 0.42, 1);

    bg.add(leftSide, rightSide, keel, floorSlat, thwart, prowStem, lanternMount, halo);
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
      const u = THREE.MathUtils.clamp((startX + 40) / 80, 0.05, 0.95);
      const v = THREE.MathUtils.clamp(1.0 - (slot.z - 2.95) / 6.7, 0.05, 0.95);
      water.triggerRipple(u, v);
    }
    return slot;
  }

  // 常驻预放 3 艘精工弯曲草叶小船（全轨道严格 z >= 5.20，距放船石埠 >= 0.45m！）
  launchLeafBoat(-3.8, 5.55, true);
  launchLeafBoat(2.95, 5.45, true);
  launchLeafBoat(6.0, 5.85, true);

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
        triggerAtmospherePulse({ color: 0xfbbf24, intensity: 5.2, x: 4.2, y: 2.2, z: -4.1 });
        spawnBurst({ x: 3.45, y: 1.35, z: -3.95, count: 16, color: 0xfbbf24, speedY: 2.3, spread: 1.5, grav: 0.4, maxAge: 1.65, scale: 0.9 });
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
      x: -0.6,
      z: 2.0,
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
    const wind = env.windStrength || 0.25;
    const warmNeed = 0.25 + env.duskFactor * 0.75 + env.nightFactor * 1.1 + env.fogDensity * 0.4;

    // 1. 溪水、树木、草甸、路灯、石灯与玩家靠近柔显地面符印（零悬浮硬棱浮标）
    water.update(elapsed, env);
    meadow.update(elapsed, env);
    for (const tr of animTrees) tr.update(elapsed, env);
    for (const lp of animLamps) lp.update(elapsed, env);
    for (const sl of animLanterns) sl.update(elapsed, env);
    const px = typeof env.playerX === 'number' ? env.playerX : -0.2;
    const pz = typeof env.playerZ === 'number' ? env.playerZ : 0.8;
    for (const mk of markers) {
      mk.marker.update(elapsed);
      if (mk.ringMat) {
        const dist = Math.hypot(px - mk.x, pz - mk.z);
        const fade = THREE.MathUtils.clamp((1.95 - dist) / 1.10, 0, 1);
        const smooth = fade * fade * (3 - 2 * fade);
        const op = smooth * (mk.isPortal ? 0.30 : 0.26);
        mk.ringMat.uniforms.uOpacity.value = op;
        if (mk.ringMesh) mk.ringMesh.visible = op > 0.004;
      }
    }

    // 2. 民居与公会暖窗亮度 + 牌坊/门廊壁灯
    for (const w of animWindows) {
      w.mat.emissiveIntensity = (0.35 + warmNeed * 1.15) * (0.94 + 0.06 * Math.sin(elapsed * 2.4 + w.phase));
    }
    for (const sc of wallSconceMats) {
      sc.mat.emissiveIntensity = Math.min(0.72, 0.34 + warmNeed * 0.30);
      sc.haloMat.opacity = Math.min(0.36, 0.14 + warmNeed * 0.18);
    }

    // 3. 杂货铺风动布帘 & 6 株垂柳柳条 & 霁馆翠竹 & 芦苇菖蒲 & 桥栏彩穗
    for (const c of animCurtains) {
      c.group.rotation.x = 0.08 + Math.sin(elapsed * (2.2 + wind * 2.5) + c.phase) * (0.09 + wind * 0.14);
    }
    for (const wl of animWillows) {
      wl.canopy.rotation.z = Math.sin(elapsed * 1.2 + wl.seed) * (0.025 + wind * 0.045);
      for (const st of wl.strands) {
        st.group.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.8) + st.phase) * (0.1 + wind * 0.22);
        st.group.rotation.x = Math.cos(elapsed * 1.4 + st.phase) * (0.05 + wind * 0.1);
      }
    }
    bambooCluster.rotation.z = Math.sin(elapsed * (1.6 + wind * 2.0)) * (0.03 + wind * 0.06);
    reedGroup.rotation.z = Math.sin(elapsed * (2.1 + wind * 2.4)) * (0.02 + wind * 0.045);
    for (const bt of bridgeTassels) {
      bt.group.rotation.z = Math.sin(elapsed * (2.4 + wind * 2.6) + bt.phase) * (0.08 + wind * 0.16);
    }

    // 4. 薄暮丁达尔斜光柱响应昼夜
    const shaftCol = env.duskFactor > 0.45 ? 0xffb36b : env.nightFactor > 0.5 ? 0x7dd3fc : 0xfff1d0;
    const shaftOp = (0.1 + env.sunFactor * 0.12 + env.duskFactor * 0.16 + env.nightFactor * 0.06) * (1 - env.fogDensity * 0.45);
    for (const sh of animShafts) sh.setState(shaftCol, shaftOp, elapsed);

    // 5. 桥头 4 盏和纸灯笼（波次依次点亮 + 收敛 Bloom 过曝为暖杏透纸质感 + 溪面金红倒影 Shader）
    if (bridgeLanternState.waveStart === -1) bridgeLanternState.waveStart = elapsed;
    let avgBoost = 0;
    for (const bl of bridgeLanternList) {
      const wavePassed = (elapsed - bridgeLanternState.waveStart) >= bl.idx * 0.22;
      const target = (bridgeLanternState.enhanced && wavePassed) ? 1.0 : 0.0;
      bl.boost += (target - bl.boost) * (1 - Math.exp(-dt * 4.5));
      avgBoost += bl.boost * 0.25;
      const fl = 0.95 + 0.05 * Math.sin(elapsed * 6.8 + bl.idx * 1.9);
      const lv = warmNeed * 0.58 + bl.boost * 0.65;
      bl.paperMat.emissiveIntensity = (0.38 + lv * 0.58) * fl;
      bl.haloMat.opacity = Math.min(0.48, (0.14 + lv * 0.22) * fl);
      const hs = 1.15 + bl.boost * 0.42;
      bl.halo.scale.set(hs, hs, 1);
      if (bl.ptLight) bl.ptLight.intensity = (0.95 + lv * 1.35) * fl;
      bl.swayPivot.rotation.z = Math.sin(elapsed * (2.0 + wind * 2.0) + bl.idx) * (0.04 + wind * 0.09);
    }
    bridgeLanternState.globalBoost = avgBoost;
    reflMat.uniforms.uTime.value = elapsed;
    reflMat.uniforms.uBoost.value = 0.26 + warmNeed * 0.3 + avgBoost * 0.85;
    creekShimmerMat.uniforms.uTime.value = elapsed;
    creekShimmerMat.uniforms.uColor.value.setHex(
      env.duskFactor > 0.4 ? 0xffd7a3 : env.nightFactor > 0.5 ? 0xc7e6ff : 0xfff7e2
    );
    creekShimmerMat.uniforms.uOpacity.value = 0.16 + env.sunFactor * 0.08 + env.duskFactor * 0.09 + env.nightFactor * 0.06 + avgBoost * 0.10;

    // 6. 肉饼摊炊烟 + 炭火旺燃与肉饼欢跃
    if (pieState.boost > 0.005) pieState.boost = Math.max(0, pieState.boost - dt * 0.35);
    const ovenPulse = 0.92 + 0.08 * Math.sin(elapsed * 9.5) + pieState.boost * 1.15;
    hearthMat.emissiveIntensity = 1.65 * ovenPulse;
    pieLight.intensity = (1.15 + warmNeed * 0.55 + pieState.boost * 1.8) * (0.94 + 0.06 * Math.sin(elapsed * 11));
    for (const pd of pieDiscs) {
      const hop = pieState.boost > 0.02
        ? Math.abs(Math.sin(elapsed * 12.5 + pd.idx * 0.85)) * 0.14 * pieState.boost
        : 0;
      pd.mesh.position.y = pd.baseY + hop;
    }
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
    camphorCanopy.rotation.z = Math.sin(elapsed * 1.05) * (0.02 + wind * 0.04 + camphorState.boost * 0.045);
    const wishGlow = camphorState.boost > 0.01 ? camphorState.boost * 1.15 : 0.0;
    for (const wm of wishMats) wm.emissiveIntensity = wishGlow;
    camphorWarmLight.intensity = 1.1 + warmNeed * 0.9 + camphorState.boost * 2.6;
    for (const wp of wishPlaques) {
      const amp = 0.06 + wind * 0.14 + camphorState.boost * 0.34;
      wp.group.rotation.z = Math.sin(elapsed * (2.6 + camphorState.boost * 4.0) + wp.phase) * amp;
    }

    // 9. 发光草叶小船清溪漂流物理（自然贴合 y = -0.40 水面，严格锁轨 z >= 5.22 距石埠恒 >= 0.48m）
    let latestBoat = null;
    for (const b of boatPool) {
      if (!b.active) continue;
      b.age += dt;
      b.x += b.speed * dt;
      if (b.x > 26) b.x = -26; // 顺流循环，生生不息
      const driftZ = Math.sin(elapsed * 0.65 + b.phase) * 0.20;
      const safeZ = Math.max(5.22, b.z + driftZ);
      const bobY = -0.40 + Math.sin(elapsed * 2.4 + b.phase) * 0.022;
      let popOffset = 0;
      if (b.launchPop > 0) {
        b.launchPop = Math.max(0, b.launchPop - dt * 2.2);
        popOffset = Math.sin(b.launchPop * Math.PI) * 0.24;
      }
      b.group.position.set(b.x, bobY + popOffset, safeZ);
      b.group.rotation.z = Math.sin(elapsed * 2.1 + b.phase) * 0.08;
      b.group.rotation.x = Math.cos(elapsed * 1.8 + b.phase) * 0.055;
      b.group.rotation.y = Math.cos(elapsed * 0.65 + b.phase) * 0.14;
      const glowPulse = 0.84 + 0.16 * Math.sin(elapsed * 3.8 + b.phase);
      b.spMat.opacity = Math.min(0.32, (0.16 + warmNeed * 0.12) * glowPulse);
      const hs = (0.40 + warmNeed * 0.08) * glowPulse;
      b.halo.scale.set(hs, hs, 1);
      if (!latestBoat || b.age < latestBoat.age) latestBoat = b;
    }
    if (latestBoat) {
      activeBoatLight.position.set(latestBoat.group.position.x, -0.06, latestBoat.group.position.z);
      activeBoatLight.intensity = 0.32 + warmNeed * 0.36;
    }

    // 9b. 运河港口帆船柔波浮摇 + 桅顶燕尾旗飘拂 + 船尾黄铜灯昼夜明灭
    for (const sb of animSailboats) {
      sb.group.position.y = sb.baseY + Math.sin(elapsed * 1.45 + sb.phase) * 0.042;
      sb.group.rotation.x = Math.sin(elapsed * 1.25 + sb.phase) * 0.028;
      sb.group.rotation.z = Math.cos(elapsed * 1.05 + sb.phase * 1.3) * 0.022;
      sb.group.rotation.y = sb.baseRy + Math.sin(elapsed * 0.55 + sb.phase) * 0.02;
      sb.pennantPiv.rotation.y = Math.sin(elapsed * (3.2 + wind * 4.0) + sb.phase) * (0.18 + wind * 0.25);
      sb.sternLanternMat.emissiveIntensity = 0.45 + warmNeed * 1.15;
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
      uWarmStrength: { value: 0.78 },
      uWaterDeep: { value: new THREE.Color(0x1a5c78) },
      uSkyReflect: { value: new THREE.Color(0x72b6cf) },
      uWarmGlow: { value: new THREE.Color(0xffbe68) },
      uJadeGlow: { value: new THREE.Color(0x88e0d8) },
      uOpacity: { value: 0.74 },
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
        col += uWarmGlow * (shimmerLine * 0.92 + horizonBand * colRefl * 0.24) * uWarmStrength;
        col += uJadeGlow * jadeGlint * (0.24 + (1.0 - uWarmStrength) * 0.22);

        float alpha = distFade * sideFade * clamp(uOpacity * (0.52 + shimmerLine * 0.36 + horizonBand * 0.16), 0.0, 0.90);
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

  const cWaterDeepDay = new THREE.Color(0x1f6e86);
  const cWaterDeepDusk = new THREE.Color(0x1b5c78);
  const cWaterDeepNight = new THREE.Color(0x0e2a44);
  const cSkyReflDay = new THREE.Color(0x88cde0);
  const cSkyReflDusk = new THREE.Color(0xe6a67c);
  const cSkyReflNight = new THREE.Color(0x2e5178);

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
    uCreek.uWarmStrength.value = THREE.MathUtils.clamp(0.28 + dusk * 0.66 + night * 0.88, 0.20, 1.18);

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

  // 共享 PBR 凹凸与粗糙度贴图（严禁放入 tracker.tex）
  const bumpAshlar = (worldTex && worldTex.bumps && worldTex.bumps.ashlar) || null;
  const roughAshlar = (worldTex && worldTex.roughness && worldTex.roughness.ashlar) || null;
  const bumpWalnut = (worldTex && worldTex.bumps && worldTex.bumps.walnut) || null;
  const roughWalnut = (worldTex && worldTex.roughness && worldTex.roughness.walnut) || null;
  const bumpCobble = (worldTex && worldTex.bumps && worldTex.bumps.cobble) || null;
  const roughCobble = (worldTex && worldTex.roughness && worldTex.roughness.cobble) || null;

  // 温润江南西幻色系材质（青瓦暖石、老樟温棕、湿润溪石）
  const bluestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xaeb6be,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.72,
    metalness: 0.06,
  }));

  const wetStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x62737c,
    bumpMap: bumpCobble || bumpAshlar,
    bumpScale: 0.032,
    roughnessMap: roughCobble || roughAshlar,
    roughness: 0.28,
    metalness: 0.14,
  }));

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

  const mossBeltMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3a6442,
    bumpMap: bumpCobble || bumpAshlar,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.02,
  }));

  const warmLimestoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd4c7b3,
    bumpMap: bumpAshlar,
    bumpScale: 0.026,
    roughnessMap: roughAshlar,
    roughness: 0.76,
    metalness: 0.04,
  }));

  const deepStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb7aa96,
    bumpMap: bumpAshlar,
    bumpScale: 0.030,
    roughnessMap: roughAshlar,
    roughness: 0.80,
    metalness: 0.05,
  }));

  const mortarShadowMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x3b352e,
    roughness: 0.94,
    metalness: 0.02,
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

  buildInstanced(new THREE.BoxGeometry(1, 1, 1), camphorTimberMat, railBeamList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
    o.scale.set(it.sx, it.sy, it.sz);
  });
  buildInstanced(new THREE.BoxGeometry(0.12, 0.72, 0.12), camphorTimberMat, railPostList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
  });
  buildInstanced(new THREE.BoxGeometry(0.18, 0.12, 0.18), bluestoneMat, railCollarList, (o, it) => {
    o.position.set(it.x, it.y, it.z);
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
      color: canopyStyleA === 'birch' ? 0xe4f7d8 : 0xffebd6,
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
      color: canopyStyleB === 'mapleRed' ? 0xffe2ce : 0xdcf4d2,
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
      height: 2.25,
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
      height: 1.92,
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

  // 主画面极外上角柔垂入镜的暮金夕阳边青柳枫枝（根部外撤至 |x|=9.8, y=8.2, z=10.6 绝不露断根）
  addOverhangingWillowMapleCorner({
    rootX: -9.8,
    rootY: 8.2,
    rootZ: 10.65,
    dirSign: 1,
    canopyStyleA: 'birch',
    canopyStyleB: 'mapleRed',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 811,
    reach: 2.55,
  });
  addOverhangingWillowMapleCorner({
    rootX: 9.9,
    rootY: 8.2,
    rootZ: 10.65,
    dirSign: -1,
    canopyStyleA: 'mapleRed',
    canopyStyleB: 'birch',
    vineStyleA: 'ivy',
    vineStyleB: 'wisteria',
    seedBase: 911,
    reach: 2.55,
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
    // (a) 澄岚杂货铺正门与二层双暖窗精雕拱套
    {
      x: -10.8, y: 0.02, z: -3.76, ry: 0,
      opts: { width: 1.58, height: 2.46, frameWidth: 0.16, depth: 0.24, springRatio: 0.62, tracery: false, pillarBases: true, color: 0xc2b6a4, accentColor: 0xdcb464 },
    },
    {
      x: -12.6, y: 2.94, z: -3.66, ry: 0,
      opts: { width: 1.24, height: 1.50, frameWidth: 0.13, depth: 0.18, springRatio: 0.58, tracery: false, pillarBases: false, color: 0xd2c6b4, accentColor: 0xdcb464 },
    },
    {
      x: -9.0, y: 2.94, z: -3.66, ry: 0,
      opts: { width: 1.24, height: 1.50, frameWidth: 0.13, depth: 0.18, springRatio: 0.58, tracery: false, pillarBases: false, color: 0xd2c6b4, accentColor: 0xdcb464 },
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

  // 3. 木拱桥水下青石桥墩台 + 放船青石埠踏步防滑刻边
  const bridgeAbutGeo = tracker.geo(new THREE.BoxGeometry(3.38, 0.96, 1.05));
  const bridgeAbutCapGeo = tracker.geo(new THREE.BoxGeometry(3.54, 0.14, 1.18));
  [2.95, 9.55].forEach((bz) => {
    const body = new THREE.Mesh(bridgeAbutGeo, wetStoneMat);
    body.position.set(0, -0.58, bz);
    body.receiveShadow = true;
    const cap = new THREE.Mesh(bridgeAbutCapGeo, bluestoneMat);
    cap.position.set(0, -0.05, bz);
    cap.receiveShadow = true;
    group.add(body, cap);
  });

  // 放船青石埠踏步防滑刻边与水际浸湿石面
  for (let s = 0; s < 3; s++) {
    const nosing = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.24, 0.045, 0.12)), wetStoneMat);
    nosing.position.set(2.55, 0.075 - s * 0.20, 3.38 + s * 0.42);
    group.add(nosing);
  }

  // 4. 水际湿石浸润带与柔润青苔护坡（沿南北溪岸驳墙水面线铺设，彻底替代原低模十二面体苔块）
  const waterLineStrips = [
    // 北岸西段与东段湿石浸润带（避开木桥与放船石埠开口）
    { x: -20.0, y: -0.26, z: 3.41, w: 36.2, h: 0.34, mat: wetStoneMat },
    { x: 20.9,  y: -0.26, z: 3.41, w: 34.2, h: 0.34, mat: wetStoneMat },
    { x: -20.0, y: -0.35, z: 3.43, w: 35.8, h: 0.16, mat: mossBeltMat },
    { x: 20.9,  y: -0.35, z: 3.43, w: 33.8, h: 0.16, mat: mossBeltMat },
    // 南岸驳墙湿石浸润带与水苔线
    { x: 0,     y: -0.26, z: 9.19, w: 77.6, h: 0.34, mat: wetStoneMat },
    { x: 0,     y: -0.36, z: 9.17, w: 77.2, h: 0.16, mat: mossBeltMat },
  ];
  for (let i = 0; i < waterLineStrips.length; i++) {
    const ws = waterLineStrips[i];
    const strip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ws.w, ws.h, 0.06)), ws.mat);
    strip.position.set(ws.x, ws.y, ws.z);
    group.add(strip);
  }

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
    // 镇口木石界牌坊双侧蓝染迎风幌（1:2 比例挂载 banner_chenglan_town）
    { x: -19.22, y: 4.55, z: -1.55, ry: Math.PI * 0.5, w: 0.72, h: 1.50, p: '#20446e', a: '#e8c272', emblem: 'fleur', fringe: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    { x: -19.22, y: 4.55, z: 2.05,  ry: Math.PI * 0.5, w: 0.72, h: 1.50, p: '#20446e', a: '#e8c272', emblem: 'fleur', fringe: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    // 澄岚杂货铺外檐双侧蓝染布幌（1:2 比例挂载 banner_chenglan_town）
    { x: -13.78, y: 4.48, z: -3.54, ry: 0, w: 0.68, h: 1.42, p: '#1f4368', a: '#f2e4c4', emblem: 'fleur', fringe: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    { x: -7.82,  y: 4.48, z: -3.54, ry: 0, w: 0.68, h: 1.42, p: '#1f4368', a: '#f2e4c4', emblem: 'fleur', fringe: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    // 澄岚冒险者公会二楼窗间实木立柱竖旗（改用 H.createHeraldicBannerMesh 挂载 1:2 banner_chenglan_town，0.52×1.08 零竖向拉伸且左右距拱石净空 >= 0.21m！）
    { x: -4.00,  y: 6.24, z: -3.44, ry: 0, w: 0.52, h: 1.08, p: '#9e2a2b', a: '#f5d27a', emblem: 'crest', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    { x: -1.20,  y: 6.24, z: -3.44, ry: 0, w: 0.52, h: 1.08, p: '#9e2a2b', a: '#f5d27a', emblem: 'crest', fringe: true, compactRod: true, artKey: 'banner_chenglan_town', useHeraldicMesh: true },
    // 霁馆竹院门楼双侧靛青素雅垂幔
    { x: 12.45,  y: 3.12, z: -4.40, ry: 0, w: 0.64, h: 1.72, p: '#234a66', a: '#cfe8f8', emblem: 'crystal', fringe: true },
    { x: 17.15,  y: 3.12, z: -4.40, ry: 0, w: 0.64, h: 1.72, p: '#234a66', a: '#cfe8f8', emblem: 'crystal', fringe: true },
  ];

  for (let i = 0; i < bannerConfigs.length; i++) {
    const bc = bannerConfigs[i];
    let b;
    const customArtTex = resolveNearArtTex(bc.artKey);
    if (bc.useHeraldicMesh && customArtTex && typeof H.createHeraldicBannerMesh === 'function') {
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

  // 1. 4 处高反光有机溪雾湿石倒影洼（严避全部 5 处出口、木桥中心线与全部交互符印）
  const puddleConfigs = [
    { x: -4.85, z: -0.45, rx: 1.52, rz: 0.84, col: 0x86b2bf, baseOp: 0.72, seed: 31 },
    { x: 2.35,  z: 0.42,  rx: 1.48, rz: 0.80, col: 0x90b8c0, baseOp: 0.74, seed: 47 },
    { x: -11.45, z: 0.68, rx: 1.62, rz: 0.86, col: 0x82acb8, baseOp: 0.68, seed: 63 },
    { x: 11.85, z: 0.55,  rx: 1.56, rz: 0.84, col: 0x88b4be, baseOp: 0.70, seed: 79 },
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
  // 樟木老井圆石基座
  addShadow(-7.0, groundShY, -3.6, 3.65, 3.65, 0.44, 'oval');
  // 冒险者公会门廊石阶与橡木酒桶（移除已拆除的一楼小木告示板旧阴影）
  addShadow(-2.6, groundShY, -3.55, 3.85, 1.75, 0.42, 'rect');
  addShadow(-5.75, groundShY, -5.6, 1.85, 1.15, 0.40, 'oval');
  addShadow(-14.2, groundShY, -3.9, 1.05, 1.05, 0.36, 'oval');
  // 热气肉饼摊 4 木柱与石砖烤炉案台（严守北路缘以北，零 Z-fighting）
  addShadow(4.2, groundShY, -4.55, 4.30, 2.05, 0.44, 'rect');
  // 古樟树八角石砌花台（外移至 z=-5.15，清爽不侵街）
  addShadow(9.8, groundShY, -5.15, 3.75, 3.75, 0.44, 'oval');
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
  // 沿街 3 盏铁艺路灯（双头灯西移至 [-9.15, -1.95] 与 chenglan_town.js 100% 对齐）+ 2 盏萤尾羊小径石灯笼
  [[-14.6, -2.85], [-9.15, -1.95], [12.6, -2.85]].forEach(([lx, lz]) => {
    addShadow(lx, streetShY, lz, 0.92, 0.92, 0.38, 'oval');
  });
  [[17.2, 2.55], [19.4, 2.85]].forEach(([lx, lz]) => addShadow(lx, streetShY, lz, 1.02, 1.02, 0.38, 'oval'));
  // 2 座长木凳（bench1 北移 6.65, 2.05，bench2 西移 -16.1, 2.12）+ 晾晒木架 + 2 组净空街边花箱（已删 [-0.8, -3.2] 穿阶花箱）
  addShadow(6.65, streetShY, 2.05, 2.30, 1.08, 0.38, 'rect');
  addShadow(-16.1, streetShY, 2.12, 2.25, 1.06, 0.38, 'rect');
  addShadow(-10.2, streetShY, 2.55, 2.35, 0.88, 0.36, 'rect');
  [[-12.6, -2.9], [13.25, -3.25]].forEach(([fx, fz]) => {
    addShadow(fx, streetShY, fz, 1.44, 0.78, 0.38, 'rect');
  });

  // 3. 主角希尔维亚双靴贴地柔和双层接触阴影（实时跟随 env.playerX / env.playerZ，首帧即贴地绝不悬浮！）
  const playerShadowGroup = new THREE.Group();
  playerShadowGroup.position.set(-0.2, 0, 0.8); // 初始精准对齐默认出生点 [-0.2, 0.8]
  const playerOuterShadow = H.createContactShadowDecal(tracker, {
    width: 1.34,
    depth: 0.72,
    opacity: 0.42,
    y: 0.022,
    shape: 'oval',
    color: 0x0e1522,
  });
  playerOuterShadow.renderOrder = 3;
  const playerCoreShadow = H.createContactShadowDecal(tracker, {
    width: 0.76,
    depth: 0.40,
    opacity: 0.64,
    y: 0.024,
    shape: 'oval',
    color: 0x090d16,
  });
  playerCoreShadow.renderOrder = 4;
  playerShadowGroup.add(playerOuterShadow, playerCoreShadow);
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

    // 1. 主角双靴接地柔和接触阴影实时跟随
    const px = typeof safeEnv.playerX === 'number' ? safeEnv.playerX : null;
    const pz = typeof safeEnv.playerZ === 'number' ? safeEnv.playerZ : null;
    if (px !== null && pz !== null) {
      playerShadowGroup.position.set(px, 0, pz);
    }
    const shScale = 1.0 - night * 0.14;
    playerOuterShadow.setOpacity(0.42 - night * 0.10);
    playerCoreShadow.setOpacity(0.64 - night * 0.12);
    playerOuterShadow.scale.set(shScale, 1, shScale);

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

    for (let i = 0; i < puddleEntries.length; i++) {
      const pe = puddleEntries[i];
      pe.puddle.update(elapsed, safeEnv);
      if (pe.puddle.material) {
        pe.puddle.material.opacity = Math.min(0.90, pe.baseOp * (0.64 + rain * 0.48));
      }
      if (playerMoved && (elapsed - pe.lastStepRipple) > 0.42) {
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

/** 暖灯茶点小摊：蓝染印花布艺挑帘 CanvasTexture */
function createIndigoStallCanopyTex(THREE, tracker) {
  const c = makeSafeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#214568' : '#f4ecd9';
    ctx.fillRect(i * sw, 0, sw + 1, 256);
    if (i % 2 === 0) {
      // 靛蓝织布暗菱纹
      ctx.fillStyle = 'rgba(244, 236, 217, 0.14)';
      for (let y = 18; y < 210; y += 32) {
        ctx.beginPath();
        ctx.arc(i * sw + sw * 0.5, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // 暖金织带与靛蓝包边底裙
  ctx.fillStyle = '#dcb262';
  ctx.fillRect(0, 220, 256, 10);
  ctx.fillStyle = '#193552';
  ctx.fillRect(0, 230, 256, 26);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 茶点小摊：手绘草叶折船图谱与肉饼茶点价目木牌 CanvasTexture */
function createTeaWeavingBoardTex(THREE, tracker) {
  const c = makeSafeCanvas(320, 448);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 0, 448);
  bg.addColorStop(0, '#362317');
  bg.addColorStop(1, '#26170f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 320, 448);

  // 暖金与靛蓝双道木牌边框
  ctx.strokeStyle = '#dfb564';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 296, 424);
  ctx.strokeStyle = 'rgba(186, 230, 212, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(22, 22, 276, 404);

  // 顶部手绘草叶小船简图（三笔勾勒舟形与船头纸灯）
  ctx.strokeStyle = '#a7e8be';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(92, 68);
  ctx.quadraticCurveTo(160, 92, 228, 66);
  ctx.quadraticCurveTo(160, 48, 92, 68);
  ctx.stroke();
  ctx.fillStyle = '#ffd078';
  ctx.beginPath();
  ctx.arc(214, 54, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef0c7';
  ctx.font = 'bold 28px "STKaiti", "Microsoft YaHei", Georgia, serif';
  ctx.fillText('澄岚溪畔 · 茶点摊', 160, 114);

  ctx.fillStyle = '#a7e4c8';
  ctx.font = '15px "Microsoft YaHei", serif';
  ctx.fillText('— 草叶折舟 · 暮茶热饼 —', 160, 144);

  ctx.strokeStyle = 'rgba(223, 181, 100, 0.52)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(42, 166);
  ctx.lineTo(278, 166);
  ctx.stroke();

  const items = [
    ['桂花芝麻烤饼', '4 铜币'],
    ['热蒸竹笼鲜肉包', '5 铜币'],
    ['澄岚青梅温茶', '2 铜币'],
    ['草叶纸灯小船材', '1 铜币'],
  ];
  ctx.font = '19px "Microsoft YaHei", "PingFang SC", serif';
  items.forEach(([name, price], i) => {
    const y = 204 + i * 42;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8f3e6';
    ctx.fillText(name, 38, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde08a';
    ctx.fillText(price, 282, y);
  });

  ctx.strokeStyle = 'rgba(186, 230, 212, 0.35)';
  ctx.beginPath();
  ctx.moveTo(42, 366);
  ctx.lineTo(278, 366);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#e6d8be';
  ctx.font = '15px "Microsoft YaHei", serif';
  ctx.fillText('案头备有《草叶编织图谱》免费借阅', 160, 394);
  ctx.fillStyle = '#ffd27d';
  ctx.font = '14px "Microsoft YaHei", serif';
  ctx.fillText('※ 傍晚溪埠放船，赠暖芯小纸灯', 160, 418);

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tracker.tex(tex);
}

/** 溪桥头手绘风物木画廊右侧：澄岚镇风物布告与霁馆杂记 CanvasTexture */
function createChenglanChronicleTex(THREE, tracker) {
  const c = makeSafeCanvas(384, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 384, 512);
  bg.addColorStop(0, '#f6efe0');
  bg.addColorStop(1, '#e6d8be');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 512);

  // 顶部靛青水乡纹头栏
  const hdr = ctx.createLinearGradient(0, 0, 384, 146);
  hdr.addColorStop(0, '#1c3c56');
  hdr.addColorStop(0.55, '#26536e');
  hdr.addColorStop(1, '#1a384c');
  ctx.fillStyle = hdr;
  ctx.fillRect(14, 14, 356, 134);

  ctx.strokeStyle = '#d9b060';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 356, 484);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 22, 340, 118);

  // 澄岚草叶水纹徽标
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(192, 68, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#a7e8be';
  ctx.beginPath();
  ctx.moveTo(166, 70);
  ctx.quadraticCurveTo(192, 86, 218, 68);
  ctx.quadraticCurveTo(192, 54, 166, 70);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 21px "STKaiti", "Microsoft YaHei", serif';
  ctx.fillText('苏秦边陲 · 澄岚溪镇', 192, 122);

  ctx.fillStyle = '#243442';
  ctx.font = 'bold 22px "Microsoft YaHei", serif';
  ctx.fillText('澄岚风物与旅人便览', 192, 184);

  ctx.strokeStyle = 'rgba(38, 83, 110, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 204);
  ctx.lineTo(338, 204);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#364552';
  ctx.font = '16px "Microsoft YaHei", serif';
  const lines = [
    '• 暮色澄岚溪：镇民常于石埠放流草叶小船',
    '• 镇东古樟树：祈福木牌随风轻响可许安宁',
    '• 北林防兽闸：近日影豺出没，建议结伴进林',
    '• 东坡春夜径：夜深可见萤尾羊群漫步山丘',
  ];
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 36, 238 + idx * 32);
  });

  // 右下角斜贴一张温情便签（致敬第三卷澄岚霁馆日常）
  ctx.save();
  ctx.translate(204, 412);
  ctx.rotate(-0.05);
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(-138, -56, 276, 112);
  ctx.strokeStyle = '#c8b490';
  ctx.lineWidth = 2;
  ctx.strokeRect(-138, -56, 276, 112);
  ctx.fillStyle = '#b4532a';
  ctx.beginPath();
  ctx.arc(0, -44, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#7c3214';
  ctx.font = 'bold 17px "Microsoft YaHei", serif';
  ctx.fillText('澄岚茶摊旧笺', -120, -18);
  ctx.fillStyle = '#475569';
  ctx.font = '14px "Microsoft YaHei", serif';
  ctx.fillText('“折好一片青草叶，放进清溪里，', -120, 10);
  ctx.fillText('  总比赶路时的账本轻快得多。”', -120, 34);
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

/** 清晰重绘《澄岚水镇悬赏图》手绘羊皮纸卷与红蜡封悬赏令（768x512） */
function createChenglanBountyMapTex(THREE, tracker) {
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

  // 顶栏深蓝金字标题横幅
  const hdr = ctx.createLinearGradient(26, 26, 742, 94);
  hdr.addColorStop(0, '#1c3a56');
  hdr.addColorStop(0.5, '#274f72');
  hdr.addColorStop(1, '#1a354e');
  ctx.fillStyle = hdr;
  ctx.fillRect(28, 28, 712, 72);
  ctx.strokeStyle = '#e5bd66';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, 700, 60);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff5d6';
  ctx.font = 'bold 34px "STKaiti", "KaiTi", "Microsoft YaHei", serif';
  ctx.fillText('澄 岚 水 镇 悬 赏 图', 384, 64);

  // 左侧（x: 42..444）：澄岚溪镇手绘水路地图
  ctx.save();
  ctx.fillStyle = '#f8f0dc';
  ctx.fillRect(42, 114, 404, 356);
  ctx.strokeStyle = '#8b633a';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(42, 114, 404, 356);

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

  // 中央拱桥标注
  ctx.fillStyle = '#6e4223';
  ctx.fillRect(212, 328, 44, 62);
  ctx.strokeStyle = '#fef0c7';
  ctx.lineWidth = 2;
  ctx.strokeRect(216, 332, 36, 54);

  // 溪街石路 + 公会、老井、古樟、北林闸口手绘图标
  ctx.strokeStyle = '#bfa682';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(56, 266);
  ctx.lineTo(432, 266);
  ctx.stroke();

  // 图标与地名标注
  const marks = [
    { x: 108, y: 218, col: '#3b6ea5', label: '老井' },
    { x: 204, y: 204, col: '#9e2a2b', label: '冒险者公会' },
    { x: 298, y: 214, col: '#2d7a46', label: '古樟树' },
    { x: 392, y: 186, col: '#b45309', label: '北林闸口' },
    { x: 374, y: 418, col: '#15803d', label: '萤尾羊丘' },
  ];
  marks.forEach((m) => {
    ctx.fillStyle = m.col;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff9eb';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#2d1c10';
    ctx.font = 'bold 16px "Microsoft YaHei", serif';
    ctx.fillText(m.label, m.x, m.y - 20);
  });

  // 东北角红圈标注魔兽警告区
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.arc(386, 174, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 右下角罗盘玫瑰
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
  ctx.fillStyle = '#3b2416';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('N', 0, -27);
  ctx.restore();

  // 右侧（x: 466..726）：两张斜钉红蜡封悬赏令
  const posters = [
    {
      x: 468, y: 118, w: 256, h: 166, rot: -0.025,
      title: '【甲等悬赏】北林影豺群',
      sub: '北闸外密林近来影豺袭扰猎队',
      reward: '赏金：35 银币 · 商会核发',
      seal: '#b91c1c',
    },
    {
      x: 470, y: 300, w: 254, h: 166, rot: 0.02,
      title: '【巡溪委托】清溪夜航护卫',
      sub: '协助商船停泊与草叶祭灯巡查',
      reward: '赏金：18 银币 · 澄岚公会',
      seal: '#1d4ed8',
    },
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
    // 顶部红蜡封钉
    ctx.fillStyle = ps.seal;
    ctx.beginPath();
    ctx.arc(0, -ps.h * 0.5 + 16, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#6e1d15';
    ctx.font = 'bold 20px "Microsoft YaHei", serif';
    ctx.fillText(ps.title, 0, -26);
    ctx.fillStyle = '#3e3024';
    ctx.font = '15px "Microsoft YaHei", serif';
    ctx.fillText(ps.sub, 0, 8);
    ctx.strokeStyle = 'rgba(156,120,72,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-104, 30);
    ctx.lineTo(104, 30);
    ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 17px "Microsoft YaHei", serif';
    ctx.fillText(ps.reward, 0, 54);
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
    color: 0xb2bac2,
    bumpMap: ashlarBump,
    bumpScale: 0.022,
    roughness: 0.72,
    metalness: 0.06,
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

  // 交叉穹拱收圆立体花叶曲面片（6×5 细分并收圆顶部四角折痕，搭配柔和多瓣微球花簇遮蔽交叉卡边！）
  const botanicalCrossGeo = (() => {
    const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
    const base = new THREE.PlaneGeometry(0.58, 0.42, 6, 5);
    const bp = base.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const vx = bp.getX(i);
      const vy = bp.getY(i);
      const xNorm = vx / 0.29; // -1..+1
      const yNorm = (vy + 0.21) / 0.42; // 0(bottom)..1(top)
      // 柔和穹顶轮廓：收窄上缘并圆润下收顶部四角，杜绝生硬方形折角
      const rx = vx * (1.0 - 0.22 * yNorm * yNorm);
      const ry = vy - 0.095 * (xNorm * xNorm) * (yNorm * yNorm);
      const archZ = -0.055 * (xNorm * xNorm + (yNorm - 0.32) * (yNorm - 0.32));
      bp.setXYZ(i, rx, ry, archZ);
    }
    base.translate(0, 0.19, 0);
    const sp = base.attributes.position.array;
    const su = base.attributes.uv.array;
    const si = base.index.array;
    const vp = base.attributes.position.count;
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
    base.dispose();
    const g = tracker.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(mu, 2));
    g.setIndex(new THREE.BufferAttribute(mi, 1));
    g.computeVertexNormals();
    return g;
  })();

  // 柔和微球花蕾/叶冠点缀几何体（用于成簇遮蔽交叉花叶卡顶棱，呈自然蓬松绣球轮廓）
  const flowerFloretPuffGeo = tracker.geo(new THREE.IcosahedronGeometry(0.052, 1));
  const flowerLeafCushionGeo = tracker.geo(new THREE.IcosahedronGeometry(0.072, 1));
  const planterLeafCushionMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x457d44,
    roughness: 0.88,
    metalness: 0.01,
  }));

  // 自然外弯垂挂藤条曲面片（顶部锚定花箱口缘，向外柔和弧垂）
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
    return g;
  })();

  const sharedPlanterVineMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: createTrailingVineTex(77),
    transparent: true,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.78,
  }));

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

    // 高精 Alpha 镂空锯齿叶片 + 收圆穹拱交叉曲面片 + 柔和多瓣微球花簇遮蔽卡角
    const clusterTex = createBotanicalClusterTex(flowerHexes, seed);
    const clusterMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: clusterTex,
      transparent: true,
      alphaTest: 0.30,
      side: THREE.DoubleSide,
      roughness: 0.78,
      metalness: 0.02,
    }));
    const palette = flowerHexes && flowerHexes.length ? flowerHexes : [0xf4a896, 0xffe49e, 0xfff5e4];
    const floretMats = palette.map((hx) => tracker.mat(new THREE.MeshStandardMaterial({
      color: hx,
      roughness: 0.84,
      metalness: 0.01,
    })));
    const tuftCount = Math.max(4, Math.round(w * 3.8));
    for (let i = 0; i < tuftCount; i++) {
      const frac = tuftCount > 1 ? i / (tuftCount - 1) : 0.5;
      const tx = (frac - 0.5) * (w - 0.30) + (pr() - 0.5) * 0.08;
      const tz = (pr() - 0.5) * (d - 0.22);
      const tuft = new THREE.Mesh(botanicalCrossGeo, clusterMat);
      tuft.position.set(tx, h + 0.036, tz);
      const sc = 0.82 + pr() * 0.32;
      tuft.scale.set(sc, sc * (0.86 + pr() * 0.28), sc);
      tuft.rotation.set((pr() - 0.5) * 0.14, pr() * Math.PI * 2, (pr() - 0.5) * 0.14);
      pg.add(tuft);

      // 底部绿叶软垫 + 顶部 4 枚错落微球花瓣簇柔和包覆冠顶，彻底消除交叉片尖角
      const cushion = new THREE.Mesh(flowerLeafCushionGeo, planterLeafCushionMat);
      cushion.position.set(tx, h + 0.13, tz);
      cushion.scale.set(1.55 + pr() * 0.35, 0.72 + pr() * 0.18, 1.30 + pr() * 0.25);
      pg.add(cushion);

      const matUse = floretMats[i % floretMats.length];
      for (let b = 0; b < 4; b++) {
        const ba = (b / 4) * Math.PI * 2 + pr() * 0.6;
        const br = b === 0 ? 0.015 : (0.048 + pr() * 0.036);
        const puff = new THREE.Mesh(flowerFloretPuffGeo, b === 3 ? floretMats[(i + 1) % floretMats.length] : matUse);
        puff.position.set(
          tx + Math.cos(ba) * br,
          h + (b === 0 ? 0.27 : 0.22) + pr() * 0.055,
          tz + Math.sin(ba) * br * 0.85
        );
        const ps = (b === 0 ? 1.05 : 0.74) + pr() * 0.28;
        puff.scale.set(ps * 1.12, ps * 0.84, ps * 1.06);
        pg.add(puff);
      }
    }

    // 沿前沿自然弧垂的 4 缕高精 Alpha 镂空常春藤枝叶（彻底替代 9 颗扁圆球豆荚！）
    const vineCount = 4;
    for (let vi = 0; vi < vineCount; vi++) {
      const vf = (vi + 0.5) / vineCount - 0.5;
      const vx = vf * (w - 0.22) + (pr() - 0.5) * 0.06;
      const vpiv = new THREE.Group();
      vpiv.position.set(vx, h + 0.02, d * 0.5 + 0.025);
      const vMesh = new THREE.Mesh(archedVineGeo, sharedPlanterVineMat);
      const vsc = 0.78 + pr() * 0.42;
      vMesh.scale.set(vsc, vsc * (0.85 + (vi % 2) * 0.28), 1);
      vMesh.rotation.y = (pr() - 0.5) * 0.45;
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

      // 定位溪边晾晒架 (-10.2, 0, 2.55) 内的 5 枚低模硬圆锥
      if (Math.abs(grp.position.x + 10.2) < 0.25 && Math.abs(grp.position.z - 2.55) < 0.25) {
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

  // 原位替换晾晒架 (-10.2, 0, 2.55) 上的精细药草倒挂束、银鱼干与架下竹筛匾
  const rackUpgradeGroup = new THREE.Group();
  rackUpgradeGroup.position.set(-10.2, 0, 2.55);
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
    { x: 13.45, z: 2.62, style: 'standing', height: 2.78, ry: 0.0, tag: 'east' },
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

    // 湿石暖黄倒影光池（Additive 柔晕，零光源负担）
    const poolMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffcb72,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(spec.x, 0.023, spec.z);
    group.add(pool);

    carvedLanterns.push({ post, poolMat, phase: idx * 1.4, tag: spec.tag });
  });

  /* ==========================================================================
   * 【R5-2】定制招牌物 ①：溪畔编织草叶小船泊岸小景（致敬原著澄岚草叶船！）
   *   - 5 艘高精编织草叶小船（ExtrudeGeometry 弯翘叶壳 + TubeGeometry 叶脉龙骨与提灯竹钩 + LatheGeometry 船头暖光纸灯）
   *   - 扎入河床 y = -1.10 的樟木拴船桩 + 悬垂麻绳（TubeGeometry 悬链线）+ 水面微光与涟漪圈
   *   - 岸边草叶编织竹篮、半成品草叶小船与油灯陶罐（位于 -4.72, 2.48）
   * ========================================================================== */
  const leafBoatTex = createLeafBoatTex(THREE, tracker);
  const boatLeafMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: leafBoatTex,
    color: 0x70c67c,
    emissive: new THREE.Color(0x14482a),
    emissiveIntensity: 0.24,
    roughness: 0.48,
    metalness: 0.04,
    side: THREE.DoubleSide,
  }));
  const boatRibMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9ce28f,
    roughness: 0.52,
  }));
  const miniLanternPaperMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xfff0ce,
    emissive: new THREE.Color(0xffb44c),
    emissiveIntensity: 1.25,
    roughness: 0.42,
  }));

  // 共享弯曲草叶船舷壳（ExtrudeGeometry 尖梢叶形，左右对称拼合出空心舟舱）
  const leafWallShape = new THREE.Shape();
  leafWallShape.moveTo(-0.56, 0.14);
  leafWallShape.quadraticCurveTo(-0.26, -0.02, 0.0, -0.03);
  leafWallShape.quadraticCurveTo(0.28, -0.02, 0.58, 0.16);
  leafWallShape.quadraticCurveTo(0.26, 0.11, 0.0, 0.11);
  leafWallShape.quadraticCurveTo(-0.24, 0.11, -0.56, 0.14);
  const leafWallGeo = tracker.geo(new THREE.ExtrudeGeometry(leafWallShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  }));
  leafWallGeo.translate(0, 0, -0.011);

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

  const boatFloorGeo = tracker.geo(new THREE.BoxGeometry(0.66, 0.018, 0.20));
  const boatSeatGeo = tracker.geo(new THREE.BoxGeometry(0.10, 0.020, 0.26));
  const rippleRingGeo = tracker.geo(new THREE.RingGeometry(0.54, 0.64, 24));
  rippleRingGeo.rotateX(-Math.PI * 0.5);
  const boatWaterGlowGeo = tracker.geo(new THREE.CircleGeometry(0.52, 18));
  boatWaterGlowGeo.rotateX(-Math.PI * 0.5);

  function buildMooredLeafBoat({ x, z, ry, scale = 1.0, stakeX, stakeZ, phase }) {
    const boatRoot = new THREE.Group();
    boatRoot.position.set(x, -0.40, z);
    boatRoot.rotation.y = ry;
    boatRoot.scale.setScalar(scale);

    // 左右微倾围合成空心舟形的编织草叶船舷
    const leftSide = new THREE.Mesh(leafWallGeo, boatLeafMat);
    leftSide.position.set(0, 0.02, -0.10);
    leftSide.rotation.x = 0.32;
    const rightSide = new THREE.Mesh(leafWallGeo, boatLeafMat);
    rightSide.position.set(0, 0.02, 0.10);
    rightSide.rotation.x = -0.32;

    const keel = new THREE.Mesh(keelGeo, boatRibMat);
    const floorSlat = new THREE.Mesh(boatFloorGeo, bambooMat);
    floorSlat.position.set(0, 0.03, 0);
    const seat = new THREE.Mesh(boatSeatGeo, bambooRimMat);
    seat.position.set(-0.04, 0.085, 0);

    // 船头弧形竹灯钩 + 迷你暖杏纸灯 + 收敛柔和暖光晕
    const hook = new THREE.Mesh(prowHookGeo, bambooRimMat);
    const lantern = new THREE.Mesh(miniLanternGeo, miniLanternPaperMat);
    lantern.position.set(0.60, 0.16, 0);
    const lanternCap = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.056, 0.038, 6)), camphorDarkMat);
    lanternCap.position.set(0.60, 0.31, 0);

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffc86c,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0.60, 0.23, 0);
    halo.scale.set(0.44, 0.44, 1);

    // 舟底水面暖光倒影圈（克制不过曝）
    const waterGlowMat = tracker.mat(new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      color: 0xffc670,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const waterGlow = new THREE.Mesh(boatWaterGlowGeo, waterGlowMat);
    waterGlow.position.set(0.28, -0.010, 0);

    boatRoot.add(leftSide, rightSide, keel, floorSlat, seat, hook, lantern, lanternCap, halo, waterGlow);
    group.add(boatRoot);

    // 围绕小船缓缓扩散的水波涟漪环
    const ripMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xd8f5ec,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ripple = new THREE.Mesh(rippleRingGeo, ripMat);
    ripple.position.set(x, -0.402, z);
    group.add(ripple);

    // 扎入河床（y = -1.10..+0.46）的拴船木桩 + 麻绳绕结 + 悬链系船绳
    if (typeof stakeX === 'number' && typeof stakeZ === 'number') {
      const stake = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.088, 1.56, 8)), camphorDarkMat);
      stake.position.set(stakeX, -0.32, stakeZ);
      const wrapRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.082, 0.018, 6, 12)), hempRopeMat);
      wrapRing.rotation.x = Math.PI * 0.5;
      wrapRing.position.set(stakeX, 0.22, stakeZ);
      group.add(stake, wrapRing);

      // 系船麻绳从木桩自然下垂至小船尾部系环
      const sternX = x - Math.cos(ry) * 0.48 * scale;
      const sternZ = z + Math.sin(ry) * 0.48 * scale;
      const midX = (stakeX + sternX) * 0.5;
      const midZ = (stakeZ + sternZ) * 0.5;
      const ropeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(stakeX, 0.22, stakeZ),
        new THREE.Vector3(midX, -0.14, midZ),
        new THREE.Vector3(sternX, -0.28, sternZ),
      ]);
      const ropeMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(ropeCurve, 10, 0.013, 5, false)), hempRopeMat);
      group.add(ropeMesh);
    }

    return {
      root: boatRoot,
      baseX: x,
      baseY: -0.40,
      baseZ: z,
      baseRy: ry,
      haloMat,
      waterGlowMat,
      ripple,
      ripMat,
      phase,
    };
  }

  const mooredBoats = [
    // 西泊岸主景（对应交互点 ① chenglan_moored_leaf_boats @ -4.65, 1.55，适度放大醒目优雅）
    buildMooredLeafBoat({ x: -4.85, z: 4.18, ry: 0.26, scale: 1.24, stakeX: -5.32, stakeZ: 3.55, phase: 0.2 }),
    buildMooredLeafBoat({ x: -3.55, z: 4.55, ry: -0.22, scale: 1.16, stakeX: -3.95, stakeZ: 3.58, phase: 1.9 }),
    // 东泊岸对称呼应景（整体东移 +0.48m，确保船梢距放船青石埠右缘净水缝 >= 0.45m）
    buildMooredLeafBoat({ x: 4.85, z: 4.22, ry: -0.28, scale: 1.22, stakeX: 4.52, stakeZ: 3.55, phase: 4.7 }),
    buildMooredLeafBoat({ x: 6.02, z: 4.68, ry: 0.16, scale: 1.12, stakeX: 5.65, stakeZ: 3.58, phase: 5.8 }),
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
  const sampleBoat = new THREE.Mesh(leafWallGeo, boatLeafMat);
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
   * 【R5-3】定制招牌物 ②：暖黄灯笼茶点 / 草叶编织烟火小摊（东移至 x = 11.05, z = -2.32）
   *   彻底留出肉饼摊(xMax=6.38)与古樟(xMin=8.26)间 >= 1.88m 巷口通透走廊，
   *   避开古樟石台(z <= -3.61)与东移路灯(12.6, -2.85)，对应交互点 ② @ (11.35, -0.70)
   * ========================================================================== */
  const teaStallGroup = new THREE.Group();
  teaStallGroup.name = 'chenglan_tea_weaving_stall';
  teaStallGroup.position.set(11.05, streetY, -2.32);
  group.add(teaStallGroup);

  // 整摊底面接触阴影（y = 0.020）
  teaStallGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.32, d: 1.32, opacity: 0.44, y: streetShadowY - streetY, shape: 'rect' })
  );

  // 四根严丝合缝承托在倾斜雨棚下方的樟木立柱（后柱高 2.28m、前柱高 2.07m，严禁捅穿蓝白帆布顶！）+ 横梁 + 8 道木斜撑
  const backPostH = 2.28;
  const frontPostH = 2.07;
  [
    [-0.86, -0.42, backPostH],
    [0.86,  -0.42, backPostH],
    [-0.86,  0.42, frontPostH],
    [0.86,   0.42, frontPostH],
  ].forEach(([px, pz, ph]) => {
    const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.052, ph, 8)), camphorDarkMat);
    post.position.set(px, ph * 0.5, pz);
    post.castShadow = true;
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.10, 0.14)), bluestoneMat);
    plinth.position.set(px, 0.05, pz);
    teaStallGroup.add(post, plinth);

    // 柱顶 45° 实木斜撑（横向托起前后檐檩 + 纵向托起侧椽）
    const braceIn = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.34, 0.042)), camphorDarkMat);
    const sx = px < 0 ? 1 : -1;
    braceIn.position.set(px + sx * 0.12, ph - 0.13, pz);
    braceIn.rotation.z = sx * -0.78;
    const braceZ = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.30, 0.042)), camphorDarkMat);
    const sz = pz < 0 ? 1 : -1;
    braceZ.position.set(px, ph - 0.12, pz + sz * 0.11);
    braceZ.rotation.x = sz * 0.78;
    teaStallGroup.add(braceIn, braceZ);
  });

  // 棚下前后横檩与左右斜椽（全部严格贴合在蓝白帆布顶底面之下）
  const backPurlin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.065, 0.065)), camphorDarkMat);
  backPurlin.position.set(0, backPostH + 0.015, -0.42);
  const frontPurlin = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.065, 0.065)), camphorDarkMat);
  frontPurlin.position.set(0, frontPostH + 0.015, 0.42);
  const roofSlopeAng = Math.atan2(backPostH - frontPostH, 0.84);
  const sideRafterLen = Math.hypot(backPostH - frontPostH, 1.28);
  [-0.86, 0.86].forEach((rx) => {
    const rft = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.055, 0.06, sideRafterLen)), camphorDarkMat);
    rft.position.set(rx, (backPostH + frontPostH) * 0.5 + 0.02, 0.04);
    rft.rotation.x = roofSlopeAng;
    teaStallGroup.add(rft);
  });
  teaStallGroup.add(backPurlin, frontPurlin);

  const counterBody = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.76, 0.72, 0.80)), camphorDarkMat);
  counterBody.position.set(0, 0.40, 0);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  const counterTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.92, 0.065, 0.92)), cedarWarmMat);
  counterTop.position.set(0, 0.79, 0.02);
  counterTop.receiveShadow = true;
  const counterTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86, 0.04, 0.84)), brassMat);
  counterTrim.position.set(0, 0.14, 0);
  teaStallGroup.add(counterBody, counterTop, counterTrim);

  // 蓝染印花布艺挑帘顶棚（严密覆盖在横檩与斜椽上方，零立柱穿顶！）+ 微风摆动前垂裙边
  const stallCanopyTex = createIndigoStallCanopyTex(THREE, tracker);
  const stallCanopyMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: stallCanopyTex,
    roughness: 0.78,
    side: THREE.DoubleSide,
  }));
  const stallRoof = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.16, 1.36)), stallCanopyMat);
  stallRoof.position.set(0, (backPostH + frontPostH) * 0.5 + 0.075, 0.05);
  stallRoof.rotation.x = -Math.PI * 0.5 + roofSlopeAng;
  stallRoof.castShadow = true;
  teaStallGroup.add(stallRoof);

  const stallValancePivot = new THREE.Group();
  stallValancePivot.position.set(0, frontPostH - 0.01, 0.70);
  const stallValance = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.16, 0.22)), stallCanopyMat);
  stallValance.position.y = -0.11;
  stallValancePivot.add(stallValance);
  teaStallGroup.add(stallValancePivot);

  // 摊檐双角悬挂暖黄小纸灯笼（零 PointLight，纯温柔透纸自发光）
  const stallLanternPivots = [];
  [-0.86, 0.86].forEach((lx, idx) => {
    const lp = new THREE.Group();
    lp.position.set(lx, frontPostH - 0.02, 0.58);
    const body = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.06, 0.02),
      new THREE.Vector2(0.105, 0.10),
      new THREE.Vector2(0.10, 0.20),
      new THREE.Vector2(0.055, 0.26),
      new THREE.Vector2(0.002, 0.27),
    ], 10)), miniLanternPaperMat);
    body.position.y = -0.30;
    const cap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.06, 0.08, 0.03, 8)), camphorDarkMat);
    cap.position.y = -0.04;
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowDiscTex,
      color: 0xffc870,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.y = -0.17;
    sp.scale.set(0.80, 0.80, 1);
    lp.add(body, cap, sp);
    teaStallGroup.add(lp);
    stallLanternPivots.push({ pivot: lp, spMat, phase: idx * 2.1 });
  });

  // 桌面器物 ①：H.createTeaServiceSet 暖瓷茶碗点心组（柔暖象牙釉防台面过曝）
  const teaService = H.createTeaServiceSet(tracker, {
    scale: 0.86,
    includeStand: true,
    cups: 3,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf1e8d6,
    goldColor: 0xd9ad56,
    accentBlue: 0x245276,
  });
  teaService.position.set(-0.46, 0.825, 0.04);
  teaService.rotation.y = 0.18;
  teaStallGroup.add(teaService);

  // 桌面器物 ②：冒细白热气的双层竹蒸笼（LatheGeometry）+ 锤纹烤饼铜盘（LatheGeometry）
  const steamerGroup = new THREE.Group();
  steamerGroup.position.set(0.16, 0.825, -0.14);
  const tierGeo = tracker.geo(new THREE.CylinderGeometry(0.175, 0.175, 0.10, 18));
  const bandGeo = tracker.geo(new THREE.TorusGeometry(0.178, 0.011, 6, 20));
  for (let t = 0; t < 2; t++) {
    const tier = new THREE.Mesh(tierGeo, bambooMat);
    tier.position.y = 0.05 + t * 0.105;
    const band = new THREE.Mesh(bandGeo, bambooRimMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.095 + t * 0.105;
    steamerGroup.add(tier, band);
  }
  const lidGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.165, 0.032),
    new THREE.Vector2(0.08, 0.062),
    new THREE.Vector2(0.002, 0.072),
  ], 18));
  const steamerLid = new THREE.Mesh(lidGeo, bambooMat);
  steamerLid.position.y = 0.21;
  const lidHandle = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.036, 0.009, 6, 12, Math.PI)), bambooRimMat);
  lidHandle.position.y = 0.275;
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
      ws.position.set(0.08 + (i - 4.5) * 0.05, 0.12, 0.36);
    } else {
      ws.position.set((i - 1.5) * 0.03, 0.32 + i * 0.08, 0);
    }
    ws.scale.set(0.14, 0.18, 1);
    steamerGroup.add(ws);
    steamerWisps.push({ sprite: ws, mat: wm, phase: i * 1.35, isPan });
  }
  teaStallGroup.add(steamerGroup);

  // 烤饼铜盘与 5 枚焦糖褐立体鼓肚酥饼（LatheGeometry 鼓肚倒角 + 焦糖酥皮贴图法线，告别塑料象棋子！）
  const copperTrayGroup = new THREE.Group();
  copperTrayGroup.position.set(0.24, 0.825, 0.22);
  const copperPanGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.20, 0.032),
    new THREE.Vector2(0.188, 0.036),
    new THREE.Vector2(0.15, 0.008),
    new THREE.Vector2(0.002, 0.008),
  ], 18));
  copperTrayGroup.add(new THREE.Mesh(copperPanGeo, copperMat));

  const puffedPieGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.062, 0.009),
    new THREE.Vector2(0.067, 0.020), // 鼓肚倒角
    new THREE.Vector2(0.062, 0.030),
    new THREE.Vector2(0.044, 0.038),
    new THREE.Vector2(0.020, 0.042), // 烘烤微隆穹顶
    new THREE.Vector2(0.002, 0.043),
  ], 16));
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2 + 0.22;
    const pie = new THREE.Mesh(puffedPieGeo, pastryGoldMat);
    pie.position.set(Math.cos(a) * 0.072, 0.009 + (p % 2) * 0.012, Math.sin(a) * 0.072);
    pie.rotation.set((p % 2 === 0 ? 0.08 : -0.06), a, (p - 2) * 0.05);
    pie.castShadow = true;
    copperTrayGroup.add(pie);
  }
  teaStallGroup.add(copperTrayGroup);

  // 桌面器物 ③：H.createDetailedBookstack 澄岚镇志手抄册与草叶编织图谱
  const weavingBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.72,
    seed: 82,
    withShadow: true,
  });
  weavingBooks.position.set(0.62, 0.825, 0.02);
  weavingBooks.rotation.y = -0.28;
  teaStallGroup.add(weavingBooks);

  // 小摊东侧人字手绘价目与折船木牌（x = 12.24, z = -1.96，彻底让出西侧巷口与路灯，带接触阴影）
  const boardGroup = new THREE.Group();
  boardGroup.position.set(12.24, streetY, -1.96);
  boardGroup.rotation.y = -0.32;
  const boardTex = createTeaWeavingBoardTex(THREE, tracker);
  const boardFaceMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: boardTex,
    roughness: 0.62,
    metalness: 0.04,
  }));
  const fLeaf = new THREE.Group();
  fLeaf.position.set(0, 0.88, 0);
  fLeaf.rotation.x = -0.18;
  const fFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.60, 0.84, 0.045)), camphorDarkMat);
  fFrame.position.y = -0.32;
  fFrame.castShadow = true;
  const fPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.52, 0.74)), boardFaceMat);
  fPlane.position.set(0, -0.32, 0.025);
  [-0.26, 0.26].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.94, 0.042)), camphorDarkMat);
    leg.position.set(lx, -0.45, 0);
    fLeaf.add(leg);
  });
  fLeaf.add(fFrame, fPlane);

  const bLeaf = new THREE.Group();
  bLeaf.position.set(0, 0.88, 0);
  bLeaf.rotation.x = 0.20;
  [-0.26, 0.26].forEach((lx) => {
    const leg = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, 0.94, 0.042)), camphorDarkMat);
    leg.position.set(lx, -0.45, 0);
    bLeaf.add(leg);
  });
  const bBrace = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.54, 0.036, 0.03)), camphorDarkMat);
  bBrace.position.set(0, -0.58, 0);
  bLeaf.add(bBrace);
  boardGroup.add(
    fLeaf,
    bLeaf,
    H.createContactShadowDecal(tracker, { w: 0.78, d: 0.68, opacity: 0.40, y: streetShadowY - streetY, shape: 'rect' })
  );
  group.add(boardGroup);

  // 摊前两张提亮暖蜜橡木茶凳（告别黑炭暗木色，各带接触阴影）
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
  [[10.48, -1.62], [11.62, -1.64]].forEach(([sx, sz]) => {
    const sg = new THREE.Group();
    sg.position.set(sx, streetY, sz);
    const seat = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.21, 0.19, 0.045, 14)), stoolHoneyTopMat);
    seat.position.y = 0.42;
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
      const leg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 6)), stoolHoneyLegMat);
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
  galleryGroup.position.set(-16.85, streetY, -3.05);
  galleryGroup.rotation.y = 0;
  group.add(galleryGroup);

  galleryGroup.add(
    H.createContactShadowDecal(tracker, { w: 2.68, d: 1.15, opacity: 0.44, y: streetShadowY - streetY, shape: 'rect' })
  );

  [-1.08, 1.08].forEach((px) => {
    const plinth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.22, 0.32)), bluestoneMat);
    plinth.position.set(px, 0.11, 0);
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
  const bountyMapTex = createChenglanBountyMapTex(THREE, tracker);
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
  const chronTex = createChenglanChronicleTex(THREE, tracker);
  const chronFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.94, 0.045)), brassMat);
  chronFrame.position.set(0.62, 1.44, 0.055);
  const chronPlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(0.65, 0.87)),
    tracker.mat(new THREE.MeshStandardMaterial({ map: chronTex, roughness: 0.68, metalness: 0.04 }))
  );
  chronPlane.position.set(0.62, 1.44, 0.082);
  galleryGroup.add(chronFrame, chronPlane);

  // 公告栏下方立体雕花木花箱 + 蓬松圆润立体花卉（彻底取代蓝灰刺猬假草！）
  const galPlanter = buildSculptedFlowerPlanter({
    w: 1.48,
    h: 0.30,
    d: 0.36,
    flowerHexes: [0xf4a28c, 0xffe49c, 0xfff4df, 0x9ecdf2],
    seed: 941,
  });
  galPlanter.position.set(0, 0, 0.24);
  galleryGroup.add(galPlanter);

  /* ==========================================================================
   * 【R6】次级微细节：岸边立体雕木花箱 + 湿石岸缘自然散落物
   * ========================================================================== */

  // 1. 溪岸 3 组立体雕木绣球/暖花花箱（右岸花箱微调至 5.14, 2.58 彻底远离栏杆起端立柱 4.25 与东泊桩 4.52，圆润花冠漫出木箱与木栏）
  [
    { x: -5.95, z: 2.52, w: 1.24, hexes: [0x93c5fd, 0xfef3c7, 0xfff7ed], seed: 951 },
    { x: 5.14,  z: 2.58, w: 1.16, hexes: [0xf9a8d4, 0xfde68a, 0xfff5e6], seed: 952 },
    { x: 10.95, z: 2.52, w: 1.24, hexes: [0xfb7185, 0xfcd34d, 0xfff1f2], seed: 953 },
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

  // 2. 为保留的 2 组街边净空花箱补缀清爽绿藤（彻底移除穿插公会石阶的 [-0.8, -3.2] 花箱与粉白垂藤涂抹！）
  [
    { x: -12.6, z: -2.68, style: 'ivy', seed: 961 },
    { x: 13.25, z: -3.02, style: 'ivy', seed: 964 },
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
    // 湿润溪卵石：严收进南北路缘脚缝（北侧 z = -2.85..-2.65 绝不摆上路缘石顶面！）且压扁贴地
    { x: -8.2,  z: -2.75, flattenY: 0.45, yOff: 0.004, opts: { type: 'pebbles', count: 22, width: 11.6, depth: 0.20, scale: 0.72, color: 0x6d7b82, seed: 401 } },
    { x: 8.6,   z: -2.75, flattenY: 0.45, yOff: 0.004, opts: { type: 'pebbles', count: 22, width: 11.6, depth: 0.20, scale: 0.72, color: 0x6d7b82, seed: 402 } },
    { x: -7.8,  z: 2.68,  flattenY: 0.46, yOff: 0.004, opts: { type: 'pebbles', count: 24, width: 10.8, depth: 0.22, scale: 0.70, color: 0x62727a, seed: 403 } },
    { x: 9.4,   z: 2.68,  flattenY: 0.46, yOff: 0.004, opts: { type: 'pebbles', count: 22, width: 10.2, depth: 0.22, scale: 0.70, color: 0x62727a, seed: 404 } },
    // 柔和岸石青苔枕（自然替代原场景 28 块粗糙十二面体青苔）
    { x: -10.5, z: 3.12,  opts: { type: 'moss', count: 18, width: 14.0, depth: 0.46, scale: 0.72, color: 0x3a6b42, y: 0.16, seed: 501 } },
    { x: 11.2,  z: 3.12,  opts: { type: 'moss', count: 16, width: 13.0, depth: 0.46, scale: 0.72, color: 0x3f7044, y: 0.16, seed: 502 } },
    { x: -7.0,  z: -3.60, opts: { type: 'moss', count: 10, radius: 1.55, scale: 0.56, color: 0x3b6c40, y: 0.12, seed: 503 } },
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

    // 4. 溪街 4 盏雕花木铁提灯柱烛芯微颤 + 湿石暖黄倒影光池
    for (let i = 0; i < carvedLanterns.length; i++) {
      const cl = carvedLanterns[i];
      const tagBoost = cl.tag === 'boat' ? boatBoost : cl.tag === 'tea' ? teaBoost : 0;
      cl.post.setForcedOn(tagBoost > 0.12);
      cl.post.update(elapsed, safeEnv);
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 4.4 + cl.phase);
      cl.poolMat.opacity = Math.min(
        0.54,
        (0.11 + warmLv * 0.15 + rain * 0.12 + tagBoost * 0.18) * breath
      );
    }

    // 5. 5 艘泊岸草叶小船随水波轻浮摇摆、船头纸灯微颤与水面涟漪圈
    miniLanternPaperMat.emissiveIntensity = (0.72 + warmLv * 0.62 + boatBoost * 0.55 + teaBoost * 0.30)
      * (0.94 + 0.06 * Math.sin(elapsed * 5.2));
    for (let i = 0; i < mooredBoats.length; i++) {
      const b = mooredBoats[i];
      const waveAmp = 1.0 + wind * 0.40 + boatBoost * 0.45;
      b.root.position.y = b.baseY + Math.sin(elapsed * 2.1 + b.phase) * 0.018 * waveAmp;
      b.root.position.z = b.baseZ + Math.cos(elapsed * 1.15 + b.phase) * 0.036;
      b.root.rotation.z = Math.sin(elapsed * 1.85 + b.phase) * 0.048 * waveAmp;
      b.root.rotation.x = Math.cos(elapsed * 1.55 + b.phase) * 0.036 * waveAmp;
      b.root.rotation.y = b.baseRy + Math.sin(elapsed * 0.9 + b.phase) * 0.055;

      const glowFlicker = 0.90 + 0.10 * Math.sin(elapsed * 5.4 + b.phase);
      b.haloMat.opacity = Math.min(0.46, (0.16 + warmLv * 0.18 + boatBoost * 0.16) * glowFlicker);
      b.waterGlowMat.opacity = Math.min(0.26, (0.09 + warmLv * 0.10 + boatBoost * 0.10) * glowFlicker);

      const ripCycle = ((elapsed * (0.42 + boatBoost * 0.35) + b.phase * 0.31) % 1.0);
      const rScale = 0.72 + ripCycle * 0.92;
      b.ripple.scale.set(rScale, 1, rScale);
      b.ripMat.opacity = Math.sin(ripCycle * Math.PI) * (0.16 + boatBoost * 0.14);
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

    stallValancePivot.rotation.x = Math.sin(elapsed * (2.0 + wind * 2.5)) * (0.045 + wind * 0.085);
    for (let i = 0; i < stallLanternPivots.length; i++) {
      const sl = stallLanternPivots[i];
      sl.pivot.rotation.z = Math.sin(elapsed * (1.8 + wind * 2.0) + sl.phase) * (0.04 + wind * 0.08);
      sl.spMat.opacity = Math.min(0.62, (0.18 + warmLv * 0.22 + teaBoost * 0.20));
    }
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
