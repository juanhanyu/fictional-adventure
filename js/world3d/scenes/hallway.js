/**
 * hallway.js — 场景 #3：公爵府 · 祖先画廊长廊（全宅邸中央枢纽）
 * 《转生千金～到了异世界就要悠闲地生活》HD-2D 3D 实景模块
 *
 * 五阶段只增不减打磨：精制 · 再精细化 · 高质量化 · 创意化 · 检查
 * - 54 米宏伟雪瓷哥特拱廊、48 米绯红鎏金长毯、11 扇风格各异的独立雕花出口门扉
 * - 6 幅历代公爵鎏金油画肖像与逐幅射灯考据系统、4 尊镀银全身骑士铠甲、5 盏水晶枝形吊灯
 * - 5 扇哥特彩绘高窗与斜射丁达尔体积光、窗外双透视庭院景深盒
 * - 核心创意：「火夜记忆回响机关」实时在【日常雪瓷暖光】与【《转折点》政变火夜】间无缝切换
 */

export const SCENE_META = {
  id: 'hallway',
  walkBounds: { minX: -24, maxX: 24, minZ: -2.6, maxZ: 2.8 },
  camera: { height: 4.95, dist: 15.8, fov: 38, lookY: 2.58, minX: -17.5, maxX: 17.5 },
  qualityPasses: ['精制', '再精细化', '高质量化', '创意化', '检查'],
  innovations: [
    '火夜记忆回响机关·日常雪瓷与政变火海双形态切换',
    '历代公爵肖像画廊逐幅射灯考据与5盏吊灯波浪金辉',
  ],
};

// 历代维斯特利亚公爵肖像考据档案（6 幅油画，恪守原著：三代前自王室分出掌管外交，历代先祖不具名；#5 母公爵夫人索菲亚，#6 父公爵克劳德）
const PORTRAIT_LORE = [
  {
    title: '初代维斯特利亚公爵',
    years: '三代前自王室分封',
    desc: '三代前从王室分出、受命掌管外交的初代公爵（历代先祖不具名）。画中的他手按一卷外交文书，神情严肃地望向走廊；分家时他唯一坚持带走刻有王室小纹章的银杯，只因在外交场合用着熟悉的器物会更安心。',
  },
  {
    title: '初代公爵夫人',
    years: '维斯特利亚先祖',
    desc: '身着深蓝丝绒华服的银发女爵（历代先祖不具名）。随初代公爵自立门户后亲手打理起公爵府邸与藏书室，将冰系魔力凝霜化阵的心得留存于密卷，画框角落仍留有淡蓝星霜徽印。',
  },
  {
    title: '二代维斯特利亚公爵',
    years: '维斯特利亚先祖',
    desc: '身着礼仪银甲、披深蓝绒袍的先代公爵（历代先祖不具名）。走廊画像中穿甲胄的先祖正是他，承袭王国外交重任与宅邸仪制，亦是长廊四尊镀银全身骑士甲的礼装原型。',
  },
  {
    title: '二代公爵夫人',
    years: '维斯特利亚先祖',
    desc: '头戴冠冕、身着深红金绣华服的先代公爵夫人（历代先祖不具名）。她主持整饬了这座雪瓷画廊与窗外花圃，以静雅从容的礼待之风奠定了维斯特利亚公爵府的气象。',
  },
  {
    title: '当代公爵夫人 · 索菲亚·维斯特利亚',
    years: '母公爵夫人',
    desc: '贝阿特丽丝、希尔维亚与爱丽丝的母亲。气质温婉端庄、宛若油画里走出来的贵妇人，平时言简意赅却目光澄明，总在细微之处默默照拂着公爵府与三位女儿。',
  },
  {
    title: '当代公爵 · 克劳德·维斯特利亚',
    years: '父公爵',
    desc: '贝阿特丽丝、希尔维亚与爱丽丝的父亲，掌管王国外交事务的当代维斯特利亚公爵。画中的他蓄须儒雅、身伴典籍与浑天仪，待客温润耐心，眉宇间藏着不太善言辞却深沉柔软的守护之力。',
  },
];

// 骑士铠甲微交互趣味台词
const KNIGHT_QUIPS = [
  '擦亮镀银护手：镜面般的胸甲映出希尔维亚小小的银发身影，连衣领上的雪绒缎带都清晰可见！',
  '轻拭骑士指节：银白流光掠过护甲缝隙，护手内侧竟刻着初代公爵留下的微小雪莲暗纹。',
  '拂去剑柄浮尘：双手重剑发出清越的金属共鸣，仿佛沉默守卫着整条祖先长廊的骑士誓言。',
];

// 家族冰蓝纹章纪念柱箴言
const CREST_MOTTOS = [
  '“纵使烈焰焚城，霜心不改其明。”——冰蓝纹章泛起澄澈涟漪，温柔回应着维斯特利亚血脉的共鸣。',
  '“于静默中积雪，于长夜里映月。”——石柱浮雕上的冰晶雪莲缓缓旋转，洒下细碎的寒星微光。',
  '“守护挚爱之人，便是贵族剑盾唯一的意义。”——丝丝沁凉魔力沿着大理石纹路在脚下铺开冰蓝法阵。',
];

// 11 个权威出口精确零重叠布局（间距 >= 3.6m）
const PORTAL_OVERRIDES = {
  nursery: { x: -22.6, z: 0.2, spawnX: -20.8, spawnZ: 0.6, radius: 1.65, color: 0xfde68a },
  ownroom: { x: -18.2, z: -2.1, spawnX: -18.2, spawnZ: -0.6, radius: 1.65, color: 0x7dd3fc },
  parlor: { x: -13.6, z: -2.1, spawnX: -13.6, spawnZ: -0.6, radius: 1.65, color: 0xfbbf24 },
  study: { x: -8.6, z: -2.1, spawnX: -8.6, spawnZ: -0.6, radius: 1.65, color: 0xa78bfa },
  balcony: { x: -3.6, z: -2.2, spawnX: -3.6, spawnZ: -0.6, radius: 1.65, color: 0x93c5fd },
  garden: { x: 1.4, z: -2.2, spawnX: 1.4, spawnZ: -0.6, radius: 1.65, color: 0x6ee7b7 },
  chapel: { x: 6.4, z: -2.2, spawnX: 6.4, spawnZ: -0.6, radius: 1.65, color: 0x60a5fa },
  dining: { x: 11.4, z: -2.1, spawnX: 11.4, spawnZ: -0.6, radius: 1.65, color: 0xf59e0b },
  training: { x: 16.0, z: -2.1, spawnX: 16.0, spawnZ: -0.6, radius: 1.65, color: 0xef4444 },
  kitchen: { x: 20.2, z: -1.9, spawnX: 19.6, spawnZ: -0.4, radius: 1.65, color: 0xfb923c },
  cellar: { x: 22.8, z: 1.1, spawnX: 21.0, spawnZ: 1.1, radius: 1.65, color: 0x818cf8 },
};

export function buildScene(THREE, ctx) {
  const { texLib, worldTex, H, meta } = ctx;
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'scene_hallway';

  // 安全克隆共享贴图并设置独立平铺倍率（绝不污染全局共享贴图，异步图片纹理直接复用防丢失加载）
  function cloneRepeatTex(baseTex, rx, ry) {
    if (!baseTex || typeof baseTex.clone !== 'function') return null;
    if (baseTex.userData?.url) return baseTex;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return tracker.tex(t);
  }

  // 安全读取 worldTex PBR 法线与粗糙度通道（兼容 tex.userData.* 与 worldTex.normals/roughness.*）
  function resolveNormalTex(baseTex, fallbackKey, rx, ry) {
    const raw = baseTex?.userData?.normalMap || worldTex?.normals?.[fallbackKey] || null;
    return raw ? cloneRepeatTex(raw, rx, ry) : null;
  }

  function resolveRoughTex(baseTex, fallbackKey, rx, ry) {
    const raw = baseTex?.userData?.roughnessMap || worldTex?.roughness?.[fallbackKey] || null;
    return raw ? cloneRepeatTex(raw, rx, ry) : null;
  }

  // 生成雪瓷青花细颈宫廷瓷瓶釉面贴图
  function makePorcelainVaseTex() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#fbfdff');
    bg.addColorStop(0.42, '#f1f7fe');
    bg.addColorStop(0.84, '#e3eefb');
    bg.addColorStop(1.0, '#d6e5f7');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 瓶口、肩部与圈足皇家蓝青花纹带 + 细金线
    g.fillStyle = '#1658eb';
    g.fillRect(0, 10, 256, 9);
    g.fillRect(0, 54, 256, 6);
    g.fillRect(0, 224, 256, 10);
    g.fillStyle = '#e5c26b';
    g.fillRect(0, 20, 256, 3);
    g.fillRect(0, 61, 256, 2.5);
    g.fillRect(0, 220, 256, 3);

    // 缠枝雪莲与冰蓝卷草纹饰
    g.strokeStyle = '#1d4ed8';
    g.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 142;
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.78)' : 'rgba(96,165,250,0.62)';
        g.beginPath();
        g.ellipse(0, -17, 4.2, 10.5, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 4.8, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.beginPath();
      g.moveTo(cx + 21, cy - 10);
      g.quadraticCurveTo(cx + 32, cy - 28, cx + 43, cy - 8);
      g.quadraticCurveTo(cx + 32, cy + 26, cx + 21, cy + 12);
      g.stroke();
    }

    // 冰晶回纹饰带
    g.strokeStyle = 'rgba(22,88,235,0.48)';
    g.lineWidth = 1.5;
    for (let x = 8; x < 256; x += 16) {
      g.beginPath();
      g.moveTo(x, 76); g.lineTo(x + 8, 86); g.lineTo(x, 96); g.lineTo(x - 8, 86);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.moveTo(x, 194); g.lineTo(x + 8, 204); g.lineTo(x, 214); g.lineTo(x - 8, 204);
      g.closePath();
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 生成墙根自然环境光遮蔽（AO）柔化过渡贴图
  function makeWallAoTex() {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0.0, 'rgba(18,30,54,0.34)');
    gr.addColorStop(0.32, 'rgba(22,36,64,0.16)');
    gr.addColorStop(0.7, 'rgba(26,42,74,0.05)');
    gr.addColorStop(1.0, 'rgba(26,42,74,0.0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 16, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // 生成公爵府雪瓷大理石切角拼花地砖三通道 512×512 PBR 套件（单砖 ±8.5% 明暗冷暖微差 + 独立切割矿脉 + 深陷砖缝 AO/Sobel 法线 + 高对比磨石粗糙度，彻底消灭塑料反光布感）
  function makePorcelainMarbleFloorSuite(rx = 11.5, ry = 2.2) {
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

    let seed = 314159;
    const rng = () => {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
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

    const warpXN = makePeriodicNoise(6, 6, 41011);
    const warpYN = makePeriodicNoise(6, 6, 41023);
    const cloudN = makePeriodicNoise(12, 12, 41047);
    const grainN = makePeriodicNoise(32, 32, 41077);
    const fineN = makePeriodicNoise(64, 64, 41113);
    const pitN = makePeriodicNoise(48, 48, 41141);
    const edgeN = makePeriodicNoise(32, 32, 41179);

    const cells = 4;
    const total = cells * cells;
    const tileTone = new Float32Array(total);
    const tileTemp = new Float32Array(total);
    const tileWear = new Float32Array(total);
    const tileHeight = new Float32Array(total);
    const tileOffU = new Float32Array(total);
    const tileOffV = new Float32Array(total);
    const tileVeinDir = new Float32Array(total);
    for (let i = 0; i < total; i++) {
      tileTone[i] = 1.0 + (rng() - 0.5) * 0.19; // ±9.5% 单砖明暗微差，远视清晰区分天然切割石板
      tileTemp[i] = (rng() - 0.5) * 16.0;       // 冷雪瓷 / 温象牙冷暖微差
      tileWear[i] = 0.42 + rng() * 0.58;
      tileHeight[i] = (rng() - 0.5) * 0.050;    // 相邻大理石砖微高差
      tileOffU[i] = rng();
      tileOffV[i] = rng();
      tileVeinDir[i] = (rng() > 0.5 ? 1 : -1) * (0.65 + rng() * 0.7);
    }

    const mImg = mCtx.createImageData(sz, sz);
    const rImg = rCtx.createImageData(sz, sz);
    const nImg = nCtx.createImageData(sz, sz);
    const mDst = mImg.data;
    const rDst = rImg.data;
    const nDst = nImg.data;
    const height = new Float32Array(sz * sz);

    const groutHalf = 0.0185; // 清晰深陷冷灰大理石砖缝 (~4.7px)
    const bevelW = 0.034;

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
        const tid = gy * cells + gx;
        const isWarmSlab = ((gx + gy) & 1) === 1;

        const gNoise = grainN(u, v);
        const fNoise = fineN(u, v);
        const pNoise = pitN(u, v);
        const speck = hash2i(x, y, 41213);

        // 极细微手工切石边界扰动，告别机械塑料网格感
        const eJit = (edgeN(u, v) - 0.5) * 0.0055 + (fNoise - 0.5) * 0.0025;
        const distL = lx + eJit;
        const distR = (1.0 - lx) - eJit;
        const distT = ly + eJit;
        const distB = (1.0 - ly) - eJit;
        const edgeDist = Math.min(Math.min(distL, distR), Math.min(distT, distB));

        const tileMask = smoothstep(groutHalf - 0.0035, groutHalf + 0.0050, edgeDist);
        const bevelRamp = smoothstep(groutHalf, groutHalf + bevelW, edgeDist);
        const creviceAO = smoothstep(groutHalf * 0.5, groutHalf + bevelW * 2.3, edgeDist);

        // 贵族切角菱形深青蓝石嵌块（Cabochon corner inlay）及精致内嵌细缝
        const cornerSum = Math.min(
          lx + ly,
          (1.0 - lx) + ly,
          lx + (1.0 - ly),
          (1.0 - lx) + (1.0 - ly)
        );
        const cabEdge = 0.148 + (fNoise - 0.5) * 0.003;
        const isCabochon = cornerSum < cabEdge ? 1.0 : 0.0;
        const cabDist = Math.abs(cornerSum - cabEdge);
        const cabGroove = (1.0 - smoothstep(0.004, 0.014, cabDist)) * tileMask;
        // 极克制的香槟金细线饰边（绕大砖内框 0.088 处）
        const inlayDist = Math.abs(edgeDist - 0.092);
        const goldInlay = isCabochon < 0.5 && cornerSum > cabEdge + 0.025
          ? (1.0 - smoothstep(0.003, 0.009, inlayDist)) * tileMask * 0.72
          : 0.0;

        // 每块石板独立偏移采样的天然冰蓝/银灰大理石云脉（跨砖自然断开，彰显真石切割拼贴！）
        const tu = (lx * 0.55 + tileOffU[tid]) % 1.0;
        const tv = (ly * 0.55 + tileOffV[tid]) % 1.0;
        const wx = warpXN(tu, tv);
        const wy = warpYN(tu, tv);
        const cloud = cloudN(tu, tv);
        const phase = (tu * 1.8 + tv * tileVeinDir[tid]) * Math.PI * 2.0 + (wx * 2.3 + wy * 1.9) * Math.PI;
        const vRaw = 1.0 - Math.abs(Math.sin(phase));
        const primaryVein = Math.pow(vRaw, 9) * 0.68;
        const fineVein = Math.pow(Math.max(0, 1.0 - Math.abs(Math.sin(phase * 2.3 + wx * 3.1))), 14) * 0.42;
        const veinSum = clamp01(primaryVein + fineVein);

        // 天然石材微孔蚀坑与石英微粒
        const pitDepth = pNoise < 0.21 ? Math.pow((0.21 - pNoise) / 0.21, 1.85) : 0.0;
        const darkSpeck = speck < 0.04 ? (0.04 - speck) / 0.04 : 0.0;
        const crystalGlint = speck > 0.968 ? (speck - 0.968) / 0.032 : 0.0;

        // 1) 真实几何高度场（深陷砖缝 0.14、倒角坡面、单砖高差、角嵌石细缝、矿脉微凹、微孔颗粒）
        const surfH =
          (cloud - 0.5) * 0.038 +
          (gNoise - 0.5) * 0.034 +
          (fNoise - 0.5) * 0.024 +
          (speck - 0.5) * 0.015 -
          veinSum * 0.055 -
          pitDepth * 0.13;
        const slabH = 0.72 + tileHeight[tid] + bevelRamp * 0.14 + surfH - cabGroove * 0.20 - isCabochon * 0.025 + goldInlay * 0.028;
        const groutH = 0.08 + (gNoise - 0.5) * 0.035 + (speck - 0.5) * 0.028;
        height[rowBase + x] = clamp01(lerp(groutH, slabH, tileMask));

        // 2) 漫反射（雪瓷冷白/温象牙白交替 + ±9.5% 单砖明暗冷暖差 + 清晰冰蓝矿脉 + 深蓝灰角石 + 深陷砖缝 AO）
        const tone = tileTone[tid];
        const temp = tileTemp[tid];
        let sr, sg, sb;
        if (isCabochon > 0.5) {
          // 深冰灰蓝皇室石板角嵌石
          sr = (82 + temp * 0.28) * (0.94 + (tone - 1.0) * 0.7) + (cloud - 0.5) * 14;
          sg = (98 + temp * 0.15) * (0.94 + (tone - 1.0) * 0.7) + (cloud - 0.5) * 15;
          sb = (126 - temp * 0.30) * (0.94 + (tone - 1.0) * 0.7) + (cloud - 0.5) * 16;
        } else {
          const baseR = isWarmSlab ? 236 : 227;
          const baseG = isWarmSlab ? 234 : 233;
          const baseB = isWarmSlab ? 228 : 242;
          sr = (baseR + temp * 0.48) * tone + (cloud - 0.5) * 12;
          sg = (baseG + temp * 0.18) * tone + (cloud - 0.5) * 11;
          sb = (baseB - temp * 0.44) * tone + (cloud - 0.5) * 10;
          // 清晰冰蓝/冷银灰天然矿脉
          sr = lerp(sr, 154, veinSum * 0.62);
          sg = lerp(sg, 172, veinSum * 0.56);
          sb = lerp(sb, 200, veinSum * 0.42);
        }

        // 香槟金饰丝微缀
        if (goldInlay > 0.01) {
          sr = lerp(sr, 214, goldInlay * 0.78);
          sg = lerp(sg, 186, goldInlay * 0.78);
          sb = lerp(sb, 126, goldInlay * 0.78);
        }

        // 微颗粒肌理与天然微孔
        const gritMod = (gNoise - 0.5) * 12 + (fNoise - 0.5) * 8;
        sr += gritMod - pitDepth * 24 - darkSpeck * 26 + crystalGlint * 14;
        sg += gritMod - pitDepth * 22 - darkSpeck * 24 + crystalGlint * 14;
        sb += gritMod * 1.02 - pitDepth * 19 - darkSpeck * 21 + crystalGlint * 15;

        // 左上微亮倒角石棱 + 右下深咬影 + 深陷边缘接触 AO
        const topLeftRim = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.22, Math.min(distT, distL))) * tileMask;
        const botRightRim = (1.0 - smoothstep(groutHalf, groutHalf + bevelW * 1.22, Math.min(distB, distR))) * tileMask;
        const edgeLight = topLeftRim * 14.5 - botRightRim * 19.0;
        const aoMul = (0.68 + creviceAO * 0.32) * (1.0 - cabGroove * 0.38);
        sr = (sr + edgeLight) * aoMul;
        sg = (sg + edgeLight) * aoMul;
        sb = (sb + edgeLight * 1.04) * aoMul;

        // 深冷灰石砖缝砂浆（比砖面暗约 62%，清晰勾勒每块拼花大理石砖缝深邃 AO！）
        const gGrit = (gNoise - 0.5) * 14 + (speck - 0.5) * 10;
        const mr = 78 + gGrit;
        const mg = 88 + gGrit;
        const mb = 106 + gGrit * 1.05;

        const r = lerp(mr, sr, tileMask);
        const g = lerp(mg, sg, tileMask);
        const b = lerp(mb, sb, tileMask);

        // 3) 高对比抛光与微颗粒物理粗糙度贴图（抛光大理石中心 0.24–0.34 映衬吊灯金辉，天然矿脉/微孔/磨砂边角 0.54–0.68，深陷砖缝 0.92–0.98 哑光！）
        const centerWear = smoothstep(0.05, 0.24, edgeDist) * tileWear[tid];
        let tileRough =
          (isCabochon > 0.5 ? 0.36 : 0.32) -
          centerWear * 0.075 +
          veinSum * 0.16 +
          (1.0 - cloud) * 0.055 +
          (gNoise - 0.5) * 0.095 +
          (fNoise - 0.5) * 0.060 +
          pitDepth * 0.20 +
          darkSpeck * 0.075 -
          crystalGlint * 0.045 +
          (1.0 - creviceAO) * 0.18 +
          cabGroove * 0.24;
        if (goldInlay > 0.01) tileRough = lerp(tileRough, 0.26, goldInlay * 0.8);
        tileRough = Math.max(0.24, Math.min(0.68, tileRough));
        const groutRough = Math.max(0.92, Math.min(0.98, 0.952 + (speck - 0.5) * 0.032 + (1.0 - gNoise) * 0.018));
        const finalRough = lerp(groutRough, tileRough, tileMask);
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

    // 4) 周期无缝 3×3 Sobel 切线空间法线贴图（强化抛光与微颗粒石缝立体深度）
    const nStrength = 4.1;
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

  // 生成雪瓷冰莲家族纹章浮雕贴图
  function makeCrestTex() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    const rg = g.createRadialGradient(128, 128, 8, 128, 128, 118);
    rg.addColorStop(0, 'rgba(224,242,254,0.95)');
    rg.addColorStop(0.45, 'rgba(96,165,250,0.68)');
    rg.addColorStop(0.82, 'rgba(30,64,175,0.28)');
    rg.addColorStop(1, 'rgba(30,64,175,0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(128, 128, 118, 0, Math.PI * 2);
    g.fill();
    // 鎏金盾徽外环
    g.strokeStyle = '#e8c776';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(128, 128, 96, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    g.arc(128, 128, 84, 0, Math.PI * 2);
    g.stroke();
    // 八瓣冰晶雪莲纹章
    for (let i = 0; i < 8; i++) {
      g.save();
      g.translate(128, 128);
      g.rotate((i * Math.PI) / 4);
      g.fillStyle = i % 2 === 0 ? '#e0f2fe' : '#93c5fd';
      g.beginPath();
      g.moveTo(0, -14);
      g.quadraticCurveTo(16, -48, 0, -76);
      g.quadraticCurveTo(-16, -48, 0, -14);
      g.closePath();
      g.fill();
      g.strokeStyle = '#1e3a8a';
      g.lineWidth = 2;
      g.stroke();
      g.restore();
    }
    g.fillStyle = '#fef3c7';
    g.beginPath();
    g.arc(128, 128, 14, 0, Math.PI * 2);
    g.fill();
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // =========================================================================
  // 共享核心 PBR 材质库（全由 tracker 托管，统一安全可选链挂载法线与粗糙度）
  // =========================================================================
  const baseCarpet = worldTex.royalCarpet('#7f1d28', '#e8c776');
  const baseDamask = worldTex.damaskWallpaper('#e6eef8', '#c3d5ec');
  const carvedMarbleRaw = worldTex?.carvedMarble?.();
  const baseCarvedMarble = carvedMarbleRaw?.isTexture
    ? carvedMarbleRaw
    : (carvedMarbleRaw?.map || texLib?.marble?.map || null);
  const baseDarkWood = worldTex.woodPlanks('dark');
  const baseWarmWood = worldTex.woodPlanks('warm');

  const marbleFloorSuite = makePorcelainMarbleFloorSuite(11.5, 2.2);
  const marbleMap = marbleFloorSuite.map || cloneRepeatTex(texLib?.marble?.map || baseCarvedMarble, 11.5, 2.2);
  const marbleNorm = marbleFloorSuite.normalMap
    || cloneRepeatTex(texLib?.marble?.normalMap, 11.5, 2.2)
    || resolveNormalTex(texLib?.marble?.map || baseCarvedMarble, 'marble', 11.5, 2.2);
  const marbleRough = marbleFloorSuite.roughnessMap
    || cloneRepeatTex(texLib?.marble?.roughnessMap, 11.5, 2.2)
    || resolveRoughTex(texLib?.marble?.map || baseCarvedMarble, 'marble', 11.5, 2.2);
  const chapelFloorMap = cloneRepeatTex(marbleFloorSuite.map, 0.85, 0.85);
  const chapelFloorNorm = cloneRepeatTex(marbleFloorSuite.normalMap, 0.85, 0.85);
  const chapelFloorRough = cloneRepeatTex(marbleFloorSuite.roughnessMap, 0.85, 0.85);

  const carpetTex = cloneRepeatTex(baseCarpet, 16, 1);
  const carpetNorm = resolveNormalTex(baseCarpet, 'tapestry', 16, 1);
  const carpetRough = resolveRoughTex(baseCarpet, 'tapestry', 16, 1);

  const damaskTex = cloneRepeatTex(baseDamask, 18, 1.4);
  const damaskNorm = resolveNormalTex(baseDamask, 'tapestry', 18, 1.4);
  const damaskRough = resolveRoughTex(baseDamask, 'tapestry', 18, 1.4);

  const stoneClerestoryTex = cloneRepeatTex(baseCarvedMarble, 10, 1.8);
  const stoneClerestoryNorm = resolveNormalTex(baseCarvedMarble, 'marble', 10, 1.8);
  const stoneClerestoryRough = resolveRoughTex(baseCarvedMarble, 'marble', 10, 1.8);

  const stoneEndTex = cloneRepeatTex(baseCarvedMarble, 2.6, 3.0);
  const stoneEndNorm = resolveNormalTex(baseCarvedMarble, 'marble', 2.6, 3.0);
  const stoneEndRough = resolveRoughTex(baseCarvedMarble, 'marble', 2.6, 3.0);

  const porcelainWallNorm = resolveNormalTex(baseCarvedMarble, 'marble', 10, 1.2);
  const porcelainWallRough = resolveRoughTex(baseCarvedMarble, 'marble', 10, 1.2);
  const porcelainTrimTex = cloneRepeatTex(baseCarvedMarble, 4.0, 1.2);
  const porcelainTrimNorm = resolveNormalTex(baseCarvedMarble, 'marble', 6.0, 1.2);
  const porcelainTrimRough = resolveRoughTex(baseCarvedMarble, 'marble', 6.0, 1.2);
  const carvedStoneTex = cloneRepeatTex(baseCarvedMarble, 1.6, 2.4);
  const carvedStoneNorm = resolveNormalTex(baseCarvedMarble, 'marble', 1.8, 2.6);
  const carvedStoneRough = resolveRoughTex(baseCarvedMarble, 'marble', 1.8, 2.6);
  const ceilingNorm = resolveNormalTex(null, 'plaster', 16, 3.0);
  const ceilingRough = resolveRoughTex(null, 'plaster', 16, 3.0);

  const darkWoodTex = cloneRepeatTex(baseDarkWood?.map, 1.5, 2.2);
  const darkWoodNorm = resolveNormalTex(baseDarkWood?.map, 'walnut', 1.5, 2.2);
  const darkWoodRough = resolveRoughTex(baseDarkWood?.map, 'walnut', 1.5, 2.2);
  const warmWoodTex = cloneRepeatTex(baseWarmWood?.map, 1.6, 2.0);
  const warmWoodNorm = resolveNormalTex(baseWarmWood?.map, 'walnut', 1.6, 2.0);
  const warmWoodRough = resolveRoughTex(baseWarmWood?.map, 'walnut', 1.6, 2.0);

  const ironNorm = resolveNormalTex(null, 'iron', 2.4, 2.4);
  const ironRough = resolveRoughTex(null, 'iron', 2.4, 2.4);
  const armorNorm = resolveNormalTex(null, 'iron', 3.6, 3.6);
  const armorRough = resolveRoughTex(null, 'iron', 3.6, 3.6);
  const velvetNorm = resolveNormalTex(null, 'tapestry', 2.5, 5.0);
  const porcelainVaseTex = makePorcelainVaseTex();
  const wallAoTex = makeWallAoTex();
  const crestTex = makeCrestTex();

  const mats = {
    // 雪瓷大理石切角拼花地面：roughnessMap 直驱物理粗糙度（抛光砖心 0.24–0.34，矿脉微粒 0.54–0.68，深陷砖缝 0.92–0.98 哑光）
    marbleFloor: tracker.mat(new THREE.MeshStandardMaterial({
      color: marbleFloorSuite.map ? 0xf6f8fc : 0xeef3fa,
      map: marbleMap,
      normalMap: marbleNorm,
      normalScale: new THREE.Vector2(1.04, 1.04),
      roughnessMap: marbleRough,
      roughness: marbleFloorSuite.roughnessMap ? 1.0 : 0.38,
      metalness: 0.04,
      envMapIntensity: 0.78,
    })),
    wallAo: tracker.mat(new THREE.MeshBasicMaterial({
      map: wallAoTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })),
    carpet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: carpetTex,
      normalMap: carpetNorm,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: carpetRough,
      roughness: 0.9,
      metalness: 0.04,
    })),
    porcelain: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecf2fa,
      normalMap: porcelainWallNorm,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughnessMap: porcelainWallRough,
      roughness: 0.68,
      metalness: 0.03,
    })),
    porcelainTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6eef8,
      ...(porcelainTrimTex ? { map: porcelainTrimTex } : {}),
      normalMap: porcelainTrimNorm,
      normalScale: new THREE.Vector2(0.44, 0.44),
      roughnessMap: porcelainTrimRough,
      roughness: 0.72,
      metalness: 0.03,
    })),
    porcelainAO: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf0f5fc,
      normalMap: porcelainWallNorm,
      normalScale: new THREE.Vector2(0.44, 0.44),
      roughnessMap: porcelainWallRough,
      roughness: 0.68,
      metalness: 0.03,
      vertexColors: true,
    })),
    porcelainTrimAO: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaf0f9,
      ...(porcelainTrimTex ? { map: porcelainTrimTex } : {}),
      normalMap: porcelainTrimNorm,
      normalScale: new THREE.Vector2(0.46, 0.46),
      roughnessMap: porcelainTrimRough,
      roughness: 0.72,
      metalness: 0.03,
      vertexColors: true,
    })),
    wainscotPanel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5edf8,
      normalMap: resolveNormalTex(null, 'marble', 2.0, 2.0),
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughnessMap: resolveRoughTex(null, 'marble', 2.0, 2.0),
      roughness: 0.42,
      metalness: 0.04,
    })),
    carvedStone: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecf2fa,
      ...(carvedStoneTex ? { map: carvedStoneTex } : {}),
      normalMap: carvedStoneNorm,
      normalScale: new THREE.Vector2(0.46, 0.46),
      roughnessMap: carvedStoneRough,
      roughness: 0.74,
      metalness: 0.03,
    })),
    carvedStoneAO: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeef4fb,
      ...(carvedStoneTex ? { map: carvedStoneTex } : {}),
      normalMap: carvedStoneNorm,
      normalScale: new THREE.Vector2(0.48, 0.48),
      roughnessMap: carvedStoneRough,
      roughness: 0.74,
      metalness: 0.03,
      vertexColors: true,
    })),
    carvedStoneGrooveAO: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdbe5f2,
      normalMap: carvedStoneNorm,
      normalScale: new THREE.Vector2(0.48, 0.48),
      roughnessMap: carvedStoneRough,
      roughness: 0.78,
      metalness: 0.03,
      vertexColors: true,
    })),
    damaskWall: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6f9ff,
      map: damaskTex,
      normalMap: damaskNorm,
      normalScale: new THREE.Vector2(0.44, 0.44),
      roughnessMap: damaskRough,
      roughness: 0.76,
      metalness: 0.02,
    })),
    stoneWall: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xedf2f8,
      ...(stoneClerestoryTex ? { map: stoneClerestoryTex } : {}),
      normalMap: stoneClerestoryNorm,
      normalScale: new THREE.Vector2(0.46, 0.46),
      roughnessMap: stoneClerestoryRough,
      roughness: 0.75,
      metalness: 0.02,
    })),
    stoneEndWall: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xeaeff7,
      ...(stoneEndTex ? { map: stoneEndTex } : {}),
      normalMap: stoneEndNorm,
      normalScale: new THREE.Vector2(0.46, 0.46),
      roughnessMap: stoneEndRough,
      roughness: 0.76,
      metalness: 0.02,
    })),
    vaultCeiling: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdfe7f2,
      normalMap: ceilingNorm,
      normalScale: new THREE.Vector2(0.44, 0.44),
      roughnessMap: ceilingRough,
      roughness: 0.78,
      metalness: 0.02,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcc07a,
      normalMap: armorNorm,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: armorRough,
      roughness: 0.28,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    antiqueGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc5a154,
      normalMap: armorNorm,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: armorRough,
      roughness: 0.30,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    brass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xbfa058,
      normalMap: armorNorm,
      normalScale: new THREE.Vector2(0.30, 0.30),
      roughnessMap: armorRough,
      roughness: 0.30,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    bronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b4c32,
      normalMap: ironNorm,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughness: 0.44,
      metalness: 0.78,
    })),
    copper: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xb86a3a,
      normalMap: armorNorm,
      normalScale: new THREE.Vector2(0.16, 0.16),
      roughness: 0.36,
      metalness: 0.8,
    })),
    wroughtIron: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      normalMap: ironNorm,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: ironRough,
      roughness: 0.4,
      metalness: 0.86,
    })),
    silverArmor: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e4f2,
      normalMap: armorNorm,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughnessMap: armorRough,
      roughness: 0.23,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    chainmail: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8a9bb2,
      normalMap: ironNorm,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughnessMap: ironRough,
      roughness: 0.42,
      metalness: 0.76,
    })),
    darkSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x263246,
      normalMap: ironNorm,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.36,
      metalness: 0.84,
    })),
    champagneFrame: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf4efe4,
      normalMap: porcelainWallNorm,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughness: 0.34,
      metalness: 0.12,
    })),
    clearFrenchGlass: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xeef8ff,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    })),
    porcelainShade: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfffaf0,
      emissive: new THREE.Color(0xffe1a0),
      emissiveIntensity: 0.62,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.65,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    })),
    chapelBlueLacquer: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x164196,
      normalMap: porcelainWallNorm,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughness: 0.34,
      metalness: 0.14,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
    })),
    chapelStoneWarm: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b4d70,
      normalMap: carvedStoneNorm,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: carvedStoneRough,
      emissive: new THREE.Color(0x5a3b1a),
      emissiveIntensity: 0.14,
      roughness: 0.74,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    burgundyVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4e111d,
      normalMap: velvetNorm,
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughness: 0.92,
      metalness: 0.04,
    })),
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b2f1f,
      map: darkWoodTex,
      normalMap: darkWoodNorm,
      normalScale: new THREE.Vector2(0.54, 0.54),
      roughnessMap: darkWoodRough,
      roughness: 0.66,
      metalness: 0.05,
    })),
    mahogany: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x6b2520,
      map: warmWoodTex,
      normalMap: warmWoodNorm,
      normalScale: new THREE.Vector2(0.50, 0.50),
      roughnessMap: warmWoodRough,
      roughness: 0.58,
      metalness: 0.06,
    })),
    creamWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfbf3e0,
      normalMap: warmWoodNorm || porcelainWallNorm,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughnessMap: warmWoodRough,
      roughness: 0.58,
      metalness: 0.04,
    })),
    frostWood: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8ec5ea,
      normalMap: warmWoodNorm || porcelainWallNorm,
      normalScale: new THREE.Vector2(0.26, 0.26),
      roughnessMap: warmWoodRough,
      roughness: 0.54,
      metalness: 0.06,
    })),
    crimsonVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7f1d28,
      normalMap: velvetNorm,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.88,
      metalness: 0.05,
    })),
    royalBlueVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x1a3f8f,
      normalMap: velvetNorm,
      normalScale: new THREE.Vector2(0.36, 0.36),
      roughness: 0.82,
      metalness: 0.08,
    })),
    royalBlueDeep: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x112b68,
      normalMap: velvetNorm,
      normalScale: new THREE.Vector2(0.36, 0.36),
      roughness: 0.86,
      metalness: 0.06,
    })),
    snowMatBoard: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f7fd,
      normalMap: velvetNorm,
      normalScale: new THREE.Vector2(0.16, 0.16),
      roughness: 0.68,
      metalness: 0.04,
    })),
    darkSlate: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2a3346,
      normalMap: carvedStoneNorm,
      normalScale: new THREE.Vector2(0.44, 0.44),
      roughnessMap: carvedStoneRough,
      roughness: 0.66,
      metalness: 0.06,
    })),
    porcelainVase: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: porcelainVaseTex,
      roughness: 0.13,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })),
    botanicalStem: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x25533e,
      roughness: 0.64,
      metalness: 0.04,
    })),
    fernDark: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x245e46,
      roughness: 0.56,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })),
    fernSilver: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c9684,
      roughness: 0.5,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })),
    roseWhite: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf8fbff,
      roughness: 0.42,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })),
    roseIce: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc2e2ff,
      roughness: 0.38,
      metalness: 0.06,
      side: THREE.DoubleSide,
    })),
    roseRoyal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b83f0,
      roughness: 0.38,
      metalness: 0.06,
      side: THREE.DoubleSide,
    })),
    lilyPearl: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xfefeff,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.45,
      side: THREE.DoubleSide,
    })),
    sapphireGem: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x1658eb,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.38,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
    })),
    bannerMat: tracker.mat(new THREE.MeshStandardMaterial({
      map: texLib.bannerFabric.map,
      normalMap: texLib.bannerFabric.normalMap,
      roughness: 0.72,
      metalness: 0.12,
      side: THREE.DoubleSide,
    })),
    iceCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xa5e8ff,
      map: texLib.iceCrystal.map,
      normalMap: texLib.iceCrystal.normalMap,
      roughnessMap: texLib.iceCrystal.roughnessMap,
      emissive: new THREE.Color(0x38bdf8),
      emissiveMap: texLib.iceCrystal.emissiveMap,
      emissiveIntensity: 0.85,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.9,
    })),
  };

  // =========================================================================
  // 建筑雕刻 AO 烘焙、古典倒角收分线脚与素雅深皇家蓝丝绒门廊垂帘构建器
  // =========================================================================
  function bakeStoneAO(geo, opts = {}) {
    if (!geo) return geo;
    if (typeof H.applyVerticalCavityAO === 'function') {
      const isCloth = !!opts.isCloth;
      const safeMaxDarken = isCloth
        ? Math.min(0.28, Number(opts.maxDarken) || 0.26)
        : Math.min(0.24, Number(opts.maxDarken) || 0.22);
      H.applyVerticalCavityAO(geo, {
        shadowColor: isCloth ? 0x203568 : 0x8ba3c4,
        bottomBand: 0.16,
        bottomStrength: 0.14,
        topBand: 0.12,
        topStrength: 0.10,
        downwardStrength: 0.16,
        ...opts,
        maxDarken: safeMaxDarken,
      });
      // Soft museum cavity AO floor >= 0.72 for stone (never grimy black bands)
      if (!isCloth && geo.attributes && geo.attributes.color) {
        const col = geo.attributes.color;
        for (let i = 0; i < col.count; i++) {
          col.setXYZ(
            i,
            Math.max(0.74, col.getX(i)),
            Math.max(0.75, col.getY(i)),
            Math.max(0.78, col.getZ(i))
          );
        }
        col.needsUpdate = true;
      }
    } else if (geo.attributes && geo.attributes.position && !geo.attributes.color) {
      const cnt = geo.attributes.position.count;
      const white = new Float32Array(cnt * 3);
      white.fill(1.0);
      geo.setAttribute('color', new THREE.BufferAttribute(white, 3));
    }
    return geo;
  }

  function createBeveledSlabGeo(w, h, d, bevel = 0.018, segs = 3, aoOpts = null) {
    const b = Math.min(bevel, w * 0.22, h * 0.34, d * 0.22);
    const iw = Math.max(0.01, w - b * 2);
    const id = Math.max(0.01, d - b * 2);
    const ih = Math.max(0.008, h - b * 2);
    const s = new THREE.Shape();
    s.moveTo(-iw * 0.5, -id * 0.5);
    s.lineTo(iw * 0.5, -id * 0.5);
    s.lineTo(iw * 0.5, id * 0.5);
    s.lineTo(-iw * 0.5, id * 0.5);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: ih,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: segs,
      curveSegments: 4,
    });
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, -ih * 0.5, 0);
    g.computeVertexNormals();
    return tracker.geo(bakeStoneAO(g, aoOpts || {
      bottomBand: 0.24,
      bottomStrength: 0.14,
      topBand: 0.14,
      topStrength: 0.08,
      downwardStrength: 0.16,
      maxDarken: 0.22,
    }));
  }

  // 素雅深皇家蓝丝绒门廊垂帘纹理（极细单道香槟金竖滚边 + 细密丝绒斜织，零粗黄横杠！）
  let royalVelvetCurtainTex = null;
  function getRoyalVelvetCurtainTex() {
    if (royalVelvetCurtainTex) return royalVelvetCurtainTex;
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 512;
    const h = 1024;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#0d1f52');
    bg.addColorStop(0.18, '#132d72');
    bg.addColorStop(0.55, '#163686');
    bg.addColorStop(0.88, '#112966');
    bg.addColorStop(1.0, '#0b1b48');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 柔暗两侧丝绒绒毛深度渐变
    const sideVig = ctx.createLinearGradient(0, 0, w, 0);
    sideVig.addColorStop(0.0, 'rgba(6,12,30,0.34)');
    sideVig.addColorStop(0.16, 'rgba(255,255,255,0.03)');
    sideVig.addColorStop(0.50, 'rgba(130,175,255,0.06)');
    sideVig.addColorStop(0.84, 'rgba(255,255,255,0.03)');
    sideVig.addColorStop(1.0, 'rgba(6,12,30,0.34)');
    ctx.fillStyle = sideVig;
    ctx.fillRect(0, 0, w, h);

    // 极细腻竖向重磅天鹅绒织纹（绝不引入粗大横条纹！）
    ctx.fillStyle = 'rgba(180,210,255,0.032)';
    for (let x = 0; x < w; x += 6) {
      ctx.fillRect(x, 0, 2, h);
    }

    // 仅左右两竖边内侧留极纤细单道香槟金滚边 + 底沿极细金丝锁边
    ctx.fillStyle = 'rgba(220,192,126,0.88)';
    ctx.fillRect(14, 0, 4, h);
    ctx.fillRect(w - 18, 0, 4, h);
    ctx.fillStyle = 'rgba(220,192,126,0.72)';
    ctx.fillRect(14, h - 7, w - 28, 3);

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    royalVelvetCurtainTex = tracker.tex(tex);
    return royalVelvetCurtainTex;
  }

  function createRoyalVelvetCurtain({
    width = 0.72,
    height = 4.30,
    pleats = 6,
    foldDepth = 0.10,
    tieBack = true,
  } = {}) {
    const g = new THREE.Group();
    const segsX = 24;
    const segsY = 26;
    const clothGeo = tracker.geo(new THREE.PlaneGeometry(width, height, segsX, segsY));
    const pos = clothGeo.attributes.position;
    const restPos = new Float32Array(pos.array.length);

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      const u = (x / width) + 0.5;
      const downT = 0.5 - (y / height);
      const pleatWave = Math.sin(u * pleats * Math.PI * 2) * foldDepth * (0.26 + 0.74 * downT)
        + Math.sin(u * pleats * Math.PI * 4 + 0.55) * (foldDepth * 0.22 * downT);
      let z = pleatWave + Math.sin(downT * Math.PI) * 0.032;
      if (tieBack) {
        const waist = Math.exp(-Math.pow((downT - 0.62) / 0.16, 2));
        x *= (1.0 - waist * 0.36);
        z += waist * 0.055;
      }
      pos.setXYZ(i, x, y, z);
      restPos[i * 3] = x;
      restPos[i * 3 + 1] = y;
      restPos[i * 3 + 2] = z;
    }
    pos.needsUpdate = true;
    clothGeo.computeVertexNormals();
    bakeStoneAO(clothGeo, {
      isCloth: true,
      shadowColor: 0x1d3162,
      minY: -height * 0.5,
      maxY: height * 0.5,
      topBand: 0.14,
      topStrength: 0.22,
      bottomBand: 0.10,
      bottomStrength: 0.14,
      downwardStrength: 0.08,
      pleatDepth: Math.max(0.025, foldDepth),
      maxDarken: 0.28,
    });

    const curtainTex = getRoyalVelvetCurtainTex();
    const curtainMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: curtainTex ? 0xffffff : 0x14337e,
      ...(curtainTex ? { map: curtainTex } : {}),
      normalMap: velvetNorm,
      normalScale: new THREE.Vector2(0.50, 0.50),
      roughnessMap: resolveRoughTex(null, 'tapestry', 1.5, 4.0),
      roughness: 0.88,
      metalness: 0.04,
      sheen: 0.75,
      sheenRoughness: 0.40,
      sheenColor: new THREE.Color(0x5b92f0),
      vertexColors: true,
      side: THREE.DoubleSide,
    }));
    const clothMesh = new THREE.Mesh(clothGeo, curtainMat);
    clothMesh.castShadow = true;
    clothMesh.receiveShadow = true;
    g.add(clothMesh);

    // 贴合褶皱波浪的底沿细金收口编绳（自然随褶起伏，零直棒穿刺）
    const hemPts = [];
    for (let hi = 0; hi <= 28; hi++) {
      const u = hi / 28;
      const hx = (u - 0.5) * width;
      const hz = Math.sin(u * pleats * Math.PI * 2) * foldDepth
        + Math.sin(u * pleats * Math.PI * 4 + 0.55) * (foldDepth * 0.22);
      hemPts.push(new THREE.Vector3(hx, -height * 0.5 + 0.008, hz));
    }
    const hemPiping = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hemPts), 32, 0.0065, 6, false)),
      mats.gold
    );
    g.add(hemPiping);

    g.update = function updateCurtain(elapsed = 0, env = null) {
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.25;
      const amp = 0.022 * (0.45 + wind * 1.1);
      for (let i = 0; i < pos.count; i++) {
        const rx = restPos[i * 3];
        const ry = restPos[i * 3 + 1];
        const rz = restPos[i * 3 + 2];
        const downT = Math.max(0, Math.min(1, 0.5 - (ry / height)));
        const weight = downT * downT;
        const wave = Math.sin(elapsed * 1.55 + rx * 2.1 - downT * 2.6) * amp * weight;
        pos.setZ(i, rz + wave);
        pos.setX(i, rx + Math.cos(elapsed * 1.15 + downT * 2.0) * amp * 0.18 * weight);
      }
      pos.needsUpdate = true;
    };
    return g;
  }

  // =========================================================================
  // 阶段一 · 精制 (Craft)：54m 宏伟雪瓷哥特拱廊主体建筑结构
  // =========================================================================
  const archGroup = new THREE.Group();
  group.add(archGroup);

  // 1. 抛光雪瓷大理石地面 + 墙根自然环境光遮蔽 + 暗石镶边 + 48 米绯红鎏金长毯
  const floor = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 10.4)), mats.marbleFloor);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, 0, 0.2);
  floor.receiveShadow = true;
  archGroup.add(floor);

  // 后墙与东西端墙墙根自然明暗阴影过渡带（避开露台与花园拱门净口）
  const backAoSpans = [
    { x0: -25.6, x1: -4.65 },
    { x0: -2.55, x1: 0.08 },
    { x0: 2.72, x1: 25.6 },
  ];
  backAoSpans.forEach((sp) => {
    const aoW = sp.x1 - sp.x0;
    const aoStrip = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(aoW, 0.78)), mats.wallAo);
    aoStrip.rotation.x = -Math.PI * 0.5;
    aoStrip.position.set((sp.x0 + sp.x1) * 0.5, 0.008, -2.98);
    archGroup.add(aoStrip);
  });
  [-25.18, 25.18].forEach((ex) => {
    const endAo = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(7.8, 0.72)), mats.wallAo);
    endAo.rotation.x = -Math.PI * 0.5;
    endAo.rotation.z = ex < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    endAo.position.set(ex, 0.008, 0.35);
    archGroup.add(endAo);
  });

  const carpet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(48.0, 0.028, 2.38)), mats.carpet);
  carpet.position.set(0, 0.015, 0.05);
  carpet.receiveShadow = true;
  archGroup.add(carpet);

  // 地毯两侧鎏金压边条与两端流苏
  const trimStripGeo = tracker.geo(new THREE.BoxGeometry(48.1, 0.032, 0.07));
  [-1.18, 1.28].forEach((tz) => {
    const strip = new THREE.Mesh(trimStripGeo, mats.gold);
    strip.position.set(0, 0.018, tz);
    archGroup.add(strip);
  });
  const slateStripGeo = tracker.geo(new THREE.BoxGeometry(51.4, 0.014, 0.18));
  [-1.62, 1.72].forEach((sz) => {
    const inlay = new THREE.Mesh(slateStripGeo, mats.darkSlate);
    inlay.position.set(0, 0.008, sz);
    archGroup.add(inlay);
  });
  // 长毯两端极细贴地鎏金收口条（仅保留东西两端收口，彻底移除中段横穿平地长毯的金属压条！）
  const endBindingGeo = tracker.geo(new THREE.BoxGeometry(0.032, 0.005, 2.38));
  [-23.98, 23.98].forEach((ex) => {
    const endBar = new THREE.Mesh(endBindingGeo, mats.antiqueGold);
    endBar.position.set(ex, 0.031, 0.05);
    archGroup.add(endBar);
  });
  const tasselGeo = tracker.geo(new THREE.BoxGeometry(0.26, 0.018, 0.055));
  [-24.14, 24.14].forEach((ex) => {
    for (let i = 0; i < 15; i++) {
      const fr = new THREE.Mesh(tasselGeo, mats.gold);
      fr.position.set(ex, 0.012, -1.04 + i * 0.155);
      archGroup.add(fr);
    }
  });

  // 前景低矮大理石收边沿（仅 0.24m 高，绝不遮挡镜头视线）
  const frontCurb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.2, 0.24, 0.36)), mats.porcelainTrim);
  frontCurb.position.set(0, 0.12, 3.65);
  archGroup.add(frontCurb);

  // 2. 后墙三段式基底结构（保持精确尺寸供远景透窗层无缝开孔并复用升级后的 PBR 材质）
  const backWainscot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 1.65, 0.36)), mats.porcelain);
  backWainscot.position.set(0, 0.825, -3.55);
  backWainscot.receiveShadow = true;
  archGroup.add(backWainscot);

  const backDamask = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 2.95, 0.32)), mats.damaskWall);
  backDamask.position.set(0, 3.125, -3.57);
  backDamask.receiveShadow = true;
  archGroup.add(backDamask);

  const backClerestory = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 5.1, 0.34)), mats.stoneWall);
  backClerestory.position.set(0, 7.15, -3.56);
  archGroup.add(backClerestory);

  // 踢脚线与护墙板压条严格避开全部 9 扇后墙门（对齐 wainscotBays，零腰线横穿图书室及双开木门），中层挑檐保留整条供 far.js 按大拱门无损探测拆段
  const backTrimSpans = [
    { x0: -26.7, x1: -19.35 },
    { x0: -17.05, x1: -14.8 },
    { x0: -12.4, x1: -9.85 },
    { x0: -7.35, x1: -4.62 },
    { x0: -2.58, x1: 0.1 },
    { x0: 2.7, x1: 5.36 },
    { x0: 7.44, x1: 10.15 },
    { x0: 12.65, x1: 14.8 },
    { x0: 17.2, x1: 19.08 },
    { x0: 21.32, x1: 26.7 },
  ];
  backTrimSpans.forEach((sp, si) => {
    const segW = sp.x1 - sp.x0;
    const midX = (sp.x0 + sp.x1) * 0.5;
    const bb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, 0.32, 0.44)), mats.porcelainTrim);
    bb.name = `hallway_baseboard_${si}`;
    bb.position.set(midX, 0.16, -3.5);
    const cr = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, 0.16, 0.46)), mats.porcelainTrim);
    cr.name = `hallway_chairRail_${si}`;
    cr.position.set(midX, 1.68, -3.48);
    const cgBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, 0.045, 0.48)), mats.gold);
    cgBar.name = `hallway_chairGold_${si}`;
    cgBar.position.set(midX, 1.77, -3.47);
    archGroup.add(bb, cr, cgBar);
  });
  const midCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(51.1, 0.24, 0.22)), mats.porcelainTrim);
  midCornice.name = 'hallway_midCornice';
  midCornice.position.set(0, 4.58, -3.29);
  const midGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(51.1, 0.05, 0.25)), mats.gold);
  midGold.name = 'hallway_midGold';
  midGold.position.set(0, 4.725, -3.275);
  const topCornice = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(51.1, 0.34, 0.30)), mats.porcelainTrim);
  topCornice.name = 'hallway_topCornice';
  topCornice.position.set(0, 9.15, -3.25);
  archGroup.add(midCornice, midGold, topCornice);

  // =========================================================================
  // 哥特巴洛克建筑精雕共享部件工厂（簇柱 / 雕刻拱心石 / 拱顶结 / 立体拱券 / 凹框护墙板）
  // =========================================================================

  // 共享顺滑 Lathe 哥特柱础与多阶经典钟形柱头几何体（32 段高细分 + 柔和腔体 AO >= 0.72）
  const atticBaseGeo = tracker.geo(bakeStoneAO(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.32, 0.11),
    new THREE.Vector2(0.295, 0.13),
    new THREE.Vector2(0.285, 0.17),
    new THREE.Vector2(0.245, 0.21),
    new THREE.Vector2(0.27, 0.25),
    new THREE.Vector2(0.24, 0.31),
    new THREE.Vector2(0.205, 0.36),
    new THREE.Vector2(0.22, 0.39),
    new THREE.Vector2(0.185, 0.42),
    new THREE.Vector2(0.001, 0.42),
  ], 28), { bottomBand: 0.26, bottomStrength: 0.16, topBand: 0.14, topStrength: 0.10, downwardStrength: 0.16, maxDarken: 0.22 }));

  const foliateCapGeo = tracker.geo(bakeStoneAO(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.180, 0.0),
    new THREE.Vector2(0.204, 0.018),
    new THREE.Vector2(0.186, 0.044),
    new THREE.Vector2(0.194, 0.095),
    new THREE.Vector2(0.218, 0.155),
    new THREE.Vector2(0.256, 0.215),
    new THREE.Vector2(0.296, 0.268),
    new THREE.Vector2(0.326, 0.305),
    new THREE.Vector2(0.314, 0.322),
    new THREE.Vector2(0.336, 0.345),
    new THREE.Vector2(0.336, 0.38),
    new THREE.Vector2(0.001, 0.38),
  ], 32), { bottomBand: 0.22, bottomStrength: 0.16, topBand: 0.16, topStrength: 0.12, downwardStrength: 0.18, maxDarken: 0.22 }));

  // 柔润减薄内嵌浮雕卷叶肋（紧密贴合钟形石芯外廓，彻底消除生硬冰块/口香糖块感）
  const acanthusLeafGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(-0.032, 0.0);
    s.quadraticCurveTo(-0.040, 0.085, -0.024, 0.175);
    s.quadraticCurveTo(0.0, 0.215, 0.024, 0.175);
    s.quadraticCurveTo(0.040, 0.085, 0.032, 0.0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.006,
      bevelSegments: 3,
      curveSegments: 12,
    });
    g.center();
    return tracker.geo(bakeStoneAO(g, { bottomBand: 0.25, bottomStrength: 0.20, downwardStrength: 0.22 }));
  })();

  // 梯形倒角雕刻拱心石（Keystone）几何体
  const carvedKeystoneGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(-0.11, -0.2);
    s.lineTo(0.11, -0.2);
    s.lineTo(0.18, 0.19);
    s.lineTo(0.15, 0.24);
    s.lineTo(-0.15, 0.24);
    s.lineTo(-0.18, 0.19);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    g.center();
    return tracker.geo(g);
  })();

  const keystoneCrestGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 0));
  const vaultBossRingGeo = tracker.geo(new THREE.CylinderGeometry(0.36, 0.42, 0.11, 8));
  const vaultBossPetalGeo = tracker.geo(new THREE.ConeGeometry(0.095, 0.28, 5));
  const vaultBossPendantGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.045, 0.06),
    new THREE.Vector2(0.105, 0.14),
    new THREE.Vector2(0.075, 0.22),
    new THREE.Vector2(0.14, 0.28),
    new THREE.Vector2(0.001, 0.28),
  ], 10));
  const crocketKnotGeo = tracker.geo(new THREE.OctahedronGeometry(0.072, 1));

  // 构建克制典雅的古典雕刻拱心石组（洁净石雕倒角拱心 + 简洁香槟金棱线，零蟹爪弯钩！）
  function buildCarvedKeystone(scale = 1.0, withCrest = true) {
    const kg = new THREE.Group();
    const stone = new THREE.Mesh(carvedKeystoneGeo, mats.carvedStone);
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.055, 0.28)), mats.gold);
    cap.position.y = 0.225;
    kg.add(stone, cap);
    if (withCrest) {
      const crest = new THREE.Mesh(keystoneCrestGeo, mats.gold);
      crest.scale.set(0.78, 1.25, 0.32);
      crest.position.set(0, 0.01, 0.128);
      const collar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.024, 0.24)), mats.antiqueGold);
      collar.position.set(0, -0.18, 0.01);
      kg.add(crest, collar);
    }
    kg.scale.setScalar(scale);
    return kg;
  }

  // 构建中央镀金雕花拱顶结（Vault Boss）
  function buildVaultBoss(scale = 1.0) {
    const bg = new THREE.Group();
    const collar = new THREE.Mesh(vaultBossRingGeo, mats.carvedStone);
    collar.position.y = 0.02;
    const goldRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.036, 8, 16)), mats.gold);
    goldRim.rotation.x = Math.PI * 0.5;
    goldRim.position.y = -0.04;
    bg.add(collar, goldRim);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(vaultBossPetalGeo, i % 2 === 0 ? mats.gold : mats.antiqueGold);
      petal.position.set(Math.cos(a) * 0.2, -0.06, Math.sin(a) * 0.2);
      petal.rotation.order = 'YXZ';
      petal.rotation.y = -a + Math.PI * 0.5;
      petal.rotation.x = Math.PI * 0.62;
      petal.scale.set(1.0, 1.0, 0.45);
      bg.add(petal);
    }

    const pendant = new THREE.Mesh(vaultBossPendantGeo, mats.gold);
    pendant.position.y = -0.3;
    bg.add(pendant);
    bg.scale.setScalar(scale);
    return bg;
  }

  // 构建哥特簇柱（核心柱身 + 4 根附柱细柱 + 优雅石雕卷草柱头 + 连续鎏金束环，彻底淘汰“金牙玉米粒”柱头）
  function buildClusteredPier({
    x, z, height = 4.5, scale = 1.0, baseY = 0,
    engagedWall = false, includeBase = true, includeCap = true, ringFractions = [0.38, 0.72],
  }) {
    const cg = new THREE.Group();
    cg.position.set(x, baseY, z);

    const baseH = includeBase ? 0.42 * scale : 0;
    const capH = includeCap ? 0.42 * scale : 0;
    const shaftH = Math.max(0.4, height - baseH - capH);
    const shaftMidY = baseH + shaftH * 0.5;

    // 阶梯倒角石座 + Lathe 经典哥特柱础（仅落地柱启用，上段连贯柱绝不出现悬空倒扣柱座）
    if (includeBase) {
      const plinth = new THREE.Mesh(
        createBeveledSlabGeo(0.70 * scale, 0.14 * scale, (engagedWall ? 0.48 : 0.70) * scale, 0.018 * scale, 3),
        mats.porcelainTrimAO
      );
      plinth.position.y = 0.07 * scale;
      const latheBase = new THREE.Mesh(atticBaseGeo, mats.carvedStoneAO);
      latheBase.scale.set(scale, scale, (engagedWall ? 0.74 : 1.0) * scale);
      latheBase.position.y = 0.06 * scale;
      cg.add(plinth, latheBase);
    }

    // 核心平滑柱身（16 段圆润八棱感 + 垂直冷蓝接缝 AO）
    const core = new THREE.Mesh(
      tracker.geo(bakeStoneAO(new THREE.CylinderGeometry(0.175 * scale, 0.188 * scale, shaftH, 16, 4), {
        bottomBand: 0.12,
        bottomStrength: 0.22,
        topBand: 0.12,
        topStrength: 0.20,
        downwardStrength: 0.10,
      })),
      mats.porcelainAO
    );
    core.position.y = shaftMidY;
    cg.add(core);

    // 4 根环抱附柱细柱（紧密融于柱身，绝无悬浮细筷子感）
    const colonnetteOffsets = engagedWall
      ? [
          [-0.17 * scale, 0.07 * scale],
          [0.17 * scale, 0.07 * scale],
          [-0.095 * scale, 0.16 * scale],
          [0.095 * scale, 0.16 * scale],
        ]
      : [
          [-0.16 * scale, 0.16 * scale],
          [0.16 * scale, 0.16 * scale],
          [-0.16 * scale, -0.16 * scale],
          [0.16 * scale, -0.16 * scale],
        ];
    const colGeo = tracker.geo(bakeStoneAO(new THREE.CylinderGeometry(0.062 * scale, 0.066 * scale, shaftH + 0.02 * scale, 12, 4), {
      bottomBand: 0.12,
      bottomStrength: 0.22,
      topBand: 0.12,
      topStrength: 0.20,
      downwardStrength: 0.10,
    }));
    const colRingGeo = tracker.geo(new THREE.TorusGeometry(0.078 * scale, 0.013 * scale, 8, 16));
    colRingGeo.rotateX(Math.PI * 0.5);

    // 严格过滤起拱线以上（worldY > 5.75）的束腰环，杜绝任何水平环带横切哥特肋拱与拱肩！
    const validRingFractions = (Array.isArray(ringFractions) ? ringFractions : []).filter(
      (rf) => (baseY + baseH + shaftH * rf) <= 5.75
    );

    colonnetteOffsets.forEach(([ox, oz]) => {
      const col = new THREE.Mesh(colGeo, mats.carvedStoneAO);
      col.position.set(ox, shaftMidY, oz);
      cg.add(col);
      validRingFractions.forEach((rf) => {
        const ring = new THREE.Mesh(colRingGeo, mats.antiqueGold);
        ring.position.set(ox, baseH + shaftH * rf, oz);
        cg.add(ring);
      });
    });

    // 柱身连续石雕+细金束腰环带（Annulet，严格限制在 y <= 5.75）
    validRingFractions.forEach((rf) => {
      const stoneBand = new THREE.Mesh(
        tracker.geo(bakeStoneAO(new THREE.TorusGeometry(0.206 * scale, 0.026 * scale, 10, 26), {
          bottomBand: 0.30,
          bottomStrength: 0.16,
          downwardStrength: 0.18,
          maxDarken: 0.22,
        })),
        mats.porcelainTrimAO
      );
      stoneBand.rotation.x = Math.PI * 0.5;
      stoneBand.position.y = baseH + shaftH * rf;
      const goldFillet = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.236 * scale, 0.011 * scale, 8, 26)),
        mats.antiqueGold
      );
      goldFillet.rotation.x = Math.PI * 0.5;
      goldFillet.position.y = baseH + shaftH * rf;
      cg.add(stoneBand, goldFillet);
    });

    // 统一雪瓷石雕卷草柱头（28段顺滑多阶圆雕石钟 + 柔润内嵌浮雕叶肋 + 多阶倒角冠板与阴角冷蓝影线）
    if (includeCap) {
      const capY = baseH + shaftH;
      const capBellGroup = new THREE.Group();
      capBellGroup.position.y = capY;
      capBellGroup.scale.set(scale, scale, (engagedWall ? 0.8 : 1.0) * scale);

      const bell = new THREE.Mesh(foliateCapGeo, mats.carvedStoneAO);
      const neckStone = new THREE.Mesh(
        tracker.geo(bakeStoneAO(new THREE.TorusGeometry(0.212, 0.022, 10, 28), { downwardStrength: 0.26 })),
        mats.porcelainTrimAO
      );
      neckStone.rotation.x = Math.PI * 0.5;
      neckStone.position.y = 0.024;
      const neckGold = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.242, 0.011, 10, 28)),
        mats.gold
      );
      neckGold.rotation.x = Math.PI * 0.5;
      neckGold.position.y = 0.028;
      const upperBellGold = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.334, 0.011, 8, 28)),
        mats.antiqueGold
      );
      upperBellGold.rotation.x = Math.PI * 0.5;
      upperBellGold.position.y = 0.305;
      capBellGroup.add(bell, neckStone, neckGold, upperBellGold);

      const leafCount = engagedWall ? 5 : 8;
      for (let li = 0; li < leafCount; li++) {
        const a = engagedWall
          ? (-Math.PI * 0.42 + (li / (leafCount - 1)) * Math.PI * 0.84)
          : ((li / leafCount) * Math.PI * 2);
        const leaf = new THREE.Mesh(acanthusLeafGeo, mats.carvedStoneAO);
        const r = 0.226;
        leaf.position.set(Math.sin(a) * r, 0.175, Math.cos(a) * r);
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = a;
        leaf.rotation.x = 0.46;
        capBellGroup.add(leaf);
      }
      cg.add(capBellGroup);

      // 多阶古典倒角冠板 + 柔和阴角影线 + 纤细拉丝香槟金收边线（柔和博物馆阴影，绝不发黑）
      const dz = engagedWall ? 0.74 : 1.0;
      const abacusLower = new THREE.Mesh(
        createBeveledSlabGeo(0.66 * scale, 0.056 * scale, 0.66 * dz * scale, 0.014 * scale, 3),
        mats.carvedStoneAO
      );
      abacusLower.position.y = capY + 0.315 * scale;
      const abacusGroove = new THREE.Mesh(
        createBeveledSlabGeo(0.62 * scale, 0.028 * scale, 0.62 * dz * scale, 0.006 * scale, 2, {
          bottomBand: 0.35, bottomStrength: 0.16, topBand: 0.35, topStrength: 0.14, downwardStrength: 0.18, maxDarken: 0.22,
        }),
        mats.carvedStoneGrooveAO
      );
      abacusGroove.position.y = capY + 0.352 * scale;
      const abacus = new THREE.Mesh(
        createBeveledSlabGeo(0.76 * scale, 0.076 * scale, 0.76 * dz * scale, 0.018 * scale, 3),
        mats.porcelainTrimAO
      );
      abacus.position.y = capY + 0.398 * scale;
      const abacusGold = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.77 * scale, 0.016 * scale, 0.77 * dz * scale)),
        mats.gold
      );
      abacusGold.position.y = capY + 0.442 * scale;
      cg.add(abacusLower, abacusGroove, abacus, abacusGold);
    }

    return cg;
  }

  // 构建阶梯双层高细分立体半圆拱券（48 段顺滑曲线 + 雕刻拱心石，彻底删除拱券外沿“黄豆金疙瘩”）
  function buildSteppedRoundArchivolt({
    radius, springY, z = 0.12, outerOrder = true, keystoneScale = 0.9,
  }) {
    const ag = new THREE.Group();
    // 内层倒角细拱券 + 纤细鎏金内嵌线脚（48 段顺滑圆弧）
    const innerArch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius - 0.105, 0.068, 12, 48, Math.PI)),
      mats.porcelainTrim
    );
    innerArch.position.set(0, springY, z - 0.02);
    const goldFillet = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius - 0.175, 0.02, 10, 48, Math.PI)),
      mats.gold
    );
    goldFillet.position.set(0, springY, z + 0.025);
    // 主阶梯立体石拱券
    const mainArch = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius, 0.132, 14, 48, Math.PI)),
      mats.carvedStone
    );
    mainArch.position.set(0, springY, z + 0.045);
    ag.add(innerArch, goldFillet, mainArch);

    if (outerOrder) {
      const hoodArch = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(radius + 0.148, 0.056, 12, 48, Math.PI)),
        mats.porcelainTrim
      );
      hoodArch.position.set(0, springY, z + 0.105);
      const hoodGold = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(radius + 0.105, 0.018, 10, 48, Math.PI)),
        mats.antiqueGold
      );
      hoodGold.position.set(0, springY, z + 0.125);
      ag.add(hoodArch, hoodGold);
    }

    const keystone = buildCarvedKeystone(keystoneScale, true);
    keystone.position.set(0, springY + radius + 0.04, z + 0.1);
    ag.add(keystone);
    return ag;
  }

  // 构建双弧真哥特尖拱石套（左右圆弧严格交汇于尖顶）
  function makePointedArchHalfCurve(centerOffsetX, arcRadius, springY, zOff, side, segs = 14) {
    // side = +1 右拱弧（圆心在 -centerOffsetX）；side = -1 左拱弧（圆心在 +centerOffsetX）
    const cx = -side * centerOffsetX;
    const apexCos = Math.min(0.995, Math.max(0.05, centerOffsetX / arcRadius));
    const apexAng = Math.acos(apexCos); // 弧端至尖顶的角度
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const a = t * apexAng;
      const px = cx + side * Math.cos(a) * arcRadius;
      const py = springY + Math.sin(a) * arcRadius;
      pts.push(new THREE.Vector3(px, py, zOff));
    }
    return new THREE.CatmullRomCurve3(pts);
  }

  // 2b. 后墙 3D 立体凹框护墙板模块（踢脚线收口 + 立体外框凸线 + 鎏金内斜边 + 内嵌镶板 + 雕花腰线托齿 + 小壁柱）
  // 严格避开全部 9 扇后墙门及露台(-4.62..-2.58)/花园(0.10..2.70)双透窗拱门
  const wainscotBays = [
    { x0: -25.35, x1: -24.55, panels: 1 },
    { x0: -23.82, x1: -20.18, panels: 3 },
    { x0: -16.82, x1: -15.0, panels: 1 },
    { x0: -12.18, x1: -10.02, panels: 1 },
    { x0: -7.18, x1: -5.02, panels: 1 },
    { x0: -2.2, x1: -0.42, panels: 1 },
    { x0: 3.28, x1: 3.6, panels: 1 },
    { x0: 4.2, x1: 5.02, panels: 1 },
    { x0: 7.82, x1: 9.98, panels: 1 },
    { x0: 12.82, x1: 14.6, panels: 1 },
    { x0: 17.38, x1: 17.78, panels: 1 },
    { x0: 18.42, x1: 18.92, panels: 1 },
    { x0: 21.48, x1: 22.42, panels: 1 },
    { x0: 23.18, x1: 25.38, panels: 2 },
  ];

  const wainscotDentilGeo = tracker.geo(new THREE.BoxGeometry(0.08, 0.065, 0.08));
  const wainscotBossGeo = tracker.geo(new THREE.OctahedronGeometry(0.065, 0));

  function buildWainscotSpan(parent, x0, x1, panelCount) {
    const totalW = x1 - x0;
    if (totalW < 0.28) return;
    const midX = (x0 + x1) * 0.5;

    // 阶梯踢脚线压顶线脚与雕花护墙腰线扶手轨
    const plinthCap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW, 0.065, 0.14)), mats.carvedStone);
    plinthCap.position.set(midX, 0.34, -3.325);
    const railMolding = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW, 0.085, 0.16)), mats.carvedStone);
    railMolding.position.set(midX, 1.62, -3.315);
    const railHandLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(totalW, 0.05, 0.2)), mats.porcelain);
    railHandLip.position.set(midX, 1.71, -3.295);
    parent.add(plinthCap, railMolding, railHandLip);

    // 腰线下方细密建筑齿饰托块
    for (let dx = x0 + 0.12; dx <= x1 - 0.12; dx += 0.26) {
      const dentil = new THREE.Mesh(wainscotDentilGeo, mats.porcelainTrim);
      dentil.position.set(dx, 1.555, -3.31);
      parent.add(dentil);
    }

    // 分跨立体凹框护墙板模块（外凸框条 + 内嵌斜边金线 + 凹进雪瓷镶板 + 中央菱花浮雕）
    const bayW = totalW / panelCount;
    for (let p = 0; p < panelCount; p++) {
      const bx0 = x0 + p * bayW;
      const bx = bx0 + bayW * 0.5;
      const pw = bayW - 0.12;
      if (pw < 0.2) continue;

      // 宽跨段中间增设垂直细凹槽护墙壁柱（pilaster）
      if (p > 0) {
        const divPil = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.11, 1.24, 0.11)), mats.carvedStone);
        divPil.position.set(bx0, 0.98, -3.325);
        const divGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 1.12, 0.12)), mats.antiqueGold);
        divGold.position.set(bx0, 0.98, -3.32);
        parent.add(divPil, divGold);
      }

      // 上下左右立体外框凸线（严格环绕中区 y=0.42..1.52，与 near 层大理石浮雕板零冲突）
      const railH = 0.075;
      const stileW = Math.min(0.08, pw * 0.16);
      const topBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, railH, 0.085)), mats.porcelainTrim);
      topBar.position.set(bx, 1.49, -3.332);
      const botBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, railH, 0.085)), mats.porcelainTrim);
      botBar.position.set(bx, 0.45, -3.332);
      const leftBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stileW, 1.11, 0.085)), mats.porcelainTrim);
      leftBar.position.set(bx - pw * 0.5 + stileW * 0.5, 0.97, -3.332);
      const rightBar = leftBar.clone();
      rightBar.position.x = bx + pw * 0.5 - stileW * 0.5;
      parent.add(topBar, botBar, leftBar, rightBar);

      // 内圈鎏金细线脚（四边凹槽镶金线）
      const inW = pw - stileW * 2;
      if (inW > 0.16) {
        const gTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(inW + 0.03, 0.024, 0.055)), mats.antiqueGold);
        gTop.position.set(bx, 1.44, -3.344);
        const gBot = gTop.clone();
        gBot.position.y = 0.5;
        const gL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.024, 0.95, 0.055)), mats.antiqueGold);
        gL.position.set(bx - inW * 0.5, 0.97, -3.344);
        const gR = gL.clone();
        gR.position.x = bx + inW * 0.5;
        // 凹进式内嵌雪瓷镶板（贴合墙面形成真实层次）
        const inlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(inW - 0.04, 0.9, 0.022)), mats.wainscotPanel);
        inlay.position.set(bx, 0.97, -3.362);
        parent.add(gTop, gBot, gL, gR, inlay);

        if (inW > 0.52) {
          const boss = new THREE.Mesh(wainscotBossGeo, mats.antiqueGold);
          boss.scale.set(1.25, 1.65, 0.22);
          boss.position.set(bx, 0.97, -3.35);
          parent.add(boss);
        }
      }
    }
  }

  wainscotBays.forEach((wb) => buildWainscotSpan(archGroup, wb.x0, wb.x1, wb.panels));

  // 3. 东西两端宏伟封闭墙体（绝无穿帮）+ 端墙凹框护墙板与双层哥特尖拱盲拱
  const endWallGeo = tracker.geo(new THREE.BoxGeometry(0.5, 9.8, 8.2));
  const westWall = new THREE.Mesh(endWallGeo, mats.stoneEndWall);
  westWall.position.set(-25.8, 4.9, 0.35);
  const eastWall = new THREE.Mesh(endWallGeo, mats.stoneEndWall);
  eastWall.position.set(25.8, 4.9, 0.35);
  archGroup.add(westWall, eastWall);

  [-25.5, 25.5].forEach((wx) => {
    const dir = wx < 0 ? 1 : -1;
    const endDado = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 1.65, 7.6)), mats.porcelain);
    endDado.position.set(wx, 0.825, 0.35);
    const endRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.2, 0.12, 7.6)), mats.carvedStone);
    endRail.position.set(wx, 1.68, 0.35);
    const endRailGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.045, 7.6)), mats.gold);
    endRailGold.position.set(wx, 1.76, 0.35);
    archGroup.add(endDado, endRail, endRailGold);

    // 端墙两侧实体护墙段凹框雕饰（避开西育婴室 z=0.2 与东酒窖 z=1.1 门口）
    const endPanelZs = wx < 0 ? [-2.2, 2.55] : [-2.2, -0.75, 2.95];
    endPanelZs.forEach((pz) => {
      const pFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 1.08, 1.15)), mats.porcelainTrim);
      pFrame.position.set(wx + dir * 0.08, 0.96, pz);
      const pGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.09, 0.9, 0.96)), mats.antiqueGold);
      pGold.position.set(wx + dir * 0.09, 0.96, pz);
      const pInlay = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.095, 0.82, 0.88)), mats.wainscotPanel);
      pInlay.position.set(wx + dir * 0.095, 0.96, pz);
      archGroup.add(pFrame, pGold, pInlay);
    });

    // 端墙双弧尖拱哥特石拱券 + 雕刻拱心石
    const endArchGroup = new THREE.Group();
    endArchGroup.position.set(wx + dir * 0.08, 0, 0.2);
    endArchGroup.rotation.y = dir * Math.PI * 0.5;
    [-1, 1].forEach((side) => {
      const cOuter = makePointedArchHalfCurve(0.85, 4.35, 5.75, 0.05, side, 16);
      const cInner = makePointedArchHalfCurve(0.85, 4.12, 5.75, 0.02, side, 16);
      endArchGroup.add(
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cOuter, 18, 0.145, 8, false)), mats.carvedStone),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(cInner, 18, 0.065, 8, false)), mats.gold)
      );
    });
    const endKey = buildCarvedKeystone(1.05, true);
    endKey.position.set(0, 5.75 + Math.sqrt(4.35 * 4.35 - 0.85 * 0.85) - 0.06, 0.12);
    endArchGroup.add(endKey);
    archGroup.add(endArchGroup);
  });

  // 4. 高挑哥特四分肋拱（Quadripartite Vault）天花板 + 中央镀金雕花拱顶结（高达 9.6m）
  const ceilingSlab = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(54, 8.8)), mats.vaultCeiling);
  ceilingSlab.rotation.x = Math.PI * 0.5;
  ceilingSlab.position.set(0, 9.6, 0.3);
  archGroup.add(ceilingSlab);

  // 纵向主脊肋（带双侧倒角线脚与鎏金脊线）
  const spineBeam = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.24, 0.32)), mats.carvedStone);
  spineBeam.position.set(0, 9.44, 0.2);
  const spineLower = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.1, 0.2)), mats.porcelainTrim);
  spineLower.position.set(0, 9.3, 0.2);
  const spineGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(53.4, 0.048, 0.1)), mats.gold);
  spineGold.position.set(0, 9.24, 0.2);
  archGroup.add(spineBeam, spineLower, spineGold);

  // 11 组哥特簇柱、双弧横拱肋、立体弧形四分对角肋拱、托架壁灯与中央镀金雕花拱顶结
  const pilasterXs = [-24.2, -19.8, -15.9, -11.1, -6.1, -1.1, 3.9, 8.9, 13.7, 18.1, 22.8];
  const portraitPierSet = new Set([-15.9, -11.1, -6.1, -1.1, 8.9, 13.7]);
  const twinColBaseGeo = tracker.geo(bakeStoneAO(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.145, 0.08),
    new THREE.Vector2(0.115, 0.15),
    new THREE.Vector2(0.085, 0.24),
    new THREE.Vector2(0.001, 0.24),
  ], 24), { bottomBand: 0.26, bottomStrength: 0.16, downwardStrength: 0.16, maxDarken: 0.22 }));
  const twinColShaftGeo = tracker.geo(bakeStoneAO(new THREE.CylinderGeometry(0.068, 0.074, 3.96, 16, 4), {
    bottomBand: 0.14, bottomStrength: 0.14, topBand: 0.14, topStrength: 0.12, maxDarken: 0.20,
  }));
  const twinColCapGeo = tracker.geo(bakeStoneAO(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.086, 0.025),
    new THREE.Vector2(0.078, 0.055),
    new THREE.Vector2(0.104, 0.12),
    new THREE.Vector2(0.138, 0.185),
    new THREE.Vector2(0.152, 0.22),
    new THREE.Vector2(0.152, 0.24),
    new THREE.Vector2(0.001, 0.24),
  ], 24), { bottomBand: 0.22, bottomStrength: 0.16, topBand: 0.16, topStrength: 0.12, downwardStrength: 0.18, maxDarken: 0.22 }));
  const twinColRingGeo = tracker.geo(new THREE.TorusGeometry(0.090, 0.013, 8, 20));
  twinColRingGeo.rotateX(Math.PI * 0.5);

  // 共享古典多阶倒角石牛腿与顺滑车削起拱柱头几何体（柔和腔体 AO >= 0.74，彻底淘汰方块柱头与发黑凹槽）
  const corbelTopGeo = createBeveledSlabGeo(0.70, 0.115, 0.42, 0.018, 3);
  const corbelGrooveGeo = createBeveledSlabGeo(0.60, 0.036, 0.36, 0.006, 2, {
    bottomBand: 0.35, bottomStrength: 0.16, topBand: 0.35, topStrength: 0.14, downwardStrength: 0.18, maxDarken: 0.22,
  });
  const corbelMidGeo = createBeveledSlabGeo(0.54, 0.125, 0.34, 0.018, 3);
  const corbelBotGeo = createBeveledSlabGeo(0.36, 0.135, 0.24, 0.016, 3);
  const corbelDropGeo = tracker.geo(bakeStoneAO(new THREE.ConeGeometry(0.14, 0.18, 12), { downwardStrength: 0.18, maxDarken: 0.22 }));
  const midCollarStoneGeo = createBeveledSlabGeo(0.78, 0.20, 0.42, 0.022, 3);
  const midCollarGrooveGeo = createBeveledSlabGeo(0.70, 0.036, 0.38, 0.006, 2, {
    bottomBand: 0.35, bottomStrength: 0.16, topBand: 0.35, topStrength: 0.14, downwardStrength: 0.18, maxDarken: 0.22,
  });
  const springerAbacusGeo = createBeveledSlabGeo(0.72, 0.078, 0.44, 0.018, 3);
  const springerLatheCapGeo = tracker.geo(bakeStoneAO(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.22),
    new THREE.Vector2(0.215, -0.22),
    new THREE.Vector2(0.236, -0.202),
    new THREE.Vector2(0.218, -0.182),
    new THREE.Vector2(0.228, -0.135),
    new THREE.Vector2(0.258, -0.085),
    new THREE.Vector2(0.296, -0.042),
    new THREE.Vector2(0.326, -0.012),
    new THREE.Vector2(0.342, 0.018),
    new THREE.Vector2(0.342, 0.034),
    new THREE.Vector2(0.001, 0.034),
  ], 32), { bottomBand: 0.22, bottomStrength: 0.14, topBand: 0.16, topStrength: 0.10, downwardStrength: 0.16, maxDarken: 0.22 }));
  const springerNeckGoldGeo = tracker.geo(new THREE.TorusGeometry(0.248, 0.013, 8, 28));
  springerNeckGoldGeo.rotateX(Math.PI * 0.5);

  // 精致哥特墙面阶梯卷草雕花石牛腿托座（多阶倒角收分线脚 + 阴角冷蓝 AO）
  function buildCarvedStoneCorbel(scale = 1.0) {
    const cg = new THREE.Group();
    const tierTop = new THREE.Mesh(corbelTopGeo, mats.porcelainTrimAO);
    tierTop.position.set(0, 0.0, 0.04);
    const tierGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.71, 0.018, 0.46)), mats.antiqueGold);
    tierGold.position.set(0, 0.066, 0.045);
    const tierGroove = new THREE.Mesh(corbelGrooveGeo, mats.carvedStoneGrooveAO);
    tierGroove.position.set(0, -0.068, 0.02);
    const tierMid = new THREE.Mesh(corbelMidGeo, mats.carvedStoneAO);
    tierMid.position.set(0, -0.14, 0.01);
    const tierBot = new THREE.Mesh(corbelBotGeo, mats.porcelainTrimAO);
    tierBot.position.set(0, -0.265, -0.02);
    const dropTip = new THREE.Mesh(corbelDropGeo, mats.carvedStoneAO);
    dropTip.rotation.x = Math.PI;
    dropTip.position.set(0, -0.41, -0.03);
    [-0.18, 0.18].forEach((sx) => {
      const scrollCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.02, 0.18),
        new THREE.Vector3(sx * 0.9, -0.12, 0.16),
        new THREE.Vector3(sx * 0.72, -0.27, 0.09),
        new THREE.Vector3(sx * 0.5, -0.36, 0.03),
      ]);
      const sc = new THREE.Mesh(
        tracker.geo(bakeStoneAO(new THREE.TubeGeometry(scrollCurve, 12, 0.034, 8, false), { downwardStrength: 0.24 })),
        mats.carvedStoneAO
      );
      cg.add(sc);
    });
    cg.add(tierTop, tierGold, tierGroove, tierMid, tierBot, dropTip);
    cg.scale.setScalar(scale);
    return cg;
  }

  const sconceGlowMats = [];

  // 预生成标准横向尖拱肋：
  // 后侧牢牢承插于后墙壁柱起拱柱头 (y=5.82, z=-3.28)，
  // 前侧顺滑衔接至前景连续拱廊檐口石牛腿 (y=8.24, z=3.92)，彻底消灭半空悬空截断的白柱底端！
  const transBackCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 5.82, -3.28),
    new THREE.Vector3(0, 8.68, -2.48),
    new THREE.Vector3(0, 9.42, 0.2)
  );
  const transFrontCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 8.24, 3.92),
    new THREE.Vector3(0, 9.26, 2.38),
    new THREE.Vector3(0, 9.42, 0.2)
  );
  const transBackGeo = tracker.geo(new THREE.TubeGeometry(transBackCurve, 22, 0.13, 10, false));
  const transFrontGeo = tracker.geo(new THREE.TubeGeometry(transFrontCurve, 22, 0.12, 10, false));
  // 细金肋腹装饰线严格沿白石主拱肋下缘净偏置（半径 0.018，零穿模零暗色凸点！）
  const transBackGoldCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 5.76, -3.14),
    new THREE.Vector3(0, 8.53, -2.35),
    new THREE.Vector3(0, 9.27, 0.2)
  );
  const transFrontGoldCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 8.11, 3.81),
    new THREE.Vector3(0, 9.12, 2.31),
    new THREE.Vector3(0, 9.27, 0.2)
  );
  const transBackGoldGeo = tracker.geo(new THREE.TubeGeometry(transBackGoldCurve, 22, 0.018, 8, false));
  const transFrontGoldGeo = tracker.geo(new THREE.TubeGeometry(transFrontGoldCurve, 22, 0.018, 8, false));

  // 壁灯弧形卷草黄铜托臂 + 优雅雪瓷郁金香灯罩几何体
  const sconceArmCurveL = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 3.24, -3.14),
    new THREE.Vector3(-0.14, 3.12, -2.98),
    new THREE.Vector3(-0.21, 3.28, -2.99)
  );
  const sconceArmCurveR = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 3.24, -3.14),
    new THREE.Vector3(0.14, 3.12, -2.98),
    new THREE.Vector3(0.21, 3.28, -2.99)
  );
  const sconceArmGeoL = tracker.geo(new THREE.TubeGeometry(sconceArmCurveL, 12, 0.014, 8, false));
  const sconceArmGeoR = tracker.geo(new THREE.TubeGeometry(sconceArmCurveR, 12, 0.014, 8, false));
  const sconceShadeGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.034, 0.03),
    new THREE.Vector2(0.062, 0.095),
    new THREE.Vector2(0.072, 0.155),
    new THREE.Vector2(0.082, 0.19),
  ], 16));

  pilasterXs.forEach((px, idx) => {
    const pg = new THREE.Group();
    if (portraitPierSet.has(px)) {
      // 肖像与纹章所在墙段：两侧通地哥特细附柱稳固承托中檐，上层拱肋柱束稳坐于精致墙面阶梯雕花石牛腿之上
      [-0.92, 0.92].forEach((ox) => {
        const bx = px + ox;
        const cBase = new THREE.Mesh(twinColBaseGeo, mats.carvedStoneAO);
        cBase.position.set(bx, 0.04, -3.35);
        const cShaft = new THREE.Mesh(twinColShaftGeo, mats.porcelainTrimAO);
        cShaft.position.set(bx, 2.26, -3.35);
        const cCap = new THREE.Mesh(twinColCapGeo, mats.carvedStoneAO);
        cCap.position.set(bx, 4.24, -3.35);
        const cGold = new THREE.Mesh(twinColRingGeo, mats.gold);
        cGold.position.set(bx, 4.24, -3.35);
        const cMid = new THREE.Mesh(twinColRingGeo, mats.antiqueGold);
        cMid.position.set(bx, 1.72, -3.35);
        pg.add(cBase, cShaft, cCap, cGold, cMid);
      });

      // 中檐嵌入雕花石牛腿托座（Corbel，贴紧中檐 y=4.74 向下收束至 4.38，与画框射灯零冲突）
      const corbel = buildCarvedStoneCorbel(0.88);
      corbel.position.set(px, 4.82, -3.32);
      // 上层簇柱无悬浮倒扣柱础，且严格零环带（y > 5.75 绝不横切哥特肋拱！）
      const upperPier = buildClusteredPier({
        x: px,
        z: -3.32,
        baseY: 4.86,
        height: 4.28,
        scale: 0.80,
        engagedWall: true,
        includeBase: false,
        includeCap: true,
        ringFractions: [],
      });
      pg.add(corbel, upperPier);
    } else {
      // 5 根实体主壁柱：完整贯通落地至穹顶（y=0..9.14），束腰环严格位于 y <= 5.75，零横切上方肋拱！
      const fullPier = buildClusteredPier({
        x: px,
        z: -3.34,
        baseY: 0,
        height: 9.14,
        scale: 0.94,
        engagedWall: true,
        includeBase: true,
        includeCap: true,
        ringFractions: [0.20, 0.44],
      });
      // 中檐交汇处贴墙古典倒角石雕腰檐环（背面严格齐墙面 z=-3.42，绝不穿出后墙）
      const midCollar = new THREE.Mesh(midCollarStoneGeo, mats.porcelainTrimAO);
      midCollar.position.set(px, 4.65, -3.21);
      const midCollarGroove = new THREE.Mesh(midCollarGrooveGeo, mats.carvedStoneGrooveAO);
      midCollarGroove.position.set(px, 4.535, -3.22);
      const midCollarGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.80, 0.020, 0.44)), mats.gold);
      midCollarGold.position.set(px, 4.762, -3.20);
      pg.add(fullPier, midCollar, midCollarGroove, midCollarGold);

      // 主壁柱中段巴洛克鎏金盾形背板+百合顶冠+双卷臂水晶垂坠郁金香壁灯（严格避开全部油画与右侧画架，抗过曝暖光）
      const sBackPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.105, 0.082, 0.38, 16)), mats.gold);
      sBackPlate.scale.set(0.84, 1.0, 0.34);
      sBackPlate.position.set(px, 3.26, -3.14);
      const sBackInset = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.068, 0.052, 0.27, 16)), mats.porcelain);
      sBackInset.scale.set(0.84, 1.0, 0.38);
      sBackInset.position.set(px, 3.26, -3.11);
      const sTopCrown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.gold);
      sTopCrown.scale.set(0.9, 1.45, 0.45);
      sTopCrown.position.set(px, 3.49, -3.12);
      const sBotFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.030, 0)), mats.iceCrystal);
      sBotFinial.scale.set(0.75, 1.65, 0.75);
      sBotFinial.position.set(px, 3.01, -3.11);
      const sArmL = new THREE.Mesh(sconceArmGeoL, mats.brass);
      sArmL.position.x = px;
      const sArmR = new THREE.Mesh(sconceArmGeoR, mats.brass);
      sArmR.position.x = px;
      const sgCoreMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xfff3c4,
        transparent: true,
        opacity: 0.44,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      [-0.21, 0.21].forEach((sx) => {
        const cup = new THREE.Mesh(sconceShadeGeo, mats.porcelainShade);
        cup.position.set(px + sx, 3.27, -2.99);
        const cupBase = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.012, 8, 16)), mats.gold);
        cupBase.rotation.x = Math.PI * 0.5;
        cupBase.position.set(px + sx, 3.275, -2.99);
        const cupRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.084, 0.008, 6, 16)), mats.gold);
        cupRim.rotation.x = Math.PI * 0.5;
        cupRim.position.set(px + sx, 3.46, -2.99);
        const drop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.020, 0)), mats.iceCrystal);
        drop.scale.set(0.7, 1.55, 0.7);
        drop.position.set(px + sx, 3.215, -2.99);
        const cupGlow = new THREE.Sprite(sgCoreMat);
        cupGlow.position.set(px + sx, 3.39, -2.95);
        cupGlow.scale.set(0.46, 0.52, 1);
        pg.add(cup, cupBase, cupRim, drop, cupGlow);
      });
      const sgMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xffdf94,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sg = new THREE.Sprite(sgMat);
      sg.position.set(px, 3.38, -2.93);
      sg.scale.set(1.48, 1.38, 1);
      const sgWallWashMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xffbe62,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const sgWallWash = new THREE.Sprite(sgWallWashMat);
      sgWallWash.position.set(px, 3.42, -3.02);
      sgWallWash.scale.set(2.55, 2.75, 1);
      sconceGlowMats.push({ mat: sgMat, coreMat: sgCoreMat, washMat: sgWallWashMat });
      pg.add(sBackPlate, sBackInset, sTopCrown, sBotFinial, sArmL, sArmR, sg, sgWallWash);
    }

    // 后墙顺滑车削多阶古典雪瓷哥特起拱柱头（32 段 Lathe 钟形柱颈 + 柔化倒角冠板 + 细金线，彻底告别方块叠层与发黑沟槽！）
    const springerCapital = new THREE.Group();
    springerCapital.name = `hallway_springer_capital_${idx}`;
    springerCapital.position.set(px, 5.82, -3.26);
    const spBell = new THREE.Mesh(springerLatheCapGeo, mats.carvedStoneAO);
    spBell.scale.set(1.0, 1.0, 0.68);
    const spNeckGold = new THREE.Mesh(springerNeckGoldGeo, mats.antiqueGold);
    spNeckGold.scale.set(1.0, 1.0, 0.68);
    spNeckGold.position.y = -0.202;
    const spAbacus = new THREE.Mesh(springerAbacusGeo, mats.porcelainTrimAO);
    spAbacus.position.y = 0.068;
    const spGoldTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.73, 0.016, 0.45)), mats.gold);
    spGoldTop.position.y = 0.112;
    springerCapital.add(spBell, spNeckGold, spAbacus, spGoldTop);

    const frontCorbel = buildCarvedStoneCorbel(0.68);
    frontCorbel.position.set(px, 8.18, 3.88);
    frontCorbel.rotation.y = Math.PI;

    // 哥特横向双弧尖顶石拱肋 + 亮金肋腹细线 + 顶部镀金雕花拱顶结
    const transGroup = new THREE.Group();
    transGroup.position.x = px;
    transGroup.add(
      new THREE.Mesh(transBackGeo, mats.carvedStone),
      new THREE.Mesh(transFrontGeo, mats.carvedStone),
      new THREE.Mesh(transBackGoldGeo, mats.gold),
      new THREE.Mesh(transFrontGoldGeo, mats.gold)
    );
    const pierBoss = buildVaultBoss(0.88);
    pierBoss.position.set(px, 9.42, 0.2);

    pg.add(springerCapital, frontCorbel, transGroup, pierBoss);

    // 每两柱之间架设真正 3D 立体四分交叉肋拱（前侧对角肋精准汇聚至前景连续拱檐石牛腿 y=8.24, z=3.92）
    if (idx < pilasterXs.length - 1) {
      const nx = pilasterXs[idx + 1];
      const midX = (px + nx) * 0.5;
      const crown = new THREE.Vector3(midX, 9.42, 0.2);
      const corners = [
        [px, 5.82, -3.28, 8.74],
        [nx, 5.82, -3.28, 8.74],
        [px, 8.24, 3.92, 9.26],
        [nx, 8.24, 3.92, 9.26],
      ];
      for (let ci = 0; ci < corners.length; ci++) {
        const [sx, sy, sz, ctrlY] = corners[ci];
        const p0 = new THREE.Vector3(sx, sy, sz);
        const ctrl = new THREE.Vector3(
          sx * 0.64 + midX * 0.36,
          ctrlY,
          sz * 0.72 + 0.2 * 0.28
        );
        const ribCurve = new THREE.QuadraticBezierCurve3(p0, ctrl, crown);
        const diagRib = new THREE.Mesh(
          tracker.geo(new THREE.TubeGeometry(ribCurve, 18, 0.088, 8, false)),
          mats.carvedStone
        );
        pg.add(diagRib);
      }

      // 每跨四分肋拱中央交汇处挂装大型镀金雕花拱顶结（Central Vault Boss）
      const centerBoss = buildVaultBoss(1.06);
      centerBoss.position.set(midX, 9.42, 0.2);
      pg.add(centerBoss);
    }
    archGroup.add(pg);
  });

  // =========================================================================
  // 定制 GLSL 窗外双形态透视景深盒（正常清晨/黄昏/星夜庭院 vs 政变火海！）
  // =========================================================================
  const vistaMats = [];
  function createExteriorVistaMat(isGarden = false) {
    const m = tracker.mat(new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSkyTop: { value: new THREE.Color(0x60a5fa) },
        uSkyBot: { value: new THREE.Color(0xfef3c7) },
        uFireMix: { value: 0 },
        uLightning: { value: 0 },
        uIsGarden: { value: isGarden ? 1.0 : 0.0 },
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
        uniform vec3 uSkyTop;
        uniform vec3 uSkyBot;
        uniform float uFireMix;
        uniform float uLightning;
        uniform float uIsGarden;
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
          vec3 calm = mix(uSkyBot, uSkyTop, smoothstep(0.06, 0.94, vUv.y));
          // 柔和远景雾岚与庭院层次地平线（告别生硬平涂折纸锯齿）
          float mist = smoothstep(0.46, 0.08, vUv.y);
          calm = mix(calm, vec3(0.84, 0.91, 0.98), mist * 0.32);
          if (uIsGarden > 0.5 && vUv.y < 0.22) {
            calm = mix(vec3(0.24, 0.36, 0.38), calm, smoothstep(0.02, 0.22, vUv.y));
          }
          // 火夜政变烈焰着色层
          float n1 = noise(vec2(vUv.x * 6.0, vUv.y * 4.5 - uTime * 1.45));
          float n2 = noise(vec2(vUv.x * 12.0 + 3.1, vUv.y * 8.0 - uTime * 2.6));
          float flame = n1 * 0.65 + n2 * 0.35;
          float heightFade = smoothstep(1.05, 0.05, vUv.y);
          vec3 fireSky = mix(vec3(0.16, 0.03, 0.05), vec3(0.95, 0.22, 0.05), clamp(flame * heightFade * 1.65, 0.0, 1.0));
          fireSky += vec3(1.0, 0.68, 0.18) * smoothstep(0.58, 0.92, flame * heightFade);
          vec3 col = mix(calm, fireSky, uFireMix);
          col += vec3(0.82, 0.9, 1.0) * uLightning * 0.85;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }));
    vistaMats.push(m);
    return m;
  }

  // =========================================================================
  // 11 扇独立雕花出口门扉 / 拱门 / 法式玻璃门 / 下行酒窖石阶（无门牌纯净建筑立面）
  // =========================================================================
  const doorGlowMats = [];
  const cellarFlameCones = [];
  const fernSwayGroups = [];
  const curtainSwayGroups = [];
  const drapedCurtainHandles = [];

  // 通用双开门建造器（升级为附柱门框、阶梯双层拱券 + 雕刻拱心石、雕花门板、门楣挑檐与发光门缝）
  function buildCarvedDoor({
    x, z, rotY = 0, width = 2.15, height = 3.15,
    panelMat, frameMat = mats.porcelainTrim, accentMat = mats.gold,
    arched = false, glowColor = 0xffdd94,
    specialDecor = null,
  }) {
    const dg = new THREE.Group();
    dg.position.set(x, 0, z);
    dg.rotation.y = rotY;

    // 侧门柱（内门框 + 哥特外侧细附柱 + 线脚柱础与柱头）与顶部过梁
    const jambGeo = tracker.geo(new THREE.BoxGeometry(0.24, height + 0.18, 0.34));
    const jColGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.062, height - 0.34, 10));
    [-1, 1].forEach((side) => {
      const jx = side * (width * 0.5 + 0.11);
      const jBox = new THREE.Mesh(jambGeo, frameMat);
      jBox.position.set(jx, (height + 0.18) * 0.5, 0.05);
      const jBase = new THREE.Mesh(twinColBaseGeo, mats.carvedStone);
      jBase.scale.setScalar(0.86);
      jBase.position.set(jx + side * 0.06, 0.04, 0.17);
      const jCol = new THREE.Mesh(jColGeo, mats.carvedStone);
      jCol.position.set(jx + side * 0.06, height * 0.5, 0.17);
      const jCap = new THREE.Mesh(twinColCapGeo, mats.carvedStone);
      jCap.scale.setScalar(0.86);
      jCap.position.set(jx + side * 0.06, height - 0.18, 0.17);
      const jRing = new THREE.Mesh(twinColRingGeo, accentMat);
      jRing.scale.setScalar(0.86);
      jRing.position.set(jx + side * 0.06, height - 0.18, 0.17);
      dg.add(jBox, jBase, jCol, jCap, jRing);
    });

    const lintel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.66, 0.24, 0.42)), frameMat);
    lintel.position.set(0, height + 0.12, 0.08);
    const crownGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.76, 0.06, 0.46)), accentMat);
    crownGold.position.set(0, height + 0.26, 0.1);
    dg.add(lintel, crownGold);

    // 门扇主体（左右双开板 + 浮雕嵌框 + 金属门环拉手）
    const leafW = width * 0.48;
    [-1, 1].forEach((side) => {
      const lx = side * (width * 0.25);
      const leaf = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(leafW, height, 0.12)), panelMat);
      leaf.position.set(lx, height * 0.5, 0);
      dg.add(leaf);
      // 上下双层立体雕花嵌框
      [height * 0.72, height * 0.28].forEach((py, pi) => {
        const inset = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(leafW * 0.68, height * (pi === 0 ? 0.32 : 0.26), 0.04)),
          accentMat
        );
        inset.position.set(lx, py, 0.065);
        const inner = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(leafW * 0.56, height * (pi === 0 ? 0.24 : 0.18), 0.045)),
          panelMat
        );
        inner.position.set(lx, py, 0.072);
        dg.add(inset, inner);
      });
      // 黄铜/银质门把手
      const knob = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.055, 10, 10)), accentMat);
      knob.position.set(side * 0.14, 1.32, 0.11);
      const ring = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.016, 8, 16)), accentMat);
      ring.position.set(side * 0.14, 1.24, 0.12);
      dg.add(knob, ring);
    });

    // 中缝暖光渗出与底部石门槛
    const slitMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.45,
    }));
    doorGlowMats.push({ mat: slitMat, baseOp: 0.45 });
    const slit = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.045, height - 0.1)), slitMat);
    slit.position.set(0, height * 0.5, 0.068);
    const threshold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width + 0.52, 0.07, 0.46)), mats.carvedStone);
    threshold.position.set(0, 0.035, 0.12);
    dg.add(slit, threshold);

    // 可选阶梯双层立体拱券 + 雕刻拱心石
    if (arched) {
      const archCrown = buildSteppedRoundArchivolt({
        radius: width * 0.54,
        springY: height + 0.02,
        z: 0.08,
        outerOrder: true,
        withCrockets: false,
        keystoneScale: 0.72,
      });
      const tympMat = tracker.mat(new THREE.MeshStandardMaterial({
        color: glowColor,
        emissive: new THREE.Color(glowColor),
        emissiveIntensity: 0.9,
        roughness: 0.22,
      }));
      doorGlowMats.push({ mat: tympMat, baseEmissive: 0.9 });
      const tymp = new THREE.Mesh(tracker.geo(new THREE.CircleGeometry(width * 0.46, 20, 0, Math.PI)), tympMat);
      tymp.position.set(0, height + 0.04, 0.02);
      dg.add(archCrown, tymp);
    }

    if (typeof specialDecor === 'function') specialDecor(dg);
    group.add(dg);
    return dg;
  }

  // (1) nursery：西端奶油白金雕花门（嵌入西端墙，朝向 +X）
  buildCarvedDoor({
    x: -25.42, z: 0.2, rotY: Math.PI * 0.5, width: 2.35, height: 3.15,
    panelMat: mats.creamWood, frameMat: mats.porcelain, accentMat: mats.gold,
    arched: true, glowColor: 0xfde68a,
    specialDecor(dg) {
      const bow = new THREE.Mesh(tracker.geo(new THREE.TorusKnotGeometry(0.18, 0.045, 32, 6, 2, 3)), mats.gold);
      bow.position.set(0, 3.65, 0.16);
      dg.add(bow);
    },
  });

  // (2) ownroom：后墙西1 冰蓝霜纹门
  buildCarvedDoor({
    x: -18.2, z: -3.32, width: 2.05, height: 3.1,
    panelMat: mats.frostWood, frameMat: mats.porcelain, accentMat: mats.silverArmor,
    glowColor: 0x7dd3fc,
    specialDecor(dg) {
      const wreath = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.28, 0.04, 8, 18)), mats.iceCrystal);
      wreath.position.set(0, 2.22, 0.12);
      const star = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), mats.iceCrystal);
      star.position.set(0, 2.22, 0.15);
      dg.add(wreath, star);
    },
  });

  // (3) parlor：后墙西2 暖阳雕花拱门
  buildCarvedDoor({
    x: -13.6, z: -3.32, width: 2.15, height: 3.05,
    panelMat: mats.creamWood, frameMat: mats.porcelainTrim, accentMat: mats.gold,
    arched: true, glowColor: 0xfbbf24,
  });

  // (4) study：后墙 博物馆级公爵府图书室双开门（倒角雕石外门框 + 内凹深红木门套 + 真实三格凹框红木双开门扇 + 弧形拉丝黄铜门把手）
  {
    const dg = new THREE.Group();
    dg.name = 'hallway_library_doorway';
    dg.position.set(-8.6, 0, -3.32);

    const doorW = 2.18;
    const doorH = 3.22;
    const halfW = doorW * 0.5;

    // 1. 阶梯抛光大理石双级门槛（稳固接地 y = 0）
    const stepOuter = new THREE.Mesh(createBeveledSlabGeo(doorW + 0.56, 0.064, 0.46, 0.012, 3), mats.carvedStoneAO);
    stepOuter.position.set(0, 0.032, 0.14);
    const stepInner = new THREE.Mesh(createBeveledSlabGeo(doorW + 0.28, 0.044, 0.26, 0.008, 2), mats.porcelainTrimAO);
    stepInner.position.set(0, 0.076, 0.04);
    dg.add(stepOuter, stepInner);

    // 2. 阶梯倒角雪瓷石雕外门框 + 经典车削附柱 + 内凹深红木门套内衬（形成真实 3D 门洞进深！）
    const stonePlinthGeo = createBeveledSlabGeo(0.28, 0.34, 0.34, 0.014, 3);
    const stoneJambGeo = createBeveledSlabGeo(0.24, doorH - 0.16, 0.30, 0.016, 3);
    const jambColShaftGeo = tracker.geo(bakeStoneAO(new THREE.CylinderGeometry(0.052, 0.058, doorH - 0.54, 16, 4), {
      bottomBand: 0.14, bottomStrength: 0.14, topBand: 0.14, topStrength: 0.12, maxDarken: 0.20,
    }));
    const mahogJambGeo = tracker.geo(new THREE.BoxGeometry(0.09, doorH + 0.04, 0.19));
    const mahogStopGeo = tracker.geo(new THREE.BoxGeometry(0.038, doorH, 0.06));
    const brassJambBeadGeo = tracker.geo(new THREE.BoxGeometry(0.016, doorH - 0.08, 0.03));

    [-1, 1].forEach((side) => {
      const sx = side * (halfW + 0.14);
      const sPlinth = new THREE.Mesh(stonePlinthGeo, mats.porcelainTrimAO);
      sPlinth.position.set(sx, 0.17, 0.06);
      const sJamb = new THREE.Mesh(stoneJambGeo, mats.carvedStoneAO);
      sJamb.position.set(sx, 0.34 + (doorH - 0.16) * 0.5, 0.05);

      const cx = side * (halfW + 0.19);
      const cBase = new THREE.Mesh(twinColBaseGeo, mats.carvedStoneAO);
      cBase.scale.setScalar(0.84);
      cBase.position.set(cx, 0.06, 0.165);
      const cShaft = new THREE.Mesh(jambColShaftGeo, mats.porcelainTrimAO);
      cShaft.position.set(cx, 0.26 + (doorH - 0.54) * 0.5, 0.165);
      const cCap = new THREE.Mesh(twinColCapGeo, mats.carvedStoneAO);
      cCap.scale.setScalar(0.84);
      cCap.position.set(cx, doorH - 0.24, 0.165);
      const cRing = new THREE.Mesh(twinColRingGeo, mats.brass);
      cRing.scale.setScalar(0.84);
      cRing.position.set(cx, doorH - 0.24, 0.165);

      // 内嵌深红木门套框与拉丝黄铜细嵌线
      const mJamb = new THREE.Mesh(mahogJambGeo, mats.mahogany);
      mJamb.position.set(side * (halfW - 0.015), doorH * 0.5 + 0.02, 0.04);
      const mStop = new THREE.Mesh(mahogStopGeo, mats.walnut);
      mStop.position.set(side * (halfW - 0.055), doorH * 0.5 + 0.02, 0.09);
      const bBead = new THREE.Mesh(brassJambBeadGeo, mats.brass);
      bBead.position.set(side * (halfW + 0.028), doorH * 0.5 + 0.02, 0.135);

      dg.add(sPlinth, sJamb, cBase, cShaft, cCap, cRing, mJamb, mStop, bBead);
    });

    // 顶部红木内门楣 + 古典多阶石雕门楣额枋与倒角檐口（清晰托举书卷徽章与门牌）
    const mahogHeader = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(doorW + 0.06, 0.11, 0.19)), mats.mahogany);
    mahogHeader.position.set(0, doorH + 0.035, 0.04);
    const stoneArchitrave = new THREE.Mesh(createBeveledSlabGeo(doorW + 0.58, 0.11, 0.34, 0.016, 3), mats.porcelainTrimAO);
    stoneArchitrave.position.set(0, doorH + 0.115, 0.07);
    const mahogFrieze = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(doorW + 0.44, 0.22, 0.26)), mats.mahogany);
    mahogFrieze.position.set(0, doorH + 0.275, 0.06);
    const friezeGoldBot = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(doorW + 0.50, 0.020, 0.29)), mats.brass);
    friezeGoldBot.position.set(0, doorH + 0.17, 0.075);
    const friezeGoldTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(doorW + 0.62, 0.024, 0.35)), mats.gold);
    friezeGoldTop.position.set(0, doorH + 0.388, 0.09);
    const stoneHoodCornice = new THREE.Mesh(createBeveledSlabGeo(doorW + 0.78, 0.13, 0.44, 0.020, 3), mats.carvedStoneAO);
    stoneHoodCornice.position.set(0, doorH + 0.46, 0.12);
    dg.add(mahogHeader, stoneArchitrave, mahogFrieze, friezeGoldBot, friezeGoldTop, stoneHoodCornice);

    // 3. 真实内凹榫卯红木雕花双开门扇（立梃 + 横档 + 3 层真实凹进雕花芯板 + 内斜黄铜细线脚 + 黄铜踢脚板）
    const leafW = (doorW - 0.10) * 0.5; // 1.04m 每扇
    const leafH = doorH - 0.06;         // 3.16m
    const stileW = 0.135;
    const panelW = leafW - stileW * 2;  // 0.77m
    const recessPanelSpecs = [
      { y0: 0.22, y1: 0.94 },  // 下部护脚凹板
      { y0: 1.08, y1: 1.56 },  // 中段方形腰线凹板
      { y0: 1.70, y1: 2.96 },  // 上部高挑典雅凹板
    ];

    const escutcheonGeo = createBeveledSlabGeo(0.052, 0.26, 0.018, 0.006, 2);
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.095, 0.0),
      new THREE.Vector3(0, 0.088, 0.046),
      new THREE.Vector3(0, 0.0, 0.056),
      new THREE.Vector3(0, -0.088, 0.046),
      new THREE.Vector3(0, -0.095, 0.0),
    ]);
    const handlePullGeo = tracker.geo(new THREE.TubeGeometry(handleCurve, 18, 0.0095, 8, false));
    const handleMountGeo = tracker.geo(new THREE.CylinderGeometry(0.015, 0.018, 0.024, 10));
    handleMountGeo.rotateX(Math.PI * 0.5);

    [-1, 1].forEach((side) => {
      const lg = new THREE.Group();
      lg.position.set(side * (leafW * 0.5 + 0.012), 0.06, -0.01);

      // 内凹红木门芯背板（严格退后于立梃/横档，形成真实深凹阴影！）
      const backCore = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(leafW - 0.01, leafH, 0.055)), mats.walnut);
      backCore.position.set(0, leafH * 0.5, -0.015);
      lg.add(backCore);

      // 左右外凸立梃（Stiles）
      const stileGeo = tracker.geo(new THREE.BoxGeometry(stileW, leafH, 0.095));
      const stileL = new THREE.Mesh(stileGeo, mats.mahogany);
      stileL.position.set(-leafW * 0.5 + stileW * 0.5, leafH * 0.5, 0.015);
      const stileR = new THREE.Mesh(stileGeo, mats.mahogany);
      stileR.position.set(leafW * 0.5 - stileW * 0.5, leafH * 0.5, 0.015);
      lg.add(stileL, stileR);

      // 4 条外凸横档（Bottom / MidLower / MidUpper / Top Rails）
      const railConfigs = [
        { y: 0.11, h: 0.22 },
        { y: 1.01, h: 0.14 },
        { y: 1.63, h: 0.14 },
        { y: 3.06, h: 0.20 },
      ];
      railConfigs.forEach((rc) => {
        const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(panelW + 0.01, rc.h, 0.095)), mats.mahogany);
        rail.position.set(0, rc.y, 0.015);
        lg.add(rail);
      });

      // 3 格内凹浮雕红木芯板 + 斜角红木压线 + 极细拉丝黄铜内框线
      recessPanelSpecs.forEach((ps) => {
        const ph = ps.y1 - ps.y0;
        const py = (ps.y0 + ps.y1) * 0.5;

        // 凹槽外圈拉丝黄铜细压线
        const bTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(panelW - 0.01, 0.014, 0.022)), mats.brass);
        bTop.position.set(0, ps.y1 - 0.012, 0.036);
        const bBot = bTop.clone();
        bBot.position.y = ps.y0 + 0.012;
        const bL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, ph - 0.02, 0.022)), mats.brass);
        bL.position.set(-panelW * 0.5 + 0.012, py, 0.036);
        const bR = bL.clone();
        bR.position.x = panelW * 0.5 - 0.012;

        // 凹进后微凸的倒角红木芯板（Raised Fielded Panel）
        const fielded = new THREE.Mesh(
          tracker.geo(new THREE.BoxGeometry(panelW - 0.11, ph - 0.11, 0.028)),
          mats.mahogany
        );
        fielded.position.set(0, py, 0.022);
        lg.add(bTop, bBot, bL, bR, fielded);
      });

      // 门扇底缘细腻拉丝黄铜护脚踢板
      const kickPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(leafW - 0.06, 0.12, 0.012)), mats.brass);
      kickPlate.position.set(0, 0.08, 0.064);
      lg.add(kickPlate);

      // 精致细腻的竖长黄铜护锁板（Escutcheon）+ 优雅弯曲拉丝黄铜拉手
      const hx = -side * (leafW * 0.5 - 0.085);
      const hy = 1.24;
      const esc = new THREE.Mesh(escutcheonGeo, mats.brass);
      esc.position.set(hx, hy, 0.068);
      const pull = new THREE.Mesh(handlePullGeo, mats.gold);
      pull.position.set(hx, hy, 0.074);
      const mountT = new THREE.Mesh(handleMountGeo, mats.brass);
      mountT.position.set(hx, hy + 0.095, 0.075);
      const mountB = new THREE.Mesh(handleMountGeo, mats.brass);
      mountB.position.set(hx, hy - 0.095, 0.075);
      const keyhole = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.008, 0.022, 0.008)), mats.wroughtIron);
      keyhole.position.set(hx, hy - 0.065, 0.078);
      lg.add(esc, pull, mountT, mountB, keyhole);

      dg.add(lg);
    });

    // 中央对开贴面盖缝条（Astragal）与微弱暖光门缝
    const astragal = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.042, leafH - 0.04, 0.024)), mats.walnut);
    astragal.position.set(0, 0.06 + leafH * 0.5, 0.056);
    const slitMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xd8c8ff,
      transparent: true,
      opacity: 0.34,
    }));
    doorGlowMats.push({ mat: slitMat, baseOp: 0.34 });
    const slit = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(0.018, leafH - 0.14)), slitMat);
    slit.position.set(0, 0.06 + leafH * 0.5, 0.070);
    dg.add(astragal, slit);

    // 居中嵌于红木额枋上的象牙白 + 皇家蓝金烫金双页小书徽
    const bookCrest = new THREE.Group();
    bookCrest.name = 'hallway_study_book_emblem';
    bookCrest.position.set(0, doorH + 0.275, 0.205);
    const spine = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.013, 0.172, 10)), mats.gold);
    spine.position.set(0, 0, 0.004);
    const clasp = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.015, 0)), mats.gold);
    clasp.scale.set(0.85, 1.35, 0.55);
    clasp.position.set(0, -0.092, 0.022);
    bookCrest.add(spine, clasp);

    const goldCoverGeo = tracker.geo(new THREE.BoxGeometry(0.186, 0.172, 0.010));
    const blueCoverGeo = tracker.geo(new THREE.BoxGeometry(0.174, 0.160, 0.014));
    const pageGeo = tracker.geo(new THREE.BoxGeometry(0.154, 0.142, 0.020));
    const lineGeo = tracker.geo(new THREE.BoxGeometry(0.096, 0.007, 0.005));
    [-1, 1].forEach((side) => {
      const wing = new THREE.Group();
      wing.rotation.y = -side * 0.26;
      const goldCover = new THREE.Mesh(goldCoverGeo, mats.gold);
      goldCover.position.set(side * 0.094, 0, 0.005);
      const blueCover = new THREE.Mesh(blueCoverGeo, mats.chapelBlueLacquer);
      blueCover.position.set(side * 0.094, 0, 0.008);
      const page = new THREE.Mesh(pageGeo, mats.creamWood);
      page.position.set(side * 0.088, 0.002, 0.019);
      wing.add(goldCover, blueCover, page);
      [-0.036, 0, 0.036].forEach((ly) => {
        const giltLine = new THREE.Mesh(lineGeo, mats.antiqueGold);
        giltLine.position.set(side * 0.088, ly + 0.002, 0.031);
        wing.add(giltLine);
      });
      bookCrest.add(wing);
    });
    dg.add(bookCrest);
    group.add(dg);
  }

  // 构建严格沿半圆拱曲线收口的香槟金/象牙白哥特法式拱顶扇形窗棂（零方形黑铁栅栏穿出拱线！）
  function buildArchedFanlight({ radius, springY, z = 0.02, spokes = 6 }) {
    const fg = new THREE.Group();
    const outerRim = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius - 0.015, 0.022, 10, 48, Math.PI)),
      mats.champagneFrame
    );
    outerRim.position.set(0, springY, z);
    const innerArc = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius * 0.44, 0.014, 8, 36, Math.PI)),
      mats.gold
    );
    innerArc.position.set(0, springY, z + 0.005);
    const midArc = new THREE.Mesh(
      tracker.geo(new THREE.TorusGeometry(radius * 0.74, 0.011, 8, 42, Math.PI)),
      mats.champagneFrame
    );
    midArc.position.set(0, springY, z + 0.003);
    const transomBar = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(radius * 2.0, 0.044, 0.055)),
      mats.champagneFrame
    );
    transomBar.position.set(0, springY, z);
    const transomGold = new THREE.Mesh(
      tracker.geo(new THREE.BoxGeometry(radius * 1.96, 0.016, 0.062)),
      mats.gold
    );
    transomGold.position.set(0, springY - 0.022, z + 0.004);
    const glassFan = new THREE.Mesh(
      tracker.geo(new THREE.CircleGeometry(radius - 0.02, 48, 0, Math.PI)),
      mats.clearFrenchGlass
    );
    glassFan.position.set(0, springY, z - 0.008);
    fg.add(outerRim, innerArc, midArc, transomBar, transomGold, glassFan);

    // 纤细放射状香槟金扇骨（严格收口于 innerArc 至 outerRim，绝不越界）
    const spokeLen = radius * 0.54;
    const spokeGeo = tracker.geo(new THREE.CylinderGeometry(0.009, 0.009, spokeLen, 6));
    for (let i = 1; i < spokes; i++) {
      const ang = (i / spokes) * Math.PI;
      const midR = radius * 0.71;
      const sp = new THREE.Mesh(spokeGeo, mats.gold);
      sp.position.set(Math.cos(ang) * midR, springY + Math.sin(ang) * midR, z + 0.004);
      sp.rotation.z = ang - Math.PI * 0.5;
      fg.add(sp);
    }
    // 扇心中央小半圆鎏金徽饰
    const hub = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.05, 0.05, 0.028, 12)), mats.gold);
    hub.rotation.x = Math.PI * 0.5;
    hub.position.set(0, springY + 0.02, z + 0.01);
    fg.add(hub);
    return fg;
  }

  // 构建可半敞开的象牙白/香槟金法式玻璃雕花双开门扇（高透微反光玻璃 + 纤细窗棂 + 雕花踢脚板）
  function buildFrenchGlassDoorLeaf({ width, height, side, openAngle = 0 }) {
    const pivot = new THREE.Group();
    pivot.rotation.y = side * openAngle; // 正角度向庭院外侧/内侧优雅半敞开

    const dir = -side; // 门扇从铰链侧向中央延伸方向
    const cx = dir * (width * 0.5);
    const stileW = 0.068;
    const kickH = 0.68;

    // 外边框立梃与上下横框
    const outerStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stileW, height, 0.056)), mats.champagneFrame);
    outerStile.position.set(dir * (stileW * 0.5), height * 0.5, 0);
    const innerStile = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(stileW, height, 0.056)), mats.champagneFrame);
    innerStile.position.set(dir * (width - stileW * 0.5), height * 0.5, 0);
    const topRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, 0.075, 0.056)), mats.champagneFrame);
    topRail.position.set(cx, height - 0.0375, 0);
    const midRail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width, 0.062, 0.056)), mats.champagneFrame);
    midRail.position.set(cx, kickH, 0);
    const kickPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - stileW * 1.6, kickH - 0.05, 0.036)), mats.porcelain);
    kickPanel.position.set(cx, kickH * 0.5, 0);
    const kickGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - stileW * 2.4, kickH - 0.19, 0.044)), mats.gold);
    kickGold.position.set(cx, kickH * 0.5, 0);
    const kickInner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - stileW * 2.8, kickH - 0.24, 0.048)), mats.champagneFrame);
    kickInner.position.set(cx, kickH * 0.5, 0);
    pivot.add(outerStile, innerStile, topRail, midRail, kickPanel, kickGold, kickInner);

    // 纤细香槟金内窗棂格（每扇门 2 列 × 3 行雅致玻璃格）
    const glassH = height - kickH - 0.08;
    const glassMidY = kickH + 0.03 + glassH * 0.5;
    const pane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(width - stileW * 1.8, glassH)), mats.clearFrenchGlass);
    pane.position.set(cx, glassMidY, 0);
    const midMuntinV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, glassH, 0.03)), mats.gold);
    midMuntinV.position.set(cx, glassMidY, 0);
    pivot.add(pane, midMuntinV);
    [0.33, 0.67].forEach((f) => {
      const mh = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(width - stileW * 1.8, 0.02, 0.03)), mats.gold);
      mh.position.set(cx, kickH + 0.03 + glassH * f, 0);
      pivot.add(mh);
    });

    // 黄铜雕花门把手
    const handlePlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.16, 0.07)), mats.gold);
    handlePlate.position.set(dir * (width - 0.048), 1.18, 0);
    const handleLever = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.08, 0.018, 0.095)), mats.gold);
    handleLever.position.set(dir * (width - 0.072), 1.18, 0);
    pivot.add(handlePlate, handleLever);
    return pivot;
  }

  // (5) balcony：中左 高挑星夜观景法式玻璃拱门（香槟金/象牙白弧形窗棂 + 自然收褶束腰天鹅绒帷幔！）
  {
    const bg = new THREE.Group();
    bg.position.set(-3.6, 0, -3.32);
    // 保留 vistaPlane 供 far.js 与 props.js 同步 uFireMix（far.js 会自动无损隐藏该占位面）
    const vistaMat = createExteriorVistaMat(false);
    const vistaPlane = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.15, 3.95)), vistaMat);
    vistaPlane.position.set(0, 2.02, -0.06);
    bg.add(vistaPlane);

    // 两侧哥特簇柱门框 + 48 段顺滑双层立体拱券 + 雕刻拱心石（对齐 far.js springY=3.25）
    [-1.16, 1.16].forEach((jx) => {
      bg.add(buildClusteredPier({
        x: jx,
        z: 0.1,
        height: 3.25,
        scale: 0.64,
        engagedWall: true,
        includeCap: true,
        ringFractions: [0.46],
      }));
    });
    bg.add(buildSteppedRoundArchivolt({
      radius: 1.14,
      springY: 3.25,
      z: 0.1,
      outerOrder: true,
      keystoneScale: 0.70,
    }));

    // 严格沿半圆拱曲线收口的香槟金/象牙白法式拱顶扇形窗棂 + 微敞双开法式玻璃门（彻底告别监狱黑铁栅栏！）
    bg.add(buildArchedFanlight({ radius: 1.02, springY: 3.25, z: -0.02, spokes: 6 }));
    [-1, 1].forEach((side) => {
      const leaf = buildFrenchGlassDoorLeaf({
        width: 1.01,
        height: 3.22,
        side,
        openAngle: -0.34, // 向外轻敞约 20°，自然透出露台星山远景
      });
      leaf.position.set(side * 1.01, 0.02, -0.02);
      bg.add(leaf);
    });

    // 两侧哥特簇柱门框与相邻公爵肖像附柱间仅余极窄建筑缝隙，彻底移除原冲突的冗余中墙垂帘与短挂杆，
    // 让双开法式玻璃拱门、簇柱柱头/柱础及三代公爵金画框与边桌清晰独立、零切穿！
    group.add(bg);
  }

  // (6) garden：中央宏伟中庭花园半敞开双开玻璃雕花大拱门（象牙白+香槟金弧形扇窗 + 48段无疙瘩大拱券 + 弧形展叶银叶蕨！）
  {
    const gg = new THREE.Group();
    gg.position.set(1.4, 0, -3.32);
    // 保留 gardenVistaMat 供 far.js 同步 uFireMix
    const gardenVistaMat = createExteriorVistaMat(true);
    const vista = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.86, 4.35)), gardenVistaMat);
    vista.position.set(0, 2.2, -0.08);
    gg.add(vista);

    // 两侧宏伟哥特簇柱（统一雪瓷卷草柱头，零金牙玉米粒）
    [-1.56, 1.56].forEach((cx) => {
      gg.add(buildClusteredPier({
        x: cx,
        z: 0.14,
        height: 3.55,
        scale: 1.04,
        engagedWall: false,
        includeCap: true,
        ringFractions: [0.38, 0.72],
      }));
    });

    // 48 段顺滑阶梯三层立体大拱券 + 精雕拱心石盾徽（尺幅紧凑，完整露脸绝不被上方门牌或吊灯遮挡）
    gg.add(buildSteppedRoundArchivolt({
      radius: 1.50,
      springY: 3.48,
      z: 0.14,
      outerOrder: true,
      keystoneScale: 0.78,
    }));

    // 严格沿半圆拱曲线收口的香槟金/象牙白弧形扇形窗棂 + 半敞开（±50°）双开玻璃雕花花园大门！
    gg.add(buildArchedFanlight({ radius: 1.30, springY: 3.55, z: -0.02, spokes: 8 }));
    [-1, 1].forEach((side) => {
      const leaf = buildFrenchGlassDoorLeaf({
        width: 1.28,
        height: 3.46,
        side,
        openAngle: -0.86, // 半敞开 50° 迎向花园庭院，中轴通透直见白石亭廊与雪瓷露台！
      });
      leaf.position.set(side * 1.29, 0.08, -0.02);
      gg.add(leaf);
    });

    // 门阶两级精致雪瓷大理石台阶
    const step1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.65, 0.085, 0.68)), mats.porcelainTrim);
    step1.position.set(0, 0.0425, 0.34);
    const step2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(3.12, 0.065, 0.36)), mats.carvedStone);
    step2.position.set(0, 0.118, 0.18);
    gg.add(step1, step2);

    // 两侧精致雕槽花瓣纹石雕美第奇花钵 + 柔和垂弧阔叶与多瓣冰霜百合（彻底淘汰尖刺锯齿低模蕨叶！）
    const mediciUrnGeo = tracker.geo(bakeStoneAO(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.225, 0.0),
      new THREE.Vector2(0.225, 0.065),
      new THREE.Vector2(0.185, 0.095),
      new THREE.Vector2(0.132, 0.135),
      new THREE.Vector2(0.112, 0.205),
      new THREE.Vector2(0.156, 0.255),
      new THREE.Vector2(0.232, 0.335),
      new THREE.Vector2(0.278, 0.435),
      new THREE.Vector2(0.262, 0.525),
      new THREE.Vector2(0.306, 0.578),
      new THREE.Vector2(0.318, 0.608),
      new THREE.Vector2(0.292, 0.625),
      new THREE.Vector2(0.236, 0.582),
      new THREE.Vector2(0.001, 0.545),
    ], 32), { bottomBand: 0.24, bottomStrength: 0.16, downwardStrength: 0.16, maxDarken: 0.22 }));

    // 围绕花钵腹部的 16 道圆润瓜棱浮雕瓷肋（注入 bakeStoneAO 顶点色防纯黑，匹配 mats.porcelainAO！）
    const urnFluteGeo = tracker.geo(bakeStoneAO(new THREE.CapsuleGeometry(0.022, 0.145, 6, 10), {
      bottomBand: 0.28,
      bottomStrength: 0.14,
      downwardStrength: 0.14,
      maxDarken: 0.18,
    }));
    const urnPlinthGeo = createBeveledSlabGeo(0.56, 0.11, 0.56, 0.018, 3);
    const soilGeo = tracker.geo(new THREE.SphereGeometry(0.235, 18, 10));
    const soilMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b2c20,
      roughness: 0.92,
      metalness: 0.02,
    }));

    // 柔和圆润立体弯曲阔叶几何体（光滑双弧勺面 + 圆润叶尖，零尖刺锯齿！）
    const smoothBroadLeafGeo = (() => {
      const g = new THREE.PlaneGeometry(0.155, 0.44, 8, 14);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const rawX = p.getX(i); // -0.0775..+0.0775
        const rawY = p.getY(i); // -0.22..+0.22
        const t = THREE.MathUtils.clamp((rawY + 0.22) / 0.44, 0, 1); // 0 = base .. 1 = rounded tip
        const u = rawX / 0.0775;        // -1..+1 across width
        // 丰满柔和的卵圆玉簪叶/百合阔叶轮廓（宽圆中腹 + 柔缓收圆叶尖）
        const widthEnv = Math.pow(Math.max(0, Math.sin(Math.pow(t, 0.78) * Math.PI)), 0.72);
        const x = rawX * widthEnv;
        // 自然向外舒展垂弧曲线 + 横向轻凹叶槽
        const archZ = t * 0.34 + t * t * 0.08;
        const archY = Math.sin(t * Math.PI * 0.76) * 0.22 - t * t * 0.11 + (u * u) * 0.018 * widthEnv;
        p.setXYZ(i, x, archY, archZ);
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
      return tracker.geo(g);
    })();

    // 多瓣冰霜百合立体反卷花瓣几何体（圆润匙形 3D 弧瓣，彻底告别平板三角！）
    const frostLilyPetalGeo = (() => {
      const g = new THREE.PlaneGeometry(0.076, 0.165, 6, 10);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const rawX = p.getX(i);
        const rawY = p.getY(i);
        const t = THREE.MathUtils.clamp((rawY + 0.0825) / 0.165, 0, 1); // 0 = throat .. 1 = recurved petal tip
        const u = rawX / 0.038;
        const wEnv = Math.max(0, Math.sin(Math.pow(t, 0.82) * Math.PI)) * 0.92 + (1 - t) * 0.14;
        const x = rawX * wEnv;
        // 经典百合喇叭外展 + 瓣尖轻柔反卷 + 中肋微凹
        const y = t * 0.118 + Math.sin(t * Math.PI * 0.85) * 0.024;
        const z = t * t * 0.082 + Math.pow(Math.max(0, t - 0.5), 2) * 0.055 - (u * u) * 0.009 * wEnv;
        p.setXYZ(i, x, y, z);
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
      return tracker.geo(g);
    })();

    const lilyBudGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.016, 0.018),
      new THREE.Vector2(0.025, 0.048),
      new THREE.Vector2(0.020, 0.084),
      new THREE.Vector2(0.008, 0.106),
      new THREE.Vector2(0.001, 0.114),
    ], 12));
    const stamenAntherGeo = tracker.geo(new THREE.SphereGeometry(0.0085, 8, 6));
    const stamenFilamentGeo = tracker.geo(new THREE.CylinderGeometry(0.0022, 0.0026, 0.092, 6));

    const planterLeafRichMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2c644d,
      roughness: 0.56,
      metalness: 0.03,
      side: THREE.DoubleSide,
    }));
    const planterLeafSageMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x5c8e7d,
      roughness: 0.52,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }));
    const frostLilyWhiteMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xf9fcff,
      emissive: new THREE.Color(0xdbeeff),
      emissiveIntensity: 0.08,
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.25,
      side: THREE.DoubleSide,
    }));
    const frostLilyIceMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xd8ecff,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.10,
      roughness: 0.32,
      metalness: 0.03,
      clearcoat: 0.30,
      side: THREE.DoubleSide,
    }));
    const lilyPollenMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe6be62,
      emissive: new THREE.Color(0xd8a846),
      emissiveIntensity: 0.14,
      roughness: 0.45,
      metalness: 0.12,
    }));

    function buildFrostLilyBloom(useIceTint = false, scale = 1.0) {
      const bg = new THREE.Group();
      const outerMat = useIceTint ? frostLilyIceMat : frostLilyWhiteMat;
      const innerMat = useIceTint ? frostLilyWhiteMat : frostLilyIceMat;
      // 3 枚外轮反卷花瓣 + 3 枚内轮交错花瓣（6 瓣丰盈冰霜百合）
      for (let i = 0; i < 6; i++) {
        const isOuter = i < 3;
        const ang = ((i % 3) / 3) * Math.PI * 2 + (isOuter ? 0 : Math.PI / 3);
        const pet = new THREE.Mesh(frostLilyPetalGeo, isOuter ? outerMat : innerMat);
        pet.rotation.order = 'YXZ';
        pet.rotation.y = ang;
        pet.rotation.x = isOuter ? 0.30 : 0.16;
        pet.scale.setScalar(isOuter ? 1.04 : 0.94);
        bg.add(pet);
      }
      // 5 枚纤细暖金花蕊丝与花粉囊
      for (let s = 0; s < 5; s++) {
        const a = (s / 5) * Math.PI * 2;
        const st = new THREE.Group();
        st.rotation.y = a;
        st.rotation.x = 0.22;
        const fil = new THREE.Mesh(stamenFilamentGeo, mats.botanicalStem);
        fil.position.y = 0.048;
        const ant = new THREE.Mesh(stamenAntherGeo, lilyPollenMat);
        ant.scale.set(0.85, 1.45, 0.85);
        ant.position.y = 0.098;
        st.add(fil, ant);
        bg.add(st);
      }
      bg.scale.setScalar(scale);
      return bg;
    }

    // P0 彻底脱离玫瑰园拱门双科林斯门墩 (±1.56)：两侧百合花瓮精准外移至 ux=±2.35, z=+0.75（世界 x=-0.95 / +3.75, z=-2.57），右侧略收束叶冠严避三姐妹画架！
    [-2.35, 2.35].forEach((ux, ui) => {
      const uz = 0.75;
      const plinth = new THREE.Mesh(urnPlinthGeo, mats.carvedStoneAO);
      plinth.position.set(ux, 0.055, uz);
      const urn = new THREE.Mesh(mediciUrnGeo, mats.porcelainAO);
      urn.position.set(ux, 0.11, uz);
      // 16 道环绕钵腹的立体雕花瓷槽瓜棱（半径收至 0.242 紧密咬合钵壁且用 porcelainAO）
      for (let fi = 0; fi < 16; fi++) {
        const a = (fi / 16) * Math.PI * 2;
        const fl = new THREE.Mesh(urnFluteGeo, mats.porcelainAO);
        fl.position.set(ux + Math.cos(a) * 0.242, 0.495, uz + Math.sin(a) * 0.242);
        fl.rotation.y = -a;
        fl.rotation.z = -0.22;
        gg.add(fl);
      }
      const urnRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.308, 0.022, 10, 28)), mats.gold);
      urnRim.rotation.x = Math.PI * 0.5;
      urnRim.position.set(ux, 0.715, uz);
      const urnWaistGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.145, 0.014, 8, 22)), mats.antiqueGold);
      urnWaistGold.rotation.x = Math.PI * 0.5;
      urnWaistGold.position.set(ux, 0.30, uz);
      const soil = new THREE.Mesh(soilGeo, soilMat);
      soil.scale.set(1, 0.34, 1);
      soil.position.set(ux, 0.665, uz);
      gg.add(plinth, urn, urnRim, urnWaistGold, soil);

      const foliageRoot = new THREE.Group();
      foliageRoot.position.set(ux, 0.68, uz);

      // 双层自然舒展的柔和阔叶花环（右侧白瓷花瓮外展叶片紧凑收束，与 (4.05,-1.95) 三姐妹画架保持充裕空气净空）
      const leafSpread = ui === 1 ? 0.72 : 0.90;
      for (let l = 0; l < 8; l++) {
        const a = (l / 8) * Math.PI * 2 + ui * 0.32;
        const leaf = new THREE.Mesh(smoothBroadLeafGeo, l % 2 === 0 ? planterLeafRichMat : planterLeafSageMat);
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = a;
        leaf.rotation.x = 0.16 + (l % 3) * 0.05;
        leaf.scale.set(1.02 * leafSpread, (0.94 + (l % 2) * 0.10) * (ui === 1 ? 0.96 : 1.0), leafSpread);
        foliageRoot.add(leaf);
      }
      for (let l = 0; l < 5; l++) {
        const a = (l / 5) * Math.PI * 2 + 0.36 + ui * 0.45;
        const innerLeaf = new THREE.Mesh(smoothBroadLeafGeo, l % 2 === 0 ? planterLeafSageMat : planterLeafRichMat);
        innerLeaf.rotation.order = 'YXZ';
        innerLeaf.rotation.y = a;
        innerLeaf.rotation.x = -0.32;
        innerLeaf.scale.set(0.84 * leafSpread, 0.88, 0.84 * leafSpread);
        foliageRoot.add(innerLeaf);
      }

      // 6 支高低错落的弧形冰霜百合花枝 + 3 枚珠光含苞花蕾
      const stemSpread = ui === 1 ? 0.88 : 1.0;
      const lilyStems = [
        { dx: 0.0, dz: 0.02, h: 0.56, tiltX: 0.32, tiltZ: 0.04, ice: false, sc: 1.08 },
        { dx: -0.14, dz: 0.11, h: 0.44, tiltX: 0.58, tiltZ: 0.38, ice: true, sc: 0.96 },
        { dx: 0.15, dz: 0.10, h: 0.46, tiltX: 0.56, tiltZ: -0.36, ice: false, sc: 0.98 },
        { dx: -0.13, dz: -0.11, h: 0.48, tiltX: -0.42, tiltZ: 0.34, ice: false, sc: 0.92 },
        { dx: 0.12, dz: -0.12, h: 0.50, tiltX: -0.46, tiltZ: -0.30, ice: true, sc: 0.94 },
        { dx: 0.02, dz: 0.18, h: 0.38, tiltX: 0.72, tiltZ: -0.06, ice: true, sc: 0.90 },
      ];
      lilyStems.forEach((ls, li) => {
        const rot = ui * 0.42;
        const rx = (ls.dx * Math.cos(rot) - ls.dz * Math.sin(rot)) * stemSpread;
        const rz = (ls.dx * Math.sin(rot) + ls.dz * Math.cos(rot)) * stemSpread;
        const stemCurve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(rx * 0.18, 0.0, rz * 0.18),
          new THREE.Vector3(rx * 0.58, ls.h * 0.60, rz * 0.58),
          new THREE.Vector3(rx, ls.h, rz)
        );
        foliageRoot.add(new THREE.Mesh(
          tracker.geo(new THREE.TubeGeometry(stemCurve, 12, 0.0085, 7, false)),
          mats.botanicalStem
        ));
        const bloom = buildFrostLilyBloom(ls.ice, ls.sc);
        bloom.position.set(rx, ls.h, rz);
        bloom.rotation.set(ls.tiltX, li * 1.15 + ui * 0.7, ls.tiltZ);
        foliageRoot.add(bloom);

        // 每两支附带一枚珠光含苞花蕾
        if (li % 2 === 0) {
          const budCurve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(rx * 0.50, ls.h * 0.52, rz * 0.50),
            new THREE.Vector3(rx * 0.85, ls.h * 0.76, rz * 0.85),
            new THREE.Vector3(rx * 1.12, ls.h * 0.88, rz * 1.12)
          );
          foliageRoot.add(new THREE.Mesh(
            tracker.geo(new THREE.TubeGeometry(budCurve, 8, 0.0055, 6, false)),
            mats.botanicalStem
          ));
          const bud = new THREE.Mesh(lilyBudGeo, ls.ice ? frostLilyWhiteMat : frostLilyIceMat);
          bud.position.set(rx * 1.12, ls.h * 0.88, rz * 1.12);
          bud.rotation.set(ls.tiltX * 0.8, li * 0.9, ls.tiltZ * 0.8);
          foliageRoot.add(bud);
        }
      });

      gg.add(foliageRoot);
      fernSwayGroups.push({ group: foliageRoot, phase: ui * 1.9 });
    });

    group.add(gg);
  }

  // (7) chapel：中右 家族小礼拜堂（半敞开皇家蓝+鎏金雕花双开门 + 深蓝暖金石拱纵深圣坛 + stained_rose_sapphire 哥特三叶扇形窗花！）
  {
    const cg = new THREE.Group();
    cg.position.set(6.4, 0, -3.32);

    // 两侧哥特簇柱门框（起拱于 y = 2.95）
    [-1.16, 1.16].forEach((jx) => {
      cg.add(buildClusteredPier({
        x: jx,
        z: 0.1,
        height: 2.95,
        scale: 0.66,
        engagedWall: true,
        includeCap: true,
        ringFractions: [0.48],
      }));
    });

    // 深化礼拜堂圣坛纵深凹室（2.15m 深蓝暖金双拱纵深 + 两级祭坛台阶 + 多层圣烛暖晕，彻底告别过曝奶黄平墙！）
    const alcoveD = 2.15;
    const alcoveW = 2.22;
    const alcoveH = 3.08;
    const chapelFloor = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(alcoveW, alcoveD)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: chapelFloorMap ? 0x8ea2c2 : 0x5c6882,
        ...(chapelFloorMap ? { map: chapelFloorMap } : {}),
        normalMap: chapelFloorNorm || carvedStoneNorm,
        normalScale: new THREE.Vector2(chapelFloorNorm ? 0.72 : 0.28, chapelFloorNorm ? 0.72 : 0.28),
        ...(chapelFloorRough ? { roughnessMap: chapelFloorRough } : {}),
        emissive: new THREE.Color(0x52391c),
        emissiveIntensity: 0.08,
        roughness: chapelFloorRough ? 1.0 : 0.44,
        metalness: 0.04,
        envMapIntensity: 0.52,
      }))
    );
    chapelFloor.rotation.x = -Math.PI * 0.5;
    chapelFloor.position.set(0, 0.04, -alcoveD * 0.5 - 0.04);

    // 礼拜堂中轴皇家蓝金边圣坛短毯
    const chapelRunner = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.92, alcoveD - 0.22)),
      mats.royalBlueDeep
    );
    chapelRunner.rotation.x = -Math.PI * 0.5;
    chapelRunner.position.set(0, 0.048, -alcoveD * 0.5 - 0.04);

    // 深邃午夜蓝石砌背壁与侧壁（泛着克制的暖金烛光反射，凸显神圣纵深层次）
    const chapelBackMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x243456,
      normalMap: carvedStoneNorm,
      normalScale: new THREE.Vector2(0.38, 0.38),
      emissive: new THREE.Color(0x4d3318),
      emissiveIntensity: 0.18,
      roughness: 0.72,
      metalness: 0.06,
    }));
    const backWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(alcoveW, alcoveH)), chapelBackMat);
    backWall.position.set(0, alcoveH * 0.5, -alcoveD - 0.04);
    const sideWallGeo = tracker.geo(new THREE.PlaneGeometry(alcoveD, alcoveH));
    const leftWall = new THREE.Mesh(sideWallGeo, mats.chapelStoneWarm);
    leftWall.rotation.y = Math.PI * 0.5;
    leftWall.position.set(-alcoveW * 0.5, alcoveH * 0.5, -alcoveD * 0.5 - 0.04);
    const rightWall = new THREE.Mesh(sideWallGeo, mats.chapelStoneWarm);
    rightWall.rotation.y = -Math.PI * 0.5;
    rightWall.position.set(alcoveW * 0.5, alcoveH * 0.5, -alcoveD * 0.5 - 0.04);
    const ceilWall = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(alcoveW, alcoveD)), chapelBackMat);
    ceilWall.rotation.x = Math.PI * 0.5;
    ceilWall.position.set(0, alcoveH, -alcoveD * 0.5 - 0.04);
    cg.add(chapelFloor, chapelRunner, backWall, leftWall, rightWall, ceilWall);

    // 凹室内部两道深蓝暖金哥特石拱肋框（z = -0.62 与 -1.36，层层递进营造真实内殿纵深！）
    const innerArchMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x526485,
      normalMap: carvedStoneNorm,
      normalScale: new THREE.Vector2(0.30, 0.30),
      emissive: new THREE.Color(0x442f18),
      emissiveIntensity: 0.12,
      roughness: 0.60,
      metalness: 0.08,
    }));
    [-0.62, -1.36].forEach((az) => {
      const archRing = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.98, 0.075, 10, 28, Math.PI)),
        innerArchMat
      );
      archRing.position.set(0, 2.02, az);
      const archGold = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.91, 0.018, 8, 28, Math.PI)),
        mats.antiqueGold
      );
      archGold.position.set(0, 2.02, az + 0.03);
      [-0.98, 0.98].forEach((ax) => {
        const col = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.075, 0.085, 2.02, 10)), innerArchMat);
        col.position.set(ax, 1.01, az);
        const cap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.092, 0.018, 6, 12)), mats.antiqueGold);
        cap.rotation.x = Math.PI * 0.5;
        cap.position.set(ax, 2.00, az);
        cg.add(col, cap);
      });
      cg.add(archRing, archGold);
    });

    // 背墙内殿迷你蓝金圣窗微光浮雕（凸显深处视觉焦点）
    const apseLancet = new THREE.Mesh(
      tracker.geo(new THREE.PlaneGeometry(0.76, 1.38)),
      tracker.mat(new THREE.MeshStandardMaterial({
        color: 0x3b6cb7,
        emissive: new THREE.Color(0x4c7ad9),
        emissiveIntensity: 0.42,
        roughness: 0.28,
        metalness: 0.12,
      }))
    );
    apseLancet.position.set(0, 2.08, -alcoveD + 0.028);
    const apseFrame = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.84, 1.46, 0.04)), mats.antiqueGold);
    apseFrame.position.set(0, 2.08, -alcoveD);
    cg.add(apseFrame, apseLancet);

    // 两级圣坛石阶 + 凹室深处精致雪瓷白石小圣坛 + 皇家蓝金边祭坛桌布 + 鎏金圣十字
    const altarStep1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.96, 0.10, 0.92)), mats.porcelainTrim);
    altarStep1.position.set(0, 0.09, -1.62);
    const altarStep2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.64, 0.10, 0.68)), mats.porcelain);
    altarStep2.position.set(0, 0.19, -1.72);
    const altarBase = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.26, 0.84, 0.44)), mats.porcelain);
    altarBase.position.set(0, 0.64, -1.78);
    const altarCloth = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.30, 0.24, 0.48)), mats.royalBlueVelvet);
    altarCloth.position.set(0, 0.98, -1.78);
    const altarGoldTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.32, 0.032, 0.50)), mats.gold);
    altarGoldTrim.position.set(0, 0.86, -1.78);
    const altarCrossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.052, 0.52, 0.035)), mats.gold);
    altarCrossV.position.set(0, 1.38, -1.84);
    const altarCrossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.30, 0.052, 0.035)), mats.gold);
    altarCrossH.position.set(0, 1.46, -1.84);
    cg.add(altarStep1, altarStep2, altarBase, altarCloth, altarGoldTrim, altarCrossV, altarCrossH);

    // 圣坛两侧 6 支高低错落摇曳暖金圣烛 + 柔和双层烛台暖晕
    const candleGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffcf78,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    [-0.50, -0.34, -0.19, 0.19, 0.34, 0.50].forEach((cx, ci) => {
      const tier = ci === 2 || ci === 3 ? 2 : (ci === 1 || ci === 4 ? 1 : 0);
      const h = 0.22 + tier * 0.09;
      const cz = -1.70 - tier * 0.05;
      const stick = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.038, 0.16 + tier * 0.04, 10)), mats.gold);
      stick.position.set(cx, 1.16 + tier * 0.02, cz);
      const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.016, h, 8)), mats.creamWood);
      wax.position.set(cx, 1.24 + tier * 0.04 + h * 0.5, cz);
      const flame = new THREE.Mesh(
        tracker.geo(new THREE.ConeGeometry(0.022, 0.080, 6)),
        tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe08a }))
      );
      flame.position.set(cx, 1.27 + tier * 0.04 + h, cz);
      cellarFlameCones.push(flame);
      if (ci === 1 || ci === 4) {
        const cHalo = new THREE.Sprite(candleGlowMat);
        cHalo.position.set(cx, 1.32 + tier * 0.04 + h, cz + 0.04);
        cHalo.scale.set(0.85, 0.85, 1);
        cg.add(cHalo);
      }
      cg.add(stick, wax, flame);
    });

    // 克制温润的圣坛多层烛光暖晕（opacity 压至 0.26 凸显深邃立体纵深，绝不糊成一片过曝奶黄！）
    const chapelWarmGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffc66e,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    doorGlowMats.push({ mat: chapelWarmGlowMat, baseOp: 0.26 });
    const chapelGlowSp = new THREE.Sprite(chapelWarmGlowMat);
    chapelGlowSp.position.set(0, 1.48, -1.48);
    chapelGlowSp.scale.set(2.05, 2.25, 1);
    cg.add(chapelGlowSp);

    // 半敞开的皇家蓝 + 鎏金雕花双开门扇（±42° 优雅向圣坛内侧半敞开，既显华贵漆蓝金门又透出温暖烛光纵深！）
    [-1, 1].forEach((side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 1.02, 0.04, 0.0);
      pivot.rotation.y = -side * 0.72; // 向礼拜堂内侧半敞开 ~41°

      const dir = -side;
      const leafW = 1.00;
      const leafH = 2.90;
      const cx = dir * (leafW * 0.5);

      const leafPanel = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(leafW, leafH, 0.095)), mats.chapelBlueLacquer);
      leafPanel.position.set(cx, leafH * 0.5, 0);
      // 门缘鎏金压边条
      const edgeTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.028, leafH, 0.106)), mats.gold);
      edgeTrim.position.set(dir * (leafW - 0.014), leafH * 0.5, 0);
      pivot.add(leafPanel, edgeTrim);

      // 上下双层鎏金浮雕哥特嵌框（正反双面精致刻画，半敞开时双面皆华美）
      [2.05, 0.82].forEach((py, pi) => {
        const ph = pi === 0 ? 1.04 : 0.86;
        const pw = 0.66;
        const frameOuter = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw, ph, 0.118)), mats.gold);
        frameOuter.position.set(cx, py, 0);
        const frameInner = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(pw - 0.09, ph - 0.09, 0.124)), mats.chapelBlueLacquer);
        frameInner.position.set(cx, py, 0);
        const diamondBoss = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), mats.gold);
        diamondBoss.scale.set(0.85, 1.35, 0.55);
        diamondBoss.position.set(cx, py, 0.068);
        pivot.add(frameOuter, frameInner, diamondBoss);
      });

      // 鎏金门环拉手
      const handleBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.042, 0.048, 0.12, 10)), mats.gold);
      handleBase.rotation.x = Math.PI * 0.5;
      handleBase.position.set(dir * (leafW - 0.14), 1.32, 0);
      const handleRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.014, 8, 18)), mats.gold);
      handleRing.position.set(dir * (leafW - 0.14), 1.24, 0.066);
      pivot.add(handleBase, handleRing);

      cg.add(pivot);
    });

    const chapelThreshold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.65, 0.08, 0.52)), mats.carvedStone);
    chapelThreshold.position.set(0, 0.04, 0.14);
    const chapelTransom = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.38, 0.13, 0.24)), mats.carvedStone);
    chapelTransom.position.set(0, 2.96, 0.08);
    const chapelTransomGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.32, 0.028, 0.26)), mats.gold);
    chapelTransomGold.position.set(0, 2.89, 0.09);
    cg.add(chapelThreshold, chapelTransom, chapelTransomGold);

    // 家族小礼拜堂拱门门楣小扇窗：专属典雅柔蓝紫 stained_lancet_family_chapel，暗示门后礼拜堂并与主长廊极简窗妙笔呼应
    const chapelWindowTex = typeof worldTex?.artTexture === 'function'
      ? worldTex.artTexture('stained_lancet_family_chapel')
      : worldTex.stainedGlass('family_chapel');
    const chapelGlassMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: chapelWindowTex,
      emissiveMap: chapelWindowTex?.userData?.emissiveMap || chapelWindowTex,
      ...(chapelWindowTex?.userData?.normalMap ? { normalMap: chapelWindowTex.userData.normalMap, normalScale: new THREE.Vector2(0.50, 0.50) } : {}),
      emissive: new THREE.Color(0xc8deff),
      emissiveIntensity: 0.42,
      roughness: 0.20,
      metalness: 0.06,
    }));
    doorGlowMats.push({ mat: chapelGlassMat, baseEmissive: 0.42 });

    const ogiveOffsetX = 0.34;
    const ogiveGlassR = 1.38;
    const ogiveApexAng = Math.acos(ogiveOffsetX / ogiveGlassR);
    const ogiveApexH = Math.sin(ogiveApexAng) * ogiveGlassR;
    const ogiveShape = new THREE.Shape();
    ogiveShape.moveTo(-1.04, 0);
    for (let i = 1; i <= 24; i++) {
      const a = Math.PI - (i / 24) * ogiveApexAng;
      ogiveShape.lineTo(ogiveOffsetX + Math.cos(a) * ogiveGlassR, Math.sin(a) * ogiveGlassR);
    }
    for (let i = 1; i <= 24; i++) {
      const a = ogiveApexAng * (1 - i / 24);
      ogiveShape.lineTo(-ogiveOffsetX + Math.cos(a) * ogiveGlassR, Math.sin(a) * ogiveGlassR);
    }
    ogiveShape.closePath();

    const tympGeo = tracker.geo(new THREE.ShapeGeometry(ogiveShape, 24));
    // 将 stained_lancet_family_chapel 上半扇星冠雪莲尖拱精准映射至门楣尖窗
    const tPos = tympGeo.attributes.position;
    const tUv = tympGeo.attributes.uv;
    for (let i = 0; i < tPos.count; i++) {
      const lx = tPos.getX(i);
      const ly = tPos.getY(i);
      const u = Math.max(0.02, Math.min(0.98, 0.5 + lx / 2.24));
      const v = Math.max(0.46, Math.min(0.99, 0.48 + (ly / Math.max(0.5, ogiveApexH)) * 0.50));
      tUv.setXY(i, u, v);
    }
    tUv.needsUpdate = true;
    const tymp = new THREE.Mesh(tympGeo, chapelGlassMat);
    tymp.position.set(0, 2.95, 0.04);
    cg.add(tymp);

    // 纤细雪瓷哥特扇形与三叶石雕窗花（紧贴尖拱边缘优雅雕饰，完整展露中央圣蓝玫瑰彩玻！）
    [-1, 1].forEach((side) => {
      // 左右对称纤细哥特子拱肋（沿边缘弯向顶心形成三叶拱肩，绝不横穿玫瑰圆心）
      const subRibCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.98, 2.97, 0.072),
        new THREE.Vector3(side * 0.84, 3.36, 0.075),
        new THREE.Vector3(side * 0.54, 3.66, 0.075),
        new THREE.Vector3(side * 0.36, 3.96, 0.075),
        new THREE.Vector3(0, 2.95 + ogiveApexH - 0.06, 0.075),
      ]);
      const subRib = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subRibCurve, 20, 0.017, 8, false)), mats.carvedStone);
      const subGold = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(subRibCurve, 20, 0.008, 6, false)), mats.gold);
      subGold.position.z = 0.012;
      // 下沿对称扇形小尖拱花格
      const fanArch = new THREE.Mesh(
        tracker.geo(new THREE.TorusGeometry(0.24, 0.014, 8, 20, Math.PI)),
        mats.carvedStone
      );
      fanArch.position.set(side * 0.62, 2.97, 0.072);
      cg.add(subRib, subGold, fanArch);
    });

    // 三层高细分阶梯双弧尖拱石套（32 段顺滑曲线，已删除全部外弧黄豆金疙瘩！）
    [-1, 1].forEach((side) => {
      const innerCurve = makePointedArchHalfCurve(ogiveOffsetX, 1.44, 2.95, 0.09, side, 24);
      const goldCurve = makePointedArchHalfCurve(ogiveOffsetX, 1.49, 2.95, 0.125, side, 24);
      const mainCurve = makePointedArchHalfCurve(ogiveOffsetX, 1.56, 2.95, 0.14, side, 24);
      const hoodCurve = makePointedArchHalfCurve(ogiveOffsetX, 1.66, 2.95, 0.18, side, 24);
      cg.add(
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(innerCurve, 28, 0.056, 10, false)), mats.porcelainTrim),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(goldCurve, 28, 0.018, 8, false)), mats.gold),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(mainCurve, 28, 0.088, 10, false)), mats.carvedStone),
        new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(hoodCurve, 28, 0.04, 10, false)), mats.porcelainTrim)
      );
    });

    // 尖拱顶点雕刻拱心石与纤细鎏金冰晶十字顶饰（P0 下调 0.15m 彻底消除穿入腰檐线脚，纤雅坐落拱心石前方！）
    const apexY = 2.95 + Math.sqrt(1.56 * 1.56 - ogiveOffsetX * ogiveOffsetX);
    const apexKey = buildCarvedKeystone(0.62, false);
    apexKey.position.set(0, apexY - 0.04, 0.17);
    const crossV = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.048, 0.32, 0.048)), mats.gold);
    crossV.name = 'hallway_chapel_cross_v';
    crossV.position.set(0, apexY + 0.105, 0.21);
    const crossH = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.048, 0.048)), mats.gold);
    crossH.position.set(0, apexY + 0.155, 0.21);
    const crossOrb = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.046, 0)), mats.iceCrystal);
    crossOrb.position.set(0, apexY + 0.155, 0.235);
    cg.add(apexKey, crossV, crossH, crossOrb);

    group.add(cg);
  }

  // (8) dining：后墙东1 红木鎏金宴会餐厅双门
  buildCarvedDoor({
    x: 11.4, z: -3.32, width: 2.25, height: 3.25,
    panelMat: mats.mahogany, frameMat: mats.porcelainTrim, accentMat: mats.gold,
    glowColor: 0xf59e0b,
    specialDecor(dg) {
      const garland = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.32, 0.045, 8, 20, Math.PI)), mats.gold);
      garland.rotation.z = Math.PI;
      garland.position.set(0, 3.52, 0.16);
      dg.add(garland);
    },
  });

  // (9) training：后墙东2 白石武场拱廊门
  buildCarvedDoor({
    x: 16.0, z: -3.32, width: 2.15, height: 3.05,
    panelMat: mats.walnut, frameMat: mats.porcelain, accentMat: mats.silverArmor,
    arched: true, glowColor: 0xf87171,
    specialDecor(dg) {
      const swordGeo = tracker.geo(new THREE.BoxGeometry(0.06, 1.15, 0.03));
      const s1 = new THREE.Mesh(swordGeo, mats.silverArmor);
      s1.position.set(0, 3.65, 0.18);
      s1.rotation.z = 0.72;
      const s2 = s1.clone();
      s2.rotation.z = -0.72;
      const shield = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.24, 0.18, 0.08, 6)), mats.crimsonVelvet);
      shield.rotation.x = Math.PI * 0.5;
      shield.position.set(0, 3.65, 0.21);
      dg.add(s1, s2, shield);
    },
  });

  // (10) kitchen：东端后廊 暖铜圆拱厨房门
  buildCarvedDoor({
    x: 20.2, z: -3.32, width: 1.98, height: 2.95,
    panelMat: mats.walnut, frameMat: mats.porcelainTrim, accentMat: mats.copper,
    arched: true, glowColor: 0xfb923c,
    specialDecor(dg) {
      // 暖铜铆钉横向加固带
      [0.85, 2.05].forEach((by) => {
        const band = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.12, 0.04)), mats.copper);
        band.position.set(0, by, 0.08);
        dg.add(band);
      });
    },
  });

  // (11) cellar：东端前侧 铁艺拱门与下行地下酒窖石阶（嵌入东端墙，朝向 -X）
  {
    const clg = new THREE.Group();
    clg.position.set(25.44, 0, 1.1);
    clg.rotation.y = -Math.PI * 0.5;

    // 幽深下行酒窖暗腔背景
    const recessMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x101428,
      emissive: new THREE.Color(0x1e1b4b),
      emissiveIntensity: 0.75,
      roughness: 0.9,
    }));
    const recess = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(2.1, 3.1, 0.12)), recessMat);
    recess.position.set(0, 1.55, -0.18);
    clg.add(recess);

    // 5 级可见下行地下石阶 + 侧扶手
    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.86 - s * 0.06, 0.16, 0.34)), mats.darkSlate);
      step.position.set(0, 0.08 - s * 0.08, 0.65 - s * 0.19);
      clg.add(step);
    }
    [-0.95, 0.95].forEach((rx) => {
      const post = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 8)), mats.wroughtIron);
      post.position.set(rx, 0.46, 0.72);
      const rail = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.06, 0.06, 0.95)), mats.wroughtIron);
      rail.position.set(rx, 0.79, 0.28);
      rail.rotation.x = -0.28;
      clg.add(post, rail);
    });

    // 哥特簇柱石砌圆拱框与阶梯双层拱券 + 锻铁栅栏拱门
    [-1.12, 1.12].forEach((jx) => {
      clg.add(buildClusteredPier({
        x: jx,
        z: 0.08,
        height: 2.75,
        scale: 0.64,
        engagedWall: true,
        includeCap: true,
        ringFractions: [0.5],
      }));
    });
    clg.add(buildSteppedRoundArchivolt({
      radius: 1.12,
      springY: 2.75,
      z: 0.08,
      outerOrder: true,
      withCrockets: false,
      keystoneScale: 0.74,
    }));

    // 铁艺栏杆竖条与横闩
    for (let bx = -0.82; bx <= 0.82; bx += 0.27) {
      const bar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, 2.85, 6)), mats.wroughtIron);
      bar.position.set(bx, 1.48, 0.05);
      clg.add(bar);
    }
    const lockPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.9, 0.1, 0.06)), mats.wroughtIron);
    lockPlate.position.set(0, 1.35, 0.06);
    clg.add(lockPlate);

    // 酒窖入口壁挂火把与摇曳火苗（配贴紧东端墙 z=-0.11 的锻铁壁座与水平托臂抱箍，零浮空！）
    const torchPlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.34, 0.06)), mats.wroughtIron);
    torchPlate.position.set(-1.35, 2.08, -0.09);
    const torchArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.024, 0.22, 8)), mats.wroughtIron);
    torchArm.rotation.x = Math.PI * 0.5;
    torchArm.position.set(-1.35, 2.08, 0.01);
    const torchCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.052, 0.014, 8, 14)), mats.wroughtIron);
    torchCollar.rotation.x = Math.PI * 0.5;
    torchCollar.position.set(-1.35, 2.08, 0.11);
    const torchBracket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.04, 0.06, 0.42, 6)), mats.wroughtIron);
    torchBracket.position.set(-1.35, 2.16, 0.11);
    torchBracket.rotation.x = 0.3;
    const flameMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffa94d }));
    const flame = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.08, 0.24, 6)), flameMat);
    flame.position.set(-1.35, 2.47, 0.17);
    cellarFlameCones.push(flame);
    clg.add(torchPlate, torchArm, torchCollar, torchBracket, flame);

    group.add(clg);
  }

  // =========================================================================
  // 阶段二 · 再精细化 (Refine)：彩绘高窗、6 幅祖先肖像、4 尊骑士、5 盏吊灯、挂旗与家具
  // =========================================================================

  // 1. 5 扇极简贵族冰晶菱格铅条高窗（全部统一 stained_lancet_manor_minimal + 压花法线与暗铅自发光，清爽通透绝不喧宾夺主！）
  const gothicWindows = [];
  const windowSpecs = [
    { x: -18.2, y: 6.7, w: 2.4, h: 3.2, artKey: 'stained_lancet_manor_minimal', theme: 'minimal', az: 0.18 },
    { x: -8.6, y: 6.7, w: 2.5, h: 3.2, artKey: 'stained_lancet_manor_minimal', theme: 'minimal', az: 0.12 },
    { x: 1.4, y: 7.40, w: 2.9, h: 2.92, artKey: 'stained_lancet_manor_minimal', theme: 'minimal', az: 0.0 },
    { x: 11.4, y: 6.7, w: 2.5, h: 3.2, artKey: 'stained_lancet_manor_minimal', theme: 'minimal', az: -0.14 },
    { x: 19.6, y: 6.7, w: 2.35, h: 3.2, artKey: 'stained_lancet_manor_minimal', theme: 'minimal', az: -0.2 },
  ];

  function buildTwinLancetClerestory(ws) {
    const wg = new THREE.Group();
    wg.position.set(ws.x, ws.y, -3.32);
    const isCenterWin = Math.abs(ws.x - 1.4) < 0.5;
    const centerEmScale = isCenterWin ? 0.86 : 1.0;

    const glassTex = typeof worldTex?.artTexture === 'function'
      ? worldTex.artTexture(ws.artKey)
      : worldTex.stainedGlass('manor_minimal');
    const glassMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: isCenterWin ? 0xeef6fe : 0xf4faff,
      map: glassTex,
      emissiveMap: glassTex?.userData?.emissiveMap || glassTex,
      ...(glassTex?.userData?.normalMap ? { normalMap: glassTex.userData.normalMap, normalScale: new THREE.Vector2(0.46, 0.46) } : {}),
      emissive: new THREE.Color(0xdcf0ff),
      emissiveIntensity: isCenterWin ? 0.32 : 0.37,
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.35,
      transparent: true,
      opacity: 0.94,
      alphaTest: 0.04,
      side: THREE.DoubleSide,
    }));

    // 轻盈清透的铅条玻璃表面斜向高光折射光泽膜（零 transmission，凸显清晰窗玻日光反光，中上高窗进一步抑爆！）
    const glassSheenMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6f4ff,
      emissive: new THREE.Color(0xcce8ff),
      emissiveIntensity: isCenterWin ? 0.10 : 0.14,
      roughness: 0.05,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: isCenterWin ? 0.085 : 0.11,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));

    // 2 扇比例精准匹配极简菱格压花铅条玻璃的双联细长尖窗
    const mullionW = 0.10;
    const lancetW = (ws.w - mullionW) * 0.5;
    const lancetH = ws.h;
    const halfH = lancetH * 0.5;
    const subSpringY = halfH - lancetW * 0.62;

    const lancetShape = new THREE.Shape();
    lancetShape.moveTo(-lancetW * 0.5, -halfH);
    lancetShape.lineTo(lancetW * 0.5, -halfH);
    lancetShape.lineTo(lancetW * 0.5, subSpringY);
    lancetShape.quadraticCurveTo(lancetW * 0.5, halfH - 0.14, 0, halfH);
    lancetShape.quadraticCurveTo(-lancetW * 0.5, halfH - 0.14, -lancetW * 0.5, subSpringY);
    lancetShape.closePath();

    const lancetGeo = tracker.geo(new THREE.ShapeGeometry(lancetShape, 24));
    const lPos = lancetGeo.attributes.position;
    const lUv = lancetGeo.attributes.uv;
    for (let i = 0; i < lPos.count; i++) {
      lUv.setXY(i, (lPos.getX(i) + lancetW * 0.5) / lancetW, (lPos.getY(i) + halfH) / lancetH);
    }
    lUv.needsUpdate = true;

    // 实心雕石尖拱拱肩三角填块（精准挖出双尖拱洞口，100% 封死矩形窗洞顶角缝隙，零窗框漏光！）
    const spandrelShape = new THREE.Shape();
    const spHalfW = ws.w * 0.5 + 0.06;
    spandrelShape.moveTo(-spHalfW, subSpringY - 0.04);
    spandrelShape.lineTo(spHalfW, subSpringY - 0.04);
    spandrelShape.lineTo(spHalfW, halfH + 0.08);
    spandrelShape.lineTo(-spHalfW, halfH + 0.08);
    spandrelShape.closePath();
    [-1, 1].forEach((side) => {
      const lx = side * (lancetW * 0.5 + mullionW * 0.5);
      const lHole = new THREE.Path();
      lHole.moveTo(lx - lancetW * 0.5, subSpringY - 0.04);
      lHole.lineTo(lx - lancetW * 0.5, subSpringY);
      lHole.quadraticCurveTo(lx - lancetW * 0.5, halfH - 0.14, lx, halfH);
      lHole.quadraticCurveTo(lx + lancetW * 0.5, halfH - 0.14, lx + lancetW * 0.5, subSpringY);
      lHole.lineTo(lx + lancetW * 0.5, subSpringY - 0.04);
      lHole.closePath();
      spandrelShape.holes.push(lHole);
    });
    const spandrelGeo = tracker.geo(bakeStoneAO(new THREE.ExtrudeGeometry(spandrelShape, {
      depth: 0.16,
      bevelEnabled: false,
      curveSegments: 24,
    }), { bottomBand: 0.25, bottomStrength: 0.12, downwardStrength: 0.14, maxDarken: 0.20 }));
    const spandrelMesh = new THREE.Mesh(spandrelGeo, mats.carvedStoneAO);
    spandrelMesh.position.set(0, 0, -0.14);
    wg.add(spandrelMesh);

    [-1, 1].forEach((side) => {
      const lx = side * (lancetW * 0.5 + mullionW * 0.5);
      const pane = new THREE.Mesh(lancetGeo, glassMat);
      pane.name = 'hallway_gothic_lancet_pane';
      pane.position.set(lx, 0, -0.024);
      wg.add(pane);

      const sheenPane = new THREE.Mesh(lancetGeo, glassSheenMat);
      sheenPane.position.set(lx, 0, -0.008);
      wg.add(sheenPane);

      // 每扇细长尖窗贴边石框细肋与水平铅条细横棂
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx - lancetW * 0.5, subSpringY, 0.025),
        new THREE.Vector3(lx - lancetW * 0.36, halfH - 0.24, 0.025),
        new THREE.Vector3(lx, halfH, 0.025),
        new THREE.Vector3(lx + lancetW * 0.36, halfH - 0.24, 0.025),
        new THREE.Vector3(lx + lancetW * 0.5, subSpringY, 0.025),
      ]);
      wg.add(new THREE.Mesh(
        tracker.geo(bakeStoneAO(new THREE.TubeGeometry(archCurve, 24, 0.028, 8, false), { downwardStrength: 0.16, maxDarken: 0.20 })),
        mats.carvedStoneAO
      ));
      [-0.45, 0.25].forEach((ty) => {
        const trans = new THREE.Mesh(createBeveledSlabGeo(lancetW, 0.028, 0.04, 0.005, 2), mats.carvedStoneAO);
        trans.position.set(lx, ty, 0.02);
        wg.add(trans);
      });
    });

    // 中央雪瓷石砌细中柱（Mullion）+ 四周倒角石窗框与雕花窗台（全接柔和垂直腔体 AO）
    const centerMullion = new THREE.Mesh(createBeveledSlabGeo(mullionW, lancetH + 0.08, 0.18, 0.014, 2), mats.carvedStoneAO);
    centerMullion.position.set(0, 0, 0.01);
    const centerGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.018, lancetH, 0.195)), mats.antiqueGold);
    centerGold.position.set(0, 0, 0.012);
    const jambGeo = createBeveledSlabGeo(0.18, lancetH + 0.12, 0.24, 0.018, 3);
    const leftJamb = new THREE.Mesh(jambGeo, mats.porcelainTrimAO);
    leftJamb.position.set(-ws.w * 0.5 - 0.055, 0, 0.02);
    const rightJamb = new THREE.Mesh(jambGeo, mats.porcelainTrimAO);
    rightJamb.position.set(ws.w * 0.5 + 0.055, 0, 0.02);
    const sill = new THREE.Mesh(createBeveledSlabGeo(ws.w + 0.44, 0.14, 0.30, 0.020, 3), mats.porcelainTrimAO);
    sill.position.set(0, -halfH - 0.07, 0.06);
    const sillGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ws.w + 0.46, 0.020, 0.31)), mats.gold);
    sillGold.position.set(0, -halfH - 0.15, 0.07);
    const topLintel = new THREE.Mesh(createBeveledSlabGeo(ws.w + 0.40, 0.16, 0.26, 0.020, 3), mats.carvedStoneAO);
    topLintel.position.set(0, halfH + 0.08, 0.04);
    wg.add(centerMullion, centerGold, leftJamb, rightJamb, sill, sillGold, topLintel);

    // 柔和清透的极简晨光体积斜射光束（避免过曝糊白）
    let shaftHandle = null;
    if (typeof H.createVolumetricShaft === 'function') {
      shaftHandle = H.createVolumetricShaft(tracker, {
        topR: ws.w * 0.42,
        botR: ws.w * 0.92,
        height: ws.h * 1.9,
        color: 0xd8ecff,
        opacity: 0.11,
        tintWeight: 0.12,
      });
      shaftHandle.mesh.position.set(Math.sin(ws.az) * 2.4, -ws.h * 0.36, ws.h * 0.58);
      shaftHandle.mesh.rotation.set(0.52, 0, ws.az);
      wg.add(shaftHandle.mesh);
    }

    return {
      group: wg,
      glassMat,
      glassSheenMat,
      shaft: shaftHandle,
      isCenter: isCenterWin,
      centerEmScale,
      update(elapsed, env) {
        const e = env || {};
        const sun = e.sunFactor || 0;
        const dusk = e.duskFactor || 0;
        const night = e.nightFactor || 0;
        const flash = e.lightningFlash || 0;
        glassMat.emissiveIntensity = Math.min(0.49, (0.33 + sun * 0.10 + dusk * 0.04 - night * 0.09 + flash * 0.12) * centerEmScale);
        glassSheenMat.opacity = Math.min(0.16, (0.08 + sun * 0.05 + dusk * 0.02 - night * 0.03 + flash * 0.05) * (isCenterWin ? 0.78 : 1.0));
        if (shaftHandle) {
          shaftHandle.update(elapsed, e);
        }
      },
    };
  }

  windowSpecs.forEach((ws) => {
    const gw = buildTwinLancetClerestory(ws);
    group.add(gw.group);
    gothicWindows.push({ handle: gw, theme: ws.theme, artKey: ws.artKey, isCenter: gw.isCenter, centerEmScale: gw.centerEmScale });
  });

  // 2. 6 幅历代维斯特利亚公爵巴洛克多层镀金雕框油画肖像 + 双曲臂黄铜射灯 + 细颈青花雪瓷玫瑰铃兰边桌（零文字牌匾）
  const portraits = [];
  const portraitXs = [-21.4, -11.1, -6.1, -1.1, 8.9, 13.7];
  const portraitSpotLight = new THREE.PointLight(0xffdc8c, 0.0, 9.5, 1.5);
  portraitSpotLight.position.set(-11.1, 3.8, -1.9);
  group.add(portraitSpotLight);

  // 共享巴洛克雕花画框卷草与顶徽几何体
  const frameScrollGeo = tracker.geo(new THREE.TorusGeometry(0.088, 0.022, 7, 14, Math.PI * 1.3));
  const frameRosetteGeo = tracker.geo(new THREE.OctahedronGeometry(0.068, 1));
  const framePedimentShellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.16, 0.02),
    new THREE.Vector2(0.12, 0.08),
    new THREE.Vector2(0.06, 0.14),
    new THREE.Vector2(0.001, 0.18),
  ], 10));
  const lampNeckCurveL = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.18, 0.96, 0.04),
    new THREE.Vector3(-0.18, 1.2, 0.18),
    new THREE.Vector3(-0.16, 1.12, 0.36)
  );
  const lampNeckCurveR = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0.18, 0.96, 0.04),
    new THREE.Vector3(0.18, 1.2, 0.18),
    new THREE.Vector3(0.16, 1.12, 0.36)
  );
  const lampNeckGeoL = tracker.geo(new THREE.TubeGeometry(lampNeckCurveL, 10, 0.016, 6, false));
  const lampNeckGeoR = tracker.geo(new THREE.TubeGeometry(lampNeckCurveR, 10, 0.016, 6, false));

  // 共享边桌车削桌腿、细颈雪瓷青花瓶、多瓣玫瑰与铃兰花束几何体（彻底淘汰十二面体泥球！）
  const consoleLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.04),
    new THREE.Vector2(0.026, 0.1),
    new THREE.Vector2(0.032, 0.44),
    new THREE.Vector2(0.044, 0.68),
    new THREE.Vector2(0.03, 0.76),
    new THREE.Vector2(0.048, 0.84),
    new THREE.Vector2(0.048, 0.88),
    new THREE.Vector2(0.001, 0.88),
  ], 12));

  const slenderVaseGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.076, 0.022),
    new THREE.Vector2(0.056, 0.048),
    new THREE.Vector2(0.095, 0.105),
    new THREE.Vector2(0.122, 0.175),
    new THREE.Vector2(0.106, 0.24),
    new THREE.Vector2(0.056, 0.285),
    new THREE.Vector2(0.04, 0.335),
    new THREE.Vector2(0.046, 0.385),
    new THREE.Vector2(0.068, 0.415),
    new THREE.Vector2(0.058, 0.42),
    new THREE.Vector2(0.036, 0.385),
  ], 20));

  // 玫瑰弯瓣与铃兰垂钟几何体
  const rosePetalGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.034, 0.018, 0.028, 0.052);
    s.quadraticCurveTo(0, 0.068, -0.028, 0.052);
    s.quadraticCurveTo(-0.034, 0.018, 0, 0);
    s.closePath();
    return tracker.geo(new THREE.ShapeGeometry(s, 5));
  })();
  const roseLeafGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.026, 0.035, 0.014, 0.082);
    s.quadraticCurveTo(0, 0.105, -0.014, 0.082);
    s.quadraticCurveTo(-0.026, 0.035, 0, 0);
    s.closePath();
    return tracker.geo(new THREE.ShapeGeometry(s, 4));
  })();
  const lilyBellGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.034),
    new THREE.Vector2(0.014, 0.028),
    new THREE.Vector2(0.02, 0.012),
    new THREE.Vector2(0.024, 0.0),
  ], 8));

  // 构建多瓣蓝白玫瑰单朵（三层卷曲花瓣旋绕）
  function buildRoseBloom(petalMat, scale = 1.0) {
    const rg = new THREE.Group();
    const layers = [
      { count: 4, r: 0.009, y: 0.012, tilt: 0.36, sc: 0.56 },
      { count: 5, r: 0.019, y: 0.006, tilt: 0.68, sc: 0.8 },
      { count: 6, r: 0.027, y: 0.0, tilt: 1.04, sc: 1.0 },
    ];
    layers.forEach((ly, li) => {
      for (let i = 0; i < ly.count; i++) {
        const a = (i / ly.count) * Math.PI * 2 + li * 0.62;
        const p = new THREE.Mesh(rosePetalGeo, petalMat);
        p.position.set(Math.cos(a) * ly.r, ly.y, Math.sin(a) * ly.r);
        p.rotation.order = 'YXZ';
        p.rotation.y = -a + Math.PI * 0.5;
        p.rotation.x = ly.tilt;
        p.scale.setScalar(ly.sc);
        rg.add(p);
      }
    });
    rg.scale.setScalar(scale);
    return rg;
  }

  // 桌面器物接触阴影贴图（青花瓷瓶/下层宝瓶/银托盘/烛台稳固压地）
  const tabletopAoTex = (() => {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 96, 96);
    const rg = g.createRadialGradient(48, 48, 4, 48, 48, 46);
    rg.addColorStop(0.0, 'rgba(10, 12, 22, 0.88)');
    rg.addColorStop(0.42, 'rgba(10, 12, 22, 0.52)');
    rg.addColorStop(0.76, 'rgba(10, 12, 22, 0.14)');
    rg.addColorStop(1.0, 'rgba(10, 12, 22, 0.0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 96, 96);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  })();
  const tabletopAoUnitGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  tabletopAoUnitGeo.rotateX(-Math.PI * 0.5);
  function makeTabletopAo(w, d, opacity = 0.34, y = 0.004) {
    if (!tabletopAoTex) return null;
    const m = new THREE.Mesh(
      tabletopAoUnitGeo,
      tracker.mat(new THREE.MeshBasicMaterial({
        map: tabletopAoTex,
        transparent: true,
        opacity,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }))
    );
    m.scale.set(w, 1, d);
    m.position.y = y;
    m.renderOrder = 4;
    return m;
  }

  // 构建细颈雪瓷青花瓶 + 弧形花枝 + 多瓣蓝白玫瑰/铃兰花束 + 底足接触 AO
  function buildPorcelainBouquetVase(seedIdx = 0) {
    const vg = new THREE.Group();
    const vaseBody = new THREE.Mesh(slenderVaseGeo, mats.porcelainVase);
    const lipGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.008, 6, 18)), mats.gold);
    lipGold.rotation.x = Math.PI * 0.5;
    lipGold.position.y = 0.415;
    const footGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.008, 6, 18)), mats.antiqueGold);
    footGold.rotation.x = Math.PI * 0.5;
    footGold.position.y = 0.012;
    const vaseAo = makeTabletopAo(0.24, 0.24, 0.34, 0.004);
    if (vaseAo) vg.add(vaseAo);
    vg.add(vaseBody, lipGold, footGold);

    // 4 枝多瓣蓝白玫瑰弧形花枝
    const roseSpecs = [
      { dx: 0.0, dz: 0.01, h: 0.62, tiltX: 0.14, tiltZ: -0.08, mat: mats.roseWhite, sc: 1.05 },
      { dx: -0.095, dz: 0.045, h: 0.56, tiltX: 0.36, tiltZ: 0.42, mat: mats.roseIce, sc: 0.94 },
      { dx: 0.09, dz: 0.055, h: 0.54, tiltX: 0.4, tiltZ: -0.38, mat: mats.roseWhite, sc: 0.9 },
      { dx: 0.03, dz: -0.08, h: 0.58, tiltX: -0.34, tiltZ: -0.18, mat: mats.roseRoyal, sc: 0.84 },
    ];
    roseSpecs.forEach((rs, ri) => {
      const angOff = seedIdx * 0.55;
      const rx = rs.dx * Math.cos(angOff) - rs.dz * Math.sin(angOff);
      const rz = rs.dx * Math.sin(angOff) + rs.dz * Math.cos(angOff);
      const stemCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.35, 0),
        new THREE.Vector3(rx * 0.45, 0.49, rz * 0.45),
        new THREE.Vector3(rx, rs.h, rz)
      );
      const stem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 8, 0.0055, 5, false)), mats.botanicalStem);
      vg.add(stem);

      const bloom = buildRoseBloom(rs.mat, rs.sc);
      bloom.position.set(rx, rs.h, rz);
      bloom.rotation.set(rs.tiltX, ri * 1.1, rs.tiltZ);
      vg.add(bloom);

      // 每枝玫瑰中段配一对自然斜展绿叶
      const midPt = stemCurve.getPoint(0.55);
      [-1, 1].forEach((side) => {
        const lf = new THREE.Mesh(roseLeafGeo, side > 0 ? mats.fernDark : mats.fernSilver);
        lf.position.copy(midPt);
        lf.rotation.set(0.75, ri * 1.3 + side * 0.9, side * 0.45);
        vg.add(lf);
      });
    });

    // 3 枝轻盈弧垂铃兰花穗（细弧枝 + 4 颗珍珠白倒垂铃铛小花）
    for (let l = 0; l < 3; l++) {
      const a = (l / 3) * Math.PI * 2 + 0.5 + seedIdx * 0.4;
      const sx = Math.cos(a) * 0.145;
      const sz = Math.sin(a) * 0.145;
      const sprayCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.36, 0),
        new THREE.Vector3(sx * 0.55, 0.64, sz * 0.55),
        new THREE.Vector3(sx, 0.5, sz)
      );
      const sprayStem = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sprayCurve, 8, 0.004, 4, false)), mats.botanicalStem);
      vg.add(sprayStem);
      [0.48, 0.64, 0.8, 0.95].forEach((t, bi) => {
        const pt = sprayCurve.getPoint(t);
        const bell = new THREE.Mesh(lilyBellGeo, mats.lilyPearl);
        bell.position.set(pt.x, pt.y - 0.032, pt.z);
        bell.scale.setScalar(1.0 - bi * 0.12);
        vg.add(bell);
      });
    }
    return vg;
  }

  const portraitNames = [
    '初代维斯特利亚公爵',
    '初代公爵夫人',
    '二代维斯特利亚公爵',
    '二代公爵夫人',
    '当代公爵夫人 · 索菲亚·维斯特利亚',
    '当代公爵 · 克劳德·维斯特利亚',
  ];
  // 严格与 6 张油画资产性别/年龄一一对应：#5 挂 portrait_duke_6（母公爵夫人索菲亚），#6 挂 portrait_duke_5（父公爵克劳德）
  const portraitArtKeys = [
    'portrait_duke_1',
    'portrait_duke_2',
    'portrait_duke_3',
    'portrait_duke_4',
    'portrait_duke_6',
    'portrait_duke_5',
  ];

  // 纤细天鹅颈黄铜美术馆画灯弧臂（彻底替代粗大“热狗肠”圆柱灯管！）
  const fineLampNeckL = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 1.00, 0.04),
    new THREE.Vector3(-0.14, 1.18, 0.14),
    new THREE.Vector3(-0.12, 1.16, 0.30),
  ]), 14, 0.0085, 8, false));
  const fineLampNeckR = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.14, 1.00, 0.04),
    new THREE.Vector3(0.14, 1.18, 0.14),
    new THREE.Vector3(0.12, 1.16, 0.30),
  ]), 14, 0.0085, 8, false));

  const sideCandleGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0xffc462,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  doorGlowMats.push({ mat: sideCandleGlowMat, baseOp: 0.38 });

  // 共享倒角大理石桌面、车旋腿与下层隔板几何（5 张历代公爵肖像下巴洛克雕花玄关桌，台高精修 0.84m！）
  const baroqueConsoleTopGeo = (() => {
    const hw = 0.62, hd = 0.24;
    const sh = new THREE.Shape();
    sh.moveTo(-hw + 0.06, -hd);
    sh.lineTo(hw - 0.06, -hd);
    sh.quadraticCurveTo(hw, -hd, hw, -hd + 0.06);
    sh.lineTo(hw, hd - 0.06);
    sh.quadraticCurveTo(hw, hd, hw - 0.06, hd);
    sh.quadraticCurveTo(0, hd + 0.045, -hw + 0.06, hd);
    sh.quadraticCurveTo(-hw, hd, -hw, hd - 0.06);
    sh.lineTo(-hw, -hd + 0.06);
    sh.quadraticCurveTo(-hw, -hd, -hw + 0.06, -hd);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.014,
      bevelSegments: 3,
      curveSegments: 16,
    });
    g.rotateX(Math.PI * 0.5);
    return tracker.geo(g);
  })();
  const baroqueConsoleShelfGeo = (() => {
    const hw = 0.54, hd = 0.19;
    const sh = new THREE.Shape();
    sh.moveTo(-hw + 0.04, -hd);
    sh.lineTo(hw - 0.04, -hd);
    sh.quadraticCurveTo(hw, -hd, hw, -hd + 0.04);
    sh.lineTo(hw, hd - 0.04);
    sh.quadraticCurveTo(hw, hd, hw - 0.04, hd);
    sh.quadraticCurveTo(0, hd + 0.03, -hw + 0.04, hd);
    sh.quadraticCurveTo(-hw, hd, -hw, hd - 0.04);
    sh.lineTo(-hw, -hd + 0.04);
    sh.quadraticCurveTo(-hw, -hd, -hw + 0.04, -hd);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.010,
      bevelSegments: 2,
      curveSegments: 14,
    });
    g.rotateX(Math.PI * 0.5);
    return tracker.geo(g);
  })();
  const baroqueConsoleLegGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.024, 0.0),
    new THREE.Vector2(0.028, 0.035),
    new THREE.Vector2(0.018, 0.08),
    new THREE.Vector2(0.022, 0.22),
    new THREE.Vector2(0.034, 0.255),
    new THREE.Vector2(0.024, 0.29),
    new THREE.Vector2(0.032, 0.54),
    new THREE.Vector2(0.044, 0.62),
    new THREE.Vector2(0.034, 0.68),
    new THREE.Vector2(0.042, 0.72),
  ], 18));
  const baroqueLegFootGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.026, 0.0),
    new THREE.Vector2(0.030, 0.036),
    new THREE.Vector2(0.020, 0.078),
  ], 14));

  // 墙面巴洛克画框羽化落墙投影贴图（使 6 幅历代公爵油画牢牢贴合 z=-3.41 锦缎墙面，立体无浮空！）
  const portraitWallShadowMat = (() => {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    const gx = g.createLinearGradient(0, 0, 128, 0);
    gx.addColorStop(0.0, 'rgba(10, 14, 28, 0.0)');
    gx.addColorStop(0.12, 'rgba(10, 14, 28, 0.72)');
    gx.addColorStop(0.5, 'rgba(10, 14, 28, 0.92)');
    gx.addColorStop(0.88, 'rgba(10, 14, 28, 0.72)');
    gx.addColorStop(1.0, 'rgba(10, 14, 28, 0.0)');
    g.fillStyle = gx;
    g.fillRect(0, 0, 128, 128);
    g.globalCompositeOperation = 'destination-in';
    const gy = g.createLinearGradient(0, 0, 0, 128);
    gy.addColorStop(0.0, 'rgba(0, 0, 0, 0.0)');
    gy.addColorStop(0.10, 'rgba(0, 0, 0, 0.76)');
    gy.addColorStop(0.5, 'rgba(0, 0, 0, 1.0)');
    gy.addColorStop(0.90, 'rgba(0, 0, 0, 0.76)');
    gy.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    g.fillStyle = gy;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.mat(new THREE.MeshBasicMaterial({
      map: tracker.tex(tex),
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
  })();

  portraitXs.forEach((px, idx) => {
    const pg = new THREE.Group();
    // 紧贴后墙实面 z=-3.41（backLip 背面精确咬入 z=-3.409 彻底消除 8cm 浮空，上下严避腰线 1.79 与顶檐 4.38！）
    pg.position.set(px, 2.92, -3.405);

    // 博物馆级多层巴洛克镀金雕花剖面画框（贴墙投影 + 外暗金阴影底框 + 阶梯倒角镀金主框 + 暗酒红天鹅绒内衬 + 内斜鎏金卡边）
    const frameW = 1.48;
    const frameH = 2.04;
    if (portraitWallShadowMat) {
      const wallDrop = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(frameW + 0.24, frameH + 0.24)), portraitWallShadowMat);
      wallDrop.position.set(0, -0.028, 0.002);
      wallDrop.renderOrder = 2;
      pg.add(wallDrop);
    }
    const backLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(frameW + 0.06, frameH + 0.06, 0.056)), mats.bronze);
    backLip.position.z = 0.024;
    pg.add(backLip);

    // ExtrudeGeometry 真实倒角外镀金框
    const outerShape = new THREE.Shape();
    outerShape.moveTo(-frameW * 0.5, -frameH * 0.5);
    outerShape.lineTo(frameW * 0.5, -frameH * 0.5);
    outerShape.lineTo(frameW * 0.5, frameH * 0.5);
    outerShape.lineTo(-frameW * 0.5, frameH * 0.5);
    outerShape.closePath();
    const innerHole = new THREE.Path();
    innerHole.moveTo(-0.62, -0.90);
    innerHole.lineTo(0.62, -0.90);
    innerHole.lineTo(0.62, 0.90);
    innerHole.lineTo(-0.62, 0.90);
    innerHole.closePath();
    outerShape.holes.push(innerHole);

    const carvedFrameGeo = tracker.geo(new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.026,
      bevelSegments: 3,
    }));
    const carvedFrame = new THREE.Mesh(carvedFrameGeo, mats.gold);
    carvedFrame.position.z = 0.032;
    pg.add(carvedFrame);

    // 暗酒红天鹅绒内衬凹槽（全 6 幅祖先肖像统一博物馆深酒红丝绒内衬 + 最内圈斜边鎏金卡条）
    const linerShape = new THREE.Shape();
    linerShape.moveTo(-0.62, -0.90);
    linerShape.lineTo(0.62, -0.90);
    linerShape.lineTo(0.62, 0.90);
    linerShape.lineTo(-0.62, 0.90);
    linerShape.closePath();
    const canvasHole = new THREE.Path();
    canvasHole.moveTo(-0.55, -0.825);
    canvasHole.lineTo(0.55, -0.825);
    canvasHole.lineTo(0.55, 0.825);
    canvasHole.lineTo(-0.55, 0.825);
    canvasHole.closePath();
    linerShape.holes.push(canvasHole);
    const linerGeo = tracker.geo(new THREE.ExtrudeGeometry(linerShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 2,
    }));
    const velvetLiner = new THREE.Mesh(linerGeo, mats.burgundyVelvet);
    velvetLiner.position.z = 0.048;
    pg.add(velvetLiner);

    // 内斜鎏金细线脚（Gold Bevel Slip）
    const slipTop = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.135, 0.022, 0.034)), mats.gold);
    slipTop.position.set(0, 0.832, 0.066);
    const slipBot = slipTop.clone();
    slipBot.position.y = -0.832;
    const slipL = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.022, 1.686, 0.034)), mats.gold);
    slipL.position.set(-0.558, 0, 0.066);
    const slipR = slipL.clone();
    slipR.position.x = 0.558;
    pg.add(slipTop, slipBot, slipL, slipR);

    // 显式绑定博物馆级巴洛克祖先油画（portraitArtKeys 精确映射性别与年代）+ oil_canvas_n 法线微纹（精确 2:3 比例 1.10 × 1.65）
    const artKey = portraitArtKeys[idx] || `portrait_duke_${idx + 1}`;
    const pTex = typeof worldTex?.artTexture === 'function'
      ? worldTex.artTexture(artKey)
      : worldTex.portraitCanvas(idx + 1);
    const pNorm = pTex?.userData?.normalMap || null;
    const canvasMat = tracker.mat(new THREE.MeshStandardMaterial({
      map: pTex,
      emissiveMap: pTex,
      ...(pNorm ? { normalMap: pNorm, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.16,
      roughness: 0.50,
      metalness: 0.04,
    }));
    const canvasMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.10, 1.65)), canvasMat);
    canvasMesh.position.z = 0.056;
    pg.add(canvasMesh);

    // 巴洛克卷草四角雕饰 + 顶部贝壳冠饰
    [[-0.69, 0.97, -1, 1], [0.69, 0.97, 1, 1], [-0.69, -0.97, -1, -1], [0.69, -0.97, 1, -1]].forEach(([cx, cy, sx, sy]) => {
      const rose = new THREE.Mesh(frameRosetteGeo, mats.gold);
      rose.scale.set(0.95, 0.95, 0.55);
      rose.position.set(cx, cy, 0.115);
      const scrollA = new THREE.Mesh(frameScrollGeo, mats.antiqueGold);
      scrollA.scale.setScalar(0.88);
      scrollA.position.set(cx - sx * 0.088, cy - sy * 0.018, 0.11);
      scrollA.rotation.z = (sx * sy > 0 ? 0.55 : -0.55) + (sy < 0 ? Math.PI : 0);
      const scrollB = new THREE.Mesh(frameScrollGeo, mats.gold);
      scrollB.scale.setScalar(0.76);
      scrollB.position.set(cx - sx * 0.018, cy - sy * 0.092, 0.11);
      scrollB.rotation.z = sx > 0 ? Math.PI * 0.6 : -Math.PI * 0.6;
      pg.add(rose, scrollA, scrollB);
    });
    const topCrest = new THREE.Mesh(framePedimentShellGeo, mats.gold);
    topCrest.scale.set(1.15, 0.78, 0.40);
    topCrest.position.set(0, 1.00, 0.105);
    // 底部中央巴洛克镀金卷草小纹饰（纯雕塑饰件，零文字牌匾）
    const botCrest = new THREE.Mesh(framePedimentShellGeo, mats.antiqueGold);
    botCrest.rotation.z = Math.PI;
    botCrest.scale.set(0.86, 0.56, 0.34);
    botCrest.position.set(0, -1.00, 0.102);
    pg.add(topCrest, botCrest);

    // 考据选中时的鎏金高亮光框
    const auraMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const auraRing = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.62, 2.16)), auraMat);
    auraRing.position.z = 0.045;
    pg.add(auraRing);

    // 纤细弧颈黄铜美术馆画灯（细弧管 + 开口向下极薄半圆弧罩 + 平面端盖，彻底删除“热狗肠”粗圆柱灯管！）
    const lampBasePlate = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.32, 0.046, 0.028)), mats.brass);
    lampBasePlate.position.set(0, 1.00, 0.036);
    const armL = new THREE.Mesh(fineLampNeckL, mats.brass);
    const armR = new THREE.Mesh(fineLampNeckR, mats.brass);
    const lampHood = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.46, 12, 1, false, -Math.PI * 0.15, Math.PI * 1.15)),
      mats.brass
    );
    lampHood.rotation.z = Math.PI * 0.5;
    lampHood.rotation.x = -0.35;
    lampHood.position.set(0, 1.158, 0.30);
    const endCapGeo = tracker.geo(new THREE.CircleGeometry(0.020, 10));
    [-0.23, 0.23].forEach((ex) => {
      const cap = new THREE.Mesh(endCapGeo, mats.gold);
      cap.rotation.y = ex > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      cap.position.set(ex, 1.158, 0.30);
      pg.add(cap);
    });
    const bulbMat = tracker.mat(new THREE.MeshBasicMaterial({ color: 0xfff2cc }));
    const bulb = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.40, 0.010, 0.014)), bulbMat);
    bulb.position.set(0, 1.142, 0.294);
    const glowMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffe49e,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glowSp = new THREE.Sprite(glowMat);
    glowSp.position.set(0, 0.64, 0.24);
    glowSp.scale.set(1.36, 1.48, 1);
    pg.add(lampBasePlate, armL, armR, lampHood, bulb, glowSp);

    group.add(pg);
    portraits.push({
      x: px,
      group: pg,
      canvasMat,
      auraMat,
      glowMat,
      glowSp,
      highlight: 0,
    });

    // 在除中央火夜主柱(-1.1)外的画作下方摆放 3A 巴洛克倒角大理石雕花玄关桌（台高 0.84m + 车旋腿 + 下层隔板，绝不压过腰线！）
    if (idx !== 3) {
      const CONSOLE_TOP_Y = 0.84;
      const tg = new THREE.Group();
      tg.position.set(px, 0, -2.88);
      // 倒角蛇形雪瓷大理石桌面（顶面严格齐平 y=0.84）+ 镀金线脚压边 + 雕刻胡桃木裙框与中央鎏金纹章
      const top = new THREE.Mesh(baroqueConsoleTopGeo, mats.porcelain);
      top.position.y = CONSOLE_TOP_Y - 0.012;
      const topGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.22, 0.020, 0.46)), mats.gold);
      topGold.position.y = CONSOLE_TOP_Y - 0.056;
      const apron = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.12, 0.095, 0.42)), mats.walnut);
      apron.position.y = CONSOLE_TOP_Y - 0.112;
      const apronBead = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.08, 0.020, 0.44)), mats.antiqueGold);
      apronBead.position.y = CONSOLE_TOP_Y - 0.158;
      const apronCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 0)), mats.gold);
      apronCrest.scale.set(1.45, 0.85, 0.45);
      apronCrest.position.set(0, CONSOLE_TOP_Y - 0.112, 0.222);
      // 下层倒角胡桃木展示隔板（y = 0.25）+ 鎏金滚边细条 + 中央雕花小宝瓶
      const lowerShelf = new THREE.Mesh(baroqueConsoleShelfGeo, mats.walnut);
      lowerShelf.position.y = 0.255;
      const shelfGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.06, 0.014, 0.36)), mats.gold);
      shelfGold.position.y = 0.238;
      const shelfUrn = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0), new THREE.Vector2(0.048, 0), new THREE.Vector2(0.032, 0.04),
        new THREE.Vector2(0.062, 0.10), new THREE.Vector2(0.042, 0.16), new THREE.Vector2(0.018, 0.19), new THREE.Vector2(0.002, 0.21),
      ], 14)), mats.porcelainVase);
      shelfUrn.position.set(0, 0.262, 0.0);
      const shelfUrnAo = makeTabletopAo(0.18, 0.18, 0.34, 0.265);
      if (shelfUrnAo) tg.add(shelfUrnAo);
      tg.add(top, topGold, apron, apronBead, apronCrest, lowerShelf, shelfGold, shelfUrn);
      // 四根 LatheGeometry 车旋凹槽路易十六桌腿 + 鎏金柱环与黄铜包脚
      [[-0.50, -0.165], [0.50, -0.165], [-0.50, 0.165], [0.50, 0.165]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(baroqueConsoleLegGeo, mats.walnut);
        leg.position.set(lx, 0, lz);
        const sabot = new THREE.Mesh(baroqueLegFootGeo, mats.brass);
        sabot.position.set(lx, 0, lz);
        const cuffLow = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.035, 0.008, 6, 14)), mats.gold);
        cuffLow.rotation.x = Math.PI * 0.5;
        cuffLow.position.set(lx, 0.255, lz);
        const cuffTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.044, 0.008, 6, 14)), mats.gold);
        cuffTop.rotation.x = Math.PI * 0.5;
        cuffTop.position.set(lx, 0.625, lz);
        tg.add(leg, sabot, cuffLow, cuffTop);
      });

      const isRightWing = idx >= 4;
      // 细颈青花雪瓷花瓶 + 弧形花枝 + 多瓣蓝白玫瑰与铃兰花束（稳落 y=0.84 桌面，顶高 <=1.48m 严格低于腰线 1.76m！）
      const bouquetVase = buildPorcelainBouquetVase(idx);
      bouquetVase.scale.setScalar(0.88);
      if (isRightWing) {
        bouquetVase.position.set(0.35, CONSOLE_TOP_Y, -0.02);
        bouquetVase.rotation.y = Math.PI * 0.72 + (idx - 4) * 0.55;
      } else {
        bouquetVase.position.set(-0.34, CONSOLE_TOP_Y, 0);
        bouquetVase.rotation.y = idx * 0.35;
      }
      tg.add(bouquetVase);

      if (isRightWing) {
        // 右侧边桌中央偏左：抛光银质椭圆托盘 + 鎏金细边 + 反角交错精装典籍 + 雪瓷鎏金小香盒
        const trayGroup = new THREE.Group();
        trayGroup.position.set(-0.04, CONSOLE_TOP_Y, 0.02);
        trayGroup.rotation.y = -0.10 + (idx - 4) * 0.14;
        const silverTrayGeo = tracker.geo(new THREE.CylinderGeometry(0.195, 0.180, 0.014, 20));
        silverTrayGeo.scale(1.0, 1.0, 0.68);
        const silverTray = new THREE.Mesh(silverTrayGeo, mats.silverArmor);
        silverTray.position.y = 0.008;
        const silverTrayRimGeo = tracker.geo(new THREE.TorusGeometry(0.192, 0.0065, 6, 24));
        silverTrayRimGeo.rotateX(Math.PI * 0.5);
        silverTrayRimGeo.scale(1.0, 1.0, 0.68);
        const silverTrayRim = new THREE.Mesh(silverTrayRimGeo, mats.gold);
        silverTrayRim.position.y = 0.015;
        const rBook1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.24, 0.048, 0.175)), mats.royalBlueVelvet);
        rBook1.position.set(-0.04, 0.039, -0.01);
        rBook1.rotation.y = -0.32;
        const rBook2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.195, 0.040, 0.148)), mats.crimsonVelvet);
        rBook2.position.set(-0.03, 0.083, 0.005);
        rBook2.rotation.y = 0.24;
        const rBookClasp = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014, 0.042, 0.10)), mats.gold);
        rBookClasp.position.set(-0.125, 0.083, 0.030);
        rBookClasp.rotation.y = 0.24;
        const boxBody = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.068, 14)), mats.porcelainVase);
        boxBody.position.set(0.110, 0.048, 0.032);
        const boxRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.037, 0.0048, 6, 16)), mats.gold);
        boxRim.rotation.x = Math.PI * 0.5;
        boxRim.position.set(0.110, 0.082, 0.032);
        const boxLid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.036, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)), mats.porcelain);
        boxLid.position.set(0.110, 0.083, 0.032);
        const boxFinial = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.009, 8, 6)), mats.gold);
        boxFinial.position.set(0.110, 0.122, 0.032);
        const trayAo = makeTabletopAo(0.46, 0.32, 0.28, 0.003);
        if (trayAo) trayGroup.add(trayAo);
        trayGroup.add(silverTray, silverTrayRim, rBook1, rBook2, rBookClasp, boxBody, boxRim, boxLid, boxFinial);
        tg.add(trayGroup);

        // 右侧边桌左侧（-0.43）：双支高低错落弧臂小烛台（Candelabra）+ 底座接触 AO
        const candGroup = new THREE.Group();
        candGroup.position.set(-0.43, CONSOLE_TOP_Y, 0.01);
        candGroup.rotation.y = 0.14;
        const candAo = makeTabletopAo(0.20, 0.20, 0.34, 0.003);
        if (candAo) candGroup.add(candAo);
        const cFoot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.066, 0.050, 14)), mats.brass);
        cFoot.position.y = 0.025;
        const cFootRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.060, 0.0075, 6, 16)), mats.gold);
        cFootRing.rotation.x = Math.PI * 0.5;
        cFootRing.position.y = 0.012;
        const cStem = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.014, 0.020, 0.165, 10)), mats.brass);
        cStem.position.y = 0.125;
        const cNode = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.024, 10, 8)), mats.gold);
        cNode.position.y = 0.172;
        candGroup.add(cFoot, cFootRing, cStem, cNode);

        const branchSpecs = [
          { dx: -0.088, cupY: 0.255, waxH: 0.142 },
          { dx: 0.084, cupY: 0.210, waxH: 0.120 },
        ];
        branchSpecs.forEach((bs, bi) => {
          const armCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.172, 0),
            new THREE.Vector3(bs.dx * 0.58, 0.155, 0),
            new THREE.Vector3(bs.dx * 0.96, bs.cupY - 0.028, 0),
            new THREE.Vector3(bs.dx, bs.cupY, 0),
          ]);
          const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.0075, 7, false)), mats.gold);
          const cup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.030, 0.017, 0.020, 10)), mats.brass);
          cup.position.set(bs.dx, bs.cupY + 0.009, 0);
          const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.015, 0.017, bs.waxH, 8)), mats.creamWood);
          wax.position.set(bs.dx, bs.cupY + 0.018 + bs.waxH * 0.5, 0);
          const flameY = bs.cupY + 0.018 + bs.waxH + 0.034;
          const fl = new THREE.Mesh(
            tracker.geo(new THREE.ConeGeometry(0.020, 0.068, 6)),
            tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe082 }))
          );
          fl.position.set(bs.dx, flameY, 0);
          cellarFlameCones.push(fl);
          candGroup.add(arm, cup, wax, fl);
          if (bi === 0) {
            const flGlow = new THREE.Sprite(sideCandleGlowMat);
            flGlow.position.set(0.0, flameY - 0.02, 0.02);
            flGlow.scale.set(0.28, 0.30, 1);
            candGroup.add(flGlow);
          }
        });
        tg.add(candGroup);
      } else {
        // 左侧边桌：中书堆 + 右车削黄铜高烛台（稳落 y=0.84 桌面）
        const book1 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.26, 0.052, 0.185)), mats.crimsonVelvet);
        book1.position.set(0.11, CONSOLE_TOP_Y + 0.026, 0.02);
        book1.rotation.y = 0.22 - idx * 0.06;
        const book2 = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.22, 0.044, 0.165)), mats.royalBlueVelvet);
        book2.position.set(0.12, CONSOLE_TOP_Y + 0.074, 0.01);
        book2.rotation.y = -0.14 + idx * 0.05;
        const stick = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
          new THREE.Vector2(0.002, 0), new THREE.Vector2(0.064, 0), new THREE.Vector2(0.058, 0.022),
          new THREE.Vector2(0.020, 0.06), new THREE.Vector2(0.030, 0.13), new THREE.Vector2(0.016, 0.19),
          new THREE.Vector2(0.042, 0.23), new THREE.Vector2(0.034, 0.245),
        ], 14)), mats.brass);
        stick.position.set(0.43, CONSOLE_TOP_Y, 0);
        const wax = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.020, 0.165, 8)), mats.creamWood);
        wax.position.set(0.43, CONSOLE_TOP_Y + 0.322, 0);
        const fl = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.024, 0.078, 6)), tracker.mat(new THREE.MeshBasicMaterial({ color: 0xffe082 })));
        fl.position.set(0.43, CONSOLE_TOP_Y + 0.438, 0);
        const flGlow = new THREE.Sprite(sideCandleGlowMat);
        flGlow.position.set(0.43, CONSOLE_TOP_Y + 0.445, 0.01);
        flGlow.scale.set(0.26, 0.30, 1);
        cellarFlameCones.push(fl);
        const stickAo = makeTabletopAo(0.20, 0.20, 0.34, CONSOLE_TOP_Y + 0.003);
        if (stickAo) {
          stickAo.position.x = 0.43;
          tg.add(stickAo);
        }
        tg.add(book1, book2, stick, wax, fl, flGlow);
      }
      group.add(tg);
    }
  });

  // =========================================================================
  // 3. 4 尊博物馆级雕塑哥特板甲骑士（24–28段圆润车削实心板甲 + 柔和弧面萨莱/阿梅特头盔 + 拉丝精钢 PBR）
  // =========================================================================
  const knightGeo = (() => {
    // (a) 24 段圆润经典古典雪瓷与深胡桃木博物馆展台底座（彻底告别生硬 8 边形低模方块！）
    const plinthMarbleLathe = tracker.geo(bakeStoneAO(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.46, 0.0),
      new THREE.Vector2(0.46, 0.055),
      new THREE.Vector2(0.435, 0.075),
      new THREE.Vector2(0.425, 0.115),
      new THREE.Vector2(0.388, 0.145),
      new THREE.Vector2(0.376, 0.195),
      new THREE.Vector2(0.398, 0.220),
      new THREE.Vector2(0.001, 0.220),
    ], 24), { bottomBand: 0.24, bottomStrength: 0.14, downwardStrength: 0.14, maxDarken: 0.20 }));
    const plinthWalnutCyl = tracker.geo(new THREE.CylinderGeometry(0.372, 0.384, 0.11, 24));
    const plinthDeckLathe = tracker.geo(bakeStoneAO(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.392, 0.0),
      new THREE.Vector2(0.405, 0.024),
      new THREE.Vector2(0.395, 0.050),
      new THREE.Vector2(0.378, 0.062),
      new THREE.Vector2(0.001, 0.062),
    ], 24), { bottomBand: 0.24, bottomStrength: 0.14, downwardStrength: 0.14, maxDarken: 0.20 }));
    const plinthGoldRing = tracker.geo(new THREE.TorusGeometry(0.394, 0.012, 8, 28));
    plinthGoldRing.rotateX(Math.PI * 0.5);

    // (b) 雕塑弧面哥特铁靴（实心圆润收尖轮廓 + 4 节实心弧环鳞甲）
    const sabatonGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.082, 0.0);
      s.lineTo(0.155, 0.0);
      s.quadraticCurveTo(0.215, 0.012, 0.218, 0.036);
      s.quadraticCurveTo(0.165, 0.064, 0.082, 0.086);
      s.quadraticCurveTo(0.015, 0.112, -0.052, 0.106);
      s.quadraticCurveTo(-0.088, 0.088, -0.086, 0.028);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.086,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.012,
        bevelSegments: 3,
        curveSegments: 16,
      });
      g.translate(0, 0, -0.043);
      g.rotateY(-Math.PI * 0.5);
      return tracker.geo(g);
    })();
    const sabatonLameGeo = tracker.geo(new THREE.TorusGeometry(0.052, 0.011, 8, 18, Math.PI));

    // (c) 24 段解剖弧度小腿胫甲（Greaves）+ 曲线贴合胫骨金棱
    const greaveGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.044, 0.0),
      new THREE.Vector2(0.048, 0.05),
      new THREE.Vector2(0.064, 0.13),
      new THREE.Vector2(0.083, 0.23),
      new THREE.Vector2(0.085, 0.29),
      new THREE.Vector2(0.072, 0.35),
      new THREE.Vector2(0.064, 0.40),
    ], 24));
    const shinRidgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.09, 0.050),
      new THREE.Vector3(0, 0.20, 0.078),
      new THREE.Vector3(0, 0.34, 0.088),
      new THREE.Vector3(0, 0.46, 0.072),
    ]);
    const shinRidgeGeo = tracker.geo(new THREE.TubeGeometry(shinRidgeCurve, 14, 0.008, 7, false));

    // (d) 圆润雕塑护膝（Poleyns：光滑球穹 + 柔倒角外翼）
    const poleynDomeGeo = tracker.geo(new THREE.SphereGeometry(0.076, 18, 14));
    const poleynWingGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.032);
      s.quadraticCurveTo(0.056, -0.056, 0.080, -0.022);
      s.quadraticCurveTo(0.090, 0.0, 0.080, 0.026);
      s.quadraticCurveTo(0.056, 0.056, 0, 0.032);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.007,
        bevelSize: 0.006,
        bevelSegments: 3,
        curveSegments: 14,
      });
      g.center();
      return tracker.geo(g);
    })();

    // (e) 24 段解剖弧度哥特大腿甲（Cuisses）
    const cuisseGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.064, 0.0),
      new THREE.Vector2(0.074, 0.07),
      new THREE.Vector2(0.092, 0.18),
      new THREE.Vector2(0.104, 0.26),
      new THREE.Vector2(0.108, 0.35),
    ], 24));

    // (f) 28 段博物馆级收腰球腹胸甲（Maximilian Cuirass：闭合光滑车削 + 实心叠片腰裙 Fauld + 实心倒角腿裙甲 Tassets！）
    const cuirassGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.162, 0.0),
      new THREE.Vector2(0.168, 0.055),
      new THREE.Vector2(0.194, 0.135),
      new THREE.Vector2(0.226, 0.235),
      new THREE.Vector2(0.230, 0.315),
      new THREE.Vector2(0.210, 0.395),
      new THREE.Vector2(0.172, 0.455),
      new THREE.Vector2(0.136, 0.492),
      new THREE.Vector2(0.001, 0.492),
    ], 28));

    const medialRidgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.01, 0.156),
      new THREE.Vector3(0, 0.16, 0.218),
      new THREE.Vector3(0, 0.30, 0.226),
      new THREE.Vector3(0, 0.45, 0.168),
    ]);
    const medialRidgeGeo = tracker.geo(new THREE.TubeGeometry(medialRidgeCurve, 18, 0.011, 8, false));

    // 3 层实心闭合车削叠片腰裙（Fauld，彻底消除单面中空穿帮）
    const fauldBandGeos = [0, 1, 2].map((i) => tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.145 + i * 0.016, 0.0),
      new THREE.Vector2(0.182 + i * 0.020, 0.0),
      new THREE.Vector2(0.184 + i * 0.020, 0.012),
      new THREE.Vector2(0.168 + i * 0.018, 0.064),
      new THREE.Vector2(0.142 + i * 0.015, 0.064),
    ], 26)));

    // 实心倒角盾形腿裙甲（ExtrudeGeometry 实心板块，任意视角零中空薄片！）
    const tassetSolidGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.072, 0.0);
      s.lineTo(0.072, 0.0);
      s.quadraticCurveTo(0.078, -0.095, 0.054, -0.175);
      s.quadraticCurveTo(0.0, -0.205, -0.054, -0.175);
      s.quadraticCurveTo(-0.078, -0.095, -0.072, 0.0);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.007,
        bevelSegments: 3,
        curveSegments: 14,
      });
      g.translate(0, 0, -0.009);
      return tracker.geo(g);
    })();

    // (g) 24 段光滑闭合分层护颈（Gorget）
    const gorgetGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.115, 0.0),
      new THREE.Vector2(0.188, 0.0),
      new THREE.Vector2(0.148, 0.048),
      new THREE.Vector2(0.120, 0.098),
      new THREE.Vector2(0.124, 0.118),
      new THREE.Vector2(0.106, 0.118),
    ], 24));

    // (h) 100% 实心球穹倒角肩甲（Pauldrons）、车削上臂甲/前臂甲、实心护手甲（彻底消灭单面中空壳！）
    const pauldronDomeGeo = tracker.geo(new THREE.SphereGeometry(0.132, 22, 16));
    const pauldronLameRingGeo = tracker.geo(new THREE.TorusGeometry(0.095, 0.022, 10, 22));
    pauldronLameRingGeo.rotateX(Math.PI * 0.5);
    const hautePieceGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.052, 0);
      s.quadraticCurveTo(-0.038, 0.078, 0.0, 0.090);
      s.quadraticCurveTo(0.044, 0.068, 0.054, 0);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.005,
        bevelSegments: 2,
        curveSegments: 12,
      });
      g.center();
      return tracker.geo(g);
    })();
    const rerebraceGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.052, 0.0),
      new THREE.Vector2(0.063, 0.11),
      new THREE.Vector2(0.070, 0.22),
    ], 18));
    const vambraceGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.042, 0.0),
      new THREE.Vector2(0.056, 0.12),
      new THREE.Vector2(0.062, 0.24),
    ], 18));
    const gauntletCuffGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.056, 0.0),
      new THREE.Vector2(0.044, 0.045),
      new THREE.Vector2(0.052, 0.095),
    ], 16));
    const gauntletHandGeo = tracker.geo(new THREE.SphereGeometry(0.046, 16, 12));
    const gauntletKnuckleGeo = tracker.geo(new THREE.TorusGeometry(0.038, 0.009, 8, 16));

    // (i) 博物馆级 28 段光滑流线萨莱/阿梅特头盔（Sculpted Sallet/Armet：流线卵形颅顶 + 光滑曲面面甲 + 内嵌深邃眼缝 + 实心颈尾甲，彻底告别 12 三角折纸面甲与浮空黑块！）
    const helmSkullGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, 0.252),
      new THREE.Vector2(0.062, 0.242),
      new THREE.Vector2(0.112, 0.205),
      new THREE.Vector2(0.132, 0.145),
      new THREE.Vector2(0.134, 0.088),
      new THREE.Vector2(0.118, 0.032),
      new THREE.Vector2(0.104, 0.0),
      new THREE.Vector2(0.001, 0.0),
    ], 28));
    // 光滑曲面风箱式阿梅特面甲（闭合光滑 Lathe 椭球前壳，自然包覆前脸与下颌！）
    const visorShellGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, -0.094),
      new THREE.Vector2(0.072, -0.084),
      new THREE.Vector2(0.104, -0.046),
      new THREE.Vector2(0.118, 0.004),
      new THREE.Vector2(0.110, 0.054),
      new THREE.Vector2(0.082, 0.086),
      new THREE.Vector2(0.001, 0.096),
    ], 26));
    // 眉檐弧形保护沿与弧形眼缝槽（严格贴合头盔曲面弧度）
    const visorBrowArcGeo = tracker.geo(new THREE.TorusGeometry(0.122, 0.011, 8, 24, Math.PI * 0.72));
    const visorSlitArcGeo = tracker.geo(new THREE.TorusGeometry(0.118, 0.0085, 8, 24, Math.PI * 0.66));
    const visorBevorGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.098, -0.036),
      new THREE.Vector2(0.116, -0.012),
      new THREE.Vector2(0.126, 0.022),
      new THREE.Vector2(0.112, 0.036),
      new THREE.Vector2(0.095, 0.012),
    ], 24));
    // 实心平滑后颈萨莱尾甲（闭合弯曲弧尾）
    const salletTailGeo = tracker.geo(new THREE.SphereGeometry(0.132, 20, 12, Math.PI * 0.58, Math.PI * 0.84, Math.PI * 0.42, Math.PI * 0.36));
    const helmCrestCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.16, 0.105),
      new THREE.Vector3(0, 0.248, 0.042),
      new THREE.Vector3(0, 0.264, -0.025),
      new THREE.Vector3(0, 0.218, -0.105),
      new THREE.Vector3(0, 0.115, -0.135),
    ]);
    const helmCrestCombGeo = tracker.geo(new THREE.TubeGeometry(helmCrestCurve, 22, 0.013, 8, false));

    // 丝绸羽饰（柔和多股弯曲羽穗）
    const plumeMainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.80, -0.02),
      new THREE.Vector3(0, 1.98, -0.10),
      new THREE.Vector3(0, 2.00, -0.24),
      new THREE.Vector3(0, 1.82, -0.34),
      new THREE.Vector3(0, 1.58, -0.36),
    ]);
    const plumeSideCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.012, 1.80, -0.03),
      new THREE.Vector3(-0.044, 1.95, -0.13),
      new THREE.Vector3(-0.050, 1.92, -0.26),
      new THREE.Vector3(-0.032, 1.70, -0.34),
    ]);
    const plumeSideCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.012, 1.80, -0.03),
      new THREE.Vector3(0.044, 1.95, -0.13),
      new THREE.Vector3(0.050, 1.92, -0.26),
      new THREE.Vector3(0.032, 1.70, -0.34),
    ]);
    const plumeMainGeo = tracker.geo(new THREE.TubeGeometry(plumeMainCurve, 22, 0.034, 10, false));
    const plumeSideGeoL = tracker.geo(new THREE.TubeGeometry(plumeSideCurveL, 18, 0.022, 8, false));
    const plumeSideGeoR = tracker.geo(new THREE.TubeGeometry(plumeSideCurveR, 18, 0.022, 8, false));

    // (j) 双手仪式长剑：四棱菱面收尖银钢剑身 + 优雅 S 曲香槟金护手
    const bladeGeo = (() => {
      const verts = [];
      function pushTri(a, b, c) {
        verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      }
      function pushQuad(a, b, c, d) {
        pushTri(a, b, c);
        pushTri(a, c, d);
      }
      const y0 = 1.06, w0 = 0.044, t0 = 0.018;
      const y1 = 0.26, w1 = 0.030, t1 = 0.012;
      const tip = [0, 0.01, 0];

      const F0 = [0, y0, t0], B0 = [0, y0, -t0], L0 = [-w0, y0, 0], R0 = [w0, y0, 0];
      const F1 = [0, y1, t1], B1 = [0, y1, -t1], L1 = [-w1, y1, 0], R1 = [w1, y1, 0];

      pushQuad(F0, F1, R1, R0);
      pushQuad(L0, L1, F1, F0);
      pushQuad(R0, R1, B1, B0);
      pushQuad(B0, B1, L1, L0);
      pushTri(F1, tip, R1);
      pushTri(L1, tip, F1);
      pushTri(R1, tip, B1);
      pushTri(B1, tip, L1);

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.computeVertexNormals();
      return tracker.geo(g);
    })();
    const quillonCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.08, 0.28),
      new THREE.Vector3(-0.1, 1.095, 0.285),
      new THREE.Vector3(-0.19, 1.06, 0.29),
      new THREE.Vector3(-0.24, 1.11, 0.295),
    ]);
    const quillonCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.08, 0.28),
      new THREE.Vector3(0.1, 1.095, 0.285),
      new THREE.Vector3(0.19, 1.06, 0.29),
      new THREE.Vector3(0.24, 1.11, 0.295),
    ]);
    const quillonGeoL = tracker.geo(new THREE.TubeGeometry(quillonCurveL, 14, 0.016, 8, false));
    const quillonGeoR = tracker.geo(new THREE.TubeGeometry(quillonCurveR, 14, 0.016, 8, false));
    const gripGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.022, 0.0),
      new THREE.Vector2(0.026, 0.06),
      new THREE.Vector2(0.021, 0.12),
      new THREE.Vector2(0.025, 0.18),
      new THREE.Vector2(0.02, 0.24),
    ], 14));
    const pommelGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.024, 0.01),
      new THREE.Vector2(0.048, 0.042),
      new THREE.Vector2(0.036, 0.072),
      new THREE.Vector2(0.018, 0.088),
      new THREE.Vector2(0.001, 0.095),
    ], 14));
    const syncAnchorGeo = tracker.geo(new THREE.ConeGeometry(0.085, 0.38, 4));

    return {
      plinthMarbleLathe, plinthWalnutCyl, plinthDeckLathe, plinthGoldRing,
      sabatonGeo, sabatonLameGeo, greaveGeo, shinRidgeGeo,
      poleynDomeGeo, poleynWingGeo, cuisseGeo,
      cuirassGeo, medialRidgeGeo, fauldBandGeos, tassetSolidGeo, gorgetGeo,
      pauldronDomeGeo, pauldronLameRingGeo, hautePieceGeo, rerebraceGeo, vambraceGeo, gauntletCuffGeo,
      gauntletHandGeo, gauntletKnuckleGeo,
      helmSkullGeo, visorShellGeo, visorBrowArcGeo, visorSlitArcGeo, visorBevorGeo, helmCrestCombGeo, salletTailGeo,
      plumeMainGeo, plumeSideGeoL, plumeSideGeoR,
      bladeGeo, quillonGeoL, quillonGeoR, gripGeo, pommelGeo, syncAnchorGeo,
    };
  })();

  const visorSlitMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x0b1019,
    roughness: 0.90,
    metalness: 0.12,
  }));
  const bladeFullerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xb8cadf,
    roughness: 0.30,
    metalness: 0.86,
  }));

  function createSilverKnight({ x, z, rotY = 0, isHero = false }) {
    const kg = new THREE.Group();
    kg.position.set(x, 0, z);
    kg.rotation.y = rotY;

    // 1. 24 段圆润经典雪瓷大理石 + 深胡桃木博物馆展台底座（顶面严格齐平 y = 0.38，接地 y = 0）
    const plinthBase = new THREE.Mesh(knightGeo.plinthMarbleLathe, mats.porcelainAO);
    const plinthWalnut = new THREE.Mesh(knightGeo.plinthWalnutCyl, mats.walnut);
    plinthWalnut.position.y = 0.272;
    const plinthDeck = new THREE.Mesh(knightGeo.plinthDeckLathe, mats.porcelainTrimAO);
    plinthDeck.position.y = 0.320;
    const gRingBot = new THREE.Mesh(knightGeo.plinthGoldRing, mats.gold);
    gRingBot.position.y = 0.218;
    const gRingTop = new THREE.Mesh(knightGeo.plinthGoldRing, mats.gold);
    gRingTop.position.y = 0.376;
    gRingTop.scale.setScalar(0.96);

    kg.add(plinthBase, plinthWalnut, plinthDeck, gRingBot, gRingTop);

    // 2. 铠甲本体组（光滑博物馆拉丝精钢 PBR：metalness 0.85, roughness 0.28，精准校准 1.88m 贵族实战板甲身高！）
    const armorBody = new THREE.Group();
    armorBody.position.y = 0.38;
    armorBody.scale.setScalar(1.045);
    kg.add(armorBody);

    const armorMat = isHero
      ? tracker.mat(new THREE.MeshStandardMaterial({
          color: 0xd8e5f4,
          normalMap: armorNorm,
          normalScale: new THREE.Vector2(0.16, 0.16),
          roughnessMap: armorRough,
          emissive: new THREE.Color(0xaedcf8),
          emissiveIntensity: 0.02,
          roughness: 0.22,
          metalness: 0.90,
          envMapIntensity: 1.38,
        }))
      : mats.silverArmor;

    // 3. 双腿：雕塑铁靴 + 连续锁子甲内衬 + 24 段弧度胫甲 + 光滑球穹护膝 + 24 段大腿甲
    [-1, 1].forEach((side) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.132, 0, 0);
      leg.rotation.y = side * 0.14;

      const legMailCore = new THREE.Mesh(
        tracker.geo(new THREE.CylinderGeometry(0.086, 0.056, 0.88, 16)),
        mats.chainmail
      );
      legMailCore.position.set(0, 0.48, 0);
      leg.add(legMailCore);

      const sabaton = new THREE.Mesh(knightGeo.sabatonGeo, armorMat);
      leg.add(sabaton);
      [0.012, 0.048, 0.086, 0.122].forEach((lz, li) => {
        const lame = new THREE.Mesh(knightGeo.sabatonLameGeo, li === 0 ? mats.gold : armorMat);
        lame.position.set(0, 0.062 - li * 0.010, lz);
        lame.rotation.x = 0.28;
        lame.scale.set(0.94 - li * 0.14, 0.68, 1.0);
        leg.add(lame);
      });
      const spurStrap = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.062, 0.0075, 8, 16)), mats.gold);
      spurStrap.rotation.x = Math.PI * 0.5;
      spurStrap.position.set(0, 0.088, -0.01);
      leg.add(spurStrap);

      const greave = new THREE.Mesh(knightGeo.greaveGeo, armorMat);
      greave.position.y = 0.08;
      greave.scale.set(0.94, 1.04, 1.08);
      const shinRidge = new THREE.Mesh(knightGeo.shinRidgeGeo, mats.gold);
      const ankleTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.050, 0.0075, 8, 18)), mats.antiqueGold);
      ankleTrim.rotation.x = Math.PI * 0.5;
      ankleTrim.scale.set(0.94, 1.08, 1.0);
      ankleTrim.position.y = 0.10;
      leg.add(greave, shinRidge, ankleTrim);

      const kneeCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.072, 16, 12)), mats.chainmail);
      kneeCore.position.set(0, 0.495, 0);
      const poleynDome = new THREE.Mesh(knightGeo.poleynDomeGeo, armorMat);
      poleynDome.position.set(0, 0.495, 0.042);
      poleynDome.scale.set(0.98, 1.12, 0.88);
      const poleynTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.007, 8, 18)), mats.gold);
      poleynTrim.position.set(0, 0.495, 0.045);
      poleynTrim.scale.set(0.96, 1.08, 0.72);
      const poleynWing = new THREE.Mesh(knightGeo.poleynWingGeo, armorMat);
      poleynWing.position.set(side * 0.076, 0.495, 0.015);
      poleynWing.rotation.y = side * 0.52;
      leg.add(kneeCore, poleynDome, poleynTrim, poleynWing);

      const cuisse = new THREE.Mesh(knightGeo.cuisseGeo, armorMat);
      cuisse.position.set(0, 0.52, 0.0);
      cuisse.scale.set(0.98, 1.06, 1.06);
      const cuisseTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.074, 0.0065, 8, 20)), mats.antiqueGold);
      cuisseTrim.rotation.x = Math.PI * 0.5;
      cuisseTrim.scale.set(0.98, 1.06, 1.0);
      cuisseTrim.position.set(0, 0.56, 0);
      leg.add(cuisse, cuisseTrim);
      armorBody.add(leg);
    });

    // 4. 28 段雕塑感收腰胸甲 + 实心闭合叠片腰裙 Fauld + 实心倒角腿裙甲 Tassets + 香槟金细丝纹饰
    const pelvisMail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.172, 0.142, 0.28, 18)), mats.chainmail);
    pelvisMail.position.y = 0.88;
    const neckMail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.094, 0.124, 0.18, 16)), mats.chainmail);
    neckMail.position.y = 1.50;
    const torsoCoreMail = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.185, 0.158, 0.52, 16)), mats.chainmail);
    torsoCoreMail.position.y = 1.22;
    armorBody.add(pelvisMail, neckMail, torsoCoreMail);

    knightGeo.fauldBandGeos.forEach((fGeo, fi) => {
      const band = new THREE.Mesh(fGeo, armorMat);
      band.position.y = 0.945 - fi * 0.048;
      band.scale.set(1.12, 1.0, 0.92);
      const lip = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry((0.182 + fi * 0.020) * 1.03, 0.0065, 8, 24)), mats.antiqueGold);
      lip.rotation.x = Math.PI * 0.5;
      lip.scale.set(1.09, 0.90, 1.0);
      lip.position.y = 0.945 - fi * 0.048;
      armorBody.add(band, lip);
    });

    // 左右前挂实心倒角盾形腿裙甲（Tassets，带细金边与横向叠纹）
    [-1, 1].forEach((side) => {
      const tg = new THREE.Group();
      tg.position.set(side * 0.132, 0.85, 0.158);
      tg.rotation.set(-0.18, side * 0.34, side * 0.06);
      const plate = new THREE.Mesh(knightGeo.tassetSolidGeo, armorMat);
      tg.add(plate);
      [-0.055, -0.11, -0.165].forEach((ty, ti) => {
        const fluteBar = new THREE.Mesh(
          tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.138 - ti * 0.014, 8)),
          ti === 2 ? mats.gold : mats.antiqueGold
        );
        fluteBar.rotation.z = Math.PI * 0.5;
        fluteBar.position.set(0, ty, 0.015);
        tg.add(fluteBar);
      });
      armorBody.add(tg);
    });

    const cuirass = new THREE.Mesh(knightGeo.cuirassGeo, armorMat);
    cuirass.position.y = 0.99;
    cuirass.scale.set(1.12, 1.0, 0.94);
    const medialRidge = new THREE.Mesh(knightGeo.medialRidgeGeo, mats.gold);
    medialRidge.position.set(0, 0.99, 0.005);
    armorBody.add(cuirass, medialRidge);

    // 胸甲两侧优雅弧形香槟金丝棱纹（细腻柔和，零方块贴条！）
    [-1, 1].forEach((side) => {
      [0, 1].forEach((ri) => {
        const ribCurve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(side * (0.045 + ri * 0.032), 1.03, 0.175 - ri * 0.018),
          new THREE.Vector3(side * (0.112 + ri * 0.044), 1.24, 0.202 - ri * 0.034),
          new THREE.Vector3(side * (0.130 + ri * 0.046), 1.43, 0.162 - ri * 0.042)
        );
        armorBody.add(new THREE.Mesh(
          tracker.geo(new THREE.TubeGeometry(ribCurve, 12, 0.006, 6, false)),
          ri === 0 ? mats.antiqueGold : armorMat
        ));
      });
    });

    const waistBelt = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.182, 0.015, 10, 26)), mats.gold);
    waistBelt.rotation.x = Math.PI * 0.5;
    waistBelt.scale.set(1.06, 0.88, 1.0);
    waistBelt.position.y = 0.995;
    const buckle = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), mats.gold);
    buckle.scale.set(1.1, 1.35, 0.45);
    buckle.position.set(0, 0.995, 0.172);
    const chestEmblem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), isHero ? mats.iceCrystal : mats.gold);
    chestEmblem.scale.set(0.88, 1.32, 0.38);
    chestEmblem.position.set(0, 1.27, 0.228);
    const gorget = new THREE.Mesh(knightGeo.gorgetGeo, armorMat);
    gorget.position.set(0, 1.445, 0.005);
    const gorgetGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.164, 0.012, 8, 24)), mats.gold);
    gorgetGold.rotation.x = Math.PI * 0.5;
    gorgetGold.position.set(0, 1.468, 0.008);
    armorBody.add(waistBelt, buckle, chestEmblem, gorget, gorgetGold);

    // 5. 100% 实心球穹倒角肩甲（Pauldrons）+ 闭合叠片 + 车削上臂/前臂甲 + 光滑护手甲
    [-1, 1].forEach((s) => {
      const pGroup = new THREE.Group();
      pGroup.position.set(s * 0.252, 1.395, 0.0);
      pGroup.rotation.z = -s * 0.24;

      const pMain = new THREE.Mesh(knightGeo.pauldronDomeGeo, armorMat);
      pMain.scale.set(1.06, 0.84, 1.14);
      const pTopFillet = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.118, 0.007, 8, 22)), mats.gold);
      pTopFillet.rotation.x = Math.PI * 0.5;
      pTopFillet.scale.set(1.06, 1.14, 1.0);
      pTopFillet.position.y = -0.022;
      pGroup.add(pMain, pTopFillet);

      // 3 层实心闭合肩甲叠环（从任意角度看皆饱满实心！）
      for (let l = 0; l < 3; l++) {
        const lame = new THREE.Mesh(knightGeo.pauldronLameRingGeo, armorMat);
        lame.position.set(s * (0.016 + l * 0.012), -0.048 - l * 0.036, 0);
        lame.scale.set(1.05 - l * 0.06, 1.15, 1.12 - l * 0.06);
        pGroup.add(lame);
        if (l === 2) {
          const lGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.098, 0.006, 8, 22)), mats.gold);
          lGold.rotation.x = Math.PI * 0.5;
          lGold.position.set(lame.position.x, lame.position.y - 0.014, 0);
          lGold.scale.set(0.95, 1.02, 1.0);
          pGroup.add(lGold);
        }
      }
      const haute = new THREE.Mesh(knightGeo.hautePieceGeo, armorMat);
      haute.position.set(-s * 0.068, 0.088, 0.01);
      haute.rotation.y = s * 0.25;
      pGroup.add(haute);
      armorBody.add(pGroup);

      const rerebrace = new THREE.Mesh(knightGeo.rerebraceGeo, armorMat);
      rerebrace.position.set(s * 0.288, 1.13, 0.045);
      rerebrace.rotation.set(-0.22, 0, s * 0.14);
      armorBody.add(rerebrace);

      const elbow = new THREE.Group();
      elbow.position.set(s * 0.282, 1.13, 0.065);
      const shoulderMail = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.086, 14, 10)), mats.chainmail);
      shoulderMail.position.set(-s * 0.04, 0.24, -0.055);
      const elbowMail = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068, 14, 10)), mats.chainmail);
      const elbowCup = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.068, 16, 12)), armorMat);
      elbowCup.position.set(s * 0.012, 0, 0.012);
      const elbowWing = new THREE.Mesh(knightGeo.poleynWingGeo, mats.gold);
      elbowWing.scale.setScalar(0.80);
      elbowWing.position.set(s * 0.056, 0, -0.015);
      elbowWing.rotation.y = s * 0.65;
      elbow.add(shoulderMail, elbowMail, elbowCup, elbowWing);
      armorBody.add(elbow);

      const handY = s > 0 ? 1.245 : 1.145;
      const elbowPos = new THREE.Vector3(s * 0.28, 1.13, 0.065);
      const wristPos = new THREE.Vector3(s * 0.075, handY, 0.255);
      const armDir = new THREE.Vector3().subVectors(wristPos, elbowPos);
      const armLen = armDir.length();
      const vambrace = new THREE.Mesh(knightGeo.vambraceGeo, armorMat);
      vambrace.position.copy(elbowPos);
      vambrace.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), armDir.clone().normalize());
      vambrace.scale.set(1, armLen / 0.24, 1);
      armorBody.add(vambrace);

      // 实心雕塑沙漏护手甲（闭合球形掌背 + 金指节环 + 实心握指）
      const gauntlet = new THREE.Group();
      gauntlet.position.set(s * 0.036, handY, 0.276);
      const cuff = new THREE.Mesh(knightGeo.gauntletCuffGeo, armorMat);
      cuff.position.set(s * 0.048, -0.01, -0.035);
      cuff.rotation.set(0.95, 0, -s * 0.78);
      const handBody = new THREE.Mesh(knightGeo.gauntletHandGeo, armorMat);
      handBody.scale.set(0.88, 0.96, 1.04);
      const knuckleBand = new THREE.Mesh(knightGeo.gauntletKnuckleGeo, mats.gold);
      knuckleBand.rotation.x = Math.PI * 0.5;
      knuckleBand.position.set(-s * 0.008, 0.008, 0.006);
      gauntlet.add(cuff, handBody, knuckleBand);
      armorBody.add(gauntlet);
    });

    // 6. 博物馆级 28 段光滑萨莱/阿梅特头盔（流线卵顶 + 曲面闭合面甲 + 凹陷暗影弧形眼缝 + 香槟金眉檐 + 优雅羽饰！）
    const helmGroup = new THREE.Group();
    helmGroup.position.set(0, 1.545, 0.0);
    const skull = new THREE.Mesh(knightGeo.helmSkullGeo, armorMat);
    skull.scale.set(0.96, 1.04, 1.12);
    const tailGuard = new THREE.Mesh(knightGeo.salletTailGeo, armorMat);
    tailGuard.position.set(0, 0.045, -0.035);
    tailGuard.rotation.x = 0.28;
    const tailTrim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.132, 0.008, 8, 22, Math.PI * 0.78)), mats.gold);
    tailTrim.rotation.x = Math.PI * 0.5 + 0.28;
    tailTrim.rotation.z = Math.PI * 0.61;
    tailTrim.position.set(0, -0.012, -0.048);

    // 闭合圆润阿梅特曲面面甲（零锐角三角折纸面！）+ 护颌 Bevor + 紧贴曲面弧度的深邃眼缝与鎏金眉沿
    const visorPivot = new THREE.Group();
    visorPivot.position.set(0, 0.112, 0.046);
    const visorShell = new THREE.Mesh(knightGeo.visorShellGeo, armorMat);
    visorShell.scale.set(0.95, 1.02, 1.06);
    const bevor = new THREE.Mesh(knightGeo.visorBevorGeo, armorMat);
    bevor.position.set(0, -0.068, -0.012);
    bevor.scale.set(0.96, 1.0, 1.04);

    // 弧形暗影眼缝与上方微突鎏金眉檐（顺着曲面圆弧包裹，零浮空方块！）
    const eyeSlitArc = new THREE.Mesh(knightGeo.visorSlitArcGeo, visorSlitMat);
    eyeSlitArc.rotation.x = Math.PI * 0.5;
    eyeSlitArc.rotation.z = -Math.PI * 0.33 + Math.PI * 0.5;
    eyeSlitArc.position.set(0, 0.022, 0.006);
    eyeSlitArc.scale.set(0.96, 1.06, 0.85);

    const browArc = new THREE.Mesh(knightGeo.visorBrowArcGeo, mats.gold);
    browArc.rotation.x = Math.PI * 0.5;
    browArc.rotation.z = -Math.PI * 0.36 + Math.PI * 0.5;
    browArc.position.set(0, 0.036, 0.008);
    browArc.scale.set(0.98, 1.08, 0.88);

    const chinFillet = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.108, 0.0065, 8, 22, Math.PI * 0.68)), mats.antiqueGold);
    chinFillet.rotation.x = Math.PI * 0.5;
    chinFillet.rotation.z = -Math.PI * 0.34 + Math.PI * 0.5;
    chinFillet.position.set(0, -0.048, 0.006);

    visorPivot.add(visorShell, bevor, eyeSlitArc, browArc, chinFillet);

    [-0.126, 0.126].forEach((px) => {
      const pivot = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.020, 0.020, 0.020, 12)), mats.gold);
      pivot.rotation.z = Math.PI * 0.5;
      pivot.position.set(px, 0.122, 0.018);
      helmGroup.add(pivot);
    });
    const crestComb = new THREE.Mesh(knightGeo.helmCrestCombGeo, mats.gold);
    helmGroup.add(skull, tailGuard, tailTrim, visorPivot, crestComb);
    armorBody.add(helmGroup);

    // 雕塑三股流线丝绸羽饰（皇家蓝 vs 深绯红，圆润饱满绝不生硬）
    const plumeMatMain = tracker.mat(new THREE.MeshStandardMaterial({
      color: isHero ? 0x1658eb : 0x991b2b,
      roughness: 0.72,
      metalness: 0.04,
    }));
    const plumeMatSoft = tracker.mat(new THREE.MeshStandardMaterial({
      color: isHero ? 0x93c5fd : 0xe5c172,
      roughness: 0.66,
      metalness: 0.05,
    }));
    const plumeSocket = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.038, 0.072, 12)), mats.gold);
    plumeSocket.position.set(0, 1.80, -0.02);
    const plumeMain = new THREE.Mesh(knightGeo.plumeMainGeo, plumeMatMain);
    const plumeL = new THREE.Mesh(knightGeo.plumeSideGeoL, plumeMatSoft);
    const plumeR = new THREE.Mesh(knightGeo.plumeSideGeoR, plumeMatSoft);
    armorBody.add(plumeSocket, plumeMain, plumeL, plumeR);

    // 7. 矗立于身前的双手礼仪长剑（四棱菱面银钢剑身 + 优雅 S 曲护手 + 绒布缠金剑柄）
    const blade = new THREE.Mesh(knightGeo.bladeGeo, armorMat);
    blade.position.set(0, 0, 0.28);
    [-0.054, 0.054].forEach((lx) => {
      const lug = new THREE.Mesh(tracker.geo(new THREE.ConeGeometry(0.014, 0.048, 8)), mats.gold);
      lug.position.set(lx, 0.89, 0.28);
      lug.rotation.z = lx > 0 ? -Math.PI * 0.42 : Math.PI * 0.42;
      armorBody.add(lug);
    });
    const qL = new THREE.Mesh(knightGeo.quillonGeoL, mats.gold);
    const qR = new THREE.Mesh(knightGeo.quillonGeoR, mats.gold);
    const ecusson = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.gold);
    ecusson.scale.set(1.12, 1.32, 0.68);
    ecusson.position.set(0, 1.08, 0.282);
    const sideRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.064, 0.011, 8, 18)), mats.antiqueGold);
    sideRing.rotation.x = Math.PI * 0.5;
    sideRing.position.set(0, 1.075, 0.306);
    const grip = new THREE.Mesh(knightGeo.gripGeo, isHero ? mats.royalBlueVelvet : mats.crimsonVelvet);
    grip.position.set(0, 1.09, 0.28);
    [1.14, 1.2, 1.26].forEach((wy) => {
      const wire = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.025, 0.0045, 6, 14)), mats.gold);
      wire.rotation.x = Math.PI * 0.5;
      wire.position.set(0, wy, 0.28);
      armorBody.add(wire);
    });
    const pommel = new THREE.Mesh(knightGeo.pommelGeo, mats.gold);
    pommel.position.set(0, 1.32, 0.28);
    const pommelGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.026, 0)), isHero ? mats.iceCrystal : mats.sapphireGem);
    pommelGem.position.set(0, 1.368, 0.310);
    armorBody.add(blade, qL, qR, ecusson, sideRing, grip, pommel, pommelGem);

    let sheenSprite = null;
    if (isHero) {
      const spMat = tracker.mat(new THREE.SpriteMaterial({
        map: worldTex.glowDisc(),
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      sheenSprite = new THREE.Sprite(spMat);
      sheenSprite.position.set(0, 1.35, 0.38);
      sheenSprite.scale.set(2.0, 2.0, 1);
      kg.add(sheenSprite);
    }

    group.add(kg);
    return { group: kg, armorBody, armorMat, sheenSprite };
  }

  // 全部骑士威仪分列专属壁柱侧翼展位（西前景骑士迁至 (-5.20,2.24) 让出露台正门，东翼 heroKnight 右移至 (8.05,-2.15) 严避礼拜堂右柱与五代边桌！）
  createSilverKnight({ x: -23.2, z: -2.35, rotY: 0.42 });
  createSilverKnight({ x: -5.20, z: 2.24, rotY: 0.44 });
  const heroKnight = createSilverKnight({ x: 8.05, z: -2.15, rotY: -0.34, isHero: true });
  createSilverKnight({ x: 18.1, z: -2.35, rotY: -0.42 });

  // 4. 5 盏 AAA 锻金切角水晶枝形吊灯（纯净复用新版 H.createCrystalChandelier 反塑料工艺：拉丝锻金 + 8面切角通透 Fresnel 冰蓝棱镜，彻底删除旧塑料黄环与实心白奶嘴！）
  const chandeliers = [];
  const chandelierXs = [-18, -9, 0, 9, 18];
  const makeChandelierFn = typeof H.createCrystalChandelier === 'function'
    ? H.createCrystalChandelier
    : H.createChandelier;

  chandelierXs.forEach((cx) => {
    const ch = makeChandelierFn(tracker, { radius: 1.44, candles: 8, withLight: true });
    ch.group.position.set(cx, 6.07, 0.0);

    // 精准校准古董锻金拉丝金属质感（metalness 0.90 / roughness 0.28 / envMapIntensity 1.35）
    if (ch.goldMat) {
      ch.goldMat.metalness = 0.90;
      ch.goldMat.roughness = 0.28;
      ch.goldMat.envMapIntensity = 1.35;
      ch.goldMat.needsUpdate = true;
    }

    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffdf94,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -0.06;
    halo.scale.set(2.15, 2.15, 1);
    ch.group.add(halo);

    group.add(ch.group);
    chandeliers.push({ x: cx, handle: ch, crystalMat: ch.crystalMat || null, haloMat, halo, boost: 1.0 });
  });

  // 5. 维斯特利亚公爵长廊极简深皇家蓝丝绒挂毯（z=-3.30 紧贴高墙实面 z=-3.39，金属支架直插墙体零浮空！）
  const hangingBanners = [];
  const bannerPositions = [
    { x: -22.0, y: 6.72, z: -3.30, rotY: 0 },
    { x: -13.5, y: 6.72, z: -3.30, rotY: 0 },
    { x: -3.6, y: 6.72, z: -3.30, rotY: 0 },
    { x: 6.4, y: 6.72, z: -3.30, rotY: 0 },
    { x: 15.9, y: 6.72, z: -3.30, rotY: 0 },
    { x: 23.8, y: 6.72, z: -3.30, rotY: 0 },
  ];
  bannerPositions.forEach((bp, idx) => {
    if (typeof H.createHeraldicBannerMesh === 'function') {
      const bHandle = H.createHeraldicBannerMesh(tracker, {
        textureKey: 'banner_vesteria_hallway',
        width: 1.08,
        height: 2.24,
        hemStyle: 'straight',
        pleats: 3,
        foldDepth: 0.055,
        withRod: true,
        withFringe: false,
        withBrackets: true,
        goldColor: 0xd8b970,
        anchor: 'center',
      });
      bHandle.position.set(bp.x, bp.y, bp.z);
      bHandle.rotation.y = bp.rotY;
      group.add(bHandle);
      hangingBanners.push({ handle: bHandle, group: bHandle, phase: idx * 1.15 });
    } else {
      const bg = new THREE.Group();
      bg.position.set(bp.x, bp.y + 1.0, bp.z);
      bg.rotation.y = bp.rotY;
      const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 10)), mats.gold);
      rod.rotation.z = Math.PI * 0.5;
      const cloth = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.06, 2.18)), mats.bannerMat);
      cloth.position.y = -1.1;
      bg.add(rod, cloth);
      group.add(bg);
      hangingBanners.push({ handle: null, group: bg, phase: idx * 1.15 });
    }
  });

  // 5b. 通透清亮的贵族长廊极简冰蓝/淡金菱格落地窗光斑（对齐全部 5 扇高窗覆盖雪瓷大理石与绯红长毯，零额外光源）
  let floorCaustics = null;
  if (typeof H.createStainedGlassCaustics === 'function') {
    floorCaustics = H.createStainedGlassCaustics(tracker, {
      palette: 'manor_minimal',
      width: 45.0,
      length: 5.8,
      skewX: 0.16,
      opacity: 0.56,
      windowCount: 5,
      hasRoseCenter: false,
      elevation: 0.014,
    });
    // 总高度 y=0.031 贴附于绯红长毯(0.029)与雪瓷大理石廊道之上，且严格低于角色脚影(y=0.034)
    floorCaustics.position.set(0.8, 0.017, 0.15);
    group.add(floorCaustics);
  }

  // 两侧路易十五拉扣绯红丝绒长廊贵宾候座长凳（座高精准 0.46m，6 根车削鎏金弯脚 + 雕花裙围 + 拉扣软垫 + 双端圆滚抱枕！）
  {
    const benchApronGeo = (() => {
      const hw = 0.98, hd = 0.30;
      const sh = new THREE.Shape();
      sh.moveTo(-hw + 0.08, -hd);
      sh.lineTo(hw - 0.08, -hd);
      sh.quadraticCurveTo(hw, -hd, hw, -hd + 0.08);
      sh.lineTo(hw, hd - 0.08);
      sh.quadraticCurveTo(hw, hd, hw - 0.08, hd);
      sh.quadraticCurveTo(0, hd + 0.036, -hw + 0.08, hd);
      sh.quadraticCurveTo(-hw, hd, -hw, hd - 0.08);
      sh.lineTo(-hw, -hd + 0.08);
      sh.quadraticCurveTo(-hw, -hd, -hw + 0.08, -hd);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, {
        depth: 0.068, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 14,
      });
      g.rotateX(Math.PI * 0.5);
      return tracker.geo(g);
    })();
    const benchLegGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.024, 0.0),
      new THREE.Vector2(0.028, 0.032),
      new THREE.Vector2(0.017, 0.08),
      new THREE.Vector2(0.026, 0.17),
      new THREE.Vector2(0.038, 0.25),
      new THREE.Vector2(0.032, 0.295),
    ], 14));
    const benchCushionGeo = (() => {
      const g = new THREE.BoxGeometry(1.88, 0.13, 0.56, 20, 6, 8);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const nx = x / 0.94, ny = y / 0.065, nz = z / 0.28;
        const soft = Math.max(0, 1 - nx * nx * 0.55) * Math.max(0, 1 - nz * nz * 0.65);
        const crown = ny > 0 ? 0.034 * soft : 0;
        let dimp = 0;
        if (ny > 0.2) {
          for (let ti = 0; ti < 4; ti++) {
            const tx = -0.60 + ti * 0.40;
            const d2 = (x - tx) * (x - tx) + z * z;
            dimp += Math.exp(-d2 / 0.008) * 0.022;
          }
        }
        p.setXYZ(i, x * (1 - 0.03 * ny * ny), y + crown - dimp, z * (1 - 0.04 * ny * ny));
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
      return tracker.geo(g);
    })();
    const bolsterGeo = tracker.geo(new THREE.CylinderGeometry(0.082, 0.082, 0.52, 16));
    bolsterGeo.rotateX(Math.PI * 0.5);
    const benchBtnGeo = tracker.geo(new THREE.SphereGeometry(0.015, 8, 6));

    [-21.0, 14.2].forEach((bx) => {
      const sg = new THREE.Group();
      sg.position.set(bx, 0, 2.42);
      const apron = new THREE.Mesh(benchApronGeo, mats.walnut);
      apron.position.y = 0.345;
      const apronGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.94, 0.016, 0.60)), mats.gold);
      apronGold.position.y = 0.352;
      const apronCrest = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), mats.gold);
      apronCrest.scale.set(1.5, 0.85, 0.45);
      apronCrest.position.set(0, 0.31, 0.325);
      const cushion = new THREE.Mesh(benchCushionGeo, mats.crimsonVelvet);
      cushion.position.y = 0.41;
      sg.add(apron, apronGold, apronCrest, cushion);
      for (let ti = 0; ti < 4; ti++) {
        const btn = new THREE.Mesh(benchBtnGeo, mats.gold);
        btn.scale.set(1.0, 0.45, 1.0);
        btn.position.set(-0.60 + ti * 0.40, 0.486, 0);
        sg.add(btn);
      }
      [-0.84, 0.84].forEach((ex) => {
        const bol = new THREE.Mesh(bolsterGeo, mats.crimsonVelvet);
        bol.position.set(ex, 0.525, 0);
        const capF = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.072, 0.010, 8, 16)), mats.gold);
        capF.position.set(ex, 0.525, 0.255);
        const capB = capF.clone();
        capB.position.z = -0.255;
        sg.add(bol, capF, capB);
      });
      [[-0.86, -0.23], [0, -0.23], [0.86, -0.23], [-0.86, 0.23], [0, 0.23], [0.86, 0.23]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(benchLegGeo, mats.gold);
        leg.position.set(lx, 0, lz);
        sg.add(leg);
      });
      group.add(sg);
    });
  }

  // =========================================================================
  // 阶段四核心道具实装：5 处微交互实体机关（三足镂空浮雕黄铜圣火盆，已删除第四代公爵正下方空大碗！）
  // =========================================================================

  // 交互道具 ①：「火夜记忆回响机关」三足镂空浮雕黄铜圣火盆 + 龟裂焦炭堆与架柴柔焰（5 尊全燃柔和常明炭火，火夜狂燃！）
  const fireBraziers = [];
  let cachedCharcoalTexPair = null;
  function getCharcoalTextures() {
    if (cachedCharcoalTexPair) return cachedCharcoalTexPair;
    if (typeof document === 'undefined' || !document.createElement) {
      cachedCharcoalTexPair = { map: null, emissiveMap: null };
      return cachedCharcoalTexPair;
    }
    const sz = 256;
    const cMap = document.createElement('canvas');
    cMap.width = sz;
    cMap.height = sz;
    const gm = cMap.getContext('2d');
    const cEm = document.createElement('canvas');
    cEm.width = sz;
    cEm.height = sz;
    const ge = cEm.getContext('2d');

    // 深焦炭基底 + 细碎木灰颗粒（彻底消除纯黑塑料块感）
    gm.fillStyle = '#1d1614';
    gm.fillRect(0, 0, sz, sz);
    ge.fillStyle = '#000000';
    ge.fillRect(0, 0, sz, sz);

    let s = 4219;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    // 焦炭表面粗粒明暗斑与边缘淡灰冷灰
    for (let i = 0; i < 420; i++) {
      const px = rand() * sz;
      const py = rand() * sz;
      const r = 3 + rand() * 11;
      const isAsh = rand() < 0.28;
      const lum = isAsh ? (62 + Math.floor(rand() * 34)) : (20 + Math.floor(rand() * 24));
      gm.fillStyle = isAsh
        ? `rgba(${lum + 6},${lum + 2},${lum},${0.28 + rand() * 0.25})`
        : `rgba(${lum + 5},${lum},${lum - 2},${0.35 + rand() * 0.35})`;
      gm.beginPath();
      gm.arc(px, py, r, 0, Math.PI * 2);
      gm.fill();
    }

    // 龟裂红金余烬脉络（漫反射微红 + 自发光炽红熔金裂隙）
    for (let i = 0; i < 42; i++) {
      let cx = rand() * sz;
      let cy = rand() * sz;
      const segs = 3 + Math.floor(rand() * 4);
      const hot = rand() > 0.35;
      gm.strokeStyle = hot ? 'rgba(130,36,12,0.55)' : 'rgba(65,24,14,0.45)';
      gm.lineWidth = 1.6 + rand() * 1.8;
      ge.strokeStyle = hot ? 'rgba(255,112,26,0.92)' : 'rgba(196,42,10,0.75)';
      ge.lineWidth = 2.0 + rand() * 2.4;
      gm.beginPath();
      ge.beginPath();
      gm.moveTo(cx, cy);
      ge.moveTo(cx, cy);
      for (let k = 0; k < segs; k++) {
        cx += (rand() - 0.5) * 34;
        cy += (rand() - 0.5) * 34;
        gm.lineTo(cx, cy);
        ge.lineTo(cx, cy);
      }
      gm.stroke();
      ge.stroke();
      if (hot) {
        ge.strokeStyle = 'rgba(255,214,108,0.85)';
        ge.lineWidth = 1.0;
        ge.stroke();
      }
    }

    const mapTex = new THREE.CanvasTexture(cMap);
    mapTex.wrapS = THREE.RepeatWrapping;
    mapTex.wrapT = THREE.RepeatWrapping;
    if ('SRGBColorSpace' in THREE) mapTex.colorSpace = THREE.SRGBColorSpace;
    mapTex.needsUpdate = true;

    const emTex = new THREE.CanvasTexture(cEm);
    emTex.wrapS = THREE.RepeatWrapping;
    emTex.wrapT = THREE.RepeatWrapping;
    if ('SRGBColorSpace' in THREE) emTex.colorSpace = THREE.SRGBColorSpace;
    emTex.needsUpdate = true;

    cachedCharcoalTexPair = {
      map: tracker.tex(mapTex),
      emissiveMap: tracker.tex(emTex),
    };
    return cachedCharcoalTexPair;
  }

  // 共享预烘焙不规则劈裂焦炭几何体 + 凹凸炭床丘（确定性噪声变形，告别低模纯色十二面体）
  function makeSculptedCharcoalGeo(radius, detail, seed, yFlat = 0.72) {
    const g = new THREE.IcosahedronGeometry(radius, detail);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const n1 = Math.sin(vx * 29.0 + seed) * Math.cos(vz * 27.0 - seed * 0.7);
      const n2 = Math.cos(vy * 34.0 + vx * 19.0 + seed * 1.3);
      const k = 1.0 + n1 * 0.20 + n2 * 0.14;
      p.setXYZ(i, vx * k, vy * k * yFlat, vz * k);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return tracker.geo(g);
  }
  const brazierCharGeoA = makeSculptedCharcoalGeo(0.068, 1, 1.3, 0.66);
  const brazierCharGeoB = makeSculptedCharcoalGeo(0.056, 1, 4.7, 0.54);
  const brazierEmberNuggetGeo = makeSculptedCharcoalGeo(0.036, 0, 8.2, 0.58);
  const brazierCharLogGeo = (() => {
    const g = new THREE.CylinderGeometry(0.030, 0.038, 0.34, 9, 5);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const rough = 1.0 + 0.16 * Math.sin(vy * 28.0 + Math.atan2(vz, vx) * 3.0);
      const bend = Math.sin(vy * 6.5) * 0.012;
      p.setXYZ(i, vx * rough + bend, vy, vz * rough);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return tracker.geo(g);
  })();
  const brazierCharBedGeo = (() => {
    // 满填铜篮内腔的自然凹凸炭床丘（外缘紧贴 r=0.355 镂空铜肋、中心起伏隆起）
    const g = new THREE.SphereGeometry(0.355, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const r = Math.hypot(vx, vz);
      const domeY = vy * 0.34;
      const bump = (Math.sin(vx * 24.0 + 0.7) * Math.cos(vz * 22.0 - 0.4) * 0.016
        + Math.sin((vx + vz) * 38.0) * 0.008) * Math.max(0.15, 1.0 - r / 0.38);
      p.setXYZ(i, vx, Math.max(0.0, domeY + bump), vz);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return tracker.geo(g);
  })();

  function createBronzeBrazier(x, z, scale = 1.0, isMain = false) {
    const bg = new THREE.Group();
    bg.position.set(x, 0, z);
    bg.scale.setScalar(scale);

    // 双阶倒角雪瓷八角石座 + 鎏金圈边与兽首托环
    const baseLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.41, 0.45, 0.055, 8)), mats.porcelainTrim);
    baseLow.position.y = 0.0275;
    const base = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.34, 0.39, 0.065, 8)), mats.porcelain);
    base.position.y = 0.085;
    const baseRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.015, 8, 24)), mats.antiqueGold);
    baseRing.rotation.x = Math.PI * 0.5;
    baseRing.position.y = 0.118;
    bg.add(baseLow, base, baseRing);

    // 三足优雅 S 曲黄铜兽爪支架 + 中央联结金环 + 悬垂宝珠
    const clawGeo = tracker.geo(new THREE.SphereGeometry(0.046, 8, 8));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI * 0.16;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.30, 0.11, sa * 0.30),
        new THREE.Vector3(ca * 0.17, 0.34, sa * 0.17),
        new THREE.Vector3(ca * 0.24, 0.58, sa * 0.24),
        new THREE.Vector3(ca * 0.39, 0.84, sa * 0.39),
        new THREE.Vector3(ca * 0.43, 0.99, sa * 0.43),
      ]);
      const legMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(legCurve, 16, 0.026, 8, false)), mats.brass);
      const claw = new THREE.Mesh(clawGeo, mats.gold);
      claw.scale.set(1.15, 0.7, 1.15);
      claw.position.set(ca * 0.31, 0.11, sa * 0.31);
      // 盆沿兽首鎏金环耳
      const ringEar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.068, 0.012, 8, 16)), mats.gold);
      ringEar.position.set(ca * 0.46, 0.90, sa * 0.46);
      ringEar.rotation.y = -a + Math.PI * 0.5;
      bg.add(legMesh, claw, ringEar);
    }
    const midStretcher = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.018, 8, 22)), mats.gold);
    midStretcher.rotation.x = Math.PI * 0.5;
    midStretcher.position.y = 0.42;
    const lowerDrop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.055, 0)), mats.gold);
    lowerDrop.scale.set(0.85, 1.45, 0.85);
    lowerDrop.position.y = 0.68;
    bg.add(midStretcher, lowerDrop);

    // 镂空浮雕黄铜火篮（车削底盏 + 12 根浮雕竖肋镂空盆壁 + 双层鎏金口沿，透出炽热炭火！）
    const lowerCup = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.32, 0.14, 0.16, 16)), mats.bronze);
    lowerCup.position.y = 0.78;
    const rimBot = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.022, 8, 24)), mats.antiqueGold);
    rimBot.rotation.x = Math.PI * 0.5;
    rimBot.position.y = 0.85;
    const rimTop = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.42, 0.032, 10, 28)), mats.gold);
    rimTop.rotation.x = Math.PI * 0.5;
    rimTop.position.y = 1.01;
    bg.add(lowerCup, rimBot, rimTop);

    const ribBarGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.011, 0.18, 6));
    for (let r = 0; r < 12; r++) {
      const a = (r / 12) * Math.PI * 2;
      const bar = new THREE.Mesh(ribBarGeo, r % 2 === 0 ? mats.gold : mats.brass);
      bar.position.set(Math.cos(a) * 0.375, 0.93, Math.sin(a) * 0.375);
      bar.rotation.z = -Math.cos(a) * 0.28;
      bar.rotation.x = Math.sin(a) * 0.28;
      bg.add(bar);
    }

    // 3A 龟裂焦炭堆 + 半焦硬木柴段 + 三阶燃烧梯度（外冷灰 → 中焦黑裂红 → 芯炽红余烬）
    const charTex = getCharcoalTextures();
    const bedMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b312d,
      ...(charTex.map ? { map: charTex.map } : {}),
      ...(carvedStoneNorm ? { normalMap: carvedStoneNorm, normalScale: new THREE.Vector2(0.55, 0.55) } : {}),
      ...(charTex.emissiveMap ? { emissiveMap: charTex.emissiveMap } : {}),
      emissive: new THREE.Color(0xc83a0c),
      emissiveIntensity: isMain ? 0.68 : 0.48,
      roughness: 0.94,
      metalness: 0.04,
    }));
    const coalMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2e130c,
      ...(charTex.emissiveMap ? { emissiveMap: charTex.emissiveMap } : {}),
      emissive: new THREE.Color(0xf04e12),
      emissiveIntensity: isMain ? 0.88 : 0.64,
      roughness: 0.86,
      metalness: 0.05,
    }));
    const charChunkMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2a2220,
      ...(charTex.map ? { map: charTex.map } : {}),
      ...(carvedStoneNorm ? { normalMap: carvedStoneNorm, normalScale: new THREE.Vector2(0.48, 0.48) } : {}),
      ...(charTex.emissiveMap ? { emissiveMap: charTex.emissiveMap } : {}),
      emissive: new THREE.Color(0xb82e08),
      emissiveIntensity: isMain ? 0.44 : 0.30,
      roughness: 0.94,
      metalness: 0.06,
    }));
    const coolAshChunkMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4b4340,
      ...(charTex.map ? { map: charTex.map } : {}),
      ...(carvedStoneNorm ? { normalMap: carvedStoneNorm, normalScale: new THREE.Vector2(0.40, 0.40) } : {}),
      emissive: new THREE.Color(0x521606),
      emissiveIntensity: 0.12,
      roughness: 0.96,
      metalness: 0.03,
    }));

    const charBed = new THREE.Mesh(brazierCharBedGeo, bedMat);
    charBed.position.y = 0.865;
    bg.add(charBed);

    // 22 块劈裂焦炭块分三圈错落堆成自然炭丘（严控外沿 r<=0.32 紧贴铜篮内壁，中心自然堆高至 y≈1.00）
    for (let ci = 0; ci < 22; ci++) {
      const layer = ci < 10 ? 0 : (ci < 17 ? 1 : 2);
      const countInLayer = layer === 0 ? 10 : (layer === 1 ? 7 : 5);
      const idxInLayer = layer === 0 ? ci : (layer === 1 ? ci - 10 : ci - 17);
      const a = (idxInLayer / countInLayer) * Math.PI * 2 + layer * 0.68 + ((ci % 3) - 1) * 0.12;
      const rad = layer === 0
        ? (0.245 + (ci % 3) * 0.022)
        : (layer === 1 ? (0.145 + (ci % 3) * 0.018) : (0.055 + (ci % 2) * 0.025));
      const yPos = layer === 0
        ? (0.918 + (ci % 3) * 0.008)
        : (layer === 1 ? (0.958 + (ci % 3) * 0.010) : (0.985 + (ci % 2) * 0.012));
      const useCoolAsh = layer === 0 && ci % 3 === 1;
      const chunk = new THREE.Mesh(
        ci % 2 === 0 ? brazierCharGeoA : brazierCharGeoB,
        useCoolAsh ? coolAshChunkMat : charChunkMat
      );
      chunk.position.set(Math.cos(a) * rad, yPos, Math.sin(a) * rad);
      chunk.rotation.set(ci * 0.72, ci * 1.15, ci * 0.48);
      chunk.scale.set(
        1.12 - (ci % 3) * 0.14,
        0.74 + (ci % 2) * 0.18,
        0.92 + (ci % 3) * 0.12
      );
      bg.add(chunk);
    }

    // 3 根交叉半焦硬木柴段（自然斜架于炭丘核心，两端不越盆沿 r<=0.32）
    const logSpecs = [
      { ang: 0.35, tilt: 1.24, rad: 0.075, y: 0.995, sx: 0.96, sy: 0.92 },
      { ang: 2.42, tilt: 1.18, rad: 0.082, y: 1.002, sx: 0.88, sy: 0.88 },
      { ang: 4.55, tilt: 1.28, rad: 0.070, y: 0.992, sx: 0.92, sy: 0.84 },
    ];
    for (let li = 0; li < logSpecs.length; li++) {
      const ls = logSpecs[li];
      const logMesh = new THREE.Mesh(brazierCharLogGeo, charChunkMat);
      logMesh.position.set(Math.cos(ls.ang) * ls.rad, ls.y, Math.sin(ls.ang) * ls.rad);
      logMesh.rotation.order = 'YXZ';
      logMesh.rotation.y = ls.ang + 0.52;
      logMesh.rotation.x = ls.tilt;
      logMesh.scale.set(ls.sx, ls.sy, ls.sx);
      bg.add(logMesh);
    }

    // 8 枚炭缝深处炽红熔金余烬粒（隐现于焦炭与木柴缝隙间）
    for (let ei = 0; ei < 8; ei++) {
      const a = (ei / 8) * Math.PI * 2 + 0.38;
      const rad = ei < 5 ? (0.12 + (ei % 2) * 0.045) : (0.04 + (ei % 2) * 0.025);
      const em = new THREE.Mesh(brazierEmberNuggetGeo, coalMat);
      em.position.set(Math.cos(a) * rad, 0.965 + (ei >= 5 ? 0.028 : 0.0), Math.sin(a) * rad);
      em.rotation.set(ei * 0.9, ei * 0.65, 0.32);
      em.scale.set(1.05, 0.56, 0.95);
      bg.add(em);
    }

    // 柔和贴炭内焰微晕（压低贴合炭丘避免圆蛋感，与 props.js 4 层有机焰舌无缝融合）
    const flames = [];
    const innerCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
      color: 0xffb85c,
      transparent: true,
      opacity: isMain ? 0.14 : 0.09,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const innerCore = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.11, 10, 8)), innerCoreMat);
    innerCore.scale.set(0.95, 0.72, 0.95);
    innerCore.position.set(0, 0.99, 0);
    bg.add(innerCore);
    flames.push({ mesh: innerCore, mat: innerCoreMat });

    group.add(bg);
    fireBraziers.push({ group: bg, coalMat, charChunkMat, bedMat, flames, sigilRing: null, isMain });
  }

  createBronzeBrazier(-1.1, 2.28, 1.0, true);     // 中央主祭台（靠近 fire_night_echo 交互点 -1.1, 1.5）
  // 东西翼圣火盆前移至 z=-2.16，彻底脱离起居室门框 (-15.06,-2.97)、西翼半圆边几 (-15.52,-2.54) 与厨房门框 (14.54,-2.97) 穿模！
  createBronzeBrazier(-15.12, -2.16, 0.85, false); // 西翼圣火盆
  createBronzeBrazier(-7.22, -2.08, 0.85, false);  // 中西圣火盆
  createBronzeBrazier(8.25, 2.28, 0.85, false);    // 中东圣火盆
  createBronzeBrazier(14.74, -2.16, 0.85, false);  // 东翼圣火盆

  // 交互道具 ②：「历代公爵肖像画廊考据」巴洛克车花雪瓷黄铜考据讲台（24段车削立柱+倒角书托+翻开谱系金边大典+羽毛笔）
  {
    const lg = new THREE.Group();
    lg.position.set(-10.15, 0, 1.58);
    lg.rotation.y = -0.35;
    const lBase = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0), new THREE.Vector2(0.33, 0), new THREE.Vector2(0.32, 0.045),
      new THREE.Vector2(0.24, 0.095), new THREE.Vector2(0.14, 0.15), new THREE.Vector2(0.09, 0.21),
    ], 20)), mats.porcelainTrim);
    const lBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.24, 0.013, 8, 22)), mats.gold);
    lBaseGold.rotation.x = Math.PI * 0.5;
    lBaseGold.position.y = 0.095;
    const lPole = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.082, 0.20), new THREE.Vector2(0.052, 0.34), new THREE.Vector2(0.088, 0.48),
      new THREE.Vector2(0.048, 0.62), new THREE.Vector2(0.044, 0.84), new THREE.Vector2(0.072, 0.92),
      new THREE.Vector2(0.105, 0.98),
    ], 18)), mats.brass);
    const lDeskPivot = new THREE.Group();
    lDeskPivot.position.set(0, 1.04, 0);
    lDeskPivot.rotation.x = 0.34;
    const lDesk = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.044, 0.44)), mats.walnut);
    const lDeskGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.66, 0.018, 0.46)), mats.gold);
    lDeskGold.position.y = -0.014;
    const lDeskLip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.64, 0.036, 0.024)), mats.gold);
    lDeskLip.position.set(0, 0.026, 0.21);
    const ledgerCover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.50, 0.020, 0.35)), mats.royalBlueVelvet);
    ledgerCover.position.set(0, 0.032, 0.0);
    const ledger = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.46, 0.026, 0.32)), mats.creamWood);
    ledger.position.set(0, 0.048, 0.0);
    const bookmark = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.032, 0.032, 0.35)), mats.crimsonVelvet);
    bookmark.position.set(0, 0.050, 0.0);
    lDeskPivot.add(lDesk, lDeskGold, lDeskLip, ledgerCover, ledger, bookmark);
    lg.add(lBase, lBaseGold, lPole, lDeskPivot);
    group.add(lg);
  }

  // 交互道具 ④：「拉动水晶吊灯总控金链」24段车削雪瓷雕花滑轮绞盘立柱与垂吊金链流苏（位于 9.75, 1.65）
  const winchHandleGroup = new THREE.Group();
  let winchWheel = null;
  {
    const wg = new THREE.Group();
    wg.position.set(9.75, 0, 1.65);
    const wBase = new THREE.Mesh(createBeveledSlabGeo(0.52, 0.16, 0.52, 0.022, 3), mats.porcelainTrim);
    wBase.position.y = 0.08;
    const wBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.20, 0.015, 8, 22)), mats.gold);
    wBaseGold.rotation.x = Math.PI * 0.5;
    wBaseGold.position.y = 0.17;
    const wCol = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.19, 0.16), new THREE.Vector2(0.14, 0.26), new THREE.Vector2(0.115, 0.42),
      new THREE.Vector2(0.135, 0.86), new THREE.Vector2(0.105, 1.28), new THREE.Vector2(0.155, 1.42),
      new THREE.Vector2(0.195, 1.50), new THREE.Vector2(0.165, 1.56),
    ], 22)), mats.porcelain);
    const wNeckRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.125, 0.016, 8, 22)), mats.gold);
    wNeckRing.rotation.x = Math.PI * 0.5;
    wNeckRing.position.y = 1.32;
    const wCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.19, 0.16, 0.06, 20)), mats.gold);
    wCap.position.y = 1.56;
    // 顶部黄铜滑轮齿轮 + 两侧支撑叉臂
    winchWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.165, 0.028, 10, 24)), mats.gold);
    winchWheel.position.set(0, 1.74, 0);
    [-0.042, 0.042].forEach((oz) => {
      const yoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.036, 0.22, 0.022)), mats.antiqueGold);
      yoke.position.set(0, 1.66, oz);
      wg.add(yoke);
    });
    const upChain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.016, 0.016, 7.86, 8)), mats.gold);
    upChain.position.set(0, 5.67, 0);
    const ceilPulleyPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.22, 0.26, 0.08, 16)), mats.gold);
    ceilPulleyPlate.position.set(0, 9.56, 0);
    const ceilPulleyYoke = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.14, 0.20, 0.08)), mats.antiqueGold);
    ceilPulleyYoke.position.set(0, 9.44, 0);
    const ceilPulleyWheel = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.11, 0.022, 8, 18)), mats.gold);
    ceilPulleyWheel.position.set(0, 9.34, 0);
    // 可拉动下坠的金色流苏拉环
    winchHandleGroup.position.set(-0.18, 1.32, 0);
    const pullCord = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8)), mats.gold);
    pullCord.position.y = 0.2;
    const pullRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.075, 0.018, 8, 18)), mats.gold);
    const tassel = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, -0.26), new THREE.Vector2(0.056, -0.25), new THREE.Vector2(0.044, -0.15),
      new THREE.Vector2(0.024, -0.09), new THREE.Vector2(0.032, -0.06), new THREE.Vector2(0.002, -0.04),
    ], 14)), mats.crimsonVelvet);
    winchHandleGroup.add(pullCord, pullRing, tassel);

    wg.add(wBase, wBaseGold, wCol, wNeckRing, wCap, winchWheel, upChain, ceilPulleyPlate, ceilPulleyYoke, ceilPulleyWheel, winchHandleGroup);
    group.add(wg);
  }

  // 交互道具 ⑤：「轻抚家族冰蓝纹章纪念柱」24段车削雪瓷鎏金古典纪念柱 + 旋转冰晶雪莲浮雕 + 地面冰蓝法阵（位于 -16.85, 1.72）
  const crestCrystalGroup = new THREE.Group();
  const crestRingMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const crestDecalMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: texLib.arcaneFloorDecal,
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const crestLight = new THREE.PointLight(0x7dd3fc, 0.85, 8.5, 1.6);
  crestLight.position.set(-16.85, 2.0, 1.72);
  group.add(crestLight);
  let crestWaveRing = null;
  {
    const cg = new THREE.Group();
    cg.position.set(-16.85, 0, 1.72);
    const cPlinth = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0), new THREE.Vector2(0.50, 0), new THREE.Vector2(0.49, 0.08),
      new THREE.Vector2(0.42, 0.15), new THREE.Vector2(0.34, 0.24), new THREE.Vector2(0.30, 0.30),
    ], 24)), mats.porcelainTrim);
    const cShaft = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.28, 0.29), new THREE.Vector2(0.26, 0.42), new THREE.Vector2(0.22, 0.56),
      new THREE.Vector2(0.24, 1.15), new THREE.Vector2(0.21, 1.62), new THREE.Vector2(0.29, 1.74),
      new THREE.Vector2(0.36, 1.82), new THREE.Vector2(0.33, 1.88),
    ], 24)), mats.porcelain);
    const cCapGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.34, 0.020, 8, 24)), mats.gold);
    cCapGold.rotation.x = Math.PI * 0.5;
    cCapGold.position.y = 1.82;
    const cBaseGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.35, 0.018, 8, 24)), mats.gold);
    cBaseGold.rotation.x = Math.PI * 0.5;
    cBaseGold.position.y = 0.26;
    // 冰蓝纹章浮雕徽盘 + 鎏金雕框
    const emblemFrame = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.26, 0.018, 8, 24)), mats.gold);
    emblemFrame.position.set(0, 1.12, 0.25);
    const emblemDisc = new THREE.Mesh(
      tracker.geo(new THREE.CircleGeometry(0.255, 24)),
      tracker.mat(new THREE.MeshBasicMaterial({ map: crestTex, transparent: true, side: THREE.DoubleSide }))
    );
    emblemDisc.position.set(0, 1.12, 0.255);
    // 顶部悬浮冰晶棱柱簇
    crestCrystalGroup.position.set(0, 2.26, 0);
    const coreGem = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.22, 0)), mats.iceCrystal);
    coreGem.scale.set(0.85, 1.45, 0.85);
    const orbitRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.36, 0.020, 8, 28)), crestRingMat);
    orbitRing.rotation.x = Math.PI * 0.38;
    crestCrystalGroup.add(coreGem, orbitRing);

    const floorDecal = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(2.6, 2.6)), crestDecalMat);
    floorDecal.rotation.x = -Math.PI * 0.5;
    floorDecal.position.y = 0.025;
    crestWaveRing = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.45, 0.58, 32)), crestRingMat);
    crestWaveRing.rotation.x = -Math.PI * 0.5;
    crestWaveRing.position.y = 0.032;

    cg.add(cPlinth, cShaft, cCapGold, cBaseGold, emblemFrame, emblemDisc, crestCrystalGroup, floorDecal, crestWaveRing);
    group.add(cg);

    // 后墙对应位置同步嵌装巨幅家族徽章浮雕（退贴 backDamask 实墙 z=-3.41 并配鎏金雕花底盘，零浮空！）
    const wallCrestBacking = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.76, 0.78, 0.026, 28)),
      mats.antiqueGold
    );
    wallCrestBacking.rotation.x = Math.PI * 0.5;
    wallCrestBacking.position.set(-15.9, 3.15, -3.402);
    const wallCrest = new THREE.Mesh(
      tracker.geo(new THREE.CircleGeometry(0.74, 28)),
      tracker.mat(new THREE.MeshBasicMaterial({ map: crestTex, transparent: true }))
    );
    wallCrest.position.set(-15.9, 3.15, -3.386);
    group.add(wallCrestBacking, wallCrest);
  }

  // =========================================================================
  // 阶段三 · 高质量化 (Polish)：火夜动态光源群 + 3 套高性能粒子系统
  // =========================================================================

  // 1. 火夜政变专属 3 盏长廊摇曳猩红火光点光源（日常态强度为 0）
  const fireLights = [-13.5, -1.1, 12.5].map((fx, i) => {
    const pl = new THREE.PointLight(0xff3d14, 0.0, 24, 1.45);
    pl.position.set(fx, 3.2, 0.4);
    group.add(pl);
    return { light: pl, phase: i * 2.1 };
  });

  // 2. 日常浮尘金粒系统（220 颗柔和漂浮光尘）
  const dustCount = 220;
  const dustPos = new Float32Array(dustCount * 3);
  const dustData = [];
  for (let i = 0; i < dustCount; i++) {
    const dx = (Math.random() - 0.5) * 48;
    const dy = 0.6 + Math.random() * 7.6;
    const dz = -2.8 + Math.random() * 5.6;
    dustPos[i * 3] = dx;
    dustPos[i * 3 + 1] = dy;
    dustPos[i * 3 + 2] = dz;
    dustData.push({ baseX: dx, y: dy, z: dz, phase: Math.random() * Math.PI * 2, spd: 0.14 + Math.random() * 0.2 });
  }
  const dustGeo = tracker.geo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfff0c2,
    size: 0.24,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // 3. 火夜上升火星粒子系统（360 颗炽热上升火星，火夜模式下漫天飞舞！）
  const emberCount = 360;
  const emberPos = new Float32Array(emberCount * 3);
  const emberData = [];
  for (let i = 0; i < emberCount; i++) {
    const ex = (Math.random() - 0.5) * 50;
    const ey = Math.random() * 9.0;
    const ez = -2.9 + Math.random() * 5.8;
    emberPos[i * 3] = ex;
    emberPos[i * 3 + 1] = ey;
    emberPos[i * 3 + 2] = ez;
    emberData.push({
      x: ex,
      y: ey,
      z: ez,
      vy: 0.9 + Math.random() * 1.9,
      sway: 0.35 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
    });
  }
  const emberGeo = tracker.geo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.leafSprite('ember'),
    color: 0xff9238,
    size: 0.38,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  group.add(emberPoints);

  // 3b. 火夜上升烟缕系统（14 缕半透明暗红烟雾随热浪盘旋升腾，日常态完全隐匿）
  const smokePlumes = [];
  const smokeMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex.glowDisc(),
    color: 0x5c1812,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  }));
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(smokeMat);
    const sx = -21 + i * 3.25;
    const sy = 1.2 + (i % 4) * 1.8;
    const sz = -1.6 + (i % 3) * 1.45;
    sp.position.set(sx, sy, sz);
    const sc = 3.2 + (i % 3) * 1.1;
    sp.scale.set(sc * 1.4, sc, 1);
    sp.visible = false;
    group.add(sp);
    smokePlumes.push({ sp, baseX: sx, y: sy, z: sz, speed: 0.42 + (i % 4) * 0.14, phase: i * 0.9 });
  }

  // 4. 交互特效爆闪粒子池（96 颗复用粒子，响应骑士擦亮、纹章觉醒、吊灯金辉等）
  const burstCount = 96;
  const burstPos = new Float32Array(burstCount * 3);
  const burstState = [];
  for (let i = 0; i < burstCount; i++) {
    burstPos[i * 3 + 1] = -99;
    burstState.push({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
  }
  const burstGeo = tracker.geo(new THREE.BufferGeometry());
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xfef08a,
    size: 0.32,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  group.add(burstPoints);

  function spawnBurst(cx, cy, cz, colorHex = 0xfef08a, count = 34, spread = 2.2) {
    burstMat.color.setHex(colorHex);
    let spawned = 0;
    for (let i = 0; i < burstCount && spawned < count; i++) {
      const p = burstState[i];
      if (p.life <= 0) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.55 + Math.random() * spread;
        p.x = cx + (Math.random() - 0.5) * 0.35;
        p.y = cy + (Math.random() - 0.5) * 0.35;
        p.z = cz + (Math.random() - 0.5) * 0.35;
        p.vx = Math.cos(ang) * spd;
        p.vy = 1.0 + Math.random() * 2.2;
        p.vz = Math.sin(ang) * spd;
        p.maxLife = 0.75 + Math.random() * 0.65;
        p.life = p.maxLife;
        spawned++;
      }
    }
  }

  // =========================================================================
  // 11 个权威出口传送门绑定 + 5 个深度微交互与发光地标环
  // =========================================================================
  const { portals, spawns, markers } = H.buildPortalsFromMeta(
    tracker,
    group,
    meta,
    PORTAL_OVERRIDES,
    SCENE_META.walkBounds
  );
  // 静态闲置时传送门地面光环极度克制柔淡（零刺眼霓虹圆环），玩家靠近时平滑浮现
  for (let i = 0; i < markers.length; i++) {
    const uOp = markers[i]?.ring?.material?.uniforms?.uOpacity;
    if (uOp) uOp.value = 0.055;
  }
  // 设定默认进入长廊的居中优雅出生点
  spawns.default = [0, 0.5];

  // 动态交互运行状态
  const state = {
    fireNightActive: false,
    fireNightMix: 0,
    portraitIdx: -1,
    knightFlash: 0,
    knightShake: 0,
    knightQuipIdx: 0,
    chandelierWaveTimer: -1,
    banquetBright: false,
    winchPull: 0,
    crestPulse: 0,
    crestMottoIdx: 0,
  };

  // 为 5 个微交互各配置专属地面发光微标
  const interactDefs = [
    {
      id: 'fire_night_echo',
      label: '火夜记忆回响机关',
      prompt: '按 [E] 触碰火夜记忆回响机关（切换日常雪瓷 / 政变火夜）',
      x: -1.1,
      z: 1.5,
      radius: 1.85,
      markerColor: 0xf97316,
      onInteract(api) {
        state.fireNightActive = !state.fireNightActive;
        if (state.fireNightActive) {
          api.playSfx('thunder');
          api.playSfx('fire');
          api.triggerAtmospherePulse({ color: 0xff3b18, intensity: 8.5, x: -1.1, y: 4.6, z: 0.6 });
          spawnBurst(-1.1, 1.3, 2.28, 0xff6b2b, 48, 3.0);
          api.notify('【转折点 · 政变火夜回响】窗外火海映红雪瓷长廊，漫天灼热火星自穹顶飘散而起……', 4600);
        } else {
          api.playSfx('crystal');
          api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 6.8, x: -1.1, y: 4.6, z: 0.6 });
          spawnBurst(-1.1, 1.3, 2.28, 0x93c5fd, 44, 2.6);
          api.notify('【雪瓷日常重归】清冷霜风吹散浓烟与火光，维斯特利亚祖先长廊重回安宁典雅的日光之中。', 4000);
        }
      },
    },
    {
      id: 'portrait_gallery',
      label: '历代公爵肖像画廊考据',
      prompt: '按 [E] 考据历代维斯特利亚公爵肖像画',
      x: -11.0,
      z: 1.1,
      radius: 1.85,
      markerColor: 0xfde68a,
      onInteract(api) {
        state.portraitIdx = (state.portraitIdx + 1) % PORTRAIT_LORE.length;
        const info = PORTRAIT_LORE[state.portraitIdx];
        const targetP = portraits[state.portraitIdx];
        api.playSfx('paper');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xfde68a, intensity: 4.8, x: targetP.x, y: 3.6, z: -1.8 });
        spawnBurst(targetP.x, 3.15, -2.95, 0xfef08a, 28, 1.8);
        api.notify(`【肖像考据 ${state.portraitIdx + 1}/6】${info.title}（${info.years}）：${info.desc}`, 5200);
      },
    },
    {
      id: 'silver_knight',
      label: '擦亮镀银骑士铠甲护手',
      prompt: '按 [E] 擦亮镀银骑士铠甲护手',
      x: 8.05,
      z: -1.18,
      radius: 1.65,
      markerColor: 0xe0f2fe,
      onInteract(api) {
        state.knightFlash = 1.0;
        state.knightShake = 1.0;
        const msg = KNIGHT_QUIPS[state.knightQuipIdx % KNIGHT_QUIPS.length];
        state.knightQuipIdx++;
        api.playSfx('bell');
        api.playSfx('crystal');
        api.triggerAtmospherePulse({ color: 0xe0f2fe, intensity: 5.2, x: 8.05, y: 2.0, z: -2.15 });
        spawnBurst(8.05, 1.55, -2.15, 0xfff5c0, 38, 2.4);
        api.notify(msg, 4200);
      },
    },
    {
      id: 'chandelier_wave',
      label: '拉动水晶吊灯总控金链',
      prompt: '按 [E] 拉动水晶吊灯总控金链',
      x: 8.9,
      z: 1.3,
      radius: 1.85,
      markerColor: 0xfbbf24,
      onInteract(api) {
        state.chandelierWaveTimer = 0.0;
        state.winchPull = 1.0;
        state.banquetBright = !state.banquetBright;
        api.playSfx('magic');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xffd97d, intensity: 6.4, x: 8.9, y: 5.5, z: 0.4 });
        spawnBurst(9.75, 1.68, 1.65, 0xfde047, 36, 2.2);
        api.notify(
          state.banquetBright
            ? '拉动总控金链！五盏水晶枝形吊灯自西向东逐次绽放盛典金辉，五十米拱廊流光溢彩！'
            : '轻拉总控金链，五盏吊灯如波浪般柔光流转，切换回静谧柔和的日常烛火亮度。',
          4400
        );
      },
    },
    {
      id: 'crest_pillar',
      label: '轻抚家族冰蓝纹章纪念柱',
      prompt: '按 [E] 轻抚家族冰蓝纹章纪念柱',
      x: -16.0,
      z: 1.3,
      radius: 1.85,
      markerColor: 0x38bdf8,
      onInteract(api) {
        state.crestPulse = 1.0;
        const motto = CREST_MOTTOS[state.crestMottoIdx % CREST_MOTTOS.length];
        state.crestMottoIdx++;
        api.playSfx('crystal');
        api.triggerAtmospherePulse({ color: 0x38bdf8, intensity: 5.8, x: -16.85, y: 2.3, z: 1.72 });
        spawnBurst(-16.85, 2.25, 1.72, 0x7dd3fc, 40, 2.4);
        api.notify(motto, 4600);
      },
    },
  ];

  // 为主圣火盆交互点（fire_night_echo）定制纯径向羽化无硬边暖光晕（彻底消除地板橙色锐利细圆环！）
  function createSoftBrazierFloorGlow(radius = 0.68) {
    const g = new THREE.Group();
    const glowMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0xe69a50) },
        uAccent: { value: new THREE.Color(0xffe2ae) },
        uOpacity: { value: 0.06 },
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
        uniform vec3 uAccent;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r >= 1.0) discard;
          float breath = 0.94 + 0.06 * sin(uTime * 2.2);
          float core = exp(-r * r * 4.5);
          float veil = exp(-r * r * 1.95) * 0.45;
          float edgeFade = 1.0 - smoothstep(0.58, 1.0, r);
          float alpha = clamp((core * 0.62 + veil) * edgeFade * uOpacity * breath, 0.0, 0.30);
          if (alpha < 0.003) discard;
          vec3 col = mix(uColor, uAccent, core * 0.52);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const ring = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(radius * 2.0, radius * 2.0, 1, 1)), glowMat);
    ring.name = 'hallway_brazier_soft_floor_glow';
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.015;
    ring.renderOrder = 3;
    g.add(ring);
    return {
      group: g,
      ring,
      update(elapsed) {
        glowMat.uniforms.uTime.value = elapsed;
      },
    };
  }

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const isSoftBrazier = d.id === 'fire_night_echo';
    const mk = isSoftBrazier
      ? createSoftBrazierFloorGlow(0.68)
      : H.createFloorMarker(tracker, { color: d.markerColor, radius: 0.62, isPortal: false, opacity: 0.05 });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: d.z, softGlow: isSoftBrazier });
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

  // NPC 彩蛋：长姐贝阿特丽丝（位于 -6.0, 0.7）
  const npcs = [
    {
      spriteId: 'beatrice',
      name: '贝阿特丽丝',
      x: -6.0,
      z: 0.7,
      facing: 1,
      height: 2.45,
      greeting: '希尔维亚，长廊里刚换上了新的琉璃烛盏。别跑太快，小心绊到绯红长毯的流苏。',
    },
  ];

  // 复用临时颜色对象（update 零 GC 分配）
  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const colNormalGlass = new THREE.Color(0xffffff);
  const colFireGlass = new THREE.Color(0xff3814);
  const colFireShaft = new THREE.Color(0xff4c1a);

  // =========================================================================
  // 实时帧更新：昼夜天气联动 + 火夜双态平滑插值 + 全部机关/粒子驱动
  // =========================================================================
  function update(dt, elapsed, env) {
    const safeDt = Math.min(dt, 0.08);

    // 1. 传送门与微交互地面微标：闲置态极度柔和隐匿（~0.045–0.055），玩家靠近时平滑浮现
    const hasPlayer = env && typeof env.playerX === 'number' && typeof env.playerZ === 'number';
    for (let i = 0; i < markers.length; i++) {
      markers[i].update(elapsed + i * 0.35);
      const uOp = markers[i]?.ring?.material?.uniforms?.uOpacity;
      if (uOp && portals[i]) {
        const dist = hasPlayer ? Math.hypot(env.playerX - portals[i].x, env.playerZ - portals[i].z) : 99;
        const prox = THREE.MathUtils.clamp(1.0 - (dist - 1.5) / 3.3, 0.0, 1.0);
        uOp.value = 0.048 + prox * 0.27 + 0.008 * Math.sin(elapsed * 2.2 + i * 0.35);
      }
    }
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed + i * 0.6);
      const uOp = im.mk?.ring?.material?.uniforms?.uOpacity;
      if (uOp) {
        const dist = hasPlayer ? Math.hypot(env.playerX - im.x, env.playerZ - im.z) : 99;
        const prox = THREE.MathUtils.clamp(1.0 - (dist - 1.4) / 3.2, 0.0, 1.0);
        if (im.softGlow) {
          uOp.value = 0.055 + prox * 0.145 + 0.008 * Math.sin(elapsed * 2.2 + i * 0.6);
        } else {
          uOp.value = 0.042 + prox * 0.26 + 0.008 * Math.sin(elapsed * 2.4 + i * 0.6);
        }
      }
    }

    // 2. 火夜记忆回响双形态丝滑混合
    const fireTarget = state.fireNightActive ? 1.0 : 0.0;
    state.fireNightMix += (fireTarget - state.fireNightMix) * Math.min(1, safeDt * 2.4);
    const fm = state.fireNightMix;

    // 3. 窗外透视景深盒响应昼夜、雷暴与火夜状态
    const skyTopHex = env.nightFactor > 0.5 ? 0x0b1736 : env.duskFactor > 0.45 ? 0x3b275c : 0x5aa0eb;
    const skyBotHex = env.nightFactor > 0.5 ? 0x264178 : env.duskFactor > 0.45 ? 0xff9f68 : 0xf7ebd9;
    tmpColA.setHex(skyTopHex);
    tmpColB.setHex(skyBotHex);
    for (let i = 0; i < vistaMats.length; i++) {
      const vm = vistaMats[i];
      vm.uniforms.uTime.value = elapsed;
      vm.uniforms.uSkyTop.value.copy(tmpColA);
      vm.uniforms.uSkyBot.value.copy(tmpColB);
      vm.uniforms.uFireMix.value = fm;
      vm.uniforms.uLightning.value = env.lightningFlash || 0;
    }

    // 4. 5 扇极简贵族冰晶菱格铅条高窗与清透晨光束 + 地面菱格光斑同步更新（火夜无缝转猩红）
    const winTintHex = env.nightFactor > 0.5 ? 0x9ec8f8 : env.duskFactor > 0.45 ? 0xffe8cc : 0xdcf0ff;
    for (let i = 0; i < gothicWindows.length; i++) {
      const gwItem = gothicWindows[i];
      const { handle } = gwItem;
      handle.update(elapsed, env);
      if (fm > 0.01) {
        const pulse = 0.86 + 0.14 * Math.sin(elapsed * 8.4 + i * 1.7);
        const cScale = gwItem.centerEmScale || 1.0;
        handle.glassMat.emissive.setHex(winTintHex).lerp(colFireGlass, fm);
        handle.glassMat.emissiveIntensity = (0.34 + env.sunFactor * 0.09) * cScale * (1 - fm) + (1.35 * pulse) * fm;
        if (handle.shaft) {
          const baseCol = env.duskFactor > 0.45
            ? 0xffc694
            : env.nightFactor > 0.5
              ? 0x8cc8fc
              : 0xdcf0ff;
          tmpColA.setHex(baseCol).lerp(colFireShaft, fm);
          const baseOp = 0.08 + env.sunFactor * 0.05 + env.duskFactor * 0.05 + env.nightFactor * 0.04;
          const fireOp = (0.20 + 0.06 * pulse) * fm + baseOp * (1 - fm);
          handle.shaft.setState(tmpColA, fireOp, elapsed);
        }
      } else {
        handle.glassMat.emissive.setHex(winTintHex);
      }
    }
    if (floorCaustics && typeof floorCaustics.update === 'function') {
      floorCaustics.setOpacity(0.56 * (1 - fm * 0.55));
      floorCaustics.update(elapsed, env);
    }

    // 5. 走廊动态火夜点光源与 5 尊三足镂空圣火盆柔焰
    for (let i = 0; i < fireLights.length; i++) {
      const fl = fireLights[i];
      const dance = 0.78 + 0.22 * Math.sin(elapsed * 11.5 + fl.phase) + 0.12 * Math.cos(elapsed * 17.3 + i);
      fl.light.intensity = fm * 5.2 * dance;
    }
    for (let i = 0; i < fireBraziers.length; i++) {
      const b = fireBraziers[i];
      const baseLevel = b.isMain ? 0.34 : 0.22;
      const lvl = baseLevel + fm * (1.25 - baseLevel);
      const emberPulse = 0.88 + 0.12 * Math.sin(elapsed * 4.5 + i * 1.7);
      b.coalMat.emissiveIntensity = (0.58 + lvl * 1.05) * emberPulse;
      if (b.bedMat) b.bedMat.emissiveIntensity = (0.40 + lvl * 0.82) * emberPulse;
      if (b.charChunkMat) b.charChunkMat.emissiveIntensity = (0.24 + lvl * 0.58) * emberPulse;
      for (let j = 0; j < b.flames.length; j++) {
        const f = b.flames[j];
        f.mat.opacity = Math.min(0.32, lvl * 0.26);
        const s = 0.62 + lvl * 0.44;
        f.mesh.scale.set(
          0.95 * s * (0.92 + 0.12 * Math.sin(elapsed * 9.5 + i + j * 1.9)),
          0.72 * s * (0.88 + 0.20 * Math.sin(elapsed * 12.5 + i * 2 + j * 1.5)),
          0.95 * s * (0.92 + 0.10 * Math.cos(elapsed * 8.5 + j))
        );
      }
    }

    // 6. 5 盏锻金切角水晶枝形吊灯 + 从左至右波浪点亮金辉特效
    if (state.chandelierWaveTimer >= 0) {
      state.chandelierWaveTimer += safeDt;
      if (state.chandelierWaveTimer > 4.2) state.chandelierWaveTimer = -1;
    }
    const baseChBoost = (state.banquetBright ? 1.42 : 0.94) + env.nightFactor * 0.24 + env.duskFactor * 0.14;
    for (let i = 0; i < chandeliers.length; i++) {
      const ch = chandeliers[i];
      let waveExtra = 0;
      if (state.chandelierWaveTimer >= 0) {
        const waveCenter = i * 0.38 + 0.2;
        const dist = Math.abs(state.chandelierWaveTimer - waveCenter);
        if (dist < 0.72) {
          waveExtra = Math.cos((dist / 0.72) * Math.PI * 0.5) * 1.35;
        }
      }
      const targetBoost = Math.max(0.55, (baseChBoost + waveExtra) * (1 - fm * 0.25));
      ch.boost += (targetBoost - ch.boost) * Math.min(1, safeDt * 6.5);
      ch.handle.setBoost(ch.boost);
      ch.handle.update(elapsed + i * 0.8);
      if (ch.crystalMat) {
        if (ch.crystalMat.uniforms && ch.crystalMat.uniforms.uOpacity) {
          ch.crystalMat.uniforms.uOpacity.value = Math.min(0.96, 0.82 + ch.boost * 0.08);
        } else if (typeof ch.crystalMat.emissiveIntensity === 'number') {
          ch.crystalMat.emissiveIntensity = 0.26 + ch.boost * 0.28;
        }
      }
      ch.haloMat.opacity = Math.min(0.36, 0.10 + ch.boost * 0.11);
      ch.haloMat.color.setHex(fm > 0.5 ? 0xff7a3d : 0xffdf94);
      const hs = 2.05 + ch.boost * 0.36;
      ch.halo.scale.set(hs, hs, 1);
    }

    // 绞盘拉环回弹与滑轮转动
    if (state.winchPull > 0.001) {
      state.winchPull = Math.max(0, state.winchPull - safeDt * 1.4);
      winchHandleGroup.position.y = 1.32 - Math.sin(state.winchPull * Math.PI) * 0.34;
      if (winchWheel) winchWheel.rotation.z += safeDt * state.winchPull * 9.5;
    } else {
      winchHandleGroup.position.y = 1.32;
    }

    // 7. 6 幅历代公爵油画肖像逐幅射灯考据高亮（基础 emissiveIntensity 保持 0.16 确保伦勃朗质感通透）
    if (state.portraitIdx >= 0) {
      const activeP = portraits[state.portraitIdx];
      portraitSpotLight.position.x += (activeP.x - portraitSpotLight.position.x) * Math.min(1, safeDt * 7.5);
      portraitSpotLight.intensity += (3.4 - portraitSpotLight.intensity) * Math.min(1, safeDt * 5.0);
    }
    for (let i = 0; i < portraits.length; i++) {
      const p = portraits[i];
      const active = i === state.portraitIdx ? 1.0 : 0.0;
      p.highlight += (active - p.highlight) * Math.min(1, safeDt * 6.0);
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 4.2 + i);
      p.canvasMat.emissiveIntensity = 0.16 + p.highlight * 0.24 * pulse;
      p.auraMat.opacity = p.highlight * 0.38 * pulse;
      p.glowMat.opacity = 0.18 + env.nightFactor * 0.12 + p.highlight * 0.36 * pulse;
      const gs = 1.48 + p.highlight * 0.55;
      p.glowSp.scale.set(gs, gs * 1.12, 1);
    }

    // 8. 镀银骑士铠甲微晃震颤与银白流光爆闪
    if (state.knightFlash > 0.001 || state.knightShake > 0.001) {
      state.knightFlash = Math.max(0, state.knightFlash - safeDt * 0.85);
      state.knightShake = Math.max(0, state.knightShake - safeDt * 1.35);
      heroKnight.armorBody.rotation.z = Math.sin(elapsed * 38.0) * 0.055 * state.knightShake;
      heroKnight.armorBody.rotation.y = Math.cos(elapsed * 26.0) * 0.06 * state.knightShake;
      heroKnight.armorMat.emissiveIntensity = 0.02 + state.knightFlash * 1.35;
      if (heroKnight.sheenSprite) {
        heroKnight.sheenSprite.material.opacity = state.knightFlash * 0.82;
        const sc = 1.8 + (1.0 - state.knightFlash) * 1.2;
        heroKnight.sheenSprite.scale.set(sc, sc, 1);
      }
    } else {
      heroKnight.armorBody.rotation.set(0, 0, 0);
      heroKnight.armorMat.emissiveIntensity = 0.02;
      if (heroKnight.sheenSprite) heroKnight.sheenSprite.material.opacity = 0;
    }

    // 9. 家族冰蓝纹章纪念柱脉动与法阵旋转
    if (state.crestPulse > 0.001) {
      state.crestPulse = Math.max(0, state.crestPulse - safeDt * 0.65);
    }
    crestCrystalGroup.rotation.y = elapsed * (0.85 + state.crestPulse * 3.8);
    crestCrystalGroup.position.y = 2.26 + Math.sin(elapsed * 2.2) * 0.07;
    crestLight.intensity = 0.75 + env.nightFactor * 0.5 + state.crestPulse * 3.6;
    crestDecalMat.opacity = 0.055 + 0.025 * Math.sin(elapsed * 2.4) + state.crestPulse * 0.58;
    if (crestWaveRing) {
      const waveProg = 1.0 - state.crestPulse;
      const rScale = state.crestPulse > 0.01 ? (1.0 + waveProg * 3.6) : (1.0 + 0.05 * Math.sin(elapsed * 2.5));
      crestWaveRing.scale.setScalar(rScale);
      crestRingMat.opacity = state.crestPulse > 0.01 ? state.crestPulse * 0.82 : 0.065;
    }

    // 10. 立体布料挂旗、盆栽弧叶蕨类与多褶天鹅绒帷幔微摆 + 门缝灯光与桌面烛苗摇曳
    const draft = 0.015 + (env.windStrength || 0.25) * 0.045 + fm * 0.05;
    for (let i = 0; i < hangingBanners.length; i++) {
      const hb = hangingBanners[i];
      if (hb.handle && typeof hb.handle.update === 'function') {
        hb.handle.update(elapsed + hb.phase, env);
      } else {
        hb.group.rotation.x = Math.sin(elapsed * 1.7 + hb.phase) * draft;
      }
    }
    for (let i = 0; i < drapedCurtainHandles.length; i++) {
      const dc = drapedCurtainHandles[i];
      if (dc.handle && typeof dc.handle.update === 'function') {
        dc.handle.update(elapsed + dc.phase, env);
      }
    }
    for (let i = 0; i < fernSwayGroups.length; i++) {
      const fs = fernSwayGroups[i];
      fs.group.rotation.z = Math.sin(elapsed * 1.45 + fs.phase) * draft * 0.65;
      fs.group.rotation.x = Math.cos(elapsed * 1.15 + fs.phase) * draft * 0.45;
    }
    for (let i = 0; i < curtainSwayGroups.length; i++) {
      const cs = curtainSwayGroups[i];
      cs.group.rotation.z = Math.sin(elapsed * 1.2 + cs.phase) * draft * 0.22 * cs.side;
    }
    for (let i = 0; i < cellarFlameCones.length; i++) {
      const cf = cellarFlameCones[i];
      cf.scale.set(
        0.9 + 0.16 * Math.sin(elapsed * 12 + i * 2.1),
        0.85 + 0.28 * Math.sin(elapsed * 14.5 + i * 1.4),
        0.9 + 0.16 * Math.cos(elapsed * 11 + i)
      );
    }
    for (let i = 0; i < doorGlowMats.length; i++) {
      const dg = doorGlowMats[i];
      const boost = 0.75 + env.nightFactor * 0.45 + env.duskFactor * 0.25;
      if (dg.baseEmissive !== undefined) dg.mat.emissiveIntensity = dg.baseEmissive * boost;
      if (dg.baseOp !== undefined) dg.mat.opacity = Math.min(0.85, dg.baseOp * boost);
    }

    // 11. 浮尘金粒、火夜上升火星与交互爆发粒子物理推进
    dustMat.opacity = Math.max(0.08, (0.48 + env.sunFactor * 0.18 + env.duskFactor * 0.16) * (1 - fm * 0.72));
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      const d = dustData[i];
      d.y += d.spd * safeDt * 0.38;
      if (d.y > 8.4) d.y = 0.5;
      dArr[i * 3] = d.baseX + Math.sin(elapsed * 0.55 + d.phase) * 0.48;
      dArr[i * 3 + 1] = d.y;
      dArr[i * 3 + 2] = d.z + Math.cos(elapsed * 0.45 + d.phase) * 0.24;
    }
    dustGeo.attributes.position.needsUpdate = true;

    emberMat.opacity = fm * 0.92;
    emberPoints.visible = fm > 0.015;
    if (emberPoints.visible) {
      const eArr = emberGeo.attributes.position.array;
      for (let i = 0; i < emberCount; i++) {
        const e = emberData[i];
        e.y += e.vy * safeDt * (0.85 + fm * 0.65);
        e.x += Math.sin(elapsed * 2.2 + e.phase) * e.sway * safeDt;
        if (e.y > 9.2) {
          e.y = 0.15 + Math.random() * 0.6;
          e.x = (Math.random() - 0.5) * 48;
          e.z = -2.8 + Math.random() * 5.6;
        }
        eArr[i * 3] = e.x;
        eArr[i * 3 + 1] = e.y;
        eArr[i * 3 + 2] = e.z;
      }
      emberGeo.attributes.position.needsUpdate = true;
    }

    // 火夜上升烟缕与壁柱壁灯暖光同步更新
    smokeMat.opacity = fm * 0.32;
    for (let i = 0; i < smokePlumes.length; i++) {
      const sm = smokePlumes[i];
      sm.sp.visible = fm > 0.02;
      if (sm.sp.visible) {
        sm.y += sm.speed * safeDt * (1.0 + fm * 0.8);
        if (sm.y > 8.9) sm.y = 0.9;
        sm.sp.position.set(sm.baseX + Math.sin(elapsed * 0.9 + sm.phase) * 0.85, sm.y, sm.z);
      }
    }
    for (let i = 0; i < sconceGlowMats.length; i++) {
      const sgEntry = sconceGlowMats[i];
      const flk = 0.93 + 0.07 * Math.sin(elapsed * 7.8 + i * 1.9);
      const lvl = 0.38 + env.duskFactor * 0.26 + env.nightFactor * 0.40 + fm * 0.24;
      sgEntry.mat.opacity = Math.min(0.88, lvl * flk);
      sgEntry.mat.color.setHex(fm > 0.5 ? 0xff7034 : 0xffd782);
      if (sgEntry.coreMat) {
        sgEntry.coreMat.opacity = Math.min(0.92, (0.44 + env.duskFactor * 0.20 + env.nightFactor * 0.32 + fm * 0.18) * flk);
        sgEntry.coreMat.color.setHex(fm > 0.5 ? 0xffa654 : 0xfff3c4);
      }
      if (sgEntry.washMat) {
        sgEntry.washMat.opacity = Math.min(0.42, (0.16 + env.duskFactor * 0.11 + env.nightFactor * 0.16 + fm * 0.10) * flk);
        sgEntry.washMat.color.setHex(fm > 0.5 ? 0xff6228 : 0xffbe62);
      }
    }

    const bArr = burstGeo.attributes.position.array;
    let anyBurst = false;
    for (let i = 0; i < burstCount; i++) {
      const p = burstState[i];
      if (p.life > 0) {
        anyBurst = true;
        p.life -= safeDt;
        p.vy -= 2.4 * safeDt;
        p.x += p.vx * safeDt;
        p.y += p.vy * safeDt;
        p.z += p.vz * safeDt;
        if (p.life <= 0) {
          bArr[i * 3 + 1] = -99;
        } else {
          bArr[i * 3] = p.x;
          bArr[i * 3 + 1] = p.y;
          bArr[i * 3 + 2] = p.z;
        }
      }
    }
    if (anyBurst) burstGeo.attributes.position.needsUpdate = true;
  }

  function dispose() {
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
