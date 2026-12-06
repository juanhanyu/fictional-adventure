(function(global){
'use strict';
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

const SCENE_META = {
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

function buildScene(THREE, ctx) {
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

global.__WORLD3D_SCENES__ = global.__WORLD3D_SCENES__ || Object.create(null);
global.__WORLD3D_SCENES__["hallway"] = { SCENE_META: SCENE_META, buildScene: buildScene };
global.__WORLD3D_LAYERS__ = global.__WORLD3D_LAYERS__ || {};
global.__WORLD3D_LAYERS__["hallway"] = {
  far: (function(){
'use strict';
/**
 * js/world3d/layers/hallway/far.js
 * Step B 远景层专精增强 — 公爵府 · 祖先画廊长廊（hallway）
 *
 * 严格零 import 约束：统一通过 (THREE, ctx, built) 与 ctx.H / ctx.worldTex 协作。
 * 核心层次：
 * 1. 后墙 5 扇哥特高窗与露台/中庭双法式拱门实景透窗开孔 + 深石窗框内壁（dispose 完整复原）
 * 2. 长廊后墙外侧（全弧严格 z < backWallZ - 1.2）微弧全景画幅 hallway_far.webp + 窗外露台雪瓷栏杆与冷雾远景层次
 * 3. 沿 5 扇哥特高窗及双拱门斜射入廊的多层冰蓝/暖金体积光尘（H.createSunbeamDustMotes）+ 窗外漂雪/星尘微光 + 深廊余光
 * 4. 实时响应昼夜（dawn/dusk/night）、闪电、风速、相机视差及 hallway.js「火夜记忆回响」双形态无缝切换
 */

const BACK_WALL_Z = -3.56;

// 与 hallway.js 中 5 扇极简贵族冰晶菱格铅条高窗完全对齐的精确规格
const GOTHIC_WINDOWS = [
  { x: -18.2, y: 6.7, w: 2.4, h: 3.2, theme: 'minimal', az: 0.18 },
  { x: -8.6, y: 6.7, w: 2.5, h: 3.2, theme: 'minimal', az: 0.12 },
  { x: 1.4, y: 7.40, w: 2.9, h: 2.92, theme: 'minimal', az: 0.0 },
  { x: 11.4, y: 6.7, w: 2.5, h: 3.2, theme: 'minimal', az: -0.14 },
  { x: 19.6, y: 6.7, w: 2.35, h: 3.2, theme: 'minimal', az: -0.2 },
];

// 与 hallway.js 中露台法式门(-3.6)与中庭花园大拱门(1.4)严格内缩防漏缝的拱门净口规格
const LOWER_ARCH_OPENINGS = [
  { id: 'balcony', cx: -3.6, halfW: 1.02, springY: 3.25, radius: 1.02, clipTopY: 4.32 },
  { id: 'garden', cx: 1.4, halfW: 1.3, springY: 3.55, radius: 1.3, clipTopY: 4.60 },
];

function enhanceFar(THREE, ctx, built) {
  const { H, worldTex } = ctx;
  const sceneMeta = ctx.sceneMeta || ctx.meta || {};
  const camMeta = sceneMeta.camera || { minX: -17.5, maxX: 17.5 };
  const isSoftware = !!ctx.isSoftware;

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'hallway_layer_far';

  // 用于 dispose() 时 100% 无损恢复 hallway.js 原始可见性与材质属性
  const restorers = [];

  // ---------------------------------------------------------------------------
  // 1. 探测 hallway.js 既有后墙、高窗玻璃与双拱门景深面，执行无损实景透窗改造
  // ---------------------------------------------------------------------------
  const found = {
    backClerestory: null,
    backDamask: null,
    backWainscot: null,
    baseboard: null,
    chairRail: null,
    chairGold: null,
    midCornice: null,
    midGold: null,
    gothicPanes: [],
    vistaPlanes: [],
  };

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpWorld = new THREE.Vector3();

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpWorld);

      if (obj.name === 'hallway_midCornice') {
        found.midCornice = obj;
        return;
      }
      if (obj.name === 'hallway_midGold') {
        found.midGold = obj;
        return;
      }
      if (obj.name === 'hallway_gothic_lancet_pane') {
        found.gothicPanes.push(obj);
        return;
      }

      if (gType === 'BoxGeometry' && (Math.abs((params.width || 0) - 53.4) < 0.15 || Math.abs((params.width || 0) - 51.1) < 0.15)) {
        const h = params.height || 0;
        if (Math.abs(h - 5.1) < 0.08 && Math.abs(tmpWorld.y - 7.15) < 0.1) {
          found.backClerestory = obj;
        } else if (Math.abs(h - 2.95) < 0.08 && Math.abs(tmpWorld.y - 3.125) < 0.1) {
          found.backDamask = obj;
        } else if (Math.abs(h - 1.65) < 0.08 && Math.abs(tmpWorld.y - 0.825) < 0.1) {
          found.backWainscot = obj;
        } else if (Math.abs(h - 0.32) < 0.04 && Math.abs(tmpWorld.y - 0.16) < 0.06) {
          found.baseboard = obj;
        } else if (Math.abs(h - 0.16) < 0.04 && Math.abs(tmpWorld.y - 1.68) < 0.06) {
          found.chairRail = obj;
        } else if (Math.abs(h - 0.045) < 0.02 && Math.abs(tmpWorld.y - 1.77) < 0.06) {
          found.chairGold = obj;
        } else if (Math.abs(h - 0.24) < 0.04 && Math.abs(tmpWorld.y - 4.58) < 0.06) {
          found.midCornice = obj;
        } else if (Math.abs(h - 0.06) < 0.025 && Math.abs(tmpWorld.y - 4.725) < 0.06) {
          found.midGold = obj;
        }
        return;
      }

      if (
        (gType === 'PlaneGeometry' || gType === 'ShapeGeometry') &&
        obj.material &&
        (obj.material.isMeshStandardMaterial || obj.material.isMeshPhysicalMaterial) &&
        obj.material.emissiveMap &&
        tmpWorld.y > 5.0 &&
        Math.abs(tmpWorld.z - (-3.32)) < 0.25
      ) {
        found.gothicPanes.push(obj);
        return;
      }

      if (
        gType === 'PlaneGeometry' &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uFireMix
      ) {
        found.vistaPlanes.push(obj);
      }
    });
  }

  // 共享深石窗框内壁与冷调建筑石材材质（哑光颗粒石面 roughness=0.74，彻底消除塑料反光）
  const farPlasterNorm = worldTex && worldTex.normals ? worldTex.normals.plaster : null;
  const farPlasterRough = worldTex && worldTex.roughness ? worldTex.roughness.plaster : null;
  const farMarbleNorm = worldTex && worldTex.normals ? worldTex.normals.marble : null;
  const farMarbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const farIronNorm = worldTex && worldTex.normals ? worldTex.normals.iron : null;
  const farIronRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;
  const revealStoneMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe5f2,
    ...(farPlasterNorm ? { normalMap: farPlasterNorm, normalScale: new THREE.Vector2(0.46, 0.46) } : {}),
    ...(farPlasterRough ? { roughnessMap: farPlasterRough } : {}),
    roughness: 0.74,
    metalness: 0.03,
    side: THREE.DoubleSide,
  }));
  const revealTrimGoldMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xd8bc7a,
    ...(farIronNorm ? { normalMap: farIronNorm, normalScale: new THREE.Vector2(0.30, 0.30) } : {}),
    ...(farIronRough ? { roughnessMap: farIronRough } : {}),
    roughness: 0.28,
    metalness: 0.90,
    envMapIntensity: 1.35,
  }));
  const archGlassSheenMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.12,
    roughness: 0.1,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  }));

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

  // 1a. 高窗层后墙精准开孔（保留原石墙材质与 1:1 无缝 UV 平铺，5 扇高窗全开透窗）
  if (found.backClerestory) {
    hideTemporarily(found.backClerestory);

    const wallMinX = -26.7;
    const wallWidth = 53.4;
    const wallMinY = 4.6;
    const wallHeight = 5.1;

    const gar = LOWER_ARCH_OPENINGS[1];
    const garNotchAng = Math.asin((wallMinY - gar.springY) / gar.radius);
    const garNotchDx = gar.radius * Math.cos(garNotchAng);

    const clereShape = new THREE.Shape();
    clereShape.moveTo(wallMinX, wallMinY);
    // 沿中庭花园大拱门扇窗顶弧（y = 4.60..4.85）精准挖出半圆拱缺口，完整透出拱顶扇窗！
    clereShape.lineTo(gar.cx - garNotchDx, wallMinY);
    clereShape.absarc(gar.cx, gar.springY, gar.radius, Math.PI - garNotchAng, garNotchAng, true);
    clereShape.lineTo(wallMinX + wallWidth, wallMinY);
    clereShape.lineTo(wallMinX + wallWidth, wallMinY + wallHeight);
    clereShape.lineTo(wallMinX, wallMinY + wallHeight);
    clereShape.closePath();

    const revealDepth = 0.56;
    const revealCenterZ = -3.60;
    const revealThick = 0.09;

    for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
      const ws = GOTHIC_WINDOWS[i];
      // 内缩 0.035m 确保孔洞边缘完全藏于哥特石框后，零侧视漏缝
      const x0 = ws.x - ws.w * 0.5 + 0.035;
      const x1 = ws.x + ws.w * 0.5 - 0.035;
      const y0 = ws.y - ws.h * 0.5 + 0.035;
      const y1 = ws.y + ws.h * 0.5 - 0.03;

      const hole = new THREE.Path();
      hole.moveTo(x0, y0);
      hole.lineTo(x0, y1);
      hole.lineTo(x1, y1);
      hole.lineTo(x1, y0);
      hole.closePath();
      clereShape.holes.push(hole);

      // 四周厚重石砌深窗洞内衬（避免从侧角看出单面纸片感）
      const openW = x1 - x0;
      const openH = y1 - y0;
      const sideGeo = tracker.geo(new THREE.BoxGeometry(revealThick, openH + 0.08, revealDepth));
      const topGeo = tracker.geo(new THREE.BoxGeometry(openW + 0.16, revealThick, revealDepth));

      const leftRev = new THREE.Mesh(sideGeo, revealStoneMat);
      leftRev.position.set(x0 - revealThick * 0.45, (y0 + y1) * 0.5, revealCenterZ);
      const rightRev = new THREE.Mesh(sideGeo, revealStoneMat);
      rightRev.position.set(x1 + revealThick * 0.45, (y0 + y1) * 0.5, revealCenterZ);
      const topRev = new THREE.Mesh(topGeo, revealStoneMat);
      topRev.position.set(ws.x, y1 + revealThick * 0.45, revealCenterZ);
      const botRev = new THREE.Mesh(topGeo, revealStoneMat);
      botRev.position.set(ws.x, y0 - revealThick * 0.45, revealCenterZ);

      // 窗洞深处哥特尖拱石格细棂（增加前后窗格双层视差层次）
      const outerBarV = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(0.055, openH, 0.07)),
        revealStoneMat
      );
      outerBarV.position.set(ws.x, (y0 + y1) * 0.5, BACK_WALL_Z - 0.22);
      const outerBarH = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW, 0.055, 0.07)),
        revealStoneMat
      );
      outerBarH.position.set(ws.x, y0 + openH * 0.56, BACK_WALL_Z - 0.22);
      const goldTransom = new THREE.Mesh(
        tracker.geo(new THREE.BoxGeometry(openW + 0.04, 0.028, 0.08)),
        revealTrimGoldMat
      );
      goldTransom.position.set(ws.x, y0 + openH * 0.56, BACK_WALL_Z - 0.19);

      group.add(leftRev, rightRev, topRev, botRev, outerBarV, outerBarH, goldTransom);
    }

    const clereGeo = tracker.geo(new THREE.ShapeGeometry(clereShape, 24));
    remapWallUv(clereGeo, wallMinX, wallWidth, wallMinY, wallHeight);
    // 复用原墙体材质（不交由 tracker.mat 托管，防止提前销毁 hallway.js 材质）
    const clereMesh = new THREE.Mesh(clereGeo, found.backClerestory.material);
    clereMesh.position.set(0, 0, -3.39);
    group.add(clereMesh);
  }

  // 1a-2. 中层画廊挑檐与鎏金压条（midCornice / midGold）紧贴后墙 z∈[-3.40,-3.164]（背面齐平 -3.40、正面退让礼拜堂十字架 -3.146）：
  //       精确求交并深插咬入三座拱门外弧实心石券（露台圆拱 / 花园大拱门 / 礼拜堂尖拱），彻底消除半空断头、边角漏缝与重叠闪烁！
  if (found.midCornice || found.midGold) {
    hideTemporarily(found.midCornice);
    hideTemporarily(found.midGold);
    // 两阶古典石檐剖面（下托线脚 + 上挑檐冠板）+ 顶部鎏金压条，背面严格齐平 z = -3.40
    const midBarDefs = [
      { name: 'midCorniceBed', src: found.midCornice, h: 0.10, d: 0.18, y: 4.51, z: -3.31 },
      { name: 'midCornice', src: found.midCornice, h: 0.14, d: 0.22, y: 4.63, z: -3.29 },
      { name: 'midGold', src: found.midGold, h: 0.048, d: 0.236, y: 4.724, z: -3.282 },
    ];
    // 3 座拱门外拱券精确几何基准（与 hallway.js 严格对齐；对穿入拱券高度的线脚按拱券实心区求交深插，不留丝毫半空断头或边缝）
    const corniceArchCutters = [
      // 露台圆拱(cx=-3.6, springY=3.25, mainArch 外弧 1.24)：下托线脚 yTop=4.56>4.49 连贯藏于拱冠后，仅若线脚落入拱肩才求交
      { type: 'round', cx: -3.6, springY: 3.25, outerR: 1.24, tuck: 0.08 },
      // 中庭花园大拱门(cx=+1.4, springY=3.48, mainArch 后截面外弧 1.60)：按 yTop 精确求交并深插 +0.11m 牢牢咬入实心石券中心（距玻璃内沿仍 >=8.6cm）
      { type: 'round', cx: 1.4, springY: 3.48, outerR: 1.60, tuck: 0.11 },
      // 礼拜堂双心尖拱(cx=+6.4, springY=2.95, ogiveOffsetX=0.34, mainCurve 外弧 1.62)：下托线脚精确咬入尖拱肩、上檐连贯承托十字背后
      { type: 'pointed', cx: 6.4, springY: 2.95, ogiveOffsetX: 0.34, outerR: 1.62, tuck: 0.08 },
    ];
    for (let b = 0; b < midBarDefs.length; b++) {
      const def = midBarDefs[b];
      if (!def.src) continue;
      const yTop = def.y + def.h * 0.5;
      const cuts = [];
      for (let ai = 0; ai < corniceArchCutters.length; ai++) {
        const ac = corniceArchCutters[ai];
        const dy = yTop - ac.springY;
        if (dy < ac.outerR) {
          let halfSpan = 0;
          if (ac.type === 'pointed') {
            const rawDx = Math.sqrt(Math.max(0, ac.outerR * ac.outerR - dy * dy)) - (ac.ogiveOffsetX || 0);
            halfSpan = Math.max(0, rawDx - ac.tuck);
          } else {
            halfSpan = Math.max(0, Math.sqrt(Math.max(0, ac.outerR * ac.outerR - dy * dy)) - ac.tuck);
          }
          if (halfSpan > 0.02) {
            cuts.push({ c0: ac.cx - halfSpan, c1: ac.cx + halfSpan });
          }
        }
      }
      cuts.sort((a, bCut) => a.c0 - bCut.c0);
      const barSpans = [];
      let curX = -25.55;
      for (let ci = 0; ci < cuts.length; ci++) {
        if (cuts[ci].c0 > curX + 0.02) {
          barSpans.push({ x0: curX, x1: cuts[ci].c0 });
        }
        curX = Math.max(curX, cuts[ci].c1);
      }
      if (25.55 > curX + 0.02) {
        barSpans.push({ x0: curX, x1: 25.55 });
      }
      for (let s = 0; s < barSpans.length; s++) {
        const sp = barSpans[s];
        const segW = sp.x1 - sp.x0;
        const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, def.h, def.d)), def.src.material);
        m.name = `hallway_far_${def.name}_span_${s}`;
        m.position.set((sp.x0 + sp.x1) * 0.5, def.y, def.z);
        group.add(m);
      }
    }
  }

  // 1b. 将 5 扇极简冰晶菱格铅条高窗调谐为清晰半透日光琉璃质感（中央高窗微增不透明度压稳铅条反差，绝不炸白！）
  const translucentGlassMats = [];
  const seenGlassMats = new Set();
  const tmpPaneWorld = new THREE.Vector3();
  for (let i = 0; i < found.gothicPanes.length; i++) {
    const pane = found.gothicPanes[i];
    const mat = pane.material;
    if (!mat || seenGlassMats.has(mat)) continue;
    seenGlassMats.add(mat);
    pane.getWorldPosition(tmpPaneWorld);
    const isCenterPane = Math.abs(tmpPaneWorld.x - 1.4) < 1.8;
    const baseOp = isCenterPane ? 0.84 : 0.70;
    const prev = {
      transparent: mat.transparent,
      opacity: mat.opacity,
      depthWrite: mat.depthWrite,
    };
    mat.transparent = true;
    mat.opacity = baseOp;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    translucentGlassMats.push({ mat, baseOp });
    restorers.push(() => {
      mat.transparent = prev.transparent;
      mat.opacity = prev.opacity;
      mat.depthWrite = prev.depthWrite;
      mat.needsUpdate = true;
    });
  }

  // 1c. 低层露台法式门(-3.6)与中庭花园大拱门(1.4)同步开拱透视外景，消除原护墙板腰线横穿玻璃门瑕疵
  const canOpenLowerArches = !!(found.backDamask && found.backWainscot);
  if (canOpenLowerArches) {
    hideTemporarily(found.backWainscot);
    hideTemporarily(found.backDamask);
    hideTemporarily(found.baseboard);
    hideTemporarily(found.chairRail);
    hideTemporarily(found.chairGold);

    for (let i = 0; i < found.vistaPlanes.length; i++) {
      hideTemporarily(found.vistaPlanes[i]);
    }

    // 下层护墙板分为 4 段实心箱体（避开露台 [-4.62,-2.58]、花园 [0.10,2.70] 与礼拜堂 [5.36,7.44] 实景进深开口）
    const lowerSpans = [
      { x0: -26.7, x1: -4.62 },
      { x0: -2.58, x1: 0.1 },
      { x0: 2.7, x1: 5.36 },
      { x0: 7.44, x1: 26.7 },
    ];
    // 踢脚线 / 护墙压条 / 金边条严格避开全部 9 扇后墙门（对齐 wainscotBays，零腰线横穿图书室及全部 6 扇双开木门！）
    const trimSpans = [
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
    const barDefs = [
      { src: found.backWainscot, spans: lowerSpans, h: 1.65, d: 0.36, y: 0.825, z: -3.55, recvShadow: true },
      { src: found.baseboard, spans: trimSpans, h: 0.32, d: 0.44, y: 0.16, z: -3.5, recvShadow: false },
      { src: found.chairRail, spans: trimSpans, h: 0.16, d: 0.46, y: 1.68, z: -3.48, recvShadow: false },
      { src: found.chairGold, spans: trimSpans, h: 0.045, d: 0.48, y: 1.77, z: -3.47, recvShadow: false },
    ];
    for (let b = 0; b < barDefs.length; b++) {
      const def = barDefs[b];
      if (!def.src) continue;
      for (let s = 0; s < def.spans.length; s++) {
        const sp = def.spans[s];
        const segW = sp.x1 - sp.x0;
        const m = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(segW, def.h, def.d)), def.src.material);
        m.position.set((sp.x0 + sp.x1) * 0.5, def.y, def.z);
        if (def.recvShadow) m.receiveShadow = true;
        group.add(m);
      }
    }

    // 中层锦缎墙面（y: 1.65 -> 4.60）沿中庭大拱门顶沿（clipTopY=4.60）左右无退化分片，精确绕开露台、花园双拱门与礼拜堂内殿入口（x∈[5.36,7.44], y<=2.95）
    const bal = LOWER_ARCH_OPENINGS[0];
    const gar = LOWER_ARCH_OPENINGS[1];
    const garClipAng = Math.asin((gar.clipTopY - gar.springY) / gar.radius);
    const garTopDx = gar.radius * Math.cos(garClipAng);

    const damaskLeftShape = new THREE.Shape();
    damaskLeftShape.moveTo(-26.7, 1.65);
    damaskLeftShape.lineTo(bal.cx - bal.halfW, 1.65);
    damaskLeftShape.lineTo(bal.cx - bal.halfW, bal.springY);
    damaskLeftShape.absarc(bal.cx, bal.springY, bal.radius, Math.PI, 0, true);
    damaskLeftShape.lineTo(bal.cx + bal.halfW, 1.65);
    damaskLeftShape.lineTo(gar.cx - gar.halfW, 1.65);
    damaskLeftShape.lineTo(gar.cx - gar.halfW, gar.springY);
    damaskLeftShape.absarc(gar.cx, gar.springY, gar.radius, Math.PI, Math.PI - garClipAng, true);
    damaskLeftShape.lineTo(-26.7, 4.6);
    damaskLeftShape.closePath();

    const damaskRightShape = new THREE.Shape();
    damaskRightShape.moveTo(gar.cx + garTopDx, 4.6);
    damaskRightShape.absarc(gar.cx, gar.springY, gar.radius, garClipAng, 0, true);
    damaskRightShape.lineTo(gar.cx + gar.halfW, 1.65);
    // 家族小礼拜堂开口（x∈[5.36,7.44], y<=2.95，完整露出现实烛光纵深！）
    damaskRightShape.lineTo(5.36, 1.65);
    damaskRightShape.lineTo(5.36, 2.95);
    damaskRightShape.lineTo(7.44, 2.95);
    damaskRightShape.lineTo(7.44, 1.65);
    damaskRightShape.lineTo(26.7, 1.65);
    damaskRightShape.lineTo(26.7, 4.6);
    damaskRightShape.closePath();

    const damaskShapes = [damaskLeftShape, damaskRightShape];
    for (let di = 0; di < damaskShapes.length; di++) {
      const damaskGeo = tracker.geo(new THREE.ShapeGeometry(damaskShapes[di], 32));
      remapWallUv(damaskGeo, -26.7, 53.4, 1.65, 2.95);
      const damaskMesh = new THREE.Mesh(damaskGeo, found.backDamask.material);
      damaskMesh.position.set(0, 0, -3.41);
      damaskMesh.receiveShadow = true;
      group.add(damaskMesh);
    }

    // 为两座法式拱门补建 32 段顺滑深石拱券内衬（半敞开玻璃门自带真玻璃，不再叠加模糊平玻璃遮挡！）
    const archDepth = 0.48;
    const archZ = BACK_WALL_Z - 0.04;
    for (let i = 0; i < LOWER_ARCH_OPENINGS.length; i++) {
      const op = LOWER_ARCH_OPENINGS[i];
      const jambGeo = tracker.geo(new THREE.BoxGeometry(0.1, op.springY, archDepth));
      const jL = new THREE.Mesh(jambGeo, revealStoneMat);
      jL.position.set(op.cx - op.halfW - 0.04, op.springY * 0.5, archZ);
      const jR = new THREE.Mesh(jambGeo, revealStoneMat);
      jR.position.set(op.cx + op.halfW + 0.04, op.springY * 0.5, archZ);

      const soffitGeo = tracker.geo(
        new THREE.CylinderGeometry(op.radius, op.radius, archDepth, 32, 1, true, -Math.PI * 0.5, Math.PI)
      );
      soffitGeo.rotateX(-Math.PI * 0.5);
      const soffit = new THREE.Mesh(soffitGeo, revealStoneMat);
      soffit.position.set(op.cx, op.springY, archZ);
      group.add(jL, jR, soffit);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. 窗外真实庭院远景全景画幅（替换原室内错配画 hallway_far.webp 为高精庄园玫瑰园与雪山晴空 garden_far.webp！）
  // ---------------------------------------------------------------------------
  const backdrop = H.createPaintedBackdropPlane(tracker, {
    url: 'assets/world3d/backdrops/garden_far.webp',
    fallbackType: 'manor',
    width: 74,
    height: 18.8,
    curveRadius: 122,
    fog: true,
    opacity: 1.0,
    tint: 0xe6effb,
    edgeFade: false,
    emissiveIntensity: 0.24,
    parallax: 0.11,
    segsX: 44,
    segsY: 4,
    depthWrite: true,
  });
  backdrop.group.position.set(0, 5.45, -12.6);
  group.add(backdrop.group);

  // 2b. 清晰典雅的多层 3D 庭院景深（柔和雪瓷车削栏杆 + 层次修剪法式树篱 + 远景白石圆顶亭廊，彻底告别折纸小山包与马赛克花丛！）
  const exteriorGardenGroup = new THREE.Group();
  exteriorGardenGroup.name = 'hallway_exterior_terrace_far';

  const extMarbleMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xe6eef9,
    ...(farMarbleNorm ? { normalMap: farMarbleNorm, normalScale: new THREE.Vector2(0.36, 0.36) } : {}),
    ...(farMarbleRough ? { roughnessMap: farMarbleRough } : {}),
    roughness: 0.44,
    metalness: 0.04,
  }));
  // 哑光雪青石板瓦程序化纹理（roughness=0.76，彻底告别亮蓝塑料碗反光！）
  function makeSlateShingleTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#728dad');
    bg.addColorStop(0.55, '#597494');
    bg.addColorStop(1.0, '#455e7d');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);
    const rows = 10;
    const cols = 12;
    const rh = 256 / rows;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const xOff = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + xOff;
        const y = r * rh;
        const shade = ((r * 7 + col * 13) % 5) * 4 - 8;
        g.fillStyle = `rgb(${84 + shade}, ${110 + shade}, ${140 + shade})`;
        g.beginPath();
        g.moveTo(x + 1, y);
        g.lineTo(x + cw - 1, y);
        g.lineTo(x + cw - 1, y + rh * 0.65);
        g.quadraticCurveTo(x + cw * 0.5, y + rh * 1.06, x + 1, y + rh * 0.65);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(34, 48, 68, 0.42)';
        g.lineWidth = 1.2;
        g.stroke();
        g.strokeStyle = 'rgba(218, 232, 248, 0.16)';
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(x + 3, y + 2);
        g.lineTo(x + cw - 3, y + 2);
        g.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const extSlateDomeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdbe6f3,
    map: makeSlateShingleTex(),
    roughness: 0.76,
    metalness: 0.06,
  }));
  const extDomeRibMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x9c8256,
    roughness: 0.42,
    metalness: 0.72,
  }));
  const extHedgeMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x356451,
    roughness: 0.86,
    metalness: 0.02,
  }));
  const extHedgeLightMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x5c8976,
    roughness: 0.82,
    metalness: 0.02,
  }));
  const extHedgeFrostMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0xdcebf8,
    roughness: 0.76,
    metalness: 0.02,
  }));
  const extLampCoreMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0xffe8a3,
  }));

  // 窗外雪瓷石砌观景露台（仅位于露台与花园拱门外侧 x∈[-12, 4.8]，严避右侧礼拜堂 1.6m 进深凹室 [5.36..7.44]！）
  const terraceFloor = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(16.6, 0.24, 1.85)),
    extMarbleMat
  );
  terraceFloor.position.set(-3.6, -0.06, -5.78);
  const railTop = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(16.2, 0.11, 0.20)),
    extMarbleMat
  );
  railTop.position.set(-3.6, 1.04, -6.32);
  const railBase = new THREE.Mesh(
    tracker.geo(new THREE.BoxGeometry(16.2, 0.16, 0.24)),
    extMarbleMat
  );
  railBase.position.set(-3.6, 0.15, -6.32);
  exteriorGardenGroup.add(terraceFloor, railTop, railBase);

  // 经典宝瓶形雪瓷车削栏杆小柱（12 段顺滑轮廓）
  const balusterGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.056, 0.0),
    new THREE.Vector2(0.046, 0.08),
    new THREE.Vector2(0.064, 0.26),
    new THREE.Vector2(0.042, 0.50),
    new THREE.Vector2(0.036, 0.68),
    new THREE.Vector2(0.054, 0.78),
    new THREE.Vector2(0.002, 0.80),
  ], 12));
  for (let bx = -11.2; bx <= 4.1; bx += 0.56) {
    const balMesh = new THREE.Mesh(balusterGeo, extMarbleMat);
    balMesh.position.set(bx, 0.22, -6.32);
    exteriorGardenGroup.add(balMesh);
  }

  // 露台石墩与柔和暖金玻璃庭院灯
  const extLampHalos = [];
  const postXs = [-7.8, -4.9, -2.3, -0.1, 3.0];
  const postGeo = tracker.geo(new THREE.BoxGeometry(0.30, 1.18, 0.30));
  const lampOrbGeo = tracker.geo(new THREE.SphereGeometry(0.11, 12, 10));
  for (let i = 0; i < postXs.length; i++) {
    const px = postXs[i];
    const post = new THREE.Mesh(postGeo, extMarbleMat);
    post.position.set(px, 0.63, -6.32);
    const cap = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.36, 0.07, 0.36)), extMarbleMat);
    cap.position.set(px, 1.24, -6.32);
    const orb = new THREE.Mesh(lampOrbGeo, extLampCoreMat);
    orb.position.set(px, 1.38, -6.32);
    const haloMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xffdf94,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(px, 1.38, -6.26);
    halo.scale.set(1.25, 1.25, 1);
    extLampHalos.push(haloMat);
    exteriorGardenGroup.add(post, cap, orb, halo);
  }

  // 彻底撤除遮挡远景的 5 块平涂灰绿 BoxGeometry 树篱墙，改于露台外侧低矮错落点缀轻柔灌木丛（严控高度 <= 0.48m），
  // 完整敞开双法式玻璃拱门视野，清晰透出绝美 garden_far.webp 雪山玫瑰园全景！
  const swayingExteriorBoughs = [];
  const lowShrubSpecs = [
    { x: -7.1, z: -7.5, s: 0.78, seed: 211 },
    { x: -5.3, z: -7.8, s: 0.62, seed: 227 },
    { x: -1.2, z: -7.9, s: 0.56, seed: 241 },
    { x: 3.7, z: -7.6, s: 0.68, seed: 257 },
  ];
  if (typeof H.createLayeredFoliageCluster === 'function') {
    lowShrubSpecs.forEach((sb, si) => {
      const bush = H.createLayeredFoliageCluster(tracker, {
        variant: 'bush',
        style: 'ivy',
        width: 1.05 * sb.s,
        height: 0.46 * sb.s,
        depth: 0.86 * sb.s,
        layers: isSoftware ? 3 : 4,
        color: si % 2 === 0 ? 0x628c7b : 0x89b0a3,
        swayAmp: 0.015,
        withShadow: false,
        seed: sb.seed,
      });
      bush.position.set(sb.x, 0.02, sb.z);
      exteriorGardenGroup.add(bush);
      swayingExteriorBoughs.push({ handle: bush, phase: si * 1.35, scale: 0.75 });
    });
  } else {
    const puffGeo = tracker.geo(new THREE.SphereGeometry(0.28, 10, 8));
    lowShrubSpecs.forEach((sb, si) => {
      const sg = new THREE.Group();
      sg.position.set(sb.x, 0.16, sb.z);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + si * 0.7;
        const m = new THREE.Mesh(puffGeo, k % 2 === 0 ? extHedgeMat : extHedgeLightMat);
        m.position.set(Math.cos(a) * 0.24 * sb.s, (k % 2) * 0.05, Math.sin(a) * 0.18 * sb.s);
        m.scale.set(1.15 * sb.s, 0.62 * sb.s, 0.95 * sb.s);
        sg.add(m);
      }
      exteriorGardenGroup.add(sg);
    });
  }

  // 远景经典白石哥特亭廊（升级为八瓣铜瓦肋脊 + 檐口雕花环 + 哑光雪青石板瓦哥特穹顶，彻底告别塑料亮蓝碗！）
  const pavilionSpecs = [
    { x: 1.4, z: -10.4, r: 1.32 },
    { x: -3.6, z: -10.6, r: 1.12 },
  ];
  pavilionSpecs.forEach((pv) => {
    const pg = new THREE.Group();
    pg.position.set(pv.x, 0, pv.z);
    const domeR = pv.r + 0.06;
    const domeH = pv.r * 1.12;

    const base = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(pv.r + 0.24, pv.r + 0.34, 0.30, 16)), extMarbleMat);
    base.position.y = 0.15;
    const entab = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(pv.r + 0.16, pv.r + 0.12, 0.24, 20)), extMarbleMat);
    entab.position.y = 2.74;
    // 檐口双层雕花装饰环（下石雕花环 + 上暗金压条 + 16 枚挑檐齿饰）
    const corniceLower = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(pv.r + 0.15, 0.042, 8, 24)), extMarbleMat);
    corniceLower.rotation.x = Math.PI * 0.5;
    corniceLower.position.y = 2.86;
    const corniceGold = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(pv.r + 0.17, 0.018, 8, 24)), revealTrimGoldMat);
    corniceGold.rotation.x = Math.PI * 0.5;
    corniceGold.position.y = 2.91;
    const dentilGeo = tracker.geo(new THREE.BoxGeometry(0.085, 0.085, 0.09));
    for (let d = 0; d < 16; d++) {
      const da = (d / 16) * Math.PI * 2;
      const den = new THREE.Mesh(dentilGeo, extMarbleMat);
      den.position.set(Math.cos(da) * (pv.r + 0.15), 2.79, Math.sin(da) * (pv.r + 0.15));
      den.rotation.y = -da;
      pg.add(den);
    }

    // 微尖哥特穹顶轮廓（LatheGeometry 哑光雪青石板瓦，roughness 0.80）
    const domePts = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const rad = Math.max(0.002, domeR * Math.pow(Math.cos(t * Math.PI * 0.5), 0.82));
      const y = Math.pow(Math.sin(t * Math.PI * 0.5), 1.15) * domeH;
      domePts.push(new THREE.Vector2(rad, y));
    }
    const domeGeo = tracker.geo(new THREE.LatheGeometry(domePts, 24));
    const dome = new THREE.Mesh(domeGeo, extSlateDomeMat);
    dome.position.y = 2.88;

    // 8 根立体铜瓦子午肋脊（沿哥特穹顶外表面精确隆起）
    const ribBasePts = [];
    for (let s = 0; s <= 10; s++) {
      const t = s / 10;
      const rad = (domeR + 0.022) * Math.pow(Math.cos(t * Math.PI * 0.5), 0.82);
      const y = 2.88 + Math.pow(Math.sin(t * Math.PI * 0.5), 1.15) * (domeH + 0.02);
      ribBasePts.push(new THREE.Vector3(rad, y, 0));
    }
    const singleRibGeo = tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribBasePts), 14, 0.024, 6, false));
    for (let r = 0; r < 8; r++) {
      const rib = new THREE.Mesh(singleRibGeo, extDomeRibMat);
      rib.rotation.y = (r / 8) * Math.PI * 2;
      pg.add(rib);
    }

    // 穹顶采光小塔冠与纤细金尖顶
    const lanternBase = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.18, 0.24, 0.22, 8)), extMarbleMat);
    lanternBase.position.y = 2.88 + domeH + 0.08;
    const lanternRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.21, 0.018, 6, 16)), revealTrimGoldMat);
    lanternRing.rotation.x = Math.PI * 0.5;
    lanternRing.position.y = 2.88 + domeH + 0.19;
    const finial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.11, 0)), revealTrimGoldMat);
    finial.scale.set(0.68, 1.65, 0.68);
    finial.position.y = 2.88 + domeH + 0.34;
    pg.add(base, entab, corniceLower, corniceGold, dome, lanternBase, lanternRing, finial);

    const colGeo = tracker.geo(new THREE.CylinderGeometry(0.085, 0.10, 2.38, 12));
    for (let c = 0; c < 6; c++) {
      const a = (c / 6) * Math.PI * 2 + 0.25;
      const col = new THREE.Mesh(colGeo, extMarbleMat);
      col.position.set(Math.cos(a) * pv.r, 1.48, Math.sin(a) * pv.r);
      pg.add(col);
    }
    exteriorGardenGroup.add(pg);
  });
  group.add(exteriorGardenGroup);

  // 2c. 窗外暮蓝薄雾 / 火夜烈焰远景过渡光幕（位于 z = -5.15，严格 < backWallZ - 1.2）
  // 日常呈现清透冰蓝远景大气薄雾，切换「火夜记忆回响」时丝滑涌现摇曳猩红火海，取代生硬切换
  const exteriorAtmosphereMat = tracker.mat(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(0x93c5fd) },
      uMistOpacity: { value: 0.14 },
      uFireMix: { value: 0.0 },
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
      uniform vec3 uMistColor;
      uniform float uMistOpacity;
      uniform float uFireMix;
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
        // 窗外清冷大气薄雾波纹（底部与高窗中段微润）
        float drift = noise(vec2(vUv.x * 5.0 + uTime * 0.08, vUv.y * 2.8));
        float mistBand = smoothstep(0.95, 0.12, vUv.y) * (0.65 + 0.35 * drift);
        vec3 col = uMistColor;
        float alpha = mistBand * uMistOpacity;

        // 火夜回响烈焰火幕叠加（平滑过渡，零跳变）
        if (uFireMix > 0.005) {
          float n1 = noise(vec2(vUv.x * 11.0, vUv.y * 5.0 - uTime * 1.55));
          float n2 = noise(vec2(vUv.x * 21.0 + 3.7, vUv.y * 9.0 - uTime * 2.65));
          float flame = n1 * 0.64 + n2 * 0.36;
          float hFade = smoothstep(1.02, 0.08, vUv.y);
          vec3 fireCol = mix(
            vec3(0.45, 0.06, 0.04),
            vec3(0.98, 0.28, 0.06),
            clamp(flame * hFade * 1.55, 0.0, 1.0)
          );
          fireCol += vec3(1.0, 0.72, 0.22) * smoothstep(0.56, 0.9, flame * hFade);
          col = mix(col, fireCol, uFireMix);
          alpha = mix(alpha, clamp(0.32 + flame * hFade * 0.66, 0.0, 0.92), uFireMix);
        }

        if (uLightning > 0.01) {
          col += vec3(0.82, 0.92, 1.0) * uLightning * 0.65;
          alpha = min(0.95, alpha + uLightning * 0.22);
        }

        gl_FragColor = vec4(col, alpha);
      }
    `,
  }));
  const exteriorAtmospherePlane = new THREE.Mesh(
    tracker.geo(new THREE.PlaneGeometry(54, 14.5)),
    exteriorAtmosphereMat
  );
  exteriorAtmospherePlane.position.set(0, 5.2, -5.15);
  group.add(exteriorAtmospherePlane);

  // ---------------------------------------------------------------------------
  // 3. 远景体积窗光尘（H.createSunbeamDustMotes）、窗外漂雪星尘与深廊余光
  // ---------------------------------------------------------------------------
  const moteHandles = [];
  const moteDensityScale = isSoftware ? 0.68 : 1.0;

  // 3a. 沿 5 扇哥特高窗斜射走廊的多层冰蓝/暖金体积光尘束
  for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
    const ws = GOTHIC_WINDOWS[i];
    const colors = ws.theme === 'crimson'
      ? [0xffdf99, 0xfff5db, 0xffc794, 0xbae6fd]
      : ws.theme === 'frost'
        ? [0xbae6fd, 0xe0f2fe, 0xffe9a8, 0x7dd3fc]
        : [0xffe9a8, 0xfff8e6, 0x93c5fd, 0xbae6fd];

    const beamMotes = H.createSunbeamDustMotes(tracker, {
      count: Math.round((i === 2 ? 56 : 42) * moteDensityScale),
      width: ws.w * 1.15,
      height: 5.4,
      depth: 2.8,
      colors,
      size: i === 2 ? 23 : 20,
      opacity: 0.66,
      speed: 0.28,
      seed: 301 + i * 29,
    });
    beamMotes.group.position.set(
      ws.x + Math.sin(ws.az) * 1.55,
      ws.y - 2.15,
      -1.2
    );
    beamMotes.group.rotation.set(0.46, 0, ws.az);
    group.add(beamMotes.group);
    moteHandles.push({ handle: beamMotes, baseOpacity: 0.66, kind: 'interior' });
  }

  // 3b. 露台与中庭双法式拱门向廊内斜洒的冰白/淡金柔光光尘
  const lowerBeamSpecs = [
    { x: -3.6, y: 2.35, z: -1.55, w: 2.4, h: 3.6, colors: [0xbae6fd, 0xe0f2fe, 0xfff6dc], seed: 511 },
    { x: 1.4, y: 2.45, z: -1.45, w: 3.1, h: 4.0, colors: [0xffe9a8, 0xe0f2fe, 0x7dd3fc, 0xfff8e6], seed: 547 },
  ];
  for (let i = 0; i < lowerBeamSpecs.length; i++) {
    const lb = lowerBeamSpecs[i];
    const lm = H.createSunbeamDustMotes(tracker, {
      count: Math.round(38 * moteDensityScale),
      width: lb.w,
      height: lb.h,
      depth: 2.6,
      colors: lb.colors,
      size: 19,
      opacity: 0.56,
      speed: 0.24,
      seed: lb.seed,
    });
    lm.group.position.set(lb.x, lb.y, lb.z);
    lm.group.rotation.set(0.32, 0, 0);
    group.add(lm.group);
    moteHandles.push({ handle: lm, baseOpacity: 0.56, kind: 'interior' });
  }

  // 3c. 窗外远景柔和星尘微光层（H.createSunbeamDustMotes 布置于 z = -7.8，严格在窗外）
  const extStarMotes = H.createSunbeamDustMotes(tracker, {
    count: Math.round(110 * moteDensityScale),
    width: 46,
    height: 10.2,
    depth: 3.4,
    colors: [0xe0f2fe, 0x7dd3fc, 0xfff4cc, 0xc7d2fe],
    size: 26,
    opacity: 0.68,
    speed: 0.19,
    seed: 709,
  });
  extStarMotes.group.position.set(0, 5.6, -7.8);
  group.add(extStarMotes.group);
  moteHandles.push({ handle: extStarMotes, baseOpacity: 0.68, kind: 'exterior' });

  // 3d. 窗外远景柔和漂雪微粒系统（在 z = -5.5 ~ -9.6 之间轻盈飘落，火夜自动暖化为火星辉光）
  const snowCount = Math.round(170 * moteDensityScale);
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount * 3);
  const snowPhase = new Float32Array(snowCount);
  let seed = 14821;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < snowCount; i++) {
    const i3 = i * 3;
    snowPos[i3] = (nextRand() - 0.5) * 48;
    snowPos[i3 + 1] = 0.2 + nextRand() * 11.2;
    snowPos[i3 + 2] = -5.5 - nextRand() * 4.1;
    snowVel[i3] = -0.22 - nextRand() * 0.28;
    snowVel[i3 + 1] = -0.42 - nextRand() * 0.52;
    snowVel[i3 + 2] = (nextRand() - 0.5) * 0.08;
    snowPhase[i] = nextRand() * Math.PI * 2;
  }
  const snowGeo = tracker.geo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = tracker.mat(new THREE.PointsMaterial({
    map: worldTex.glowDisc(),
    color: 0xe6f4ff,
    size: 0.34,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // 3e. 高窗内口克制清透霜白晕光（呼应极简菱格玻璃，彻底告别炸死白 Bloom！）
  const windowGlowSprites = [];
  for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
    const ws = GOTHIC_WINDOWS[i];
    const spMat = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: 0xd8eeff,
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(spMat);
    sp.position.set(ws.x, ws.y, -3.50);
    sp.scale.set(ws.w * 1.45, ws.h * 1.15, 1);
    group.add(sp);
    windowGlowSprites.push({ mat: spMat, sprite: sp, theme: ws.theme, phase: i * 1.3, isCenter: i === 2 });
  }

  // 3f. R7 增补：5 扇哥特高窗冷暖双层体积光纱幕（在 dawn/noon/dusk/night/火夜回响 5 态下柔缓呼吸，增强光柱层次纵深）
  const volumeShaftCurtains = [];
  const shaftCurtainGeo = tracker.geo(new THREE.PlaneGeometry(1.0, 1.0, 1, 1));
  for (let i = 0; i < GOTHIC_WINDOWS.length; i++) {
    const ws = GOTHIC_WINDOWS[i];
    const curtainMat = tracker.mat(new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorCore: { value: new THREE.Color(0xfff3d6) },
        uColorEdge: { value: new THREE.Color(0x93c5fd) },
        uOpacity: { value: 0.12 },
        uPhase: { value: i * 1.37 + 0.5 },
        uFireMix: { value: 0.0 },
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
        uniform vec3 uColorCore;
        uniform vec3 uColorEdge;
        uniform float uOpacity;
        uniform float uPhase;
        uniform float uFireMix;
        varying vec2 vUv;
        void main() {
          // 横向柔羽化 + 细密光柱丝缕微动
          float xDist = abs(vUv.x - 0.5) * 2.0;
          float hFade = smoothstep(1.0, 0.08, xDist);
          float vTop = smoothstep(1.0, 0.84, vUv.y);
          float vBot = smoothstep(0.0, 0.52, vUv.y);
          float rib1 = 0.72 + 0.28 * sin(vUv.x * 18.8 + uTime * 0.42 + uPhase);
          float rib2 = 0.78 + 0.22 * sin(vUv.x * 31.4 - uTime * 0.65 + uPhase * 1.7);
          float breath = 0.86 + 0.14 * sin(uTime * 1.15 + uPhase + vUv.y * 2.2);
          float fireRipple = mix(1.0, 0.82 + 0.34 * sin(uTime * 6.8 - vUv.y * 8.0 + uPhase), uFireMix);
          vec3 col = mix(uColorEdge, uColorCore, smoothstep(0.95, 0.15, xDist) * (0.45 + 0.55 * vUv.y));
          float alpha = hFade * vTop * vBot * rib1 * rib2 * breath * fireRipple * uOpacity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    }));
    const shaftMesh = new THREE.Mesh(shaftCurtainGeo, curtainMat);
    shaftMesh.scale.set(ws.w * 1.28, 6.45, 1);
    shaftMesh.position.set(ws.x + Math.sin(ws.az) * 1.35, ws.y - 2.32, -1.65);
    shaftMesh.rotation.set(0.49, 0, ws.az);
    shaftMesh.renderOrder = 3;
    group.add(shaftMesh);
    volumeShaftCurtains.push({ mat: curtainMat, theme: ws.theme, phase: i * 1.37 + 0.5 });
  }

  // 东西两端深廊高空漫反射余光（提升 54m 长廊纵深空气透视感）
  const corridorEndGlows = [];
  const endSpecs = [
    { x: -23.6, y: 6.2, z: -0.6, sx: 8.5, sy: 6.2, col: 0xffe4ad },
    { x: 23.6, y: 6.2, z: -0.6, sx: 8.5, sy: 6.2, col: 0xffe4ad },
    { x: 1.4, y: 3.1, z: -4.85, sx: 5.2, sy: 5.4, col: 0x93c5fd },
    { x: -3.6, y: 2.9, z: -4.85, sx: 4.2, sy: 4.8, col: 0x93c5fd },
  ];
  for (let i = 0; i < endSpecs.length; i++) {
    const es = endSpecs[i];
    const m = tracker.mat(new THREE.SpriteMaterial({
      map: worldTex.glowDisc(),
      color: es.col,
      transparent: true,
      opacity: i < 2 ? 0.2 : 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const sp = new THREE.Sprite(m);
    sp.position.set(es.x, es.y, es.z);
    sp.scale.set(es.sx, es.sy, 1);
    group.add(sp);
    corridorEndGlows.push({ mat: m, isDoorBackglow: i >= 2, phase: i * 1.7 });
  }

  // ---------------------------------------------------------------------------
  // 4. 零 GC 预分配颜色 scratch 与实时帧更新
  // ---------------------------------------------------------------------------
  const colSnowIce = new THREE.Color(0xe6f4ff);
  const colSnowDusk = new THREE.Color(0xffe1c4);
  const colSnowFire = new THREE.Color(0xff7838);

  const colMistDawn = new THREE.Color(0xbce0ff);
  const colMistDusk = new THREE.Color(0x9f8bd6);
  const colMistNight = new THREE.Color(0x3b68b8);

  const colBackdropBaseEmissive = new THREE.Color(0xe8f1ff);
  const colBackdropFireTint = new THREE.Color(0xff7a45);
  const colBackdropFireEmissive = new THREE.Color(0xff4218);

  const colWinDawn = new THREE.Color(0xdbeafe);
  const colWinDusk = new THREE.Color(0xffcfa0);
  const colWinNight = new THREE.Color(0x7dd3fc);
  const colWinFire = new THREE.Color(0xff5222);

  const colCorridorWarm = new THREE.Color(0xffe4ad);
  const colCorridorFire = new THREE.Color(0xff5c28);

  const colShaftDawnCore = new THREE.Color(0xfff1cc);
  const colShaftDawnEdge = new THREE.Color(0x93c5fd);
  const colShaftNoonCore = new THREE.Color(0xfffcf2);
  const colShaftNoonEdge = new THREE.Color(0xdbeafe);
  const colShaftDuskCore = new THREE.Color(0xffbd7a);
  const colShaftDuskEdge = new THREE.Color(0xf9a8d4);
  const colShaftNightCore = new THREE.Color(0xbce0ff);
  const colShaftNightEdge = new THREE.Color(0x3b82f6);
  const colShaftNightCrimson = new THREE.Color(0xc084fc);
  const colShaftFireCore = new THREE.Color(0xff7e38);
  const colShaftFireEdge = new THREE.Color(0xdc2626);

  const tmpCol = new THREE.Color();
  const tmpColCore = new THREE.Color();
  const tmpColEdge = new THREE.Color();

  function sampleFireNightMix() {
    if (found.vistaPlanes.length > 0) {
      const u = found.vistaPlanes[0].material && found.vistaPlanes[0].material.uniforms;
      if (u && u.uFireMix) return THREE.MathUtils.clamp(u.uFireMix.value, 0, 1);
    }
    if (translucentGlassMats.length > 0) {
      const b = translucentGlassMats[0].mat.emissive.b;
      return THREE.MathUtils.clamp((1 - b) / (1 - 20 / 255), 0, 1);
    }
    return 0;
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.08);
    const e = env || {};
    const sun = e.sunFactor || 0;
    const dusk = e.duskFactor || 0;
    const night = e.nightFactor || 0;
    const wind = e.windStrength !== undefined ? e.windStrength : 0.25;
    const lightning = e.lightningFlash || 0;
    const fm = sampleFireNightMix();

    // 4a. 更新窗外微弧全景画幅（精准跟随玩家/镜头 X 视差 + 昼夜/火夜色调融合，温和控制天光防中央高窗过曝）
    const rawCamX = typeof e.cameraX === 'number' ? e.cameraX : (e.playerX || 0);
    const camX = THREE.MathUtils.clamp(rawCamX, camMeta.minX ?? -17.5, camMeta.maxX ?? 17.5);
    backdrop.update(elapsed, e, camX);

    if (backdrop.material) {
      const baseEm = 0.28 + sun * 0.15 + dusk * 0.13 + night * 0.12 + lightning * 0.42;
      if (fm > 0.01) {
        const flicker = 0.88 + 0.12 * Math.sin(elapsed * 9.2);
        backdrop.material.color.lerp(colBackdropFireTint, fm * 0.72);
        backdrop.material.emissive.copy(colBackdropBaseEmissive).lerp(colBackdropFireEmissive, fm);
        backdrop.material.emissiveIntensity = baseEm * (1 - fm * 0.45) + 0.92 * flicker * fm;
      } else {
        backdrop.material.emissive.copy(colBackdropBaseEmissive);
        backdrop.material.emissiveIntensity = baseEm;
      }
    }

    // 4b. 同步高窗半透菱格琉璃透明度（中央高窗保持高对比清晰铅条，火夜微增浓郁猩红琉璃火光）
    for (let i = 0; i < translucentGlassMats.length; i++) {
      const entry = translucentGlassMats[i];
      entry.mat.opacity = Math.min(0.95, entry.baseOp + fm * 0.14);
    }

    // 4c. 窗外远景薄雾 / 火夜烈焰过渡层
    tmpCol.copy(colMistDawn);
    if (dusk > 0.01) tmpCol.lerp(colMistDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colMistNight, night * 0.85);
    exteriorAtmosphereMat.uniforms.uTime.value = elapsed;
    exteriorAtmosphereMat.uniforms.uMistColor.value.copy(tmpCol);
    exteriorAtmosphereMat.uniforms.uMistOpacity.value =
      0.12 + (e.fogDensity || 0) * 0.26 + dusk * 0.08 + night * 0.09;
    exteriorAtmosphereMat.uniforms.uFireMix.value = fm;
    exteriorAtmosphereMat.uniforms.uLightning.value = lightning;

    // 4d. 窗外露台庭院暖灯微颤
    const lampLevel = 0.32 + dusk * 0.46 + night * 0.58 + fm * 0.24;
    for (let i = 0; i < extLampHalos.length; i++) {
      const flk = 0.92 + 0.08 * Math.sin(elapsed * 5.2 + i * 1.9);
      extLampHalos[i].opacity = Math.min(0.88, lampLevel * flk);
    }

    // 4d-2. R7 窗外露台银叶霜玫瑰枝影随风微摆（零每帧 GC）
    if (swayingExteriorBoughs.length > 0) {
      const boughStrength = 0.55 + wind * 1.35 + fm * 0.45;
      for (let i = 0; i < swayingExteriorBoughs.length; i++) {
        const b = swayingExteriorBoughs[i];
        b.handle.sway(elapsed + b.phase, boughStrength * b.scale);
      }
    }

    // 4e. 室内外体积光尘群（H.createSunbeamDustMotes）
    const noonWeight = THREE.MathUtils.clamp((sun - 0.55) * 2.2, 0, 1) * (1 - dusk) * (1 - night);
    for (let i = 0; i < moteHandles.length; i++) {
      const item = moteHandles[i];
      item.handle.update(safeDt, elapsed, e);
      if (item.handle.material && item.handle.material.uniforms && item.handle.material.uniforms.uOpacity) {
        const uOp = item.handle.material.uniforms.uOpacity;
        if (item.kind === 'exterior') {
          const extScale = (0.72 + night * 0.45 + dusk * 0.28 + sun * 0.14) * (1 - fm * 0.35);
          uOp.value = Math.min(0.95, item.baseOpacity * extScale);
        } else {
          const intBreath = 0.92 + 0.08 * Math.sin(elapsed * 1.2 + i * 0.9);
          uOp.value = Math.min(0.95, uOp.value * (1.0 + noonWeight * 0.12) * intBreath * (1 - fm * 0.22));
        }
      }
    }

    // 4e-2. R7 高窗冷暖双层呼吸体积光纱（dawn / noon / dusk / night / 火夜 5 态纵深融合）
    if (volumeShaftCurtains.length > 0) {
      tmpColCore.copy(colShaftDawnCore);
      tmpColEdge.copy(colShaftDawnEdge);
      if (noonWeight > 0.01) {
        tmpColCore.lerp(colShaftNoonCore, noonWeight * 0.85);
        tmpColEdge.lerp(colShaftNoonEdge, noonWeight * 0.78);
      }
      if (dusk > 0.01) {
        tmpColCore.lerp(colShaftDuskCore, dusk * 0.88);
        tmpColEdge.lerp(colShaftDuskEdge, dusk * 0.65);
      }
      if (night > 0.01) {
        tmpColCore.lerp(colShaftNightCore, night * 0.9);
        tmpColEdge.lerp(colShaftNightEdge, night * 0.9);
      }
      if (fm > 0.01) {
        tmpColCore.lerp(colShaftFireCore, fm);
        tmpColEdge.lerp(colShaftFireEdge, fm);
      }
      const baseShaftOp = (0.042 + sun * 0.025 + noonWeight * 0.014 + dusk * 0.032 + night * 0.022 + lightning * 0.08)
        * (1 - fm * 0.35) + fm * 0.12;
      for (let i = 0; i < volumeShaftCurtains.length; i++) {
        const sc = volumeShaftCurtains[i];
        const u = sc.mat.uniforms;
        u.uTime.value = elapsed;
        u.uFireMix.value = fm;
        u.uColorCore.value.copy(tmpColCore);
        u.uColorEdge.value.copy(tmpColEdge);
        if (sc.theme === 'crimson' && night > 0.2 && fm < 0.4) {
          u.uColorEdge.value.lerp(colShaftNightCrimson, night * 0.65);
        }
        const localPulse = 0.88 + 0.12 * Math.sin(elapsed * 0.95 + sc.phase);
        u.uOpacity.value = Math.min(0.16, baseShaftOp * localPulse);
      }
    }

    // 4f. 窗外远景漂雪（火夜时转为上升/横掠暖橙微尘）
    tmpCol.copy(colSnowIce);
    if (dusk > 0.01) tmpCol.lerp(colSnowDusk, dusk * 0.42);
    if (fm > 0.01) tmpCol.lerp(colSnowFire, fm * 0.88);
    snowMat.color.copy(tmpCol);
    snowMat.opacity = Math.min(0.88, (0.48 + night * 0.22 + dusk * 0.14 + fm * 0.22));

    const posAttr = snowGeo.attributes.position;
    const arr = posAttr.array;
    const gust = 0.65 + wind * 1.35;
    const dirY = fm > 0.5 ? -1.15 : 1.0; // 火夜热流微升，平常轻雪飘落
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      const ph = snowPhase[i];
      let x = arr[i3] + (snowVel[i3] * gust + Math.sin(elapsed * 0.95 + ph) * 0.28) * safeDt;
      let y = arr[i3 + 1] + snowVel[i3 + 1] * dirY * safeDt;
      let z = arr[i3 + 2] + (snowVel[i3 + 2] + Math.cos(elapsed * 0.65 + ph) * 0.08) * safeDt;

      if (y < 0.1) y = 11.4;
      else if (y > 11.5) y = 0.2;
      if (x < -24.5) x = 24.5;
      else if (x > 24.5) x = -24.5;
      if (z < -9.7) z = -5.5;
      else if (z > -5.45) z = -9.6;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // 4g. 窗洞内沿柔和晕光（压低防止过曝）& 东西深廊余光呼吸动画
    tmpCol.copy(colWinDawn);
    if (dusk > 0.01) tmpCol.lerp(colWinDusk, dusk * 0.72);
    if (night > 0.01) tmpCol.lerp(colWinNight, night * 0.78);
    if (fm > 0.01) tmpCol.lerp(colWinFire, fm);
    const winGlowBase = 0.045 + sun * 0.025 + dusk * 0.035 + night * 0.028 + fm * 0.14 + lightning * 0.16;
    for (let i = 0; i < windowGlowSprites.length; i++) {
      const wg = windowGlowSprites[i];
      const pulse = 0.9 + 0.1 * Math.sin(elapsed * 2.1 + wg.phase);
      wg.mat.color.copy(tmpCol);
      wg.mat.opacity = Math.min(0.24, winGlowBase * (wg.isCenter ? 0.52 : 1.0) * pulse);
    }

    for (let i = 0; i < corridorEndGlows.length; i++) {
      const cg = corridorEndGlows[i];
      const breathe = 0.88 + 0.12 * Math.sin(elapsed * 1.45 + cg.phase);
      if (cg.isDoorBackglow) {
        cg.mat.color.copy(tmpCol);
        cg.mat.opacity = Math.min(0.65, (0.2 + sun * 0.1 + dusk * 0.12 + night * 0.08 + fm * 0.22) * breathe);
      } else {
        cg.mat.color.copy(colCorridorWarm).lerp(colCorridorFire, fm * 0.85);
        cg.mat.opacity = Math.min(0.45, (0.17 + dusk * 0.08 + night * 0.11 + fm * 0.14) * breathe);
      }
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
 * layers/hallway/near.js — 场景 #3「公爵府 · 祖先画廊长廊」近景框景与中景建筑精修层
 * 职责：
 *  1. 近景拱廊景深框景（z > walkBounds.maxZ + 0.5，留空中央视野）：
 *     五跨连续斜角哥特石拱廊 + 多阶古典倒角收分柱头（H.applyVerticalCavityAO）+ 素雅深皇家蓝单金滚边丝绒垂帘
 *     （丝绒 sheen + 顶点褶皱 AO）+ 上缘拱肩饰带与锻金束带，构建 HD-2D 移轴立体前景框架。
 *  2. 中景画廊立面与地坪精修：
 *     - 后墙 5 扇极简冰晶菱格高窗配对盲拱间增设哥特尖拱盲窗石肋；
 *     - 运用 worldTex.normals/bumps/roughness 的 plaster / marble 整石微颗粒 PBR（normalScale >= 0.45）精修齿饰檐口、护墙大理石浮雕板与壁柱线脚；
 *     - 东西端墙、后墙翼段、中景柱间与近景拱柱垂挂维斯特利亚公爵长廊极简丝绒挂毯（H.createHeraldicBannerMesh + banner_vesteria_hallway）；
 *     - 为 11 根壁柱、花园双柱、4 尊骑士铠甲底座、边桌、火盆、长凳、机关立柱及 48 米绯红长毯两侧
 *       补充精准接触阴影贴片（H.createContactShadowDecal）与 23 组低矮金铜压毯杆精雕配件。
 *  3. 严守只增不减、不阻挡主通道/11 出口/5 机关/NPC，所有资源归 H.createTracker() 托管。
 */

function enhanceNear(THREE, ctx, built) {
  const { worldTex, H, sceneMeta, isSoftware } = ctx || {};
  if (!THREE || !H || typeof H.createTracker !== 'function') {
    return null;
  }

  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'hallway_layer_near';

  const walkBounds = (sceneMeta && sceneMeta.walkBounds) || {
    minX: -24,
    maxX: 24,
    minZ: -2.6,
    maxZ: 2.8,
  };
  // 严格置于可行走区前缘外侧（z > walkBounds.maxZ + 0.5），计入斜角倒角厚度后仍清晰避开 z=3.65 收边沿并落于 z<=5.4 地坪之上
  const frontArchZ = Math.max((walkBounds.maxZ || 2.8) + 1.52, 4.32);

  // 安全克隆共享 PBR 纹理以配置独立平铺倍率，绝不污染 worldTex 共享实例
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
  const ironNormal = worldTex && worldTex.normals ? worldTex.normals.iron : null;
  const ironRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;
  const tapestryNormal = worldTex && worldTex.normals ? worldTex.normals.tapestry : null;
  const tapestryRough = worldTex && worldTex.roughness ? worldTex.roughness.tapestry : null;

  // 纯净整石微颗粒通道构造器（石材微凹凸法线 normalScale >= 0.45，杜绝光秃白橡皮泥感）
  function makeStoneSurface(kind = 'plaster', rx = 1, ry = 1, ns = 0.50, bumpScale = 0.022) {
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

  // 将 H.createExtrudedGothicArch 生成的拱框/窗套/柱头材质切换为清晰微凹凸整石 PBR（normalScale >= 0.45）
  function refineArchStone(arch, kind = 'plaster') {
    if (!arch || !arch.stoneMat) return arch;
    const sm = arch.stoneMat;
    const isMarble = kind === 'marble';
    const nMap = isMarble ? (marbleNormal || plasterNormal) : (plasterNormal || marbleNormal);
    const bMap = isMarble ? (marbleBump || plasterBump) : (plasterBump || marbleBump);
    const rMap = isMarble ? (marbleRough || plasterRough) : (plasterRough || marbleRough);
    if (nMap) {
      sm.normalMap = nMap;
      sm.normalScale = new THREE.Vector2(isMarble ? 0.46 : 0.50, isMarble ? 0.46 : 0.50);
      sm.bumpMap = null;
      sm.bumpScale = 0;
    } else {
      sm.normalMap = null;
      sm.bumpMap = bMap || null;
      sm.bumpScale = 0.022;
    }
    sm.roughnessMap = rMap || null;
    sm.roughness = isMarble ? 0.42 : 0.72;
    sm.metalness = isMarble ? 0.04 : 0.03;
    sm.needsUpdate = true;
    return arch;
  }

  // 统一柔和冷蓝接缝垂直腔体 AO 烘焙助手（石材最低明度严格 >= 0.72，绝不产生发黑污带！）
  function bakeStoneAO(geo, opts = {}) {
    if (!geo) return geo;
    if (typeof H.applyVerticalCavityAO === 'function') {
      const isCloth = !!opts.isCloth;
      const safeMaxDarken = isCloth
        ? Math.min(0.28, Number(opts.maxDarken) || 0.26)
        : Math.min(0.24, Number(opts.maxDarken) || 0.22);
      H.applyVerticalCavityAO(geo, {
        shadowColor: isCloth ? 0x1d3162 : 0x8ba3c4,
        bottomBand: 0.16,
        bottomStrength: 0.14,
        topBand: 0.12,
        topStrength: 0.10,
        downwardStrength: 0.16,
        ...opts,
        maxDarken: safeMaxDarken,
      });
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

  // 古典多段倒角收分线脚石板几何体（ExtrudeGeometry 3 段倒角 + 柔和腔体 AO）
  function createBeveledSlabGeo(w, h, d, bevel = 0.020, segs = 3, aoOpts = null) {
    const b = Math.min(bevel, w * 0.22, h * 0.36, d * 0.22);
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

  // =========================================================================
  // 共享 PBR 哑光颗粒石材（roughness 0.68–0.78 + 柔和 vertexColors AO）、哑缎大理石（0.38–0.44）与古董拉丝锻金材质库
  // =========================================================================
  const mats = {
    carvedStoneRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xecf2fa,
      ...makeStoneSurface('plaster', 1, 1, 0.48, 0.020),
      roughness: 0.72,
      metalness: 0.03,
      vertexColors: true,
    })),
    carvedStoneTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe2eaf6,
      ...makeStoneSurface('plaster', 1, 1, 0.48, 0.020),
      roughness: 0.68,
      metalness: 0.03,
      vertexColors: true,
    })),
    carvedStoneGroove: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8e3f2,
      ...makeStoneSurface('plaster', 1, 1, 0.48, 0.020),
      roughness: 0.78,
      metalness: 0.03,
      vertexColors: true,
    })),
    carvedStoneFrieze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe5edf8,
      ...makeStoneSurface('plaster', 14, 1, 0.46, 0.020),
      roughness: 0.74,
      metalness: 0.03,
      vertexColors: true,
    })),
    marbleRelief: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf1f6fd,
      ...makeStoneSurface('marble', 1, 1, 0.46, 0.018),
      roughness: 0.38,
      metalness: 0.04,
      vertexColors: true,
    })),
    marblePlinth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdde7f5,
      ...makeStoneSurface('marble', 1, 1, 0.48, 0.020),
      roughness: 0.44,
      metalness: 0.04,
      vertexColors: true,
    })),
    gildedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc5a154,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      roughness: 0.28,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    antiqueBronze: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x8a6938,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.34, 0.34) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      roughness: 0.34,
      metalness: 0.88,
      envMapIntensity: 1.25,
    })),
    champagneGold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xd8bc7a,
      ...(ironNormal ? { normalMap: ironNormal, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
      ...(ironRough ? { roughnessMap: ironRough } : {}),
      roughness: 0.28,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    crestCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x93d5fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.36,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    })),
  };

  // 素雅深皇家蓝重磅丝绒门廊垂帘纹理（极细单道香槟金竖滚边 + 细密丝绒斜织，零粗黄横杠！）
  let fgVelvetCurtainTex = null;
  function getFgVelvetCurtainTex() {
    if (fgVelvetCurtainTex) return fgVelvetCurtainTex;
    if (typeof document === 'undefined' || !document.createElement) return null;
    const w = 512;
    const h = 1024;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#0d1e50');
    bg.addColorStop(0.18, '#132d72');
    bg.addColorStop(0.55, '#163686');
    bg.addColorStop(0.88, '#112864');
    bg.addColorStop(1.0, '#0b1b46');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    const sideVig = g.createLinearGradient(0, 0, w, 0);
    sideVig.addColorStop(0.0, 'rgba(6,12,30,0.34)');
    sideVig.addColorStop(0.16, 'rgba(255,255,255,0.03)');
    sideVig.addColorStop(0.50, 'rgba(130,175,255,0.06)');
    sideVig.addColorStop(0.84, 'rgba(255,255,255,0.03)');
    sideVig.addColorStop(1.0, 'rgba(6,12,30,0.34)');
    g.fillStyle = sideVig;
    g.fillRect(0, 0, w, h);

    // 极细腻竖向重磅天鹅绒微织纹（彻底杜绝任何横条纹）
    g.fillStyle = 'rgba(180,210,255,0.032)';
    for (let x = 0; x < w; x += 6) {
      g.fillRect(x, 0, 2, h);
    }

    // 仅左右两侧边缘极纤细单道香槟金丝线滚边 + 底边极细收口金线
    g.fillStyle = 'rgba(220,192,126,0.88)';
    g.fillRect(14, 0, 4, h);
    g.fillRect(w - 18, 0, 4, h);
    g.fillStyle = 'rgba(220,192,126,0.72)';
    g.fillRect(14, h - 7, w - 28, 3);

    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    fgVelvetCurtainTex = tracker.tex(tex);
    return fgVelvetCurtainTex;
  }

  function createRoyalVelvetCurtain({
    width = 0.54,
    height = 5.06,
    pleats = 5,
    foldDepth = 0.088,
    tieBack = true,
    withRod = true,
    pierSide = 0, // +1 表示石柱在局部 +X 侧，-1 表示在局部 -X 侧
  } = {}) {
    const cg = new THREE.Group();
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
      let z = pleatWave + Math.sin(downT * Math.PI) * 0.03;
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

    const cTex = getFgVelvetCurtainTex();
    const clothMat = tracker.mat(new THREE.MeshPhysicalMaterial({
      color: cTex ? 0xffffff : 0x14337e,
      ...(cTex ? { map: cTex } : {}),
      ...(tapestryNormal ? { normalMap: tapestryNormal, normalScale: new THREE.Vector2(0.50, 0.50) } : {}),
      ...(tapestryRough ? { roughnessMap: tapestryRough } : {}),
      roughness: 0.88,
      metalness: 0.04,
      sheen: 0.75,
      sheenRoughness: 0.40,
      sheenColor: new THREE.Color(0x5b92f0),
      vertexColors: true,
      side: THREE.DoubleSide,
    }));
    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.castShadow = true;
    clothMesh.receiveShadow = true;
    cg.add(clothMesh);

    // 贴合自然褶皱波浪的底沿香槟金收口编绳（杜绝直棒穿刺与悬浮硬流苏）
    const hemPts = [];
    for (let hi = 0; hi <= 26; hi++) {
      const u = hi / 26;
      const hx = (u - 0.5) * width;
      const hz = Math.sin(u * pleats * Math.PI * 2) * foldDepth
        + Math.sin(u * pleats * Math.PI * 4 + 0.55) * (foldDepth * 0.22);
      hemPts.push(new THREE.Vector3(hx, -height * 0.5 + 0.008, hz));
    }
    const hemPiping = new THREE.Mesh(
      tracker.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hemPts), 30, 0.0065, 6, false)),
      mats.champagneGold
    );
    cg.add(hemPiping);

    if (withRod) {
      const rodLen = width + 0.24;
      const rodY = height * 0.5 + 0.026;
      const rod = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.022, rodLen, 12)), mats.champagneGold);
      rod.rotation.z = Math.PI * 0.5;
      rod.position.set(0, rodY, 0);
      cg.add(rod);
      const finGeo = tracker.geo(new THREE.LatheGeometry([
        new THREE.Vector2(0.002, 0),
        new THREE.Vector2(0.042, 0.026),
        new THREE.Vector2(0.026, 0.068),
        new THREE.Vector2(0.011, 0.12),
        new THREE.Vector2(0.002, 0.14),
      ], 10));
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(finGeo, mats.champagneGold);
        fin.rotation.z = -side * Math.PI * 0.5;
        fin.position.set(side * (rodLen * 0.5), rodY, 0);
        cg.add(fin);
      }
      // 两端贴靠前景石柱背与柱头冠板的鎏金金属托架（+Z 方向深入柱背，远离柱正面壁灯！）
      if (pierSide !== 0) {
        const innerX = pierSide * (width * 0.36);
        const outerX = -pierSide * (width * 0.42);
        // 靠柱侧水平直插托臂 + 贴石法兰盘
        const innerArm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.16, 8)), mats.gildedBrass);
        innerArm.rotation.x = Math.PI * 0.5;
        innerArm.position.set(innerX, rodY, 0.08);
        const innerFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, 0.018, 12)), mats.champagneGold);
        innerFlange.rotation.x = Math.PI * 0.5;
        innerFlange.position.set(innerX, rodY, 0.13);
        // 靠拱侧弧形上挑悬臂托架，自杆外端斜弯向柱头冠板锚固（零悬空、绝不戳空！）
        const outerCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(outerX, rodY, 0.0),
          new THREE.Vector3(outerX * 0.45, rodY + 0.08, 0.055),
          new THREE.Vector3(pierSide * 0.06, rodY + 0.135, 0.13),
        ]);
        const outerArm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(outerCurve, 12, 0.012, 8, false)), mats.gildedBrass);
        const outerFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.036, 0.018, 12)), mats.champagneGold);
        outerFlange.rotation.x = Math.PI * 0.5;
        outerFlange.position.set(pierSide * 0.06, rodY + 0.135, 0.13);
        cg.add(innerArm, innerFlange, outerArm, outerFlange);
      } else {
        for (const side of [-1, 1]) {
          const bx = side * (width * 0.42);
          const arm = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.16, 8)), mats.gildedBrass);
          arm.rotation.x = Math.PI * 0.5;
          arm.position.set(bx, rodY, 0.08);
          const flange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.038, 0.018, 12)), mats.champagneGold);
          flange.rotation.x = Math.PI * 0.5;
          flange.position.set(bx, rodY, 0.13);
          cg.add(arm, flange);
        }
      }
    }

    cg.update = function updateVelvetCurtain(elapsed = 0, env = null) {
      const wind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.25;
      const amp = 0.028 * (0.45 + wind * 1.2);
      for (let i = 0; i < pos.count; i++) {
        const rx = restPos[i * 3];
        const ry = restPos[i * 3 + 1];
        const rz = restPos[i * 3 + 2];
        const downT = Math.max(0, Math.min(1, 0.5 - (ry / height)));
        const weight = downT * downT;
        const wave = Math.sin(elapsed * 1.65 + rx * 2.1 - downT * 2.8) * amp * weight;
        pos.setZ(i, rz + wave);
        pos.setX(i, rx + Math.cos(elapsed * 1.2 + downT * 2.1) * amp * 0.2 * weight);
      }
      pos.needsUpdate = true;
    };
    return cg;
  }

  // 收集全部垂坠布料、水镜映带与银叶垂蔓句柄用于零 GC 帧更新
  const swayingFabrics = [];
  const swayingArchVines = [];
  const floorMirrors = [];
  const floorSheenMats = [];
  function registerFabric(bannerHandle, phase, draftScale = 1.0) {
    if (bannerHandle && typeof bannerHandle.update === 'function') {
      swayingFabrics.push({ handle: bannerHandle, phase, draftScale });
    }
  }

  // 深炭蓝黑羽化接触阴影贴图（严格绑定 SRGBColorSpace，在暗绯红长毯与雪瓷地坪上均自然压暗、绝不泛淡蓝白雾！）
  function makeFeatheredSlateShadowTex(shape = 'oval') {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    if (shape === 'rect') {
      const gx = g.createLinearGradient(0, 0, 256, 0);
      gx.addColorStop(0.0, 'rgba(8,6,16,0.0)');
      gx.addColorStop(0.18, 'rgba(8,6,16,0.68)');
      gx.addColorStop(0.5, 'rgba(8,6,16,0.92)');
      gx.addColorStop(0.82, 'rgba(8,6,16,0.68)');
      gx.addColorStop(1.0, 'rgba(8,6,16,0.0)');
      g.fillStyle = gx;
      g.fillRect(0, 0, 256, 256);
      g.globalCompositeOperation = 'destination-in';
      const gy = g.createLinearGradient(0, 0, 0, 256);
      gy.addColorStop(0.0, 'rgba(0,0,0,0.0)');
      gy.addColorStop(0.22, 'rgba(0,0,0,0.78)');
      gy.addColorStop(0.5, 'rgba(0,0,0,1.0)');
      gy.addColorStop(0.78, 'rgba(0,0,0,0.78)');
      gy.addColorStop(1.0, 'rgba(0,0,0,0.0)');
      g.fillStyle = gy;
      g.fillRect(0, 0, 256, 256);
    } else if (shape === 'boots') {
      // 紧贴角色双靴脚底的双核收束接触影 + 极柔和外圈晕影（深炭黑压暗绯红长毯，零泛白发蓝雾晕！）
      const outer = g.createRadialGradient(128, 128, 16, 128, 128, 118);
      outer.addColorStop(0.0, 'rgba(8,6,16,0.52)');
      outer.addColorStop(0.45, 'rgba(8,6,16,0.28)');
      outer.addColorStop(0.78, 'rgba(8,6,16,0.06)');
      outer.addColorStop(1.0, 'rgba(8,6,16,0.0)');
      g.fillStyle = outer;
      g.fillRect(0, 0, 256, 256);
      [88, 168].forEach((bx) => {
        const bg = g.createRadialGradient(bx, 130, 4, bx, 130, 52);
        bg.addColorStop(0.0, 'rgba(8,6,16,0.92)');
        bg.addColorStop(0.46, 'rgba(8,6,16,0.68)');
        bg.addColorStop(0.80, 'rgba(8,6,16,0.16)');
        bg.addColorStop(1.0, 'rgba(8,6,16,0.0)');
        g.fillStyle = bg;
        g.fillRect(0, 0, 256, 256);
      });
    } else {
      const rg = g.createRadialGradient(128, 128, 6, 128, 128, 124);
      rg.addColorStop(0.0, 'rgba(8,6,16,0.92)');
      rg.addColorStop(0.32, 'rgba(8,6,16,0.64)');
      rg.addColorStop(0.62, 'rgba(8,6,16,0.24)');
      rg.addColorStop(0.84, 'rgba(8,6,16,0.05)');
      rg.addColorStop(1.0, 'rgba(8,6,16,0.0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, 256, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const shadowTexOval = makeFeatheredSlateShadowTex('oval');
  const shadowTexRect = makeFeatheredSlateShadowTex('rect');
  const shadowTexBoots = makeFeatheredSlateShadowTex('boots');
  const shadowGeoUnit = tracker.geo(new THREE.PlaneGeometry(1, 1));
  shadowGeoUnit.rotateX(-Math.PI * 0.5);

  function addContactShadow(x, z, w, d, opacity = 0.30, { shape = 'oval', y = 0.010, rotY = 0, renderOrder = 3, maxOpacity = 0.36 } = {}) {
    const clampedOp = Math.min(maxOpacity, opacity);
    const mapTex = shape === 'rect' ? shadowTexRect : (shape === 'boots' ? shadowTexBoots : shadowTexOval);
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: mapTex,
      transparent: true,
      opacity: clampedOp,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const mesh = new THREE.Mesh(shadowGeoUnit, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, 1, d);
    if (rotY) mesh.rotation.y = rotY;
    mesh.renderOrder = renderOrder;
    group.add(mesh);
    return mesh;
  }

  // =========================================================================
  // 1. 高细分（56 段圆滑曲线 + 多级倒角线脚）收窄型近景哥特石拱廊
  //    中央主跨加宽至 12.6m（柱心 ±6.65m，单柱收窄至 0.62m），彻底消除左右大白柱占屏压迫感！
  // =========================================================================
  const fgGroup = new THREE.Group();
  fgGroup.name = 'hallway_near_foreground_arcade';
  group.add(fgGroup);

  function buildHighDetailFrontArch(bayWidth, height = 8.38, frameW = 0.30, depth = 0.44) {
    const ag = new THREE.Group();
    const innerHalfW = bayWidth * 0.5;
    const outerHalfW = innerHalfW + frameW;
    const springY = 5.35;
    const outerApexY = height;
    const innerApexY = height - frameW * 1.15;
    const outerRise = outerApexY - springY;
    const innerRise = innerApexY - springY;

    // 主拱框（56 段顺滑曲线 + 4 段细腻倒角线脚）
    const archShape = new THREE.Shape();
    archShape.moveTo(-outerHalfW, 0);
    archShape.lineTo(-outerHalfW, springY);
    archShape.quadraticCurveTo(-outerHalfW, springY + outerRise * 0.64, 0, outerApexY);
    archShape.quadraticCurveTo(outerHalfW, springY + outerRise * 0.64, outerHalfW, springY);
    archShape.lineTo(outerHalfW, 0);
    archShape.lineTo(innerHalfW, 0);
    archShape.lineTo(innerHalfW, springY);
    archShape.quadraticCurveTo(innerHalfW, springY + innerRise * 0.64, 0, innerApexY);
    archShape.quadraticCurveTo(-innerHalfW, springY + innerRise * 0.64, -innerHalfW, springY);
    archShape.lineTo(-innerHalfW, 0);
    archShape.closePath();

    const archGeo = tracker.geo(new THREE.ExtrudeGeometry(archShape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.038,
      bevelSegments: 4,
      curveSegments: 56,
    }));
    archGeo.translate(0, 0, -depth * 0.5);
    bakeStoneAO(archGeo, {
      shadowColor: 0x5c7399,
      bottomBand: 0.14,
      bottomStrength: 0.24,
      topBand: 0.14,
      topStrength: 0.22,
      downwardStrength: 0.28,
      maxDarken: 0.38,
    });
    const mainMesh = new THREE.Mesh(archGeo, mats.carvedStoneRelief);
    mainMesh.castShadow = true;
    mainMesh.receiveShadow = true;
    ag.add(mainMesh);

    // 内阶梯倒角石线脚与细金拱腹边线（56 段高细分 + 拱腹冷蓝接缝 AO）
    const stepW = frameW * 0.44;
    const stepShape = new THREE.Shape();
    stepShape.moveTo(-(innerHalfW + stepW), 0);
    stepShape.lineTo(-(innerHalfW + stepW), springY);
    stepShape.quadraticCurveTo(-(innerHalfW + stepW), springY + (innerRise + stepW) * 0.64, 0, innerApexY + stepW * 1.04);
    stepShape.quadraticCurveTo(innerHalfW + stepW, springY + (innerRise + stepW) * 0.64, innerHalfW + stepW, springY);
    stepShape.lineTo(innerHalfW + stepW, 0);
    stepShape.lineTo(innerHalfW - 0.008, 0);
    stepShape.lineTo(innerHalfW - 0.008, springY);
    stepShape.quadraticCurveTo(innerHalfW - 0.008, springY + innerRise * 0.64, 0, innerApexY);
    stepShape.quadraticCurveTo(-(innerHalfW - 0.008), springY + innerRise * 0.64, -(innerHalfW - 0.008), springY);
    stepShape.lineTo(-(innerHalfW - 0.008), 0);
    stepShape.closePath();

    const stepGeo = tracker.geo(new THREE.ExtrudeGeometry(stepShape, {
      depth: depth * 1.14,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.022,
      bevelSegments: 3,
      curveSegments: 56,
    }));
    stepGeo.translate(0, 0, -depth * 0.57);
    bakeStoneAO(stepGeo, {
      shadowColor: 0x566d94,
      bottomBand: 0.14,
      bottomStrength: 0.24,
      topBand: 0.14,
      topStrength: 0.22,
      downwardStrength: 0.30,
      maxDarken: 0.40,
    });
    ag.add(new THREE.Mesh(stepGeo, mats.carvedStoneTrim));
    return ag;
  }

  const frontArchSpecs = [
    { x: -22.3, width: 5.2 },
    { x: -13.28, width: 11.45 },
    { x: 0.0, width: 13.7 },
    { x: 13.28, width: 11.45 },
    { x: 22.3, width: 5.2 },
  ];
  frontArchSpecs.forEach((spec) => {
    const arch = buildHighDetailFrontArch(spec.width, 8.38, 0.30, 0.44);
    arch.position.set(spec.x, 0, frontArchZ);
    fgGroup.add(arch);
  });

  // 纤细精雕雪瓷前景柱束 + 6 阶古典倒角收分线脚柱头与 3 阶倒角柱础（彻底根除“白方砖+橘黄粗条”！）
  const coupledPierXs = [-19.4, -7.15, 7.15, 19.4];
  const seamShaftGeo = tracker.geo(bakeStoneAO(new THREE.BoxGeometry(0.18, 4.98, 0.56, 2, 8, 2), {
    bottomBand: 0.14, bottomStrength: 0.24, topBand: 0.14, topStrength: 0.24, downwardStrength: 0.12,
  }));
  const seamFluteRibGeo = tracker.geo(bakeStoneAO(new THREE.CylinderGeometry(0.036, 0.040, 4.86, 10, 4), {
    bottomBand: 0.14, bottomStrength: 0.24, topBand: 0.14, topStrength: 0.24,
  }));
  const seamMidAnnuletGeo = createBeveledSlabGeo(0.76, 0.082, 0.62, 0.018, 3);
  // 3 阶倒角古典柱础
  const seamBaseTier1Geo = createBeveledSlabGeo(0.86, 0.13, 0.70, 0.020, 3);
  const seamBaseTier2Geo = createBeveledSlabGeo(0.78, 0.095, 0.64, 0.018, 3);
  const seamBaseTier3Geo = createBeveledSlabGeo(0.71, 0.072, 0.59, 0.015, 3);
  // 32 段顺滑古典车削钟形柱头 + 优雅倒角冠板与极细拉丝香槟金压边（彻底淘汰方砖叠层与发黑沟槽！）
  const fgCapBellGeo = tracker.geo(bakeStoneAO(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.355, 0.0),
    new THREE.Vector2(0.382, 0.024),
    new THREE.Vector2(0.360, 0.052),
    new THREE.Vector2(0.372, 0.112),
    new THREE.Vector2(0.404, 0.182),
    new THREE.Vector2(0.438, 0.248),
    new THREE.Vector2(0.464, 0.296),
    new THREE.Vector2(0.456, 0.316),
    new THREE.Vector2(0.001, 0.316),
  ], 32), { bottomBand: 0.22, bottomStrength: 0.14, topBand: 0.16, topStrength: 0.10, downwardStrength: 0.16, maxDarken: 0.22 }));
  const fgCapNeckGoldGeo = tracker.geo(new THREE.TorusGeometry(0.396, 0.015, 8, 32));
  fgCapNeckGoldGeo.rotateX(Math.PI * 0.5);
  const capAbacusGeo = createBeveledSlabGeo(0.92, 0.098, 0.72, 0.024, 3, {
    bottomBand: 0.26,
    bottomStrength: 0.14,
    topBand: 0.12,
    topStrength: 0.08,
    downwardStrength: 0.16,
    maxDarken: 0.22,
  });
  const capGoldTrimGeo = tracker.geo(new THREE.BoxGeometry(0.93, 0.016, 0.73));

  coupledPierXs.forEach((px) => {
    const seamShaft = new THREE.Mesh(seamShaftGeo, mats.marbleRelief);
    seamShaft.position.set(px, 2.58, frontArchZ);
    const ribFL = new THREE.Mesh(seamFluteRibGeo, mats.carvedStoneRelief);
    ribFL.position.set(px - 0.075, 2.58, frontArchZ + 0.28);
    const ribFR = new THREE.Mesh(seamFluteRibGeo, mats.carvedStoneRelief);
    ribFR.position.set(px + 0.075, 2.58, frontArchZ + 0.28);
    const midAnnulet = new THREE.Mesh(seamMidAnnuletGeo, mats.carvedStoneTrim);
    midAnnulet.position.set(px, 2.48, frontArchZ);

    const base1 = new THREE.Mesh(seamBaseTier1Geo, mats.marblePlinth);
    base1.position.set(px, 0.065, frontArchZ);
    const base2 = new THREE.Mesh(seamBaseTier2Geo, mats.carvedStoneTrim);
    base2.position.set(px, 0.175, frontArchZ);
    const base3 = new THREE.Mesh(seamBaseTier3Geo, mats.marbleRelief);
    base3.position.set(px, 0.255, frontArchZ);

    const capBell = new THREE.Mesh(fgCapBellGeo, mats.carvedStoneRelief);
    capBell.position.set(px, 5.04, frontArchZ);
    capBell.scale.set(1.0, 1.0, 0.78);
    const capGoldNeck = new THREE.Mesh(fgCapNeckGoldGeo, mats.gildedBrass);
    capGoldNeck.position.set(px, 5.064, frontArchZ);
    capGoldNeck.scale.set(1.0, 1.0, 0.78);
    const capAbacus = new THREE.Mesh(capAbacusGeo, mats.marbleRelief);
    capAbacus.position.set(px, 5.40, frontArchZ);
    const capGoldTrim = new THREE.Mesh(capGoldTrimGeo, mats.champagneGold);
    capGoldTrim.position.set(px, 5.458, frontArchZ);

    fgGroup.add(
      seamShaft, ribFL, ribFR, midAnnulet,
      base1, base2, base3,
      capBell, capGoldNeck, capAbacus, capGoldTrim
    );
  });

  // 前景顶部连续哥特拱肩檐口横梁（稳固衔接 hallway.js 前拱肋石牛腿 y=8.24, z=3.92 与 y=9.6 穹顶，全接 AO 阴影）
  const fgFrieze = new THREE.Mesh(
    tracker.geo(bakeStoneAO(new THREE.BoxGeometry(51.8, 1.32, 0.68, 4, 4, 1), {
      bottomBand: 0.24, bottomStrength: 0.26, topBand: 0.20, topStrength: 0.22, downwardStrength: 0.28,
    })),
    mats.carvedStoneFrieze
  );
  fgFrieze.position.set(0, 8.94, frontArchZ - 0.08);
  const fgGoldFillet = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(51.9, 0.036, 0.73)), mats.champagneGold);
  fgGoldFillet.position.set(0, 8.26, frontArchZ - 0.08);
  const fgCrownCornice = new THREE.Mesh(
    createBeveledSlabGeo(52.0, 0.18, 0.80, 0.024, 3),
    mats.carvedStoneTrim
  );
  fgCrownCornice.position.set(0, 9.50, frontArchZ - 0.08);
  fgGroup.add(fgFrieze, fgGoldFillet, fgCrownCornice);

  // 前景素雅深皇家蓝重磅丝绒束腰垂帘（前移贴靠石柱背 z=3.99 并配两端金属托架，远离柱正面 z=4.61 壁灯，零浮空零穿模！）
  const fgCurtainConfigs = [
    { x: -19.76, w: 0.50, side: 1, phase: 0.4 },
    { x: -19.04, w: 0.50, side: -1, phase: 1.1 },
    { x: -7.51, w: 0.50, side: 1, phase: 1.9 },
    { x: -6.79, w: 0.50, side: -1, phase: 2.5 },
    { x: 6.79, w: 0.50, side: 1, phase: 3.2 },
    { x: 7.51, w: 0.50, side: -1, phase: 3.9 },
    { x: 19.04, w: 0.50, side: 1, phase: 4.6 },
    { x: 19.76, w: 0.50, side: -1, phase: 5.3 },
  ];

  const tieBandGeo = tracker.geo(new THREE.TorusGeometry(0.16, 0.013, 8, 20));
  const tieBossGeo = tracker.geo(new THREE.SphereGeometry(0.028, 8, 8));
  const tieTasselGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.020, 0.015),
    new THREE.Vector2(0.017, 0.072),
    new THREE.Vector2(0.009, 0.102),
    new THREE.Vector2(0.013, 0.120),
    new THREE.Vector2(0.002, 0.130),
  ], 10));
  // 前移贴靠前景石柱背面（柱背 4.04，帘心 3.99 仅距 5cm），托架深锚入柱背与柱头冠板，彻底远离柱正面壁灯(z=4.61)！
  const fgCurtainZ = frontArchZ - 0.33;

  fgCurtainConfigs.forEach((cc) => {
    const curtain = createRoyalVelvetCurtain({
      width: cc.w,
      height: 5.18,
      pleats: 5,
      foldDepth: 0.068,
      tieBack: true,
      withRod: true,
      pierSide: cc.side,
    });
    curtain.position.set(cc.x, 2.65, fgCurtainZ);
    fgGroup.add(curtain);
    registerFabric(curtain, cc.phase, 0.55);

    // 帘底柔和贴地接触阴影
    addContactShadow(cc.x, fgCurtainZ + 0.04, 0.68, 0.34, 0.22, { shape: 'oval', y: 0.009, renderOrder: 3 });

    const tieRing = new THREE.Mesh(tieBandGeo, mats.champagneGold);
    tieRing.rotation.x = Math.PI * 0.5;
    tieRing.scale.set(1.12, 0.50, 1.0);
    tieRing.position.set(cc.x, 2.03, fgCurtainZ + 0.022);
    const tieBoss = new THREE.Mesh(tieBossGeo, mats.gildedBrass);
    tieBoss.position.set(cc.x - cc.side * 0.18, 2.03, fgCurtainZ + 0.042);
    const tieTassel = new THREE.Mesh(tieTasselGeo, mats.champagneGold);
    tieTassel.position.set(cc.x - cc.side * 0.18, 1.88, fgCurtainZ + 0.042);
    fgGroup.add(tieRing, tieBoss, tieTassel);
  });

  // =========================================================================
  // 2. 中景后墙立面精修：无穿模盲拱石框（tracery: false 绝不戳穿挂旗！）+ PBR 整石浮雕线脚
  //    （高窗已由 hallway.js 升级为双联尖拱圣礼拜堂彩窗，此处不再重复叠窗框遮挡彩玻！）
  // =========================================================================
  const midFacadeGroup = new THREE.Group();
  midFacadeGroup.name = 'hallway_near_midground_facade';
  group.add(midFacadeGroup);

  const blindBaySpecs = [
    { x: -22.0, w: 3.05, h: 3.82 },
    { x: -13.5, w: 3.35, h: 3.82 },
    { x: -3.6, w: 3.55, h: 3.82 },
    { x: 6.4, w: 3.55, h: 3.82 },
    { x: 15.9, w: 3.05, h: 3.82 },
  ];

  blindBaySpecs.forEach((bb) => {
    const blindArch = refineArchStone(H.createExtrudedGothicArch(tracker, {
      width: bb.w,
      height: bb.h,
      frameWidth: 0.16,
      depth: 0.10,
      springRatio: 0.56,
      color: 0xd4e0ef,
      accentColor: 0xdcb86a,
      tracery: false, // 严格关闭盲窗内部石条，确保皇家蓝主挂旗干爽完整零穿模！
      pillarBases: false,
      withShadow: false,
    }), 'plaster');
    blindArch.position.set(bb.x, 4.74, -3.35);
    midFacadeGroup.add(blindArch);
  });

  // 2c. 中檐与顶檐下方哥特石雕齿饰（plaster 整石 PBR 微浮雕，明亮雪瓷同色系 carvedStoneRelief，InstancedMesh 高效渲染）
  {
    const dentilPortraitXs = [-15.9, -11.1, -6.1, -1.1, 8.9, 13.7];
    const dentilPilasterXs = [-24.2, -19.8, 3.9, 18.1, 22.8];
    const lowerDentilGeo = tracker.geo(bakeStoneAO(new THREE.BoxGeometry(0.085, 0.075, 0.10), { downwardStrength: 0.28 }));
    const upperDentilGeo = tracker.geo(bakeStoneAO(new THREE.BoxGeometry(0.16, 0.15, 0.18), { downwardStrength: 0.28 }));
    const lowerXs = [];
    for (let dx = -24.8; dx <= 24.8; dx += 0.64) {
      // 精准对齐拱门外拱券边界：避开露台拱顶[-4.26,-2.94]、花园大拱门[-0.02,2.82]与礼拜堂尖拱[5.88,6.92]
      if (dx > -4.26 && dx < -2.94) continue;
      if (dx > -0.02 && dx < 2.82) continue;
      if (dx > 5.88 && dx < 6.92) continue;
      // 严格跳过全部 6 处肖像壁龛 [px - 1.08, px + 1.08] 与全部 5 根主壁柱 [px - 0.44, px + 0.44]
      let blocked = false;
      for (let i = 0; i < dentilPortraitXs.length; i++) {
        if (dx >= dentilPortraitXs[i] - 1.08 && dx <= dentilPortraitXs[i] + 1.08) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      for (let i = 0; i < dentilPilasterXs.length; i++) {
        if (dx >= dentilPilasterXs[i] - 0.44 && dx <= dentilPilasterXs[i] + 0.44) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      lowerXs.push(dx);
    }
    const upperXs = [];
    for (let dx = -25.0; dx <= 25.0; dx += 0.62) {
      upperXs.push(dx);
    }

    const dummy = new THREE.Object3D();
    const lowerDentilInst = new THREE.InstancedMesh(lowerDentilGeo, mats.carvedStoneRelief, lowerXs.length);
    lowerDentilInst.name = 'hallway_near_lower_dentils';
    for (let i = 0; i < lowerXs.length; i++) {
      dummy.position.set(lowerXs[i], 4.43, -3.30);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lowerDentilInst.setMatrixAt(i, dummy.matrix);
    }
    lowerDentilInst.instanceMatrix.needsUpdate = true;

    const upperDentilInst = new THREE.InstancedMesh(upperDentilGeo, mats.carvedStoneRelief, upperXs.length);
    upperDentilInst.name = 'hallway_near_upper_dentils';
    for (let i = 0; i < upperXs.length; i++) {
      dummy.position.set(upperXs[i], 8.92, -3.19);
      dummy.scale.set(1.05, 1.15, 1.15);
      dummy.updateMatrix();
      upperDentilInst.setMatrixAt(i, dummy.matrix);
    }
    upperDentilInst.instanceMatrix.needsUpdate = true;

    midFacadeGroup.add(lowerDentilInst, upperDentilInst);
  }

  // 2d. 护墙板大理石浮雕框线（worldTex.bumps.marble PBR 微浮雕）与壁柱斜角石肋精修
  const dadoPanelXs = [
    { x: -23.0, w: 1.24 },
    { x: -21.4, w: 1.38 },
    { x: -15.9, w: 1.46 },
    { x: -11.1, w: 1.46 },
    { x: -6.1, w: 1.46 },
    { x: -1.1, w: 1.46 },
    { x: 8.9, w: 1.46 },
    { x: 13.7, w: 1.46 },
    { x: 24.25, w: 1.48 },
  ];
  const dadoPinGeo = tracker.geo(new THREE.OctahedronGeometry(0.036, 0));

  dadoPanelXs.forEach((dp) => {
    const outerBead = new THREE.Mesh(
      createBeveledSlabGeo(dp.w, 1.02, 0.042, 0.010, 2),
      mats.marblePlinth
    );
    outerBead.position.set(dp.x, 0.97, -3.352);
    const innerSlab = new THREE.Mesh(
      createBeveledSlabGeo(dp.w - 0.16, 0.84, 0.052, 0.012, 2),
      mats.marbleRelief
    );
    innerSlab.position.set(dp.x, 0.97, -3.346);
    midFacadeGroup.add(outerBead, innerSlab);
  });

  // 5 根实心主壁柱增补多阶倒角大理石底座台沿与两侧细哥特石肋（彻底移除悬空豆腐块 corbelScroll 与穿插柱头的圆盘 bossDisc，令柱身顺滑衔接 Lathe 起拱柱头！）
  const fullPilasterXs = [-24.2, -19.8, 3.9, 18.1, 22.8];
  const marbleBaseCollarGeo = createBeveledSlabGeo(0.76, 0.14, 0.46, 0.018, 3);
  const fluteRibGeo = tracker.geo(bakeStoneAO(new THREE.CylinderGeometry(0.042, 0.048, 4.18, 8, 4), {
    bottomBand: 0.14, bottomStrength: 0.22, topBand: 0.14, topStrength: 0.20,
  }));

  fullPilasterXs.forEach((px) => {
    const collar = new THREE.Mesh(marbleBaseCollarGeo, mats.marblePlinth);
    collar.position.set(px, 0.07, -3.28);
    const ribL = new THREE.Mesh(fluteRibGeo, mats.carvedStoneRelief);
    ribL.position.set(px - 0.18, 2.52, -3.23);
    const ribR = new THREE.Mesh(fluteRibGeo, mats.carvedStoneRelief);
    ribR.position.set(px + 0.18, 2.52, -3.23);
    midFacadeGroup.add(collar, ribL, ribR);
  });

  // 6 处肖像/纹章双柱壁龛增补倒角大理石柱脚与顶部哥特浮雕檐饰（位于画框射灯之上 y=4.44）
  const portraitPierXs = [-15.9, -11.1, -6.1, -1.1, 8.9, 13.7];
  const twinFootGeo = createBeveledSlabGeo(0.26, 0.28, 0.32, 0.016, 3);
  const hoodBeamGeo = createBeveledSlabGeo(1.96, 0.10, 0.24, 0.016, 3);
  const hoodGoldGeo = tracker.geo(new THREE.BoxGeometry(1.98, 0.022, 0.25));

  portraitPierXs.forEach((px) => {
    [-0.92, 0.92].forEach((ox) => {
      const foot = new THREE.Mesh(twinFootGeo, mats.marblePlinth);
      foot.position.set(px + ox, 0.14, -3.31);
      midFacadeGroup.add(foot);
    });
    const hood = new THREE.Mesh(hoodBeamGeo, mats.carvedStoneRelief);
    hood.position.set(px, 4.44, -3.31);
    const hoodGold = new THREE.Mesh(hoodGoldGeo, mats.champagneGold);
    hoodGold.position.set(px, 4.38, -3.29);
    midFacadeGroup.add(hood, hoodGold);
  });

  // 2e. 二层高窗古典雪瓷鎏金花瓶栏杆廊台（Triforium Balustrades，精准落位于 5 扇高窗窗台下沿，严避壁柱、挂旗与中央花园拱顶！）
  {
    const triforiumGroup = new THREE.Group();
    triforiumGroup.name = 'hallway_near_triforium_balustrades';
    const balusterGeo = tracker.geo(bakeStoneAO(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.044, 0.0),
      new THREE.Vector2(0.042, 0.03),
      new THREE.Vector2(0.024, 0.065),
      new THREE.Vector2(0.046, 0.145),
      new THREE.Vector2(0.022, 0.235),
      new THREE.Vector2(0.036, 0.285),
      new THREE.Vector2(0.044, 0.31),
      new THREE.Vector2(0.002, 0.31),
    ], 12), { bottomBand: 0.25, bottomStrength: 0.18, topBand: 0.20, topStrength: 0.15, maxDarken: 0.22 }));

    const triforiumBays = [
      { x: -18.2, w: 2.38, baseY: 4.74, h: 0.34, count: 9 },
      { x: -8.6,  w: 2.46, baseY: 4.74, h: 0.34, count: 9 },
      { x: 1.4,   w: 2.72, baseY: 5.38, h: 0.44, count: 11 }, // 中央皇家高窗挑台（位于花园大拱顶 5.22 之上、高窗底 5.94 之下！）
      { x: 11.4,  w: 2.46, baseY: 4.74, h: 0.34, count: 9 },
      { x: 19.6,  w: 2.32, baseY: 4.74, h: 0.34, count: 9 },
    ];
    triforiumBays.forEach((bay) => {
      const bz = -3.26;
      const sillBase = new THREE.Mesh(createBeveledSlabGeo(bay.w + 0.18, 0.065, 0.24, 0.012, 2), mats.marblePlinth);
      sillBase.position.set(bay.x, bay.baseY + 0.032, bz);
      const railTop = new THREE.Mesh(createBeveledSlabGeo(bay.w + 0.22, 0.058, 0.26, 0.014, 2), mats.carvedStoneRelief);
      railTop.position.set(bay.x, bay.baseY + bay.h + 0.028, bz);
      const railGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(bay.w + 0.24, 0.018, 0.27)), mats.champagneGold);
      railGold.position.set(bay.x, bay.baseY + bay.h + 0.062, bz);
      triforiumGroup.add(sillBase, railTop, railGold);
      // 两侧雕花端墩
      [-bay.w * 0.5, bay.w * 0.5].forEach((ox) => {
        const post = new THREE.Mesh(createBeveledSlabGeo(0.14, bay.h, 0.20, 0.012, 2), mats.marbleRelief);
        post.position.set(bay.x + ox, bay.baseY + bay.h * 0.5 + 0.02, bz);
        triforiumGroup.add(post);
      });
      // 中间车削花瓶石栏杆柱
      const span = bay.w - 0.30;
      const scaleY = Math.max(0.75, (bay.h - 0.04) / 0.31);
      for (let bi = 0; bi < bay.count; bi++) {
        const bx = bay.x - span * 0.5 + (bi / Math.max(1, bay.count - 1)) * span;
        const bal = new THREE.Mesh(balusterGeo, mats.marbleRelief);
        bal.scale.set(0.92, scaleY, 0.92);
        bal.position.set(bx, bay.baseY + 0.055, bz);
        triforiumGroup.add(bal);
      }
    });
    midFacadeGroup.add(triforiumGroup);
  }

  // =========================================================================
  // 3. 维斯特利亚公爵长廊极简深皇家蓝丝绒挂毯（全面改用 H.createHeraldicBannerMesh + GPT 精绘 banner_vesteria_hallway，零粗大横条纹！）
  // =========================================================================
  const tapestryGroup = new THREE.Group();
  tapestryGroup.name = 'hallway_near_wisteria_tapestries';
  group.add(tapestryGroup);

  const tapestrySpecs = [
    // 西端墙（育婴室两侧 + 拱顶中央家族纹章挂毯）
    { x: -25.34, y: 3.55, z: -2.25, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.44, h: 3.00, pleats: 3, fold: 0.065, phase: 0.2 },
    { x: -25.34, y: 3.55, z: 2.45, rotY: Math.PI * 0.5, style: 'tapestry', w: 1.44, h: 3.00, pleats: 3, fold: 0.065, phase: 0.9 },
    { x: -25.34, y: 7.15, z: 0.2, rotY: Math.PI * 0.5, style: 'banner', w: 1.32, h: 2.60, pleats: 3, fold: 0.058, phase: 1.5 },

    // 东端墙（地下酒窖两侧避让壁挂火把 + 拱顶中央家族纹章挂毯）
    { x: 25.34, y: 3.55, z: -2.05, rotY: -Math.PI * 0.5, style: 'tapestry', w: 1.44, h: 3.00, pleats: 3, fold: 0.065, phase: 2.1 },
    { x: 25.34, y: 3.65, z: 3.02, rotY: -Math.PI * 0.5, style: 'banner', w: 1.02, h: 2.35, pleats: 3, fold: 0.055, phase: 2.7 },
    { x: 25.34, y: 7.15, z: 1.1, rotY: -Math.PI * 0.5, style: 'banner', w: 1.32, h: 2.60, pleats: 3, fold: 0.058, phase: 3.3 },

    // 后墙西翼空墙段挂毯（东翼 24.25 留给油画静物，零重叠！）
    { x: -23.0, y: 3.22, z: -3.28, rotY: 0, style: 'tapestry', w: 1.14, h: 2.42, pleats: 3, fold: 0.06, phase: 0.6 },

    // 近景实心拱墩柱身正立面上段纤细仪仗吊旗（y=4.38 位于壁灯顶 3.33 之上、柱头 5.04 之下，支架深插 z=4.60 实心石柱身零悬空！）
    { x: -19.4, y: 4.38, z: frontArchZ + 0.36, rotY: 0, style: 'banner', w: 0.44, h: 0.96, pleats: 2, fold: 0.025, phase: 0.8 },
    { x: -7.15, y: 4.38, z: frontArchZ + 0.36, rotY: 0, style: 'banner', w: 0.44, h: 0.96, pleats: 2, fold: 0.025, phase: 2.0 },
    { x: 7.15, y: 4.38, z: frontArchZ + 0.36, rotY: 0, style: 'banner', w: 0.44, h: 0.96, pleats: 2, fold: 0.025, phase: 3.4 },
    { x: 19.4, y: 4.38, z: frontArchZ + 0.36, rotY: 0, style: 'banner', w: 0.44, h: 0.96, pleats: 2, fold: 0.025, phase: 4.7 },
  ];

  tapestrySpecs.forEach((ts) => {
    const tap = typeof H.createHeraldicBannerMesh === 'function'
      ? H.createHeraldicBannerMesh(tracker, {
          textureKey: 'banner_vesteria_hallway',
          width: ts.w,
          height: ts.h,
          hemStyle: 'straight',
          pleats: ts.pleats,
          foldDepth: ts.fold,
          withRod: true,
          withFringe: false,
          withBrackets: true,
          goldColor: 0xd8b970,
          anchor: 'center',
        })
      : createRoyalVelvetCurtain({
          width: ts.w,
          height: ts.h,
          pleats: ts.pleats,
          foldDepth: ts.fold,
          tieBack: false,
          withRod: true,
        });
    tap.position.set(ts.x, ts.y, ts.z);
    if (ts.rotY) tap.rotation.y = ts.rotY;
    tapestryGroup.add(tap);
    registerFabric(tap, ts.phase, ts.style === 'tapestry' ? 0.45 : 0.65);
  });

  // =========================================================================
  // 4. 精准接触阴影贴片（H.createContactShadowDecal）：彻底消除室内漂浮感
  // =========================================================================

  // 4a. 全部 11 组后墙壁柱及图书室门槛底部柔和定向接触阴影（顺北窗光照微偏 +Z，y ∈ [0.008,0.013]）
  fullPilasterXs.forEach((px) => {
    addContactShadow(px, -3.02, 1.16, 0.96, 0.28, { shape: 'oval', y: 0.009 });
  });
  portraitPierXs.forEach((px) => {
    addContactShadow(px - 0.92, -3.12, 0.56, 0.68, 0.26, { shape: 'oval', y: 0.009 });
    addContactShadow(px + 0.92, -3.12, 0.56, 0.68, 0.26, { shape: 'oval', y: 0.009 });
  });
  // 公爵府图书室双级大理石门槛接地定向阴影
  addContactShadow(-8.6, -2.96, 2.92, 0.72, 0.24, { shape: 'rect', y: 0.008, renderOrder: 2 });

  // 4b. 中央花园大拱门科林斯双石柱、雕槽冰霜百合花钵（精确同步 ux=±2.35, z=0.75 -> 世界 x=-0.95/+3.75, z=-2.57）与石门阶定向接触阴影
  addContactShadow(-0.16, -3.08, 1.12, 1.12, 0.28, { shape: 'oval', y: 0.010, renderOrder: 3 });
  addContactShadow(2.96, -3.08, 1.12, 1.12, 0.28, { shape: 'oval', y: 0.010, renderOrder: 3 });
  addContactShadow(-0.95, -2.50, 1.00, 1.06, 0.26, { shape: 'oval', y: 0.009, renderOrder: 3 });
  addContactShadow(-0.95, -2.57, 0.70, 0.70, 0.42, { shape: 'rect', y: 0.012, renderOrder: 4, maxOpacity: 0.44 });
  addContactShadow(3.75, -2.50, 1.00, 1.06, 0.26, { shape: 'oval', y: 0.009, renderOrder: 3 });
  addContactShadow(3.75, -2.57, 0.70, 0.70, 0.42, { shape: 'rect', y: 0.012, renderOrder: 4, maxOpacity: 0.44 });
  addContactShadow(1.4, -2.88, 3.96, 1.04, 0.22, { shape: 'rect', y: 0.008, renderOrder: 2 });

  // 4c. 4 尊雕塑骑士底座双层柔和定向 Contact AO 阴影（与 hallway.js 精确同步：西前景骑士 (-5.20,2.24)，东翼 heroKnight (8.05,-2.15)！）
  const knightSpecs = [
    { x: -23.2, z: -2.35, rotY: 0.42 },
    { x: -5.20, z: 2.24, rotY: 0.44 },
    { x: 8.05, z: -2.15, rotY: -0.34 },
    { x: 18.1, z: -2.35, rotY: -0.42 },
  ];
  knightSpecs.forEach((kn) => {
    addContactShadow(kn.x + 0.03, kn.z + 0.10, 1.32, 1.38, 0.20, { shape: 'oval', y: 0.009, renderOrder: 3 });
    addContactShadow(kn.x, kn.z, 1.00, 1.00, 0.30, { shape: 'oval', y: 0.012, renderOrder: 4 });
  });

  // 4d. 5 张巴洛克雕花肖像玄关桌（含每张桌 4 只路易十六铜包脚精准贴地 Contact AO）、5 尊圣火盆、2 张路易十五长凳与 3 处机关立柱柔和定向接地阴影
  [-21.4, -11.1, -6.1, 8.9, 13.7].forEach((tx) => {
    addContactShadow(tx, -2.84, 1.60, 0.88, 0.28, { shape: 'oval', y: 0.010, renderOrder: 3 });
    [[-0.50, -0.165], [0.50, -0.165], [-0.50, 0.165], [0.50, 0.165]].forEach(([lx, lz]) => {
      addContactShadow(tx + lx, -2.88 + lz, 0.24, 0.24, 0.40, { shape: 'oval', y: 0.012, renderOrder: 4, maxOpacity: 0.42 });
    });
  });

  [
    { x: -1.1, z: 2.28, s: 1.0 },
    { x: -15.12, z: -2.16, s: 0.85 },
    { x: -7.22, z: -2.08, s: 0.85 },
    { x: 8.25, z: 2.28, s: 0.85 },
    { x: 14.74, z: -2.16, s: 0.85 },
  ].forEach((br) => {
    // 平滑正圆径向羽化接地影（零锯齿多边形假影）
    addContactShadow(br.x, br.z + 0.04, 1.24 * br.s, 1.24 * br.s, 0.22, { shape: 'oval', y: 0.009, renderOrder: 3 });
    addContactShadow(br.x, br.z, 0.88 * br.s, 0.88 * br.s, 0.34, { shape: 'oval', y: 0.012, renderOrder: 4 });
  });

  [-21.0, 14.2].forEach((bx) => {
    addContactShadow(bx, 2.46, 2.34, 0.96, 0.24, { shape: 'oval', y: 0.010, renderOrder: 3 });
  });

  addContactShadow(-10.15, 1.66, 1.00, 1.04, 0.26, { shape: 'oval', y: 0.010, renderOrder: 3 });
  addContactShadow(9.75, 1.72, 1.04, 1.08, 0.26, { shape: 'oval', y: 0.010, renderOrder: 3 });
  addContactShadow(-16.85, 1.80, 1.32, 1.38, 0.26, { shape: 'oval', y: 0.010, renderOrder: 3 });

  // 4e. 近景左右大柱底墩柔和定向双层 Contact AO（同步 ±7.15 / ±19.4）
  [-25.0, -19.4, -7.15, 7.15, 19.4, 25.0].forEach((px) => {
    addContactShadow(px, frontArchZ + 0.08, 1.44, 1.18, 0.24, { shape: 'oval', y: 0.009, renderOrder: 3 });
    addContactShadow(px, frontArchZ, 1.00, 0.86, 0.30, { shape: 'oval', y: 0.012, renderOrder: 4 });
  });

  // 4e-2. 希尔维亚（实时跟随 playerPos）与长姐贝蒂（-6.0, 0.7）紧致双靴深炭黑接触影（地毯层 opacity=0.55，精准压暗绯红长毯！）
  const sylviaContactAo = addContactShadow(0.0, 0.5, 0.68, 0.34, 0.55, { shape: 'boots', y: 0.034, renderOrder: 5, maxOpacity: 0.58 });
  addContactShadow(-6.0, 0.7, 0.72, 0.36, 0.55, { shape: 'boots', y: 0.034, renderOrder: 5, maxOpacity: 0.58 });

  // 绯红长毯（x∈[-24,24], z∈[-1.18,+1.28]）两侧连续分段接触阴影 + 两端流苏落地影
  for (let i = 0; i < 8; i++) {
    const segX = -21.0 + i * 6.0;
    addContactShadow(segX, -1.27, 6.35, 0.42, 0.24, { shape: 'rect', y: 0.008, renderOrder: 2 });
    addContactShadow(segX, 1.37, 6.35, 0.42, 0.24, { shape: 'rect', y: 0.008, renderOrder: 2 });
    // 前景石收边沿内侧与后墙踢脚线阴影带
    addContactShadow(segX, 3.42, 6.6, 0.34, 0.20, { shape: 'rect', y: 0.008, renderOrder: 2 });
    addContactShadow(segX, -3.22, 6.6, 0.36, 0.22, { shape: 'rect', y: 0.008, renderOrder: 2 });
  }
  addContactShadow(-24.22, 0.05, 0.68, 2.76, 0.24, { shape: 'rect', y: 0.008, renderOrder: 2 });
  addContactShadow(24.22, 0.05, 0.68, 2.76, 0.24, { shape: 'rect', y: 0.008, renderOrder: 2 });

  // =========================================================================
  // 4f. 已彻底清除希尔维亚身后白大理石地上违和的室内灰蓝水渍贴片（createWetPuddleMirror）！
  //     仅保留极淡的抛光大理石窗光斜映柔辉，保持雪瓷地面洁净通透
  // =========================================================================

  // 抛光雪瓷大理石窗光斜映高光带（长毯南侧对应双拱门透光落地处 z≈1.90，宽 0.44m，严格 z∈[1.68,2.12] 严避长毯与前方家具）
  {
    let sheenTex = null;
    if (typeof document !== 'undefined' && document.createElement) {
      const sc = document.createElement('canvas');
      sc.width = 256;
      sc.height = 128;
      const sg = sc.getContext('2d');
      sg.clearRect(0, 0, 256, 128);
      const rg = sg.createRadialGradient(128, 64, 10, 128, 64, 122);
      rg.addColorStop(0.0, 'rgba(235, 246, 255, 0.85)');
      rg.addColorStop(0.42, 'rgba(186, 224, 254, 0.42)');
      rg.addColorStop(0.78, 'rgba(255, 240, 200, 0.14)');
      rg.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      sg.fillStyle = rg;
      sg.fillRect(0, 0, 256, 128);
      // 模拟大理石接缝处微光反射断层
      sg.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      sg.lineWidth = 1.5;
      sg.beginPath();
      sg.moveTo(42, 64);
      sg.lineTo(214, 64);
      sg.stroke();
      sheenTex = new THREE.CanvasTexture(sc);
      if ('SRGBColorSpace' in THREE) sheenTex.colorSpace = THREE.SRGBColorSpace;
      sheenTex.needsUpdate = true;
      tracker.tex(sheenTex);
    }
    const sheenGeo = tracker.geo(new THREE.PlaneGeometry(1.0, 1.0));
    sheenGeo.rotateX(-Math.PI * 0.5);
    const sheenSpots = [
      { x: -3.55, z: 1.94, w: 2.38, d: 0.72, baseOp: 0.28 },
      { x: 1.40, z: 1.92, w: 2.95, d: 0.76, baseOp: 0.32 },
    ];
    for (let i = 0; i < sheenSpots.length; i++) {
      const ss = sheenSpots[i];
      const sm = tracker.mat(new THREE.MeshBasicMaterial({
        map: sheenTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: ss.baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }));
      const mesh = new THREE.Mesh(sheenGeo, sm);
      mesh.position.set(ss.x, 0.012, ss.z);
      mesh.scale.set(ss.w, 1, ss.d);
      mesh.renderOrder = 2;
      group.add(mesh);
      floorSheenMats.push({ mat: sm, baseOp: ss.baseOp, phase: i * 1.4 });
    }
  }

  // =========================================================================
  // 4g. R6 增补：东西端廊口典雅石雕护脚座（贴靠端墙角落 |x|=24.86 > walkBounds 24.0）与精细接触阴影
  // =========================================================================
  {
    const bollardGroup = new THREE.Group();
    bollardGroup.name = 'hallway_near_end_stone_bollards';
    group.add(bollardGroup);

    const bollardProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.21, 0.0),
      new THREE.Vector2(0.21, 0.08),
      new THREE.Vector2(0.165, 0.13),
      new THREE.Vector2(0.135, 0.20),
      new THREE.Vector2(0.125, 0.46),
      new THREE.Vector2(0.155, 0.54),
      new THREE.Vector2(0.185, 0.61),
      new THREE.Vector2(0.145, 0.66),
      new THREE.Vector2(0.095, 0.69),
      new THREE.Vector2(0.002, 0.70),
    ];
    const bollardLatheGeo = tracker.geo(bakeStoneAO(new THREE.LatheGeometry(bollardProfile, 16), {
      bottomBand: 0.28, bottomStrength: 0.26, topBand: 0.16, topStrength: 0.14, downwardStrength: 0.26,
    }));
    const bollardPlinthGeo = createBeveledSlabGeo(0.46, 0.10, 0.46, 0.015, 3);
    const bollardRingGeo = tracker.geo(new THREE.TorusGeometry(0.142, 0.014, 8, 18));
    bollardRingGeo.rotateX(Math.PI * 0.5);
    const bollardOrbGeo = tracker.geo(new THREE.OctahedronGeometry(0.085, 1));

    // 严格置于育婴室拱门(-25.42, z=0.2)与地下酒窖拱门(+25.44, z=1.1)门框外侧墙角，零阻塞
    const bollardCoords = [
      { x: -24.86, z: -1.58 },
      { x: -24.86, z: 1.98 },
      { x: 24.86, z: -0.78 },
      { x: 24.86, z: 2.74 },
    ];
    for (let i = 0; i < bollardCoords.length; i++) {
      const bc = bollardCoords[i];
      const bg = new THREE.Group();
      bg.position.set(bc.x, 0, bc.z);

      const plinth = new THREE.Mesh(bollardPlinthGeo, mats.marblePlinth);
      plinth.position.y = 0.05;
      const body = new THREE.Mesh(bollardLatheGeo, mats.marbleRelief);
      body.position.y = 0.08;
      body.castShadow = true;
      const midRing = new THREE.Mesh(bollardRingGeo, mats.champagneGold);
      midRing.position.y = 0.38;
      const topRing = new THREE.Mesh(bollardRingGeo, mats.gildedBrass);
      topRing.scale.setScalar(1.32);
      topRing.position.y = 0.68;
      const orb = new THREE.Mesh(bollardOrbGeo, mats.crestCrystal);
      orb.position.y = 0.84;

      bg.add(plinth, body, midRing, topRing, orb);
      bollardGroup.add(bg);

      // 双层精细接地阴影（方座软影 + 核心咬地影）
      addContactShadow(bc.x, bc.z, 0.72, 0.72, 0.44, { shape: 'rect', y: 0.009 });
      addContactShadow(bc.x, bc.z, 0.52, 0.52, 0.30, { shape: 'oval', y: 0.011 });
    }
  }

  // （已彻底删除伸出红毯外沿刺进骑士底座与主角脚下的粗金压毯棒与橡果卡扣，改由 hallway.js 贴地 <=5mm 嵌毯细金条承担！）

  // =========================================================================
  // 帧更新：零 GC 室内微风帷幕、纹章挂毯、拱门银叶垂蔓与地坪水镜律动
  // =========================================================================
  const draftEnv = { windStrength: 0.25 };
  const sheenColDawn = new THREE.Color(0xdbeafe);
  const sheenColDusk = new THREE.Color(0xffd7b0);
  const sheenColNight = new THREE.Color(0x7dd3fc);
  let frameTick = 0;

  function update(dt, elapsed, env) {
    const rawWind = env && typeof env.windStrength === 'number' ? env.windStrength : 0.25;
    const baseDraft = 0.16 + rawWind * 0.38;
    const n = swayingFabrics.length;

    // 软渲染环境下隔帧分批更新布料顶点，首帧全量同步确保静帧截图垂褶饱满
    if (n > 0) {
      const stride = isSoftware && frameTick > 0 ? 2 : 1;
      const start = stride > 1 ? (frameTick & 1) : 0;
      for (let i = start; i < n; i += stride) {
        const item = swayingFabrics[i];
        draftEnv.windStrength = baseDraft * item.draftScale;
        item.handle.update(elapsed + item.phase, draftEnv);
      }
    }

    // 拱门柱肩小型银叶霜花垂蔓微摆
    for (let i = 0; i < swayingArchVines.length; i++) {
      const av = swayingArchVines[i];
      av.handle.sway(elapsed + av.phase, 0.45 + rawWind * 0.85);
    }

    // 拱门内侧微水汽镜面 & 抛光大理石窗光映带昼夜同步
    for (let i = 0; i < floorMirrors.length; i++) {
      floorMirrors[i].update(elapsed, env || null);
    }
    if (floorSheenMats.length > 0) {
      const sun = env && env.sunFactor ? env.sunFactor : 0;
      const dusk = env && env.duskFactor ? env.duskFactor : 0;
      const night = env && env.nightFactor ? env.nightFactor : 0;
      for (let i = 0; i < floorSheenMats.length; i++) {
        const item = floorSheenMats[i];
        item.mat.color.copy(sheenColDawn);
        if (dusk > 0.01) item.mat.color.lerp(sheenColDusk, dusk * 0.72);
        if (night > 0.01) item.mat.color.lerp(sheenColNight, night * 0.78);
        const breathe = 0.9 + 0.1 * Math.sin(elapsed * 1.15 + item.phase);
        const lum = 0.72 + sun * 0.38 + dusk * 0.26 + night * 0.12;
        item.mat.opacity = Math.min(0.42, item.baseOp * lum * breathe);
      }
    }

    // 希尔维亚双靴接触影实时同步玩家坐标（地毯上抬至 y=0.034 & opacity=0.55，大理石地坪落至 y=0.012 & opacity=0.38）
    if (sylviaContactAo && env && typeof env.playerX === 'number' && typeof env.playerZ === 'number') {
      const onCarpet = Math.abs(env.playerX) <= 24.0 && env.playerZ >= -1.18 && env.playerZ <= 1.28;
      sylviaContactAo.position.set(env.playerX, onCarpet ? 0.034 : 0.012, env.playerZ);
      if (sylviaContactAo.material) {
        sylviaContactAo.material.opacity = onCarpet ? 0.55 : 0.38;
      }
    }

    frameTick++;
  }

  function dispose() {
    swayingFabrics.length = 0;
    swayingArchVines.length = 0;
    floorMirrors.length = 0;
    floorSheenMats.length = 0;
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
 * js/world3d/layers/hallway/props.js
 * Step B 试点 · hallway（公爵府 · 祖先画廊长廊）细致物品景与贵族器物增强层
 *
 * 契约：
 * - 严禁 import 语句；仅导出 enhanceProps(THREE, ctx, built)
 * - 只增不减，严禁遮挡 walkBounds 通道、11 处传送门及既有 5 处微交互
 * - 每件落地摆件下方均配置 H.createContactShadowDecal 接触阴影
 * - 全部几何体 / 材质 / 贴图由 H.createTracker() 托管并于 dispose() 彻底释放
 */

const GENEALOGY_NOTES = [
  '翻开家谱手稿：泛黄羊皮纸上以皇家蓝墨水抄录着维斯特利亚历代承袭——“希尔维亚”一行旁，父亲以细银笔悄悄添了句“愿此生安稳无忧”。',
  '指尖掠过冰晶铜书签与尚带余温的雪瓷银边红茶：茶壶里泡着后园晒干的薄荷白花茶。若能一直这样慢悠悠地喝着下午茶度日，那该有多好呀。',
  '细读家谱夹页里的泛黄批注：原来维斯特利亚的冰系魔力不只用于北境守疆，先祖们也常在盛夏悄悄用它冰镇红茶与甜点……这点倒是深得我心。',
];

const DUCHESS_NOTES = [
  '端详巴洛克描金画框中的《维斯特利亚三姐妹像》：画中长姐贝蒂沉静端庄、次女希尔维亚银发澄澈、幼妹爱丽丝笑意明朗——暖金画灯映照下，仿佛定格了府邸最安稳的午后。',
  '俯身细读画架铜牌铭文：《维斯特利亚三姐妹像 · Sisters of Vesteria》——“愿雪瓷长廊永护三位明珠岁岁安澜。”父亲请宫廷画师落笔时，定是怀着这样的心愿吧。',
  '画廊暖光灯条微微亮起，油彩颜料间掺入的细碎冰晶云母泛起柔和清辉，映得画中三姐妹裙摆上的蓝金缎带流光溢彩。',
];

const ARMILLARY_NOTES = [
  '轻拨黄铜黄道环：几道刻着北境星座的细环缓缓错位转动，中央冰晶核映出赫兰雪原冬季的星轨——那片父亲常年守望的冻土，离暖融融的公爵府其实很远，又很近。',
  '细看底座铭文，竟是二代公爵夫人留下的星象测仪。铜环咬合的轻响不疾不徐，让人莫名想起冬日午后壁炉旁慢悠悠走动的座钟。',
  '指尖刚触到冰凉的黄铜极轴，悬浮的霜核便泛起一圈澄澈浅蓝微光，仿佛感应到了维斯特利亚血脉里的魔力。要是哪天能借着这般顺手的星图，安安稳稳逛遍领地就好了。',
];

function enhanceProps(THREE, ctx, built) {
  const { H, worldTex, isSoftware } = ctx || {};
  const tracker = H.createTracker();
  const group = new THREE.Group();
  group.name = 'hallway_layer_props';

  const updaters = [];
  const restorers = [];

  function hideReversibly(obj) {
    if (!obj) return;
    const prevVisible = obj.visible;
    obj.visible = false;
    restorers.push(() => { obj.visible = prevVisible; });
  }

  // =========================================================================
  // 共享精工材质与程序化纹理（全部纳入 tracker 托管）
  // =========================================================================
  function makeBlueWhitePorcelainTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    // 雪瓷釉白底色与细微垂直光泽过渡
    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#f8fbff');
    bg.addColorStop(0.45, '#eef5fc');
    bg.addColorStop(0.85, '#e2edf9');
    bg.addColorStop(1.0, '#d7e5f5');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // 瓶口与瓶肩皇家蓝钴青纹带 + 银金边线
    g.fillStyle = '#1658eb';
    g.fillRect(0, 12, 256, 10);
    g.fillRect(0, 56, 256, 6);
    g.fillRect(0, 224, 256, 10);
    g.fillStyle = '#dbe6f5';
    g.fillRect(0, 23, 256, 3);
    g.fillRect(0, 220, 256, 3);

    // 瓶腹缠枝青花雪莲与冰晶藤蔓纹样
    g.strokeStyle = '#1e4fc2';
    g.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const cx = 32 + i * 64;
      const cy = 140;
      // 八瓣冰莲
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillStyle = p % 2 === 0 ? 'rgba(22,88,235,0.78)' : 'rgba(96,165,250,0.62)';
        g.beginPath();
        g.ellipse(0, -18, 4.5, 11, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#f8fbff';
      g.beginPath();
      g.arc(cx, cy, 5, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // 卷草连接藤蔓
      g.beginPath();
      g.moveTo(cx + 22, cy - 10);
      g.quadraticCurveTo(cx + 32, cy - 30, cx + 42, cy - 8);
      g.quadraticCurveTo(cx + 32, cy + 28, cx + 22, cy + 12);
      g.stroke();
    }

    // 上下回字冰晶菱格花边
    g.strokeStyle = 'rgba(22,88,235,0.52)';
    g.lineWidth = 1.6;
    for (let x = 8; x < 256; x += 16) {
      g.beginPath();
      g.moveTo(x, 76);
      g.lineTo(x + 8, 86);
      g.lineTo(x, 96);
      g.lineTo(x - 8, 86);
      g.closePath();
      g.stroke();

      g.beginPath();
      g.moveTo(x, 194);
      g.lineTo(x + 8, 204);
      g.lineTo(x, 214);
      g.lineTo(x - 8, 204);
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

  // 统一深炭蓝黑羽化接触阴影贴图（绑定 SRGBColorSpace，在暗色长毯与雪瓷大理石上均真实压暗不发灰发蓝！）
  function makeSoftSlateShadowTex(shape = 'oval') {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    if (shape === 'rect') {
      const gx = g.createLinearGradient(0, 0, 128, 0);
      gx.addColorStop(0.0, 'rgba(8,6,16,0.0)');
      gx.addColorStop(0.20, 'rgba(8,6,16,0.70)');
      gx.addColorStop(0.50, 'rgba(8,6,16,0.92)');
      gx.addColorStop(0.80, 'rgba(8,6,16,0.70)');
      gx.addColorStop(1.0, 'rgba(8,6,16,0.0)');
      g.fillStyle = gx;
      g.fillRect(0, 0, 128, 128);
      g.globalCompositeOperation = 'destination-in';
      const gy = g.createLinearGradient(0, 0, 0, 128);
      gy.addColorStop(0.0, 'rgba(0,0,0,0.0)');
      gy.addColorStop(0.22, 'rgba(0,0,0,0.78)');
      gy.addColorStop(0.50, 'rgba(0,0,0,1.0)');
      gy.addColorStop(0.78, 'rgba(0,0,0,0.78)');
      gy.addColorStop(1.0, 'rgba(0,0,0,0.0)');
      g.fillStyle = gy;
      g.fillRect(0, 0, 128, 128);
    } else {
      const rg = g.createRadialGradient(64, 64, 4, 64, 64, 62);
      rg.addColorStop(0.0, 'rgba(8,6,16,0.92)');
      rg.addColorStop(0.38, 'rgba(8,6,16,0.58)');
      rg.addColorStop(0.70, 'rgba(8,6,16,0.20)');
      rg.addColorStop(0.92, 'rgba(8,6,16,0.03)');
      rg.addColorStop(1.0, 'rgba(8,6,16,0.0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }
  const softShadowOvalTex = makeSoftSlateShadowTex('oval');
  const softShadowRectTex = makeSoftSlateShadowTex('rect');
  const softShadowUnitGeo = tracker.geo(new THREE.PlaneGeometry(1, 1));
  softShadowUnitGeo.rotateX(-Math.PI * 0.5);

  function createSoftShadow({ w = 1.0, d = 1.0, opacity = 0.28, y = 0.010, shape = 'oval', renderOrder = 3, maxOpacity = 0.44 } = {}) {
    const mat = tracker.mat(new THREE.MeshBasicMaterial({
      map: shape === 'rect' ? softShadowRectTex : softShadowOvalTex,
      transparent: true,
      opacity: Math.min(maxOpacity, opacity),
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }));
    const mesh = new THREE.Mesh(softShadowUnitGeo, mat);
    mesh.scale.set(w, 1, d);
    mesh.position.y = y;
    mesh.renderOrder = renderOrder;
    return mesh;
  }

  const darkWoodBase = worldTex && typeof worldTex.woodPlanks === 'function'
    ? worldTex.woodPlanks('dark').map
    : null;
  const propsWalnutNorm = worldTex && worldTex.normals ? worldTex.normals.walnut : null;
  const propsWalnutRough = worldTex && worldTex.roughness ? worldTex.roughness.walnut : null;
  const propsMarbleNorm = worldTex && worldTex.normals ? worldTex.normals.marble : null;
  const propsMarbleRough = worldTex && worldTex.roughness ? worldTex.roughness.marble : null;
  const propsIronNorm = worldTex && worldTex.normals ? worldTex.normals.iron : null;
  const propsIronRough = worldTex && worldTex.roughness ? worldTex.roughness.iron : null;

  const mats = {
    walnut: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x4e301f,
      map: darkWoodBase || null,
      ...(propsWalnutNorm ? { normalMap: propsWalnutNorm, normalScale: new THREE.Vector2(0.46, 0.46) } : {}),
      ...(propsWalnutRough ? { roughnessMap: propsWalnutRough } : {}),
      roughness: 0.64,
      metalness: 0.05,
    })),
    walnutTrim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3b2214,
      ...(propsWalnutNorm ? { normalMap: propsWalnutNorm, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
      ...(propsWalnutRough ? { roughnessMap: propsWalnutRough } : {}),
      roughness: 0.56,
      metalness: 0.05,
    })),
    snowMarble: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf2f6fc,
      ...(propsMarbleNorm ? { normalMap: propsMarbleNorm, normalScale: new THREE.Vector2(0.38, 0.38) } : {}),
      ...(propsMarbleRough ? { roughnessMap: propsMarbleRough } : {}),
      roughness: 0.42,
      metalness: 0.04,
      envMapIntensity: 0.72,
    })),
    gold: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdcc07a,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.28,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    silverRim: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xdce7f5,
      roughness: 0.18,
      metalness: 0.92,
    })),
    velvetBlue: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x16347e,
      ...(worldTex && worldTex.normals && worldTex.normals.tapestry ? { normalMap: worldTex.normals.tapestry, normalScale: new THREE.Vector2(0.45, 0.45) } : {}),
      roughness: 0.86,
      metalness: 0.04,
      sheen: 0.70,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(0x5b92f0),
    })),
    porcelainVase: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeBlueWhitePorcelainTex(),
      roughness: 0.13,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
    })),
    whiteRose: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfffcf7,
      emissive: new THREE.Color(0xf8fafc),
      emissiveIntensity: 0.08,
      roughness: 0.56,
      metalness: 0.02,
    })),
    roseCore: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfce7f3,
      roughness: 0.54,
    })),
    silverLeaf: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcbe0ee,
      roughness: 0.46,
      metalness: 0.16,
      side: THREE.DoubleSide,
    })),
    agedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xc5a154,
      ...(worldTex && worldTex.normals && worldTex.normals.iron ? { normalMap: worldTex.normals.iron, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      ...(worldTex && worldTex.roughness && worldTex.roughness.iron ? { roughnessMap: worldTex.roughness.iron } : {}),
      roughness: 0.28,
      metalness: 0.90,
      envMapIntensity: 1.35,
    })),
    crimsonCloth: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x7f1d28,
      roughness: 0.84,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })),
    snowVelvet: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2556b8,
      roughness: 0.78,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })),
    parchment: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xf6ebd4,
      roughness: 0.82,
      metalness: 0.02,
    })),
    waxSeal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x991b2b,
      roughness: 0.36,
      metalness: 0.12,
    })),
    polishedSilver: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0xe6eff9,
      roughness: 0.14,
      metalness: 0.94,
      clearcoat: 0.65,
      clearcoatRoughness: 0.12,
    })),
    armillaryCrystal: tracker.mat(new THREE.MeshPhysicalMaterial({
      color: 0x9adfff,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.72,
      roughness: 0.10,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.92,
    })),
    darkGunmetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x3d4859,
      emissive: new THREE.Color(0x182538),
      emissiveIntensity: 0.14,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.33,
      metalness: 0.82,
      envMapIntensity: 1.55,
    })),
    bluedSteel: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x384b6b,
      emissive: new THREE.Color(0x1c345c),
      emissiveIntensity: 0.18,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.26, 0.26) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.26,
      metalness: 0.86,
      envMapIntensity: 1.68,
    })),
    antiqueBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xcfa85c,
      emissive: new THREE.Color(0x453112),
      emissiveIntensity: 0.16,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.27,
      metalness: 0.84,
      envMapIntensity: 1.62,
    })),
    brushedBrass: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xe3c276,
      emissive: new THREE.Color(0x4d3814),
      emissiveIntensity: 0.18,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.22, 0.22) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.23,
      metalness: 0.86,
      envMapIntensity: 1.72,
    })),
    darkBronzeBolt: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x564c3e,
      emissive: new THREE.Color(0x261e12),
      emissiveIntensity: 0.12,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.32,
      metalness: 0.82,
      envMapIntensity: 1.48,
    })),
    cageDarkMetal: tracker.mat(new THREE.MeshStandardMaterial({
      color: 0x2d3b54,
      emissive: new THREE.Color(0x1a355c),
      emissiveIntensity: 0.20,
      ...(propsIronNorm ? { normalMap: propsIronNorm, normalScale: new THREE.Vector2(0.20, 0.20) } : {}),
      ...(propsIronRough ? { roughnessMap: propsIronRough } : {}),
      roughness: 0.24,
      metalness: 0.88,
      envMapIntensity: 1.72,
    })),
  };

  function makeArmillaryDialTex() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const bg = g.createRadialGradient(128, 128, 36, 128, 128, 126);
    bg.addColorStop(0.0, '#102447');
    bg.addColorStop(0.68, '#1a3566');
    bg.addColorStop(0.86, '#43311a');
    bg.addColorStop(1.0, '#2a1e10');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    g.strokeStyle = '#e5c16b';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(128, 128, 118, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(128, 128, 96, 0, Math.PI * 2);
    g.stroke();

    // 24 等分方位刻度与十二星曜菱点
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r0 = i % 2 === 0 ? 96 : 104;
      g.strokeStyle = i % 2 === 0 ? '#fef3c7' : '#d8b05c';
      g.lineWidth = i % 2 === 0 ? 2.2 : 1.2;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
      g.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116);
      g.stroke();
      if (i % 2 === 0) {
        g.fillStyle = '#bae6fd';
        g.beginPath();
        g.arc(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86, 3.2, 0, Math.PI * 2);
        g.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tracker.tex(tex);
  }

  // =========================================================================
  // 精工子组件 1：青花雪瓷高脚花瓶 + 精细立体多瓣蓝白玫瑰与铃兰花束（彻底淘汰多面体泥球与圆锥叶！）
  // =========================================================================
  const vaseProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.082, 0.024),
    new THREE.Vector2(0.046, 0.055),
    new THREE.Vector2(0.044, 0.082),
    new THREE.Vector2(0.095, 0.145),
    new THREE.Vector2(0.118, 0.215),
    new THREE.Vector2(0.096, 0.285),
    new THREE.Vector2(0.056, 0.332),
    new THREE.Vector2(0.068, 0.368),
    new THREE.Vector2(0.084, 0.388),
    new THREE.Vector2(0.072, 0.392),
    new THREE.Vector2(0.048, 0.352),
  ];
  const vaseGeo = tracker.geo(new THREE.LatheGeometry(vaseProfile, 26));
  const petalShapeGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.032, 0.018, 0.026, 0.050);
    s.quadraticCurveTo(0, 0.066, -0.026, 0.050);
    s.quadraticCurveTo(-0.032, 0.018, 0, 0);
    s.closePath();
    return tracker.geo(new THREE.ShapeGeometry(s, 6));
  })();
  const leafBladeGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.028, 0.036, 0.014, 0.086);
    s.quadraticCurveTo(0, 0.112, -0.014, 0.086);
    s.quadraticCurveTo(-0.028, 0.036, 0, 0);
    s.closePath();
    return tracker.geo(new THREE.ShapeGeometry(s, 5));
  })();
  const bellFlowerGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.001, 0.032),
    new THREE.Vector2(0.014, 0.026),
    new THREE.Vector2(0.020, 0.011),
    new THREE.Vector2(0.024, 0.0),
  ], 10));
  const stemGreenMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x265840, roughness: 0.62, metalness: 0.04 }));
  const leafDeepMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x2a664b, roughness: 0.54, metalness: 0.05, side: THREE.DoubleSide }));
  const rosePetalWhiteMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfffcf8, roughness: 0.42, metalness: 0.03, side: THREE.DoubleSide }));
  const rosePetalIceMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xcbe5ff, roughness: 0.38, metalness: 0.05, side: THREE.DoubleSide }));
  const rosePetalBlushMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0xfde2e8, roughness: 0.44, metalness: 0.03, side: THREE.DoubleSide }));
  const rosePetalRoyalMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x457be8, roughness: 0.38, metalness: 0.06, side: THREE.DoubleSide }));

  function buildSculptedRose(petalMat, sc = 1.0) {
    const rg = new THREE.Group();
    const whorls = [
      { n: 4, r: 0.008, y: 0.012, tilt: 0.36, s: 0.55 },
      { n: 5, r: 0.018, y: 0.006, tilt: 0.68, s: 0.80 },
      { n: 6, r: 0.026, y: 0.0, tilt: 1.05, s: 1.0 },
    ];
    for (let w = 0; w < whorls.length; w++) {
      const wh = whorls[w];
      for (let i = 0; i < wh.n; i++) {
        const a = (i / wh.n) * Math.PI * 2 + w * 0.62;
        const p = new THREE.Mesh(petalShapeGeo, petalMat);
        p.position.set(Math.cos(a) * wh.r, wh.y, Math.sin(a) * wh.r);
        p.rotation.order = 'YXZ';
        p.rotation.y = -a + Math.PI * 0.5;
        p.rotation.x = wh.tilt;
        p.scale.setScalar(wh.s);
        rg.add(p);
      }
    }
    rg.scale.setScalar(sc);
    return rg;
  }

  function createPorcelainRoseVase({ scale = 1.0, seed = 11 } = {}) {
    const vg = new THREE.Group();

    const body = new THREE.Mesh(vaseGeo, mats.porcelainVase);
    body.castShadow = true;
    vg.add(body);

    const lipRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.081, 0.0055, 8, 24)), mats.gold);
    lipRing.rotation.x = Math.PI * 0.5;
    lipRing.position.y = 0.388;
    const footRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.086, 0.006, 8, 24)), mats.silverRim);
    footRing.rotation.x = Math.PI * 0.5;
    footRing.position.y = 0.012;
    vg.add(lipRing, footRing);

    vg.add(createSoftShadow({ w: 0.25, d: 0.25, opacity: 0.32, y: 0.004, renderOrder: 4 }));

    // 精致立体多瓣玫瑰与铃兰舒展花束（5 枝弯曲玫瑰花茎 + 对生叶 + 4 枝珍珠白铃兰花穗）
    const roseCrown = new THREE.Group();
    const specs = [
      { dx: 0.0, dz: 0.01, h: 0.61, tx: 0.12, tz: -0.06, mat: rosePetalWhiteMat, s: 1.08 },
      { dx: -0.10, dz: 0.05, h: 0.55, tx: 0.38, tz: 0.44, mat: rosePetalIceMat, s: 0.96 },
      { dx: 0.10, dz: 0.06, h: 0.54, tx: 0.40, tz: -0.40, mat: rosePetalWhiteMat, s: 0.94 },
      { dx: -0.07, dz: -0.08, h: 0.56, tx: -0.36, tz: 0.30, mat: rosePetalBlushMat, s: 0.90 },
      { dx: 0.06, dz: -0.09, h: 0.57, tx: -0.38, tz: -0.26, mat: rosePetalRoyalMat, s: 0.86 },
    ];
    const rotBase = seed * 0.45;
    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const rx = sp.dx * Math.cos(rotBase) - sp.dz * Math.sin(rotBase);
      const rz = sp.dx * Math.sin(rotBase) + sp.dz * Math.cos(rotBase);
      const stemCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.34, 0),
        new THREE.Vector3(rx * 0.48, 0.48, rz * 0.48),
        new THREE.Vector3(rx, sp.h, rz)
      );
      roseCrown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(stemCurve, 10, 0.0052, 6, false)), stemGreenMat));

      const bloom = buildSculptedRose(sp.mat, sp.s);
      bloom.position.set(rx, sp.h, rz);
      bloom.rotation.set(sp.tx, i * 1.15, sp.tz);
      roseCrown.add(bloom);

      const midPt = stemCurve.getPoint(0.56);
      [-1, 1].forEach((side) => {
        const lf = new THREE.Mesh(leafBladeGeo, side > 0 ? leafDeepMat : mats.silverLeaf);
        lf.position.copy(midPt);
        lf.rotation.set(0.78, i * 1.2 + side * 0.95, side * 0.42);
        roseCrown.add(lf);
      });
    }

    // 4 枝舒展垂弧铃兰花穗
    for (let l = 0; l < 4; l++) {
      const a = (l / 4) * Math.PI * 2 + 0.38 + rotBase;
      const sx = Math.cos(a) * 0.165;
      const sz = Math.sin(a) * 0.165;
      const sprayCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.35, 0),
        new THREE.Vector3(sx * 0.52, 0.64, sz * 0.52),
        new THREE.Vector3(sx, 0.49, sz)
      );
      roseCrown.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(sprayCurve, 10, 0.0038, 5, false)), stemGreenMat));
      [0.46, 0.64, 0.80, 0.96].forEach((t, bi) => {
        const pt = sprayCurve.getPoint(t);
        const bell = new THREE.Mesh(bellFlowerGeo, rosePetalWhiteMat);
        bell.position.set(pt.x, pt.y - 0.03, pt.z);
        bell.scale.setScalar(1.0 - bi * 0.12);
        roseCrown.add(bell);
      });
    }

    vg.add(roseCrown);
    if (scale !== 1.0) vg.scale.setScalar(scale);
    updaters.push((dt, elapsed) => {
      roseCrown.rotation.z = Math.sin(elapsed * 1.25 + seed) * 0.015;
    });
    return vg;
  }

  // =========================================================================
  // 精工子组件 2：胡桃木雕花边几（支持靠墙半圆 demilune 与走廊双弧 salon 两种造型）
  // =========================================================================
  const legProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.045),
    new THREE.Vector2(0.028, 0.085),
    new THREE.Vector2(0.034, 0.22),
    new THREE.Vector2(0.046, 0.26),
    new THREE.Vector2(0.032, 0.31),
    new THREE.Vector2(0.038, 0.56),
    new THREE.Vector2(0.052, 0.64),
    new THREE.Vector2(0.042, 0.72),
    new THREE.Vector2(0.046, 0.76),
  ];
  const turnedLegGeo = tracker.geo(new THREE.LatheGeometry(legProfile, 12));
  const brassCollarGeo = tracker.geo(new THREE.TorusGeometry(0.046, 0.007, 6, 14));
  brassCollarGeo.rotateX(Math.PI * 0.5);
  const rosetteGeo = tracker.geo(new THREE.CylinderGeometry(0.032, 0.038, 0.022, 8));
  rosetteGeo.rotateX(Math.PI * 0.5);

  function buildExtrudedPlanGeo(shape, thickness, bevel = 0.016) {
    const geo = tracker.geo(new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 24,
    }));
    // rotateX(+PI/2) 将 2D +Y 映射为 +Z，将挤出深度映射为 -Y，顶面精确位于 y = +bevel
    geo.rotateX(Math.PI * 0.5);
    return geo;
  }

  function createCarvedWalnutConsole({
    mode = 'demilune', // 'demilune'（平背靠墙半圆边几） | 'salon'（双弧对称画廊茶几边台）
    width = 1.62,
    depth = 0.68,
    height = 0.84,
  } = {}) {
    const cg = new THREE.Group();
    const hw = width * 0.5;
    const bevel = 0.015;
    const topThick = 0.045;
    const apronH = 0.115;

    function makeContour(wHalf, dVal) {
      const sh = new THREE.Shape();
      if (mode === 'demilune') {
        sh.moveTo(-wHalf, 0);
        sh.lineTo(wHalf, 0);
        sh.absellipse(0, 0, wHalf, dVal, 0, Math.PI, false, 0);
        sh.closePath();
      } else {
        // 贵族双圆端弧形画廊台面（前后皆为优雅弧边，任意视角无平背穿帮）
        const r = dVal * 0.5;
        const straight = Math.max(0.05, wHalf - r);
        sh.moveTo(-straight, -r);
        sh.lineTo(straight, -r);
        sh.absarc(straight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
        sh.lineTo(-straight, r);
        sh.absarc(-straight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
        sh.closePath();
      }
      return sh;
    }

    // 1. 倒角胡桃木桌面边框 + 嵌入式抛光雪瓷大理石台面
    const topGeo = buildExtrudedPlanGeo(makeContour(hw, depth), topThick, bevel);
    const topMesh = new THREE.Mesh(topGeo, mats.walnut);
    topMesh.position.y = height - bevel;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    cg.add(topMesh);

    const inlayGeo = buildExtrudedPlanGeo(
      makeContour(hw - 0.055, depth - 0.055),
      0.012,
      0.004
    );
    const inlayMesh = new THREE.Mesh(inlayGeo, mats.snowMarble);
    inlayMesh.position.y = height - 0.002;
    inlayMesh.receiveShadow = true;
    cg.add(inlayMesh);

    // 2. 雕花胡桃木裙边与鎏金玫瑰纹浮雕饰钉
    const apronGeo = buildExtrudedPlanGeo(
      makeContour(hw - 0.06, depth - 0.06),
      apronH,
      0.008
    );
    const apronMesh = new THREE.Mesh(apronGeo, mats.walnutTrim);
    apronMesh.position.y = height - topThick - bevel - 0.006;
    cg.add(apronMesh);

    const apronMidY = height - topThick - bevel - apronH * 0.56;
    if (mode === 'demilune') {
      const rosetteAngles = [0.22, 0.36, 0.5, 0.64, 0.78];
      const rxRad = hw - 0.048;
      const rzRad = depth - 0.048;
      for (let i = 0; i < rosetteAngles.length; i++) {
        const a = rosetteAngles[i] * Math.PI;
        const rx = Math.cos(a) * rxRad;
        const rz = Math.sin(a) * rzRad;
        const ros = new THREE.Mesh(rosetteGeo, mats.gold);
        ros.position.set(rx, apronMidY, rz);
        ros.rotation.y = Math.atan2(Math.cos(a) / rxRad, Math.sin(a) / rzRad);
        cg.add(ros);
      }
    } else {
      const rHalf = depth * 0.5 - 0.018;
      [-1, 1].forEach((side) => {
        [-0.48, 0, 0.48].forEach((ox) => {
          const ros = new THREE.Mesh(rosetteGeo, mats.gold);
          ros.position.set(ox, apronMidY, side * rHalf);
          cg.add(ros);
        });
      });
    }

    // 3. 车削胡桃木桌腿 + 黄铜套环 + 底层弧形联撑搁板
    const legTopY = height - topThick - bevel - 0.02;
    const legScaleY = legTopY / 0.76;
    const legCoords = mode === 'demilune'
      ? [
          [-hw + 0.14, 0.10],
          [hw - 0.14, 0.10],
          [-hw * 0.52, depth * 0.76],
          [hw * 0.52, depth * 0.76],
        ]
      : [
          [-hw + 0.34, -depth * 0.32],
          [hw - 0.34, -depth * 0.32],
          [-hw + 0.34, depth * 0.32],
          [hw - 0.34, depth * 0.32],
        ];
    for (let i = 0; i < legCoords.length; i++) {
      const [lx, lz] = legCoords[i];
      const leg = new THREE.Mesh(turnedLegGeo, mats.walnut);
      leg.position.set(lx, 0, lz);
      leg.scale.set(1, legScaleY, 1);
      leg.castShadow = true;
      const footCollar = new THREE.Mesh(brassCollarGeo, mats.gold);
      footCollar.position.set(lx, 0.055 * legScaleY, lz);
      const topCollar = new THREE.Mesh(brassCollarGeo, mats.gold);
      topCollar.position.set(lx, 0.64 * legScaleY, lz);
      // 每条胡桃木桌腿脚底双层精准贴地 Contact AO 阴影（外柔晕 + 核心深压影，彻底消除家具漂浮感）
      const legAo = createSoftShadow({
        w: 0.30,
        d: 0.30,
        opacity: 0.42,
        y: 0.011,
        shape: 'oval',
        renderOrder: 4,
      });
      legAo.position.set(lx, 0.011, lz);
      const legCoreAo = createSoftShadow({
        w: 0.16,
        d: 0.16,
        opacity: 0.38,
        y: 0.013,
        shape: 'oval',
        renderOrder: 5,
      });
      legCoreAo.position.set(lx, 0.013, lz);
      cg.add(leg, footCollar, topCollar, legAo, legCoreAo);
    }

    const shelfGeo = buildExtrudedPlanGeo(
      makeContour(hw - 0.16, depth - 0.16),
      0.024,
      0.006
    );
    const shelfMesh = new THREE.Mesh(shelfGeo, mats.walnutTrim);
    shelfMesh.position.y = 0.22;
    cg.add(shelfMesh);

    // 4. 柔和冷灰蓝定向落地投影（顺北窗光照微偏 +Z，renderOrder 高于地坪与地毯）
    const sh = createSoftShadow({
      w: width + 0.42,
      d: depth + 0.46,
      opacity: 0.24,
      y: 0.009,
      shape: 'oval',
      renderOrder: 3,
    });
    sh.position.z = (mode === 'demilune' ? depth * 0.46 : 0) + 0.08;
    cg.add(sh);

    return { group: cg, surfaceY: height + 0.002 };
  }

  // =========================================================================
  // 1. 博物馆级巴洛克油画（显式绑定 worldTex.artTexture + oil_canvas_n + 暗酒红天鹅绒内衬 + 纤细弧颈黄铜画灯）
  //    ① 右侧胡桃木画架：显式绑定 painting_sisters_trio（精确 3:2 画幅，彻底告别简笔人脸与路灯爆头！）
  //    ② 东翼空墙：显式绑定 painting_gallery_stilllife（已彻底清除二层 4 幅被旗帜遮挡的叠罗汉画框！）
  // =========================================================================
  const burgundyLinerMat = tracker.mat(new THREE.MeshStandardMaterial({
    color: 0x4e111d,
    roughness: 0.90,
    metalness: 0.04,
  }));

  function buildMuseumBaroquePainting({ artKey, canvasW, canvasH, withPointLight = false, wallMounted = false }) {
    const pg = new THREE.Group();
    const framePad = 0.11;
    const linerPad = 0.048;
    const ow = canvasW * 0.5 + linerPad + framePad;
    const oh = canvasH * 0.5 + linerPad + framePad;
    const lw = canvasW * 0.5 + linerPad;
    const lh = canvasH * 0.5 + linerPad;
    const cw = canvasW * 0.5;
    const ch = canvasH * 0.5;

    // 实心暗胡桃木/古铜背板（消除画框侧视透空感；挂墙画同步配贴墙羽化投影）
    const backBoard = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(ow * 2 + 0.03, oh * 2 + 0.03, 0.036)), mats.walnutTrim);
    backBoard.position.z = -0.010;
    pg.add(backBoard);
    if (wallMounted && softShadowRectTex) {
      const wallDrop = new THREE.Mesh(
        tracker.geo(new THREE.PlaneGeometry(ow * 2 + 0.24, oh * 2 + 0.24)),
        tracker.mat(new THREE.MeshBasicMaterial({
          map: softShadowRectTex,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }))
      );
      wallDrop.position.set(0, -0.025, -0.026);
      wallDrop.renderOrder = 2;
      pg.add(wallDrop);
    }

    // 外层倒角镀金巴洛克画框
    const outerShape = new THREE.Shape();
    outerShape.moveTo(-ow, -oh);
    outerShape.lineTo(ow, -oh);
    outerShape.lineTo(ow, oh);
    outerShape.lineTo(-ow, oh);
    outerShape.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-lw, -lh);
    hole.lineTo(lw, -lh);
    hole.lineTo(lw, lh);
    hole.lineTo(-lw, lh);
    hole.closePath();
    outerShape.holes.push(hole);
    const frameMesh = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(outerShape, {
        depth: 0.055,
        bevelEnabled: true,
        bevelThickness: 0.028,
        bevelSize: 0.024,
        bevelSegments: 3,
      })),
      mats.gold
    );
    frameMesh.castShadow = true;
    pg.add(frameMesh);

    // 暗酒红天鹅绒内衬凹槽 + 内斜金边
    const linerShape = new THREE.Shape();
    linerShape.moveTo(-lw, -lh);
    linerShape.lineTo(lw, -lh);
    linerShape.lineTo(lw, lh);
    linerShape.lineTo(-lw, lh);
    linerShape.closePath();
    const cHole = new THREE.Path();
    cHole.moveTo(-cw, -ch);
    cHole.lineTo(cw, -ch);
    cHole.lineTo(cw, ch);
    cHole.lineTo(-cw, ch);
    cHole.closePath();
    linerShape.holes.push(cHole);
    const linerMesh = new THREE.Mesh(
      tracker.geo(new THREE.ExtrudeGeometry(linerShape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      })),
      burgundyLinerMat
    );
    linerMesh.position.z = 0.018;
    pg.add(linerMesh);

    // 四角卷草雕花金饰
    const cornerRosGeo = tracker.geo(new THREE.OctahedronGeometry(0.052, 1));
    [[-ow + 0.055, oh - 0.055], [ow - 0.055, oh - 0.055], [-ow + 0.055, -oh + 0.055], [ow - 0.055, -oh + 0.055]].forEach(([rx, ry]) => {
      const ros = new THREE.Mesh(cornerRosGeo, mats.gold);
      ros.scale.set(1.0, 1.0, 0.5);
      ros.position.set(rx, ry, 0.082);
      pg.add(ros);
    });

    // 显式绑定 worldTex.artTexture(artKey) + oil_canvas_n 法线微纹 + 清晰通透画廊对比度补亮
    const tex = worldTex && typeof worldTex.artTexture === 'function' ? worldTex.artTexture(artKey) : null;
    if (tex && typeof tex.anisotropy === 'number') tex.anisotropy = Math.max(tex.anisotropy || 1, 8);
    const norm = tex && tex.userData ? tex.userData.normalMap : null;
    const canvasMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
      emissiveMap: tex,
      ...(norm ? { normalMap: norm, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
      emissive: new THREE.Color(0xfffcf5),
      emissiveIntensity: 0.22,
      roughness: 0.42,
      metalness: 0.03,
    }));
    const canvasMesh = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(canvasW + 0.01, canvasH + 0.01)), canvasMat);
    canvasMesh.position.z = 0.028;
    pg.add(canvasMesh);

    // 纤细弧颈黄铜美术馆画灯（零粗胖热狗肠圆柱！）
    const lampW = Math.min(canvasW * 0.42, 0.52);
    const barY = oh + 0.13;
    const barZ = 0.28;
    [-lampW * 0.32, lampW * 0.32].forEach((sx) => {
      const neckCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, oh - 0.03, 0.03),
        new THREE.Vector3(sx, barY + 0.04, 0.14),
        new THREE.Vector3(sx, barY, barZ),
      ]);
      pg.add(new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(neckCurve, 12, 0.008, 7, false)), mats.agedBrass));
    });
    const hood = new THREE.Mesh(
      tracker.geo(new THREE.CylinderGeometry(0.019, 0.019, lampW, 12, 1, false, -Math.PI * 0.15, Math.PI * 1.15)),
      mats.agedBrass
    );
    hood.rotation.z = Math.PI * 0.5;
    hood.rotation.x = -0.35;
    hood.position.set(0, barY, barZ);
    const lampMat = tracker.mat(new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: new THREE.Color(0xffd78a),
      emissiveIntensity: 0.96,
      roughness: 0.22,
    }));
    const strip = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(lampW * 0.88, 0.01, 0.012)), lampMat);
    strip.position.set(0, barY - 0.014, barZ - 0.006);
    pg.add(hood, strip);

    let light = null;
    if (withPointLight) {
      light = new THREE.PointLight(0xffdca0, 1.1, 4.8, 1.8);
      light.position.set(0, barY - 0.12, barZ - 0.04);
      pg.add(light);
    }

    return {
      group: pg,
      lampMat,
      light,
      setArtKey(nextKey) {
        const nextTex = worldTex && typeof worldTex.artTexture === 'function' ? worldTex.artTexture(nextKey) : null;
        if (nextTex && typeof nextTex.anisotropy === 'number') nextTex.anisotropy = Math.max(nextTex.anisotropy || 1, 8);
        const nextNorm = nextTex && nextTex.userData ? nextTex.userData.normalMap : null;
        canvasMat.map = nextTex;
        canvasMat.emissiveMap = nextTex;
        canvasMat.normalMap = nextNorm || null;
        if (nextNorm) canvasMat.normalScale.set(0.24, 0.24);
        canvasMat.needsUpdate = true;
      },
      update(elapsed = 0, env = null) {
        const lv = env ? (0.68 + (env.duskFactor || 0) * 0.28 + (env.nightFactor || 0) * 0.44) : 1.0;
        const pulse = 0.97 + 0.03 * Math.sin(elapsed * 3.1);
        lampMat.emissiveIntensity = Math.min(1.12, 0.90 * lv * pulse);
        if (light) light.intensity = 1.02 * lv * pulse;
      },
    };
  }

  // ① 右侧路易十六车花胡桃木鎏金雕花博物馆画架 + 年龄联动三姐妹油画
  //    P0 左移至 (4.05, 0, -1.95, rotY=-0.15)，画幅精修 0.96×0.64 (严格 3:2)，收束后撑腿 z=-0.50，与花园右花瓮 (3.75,-2.57) 及礼拜堂左柱 (4.99,-2.92) 双向留足安全净空！
  const duchessEasel = new THREE.Group();
  duchessEasel.name = 'hallway_props_sisters_easel';
  duchessEasel.position.set(4.05, 0, -1.95);
  duchessEasel.rotation.y = -0.15;
  const easelBaseShadow = createSoftShadow({ w: 1.04, d: 0.72, opacity: 0.16, y: 0.008, renderOrder: 3 });
  easelBaseShadow.position.z = -0.14;
  duchessEasel.add(easelBaseShadow);

  // 画架三条车花腿落地点精准贴地柔和接触影（左前腿、右前腿、后撑腿）
  [
    { x: -0.38, z: 0.01, w: 0.22, d: 0.22 },
    { x: 0.38, z: 0.01, w: 0.22, d: 0.22 },
    { x: 0.0, z: -0.44, w: 0.22, d: 0.22 },
  ].forEach((footSh, fIdx) => {
    const legShadow = createSoftShadow({ w: footSh.w, d: footSh.d, opacity: 0.30, y: 0.011, renderOrder: 4 });
    legShadow.name = `hallway_easel_leg_shadow_${fIdx}`;
    legShadow.position.set(footSh.x, 0.011, footSh.z);
    duchessEasel.add(legShadow);
  });

  const easelFrame = new THREE.Group();
  easelFrame.rotation.x = -0.10;
  // 车旋凹槽路易十六立柱腿 + 鎏金狮爪铜足 + 雕花横梁 + 巴洛克贝壳冠饰（彻底升级三条素木方棍！）
  const easelUprightGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.032, 0.04),
    new THREE.Vector2(0.022, 0.12),
    new THREE.Vector2(0.034, 0.24),
    new THREE.Vector2(0.024, 0.36),
    new THREE.Vector2(0.028, 1.02),
    new THREE.Vector2(0.036, 1.08),
    new THREE.Vector2(0.024, 1.15),
    new THREE.Vector2(0.022, 1.88),
    new THREE.Vector2(0.034, 1.98),
    new THREE.Vector2(0.018, 2.06),
    new THREE.Vector2(0.002, 2.10),
  ], 14));
  [-0.38, 0.38].forEach((lx) => {
    const leg = new THREE.Mesh(easelUprightGeo, mats.walnut);
    leg.position.set(lx, 0.0, 0);
    leg.rotation.z = lx > 0 ? 0.11 : -0.11;
    leg.castShadow = true;
    const cap = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0), new THREE.Vector2(0.034, 0), new THREE.Vector2(0.038, 0.032), new THREE.Vector2(0.024, 0.08),
    ], 12)), mats.gold);
    cap.position.set(lx, 0.0, 0.0);
    const goldBand = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.035, 0.007, 6, 14)), mats.gold);
    goldBand.rotation.x = Math.PI * 0.5;
    goldBand.position.set(lx * 0.72, 1.08, 0.0);
    easelFrame.add(leg, cap, goldBand);
  });
  const lowerBar = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.76, 0.048, 0.044)), mats.walnutTrim);
  lowerBar.position.set(0, 0.38, 0);
  const lowerBarGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.72, 0.016, 0.052)), mats.gold);
  lowerBarGold.position.set(0, 0.38, 0);
  const centerSpine = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.044, 1.72, 0.036)), mats.walnutTrim);
  centerSpine.position.set(0, 1.24, -0.012);
  // 巴洛克雕花山花顶冠 + 左右卷涡 + 鎏金火炬顶饰
  const topCrown = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.38, 0.072, 0.058)), mats.walnutTrim);
  topCrown.position.set(0, 2.08, 0);
  const topCrownGold = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.42, 0.020, 0.064)), mats.gold);
  topCrownGold.position.set(0, 2.12, 0);
  const crownCrest = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.072, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), mats.gold);
  crownCrest.scale.set(1.35, 0.92, 0.42);
  crownCrest.position.set(0, 2.13, 0.012);
  const crownFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.048, 0)), mats.gold);
  crownFinial.scale.set(0.82, 1.45, 0.82);
  crownFinial.position.set(0, 2.24, 0.008);

  // 倒角雕刻胡桃木画托 + 鎏金饰边 + 皇家蓝天鹅绒护垫 + 两端车花黄铜球饰 + 棘齿调节托架
  const ledge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.18, 0.060, 0.145)), mats.walnut);
  ledge.position.set(0, 0.98, 0.068);
  const ledgeTrim = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.20, 0.016, 0.155)), mats.gold);
  ledgeTrim.position.set(0, 0.955, 0.068);
  const ledgePad = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(1.10, 0.016, 0.098)), mats.velvetBlue);
  ledgePad.position.set(0, 1.016, 0.068);
  [-0.59, 0.59].forEach((fx) => {
    const fin = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.028, 10, 10)), mats.gold);
    fin.position.set(fx, 0.98, 0.068);
    easelFrame.add(fin);
  });
  [-0.22, 0.22].forEach((cx) => {
    const bracket = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.026, 0.09, 0.09)), mats.agedBrass);
    bracket.position.set(cx, 0.92, 0.04);
    easelFrame.add(bracket);
  });
  easelFrame.add(lowerBar, lowerBarGold, centerSpine, topCrown, topCrownGold, crownCrest, crownFinial, ledge, ledgeTrim, ledgePad);

  // 紧凑后撑腿（高度 1.66m、倾角 +0.17rad、底脚落于 local z=-0.44 -> 世界 (4.12,-2.38)，零撞后墙/柱础/右花瓮！）
  const backLeg = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.028, 1.66, 12)), mats.walnut);
  backLeg.position.set(0, 0.83, -0.30);
  backLeg.rotation.x = 0.17;
  backLeg.castShadow = true;
  const backLegCap = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.075, 10)), mats.gold);
  backLegCap.position.set(0, 0.038, -0.44);
  const backHinge = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.076, 0.064, 0.078)), mats.agedBrass);
  backHinge.position.set(0, 1.64, -0.18);
  const brace = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 8)), mats.agedBrass);
  brace.rotation.x = Math.PI * 0.5;
  brace.position.set(0, 0.38, -0.20);
  duchessEasel.add(backLeg, backLegCap, backHinge, brace);

  const initialPortraitAge = (ctx && ctx.env && ctx.env.age != null)
    ? ctx.env.age
    : (ctx && ctx.age != null ? ctx.age : undefined);
  let currentHeroPortraitKey = (worldTex && typeof worldTex.getAgePortraitKey === 'function')
    ? worldTex.getAgePortraitKey(initialPortraitAge, 'hallway')
    : 'painting_sisters_trio';
  const heroPortrait = buildMuseumBaroquePainting({
    artKey: currentHeroPortraitKey,
    canvasW: 0.96,
    canvasH: 0.64,
    withPointLight: !isSoftware,
  });
  heroPortrait.group.position.set(0, 1.48, 0.052);
  easelFrame.add(heroPortrait.group);

  const duchessAuraMat = tracker.mat(new THREE.MeshBasicMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const duchessAura = new THREE.Mesh(tracker.geo(new THREE.PlaneGeometry(1.32, 1.02)), duchessAuraMat);
  duchessAura.position.set(0, 1.48, 0.165);
  easelFrame.add(duchessAura);

  duchessEasel.add(easelFrame);
  group.add(duchessEasel);

  // ② 东翼空墙静物油画（严密贴合 z=-3.41 实墙零浮空，已彻底删除二层 4 幅被皇家蓝旗遮挡的叠罗汉画框！）
  const eastStillLife = buildMuseumBaroquePainting({
    artKey: 'painting_gallery_stilllife',
    canvasW: 1.24,
    canvasH: 1.36,
    withPointLight: false,
    wallMounted: true,
  });
  eastStillLife.group.position.set(24.25, 3.12, -3.384);
  group.add(eastStillLife.group);
  const wallPaintings = [heroPortrait, eastStillLife];

  // =========================================================================
  // 2. 胡桃木雕花边几陈设组（中央英雄茶叙家谱边几 + 东西两翼靠墙半圆胡桃木边几）
  //    陈设：雪瓷银边茶具组 + 公爵家谱典籍与翻开手稿 + 青花雪瓷高脚白玫瑰银叶花瓶
  // =========================================================================

  // 2A. 中央画廊英雄级雕花胡桃木边几（精修高度 0.78m，heroTeaSet 升至 scale=1.0 与精简书堆 0.56 / 花瓶 0.80 比例 100% 协调！）
  const heroConsole = createCarvedWalnutConsole({
    mode: 'salon',
    width: 2.02,
    depth: 0.72,
    height: 0.78,
  });
  heroConsole.group.position.set(1.65, 0, 2.52);

  // 左侧：雪瓷银边下午茶具组（scale 升至 1.0 彻底告别顶针茶杯！）
  const heroTeaSet = H.createTeaServiceSet(tracker, {
    scale: 1.0,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xd8e4f4, // 典雅冷银白金镶边
    accentBlue: 0x1658eb,
  });
  heroTeaSet.position.set(-0.54, heroConsole.surfaceY, 0.01);
  heroConsole.group.add(heroTeaSet);

  // 中央：公爵家谱典籍与翻开的谱系手稿（协调书本比例 scale=0.56）
  const heroBooks = H.createDetailedBookstack(tracker, {
    count: 4,
    openBook: true,
    openLayout: 'beside',
    bookmark: true,
    leaning: 1,
    scale: 0.56,
    seed: 3,
    withShadow: true,
  });
  heroBooks.position.set(0.14, heroConsole.surfaceY, 0.03);
  heroConsole.group.add(heroBooks);

  // 右侧：青花/雪瓷高脚花瓶插白玫瑰与银叶簇（协调比例 scale=0.80）
  const heroVase = createPorcelainRoseVase({ scale: 0.80, seed: 11 });
  heroVase.position.set(0.74, heroConsole.surfaceY, -0.04);
  heroConsole.group.add(heroVase);

  // 翻阅家谱互动时的暖金书页光晕
  const manuscriptGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const manuscriptGlow = new THREE.Sprite(manuscriptGlowMat);
  manuscriptGlow.position.set(0.26, heroConsole.surfaceY + 0.34, 0.06);
  manuscriptGlow.scale.set(1.35, 1.15, 1);
  heroConsole.group.add(manuscriptGlow);

  group.add(heroConsole.group);
  updaters.push((dt, elapsed) => {
    heroTeaSet.update(elapsed);
    heroBooks.update(elapsed);
  });

  // 2B. 东翼靠墙半圆胡桃木雕花边几（位于 24.25, 0, -3.35，平背严丝合缝贴靠雪瓷护墙板）
  const eastDemilune = createCarvedWalnutConsole({
    mode: 'demilune',
    width: 1.72,
    depth: 0.72,
    height: 0.84,
  });
  eastDemilune.group.position.set(24.25, 0, -3.35);

  const eastTeaSet = H.createTeaServiceSet(tracker, {
    scale: 0.86,
    includeStand: true,
    cups: 2,
    laceDoily: true,
    withSteam: true,
    porcelainColor: 0xf7fbff,
    goldColor: 0xd8e4f4,
    accentBlue: 0x1658eb,
  });
  eastTeaSet.position.set(-0.34, eastDemilune.surfaceY, 0.28);
  eastDemilune.group.add(eastTeaSet);

  const eastBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: true,
    openLayout: 'top',
    bookmark: true,
    leaning: 0,
    scale: 0.52,
    seed: 9,
    withShadow: true,
  });
  eastBooks.position.set(0.16, eastDemilune.surfaceY, 0.32);
  eastDemilune.group.add(eastBooks);

  const eastVase = createPorcelainRoseVase({ scale: 0.78, seed: 23 });
  eastVase.position.set(0.50, eastDemilune.surfaceY, 0.24);
  eastDemilune.group.add(eastVase);

  group.add(eastDemilune.group);
  updaters.push((dt, elapsed) => {
    eastTeaSet.update(elapsed);
    eastBooks.update(elapsed);
  });

  // 2C. 西翼靠墙半圆胡桃木雕花边几（位于 -16.22, 0, -3.35，紧贴家族冰莲徽章墙面正下方）
  const westDemilune = createCarvedWalnutConsole({
    mode: 'demilune',
    width: 0.98,
    depth: 0.52,
    height: 0.84,
  });
  westDemilune.group.position.set(-16.22, 0, -3.35);

  const westVase = createPorcelainRoseVase({ scale: 0.76, seed: 31 });
  westVase.position.set(-0.18, westDemilune.surfaceY, 0.21);
  westDemilune.group.add(westVase);

  const westBooks = H.createDetailedBookstack(tracker, {
    count: 3,
    openBook: false,
    bookmark: false,
    leaning: 0,
    scale: 0.50,
    seed: 17,
    withShadow: true,
  });
  westBooks.position.set(0.18, westDemilune.surfaceY, 0.22);
  westDemilune.group.add(westBooks);

  group.add(westDemilune.group);

  // =========================================================================
  // 2D. R6 增补：既有 3 组胡桃木边几下层搁板（y=0.232）补齐精装典籍与银烛台托盘
  //     所有搁板摆件高度严格 <= 0.34m（裙边底 y=0.63），杜绝穿模与悬空
  // =========================================================================
  function createSilverCandlestickTray({ compact = false } = {}) {
    const tg = new THREE.Group();
    const rx = compact ? 0.18 : 0.25;
    const rz = compact ? 0.12 : 0.16;

    // 搁板接触阴影
    const sh = H.createContactShadowDecal(tracker, {
      w: rx * 2.35,
      d: rz * 2.35,
      opacity: 0.32,
      y: 0.004,
    });
    tg.add(sh);

    // 雕花椭圆抛光银托盘
    const trayGeo = tracker.geo(new THREE.CylinderGeometry(rx, rx * 0.9, 0.016, 20));
    trayGeo.scale(1.0, 1.0, rz / rx);
    const tray = new THREE.Mesh(trayGeo, mats.polishedSilver);
    tray.position.y = 0.009;
    const rimGeo = tracker.geo(new THREE.TorusGeometry(rx * 0.97, 0.009, 6, 24));
    rimGeo.rotateX(Math.PI * 0.5);
    rimGeo.scale(1.0, 1.0, rz / rx);
    const rim = new THREE.Mesh(rimGeo, mats.gold);
    rim.position.y = 0.018;
    tg.add(tray, rim);

    // 矮柄银质烛台（车削轮廓）+ 奶油白蜂蜡烛 + 灭烛剪
    const stickProfile = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.048, 0.0),
      new THREE.Vector2(0.042, 0.016),
      new THREE.Vector2(0.016, 0.045),
      new THREE.Vector2(0.022, 0.095),
      new THREE.Vector2(0.014, 0.135),
      new THREE.Vector2(0.036, 0.162),
      new THREE.Vector2(0.028, 0.172),
    ];
    const stickGeo = tracker.geo(new THREE.LatheGeometry(stickProfile, 14));
    const waxGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.014, 0.10, 8));
    const stickXs = compact ? [0.0] : [-0.085, 0.065];
    for (let i = 0; i < stickXs.length; i++) {
      const sx = stickXs[i];
      const stick = new THREE.Mesh(stickGeo, mats.polishedSilver);
      stick.position.set(sx, 0.016, i === 0 ? -0.015 : 0.02);
      const wax = new THREE.Mesh(waxGeo, mats.parchment);
      wax.position.set(sx, 0.228, i === 0 ? -0.015 : 0.02);
      tg.add(stick, wax);
    }

    if (!compact) {
      // 小巧银质灭烛器与冰蓝釉糖罐
      const snuffer = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.005, 0.005, 0.15, 6)), mats.gold);
      snuffer.rotation.z = Math.PI * 0.5;
      snuffer.rotation.y = 0.25;
      snuffer.position.set(0.02, 0.024, -0.065);
      const caddy = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.034, 0.038, 0.068, 12)), mats.porcelainVase);
      caddy.position.set(0.14, 0.052, -0.02);
      const caddyLid = new THREE.Mesh(tracker.geo(new THREE.SphereGeometry(0.034, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)), mats.polishedSilver);
      caddyLid.position.set(0.14, 0.086, -0.02);
      tg.add(snuffer, caddy, caddyLid);
    }
    return tg;
  }

  function createBoundTomeStack({ count = 3, scale = 1.0 } = {}) {
    const bg = new THREE.Group();
    const sh = H.createContactShadowDecal(tracker, {
      w: 0.44 * scale,
      d: 0.34 * scale,
      opacity: 0.34,
      y: 0.004,
    });
    bg.add(sh);

    const coverMats = [mats.velvetBlue, mats.crimsonCloth, mats.walnutTrim];
    let curY = 0.004;
    for (let i = 0; i < count; i++) {
      const w = (0.31 - i * 0.028) * scale;
      const d = (0.22 - i * 0.018) * scale;
      const h = (0.044 - i * 0.004) * scale;
      const rotY = (i % 2 === 0 ? 0.14 : -0.18) * (i + 0.5);
      const book = new THREE.Group();
      book.position.set((i - 1) * 0.012, curY + h * 0.5, (i % 2 === 0 ? 0.01 : -0.01));
      book.rotation.y = rotY;

      const cover = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w, h, d)), coverMats[i % coverMats.length]);
      const pages = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(w * 0.94, h * 0.78, d * 0.92)), mats.parchment);
      pages.position.x = 0.006 * scale;
      const spineBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.014 * scale, h * 1.02, d * 0.72)), mats.gold);
      spineBand.position.x = -w * 0.49;
      book.add(cover, pages, spineBand);
      bg.add(book);
      curY += h;
    }
    return bg;
  }

  // 中央英雄边几下层搁板（y=0.226）：左精装大典 + 右雕花银烛台托盘
  {
    const shelfTomes = createBoundTomeStack({ count: 3, scale: 1.08 });
    shelfTomes.position.set(-0.42, 0.226, 0.01);
    const shelfTray = createSilverCandlestickTray({ compact: false });
    shelfTray.position.set(0.36, 0.226, 0.0);
    heroConsole.group.add(shelfTomes, shelfTray);
  }
  // 东翼半圆边几下层搁板
  {
    const eastShelfTomes = createBoundTomeStack({ count: 3, scale: 0.92 });
    eastShelfTomes.position.set(-0.26, 0.226, 0.24);
    const eastShelfTray = createSilverCandlestickTray({ compact: true });
    eastShelfTray.position.set(0.24, 0.226, 0.24);
    eastDemilune.group.add(eastShelfTomes, eastShelfTray);
  }
  // 西翼半圆边几下层搁板
  {
    const westShelfTomes = createBoundTomeStack({ count: 2, scale: 0.78 });
    westShelfTomes.position.set(-0.08, 0.226, 0.18);
    const westCrystalWeight = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.042, 0)), mats.armillaryCrystal);
    westCrystalWeight.position.set(0.18, 0.272, 0.19);
    westDemilune.group.add(westShelfTomes, westCrystalWeight);
  }

  // =========================================================================
  // 2E. R5 西翼英雄级精密机械浑天仪：维斯特利亚「北境霜星浑天仪」（对标 Obs-RefBenchmarks-1）
  //     - 阶梯暗枪灰 + 拉丝黄铜机械甲板与倒角六角螺栓（ExtrudeGeometry）
  //     - 3 枚精确啮合斜角正齿轮（18T : 12T : 10T，含辐条镂空与倒角，严格按齿数反比联动）
  //     - 4 层古铜黄铜 (#B8964E) 与烤蓝精钢 (#232D3F) 交替刻齿万向环（径向刻度凸耳 + 轴销轴承套）
  //     - 发光霜晶核心外围暗金属测地线立体线框笼（InstancedMesh 120 撑杆 + 42 铆钉，零额外 PointLight）
  // =========================================================================
  const armillaryGroup = new THREE.Group();
  armillaryGroup.name = 'hallway_props_frost_armillary';
  armillaryGroup.position.set(-8.95, 0, 2.38);
  armillaryGroup.rotation.y = 0.28;
  armillaryGroup.scale.setScalar(0.88);
  group.add(armillaryGroup);

  // 落地羽化主体阴影（配后续 4 枚调平底脚精准 Contact AO，彻底消除浮空感）
  armillaryGroup.add(createSoftShadow({
    w: 1.40,
    d: 1.40,
    opacity: 0.30,
    y: 0.008,
    shape: 'oval',
  }));

  // 精密机械辅助几何构造器（全部纳入 tracker 托管）
  function makeOctagonShape(r) {
    const sh = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    sh.closePath();
    return sh;
  }

  // 倒角六角螺栓几何体（立于 +Y，底面精确位于 y=0）
  function buildChamferedHexBoltGeo(radius = 0.015, height = 0.012, bevel = 0.0028) {
    const sh = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: height,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 4,
    });
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, bevel, 0);
    g.computeVertexNormals();
    return tracker.geo(g);
  }

  // 精密斜角正齿轮构造器（ExtrudeGeometry 渐开线齿廓 + 倒角 + 辐条扇形/圆孔镂空，平铺于 XZ 面中心 y=0）
  function buildSpurGearGeo({
    teeth = 18,
    moduleSize = 0.0135,
    thickness = 0.018,
    bevel = 0.0026,
    hubR = 0.036,
    rimInnerR = 0.090,
    cutoutMode = 'sector', // 'sector' | 'holes'
    cutoutCount = 6,
  }) {
    const rPitch = (moduleSize * teeth) * 0.5;
    const rTip = rPitch + moduleSize * 0.80;
    const rRoot = rPitch - moduleSize * 1.05;
    const step = (Math.PI * 2) / teeth;
    const sh = new THREE.Shape();

    for (let i = 0; i < teeth; i++) {
      const c = i * step;
      const pts = [
        [c - step * 0.44, rRoot],
        [c - step * 0.27, rRoot],
        [c - step * 0.20, rPitch],
        [c - step * 0.11, rTip],
        [c + step * 0.11, rTip],
        [c + step * 0.20, rPitch],
        [c + step * 0.27, rRoot],
      ];
      for (let j = 0; j < pts.length; j++) {
        const ang = pts[j][0];
        const rad = pts[j][1];
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0 && j === 0) sh.moveTo(px, py);
        else sh.lineTo(px, py);
      }
    }
    sh.closePath();

    // 辐条镂空孔洞（严格顺时针 CW，避免倒角挤压自交）
    if (cutoutMode === 'sector' && rimInnerR - hubR > 0.022 && cutoutCount >= 3) {
      const secStep = (Math.PI * 2) / cutoutCount;
      const halfSpokeAng = Math.min(0.20, secStep * 0.22);
      const arcSegs = 6;
      for (let k = 0; k < cutoutCount; k++) {
        const a0 = k * secStep + halfSpokeAng;
        const a1 = (k + 1) * secStep - halfSpokeAng;
        if (a1 - a0 < 0.14) continue;
        const hole = new THREE.Path();
        for (let s = arcSegs; s >= 0; s--) {
          const a = a0 + (a1 - a0) * (s / arcSegs);
          const px = Math.cos(a) * rimInnerR;
          const py = Math.sin(a) * rimInnerR;
          if (s === arcSegs) hole.moveTo(px, py);
          else hole.lineTo(px, py);
        }
        for (let s = 0; s <= arcSegs; s++) {
          const a = a0 + (a1 - a0) * (s / arcSegs);
          hole.lineTo(Math.cos(a) * hubR, Math.sin(a) * hubR);
        }
        hole.closePath();
        sh.holes.push(hole);
      }
    } else if (cutoutMode === 'holes' && rimInnerR - hubR > 0.016 && cutoutCount >= 3) {
      const midR = (hubR + rimInnerR) * 0.5;
      const holeR = Math.min((rimInnerR - hubR) * 0.34, (Math.PI * midR) / cutoutCount * 0.52);
      if (holeR > 0.005) {
        for (let k = 0; k < cutoutCount; k++) {
          const a = (k / cutoutCount) * Math.PI * 2;
          const hole = new THREE.Path();
          hole.absarc(Math.cos(a) * midR, Math.sin(a) * midR, holeR, 0, Math.PI * 2, true);
          sh.holes.push(hole);
        }
      }
    }

    const g = new THREE.ExtrudeGeometry(sh, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.82,
      bevelSegments: 2,
      curveSegments: 8,
    });
    g.translate(0, 0, -thickness * 0.5);
    g.rotateX(Math.PI * 0.5);
    g.computeVertexNormals();
    return { geo: tracker.geo(g), rPitch, rTip, rRoot };
  }

  // 倒角带刻齿径向凸耳与轴销轴承套的万向环构造器（默认立于 XY 面，中心原点）
  const gimbalLugMajorGeo = tracker.geo(new THREE.BoxGeometry(0.012, 0.016, 0.020));
  const gimbalLugMinorGeo = tracker.geo(new THREE.BoxGeometry(0.009, 0.011, 0.015));
  const axleCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.012, 12));
  const axleCapGeo = buildChamferedHexBoltGeo(0.0095, 0.007, 0.0018);

  function buildNotchedGimbalRing({
    rIn,
    rOut,
    depth = 0.020,
    bevel = 0.0028,
    ringMat,
    lugMat,
    lugCount = 20,
    pinAxis = null, // 'x' | 'y' | null
    parentRIn = 0,
    pinMat = null,
    skipPinAngles = false,
  }) {
    const rg = new THREE.Group();
    const sh = new THREE.Shape();
    sh.absarc(0, 0, rOut, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
    sh.holes.push(hole);

    const ringGeo = tracker.geo(new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 48,
    }));
    ringGeo.translate(0, 0, -depth * 0.5);
    ringGeo.computeVertexNormals();
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.castShadow = true;
    rg.add(ringMesh);

    // 径向刻度凸耳（交替主刻度/副刻度，避开轴销孔位）
    const lugR = rOut + 0.0065;
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      if (skipPinAngles && pinAxis === 'x' && (Math.abs(Math.sin(a)) < 0.14)) continue;
      if (skipPinAngles && pinAxis === 'y' && (Math.abs(Math.cos(a)) < 0.14)) continue;
      const isMajor = (i % 2 === 0);
      const lug = new THREE.Mesh(isMajor ? gimbalLugMajorGeo : gimbalLugMinorGeo, lugMat);
      lug.position.set(Math.cos(a) * lugR, Math.sin(a) * lugR, 0);
      lug.rotation.z = a - Math.PI * 0.5;
      rg.add(lug);
    }

    // 对称精密万向轴销 + 轴承套筒（严格搭接子环外缘 rOut 至父环内缘 parentRIn）
    if (pinAxis && parentRIn > rOut + 0.004) {
      const span = parentRIn - rOut + 0.008;
      const pinGeo = tracker.geo(new THREE.CylinderGeometry(0.0072, 0.0072, span, 10));
      const midR = (rOut + parentRIn) * 0.5;
      const pMat = pinMat || lugMat;
      for (let side = -1; side <= 1; side += 2) {
        const pin = new THREE.Mesh(pinGeo, pMat);
        const colInner = new THREE.Mesh(axleCollarGeo, mats.darkBronzeBolt);
        const colOuter = new THREE.Mesh(axleCollarGeo, mats.darkBronzeBolt);
        const cap = new THREE.Mesh(axleCapGeo, pMat);
        if (pinAxis === 'x') {
          pin.rotation.z = Math.PI * 0.5;
          pin.position.set(side * midR, 0, 0);
          colInner.rotation.z = Math.PI * 0.5;
          colInner.position.set(side * (rOut + 0.005), 0, 0);
          colOuter.rotation.z = Math.PI * 0.5;
          colOuter.position.set(side * (parentRIn - 0.004), 0, 0);
          cap.rotation.z = -side * Math.PI * 0.5;
          cap.position.set(side * (parentRIn + 0.002), 0, 0);
        } else {
          pin.position.set(0, side * midR, 0);
          colInner.position.set(0, side * (rOut + 0.005), 0);
          colOuter.position.set(0, side * (parentRIn - 0.004), 0);
          cap.rotation.z = side > 0 ? 0 : Math.PI;
          cap.position.set(0, side * (parentRIn + 0.002), 0);
        }
        rg.add(pin, colInner, colOuter, cap);
      }
    }

    return rg;
  }

  // -------------------------------------------------------------------------
  // A. 阶梯雪瓷底座 + 暗枪灰/拉丝黄铜精密机械甲板 + 倒角六角螺栓（y = 0.00..0.30）
  // -------------------------------------------------------------------------
  const boltLgGeo = buildChamferedHexBoltGeo(0.0155, 0.013, 0.0028);
  const boltSmGeo = buildChamferedHexBoltGeo(0.0115, 0.010, 0.0022);
  const washerLgGeo = tracker.geo(new THREE.CylinderGeometry(0.021, 0.022, 0.0045, 12));
  const washerSmGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.017, 0.0038, 12));

  // 4 枚精密机械黄铜调平底脚（底盘垫片 + 暗枪灰调节螺套 + 黄铜球节）
  const footPadGeo = tracker.geo(new THREE.CylinderGeometry(0.056, 0.064, 0.018, 16));
  const footCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.044, 0.050, 0.018, 14));
  const footKnuckleGeo = tracker.geo(new THREE.SphereGeometry(0.042, 12, 10));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const fx = Math.cos(a) * 0.43;
    const fz = Math.sin(a) * 0.43;
    const pad = new THREE.Mesh(footPadGeo, mats.antiqueBrass);
    pad.position.set(fx, 0.009, fz);
    const col = new THREE.Mesh(footCollarGeo, mats.darkGunmetal);
    col.position.set(fx, 0.025, fz);
    const knu = new THREE.Mesh(footKnuckleGeo, mats.brushedBrass);
    knu.scale.set(1.0, 0.68, 1.0);
    knu.position.set(fx, 0.040, fz);
    const footAo = createSoftShadow({ w: 0.22, d: 0.22, opacity: 0.40, y: 0.012, shape: 'oval', renderOrder: 4 });
    footAo.position.set(fx, 0.012, fz);
    armillaryGroup.add(pad, col, knu, footAo);
  }

  // 第一级：哑缎雪瓷八角石基座（y = 0.030..0.156）
  const armPlinthLow = new THREE.Mesh(buildExtrudedPlanGeo(makeOctagonShape(0.46), 0.096, 0.015), mats.snowMarble);
  armPlinthLow.position.y = 0.141;
  armPlinthLow.castShadow = true;
  armPlinthLow.receiveShadow = true;

  // 第二级：暗枪灰阶梯机械底盘 + 八角斜边上甲板（y = 0.152..0.252）
  const armDeckLow = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.405, 0.428, 0.068, 24)), mats.darkGunmetal);
  armDeckLow.position.y = 0.186;
  armDeckLow.castShadow = true;
  armDeckLow.receiveShadow = true;
  const armDeckOct = new THREE.Mesh(buildExtrudedPlanGeo(makeOctagonShape(0.376), 0.022, 0.009), mats.darkGunmetal);
  armDeckOct.position.y = 0.243;
  armDeckOct.receiveShadow = true;

  // 第三级：拉丝黄铜环形压板 + 烤蓝精钢内嵌凹盘 + 双道黄铜倒角环（y = 0.250..0.288）
  const armDeckBrass = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.348, 0.362, 0.022, 32)), mats.brushedBrass);
  armDeckBrass.position.y = 0.262;
  const armDeckInlay = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.286, 0.292, 0.014, 32)), mats.bluedSteel);
  armDeckInlay.position.y = 0.278;
  const armDeckOuterRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.354, 0.012, 10, 36)), mats.antiqueBrass);
  armDeckOuterRing.rotation.x = Math.PI * 0.5;
  armDeckOuterRing.position.y = 0.271;
  const armDeckInnerRing = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.292, 0.009, 8, 32)), mats.brushedBrass);
  armDeckInnerRing.rotation.x = Math.PI * 0.5;
  armDeckInnerRing.position.y = 0.284;
  armillaryGroup.add(armPlinthLow, armDeckLow, armDeckOct, armDeckBrass, armDeckInlay, armDeckOuterRing, armDeckInnerRing);

  // 下甲板 8 枚倒角六角螺栓 + 垫圈
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const bx = Math.cos(a) * 0.326;
    const bz = Math.sin(a) * 0.326;
    const wash = new THREE.Mesh(washerLgGeo, mats.antiqueBrass);
    wash.position.set(bx, 0.275, bz);
    const bolt = new THREE.Mesh(boltLgGeo, mats.darkBronzeBolt);
    bolt.position.set(bx, 0.277, bz);
    bolt.rotation.y = a;
    armillaryGroup.add(wash, bolt);
  }

  // -------------------------------------------------------------------------
  // B. 车削暗枪灰立柱 + 4 根拉丝黄铜结构拉杆 + 上层精密齿轮甲板（y = 0.28..1.093）
  // -------------------------------------------------------------------------
  const pedProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.215, 0.0),
    new THREE.Vector2(0.200, 0.045),
    new THREE.Vector2(0.130, 0.095),
    new THREE.Vector2(0.096, 0.180),
    new THREE.Vector2(0.148, 0.330),
    new THREE.Vector2(0.162, 0.420),
    new THREE.Vector2(0.118, 0.525),
    new THREE.Vector2(0.088, 0.610),
    new THREE.Vector2(0.140, 0.690),
    new THREE.Vector2(0.190, 0.740),
    new THREE.Vector2(0.002, 0.745),
  ];
  const pedShaft = new THREE.Mesh(tracker.geo(new THREE.LatheGeometry(pedProfile, 24)), mats.darkGunmetal);
  pedShaft.position.y = 0.282;
  pedShaft.castShadow = true;
  const pedWaistBrass = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.164, 0.015, 10, 28)), mats.brushedBrass);
  pedWaistBrass.rotation.x = Math.PI * 0.5;
  pedWaistBrass.position.y = 0.702;
  const pedNeckBrass = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.096, 0.013, 8, 24)), mats.antiqueBrass);
  pedNeckBrass.rotation.x = Math.PI * 0.5;
  pedNeckBrass.position.y = 0.892;
  const pedBaseCollar = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.212, 0.014, 8, 28)), mats.antiqueBrass);
  pedBaseCollar.rotation.x = Math.PI * 0.5;
  pedBaseCollar.position.y = 0.302;
  armillaryGroup.add(pedShaft, pedWaistBrass, pedNeckBrass, pedBaseCollar);

  // 4 根拉丝黄铜结构拉杆（连接下甲板至上齿轮甲板，两端带倒角锁紧螺母）
  const tieRodGeo = tracker.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.76, 10));
  const tieCollarGeo = tracker.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 6));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const rx = Math.cos(a) * 0.195;
    const rz = Math.sin(a) * 0.195;
    const rod = new THREE.Mesh(tieRodGeo, mats.brushedBrass);
    rod.position.set(rx, 0.66, rz);
    const nutBot = new THREE.Mesh(tieCollarGeo, mats.darkBronzeBolt);
    nutBot.position.set(rx, 0.296, rz);
    const nutTop = new THREE.Mesh(tieCollarGeo, mats.darkBronzeBolt);
    nutTop.position.set(rx, 1.022, rz);
    armillaryGroup.add(rod, nutBot, nutTop);
  }

  // 上层阶梯暗枪灰 + 拉丝黄铜齿轮甲板（顶部精密平面 y = 1.093）
  const gearDeckFlange = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.302, 0.242, 0.034, 32)), mats.darkGunmetal);
  gearDeckFlange.position.y = 1.036;
  const gearDeckMain = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.328, 0.340, 0.036, 32)), mats.darkGunmetal);
  gearDeckMain.position.y = 1.068;
  gearDeckMain.castShadow = true;
  gearDeckMain.receiveShadow = true;
  const gearDeckBrassRim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.332, 0.013, 10, 36)), mats.brushedBrass);
  gearDeckBrassRim.rotation.x = Math.PI * 0.5;
  gearDeckBrassRim.position.y = 1.084;
  const gearDeckBrassPlate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.320, 0.322, 0.007, 32)), mats.brushedBrass);
  gearDeckBrassPlate.position.y = 1.087;
  const gearDeckWell = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.288, 0.290, 0.008, 32)), mats.bluedSteel);
  gearDeckWell.position.y = 1.091;
  armillaryGroup.add(gearDeckFlange, gearDeckMain, gearDeckBrassRim, gearDeckBrassPlate, gearDeckWell);

  // 上层齿轮甲板外缘 12 枚倒角六角螺栓 + 垫圈（R = 0.306）
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const bx = Math.cos(a) * 0.306;
    const bz = Math.sin(a) * 0.306;
    const wash = new THREE.Mesh(washerSmGeo, mats.antiqueBrass);
    wash.position.set(bx, 1.092, bz);
    const bolt = new THREE.Mesh(boltSmGeo, mats.darkBronzeBolt);
    bolt.position.set(bx, 1.094, bz);
    bolt.rotation.y = a;
    armillaryGroup.add(wash, bolt);
  }

  // -------------------------------------------------------------------------
  // C. 3 枚精确啮合斜角正齿轮（ExtrudeGeometry 倒角 + 辐条镂空，齿数 18 : 12 : 10 反比传动）
  // -------------------------------------------------------------------------
  const gearModule = 0.0135;
  const gearY = 1.116;
  const gearTeethA = 18;
  const gearTeethB = 12;
  const gearTeethC = 10;

  const gearSpecA = buildSpurGearGeo({
    teeth: gearTeethA,
    moduleSize: gearModule,
    thickness: 0.019,
    bevel: 0.0028,
    hubR: 0.036,
    rimInnerR: 0.089,
    cutoutMode: 'sector',
    cutoutCount: 6,
  });
  const gearSpecB = buildSpurGearGeo({
    teeth: gearTeethB,
    moduleSize: gearModule,
    thickness: 0.019,
    bevel: 0.0026,
    hubR: 0.022,
    rimInnerR: 0.052,
    cutoutMode: 'sector',
    cutoutCount: 4,
  });
  const gearSpecC = buildSpurGearGeo({
    teeth: gearTeethC,
    moduleSize: gearModule,
    thickness: 0.019,
    bevel: 0.0025,
    hubR: 0.018,
    rimInnerR: 0.040,
    cutoutMode: 'holes',
    cutoutCount: 4,
  });

  // 中心主动大齿轮 A（拉丝黄铜，18 齿，位于正中驱动子午环主轴）
  const gearGroupA = new THREE.Group();
  gearGroupA.position.set(0, gearY, 0);
  const gearMeshA = new THREE.Mesh(gearSpecA.geo, mats.brushedBrass);
  gearMeshA.castShadow = true;
  const gearHubA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.036, 0.042, 0.034, 18)), mats.darkGunmetal);
  gearHubA.position.y = 0.008;
  const gearBossCapA = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.024, 0.028, 0.024, 14)), mats.antiqueBrass);
  gearBossCapA.position.y = 0.030;
  gearGroupA.add(gearMeshA, gearHubA, gearBossCapA);
  armillaryGroup.add(gearGroupA);

  // 前右啮合中齿轮 B（古铜黄铜 #B8964E，12 齿，精确中心距 D_AB = rPitchA + rPitchB）
  const gearAngleB = 0.55;
  const gearDistAB = gearSpecA.rPitch + gearSpecB.rPitch;
  const gearPhaseB0 = (Math.PI - gearTeethA * gearAngleB) / gearTeethB - gearAngleB - Math.PI;
  const gearBx = Math.cos(gearAngleB) * gearDistAB;
  const gearBz = Math.sin(gearAngleB) * gearDistAB;
  const gearGroupB = new THREE.Group();
  gearGroupB.position.set(gearBx, gearY, gearBz);
  gearGroupB.rotation.y = gearPhaseB0;
  const gearMeshB = new THREE.Mesh(gearSpecB.geo, mats.antiqueBrass);
  gearMeshB.castShadow = true;
  const gearHubB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.028, 14)), mats.darkGunmetal);
  gearHubB.position.y = 0.005;
  const gearNutB = new THREE.Mesh(boltSmGeo, mats.brushedBrass);
  gearNutB.position.y = 0.019;
  gearGroupB.add(gearMeshB, gearHubB, gearNutB);
  // 齿轮 B 固定承托轴柱
  const gearPostB = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.026, 12)), mats.darkBronzeBolt);
  gearPostB.position.set(gearBx, 1.104, gearBz);
  armillaryGroup.add(gearGroupB, gearPostB);

  // 前左啮合小齿轮 C（烤蓝精钢 #232D3F，10 齿，精确中心距 D_AC = rPitchA + rPitchC）
  const gearAngleC = Math.PI - 0.55;
  const gearDistAC = gearSpecA.rPitch + gearSpecC.rPitch;
  const gearPhaseC0 = (Math.PI - gearTeethA * gearAngleC) / gearTeethC - gearAngleC - Math.PI;
  const gearCx = Math.cos(gearAngleC) * gearDistAC;
  const gearCz = Math.sin(gearAngleC) * gearDistAC;
  const gearGroupC = new THREE.Group();
  gearGroupC.position.set(gearCx, gearY, gearCz);
  gearGroupC.rotation.y = gearPhaseC0;
  const gearMeshC = new THREE.Mesh(gearSpecC.geo, mats.bluedSteel);
  gearMeshC.castShadow = true;
  const gearHubC = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.018, 0.022, 0.026, 14)), mats.antiqueBrass);
  gearHubC.position.y = 0.005;
  const gearNutC = new THREE.Mesh(boltSmGeo, mats.darkBronzeBolt);
  gearNutC.position.y = 0.018;
  gearGroupC.add(gearMeshC, gearHubC, gearNutC);
  const gearPostC = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.011, 0.014, 0.026, 12)), mats.darkBronzeBolt);
  gearPostC.position.set(gearCx, 1.104, gearCz);
  armillaryGroup.add(gearGroupC, gearPostC);

  // -------------------------------------------------------------------------
  // D. 4 根外扩弧形精密承托支架 + 刻齿地平星盘（armCenterY = 1.66，彻底避开 3 枚齿轮！）
  // -------------------------------------------------------------------------
  const armCenterY = 1.66;
  const bracketGeo = tracker.geo(new THREE.BoxGeometry(0.048, 0.036, 0.058));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.322, 1.074, sa * 0.322),
      new THREE.Vector3(ca * 0.455, 1.240, sa * 0.455),
      new THREE.Vector3(ca * 0.540, 1.470, sa * 0.540),
      new THREE.Vector3(ca * 0.542, armCenterY - 0.022, sa * 0.542),
    ]);
    const armMesh = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 16, 0.017, 10, false)), mats.antiqueBrass);
    armMesh.castShadow = true;
    const footBracket = new THREE.Mesh(bracketGeo, mats.darkGunmetal);
    footBracket.position.set(ca * 0.322, 1.084, sa * 0.322);
    footBracket.rotation.y = -a;
    const topBracket = new THREE.Mesh(bracketGeo, mats.darkGunmetal);
    topBracket.position.set(ca * 0.542, armCenterY - 0.020, sa * 0.542);
    topBracket.rotation.y = -a;
    const topBolt = new THREE.Mesh(boltSmGeo, mats.brushedBrass);
    topBolt.position.set(ca * 0.542, armCenterY + 0.008, sa * 0.542);
    armillaryGroup.add(armMesh, footBracket, topBracket, topBolt);
  }

  // 水平刻齿赤道星盘（古铜黄铜外圈 + 烤蓝精钢内圈 + 24 枚径向刻度凸耳 + 微自发光几何星盘纹面防背光暗沉）
  const horizonDialTex = makeArmillaryDialTex();
  const horizonDialMat = tracker.mat(new THREE.MeshStandardMaterial({
    map: horizonDialTex,
    ...(horizonDialTex ? { emissiveMap: horizonDialTex } : {}),
    emissive: new THREE.Color(0x9ec5f0),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.58,
    side: THREE.DoubleSide,
  }));
  const horizonRingMesh = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.488, 0.585, 48)), horizonDialMat);
  horizonRingMesh.rotation.x = -Math.PI * 0.5;
  horizonRingMesh.position.y = armCenterY;
  const horizonRimOuter = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.586, 0.018, 10, 48)), mats.antiqueBrass);
  horizonRimOuter.rotation.x = Math.PI * 0.5;
  horizonRimOuter.position.y = armCenterY;
  const horizonRimInner = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.488, 0.013, 10, 42)), mats.bluedSteel);
  horizonRimInner.rotation.x = Math.PI * 0.5;
  horizonRimInner.position.y = armCenterY;
  armillaryGroup.add(horizonRingMesh, horizonRimOuter, horizonRimInner);

  // 地平环外缘 24 枚径向刻度凸耳
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const isMajor = (i % 2 === 0);
    const hLug = new THREE.Mesh(isMajor ? gimbalLugMajorGeo : gimbalLugMinorGeo, isMajor ? mats.brushedBrass : mats.bluedSteel);
    hLug.position.set(Math.cos(a) * 0.604, armCenterY, Math.sin(a) * 0.604);
    hLug.rotation.order = 'YXZ';
    hLug.rotation.set(Math.PI * 0.5, Math.PI * 0.5 - a, 0);
    armillaryGroup.add(hLug);
  }

  // -------------------------------------------------------------------------
  // E. 4 层古铜黄铜 (#B8964E) & 烤蓝精钢 (#232D3F) 交替刻齿万向环（嵌套轴销真实咬合！）
  // -------------------------------------------------------------------------
  const armSpherePivot = new THREE.Group();
  armSpherePivot.position.set(0, armCenterY, 0);
  armillaryGroup.add(armSpherePivot);

  // 第 1 环：外子午万向环（古铜黄铜 #B8964E，rIn=0.420, rOut=0.456，南轴直连中心大齿轮 A！）
  const meridianGroup = new THREE.Group();
  const meridianRingNode = buildNotchedGimbalRing({
    rIn: 0.420,
    rOut: 0.456,
    depth: 0.022,
    bevel: 0.003,
    ringMat: mats.antiqueBrass,
    lugMat: mats.bluedSteel,
    lugCount: 24,
    pinAxis: null,
  });
  const southDriveSpindle = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.012, 0.014, 0.12, 12)), mats.bluedSteel);
  southDriveSpindle.position.set(0, -0.495, 0);
  const southSpindleCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.026, 0.024, 14)), mats.brushedBrass);
  southSpindleCollar.position.set(0, -0.456, 0);
  const northCollar = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.022, 0.018, 0.028, 14)), mats.brushedBrass);
  northCollar.position.set(0, 0.464, 0);
  const northFinial = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.044, 0)), mats.armillaryCrystal);
  northFinial.position.set(0, 0.526, 0);
  northFinial.scale.set(0.72, 1.42, 0.72);
  meridianGroup.add(meridianRingNode, southDriveSpindle, southSpindleCollar, northCollar, northFinial);
  armSpherePivot.add(meridianGroup);

  // 第 2 环：二分二至副环（烤蓝精钢 #232D3F，rIn=0.362, rOut=0.396，X 轴黄铜轴销直连第 1 环！）
  const colureGroup = new THREE.Group();
  colureGroup.rotation.x = 0.34;
  const colureRingNode = buildNotchedGimbalRing({
    rIn: 0.362,
    rOut: 0.396,
    depth: 0.020,
    bevel: 0.0028,
    ringMat: mats.bluedSteel,
    lugMat: mats.antiqueBrass,
    lugCount: 20,
    pinAxis: 'x',
    parentRIn: 0.420,
    pinMat: mats.brushedBrass,
    skipPinAngles: true,
  });
  colureGroup.add(colureRingNode);
  meridianGroup.add(colureGroup);

  // 第 3 环：宽带黄道万向环（古铜黄铜 #B8964E，rIn=0.302, rOut=0.336，Y 轴烤蓝钢轴销直连第 2 环！）
  const eclipticGroup = new THREE.Group();
  const eclipticRingNode = buildNotchedGimbalRing({
    rIn: 0.302,
    rOut: 0.336,
    depth: 0.036,
    bevel: 0.0030,
    ringMat: mats.antiqueBrass,
    lugMat: mats.bluedSteel,
    lugCount: 16,
    pinAxis: 'y',
    parentRIn: 0.362,
    pinMat: mats.bluedSteel,
    skipPinAngles: true,
  });
  const eclipticBeadFront = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.320, 0.007, 8, 36)), mats.brushedBrass);
  eclipticBeadFront.position.z = 0.020;
  const eclipticBeadBack = eclipticBeadFront.clone();
  eclipticBeadBack.position.z = -0.020;
  eclipticGroup.add(eclipticRingNode, eclipticBeadFront, eclipticBeadBack);
  const starStudGeo = tracker.geo(new THREE.OctahedronGeometry(0.013, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const stud = new THREE.Mesh(starStudGeo, mats.polishedSilver);
    stud.position.set(Math.cos(a) * 0.320, Math.sin(a) * 0.320, 0.021);
    const studB = new THREE.Mesh(starStudGeo, mats.polishedSilver);
    studB.position.set(Math.cos(a) * 0.320, Math.sin(a) * 0.320, -0.021);
    eclipticGroup.add(stud, studB);
  }
  colureGroup.add(eclipticGroup);

  // 第 4 环：内层星轨万向环（烤蓝精钢 #232D3F，rIn=0.236, rOut=0.264，X 轴古铜黄铜轴销直连第 3 环！）
  const innerOrbitGroup = new THREE.Group();
  innerOrbitGroup.rotation.x = 0.55;
  const innerRingNode = buildNotchedGimbalRing({
    rIn: 0.236,
    rOut: 0.264,
    depth: 0.017,
    bevel: 0.0025,
    ringMat: mats.bluedSteel,
    lugMat: mats.brushedBrass,
    lugCount: 12,
    pinAxis: 'x',
    parentRIn: 0.302,
    pinMat: mats.antiqueBrass,
    skipPinAngles: true,
  });
  innerOrbitGroup.add(innerRingNode);
  const orbiterBeads = [];
  const beadGeo = tracker.geo(new THREE.SphereGeometry(0.020, 12, 10));
  const beadSpecs = [
    { r: 0.214, y: 0.0, spd: 0.85, phase: 0.0, mat: mats.polishedSilver },
    { r: 0.190, y: 0.048, spd: -1.15, phase: 2.1, mat: mats.brushedBrass },
    { r: 0.168, y: -0.042, spd: 1.45, phase: 4.2, mat: mats.armillaryCrystal },
  ];
  for (let i = 0; i < beadSpecs.length; i++) {
    const bs = beadSpecs[i];
    const bm = new THREE.Mesh(beadGeo, bs.mat);
    innerOrbitGroup.add(bm);
    orbiterBeads.push({ mesh: bm, r: bs.r, y: bs.y, spd: bs.spd, phase: bs.phase });
  }
  eclipticGroup.add(innerOrbitGroup);

  // -------------------------------------------------------------------------
  // F. 暗金属测地线立体线框笼（InstancedMesh 120 撑杆 + 42 铜铆钉）环绕发光霜晶核心（零 PointLight）
  // -------------------------------------------------------------------------
  const armCoreCageGroup = new THREE.Group();
  {
    const cageRadius = 0.130;
    const refIco = new THREE.IcosahedronGeometry(cageRadius, 1);
    const posAttr = refIco.attributes.position;
    const vertMap = new Map();
    const uniqueVerts = [];
    const edgeSet = new Set();
    const edgePairs = [];

    function getVertIndex(x, y, z) {
      const key = `${Math.round(x * 10000)},${Math.round(y * 10000)},${Math.round(z * 10000)}`;
      let idx = vertMap.get(key);
      if (idx === undefined) {
        idx = uniqueVerts.length;
        uniqueVerts.push(new THREE.Vector3(x, y, z));
        vertMap.set(key, idx);
      }
      return idx;
    }

    for (let i = 0; i < posAttr.count; i += 3) {
      const ia = getVertIndex(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
      const ib = getVertIndex(posAttr.getX(i + 1), posAttr.getY(i + 1), posAttr.getZ(i + 1));
      const ic = getVertIndex(posAttr.getX(i + 2), posAttr.getY(i + 2), posAttr.getZ(i + 2));
      const triEdges = [[ia, ib], [ib, ic], [ic, ia]];
      for (let e = 0; e < 3; e++) {
        const u = Math.min(triEdges[e][0], triEdges[e][1]);
        const v = Math.max(triEdges[e][0], triEdges[e][1]);
        const ek = `${u}_${v}`;
        if (!edgeSet.has(ek)) {
          edgeSet.add(ek);
          edgePairs.push([u, v]);
        }
      }
    }
    refIco.dispose();

    const strutGeo = tracker.geo(new THREE.CylinderGeometry(0.0038, 0.0038, 1.0, 6));
    const strutInst = new THREE.InstancedMesh(strutGeo, mats.cageDarkMetal, edgePairs.length);
    const rivetGeo = tracker.geo(new THREE.OctahedronGeometry(0.0072, 0));
    const rivetInst = new THREE.InstancedMesh(rivetGeo, mats.antiqueBrass, uniqueVerts.length);

    const upVec = new THREE.Vector3(0, 1, 0);
    const tmpMid = new THREE.Vector3();
    const tmpDir = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpScale = new THREE.Vector3(1, 1, 1);
    const tmpMat = new THREE.Matrix4();

    for (let i = 0; i < edgePairs.length; i++) {
      const va = uniqueVerts[edgePairs[i][0]];
      const vb = uniqueVerts[edgePairs[i][1]];
      tmpMid.addVectors(va, vb).multiplyScalar(0.5);
      tmpDir.subVectors(vb, va);
      const len = tmpDir.length();
      if (len > 1e-5) {
        tmpDir.divideScalar(len);
        tmpQuat.setFromUnitVectors(upVec, tmpDir);
        tmpScale.set(1, len, 1);
        tmpMat.compose(tmpMid, tmpQuat, tmpScale);
        strutInst.setMatrixAt(i, tmpMat);
      }
    }
    strutInst.instanceMatrix.needsUpdate = true;

    tmpQuat.identity();
    tmpScale.set(1, 1, 1);
    for (let i = 0; i < uniqueVerts.length; i++) {
      tmpMat.compose(uniqueVerts[i], tmpQuat, tmpScale);
      rivetInst.setMatrixAt(i, tmpMat);
    }
    rivetInst.instanceMatrix.needsUpdate = true;

    // 笼体双道精密暗金属子午箍带
    const cageCollarA = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(cageRadius + 0.006, 0.0042, 6, 32)), mats.darkGunmetal);
    const cageCollarB = cageCollarA.clone();
    cageCollarB.rotation.x = Math.PI * 0.5;
    armCoreCageGroup.add(strutInst, rivetInst, cageCollarA, cageCollarB);
  }
  armSpherePivot.add(armCoreCageGroup);

  // 中央悬浮维斯特利亚冰晶星核 + 零 PointLight 柔和星霜辉光精灵
  const armCoreGroup = new THREE.Group();
  const armCoreOuter = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.080, 0)), mats.armillaryCrystal);
  armCoreOuter.scale.set(0.88, 1.26, 0.88);
  const armCoreInner = new THREE.Mesh(
    tracker.geo(new THREE.OctahedronGeometry(0.046, 0)),
    tracker.mat(new THREE.MeshBasicMaterial({ color: 0xe0f7ff, transparent: true, opacity: 0.94 }))
  );
  armCoreInner.scale.set(0.85, 1.22, 0.85);
  armCoreGroup.add(armCoreOuter, armCoreInner);
  armSpherePivot.add(armCoreGroup);

  const armGlowMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0x93d5fd,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const armGlowSprite = new THREE.Sprite(armGlowMat);
  armGlowSprite.scale.set(1.16, 1.16, 1);
  armSpherePivot.add(armGlowSprite);

  // 精密霜星仪双色掠射提亮系统（温和暖金前右掠射 + 澄澈冰蓝前左掠射 + 齿轮甲板暖金微辉，彻底消除前景背光暗沉！）
  const armWarmGrazeLight = new THREE.PointLight(0xffdfa0, isSoftware ? 1.15 : 1.38, 4.4, 1.75);
  armWarmGrazeLight.name = 'hallway_armillary_warm_graze_light';
  armWarmGrazeLight.position.set(0.64, 1.44, 0.78);
  armillaryGroup.add(armWarmGrazeLight);

  let armIceGrazeLight = null;
  if (!isSoftware) {
    armIceGrazeLight = new THREE.PointLight(0x7dd3fc, 0.96, 3.6, 1.85);
    armIceGrazeLight.name = 'hallway_armillary_ice_graze_light';
    armIceGrazeLight.position.set(-0.48, 1.76, 0.58);
    armillaryGroup.add(armIceGrazeLight);
  }

  const armWarmDeckHaloMat = tracker.mat(new THREE.SpriteMaterial({
    map: worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null,
    color: 0xffe29e,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const armWarmDeckHalo = new THREE.Sprite(armWarmDeckHaloMat);
  armWarmDeckHalo.position.set(0.14, 1.24, 0.28);
  armWarmDeckHalo.scale.set(1.05, 0.78, 1);
  armillaryGroup.add(armWarmDeckHalo);

  // 底座地面微光星霜环（互动与火夜自动联动）
  const armFloorAuraMat = tracker.mat(new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const armFloorAura = new THREE.Mesh(tracker.geo(new THREE.RingGeometry(0.47, 0.59, 40)), armFloorAuraMat);
  armFloorAura.rotation.x = -Math.PI * 0.5;
  armFloorAura.position.y = 0.018;
  armillaryGroup.add(armFloorAura);

  // =========================================================================
  // 2F. R6 增补：两张贵宾天鹅绒长凳（x=-21.0, 14.2）旁端头雕花拉扣脚凳、折叠雪瓷蓝披肩与火漆信笺
  //     外移至 -19.22 与 12.42（与长凳端头拉出 >=0.24m 清晰净距，零穿模！）
  // =========================================================================
  const letterScatterClusters = [];
  {
    const benchSideSpecs = [
      { x: -19.22, z: 2.42, rotY: 0.16, letterX: -18.68, letterZ: 2.16, seed: 611 },
      { x: 12.42, z: 2.42, rotY: -0.18, letterX: 11.88, letterZ: 2.18, seed: 641 },
    ];
    const footLegGeo = tracker.geo(new THREE.LatheGeometry([
      new THREE.Vector2(0.002, 0), new THREE.Vector2(0.018, 0), new THREE.Vector2(0.022, 0.025),
      new THREE.Vector2(0.014, 0.07), new THREE.Vector2(0.024, 0.14), new THREE.Vector2(0.030, 0.21), new THREE.Vector2(0.024, 0.24),
    ], 12));
    const cushionGeo = (() => {
      const g = new THREE.BoxGeometry(0.54, 0.11, 0.38, 12, 5, 8);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const nx = x / 0.27, ny = y / 0.055, nz = z / 0.19;
        const soft = Math.max(0, 1 - nx * nx * 0.65) * Math.max(0, 1 - nz * nz * 0.65);
        p.setXYZ(i, x * (1 - 0.04 * ny * ny), y + (ny > 0 ? 0.024 * soft : 0), z * (1 - 0.04 * ny * ny));
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
      return tracker.geo(g);
    })();
    const trimGeo = tracker.geo(new THREE.BoxGeometry(0.58, 0.045, 0.42));
    const shawlFoldGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.032, 0.36));
    const shawlDrapeGeo = tracker.geo(new THREE.BoxGeometry(0.32, 0.18, 0.026));
    const shawlTrimGeo = tracker.geo(new THREE.BoxGeometry(0.33, 0.016, 0.032));
    const envGeo = tracker.geo(new THREE.BoxGeometry(0.18, 0.008, 0.12));
    const sealGeo = tracker.geo(new THREE.CylinderGeometry(0.016, 0.018, 0.008, 10));

    for (let i = 0; i < benchSideSpecs.length; i++) {
      const bs = benchSideSpecs[i];
      const og = new THREE.Group();
      og.position.set(bs.x, 0, bs.z);
      og.rotation.y = bs.rotY;

      og.add(createSoftShadow({
        w: 0.78,
        d: 0.62,
        opacity: 0.20,
        y: 0.008,
        shape: 'rect',
      }));

      const trim = new THREE.Mesh(trimGeo, mats.walnut);
      trim.position.y = 0.25;
      const goldBand = new THREE.Mesh(tracker.geo(new THREE.BoxGeometry(0.59, 0.014, 0.43)), mats.gold);
      goldBand.position.y = 0.23;
      const cushion = new THREE.Mesh(cushionGeo, mats.velvetBlue);
      cushion.position.y = 0.325;
      cushion.castShadow = true;
      og.add(trim, goldBand, cushion);

      [[-0.22, -0.15], [0.22, -0.15], [-0.22, 0.15], [0.22, 0.15]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(footLegGeo, mats.gold);
        leg.position.set(lx, 0, lz);
        og.add(leg);
      });

      // 折叠雪瓷蓝银边丝绒披肩（优雅轻搭于脚凳一侧并自然垂下流苏）
      const shawlTop = new THREE.Mesh(shawlFoldGeo, mats.snowVelvet);
      shawlTop.position.set(i === 0 ? -0.06 : 0.06, 0.392, 0.0);
      shawlTop.rotation.y = i === 0 ? 0.08 : -0.08;
      const shawlDrape = new THREE.Mesh(shawlDrapeGeo, mats.snowVelvet);
      shawlDrape.position.set(i === 0 ? -0.06 : 0.06, 0.30, -0.185);
      shawlDrape.rotation.x = -0.12;
      const shawlFringe = new THREE.Mesh(shawlTrimGeo, mats.silverRim);
      shawlFringe.position.set(i === 0 ? -0.06 : 0.06, 0.205, -0.198);
      og.add(shawlTop, shawlDrape, shawlFringe);

      // 脚凳另一角静置一封绯红火漆印贵族信笺
      const envMesh = new THREE.Mesh(envGeo, mats.parchment);
      envMesh.position.set(i === 0 ? 0.15 : -0.15, 0.386, 0.04);
      envMesh.rotation.y = i === 0 ? -0.34 : 0.32;
      const sealMesh = new THREE.Mesh(sealGeo, mats.waxSeal);
      sealMesh.position.set(i === 0 ? 0.15 : -0.15, 0.393, 0.04);
      og.add(envMesh, sealMesh);

      group.add(og);

      // 脚凳旁大理石边缘几页散落信笺（严避绯红长毯）
      if (typeof H.createGroundScatterCluster === 'function') {
        const letters = H.createGroundScatterCluster(tracker, {
          type: 'letters',
          count: 4,
          width: 0.65,
          depth: 0.42,
          scale: 0.68,
          color: 0x991b2b,
          y: 0.013,
          seed: bs.seed,
        });
        letters.position.set(bs.letterX, 0, bs.letterZ);
        group.add(letters);
        letterScatterClusters.push(letters);
      }
    }
  }

  // =========================================================================
  // 2G. 1080p 实机审图专项纠偏：可逆隐藏 hallway.js 低模占位物 + 原位高精替换
  //     全部采用 restorers 在 dispose() 100% 恢复，绝不触碰交互点/机关/出口！
  // =========================================================================
  const sceneVistaPlanes = [];
  const upgradedBrazierFlames = [];
  const upgradedFernClusters = [];
  const knightAccentBindings = [];

  if (built && built.group) {
    built.group.updateMatrixWorld(true);
    const tmpW = new THREE.Vector3();
    const brazierPositions = [
      { x: -1.1, z: 2.28, s: 1.0, isMain: true },
      { x: -15.12, z: -2.16, s: 0.85, isMain: false },
      { x: -7.22, z: -2.08, s: 0.85, isMain: false },
      { x: 8.25, z: 2.28, s: 0.85, isMain: false },
      { x: 14.74, z: -2.16, s: 0.85, isMain: false },
    ];
    const oldTableXs = [-21.4, -11.1, -6.1, 8.9, 13.7];
    const replacedTables = new Set();
    let hiddenFerns = 0;

    built.group.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.geometry) return;
      const gType = obj.geometry.type;
      const params = obj.geometry.parameters || {};
      obj.getWorldPosition(tmpW);

      if (
        gType === 'PlaneGeometry' &&
        obj.material &&
        obj.material.isShaderMaterial &&
        obj.material.uniforms &&
        obj.material.uniforms.uFireMix
      ) {
        sceneVistaPlanes.push(obj);
        return;
      }

      if (
        gType === 'ConeGeometry' &&
        Math.abs((params.height || 0) - 0.62) < 0.03 &&
        Math.abs((params.radius || 0) - 0.14) < 0.03 &&
        Math.abs(tmpW.z - (-2.76)) < 0.55
      ) {
        hideReversibly(obj);
        hiddenFerns++;
        return;
      }

      if (Math.abs(tmpW.z - (-2.92)) < 0.22 && tmpW.y > 1.0 && tmpW.y < 1.6) {
        const isOldVase = gType === 'CylinderGeometry' &&
          Math.abs((params.height || 0) - 0.34) < 0.03 &&
          Math.abs((params.radiusBottom || 0) - 0.12) < 0.02;
        const isOldBloom = gType === 'DodecahedronGeometry' &&
          Math.abs((params.radius || 0) - 0.14) < 0.02;
        if (isOldVase || isOldBloom) {
          hideReversibly(obj);
          for (let ti = 0; ti < oldTableXs.length; ti++) {
            if (Math.abs(tmpW.x - (oldTableXs[ti] - 0.34)) < 0.3) {
              replacedTables.add(ti);
            }
          }
          return;
        }
      }
    });

    if (hiddenFerns > 0 && typeof H.createLayeredFoliageCluster === 'function') {
      // 同步玫瑰园拱门两侧花钵世界坐标 (-0.95, -2.57) 与 (+3.75, -2.57)
      const urnXs = [-0.95, 3.75];
      for (let i = 0; i < urnXs.length; i++) {
        const fg = new THREE.Group();
        fg.position.set(urnXs[i], 0.58, -2.57);
        const fernBase = H.createLayeredFoliageCluster(tracker, {
          variant: 'bush',
          style: 'ivy',
          width: 0.58,
          height: 0.50,
          depth: 0.58,
          layers: isSoftware ? 4 : 5,
          color: 0xaed4ce,
          swayAmp: 0.018,
          withShadow: false,
          seed: 911 + i * 17,
        });
        const frostTop = H.createLayeredFoliageCluster(tracker, {
          variant: 'flowerbed',
          style: 'frostBloom',
          width: 0.46,
          height: 0.44,
          depth: 0.46,
          layers: isSoftware ? 3 : 4,
          color: 0xeaf6ff,
          swayAmp: 0.020,
          withShadow: false,
          seed: 937 + i * 19,
        });
        frostTop.position.y = 0.12;
        fg.add(fernBase, frostTop);
        group.add(fg);
        upgradedFernClusters.push({ fernBase, frostTop, phase: i * 1.45 });
      }
    }

    replacedTables.forEach((ti) => {
      const px = oldTableXs[ti];
      const fineVase = createPorcelainRoseVase({ scale: 0.82, seed: 41 + ti * 13 });
      fineVase.position.set(px - 0.34, 0.84, -2.88);
      group.add(fineVase);
    });

    // 5 尊三足镂空圣火盆多层有机摇曳焰心 + 熔金炭心暖晕 + 极柔和暖金星火微粒（杜绝任何硬边黑点与橙色糊团！）
    const flamePlaneGeo = tracker.geo(new THREE.PlaneGeometry(0.56, 0.78, 1, 1));
    flamePlaneGeo.translate(0, 0.36, 0);
    const sparkTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;

    for (let bi = 0; bi < brazierPositions.length; bi++) {
      const bp = brazierPositions[bi];
      const fg = new THREE.Group();
      fg.position.set(bp.x, 0.96 * bp.s, bp.z);
      fg.scale.setScalar(bp.s);

      const flameMat = tracker.mat(new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: bp.isMain ? 0.56 : 0.34 },
          uPhase: { value: bi * 1.73 + 0.4 },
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
          uniform float uPhase;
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
            if (uIntensity < 0.01) discard;
            vec2 p = vUv;
            // 多缕自然分叉摇曳焰舌（主焰心 + 左右轻颤小焰舌）
            float sway = (noise(vec2(p.y * 2.6 - uTime * 2.5 + uPhase, uPhase)) - 0.5) * 0.28 * p.y;
            float x = (p.x - 0.5 + sway) * 2.0;
            float n1 = noise(vec2(p.x * 4.8 + uPhase, p.y * 5.2 - uTime * 3.9));
            float n2 = noise(vec2(p.x * 9.5 - uPhase, p.y * 8.6 - uTime * 6.4));
            float turb = n1 * 0.62 + n2 * 0.38;

            float mainTaper = mix(0.84, 0.08, pow(p.y, 0.78));
            float mainRadial = abs(x) / max(0.06, mainTaper);
            float mainTongue = smoothstep(1.0, 0.14, mainRadial + (turb - 0.44) * 0.54);

            float sideL = smoothstep(0.95, 0.18, abs(x + 0.34) / max(0.08, mix(0.46, 0.06, pow(p.y, 0.65))) + (n2 - 0.42) * 0.45)
              * smoothstep(0.76, 0.18, p.y);
            float sideR = smoothstep(0.95, 0.18, abs(x - 0.32) / max(0.08, mix(0.44, 0.06, pow(p.y, 0.68))) + (n1 - 0.42) * 0.45)
              * smoothstep(0.72, 0.18, p.y);

            float shape = clamp(mainTongue + (sideL + sideR) * 0.58, 0.0, 1.0);
            float baseFade = smoothstep(0.0, 0.14, p.y);
            float tipFade = smoothstep(0.96, 0.22 + (1.0 - min(1.0, uIntensity)) * 0.30, p.y);
            float alpha = shape * baseFade * tipFade * min(1.0, uIntensity * 1.08);
            if (alpha < 0.015) discard;

            float coreMask = smoothstep(0.55, 0.05, mainRadial) * smoothstep(0.52, 0.08, p.y);
            vec3 coreCol = vec3(1.0, 0.96, 0.80);
            vec3 midCol = vec3(1.0, 0.56, 0.15);
            vec3 tipCol = vec3(0.78, 0.14, 0.04);
            vec3 col = mix(midCol, coreCol, coreMask);
            col = mix(col, tipCol, smoothstep(0.44, 0.90, p.y));
            gl_FragColor = vec4(col, alpha * 0.82);
          }
        `,
      }));

      const flamePlanes = [];
      for (let a = 0; a < 4; a++) {
        const fm = new THREE.Mesh(flamePlaneGeo, flameMat);
        fm.rotation.y = (a / 4) * Math.PI;
        fm.renderOrder = 4;
        fg.add(fm);
        flamePlanes.push(fm);
      }

      const haloMat = tracker.mat(new THREE.SpriteMaterial({
        map: sparkTex,
        color: 0xffa445,
        transparent: true,
        opacity: bp.isMain ? 0.28 : 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.22;
      halo.scale.set(1.05, 1.12, 1);
      fg.add(halo);

      // 柔和暖金星火微粒（Additive Sprite 替代硬几何八面体，彻底杜绝任何悬空小黑点瑕疵！）
      const sparks = [];
      for (let s = 0; s < 4; s++) {
        const sMat = tracker.mat(new THREE.SpriteMaterial({
          map: sparkTex,
          color: 0xffd57a,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        const sp = new THREE.Sprite(sMat);
        sp.scale.set(0.075, 0.075, 1);
        fg.add(sp);
        sparks.push({ mesh: sp, mat: sMat, phase: bi * 1.9 + s * 1.55, rad: 0.09 + s * 0.035, spd: 0.52 + s * 0.12 });
      }

      group.add(fg);
      upgradedBrazierFlames.push({ group: fg, flamePlanes, flameMat, haloMat, halo, sparks, isMain: bp.isMain, phase: bi * 1.3 });
    }
  }

  // =========================================================================
  // 3. 彻底删除违和的室内黑色户外街头路灯（含爆头挡死右侧画架的那根！）
  //    改为优雅贴墙黄铜雪瓷郁金香壁灯（Sconce），安装于前景拱柱内侧，严格避开全部肖像与右侧画架！
  // =========================================================================
  const sconceShadeMat = tracker.mat(new THREE.MeshPhysicalMaterial({
    color: 0xfffaf0,
    emissive: new THREE.Color(0xffe19e),
    emissiveIntensity: 0.82,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.65,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  }));
  const sconceTulipGeo = tracker.geo(new THREE.LatheGeometry([
    new THREE.Vector2(0.020, 0.0),
    new THREE.Vector2(0.032, 0.03),
    new THREE.Vector2(0.058, 0.095),
    new THREE.Vector2(0.068, 0.155),
    new THREE.Vector2(0.076, 0.185),
  ], 16));

  function createPorcelainWallSconce({ withLight = false } = {}) {
    const sg = new THREE.Group();
    const backplate = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.098, 0.078, 0.38, 16)), mats.gold);
    backplate.scale.set(0.80, 1.0, 0.34);
    const porcelainInset = new THREE.Mesh(tracker.geo(new THREE.CylinderGeometry(0.064, 0.048, 0.27, 16)), mats.snowMarble);
    porcelainInset.scale.set(0.80, 1.0, 0.38);
    porcelainInset.position.z = 0.022;
    const crown = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.046, 0)), mats.gold);
    crown.scale.set(0.88, 1.45, 0.45);
    crown.position.set(0, 0.23, 0.02);
    const botCrystal = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.028, 0)), mats.armillaryCrystal);
    botCrystal.scale.set(0.75, 1.6, 0.75);
    botCrystal.position.set(0, -0.23, 0.025);
    sg.add(backplate, porcelainInset, crown, botCrystal);

    const glowTex = worldTex && typeof worldTex.glowDisc === 'function' ? worldTex.glowDisc() : null;
    const coreGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfff4c6,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));

    [-1, 1].forEach((side) => {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.02, 0.03),
        new THREE.Vector3(side * 0.12, -0.10, 0.16),
        new THREE.Vector3(side * 0.18, 0.02, 0.18),
      ]);
      const arm = new THREE.Mesh(tracker.geo(new THREE.TubeGeometry(armCurve, 12, 0.012, 8, false)), mats.agedBrass);
      const bobeche = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.040, 0.010, 8, 16)), mats.gold);
      bobeche.rotation.x = Math.PI * 0.5;
      bobeche.position.set(side * 0.18, 0.025, 0.18);
      const shade = new THREE.Mesh(sconceTulipGeo, sconceShadeMat);
      shade.position.set(side * 0.18, 0.028, 0.18);
      const rim = new THREE.Mesh(tracker.geo(new THREE.TorusGeometry(0.076, 0.007, 6, 16)), mats.gold);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.set(side * 0.18, 0.212, 0.18);
      const drop = new THREE.Mesh(tracker.geo(new THREE.OctahedronGeometry(0.018, 0)), mats.armillaryCrystal);
      drop.scale.set(0.7, 1.5, 0.7);
      drop.position.set(side * 0.18, -0.025, 0.18);
      const cupGlow = new THREE.Sprite(coreGlowMat);
      cupGlow.position.set(side * 0.18, 0.145, 0.20);
      cupGlow.scale.set(0.42, 0.48, 1);
      sg.add(arm, bobeche, shade, rim, drop, cupGlow);
    });

    const glowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe096,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const glow = new THREE.Sprite(glowMat);
    glow.position.set(0, 0.14, 0.23);
    glow.scale.set(1.38, 1.32, 1);

    const outerGlowMat = tracker.mat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffc268,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const outerGlow = new THREE.Sprite(outerGlowMat);
    outerGlow.position.set(0, 0.16, 0.16);
    outerGlow.scale.set(2.35, 2.48, 1);
    sg.add(glow, outerGlow);

    let ptLight = null;
    if (withLight) {
      ptLight = new THREE.PointLight(0xffdca0, 1.05, 8.5, 1.7);
      ptLight.position.set(0, 0.12, 0.34);
      sg.add(ptLight);
    }

    return {
      group: sg,
      update(elapsed = 0, env = null) {
        const lv = env ? (0.76 + (env.duskFactor || 0) * 0.36 + (env.nightFactor || 0) * 0.52) : 1.0;
        const flk = 0.95 + 0.05 * Math.sin(elapsed * 6.5);
        coreGlowMat.opacity = Math.min(0.68, 0.38 * lv * flk);
        glowMat.opacity = Math.min(0.56, 0.31 * lv * flk);
        outerGlowMat.opacity = Math.min(0.32, 0.14 * lv * flk);
        if (ptLight) ptLight.intensity = 1.08 * lv * flk;
      },
    };
  }

  // 安装于前景白色石柱正立面中心（对齐 coupledPierXs = ±19.40 / ±7.15, z = 4.61），
  // 确保金色背板 100% 稳固贴合雪瓷石柱石面、彻底远离后方 z = 3.90 蓝丝绒窗帘布面，且绝不遮挡任何肖像、NPC 或右侧画架！
  const sconceSpecs = [
    { x: -19.40, y: 3.12, z: 4.61, rotY: 0, withLight: false },
    { x: -7.15, y: 3.12, z: 4.61, rotY: 0, withLight: false },
    { x: 7.15, y: 3.12, z: 4.61, rotY: 0, withLight: !isSoftware },
    { x: 19.40, y: 3.12, z: 4.61, rotY: 0, withLight: false },
  ];
  const lanternPosts = [];
  for (let i = 0; i < sconceSpecs.length; i++) {
    const ss = sconceSpecs[i];
    const sconce = createPorcelainWallSconce({ withLight: ss.withLight });
    sconce.group.position.set(ss.x, ss.y, ss.z);
    sconce.group.rotation.y = ss.rotY;
    group.add(sconce.group);
    lanternPosts.push(sconce);
  }

  // =========================================================================
  // 4. 窗下大理石地坪微尘光粒（H.createSunbeamDustMotes）与极少许白玫瑰花瓣
  // =========================================================================
  const moteSpecs = [
    { x: 1.4, y: 2.3, z: -0.35, w: 4.4, h: 4.2, d: 3.4, count: 56, seed: 101 },
    { x: -8.6, y: 2.2, z: -0.35, w: 3.8, h: 4.0, d: 3.2, count: 44, seed: 202 },
    { x: 11.4, y: 2.2, z: -0.35, w: 3.8, h: 4.0, d: 3.2, count: 44, seed: 303 },
  ];
  const dustMotes = [];
  for (let i = 0; i < moteSpecs.length; i++) {
    const ms = moteSpecs[i];
    const dm = H.createSunbeamDustMotes(tracker, {
      count: ms.count,
      width: ms.w,
      height: ms.h,
      depth: ms.d,
      colors: [0xfff4c8, 0xffe49e, 0xbae6fd, 0xe0f2fe],
      size: 21,
      opacity: 0.70,
      speed: 0.27,
      seed: ms.seed,
    });
    dm.position.set(ms.x, ms.y, ms.z);
    group.add(dm);
    dustMotes.push(dm);
  }

  // 极少许飘落于大理石地坪边缘的白玫瑰花瓣（严格避开 0.028m 高绯红长毯）
  const petalSpecs = [
    { x: 2.35, z: 1.95, w: 1.85, d: 0.95, count: 11, seed: 41 },
    { x: 3.85, z: -1.95, w: 1.65, d: 0.85, count: 9, seed: 52 },
    { x: -8.6, z: -1.78, w: 2.1, d: 0.82, count: 8, seed: 63 },
  ];
  const petalClusters = [];
  for (let i = 0; i < petalSpecs.length; i++) {
    const ps = petalSpecs[i];
    const pc = H.createGroundScatterCluster(tracker, {
      type: 'petals',
      count: ps.count,
      width: ps.w,
      depth: ps.d,
      scale: 0.76,
      color: 0xf8fbff,
      y: 0.015,
      seed: ps.seed,
    });
    pc.position.set(ps.x, 0, ps.z);
    group.add(pc);
    petalClusters.push(pc);
  }

  // =========================================================================
  // 5. 新增 3 处原著感 [E] 微交互（克制细腻贴合希尔维亚人设：家谱边几 + 初代女爵画架 + 北境霜星浑天仪）
  // =========================================================================
  const state = {
    genealogyIdx: 0,
    genealogyPulse: 0,
    duchessIdx: 0,
    duchessPulse: 0,
    armillaryIdx: 0,
    armillaryPulse: 0,
    armillarySpinBoost: 0,
  };

  const interactDefs = [
    {
      id: 'genealogy_console',
      label: '翻阅公爵府家谱边几',
      prompt: '按 [E] 翻阅公爵府家谱边几',
      x: 1.55,
      z: 1.45,
      radius: 1.55,
      markerColor: 0xe5c16b,
      onInteract(api) {
        const msg = GENEALOGY_NOTES[state.genealogyIdx % GENEALOGY_NOTES.length];
        state.genealogyIdx++;
        state.genealogyPulse = 1.0;
        api.playSfx('paper');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0xffe4a0, intensity: 4.2, x: 1.65, y: 1.35, z: 2.45 });
        api.notify(msg, 4800);
      },
    },
    {
      id: 'first_duchess_painting',
      label: '端详《维斯特利亚三姐妹像》',
      prompt: '按 [E] 端详《维斯特利亚三姐妹像》',
      x: 4.05,
      z: -1.25,
      radius: 1.55,
      markerColor: 0x93c5fd,
      onInteract(api) {
        const msg = DUCHESS_NOTES[state.duchessIdx % DUCHESS_NOTES.length];
        state.duchessIdx++;
        state.duchessPulse = 1.0;
        api.playSfx('crystal');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x93c5fd, intensity: 4.8, x: 4.05, y: 1.85, z: -1.88 });
        api.notify(msg, 4800);
      },
    },
    {
      id: 'frost_armillary',
      label: '拨动北境霜星浑天仪',
      prompt: '按 [E] 拨动北境霜星浑天仪',
      x: -8.95,
      z: 1.50,
      radius: 1.40,
      markerColor: 0x7dd3fc,
      onInteract(api) {
        const msg = ARMILLARY_NOTES[state.armillaryIdx % ARMILLARY_NOTES.length];
        state.armillaryIdx++;
        state.armillaryPulse = 1.0;
        state.armillarySpinBoost = 1.0;
        api.playSfx('crystal');
        api.playSfx('chime');
        api.triggerAtmospherePulse({ color: 0x7dd3fc, intensity: 4.6, x: -8.95, y: 1.65, z: 2.38 });
        api.notify(msg, 5000);
      },
    },
  ];

  const interactMarkers = [];
  const interactables = interactDefs.map((d) => {
    const mk = H.createFloorMarker(tracker, {
      color: d.markerColor,
      radius: 0.56,
      isPortal: false,
      opacity: 0.045,
    });
    mk.group.position.set(d.x, 0, d.z);
    group.add(mk.group);
    interactMarkers.push({ mk, x: d.x, z: d.z });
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
  // 实时帧更新（零每帧 GC 对象分配）
  // =========================================================================
  const indoorEnv = {
    sunFactor: 0.6,
    duskFactor: 0.38,
    nightFactor: 0,
    fogDensity: 0,
    windStrength: 0.15,
  };

  const colArmIce = new THREE.Color(0x38bdf8);
  const colArmGlowIce = new THREE.Color(0x93d5fd);
  const colArmFire = new THREE.Color(0xff6b35);
  const colArmGlowFire = new THREE.Color(0xff8e53);
  let armOrbitPhase = 0;

  function sampleFireNightMix() {
    if (sceneVistaPlanes.length > 0) {
      const u = sceneVistaPlanes[0].material && sceneVistaPlanes[0].material.uniforms;
      if (u && u.uFireMix) return THREE.MathUtils.clamp(u.uFireMix.value, 0, 1);
    }
    return 0;
  }

  function update(dt, elapsed, env) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0), 0.08);
    const e = env || indoorEnv;
    const fm = sampleFireNightMix();

    // 室内烛光环境保底：白昼仍保持柔和暖烛微光，黄昏与星夜自然提亮
    indoorEnv.sunFactor = e.sunFactor || 0;
    indoorEnv.duskFactor = Math.max(e.duskFactor || 0, 0.38);
    indoorEnv.nightFactor = e.nightFactor || 0;
    indoorEnv.fogDensity = e.fogDensity || 0;
    indoorEnv.windStrength = e.windStrength || 0.15;

    if (worldTex && typeof worldTex.getAgePortraitKey === 'function') {
      const nextKey = worldTex.getAgePortraitKey(env && env.age != null ? env.age : undefined, 'hallway');
      if (nextKey && nextKey !== currentHeroPortraitKey) {
        currentHeroPortraitKey = nextKey;
        heroPortrait.setArtKey(nextKey);
      }
    }

    for (let i = 0; i < wallPaintings.length; i++) {
      wallPaintings[i].update(elapsed + i * 0.45, indoorEnv);
    }

    for (let i = 0; i < lanternPosts.length; i++) {
      lanternPosts[i].update(elapsed + i * 0.72, indoorEnv);
    }

    for (let i = 0; i < dustMotes.length; i++) {
      dustMotes[i].update(safeDt, elapsed, e);
    }

    for (let i = 0; i < petalClusters.length; i++) {
      petalClusters[i].update(elapsed, e);
    }

    for (let i = 0; i < letterScatterClusters.length; i++) {
      letterScatterClusters[i].update(elapsed, indoorEnv);
    }

    for (let i = 0; i < upgradedFernClusters.length; i++) {
      const uf = upgradedFernClusters[i];
      const sw = 0.4 + indoorEnv.windStrength * 0.85;
      uf.fernBase.sway(elapsed + uf.phase, sw);
      uf.frostTop.sway(elapsed + uf.phase + 0.6, sw * 0.9);
    }

    for (let i = 0; i < updaters.length; i++) {
      updaters[i](safeDt, elapsed, e);
    }

    const hasPlayer = e && typeof e.playerX === 'number' && typeof e.playerZ === 'number';
    for (let i = 0; i < interactMarkers.length; i++) {
      const im = interactMarkers[i];
      im.mk.update(elapsed + i * 0.85);
      const uOp = im.mk?.ring?.material?.uniforms?.uOpacity;
      if (uOp) {
        const dist = hasPlayer ? Math.hypot(e.playerX - im.x, e.playerZ - im.z) : 99;
        const prox = THREE.MathUtils.clamp(1.0 - (dist - 1.4) / 3.2, 0.0, 1.0);
        uOp.value = 0.042 + prox * 0.25 + 0.008 * Math.sin(elapsed * 2.4 + i * 0.85);
      }
    }

    // R7 北境霜星浑天仪：3 枚斜角正齿轮按齿数反比精确啮合 + 4 层嵌套万向环 + 测地线笼与冰晶核联动（零每帧 GC）
    if (state.armillaryPulse > 0.001) {
      state.armillaryPulse = Math.max(0, state.armillaryPulse - safeDt * 0.55);
    }
    if (state.armillarySpinBoost > 0.001) {
      state.armillarySpinBoost = Math.max(0, state.armillarySpinBoost - safeDt * 0.42);
    }
    const spinRate = 1.0 + state.armillarySpinBoost * 3.8 + fm * 0.85;
    armOrbitPhase += safeDt * spinRate;

    // 3 枚啮合齿轮严格按齿数反比驱动：Z_A=18, Z_B=12 (-1.5x), Z_C=10 (-1.8x)
    const gearPhase = armOrbitPhase * 0.46;
    gearGroupA.rotation.y = gearPhase;
    gearGroupB.rotation.y = gearPhaseB0 - gearPhase * (gearTeethA / gearTeethB);
    gearGroupC.rotation.y = gearPhaseC0 - gearPhase * (gearTeethA / gearTeethC);

    // 4 层嵌套古铜黄铜 / 烤蓝精钢万向环沿各自真实轴销转动
    meridianGroup.rotation.y = armOrbitPhase * 0.18;
    colureGroup.rotation.x = 0.34 + Math.sin(armOrbitPhase * 0.26) * 0.40;
    eclipticGroup.rotation.y = -armOrbitPhase * 0.34;
    innerOrbitGroup.rotation.x = 0.55 + armOrbitPhase * 0.48;

    // 暗金属测地线笼反向慢旋 + 内部发光霜晶核心柔和浮沉
    armCoreCageGroup.rotation.y = -armOrbitPhase * 0.38;
    armCoreCageGroup.rotation.z = Math.sin(armOrbitPhase * 0.22) * 0.24;
    armCoreGroup.position.y = Math.sin(elapsed * 2.1) * 0.014;
    armCoreGroup.rotation.y = armOrbitPhase * 0.85;

    for (let i = 0; i < orbiterBeads.length; i++) {
      const ob = orbiterBeads[i];
      const ang = armOrbitPhase * ob.spd + ob.phase;
      ob.mesh.position.set(Math.cos(ang) * ob.r, ob.y + Math.sin(ang * 2.0) * 0.014, Math.sin(ang) * ob.r);
    }

    const pulseWave = state.armillaryPulse > 0.001 ? Math.sin(state.armillaryPulse * Math.PI) : 0;
    const armBreath = 0.88 + 0.12 * Math.sin(elapsed * 2.4);
    mats.armillaryCrystal.emissive.copy(colArmIce).lerp(colArmFire, fm * 0.62);
    mats.armillaryCrystal.emissiveIntensity = (0.64 + indoorEnv.nightFactor * 0.32 + fm * 0.34 + pulseWave * 1.15) * armBreath;

    armGlowMat.color.copy(colArmGlowIce).lerp(colArmGlowFire, fm * 0.72);
    armGlowMat.opacity = Math.min(0.88, (0.40 + indoorEnv.nightFactor * 0.22 + fm * 0.18 + pulseWave * 0.42) * armBreath);
    const gs = 1.12 + pulseWave * 0.52 + fm * 0.16;
    armGlowSprite.scale.set(gs, gs, 1);

    // 精密霜星仪暖金 / 冰蓝双掠射补光随昼夜、火夜与互动脉动温和呼吸
    const grazeLv = 0.92 + indoorEnv.duskFactor * 0.18 + indoorEnv.nightFactor * 0.32;
    armWarmGrazeLight.intensity = (isSoftware ? 1.15 : 1.38) * grazeLv * (0.96 + 0.04 * armBreath) + pulseWave * 0.85;
    if (armIceGrazeLight) {
      armIceGrazeLight.color.copy(colArmIce).lerp(colArmFire, fm * 0.68);
      armIceGrazeLight.intensity = (0.96 * grazeLv + pulseWave * 1.35 + fm * 0.38) * armBreath;
    }
    armWarmDeckHaloMat.opacity = Math.min(0.32, (0.15 + indoorEnv.nightFactor * 0.08 + pulseWave * 0.12) * armBreath);

    const armDist = hasPlayer ? Math.hypot(e.playerX - (-8.95), e.playerZ - 2.38) : 99;
    const armProx = THREE.MathUtils.clamp(1.0 - (armDist - 1.6) / 3.2, 0.0, 1.0);
    armFloorAuraMat.color.copy(colArmGlowIce).lerp(colArmGlowFire, fm * 0.78);
    armFloorAuraMat.opacity = Math.min(0.70, 0.045 + armProx * 0.14 + 0.015 * Math.sin(elapsed * 2.1) + pulseWave * 0.48 + fm * 0.14);
    const auraScale = 1.0 + (1.0 - state.armillaryPulse) * (state.armillaryPulse > 0.01 ? 0.55 : 0.0) + 0.03 * Math.sin(elapsed * 2.0);
    armFloorAura.scale.setScalar(auraScale);

    // 5 尊三足镂空圣火盆高精有机柔羽火焰与火星余烬更新（日常常燃暖焰，火夜狂燃！）
    for (let i = 0; i < upgradedBrazierFlames.length; i++) {
      const bf = upgradedBrazierFlames[i];
      const baseLvl = bf.isMain ? 0.50 : 0.28;
      const lvl = baseLvl + fm * (1.35 - baseLvl);
      const flameVis = lvl > 0.015;
      for (let p = 0; p < bf.flamePlanes.length; p++) {
        bf.flamePlanes[p].visible = flameVis;
      }
      if (flameVis) {
        bf.flameMat.uniforms.uTime.value = elapsed;
        bf.flameMat.uniforms.uIntensity.value = lvl;
      }

      const flicker = 0.88 + 0.12 * Math.sin(elapsed * 9.5 + bf.phase);
      bf.haloMat.opacity = Math.min(0.72, (bf.isMain ? 0.28 : 0.14) + fm * 0.45) * flicker;
      const hs = 1.0 + lvl * 0.65;
      bf.halo.scale.set(hs, hs * 1.12, 1);

      const showSparks = lvl > 0.15;
      for (let s = 0; s < bf.sparks.length; s++) {
        const sp = bf.sparks[s];
        sp.mesh.visible = showSparks;
        if (showSparks) {
          const cycle = (elapsed * sp.spd * (0.85 + fm * 0.7) + sp.phase) % 1.0;
          const ang = elapsed * 2.2 + sp.phase * 2.3;
          const r = sp.rad * (0.72 + cycle * 0.85);
          sp.mesh.position.set(Math.cos(ang) * r, 0.10 + cycle * (0.58 + fm * 0.55), Math.sin(ang) * r);
          const fade = Math.sin(cycle * Math.PI);
          const sc = (0.045 + fade * 0.055) * (0.85 + lvl * 0.35);
          sp.mesh.scale.set(sc, sc, 1);
          if (sp.mat) sp.mat.opacity = Math.min(0.75, fade * (0.55 + fm * 0.35));
        }
      }
    }

    // 同步 4 尊镀银骑士板甲精修件与原生 armorBody 震颤姿态
    for (let i = 0; i < knightAccentBindings.length; i++) {
      const kb = knightAccentBindings[i];
      if (kb.srcBody) {
        kb.pivot.rotation.copy(kb.srcBody.rotation);
      }
    }

    // 翻阅家谱边几的暖金柔光脉动衰减
    if (state.genealogyPulse > 0.001) {
      state.genealogyPulse = Math.max(0, state.genealogyPulse - safeDt * 0.75);
      const pulse = Math.sin(state.genealogyPulse * Math.PI);
      manuscriptGlowMat.opacity = pulse * 0.48;
      const sc = 1.18 + (1.0 - state.genealogyPulse) * 0.45;
      manuscriptGlow.scale.set(sc, sc * 0.85, 1);
    } else if (manuscriptGlowMat.opacity > 0) {
      manuscriptGlowMat.opacity = 0;
    }

    // 端详初代冰系女爵油画的霜蓝柔光脉动衰减
    if (state.duchessPulse > 0.001) {
      state.duchessPulse = Math.max(0, state.duchessPulse - safeDt * 0.68);
      const pulse = Math.sin(state.duchessPulse * Math.PI);
      duchessAuraMat.opacity = pulse * 0.36;
      if (heroPortrait.lampMat) {
        heroPortrait.lampMat.emissiveIntensity += pulse * 1.15;
      }
      if (heroPortrait.light) {
        heroPortrait.light.intensity += pulse * 0.95;
      }
    } else if (duchessAuraMat.opacity > 0) {
      duchessAuraMat.opacity = 0;
    }
  }

  function dispose() {
    for (let i = restorers.length - 1; i >= 0; i--) {
      try { restorers[i](); } catch (_) {}
    }
    restorers.length = 0;
    letterScatterClusters.length = 0;
    upgradedFernClusters.length = 0;
    upgradedBrazierFlames.length = 0;
    knightAccentBindings.length = 0;
    sceneVistaPlanes.length = 0;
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
